import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  FileCheck2,
  Lock,
  MapPin,
  Phone,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  X,
} from 'lucide-react';
import { CityMap } from './CityMap.tsx';
import { UI_COPY } from '../i18n/translations.ts';
import type {
  AuthUser,
  CameraIncident,
  ComplaintRecord,
  EmergencyAlert,
  Language,
  MissingChildCameraMatch,
  MissingChildCase,
  MissingChildStatus,
  NotificationItem,
} from '../types/city.ts';

interface MissingChildAdminConsoleProps {
  language: Language;
  user: AuthUser;
  token: string;
  cases: MissingChildCase[];
  complaints: ComplaintRecord[];
  cameraIncidents: CameraIncident[];
  emergencyAlerts: EmergencyAlert[];
  onCasesUpdated: (next: MissingChildCase[]) => void;
  onNotificationsUpdated?: (next: NotificationItem[]) => void;
}

const STATUS_BADGE: Record<MissingChildStatus, string> = {
  pending_review: 'bg-red-100 text-red-800 border-red-300',
  searching: 'bg-amber-100 text-amber-900 border-amber-300',
  found: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  closed: 'bg-slate-100 text-slate-700 border-slate-300',
  rejected: 'bg-slate-100 text-slate-600 border-slate-300',
};

/** Abstract CCTV attribute frame preview (NO facial recognition — strictly clothing/height silhouette box) */
const AttributeFrameVisual: React.FC<{
  cameraId: string;
  similarityPct: number;
  clothingColor: string;
  heightCm: number;
}> = ({ cameraId, similarityPct, clothingColor, heightCm }) => {
  const jacketFill = (() => {
    const lower = clothingColor.toLowerCase();
    if (lower.includes('қызыл') || lower.includes('красн') || lower.includes('red')) return '#dc2626';
    if (lower.includes('көк') || lower.includes('син') || lower.includes('blue')) return '#0B4EA2';
    if (lower.includes('жасыл') || lower.includes('зелен') || lower.includes('green')) return '#16a34a';
    if (lower.includes('сары') || lower.includes('желт') || lower.includes('yellow')) return '#eab308';
    return '#dc2626';
  })();

  return (
    <svg
      viewBox="0 0 240 132"
      className="w-full h-28 rounded-lg border border-slate-200 bg-slate-900 shrink-0"
      role="img"
      aria-label={`Attribute match preview for ${cameraId}`}
    >
      <rect width="240" height="132" fill="#0f172a" />
      {/* Subtle street perspective grid */}
      <line x1="0" y1="96" x2="240" y2="96" stroke="#334155" strokeWidth="1" />
      <line x1="60" y1="96" x2="20" y2="132" stroke="#1e293b" strokeWidth="1.5" />
      <line x1="180" y1="96" x2="220" y2="132" stroke="#1e293b" strokeWidth="1.5" />
      <rect x="18" y="34" width="38" height="62" fill="#1e293b" rx="2" />
      <rect x="184" y="28" width="42" height="68" fill="#1e293b" rx="2" />

      {/* Anonymized Silhouette (Blurred Head Circle — NO Face Recognition) */}
      <circle cx="120" cy="46" r="8" fill="#64748b" opacity="0.7" />
      <rect x="109" y="56" width="22" height="27" rx="5" fill={jacketFill} />
      <rect x="112" y="83" width="7" height="20" rx="2" fill="#1e3a8a" />
      <rect x="121" y="83" width="7" height="20" rx="2" fill="#1e3a8a" />

      {/* AI Attribute Bounding Box */}
      <rect
        x="96"
        y="30"
        width="48"
        height="79"
        rx="4"
        fill="none"
        stroke="#fbbf24"
        strokeWidth="1.5"
        strokeDasharray="4 3"
      />

      {/* Camera Overlay Text */}
      <text x="10" y="16" fill="#cbd5e1" fontSize="9" fontFamily="JetBrains Mono, monospace">
        {cameraId}
      </text>
      <text x="230" y="16" textAnchor="end" fill="#fbbf24" fontSize="9" fontWeight="700" fontFamily="JetBrains Mono, monospace">
        {similarityPct}% MATCH
      </text>
      <text x="10" y="122" fill="#94a3b8" fontSize="8" fontFamily="JetBrains Mono, monospace">
        NO FACE ID · ~{heightCm}cm
      </text>
    </svg>
  );
};

export const MissingChildAdminConsole: React.FC<MissingChildAdminConsoleProps> = ({
  language,
  user,
  token,
  cases,
  complaints,
  cameraIncidents,
  emergencyAlerts,
  onCasesUpdated,
  onNotificationsUpdated,
}) => {
  const copy = UI_COPY[language].missingChild;
  const canManage =
    user.role === 'government' &&
    (user.department === 'administration' ||
      user.department === 'emergency' ||
      Boolean(user.isSuperAdmin));

  const [selectedId, setSelectedId] = useState<string>(cases[0]?.id || '');
  const [radiusDraft, setRadiusDraft] = useState<number>(2.0);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const selectedCase = useMemo(
    () => cases.find((c) => c.id === selectedId) || cases[0] || null,
    [cases, selectedId]
  );

  useEffect(() => {
    if (!selectedId && cases[0]) {
      setSelectedId(cases[0].id);
    }
  }, [cases, selectedId]);

  useEffect(() => {
    if (selectedCase) {
      setRadiusDraft(selectedCase.searchRadiusKm || 2.0);
    }
  }, [selectedCase?.id, selectedCase?.searchRadiusKm]);

  const getStatusLabel = (status: MissingChildStatus): string => {
    switch (status) {
      case 'pending_review':
        return copy.statusPending;
      case 'searching':
        return copy.statusSearching;
      case 'found':
        return copy.statusFound;
      case 'closed':
        return copy.statusClosed;
      case 'rejected':
        return copy.statusRejected;
    }
  };

  const pendingCount = cases.filter((c) => c.status === 'pending_review').length;
  const searchingCount = cases.filter((c) => c.status === 'searching').length;

  const callAdminAction = async (
    actionKey: string,
    url: string,
    body: Record<string, unknown>,
    successText: string
  ) => {
    setBusyAction(actionKey);
    setErrorMsg(null);
    setFeedback(null);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Action failed.');
        return;
      }
      if (Array.isArray(data.cases)) {
        onCasesUpdated(data.cases);
      }
      if (Array.isArray(data.notifications) && onNotificationsUpdated) {
        onNotificationsUpdated(data.notifications);
      }
      setFeedback(
        typeof data.reachedResidentsCount === 'number'
          ? `${copy.smsDemoSent}: ${data.reachedResidentsCount} адам (демо)`
          : successText
      );
    } catch {
      setErrorMsg('Network error while performing action.');
    } finally {
      setBusyAction(null);
    }
  };

  if (!canManage) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-600">
        {language === 'kk'
          ? '«Бала іздеу» басқару панелі тек Қала Әкімдігі мен ТЖД операторларына қолжетімді.'
          : language === 'ru'
            ? 'Панель управления «Поиск ребёнка» доступна только Акимату и ДЧС.'
            : 'The Missing Child management console is restricted to City Administration and Emergency Department operators.'}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Summary Card */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        <div className="h-1 bg-gradient-to-r from-red-600 via-[#0B4EA2] to-[#C8962E]" />
        <div className="p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0B4EA2]">
              <ShieldAlert className="w-4 h-4 text-red-600" />
              {copy.navLabel}
            </div>
            <h3 className="text-lg font-bold text-slate-900 mt-0.5">{copy.adminTitle}</h3>
            <p className="text-xs text-slate-600 mt-0.5">{copy.adminSubtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums">
            <div className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-red-800 font-semibold">
              {copy.statusPending}: {pendingCount}
            </div>
            <div className="px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 font-semibold">
              {copy.statusSearching}: {searchingCount}
            </div>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 font-medium">
          {errorMsg}
        </div>
      )}
      {feedback && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900 font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Main Two-Column Command Layout */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: Cases Queue (New Pending Cases on Top with Red Highlight) */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
          <div className="px-4 py-3 border-b border-slate-200 text-xs font-bold text-slate-900 flex items-center justify-between">
            <span>{copy.navLabel} ({cases.length})</span>
            {pendingCount > 0 && (
              <span className="px-2 py-0.5 text-[11px] font-bold bg-red-600 text-white rounded">
                {pendingCount} {copy.pendingBadge}
              </span>
            )}
          </div>

          <div className="divide-y divide-slate-100 max-h-[680px] overflow-y-auto">
            {cases.length === 0 ? (
              <div className="p-5 text-xs text-slate-500">No cases registered.</div>
            ) : (
              cases.map((c) => {
                const isSelected = selectedCase?.id === c.id;
                const isPending = c.status === 'pending_review';
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(c.id);
                      setFeedback(null);
                      setErrorMsg(null);
                    }}
                    className={`w-full text-left px-4 py-3.5 transition-colors space-y-1.5 ${
                      isSelected
                        ? 'bg-blue-50/80 border-r-2 border-r-[#0B4EA2]'
                        : isPending
                          ? 'bg-red-50/50 hover:bg-red-50'
                          : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-slate-900">
                        {c.caseCode}
                      </span>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-bold rounded border ${STATUS_BADGE[c.status]}`}
                      >
                        {isPending ? copy.pendingBadge : getStatusLabel(c.status)}
                      </span>
                    </div>
                    <div className="text-sm font-semibold text-slate-900 truncate">
                      {c.childName} · {c.age}{' '}
                      {language === 'kk' ? 'жас' : language === 'ru' ? 'лет' : 'yrs'}
                    </div>
                    <div className="text-xs text-slate-600 truncate">
                      {c.clothingColor} {c.clothingType}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate flex items-center gap-1">
                      <MapPin className="w-3 h-3 shrink-0" />
                      {c.lastSeenAddress}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Active Case Workspace */}
        {selectedCase && (
          <div className="lg:col-span-8 space-y-5">
            {/* Case Summary + Operator Controls */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-bold text-[#0B4EA2]">
                      {selectedCase.caseCode}
                    </span>
                    <span
                      className={`px-2 py-0.5 text-[11px] font-bold rounded border ${STATUS_BADGE[selectedCase.status]}`}
                    >
                      {getStatusLabel(selectedCase.status)}
                    </span>
                    {selectedCase.alertSent && (
                      <span className="text-xs font-semibold text-emerald-700">
                        · {copy.smsDemoSent}: {selectedCase.reachedResidentsCount}{' '}
                        {language === 'kk' ? 'адам (демо)' : language === 'ru' ? 'чел. (демо)' : 'people (demo)'}
                      </span>
                    )}
                  </div>
                  <h4 className="text-lg font-bold text-slate-900 mt-1">
                    {selectedCase.childName} · {selectedCase.age}{' '}
                    {language === 'kk' ? 'жас' : language === 'ru' ? 'лет' : 'yrs'} (
                    {selectedCase.gender === 'boy' ? copy.boy : copy.girl}, ~{selectedCase.heightCm} см)
                  </h4>
                  <p className="text-xs text-slate-600 mt-1">
                    {selectedCase.clothingColor} {selectedCase.clothingType}
                    {selectedCase.distinguishingMarks
                      ? ` · ${selectedCase.distinguishingMarks}`
                      : ''}
                  </p>
                  <div className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-red-600" />
                      {selectedCase.lastSeenAddress}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {selectedCase.lastSeenTime}
                    </span>
                  </div>
                </div>

                {/* Operator-only Phone & Photo OR Privacy Wiped Notice */}
                {selectedCase.privacyWiped ? (
                  <div className="px-3 py-2 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800 flex items-center gap-2 max-w-xs">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{copy.privacyWipedBadge}</span>
                  </div>
                ) : (
                  <div className="flex items-start gap-3">
                    {selectedCase.parentPhone && (
                      <div className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs">
                        <div className="text-[10px] text-slate-500 flex items-center gap-1">
                          <Lock className="w-3 h-3" />
                          {copy.parentPhoneGovLabel}
                        </div>
                        <div className="font-mono font-bold text-slate-900 mt-0.5 flex items-center gap-1">
                          <Phone className="w-3.5 h-3.5 text-[#0B4EA2]" />
                          {selectedCase.parentPhone}
                        </div>
                      </div>
                    )}
                    {selectedCase.photoDataUrl && (
                      <div className="text-center">
                        <img
                          src={selectedCase.photoDataUrl}
                          alt={copy.photoGovLabel}
                          className="w-16 h-16 object-cover rounded-lg border border-slate-200"
                        />
                        <div className="text-[10px] text-slate-500 mt-0.5">
                          {copy.photoGovLabel}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Radius Slider + Approval / Alert / Resolve Controls */}
              {(selectedCase.status === 'pending_review' || selectedCase.status === 'searching') && (
                <div className="space-y-4">
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <Sliders className="w-4 h-4 text-[#0B4EA2]" />
                        {copy.radiusLabel}:{' '}
                        <span className="font-mono text-[#0B4EA2]">
                          {radiusDraft.toFixed(1)} км
                        </span>
                      </label>
                      <span className="text-[11px] font-mono text-slate-500">0.5 — 5.0 км</span>
                    </div>
                    <input
                      type="range"
                      min={0.5}
                      max={5.0}
                      step={0.5}
                      value={radiusDraft}
                      onChange={(e) => setRadiusDraft(Number(e.target.value))}
                      className="w-full accent-[#0B4EA2] cursor-pointer"
                    />

                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      {selectedCase.status === 'pending_review' && (
                        <>
                          <button
                            type="button"
                            disabled={busyAction !== null}
                            onClick={() =>
                              void callAdminAction(
                                'approve',
                                `/api/missing-child/${selectedCase.id}/approve`,
                                { decision: 'approve', radiusKm: radiusDraft },
                                `${selectedCase.caseCode} — ${copy.statusSearching}`
                              )
                            }
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#0B4EA2] rounded-lg hover:bg-[#093D82] disabled:opacity-60 transition-colors"
                          >
                            <Check className="w-4 h-4" />
                            {copy.approveBtn}
                          </button>

                          <button
                            type="button"
                            disabled={busyAction !== null}
                            onClick={() =>
                              void callAdminAction(
                                'reject',
                                `/api/missing-child/${selectedCase.id}/approve`,
                                { decision: 'reject' },
                                `${selectedCase.caseCode} — ${copy.statusRejected}`
                              )
                            }
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 disabled:opacity-60 transition-colors"
                          >
                            <X className="w-4 h-4" />
                            {copy.rejectBtn}
                          </button>
                        </>
                      )}

                      {selectedCase.status === 'searching' && (
                        <>
                          <button
                            type="button"
                            disabled={busyAction !== null}
                            onClick={() =>
                              void callAdminAction(
                                'alert',
                                `/api/missing-child/${selectedCase.id}/alert`,
                                { radiusKm: radiusDraft },
                                copy.smsDemoSent
                              )
                            }
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-red-700 rounded-lg hover:bg-red-800 disabled:opacity-60 transition-colors"
                          >
                            <BellRing className="w-4 h-4" />
                            {copy.sendAlertBtn} ({radiusDraft.toFixed(1)} км)
                          </button>

                          {radiusDraft !== selectedCase.searchRadiusKm && (
                            <button
                              type="button"
                              disabled={busyAction !== null}
                              onClick={() =>
                                void callAdminAction(
                                  'radius',
                                  `/api/missing-child/${selectedCase.id}/approve`,
                                  { decision: 'update_radius', radiusKm: radiusDraft },
                                  `${copy.radiusLabel}: ${radiusDraft.toFixed(1)} км`
                                )
                              }
                              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-[#0B4EA2] bg-white border border-[#0B4EA2] rounded-lg hover:bg-blue-50 disabled:opacity-60 transition-colors"
                            >
                              {radiusDraft.toFixed(1)} км · AI
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={busyAction !== null}
                            onClick={() =>
                              void callAdminAction(
                                'found',
                                `/api/missing-child/${selectedCase.id}/resolve`,
                                { outcome: 'found' },
                                `${copy.statusFound} — ${copy.privacyWipedBadge}`
                              )
                            }
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-60 transition-colors"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            {copy.markFoundBtn}
                          </button>

                          <button
                            type="button"
                            disabled={busyAction !== null}
                            onClick={() =>
                              void callAdminAction(
                                'close',
                                `/api/missing-child/${selectedCase.id}/resolve`,
                                { outcome: 'closed' },
                                `${copy.statusClosed} — ${copy.privacyWipedBadge}`
                              )
                            }
                            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 disabled:opacity-60 transition-colors"
                          >
                            {copy.closeCaseBtn}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Search Radius Map */}
              <CityMap
                language={language}
                complaints={complaints}
                cameraIncidents={cameraIncidents}
                emergencyAlerts={emergencyAlerts}
                initialLayers={{
                  transit: false,
                  civic: true,
                  tourism: false,
                  complaints: false,
                  roads_traffic: false,
                  utilities: false,
                  emergency: false,
                  cameras: true,
                }}
                searchCircleOverlay={{
                  lat: selectedCase.lat,
                  lng: selectedCase.lng,
                  radiusMeters: radiusDraft * 1000,
                  label: `${selectedCase.caseCode}: ${selectedCase.lastSeenAddress} (${radiusDraft.toFixed(1)} km)`,
                  sightings: selectedCase.sightings.map((s) => ({
                    lat: s.lat,
                    lng: s.lng,
                    label: `${s.locationNote}: ${s.description}`,
                  })),
                  cameraMatches: selectedCase.cameraMatches.map((m) => ({
                    lat: m.lat,
                    lng: m.lng,
                    cameraId: m.cameraId,
                    label: `${m.similarityPct}% · ${m.matchedAttributes[language]}`,
                  })),
                }}
                heightClass="h-[300px]"
              />
            </div>

            {/* AI Camera Attribute Search (NO Facial Recognition) */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold text-[#0B4EA2]">
                    <Camera className="w-4 h-4" />
                    {copy.aiCameraTitle}
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">{copy.aiNoFaceNote}</p>
                </div>
                <div className="px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-300 text-xs font-semibold text-amber-950 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                  <span>{copy.aiDisclaimer}</span>
                </div>
              </div>

              {selectedCase.cameraMatches.length === 0 ? (
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-500">
                  {language === 'kk'
                    ? 'Өтініш расталғаннан кейін аймақтағы камералардан белгілер бойынша кадрлар іріктеледі.'
                    : language === 'ru'
                      ? 'После подтверждения заявки система подберёт кадры с камер в радиусе по приметам.'
                      : 'Attribute-matched camera frames in the search radius will appear once the report is approved.'}
                </div>
              ) : (
                <div className="grid md:grid-cols-3 gap-4">
                  {selectedCase.cameraMatches.map((match: MissingChildCameraMatch) => (
                    <div
                      key={match.id}
                      className={`border rounded-xl p-3.5 space-y-3 transition-colors ${
                        match.operatorDecision === 'confirmed'
                          ? 'bg-emerald-50/60 border-emerald-300'
                          : match.operatorDecision === 'dismissed'
                            ? 'bg-slate-50 border-slate-200 opacity-70'
                            : 'bg-white border-slate-200'
                      }`}
                    >
                      <AttributeFrameVisual
                        cameraId={match.cameraId}
                        similarityPct={match.similarityPct}
                        clothingColor={selectedCase.clothingColor}
                        heightCm={selectedCase.heightCm}
                      />

                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-mono font-bold text-slate-900">
                            {match.cameraId}
                          </span>
                          <span className="font-mono font-bold text-[#0B4EA2]">
                            {match.similarityPct}%
                          </span>
                        </div>
                        <div className="text-xs font-semibold text-slate-800 leading-snug">
                          {match.cameraName}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          {new Date(match.capturedAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}{' '}
                          · {match.distanceKm} км
                        </div>
                        <p className="text-xs text-slate-700 leading-snug pt-0.5">
                          {match.matchedAttributes[language]}
                        </p>
                      </div>

                      {match.operatorDecision === 'pending' ? (
                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <button
                            type="button"
                            disabled={busyAction !== null}
                            onClick={() =>
                              void callAdminAction(
                                `cam-confirm-${match.id}`,
                                `/api/missing-child/${selectedCase.id}/camera-match/${match.id}`,
                                { decision: 'confirmed' },
                                `${match.cameraId} — ${copy.matchConfirmed}`
                              )
                            }
                            className="py-2 px-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-60 transition-colors"
                          >
                            {copy.matchConfirmBtn}
                          </button>
                          <button
                            type="button"
                            disabled={busyAction !== null}
                            onClick={() =>
                              void callAdminAction(
                                `cam-dismiss-${match.id}`,
                                `/api/missing-child/${selectedCase.id}/camera-match/${match.id}`,
                                { decision: 'dismissed' },
                                `${match.cameraId} — ${copy.matchDismissed}`
                              )
                            }
                            className="py-2 px-2 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 disabled:opacity-60 transition-colors"
                          >
                            {copy.matchDismissBtn}
                          </button>
                        </div>
                      ) : (
                        <div
                          className={`text-xs font-semibold pt-1 ${
                            match.operatorDecision === 'confirmed'
                              ? 'text-emerald-800'
                              : 'text-slate-500'
                          }`}
                        >
                          {match.operatorDecision === 'confirmed'
                            ? copy.matchConfirmed
                            : copy.matchDismissed}
                          {match.reviewedBy ? ` · ${match.reviewedBy}` : ''}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Sightings & Audit Log */}
            <div className="grid md:grid-cols-2 gap-5">
              {/* Sightings */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                <div className="px-4 py-3 border-b border-slate-200 text-xs font-bold text-slate-900 flex items-center gap-2">
                  <Eye className="w-4 h-4 text-amber-600" />
                  {copy.sightingsTitle} ({selectedCase.sightings.length})
                </div>
                <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto">
                  {selectedCase.sightings.length === 0 ? (
                    <div className="p-4 text-xs text-slate-500">{copy.noSightings}</div>
                  ) : (
                    selectedCase.sightings.map((s) => (
                      <div key={s.id} className="p-3.5 space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-slate-900">{s.locationNote}</span>
                          <span className="text-[11px] font-mono text-slate-400">
                            {new Date(s.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 leading-snug">{s.description}</p>
                        <div className="text-[11px] text-slate-400">{s.reporterName}</div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Audit Log */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                <div className="px-4 py-3 border-b border-slate-200 text-xs font-bold text-slate-900 flex items-center gap-2">
                  <FileCheck2 className="w-4 h-4 text-[#0B4EA2]" />
                  {copy.auditLogTitle} ({selectedCase.auditLog.length})
                </div>
                <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto">
                  {selectedCase.auditLog.map((entry) => (
                    <div key={entry.id} className="p-3.5 space-y-0.5">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold text-slate-900">
                          {entry.actorName}{' '}
                          <span className="text-slate-400 font-normal">({entry.actorRole})</span>
                        </span>
                        <span className="font-mono text-slate-400">
                          {new Date(entry.timestamp).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <div className="text-xs text-slate-600 leading-snug">{entry.details}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
