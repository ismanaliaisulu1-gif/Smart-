import React, { useEffect, useState } from 'react';
import { Bus, Calendar, Construction, Star, Wrench } from 'lucide-react';
import { CityMap } from './CityMap.tsx';
import { ROAD_REPAIRS } from '../data/cityRoutingAndRepairs.ts';
import type {
  CameraIncident,
  ComplaintRecord,
  EmergencyAlert,
  Language,
} from '../types/city.ts';

interface RoadRepairWidgetProps {
  language: Language;
  complaints: ComplaintRecord[];
  cameraIncidents: CameraIncident[];
  emergencyAlerts: EmergencyAlert[];
  showMap?: boolean;
  onOrderTaxiTo?: (place: { name: string; lat: number; lng: number }) => void;
}

const RATINGS_STORAGE_KEY = 'syrcity_repair_ratings';

export const RoadRepairWidget: React.FC<RoadRepairWidgetProps> = ({
  language,
  complaints,
  cameraIncidents,
  emergencyAlerts,
  showMap = true,
  onOrderTaxiTo,
}) => {
  const [userRatings, setUserRatings] = useState<Record<string, number>>(() => {
    try {
      const raw = localStorage.getItem(RATINGS_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Record<string, number>) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(RATINGS_STORAGE_KEY, JSON.stringify(userRatings));
    } catch {
      // ignore storage quota errors
    }
  }, [userRatings]);

  const handleRate = (repairId: string, stars: number) => {
    setUserRatings((prev) => ({ ...prev, [repairId]: stars }));
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-4 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Construction className="w-5 h-5 text-red-600 shrink-0" />
          <h3 className="text-base font-bold text-slate-900">Жол жөндеу картасы</h3>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-medium">
          <span className="inline-flex items-center gap-1.5 text-red-700">
            <span className="w-4 h-0.5 border-t-2 border-dashed border-red-600" />
            Жабық
          </span>
          <span className="inline-flex items-center gap-1.5 text-amber-700">
            <span className="w-4 h-1 bg-yellow-500 rounded" />
            Ішінара
          </span>
          <span className="inline-flex items-center gap-1.5 text-cyan-700">
            <Bus className="w-3.5 h-3.5" />
            Айналып өту
          </span>
        </div>
      </div>

      <div className="p-4 space-y-4">
        {showMap && (
          <CityMap
            language={language}
            complaints={complaints}
            cameraIncidents={cameraIncidents}
            emergencyAlerts={emergencyAlerts}
            initialLayers={{
              roads_traffic: true,
              transit: true,
              complaints: false,
              tourism: false,
              civic: false,
              emergency: false,
              cameras: false,
            }}
            heightClass="h-[320px]"
            roadRepairs={ROAD_REPAIRS}
            onOrderTaxiTo={onOrderTaxiTo}
          />
        )}

        <div className="grid md:grid-cols-2 gap-3">
          {ROAD_REPAIRS.map((rep) => {
            const myRating = userRatings[rep.id] || 0;
            const totalVotes = rep.baseVotes + (myRating ? 1 : 0);
            const avgScore = (
              (rep.baseRating * rep.baseVotes + myRating) /
              Math.max(1, totalVotes)
            ).toFixed(1);

            return (
              <div
                key={rep.id}
                className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 truncate">{rep.street}</div>
                    <div className="text-xs text-slate-600 mt-0.5">{rep.reason}</div>
                  </div>
                  <span
                    className={`px-2 py-0.5 text-[11px] font-semibold rounded shrink-0 ${
                      rep.status === 'closed'
                        ? 'bg-red-100 text-red-700'
                        : 'bg-yellow-100 text-amber-800'
                    }`}
                  >
                    {rep.status === 'closed' ? 'Жабық' : 'Ішінара'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-slate-600">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Wrench className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{rep.contractor}</span>
                  </div>
                  <div className="flex items-center justify-end gap-1 font-mono tabular-nums text-[11px]">
                    <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    {rep.startDate} – {rep.endDate}
                  </div>
                </div>

                {/* Progress % */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">Орындалуы</span>
                    <span className="font-mono tabular-nums font-bold text-slate-900">
                      {rep.progressPct}%
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${rep.progressPct}%` }}
                      className={`h-full rounded-full ${
                        rep.status === 'closed' ? 'bg-red-600' : 'bg-amber-500'
                      }`}
                    />
                  </div>
                </div>

                {/* Star Rating + Detour Routes */}
                <div className="pt-1 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => handleRate(rep.id, star)}
                        aria-label={`${star} жұлдыз`}
                        className="p-0.5 transition-transform hover:scale-110"
                      >
                        <Star
                          className={`w-4 h-4 ${
                            star <= myRating
                              ? 'fill-amber-400 text-amber-500'
                              : 'text-slate-300 hover:text-amber-400'
                          }`}
                        />
                      </button>
                    ))}
                    <span className="ml-1 text-xs font-mono tabular-nums font-semibold text-slate-700">
                      {avgScore} ({totalVotes})
                    </span>
                  </div>

                  <span className="text-[11px] font-mono text-cyan-700 font-semibold">
                    №{rep.affectedRoutes.join(', №')} айналым
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
