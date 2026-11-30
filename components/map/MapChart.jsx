import { COAST, HIGHWAY, NORTH_COAST, NORTH_HIGHWAY, NORTH_RIVERS, RIVERS } from '@/data/goa-map';
import { worldPath } from '@/lib/camera';
import s from './map.module.css';

const path = (list) => worldPath(list.map(([lng, lat]) => ({ lat, lng })));

// The coast runs on past both ends and the land fills to the east, beyond any view.
const SHORE = path([[73.6, 17], [73.6, 16], ...NORTH_COAST, ...COAST, [74.2, 14.6], [74.2, 13.5]]);
const LAND = `${path([[73.6, 17], [73.6, 16], ...NORTH_COAST, ...COAST, [74.2, 14.6], [74.2, 13.5], [76.5, 13.5], [76.5, 17]])}Z`;
const WATER = [...NORTH_RIVERS, ...RIVERS].map(path).join('');
const ROAD = path([...NORTH_HIGHWAY, ...HIGHWAY]);

/** Sea, land, rivers and the highway, in map units. Server-rendered, so its shapes stay out of the client bundle. */
export default function MapChart() {
  return (
    <>
      <path d={SHORE} className={s.shallows} />
      <path d={LAND} className={s.land} />
      <path d={WATER} className={s.river} />
      <path d={ROAD} className={s.highway} />
    </>
  );
}
