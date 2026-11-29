'use client';

import Image from 'next/image';
import { useRef, useState, useSyncExternalStore } from 'react';
import { PLACES, TOWNS, TYPES } from '@/data/goa-places';
import { CONTACT } from '@/data/swell';
import {
  directionsUrl, edgeArrow, formatCoord, formatKm, inSeason, onMap, rankPlaces, regionOf, REGIONS, seasonLabel,
  toMap, toPercent, unitsPerKm, VIEW,
} from '@/lib/places';
import { whatsappLink } from '@/lib/waves';
import c from '@/components/site/site.module.css';
import LocationPanel from './LocationPanel';
import { useVisitorLocation } from './useVisitorLocation';
import s from './map.module.css';

const TONE = { Beach: 'var(--stamp-beach)', Heritage: 'var(--stamp-heritage)', Nature: 'var(--stamp-hills)' };
const FILTERS = [{ id: null, label: 'All places' }, ...TYPES];
const PHONE = '(max-width: 600px)'; // matches map.module.css
const RINGS_KM = [10, 20, 30];

// The page is prerendered, so the month is only known in the browser.
const noSubscribe = () => () => {};
const useMonth = () => useSyncExternalStore(noSubscribe, () => new Date().getMonth() + 1, () => null);

/** Goa map with ranked places. `intro` and `charts` (one per region) are server-rendered. */
export default function GoaMap({ intro, charts }) {
  const { status, position, locate, clear } = useVisitorLocation();
  const [townId, setTownId] = useState('');
  const [type, setType] = useState(null);
  const [sort, setSort] = useState('best');
  const [pickedId, setPickedId] = useState(null);
  const month = useMonth();
  const card = useRef(null);

  const usesTown = status === 'far' || status === 'off' || status === 'failed';
  const town = TOWNS.find((t) => t.id === townId) ?? (status === 'far' ? TOWNS[0] : null);
  const origin = usesTown ? town : position;
  const originName = usesTown ? town?.label : 'you';

  const order = { origin, sort: origin ? sort : 'best', month };
  const ranked = rankPlaces(PLACES, { ...order, type });
  const selected = ranked.find((p) => p.id === pickedId) ?? ranked[0];
  const region = regionOf(selected); // the map always shows the selected place
  const originHere = origin && onMap(origin, region);

  // Any change of starting point or order goes back to the top place.
  const resetAnd = (fn) => (value) => {
    fn(value);
    setPickedId(null);
  };
  const showCard = () => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    card.current?.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
  };
  const chooseFromList = (id) => {
    setPickedId(id);
    showCard(); // the card can be far from the list
  };
  const chooseFromMap = (id) => {
    setPickedId(id);
    if (window.matchMedia(PHONE).matches) showCard(); // there the map and card fit on screen together
  };

  // Every half has every type of place (tested), so there is always a first one.
  const firstIn = (list, half) => list.find((p) => regionOf(p).id === half.id).id;
  const showRegion = (half) => {
    if (half.id !== region.id) setPickedId(firstIn(ranked, half));
  };
  const chooseType = (id) => {
    setType(id);
    if (pickedId) setPickedId(firstIn(rankPlaces(PLACES, { ...order, type: id }), region)); // stay on the half they chose
  };

  return (
    <>
      <div className={s.top}>
        <div className={s.intro}>{intro}</div>
        <LocationPanel
          status={status}
          position={position}
          townId={town?.id ?? ''}
          onTown={resetAnd(setTownId)}
          onLocate={resetAnd(locate)}
          onClear={resetAnd(clear)}
        />
      </div>

      <div className={s.filters} role="group" aria-label="Filter places">
        {FILTERS.map((f) => (
          <button key={f.label} type="button" className={s.chip} aria-pressed={f.id === type} onClick={() => chooseType(f.id)}>
            <span className={s.chipDot} style={{ background: f.id ? TONE[f.id] : 'var(--yellow)' }} aria-hidden="true" />
            {f.id ? f.label : <span>All<span className={s.wideOnly}> places</span></span>}
          </button>
        ))}
      </div>
      <p className="sr-only" aria-live="polite">{`${ranked.length} places shown`}</p>

      <div className={s.columns}>
        <div className={s.mapColumn}>
          <section className={s.map} aria-label={`Map of ${region.label} Goa`}>
            <div className={s.regions} role="group" aria-label="Part of Goa">
              {Object.values(REGIONS).map((r) => (
                <button key={r.id} type="button" className={s.region} aria-pressed={r.id === region.id} onClick={() => showRegion(r)}>
                  {r.label}<span className={s.wideOnly}> Goa</span>
                </button>
              ))}
            </div>
            <div className={s.mapLayer}>
              {charts[region.id]}
              {originHere && <Rings origin={origin} region={region} />}
              {ranked.filter((p) => regionOf(p).id === region.id).map((p) => (
                <Pin key={p.id} place={p} selected={p.id === selected.id} onPick={() => chooseFromMap(p.id)} />
              ))}
              {originHere && (
                <span className={s.you} style={toPercent(origin, region)} aria-hidden="true">
                  <span className={s.youTag}>{usesTown ? town.label : 'You'}</span>
                </span>
              )}
              {origin && !originHere && <EdgeMarker point={origin} region={region} town={usesTown ? town.label : null} />}
            </div>
          </section>
          <p className={s.mapNote}>
            {origin && `${originHere ? 'Rings mark 10, 20 and 30 km. ' : ''}Distances are straight lines; the drive is longer. `}
            Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors<span className="sr-only"> (opens in a new tab)</span></a>
          </p>
          <div ref={card} className={s.cardAnchor} aria-live="polite">
            <PlaceCard place={selected} badge={badgeFor(selected, origin && originName, sort)} originName={originName} month={month} />
          </div>
        </div>

        <section className={s.list} aria-labelledby="map-list-title">
          <div className={s.listHead}>
            <h2 id="map-list-title" className={s.listTitle}>
              {!origin ? 'Where to go' : sort === 'best' ? 'Visit first' : 'Nearest first'}
            </h2>
            {origin && (
              <div className={s.sorts} role="group" aria-label="Order">
                <button type="button" className={s.sort} aria-pressed={sort === 'best'} onClick={() => resetAnd(setSort)('best')}>Best</button>
                <button type="button" className={s.sort} aria-pressed={sort === 'near'} onClick={() => resetAnd(setSort)('near')}>Nearest</button>
              </div>
            )}
          </div>
          <p className={s.listNote}>
            {!origin ? 'Share your location to sort these by distance.'
              : sort === 'best' ? 'DayOut picks in season, closest at the top.' : 'Every place, closest at the top.'}
          </p>
          <ol className={s.rows}>
            {ranked.map((p) => (
              <li key={p.id}>
                <button type="button" className={s.row} aria-pressed={p.id === selected.id} onClick={() => chooseFromList(p.id)}>
                  <span className={s.rank} style={{ background: TONE[p.type] }} aria-hidden="true">{p.rank}</span>
                  <span className={s.rowText}>
                    <span className={s.rowName}>{p.name}</span>
                    <span className={s.rowMeta}>{[p.pick && 'DayOut pick', p.type, seasonLabel(p.season)].filter(Boolean).join(' · ')}</span>
                    <span className={s.coord}>{formatCoord(p)}</span>
                  </span>
                  {p.km !== null && <span className={s.km}>{formatKm(p.km)}</span>}
                </button>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </>
  );
}

function badgeFor(place, originName, sort) {
  if (originName && place.rank === 1) return sort === 'best' ? 'Best pick for you' : `Nearest to ${originName}`;
  return place.pick ? 'DayOut pick' : null;
}

function Rings({ origin, region }) {
  const { x, y } = toMap(origin, region);
  return (
    <svg viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`} className={s.chart} aria-hidden="true" focusable="false">
      {RINGS_KM.map((km) => <circle key={km} cx={x} cy={y} r={km * unitsPerKm(region)} className={s.ring} />)}
    </svg>
  );
}

function EdgeMarker({ point, region, town }) {
  const { left, top, angle, labelLeft } = edgeArrow(point, region);
  return (
    <span className={`${s.edge} ${labelLeft ? s.edgeFlip : ''}`} style={{ left, top }} aria-hidden="true">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ transform: `rotate(${angle}deg)` }}>
        <path d="M12 21V3M5 10l7-7 7 7" />
      </svg>
      <span className={`${s.edgeTag} ${town ? s.wideOnly : ''}`}>{town ?? 'You'}</span>
    </span>
  );
}

function Pin({ place, selected, onPick }) {
  return (
    <button
      type="button"
      className={`${s.pin} ${s[`label_${place.label}`]} ${place.tight ? s.tight : ''}`}
      style={{ ...toPercent(place, regionOf(place)), '--tone': TONE[place.type] }}
      aria-pressed={selected}
      aria-label={[place.name, place.type, place.km !== null && formatKm(place.km)].filter(Boolean).join(', ')}
      onClick={onPick}
    >
      <span className={s.pinDot} aria-hidden="true">{place.rank}</span>
      <span className={s.pinName} aria-hidden="true">{place.name}</span>
    </button>
  );
}

function PlaceCard({ place, badge, originName, month }) {
  const season = !place.season ? 'Good all year'
    : month === null ? `Best ${seasonLabel(place.season)}`
      : inSeason(place.season, month) ? `In season now (${seasonLabel(place.season)})`
        : `Out of season now, best ${seasonLabel(place.season)}`;
  const why = [place.pick && badge !== 'DayOut pick' && 'DayOut pick', season, place.km !== null && `${formatKm(place.km).replace(' ', '\u00a0')} from ${originName}`];

  return (
    <article className={s.card}>
      <div className={s.photo} style={{ '--tone': TONE[place.type] }}>
        {place.img
          ? <Image src={place.img} alt={place.alt} fill sizes="(max-width: 600px) 120px, 330px" loading="eager" fetchPriority="high" className={s.photoImg} />
          : <span className={s.postmark} aria-hidden="true">{place.type}<span>{formatCoord(place)}</span></span>}
      </div>
      <div className={s.cardText}>
        {badge && <p className={s.badge}>{badge}</p>}
        <h2 className={s.cardTitle}>{place.name}</h2>
        <p className={s.blurb}>{place.blurb}</p>
        <p className={s.why}>{why.filter(Boolean).join(' · ')}</p>
        <p className={s.coord}>{formatCoord(place)}</p>
      </div>
      <div className={s.actions}>
        <a href={whatsappLink(CONTACT.phone, `Hi DayOut, I'd like to visit ${place.name} in Goa.`)} target="_blank" rel="noopener noreferrer" className={`${c.pill} ${c.pillDark}`}>
          Plan this on WhatsApp<span className="sr-only"> (opens in a new tab)</span>
        </a>
        <a href={directionsUrl(place)} target="_blank" rel="noopener noreferrer" className={s.directions}>
          Get directions<span className="sr-only"> to {place.name} (opens in a new tab)</span>
        </a>
      </div>
    </article>
  );
}
