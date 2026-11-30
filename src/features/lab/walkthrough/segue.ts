/**
 * THE SEGUE (owner 2026-11-29: "each task/assignment for user needs a more
 * clear 'done and then next task' segue"). Within H1 (no NEXT tap after a DO),
 * the rolling card now reads in three parts, in this order:
 *   1. DONE    — a green "✓ STEP n DONE" head, a brief green border flash
 *                (static green with motion off), a haptic tick where haptics
 *                are on, and one plain line saying what the student did
 *                (`doneLine`, data on each step); the screen reader hears
 *                "Done." and that line;
 *   2. LEARN   — NOTICE and WHY, labeled;
 *   3. HANDOFF — a divider, an amber "NEXT TASK · STEP n" and the next DO.
 *                Its controls light and pulse only after the student has had
 *                a moment with the NOTICE (NEXT_TASK_LIGHT_MS), or at once
 *                when they touch one of them. The card itself never moves for
 *                it: placement always keeps clear of the next task's controls.
 * Never "N of total". Free play: "✓ ALL TASKS DONE", then FREE PLAY.
 *
 * Pure, no React: the tests import it.
 */
import type { WalkStep } from './types';

/** How long the NOTICE has the student's eye before the next task lights. */
export const NEXT_TASK_LIGHT_MS = 2000;
/** The green border flash on a finished task (motion on). */
export const DONE_FLASH_MS = 900;
/** A doneLine's budget. */
export const DONE_LINE_MAX = 60;

export const SEGUE_TEXT = {
  nextTask: 'NEXT TASK',
  nextTaskButton: 'NEXT TASK ›',
  allDone: '✓ ALL TASKS DONE',
  freePlay: 'FREE PLAY',
} as const;

/** "NEXT TASK · STEP 3" — the step's number, never "N of total". */
export function nextTaskLabel(n: number): string {
  return `${SEGUE_TEXT.nextTask} · STEP ${n}`;
}

/**
 * Are the next task's controls lit yet? `flipAt` = when the last task was
 * done (0 = no task just done: lit at once); `touchedNext` = the student
 * already touched one of the next task's controls.
 */
export function nextTaskLit(i: { flipAt: number; now: number; touchedNext: boolean }): boolean {
  return i.flipAt <= 0 || i.touchedNext || i.now - i.flipAt >= NEXT_TASK_LIGHT_MS;
}

/** What the screen reader says when a task is done. */
export function doneAnnouncement(step: WalkStep): string {
  return step.doneLine ? `Done. ${step.doneLine}` : 'Done.';
}
