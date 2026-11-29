/**
 * The shared Tour (plan 4.1): three cards every Rack Unit page can use as
 * they are — the display, the readouts, the controls — written once. A lab
 * replaces any line (≤ 120 characters, WALK_BUDGET.tourLine) and says which of
 * its controls and readouts each card names (`introduces`, owner H7).
 */
import type { AnchorId, TourCard } from './types';

export const DEFAULT_TOUR: readonly TourCard[] = [
  {
    id: 'display',
    anchor: 'display',
    title: 'THE DISPLAY',
    line: 'This is the display. It draws what the controls do, and it changes the moment you move one.',
  },
  {
    id: 'readouts',
    anchor: 'readouts',
    title: 'THE READOUTS',
    line: 'These are the readouts: the values of your settings. Long-press one for its lesson.',
  },
  {
    id: 'controls',
    anchor: ['dock', 'play'],
    title: 'YOUR CONTROLS',
    line: 'These are your controls. Slide the fader, or tap a key for its choices. ▶ at the top plays the sound.',
  },
];

/** The shared Tour with a lab's own lines and `introduces` lists. */
export function tourWith(over: Partial<Record<string, { line?: string; introduces?: AnchorId[] }>>): TourCard[] {
  return DEFAULT_TOUR.map((c) => {
    const o = over[c.id];
    return o ? { ...c, ...(o.line ? { line: o.line } : null), ...(o.introduces ? { introduces: o.introduces } : null) } : c;
  });
}
