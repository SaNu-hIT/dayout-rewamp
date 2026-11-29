/**
 * Best places on the Goa map (/goa-map). To add one, copy a line and set:
 *   lat, lng  decimal degrees, inside the map (test/places.test.js checks this)
 *   type      'Beach' | 'Heritage' | 'Nature'
 *   season    { from, to } as months 1-12 (may wrap the year), or null for all year
 *   pick      true to rank it as a DayOut pick
 *   label     where the name sits: 'sea' (left, over water), 'left' or 'right' (over land)
 *   img, alt  optional photo
 * Coordinates checked against OpenStreetMap, November 2026.
 */
const DRY = { from: 10, to: 3 };

export const PLACES = [
  { id: 'palolem', name: 'Palolem', type: 'Beach', lat: 15.0093, lng: 74.0242, season: DRY, pick: true, label: 'sea', blurb: 'A crescent bay with calm water, shacks and kayaks.', img: '/images/sunset-beach.jpg', alt: 'Sunset over a Goa beach with umbrellas on the sand' },
  { id: 'agonda', name: 'Agonda', type: 'Beach', lat: 15.0423, lng: 73.9865, season: DRY, pick: true, label: 'sea', blurb: 'Long, quiet sand with cottages behind the palms.' },
  { id: 'cabo-de-rama', name: 'Cabo de Rama Fort', type: 'Heritage', lat: 15.0874, lng: 73.9199, season: null, pick: true, label: 'sea', blurb: 'Fort ruins on a cliff, with the sea on three sides.' },
  { id: 'dudhsagar', name: 'Dudhsagar Falls', type: 'Nature', lat: 15.3156, lng: 74.3142, season: { from: 10, to: 5 }, pick: true, label: 'left', blurb: 'A tall four-step waterfall inside the forest.', img: '/images/beach-night.jpg', alt: 'Twin waterfalls pouring down a green cliff' },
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

/** Starting points for visitors who are elsewhere or keep location off. */
export const TOWNS = [
  { id: 'margao', label: 'Margao station', lat: 15.2673, lng: 73.9703 },
  { id: 'airport', label: 'Dabolim airport', lat: 15.3806, lng: 73.8317 },
  { id: 'canacona', label: 'Canacona station', lat: 15.0068, lng: 74.0395 },
  { id: 'ponda', label: 'Ponda', lat: 15.401, lng: 74.0064 },
];
