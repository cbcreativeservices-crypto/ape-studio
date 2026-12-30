/**
 * Electronics Workbench lab — the page of a service-bench CASE (the three
 * final cases, spec §12). A Rack Unit page like every bench lesson:
 *
 *   STAGE  the case's bench drawing with its KEY; the read-only readouts.
 *   WELL   THE JOB (what the customer reports, what to do next) · the HAZARD
 *          CHECK card · WHAT THE BENCH SHOWS (the reading now, or the bench's
 *          refusal in words) · the SERVICE RECORD · the DIAGNOSIS · the
 *          ACTION · the job's debrief · the case's brief and takeaway.
 *   DOCK   JOB, the case bench's own controls, LOG READING.
 *
 * The order of work is pages/caseFlow.ts (pure, tested): nothing on the bench
 * is touched before the hazard check is answered; a diagnosis opens only when
 * the required readings are in the record; an action that changes a part is
 * refused while POWER is ON; the repair is verified with readings taken again.
 * A wrong pick is explained and can be changed (default E5: unlimited tries,
 * no timer, no lock; PAUSED for the owner's review [MD:D89]). The case counts
 * once every job is passed. Nothing is typed (default E11). No sound (E12).
 *
 * Lesson 20 runs on this page too (`bench.lesson`): the same bench and order
 * of work, with the lesson's reading, its three quick checks and its guide.
 * It counts once every job is passed AND every quick check is right.
 *
 * Anchors (Lesson 20's tour and steps name them): ew.20.drawing (the bench's
 * own panel) · ew.20.key · ew.20.symptom (the job box) · ew.20.record · ew.20.<hazard card id> · ew.20.diagnosis ·
 * ew.20.action · ew.20.checks.
 *
 * Every sentence about the case comes from its data file; this page adds only
 * the chrome (section heads, what is still open).
 */
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { colors, fonts } from '../../../../theme/tokens';
import { RackUnit } from '../../rack/RackUnit';
import type { DockParam } from '../../rack/rackTypes';
import type { PageCtx } from '../../kit/PagedLab';
import { DecisionCardView, GlossaryChips } from '../../grounding/pages/DecisionCards';
import { WalkAnchor } from '../../../../features/lab/walkthrough/WalkAnchor';
import { WalkthroughHost } from '../../../../features/lab/walkthrough/WalkthroughHost';
import { useWalkState } from '../../../../features/lab/walkthrough/useWalkState';
import type { Walk, WalkBinding, WalkSetters, WalkValue } from '../../../../features/lab/walkthrough/types';
import type { CaseJob, DecisionCard, Interaction, SimState } from '../labTypes';
import { BenchStage } from '../bench/BenchStage';
import { POWER_LOCK_REASON, fromLane, isPowered, stepFromLane, stepToLane, toLane, type BenchValues, type CaseBench, type DockControl } from '../bench/benchTypes';
import { EMPTY_JOB, hazardAnswer, jobPassed, jobStage, logReading, missing, pickAction, pickDiagnosis, pickHazard, type CaseStage, type JobProgress } from './caseFlow';
import { lessonScope, useEwMemory } from './pageMemory';
import { glassHeight } from './BenchLessonPage';
import { End, MODEL_NOTE, ModelLine, NowBox, Reading, Section, ewAnchor, partStyles } from './lessonParts';

const HAZARD_FIRST = 'Answer the HAZARD CHECK first. Do not touch anything on the bench until you have answered it correctly.';
const JOB_ENDED = 'This job ended at the hazard check. Do not touch anything on this unit.';
const NOT_A_RECORD_READING = 'These settings do not match any reading in the service record.';
const JOB_POWER_LOCK = 'POWER is ON. Set POWER to OFF before you put a different unit on the bench.';

type Sim = Extract<Interaction, { kind: 'simulator' }>;

/** A walkthrough anchor around a block on Lesson 20; a plain block on a final case (no guide there). */
function Spot({ id, children }: { id?: `${string}.${string}`; children: ReactNode }) {
  return id ? <WalkAnchor id={id}>{children}</WalkAnchor> : <>{children}</>;
}

/** What the learner does next, in words, for each stage. */
export function nextWords(stage: CaseStage, job: CaseJob, p: JobProgress): string {
  switch (stage) {
    case 'hazard':
      return 'Answer the HAZARD CHECK below before anything on the bench is touched.';
    case 'measure':
      return 'Take the readings the service record lists, and tap LOG READING for each one. The DIAGNOSIS opens when every reading marked NEEDED is in the record.';
    case 'diagnose':
      return 'Every needed reading is in the record. Choose the DIAGNOSIS that the readings support.';
    case 'act':
      return 'The diagnosis is right. Choose the ACTION.';
    case 'verify':
      // A reading that was never taken before the action is a first look, not "again" (walker WK2-D-21-02, 2026-12-15).
      return job.verify.every((id) => id in p.before)
        ? 'The action is done. Take the readings marked CHECK AGAIN and log each one. The job is done only when the new readings show that the action worked.'
        : 'The action is done. Take the readings marked CHECK or CHECK AGAIN and log each one. The job is done only when the new readings show that the action worked.';
    default:
      return job.stopWork || p.repaired ? 'You passed this job.' : '';
  }
}

export function CasePage({ bench, ctx, walk, walkHost = false }: { bench: CaseBench; ctx: PageCtx; walk?: Walk; walkHost?: boolean }) {
  const def = bench.def;
  const L = bench.lesson;
  const SIM = L && L.interaction.kind === 'simulator' ? (L.interaction as Sim) : null;
  const at = (name: string) => (L ? ewAnchor(L.num, name) : undefined);
  const stopId = bench.stopChoiceId;
  const LABEL = useMemo<Readonly<Record<string, string>>>(() => Object.fromEntries(def.controls.map((c) => [c.id, c.label])), [def]);
  // The unit on the bench, its settings, every job's log and the quick checks are as the learner left them (HOLD 9,
  // owner 2026-12-16: "Remember the bench"; pageMemory.ts says for how long and for whom).
  const scope = L ? lessonScope(L.num) : def.id;
  const [jobId, setJobId] = useEwMemory(scope, 'job', def.jobs[0]!.id);
  const [v, setV] = useEwMemory<BenchValues>(scope, 'bench', bench.start);
  const [all, setAll] = useEwMemory<Readonly<Record<string, JobProgress>>>(scope, 'jobs', {});
  const [actionRefusal, setActionRefusal] = useState<string | null>(null);
  const [picks, setPicks] = useState(0);
  const [lastLog, setLastLog] = useEwMemory(scope, 'lastLog', '');
  const [checkAnswers, setCheckAnswers] = useEwMemory<Record<string, string[]>>(scope, 'checks', {});
  const { height: winH } = useWindowDimensions();

  const job = def.jobs.find((j) => j.id === jobId) ?? def.jobs[0]!;
  const p = all[job.id] ?? EMPTY_JOB;
  const stage = jobStage(def, job, p, stopId);
  const view = useMemo(() => bench.view(v, job.id, p.repaired), [bench, v, job.id, p.repaired]);
  const setP = (next: JobProgress) => setAll((a) => ({ ...a, [job.id]: next }));

  const passedAll = def.jobs.every((j) => jobPassed(def, j, all[j.id], stopId));
  const checksRight = !L || L.checks.every((q) => (checkAnswers[q.id] ?? []).includes(q.correctId));
  const finished = passedAll && checksRight;
  useEffect(() => {
    if (finished && !ctx.isDone) ctx.markDone();
    // ctx.markDone is stable per page; isDone guards a second mark
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished]);

  const change = (id: string, value: string | number) => {
    setActionRefusal(null);
    setPicks((n) => n + 1);
    setV((cur) => {
      const next = { ...cur, [id]: value };
      return bench.settle ? bench.settle(next, id) : next;
    });
  };

  // ── the dock: JOB · the bench's own controls · LOG READING ───────────────
  const benchLock = (c: DockControl): string | undefined => {
    if (stage === 'hazard') return HAZARD_FIRST;
    if (job.stopWork) return JOB_ENDED;
    if (c.circuit && isPowered(v)) return POWER_LOCK_REASON;
    return c.lockedWhen?.(v) ?? undefined;
  };
  const reading = view.reading;
  const logWhy = stage === 'hazard' ? HAZARD_FIRST : job.stopWork ? JOB_ENDED : reading.refusal ? reading.refusal : reading.evidenceId == null ? (reading.note ?? NOT_A_RECORD_READING) : null;

  const params: DockParam[] = [
    {
      kind: 'options',
      id: 'job',
      label: LABEL.job ?? 'JOB',
      valueLabel: job.label,
      options: def.jobs.map((j) => ({ id: j.id, label: j.label })),
      selectedId: job.id,
      onSelect: (id) => {
        // Picking the unit already on the bench changes nothing (the tray calls this for the selected chip too).
        if (id === job.id) return;
        // A different unit goes on the bench: the bench returns to its starting settings.
        setJobId(id);
        setV(bench.start);
        setActionRefusal(null);
        setLastLog('');
        setPicks((n) => n + 1);
      },
      sticky: true,
      locked: isPowered(v) ? JOB_POWER_LOCK : undefined,
    },
    ...bench.controls.map((c): DockParam => {
      const label = LABEL[c.id] ?? c.id.toUpperCase();
      const locked = benchLock(c);
      if (c.kind === 'keys') {
        const sel = String(v[c.id] ?? '');
        return {
          kind: 'options',
          id: c.id,
          label,
          valueLabel: c.options.find((o) => o.id === sel)?.label ?? '',
          options: c.options.map((o) => ({ id: o.id, label: o.label, blurb: o.blurb })),
          selectedId: sel,
          onSelect: (id) => change(c.id, id),
          sticky: true,
          locked,
        };
      }
      if (c.kind === 'steps') {
        return {
          kind: 'fader',
          id: c.id,
          label,
          value: stepToLane(c, String(v[c.id] ?? '')),
          onChange: (t) => change(c.id, stepFromLane(c, t).id),
          format: (t) => stepFromLane(c, t).label,
          formatShort: (t) => stepFromLane(c, t).short ?? stepFromLane(c, t).label,
          steps: c.options.length,
          locked,
        };
      }
      if (c.kind === 'slider') {
        const x = typeof v[c.id] === 'number' ? (v[c.id] as number) : c.min;
        return {
          kind: 'fader',
          id: c.id,
          label,
          value: toLane(c, x),
          onChange: (t) => change(c.id, fromLane(c, t)),
          format: (t) => c.format(fromLane(c, t)),
          formatShort: c.formatShort ? (t) => c.formatShort!(fromLane(c, t)) : undefined,
          steps: c.steps,
          locked,
        };
      }
      return { kind: 'action', id: c.id, label: c.label, onPress: () => undefined, disabled: !!locked };
    }),
    {
      kind: 'action',
      id: 'log',
      label: LABEL.log ?? 'LOG READING',
      onPress: () => {
        if (logWhy || reading.evidenceId == null) return;
        setP(logReading(def, job, p, stopId, reading.evidenceId, reading.display));
        setLastLog(reading.evidenceId);
        setPicks((n) => n + 1);
      },
      disabled: !!logWhy,
    },
  ];

  // ── the cards ────────────────────────────────────────────────────────────
  const hazardCard: DecisionCard = { ...def.hazard, correctId: hazardAnswer(def, job, stopId) };
  const record = p.repaired ? { ...p.before, ...p.after } : p.before;
  const dxCard: DecisionCard = {
    id: `${job.id}_diagnosis`,
    title: 'Which diagnosis do the readings support?',
    details: def.evidence.filter((e) => e.id in p.before).map((e) => `${e.label}: ${p.before[e.id]}`),
    choices: def.diagnoses,
    correctId: job.diagnosisId,
  };
  const dxText = def.diagnoses.find((c) => c.id === job.diagnosisId)?.text ?? '';
  const actCard: DecisionCard = { id: `${job.id}_action`, title: 'What is the right action?', details: [dxText], choices: def.actions, correctId: job.actionId };
  const needMore = missing(job.required, p.before);
  const checkAgain = missing(job.verify, p.after);
  const showDx = !job.stopWork && stage !== 'hazard' && stage !== 'measure';
  const showAct = !job.stopWork && (stage === 'act' || stage === 'verify' || stage === 'passed');

  // ── Lesson 20 only: the lesson's own state captions, and the guide's view of the page ──
  const stateIds = useMemo(
    () => (bench.lessonStates ? bench.lessonStates({ stage, job, v, reading, repaired: p.repaired, actionRefused: !!actionRefusal }) : []),
    [bench, stage, job, v, reading, p.repaired, actionRefusal],
  );
  const shown = useMemo(() => (SIM ? stateIds.map((id) => SIM.states.find((x) => x.id === id)).filter((x): x is SimState => !!x) : []), [SIM, stateIds]);
  // `track` (review 2026-12-15, seen on screen): Lesson 20 step 8's NOTICE quotes the POT TRACK reading. The guide may
  // ask for POT TRACK only once the meter is on Ω, because the scope's PROBES lane has no POT TRACK position. A plain
  // `probes` rule printed "tap PROBES and pick POT TRACK" before the step's own taps, when it could not be done.
  const track = v.tool === 'meter_ohms' && v.probes !== 'pot_track' ? 'moved' : 'shown';
  const walkState = useWalkState({ ...(v as Record<string, WalkValue>), job: job.id, log: lastLog, state: stateIds[0] ?? '', stage, picks, track });
  const walkSetters = useMemo<WalkSetters>(() => {
    const out: Record<string, { set: (x: WalkValue) => void; slider?: boolean; pos?: (x: number) => number }> = {};
    for (const c of bench.controls) {
      if (c.kind === 'keys') out[c.id] = { set: (x) => change(c.id, String(x)) };
      else if (c.kind === 'steps') out[c.id] = { set: (x) => change(c.id, String(x)), slider: true };
      else if (c.kind === 'slider') out[c.id] = { set: (x) => change(c.id, Number(x)), slider: true, pos: (x) => toLane(c, x) };
    }
    return out;
    // `change` only reads the bench
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bench]);
  // The guide's `blocked` list names LOG READING only, while it is dimmed: an action key has no lock note of its
  // own, so the card is where its reason is said. The bench's locks and JOB's are ones the student lifts (POWER
  // OFF) and a locked key says its own reason when it is tapped; listing them printed the POWER reason on every
  // powered step whose rule only keeps such a setting (see BenchLessonPage).
  const blocked: Record<string, string> = logWhy ? { log: logWhy } : {};
  const binding: WalkBinding | null = walk && L ? { walk, state: walkState, setters: walkSetters, blocked } : null;
  const pickCheck = (qid: string, id: string) => setCheckAnswers((a) => ({ ...a, [qid]: [...(a[qid] ?? []).filter((x) => x !== id), id] }));

  return (
    <>
    <RackUnit
      stage={{
        render: (w, h) => <BenchStage w={w} h={h} panels={view.panels} summary={view.summary} keyItems={def.figure.key} keyCells={bench.keyCells} keyHere={view.keyHere} keyAnchor={at('key') ?? 'ew.case.key'} />,
        size: 'L',
        phoneHeight: glassHeight(winH),
        minWell: 96,
        bezel: [...view.bezel],
        modelNote: MODEL_NOTE,
        fullScreen: true,
        captionsId: L ? `electronics.l${String(L.num).padStart(2, '0')}` : `electronics.${def.id}`,
      }}
      params={params}
      initialParam={bench.initialParam ?? 'job'}
    >
      <View style={partStyles.well}>
        {/* THE JOB BOX IS A GUIDE SPOT (ew.20.symptom). It is the one part of the page under the display that is on
            screen before the student scrolls. Lesson 20's first guided step names the HAZARD CHECK card, which is
            further down: with nothing lit, the guide's card sat over the whole 140 pt of page under the display at
            phone size and the card it named could not be reached (seen in the browser 2026-12-15). Lit, the job box
            sends the guide's card up beside the display, and the page is free to scroll. */}
        <Spot id={at('symptom')}>
        <View style={[styles.job, stage === 'passed' && styles.jobPassed]} accessibilityLiveRegion="polite">
          <Text style={styles.jobHead}>{job.label}</Text>
          <Text style={styles.jobLabel}>THE CUSTOMER REPORTS</Text>
          <Text style={partStyles.nowText}>{job.symptom}</Text>
          <Text style={styles.jobLabel}>NEXT</Text>
          <Text style={partStyles.nowText}>{nextWords(stage, job, p)}</Text>
          <Text style={styles.jobs}>
            {def.jobs.map((j) => `${j.label}: ${jobPassed(def, j, all[j.id], stopId) ? 'passed' : 'open'}`).join('   ')}
          </Text>
          {passedAll ? <Text style={partStyles.allRight}>✓ You passed every job in this case.</Text> : null}
        </View>
        </Spot>

        {SIM && shown.length ? <NowBox shown={shown} alertHead="THE BENCH DOES NOT ALLOW THIS" /> : null}

        <Section title="HAZARD CHECK">
          <DecisionCardView
            card={hazardCard}
            tried={p.hazard}
            onPick={(cid) => {
              setP(pickHazard(p, cid));
              setPicks((n) => n + 1);
            }}
            detailsHead="BEFORE THE BENCH IS TOUCHED"
            anchors={{ card: at(def.hazard.id) }}
          />
        </Section>

        {stage === 'passed' ? (
          <View style={styles.debrief}>
            <Text style={styles.debriefHead}>WHAT THE EVIDENCE SHOWED</Text>
            <Text style={partStyles.nowText}>{job.debrief}</Text>
          </View>
        ) : null}

        {job.stopWork || stage === 'hazard' ? null : (
          <>
            <View style={[partStyles.now, reading.refusal ? partStyles.nowAlert : null]} accessibilityLiveRegion="polite">
              <Text style={[partStyles.nowHead, reading.refusal ? { color: '#ff6b5e' } : null]}>WHAT THE BENCH SHOWS</Text>
              {reading.refusal ? (
                <View style={partStyles.alert}>
                  <Text style={partStyles.alertHead}>THE BENCH DOES NOT ALLOW THIS</Text>
                  <Text style={partStyles.alertText}>{reading.refusal}</Text>
                </View>
              ) : (
                <>
                  <Text style={styles.readingNow}>{reading.display}</Text>
                  <Text style={partStyles.controlNote}>
                    {reading.evidenceId == null ? (reading.note ?? NOT_A_RECORD_READING) : `LOG READING writes this reading into the record as: ${def.evidence.find((e) => e.id === reading.evidenceId)?.label ?? ''}.`}
                  </Text>
                </>
              )}
            </View>

            <Spot id={at('record')}>
            <Section title="SERVICE RECORD">
              {def.evidence.map((e) => {
                const needed = job.required.includes(e.id);
                const again = p.repaired && job.verify.includes(e.id);
                return (
                  <View key={e.id} style={styles.recRow} accessible accessibilityLabel={`${e.label}. ${e.id in p.before ? `Logged: ${p.before[e.id]}` : 'Not taken yet'}${p.repaired && e.id in p.after ? `. After the action: ${p.after[e.id]}` : ''}. ${e.how}`}>
                    <Text style={styles.recLabel}>
                      {e.label}
                      {needed && !(e.id in p.before) ? <Text style={styles.recTag}>{'  NEEDED'}</Text> : null}
                      {again && !(e.id in p.after) ? <Text style={styles.recTag}>{e.id in p.before ? '  CHECK AGAIN' : '  CHECK'}</Text> : null}
                    </Text>
                    <Text style={[styles.recValue, !(e.id in p.before) && styles.recEmpty]}>{e.id in p.before ? p.before[e.id] : 'not taken yet'}</Text>
                    {p.repaired && e.id in p.after ? <Text style={styles.recAfter}>{`After the action: ${p.after[e.id]}`}</Text> : null}
                    <Text style={partStyles.controlNote}>{e.how}</Text>
                  </View>
                );
              })}
            </Section>
            </Spot>

            {/* The DIAGNOSIS and ACTION sections are guide spots on Lesson 20 (ew.20.diagnosis, ew.20.action), the way the
                job box is: the guide walks JOB 1 to passed, and its two card steps light these (FX7 2026-12-15). */}
            <Spot id={at('diagnosis')}>
            <Section title="DIAGNOSIS">
              {showDx ? (
                <DecisionCardView card={dxCard} tried={p.diagnosis} onPick={(cid) => setP(pickDiagnosis(def, job, p, stopId, cid))} detailsHead="THE RECORD SHOWS" />
              ) : (
                <Text style={partStyles.p}>{`A diagnosis counts only when the evidence for it is in the record. Still needed in the record: ${needMore.map((id) => def.evidence.find((e) => e.id === id)?.label ?? id).join('; ')}.`}</Text>
              )}
            </Section>
            </Spot>

            <Spot id={at('action')}>
            <Section title="ACTION">
              {showAct ? (
                <>
                  <DecisionCardView
                    card={actCard}
                    tried={p.action}
                    onPick={(cid) => {
                      const r = pickAction(def, job, p, stopId, cid, isPowered(v), bench.partActions);
                      setActionRefusal(r.refusal);
                      if (r.progress !== p) setP(r.progress);
                    }}
                    detailsHead="YOUR DIAGNOSIS"
                  />
                  {actionRefusal ? (
                    <View style={partStyles.alert} accessibilityLiveRegion="assertive">
                      <Text style={partStyles.alertHead}>THE BENCH DOES NOT ALLOW THIS</Text>
                      <Text style={partStyles.alertText}>{actionRefusal}</Text>
                    </View>
                  ) : null}
                  {stage === 'verify' ? <Text style={partStyles.tryAgain}>{`Still to check after the action: ${checkAgain.map((id) => def.evidence.find((e) => e.id === id)?.label ?? id).join('; ')}.`}</Text> : null}
                </>
              ) : (
                <Text style={partStyles.p}>The action opens once the diagnosis is right.</Text>
              )}
            </Section>
            </Spot>
          </>
        )}

        <Section title={L ? 'THE JOBS' : 'THE CASE'}>
          {def.brief.map((b, i) => (
            <View key={i} style={partStyles.point}>
              <Text style={partStyles.bullet}>•</Text>
              <Text style={[partStyles.p, partStyles.pointText]}>{b}</Text>
            </View>
          ))}
          {L ? null : <Text style={partStyles.p}>{def.figure.caption}</Text>}
          {L ? null : <ModelLine model={def.model} />}
        </Section>

        {L && SIM ? (
          <>
            <Reading L={L} intro={SIM.intro} controls={SIM.controls} />
            <End L={L} answers={checkAnswers} allRight={L.checks.every((q) => (checkAnswers[q.id] ?? []).includes(q.correctId))} workDone={passedAll} workName="jobs" onPick={pickCheck} />
          </>
        ) : (
          <>
            <View style={partStyles.takeaway}>
              <Text style={partStyles.takeHead}>TAKEAWAY</Text>
              <Text style={partStyles.takeText}>{def.takeaway}</Text>
            </View>
            <GlossaryChips names={def.glossary} />
          </>
        )}
      </View>
    </RackUnit>
    {walkHost && binding ? <WalkthroughHost binding={binding} /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  job: { borderRadius: 10, borderWidth: 1, borderColor: 'rgba(240,180,60,0.5)', backgroundColor: 'rgba(240,180,60,0.06)', padding: 10, gap: 5 },
  jobPassed: { borderColor: 'rgba(55,224,95,0.55)', backgroundColor: 'rgba(55,224,95,0.05)' },
  jobHead: { color: colors.amber, fontFamily: fonts.oswaldSemiBold, fontSize: 14, letterSpacing: 1.2 },
  jobLabel: { color: colors.textMuted, fontFamily: fonts.oswaldMedium, fontSize: 10.5, letterSpacing: 1.4, marginTop: 3 },
  jobs: { color: colors.textSub, fontFamily: fonts.barlowMedium, fontSize: 13, lineHeight: 18, marginTop: 4 },
  debrief: { borderRadius: 10, borderWidth: 1, borderColor: 'rgba(55,224,95,0.55)', backgroundColor: 'rgba(55,224,95,0.05)', padding: 10, gap: 5 },
  debriefHead: { color: colors.green, fontFamily: fonts.oswaldMedium, fontSize: 10.5, letterSpacing: 1.4 },
  readingNow: { color: colors.textPrimary, fontFamily: fonts.oswaldMedium, fontSize: 18, letterSpacing: 0.4 },
  recRow: { borderLeftWidth: 2, borderLeftColor: colors.amber, paddingLeft: 9, gap: 2 },
  recLabel: { color: colors.textPrimary, fontFamily: fonts.barlowSemiBold, fontSize: 14, lineHeight: 19 },
  recTag: { color: colors.orange, fontFamily: fonts.oswaldMedium, fontSize: 10.5, letterSpacing: 1.2 },
  recValue: { color: colors.textPrimary, fontFamily: fonts.oswaldMedium, fontSize: 15, letterSpacing: 0.3 },
  recEmpty: { color: colors.textMuted, fontFamily: fonts.barlowRegular, fontSize: 13.5 },
  recAfter: { color: '#bdf5cb', fontFamily: fonts.barlowSemiBold, fontSize: 14, lineHeight: 19 },
});
