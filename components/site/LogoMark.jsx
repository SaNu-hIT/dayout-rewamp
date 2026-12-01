import Image from 'next/image';
import l from './logo.module.css';

/** The DayOut Holidays logo, for dark backgrounds. Decorative by default: the links around it carry the label. */
export default function LogoMark({ alt = '' }) {
  return <Image src="/images/brand/dayout-logo.svg" alt={alt} width={1018} height={318} loading="eager" unoptimized className={l.logo} />;
}
