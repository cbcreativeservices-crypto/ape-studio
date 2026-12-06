/**
 * THE SEGUE (owner 2026-11-29: "each task/assignment for user needs a more
 * clear 'done and then next task' segue"). Within H1 (no NEXT tap after a DO),
 * the rolling card now reads in three parts, in this order:
 *   1. DONE    — a green "✓ STEP n DONE" head, a brief green border flash
 *                (static green with motion off; no vibration tick, owner
 *                2026-12-05), and one plain line saying what the student did
 *                (`doneLine`, data on each step); the screen reader hears
 *                "Done." and that line;
 *   2. LEARN   — NOTICE and WHY, labeled;
 *   3. HANDOFF — a divider, an amber "NEXT TASK · STEP n" and the next DO.
 *                The block shows only after the student has had a moment
 *                with the NOTICE (NEXT_TASK_LIGHT_MS), or at once when they
 *                tap "NEXT TASK ›" at the card's foot (owner 2026-11-29: "NEXT
 *                TASK appears too soon"); its controls light and pulse only
 *                once it shows. Its room is kept while it waits, so the card
 *                never grows or moves for it.
 * Never "N of total". The end: "✓ ALL TASKS DONE", then "✓ GUIDE COMPLETE" (owner 2026-12-04: "there is
 * no conclusion to the walk through stating it is complete"), the walk's own closing line, what to do next
 * (Walk.endNext) and how to run the guide again.
 *
 * THE BEAT (owner 2026-11-29: "when I dragged the slider down to 80 it
 * instantly jumped away … I didn't get to see my change or any
 * acknowledgment"): a DO is judged when the finger LIFTS (never mid-drag), and
 * once it is done the card waits DONE_BEAT_MS before it changes. Meanwhile the
 * control's readout and display part stay lit, and the readout gets a green ✓
 * (motion on; with motion off there is no flash, but the beat is kept). A tap
 * on a key gets the same beat. `createDoneGate` is that timing, pure.
 *
 * Pure, no React: the tests import it.
 */
import type { WalkRunner } from './flow';
import type { WalkState, WalkStep } from './types';

/** How long the NOTICE has the student's eye before the next task shows. */
export const NEXT_TASK_LIGHT_MS = 3000;
/** How long a finished DO stays on screen, the change in view, before the card changes. */
export const DONE_BEAT_MS = 1000;
/** The green border flash on a finished task (motion on). */
export const DONE_FLASH_MS = 900;
/** A doneLine's budget. */
export const DONE_LINE_MAX = 60;

export const SEGUE_TEXT = {
  nextTask: 'NEXT TASK',
  nextTaskButton: 'NEXT TASK ›',
  finishButton: 'FINISH ›',
  allDone: '✓ ALL TASKS DONE',
  freePlay: '✓ GUIDE COMPLETE',
} as const;

/**
 * The button of a needs-sound step (the card waits on it, since no change on the
 * screen can end the step). "NEXT TASK ›" while a task follows; "FINISH ›" on the
 * walk's last step, where none does (Delay step 6, checklist walk 2026-12-05).
 */
export function listenButton(n: number, total: number): { text: string; label: string } {
  return n >= total ? { text: SEGUE_TEXT.finishButton, label: 'Finish' } : { text: SEGUE_TEXT.nextTaskButton, label: 'Next task' };
}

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

/**
 * WHEN A DO COUNTS, AND WHEN THE CARD CHANGES (the beat, above). Feed it every
 * change with whether a finger is on a slider; it never judges mid-drag, and
 * a change that finishes the DO starts the beat (the runner, made with
 * `deferDone`, holds the card). `tick` changes the card once the beat is over.
 */
export type DoneGate = {
  /** 'held' = a finger is down (not judged); 'done' = the DO just finished
   *  and the beat starts; 'beat' = inside the beat; 'none' = nothing. */
  change: (s: WalkState, dragging: boolean, now: number) => 'none' | 'held' | 'done' | 'beat';
  /** When the beat ends, or null when none is running. */
  due: () => number | null;
  /** True when it changed the card (the beat was over). */
  tick: (now: number) => boolean;
  /** The step changed some other way (NEXT, skip, back, a jump): no beat. */
  reset: () => void;
};

export function createDoneGate(runner: () => Pick<WalkRunner, 'setState' | 'pending' | 'finish'> | null, beatMs = DONE_BEAT_MS): DoneGate {
  let due: number | null = null;
  return {
    change: (s, dragging, now) => {
      const r = runner();
      if (!r) return 'none';
      if (due != null) {
        r.setState(s);
        return 'beat';
      }
      if (dragging) return 'held';
      if (!r.setState(s)) return 'none';
      due = now + beatMs;
      return 'done';
    },
    due: () => due,
    tick: (now) => {
      if (due == null || now < due) return false;
      due = null;
      return runner()?.finish() ?? false;
    },
    reset: () => {
      due = null;
    },
  };
}

/** What the screen reader says when a task is done. */
export function doneAnnouncement(step: WalkStep): string {
  return step.doneLine ? `Done. ${step.doneLine}` : 'Done.';
}
