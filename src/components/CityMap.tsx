import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Bus,
  Camera,
  CheckCircle2,
  Compass,
  Droplets,
  Layers,
  MapPin,
  Navigation,
  Search,
  ShieldAlert,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import {
  BUS_STOPS,
  DISTRICT_METRICS,
  EVACUATION_CORRIDORS,
  FLOOD_RISK_ZONES,
  KYZYLORDA_CENTER,
  MAP_PLACES,
  TRANSIT_ROUTES,
  type MapPlace,
} from '../data/kyzylordaData.ts';
import {
  computeTransitDetour,
  ROAD_REPAIRS,
  type RoadRepairItem,
  type SafeRouteComparison,
} from '../data/cityRoutingAndRepairs.ts';
import type { CameraIncident, ComplaintRecord, EmergencyAlert, Language } from '../types/city.ts';
import { UI_COPY } from '../i18n/translations.ts';

export interface MapLayerState {
  transit: boolean;
  civic: boolean;
  tourism: boolean;
  complaints: boolean;
  roads_traffic: boolean;
  utilities: boolean;
  emergency: boolean;
  cameras: boolean;
}

export interface MapBrigadeVehicle {
  id: string;
  label: string;
  color: string;
  lat: number;
  lng: number;
  targetLat: number;
  targetLng: number;
  etaSeconds: number;
}

export interface MapSensorPoint {
  id: string;
  name: string;
  kind: 'hydro' | 'smoke';
  value: string;
  alert?: boolean;
  lat: number;
  lng: number;
}

export interface MapHeatmapPoint {
  lat: number;
  lng: number;
  intensity: number; // 0..1
  radius: number;
}

interface CityMapProps {
  language: Language;
  complaints: ComplaintRecord[];
  cameraIncidents: CameraIncident[];
  emergencyAlerts: EmergencyAlert[];
  initialLayers?: Partial<MapLayerState>;
  pickMode?: boolean;
  pickedCoords?: { lat: number; lng: number } | null;
  onPickCoords?: (coords: { lat: number; lng: number; addressHint: string }) => void;
  onOrderTaxiTo?: (place: { name: string; lat: number; lng: number }) => void;
  heightClass?: string;
  defaultViewMode?: '2d' | '3d';
  hide3dButton?: boolean;
  brigadeVehicles?: MapBrigadeVehicle[];
  sensors?: MapSensorPoint[];
  heatmapPoints?: MapHeatmapPoint[];
  drawPolygonMode?: boolean;
  alertPolygon?: [number, number][];
  onAddPolygonPoint?: (point: [number, number]) => void;
  onSelectCameraIncident?: (incident: CameraIncident) => void;
  pickABMode?: 'A' | 'B' | null;
  onPickAB?: (point: [number, number]) => void;
  safeRouteOverlay?: {
    pointA: [number, number] | null;
    pointB: [number, number] | null;
    comparison?: SafeRouteComparison | null;
  };
  roadRepairs?: RoadRepairItem[];
  searchCircleOverlay?: {
    lat: number;
    lng: number;
    radiusMeters: number;
    label?: string;
    sightings?: Array<{ lat: number; lng: number; label: string }>;
    cameraMatches?: Array<{ lat: number; lng: number; cameraId: string; label: string }>;
  } | null;
}

function escapeMapHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

interface SelectedFeature {
  title: string;
  subtitle: string;
  description: string;
  lat: number;
  lng: number;
  meta: string[];
  image?: string;
}

function makeCircleIcon(color: string, label?: string, size = 26): L.DivIcon {
  return L.divIcon({
    className: 'custom-city-marker',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${color};border:2px solid #ffffff;box-shadow:0 2px 8px rgba(15,23,42,0.35);display:flex;align-items:center;justify-content:center;color:#ffffff;font-family:'JetBrains Mono',monospace;font-size:11px;font-weight:700;">${label ?? ''}</div>`,
  });
}

function groupComplaintsIntoClusters(complaints: ComplaintRecord[]) {
  const clusters: Array<{
    id: string;
    lat: number;
    lng: number;
    items: ComplaintRecord[];
  }> = [];

  for (const c of complaints) {
    const existing = clusters.find((cl) => {
      const dLat = Math.abs(cl.lat - c.lat);
      const dLng = Math.abs(cl.lng - c.lng);
      return dLat < 0.0022 && dLng < 0.0025;
    });
    if (existing) {
      existing.items.push(c);
    } else {
      clusters.push({ id: `cl-${c.id}`, lat: c.lat, lng: c.lng, items: [c] });
    }
  }
  return clusters;
}

export const CityMap: React.FC<CityMapProps> = ({
  language,
  complaints,
  cameraIncidents,
  emergencyAlerts,
  initialLayers,
  pickMode = false,
  pickedCoords = null,
  onPickCoords,
  onOrderTaxiTo,
  heightClass = 'h-[360px]',
  defaultViewMode = '2d',
  hide3dButton = false,
  brigadeVehicles = [],
  sensors = [],
  heatmapPoints = [],
  drawPolygonMode = false,
  alertPolygon = [],
  onAddPolygonPoint,
  onSelectCameraIncident,
  pickABMode = null,
  onPickAB,
  safeRouteOverlay,
  roadRepairs = ROAD_REPAIRS,
  searchCircleOverlay = null,
}) => {
  const copy = UI_COPY[language];
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const canvas3dRef = useRef<HTMLCanvasElement | null>(null);

  const [viewMode, setViewMode] = useState<'2d' | '3d'>(hide3dButton ? '2d' : defaultViewMode);
  const [searchQuery, setSearchQuery] = useState('');
  const [showLayerMenu, setShowLayerMenu] = useState(false);
  const [selectedFeature, setSelectedFeature] = useState<SelectedFeature | null>(null);
  const [rotationDeg, setRotationDeg] = useState(32);
  const [tiltLevel, setTiltLevel] = useState(0.62);
  const [selected3dDistrict, setSelected3dDistrict] = useState<string>('central');

  const [layers, setLayers] = useState<MapLayerState>({
    transit: initialLayers?.transit ?? true,
    civic: initialLayers?.civic ?? true,
    tourism: initialLayers?.tourism ?? true,
    complaints: initialLayers?.complaints ?? true,
    roads_traffic: initialLayers?.roads_traffic ?? true,
    utilities: initialLayers?.utilities ?? false,
    emergency: initialLayers?.emergency ?? true,
    cameras: initialLayers?.cameras ?? false,
  });

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const placeMatches = MAP_PLACES.filter(
      (p) =>
        p.name[language].toLowerCase().includes(q) ||
        p.address.toLowerCase().includes(q) ||
        p.district.toLowerCase().includes(q)
    ).map((p) => ({
      id: p.id,
      title: p.name[language],
      subtitle: `${p.address} · ${p.district}`,
      lat: p.lat,
      lng: p.lng,
      description: p.description[language],
      image: p.image,
    }));

    const routeMatches = TRANSIT_ROUTES.filter(
      (r) =>
        r.number.includes(q) ||
        r.name[language].toLowerCase().includes(q) ||
        r.direction[language].toLowerCase().includes(q)
    ).map((r) => ({
      id: `route-${r.number}`,
      title: r.name[language],
      subtitle: r.direction[language],
      lat: r.coordinates[0][0],
      lng: r.coordinates[0][1],
      description: `Headway: ${r.headwayMin} min · Fare: ${r.fareKzt} KZT`,
      image: undefined,
    }));

    return [...placeMatches, ...routeMatches].slice(0, 6);
  }, [searchQuery, language]);

  // Initialize Leaflet Map
  useEffect(() => {
    if (viewMode !== '2d' || !mapContainerRef.current) return;
    if (mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: KYZYLORDA_CENTER,
      zoom: 13,
      zoomControl: false,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      layerGroupRef.current = null;
    };
  }, [viewMode]);

  // Handle pick mode, A/B route picking & polygon draw click listener
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const handleClick = (e: L.LeafletMouseEvent) => {
      const lat = Number(e.latlng.lat.toFixed(5));
      const lng = Number(e.latlng.lng.toFixed(5));
      if (pickABMode && onPickAB) {
        onPickAB([lat, lng]);
        return;
      }
      if (drawPolygonMode && onAddPolygonPoint) {
        onAddPolygonPoint([lat, lng]);
        return;
      }
      if (!pickMode || !onPickCoords) return;
      const nearest = MAP_PLACES.reduce(
        (best, p) => {
          const d = Math.hypot(p.lat - lat, p.lng - lng);
          return d < best.dist ? { place: p, dist: d } : best;
        },
        { place: MAP_PLACES[0], dist: 999 }
      );
      onPickCoords({
        lat,
        lng,
        addressHint: `Near ${nearest.place.address} (${nearest.place.district})`,
      });
    };

    map.on('click', handleClick);
    return () => {
      map.off('click', handleClick);
    };
  }, [pickMode, onPickCoords, drawPolygonMode, onAddPolygonPoint, pickABMode, onPickAB]);

  // Render active layers on Leaflet
  useEffect(() => {
    const group = layerGroupRef.current;
    const map = mapInstanceRef.current;
    if (!group || !map || viewMode !== '2d') return;

    group.clearLayers();

    // 1. Transit layer (automatically detours around closed road repairs)
    if (layers.transit) {
      for (const route of TRANSIT_ROUTES) {
        const { coordinates: detourCoords, detouredBy } = computeTransitDetour(route, roadRepairs);
        const poly = L.polyline(detourCoords, {
          color: route.color,
          weight: 4,
          opacity: 0.82,
          dashArray: detouredBy.length > 0 ? '8 5' : undefined,
        }).addTo(group);
        poly.on('click', () => {
          setSelectedFeature({
            title: route.name[language],
            subtitle: route.direction[language],
            description:
              detouredBy.length > 0
                ? `Айналып өту: ${detouredBy.join(', ')}`
                : `Headway ${route.headwayMin} min · Standard fare ${route.fareKzt} KZT`,
            lat: detourCoords[0][0],
            lng: detourCoords[0][1],
            meta: [route.type.toUpperCase(), `${route.stopIds.length} аялдама`],
          });
        });

        for (const v of route.simulatedVehicles) {
          const vMarker = L.marker([v.lat, v.lng], {
            icon: makeCircleIcon('#0284c7', route.number, 24),
          }).addTo(group);
          vMarker.on('click', () => {
            setSelectedFeature({
              title: `${route.name[language]} (${v.id})`,
              subtitle: `Speed ${v.speedKmh} km/h · Occupancy: ${v.occupancy}`,
              description: route.direction[language],
              lat: v.lat,
              lng: v.lng,
              meta: ['Simulated Vehicle GPS', `Route #${route.number}`],
            });
          });
        }
      }

      for (const stop of BUS_STOPS) {
        const stopMarker = L.marker([stop.lat, stop.lng], {
          icon: makeCircleIcon('#0f172a', 'B', 20),
        }).addTo(group);
        stopMarker.on('click', () => {
          setSelectedFeature({
            title: stop.name[language],
            subtitle: `Bus Stop · Routes ${stop.routes.map((r) => `#${r}`).join(', ')}`,
            description: 'Tap Order Partner Taxi to request pickup from this stop.',
            lat: stop.lat,
            lng: stop.lng,
            meta: ['Public Transit Stop', `${stop.routes.length} routes`],
          });
        });
      }
    }

    // 2. Place categories
    const addPlaceMarker = (place: MapPlace, color: string, badge: string) => {
      const m = L.marker([place.lat, place.lng], {
        icon: makeCircleIcon(color, badge, 26),
      }).addTo(group);
      m.on('click', () => {
        setSelectedFeature({
          title: place.name[language],
          subtitle: `${place.address} · ${place.district}`,
          description: place.description[language],
          lat: place.lat,
          lng: place.lng,
          image: place.image,
          meta: [
            place.category.replace('_', ' '),
            place.distanceFromCenterKm ? `${place.distanceFromCenterKm} km` : 'Kyzylorda',
          ],
        });
      });
    };

    for (const p of MAP_PLACES) {
      if (layers.civic && ['hospital', 'pharmacy', 'school', 'government'].includes(p.category)) {
        const color = p.category === 'hospital' ? '#dc2626' : p.category === 'pharmacy' ? '#059669' : '#1e3a8a';
        const code = p.category === 'hospital' ? 'H' : p.category === 'pharmacy' ? '+' : p.category === 'school' ? 'U' : 'A';
        addPlaceMarker(p, color, code);
      }
      if (layers.tourism && ['attraction', 'hotel', 'restaurant', 'transport_hub'].includes(p.category)) {
        const color = p.category === 'attraction' ? '#0891b2' : p.category === 'hotel' ? '#4338ca' : '#0d9488';
        const code = p.category === 'attraction' ? '★' : p.category === 'hotel' ? 'H' : p.category === 'transport_hub' ? 'T' : 'R';
        addPlaceMarker(p, color, code);
      }
      if (layers.roads_traffic && ['road_repair', 'traffic_congestion'].includes(p.category)) {
        addPlaceMarker(p, '#d97706', '!');
      }
      if (layers.utilities && ['utility_water', 'utility_power', 'garbage_zone'].includes(p.category)) {
        const color = p.category === 'utility_water' ? '#0284c7' : p.category === 'utility_power' ? '#b45309' : '#475569';
        addPlaceMarker(p, color, p.category === 'utility_water' ? 'W' : p.category === 'utility_power' ? 'E' : 'G');
      }
      if (layers.emergency && p.category === 'shelter') {
        addPlaceMarker(p, '#059669', 'S');
      }
    }

    // 3. Clustered 109 Complaints
    if (layers.complaints) {
      const clusters = groupComplaintsIntoClusters(complaints);
      for (const cl of clusters) {
        const count = cl.items.length;
        const hasCritical = cl.items.some((i) => i.priority === 'critical' || i.priority === 'high');
        const marker = L.marker([cl.lat, cl.lng], {
          icon: makeCircleIcon(hasCritical ? '#dc2626' : '#ea580c', count > 1 ? String(count) : '109', count > 1 ? 30 : 25),
        }).addTo(group);

        marker.on('click', () => {
          const primary = cl.items[0];
          setSelectedFeature({
            title:
              count > 1
                ? `${count} Clustered 109 Reports (${primary.category})`
                : `${primary.trackingCode}: ${primary.title}`,
            subtitle: `${primary.address} · ${primary.district}`,
            description:
              count > 1
                ? cl.items.map((x) => `${x.trackingCode}: ${x.title} [${x.status}]`).join(' | ')
                : primary.description,
            lat: cl.lat,
            lng: cl.lng,
            meta: [
              primary.category,
              `Priority: ${primary.priority}`,
              `Status: ${primary.status}`,
            ],
          });
        });
      }
    }

    // 4. Emergency flood zones, evacuation corridors & alert circles
    if (layers.emergency) {
      for (const zone of FLOOD_RISK_ZONES) {
        const poly = L.polygon(zone.coordinates, {
          color: zone.risk === 'high' ? '#dc2626' : '#d97706',
          fillColor: zone.risk === 'high' ? '#dc2626' : '#f59e0b',
          fillOpacity: 0.2,
          weight: 2,
        }).addTo(group);
        poly.bindPopup(`<strong>${zone.name[language]}</strong><br/>Simulated Flood Risk Zone`);
      }

      for (const corr of EVACUATION_CORRIDORS) {
        const line = L.polyline(corr.coordinates, {
          color: '#16a34a',
          weight: 4,
          dashArray: '8 6',
        }).addTo(group);
        line.bindPopup(`<strong>${corr.name[language]}</strong>`);
      }

      for (const alert of emergencyAlerts.filter((a) => a.active)) {
        const circle = L.circle([alert.lat, alert.lng], {
          radius: alert.radiusMeters,
          color: alert.severity === 'critical' ? '#dc2626' : '#d97706',
          fillOpacity: 0.12,
          weight: 1.5,
        }).addTo(group);
        circle.bindPopup(`<strong>${alert.title[language]}</strong><br/>${alert.description[language]}`);
      }
    }

    // 5. AI Cameras
    if (layers.cameras) {
      for (const cam of cameraIncidents) {
        const marker = L.marker([cam.lat, cam.lng], {
          icon: makeCircleIcon(cam.severity === 'critical' ? '#dc2626' : '#0f172a', 'CAM', 28),
        }).addTo(group);
        marker.on('click', () => {
          if (onSelectCameraIncident) {
            onSelectCameraIncident(cam);
          }
          setSelectedFeature({
            title: `${cam.cameraId} — ${cam.eventType}`,
            subtitle: `${cam.cameraName} · ${cam.district}`,
            description: cam.summary,
            lat: cam.lat,
            lng: cam.lng,
            meta: [`Severity: ${cam.severity}`, `Status: ${cam.status}`],
          });
        });
      }
    }

    // 6. Picked coordinates pin
    if (pickedCoords) {
      L.marker([pickedCoords.lat, pickedCoords.lng], {
        icon: makeCircleIcon('#0891b2', 'PIN', 30),
      }).addTo(group);
    }

    // 7. Incident Heatmap Layer
    for (const h of heatmapPoints) {
      const color = h.intensity >= 0.72 ? '#dc2626' : h.intensity >= 0.45 ? '#d97706' : '#0d94a8';
      L.circle([h.lat, h.lng], {
        radius: h.radius,
        color,
        stroke: false,
        fillColor: color,
        fillOpacity: 0.28 + h.intensity * 0.16,
      }).addTo(group);
    }

    // 8. Hydro & Smoke Sensors
    for (const s of sensors) {
      const color = s.alert ? '#dc2626' : s.kind === 'hydro' ? '#0d94a8' : '#b45309';
      const label = s.kind === 'hydro' ? 'H2O' : 'SMK';
      const m = L.marker([s.lat, s.lng], {
        icon: makeCircleIcon(color, label, 28),
      }).addTo(group);
      m.bindPopup(`<strong>${s.name}</strong><br/>${s.value}`);
    }

    // 9. Targeted Alert Polygon
    if (alertPolygon.length >= 3) {
      L.polygon(alertPolygon, {
        color: '#dc2626',
        fillColor: '#dc2626',
        fillOpacity: 0.18,
        weight: 2.5,
      }).addTo(group);
    } else if (alertPolygon.length >= 1) {
      L.polyline(alertPolygon, {
        color: '#dc2626',
        weight: 2.5,
        dashArray: '5 5',
      }).addTo(group);
      alertPolygon.forEach((pt, idx) => {
        L.marker(pt, { icon: makeCircleIcon('#dc2626', String(idx + 1), 20) }).addTo(group);
      });
    }

    // 10. Moving Dispatched Brigade Vehicles
    for (const v of brigadeVehicles) {
      L.polyline(
        [
          [v.lat, v.lng],
          [v.targetLat, v.targetLng],
        ],
        {
          color: v.color,
          weight: 3,
          dashArray: '6 5',
        }
      ).addTo(group);
      const vMarker = L.marker([v.lat, v.lng], {
        icon: makeCircleIcon(v.color, v.label, 30),
      }).addTo(group);
      vMarker.bindTooltip(`${v.label} · ${v.etaSeconds}s`, { permanent: true, direction: 'top' });
    }

    // 11. Road Repairs (Closed: red dashed, Partial: yellow)
    if (layers.roads_traffic) {
      for (const rep of roadRepairs) {
        const isClosed = rep.status === 'closed';
        const line = L.polyline(rep.coordinates, {
          color: isClosed ? '#dc2626' : '#eab308',
          weight: 6,
          opacity: 0.92,
          dashArray: isClosed ? '9 7' : undefined,
        }).addTo(group);
        line.bindPopup(
          `<strong>${rep.street}</strong><br/>${rep.reason} · ${rep.progressPct}%`
        );
      }
    }

    // 12. Safe Route & Shortest Route Comparison Overlay
    if (safeRouteOverlay) {
      if (safeRouteOverlay.comparison) {
        const { shortest, safest, bypassedDarkPoints } = safeRouteOverlay.comparison;
        L.polyline(shortest.coordinates, {
          color: '#d97706',
          weight: 4,
          dashArray: '6 6',
          opacity: 0.9,
        })
          .bindPopup(`Ең қысқа · ${shortest.distanceKm} км · ${shortest.durationMin} мин`)
          .addTo(group);

        L.polyline(safest.coordinates, {
          color: '#059669',
          weight: 5,
          opacity: 0.95,
        })
          .bindPopup(`Ең қауіпсіз · ${safest.distanceKm} км · ${safest.durationMin} мин`)
          .addTo(group);

        for (const dp of bypassedDarkPoints) {
          L.marker([dp.lat, dp.lng], {
            icon: makeCircleIcon('#dc2626', '!', 22),
          })
            .bindPopup(`Шам жанбайды (109): ${dp.label}`)
            .addTo(group);
        }
      }
      if (safeRouteOverlay.pointA) {
        L.marker(safeRouteOverlay.pointA, {
          icon: makeCircleIcon('#0891b2', 'A', 28),
        }).addTo(group);
      }
      if (safeRouteOverlay.pointB) {
        L.marker(safeRouteOverlay.pointB, {
          icon: makeCircleIcon('#0f172a', 'B', 28),
        }).addTo(group);
      }
    }

    // 13. Missing Child Search Radius Circle, Sightings & AI Camera Suggestions
    if (searchCircleOverlay) {
      L.circle([searchCircleOverlay.lat, searchCircleOverlay.lng], {
        radius: searchCircleOverlay.radiusMeters,
        color: '#dc2626',
        fillColor: '#dc2626',
        fillOpacity: 0.14,
        weight: 2.5,
      }).addTo(group);

      const centerMarker = L.marker([searchCircleOverlay.lat, searchCircleOverlay.lng], {
        icon: makeCircleIcon('#dc2626', '!', 30),
      }).addTo(group);
      if (searchCircleOverlay.label) {
        centerMarker.bindPopup(`<strong>${escapeMapHtml(searchCircleOverlay.label)}</strong>`);
      }

      for (const s of searchCircleOverlay.sightings || []) {
        L.marker([s.lat, s.lng], {
          icon: makeCircleIcon('#d97706', 'EYE', 26),
        })
          .bindPopup(`<strong>${escapeMapHtml(s.label)}</strong>`)
          .addTo(group);
      }

      for (const cm of searchCircleOverlay.cameraMatches || []) {
        L.marker([cm.lat, cm.lng], {
          icon: makeCircleIcon('#0B4EA2', 'AI', 26),
        })
          .bindPopup(`<strong>${escapeMapHtml(cm.cameraId)}</strong><br/>${escapeMapHtml(cm.label)}`)
          .addTo(group);
      }
    }
  }, [
    viewMode,
    layers,
    complaints,
    cameraIncidents,
    emergencyAlerts,
    pickedCoords,
    language,
    brigadeVehicles,
    sensors,
    heatmapPoints,
    alertPolygon,
    onSelectCameraIncident,
    roadRepairs,
    safeRouteOverlay,
    searchCircleOverlay,
  ]);

  // Render Interactive 3D City Twin Canvas
  useEffect(() => {
    if (viewMode !== '3d' || !canvas3dRef.current) return;
    const canvas = canvas3dRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    // Background Navy Civic Grid
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, '#071124');
    grad.addColorStop(1, '#0f1f3d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    const rad = (rotationDeg * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const cx = width / 2;
    const cy = height * 0.56;

    const project = (x: number, y: number, z: number) => {
      const rx = x * cos - y * sin;
      const ry = x * sin + y * cos;
      return {
        sx: cx + rx * 1.15,
        sy: cy + ry * tiltLevel - z * 1.1,
      };
    };

    // Draw Syr Darya river ribbon across the 3D terrain
    ctx.beginPath();
    const riverPts = [
      [-340, 120],
      [-180, 95],
      [0, 70],
      [170, 92],
      [340, 130],
    ];
    riverPts.forEach(([x, y], idx) => {
      const p = project(x, y, 0);
      if (idx === 0) ctx.moveTo(p.sx, p.sy);
      else ctx.lineTo(p.sx, p.sy);
    });
    ctx.strokeStyle = 'rgba(6, 182, 212, 0.52)';
    ctx.lineWidth = 28;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Draw grid lines
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
    ctx.lineWidth = 1;
    for (let g = -240; g <= 240; g += 60) {
      const a = project(g, -220, 0);
      const b = project(g, 220, 0);
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.stroke();

      const c = project(-240, g, 0);
      const d = project(240, g, 0);
      ctx.beginPath();
      ctx.moveTo(c.sx, c.sy);
      ctx.lineTo(d.sx, d.sy);
      ctx.stroke();
    }

    // 3D Urban Buildings across Kyzylorda districts
    const buildings = [
      // Central District
      { x: -40, y: -60, w: 34, d: 34, h: 72, color: '#0891b2', district: 'central' },
      { x: 10, y: -75, w: 40, d: 28, h: 86, color: '#0e7490', district: 'central' },
      { x: 60, y: -45, w: 30, d: 30, h: 58, color: '#155e75', district: 'central' },
      { x: -85, y: -35, w: 32, d: 26, h: 52, color: '#1e3a8a', district: 'central' },
      // Akmeshit
      { x: 120, y: -115, w: 38, d: 34, h: 66, color: '#0d9488', district: 'akmeshit' },
      { x: 168, y: -85, w: 34, d: 34, h: 54, color: '#0f766e', district: 'akmeshit' },
      // Left Bank (Sol Zhagalau)
      { x: -120, y: 155, w: 46, d: 34, h: 82, color: '#0284c7', district: 'left-bank' },
      { x: -55, y: 170, w: 40, d: 32, h: 64, color: '#0369a1', district: 'left-bank' },
      // Tasboget
      { x: 155, y: 145, w: 36, d: 30, h: 48, color: '#d97706', district: 'tasboget' },
      { x: 205, y: 125, w: 32, d: 28, h: 42, color: '#b45309', district: 'tasboget' },
    ];

    const sorted = [...buildings].sort((a, b) => {
      const da = a.x * sin + a.y * cos;
      const db = b.x * sin + b.y * cos;
      return da - db;
    });

    for (const b of sorted) {
      const isSelected = b.district === selected3dDistrict;
      const p0 = project(b.x, b.y, 0);
      const p1 = project(b.x + b.w, b.y, 0);
      const p2 = project(b.x + b.w, b.y + b.d, 0);
      const p3 = project(b.x, b.y + b.d, 0);

      const t0 = project(b.x, b.y, b.h);
      const t1 = project(b.x + b.w, b.y, b.h);
      const t2 = project(b.x + b.w, b.y + b.d, b.h);
      const t3 = project(b.x, b.y + b.d, b.h);

      // Side face 1
      ctx.beginPath();
      ctx.moveTo(p1.sx, p1.sy);
      ctx.lineTo(p2.sx, p2.sy);
      ctx.lineTo(t2.sx, t2.sy);
      ctx.lineTo(t1.sx, t1.sy);
      ctx.closePath();
      ctx.fillStyle = isSelected ? '#06b6d4' : b.color;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.stroke();

      // Side face 2
      ctx.beginPath();
      ctx.moveTo(p2.sx, p2.sy);
      ctx.lineTo(p3.sx, p3.sy);
      ctx.lineTo(t3.sx, t3.sy);
      ctx.lineTo(t2.sx, t2.sy);
      ctx.closePath();
      ctx.fillStyle = isSelected ? '#0891b2' : 'rgba(15, 23, 42, 0.72)';
      ctx.fill();
      ctx.stroke();

      // Roof
      ctx.beginPath();
      ctx.moveTo(t0.sx, t0.sy);
      ctx.lineTo(t1.sx, t1.sy);
      ctx.lineTo(t2.sx, t2.sy);
      ctx.lineTo(t3.sx, t3.sy);
      ctx.closePath();
      ctx.fillStyle = isSelected ? '#67e8f9' : '#38bdf8';
      ctx.fill();
      ctx.stroke();
    }

    // Draw District Labels
    const districtAnchors = [
      { id: 'central', label: 'Central District', x: -10, y: -95, z: 95 },
      { id: 'akmeshit', label: 'Akmeshit', x: 145, y: -120, z: 75 },
      { id: 'left-bank', label: 'Left Bank (Sol Zhagalau)', x: -95, y: 175, z: 92 },
      { id: 'tasboget', label: 'Tasboget', x: 175, y: 145, z: 58 },
    ];

    ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
    for (const d of districtAnchors) {
      const p = project(d.x, d.y, d.z);
      ctx.fillStyle = d.id === selected3dDistrict ? '#22d3ee' : '#e2e8f0';
      ctx.fillText(d.label, p.sx - 38, p.sy - 8);
    }
  }, [viewMode, rotationDeg, tiltLevel, selected3dDistrict]);

  const toggleLayer = (key: keyof MapLayerState) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const activeDistrictData =
    DISTRICT_METRICS.find((d) => d.id === selected3dDistrict) || DISTRICT_METRICS[0];

  const layerItems: Array<{ key: keyof MapLayerState; label: string; icon: React.ReactNode }> = [
    { key: 'transit', label: 'Bus Routes & Stops', icon: <Bus className="w-3.5 h-3.5" /> },
    { key: 'complaints', label: '109 Clusters', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { key: 'tourism', label: 'Tourism & Hotels', icon: <Compass className="w-3.5 h-3.5" /> },
    { key: 'civic', label: 'Hospitals & Schools', icon: <MapPin className="w-3.5 h-3.5" /> },
    { key: 'roads_traffic', label: 'Roads & Traffic', icon: <Wrench className="w-3.5 h-3.5" /> },
    { key: 'utilities', label: 'Water, Power & Waste', icon: <Droplets className="w-3.5 h-3.5" /> },
    { key: 'emergency', label: 'Flood Zones & Shelters', icon: <ShieldAlert className="w-3.5 h-3.5" /> },
    { key: 'cameras', label: 'AI Cameras', icon: <Camera className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="relative w-full rounded-xl border border-slate-200 bg-slate-950 overflow-hidden">
      {/* Top Map Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-slate-900 border-b border-slate-800">
        {/* Search Box */}
        <div className="relative flex-1 min-w-[230px] max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={copy.map.searchPlaceholder}
            className="w-full pl-9 pr-8 py-2 text-sm bg-slate-800 text-slate-100 placeholder:text-slate-400 border border-slate-700 rounded-lg focus:outline-none focus:border-cyan-500"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear map search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          {searchResults.length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-slate-200 rounded-lg shadow-xl z-[500] divide-y divide-slate-100">
              {searchResults.map((res) => (
                <button
                  key={res.id}
                  type="button"
                  onClick={() => {
                    setViewMode('2d');
                    setSearchQuery('');
                    setSelectedFeature({
                      title: res.title,
                      subtitle: res.subtitle,
                      description: res.description,
                      lat: res.lat,
                      lng: res.lng,
                      image: res.image,
                      meta: ['Search Match', 'Kyzylorda'],
                    });
                    if (mapInstanceRef.current) {
                      mapInstanceRef.current.setView([res.lat, res.lng], 15);
                    }
                  }}
                  className="w-full text-left px-3.5 py-2.5 hover:bg-slate-50 transition-colors"
                >
                  <div className="text-sm font-medium text-slate-900">{res.title}</div>
                  <div className="text-xs text-slate-500 truncate">{res.subtitle}</div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Map Controls: Layers & 2D/3D Toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowLayerMenu((v) => !v)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-100 bg-slate-800 border border-slate-700 rounded-lg hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Layers className="w-3.5 h-3.5 text-cyan-400" />
            {copy.map.layersTitle}
          </button>

          <div className="flex items-center p-1 bg-slate-800 border border-slate-700 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('2d')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                viewMode === '2d'
                  ? 'bg-cyan-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {copy.map.mode2d}
            </button>
            {!hide3dButton && (
              <button
                type="button"
                onClick={() => setViewMode('3d')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === '3d'
                    ? 'bg-cyan-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {copy.map.mode3d}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Pick Mode Banner */}
      {pickMode && (
        <div className="px-4 py-2 bg-cyan-950/90 border-b border-cyan-700 text-cyan-100 text-xs flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-cyan-400 shrink-0" />
            {copy.map.pickOnMapHint}
          </span>
          {pickedCoords && (
            <span className="font-mono tabular-nums text-cyan-300">
              {pickedCoords.lat.toFixed(4)}, {pickedCoords.lng.toFixed(4)}
            </span>
          )}
        </div>
      )}

      {/* Map Viewport */}
      <div className={`relative w-full ${heightClass}`}>
        {viewMode === '2d' ? (
          <div ref={mapContainerRef} className="w-full h-full" />
        ) : (
          <div className="relative w-full h-full bg-slate-950">
            <canvas ref={canvas3dRef} className="w-full h-full block" />
            {/* 3D Controls & District Inspector */}
            <div className="absolute top-4 left-4 right-4 flex flex-wrap items-start justify-between gap-4 pointer-events-none">
              <div className="pointer-events-auto bg-slate-900/90 backdrop-blur-md border border-slate-700 rounded-xl p-4 text-slate-100 max-w-xs">
                <div className="text-xs font-medium text-cyan-400">
                  3D City Visualization · Simulated Model
                </div>
                <div className="text-base font-semibold mt-1">
                  {activeDistrictData.name[language]}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <div className="text-slate-400">Water Load</div>
                    <div className="font-mono tabular-nums text-sm font-semibold">
                      {activeDistrictData.waterM3PerDay.toLocaleString()} m³
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Grid Power</div>
                    <div className="font-mono tabular-nums text-sm font-semibold">
                      {activeDistrictData.electricityMw} MW
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Traffic Index</div>
                    <div className="font-mono tabular-nums text-sm font-semibold">
                      {activeDistrictData.trafficIndex}/100
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Road Health</div>
                    <div className="font-mono tabular-nums text-sm font-semibold">
                      {activeDistrictData.roadConditionScore}/100
                    </div>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {DISTRICT_METRICS.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setSelected3dDistrict(d.id)}
                      className={`px-2.5 py-1 text-xs rounded-md transition-colors ${
                        selected3dDistrict === d.id
                          ? 'bg-cyan-600 text-white'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {d.name[language].split(' ')[0]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pointer-events-auto bg-slate-900/90 backdrop-blur-md border border-slate-700 rounded-xl p-3 text-xs text-slate-200 space-y-2 w-56">
                <div>
                  <div className="flex justify-between mb-1">
                    <span>Yaw Rotation</span>
                    <span className="font-mono tabular-nums">{rotationDeg}°</span>
                  </div>
                  <input
                    type="range"
                    min={-75}
                    max={75}
                    value={rotationDeg}
                    onChange={(e) => setRotationDeg(Number(e.target.value))}
                    className="w-full accent-cyan-500"
                  />
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span>Isometric Tilt</span>
                    <span className="font-mono tabular-nums">{Math.round(tiltLevel * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={35}
                    max={85}
                    value={Math.round(tiltLevel * 100)}
                    onChange={(e) => setTiltLevel(Number(e.target.value) / 100)}
                    className="w-full accent-cyan-500"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Layer Switcher Overlay */}
        {showLayerMenu && viewMode === '2d' && (
          <div className="absolute top-3 right-3 z-[450] w-64 bg-white border border-slate-200 rounded-xl shadow-xl p-3">
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
              <span className="text-xs font-semibold text-slate-900">{copy.map.layersTitle}</span>
              <button
                type="button"
                onClick={() => setShowLayerMenu(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1">
              {layerItems.map((item) => {
                const active = layers[item.key];
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => toggleLayer(item.key)}
                    className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                      active
                        ? 'bg-cyan-50 text-cyan-900'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      {item.icon}
                      {item.label}
                    </span>
                    <CheckCircle2
                      className={`w-4 h-4 ${active ? 'text-cyan-600' : 'text-slate-300'}`}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 2GIS-style Selected Feature Drawer */}
        {selectedFeature && viewMode === '2d' && (
          <div className="absolute bottom-4 left-4 z-[450] w-80 max-w-[calc(100%-2rem)] bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
            {selectedFeature.image && (
              <img
                src={selectedFeature.image}
                alt={selectedFeature.title}
                referrerPolicy="no-referrer"
                className="w-full h-28 object-cover"
              />
            )}
            <div className="p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="text-sm font-semibold text-slate-900 leading-snug">
                    {selectedFeature.title}
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">{selectedFeature.subtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedFeature(null)}
                  className="text-slate-400 hover:text-slate-700 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-slate-700 mt-2 leading-relaxed">
                {selectedFeature.description}
              </p>
              <div className="mt-2.5 text-[11px] text-slate-500 flex flex-wrap items-center gap-1.5">
                {selectedFeature.meta.map((m, idx) => (
                  <React.Fragment key={m}>
                    {idx > 0 && <span aria-hidden="true">·</span>}
                    <span>{m}</span>
                  </React.Fragment>
                ))}
              </div>
              {onOrderTaxiTo && (
                <button
                  type="button"
                  onClick={() =>
                    onOrderTaxiTo({
                      name: selectedFeature.title,
                      lat: selectedFeature.lat,
                      lng: selectedFeature.lng,
                    })
                  }
                  className="mt-3 w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-white bg-cyan-600 rounded-lg hover:bg-cyan-700 transition-colors"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  {copy.actions.orderTaxi}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
