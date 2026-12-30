/**
 * Pro Audio Safety Lab, Lesson 7 — Stability, falling equipment and crushing
 * hazards: the static stability model. A Rack Unit page (PageDef `rack`),
 * built to the Grounding lab's approved Lesson 1 / Lesson 3 pages:
 *
 *   STAGE  the side view with its KEY (art/c_stability/scene.tsx), pinned; the
 *          bezel's read-only readouts b · x · PROJECTION · STATUS from the
 *          engine (engine/stability.ts), or the scene's SCENE · STATUS ·
 *          RESPONSE. FULL SCREEN on.
 *   WELL   what the display shows (the lesson's own captions, live, with their
 *          HOLD / STOP alerts), the reading, three QUICK CHECKS, the takeaway,
 *          MORE DETAIL (closed), NEXT / FINISH.
 *   DOCK   BASE HALF-WIDTH b and OFFSET x (faders that follow the finger),
 *          CONDITION, SCENE and RESPONSE (tap keys).
 *
 * The words are INSIDE / THRESHOLD / OUTSIDE and HOLD — never "safe". A
 * condition always overrides the ideal result, and STATUS reads HOLD at
 * THRESHOLD and at OUTSIDE too (owner answer C2, 2026-12-15). Tipping is a
 * still "would tip" picture. RESPONSE is always the learner's own pick (no
 * "Show me"). No sound. Progress: local only; the page marks itself done once
 * every check is right AND the model has once been in the state the guide's
 * last step asks for (owner answer D1, 2026-12-15; pages/simGoal.ts).
 */
import { useMemo, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { colors } from '../../../../theme/tokens';
import { RackUnit } from '../../rack/RackUnit';
import type { BezelItem, DockParam } from '../../rack/rackTypes';
import type { PageCtx } from '../../kit/PagedLab';
import { WalkthroughHost } from '../../../../features/lab/walkthrough/WalkthroughHost';
import { useWalkState } from '../../../../features/lab/walkthrough/useWalkState';
import type { WalkBinding, WalkSetters } from '../../../../features/lab/walkthrough/types';
import { SAFETY_LESSON_07 } from '../data/lesson07';
import type { Interaction, SimState } from '../labTypes';
import {
  CONDITIONS, CONDITION_LABEL, PLACEMENT_LABEL, RESPONSES, SCENES, fmtM, lesson07StateId, staticStability,
  type Condition, type ResponseId, type SceneId, type StabilityResult,
} from '../engine/stability';
import { StabilityStage, type StabilityStageState } from '../art/c_stability/scene';
import { B_STEPS, HAZARD_SCENES, START, X_STEPS, holdOn, laneOf, modelHoldWhy, openScene, respond, responseOf, setB, setCondition, setX, stepAt, type StabState } from '../art/c_stability/model';
import { NowBoxC, SafetyLessonEnd, SafetyReading, partStyles, useSafetyChecks, useSimGoal } from './groupCParts';
import { SAFETY_WALKS } from './safetyGuides';
import { simGoalLine } from './simGoal';

type Sim = Extract<Interaction, { kind: 'simulator' }>;
const L = SAFETY_LESSON_07;
const SIM = L.interaction as Sim;
const STATE: Readonly<Record<string, SimState>> = Object.fromEntries(SIM.states.map((s) => [s.id, s]));
const CTL = Object.fromEntries(SIM.controls.map((c) => [c.id, c])) as Record<'half_width' | 'offset' | 'condition' | 'scene' | 'response', Sim['controls'][number]>;
const WALK = SAFETY_WALKS[7];

const MODEL_NOTE = 'An idealized side view of one rigid object, gravity only; it never rates real equipment.';
const RESPONSE_LOCKED_NONE = 'Open a SCENE first: a response belongs to a scene.';
const RESPONSE_LOCKED_APPROVED = 'Nothing in this scene shows a hazard, so there is nothing to respond to.';

const placementTint = (r: StabilityResult): string => (!r.ok ? colors.orange : r.placement === 'outside' ? '#ff6b5e' : r.placement === 'threshold' ? colors.amber : '#8fb8ff');

/**
 * STATUS (owner answer C2, 2026-12-15): HOLD whenever a CONDITION is set, and also at THRESHOLD and at
 * OUTSIDE with CONDITION on NONE. The second line says why: the condition's name, or the placement. The
 * drawing's right plate (art/c_stability/scene plateWords) and the red box's head read the same answer.
 */
function statusItem(s: StabState, r: Extract<StabilityResult, { ok: true }>): BezelItem {
  const why = modelHoldWhy(s);
  if (!why) return { k: 'STATUS', v: '—', tint: colors.textSub, vA11y: 'No hold: the projection is inside the base and no condition is set' };
  const reason = why === 'condition' ? CONDITION_LABEL[r.condition] : PLACEMENT_LABEL[why];
  return { k: 'STATUS', v: 'HOLD', sub: reason, tint: '#ff6b5e', vA11y: `Hold: ${reason.toLowerCase()}` };
}

/** The bezel's words (read-only readouts). */
export function stabilityBezel(s: StabState, r: StabilityResult): BezelItem[] {
  if (s.scene) {
    const sc = SCENES.find((q) => q.id === s.scene);
    const hazard = HAZARD_SCENES.includes(s.scene);
    const resp = responseOf(s);
    return [
      { k: 'SCENE', v: sc?.label ?? '—', flex: 1.4 },
      { k: 'STATUS', v: hazard ? 'HOLD' : 'NO HAZARD SHOWN', tint: hazard ? '#ff6b5e' : colors.textSub, vA11y: hazard ? 'Hold' : 'No hazard shown in this scene' },
      { k: 'RESPONSE', kNarrow: 'RESP.', v: !hazard ? '—' : resp === 'restrict' ? 'RESTRICTED' : resp ? 'STOP' : 'NOT CHOSEN', tint: resp && resp !== 'restrict' ? '#ff6b5e' : undefined },
    ];
  }
  if (!r.ok) return [{ k: 'READOUT', v: 'NO VALUE', vA11y: r.message, tint: colors.orange }];
  return [
    { k: 'b · HALF-WIDTH', kNarrow: 'b', v: fmtM(r.b), caption: 'base edge' },
    { k: 'x · OFFSET', kNarrow: 'x', v: fmtM(Math.abs(r.x)), caption: 'from center' },
    {
      k: 'PROJECTION',
      kNarrow: 'PROJ.',
      v: PLACEMENT_LABEL[r.placement],
      tint: placementTint(r),
      flex: 1.3,
      vA11y: `In this idealized model, the projection reads ${PLACEMENT_LABEL[r.placement].toLowerCase()}`,
      caption: 'model only',
    },
    statusItem(s, r),
  ];
}

/** The model in words (free play, and the drawing's spoken summary). A
 *  free-play THRESHOLD or OUTSIDE (any b, any x) carries the lesson's own
 *  alert, as the example states do: the hold never depends on hitting 0.4 / 0.5 m. */
export function modelLine(s: StabState, r: StabilityResult): string {
  if (s.scene) return `Inspection scene: ${SCENES.find((q) => q.id === s.scene)?.label.toLowerCase() ?? ''}.`;
  if (!r.ok) return r.message;
  const head = `Base half-width b = ${fmtM(r.b)}, offset x = ${fmtM(Math.abs(r.x))}.`;
  const where =
    r.placement === 'inside'
      ? ` The projection is INSIDE the base in this idealized model, ${fmtM(r.margin)} from the edge. Inside never means approved.`
      : r.placement === 'threshold'
        ? ` The projection sits exactly on the edge: THRESHOLD. ${STATE.threshold?.alert ?? ''}`
        : ` The projection is OUTSIDE, ${fmtM(-r.margin)} beyond the edge: the ideal object would tip over that edge. ${STATE.outside?.alert ?? ''}`;
  return `${head}${where}${r.hold ? ` HOLD: ${CONDITION_LABEL[r.condition].toLowerCase()} overrides the ideal result.` : ''}`;
}

/** The red box for a THRESHOLD or OUTSIDE that is not one of the lesson's example states (b other than
 *  0.4 m, or another x): the example state's own caption and alert, with this model's numbers. */
export function edgeState(s: StabState, r: StabilityResult, stateId: string | null): SimState | null {
  if (s.scene || stateId || !r.ok || r.placement === 'inside' || s.condition !== 'none') return null;
  const base = STATE[r.placement];
  if (!base?.alert) return null;
  const caption = r.placement === 'outside' ? (base.caption ?? '').replace('0.1 m beyond the edge', `${fmtM(-r.margin)} beyond the edge`) : base.caption;
  return { id: `free_${r.placement}`, label: `b = ${fmtM(r.b)}, x = ${fmtM(Math.abs(r.x))}`, caption, alert: base.alert };
}

function glassHeight(winH: number): number | undefined {
  if (!(winH >= 760)) return undefined;
  return Math.max(300, Math.min(390, Math.round(winH * 0.45)));
}

export function SafetyLesson07Page({ ctx, walkHost = false }: { ctx: PageCtx; walkHost?: boolean }) {
  const [s, setS] = useState<StabState>(START);
  // Every pick counts as a change the guide sees, also a pick of what is already selected (audit pass 2,
  // 2026-12-14, G2-001: the guide judges a step only after the page reports a change).
  const [picks, setPicks] = useState(0);
  const picked = () => setPicks((n) => n + 1);
  const result = useMemo(() => staticStability(s.b, s.x, s.condition), [s.b, s.x, s.condition]);
  const resp = responseOf(s);
  const stateId = lesson07StateId({ b: s.b, x: s.x, condition: s.condition, scene: s.scene, response: resp });
  const { height: winH } = useWindowDimensions();
  const sceneHazard = !!s.scene && HAZARD_SCENES.includes(s.scene);

  const stageState: StabilityStageState = { s, result, keyItems: L.figure.key, summary: `A side view. ${modelLine(s, result)}${holdOn(s) ? ' STATUS reads HOLD.' : ''}` };

  // ── the dock (every control) ───────────────────────────────────────────
  const params: DockParam[] = [
    {
      kind: 'fader',
      id: 'half_width',
      label: CTL.half_width.label,
      // The guide asks for this slider by name (lane:half_width); the rack binds a requested slider by `anchor` (S2-009).
      anchor: 'half_width',
      value: laneOf(B_STEPS, s.b),
      onChange: (v) => setS((q) => setB(q, stepAt(B_STEPS, v))),
      format: (v) => `b ${fmtM(stepAt(B_STEPS, v))}`,
      formatShort: (v) => fmtM(stepAt(B_STEPS, v)),
      steps: B_STEPS.length,
    },
    {
      kind: 'fader',
      id: 'offset',
      label: CTL.offset.label,
      // The guide asks for this slider by name (lane:offset); the rack binds a requested slider by `anchor` (S2-009).
      anchor: 'offset',
      value: laneOf(X_STEPS, s.x),
      onChange: (v) => setS((q) => setX(q, stepAt(X_STEPS, v))),
      format: (v) => `x ${fmtM(stepAt(X_STEPS, v))}`,
      formatShort: (v) => fmtM(stepAt(X_STEPS, v)),
      steps: X_STEPS.length,
    },
    {
      kind: 'options',
      id: 'condition',
      label: CTL.condition.label,
      valueLabel: s.condition === 'none' ? 'NONE' : CONDITION_LABEL[s.condition].split(' ')[0],
      valueA11y: CONDITION_LABEL[s.condition],
      options: CONDITIONS.map((c) => ({
        id: c,
        label: CONDITION_LABEL[c],
        blurb: c === 'none' ? 'The ideal model alone: a level, firm surface and gravity only.' : STATE[lesson07StateId({ b: s.b, x: s.x, condition: c, scene: null, response: null }) ?? '']?.caption,
      })),
      selectedId: s.condition,
      onSelect: (id) => {
        picked();
        setS((q) => setCondition(q, (CONDITIONS as readonly string[]).includes(id) ? (id as Condition) : 'none'));
      },
      sticky: true,
    },
    {
      kind: 'options',
      id: 'scene',
      label: CTL.scene.label,
      valueLabel: s.scene ? (SCENES.find((q) => q.id === s.scene)?.label.split(' ')[0] ?? '—') : 'MODEL',
      valueA11y: s.scene ? SCENES.find((q) => q.id === s.scene)?.label : 'the model',
      // MODEL first: the way back from a scene to the side view (without it,
      // only moving b / x / CONDITION left a scene).
      options: [{ id: 'model', label: 'MODEL', blurb: MODEL_NOTE }, ...SCENES.map((sc) => ({ id: sc.id, label: sc.label, blurb: STATE[sc.stateId]?.caption }))],
      selectedId: s.scene ?? 'model',
      onSelect: (id) => {
        picked();
        setS((q) => (id === 'model' ? { ...q, scene: null } : SCENES.some((sc) => sc.id === id) ? openScene(q, id as SceneId) : q));
      },
      sticky: true,
    },
    {
      kind: 'options',
      id: 'response',
      label: CTL.response.label,
      valueLabel: resp === 'restrict' ? 'RESTRICT' : resp === 'adjust' ? 'ADJUST' : resp === 'keep' ? 'KEEP GOING' : '—',
      valueA11y: resp ? RESPONSES.find((r) => r.id === resp)?.label : 'none chosen',
      options: RESPONSES.map((r) => ({ id: r.id, label: r.label })),
      selectedId: resp,
      onSelect: (id) => {
        picked();
        setS((q) => (RESPONSES.some((r) => r.id === id) ? respond(q, id as ResponseId) : q));
      },
      sticky: true,
      ...(!s.scene ? { locked: RESPONSE_LOCKED_NONE } : !sceneHazard ? { locked: RESPONSE_LOCKED_APPROVED } : null),
    },
  ];

  // ── the walkthrough's view of this page (control ids from the data) ─────
  const walkState = useWalkState({
    state: stateId ?? undefined,
    half_width: s.b,
    offset: s.x,
    condition: s.condition,
    // 'model' while no scene is open, so the guide can ask for the side view (K07.model).
    scene: s.scene ?? 'model',
    response: resp ?? undefined,
    picks,
  });
  const walkSetters = useMemo<WalkSetters>(
    () => ({
      half_width: { set: (v) => typeof v === 'number' && setS((q) => setB(q, stepAt(B_STEPS, laneOf(B_STEPS, v)))), slider: true, pos: (v) => laneOf(B_STEPS, v) },
      offset: { set: (v) => typeof v === 'number' && setS((q) => setX(q, stepAt(X_STEPS, laneOf(X_STEPS, v)))), slider: true, pos: (v) => laneOf(X_STEPS, v) },
      condition: { set: (v) => setS((q) => setCondition(q, (CONDITIONS as readonly string[]).includes(String(v)) ? (v as Condition) : 'none')) },
      // SCENE and RESPONSE get no setter: inspecting a scene and the hold
      // decision are always the learner's own.
    }),
    [],
  );
  const walk: WalkBinding = { walk: WALK, state: walkState, setters: walkSetters };

  const goalReached = useSimGoal(WALK, walkState);
  const { answers, allRight, pick } = useSafetyChecks(L, ctx, goalReached);
  const sceneState = s.scene ? SCENES.find((q) => q.id === s.scene)?.stateId : undefined;
  // C2: a free-play THRESHOLD or OUTSIDE (any b, any x, CONDITION on NONE) gets the same red HOLD box as the
  // lesson's two example states, with the lesson's own words: the box never depends on hitting 0.4 / 0.5 m.
  const freeEdge = edgeState(s, result, stateId);
  const shown: SimState[] = s.scene
    ? [sceneState && STATE[sceneState], stateId && stateId !== sceneState ? STATE[stateId] : undefined].filter((x): x is SimState => !!x)
    : stateId && STATE[stateId]
      ? [STATE[stateId]]
      : freeEdge
        ? [freeEdge]
        : [];

  return (
    <>
      <RackUnit
        stage={{
          render: (w, h) => <StabilityStage w={w} h={h} st={stageState} />,
          size: 'L',
          phoneHeight: glassHeight(winH),
          minWell: 96,
          bezel: stabilityBezel(s, result),
          modelNote: MODEL_NOTE,
          fullScreen: true,
          captionsId: 'safety.l07',
        }}
        params={params}
        initialParam="offset"
      >
        <View style={partStyles.well}>
          <NowBoxC shown={shown} fallback={modelLine(s, result)} headOf={(st) => (st.id === 'response_unsafe' ? '⚠ STOP' : '⚠ HOLD')} stopIds={['response_unsafe']} />
          <SafetyReading L={L} intro={SIM.intro} controls={SIM.controls} />
          <SafetyLessonEnd L={L} anchor="sa.07.checks" answers={answers} allRight={allRight} onPick={pick} goalLeft={goalReached || ctx.isDone ? null : simGoalLine(WALK, walkState)} />
        </View>
      </RackUnit>
      {walkHost ? <WalkthroughHost binding={walk} /> : null}
    </>
  );
}
