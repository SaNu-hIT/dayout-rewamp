import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLACES, TOWNS } from '../data/goa-places.js';
import { REGIONS, regionOf } from '../lib/places.js';
import {
  ZOOM_MAX, ZOOM_MIN, between, boxAround, fitBox, layoutMap, panBy, toScreen, toWorld, viewBox, worldPath, zoomBy,
} from '../lib/camera.js';

const PHONE = [360, 310];
const PAD = [34, 46, 84, 46];
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);

test('toWorld projects from the map corner and rejects bad points', () => {
  const corner = toWorld({ lat: 15.762, lng: 73.653 });
  near(corner.x, 0);
  near(corner.y, 0);
  const east = toWorld({ lat: 15.662, lng: 73.753 });
  near(east.x, 164);
  near(east.y, 170);
  assert.throws(() => toWorld({ lat: NaN, lng: 73 }), TypeError);
});

test('worldPath draws a line through points', () => {
  assert.equal(worldPath([{ lat: 15.762, lng: 73.653 }, { lat: 15.662, lng: 73.753 }]), 'M0.0 0.0L164.0 170.0');
  assert.equal(worldPath([]), '');
});

test('each half shows all of its places, clear of the controls', () => {
  for (const size of [PHONE, [320, 260], [760, 800]]) {
    for (const region of Object.values(REGIONS)) {
      const cam = fitBox(region.box, size, PAD);
      for (const p of PLACES.filter((q) => regionOf(q) === region)) {
        const { x, y } = toScreen(toWorld(p), cam, size);
        assert.ok(x > 0 && x < size[0] && y > 0 && y < size[1], `${p.id} at ${size}`);
      }
    }
  }
});

test('fitBox centres a box in the space left by the padding, within the zoom limits', () => {
  const cam = fitBox([0, 0, 100, 100], [400, 400], [100, 0, 0, 0]);
  assert.equal(cam.k, 1.5, 'never closer than the fit limit');
  const middle = toScreen({ x: 50, y: 50 }, cam, [400, 400]);
  near(middle.x, 200);
  near(middle.y, 250);
  assert.equal(fitBox([0, 0, 1e6, 10], PHONE, PAD).k, ZOOM_MIN);
  assert.equal(fitBox([5, 5, 5, 5], PHONE, PAD).k, 1.5, 'a single point');
  assert.equal(fitBox([0, 0, 10, 10], [80, 60], PAD).k, ZOOM_MIN, 'no room left');
});

test('boxAround bounds points and needs one', () => {
  assert.deepEqual(boxAround([{ x: 3, y: 9 }, { x: -1, y: 4 }]), [-1, 4, 3, 9]);
  assert.throws(() => boxAround([]), RangeError);
});

test('zoomBy keeps the point under the fingers still and stops at the limits', () => {
  const cam = { x: 400, y: 500, k: 0.5 };
  const at = [100, 80];
  const world = { x: cam.x + (at[0] - 180) / cam.k, y: cam.y + (at[1] - 155) / cam.k };
  const moved = toScreen(world, zoomBy(cam, 1.7, PHONE, at), PHONE);
  near(moved.x, 100);
  near(moved.y, 80);
  assert.equal(zoomBy(cam, 100, PHONE).k, ZOOM_MAX);
  assert.equal(zoomBy(cam, 0.001, PHONE).k, ZOOM_MIN);
  assert.deepEqual([zoomBy(cam, 1.7, PHONE).x, zoomBy(cam, 1.7, PHONE).y], [400, 500], 'the middle by default');
});

test('panBy follows the finger and cannot lose the map', () => {
  assert.deepEqual(panBy({ x: 400, y: 500, k: 0.5 }, 10, -20), { x: 380, y: 540, k: 0.5 });
  const far = panBy({ x: 400, y: 500, k: 0.5 }, 1e6, 1e6);
  assert.ok(far.x === -100 && far.y === -50);
});

test('between starts and ends exactly and zooms evenly', () => {
  const a = { x: 0, y: 0, k: 0.25 };
  const b = { x: 100, y: 50, k: 1 };
  assert.deepEqual(between(a, b, 0), a);
  assert.deepEqual(between(a, b, 1), b);
  const half = between(a, b, 0.5);
  assert.ok(half.x > 50 && half.x < 100 && half.k > 0.25 && half.k < 1);
});

test('viewBox is what the screen shows', () => {
  assert.equal(viewBox({ x: 100, y: 100, k: 2 }, [200, 100]), '50.00 75.00 100.00 50.00');
});

const pin = (id, x, y, label = 'right') => ({ id, name: id, label, x, y });
const BASE = { towns: [], origin: null, route: [], selectedId: null, cam: { x: 150, y: 150, k: 1 }, size: [300, 300], blocked: [] };
const only = (layout, id) => layout.pins.find((p) => p.id === id);

test('layoutMap: overlapping pins become dots, the selected one never does', () => {
  const pins = [pin('first', 150, 150), pin('second', 160, 150)];
  const plain = layoutMap({ ...BASE, pins });
  assert.ok(only(plain, 'first').full && !only(plain, 'second').full);
  assert.equal(only(plain, 'second').name, null, 'a dot has no name');
  const picked = layoutMap({ ...BASE, pins, selectedId: 'second' });
  assert.ok(only(picked, 'second').full && !only(picked, 'first').full);
});

test('layoutMap: a pin under a control becomes a dot', () => {
  const pins = [pin('under', 150, 150)];
  const blocked = [[160, 140, 200, 180]];
  assert.equal(only(layoutMap({ ...BASE, pins, blocked }), 'under').full, false);
  assert.equal(only(layoutMap({ ...BASE, pins, blocked, selectedId: 'under' }), 'under').full, true, 'the selected one stays');
});

test('layoutMap: pins off the screen are left out', () => {
  assert.deepEqual(layoutMap({ ...BASE, pins: [pin('away', 900, 150)] }).pins, []);
});

test('layoutMap: names avoid controls and the road, and switch side', () => {
  const clear = only(layoutMap({ ...BASE, pins: [pin('abc', 150, 150)] }), 'abc');
  assert.ok(clear.name.x > 150);
  const blocked = only(layoutMap({ ...BASE, pins: [pin('abc', 150, 150)], blocked: [[165, 140, 300, 160]] }), 'abc');
  assert.ok(blocked.name.x < 150);
  const road = only(layoutMap({ ...BASE, pins: [pin('abc', 150, 150)], route: [{ x: 150, y: 150 }, { x: 290, y: 150 }] }), 'abc');
  assert.ok(road.name.x < 150);
  const shut = layoutMap({ ...BASE, pins: [pin('abc', 150, 150)], blocked: [[165, 140, 300, 160], [0, 140, 135, 160]] });
  assert.equal(only(shut, 'abc').name, null);
  const kept = only(layoutMap({ ...BASE, pins: [pin('abc', 150, 150)], selectedId: 'abc', blocked: [[165, 140, 300, 160], [0, 140, 135, 160]] }), 'abc');
  assert.ok(kept.name.y < 150, 'the selected pin is named above instead');
  const below = only(layoutMap({ ...BASE, pins: [pin('abc', 150, 150)], selectedId: 'abc', blocked: [[165, 140, 300, 160], [0, 140, 135, 160], [0, 100, 300, 125]] }), 'abc');
  assert.ok(below.name.y > 150, 'or below when that is taken too');
});

test('layoutMap: sea names sit left over water; far out only the selected pin is named', () => {
  assert.equal(only(layoutMap({ ...BASE, pins: [pin('abc', 150, 150, 'sea')] }), 'abc').name.overSea, true);
  assert.equal(only(layoutMap({ ...BASE, pins: [pin('abc', 150, 150, 'left')] }), 'abc').name.overSea, false);
  const far = { ...BASE, cam: { x: 150, y: 150, k: 0.3 } };
  assert.equal(only(layoutMap({ ...far, pins: [pin('abc', 150, 150)] }), 'abc').name, null);
  assert.ok(only(layoutMap({ ...far, pins: [pin('abc', 150, 150)], selectedId: 'abc' }), 'abc').name);
});

test('layoutMap: towns give way to pins and names, and the visitor is placed', () => {
  const towns = [{ id: 't', short: 'Town', x: 150, y: 150 }, { id: 'u', short: 'Free', x: 60, y: 60 }];
  const layout = layoutMap({ ...BASE, pins: [pin('abc', 150, 150)], towns, origin: { x: 200, y: 250 } });
  assert.deepEqual(layout.towns.map((t) => t.id), ['u']);
  assert.deepEqual(layout.you, { x: 200, y: 250 });
});

test('layoutMap: no two names overlap on real places at any zoom', () => {
  const pins = PLACES.map((p) => ({ ...p, ...toWorld(p) }));
  const towns = TOWNS.map((t) => ({ ...t, ...toWorld(t) }));
  for (const k of [0.21, 0.5, 0.8, 1.5]) {
    const { pins: out } = layoutMap({ ...BASE, pins, towns, size: [760, 800], cam: { x: 400, y: 450, k }, selectedId: 'fontainhas' });
    const boxes = out.filter((p) => p.name).map((p) => [p.name.x, p.name.y - 12, p.name.x + PLACES.find((q) => q.id === p.id).name.length * 7.4, p.name.y + 12]);
    for (const [i, a] of boxes.entries()) for (const b of boxes.slice(i + 1)) {
      assert.ok(a[0] >= b[2] || a[2] <= b[0] || a[1] >= b[3] || a[3] <= b[1]);
    }
  }
});
