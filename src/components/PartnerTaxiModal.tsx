import React, { useMemo, useState } from 'react';
import { ExternalLink, MapPin, Navigation, ShieldCheck, X } from 'lucide-react';
import {
  buildPartnerTaxiUrl,
  haversineKm,
  TAXI_PRESET_LOCATIONS,
} from '../data/kyzylordaData.ts';
import { computeTaxiDetourCheck, ROAD_REPAIRS } from '../data/cityRoutingAndRepairs.ts';
import type { Language } from '../types/city.ts';
import { UI_COPY } from '../i18n/translations.ts';

interface PartnerTaxiModalProps {
  open: boolean;
  onClose: () => void;
  language: Language;
  initialDestination?: { name: string; lat: number; lng: number } | null;
}

export const PartnerTaxiModal: React.FC<PartnerTaxiModalProps> = ({
  open,
  onClose,
  language,
  initialDestination,
}) => {
  const copy = UI_COPY[language];
  const [pickupId, setPickupId] = useState<string>('taxi-airport');
  const [destId, setDestId] = useState<string>('taxi-square');
  const [dispatched, setDispatched] = useState(false);

  const pickup = useMemo(
    () => TAXI_PRESET_LOCATIONS.find((l) => l.id === pickupId) || TAXI_PRESET_LOCATIONS[0],
    [pickupId]
  );

  const destination = useMemo(() => {
    if (initialDestination && destId === 'custom-map') {
      return initialDestination;
    }
    return TAXI_PRESET_LOCATIONS.find((l) => l.id === destId) || TAXI_PRESET_LOCATIONS[4];
  }, [destId, initialDestination]);

  React.useEffect(() => {
    if (initialDestination) {
      setDestId('custom-map');
      setDispatched(false);
    }
  }, [initialDestination]);

  if (!open) return null;

  const detourInfo = computeTaxiDetourCheck(pickup, destination, ROAD_REPAIRS);
  const distanceKm = Number(
    (
      Math.max(1.2, haversineKm(pickup.lat, pickup.lng, destination.lat, destination.lng)) +
      detourInfo.extraKm
    ).toFixed(1)
  );
  const estMinutes = Math.max(5, Math.round(distanceKm * 2.1 + 3 + detourInfo.extraMin));
  const estFareKzt = Math.round(500 + distanceKm * 125);
  const partnerUrl = buildPartnerTaxiUrl(pickup, destination, language);

  return (
    <div className="fixed inset-0 z-[900] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden">
        <div className="h-1 bg-gradient-to-r from-[#0077C8] via-[#0B4EA2] to-[#C8962E]" />
        <div className="px-6 py-4 bg-white border-b border-slate-200 text-slate-900 flex items-center justify-between gap-4">
          <div>
            <div className="text-xs text-[#0B4EA2] font-semibold">{copy.taxi.partnerLabel}</div>
            <h3 className="text-base font-semibold mt-0.5">{copy.taxi.title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close taxi partner dispatch"
            className="text-slate-400 hover:text-slate-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-sm text-slate-600 leading-relaxed">{copy.taxi.subtitle}</p>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              {copy.taxi.pickupLabel}
            </label>
            <select
              value={pickupId}
              onChange={(e) => {
                setPickupId(e.target.value);
                setDispatched(false);
              }}
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-cyan-600"
            >
              {TAXI_PRESET_LOCATIONS.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name[language]} ({loc.address})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              {copy.taxi.destLabel}
            </label>
            <select
              value={destId}
              onChange={(e) => {
                setDestId(e.target.value);
                setDispatched(false);
              }}
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-cyan-600"
            >
              {initialDestination && (
                <option value="custom-map">
                  {initialDestination.name} (Map Selection)
                </option>
              )}
              {TAXI_PRESET_LOCATIONS.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name[language]} ({loc.address})
                </option>
              ))}
            </select>
          </div>

          {/* Route Summary */}
          <div className="grid grid-cols-3 gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
            <div>
              <div className="text-xs text-slate-500">Distance</div>
              <div className="text-sm font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                {distanceKm} km
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Est. Time</div>
              <div className="text-sm font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                {estMinutes} min
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">{copy.taxi.estimatedFare}</div>
              <div className="text-sm font-semibold font-mono tabular-nums text-cyan-700 mt-0.5">
                {estFareKzt.toLocaleString()} ₸
              </div>
            </div>
          </div>

          {detourInfo.detouredStreets.length > 0 && (
            <div className="px-3 py-2 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 font-medium">
              Жабық көшені айналып өту: {detourInfo.detouredStreets[0]}
            </div>
          )}

          {/* Qajet Taxi Official App Link */}
          <div className="p-3 bg-slate-50 border border-slate-200 text-slate-700 rounded-lg text-xs">
            <div className="flex items-center gap-1.5 text-[#0B4EA2] font-semibold mb-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              Qajet Taxi
            </div>
            <div className="font-mono text-[11px] text-slate-500 break-all line-clamp-2">
              {partnerUrl}
            </div>
          </div>

          {dispatched && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900 flex items-start gap-2">
              <MapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                Qajet Taxi қосымшасына сілтеме жаңа қойындыда ашылды.
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              Cancel
            </button>
            <a
              href={partnerUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setDispatched(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#0B4EA2] rounded-lg hover:bg-[#093D82] transition-colors whitespace-nowrap"
            >
              <Navigation className="w-3.5 h-3.5" />
              {copy.taxi.launchBtn}
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
