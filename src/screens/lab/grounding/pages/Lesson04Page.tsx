/**
 * Lesson 4 — Grounding, bonding and fault paths (Grounding & Electrical
 * Fundamentals, Phase 4, group A). A Rack Unit page (PageDef `rack`), built
 * to the approved Lesson 1 pilot:
 *
 *   STAGE  the fault-paths drawing with its KEY (art/faultPaths/scene.tsx),
 *          pinned; the bezel's read-only readouts LOAD PATH · PE · CHASSIS ·
 *          BREAKER / FUSE, all from the Phase 3 engine (evaluateFaultScenario).
 *          FULL SCREEN on.
 *   WELL   what the display shows (the lesson's own state captions, live; the
 *          PE MISSING alert with the stop-work styling), then the reading,
 *          three QUICK CHECKS, the takeaway, the glossary's words, MORE
 *          DETAIL (closed), and the rack's in-flow NEXT / FINISH.
 *   DOCK   one control: CASE, a read-only tap key with the four cases.
 *          Nothing on this page switches a ground off.
 *
 * Every word the learner reads comes from data/lesson04.ts (and the engine's
 * flags, shown as readout words); the page adds only the chrome. No sound.
 * Progress: the page marks itself done once every quick check is answered
 * correctly AND CASE has once been set to CLASS II, the state the guide asks
 * for last (owner answers D1 + D5, 2026-12-15; handsOnGoal.ts).
 */
import { useMemo, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { RackUnit } from '../../rack/RackUnit';
import type { DockParam } from '../../rack/rackTypes';
import type { PageCtx } from '../../kit/PagedLab';
import { WalkthroughHost } from '../../../../features/lab/walkthrough/WalkthroughHost';
import { useWalkState } from '../../../../features/lab/walkthrough/useWalkState';
import type { WalkBinding, WalkSetters } from '../../../../features/lab/walkthrough/types';
import { LESSON_04 } from '../data/lesson04';
import type { Interaction, SimState } from '../labTypes';
import { evaluateFaultScenario, lesson04StateId, type FaultCase } from '../engine/evaluateFaultScenario';
import { FaultPathsStage, type FaultStageState } from '../art/faultPaths/scene';
import { CASE_OPTIONS, START_CASE, faultReadouts, pictureFor, stopWords } from '../art/faultPaths/model';
import { LessonEnd, LessonReading, NowBox, partStyles, useLessonChecks } from './lessonPartsA';
import { GROUNDING_WALKS } from './groundingGuides';
import { goalLine } from './handsOnGoal';
import { useGoalReached } from './useGoalReached';

type Sim = Extract<Interaction, { kind: 'simulator' }>;
const L = LESSON_04;
const SIM = L.interaction as Sim;
const STATE: Readonly<Record<string, SimState>> = Object.fromEntries(SIM.states.map((s) => [s.id, s]));
const CTL = Object.fromEntries(SIM.controls.map((c) => [c.id, c])) as Record<'case', Sim['controls'][number]>;
const WALK = GROUNDING_WALKS[4];

/** The one sentence the stage says about itself (charter §12). */
const MODEL_NOTE = 'A conceptual picture of paths, not a wiring guide; AC reverses, so the arrows show the path, not a fixed direction.';

function glassHeight(winH: number): number | undefined {
  if (!(winH >= 760)) return undefined;
  return Math.max(290, Math.min(370, Math.round(winH * 0.43)));
}

export function Lesson04Page({ ctx, walkHost = false }: { ctx: PageCtx; walkHost?: boolean }) {
  const [caseId, setCaseId] = useState<FaultCase>(START_CASE);
  const [picks, setPicks] = useState(0);
  const result = useMemo(() => evaluateFaultScenario(caseId), [caseId]);
  const stateId = lesson04StateId(caseId);
  const shownState = STATE[stateId];
  const { height: winH } = useWindowDimensions();
  const stop = stopWords(STATE.pe_missing?.alert ?? '');

  const stageState: FaultStageState = {
    picture: pictureFor(result),
    keyItems: L.figure.key,
    stopHead: stop.head,
    stopLine: stop.line,
    summary: `${shownState?.label ?? ''}. ${result.notes.join(' ')}`,
  };

  // ── the dock (one read-only CASE key) ──────────────────────────────────
  const params: DockParam[] = [
    {
      kind: 'options',
      id: 'case',
      label: CTL.case.label,
      valueLabel: CASE_OPTIONS.find((o) => o.id === caseId)?.label ?? '',
      options: CASE_OPTIONS.map((o) => ({ id: o.id, label: o.label, blurb: STATE[o.id]?.caption })),
      selectedId: caseId,
      onSelect: (id) => {
        const hit = CASE_OPTIONS.find((o) => o.id === id);
        if (hit) setCaseId(hit.id);
        // Every pick is a change the guide sees: picking the case that is already shown reported none, so a step
        // that asked for it could not finish (audit pass 2, G2-001).
        setPicks((n) => n + 1);
      },
      sticky: true,
    },
  ];

  // ── the walkthrough's view of this page (control ids from the data) ─────
  const walkState = useWalkState({ case: caseId, picks });
  // CASE gets no setter: every step is the learner's own tap, and PE MISSING
  // is a stop-work view (lesson04 showMe: false).
  const walkSetters = useMemo<WalkSetters>(() => ({}), []);
  const walk: WalkBinding = { walk: WALK, state: walkState, setters: walkSetters };

  // The hands-on part of "done" (owner answers D1 + D5): the state the guide asks for last, reached once.
  const goalReached = useGoalReached(WALK, walkState);
  const { answers, allRight, pick } = useLessonChecks(L, ctx, goalReached);

  return (
    <>
      <RackUnit
        stage={{
          render: (w, h) => <FaultPathsStage w={w} h={h} st={stageState} />,
          size: 'L',
          phoneHeight: glassHeight(winH),
          minWell: 96,
          bezel: faultReadouts(result),
          modelNote: MODEL_NOTE,
          fullScreen: true,
          captionsId: 'grounding.l04',
        }}
        params={params}
        initialParam="case"
      >
        <View style={partStyles.well}>
          {/* The box is headed STOP WORK already, so the alert drops its own leading "STOP WORK." here (it read the
              same two words twice in a row; audit pass 2 again, G2-A-006). The plate on the drawing still takes its
              head from the data line. */}
          <NowBox shown={shownState ? [{ ...shownState, alert: shownState.alert?.replace(/^STOP WORK\.\s+/, '') }] : []} alertHead="⚠ STOP WORK" stop={!!shownState?.alert} />
          <LessonReading L={L} intro={SIM.intro} controls={SIM.controls} />
          <LessonEnd L={L} anchor="ge.04.checks" answers={answers} allRight={allRight} onPick={pick} goalLeft={goalReached || ctx.isDone ? null : goalLine(WALK, walkState)} />
        </View>
      </RackUnit>
      {walkHost ? <WalkthroughHost binding={walk} /> : null}
    </>
  );
}
