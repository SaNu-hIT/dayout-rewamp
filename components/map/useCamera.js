'use client';

import { useEffect, useState } from 'react';
import { between, fitBox, panBy, zoomBy } from '@/lib/camera';

const FLY_MS = 450;

/**
 * Camera of one map. It follows `focus` ({ key, box }) and flies there when the key changes,
 * until the visitor moves the map. A null focus leaves it where it is.
 */
export function useCamera(focus, size, pad) {
  const [state, setState] = useState({ key: focus.key, box: focus.box, free: null, from: null, share: 1 });

  const goalOf = (s) => s.free ?? fitBox(s.box, size, pad);
  const shownOf = (s) => (s.share < 1 ? between(s.from, goalOf(s), s.share) : goalOf(s));
  const flyTo = (next) => setState((s) => ({ ...s, ...next(s), from: shownOf(s), share: 0 }));

  let current = state;
  if (focus.key !== null && focus.key !== state.key) {
    current = { key: focus.key, box: focus.box, free: null, from: shownOf(state), share: 0 };
    setState(current);
  } else if (focus.key === null && state.key !== null) {
    current = { ...state, key: null }; // coming back to the same focus flies again
    setState(current);
  }

  // `from` is a new object for every flight, so it starts a new animation.
  const flying = current.share < 1;
  const { from } = current;
  useEffect(() => {
    if (!flying) return undefined;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const share = calm ? 1 : Math.min(1, Math.max(0, (now - start) / FLY_MS));
      setState((s) => (s.from === from ? { ...s, share } : s));
      if (share < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [flying, from]);

  const move = (change) => setState((s) => ({ ...s, free: change(shownOf(s)), share: 1 }));
  return {
    cam: shownOf(current),
    flyToFocus: () => flyTo(() => ({ free: null })),
    flyToBox: (box) => flyTo(() => ({ free: fitBox(box, size, pad) })),
    flyToPoint: ({ x, y }, k) => flyTo(() => ({ free: { x: x + (pad[1] - pad[3]) / 2 / k, y: y + (pad[2] - pad[0]) / 2 / k, k } })),
    zoomStep: (factor) => flyTo((s) => ({ free: zoomBy(goalOf(s), factor, size) })),
    zoomAt: (factor, at) => move((cam) => zoomBy(cam, factor, size, at)),
    pan: (dx, dy) => move((cam) => panBy(cam, dx, dy)),
  };
}
