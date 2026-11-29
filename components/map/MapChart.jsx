import { COAST, HIGHWAY, RIVERS } from '@/data/goa-map';
import { closedPath, openPath } from '@/lib/region';
import { toMap, VIEW } from '@/lib/places';
import s from './map.module.css';

const RIGHT = VIEW.x + VIEW.w + 4;
const points = (list) => list.map(([lng, lat]) => {
  const { x, y } = toMap({ lat, lng });
  return [x, y];
});

const shore = points(COAST);
const LAND = closedPath([...shore, [RIGHT, shore.at(-1)[1]], [RIGHT, shore[0][1]]]);
const SHORE = openPath(shore);
const RIVER_PATHS = RIVERS.map((r) => openPath(points(r)));
const ROAD = openPath(points(HIGHWAY));
const GHATS = 'M560 712L600 600L640 520L650 430L620 350L660 250L640 190L702 90L702 712Z';
const PEAKS = [[590, 250], [618, 290], [570, 340], [600, 480], [560, 500], [590, 610], [630, 570], [640, 400]]
  .map(([x, y]) => `M${x} ${y}l14 -22l14 22`).join('');
const SWELLS = [[-120, 150, 1], [-120, 250, 2], [-120, 350, 2], [-120, 480, 1], [-60, 600, 2], [60, 680, 1]]
  .map(([x, y, n]) => `M${x} ${y}q30 -12 60 0${' t60 0'.repeat(n)}`).join('');

/** The drawn Goa coast: sea, land, rivers and highway. Server-rendered, so its shapes stay out of the client bundle. */
export default function MapChart() {
  return (
    <>
      <svg viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`} className={s.chart} aria-hidden="true" focusable="false">
        <path d={SWELLS} className={s.swells} />
        <path d={SHORE} className={s.shallows} />
        <path d={LAND} className={s.land} />
        <path d={GHATS} className={s.ghats} />
        <path d={PEAKS} className={s.peaks} />
        {RIVER_PATHS.map((d) => <path key={d} d={d} className={s.river} />)}
        <path d={ROAD} className={s.road} />
        <path d={SHORE} className={s.shoreline} />
      </svg>
      <span className={`${s.mapWord} ${s.sea}`} aria-hidden="true">Arabian Sea</span>
      <span className={`${s.mapWord} ${s.hills}`} aria-hidden="true">Western Ghats</span>
      <svg viewBox="0 0 76 76" className={s.compass} aria-hidden="true" focusable="false">
        <circle cx="38" cy="38" r="35" className={s.compassRing} />
        <path d="M38 8L44 38L38 68L32 38Z" className={s.compassNeedle} />
        <path d="M38 8L44 38H32Z" className={s.compassNorth} />
        <path d="M10 38H26M50 38H66" className={s.compassTick} />
      </svg>
    </>
  );
}
