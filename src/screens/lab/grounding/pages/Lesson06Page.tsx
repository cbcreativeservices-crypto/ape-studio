/**
 * Lesson 6 — Balanced and unbalanced connections (Grounding & Electrical
 * Fundamentals, Phase 4, group A). A Rack Unit page (PageDef `rack`), built
 * to the approved Lesson 1 pilot:
 *
 *   STAGE  the balanced-line drawing with its KEY (art/balanced/scene.tsx),
 *          pinned: V+, V− and the receiver's OUTPUT on one 10 ms time base,
 *          from the Phase 3 engine (differentialSignal, seeded noiseTrace);
 *          the bezel's read-only readouts NOISE · MISMATCH · RESIDUAL ·
 *          SOURCE. FULL SCREEN on.
 *   WELL   what the display shows (the lesson's own state captions, live),
 *          the CABLE PICKER's answer, the reading, three QUICK CHECKS, the
 *          takeaway, the glossary's words, MORE DETAIL (closed), NEXT.
 *   DOCK   NOISE and MISMATCH (faders that follow the finger; MISMATCH is
 *          LOCKED with its reason on an UNBALANCED line, where it has no
 *          effect), SOURCE (a tap key), the CABLE PICKER (five jobs: pick a
 *          cable; the answer and the reason show after the choice; a wrong
 *          pick explains and never locks).
 *
 * Every word the learner reads comes from data/lesson06.ts; the page adds only
 * the chrome (section heads, short cable names, button words). No sound.
 * Progress: the page marks itself done once every quick check is answered
 * correctly AND the CABLE PICKER's JOB 2 (the passive guitar) has once been
 * solved, the state the guide asks for last (owner answers D1 + D5,
 * 2026-12-15; handsOnGoal.ts). The other two jobs stay practice.
 */
import { useMemo, useState } from 'react';
import { Text, View, useWindowDimensions, StyleSheet } from 'react-native';
import { colors, fonts } from '../../../../theme/tokens';
import { RackUnit } from '../../rack/RackUnit';
import type { DockParam } from '../../rack/rackTypes';
import type { PageCtx } from '../../kit/PagedLab';
import { LabChip } from '../../LabShell';
import { WalkAnchor } from '../../../../features/lab/walkthrough/WalkAnchor';
import { WalkthroughHost } from '../../../../features/lab/walkthrough/WalkthroughHost';
import { useWalkState } from '../../../../features/lab/walkthrough/useWalkState';
import type { WalkBinding, WalkSetters } from '../../../../features/lab/walkthrough/types';
import { LESSON_06 } from '../data/lesson06';
import type { Interaction, SimState } from '../labTypes';
import { SOURCE_EXPLANATION, lesson06StateId, type SourceType } from '../engine/differentialSignal';
import { BalancedStage, type BalancedStageState } from '../art/balanced/scene';
import { CABLES, JOBS, MISMATCH_STEPS, NOISE_STEPS, SOURCE_OPTIONS, START, balancedReadouts, jobOfCable, laneOf, stepAt, tracesFor, type CableId, type JobId } from '../art/balanced/model';
import { LessonEnd, LessonReading, NowBox, partStyles, useLessonChecks } from './lessonPartsA';
import { GROUNDING_WALKS } from './groundingGuides';
import { goalLine } from './handsOnGoal';
import { useGoalReached } from './useGoalReached';

type Sim = Extract<Interaction, { kind: 'simulator' }>;
const L = LESSON_06;
const SIM = L.interaction as Sim;
const STATE: Readonly<Record<string, SimState>> = Object.fromEntries(SIM.states.map((s) => [s.id, s]));
const CTL = Object.fromEntries(SIM.controls.map((c) => [c.id, c])) as Record<'noise' | 'mismatch' | 'source' | 'job', Sim['controls'][number]>;
const WALK = GROUNDING_WALKS[6];

const MODEL_NOTE = 'A simplified model of a differential input; the noise is a computed example, not a measurement.';
/** Why MISMATCH does nothing on an unbalanced line (D75: a fader with no
 *  effect says so). */
export const MISMATCH_LOCKED = 'An unbalanced line has one signal conductor, so there is no second leg to mismatch.';

/** What the CABLE PICKER says after a pick (the lesson's own answers). */
export function pickerWords(job: JobId, picked: CableId | undefined): { tone: 'none' | 'right' | 'wrong'; text: string } {
  const j = JOBS.find((x) => x.id === job);
  if (!j || !picked) return { tone: 'none', text: '' };
  if (picked === j.answer) return { tone: 'right', text: `Correct. ${STATE[job]?.caption ?? ''}` };
  const other = jobOfCable(picked);
  const cable = CABLES.find((c) => c.id === picked)?.label ?? '';
  // The last sentence names the job that is open, so the words end on what to do here (audit pass 2, G2-034).
  return { tone: 'wrong', text: `Not quite. ${cable} is the answer to ${STATE[other]?.label ?? ''}. ${STATE[other]?.caption ?? ''} Pick again for ${STATE[job]?.label ?? ''}.` };
}

function glassHeight(winH: number): number | undefined {
  if (!(winH >= 760)) return undefined;
  return Math.max(290, Math.min(370, Math.round(winH * 0.43)));
}

export function Lesson06Page({ ctx, walkHost = false }: { ctx: PageCtx; walkHost?: boolean }) {
  const [noise, setNoise] = useState<number>(START.noise);
  const [mismatch, setMismatch] = useState<number>(START.mismatch);
  const [source, setSource] = useState<SourceType>(START.source);
  const [job, setJob] = useState<JobId>(JOBS[0].id);
  const [tries, setTries] = useState<Partial<Record<JobId, CableId[]>>>({});
  // Every pick is a change the guide sees: picking the option that is already selected reported none, so a step
  // that asked for it could not finish (audit pass 2, G2-001). `picks` counts the picks.
  const [picks, setPicks] = useState(0);
  const bump = () => setPicks((n) => n + 1);
  const unbal = source === 'unbalanced';
  const traces = useMemo(() => tracesFor(noise, mismatch, source), [noise, mismatch, source]);
  const stateId = lesson06StateId(source, mismatch);
  const { height: winH } = useWindowDimensions();

  const jobTries = tries[job] ?? [];
  const lastPick = jobTries[jobTries.length - 1];
  const words = pickerWords(job, lastPick);
  const jobDone = (id: JobId) => (tries[id] ?? []).includes(JOBS.find((x) => x.id === id)?.answer as CableId);
  const pickCable = (c: CableId) => {
    bump();
    setTries((t) => ({ ...t, [job]: [...(t[job] ?? []).filter((x) => x !== c), c] }));
  };

  const stageState: BalancedStageState = {
    source,
    traces,
    noisePct: noise,
    mismatchPct: unbal ? 0 : mismatch,
    keyItems: L.figure.key,
    summary: traces
      ? `Three traces on a 10 millisecond time base. ${STATE[stateId ?? '']?.label ?? ''}: noise ${noise} percent${unbal ? '' : `, mismatch ${mismatch} percent`}. ${traces.residualPct == null ? 'No noise reaches the output.' : `${traces.residualPct} percent of the noise reaches the output.`}`
      : 'No trace: these settings were refused.',
  };

  // ── the dock (every control) ───────────────────────────────────────────
  const params: DockParam[] = [
    {
      kind: 'fader',
      id: 'noise',
      label: CTL.noise.label,
      // The guide asks for this slider by name (lane:noise); the rack binds a requested slider by `anchor` (S2-009).
      anchor: 'noise',
      value: laneOf(NOISE_STEPS, noise),
      onChange: (v) => setNoise(stepAt(NOISE_STEPS, v)),
      format: (v) => `${stepAt(NOISE_STEPS, v)} %`,
      steps: NOISE_STEPS.length,
    },
    {
      kind: 'fader',
      id: 'mismatch',
      label: CTL.mismatch.label,
      // The guide asks for this slider by name (lane:mismatch); the rack binds a requested slider by `anchor` (S2-009).
      anchor: 'mismatch',
      value: laneOf(MISMATCH_STEPS, mismatch),
      onChange: (v) => setMismatch(stepAt(MISMATCH_STEPS, v)),
      format: (v) => `${stepAt(MISMATCH_STEPS, v)} %`,
      steps: MISMATCH_STEPS.length,
      home: 0,
      ...(unbal ? { locked: MISMATCH_LOCKED } : null),
    },
    {
      kind: 'options',
      id: 'source',
      label: CTL.source.label,
      valueLabel: SOURCE_OPTIONS.find((o) => o.id === source)?.short ?? '',
      valueA11y: SOURCE_OPTIONS.find((o) => o.id === source)?.label,
      options: SOURCE_OPTIONS.map((o) => ({ id: o.id, label: o.label, blurb: SOURCE_EXPLANATION[o.id] })),
      selectedId: source,
      onSelect: (id) => {
        const hit = SOURCE_OPTIONS.find((o) => o.id === id);
        if (hit) setSource(hit.id);
        bump();
      },
      sticky: true,
    },
    {
      kind: 'group',
      id: 'job',
      label: CTL.job.label,
      valueLabel: `${JOBS.find((x) => x.id === job)?.key ?? ''}${jobDone(job) ? ' ✓' : ''}`,
      render: () => (
        <View style={styles.tray}>
          <Text style={styles.trayHead}>CABLE PICKER · THE JOB</Text>
          <View style={styles.chipRow}>
            {JOBS.map((j) => (
              <LabChip key={j.id} label={`${j.key}${jobDone(j.id) ? ' ✓' : ''}`} selected={job === j.id} onPress={() => (bump(), setJob(j.id))} />
            ))}
          </View>
          <Text style={styles.jobLabel}>{STATE[job]?.label}</Text>
          <Text style={styles.trayHead}>THE CABLE</Text>
          <View style={styles.chipRow}>
            {CABLES.map((c) => (
              <LabChip key={c.id} label={c.label} selected={lastPick === c.id} onPress={() => pickCable(c.id)} />
            ))}
          </View>
          {words.tone !== 'none' ? (
            <Text style={[styles.answer, words.tone === 'right' ? styles.answerRight : styles.answerWrong]} accessibilityLiveRegion="polite">
              {words.text}
            </Text>
          ) : null}
        </View>
      ),
    },
  ];

  // ── the walkthrough's view of this page (real units, ids from the data) ─
  // `job` is the OPEN job once it is solved (audit G-C-009): re-opening a job
  // that was solved earlier changes the value, so its walk step counts.
  const walkState = useWalkState({ noise, mismatch, source, job: jobDone(job) ? job : undefined, picks });
  const walkSetters = useMemo<WalkSetters>(
    () => ({
      noise: { set: (v) => typeof v === 'number' && setNoise(stepAt(NOISE_STEPS, laneOf(NOISE_STEPS, v))), slider: true, pos: (v) => laneOf(NOISE_STEPS, v) },
      mismatch: { set: (v) => typeof v === 'number' && setMismatch(stepAt(MISMATCH_STEPS, laneOf(MISMATCH_STEPS, v))), slider: true, pos: (v) => laneOf(MISMATCH_STEPS, v) },
      source: { set: (v) => setSource(SOURCE_OPTIONS.find((o) => o.id === v)?.id ?? 'differential') },
      // The CABLE PICKER gets no setter: a choice with an answer is always
      // the learner's own (lesson06 showMe: false).
    }),
    [],
  );
  const walk: WalkBinding = { walk: WALK, state: walkState, setters: walkSetters };

  // The hands-on part of "done" (owner answers D1 + D5): the state the guide asks for last, reached once.
  const goalReached = useGoalReached(WALK, walkState);
  const { answers, allRight, pick } = useLessonChecks(L, ctx, goalReached);
  const shown: SimState[] = stateId && STATE[stateId] ? [STATE[stateId]] : [];

  return (
    <>
      <RackUnit
        stage={{
          render: (w, h) => <BalancedStage w={w} h={h} st={stageState} />,
          size: 'L',
          phoneHeight: glassHeight(winH),
          minWell: 96,
          bezel: balancedReadouts(noise, mismatch, source, traces),
          modelNote: MODEL_NOTE,
          fullScreen: true,
          captionsId: 'grounding.l06',
        }}
        params={params}
        initialParam="noise"
      >
        <View style={partStyles.well}>
          <NowBox shown={shown} fallback="No trace: these settings were refused." />

          <WalkAnchor id="ge.06.answer" style={styles.answerBox}>
            <Text style={partStyles.sectionHead}>CABLE PICKER</Text>
            <Text style={styles.jobLabel}>{STATE[job]?.label}</Text>
            {words.tone === 'none' ? (
              <Text style={partStyles.p}>{CTL.job.note}</Text>
            ) : (
              <Text style={[styles.answer, words.tone === 'right' ? styles.answerRight : styles.answerWrong]}>{words.text}</Text>
            )}
          </WalkAnchor>

          <LessonReading L={L} intro={SIM.intro} controls={SIM.controls} />
          <LessonEnd L={L} anchor="ge.06.checks" answers={answers} allRight={allRight} onPick={pick} goalLeft={goalReached || ctx.isDone ? null : goalLine(WALK, walkState)} />
        </View>
      </RackUnit>
      {walkHost ? <WalkthroughHost binding={walk} /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  tray: { gap: 8 },
  trayHead: { color: colors.amberLabel, fontFamily: fonts.oswaldMedium, fontSize: 12, letterSpacing: 1.4 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  jobLabel: { color: colors.textPrimary, fontFamily: fonts.barlowSemiBold, fontSize: 14.5, lineHeight: 20 },
  answer: { fontFamily: fonts.barlowMedium, fontSize: 14, lineHeight: 20 },
  answerRight: { color: '#bdf5cb' },
  answerWrong: { color: '#ffd0a6' },
  answerBox: { borderRadius: 10, borderWidth: 1, borderColor: '#2c2c33', backgroundColor: '#0f0f12', padding: 10, gap: 5 },
});
