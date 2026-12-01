import { mono } from '@/lib/fonts';
import NorthPage from '@/components/north/NorthPage';
import { NORTH_META } from '@/data/seo';
import { pageMeta } from '@/lib/seo';

export const metadata = pageMeta(NORTH_META);

export default function North() {
  return (
    <div className={mono.variable}>
      <NorthPage />
    </div>
  );
}
