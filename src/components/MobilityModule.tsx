import React, { useMemo, useState } from 'react';
import { ArrowRight, Bus, CarTaxiFront, Clock, Construction, MapPin, ShieldCheck } from 'lucide-react';
import { RoadRepairWidget } from './RoadRepairWidget.tsx';
import {
  BUS_STOPS,
  haversineKm,
  TAXI_PRESET_LOCATIONS,
  TRANSIT_ROUTES,
} from '../data/kyzylordaData.ts';
import { getQajetTaxiUrl } from '../data/qajetTaxi.ts';
import { computeTransitDetour, ROAD_REPAIRS } from '../data/cityRoutingAndRepairs.ts';
import { UI_COPY } from '../i18n/translations.ts';
import type { CameraIncident, ComplaintRecord, EmergencyAlert, Language } from '../types/city.ts';

interface MobilityModuleProps {
  language: Language;
  complaints?: ComplaintRecord[];
  cameraIncidents?: CameraIncident[];
  emergencyAlerts?: EmergencyAlert[];
  onOrderTaxi: (destination?: { name: string; lat: number; lng: number }) => void;
}

export const MobilityModule: React.FC<MobilityModuleProps> = ({
  language,
  complaints = [],
  cameraIncidents = [],
  emergencyAlerts = [],
  onOrderTaxi,
}) => {
  const copy = UI_COPY[language];
  const [fromStopId, setFromStopId] = useState<string>('stop-airport');
  const [toStopId, setToStopId] = useState<string>('stop-leftbank');
  const [selectedRouteNum, setSelectedRouteNum] = useState<string>('11');

  const routePlan = useMemo(() => {
    const fromStop = BUS_STOPS.find((s) => s.id === fromStopId) || BUS_STOPS[0];
    const toStop = BUS_STOPS.find((s) => s.id === toStopId) || BUS_STOPS[2];
    const distKm = Math.max(0.8, haversineKm(fromStop.lat, fromStop.lng, toStop.lat, toStop.lng));

    const directRoutes = TRANSIT_ROUTES.filter(
      (r) => r.stopIds.includes(fromStop.id) && r.stopIds.includes(toStop.id)
    );

    if (fromStop.id === toStop.id) {
      return {
        fromStop,
        toStop,
        distKm: 0,
        steps: ['Origin and destination stop are the same.'],
        fareKzt: 0,
        estMinutes: 0,
      };
    }

    if (directRoutes.length > 0) {
      const r = directRoutes[0];
      return {
        fromStop,
        toStop,
        distKm,
        steps: [
          `Board ${r.name[language]} at ${fromStop.name[language]} (every ${r.headwayMin} min).`,
          `Ride directly along ${r.direction[language]} and alight at ${toStop.name[language]}.`,
        ],
        fareKzt: r.fareKzt,
        estMinutes: Math.max(8, Math.round(distKm * 2.6 + r.headwayMin * 0.5)),
      };
    }

    // 1-transfer calculation via Central Square hub
    const firstLeg =
      TRANSIT_ROUTES.find((r) => r.stopIds.includes(fromStop.id)) || TRANSIT_ROUTES[0];
    const secondLeg =
      TRANSIT_ROUTES.find((r) => r.stopIds.includes(toStop.id)) || TRANSIT_ROUTES[2];

    return {
      fromStop,
      toStop,
      distKm,
      steps: [
        `Leg 1: Take ${firstLeg.name[language]} from ${fromStop.name[language]} to Central Square transfer hub.`,
        `Leg 2: Transfer to ${secondLeg.name[language]} to reach ${toStop.name[language]}.`,
      ],
      fareKzt: firstLeg.fareKzt + secondLeg.fareKzt,
      estMinutes: Math.max(16, Math.round(distKm * 3.1 + 8)),
    };
  }, [fromStopId, toStopId, language]);

  const activeRoute =
    TRANSIT_ROUTES.find((r) => r.number === selectedRouteNum) || TRANSIT_ROUTES[0];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="text-xs font-medium text-cyan-700">
            Smart Mobility · {copy.dataNotice.simulated}
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mt-1">
            Public Transport & Official Partner Taxi
          </h2>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Navigate Kyzylorda bus and minibus corridors, calculate stop-to-stop transit journeys,
            or dispatch an official partner taxi from Airport KZO, Railway Station, and hotels.
          </p>
        </div>

        <a
          href={getQajetTaxiUrl()}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full sm:w-auto min-h-12 inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-cyan-600 rounded-lg hover:bg-cyan-700 hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-150 whitespace-nowrap shrink-0"
        >
          <CarTaxiFront className="w-4 h-4" />
          {copy.taxi.ctaBtn}
        </a>
      </div>

      {/* Route Planner + Official Partner Taxi Card */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900">
              Bus & Minibus Route Calculator
            </h3>
            <span className="text-xs text-slate-500">5 Primary Corridors · 9 Key Stops</span>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Origin Stop / Hub
              </label>
              <select
                value={fromStopId}
                onChange={(e) => setFromStopId(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg"
              >
                {BUS_STOPS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name[language]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Destination Stop / Hub
              </label>
              <select
                value={toStopId}
                onChange={(e) => setToStopId(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg"
              >
                {BUS_STOPS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name[language]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
              <span className="font-semibold text-slate-900 flex items-center gap-1.5">
                <Bus className="w-4 h-4 text-cyan-600" />
                {routePlan.fromStop.name[language]}
                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                {routePlan.toStop.name[language]}
              </span>
              <span className="font-mono tabular-nums text-slate-700">
                {routePlan.distKm} km · ~{routePlan.estMinutes} min · {routePlan.fareKzt} ₸
              </span>
            </div>
            <div className="space-y-1.5 text-sm text-slate-700">
              {routePlan.steps.map((st, idx) => (
                <div key={idx}>{st}</div>
              ))}
            </div>
          </div>
        </div>

        {/* Official Partner Taxi Card */}
        <div className="lg:col-span-5 bg-white border border-slate-200 text-slate-900 rounded-xl p-6 flex flex-col justify-between space-y-5 shadow-sm">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0B4EA2]">
              <ShieldCheck className="w-4 h-4" />
              {copy.taxi.partnerLabel}
            </div>
            <h3 className="text-lg font-semibold text-slate-900 mt-1">{copy.taxi.title}</h3>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">{copy.taxi.subtitle}</p>
          </div>

          <div className="space-y-2">
            <div className="text-xs text-slate-500 font-medium">Quick Tourist & Resident Presets</div>
            <div className="grid grid-cols-2 gap-2">
              {TAXI_PRESET_LOCATIONS.slice(0, 4).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() =>
                    onOrderTaxi({
                      name: preset.name[language],
                      lat: preset.lat,
                      lng: preset.lng,
                    })
                  }
                  className="text-left p-2.5 bg-slate-50 border border-slate-200 rounded-lg hover:border-[#0B4EA2] hover:bg-white transition-colors"
                >
                  <div className="text-xs font-semibold text-slate-900 truncate">
                    {preset.name[language]}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">{preset.address}</div>
                </button>
              ))}
            </div>
          </div>

          <a
            href={getQajetTaxiUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-12 inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-[#0B4EA2] rounded-lg hover:bg-[#093D82] hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-150"
          >
            <CarTaxiFront className="w-4 h-4" />
            {copy.taxi.ctaBtn}
          </a>
        </div>
      </div>

      {/* Transit Lines Directory & Simulated Live Vehicles */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 text-sm font-semibold text-slate-900">
            Active Bus & Minibus Lines
          </div>
          <div className="divide-y divide-slate-100">
            {TRANSIT_ROUTES.map((r) => {
              const active = r.number === selectedRouteNum;
              const { detouredBy } = computeTransitDetour(r, ROAD_REPAIRS);
              return (
                <button
                  key={r.number}
                  type="button"
                  onClick={() => setSelectedRouteNum(r.number)}
                  className={`w-full text-left px-5 py-3.5 flex items-center justify-between gap-3 transition-colors ${
                    active ? 'bg-cyan-50' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">{r.name[language]}</span>
                      {detouredBy.length > 0 && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-semibold bg-amber-100 text-amber-800 rounded">
                          <Construction className="w-2.5 h-2.5" />
                          Айналым
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">{r.direction[language]}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-mono tabular-nums font-semibold text-cyan-800">
                      {r.headwayMin} min
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                      {r.fareKzt} ₸
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                {activeRoute.name[language]}
              </h3>
              <p className="text-xs text-slate-500">{activeRoute.direction[language]}</p>
            </div>
            <div className="text-xs text-slate-500 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-cyan-600" />
              Every {activeRoute.headwayMin} min · {copy.dataNotice.simulated}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            {activeRoute.simulatedVehicles.map((v) => (
              <div
                key={v.id}
                className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between"
              >
                <div>
                  <div className="text-xs font-mono font-semibold text-slate-900">{v.id}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Occupancy: {v.occupancy} · Simulated GPS
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-mono tabular-nums font-semibold text-cyan-700">
                    {v.speedKmh} km/h
                  </div>
                  <div className="text-[11px] font-mono tabular-nums text-slate-400">
                    {v.lat.toFixed(3)}, {v.lng.toFixed(3)}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div>
            <div className="text-xs font-medium text-slate-700 mb-2">Route Stops Sequence</div>
            <div className="flex flex-wrap gap-2">
              {activeRoute.stopIds.map((id, idx) => {
                const stop = BUS_STOPS.find((s) => s.id === id);
                if (!stop) return null;
                return (
                  <div
                    key={id}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 rounded-lg text-xs text-slate-800"
                  >
                    <MapPin className="w-3 h-3 text-cyan-600" />
                    <span className="font-mono text-slate-400">{idx + 1}.</span>
                    <span>{stop.name[language]}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Road Repair Map & Active Detours */}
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
