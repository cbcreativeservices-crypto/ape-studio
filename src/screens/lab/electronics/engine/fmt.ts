/**
 * Electronics Workbench Lab — the ONE place a value becomes readout text.
 *
 * PURE, zero React. Node-loadable. Engines keep SI units (volts, amperes,
 * ohms, farads, henries, hertz, seconds, watts); these functions pick the
 * engineering unit a bench instrument would show and round FOR DISPLAY ONLY
 * (spec §5: "Convert and round for display only").
 *
 * Rules:
 *   • A value that is not a finite number is never printed as a number: the
 *     formatter returns '—' (the "no reading" mark), and the caller shows the
 *     engine's refusal message beside it (D53).
 *   • The value is rounded FIRST and the unit chosen for the rounded value.
 *   • Four significant figures at most, trailing zeros trimmed, so the spec's
 *     teaching numbers read cleanly: 707.1 mV, 3.161 V, 1.592 kHz, 6.667 mA,
 *     62.83 Ω. (Below 1 V a voltage is shown in millivolts, as a meter does.)
 *   • The minus sign is U+2212 (−), as the app's readouts use.
 *   • A space between the number and its unit; the unit is never dropped.
 */

export const NO_READING = '—';

/** Round to `sig` significant figures and trim trailing zeros. */
export function sig(x: number, digits = 4): string {
  if (!Number.isFinite(x)) return NO_READING;
  if (x === 0) return '0';
  const s = Number(x.toPrecision(digits)).toString();
  // Number→string can give exponent form for very small / large values.
  const plain = /e/i.test(s) ? Number(s).toFixed(Math.max(0, digits - 1 - Math.floor(Math.log10(Math.abs(x))))) : s;
  return plain.replace('-', '−');
}

/** The value as it will be printed: rounded to `digits` significant figures FIRST, so the unit is chosen for the
 *  rounded value (0.9999987 V prints "1 V", never "1000 mV"; 999.96 Ω prints "1 kΩ", never "1000 Ω"). */
const rounded = (x: number, digits: number): number => Number(x.toPrecision(digits));

/** Volts: µV, mV, V. A zero voltage reads "0 V". */
export function fmtVolts(v: number, digits = 4): string {
  if (!Number.isFinite(v)) return NO_READING;
  if (v === 0) return '0 V';
  v = rounded(v, digits);
  const m = Math.abs(v);
  if (m < 1e-3) return `${sig(v * 1e6, digits)} µV`;
  if (m < 1) return `${sig(v * 1e3, digits)} mV`;
  return `${sig(v, digits)} V`;
}

/**
 * Amperes: µA, mA, A. A zero current reads "0 mA" (the bench's working unit). A bench whose currents are all in
 * microamps passes `zeroUnit: 'µA'`, so its zero does not change unit beside its other readings (review finding
 * EX-C-008, 2026-12-15: Lesson 9's I read 500 µA … 67.67 µA … "0 mA").
 */
export function fmtAmps(a: number, digits = 4, zeroUnit: 'mA' | 'µA' = 'mA'): string {
  if (!Number.isFinite(a)) return NO_READING;
  if (a === 0) return `0 ${zeroUnit}`;
  a = rounded(a, digits);
  const m = Math.abs(a);
  if (m < 1e-3) return `${sig(a * 1e6, digits)} µA`;
  if (m < 1) return `${sig(a * 1e3, digits)} mA`;
  return `${sig(a, digits)} A`;
}

/** Ohms: Ω, kΩ, MΩ. */
export function fmtOhms(r: number, digits = 4): string {
  if (!Number.isFinite(r)) return NO_READING;
  r = rounded(r, digits);
  const m = Math.abs(r);
  if (m < 1000) return `${sig(r, digits)} Ω`;
  if (m < 1e6) return `${sig(r / 1e3, digits)} kΩ`;
  return `${sig(r / 1e6, digits)} MΩ`;
}

/** Watts: µW, mW, W. */
export function fmtWatts(w: number, digits = 4): string {
  if (!Number.isFinite(w)) return NO_READING;
  if (w === 0) return '0 W';
  w = rounded(w, digits);
  const m = Math.abs(w);
  if (m < 1e-3) return `${sig(w * 1e6, digits)} µW`;
  if (m < 1) return `${sig(w * 1e3, digits)} mW`;
  return `${sig(w, digits)} W`;
}

/** Hertz: Hz, kHz, MHz. */
export function fmtHertz(f: number, digits = 4): string {
  if (!Number.isFinite(f)) return NO_READING;
  f = rounded(f, digits);
  const m = Math.abs(f);
  if (m < 1000) return `${sig(f, digits)} Hz`;
  if (m < 1e6) return `${sig(f / 1e3, digits)} kHz`;
  return `${sig(f / 1e6, digits)} MHz`;
}

/** Seconds: µs, ms, s. */
export function fmtSeconds(t: number, digits = 4): string {
  if (!Number.isFinite(t)) return NO_READING;
  if (t === 0) return '0 s';
  t = rounded(t, digits);
  const m = Math.abs(t);
  if (m < 1e-3) return `${sig(t * 1e6, digits)} µs`;
  if (m < 1) return `${sig(t * 1e3, digits)} ms`;
  return `${sig(t, digits)} s`;
}

/** Farads: pF, nF, µF (bench capacitors are never written in whole farads). */
export function fmtFarads(c: number, digits = 4): string {
  if (!Number.isFinite(c)) return NO_READING;
  c = rounded(c, digits);
  const m = Math.abs(c);
  if (m < 1e-9) return `${sig(c * 1e12, digits)} pF`;
  if (m < 1e-6) return `${sig(c * 1e9, digits)} nF`;
  return `${sig(c * 1e6, digits)} µF`;
}

/** Henries: µH, mH, H. */
export function fmtHenries(l: number, digits = 4): string {
  if (!Number.isFinite(l)) return NO_READING;
  l = rounded(l, digits);
  const m = Math.abs(l);
  if (m < 1e-3) return `${sig(l * 1e6, digits)} µH`;
  if (m < 1) return `${sig(l * 1e3, digits)} mH`;
  return `${sig(l, digits)} H`;
}

/** Decibels, two decimals, always signed: "+6.02 dB", "−3.01 dB", "0.00 dB". */
export function fmtDb(db: number): string {
  if (!Number.isFinite(db)) return NO_READING;
  const r = Math.round(db * 100) / 100;
  const body = Math.abs(r).toFixed(2);
  return `${r > 0 ? '+' : r < 0 ? '−' : ''}${body} dB`;
}

/** Degrees of phase, one decimal, signed: "−45.0°", "+45.0°", "0.0°". */
export function fmtDegrees(deg: number): string {
  if (!Number.isFinite(deg)) return NO_READING;
  const r = Math.round(deg * 10) / 10;
  return `${r > 0 ? '+' : r < 0 ? '−' : ''}${Math.abs(r).toFixed(1)}°`;
}

/** A plain ratio ("gain 2", "0.9091"). */
export const fmtRatio = (x: number, digits = 4): string => sig(x, digits);
