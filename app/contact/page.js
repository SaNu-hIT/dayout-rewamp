import { CONTACT_META } from '@/data/seo';
import { CONTACT, ROUTES } from '@/data/swell';
import { pageMeta } from '@/lib/seo';
import { whatsappLink } from '@/lib/waves';
import ChatIcon from '@/components/swell/ChatIcon';
import { SiteFooter, SiteHeader, SiteHero, TEL } from '@/components/site/SiteChrome';
import c from '@/components/site/site.module.css';
import ContactForm from './ContactForm';
import s from './page.module.css';

export const metadata = pageMeta(CONTACT_META);

const HOURS = [
  { days: 'Mon – Sat', time: '9 am – 8 pm' },
  { days: 'Sunday', time: '10 am – 6 pm' },
];

export default function ContactPage() {
  return (
    <div className={c.page}>
      <SiteHeader current={ROUTES.contact} />
      <main>
        <SiteHero
          eyebrow="Let’s talk · Kochi office"
          title="Tell us where. We’ll plan the rest."
          lead="Send your dates and who is coming. A planner from our team replies with a plan, usually the same day."
          img="/images/swell/alleppey.jpg"
          alt="Houseboat on palm-lined Kerala backwaters"
          size="short"
        />

        <section className={`${c.section} ${c.deep}`} aria-label="Contact details and trip request">
          <div className={`${c.wrap} ${s.grid}`}>
            <div className={s.info}>
              <p className={`${c.mono} ${c.kicker}`}>Fastest reply</p>
              <h2 className={s.infoTitle}>WhatsApp is quickest.</h2>
              <a
                href={whatsappLink(CONTACT.phone, "Hi DayOut, I'd like to plan a trip.")}
                target="_blank"
                rel="noopener noreferrer"
                className={c.pill}
              >
                <ChatIcon />WhatsApp us<span className="sr-only"> (opens in a new tab)</span>
              </a>

              <dl className={s.details}>
                <div className={s.detail}>
                  <dt className={`${c.mono} ${s.detailLabel}`}>Call</dt>
                  <dd><a href={TEL}>{CONTACT.phone}</a></dd>
                </div>
                <div className={s.detail}>
                  <dt className={`${c.mono} ${s.detailLabel}`}>Email</dt>
                  <dd><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></dd>
                </div>
                <div className={s.detail}>
                  <dt className={`${c.mono} ${s.detailLabel}`}>Office</dt>
                  <dd><address>{CONTACT.address}</address></dd>
                </div>
                <div className={s.detail}>
                  <dt className={`${c.mono} ${s.detailLabel}`}>Hours</dt>
                  <dd>
                    <ul className={s.hours}>
                      {HOURS.map((h) => (
                        <li key={h.days}><span>{h.days}</span><span>{h.time}</span></li>
                      ))}
                    </ul>
                  </dd>
                </div>
              </dl>
            </div>

            <div className={s.formCard}>
              <ContactForm />
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
