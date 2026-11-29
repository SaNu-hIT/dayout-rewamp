import { ROUTES } from '../data/swell.js';

const HOUR_MS = 3600000;

/** How long the enquiry popup stays away after it has been shown. */
export const SUPPRESS_HOURS = 24;

/** After a sent enquiry the popup stays away this long instead. */
export const DONE_HOURS = SUPPRESS_HOURS * 30;

// Pages that already carry the full enquiry form; the popup would only cover it.
const FORM_PAGES = new Set([ROUTES.contact]);

/**
 * Whether the enquiry popup should open on `pathname`.
 * `stored` is the raw localStorage value (ms timestamp until which it stays
 * away, counted from when it was last shown), or null when never shown.
 */
export function shouldShowPopup(pathname, stored, now) {
  if (FORM_PAGES.has(pathname)) return false;
  const shownAt = Number.parseInt(stored, 10);
  if (!Number.isFinite(shownAt)) return true;
  return now - shownAt >= SUPPRESS_HOURS * HOUR_MS;
}

/** The value to store once the popup has been shown, or a lead was sent. */
export function suppressUntil(now, { sent = false } = {}) {
  return String(sent ? now + (DONE_HOURS - SUPPRESS_HOURS) * HOUR_MS : now);
}
