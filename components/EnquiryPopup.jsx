'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { submitLead } from '@/app/actions';
import { hasReadEnough, shouldShowPopup, SMALL_SCREEN, suppressUntil } from '@/lib/popup';
import styles from './EnquiryPopup.module.css';

const STORAGE_KEY = 'dayout_enquiry_ts';
const OPEN_DELAY_MS = 1800;

// `:is()` skips selectors a browser does not know.
const OPEN_LAYER = ':is(dialog[open], :popover-open)';
const FIELD = 'input, select, textarea';

/** Whether the visitor is in the menu or another dialog, or filling in a field. */
function isBusy() {
  return Boolean(document.querySelector(OPEN_LAYER) || document.activeElement?.matches(FIELD));
}

function readStored() {
  try { return localStorage.getItem(STORAGE_KEY); } catch { return null; }
}

function store(value) {
  try { localStorage.setItem(STORAGE_KEY, value); } catch {}
}

/**
 * Enquiry form that opens on a timer, or after some reading on small screens. Built on the
 * native modal <dialog>: the browser handles Esc, keeps focus inside, makes the page behind
 * inert, and returns focus on close.
 */
export default function EnquiryPopup() {
  const pathname = usePathname();
  const dialogRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState('idle'); // idle | submitting | success
  const [error, setError] = useState('');
  const inFlight = useRef(false);

  useEffect(() => {
    if (!shouldShowPopup(pathname, readStored(), Date.now())) return;
    const show = () => {
      setOpen(true);
      store(suppressUntil(Date.now()));
    };

    if (!window.matchMedia(SMALL_SCREEN).matches) {
      const timer = setTimeout(show, OPEN_DELAY_MS);
      return () => clearTimeout(timer);
    }

    const start = performance.now();
    const onScroll = () => {
      const visit = { msOnPage: performance.now() - start, scrollY: window.scrollY, screenHeight: window.innerHeight };
      if (!hasReadEnough(visit) || isBusy()) return;
      window.removeEventListener('scroll', onScroll);
      show();
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [pathname]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && dialog && !dialog.open) dialog.showModal();
  }, [open]);

  const close = () => dialogRef.current?.close();

  // Clicks on the backdrop land on the <dialog> itself; clicks inside land on its content.
  const onDialogClick = (event) => {
    if (event.target === event.currentTarget) close();
  };

  // onSubmit, not a form action: React resets action forms afterwards, which would wipe the
  // visitor's input when the server rejects one field.
  const handleSubmit = async (event) => {
    event.preventDefault();
    if (inFlight.current) return; // a second tap before the first reply sends nothing
    const formData = new FormData(event.currentTarget);
    inFlight.current = true;
    setStatus('submitting');
    setError('');
    try {
      const res = await submitLead(formData);
      if (res.success) {
        setStatus('success');
        store(suppressUntil(Date.now(), { sent: true }));
      } else {
        setStatus('idle');
        setError(res.message);
      }
    } catch {
      setStatus('idle');
      setError('Unable to send right now. Please try again or WhatsApp us.');
    } finally {
      inFlight.current = false;
    }
  };

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-label="Quick Enquiry"
      onClick={onDialogClick}
      onClose={() => setOpen(false)}
    >
      <div className={styles.popup}>
        {status === 'success' ? (
          <div className={styles.success}>
            <div className={styles.successIcon} aria-hidden="true">✓</div>
            <h3>We got your enquiry!</h3>
            <p>Our team will reach out to you shortly. We’ll send a plan built around your dates.</p>
            {/* The submit button that held focus is gone; keep focus inside the dialog. */}
            <button type="button" className={styles.closeSuccessBtn} onClick={close} autoFocus>
              Explore DayOut
            </button>
          </div>
        ) : (
          <>
            <div className={styles.header}>
              <button type="button" className={styles.closeBtn} onClick={close} aria-label="Close">×</button>
              <div className={styles.badge}>Limited Slots Available</div>
              <h2>Plan your trip</h2>
              <p>Tell us what you’re looking for and we’ll craft the perfect trip for you.</p>
            </div>
            <div>
              <form className={styles.form} onSubmit={handleSubmit}>
                <div className={styles.row}>
                  <div className={styles.field}>
                    <label htmlFor="eq-name">Your Name *</label>
                    <input id="eq-name" name="name" type="text" required autoComplete="name" placeholder="John Doe" />
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="eq-phone">Phone *</label>
                    <input id="eq-phone" name="phone" type="tel" required autoComplete="tel" placeholder="+91 98765 43210" />
                  </div>
                </div>
                <div className={styles.field}>
                  <label htmlFor="eq-destination">Where do you want to go?</label>
                  <select id="eq-destination" name="destination">
                    <option value="">Select a destination...</option>
                    <option value="north_india">North India (Ladakh, Kashmir, Rajasthan)</option>
                    <option value="kerala">Kerala (Munnar, Alleppey)</option>
                    <option value="goa">Goa</option>
                    <option value="south_india">Rest of South India and islands</option>
                    <option value="other">Not sure yet — surprise me!</option>
                  </select>
                </div>
                <div className={styles.field}>
                  <label htmlFor="eq-email">Email Address</label>
                  <input id="eq-email" name="email" type="email" autoComplete="email" placeholder="john@example.com" />
                </div>
                <div className="hp-field" aria-hidden="true">
                  <label htmlFor="eq-website">Website</label>
                  <input id="eq-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
                </div>
                <button type="submit" className={styles.submitBtn} disabled={status === 'submitting'}>
                  {status === 'submitting' ? 'Sending...' : 'Get a Free Quote →'}
                </button>
                <p className={styles.error} role="alert">{error}</p>
              </form>
              <button type="button" className={styles.skipLink} onClick={close}>
                No thanks, I’ll browse on my own
              </button>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
