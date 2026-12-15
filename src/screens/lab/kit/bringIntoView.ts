/**
 * kit/bringIntoView — a part of a lab page asks the page to scroll it into view.
 *
 * WHY (2026-12-14, pass-1 redo, seen at 375 x 812 in the Safety Inspector): a
 * tap on the plan opened the object's sheet a screen and a half further down,
 * and RETRY MISSED ITEMS removed the debrief the student was reading and left
 * the page at its end: in both cases nothing the student could see changed.
 * A part that opens away from the finger now asks the page to show it.
 *
 * `PagedLab` provides the scroller; outside a paged lab the hook is a no-op.
 * The page moves only for the student's own tap (never on mount), and
 * 'ifHidden' leaves the page alone when the part already starts in the upper
 * part of the frame.
 */
import { createContext, useCallback, useContext, useEffect, useRef } from 'react';
import type { View } from 'react-native';

import { BRING_SETTLE_MS, type BringWhen } from './bringDelta';

export { BRING_MARGIN, BRING_SETTLE_MS, BRING_VISIBLE_SHARE, bringDelta, type BringWhen } from './bringDelta';
export type BringIntoView = (node: View | null, when?: BringWhen) => void;

const Ctx = createContext<BringIntoView | null>(null);
export const BringIntoViewProvider = Ctx.Provider;
const none: BringIntoView = () => {};
export const useBringIntoView = (): BringIntoView => useContext(Ctx) ?? none;

/**
 * "Show this part once the tap's layout change has settled." The node is read
 * AFTER the wait, so a part that only exists after the re-render is found.
 * A second call replaces the first; unmounting cancels it.
 */
export function useBringLater(): (node: () => View | null, when?: BringWhen) => void {
  const bring = useBringIntoView();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  return useCallback(
    (node, when = 'ifHidden') => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        timer.current = null;
        bring(node(), when);
      }, BRING_SETTLE_MS);
    },
    [bring],
  );
}
