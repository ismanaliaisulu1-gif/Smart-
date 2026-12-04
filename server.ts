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
  MissingChildCase,
  UserRole,
} from './src/types/city.ts';
import {
  ensureSuperAdmin,
  generateAttributeCameraMatches,
  getDb,
  getDbStats,
  hashPassword,
  haversineKmServer,
  persistDb,
  sanitizeUser,
  verifyPassword,
} from './src/server/store.ts';
import {
  requireAuth,
  requireRole,
  requireSuperAdmin,
  signSessionToken,
  verifySessionToken,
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
      homeLat: role === 'resident' ? 44.8484 : undefined,
      homeLng: role === 'resident' ? 65.4906 : undefined,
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

  app.get('/api/auth/superadmin-status', (_req, res) => {
    const viaEnv = Boolean(
      process.env.SUPERADMIN_EMAIL?.trim() &&
        (process.env.SUPERADMIN_PASSWORD?.length ?? 0) >= 8
    );
    const db = getDb();
    const hasSuperAdmin = db.users.some((u) => u.isSuperAdmin);
    res.json({ configured: viaEnv || hasSuperAdmin, viaEnv });
  });

  app.post('/api/auth/superadmin-setup', (req, res) => {
    const viaEnv = Boolean(
      process.env.SUPERADMIN_EMAIL?.trim() &&
        (process.env.SUPERADMIN_PASSWORD?.length ?? 0) >= 8
    );
    const db = getDb();
    if (viaEnv || db.users.some((u) => u.isSuperAdmin)) {
      res.status(409).json({ error: 'Super Admin account is already configured.' });
      return;
    }

    const { name, email, password, preferredLanguage } = req.body ?? {};
    const cleanName = typeof name === 'string' && name.trim().length >= 2 ? name.trim().slice(0, 80) : 'Super Admin';
    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Super Admin password must be at least 8 characters.' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const lang: Language =
      preferredLanguage === 'kk' || preferredLanguage === 'ru' || preferredLanguage === 'en'
        ? preferredLanguage
        : 'kk';

    const { hash, salt } = hashPassword(password);
    const superAdmin = {
      id: 'superadmin',
      name: cleanName,
      email: normalizedEmail,
      role: 'government' as const,
      department: 'administration' as const,
      preferredLanguage: lang,
      createdAt: new Date().toISOString(),
      isDemo: false,
      isSuperAdmin: true,
      passwordHash: hash,
      passwordSalt: salt,
    };

    db.users.unshift(superAdmin);
    persistDb();

    const publicUser = sanitizeUser(superAdmin);
    const token = signSessionToken(publicUser);
    res.status(201).json({ user: publicUser, token });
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

  // --- MISSING CHILD MODULE (БАЛА ІЗДЕУ) ---
  const SAFE_IMAGE_DATA_URL = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/;

  const getOptionalAuthUser = (req: express.Request) => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) return null;
    return verifySessionToken(header.slice('Bearer '.length).trim());
  };

  const isMissingChildAdmin = (u: AuthenticatedRequest['authUser'] | null | undefined): boolean =>
    Boolean(
      u &&
        u.role === 'government' &&
        (u.department === 'administration' || u.department === 'emergency' || u.isSuperAdmin)
    );

  const sanitizeMissingChildForViewer = (
    c: MissingChildCase,
    viewer: AuthenticatedRequest['authUser'] | null
  ): MissingChildCase | null => {
    const userLat = typeof viewer?.homeLat === 'number' ? viewer.homeLat : 44.8489;
    const userLng = typeof viewer?.homeLng === 'number' ? viewer.homeLng : 65.4912;
    const inUserZone = haversineKmServer(userLat, userLng, c.lat, c.lng) <= c.searchRadiusKm;

    if (isMissingChildAdmin(viewer)) {
      return { ...c, inUserZone };
    }

    if (viewer && viewer.id === c.reporterUserId) {
      return {
        ...c,
        parentPhone: undefined,
        photoDataUrl: undefined, // Photo strictly visible only to Akimat & operators
        cameraMatches: [],
        auditLog: [],
        sightings: c.sightings.map((s) => ({
          ...s,
          reporterName: 'Тұрғын / Resident',
        })),
        inUserZone,
      };
    }

    // Other residents / guests see ONLY approved active searching cases with alert sent, without PII/photo/phone
    if (c.status === 'searching' && c.alertSent) {
      return {
        id: c.id,
        caseCode: c.caseCode,
        status: c.status,
        reporterUserId: '',
        reporterName: '',
        childName: '',
        age: c.age,
        gender: c.gender,
        heightCm: c.heightCm,
        clothingColor: c.clothingColor,
        clothingType: c.clothingType,
        distinguishingMarks: c.distinguishingMarks,
        lastSeenTime: c.lastSeenTime,
        lastSeenAddress: c.lastSeenAddress,
        lat: c.lat,
        lng: c.lng,
        searchRadiusKm: c.searchRadiusKm,
        alertSent: c.alertSent,
        alertSentAt: c.alertSentAt,
        reachedResidentsCount: c.reachedResidentsCount,
        cameraMatches: [],
        sightings: [],
        auditLog: [],
        inUserZone,
        createdAt: c.createdAt,
        updatedAt: c.updatedAt,
      };
    }

    return null;
  };

  const sortMissingChildCases = (list: MissingChildCase[]): MissingChildCase[] => {
    const rank: Record<MissingChildCase['status'], number> = {
      pending_review: 0,
      searching: 1,
      found: 2,
      closed: 3,
      rejected: 4,
    };
    return [...list].sort((a, b) => {
      const diff = rank[a.status] - rank[b.status];
      if (diff !== 0) return diff;
      return b.createdAt.localeCompare(a.createdAt);
    });
  };

  app.get('/api/missing-child', (req, res) => {
    const viewer = getOptionalAuthUser(req);
    const db = getDb();
    const visible = sortMissingChildCases(db.missingChildCases)
      .map((c) => sanitizeMissingChildForViewer(c, viewer))
      .filter((item): item is MissingChildCase => item !== null);
    res.json({ cases: visible });
  });

  app.post(
    '/api/missing-child',
    requireAuth,
    requireRole(['resident']),
    (req: AuthenticatedRequest, res) => {
      const {
        childName,
        age,
        gender,
        heightCm,
        clothingColor,
        clothingType,
        distinguishingMarks,
        lastSeenTime,
        lastSeenAddress,
        lat,
        lng,
        photoDataUrl,
        parentPhone,
      } = req.body ?? {};

      if (typeof childName !== 'string' || childName.trim().length < 2 || childName.trim().length > 80) {
        res.status(400).json({ error: 'Child name is required (2–80 characters).' });
        return;
      }
      const parsedAge = Number(age);
      if (!Number.isFinite(parsedAge) || parsedAge < 1 || parsedAge > 17) {
        res.status(400).json({ error: 'Child age must be between 1 and 17.' });
        return;
      }
      const parsedHeight = Number(heightCm);
      if (!Number.isFinite(parsedHeight) || parsedHeight < 45 || parsedHeight > 200) {
        res.status(400).json({ error: 'Approximate height must be between 45 and 200 cm.' });
        return;
      }
      if (typeof clothingColor !== 'string' || clothingColor.trim().length < 2) {
        res.status(400).json({ error: 'Clothing color is required.' });
        return;
      }
      if (typeof clothingType !== 'string' || clothingType.trim().length < 2) {
        res.status(400).json({ error: 'Clothing type is required.' });
        return;
      }
      if (typeof lastSeenTime !== 'string' || lastSeenTime.trim().length < 2) {
        res.status(400).json({ error: 'Last seen time is required.' });
        return;
      }
      if (typeof lastSeenAddress !== 'string' || lastSeenAddress.trim().length < 2) {
        res.status(400).json({ error: 'Last seen location is required.' });
        return;
      }
      if (
        typeof lat !== 'number' ||
        typeof lng !== 'number' ||
        Number.isNaN(lat) ||
        Number.isNaN(lng) ||
        lat < 43 ||
        lat > 47 ||
        lng < 60 ||
        lng > 69
      ) {
        res.status(400).json({ error: 'Valid Kyzylorda map coordinates are required.' });
        return;
      }
      if (typeof parentPhone !== 'string' || parentPhone.trim().length < 7 || parentPhone.trim().length > 30) {
        res.status(400).json({ error: 'Valid parent contact phone is required.' });
        return;
      }

      let safePhoto: string | undefined;
      if (typeof photoDataUrl === 'string' && photoDataUrl.trim().length > 0) {
        if (photoDataUrl.length > 3_500_000 || !SAFE_IMAGE_DATA_URL.test(photoDataUrl)) {
          res.status(400).json({ error: 'Photo must be a valid PNG, JPEG, or WebP image under 2.5 MB.' });
          return;
        }
        safePhoto = photoDataUrl;
      }

      const db = getDb();
      const now = new Date().toISOString();
      const caseCode = `MC-KZO-${Math.floor(100 + Math.random() * 900)}`;
      const newCase: MissingChildCase = {
        id: `mc-${crypto.randomUUID().slice(0, 8)}`,
        caseCode,
        status: 'pending_review',
        reporterUserId: req.authUser!.id,
        reporterName: req.authUser!.name,
        childName: childName.trim().slice(0, 80),
        age: Math.round(parsedAge),
        gender: gender === 'girl' ? 'girl' : 'boy',
        heightCm: Math.round(parsedHeight),
        clothingColor: clothingColor.trim().slice(0, 60),
        clothingType: clothingType.trim().slice(0, 100),
        distinguishingMarks:
          typeof distinguishingMarks === 'string' ? distinguishingMarks.trim().slice(0, 240) : '',
        lastSeenTime: lastSeenTime.trim().slice(0, 40),
        lastSeenAddress: lastSeenAddress.trim().slice(0, 160),
        lat: Number(lat.toFixed(5)),
        lng: Number(lng.toFixed(5)),
        photoDataUrl: safePhoto,
        parentPhone: parentPhone.trim().slice(0, 30),
        searchRadiusKm: 1.5,
        alertSent: false,
        reachedResidentsCount: 0,
        cameraMatches: [],
        sightings: [],
        auditLog: [
          {
            id: `aud-${crypto.randomUUID().slice(0, 6)}`,
            action: 'REPORT_SUBMITTED',
            actorName: req.authUser!.name,
            actorRole: 'resident',
            details: `Жаңа өтініш тіркелді (${caseCode}), статус: Тексерілуде`,
            timestamp: now,
          },
        ],
        createdAt: now,
        updatedAt: now,
      };

      db.missingChildCases.unshift(newCase);
      persistDb();

      const visible = sortMissingChildCases(db.missingChildCases)
        .map((item) => sanitizeMissingChildForViewer(item, req.authUser!))
        .filter((item): item is MissingChildCase => item !== null);

      res.status(201).json({
        case: sanitizeMissingChildForViewer(newCase, req.authUser!),
        cases: visible,
      });
    }
  );

  app.post('/api/missing-child/:id/approve', requireAuth, (req: AuthenticatedRequest, res) => {
    if (!isMissingChildAdmin(req.authUser)) {
      res.status(403).json({ error: 'Only Administration or Emergency Department can verify missing child cases.' });
      return;
    }

    const db = getDb();
    const target = db.missingChildCases.find((c) => c.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Missing child case not found.' });
      return;
    }

    const { decision, radiusKm, reason } = req.body ?? {};
    const now = new Date().toISOString();
    const actorRole = `government/${req.authUser!.department || 'administration'}`;

    if (decision === 'reject') {
      target.status = 'rejected';
      target.rejectionReason =
        typeof reason === 'string' && reason.trim()
          ? reason.trim().slice(0, 200)
          : 'Тексеру нәтижесінде қабылданбады';
      target.updatedAt = now;
      target.auditLog.unshift({
        id: `aud-${crypto.randomUUID().slice(0, 6)}`,
        action: 'CASE_REJECTED',
        actorName: req.authUser!.name,
        actorRole,
        details: target.rejectionReason,
        timestamp: now,
      });
      persistDb();
      res.json({ case: target, cases: sortMissingChildCases(db.missingChildCases) });
      return;
    }

    const rawRadius = typeof radiusKm === 'number' ? radiusKm : target.searchRadiusKm || 2.0;
    const clampedRadius = Math.max(0.5, Math.min(5.0, Math.round(rawRadius * 2) / 2));

    if (decision === 'update_radius' && target.status === 'searching') {
      target.searchRadiusKm = clampedRadius;
      target.cameraMatches = generateAttributeCameraMatches({
        lat: target.lat,
        lng: target.lng,
        radiusKm: clampedRadius,
        clothingColor: target.clothingColor,
        clothingType: target.clothingType,
        heightCm: target.heightCm,
        age: target.age,
      });
      target.updatedAt = now;
      target.auditLog.unshift({
        id: `aud-${crypto.randomUUID().slice(0, 6)}`,
        action: 'RADIUS_UPDATED',
        actorName: req.authUser!.name,
        actorRole,
        details: `Іздеу радиусы ${clampedRadius.toFixed(1)} км болып жаңартылды`,
        timestamp: now,
      });
      persistDb();
      res.json({ case: target, cases: sortMissingChildCases(db.missingChildCases) });
      return;
    }

    if (target.status !== 'pending_review' && target.status !== 'searching') {
      res.status(400).json({ error: 'Closed or resolved cases cannot be re-approved.' });
      return;
    }

    target.status = 'searching';
    target.searchRadiusKm = clampedRadius;
    target.approvedBy = req.authUser!.name;
    target.approvedAt = now;
    target.updatedAt = now;
    target.cameraMatches = generateAttributeCameraMatches({
      lat: target.lat,
      lng: target.lng,
      radiusKm: clampedRadius,
      clothingColor: target.clothingColor,
      clothingType: target.clothingType,
      heightCm: target.heightCm,
      age: target.age,
    });
    target.auditLog.unshift({
      id: `aud-${crypto.randomUUID().slice(0, 6)}`,
      action: 'CASE_APPROVED',
      actorName: req.authUser!.name,
      actorRole,
      details: `Өтініш расталды, іздеу радиусы: ${clampedRadius.toFixed(1)} км, ${target.cameraMatches.length} AI камера кадры табылды`,
      timestamp: now,
    });

    persistDb();
    res.json({ case: target, cases: sortMissingChildCases(db.missingChildCases) });
  });

  app.post('/api/missing-child/:id/alert', requireAuth, (req: AuthenticatedRequest, res) => {
    if (!isMissingChildAdmin(req.authUser)) {
      res.status(403).json({ error: 'Only Administration or Emergency Department can dispatch zone alerts.' });
      return;
    }

    const db = getDb();
    const target = db.missingChildCases.find((c) => c.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Missing child case not found.' });
      return;
    }
    if (target.status !== 'searching') {
      res.status(400).json({ error: 'Case must be approved before sending zone alerts.' });
      return;
    }

    const { radiusKm } = req.body ?? {};
    if (typeof radiusKm === 'number' && !Number.isNaN(radiusKm)) {
      target.searchRadiusKm = Math.max(0.5, Math.min(5.0, Math.round(radiusKm * 2) / 2));
    }

    const registeredResidentsInZone = db.users.filter((u) => {
      if (u.role !== 'resident') return false;
      const uLat = typeof u.homeLat === 'number' ? u.homeLat : 44.8489;
      const uLng = typeof u.homeLng === 'number' ? u.homeLng : 65.4912;
      return haversineKmServer(uLat, uLng, target.lat, target.lng) <= target.searchRadiusKm;
    }).length;

    // Realistic Kyzylorda neighborhood density estimate within chosen radius (demo SMS count)
    const simulatedZoneResidents = Math.max(
      12,
      Math.round(Math.PI * target.searchRadiusKm * target.searchRadiusKm * 11) + registeredResidentsInZone
    );

    const now = new Date().toISOString();
    target.alertSent = true;
    target.alertSentAt = now;
    target.reachedResidentsCount = simulatedZoneResidents;
    target.updatedAt = now;

    const clothesSummary = `${target.clothingColor} ${target.clothingType}`.trim();
    db.notifications.unshift({
      id: `notif-mc-${crypto.randomUUID().slice(0, 6)}`,
      title: {
        kk: `ШҰҒЫЛ: Бала жоғалды (${target.age} жас) — ${target.searchRadiusKm.toFixed(1)} км аймақ`,
        ru: `СРОЧНО: Пропал ребёнок (${target.age} лет) — зона ${target.searchRadiusKm.toFixed(1)} км`,
        en: `URGENT: Missing Child (${target.age} yrs) — ${target.searchRadiusKm.toFixed(1)} km zone`,
      },
      message: {
        kk: `Бала жоғалды: ${target.age} жас, ${clothesSummary}, соңғы рет ${target.lastSeenAddress} (${target.lastSeenTime}) көрген. Көрсеңіз 102 немесе 109-ға хабарласыңыз.`,
        ru: `Пропал ребёнок: ${target.age} лет, ${clothesSummary}, последний раз видели: ${target.lastSeenAddress} (${target.lastSeenTime}). Если видели — звоните 102 или 109.`,
        en: `Missing child: ${target.age} yrs, ${clothesSummary}, last seen at ${target.lastSeenAddress} (${target.lastSeenTime}). If seen, call 102 or 109.`,
      },
      channel: 'missing_child',
      createdAt: now,
    });

    target.auditLog.unshift({
      id: `aud-${crypto.randomUUID().slice(0, 6)}`,
      action: 'ZONE_ALERT_SENT',
      actorName: req.authUser!.name,
      actorRole: `government/${req.authUser!.department || 'administration'}`,
      details: `${target.searchRadiusKm.toFixed(1)} км аймаққа хабарлама жіберілді · SMS жіберілді: ${simulatedZoneResidents} адам (демо)`,
      timestamp: now,
    });

    persistDb();
    res.json({
      case: target,
      cases: sortMissingChildCases(db.missingChildCases),
      notifications: db.notifications,
      reachedResidentsCount: simulatedZoneResidents,
    });
  });

  app.post('/api/missing-child/:id/sighting', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const target = db.missingChildCases.find((c) => c.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Missing child case not found.' });
      return;
    }
    if (target.status !== 'searching' || !target.alertSent) {
      res.status(400).json({ error: 'Sightings can only be reported for active searching cases.' });
      return;
    }

    const { locationNote, description, lat, lng } = req.body ?? {};
    if (typeof locationNote !== 'string' || locationNote.trim().length < 2) {
      res.status(400).json({ error: 'Please specify where you saw the child.' });
      return;
    }
    if (typeof description !== 'string' || description.trim().length < 4) {
      res.status(400).json({ error: 'Please provide a brief description.' });
      return;
    }

    const now = new Date().toISOString();
    const sighting = {
      id: `sight-${crypto.randomUUID().slice(0, 6)}`,
      reporterUserId: req.authUser!.id,
      reporterName: req.authUser!.name,
      lat: typeof lat === 'number' && !Number.isNaN(lat) ? Number(lat.toFixed(5)) : target.lat,
      lng: typeof lng === 'number' && !Number.isNaN(lng) ? Number(lng.toFixed(5)) : target.lng,
      locationNote: locationNote.trim().slice(0, 160),
      description: description.trim().slice(0, 400),
      createdAt: now,
    };

    target.sightings.unshift(sighting);
    target.updatedAt = now;
    target.auditLog.unshift({
      id: `aud-${crypto.randomUUID().slice(0, 6)}`,
      action: 'SIGHTING_REPORTED',
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      details: `«Мен көрдім» хабарламасы: ${sighting.locationNote}`,
      timestamp: now,
    });

    persistDb();
    res.status(201).json({
      sighting,
      case: sanitizeMissingChildForViewer(target, req.authUser!),
    });
  });

  app.post(
    '/api/missing-child/:id/camera-match/:matchId',
    requireAuth,
    (req: AuthenticatedRequest, res) => {
      if (!isMissingChildAdmin(req.authUser)) {
        res.status(403).json({ error: 'Only Administration or Emergency Department operators can review AI matches.' });
        return;
      }

      const db = getDb();
      const target = db.missingChildCases.find((c) => c.id === req.params.id);
      if (!target) {
        res.status(404).json({ error: 'Missing child case not found.' });
        return;
      }

      const match = target.cameraMatches.find((m) => m.id === req.params.matchId);
      if (!match) {
        res.status(404).json({ error: 'Camera match not found.' });
        return;
      }

      const { decision } = req.body ?? {};
      if (decision !== 'confirmed' && decision !== 'dismissed') {
        res.status(400).json({ error: 'Decision must be confirmed or dismissed.' });
        return;
      }

      const now = new Date().toISOString();
      match.operatorDecision = decision;
      match.reviewedBy = req.authUser!.name;
      match.reviewedAt = now;
      target.updatedAt = now;
      target.auditLog.unshift({
        id: `aud-${crypto.randomUUID().slice(0, 6)}`,
        action: decision === 'confirmed' ? 'CAMERA_MATCH_CONFIRMED' : 'CAMERA_MATCH_DISMISSED',
        actorName: req.authUser!.name,
        actorRole: `government/${req.authUser!.department || 'administration'}`,
        details: `${match.cameraId} (${match.similarityPct}%): ${
          decision === 'confirmed' ? 'Оператор растады' : 'Оператор ұқсамайды деп белгіледі'
        }`,
        timestamp: now,
      });

      persistDb();
      res.json({ case: target, cases: sortMissingChildCases(db.missingChildCases) });
    }
  );

  app.post('/api/missing-child/:id/resolve', requireAuth, (req: AuthenticatedRequest, res) => {
    if (!isMissingChildAdmin(req.authUser)) {
      res.status(403).json({ error: 'Only Administration or Emergency Department can close cases.' });
      return;
    }

    const db = getDb();
    const target = db.missingChildCases.find((c) => c.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Missing child case not found.' });
      return;
    }

    const { outcome } = req.body ?? {};
    const finalStatus = outcome === 'closed' ? 'closed' : 'found';
    const now = new Date().toISOString();

    // Privacy safeguard: wipe photo and personal identifiers, preserve only anonymized statistics & audit log
    target.status = finalStatus;
    target.resolvedAt = now;
    target.resolvedBy = req.authUser!.name;
    target.updatedAt = now;
    target.privacyWiped = true;
    target.photoDataUrl = undefined;
    target.parentPhone = undefined;
    target.childName = 'Анонимделген';
    target.reporterName = 'Анонимделген';
    target.distinguishingMarks = '';
    target.sightings = target.sightings.map((s) => ({
      ...s,
      reporterName: 'Анонимделген',
    }));

    target.auditLog.unshift({
      id: `aud-${crypto.randomUUID().slice(0, 6)}`,
      action: finalStatus === 'found' ? 'CASE_FOUND_PRIVACY_WIPED' : 'CASE_CLOSED_PRIVACY_WIPED',
      actorName: req.authUser!.name,
      actorRole: `government/${req.authUser!.department || 'administration'}`,
      details:
        finalStatus === 'found'
          ? 'Бала табылды. Фото және жеке деректер өшірілді (тек статистика сақталды).'
          : 'Іс жабылды. Фото және жеке деректер өшірілді (тек статистика сақталды).',
      timestamp: now,
    });

    persistDb();
    res.json({ case: target, cases: sortMissingChildCases(db.missingChildCases) });
  });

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
