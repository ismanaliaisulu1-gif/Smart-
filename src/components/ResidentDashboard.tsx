import React from 'react';
import { Bell, Bus, FileText, MapPin, Mic, Navigation, ShieldAlert } from 'lucide-react';
import { MissingChildResidentModule } from './MissingChildResidentModule.tsx';
import { RoadRepairWidget } from './RoadRepairWidget.tsx';
import { SafeRouteWidget } from './SafeRouteWidget.tsx';
import { BUS_STOPS, DEPARTMENT_META } from '../data/kyzylordaData.ts';
import { UI_COPY } from '../i18n/translations.ts';
import type {
  AuthUser,
  CameraIncident,
  ComplaintRecord,
  EmergencyAlert,
  Language,
  MissingChildCase,
  NotificationItem,
} from '../types/city.ts';

interface ResidentDashboardProps {
  language: Language;
  user: AuthUser;
  token: string | null;
  complaints: ComplaintRecord[];
  cameraIncidents?: CameraIncident[];
  emergencyAlerts: EmergencyAlert[];
  notifications: NotificationItem[];
  missingChildCases: MissingChildCase[];
  onMissingChildUpdated: (next: MissingChildCase[]) => void;
  onGoTo109: () => void;
  onGoToMap: () => void;
  onGoToMobility: () => void;
  onOrderTaxi: (dest?: { name: string; lat: number; lng: number }) => void;
}

export const ResidentDashboard: React.FC<ResidentDashboardProps> = ({
  language,
  user,
  token,
  complaints,
  cameraIncidents = [],
  emergencyAlerts,
  notifications,
  missingChildCases,
  onMissingChildUpdated,
  onGoTo109,
  onGoToMap,
  onGoToMobility,
  onOrderTaxi,
}) => {
  const copy = UI_COPY[language];
  const myComplaints = complaints.filter((c) => c.userId === user.id);

  return (
    <div className="space-y-8">
      {/* Resident Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="text-xs font-medium text-cyan-700">
            {copy.roles.resident} · {user.name}
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mt-1">
            Resident Civic Workspace
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Track your 109 service requests, inspect nearby bus routes, book partner taxis, and
            monitor municipal alerts across Kyzylorda.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href="#missing-child-resident"
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-red-700 rounded-lg hover:bg-red-800 transition-colors whitespace-nowrap"
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            {copy.missingChild.navLabel}
          </a>
          <button
            type="button"
            onClick={onGoTo109}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-cyan-950 bg-cyan-100 border border-cyan-300 rounded-lg hover:bg-cyan-200 transition-colors whitespace-nowrap"
          >
            <Mic className="w-3.5 h-3.5" />
            Дауыспен 109
          </button>
          <button
            type="button"
            onClick={onGoTo109}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" />
            {copy.actions.submit109}
          </button>
          <button
            type="button"
            onClick={() => onOrderTaxi()}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-cyan-600 rounded-lg hover:bg-cyan-700 transition-colors whitespace-nowrap"
          >
            <Navigation className="w-3.5 h-3.5" />
            {copy.actions.orderTaxi}
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">My 109 Submissions</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {myComplaints.length}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">Citywide Active Reports</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-cyan-700 mt-1">
            {complaints.filter((c) => c.status !== 'Resolved').length}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">Active Safety Advisories</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-amber-700 mt-1">
            {emergencyAlerts.filter((a) => a.active).length}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">Nearby Bus Hubs</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {BUS_STOPS.length}
          </div>
        </div>
      </div>

      {/* Missing Child Report & Status Tracker (Authenticated Residents Only) */}
      {token && (
        <MissingChildResidentModule
          language={language}
          user={user}
          token={token}
          cases={missingChildCases}
          complaints={complaints}
          cameraIncidents={cameraIncidents}
          emergencyAlerts={emergencyAlerts}
          onCasesUpdated={onMissingChildUpdated}
        />
      )}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* My 109 Reports */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              My Tracked 109 Complaints
            </h3>
            <button
              type="button"
              onClick={onGoTo109}
              className="text-xs font-semibold text-cyan-700 hover:text-cyan-900"
            >
              + New 109 Report
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {myComplaints.length === 0 ? (
              <div className="p-6 text-sm text-slate-500">
                You have not submitted a 109 request yet. Report road damage, lighting, or water
                issues directly on the city map.
              </div>
            ) : (
              myComplaints.map((c) => (
                <div key={c.id} className="px-5 py-4 space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-slate-800">{c.trackingCode}</span>
                    <span className="font-semibold text-cyan-800">{c.status}</span>
                  </div>
                  <div className="text-sm font-semibold text-slate-900">{c.title}</div>
                  <div className="text-xs text-slate-600">
                    {c.address} · {DEPARTMENT_META[c.department].shortName[language]}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Notifications & Emergency Alerts */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2 text-sm font-semibold text-slate-900">
              <ShieldAlert className="w-4 h-4 text-amber-600" />
              Emergency & Syr Darya Alerts
            </div>
            <div className="divide-y divide-slate-100">
              {emergencyAlerts.map((a) => (
                <div key={a.id} className="px-5 py-3.5 space-y-1">
                  <div className="text-xs font-semibold text-amber-800">
                    {a.severity.toUpperCase()} · {a.zone}
                  </div>
                  <div className="text-sm font-semibold text-slate-900">{a.title[language]}</div>
                  <p className="text-xs text-slate-600 leading-relaxed">{a.description[language]}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Bell className="w-4 h-4 text-cyan-600" />
              City Notifications
            </div>
            <div className="divide-y divide-slate-100">
              {notifications.map((n) => (
                <div key={n.id} className="px-5 py-3.5 space-y-1">
                  <div className="text-xs font-semibold text-slate-900">{n.title[language]}</div>
                  <p className="text-xs text-slate-600">{n.message[language]}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Quick Transit & Map Strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Bus className="w-5 h-5 text-cyan-600" />
          <div>
            <div className="text-sm font-semibold text-slate-900">
              Nearby Bus Stops & Interactive 2GIS City Map
            </div>
            <div className="text-xs text-slate-500">
              Routes #1, #7, #11, #18, #24 active across Kyzylorda districts
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onGoToMobility}
            className="px-4 py-2 text-xs font-semibold text-slate-800 bg-slate-100 rounded-lg hover:bg-slate-200"
          >
            View Routes
          </button>
          <button
            type="button"
            onClick={onGoToMap}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800"
          >
            <MapPin className="w-3.5 h-3.5" />
            {copy.actions.exploreMap}
          </button>
        </div>
      </div>

      {/* Safe Route (for Resident) & Road Repair Map */}
      <SafeRouteWidget
        language={language}
        complaints={complaints}
        cameraIncidents={cameraIncidents}
        emergencyAlerts={emergencyAlerts}
        onOrderTaxiTo={onOrderTaxi}
      />

      <RoadRepairWidget
        language={language}
        complaints={complaints}
        cameraIncidents={cameraIncidents}
        emergencyAlerts={emergencyAlerts}
        onOrderTaxiTo={onOrderTaxi}
      />
    </div>
  );
};
