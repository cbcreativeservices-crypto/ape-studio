/**
 * Calculator Lab — quantities, units, and number formatting.
 *
 * Every FieldDef/OutputVal names a QuantityKind; each kind has a BASE unit
 * (the unit compute() sees) and display units with exact conversions.
 * Metric + U.S. customary support lives here (owner spec).
 */

export type UnitDef = {
  id: string;
  label: string;
  toBase: (x: number) => number;
  fromBase: (x: number) => number;
  /** An ALIAS label for the same base value (dBA on the SPL scale): offered
   *  only where a field or output names it (`unitIds` / `unit`), never in the
   *  tap-to-cycle list of a plain result — an unweighted SPL must never be
   *  relabelled dBA (audit R2, 2026-10-23: the exposure fields said dB SPL). */
  alias?: boolean;
};

const lin = (k: number): Pick<UnitDef, 'toBase' | 'fromBase'> => ({
  toBase: (x) => x * k,
  fromBase: (x) => x / k,
});
const ident = lin(1);

import type { CalcFunction, CalcValues, FieldDef, OutputVal } from './calcTypes';
import type { ValueSource } from './workflowModel';

export type QuantityKind =
  | 'frequency' // base Hz
  | 'time' // base s
  | 'length' // base m
  | 'temperature' // base °C
  | 'speed' // base m/s
  | 'db' // base dB (relative decibels / level differences)
  | 'spl' // base dB SPL
  | 'voltage' // base V
  | 'power' // base W
  | 'current' // base A
  | 'impedance' // base Ω
  | 'ratio' // base × (dimensionless linear ratio)
  | 'number' // base count (dimensionless)
  | 'percent' // base %
  | 'angle' // base degrees
  | 'bpm' // base BPM
  | 'samples' // base samples
  | 'samplerate' // base Hz (kept separate for clearer field labels)
  | 'bitdepth' // base bits
  | 'datasize' // base bytes
  | 'datarate' // base bits per second
  | 'area' // base m²
  | 'volume' // base m³
  | 'sensitivity' // base dB SPL @ 1W/1m
  | 'cents' // base cents
  | 'list'; // comma-separated numbers — unit chosen by the field's listUnit

export const QUANTITIES: Record<QuantityKind, UnitDef[]> = {
  frequency: [
    { id: 'hz', label: 'Hz', ...ident },
    { id: 'khz', label: 'kHz', ...lin(1e3) },
  ],
  time: [
    { id: 'ms', label: 'ms', ...lin(1e-3) },
    { id: 's', label: 's', ...ident },
    { id: 'us', label: 'µs', ...lin(1e-6) },
    { id: 'min', label: 'min', ...lin(60) },
  ],
  length: [
    { id: 'm', label: 'm', ...ident },
    { id: 'ft', label: 'ft', ...lin(0.3048) },
    { id: 'cm', label: 'cm', ...lin(0.01) },
    { id: 'in', label: 'in', ...lin(0.0254) },
    { id: 'mm', label: 'mm', ...lin(0.001) },
  ],
  temperature: [
    { id: 'c', label: '°C', ...ident },
    { id: 'f', label: '°F', toBase: (x) => ((x - 32) * 5) / 9, fromBase: (x) => (x * 9) / 5 + 32 },
  ],
  speed: [
    { id: 'mps', label: 'm/s', ...ident },
    { id: 'ftps', label: 'ft/s', ...lin(0.3048) },
  ],
  db: [{ id: 'db', label: 'dB', ...ident }],
  spl: [
    { id: 'dbspl', label: 'dB SPL', ...ident },
    { id: 'dba', label: 'dBA', ...ident, alias: true },
  ],
  voltage: [
    { id: 'v', label: 'V', ...ident },
    { id: 'mv', label: 'mV', ...lin(1e-3) },
  ],
  power: [
    { id: 'w', label: 'W', ...ident },
    { id: 'mw', label: 'mW', ...lin(1e-3) },
    { id: 'kw', label: 'kW', ...lin(1e3) },
  ],
  current: [
    { id: 'a', label: 'A', ...ident },
    { id: 'ma', label: 'mA', ...lin(1e-3) },
  ],
  impedance: [
    { id: 'ohm', label: 'Ω', ...ident },
    { id: 'kohm', label: 'kΩ', ...lin(1e3) },
  ],
  ratio: [{ id: 'x', label: '×', ...ident }],
  number: [{ id: 'n', label: '', ...ident }],
  percent: [{ id: 'pct', label: '%', ...ident }],
  angle: [{ id: 'deg', label: '°', ...ident }],
  bpm: [{ id: 'bpm', label: 'BPM', ...ident }],
  samples: [{ id: 'smp', label: 'samples', ...ident }],
  samplerate: [
    { id: 'srhz', label: 'Hz', ...ident },
    { id: 'srkhz', label: 'kHz', ...lin(1e3) },
  ],
  bitdepth: [{ id: 'bit', label: 'bit', ...ident }],
  datasize: [
    { id: 'mb', label: 'MB', ...lin(1e6) },
    { id: 'b', label: 'bytes', ...ident },
    { id: 'kb', label: 'kB', ...lin(1e3) },
    { id: 'gb', label: 'GB', ...lin(1e9) },
    { id: 'tb', label: 'TB', ...lin(1e12) },
  ],
  datarate: [
    { id: 'kbps', label: 'kbit/s', ...lin(1e3) },
    { id: 'bps', label: 'bit/s', ...ident },
    { id: 'mbps', label: 'Mbit/s', ...lin(1e6) },
    // Bytes per second, for a rate quoted in bytes (alias: shown only where an
    // output names it — Raw bytes per second, audit R2 2026-10-23).
    { id: 'mbyteps', label: 'MB/s', ...lin(8e6), alias: true },
  ],
  area: [
    { id: 'm2', label: 'm²', ...ident },
    { id: 'ft2', label: 'ft²', ...lin(0.09290304) },
  ],
  volume: [
    { id: 'm3', label: 'm³', ...ident },
    { id: 'l', label: 'L', ...lin(0.001) },
    { id: 'ft3', label: 'ft³', ...lin(0.028316846592) },
  ],
  sensitivity: [{ id: 'sens', label: 'dB SPL (1W/1m)', ...ident }],
  cents: [{ id: 'cent', label: 'cents', ...ident }],
  list: [{ id: 'list', label: '', ...ident }],
};

export function unitsFor(q: QuantityKind, subset?: string[]): UnitDef[] {
  const all = QUANTITIES[q];
  const plain = all.filter((u) => !u.alias);
  if (!subset || subset.length === 0) return plain;
  const picked = subset.map((id) => all.find((u) => u.id === id)).filter((u): u is UnitDef => !!u);
  return picked.length ? picked : plain;
}

/** The units a numeric OUTPUT cycles through: the plain units of its kind, or
 *  only its own unit when that unit is an alias (a dBA Leq stays dBA). */
export function outputUnits(q: QuantityKind, unitId?: string): UnitDef[] {
  const own = unitId ? QUANTITIES[q].find((u) => u.id === unitId) : undefined;
  return own?.alias ? [own] : unitsFor(q);
}

/**
 * Format a number at `sig` significant figures, engineering-friendly.
 *
 * ── EVERY SAMPLE RATE USED TO PRINT AS SCIENTIFIC NOTATION (2026-09-17) ────
 *
 * `toPrecision(4)` switches to exponent form as soon as the exponent reaches the
 * precision — so 48000 came out as "4.800e4", 44100 as "4.410e4" and 192000 as
 * "1.920e5". The previous code SAW the exponent form (it normalised "e+" to "e")
 * and let it through, so every frequency, impedance and data size above 10,000
 * was displayed to an audio engineer in a notation nobody uses for 48 kHz.
 *
 * Scientific notation is kept where it earns its place — very large and very
 * small values, outside the range these calculators work in.
 */
export function fmt(x: number, sig = 4): string {
  if (!Number.isFinite(x)) return '—';
  if (x === 0) return '0';
  const ax = Math.abs(x);
  if (ax >= 1e7 || ax < 1e-4) return x.toExponential(Math.max(0, sig - 1)).replace('e+', 'e');
  const p = x.toPrecision(sig);
  // Between 1e4 and 1e7, toPrecision gives exponent form. Round-tripping through
  // Number brings it back to plain decimal at the same significant figures:
  // "4.800e+4" → 48000. This band is where the app's real numbers live.
  if (p.includes('e')) return String(Number(p));
  // Strip trailing zeros after a decimal point (keep integers intact).
  return p.includes('.') ? p.replace(/\.?0+$/, '') : p;
}

/** A whole COUNT of the one-unit count kinds ('samples' / 'number'), or null.
 *  Whole up to float noise counts (night bug pass 3, 2026-10-01): 0.35 s ×
 *  44100 Hz is 15434.999999999998 in binary and printed as "15430" taps at 4
 *  figures. The snap is 1e-9 RELATIVE — finer than any sig-fig setting shows —
 *  so a tiny genuine value (1e-12) is never snapped to 0. From 1e7 up, null
 *  (fmt's exponent form applies). */
export function wholeCount(x: number, quantity: string): number | null {
  if (quantity !== 'samples' && quantity !== 'number') return null;
  if (!Number.isFinite(x)) return null;
  const whole = Math.round(x);
  if (Math.abs(x - whole) > 1e-9 * Math.abs(x) || Math.abs(whole) >= 1e7) return null;
  return whole === 0 ? 0 : whole; // never "-0"
}

/** The text a carried-in value (a chained result, an earlier workflow step's
 *  output, a saved project value) is written into an input field as — 6 sig
 *  figs, except a whole COUNT, which goes in exact (night bug pass 3,
 *  2026-10-01): 6 figures turned 1,200,001 TOTAL FRAMES into 1200000 in the
 *  next step, and re-saved a 7-digit project count one off on any edit.
 *  `x` is already in the field's display unit. */
export function fmtCarried(x: number, quantity: string): string {
  const whole = wholeCount(x, quantity);
  return whole !== null ? String(whole) : fmt(x, 6);
}

/** What ⤵ USE wrote into an input (rulings fix 2026-12-02, toddler H5): the
 *  text, the unit it was written in, and the exact quantity behind it. */
export type UsedValue = { raw: string; unitIdx: number; baseValue: number };
/**
 * The text a ⤵ USE'd input shows after its unit chip is cycled, or null to keep
 * the typed digits. A used value is a QUANTITY, not digits — like a saved
 * project value in the workflow runner — so a used 10 m becomes 32.8084 ft,
 * never "10 ft". It converts from the remembered EXACT base value (never by
 * re-reading the 6-figure text), so cycling all the way round gives back the
 * very text USE wrote. Once the user has typed over it (different text, or the
 * text now sits in another unit) the digits are theirs and stay as they are.
 */
export function usedValueOnCycle(used: UsedValue | undefined, raw: string, curIdx: number, next: UnitDef, quantity: string): string | null {
  if (!used || used.raw !== raw || used.unitIdx !== curIdx) return null;
  return fmtCarried(next.fromBase(used.baseValue), quantity);
}

/** P17 — a value that is a whole number up to float noise IS that whole number;
 *  anything else comes back unchanged. Same 1e-9 RELATIVE rule as wholeCount
 *  (floor 1 so values near 0 snap too). Call it before Math.ceil / Math.floor /
 *  % on a COMPUTED count: (48000 ÷ 330) × (121 ÷ 22) is 800.0000000000001 in
 *  binary, and Math.ceil made it 801 FIR taps for an exact 800 (pattern hunt
 *  2026-10-02); 16.1 m² ÷ 0.7 m² ordered 24 panels for an exact 23. */
export function snapWhole(x: number): number {
  if (!Number.isFinite(x)) return x;
  const r = Math.round(x);
  return Math.abs(x - r) <= 1e-9 * Math.max(1, Math.abs(x)) ? (r === 0 ? 0 : r) : x;
}

/** P17 — a COUNT for text/steps: exact when whole (up to float noise), else
 *  `fmt` at `sig`. `fmt(65536)` is "65540" at 4 figures — a 65536-point FFT
 *  was quoted back in THE TRADE and the steps as "65540 points" while the
 *  answer above it said 65536 samples. Above 1e7 fmt's exponent form applies. */
export function fmtCount(x: number, sig = 4): string {
  if (!Number.isFinite(x)) return '—';
  const s = snapWhole(x);
  return Number.isInteger(s) && Math.abs(s) < 1e7 ? String(s) : fmt(x, sig);
}

/** A value that is NOT whole, shown with enough figures that it never reads as
 *  the whole number beside it (audit R2, 2026-10-23): worked steps printed
 *  "log10(1) = 4.343e-6 dB", "√1 ÷ (1 − 1)" and "K = 1" for ratios of
 *  1.0000005 — each step false as written. Whole values print as fmt does. */
export function fmtNotWhole(x: number, sig = 4): string {
  if (!Number.isFinite(x)) return '—';
  const w = Math.round(x);
  if (x === w) return fmt(x, sig);
  // Enough figures that what is printed sits within 1% of the true
  // distance to the whole number — so log10 or (K − 1) of it still holds.
  const gap = Math.abs(x - w);
  const e = Math.floor(Math.log10(Math.abs(x)));
  // x rounded to s significant figures — what fmt(x, s) prints — computed
  // numerically (no string is parsed back; P16 R5 ratchet).
  const shown = (s: number) => {
    const q = Math.pow(10, e - s + 1);
    return Math.round(x / q) * q;
  };
  let s = sig;
  while (s < 15 && Math.abs(shown(s) - x) > 1e-2 * gap) s++;
  return fmt(x, s);
}

/** A SAMPLE count for display (audit R2, 2026-10-23): exact when whole; else
 *  never fewer than 2 decimals — 4 figures printed 87.4 ms × 48 kHz = 4195.2
 *  as "4195 samples" and a 16782.5 table entry as "16780", less precise than
 *  the NEAREST WHOLE column beside it. Tiny or huge values keep fmt. */
export function fmtSamples(x: number, sig = 4): string {
  if (!Number.isFinite(x)) return '—';
  const s = snapWhole(x);
  if (Number.isInteger(s) && Math.abs(s) < 1e7) return String(s);
  if (Math.abs(x) < 1 || Math.abs(x) >= 1e7) return fmt(x, sig);
  const a = fmt(x, sig);
  const b = x.toFixed(2).replace(/\.?0+$/, '');
  return a.length >= b.length ? a : b;
}

/** Format a whole-number count for interpolation into text/steps/labels —
 *  '—' for a non-finite value, same convention as fmt(). Use this instead of
 *  `${Math.round(x)}` / `${x}` so a zero input never prints NaN/Infinity. */
export function fmtInt(x: number): string {
  return Number.isFinite(x) ? String(Math.round(x)) : '—';
}

/** Speed of sound in dry air from temperature (°C): the ideal-gas model
 *  c = 331.3·√(1 + T/273.15) m/s (331.3 m/s at 0 °C; 343.2 m/s at 20 °C). */
export function speedOfSoundAir(tempC: number): number {
  return 331.3 * Math.sqrt(1 + tempC / 273.15);
}

/**
 * The 0 dBu reference voltage: √0.6 V = 0.774597 V RMS (1 mW into 600 Ω), per
 * AES/IEC. ONE constant for every workspace (calc follow-up, 2026-10-03): Mic
 * Sensitivity used 0.7746 while the Level Converter, Mic Gain and Limiter used
 * the rounded 0.775 — two workspaces disagreed about the same voltage.
 */
export const DBU_REF_V = Math.sqrt(0.6);
/**
 * The 0 dB SPL reference pressure: 20 µPa. 94 dB SPL is 20 µPa·10^(94/20) =
 * 1.0024 Pa — "about 1 Pa", not exactly; 1 Pa itself is 93.98 dB SPL. Every
 * SPL ↔ pascal conversion uses this one constant (calc follow-up, 2026-10-03:
 * Mic Gain treated 94 dB SPL as exactly 1 Pa, Mic Sensitivity did not).
 */
export const P_REF_PA = 2e-5;
/** The SPL of exactly 1 Pa: 20·log10(1 Pa / 20 µPa) = 93.979 dB SPL. */
export const SPL_OF_1_PA = 20 * Math.log10(1 / P_REF_PA);

/**
 * The loudest sound air can carry (D53, audit R2 2026-10-23): about 194 dB SPL
 * at sea-level pressure — an RMS pressure of one atmosphere (20 µPa ·
 * 10^(194/20) ≈ 100 kPa); past it the rarefaction would need a pressure below
 * zero. A typed or computed level above it is refused in words, never printed
 * (a calculator once showed "210.1 dB SPL" and "1.000e8 dB SPL").
 */
export const SPL_MAX_AIR_DB = 194;
export const SPL_CEILING_WHY =
  'Sound in air at normal pressure cannot get louder than about 194 dB SPL — past that the pressure swing would have to dip below zero.';
/** True when a level is past the ceiling of air (or not a number at all). */
export function overAirCeiling(db: number): boolean {
  return !(db <= SPL_MAX_AIR_DB);
}
/** Field declaration for an SPL INPUT: refused above the ceiling of air. Only
 *  the ceiling is a physical limit, so the floor is left open. */
export const SPL_FIELD_RANGE = {
  range: [-Infinity, SPL_MAX_AIR_DB] as const,
  rangeMsg: `${SPL_CEILING_WHY} Check the level you entered.`,
};
/**
 * Owner-approved input limits (2026-11-05, report item 3, D53). A value outside
 * its span is refused in words by the function's `refuse`, never printed: a
 * 500 dB limiter margin printed "-500.75 dBu", a mic at −1000 dB SPL "-1137 dBV"
 * and a Q of 0.0001 "26.6 octaves". The SPL floor is a working limit, not a
 * physical one, so SPL_FIELD_RANGE keeps its open floor for the
 * fields handled by splSafety.ts refuse rules.
 */
/** Field declaration for an SPL input that also has the −20 dB working floor. */
export const SPL_INPUT_RANGE = {
  range: [-20, SPL_MAX_AIR_DB] as const,
  rangeMsg: 'Sound levels here run from −20 to 194 dB SPL. Check the level you entered.',
};
export const CALC_LIMITS = {
  splDb: [-20, SPL_MAX_AIR_DB],
  limiterMarginDb: [0, 60],
  compGainReductionDb: [0, 60],
  /** A compressor level, typed or solved (owner 2026-10-23 item 7, audit decision 24). */
  compLevelDb: [-150, 30],
  /** Amplifier voltage gain: spec sheets run 26–44 dB (audit decision 24). */
  ampGainDb: [0, 100],
  q: [0.1, 100],
  /** 70 V / 100 V line HEADROOM (rulings fix 2026-12-02, toddler H1). Real
   *  constant-voltage design keeps about 1 dB (load the amp to ≈ 80 %), up to
   *  about 3 dB (≈ 50 %) for loud music with big peaks. 10 dB already asks for
   *  an amplifier ten times the speaker load (10 % loading) — past any real
   *  design — while 40 dB asked for 10,000× and ≈ 3,083 dB printed "— W". */
  cvHeadroomDb: [0, 10],
  /** Network-audio BIT DEPTH on the wire (rulings fix 2026-12-02, toddler H4):
   *  RTP audio formats run from L8 (8-bit) to L24 (AES67), and Dante / AVB
   *  carry 16, 24 or 32 bits. Nothing on an audio network carries more than
   *  32 bits a sample, so 91 bits is a typing slip, not a format. */
  netBitDepth: [8, 32],
} as const;
export const CV_HEADROOM_OUTSIDE_LIMIT =
  'HEADROOM must be from 0 to 10 dB. 10 dB already asks for an amplifier ten times the speaker load, and most 70 V systems keep about 1 to 3 dB. Check the headroom you entered.';
export const NET_BIT_DEPTH_OUTSIDE_LIMIT =
  'BIT DEPTH must be from 8 to 32 bits. Audio networks carry 16, 24 or 32 bits per sample, and 24 is the usual choice. Check the bit depth you entered.';
/** True when a value sits outside a limit (or is not a number at all). */
export function outsideLimit(x: number, limit: readonly [number, number]): boolean {
  return !(x >= limit[0] && x <= limit[1]);
}
/** True when a level is under the SPL floor (or not a number at all). */
export function underSplFloor(db: number): boolean {
  return !(db >= CALC_LIMITS.splDb[0]);
}
export const SPL_FLOOR_WHY =
  'Sound levels here run from −20 to 194 dB SPL. Only a few of the quietest test rooms ever built get down to about −20 dB, so a lower level is almost certainly a typing mistake.';
export const LIMITER_MARGIN_OUTSIDE_LIMIT =
  'SAFETY MARGIN must be from 0 to 60 dB. 60 dB down is one thousandth of the speaker’s rated voltage, far past any real protection margin. Check the margin you entered.';
export const COMP_GR_OUTSIDE_LIMIT =
  'TARGET GAIN REDUCTION must be from 0 to 60 dB. 60 dB of reduction leaves one thousandth of the input’s voltage, far past any real compressor setting. Check the amount you entered.';
export const COMP_THRESHOLD_BELOW_FLOOR =
  'No real threshold gives that much gain reduction at this ratio: the answer falls below −150 dBFS, lower than any real signal level. Raise the ratio, or ask for less gain reduction.';
export const AMP_GAIN_OUTSIDE_LIMIT =
  'AMPLIFIER VOLTAGE GAIN must be from 0 to 100 dB. Power amps sit around 26 to 44 dB, so a figure outside 0 to 100 dB is not a real spec. Check the gain you entered.';
export const Q_OUTSIDE_LIMIT =
  'Q must be from 0.1 to 100. That runs from a band several octaves wide to a very narrow notch. Check the Q you entered.';
/** Absolute zero: no air, no speed of sound, at or below it (D53). The
 *  dry-air model is a classroom model; only this floor is a physical limit. */
export const ABS_ZERO_C = -273.15;
/** The span of working air (owner decision 2026-10-23, item 7): −40…60 °C.
 *  Absolute zero is only the physical floor (c = 331.3·√(1 + T/273.15) reaches
 *  0 there); no room, stage or field anyone works in comes near either end of
 *  the open range — a typed 20,000,000 °C printed "89650 m/s". */
export const AIR_TEMP_MIN_C = -40;
export const AIR_TEMP_MAX_C = 60;
/** Field declaration for every AIR TEMPERATURE input: refused in words outside
 *  −40…60 °C (D53), never turned into a speed of sound. */
export const AIR_TEMP_FIELD = {
  range: [AIR_TEMP_MIN_C, AIR_TEMP_MAX_C] as const,
  rangeMsg:
    'AIR TEMPERATURE must be from −40 to 60 °C (−40 to 140 °F) — the range of air temperatures you can work in. Check the temperature you entered.',
};

/** Microphone sensitivity span (owner decision 2026-10-23, item 7): 0.05 to
 *  200 mV/Pa covers every real microphone, ribbon to hottest condenser. One
 *  declaration for every mV/Pa field, so Mic Sensitivity and Mic Output & Preamp
 *  Gain refuse the same entry (a 2,000,000 mV/Pa mic printed "2005 V"). */
export const MIC_SENS_MIN_MVPA = 0.05;
export const MIC_SENS_MAX_MVPA = 200;
export const MIC_SENS_FIELD = (name: string) => ({
  range: [MIC_SENS_MIN_MVPA, MIC_SENS_MAX_MVPA] as const,
  rangeMsg: `${name} must be from 0.05 to 200 mV/Pa — almost every microphone sits inside that span (most dynamics about 1–3, most condensers about 5–40). Check the spec sheet value.`,
});
/** The same span in dBV/Pa (20·log10(mV/Pa ÷ 1000)): about −86 to −14 dBV/Pa. */
export const MIC_SENS_DBV_FIELD = {
  range: [20 * Math.log10(MIC_SENS_MIN_MVPA / 1000), 20 * Math.log10(MIC_SENS_MAX_MVPA / 1000)] as const,
  rangeMsg:
    'SENSITIVITY (dBV/Pa) must be from about −86 to −14 dBV/Pa (0.05 to 200 mV/Pa) — almost every microphone sits inside that span. Check the spec sheet value.',
};

// ── Shared physical constants (calc accuracy audit, 2026-10-04) ───────────
// Each lived as a rounded literal in one or more workspaces. One place, full
// precision, with its source — so two calculators never disagree about the
// same wire, the same air or the same watt.

/** Annealed copper resistivity at 20 °C: 1/58 Ω·mm²/m = 1.72414×10⁻⁸ Ω·m —
 *  the International Annealed Copper Standard (IEC 60028; ASTM B193). */
export const RHO_CU_20C = 1 / 58e6;
/** Copper's temperature coefficient of resistance at 20 °C: 0.00393 per °C
 *  (IACS annealed copper, IEC 60028). R(T) = R₂₀·(1 + α·(T − 20)). */
export const ALPHA_CU_20C = 0.00393;
/** The conductor-temperature span the linear copper model is used over here
 *  (−40 °C to 150 °C — beyond the 90 °C rating of common building wire). */
export const CU_TEMP_RANGE: readonly [number, number] = [-40, 150];
/** Copper resistivity at a conductor temperature (°C), linear model. */
export function rhoCopper(tempC: number): number {
  return RHO_CU_20C * (1 + ALPHA_CU_20C * (tempC - 20));
}
/** AWG → conductor diameter (m): d = 0.127 mm × 92^((36 − n)/39) (ASTM B258).
 *  n = −1, −2, −3 are 2/0, 3/0, 4/0. */
export function awgDiameterM(awg: number): number {
  return (0.127 * Math.pow(92, (36 - awg) / 39)) / 1000;
}
/** AWG → conductor cross-section (m²), solid round conductor. */
export function awgAreaM2(awg: number): number {
  const d = awgDiameterM(awg);
  return (Math.PI * d * d) / 4;
}
/** Resistance per metre of ONE copper conductor of a gauge at a temperature. */
export function copperOhmPerM(awg: number, tempC = 20): number {
  return rhoCopper(tempC) / awgAreaM2(awg);
}

/** 1 W = 3.412 141 63 BTU(IT)/h (1 BTU_IT = 1055.055 852 62 J; NIST SP 811). */
export const BTU_PER_HR_PER_W = 3600 / 1055.05585262;

/** Density of dry air at 20 °C and 101.325 kPa: p/(R·T) = 101325/(287.05·293.15)
 *  = 1.2041 kg/m³ (ISO 2533 gas constant). */
export const RHO_AIR_20C = 101325 / (287.05 * 293.15);

/** Sabine's metric constant, 0.161 s/m — 24·ln(10)/c for air at about 20 °C
 *  (24·ln10 ÷ 343.2 = 0.1610). The published value every Sabine/Eyring form
 *  here uses (ISO 3382-2 writes it 55.3/c). */
export const SABINE_K = 0.161;

/** Quantization: 20·log10(2) = 6.0206 dB per bit, and 10·log10(3/2) = 1.7609 dB
 *  for a full-scale sine against uniform quantization noise (q²/12). */
export const DB_PER_BIT = 20 * Math.log10(2);
export const FULL_SCALE_SINE_DB = 10 * Math.log10(1.5);

/** Where a space-like separator (space, _, no-break spaces, ') may stand in a
 *  number: between three-digit groups of the whole part (first group 1–3
 *  digits, never led by 0 — "0 500" is no grouped number), or between
 *  three-digit groups of the fraction counted from the point (ISO 80000:
 *  "0.000 001"). Anything else is refused by parseQuantity. */
const SPACE_SEP = "[\\s_\\u00a0\\u202f']";
const SPACE_SEP_ANY = new RegExp(SPACE_SEP);
const GROUPED_BY_SPACES = new RegExp(
  `^[+-]?(?:[1-9]\\d{0,2}(?:${SPACE_SEP}\\d{3})+|\\d*)(?:[.,](?:(?:\\d{3}${SPACE_SEP})+\\d{1,3}|\\d*))?(?:[eE][+-]?\\d+)?$`,
);

/**
 * Parse ONE typed quantity, strictly. Returns null for anything it cannot read
 * with certainty — the caller then shows no result at all.
 *
 * ── WHY THIS IS NOT `parseFloat` (2026-09-17, bug-hunt pass 2) ────────────
 *
 * Every calculator field ran through `parseFloat`, which stops at the first
 * character it does not understand and returns what it has. So a user typing a
 * resistance the way people write resistances — `10,000` — got **10 ohms**, and
 * the RC cutoff came back a thousand times wrong with nothing on screen to
 * suggest it. `12k`, `47 uF` and `1 234` failed the same way, each silently.
 *
 * These calculators are the owner's stated SOURCE OF TRUTH, used in the field
 * around high voltage and rigging loads. A wrong answer delivered confidently is
 * the worst thing this code can do, and it is strictly worse than no answer.
 * So: read what is unambiguous, and refuse everything else.
 *
 *   "10,000"      → 10000    grouping, the separator is followed by three digits
 *   "1,234,567.8" → 1234567.8  grouping plus a decimal point
 *   "1.234,5"     → 1234.5   the LAST separator is the decimal one
 *   "10.5"        → 10.5
 *   "-3e-4"       → -0.0003
 *   "10,5"        → null     decimal comma or a typo'd group? do not guess
 *   "0,500"       → null     a decimal comma (0.5) — never a thousands group
 *   "12abc"       → null     parseFloat said 12
 *   "10 000"      → 10000    a space / _ / ' that is REAL grouping (three digits)
 *   "5'10"        → null     5 ft 10 in? 510? do not guess (hunt 11)
 *   ""            → null
 */
export function parseQuantity(raw: string): number | null {
  // Spaces, underscores, narrow no-break spaces and the Swiss apostrophe are all
  // used as grouping separators by real keyboards and real paste sources — but
  // only as REAL grouping, three digits a group, exactly as the comma rule below
  // demands (calc hunt 11, 2026-10-04). Stripped wherever they stood, "5'10"
  // (five feet ten, as people write a height or a distance) came back as 510,
  // and "1 5" or "12 34" as 15 and 1234 — a confident wrong number with nothing
  // on screen to say so. Leading/trailing blanks are only padding.
  const trimmed = raw.trim();
  if (SPACE_SEP_ANY.test(trimmed) && !GROUPED_BY_SPACES.test(trimmed)) return null;
  const t = trimmed.replace(/[\s_\u00a0\u202f']/g, '');
  if (t === '') return null;

  const dots = (t.match(/\./g) ?? []).length;
  const commas = (t.match(/,/g) ?? []).length;
  let normalised = t;

  if (dots > 0 && commas > 0) {
    // Both present: whichever comes LAST is the decimal separator.
    const decimal = t.lastIndexOf('.') > t.lastIndexOf(',') ? '.' : ',';
    const grouping = decimal === '.' ? ',' : '.';
    if ((decimal === '.' ? dots : commas) > 1) return null; // two decimal points
    // The grouping must be REAL grouping (three digits per group), exactly as
    // the commas-only branch demands — otherwise a typo like `1,5.3` or
    // `10,00.5` had its comma stripped and came back as 15.3 / 1000.5.
    const g = grouping === '.' ? '\\.' : ',';
    const d = decimal === '.' ? '\\.' : ',';
    // First group [1-9]: a group cannot lead with 0 (see the commas-only branch).
    if (!new RegExp(`^[+-]?[1-9]\\d{0,2}(${g}\\d{3})+${d}\\d*([eE][+-]?\\d+)?$`).test(t)) return null;
    normalised = t.split(grouping).join('');
    if (decimal === ',') normalised = normalised.replace(',', '.');
  } else if (commas > 0) {
    // Commas only. Grouping if EVERY comma is followed by exactly three digits;
    // otherwise it is a decimal comma or a typo, and both are ambiguous here.
    // The FIRST group may not start with 0 (full-app run 1, 2026-10-01): no
    // grouped number is written "0,500", but a decimal-comma user writes 0.5
    // exactly that way — and `\d{1,3}` read it as 500, a silent 1000× error.
    const groupsOk = /^[+-]?[1-9]\d{0,2}(,\d{3})+$/.test(t);
    if (!groupsOk) return null;
    normalised = t.split(',').join('');
  } else if (dots > 1) {
    return null;
  }

  // Nothing but a number may remain — this is what rejects `12abc`, `47uF` and
  // a lone `-` or `.`, all of which `parseFloat` was happy to interpret.
  if (!/^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/.test(normalised)) return null;

  const n = Number(normalised);
  return Number.isFinite(n) ? n : null;
}

/**
 * A list field, e.g. several distances to average.
 *
 * Separators are commas, semicolons and whitespace — so a GROUPED number cannot
 * be written here, and `parseQuantity` is applied per token with that in mind.
 * A token that does not parse makes the whole list invalid rather than being
 * dropped: silently discarding one of five measurements changes the answer and
 * says nothing.
 */
export function parseList(raw: string): number[] {
  if (listProblem(raw) !== null) return [];
  const tokens = raw.split(/[,;\s]+/).filter((t) => t !== '');
  const out: number[] = [];
  for (const t of tokens) {
    const n = parseQuantity(t);
    if (n === null) return [];
    out.push(n);
  }
  return out;
}

/**
 * A digit, a comma, then EXACTLY three digits — "1,000". In a list the comma is
 * a separator, so "1,000, 4,700" was read as [1, 0, 4, 700] with nothing said
 * (calc follow-up, 2026-10-03). It could be one thousand or the two values 1
 * and 0, so it is refused rather than guessed.
 *
 * Hunt 7 (2026-10-03): the refusal also caught plain lists typed without
 * spaces — "85,94,100" (dose levels) or "240,120,60" (minutes) — and told the
 * learner to "leave out thousands commas" they never typed, so the remedy did
 * not apply. The message now names both readings and says how to write the
 * list. And a group right after a DECIMAL point ("20.5,100") is no thousands
 * group (grouping comes before the point), so it is read as two values.
 */
const LIST_THOUSANDS_GROUP = /(?:^|[^\d.])(\d+,\d{3})(?!\d)/;
export const LIST_THOUSANDS_MSG =
  'In a list a comma separates the values, so put a space after each one (85, 94, 100) and leave out thousands commas (write 1000, 4700).';

/**
 * WHY a list field cannot be read, or null when it can (an empty field is not
 * a problem — it is just not filled in yet). The field row shows this sentence,
 * naming the token, so a refused list is never a silent one.
 */
export function listProblem(raw: string): string | null {
  const grouped = raw.match(LIST_THOUSANDS_GROUP);
  if (grouped) {
    const g = grouped[1]!;
    const [a, b] = g.split(',');
    return `“${g}” could be one number (${a}${b}) or two (${a} and ${parseQuantity(b ?? '') ?? b}). ${LIST_THOUSANDS_MSG}`;
  }
  for (const t of raw.split(/[,;\s]+/)) {
    if (t !== '' && parseQuantity(t) === null) {
      return `Check “${t}” — enter numbers only, separated by commas.`;
    }
  }
  return null;
}

/**
 * Quantities that cannot physically be negative (owner 2026-09-30: "fix the
 * neg results to show error"). A negative frequency, time, distance, power,
 * impedance… is not an input the formulas can answer honestly — f = −100 Hz
 * used to give a confident T = −10 ms. Levels (dB, SPL, sensitivity), voltage,
 * current, temperature, angle, cents, ratios, percentages and plain numbers
 * CAN be negative and are left alone.
 */
export const NON_NEGATIVE_KINDS: ReadonlySet<QuantityKind> = new Set<QuantityKind>([
  'frequency', 'time', 'length', 'speed', 'power', 'impedance', 'area', 'volume',
  'bpm', 'samples', 'samplerate', 'bitdepth', 'datasize', 'datarate',
]);
export const NEGATIVE_MSG = 'Can’t be negative.';
/** A SAVED PROJECT value that no calculator could ever take (rulings fix
 *  2026-12-02, toddler H2): a negative length, power, impedance, frequency or
 *  time (the never-negative kinds above), or a temperature below absolute
 *  zero. `base` is in the kind's BASE unit (m, W, Ω, Hz, s, °C). Returns the
 *  sentence to show, or null. A signed kind (an SPL, a voltage, a percent, a
 *  dB sensitivity) and the catch-all 'number' (it also holds LUFS) take a
 *  negative, so they are never refused. */
export function projectValueProblem(kind: QuantityKind, base: number): string | null {
  if (!Number.isFinite(base)) return null;
  if (NON_NEGATIVE_KINDS.has(kind) && base < 0) return NEGATIVE_MSG;
  if (kind === 'temperature' && base < ABS_ZERO_C) return 'Can’t be colder than absolute zero (−273.15 °C, −459.67 °F).';
  return null;
}
/** True when this field can never hold a negative — by its kind, or by its own
 *  `nonNegative` flag (a µF capacitance or a channel count rides the signed
 *  'number' kind, so the kind alone let −1 µF compute a negative cutoff). */
export function isNonNegativeField(f: Pick<FieldDef, 'quantity' | 'nonNegative'>): boolean {
  return NON_NEGATIVE_KINDS.has(f.quantity) || f.nonNegative === true;
}
/**
 * Unit tags written into a label or field name — "LEVEL (dBV)", "PANEL MASS
 * (kg/m²)", "CAPACITANCE (µF)". Two kinds are catch-alls whose ONE display unit
 * cannot tell them apart: 'number' (µF, kg/m², ppm, LUFS, mV/Pa … and plain
 * counts) and 'db' (dBu, dBV and relative dB). The chain used to match on the
 * kind alone, so a panel mass filled a capacitance and a dBV result filled a dBu
 * field — a silent 2.2 dB error in a lab that teaches exactly that difference.
 * Order matters: compound units are matched (and removed) before their parts.
 */
const UNIT_TAGS: [string, RegExp][] = [
  ['dBV/Pa', /dBV\/Pa/g],
  ['mV/Pa', /mV\/Pa/g],
  ['dBFS', /\bdBFS\b/g],
  ['dBTP', /\bdBTP\b/g],
  ['dBu', /\bdBu\b/g],
  ['dBV', /\bdBV\b/g],
  ['dBm', /\bdBm\b/g],
  ['LUFS', /\bLUFS\b/g],
  ['LU', /\bLU\b/g],
  ['µF', /µF/g],
  ['mH', /\bmH\b/g],
  ['kg/m²', /kg\/m²/g],
  ['lb/ft²', /lb\/ft²/g],
  ['MHz', /MHz/g],
  ['ppm', /\bppm\b/g],
  ['°F', /°F/g],
  ['AWG', /\bAWG\b/g],
  ['fps', /\bfps\b/g],
  ['rad/s', /rad\/s/g],
  ['BTU/hr', /BTU\/hr/g],
  ['mm²', /mm²/g],
  ['cm³', /cm³/g],
];
export function unitTags(text: string): string[] {
  // "IF THIS IS dBu → in dBV" is a dBV value: only the result side counts.
  let t = text.includes('→') ? text.slice(text.lastIndexOf('→') + 1) : text;
  const out: string[] = [];
  for (const [tag, re] of UNIT_TAGS) {
    if (t.search(re) >= 0) {
      out.push(tag);
      t = t.replace(re, ' ');
    }
  }
  return out;
}

/** Level references a 'db' answer may name in its label. */
const LEVEL_REFS: ReadonlySet<string> = new Set(['dBu', 'dBV', 'dBFS', 'dBTP', 'dBm', 'LUFS', 'LU', 'dBV/Pa']);

/**
 * The unit a one-unit 'db' or 'number' answer prints when its LABEL names one:
 * "SAME LEVEL IN dBV" prints dBV, "OUTPUT LEVEL (dBu)" dBu, "CAPACITOR (µF)" µF —
 * never a bare "dB" beside a dBV level, or no unit at all (beginner audit
 * 2026-11-14: "SAME LEVEL IN dBV 1.782 dB"). The value is unchanged; a label
 * with no tag, or two, keeps the kind's own unit. Compressor Math works in dBFS
 * (its fields' help says so): its level answers carry that in their meaning.
 */
export function namedOutputUnit(o: { label: string; quantity: string; meaning?: string }): string | null {
  if (o.quantity !== 'db' && o.quantity !== 'number') return null;
  if (o.quantity === 'db' && (o.meaning === 'db:dbfs-level' || o.meaning === 'db:comp-threshold')) return 'dBFS';
  const tags = unitTags(o.label);
  if (tags.length !== 1) return null;
  if (o.quantity === 'db' && !LEVEL_REFS.has(tags[0])) return null;
  // A level reference is the answer's unit only where the label STATES it —
  // "(dBu)", "IN dBV" — never where it names the reference as context: the
  // headroom "SAMPLE-PEAK HEADROOM TO 0 dBFS" (0 − peak, a difference) read
  // "3 dBFS", a level ABOVE full scale (calc audit R2 K03, owner GO 2026-11-27).
  if (LEVEL_REFS.has(tags[0]) && !statesUnit(o.label, tags[0])) return null;
  return tags[0];
}
/** Does `label` state `tag` as its answer's unit: inside parentheses
 *  ("THRESHOLD (dBu)") or after IN ("SAME LEVEL IN dBV", "… → in dBV")? Only
 *  the result side of an arrow counts, as in `unitTags`. */
function statesUnit(label: string, tag: string): boolean {
  const t = label.includes('→') ? label.slice(label.lastIndexOf('→') + 1) : label;
  const u = tag.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
  return new RegExp(`\\([^)]*(?<![A-Za-z])${u}(?![A-Za-z])[^)]*\\)|\\b[Ii][Nn]\\s+${u}(?![A-Za-z])`).test(t);
}
/**
 * The KIND + UNIT rule: may a value (`label`, `quantity`) fill `field` as far
 * as its kind and unit go? The kinds must match. On 'db', two NAMED references
 * must agree (dBV never fills dBu; an unnamed relative dB still fits either
 * way). On 'number', the unit tags must be identical — a kg/m² or a dBV/Pa
 * never fills a µF or a plain count, and a plain count never fills a named unit.
 * Alone it is the offer rule only for a SAVED PROJECT value, whose meaning the
 * learner gave it by name; a computed answer must also pass `chainFits`.
 */
export function unitFits(label: string, quantity: QuantityKind, field: Pick<FieldDef, 'name' | 'quantity'>): boolean {
  if (quantity !== field.quantity || quantity === 'list') return false;
  if (quantity !== 'db' && quantity !== 'number') return true;
  const a = unitTags(label);
  const b = unitTags(field.name);
  const shared = a.some((x) => b.includes(x));
  if (quantity === 'db') return a.length === 0 || b.length === 0 || shared;
  return (a.length === 0 && b.length === 0) || shared;
}
/**
 * A field whose units are ONLY alias units (the dose EXPOSURE LEVEL takes dBA
 * and nothing else): those unit ids; else null.
 */
export function aliasOnlyUnits(f: Pick<FieldDef, 'quantity' | 'unitIds'>): readonly string[] | null {
  const ids = f.unitIds ?? [];
  if (ids.length === 0) return null;
  const all = QUANTITIES[f.quantity];
  return ids.every((id) => all.find((u) => u.id === id)?.alias === true) ? ids : null;
}
/**
 * May a value in unit `unitId` (undefined: the kind's own plain unit, as every
 * saved project value and most answers are) be OFFERED to `f`? An alias-only
 * field takes only a value in its own alias unit: a plain dB SPL, saved or
 * computed, is never offered to a dBA-only input, where it would be read as
 * A-weighted (calc audit R2 K11 follow-up F2, owner GO 2026-11-28). Every
 * other field: always (the kind + unit + meaning rules still apply).
 */
export function aliasUnitFits(unitId: string | undefined, f: Pick<FieldDef, 'quantity' | 'unitIds'>): boolean {
  const only = aliasOnlyUnits(f);
  return only === null || (unitId !== undefined && only.includes(unitId));
}
/**
 * D41 (bugs #28/#30, owner-approved 2026-11-01): kinds where the kind alone
 * says what a value means — every value of the kind is the same physical
 * thing in this lab (a tempo is a tempo, a sample rate a sample rate). Only
 * here may an UNTAGGED answer or input fall back to the kind + unit rule. Every
 * other kind holds different things under one unit: a speaker-to-listener
 * distance and a cable run, a voltage drop and a supply voltage, an SPL and a
 * dBu level. Add a kind only when that is true of every field and answer.
 */
export const SAFE_UNTAGGED_KINDS: ReadonlySet<QuantityKind> = new Set<QuantityKind>(['bpm', 'samplerate', 'bitdepth', 'sensitivity']);
/** Does the answer's `meaning` satisfy the input's accepted tag(s)? A tag
 *  takes itself and its sub-tags: 'time:latency' takes 'time:latency:buffer';
 *  'time:latency:processing' does not take 'time:latency:buffer'. */
export function meaningMatches(meaning: string, accepts: string | readonly string[]): boolean {
  const list: readonly string[] = typeof accepts === 'string' ? [accepts] : accepts;
  return list.some((a) => meaning === a || meaning.startsWith(a + ':'));
}
/**
 * May a computed answer (`label`, `quantity`, `meaning`) be offered as ⤵ USE
 * on `field` — a later workflow step's input, or an input taking a SENT value?
 * The kind and unit must fit (`unitFits`) AND the MEANING must match: where
 * both carry a tag, the field's tag must take the answer's; where either has
 * none, only a SAFE_UNTAGGED_KINDS kind falls back to the kind + unit rule.
 * So a speaker-to-listener distance never fills a cable length, a voltage drop
 * never fills a supply voltage, and an absorption total never fills a panel's
 * area — each used to be offered, and each gave a confident wrong figure.
 */
export function chainFits(
  label: string,
  quantity: QuantityKind,
  field: Pick<FieldDef, 'name' | 'quantity' | 'meaning'>,
  meaning?: string,
): boolean {
  if (!unitFits(label, quantity, field)) return false;
  if (meaning && field.meaning) return meaningMatches(meaning, field.meaning);
  return SAFE_UNTAGGED_KINDS.has(quantity);
}
type ChainNumOut = Extract<OutputVal, { value: number }>;

/** D41 follow-up (J5c), for CalcWorkflowRunScreen: the answer a saved live
 *  import points at, from the steps computed so far, and whether it may fill `f` — the same unit AND meaning rule as the ⤵ USE
 *  offer (chainFits, D41). null: no answer to judge yet (the upstream step is
 *  incomplete or refused) — the field reads honestly empty, no reason given. */
export function liveImport(
  out: readonly ({ result: { refused?: boolean; outputs: OutputVal[] }; carried?: Record<string, ChainNumOut> } | undefined)[],
  src: Extract<ValueSource, { kind: 'prior-step' }>,
  f: Pick<FieldDef, 'name' | 'quantity' | 'meaning'>,
): { o: ChainNumOut; fits: boolean } | null {
  // A carried INPUT (fix-first 15, 2026-11-25): that step's own value, as
  // typed or carried there — read even when its answer is refused (the value
  // the learner entered is still the value). Kind and unit must still fit.
  if (src.inputKey != null) {
    const c = out[src.stepIndex]?.carried?.[src.inputKey];
    if (!c) return null;
    return { o: c, fits: c.quantity === f.quantity && unitFits(c.label, c.quantity, f) };
  }
  // A REFUSED upstream step has no answer to pass on (owner 2026-10-03,
  // "do 1"): a figure printed beside the refusal is not this step's input.
  const up0 = out[src.stepIndex];
  const up = up0?.result.refused ? undefined : up0;
  const isNum = (x: OutputVal | undefined): x is ChainNumOut => !!x && 'value' in x;
  // By label; else by position when the label carries an input that has since
  // changed (see ValueSource.outputIndex).
  let o = up?.result.outputs.find((x): x is ChainNumOut => isNum(x) && x.label === src.outputLabel);
  if (!o && src.outputIndex != null) {
    const at = up?.result.outputs[src.outputIndex];
    if (isNum(at) && at.chainable !== false) o = at;
  }
  if (!o) return null;
  return { o, fits: chainFits(o.label, o.quantity, f, o.meaning) && o.quantity === f.quantity };
}
/** The first input of `fn` holding an impossible negative, or null. Lists are
 *  checked element by element (a −30 min interval used to REDUCE a noise dose). */
export function negativeInput(
  fn: Pick<CalcFunction, 'inputs'>,
  values: CalcValues,
  fields: Pick<FieldDef, 'key' | 'name' | 'quantity' | 'nonNegative'>[],
): Pick<FieldDef, 'key' | 'name' | 'quantity' | 'nonNegative'> | null {
  for (const key of fn.inputs) {
    const f = fields.find((x) => x.key === key);
    const v = values[key];
    if (!f || !isNonNegativeField(f)) continue;
    if (typeof v === 'number' ? v < 0 : Array.isArray(v) && v.some((x) => x < 0)) return f;
  }
  return null;
}

/** P16 sign class of a field: by its kind, by `nonNegative`, or by `signed`.
 *  null = UNCLASSIFIED — test/patternP16_20261002 fails any such field, so a
 *  new field must say whether a negative is a real value before it ships. */
export type SignClass = 'nonNegative' | 'signed';
export function signClass(f: Pick<FieldDef, 'quantity' | 'nonNegative' | 'signed'>): SignClass | null {
  if (isNonNegativeField(f)) return 'nonNegative';
  if (f.signed === true) return 'signed';
  return null;
}

export const WHOLE_MSG = 'Must be a whole number.';
/** The live field message for an out-of-range entry. */
export function rangeMsg(range: readonly [number, number]): string {
  return `Must be from ${fmt(range[0], 6)} to ${fmt(range[1], 6)}.`;
}
/** The sentence for a 0 in a `positive` field (D53, audit R2 2026-10-23). */
export function positiveMsg(f: Pick<FieldDef, 'name' | 'positive'>): string {
  return typeof f.positive === 'string' ? f.positive : `${f.name} must be above 0.`;
}
/** A value is whole up to float noise (a carried 1023.9999999999999 is 1024). */
const isWholeish = (x: number) => Number.isFinite(x) && Number.isInteger(snapWhole(x));

type DomainField = Pick<FieldDef, 'key' | 'name' | 'quantity' | 'nonNegative' | 'integer' | 'range' | 'rangeMsg' | 'positive'>;
/** The live warning one typed BASE value earns from its field's `integer` /
 *  `range` declaration, or null. (Negatives keep NEGATIVE_MSG — see FieldRow.)
 *  A `positive` field's 0 keeps its own `warn` sentence when it has one. */
export function domainMsg(f: Pick<FieldDef, 'integer' | 'range' | 'rangeMsg' | 'positive' | 'name' | 'warn'>, x: number): string | null {
  if (!Number.isFinite(x)) return null;
  if (f.integer && !isWholeish(x)) return WHOLE_MSG;
  if (f.range && (x < f.range[0] || x > f.range[1])) return f.rangeMsg ?? rangeMsg(f.range);
  if (f.positive && x <= 0 && !(f.warn && f.warn.test(x))) return positiveMsg(f);
  return null;
}
/**
 * P16 — the first input of `fn` that its field's declared domain refuses: a
 * fraction in a whole-number COUNT, or a value outside a RANGED field. Returns
 * the screen sentence ("CHANNELS must be a whole number."), or null. Run AFTER
 * negativeInput (a negative keeps its own, pinned message). Lists are not
 * domain-checked here (their elements are measurements, not counts).
 */
export function domainError(fn: Pick<CalcFunction, 'inputs'>, values: CalcValues, fields: DomainField[]): string | null {
  for (const key of fn.inputs) {
    const f = fields.find((x) => x.key === key);
    const v = values[key];
    if (!f || typeof v !== 'number') continue;
    if (f.integer && !isWholeish(v)) return `${f.name} must be a whole number.`;
    if (f.range && (v < f.range[0] || v > f.range[1])) return f.rangeMsg ?? `${f.name} must be from ${fmt(f.range[0], 6)} to ${fmt(f.range[1], 6)}.`;
    if (f.positive && v <= 0) return positiveMsg(f);
  }
  return null;
}
