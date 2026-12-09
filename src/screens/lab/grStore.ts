/**
 * THE LIVE GR READING, OFF THE LAB'S RENDER PATH (owner 2026-12-08, finding 2:
 * "the live GR readout and meter run late compared with the picture").
 *
 * Measured on the Pixel with sound on: the GR poll (every 50 ms) wrote the
 * reading into the dynamics lab's ROOT state, so every change re-rendered the
 * whole lab — the rack, the dock, the guide host and the drawing's props — and
 * each of those renders held the JS thread for 150 to 300 ms. While the note
 * was being turned down the poll therefore landed only every 170–310 ms, and
 * the GR readout and meter stepped along behind the NOW line. With the root
 * update skipped the poll landed every 50–60 ms with no gap over 120 ms.
 *
 * The reading now lives here. Only the parts that SHOW it subscribe (the GR
 * bezel cell, the GR ladder beside the display, the GAIN REDUCTION meter), so
 * a new reading re-renders those three small components and nothing else.
 */
import { useSyncExternalStore } from 'react';

/** A move the meter and the 0.1 dB readout cannot show is not published
 *  (the old root-state guard, perf hunt 2026-10-03). */
export const GR_STORE_MIN_STEP_DB = 0.05;

export type GrStore = {
  get(): number;
  /** Publish a reading; a move under GR_STORE_MIN_STEP_DB is dropped, except a
   *  write of exactly 0 (stop), which always lands. */
  set(v: number): void;
  subscribe(listener: () => void): () => void;
  /** The bezel cell's live value ("12.3 dB"), for BezelItem.live. */
  live: { subscribe(listener: () => void): () => void; get(): string };
};

export function createGrStore(): GrStore {
  let value = 0;
  const listeners = new Set<() => void>();
  const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  };
  const get = () => value;
  return {
    get,
    set(v: number) {
      if (!Number.isFinite(v)) return;
      if (v === value) return;
      if (v !== 0 && Math.abs(v - value) < GR_STORE_MIN_STEP_DB) return;
      value = v;
      for (const l of [...listeners]) l();
    },
    subscribe,
    live: { subscribe, get: () => `${value.toFixed(1)} dB` },
  };
}

/** The current reading; re-renders only the caller when it changes. */
export function useGr(store: GrStore): number {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}
