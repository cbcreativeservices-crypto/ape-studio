/**
 * Electronics Workbench Lab — Lesson 7 (measurement literacy and signal
 * tracing): the PURE half of the bench. Settings → what the page shows.
 * Node-loadable, zero React. Builder BENCH-B, 2026-12-14
 * (brief EW_BRIEF_BENCH_MODEL.md).
 *
 * Every level comes from chain.ts `chainLevels` (the lesson's chain: one
 * fifth, gain 2, gain 4 when wrong, output gain 1, 4.5 V resting level) and is
 * shown through scope.ts `scopeView` / `scopeTrace` (AC coupled, ×1, 0.2 ms
 * per division, VOLTS / DIV picked per test point so that TWICE the healthy
 * peak stays well inside the screen: JOB 3's gain of 4 never reaches the
 * frame and never looks clipped; review EX-B-013, FX-2 2026-12-15). The
 * evidence rule is chain.ts `provenFault`.
 * GAIN FROM TPn is a two-point measurement: it shows a number only when the
 * present job's record holds a SCOPE reading, with the present wave, at the
 * test point before (review EX-B-012).
 *   JOB 1 = open path inside the output stage (chainLevels 'open_path',
 *           'tp3_tp4'); JOB 2 = no fault; JOB 3 = wrong gain (gain 4).
 *
 * READINGS CARRIED IN THE SETTINGS (BenchValues keys that are NOT dock
 * controls; `settle07` keeps them, the page never shows them as controls):
 *   seen_1, seen_2, seen_3: the readings taken in JOB 1, 2 and 3, in the order
 *     taken, comma separated, no repeats. A token is `<tp>.scope.<wave>` or
 *     `<tp>.meter_dc`. One is added whenever a change leaves the probe on a
 *     test point with that tool (and wave) while that job is on the bench.
 *   verdict: '' | 'not_enough' | 'right' | 'wrong': fixed when FOUND IT is
 *     tapped (also when the same key is tapped again), from the scope readings
 *     of the present job. Changing JOB sets found to 'none' and verdict to ''
 *     (the readings stay).
 */
import type { BezelItem } from '../../rack/rackTypes';
import { pick, type BenchValues, type DockControl } from '../bench/benchTypes.ts';
import {
  TEST_POINTS,
  chainLevels,
  levelChange,
  provenFault,
  rmsOf,
  type ChainFault,
  type ChainLevels,
  type OpenAt,
  type StageId,
  type TestPoint,
} from '../engine/chain.ts';
import { NO_READING, fmtDb, fmtHertz, fmtVolts, sig } from '../engine/fmt.ts';
import { scopeTrace, scopeView, VOLTS_DIV_STEPS_V, type ScopeSettings } from '../engine/scope.ts';
import type { Wave } from '../engine/signal.ts';
import { signedVolts, spoken } from './lesson05Model.ts';

export const GEN_FREQ_07 = 1000;
/** The generator swings ±1 V with both waves. */
export const GEN_PEAK_07 = 1;
export const SUPPLY_LABEL_07 = '9 V';
export const TIME_DIV_07 = 0.0002;
export const TRACE_POINTS_07 = 241;

export const JOB_FAULT: Readonly<Record<string, { fault: ChainFault; openAt?: OpenAt }>> = {
  '1': { fault: 'open_path', openAt: 'tp3_tp4' },
  '2': { fault: 'none' },
  '3': { fault: 'wrong_gain' },
};
/** The right FOUND IT answer per job. */
export const JOB_ANSWER: Readonly<Record<string, StageId | 'no_fault'>> = { '1': 'output', '2': 'no_fault', '3': 'gain_stage' };

/** The BenchValues keys that carry readings and the verdict (never dock controls). */
export const CARRIED_07 = ['seen_1', 'seen_2', 'seen_3', 'verdict'] as const;

export const START_07: BenchValues = {
  job: '1',
  test_point: 'tp1',
  tool: 'meter_dc',
  wave: 'sine',
  found: 'none',
  // the reading on the screen at START (METER DC at TP1 in JOB 1) counts as taken
  seen_1: 'tp1.meter_dc',
  seen_2: '',
  seen_3: '',
  verdict: '',
};

export const CONTROLS_07: readonly DockControl[] = [
  { id: 'job', kind: 'keys', options: [{ id: '1', label: '1' }, { id: '2', label: '2' }, { id: '3', label: '3' }] },
  {
    id: 'test_point',
    kind: 'keys',
    options: [
      { id: 'tp1', label: 'TP1' },
      { id: 'tp2', label: 'TP2' },
      { id: 'tp3', label: 'TP3' },
      { id: 'tp4', label: 'TP4' },
    ],
  },
  { id: 'tool', kind: 'keys', options: [{ id: 'meter_dc', label: 'METER DC' }, { id: 'scope', label: 'SCOPE' }] },
  { id: 'wave', kind: 'keys', options: [{ id: 'sine', label: 'SINE' }, { id: 'square', label: 'SQUARE' }] },
  {
    id: 'found',
    kind: 'keys',
    options: [
      // START has no FOUND IT key lit; this key takes the answer back.
      { id: 'none', label: 'NO ANSWER' },
      { id: 'attenuator', label: 'ATTENUATOR' },
      { id: 'gain_stage', label: 'GAIN STAGE' },
      { id: 'output', label: 'OUTPUT' },
      { id: 'no_fault', label: 'NO FAULT' },
    ],
  },
];

/** Panels the lesson's guide points at (besides controls, readouts and the key). */
export const ANCHORS_07: readonly string[] = ['drawing', 'record'];

/* ── the chain for a job and wave ─────────────────────────────────────── */

/** The lesson's two waves (WAVE offers SINE and SQUARE only). */
type Wave07 = Extract<Wave, 'sine' | 'square'>;
const waveOf = (v: BenchValues): Wave07 => (pick(v, 'wave') === 'square' ? 'square' : 'sine');
const jobOf = (v: BenchValues): '1' | '2' | '3' => (pick(v, 'job') === '2' ? '2' : pick(v, 'job') === '3' ? '3' : '1');
const tpOf = (v: BenchValues): TestPoint => (TEST_POINTS.includes(pick(v, 'test_point') as TestPoint) ? (pick(v, 'test_point') as TestPoint) : 'tp1');

function levels(job: string, wave: Wave, healthy = false): ChainLevels {
  const r = rmsOf(wave, GEN_PEAK_07);
  const rms = r.ok ? r.rms : 0;
  const jf = healthy ? { fault: 'none' as ChainFault } : (JOB_FAULT[job] ?? JOB_FAULT['2']!);
  const c = chainLevels({ wave, rms }, jf.fault, jf.openAt);
  if (!c.ok) throw new Error(`lesson07Model: chainLevels refused (${c.reason})`); // cannot happen (test)
  return c;
}

/** VOLTS / DIV per test point: the smallest step that keeps TWICE the healthy wave's peak under 4 divisions (the
 *  screen's edge), so a gain of 4 where 2 is predicted still sits clear of the frame (1 V, 200 mV, 500 mV, 500 mV). */
export function voltsPerDiv07(tp: TestPoint): number {
  const peak = levels('2', 'square', true).points[tp].peak;
  return VOLTS_DIV_STEPS_V.find((s) => (2 * peak) / s < 4 - 1e-9) ?? VOLTS_DIV_STEPS_V.at(-1)!;
}

function scopeAt(job: string, wave: Wave, tp: TestPoint) {
  const p = levels(job, wave).points[tp];
  const signal = { wave, freq: GEN_FREQ_07, peak: p.peak, offset: p.dc };
  const settings: ScopeSettings = {
    timePerDiv: TIME_DIV_07,
    channel: { voltsPerDiv: voltsPerDiv07(tp), coupling: 'ac', probe: 'x1', scopeSet: 'x1' },
    trigger: { level: 0, slope: 'rising' },
    clipAt: 'reference',
    referencePoint: 'reference',
  };
  const view = scopeView(signal, settings);
  const trace = scopeTrace(signal, settings, TRACE_POINTS_07);
  if (!view.ok || !trace.ok) throw new Error('lesson07Model: scope refused'); // cannot happen (test)
  return { view, trace, settings };
}

/* ── the carried readings ─────────────────────────────────────────────── */

export function seenTokens(v: BenchValues, job: string): string[] {
  const s = pick(v, `seen_${job}`);
  return s ? s.split(',').filter(Boolean) : [];
}

function tokenOf(v: BenchValues): string {
  return pick(v, 'tool') === 'scope' ? `${tpOf(v)}.scope.${waveOf(v)}` : `${tpOf(v)}.meter_dc`;
}

/** Test points read with the scope in a job (either wave). */
export function scopeReadTps(v: BenchValues, job: string): TestPoint[] {
  const out: TestPoint[] = [];
  for (const t of seenTokens(v, job)) {
    const [tp, tool] = t.split('.');
    if (tool === 'scope' && !out.includes(tp as TestPoint)) out.push(tp as TestPoint);
  }
  return out;
}

/** The verdict FOUND IT gets for `answer` with the present job's scope readings. */
export function verdictFor(v: BenchValues, answer: string): 'not_enough' | 'right' | 'wrong' {
  const job = jobOf(v);
  const wave = waveOf(v);
  const proof = provenFault(levels(job, wave), levels(job, wave, true), scopeReadTps(v, job));
  if (!proof.ok || proof.proven === null) return 'not_enough';
  // Readings prove the job's answer (they can prove nothing else: the job has one fault or none).
  return answer === proof.proven ? 'right' : 'wrong';
}

/** Keeps the readings and the verdict in step with a change (see header). */
export function settle07(next: BenchValues, changed: string): BenchValues {
  const out: Record<string, string | number> = { ...next };
  for (const k of CARRIED_07) if (typeof out[k] !== 'string') out[k] = '';
  if (changed === 'job') {
    out.found = 'none';
    out.verdict = '';
  }
  const job = jobOf(out);
  const key = `seen_${job}`;
  const tokens = seenTokens(out, job);
  const tok = tokenOf(out);
  // A reading taken again moves to the newest place, so the record's "newest first" holds for a repeat (walk WK3-A-7-01).
  out[key] = [...tokens.filter((t) => t !== tok), tok].join(',');
  if (changed === 'found') out.verdict = pick(out, 'found') === 'none' ? '' : verdictFor(out, pick(out, 'found'));
  return out;
}

/* ── what the drawing shows ───────────────────────────────────────────── */

export type RecordRow07 = {
  tp: string;
  tool: 'METER DC' | 'SCOPE';
  /** With SCOPE: the wave read (absent for METER DC). */
  wave?: 'SINE' | 'SQUARE';
  /** What the healthy chain shows there with that tool (and wave). */
  prediction: string;
  /** What was read. */
  reading: string;
  matches: boolean;
};

export type Scene07 = {
  job: string;
  /** The chain left to right; the fault is never drawn. */
  stages: readonly { id: StageId; name: string }[];
  generator: { wave: 'sine' | 'square'; freq: string; low: string; high: string };
  /** The gain stage's supply, drawn beside it. */
  supply: string;
  /** Beside each test point: the healthy chain's level for the present WAVE (scope RMS) and its DC level. */
  testPoints: readonly { id: TestPoint; label: string; predictRms: string; predictDc: string }[];
  /** Where the probe is, and which instrument is drawn. */
  probeAt: TestPoint;
  tool: 'meter_dc' | 'scope';
  /** With METER DC: the meter's screen. */
  meter?: { display: string };
  /** With SCOPE: the screen (AC coupled), the trace in divisions (x 0 … 10, y above the center line). */
  scope?: {
    timePerDiv: string;
    voltsPerDiv: string;
    coupling: 'AC';
    xDiv: number[];
    yDiv: number[];
    /** The trace's top and bottom, signed. */
    high: string;
    low: string;
    divisionsTall: number;
  };
  /** With SCOPE: the screen as the panels kit draws it (ScopePanel's props): CH1's samples in displayed volts (the
   *  trace's divisions × VOLTS / DIV), evenly spaced over the 10 divisions. */
  scopePanel?: { traces: { id: string; label: string; samples: number[]; voltsPerDiv: number; zeroDiv: number; ink: 'a' }[]; timePerDiv: number; caption: string };
  /** With METER DC: the meter as the panels kit draws it (MeterPanel's props). */
  meterPanel?: { mode: 'vdc'; display: string; sub: string; redJack: 'v_ohm'; refused: false; beep: false };
  /** Every reading taken in this job, in the order taken. */
  record: readonly RecordRow07[];
  /** The stage FOUND IT marks (or 'no_fault'), and whether the answer was counted. */
  found?: { answer: string; verdict: 'not_enough' | 'right' | 'wrong' | '' };
};

export type Model07 = {
  states: string[];
  refused?: boolean;
  bezel: BezelItem[];
  summary: string;
  keyHere?: boolean[];
  scene: Scene07;
};

/** The bezel's shares: the 3-character TP narrow, the 8-character RMS / PEAK and the 9-character GAIN ("−13.98 dB")
 *  wider, so every value is whole on one line in a 338 dp panel. */
export const BEZEL_FLEX_07 = { tp: 0.6, level: 1.1, gain: 1.2 } as const;

const STAGE_NAME: Readonly<Record<StageId, string>> = { attenuator: 'ATTENUATOR', gain_stage: 'GAIN STAGE', output: 'OUTPUT STAGE' };
const TP_LABEL: Readonly<Record<TestPoint, string>> = { tp1: 'TP1', tp2: 'TP2', tp3: 'TP3', tp4: 'TP4' };
const ANSWER_WORDS: Readonly<Record<string, string>> = {
  attenuator: 'the attenuator',
  gain_stage: 'the gain stage',
  output: 'the output stage',
  no_fault: 'no fault',
};

/** `readBefore`: the test point just before `tp` has been read on the scope with this wave in this job. Without it
 *  a caption that compares the two would state a comparison the learner has not made (walk WK2-A-7-04), and the
 *  GAIN FROM cell's "—" needs its reason in words on screen (WK2-A-7-03): e07_tp_alone says both. */
function readingState(job: string, tp: TestPoint, tool: string, wave: Wave, readBefore: boolean): string {
  if (tool !== 'scope') return 'e07_meter_dc';
  if (tp === 'tp1') return wave === 'square' ? 'e07_tp1_square' : 'e07_tp1_sine';
  if (!readBefore) return 'e07_tp_alone';
  if (tp === 'tp2') return 'e07_tp2';
  if (tp === 'tp3') return job === '3' ? 'e07_tp3_high' : 'e07_tp3_ok';
  return job === '1' ? 'e07_tp4_open' : job === '3' ? 'e07_tp4_high' : 'e07_tp4_ok';
}

function rowOf(job: string, token: string): RecordRow07 {
  const [tpRaw, tool, waveRaw] = token.split('.');
  const tp = (TEST_POINTS.includes(tpRaw as TestPoint) ? tpRaw : 'tp1') as TestPoint;
  const wave: Wave = waveRaw === 'square' ? 'square' : 'sine';
  const actual = levels(job, wave).points[tp];
  const healthy = levels(job, wave, true).points[tp];
  if (tool === 'scope') {
    const reading = fmtVolts(scopeAt(job, wave, tp).view.displayedRms);
    const prediction = fmtVolts(healthy.rms);
    return { tp: TP_LABEL[tp], tool: 'SCOPE', wave: wave === 'square' ? 'SQUARE' : 'SINE', prediction, reading, matches: reading === prediction };
  }
  const reading = fmtVolts(actual.dc);
  const prediction = fmtVolts(healthy.dc);
  return { tp: TP_LABEL[tp], tool: 'METER DC', prediction, reading, matches: reading === prediction };
}

/** Settings → what the page shows (total and pure). */
export function model07(v: BenchValues): Model07 {
  const job = jobOf(v);
  const tp = tpOf(v);
  const wave = waveOf(v);
  const tool = pick(v, 'tool') === 'scope' ? 'scope' : 'meter_dc';
  const healthy = levels(job, wave, true);
  const actual = levels(job, wave);
  const found = pick(v, 'found');
  const verdictRaw = pick(v, 'verdict');
  const verdict = verdictRaw === 'not_enough' || verdictRaw === 'right' || verdictRaw === 'wrong' ? verdictRaw : '';

  const states: string[] = [];
  if (found && found !== 'none' && verdict) {
    states.push(verdict === 'not_enough' ? 'e07_not_enough' : verdict === 'wrong' ? 'e07_found_wrong' : job === '2' ? 'e07_no_fault_right' : 'e07_found_right');
  }
  const tpBefore = tp === 'tp1' ? null : TEST_POINTS[TEST_POINTS.indexOf(tp) - 1]!;
  states.push(readingState(job, tp, tool, wave, tpBefore === null || seenTokens(v, job).includes(`${tpBefore}.scope.${wave}`)));

  const bezel: BezelItem[] = [{ k: 'TP', v: TP_LABEL[tp], vA11y: `Probe on test point ${tp.slice(2)}`, flex: BEZEL_FLEX_07.tp }];
  let meter: Scene07['meter'];
  let scope: Scene07['scope'];
  let scopePanel: Scene07['scopePanel'];
  let meterPanel: Scene07['meterPanel'];
  let readingWords: string;
  if (tool === 'scope') {
    const s = scopeAt(job, wave, tp);
    const rms = fmtVolts(s.view.displayedRms);
    const peak = fmtVolts(s.view.displayedPeak);
    bezel.push({ k: 'RMS', v: rms, vA11y: `RMS ${spoken(rms)}`, flex: BEZEL_FLEX_07.level }, { k: 'PEAK', v: peak, vA11y: `Peak ${spoken(peak)}`, flex: BEZEL_FLEX_07.level });
    if (tp !== 'tp1') {
      // The level change from the test point before this one to this one, the same way (RMS) at both: a
      // two-point measurement of the stage between them. Only once that test point has been read on the scope with
      // the present wave in this job (EX-B-012): a one-probe scope cannot give a ratio to a point it has not read.
      const before = TEST_POINTS[TEST_POINTS.indexOf(tp) - 1]!;
      const readBefore = seenTokens(v, job).includes(`${before}.scope.${wave}`);
      const g = levelChange(actual.points[before].rms, actual.points[tp].rms);
      const gain = readBefore && g.ok && g.db !== null ? fmtDb(g.db) : NO_READING;
      const why = !readBefore ? `no reading, read test point ${before.slice(2)} on the scope with this wave first` : 'no reading, no signal arrives';
      bezel.push({ k: `GAIN FROM ${TP_LABEL[before]}`, kNarrow: 'GAIN', flex: BEZEL_FLEX_07.gain, v: gain, vA11y: `Gain from test point ${before.slice(2)} to test point ${tp.slice(2)}: ${gain === NO_READING ? why : spoken(gain)}` });
    }
    scope = {
      timePerDiv: `${sig(TIME_DIV_07 * 1e3)} ms`,
      voltsPerDiv: fmtVolts(s.settings.channel.voltsPerDiv),
      coupling: 'AC',
      xDiv: Array.from(s.trace.xDiv),
      yDiv: Array.from(s.trace.yDiv),
      high: signedVolts(s.view.displayedMax),
      low: signedVolts(s.view.displayedMin),
      divisionsTall: s.view.divisionsTall,
    };
    const vpd = s.settings.channel.voltsPerDiv;
    scopePanel = { traces: [{ id: 'ch1', label: 'CH1', samples: scope.yDiv.map((y) => y * vpd), voltsPerDiv: vpd, zeroDiv: 0, ink: 'a' }], timePerDiv: TIME_DIV_07, caption: 'AC COUPLING' };
    readingWords = `the scope reads ${spoken(rms)} RMS, from ${spoken(scope.low)} to ${spoken(scope.high)}`;
  } else {
    const dc = fmtVolts(actual.points[tp].dc);
    bezel.push({ k: 'DC', v: dc, vA11y: `DC level ${spoken(dc)}` });
    meter = { display: dc };
    meterPanel = { mode: 'vdc', display: dc, sub: 'DC VOLTS', redJack: 'v_ohm', refused: false, beep: false };
    readingWords = `the meter on DC reads ${spoken(dc)}`;
  }

  // The reading on the screen now is a reading taken (START shows one before any change).
  const taken = seenTokens(v, job).filter((t) => t !== tokenOf(v));
  taken.push(tokenOf(v));
  const record = taken.map((t) => rowOf(job, t));
  const scene: Scene07 = {
    job,
    stages: (['attenuator', 'gain_stage', 'output'] as const).map((id) => ({ id, name: STAGE_NAME[id] })),
    generator: { wave, freq: fmtHertz(GEN_FREQ_07), low: signedVolts(-GEN_PEAK_07), high: signedVolts(GEN_PEAK_07) },
    supply: SUPPLY_LABEL_07,
    testPoints: TEST_POINTS.map((id) => ({ id, label: TP_LABEL[id], predictRms: fmtVolts(healthy.points[id].rms), predictDc: fmtVolts(healthy.points[id].dc) })),
    probeAt: tp,
    tool,
    ...(meter ? { meter } : {}),
    ...(scope ? { scope } : {}),
    ...(scopePanel ? { scopePanel } : {}),
    ...(meterPanel ? { meterPanel } : {}),
    record,
    ...(found && found !== 'none' ? { found: { answer: found, verdict } } : {}),
  };

  const foundWords =
    scene.found === undefined
      ? ''
      : ` FOUND IT names ${ANSWER_WORDS[found] ?? found}: ${verdict === 'right' ? 'counted' : verdict === 'wrong' ? 'not that stage' : 'not counted yet, more readings needed'}.`;
  const summary =
    `JOB ${job}: the generator’s ${wave} wave, 1 kHz, swinging from minus 1 volt to plus 1 volt, runs through the attenuator, the gain stage on a 9 volt supply and the output stage to the load. ` +
    `The probe is on test point ${tp.slice(2)}, where the healthy chain shows ${spoken(scene.testPoints[TEST_POINTS.indexOf(tp)]!.predictRms)} RMS and ${spoken(scene.testPoints[TEST_POINTS.indexOf(tp)]!.predictDc)} DC; ${readingWords}. ` +
    `${record.length === 0 ? 'No readings recorded in the present job yet.' : `${record.length} ${record.length === 1 ? 'reading' : 'readings'} recorded in the present job.`}${foundWords}`;

  // The KEY lines whose symbol is in the drawing now (LESSON_07.figure.key order): the chain's always, the lit box
  // only while FOUND IT names a stage, the scope's with SCOPE, the meter with METER DC.
  const lit = scene.found !== undefined && scene.stages.some((st) => st.id === scene.found!.answer);
  const onScope = tool === 'scope';
  const keyHere = [true, true, true, true, true, true, lit, true, onScope, onScope, onScope, !onScope];
  return { states, bezel, summary, keyHere, scene };
}

