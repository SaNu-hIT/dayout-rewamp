'use client';

import { useRef, useState } from 'react';
import { PLACES } from '@/data/goa-places';
import { classifyPosition, locationFailure } from '@/lib/places';

const OPTIONS = { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 };

/**
 * The visitor's position, asked for only when `locate` is called. It lives in this
 * component's memory: never sent, stored or put in a link.
 * status: 'ask' | 'finding' | 'here' | 'offMap' | 'far' | 'off' (refused) | 'failed'
 */
export function useVisitorLocation() {
  const [state, setState] = useState({ status: 'ask', position: null });
  const inFlight = useRef(false);

  /** `onAnswer` runs just before the answer changes the page. */
  const locate = (onAnswer) => {
    if (inFlight.current) return; // a second tap while finding asks nothing
    if (!navigator.geolocation) {
      setState({ status: 'failed', position: null });
      return;
    }
    const finish = (next) => {
      inFlight.current = false;
      onAnswer?.();
      setState(next);
    };
    inFlight.current = true;
    setState({ status: 'finding', position: null });
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const position = { lat: coords.latitude, lng: coords.longitude };
        finish({ status: classifyPosition(position, PLACES), position });
      },
      (error) => finish({ status: locationFailure(error.code), position: null }),
      OPTIONS,
    );
  };

  const clear = () => setState({ status: 'ask', position: null });

  return { ...state, locate, clear };
}
