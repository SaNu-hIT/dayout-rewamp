import { GOOGLE_REVIEWS } from './business.js';

// Shared content for the North and South route pages.

// Google reviews, quoted word for word.
export const REVIEWS = [
  { name: 'Albert Baby', quote: 'Very good service and full time supportive. They made our trip into an unforgettable experience.' },
  { name: 'Anandhu S', quote: 'Dayout holidays surprised me with the arrangements of our trips like hotel, rental scooter, and guides.' },
  { name: 'Sneha Soman', quote: 'We recently returned from our second trip to Goa with dayout holidays and it was just as amazing as the first!' },
];

// Figures from the current site.
export const STATS = [
  { value: '50K+', label: 'Happy travellers' },
  { value: GOOGLE_REVIEWS.rating, unit: '/5', label: 'Google rating' },
  { value: '200+', label: 'Curated escapes' },
  { value: '24/7', label: 'On WhatsApp' },
];

export const CANCELLATION = {
  q: 'What is the cancellation policy?',
  a: 'Advance payments are non-refundable. Full terms are on our Terms of Service page.',
};
