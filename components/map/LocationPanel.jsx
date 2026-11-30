'use client';

import { useEffect, useRef } from 'react';
import { PLACES, TOWNS } from '@/data/goa-places';
import { nearestKm } from '@/lib/places';
import c from '@/components/site/site.module.css';
import Icon from './icons';
import s from './map.module.css';

const roundTen = (km) => Math.round(km / 10) * 10;

/** Asks for the visitor's location, says what happened, and offers places to start from instead. */
export default function LocationPanel({ status, position, startId, onStart, onLocate }) {
  const panel = useRef(null);
  const asked = useRef(false);

  // The tapped button goes when the visitor is found, so move focus to the panel.
  useEffect(() => {
    if (status === 'finding') {
      asked.current = panel.current.contains(document.activeElement);
    } else if (asked.current) {
      asked.current = false;
      panel.current.focus();
    }
  }, [status]);

  const finding = status === 'finding';
  const found = status === 'here' || status === 'offMap';
  return (
    <div ref={panel} tabIndex={-1} className={s.panel} role="group" aria-label="Where you start">
      <div aria-live="polite" className={s.panelText}>
        {finding && <p className="sr-only">Finding you</p>}
        {found && <p className="sr-only">Found you. The list now starts from your location.</p>}
        {status === 'far' && (
          <>
            <p className={s.panelTitle}>You are about {roundTen(nearestKm(position, PLACES))} km from Goa</p>
            <p>So routes start from the place below for now.</p>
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

      {!found && status !== 'far' && (
        <>
          <button type="button" className={`${c.pill} ${s.locate}`} onClick={onLocate} disabled={finding}>
            {finding ? <span className={s.spinner} aria-hidden="true" /> : <Icon name="target" />}
            {finding ? 'Finding you…' : 'Use my location'}
          </button>
          <p className={s.panelNote}>
            {finding
              ? 'Your browser may ask for permission first.'
              : 'Your location stays in your browser. We never send it or save it.'}
          </p>
        </>
      )}

      <div className={s.startField}>
        <label htmlFor="map-start">Routes start from</label>
        <select id="map-start" value={startId} onChange={(e) => onStart(e.target.value)} disabled={finding}>
          <option value="">Choose a place</option>
          <option value="me">My location</option>
          {TOWNS.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
        </select>
      </div>
    </div>
  );
}
