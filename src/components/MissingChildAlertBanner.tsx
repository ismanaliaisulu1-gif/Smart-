import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Eye, MapPin, Phone, Send, X } from 'lucide-react';
import { UI_COPY } from '../i18n/translations.ts';
import type { AuthUser, Language, MissingChildCase } from '../types/city.ts';

interface MissingChildAlertBannerProps {
  language: Language;
  user: AuthUser | null;
  token: string | null;
  cases: MissingChildCase[];
  onRequireAuth: () => void;
  onSightingSubmitted: () => void;
}

export const MissingChildAlertBanner: React.FC<MissingChildAlertBannerProps> = ({
  language,
  user,
  token,
  cases,
  onRequireAuth,
  onSightingSubmitted,
}) => {
  const copy = UI_COPY[language].missingChild;
  const [sightingCase, setSightingCase] = useState<MissingChildCase | null>(null);
  const [locationNote, setLocationNote] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Only show active, approved, alert-dispatched cases where resident is in zone
  const activeAlerts = cases.filter(
    (c) => c.status === 'searching' && c.alertSent && c.inUserZone !== false
  );

  if (activeAlerts.length === 0) return null;

  const primary = activeAlerts[0];
  const ageLabel =
    language === 'kk'
      ? `${primary.age} жас`
      : language === 'ru'
        ? `${primary.age} лет`
        : `${primary.age} yrs`;
  const clothingText = `${primary.clothingColor} ${primary.clothingType}`.trim();

  const openSightingModal = (target: MissingChildCase) => {
    if (!user || !token) {
      onRequireAuth();
      return;
    }
    setSightingCase(target);
    setLocationNote('');
    setDescription('');
    setError(null);
    setSuccessMsg(null);
  };

  const handleSubmitSighting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sightingCase || !token) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/missing-child/${sightingCase.id}/sighting`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          locationNote: locationNote.trim(),
          description: description.trim(),
          lat: user?.homeLat ?? sightingCase.lat,
          lng: user?.homeLng ?? sightingCase.lng,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to send sighting.');
        return;
      }
      setSuccessMsg(copy.sightingSuccess);
      onSightingSubmitted();
      setTimeout(() => {
        setSightingCase(null);
        setSuccessMsg(null);
      }, 1800);
    } catch {
      setError('Network error while sending sighting.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div
        role="alert"
        className="bg-red-700 text-white border-b border-red-800"
      >
        <div className="max-w-[1440px] mx-auto px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-2.5 text-xs sm:text-sm leading-snug min-w-0 flex-1">
            <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5 sm:mt-0" />
            <p className="font-medium">
              <strong className="font-bold">{copy.bannerPrefix}:</strong>{' '}
              {ageLabel}, {clothingText}, {copy.bannerLastSeen}: {primary.lastSeenAddress} ({primary.lastSeenTime}).{' '}
              <span className="text-red-100">{copy.bannerCall}</span>
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden md:inline-flex items-center gap-1 text-[11px] font-mono text-red-100">
              <Phone className="w-3 h-3" />
              102 / 109 · {primary.searchRadiusKm.toFixed(1)} km
            </span>
            <button
              type="button"
              onClick={() => openSightingModal(primary)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-red-900 bg-white rounded-lg hover:bg-amber-50 active:scale-[0.98] transition-all whitespace-nowrap shadow-sm"
            >
              <Eye className="w-3.5 h-3.5" />
              {copy.iSawBtn}
            </button>
          </div>
        </div>
      </div>

      {/* Sighting Modal («Мен көрдім») */}
      {sightingCase && (
        <div className="fixed inset-0 z-[960] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden">
            <div className="h-1 bg-gradient-to-r from-red-600 via-[#0B4EA2] to-[#C8962E]" />
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-red-700">
                  {sightingCase.caseCode} · {copy.bannerPrefix}
                </div>
                <h3 className="text-base font-bold text-slate-900 mt-0.5">
                  {copy.sightingTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSightingCase(null)}
                aria-label="Close"
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitSighting} className="p-5 space-y-4">
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-900">
                {ageLabel} · {sightingCase.clothingColor} {sightingCase.clothingType} · {sightingCase.lastSeenAddress}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  <MapPin className="w-3.5 h-3.5 inline mr-1 text-[#0B4EA2]" />
                  {copy.sightingLocationLabel}
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={160}
                  value={locationNote}
                  onChange={(e) => setLocationNote(e.target.value)}
                  placeholder="Әйтеке би көшесі, №5 аялдама маңы"
                  className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B4EA2]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {copy.sightingDescLabel}
                </label>
                <textarea
                  rows={3}
                  required
                  minLength={4}
                  maxLength={400}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Қай бағытқа кетті, қасында кім болды, уақыты..."
                  className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B4EA2]"
                />
              </div>

              {error && (
                <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
                  {error}
                </div>
              )}

              {successMsg && (
                <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                  <span>{successMsg}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSightingCase(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-red-700 rounded-lg hover:bg-red-800 disabled:opacity-60 transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  {copy.sightingSubmit}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
