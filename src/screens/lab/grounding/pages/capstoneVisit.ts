/**
 * The capstone's work in progress, kept for the VISIT (owner answers F3 + B6,
 * 2026-12-15: "keep the work for the visit").
 *
 * A wrong decision's review links to the lesson that teaches it ("Taught in
 * Lesson N ›"). Following the link leaves the capstone page, and the page's
 * own state went with it: back on the capstone every answer and the result
 * were gone. This keeps them, in memory, until the student leaves the lab or
 * uses START OVER:
 *
 *   • THE VISIT is the lab screen on the stack: its route key (the house
 *     meaning, LabShell 2026-12-05). Leaving the lab and opening it again is
 *     a new route key, so the work of the visit before is dropped.
 *   • START OVER clears the lab's page marks. A page that counted as done
 *     when the work was kept and no longer does can only mean a START OVER
 *     (a mark is never removed any other way), so the work is dropped then.
 *     The lab screen can also call `forgetCapstoneWork` from PagedLab's
 *     `onStartOver` (the direct way, for a START OVER with no page done yet
 *     or with credited pages that keep their mark).
 *   • TAKE IT AGAIN starts a fresh attempt; that fresh attempt is what is
 *     kept from then on.
 *
 * MEMORY ONLY: nothing is stored, nothing is credited, and a relaunch starts
 * clean. A pass is still recorded only through ctx.markDone (CapstonePage).
 *
 * Pure (no React, no native module), so a node test can run it.
 */
import type { CapstoneResult } from '../engine/evaluateCapstone';

/** What the capstone page holds while the student works on it. */
export type CapstoneWork = {
  /** The chosen choice id per decision. */
  answers: Record<string, string>;
  /** The scored result once submitted; null while still answering. */
  result: CapstoneResult | null;
  /** The decisions flagged as still open by a submit. */
  missing: string[];
  /** 1 on the first attempt; TAKE IT AGAIN adds one. */
  attempt: number;
};

type Kept = CapstoneWork & { visit: string; done: readonly number[] };

/** The visit's name when the lab is not on a navigation stack (the dev web
 *  harness): one visit until the page is reloaded. */
export const NO_ROUTE_VISIT = 'no-route';

let kept: Kept | null = null;

/** Keep this visit's work. `done` = the page indexes that count as done now
 *  (the START OVER check reads them back, see `keptCapstoneWork`). */
export function keepCapstoneWork(visit: string, work: CapstoneWork, done: readonly number[]): void {
  kept = { visit, answers: { ...work.answers }, result: work.result, missing: [...work.missing], attempt: work.attempt, done: [...done] };
}

/** The work kept for THIS visit, or null. Work from another visit, or from
 *  before a START OVER, is dropped here and never handed back. */
export function keptCapstoneWork(visit: string, isPageDone: (index: number) => boolean): CapstoneWork | null {
  const k = kept;
  if (!k) return null;
  if (k.visit !== visit || k.done.some((i) => !isPageDone(i))) {
    kept = null;
    return null;
  }
  return { answers: { ...k.answers }, result: k.result, missing: [...k.missing], attempt: k.attempt };
}

/** Drop the kept work now (START OVER; a test). */
export function forgetCapstoneWork(): void {
  kept = null;
}
