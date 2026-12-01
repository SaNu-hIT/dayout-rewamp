import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import manifest from '../app/manifest.js';
import { businessSchema } from '../lib/seo.js';
import { SITE_URL } from '../data/business.js';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root));

/** Width and height from a PNG's IHDR chunk. */
function pngSize(buf) {
  assert.equal(buf.toString('latin1', 1, 4), 'PNG', 'is a PNG');
  return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
}

test('site icons are square PNGs, and the search icon is larger than 48 px', () => {
  assert.deepEqual(pngSize(read('app/icon.png')), [192, 192]);
  assert.deepEqual(pngSize(read('app/apple-icon.png')), [180, 180]);
});

test('favicon.ico holds 16, 32 and 48 px images', () => {
  const ico = read('app/favicon.ico');
  assert.deepEqual([ico.readUInt16LE(0), ico.readUInt16LE(2)], [0, 1], 'is an icon file');
  const entries = Array.from({ length: ico.readUInt16LE(4) }, (_, i) => 6 + i * 16);
  assert.deepEqual(entries.map((e) => ico[e]), [16, 32, 48]);
  for (const e of entries) {
    const size = ico.readUInt32LE(e + 8);
    const start = ico.readUInt32LE(e + 12);
    assert.deepEqual(pngSize(ico.subarray(start, start + size)), [ico[e], ico[e]]);
  }
});

test('manifest icons exist at the sizes it claims, with a maskable one', () => {
  const { icons } = manifest();
  for (const { src, sizes, type } of icons) {
    assert.equal(type, 'image/png');
    assert.equal(pngSize(read(`public${src}`)).join('x'), sizes, src);
  }
  assert.ok(icons.some((i) => i.purpose === 'maskable'));
});

test('the schema logo file exists at the size it claims', () => {
  const { logo } = businessSchema();
  assert.ok(logo.url.startsWith(`${SITE_URL}/`));
  assert.deepEqual(pngSize(read(`public${new URL(logo.url).pathname}`)), [logo.width, logo.height]);
});

test('the logo is a plain SVG with no scripts or outside links', () => {
  const svg = read('public/images/brand/dayout-logo.svg').toString();
  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="8 8 1018 318">/);
  assert.doesNotMatch(svg, /<script|href=|\son\w+=/i);
});
