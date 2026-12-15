/**
 * Electronics Workbench Lab — Lesson 12 (diodes, LEDs and rectification).
 *
 * PURE TypeScript, zero React / React Native. Node-loadable. SI units inside.
 * Every model here is a TEACHING model. Each assumed value is a named exported
 * constant marked "assumed for this model", is echoed in the result object so
 * the page can print it, and is never called a property of real parts.
 *
 * (a) LED WITH A SERIES RESISTOR — fixed-drop model (simplified).
 *     The LED is modeled as a constant forward voltage Vf whenever it conducts.
 *     I = (Vs − Vf) ÷ R, resistor power P = I² × R. The current and the resistor
 *     power come from the Calculator Lab's 'ohmspower' → 'pFromVZ' (I = V ÷ Z,
 *     P = V² ÷ Z with V = Vs − Vf across the resistor), CALLED, never copied.
 *       5 V, Vf 2 V, 330 Ω → 9.0909 mA, 27.273 mW.
 *     Reversed LED → 0 A in this model (dark). Supply at or below Vf → 0 A, dark.
 *     Resistor missing (null or 0 Ω) → REFUSED in words ('no_series_resistor'),
 *     never a number: nothing would limit the current.
 *     Ranges: supply 0 to 12 V; forward voltage 1.5 to 3.5 V (default 2 V,
 *     assumed); resistor 100 Ω to 10 kΩ, or null / 0 = missing.
 *
 * (b) RECTIFIER from an isolated 6 V peak AC source (never wall power).
 *     Line frequency 50 or 60 Hz. 'half' = one diode; 'full' = a bridge.
 *     Diodes 'ideal' (no drop) or 'drop' (constant-drop model, assumed
 *     RECT_DIODE_DROP_V per diode; one drop in the half-wave path, TWO drops in
 *     the bridge's conduction path).
 *       source(t)        = 6 × sin(2π f t)
 *       half-wave out(t) = max(0, source(t) − drop)
 *       full-wave out(t) = max(0, |source(t)| − 2 × drop)
 *     Pulse (ripple) frequency: half-wave = f, full-wave = 2f (100 / 120 Hz).
 *     Peak output: 6 V ideal; 5.3 V half-wave with drops; 4.6 V bridge with drops.
 *
 *     SMOOTHING CAPACITOR + resistive load (SIMPLIFIED model, steady state):
 *     ideal switch diodes and no source resistance, so the capacitor follows the
 *     rectified source whenever the source is above it, and otherwise
 *     discharges exponentially through the load (time constant τ = R × C):
 *       vC(t) = max over s ≤ t of  out(s) × e^(−(t − s) ÷ τ)
 *     Computed in closed form per pulse: the capacitor leaves the source at the
 *     tangent point where out'(s) = −out(s) ÷ τ (found by bisection; the
 *     function is monotonic there), decays exponentially, and rejoins the
 *     rising source at the next crossing (bisection again). Peak-to-peak ripple
 *     = peak output − that crossing value. Unconditionally stable: there is no
 *     time step. Steady state means the capacitor has run for many cycles.
 *     The small-ripple approximation ΔV ≈ I ÷ (f_pulse × C), I = Vpeak ÷ R, is
 *     reported beside it, with `approximationHolds` = (ΔV ≤ 10 % of the peak).
 *     Ranges: 10 µF to 4700 µF; load 100 Ω to 100 kΩ.
 *
 *     Waves: tEnd greater than 0 and at most 1 s; n samples, a whole number from
 *     2 to 20000. Sample time t: 0 to 10 s.
 */
import { WORKSPACES_LEVELS } from '../../calc/workspaces/levels.ts';
import { isFiniteNumber, tidy } from '../../grounding/engine/num.ts';
import { sig } from './fmt.ts';

export type Refusal = { ok: false; reason: string; message: string };

// ── Calculator link (looked up once, as grounding/engine/idealResistiveLoad.ts) ──
const OHMS_FN = (() => {
  const ws = WORKSPACES_LEVELS.find((w) => w.id === 'ohmspower');
  const fn = ws?.functions.find((f) => f.key === 'pFromVZ');
  if (!fn) throw new Error("electronics diode: calculator 'ohmspower/pFromVZ' not found");
  return fn;
})();

function ohmsLaw(volts: number, ohms: number): { amps: number; watts: number } {
  const out = OHMS_FN.compute({ vrms: volts, z: ohms });
  const pick = (label: string): number => {
    const o = out.find((x) => x.label === label);
    return o && 'value' in o && typeof o.value === 'number' ? o.value : NaN;
  };
  return { amps: pick('CURRENT'), watts: pick('POWER') };
}

// ── (a) LED ─────────────────────────────────────────────────────────────────
/** Illustrative red LED forward voltage. Assumed for this model. */
export const LED_FORWARD_VOLTS_DEFAULT = 2;
/** LED current the page treats as the most this illustrative LED is rated for. Assumed for this model. */
export const LED_RATED_AMPS = 0.02;
export const LED_SUPPLY_RANGE = { min: 0, max: 12 } as const;
export const LED_FORWARD_RANGE = { min: 1.5, max: 3.5 } as const;
export const LED_RESISTOR_RANGE = { min: 100, max: 10_000 } as const;
/** The lesson's example: 5 V, 2 V, 330 Ω. */
export const LED_EXAMPLE = { supplyVolts: 5, forwardVolts: 2, resistorOhms: 330, reversed: false } as const;

export const LED_MODEL_NOTE =
  'MODEL: the LED is treated as a fixed forward voltage (2 V for the illustrative red LED) whenever it conducts. A real LED’s forward voltage changes with its current, its type and its temperature.';
export const LED_REVERSE_NOTE =
  'The LED is reversed, so this model lets no current flow and the LED stays dark. A real LED can take only a small reverse voltage before it is damaged.';

export type LedInput = {
  supplyVolts: number;
  forwardVolts?: number;
  /** null or 0 = no series resistor (refused). */
  resistorOhms: number | null;
  reversed: boolean;
};

export type LedOk = {
  ok: true;
  model: 'simplified';
  supplyVolts: number;
  /** The fixed forward drop used (assumed for this model). */
  forwardVolts: number;
  resistorOhms: number;
  reversed: boolean;
  lit: boolean;
  amps: number;
  mA: number;
  /** Voltage across the resistor. */
  resistorVolts: number;
  resistorWatts: number;
  /** Voltage across the LED (negative when reversed). */
  ledVolts: number;
  ledWatts: number;
  /** Echo of LED_RATED_AMPS (assumed for this model). */
  ratedAmps: number;
  overRated: boolean;
  /** Learner sentence for the dark / reversed / over-rated cases, else null. */
  note: string | null;
};

export function ledCircuit(input: LedInput): LedOk | Refusal {
  const vs = input.supplyVolts;
  const vf = input.forwardVolts ?? LED_FORWARD_VOLTS_DEFAULT;
  const r = input.resistorOhms;
  if (!isFiniteNumber(vs) || !isFiniteNumber(vf) || (r !== null && !isFiniteNumber(r)) || typeof input.reversed !== 'boolean') {
    return { ok: false, reason: 'not_a_number', message: 'Pick a supply voltage, an LED and a resistor from the keys.' };
  }
  if (r === null || r === 0) {
    return {
      ok: false,
      reason: 'no_series_resistor',
      message:
        'There is no series resistor, so nothing limits the current through the LED. The bench will not power this circuit. Turn POWER off and add a resistor in series with the LED.',
    };
  }
  if (vs < LED_SUPPLY_RANGE.min || vs > LED_SUPPLY_RANGE.max) {
    return { ok: false, reason: 'supply_out_of_range', message: 'This virtual supply runs from 0 V to 12 V.' };
  }
  if (vf < LED_FORWARD_RANGE.min || vf > LED_FORWARD_RANGE.max) {
    return { ok: false, reason: 'forward_volts_out_of_range', message: 'This model’s LED forward voltage runs from 1.5 V to 3.5 V.' };
  }
  if (r < LED_RESISTOR_RANGE.min || r > LED_RESISTOR_RANGE.max) {
    return { ok: false, reason: 'resistor_out_of_range', message: 'This virtual resistor runs from 100 Ω to 10 kΩ.' };
  }
  const base = { ok: true as const, model: 'simplified' as const, supplyVolts: vs, forwardVolts: vf, resistorOhms: r, reversed: input.reversed, ratedAmps: LED_RATED_AMPS };
  if (input.reversed) {
    return { ...base, lit: false, amps: 0, mA: 0, resistorVolts: 0, resistorWatts: 0, ledVolts: tidy(-vs), ledWatts: 0, overRated: false, note: LED_REVERSE_NOTE };
  }
  if (vs <= vf) {
    return {
      ...base,
      lit: false,
      amps: 0,
      mA: 0,
      resistorVolts: 0,
      resistorWatts: 0,
      ledVolts: vs,
      ledWatts: 0,
      overRated: false,
      note: `The supply of ${sig(vs)} V is not above the LED’s ${sig(vf)} V forward voltage, so in this model no current flows and the LED stays dark.`,
    };
  }
  const vr = vs - vf;
  const { amps, watts } = ohmsLaw(vr, r);
  if (!isFiniteNumber(amps) || !isFiniteNumber(watts)) {
    return { ok: false, reason: 'not_a_number', message: 'The calculation could not be completed for these values.' };
  }
  const overRated = amps > LED_RATED_AMPS;
  return {
    ...base,
    lit: true,
    amps: tidy(amps),
    mA: tidy(amps * 1000),
    resistorVolts: tidy(vr),
    resistorWatts: tidy(watts),
    ledVolts: vf,
    ledWatts: tidy(vf * amps),
    overRated,
    note: overRated
      ? `The current is more than the 20 mA this model’s LED is rated for. A larger series resistor lowers the current.`
      : null,
  };
}

// ── (b) Rectifier ──────────────────────────────────────────────────────────
/** Peak of the isolated low-voltage AC source. */
export const RECT_SOURCE_PEAK_V = 6;
/** Illustrative constant drop per conducting silicon diode. Assumed for this model; real drops change with current and temperature. */
export const RECT_DIODE_DROP_V = 0.7;
export const RECT_SOURCE_LABEL = 'an isolated 6 V AC source';
export const RECT_LINE_HZ = [50, 60] as const;
export const RECT_CAP_RANGE_F = { min: 10e-6, max: 4700e-6 } as const;
export const RECT_LOAD_RANGE_OHMS = { min: 100, max: 100_000 } as const;
/** The small-ripple approximation is said to hold while ΔV ≤ this fraction of the peak. */
export const RIPPLE_APPROX_FRACTION = 0.1;
export const WAVE_LIMITS = { tEndMax: 1, nMin: 2, nMax: 20_000, tMax: 10 } as const;

export const RECT_MODEL_NOTE =
  'MODEL: diodes are switches with either no drop or a fixed 0.7 V drop each. The smoothing result is a simplified model: the capacitor follows the source while the source is higher, and otherwise drains through the load.';

export type RectMode = 'half' | 'full';
export type RectParams = {
  mode: RectMode;
  lineHz: number;
  diodes: 'ideal' | 'drop';
  smoothing?: { capacitanceF: number; loadOhms: number } | null;
};

export type SmoothingResult = {
  model: 'simplified';
  capacitanceF: number;
  loadOhms: number;
  tauSeconds: number;
  /** Load current at the peak output, the I used by the approximation. */
  loadAmps: number;
  /** Simulated steady-state ripple, peak to peak, from the simplified model. */
  rippleVpp: number;
  /** Lowest capacitor voltage in steady state. */
  minVolts: number;
  /** ΔV ≈ I ÷ (f_pulse × C). */
  approxRippleVpp: number;
  approximationHolds: boolean;
  /** Learner note when the approximation does not hold, else null. */
  approximationNote: string | null;
};

export type RectifierOk = {
  ok: true;
  model: 'ideal' | 'simplified';
  sourceLabel: string;
  sourcePeakVolts: number;
  mode: RectMode;
  lineHz: number;
  /** Ripple (pulse) frequency: half-wave = line, full-wave = 2 × line. */
  pulseHz: number;
  diodes: 'ideal' | 'drop';
  /** Diodes conducting in series at any moment: 1 (half) or 2 (bridge). */
  dropsInPath: number;
  /** Echo of RECT_DIODE_DROP_V (assumed for this model). */
  dropVoltsPerDiode: number;
  /** Peak output with ideal diodes (6 V). */
  peakIdealVolts: number;
  /** Peak output with the constant drops (5.3 V half, 4.6 V full). */
  peakWithDropsVolts: number;
  /** Peak output for the chosen diodes. */
  peakVolts: number;
  smoothing: SmoothingResult | null;
};

// ── Generic reservoir model (shared with psu.ts) ────────────────────────────
export type PulseSource = { peakVolts: number; dropVolts: number; pulseHz: number; halfWave: boolean };
export type Discharge = { kind: 'exp'; tauSeconds: number } | { kind: 'linear'; voltsPerSecond: number };

export type ReservoirSolution = {
  /** Source sample (after the diode drops). */
  source: (t: number) => number;
  /** Capacitor voltage sample, steady state. */
  cap: (t: number) => number;
  peakVolts: number;
  minVolts: number;
  rippleVpp: number;
};

function bisect(f: (x: number) => number, lo: number, hi: number): number {
  // f(lo) and f(hi) have opposite signs (or one is 0); 200 halvings reach full double precision.
  let a = lo;
  let b = hi;
  let fa = f(a);
  for (let i = 0; i < 200; i++) {
    const m = (a + b) / 2;
    const fm = f(m);
    if (fm === 0) return m;
    if (fa < 0 === fm < 0) {
      a = m;
      fa = fm;
    } else b = m;
    if (b - a <= 1e-15 * Math.max(1, Math.abs(a))) break;
  }
  return (a + b) / 2;
}

/** The steady-state reservoir solution (see the header). Inputs must be validated by the caller. */
export function reservoirSolve(src: PulseSource, dis: Discharge): ReservoirSolution {
  const A = src.peakVolts;
  const D = src.dropVolts;
  const P = 1 / src.pulseHz;
  const w = src.halfWave ? (2 * Math.PI) / P : Math.PI / P;
  const vPk = A - D;
  const source = (t: number): number => {
    const frac = t / P - Math.floor(t / P);
    const th = frac * P * w;
    if (th >= Math.PI) return 0;
    return Math.max(0, A * Math.sin(th) - D);
  };
  const rate = (v: number): number => (dis.kind === 'exp' ? v / dis.tauSeconds : dis.voltsPerSecond);
  const decay = (v0: number, dt: number): number =>
    dis.kind === 'exp' ? v0 * Math.exp(-dt / dis.tauSeconds) : Math.max(0, v0 - dis.voltsPerSecond * dt);
  const thStart = Math.asin(Math.min(1, D / A));
  const thEnd = Math.PI - thStart;
  // Tangent point on the falling side: A ω cos θ + rate(A sin θ − D) = 0.
  const h = (th: number): number => A * w * Math.cos(th) + rate(A * Math.sin(th) - D);
  const thStar = h(thEnd) >= 0 ? thEnd : bisect(h, Math.PI / 2, thEnd);
  const sStar0 = thStar / w;
  const vStar = Math.max(0, A * Math.sin(thStar) - D);
  const cap = (t: number): number => {
    const k = Math.floor((t - sStar0) / P);
    const sStar = sStar0 + k * P;
    return Math.max(source(t), decay(vStar, t - sStar));
  };
  // Rejoin point on the next pulse's rising side.
  const g = (th: number): number => A * Math.sin(th) - D - decay(vStar, P + th / w - sStar0);
  const thMeet = g(thStart) >= 0 ? thStart : bisect(g, thStart, Math.PI / 2);
  const minVolts = decay(vStar, P + thMeet / w - sStar0);
  return { source, cap, peakVolts: vPk, minVolts, rippleVpp: vPk - minVolts };
}

// ── Rectifier validation and results ───────────────────────────────────────
function checkRect(p: RectParams): Refusal | null {
  if (!p || (p.mode !== 'half' && p.mode !== 'full')) {
    return { ok: false, reason: 'unknown_mode', message: 'Pick HALF-WAVE or FULL-WAVE.' };
  }
  if (p.diodes !== 'ideal' && p.diodes !== 'drop') {
    return { ok: false, reason: 'unknown_diode_model', message: 'Pick IDEAL diodes or diodes with a fixed drop.' };
  }
  if (!isFiniteNumber(p.lineHz)) return { ok: false, reason: 'not_a_number', message: 'Pick 50 Hz or 60 Hz for the AC source.' };
  if (p.lineHz !== 50 && p.lineHz !== 60) {
    return { ok: false, reason: 'line_hz_out_of_range', message: 'This isolated AC source runs at 50 Hz or 60 Hz only.' };
  }
  if (p.smoothing) {
    const { capacitanceF: c, loadOhms: r } = p.smoothing;
    if (!isFiniteNumber(c) || !isFiniteNumber(r)) {
      return { ok: false, reason: 'not_a_number', message: 'Pick a capacitor and a load from the keys.' };
    }
    if (c < RECT_CAP_RANGE_F.min || c > RECT_CAP_RANGE_F.max) {
      return { ok: false, reason: 'capacitance_out_of_range', message: 'This virtual smoothing capacitor runs from 10 µF to 4700 µF.' };
    }
    if (r < RECT_LOAD_RANGE_OHMS.min || r > RECT_LOAD_RANGE_OHMS.max) {
      return { ok: false, reason: 'load_out_of_range', message: 'This virtual load runs from 100 Ω to 100 kΩ.' };
    }
  }
  return null;
}

function rectSource(p: RectParams): PulseSource {
  const drops = p.diodes === 'drop' ? (p.mode === 'full' ? 2 : 1) * RECT_DIODE_DROP_V : 0;
  return { peakVolts: RECT_SOURCE_PEAK_V, dropVolts: drops, pulseHz: p.mode === 'full' ? 2 * p.lineHz : p.lineHz, halfWave: p.mode === 'half' };
}

export function rectifier(p: RectParams): RectifierOk | Refusal {
  const bad = checkRect(p);
  if (bad) return bad;
  const src = rectSource(p);
  const dropsInPath = p.mode === 'full' ? 2 : 1;
  const peakWithDrops = RECT_SOURCE_PEAK_V - dropsInPath * RECT_DIODE_DROP_V;
  const peak = src.peakVolts - src.dropVolts;
  let smoothing: SmoothingResult | null = null;
  if (p.smoothing) {
    const { capacitanceF: c, loadOhms: r } = p.smoothing;
    const tau = r * c;
    const sol = reservoirSolve(src, { kind: 'exp', tauSeconds: tau });
    const loadAmps = peak / r;
    const approx = loadAmps / (src.pulseHz * c);
    const holds = approx <= RIPPLE_APPROX_FRACTION * peak;
    smoothing = {
      model: 'simplified',
      capacitanceF: c,
      loadOhms: r,
      tauSeconds: tidy(tau),
      loadAmps: tidy(loadAmps),
      rippleVpp: tidy(sol.rippleVpp),
      minVolts: tidy(sol.minVolts),
      approxRippleVpp: tidy(approx),
      approximationHolds: holds,
      approximationNote: holds
        ? null
        : 'The ripple is large, so the quick estimate (current divided by ripple frequency times capacitance) no longer fits. The waveform shows the simplified model’s ripple instead.',
    };
  }
  return {
    ok: true,
    model: p.diodes === 'ideal' && !p.smoothing ? 'ideal' : 'simplified',
    sourceLabel: RECT_SOURCE_LABEL,
    sourcePeakVolts: RECT_SOURCE_PEAK_V,
    mode: p.mode,
    lineHz: p.lineHz,
    pulseHz: src.pulseHz,
    diodes: p.diodes,
    dropsInPath,
    dropVoltsPerDiode: RECT_DIODE_DROP_V,
    peakIdealVolts: RECT_SOURCE_PEAK_V,
    peakWithDropsVolts: tidy(peakWithDrops),
    peakVolts: tidy(peak),
    smoothing,
  };
}

export type RectSample = { ok: true; t: number; sourceVolts: number; outputVolts: number; smoothedVolts: number | null };

/** Exact sample at time t (seconds). */
export function rectified(p: RectParams, t: number): RectSample | Refusal {
  const bad = checkRect(p);
  if (bad) return bad;
  if (!isFiniteNumber(t) || t < 0 || t > WAVE_LIMITS.tMax) {
    return { ok: false, reason: 'time_out_of_range', message: 'The trace runs from 0 s to 10 s.' };
  }
  const src = rectSource(p);
  const ac = RECT_SOURCE_PEAK_V * Math.sin(2 * Math.PI * p.lineHz * t);
  const out = p.mode === 'full' ? Math.max(0, Math.abs(ac) - src.dropVolts) : Math.max(0, ac - src.dropVolts);
  let sm: number | null = null;
  if (p.smoothing) sm = reservoirSolve(src, { kind: 'exp', tauSeconds: p.smoothing.loadOhms * p.smoothing.capacitanceF }).cap(t);
  return { ok: true, t, sourceVolts: ac, outputVolts: out, smoothedVolts: sm };
}

export function checkWave(tEnd: number, n: number): Refusal | null {
  if (!isFiniteNumber(tEnd) || !isFiniteNumber(n)) {
    return { ok: false, reason: 'not_a_number', message: 'Pick a time span for the trace.' };
  }
  if (tEnd <= 0 || tEnd > WAVE_LIMITS.tEndMax) {
    return { ok: false, reason: 'time_span_out_of_range', message: 'The trace spans more than 0 s and at most 1 s.' };
  }
  if (!Number.isInteger(n) || n < WAVE_LIMITS.nMin || n > WAVE_LIMITS.nMax) {
    return { ok: false, reason: 'sample_count_out_of_range', message: 'The trace uses 2 to 20000 points.' };
  }
  return null;
}

/** n evenly spaced times from 0 to tEnd inclusive. */
export function timeAxis(tEnd: number, n: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < n; i++) out.push((tEnd * i) / (n - 1));
  return out;
}

export type RectWave = { ok: true; t: number[]; source: number[]; output: number[]; smoothed: number[] | null };

export function rectifiedWave(p: RectParams, tEnd: number, n: number): RectWave | Refusal {
  const bad = checkRect(p) ?? checkWave(tEnd, n);
  if (bad) return bad;
  const src = rectSource(p);
  const sol = p.smoothing ? reservoirSolve(src, { kind: 'exp', tauSeconds: p.smoothing.loadOhms * p.smoothing.capacitanceF }) : null;
  const t = timeAxis(tEnd, n);
  const source: number[] = [];
  const output: number[] = [];
  const smoothed: number[] | null = sol ? [] : null;
  for (const x of t) {
    const ac = RECT_SOURCE_PEAK_V * Math.sin(2 * Math.PI * p.lineHz * x);
    source.push(ac);
    output.push(p.mode === 'full' ? Math.max(0, Math.abs(ac) - src.dropVolts) : Math.max(0, ac - src.dropVolts));
    if (sol && smoothed) smoothed.push(sol.cap(x));
  }
  return { ok: true, t, source, output, smoothed };
}
