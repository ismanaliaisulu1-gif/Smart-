import React, { useEffect, useMemo, useState } from 'react';
import { Camera, Clock, Lightbulb, MapPin, Moon, Route, ShieldCheck } from 'lucide-react';
import { CityMap } from './CityMap.tsx';
import {
  computeSafeAndShortRoutes,
  ROAD_REPAIRS,
  type SafeRouteComparison,
} from '../data/cityRoutingAndRepairs.ts';
import type {
  CameraIncident,
  ComplaintRecord,
  EmergencyAlert,
  Language,
} from '../types/city.ts';

interface SafeRouteWidgetProps {
  language: Language;
  complaints: ComplaintRecord[];
  cameraIncidents: CameraIncident[];
  emergencyAlerts: EmergencyAlert[];
  onOrderTaxiTo?: (place: { name: string; lat: number; lng: number }) => void;
}

const PRESET_POINTS: Array<{ label: string; coords: [number, number] }> = [
  { label: 'Орталық', coords: [44.8477, 65.4918] },
  { label: 'Вокзал', coords: [44.8628, 65.5119] },
  { label: 'Сол жағалау', coords: [44.8273, 65.4699] },
  { label: 'Ақмешіт', coords: [44.8588, 65.5015] },
];

export const SafeRouteWidget: React.FC<SafeRouteWidgetProps> = ({
  language,
  complaints,
  cameraIncidents,
  emergencyAlerts,
  onOrderTaxiTo,
}) => {
  const realHour = new Date().getHours();
  const isNaturallyEvening = realHour >= 20 || realHour < 6;

  const [eveningSuggested, setEveningSuggested] = useState(isNaturallyEvening);
  const [pickABMode, setPickABMode] = useState<'A' | 'B' | null>(null);
  const [pointA, setPointA] = useState<[number, number]>([44.8628, 65.5119]);
  const [pointB, setPointB] = useState<[number, number]>([44.8273, 65.4699]);
  const [comparison, setComparison] = useState<SafeRouteComparison | null>(() =>
    isNaturallyEvening
      ? computeSafeAndShortRoutes([44.8628, 65.5119], [44.8273, 65.4699], complaints, ROAD_REPAIRS)
      : null
  );

  // Auto-suggest and compute safe route automatically when evening threshold (>= 20:00) is active
  useEffect(() => {
    if (eveningSuggested && !comparison) {
      setComparison(computeSafeAndShortRoutes(pointA, pointB, complaints, ROAD_REPAIRS));
    }
  }, [eveningSuggested, comparison, pointA, pointB, complaints]);

  const handleCalculateSafeRoute = () => {
    setPickABMode(null);
    setComparison(computeSafeAndShortRoutes(pointA, pointB, complaints, ROAD_REPAIRS));
  };

  const handleMapPickAB = (coords: [number, number]) => {
    if (pickABMode === 'A') {
      setPointA(coords);
      setPickABMode('B');
    } else if (pickABMode === 'B') {
      setPointB(coords);
      setPickABMode(null);
      setComparison(computeSafeAndShortRoutes(pointA, coords, complaints, ROAD_REPAIRS));
    }
  };

  const activeResult = useMemo(() => comparison, [comparison]);

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      {/* Header + 20:00 Auto-Suggestion */}
      <div className="px-4 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
          <h3 className="text-base font-bold text-slate-900">Қауіпсіз жол</h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setEveningSuggested((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md border transition-colors ${
              eveningSuggested
                ? 'bg-slate-900 text-cyan-300 border-slate-900'
                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <Moon className="w-3.5 h-3.5" />
            20:00+
          </button>

          <button
            type="button"
            onClick={handleCalculateSafeRoute}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              eveningSuggested
                ? 'bg-emerald-600 text-white hover:bg-emerald-700 ring-2 ring-emerald-200'
                : 'bg-slate-900 text-white hover:bg-slate-800'
            }`}
          >
            <Route className="w-3.5 h-3.5" />
            Қауіпсіз жол
          </button>
        </div>
      </div>

      {eveningSuggested && (
        <div className="px-4 py-2 bg-slate-900 text-cyan-300 text-xs font-semibold flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <Moon className="w-3.5 h-3.5 shrink-0" />
            20:00+ · Қауіпсіз жол ұсынылады
          </span>
          <span className="text-emerald-400 font-mono">Жарық + Камера</span>
        </div>
      )}

      <div className="p-4 space-y-4">
        {/* Point A & B Picker Controls */}
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-cyan-700">А нүктесі</div>
              <div className="text-xs font-mono tabular-nums text-slate-800 truncate">
                {pointA[0].toFixed(4)}, {pointA[1].toFixed(4)}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPickABMode(pickABMode === 'A' ? null : 'A')}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-md shrink-0 ${
                pickABMode === 'A'
                  ? 'bg-cyan-600 text-white'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              {pickABMode === 'A' ? 'Картаны басыңыз' : 'А таңдау'}
            </button>
          </div>

          <div className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-slate-700">Б нүктесі</div>
              <div className="text-xs font-mono tabular-nums text-slate-800 truncate">
                {pointB[0].toFixed(4)}, {pointB[1].toFixed(4)}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPickABMode(pickABMode === 'B' ? null : 'B')}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-md shrink-0 ${
                pickABMode === 'B'
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              {pickABMode === 'B' ? 'Картаны басыңыз' : 'Б таңдау'}
            </button>
          </div>
        </div>

        {/* 1-Tap Quick Locations */}
        <div className="flex flex-wrap items-center gap-1.5">
          {PRESET_POINTS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                if (pickABMode === 'A') {
                  setPointA(p.coords);
                  setPickABMode('B');
                } else {
                  setPointB(p.coords);
                  setComparison(
                    computeSafeAndShortRoutes(pointA, p.coords, complaints, ROAD_REPAIRS)
                  );
                }
              }}
              className="px-2.5 py-1 text-[11px] font-medium bg-slate-100 text-slate-700 rounded-md hover:bg-slate-200"
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Side-by-Side Comparison Cards: Shortest vs Safest */}
        {activeResult && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl border border-amber-200 bg-amber-50/60 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-900">Ең қысқа</span>
                <span className="w-5 h-1 bg-amber-600 rounded" />
              </div>
              <div className="flex items-baseline gap-3">
                <span className="text-lg font-bold font-mono tabular-nums text-slate-900">
                  {activeResult.shortest.distanceKm} км
                </span>
                <span className="text-xs font-mono tabular-nums text-slate-600 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {activeResult.shortest.durationMin} мин
                </span>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-slate-600">
                <span className="flex items-center gap-1">
                  <Lightbulb className="w-3 h-3 text-amber-600" />
                  {activeResult.shortest.litPct}%
                </span>
                <span className="flex items-center gap-1">
                  <Camera className="w-3 h-3 text-slate-600" />
                  {activeResult.shortest.cameraCount}
                </span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl border border-emerald-300 bg-emerald-50/70 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-900">Ең қауіпсіз</span>
                <span className="w-5 h-1 bg-emerald-600 rounded" />
              </div>
              <div className="flex items-baseline gap-3">
                <span className="text-lg font-bold font-mono tabular-nums text-slate-900">
                  {activeResult.safest.distanceKm} км
                </span>
                <span className="text-xs font-mono tabular-nums text-slate-600 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {activeResult.safest.durationMin} мин
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-emerald-900 font-medium">
                <span className="flex items-center gap-1">
                  <Lightbulb className="w-3 h-3 text-emerald-600" />
                  {activeResult.safest.litPct}%
                </span>
                <span className="flex items-center gap-1">
                  <Camera className="w-3 h-3 text-emerald-600" />
                  {activeResult.safest.cameraCount}
                </span>
                {activeResult.safest.bypassedCount > 0 && (
                  <span className="font-mono tabular-nums">
                    109 айналым: {activeResult.safest.bypassedCount}
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        <CityMap
          language={language}
          complaints={complaints}
          cameraIncidents={cameraIncidents}
          emergencyAlerts={emergencyAlerts}
          initialLayers={{
            complaints: true,
            cameras: true,
            roads_traffic: true,
            transit: false,
            tourism: false,
            civic: false,
            emergency: false,
          }}
          heightClass="h-[320px]"
          pickABMode={pickABMode}
          onPickAB={handleMapPickAB}
          safeRouteOverlay={{
            pointA,
            pointB,
            comparison: activeResult,
          }}
          onOrderTaxiTo={onOrderTaxiTo}
        />
      </div>
    </div>
  );
};
