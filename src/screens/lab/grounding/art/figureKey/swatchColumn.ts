/**
 * The KEY's swatch column: how wide it must be so that no WORD swatch is cut.
 *
 * Every swatch sits in a 44-wide box (pages/DecisionCards.tsx swatchBox), and a
 * word that fits it is the rule (pass 2, S2-C-008). Two did not: the Safety
 * Inspector's status tags INSPECTED (50.2) and ADDRESSED (53.6). A browser let
 * the word run past the box; a phone gives the word only the box's width, so
 * the Pixel 7 Pro printed "INSPECT" and "ADDRES" (2026-12-15). The column is
 * now as wide as its key's widest word swatch: 44 for every other key, which
 * look exactly as before.
 *
 * Pure (no React): test/pass3_phoneGuide_20261215.test.ts runs it directly.
 */
import { oswaldWidth } from '../sharedB/textWidth.ts';
import type { KeySwatch } from './types';

/** The swatch box's width when no word needs more. */
export const SWATCH_W = 44;
/** Spare room for a wider column: the phone's pixel grid rounds the box and the word separately. */
export const SWATCH_SPARE = 2;

/** The width a word swatch prints at: its word at 9 pt with 0.3 pt letter spacing, its padding and its
 *  border on both sides (the numbers of DecisionCards.tsx swChip / swBox). 0 = not a word swatch. */
export function swatchWordWidth(s: KeySwatch): number {
  if (s.kind === 'chip') return oswaldWidth(s.text, 9, 0.3, 'semiBold') + 2 * 3 + 2 * 1.2;
  if (s.kind === 'box' && s.text) return oswaldWidth(s.text, 9, 0.3, 'medium') + 2 * 2 + 2 * 1.2;
  return 0;
}

/** The swatch column's width for one key. */
export function swatchColumn(swatches: readonly KeySwatch[]): number {
  let w = SWATCH_W;
  for (const s of swatches) {
    const need = swatchWordWidth(s);
    if (need > SWATCH_W) w = Math.max(w, Math.ceil(need) + SWATCH_SPARE);
  }
  return w;
}
