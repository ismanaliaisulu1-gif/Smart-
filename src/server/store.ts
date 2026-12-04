import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import type {
  AuthUser,
  CameraIncident,
  ComplaintRecord,
  DbStats,
  DepartmentId,
  EmergencyAlert,
  EmergencyThresholds,
  Language,
  MissingChildCameraMatch,
  MissingChildCase,
  NotificationItem,
  UserRole,
} from '../types/city.ts';

export interface StoredUser extends AuthUser {
  passwordHash: string;
  passwordSalt: string;
}

export interface CityDatabase {
  users: StoredUser[];
  complaints: ComplaintRecord[];
  cameraIncidents: CameraIncident[];
  emergencyAlerts: EmergencyAlert[];
  emergencyThresholds: EmergencyThresholds;
  notifications: NotificationItem[];
  missingChildCases: MissingChildCase[];
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const SQLITE_DB_PATH = path.join(DATA_DIR, 'qyzylorda.db');
const LEGACY_JSON_DB_PATH = path.join(DATA_DIR, 'qyzylorda-db.json');

export function hashPassword(password: string, existingSalt?: string): { hash: string; salt: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash: derived, salt };
}

export function verifyPassword(password: string, hash: string, salt: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(hash, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export function haversineKmServer(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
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

export interface CityCameraNode {
  cameraId: string;
  cameraName: string;
  district: string;
  lat: number;
  lng: number;
}

export const CITY_CAMERA_NODES: CityCameraNode[] = [
  {
    cameraId: 'CAM-KZO-014',
    cameraName: 'Жібек жолы & Қорқыт Ата қиылысы',
    district: 'Орталық аудан',
    lat: 44.8442,
    lng: 65.4976,
  },
  {
    cameraId: 'CAM-KZO-007',
    cameraName: 'Орталық алаң — Әйтеке би саябағы',
    district: 'Орталық аудан',
    lat: 44.8491,
    lng: 65.4898,
  },
  {
    cameraId: 'CAM-KZO-021',
    cameraName: 'Абай даңғылы — №3 мектеп маңы',
    district: 'Орталық аудан',
    lat: 44.8524,
    lng: 65.4945,
  },
  {
    cameraId: 'CAM-SYR-003',
    cameraName: 'Сырдария жағалауы — Гидробекет №2',
    district: 'Оңтүстік жағалау',
    lat: 44.8352,
    lng: 65.4798,
  },
  {
    cameraId: 'CAM-KZO-032',
    cameraName: 'Ақмешіт шағын ауданы — Орталық аялдама',
    district: 'Ақмешіт',
    lat: 44.8594,
    lng: 65.5021,
  },
  {
    cameraId: 'CAM-KZO-045',
    cameraName: 'Сол жағалау — Тәуелсіздік даңғылы',
    district: 'Сол жағалау',
    lat: 44.8295,
    lng: 65.4682,
  },
];

export function generateAttributeCameraMatches(params: {
  lat: number;
  lng: number;
  radiusKm: number;
  clothingColor: string;
  clothingType: string;
  heightCm: number;
  age: number;
}): MissingChildCameraMatch[] {
  const { lat, lng, radiusKm, clothingColor, clothingType, heightCm, age } = params;
  const ranked = CITY_CAMERA_NODES.map((cam) => ({
    cam,
    dist: haversineKmServer(lat, lng, cam.lat, cam.lng),
  }))
    .sort((a, b) => a.dist - b.dist);

  const inside = ranked.filter((item) => item.dist <= Math.max(radiusKm, 0.8));
  const selected = (inside.length >= 2 ? inside : ranked).slice(0, 3);
  const now = Date.now();
  const baseScores = [78, 71, 63];

  return selected.map(({ cam, dist }, idx) => {
    const minutesAgo = 6 + idx * 9;
    const capturedAt = new Date(now - minutesAgo * 60_000).toISOString();
    const roundedDist = Number(dist.toFixed(2));
    const score = Math.max(54, Math.min(89, baseScores[idx] - Math.round(dist * 2)));
    const clothes = `${clothingColor} ${clothingType}`.trim();
    return {
      id: `match-${cam.cameraId.toLowerCase()}-${idx + 1}`,
      cameraId: cam.cameraId,
      cameraName: cam.cameraName,
      district: cam.district,
      lat: cam.lat,
      lng: cam.lng,
      capturedAt,
      similarityPct: score,
      matchedAttributes: {
        kk: `${clothes}, бойы ~${heightCm} см, жасы ~${age} шамасында (${roundedDist} км)`,
        ru: `${clothes}, рост ~${heightCm} см, возраст ~${age} лет (${roundedDist} км)`,
        en: `${clothes}, height ~${heightCm} cm, approx. age ${age} (${roundedDist} km)`,
      },
      operatorDecision: 'pending',
      distanceKm: roundedDist,
    };
  });
}

function createDemoMissingChildCases(): MissingChildCase[] {
  return [
    {
      id: 'mc-demo-001',
      caseCode: 'MC-KZO-104',
      status: 'searching',
      reporterUserId: 'demo-resident-parent',
      reporterName: 'Гүлнар Сәрсенова',
      childName: 'Әлихан',
      age: 7,
      gender: 'boy',
      heightCm: 122,
      clothingColor: 'Қызыл',
      clothingType: 'куртка, көк шалбар',
      distinguishingMarks: 'Қара рюкзагы бар, ақ кроссовка',
      lastSeenTime: '15:20',
      lastSeenAddress: 'Орталық алаң, Әйтеке би саябағы маңы',
      lat: 44.8482,
      lng: 65.4895,
      parentPhone: '+7 (701) 555-01-48',
      searchRadiusKm: 2.0,
      alertSent: true,
      alertSentAt: '2026-12-04T09:30:00.000Z',
      reachedResidentsCount: 142,
      cameraMatches: [
        {
          id: 'match-demo-01',
          cameraId: 'CAM-KZO-007',
          cameraName: 'Орталық алаң — Әйтеке би саябағы',
          district: 'Орталық аудан',
          lat: 44.8491,
          lng: 65.4898,
          capturedAt: '2026-12-04T09:24:00.000Z',
          similarityPct: 78,
          matchedAttributes: {
            kk: 'Қызыл куртка, бойы ~120 см, қара рюкзак (0.11 км)',
            ru: 'Красная куртка, рост ~120 см, чёрный рюкзак (0.11 км)',
            en: 'Red jacket, height ~120 cm, black backpack (0.11 km)',
          },
          operatorDecision: 'pending',
          distanceKm: 0.11,
        },
        {
          id: 'match-demo-02',
          cameraId: 'CAM-KZO-014',
          cameraName: 'Жібек жолы & Қорқыт Ата қиылысы',
          district: 'Орталық аудан',
          lat: 44.8442,
          lng: 65.4976,
          capturedAt: '2026-12-04T09:31:00.000Z',
          similarityPct: 72,
          matchedAttributes: {
            kk: 'Қызыл куртка, бойы ~122 см, жасы ~7 шамасында (0.78 км)',
            ru: 'Красная куртка, рост ~122 см, возраст ~7 лет (0.78 км)',
            en: 'Red jacket, height ~122 cm, approx. age 7 (0.78 km)',
          },
          operatorDecision: 'pending',
          distanceKm: 0.78,
        },
        {
          id: 'match-demo-03',
          cameraId: 'CAM-KZO-021',
          cameraName: 'Абай даңғылы — №3 мектеп маңы',
          district: 'Орталық аудан',
          lat: 44.8524,
          lng: 65.4945,
          capturedAt: '2026-12-04T09:38:00.000Z',
          similarityPct: 64,
          matchedAttributes: {
            kk: 'Қызыл сырт киім, бойы ~125 см, батысқа бағытталған (0.61 км)',
            ru: 'Красная верхняя одежда, рост ~125 см, движется на запад (0.61 км)',
            en: 'Red outerwear, height ~125 cm, heading west (0.61 km)',
          },
          operatorDecision: 'pending',
          distanceKm: 0.61,
        },
      ],
      sightings: [
        {
          id: 'sight-demo-01',
          reporterUserId: 'demo-resident',
          reporterName: 'Aigerim Seitova',
          lat: 44.8475,
          lng: 65.4922,
          locationNote: 'Әйтеке би көшесі, дәріхана жанында',
          description: 'Қызыл курткалы бала саябақтан шығып, аялдама жаққа қарай жүрді.',
          createdAt: '2026-12-04T09:40:00.000Z',
        },
      ],
      auditLog: [
        {
          id: 'aud-demo-01',
          action: 'REPORT_SUBMITTED',
          actorName: 'Гүлнар Сәрсенова',
          actorRole: 'resident',
          details: 'Жоғалған бала туралы өтініш тіркелді (MC-KZO-104)',
          timestamp: '2026-12-04T09:22:00.000Z',
        },
        {
          id: 'aud-demo-02',
          action: 'CASE_APPROVED',
          actorName: 'Nurlan Akhmetov',
          actorRole: 'government/administration',
          details: 'Өтініш расталды, іздеу радиусы: 2.0 км',
          timestamp: '2026-12-04T09:28:00.000Z',
        },
        {
          id: 'aud-demo-03',
          action: 'ZONE_ALERT_SENT',
          actorName: 'Nurlan Akhmetov',
          actorRole: 'government/administration',
          details: '2.0 км аймақтағы тұрғындарға демо SMS/хабарлама жіберілді (142 адам)',
          timestamp: '2026-12-04T09:30:00.000Z',
        },
      ],
      approvedBy: 'Nurlan Akhmetov',
      approvedAt: '2026-12-04T09:28:00.000Z',
      createdAt: '2026-12-04T09:22:00.000Z',
      updatedAt: '2026-12-04T09:40:00.000Z',
    },
  ];
}

function createDemoUser(
  id: string,
  name: string,
  email: string,
  role: UserRole,
  department: DepartmentId | undefined,
  preferredLanguage: Language,
  homeLat?: number,
  homeLng?: number
): StoredUser {
  const demoSecret = crypto.randomBytes(24).toString('hex');
  const { hash, salt } = hashPassword(demoSecret);
  return {
    id,
    name,
    email,
    role,
    department,
    preferredLanguage,
    createdAt: '2026-11-10T08:00:00.000Z',
    isDemo: true,
    homeLat,
    homeLng,
    passwordHash: hash,
    passwordSalt: salt,
  };
}

function createInitialDatabase(): CityDatabase {
  const users: StoredUser[] = [
    createDemoUser('demo-resident', 'Aigerim Seitova', 'resident@qyzylorda.demo', 'resident', undefined, 'kk', 44.8489, 65.4912),
    createDemoUser('demo-tourist', 'Daniel Mercer', 'tourist@qyzylorda.demo', 'tourist', undefined, 'en', 44.8470, 65.4880),
    createDemoUser('demo-gov-admin', 'Nurlan Akhmetov', 'admin@akimat-qyzylorda.demo', 'government', 'administration', 'ru'),
    createDemoUser('demo-gov-109', 'Madina Zhaksylykova', 'operator109@qyzylorda.demo', 'government', 'service_109', 'kk'),
    createDemoUser('demo-gov-emergency', 'Yerlan Tolegenov', 'dchs@qyzylorda.demo', 'government', 'emergency', 'ru'),
    createDemoUser('demo-gov-transport', 'Baurzhan Kassymov', 'transport@qyzylorda.demo', 'government', 'transport', 'kk'),
    createDemoUser('demo-gov-housing', 'Saule Omarova', 'housing@qyzylorda.demo', 'government', 'housing_municipal', 'ru'),
    createDemoUser('demo-gov-infra', 'Timur Iskakov', 'infra@qyzylorda.demo', 'government', 'infrastructure', 'en'),
  ];

  const complaints: ComplaintRecord[] = [
    {
      id: 'cmp-109-001',
      trackingCode: 'KZO-109-4821',
      userId: 'demo-resident',
      authorName: 'Aigerim Seitova',
      title: 'Asphalt potholes near Aiteke Bi & Zheltoksan intersection',
      description: 'Deep asphalt depressions on the eastbound lane causing bus delays and sudden braking near School #3.',
      category: 'Roads',
      priority: 'high',
      status: 'In Progress',
      department: 'infrastructure',
      district: 'Central District',
      address: 'Aiteke Bi St 48, Kyzylorda',
      lat: 44.8482,
      lng: 65.4891,
      aiSummary: 'Multi-lane road surface degradation near Aiteke Bi corridor impacting bus transit.',
      aiStructuredReport: 'Priority dispatch assigned to Road Surface Brigade #2. Asphalt patching scheduled within 24h.',
      duplicateOfId: null,
      clusterCount: 4,
      source: 'municipal_seed',
      createdAt: '2026-12-03T07:15:00.000Z',
      updatedAt: '2026-12-03T14:20:00.000Z',
    },
    {
      id: 'cmp-109-002',
      trackingCode: 'KZO-109-4822',
      userId: 'demo-resident',
      authorName: 'Kanat Bekturov',
      title: 'Repeated road depression 40m north of Aiteke Bi 48',
      description: 'Same pothole cluster affecting morning minibus #7 route near the pharmacy crosswalk.',
      category: 'Roads',
      priority: 'high',
      status: 'Assigned',
      department: 'infrastructure',
      district: 'Central District',
      address: 'Aiteke Bi St 50, Kyzylorda',
      lat: 44.8485,
      lng: 65.4896,
      aiSummary: 'Clustered duplicate report linked to Aiteke Bi 48 road surface failure.',
      duplicateOfId: 'cmp-109-001',
      clusterCount: 4,
      source: 'municipal_seed',
      createdAt: '2026-12-03T09:05:00.000Z',
      updatedAt: '2026-12-03T11:30:00.000Z',
    },
    {
      id: 'cmp-109-003',
      trackingCode: 'KZO-109-4829',
      userId: 'demo-resident',
      authorName: 'Dina Nurpeisova',
      title: 'Streetlight outage along Sol Zhagalau promenade',
      description: 'Six LED lampposts near the pedestrian bridge approach in Left Bank district are dark after 18:30.',
      category: 'Street lighting',
      priority: 'medium',
      status: 'AI Triaged',
      department: 'infrastructure',
      district: 'Left Bank (Sol Zhagalau)',
      address: 'Tauelsizdik Ave 14, Left Bank, Kyzylorda',
      lat: 44.8295,
      lng: 65.4682,
      aiSummary: 'Feeder relay outage affecting 6 streetlights on Left Bank pedestrian corridor.',
      duplicateOfId: null,
      clusterCount: 2,
      source: 'municipal_seed',
      createdAt: '2026-12-03T17:40:00.000Z',
      updatedAt: '2026-12-03T18:05:00.000Z',
    },
    {
      id: 'cmp-109-004',
      trackingCode: 'KZO-109-4835',
      userId: 'demo-resident',
      authorName: 'Marat Yessimov',
      title: 'Water main pressure drop & surface leak in Tasboget',
      description: 'Standing water emerging beside the valve chamber near Abay Ave junction in Tasboget settlement.',
      category: 'Water supply',
      priority: 'critical',
      status: 'In Progress',
      department: 'housing_municipal',
      district: 'Tasboget',
      address: 'Abay St 112, Tasboget, Kyzylorda',
      lat: 44.7824,
      lng: 65.5418,
      aiSummary: 'Potential distribution pipe joint leak causing localized pressure loss in Tasboget.',
      aiStructuredReport: 'Emergency Su Arnasy crew dispatched with acoustic leak detector. Valve isolation ready.',
      duplicateOfId: null,
      clusterCount: 3,
      source: 'municipal_seed',
      createdAt: '2026-12-04T01:12:00.000Z',
      updatedAt: '2026-12-04T02:10:00.000Z',
    },
    {
      id: 'cmp-109-005',
      trackingCode: 'KZO-109-4841',
      userId: 'demo-resident',
      authorName: 'Asel Turganbekova',
      title: 'Overflowing solid waste containers in Akmeshit microdistrict',
      description: 'Residential courtyard containers near Building 19 have not been cleared for 36 hours.',
      category: 'Garbage',
      priority: 'medium',
      status: 'Assigned',
      department: 'housing_municipal',
      district: 'Akmeshit',
      address: 'Akmeshit Microdistrict 19, Kyzylorda',
      lat: 44.8594,
      lng: 65.5021,
      aiSummary: 'Municipal waste collection backlog in Akmeshit courtyard sector 19.',
      duplicateOfId: null,
      clusterCount: 2,
      source: 'municipal_seed',
      createdAt: '2026-12-03T13:22:00.000Z',
      updatedAt: '2026-12-03T16:45:00.000Z',
    },
    {
      id: 'cmp-109-006',
      trackingCode: 'KZO-109-4847',
      userId: 'demo-resident',
      authorName: 'Serikbolat Aliyev',
      title: 'Bus #11 headway gap during morning peak at Railway Station',
      description: 'Wait time exceeded 25 minutes at Vokzal stop between 08:00 and 08:30.',
      category: 'Public transportation',
      priority: 'medium',
      status: 'Resolved',
      department: 'transport',
      district: 'Station District',
      address: 'Baiseitova St 1, Railway Station, Kyzylorda',
      lat: 44.8635,
      lng: 65.5129,
      aiSummary: 'Transit dispatch headway gap on Route #11 at Vokzal hub.',
      aiStructuredReport: 'Transport Department added 1 reserve bus to Route #11 morning rotation.',
      duplicateOfId: null,
      clusterCount: 1,
      source: 'municipal_seed',
      createdAt: '2026-12-02T03:35:00.000Z',
      updatedAt: '2026-12-02T09:10:00.000Z',
    },
  ];

  const cameraIncidents: CameraIncident[] = [
    {
      id: 'cam-inc-01',
      cameraId: 'CAM-KZO-014',
      cameraName: 'Zhibek Zholy & Korkyt Ata Junction',
      district: 'Central District',
      lat: 44.8442,
      lng: 65.4976,
      eventType: 'Traffic congestion',
      severity: 'high',
      summary: 'Queue length exceeding 140m on westbound approach; bus lane bottleneck detected.',
      recommendedDepartment: 'transport',
      status: 'Detected',
      boxes: [
        { label: 'Transit Bus', confidence: 0.94, x: 390, y: 440, width: 210, height: 260, severity: 'info' },
        { label: 'Congestion Queue', confidence: 0.89, x: 240, y: 220, width: 230, height: 185, severity: 'warning' },
      ],
      detectedAt: '2026-12-04T03:40:00.000Z',
      source: 'simulated_cv_stream',
    },
    {
      id: 'cam-inc-02',
      cameraId: 'CAM-SYR-003',
      cameraName: 'Syr Darya Embankment Hydro-Post #2',
      district: 'Riverfront South',
      lat: 44.8352,
      lng: 65.4798,
      eventType: 'Flooding indicator',
      severity: 'high',
      summary: 'Elevated river surge near concrete gauge marker 4.35m; increased surface turbulence.',
      recommendedDepartment: 'emergency',
      status: 'Confirmed',
      boxes: [
        { label: 'Gauge Waterline 4.35m', confidence: 0.96, x: 205, y: 520, width: 110, height: 340, severity: 'warning' },
        { label: 'High-Flow Eddy Zone', confidence: 0.87, x: 360, y: 420, width: 520, height: 420, severity: 'warning' },
      ],
      detectedAt: '2026-12-04T03:25:00.000Z',
      source: 'simulated_cv_stream',
    },
  ];

  const emergencyAlerts: EmergencyAlert[] = [
    {
      id: 'emg-01',
      title: {
        kk: 'Сырдария өзенінің деңгейін бақылау — Сары деңгей',
        ru: 'Мониторинг уровня Сырдарьи — Предупредительный режим',
        en: 'Syr Darya Water-Level Watch — Advisory Threshold',
      },
      description: {
        kk: 'Гидробекет №2 көрсеткіші 4.35 м (ескерту шегі: 4.50 м). Төменгі жағалау аймақтары бақылауда.',
        ru: 'Уровень на гидропосту №2 составляет 4.35 м (порог предупреждения: 4.50 м). Низменные участки под наблюдением.',
        en: 'Hydro-station #2 reads 4.35 m (warning threshold: 4.50 m). Low-lying embankment sectors under routine observation.',
      },
      severity: 'warning',
      zone: 'Syr Darya Embankment & Tasboget Floodplain',
      lat: 44.832,
      lng: 65.478,
      radiusMeters: 950,
      active: true,
      issuedAt: '2026-12-04T02:00:00.000Z',
      source: 'demo_sensor_network',
    },
    {
      id: 'emg-02',
      title: {
        kk: 'Жел екпіні туралы ескерту (16–19 м/с)',
        ru: 'Штормовое предупреждение по ветру (16–19 м/с)',
        en: 'Steppe Wind Gust Advisory (16–19 m/s)',
      },
      description: {
        kk: 'Ашық дала бағыттарында және Байқоңыр тас жолында сақтық шараларын сақтаңыз.',
        ru: 'Соблюдайте осторожность на открытых участках трассы в направлении Байконура.',
        en: 'Exercise caution along exposed highway corridors toward Korkyt Ata Memorial and Baikonur.',
      },
      severity: 'advisory',
      zone: 'Western Highway Corridor',
      lat: 44.868,
      lng: 65.451,
      radiusMeters: 1200,
      active: true,
      issuedAt: '2026-12-04T00:30:00.000Z',
      source: 'demo_sensor_network',
    },
  ];

  const notifications: NotificationItem[] = [
    {
      id: 'notif-01',
      title: {
        kk: '№109 қызметі: Айтеке би көшесіндегі жөндеу',
        ru: 'Служба 109: Дорожные работы на ул. Айтеке би',
        en: '109 Service: Pavement maintenance on Aiteke Bi St',
      },
      message: {
        kk: '48-үй маңындағы жол жабындысын қалпына келтіру бригадасы жұмысқа кірісті.',
        ru: 'Дорожная бригада приступила к ремонту покрытия у дома №48. Возможны задержки автобуса №7.',
        en: 'Road crew initiated patching near #48. Expect minor Route #7 delays during daytime hours.',
      },
      channel: '109',
      createdAt: '2026-12-04T01:45:00.000Z',
    },
    {
      id: 'notif-02',
      title: {
        kk: 'Қоғамдық көлік: №11 бағыт кестесі жаңартылды',
        ru: 'Транспорт: Обновлен интервал маршрута №11',
        en: 'Transit: Route #11 morning headway reinforced',
      },
      message: {
        kk: 'Теміржол вокзалы мен Орталық алаң арасында қосымша автобус іске қосылды.',
        ru: 'На линию между Ж/Д вокзалом и Центральной площадью выпущен дополнительный автобус.',
        en: 'An additional bus has been added between Railway Station and Central Square during peak hours.',
      },
      channel: 'transport',
      createdAt: '2026-12-03T12:15:00.000Z',
    },
  ];

  return {
    users,
    complaints,
    cameraIncidents,
    emergencyAlerts,
    emergencyThresholds: {
      warningWaterLevelMeters: 4.5,
      criticalWaterLevelMeters: 5.2,
      airQualityWarningAqi: 120,
      updatedAt: '2026-12-04T00:00:00.000Z',
      updatedBy: 'Emergency Department',
    },
    notifications,
    missingChildCases: createDemoMissingChildCases(),
  };
}

let sqliteInstance: DatabaseSync | null = null;
let cachedDb: CityDatabase | null = null;

function initSchema(sqlite: DatabaseSync): void {
  sqlite.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      position INTEGER NOT NULL,
      email TEXT NOT NULL,
      role TEXT NOT NULL,
      department TEXT,
      is_demo INTEGER NOT NULL DEFAULT 0,
      is_super_admin INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      data TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS complaints (
      id TEXT PRIMARY KEY,
      position INTEGER NOT NULL,
      tracking_code TEXT NOT NULL,
      user_id TEXT NOT NULL,
      category TEXT NOT NULL,
      priority TEXT NOT NULL,
      status TEXT NOT NULL,
      department TEXT NOT NULL,
      district TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      data TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS camera_incidents (
      id TEXT PRIMARY KEY,
      position INTEGER NOT NULL,
      camera_id TEXT NOT NULL,
      event_type TEXT NOT NULL,
      severity TEXT NOT NULL,
      status TEXT NOT NULL,
      recommended_department TEXT NOT NULL,
      detected_at TEXT NOT NULL,
      data TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS emergency_alerts (
      id TEXT PRIMARY KEY,
      position INTEGER NOT NULL,
      severity TEXT NOT NULL,
      zone TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      issued_at TEXT NOT NULL,
      data TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      position INTEGER NOT NULL,
      channel TEXT NOT NULL,
      created_at TEXT NOT NULL,
      data TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
      id TEXT PRIMARY KEY,
      position INTEGER NOT NULL,
      updated_at TEXT NOT NULL,
      data TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS missing_child_cases (
      id TEXT PRIMARY KEY,
      position INTEGER NOT NULL,
      status TEXT NOT NULL,
      reporter_user_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      data TEXT NOT NULL
    );
  `);
}

function getSqlite(): DatabaseSync {
  if (sqliteInstance) return sqliteInstance;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  sqliteInstance = new DatabaseSync(SQLITE_DB_PATH);
  initSchema(sqliteInstance);
  return sqliteInstance;
}

function readJsonRows<T>(
  sqlite: DatabaseSync,
  table:
    | 'users'
    | 'complaints'
    | 'camera_incidents'
    | 'emergency_alerts'
    | 'notifications'
    | 'missing_child_cases'
): T[] {
  const rows = sqlite.prepare(`SELECT data FROM ${table} ORDER BY position ASC`).all() as Array<{ data: string }>;
  return rows.map((row) => JSON.parse(row.data) as T);
}

function countRows(
  sqlite: DatabaseSync,
  table:
    | 'users'
    | 'complaints'
    | 'camera_incidents'
    | 'emergency_alerts'
    | 'notifications'
    | 'settings'
    | 'missing_child_cases'
): number {
  const row = sqlite.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get() as { count: number } | undefined;
  return Number(row?.count ?? 0);
}

function loadFromSqlite(sqlite: DatabaseSync): CityDatabase {
  const defaults = createInitialDatabase();
  const thresholdRow = sqlite
    .prepare('SELECT data FROM settings WHERE id = ?')
    .get('emergencyThresholds') as { data: string } | undefined;

  const loadedCases = readJsonRows<MissingChildCase>(sqlite, 'missing_child_cases');
  const loadedUsers = readJsonRows<StoredUser>(sqlite, 'users').map((u) => {
    if (u.id === 'demo-resident' && (typeof u.homeLat !== 'number' || typeof u.homeLng !== 'number')) {
      return { ...u, homeLat: 44.8489, homeLng: 65.4912 };
    }
    return u;
  });

  return {
    users: loadedUsers,
    complaints: readJsonRows<ComplaintRecord>(sqlite, 'complaints'),
    cameraIncidents: readJsonRows<CameraIncident>(sqlite, 'camera_incidents'),
    emergencyAlerts: readJsonRows<EmergencyAlert>(sqlite, 'emergency_alerts'),
    emergencyThresholds: thresholdRow
      ? (JSON.parse(thresholdRow.data) as EmergencyThresholds)
      : defaults.emergencyThresholds,
    notifications: readJsonRows<NotificationItem>(sqlite, 'notifications'),
    missingChildCases: loadedCases.length > 0 ? loadedCases : defaults.missingChildCases,
  };
}

export function getDb(): CityDatabase {
  if (cachedDb) return cachedDb;

  const sqlite = getSqlite();
  const hasUsers = countRows(sqlite, 'users') > 0;
  const hasSettings = countRows(sqlite, 'settings') > 0;

  if (hasUsers || hasSettings) {
    cachedDb = loadFromSqlite(sqlite);
    if (countRows(sqlite, 'missing_child_cases') === 0) {
      persistDb();
    }
    return cachedDb;
  }

  // Empty SQLite DB: migrate legacy JSON file if present, otherwise seed demo data
  if (fs.existsSync(LEGACY_JSON_DB_PATH)) {
    try {
      const raw = fs.readFileSync(LEGACY_JSON_DB_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<CityDatabase>;
      const fallback = createInitialDatabase();
      cachedDb = {
        users: Array.isArray(parsed.users) ? parsed.users : fallback.users,
        complaints: Array.isArray(parsed.complaints) ? parsed.complaints : fallback.complaints,
        cameraIncidents: Array.isArray(parsed.cameraIncidents)
          ? parsed.cameraIncidents
          : fallback.cameraIncidents,
        emergencyAlerts: Array.isArray(parsed.emergencyAlerts)
          ? parsed.emergencyAlerts
          : fallback.emergencyAlerts,
        emergencyThresholds: parsed.emergencyThresholds || fallback.emergencyThresholds,
        notifications: Array.isArray(parsed.notifications)
          ? parsed.notifications
          : fallback.notifications,
        missingChildCases: Array.isArray(parsed.missingChildCases)
          ? parsed.missingChildCases
          : fallback.missingChildCases,
      };
      persistDb();
      return cachedDb;
    } catch (err) {
      console.warn('Could not import legacy JSON database, seeding fresh SQLite store:', err);
    }
  }

  cachedDb = createInitialDatabase();
  persistDb();
  return cachedDb;
}

export function persistDb(): void {
  if (!cachedDb) return;
  const sqlite = getSqlite();

  const insertUser = sqlite.prepare(
    `INSERT INTO users (id, position, email, role, department, is_demo, is_super_admin, created_at, data)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const insertComplaint = sqlite.prepare(
    `INSERT INTO complaints (id, position, tracking_code, user_id, category, priority, status, department, district, created_at, updated_at, data)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const insertCamera = sqlite.prepare(
    `INSERT INTO camera_incidents (id, position, camera_id, event_type, severity, status, recommended_department, detected_at, data)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const insertAlert = sqlite.prepare(
    `INSERT INTO emergency_alerts (id, position, severity, zone, active, issued_at, data)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );
  const insertNotification = sqlite.prepare(
    `INSERT INTO notifications (id, position, channel, created_at, data)
     VALUES (?, ?, ?, ?, ?)`
  );
  const insertSetting = sqlite.prepare(
    `INSERT INTO settings (id, position, updated_at, data)
     VALUES (?, ?, ?, ?)`
  );
  const insertMissingChild = sqlite.prepare(
    `INSERT INTO missing_child_cases (id, position, status, reporter_user_id, created_at, updated_at, data)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );

  sqlite.exec('BEGIN IMMEDIATE');
  try {
    sqlite.exec('DELETE FROM users');
    sqlite.exec('DELETE FROM complaints');
    sqlite.exec('DELETE FROM camera_incidents');
    sqlite.exec('DELETE FROM emergency_alerts');
    sqlite.exec('DELETE FROM notifications');
    sqlite.exec('DELETE FROM settings');
    sqlite.exec('DELETE FROM missing_child_cases');

    cachedDb.users.forEach((u, idx) => {
      insertUser.run(
        u.id,
        idx,
        u.email,
        u.role,
        u.department ?? null,
        u.isDemo ? 1 : 0,
        u.isSuperAdmin ? 1 : 0,
        u.createdAt,
        JSON.stringify(u)
      );
    });

    cachedDb.complaints.forEach((c, idx) => {
      insertComplaint.run(
        c.id,
        idx,
        c.trackingCode,
        c.userId,
        c.category,
        c.priority,
        c.status,
        c.department,
        c.district,
        c.createdAt,
        c.updatedAt,
        JSON.stringify(c)
      );
    });

    cachedDb.cameraIncidents.forEach((cam, idx) => {
      insertCamera.run(
        cam.id,
        idx,
        cam.cameraId,
        cam.eventType,
        cam.severity,
        cam.status,
        cam.recommendedDepartment,
        cam.detectedAt,
        JSON.stringify(cam)
      );
    });

    cachedDb.emergencyAlerts.forEach((a, idx) => {
      insertAlert.run(
        a.id,
        idx,
        a.severity,
        a.zone,
        a.active ? 1 : 0,
        a.issuedAt,
        JSON.stringify(a)
      );
    });

    cachedDb.notifications.forEach((n, idx) => {
      insertNotification.run(n.id, idx, n.channel, n.createdAt, JSON.stringify(n));
    });

    insertSetting.run(
      'emergencyThresholds',
      0,
      cachedDb.emergencyThresholds.updatedAt || new Date().toISOString(),
      JSON.stringify(cachedDb.emergencyThresholds)
    );

    cachedDb.missingChildCases.forEach((mc, idx) => {
      insertMissingChild.run(
        mc.id,
        idx,
        mc.status,
        mc.reporterUserId,
        mc.createdAt,
        mc.updatedAt,
        JSON.stringify(mc)
      );
    });

    sqlite.exec('COMMIT');
  } catch (err) {
    sqlite.exec('ROLLBACK');
    console.error('Failed to persist SQLite database:', err);
    throw err;
  }
}

export function ensureSuperAdmin(): void {
  const rawEmail = process.env.SUPERADMIN_EMAIL?.trim();
  const rawPassword = process.env.SUPERADMIN_PASSWORD;
  const rawName = process.env.SUPERADMIN_NAME?.trim() || 'Super Admin';

  if (!rawEmail || !rawPassword) {
    return;
  }
  if (rawPassword.length < 8) {
    console.warn('Super Admin setup skipped: SUPERADMIN_PASSWORD must be at least 8 characters.');
    return;
  }

  const normalizedEmail = rawEmail.toLowerCase();
  const db = getDb();
  const existing = db.users.find(
    (u) => u.isSuperAdmin || u.id === 'superadmin' || u.email.toLowerCase() === normalizedEmail
  );

  if (!existing) {
    const { hash, salt } = hashPassword(rawPassword);
    const superAdmin: StoredUser = {
      id: 'superadmin',
      name: rawName,
      email: normalizedEmail,
      role: 'government',
      department: 'administration',
      preferredLanguage: 'kk',
      createdAt: new Date().toISOString(),
      isDemo: false,
      isSuperAdmin: true,
      passwordHash: hash,
      passwordSalt: salt,
    };
    db.users.unshift(superAdmin);
    persistDb();
    return;
  }

  let changed = false;
  if (existing.email.toLowerCase() !== normalizedEmail) {
    existing.email = normalizedEmail;
    changed = true;
  }
  if (existing.name !== rawName) {
    existing.name = rawName;
    changed = true;
  }
  if (existing.role !== 'government') {
    existing.role = 'government';
    changed = true;
  }
  if (existing.department !== 'administration') {
    existing.department = 'administration';
    changed = true;
  }
  if (!existing.isSuperAdmin) {
    existing.isSuperAdmin = true;
    changed = true;
  }
  if (existing.isDemo) {
    existing.isDemo = false;
    changed = true;
  }
  if (!verifyPassword(rawPassword, existing.passwordHash, existing.passwordSalt)) {
    const { hash, salt } = hashPassword(rawPassword);
    existing.passwordHash = hash;
    existing.passwordSalt = salt;
    changed = true;
  }

  if (changed) {
    persistDb();
  }
}

export function getDbStats(): DbStats {
  getDb();
  const sqlite = getSqlite();
  return {
    engine: 'SQLite',
    users: countRows(sqlite, 'users'),
    complaints: countRows(sqlite, 'complaints'),
    camera_incidents: countRows(sqlite, 'camera_incidents'),
    emergency_alerts: countRows(sqlite, 'emergency_alerts'),
    notifications: countRows(sqlite, 'notifications'),
    settings: countRows(sqlite, 'settings'),
    missing_child_cases: countRows(sqlite, 'missing_child_cases'),
  };
}

export function sanitizeUser(user: StoredUser): AuthUser {
  const { passwordHash: _h, passwordSalt: _s, ...publicUser } = user;
  return publicUser;
}
