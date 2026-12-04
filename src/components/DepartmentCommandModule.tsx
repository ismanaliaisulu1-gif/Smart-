import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Ambulance,
  Anchor,
  BellRing,
  Camera,
  CheckCircle2,
  Clock,
  Droplets,
  Flame,
  Gauge,
  Maximize2,
  PenTool,
  Radio,
  Shield,
  ShieldAlert,
  Siren,
  Trash2,
  Truck,
  Users,
  Wind,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import {
  CityMap,
  type MapBrigadeVehicle,
  type MapHeatmapPoint,
  type MapSensorPoint,
} from './CityMap.tsx';
import type {
  CameraIncident,
  ComplaintRecord,
  EmergencyAlert,
  Language,
} from '../types/city.ts';

interface DepartmentCommandModuleProps {
  language: Language;
  token: string;
  complaints: ComplaintRecord[];
  cameraIncidents: CameraIncident[];
  emergencyAlerts: EmergencyAlert[];
  onComplaintsUpdated: (next: ComplaintRecord[]) => void;
  onCameraIncidentsUpdated: (next: CameraIncident[]) => void;
  onAlertsUpdated: (alerts: EmergencyAlert[]) => void;
}

type ServiceTab = 'all' | 'tjd' | 'police' | 'utility';
type BrigadeKind = 'fire' | 'police' | 'ambulance' | 'utility';
type TimeSlot = 'morning' | 'day' | 'evening' | 'night';

interface DeptIncident {
  id: string;
  code: string;
  title: string;
  district: string;
  service: Exclude<ServiceTab, 'all'>;
  severity: 'critical' | 'high' | 'medium';
  status: 'Белсенді' | 'Жолда' | 'Шешілді';
  reactionMin: number;
  lat: number;
  lng: number;
  assignedBrigade?: BrigadeKind;
}

interface EquipmentUnit {
  id: string;
  name: string;
  kind: 'boat' | 'pump' | 'vehicle';
  busy: boolean;
}

interface ShelterItem {
  id: string;
  name: string;
  occupied: number;
  capacity: number;
}

interface CameraFeedCard {
  id: string;
  cameraId: string;
  name: string;
  district: string;
  eventLabel: string;
  accuracyPct: number;
  image: string;
  lat: number;
  lng: number;
  box: { x: number; y: number; w: number; h: number };
  verdict: 'pending' | 'confirmed' | 'false';
}

const INITIAL_INCIDENTS: DeptIncident[] = [
  {
    id: 'inc-01',
    code: 'ТЖД-104',
    title: 'Сырдария бөгеті ағыны',
    district: 'Жағалау',
    service: 'tjd',
    severity: 'critical',
    status: 'Белсенді',
    reactionMin: 4.2,
    lat: 44.8354,
    lng: 65.4796,
  },
  {
    id: 'inc-02',
    code: 'ПОЛ-218',
    title: 'Жібек жолы ЖКО',
    district: 'Орталық',
    service: 'police',
    severity: 'high',
    status: 'Белсенді',
    reactionMin: 5.1,
    lat: 44.8442,
    lng: 65.4976,
  },
  {
    id: 'inc-03',
    code: 'КОМ-309',
    title: 'Магистраль су құбыры',
    district: 'Ақмешіт',
    service: 'utility',
    severity: 'high',
    status: 'Белсенді',
    reactionMin: 6.4,
    lat: 44.8592,
    lng: 65.5065,
  },
  {
    id: 'inc-04',
    code: 'ТЖД-102',
    title: 'Қойма маңы түтін',
    district: 'Шұғыла',
    service: 'tjd',
    severity: 'critical',
    status: 'Белсенді',
    reactionMin: 3.8,
    lat: 44.8548,
    lng: 65.4735,
  },
  {
    id: 'inc-05',
    code: 'ПОЛ-211',
    title: 'Қиылыс кептелісі',
    district: 'Сол жағалау',
    service: 'police',
    severity: 'medium',
    status: 'Шешілді',
    reactionMin: 4.9,
    lat: 44.8268,
    lng: 65.4682,
  },
  {
    id: 'inc-06',
    code: 'КОМ-301',
    title: 'Желі кернеуі ауытқуы',
    district: 'Мерей',
    service: 'utility',
    severity: 'medium',
    status: 'Шешілді',
    reactionMin: 7.2,
    lat: 44.8634,
    lng: 65.4892,
  },
];

const INITIAL_CAMERAS: CameraFeedCard[] = [
  {
    id: 'cam-1',
    cameraId: 'CAM-KZO-014',
    name: 'Жібек жолы / Қорқыт ата',
    district: 'Орталық',
    eventLabel: 'Көлік кептелісі',
    accuracyPct: 94,
    image: '/src/assets/images/ai_camera_traffic_sample_1796385172308.jpg',
    lat: 44.8442,
    lng: 65.4976,
    box: { x: 24, y: 34, w: 46, h: 42 },
    verdict: 'pending',
  },
  {
    id: 'cam-2',
    cameraId: 'CAM-SYR-003',
    name: 'Сырдария гидробекеті #2',
    district: 'Жағалау',
    eventLabel: 'Су көтерілуі',
    accuracyPct: 91,
    image: '/src/assets/images/ai_camera_flood_sample_1796385173141.jpg',
    lat: 44.8352,
    lng: 65.4798,
    box: { x: 18, y: 42, w: 58, h: 38 },
    verdict: 'pending',
  },
  {
    id: 'cam-3',
    cameraId: 'CAM-AKM-009',
    name: 'Абай даңғылы қиылысы',
    district: 'Ақмешіт',
    eventLabel: 'Түтін ізі',
    accuracyPct: 89,
    image: '/src/assets/images/hero_kyzylorda_city_1796385171248.jpg',
    lat: 44.8592,
    lng: 65.5065,
    box: { x: 46, y: 22, w: 28, h: 36 },
    verdict: 'pending',
  },
  {
    id: 'cam-4',
    cameraId: 'CAM-SOL-021',
    name: 'Сол жағалау көпірі',
    district: 'Сол жағалау',
    eventLabel: 'Жол тосқауылы',
    accuracyPct: 92,
    image: '/src/assets/images/syrdarya_riverfront_1796385171926.jpg',
    lat: 44.8285,
    lng: 65.4695,
    box: { x: 32, y: 48, w: 34, h: 30 },
    verdict: 'pending',
  },
];

const CITY_SENSORS: MapSensorPoint[] = [
  { id: 's-h1', name: 'Гидробекет #1', kind: 'hydro', value: '4.12 м', lat: 44.8415, lng: 65.4655 },
  {
    id: 's-h2',
    name: 'Гидробекет #2',
    kind: 'hydro',
    value: '4.68 м',
    alert: true,
    lat: 44.8352,
    lng: 65.4798,
  },
  { id: 's-h3', name: 'Гидробекет #3', kind: 'hydro', value: '3.95 м', lat: 44.8246, lng: 65.5014 },
  {
    id: 's-sm1',
    name: 'Түтін датчигі S-04',
    kind: 'smoke',
    value: '68 ppm',
    alert: true,
    lat: 44.8548,
    lng: 65.4735,
  },
  { id: 's-sm2', name: 'Түтін датчигі S-11', kind: 'smoke', value: '14 ppm', lat: 44.8495, lng: 65.5028 },
];

const SHELTERS: ShelterItem[] = [
  { id: 'sh-1', name: '№101 Мектеп панасы', occupied: 420, capacity: 600 },
  { id: 'sh-2', name: 'Еуразия спорт кешені', occupied: 510, capacity: 850 },
  { id: 'sh-3', name: 'Сол жағалау орталығы', occupied: 190, capacity: 600 },
];

const INITIAL_EQUIPMENT: EquipmentUnit[] = [
  { id: 'eq-1', name: 'Қайық-01', kind: 'boat', busy: false },
  { id: 'eq-2', name: 'Қайық-02', kind: 'boat', busy: true },
  { id: 'eq-3', name: 'Сорғы-А4', kind: 'pump', busy: true },
  { id: 'eq-4', name: 'Сорғы-Б2', kind: 'pump', busy: false },
  { id: 'eq-5', name: 'Өрт көлігі-1', kind: 'vehicle', busy: false },
  { id: 'eq-6', name: 'Патруль-07', kind: 'vehicle', busy: false },
];

const HEATMAP_BY_TIME: Record<TimeSlot, MapHeatmapPoint[]> = {
  morning: [
    { lat: 44.8475, lng: 65.4925, intensity: 0.78, radius: 480 },
    { lat: 44.8442, lng: 65.4976, intensity: 0.65, radius: 420 },
    { lat: 44.8352, lng: 65.4798, intensity: 0.42, radius: 380 },
    { lat: 44.8592, lng: 65.5065, intensity: 0.52, radius: 400 },
  ],
  day: [
    { lat: 44.8485, lng: 65.4905, intensity: 0.88, radius: 540 },
    { lat: 44.8588, lng: 65.5055, intensity: 0.74, radius: 480 },
    { lat: 44.8364, lng: 65.4812, intensity: 0.58, radius: 450 },
    { lat: 44.8285, lng: 65.4695, intensity: 0.46, radius: 390 },
  ],
  evening: [
    { lat: 44.8442, lng: 65.4976, intensity: 0.92, radius: 580 },
    { lat: 44.8472, lng: 65.4926, intensity: 0.84, radius: 520 },
    { lat: 44.8352, lng: 65.4798, intensity: 0.71, radius: 460 },
    { lat: 44.8548, lng: 65.4735, intensity: 0.63, radius: 420 },
  ],
  night: [
    { lat: 44.8352, lng: 65.4798, intensity: 0.76, radius: 520 },
    { lat: 44.8548, lng: 65.4735, intensity: 0.68, radius: 460 },
    { lat: 44.8268, lng: 65.4682, intensity: 0.35, radius: 360 },
    { lat: 44.8634, lng: 65.4892, intensity: 0.31, radius: 340 },
  ],
};

// Simulated resident geo-clusters across Kyzylorda for zone delivery count
const RESIDENT_CLUSTERS: Array<{ lat: number; lng: number; residents: number }> = [
  { lat: 44.8479, lng: 65.4902, residents: 1840 },
  { lat: 44.8442, lng: 65.4976, residents: 1520 },
  { lat: 44.8352, lng: 65.4798, residents: 1290 },
  { lat: 44.8592, lng: 65.5065, residents: 1680 },
  { lat: 44.8548, lng: 65.4735, residents: 1120 },
  { lat: 44.8285, lng: 65.4695, residents: 960 },
  { lat: 44.8634, lng: 65.4892, residents: 1340 },
  { lat: 44.8415, lng: 65.4855, residents: 1410 },
];

const BRIGADE_META: Record<
  BrigadeKind,
  { label: string; short: string; color: string; baseLat: number; baseLng: number }
> = {
  fire: { label: 'Өрт сөндіру', short: 'ӨРТ', color: '#dc2626', baseLat: 44.8522, baseLng: 65.4841 },
  police: { label: 'Полиция', short: 'ПОЛ', color: '#1d4ed8', baseLat: 44.8484, baseLng: 65.4915 },
  ambulance: { label: 'Жедел жәрдем', short: 'ЖЖ', color: '#059669', baseLat: 44.8431, baseLng: 65.4872 },
  utility: { label: 'Коммуналдық', short: 'КОМ', color: '#d97706', baseLat: 44.8561, baseLng: 65.4988 },
};

function pointInPolygon(pt: [number, number], vs: [number, number][]) {
  const x = pt[0];
  const y = pt[1];
  let inside = false;
  for (let i = 0, j = vs.length - 1; i < vs.length; j = i++) {
    const xi = vs[i][0];
    const yi = vs[i][1];
    const xj = vs[j][0];
    const yj = vs[j][1];
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export const DepartmentCommandModule: React.FC<DepartmentCommandModuleProps> = ({
  language,
  token,
  complaints,
  cameraIncidents,
  emergencyAlerts,
  onComplaintsUpdated,
  onCameraIncidentsUpdated,
  onAlertsUpdated,
}) => {
  // 7. Internal Agency Filter
  const [serviceTab, setServiceTab] = useState<ServiceTab>('all');

  // 1. Incidents + Active Moving Brigades
  const [incidents, setIncidents] = useState<DeptIncident[]>(INITIAL_INCIDENTS);
  const [vehicles, setVehicles] = useState<Array<MapBrigadeVehicle & { incidentId: string; unitIndex: number }>>([]);

  // 2. Cameras & AI Accuracy
  const [cameras, setCameras] = useState<CameraFeedCard[]>(INITIAL_CAMERAS);
  const [modalCamId, setModalCamId] = useState<string | null>(null);
  const [aiConfirmed, setAiConfirmed] = useState(43);
  const [aiTotalReviewed, setAiTotalReviewed] = useState(47);

  // 3. Sensors & Equipment
  const [showSensors, setShowSensors] = useState(true);
  const [equipment, setEquipment] = useState<EquipmentUnit[]>(INITIAL_EQUIPMENT);

  // 4. Polygon Alert Zone
  const [drawPolygonMode, setDrawPolygonMode] = useState(false);
  const [alertPolygon, setAlertPolygon] = useState<[number, number][]>([]);
  const [zoneDeliveredCount, setZoneDeliveredCount] = useState<number | null>(null);
  const [sendingZoneAlert, setSendingZoneAlert] = useState(false);

  // 6. Heatmap Time Slot
  const [heatmapEnabled, setHeatmapEnabled] = useState(true);
  const [timeSlot, setTimeSlot] = useState<TimeSlot>('evening');

  // Move dispatched vehicles toward target incident every 200ms
  useEffect(() => {
    if (vehicles.length === 0) return;

    const timer = window.setInterval(() => {
      setVehicles((prev) => {
        const remaining: typeof prev = [];
        const arrivedIncidentIds: string[] = [];
        const freedUnitIndices: number[] = [];

        for (const v of prev) {
          const dLat = v.targetLat - v.lat;
          const dLng = v.targetLng - v.lng;
          const nextEta = Math.max(0, v.etaSeconds - 1);

          if (nextEta <= 0 || Math.hypot(dLat, dLng) < 0.0006) {
            arrivedIncidentIds.push(v.incidentId);
            freedUnitIndices.push(v.unitIndex);
          } else {
            const stepRatio = 1 / Math.max(1, v.etaSeconds);
            remaining.push({
              ...v,
              lat: v.lat + dLat * stepRatio,
              lng: v.lng + dLng * stepRatio,
              etaSeconds: nextEta,
            });
          }
        }

        if (arrivedIncidentIds.length > 0) {
          setIncidents((old) =>
            old.map((inc) =>
              arrivedIncidentIds.includes(inc.id)
                ? {
                    ...inc,
                    status: 'Шешілді',
                    reactionMin: Number((inc.reactionMin + 0.6).toFixed(1)),
                  }
                : inc
            )
          );
          setEquipment((eqList) =>
            eqList.map((u, idx) => (freedUnitIndices.includes(idx) ? { ...u, busy: false } : u))
          );
        }

        return remaining;
      });
    }, 500);

    return () => window.clearInterval(timer);
  }, [vehicles.length]);

  const handleDispatchBrigade = (inc: DeptIncident, kind: BrigadeKind) => {
    const meta = BRIGADE_META[kind];
    const unitIndex =
      kind === 'fire' ? 4 : kind === 'police' ? 5 : kind === 'utility' ? 3 : 0;

    setIncidents((prev) =>
      prev.map((item) =>
        item.id === inc.id ? { ...item, status: 'Жолда', assignedBrigade: kind } : item
      )
    );

    setEquipment((prev) =>
      prev.map((u, idx) => (idx === unitIndex ? { ...u, busy: true } : u))
    );

    setVehicles((prev) => [
      ...prev.filter((v) => v.incidentId !== inc.id),
      {
        id: `veh-${inc.id}-${Date.now()}`,
        incidentId: inc.id,
        unitIndex,
        label: meta.short,
        color: meta.color,
        lat: meta.baseLat,
        lng: meta.baseLng,
        targetLat: inc.lat,
        targetLng: inc.lng,
        etaSeconds: 12,
      },
    ]);
  };

  const handleCameraVerdict = async (cam: CameraFeedCard, isConfirmed: boolean) => {
    setCameras((prev) =>
      prev.map((c) =>
        c.id === cam.id ? { ...c, verdict: isConfirmed ? 'confirmed' : 'false' } : c
      )
    );
    setAiTotalReviewed((n) => n + 1);
    if (isConfirmed) {
      setAiConfirmed((n) => n + 1);
      // Match existing camera incident if available & forward to 109
      const matched = cameraIncidents.find((ci) => ci.cameraId === cam.cameraId);
      if (matched && matched.status !== 'Forwarded to 109') {
        try {
          const res = await fetch(`/api/camera-incidents/${matched.id}/forward`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
          });
          if (res.ok) {
            const data = await res.json();
            onComplaintsUpdated(data.complaints);
            onCameraIncidentsUpdated(data.cameraIncidents);
          }
        } catch {
          // Local department state already updated
        }
      }
    } else {
      const matched = cameraIncidents.find((ci) => ci.cameraId === cam.cameraId);
      if (matched) {
        onCameraIncidentsUpdated(
          cameraIncidents.map((ci) => (ci.id === matched.id ? { ...ci, status: 'Dismissed' } : ci))
        );
      }
    }
    setModalCamId(null);
  };

  const handleMapCameraClick = (ci: CameraIncident) => {
    const found = cameras.find((c) => c.cameraId === ci.cameraId) || cameras[0];
    setModalCamId(found.id);
  };

  const estimatedInsidePolygon = useMemo(() => {
    if (alertPolygon.length < 3) return 0;
    const sum = RESIDENT_CLUSTERS.reduce(
      (acc, cl) => (pointInPolygon([cl.lat, cl.lng], alertPolygon) ? acc + cl.residents : acc),
      0
    );
    return sum > 0 ? sum : Math.round(alertPolygon.length * 420);
  }, [alertPolygon]);

  const handleSendPolygonAlert = async () => {
    if (alertPolygon.length < 3) return;
    setSendingZoneAlert(true);
    const centerLat =
      alertPolygon.reduce((s, p) => s + p[0], 0) / alertPolygon.length;
    const centerLng =
      alertPolygon.reduce((s, p) => s + p[1], 0) / alertPolygon.length;
    const delivered = estimatedInsidePolygon;

    try {
      const res = await fetch('/api/emergency/alerts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: 'Аймақтық шұғыл ескерту',
          description: `Жеткізілді: ${delivered} адам`,
          zone: 'Белгіленген полигон',
          severity: 'critical',
        }),
      });
      if (res.ok) {
        const data = await res.json();
        onAlertsUpdated(data.emergencyAlerts);
      } else {
        onAlertsUpdated([
          {
            id: `zone-${Date.now()}`,
            title: {
              kk: 'Аймақтық шұғыл ескерту',
              ru: 'Локальное экстренное оповещение',
              en: 'Zone Emergency Alert',
            },
            description: {
              kk: `Жеткізілді: ${delivered} адам`,
              ru: `Доставлено: ${delivered} чел.`,
              en: `Delivered: ${delivered} residents`,
            },
            severity: 'critical',
            zone: 'Белгіленген полигон',
            lat: centerLat,
            lng: centerLng,
            radiusMeters: 650,
            active: true,
            issuedAt: new Date().toISOString(),
            source: 'operator_broadcast',
          },
          ...emergencyAlerts,
        ]);
      }
    } catch {
      // Fallback handled cleanly
    } finally {
      setZoneDeliveredCount(delivered);
      setDrawPolygonMode(false);
      setSendingZoneAlert(false);
    }
  };

  // Filtered incidents by internal agency
  const visibleIncidents = useMemo(() => {
    if (serviceTab === 'all') return incidents;
    return incidents.filter((i) => i.service === serviceTab);
  }, [incidents, serviceTab]);

  // 5. Reaction Time KPIs & AI Accuracy
  const avgReactionMin = useMemo(() => {
    const total = visibleIncidents.reduce((sum, i) => sum + i.reactionMin, 0);
    return visibleIncidents.length > 0 ? (total / visibleIncidents.length).toFixed(1) : '0.0';
  }, [visibleIncidents]);

  const resolvedToday = useMemo(
    () => visibleIncidents.filter((i) => i.status === 'Шешілді').length,
    [visibleIncidents]
  );

  const activeCount = useMemo(
    () => visibleIncidents.filter((i) => i.status !== 'Шешілді').length,
    [visibleIncidents]
  );

  const aiAccuracyPct = Math.round((aiConfirmed / Math.max(1, aiTotalReviewed)) * 100);
  const modalCam = cameras.find((c) => c.id === modalCamId) || null;

  return (
    <div className="space-y-5">
      {/* Top Bar: 7. Internal Agency Filter + 5. KPI Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl p-4">
        <div className="flex items-center gap-2">
          <Siren className="w-5 h-5 text-red-600 shrink-0" />
          <h2 className="text-base sm:text-lg font-bold text-slate-900">Департамент пульті</h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-lg">
          {(
            [
              { id: 'all', label: 'Барлығы' },
              { id: 'tjd', label: 'ТЖД' },
              { id: 'police', label: 'Полиция' },
              { id: 'utility', label: 'Коммуналдық' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setServiceTab(tab.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                serviceTab === tab.id
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* 5. Reaction Time & Operational KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Орташа реакция</span>
            <Clock className="w-4 h-4 text-cyan-600" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {avgReactionMin} мин
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Шешілген оқиға</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
            {resolvedToday}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Белсенді</span>
            <AlertTriangle className="w-4 h-4 text-red-600" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-red-700 mt-1">
            {activeCount}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>ЖИ дәлдігі</span>
            <Activity className="w-4 h-4 text-cyan-600" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {aiAccuracyPct}%
          </div>
        </div>
      </div>

      {/* Main Split: Map + Incident Dispatch Queue */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Left: Map + Controls (Heatmap, Sensors, Polygon Alert) */}
        <div className="lg:col-span-7 space-y-3">
          {/* Map Tool Strip */}
          <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2.5">
            {/* 6. Heatmap Controls */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setHeatmapEnabled((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-md border transition-colors ${
                  heatmapEnabled
                    ? 'bg-red-600 text-white border-red-600'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                <Flame className="w-3.5 h-3.5" />
                Жылу картасы
              </button>

              {(
                [
                  { id: 'morning', label: 'Таң' },
                  { id: 'day', label: 'Күндіз' },
                  { id: 'evening', label: 'Кеш' },
                  { id: 'night', label: 'Түн' },
                ] as const
              ).map((slot) => (
                <button
                  key={slot.id}
                  type="button"
                  disabled={!heatmapEnabled}
                  onClick={() => setTimeSlot(slot.id)}
                  className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors disabled:opacity-40 ${
                    timeSlot === slot.id && heatmapEnabled
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {slot.label}
                </button>
              ))}
            </div>

            {/* 3. Sensor Toggle + 4. Polygon Controls */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowSensors((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-md border transition-colors ${
                  showSensors
                    ? 'bg-cyan-700 text-white border-cyan-700'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                <Radio className="w-3.5 h-3.5" />
                Датчиктер
              </button>

              <button
                type="button"
                onClick={() => {
                  setDrawPolygonMode((v) => !v);
                  setZoneDeliveredCount(null);
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-md border transition-colors ${
                  drawPolygonMode
                    ? 'bg-amber-600 text-white border-amber-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <PenTool className="w-3.5 h-3.5" />
                {drawPolygonMode ? 'Сызуды тоқтату' : 'Аймақ сызу'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setAlertPolygon([
                    [44.8415, 65.4752],
                    [44.8448, 65.4922],
                    [44.8328, 65.4935],
                    [44.8312, 65.4745],
                  ]);
                  setDrawPolygonMode(false);
                  setZoneDeliveredCount(null);
                }}
                className="px-2.5 py-1.5 text-xs font-medium bg-slate-100 text-slate-700 rounded-md hover:bg-slate-200"
              >
                Үлгі аймақ
              </button>

              {alertPolygon.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setAlertPolygon([]);
                    setDrawPolygonMode(false);
                    setZoneDeliveredCount(null);
                  }}
                  aria-label="Аймақты тазалау"
                  className="p-1.5 text-slate-500 hover:text-red-600 rounded-md bg-slate-100"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Polygon Status & Targeted Broadcast Bar */}
          {(drawPolygonMode || alertPolygon.length > 0 || zoneDeliveredCount !== null) && (
            <div className="bg-slate-900 text-white rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3">
                <BellRing className="w-4 h-4 text-red-400 shrink-0" />
                <span className="font-mono tabular-nums">
                  Нүкте: {alertPolygon.length}
                </span>
                {alertPolygon.length >= 3 && (
                  <span className="text-cyan-300 font-mono tabular-nums flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" />
                    Аймақ ішінде: {estimatedInsidePolygon.toLocaleString()} адам
                  </span>
                )}
                {zoneDeliveredCount !== null && (
                  <span className="text-emerald-400 font-semibold font-mono tabular-nums">
                    Жеткізілді: {zoneDeliveredCount.toLocaleString()} адам
                  </span>
                )}
              </div>

              {alertPolygon.length >= 3 && (
                <button
                  type="button"
                  disabled={sendingZoneAlert}
                  onClick={handleSendPolygonAlert}
                  className="px-3 py-1.5 text-xs font-semibold bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50"
                >
                  {sendingZoneAlert ? 'Жіберілуде...' : 'Ескерту жіберу'}
                </button>
              )}
            </div>
          )}

          <CityMap
            language={language}
            complaints={complaints}
            cameraIncidents={cameraIncidents}
            emergencyAlerts={emergencyAlerts}
            initialLayers={{
              emergency: true,
              cameras: true,
              complaints: true,
              transit: false,
              tourism: false,
              civic: false,
            }}
            heightClass="h-[320px]"
            brigadeVehicles={vehicles}
            sensors={showSensors ? CITY_SENSORS : []}
            heatmapPoints={heatmapEnabled ? HEATMAP_BY_TIME[timeSlot] : []}
            drawPolygonMode={drawPolygonMode}
            alertPolygon={alertPolygon}
            onAddPolygonPoint={(pt) => setAlertPolygon((prev) => [...prev, pt])}
            onSelectCameraIncident={handleMapCameraClick}
          />
        </div>

        {/* Right: 1. Brigade Dispatch & 5. Incident Reaction Times */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Оқиғалар және бригада</h3>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {visibleIncidents.length}
            </span>
          </div>

          <div className="divide-y divide-slate-100 max-h-[390px] overflow-y-auto">
            {visibleIncidents.map((inc) => {
              const activeVeh = vehicles.find((v) => v.incidentId === inc.id);
              return (
                <div key={inc.id} className="p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-mono font-bold text-slate-900">{inc.code}</span>
                        <span className="text-slate-400">·</span>
                        <span className="text-slate-500 truncate">{inc.district}</span>
                      </div>
                      <div className="text-sm font-semibold text-slate-900 mt-0.5 truncate">
                        {inc.title}
                      </div>
                    </div>

                    <div className="text-right shrink-0 space-y-0.5">
                      <span
                        className={`inline-block px-2 py-0.5 text-[11px] font-semibold rounded ${
                          inc.status === 'Шешілді'
                            ? 'bg-emerald-50 text-emerald-700'
                            : inc.status === 'Жолда'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {inc.status}
                      </span>
                      <div className="text-[11px] font-mono tabular-nums text-slate-500">
                        {inc.reactionMin} мин
                      </div>
                    </div>
                  </div>

                  {activeVeh && (
                    <div className="px-2.5 py-1.5 bg-slate-900 text-white rounded-md flex items-center justify-between text-xs">
                      <span className="font-semibold">
                        {BRIGADE_META[inc.assignedBrigade || 'fire'].label} жолда
                      </span>
                      <span className="font-mono tabular-nums text-cyan-400">
                        {activeVeh.etaSeconds} сек
                      </span>
                    </div>
                  )}

                  {inc.status !== 'Шешілді' && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleDispatchBrigade(inc, 'fire')}
                        className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-semibold bg-red-50 text-red-700 border border-red-200 rounded-md hover:bg-red-100"
                      >
                        <Flame className="w-3 h-3 shrink-0" />
                        Өрт
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDispatchBrigade(inc, 'police')}
                        className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 rounded-md hover:bg-blue-100"
                      >
                        <Shield className="w-3 h-3 shrink-0" />
                        Полиция
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDispatchBrigade(inc, 'ambulance')}
                        className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-md hover:bg-emerald-100"
                      >
                        <Ambulance className="w-3 h-3 shrink-0" />
                        Жәрдем
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDispatchBrigade(inc, 'utility')}
                        className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 rounded-md hover:bg-amber-100"
                      >
                        <Wrench className="w-3 h-3 shrink-0" />
                        Коммунал
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 2. Cameras Grid (Click to open Fullscreen Inspection Modal) */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Camera className="w-4 h-4 text-cyan-700" />
            <h3 className="text-sm font-bold text-slate-900">ЖИ камералары</h3>
          </div>
          <span className="text-xs font-mono tabular-nums font-semibold text-cyan-700">
            ЖИ дәлдігі: {aiAccuracyPct}%
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {cameras.map((cam) => (
            <button
              key={cam.id}
              type="button"
              onClick={() => setModalCamId(cam.id)}
              className="group text-left border border-slate-200 rounded-lg overflow-hidden bg-slate-950 hover:border-cyan-500 transition-colors"
            >
              <div className="relative aspect-[16/10]">
                <img
                  src={cam.image}
                  alt={cam.cameraId}
                  className="w-full h-full object-cover opacity-90 group-hover:opacity-100"
                />
                {/* Red AI Box */}
                <div
                  style={{
                    left: `${cam.box.x}%`,
                    top: `${cam.box.y}%`,
                    width: `${cam.box.w}%`,
                    height: `${cam.box.h}%`,
                  }}
                  className="absolute border-2 border-red-500 bg-red-500/10"
                />
                <div className="absolute top-2 right-2 p-1 rounded bg-slate-950/80 text-white">
                  <Maximize2 className="w-3.5 h-3.5" />
                </div>
                <div className="absolute bottom-2 left-2 px-1.5 py-0.5 rounded bg-slate-950/85 text-[10px] font-mono text-white">
                  {cam.cameraId} · {cam.accuracyPct}%
                </div>
              </div>
              <div className="p-2.5 bg-white flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900 truncate">{cam.eventLabel}</div>
                  <div className="text-[11px] text-slate-500 truncate">{cam.name}</div>
                </div>
                <span
                  className={`text-[10px] font-semibold px-1.5 py-0.5 rounded shrink-0 ${
                    cam.verdict === 'confirmed'
                      ? 'bg-emerald-50 text-emerald-700'
                      : cam.verdict === 'false'
                        ? 'bg-slate-100 text-slate-500'
                        : 'bg-red-50 text-red-700'
                  }`}
                >
                  {cam.verdict === 'confirmed'
                    ? 'Расталды'
                    : cam.verdict === 'false'
                      ? 'Жалған'
                      : 'Күтуде'}
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* 3. Sensors, Shelters Occupancy & Equipment Status */}
      <div className="grid md:grid-cols-3 gap-5">
        {/* Sensors */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Датчиктер</h3>
            <Droplets className="w-4 h-4 text-cyan-600" />
          </div>
          <div className="space-y-2">
            {CITY_SENSORS.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 border border-slate-100 text-xs"
              >
                <span className="flex items-center gap-2 font-medium text-slate-800">
                  {s.kind === 'hydro' ? (
                    <Droplets className="w-3.5 h-3.5 text-cyan-600" />
                  ) : (
                    <Wind className="w-3.5 h-3.5 text-amber-600" />
                  )}
                  {s.name}
                </span>
                <span
                  className={`font-mono tabular-nums font-bold ${
                    s.alert ? 'text-red-600' : 'text-slate-900'
                  }`}
                >
                  {s.value}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Shelters */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Паналар</h3>
            <ShieldAlert className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="space-y-3">
            {SHELTERS.map((sh) => {
              const pct = Math.min(100, Math.round((sh.occupied / sh.capacity) * 100));
              return (
                <div key={sh.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800 truncate">{sh.name}</span>
                    <span className="font-mono tabular-nums font-semibold text-slate-900 shrink-0">
                      {sh.occupied} / {sh.capacity} орын
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${pct}%` }}
                      className={`h-full rounded-full ${
                        pct >= 80 ? 'bg-red-600' : pct >= 60 ? 'bg-amber-500' : 'bg-cyan-600'
                      }`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Equipment */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Техника</h3>
            <Truck className="w-4 h-4 text-slate-700" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            {equipment.map((eq) => (
              <button
                key={eq.id}
                type="button"
                onClick={() =>
                  setEquipment((prev) =>
                    prev.map((item) => (item.id === eq.id ? { ...item, busy: !item.busy } : item))
                  )
                }
                className="flex flex-col justify-between p-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-left transition-colors"
              >
                <div className="flex items-center justify-between text-slate-700">
                  {eq.kind === 'boat' ? (
                    <Anchor className="w-3.5 h-3.5 text-cyan-700" />
                  ) : eq.kind === 'pump' ? (
                    <Gauge className="w-3.5 h-3.5 text-amber-700" />
                  ) : (
                    <Truck className="w-3.5 h-3.5 text-slate-700" />
                  )}
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                      eq.busy ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {eq.busy ? 'Жұмыста' : 'Бос'}
                  </span>
                </div>
                <div className="text-xs font-semibold text-slate-900 mt-1.5 truncate">{eq.name}</div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 2. Enlarged Camera Inspection Modal */}
      {modalCam && (
        <div className="fixed inset-0 z-[1200] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-3xl bg-white rounded-xl overflow-hidden shadow-2xl border border-slate-200">
            <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <Camera className="w-4 h-4 text-red-400 shrink-0" />
                <span className="font-mono font-bold text-sm">{modalCam.cameraId}</span>
                <span className="text-xs text-slate-300 truncate">{modalCam.name}</span>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="text-xs font-mono tabular-nums text-cyan-300">
                  ЖИ дәлдігі: {aiAccuracyPct}%
                </span>
                <button
                  type="button"
                  onClick={() => setModalCamId(null)}
                  aria-label="Жабу"
                  className="p-1 text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="relative aspect-[16/9] bg-slate-950">
              <img
                src={modalCam.image}
                alt={modalCam.cameraId}
                className="w-full h-full object-cover"
              />
              {/* Red AI Detection Frame */}
              <div
                style={{
                  left: `${modalCam.box.x}%`,
                  top: `${modalCam.box.y}%`,
                  width: `${modalCam.box.w}%`,
                  height: `${modalCam.box.h}%`,
                }}
                className="absolute border-2 border-red-500 bg-red-500/15"
              >
                <span className="inline-block px-2 py-0.5 bg-red-600 text-white text-xs font-mono font-semibold">
                  {modalCam.eventLabel} · {modalCam.accuracyPct}%
                </span>
              </div>
            </div>

            <div className="p-4 flex flex-wrap items-center justify-between gap-3 bg-slate-50">
              <div className="text-xs font-semibold text-slate-700">
                {modalCam.district} · {modalCam.eventLabel}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCameraVerdict(modalCam, false)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-white text-slate-800 border border-slate-300 rounded-lg hover:bg-slate-100"
                >
                  <XCircle className="w-4 h-4 text-slate-500" />
                  Жалған дабыл
                </button>
                <button
                  type="button"
                  onClick={() => handleCameraVerdict(modalCam, true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-red-600 text-white rounded-lg hover:bg-red-700"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Растау
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
