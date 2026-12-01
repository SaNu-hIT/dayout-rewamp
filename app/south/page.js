import { mono } from '@/lib/fonts';
import SouthPage from '@/components/south/SouthPage';
import { SOUTH_META } from '@/data/seo';
import { pageMeta } from '@/lib/seo';

export const metadata = pageMeta(SOUTH_META);

export default function South() {
  return (
    <div className={mono.variable}>
      <SouthPage />
    </div>
  );
}
