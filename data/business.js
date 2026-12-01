import { CONTACT } from './swell.js';

// One source for the facts search engines read. Address, position and hours match the Google listing.
export const SITE_URL = 'https://dayoutholidays.com';

export const BUSINESS = {
  name: 'DayOut Holidays',
  telephone: '+918848965352',
  email: CONTACT.email,
  street: '1st Floor, Paikayil Plaza, GAIL Road, Near Kalamassery, HMT Colony, North Kalamassery',
  locality: 'Kalamassery',
  region: 'Kerala',
  postalCode: '683503',
  lat: 10.0578172,
  lng: 76.346599,
  sameAs: [CONTACT.instagram, CONTACT.facebook],
};

// Read from the Google listing on 1 December 2026. Update both together.
export const GOOGLE_REVIEWS = {
  rating: '4.9',
  count: 905,
  url: 'https://www.google.com/maps?cid=514669578044725318',
};

// `days` and `time` are what visitors read; the rest is the same thing for search engines.
export const OPENING_HOURS = [
  {
    days: 'Mon – Sat', time: '10:30 am – 7:30 pm',
    dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], opens: '10:30', closes: '19:30',
  },
  // Google reads 00:00 to 00:00 as closed all day.
  { days: 'Sunday', time: 'Closed', dayOfWeek: ['Sunday'], opens: '00:00', closes: '00:00' },
];
