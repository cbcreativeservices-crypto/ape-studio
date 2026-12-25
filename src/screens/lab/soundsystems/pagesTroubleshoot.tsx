/**
 * Sound Systems Lab — TROUBLESHOOT mode: the bench, on the Rack Unit
 * (owner 2026-09-25).
 *
 * Page 1 explains the bench (a document — its map is a worked example, not
 * a live instrument). Pages 2–6 each hold one fault group: the nine
 * stations stay PINNED on the glass; CASE picks a fault from the group,
 * PROBE reads a station (the reading appears on the map and in the tray so
 * the walk is never a scroll away), FAULT names it. The grade records
 * whether the diagnosis was right AND whether the walk was source-forward —
 * both come from features/soundsystems/faults.ts, which also says where the
 * symptom leaves doubt (`startAt`): the walk starts THERE, not always at the
 * microphone.
 */
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../../../theme/tokens';
import type { PageCtx } from '../kit/PagedLab';
import { Body, Card, Eyebrow, Lead, Prompt } from '../tuning/components/primitives';
import { FAULT_GROUPS, faultsInGroup, gradeAttempt, stationLabelFor, type FaultCase, type FaultGroup, type Reading } from '../../../features/soundsystems/faults';
import { markFaultSolved, useSoundSystemsProgress } from '../../../features/soundsystems/progress';
import { STATION_LABEL, STATION_ORDER, type Station } from '../../../features/soundsystems/types';
import type { DockParam } from '../rack/rackTypes';
import { ChapterTag, DeeperRow, GoalChips, KeyFact, LabLink, useVisitGoals, VerdictLine } from './bits';
import { benchMap, MAP_H, MAP_W, ReadingKey, SystemMap, type MapNode, type MapState } from './art/SystemMap';
import { SoundSystemsRackLayout, type SsPageDef } from './rackLayout';
import { TitledStage } from '../rack/TitledStage';
import { canName, faultKeyId, mapReadout, NAME_NEEDS_A_PROBE, readoutOf } from './fixHelpers';

export function stateOf(r: Reading): MapState {
  if (r.flags && r.flags.length) return r.signal === 'clip' ? 'clip' : r.signal === 'hot' ? 'hot' : 'flag';
  return r.signal === 'ok' ? 'ok' : r.signal === 'none' ? 'none' : r.signal === 'low' ? 'flag' : r.signal === 'hot' ? 'hot' : 'clip';
}

// The readout words, the FAULT lock and the per-case tray id are pure
// helpers (lab fix round 2026-11-14, F2) so the tests reach them.
export { readoutOf, mapReadout } from './fixHelpers';


/** Where the bench intro's worked example stops (its answer). */
export const BENCH_EXAMPLE_STOP: Station = 'processor';

function shuffled(n: number): number[] {
  const idx = Array.from({ length: n }, (_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return idx;
}

/* ── a group page ───────────────────────────────────────────────────────── */

function GroupPage({ group, ctx }: { group: FaultGroup; ctx: PageCtx }) {
  const g = FAULT_GROUPS.find((x) => x.id === group)!;
  const cases = faultsInGroup(group);
  const progress = useSoundSystemsProgress();
  const [open, setOpen] = useState<string | null>(null);
  const [probes, setProbes] = useState<Station[]>([]);
  const [last, setLast] = useState<Station | null>(null);
  const [pick, setPick] = useState<number | null>(null);
  /** How many probes had been taken when the current pick was made. */
  const [pickedAt, setPickedAt] = useState(0);
  const [order, setOrder] = useState<number[]>([]);
  /** One count per case run (a new case, or RESET): the FAULT key's id
   *  carries it, so the dock's open FAULT tray from the LAST case closes
   *  when a new case goes on the bench — it covered NEXT and showed the
   *  answers before any probe (lab fix round 2026-11-14, F2, quick win 10). */
  const [run, setRun] = useState(0);
  const solvedHere = cases.filter((c) => progress.faults.includes(c.id)).length;
  const forwardHere = cases.filter((c) => progress.forward.includes(c.id)).length;
  const goals = [{ label: `Solve all ${cases.length} faults`, hit: solvedHere >= cases.length }, { label: 'Solve at least one with a source-forward walk', hit: forwardHere >= 1 }];
  const latched = useVisitGoals(ctx, goals);
  const c: FaultCase | undefined = open ? cases.find((x) => x.id === open) : undefined;
  const openCase = (id: string | null) => {
    setOpen(id);
    setProbes([]);
    setLast(null);
    setPick(null);
    setRun((n) => n + 1);
    const next = id ? cases.find((x) => x.id === id) : undefined;
    setOrder(next ? shuffled(next.options.length) : []);
  };
  const grade = c && pick != null ? gradeAttempt(c, probes, pick) : null;
  const solved = !!grade?.correct;
  // A wrong pick locks FAULT until the next probe — naming is earned by
  // reading, not by cycling the options (bug hunt 2026-09-29).
  const locked = !!grade && !grade.correct && probes.length === pickedAt;
  useEffect(() => {
    if (c && solved) markFaultSolved(c.id, grade!.forward);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [solved]);
  const base = useMemo(() => benchMap(c?.labels ?? {}, c?.kinds ?? {}), [c]);
  const nodes: MapNode[] = base.nodes.map((n) => {
    const s = n.id as Station;
    if (!c) return { ...n, state: 'unknown' };
    const r = c.reads[s];
    const probed = probes.includes(s);
    return { ...n, state: probed ? stateOf(r) : 'unknown', value: probed ? mapReadout(r) : undefined };
  });
  const backwards = probes.length > 1 && STATION_ORDER.indexOf(probes[probes.length - 1]) < STATION_ORDER.indexOf(probes[probes.length - 2]);
  const reading = c && last ? c.reads[last] : null;
  const label = (s: Station) => (c ? stationLabelFor(c, s, STATION_LABEL[s]) : STATION_LABEL[s]);
  const probe = (s: Station) => {
    if (!c || solved) return;
    // Re-reading the station just read is not a new probe (bug hunt 2026-09-29).
    setProbes((p) => (p[p.length - 1] === s ? p : [...p, s]));
    setLast(s);
  };
  const gradeText = grade
    ? grade.correct
      ? `Correct${grade.forward ? ' — and a source-forward walk' : ' — but not a forward walk'}. ${grade.probes} probe${grade.probes === 1 ? '' : 's'}; a disciplined walk from the ${c ? label(c.startAt) : ''} needs ${grade.minimal}.`
      : // the option's own reason first (lab fix round 2026-11-14, phase 2, F2)
        `Not this one. ${c && pick != null && c.why?.[pick] ? `${c.why[pick]} ` : ''}${grade.sawFault ? 'You have already read the station where the reading changed. Look at that reading again.' : 'You have not yet read the station where the reading changes. Keep walking forward.'} FAULT re-opens after your next probe.`
    : null;
  const params: DockParam[] = [
    {
      kind: 'options',
      id: 'case',
      label: 'CASE',
      valueLabel: c ? `${cases.indexOf(c) + 1}` : 'Pick',
      valueA11y: c ? c.title : 'pick a case',
      options: cases.map((f) => ({
        id: f.id,
        label: `${progress.faults.includes(f.id) ? (progress.forward.includes(f.id) ? '✓✓ ' : '✓ ') : '○ '}${f.title}`,
        blurb: f.symptom,
      })),
      selectedId: open,
      onSelect: (id) => openCase(id),
    },
    ...(c
      ? [
          {
            kind: 'options',
            id: 'probe',
            label: 'PROBE',
            valueLabel: last ? mapReadout(c.reads[last]) : `${probes.length}`,
            valueA11y: last ? `${label(last)}: ${readoutOf(c.reads[last])}` : `${probes.length} probed`,
            options: STATION_ORDER.map((s) => ({
              id: s,
              label: `${probes.includes(s) ? `${readoutOf(c.reads[s])} · ` : ''}${label(s)}`,
              blurb: probes.includes(s) ? c.reads[s].note : s === c.startAt && probes.length === 0 ? 'This is the first station in doubt. Start the walk here.' : 'Not read yet. Tap to probe it.',
            })),
            selectedId: last,
            onSelect: (id) => probe(id as Station),
            sticky: true,
          } as DockParam,
          {
            kind: 'options',
            // A new id per case run, and once more when the case is solved:
            // the tray closes so the debrief and NEXT are in view.
            id: faultKeyId(run, solved),
            label: 'FAULT',
            valueLabel: grade ? (grade.correct ? '✓' : '✗') : probes.length === 0 ? 'Probe first' : 'Name it',
            // Naming needs a reading (lab fix round 2026-11-14, F2: a
            // 0-probe answer counted as solved).
            locked: probes.length === 0 && pick == null ? NAME_NEEDS_A_PROBE : undefined,
            options: order.map((i) => ({ id: `${i}`, label: c.options[i], blurb: pick === i && gradeText ? gradeText : locked ? 'Probe another station before naming the fault again.' : 'Tap to name this as the fault.' })),
            selectedId: pick == null ? null : `${pick}`,
            onSelect: (id) => {
              if (!canName(solved, locked, probes.length)) return;
              setPick(Number(id));
              setPickedAt(probes.length);
            },
            sticky: true,
          } as DockParam,
          ...(probes.length || pick != null
            ? [{ kind: 'action', id: 'reset', label: 'RESET', onPress: () => { setProbes([]); setLast(null); setPick(null); setRun((n) => n + 1); }, tint: colors.red } as DockParam]
            : []),
          { kind: 'action', id: 'bench', label: 'BENCH', onPress: () => openCase(null) } as DockParam,
        ]
      : []),
  ];
  const caseList = (
    <>
      {cases.map((f) => {
        const done = progress.faults.includes(f.id);
        const fwd = progress.forward.includes(f.id);
        return (
          <Pressable key={f.id} onPress={() => openCase(f.id)} style={[styles.case, done && styles.caseDone]} accessibilityRole="button" accessibilityLabel={`${f.title}${done ? `, solved${fwd ? ' with a forward walk' : ''}` : ''}. ${f.symptom}`}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[styles.caseTitle, done && { color: colors.textPrimary }]}>{done ? (fwd ? '✓✓ ' : '✓ ') : '○ '}{f.title}</Text>
              <Text style={styles.caseSymptom}>{f.symptom}</Text>
            </View>
            <Text style={styles.caseGo}>›</Text>
          </Pressable>
        );
      })}
      <Body>{solvedHere} solved · {forwardHere} with a forward walk (✓✓).</Body>
    </>
  );
  const caseView = c ? (
    <>
      <Card tone="math">
        <Eyebrow>{c.title.toUpperCase()}{progress.faults.includes(c.id) && !solved ? ' · SOLVED BEFORE' : ''}</Eyebrow>
        <Text style={styles.symptom}>{c.symptom}</Text>
        <Body>{c.setup}</Body>
      </Card>
      {/* The step line follows the walk (checker C1): it went stale once a
          reading had changed and after the case was solved. */}
      <Prompt>{probes.length === 0 ? `The first station the symptom leaves in doubt is the ${label(c.startAt).toUpperCase()}. Start there and walk forward.` : solved ? 'Solved. Read WHY, THE FIX and THE WALK below.' : reading && stateOf(reading) !== 'ok' ? 'This reading is not healthy. Open FAULT and name what you think changed here, or probe one more station to be sure.' : 'Keep walking forward until the reading changes — then name the fault.'}</Prompt>
      {backwards ? <VerdictLine ok={false} warn>You jumped backward. The bench still records the answer, but not as a forward walk.</VerdictLine> : null}
      {reading && last ? (
        <Card tone={stateOf(reading) === 'ok' ? 'ok' : 'warn'}>
          <Eyebrow>{label(last).toUpperCase()} · {readoutOf(reading)}</Eyebrow>
          <Body>{reading.note}</Body>
        </Card>
      ) : null}
      {grade && !grade.correct ? <VerdictLine ok={false}>{gradeText}</VerdictLine> : null}
      {grade && grade.correct ? (
        <>
          {/* SH-69 (owner 2026-11-15: "build waves 1 thru 3"): the fault ends
              on its rule, as the DJ lab's "Fixed." lines do; the grade line
              (probes against the minimum) moved into THE WALK, so the screen
              gains no line. */}
          <VerdictLine ok>{`Fixed. ${c.rule}`}</VerdictLine>
          <Card tone="ok">
            <Eyebrow>WHY</Eyebrow>
            <Body>{c.explain}</Body>
            <Eyebrow>THE FIX</Eyebrow>
            <Body>{c.fix}</Body>
            <Eyebrow>THE WALK</Eyebrow>
            <Body>{`${gradeText} ${c.forward}`}</Body>
          </Card>
        </>
      ) : null}
    </>
  ) : null;
  return (
    <SoundSystemsRackLayout
      rack={{
        size: 'L',
        modelNote: 'A teaching model: the readings come from sample faults.',
        initialParam: 'case',
        // The case's TITLE cropped in its bezel cell ("SIGNAL REACHES THE
        // MIX…"): it prints in full above the map now, with the fault group
        // under it (owner 2026-09-29, TitledStage). The bezel
        // keeps the case number / the solved count.
        bezel: [
          { k: 'CASE', v: c ? `${cases.indexOf(c) + 1}` : `${solvedHere} SOLVED`, vA11y: c ? c.title : undefined, flex: 1.2 },
          { k: 'PROBED', caption: 'stations read', v: c ? `${probes.length}` : '—', flex: 0.8 },
          { k: 'READS', caption: 'what it shows', v: c && last ? readoutOf(c.reads[last]) : '—', tint: c && last ? (stateOf(c.reads[last]) === 'ok' ? colors.greenBright : colors.orange) : undefined, flex: 1.3 },
          { k: 'GRADE', caption: 'right + walk', v: grade ? (grade.correct ? (grade.forward ? '✓✓' : '✓') : '✗') : '—', tint: grade ? (grade.correct ? colors.green : colors.red) : undefined, flex: 0.7 },
        ],
        stage: (w, h) => (
          <TitledStage w={w} h={h} aspect={MAP_W / MAP_H} title={c ? c.title : g.title} subtitle={c ? g.title : 'Pick a case to put it on the bench'}>
            <SystemMap
              nodes={nodes}
              edges={base.edges}
              running={false}
              onTap={c ? (id) => probe(id as Station) : undefined}
              selectedId={c ? last ?? c.startAt : null}
              a11y={c ? `The nine stations. ${probes.length} probed. The first station in doubt is the ${label(c.startAt)}. Tap a station to read it.` : 'The nine stations of the bench, nothing probed. Pick a case to begin.'}
            />
          </TitledStage>
        ),
        params,
      }}
      caption={c ? 'PROBE a station (or tap it on the map) and read it. Walk forward until the reading changes, then open FAULT and name it. BENCH returns to the list.' : 'Open CASE and pick a fault (or tap one below) to put it on the bench. You will take your readings at the nine stations above.'}
      wellTop={c ? caseView : caseList}
    >
      <ChapterTag n={14}>{`THE BENCH · ${g.title.toUpperCase()}`}</ChapterTag>
      <Lead>{g.blurb}</Lead>
      <ReadingKey />
      <GoalChips goals={goals} latched={latched} />
    </SoundSystemsRackLayout>
  );
}

/* ── page 1 · how the bench works ───────────────────────────────────────── */

function PageBenchIntro({ ctx }: { ctx: PageCtx }) {
  // Owner decision 1, 2026-11-14 ("done" = work done): the page used to count
  // the moment it opened. It now counts once the learner finds, on the worked
  // example, the station where the walk stopped.
  const [picked, setPicked] = useState<Station | null>(null);
  const found = picked === BENCH_EXAMPLE_STOP;
  const goals = [{ label: 'Find where the example walk stopped', hit: found }];
  const latched = useVisitGoals(ctx, goals);
  const progress = useSoundSystemsProgress();
  const demo = useMemo(() => benchMap({}, {}), []);
  const nodes: MapNode[] = demo.nodes.map((n) => {
    const i = STATION_ORDER.indexOf(n.id as Station);
    return { ...n, state: i < 3 ? 'unknown' : i < 5 ? 'ok' : i === 5 ? 'none' : 'unknown', value: i === 3 ? 'OK' : i === 4 ? 'OK' : i === 5 ? 'NO SIGNAL' : undefined };
  });
  return (
    <View style={{ gap: 12 }}>
      <ChapterTag n={14}>TESTING AND TROUBLESHOOTING · THE BENCH</ChapterTag>
      <Body>Here is an example case. The symptom cleared the first three stations, which means the fault cannot be there. So the walk started at the console input and moved forward one station at a time. Find the station where this walk stopped, and tap it on the map.</Body>
      <SystemMap nodes={nodes} edges={demo.edges.map((e) => ({ ...e, dead: STATION_ORDER.indexOf(e.to as Station) > 5 }))} running={false} onTap={(id) => setPicked(id as Station)} selectedId={picked} a11y="An example walk: console in and console out read healthy, one station reads no signal, and everything after it is unlit. Tap a station." />
      {picked ? (
        <VerdictLine ok={found}>
          {found
            ? 'Yes: the processor. Two healthy readings, then NO SIGNAL. The first reading that is not healthy is the answer.'
            : picked === 'consoleIn' || picked === 'consoleOut'
              ? 'That one reads OK: the signal is still healthy there. Walk on to the first reading that is not.'
              : 'Not that one. Start where the walk started, the console input, and stop at the first reading that is not healthy.'}
        </VerdictLine>
      ) : null}
      <GoalChips goals={goals} latched={latched} />
      <ReadingKey />
      <Lead>
        Twenty-two faults from real shows, in five groups. Each one hands you a symptom and a system. You probe the stations on the map — each probe reveals what a technician would read there — and then you name the fault.
      </Lead>
      <Card tone="math">
        <Eyebrow>WHERE THE WALK STARTS</Eyebrow>
        <Body>Not always at the microphone. The symptom tells you which stations are already cleared: “one vocal is dead, the band is fine” starts at that source; “nothing anywhere” starts at the console input, because one look at the channel meters tells you whether everything before the console is working. If those meters are moving, the next probe is the console output. Every case tells you where to start. A probe before that station is not wrong, only wasted.</Body>
      </Card>
      <Card tone="math">
        <Eyebrow>HOW A CASE IS GRADED</Eyebrow>
        <Body>✓ — the right diagnosis. ✓✓ — the right diagnosis AND a source-forward walk: you read the starting station and the faulty one, never jump back toward the source, and never guess at the loudspeaker first. The bench also compares your number of probes with the fewest that a disciplined walk from the start needs.</Body>
      </Card>
      <KeyFact>Start where the symptom leaves doubt. Read each station. Stop at the first reading that is not healthy. That station is the fault, or where the fault became visible — and the reading tells you which.</KeyFact>
      <Card>
        <Eyebrow>YOUR BENCH SO FAR</Eyebrow>
        <Body>{progress.faults.length} solved · {progress.forward.length} with a forward walk.</Body>
      </Card>
      <DeeperRow>
        <LabLink route="MeterModule" label="Signal Detective — read the meters" params={{ id: 'detective' }} />
        <LabLink route="ConnectorSelectLab" label="Connectors & Cable Selection — the cable tester" />
      </DeeperRow>
    </View>
  );
}

export const SS_TROUBLESHOOT_PAGES: SsPageDef[] = [
  { title: 'How the bench works', short: 'BENCH', Component: PageBenchIntro, manualDone: true },
  ...FAULT_GROUPS.map((g) => ({
    title: g.title,
    short: g.title.split(' ')[0].toUpperCase(),
    manualDone: true,
    rack: true,
    Component: ({ ctx }: { ctx: PageCtx }) => <GroupPage group={g.id} ctx={ctx} />,
  })),
];

const styles = StyleSheet.create({
  symptom: { color: colors.textPrimary, fontFamily: fonts.barlowMedium, fontSize: 15, lineHeight: 21 },
  case: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 10, borderWidth: 1, borderColor: colors.hairline, backgroundColor: '#101013', padding: 10, minHeight: 56 },
  caseDone: { borderColor: '#2f4a3a' },
  caseTitle: { color: colors.textSecondary, fontFamily: fonts.oswaldMedium, fontSize: 12.5, letterSpacing: 0.6 },
  caseSymptom: { color: colors.textSub, fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17 },
  caseGo: { color: colors.amber, fontFamily: fonts.oswaldSemiBold, fontSize: 18 },
});
