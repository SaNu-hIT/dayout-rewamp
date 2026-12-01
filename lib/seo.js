import { BUSINESS, OPENING_HOURS, SITE_URL } from '../data/business.js';

const OG_SIZE = { width: 1200, height: 630 };

/** JSON for a script tag: "<" is escaped so the data can never close the tag early. */
export function jsonLd(data) {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

/** Metadata for one page. Next replaces nested objects whole, so every page carries its full set. */
export function pageMeta({ title, description, path, image, alt }) {
  const images = [{ url: image, ...OG_SIZE, alt }];
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: path },
    openGraph: { type: 'website', locale: 'en_IN', siteName: BUSINESS.name, title, description, url: path, images },
    twitter: { card: 'summary_large_image', site: '@dayout_holidays', creator: '@dayout_holidays', title, description, images },
  };
}

export function packageMeta(exp) {
  return pageMeta({
    title: `${exp.searchName}, ${exp.duration.split(',')[0]} from ${exp.price} | ${BUSINESS.name}`,
    description: `${exp.searchName}: ${exp.duration} from ${exp.price} per ${exp.unit}, with ${exp.included.join(', ').toLowerCase()}. Planned from Kochi.`,
    path: `/experiences/${exp.slug}`,
    image: `/images/og/${exp.slug}.jpg`,
    alt: exp.alt,
  });
}

/**
 * The agency, once for the whole site. No review or rating markup: Google does not
 * allow a business to mark up reviews of itself.
 */
export function businessSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'TravelAgency',
    '@id': `${SITE_URL}/#agency`,
    name: BUSINESS.name,
    alternateName: 'DayOut',
    description: 'Travel agency in Kochi, Kerala, planning trips across North and South India.',
    url: SITE_URL,
    telephone: BUSINESS.telephone,
    email: BUSINESS.email,
    address: {
      '@type': 'PostalAddress',
      streetAddress: BUSINESS.street,
      addressLocality: BUSINESS.locality,
      addressRegion: BUSINESS.region,
      postalCode: BUSINESS.postalCode,
      addressCountry: 'IN',
    },
    geo: { '@type': 'GeoCoordinates', latitude: BUSINESS.lat, longitude: BUSINESS.lng },
    openingHoursSpecification: OPENING_HOURS.map(({ dayOfWeek, opens, closes }) => ({
      '@type': 'OpeningHoursSpecification', dayOfWeek, opens, closes,
    })),
    logo: { '@type': 'ImageObject', url: `${SITE_URL}/images/brand/dayout-logo-1024.png`, width: 1024, height: 1024 },
    image: `${SITE_URL}/images/og/home.jpg`,
    priceRange: '₹₹',
    areaServed: { '@type': 'Country', name: 'India' },
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: BUSINESS.telephone,
      contactType: 'customer support',
      availableLanguage: ['English', 'Hindi', 'Malayalam'],
    },
    sameAs: BUSINESS.sameAs,
  };
}

/** Home page only: tells Google which name to show above the address. */
export function websiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    name: BUSINESS.name,
    alternateName: ['DayOut', 'dayoutholidays.com'],
    url: `${SITE_URL}/`,
  };
}
