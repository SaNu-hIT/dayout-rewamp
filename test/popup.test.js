import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shouldShowPopup, suppressUntil, SUPPRESS_HOURS, DONE_HOURS } from '../lib/popup.js';

const HOUR = 3600000;
const NOW = Date.UTC(2026, 10, 29, 12, 0, 0);

test('shouldShowPopup opens for a first visit', () => {
  assert.equal(shouldShowPopup('/', null, NOW), true);
  assert.equal(shouldShowPopup('/north', null, NOW), true);
});

test('shouldShowPopup never opens on the contact page, which has its own form', () => {
  assert.equal(shouldShowPopup('/contact', null, NOW), false);
});

test('shouldShowPopup stays away for 24 hours after being shown', () => {
  const shown = suppressUntil(NOW);
  assert.equal(shouldShowPopup('/', shown, NOW + 1), false);
  assert.equal(shouldShowPopup('/', shown, NOW + SUPPRESS_HOURS * HOUR - 1), false);
  assert.equal(shouldShowPopup('/', shown, NOW + SUPPRESS_HOURS * HOUR), true);
});

test('shouldShowPopup stays away for 30 days after a lead is sent', () => {
  const sent = suppressUntil(NOW, { sent: true });
  assert.equal(shouldShowPopup('/', sent, NOW + 29 * 24 * HOUR), false);
  assert.equal(shouldShowPopup('/', sent, NOW + DONE_HOURS * HOUR), true);
});

test('shouldShowPopup treats an unreadable stored value as never shown', () => {
  assert.equal(shouldShowPopup('/', 'garbage', NOW), true);
  assert.equal(shouldShowPopup('/', '', NOW), true);
});

test('shouldShowPopup keeps honouring values stored by the previous release', () => {
  // The old popup stored Date.now() on show, and now + 720h on a sent lead.
  assert.equal(shouldShowPopup('/', String(NOW - 2 * HOUR), NOW), false);
  assert.equal(shouldShowPopup('/', String(NOW + 720 * HOUR), NOW + 10 * 24 * HOUR), false);
});
