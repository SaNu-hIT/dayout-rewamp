import { COAST, HIGHWAY, NORTH_COAST, NORTH_HIGHWAY, NORTH_RIVERS, RIVERS } from '@/data/goa-map';
import { closedPath, openPath } from '@/lib/region';
import { REGIONS, toMap, VIEW } from '@/lib/places';
import s from './map.module.css';

const RIGHT = VIEW.x + VIEW.w + 4;
const peaks = (tops) => tops.map(([x, y]) => `M${x} ${y}l14 -22l14 22`).join('');

/** SVG paths for one region, from its longitude/latitude shapes. */
function draw(region, { coast, rivers, highway, ...rest }) {
  const points = (list) => list.map(([lng, lat]) => {
    const { x, y } = toMap({ lat, lng }, region);
    return [x, y];
  });
  const shore = points(coast);
  return {
    shore: openPath(shore),
    land: closedPath([...shore, [RIGHT, shore.at(-1)[1]], [RIGHT, shore[0][1]]]),
    rivers: rivers.map((r) => openPath(points(r))),
    road: openPath(points(highway)),
    ...rest,
  };
}

const BELOW_NORTH = COAST.findIndex(([, lat]) => lat < 15.315); // past the bottom of the North map
const CHARTS = {
  north: draw(REGIONS.north, {
    coast: [...NORTH_COAST, ...COAST.slice(0, BELOW_NORTH)],
    rivers: [...NORTH_RIVERS, RIVERS[0]], // the Zuari shows on both maps
    highway: [...NORTH_HIGHWAY, ...HIGHWAY.slice(0, 2)],
    peaks: peaks([[600, 330], [640, 300], [560, 180], [620, 150], [580, 560], [640, 600]]),
  }),
  south: draw(REGIONS.south, {
    coast: COAST,
    rivers: RIVERS,
    highway: HIGHWAY,
    peaks: peaks([[590, 250], [618, 290], [570, 340], [600, 480], [560, 500], [590, 610], [630, 570], [640, 400]]),
    ghats: 'M560 712L600 600L640 520L650 430L620 350L660 250L640 190L702 90L702 712Z',
  }),
};
const SWELLS = [[-120, 150, 1], [-120, 250, 2], [-120, 350, 2], [-120, 480, 1], [-60, 600, 2], [60, 680, 1]]
  .map(([x, y, n]) => `M${x} ${y}q30 -12 60 0${' t60 0'.repeat(n)}`).join('');

/** The drawn coast of one half of Goa: sea, land, rivers and highway. Server-rendered, so its shapes stay out of the client bundle. */
export default function MapChart({ region }) {
  const chart = CHARTS[region];
  return (
    <>
      <svg viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`} className={s.chart} aria-hidden="true" focusable="false">
        <path d={SWELLS} className={s.swells} />
        <path d={chart.shore} className={s.shallows} />
        <path d={chart.land} className={s.land} />
        {chart.ghats && <path d={chart.ghats} className={s.ghats} />}
        <path d={chart.peaks} className={s.peaks} />
        {chart.rivers.map((d) => <path key={d} d={d} className={s.river} />)}
        <path d={chart.road} className={s.road} />
        <path d={chart.shore} className={s.shoreline} />
      </svg>
      <span className={`${s.mapWord} ${s.sea}`} aria-hidden="true">Arabian Sea</span>
      {chart.ghats && <span className={`${s.mapWord} ${s.hills}`} aria-hidden="true">Western Ghats</span>}
      <svg viewBox="0 0 76 76" className={s.compass} aria-hidden="true" focusable="false">
        <circle cx="38" cy="38" r="35" className={s.compassRing} />
        <path d="M38 8L44 38L38 68L32 38Z" className={s.compassNeedle} />
        <path d="M38 8L44 38H32Z" className={s.compassNorth} />
        <path d="M10 38H26M50 38H66" className={s.compassTick} />
      </svg>
    </>
  );
}
