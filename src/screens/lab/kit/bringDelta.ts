/**
 * kit/bringDelta — the arithmetic of kit/bringIntoView, kept free of React so
 * a node test can run it.
 */
export type BringWhen = 'ifHidden' | 'always';

/** Where the part's top lands: this far under the top of the page's frame. */
export const BRING_MARGIN = 12;
/** 'ifHidden': a part whose top is already within this share of the frame (from its top) stays where it is. */
export const BRING_VISIBLE_SHARE = 0.45;
/** The wait before measuring: the tap's own layout change (a sheet opening, a debrief closing) has settled. */
export const BRING_SETTLE_MS = 80;

/**
 * How far the page scrolls (0 = it stays). `frameTop` / `frameHeight`: the
 * page's frame; `nodeTop`: the part's top; all measured in the window.
 */
export function bringDelta(frameTop: number, frameHeight: number, nodeTop: number, when: BringWhen): number {
  const rel = nodeTop - frameTop;
  if (when === 'ifHidden' && rel >= 0 && rel <= frameHeight * BRING_VISIBLE_SHARE) return 0;
  const d = rel - BRING_MARGIN;
  return Math.abs(d) < 1 ? 0 : d;
}
