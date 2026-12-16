/**
 * wellAnchors — which named parts of a page live INSIDE a Rack Unit's reading well.
 *
 * A part of the reading area named `well:<name>` has always been lit only where it shows in the well's window,
 * as the student left it (WalkthroughHost measure). A page part named the other way (`ew.20.record`, a
 * WalkAnchor id with a dot) was measured where it IS, scrolled out of the window or not. Seen 2026-12-15 on the
 * Electronics Workbench, Lesson 20 (walk WK6-B, 20-02): the well had been scrolled 96 to 140 pt, the DIAGNOSIS
 * card's ring lay behind the display, and the DONE card, which keeps every lit spot clear, was squeezed into a
 * 67 pt window with its NOTICE cut after one line and NEXT TASK under SCROLL FOR MORE.
 *
 * The Rack Unit marks its well (`InRackWell`); a WalkAnchor inside it notes its id here, and the walk host clips
 * such a part to the well's window exactly as it clips a `well:` part. Nothing scrolls, folds or moves: the
 * part is lit where it shows, and not at all when it does not show. Pure and tiny (no measuring here).
 */
import { createContext } from 'react';

/** True for a view inside a Rack Unit's reading well (RackUnit provides it). */
export const InRackWell = createContext(false);

/** Ids mounted inside a well, counted (the same id can mount twice while a page changes). */
const inWell = new Map<string, number>();

/** A WalkAnchor inside a well notes its id; the returned function forgets it again (on unmount). */
export function noteWellAnchor(id: string): () => void {
  inWell.set(id, (inWell.get(id) ?? 0) + 1);
  return () => {
    const n = (inWell.get(id) ?? 0) - 1;
    if (n > 0) inWell.set(id, n);
    else inWell.delete(id);
  };
}

/** Whether a region is a part of the reading well: a `well:` part, or a page part mounted inside the well. */
export function inRackWell(region: string): boolean {
  return region.startsWith('well:') || inWell.has(region);
}
