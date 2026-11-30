import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PLACES, TOWNS } from '../data/goa-places.js';
import { distanceKm } from '../lib/places.js';
import { OFF_ROAD_KM, ROAD_CLASSES, formatDrive, routesFrom, snapToRoad, unpackRoads } from '../lib/roads.js';

const PACKED = JSON.parse(readFileSync(new URL('../data/goa-roads.json', import.meta.url), 'utf8'));
const GOA = unpackRoads(PACKED);
const at = Object.fromEntries([...TOWNS, ...PLACES].map((p) => [p.id, p.access ?? p]));
const drive = (from, to) => routesFrom(GOA, at[from])(at[to]);

const TRUNK = 0;
const TERTIARY = 6;
const ONE_WAY = 1;
// A square of roads about 1.1 km a side: a(west) to b(east) along the bottom, then up and round.
const X = 739000;
const Y = 152000;
const side = (code, x, y, dx, dy) => [code, 110, X + x, Y + y, dx, dy];
const point = (x, y) => ({ lng: (X + x) / 1e4, lat: (Y + y) / 1e4 });
const square = (bottom = TRUNK) => unpackRoads([
  side(bottom, 0, 0, 100, 0), side(TRUNK, 100, 0, 0, 100), side(TRUNK, 100, 100, -100, 0), side(TRUNK, 0, 100, 0, -100),
]);
const near = (a, b, e) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);

test('unpackRoads joins roads that share an end and keeps their shape', () => {
  const g = square();
  assert.equal(g.edges.length, 4);
  assert.equal(g.links.length, 4);
  assert.ok(g.links.every((l) => l.length === 2));
  assert.equal(g.edges[0].km, 1.1);
  near(g.edges[0].minutes, (1.1 / ROAD_CLASSES[0].kmh) * 60, 1e-9);
  assert.equal(square(TRUNK + ONE_WAY).links.flat().length, 7);
});

test('snapToRoad finds the nearest spot between the bends', () => {
  const snap = snapToRoad(square(), point(25, -10));
  assert.equal(snap.edge, 0);
  near(snap.share, 0.25, 0.001);
  near(snap.gapKm, 0.111, 0.002);
});

test('a route is the shortest way round, and its path joins up', () => {
  const trip = routesFrom(square(), point(50, 0))(point(100, 50));
  near(trip.km, 1.1, 0.01);
  const path = trip.path();
  for (const [i, p] of path.slice(1).entries()) assert.ok(distanceKm(path[i], p) < 1.2);
  near(distanceKm(path.at(-1), point(100, 50)), 0, 0.001);
});

test('a one-way road is only driven forwards', () => {
  const g = square(TRUNK + ONE_WAY);
  near(routesFrom(g, point(20, 0))(point(80, 0)).km, 0.66, 0.01);
  const back = routesFrom(g, point(80, 0))(point(20, 0));
  near(back.km, 4.4 - 0.66, 0.02);
  assert.ok(back.path().length >= 6);
  near(distanceKm(back.path()[1], point(80, 0)), 0, 0.001);
});

test('two points on the same stretch, and the same point twice', () => {
  const routes = routesFrom(square(), point(80, 0));
  near(routes(point(20, 0)).km, 0.66, 0.01);
  near(routes(point(80, 0)).km, 0, 0.001);
});

test('faster roads win over shorter slow ones', () => {
  // A 1.1 km lane against a 2 km detour on a trunk road.
  const g = unpackRoads([[TERTIARY, 200, X, Y, 100, 0], [TRUNK, 110, X, Y, 0, 50, 100, 0], [TRUNK, 60, X + 100, Y + 50, 0, -50]]);
  const trip = routesFrom(g, point(0, 0))(point(100, 0));
  near(trip.km, 1.7, 0.01);
});

test('no route when the start or the place is far from every road', () => {
  const off = { lat: 14, lng: 73 };
  assert.equal(routesFrom(square(), off), null);
  assert.equal(routesFrom(square(), point(0, 0))(off), null);
});

test('a loop road that starts and ends at one junction still routes', () => {
  const g = unpackRoads([side(TRUNK, 0, 0, 100, 0), [TRUNK, 300, X + 100, Y, 50, 50, 50, -50, -100, 0]]);
  const trip = routesFrom(g, point(150, 50))(point(0, 0));
  near(trip.km, 1.1 + 3 * 0.29, 0.1);
  for (const [i, p] of trip.path().slice(1).entries()) assert.ok(distanceKm(trip.path()[i], p) < 1.6);
});

test('formatDrive rounds to five minutes', () => {
  assert.equal(formatDrive(0), 'about 5 min');
  assert.equal(formatDrive(47), 'about 45 min');
  assert.equal(formatDrive(60), 'about 1 h');
  assert.equal(formatDrive(104), 'about 1 h 45 min');
  assert.equal(formatDrive(118), 'about 2 h');
});

test('the road data is well formed', () => {
  for (const [code, tens, x, y, ...steps] of PACKED) {
    assert.ok(Number.isInteger(code) && ROAD_CLASSES[code >> 1], 'class');
    assert.ok(tens > 0 && x > 736000 && x < 746000 && y > 148000 && y < 159000);
    assert.ok(steps.length >= 2 && steps.length % 2 === 0 && steps.every(Number.isInteger));
  }
});

test('every place and town is close to a road and reachable from every town, both ways', () => {
  for (const p of [...PLACES, ...TOWNS]) {
    const { gapKm } = snapToRoad(GOA, p.access ?? p);
    assert.ok(gapKm <= 1.1 && gapKm < OFF_ROAD_KM, `${p.id} is ${gapKm.toFixed(2)} km from a road`);
  }
  for (const town of TOWNS) {
    const routes = routesFrom(GOA, town);
    for (const p of PLACES) {
      const trip = routes(p.access ?? p);
      assert.ok(Number.isFinite(trip.km) && trip.km >= distanceKm(town, p.access ?? p) * 0.99, `${town.id} to ${p.id}`);
      assert.ok(trip.minutes > 0);
      assert.ok(distanceKm(trip.path().at(-1), p.access ?? p) <= 1.1);
    }
  }
  for (const p of PLACES) assert.ok(Number.isFinite(routesFrom(GOA, p.access ?? p)(TOWNS[0]).km), `${p.id} back`);
});

test('drawn paths are continuous and as long as the distance given', () => {
  for (const [from, to] of [['margao', 'palolem'], ['panaji', 'cavelossim'], ['mopa', 'arambol']]) {
    const trip = drive(from, to);
    const path = trip.path();
    const km = path.slice(1).reduce((sum, p, i) => sum + distanceKm(path[i], p), 0);
    assert.ok(Math.abs(km - trip.km) / trip.km < 0.05, `${from} to ${to}: drawn ${km.toFixed(1)}, said ${trip.km.toFixed(1)}`);
  }
});

test('known drives are within a sensible range', () => {
  for (const [from, to, low, high] of [['margao', 'palolem', 34, 42], ['panaji', 'old-goa', 8.5, 11.5], ['panaji', 'palolem', 64, 78], ['margao', 'dudhsagar', 36, 48]]) {
    const { km } = drive(from, to);
    assert.ok(km >= low && km <= high, `${from} to ${to}: ${km.toFixed(1)} km`);
  }
});
