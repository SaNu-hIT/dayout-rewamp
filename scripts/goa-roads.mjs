// Builds data/goa-roads.json, the road network behind the routes on /goa-map.
// Run by hand when places change or to refresh the roads: node scripts/goa-roads.mjs
// Source: OpenStreetMap through the Overpass API (ODbL, credited under the map).
// To reuse downloads, pass two saved Overpass replies: node scripts/goa-roads.mjs main.json local.json
import { readFile, writeFile } from 'node:fs/promises';
import { PLACES, TOWNS } from '../data/goa-places.js';
import { distanceKm } from '../lib/places.js';
import { ROAD_CLASSES } from '../lib/roads.js';

const OVERPASS = 'https://overpass-api.de/api/interpreter';
const BOX = '14.88,73.65,15.82,74.36';
const SIMPLIFY_M = 25;
const DEGREES = 1e4; // coordinates are kept to 1/10,000 of a degree, about 11 m
const WALK_COST = 4; // reaching a road on foot counts four times its length, so a place joins a road close by
const SPUR_MAX_KM = 8;

const STOPS = [...PLACES.map((p) => p.access ?? p), ...TOWNS];

async function overpass(body) {
  const reply = await fetch(OVERPASS, { method: 'POST', body: new URLSearchParams({ data: `[out:json][timeout:180];(${body});out body geom;` }) });
  if (!reply.ok) throw new Error(`Overpass answered ${reply.status}`);
  return reply.json();
}

async function load() {
  const saved = process.argv.slice(2);
  if (saved.length === 2) return Promise.all(saved.map(async (file) => JSON.parse(await readFile(file, 'utf8'))));
  const main = await overpass(`way["highway"~"^(trunk|primary|secondary|tertiary)(_link)?$"](${BOX});`);
  const local = await overpass(STOPS
    .map((p) => `way["highway"~"^(unclassified|residential|service|living_street|track|road)$"](around:4500,${p.lat},${p.lng});`).join(''));
  return [main, local];
}

const toPoint = ({ lat, lon }) => ({ lat, lng: lon });

/** Cuts ways into edges at their junctions: { a, b, points, km, type, oneway }. */
function cut(ways, uses) {
  const edges = [];
  for (const way of ways) {
    const { highway, oneway, junction } = way.tags;
    const type = highway.replace('_link', '');
    const kind = ROAD_CLASSES.findIndex((c) => c.id === type);
    let nodes = way.nodes;
    let points = way.geometry.map(toPoint);
    if (oneway === '-1') {
      nodes = [...nodes].reverse();
      points = [...points].reverse();
    }
    const single = ['yes', 'true', '1', '-1'].includes(oneway) || junction === 'roundabout';
    let from = 0;
    for (let i = 1; i < nodes.length; i++) {
      if (uses.get(nodes[i]) < 2 && i < nodes.length - 1) continue;
      const part = points.slice(from, i + 1);
      const km = part.slice(1).reduce((sum, p, k) => sum + distanceKm(part[k], p), 0);
      edges.push({ a: nodes[from], b: nodes[i], points: part, km, kind: kind < 0 ? ROAD_CLASSES.length - 1 : kind, rough: type === 'track' ? 1.5 : 1, oneway: single });
      from = i;
    }
  }
  return edges;
}

function countUses(ways) {
  const uses = new Map();
  for (const { nodes } of ways) {
    for (const n of nodes) uses.set(n, (uses.get(n) ?? 0) + 1);
    for (const n of [nodes[0], nodes.at(-1)]) uses.set(n, uses.get(n) + 1);
  }
  return uses;
}

function reach(start, next) {
  const seen = new Set([start]);
  const todo = [start];
  while (todo.length) for (const n of next.get(todo.pop()) ?? []) if (!seen.has(n)) { seen.add(n); todo.push(n); }
  return seen;
}

/** Nodes that can be driven to and from `start`. */
function connected(edges, start) {
  const out = new Map();
  const back = new Map();
  const add = (map, from, to) => map.set(from, [...(map.get(from) ?? []), to]);
  for (const e of edges) {
    add(out, e.a, e.b);
    add(back, e.b, e.a);
    if (!e.oneway) {
      add(out, e.b, e.a);
      add(back, e.a, e.b);
    }
  }
  const backward = reach(start, back);
  return new Set([...reach(start, out)].filter((n) => backward.has(n)));
}

/** The small roads that join a stop to the main network, as edges (driven both ways). */
function spur(stop, local, core, position) {
  const cost = new Map();
  const via = new Map();
  const open = new Set();
  for (const [node, p] of position) {
    const km = distanceKm(stop, p);
    if (km > 4) continue;
    cost.set(node, km * WALK_COST);
    open.add(node);
  }
  const next = new Map();
  for (const e of local) for (const [from, to] of [[e.a, e.b], [e.b, e.a]]) next.set(from, [...(next.get(from) ?? []), [to, e]]);
  while (open.size) {
    let node = null;
    for (const n of open) if (node === null || cost.get(n) < cost.get(node)) node = n;
    open.delete(node);
    if (core.has(node)) {
      const path = [];
      for (let n = node; via.has(n); n = via.get(n)[0]) path.push(via.get(n)[1]);
      return path.reduce((sum, e) => sum + e.km, 0) <= SPUR_MAX_KM ? path : [];
    }
    for (const [to, e] of next.get(node) ?? []) {
      const total = cost.get(node) + e.km * e.rough;
      if (total < (cost.get(to) ?? Infinity)) {
        cost.set(to, total);
        via.set(to, [node, e]);
        open.add(to);
      }
    }
  }
  return [];
}

/** Ramer-Douglas-Peucker, in metres. */
function simplify(points, limit) {
  if (points.length < 3) return points;
  const flat = (p) => [p.lng * 107400, p.lat * 111200];
  const [ax, ay] = flat(points[0]);
  const [bx, by] = flat(points.at(-1));
  const length = Math.hypot(bx - ax, by - ay);
  let far = 0;
  let at = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = flat(points[i]);
    const off = length ? Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / length : Math.hypot(x - ax, y - ay);
    if (off > far) [far, at] = [off, i];
  }
  if (far <= limit) return [points[0], points.at(-1)];
  return [...simplify(points.slice(0, at + 1), limit).slice(0, -1), ...simplify(points.slice(at), limit)];
}

/** One edge as numbers: kind and direction, length in 10 m, first point, then steps. */
function pack(e) {
  const grid = simplify(e.points, SIMPLIFY_M).map((p) => [Math.round(p.lng * DEGREES), Math.round(p.lat * DEGREES)]);
  const steps = grid.slice(1).map(([x, y], i) => [x - grid[i][0], y - grid[i][1]]).filter(([x, y]) => x || y);
  return steps.length ? [e.kind * 2 + (e.oneway ? 1 : 0), Math.max(1, Math.round(e.km * 100)), ...grid[0], ...steps.flat()] : null;
}

const ways = (reply) => reply.elements.filter((e) => e.type === 'way');
const [mainReply, localReply] = await load();
const mainWays = ways(mainReply);
const localWays = ways(localReply);
const uses = countUses([...mainWays, ...localWays]);
const main = cut(mainWays, uses);
const local = cut(localWays, uses);

const position = new Map();
for (const e of [...main, ...local]) {
  position.set(e.a, e.points[0]);
  position.set(e.b, e.points.at(-1));
}
const nearest = (stop, nodes) => [...nodes].reduce((best, n) => (distanceKm(stop, position.get(n)) < distanceKm(stop, position.get(best)) ? n : best));
const core = connected(main, nearest(TOWNS[0], main.map((e) => e.a)));
const spurs = new Set(STOPS.flatMap((stop) => spur(stop, local, core, position)));
const kept = [...main.filter((e) => core.has(e.a) && core.has(e.b)), ...[...spurs].map((e) => ({ ...e, oneway: false }))];

const packed = kept.map(pack).filter(Boolean);
await writeFile(new URL('../data/goa-roads.json', import.meta.url), `${JSON.stringify(packed).replaceAll('],[', '],\n[')}\n`);
console.log(`${packed.length} roads, ${Math.round(kept.reduce((sum, e) => sum + e.km, 0))} km, ${spurs.size} small ones`);
