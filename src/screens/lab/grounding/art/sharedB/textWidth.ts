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
