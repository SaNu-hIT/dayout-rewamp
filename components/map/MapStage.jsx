'use client';

import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { TOWNS } from '@/data/goa-places';
import { layoutMap, toWorld, viewBox, worldPath } from '@/lib/camera';
import { formatKm, REGIONS } from '@/lib/places';
import Icon from './icons';
import { TONE } from './tone';
import { useCamera } from './useCamera';
import s from './map.module.css';

const ZOOM_STEP = 1.7;
const CLOSE_UP = 1.4; // zoom for "Go to my location"
const MINOR_FROM = 0.5; // small roads show from this zoom
const DRAG_FROM_PX = 5; // less than this is a tap
const TOWN_MARKS = TOWNS.map((t) => ({ ...t, ...toWorld(t) }));
const BEFORE_MEASURE = [360, 310];

// Room kept clear around a route, and the controls that names must not cover, per layout.
const LAYOUTS = {
  small: { pad: [34, 46, 84, 46], blocked: ([w, h]) => [[0, h - 76, w, h]] },
  desktop: { pad: [84, 84, 60, 84], blocked: ([w]) => [[0, 0, 220, 76], [w - 64, 0, w, 220]] },
  explore: { pad: [84, 76, 250, 40], blocked: ([w, h]) => [[0, 0, w, 72], [w - 64, 80, w, 292], [0, h - 212, w, h]] },
};

/**
 * The map itself: chart, roads, route, pins and controls. `layout` is 'small' (a still map),
 * 'desktop' or 'explore' (both move). `focus` is what it shows, see useCamera.
 */
export default function MapStage({ layout, chart, graph, places, selectedId, origin, originName, trip, focus, region, label, notice, onPick, onRegion, onLocate, children, className = '' }) {
  const surface = useRef(null);
  const [asked, setAsked] = useState(false); // whether this map's own button asked for the location
  const [measured, setMeasured] = useState(null);
  const size = measured ?? BEFORE_MEASURE;
  const { pad, blocked } = LAYOUTS[layout];
  const camera = useCamera(focus, size, pad);
  const { cam } = camera;
  const movable = layout !== 'small';

  useEffect(() => {
    const el = surface.current;
    const watch = new ResizeObserver(() => {
      if (el.clientWidth && el.clientHeight) setMeasured([el.clientWidth, el.clientHeight]);
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  const gestures = useGestures(surface, camera, { movable, plainWheel: layout === 'explore' });

  const roadPaths = useMemo(() => drawRoads(graph), [graph]);
  const route = useMemo(() => drawRoute(trip), [trip]);
  const pins = useMemo(() => places.map((p) => ({ ...p, ...toWorld(p) })), [places]);
  const start = useMemo(() => origin && toWorld(origin), [origin]);
  const marks = measured && layoutMap({
    pins, towns: TOWN_MARKS, origin: start, route: route.points, selectedId, cam, size, blocked: blocked(size),
  });
  const byId = new Map(pins.map((p) => [p.id, p]));

  const locate = () => {
    if (start) camera.flyToPoint(start, CLOSE_UP);
    else {
      setAsked(true);
      onLocate();
    }
  };

  return (
    <section className={`${s.map} ${s[`map_${layout}`]} ${className}`} aria-label={label}>
      <div ref={surface} className={s.surface} {...gestures}>
        <svg viewBox={viewBox(cam, size)} className={`${s.chart} ${cam.k > MINOR_FROM ? '' : s.farOut} ${graph ? s.hasRoads : ''}`} aria-hidden="true" focusable="false">
          {chart}
          <Roads paths={roadPaths} />
          {route.d && (
            <>
              <path d={route.d} className={s.routeCase} />
              <path d={route.d} className={s.route} />
              <path d={route.lastBit} className={s.lastBit} />
            </>
          )}
        </svg>
        {marks?.towns.map((t) => (
          <span key={t.id} className={s.town} style={{ left: t.x, top: t.y }} aria-hidden="true">{t.text}</span>
        ))}
        {marks?.pins.map((m) => (
          <Pin key={m.id} mark={m} place={byId.get(m.id)} onPick={() => onPick(m.id)} />
        ))}
        {marks?.you && (
          <span className={s.you} style={{ left: marks.you.x, top: marks.you.y }} aria-hidden="true">
            <span className={s.youTag}>{originName === 'you' ? 'You' : originName}</span>
          </span>
        )}
      </div>

      <div className={s.mapStart}>
        {children}
        <div className={s.regions} role="group" aria-label="Part of Goa">
          {Object.values(REGIONS).map((r) => (
            <button
              key={r.id}
              type="button"
              className={s.region}
              aria-pressed={r.id === region.id}
              onClick={() => {
                camera.flyToBox(r.box);
                onRegion(r);
              }}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>
      {movable && (
        <div className={s.tools}>
          <Tool icon="plus" label="Zoom in" onClick={() => camera.zoomStep(ZOOM_STEP)} />
          <Tool icon="minus" label="Zoom out" onClick={() => camera.zoomStep(1 / ZOOM_STEP)} />
          <Tool icon="expand" label={trip ? 'Show the whole route' : 'Show the whole area'} onClick={camera.flyToFocus} />
          <Tool icon="target" label={start && originName !== 'you' ? `Go to ${originName}` : 'Go to my location'} onClick={locate} />
        </div>
      )}
      <div role="status">{asked && notice && <p key={notice} className={s.notice}>{notice}</p>}</div>
    </section>
  );
}

/** Dragging, pinching and wheel zoom, as event handlers for the surface. */
function useGestures(surface, camera, { movable, plainWheel }) {
  const fingers = useRef(new Map());
  const dragged = useRef(false);
  const zoomAt = useRef(camera.zoomAt);
  useEffect(() => {
    zoomAt.current = camera.zoomAt;
  });

  // React's wheel listener is passive and could not stop the page from scrolling.
  useEffect(() => {
    const el = surface.current;
    if (!movable) return undefined;
    const onWheel = (e) => {
      if (!plainWheel && !e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const box = el.getBoundingClientRect();
      zoomAt.current(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.002)), [e.clientX - box.left, e.clientY - box.top]);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [surface, movable, plainWheel]);

  if (!movable) return {};

  const onPointerDown = (e) => {
    if (e.button > 0) return;
    if (fingers.current.size === 0) dragged.current = false;
    fingers.current.set(e.pointerId, [e.clientX, e.clientY]);
  };
  const onPointerMove = (e) => {
    const was = fingers.current.get(e.pointerId);
    if (!was) return;
    const now = [e.clientX, e.clientY];
    const other = [...fingers.current].find(([id]) => id !== e.pointerId)?.[1];
    if (!other && !dragged.current && Math.hypot(now[0] - was[0], now[1] - was[1]) < DRAG_FROM_PX) return;
    surface.current.setPointerCapture(e.pointerId); // keep going outside the map, or when its pin leaves
    dragged.current = true;
    fingers.current.set(e.pointerId, now);
    if (!other) {
      camera.pan(now[0] - was[0], now[1] - was[1]);
      return;
    }
    const gap = (p) => Math.max(1, Math.hypot(p[0] - other[0], p[1] - other[1]));
    const box = surface.current.getBoundingClientRect();
    camera.zoomAt(gap(now) / gap(was), [(now[0] + other[0]) / 2 - box.left, (now[1] + other[1]) / 2 - box.top]);
    camera.pan((now[0] - was[0]) / 2, (now[1] - was[1]) / 2);
  };
  const lift = (e) => fingers.current.delete(e.pointerId);

  // The click that ends a drag must not pick the pin under it. Keyboard clicks have no detail.
  const onClickCapture = (e) => {
    if (dragged.current && e.detail > 0) e.stopPropagation();
  };

  return { onPointerDown, onPointerMove, onPointerUp: lift, onPointerCancel: lift, onPointerLeave: lift, onClickCapture };
}

const Roads = memo(function Roads({ paths }) {
  return paths && (
    <>
      <path d={paths.minor} className={s.roadMinor} />
      <path d={paths.mid} className={s.roadMid} />
      <path d={paths.major} className={s.roadMajor} />
    </>
  );
});

const DRAWN_AS = { trunk: 'major', primary: 'major', secondary: 'mid', tertiary: 'minor', local: 'minor' };

function drawRoads(graph) {
  if (!graph) return null;
  const paths = { major: '', mid: '', minor: '' };
  for (const { type, points } of graph.edges) paths[DRAWN_AS[type]] += worldPath(points);
  return paths;
}

/** The route as a path, and a dotted line from where the road ends to the place. */
function drawRoute(trip) {
  if (!trip) return { points: [], d: null };
  const path = trip.path();
  return { points: path.map(toWorld), d: worldPath(path), lastBit: worldPath([path.at(-1), trip.place]) };
}

/** A dot is a place with no room for a pin: too close to another to tap, so zooming in or the list opens it. */
function Pin({ mark, place, onPick }) {
  const { selected, full, name } = mark;
  const at = { left: mark.x, top: mark.y, '--tone': TONE[place.type] };
  if (!full) return <span className={s.dot} style={at} aria-hidden="true" />;
  return (
    <>
      <button
        type="button"
        className={s.pin}
        style={at}
        aria-pressed={selected}
        aria-label={[place.name, place.type, place.km !== null && formatKm(place.km)].filter(Boolean).join(', ')}
        onClick={onPick}
      >
        <span className={s.pinDot} aria-hidden="true">{place.rank}</span>
      </button>
      {name && (
        <span className={`${s.pinName} ${selected ? s.pinNameOn : name.overSea ? s.pinNameSea : ''}`} style={{ left: name.x, top: name.y }} aria-hidden="true">{place.name}</span>
      )}
    </>
  );
}

function Tool({ icon, label, onClick }) {
  return (
    <button type="button" className={s.tool} aria-label={label} onClick={onClick}>
      <Icon name={icon} />
    </button>
  );
}
