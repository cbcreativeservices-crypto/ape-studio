/**
 * Lesson 8 ground loops — THE TECHNICAL TRUTH (charter §2 layer 1). Pure,
 * zero React / React Native: the node tests import it directly.
 *
 * The numbers and words come from the engine (engine/hum.ts groundLoopModel,
 * an ILLUSTRATIVE model, never measurements). This file names the drawing's
 * parts and conductors, and which of them each scenario shows:
 *
 *   mixer and powered speaker, each a metal case on its OWN power cord whose
 *   PE conductor bonds the case to protective earth (both, in every
 *   scenario); between them a balanced cable whose signal pair (pins 2, 3)
 *   and shield (pin 1) are separate lines; the building's protective earth
 *   joining the two outlets is drawn as one conceptual path (the source bond
 *   abstracted). Scenarios 3–5 put a line-level isolator in the cable (the
 *   shield is NOT continuous through it; the pair passes by its windings);
 *   4 adds a laptop on its charger, linked to the mixer by USB; 5 adds a
 *   radio transmitter. No scenario and no control removes protective earth.
 */
import { L08_SCENARIOS, L08_SETUP, groundLoopModel, type L08ScenarioId, type LoopId } from '../../engine/hum.ts';

export { L08_SCENARIOS, groundLoopModel };
export type { L08ScenarioId, LoopId };

/** The page opens on the susceptible system with the paths shown: the walk's
 *  first step (the healthy system) is still to do, and the loop arrows are
 *  on screen from the start (its notice says they are drawn). */
export const START = { scenario: 's2_susceptible' as L08ScenarioId, paths: true } as const;

export type Part = 'mixer' | 'speaker' | 'isolator' | 'laptop' | 'charger' | 'radio';
export function partsShown(s: L08ScenarioId): Part[] {
  const st = L08_SETUP[s];
  return ['mixer', 'speaker', ...(st.isolator ? (['isolator'] as Part[]) : []), ...(st.laptopUsb ? (['laptop', 'charger'] as Part[]) : []), ...(st.radio ? (['radio'] as Part[]) : [])];
}

/**
 * Owner answer C5 (2026-12-15): the drawing shows the OLDER input. Where the
 * engine's system is the susceptible one, pin 1 of the powered speaker's
 * input is drawn running INTO its audio circuit (the “pin 1 problem”), not
 * straight to the chassis. The healthy system keeps pin 1 to the chassis.
 * The engine keeps the same susceptible speaker in scenarios 3, 4 and 5 (the
 * isolator is ADDED to it; the residual hum of scenario 4 exists only
 * because the input is still the older one), so the drawing keeps it too.
 */
export function pin1ViaAudio(s: L08ScenarioId): boolean {
  return L08_SETUP[s].susceptible;
}

/** A meter reading said aloud: “3 bars lit” (owner answer A7, 2026-12-15: a
 *  reading, never “3 of 5”, which sounds like progress). */
export function barsLit(n: number): string {
  if (!(n >= 1)) return 'no bars lit';
  return n === 1 ? '1 bar lit' : `${n} bars lit`;
}

/** The conductors drawn, as separate lines (spec §11: PE, the signal pair
 *  and the shield are never one line). */
export type ConductorId = 'pe.mixer' | 'pe.speaker' | 'pe.building' | 'pair' | 'shield' | 'usb' | 'pe.charger';
export function conductorsShown(s: L08ScenarioId): ConductorId[] {
  const st = L08_SETUP[s];
  return ['pe.mixer', 'pe.speaker', 'pe.building', 'pair', 'shield', ...(st.laptopUsb ? (['usb', 'pe.charger'] as ConductorId[]) : [])];
}

/* ── the drawing's KEY: exactly the lesson's figure.key, in its order ─────── */

export type KeySymbol = 'mixer' | 'speaker' | 'pe' | 'pair' | 'shield' | 'loop' | 'isolator' | 'laptop' | 'radio' | 'meter' | 'audio';
export const KEY_SYMBOLS: readonly KeySymbol[] = ['mixer', 'speaker', 'pe', 'pair', 'shield', 'loop', 'isolator', 'laptop', 'radio', 'meter', 'audio'];

export function keyHere(sym: KeySymbol, s: L08ScenarioId, paths: boolean): boolean {
  const st = L08_SETUP[s];
  switch (sym) {
    case 'loop':
      return paths && groundLoopModel(s).loops.length > 0;
    case 'isolator':
      return st.isolator;
    case 'laptop':
      return st.laptopUsb;
    case 'radio':
      return st.radio;
    // the AUDIO CIRCUIT box is drawn only where pin 1 runs into it (owner answer N2, 2026-12-20)
    case 'audio':
      return pin1ViaAudio(s);
    default:
      return true;
  }
}

/** The bezel's short word for the modeled noise (the meter shows the full one). */
export function noiseShort(s: L08ScenarioId): string {
  const m = groundLoopModel(s);
  if (m.kind === 'none') return 'NEGLIGIBLE';
  if (m.kind === 'radio') return 'BUZZ';
  return m.humLevel >= 0.75 ? 'AUDIBLE' : 'LOWER';
}

export const SOURCES = {
  'spec.s11': 'Owner handoff spec §11: mixer + powered speaker on intact PE, balanced link, five scenarios, "illustrative model, not measurements", separate PE / pair / shield conductors, no UI that invites removing safety ground.',
  'model': 'engine/hum.ts groundLoopModel: relative loop drive, coupling (healthy 0.05, susceptible 1), radio pickup independent of isolation. Teaching numbers, not measurements.',
} as const;
