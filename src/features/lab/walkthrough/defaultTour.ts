/**
 * The shared Tour (plan 4.1): the cards every Rack Unit page can use as they
 * are — the display and the readouts — written once. A lab replaces any line
 * (≤ 120 characters, WALK_BUDGET.tourLine) and says which readouts a card
 * names (`introduces`, owner H7).
 *
 * The CONTROLS get one card EACH, in dock order (owner 2026-11-29: "each
 * bottom user control button/setting gets its own individual call out"):
 * written by the lab (`controlCard`), each naming its control, what it does
 * and what to watch, and lighting the control, its readout and the part of
 * the display that changes.
 */
import type { AnchorId, Requirement, TourCard } from './types';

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
];

/** One control's own Tour card: `control` is the key / lane / ▶ it
 *  introduces; `watch` the readout and the part of the display that change;
 *  `tap` what its line tells the student to tap or slide (tapTargets.ts),
 *  written out by the lab, never guessed from the words. */
export function controlCard(id: string, control: AnchorId, title: string, line: string, watch: AnchorId[], tap?: AnchorId[], requires?: Requirement[]): TourCard {
  return { id, anchor: [control, ...watch], title, line, introduces: [control], ...(tap ? { tapTargets: tap } : null), ...(requires ? { requires } : null) };
}

/** The shared Tour with a lab's own lines and `introduces` lists. */
export function tourWith(over: Partial<Record<string, { line?: string; introduces?: AnchorId[]; requires?: Requirement[] }>>): TourCard[] {
  return DEFAULT_TOUR.map((c) => {
    const o = over[c.id];
    return o
      ? { ...c, ...(o.line ? { line: o.line } : null), ...(o.introduces ? { introduces: o.introduces } : null), ...(o.requires ? { requires: o.requires } : null) }
      : c;
  });
}
