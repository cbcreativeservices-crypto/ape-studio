/**
 * Lesson 7 — the static stability page's model (what the learner sets; the
 * verdict comes from engine/stability.ts). PURE, zero React: node-loadable.
 *
 * The drawn object: a light base plate (half-width b) and post, an arm, and a
 * heavy load on top of the arm. The load carries LOAD_SHARE of the mass and
 * the base and post the rest (centered), so the combined center of mass sits
 * at x exactly when the load's center sits at x / LOAD_SHARE. Gravity only, a
 * level surface, one flat slice: a picture of the idea, not a calculator.
 */
import type { Condition, ResponseId, SceneId } from '../../engine/stability';

/** BASE HALF-WIDTH b: 0.1–0.8 m in 0.05 m steps (the data's range). */
export const B_STEPS: readonly number[] = Array.from({ length: 15 }, (_, i) => Math.round((0.1 + i * 0.05) * 100) / 100);
/** OFFSET x: 0–0.8 m in 0.05 m steps. */
export const X_STEPS: readonly number[] = Array.from({ length: 17 }, (_, i) => Math.round(i * 5) / 100);

export function stepAt(steps: readonly number[], v: number): number {
  const i = Math.round(Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0)) * (steps.length - 1));
  return steps[i];
}
export function laneOf(steps: readonly number[], value: number): number {
  let best = 0;
  for (let i = 1; i < steps.length; i++) if (Math.abs(steps[i] - value) < Math.abs(steps[best] - value)) best = i;
  return steps.length > 1 ? best / (steps.length - 1) : 0;
}

export type StabState = {
  b: number;
  x: number;
  condition: Condition;
  /** An inspection scene on the stage (null = the model). */
  scene: SceneId | null;
  /** The learner's response, per scene. */
  responses: Partial<Record<SceneId, ResponseId>>;
};

/** The page opens on the model, b = 0.4 m, x = 0.25 m, no condition. */
export const START: StabState = { b: 0.4, x: 0.25, condition: 'none', scene: null, responses: {} };

/** Moving the model (b, x or CONDITION) brings the model back to the stage. */
export const setB = (s: StabState, b: number): StabState => ({ ...s, b, scene: null });
export const setX = (s: StabState, x: number): StabState => ({ ...s, x, scene: null });
export const setCondition = (s: StabState, condition: Condition): StabState => ({ ...s, condition, scene: null });
export const openScene = (s: StabState, scene: SceneId): StabState => ({ ...s, scene });
export const respond = (s: StabState, r: ResponseId): StabState => (s.scene ? { ...s, responses: { ...s.responses, [s.scene]: r } } : s);
export const responseOf = (s: StabState): ResponseId | null => (s.scene ? (s.responses[s.scene] ?? null) : null);

/* ── the drawn body, in meters (y up from the floor) ────────────────────── */

export const LOAD_SHARE = 0.9;
export const BODY = {
  baseH: 0.05,
  postW: 0.05,
  postTop: 1.0,
  armH: 0.035,
  loadW: 0.26,
  loadH: 0.3,
  /** The combined center of mass's height (drawn dot). */
  comY: 1.1,
} as const;

export type MRect = { x: number; y: number; w: number; h: number };

/** The body's parts for half-width b and offset x (meters). */
export function bodyParts(b: number, x: number): { base: MRect; post: MRect; arm: MRect; load: MRect; com: { x: number; y: number }; loadX: number } {
  const loadX = x / LOAD_SHARE;
  const armX0 = Math.min(0, loadX);
  const armX1 = Math.max(0, loadX);
  return {
    base: { x: -b, y: 0, w: 2 * b, h: BODY.baseH },
    post: { x: -BODY.postW / 2, y: BODY.baseH, w: BODY.postW, h: BODY.postTop - BODY.baseH },
    arm: { x: armX0 - BODY.postW / 2, y: BODY.postTop, w: armX1 - armX0 + BODY.postW, h: BODY.armH },
    load: { x: loadX - BODY.loadW / 2, y: BODY.postTop + BODY.armH, w: BODY.loadW, h: BODY.loadH },
    com: { x, y: BODY.comY },
    loadX,
  };
}

/** The combined center of mass of the drawn parts (base + post share the
 *  rest of the mass, centered) — equals x by construction. */
export const combinedComX = (loadX: number): number => LOAD_SHARE * loadX + (1 - LOAD_SHARE) * 0;

/** The still "would tip" picture: the ghost leans this far about the edge. */
export const TIP_DEG = 12;

/* ── the drawing's KEY (one symbol per figure.key line, in order) ───────── */

export type KeySymbol = 'edges' | 'com' | 'projection' | 'offset' | 'placement' | 'condition' | 'hold' | 'restricted' | 'banner';
export const KEY_SYMBOLS: readonly KeySymbol[] = ['edges', 'com', 'projection', 'offset', 'placement', 'condition', 'hold', 'restricted', 'banner'];

/** Is the scene a hazard scene (a HOLD)? */
export const HAZARD_SCENES: readonly SceneId[] = ['stacked', 'leg_blocked', 'rack_unbraked', 'public'];

/** Where the projection lands: the engine's own rule (engine/stability.ts, |x| against b), repeated here so
 *  this file stays loadable without the engine. A test compares the two on every slider step. */
export type ModelPlacement = 'inside' | 'threshold' | 'outside';
export function modelPlacement(b: number, x: number): ModelPlacement {
  const margin = b - Math.abs(x);
  return Math.abs(margin) <= 1e-9 ? 'threshold' : margin > 0 ? 'inside' : 'outside';
}

/**
 * WHY THE MODEL HOLDS (owner answer C2, 2026-12-15): a CONDITION always holds, and so does a projection at
 * the edge of the base (THRESHOLD) or beyond it (OUTSIDE) with CONDITION on NONE. The STATUS readout, the
 * right plate on the drawing, the KEY's HOLD line and the red box all read this one answer. A condition
 * wins the wording ("HOLD · WIND"); null = no hold.
 */
export type HoldWhy = 'condition' | 'threshold' | 'outside';
export function modelHoldWhy(s: Pick<StabState, 'b' | 'x' | 'condition'>): HoldWhy | null {
  if (s.condition !== 'none') return 'condition';
  const p = modelPlacement(s.b, s.x);
  return p === 'inside' ? null : p;
}

export function holdOn(s: StabState): boolean {
  return s.scene ? HAZARD_SCENES.includes(s.scene) : modelHoldWhy(s) !== null;
}

/** Is this key line's symbol in the drawing now? (dimmer if not, never hidden) */
export function keyHere(k: KeySymbol, s: StabState): boolean {
  const model = s.scene === null;
  switch (k) {
    case 'edges':
    case 'com':
    case 'projection':
    case 'offset':
    case 'placement':
      return model;
    case 'condition':
      return model && s.condition !== 'none';
    case 'hold':
      return holdOn(s);
    case 'restricted':
      return !model && responseOf(s) === 'restrict' && HAZARD_SCENES.includes(s.scene as SceneId);
    case 'banner':
      return true;
    default:
      return true;
  }
}
