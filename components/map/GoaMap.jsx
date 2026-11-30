'use client';

import { useMemo, useState, useSyncExternalStore } from 'react';
import { PLACES, TOWNS, TYPES } from '@/data/goa-places';
import { boxAround, toWorld } from '@/lib/camera';
import { distanceKm, formatKm, rankPlaces, regionOf } from '@/lib/places';
import { formatDrive, routesFrom } from '@/lib/roads';
import Icon from './icons';
import LocationPanel from './LocationPanel';
import MapExplore from './MapExplore';
import MapStage from './MapStage';
import PlaceList from './PlaceList';
import { TONE } from './tone';
import { useRoads } from './useRoads';
import { useVisitorLocation } from './useVisitorLocation';
import s from './map.module.css';

const FILTERS = [{ id: null, label: 'All places' }, ...TYPES];
const STILL_MAP = '(max-width: 1100px), (pointer: coarse)'; // matches map.module.css
const NOTICE = {
  finding: 'Finding you…',
  off: 'Location is turned off. Allow it in your browser settings and try again.',
  failed: 'We could not find you. Please try again.',
  far: 'You are far from Goa, so routes start from Margao station.',
};
const END = (place) => place.access ?? place; // where its road ends

// The page is prerendered, so the month and screen are only known in the browser.
const noSubscribe = () => () => {};
const useMonth = () => useSyncExternalStore(noSubscribe, () => new Date().getMonth() + 1, () => null);
const watchStill = (onChange) => {
  const query = window.matchMedia(STILL_MAP);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};
const useStillMap = () => useSyncExternalStore(watchStill, () => window.matchMedia(STILL_MAP).matches, () => true);

/** Goa map with ranked places and the road to each. `intro` and `chart` are server-rendered. */
export default function GoaMap({ intro, chart }) {
  const { status, position, locate, clear } = useVisitorLocation();
  const roads = useRoads();
  const [townId, setTownId] = useState(null);
  const [type, setType] = useState(null);
  const [sort, setSort] = useState('best');
  const [pickedId, setPickedId] = useState(undefined); // undefined: the top place is open, null: none is
  const [shownRegion, setShownRegion] = useState(null); // set when the visitor looks at the other half
  const [reveal, setReveal] = useState(null);
  const [exploring, setExploring] = useState(null); // { from }: the place that was open before
  const month = useMonth();
  const still = useStillMap();

  const found = status === 'here' || status === 'offMap';
  const town = TOWNS.find((t) => t.id === townId) ?? (status === 'far' ? TOWNS[0] : null);
  const origin = town ?? (found ? position : null);
  const originName = town ? town.label : 'you';

  // Null when there is no starting point, or it is not near a road we have.
  const routes = useMemo(() => origin && roads.graph && routesFrom(roads.graph, origin), [origin, roads.graph]);
  const trips = useMemo(() => routes && new Map(PLACES.map((p) => [p.id, { ...routes(END(p)), place: p }])), [routes]);
  const ranked = useMemo(() => {
    const kmTo = trips ? (p) => trips.get(p.id).km : origin && ((p) => distanceKm(origin, p));
    return rankPlaces(PLACES, { kmTo, sort: origin ? sort : 'best', month, type });
  }, [trips, origin, sort, month, type]);

  const open = pickedId === null ? null : ranked.find((p) => p.id === pickedId) ?? ranked[0];
  const trip = (open && trips?.get(open.id)) ?? null;
  const region = shownRegion ?? regionOf(open ?? ranked[0]);
  const focus = useMemo(() => ({
    key: open && [open.id, origin && originName, trip ? 'road' : 'place'].join(),
    box: trip ? boxAround([...trip.path(), trip.place].map(toWorld)) : regionOf(open ?? PLACES[0]).box,
  }), [open, origin, originName, trip]);

  const wayTo = (p) => {
    if (p.km === null) return null;
    return trips ? `${formatKm(p.km)} by road · ${formatDrive(trips.get(p.id).minutes)}` : `${formatKm(p.km)} in a straight line`;
  };
  const badgeFor = (p) => {
    if (origin && p.rank === 1) return sort === 'best' ? 'Best pick for you' : `Nearest to ${originName}`;
    return null;
  };

  const select = (id) => {
    setPickedId(id);
    setShownRegion(null);
  };
  // Any change of starting point, order or filter goes back to the top place.
  const restart = () => select(undefined);
  const start = (id) => {
    restart();
    setTownId(TOWNS.some((t) => t.id === id) ? id : null);
    if (id === 'me') {
      if (!found) locate();
    } else if (!id) clear();
  };
  const locateFrom = (id, onAnswer) => {
    select(id); // a row asking for the road keeps its place open
    setTownId(null);
    locate(onAnswer);
  };
  const pickOnMap = (id) => {
    select(id);
    setReveal({ id });
  };
  const closeExplore = () => {
    setExploring(null);
    if (open && open.id !== exploring.from) setReveal({ id: open.id });
  };

  const stage = {
    chart, graph: roads.graph, places: ranked, selectedId: open?.id ?? null, origin, originName, trip, focus, region,
    label: trip ? `Map with the road from ${originName === 'you' ? 'your location' : originName} to ${open.name}` : 'Map of Goa',
    notice: NOTICE[status],
    onRegion: setShownRegion,
    onLocate: () => start('me'),
  };
  const finding = status === 'finding';

  return (
    <>
      <div className={s.top}>
        <div className={s.intro}>{intro}</div>
        <LocationPanel
          status={status}
          position={position}
          startId={town?.id ?? (found ? 'me' : '')}
          onStart={start}
          onLocate={() => start('me')}
        />
      </div>

      <div className={s.filters} role="group" aria-label="Filter places">
        {FILTERS.map((f) => (
          <button
            key={f.label}
            type="button"
            className={s.chip}
            aria-pressed={f.id === type}
            onClick={() => {
              setType(f.id);
              restart();
            }}
          >
            <span className={s.chipDot} style={{ background: f.id ? TONE[f.id] : 'var(--yellow)' }} aria-hidden="true" />
            {f.id ? f.label : <span>All<span className={s.wideOnly}> places</span></span>}
          </button>
        ))}
      </div>
      <p className="sr-only" aria-live="polite">{`${ranked.length} places shown`}</p>

      <div className={s.columns}>
        <MapStage layout={still ? 'small' : 'desktop'} {...stage} onPick={pickOnMap}>
          <button type="button" className={s.exploreOpen} onClick={() => setExploring({ from: open?.id })}>
            <Icon name="expand" />Explore map
          </button>
        </MapStage>

        <section className={s.list} aria-labelledby="map-list-title">
          <div className={s.listHead}>
            <h2 id="map-list-title" className={s.listTitle}>
              {!origin ? 'Where to go' : sort === 'best' ? 'Visit first' : 'Nearest first'}
            </h2>
            {origin && (
              <div className={s.sorts} role="group" aria-label="Order">
                {[['best', 'Best'], ['near', 'Nearest']].map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    className={s.sort}
                    aria-pressed={sort === id}
                    onClick={() => {
                      setSort(id);
                      restart();
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
          <p className={s.listNote}>
            {!origin ? 'Share your location or choose a starting place to see the road there.'
              : `${sort === 'best' ? 'DayOut picks first' : 'Every place'}, closest ${trips ? 'by road ' : ''}at the top.`}
          </p>
          <PlaceList
            places={ranked}
            openId={open?.id ?? null}
            reveal={reveal}
            wayTo={wayTo}
            badgeFor={badgeFor}
            originName={originName}
            month={month}
            finding={finding}
            problem={finding ? null : NOTICE[status]}
            onToggle={(id) => select(id === open?.id ? null : id)}
            onLocate={locateFrom}
          />
          <p className={s.listNote}>
            {origin && !trips
              ? 'Distances are straight lines; the drive is longer. '
              : 'Distances and times are estimates on main roads. Traffic is not included. '}
            Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors<span className="sr-only"> (opens in a new tab)</span></a>.
          </p>
        </section>
      </div>

      {exploring && (
        <MapExplore stage={stage} places={ranked} selectedId={open?.id ?? null} wayTo={wayTo} originName={originName} onSelect={select} onClose={closeExplore} />
      )}
    </>
  );
}
