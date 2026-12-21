/**
 * The display's height on a phone for Lessons 1 and 8. Pure, zero React: the
 * node tests import it.
 *
 * Owner answer R15 (2026-12-20): under 700 pt of window height these two
 * drawings were about half size and their labels were cut. The rack drops a
 * declared size L to M there and then ignores a lesson's own height, so a
 * short phone declares S and asks for the size L height; the rack's own
 * "window less 350" limit still applies. The reading area under the display
 * keeps SHORT_WELL instead of 96 pt, and the page scrolls a little more.
 */
export const SHORT_PHONE_H = 700;
export const SHORT_GLASS = 250;
export const SHORT_WELL = 48;

export type LessonGlass = { size: 'S' | 'L'; phoneHeight: number | undefined; minWell: number };

export function lessonGlass(winH: number, tall: { share: number; lo: number; hi: number }): LessonGlass {
  if (winH < SHORT_PHONE_H) return { size: 'S', phoneHeight: SHORT_GLASS, minWell: SHORT_WELL };
  if (!(winH >= 760)) return { size: 'L', phoneHeight: undefined, minWell: 96 };
  return { size: 'L', phoneHeight: Math.max(tall.lo, Math.min(tall.hi, Math.round(winH * tall.share))), minWell: 96 };
}
