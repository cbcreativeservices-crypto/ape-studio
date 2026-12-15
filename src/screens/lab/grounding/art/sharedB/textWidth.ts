/**
 * Grounding & Electrical lab — how wide a short CAPITAL label prints, so a
 * layout can decide BEFORE it draws whether a label fits its box (and put it
 * somewhere else, or on two lines, when it does not). Pure, zero React /
 * React Native: the node tests import it directly.
 *
 * The numbers are the Oswald advance widths, in 1/1000 em, for the
 * characters U+0020 … U+005A (space, the usual marks, 0–9, A–Z) and the
 * middle dot. test/pass1b_GR2_20261214.test.ts reads the real font files and
 * fails if a number here is not the font's own. No kerning is counted, so
 * the real line is never wider than the figure given here.
 *
 * Pass-1 redo 2026-12-14 (G-ART2-004, -005, -021).
 */

export type OswaldFace = 'medium' | 'semiBold';

const FIRST = 0x20;
const ADV: Readonly<Record<OswaldFace, readonly number[]>> = {
  medium: [243, 233, 315, 511, 488, 950, 587, 149, 319, 295, 411, 433, 213, 314, 217, 396, 534, 382, 497, 496, 504, 493, 521, 413, 510, 521, 239, 251, 386, 429, 386, 483, 928, 522, 557, 540, 557, 428, 413, 559, 586, 275, 326, 532, 421, 683, 545, 563, 527, 564, 561, 494, 430, 566, 516, 712, 499, 487, 425],
  semiBold: [250, 247, 340, 524, 486, 982, 578, 161, 329, 314, 418, 442, 227, 320, 232, 411, 543, 384, 506, 506, 515, 502, 531, 428, 516, 530, 261, 270, 393, 436, 393, 483, 940, 538, 574, 553, 573, 438, 425, 572, 600, 290, 339, 552, 433, 695, 554, 576, 552, 576, 583, 505, 438, 578, 522, 704, 508, 490, 430],
};
const MIDDLE_DOT: Readonly<Record<OswaldFace, number>> = { medium: 202, semiBold: 215 };
/** A character outside the table (a lower-case letter, say) counts as the widest capital. */
const UNKNOWN = 720;

/** The characters the table covers (the test measures exactly these). */
export const OSWALD_TABLE_CHARS: string = Array.from({ length: ADV.medium.length }, (_, i) => String.fromCharCode(FIRST + i)).join('') + '·';

/** The printed width of `text` in Oswald at `fs` pt with `spacing` pt of
 *  letter spacing after every character (React Native's letterSpacing). */
export function oswaldWidth(text: string, fs: number, spacing = 0, face: OswaldFace = 'medium'): number {
  let units = 0;
  let n = 0;
  for (const ch of text) {
    const cp = ch.codePointAt(0) ?? 0;
    units += ch === '·' ? MIDDLE_DOT[face] : (ADV[face][cp - FIRST] ?? UNKNOWN);
    n++;
  }
  return (units / 1000) * fs + n * spacing;
}

/* ── Barlow Medium: the face of a KEY line (owner answer A7, 2026-12-15) ─── */

/**
 * The KEY strip decides whether a line takes one row or two from the line's
 * width. Its first estimate was half an em a character, which runs 5 to 25 %
 * over the real line, so lines that fit one row were given two and more of
 * the key sat behind MORE (Lesson 7 on a 375 pt wide phone: 4 lines of 14
 * doubled, 1 of them for a reason). These are Barlow Medium's own advance
 * widths, in 1/1000 em, for U+0020 … U+007E and the marks the lesson keys
 * use. test/answers1215_GB_20261215.test.ts reads the font file and fails if
 * a number here is not the font's own. No kerning is counted.
 */
const BARLOW_ADV: readonly number[] = [200, 328, 297, 669, 563, 839, 675, 145, 291, 291, 398, 495, 264, 400, 275, 426, 566, 352, 544, 524, 570, 523, 523, 481, 527, 525, 348, 312, 495, 495, 495, 482, 823, 630, 624, 607, 618, 598, 565, 613, 645, 260, 579, 616, 570, 715, 673, 622, 593, 582, 613, 588, 574, 641, 601, 878, 604, 585, 551, 393, 426, 393, 458, 498, 209, 517, 553, 526, 553, 536, 367, 543, 542, 255, 248, 512, 235, 826, 542, 555, 558, 558, 371, 487, 369, 538, 491, 743, 499, 476, 451, 329, 179, 329, 513];
const BARLOW_MORE: Readonly<Record<string, number>> = {
  '\u00a0': 200,
  '°': 379,
  '±': 495,
  'µ': 548,
  '·': 219,
  '×': 430,
  'Ω': 639,
  '–': 460,
  '—': 676,
  '‘': 163,
  '’': 163,
  '“': 301,
  '”': 301,
  '…': 815,
  '−': 495,
  '≠': 495,
  '≤': 495,
  '≥': 495,
};
/** A character outside the table counts as the widest one in it (W), so an
 *  unknown mark can only make a line look wider, never narrower. */
const BARLOW_UNKNOWN = 878;

/** The characters the Barlow table covers (the test measures exactly these). */
export const BARLOW_TABLE_CHARS: string = Array.from({ length: BARLOW_ADV.length }, (_, i) => String.fromCharCode(FIRST + i)).join('') + Object.keys(BARLOW_MORE).join('');

/** The printed width of `text` in Barlow Medium at `fs` pt (no letter spacing). */
export function barlowMediumWidth(text: string, fs: number): number {
  let units = 0;
  for (const ch of text) units += BARLOW_MORE[ch] ?? BARLOW_ADV[(ch.codePointAt(0) ?? 0) - FIRST] ?? BARLOW_UNKNOWN;
  return (units / 1000) * fs;
}

/** A KEY line's width for the one-row / two-row decision: the real line plus
 *  a tenth of the type size (1 pt at 10 pt) for rounding in the text engine,
 *  so a line called a fit is never cut. */
export const keyLineW = (text: string, fs: number): number => barlowMediumWidth(text, fs) + fs * 0.1;
