import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  shouldShowPopup, suppressUntil, hasReadEnough, SUPPRESS_HOURS, DONE_HOURS, SMALL_SCREEN_WAIT_MS, SMALL_SCREEN_SCROLLS,
} from '../lib/popup.js';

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

test('hasReadEnough needs both the time and the scrolling', () => {
  const screenHeight = 800;
  const enough = { msOnPage: SMALL_SCREEN_WAIT_MS, scrollY: screenHeight * SMALL_SCREEN_SCROLLS, screenHeight };
  assert.equal(hasReadEnough(enough), true);
  assert.equal(hasReadEnough({ ...enough, msOnPage: enough.msOnPage - 1 }), false, 'too soon, e.g. a restored scroll position');
  assert.equal(hasReadEnough({ ...enough, scrollY: enough.scrollY - 1 }), false, 'still near the top');
  assert.equal(hasReadEnough({ ...enough, scrollY: -60 }), false, 'iOS overscroll');
  assert.equal(hasReadEnough({ msOnPage: 600000, scrollY: 0, screenHeight }), false, 'waiting alone is not enough');
});
