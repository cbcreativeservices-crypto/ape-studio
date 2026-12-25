/**
 * Sound Systems Lab — LEARN pages 1–7 (chapters 1–4).
 *
 * Chapter 1 · the complete system (one map, many systems; trace the signal)
 * Chapter 2 · PA system types (ten kinds; match the venue)
 * Chapter 3 · output configurations (thirteen, visual only; choose one)
 * Chapter 4 · the routing map (six tools, and the ROUTE mode to drill them)
 *
 * Every page with a live display and controls is a RACK page (owner
 * 2026-09-25): the instrument pinned on the glass, its readouts on the bezel,
 * its controls in the dock, the reading in the scroll well between them.
 * Pages that are reading or a set of checks keep the document layout. Copy
 * is the register a working engineer uses with a client: plain, technical,
 * no promises. "Live sound reinforcement" throughout.
 */
import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../../../theme/tokens';
import type { PageCtx } from '../kit/PagedLab';
import { Body, Btn, Card, Eyebrow, Lead, Prompt, Row } from '../tuning/components/primitives';
import { UnderstandingCheck } from '../tuning/components/check';
import { gearSpec, LEVEL_LABEL } from '../../../features/soundsystems/gear';
import { OUTPUT_CONFIGS, SYSTEM_TYPES, VENUE_CASES, FEEDS, type FeedId, type OutputConfig } from '../../../features/soundsystems/configs';
import { ROUTING_TOOLS } from '../../../features/soundsystems/console';
import { slotDef } from '../../../features/soundsystems/system';
import { STATION_LABEL, STATION_ORDER, type Station } from '../../../features/soundsystems/types';
import type { DockParam } from '../rack/rackTypes';
import { ChapterTag, DeeperRow, GoalChips, KeyFact, LabLink, Readout, ReadoutRow, useVisitGoals, VerdictLine } from './bits';
import { GearGlyph } from './art/gearArt';
import { benchMap, chapterOneMap, MAP_H, MAP_W, SystemMap, type MapEdge, type MapNode, type MapVariant } from './art/SystemMap';
import { FieldKey, PLOT_H, PLOT_W, VenueView } from './art/VenueView';
import { layoutToBeams, layoutToPlaced } from './plot';
import { flipFader, SoundSystemsRackLayout, type SsPageDef } from './rackLayout';
import { StageFit } from '../rack/StageFit';
import { TitledStage } from '../rack/TitledStage';
import { leftWord } from './fixHelpers';


/* ── 1 · The complete system ────────────────────────────────────────────── */

function PageSystem({ ctx }: { ctx: PageCtx }) {
  const [v, setV] = useState<MapVariant>({ input: 'stagebox', house: 'passive' });
  const [sel, setSel] = useState<string | null>(null);
  const [seen, setSeen] = useState<Set<string>>(new Set());
  const [builds, setBuilds] = useState<Set<string>>(new Set(['stagebox-passive']));
  const map = useMemo(() => chapterOneMap(v), [v]);
  // Stable handlers (owner 2026-10-14, "redraw only the station that
  // changed"): a STATION step hands the map the same onTap, and a station
  // already seen keeps the same Set — so nothing but the two cards that
  // swap the selection redraws.
  const set = useCallback((next: MapVariant) => {
    setV(next);
    setBuilds((b) => new Set(b).add(`${next.input}-${next.house}`));
  }, []);
  const tap = useCallback((id: string) => {
    setSel(id);
    setSeen((s) => (s.has(id) ? s : new Set(s).add(id)));
  }, []);
  const goals = [
    { label: 'Inspect four stations', hit: seen.size >= 4 },
    { label: 'Inspect the console', hit: seen.has('con') },
    { label: 'Inspect a loudspeaker', hit: seen.has('top') || seen.has('sub') || seen.has('wedge') },
    { label: 'See both stage inputs and both house builds', hit: builds.size >= 3 },
  ];
  const latched = useVisitGoals(ctx, goals);
  const node = sel ? map.nodes.find((n) => n.id === sel) : undefined;
  const spec = node && node.kind !== 'listener' ? gearSpec(node.kind) : null;
  const a11y = `The system map, three columns read top to bottom. Stage: a vocal microphone, a bass through a DI and playback into the ${v.input === 'snake' ? 'analog snake' : 'digital stagebox'}, which crosses to the console at the head of the racks column. ${v.house === 'passive' ? 'The main mix goes to the processor, the amplifiers, then passive tops and subs.' : 'The main mix goes straight to powered tops, and the sub takes its own console output.'} A pre-fader aux feeds the monitor amplifier and a wedge; a stereo aux feeds the in-ear transmitter. The tops reach the listener through the air. Tap any station.`;
  const params = useMemo<DockParam[]>(() => [
    flipFader({
      id: 'station',
      label: 'STATION',
      title: 'INSPECT A STATION',
      items: map.nodes,
      selectedId: sel ?? '',
      onSelect: tap,
      name: (n) => n.label,
      short: (n) => n.label.split(' ')[0],
      blurb: (n) => (n.kind === 'listener' ? 'The only station that cannot be replaced, moved or re-patched.' : gearSpec(n.kind).blurb),
      empty: 'slide to inspect a station',
    }),
    {
      kind: 'options',
      id: 'input',
      label: 'STAGE IN',
      valueLabel: v.input === 'snake' ? 'Snake' : 'Stagebox',
      options: [
        { id: 'snake', label: 'Analog snake', blurb: 'One multicore cable carries every microphone to the console at mic level, and the returns come back on the same cable. The preamps are at front of house.' },
        { id: 'stagebox', label: 'Digital stagebox', blurb: 'The preamps move to the stage; one network cable carries every channel to the console and the returns back — both ways on one link.' },
      ],
      selectedId: v.input,
      onSelect: (id) => set({ ...v, input: id as MapVariant['input'] }),
      sticky: true,
    },
    {
      kind: 'options',
      id: 'house',
      label: 'HOUSE',
      valueLabel: v.house === 'passive' ? 'Passive' : 'Powered',
      options: [
        { id: 'passive', label: 'Passive + amps', blurb: 'The main mix goes to the processor, then the amplifiers, then passive tops and subs. Each amplifier channel has its own speaker cable.' },
        { id: 'powered', label: 'Powered boxes', blurb: 'The amplifier lives inside the cabinet: the main mix goes straight to the tops at line level, and the sub takes its own console output.' },
      ],
      selectedId: v.house,
      onSelect: (id) => set({ ...v, house: id as MapVariant['house'] }),
      sticky: true,
    },
  ], [map.nodes, sel, v, tap, set]);
  const inspect = spec ? (
    <Card tone="math">
      <View style={styles.inspectHead}>
        <GearGlyph kind={spec.kind} size={52} label={spec.name} />
        <View style={{ flex: 1, gap: 2 }}>
          <Eyebrow>{spec.name.toUpperCase()}</Eyebrow>
          <Text style={styles.levels}>
            {spec.accepts.length ? `IN: ${spec.accepts.map((l) => LEVEL_LABEL[l]).join(' / ')}` : 'IN: nothing — a source'}
            {'   '}
            {spec.emits.length ? `OUT: ${spec.emits.map((l) => LEVEL_LABEL[l]).join(' / ')}` : 'OUT: sound'}
          </Text>
        </View>
      </View>
      <Body>{spec.blurb}</Body>
      <Text style={styles.fromTo}>◂ FROM · {spec.from}</Text>
      <Text style={styles.fromTo}>▸ TO · {spec.to}</Text>
    </Card>
  ) : node?.kind === 'listener' ? (
    <Card tone="math">
      <Eyebrow>THE LISTENER</Eyebrow>
      <Body>The only station that cannot be replaced, moved or re-patched — and the one every other decision is measured against. Coverage, level, timing and intelligibility are all judged at the ear, not at the console.</Body>
    </Card>
  ) : null;
  return (
    <SoundSystemsRackLayout
      rack={{
        size: 'L',
        modelNote: 'A drawing of the system; its lights follow a made-up program, not sound.',
        initialParam: 'station',
        hideDragTag: true,
        bezel: [
          { k: 'STAGE IN', caption: 'stage input', v: v.input === 'snake' ? 'SNAKE' : 'STAGEBOX', flex: 1.2 },
          { k: 'HOUSE', v: v.house === 'passive' ? 'PASSIVE' : 'POWERED', flex: 1.2 },
          { k: 'STATION', v: node ? node.label.toUpperCase() : '—', tint: colors.cyanBright, flex: 1.5 },
          { k: 'SEEN', v: `${seen.size}`, flex: 0.7 },
        ],
        stage: (w, h) => (
          <StageFit w={w} h={h} aspect={MAP_W / MAP_H}>
            <SystemMap nodes={map.nodes} edges={map.edges} selectedId={sel} onTap={tap} a11y={a11y} />
          </StageFit>
        ),
        params,
      }}
      caption="Slide STATION along the signal path, or tap any station on the map. Switch the stage input and the house build and watch the map redraw — the order never changes."
      wellTop={inspect}
    >
      <ChapterTag n={1}>UNDERSTANDING THE COMPLETE PA SYSTEM</ChapterTag>
      <Body>This is a live sound reinforcement system the way a system technician draws it: three columns — STAGE, CONSOLE · RACKS, LOUDSPEAKERS — each read top to bottom, its inputs at the top and its outputs at the bottom. The cables running across are the hand-offs: the stage input carrying every source to the console, the house path and the monitor path leaving the console separately, each loudspeaker on its own cable.</Body>
      <Prompt>Tap any station. Where does its signal come from — and where does it go next?</Prompt>
      <GoalChips goals={goals} latched={latched} />
      <Card>
        <Eyebrow>ONE MAP, MANY SYSTEMS</Eyebrow>
        <Body>Switch the stage input and the house build and the map redraws — but the ORDER never changes: source, stage input, console, processing, amplification, loudspeaker, listener. A powered loudspeaker is the amplifier and the cabinet in one box. A digital stagebox turns the snake into a network cable, carries the returns to the stage on the same link, and moves the preamps to the stage. Later, on the fault bench, you will check every case in this order.</Body>
      </Card>
      <Card>
        <Eyebrow>THE SECTIONS OF EVERY SYSTEM</Eyebrow>
        <Body>The sound sources come first: microphones, DIs, playback and wireless. They plug into the stage inputs, which can be an analog snake or a digital stagebox. Next is the mixing console, with its main, auxiliary, group, matrix and zone outputs. After it come signal processing, the loudspeaker management processor and the power amplifiers. Last are the passive and powered loudspeakers, subwoofers, stage monitors and in-ears. All of it needs electrical power and grounding designed for the system.</Body>
      </Card>
    </SoundSystemsRackLayout>
  );
}

/* ── 2 · Trace the signal ───────────────────────────────────────────────── */

function PageTrace({ ctx }: { ctx: PageCtx }) {
  const [picked, setPicked] = useState<Station[]>([]);
  // Shuffle the bin once per mount so the order is not given away by layout.
  const bin = useMemo(() => [...STATION_ORDER].sort(() => Math.random() - 0.5), []);
  const wrongAt = picked.findIndex((id, i) => id !== STATION_ORDER[i]);
  const complete = picked.length === STATION_ORDER.length && wrongAt < 0;
  const goals = [{ label: 'Trace source → listener in order', hit: complete }];
  const latched = useVisitGoals(ctx, goals);
  const base = useMemo(() => benchMap({}, {}), []);
  // Memoised on the thread, so the map's memo sees the same arrays until a
  // station is lit (2026-10-14 render pass).
  const nodes = useMemo<MapNode[]>(
    () =>
      base.nodes.map((n) => {
        const i = picked.indexOf(n.id as Station);
        const state = i < 0 ? 'unknown' : wrongAt >= 0 && i >= wrongAt ? 'flag' : 'ok';
        return { ...n, state, dark: i < 0 };
      }),
    [base, picked, wrongAt],
  );
  const reachedOk = wrongAt >= 0 ? wrongAt : picked.length;
  const edges = useMemo<MapEdge[]>(() => base.edges.map((e) => ({ ...e, dead: STATION_ORDER.indexOf(e.to as Station) >= reachedOk })), [base, reachedOk]);
  const last = picked[picked.length - 1] ?? null;
  const wrongText = wrongAt >= 0 ? `${STATION_LABEL[picked[wrongAt]]} cannot come ${wrongAt === 0 ? 'first' : `right after ${STATION_LABEL[picked[wrongAt - 1]]}`} — the signal has not reached it yet. Reset and try again.` : null;
  const params: DockParam[] = [
    {
      kind: 'options',
      id: 'next',
      // SS-11 (owner 2026-11-15: "build waves 1 thru 3"): the dock key was
      // NEXT, the same word as the page's own NEXT, so a beginner left the
      // page by mistake. It is STATION, as on page 1.
      label: 'STATION',
      valueLabel: last ? STATION_LABEL[last].split(' ')[0] : 'Pick',
      options: bin.map((id) => ({
        id,
        label: `${picked.includes(id) ? '✓ ' : ''}${STATION_LABEL[id]}`,
        blurb: id === last ? (wrongText ?? (complete ? 'Source to listener, in order.' : 'Lit. Now tap the next station the signal reaches.')) : picked.includes(id) ? 'Already lit.' : 'Tap to light it next.',
      })),
      selectedId: last,
      onSelect: (id) => {
        if (wrongAt >= 0 || picked.includes(id as Station) || complete) return;
        setPicked((p) => [...p, id as Station]);
      },
      sticky: true,
    },
    ...(picked.length ? [{ kind: 'action', id: 'reset', label: 'RESET', onPress: () => setPicked([]), tint: colors.red } as DockParam] : []),
  ];
  return (
    <SoundSystemsRackLayout
      rack={{
        size: 'L',
        modelNote: 'A drawing of the system; its lights follow a made-up program, not sound.',
        initialParam: 'next',
        bezel: [
          { k: 'LIT', v: leftWord(picked.length, STATION_ORDER.length, 'ALL LIT') },
          { k: 'LAST', v: last ? STATION_LABEL[last].toUpperCase() : '—', flex: 1.6 },
          { k: 'THREAD', caption: 'order so far', v: wrongAt >= 0 ? 'WRONG' : complete ? 'COMPLETE' : 'OK', tint: wrongAt >= 0 ? colors.red : complete ? colors.green : colors.amber },
        ],
        stage: (w, h) => (
          <StageFit w={w} h={h} aspect={MAP_W / MAP_H}>
            <SystemMap nodes={nodes} edges={edges} running={complete} a11y={`Your thread so far: ${picked.length ? picked.map((p) => STATION_LABEL[p]).join(', ') : 'nothing yet'}.`} />
          </StageFit>
        ),
        params,
      }}
      caption="Open STATION and tap the stations in the order the signal travels — the map lights as you go, and the list stays open for the next one."
      wellTop={
        wrongAt >= 0 ? (
          <VerdictLine ok={false}>{wrongText}</VerdictLine>
        ) : complete ? (
          <VerdictLine ok>Source to listener, in order, and the LEDs now light along the path the way a signal flows. You will check the stations in this same order on every fault.</VerdictLine>
        ) : null
      }
    >
      <ChapterTag n={1}>BASIC SIGNAL-FLOW TRACING</ChapterTag>
      <Body>The nine stations of the house path, the same ones you’ll check on the fault bench later. Light them in the order the signal travels.</Body>
      <Prompt>Tap the next station the signal reaches.</Prompt>
      <GoalChips goals={goals} latched={latched} />
      <KeyFact>Signal flows forward: source, cable, stage input, console in, console out, processor, amplifier, loudspeaker, listener. To find a fault, check the stations in that order, starting at the first one you are not sure about. Never guess at the far end.</KeyFact>
    </SoundSystemsRackLayout>
  );
}

/* ── 3 · Ten kinds of system ────────────────────────────────────────────── */

const FLOWN_TYPES = new Set(['line-array']);

function PageSystemTypes({ ctx }: { ctx: PageCtx }) {
  const [id, setId] = useState(SYSTEM_TYPES[0].id);
  const [seen, setSeen] = useState<Set<string>>(new Set([SYSTEM_TYPES[0].id]));
  const t = SYSTEM_TYPES.find((x) => x.id === id)!;
  const goals = [{ label: 'View five system types', hit: seen.size >= 5 }, { label: 'View the line array and the distributed system', hit: seen.has('line-array') && seen.has('distributed') }];
  const latched = useVisitGoals(ctx, goals);
  const pick = (s: string) => {
    setId(s);
    setSeen((v) => new Set(v).add(s));
  };
  const params: DockParam[] = [
    flipFader({
      id: 'type',
      label: 'TYPE',
      title: 'TEN KINDS OF SYSTEM',
      items: SYSTEM_TYPES,
      selectedId: id,
      onSelect: pick,
      name: (s) => s.name,
      short: (s) => s.name.split(' ')[0],
      blurb: (s) => `${s.group === 'venue' ? 'CHOSEN BY THE VENUE' : 'A WAY TO BUILD ANY OF THEM'} · WHEN · ${s.when}`,
      sticky: true,
    }),
  ];
  return (
    <SoundSystemsRackLayout
      rack={{
        size: 'L',
        modelNote: 'A teaching picture of coverage, not a measurement of a real room.',
        initialParam: 'type',
        hideDragTag: true,
        // The system's NAME and SCALE were bezel cells, cropped to
        // "SMALL POWERED-LOU…" / "UP TO RO…" (owner 2026-09-29, full screen).
        // They now print in full above the plan (TitledStage): always in full
        // screen, on the glass only where the plan keeps its size.
        bezel: [
          { k: 'TYPE', v: `${SYSTEM_TYPES.indexOf(t) + 1} OF 10` },
          { k: 'BOXES', v: `${t.layout.length}`, flex: 0.7 },
          { k: 'SEEN', v: leftWord(seen.size, 10, 'ALL SEEN'), flex: 0.8 },
        ],
        stage: (w, h) => (
          <TitledStage w={w} h={h} aspect={PLOT_W / PLOT_H} title={t.name} subtitle={t.scale}>
            <VenueView
              placed={layoutToPlaced(t.layout, t.powered !== false)}
              beams={layoutToBeams(t.layout, { flown: FLOWN_TYPES.has(t.id) })}
              field
              a11y={`Plan view. ${t.name}: ${t.layout.map((p) => `${p.kind} at ${slotDef(p.slot).label}`).join(', ')}`}
            />
          </TitledStage>
        ),
        params,
      }}
      caption="Slide TYPE through the ten systems and read each plan — where the boxes stand and what the floor gets. Eight are chosen by the venue; two are ways any of them can be built out."
    >
      <ChapterTag n={2}>PA SYSTEM TYPES</ChapterTag>
      <Body>{`${t.name} — plan view, stage at the top.`}</Body>
      <FieldKey />
      <GoalChips goals={goals} latched={latched} />
      <Card tone="math">
        <Eyebrow>{t.name.toUpperCase()} · {t.scale.toUpperCase()}</Eyebrow>
        <Text style={styles.chain}>{t.chain.join('  →  ')}</Text>
        <Body>WHEN · {t.when}</Body>
        <Body>NOT WHEN · {t.notWhen}</Body>
      </Card>
      <KeyFact>What matters most is WHEN each system is the right choice. The same band in a café, a club and a field needs three different systems — and the chain above is the common shape, not the only wiring: a powered box folds the amplifier in, a processor can live inside the amplifier, and a small show mixes monitors from the house console.</KeyFact>
    </SoundSystemsRackLayout>
  );
}

/* ── 4 · Match the venue ────────────────────────────────────────────────── */

function PageVenueMatch({ ctx }: { ctx: PageCtx }) {
  const [solved, setSolved] = useState<Record<string, boolean>>({});
  const count = VENUE_CASES.filter((v) => solved[v.id]).length;
  const goals = [{ label: `Match all ${VENUE_CASES.length} venues`, hit: count >= VENUE_CASES.length }];
  const latched = useVisitGoals(ctx, goals);
  return (
    <View style={{ gap: 12 }}>
      <ChapterTag n={2}>WHEN EACH DESIGN IS APPROPRIATE</ChapterTag>
      <Lead>Eight venues. Choose the system each one calls for — and read why that system fits.</Lead>
      <GoalChips goals={goals} latched={latched} />
      {VENUE_CASES.map((v, i) => {
        const names = SYSTEM_TYPES.map((t) => t.name);
        const correctIdx = SYSTEM_TYPES.findIndex((t) => t.id === v.correct);
        // Four options: the right one plus three neighbours, so the list stays readable.
        const pool = [correctIdx, (correctIdx + 3) % 10, (correctIdx + 5) % 10, (correctIdx + 7) % 10];
        const options = pool.map((k) => names[k]);
        return (
          <UnderstandingCheck
            key={v.id}
            eyebrow={`VENUE ${i + 1}`}
            question={v.venue}
            options={options}
            correct={0}
            explain={v.why}
            // each wrong pick says what THAT system is built for, so the
            // learner compares it with the venue (lab fix 2026-11-14, phase 2, F2)
            wrong={pool.map((k, j) => (j === 0 ? undefined : builtFor(SYSTEM_TYPES[k].when)))}
            onCorrect={() => setSolved((s) => ({ ...s, [v.id]: true }))}
          />
        );
      })}
      <Body>{count} matched.</Body>
    </View>
  );
}

/* ── 5 · Output configurations ──────────────────────────────────────────── */

function feedBars(c: OutputConfig): [FeedId, number][] {
  const feeds = new Map<FeedId, number>();
  for (const p of c.layout) feeds.set(p.feed, (feeds.get(p.feed) ?? 0) + 1);
  for (const f of c.extraFeeds ?? []) feeds.set(f, 0);
  return [...feeds.entries()];
}

function PageConfigs({ ctx }: { ctx: PageCtx }) {
  const [id, setId] = useState(OUTPUT_CONFIGS[0].id);
  const [seen, setSeen] = useState<Set<string>>(new Set([OUTPUT_CONFIGS[0].id]));
  const c = OUTPUT_CONFIGS.find((x) => x.id === id)!;
  const goals = [
    { label: 'View six configurations', hit: seen.size >= 6 },
    { label: 'Compare stereo and LCR', hit: seen.has('stereo') && seen.has('lcr') },
    { label: 'Compare mono subs and stereo subs', hit: seen.has('stereo-mono-subs') && seen.has('stereo-subs') },
  ];
  const latched = useVisitGoals(ctx, goals);
  const bars = feedBars(c);
  const subs = bars.filter(([f]) => FEEDS[f].band === 'low');
  const params: DockParam[] = [
    flipFader({
      id: 'config',
      label: 'CONFIG',
      title: 'THIRTEEN OUTPUT CONFIGURATIONS',
      items: OUTPUT_CONFIGS,
      selectedId: id,
      onSelect: (o) => {
        setId(o);
        setSeen((v) => new Set(v).add(o));
      },
      name: (o) => o.name,
      // First word without its punctuation: "Lobby, recording…" read "Lobby,".
      short: (o) => o.name.split(/[ ,]/)[0],
      blurb: (o) => o.what,
      sticky: true,
    }),
  ];
  return (
    <SoundSystemsRackLayout
      rack={{
        size: 'L',
        modelNote: 'A teaching picture of coverage, not a measurement of a real room.',
        initialParam: 'config',
        hideDragTag: true,
        // The configuration's NAME cropped in its bezel cell ("TOPS AND SUBS
        // ON…"); it prints in full above the plan now (owner 2026-09-29,
        // TitledStage), the bezel keeps the short counts.
        bezel: [
          { k: 'CONFIG', v: `${OUTPUT_CONFIGS.indexOf(c) + 1} OF ${OUTPUT_CONFIGS.length}` },
          { k: 'POSITIONS', v: `${c.layout.length}`, flex: 0.9 },
          { k: 'FEEDS', v: `${bars.length}`, flex: 0.7 },
          { k: 'SUBS', v: subs.length === 0 ? 'NONE' : subs.length === 1 ? 'MONO' : 'STEREO', tint: '#6fa8ff' },
        ],
        stage: (w, h) => (
          <TitledStage w={w} h={h} aspect={PLOT_W / PLOT_H} title={c.name}>
            <VenueView
              placed={layoutToPlaced(c.layout, c.powered !== false)}
              beams={layoutToBeams(c.layout, { flown: c.id === 'front-fills' })}
              field
              seam={c.id === 'stereo' || c.id === 'dual-mono' || c.id === 'lcr'}
              a11y={`Plan of ${c.name}: ${c.layout.map((p) => `${FEEDS[p.feed].name} feed at ${slotDef(p.slot).label}`).join(', ')}`}
            />
          </TitledStage>
        ),
        params,
      }}
      caption="Slide CONFIG through the thirteen ways the console’s outputs can reach a room: the plan shows where each loudspeaker stands, the tag beside it says what it carries, and the floor shows where that lands."
    >
      <ChapterTag n={3}>OUTPUT CONFIGURATIONS</ChapterTag>
      <Body>Each fan shape is one loudspeaker’s nominal (−6 dB) coverage; the floor shows a simplified sum of them. Hatched floor is where two arrivals overlap: they add at some frequencies and cancel at others (comb filtering), so the sound there is uneven.</Body>
      <FieldKey />
      <ReadoutRow>
        {bars.map(([feed, n]) => (
          <Readout key={feed} k={FEEDS[feed].name.toUpperCase()} v={n ? `${n} box${n > 1 ? 'es' : ''}` : 'output'} tint={FEEDS[feed].band === 'low' ? '#2f74ff' : colors.amber} />
        ))}
      </ReadoutRow>
      <GoalChips goals={goals} latched={latched} />
      <Card tone="math">
        <Eyebrow>{c.name.toUpperCase()}</Eyebrow>
        <Body>{c.what}</Body>
        <Body>WHEN · {c.when}</Body>
        <Body>WHAT CHANGES · {c.changes}</Body>
        <Text style={styles.busLine}>BUSES · {bars.map(([f]) => `${FEEDS[f].name}: ${FEEDS[f].bus}`).join(' · ')}</Text>
      </Card>
      <KeyFact>The output configuration is the decision that shapes everything downstream: how many loudspeaker positions, what each one carries, and which console buses feed them. The bus list is the common practice, not the only one — a sub can be fed from a crossover, an aux or a matrix, and the subwoofer chapter shows all three.</KeyFact>
    </SoundSystemsRackLayout>
  );
}

/* ── 6 · Choose the configuration ───────────────────────────────────────── */

const CONFIG_CASES: readonly { id: string; situation: string; correct: string; distractors: string[]; why: string }[] = [
  { id: 'c-speech', situation: 'A lecture in a long, narrow hall. One presenter, no music.', correct: 'mono', distractors: ['stereo', 'stereo-subs', 'lcr'], why: 'One position, one signal: every seat hears the same thing, and there is no pair to comb-filter down the middle of a narrow room.' },
  { id: 'c-musical', situation: 'A musical in a wide theater — the voice must seem to come from the actor for the seats at the far sides.', correct: 'lcr', distractors: ['stereo', 'dual-mono', 'zones'], why: 'A center cluster carries the voice for every seat; left and right carry the width. Stereo alone gives the side seats a one-sided vocal.' },
  { id: 'c-dj', situation: 'A DJ in a bar. The owner wants to turn the bass down at 11 pm without touching the tops.', correct: 'mono-sub-out', distractors: ['no-subs', 'stereo-subs', 'dual-mono'], why: 'A separate subwoofer output makes the sub level a console decision — a fader move at 11 pm, not a trip to the cabinet.' },
  { id: 'c-field', situation: 'An outdoor stage. The back rows are 80 m away and hear a quiet, muddy mush.', correct: 'delays', distractors: ['front-fills', 'stereo', 'mono'], why: 'Delay loudspeakers restore level at the back without raising the front, and their sound arrives with the mains when their delay time matches the distance. Many engineers add a few milliseconds more so the sound still seems to come from the stage.' },
  { id: 'c-flown', situation: 'Flown mains fire over the heads of the first five rows.', correct: 'front-fills', distractors: ['delays', 'zones', 'lcr'], why: 'Front fills on the stage lip cover what the flown mains cannot reach, at a modest level, matrix-fed so they can be delayed and equalized.' },
  { id: 'c-stream', situation: 'A conference needs the mix in the lobby, on the recorder and on the stream — each balanced a little differently.', correct: 'feeds', distractors: ['zones', 'stereo', 'dual-mono'], why: 'Matrix feeds start from the finished mix and re-balance for each destination; nothing changes in the room.' },
];

function PageChooseConfig({ ctx }: { ctx: PageCtx }) {
  const [solved, setSolved] = useState<Record<string, boolean>>({});
  const count = CONFIG_CASES.filter((c) => solved[c.id]).length;
  const goals = [{ label: `Choose the configuration in all ${CONFIG_CASES.length} cases`, hit: count >= CONFIG_CASES.length }];
  const latched = useVisitGoals(ctx, goals);
  const name = (id: string) => OUTPUT_CONFIGS.find((o) => o.id === id)!.name;
  return (
    <View style={{ gap: 12 }}>
      <ChapterTag n={3}>CHOOSING THE CONFIGURATION</ChapterTag>
      <Lead>Here are six situations. Choose the output configuration for each one and read why.</Lead>
      <GoalChips goals={goals} latched={latched} />
      {CONFIG_CASES.map((c, i) => (
        <UnderstandingCheck
          key={c.id}
          eyebrow={`CASE ${i + 1}`}
          question={c.situation}
          options={[name(c.correct), ...c.distractors.map(name)]}
          correct={0}
          explain={c.why}
          wrong={[undefined, ...c.distractors.map((d) => builtFor(OUTPUT_CONFIGS.find((o) => o.id === d)?.when))]}
          onCorrect={() => setSolved((s) => ({ ...s, [c.id]: true }))}
        />
      ))}
      <Body>{count} chosen.</Body>
    </View>
  );
}

/** A wrong pick's own line: what THAT choice is built for, to compare with
 *  the brief (lab fix round 2026-11-14, phase 2, F2 — every wrong option used
 *  to get the same "try again"). */
export function builtFor(when: string | undefined): string | undefined {
  return when ? `This is not the best fit here. When to use it: ${when}` : undefined;
}

/* ── 7 · The routing map ────────────────────────────────────────────────── */

function PageRoutingMap({ ctx }: { ctx: PageCtx }) {
  const [open, setOpen] = useState<Set<string>>(new Set());
  const goals = [{ label: 'Open all six routing tools', hit: open.size >= ROUTING_TOOLS.length }];
  const latched = useVisitGoals(ctx, goals);
  const chip = (on: boolean, yes: string, no: string) => (on ? `● ${yes}` : `○ ${no}`);
  return (
    <View style={{ gap: 12 }}>
      <ChapterTag n={4}>MIXER ROUTING AND BUSSING</ChapterTag>
      <Lead>
        Most full-size consoles have these six tools, and four of them are easy to confuse. To tell them apart, ask two questions about each one: does audio pass THROUGH it, and does it SUM channels or COPY them?
      </Lead>
      <GoalChips goals={goals} latched={latched} />
      {ROUTING_TOOLS.map((t) => {
        const o = open.has(t.id);
        return (
          <View key={t.id} style={{ gap: 4 }}>
            <Btn label={o ? `✓ ${t.name}` : t.name} tone={o ? 'primary' : 'plain'} selected={o} onPress={() => setOpen((s) => new Set(s).add(t.id))} a11y={o ? `${t.name}, open` : `Open ${t.name}`} />
            {o ? (
              <Card tone="math">
                <Row>
                  <Text style={styles.truth}>{chip(t.carriesAudio, 'carries audio', 'no audio through it')}</Text>
                  <Text style={styles.truth}>{chip(t.sumsChannels, 'sums channels', 'does not sum')}</Text>
                  <Text style={styles.truth}>{chip(t.isCopy, 'a copy', 'not a copy')}</Text>
                  <Text style={styles.truth}>{chip(t.remoteControl, 'remote control', 'no remote control')}</Text>
                  {t.mixesBuses ? <Text style={styles.truth}>● mixes whole buses</Text> : null}
                </Row>
                <Body>USE IT FOR · {t.use}</Body>
                <Body>NOT FOR · {t.notFor}</Body>
              </Card>
            ) : null}
          </View>
        );
      })}
      <Card>
        <Eyebrow>ALSO ON THE CONSOLE</Eyebrow>
        <Body>Input channels · pre-fader and post-fader sends · direct outputs · control-room and monitor outputs · solo, PFL and AFL · inserts · digital patching and output patching. ROUTE mode puts every one of them under your fingers on a live console model. A compact analog mixer may have only two auxes and no matrix; the ideas are the same, but there are fewer outputs to work with.</Body>
      </Card>
      <DeeperRow>
        <LabLink route="SoundSystemsRoute" label="ROUTE mode — practice on the console" />
        <LabLink route="BeginningMixingLab" label="Beginning Mixing" />
      </DeeperRow>
    </View>
  );
}

export const SS_LEARN_PAGES_A: SsPageDef[] = [
  { title: 'The complete system', short: 'SYSTEM', Component: PageSystem, manualDone: true, rack: true },
  { title: 'Trace the signal', short: 'TRACE', Component: PageTrace, manualDone: true, rack: true },
  { title: 'Ten kinds of system', short: 'TYPES', Component: PageSystemTypes, manualDone: true, rack: true },
  { title: 'Match the venue', short: 'MATCH', Component: PageVenueMatch, manualDone: true },
  { title: 'Output configurations', short: 'OUTPUTS', Component: PageConfigs, manualDone: true, rack: true },
  { title: 'Choose the configuration', short: 'CHOOSE', Component: PageChooseConfig, manualDone: true },
  { title: 'The routing map', short: 'ROUTING', Component: PageRoutingMap, manualDone: true },
];

const styles = StyleSheet.create({
  inspectHead: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  levels: { color: colors.textMuted, fontFamily: fonts.mono, fontSize: 10.5, lineHeight: 14 },
  fromTo: { color: colors.textSecondary, fontFamily: fonts.barlowMedium, fontSize: 13, lineHeight: 18 },
  chain: { color: colors.cyanBright, fontFamily: fonts.oswaldMedium, fontSize: 11.5, letterSpacing: 0.6, lineHeight: 17 },
  busLine: { color: colors.textMuted, fontFamily: fonts.barlowRegular, fontSize: 12, lineHeight: 16 },
  truth: { color: colors.textSecondary, fontFamily: fonts.oswaldMedium, fontSize: 10.5, letterSpacing: 0.6, borderRadius: 6, borderWidth: 1, borderColor: colors.hairline, paddingHorizontal: 7, paddingVertical: 4 },
});
