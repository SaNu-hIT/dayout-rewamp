import Image from 'next/image';
import { CONTACT } from '@/data/swell';
import { directionsUrl, inSeason, seasonLabel } from '@/lib/places';
import { whatsappLink } from '@/lib/waves';
import c from '@/components/site/site.module.css';
import Icon from './icons';
import s from './map.module.css';

const NEW_TAB = { target: '_blank', rel: 'noopener noreferrer' };

/** What an open row shows. `way` is the distance text, null without a starting point. */
export default function PlaceDetails({ place, way, originName, badge, month, finding, problem, onLocate }) {
  const outOfSeason = month !== null && !inSeason(place.season, month);
  return (
    <>
      {place.img && (
        <span className={s.photo}>
          <Image src={place.img} alt={place.alt} fill sizes="(max-width: 1100px) 100vw, 460px" className={s.photoImg} />
        </span>
      )}
      {badge && <p className={s.badge}>{badge}</p>}
      <p className={s.blurb}>{place.blurb}</p>
      {outOfSeason && <p className={s.season}>Out of season now, best {seasonLabel(place.season)}</p>}
      {way
        ? <p className={s.way}><strong>{way}</strong> from {originName}{place.then && `, ${place.then}`}</p>
        : (
          <>
            <button type="button" className={`${c.pill} ${s.locate}`} onClick={onLocate} disabled={finding}>
              {finding ? <span className={s.spinner} aria-hidden="true" /> : <Icon name="target" />}
              {finding ? 'Finding you…' : 'Use my location'}
            </button>
            {problem && <p className={s.season}>{problem}</p>}
          </>
        )}
      <PlaceLinks place={place} chat="Plan on WhatsApp" go="Get directions" />
    </>
  );
}

export function PlaceLinks({ place, chat, go }) {
  return (
    <div className={s.actions}>
      <a href={whatsappLink(CONTACT.phone, `Hi DayOut, I'd like to visit ${place.name} in Goa.`)} {...NEW_TAB} className={`${c.pill} ${c.pillDark} ${s.action}`}>
        {chat}<span className="sr-only"> about {place.name} (opens in a new tab)</span>
      </a>
      <a href={directionsUrl(place.access ?? place)} {...NEW_TAB} className={`${s.directions} ${s.action}`}>
        {go}<span className="sr-only"> to {place.name} (opens in a new tab)</span>
      </a>
    </div>
  );
}
