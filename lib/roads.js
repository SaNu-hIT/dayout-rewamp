// Road routes on the Goa map. Runs in the visitor's browser, so their position goes nowhere.
const DEGREES = 1e4; // must match scripts/goa-roads.mjs

/** Road classes in the packed data, with the average speed we assume on each. Estimates, no traffic. */
export const ROAD_CLASSES = [
  { id: 'trunk', kmh: 50 },
  { id: 'primary', kmh: 42 },
  { id: 'secondary', kmh: 36 },
  { id: 'tertiary', kmh: 30 },
  { id: 'local', kmh: 20 }, // the small roads up to a place
];

/** Further than this from any road, we do not offer a route. */
export const OFF_ROAD_KM = 5;
const WALK_KMH = 20; // the gap between a point and its road, usually a lane we do not have

// Local flat grid, in km; Goa is small enough for one scale.
const KM_LNG = 107.4;
const KM_LAT = 111.2;

/** Turns packed edges ([kind*2+oneway, length in 10 m, lng, lat, steps...]) into a graph. */
export function unpackRoads(packed) {
  const ids = new Map();
  const nodeAt = (p) => {
    const key = `${p.lng},${p.lat}`;
    if (!ids.has(key)) ids.set(key, ids.size);
    return ids.get(key);
  };
  const edges = packed.map(([code, tens, x, y, ...steps]) => {
    const points = [{ lng: x / DEGREES, lat: y / DEGREES }];
    let [px, py] = [x, y];
    for (let i = 0; i < steps.length; i += 2) {
      px += steps[i];
      py += steps[i + 1];
      points.push({ lng: px / DEGREES, lat: py / DEGREES });
    }
    const km = tens / 100;
    const { id, kmh } = ROAD_CLASSES[code >> 1];
    return { a: nodeAt(points[0]), b: nodeAt(points.at(-1)), points, km, minutes: (km / kmh) * 60, type: id, oneway: code % 2 === 1 };
  });
  const links = Array.from({ length: ids.size }, () => []);
  edges.forEach((e, i) => {
    links[e.a].push({ to: e.b, edge: i, forward: true });
    if (!e.oneway) links[e.b].push({ to: e.a, edge: i, forward: false });
  });
  return { edges, links };
}

/** The closest spot on any road: which edge, how far along it (0-1), and the gap in km. */
export function snapToRoad({ edges }, { lat, lng }) {
  let best = null;
  let bestSq = Infinity;
  edges.forEach((e, edge) => {
    for (let i = 1; i < e.points.length; i++) {
      const p = e.points[i - 1];
      const q = e.points[i];
      const dx = (q.lng - p.lng) * KM_LNG;
      const dy = (q.lat - p.lat) * KM_LAT;
      const tx = (lng - p.lng) * KM_LNG;
      const ty = (lat - p.lat) * KM_LAT;
      const t = Math.min(1, Math.max(0, (tx * dx + ty * dy) / (dx * dx + dy * dy)));
      const sq = (tx - dx * t) ** 2 + (ty - dy * t) ** 2;
      if (sq < bestSq) {
        bestSq = sq;
        best = { edge, segment: i, point: { lng: p.lng + (q.lng - p.lng) * t, lat: p.lat + (q.lat - p.lat) * t } };
      }
    }
  });
  const { points } = edges[best.edge];
  const along = [...points.slice(0, best.segment), best.point];
  return { ...best, gapKm: Math.sqrt(bestSq), share: Math.min(1, length(along) / length(points)) };
}

function length(points) {
  let km = 0;
  for (let i = 1; i < points.length; i++) km += Math.hypot((points[i].lng - points[i - 1].lng) * KM_LNG, (points[i].lat - points[i - 1].lat) * KM_LAT);
  return km;
}

/** Smallest-first queue of [minutes, node]. */
class Queue {
  items = [];

  push(item) {
    const { items } = this;
    let i = items.push(item) - 1;
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (items[up][0] <= items[i][0]) break;
      [items[up], items[i]] = [items[i], items[up]];
      i = up;
    }
  }

  pop() {
    const { items } = this;
    const top = items[0];
    const last = items.pop();
    if (items.length) {
      items[0] = last;
      for (let i = 0; ;) {
        let low = i;
        for (const child of [2 * i + 1, 2 * i + 2]) if (child < items.length && items[child][0] < items[low][0]) low = child;
        if (low === i) break;
        [items[low], items[i]] = [items[i], items[low]];
        i = low;
      }
    }
    return top;
  }
}

/**
 * Fastest routes from one point. Returns null when the point is nowhere near a road,
 * otherwise a function (point) => { km, minutes, path() } or null, where path() is the
 * points to draw, from the origin to the last spot on the road.
 */
export function routesFrom(graph, origin) {
  const start = snapToRoad(graph, origin);
  if (start.gapKm > OFF_ROAD_KM) return null;

  const { edges, links } = graph;
  const first = edges[start.edge];
  const minutes = new Array(links.length).fill(Infinity);
  const km = new Array(links.length).fill(Infinity);
  const via = new Array(links.length).fill(null); // the link that reached each node, null at the start edge
  const queue = new Queue();
  const begin = (node, share) => {
    if (first.minutes * share >= minutes[node]) return;
    minutes[node] = first.minutes * share;
    km[node] = first.km * share;
    queue.push([minutes[node], node]);
  };
  begin(first.b, 1 - start.share);
  if (!first.oneway) begin(first.a, start.share);
  while (queue.items.length) {
    const [at, node] = queue.pop();
    if (at > minutes[node]) continue;
    for (const link of links[node]) {
      const e = edges[link.edge];
      const total = at + e.minutes;
      if (total < minutes[link.to]) {
        minutes[link.to] = total;
        km[link.to] = km[node] + e.km;
        via[link.to] = { ...link, from: node };
        queue.push([total, link.to]);
      }
    }
  }

  /** The points from the origin to a node, along the roads that reached it. */
  const pathTo = (node) => {
    const hops = [];
    let at = node;
    for (; via[at]; at = via[at].from) hops.unshift(via[at]);
    const towardsEnd = at === first.b && (first.oneway || first.a !== first.b ? true : start.share >= 0.5);
    const lead = towardsEnd ? first.points.slice(start.segment) : first.points.slice(0, start.segment).reverse();
    const rest = hops.flatMap((hop) => {
      const { points } = edges[hop.edge];
      return (hop.forward ? points : [...points].reverse()).slice(1);
    });
    return [start.point, ...lead, ...rest];
  };

  return (point) => {
    const end = snapToRoad(graph, point);
    if (end.gapKm > OFF_ROAD_KM) return null;
    const last = edges[end.edge];
    const options = [
      { node: last.a, share: end.share, tail: () => last.points.slice(1, end.segment) },
      !last.oneway && { node: last.b, share: 1 - end.share, tail: () => last.points.slice(end.segment, -1).reverse() },
    ].filter(Boolean).map((o) => ({ ...o, minutes: minutes[o.node] + last.minutes * o.share, km: km[o.node] + last.km * o.share }));
    let best = options.reduce((x, y) => (y.minutes < x.minutes ? y : x));
    let path = () => [...pathTo(best.node), ...best.tail(), end.point];

    // Both on the same stretch of road: drive straight along it.
    const ahead = end.share - start.share;
    if (end.edge === start.edge && (ahead >= 0 || !first.oneway) && Math.abs(ahead) * first.minutes < best.minutes) {
      best = { minutes: Math.abs(ahead) * first.minutes, km: Math.abs(ahead) * first.km };
      const [from, to] = ahead >= 0 ? [start, end] : [end, start];
      const between = first.points.slice(from.segment, to.segment);
      path = () => [start.point, ...(ahead >= 0 ? between : [...between].reverse()), end.point];
    }
    const gaps = start.gapKm + end.gapKm;
    return {
      km: best.km + gaps,
      minutes: best.minutes + (gaps / WALK_KMH) * 60,
      path: () => [origin, ...path()],
    };
  };
}

/** "about 1 h 45 min", to the nearest five minutes. */
export function formatDrive(minutes) {
  const total = Math.max(5, Math.round(minutes / 5) * 5);
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  return `about ${[hours && `${hours} h`, rest && `${rest} min`].filter(Boolean).join(' ')}`;
}
