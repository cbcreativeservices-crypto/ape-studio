/**
 * Which way a finger's sideways swipe steps: 1 = next (finger went left), -1 = previous, 0 = not a swipe.
 *
 * `taken` = the vertical scroll took the touch before the finger lifted (it does so after about 8 dp up or
 * down), so only the first part of the move is known: a short one that clearly headed sideways counts.
 * Up-and-down reading always heads up or down first, so it never steps (owner 2026-09-30, 2026-12-30).
 */
export const SWIPE_LIFTED_DP = 40;
export const SWIPE_TAKEN_DP = 10;
const SIDEWAYS_RATIO = 1.2;

export function swipeStep(dx: number, dy: number, taken: boolean): 1 | 0 | -1 {
  const across = Math.abs(dx);
  if (across < (taken ? SWIPE_TAKEN_DP : SWIPE_LIFTED_DP) || across < Math.abs(dy) * SIDEWAYS_RATIO) return 0;
  return dx < 0 ? 1 : -1;
}
