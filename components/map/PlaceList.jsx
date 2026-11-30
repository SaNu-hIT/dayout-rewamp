'use client';

import { useLayoutEffect, useRef } from 'react';
import { formatKm, seasonLabel } from '@/lib/places';
import Icon from './icons';
import PlaceDetails from './PlaceDetails';
import { TONE } from './tone';
import s from './map.module.css';

/**
 * Ranked places. One row is open at a time, with its details inside the list, and the tapped row
 * stays where it is on screen. `reveal` ({ id }) scrolls a place picked on the map into view.
 */
export default function PlaceList({ places, openId, reveal, wayTo, badgeFor, originName, month, finding, problem, onToggle, onLocate }) {
  const list = useRef(null);
  const held = useRef(null); // { id, top }: the row to keep in place after the next change

  const rowOf = (id) => list.current.querySelector(`[data-place="${id}"]`);
  const hold = (id) => {
    held.current = { id, top: rowOf(id).getBoundingClientRect().top };
  };

  useLayoutEffect(() => {
    if (!held.current) return;
    const { id, top, focus } = held.current;
    held.current = null;
    const row = rowOf(id);
    if (!row) return;
    window.scrollBy({ top: row.getBoundingClientRect().top - top, behavior: 'instant' });
    if (focus && document.activeElement === document.body) row.querySelector('button').focus({ preventScroll: true });
    showWhole(row);
  });

  useLayoutEffect(() => {
    if (reveal) showWhole(rowOf(reveal.id));
  }, [reveal]);

  const toggle = (id) => {
    hold(id);
    onToggle(id);
  };
  // The answer re-sorts the list, so the row is held again when it comes.
  const locateFrom = (id) => onLocate(id, () => {
    hold(id);
    held.current.focus = true; // the tapped button goes
  });

  return (
    <ol ref={list} className={s.rows}>
      {places.map((p) => {
        const open = p.id === openId;
        return (
          <li key={p.id} data-place={p.id} className={s.item}>
            <button type="button" className={s.row} aria-expanded={open} aria-controls={`place-${p.id}`} onClick={() => toggle(p.id)}>
              <span className={s.rank} style={{ background: TONE[p.type] }} aria-hidden="true">{p.rank}</span>
              <span className={s.rowText}>
                <span className={s.rowName}>{p.name}</span>
                <span className={s.rowMeta}>{[p.pick && 'DayOut pick', p.type, seasonLabel(p.season)].filter(Boolean).join(' · ')}</span>
              </span>
              {p.km !== null && <span className={s.km}>{formatKm(p.km)}</span>}
              <Icon name="chevron" className={s.chevron} />
            </button>
            <div id={`place-${p.id}`} className={s.details} hidden={!open}>
              <PlaceDetails place={p} way={wayTo(p)} originName={originName} badge={badgeFor(p)} month={month} finding={finding} problem={problem} onLocate={() => locateFrom(p.id)} />
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** Scrolls just enough to show a whole row, under the sticky map and above the bottom of the screen. */
function showWhole(row) {
  const { top, bottom } = row.getBoundingClientRect();
  const ceiling = Number.parseFloat(getComputedStyle(row).scrollMarginTop) || 0;
  const below = bottom - window.innerHeight;
  const room = top - ceiling;
  const by = room < 0 ? room : Math.min(Math.max(0, below), room);
  if (Math.abs(by) < 1) return;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollBy({ top: by, behavior: calm ? 'instant' : 'smooth' });
}
