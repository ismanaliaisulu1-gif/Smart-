import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  FileText,
  Layers,
  MapPin,
  Search,
  Send,
  Sparkles,
} from 'lucide-react';
import { CityMap } from './CityMap.tsx';
import { Voice109Widget } from './Voice109Widget.tsx';
import { DEPARTMENT_META, KYZYLORDA_CENTER } from '../data/kyzylordaData.ts';
import { UI_COPY } from '../i18n/translations.ts';
import type {
  AIClassificationResult,
  AuthUser,
  CameraIncident,
  ComplaintCategory,
  ComplaintPriority,
  ComplaintRecord,
  DepartmentId,
  EmergencyAlert,
  Language,
} from '../types/city.ts';

interface AI109ModuleProps {
  language: Language;
  user: AuthUser | null;
  token: string | null;
  complaints: ComplaintRecord[];
  cameraIncidents: CameraIncident[];
  emergencyAlerts: EmergencyAlert[];
  onComplaintsUpdated: (next: ComplaintRecord[]) => void;
  onRequireAuth: () => void;
  onOrderTaxiTo?: (place: { name: string; lat: number; lng: number }) => void;
}

const CATEGORIES: ComplaintCategory[] = [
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

export const AI109Module: React.FC<AI109ModuleProps> = ({
  language,
  user,
  token,
  complaints,
  cameraIncidents,
  emergencyAlerts,
  onComplaintsUpdated,
  onRequireAuth,
  onOrderTaxiTo,
}) => {
  const copy = UI_COPY[language];
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('Aiteke Bi St 48, Kyzylorda');
  const [district, setDistrict] = useState('Central District');
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({
    lat: KYZYLORDA_CENTER[0],
    lng: KYZYLORDA_CENTER[1],
  });
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(undefined);
  const [manualCategory, setManualCategory] = useState<ComplaintCategory>('Roads');
  const [manualPriority, setManualPriority] = useState<ComplaintPriority>('medium');
  const [manualDept, setManualDept] = useState<DepartmentId>('service_109');

  const [aiResult, setAiResult] = useState<AIClassificationResult | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedBanner, setSubmittedBanner] = useState<string | null>(null);

  const [filterCategory, setFilterCategory] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setErrorMsg('Photo must be smaller than 4 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyzeWithAI = async () => {
    if (description.trim().length < 6) {
      setErrorMsg('Please describe the civic issue in at least 6 characters first.');
      return;
    }
    setAnalyzing(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/ai/classify-complaint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description,
          address,
          lat: coords.lat,
          lng: coords.lng,
          language,
          photoDataUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'AI classification failed.');
      }
      const analysis = data.analysis as AIClassificationResult;
      setAiResult(analysis);
      setManualCategory(analysis.category);
      setManualPriority(analysis.priority);
      setManualDept(analysis.recommendedDepartment);
      if (analysis.district) setDistrict(analysis.district);
      if (analysis.normalizedLocation) setAddress(analysis.normalizedLocation);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'AI analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSubmitComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !token) {
      onRequireAuth();
      return;
    }
    if (description.trim().length < 5) {
      setErrorMsg('Please enter a description of the issue.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    setSubmittedBanner(null);

    try {
      const res = await fetch('/api/complaints', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: aiResult?.summary || description.trim().slice(0, 72),
          description,
          category: aiResult?.category || manualCategory,
          priority: aiResult?.priority || manualPriority,
          department: aiResult?.recommendedDepartment || manualDept,
          district,
          address,
          lat: coords.lat,
          lng: coords.lng,
          photoDataUrl,
          aiSummary: aiResult?.summary,
          aiStructuredReport: aiResult?.structuredReport,
          duplicateOfId: aiResult?.duplicateMatch.isDuplicate
            ? aiResult.duplicateMatch.matchedComplaintId
            : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit 109 complaint.');
      }
      onComplaintsUpdated(data.complaints);
      setSubmittedBanner(
        `Report ${data.complaint.trackingCode} registered and routed to ${DEPARTMENT_META[data.complaint.department as DepartmentId].name[language]}.`
      );
      setDescription('');
      setPhotoDataUrl(undefined);
      setAiResult(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Submission error.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVoiceSubmit = async (payload: {
    description: string;
    address: string;
    district: string;
    category: ComplaintCategory;
    priority: ComplaintPriority;
    department: DepartmentId;
  }): Promise<boolean> => {
    setDescription(payload.description);
    setAddress(payload.address);
    setDistrict(payload.district);
    setManualCategory(payload.category);
    setManualPriority(payload.priority);
    setManualDept(payload.department);

    if (!user || !token) {
      onRequireAuth();
      return false;
    }

    setSubmitting(true);
    setErrorMsg(null);
    setSubmittedBanner(null);
    try {
      const res = await fetch('/api/complaints', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: payload.description.slice(0, 72),
          description: payload.description,
          category: payload.category,
          priority: payload.priority,
          department: payload.department,
          district: payload.district,
          address: payload.address,
          lat: coords.lat,
          lng: coords.lng,
          aiSummary: payload.description.slice(0, 120),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Өтінішті жіберу сәтсіз болды.');
      }
      onComplaintsUpdated(data.complaints);
      setSubmittedBanner(
        `${data.complaint.trackingCode} · ${DEPARTMENT_META[data.complaint.department as DepartmentId].name[language]}`
      );
      setDescription('');
      return true;
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Өтініш жіберу қатесі.');
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const filteredComplaints = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return complaints.filter((c) => {
      if (filterCategory !== 'ALL' && c.category !== filterCategory) return false;
      if (!q) return true;
      return (
        c.trackingCode.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.address.toLowerCase().includes(q) ||
        c.district.toLowerCase().includes(q)
      );
    });
  }, [complaints, filterCategory, searchTerm]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="text-xs font-medium text-cyan-700">
            109 Municipal Dispatch · {copy.dataNotice.civicRecord}
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mt-1">{copy.ai109.title}</h2>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">{copy.ai109.subtitle}</p>
        </div>
        <div className="flex items-center gap-6 text-sm">
          <div>
            <div className="text-xs text-slate-500">Total Tracked</div>
            <div className="font-mono tabular-nums text-lg font-bold text-slate-900">
              {complaints.length}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Clustered Hotspots</div>
            <div className="font-mono tabular-nums text-lg font-bold text-cyan-700">
              {complaints.filter((c) => c.clusterCount > 1).length}
            </div>
          </div>
        </div>
      </div>

      {/* Submission + Interactive Location Picker */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-4">
          <Voice109Widget onSubmitVoiceComplaint={handleVoiceSubmit} />

          <form
            onSubmit={handleSubmitComplaint}
            className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
          >
          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
              {errorMsg}
            </div>
          )}
          {submittedBanner && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{submittedBanner}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              {copy.ai109.descLabel}
            </label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Example: Broken streetlights along Sol Zhagalau bridge approach and standing water near the curb..."
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-cyan-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {copy.ai109.addressLabel}
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-cyan-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Coordinates (Map Pin)
              </label>
              <div className="px-3 py-2 text-xs font-mono tabular-nums bg-slate-100 border border-slate-200 rounded-lg text-slate-700 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-cyan-600 shrink-0" />
                {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              {copy.ai109.photoLabel}
            </label>
            <label className="flex items-center justify-center gap-2 px-4 py-2.5 border border-dashed border-slate-300 rounded-lg text-xs font-medium text-slate-600 hover:border-cyan-600 hover:text-cyan-800 cursor-pointer transition-colors">
              <Camera className="w-4 h-4" />
              {photoDataUrl ? 'Photo Attached (Click to Replace)' : 'Upload Evidence Photo'}
              <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
            </label>
            {photoDataUrl && (
              <img
                src={photoDataUrl}
                alt="Uploaded complaint evidence"
                className="mt-2 h-28 w-full object-cover rounded-lg border border-slate-200"
              />
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
              <select
                value={manualCategory}
                onChange={(e) => setManualCategory(e.target.value as ComplaintCategory)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Priority</label>
              <select
                value={manualPriority}
                onChange={(e) => setManualPriority(e.target.value as ComplaintPriority)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
              >
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              type="button"
              disabled={analyzing}
              onClick={handleAnalyzeWithAI}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-cyan-900 bg-cyan-50 border border-cyan-200 rounded-lg hover:bg-cyan-100 disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {analyzing ? 'Analyzing...' : copy.ai109.analyzeBtn}
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" />
              {submitting ? 'Submitting...' : copy.ai109.submitBtn}
            </button>
          </div>

          {!user && (
            <p className="text-[11px] text-slate-500">
              AI classification works immediately; signing in is required to register an official 109 ticket.
            </p>
          )}

          {/* Structured AI Classification Output */}
          {aiResult && (
            <div className="p-4 bg-slate-900 text-slate-100 rounded-xl space-y-2.5 text-xs">
              <div className="flex items-center justify-between text-cyan-400 font-semibold">
                <span className="flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5" />
                  {copy.dataNotice.aiVerified}
                </span>
                <span className="font-mono tabular-nums">
                  Est. {aiResult.estimatedResolutionHours}h SLA
                </span>
              </div>
              <div className="text-sm font-semibold text-white">{aiResult.summary}</div>
              <div className="text-slate-300 flex flex-wrap gap-x-2 gap-y-1">
                <span>Category: {aiResult.category}</span>
                <span>·</span>
                <span>Priority: {aiResult.priority.toUpperCase()}</span>
                <span>·</span>
                <span>
                  Dept: {DEPARTMENT_META[aiResult.recommendedDepartment].shortName[language]}
                </span>
              </div>
              {aiResult.duplicateMatch.isDuplicate && (
                <div className="p-2.5 bg-amber-950/70 border border-amber-700/60 rounded-lg text-amber-200 flex items-start gap-2">
                  <Layers className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                  <div>
                    Duplicate Cluster Detected ({aiResult.duplicateMatch.matchedTrackingCode}):{' '}
                    {aiResult.duplicateMatch.reason}
                  </div>
                </div>
              )}
              <div className="pt-1 border-t border-slate-800 text-slate-300 leading-relaxed">
                {aiResult.structuredReport}
              </div>
            </div>
          )}
          </form>
        </div>

        {/* Right: Interactive Map Picker & Clustered Complaints View */}
        <div className="lg:col-span-7 space-y-4">
          <CityMap
            language={language}
            complaints={complaints}
            cameraIncidents={cameraIncidents}
            emergencyAlerts={emergencyAlerts}
            pickMode={true}
            pickedCoords={coords}
            onPickCoords={(c) => {
              setCoords({ lat: c.lat, lng: c.lng });
              setAddress(c.addressHint);
            }}
            onOrderTaxiTo={onOrderTaxiTo}
            initialLayers={{
              complaints: true,
              roads_traffic: true,
              transit: false,
              tourism: false,
              civic: false,
              emergency: false,
            }}
            heightClass="h-[340px]"
          />
        </div>
      </div>

      {/* Complaint Tracking Registry */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-semibold text-slate-900">{copy.ai109.trackTitle}</h3>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Track ID or street..."
                className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-cyan-600"
              />
            </div>
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg"
            >
              <option value="ALL">All Categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {filteredComplaints.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No 109 reports match the current filter.
            </div>
          ) : (
            filteredComplaints.map((c) => (
              <div
                key={c.id}
                className="px-6 py-4 flex flex-wrap items-start justify-between gap-4 hover:bg-slate-50 transition-colors"
              >
                <div className="space-y-1 max-w-2xl">
                  <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                    <span className="font-mono tabular-nums font-semibold text-slate-800">
                      {c.trackingCode}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{c.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{c.district}</span>
                    {c.clusterCount > 1 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-amber-700 font-medium">
                          Cluster ×{c.clusterCount}
                        </span>
                      </>
                    )}
                  </div>
                  <div className="text-sm font-semibold text-slate-900">{c.title}</div>
                  <p className="text-xs text-slate-600 leading-relaxed">{c.description}</p>
                  <div className="text-xs text-slate-500">
                    {c.address} · Assigned: {DEPARTMENT_META[c.department].name[language]}
                  </div>
                </div>

                <div className="text-right space-y-1 shrink-0">
                  <div
                    className={`text-xs font-semibold flex items-center justify-end gap-1 ${
                      c.priority === 'critical'
                        ? 'text-red-700'
                        : c.priority === 'high'
                          ? 'text-amber-700'
                          : 'text-slate-700'
                    }`}
                  >
                    {(c.priority === 'critical' || c.priority === 'high') && (
                      <AlertTriangle className="w-3.5 h-3.5" />
                    )}
                    Priority: {c.priority.toUpperCase()}
                  </div>
                  <div className="text-xs font-medium text-cyan-800">Status: {c.status}</div>
                  <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                    {new Date(c.createdAt).toLocaleDateString()}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
