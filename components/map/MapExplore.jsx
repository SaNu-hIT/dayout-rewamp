'use client';

import { useEffect, useRef } from 'react';
import Icon from './icons';
import MapStage from './MapStage';
import { PlaceLinks } from './PlaceDetails';
import { TONE } from './tone';
import s from './map.module.css';

const SETTLE_MS = 140;
const HUSH_MS = 700; // our own scrolling is not a swipe

/** Full-screen map with a card for each place. The native dialog handles Esc, the back button and focus. */
export default function MapExplore({ stage, places, selectedId, wayTo, originName, onSelect, onClose }) {
  const dialog = useRef(null);

  useEffect(() => {
    if (!dialog.current.open) dialog.current.showModal();
    const page = document.documentElement;
    page.style.overflow = 'hidden'; // the page behind stays where it is
    return () => {
      page.style.overflow = '';
    };
  }, []);

  return (
    <dialog ref={dialog} className={s.explore} aria-label="Explore the map" onClose={onClose}>
      <MapStage layout="explore" {...stage} onPick={onSelect} className={s.exploreStage}>
        <button type="button" className={s.close} onClick={() => dialog.current.close()}>
          <Icon name="close" />Close
        </button>
      </MapStage>
      <Deck places={places} selectedId={selectedId} wayTo={wayTo} originName={originName} onSelect={onSelect} />
    </dialog>
  );
}

/** Swiping to a card selects it; selecting on the map brings its card to the middle. */
function Deck({ places, selectedId, wayTo, originName, onSelect }) {
  const deck = useRef(null);
  const settle = useRef(null);
  const hushUntil = useRef(0);
  const seen = useRef(false);

  useEffect(() => {
    const el = deck.current;
    const card = el.querySelector(`[data-place="${selectedId}"]`);
    if (!card) return;
    const first = !seen.current;
    seen.current = true;
    const left = card.offsetLeft - (el.clientWidth - card.offsetWidth) / 2;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (Math.abs(el.scrollLeft - left) < 2) return; // it got there by swiping
    hushUntil.current = Date.now() + HUSH_MS;
    el.scrollTo({ left, behavior: first || calm ? 'instant' : 'smooth' });
  }, [selectedId, places]);

  useEffect(() => () => clearTimeout(settle.current), []);

  const onScroll = () => {
    clearTimeout(settle.current);
    settle.current = setTimeout(() => {
      if (!deck.current) return;
      const el = deck.current;
      const middle = el.scrollLeft + el.clientWidth / 2;
      const off = (card) => Math.abs(card.offsetLeft + card.offsetWidth / 2 - middle);
      const card = [...el.children].reduce((best, next) => (off(next) < off(best) ? next : best));
      if (card.dataset.place !== selectedId) onSelect(card.dataset.place);
    }, Math.max(SETTLE_MS, hushUntil.current - Date.now()));
  };

  return (
    <div ref={deck} className={s.deck} role="group" aria-label="Places, swipe to move the map" onScroll={onScroll}>
      {places.map((p) => {
        const way = wayTo(p);
        return (
          <article key={p.id} data-place={p.id} className={s.card} aria-labelledby={`card-${p.id}`}>
            <div className={s.cardHead}>
              <span className={s.rank} style={{ background: TONE[p.type] }} aria-hidden="true">{p.rank}</span>
              <h3 id={`card-${p.id}`} className={s.cardTitle}>{p.name}</h3>
            </div>
            <p className={s.blurb}>{p.blurb}</p>
            {way && <p className={s.cardWay}>{way}<span className="sr-only"> from {originName}</span>{p.then && `, ${p.then}`}</p>}
            <PlaceLinks place={p} chat="WhatsApp" go="Directions" />
          </article>
        );
      })}
    </div>
  );
}
