/**
 * Grounding & Electrical Fundamentals Lab — content types (Phase 2, owner go
 * 2026-11-29; plan Downloads/2026-11-29_GROUNDING_ELECTRICAL_LAB_PLAN.md,
 * decisions docs/labs/grounding-electrical/DECISIONS.md).
 *
 * PURE DATA TYPES, zero React. Lesson and capstone files under ./data fill
 * these shapes; test/groundingElectricalContent_20261129.test.ts validates
 * them (unique ids, every correct id exists, 2–3 checks per lesson, 15
 * capstone items of which 9 critical, no banned wording).
 *
 * Learner-text rules (owner decisions D6, D7, D10; charter §12; D58):
 *   • Plain American English. US first (120 V / 60 Hz) with 230 V / 50 Hz beside it.
 *   • No standards or authority names (AES48, AES54, NEC, OSHA, IEC as a
 *     standard). Connector family names engineers use (NEMA 5-15, IEC C13/C14)
 *     are allowed.
 *   • Safety may use must / never / stop. Nothing is ever called "safe" as a
 *     verdict on a system, circuit or setup.
 *   • No instructions to open equipment or panels, test live mains, bond
 *     neutral and earth, lift or defeat protective earth, or repair anything.
 *   • No human-body current or shock predictions. Virtual component numbers only.
 *   • Knowledge, never skills ("you can now…" / "you'll master…" are banned).
 */

export type LessonId =
  | 'l01_electricity'
  | 'l02_sources_ratings'
  | 'l03_distribution'
  | 'l04_grounding_paths'
  | 'l05_faults_protection'
  | 'l06_balanced'
  | 'l07_shields_phantom'
  | 'l08_ground_loops'
  | 'l09_routing'
  | 'l10_hum_buzz'
  | 'l11_troubleshooting'
  | 'l12_safe_operation';

/** One answer choice. Scored by `id`, never by position. */
export type Choice = {
  /** Stable answer id, unique within its question, e.g. 'a_stop'. */
  id: string;
  text: string;
  /** Why this choice is right or wrong — shown after answering. Required for
   *  every choice (checks test reasoning; every option gets an explanation). */
  why: string;
  /** A WRONG choice that would itself put people at risk (a ground-lift
   *  adapter, grabbing the person). Gets the stop-work styling when picked. */
  dangerous?: true;
  /** A wrong choice that is MORE careful than the right one (ESCALATE where REMOVE is enough). On a critical card it
   *  is an ordinary "Not quite.", never a STOP WORK failure. Absent on every other choice (audit pass 2, G2-007). */
  cautious?: true;
};

/** Content version of the lessons and capstone (decision D14: a later safety
 *  correction bumps it; credit already earned is never removed). */
export const GROUNDING_CONTENT_VERSION = 1;

/** A quick check at the end of a lesson (2–3 per lesson). */
export type QuickCheck = {
  /** Stable id, unique within the lab, e.g. 'l01_q1'. */
  id: string;
  prompt: string;
  choices: Choice[];
  correctId: string;
};

/** A decision card: a situation and the choices for it. Used by the matching,
 *  inspection, routing, fault-tree and scenario interactions. */
export type DecisionCard = {
  /** Stable id, unique within the lab. */
  id: string;
  title: string;
  /** What the learner reads before choosing: label text, symptoms, setting. */
  details: string[];
  choices: Choice[];
  correctId: string;
  /** True when a wrong answer here is a safety failure (shown with the
   *  stop-work styling and explained, never just marked wrong). */
  critical?: boolean;
};

/** A named state of a simulator page and the words shown for it. The numbers
 *  themselves come from the Phase 3 engines; this is the caption text. */
export type SimState = {
  id: string;
  label: string;
  /** What the display is showing in this state, in one or two sentences. */
  caption: string;
  /** Shown when this state is a hazard (stop-work alert). */
  alert?: string;
};

/** The hands-on part of a lesson. */
export type Interaction =
  | { kind: 'simulator'; unit: string; intro: string; states: SimState[]; controls: { id: string; label: string; range?: string; note?: string }[] }
  | { kind: 'cards'; unit: string; intro: string; cards: DecisionCard[] }
  | { kind: 'compare'; unit: string; intro: string; states: SimState[] };

/** A walkthrough step for the guided walkthrough engine (built by another
 *  session). Same do / notice / why shape as guidedLessons GuidedStep, plus
 *  the anchor it points at and, for a "do" step, the target that advances it.
 *  Anchor format (PROPOSED, to agree with the walkthrough session):
 *  'ge.<lessonNumber>.<controlOrDisplayId>', e.g. 'ge.01.volts'. */
export type WalkStep = {
  /** Stable step id, unique within the lesson, e.g. 'set_6v' (saved walkthrough
   *  progress is keyed by it — never renumber). */
  id: string;
  /** What the step lights up: the control, then the part to watch, e.g.
   *  ['ge.01.volts', 'ge.01.meter'] (walkthrough ruling: dim all but the focus). */
  anchor: string | readonly string[];
  do: string;
  notice: string;
  why: string;
  /** A control id + value (or state id) that counts as "done". Absent = a
   *  Next-button step. */
  target?: { control: string; value: string };
  needsSound?: true;
  /** false = the page must NOT offer "Show me" (the walkthrough setting the
   *  control for the learner). Required on every STOP / escalate pick and every
   *  card choice: a safety decision is always the learner's own. */
  showMe?: false;
};

/** One stop of a page's Tour (walkthrough shape: Tour → Try → Free play): it
 *  names one part of the page before the learner is asked to use it. */
export type TourStop = {
  /** Stable id, unique within the lesson. */
  id: string;
  anchor: string | readonly string[];
  /** One or two short sentences, student voice. */
  says: string;
};

/** Optional deeper reading behind a "More detail" toggle. */
export type Detail = { title: string; body: string[] };

export type LessonDef = {
  id: LessonId;
  num: number;
  title: string;
  /** Why this lesson matters, one or two sentences. */
  purpose: string;
  /** 2–5 short learning points. */
  points: string[];
  /** What the labeled drawing shows and the items its KEY lists (the key is
   *  always part of the drawing — owner rule 2026-11-12). */
  figure: { caption: string; key: string[] };
  interaction: Interaction;
  /** 2–3 quick checks; their unit clears when every one is answered correctly. */
  checks: QuickCheck[];
  checkUnit: string;
  takeaway: string;
  /** Glossary term names to link. PENDING exact-name verification against the
   *  live glossary (Comp A check, 2026-11-29) — only verified names ship. */
  glossary: string[];
  details?: Detail[];
  /** Tour stops shown before the Try steps on first visit. */
  tour: TourStop[];
  /** Every control and new idea this page introduces — each must get a Tour
   *  stop or a walkthrough step (walkthrough ruling H7: every new idea or
   *  control gets a callout). Ids match anchor suffixes, e.g. 'volts'. */
  introduces: string[];
  walkthrough: WalkStep[];
};

export type Production = 'studio' | 'portable_pa' | 'installed_av';

/** One scored capstone decision (C01–C15). */
export type CapstoneItem = {
  /** 'C01' … 'C15' — permanent once live. */
  id: string;
  production: Production;
  critical: boolean;
  situation: string;
  prompt: string;
  /** One correct answer and 2–3 credible wrong ones (misconceptions, never
   *  actionable dangerous procedures). */
  choices: Choice[];
  correctId: string;
  /** The reason, in one sentence (spec §16). */
  rationale: string;
  /** Where it is taught — remediation link for a wrong answer. */
  lessonRef: LessonId;
};
