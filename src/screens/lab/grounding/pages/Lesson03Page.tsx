/**
 * Lesson 3 — Loads and power distribution (Grounding & Electrical
 * Fundamentals, Phase 4, group A). A Rack Unit page (PageDef `rack`), built
 * to the approved Lesson 1 pilot:
 *
 *   STAGE  the two-circuit drawing with its KEY (art/distribution/scene.tsx),
 *          pinned; the bezel's read-only readouts CIRCUIT A · CIRCUIT B (the
 *          engine's totals against the weakest rating) · B STRIP · UPSTREAM,
 *          all from the Phase 3 engine (evaluateLesson03). FULL SCREEN on.
 *   WELL   what the display shows (the lesson's own state captions, live,
 *          with their alerts), the outlet-next-door card, the reading, three
 *          QUICK CHECKS, the takeaway, the glossary's words, MORE DETAIL
 *          (closed; the continuous-load case lives there), NEXT / FINISH.
 *   DOCK   EQUIPMENT (the six cards: tap one to place it — never drag-only),
 *          CIRCUIT (A or B: where a tapped card goes; picking it moves no
 *          card), B STRIP and UPSTREAM (tap keys).
 *
 * The verdict words are the engine's: WITHIN THE STATED RATINGS, EXCEEDS,
 * NOT VERIFIED — a comparison of numbers, never "safe", never green. Every
 * word the learner reads comes from data/lesson03.ts or those labels; the page
 * adds only the chrome. No sound. Progress: the page marks itself done once
 * every quick check is answered correctly AND UPSTREAM has once been set to
 * UNKNOWN, the state the guide asks for last (owner answers D1 + D5,
 * 2026-12-15; handsOnGoal.ts).
 */
import { useMemo, useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { colors, fonts } from '../../../../theme/tokens';
import { RackUnit } from '../../rack/RackUnit';
import type { BezelItem, DockParam } from '../../rack/rackTypes';
import type { PageCtx } from '../../kit/PagedLab';
import { LabChip } from '../../LabShell';
import { WalkthroughHost } from '../../../../features/lab/walkthrough/WalkthroughHost';
import { useWalkState } from '../../../../features/lab/walkthrough/useWalkState';
import type { WalkBinding, WalkSetters } from '../../../../features/lab/walkthrough/types';
import { LESSON_03 } from '../data/lesson03';
import type { Interaction, SimState } from '../labTypes';
import { L03_EQUIPMENT, VERDICT_LABEL, evaluateLesson03, lesson03StateId, type CircuitResult, type DistributionResult } from '../engine/evaluateDistribution';
import { DistributionStage, type DistStageState } from '../art/distribution/scene';
import { CARD_NAME, START, fmtA, pickCircuit, tapCard, unplugAll, unplugSelected, type CircuitId, type Placing, type StripB, type Upstream } from '../art/distribution/model';
import { LessonEnd, LessonReading, NowBox, Section, partStyles, useLessonChecks } from './lessonPartsA';
import { GROUNDING_WALKS } from './groundingGuides';
import { goalLine } from './handsOnGoal';
import { useGoalReached } from './useGoalReached';

type Sim = Extract<Interaction, { kind: 'simulator' }>;
const L = LESSON_03;
const SIM = L.interaction as Sim;
const STATE: Readonly<Record<string, SimState>> = Object.fromEntries(SIM.states.map((s) => [s.id, s]));
const CTL = Object.fromEntries(SIM.controls.map((c) => [c.id, c])) as Record<'cards' | 'circuit' | 'strip_b' | 'upstream', Sim['controls'][number]>;
const WALK = GROUNDING_WALKS[3];

const MODEL_NOTE = 'A conceptual drawing of a fictional venue, not a wiring guide; the meters only compare numbers and never certify a setup.';

/** The CIRCUIT key's words (audit G-C-001): the key only chooses where a tap
 *  puts a card; picking a circuit never moves one. */
export const CIRCUIT_BLURB: Readonly<Record<CircuitId, string>> = {
  A: 'A card you tap under EQUIPMENT goes on Circuit A. Picking a circuit here does not move any card.',
  B: 'A card you tap under EQUIPMENT goes on Circuit B. Picking a circuit here does not move any card.',
};

/** The engine's result for each circuit (null = refused). */
/** What the 15 A STRIP option says in the B STRIP tray. */
export const STRIP_15_BLURB = 'A strip rated 15 A on Circuit B. The path is then a 15 A path, although the breaker is still 20 A.';

export function circuitsOf(r: DistributionResult): Record<CircuitId, CircuitResult | null> {
  if (!r.ok) return { A: null, B: null };
  return { A: r.circuits.find((c) => c.id === 'A') ?? null, B: r.circuits.find((c) => c.id === 'B') ?? null };
}

/** The readout ink for a verdict: a neutral blue for within, red for
 *  exceeds, amber for not verified — never green. */
export const verdictTint = (v: CircuitResult['verdict']): string => (v === 'exceeds' ? '#ff6b5e' : v === 'not_verified' ? colors.amber : '#8fb8ff');

/** The bezel's words (read-only readouts). */
export function distributionBezel(c: Record<CircuitId, CircuitResult | null>, stripB: StripB, upstream: Upstream): BezelItem[] {
  const cell = (id: CircuitId): BezelItem => {
    const r = c[id];
    if (!r) return { k: `CIRCUIT ${id}`, kNarrow: id, v: 'NO VALUE', tint: colors.orange };
    const v = r.totalA != null ? fmtA(r.totalA) : 'NOT VERIFIED';
    return {
      k: `CIRCUIT ${id}`,
      kNarrow: id,
      v,
      sub: `limit ${fmtA(r.limitingRatingA)}`,
      tint: verdictTint(r.verdict),
      vA11y: `Circuit ${id}: ${r.totalA != null ? `${fmtA(r.totalA)} total` : 'no total'}, against the weakest rating in its path, ${fmtA(r.limitingRatingA)}: ${VERDICT_LABEL[r.verdict]}`,
      flex: 1.25,
      caption: 'total vs limit',
    };
  };
  return [
    cell('A'),
    cell('B'),
    { k: 'B STRIP', kNarrow: 'B PATH', v: stripB === '15' ? '15 A STRIP' : '20 A DIST.', vA11y: stripB === '15' ? 'Circuit B runs through a 15 amp strip' : 'Circuit B runs through 20 amp distribution' },
    { k: 'UPSTREAM', kNarrow: 'UPSTR.', v: upstream === 'unknown' ? 'UNKNOWN' : 'VERIFIED', tint: upstream === 'unknown' ? colors.amber : undefined },
  ];
}

/** A free-play layout (no named state): the engine's numbers in words. */
function freeLine(c: Record<CircuitId, CircuitResult | null>): string {
  return (['A', 'B'] as const)
    .map((id) => {
      const r = c[id];
      if (!r) return `Circuit ${id}: no value.`;
      return `Circuit ${id}: ${r.totalA != null ? fmtA(r.totalA) : 'no total'} against a limit of ${fmtA(r.limitingRatingA)}, ${VERDICT_LABEL[r.verdict]}.`;
    })
    .join(' ');
}

function glassHeight(winH: number): number | undefined {
  if (!(winH >= 760)) return undefined;
  return Math.max(300, Math.min(380, Math.round(winH * 0.44)));
}

export function Lesson03Page({ ctx, walkHost = false }: { ctx: PageCtx; walkHost?: boolean }) {
  const [placing, setPlacing] = useState<Placing>(START.placing);
  const [stripB, setStripB] = useState<StripB>(START.stripB);
  const [upstream, setUpstream] = useState<Upstream>(START.upstream);
  // Every pick is a change the guide sees: picking the option that is already selected reported none, so a step
  // that asked for it could not finish (audit pass 2, G2-001). `picks` counts the picks.
  const [picks, setPicks] = useState(0);
  const bump = () => setPicks((n) => n + 1);
  const input = { placements: placing.placements, stripB, upstream };
  const result = useMemo(() => evaluateLesson03({ placements: placing.placements, stripB, upstream }), [placing.placements, stripB, upstream]);
  const circuits = circuitsOf(result);
  const stateId = lesson03StateId(input);
  const { height: winH } = useWindowDimensions();
  const placedCount = Object.keys(placing.placements).length;
  const sel = placing.selected;

  const stageState: DistStageState = {
    circuits,
    stripB,
    upstream,
    selected: sel,
    keyItems: L.figure.key,
    summary: `Two branch circuits. ${result.ok ? freeLine(circuits) : result.message}`,
  };

  // ── the dock (every control) ───────────────────────────────────────────
  const params: DockParam[] = [
    {
      kind: 'group',
      id: 'cards',
      label: CTL.cards.label,
      valueLabel: sel ? CARD_NAME[sel].short : `${placedCount} PLACED`,
      render: () => (
        <View style={styles.tray}>
          <Text style={styles.trayHead}>{`EQUIPMENT · A TAP PUTS A CARD ON CIRCUIT ${placing.circuit}`}</Text>
          <View style={styles.chipRow}>
            {L03_EQUIPMENT.map((e) => {
              const where = placing.placements[e.id];
              return <LabChip key={e.id} label={`${CARD_NAME[e.id].full} ${fmtA(e.amps)}${where ? ` · ON ${where}` : ''}`} selected={sel === e.id} onPress={() => (bump(), setPlacing((p) => tapCard(p, e.id)))} />;
            })}
          </View>
          <View style={styles.chipRow}>
            {sel && placing.placements[sel] ? <LabChip label={`UNPLUG ${CARD_NAME[sel].full}`} selected={false} onPress={() => setPlacing((p) => unplugSelected(p))} /> : null}
            {placedCount > 0 ? <LabChip label="UNPLUG ALL" selected={false} onPress={() => setPlacing((p) => unplugAll(p))} /> : null}
          </View>
        </View>
      ),
    },
    {
      kind: 'options',
      id: 'circuit',
      label: CTL.circuit.label,
      valueLabel: placing.circuit,
      options: [
        { id: 'A', label: 'A', blurb: CIRCUIT_BLURB.A },
        { id: 'B', label: 'B', blurb: CIRCUIT_BLURB.B },
      ],
      selectedId: placing.circuit,
      onSelect: (id) => (bump(), setPlacing((p) => pickCircuit(p, id === 'B' ? 'B' : 'A'))),
      sticky: true,
    },
    {
      kind: 'options',
      id: 'strip_b',
      label: CTL.strip_b.label,
      valueLabel: stripB === '15' ? '15 A' : '20 A',
      valueA11y: stripB === '15' ? '15 A STRIP' : '20 A DISTRIBUTION',
      options: [
        { id: '20', label: '20 A DISTRIBUTION' },
        // The option's own words, true whatever is plugged into Circuit B (the state caption quotes one layout's amps; audit pass 2, G2-017).
        { id: '15', label: '15 A STRIP', blurb: STRIP_15_BLURB },
      ],
      selectedId: stripB,
      onSelect: (id) => (bump(), setStripB(id === '15' ? '15' : '20')),
      sticky: true,
    },
    {
      kind: 'options',
      id: 'upstream',
      label: CTL.upstream.label,
      valueLabel: upstream === 'unknown' ? 'UNKNOWN' : 'VERIFIED',
      options: [
        { id: 'verified', label: 'VERIFIED' },
        { id: 'unknown', label: 'UNKNOWN', blurb: STATE.not_verified?.caption },
      ],
      selectedId: upstream,
      onSelect: (id) => (bump(), setUpstream(id === 'unknown' ? 'unknown' : 'verified')),
      sticky: true,
    },
  ];

  // ── the walkthrough's view of this page (control ids from the data) ─────
  const walkState = useWalkState({ state: stateId ?? undefined, circuit: placing.circuit, strip_b: Number(stripB), upstream, picks });
  const walkSetters = useMemo<WalkSetters>(
    () => ({
      strip_b: { set: (v) => setStripB(String(v) === '15' ? '15' : '20') },
      // The cards (state rules) and UPSTREAM get no setter: placing loads is
      // the learner's own work, and UNKNOWN is the "stop and ask" view.
    }),
    [],
  );
  const walk: WalkBinding = { walk: WALK, state: walkState, setters: walkSetters };

  // The hands-on part of "done" (owner answers D1 + D5): the state the guide asks for last, reached once.
  const goalReached = useGoalReached(WALK, walkState);
  const { answers, allRight, pick } = useLessonChecks(L, ctx, goalReached);
  // An EXCEEDS verdict always carries the lesson's own warning. A layout with no named state used to show its
  // numbers in a plain line, so five cards on A with LIGHTING already on B read "EXCEEDS" with no warning box
  // (audit pass 2 again, G2-A-003). The alert is the all-on-A one: it is true of any circuit over its rating.
  const over = !stateId && result.ok && (['A', 'B'] as const).some((id) => circuits[id]?.verdict === 'exceeds');
  const shown: SimState[] =
    stateId && STATE[stateId]
      ? [STATE[stateId]]
      : over
        ? [{ id: 'free_exceeds', label: 'Your own layout', caption: freeLine(circuits), alert: STATE.all_on_a?.alert }]
        : [];
  const adjacent = STATE.adjacent;

  return (
    <>
      <RackUnit
        stage={{
          render: (w, h) => <DistributionStage w={w} h={h} st={stageState} picked={placing.circuit} />,
          size: 'L',
          phoneHeight: glassHeight(winH),
          minWell: 96,
          bezel: distributionBezel(circuits, stripB, upstream),
          modelNote: MODEL_NOTE,
          fullScreen: true,
          captionsId: 'grounding.l03',
        }}
        params={params}
        initialParam="cards"
      >
        <View style={partStyles.well}>
          <NowBox shown={shown} fallback={result.ok ? freeLine(circuits) : result.message} alertHead={stateId === 'not_verified' ? '⚠ STOP AND ASK' : '⚠ WARNING'} />
          {adjacent ? (
            <Section title={adjacent.label.toUpperCase()}>
              <Text style={partStyles.p}>{adjacent.caption}</Text>
            </Section>
          ) : null}
          <LessonReading L={L} intro={SIM.intro} controls={SIM.controls} />
          <LessonEnd L={L} anchor="ge.03.checks" answers={answers} allRight={allRight} onPick={pick} goalLeft={goalReached || ctx.isDone ? null : goalLine(WALK, walkState)} />
        </View>
      </RackUnit>
      {walkHost ? <WalkthroughHost binding={walk} /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  tray: { gap: 8 },
  trayHead: { color: colors.amberLabel, fontFamily: fonts.oswaldMedium, fontSize: 12, letterSpacing: 1.2 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
