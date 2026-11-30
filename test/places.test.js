import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLACES, TOWNS, TYPES } from '../data/goa-places.js';
import { COAST, HIGHWAY, NORTH_COAST, NORTH_HIGHWAY, NORTH_RIVERS, RIVERS } from '../data/goa-map.js';
import {
  BOUNDS, FAR_KM, REGIONS, regionOf, isPoint, onMap, distanceKm, nearestKm, inSeason, seasonLabel,
  rankPlaces, formatKm, directionsUrl, locationFailure, classifyPosition,
} from '../lib/places.js';

const MARGAO = { lat: 15.2673, lng: 73.9703 };
const { north: NORTH, south: SOUTH } = REGIONS;
const BELAGAVI = { lat: 15.85, lng: 74.5 };
const KOCHI = { lat: 9.93, lng: 76.27 };
const PANAJI = { lat: 15.4989, lng: 73.8278 };
const fromPoint = (origin) => (p) => distanceKm(origin, p);
const NOV = 11;
const JUL = 7;

test('every place is complete, unique and on the map', () => {
  const types = new Set(TYPES.map((t) => t.id));
  assert.equal(new Set(PLACES.map((p) => p.id)).size, PLACES.length, 'ids are unique');
  for (const p of PLACES) {
    assert.ok(isPoint(p) && onMap(p), `${p.id} is on the map`);
    assert.ok(types.has(p.type), `${p.id} type`);
    assert.ok(['sea', 'left', 'right'].includes(p.label), `${p.id} label`);
    assert.ok(p.name && p.blurb, `${p.id} text`);
    assert.equal(typeof p.pick, 'boolean', `${p.id} pick`);
    assert.equal(Boolean(p.access), Boolean(p.then), `${p.id} needs both where the road ends and how to go on`);
    if (p.access) assert.ok(isPoint(p.access) && onMap(p.access), `${p.id} access`);
    assert.equal(Boolean(p.img), Boolean(p.alt), `${p.id} photo needs alt text`);
    if (p.season) for (const m of [p.season.from, p.season.to]) assert.ok(Number.isInteger(m) && m >= 1 && m <= 12, `${p.id} season`);
  }
  assert.ok(TOWNS.every((t) => onMap(t) && t.label && t.short), 'towns are on the map');
});

test('each half has every type of place, so a filter never empties a map', () => {
  for (const region of Object.values(REGIONS)) {
    for (const type of TYPES) {
      assert.ok(PLACES.some((p) => p.type === type.id && regionOf(p) === region), `${type.id} in ${region.label}`);
    }
  }
});

test('regionOf splits Goa at the Zuari', () => {
  assert.equal(regionOf(PANAJI), NORTH);
  assert.equal(regionOf(MARGAO), SOUTH);
  assert.equal(regionOf({ lat: 15.431, lng: 73.9 }), NORTH);
  assert.equal(regionOf({ lat: 15.43, lng: 73.9 }), SOUTH);
});

/** Ray casting against the land polygon the map draws. */
function onLand({ lat, lng }) {
  const poly = [...NORTH_COAST, ...COAST, [75, 14.8], [75, 15.9]];
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if ((yi > lat) !== (yj > lat) && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

test('places and towns sit on drawn land or within 600 m of the shore', () => {
  for (const p of [...PLACES, ...TOWNS]) {
    const shore = Math.min(...[...NORTH_COAST, ...COAST].map(([lng, lat]) => distanceKm(p, { lat, lng })));
    const beside = onLand({ lat: p.lat, lng: p.lng + 0.006 });
    assert.ok(onLand(p) || beside || shore < 0.6, `${p.id} is in the sea`);
  }
});

test('map shapes are longitude/latitude points and the coast runs the full height', () => {
  for (const [lng, lat] of [...NORTH_COAST, ...COAST, ...NORTH_RIVERS.flat(), ...RIVERS.flat(), ...NORTH_HIGHWAY, ...HIGHWAY]) assert.ok(isPoint({ lat, lng }) && lng > 73 && lng < 75);
  const lats = [...NORTH_COAST, ...COAST].map(([, lat]) => lat);
  assert.ok(Math.max(...lats) >= BOUNDS.north - 0.1 && Math.min(...lats) <= BOUNDS.south + 0.05);
  const [endLng, endLat] = NORTH_COAST.at(-1);
  assert.ok(distanceKm({ lat: endLat, lng: endLng }, { lat: COAST[0][1], lng: COAST[0][0] }) < 2, 'the two coasts join');
});

test('isPoint rejects missing, non-numeric and out-of-range values', () => {
  assert.equal(isPoint(MARGAO), true);
  for (const bad of [null, undefined, {}, { lat: '15', lng: 74 }, { lat: NaN, lng: 74 }, { lat: 91, lng: 0 }, { lat: 0, lng: 181 }]) {
    assert.equal(isPoint(bad), false);
  }
});

test('onMap is true inside the map only', () => {
  for (const p of [MARGAO, PANAJI]) assert.equal(onMap(p), true);
  for (const p of [BELAGAVI, KOCHI, { lat: 15.3, lng: 73.5 }]) assert.equal(onMap(p), false);
});

test('distanceKm matches known distances', () => {
  assert.equal(distanceKm(MARGAO, MARGAO), 0);
  assert.ok(Math.abs(distanceKm({ lat: 0, lng: 0 }, { lat: 1, lng: 0 }) - 111.2) < 0.1);
  assert.ok(Math.abs(distanceKm(MARGAO, { lat: 15.0093, lng: 74.0242 }) - 29.3) < 0.3);
  assert.ok(distanceKm({ lat: 0, lng: 0 }, { lat: 0, lng: 180 }) > 20000, 'antipodes stay finite');
  assert.throws(() => distanceKm(MARGAO, {}), TypeError);
});

test('inSeason handles plain, wrapping, all-year and unknown months', () => {
  assert.equal(inSeason({ from: 4, to: 6 }, 5), true);
  assert.equal(inSeason({ from: 4, to: 6 }, 7), false);
  assert.equal(inSeason({ from: 10, to: 3 }, 12), true);
  assert.equal(inSeason({ from: 10, to: 3 }, 3), true);
  assert.equal(inSeason({ from: 10, to: 3 }, 4), false);
  assert.equal(inSeason(null, JUL), true);
  assert.equal(inSeason({ from: 10, to: 3 }, null), true);
});

test('seasonLabel names the months', () => {
  assert.equal(seasonLabel({ from: 10, to: 3 }), 'Oct–Mar');
  assert.equal(seasonLabel(null), 'All year');
});

test('rankPlaces best: picks in season come first, closest at the top', () => {
  const r = rankPlaces(PLACES, { kmTo: fromPoint(MARGAO), month: NOV });
  const picks = r.slice(0, PLACES.filter((p) => p.pick).length);
  assert.deepEqual(picks.slice(0, 3).map((p) => p.id), ['cabo-de-rama', 'agonda', 'old-goa']);
  assert.ok(picks.every((p) => p.pick) && r.slice(picks.length).every((p) => !p.pick));
  assert.deepEqual(picks.map((p) => p.km), picks.map((p) => p.km).sort((a, b) => a - b));
  assert.equal(rankPlaces(PLACES, { kmTo: fromPoint(PANAJI), month: NOV })[0].id, 'fontainhas');
  assert.deepEqual(r.map((p) => p.rank), PLACES.map((_, i) => i + 1));
});

test('rankPlaces best: out-of-season picks fall to the end in the monsoon', () => {
  const r = rankPlaces(PLACES, { kmTo: fromPoint(MARGAO), month: JUL });
  assert.equal(r[0].id, 'cabo-de-rama');
  const firstOut = r.findIndex((p) => !inSeason(p.season, JUL));
  assert.ok(r.slice(firstOut).every((p) => !inSeason(p.season, JUL)));
});

test('rankPlaces near: distance only', () => {
  const kms = rankPlaces(PLACES, { kmTo: fromPoint(MARGAO), sort: 'near', month: JUL }).map((p) => p.km);
  assert.deepEqual(kms, [...kms].sort((a, b) => a - b));
});

test('rankPlaces orders by whatever distance it is given', () => {
  const road = { palolem: 5, agonda: 9, colva: 1 };
  const r = rankPlaces(PLACES.filter((p) => p.id in road), { kmTo: (p) => road[p.id], month: NOV });
  assert.deepEqual(r.map((p) => [p.id, p.km]), [['palolem', 5], ['agonda', 9], ['colva', 1]]);
});

test('rankPlaces without an origin keeps data order inside each group and has no km', () => {
  const r = rankPlaces(PLACES);
  assert.deepEqual(r.map((p) => p.id), PLACES.map((p) => p.id));
  assert.ok(r.every((p) => p.km === null));
});

test('rankPlaces filters by type, re-ranks from 1, and leaves the data alone', () => {
  const r = rankPlaces(PLACES, { type: 'Heritage' });
  assert.deepEqual(r.map((p) => p.rank), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.ok(r.every((p) => p.type === 'Heritage'));
  assert.deepEqual(rankPlaces([], { kmTo: fromPoint(MARGAO) }), []);
  assert.ok(PLACES.every((p) => !('rank' in p)));
});

test('formatKm', () => {
  assert.equal(formatKm(0), '0.0 km');
  assert.equal(formatKm(4.24), '4.2 km');
  assert.equal(formatKm(9.97), '10 km');
  assert.equal(formatKm(31.6), '32 km');
});

test('directionsUrl holds the destination only', () => {
  const url = new URL(directionsUrl(PLACES[0]));
  assert.equal(url.origin, 'https://www.google.com');
  assert.equal(url.searchParams.get('destination'), '15.0093,74.0242');
  assert.equal(url.searchParams.get('origin'), null);
});

test('locationFailure tells a refusal from a failure', () => {
  assert.equal(locationFailure(1), 'off');
  assert.equal(locationFailure(2), 'failed');
  assert.equal(locationFailure(3), 'failed');
});

test('classifyPosition: on the map, just off it, or far away', () => {
  assert.equal(classifyPosition(MARGAO, PLACES), 'here');
  assert.equal(classifyPosition(PANAJI, PLACES), 'here');
  assert.equal(classifyPosition(BELAGAVI, PLACES), 'offMap');
  assert.equal(classifyPosition(KOCHI, PLACES), 'far');
  assert.ok(nearestKm(KOCHI, PLACES) > FAR_KM);
});
