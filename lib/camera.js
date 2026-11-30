// Geometry of the Goa map: projection, camera (zoom and position) and which labels fit. All pure.
// A camera is { x, y, k }: the map point at the middle of the screen, and screen px per map unit.
import { isPoint } from './places.js';

export const ZOOM_MIN = 0.2;
export const ZOOM_MAX = 3.2;
const FIT_MAX = 1.5;
const PAN = { left: -100, right: 1250, top: -50, bottom: 1560 };

const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

/** Map units of a point. Equirectangular, with the two scales matched at 15° N so distances look even. */
export function toWorld({ lat, lng }) {
  if (!isPoint({ lat, lng })) throw new TypeError(`Expected a lat/lng point, got ${lat}, ${lng}`);
  return { x: (lng - 73.653) * 1640, y: (15.762 - lat) * 1700 };
}

/** SVG path through lat/lng points. */
export function worldPath(points) {
  return points.map((p, i) => {
    const { x, y } = toWorld(p);
    return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join('');
}

/** The [left, top, right, bottom] box around map points. */
export function boxAround(points) {
  if (!points.length) throw new RangeError('Need at least one point');
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

/** Camera that shows a box on a screen of [width, height], clear of [top, right, bottom, left] px of controls. */
export function fitBox([left, top, right, bottom], [width, height], [padTop, padRight, padBottom, padLeft]) {
  const k = clamp(Math.min(
    (width - padLeft - padRight) / Math.max(1, right - left),
    (height - padTop - padBottom) / Math.max(1, bottom - top),
  ), ZOOM_MIN, FIT_MAX);
  return {
    k,
    x: (left + right) / 2 + (padRight - padLeft) / 2 / k,
    y: (top + bottom) / 2 + (padBottom - padTop) / 2 / k,
  };
}

const within = ({ k, x, y }) => ({ k, x: clamp(x, PAN.left, PAN.right), y: clamp(y, PAN.top, PAN.bottom) });

/** Zooms by a factor, keeping the map point under [x, y] (px, default the middle) where it is. */
export function zoomBy(cam, factor, [width, height], at = [width / 2, height / 2]) {
  const k = clamp(cam.k * factor, ZOOM_MIN, ZOOM_MAX);
  const dx = at[0] - width / 2;
  const dy = at[1] - height / 2;
  return within({ k, x: cam.x + dx / cam.k - dx / k, y: cam.y + dy / cam.k - dy / k });
}

/** Moves the map by px on screen. */
export function panBy(cam, dx, dy) {
  return within({ ...cam, x: cam.x - dx / cam.k, y: cam.y - dy / cam.k });
}

/** The camera part of the way (0-1) from one to another, slowing to a stop. */
export function between(from, to, share) {
  const e = 1 - (1 - share) ** 3;
  return {
    x: from.x + (to.x - from.x) * e,
    y: from.y + (to.y - from.y) * e,
    k: from.k * (to.k / from.k) ** e,
  };
}

/** Screen px of a map point. */
export function toScreen({ x, y }, cam, [width, height]) {
  return { x: (x - cam.x) * cam.k + width / 2, y: (y - cam.y) * cam.k + height / 2 };
}

/** SVG viewBox of what the camera shows. */
export function viewBox(cam, [width, height]) {
  return [cam.x - width / 2 / cam.k, cam.y - height / 2 / cam.k, width / cam.k, height / cam.k].map((n) => n.toFixed(2)).join(' ');
}

const CHAR_PX = 7.4; // widest average at the pin name size
const NAMES_FROM = 0.42; // further out than this only the selected pin is named

/**
 * What to draw over the map and where, in px. Pins that would overlap a more important one
 * become dots; names are placed where they cover no pin, road, control or other name.
 *   pins     { id, name, label, x, y } in map units, most important first
 *   towns    { id, short, x, y }
 *   origin   map point or null, route map points or [], blocked [l, t, r, b] px boxes of controls
 */
export function layoutMap({ pins, towns, origin, route, selectedId, cam, size, blocked }) {
  const [width, height] = size;
  const taken = [...blocked];
  const free = ([l, t, r, b]) => !taken.some((o) => l < o[2] && r > o[0] && t < o[3] && b > o[1]);
  const inView = ({ x, y }) => x > -20 && x < width + 20 && y > -20 && y < height + 20;

  const you = origin && toScreen(origin, cam, size);
  if (you) taken.push([you.x - 24, you.y - 14, you.x + 24, you.y + 40]);

  const order = [...pins.filter((p) => p.id === selectedId), ...pins.filter((p) => p.id !== selectedId)];
  const spots = order.flatMap((pin) => {
    const at = toScreen(pin, cam, size);
    if (!inView(at)) return [];
    const selected = pin.id === selectedId;
    const r = selected ? 18 : 14;
    const box = [at.x - r, at.y - r, at.x + r, at.y + r];
    const full = selected || free(box);
    if (full) taken.push(box);
    return [{ pin, ...at, r, selected, full }];
  });

  const line = route.map((p) => toScreen(p, cam, size));
  for (let i = 1; i < line.length; i++) {
    const steps = Math.max(1, Math.ceil(Math.hypot(line[i].x - line[i - 1].x, line[i].y - line[i - 1].y) / 8));
    for (let j = 1; j <= steps; j++) {
      const p = { x: line[i - 1].x + ((line[i].x - line[i - 1].x) * j) / steps, y: line[i - 1].y + ((line[i].y - line[i - 1].y) * j) / steps };
      if (inView(p)) taken.push([p.x - 4, p.y - 4, p.x + 4, p.y + 4]);
    }
  }

  const placed = spots.map(({ pin, x, y, r, selected, full }) => {
    const w = pin.name.length * CHAR_PX + (selected ? 18 : 4);
    let name = null;
    if (full && (selected || cam.k > NAMES_FROM)) {
      const sides = pin.label === 'right' ? ['right', 'left'] : ['left', 'right'];
      for (const side of sides) {
        const l = side === 'right' ? x + r + 5 : x - r - 5 - w;
        const box = [l, y - 12, l + w, y + 12];
        if (l > 4 && l + w < width - 4 && free(box)) {
          taken.push(box);
          name = { x: l, y, overSea: !selected && side === 'left' && pin.label === 'sea' };
          break;
        }
      }
      if (selected && !name) { // always named, above the pin or below it
        const l = clamp(x - w / 2, 6, Math.max(6, width - w - 6));
        const boxAt = (middle) => [l, middle - 13, l + w, middle + 13];
        const [first, second] = y > 60 ? [y - 34, y + 34] : [y + 34, y - 34];
        const middle = !free(boxAt(first)) && free(boxAt(second)) ? second : first;
        taken.push(boxAt(middle));
        name = { x: l, y: middle, overSea: false };
      }
    }
    return { id: pin.id, x, y, selected, full, name };
  });

  const names = towns.flatMap((t) => {
    const at = toScreen(t, cam, size);
    const half = t.short.length * 3.6 + 2;
    const box = [at.x - half, at.y - 9, at.x + half, at.y + 9];
    if (!inView(at) || !free(box)) return [];
    taken.push(box);
    return [{ id: t.id, text: t.short, ...at }];
  });

  return { pins: placed, towns: names, you };
}
