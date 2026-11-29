'use client';

import { useEffect, useRef } from 'react';
import { PLACES, TOWNS } from '@/data/goa-places';
import { formatCoord, nearestKm } from '@/lib/places';
import c from '@/components/site/site.module.css';
import s from './map.module.css';

const roundTen = (km) => Math.round(km / 10) * 10;

/** Asks for the visitor's location and says what happened. Falls back to a starting town. */
export default function LocationPanel({ status, position, townId, onTown, onLocate, onClear }) {
  const panel = useRef(null);
  const asked = useRef(false);

  // The tapped button is replaced by the answer, so move focus to it.
  useEffect(() => {
    if (status === 'finding') asked.current = true;
    else if (asked.current) {
      asked.current = false;
      panel.current?.focus();
    }
  }, [status]);

  const waiting = status === 'ask' || status === 'finding';
  const found = status === 'here' || status === 'offMap';
  const needsTown = status === 'far' || status === 'off' || status === 'failed';

  return (
    <div ref={panel} tabIndex={-1} className={`${s.panel} ${waiting ? s.panelBare : ''}`} role="group" aria-label="Your location">
      <div aria-live="polite" className={s.panelText}>
        {status === 'finding' && <p className="sr-only">Finding you</p>}
        {found && (
          <>
            <p className={s.panelTitle}><span className={s.youDot} aria-hidden="true" />You are here</p>
            <p className={`${s.coord} ${s.glowText}`}>{formatCoord(position)}</p>
            {status === 'offMap' && <p>You are outside these maps. The arrow points to you.</p>}
          </>
        )}
        {status === 'far' && (
          <>
            <p className={s.panelTitle}>You are about {roundTen(nearestKm(position, PLACES))} km from Goa</p>
            <p>So distances start from the town below for now.</p>
          </>
        )}
        {status === 'off' && (
          <>
            <p className={s.panelTitle}>Location is turned off</p>
            <p>Allow it in your browser settings and try again, or choose where you are starting from.</p>
          </>
        )}
        {status === 'failed' && (
          <>
            <p className={s.panelTitle}>We could not find you</p>
            <p>Try again, or choose where you are starting from.</p>
          </>
        )}
      </div>

      {waiting && (
        <>
          <button type="button" className={`${c.pill} ${s.locate}`} onClick={onLocate} disabled={status === 'finding'}>
            {status === 'finding' ? <span className={s.spinner} aria-hidden="true" /> : <TargetIcon />}
            {status === 'finding' ? 'Finding you…' : 'Use my location'}
          </button>
          <p className={s.panelNote}>
            {status === 'finding'
              ? 'Your browser may ask for permission first.'
              : 'Your location stays in your browser. We never send it or save it.'}
          </p>
        </>
      )}

      {needsTown && (
        <div className={s.townField}>
          <label htmlFor="map-town">Starting from</label>
          <select id="map-town" value={townId} onChange={(e) => onTown(e.target.value)}>
            {status !== 'far' && <option value="">Choose a town</option>}
            {TOWNS.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
        </div>
      )}

      {(status === 'off' || status === 'failed') && (
        <button type="button" className={`${c.ghost} ${c.compact}`} onClick={onLocate}>Try again</button>
      )}
      {(found || status === 'far') && (
        <button type="button" className={`${c.ghost} ${c.compact}`} onClick={onClear}><span>Clear<span className={s.wideOnly}> my location</span></span></button>
      )}
    </div>
  );
}

function TargetIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="6" /><path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
    </svg>
  );
}
