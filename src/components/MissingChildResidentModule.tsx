import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Lock,
  MapPin,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import { CityMap } from './CityMap.tsx';
import { KYZYLORDA_CENTER } from '../data/kyzylordaData.ts';
import { UI_COPY } from '../i18n/translations.ts';
import type {
  AuthUser,
  CameraIncident,
  ComplaintRecord,
  EmergencyAlert,
  Language,
  MissingChildCase,
  MissingChildStatus,
} from '../types/city.ts';

interface MissingChildResidentModuleProps {
  language: Language;
  user: AuthUser;
  token: string;
  cases: MissingChildCase[];
  complaints: ComplaintRecord[];
  cameraIncidents: CameraIncident[];
  emergencyAlerts: EmergencyAlert[];
  onCasesUpdated: (next: MissingChildCase[]) => void;
}

const STATUS_STYLE: Record<MissingChildStatus, string> = {
  pending_review: 'text-amber-800 bg-amber-50 border-amber-200',
  searching: 'text-red-800 bg-red-50 border-red-200',
  found: 'text-emerald-800 bg-emerald-50 border-emerald-200',
  closed: 'text-slate-700 bg-slate-100 border-slate-200',
  rejected: 'text-slate-600 bg-slate-100 border-slate-200',
};

export const MissingChildResidentModule: React.FC<MissingChildResidentModuleProps> = ({
  language,
  user,
  token,
  cases,
  complaints,
  cameraIncidents,
  emergencyAlerts,
  onCasesUpdated,
}) => {
  const copy = UI_COPY[language].missingChild;
  const [formOpen, setFormOpen] = useState(false);

  const [childName, setChildName] = useState('');
  const [age, setAge] = useState('7');
  const [gender, setGender] = useState<'boy' | 'girl'>('boy');
  const [heightCm, setHeightCm] = useState('120');
  const [clothingColor, setClothingColor] = useState('');
  const [clothingType, setClothingType] = useState('');
  const [distinguishingMarks, setDistinguishingMarks] = useState('');
  const [lastSeenTime, setLastSeenTime] = useState('15:30');
  const [lastSeenAddress, setLastSeenAddress] = useState('');
  const [pickedCoords, setPickedCoords] = useState<{ lat: number; lng: number }>({
    lat: KYZYLORDA_CENTER[0],
    lng: KYZYLORDA_CENTER[1],
  });
  const [parentPhone, setParentPhone] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string>('');
  const [photoFileName, setPhotoFileName] = useState<string>('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  const myCases = cases.filter((c) => c.reporterUserId === user.id);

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

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setPhotoDataUrl('');
      setPhotoFileName('');
      return;
    }
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('PNG, JPEG, or WebP images only.');
      return;
    }
    if (file.size > 2.5 * 1024 * 1024) {
      setError('Image size must be under 2.5 MB.');
      return;
    }
    setError(null);
    setPhotoFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSubmittedNotice(null);

    try {
      const res = await fetch('/api/missing-child', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          childName: childName.trim(),
          age: Number(age),
          gender,
          heightCm: Number(heightCm),
          clothingColor: clothingColor.trim(),
          clothingType: clothingType.trim(),
          distinguishingMarks: distinguishingMarks.trim(),
          lastSeenTime: lastSeenTime.trim(),
          lastSeenAddress: lastSeenAddress.trim(),
          lat: pickedCoords.lat,
          lng: pickedCoords.lng,
          photoDataUrl: photoDataUrl || undefined,
          parentPhone: parentPhone.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not submit missing child report.');
        return;
      }

      if (Array.isArray(data.cases)) {
        onCasesUpdated(data.cases);
      }
      setSubmittedNotice(
        `${data.case?.caseCode || ''} — ${copy.statusPending}`
      );
      setChildName('');
      setClothingColor('');
      setClothingType('');
      setDistinguishingMarks('');
      setLastSeenAddress('');
      setParentPhone('');
      setPhotoDataUrl('');
      setPhotoFileName('');
      setFormOpen(false);
    } catch {
      setError('Network error while submitting report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="missing-child-resident"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm"
    >
      <div className="h-1 bg-gradient-to-r from-red-600 via-[#0B4EA2] to-[#C8962E]" />
      <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-red-700">
            <ShieldAlert className="w-4 h-4" />
            {copy.navLabel}
          </div>
          <h3 className="text-base font-bold text-slate-900 mt-0.5">{copy.sectionTitle}</h3>
          <p className="text-xs text-slate-600 mt-0.5">{copy.sectionSubtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => {
            setFormOpen((v) => !v);
            setError(null);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 min-h-11 text-xs font-semibold text-white bg-red-700 rounded-lg hover:bg-red-800 transition-colors whitespace-nowrap"
        >
          <AlertTriangle className="w-4 h-4" />
          {formOpen ? '×' : copy.reportBtn}
        </button>
      </div>

      {submittedNotice && (
        <div className="mx-5 mt-4 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span className="font-semibold">{submittedNotice}</span>
        </div>
      )}

      {/* Submission Form */}
      {formOpen && (
        <form onSubmit={handleSubmit} className="p-5 border-b border-slate-200 bg-slate-50/70 space-y-5">
          <div className="text-sm font-bold text-slate-900">{copy.formTitle}</div>

          <div className="grid lg:grid-cols-12 gap-6 items-start">
            {/* Left Fields */}
            <div className="lg:col-span-6 space-y-3.5">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {copy.childName} *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={childName}
                    onChange={(e) => setChildName(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B4EA2]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {copy.age} *
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      max={17}
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B4EA2]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {copy.heightCm} *
                    </label>
                    <input
                      type="number"
                      required
                      min={45}
                      max={200}
                      value={heightCm}
                      onChange={(e) => setHeightCm(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B4EA2]"
                    />
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {copy.gender} *
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setGender('boy')}
                      className={`py-2 text-xs font-semibold rounded-lg border transition-colors ${
                        gender === 'boy'
                          ? 'bg-[#0B4EA2] text-white border-[#0B4EA2]'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {copy.boy}
                    </button>
                    <button
                      type="button"
                      onClick={() => setGender('girl')}
                      className={`py-2 text-xs font-semibold rounded-lg border transition-colors ${
                        gender === 'girl'
                          ? 'bg-[#0B4EA2] text-white border-[#0B4EA2]'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {copy.girl}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {copy.lastSeenTime} *
                  </label>
                  <input
                    type="text"
                    required
                    value={lastSeenTime}
                    onChange={(e) => setLastSeenTime(e.target.value)}
                    placeholder="15:30"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B4EA2]"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {copy.clothingColor} *
                  </label>
                  <input
                    type="text"
                    required
                    value={clothingColor}
                    onChange={(e) => setClothingColor(e.target.value)}
                    placeholder="Қызыл / Көк"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B4EA2]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {copy.clothingType} *
                  </label>
                  <input
                    type="text"
                    required
                    value={clothingType}
                    onChange={(e) => setClothingType(e.target.value)}
                    placeholder="Куртка, джинсы шалбар"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B4EA2]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {copy.distinguishingMarks}
                </label>
                <input
                  type="text"
                  maxLength={240}
                  value={distinguishingMarks}
                  onChange={(e) => setDistinguishingMarks(e.target.value)}
                  placeholder="Қара рюкзак, ақ кроссовка..."
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B4EA2]"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {copy.parentPhone} *
                  </label>
                  <input
                    type="tel"
                    required
                    minLength={7}
                    maxLength={30}
                    value={parentPhone}
                    onChange={(e) => setParentPhone(e.target.value)}
                    placeholder="+7 (701) 000-00-00"
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B4EA2]"
                  />
                  <div className="mt-1 flex items-center gap-1 text-[11px] text-slate-500">
                    <Lock className="w-3 h-3 shrink-0" />
                    <span>{copy.phonePrivacyHint}</span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {copy.photoLabel}
                  </label>
                  <label className="flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-[#0B4EA2] bg-white border border-dashed border-slate-300 rounded-lg cursor-pointer hover:border-[#0B4EA2]">
                    <Upload className="w-3.5 h-3.5" />
                    <span className="truncate">{photoFileName || copy.photoLabel}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handlePhotoChange}
                      className="hidden"
                    />
                  </label>
                  <div className="mt-1 text-[11px] text-slate-500">{copy.photoPrivacyHint}</div>
                </div>
              </div>
            </div>

            {/* Right: Map Picker for Last Seen Location */}
            <div className="lg:col-span-6 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  <MapPin className="w-3.5 h-3.5 inline mr-1 text-red-600" />
                  {copy.lastSeenPlace} *
                </label>
                <input
                  type="text"
                  required
                  value={lastSeenAddress}
                  onChange={(e) => setLastSeenAddress(e.target.value)}
                  placeholder="Әйтеке би көшесі, Орталық саябақ"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B4EA2]"
                />
                <div className="mt-1 text-[11px] text-slate-500 font-mono">
                  {copy.pickPointHint} · {pickedCoords.lat.toFixed(4)}, {pickedCoords.lng.toFixed(4)}
                </div>
              </div>

              <CityMap
                language={language}
                complaints={complaints}
                cameraIncidents={cameraIncidents}
                emergencyAlerts={emergencyAlerts}
                pickMode={true}
                pickedCoords={pickedCoords}
                onPickCoords={(c) => {
                  setPickedCoords({ lat: c.lat, lng: c.lng });
                  if (!lastSeenAddress.trim()) {
                    setLastSeenAddress(c.addressHint);
                  }
                }}
                initialLayers={{
                  transit: false,
                  civic: true,
                  tourism: false,
                  complaints: false,
                  roads_traffic: false,
                  utilities: false,
                  emergency: false,
                  cameras: false,
                }}
                heightClass="h-[260px]"
              />
            </div>
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto min-h-11 px-6 py-2.5 text-xs font-semibold text-white bg-[#0B4EA2] rounded-lg hover:bg-[#093D82] disabled:opacity-60 transition-colors"
            >
              {submitting ? copy.submitting : copy.submitBtn}
            </button>
          </div>
        </form>
      )}

      {/* Resident's Own Tracked Cases */}
      <div className="p-5 space-y-3">
        <div className="text-xs font-semibold text-slate-700">{copy.myCasesTitle}</div>
        {myCases.length === 0 ? (
          <div className="text-xs text-slate-500">{copy.noMyCases}</div>
        ) : (
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
            {myCases.map((c) => (
              <div key={c.id} className="px-4 py-3.5 bg-white flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-bold text-slate-900">{c.caseCode}</span>
                    <span className="text-slate-400">·</span>
                    <span className="font-semibold text-slate-900">
                      {c.childName} ({c.age})
                    </span>
                    <span className="text-slate-400">·</span>
                    <span className="text-slate-600">
                      {c.clothingColor} {c.clothingType}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {c.lastSeenAddress}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {c.lastSeenTime}
                    </span>
                    {c.alertSent && (
                      <span className="text-[#0B4EA2] font-medium">
                        · {c.searchRadiusKm.toFixed(1)} km · {copy.smsDemoSent}: {c.reachedResidentsCount}
                      </span>
                    )}
                    {c.privacyWiped && (
                      <span className="text-emerald-700 font-medium">· {copy.privacyWipedBadge}</span>
                    )}
                  </div>
                </div>

                <span
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md border ${STATUS_STYLE[c.status]}`}
                >
                  {getStatusLabel(c.status)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
