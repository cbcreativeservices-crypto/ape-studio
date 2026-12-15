/**
 * Electronics Workbench Lab — content types (pure data shapes, zero React).
 *
 * Spec: Downloads/Electronics_Workbench_Lab_Claude_Handoff.md (2026-11-29).
 * Plan: Downloads/2026-12-14_ELECTRONICS_WORKBENCH_LAB_PLAN.md.
 * Decisions: docs/labs/electronics-workbench/DECISIONS.md (every default is
 * PAUSED for the owner's review [MD:D89]).
 *
 * The lesson shape is the Grounding & Electrical lab's (labTypes.ts there),
 * imported, never copied, so the shared page parts (lessonPartsA, DecisionCards,
 * the guide engine and its tests) read this lab's lessons unchanged.
 */
import type {
  Choice,
  QuickCheck,
  DecisionCard,
  SimState,
  Interaction,
  WalkStep,
  TourStop,
  Detail,
} from '../grounding/labTypes';

export type { Choice, QuickCheck, DecisionCard, SimState, Interaction, WalkStep, TourStop, Detail };

/** Bumped when stored answers would no longer match the lessons. */
export const ELECTRONICS_CONTENT_VERSION = 1;

export type ElectronicsLessonId =
  | 'e01_bench'
  | 'e02_schematic'
  | 'e03_ohm_ratings'
  | 'e04_series_parallel'
  | 'e05_multimeter'
  | 'e06_scope'
  | 'e07_tracing'
  | 'e08_pots_loading'
  | 'e09_capacitors'
  | 'e10_inductors_transformers'
  | 'e11_filters'
  | 'e12_diodes'
  | 'e13_transistors'
  | 'e14_opamps'
  | 'e15_preamps'
  | 'e16_power_supplies'
  | 'e17_digital_boundary'
  | 'e18_soldering'
  | 'e19_boards'
  | 'e20_troubleshooting';

/** The five sections of the spec (§6–§10), shown on the contents page. */
export type SectionId = 'A' | 'B' | 'C' | 'D' | 'E';

export const SECTION_TITLES: Readonly<Record<SectionId, string>> = {
  A: 'Bench skills and circuit literacy',
  B: 'Instruments and measurements',
  C: 'Parts and passive circuits',
  D: 'Active circuits',
  E: 'Assembly, repair and diagnostics',
};

/**
 * One lesson. Same fields as the Grounding lesson, plus:
 *   • `section`: which of the five sections it belongs to;
 *   • `model`: the ONE honest line under the drawing that says what the
 *     simulation assumes (spec §5 "label each result as ideal, simplified…";
 *     default HOLD 15). Said once per page, never repeated in the points.
 */
export type ElectronicsLessonDef = {
  id: ElectronicsLessonId;
  num: number;
  section: SectionId;
  title: string;
  /** One sentence: what the learner will understand. Knowledge, never skills. */
  purpose: string;
  /** 3–6 short teaching points, plain age-13 American English. */
  points: string[];
  /** The drawing's caption and its KEY (every symbol and letter the drawing uses). */
  figure: { caption: string; key: string[] };
  /** What the simulation assumes, in one plain sentence starting "MODEL: ". */
  model: string;
  interaction: Interaction;
  /** Exactly three quick checks (owner standard for labs 1–2). */
  checks: QuickCheck[];
  checkUnit: string;
  takeaway: string;
  /** Glossary names for the chips (checked against the live glossary at Phase 8). */
  glossary: string[];
  details?: Detail[];
  tour: TourStop[];
  /** Local anchor ids the lesson introduces: each needs a Tour stop or a step. */
  introduces: string[];
  walkthrough: WalkStep[];
  /** YOUR TASK: the hands-on work that counts for the lesson's first unit (a
   *  simulator lesson; a cards lesson's task is its cards). Each line is done
   *  once every state its `proof` lists has been on the display at least once. */
  task?: TaskItem[];
};

/** One line of a lesson's task. `text` says what to do and what to look for,
 *  in the lesson's own words; `proof` holds ids of `interaction.states`. */
export type TaskItem = { id: string; text: string; proof: string[] };

// ── the final cases (spec §12) and Lesson 20's cases ────────────────────────

export type CaseId = 'case_a_cable' | 'case_b_preamp' | 'case_c_noise' | 'l20_troubleshooting';

/** One reading the learner can take on the case's bench. The bench writes it
 *  into the service record when it is taken; nothing is typed (HOLD 11). */
export type EvidenceDef = {
  id: string;
  /** The line the service record shows, without its value (the bench adds it). */
  label: string;
  /** Plain words: which instrument, which setting, which two points. */
  how: string;
  /** The bench settings that ARE this reading: control id → value id. When the
   *  bench is set this way and the learner taps LOG READING, the reading goes
   *  into the record. Controls not listed do not matter for this reading. */
  at: Readonly<Record<string, string>>;
};

/** One dock control of a case's bench (same shape as a lesson's controls). */
export type BenchControl = { id: string; label: string; range: string; note: string };

/**
 * One job of a case: a fixed, vetted variant (no shuffling in version 1).
 *   • `required`: readings that must be in the record before a diagnosis
 *     counts (spec: "require evidence, not guessing the fault name").
 *   • `stopWork`: a hazard job. The only accepted answer is the hazard card's
 *     stop choice; any probing fails the job (spec §3, §12 Case C).
 *   • `actionId: 'no_part'` style ids are how a job with NO failed part is
 *     written (spec §13: "at least one case where no fault exists").
 */
export type CaseJob = {
  id: string;
  /** Neutral name on screen ("JOB 1"); never hints at the fault. */
  label: string;
  /** What the customer reports for this job. */
  symptom: string;
  /** Engine fault key (engine/cases.ts). */
  faultId: string;
  stopWork?: true;
  required: string[];
  diagnosisId: string;
  actionId: string;
  /** Readings that must be taken AFTER the action to verify it. */
  verify: string[];
  /** Shown after the job is passed: what the evidence showed and why. */
  debrief: string;
};

export type CaseDef = {
  id: CaseId;
  title: string;
  /** The completion unit this case banks when every job is passed. */
  unit: string;
  /** What the learner is handed: the bench, the limits, what counts. */
  brief: string[];
  figure: { caption: string; key: string[] };
  model: string;
  /** The case bench's dock controls (3–7, the shared vocabulary). */
  controls: BenchControl[];
  /** The hazard check that opens every job (critical). */
  hazard: DecisionCard;
  evidence: EvidenceDef[];
  diagnoses: Choice[];
  actions: Choice[];
  jobs: CaseJob[];
  takeaway: string;
  glossary: string[];
};
