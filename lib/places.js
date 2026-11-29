// Logic for the Goa map: projection, distance, season and ranking. All pure; a
// visitor's position is only ever passed in here, in their own browser.

/** SVG viewBox of both maps. */
export const VIEW = { x: -120, y: -10, w: 820, h: 720 };

/**
 * The two maps. Equirectangular, with the two scales matched at 15° N so distances look even.
 * One map of all Goa would put phone pins on top of each other.
 */
export const REGIONS = {
  north: { id: 'north', label: 'North', lng: 73.653, lat: 15.762, perLng: 1640, perLat: 1700 },
  south: { id: 'south', label: 'South', lng: 73.78, lat: 15.44, perLng: 1200, perLat: 1240 },
};

const ZUARI_LAT = 15.43; // the river between North and South Goa

/** The half of Goa a point is in. */
export function regionOf({ lat }) {
  return lat > ZUARI_LAT ? REGIONS.north : REGIONS.south;
}

/** Map units in one kilometre, for the distance rings. */
export function unitsPerKm(region) {
  return region.perLat / 111.2;
}

/** Beyond this from every place, distances from the visitor stop being useful. */
export const FAR_KM = 100;

const EARTH_DIAMETER_KM = 12742;
const rad = (deg) => (deg * Math.PI) / 180;

/** Whether a value is a usable { lat, lng }. */
export function isPoint(p) {
  return Number.isFinite(p?.lat) && Number.isFinite(p?.lng) && Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180;
}

/** Position in viewBox units on a region's map. */
export function toMap({ lat, lng }, region) {
  if (!isPoint({ lat, lng })) throw new TypeError(`Expected a lat/lng point, got ${lat}, ${lng}`);
  return { x: (lng - region.lng) * region.perLng, y: (region.lat - lat) * region.perLat };
}

/** Position as CSS percentages of the map box. */
export function toPercent(point, region) {
  const { x, y } = toMap(point, region);
  return {
    left: `${(((x - VIEW.x) / VIEW.w) * 100).toFixed(2)}%`,
    top: `${(((y - VIEW.y) / VIEW.h) * 100).toFixed(2)}%`,
  };
}

/** Whether a point falls inside a region's map. */
export function onMap(point, region) {
  const { x, y } = toMap(point, region);
  return x >= VIEW.x && x <= VIEW.x + VIEW.w && y >= VIEW.y && y <= VIEW.y + VIEW.h;
}

// The part of the map that every screen shows (phones crop the open sea on the left).
const EDGE = { left: VIEW.x + 164, right: VIEW.x + VIEW.w - 40, top: VIEW.y + 40, bottom: VIEW.y + VIEW.h - 40 };
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

/**
 * Where to draw an arrow for a point off the map: CSS percentages, degrees clockwise from north,
 * and whether its label has to sit on the left to stay inside the map.
 */
export function edgeArrow(point, region) {
  const { x, y } = toMap(point, region);
  const ex = clamp(x, EDGE.left, EDGE.right);
  const ey = clamp(y, EDGE.top, EDGE.bottom);
  const angle = (Math.atan2(x - ex, ey - y) * 180) / Math.PI;
  return {
    left: `${(((ex - VIEW.x) / VIEW.w) * 100).toFixed(2)}%`,
    top: `${(((ey - VIEW.y) / VIEW.h) * 100).toFixed(2)}%`,
    angle: Math.round(angle),
    labelLeft: ex > VIEW.x + VIEW.w * 0.7,
  };
}

/** Straight-line (great circle) distance in km. */
export function distanceKm(a, b) {
  if (!isPoint(a) || !isPoint(b)) throw new TypeError('distanceKm expects two lat/lng points');
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2
    + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return EARTH_DIAMETER_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Km from a point to the closest place. */
export function nearestKm(point, places) {
  return Math.min(...places.map((p) => distanceKm(point, p)));
}

/** Whether `month` (1-12) is in season. A null season means all year; an unknown month is never out of season. */
export function inSeason(season, month) {
  if (!season || month === null) return true;
  const { from, to } = season;
  return from <= to ? month >= from && month <= to : month >= from || month <= to;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "Oct–Mar", or "All year". */
export function seasonLabel(season) {
  return season ? `${MONTHS[season.from - 1]}–${MONTHS[season.to - 1]}` : 'All year';
}

/**
 * Places in visiting order, each with `rank` and `km` (null without an origin).
 * 'best': DayOut picks in season, then anything in season, then the rest; closest
 * first within each. 'near': closest first. Ties keep the data order.
 */
export function rankPlaces(places, { origin = null, sort = 'best', month = null, type = null } = {}) {
  const group = (p) => {
    if (sort !== 'best') return 0;
    if (!inSeason(p.season, month)) return 2;
    return p.pick ? 0 : 1;
  };
  return places
    .filter((p) => !type || p.type === type)
    .map((p) => ({ ...p, km: origin ? distanceKm(origin, p) : null }))
    .sort((a, b) => group(a) - group(b) || (origin ? a.km - b.km : 0))
    .map((p, i) => ({ ...p, rank: i + 1 }));
}

/** "4.2 km" under ten, whole km above. */
export function formatKm(km) {
  return `${km < 9.95 ? km.toFixed(1) : Math.round(km)} km`;
}

/** "15.009° N, 74.024° E". */
export function formatCoord({ lat, lng }) {
  const part = (v, pos, neg) => `${Math.abs(v).toFixed(3)}° ${v < 0 ? neg : pos}`;
  return `${part(lat, 'N', 'S')}, ${part(lng, 'E', 'W')}`;
}

/** Google Maps directions to a place. The visitor's own position is never put in the link. */
export function directionsUrl({ lat, lng }) {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}

/** What a browser geolocation failure means for the visitor. Code 1 is a refusal. */
export function locationFailure(code) {
  return code === 1 ? 'off' : 'failed';
}

/** Where a found position puts the visitor: on a map, just off both, or too far for distances to help. */
export function classifyPosition(point, places) {
  if (Object.values(REGIONS).some((region) => onMap(point, region))) return 'here';
  return nearestKm(point, places) <= FAR_KM ? 'offMap' : 'far';
}
