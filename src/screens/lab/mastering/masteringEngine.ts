/**
 * Mastering Lab — the PURE ENGINE (owner build order 2026-10-01).
 *
 * Everything the lab measures, matches or draws comes from here, so the
 * rules are unit-tested without Metro (test/masteringLab*.test.ts):
 *
 *  • The programme is the house 8-track session (mixing/audio/mixAudio.ts,
 *    the Ear-Training precedent): a REAL offline render, never a fake. The
 *    "delivered mix" below is a plain static balance of it — the thing a
 *    mastering engineer receives.
 *  • A mastering chain in miniature: a tilt EQ (broad tonal shaping), a
 *    stereo-linked peak LIMITER with input drive and a ceiling, a width
 *    control. Every stage is real sample maths on the rendered stereo buffer.
 *  • Measurement: sample peak, a TRUE-PEAK estimate (4× oversampled), an
 *    integrated-loudness ESTIMATE (K-weighted, gated — the ITU-R BS.1770
 *    procedure in miniature, from mixing/engine/advanced.ts) and PLR.
 *  • MATCHED-LEVEL LISTENING: the rule that "louder" is never mistaken for
 *    "better". Every version in a comparison group is turned DOWN to the
 *    loudness of the quietest member — attenuation only, so a match can never
 *    clip — and the gain is the difference of the two LUFS estimates.
 *
 * HONESTY: estimates for teaching, through an uncalibrated phone output.
 * Never certified metering. The screens say so (badge + AccuracyNote).
 */
import { SR, applyBiquad, rbj, type Mono, type Stereo } from '../../../features/ear/earDsp.ts';
import { kWeight, loudnessLufsEstimate } from '../mixing/engine/advanced.ts';
import type { MixSettings } from '../mixing/audio/mixAudio.ts';

/* ── the delivered mix ───────────────────────────────────────────────────── */

/** The static balance the "client" delivered — a sensible mix, nothing
 *  pushed. Faders in dB, pans −100..100 (the mixing lab's own units). */
export const DELIVERED_MIX: MixSettings = {
  kick: { faderDb: 0, pan: 0 },
  snare: { faderDb: -2, pan: 4 },
  perc: { faderDb: -9, pan: 35 },
  bass: { faderDb: -1, pan: 0 },
  gtr: { faderDb: -6, pan: -40 },
  keys: { faderDb: -8, pan: 30 },
  lead: { faderDb: -3, pan: 0 },
  bgv: { faderDb: -10, pan: -25 },
};

/** The master bus trim of the delivered mix. At 0 dB the static balance
 *  above measures about −4 dBFS sample peak / −19 LUFS / PLR 15 (pinned by
 *  test/masteringLabEngine.test.ts) — a mix with headroom, the thing a
 *  mastering engineer is handed. */
export const DELIVERED_TRIM_DB = 0;

/* ── chain stages ────────────────────────────────────────────────────────── */

const db2lin = (db: number) => Math.pow(10, db / 20);
export const linToDb = (lin: number) => 20 * Math.log10(Math.max(lin, 1e-9));

export function applyGain(s: Stereo, db: number): Stereo {
  const g = db2lin(db);
  const n = s.l.length;
  const l = new Float32Array(n);
  const r = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    l[i] = s.l[i] * g;
    r[i] = s.r[i] * g;
  }
  return { l, r };
}

/**
 * A TILT EQ: the broad tonal move a mastering engineer reaches for first.
 * +tilt brightens (low shelf down, high shelf up by the same amount);
 * −tilt warms. Two RBJ shelves per channel, hinge at ~700 Hz.
 */
export function tiltEq(s: Stereo, tiltDb: number): Stereo {
  if (!tiltDb) return s;
  const lo = rbj(200, 0.7, -tiltDb / 2, 'lowshelf');
  const hi = rbj(2500, 0.7, tiltDb / 2, 'highshelf');
  const run = (x: Mono) => applyBiquad(applyBiquad(x, lo), hi);
  return { l: run(s.l), r: run(s.r) };
}

/** M/S width on the summed bus (0 = mono, 1 = as mixed, >1 wider). */
export function stereoWidth(s: Stereo, w: number): Stereo {
  if (w === 1) return s;
  const n = s.l.length;
  const l = new Float32Array(n);
  const r = new Float32Array(n);
  const k = Math.max(0, w);
  for (let i = 0; i < n; i++) {
    const m = (s.l[i] + s.r[i]) / 2;
    const sd = ((s.l[i] - s.r[i]) / 2) * k;
    l[i] = m + sd;
    r[i] = m - sd;
  }
  return { l, r };
}

export type LimiterResult = {
  out: Stereo;
  /** Gain reduction (dB, ≥ 0) at the columns of the display, max-held. */
  grDb: number[];
  /** Deepest gain reduction seen (dB, ≥ 0). */
  maxGrDb: number;
};

/**
 * A stereo-linked PEAK LIMITER: drive the input, hold the output under the
 * ceiling. Instant attack (the gain computer sees the sample it acts on), a
 * programme-dependent release, and the same gain on both channels so the
 * image never shifts. No look-ahead — a true-peak meter still catches what
 * a sample-peak ceiling lets through between samples, which is exactly the
 * lesson Module 6 draws.
 */
/** The limiter's release (ms) — the RELEASE knob the drawn faceplate shows
 *  (art fix 2026-10-16: the faceplate prints the lab's real settings). */
export const LIMITER_RELEASE_MS = 80;

export function peakLimiter(s: Stereo, driveDb: number, ceilingDb: number, releaseMs = LIMITER_RELEASE_MS, columns = 160): LimiterResult {
  const n = s.l.length;
  const g0 = db2lin(driveDb);
  const ceil = db2lin(ceilingDb);
  const rel = Math.exp(-1 / ((releaseMs / 1000) * SR));
  const l = new Float32Array(n);
  const r = new Float32Array(n);
  const grDb = new Array<number>(columns).fill(0);
  let env = 0;
  let maxGr = 0;
  for (let i = 0; i < n; i++) {
    const a = s.l[i] * g0;
    const b = s.r[i] * g0;
    const pk = Math.max(Math.abs(a), Math.abs(b));
    env = pk > env ? pk : env * rel;
    const g = env > ceil ? ceil / env : 1;
    l[i] = a * g;
    r[i] = b * g;
    if (g < 1) {
      const gr = -linToDb(g);
      if (gr > maxGr) maxGr = gr;
      const c = Math.min(columns - 1, Math.floor((i / n) * columns));
      if (gr > grDb[c]) grDb[c] = gr;
    }
  }
  return { out: { l, r }, grDb, maxGrDb: maxGr };
}

/* ── one version through the chain ───────────────────────────────────────── */

export type MasterProcess = {
  /** Broad tonal lean, dB (+ brighter, − warmer). */
  tiltDb?: number;
  /** M/S width multiplier (1 = as mixed). */
  width?: number;
  /** Drive into the limiter, dB. */
  driveDb?: number;
  /** Limiter ceiling, dBFS (sample peak). Omit = no limiter. */
  ceilingDb?: number;
  /** Plain output trim, dB (after everything). */
  trimDb?: number;
};

/** PEAK SAFETY (safety review 2026-10-01, finding 12): any drive or trim
 *  ABOVE unity without an explicit ceiling runs through the lab's own
 *  limiter at this ceiling — a soft, programme-dependent clamp, never a hard
 *  clip. A version that only attenuates, or that already has a ceiling,
 *  passes untouched. */
export const SAFETY_CEILING_DB = -0.3;

/** True when a process would raise level with nothing holding the peaks. */
export function needsSafetyCeiling(p: MasterProcess): boolean {
  return p.ceilingDb == null && ((p.driveDb ?? 0) > 0 || (p.trimDb ?? 0) > 0);
}

/** One version of the master through the chain: tilt → width → drive →
 *  limiter → trim → (safety ceiling). Pure. */
export function renderVersion(base: Stereo, p: MasterProcess): { out: Stereo; grDb: number[]; maxGrDb: number } {
  let s = base;
  if (p.tiltDb) s = tiltEq(s, p.tiltDb);
  if (p.width != null && p.width !== 1) s = stereoWidth(s, p.width);
  let grDb: number[] = [];
  let maxGrDb = 0;
  if (p.ceilingDb != null) {
    const lim = peakLimiter(s, p.driveDb ?? 0, p.ceilingDb);
    s = lim.out;
    grDb = lim.grDb;
    maxGrDb = lim.maxGrDb;
  } else if (p.driveDb) {
    s = applyGain(s, p.driveDb);
  }
  if (p.trimDb) s = applyGain(s, p.trimDb);
  if (needsSafetyCeiling(p)) {
    const lim = peakLimiter(s, 0, SAFETY_CEILING_DB);
    s = lim.out;
    grDb = lim.grDb;
    maxGrDb = lim.maxGrDb;
  }
  return { out: s, grDb, maxGrDb };
}

/** THE AUTO-REPLAY RULE (safety review 2026-10-01, finding 1b): after a
 *  fader or MATCH change, the version that was sounding replays by itself
 *  ONLY while matched-level listening is on. Unmatched, LOUDER is 7–11 LU
 *  louder than the mix, so a fader nudge must never restart it unannounced:
 *  the transport stops and waits for a press. Pure. */
export function autoReplayAllowed(matched: boolean, again: string | null): string | null {
  return matched ? again : null;
}

/* ── measurement ─────────────────────────────────────────────────────────── */

export type Measure = {
  /** Sample peak, dBFS. */
  peakDb: number;
  /** True-peak ESTIMATE, dBTP (4× oversampled). */
  truePeakDb: number;
  /** Integrated loudness ESTIMATE, LUFS (K-weighted, gated). */
  lufs: number;
  /** Peak-to-loudness ratio, dB (true peak − integrated loudness) — a plain
   *  "how much headroom over the average" number the lab uses for dynamics. */
  plr: number;
  rmsDb: number;
};

export function samplePeakDb(s: Stereo): number {
  let p = 0;
  for (let i = 0; i < s.l.length; i++) {
    const a = Math.abs(s.l[i]);
    const b = Math.abs(s.r[i]);
    if (a > p) p = a;
    if (b > p) p = b;
  }
  return linToDb(p);
}

export function rmsDbOf(s: Stereo): number {
  let sum = 0;
  const n = s.l.length;
  for (let i = 0; i < n; i++) sum += s.l[i] * s.l[i] + s.r[i] * s.r[i];
  return 10 * Math.log10(Math.max(sum / (2 * Math.max(1, n)), 1e-18));
}

/**
 * The TRUE-PEAK estimate of mixing/engine/advanced.ts (truePeakDbEstimate:
 * 4× oversampling, 8-tap Hann-windowed sinc), with the sinc and window
 * factors computed ONCE instead of per sample (perf hunt 2026-10-03). The
 * original evaluates Math.sin + Math.cos 24 times per sample — 21 M trig calls
 * for one 10 s stereo version, 515 ms in Node — and every LISTEN ▶ measured
 * two to four versions before a sound could start. Same factors, same order
 * of multiplication (x·sinc·win), same additions: the result is bit-identical
 * (pinned in test/perfLabsB_20261003.test.ts); ~25× faster.
 */
const TP_OS = 4;
const TP_TAPS = 8;
const TP_SINC: number[][] = [];
const TP_WIN: number[][] = [];
for (let p = 1; p < TP_OS; p++) {
  const frac = p / TP_OS;
  const sincRow: number[] = [];
  const winRow: number[] = [];
  for (let t = -TP_TAPS / 2 + 1; t <= TP_TAPS / 2; t++) {
    const d = frac - t;
    sincRow.push(d === 0 ? 1 : Math.sin(Math.PI * d) / (Math.PI * d));
    winRow.push(0.5 + 0.5 * Math.cos((Math.PI * d) / (TP_TAPS / 2)));
  }
  TP_SINC.push(sincRow);
  TP_WIN.push(winRow);
}
export function truePeakDbFast(s: Stereo): number {
  const T0 = -TP_TAPS / 2 + 1;
  let peak = 0;
  const consider = (x: Mono) => {
    const n = x.length;
    for (let i = 0; i < n; i++) {
      const a = Math.abs(x[i]);
      if (a > peak) peak = a;
    }
    for (let i = 0; i < n - 1; i++) {
      const edge = i + T0 < 0 || i + TP_TAPS / 2 >= n;
      for (let p = 0; p < TP_OS - 1; p++) {
        const sinc = TP_SINC[p];
        const win = TP_WIN[p];
        let v = 0;
        for (let k = 0; k < TP_TAPS; k++) {
          const idx = i + T0 + k;
          if (edge && (idx < 0 || idx >= n)) continue;
          v += x[idx] * sinc[k] * win[k];
        }
        const a = Math.abs(v);
        if (a > peak) peak = a;
      }
    }
  };
  consider(s.l);
  consider(s.r);
  return 20 * Math.log10(Math.max(peak, 1e-9));
}

export function measure(s: Stereo): Measure {
  const peakDb = samplePeakDb(s);
  const truePeakDb = truePeakDbFast(s);
  const lufs = loudnessLufsEstimate(s);
  return { peakDb, truePeakDb, lufs, plr: truePeakDb - lufs, rmsDb: rmsDbOf(s) };
}

/* ── the loudness meter's picture (art fix 2026-10-16) ───────────────────── */

/** BS.1770 short-term loudness window, seconds. */
export const SHORT_TERM_SEC = 3;

export type LoudnessHistory = {
  seconds: number;
  /** SHORT-TERM loudness (LUFS, K-weighted, 3 s window, ungated — the
   *  BS.1770 short-term definition) at each column's END time; null until
   *  the first full 3 s window exists. */
  st: (number | null)[];
  /** The highest short-term value (LUFS). */
  stMax: number;
  /** Integrated loudness (the lab's gated estimate, LUFS). */
  integrated: number;
  /** True-peak estimate (dBTP) and sample peak (dBFS). */
  truePeakDb: number;
  peakDb: number;
};

/** What a loudness meter shows for a whole programme: the short-term trace,
 *  its maximum, the integrated value and the true peak — every number from
 *  the same K-weighting and true-peak code the lab's bezels use. Pure. */
export function loudnessHistory(s: Stereo, columns = 60): LoudnessHistory {
  const l = kWeight(s.l);
  const r = kWeight(s.r);
  const n = l.length;
  const cum = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) cum[i + 1] = cum[i] + l[i] * l[i] + r[i] * r[i];
  const win = Math.round(SHORT_TERM_SEC * SR);
  const st: (number | null)[] = [];
  let stMax = -Infinity;
  for (let c = 0; c < columns; c++) {
    const end = Math.round(((c + 1) / columns) * n);
    if (end < win) {
      st.push(null);
      continue;
    }
    const ms = (cum[end] - cum[end - win]) / win;
    const v = -0.691 + 10 * Math.log10(Math.max(ms, 1e-12));
    st.push(v);
    if (v > stMax) stMax = v;
  }
  return { seconds: n / SR, st, stMax, integrated: loudnessLufsEstimate(s), truePeakDb: truePeakDbFast(s), peakDb: samplePeakDb(s) };
}

/** A plain gain moves every loudness and peak number by exactly that many
 *  dB (the meter maths is linear in level), so a LEVEL fader re-reads a
 *  measured history without measuring again. Pure. */
export function shiftHistory(h: LoudnessHistory, gainDb: number): LoudnessHistory {
  if (!gainDb) return h;
  return {
    ...h,
    st: h.st.map((v) => (v == null ? null : v + gainDb)),
    stMax: h.stMax + gainDb,
    integrated: h.integrated + gainDb,
    truePeakDb: h.truePeakDb + gainDb,
    peakDb: h.peakDb + gainDb,
  };
}

/** The release-delivery true-peak line the meters draw (dBTP): anything over
 *  it reads in peak red. A common delivery ceiling, not a rule for every
 *  destination (Module 7 says check the current spec). */
export const TP_WARN_DBTP = -1;

/* ── drawing helpers, node-tested (art fix 2026-10-16) ───────────────────── */

/**
 * A label's baseline that keeps it CLEAR of a curve ("labels never on
 * lines"): the label spans [xa, xb]; above → its descenders sit `pad` over
 * the curve's highest point in that span; below → its cap height sits `pad`
 * under the lowest point. y is drawing units, downwards.
 */
export function labelBaselineClearOf(curveY: (x: number) => number, xa: number, xb: number, side: 'above' | 'below', fontUnits: number, pad = 2): number {
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i <= 16; i++) {
    const y = curveY(xa + ((xb - xa) * i) / 16);
    if (y < lo) lo = y;
    if (y > hi) hi = y;
  }
  return side === 'above' ? lo - pad - fontUnits * 0.22 : hi + pad + fontUnits * 0.74;
}

export type LabelBox = { x0: number; y0: number; x1: number; y1: number };

const boxesMeet = (a: LabelBox, b: LabelBox) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

/**
 * Place a curve's label so it touches NO line: tried at each left edge in
 * `xs`, above then below its own curve, it is kept only if its box stays
 * inside `bounds`, misses every `avoid` box and no curve in `others` passes
 * through it. Returns the baseline-left point, or null (then draw no label
 * rather than one on a line). Pure, node-tested.
 */
export function placeClearLabel(own: (x: number) => number, others: readonly ((x: number) => number)[], xs: readonly number[], w: number, fontUnits: number, bounds: LabelBox, avoid: readonly LabelBox[]): { x: number; y: number } | null {
  for (const xa of xs) {
    for (const side of ['above', 'below'] as const) {
      const y = labelBaselineClearOf(own, xa, xa + w, side, fontUnits);
      const box = { x0: xa, y0: y - fontUnits * 0.74 - 1, x1: xa + w, y1: y + fontUnits * 0.22 + 1 };
      if (box.x0 < bounds.x0 || box.x1 > bounds.x1 || box.y0 < bounds.y0 || box.y1 > bounds.y1) continue;
      if (avoid.some((a) => boxesMeet(a, box))) continue;
      let hit = false;
      for (const c of others) {
        for (let i = 0; i <= 16 && !hit; i++) {
          const cy = c(xa + (w * i) / 16);
          if (cy > box.y0 && cy < box.y1) hit = true;
        }
        if (hit) break;
      }
      if (!hit) return { x: xa, y };
    }
  }
  return null;
}

/** Each monitoring-path device's drawn width (design units) at its own true
 *  aspect — a 16 : 9 display on a stand, a half-rack 1U converter, a desktop
 *  controller, a 2U power amplifier, a 1 : 1.6 two-way monitor. */
export const GEAR_DRAW_W: Record<PathDevice, number> = { daw: 64, dac: 60, monitorCtl: 50, amp: 74, passive: 32, active: 32 };

/** Left edges of a chain of devices laid out across [x0, x1] with equal
 *  gaps (≥ 10, ≤ 26), centred. Pure, node-tested: never wider than the span. */
export function chainXs(kinds: readonly PathDevice[], x0: number, x1: number): { xs: number[]; gap: number } {
  const total = kinds.reduce((a, k) => a + GEAR_DRAW_W[k], 0);
  const n = kinds.length;
  const gap = n > 1 ? Math.max(10, Math.min(26, (x1 - x0 - total) / (n - 1))) : 0;
  const used = total + gap * Math.max(0, n - 1);
  let x = x0 + Math.max(0, (x1 - x0 - used) / 2);
  const xs: number[] = [];
  for (const k of kinds) {
    xs.push(x);
    x += GEAR_DRAW_W[k] + gap;
  }
  return { xs, gap };
}

/* ── matched-level listening ─────────────────────────────────────────────── */

/**
 * THE MATCHED-LEVEL RULE. Given the loudness of every version in a comparison
 * group, return the gain (dB, ≤ 0) each must play at so they all sit at the
 * loudness of the QUIETEST one. Attenuation only: a boost could clip the
 * louder version's peaks and the learner would be judging distortion, not the
 * decision. The gain is simply quietest − this, in LU (= dB).
 */
export function matchedGains(lufsById: Record<string, number>): Record<string, number> {
  const vals = Object.values(lufsById).filter((v) => Number.isFinite(v));
  if (vals.length === 0) return Object.fromEntries(Object.keys(lufsById).map((k) => [k, 0]));
  const quietest = Math.min(...vals);
  const out: Record<string, number> = {};
  for (const [id, v] of Object.entries(lufsById)) out[id] = Number.isFinite(v) ? Math.min(0, quietest - v) : 0;
  return out;
}

/* ── the display picture ─────────────────────────────────────────────────── */

export type Overview = {
  /** Per column: the most positive and most negative sample (−1..1), on the
   *  REAL time base (column c spans seconds c/columns × duration). */
  hi: number[];
  lo: number[];
  /** Per column: |peak| as a 0..1 level fraction for the colour ramp. */
  level: number[];
  seconds: number;
};

/** Min/max overview of the mono fold (L+R)/2 — the waveform the stage draws. */
export function overview(s: Stereo, columns = 160): Overview {
  const n = s.l.length;
  const hi = new Array<number>(columns).fill(0);
  const lo = new Array<number>(columns).fill(0);
  const level = new Array<number>(columns).fill(0);
  for (let c = 0; c < columns; c++) {
    const a = Math.floor((c / columns) * n);
    const b = Math.max(a + 1, Math.floor(((c + 1) / columns) * n));
    let mx = -Infinity;
    let mn = Infinity;
    for (let i = a; i < b; i++) {
      const v = (s.l[i] + s.r[i]) / 2;
      if (v > mx) mx = v;
      if (v < mn) mn = v;
    }
    hi[c] = Math.max(-1, Math.min(1, mx));
    lo[c] = Math.max(-1, Math.min(1, mn));
    level[c] = Math.min(1, Math.max(Math.abs(mx), Math.abs(mn)));
  }
  return { hi, lo, level, seconds: n / SR };
}

/* ── monitoring level (Module 3) ─────────────────────────────────────────── */

/**
 * How much the ear's sensitivity to the bass and the treble changes with
 * monitoring level, relative to a reference listening level — the reason a
 * mastering room keeps ONE sensible level for comparisons. A simplified
 * equal-loudness picture (ISO 226-style contours flatten as level rises):
 * at low levels the bass reads weaker than it is, so a tonal judgement made
 * quietly is biased bright-and-thin; at high levels the opposite. Pure
 * illustration maths, labelled MODEL on screen.
 *
 * Returns the apparent shift (dB) of the 50 Hz region and the 10 kHz region
 * relative to 1 kHz, for a monitoring level in dB SPL (C-weighted, slow).
 */
export function perceivedBalanceShift(levelDbSpl: number, referenceDbSpl = 83): { bassDb: number; trebleDb: number } {
  const d = (levelDbSpl - referenceDbSpl) / 10; // decades of 10 dB
  // A soft-saturating curve of the level difference: the ISO 226 contours
  // bunch together at 50 Hz, so the apparent bass shift is steep near the
  // reference (about −5.3 dB at 65, −6.4 at 55) and flattens above it
  // (about +2.5 at 90). The treble shift is a smaller version of the same.
  const bassDb = Math.max(-12, Math.min(6, 7 * Math.tanh(d * 0.55)));
  const trebleDb = Math.max(-4, Math.min(2, 1.5 * Math.tanh(d * 0.55)));
  return { bassDb: Number(bassDb.toFixed(2)), trebleDb: Number(trebleDb.toFixed(2)) };
}

/** The NIOSH recommended exposure limit: 85 dBA over 8 hours, halving for
 *  every 3 dB above (88 → 4 h, 91 → 2 h, 94 → 1 h, 97 → 30 min, 100 →
 *  15 min). Below 85 the daily limit is "8 h+" — a full working day. */
/** The drawn balance curve (dB vs 1 kHz) at frequency f for a shift of
 *  `bassDb` (full below 50 Hz, gone by 700 Hz) and `trebleDb` (from 2.5 kHz,
 *  full by 12 kHz) — the shape the monitoring-level stage draws. Pure. */
export function balanceCurveDb(f: number, bassDb: number, trebleDb: number): number {
  const lf = Math.max(0, Math.min(1, (Math.log10(700) - Math.log10(f)) / (Math.log10(700) - Math.log10(50))));
  const hf = Math.max(0, Math.min(1, (Math.log10(f) - Math.log10(2500)) / (Math.log10(12000) - Math.log10(2500))));
  return bassDb * lf * lf + trebleDb * hf;
}

export const NIOSH_LIMIT_DBA = 85;
export function dailyLimitHours(levelDbSpl: number): number {
  return 8 * Math.pow(2, (NIOSH_LIMIT_DBA - levelDbSpl) / 3);
}
/** The DAILY LIMIT readout: "8 h+" below the action level; hours, then
 *  minutes, above it. */
export function dailyLimitLabel(levelDbSpl: number): string {
  if (levelDbSpl < NIOSH_LIMIT_DBA) return '8 h+';
  const h = dailyLimitHours(levelDbSpl);
  if (h >= 1) return `${Math.abs(h - Math.round(h)) < 0.05 ? h.toFixed(0) : h.toFixed(1)} h`;
  return `${Math.max(1, Math.round(h * 60))} min`;
}

/** Hearing-safety reading for a monitoring level: the lab never encourages
 *  loud monitoring. Boundaries follow the NIOSH recommended exposure limit
 *  (85 dBA over 8 h, 3 dB exchange rate): 'sensible' stays UNDER the limit
 *  (≤ 83), 'hot' brackets it (84–88, where the daily clock is already
 *  running), 'unsafe' is 89 and up (2 h or less a day). A C-weighted music
 *  reading is a few dB higher than the A-weighted one the limit is quoted
 *  in, so this scale errs on the safe side. */
export function monitoringAdvice(levelDbSpl: number): { tone: 'low' | 'sensible' | 'hot' | 'unsafe'; note: string } {
  if (levelDbSpl < 70) return { tone: 'low', note: 'Quiet: a useful check for what survives at low level — but make tonal decisions at your reference level, because music sounds thin when you play it quietly.' };
  if (levelDbSpl <= 83) return { tone: 'sensible', note: 'A sensible, repeatable working level, under the NIOSH recommended exposure limit: comparisons mean something, and a full working day stays within the limit.' };
  if (levelDbSpl <= 88) return { tone: 'hot', note: 'Hot: the NIOSH recommended exposure limit is 85 dBA for 8 hours, halving the time for every 3 dB above; the US legal limit (OSHA) is 90 dBA for 8 hours, halving the time for every 5 dB above that. Everything sounds bigger here and fatigue sets in within the hour. Turn it down for decisions.' };
  return { tone: 'unsafe', note: 'Unsafe for working: the NIOSH limit at this level is about three hours a day or less, and the risk of hearing damage rises quickly. Nothing in mastering needs this level.' };
}

/* ── monitoring path (Module 3) ──────────────────────────────────────────── */

export type PathDevice = 'daw' | 'dac' | 'monitorCtl' | 'amp' | 'passive' | 'active';

export const PATH_DEVICE_NAMES: Record<PathDevice, string> = {
  daw: 'DAW / playback',
  dac: 'D/A converter',
  monitorCtl: 'Monitor controller',
  amp: 'Power amplifier',
  passive: 'Passive monitors',
  active: 'Active (powered) monitors',
};

/**
 * Checks a monitoring chain the learner assembled. The lesson is the ORDER
 * (software → conversion → level control → amplification → loudspeaker) and
 * that real systems vary: a powered monitor contains its own amplifier, so
 * an external power amp before it is a mistake, and a passive monitor needs
 * one. A controller with a built-in DAC is a legitimate variant, so the DAC
 * may be absent when the controller is present (noted, not failed).
 */
export type PathGrade = 'empty' | 'fail' | 'minimal' | 'complete';

export function checkMonitorPath(chain: readonly PathDevice[]): { ok: boolean; grade: PathGrade; jobs: number; reason: string; notes: string[] } {
  const notes: string[] = [];
  const idx = (d: PathDevice) => chain.indexOf(d);
  const has = (d: PathDevice) => idx(d) >= 0;
  if (chain.length === 0) return { ok: false, grade: 'empty', jobs: 0, reason: 'Nothing connected yet.', notes: ['Nothing connected yet. Start where the audio starts: the playback software.'] };
  if (chain[0] !== 'daw') notes.push('The chain starts at the DAW or playback software — that is where the file is read.');
  if (!has('passive') && !has('active')) notes.push('No loudspeakers yet: nothing turns the signal back into sound.');
  if (has('passive') && has('active')) notes.push('Pick one loudspeaker type for this path.');
  if (has('passive') && !has('amp')) notes.push('Passive monitors need a power amplifier before them.');
  if (has('active') && has('amp')) notes.push('Active monitors already contain their amplifiers — an external power amp in front of them is wrong (and risks damage).');
  if (has('dac') && idx('dac') < idx('daw')) notes.push('Conversion comes after playback, not before.');
  if (has('monitorCtl') && has('dac') && idx('monitorCtl') < idx('dac')) notes.push('When a separate converter is in the chain, the controller is the analog kind: it sits after the converter and sets the analog level to the speakers, so the converter goes first. (A controller with a converter built in takes USB straight from the DAW and needs no separate converter. A digital controller that feeds a converter after it is a different design from the one in this lab.)');
  if (has('amp') && has('monitorCtl') && idx('amp') < idx('monitorCtl')) notes.push('Level control belongs before the power amplifier.');
  // MA-01 (wiring 2026-10-20): a power amplifier amplifies an ANALOG signal,
  // so the D/A converter must come before it (and before analog active
  // monitors, which the speakers-last rule already covers).
  if (has('amp') && has('dac') && idx('amp') < idx('dac')) notes.push('The D/A converter comes before the power amplifier: an amplifier needs the analog signal the converter makes.');
  const spk = has('passive') ? idx('passive') : idx('active');
  if (spk >= 0 && spk !== chain.length - 1) notes.push('The loudspeakers are the end of the chain.');
  if (has('amp') && has('passive') && idx('amp') > idx('passive')) notes.push('The amplifier drives the speakers, so it comes before them.');
  if (!has('monitorCtl')) notes.push('No monitor controller: level is being set somewhere else (a DAW fader or an interface knob). It works, but a repeatable, calibrated listening level is harder to keep.');
  if (!has('dac') && has('monitorCtl')) notes.push('No separate converter: fine if the controller or interface converts internally — many do.');
  if (!has('dac') && !has('monitorCtl')) notes.push('No converter and no controller: the interface is doing both jobs and the level is a software fader. Minimal, not complete.');
  const soft = (n: string) => n.startsWith('No monitor controller') || n.startsWith('No separate converter') || n.startsWith('No converter and no controller');
  const works = notes.every(soft) && (has('passive') || has('active')) && chain[0] === 'daw';
  // The five JOBS: playback, conversion, level, amplification, air. An
  // active monitor covers amplification; a controller counts as the level
  // job (and may convert inside itself).
  const jobs = (has('daw') ? 1 : 0) + (has('dac') || has('monitorCtl') ? 1 : 0) + (has('monitorCtl') ? 1 : 0) + (has('amp') || has('active') ? 1 : 0) + (has('passive') || has('active') ? 1 : 0);
  // COMPLETE needs the level job covered by a controller and ≥ 4 jobs; a
  // chain that works without one is MINIMAL (level set in software).
  const grade: PathGrade = !works ? 'fail' : jobs >= 4 && has('monitorCtl') ? 'complete' : 'minimal';
  const reason = grade === 'complete'
    ? (has('dac') ? 'Every job in order — real systems vary in how boxes share them.' : 'Every job covered — the controller has a converter built in.')
    : grade === 'minimal'
      ? 'Works, but no controller: level set in software, nothing calibrated.'
      : (notes.find((n) => !soft(n)) ?? notes[0] ?? '');
  return { ok: works, grade, jobs, reason, notes };
}

/* ── sequencing (Module 8) ───────────────────────────────────────────────── */

export type SeqTrack = { id: string; title: string; seconds: number; lufs: number; fadeOutSec: number };

export type SeqBlock = { id: string; startSec: number; endSec: number; title: string; lufs: number; fadeOutSec: number };

/** A crossfade in this lab overlaps neighbours by this much (the gap reads
 *  "XF" and is drawn as 0 — the next track starts inside the fade-out). */
export const XF_OVERLAP_SEC = 2;

/** Lay an ordered set of tracks on a timeline with `gapSec` between them, or
 *  — with `crossfade` — overlapping by XF_OVERLAP_SEC (gap 0). */
export function layoutSequence(order: readonly SeqTrack[], gapSec: number, crossfade = false): { blocks: SeqBlock[]; totalSec: number } {
  let t = 0;
  const blocks: SeqBlock[] = [];
  const step = crossfade ? -XF_OVERLAP_SEC : Math.max(0, gapSec);
  for (let i = 0; i < order.length; i++) {
    const tr = order[i];
    blocks.push({ id: tr.id, title: tr.title, startSec: t, endSec: t + tr.seconds, lufs: tr.lufs, fadeOutSec: tr.fadeOutSec });
    t += tr.seconds + (i < order.length - 1 ? step : 0);
  }
  return { blocks, totalSec: t };
}

/** Largest loudness step between consecutive tracks (LU) — the consistency
 *  number a sequencing pass is trying to keep small, or deliberate. */
export function maxLoudnessStep(order: readonly SeqTrack[]): number {
  let m = 0;
  for (let i = 1; i < order.length; i++) m = Math.max(m, Math.abs(order[i].lufs - order[i - 1].lufs));
  return m;
}

/** Red Book audio CD facts (IEC 60908): 16-bit, 44.1 kHz, 2 channels. */
export const CD_RED_BOOK = { bitDepth: 16, sampleRateHz: 44100, channels: 2 } as const;

/** Playing time of a Red Book CD, minutes — the 74-minute figure most
 *  references quote (80-minute discs exist, outside the original tolerance). */
export const CD_PLAY_MINUTES = 74;

/** Bytes of a WAV at a given format — what a delivery brief can predict. */
export function wavBytes(seconds: number, sampleRateHz: number, bitDepth: number, channels: number): number {
  return Math.round(seconds * sampleRateHz * (bitDepth / 8) * channels);
}

/* ───────────────────────── the 9 pt floor on a short phone ─────────────── */

/** The rack's glass heights (rack/rackTypes STAGE_HEIGHTS) and its short-
 *  viewport rule, mirrored here so the legibility maths is node-testable:
 *  under 700 pt tall an L glass becomes M and an M glass becomes S. */
export const GLASS_HEIGHTS = { S: 160, M: 200, L: 250 } as const;
export function glassHeightFor(size: 'S' | 'M' | 'L', winH: number): number {
  const eff = winH < 700 ? (size === 'L' ? 'M' : 'S') : size;
  return GLASS_HEIGHTS[eff];
}

/** The width a 360-unit drawing of `aspect` (w ÷ h) is drawn at inside a
 *  glass of (winW × glassH): the rack's frame (10 + 1 each side), the
 *  StageFit pad (6), then the widest box of the drawing's shape that fits. */
export function drawnWidth(aspect: number, winW: number, glassH: number, pad = 6): number {
  const w = winW - 22;
  const h = glassH - 2;
  return Math.max(40, Math.min(Math.max(40, w - pad * 2), Math.max(40, h - pad * 2) * aspect));
}

/**
 * A height-limited drawing on a SHORT phone (iPhone SE: 375 × 667 — the
 * glass drops a size) can be fitted under 1 : 1, and a design-unit label of
 * `minUnits` then renders under the 9 pt floor (owner 2026-09-25: "9 pt
 * minimum"). The boost is the factor the drawing's fonts (and their wrap
 * widths) must grow by so the smallest label is exactly 9 pt — 1 wherever the
 * drawing is at or above 1 : 1 (a tall phone, FULL SCREEN), so nothing
 * changes there.
 */
export function fitFontBoost(width: number, designW: number, minUnits: number, floorPt = 9): number {
  const k = width / designW;
  if (!(k > 0) || k >= 1) return 1;
  return Math.max(1, floorPt / (minUnits * k));
}

/* ── DRIVE preview while the fader moves (slider audit held item #20, owner 2026-10-14) ─
   The real render of a new DRIVE only lands after the fader settles; until
   then the glass showed the OLD drive's waveform beside the new number. This
   estimates the new picture from the UNDRIVEN render (QUIETER: the same
   limiter at the same ceiling, 0 dB drive), column by column: undo that
   column's own gain reduction to recover the input peak, add the drive, and
   hold it at the ceiling the way a brickwall would. No release, no inter-
   column smearing — a static ESTIMATE, labelled so on the glass, and replaced
   by the real render the moment it lands. Pure, node-tested. */
export function drivePreview(
  quiet: Overview,
  quietGrDb: readonly number[] | undefined,
  driveDb: number,
  ceilingDb: number,
): { ov: Overview; grDb: number[]; maxGrDb: number } {
  const cols = quiet.hi.length;
  const g = Math.pow(10, driveDb / 20);
  const ceil = Math.pow(10, ceilingDb / 20);
  const grN = quietGrDb?.length ?? 0;
  const hi = new Array<number>(cols);
  const lo = new Array<number>(cols);
  const level = new Array<number>(cols);
  const grDb = new Array<number>(cols);
  let maxGrDb = 0;
  for (let c = 0; c < cols; c++) {
    const qGr = grN ? Math.max(0, quietGrDb![Math.min(grN - 1, Math.floor((c / cols) * grN))] ?? 0) : 0;
    const pk = Math.max(Math.abs(quiet.hi[c]), Math.abs(quiet.lo[c]));
    // The limiter's detector peak into the column at 0 dB drive: known from
    // its own gain reduction where it worked (ceiling × GR); elsewhere the
    // drawn mono-fold peak (a lower bound — it never worked there).
    const inPk = qGr > 0 ? ceil * Math.pow(10, qGr / 20) : pk;
    const gainAt = Math.min(1, ceil / Math.max(1e-9, inPk * g)); // limiter gain at this drive
    // Undo the 0 dB-drive gain, add the drive, apply the new limiter gain.
    // Bounded by construction: a working column lands at its drawn 0 dB peak
    // scaled to the ceiling, an idle one at pk × drive ≤ the ceiling.
    const f = g * gainAt * Math.pow(10, qGr / 20);
    hi[c] = quiet.hi[c] * f;
    lo[c] = quiet.lo[c] * f;
    level[c] = Math.min(1, Math.max(Math.abs(hi[c]), Math.abs(lo[c])));
    const gr = inPk * g > ceil ? linToDb((inPk * g) / ceil) : 0;
    grDb[c] = gr;
    if (gr > maxGrDb) maxGrDb = gr;
  }
  return { ov: { hi, lo, level, seconds: quiet.seconds }, grDb, maxGrDb };
}

/** Energy of a picture: the mean square of its column extremes. */
function overviewEnergy(ov: Overview): number {
  let e = 0;
  for (let c = 0; c < ov.hi.length; c++) e += ov.hi[c] * ov.hi[c] + ov.lo[c] * ov.lo[c];
  return e / Math.max(1, 2 * ov.hi.length);
}

/**
 * A drivePreview estimate turned down to the reference's level, as MATCH
 * plays (and draws) the real LOUDER render. The match gain is estimated from
 * the two pictures' energy — never a boost above the estimate itself.
 */
export function matchPreview<T extends { ov: Overview }>(est: T, reference: Overview): T & { matchDb: number } {
  const eRef = overviewEnergy(reference);
  const eEst = overviewEnergy(est.ov);
  const matchDb = eRef > 0 && eEst > 0 ? Math.min(0, 10 * Math.log10(eRef / eEst)) : 0;
  const k = Math.pow(10, matchDb / 20);
  const hi = est.ov.hi.map((v) => v * k);
  const lo = est.ov.lo.map((v) => v * k);
  const level = hi.map((v, c) => Math.min(1, Math.max(Math.abs(v), Math.abs(lo[c]))));
  return { ...est, ov: { ...est.ov, hi, lo, level }, matchDb };
}
