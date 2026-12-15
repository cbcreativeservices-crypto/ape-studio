/**
 * rack/wellChrome: the measured height of everything above the reading well
 * EXCEPT the glass (stage padding, bezel readouts, model note, the HIDE DISPLAY
 * row), which `stage.minWell` uses to size the glass (RackUnit).
 *
 * WHY THIS IS ITS OWN RULE (Pixel 7 Pro, 2026-12-15, Grounding Lesson 1 with
 * its first-visit captions up): the chrome is read as "the well's top minus the
 * glass height", and the glass height is then set FROM that chrome. A phone
 * lays views out on its pixel grid (2.625 px per pt on that Pixel), so the
 * well's top came back as 489.52 with a 329 pt glass and 488.38 with a 328 pt
 * glass: the same chrome read as 161, then 160, then 161… Each reading moved
 * the glass by one point, which changed the next reading, without end: the
 * glass shimmered between two heights and React reported "Maximum update depth
 * exceeded" at the glass-height effect about every 7 seconds. A browser lays
 * out on whole points, so the web preview never showed it.
 *
 * The rule: a reading within ONE point of the chrome already held is the pixel
 * grid, not a change, and is ignored. A real change (captions arriving, a
 * badge wrapping to a second line) is many points.
 *
 * Pure (no imports): test/pass3_phoneGuide_20261215.test.ts runs it directly.
 */

/** A new reading must differ from the held chrome by MORE than this to count. */
export const WELL_CHROME_GRID_PT = 1;

/**
 * The chrome to hold after one layout reading. `wellTop` is the well's top in
 * the rack (as the layout event gives it, not rounded), `glassH` the glass
 * height that layout was made with, `held` the chrome held now (0 = none yet).
 */
export function nextWellChrome(held: number, wellTop: number, glassH: number): number {
  const c = Math.round(wellTop) - glassH;
  if (!(c > 0)) return held;
  if (held > 0 && Math.abs(c - held) <= WELL_CHROME_GRID_PT) return held;
  return c;
}
