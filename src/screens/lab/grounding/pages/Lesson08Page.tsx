/**
 * Lesson 8 — Ground loops and signal isolation (Grounding & Electrical
 * Fundamentals, Phase 4, page group B). A Rack Unit page (PageDef `rack`),
 * built like the approved Lesson 1 pilot:
 *
 *   STAGE  the mixer-and-speaker drawing with its KEY and the modeled noise
 *          meter (art/groundLoop/scene.tsx), pinned; the bezel's read-only
 *          readouts NOISE · MODEL, LOOP PATHS and PE, all from the engine's
 *          illustrative model (engine/hum.ts groundLoopModel). FULL SCREEN on.
 *   WELL   what the display shows (the lesson's own caption), the reading,
 *          TRY IT, three QUICK CHECKS (scored by choice id; never locking),
 *          the takeaway, the glossary's words, MORE DETAIL (closed), NEXT.
 *   DOCK   SCENARIO (the lesson's five scenarios) and SHOW PATHS (on / off).
 *          No control here takes away protective earth: PE is drawn and read
 *          out as intact in every state.
 *
 * Every word the learner reads comes from data/lesson08.ts; the page adds
 * only the chrome. No sound. Progress: the page marks itself done (PagedLab
 * manualDone) once every quick check is right AND SCENARIO has once been set
 * to “Radio interference”, the state the guide asks for last (owner answers
 * D1 + D5, 2026-12-15; handsOnGoal.ts).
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
import { LESSON_08 } from '../data/lesson08';
import type { Interaction, SimState } from '../labTypes';
import { GroundLoopStage, type LoopStageState } from '../art/groundLoop/scene';
import { L08_SCENARIOS, START, groundLoopModel, noiseShort, type L08ScenarioId } from '../art/groundLoop/model';
import { LessonEnd, LessonReading, NowBox, TryIt, partStyles } from './groupBParts';
import { GROUNDING_WALKS } from './groundingGuides';
import { goalLine } from './handsOnGoal';
import { useGoalReached } from './useGoalReached';
import { lessonGlass } from './lessonGlass';

type Sim = Extract<Interaction, { kind: 'simulator' }>;
const L = LESSON_08;
const SIM = L.interaction as Sim;
const STATE: Readonly<Record<string, SimState>> = Object.fromEntries(SIM.states.map((s) => [s.id, s]));
const CTL = Object.fromEntries(SIM.controls.map((c) => [c.id, c])) as Record<'scenario' | 'paths', Sim['controls'][number]>;
const WALK = GROUNDING_WALKS[8];

/** The one sentence the stage says about itself (spec §11: said once). */
const MODEL_NOTE = 'An illustrative model, not measurements; the arrows trace each loop, not a current’s direction or speed.';

/** The SCENARIO key's short value (the full name is read aloud). */
const SHORT: Readonly<Record<L08ScenarioId, string>> = {
  s1_healthy: 'HEALTHY',
  s2_susceptible: 'OLD INPUT',
  s3_isolator: 'ISOLATOR',
  s4_second_path: '2ND PATH',
  s5_rf: 'RADIO',
};

/** The display's share of a tall phone (the drawing and its key share it); a short phone has its own rule
 *  (lessonGlass). */
const GLASS = { share: 0.42, lo: 290, hi: 360 } as const;

const asScenario = (v: unknown): L08ScenarioId | null => (typeof v === 'string' && (L08_SCENARIOS as readonly string[]).includes(v) ? (v as L08ScenarioId) : null);

export function Lesson08Page({ ctx, walkHost = false }: { ctx: PageCtx; walkHost?: boolean }) {
  const [scenario, setScenario] = useState<L08ScenarioId>(START.scenario);
  const [paths, setPaths] = useState<boolean>(START.paths);
  // Every pick is a change the guide sees: picking the option that is already selected reported none, so a step
  // that asked for it could not finish (audit pass 2, G2-001). `picks` counts the picks.
  const [picks, setPicks] = useState(0);
  const bump = () => setPicks((n) => n + 1);
  const { height: winH } = useWindowDimensions();
  const m = groundLoopModel(scenario);

  const stageState: LoopStageState = { scenario, paths, caption: STATE[scenario]?.caption ?? '', keyItems: L.figure.key };

  // ── readouts (read-only bezel) ─────────────────────────────────────────
  const loopsText = m.loops.length === 0 ? 'NONE' : m.loops.length === 1 ? '1' : String(m.loops.length);
  const loopsSub = m.loops.includes('usb') ? 'via USB' : m.loops.length ? 'PE + shield' : m.brokenAt ? 'broken' : undefined;
  const bezel: BezelItem[] = [
    {
      k: 'NOISE · MODEL',
      kNarrow: 'NOISE',
      v: noiseShort(scenario),
      sub: m.kind === 'hum' ? 'hum' : m.kind === 'radio' ? 'radio' : undefined,
      vA11y: `Modeled noise: ${m.word.toLowerCase()}`,
      tint: m.kind === 'none' ? colors.green : m.kind === 'radio' ? colors.orange : colors.amber,
      flex: 1.2,
      caption: 'modeled, words',
    },
    { k: 'LOOP PATHS', kNarrow: 'LOOPS', v: loopsText, sub: loopsSub, vA11y: m.loops.length ? `Loop paths: ${m.loops.length}, ${loopsSub}` : `Loop paths: none${m.brokenAt ? ', broken at the isolator' : ''}`, caption: 'complete loops' },
    { k: 'PE', v: 'INTACT', sub: 'both cords', vA11y: 'Protective earth: intact on both power cords', tint: '#7fe39a', caption: 'earth' },
  ];

  // ── the dock (every control) ───────────────────────────────────────────
  const params: DockParam[] = [
    {
      kind: 'options',
      id: 'scenario',
      label: CTL.scenario.label,
      valueLabel: SHORT[scenario],
      valueA11y: STATE[scenario]?.label,
      options: L08_SCENARIOS.map((s) => ({ id: s, label: STATE[s]?.label ?? s, blurb: STATE[s]?.caption })),
      selectedId: scenario,
      onSelect: (id) => {
        const s = asScenario(id);
        if (s) setScenario(s);
        bump();
      },
      sticky: true,
    },
    { kind: 'toggle', id: 'paths', label: CTL.paths.label, value: paths, onToggle: () => setPaths((p) => !p) },
  ];

  // ── the walkthrough's view of this page (control ids from the data)
  const walkState = useWalkState({ scenario, paths: paths ? 'on' : 'off', picks });
  const walkSetters = useMemo<WalkSetters>(
    () => ({
      scenario: {
        set: (v) => {
          const s = asScenario(v);
          if (s) setScenario(s);
        },
      },
      paths: { set: (v) => setPaths(v === true || v === 'on') },
    }),
    [],
  );
  const walk: WalkBinding = { walk: WALK, state: walkState, setters: walkSetters };
  // The hands-on part of "done" (owner answers D1 + D5): the state the guide asks for last, reached once.
  const goalReached = useGoalReached(WALK, walkState);

  const shown: SimState[] = STATE[scenario] ? [STATE[scenario]] : [];

  return (
    <>
      <RackUnit
        stage={{
          render: (w, h) => <GroundLoopStage w={w} h={h} st={stageState} />,
          ...lessonGlass(winH, GLASS),
          bezel,
          modelNote: MODEL_NOTE,
          fullScreen: true,
          captionsId: 'grounding.l08',
        }}
        params={params}
        initialParam="scenario"
      >
        <View style={partStyles.well}>
          <NowBox shown={shown} />

          <LessonReading lesson={L} />

          <TryIt intro={SIM.intro} rows={SIM.controls.map((c) => ({ name: c.range ? `${c.label} · ${c.range}` : c.label, note: c.note }))} />

          <LessonEnd lesson={L} ctx={ctx} checksAnchor="ge.08.checks" goalReached={goalReached} goalLeft={goalReached || ctx.isDone ? null : goalLine(WALK, walkState)} />
        </View>
      </RackUnit>
      {walkHost ? <WalkthroughHost binding={walk} /> : null}
    </>
  );
}
