/**
 * Guided-Lesson content model (v4 MASTER §5 — the REQUIRED per-control lesson
 * stack: Definition · Formula · Practical uses · Common mistakes · Pro tips).
 *
 * This is the typed content layer behind every lab's Guided Lessons. It is
 * authored ONCE (see content.ts) from the two approved companion specs
 * (docs/APE_LAB_CONTROLS_AND_COMMON_MISTAKES_5LABS… and …COMMON_MISTAKES_11LABS…)
 * and rendered everywhere by one reusable sheet (GuidedLessonSheet). This is the
 * content pipeline the spec flags as risk R6 — Common Mistakes for every control.
 *
 * Honesty: content is standard signal-processing fundamentals (high confidence);
 * nothing here is an invented product requirement. Control ranges/defaults are
 * the industry-conventional proposals from the companions (confirm/override per
 * house style — they are not locked engine values).
 */

/** ADDITIVE (guided walkthrough, owner 2026-11-29): a step may also carry
 *  its walkthrough wiring (id, anchor, noticeAnchor, done) inline, so the
 *  words and the wiring stay in one place. The LEARN tab ignores them. */
import type { StepWiring } from '../walkthrough/types';

/** Stable lab identifiers — the 16 audio labs (v4 MASTER §7) + capstone +
 *  the expansion labs (owner request 2026-07-26). */
export type LabId =
  | 'eq'
  | 'delay'
  | 'reverb'
  | 'chorus'
  | 'flanger'
  | 'phaser'
  | 'compression'
  | 'gate'
  | 'limiter'
  | 'distortion'
  | 'noise'
  | 'phase'
  | 'harmonic'
  | 'oscillator'
  | 'stereo'
  | 'harmonograph'
  | 'chain' // Signal Chain Builder (Pillar B capstone, §8)
  | 'bass' // Bass Guitar Lab — string division / harmonics / intervals
  | 'autotune' // Autotune Lab — pitch correction on the cents grid
  | 'fm' // FM Synth Lab — carrier + modulator, ratio, index, sidebands
  | 'binaural' // Binaural Panner Lab — ITD/ILD localization (simplified model)
  | 'modular' // Modular Synth Lab — VCO→VCF→VCA + LFO/ENV/SEQ signal flow
  | 'foundations' // Foundations of Sound — the prerequisite mental model
  | 'mic' // Microphone Principles — visual-first (owner 2026-07-29)
  | 'speaker' // Speaker Placement & Coverage — visual-first (owner 2026-07-29)
  | 'tube' // Vacuum Tube Fundamentals — visual-first (owner 2026-07-29)
  | 'digital' // Digital Audio Sampling & Conversion Lab — standalone (owner 2026-07-29)
  | 'wave' // Wave Physics Laboratory — Pillar C Room Builder + 15 modules (launch 2026-07-29)
  | 'meter' // Visual Audio Analysis Lab — reading professional meters (owner 2026-07-29)
  | 'cymatics'; // Cymatics Lab: Sound Made Visible — Chladni plates, resonance, modes (owner GO 2026-09-16)

/** Native-engine feasibility tier (v4 MASTER §12) — informational. */
export type LabTier = 'T1' | 'T2' | 'T3';

/** One control's lesson. `name` is always present; the richer fields are filled
 *  where the companions authored per-control detail (Labs 5/6/8/9/15 today) and
 *  fall back to the lab-level lesson otherwise. */
export type ControlLesson = {
  /** Stable key (kebab/snake) for lookup + analytics. */
  key: string;
  name: string;
  /** What the control does. */
  definition?: string;
  /** Conventional range · default (e.g. "0.05–10 Hz · default ~0.2 Hz"). */
  range?: string;
  /** Practical use / when to reach for it. */
  practical?: string;
  /** Marks advanced / optional controls so the UI can flag them. */
  advanced?: boolean;
};

/** One GUIDED STEP (owner HOLD 1 = YES, 2026-11-08): what to do on the screen,
 *  what to notice, and why it matters. Rendered numbered "1", "2", … (never
 *  "1 of 5"). */
export type GuidedStep = {
  do: string;
  notice: string;
  why: string;
  /** ADDITIVE (lab fix round 2026-11-14, report section 3 row 3): this step's
   *  NOTICE can only be heard (nothing on screen shows it), so the sheet draws
   *  S3's NEEDS SOUND tag beside it. A marker, never a lock. */
  needsSound?: true;
} & StepWiring;

/** The renderable content the GuidedLessonSheet actually uses — shared by lab
 *  lessons AND the measurement tools' control help (which are not LabIds). A
 *  LabLesson satisfies this structurally. */
export type LessonContent = {
  name: string;
  tagline?: string;
  whatItIs: string;
  controls: ControlLesson[];
  commonMistakes: string[];
  proTips: string[];
  formula: string;
  /** WHAT YOU WILL UNDERSTAND — knowledge outcomes (never skills). */
  outcomes?: string[];
  /** GUIDED STEPS — a short walk-through on this screen. */
  steps?: GuidedStep[];
};

/** A full lab lesson: the lab-level stack + its controls. */
export type LabLesson = {
  id: LabId;
  /** Spec order 1..16. */
  num: number;
  name: string;
  tier: LabTier;
  /** One-line hook. */
  tagline?: string;
  /** Definition / overview of the effect. */
  whatItIs: string;
  controls: ControlLesson[];
  /** The mandatory Common-Mistakes element (never empty). */
  commonMistakes: string[];
  proTips: string[];
  /** Teaching formula / concept note. */
  formula: string;
  /** WHAT YOU WILL UNDERSTAND — knowledge outcomes (never skills). */
  outcomes?: string[];
  /** GUIDED STEPS — a short walk-through on this screen. */
  steps?: GuidedStep[];
};
