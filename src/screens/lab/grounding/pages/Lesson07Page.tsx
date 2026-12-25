/**
 * Lesson 7 — Shields, chassis, signal isolation and phantom power (Grounding &
 * Electrical Fundamentals, Phase 4, page group B). A Rack Unit page (PageDef
 * `rack`), built like the approved Lesson 1 pilot:
 *
 *   STAGE  the shields / phantom drawing with its KEY (art/shields/scene.tsx),
 *          pinned; the bezel's read-only readouts SHIELD, PIN 1, PHANTOM and
 *          PE, all from the drawing's own model (art/shields/model.ts: the
 *          conductors decide whether the mic is powered). FULL SCREEN on.
 *   WELL   what the display shows (the lesson's own caption for the view, a
 *          WalkAnchor), the reading, TRY IT, three QUICK CHECKS (scored by
 *          choice id; a wrong answer explains and never locks), the takeaway,
 *          the glossary's words, MORE DETAIL (closed), the rack's NEXT.
 *   DOCK   SETUP (A, B, C) and PHANTOM (the three phantom views): tap keys
 *          over the six views of the lesson's 'compare' interaction.
 *
 * Every word the learner reads comes from data/lesson07.ts; the page adds
 * only the chrome. No sound, no motion. Progress: the page marks itself done
 * (PagedLab manualDone) once every quick check is right AND the PHANTOM view
 * “Phantom · Pin 1 open” has once been picked, the last state the guide asks
 * for (its last step of all only reads the key; owner answers D1 + D5,
 * 2026-12-15; handsOnGoal.ts).
 */
import { useMemo, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { colors } from '../../../../theme/tokens';
import { RackUnit } from '../../rack/RackUnit';
import type { BezelItem, DockParam } from '../../rack/rackTypes';
import type { PageCtx } from '../../kit/PagedLab';
import { WalkAnchor } from '../../../../features/lab/walkthrough/WalkAnchor';
import { WalkthroughHost } from '../../../../features/lab/walkthrough/WalkthroughHost';
import { useWalkState } from '../../../../features/lab/walkthrough/useWalkState';
import type { WalkBinding, WalkSetters } from '../../../../features/lab/walkthrough/types';
import { LESSON_07 } from '../data/lesson07';
import type { Interaction, SimState } from '../labTypes';
import { ShieldsStage, type ShieldsStageState } from '../art/shields/scene';
import { ALL_VIEWS, CONFIG_VIEWS, PHANTOM_VIEWS, START_VIEW, isPhantom, phantomPowered, type ViewId } from '../art/shields/model';
import { LessonEnd, LessonReading, NowBox, TryIt, partStyles } from './groupBParts';
import { GE07_LABELS } from './lesson07Walk';
import { GROUNDING_WALKS } from './groundingGuides';
import { goalLine } from './handsOnGoal';
import { useGoalReached } from './useGoalReached';

type Compare = Extract<Interaction, { kind: 'compare' }>;
const L = LESSON_07;
const CMP = L.interaction as Compare;
const STATE: Readonly<Record<string, SimState>> = Object.fromEntries(CMP.states.map((s) => [s.id, s]));
const WALK = GROUNDING_WALKS[7];

/** The one sentence the stage says about itself (charter §12). */
const MODEL_NOTE = 'Conceptual paths, not wiring instructions; every XLR is seen from its mating face.';

/** The short value each key shows for its views (the full name is read aloud). */
const SHORT: Readonly<Record<ViewId, string>> = {
  a_standard: 'A',
  b_one_end: 'B',
  c_transformer: 'C',
  p_normal: 'POWERED',
  p_open_pin1: 'PIN 1 OPEN',
  p_transformer: 'XFMR',
};

function glassHeight(winH: number): number | undefined {
  if (!(winH >= 760)) return undefined;
  return Math.max(290, Math.min(360, Math.round(winH * 0.42)));
}

const asView = (v: unknown): ViewId | null => (typeof v === 'string' && (ALL_VIEWS as readonly string[]).includes(v) ? (v as ViewId) : null);

export function Lesson07Page({ ctx, walkHost = false }: { ctx: PageCtx; walkHost?: boolean }) {
  const [view, setView] = useState<ViewId>(START_VIEW);
  // Every pick is a change the guide sees: picking the option that is already selected reported none, so a step
  // that asked for it could not finish (audit pass 2, G2-001). `picks` counts the picks.
  const [picks, setPicks] = useState(0);
  const bump = () => setPicks((n) => n + 1);
  const { height: winH } = useWindowDimensions();
  const phantom = isPhantom(view);
  const powered = phantomPowered(view);
  const caption = STATE[view]?.caption ?? '';

  const stageState: ShieldsStageState = { view, caption, keyItems: L.figure.key };

  // ── readouts (read-only bezel) ─────────────────────────────────────────
  const shield = view === 'b_one_end' ? 'ONE END' : view === 'p_open_pin1' ? 'BROKEN' : view === 'c_transformer' || view === 'p_transformer' ? 'EACH SIDE' : 'BOTH ENDS';
  const pin1 = view === 'p_normal' ? 'DC RETURN' : view === 'p_open_pin1' ? 'OPEN' : 'SHIELD';
  const bezel: BezelItem[] = [
    { k: 'SHIELD', v: shield, tint: view === 'b_one_end' || view === 'p_open_pin1' ? colors.orange : colors.amber, caption: 'its connection' },
    { k: 'PIN 1', v: pin1, tint: view === 'p_open_pin1' ? '#ff6b5e' : colors.amber, caption: 'its job here' },
    phantom
      ? { k: 'PHANTOM', v: powered ? 'POWERED' : 'NO POWER', vA11y: powered ? 'Phantom: the mic is powered' : 'Phantom: the mic gets no power', tint: powered ? colors.green : '#ff6b5e', caption: 'mic power' }
      : { k: 'PHANTOM', v: 'NOT SHOWN', vA11y: 'Phantom: not part of this view', tint: colors.textSub, caption: 'mic power' },
    { k: 'PE', v: 'INTACT', sub: phantom ? 'mixer' : 'both', vA11y: phantom ? 'Protective earth: intact on the mixer; the mic has no power cord' : 'Protective earth: intact on both devices', tint: '#7fe39a', caption: 'earth' },
  ];

  // ── the dock (every control) ───────────────────────────────────────────
  const params: DockParam[] = [
    {
      kind: 'options',
      id: 'config',
      label: GE07_LABELS.config,
      valueLabel: phantom ? '—' : SHORT[view],
      valueA11y: phantom ? 'none: a phantom view is on screen' : STATE[view]?.label,
      options: CONFIG_VIEWS.map((v) => ({ id: v, label: STATE[v]?.label ?? v, blurb: STATE[v]?.caption })),
      selectedId: phantom ? null : view,
      onSelect: (id) => {
        const v = asView(id);
        if (v) setView(v);
        bump();
      },
      sticky: true,
    },
    {
      kind: 'options',
      id: 'phantom',
      label: GE07_LABELS.phantom,
      valueLabel: phantom ? SHORT[view] : '—',
      valueA11y: phantom ? STATE[view]?.label : 'none: a shield setup is on screen',
      options: PHANTOM_VIEWS.map((v) => ({ id: v, label: STATE[v]?.label ?? v, blurb: STATE[v]?.caption })),
      selectedId: phantom ? view : null,
      onSelect: (id) => {
        const v = asView(id);
        if (v) setView(v);
        bump();
      },
      sticky: true,
    },
  ];

  // ── the walkthrough's view of this page (the lesson's control id: config)
  const walkState = useWalkState({ config: view, picks });
  const walkSetters = useMemo<WalkSetters>(
    () => ({
      config: {
        set: (v) => {
          const x = asView(v);
          if (x) setView(x);
        },
      },
    }),
    [],
  );
  const walk: WalkBinding = { walk: WALK, state: walkState, setters: walkSetters };
  // The hands-on part of "done" (owner answers D1 + D5): the state the guide asks for last, reached once.
  const goalReached = useGoalReached(WALK, walkState);

  const shown: SimState[] = STATE[view] ? [STATE[view]] : [];

  return (
    <>
      <RackUnit
        stage={{
          render: (w, h) => <ShieldsStage w={w} h={h} st={stageState} />,
          size: 'L',
          phoneHeight: glassHeight(winH),
          minWell: 96,
          bezel,
          modelNote: MODEL_NOTE,
          fullScreen: true,
          captionsId: 'grounding.l07',
        }}
        params={params}
        initialParam="config"
      >
        <View style={partStyles.well}>
          <WalkAnchor id="ge.07.caption">
            <NowBox shown={shown} />
          </WalkAnchor>

          <LessonReading lesson={L} />

          <TryIt
            intro={CMP.intro}
            rows={[
              { name: `${GE07_LABELS.config} · A, B, C`, note: CONFIG_VIEWS.map((v) => STATE[v]?.label).join(' · ') },
              { name: `${GE07_LABELS.phantom} · three views`, note: PHANTOM_VIEWS.map((v) => STATE[v]?.label).join(' · ') },
            ]}
          />

          <LessonEnd lesson={L} ctx={ctx} checksAnchor="ge.07.checks" goalReached={goalReached} goalLeft={goalReached || ctx.isDone ? null : goalLine(WALK, walkState)} />
        </View>
      </RackUnit>
      {walkHost ? <WalkthroughHost binding={walk} /> : null}
    </>
  );
}

