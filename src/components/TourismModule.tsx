import React, { useMemo, useState } from 'react';
import { Compass, MapPin, Navigation, Sparkles, Utensils } from 'lucide-react';
import { CityMap } from './CityMap.tsx';
import { SafeRouteWidget } from './SafeRouteWidget.tsx';
import { haversineKm, MAP_PLACES, TAXI_PRESET_LOCATIONS } from '../data/kyzylordaData.ts';
import { UI_COPY } from '../i18n/translations.ts';
import type { CameraIncident, ComplaintRecord, EmergencyAlert, Language } from '../types/city.ts';

interface TourismModuleProps {
  language: Language;
  complaints: ComplaintRecord[];
  cameraIncidents: CameraIncident[];
  emergencyAlerts: EmergencyAlert[];
  onOrderTaxi: (destination?: { name: string; lat: number; lng: number }) => void;
}

type InterestFilter = 'all' | 'heritage' | 'space' | 'nature' | 'hospitality';

export const TourismModule: React.FC<TourismModuleProps> = ({
  language,
  complaints,
  cameraIncidents,
  emergencyAlerts,
  onOrderTaxi,
}) => {
  const copy = UI_COPY[language];
  const [interest, setInterest] = useState<InterestFilter>('all');
  const [originId, setOriginId] = useState<string>('taxi-nomad');
  const [targetPlaceId, setTargetPlaceId] = useState<string>('place-korkyt-ata');
  const [aiPlanText, setAiPlanText] = useState<string | null>(null);
  const [planningAi, setPlanningAi] = useState(false);

  const touristPlaces = useMemo(
    () =>
      MAP_PLACES.filter((p) =>
        ['attraction', 'hotel', 'restaurant', 'transport_hub'].includes(p.category)
      ),
    []
  );

  const filteredPlaces = useMemo(() => {
    if (interest === 'all') return touristPlaces;
    if (interest === 'hospitality') {
      return touristPlaces.filter((p) => p.category === 'hotel' || p.category === 'restaurant');
    }
    if (interest === 'space') {
      return touristPlaces.filter((p) => p.tags?.includes('space') || p.id === 'place-airport');
    }
    if (interest === 'heritage') {
      return touristPlaces.filter((p) => p.tags?.includes('heritage') || p.tags?.includes('museum'));
    }
    return touristPlaces.filter((p) => p.tags?.includes('nature') || p.tags?.includes('city_life'));
  }, [touristPlaces, interest]);

  const origin =
    TAXI_PRESET_LOCATIONS.find((l) => l.id === originId) || TAXI_PRESET_LOCATIONS[2];
  const targetPlace =
    touristPlaces.find((p) => p.id === targetPlaceId) || touristPlaces[0];

  const isRegionalExcursion =
    targetPlace.id === 'place-korkyt-ata' || targetPlace.id === 'place-baikonur';
  const distanceKm = isRegionalExcursion
    ? targetPlace.distanceFromCenterKm || 185
    : Math.max(0.9, haversineKm(origin.lat, origin.lng, targetPlace.lat, targetPlace.lng));
  const estTravelMin = isRegionalExcursion
    ? targetPlace.travelMinutesByTaxi || 135
    : Math.max(4, Math.round(distanceKm * 2.2 + 3));

  const generateAiItinerary = async () => {
    setPlanningAi(true);
    try {
      const prompt =
        language === 'kk'
          ? `Қызылорда қонағына "${interest}" қызығушылығы бойынша 1 күндік туристік бағыт құрастыр. Қонақүй: ${origin.name[language]}.`
          : language === 'ru'
            ? `Составь персональный маршрут по Кызылорде и области по интересу "${interest}", начиная от "${origin.name[language]}". Включи транспорт и время.`
            : `Create a personalized Kyzylorda region sightseeing itinerary for interest "${interest}" departing from "${origin.name[language]}", including Baikonur/Korkyt Ata options and taxi/bus transfers.`;

      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: prompt,
          history: [],
          language,
          role: 'tourist',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'AI route generation failed.');
      setAiPlanText(data.reply);
    } catch (err) {
      setAiPlanText(err instanceof Error ? err.message : 'Unable to generate itinerary.');
    } finally {
      setPlanningAi(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="text-xs font-medium text-cyan-700">
            Kazakh · Russian · English Tourism Hub
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mt-1">{copy.tourism.title}</h2>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">{copy.tourism.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() =>
            onOrderTaxi({
              name: targetPlace.name[language],
              lat: targetPlace.lat,
              lng: targetPlace.lng,
            })
          }
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-cyan-600 rounded-lg hover:bg-cyan-700 transition-colors whitespace-nowrap shrink-0"
        >
          <Navigation className="w-4 h-4" />
          {copy.actions.orderTaxi}
        </button>
      </div>

      {/* Featured Regional Destinations (Generated Photography) */}
      <div className="grid md:grid-cols-3 gap-6">
        {[
          {
            placeId: 'place-korkyt-ata',
            img: '/src/assets/images/korkyt_ata_memorial_1796385171475.jpg',
            title:
              MAP_PLACES.find((p) => p.id === 'place-korkyt-ata')?.name[language] ||
              'Korkyt Ata Memorial Complex',
            kicker: '185 km NW · Steppe Monument',
            desc:
              MAP_PLACES.find((p) => p.id === 'place-korkyt-ata')?.description[language] || '',
          },
          {
            placeId: 'place-baikonur',
            img: '/src/assets/images/baikonur_launch_pad_1796385172422.jpg',
            title:
              MAP_PLACES.find((p) => p.id === 'place-baikonur')?.name[language] ||
              'Baikonur Cosmodrome',
            kicker: '250 km NW · Space Heritage',
            desc:
              MAP_PLACES.find((p) => p.id === 'place-baikonur')?.description[language] || '',
          },
          {
            placeId: 'place-syrdarya-embankment',
            img: '/src/assets/images/syrdarya_riverfront_1796385171926.jpg',
            title:
              MAP_PLACES.find((p) => p.id === 'place-syrdarya-embankment')?.name[language] ||
              'Syr Darya Embankment',
            kicker: '1.4 km · Urban Waterfront',
            desc:
              MAP_PLACES.find((p) => p.id === 'place-syrdarya-embankment')?.description[
                language
              ] || '',
          },
        ].map((card) => (
          <div
            key={card.placeId}
            className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
          >
            <img
              src={card.img}
              alt={card.title}
              referrerPolicy="no-referrer"
              className="w-full h-48 object-cover"
            />
            <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
              <div>
                <div className="text-xs text-cyan-700 font-medium">{card.kicker}</div>
                <h3 className="text-base font-semibold text-slate-900 mt-1">{card.title}</h3>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{card.desc}</p>
              </div>
              <button
                type="button"
                onClick={() => setTargetPlaceId(card.placeId)}
                className="text-left text-xs font-semibold text-cyan-700 hover:text-cyan-900"
              >
                Calculate Route & Taxi Transfer →
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Hotel-to-Attraction Route Estimator & AI Sightseeing Builder */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h3 className="text-base font-semibold text-slate-900">
            {copy.tourism.routeBuilderTitle}
          </h3>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {copy.tourism.fromLabel}
              </label>
              <select
                value={originId}
                onChange={(e) => setOriginId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
              >
                {TAXI_PRESET_LOCATIONS.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name[language]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {copy.tourism.toLabel}
              </label>
              <select
                value={targetPlaceId}
                onChange={(e) => setTargetPlaceId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
              >
                {touristPlaces.map((pl) => (
                  <option key={pl.id} value={pl.id}>
                    {pl.name[language]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs text-slate-500">Estimated Distance & Transfer</div>
              <div className="text-lg font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                {distanceKm} km · {estTravelMin} min
              </div>
              <div className="text-xs text-slate-600 mt-0.5">
                {isRegionalExcursion
                  ? 'Intercity highway corridor · Recommended partner transfer or guided shuttle'
                  : 'Urban corridor · Accessible via Partner Taxi or Bus #1 / #11 / #18'}
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                onOrderTaxi({
                  name: targetPlace.name[language],
                  lat: targetPlace.lat,
                  lng: targetPlace.lng,
                })
              }
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap"
            >
              <Navigation className="w-3.5 h-3.5" />
              {copy.actions.orderTaxi}
            </button>
          </div>
        </div>

        {/* Personalized AI Sightseeing Generator */}
        <div className="lg:col-span-6 bg-white border border-slate-200 text-slate-900 rounded-xl p-6 space-y-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs text-[#0B4EA2] font-semibold">{copy.tourism.interestsTitle}</div>
              <h3 className="text-base font-semibold text-slate-900 mt-0.5">AI Sightseeing Route Planner</h3>
            </div>
            <button
              type="button"
              disabled={planningAi}
              onClick={generateAiItinerary}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0B4EA2] rounded-lg hover:bg-[#093D82] disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {planningAi ? 'Generating...' : 'Build Personalized Route'}
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: 'All Highlights' },
                { id: 'heritage', label: 'History & Korkyt Ata' },
                { id: 'space', label: 'Baikonur Space' },
                { id: 'nature', label: 'Syr Darya & Parks' },
                { id: 'hospitality', label: 'Hotels & Cuisine' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setInterest(item.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                  interest === item.id
                    ? 'bg-[#0B4EA2] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {aiPlanText ? (
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 leading-relaxed whitespace-pre-wrap max-h-48 overflow-y-auto">
              {aiPlanText}
            </div>
          ) : (
            <p className="text-xs text-slate-600 leading-relaxed">
              Select an interest and click &ldquo;Build Personalized Route&rdquo; for a Gemini-powered
              itinerary tailored to your hotel, transit options, and preferred language.
            </p>
          )}
        </div>
      </div>

      {/* Places Directory + Interactive Tourist Map */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 text-sm font-semibold text-slate-900">
            Attractions, Hotels & Dining ({filteredPlaces.length})
          </div>
          <div className="divide-y divide-slate-100 max-h-[500px] overflow-y-auto">
            {filteredPlaces.map((p) => (
              <div
                key={p.id}
                className="px-5 py-3.5 flex items-start justify-between gap-3 hover:bg-slate-50"
              >
                <div className="space-y-1">
                  <div className="text-xs text-slate-500 flex items-center gap-1.5">
                    {p.category === 'restaurant' ? (
                      <Utensils className="w-3.5 h-3.5 text-cyan-600" />
                    ) : p.category === 'attraction' ? (
                      <Compass className="w-3.5 h-3.5 text-cyan-600" />
                    ) : (
                      <MapPin className="w-3.5 h-3.5 text-cyan-600" />
                    )}
                    <span>{p.category.replace('_', ' ')}</span>
                    <span aria-hidden="true">·</span>
                    <span>{p.district}</span>
                  </div>
                  <div className="text-sm font-semibold text-slate-900">{p.name[language]}</div>
                  <p className="text-xs text-slate-600">{p.description[language]}</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onOrderTaxi({
                      name: p.name[language],
                      lat: p.lat,
                      lng: p.lng,
                    })
                  }
                  className="px-2.5 py-1.5 text-[11px] font-semibold text-cyan-800 bg-cyan-50 rounded-md hover:bg-cyan-100 shrink-0 whitespace-nowrap"
                >
                  Taxi
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7">
          <CityMap
            language={language}
            complaints={complaints}
            cameraIncidents={cameraIncidents}
            emergencyAlerts={emergencyAlerts}
            initialLayers={{
              tourism: true,
              transit: true,
              complaints: false,
              roads_traffic: false,
              civic: true,
              emergency: false,
            }}
            onOrderTaxiTo={onOrderTaxi}
            heightClass="h-[360px]"
          />
        </div>
      </div>

      {/* Safe Route for Tourists */}
      <SafeRouteWidget
        language={language}
        complaints={complaints}
        cameraIncidents={cameraIncidents}
        emergencyAlerts={emergencyAlerts}
        onOrderTaxiTo={onOrderTaxi}
      />
    </div>
  );
};
