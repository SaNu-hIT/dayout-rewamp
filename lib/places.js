// Logic for the Goa map: distance, season and ranking. All pure; a
// visitor's position is only ever passed in here, in their own browser.

/** The two halves of Goa, with the box the map shows for each, in map units (lib/camera.js). */
export const REGIONS = {
  north: { id: 'north', label: 'North', box: [20, 20, 560, 520] },
  south: { id: 'south', label: 'South', box: [200, 520, 1140, 1440] },
};

/** The area the map covers, in degrees. */
export const BOUNDS = { west: 73.65, east: 74.36, south: 14.88, north: 15.82 };

const ZUARI_LAT = 15.43; // the river between North and South Goa

/** The half of Goa a point is in. */
export function regionOf({ lat }) {
  return lat > ZUARI_LAT ? REGIONS.north : REGIONS.south;
}

/** Beyond this from every place, distances from the visitor stop being useful. */
export const FAR_KM = 100;

const EARTH_DIAMETER_KM = 12742;
const rad = (deg) => (deg * Math.PI) / 180;

/** Whether a value is a usable { lat, lng }. */
export function isPoint(p) {
  return Number.isFinite(p?.lat) && Number.isFinite(p?.lng) && Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180;
}

/** Whether a point is in the area the map covers. */
export function onMap({ lat, lng }) {
  return lat >= BOUNDS.south && lat <= BOUNDS.north && lng >= BOUNDS.west && lng <= BOUNDS.east;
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
 * Places in visiting order, each with `rank` and `km`. `kmTo` gives the distance to a place;
 * without it there is no starting point and km is null.
 * 'best': DayOut picks in season, then anything in season, then the rest; closest
 * first within each. 'near': closest first. Ties keep the data order.
 */
export function rankPlaces(places, { kmTo = null, sort = 'best', month = null, type = null } = {}) {
  const group = (p) => {
    if (sort !== 'best') return 0;
    if (!inSeason(p.season, month)) return 2;
    return p.pick ? 0 : 1;
  };
  return places
    .filter((p) => !type || p.type === type)
    .map((p) => ({ ...p, km: kmTo ? kmTo(p) : null }))
    .sort((a, b) => group(a) - group(b) || (kmTo ? a.km - b.km : 0))
    .map((p, i) => ({ ...p, rank: i + 1 }));
}

/** "4.2 km" under ten, whole km above. */
export function formatKm(km) {
  return `${km < 9.95 ? km.toFixed(1) : Math.round(km)} km`;
}

/** Google Maps directions to a place. The visitor's own position is never put in the link. */
export function directionsUrl({ lat, lng }) {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}

/** What a browser geolocation failure means for the visitor. Code 1 is a refusal. */
export function locationFailure(code) {
  return code === 1 ? 'off' : 'failed';
}

/** Where a found position puts the visitor: on the map, just off it, or too far for distances to help. */
export function classifyPosition(point, places) {
  if (onMap(point)) return 'here';
  return nearestKm(point, places) <= FAR_KM ? 'offMap' : 'far';
}
