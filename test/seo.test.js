import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BUSINESS, GOOGLE_REVIEWS, OPENING_HOURS, SITE_URL } from '../data/business.js';
import { EXPERIENCES } from '../data/experiences.js';
import * as SEO from '../data/seo.js';
import { CONTACT } from '../data/swell.js';
import { relatedPackages } from '../lib/packages.js';
import { businessSchema, jsonLd, packageMeta, pageMeta, websiteSchema } from '../lib/seo.js';
import nextConfig from '../next.config.mjs';

const PAGES = [...Object.values(SEO).map(pageMeta), ...EXPERIENCES.map(packageMeta)];

/** Width and height from a JPEG's start-of-frame marker. */
function jpegSize(buf) {
  assert.equal(buf.readUInt16BE(0), 0xffd8, 'is a JPEG');
  for (let i = 2; i < buf.length; i += 2 + buf.readUInt16BE(i + 2)) {
    if (buf[i + 1] >= 0xc0 && buf[i + 1] <= 0xc2) return { width: buf.readUInt16BE(i + 7), height: buf.readUInt16BE(i + 5) };
  }
  throw new Error('no size in JPEG');
}

test('every page has its own title, description and address, short enough for search', () => {
  for (const pick of [(m) => m.title.absolute, (m) => m.description, (m) => m.alternates.canonical]) {
    assert.equal(new Set(PAGES.map(pick)).size, PAGES.length);
  }
  for (const m of PAGES) {
    const title = m.title.absolute;
    assert.ok(title.length <= 65, `${title} is ${title.length}`);
    assert.ok(title.includes('DayOut Holidays'), title);
    assert.ok(m.description.length >= 100 && m.description.length <= 165, `${title} description is ${m.description.length}`);
    assert.ok(m.alternates.canonical.startsWith('/'));
    assert.doesNotMatch(title + m.description, /undefined|\[|NaN/);
  }
});

test('share cards repeat the page, and their images are the size they claim', () => {
  for (const m of PAGES) {
    assert.equal(m.openGraph.title, m.title.absolute);
    assert.equal(m.openGraph.url, m.alternates.canonical);
    assert.equal(m.twitter.description, m.description);
    const [{ url, width, height, alt }] = m.openGraph.images;
    const file = readFileSync(new URL(`../public${url}`, import.meta.url));
    assert.deepEqual(jpegSize(file), { width, height }, url);
    assert.ok(file.length < 300 * 1024, `${url} is light enough for WhatsApp previews`);
    assert.ok(alt);
  }
});

test('jsonLd cannot close its script tag', () => {
  const json = jsonLd({ a: '</script><b>' });
  assert.doesNotMatch(json, /</);
  assert.deepEqual(JSON.parse(json), { a: '</script><b>' });
});

test('businessSchema has what Google requires and no ratings of ourselves', () => {
  const b = businessSchema();
  assert.equal(b['@type'], 'TravelAgency');
  assert.equal(b.name, BUSINESS.name);
  assert.match(b.telephone, /^\+91\d{10}$/);
  assert.equal(b.address.postalCode, '683503');
  for (const v of [b.geo.latitude, b.geo.longitude]) assert.ok(String(v).split('.')[1].length >= 5, 'five decimals');
  assert.doesNotMatch(jsonLd(b), /aggregateRating|"review"|TollFree/);
});

test('opening hours cover each day once, and search reads what visitors read', () => {
  const spec = businessSchema().openingHoursSpecification;
  const days = spec.flatMap((h) => h.dayOfWeek);
  assert.equal(days.length, 7);
  assert.equal(new Set(days).size, 7);
  for (const d of days) assert.match(d, /^(Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day$/);
  const clock = (t) => `${Number(t.slice(0, 2)) % 12 || 12}${t.slice(2)} ${t < '12:00' ? 'am' : 'pm'}`;
  spec.forEach((h, i) => {
    assert.equal(h['@type'], 'OpeningHoursSpecification');
    assert.equal(OPENING_HOURS[i].time, h.opens === h.closes ? 'Closed' : `${clock(h.opens)} – ${clock(h.closes)}`);
  });
  assert.deepEqual(OPENING_HOURS.map((h) => [h.days, h.time]), [['Mon – Sat', '10:30 am – 7:30 pm'], ['Sunday', 'Closed']]);
});

test('the privacy page gives the office address, which has the postcode search reads', () => {
  const page = readFileSync(new URL('../app/privacy/page.js', import.meta.url), 'utf8');
  assert.match(page, /We are based at \{CONTACT\.address\}/);
  assert.doesNotMatch(page, /\b6\d{5}\b/, 'no postcode typed by hand');
  assert.ok(CONTACT.address.endsWith(BUSINESS.postalCode));
});

test('websiteSchema names the site at its root', () => {
  const w = websiteSchema();
  assert.equal(w.url, `${SITE_URL}/`);
  assert.equal(w.name, 'DayOut Holidays');
});

test('the review figures are real numbers with a Google link', () => {
  assert.ok(Number(GOOGLE_REVIEWS.rating) > 0 && Number(GOOGLE_REVIEWS.rating) <= 5);
  assert.ok(Number.isInteger(GOOGLE_REVIEWS.count));
  assert.equal(new URL(GOOGLE_REVIEWS.url).origin, 'https://www.google.com');
});

test('relatedPackages puts the same kind first and leaves itself out', () => {
  const r = relatedPackages(EXPERIENCES, 'couples-package');
  assert.equal(r.length, 3);
  assert.equal(r[0].slug, 'family-package');
  assert.ok(r.every((p) => p.slug !== 'couples-package'));
  assert.deepEqual(relatedPackages(EXPERIENCES, 'nope'), []);
  assert.deepEqual(relatedPackages([EXPERIENCES[0]], EXPERIENCES[0].slug), []);
});

test('relatedPackages links to every package from some other one', () => {
  const linked = new Set(EXPERIENCES.flatMap((e) => relatedPackages(EXPERIENCES, e.slug).map((p) => p.slug)));
  assert.equal(linked.size, EXPERIENCES.length);
});

test('www goes to the bare domain for good, and nothing else redirects', async () => {
  const [www, ...rest] = await nextConfig.redirects();
  assert.deepEqual(rest, []);
  assert.deepEqual(www.has, [{ type: 'host', value: 'www.dayoutholidays.com' }]);
  assert.equal(www.destination, `${SITE_URL}/:path*`);
  assert.equal(www.permanent, true);
});
