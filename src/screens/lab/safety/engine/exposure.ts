/**
 * Pro Audio Safety Lab — Lesson 2's engine: the Daily Sound Exposure Planner
 * (spec §5 Lesson 2; data/lesson02.ts). PURE, zero React / React Native:
 * node-loadable, so test/safetyEngines_20261201.test.ts imports it directly.
 *
 * A recommended occupational exposure model, not a legal compliance meter:
 *   allowed time  T(L) = 8 × 2^((85 − L) / 3) hours
 *   daily dose    D    = 100 × Σ (Ci / T(Li))  percent
 * Float arithmetic throughout; only the display rounds (fmtPct / fmtTime).
 *
 * The educational range is 80–110 dBA:
 *   • below 80 dBA a segment is OUTSIDE THE MODEL: it adds no modeled dose,
 *     and the planner says so in words (never "0 %" read as no risk);
 *   • above 110 dBA the planner refuses: the model is not extrapolated;
 *   • negative or non-finite values are refused; a day holds 24 hours at most;
 *   • an UNMEASURED segment has no known level: the total is PARTIAL.
 * The total is order-independent (the shares are added smallest first,
 * whatever order the day lists them in), and a break never resets dose: a
 * quiet break is simply a segment that adds nothing.
 *
 * SOURCE OF TRUTH. The app's NIOSH function, allowableSec(db, 'niosh3') in
 * src/features/audio/exposureMonitor.ts, computes this same T(L) (in
 * seconds) — but that module imports React Native and native modules, so it
 * cannot load in plain node; T(L) is implemented here, and the engine test
 * pins it equal to allowableSec's own source, transpiled, for 80–110 dBA.
 */

export const REF_DBA = 85;
export const REF_HOURS = 8;
export const EXCHANGE_DB = 3;
/** The planner's educational range (dBA). */
export const MODEL_MIN_DBA = 80;
export const MODEL_MAX_DBA = 110;
/** One day. */
export const MAX_DAY_HOURS = 24;

/** Allowed hours at a level for 100 % of the recommended daily dose. NaN for a
 *  non-finite level (callers refuse first). */
export function allowedHours(dBA: number): number {
  if (typeof dBA !== 'number' || !Number.isFinite(dBA)) return NaN;
  return REF_HOURS * Math.pow(2, (REF_DBA - dBA) / EXCHANGE_DB);
}

export type ExposureSegment = {
  label: string;
  /** Declared A-weighted average level (fictional). Ignored when unmeasured. */
  dBA: number;
  /** Duration in hours (0 allowed: it adds nothing). */
  hours: number;
  /** false = the level is not known (UNMEASURED). Default true. */
  measured?: boolean;
};

export type SegmentStatus = 'counted' | 'below_model' | 'unmeasured';

export type SegmentResult = {
  label: string;
  dBA: number;
  hours: number;
  status: SegmentStatus;
  /** T(L) in hours; null when not counted. */
  allowedHours: number | null;
  /** This segment's share, unrounded percent; 0 when not counted (the status
   *  says why — it is never shown as a bare zero risk). */
  pct: number;
};

export type DoseOk = {
  ok: true;
  segments: SegmentResult[];
  /** Σ shares, unrounded; order-independent. */
  totalPct: number;
  /** Some time has no known level: the real total is higher by an unknown amount. */
  partial: boolean;
  /** Some time sat below the model's range: not modeled, not "no risk". */
  anyBelowModel: boolean;
  totalHours: number;
};

export type RefusalReason = 'not_finite' | 'negative' | 'above_model' | 'too_long';
export type DoseRefused = { ok: false; reason: RefusalReason; index: number; message: string };
export type DoseResult = DoseOk | DoseRefused;

const fin = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

/** Is this one segment acceptable? (null = yes) */
export function refuseSegment(s: ExposureSegment, index = 0): DoseRefused | null {
  const measured = s.measured !== false;
  if (!fin(s.hours)) return { ok: false, reason: 'not_finite', index, message: 'A duration must be a number. A blank or invalid duration is refused.' };
  if (s.hours < 0) return { ok: false, reason: 'negative', index, message: 'A duration cannot be negative.' };
  if (s.hours > MAX_DAY_HOURS) return { ok: false, reason: 'too_long', index, message: 'A day holds 24 hours at most.' };
  if (!measured) return null;
  if (!fin(s.dBA)) return { ok: false, reason: 'not_finite', index, message: 'A level must be a number. A blank or invalid level is refused.' };
  if (s.dBA < 0) return { ok: false, reason: 'negative', index, message: 'A sound level in dBA cannot be negative in this planner.' };
  if (s.dBA > MODEL_MAX_DBA) {
    return { ok: false, reason: 'above_model', index, message: `Above ${MODEL_MAX_DBA} dBA the planner does not extend the model. Levels that high need measurement and a qualified plan.` };
  }
  return null;
}

/** The day's dose. Refuses the whole day if any segment is refused. */
export function dailyDose(segs: readonly ExposureSegment[]): DoseResult {
  let totalHours = 0;
  for (let i = 0; i < segs.length; i++) {
    const r = refuseSegment(segs[i], i);
    if (r) return r;
    totalHours += segs[i].hours;
  }
  if (totalHours > MAX_DAY_HOURS + 1e-9) return { ok: false, reason: 'too_long', index: segs.length - 1, message: 'The segments add up to more than 24 hours. A day holds 24 hours at most.' };
  const segments: SegmentResult[] = segs.map((s) => {
    if (s.measured === false) return { label: s.label, dBA: s.dBA, hours: s.hours, status: 'unmeasured', allowedHours: null, pct: 0 };
    if (s.dBA < MODEL_MIN_DBA) return { label: s.label, dBA: s.dBA, hours: s.hours, status: 'below_model', allowedHours: null, pct: 0 };
    const T = allowedHours(s.dBA);
    return { label: s.label, dBA: s.dBA, hours: s.hours, status: 'counted', allowedHours: T, pct: (100 * s.hours) / T };
  });
  // Smallest first: the same sum whatever order the day lists its segments in.
  const totalPct = segments
    .map((s) => s.pct)
    .sort((a, b) => a - b)
    .reduce((a, b) => a + b, 0);
  return {
    ok: true,
    segments,
    totalPct,
    partial: segments.some((s) => s.status === 'unmeasured'),
    anyBelowModel: segments.some((s) => s.status === 'below_model'),
    totalHours,
  };
}

/** The running total after each segment, in the day's order (for the
 *  timeline drawing only; the TOTAL is dailyDose's order-independent sum). */
export function runningPct(r: DoseOk): number[] {
  let acc = 0;
  return r.segments.map((s) => (acc += s.pct));
}

/**
 * An energy average over time, 10·log10(Σ ti·10^(Li/10) / Σ ti) dBA. A
 * SEPARATE calculation from the dose (never mixed with it, never used to score
 * the lesson). null for no time or any invalid value.
 */
export function energyAverageDba(segs: readonly { dBA: number; hours: number }[]): number | null {
  let t = 0;
  let e = 0;
  for (const s of segs) {
    if (!fin(s.dBA) || !fin(s.hours) || s.hours < 0 || s.dBA < 0) return null;
    t += s.hours;
    e += s.hours * Math.pow(10, s.dBA / 10);
  }
  if (!(t > 0)) return null;
  return 10 * Math.log10(e / t);
}

/* ── the lesson's named states (data/lesson02.ts interaction.states) ─────── */

const near = (a: number, b: number) => Math.abs(a - b) <= 1e-9;
type Pair = readonly [dBA: number, hours: number];

/** Counted-segment sets that are a named state, order-free. */
const SETS: readonly { id: string; pairs: readonly Pair[] }[] = [
  { id: 'ref_85_8h', pairs: [[85, 8]] },
  { id: 'seg_88_2h', pairs: [[88, 2]] },
  { id: 'seg_94_30m', pairs: [[94, 0.5]] },
  { id: 'seg_100_15m', pairs: [[100, 0.25]] },
  { id: 'seg_94_2h', pairs: [[94, 2]] },
  { id: 'seg_90_1h', pairs: [[90, 1]] },
  { id: 'pair_100', pairs: [[88, 2], [94, 0.5]] },
  { id: 'example_day', pairs: [[85, 2], [91, 1], [97, 0.25]] },
  { id: 'example_reduced', pairs: [[85, 2], [91, 1], [94, 0.25]] },
  { id: 'example_lower', pairs: [[85, 2], [91, 1], [91, 0.25]] },
];

function sameMultiset(have: readonly Pair[], want: readonly Pair[]): boolean {
  if (have.length !== want.length) return false;
  const left = [...want];
  for (const [l, h] of have) {
    const i = left.findIndex(([wl, wh]) => near(wl, l) && near(wh, h));
    if (i < 0) return false;
    left.splice(i, 1);
  }
  return true;
}

/** Which of the lesson's states the day is in (null = free play). */
export function lesson02StateId(segs: readonly ExposureSegment[]): string | null {
  const r = dailyDose(segs);
  if (!r.ok) return null;
  if (r.partial) return 'partial';
  if (r.anyBelowModel) return 'quiet_break';
  if (r.segments.length === 1 && r.segments[0].hours === 0) return 'zero_time';
  const pairs: Pair[] = r.segments.map((s) => [s.dBA, s.hours] as const);
  return SETS.find((s) => sameMultiset(pairs, s.pairs))?.id ?? null;
}

/** Every id lesson02StateId can return. */
export const LESSON02_STATE_IDS: readonly string[] = ['partial', 'quiet_break', 'zero_time', ...SETS.map((s) => s.id)];

/* ── how the numbers read (display only) ───────────────────────────────── */

const group = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

/** A share or total: one decimal at most ("87.5%", "39.7%", "100%"). */
export function fmtPct(p: number): string {
  if (!Number.isFinite(p)) return '—';
  if (p === 0) return '0%';
  if (p < 0.05) return '< 0.1%';
  if (p >= 1000) return `${group(Math.round(p))}%`;
  const r = Math.round(p * 10) / 10;
  return `${Number.isInteger(r) ? String(r) : r.toFixed(1)}%`;
}

/** A duration: "15 min", "2 h", "2 h 30 min", "3.75 min", "45 s". */
export function fmtTime(hours: number): string {
  if (!Number.isFinite(hours) || hours < 0) return '—';
  if (hours === 0) return '0 min';
  const min = hours * 60;
  if (min < 1) return `${Math.round(min * 60)} s`;
  if (min < 10) return `${Number(min.toFixed(2))} min`;
  const whole = Math.round(min);
  if (whole < 60) return `${whole} min`;
  const h = Math.floor(whole / 60);
  const m = whole % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

export const fmtDba = (dBA: number): string => `${Number.isInteger(dBA) ? dBA : dBA.toFixed(1)} dBA`;
