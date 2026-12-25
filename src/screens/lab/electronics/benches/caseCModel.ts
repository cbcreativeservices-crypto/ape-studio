/**
 * Electronics Workbench Lab: final Case C's service bench ("Noise in an audio
 * device"), the PURE half (data/caseC.ts CASE_C, run on pages/CasePage.tsx).
 * Builder BENCH-E4 (TAG BENCHE4), 2026-12-14. No React, no art: the drawing
 * half (benches/caseC.tsx, pass 2) only turns `SceneC` into panels.
 *
 * settings (TOOL, TEST POINT, POWER) + the job on the bench + repaired
 *   ──modelC()──▶ the readouts, the spoken summary, the ONE reading the
 *   learner can log (or the bench's refusal in words), and the scene.
 *
 * Every number comes from engine/caseC.ts, which sits on engine/psu.ts
 * (`noiseEvidence`, `noiseWave`, the CASE_C_* and INJECTED_NOISE_* constants),
 * printed through engine/fmt.ts. The job picks psu.ts's variant:
 *   JOB 1 (cc_cap_100uf)          'failed_capacitor' (C1 at 100 µF)
 *   JOB 2 (cc_input_interference) 'injected_noise' (2 kHz on SIGNAL IN)
 *   JOB 3 (stop work), an unknown job, or a job whose right action is done:
 *                                 'nominal'.
 * The only words this file writes are readout keys, option labels, the spoken
 * summary and the stop-work refusal.
 *
 * THE PAGE (pages/CasePage.tsx) around this model:
 *   • nothing on the bench moves until the job's HAZARD CHECK is answered
 *     correctly, and on JOB 3 (the stop-work job) the bench never leaves
 *     START: the model still answers every setting; a stop job never gives a
 *     record reading, only the idle scope's flat line with POWER OFF;
 *   • JOB is locked while POWER is ON; picking a job returns the bench to
 *     START_C;
 *   • TOOL, TEST POINT and POWER are instrument settings, a probe position and
 *     the power switch: none is a circuit change, so none is locked by POWER;
 *   • a part-changing action (PART_ACTIONS_C) is refused while POWER is ON.
 *
 * NO GIVE-AWAY: the scene draws the unit AS DESIGNED on every job (C1 marked
 * 1000 µF); jobs differ only where an instrument reads a spot that shows the
 * fault, plus JOB 3's cracked cover over the wall-power section, which is the
 * visible hazard its own report names and its HAZARD CHECK asks the learner
 * to look for (figure key "Red cross", the kit's ✕ mark on the WALL POWER box).
 */
import type { BezelItem } from '../../rack/rackTypes.ts';
import { isPowered, pick, type BenchValues, type CaseReading, type DockControl, type KeyOption } from '../bench/benchTypes.ts';
import { CASE_C, STOP_CHOICE_ID } from '../data/caseC.ts';
import { CASE_PART_ACTIONS } from '../data/caseParts.ts';
import {
  CASE_C_NOISE_FLOOR_V,
  CASE_C_POINTS,
  CASE_C_TIME_PER_DIV_S,
  CASE_C_VOLTS_PER_DIV,
  SPECTRUM_MAX_HZ,
  SPECTRUM_MIN_HZ,
  caseCReading,
  largestLine,
  noiseFloorLine,
  spectrumLines,
  type CaseCPoint,
  type CaseCReading,
  type CaseCTool,
  type CaseCVariant,
  type Refusal,
} from '../engine/caseC.ts';
import { NO_READING, fmtAmps, fmtDb, fmtFarads, fmtHertz, fmtSeconds, fmtVolts } from '../engine/fmt.ts';
import { CASE_C_LOAD_A, RESERVOIR_NOMINAL_F } from '../engine/psu.ts';
import { ampToDb } from '../engine/signal.ts';
import type { Sheet } from '../art/schematic/sheet.ts';
import { PROBE_LABEL_C, sheetC } from './caseCLayout.ts';

/* ── the dock (the case page adds JOB before these and LOG READING after) ── */

/** The case header's START (job is the page's own state). */
export const START_C: BenchValues = { tool: 'scope_ac', point: 'rail', power: 'off' };

const TOOL_LABEL: Readonly<Record<CaseCTool, string>> = { scope_ac: 'SCOPE AC', spectrum: 'SPECTRUM' };
const POINT_OPTIONS: readonly KeyOption[] = [
  { id: 'rail', label: 'RAIL' },
  { id: 'signal_in', label: 'SIGNAL IN' },
  { id: 'output', label: 'OUTPUT' },
];

/** TOOL · TEST POINT (three positions: a tap key) · POWER. None is a circuit change (EW_BRIEF_ART B: instrument
 *  settings, probe positions and POWER itself are not), and each changes what the bench shows in every view, so none
 *  carries `lockedWhen`. No `settle`: both tools read all three points, so TOOL never moves TEST POINT. */
export const CONTROLS_C: readonly DockControl[] = [
  {
    id: 'tool',
    kind: 'keys',
    options: [
      { id: 'scope_ac', label: TOOL_LABEL.scope_ac },
      { id: 'spectrum', label: TOOL_LABEL.spectrum },
    ],
  },
  { id: 'point', kind: 'keys', options: POINT_OPTIONS },
  {
    id: 'power',
    kind: 'keys',
    options: [
      { id: 'off', label: 'OFF' },
      { id: 'on', label: 'ON' },
    ],
  },
];

/* ── the scene (plain data for the drawing half) ─────────────────────────── */

export type SpectrumPeakC = {
  hz: number;
  /** "2 kHz" (fmt.ts). */
  freqText: string;
  rmsVolts: number;
  /** "7.069 mV" (RMS, fmt.ts). */
  levelText: string;
  /** dB relative to 1 V RMS, and as printed ("−43.00 dB"). */
  db: number;
  dbText: string;
};

export type SceneC = {
  /** The unit AS DESIGNED, identical on every job: the drawing never marks a fault. Left to right: the closed WALL
   *  POWER box (hatched), the RAIL with C1 (polarized, + side marked) and the LOAD, then the audio stage with SIGNAL IN
   *  (the customer's cable plugged in) and OUTPUT; 0 V and REF. */
  unit: {
    wallPower: { label: 'WALL POWER'; closed: true };
    c1: { label: 'C1'; value: string; polarized: true };
    load: { label: 'LOAD'; value: string };
    points: readonly { id: CaseCPoint; label: string }[];
    ref: 'REF';
  };
  /** The unit as a kit schematic sheet (benches/caseCLayout.ts sheetC): the same on every job but for JOB 3's crack. */
  sheet: Sheet;
  /** POWER ON: the supply runs and the audio stage is powered. */
  powered: boolean;
  tool: CaseCTool;
  /** Where the tool's probe touches (one of the three points); the scope's reference clip always on REF. */
  probe: { point: CaseCPoint | null; label: string; clip: 'ref' };
  instrument:
    | {
        kind: 'scope';
        /** AC coupling: the steady DC is removed, the trace is centered on its own average. */
        coupling: 'ac';
        /** The trace's name on the screen ("CH1 RAIL") and the caption ("AC COUPLED", plus "NO READING" when refused: one
         *  row, so the divisions keep their size at the kit's least height). */
        label: string;
        caption: string;
        display: string;
        flat: boolean;
        /** Volts, drawn at i ÷ samples.length of the screen's width (10 divisions). Empty when refused. */
        samples: readonly number[];
        voltsPerDiv: number;
        timePerDiv: number;
        voltsPerDivText: string;
        timePerDivText: string;
      }
    | {
        kind: 'spectrum';
        display: string;
        /** Lines above the noise floor, lowest frequency first (empty when refused or clean). */
        peaks: readonly SpectrumPeakC[];
        /** Lines under the floor (above 0 V), lowest frequency first: drawn dim, with no words. */
        under: readonly { hz: number; db: number }[];
        /** The one word for the whole run of peaks when their words cannot each be placed ("18 PEAKS, LARGEST 22.45 mV AT 100 Hz"). */
        runWords: string;
        /** The floor's level (RMS volts and dB) and its uneven line, the same on every job. */
        floorVolts: number;
        floorText: string;
        floorDb: number;
        floorLine: readonly { hz: number; db: number }[];
        /** The axes: log frequency 20 Hz to 20 kHz, level in dB relative to 1 V RMS. */
        axis: { minHz: number; maxHz: number; minDb: number; maxDb: number };
      };
  /** The bench gives no reading at these settings (the instrument shows NO_READING). */
  refused: boolean;
  /** JOB 3's crack in the WALL POWER box's cover, bare metal showing (the visible hazard its report names). */
  crackedCover: boolean;
  /** The part fitted by the job's repair, once it is done (drawn as new), else null. JOB 2's repair replaces nothing. */
  replaced: 'c1' | null;
};

export type ModelC = { bezel: BezelItem[]; summary: string; reading: CaseReading; keyHere: boolean[]; scene: SceneC };

/* ── words ───────────────────────────────────────────────────────────────── */

/** The bench's refusal on the stop-work job (the page never opens WHAT THE BENCH SHOWS there; written for any other
 *  surface that shows it). */
export const STOP_JOB_REFUSAL_C = 'This job ended at the hazard check: the unit has a hazard clue, so nothing on it is measured.';
const NO_JOB = 'No unit is on the bench. Pick a JOB.';
/** Shown in place of the page's general line when a powered reading is not one the record takes at that point. */
export const NOTE_TAKES_SPECTRUM = 'At SIGNAL IN and OUTPUT the service record takes the SPECTRUM. Tap TOOL and pick SPECTRUM.';
export const NOTE_TAKES_SCOPE = 'At RAIL the service record takes SCOPE AC: the size of the ripple, peak to peak. Tap TOOL and pick SCOPE AC.';

const UNIT_WORDS: readonly [RegExp, string][] = [
  [/(\d) µV\b/g, '$1 microvolts'],
  [/(\d) mV\b/g, '$1 millivolts'],
  [/(\d) V\b/g, '$1 volts'],
  [/(\d) kHz\b/g, '$1 kilohertz'],
  [/(\d) Hz\b/g, '$1 hertz'],
];
/** Readout text in words for a screen reader ("854.5 mV" → "854.5 millivolts"). */
export function spoken(text: string): string {
  if (text === NO_READING) return 'no reading';
  return UNIT_WORDS.reduce((t, [re, w]) => t.replace(re, w), text)
    .replace(/(^|[^\d.])1 (microvolt|millivolt|volt|kilohertz|hertz)s?\b/g, '$11 $2')
    .replace(/−/g, 'minus ');
}

/* ── the model ───────────────────────────────────────────────────────────── */

/** The start of the KEY line for JOB 3's crack mark (shown only on that job). */
export const CRACK_KEY = 'Red cross';

const FAULT_VARIANT: Readonly<Record<string, CaseCVariant>> = { cc_cap_100uf: 'failed_capacitor', cc_input_interference: 'injected_noise' };
const SPECTRUM_AXIS = { minHz: SPECTRUM_MIN_HZ, maxHz: SPECTRUM_MAX_HZ, minDb: -100, maxDb: 0 } as const;

/** The evidence item these settings ARE (the case data's `at`), or null. */
export function evidenceAtC(v: BenchValues): string | null {
  const e = CASE_C.evidence.find((x) => Object.entries(x.at).every(([k, val]) => pick(v, k) === val));
  return e ? e.id : null;
}

const isTool = (x: string): x is CaseCTool => x === 'scope_ac' || x === 'spectrum';
const isPoint = (x: string): x is CaseCPoint => (CASE_C_POINTS as readonly string[]).includes(x);

/** A working unit at this tool and point with POWER ON: the SHOULD readout, the same on every job. */
function shouldRead(tool: CaseCTool, point: CaseCPoint): { short: string; words: string; sub?: string } {
  const r = caseCReading({ variant: 'nominal', tool, point, powered: true });
  if (!r.ok) return { short: NO_READING, words: '' };
  if (r.tool === 'scope_ac') return { short: fmtVolts(r.vpp), words: `reads ${fmtVolts(r.vpp)} peak to peak` };
  // Under the count, the same words as PEAKS's sub line: "LARGEST 22.45 mV" beside "LARGEST 219.5 mV" (every figure
  // in a cell says what it is, review WK2-C-23-01, FX6 round 4). See SPECTRUM_BEZEL_FLEX for how the two fit.
  const n = peakNames(r.peaks);
  return n.largest ? { short: n.v, words: `shows ${r.display}`, sub: `LARGEST ${n.largest}` } : { short: n.v, words: `shows ${r.display}` };
}

/**
 * The PEAKS readout: how many peaks stand above the noise floor ("3 PEAKS", "1 PEAK", NONE), and under it their names:
 * each frequency, the unit once when they share it ("100, 200, 300 Hz"), or a run by its ends ("100 Hz TO 3.1 kHz").
 * Width ruling 2026-12-15: on a 338 dp panel the spectrum's three cells are about 101, 134 and 84 dp; the names as
 * the value ("100 Hz, 200 Hz, 300 Hz") did not fit whole, so the count is the value and the names its sub line. SHOULD
 * shows the count alone (its names are in its spoken words and in the reading).
 */
function peakNames(peaks: readonly { hz: number; rmsVolts: number }[]): { v: string; sub?: string; largest?: string } {
  if (peaks.length === 0) return { v: 'NONE' };
  const v = peaks.length === 1 ? '1 PEAK' : `${peaks.length} PEAKS`;
  // A long run (RAIL) names its largest line, not its ends (review EX-F-013 / CG-4-004, FX7 2026-12-15): the count
  // alone does not say how large the ripple is (faulty rail 31 lines, the largest 219.5 mV; healthy 18, the largest
  // 22.45 mV). The run's ends stay in the reading's words and the graph's band.
  if (peaks.length > 3) {
    const big = largestLine(peaks)!;
    return { v, sub: `LARGEST ${fmtVolts(big.rmsVolts)}`, largest: fmtVolts(big.rmsVolts) };
  }
  const texts = peaks.map((p) => fmtHertz(p.hz));
  const unit = (t: string) => t.slice(t.lastIndexOf(' ') + 1);
  const shared = texts.every((t) => unit(t) === unit(texts[0]!));
  return { v, sub: shared && texts.length > 1 ? `${texts.map((t) => t.slice(0, t.lastIndexOf(' '))).join(', ')} ${unit(texts[0]!)}` : texts.join(', ') };
}

/**
 * The spectrum bezel's cell widths (POINT, PEAKS, SHOULD). POINT keeps just the room the kit's own estimate needs for
 * "SIGNAL IN" whole at 13.5 pt (0.6 em a character, 16 px of padding), so its key line stays, from 338 dp up. PEAKS and
 * SHOULD share the rest equally: their sub lines ("LARGEST 219.5 mV", "100, 200, 300 Hz", 16 characters) are 95 px
 * wide at 11 pt in the real face (Share Tech Mono, about 0.54 em, measured on screen at 338 wide, round 5), and these
 * cells give them a text box of about 95 px at 338, more at 353 and 375. They are drawn at 11 pt even where the kit's
 * shrink-to-fit does not run (the third walk saw it skip on the web, WK3-C-23-01; BezelReadouts is shared, reported).
 * Rounds: [6, 8, 5] (round 3), [6, 7, 7] (round 4), [13, 16, 16] (round 5).
 */
export const SPECTRUM_BEZEL_FLEX = [13, 16, 16] as const;

/** The lines under the noise floor at a point (each above 0 V), for the dim lines of the spectrum. */
function underFloor(variant: CaseCVariant, point: CaseCPoint, powered: boolean): { hz: number; db: number }[] {
  const all = spectrumLines(variant, point, powered);
  if (!all.ok) return [];
  const out: { hz: number; db: number }[] = [];
  for (const l of all.lines) if (l.db != null && l.rmsVolts <= CASE_C_NOISE_FLOOR_V) out.push({ hz: l.hz, db: l.db });
  return out;
}

const toPeak = (l: { hz: number; rmsVolts: number; db: number | null }): SpectrumPeakC => {
  const db = l.db ?? ampToDb(l.rmsVolts);
  return { hz: l.hz, freqText: fmtHertz(l.hz), rmsVolts: l.rmsVolts, levelText: fmtVolts(l.rmsVolts), db, dbText: fmtDb(db) };
};

/**
 * The bench for the present settings, the job on the bench and whether the job's right action is done. Total and pure.
 */
export function modelC(v: BenchValues, jobId: string, repaired: boolean): ModelC {
  const job = CASE_C.jobs.find((j) => j.id === jobId);
  const toolRaw = pick(v, 'tool');
  const pointRaw = pick(v, 'point');
  const tool: CaseCTool = isTool(toolRaw) ? toolRaw : 'scope_ac';
  const point: CaseCPoint | null = isPoint(pointRaw) ? pointRaw : null;
  const powered = isPowered(v);
  const stop = !!job?.stopWork;
  const variant: CaseCVariant = !job || stop || repaired ? 'nominal' : (FAULT_VARIANT[job.faultId] ?? 'nominal');

  // The reading: a stop job gives none (only the idle scope's flat line with POWER OFF); an unknown job gives none.
  let r: CaseCReading | Refusal;
  if (!job) r = { ok: false, reason: 'no_job', message: NO_JOB };
  else if (!isTool(toolRaw) || point == null) r = caseCReading({ variant, tool: toolRaw as CaseCTool, point: pointRaw as CaseCPoint, powered });
  else if (stop && (powered || tool !== 'scope_ac')) r = { ok: false, reason: 'stop_job', message: STOP_JOB_REFUSAL_C };
  else r = caseCReading({ variant, tool, point, powered });

  const refusal = r.ok ? null : r.message;
  const display = r.ok ? r.display : NO_READING;
  const evidenceId = r.ok && job && !stop ? evidenceAtC(v) : null;
  // A powered reading the record does not take here says which tool it takes instead (review CG-4-016, FX7).
  const note = r.ok && job && !stop && powered && evidenceId == null && point ? (tool === 'scope_ac' ? NOTE_TAKES_SPECTRUM : NOTE_TAKES_SCOPE) : undefined;
  const reading: CaseReading = note ? { evidenceId, display, refusal, note } : { evidenceId, display, refusal };

  // Readouts: where the probe is, what the tool reads, what a working unit reads there with POWER ON.
  const label = POINT_OPTIONS.find((o) => o.id === point)?.label ?? NO_READING;
  const should = point ? shouldRead(tool, point) : { short: NO_READING, words: '' };
  const pointItem: BezelItem = { k: 'POINT', v: label, vA11y: point ? `the probe is on ${label}` : 'no test point' };
  if (tool === 'spectrum') pointItem.flex = SPECTRUM_BEZEL_FLEX[0];
  const shouldItem: BezelItem = {
    k: 'SHOULD',
    v: should.short,
    vA11y: should.words ? `with POWER ON, a working unit here ${spoken(should.words)}` : 'no working value for this position',
  };
  if (tool === 'spectrum') shouldItem.flex = SPECTRUM_BEZEL_FLEX[2];
  if (tool === 'spectrum' && should.sub) shouldItem.sub = should.sub;
  let bezel: BezelItem[];
  if (tool === 'scope_ac') {
    const vpp = r.ok && r.tool === 'scope_ac' ? fmtVolts(r.vpp) : NO_READING;
    bezel = [pointItem, { k: TOOL_LABEL.scope_ac, v: vpp, vA11y: vpp === NO_READING ? 'the scope shows no reading' : `the scope on AC coupling reads ${spoken(vpp)} peak to peak` }, shouldItem];
  } else {
    const sp = r.ok && r.tool === 'spectrum' ? r : null;
    const names = sp ? peakNames(sp.peaks) : { v: NO_READING };
    const peaksItem: BezelItem = {
      k: 'PEAKS',
      v: names.v,
      flex: SPECTRUM_BEZEL_FLEX[1],
      vA11y: !sp ? 'the spectrum shows no reading' : sp.peaks.length === 0 ? 'no peaks above the noise floor' : `above the noise floor, the spectrum shows ${spoken(sp.display)}`,
    };
    if (names.sub) peaksItem.sub = names.sub;
    bezel = [pointItem, peaksItem, shouldItem];
  }

  // The scene.
  const vdiv = point ? CASE_C_VOLTS_PER_DIV[point] : CASE_C_VOLTS_PER_DIV.rail;
  const instrument: SceneC['instrument'] =
    tool === 'scope_ac'
      ? {
          kind: 'scope',
          coupling: 'ac',
          label: point ? `${PROBE_LABEL_C} ${label}` : PROBE_LABEL_C,
          caption: r.ok ? 'AC COUPLED' : 'AC COUPLED, NO READING',
          display,
          flat: !(r.ok && r.tool === 'scope_ac') || r.flat,
          samples: r.ok && r.tool === 'scope_ac' ? r.samples : [],
          voltsPerDiv: vdiv,
          timePerDiv: CASE_C_TIME_PER_DIV_S,
          voltsPerDivText: `${fmtVolts(vdiv)}/div`,
          timePerDivText: `${fmtSeconds(CASE_C_TIME_PER_DIV_S)}/div`,
        }
      : {
          kind: 'spectrum',
          display,
          peaks: r.ok && r.tool === 'spectrum' ? r.peaks.map(toPeak) : [],
          under: r.ok && r.tool === 'spectrum' ? underFloor(variant, r.point, r.powered) : [],
          runWords: r.ok && r.tool === 'spectrum' && r.largest ? `${r.peaks.length} PEAKS, LARGEST ${fmtVolts(r.largest.rmsVolts)} AT ${fmtHertz(r.largest.hz)}` : '',
          floorVolts: CASE_C_NOISE_FLOOR_V,
          floorText: fmtVolts(CASE_C_NOISE_FLOOR_V),
          floorDb: ampToDb(CASE_C_NOISE_FLOOR_V),
          floorLine: noiseFloorLine(),
          axis: SPECTRUM_AXIS,
        };
  const replaced: SceneC['replaced'] = repaired && job && job.actionId === 'cc_act_cap' ? 'c1' : null;
  const scene: SceneC = {
    unit: {
      wallPower: { label: 'WALL POWER', closed: true },
      c1: { label: 'C1', value: fmtFarads(RESERVOIR_NOMINAL_F), polarized: true },
      load: { label: 'LOAD', value: fmtAmps(CASE_C_LOAD_A) },
      points: POINT_OPTIONS.map((o) => ({ id: o.id as CaseCPoint, label: o.label })),
      ref: 'REF',
    },
    sheet: sheetC({ powered, cracked: stop, probe: point, loadText: `LOAD ${fmtAmps(CASE_C_LOAD_A)}` }),
    powered,
    tool,
    probe: { point, label: PROBE_LABEL_C, clip: 'ref' },
    instrument,
    refused: !r.ok,
    crackedCover: stop,
    replaced,
  };

  // The summary (one to three sentences): what is connected, the power and the reading; what a working unit reads
  // there; then the cracked cover (JOB 3) or the part a repair fitted.
  const pw = `With POWER ${powered ? 'ON' : 'OFF'}`;
  const toolWords = tool === 'scope_ac' ? 'the scope on AC coupling' : 'the spectrum';
  let where: string;
  if (!job) where = `${pw}, no unit is on the bench.`;
  else if (!point) where = `${pw}, ${toolWords} has no test point.`;
  else if (!r.ok) where = `${pw} and the probe on ${label}, ${toolWords} shows no reading.`;
  else if (r.tool === 'scope_ac') where = r.flat ? `${pw} and the probe on ${label}, ${toolWords} shows a flat line, 0 volts peak to peak.` : `${pw} and the probe on ${label}, ${toolWords} reads ${spoken(fmtVolts(r.vpp))} peak to peak.`;
  else {
    // A long run's words already name its largest line (engine peaksWords).
    const most = r.largest && r.peaks.length <= 3 ? `${r.peaks.length === 1 ? '' : `, the largest at ${spoken(fmtHertz(r.largest.hz))}`} with ${spoken(fmtVolts(r.largest.rmsVolts))} RMS` : '';
    where = `${pw} and the probe on ${label}, ${toolWords} shows ${spoken(r.display)}${most}.`;
  }
  const extra = [
    should.words && job ? `With POWER ON, a working unit here ${spoken(should.words)}.` : '',
    stop ? 'The cover over the wall-power section is cracked, with bare metal showing.' : '',
    replaced ? 'A new C1 is fitted.' : '',
  ].filter(Boolean);
  const summary = [where, ...extra].join(' ');

  // KEY lines (data figure.key order): WALL POWER, the crack's red cross, RAIL, C1, LOAD, SIGNAL IN, OUTPUT, REF,
  // CH1 and CLIP, Scope trace, Spectrum, Noise floor, Light shading (the band words' span).
  const keyHere = CASE_C.figure.key.map((line) => {
    if (line.startsWith(CRACK_KEY)) return stop;
    if (line.startsWith('Scope trace')) return tool === 'scope_ac';
    if (line.startsWith('Spectrum') || line.startsWith('Noise floor') || line.startsWith('Light shading')) return tool === 'spectrum';
    return true;
  });

  return { bezel, summary, reading, keyHere, scene };
}

/* ── the case page's other inputs ────────────────────────────────────────── */

export const PART_ACTIONS_C: readonly string[] = CASE_PART_ACTIONS.case_c_noise ?? [];
export const STOP_C = STOP_CHOICE_ID;

/** No panel of this case is a walkthrough anchor (a final case has no guide); caseC.tsx names its panels `drawing` and
 *  `scope` or `spectrum`. */
export const ANCHORS_C: readonly string[] = [];
