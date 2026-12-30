/**
 * Pro Audio Safety Lab, Lesson 2 — Hearing conservation and cumulative
 * exposure: the Daily Sound Exposure Planner. A Rack Unit page (PageDef
 * `rack`), built to the Grounding lab's approved Lesson 1 / Lesson 3 pages:
 *
 *   STAGE  the shift timeline with its KEY (art/c_exposure/scene.tsx), pinned;
 *          the bezel's read-only readouts TOTAL · SELECTED · ALLOWED · DAY, all
 *          from the engine (engine/exposure.ts). FULL SCREEN on.
 *   WELL   what the display shows (the lesson's own state captions, live, with
 *          their alerts), the day in words, the reading, four QUICK CHECKS,
 *          the takeaway, MORE DETAIL (closed), NEXT / FINISH.
 *   DOCK   SEGMENTS (a tray: pick a segment, add a card, remove one), LEVEL and
 *          DURATION (faders that follow the finger), DISTANCE and MEASURED
 *          (tap keys), QUIET BREAK (a toggle).
 *
 * A recommended occupational exposure model, not a legal compliance meter;
 * the drawing's banner says so once. No sound on this page. Progress: local
 * only; the page marks itself done once every quick check is right AND the
 * planner has once been in the state the guide's last step asks for (owner
 * answer D1, 2026-12-15; pages/simGoal.ts).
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
import { SAFETY_LESSON_02 } from '../data/lesson02';
import type { Interaction, SimState } from '../labTypes';
import { allowedHours, dailyDose, fmtDba, fmtPct, fmtTime, lesson02StateId, MODEL_MIN_DBA, type DoseResult } from '../engine/exposure';
import { ExposureStage, type ExposureStageState } from '../art/c_exposure/scene';
import {
  DISTANCE_LABEL, DISTANCE_LEVEL, DURATION_STEPS, LEVEL_STEPS, MAX_SEGMENTS, PRESETS, START,
  addPreset, clearAll, distanceOf, hasBreak, laneOf, removeSelected, select, selectedSeg, setHours, setLevel, setMeasured, stepAt, toSegments, toggleBreak,
  type DistanceId, type Plan,
} from '../art/c_exposure/model';
import { NowBoxC, SafetyLessonEnd, SafetyReading, Section, partStyles, useSafetyChecks, useSimGoal } from './groupCParts';
import { SAFETY_WALKS } from './safetyGuides';
import { simGoalLine } from './simGoal';

type Sim = Extract<Interaction, { kind: 'simulator' }>;
const L = SAFETY_LESSON_02;
const SIM = L.interaction as Sim;
const STATE: Readonly<Record<string, SimState>> = Object.fromEntries(SIM.states.map((s) => [s.id, s]));
const CTL = Object.fromEntries(SIM.controls.map((c) => [c.id, c])) as Record<'segments' | 'level' | 'duration' | 'distance' | 'break' | 'measured', Sim['controls'][number]>;
const WALK = SAFETY_WALKS[2];

const MODEL_NOTE = 'A planning model of a fictional day: it measures nothing and plays no sound.';
// Each lock reason names the way out (D75: never an opaque lock; audit S-C-005).
const LEVEL_LOCKED_BREAK = `A quiet break sits below the planner’s ${MODEL_MIN_DBA}–110 dBA range, so it has no level to set. Select or add another segment in SEGMENTS to set a level.`;
const MEASURED_LOCKED_BREAK = 'A quiet break has no level to measure. Select or add another segment in SEGMENTS to use MEASURED.';
const LEVEL_LOCKED_UNMEASURED = 'This segment is UNMEASURED: its level is not known. Set MEASURED to KNOWN to give it one.';

/** The total's ink: a neutral blue under 100 %, amber at it, red over it —
 *  never green, and the number and words always say it too. */
export const totalTint = (p: number): string => (p > 100 + 1e-9 ? '#ff6b5e' : p >= 100 - 1e-9 ? colors.amber : '#8fb8ff');

/** "3 h 15 min" is too wide for a phone's bezel cell (it wrapped and lost its
 *  key): the hours stay the value and the minutes go to the second line. */
const timeCell = (t: string): { v: string; sub?: string } => {
  const m = /^(\d+ h) (\d+ min)$/.exec(t);
  return m ? { v: m[1], sub: m[2] } : { v: t };
};

/** The bezel's words (read-only readouts). */
export function exposureBezel(dose: DoseResult, plan: Plan): BezelItem[] {
  if (!dose.ok) return [{ k: 'TOTAL', v: 'NO TOTAL', vA11y: dose.message, tint: colors.orange }];
  const i = plan.segs.findIndex((s) => s.id === plan.selected);
  const r = i >= 0 ? dose.segments[i] : null;
  const s = i >= 0 ? plan.segs[i] : null;
  const selV = !r ? '—' : r.status === 'unmeasured' ? 'UNKNOWN' : r.status === 'below_model' ? 'NOT MODELED' : fmtPct(r.pct);
  const allowed = s && r?.status === 'counted' ? fmtTime(allowedHours(s.dBA)) : '—';
  return [
    {
      k: 'TOTAL',
      v: fmtPct(dose.totalPct),
      sub: dose.partial ? 'PARTIAL' : undefined,
      tint: dose.partial ? colors.amber : totalTint(dose.totalPct),
      vA11y: `Total: ${fmtPct(dose.totalPct)} of the recommended daily dose${dose.partial ? ', partial: some time has no known level' : ''}`,
      flex: 1.2,
      caption: 'of daily dose',
    },
    {
      k: 'SELECTED',
      kNarrow: 'SEL.',
      v: selV,
      vA11y: s ? `${s.label}: ${selV}` : 'No segment selected',
      tint: r?.status === 'unmeasured' ? colors.amber : undefined,
      caption: 'its share',
    },
    { k: 'ALLOWED', kNarrow: 'ALLOW.', ...timeCell(allowed), vA11y: s && allowed !== '—' ? `At ${fmtDba(s.dBA)} the model allows ${allowed} for 100% of the daily dose` : 'The model cannot give an allowed time here', caption: 'time for 100%' },
    { k: 'DAY', ...timeCell(fmtTime(dose.totalHours)), vA11y: `The day adds up to ${fmtTime(dose.totalHours)}` },
  ];
}

/** The day in words (free play, and the drawing's spoken summary). */
export function dayLine(dose: DoseResult): string {
  if (!dose.ok) return `No total: ${dose.message}`;
  if (dose.segments.length === 0) return 'No segments yet, so there is nothing to add up.';
  const parts = dose.segments.map((s) =>
    s.status === 'unmeasured'
      ? `${s.label}, level unknown, ${fmtTime(s.hours)}`
      : s.status === 'below_model'
        ? `${s.label}, below ${MODEL_MIN_DBA} dBA, ${fmtTime(s.hours)}: below the model’s range, not counted`
        : `${s.label}, ${fmtDba(s.dBA)} for ${fmtTime(s.hours)}: ${fmtPct(s.pct)}`,
  );
  return `${parts.join('; ')}. Total ${fmtPct(dose.totalPct)} of the recommended daily dose${dose.partial ? ' (PARTIAL: some time has no known level)' : ''}.`;
}

/** A compact duration for the dock key ("15m", "2h", "2h30"). */
function shortTime(h: number): string {
  const m = Math.round(h * 60);
  if (m < 60) return `${m}m`;
  return m % 60 ? `${Math.floor(m / 60)}h${m % 60}` : `${m / 60}h`;
}

function glassHeight(winH: number): number | undefined {
  if (!(winH >= 760)) return undefined;
  return Math.max(300, Math.min(390, Math.round(winH * 0.45)));
}

export function SafetyLesson02Page({ ctx, walkHost = false }: { ctx: PageCtx; walkHost?: boolean }) {
  const [plan, setPlan] = useState<Plan>(START);
  // Every pick counts as a change the guide sees, also a pick of what is already selected: the guide judges a
  // step only after the page reports a change (audit pass 2, 2026-12-14, G2-001).
  const [picks, setPicks] = useState(0);
  const picked = () => setPicks((n) => n + 1);
  const dose = useMemo(() => dailyDose(toSegments(plan)), [plan]);
  const stateId = useMemo(() => lesson02StateId(toSegments(plan)), [plan]);
  const { height: winH } = useWindowDimensions();
  const sel = selectedSeg(plan);
  const isBreak = sel?.kind === 'break';
  const unmeasured = !!sel && !sel.measured;
  const full = plan.segs.length >= MAX_SEGMENTS;

  const stageState: ExposureStageState = { plan, dose, keyItems: L.figure.key, summary: `A shift timeline. ${dayLine(dose)}` };

  // ── the dock (every control) ───────────────────────────────────────────
  const params: DockParam[] = [
    {
      kind: 'group',
      id: 'segments',
      label: CTL.segments.label,
      valueLabel: sel ? sel.short : `${plan.segs.length} SEG.`,
      valueA11y: sel ? `${sel.label} selected` : `${plan.segs.length} segments`,
      render: () => (
        <View style={styles.tray}>
          <Text style={styles.trayHead}>THE DAY · TAP ONE TO SELECT IT</Text>
          <View style={styles.chipRow}>
            {plan.segs.length === 0 ? <Text style={styles.trayNote}>No segments yet.</Text> : null}
            {plan.segs.map((s, i) => (
              <LabChip key={s.id} label={`${i + 1} · ${s.label}`} selected={s.id === plan.selected} onPress={() => { picked(); setPlan((p) => select(p, s.id)); }} />
            ))}
          </View>
          <Text style={styles.trayHead}>{full ? `THE DAY IS FULL · IT HOLDS ${MAX_SEGMENTS} SEGMENTS` : 'ADD A SEGMENT AT THE END OF THE DAY'}</Text>
          <View style={styles.chipRow}>
            {PRESETS.map((p) => (
              <LabChip key={p.id} label={`${p.label} ${fmtDba(p.dBA)} · ${fmtTime(p.hours)}`} selected={false} onPress={() => setPlan((q) => addPreset(q, p.id))} />
            ))}
          </View>
          <Text style={styles.trayNote}>Order does not change the total. LEVEL and DURATION change the selected segment.</Text>
          <View style={styles.chipRow}>
            {sel ? <LabChip label={`REMOVE ${sel.label}`} selected={false} onPress={() => setPlan((p) => removeSelected(p))} /> : null}
            {plan.segs.length > 0 ? <LabChip label="REMOVE ALL" selected={false} onPress={() => setPlan((p) => clearAll(p))} /> : null}
          </View>
        </View>
      ),
    },
    {
      kind: 'fader',
      id: 'level',
      label: CTL.level.label,
      // The guide asks for this slider by name (lane:level); the rack binds a requested slider by `anchor` (S2-009).
      anchor: 'level',
      value: laneOf(LEVEL_STEPS, sel?.dBA ?? 85),
      onChange: (v) => setPlan((p) => setLevel(p, stepAt(LEVEL_STEPS, v))),
      format: (v) => fmtDba(stepAt(LEVEL_STEPS, v)),
      formatShort: (v) => String(stepAt(LEVEL_STEPS, v)),
      steps: LEVEL_STEPS.length,
      ...(!sel ? { locked: 'Select or add a segment first.' } : isBreak ? { locked: LEVEL_LOCKED_BREAK } : unmeasured ? { locked: LEVEL_LOCKED_UNMEASURED } : null),
    },
    {
      kind: 'fader',
      id: 'duration',
      label: CTL.duration.label,
      // The guide asks for this slider by name (lane:duration); the rack binds a requested slider by `anchor` (S2-009).
      anchor: 'duration',
      value: laneOf(DURATION_STEPS, sel?.hours ?? 0),
      onChange: (v) => setPlan((p) => setHours(p, stepAt(DURATION_STEPS, v))),
      format: (v) => fmtTime(stepAt(DURATION_STEPS, v)),
      formatShort: (v) => shortTime(stepAt(DURATION_STEPS, v)),
      steps: DURATION_STEPS.length,
      ...(!sel ? { locked: 'Select or add a segment first.' } : null),
    },
    {
      kind: 'options',
      id: 'distance',
      label: CTL.distance.label,
      valueLabel: (() => {
        const d = distanceOf(sel);
        return d ? DISTANCE_LABEL[d] : 'OWN';
      })(),
      valueA11y: distanceOf(sel) ? DISTANCE_LABEL[distanceOf(sel) as DistanceId] : 'a level of your own',
      options: (['near', 'mid', 'far'] as const).map((d) => ({
        id: d,
        label: DISTANCE_LABEL[d],
        blurb: `An illustrative example: ${fmtDba(DISTANCE_LEVEL[d])} for the selected segment. Not a prediction for a real room.`,
      })),
      selectedId: distanceOf(sel),
      onSelect: (id) => {
        picked();
        setPlan((p) => setLevel(p, DISTANCE_LEVEL[id === 'near' || id === 'far' ? id : 'mid']));
      },
      sticky: true,
      ...(!sel ? { locked: 'Select or add a segment first.' } : isBreak ? { locked: LEVEL_LOCKED_BREAK } : unmeasured ? { locked: LEVEL_LOCKED_UNMEASURED } : null),
    },
    {
      kind: 'toggle',
      id: 'break',
      label: CTL.break.label,
      value: hasBreak(plan),
      onToggle: () => setPlan((p) => toggleBreak(p)),
      labelLines: 2,
      ...(!hasBreak(plan) && full ? { locked: `The day holds ${MAX_SEGMENTS} segments. Remove one to add a break.` } : null),
    },
    {
      kind: 'options',
      id: 'measured',
      label: CTL.measured.label,
      valueLabel: unmeasured ? 'UNMEAS.' : 'KNOWN',
      valueA11y: unmeasured ? 'UNMEASURED' : 'KNOWN',
      options: [
        { id: 'known', label: 'KNOWN', blurb: 'The level of the selected segment is known.' },
        { id: 'unmeasured', label: 'UNMEASURED', blurb: STATE.partial?.caption },
      ],
      selectedId: sel ? (unmeasured ? 'unmeasured' : 'known') : null,
      onSelect: (id) => {
        picked();
        setPlan((p) => setMeasured(p, id !== 'unmeasured'));
      },
      sticky: true,
      ...(!sel ? { locked: 'Select or add a segment first.' } : isBreak ? { locked: MEASURED_LOCKED_BREAK } : null),
    },
  ];

  // ── the walkthrough's view of this page (control ids from the data) ─────
  const walkState = useWalkState({
    state: stateId ?? undefined,
    // Which segment LEVEL / DURATION / MEASURED act on (the guide's kept
    // settings, safetyGuides.ts K02).
    selected: sel?.label,
    level: sel && !isBreak && sel.measured ? sel.dBA : undefined,
    duration: sel?.hours,
    measured: sel ? (sel.measured ? 'known' : 'unmeasured') : undefined,
    distance: distanceOf(sel) ?? undefined,
    break: hasBreak(plan),
    segments: plan.segs.length,
    picks,
  });
  const walkSetters = useMemo<WalkSetters>(
    () => ({
      level: { set: (v) => typeof v === 'number' && setPlan((p) => setLevel(p, stepAt(LEVEL_STEPS, laneOf(LEVEL_STEPS, v)))), slider: true, pos: (v) => laneOf(LEVEL_STEPS, v) },
      duration: { set: (v) => typeof v === 'number' && setPlan((p) => setHours(p, stepAt(DURATION_STEPS, laneOf(DURATION_STEPS, v)))), slider: true, pos: (v) => laneOf(DURATION_STEPS, v) },
      measured: { set: (v) => setPlan((p) => setMeasured(p, v !== 'unmeasured')) },
      // The named states (state rules) get no setter: building the day is the
      // learner's own work.
    }),
    [],
  );
  const walk: WalkBinding = { walk: WALK, state: walkState, setters: walkSetters };

  const goalReached = useSimGoal(WALK, walkState);
  const { answers, allRight, pick } = useSafetyChecks(L, ctx, goalReached);
  const named: SimState[] = stateId && STATE[stateId] ? [STATE[stateId]] : [];
  // Over 100% always warns: a named state with no warning of its own (a quiet
  // break added to a loud day), any free-play day, and a PARTIAL day whose
  // measured segments alone are already over (its own box only says PARTIAL).
  const overPct = dose.ok && dose.totalPct > 100 && (dose.partial || !named.some((s) => s.alert)) ? dose.totalPct : null;
  // fmtPct rounds to one decimal, so 100.04% would print as "exceeded (100%)".
  const overWord = overPct === null ? '' : overPct < 100.05 ? 'just over 100%' : fmtPct(overPct);
  const shown: SimState[] =
    overPct !== null
      ? [
          ...named,
          {
            id: 'over_100',
            label: 'Over the recommended daily dose',
            caption: named.length ? '' : dayLine(dose),
            // `dose.ok` narrows the result to a counted day before `.partial` is
            // read (a refused day has no `partial`). It is always true here:
            // overPct is a number only for a counted day.
            alert: dose.ok && dose.partial
              ? `The measured segments alone exceed the recommended daily dose (${overWord}). Lower the level, shorten the time, or both.`
              : `Recommended daily dose exceeded (${overWord}). Lower the level, shorten the time, or both.`,
          },
        ]
      : named;

  return (
    <>
      <RackUnit
        stage={{
          render: (w, h) => <ExposureStage w={w} h={h} st={stageState} />,
          size: 'L',
          phoneHeight: glassHeight(winH),
          minWell: 96,
          bezel: exposureBezel(dose, plan),
          modelNote: MODEL_NOTE,
          fullScreen: true,
          captionsId: 'safety.l02',
        }}
        params={params}
        initialParam="duration"
      >
        <View style={partStyles.well}>
          <NowBoxC shown={shown} fallback={dayLine(dose)} headOf={(s) => (s.id === 'partial' ? '⚠ PARTIAL TOTAL' : '⚠ WARNING')} />
          <Section title="THE DAY IN WORDS">
            {dose.ok && dose.segments.length ? (
              dose.segments.map((s, i) => (
                <Text key={plan.segs[i]?.id ?? i} style={partStyles.p}>
                  {`${i + 1}. ${s.label}: ${
                    s.status === 'unmeasured'
                      ? `level unknown, ${fmtTime(s.hours)}. Not counted as zero.`
                      : s.status === 'below_model'
                        ? `below ${MODEL_MIN_DBA} dBA, ${fmtTime(s.hours)}. That is below the model’s range, so the model counts no dose. It does not mean “no risk”.`
                        : `${fmtDba(s.dBA)} for ${fmtTime(s.hours)}. The model allows ${fmtTime(s.allowedHours ?? 0)}, so this is ${fmtPct(s.pct)}.`
                  }`}
                </Text>
              ))
            ) : (
              <Text style={partStyles.p}>{dayLine(dose)}</Text>
            )}
            {dose.ok && dose.segments.length ? <Text style={styles.total}>{`TOTAL ${fmtPct(dose.totalPct)}${dose.partial ? ' · PARTIAL' : ''}. A total below 100% never means harmless.`}</Text> : null}
          </Section>
          <SafetyReading L={L} intro={SIM.intro} controls={SIM.controls} />
          <SafetyLessonEnd L={L} anchor="sa.02.checks" answers={answers} allRight={allRight} onPick={pick} goalLeft={goalReached || ctx.isDone ? null : simGoalLine(WALK, walkState)} />
        </View>
      </RackUnit>
      {walkHost ? <WalkthroughHost binding={walk} /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  tray: { gap: 8 },
  trayHead: { color: colors.amberLabel, fontFamily: fonts.oswaldMedium, fontSize: 12, letterSpacing: 1.2 },
  trayNote: { color: colors.textSub, fontFamily: fonts.barlowRegular, fontSize: 13.5, lineHeight: 19 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  total: { color: colors.textPrimary, fontFamily: fonts.barlowSemiBold, fontSize: 14.5, lineHeight: 20 },
});
