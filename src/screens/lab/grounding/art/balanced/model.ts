/**
 * Lesson 6 balanced lines — THE TECHNICAL TRUTH (charter §2 layer 1). Pure,
 * zero React / React Native: the node tests import it directly.
 *
 * The traces are the Phase 3 engine's (engine/differentialSignal.ts), on a
 * REAL time base: a 200 Hz example signal s over a 10 ms window (two cycles,
 * sineTrace), and the engine's seeded noise n (noiseTrace — the same seed
 * gives the same trace every time). The receiver outputs V+ − V−:
 *   DIFFERENTIAL        V+ = 0.5s + (1 + m)n, V− = −0.5s + n → s + m·n
 *   IMPEDANCE-BALANCED  V+ = s + (1 + m)n,    V− = n         → s + m·n
 *   UNBALANCED          V+ = s + n, V− = 0 (the return)      → s + n
 * The RESIDUAL readout is measured from the engine's output trace: the
 * largest |out − s| as a share of the largest |n|.
 */
import { differentialSignal, noiseTrace, sineTrace, type SourceType } from '../../engine/differentialSignal.ts';

/** The time base: 10 ms across, ticks every 2 ms; the example signal is a
 *  200 Hz sine, so the window holds exactly two cycles. */
export const WINDOW_MS = 10;
export const TICK_MS = 2;
export const SIGNAL_HZ = 200;
export const SAMPLES = 240;
export const CYCLES = (SIGNAL_HZ * WINDOW_MS) / 1000;
/** The noise trace's seed (reproducible). */
export const NOISE_SEED = 7;
/** Trace full scale (±): the largest leg is s + 1.1·n = 2.1 at 100 % noise
 *  and 10 % mismatch, so ±2.2 never clips. */
export const FULL_SCALE = 2.2;

/** NOISE: 0–100 % in 5 % steps (21 positions; 100 exact). */
export const NOISE_STEPS: readonly number[] = Array.from({ length: 21 }, (_, i) => i * 5);
/** MISMATCH: 0–10 % in 1 % steps (11 positions; 5 exact). */
export const MISMATCH_STEPS: readonly number[] = Array.from({ length: 11 }, (_, i) => i);

/** The SOURCE key's options, in the data's order and words. */
export const SOURCE_OPTIONS: readonly { id: SourceType; label: string; short: string }[] = [
  { id: 'differential', label: 'DIFFERENTIAL', short: 'DIFF.' },
  { id: 'impedance_balanced', label: 'IMPEDANCE-BALANCED', short: 'IMP.-BAL.' },
  { id: 'unbalanced', label: 'UNBALANCED', short: 'UNBAL.' },
];

/** The page's start: nothing the walk asks for is already true (NOISE not
 *  100 %, MISMATCH not 5 %, SOURCE not IMPEDANCE-BALANCED, no job answered). */
export const START = { noise: 40, mismatch: 0, source: 'differential' as SourceType } as const;

export function stepAt(steps: readonly number[], v: number): number {
  const i = Math.round(Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0)) * (steps.length - 1));
  return steps[i];
}
export function laneOf(steps: readonly number[], value: number): number {
  let best = 0;
  for (let i = 1; i < steps.length; i++) if (Math.abs(steps[i] - value) < Math.abs(steps[best] - value)) best = i;
  return steps.length > 1 ? best / (steps.length - 1) : 0;
}

export type Traces = { s: number[]; n: number[]; vPlus: number[]; vMinus: number[]; out: number[]; residualPct: number | null };

/** The three traces for the controls (NOISE %, MISMATCH %, SOURCE), from
 *  the engine. null when the engine refuses the inputs. */
export function tracesFor(noisePct: number, mismatchPct: number, source: SourceType): Traces | null {
  const s = sineTrace(SAMPLES, CYCLES);
  const n = noiseTrace(SAMPLES, noisePct / 100, NOISE_SEED);
  const r = differentialSignal(s, n, mismatchPct / 100, source);
  if (!r.ok) return null;
  let nMax = 0;
  let res = 0;
  for (let i = 0; i < SAMPLES; i++) {
    nMax = Math.max(nMax, Math.abs(n[i]));
    res = Math.max(res, Math.abs(r.out[i] - s[i]));
  }
  return { s, n, vPlus: r.vPlus, vMinus: r.vMinus, out: r.out, residualPct: nMax > 0 ? Math.round((res / nMax) * 100) : null };
}

/* ── the CABLE PICKER ────────────────────────────────────────────────────── */

export type JobId = 'job_condenser' | 'job_guitar' | 'job_monitors' | 'job_passive' | 'job_headphone';
export type CableId = 'xlr_mic' | 'inst_di_xlr' | 'balanced_line' | 'speaker' | 'stereo_trs';

/** The five jobs (lesson06 states job_*), each with the cable that answers
 *  it. The cable names are short labels of the lesson's own answers. */
export const JOBS: readonly { id: JobId; key: string; answer: CableId }[] = [
  { id: 'job_condenser', key: 'JOB 1', answer: 'xlr_mic' },
  { id: 'job_guitar', key: 'JOB 2', answer: 'inst_di_xlr' },
  { id: 'job_monitors', key: 'JOB 3', answer: 'balanced_line' },
  { id: 'job_passive', key: 'JOB 4', answer: 'speaker' },
  { id: 'job_headphone', key: 'JOB 5', answer: 'stereo_trs' },
];
export const CABLES: readonly { id: CableId; label: string }[] = [
  { id: 'xlr_mic', label: 'BALANCED XLR MIC CABLE' },
  { id: 'inst_di_xlr', label: 'INSTRUMENT CABLE, THEN DI, THEN XLR' },
  { id: 'balanced_line', label: 'BALANCED TRS LINE CABLES' },
  { id: 'speaker', label: 'RATED SPEAKER CABLE' },
  { id: 'stereo_trs', label: 'STEREO TRS' },
];

/** The job a cable is the answer for (each cable answers exactly one). */
export const jobOfCable = (c: CableId): JobId => (JOBS.find((j) => j.answer === c) as { id: JobId }).id;

/** The drawing's KEY: exactly the lesson's figure.key, in its order (10). */
export type KeySymbol = 's' | 'n' | 'vplus' | 'vminus' | 'shield' | 'receiver' | 'output' | 'twisted' | 'xlr' | 'trs';
export const KEY_SYMBOLS: readonly KeySymbol[] = ['s', 'n', 'vplus', 'vminus', 'shield', 'receiver', 'output', 'twisted', 'xlr', 'trs'];

/** Is a key line's symbol in the picture for this source? An unbalanced
 *  line has one signal conductor in a shield: no twisted pair, no V− leg. */
export function keyHere(sym: KeySymbol, source: SourceType): boolean {
  if (source === 'unbalanced') return sym !== 'twisted' && sym !== 'vminus';
  return true;
}

/**
 * XLR mating face, as drawn: a MALE plug VIEWED FROM THE PIN SIDE (the face
 * that mates), the latch key slot at the top. Pin positions in a 0–1 frame
 * of the shell (x right, y down). The shell is NOT pin 1 (spec §18: pin 1 vs
 * shell distinguished): it is drawn and labeled separately.
 * VERIFY against a maker's datasheet before release (open item for the
 * checker / reviewer): one constant to change if it is mirrored.
 * Checked 2026-12-15 (owner answer A2): this face (male, key at the top:
 * pin 1 upper left, pin 2 upper right, pin 3 at the bottom) agrees with the
 * common published pin-out picture of the two mating faces (one picture is
 * on file), so nothing was changed. No dimensioned drawing from the standard
 * or a maker was read: the key's place and the exact pin spacing stay on the
 * electrical reviewer's list.
 */
export const XLR_VIEW = 'MALE · PIN SIDE';
export const XLR_PINS: readonly { pin: 1 | 2 | 3; x: number; y: number }[] = [
  { pin: 1, x: 0.3, y: 0.42 },
  { pin: 2, x: 0.7, y: 0.42 },
  { pin: 3, x: 0.5, y: 0.76 },
];

/* ── the bezel's words (read-only readouts; the page hands them to the rack) */

/** One bezel cell (the Rack Unit's BezelItem shape, readout fields only). */
export type Readout = { k: string; kNarrow?: string; v: string; sub?: string; tint?: string; vA11y?: string; flex?: number; caption?: string };

/** The bezel's words (read-only readouts). */
export function balancedReadouts(noise: number, mismatch: number, source: SourceType, t: Traces | null): Readout[] {
  const unbal = source === 'unbalanced';
  const res = t?.residualPct;
  const src = SOURCE_OPTIONS.find((o) => o.id === source);
  return [
    // An unbalanced line has ONE signal conductor: its noise is never said to be on "both legs" (pass-1 redo, G-CODE-006).
    unbal
      ? { k: 'NOISE', v: `${noise} %`, vA11y: `Noise ${noise} percent on the signal conductor`, caption: 'on the line' }
      : { k: 'NOISE', v: `${noise} %`, vA11y: `Noise ${noise} percent, the same on both conductors`, caption: 'on both legs' },
    unbal
      ? { k: 'MISMATCH', kNarrow: 'MISM.', v: 'NO 2ND LEG', vA11y: 'Mismatch: none, an unbalanced line has one signal conductor', tint: '#8f929b' }
      : { k: 'MISMATCH', kNarrow: 'MISM.', v: `${mismatch} %`, vA11y: `Mismatch ${mismatch} percent`, caption: 'extra on V+' },
    t == null
      ? { k: 'RESIDUAL', kNarrow: 'RESID.', v: 'NO VALUE', tint: '#ff8a1e' }
      : res == null
        ? { k: 'RESIDUAL', kNarrow: 'RESID.', v: 'NONE', sub: 'no noise', vA11y: 'Residual: none, there is no noise' }
        : { k: 'RESIDUAL', kNarrow: 'RESID.', v: `${res} %`, sub: 'of n', vA11y: `Residual: ${res} percent of the noise reaches the output`, tint: res > 0 ? '#ff8a3d' : undefined, caption: 'noise left' },
    { k: 'SOURCE', kNarrow: 'SRC', v: src?.short ?? '', vA11y: `Source: ${src?.label.toLowerCase() ?? ''}`, flex: 1.15 },
  ];
}

