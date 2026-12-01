'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import c from './Shore.module.css';

const STILL = '(prefers-reduced-motion: reduce)';

/** Resolves once the page has loaded and the browser is idle, so the sea never delays anything else. */
async function pageIdle() {
  if (document.readyState !== 'complete') {
    await new Promise((done) => { window.addEventListener('load', done, { once: true }); });
  }
  await new Promise((done) => { (window.requestIdleCallback ?? setTimeout)(done); });
}

/**
 * The banner photo. Once the page is idle, its water starts to move on a canvas that shows the same
 * photo. The still photo stays for visitors who asked for less motion or data, and on devices that
 * cannot run it. `children` sit in the row with the pause button.
 */
export default function SeaPhoto({ children }) {
  const photoRef = useRef(null);
  const canvasRef = useRef(null);
  const syncRef = useRef(null);
  const pausedRef = useRef(false);
  const [moving, setMoving] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (window.matchMedia(STILL).matches || navigator.connection?.saveData) return;
    const canvas = canvasRef.current;
    // The banner is sticky: it stays in place while the next wave rolls over it.
    const nextWave = canvas.closest('section').nextElementSibling;
    let sea = null;
    let lib = null;
    let frame = 0;
    let last = null;
    let clock = 0;
    let ended = false;

    const draw = () => sea.draw(clock, lib.easeIn(clock), window.devicePixelRatio);
    const tick = (now) => {
      frame = requestAnimationFrame(tick);
      if (!lib.isFrameDue(now, last)) return;
      // A tab that was hidden carries on from where it was.
      if (last !== null) clock += Math.min((now - last) / 1000, 0.1);
      last = now;
      draw();
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      last = null;
    };
    // Runs the water only while it is wanted and can be seen.
    const sync = () => {
      const covered = nextWave.getBoundingClientRect().top <= 0;
      if (pausedRef.current || covered) stop();
      else if (!frame) frame = requestAnimationFrame(tick);
    };
    const resize = new ResizeObserver(draw);
    const end = () => {
      ended = true;
      stop();
      resize.disconnect();
      window.removeEventListener('scroll', sync);
      canvas.removeEventListener('webglcontextlost', lose);
      syncRef.current = null;
    };
    const lose = () => {
      end();
      setMoving(false);
    };

    const start = async () => {
      await pageIdle();
      if (ended) return;
      lib = await import('@/lib/sea');
      await photoRef.current?.decode();
      if (ended) return;
      sea = lib.createSea(canvas, photoRef.current);
      if (!sea) return;
      draw();
      setMoving(true);
      syncRef.current = sync;
      canvas.addEventListener('webglcontextlost', lose);
      window.addEventListener('scroll', sync, { passive: true });
      resize.observe(canvas);
      sync();
    };
    start().catch(reportError);

    return () => {
      end();
      sea?.destroy();
    };
  }, []);

  const toggle = () => {
    pausedRef.current = !pausedRef.current;
    setPaused(pausedRef.current);
    syncRef.current?.();
  };

  return (
    <>
      <Image
        ref={photoRef}
        src="/images/swell/topwaves.jpg"
        alt=""
        fill
        preload
        sizes="100vw"
        className={c.photo}
      />
      <canvas ref={canvasRef} aria-hidden="true" className={`${c.sea} ${moving ? c.moving : ''}`} />
      <span aria-hidden="true" className={c.scrim} />
      <div className={c.foot}>
        {children}
        {moving ? (
          <button type="button" className={c.motion} aria-label={paused ? 'Play the moving sea' : 'Pause the moving sea'} onClick={toggle}>
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
              {paused
                ? <path d="M5 3l8 5-8 5z" fill="currentColor" />
                : <path d="M5 3v10M11 3v10" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />}
            </svg>
          </button>
        ) : null}
      </div>
    </>
  );
}
