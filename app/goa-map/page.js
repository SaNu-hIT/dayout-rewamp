import Link from 'next/link';
import { PLACES } from '@/data/goa-places';
import { MAP_META } from '@/data/seo';
import { ROUTES } from '@/data/swell';
import { pageMeta } from '@/lib/seo';
import GoaMap from '@/components/map/GoaMap';
import MapChart from '@/components/map/MapChart';
import { SiteFooter, SiteHeader } from '@/components/site/SiteChrome';
import c from '@/components/site/site.module.css';
import s from '@/components/map/map.module.css';

export const metadata = pageMeta(MAP_META);

export default function GoaMapPage() {
  return (
    <div className={c.page}>
      <SiteHeader current={ROUTES.map} />
      <main className={`${c.wrap} ${s.main}`}>
        <GoaMap
          chart={<MapChart />}
          intro={(
            <>
              <p className={s.eyebrow}>Goa · {PLACES.length} places picked by DayOut</p>
              <h1 className={s.title}>Best places near you</h1>
              <p className={s.lead}>
                Share your location and see which spot to visit first, the road there, and how long the drive takes.
              </p>
            </>
          )}
        />
        <section className={s.closing} aria-labelledby="map-closing">
          <div className={s.closingCopy}>
            <h2 id="map-closing" className={s.closingTitle}>Want all of these in one trip?</h2>
            <p className={s.lead}>Tell our Kochi team your dates and we will plan the route, stay and drives.</p>
          </div>
          <Link href={ROUTES.contact} className={c.pill}>Plan my Goa trip</Link>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
