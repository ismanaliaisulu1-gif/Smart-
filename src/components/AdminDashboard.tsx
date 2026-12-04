import React, { useMemo, useState } from 'react';
import {
  Activity,
  Camera,
  CheckCircle2,
  Droplets,
  Forward,
  Layers,
  ShieldAlert,
  Sliders,
  Upload,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CityMap } from './CityMap.tsx';
import { DepartmentCommandModule } from './DepartmentCommandModule.tsx';
import {
  DEPARTMENT_META,
  DIGITAL_TWIN_HOURLY_UTILITY,
  DISTRICT_METRICS,
  SYR_DARYA_HYDRO_SERIES,
} from '../data/kyzylordaData.ts';
import { UI_COPY } from '../i18n/translations.ts';
import type {
  AuthUser,
  CameraIncident,
  ComplaintRecord,
  ComplaintStatus,
  DepartmentId,
  EmergencyAlert,
  EmergencyThresholds,
  Language,
} from '../types/city.ts';

interface AdminDashboardProps {
  language: Language;
  user: AuthUser;
  token: string;
  complaints: ComplaintRecord[];
  cameraIncidents: CameraIncident[];
  emergencyAlerts: EmergencyAlert[];
  emergencyThresholds: EmergencyThresholds;
  onComplaintsUpdated: (next: ComplaintRecord[]) => void;
  onCameraIncidentsUpdated: (next: CameraIncident[]) => void;
  onThresholdsUpdated: (next: EmergencyThresholds) => void;
  onAlertsUpdated: (alerts: EmergencyAlert[]) => void;
}

type AdminSection = 'department' | 'departments' | 'digital_twin' | 'cameras' | 'emergency';

const ALL_DEPARTMENTS: DepartmentId[] = [
  'administration',
  'service_109',
  'emergency',
  'transport',
  'housing_municipal',
  'infrastructure',
];

const SAMPLE_CAMERAS = [
  {
    id: 'traffic',
    cameraId: 'CAM-KZO-014',
    name: 'Zhibek Zholy & Korkyt Ata Junction',
    district: 'Central District',
    lat: 44.8442,
    lng: 65.4976,
    image: '/src/assets/images/ai_camera_traffic_sample_1796385172308.jpg',
  },
  {
    id: 'flood',
    cameraId: 'CAM-SYR-003',
    name: 'Syr Darya Embankment Hydro-Post #2',
    district: 'Riverfront South',
    lat: 44.8352,
    lng: 65.4798,
    image: '/src/assets/images/ai_camera_flood_sample_1796385173141.jpg',
  },
];

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  language,
  user,
  token,
  complaints,
  cameraIncidents,
  emergencyAlerts,
  emergencyThresholds,
  onComplaintsUpdated,
  onCameraIncidentsUpdated,
  onThresholdsUpdated,
  onAlertsUpdated,
}) => {
  const copy = UI_COPY[language];
  const userDept = user.department || 'administration';

  const defaultTab: AdminSection =
    userDept === 'emergency'
      ? 'department'
      : userDept === 'administration'
        ? 'digital_twin'
        : 'departments';

  const [section, setSection] = useState<AdminSection>(defaultTab);
  const [viewedDepartment, setViewedDepartment] = useState<DepartmentId>(userDept);

  // Digital Twin Simulation Sliders
  const [waterSurgePct, setWaterSurgePct] = useState(0);
  const [newBridgeReductionPct, setNewBridgeReductionPct] = useState(18);
  const [solarGridBoostMw, setSolarGridBoostMw] = useState(12);

  // AI Camera State
  const [selectedSampleId, setSelectedSampleId] = useState<'traffic' | 'flood'>('traffic');
  const [customCamImage, setCustomCamImage] = useState<string | null>(null);
  const [scanningCam, setScanningCam] = useState(false);
  const [camError, setCamError] = useState<string | null>(null);
  const [forwardingId, setForwardingId] = useState<string | null>(null);

  // Emergency State
  const [warnLevel, setWarnLevel] = useState(emergencyThresholds.warningWaterLevelMeters);
  const [critLevel, setCritLevel] = useState(emergencyThresholds.criticalWaterLevelMeters);
  const [savingThresholds, setSavingThresholds] = useState(false);
  const [alertTitle, setAlertTitle] = useState('');
  const [alertDesc, setAlertDesc] = useState('');
  const [alertZone, setAlertZone] = useState('Syr Darya Embankment');
  const [publishingAlert, setPublishingAlert] = useState(false);

  const canSwitchDepartments = userDept === 'administration' || userDept === 'service_109';

  const scopedComplaints = useMemo(() => {
    if (viewedDepartment === 'administration' || viewedDepartment === 'service_109') {
      return complaints;
    }
    return complaints.filter((c) => c.department === viewedDepartment);
  }, [complaints, viewedDepartment]);

  const simulatedDistricts = useMemo(() => {
    return DISTRICT_METRICS.map((d) => {
      const simWater = Math.round(d.waterM3PerDay * (1 + waterSurgePct / 100));
      const simTraffic = Math.max(
        18,
        Math.round(
          d.trafficIndex *
            (d.id === 'left-bank' || d.id === 'central'
              ? 1 - newBridgeReductionPct / 100
              : 1 - newBridgeReductionPct / 220)
        )
      );
      const reserveMarginPct = Math.round(
        ((d.electricityMw + solarGridBoostMw / 4 - d.electricityMw * 0.72) /
          (d.electricityMw + solarGridBoostMw / 4)) *
          100
      );
      return {
        name: d.name[language].split(' ')[0],
        waterM3: simWater,
        baselineWaterM3: d.waterM3PerDay,
        trafficIndex: simTraffic,
        electricityMw: d.electricityMw,
        roadScore: d.roadConditionScore,
        reserveMarginPct,
      };
    });
  }, [waterSurgePct, newBridgeReductionPct, solarGridBoostMw, language]);

  const complaintCategoryStats = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const c of scopedComplaints) {
      counts[c.category] = (counts[c.category] || 0) + 1;
    }
    return Object.entries(counts).map(([category, count]) => ({ category, count }));
  }, [scopedComplaints]);

  const handleUpdateComplaint = async (
    id: string,
    patch: { status?: ComplaintStatus; department?: DepartmentId }
  ) => {
    try {
      const res = await fetch(`/api/complaints/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (res.ok) {
        onComplaintsUpdated(data.complaints);
      }
    } catch (err) {
      console.error('Update failed:', err);
    }
  };

  const handleRunVisionScan = async () => {
    const cam = SAMPLE_CAMERAS.find((c) => c.id === selectedSampleId) || SAMPLE_CAMERAS[0];
    setScanningCam(true);
    setCamError(null);
    try {
      const res = await fetch('/api/ai/analyze-camera', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          sampleId: customCamImage ? undefined : cam.id,
          imageDataUrl: customCamImage || undefined,
          cameraId: cam.cameraId,
          cameraName: cam.name,
          district: cam.district,
          lat: cam.lat,
          lng: cam.lng,
          language,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Vision scan failed.');
      onCameraIncidentsUpdated(data.cameraIncidents);
    } catch (err) {
      setCamError(err instanceof Error ? err.message : 'Unable to scan camera frame.');
    } finally {
      setScanningCam(false);
    }
  };

  const handleForwardTo109 = async (incidentId: string) => {
    setForwardingId(incidentId);
    try {
      const res = await fetch(`/api/camera-incidents/${incidentId}/forward`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        onComplaintsUpdated(data.complaints);
        onCameraIncidentsUpdated(data.cameraIncidents);
      }
    } finally {
      setForwardingId(null);
    }
  };

  const handleSaveThresholds = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingThresholds(true);
    try {
      const res = await fetch('/api/emergency/thresholds', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          warningWaterLevelMeters: Number(warnLevel),
          criticalWaterLevelMeters: Number(critLevel),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        onThresholdsUpdated(data.emergencyThresholds);
      }
    } finally {
      setSavingThresholds(false);
    }
  };

  const handlePublishAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!alertTitle.trim() || !alertDesc.trim()) return;
    setPublishingAlert(true);
    try {
      const res = await fetch('/api/emergency/alerts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: alertTitle,
          description: alertDesc,
          zone: alertZone,
          severity: 'warning',
        }),
      });
      const data = await res.json();
      if (res.ok) {
        onAlertsUpdated(data.emergencyAlerts);
        setAlertTitle('');
        setAlertDesc('');
      }
    } finally {
      setPublishingAlert(false);
    }
  };

  const activeSample =
    SAMPLE_CAMERAS.find((c) => c.id === selectedSampleId) || SAMPLE_CAMERAS[0];
  const latestIncidentForCam = cameraIncidents.find(
    (inc) => inc.cameraId === activeSample.cameraId
  );

  return (
    <div className="space-y-6">
      {/* Secure Administration Top Strip */}
      <div className="bg-slate-900 text-white rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-cyan-400">
            Authorized Agency Console · {DEPARTMENT_META[userDept].name[language]}
          </div>
          <h2 className="text-xl font-bold mt-1">
            {DEPARTMENT_META[viewedDepartment].name[language]}
          </h2>
          <p className="text-xs text-slate-300 mt-1">
            {DEPARTMENT_META[viewedDepartment].scope[language]}
          </p>
        </div>

        {/* Sub-navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-800 rounded-lg">
          {(
            [
              { id: 'department', label: 'Департамент' },
              { id: 'digital_twin', label: copy.admin.digitalTwin },
              { id: 'departments', label: copy.admin.departments },
              { id: 'cameras', label: copy.admin.cameraAi },
              { id: 'emergency', label: copy.admin.emergency },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSection(tab.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                section === tab.id
                  ? 'bg-cyan-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* DEPARTMENT COMMAND CENTER */}
      {section === 'department' && (
        <DepartmentCommandModule
          language={language}
          token={token}
          complaints={complaints}
          cameraIncidents={cameraIncidents}
          emergencyAlerts={emergencyAlerts}
          onComplaintsUpdated={onComplaintsUpdated}
          onCameraIncidentsUpdated={onCameraIncidentsUpdated}
          onAlertsUpdated={onAlertsUpdated}
        />
      )}

      {/* Department Selector Strip (for City Admin / 109 Supervisors) */}
      {section === 'departments' && (
        <div className="space-y-6">
          {canSwitchDepartments ? (
            <div className="flex flex-wrap items-center gap-2">
              {ALL_DEPARTMENTS.map((dept) => (
                <button
                  key={dept}
                  type="button"
                  onClick={() => setViewedDepartment(dept)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                    viewedDepartment === dept
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {DEPARTMENT_META[dept].shortName[language]}
                </button>
              ))}
            </div>
          ) : (
            <div className="text-xs text-slate-500">
              Scoped strictly to authorized department: {DEPARTMENT_META[userDept].name[language]}
            </div>
          )}

          {/* Department KPI & Chart */}
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4 space-y-4">
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="text-xs text-slate-500">Department Queue</div>
                <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                  {scopedComplaints.length}
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="text-xs text-slate-500">High / Critical Priority</div>
                <div className="text-2xl font-bold font-mono tabular-nums text-red-700 mt-1">
                  {
                    scopedComplaints.filter(
                      (c) => c.priority === 'critical' || c.priority === 'high'
                    ).length
                  }
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="text-xs text-slate-500">Resolved Tickets</div>
                <div className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
                  {scopedComplaints.filter((c) => c.status === 'Resolved').length}
                </div>
              </div>
            </div>

            <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-slate-900">
                  109 Volume by Category ({DEPARTMENT_META[viewedDepartment].shortName[language]})
                </h3>
                <span className="text-xs text-slate-500">{copy.dataNotice.civicRecord}</span>
              </div>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={complaintCategoryStats}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#0891b2" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Interactive Dispatch Queue Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">
                Authorized Incident & Complaint Management
              </h3>
              <span className="text-xs text-slate-500">Live status & routing control</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Code</th>
                    <th className="px-4 py-3 font-semibold">Issue & District</th>
                    <th className="px-4 py-3 font-semibold">Category</th>
                    <th className="px-4 py-3 font-semibold">Assigned Dept</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {scopedComplaints.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                        {c.trackingCode}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">{c.title}</div>
                        <div className="text-slate-500">{c.address}</div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">{c.category}</td>
                      <td className="px-4 py-3">
                        <select
                          value={c.department}
                          onChange={(e) =>
                            handleUpdateComplaint(c.id, {
                              department: e.target.value as DepartmentId,
                            })
                          }
                          className="px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs"
                        >
                          {ALL_DEPARTMENTS.map((d) => (
                            <option key={d} value={d}>
                              {DEPARTMENT_META[d].shortName[language]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={c.status}
                          onChange={(e) =>
                            handleUpdateComplaint(c.id, {
                              status: e.target.value as ComplaintStatus,
                            })
                          }
                          className="px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs font-medium"
                        >
                          {(['Submitted', 'AI Triaged', 'Assigned', 'In Progress', 'Resolved'] as const).map(
                            (st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            )
                          )}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* CITY DIGITAL TWIN */}
      {section === 'digital_twin' && (
        <div className="space-y-6">
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8">
              <CityMap
                language={language}
                complaints={complaints}
                cameraIncidents={cameraIncidents}
                emergencyAlerts={emergencyAlerts}
                defaultViewMode="3d"
                initialLayers={{
                  utilities: true,
                  roads_traffic: true,
                  complaints: true,
                  emergency: true,
                }}
                heightClass="h-[360px]"
              />
            </div>

            {/* Scenario Simulator */}
            <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-cyan-700">
                <Sliders className="w-4 h-4" />
                Simulated Scenario Model
              </div>
              <h3 className="text-base font-semibold text-slate-900">
                {copy.admin.scenariosTitle}
              </h3>

              <div className="space-y-3 text-xs">
                <div>
                  <div className="flex justify-between font-medium text-slate-700 mb-1">
                    <span>Summer Water Demand Surge</span>
                    <span className="font-mono tabular-nums text-cyan-700">+{waterSurgePct}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={45}
                    value={waterSurgePct}
                    onChange={(e) => setWaterSurgePct(Number(e.target.value))}
                    className="w-full accent-cyan-600"
                  />
                </div>

                <div>
                  <div className="flex justify-between font-medium text-slate-700 mb-1">
                    <span>New Left-Bank Bypass Bridge Effect</span>
                    <span className="font-mono tabular-nums text-cyan-700">
                      -{newBridgeReductionPct}% congestion
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={40}
                    value={newBridgeReductionPct}
                    onChange={(e) => setNewBridgeReductionPct(Number(e.target.value))}
                    className="w-full accent-cyan-600"
                  />
                </div>

                <div>
                  <div className="flex justify-between font-medium text-slate-700 mb-1">
                    <span>Substation Grid Reserve Expansion</span>
                    <span className="font-mono tabular-nums text-cyan-700">
                      +{solarGridBoostMw} MW
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={30}
                    value={solarGridBoostMw}
                    onChange={(e) => setSolarGridBoostMw(Number(e.target.value))}
                    className="w-full accent-cyan-600"
                  />
                </div>
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5 text-xs">
                <div className="font-semibold text-slate-900">Modeled Infrastructure Insight</div>
                <p className="text-slate-600 leading-relaxed">
                  {waterSurgePct >= 25
                    ? 'Tasboget pumping station approaches peak load; secondary booster recommended.'
                    : 'Current water reserve remains nominal across all 4 districts.'}{' '}
                  With a {newBridgeReductionPct}% bypass reduction, Central District peak traffic drops
                  to {simulatedDistricts[0].trafficIndex}/100.
                </p>
              </div>
            </div>
          </div>

          {/* District Utility & Traffic Charts */}
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-900">
                  District Water Demand: Baseline vs Simulated (m³/day)
                </h3>
                <span className="text-[11px] text-slate-500">{copy.dataNotice.simulated}</span>
              </div>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={simulatedDistricts}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="baselineWaterM3" name="Baseline m³" fill="#94a3b8" />
                    <Bar dataKey="waterM3" name="Simulated m³" fill="#0891b2" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-900">
                  24h Power Load (MW) & Traffic Density Curve
                </h3>
                <span className="text-[11px] text-slate-500">{copy.dataNotice.simulated}</span>
              </div>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={DIGITAL_TWIN_HOURLY_UTILITY}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="hour" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="powerMw"
                      name="Power (MW)"
                      stroke="#0284c7"
                      fill="#bae6fd"
                    />
                    <Area
                      type="monotone"
                      dataKey="traffic"
                      name="Traffic Index"
                      stroke="#0f172a"
                      fill="#cbd5e1"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* AI CAMERA MONITORING */}
      {section === 'cameras' && (
        <div className="space-y-6">
          <div className="p-4 bg-slate-900 text-slate-200 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="flex items-center gap-2">
              <Camera className="w-4 h-4 text-cyan-400" />
              Authorized Public Infrastructure Cameras Only · Facial Recognition Strictly Disabled
            </span>
            <span className="text-cyan-300">
              YOLO/OpenCV-Style Detection + Gemini Vision Verification
            </span>
          </div>

          <div className="grid lg:grid-cols-12 gap-6 items-start">
            {/* Camera Viewport with Bounding Boxes */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {SAMPLE_CAMERAS.map((cam) => (
                    <button
                      key={cam.id}
                      type="button"
                      onClick={() => {
                        setSelectedSampleId(cam.id as 'traffic' | 'flood');
                        setCustomCamImage(null);
                      }}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                        selectedSampleId === cam.id && !customCamImage
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {cam.cameraId}
                    </button>
                  ))}
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-cyan-50 text-cyan-800 rounded-md cursor-pointer hover:bg-cyan-100">
                    <Upload className="w-3.5 h-3.5" />
                    Test Frame
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const r = new FileReader();
                        r.onload = () => {
                          if (typeof r.result === 'string') setCustomCamImage(r.result);
                        };
                        r.readAsDataURL(f);
                      }}
                    />
                  </label>
                </div>

                <button
                  type="button"
                  disabled={scanningCam}
                  onClick={handleRunVisionScan}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-cyan-600 rounded-md hover:bg-cyan-700 disabled:opacity-50"
                >
                  <Activity className="w-3.5 h-3.5" />
                  {scanningCam ? 'Running AI Scan...' : 'Run Gemini Vision Scan'}
                </button>
              </div>

              {camError && (
                <div className="px-4 py-2 bg-red-50 text-xs text-red-700 border-b border-red-200">
                  {camError}
                </div>
              )}

              <div className="relative w-full aspect-[4/3] bg-slate-950">
                <img
                  src={customCamImage || activeSample.image}
                  alt={activeSample.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                {/* Bounding box overlay */}
                {!customCamImage &&
                  latestIncidentForCam?.boxes.map((box, idx) => (
                    <div
                      key={idx}
                      style={{
                        left: `${box.x / 10}%`,
                        top: `${box.y / 10}%`,
                        width: `${box.width / 10}%`,
                        height: `${box.height / 10}%`,
                      }}
                      className={`absolute border-2 pointer-events-none ${
                        box.severity === 'critical'
                          ? 'border-red-500 bg-red-500/10'
                          : box.severity === 'warning'
                            ? 'border-amber-400 bg-amber-400/10'
                            : 'border-cyan-400 bg-cyan-400/10'
                      }`}
                    >
                      <span className="inline-block px-1.5 py-0.5 text-[10px] font-mono font-semibold bg-slate-950/90 text-white">
                        {box.label} ({Math.round(box.confidence * 100)}%)
                      </span>
                    </div>
                  ))}
              </div>
              <div className="px-4 py-2.5 bg-slate-50 text-xs text-slate-600 flex items-center justify-between">
                <span>
                  {activeSample.cameraId} · {activeSample.name}
                </span>
                <span>Sample Municipal Feed</span>
              </div>
            </div>

            {/* Detected Events Queue */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 text-sm font-semibold text-slate-900">
                AI Camera Detection Log ({cameraIncidents.length})
              </div>
              <div className="divide-y divide-slate-100 max-h-[520px] overflow-y-auto">
                {cameraIncidents.map((inc) => (
                  <div key={inc.id} className="p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-semibold text-slate-800">
                        {inc.cameraId} · {inc.eventType}
                      </span>
                      <span
                        className={`font-semibold ${
                          inc.severity === 'critical' || inc.severity === 'high'
                            ? 'text-red-700'
                            : 'text-amber-700'
                        }`}
                      >
                        {inc.severity.toUpperCase()}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{inc.summary}</p>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-slate-500">
                        {inc.district} · {inc.status}
                      </span>
                      {inc.status !== 'Forwarded to 109' ? (
                        <button
                          type="button"
                          disabled={forwardingId === inc.id}
                          onClick={() => handleForwardTo109(inc.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-50"
                        >
                          <Forward className="w-3 h-3" />
                          {forwardingId === inc.id ? 'Forwarding...' : 'Confirm & Forward to 109'}
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Forwarded
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SMART EMERGENCY */}
      {section === 'emergency' && (
        <div className="space-y-6">
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            {/* Syr Darya Hydrograph */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs text-cyan-700 font-medium flex items-center gap-1.5">
                    <Droplets className="w-3.5 h-3.5" />
                    Syr Darya Hydro-Post #2 · {copy.dataNotice.simulated}
                  </div>
                  <h3 className="text-base font-semibold text-slate-900 mt-0.5">
                    7-Day River Water Level & Alert Thresholds
                  </h3>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-500">Current Demo Reading</div>
                  <div className="text-xl font-bold font-mono tabular-nums text-amber-700">
                    4.35 m
                  </div>
                </div>
              </div>

              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={SYR_DARYA_HYDRO_SERIES}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                    <YAxis domain={[3.0, 6.0]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <ReferenceLine
                      y={emergencyThresholds.warningWaterLevelMeters}
                      stroke="#d97706"
                      strokeDasharray="4 4"
                      label={{ value: 'Warning', position: 'insideTopRight', fontSize: 11 }}
                    />
                    <ReferenceLine
                      y={emergencyThresholds.criticalWaterLevelMeters}
                      stroke="#dc2626"
                      strokeDasharray="4 4"
                      label={{ value: 'Critical', position: 'insideTopRight', fontSize: 11 }}
                    />
                    <Area
                      type="monotone"
                      dataKey="levelM"
                      name="Water Level (m)"
                      stroke="#0891b2"
                      fill="#cffafe"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Admin Threshold Configuration & Broadcast */}
            <div className="lg:col-span-5 space-y-5">
              <form
                onSubmit={handleSaveThresholds}
                className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
              >
                <div className="text-sm font-semibold text-slate-900">
                  Configure Alert Thresholds
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">Warning Level (m)</label>
                    <input
                      type="number"
                      step="0.05"
                      min="2.5"
                      max="6.5"
                      value={warnLevel}
                      onChange={(e) => setWarnLevel(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">Critical Level (m)</label>
                    <input
                      type="number"
                      step="0.05"
                      min="3.0"
                      max="7.5"
                      value={critLevel}
                      onChange={(e) => setCritLevel(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={savingThresholds}
                  className="w-full py-2 px-4 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50"
                >
                  {savingThresholds ? 'Saving...' : 'Update Flood Thresholds'}
                </button>
              </form>

              <form
                onSubmit={handlePublishAlert}
                className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
              >
                <div className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-red-600" />
                  Issue City Emergency Broadcast
                </div>
                <input
                  type="text"
                  required
                  value={alertTitle}
                  onChange={(e) => setAlertTitle(e.target.value)}
                  placeholder="Alert title (e.g., Embankment road closure)"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                />
                <input
                  type="text"
                  value={alertZone}
                  onChange={(e) => setAlertZone(e.target.value)}
                  placeholder="Affected zone"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                />
                <textarea
                  rows={2}
                  required
                  value={alertDesc}
                  onChange={(e) => setAlertDesc(e.target.value)}
                  placeholder="Safety instructions and shelter guidance..."
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                />
                <button
                  type="submit"
                  disabled={publishingAlert}
                  className="w-full py-2 px-4 text-xs font-semibold text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-50"
                >
                  {publishingAlert ? 'Broadcasting...' : 'Publish Citywide Advisory'}
                </button>
              </form>
            </div>
          </div>

          <CityMap
            language={language}
            complaints={complaints}
            cameraIncidents={cameraIncidents}
            emergencyAlerts={emergencyAlerts}
            initialLayers={{
              emergency: true,
              cameras: true,
              transit: false,
              tourism: false,
              civic: true,
            }}
            heightClass="h-[320px]"
          />
        </div>
      )}
    </div>
  );
};
