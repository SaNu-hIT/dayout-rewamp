import Link from 'next/link';
import { PLACES } from '@/data/goa-places';
import { ROUTES } from '@/data/swell';
import GoaMap from '@/components/map/GoaMap';
import MapChart from '@/components/map/MapChart';
import { SiteFooter, SiteHeader } from '@/components/site/SiteChrome';
import c from '@/components/site/site.module.css';
import s from '@/components/map/map.module.css';

const DESCRIPTION = 'A map of the best places in North and South Goa, picked by DayOut: beaches, forts, falls and forests, with how far each is from you and the exact point to drive to.';

export const metadata = {
  title: 'Goa Map: Best Places Near You',
  description: DESCRIPTION,
  alternates: { canonical: ROUTES.map },
  openGraph: {
    title: 'Goa map: best places near you | DayOut Holidays',
    description: DESCRIPTION,
    url: ROUTES.map,
    images: [{ url: '/images/hero-bg.jpg', width: 1200, height: 630, alt: 'Sunset over a beach lined with water villas' }],
  },
};

export default function GoaMapPage() {
  return (
    <div className={c.page}>
      <SiteHeader current={ROUTES.map} />
      <main className={`${c.wrap} ${s.main}`}>
        <GoaMap
          charts={{ north: <MapChart region="north" />, south: <MapChart region="south" /> }}
          intro={(
            <>
              <p className={s.eyebrow}>Goa · {PLACES.length} places picked by DayOut</p>
              <h1 className={s.title}>Best places near you</h1>
              <p className={s.lead}>
                Share your location and see which spot to visit first, how far it is, and the exact point to drive to.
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
