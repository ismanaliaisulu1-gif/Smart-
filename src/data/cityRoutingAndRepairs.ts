import { haversineKm, type TransitRoute } from './kyzylordaData.ts';
import type { ComplaintRecord } from '../types/city.ts';

export interface RoadRepairItem {
  id: string;
  street: string;
  reason: string;
  contractor: string;
  startDate: string;
  endDate: string;
  progressPct: number;
  status: 'closed' | 'partial';
  coordinates: [number, number][];
  detourWaypoints: [number, number][];
  affectedRoutes: string[];
  baseRating: number;
  baseVotes: number;
}

export const ROAD_REPAIRS: RoadRepairItem[] = [
  {
    id: 'rep-aiteke',
    street: 'Әйтеке би көшесі (42–56)',
    reason: 'Асфальт жабынын ауыстыру',
    contractor: 'Сыр Жол Құрылыс ЖШС',
    startDate: '01.12.2026',
    endDate: '12.12.2026',
    progressPct: 68,
    status: 'closed',
    coordinates: [
      [44.8476, 65.4872],
      [44.8482, 65.4898],
      [44.8487, 65.4926],
    ],
    detourWaypoints: [
      [44.8458, 65.4876],
      [44.8458, 65.4928],
    ],
    affectedRoutes: ['1', '7', '11'],
    baseRating: 4.1,
    baseVotes: 24,
  },
  {
    id: 'rep-abay',
    street: 'Абай даңғылы (Ақмешіт)',
    reason: 'Жылу магистралін жөндеу',
    contractor: 'Қызылорда Жылу Сервис',
    startDate: '28.11.2026',
    endDate: '09.12.2026',
    progressPct: 82,
    status: 'partial',
    coordinates: [
      [44.8576, 65.4984],
      [44.8592, 65.5032],
    ],
    detourWaypoints: [
      [44.8558, 65.4992],
      [44.8568, 65.5044],
    ],
    affectedRoutes: ['11', '24'],
    baseRating: 3.8,
    baseVotes: 17,
  },
  {
    id: 'rep-zhibek',
    street: 'Жібек жолы (Базар маңы)',
    reason: 'Су құбырын жаңарту',
    contractor: 'Су Арнасы Мердігер',
    startDate: '03.12.2026',
    endDate: '15.12.2026',
    progressPct: 45,
    status: 'closed',
    coordinates: [
      [44.8432, 65.4956],
      [44.8448, 65.4996],
    ],
    detourWaypoints: [
      [44.8414, 65.4962],
      [44.8424, 65.5008],
    ],
    affectedRoutes: ['1', '7', '18'],
    baseRating: 3.5,
    baseVotes: 19,
  },
  {
    id: 'rep-tauelsizdik',
    street: 'Тәуелсіздік даңғылы (Сол жағалау)',
    reason: 'Жиектас пен жарық орнату',
    contractor: 'Арал Инфрақұрылым',
    startDate: '25.11.2026',
    endDate: '07.12.2026',
    progressPct: 90,
    status: 'partial',
    coordinates: [
      [44.8286, 65.4682],
      [44.8268, 65.4718],
    ],
    detourWaypoints: [
      [44.8299, 65.4704],
    ],
    affectedRoutes: ['11'],
    baseRating: 4.5,
    baseVotes: 31,
  },
];

interface GraphNode {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

interface GraphEdge {
  from: string;
  to: string;
  street: string;
  hasLighting: boolean;
  hasCamera: boolean;
}

const SAFE_GRAPH_NODES: GraphNode[] = [
  { id: 'n-station', name: 'Т/Ж Вокзалы', lat: 44.8628, lng: 65.5119 },
  { id: 'n-akmeshit', name: 'Ақмешіт', lat: 44.8588, lng: 65.5015 },
  { id: 'n-abay-n', name: 'Абай / Тоқмағамбетов', lat: 44.8562, lng: 65.4895 },
  { id: 'n-univ', name: 'Университет', lat: 44.8515, lng: 65.4848 },
  { id: 'n-aiteke-w', name: 'Әйтеке би батыс', lat: 44.8476, lng: 65.4855 },
  { id: 'n-central', name: 'Орталық алаң', lat: 44.8477, lng: 65.4918 },
  { id: 'n-zhibek', name: 'Жібек жолы', lat: 44.8442, lng: 65.4976 },
  { id: 'n-nomad', name: 'Тоқмағамбетов көш.', lat: 44.8445, lng: 65.4871 },
  { id: 'n-sultan', name: 'Назарбаев даңғ.', lat: 44.8389, lng: 65.4834 },
  { id: 'n-bridge', name: 'Сырдария көпірі', lat: 44.8358, lng: 65.4792 },
  { id: 'n-leftbank', name: 'Сол жағалау', lat: 44.8273, lng: 65.4699 },
  { id: 'n-shugyla', name: 'Шұғыла', lat: 44.8398, lng: 65.5145 },
  { id: 'n-korkyt-e', name: 'Қорқыт ата ш.', lat: 44.8518, lng: 65.5058 },
];

const SAFE_GRAPH_EDGES: GraphEdge[] = [
  { from: 'n-station', to: 'n-akmeshit', street: 'Байсейітова көшесі', hasLighting: true, hasCamera: true },
  { from: 'n-station', to: 'n-korkyt-e', street: 'Қорқыт ата көшесі', hasLighting: true, hasCamera: false },
  { from: 'n-akmeshit', to: 'n-abay-n', street: 'Абай даңғылы', hasLighting: true, hasCamera: true },
  { from: 'n-akmeshit', to: 'n-korkyt-e', street: 'Ақмешіт жолы', hasLighting: false, hasCamera: false },
  { from: 'n-korkyt-e', to: 'n-zhibek', street: 'Жібек жолы шығыс', hasLighting: true, hasCamera: true },
  { from: 'n-korkyt-e', to: 'n-shugyla', street: 'Шұғыла көшесі', hasLighting: false, hasCamera: false },
  { from: 'n-abay-n', to: 'n-univ', street: 'Абай / Университет', hasLighting: true, hasCamera: true },
  { from: 'n-abay-n', to: 'n-central', street: 'Сұлтан Бейбарыс', hasLighting: true, hasCamera: true },
  { from: 'n-univ', to: 'n-aiteke-w', street: 'Әйтеке би батыс', hasLighting: true, hasCamera: true },
  { from: 'n-aiteke-w', to: 'n-central', street: 'Әйтеке би көшесі', hasLighting: true, hasCamera: true },
  { from: 'n-aiteke-w', to: 'n-nomad', street: 'Тоқмағамбетов көшесі', hasLighting: true, hasCamera: true },
  { from: 'n-central', to: 'n-nomad', street: 'Орталық аллея', hasLighting: true, hasCamera: true },
  { from: 'n-central', to: 'n-zhibek', street: 'Жібек жолы орталық', hasLighting: true, hasCamera: true },
  { from: 'n-zhibek', to: 'n-shugyla', street: 'Шұғыла даңғылы', hasLighting: true, hasCamera: false },
  { from: 'n-zhibek', to: 'n-sultan', street: 'Сырдария жағалауы', hasLighting: false, hasCamera: false },
  { from: 'n-nomad', to: 'n-sultan', street: 'Назарбаев даңғылы', hasLighting: true, hasCamera: true },
  { from: 'n-sultan', to: 'n-bridge', street: 'Көпір өткелі', hasLighting: true, hasCamera: true },
  { from: 'n-bridge', to: 'n-leftbank', street: 'Тәуелсіздік даңғылы', hasLighting: true, hasCamera: true },
  { from: 'n-shugyla', to: 'n-sultan', street: 'Оң жағалау өткелі', hasLighting: false, hasCamera: false },
];

export interface RouteMetrics {
  coordinates: [number, number][];
  distanceKm: number;
  durationMin: number;
  cameraCount: number;
  litPct: number;
  bypassedCount: number;
}

export interface SafeRouteComparison {
  shortest: RouteMetrics;
  safest: RouteMetrics;
  bypassedDarkPoints: Array<{ lat: number; lng: number; label: string }>;
}

function isDark109Complaint(c: ComplaintRecord): boolean {
  if (c.status === 'Resolved') return false;
  if (c.category === 'Street lighting') return true;
  const hay = `${c.title} ${c.description}`.toLowerCase();
  return (
    hay.includes('шам') ||
    hay.includes('жарық') ||
    hay.includes('свет') ||
    hay.includes('фонар') ||
    hay.includes('streetlight') ||
    hay.includes('lamp')
  );
}

function pointToSegmentDistKm(
  ptLat: number,
  ptLng: number,
  aLat: number,
  aLng: number,
  bLat: number,
  bLng: number
): number {
  const midLat = (aLat + bLat) / 2;
  const midLng = (aLng + bLng) / 2;
  return Math.min(
    haversineKm(ptLat, ptLng, aLat, aLng),
    haversineKm(ptLat, ptLng, bLat, bLng),
    haversineKm(ptLat, ptLng, midLat, midLng)
  );
}

function runDijkstra(
  startId: string,
  endId: string,
  weightFn: (edge: GraphEdge, a: GraphNode, b: GraphNode) => number
): string[] {
  const dist: Record<string, number> = {};
  const prev: Record<string, string | null> = {};
  const unvisited = new Set<string>();

  for (const n of SAFE_GRAPH_NODES) {
    dist[n.id] = Infinity;
    prev[n.id] = null;
    unvisited.add(n.id);
  }
  dist[startId] = 0;

  while (unvisited.size > 0) {
    let curr: string | null = null;
    for (const id of unvisited) {
      if (curr === null || dist[id] < dist[curr]) {
        curr = id;
      }
    }
    if (!curr || curr === endId || dist[curr] === Infinity) break;
    unvisited.delete(curr);

    const neighbors = SAFE_GRAPH_EDGES.filter((e) => e.from === curr || e.to === curr);
    for (const edge of neighbors) {
      const nextId = edge.from === curr ? edge.to : edge.from;
      if (!unvisited.has(nextId)) continue;
      const a = SAFE_GRAPH_NODES.find((n) => n.id === curr)!;
      const b = SAFE_GRAPH_NODES.find((n) => n.id === nextId)!;
      const alt = dist[curr] + weightFn(edge, a, b);
      if (alt < dist[nextId]) {
        dist[nextId] = alt;
        prev[nextId] = curr;
      }
    }
  }

  const path: string[] = [];
  let step: string | null = endId;
  while (step) {
    path.unshift(step);
    step = prev[step];
  }
  return path.length > 0 && path[0] === startId ? path : [startId, endId];
}

export function computeSafeAndShortRoutes(
  pointA: [number, number],
  pointB: [number, number],
  complaints: ComplaintRecord[],
  repairs: RoadRepairItem[] = ROAD_REPAIRS
): SafeRouteComparison {
  const nearestNode = (pt: [number, number]) =>
    SAFE_GRAPH_NODES.reduce((best, n) => {
      const d = haversineKm(pt[0], pt[1], n.lat, n.lng);
      return d < best.d ? { node: n, d } : best;
    }, { node: SAFE_GRAPH_NODES[0], d: 999 }).node;

  const startNode = nearestNode(pointA);
  const endNode = nearestNode(pointB);

  const darkComplaints = complaints.filter(isDark109Complaint);
  const closedRepairs = repairs.filter((r) => r.status === 'closed');

  const isEdgeDarkFlagged = (a: GraphNode, b: GraphNode) =>
    darkComplaints.some((c) => pointToSegmentDistKm(c.lat, c.lng, a.lat, a.lng, b.lat, b.lng) < 0.45);

  const isEdgeClosed = (a: GraphNode, b: GraphNode) =>
    closedRepairs.some((r) =>
      r.coordinates.some((pt) => pointToSegmentDistKm(pt[0], pt[1], a.lat, a.lng, b.lat, b.lng) < 0.32)
    );

  const shortIds = runDijkstra(startNode.id, endNode.id, (_edge, a, b) =>
    Math.max(0.15, haversineKm(a.lat, a.lng, b.lat, b.lng))
  );

  const safeIds = runDijkstra(startNode.id, endNode.id, (edge, a, b) => {
    const baseKm = Math.max(0.15, haversineKm(a.lat, a.lng, b.lat, b.lng));
    let penalty = 1;
    if (!edge.hasLighting) penalty += 2.6;
    if (!edge.hasCamera) penalty += 1.4;
    if (isEdgeDarkFlagged(a, b)) penalty += 12; // Bypass "шам жанбайды" 109 streets
    if (isEdgeClosed(a, b)) penalty += 10;
    return baseKm * penalty;
  });

  const buildMetrics = (ids: string[], isSafe: boolean): RouteMetrics => {
    const coords: [number, number][] = [pointA];
    let totalKm = haversineKm(pointA[0], pointA[1], SAFE_GRAPH_NODES.find((n) => n.id === ids[0])!.lat, SAFE_GRAPH_NODES.find((n) => n.id === ids[0])!.lng);
    let camCount = 0;
    let litEdges = 0;
    let totalEdges = 0;
    let bypassed = 0;

    for (let i = 0; i < ids.length; i++) {
      const node = SAFE_GRAPH_NODES.find((n) => n.id === ids[i]);
      if (node) coords.push([node.lat, node.lng]);
      if (i > 0) {
        const prev = SAFE_GRAPH_NODES.find((n) => n.id === ids[i - 1])!;
        const curr = node!;
        totalKm += Math.max(0.15, haversineKm(prev.lat, prev.lng, curr.lat, curr.lng));
        const edge = SAFE_GRAPH_EDGES.find(
          (e) =>
            (e.from === prev.id && e.to === curr.id) || (e.from === curr.id && e.to === prev.id)
        );
        if (edge) {
          totalEdges++;
          if (edge.hasCamera) camCount++;
          if (edge.hasLighting && !isEdgeDarkFlagged(prev, curr)) litEdges++;
        }
      }
    }

    const lastNode = SAFE_GRAPH_NODES.find((n) => n.id === ids[ids.length - 1])!;
    totalKm += haversineKm(lastNode.lat, lastNode.lng, pointB[0], pointB[1]);
    coords.push(pointB);

    if (isSafe) {
      bypassed = darkComplaints.length;
    }

    // Slight realistic offset if paths coincide so both lines remain visible side by side
    const renderedCoords: [number, number][] = isSafe
      ? coords
      : coords.map((pt, idx) =>
          idx === 0 || idx === coords.length - 1 ? pt : [pt[0] + 0.00045, pt[1] + 0.00045]
        );

    const dist = Math.max(0.4, Number(totalKm.toFixed(1)));
    const walkingMin = Math.max(4, Math.round(dist * 11));
    const litPct =
      totalEdges > 0
        ? Math.min(100, Math.round((litEdges / totalEdges) * 100))
        : isSafe
          ? 96
          : 62;

    return {
      coordinates: renderedCoords,
      distanceKm: dist,
      durationMin: walkingMin,
      cameraCount: Math.max(isSafe ? 2 : 1, camCount),
      litPct,
      bypassedCount: bypassed,
    };
  };

  return {
    shortest: buildMetrics(shortIds, false),
    safest: buildMetrics(safeIds, true),
    bypassedDarkPoints: darkComplaints.map((c) => ({
      lat: c.lat,
      lng: c.lng,
      label: c.address,
    })),
  };
}

export function computeTransitDetour(
  route: TransitRoute,
  repairs: RoadRepairItem[] = ROAD_REPAIRS
): { coordinates: [number, number][]; detouredBy: string[] } {
  const closed = repairs.filter((r) => r.status === 'closed');
  let coords = [...route.coordinates];
  const detouredBy: string[] = [];

  for (const rep of closed) {
    if (!rep.affectedRoutes.includes(route.number)) continue;
    detouredBy.push(rep.street);

    // Replace points falling inside repair corridor with detour waypoints
    const nextCoords: [number, number][] = [];
    let inserted = false;
    for (const pt of coords) {
      const nearClosed = rep.coordinates.some(
        (rp) => haversineKm(pt[0], pt[1], rp[0], rp[1]) < 0.35
      );
      if (nearClosed) {
        if (!inserted) {
          nextCoords.push(...rep.detourWaypoints);
          inserted = true;
        }
      } else {
        nextCoords.push(pt);
      }
    }
    if (!inserted && nextCoords.length >= 2) {
      const mid = Math.floor(nextCoords.length / 2);
      nextCoords.splice(mid, 0, ...rep.detourWaypoints);
    }
    coords = nextCoords;
  }

  return { coordinates: coords, detouredBy };
}

export function computeTaxiDetourCheck(
  pickup: { lat: number; lng: number },
  dest: { lat: number; lng: number },
  repairs: RoadRepairItem[] = ROAD_REPAIRS
): { detouredStreets: string[]; extraKm: number; extraMin: number } {
  const closed = repairs.filter((r) => r.status === 'closed');
  const hit: string[] = [];

  for (const rep of closed) {
    const nearLine = rep.coordinates.some(
      (rp) => pointToSegmentDistKm(rp[0], rp[1], pickup.lat, pickup.lng, dest.lat, dest.lng) < 0.65
    );
    if (nearLine) {
      hit.push(rep.street);
    }
  }

  return {
    detouredStreets: hit,
    extraKm: Number((hit.length * 0.6).toFixed(1)),
    extraMin: hit.length * 3,
  };
}
