/**
 * Electronics Workbench lab — THE BENCH CONTRACT (docs/labs/electronics-
 * workbench/DECISIONS.md). One generic page (pages/BenchLessonPage.tsx) runs
 * every simulator lesson; a lesson supplies a `LessonBench`: its starting
 * settings, its dock controls, and ONE pure function from the settings to
 * what the page shows.
 *
 *   settings (BenchValues) ──view()──▶ which of the lesson's written states
 *   are true now · the read-only readouts · the drawing's panels · a spoken
 *   summary of the drawing.
 *
 * Rules a bench keeps:
 *   • `view` is PURE and total: it calls the lab's engines (engine/*.ts) and
 *     never holds a formula of its own. A refusal from an engine is shown in
 *     words (a state with an `alert`); the readout prints NO_READING, never a
 *     number (D53).
 *   • Every word the learner reads comes from the lesson's data file: `view`
 *     returns state IDS, the page prints their label / caption / alert. The
 *     only words a bench writes are readout KEYS and option LABELS (short,
 *     ALL CAPS, the shared bench vocabulary) and the spoken `summary`.
 *   • A control marked `circuit` changes the circuit, so its key is LOCKED
 *     while POWER is ON (the bench rule: power off before the circuit
 *     changes). A control that changes nothing in the present state says so
 *     with `lockedWhen` (D75: a control with no effect is locked with its
 *     reason, never silent).
 *   • A drawing is built from the SAME description the engine solves.
 *
 * Pure types (plus React's node type for a panel): no React Native import, so
 * the node tests can load a bench's `view` directly.
 */
import type { ReactNode } from 'react';
import type { BezelItem } from '../../rack/rackTypes';
import type { CaseDef, CaseJob, ElectronicsLessonDef } from '../labTypes';

/** Every dock control's value, by the control's id in the lesson data. */
export type BenchValues = Readonly<Record<string, string | number>>;

/** The id every bench uses for its power switch, and its two values. */
export const POWER_ID = 'power';
export const POWER_ON = 'on';
export const POWER_OFF = 'off';

/** What a locked circuit control says when it is tapped while POWER is ON. */
export const POWER_LOCK_REASON = 'POWER is ON. Set POWER to OFF before you change the circuit.';

export type KeyOption = {
  id: string;
  /** Short, ALL CAPS: what the key shows. */
  label: string;
  /** A stepped selector's value as its dock KEY shows it, when `label` is too long for a key on a phone with seven
   *  keys (about 7 characters). The open lane always shows `label`. Use the words the display's bezel already uses. */
  short?: string;
  /** One or two sentences shown in the open tray for the selected option. Learner text: take it from the lesson
   *  data (a state's caption) wherever one fits; leave it out for a self-evident value. */
  blurb?: string;
};

type ControlBase = {
  /** The control's id in the lesson data (`interaction.controls[].id`). */
  id: string;
  /** Changes the circuit: locked while POWER is ON. */
  circuit?: boolean;
  /** The plain reason this control does nothing in the present state, or null. */
  lockedWhen?: (v: BenchValues) => string | null;
};

/** A tap key: 2 to 6 named positions. */
export type KeysControl = ControlBase & { kind: 'keys'; options: readonly KeyOption[] };

/** A slider on the shared lane. `value` is kept in real units. */
export type SliderControl = ControlBase & {
  kind: 'slider';
  min: number;
  max: number;
  /** 'log' for frequency, ratio and level (D75). Default linear. */
  taper?: 'lin' | 'log';
  /** How many positions the lane has (values are snapped to them). Omit for a continuous control. */
  steps?: number;
  /** Values the lane snaps to when the finger lets go within 3 % of the lane (a cutoff, one time constant); on a
   *  stepped lane, within half a step, so one step always leaves a stop. */
  stops?: readonly number[];
  format: (x: number) => string;
  formatShort?: (x: number) => string;
};

/** A stepped selector on the shared lane: 5 to 12 NAMED positions (a meter dial, where the probes touch). The value
 *  is the option's id, exactly as for a tap key; the lane shows the option's label. */
export type StepsControl = ControlBase & { kind: 'steps'; options: readonly KeyOption[] };

/** A key that does something once (LOG READING): the page calls `press`. */
export type ActionControl = ControlBase & { kind: 'action'; label: string };

/** One dock control as the page builds it (the lesson data has the same control as words: labTypes BenchControl). */
export type DockControl = KeysControl | StepsControl | SliderControl | ActionControl;

/** One panel of the drawing. Panels stack top to bottom above the KEY. */
export type BenchPanel = {
  id: string;
  /** Share of the drawing's height (default 1). */
  flex?: number;
  /** The least height (dp at text scale 1) this panel needs to stay readable. */
  minH?: number;
  /** A walkthrough anchor for the panel (`ew.NN.<name>`), when the guide points at it. */
  anchor?: `${string}.${string}`;
  render: (w: number, h: number, ts: number) => ReactNode;
};

/** One line of the drawing's KEY: its symbol in a 24 × 12 box (Skia nodes), in the order of `figure.key`. */
export type KeyCell = { swatch: ReactNode; letter?: string; letterColor?: string };

export type BenchView = {
  /** Ids of the lesson's written states that are true now, most important first (1 to 3). Every id MUST be one of
   *  `lesson.interaction.states[].id`. */
  states: readonly string[];
  /** True when the first state is the bench refusing the setup (its alert is shown as a refusal). */
  refused?: boolean;
  /** Read-only readouts under the glass (2 to 5). */
  bezel: readonly BezelItem[];
  panels: readonly BenchPanel[];
  /** The drawing in words, for a screen reader: what is connected and what the readouts say now. */
  summary: string;
  /** Which KEY lines' symbols are in the drawing now (default: every one). */
  keyHere?: readonly boolean[];
};

export type LessonBench = {
  lesson: ElectronicsLessonDef;
  /** The settings the page opens with (the lesson header's START values). Every control has one. */
  start: BenchValues;
  /** The dock, left to right. Ids = the lesson data's control ids, in the same order. */
  controls: readonly DockControl[];
  /** The control the lane is bound to when the page opens (a slider's id). */
  initialParam?: string;
  view: (v: BenchValues) => BenchView;
  /** One per line of `lesson.figure.key`. */
  keyCells: readonly KeyCell[];
  /** Settings another control must follow (PINS reset when CABLE changes): returns the full new settings. */
  settle?: (next: BenchValues, changed: string) => BenchValues;
};

/* ── the service-bench cases (Lesson 20 and the three final cases) ───────── */

/** One reading the case bench can take right now. */
export type CaseReading = {
  /** The `EvidenceDef.id` the present settings match, or null when they match none. */
  evidenceId: string | null;
  /** What the instrument shows now, as the readout prints it (fmt.ts), or NO_READING. */
  display: string;
  /** A refusal in words (ohms on a powered circuit, the clip off the reference point), or null. */
  refusal: string | null;
  /** Why an allowed reading is not one for the service record, in words (a BEEP: the record takes the Ω number).
   *  Shown in place of the page's general line when `evidenceId` is null and nothing is refused. */
  note?: string;
};

export type CaseBenchView = {
  bezel: readonly BezelItem[];
  panels: readonly BenchPanel[];
  summary: string;
  reading: CaseReading;
  keyHere?: readonly boolean[];
};

/** Where a job stands (pages/caseFlow.ts decides it). */
export type CaseStage = 'hazard' | 'measure' | 'diagnose' | 'act' | 'verify' | 'passed';

/** What a case bench is told when the page asks which of the LESSON's written states are true (Lesson 20 only). */
export type CaseMoment = { stage: CaseStage; job: CaseJob; v: BenchValues; reading: CaseReading; repaired: boolean; actionRefused: boolean };

export type CaseBench = {
  def: CaseDef;
  /** Lesson 20 runs on the case page: its lesson (reading, quick checks, guide). The final cases have none. */
  lesson?: ElectronicsLessonDef;
  /** With `lesson`: ids of the lesson's `interaction.states` that are true now, most important first (the first is
   *  what the guide reads as `state`). Every id MUST be one of the lesson's states. */
  lessonStates?: (m: CaseMoment) => readonly string[];
  /** The hazard card's stop choice (the case file's `STOP_CHOICE_ID`): the right answer on a stop-work job. */
  stopChoiceId: string;
  /** Ids of `def.actions` that change a part: refused while POWER is ON. */
  partActions: readonly string[];
  start: BenchValues;
  /** The dock WITHOUT the job chooser and LOG READING: the case page adds those two itself. */
  controls: readonly DockControl[];
  initialParam?: string;
  /** `jobId` = the job on the bench; `repaired` = the job's right action has been carried out. */
  view: (v: BenchValues, jobId: string, repaired: boolean) => CaseBenchView;
  keyCells: readonly KeyCell[];
  settle?: (next: BenchValues, changed: string) => BenchValues;
};

/* ── helpers every bench uses ────────────────────────────────────────────── */

export const isPowered = (v: BenchValues): boolean => v[POWER_ID] === POWER_ON;

/** The string value of a key control (a number is printed as written). */
export const pick = (v: BenchValues, id: string): string => String(v[id] ?? '');

/** The numeric value of a slider control (NaN when it is not a number). */
export const num = (v: BenchValues, id: string): number => {
  const x = v[id];
  return typeof x === 'number' ? x : Number.NaN;
};

/** A slider's value (real units) to its 0..1 lane position, and back. */
export function toLane(c: SliderControl, x: number): number {
  if (!(c.max > c.min)) return 0;
  const t = c.taper === 'log' && c.min > 0 ? Math.log(x / c.min) / Math.log(c.max / c.min) : (x - c.min) / (c.max - c.min);
  return Math.min(1, Math.max(0, Number.isFinite(t) ? t : 0));
}
/** How near a stop (as a share of the lane) a free slider must be let go to snap to it. */
export const STOP_REACH = 0.03;

/** A stepped selector's option id to its 0..1 lane position, and back. */
export function stepToLane(c: StepsControl, id: string): number {
  const i = c.options.findIndex((o) => o.id === id);
  return c.options.length > 1 && i > 0 ? i / (c.options.length - 1) : 0;
}
export function stepFromLane(c: StepsControl, t: number): KeyOption {
  const n = c.options.length;
  const i = Math.min(n - 1, Math.max(0, Math.round(Math.min(1, Math.max(0, t)) * (n - 1))));
  return c.options[i]!;
}
export function fromLane(c: SliderControl, t: number): number {
  let u = Math.min(1, Math.max(0, t));
  if (c.steps && c.steps > 1) u = Math.round(u * (c.steps - 1)) / (c.steps - 1);
  if (c.stops) {
    // A STOP NEVER TRAPS THE − / + KEYS. On a stepped lane the snap reaches less than one step: with Lesson 9's
    // TIME (51 steps of 0.02, stops at 100 and 500 ms) a 0.03 reach pulled one step up from 100 ms straight back
    // to 100 ms, so the + key could not leave the stop and "drag TIME to 500 ms" could only be done by a long
    // drag (found walking the guide in the browser, 2026-12-15).
    const reach = c.steps && c.steps > 1 ? Math.min(STOP_REACH, 0.5 / (c.steps - 1)) : STOP_REACH;
    for (const s of c.stops) {
      if (Math.abs(toLane(c, s) - u) <= reach) return s;
    }
  }
  const x = c.taper === 'log' && c.min > 0 ? c.min * Math.pow(c.max / c.min, u) : c.min + (c.max - c.min) * u;
  return x;
}

/** A unit symbol after a number, as fmt.ts prints it: its case is part of the unit (kΩ, nF, Hz, mA, dB), never capitalized. */
const UNIT_AFTER_NUMBER = /(\d)\s?(?:[kM]Ω|Ω|[pnµm]F|[µmk]?V|[µm]?A|[km]?Hz|[µm]?s|m?W|dB|[µm]?H)(?:\/div)?(?![A-Za-z])/g;
/** An option label is ALL CAPS, except unit symbols after a number ("10 kΩ", "100 nF", "50 Hz"). A capitalized unit
 *  ("10 KΩ", "100 NF", "50 HZ") is refused: it is a different, wrong symbol. */
export function isCapsLabel(label: string): boolean {
  if (/\d\s?(?:KΩ|[PNM]F|MV|MA|[KM]?HZ|MS|MW|DB|MH)(?![A-Za-z])/.test(label)) return false;
  const words = label.replace(UNIT_AFTER_NUMBER, '$1');
  return words === words.toUpperCase();
}

/** Problems with a bench's wiring to its lesson data (empty = sound). Used by the content test. */
export function benchProblems(b: LessonBench): string[] {
  const out: string[] = [];
  const L = b.lesson;
  const tag = `L${L.num}`;
  if (L.interaction.kind !== 'simulator') return [`${tag}: a bench needs a simulator lesson`];
  const dataIds = L.interaction.controls.map((c) => c.id);
  const ids = b.controls.map((c) => c.id);
  if (dataIds.join('|') !== ids.join('|')) out.push(`${tag}: dock controls [${ids.join(', ')}] differ from the lesson data's [${dataIds.join(', ')}]`);
  for (const c of b.controls) {
    if (c.kind === 'action') continue;
    const s = b.start[c.id];
    if (s == null) out.push(`${tag}: no start value for ${c.id}`);
    else if ((c.kind === 'keys' || c.kind === 'steps') && !c.options.some((o) => o.id === s)) out.push(`${tag}: start value "${s}" is not an option of ${c.id}`);
    else if (c.kind === 'slider' && !(typeof s === 'number' && s >= c.min && s <= c.max)) out.push(`${tag}: start value of ${c.id} is outside its range`);
    if (c.kind === 'steps' && (c.options.length < 5 || c.options.length > 12)) out.push(`${tag}: ${c.id} has ${c.options.length} steps (5 to 12)`);
    if (c.kind === 'keys' || c.kind === 'steps') {
      if (c.kind === 'keys' && (c.options.length < 2 || c.options.length > 6)) out.push(`${tag}: ${c.id} has ${c.options.length} options (2 to 6)`);
      for (const o of c.options) if (!isCapsLabel(o.label)) out.push(`${tag}: option label "${o.label}" of ${c.id} is not ALL CAPS (unit symbols keep their own case: 10 kΩ, 100 nF, 50 Hz)`);
    }
  }
  if (b.keyCells.length !== L.figure.key.length) out.push(`${tag}: ${b.keyCells.length} key symbols for ${L.figure.key.length} key lines`);
  return out;
}
