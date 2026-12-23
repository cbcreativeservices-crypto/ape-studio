/**
 * Pro Audio Safety Lab — content types (owner 2026-12-01: "build the next lab
 * (safety) ... Once both are built i will review both"). Spec:
 * Downloads/Professional_Audio_Safety_Lab_Claude_Handoff.md. Decisions (defaults,
 * PAUSED for the owner's review): docs/labs/pro-audio-safety/DECISIONS.md.
 *
 * Shared shapes come from the Grounding & Electrical lab (same lesson standard,
 * same walkthrough format, same card/check behavior). PURE TYPES, zero React.
 *
 * Learner-text rules (same as the Grounding lab, plus spec §3):
 *   • Plain American English; no standards/authority names in learner text
 *     (NIOSH, OSHA, WHO named only in optional "More detail" where the spec needs
 *     the model's name: "recommended occupational exposure model").
 *   • Never call a site or setup "safe" as a verdict; say "simulated controls
 *     addressed", never "site safe". No compliance determination.
 *   • PPE alone never turns an uncontrolled major hazard into an approved state.
 *   • No graphic injury imagery, no alarms, no sound; no person drawn touching a
 *     hazard; hands are parked (draw no hands).
 *   • Knowledge, never skills ("you can now…" is banned).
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

export type SafetyLessonId =
  | 's01_culture_risk'
  | 's02_hearing'
  | 's03_monitors_audience'
  | 's04_ppe_tools'
  | 's05_lifting'
  | 's06_slips_trips'
  | 's07_stability'
  | 's08_docks_transport'
  | 's09_heights_rigging'
  | 's10_electrical_fire'
  | 's11_ergonomics'
  | 's12_outdoor'
  | 's13_communication'
  | 's14_emergency'
  | 's15_inspector';

/** Same lesson standard as the Grounding lab (anchors 'sa.NN.<id>'). */
export type SafetyLessonDef = {
  id: SafetyLessonId;
  num: number;
  title: string;
  purpose: string;
  /** 3–6 key teaching points (spec §3). */
  points: string[];
  figure: { caption: string; key: string[] };
  interaction: Interaction;
  /** 2–4 quick checks (spec §3). */
  checks: QuickCheck[];
  checkUnit: string;
  takeaway: string;
  /** Exact live glossary names only (verified later; unverified names are dropped). */
  glossary: string[];
  details?: Detail[];
  tour: TourStop[];
  introduces: string[];
  walkthrough: WalkStep[];
};

// ── Safety Inspector (Lesson 15 + the final inspection) ─────────────────────

export type Severity = 'minor' | 'serious' | 'potentially_fatal';
export type Urgency = 'routine' | 'hold_work' | 'emergency';
export type Decision = 'proceed' | 'correct' | 'hold' | 'emergency';
export type ControlLevel = 'elimination' | 'substitution' | 'engineering' | 'administrative' | 'ppe';
export type Group = 'crew' | 'performer' | 'public' | 'self';

/** One control a learner can choose for an object. */
export type ControlOption = {
  id: string;
  text: string;
  level: ControlLevel;
  /** Fit for THIS object's hazard (a valid control). */
  valid: boolean;
  /** Needs another authorized role: shows "pending qualified confirmation", not instant repair. */
  needsAuthorized?: true;
  /** An unsafe action (e.g. "tape the cord", "just wear boots"); choosing it fails a critical item. */
  unsafe?: true;
  why: string;
};

/** One inspectable object in an environment. */
export type InspectObject = {
  /** Stable id, unique within the environment. */
  id: string;
  label: string;
  /** What the learner sees when inspecting it (plain words, no answer given away). */
  observe: string;
  hazard: boolean;
  /** Safe distractor: a normal, acceptable item. Handling it with an unsafe action fails. */
  distractor?: true;
  critical?: true;
  severity?: Severity;
  exposed?: Group[];
  /** The decision this object calls for. */
  decision: Decision;
  controls: ControlOption[];
  /** Critical hazards (owner answer C1, 2026-12-23): the controls a learner MUST include. Every group must
   *  be met, and a group is met by any one of its control ids: [['a']] = a; [['a', 'b']] = a or b;
   *  [['a'], ['b']] = a and b. Without it, any one valid control is enough. */
  mustInclude?: readonly (readonly string[])[];
  /** Debrief text: why it is or is not a hazard, and the better control. */
  debrief: string;
  /** Position on the scene drawing, 0–1 in both axes (for hotspots and the list order). */
  at: { x: number; y: number };
};

export type EnvironmentId =
  | 'studio'
  | 'theater'
  | 'worship'
  | 'corporate'
  | 'festival'
  | 'home_studio'
  | 'install'
  | 'touring';

export type InspectEnvironment = {
  id: EnvironmentId;
  title: string;
  /** Role, task, site rules and resources given before inspecting (spec workflow). */
  brief: { role: string; task: string; rules: string[]; resources: string[] };
  /** Scene drawing caption + key (the key is part of the drawing). */
  figure: { caption: string; key: string[] };
  /** 6–10 objects; ≥ 4 hazards; ≥ 2 safe distractors. */
  objects: InspectObject[];
};

/** A vetted variant of an environment for the final assessment (spec §10). */
export type InspectVariant = {
  id: string;
  env: EnvironmentId;
  /** Object ids from the environment that appear in this variant (≥ 4 hazards, ≥ 2 critical, ≥ 2 distractors). */
  objectIds: string[];
};

// ── Final practical assessment (spec §11) ───────────────────────────────────

export type AssessmentItem = {
  /** 'F01' … 'F18' — permanent once live. */
  id: string;
  critical: boolean;
  situation: string;
  prompt: string;
  choices: Choice[];
  correctId: string;
  rationale: string;
  lessonRef: SafetyLessonId;
};
