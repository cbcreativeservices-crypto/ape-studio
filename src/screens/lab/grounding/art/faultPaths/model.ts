/**
 * Lesson 4 fault paths — THE TECHNICAL TRUTH (charter §2 layer 1). Pure,
 * zero React / React Native: the node tests import it directly.
 *
 * A CONCEPTUAL picture of paths, not a wiring guide (lesson04 figure
 * caption). A grounded source feeds one device through three conductors:
 *   L  — line: carries the normal load current out;
 *   N  — neutral: carries it back to the source (it can be hazardous; never
 *        a ground);
 *   PE — protective earth: a protective path, no load current.
 * The source's neutral-to-earth bond is an ABSTRACT BOX inside the source
 * and nowhere else (never at the equipment). A breaker / fuse sits on L.
 *
 * What each case draws comes from the Phase 3 engine
 * (engine/evaluateFaultScenario.ts) — never decided here:
 *   faultPath 'chassis_pe_to_source' → fault arrows through the chassis and
 *     PE BACK TO THE SOURCE (never into soil; no earth electrode is drawn);
 *   faultPath 'no_protective_path'   → PE drawn broken at the device, the
 *     chassis marked as possibly energized, the STOP WORK plate on it;
 *   construction 'class2'            → an insulated enclosure and no PE
 *     conductor to the device at all.
 * No touch simulation, no shock number, no control that switches a ground
 * off: the CASE key only picks one of four read-only pictures.
 */
import type { FaultCase, FaultScenarioResult } from '../../engine/evaluateFaultScenario.ts';

export type Conductor = 'L' | 'N' | 'PE';
export const CONDUCTORS: readonly Conductor[] = ['L', 'N', 'PE'];

/** The CASE key's options, in the data's order, with their key words. */
export const CASE_OPTIONS: readonly { id: FaultCase; label: string }[] = [
  { id: 'normal', label: 'NORMAL' },
  { id: 'fault_pe', label: 'FAULT (PE INTACT)' },
  { id: 'pe_missing', label: 'PE MISSING' },
  { id: 'class2', label: 'CLASS II' },
];

/** The page's starting case: FAULT (PE INTACT), the figure caption's own
 *  picture (a Class I device with BOTH the normal path and the fault path
 *  drawn). The walk's first step asks for NORMAL, so nothing it asks for is
 *  already true when the page opens. */
export const START_CASE: FaultCase = 'fault_pe';

/** What the drawing shows for an engine result. */
export type FaultPicture = {
  /** Class I: metal chassis bonded to PE. Class II: insulated enclosure. */
  device: 'class1' | 'class2';
  /** The PE conductor: intact to the chassis, broken at the device, or not
   *  run to this device at all (Class II). */
  pe: 'intact' | 'broken' | 'none';
  /** The insulation fault mark (×) between L and the chassis. */
  faultMark: boolean;
  /** Normal current arrows (L → load → N). Every case: the load runs. */
  normalArrows: true;
  /** Fault arrows (L → × → chassis → PE → the source's PE terminal → the
   *  bond box → the source). */
  faultArrows: boolean;
  /** The chassis is marked as possibly carrying a dangerous voltage. */
  chassisMayBeLive: boolean;
  /** Its word and ink while it may be live (the bezel's CHASSIS cell and the label on the drawing read the same). */
  chassisLive: ChassisLive | null;
  /** The STOP WORK plate on the chassis. */
  stopWork: boolean;
};

/** The word and ink for a chassis that may be live: MAY BE LIVE (orange) while the protective path is intact,
 *  MAY STAY LIVE (red) when it is broken. ONE value for the bezel and the drawing (audit pass 2, G2-032: the
 *  drawing said MAY BE LIVE in red in both cases while the bezel said MAY BE LIVE / MAY STAY LIVE). */
export type ChassisLive = { word: 'MAY BE LIVE' | 'MAY STAY LIVE'; tint: string };
export function chassisLive(r: FaultScenarioResult): ChassisLive | null {
  if (!r.exposedMetalMayBeEnergized) return null;
  return r.stopWork ? { word: 'MAY STAY LIVE', tint: '#ff6b5e' } : { word: 'MAY BE LIVE', tint: '#ff8a3d' };
}

export function pictureFor(r: FaultScenarioResult): FaultPicture {
  const class2 = r.construction === 'class2';
  return {
    device: class2 ? 'class2' : 'class1',
    pe: class2 ? 'none' : r.faultPath === 'no_protective_path' ? 'broken' : 'intact',
    faultMark: r.faultPath !== 'none',
    normalArrows: true,
    faultArrows: r.faultPath === 'chassis_pe_to_source',
    chassisMayBeLive: r.exposedMetalMayBeEnergized,
    chassisLive: chassisLive(r),
    stopWork: r.stopWork,
  };
}

/** The drawing's KEY: exactly the lesson's figure.key, in its order (12
 *  lines). `here` = is that symbol in the picture of this case. */
export type KeySymbol = 'L' | 'N' | 'PE' | 'source' | 'breaker' | 'load' | 'chassis' | 'fault' | 'normalPath' | 'faultPath' | 'shield' | 'signalRef';
export const KEY_SYMBOLS: readonly KeySymbol[] = ['L', 'N', 'PE', 'source', 'breaker', 'load', 'chassis', 'fault', 'normalPath', 'faultPath', 'shield', 'signalRef'];

export function keyHere(sym: KeySymbol, p: FaultPicture): boolean {
  switch (sym) {
    case 'PE':
      return true; // drawn from the source in every case (to the device, broken, or stopping short for Class II)
    case 'chassis':
      return p.device === 'class1';
    case 'fault':
      return p.faultMark;
    case 'faultPath':
      return p.faultArrows;
    default:
      return true;
  }
}

/** Plain words for a conductor (the drawing prints the letters). */
export const CONDUCTOR_NAME: Readonly<Record<Conductor, string>> = { L: 'line', N: 'neutral', PE: 'protective earth' };

/* ── the bezel's words (read-only readouts; the page hands them to the rack) */

/** One bezel cell (the Rack Unit's BezelItem shape, readout fields only). */
export type Readout = { k: string; kNarrow?: string; v: string; sub?: string; tint?: string; vA11y?: string; flex?: number; caption?: string };

/** The STOP WORK plate's words: the lesson's own alert, its first sentence as
 *  the heading and its second as the line (the whole alert is in the well). */
export function stopWords(alert: string): { head: string; line: string } {
  const parts = alert.split(/(?<=\.)\s+/);
  return { head: (parts[0] ?? '').replace(/\.$/, ''), line: parts[1] ?? '' };
}

/** The bezel's words for an engine result (read-only readouts). */
export function faultReadouts(r: FaultScenarioResult): Readout[] {
  const red = '#ff6b5e';
  const pe =
    r.construction === 'class2'
      ? { v: 'NONE', sub: 'by design' }
      : r.faultPath === 'chassis_pe_to_source'
        ? { v: 'FAULT PATH', sub: 'to the source', tint: '#ff8a3d' }
        : r.faultPath === 'no_protective_path'
          ? { v: 'BROKEN', sub: 'no path', tint: red }
          : { v: 'IDLE', sub: 'leakage only' };
  const live = chassisLive(r);
  const chassis: { v: string; tint?: string } = live ? { v: live.word, tint: live.tint } : { v: r.construction === 'class2' ? 'INSULATED' : 'NO FAULT' };
  const prot = r.protectionMayOperate ? { v: 'MAY OPERATE', sub: 'if adequate' } : r.faultPath === 'no_protective_path' ? { v: 'MAY NOT OPERATE', tint: red } : { v: 'NO FAULT' };
  return [
    { k: 'LOAD PATH', kNarrow: 'LOAD', v: 'L, THEN N', sub: 'via the load', vA11y: 'Load current: out on L, through the load, back on N', caption: 'normal current' },
    { k: 'PE', v: pe.v, sub: pe.sub, tint: pe.tint, vA11y: `Protective earth: ${pe.v.toLowerCase()}${pe.sub ? `, ${pe.sub}` : ''}`, caption: 'protective path' },
    { k: 'CHASSIS', kNarrow: 'METAL', v: chassis.v, tint: chassis.tint, vA11y: `Chassis: ${chassis.v.toLowerCase()}`, flex: 1.15 },
    { k: 'BREAKER / FUSE', kNarrow: 'BREAKER', v: prot.v, sub: prot.sub, tint: prot.tint, vA11y: `Breaker or fuse: ${prot.v.toLowerCase()}${prot.sub ? `, ${prot.sub}` : ''}`, flex: 1.2 },
  ];
}

