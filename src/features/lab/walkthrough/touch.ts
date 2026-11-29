/**
 * TOUCH LIGHTS (owner 2026-11-29: "I was moving TIME, but did not see any
 * display change and the display was dimmed...?").
 *
 * A dimmed control still works (the owner's own ruling), so a student can
 * move one the card is not about — and then the change happens under the dim.
 * The rule, for every walk: the moment the student touches ANY control (a
 * drag, − / +, a tray pick, a toggle), that control and its WATCH spots — the
 * readout and the part of the display it changes, exactly the spots its own
 * Tour card lights — light up too, whatever card is showing. They stay lit
 * while the finger is down and TOUCH_HOLD_MS after the last change, then the
 * card's own focus is all that is lit again. The card does not change; nothing
 * scrolls or moves.
 *
 * Pure, no React: the tests import it.
 */
import type { AnchorId, Walk } from './types';

/** How long a touched control's spots stay lit after the last change. */
export const TOUCH_HOLD_MS = 2000;

/** A control anchor's name: 'key:time' / 'lane:time' → 'time'; 'play' →
 *  'play'; anything else (a readout, a display box) → null. */
export function controlName(a: string): string | null {
  if (a === 'play') return 'play';
  const m = /^(key|lane):(.+)$/.exec(a);
  return m ? m[2] : null;
}

/** The control a page value belongs to ('pingpong' → 'color', the group key
 *  that holds it); by default the value's own name. */
export function paramControl(walk: Walk, param: string): string {
  return walk.paramControls?.[param] ?? param;
}

/**
 * Everything to light while `touched` (a control anchor or a control name) is
 * in use: every Tour card that introduces that control gives its anchors —
 * the control and its watch spots. TIME has two (the slider and the key), so
 * both cards' spots light. A control with no card of its own lights nothing
 * extra (the H7 ratchet makes every dock control have one).
 */
export function touchSpots(walk: Walk, touched: string): AnchorId[] {
  const name = controlName(touched) ?? touched;
  const out = new Set<AnchorId>();
  for (const c of walk.tour) {
    const intro = c.introduces ?? [];
    if (!intro.some((a) => controlName(a) === name)) continue;
    for (const a of Array.isArray(c.anchor) ? c.anchor : [c.anchor]) out.add(a);
  }
  return [...out];
}

/** The watch spots alone (readouts and display parts) for a control. */
export function watchSpots(walk: Walk, touched: string): AnchorId[] {
  return touchSpots(walk, touched).filter((a) => controlName(a) == null);
}
