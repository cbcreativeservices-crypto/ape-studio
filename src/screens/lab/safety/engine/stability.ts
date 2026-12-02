/**
 * Pro Audio Safety Lab — Lesson 7's engine: the static stability model
 * (spec §6 Lesson 7; data/lesson07.ts). PURE, zero React / React Native:
 * node-loadable, so test/safetyEngines_20261201.test.ts imports it directly.
 *
 * An ideal rigid body on a level surface, gravity straight down, one flat
 * cross-section. Support half-width b (m) and the combined center-of-mass
 * projection offset x (m) from the base center:
 *   |x| < b  INSIDE     (in this idealized plane — never "approved")
 *   |x| = b  THRESHOLD  (on the edge)
 *   |x| > b  OUTSIDE    (loss of static stability: it tips about the edge)
 * The lesson's numbers: b = 0.4 m with x = 0.1 / 0.4 / 0.5 m.
 *
 * A CONDITION from the data (unknown rating, poor footing, wind, impact,
 * height change) forces HOLD whatever the ideal result says, and every
 * inspection scene but the approved pairing is a HOLD. There is no "safe"
 * verdict word anywhere: the words are INSIDE, THRESHOLD, OUTSIDE and HOLD.
 * Conceptual only — never a stand limit, ballast or wind calculation.
 */

/** The lesson's example numbers (m). */
export const L07 = { b: 0.4, inside: 0.1, threshold: 0.4, outside: 0.5 } as const;
/** The control ranges (data: BASE HALF-WIDTH b 0.1–0.8 m, OFFSET x 0–0.8 m). */
export const B_RANGE = { min: 0.1, max: 0.8 } as const;
export const X_RANGE = { min: 0, max: 0.8 } as const;

export type Placement = 'inside' | 'threshold' | 'outside';
export const PLACEMENT_LABEL: Readonly<Record<Placement, string>> = { inside: 'INSIDE', threshold: 'THRESHOLD', outside: 'OUTSIDE' };

export type Condition = 'none' | 'unknown_rating' | 'poor_footing' | 'wind' | 'impact' | 'height_change';
export const CONDITIONS: readonly Condition[] = ['none', 'unknown_rating', 'poor_footing', 'wind', 'impact', 'height_change'];
export const CONDITION_LABEL: Readonly<Record<Condition, string>> = {
  none: 'NONE',
  unknown_rating: 'UNKNOWN RATING',
  poor_footing: 'POOR FOOTING',
  wind: 'WIND',
  impact: 'IMPACT',
  height_change: 'HEIGHT CHANGE',
};

export type SceneId = 'approved' | 'stacked' | 'leg_blocked' | 'rack_unbraked' | 'public';
export const SCENES: readonly { id: SceneId; label: string; stateId: string; hold: boolean }[] = [
  { id: 'approved', label: 'APPROVED PAIRING', stateId: 'scene_approved', hold: false },
  { id: 'stacked', label: 'STACKED ON CASE', stateId: 'scene_stacked', hold: true },
  { id: 'leg_blocked', label: 'LEG BLOCKED', stateId: 'scene_leg_blocked', hold: true },
  { id: 'rack_unbraked', label: 'UNBRAKED RACK', stateId: 'scene_rack_unbraked', hold: true },
  { id: 'public', label: 'PUBLIC NEARBY', stateId: 'scene_public', hold: true },
];

export type ResponseId = 'restrict' | 'adjust' | 'keep';
export const RESPONSES: readonly { id: ResponseId; label: string; stateId: string }[] = [
  { id: 'restrict', label: 'RESTRICT AREA AND GET CORRECTION', stateId: 'response_restrict' },
  { id: 'adjust', label: 'ADJUST IT YOURSELF', stateId: 'response_unsafe' },
  { id: 'keep', label: 'KEEP GOING', stateId: 'response_unsafe' },
];

export type StabilityOk = {
  ok: true;
  b: number;
  x: number;
  placement: Placement;
  /** b − |x| (m): room left to the edge; negative = beyond it. */
  margin: number;
  /** A condition from the data is present: HOLD, whatever the placement. */
  hold: boolean;
  condition: Condition;
};
export type StabilityRefused = { ok: false; message: string };
export type StabilityResult = StabilityOk | StabilityRefused;

const EPS = 1e-9;
const fin = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** Where the projection falls, and whether a condition forces HOLD. */
export function staticStability(b: number, x: number, condition: Condition = 'none'): StabilityResult {
  if (!fin(b) || !fin(x)) return { ok: false, message: 'The half-width and the offset must be numbers.' };
  if (b <= 0) return { ok: false, message: 'A support base needs a half-width greater than zero.' };
  if (!CONDITIONS.includes(condition)) return { ok: false, message: 'Unknown condition.' };
  const ax = Math.abs(x);
  const margin = b - ax;
  const placement: Placement = Math.abs(margin) <= EPS ? 'threshold' : margin > 0 ? 'inside' : 'outside';
  return { ok: true, b, x, placement, margin: Math.abs(margin) <= EPS ? 0 : margin, hold: condition !== 'none', condition };
}

const CONDITION_STATE: Readonly<Record<Exclude<Condition, 'none'>, string>> = {
  unknown_rating: 'cond_unknown_rating',
  poor_footing: 'cond_footing',
  wind: 'cond_wind',
  impact: 'cond_height',
  height_change: 'cond_height',
};

const near = (a: number, c: number) => Math.abs(a - c) <= 1e-6;

/** Which of the lesson's states the page shows (null = free play). A scene
 *  (and its response) wins; then a condition (HOLD overrides the ideal
 *  result); then the lesson's three example placements at b = 0.4 m. */
export function lesson07StateId(s: { b: number; x: number; condition: Condition; scene: SceneId | null; response: ResponseId | null }): string | null {
  if (s.scene) {
    const sc = SCENES.find((q) => q.id === s.scene);
    if (!sc) return null;
    if (sc.hold && s.response) return RESPONSES.find((r) => r.id === s.response)?.stateId ?? null;
    return sc.stateId;
  }
  if (s.condition !== 'none') return CONDITION_STATE[s.condition] ?? null;
  const r = staticStability(s.b, s.x, 'none');
  if (!r.ok || !near(s.b, L07.b)) return null;
  if (near(Math.abs(s.x), L07.inside)) return 'inside';
  if (near(Math.abs(s.x), L07.threshold)) return 'threshold';
  if (near(Math.abs(s.x), L07.outside)) return 'outside';
  return null;
}

/** Every id lesson07StateId can return. */
export const LESSON07_STATE_IDS: readonly string[] = [
  'inside',
  'threshold',
  'outside',
  ...new Set(Object.values(CONDITION_STATE)),
  ...SCENES.map((s) => s.stateId),
  ...new Set(RESPONSES.map((r) => r.stateId)),
];

/** A length in meters for the readouts ("0.4 m", "0.45 m"). */
export function fmtM(m: number): string {
  if (!Number.isFinite(m)) return '—';
  const r = Math.round(m * 100) / 100;
  return `${Object.is(r, -0) ? 0 : r} m`;
}
