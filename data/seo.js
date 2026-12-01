import { GOOGLE_REVIEWS } from './business.js';

// What search results and shared links show. Titles stay under 65 characters and
// descriptions under 160, so Google has no reason to cut them.

const reviews = `${GOOGLE_REVIEWS.rating} from ${Math.floor(GOOGLE_REVIEWS.count / 100) * 100}+ Google reviews`;

export const HOME_META = {
  title: 'DayOut Holidays: Tour Packages from Kochi, Kerala',
  description: `Kochi travel agency rated ${reviews}. Goa, Kerala, Kashmir and Ladakh trips for couples, families and college groups.`,
  path: '/',
  image: '/images/og/home.jpg',
  alt: 'Waves rolling on to a beach, seen from above',
};

export const NORTH_META = {
  title: 'North India Tour Packages from Kochi | DayOut Holidays',
  description: 'Ladakh, Kashmir, Spiti, Sikkim, Rajasthan and the Golden Triangle. North India trips planned end to end by our team in Kochi, Kerala.',
  path: '/north',
  image: '/images/og/north.jpg',
  alt: 'Snow-covered Himalayan peaks',
};

export const SOUTH_META = {
  title: 'Goa, Kerala & South India Tour Packages | DayOut Holidays',
  description: 'Goa, Gokarna, Hampi, Coorg, Munnar, Alleppey houseboats, Pondicherry and the Andamans. South India trips planned end to end from Kochi.',
  path: '/south',
  image: '/images/og/south.jpg',
  alt: 'The sea at Kanyakumari',
};

export const ABOUT_META = {
  title: 'About DayOut Holidays, Travel Agency in Kochi',
  description: `A Kochi travel agency rated ${reviews}. Meet the team and see how we plan trips across India, from Himalayan passes to backwaters.`,
  path: '/about',
  image: '/images/og/about.jpg',
  alt: 'Chinese fishing nets at Fort Kochi',
};

export const CONTACT_META = {
  title: 'Contact DayOut Holidays, Kochi: Call or WhatsApp',
  description: 'Call or WhatsApp +91 88489 65352, or send a trip request. Our office is at Paikayil Plaza, GAIL Road, North Kalamassery, Kochi.',
  path: '/contact',
  image: '/images/og/contact.jpg',
  alt: 'Houseboat on the Kerala backwaters',
};

export const MAP_META = {
  title: 'Goa Map: Best Places Near You | DayOut Holidays',
  description: 'The best beaches, forts, waterfalls and forests in North and South Goa on one map, with the road and drive time to each from where you are.',
  path: '/goa-map',
  image: '/images/og/goa-map.jpg',
  alt: 'Sunset over a beach lined with water villas',
};
