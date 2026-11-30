/**
 * Best places on the Goa map (/goa-map). To add one, copy a line and set:
 *   lat, lng  decimal degrees, inside the map (test/places.test.js checks this); then run
 *             node scripts/goa-roads.mjs so the place joins the road network
 *   type      'Beach' | 'Heritage' | 'Nature'
 *   season    { from, to } as months 1-12 (may wrap the year), or null for all year
 *   pick      true to rank it as a DayOut pick
 *   label     where the name goes if there is room: 'sea' (left, over water), 'left' or 'right' (over land)
 *   access    optional { lat, lng } where the road ends for cars, with `then`, how to go on from there
 *   img, alt  optional photo
 * Coordinates checked against OpenStreetMap, November 2026.
 */
const DRY = { from: 10, to: 3 };

export const PLACES = [
  { id: 'palolem', name: 'Palolem', type: 'Beach', lat: 15.0093, lng: 74.0242, season: DRY, pick: true, label: 'sea', blurb: 'A crescent bay with calm water, shacks and kayaks.', img: '/images/sunset-beach.jpg', alt: 'Sunset over a Goa beach with umbrellas on the sand' },
  { id: 'agonda', name: 'Agonda', type: 'Beach', lat: 15.0423, lng: 73.9865, season: DRY, pick: true, label: 'sea', blurb: 'Long, quiet sand with cottages behind the palms.' },
  { id: 'cabo-de-rama', name: 'Cabo de Rama Fort', type: 'Heritage', lat: 15.0874, lng: 73.9199, season: null, pick: true, label: 'sea', blurb: 'Fort ruins on a cliff, with the sea on three sides.' },
  { id: 'dudhsagar', name: 'Dudhsagar Falls', type: 'Nature', lat: 15.3156, lng: 74.3142, season: { from: 10, to: 5 }, pick: true, label: 'left', access: { lat: 15.3362, lng: 74.2444 }, then: 'then a jeep from Kulem', blurb: 'A tall four-step waterfall inside the forest.', img: '/images/beach-night.jpg', alt: 'Twin waterfalls pouring down a green cliff' },
  { id: 'old-goa', name: 'Old Goa churches', type: 'Heritage', lat: 15.5007, lng: 73.9117, season: null, pick: true, label: 'right', blurb: 'The Basilica of Bom Jesus and its great neighbours.' },
  { id: 'fontainhas', name: 'Fontainhas', type: 'Heritage', lat: 15.4967, lng: 73.8311, season: null, pick: true, label: 'right', blurb: 'Panaji’s old quarter of bright Portuguese houses.' },
  { id: 'arambol', name: 'Arambol', type: 'Beach', lat: 15.679, lng: 73.705, season: DRY, pick: true, label: 'sea', blurb: 'A long northern beach with a lake behind the rocks.' },
  { id: 'fort-aguada', name: 'Fort Aguada', type: 'Heritage', lat: 15.4924, lng: 73.7736, season: null, pick: true, label: 'sea', blurb: 'A sea fort and lighthouse above the Mandovi mouth.' },
  { id: 'tiracol', name: 'Tiracol Fort', type: 'Heritage', lat: 15.7214, lng: 73.6864, season: null, pick: false, label: 'sea', blurb: 'A small fort across the river, at the top of Goa.' },
  { id: 'chapora', name: 'Chapora Fort', type: 'Heritage', lat: 15.606, lng: 73.7363, season: null, pick: false, label: 'sea', blurb: 'Hilltop walls with a view over Vagator.' },
  { id: 'anjuna', name: 'Anjuna', type: 'Beach', lat: 15.5761, lng: 73.7402, season: DRY, pick: false, label: 'sea', blurb: 'Rocky coves, cafes and the flea market.' },
  { id: 'calangute', name: 'Calangute', type: 'Beach', lat: 15.5425, lng: 73.7556, season: DRY, pick: false, label: 'sea', blurb: 'The busiest beach, with every water sport.' },
  { id: 'salim-ali', name: 'Salim Ali sanctuary', type: 'Nature', lat: 15.5162, lng: 73.8543, season: DRY, pick: false, label: 'right', blurb: 'Mangrove birds, on foot or by boat.' },
  { id: 'mayem', name: 'Mayem Lake', type: 'Nature', lat: 15.5746, lng: 73.9415, season: null, pick: false, label: 'right', blurb: 'A quiet lake between green hills.' },
  { id: 'bogmalo', name: 'Bogmalo', type: 'Beach', lat: 15.3694, lng: 73.8341, season: DRY, pick: false, label: 'sea', blurb: 'A small bay a few minutes from the airport.' },
  { id: 'colva', name: 'Colva', type: 'Beach', lat: 15.2757, lng: 73.9137, season: DRY, pick: false, label: 'sea', blurb: 'Wide white sand, the main beach for Margao.' },
  { id: 'varca', name: 'Varca', type: 'Beach', lat: 15.2179, lng: 73.9301, season: DRY, pick: false, label: 'sea', blurb: 'Soft sand, fishing boats and few crowds.' },
  { id: 'cavelossim', name: 'Cavelossim', type: 'Beach', lat: 15.1712, lng: 73.9418, season: DRY, pick: false, label: 'sea', blurb: 'Where the Sal river runs down to the sea.' },
  { id: 'galgibaga', name: 'Galgibaga', type: 'Beach', lat: 14.966, lng: 74.0467, season: DRY, pick: false, label: 'sea', blurb: 'A turtle nesting beach. Keep it quiet and clean.' },
  { id: 'loutolim', name: 'Loutolim', type: 'Heritage', lat: 15.34, lng: 73.986, season: null, pick: false, label: 'right', blurb: 'Old Goan houses in a slow green village.' },
  { id: 'chandor', name: 'Chandor houses', type: 'Heritage', lat: 15.2612, lng: 74.0435, season: null, pick: false, label: 'right', blurb: 'Grand family homes from Portuguese Goa.' },
  { id: 'ponda', name: 'Ponda spice farms', type: 'Nature', lat: 15.4082, lng: 74.0238, season: DRY, pick: false, label: 'right', blurb: 'Walk through pepper, vanilla and cardamom.' },
  { id: 'netravali', name: 'Netravali', type: 'Nature', lat: 15.0942, lng: 74.2091, season: DRY, pick: false, label: 'left', blurb: 'Wildlife sanctuary with a bubbling lake and forest waterfalls.' },
  { id: 'cotigao', name: 'Cotigao', type: 'Nature', lat: 14.9612, lng: 74.1513, season: DRY, pick: false, label: 'right', blurb: 'Wildlife sanctuary in tall, quiet forest.' },
];

export const TYPES = [
  { id: 'Beach', label: 'Beaches' },
  { id: 'Heritage', label: 'Heritage' },
  { id: 'Nature', label: 'Nature' },
];

/** Starting points to choose from; `short` is the name on the map. */
export const TOWNS = [
  { id: 'margao', label: 'Margao station', short: 'Margao', lat: 15.2673, lng: 73.9703 },
  { id: 'airport', label: 'Dabolim airport', short: 'Dabolim', lat: 15.3806, lng: 73.8317 },
  { id: 'canacona', label: 'Canacona station', short: 'Canacona', lat: 15.0068, lng: 74.0395 },
  { id: 'ponda', label: 'Ponda', short: 'Ponda', lat: 15.401, lng: 74.0064 },
  { id: 'panaji', label: 'Panaji', short: 'Panaji', lat: 15.499, lng: 73.8282 },
  { id: 'mapusa', label: 'Mapusa', short: 'Mapusa', lat: 15.5909, lng: 73.8102 },
  { id: 'mopa', label: 'Mopa airport', short: 'Mopa', lat: 15.7367, lng: 73.869 },
];
