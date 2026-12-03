/**
 * SPOT TIPS (owner 2026-11-29, learning-path session: "add the walkthrough tip
 * for the switch"): a one-card walk about ONE control on a page with no Rack
 * Unit, such as the lab menus' BY CATEGORY / LEARNING PATH switch. The page
 * names the control with <WalkAnchor id="…">; the tip dims everything but that
 * control, pulses its tap targets (tapTargets.ts) and moves on when the student
 * taps the control, or on GOT IT. SKIP, ✕ and Android BACK close it. It never
 * blocks navigation.
 *
 * Pure data and pure rules, no React: the tests import it. SpotTipHost.tsx
 * draws it.
 */
import type { WalkEntry } from './walkthroughStore';
import type { AnchorId, GlassBox } from './types';

export type SpotTip = {
  /** Store key in ape:intro:walkthroughs (with every walk). */
  id: string;
  /** Raise to show it again to students who saw it (the owner's call). */
  version: number;
  /** The control: a WalkAnchor id on the page. */
  anchor: `${string}.${string}`;
  title: string;
  line: string;
  /** Parts of the control by share of its width and height (`box:<name>`),
   *  when the page names only the whole control. */
  boxes?: Record<string, GlassBox>;
  /** What the words tell the student to tap, in order (tapTargets.ts). */
  tapTargets: AnchorId[];
};

/**
 * The lab menus' BY CATEGORY / LEARNING PATH switch (EarLabScreen
 * LabMenuViewSwitch, wrapped in <WalkAnchor id="labmenu.viewSwitch">; its two
 * halves are flex: 1 each, so each box is half the switch). ONCE PER DEVICE
 * FOR BOTH MENUS (one id): both menus carry the same switch, so a student who
 * has met it on one has met it on both — a second showing would be a second
 * popup about the same control. (Since the owner's 2026-12-01 ruling only the
 * Fundamentals menu saves the view choice; Advanced Training Labs always opens
 * BY CATEGORY and never saves it.)
 */
export const LAB_MENU_SWITCH_TIP: SpotTip = {
  id: 'labmenu.viewSwitch',
  version: 1,
  anchor: 'labmenu.viewSwitch',
  title: 'TWO WAYS TO SEE THE LABS',
  line: 'BY CATEGORY groups the labs by subject. LEARNING PATH lists them in a suggested order, each one building on the last. Any lab still opens at any time.',
  boxes: {
    byCategory: { x: 0, y: 0, w: 0.5, h: 1 },
    learningPath: { x: 0.5, y: 0, w: 0.5, h: 1 },
  },
  tapTargets: ['box:byCategory', 'box:learningPath'],
};

export const SPOT_TIP_TEXT = { gotIt: 'GOT IT', skip: 'SKIP' } as const;

/** How long after the page is clear before the tip shows (after the push, as
 *  the guest reminder waits for it): a popup presented mid-push can stick. */
export const SPOT_TIP_SETTLE_MS = 900;

/** Is it owed on this device? A read still in flight or a failed read owes
 *  nothing yet (UNREADABLE is never "owed"); the dev bypass shows it always. */
export function spotTipOwed(entry: WalkEntry | undefined | 'loading' | 'unreadable', version: number, bypass = false): 'loading' | boolean {
  if (entry === 'loading') return 'loading';
  if (entry === 'unreadable') return false;
  if (bypass) return true;
  return !entry || entry.v < version;
}

/**
 * May it present now? Every house gate (the same ones the screen intro cards
 * and the guest reminder obey):
 *   owed and focused; not Low-Light or the popup kill switch (`suppressed`);
 *   no other popup up (`modalUp`: a dialog, the guest reminder, a sheet), and
 *   none came on this visit (one popup per visit); no other intro card owed or
 *   up, and no lab term popup owed; and the control is ON SCREEN — a page that
 *   does not show the switch (the combined menu) never starts it.
 */
export function spotTipMayPresent(g: {
  owed: 'loading' | boolean;
  focused: boolean;
  suppressed: boolean;
  modalUp: boolean;
  popupThisVisit: boolean;
  introBusy: boolean;
  labTermFirst: boolean;
  anchorShown: boolean;
}): boolean {
  return g.owed === true && g.focused && !g.suppressed && !g.modalUp && !g.popupThisVisit && !g.introBusy && !g.labTermFirst && g.anchorShown;
}
