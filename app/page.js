import { mono } from '@/lib/fonts';
import SwellHome from '@/components/swell/SwellHome';
import { HOME_META } from '@/data/seo';
import { jsonLd, pageMeta, websiteSchema } from '@/lib/seo';

export const metadata = pageMeta(HOME_META);

export default function Home() {
  return (
    <div className={mono.variable}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(websiteSchema()) }} />
      <SwellHome />
    </div>
  );
}
