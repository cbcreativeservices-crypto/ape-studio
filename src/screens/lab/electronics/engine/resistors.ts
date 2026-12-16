/**
 * Electronics Workbench Lab: resistor markings, power ratings and the E12 value list.
 *
 * Serves Lesson 3 (resistor color code, rating check) and every slider that picks a resistor
 * (Lessons 3, 4, 5). PURE TypeScript, zero React. Node-loadable.
 *
 * (a) FOUR-BAND COLOR CODE: band 1 = first digit, band 2 = second digit, band 3 = multiplier,
 *     band 4 = tolerance.
 *       nominal = (10 × d1 + d2) × multiplier
 *       min = nominal × (1 − tol ÷ 100), max = nominal × (1 + tol ÷ 100)
 *     Digits: black 0, brown 1, red 2, orange 3, yellow 4, green 5, blue 6, violet 7, gray 8,
 *     white 9. Multipliers: black ×1 to white ×10⁹, gold ×0.1, silver ×0.01.
 *     Tolerances: brown 1 %, red 2 %, green 0.5 %, blue 0.25 %, violet 0.1 %, gray 0.05 %,
 *     gold 5 %, silver 10 %.
 *     REFUSED: an unknown color; gold or silver as a digit; black as the first digit (a value
 *     never starts with a zero); a tolerance color with no tolerance meaning.
 *     Every band has a word label (BAND_COLORS[].label), so a page never relies on color alone.
 * (b) RATING CHECK: ratio = power ÷ rated power. Over 1 = 'over' (the part is rejected).
 *     1 or less = 'within' its NOMINAL rating only: a real part's rating falls as it gets hotter
 *     (derating), and the maker's data sheet decides how far below the rating to run it. This
 *     model gives no universal margin (spec §6 Lesson 3).
 * (c) E12 VALUES from 100 Ω to 100 kΩ (37 values) for sliders.
 *
 * Results are tidy()'d so 1 kΩ ±5 % reads 950 to 1050 Ω exactly.
 */
import { isFiniteNumber, tidy } from '../../grounding/engine/num.ts';
import { fmtOhms, fmtWatts } from './fmt.ts';

export type BandColor =
  | 'black'
  | 'brown'
  | 'red'
  | 'orange'
  | 'yellow'
  | 'green'
  | 'blue'
  | 'violet'
  | 'gray'
  | 'white'
  | 'gold'
  | 'silver';

export type BandColorDef = {
  id: BandColor;
  /** The word shown beside the band (color-independent label). */
  label: string;
  /** Digit value, or null when the color is never a digit (gold, silver). */
  digit: number | null;
  /** Multiplier as a number of ohms per unit. */
  multiplier: number;
  /** Tolerance in percent, or null when the color has no tolerance meaning. */
  tolerancePct: number | null;
};

// Tolerance bands follow the 2016 edition of the color code standard (IEC 60062): orange 0.05 %, yellow 0.02 %,
// gray 0.01 %. Gray 0.05 % was an older maker convention (Comp B F-0013, 2026-12-16; SOURCES.md U12).
export const BAND_COLORS: readonly BandColorDef[] = [
  { id: 'black', label: 'Black', digit: 0, multiplier: 1, tolerancePct: null },
  { id: 'brown', label: 'Brown', digit: 1, multiplier: 10, tolerancePct: 1 },
  { id: 'red', label: 'Red', digit: 2, multiplier: 100, tolerancePct: 2 },
  { id: 'orange', label: 'Orange', digit: 3, multiplier: 1e3, tolerancePct: 0.05 },
  { id: 'yellow', label: 'Yellow', digit: 4, multiplier: 1e4, tolerancePct: 0.02 },
  { id: 'green', label: 'Green', digit: 5, multiplier: 1e5, tolerancePct: 0.5 },
  { id: 'blue', label: 'Blue', digit: 6, multiplier: 1e6, tolerancePct: 0.25 },
  { id: 'violet', label: 'Violet', digit: 7, multiplier: 1e7, tolerancePct: 0.1 },
  { id: 'gray', label: 'Gray', digit: 8, multiplier: 1e8, tolerancePct: 0.01 },
  { id: 'white', label: 'White', digit: 9, multiplier: 1e9, tolerancePct: null },
  { id: 'gold', label: 'Gold', digit: null, multiplier: 0.1, tolerancePct: 5 },
  { id: 'silver', label: 'Silver', digit: null, multiplier: 0.01, tolerancePct: 10 },
];

const BY_ID = new Map(BAND_COLORS.map((c) => [c.id, c]));

export type ColorCodeOk = {
  ok: true;
  bands: [BandColor, BandColor, BandColor, BandColor];
  /** The bands as words, in order: "Brown, Black, Red, Gold". */
  words: string;
  ohms: number;
  tolerancePct: number;
  min: number;
  max: number;
  display: { ohms: string; tolerance: string; min: string; max: string };
};

export type ColorCodeRefusal = {
  ok: false;
  reason: 'unknown_color' | 'not_a_digit' | 'leading_zero' | 'not_a_tolerance';
  /** Which band (1 to 4) the refusal is about. */
  band: 1 | 2 | 3 | 4;
  message: string;
};

export type ColorCodeResult = ColorCodeOk | ColorCodeRefusal;

/** Decodes a four-band resistor, read from the band nearest one end (spec §6 Lesson 3). */
export function decodeFourBand(b1: BandColor, b2: BandColor, b3: BandColor, b4: BandColor): ColorCodeResult {
  const bands = [b1, b2, b3, b4] as const;
  for (let i = 0; i < 4; i++) {
    if (!BY_ID.has(bands[i] as BandColor)) {
      return {
        ok: false,
        reason: 'unknown_color',
        band: (i + 1) as 1 | 2 | 3 | 4,
        message: `Band ${i + 1} is not a color this resistor code uses. Pick one of the listed band colors.`,
      };
    }
  }
  const c = bands.map((b) => BY_ID.get(b)!);
  for (const i of [0, 1] as const) {
    if (c[i]!.digit === null) {
      return {
        ok: false,
        reason: 'not_a_digit',
        band: (i + 1) as 1 | 2,
        message: `${c[i]!.label} is never a digit, so it cannot be band ${i + 1}. ${c[i]!.label} only appears as the multiplier band or the tolerance band.`,
      };
    }
  }
  if (c[0]!.digit === 0) {
    return {
      ok: false,
      reason: 'leading_zero',
      band: 1,
      message:
        'Black is a zero, and a resistor value never starts with a zero. Black in band 1 is a sign the resistor is being read from the wrong end. Read it from the other end: the tolerance band, often gold or silver, is the last band.',
    };
  }
  if (c[3]!.tolerancePct === null) {
    return {
      ok: false,
      reason: 'not_a_tolerance',
      band: 4,
      message: `${c[3]!.label} has no tolerance meaning in band 4. The tolerance band is usually gold, silver, brown or red.`,
    };
  }
  const ohms = tidy((10 * c[0]!.digit! + c[1]!.digit!) * c[2]!.multiplier);
  const tol = c[3]!.tolerancePct!;
  const min = tidy(ohms * (1 - tol / 100));
  const max = tidy(ohms * (1 + tol / 100));
  return {
    ok: true,
    bands: [b1, b2, b3, b4],
    words: c.map((x) => x.label).join(', '),
    ohms,
    tolerancePct: tol,
    min,
    max,
    display: { ohms: fmtOhms(ohms), tolerance: `±${tol} %`, min: fmtOhms(min), max: fmtOhms(max) },
  };
}

export type RatingOk = {
  ok: true;
  verdict: 'over' | 'within';
  /** power ÷ rated power (1 = exactly at the nominal rating). */
  ratio: number;
  message: string;
};

export type RatingRefusal = { ok: false; reason: 'not_a_number' | 'bad_power' | 'bad_rating'; message: string };

export type RatingResult = RatingOk | RatingRefusal;

/** The standing note for every part that is within its nominal rating. */
export const DERATING_NOTE =
  "A real resistor's power rating falls as it gets hotter, so the maker's data sheet decides how far below the rating to run it. There is no single margin that fits every part.";

/** Compares the power a part turns to heat with its nominal power rating. */
export function ratingCheck(powerW: number, ratedW: number): RatingResult {
  if (!isFiniteNumber(powerW) || !isFiniteNumber(ratedW)) {
    return { ok: false, reason: 'not_a_number', message: 'Pick a resistor and a power rating from the listed values.' };
  }
  if (powerW < 0) {
    return { ok: false, reason: 'bad_power', message: 'A resistor turns power into heat, so its power cannot be below 0 W.' };
  }
  if (ratedW <= 0) {
    return { ok: false, reason: 'bad_rating', message: 'A power rating is always above 0 W. Pick a listed rating.' };
  }
  const ratio = tidy(powerW / ratedW);
  const p = fmtWatts(tidy(powerW));
  const r = fmtWatts(tidy(ratedW));
  if (powerW > ratedW) {
    return {
      ok: true,
      verdict: 'over',
      ratio,
      message: `Rejected: this resistor would turn ${p} into heat, more than its ${r} rating. A rating is a limit, not a target. Pick a part rated above ${p}, or a circuit that puts less power in it.`,
    };
  }
  return {
    ok: true,
    verdict: 'within',
    ratio,
    message: `${p} is below this resistor's nominal ${r} rating. ${DERATING_NOTE}`,
  };
}

/** E12 values, 100 Ω to 100 kΩ, ascending (37 values). */
export const E12_OHMS: readonly number[] = (() => {
  const mant = [100, 120, 150, 180, 220, 270, 330, 390, 470, 560, 680, 820];
  const out: number[] = [];
  for (const decade of [1, 10, 100]) for (const m of mant) out.push(m * decade);
  out.push(100000);
  return out;
})();
