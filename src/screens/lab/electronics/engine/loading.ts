/**
 * Electronics Workbench Lab — Lesson 8 (resistors, potentiometers and
 * impedance loading): a source resistance into a load, and a potentiometer
 * (a "pot", a resistor with a sliding contact) used as a volume control.
 *
 * PURE TypeScript, zero React. Node-loadable. Deterministic (the dirty-wiper
 * spots come from a seeded source). SI units inside.
 *
 * MODEL (ideal resistors; every assumed value stated):
 *   • Source into load: an ideal voltage source behind its source resistance
 *     Rs, into a load RL. Output ratio = RL ÷ (Rs + RL), the calculator's
 *     electronics/divider (vin = 1, R1 = Rs, R2 = RL); with no load (open) the
 *     ratio is 1. 10 kΩ into 10 kΩ = 0.5 = −6.02 dB; into 100 kΩ = 0.9091 = −0.83 dB.
 *   • Potentiometer: total resistance Rt, wiper position x from 0 (fully down,
 *     wiper at the grounded end) to 1 (fully up, wiper at the input end).
 *     The lower leg (wiper to 0 V) is Rb = f(x)·Rt, the upper leg Ra = (1 − f(x))·Rt.
 *       linear taper:  f(x) = x
 *       log taper:     a LABELED NORMALIZED ILLUSTRATION, the common two-slope
 *                      approximation with 10 % of the resistance at half rotation:
 *                      f(x) = 0.2·x            for 0 ≤ x ≤ 0.5
 *                      f(x) = 0.1 + 1.8·(x − 0.5) for 0.5 < x ≤ 1
 *                      It is illustrative only: real "log" (audio) parts follow
 *                      their maker's curve, and those curves differ.
 *     Unloaded output ratio = Rb ÷ (Rs + Ra + Rb) (divider, Rs = source resistance, default 0).
 *     Loaded output ratio: the load RL sits across the lower leg, Rb ∥ RL
 *     (calculator electronics/parallelR), then the same divider.
 *   • Faults: 'open_wiper': the wiper has lost contact with the track, so the
 *     output pin is joined to nothing in the control. With NO load the output
 *     is FLOATING: reported in words, never as 0 V. With a load fitted, the
 *     load is the only thing joined to the output, and it joins the output to
 *     0 V: no current flows, so the loaded output is a level of ratio 0 (0 V,
 *     no dB level). 'dirty_wiper': a deterministic set of dropout spots along
 *     the track (seeded); with the wiper inside a spot the contact is lost
 *     there exactly as with an open wiper: unloaded, the output drops out
 *     (reported in words); loaded, the load holds it at 0 V (ratio 0).
 *     The model does not say how to repair a part, and a sound alone does not
 *     show which fault it is.
 *
 * RANGES: source 0 to 100 kΩ; load 100 Ω to 10 MΩ or none; pot total 1 kΩ to
 *   1 MΩ; position 0 to 1; seed any whole number 0 to 2³²−1.
 *
 * FORMULAS: ratio in dB = 20·log10(ratio) (calculator level/ampToDb), null at
 *   ratio 0 (silence has no dB level).
 */
import { WORKSPACES_LEVELS } from '../../calc/workspaces/levels.ts';
import { isFiniteNumber, seededRandom, tidy } from '../../grounding/engine/num.ts';
import { ampToDb, calcFunction, checkRange, dividerRatio, refuse } from './signal.ts';
import type { Refusal } from './signal.ts';

const PARALLEL = calcFunction(WORKSPACES_LEVELS as never, 'electronics', 'parallelR');
const parallelR = (a: number, b: number): number => PARALLEL({ rlist: [a, b] }, 'TOTAL RESISTANCE');

export const SOURCE_OHMS_RANGE = { min: 0, max: 100_000 } as const;
export const LOAD_OHMS_RANGE = { min: 100, max: 10_000_000 } as const;
export const POT_OHMS_RANGE = { min: 1_000, max: 1_000_000 } as const;
export const SOURCE_STEPS_OHMS: readonly number[] = [0, 100, 600, 1_000, 10_000];
export const LOAD_STEPS_OHMS: readonly number[] = [600, 1_000, 10_000, 100_000, 1_000_000];
export const POT_STEPS_OHMS: readonly number[] = [10_000, 50_000, 100_000];
export const POSITION_STEPS: readonly number[] = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1];

export type Taper = 'linear' | 'log';
export const TAPERS: readonly Taper[] = ['linear', 'log'];
export type PotFault = 'none' | 'open_wiper' | 'dirty_wiper';
export const POT_FAULTS: readonly PotFault[] = ['none', 'open_wiper', 'dirty_wiper'];

export const LOG_TAPER_NOTE =
  'The log taper here is an illustration: 10 % of the resistance at half rotation, in two straight pieces. Real audio-taper controls follow their own curves, and those curves differ.';

const SOURCE_MSG = 'Pick a source resistance from 0 Ω to 100 kΩ.';
const LOAD_MSG = 'Pick a load from 100 Ω to 10 MΩ, or no load.';

const dbOf = (ratio: number): number | null => (ratio > 0 ? tidy(ampToDb(ratio)) : null);

export type SourceIntoLoad = {
  ok: true;
  sourceOhms: number;
  loadOhms: number | null;
  open: boolean;
  /** Vload ÷ Vopen-circuit */
  ratio: number;
  db: number | null;
  /** RL ÷ Rs (null with no load or a 0 Ω source) */
  loadToSource: number | null;
  /** volts across the load when openCircuitVolts is given, else null */
  loadedVolts: number | null;
};

/** A source resistance into a load (or no load). */
export function sourceIntoLoad(p: { sourceOhms: number; loadOhms?: number; open?: boolean; openCircuitVolts?: number }): SourceIntoLoad | Refusal {
  const bad =
    checkRange(p?.sourceOhms, SOURCE_OHMS_RANGE.min, SOURCE_OHMS_RANGE.max, 'source_out_of_range', SOURCE_MSG) ??
    (p.open ? null : checkRange(p.loadOhms, LOAD_OHMS_RANGE.min, LOAD_OHMS_RANGE.max, 'load_out_of_range', LOAD_MSG)) ??
    (p.openCircuitVolts === undefined ? null : checkRange(p.openCircuitVolts, 0, 12, 'volts_out_of_range', 'Pick a source voltage from 0 V to 12 V.'));
  if (bad) return bad;
  const ratio = p.open ? 1 : dividerRatio(p.sourceOhms, p.loadOhms as number);
  if (!isFiniteNumber(ratio)) return refuse('not_a_number', 'The calculation could not be completed for these values.');
  return {
    ok: true,
    sourceOhms: p.sourceOhms,
    loadOhms: p.open ? null : (p.loadOhms as number),
    open: !!p.open,
    ratio: tidy(ratio),
    db: dbOf(ratio),
    loadToSource: p.open || p.sourceOhms === 0 ? null : tidy((p.loadOhms as number) / p.sourceOhms),
    loadedVolts: p.openCircuitVolts === undefined ? null : tidy(p.openCircuitVolts * ratio),
  };
}

/** The fraction of the total resistance in the lower leg at wiper position x. */
export function taperFraction(taper: Taper, position: number): { ok: true; fraction: number } | Refusal {
  const bad =
    (taper === 'linear' || taper === 'log' ? null : refuse('unknown_taper', 'Pick LINEAR or LOG for the taper.')) ??
    checkRange(position, 0, 1, 'position_out_of_range', 'The wiper position runs from 0 (fully down) to 1 (fully up).');
  if (bad) return bad;
  const f = taper === 'linear' ? position : position <= 0.5 ? 0.2 * position : 0.1 + 1.8 * (position - 0.5);
  return { ok: true, fraction: tidy(f) };
}

export type DropoutSpot = { from: number; to: number };

/** The dirty track's dropout spots for a seed (same seed, same spots). */
export function dirtyWiperSpots(seed = 1): DropoutSpot[] {
  const rnd = seededRandom(seed);
  const count = 3 + Math.floor(rnd() * 3); // 3 … 5
  const lo = 0.1;
  const slot = 0.8 / count;
  const spots: DropoutSpot[] = [];
  for (let i = 0; i < count; i++) {
    const half = 0.01 + rnd() * 0.01; // 0.01 … 0.02 wide each side
    const center = lo + i * slot + half + rnd() * (slot - 2 * half);
    spots.push({ from: tidy(center - half), to: tidy(center + half) });
  }
  return spots;
}

export type PotOut =
  | { kind: 'level'; ratio: number; db: number | null }
  | { kind: 'floating'; message: string }
  | { kind: 'dropout'; message: string };

export type PotResult = {
  ok: true;
  totalOhms: number;
  position: number;
  taper: Taper;
  resistanceFraction: number;
  lowerOhms: number;
  upperOhms: number;
  sourceOhms: number;
  loadOhms: number | null;
  fault: PotFault;
  unloaded: PotOut;
  /** null with no load */
  loaded: PotOut | null;
  /** the dirty track's spots (empty unless fault = 'dirty_wiper') */
  dropoutSpots: DropoutSpot[];
  /** LOG_TAPER_NOTE for the log taper, else null */
  taperNote: string | null;
};

const OPEN_WIPER_MESSAGE =
  'The wiper (the sliding contact) has lost touch with the track, so the output pin is joined to nothing inside the control. The output has no defined voltage: the signal drops out, and the next input may pick up hum or noise instead.';
const DROPOUT_MESSAGE =
  'At this position the wiper (the sliding contact) sits on a dirty spot and loses contact with the track. The signal drops out here and comes back past the spot, which is the crackle or gap a scratchy control makes.';

/** A potentiometer as a divider, with an optional source resistance and load. */
export function potOutput(p: {
  totalOhms: number;
  position: number;
  taper: Taper;
  loadOhms?: number;
  sourceOhms?: number;
  fault?: PotFault;
  seed?: number;
}): PotResult | Refusal {
  const rs = p?.sourceOhms ?? 0;
  const fault = p?.fault ?? 'none';
  const seed = p?.seed ?? 1;
  const bad =
    checkRange(p?.totalOhms, POT_OHMS_RANGE.min, POT_OHMS_RANGE.max, 'pot_out_of_range', 'Pick a control from 1 kΩ to 1 MΩ.') ??
    checkRange(rs, SOURCE_OHMS_RANGE.min, SOURCE_OHMS_RANGE.max, 'source_out_of_range', SOURCE_MSG) ??
    (p.loadOhms === undefined ? null : checkRange(p.loadOhms, LOAD_OHMS_RANGE.min, LOAD_OHMS_RANGE.max, 'load_out_of_range', LOAD_MSG)) ??
    (POT_FAULTS.includes(fault) ? null : refuse('unknown_fault', 'Pick NONE, OPEN WIPER or DIRTY WIPER for FAULT.')) ??
    (Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff ? null : refuse('seed_out_of_range', 'The fault seed is a whole number from 0 to 4294967295.'));
  if (bad) return bad;
  const tf = taperFraction(p.taper, p.position);
  if (!tf.ok) return tf;
  const rb = tf.fraction * p.totalOhms;
  const ra = p.totalOhms - rb;
  const spots = fault === 'dirty_wiper' ? dirtyWiperSpots(seed) : [];
  const inSpot = spots.some((s) => p.position >= s.from && p.position <= s.to);
  const level = (lower: number): PotOut => {
    const ratio = dividerRatio(rs + ra, lower);
    return { kind: 'level', ratio: tidy(ratio), db: dbOf(ratio) };
  };
  let unloaded: PotOut;
  let loaded: PotOut | null;
  // The wiper has no contact: a fitted load is the output's only path, to 0 V, so the load holds it at 0 V.
  const heldByLoad: PotOut = { kind: 'level', ratio: 0, db: null };
  if (fault === 'open_wiper') {
    unloaded = { kind: 'floating', message: OPEN_WIPER_MESSAGE };
    loaded = p.loadOhms === undefined ? null : heldByLoad;
  } else if (inSpot) {
    unloaded = { kind: 'dropout', message: DROPOUT_MESSAGE };
    loaded = p.loadOhms === undefined ? null : heldByLoad;
  } else {
    unloaded = level(rb);
    loaded = p.loadOhms === undefined ? null : level(parallelR(rb, p.loadOhms));
  }
  for (const o of [unloaded, loaded]) {
    if (o && o.kind === 'level' && !isFiniteNumber(o.ratio)) {
      return refuse('not_a_number', 'The calculation could not be completed for these values.');
    }
  }
  return {
    ok: true,
    totalOhms: p.totalOhms,
    position: p.position,
    taper: p.taper,
    resistanceFraction: tf.fraction,
    lowerOhms: tidy(rb),
    upperOhms: tidy(ra),
    sourceOhms: rs,
    loadOhms: p.loadOhms ?? null,
    fault,
    unloaded,
    loaded,
    dropoutSpots: spots,
    taperNote: p.taper === 'log' ? LOG_TAPER_NOTE : null,
  };
}
