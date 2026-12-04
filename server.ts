import 'dotenv/config';
import crypto from 'node:crypto';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import type {
  AssistantMessage,
  ComplaintCategory,
  ComplaintPriority,
  ComplaintRecord,
  ComplaintStatus,
  DepartmentId,
  Language,
  UserRole,
} from './src/types/city.ts';
import {
  ensureSuperAdmin,
  getDb,
  getDbStats,
  hashPassword,
  persistDb,
  sanitizeUser,
  verifyPassword,
} from './src/server/store.ts';
import {
  requireAuth,
  requireRole,
  requireSuperAdmin,
  signSessionToken,
  type AuthenticatedRequest,
} from './src/server/auth.ts';
import {
  analyzeCameraFrameWithAI,
  classifyComplaintWithAI,
  parseKazakhVoiceComplaintWithAI,
  runCityAssistant,
} from './src/server/ai.ts';

const VALID_ROLES: UserRole[] = ['resident', 'tourist', 'government'];
const VALID_DEPARTMENTS: DepartmentId[] = [
  'administration',
  'service_109',
  'emergency',
  'transport',
  'housing_municipal',
  'infrastructure',
];
const VALID_CATEGORIES: ComplaintCategory[] = [
  'Roads',
  'Street lighting',
  'Water supply',
  'Electricity',
  'Garbage',
  'Public transportation',
  'Environment',
  'Public safety',
  'Other infrastructure',
];
const VALID_PRIORITIES: ComplaintPriority[] = ['critical', 'high', 'medium', 'low'];
const VALID_STATUSES: ComplaintStatus[] = [
  'Submitted',
  'AI Triaged',
  'Assigned',
  'In Progress',
  'Resolved',
];

function formatAiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('GEMINI_API_KEY') || raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED')) {
    return {
      status: 503,
      message:
        'Gemini AI service requires a valid GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'AI quota limit reached. Please try again shortly or check Settings > Secrets.',
    };
  }
  return { status: 502, message: raw || 'AI request failed.' };
}

function calculateDistanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

async function startServer() {
  ensureSuperAdmin();

  const app = express();
  const port = Number(process.env.PORT || 3000);

  app.use(express.json({ limit: '8mb' }));

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'qyzylorda-smart-ai' });
  });

  // --- AUTHENTICATION & ROLES ---
  app.post('/api/auth/register', (req, res) => {
    const { name, email, password, role, department, preferredLanguage } = req.body ?? {};

    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80) {
      res.status(400).json({ error: 'Name must be between 2 and 80 characters.' });
      return;
    }
    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (typeof password !== 'string' || password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }
    if (!VALID_ROLES.includes(role)) {
      res.status(400).json({ error: 'Invalid user mode selected.' });
      return;
    }

    const assignedDept: DepartmentId | undefined =
      role === 'government'
        ? VALID_DEPARTMENTS.includes(department)
          ? department
          : 'administration'
        : undefined;

    const lang: Language =
      preferredLanguage === 'kk' || preferredLanguage === 'ru' || preferredLanguage === 'en'
        ? preferredLanguage
        : 'en';

    const db = getDb();
    const normalizedEmail = email.trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const { hash, salt } = hashPassword(password);
    const newUser = {
      id: `usr-${crypto.randomUUID().slice(0, 8)}`,
      name: name.trim(),
      email: normalizedEmail,
      role: role as UserRole,
      department: assignedDept,
      preferredLanguage: lang,
      createdAt: new Date().toISOString(),
      passwordHash: hash,
      passwordSalt: salt,
    };

    db.users.push(newUser);
    persistDb();

    const publicUser = sanitizeUser(newUser);
    const token = signSessionToken(publicUser);
    res.status(201).json({ user: publicUser, token });
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }
    const db = getDb();
    const normalizedEmail = email.trim().toLowerCase();
    const found = db.users.find((u) => u.email.toLowerCase() === normalizedEmail);
    if (!found || !verifyPassword(password, found.passwordHash, found.passwordSalt)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    const publicUser = sanitizeUser(found);
    const token = signSessionToken(publicUser);
    res.json({ user: publicUser, token });
  });

  app.post('/api/auth/demo-login', (req, res) => {
    if (process.env.ENABLE_DEMO_LOGIN === 'false') {
      res.status(403).json({ error: 'Demo login is disabled.' });
      return;
    }
    const { role, department } = req.body ?? {};
    if (!VALID_ROLES.includes(role)) {
      res.status(400).json({ error: 'Invalid demo role.' });
      return;
    }
    const db = getDb();
    let target = db.users.find(
      (u) =>
        u.isDemo &&
        u.role === role &&
        (role !== 'government' || u.department === (department || 'administration'))
    );
    if (!target) {
      target = db.users.find((u) => u.isDemo && u.role === role);
    }
    if (!target) {
      res.status(404).json({ error: 'Demo profile not found.' });
      return;
    }
    const publicUser = sanitizeUser(target);
    const token = signSessionToken(publicUser);
    res.json({ user: publicUser, token });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({ user: req.authUser });
  });

  // --- SUPER ADMIN ROLE SWITCHING & DB TELEMETRY ---
  app.post(
    '/api/admin/view-as',
    requireAuth,
    requireSuperAdmin,
    (req: AuthenticatedRequest, res) => {
      const { role, department } = req.body ?? {};
      if (!VALID_ROLES.includes(role)) {
        res.status(400).json({ error: 'Invalid target role.' });
        return;
      }
      const targetDept: DepartmentId | undefined =
        role === 'government'
          ? VALID_DEPARTMENTS.includes(department)
            ? department
            : 'administration'
          : undefined;

      const db = getDb();
      let target = db.users.find(
        (u) =>
          u.isDemo &&
          u.role === role &&
          (role !== 'government' || u.department === targetDept)
      );
      if (!target) {
        target = db.users.find((u) => u.isDemo && u.role === role);
      }
      if (!target) {
        res.status(404).json({ error: 'Matching demo profile not found.' });
        return;
      }
      const publicUser = sanitizeUser(target);
      const token = signSessionToken(publicUser);
      res.json({ user: publicUser, token });
    }
  );

  app.get('/api/admin/db-stats', requireAuth, requireSuperAdmin, (_req, res) => {
    res.json(getDbStats());
  });

  // --- CITY DATA BOOTSTRAP ---
  app.get('/api/city/overview', (_req, res) => {
    const db = getDb();
    res.json({
      complaints: db.complaints,
      cameraIncidents: db.cameraIncidents,
      emergencyAlerts: db.emergencyAlerts,
      emergencyThresholds: db.emergencyThresholds,
      notifications: db.notifications,
    });
  });

  // --- AI 109 COMPLAINT CLASSIFICATION & SUBMISSION ---
  app.get('/api/complaints', (_req, res) => {
    const db = getDb();
    res.json({ complaints: db.complaints });
  });

  app.post('/api/ai/classify-complaint', async (req, res) => {
    const { description, address, lat, lng, language, photoDataUrl } = req.body ?? {};
    if (typeof description !== 'string' || description.trim().length < 6) {
      res.status(400).json({ error: 'Please enter at least 6 characters describing the issue.' });
      return;
    }
    const lang: Language =
      language === 'kk' || language === 'ru' || language === 'en' ? language : 'en';
    const db = getDb();
    try {
      const analysis = await classifyComplaintWithAI({
        description: description.trim(),
        address: typeof address === 'string' ? address.trim() : undefined,
        lat: typeof lat === 'number' ? lat : undefined,
        lng: typeof lng === 'number' ? lng : undefined,
        language: lang,
        photoDataUrl: typeof photoDataUrl === 'string' ? photoDataUrl : undefined,
        existingComplaints: db.complaints,
      });
      res.json({ analysis });
    } catch (err) {
      const formatted = formatAiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/ai/voice-109-parse', async (req, res) => {
    const { transcript } = req.body ?? {};
    if (typeof transcript !== 'string' || transcript.trim().length < 3) {
      res.status(400).json({ error: 'Өтініш мәтіні тым қысқа.' });
      return;
    }
    try {
      const parsed = await parseKazakhVoiceComplaintWithAI(transcript.trim());
      res.json({ parsed });
    } catch (err) {
      const formatted = formatAiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/complaints', requireAuth, async (req: AuthenticatedRequest, res) => {
    const {
      title,
      description,
      category,
      priority,
      department,
      district,
      address,
      lat,
      lng,
      photoDataUrl,
      aiSummary,
      aiStructuredReport,
      duplicateOfId,
    } = req.body ?? {};

    if (typeof description !== 'string' || description.trim().length < 5) {
      res.status(400).json({ error: 'Complaint description is required.' });
      return;
    }
    if (typeof lat !== 'number' || typeof lng !== 'number' || Number.isNaN(lat) || Number.isNaN(lng)) {
      res.status(400).json({ error: 'Valid map coordinates are required.' });
      return;
    }

    const db = getDb();
    const cleanCategory: ComplaintCategory = VALID_CATEGORIES.includes(category)
      ? category
      : 'Other infrastructure';
    const cleanPriority: ComplaintPriority = VALID_PRIORITIES.includes(priority)
      ? priority
      : 'medium';
    const cleanDept: DepartmentId = VALID_DEPARTMENTS.includes(department)
      ? department
      : 'service_109';

    // Check geospatial cluster proximity (within 220m & same category)
    const nearbyMatches = db.complaints.filter(
      (c) =>
        c.category === cleanCategory &&
        calculateDistanceMeters(lat, lng, c.lat, c.lng) <= 220
    );

    const matchedParent = duplicateOfId
      ? db.complaints.find((c) => c.id === duplicateOfId)
      : nearbyMatches[0];

    const nextClusterCount = matchedParent ? matchedParent.clusterCount + 1 : 1;
    if (matchedParent) {
      for (const existing of db.complaints) {
        if (existing.id === matchedParent.id || existing.duplicateOfId === matchedParent.id) {
          existing.clusterCount = nextClusterCount;
        }
      }
    }

    const now = new Date().toISOString();
    const trackingNum = Math.floor(4900 + Math.random() * 4999);
    const newRecord: ComplaintRecord = {
      id: `cmp-109-${crypto.randomUUID().slice(0, 6)}`,
      trackingCode: `KZO-109-${trackingNum}`,
      userId: req.authUser!.id,
      authorName: req.authUser!.name,
      title:
        typeof title === 'string' && title.trim().length >= 3
          ? title.trim().slice(0, 120)
          : description.trim().slice(0, 72),
      description: description.trim().slice(0, 1500),
      category: cleanCategory,
      priority: cleanPriority,
      status: aiSummary ? 'AI Triaged' : 'Submitted',
      department: cleanDept,
      district:
        typeof district === 'string' && district.trim() ? district.trim() : 'Central District',
      address:
        typeof address === 'string' && address.trim()
          ? address.trim()
          : `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
      lat,
      lng,
      photoDataUrl:
        typeof photoDataUrl === 'string' && photoDataUrl.startsWith('data:image/')
          ? photoDataUrl
          : undefined,
      aiSummary: typeof aiSummary === 'string' ? aiSummary : undefined,
      aiStructuredReport:
        typeof aiStructuredReport === 'string' ? aiStructuredReport : undefined,
      duplicateOfId: matchedParent ? matchedParent.id : null,
      clusterCount: nextClusterCount,
      source: 'citizen_submission',
      createdAt: now,
      updatedAt: now,
    };

    db.complaints.unshift(newRecord);
    persistDb();

    res.status(201).json({ complaint: newRecord, complaints: db.complaints });
  });

  app.patch(
    '/api/complaints/:id',
    requireAuth,
    requireRole(['government']),
    (req: AuthenticatedRequest, res) => {
      const { id } = req.params;
      const { status, department, priority } = req.body ?? {};
      const db = getDb();
      const target = db.complaints.find((c) => c.id === id);
      if (!target) {
        res.status(404).json({ error: 'Complaint not found.' });
        return;
      }

      if (status && VALID_STATUSES.includes(status)) {
        target.status = status;
      }
      if (department && VALID_DEPARTMENTS.includes(department)) {
        target.department = department;
      }
      if (priority && VALID_PRIORITIES.includes(priority)) {
        target.priority = priority;
      }
      target.updatedAt = new Date().toISOString();
      persistDb();

      res.json({ complaint: target, complaints: db.complaints });
    }
  );

  // --- AI CAMERA MONITORING ---
  app.post(
    '/api/ai/analyze-camera',
    requireAuth,
    requireRole(['government']),
    async (req: AuthenticatedRequest, res) => {
      const { sampleId, imageDataUrl, cameraId, cameraName, district, lat, lng, language } =
        req.body ?? {};
      const lang: Language =
        language === 'kk' || language === 'ru' || language === 'en' ? language : 'en';

      try {
        const result = await analyzeCameraFrameWithAI({
          sampleId: typeof sampleId === 'string' ? sampleId : undefined,
          imageDataUrl: typeof imageDataUrl === 'string' ? imageDataUrl : undefined,
          cameraName: typeof cameraName === 'string' ? cameraName : 'Municipal Camera',
          language: lang,
        });

        const db = getDb();
        const incident = {
          id: `cam-inc-${crypto.randomUUID().slice(0, 6)}`,
          cameraId: typeof cameraId === 'string' ? cameraId : 'CAM-KZO-CUSTOM',
          cameraName: typeof cameraName === 'string' ? cameraName : 'Municipal Camera',
          district: typeof district === 'string' ? district : 'Central District',
          lat: typeof lat === 'number' ? lat : 44.8475,
          lng: typeof lng === 'number' ? lng : 65.4925,
          eventType: result.eventType,
          severity: result.severity,
          summary: result.summary,
          recommendedDepartment: result.recommendedDepartment,
          status: 'Detected' as const,
          boxes: result.boxes,
          detectedAt: new Date().toISOString(),
          source: 'gemini_vision_sample' as const,
        };

        db.cameraIncidents.unshift(incident);
        persistDb();

        res.json({ incident, cameraIncidents: db.cameraIncidents });
      } catch (err) {
        const formatted = formatAiError(err);
        res.status(formatted.status).json({ error: formatted.message });
      }
    }
  );

  app.post(
    '/api/camera-incidents/:id/forward',
    requireAuth,
    requireRole(['government']),
    (req: AuthenticatedRequest, res) => {
      const { id } = req.params;
      const db = getDb();
      const incident = db.cameraIncidents.find((i) => i.id === id);
      if (!incident) {
        res.status(404).json({ error: 'Camera incident not found.' });
        return;
      }

      if (incident.forwardedComplaintId) {
        res.json({ incident, complaints: db.complaints, cameraIncidents: db.cameraIncidents });
        return;
      }

      const categoryMap: Record<string, ComplaintCategory> = {
        'Traffic congestion': 'Public transportation',
        'Road accident': 'Public safety',
        'Smoke and fire': 'Public safety',
        'Flooding indicator': 'Environment',
        'Road obstruction': 'Roads',
        'Garbage accumulation': 'Garbage',
        'Normal operation': 'Other infrastructure',
      };

      const now = new Date().toISOString();
      const complaintId = `cmp-109-${crypto.randomUUID().slice(0, 6)}`;
      const trackingCode = `KZO-109-${Math.floor(5100 + Math.random() * 4800)}`;

      const forwardedComplaint: ComplaintRecord = {
        id: complaintId,
        trackingCode,
        userId: req.authUser!.id,
        authorName: `${req.authUser!.name} (AI Camera Dispatch)`,
        title: `[AI Camera ${incident.cameraId}] ${incident.eventType}`,
        description: incident.summary,
        category: categoryMap[incident.eventType] || 'Other infrastructure',
        priority: incident.severity,
        status: 'Assigned',
        department: incident.recommendedDepartment,
        district: incident.district,
        address: incident.cameraName,
        lat: incident.lat,
        lng: incident.lng,
        aiSummary: incident.summary,
        aiStructuredReport: `Confirmed by operator ${req.authUser!.name} from ${incident.cameraId} and forwarded to ${incident.recommendedDepartment}.`,
        duplicateOfId: null,
        clusterCount: 1,
        source: 'ai_camera_forward',
        createdAt: now,
        updatedAt: now,
      };

      incident.status = 'Forwarded to 109';
      incident.forwardedComplaintId = complaintId;
      db.complaints.unshift(forwardedComplaint);
      persistDb();

      res.json({
        incident,
        complaint: forwardedComplaint,
        complaints: db.complaints,
        cameraIncidents: db.cameraIncidents,
      });
    }
  );

  // --- EMERGENCY THRESHOLDS & ALERTS ---
  app.patch(
    '/api/emergency/thresholds',
    requireAuth,
    requireRole(['government']),
    (req: AuthenticatedRequest, res) => {
      const { warningWaterLevelMeters, criticalWaterLevelMeters, airQualityWarningAqi } =
        req.body ?? {};
      const db = getDb();
      if (
        typeof warningWaterLevelMeters !== 'number' ||
        typeof criticalWaterLevelMeters !== 'number' ||
        warningWaterLevelMeters < 2 ||
        criticalWaterLevelMeters <= warningWaterLevelMeters
      ) {
        res.status(400).json({
          error: 'Critical water level must exceed warning level (minimum 2.0 m).',
        });
        return;
      }

      db.emergencyThresholds = {
        warningWaterLevelMeters: Number(warningWaterLevelMeters.toFixed(2)),
        criticalWaterLevelMeters: Number(criticalWaterLevelMeters.toFixed(2)),
        airQualityWarningAqi:
          typeof airQualityWarningAqi === 'number' && airQualityWarningAqi >= 50
            ? Math.round(airQualityWarningAqi)
            : db.emergencyThresholds.airQualityWarningAqi,
        updatedAt: new Date().toISOString(),
        updatedBy: req.authUser!.name,
      };
      persistDb();

      res.json({ emergencyThresholds: db.emergencyThresholds });
    }
  );

  app.post(
    '/api/emergency/alerts',
    requireAuth,
    requireRole(['government']),
    (req: AuthenticatedRequest, res) => {
      const { title, description, severity, zone, lat, lng } = req.body ?? {};
      if (typeof title !== 'string' || title.trim().length < 4 || typeof description !== 'string') {
        res.status(400).json({ error: 'Alert title and description are required.' });
        return;
      }
      const db = getDb();
      const newAlert = {
        id: `emg-${crypto.randomUUID().slice(0, 6)}`,
        title: { kk: title.trim(), ru: title.trim(), en: title.trim() },
        description: {
          kk: description.trim(),
          ru: description.trim(),
          en: description.trim(),
        },
        severity:
          severity === 'critical' || severity === 'warning' || severity === 'advisory'
            ? severity
            : ('warning' as const),
        zone: typeof zone === 'string' && zone.trim() ? zone.trim() : 'Kyzylorda Urban Zone',
        lat: typeof lat === 'number' ? lat : 44.843,
        lng: typeof lng === 'number' ? lng : 65.485,
        radiusMeters: 850,
        active: true,
        issuedAt: new Date().toISOString(),
        source: 'operator_broadcast' as const,
      };

      db.emergencyAlerts.unshift(newAlert);
      db.notifications.unshift({
        id: `notif-${crypto.randomUUID().slice(0, 6)}`,
        title: newAlert.title,
        message: newAlert.description,
        channel: 'emergency',
        createdAt: newAlert.issuedAt,
      });
      persistDb();

      res.status(201).json({
        alert: newAlert,
        emergencyAlerts: db.emergencyAlerts,
        notifications: db.notifications,
      });
    }
  );

  // --- MULTILINGUAL AI ASSISTANT ---
  app.post('/api/ai/assistant', async (req, res) => {
    const { message, history, language, role } = req.body ?? {};
    if (typeof message !== 'string' || message.trim().length === 0) {
      res.status(400).json({ error: 'Message cannot be empty.' });
      return;
    }

    const lang: Language =
      language === 'kk' || language === 'ru' || language === 'en' ? language : 'en';
    const userRole: UserRole = VALID_ROLES.includes(role) ? role : 'resident';

    const db = getDb();
    const activeAlertsCount = db.emergencyAlerts.filter((a) => a.active).length;
    const open109Count = db.complaints.filter((c) => c.status !== 'Resolved').length;
    const contextSummary = `Active 109 Open Tickets: ${open109Count}. Total Tracked Complaints: ${db.complaints.length}. Active Emergency Advisories: ${activeAlertsCount} (Syr Darya demo hydro-sensor: 4.35 m, warning threshold: ${db.emergencyThresholds.warningWaterLevelMeters} m). Transit Routes: #1 Central Ring, #7 Tasboget–Center, #11 Railway Station–Left Bank, #18 Airport Express, #24 Akmeshit–University. Official Mobility Taxi Partner: SyrTaxi Partner Integration.`;

    try {
      const reply = await runCityAssistant({
        message: message.trim(),
        history: Array.isArray(history) ? (history as AssistantMessage[]) : [],
        language: lang,
        role: userRole,
        cityContextSummary: contextSummary,
      });
      res.json({ reply });
    } catch (err) {
      const formatted = formatAiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // --- VITE / STATIC SERVING ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`QYZYLORDA SMART AI server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
