'use client';

import { useEffect, useState } from 'react';
import { unpackRoads } from '@/lib/roads';

/** The road network, fetched once the page has settled. { status: 'loading' | 'ready' | 'failed', graph } */
export function useRoads() {
  const [roads, setRoads] = useState({ status: 'loading', graph: null });

  useEffect(() => {
    let active = true;
    const load = () => import('@/data/goa-roads.json').then(
      ({ default: packed }) => active && setRoads({ status: 'ready', graph: unpackRoads(packed) }),
      () => active && setRoads({ status: 'failed', graph: null }), // the map then shows straight-line distances
    );
    const later = window.requestIdleCallback ?? ((fn) => setTimeout(fn, 200)); // Safari has no idle callback
    const cancel = window.cancelIdleCallback ?? clearTimeout;
    const id = later(load);
    return () => {
      active = false;
      cancel(id);
    };
  }, []);

  return roads;
}
