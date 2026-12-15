/**
 * Electronics Workbench Lab — Lesson 7 (measurement literacy and signal
 * tracing): a generic three-stage chain with four test points.
 *
 *   generator ─ TP1 ─[ATTENUATOR]─ TP2 ─[GAIN STAGE]─ TP3 ─[OUTPUT]─ TP4 (across the load)
 *
 * PURE TypeScript, zero React. Node-loadable. Deterministic. SI units inside.
 *
 * MODEL (ideal, every assumed value stated; the values are Lesson 7's, whose
 * header is the model, bench builder BENCH-B 2026-12-14):
 *   • ATTENUATOR: an unloaded 40 kΩ / 10 kΩ divider, ratio 0.2 (one fifth,
 *     −13.98 dB), through the calculator's electronics/divider. The gain
 *     stage's input is ideal (draws no current), so nothing loads the divider.
 *   • GAIN STAGE: an ideal amplifier, voltage gain 2 (+6.02 dB), running from
 *     a single 9 V supply and biased at 4.5 V (half the supply). Its output can
 *     swing from 0 V to 9 V (ideal rails), so it clips when 4.5 V + the output
 *     peak passes 9 V (output peak > 4.5 V). With this chain no input in range
 *     reaches that: at the top of the range (2 V RMS) and the wrong gain (4),
 *     TP3 peaks at 0.2 × 4 = 0.8 times the input peak, so 1.6 V for a square
 *     (2 V peak), 2.26 V for a sine (2.83 V peak) and 2.77 V for a triangle
 *     (3.46 V peak, the largest), all under the 4.5 V limit.
 *   • OUTPUT: a coupling capacitor (ideal: blocks the 4.5 V DC, passes the
 *     signal unchanged) into a 10 kΩ load to 0 V. Ratio 1.
 *   • Overall: TP4 ÷ TP1 = 0.2 × 2 × 1 = 0.4 (−7.96 dB). The gain stage alone
 *     is the spec's example: 200 mV RMS in (TP2), 400 mV RMS out (TP3), gain 2.
 *   • DC levels: TP1 0 V, TP2 0 V, TP3 4.5 V (the bias), TP4 0 V.
 *   • Faults (one at a time):
 *       'none';
 *       'open_path': a broken connection at `openAt` (default between TP2 and
 *         the gain stage; Lesson 7's JOB 1 passes 'tp3_tp4', inside the output
 *         stage). Every test point after the break shows NO signal. In this
 *         chain each point after a break is still held by a resistor or the
 *         bias (TP2 by the divider's 10 kΩ to 0 V, TP3 by the 4.5 V bias, TP4
 *         by the load to 0 V), so its 0 V AC reading is a real reading, not a
 *         floating point;
 *       'wrong_gain': the gain stage has gain 4 (+12.04 dB) instead of 2, as if
 *         a feedback resistor had the wrong value. TP3 and TP4 read twice the
 *         expected level; overall gain 0.8 (−1.94 dB).
 *   • locateFault compares readings with the healthy chain driven by the TP1
 *     reading, with a ±5 % tolerance (meter and reading uncertainty).
 *   • provenFault (Lesson 7's evidence rule): a stage is proven faulty by two
 *     readings, the test point before it matching the healthy chain (±5 %) and
 *     the one after it not matching; NO FAULT is proven by TP1 and TP4 both
 *     matching. Any other set of readings proves nothing yet.
 *
 * RANGES: input RMS 0 to 2 V; waves as signal.ts. Readings 0 to 20 V RMS.
 *
 * FORMULAS: amplitude gain in dB = 20·log10(Vout ÷ Vin) (calculator level/ampToDb);
 *   power ratio in dB = 10·log10(Pout ÷ Pin) (calculator level/powToDb);
 *   peak of the input from its RMS: signal.ts peakFromRms.
 */
import { isFiniteNumber, tidy } from '../../grounding/engine/num.ts';
import { fmtVolts } from './fmt.ts';
import { ampToDb, checkRange, dividerRatio, peakFromRms, powToDb, refuse, rmsOf } from './signal.ts';
import type { Refusal, Wave } from './signal.ts';

export { rmsOf };

export type TestPoint = 'tp1' | 'tp2' | 'tp3' | 'tp4';
export const TEST_POINTS: readonly TestPoint[] = ['tp1', 'tp2', 'tp3', 'tp4'];
export type StageId = 'attenuator' | 'gain_stage' | 'output';
export const STAGES: readonly StageId[] = ['attenuator', 'gain_stage', 'output'];
/** Which two test points each stage sits between. */
export const STAGE_SPAN: Readonly<Record<StageId, readonly [TestPoint, TestPoint]>> = {
  attenuator: ['tp1', 'tp2'],
  gain_stage: ['tp2', 'tp3'],
  output: ['tp3', 'tp4'],
};

export type ChainFault = 'none' | 'open_path' | 'wrong_gain';
export const CHAIN_FAULTS: readonly ChainFault[] = ['none', 'open_path', 'wrong_gain'];
export type OpenAt = 'tp1_tp2' | 'tp2_tp3' | 'tp3_tp4';
export const OPEN_AT: readonly OpenAt[] = ['tp1_tp2', 'tp2_tp3', 'tp3_tp4'];

export const ATTEN_R1_OHMS = 40_000;
export const ATTEN_R2_OHMS = 10_000;
export const GAIN_OK = 2;
export const GAIN_WRONG = 4;
export const SUPPLY_V = 9;
export const BIAS_V = 4.5;
export const LOAD_OHMS = 10_000;
export const INPUT_RMS_RANGE = { min: 0, max: 2 } as const;
export const INPUT_RMS_STEPS_V: readonly number[] = [0.05, 0.1, 0.2, 0.5, 1, 2];
export const READING_TOLERANCE = 0.05;

export type PointLevel = { rms: number; peak: number; dc: number; hasSignal: boolean };
export type Gain = { ratio: number; db: number | null };

/** Ratio and dB of two RMS voltages (dB is null when either is 0: no level). */
export function levelChange(vinRms: number, voutRms: number): ({ ok: true } & Gain) | Refusal {
  const bad =
    checkRange(vinRms, 0, 1000, 'level_out_of_range', 'Pick a level from 0 V to 1000 V.') ??
    checkRange(voutRms, 0, 1000, 'level_out_of_range', 'Pick a level from 0 V to 1000 V.');
  if (bad) return bad;
  if (vinRms === 0) return refuse('no_input', 'With 0 V at the input there is nothing to compare, so the chain has no gain to show.');
  const ratio = voutRms / vinRms;
  return { ok: true, ratio: tidy(ratio), db: ratio > 0 ? tidy(ampToDb(ratio)) : null };
}

/** Power ratio in dB, 10·log10(Pout ÷ Pin). */
export function powerChange(pinWatts: number, poutWatts: number): ({ ok: true } & Gain) | Refusal {
  const bad =
    checkRange(pinWatts, 0, 1e6, 'power_out_of_range', 'Pick a power from 0 W to 1 MW.') ??
    checkRange(poutWatts, 0, 1e6, 'power_out_of_range', 'Pick a power from 0 W to 1 MW.');
  if (bad) return bad;
  if (pinWatts === 0) return refuse('no_input', 'With no input power there is nothing to compare.');
  const ratio = poutWatts / pinWatts;
  return { ok: true, ratio: tidy(ratio), db: ratio > 0 ? tidy(powToDb(ratio)) : null };
}

export type ChainLevels = {
  ok: true;
  fault: ChainFault;
  openAt: OpenAt | null;
  points: Record<TestPoint, PointLevel>;
  stageGains: Record<StageId, Gain>;
  overall: Gain;
  /** the gain stage runs out of supply (output peak above 4.5 V) */
  clipped: boolean;
  clipMessage: string | null;
};

const ATTEN_RATIO = dividerRatio(ATTEN_R1_OHMS, ATTEN_R2_OHMS);

const gainOf = (ratio: number): Gain => ({ ratio: tidy(ratio), db: ratio > 0 ? tidy(ampToDb(ratio)) : null });

/** The level at every test point for an input of `rms` volts RMS. */
export function chainLevels(input: { wave: Wave; rms: number }, fault: ChainFault, openAt: OpenAt = 'tp2_tp3'): ChainLevels | Refusal {
  const bad =
    checkRange(input?.rms, INPUT_RMS_RANGE.min, INPUT_RMS_RANGE.max, 'input_out_of_range', 'Pick an input level from 0 V to 2 V RMS.') ??
    (CHAIN_FAULTS.includes(fault) ? null : refuse('unknown_fault', 'Pick NONE, OPEN PATH or WRONG GAIN for FAULT.')) ??
    (OPEN_AT.includes(openAt) ? null : refuse('unknown_open_at', 'The break can be between TP1 and TP2, TP2 and TP3, or TP3 and TP4.'));
  if (bad) return bad;
  const pk = peakFromRms(input.wave, input.rms);
  if (!pk.ok) return pk;
  const crest = input.rms > 0 ? pk.peak / input.rms : 0;
  const open = fault === 'open_path' ? openAt : null;
  const gStage = fault === 'wrong_gain' ? GAIN_WRONG : GAIN_OK;
  const a = open === 'tp1_tp2' ? 0 : ATTEN_RATIO;
  const g = open === 'tp2_tp3' ? 0 : gStage;
  const o = open === 'tp3_tp4' ? 0 : 1;
  const r1 = input.rms;
  const r2 = r1 * a;
  const r3 = r2 * g;
  const r4 = r3 * o;
  const pt = (rms: number, dc: number): PointLevel => ({ rms: tidy(rms), peak: tidy(rms * crest), dc, hasSignal: rms > 0 });
  const outPeak = r3 * crest;
  const clipped = outPeak > SUPPLY_V - BIAS_V + 1e-12;
  const levels: ChainLevels = {
    ok: true,
    fault,
    openAt: open,
    points: { tp1: pt(r1, 0), tp2: pt(r2, 0), tp3: pt(r3, BIAS_V), tp4: pt(r4, 0) },
    stageGains: { attenuator: gainOf(a), gain_stage: gainOf(g), output: gainOf(o) },
    overall: gainOf(r1 > 0 ? r4 / r1 : a * g * o),
    clipped,
    clipMessage: clipped
      ? 'The gain stage runs from a 9 V supply and rests at 4.5 V (its bias, the steady DC level halfway up the supply), so its output can swing only 4.5 V each way. This input asks for more, so the tops and bottoms of the wave are cut flat (clipped). A scope shows the flat tops; a meter alone does not.'
      : null,
  };
  return levels;
}

export type FaultLocation = {
  ok: true;
  status: 'located' | 'need_more' | 'no_fault' | 'no_input';
  stage: StageId | null;
  kind: 'open_path' | 'wrong_gain' | 'wrong_level' | null;
  /** test points still needed before a stage can be named */
  needed: TestPoint[];
  message: string;
};

/** A reading matches the healthy chain within READING_TOLERANCE (two silent points match). */
export function matchesHealthy(reading: number, healthy: number): boolean {
  return Math.abs(reading - healthy) <= READING_TOLERANCE * healthy + 1e-12;
}

export type Proof = {
  ok: true;
  /** the stage the readings prove faulty, 'no_fault', or null when they prove nothing yet */
  proven: StageId | 'no_fault' | null;
  /** per test point taken: does its reading match the healthy chain? (null = not taken) */
  matches: Record<TestPoint, boolean | null>;
};

/**
 * Lesson 7's evidence rule (see header). `actual` and `healthy` are chainLevels
 * results for the SAME input; `taken` lists the test points read so far. A
 * ratio of two RMS levels does not depend on the wave, so readings taken with
 * either wave count.
 */
export function provenFault(actual: ChainLevels, healthy: ChainLevels, taken: readonly TestPoint[]): Proof | Refusal {
  if (!actual?.ok || !healthy?.ok || !Array.isArray(taken) || !taken.every((t) => TEST_POINTS.includes(t))) {
    return refuse('bad_readings', 'Pick test points TP1 to TP4 on a chain the bench has solved.');
  }
  const has = new Set(taken);
  const matches = Object.fromEntries(
    TEST_POINTS.map((tp) => [tp, has.has(tp) ? matchesHealthy(actual.points[tp].rms, healthy.points[tp].rms) : null]),
  ) as Record<TestPoint, boolean | null>;
  for (const stage of STAGES) {
    const [a, b] = STAGE_SPAN[stage];
    if (matches[a] === true && matches[b] === false) return { ok: true, proven: stage, matches };
  }
  if (matches.tp1 === true && matches.tp4 === true) return { ok: true, proven: 'no_fault', matches };
  return { ok: true, proven: null, matches };
}

const TP_NAME: Readonly<Record<TestPoint, string>> = { tp1: 'TP1', tp2: 'TP2', tp3: 'TP3', tp4: 'TP4' };
const STAGE_NAME: Readonly<Record<StageId, string>> = { attenuator: 'the attenuator', gain_stage: 'the gain stage', output: 'the output stage' };

/**
 * Names the faulty stage ONLY when the readings (RMS volts, sine input) are
 * enough: a good reading right before a bad one. Otherwise lists the test
 * points still needed. Readings are compared with the healthy chain driven
 * by the TP1 reading (±5 %).
 */
export function locateFault(readings: Partial<Record<TestPoint, number>>): FaultLocation | Refusal {
  if (!readings || typeof readings !== 'object') return refuse('not_a_number', 'Take a reading before asking where the fault is.');
  for (const tp of TEST_POINTS) {
    const v = readings[tp];
    if (v === undefined) continue;
    if (!isFiniteNumber(v) || v < 0 || v > 20) {
      return refuse('reading_out_of_range', 'A reading here is an RMS voltage from 0 V to 20 V.');
    }
  }
  if (readings.tp1 === undefined) {
    return {
      ok: true,
      status: 'need_more',
      stage: null,
      kind: null,
      needed: ['tp1'],
      message: 'Start at TP1, the input. Without the input level there is nothing to compare the other test points with.',
    };
  }
  if (readings.tp1 === 0) {
    return {
      ok: true,
      status: 'no_input',
      stage: null,
      kind: null,
      needed: [],
      message: 'TP1 reads 0 V, so no signal reaches the chain at all. Check the generator and its lead before looking inside the chain.',
    };
  }
  const expect = chainLevels({ wave: 'sine', rms: Math.min(readings.tp1, INPUT_RMS_RANGE.max) }, 'none');
  if (!expect.ok) return expect;
  const okAt = (tp: TestPoint): boolean => {
    const want = expect.points[tp].rms;
    return Math.abs((readings[tp] as number) - want) <= READING_TOLERANCE * want;
  };
  let lastGood: number = 0; // index of the last measured good point (TP1 is good by definition)
  for (let i = 1; i < TEST_POINTS.length; i++) {
    const tp = TEST_POINTS[i];
    if (readings[tp] === undefined) continue;
    if (okAt(tp)) {
      lastGood = i;
      continue;
    }
    // first bad reading at i; the fault is between lastGood and i
    if (i - lastGood > 1) {
      const needed = TEST_POINTS.slice(lastGood + 1, i) as TestPoint[];
      return {
        ok: true,
        status: 'need_more',
        stage: null,
        kind: null,
        needed,
        message: `${TP_NAME[TEST_POINTS[lastGood]]} reads as expected and ${TP_NAME[tp]} does not, but more than one stage sits between them. Measure ${needed.map((t) => TP_NAME[t]).join(' and ')} to find which stage.`,
      };
    }
    const stage = STAGES[i - 1];
    const v = readings[tp] as number;
    const kind = v === 0 ? 'open_path' : stage === 'gain_stage' ? 'wrong_gain' : 'wrong_level';
    const [from, to] = STAGE_SPAN[stage];
    return {
      ok: true,
      status: 'located',
      stage,
      kind,
      needed: [],
      message:
        kind === 'open_path'
          ? `${TP_NAME[from]} has the expected signal and ${TP_NAME[to]} has none, so the signal stops in ${STAGE_NAME[stage]} or its connections, between ${TP_NAME[from]} and ${TP_NAME[to]}.`
          : `${TP_NAME[from]} reads as expected but ${TP_NAME[to]} reads ${fmtVolts(v)} instead of ${fmtVolts(expect.points[to].rms)}, so ${STAGE_NAME[stage]} changes the level by the wrong amount.`,
    };
  }
  const missing = TEST_POINTS.filter((tp) => readings[tp] === undefined);
  if (missing.length > 0) {
    return {
      ok: true,
      status: 'need_more',
      stage: null,
      kind: null,
      needed: missing,
      message: `Every test point measured so far reads as expected. Measure ${missing.map((t) => TP_NAME[t]).join(' and ')} before deciding.`,
    };
  }
  return {
    ok: true,
    status: 'no_fault',
    stage: null,
    kind: null,
    needed: [],
    message: 'All four test points read as expected for this input, so the readings show no fault in the chain.',
  };
}
