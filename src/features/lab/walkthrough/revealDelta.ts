/**
 * The arithmetic of bringing a guide card into view on a SCROLLING lab page
 * (pageReveal.tsx does the measuring and the scrolling). Pure: no React, no
 * measuring, so test/walkPageReveal_20261214.test.ts runs it directly.
 */

/** A vertical span in window coordinates. */
export type Span = { top: number; bottom: number };

/** Clear room kept between the card and the edge of the scroller. */
export const REVEAL_MARGIN = 12;

/**
 * How far the page must scroll (+ = further down the page). 0 = leave the page
 * where it is: a card already in view, with what it names, never moves the page.
 *
 *   1. The card shows whole.
 *   2. `must` (what a DO says to tap) shows with it. Seen on Safety Lesson 13,
 *      step 1: the card sat under a list of twelve requests and the one to tap
 *      was scrolled out above it. When the two are too tall together, the
 *      thing to tap shows whole with the card's first lines (its instruction)
 *      when it is above the card; when it is below, the card's first lines
 *      lead and the thing to tap shows as far as the room allows.
 *   3. `focus` (the part the card lights) comes too when there is room, else
 *      the nearest part of it.
 */
export function revealDelta(view: Span, card: Span, focus: Span | null, must: Span | null = null, margin: number = REVEAL_MARGIN): number {
  const top = view.top + margin;
  const bottom = view.bottom - margin;
  const room = bottom - top;
  if (!(room > 0)) return 0;
  const join = (a: Span, b: Span): Span => ({ top: Math.min(a.top, b.top), bottom: Math.max(a.bottom, b.bottom) });
  const fits = (s: Span) => s.bottom - s.top <= room;
  let want: Span = card;
  if (must) {
    const both = join(card, must);
    if (fits(both)) want = both;
    else if (must.top < card.top) want = { top: must.top, bottom: must.top + room };
    else want = { top: card.top, bottom: card.top + room };
  }
  if (focus) {
    const all = join(want, focus);
    if (fits(all)) want = all;
    // Too tall together: what is already wanted, plus the nearest part of what the card lights.
    else if (fits(want)) want = focus.top < want.top ? { top: Math.max(focus.top, want.bottom - room), bottom: want.bottom } : { top: want.top, bottom: Math.min(focus.bottom, want.top + room) };
  }
  // Taller than the screen: its first line leads.
  if (want.bottom - want.top > room) return want.top - top;
  if (want.top < top) return want.top - top;
  if (want.bottom > bottom) return want.bottom - bottom;
  return 0;
}

/** A look that found the page moving looks again this much later… */
export const REVEAL_RETRY_MS = 120;
/** …at most this many times (about a second and a half: longer than any glide). */
export const REVEAL_RETRIES = 12;

/**
 * Whether a look is at a card the student has ALREADY been shown (a `later`
 * look), and since when that card has been up.
 *
 * Seen in the pass-1 redo, 2026-12-14 (S-CODE-002): the same card reports a
 * new place when it grows ("Skip this step ›" arrives 20 s after the last
 * change) or folds. Treated as a new card, its first look was no `later` look:
 * a student who had scrolled away to read was pulled back to the card, and a
 * drag or fling in progress was stopped. A card is new only when its KEY is new.
 */
export function revealLook(seen: { key: string; since: number } | null, key: string | undefined, now: number): { later: boolean; since: number } {
  if (key != null && seen != null && seen.key === key) return { later: true, since: seen.since };
  return { later: false, since: now };
}

/**
 * What one look at the card decides: 'moved' (the page was moving while the
 * card was measured, so the measure is not to be trusted), null (the card is
 * in view) or the position to ask the page for.
 *
 * `from` is the page's scroll position when the card's measure began, `live`
 * is its position when the measure came back, and `by` is `revealDelta` of
 * that measure.
 *
 * Seen 2026-12-14 on Grounding Lesson 5. (a) NEXT tapped quickly: a card's
 * glide to a part 3,000 pt down had been asked for but had not moved yet when
 * the next card was measured; that card was in view, nothing was asked, and
 * the first glide then carried the page away: the card was left 2,700 pt above
 * the screen. (b) The card's place and the page's position are read in
 * separate ticks; taken while the page moves, the two do not belong together
 * and their sum overshot the card by the distance moved in between. So a card
 * is measured only while the page is at rest: a look that finds it moving
 * stops an older card's glide (pageReveal.tsx) and looks again.
 */
export function revealStep(from: number, live: number, by: number): 'moved' | number | null {
  if (Math.abs(live - from) >= 1) return 'moved';
  if (Math.abs(by) < 1) return null;
  return Math.max(0, live + by);
}
