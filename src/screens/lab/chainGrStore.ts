/**
 * THE SIGNAL CHAIN'S LIVE GR READINGS, OFF THE LAB'S RENDER PATH (2026-12-09,
 * the 12-08 toddler run: "Signal Chain redraws the whole screen 20 times a
 * second while sound plays").
 *
 * The 50 ms poll of the comp / gate / limiter gain reduction wrote the three
 * readings into SignalChainLabScreen's ROOT state, so every reading that moved
 * re-rendered the whole lab: the rack, the dock, the bezel, the guide host.
 * The Compression lab had the same fault and the same fix (grStore.ts,
 * finding 2, 2026-12-08): the readings live here, and only the parts that
 * SHOW them subscribe — the three dynamics units' GR LED rows and their
 * "GR −x.x dB" lines in chainRack.tsx. A reading re-renders those and nothing
 * else.
 */
import { useSyncExternalStore } from 'react';

export type ChainGr = { comp: number; gate: number; limiter: number };
export type ChainGrKey = keyof ChainGr;

/** Below this a GR meter or readout cannot show the change (0.1 dB display;
 *  the old root-state guard, perf hunt 2026-10-03). */
export const CHAIN_GR_EPS_DB = 0.05;

export const CHAIN_GR_ZERO: ChainGr = Object.freeze({ comp: 0, gate: 0, limiter: 0 });

/** Did any of the three move by a displayable amount? (pure) */
export function chainGrMoved(a: ChainGr, b: ChainGr): boolean {
  return (
    Math.abs(a.comp - b.comp) >= CHAIN_GR_EPS_DB ||
    Math.abs(a.gate - b.gate) >= CHAIN_GR_EPS_DB ||
    Math.abs(a.limiter - b.limiter) >= CHAIN_GR_EPS_DB
  );
}

export type ChainGrStore = {
  get(): ChainGr;
  /** Publish a poll; dropped unless a reading moved by CHAIN_GR_EPS_DB,
   *  except a return to all-zero (stop), which always lands. */
  set(v: ChainGr): void;
  subscribe(listener: () => void): () => void;
};

const finite = (n: unknown) => (typeof n === 'number' && Number.isFinite(n) ? n : 0);

export function createChainGrStore(): ChainGrStore {
  let value: ChainGr = CHAIN_GR_ZERO;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set(v: ChainGr) {
      const next: ChainGr = { comp: finite(v?.comp), gate: finite(v?.gate), limiter: finite(v?.limiter) };
      const zero = next.comp === 0 && next.gate === 0 && next.limiter === 0;
      if (zero) {
        if (value === CHAIN_GR_ZERO) return;
        value = CHAIN_GR_ZERO;
      } else {
        if (!chainGrMoved(value, next)) return;
        value = next;
      }
      for (const l of [...listeners]) l();
    },
    subscribe(l: () => void) {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
  };
}

/** One unit's reading; re-renders only the caller, and only when THAT
 *  unit's reading changes (a number snapshot, so the gate moving does not
 *  re-render the compressor's LEDs). */
export function useChainGr(store: ChainGrStore, key: ChainGrKey): number {
  const get = () => store.get()[key];
  return useSyncExternalStore(store.subscribe, get, get);
}
