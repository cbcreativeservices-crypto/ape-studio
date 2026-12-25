/**
 * Sound Systems Lab — LEARN pages 8–15 (chapters 5–9).
 *
 * Chapter 5 · subwoofers (feed methods; placement and arrays)
 * Chapter 6 · stage monitors (wedges, fills, in-ears; the monitor world)
 * Chapter 7 · wiring and connections (levels; may these connect?)
 * Chapter 8 · amplifiers and loudspeakers (loads; power and headroom)
 * Chapter 9 · system setup and deployment (the sixteen steps)
 *
 * Every number on these pages comes from the Audio Calculator Laboratory
 * through features/soundsystems/loads.ts — never a second derivation.
 * Every page with a live display is a RACK page: instrument on the glass,
 * readouts on the bezel, controls in the dock (owner 2026-09-25).
 */
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '../../../theme/tokens';
import type { PageCtx } from '../kit/PagedLab';
import { Body, Btn, Card, Eyebrow, Lead, Prompt, Row } from '../tuning/components/primitives';
import { UnderstandingCheck } from '../tuning/components/check';
import { gearSpec, GEAR, LEVEL_LABEL } from '../../../features/soundsystems/gear';
import { canConnect, EMPTY_SYSTEM, place, slotDef } from '../../../features/soundsystems/system';
import { ampMatch, ampMatchCopy, CALC_LINKS, fmtOhms, loadVerdict, loadVerdictCopy, parallelLoad, predictedSpl, wattsIntoLoad, type AmpRating } from '../../../features/soundsystems/loads';
import { SETUP_SEQUENCE } from '../../../features/soundsystems/operate';
import { rightJudgements } from '../../../features/soundsystems/check';
import type { GearKind, Placed, SignalLevel, SlotId } from '../../../features/soundsystems/types';
import type { DockParam } from '../rack/rackTypes';
import { CalcLink, ChapterTag, DeeperRow, FormulaFold, GoalChips, KeyFact, LabLink, Readout, ReadoutRow, useVisitGoals, VerdictLine } from './bits';
import { GearGlyph, GearInSvg, INK } from './art/gearArt';
import { CableLegend, FieldKey, PLOT_H, PLOT_W, VenueView, type PlotBeam } from './art/VenueView';
import { SplitDiagram, SubFeedRouter, type SubFeedMode } from './art/diagrams';
import { BEAM_COLOR, placedToBeams, THROW } from './plot';
import { flipFader, lanePos, laneVal, SoundSystemsRackLayout, type SsPageDef } from './rackLayout';
import { StageFit } from '../rack/StageFit';
import { TitledStage } from '../rack/TitledStage';
import { leftWord } from './fixHelpers';

/* ── 8 · Subwoofer feeds ────────────────────────────────────────────────── */

const SUB_FEEDS: Record<SubFeedMode, { name: string; path: string; reaches: string; control: string; when: string; reachesShort: string; controlShort: string }> = {
  crossover: {
    name: 'Crossover-fed',
    path: 'Main mix → processor crossover → LOW output → subwoofer (HIGH output → tops)',
    reaches: 'Everything below the crossover frequency, from every channel — vocals, guitars, plosives included.',
    control: 'None at the console. The crossover decides; the sub level is a processor output trim.',
    when: 'Simple systems, DJ and playback, anywhere the operator should not need to think about the subs. Also what a powered sub with a built-in crossover does on its own.',
    reachesShort: 'ALL · LOWS',
    controlShort: 'PROC TRIM',
  },
  aux: {
    name: 'Aux-fed',
    path: 'Selected channels → post-fader aux send → aux output → processor LOW input → subwoofer',
    reaches: 'Only the channels you send — on this lab’s console: kick, bass and keys (a floor tom often joins them on a full kit). Nothing else — however low it goes.',
    control: 'Per channel AND overall: each send level, and the aux master as a sub fader.',
    when: 'Band mixing where a clean, controlled low end matters and the operator is at the console all night.',
    reachesShort: 'SENT ONLY',
    controlShort: 'PER SEND',
  },
  matrix: {
    name: 'Matrix-fed',
    path: 'Main mix (and/or an aux) → matrix with its own level, EQ and delay → processor LOW input → subwoofer',
    reaches: 'Whatever buses the matrix takes: the whole mix, or an aux carrying just the low-frequency sources.',
    control: 'A matrix fader and processing, independent of the mains — and the choice of source bus.',
    when: 'Larger consoles and multi-zone systems, where the subs are one output among many that all derive from the finished mix.',
    reachesShort: 'ITS BUSES',
    controlShort: 'MATRIX',
  },
};

function PageSubFeeds({ ctx }: { ctx: PageCtx }) {
  const [feed, setFeed] = useState<SubFeedMode>('crossover');
  const [seen, setSeen] = useState<Set<SubFeedMode>>(new Set(['crossover']));
  const [vocalSend, setVocalSend] = useState(false);
  const goals = [{ label: 'Compare all three feed methods', hit: seen.size >= 3 }, { label: 'Send the vocal to an aux-fed sub and see why not', hit: vocalSend }];
  const latched = useVisitGoals(ctx, goals);
  const f = SUB_FEEDS[feed];
  const params: DockParam[] = [
    {
      kind: 'options',
      id: 'feed',
      label: 'FEED',
      valueLabel: f.name.split('-')[0],
      options: (Object.keys(SUB_FEEDS) as SubFeedMode[]).map((k) => ({ id: k, label: SUB_FEEDS[k].name, blurb: `WHEN · ${SUB_FEEDS[k].when}` })),
      selectedId: feed,
      onSelect: (id) => {
        setFeed(id as SubFeedMode);
        setSeen((s) => new Set(s).add(id as SubFeedMode));
      },
      sticky: true,
    },
    ...(feed === 'aux' ? [{ kind: 'toggle', id: 'vox', label: 'VOCAL → SUB', value: vocalSend, onToggle: () => setVocalSend((v) => !v), labelLines: 2 } as DockParam] : []),
  ];
  return (
    <SoundSystemsRackLayout
      rack={{
        size: 'M',
        modelNote: 'A drawing: blue shows what reaches the subwoofer.',
        initialParam: 'feed',
        // The feed's NAME cropped in its bezel cell ("CROSSOVER-…"): it prints
        // in full above the router now (owner 2026-09-29, TitledStage). The
        // bezel keeps the short readouts.
        bezel: [
          { k: 'REACHES', v: f.reachesShort, flex: 1.4 },
          { k: 'CONTROL', v: f.controlShort, flex: 1.4 },
          { k: 'VOCAL', v: feed === 'aux' && vocalSend ? 'IN SUBS' : 'CLEAR', tint: feed === 'aux' && vocalSend ? colors.orange : colors.green },
        ],
        stage: (w, h) => (
          <TitledStage w={w} h={h} aspect={354 / 176} title={f.name}>
            <SubFeedRouter mode={feed} vocalSend={vocalSend && feed === 'aux'} />
          </TitledStage>
        ),
        params,
      }}
      caption="Switch FEED and watch which channels reach the sub. On the aux feed, send the vocal by mistake."
      wellTop={
        feed === 'aux' && vocalSend ? <VerdictLine ok={false} warn>The vocal is in the subwoofers — one of the TROUBLESHOOT faults. The crossover is working as it should; the vocal’s aux send is the cause.</VerdictLine> : null
      }
    >
      <ChapterTag n={5}>SUBWOOFER DEPLOYMENT AND ROUTING</ChapterTag>
      <Body>Six channels on the left, the console buses in the middle, the processor and the two cabinets on the right. The blue lines are what reaches the subwoofer.</Body>
      <Prompt>Switch the feed and watch which channels reach the sub. On the aux feed, send the vocal by mistake.</Prompt>
      <GoalChips goals={goals} latched={latched} />
      <Card tone="math">
        <Eyebrow>{f.name.toUpperCase()} · THE PATH</Eyebrow>
        <Text style={styles.path}>{f.path}</Text>
        <Body>REACHES THE SUBS · {f.reaches}</Body>
        <Body>CONTROL · {f.control}</Body>
        <Body>WHEN · {f.when}</Body>
      </Card>
      <KeyFact>A subwoofer reproduces from about 30–40 Hz up to the crossover at 80–120 Hz and nothing else. Crossover-fed subs get everything below that from every channel. Aux-fed subs get only the channels you send; matrix-fed subs get the buses you choose (a matrix taking MAIN sends the whole mix). So a vocal sent to the sub aux by accident puts the low part of the singer’s voice in the subwoofers, even when the crossover is set correctly.</KeyFact>
      <Card>
        <Eyebrow>ALSO IN THE CHAIN</Eyebrow>
        <Body>High-pass and low-pass filters make the crossover; a powered subwoofer’s internal crossover does the same job without a processor. Many powered subwoofers also send the tops a high-passed feed from their own output, but some pass the full range, so check yours. Polarity and delay between the subs and the tops are set at the crossover point — the alignment page covers that.</Body>
      </Card>
    </SoundSystemsRackLayout>
  );
}

/* ── 9 · Subwoofer placement ────────────────────────────────────────────── */

type SubLayout = 'lr' | 'center' | 'cardioid' | 'endfire' | 'flown';

const subBeam = (slot: SlotId, extra: Partial<PlotBeam> = {}): PlotBeam => ({ x: slotDef(slot).x, y: slotDef(slot).y, aimDeg: 0, coverDeg: 360, pattern: 'omni', gain: 0.5, throw: THROW.sub, color: BEAM_COLOR.sub, live: true, ...extra });

const SUB_LAYOUTS: Record<SubLayout, { name: string; beams: PlotBeam[]; placed: { slot: SlotId; kind: GearKind }[]; what: string; cost: string; orient: string; pattern: string; rig: string }> = {
  lr: {
    name: 'Left / right',
    placed: [{ slot: 'subL', kind: 'passiveSub' }, { slot: 'subR', kind: 'passiveSub' }],
    beams: [subBeam('subL', { gain: 0.6 }), subBeam('subR', { gain: 0.6 })],
    orient: 'One sub under each main. Two sources of the same low-frequency signal, a room-width apart.',
    what: 'Subs under each main. The most common layout because it is the easiest to rig.',
    cost: 'Down the center line the two arrive together and add — the power alley; off to the sides they arrive at different times and cancel at some frequencies. In a real room, the walls, floor and ceiling and the room’s own resonances (its modes) change this too.',
    pattern: 'OMNI ×2',
    rig: 'GROUND',
  },
  center: {
    name: 'Center cluster',
    placed: [{ slot: 'subC', kind: 'passiveSub' }],
    beams: [subBeam('subC', { gain: 0.9 })],
    orient: 'All the subs together in one place, in front of the stage on the center line.',
    what: 'All the subs together in one place, in front of the stage.',
    cost: 'One source, so no cancellation between subs: the low end is even across the width of the room. The trade is stage rumble and a cluster in the sightline.',
    pattern: 'OMNI',
    rig: 'GROUND',
  },
  cardioid: {
    name: 'Cardioid stacks',
    placed: [{ slot: 'subL', kind: 'passiveSub' }, { slot: 'subR', kind: 'passiveSub' }],
    beams: [subBeam('subL', { pattern: 'cardioid', gain: 0.55 }), subBeam('subR', { pattern: 'cardioid', gain: 0.55 })],
    orient: 'Left and right stacks with one box in each turned to face the stage: the glow now stops behind the stack.',
    what: 'One box in each stack turned to face the stage, delayed and polarity-flipped so its output cancels behind the stack and adds in front.',
    cost: 'You get a quieter stage, with 15–20 dB less low-frequency spill into the microphones, but you give up about one cabinet’s worth of output in front. Needs a processor with per-output delay and polarity.',
    pattern: 'CARDIOID',
    rig: 'GROUND',
  },
  endfire: {
    name: 'End-fire array',
    placed: [{ slot: 'subC', kind: 'passiveSub' }, { slot: 'subC2', kind: 'passiveSub' }],
    beams: [subBeam('subC', { pattern: 'endfire', gain: 0.9, y: (slotDef('subC').y + slotDef('subC2').y) / 2 })],
    orient: 'Two subs in a line front-to-back on the center line, the FRONT box delayed by the time sound takes to travel from the rear box to it.',
    what: 'Subs in a line front-to-back; each box farther forward is delayed by the time sound takes to travel to it from the box behind, so the outputs arrive together going forward and out of step going backward.',
    cost: 'The most directional low end a ground stack can make; it needs depth in front of the stage and exact delays — the spacing sets the frequency where the rejection is deepest.',
    pattern: 'END-FIRE',
    rig: 'GROUND',
  },
  flown: {
    name: 'Flown subs',
    placed: [{ slot: 'subL', kind: 'passiveSub' }, { slot: 'subR', kind: 'passiveSub' }],
    beams: [subBeam('subL', { gain: 0.45, rig: 'flown' }), subBeam('subR', { gain: 0.45, rig: 'flown' })],
    orient: 'Subs hung beside the main arrays: quieter at the barrier, more even front-to-back.',
    what: 'Subs hung beside or behind the main arrays.',
    cost: 'The level is more even front-to-back, because the front rows are no longer right beside the cabinets. The price is losing the boundary gain, the extra level a sub gets from sitting on the floor. Ground-stacked subs are louder for the same box; flown subs are more even.',
    pattern: 'OMNI ×2',
    rig: 'FLOWN',
  },
};

const SUB_LAYOUT_IDS = Object.keys(SUB_LAYOUTS) as SubLayout[];

function PageSubPlacement({ ctx }: { ctx: PageCtx }) {
  const [id, setId] = useState<SubLayout>('lr');
  const [seen, setSeen] = useState<Set<SubLayout>>(new Set(['lr']));
  const goals = [{ label: 'View four sub arrangements', hit: seen.size >= 4 }, { label: 'Compare the cardioid and end-fire arrays', hit: seen.has('cardioid') && seen.has('endfire') }];
  const latched = useVisitGoals(ctx, goals);
  const l = SUB_LAYOUTS[id];
  const placed: Placed[] = [
    { id: 'l', kind: 'passiveSpeaker', slot: 'mainL' },
    { id: 'r', kind: 'passiveSpeaker', slot: 'mainR' },
    ...l.placed.map((p, i) => ({ id: `s${i}`, kind: p.kind, slot: p.slot })),
  ];
  const items = SUB_LAYOUT_IDS.map((k) => ({ id: k, ...SUB_LAYOUTS[k] }));
  const params: DockParam[] = [
    flipFader({
      id: 'layout',
      label: 'LAYOUT',
      title: 'SUBWOOFER ARRANGEMENTS',
      items,
      selectedId: id,
      onSelect: (k) => {
        setId(k as SubLayout);
        setSeen((s) => new Set(s).add(k as SubLayout));
      },
      name: (x) => x.name,
      short: (x) => x.name.split(' ')[0],
      blurb: (x) => x.orient,
      sticky: true,
    }),
  ];
  return (
    <SoundSystemsRackLayout
      rack={{
        size: 'L',
        modelNote: 'A teaching picture of coverage, not a measurement of a real room.',
        initialParam: 'layout',
        hideDragTag: true,
        // The layout's NAME cropped in its bezel cell ("CARDIOID STACK…"): it
        // prints in full above the plan now (owner 2026-09-29).
        bezel: [
          { k: 'SUBS', v: `${l.placed.length}`, flex: 0.6 },
          { k: 'PATTERN', caption: 'bass spread', v: l.pattern, tint: '#6fa8ff', flex: 1.2 },
          { k: 'RIG', caption: 'flown/ground', v: l.rig, flex: 0.9 },
        ],
        stage: (w, h) => (
          <TitledStage w={w} h={h} aspect={PLOT_W / PLOT_H} title={l.name}>
            <VenueView placed={placed} beams={l.beams} field a11y={`Plan of the ${l.name} subwoofer arrangement. ${l.orient}`} />
          </TitledStage>
        ),
        params,
      }}
      caption="Slide LAYOUT through the five arrangements and watch where the low end lands — and, for the two arrays, where it stops."
    >
      <ChapterTag n={5}>SUBWOOFER PLACEMENT AND ARRAYS</ChapterTag>
      <Body>{l.orient}</Body>
      <Body>The blue glow is the low-frequency field in this conceptual model — only the subwoofers are playing here. In a real room, the room’s surfaces and resonances change the result, so measure before you trust a layout.</Body>
      <FieldKey />
      <GoalChips goals={goals} latched={latched} />
      <Card tone="math">
        <Eyebrow>{l.name.toUpperCase()}</Eyebrow>
        <Body>{l.what}</Body>
        <Body>THE TRADE · {l.cost}</Body>
      </Card>
      <KeyFact>Low frequencies have long waves: a 60 Hz wave is nearly six meters long. Two subwoofers a room-width apart are, to that wave, two sources that cannot help interfering. Preventing low-frequency build-up is mostly geometry: fewer separated sources, boundaries used deliberately, and a high-pass filter on every channel that has no useful sound below 100 Hz.</KeyFact>
      <DeeperRow>
        <LabLink route="WaveLab" label="Wave Physics — interference and standing waves" />
        <CalcLink id={CALC_LINKS.comb.workspace} label="Comb filter from a path difference" />
      </DeeperRow>
    </SoundSystemsRackLayout>
  );
}

/* ── 10 · Stage monitors ────────────────────────────────────────────────── */

const MONITOR_KINDS: readonly { id: string; kind: GearKind; slot: SlotId; name: string; blurb: string; feed: string }[] = [
  { id: 'wedge', kind: 'wedge', slot: 'mon2', name: 'Floor wedge', feed: 'ONE AUX · PRE', blurb: 'On the floor at the lip, angled up at one performer, fed from one aux send. It is meant to be heard by the person in front of it and rejected by the microphone above it. That is why it sits in the microphone’s null: directly behind a cardioid, about 110–125° off-axis for a super- or hypercardioid, which has a small rear lobe.' },
  { id: 'side', kind: 'wedge', slot: 'sideFillL', name: 'Side fill', feed: 'STEREO AUX', blurb: 'A larger cabinet at the wing, firing across the stage with a general mix so performers who move still hear the band. Left and right side fills are usually a pair on one stereo mix.' },
  { id: 'drum', kind: 'poweredSub', slot: 'drumFill', name: 'Drum fill', feed: 'ONE AUX · PRE', blurb: 'A sub-and-top stack beside the drummer, aimed at the throne: the one performer who needs to feel the kick and bass as well as hear them.' },
  { id: 'iem', kind: 'iemPack', slot: 'stageC', name: 'In-ear monitors', feed: 'STEREO AUX · TX', blurb: 'Sealed earphones from a bodypack — wired or wireless. No wedge on the floor, no spill into the microphones, a stereo mix if the transmitter is stereo. Isolation is the main benefit, and also the hazard.' },
];

function PageMonitors({ ctx }: { ctx: PageCtx }) {
  const [sel, setSel] = useState<string>('wedge');
  const [seen, setSeen] = useState<Set<string>>(new Set(['wedge']));
  const goals = [{ label: 'Inspect all four monitor types', hit: seen.size >= 4 }];
  const latched = useVisitGoals(ctx, goals);
  const m = MONITOR_KINDS.find((x) => x.id === sel)!;
  const placed: Placed[] = MONITOR_KINDS.map((k) => ({ id: k.id, kind: k.kind, slot: k.slot }));
  const beams = useMemo(() => placedToBeams(placed, new Set(placed.map((p) => p.id))), [placed]);
  const pick = (id: string) => {
    setSel(id);
    setSeen((s) => new Set(s).add(id));
  };
  const params: DockParam[] = [
    flipFader({
      id: 'monitor',
      label: 'MONITOR',
      title: 'FOUR KINDS OF MONITOR',
      items: MONITOR_KINDS,
      selectedId: sel,
      onSelect: pick,
      name: (k) => k.name,
      short: (k) => k.name.split(' ')[0],
      blurb: (k) => k.blurb,
      sticky: true,
    }),
  ];
  return (
    <SoundSystemsRackLayout
      rack={{
        size: 'L',
        modelNote: 'A teaching picture of coverage, not a measurement of a real room.',
        initialParam: 'monitor',
        hideDragTag: true,
        // MONITOR and STANDS AT cropped in their bezel cells ("IN-EAR MONI…"):
        // both print in full above the stage now (owner 2026-09-29).
        bezel: [
          { k: 'FED BY', v: m.feed, flex: 1.4 },
          { k: 'SEEN', v: leftWord(seen.size, 4, 'ALL SEEN'), flex: 0.7 },
        ],
        stage: (w, h) => (
          <TitledStage w={w} h={h} aspect={PLOT_W / PLOT_H} title={m.name} subtitle={`Stands at ${slotDef(m.slot).label}`}>
            <VenueView placed={placed} beams={beams} performers selectedId={sel} onTapPlaced={pick} a11y="Monitor positions on the stage: a wedge, a side fill, a drum fill and an in-ear pack. Tap one to read about it." />
          </TitledStage>
        ),
        params,
      }}
      caption="Tap a monitor on the stage, or slide MONITOR through the four of them."
      wellTop={
        <Card tone="math">
          <View style={styles.inspectHead}>
            <GearGlyph kind={m.kind} size={52} label={m.name} />
            <Eyebrow>{m.name.toUpperCase()}</Eyebrow>
          </View>
          <Body>{m.blurb}</Body>
        </Card>
      }
    >
      <ChapterTag n={6}>STAGE MONITORS AND PERFORMER MIXES</ChapterTag>
      <Body>The stage from above: a wedge at the lip aimed back at its performer, a side fill at the stage-left wing firing across, a drum fill beside the riser, and a performer at center wearing in-ears.</Body>
      <GoalChips goals={goals} latched={latched} />
      <KeyFact>The audience hears one mix. Each performer needs a different one — more of themselves, less of the drummer, a click nobody else may hear. Monitoring is a second sound system pointed the other way, and its sends are normally PRE-FADER, so the house fader does not move a wedge. Each aux is usually one performer’s mix — one or more wedges, or one in-ear transmitter; a stereo in-ear mix needs a stereo aux and a stereo transmitter.</KeyFact>
      <Card tone="warn">
        <Eyebrow>HEARING SAFETY — IN-EAR LEVELS</Eyebrow>
        <Body>Sealed in-ears block out the sound of the room, so a performer is tempted to turn the level up to feel the band. The limiter on the bodypack is not optional, and the mix should be built so the performer is comfortable at a moderate setting. A wedge is loud in a room; an in-ear is loud in an ear canal.</Body>
      </Card>
    </SoundSystemsRackLayout>
  );
}

/* ── 11 · The monitor world ─────────────────────────────────────────────── */

function PageMonitorWorld({ ctx }: { ctx: PageCtx }) {
  const [mode, setMode] = useState<'analog' | 'digital'>('analog');
  const [seen, setSeen] = useState<Set<string>>(new Set(['analog']));
  const [gainDb, setGainDb] = useState(0);
  const [gainMoved, setGainMoved] = useState(false);
  // Keyed by question so a same-frame double tap cannot count one check twice
  // (bug hunt 2026-09-29).
  const [solvedIds, setSolvedIds] = useState<ReadonlySet<string>>(new Set());
  const solved = solvedIds.size;
  const solve = (id: string) => setSolvedIds((s) => (s.has(id) ? s : new Set(s).add(id)));
  const gainMove = gainDb > 0;
  if (gainMove && !gainMoved) setGainMoved(true);
  const goals = [{ label: 'See both splits with a gain move', hit: seen.size >= 2 && gainMoved }, { label: 'Answer both checks', hit: solved >= 2 }];
  const latched = useVisitGoals(ctx, goals);
  const params: DockParam[] = [
    {
      kind: 'fader',
      id: 'gain',
      label: 'MON GAIN',
      value: lanePos(gainDb, 0, 12),
      onChange: (p) => setGainDb(laneVal(p, 0, 12, 1)),
      format: (p) => `+${laneVal(p, 0, 12, 1)} dB at the monitor console`,
      formatShort: (p) => `+${laneVal(p, 0, 12, 1)} dB`,
      home: 0,
    },
    {
      kind: 'options',
      id: 'split',
      label: 'SPLIT',
      valueLabel: mode === 'analog' ? 'Analog' : 'Digital',
      options: [
        { id: 'analog', label: 'Analog split', blurb: 'A transformer-isolated splitter sends each microphone to both consoles; each has its own preamp and its own gain. Phantom power comes only from the console on the DIRECT side — the isolated outputs do not pass it.' },
        { id: 'digital', label: 'Digital gain sharing', blurb: 'One stagebox, one preamp per microphone, two consoles on the network — whoever owns the gain changes it for both, and gain compensation trims the level back at the other console.' },
      ],
      selectedId: mode,
      onSelect: (id) => {
        setMode(id as 'analog' | 'digital');
        setSeen((s) => new Set(s).add(id));
      },
      sticky: true,
    },
  ];
  return (
    <SoundSystemsRackLayout
      rack={{
        size: 'M',
        modelNote: 'A drawing of three sources shared by two consoles.',
        initialParam: 'gain',
        bezel: [
          { k: 'SPLIT', caption: 'mic splitter', v: mode === 'analog' ? 'ANALOG' : 'GAIN SHARE', tint: colors.cyanBright, flex: 1.3 },
          { k: 'MON PREAMP', caption: 'monitor gain', v: gainMove ? `+${gainDb} dB` : 'AS SET', flex: 1.1 },
          { k: 'FOH HEARS', caption: 'house console', v: !gainMove ? 'AS SET' : mode === 'analog' ? 'UNCHANGED' : `TRIM −${gainDb}`, tint: colors.green, flex: 1.2 },
          { k: 'CHECKS', kNarrow: 'DONE', v: leftWord(solved, 2, 'BOTH DONE'), flex: 0.8 },
        ],
        stage: (w, h) => (
          <StageFit w={w} h={h} aspect={354 / 160}>
            <SplitDiagram mode={mode} gainMove={gainMove} gainDb={gainDb} />
          </StageFit>
        ),
        params,
      }}
      caption="Slide MON GAIN to have the monitor engineer raise a preamp, then switch the SPLIT. Read what happens at front of house."
    >
      <ChapterTag n={6}>MONITOR CONSOLE, SPLITS AND TALKBACK</ChapterTag>
      <Body>Here three sources feed TWO consoles: the house console at front of house and the monitor console at side stage. The split between them can be made in two ways.</Body>
      <Prompt>Switch the split, then have the monitor engineer raise a gain. Read what happens at front of house.</Prompt>
      <GoalChips goals={goals} latched={latched} />
      <Card>
        <Eyebrow>ANALOG SPLIT</Eyebrow>
        <Body>A transformer-isolated splitter sends each microphone to both consoles. Each console has its own preamp and its own gain. The two gains are independent, but two preamps load one microphone, and there is twice the cabling. A gain move at monitors is invisible at front of house. Phantom power comes only from the console on the splitter’s DIRECT (hard-wired) side; the transformer-isolated outputs do not pass it, so phantom switched on at the isolated-side console never reaches the microphone.</Body>
      </Card>
      <Card>
        <Eyebrow>DIGITAL GAIN SHARING</Eyebrow>
        <Body>One stagebox, one preamp per microphone, two consoles on the network. Whoever owns the preamp gain changes it for both; the other console applies a digital trim so a gain move at monitors does not move the house. Gain compensation is the setting that makes this workable — and forgetting it is a classic fault.</Body>
      </Card>
      <Card>
        <Eyebrow>TALKBACK</Eyebrow>
        <Body>Talkback is a microphone at each console, routed to the monitor mixes (and to the other console), so the engineers can speak to the stage without going through the house. Check its routing like any other: know which wedges hear it, and never send it to the main mix. On a small show, one console does both jobs and all of this collapses into one operator’s aux sends.</Body>
      </Card>
      <UnderstandingCheck
        question="With digital gain sharing, the monitor engineer raises a preamp gain by 6 dB. What keeps the house mix from jumping 6 dB?"
        options={['Gain compensation: the house console applies a −6 dB digital trim automatically', 'Nothing — the house engineer must chase every gain move', 'The analog split absorbs it', 'The main limiter']}
        correct={0}
        explain="One preamp feeds both consoles; gain compensation on the non-owning console cancels the owner’s moves so each engineer keeps an independent mix."
        onCorrect={() => solve('gain-share')}
      />
      <UnderstandingCheck
        question="A singer’s wedge should NOT change when the house engineer moves the vocal fader. How is the send tapped?"
        options={['Pre-fader', 'Post-fader', 'Through the subgroup', 'From the main matrix']}
        correct={0}
        explain="Pre-fader: the send takes its copy before the fader, so the fader cannot touch it. Post-fader is for effects, where following the fader is the point."
        onCorrect={() => solve('pre-fader')}
      />
    </SoundSystemsRackLayout>
  );
}

/* ── 12 · Wiring and connections ────────────────────────────────────────── */

const LEVELS: readonly { level: SignalLevel; volts: string; carried: string; cable: string }[] = [
  { level: 'mic', volts: 'a few millivolts (−60 to −40 dBu)', carried: 'Microphones, DI outputs', cable: 'Balanced XLR' },
  { level: 'instrument', volts: 'tenths of a volt, high impedance, unbalanced', carried: 'Guitars, basses, keyboards', cable: 'Unbalanced ¼-inch TS — short runs only, then a DI' },
  { level: 'line', volts: 'about a volt (+4 dBu nominal)', carried: 'Console outputs, processors, playback', cable: 'Balanced XLR or TRS' },
  { level: 'speaker', volts: 'tens of volts, amps of current', carried: 'Amplifier outputs only', cable: 'Speaker cable with speakON — never a signal cable' },
  { level: 'digital', volts: 'audio carried as data', carried: 'Stagebox ↔ console, AES3, Dante, AVB, MADI', cable: '110 Ω AES cable on XLR (AES3), coax (AES3id or MADI), category cable (Dante or AVB) or fiber — clocked from one master' },
];

const PAIRS: readonly { from: GearKind; to: GearKind }[] = [
  { from: 'vocalMic', to: 'console' },
  { from: 'amp', to: 'poweredSpeaker' },
  { from: 'console', to: 'passiveSpeaker' },
  { from: 'processor', to: 'amp' },
  { from: 'vocalMic', to: 'amp' },
  { from: 'stagebox', to: 'console' },
];

function PageWiring({ ctx }: { ctx: PageCtx }) {
  const [answers, setAnswers] = useState<Record<number, 'yes' | 'no'>>({});
  // A scratch system with one of each device, so canConnect can judge the pair.
  const verdicts = useMemo(
    () =>
      PAIRS.map((p) => {
        let s = EMPTY_SYSTEM;
        const a = place(s, p.from, gearSpec(p.from).roles.includes('stageSource') ? 'stageC' : gearSpec(p.from).roles.includes('foh') ? 'foh' : gearSpec(p.from).roles.includes('stageInfra') ? 'stageBox' : 'rack1');
        if (!a.ok) throw new Error(a.reason);
        s = a.system;
        const roles = gearSpec(p.to).roles;
        const b = place(s, p.to, roles.includes('main') ? 'mainL' : roles.includes('foh') ? 'foh' : roles.includes('ampRack') ? 'rack2' : 'stageBox');
        if (!b.ok) throw new Error(b.reason);
        return canConnect(b.system, a.id, b.id);
      }),
    [],
  );
  // Only a RIGHT judgement counts, and a wrong one keeps its buttons so the
  // learner can read the verdict and judge again (bug hunt 2026-09-29: six
  // wrong answers used to complete the page).
  const truthOf = (i: number): 'yes' | 'no' => (verdicts[i].ok ? 'yes' : 'no');
  const judged = rightJudgements(answers, PAIRS.map((_, i) => truthOf(i)));
  const goals = [{ label: 'Judge all six connections', hit: judged >= PAIRS.length }];
  const latched = useVisitGoals(ctx, goals);
  return (
    <View style={{ gap: 12 }}>
      <ChapterTag n={7}>WIRING AND SYSTEM CONNECTIONS</ChapterTag>
      <Body>Six proposed connections. Decide whether each pair may be connected, then read the verdict — the same check that judges every cable in BUILD mode.</Body>
      <Prompt>May these connect?</Prompt>
      <GoalChips goals={goals} latched={latched} />
      {PAIRS.map((p, i) => {
        const v = verdicts[i];
        const ans = answers[i];
        const truth = truthOf(i);
        return (
          <Card key={i} tone={ans ? (ans === truth ? 'ok' : 'warn') : 'plain'}>
            <View style={styles.pairRow}>
              <GearGlyph kind={p.from} size={40} label={gearSpec(p.from).name} />
              <Text style={styles.arrow}>→</Text>
              <GearGlyph kind={p.to} size={40} label={gearSpec(p.to).name} />
              <Text style={styles.pairText}>{gearSpec(p.from).name} → {gearSpec(p.to).name}</Text>
            </View>
            {ans ? (
              <VerdictLine ok={ans === truth} warn={ans !== truth && !v.ok && !('unsafe' in v && v.unsafe)}>
                {v.ok ? `Connects at ${LEVEL_LABEL[v.level]}.` : v.reason}
              </VerdictLine>
            ) : null}
            {ans !== truth ? (
              <Row>
                <Btn label="CONNECT" onPress={() => setAnswers((a) => ({ ...a, [i]: 'yes' }))} a11y={`Connect ${gearSpec(p.from).name} to ${gearSpec(p.to).name}`} />
                <Btn label="REFUSE" tone="danger" onPress={() => setAnswers((a) => ({ ...a, [i]: 'no' }))} a11y={`Refuse ${gearSpec(p.from).name} to ${gearSpec(p.to).name}`} />
              </Row>
            ) : null}
          </Card>
        );
      })}
      <Card>
        <Eyebrow>THE LEVELS</Eyebrow>
        {LEVELS.map((l) => (
          <View key={l.level} style={styles.levelRow}>
            <View style={styles.levelHead}>
              <Text style={styles.levelName}>{LEVEL_LABEL[l.level].toUpperCase()}</Text>
              <Text style={styles.levelVolts}>{l.volts}</Text>
            </View>
            <Text style={styles.levelLine}>{l.carried} · {l.cable}</Text>
          </View>
        ))}
        <CableLegend levels={['mic', 'line', 'speaker', 'digital', 'wireless']} />
      </Card>
      <KeyFact>Five signal levels travel on cables (sound in the air and radio links are the other two the lab tracks), and a connector’s shape never tells you which one it carries. Speaker level into a line or mic input can damage the input. Mic level into a line input is 40–60 dB too quiet, and turning up the gain to fix it brings up the noise too. Line level into a passive loudspeaker barely moves the cone — a faint sound at best. Most refusals in BUILD mode come from one of these three mistakes. The rest have simpler reasons: a full input, a loop, a link that already exists, or a device with no signal output.</KeyFact>
      <Card>
        <Eyebrow>THE REST OF THE CHAPTER LIVES IN THE CABLE LABS</Eyebrow>
        <Body>Balanced and unbalanced signals, XLR/TRS/TS/speakON/Ethernet, correct amplifier-to-loudspeaker wiring, clocking and sample rate, cable routing and strain relief, signal cables kept apart from power, ground loops and isolation, redundancy, labeling and documentation.</Body>
      </Card>
      <DeeperRow>
        <LabLink route="CableLab" label="Cable & Connector Fundamentals" />
        <LabLink route="ConnectorSelectLab" label="Connectors & Cable Selection" />
        <LabLink route="CableInstallLab" label="Cable Dressing & Installation" />
        <LabLink route="PatchbayLab" label="Patchbay Signal Flow" />
        <LabLink route="DigitalLab" label="Digital Audio Systems" />
      </DeeperRow>
    </View>
  );
}

/* ── 13 · Loads ─────────────────────────────────────────────────────────── */

const AMP: AmpRating = { at8: 300, at4: 500, minOhms: 4, bridged8: 1000, minOhmsBridged: 8 };

const RIG_W = 300;
const RIG_H = 140;
/** The amp glyph's box and the cabinets' box at ONE scale (art fix
 *  2026-10-16, grading: "the cabinet is drawn narrower than the amp"): the
 *  amp's 2U chassis is 482.6 mm wide at 0.0994 glyph-units/mm, the 380 ×
 *  620 mm two-way cabinet at 52/620 — so a cabinet box of 70 × 0.0994 /
 *  (52/620) ≈ 83 draws it at the amp's own mm scale (≈ 41 × 67). */
const RIG_AMP = 70;
const RIG_CAB = Math.round((RIG_AMP * (60 / (482.6 - 26.3 + 400 * 0.45 * Math.cos((35 * Math.PI) / 180)))) / (52 / 620));
const RIG_Y = 74;

function LoadRig({ ohms, count, bridged, verdict }: { ohms: number; count: number; bridged: boolean; verdict: 'safe' | 'marginal' | 'unsafe' | 'open' }) {
  const W = RIG_W;
  const H = RIG_H;
  const cabs = Array.from({ length: count }, (_, i) => i);
  const wire = verdict === 'unsafe' ? colors.red : verdict === 'marginal' ? colors.gold : '#ff7a5c';
  // Each cabinet on its own cable from its own output (owner 2026-10-10:
  // every cable its own line, run like a wiring drawing): up off the amp,
  // over the cabinets in parallel lanes, square down into each. The run to
  // the farthest cabinet takes the top output, nested so no two
  // cross: top output, innermost riser, highest lane.
  const cabTop = RIG_Y - RIG_CAB / 2 + 6 * (RIG_CAB / 64);
  const portY = (i: number) => RIG_Y - 6 + 4 * (count - 1 - i);
  // Bridged: channel B's output, joined to channel A's by a link behind the
  // ports. Below the lowest cable and behind every port, so it crosses none.
  const portA = portY(0);
  const portB = portA + 9;
  const ampWords = bridged ? 'AMP · BRIDGED' : 'AMP · CH A';
  const runs = cabs.map((i) => {
    const k = count - 1 - i;
    const py = portY(i);
    const rx = 84 + 4 * k;
    const ly = 22 + 4 * k;
    const cx = 120 + i * 46;
    const r = 3;
    return `M 78 ${py} L ${rx - r} ${py} Q ${rx} ${py} ${rx} ${py - r} L ${rx} ${ly + r} Q ${rx} ${ly} ${rx + r} ${ly} L ${cx - r} ${ly} Q ${cx} ${ly} ${cx} ${ly + r} L ${cx} ${cabTop}`;
  });
  return (
    <Svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ aspectRatio: W / H }} accessibilityLabel={`${count} cabinet${count === 1 ? '' : 's'} of ${ohms} ohms${count === 1 ? '' : ' in parallel'} on ${bridged ? 'amplifier channels A and B, linked and bridged' : 'one amplifier channel'}; the load is ${verdict}`}>
      <GearInSvg kind="amp" id="lr-amp" x={44} y={RIG_Y} size={RIG_AMP} power={verdict === 'unsafe' ? 'off' : 'on'} />
      <SvgText x={44} y={RIG_Y + 26} fontSize={8.5} fill={verdict === 'unsafe' ? colors.red : colors.textSecondary} textAnchor="middle" fontFamily={fonts.oswaldMedium}>{verdict === 'unsafe' ? `${ampWords} · PROTECT` : ampWords}</SvgText>
      {cabs.map((i) => {
        const x = 120 + i * 46;
        return (
          <G key={i}>
            <Path d={runs[i]} stroke={wire} strokeWidth={2.4} fill="none" strokeLinecap="round" />
            <Path d={runs[i]} stroke="#fff" strokeWidth={0.6} fill="none" opacity={0.3} />
            <GearInSvg kind="passiveSpeaker" id={`lr-cab-${i}`} x={x} y={RIG_Y} size={RIG_CAB} />
            <SvgText x={x} y={cabTop + 52 * (RIG_CAB / 64) + 12} fontSize={8.5} fill={colors.textSecondary} textAnchor="middle" fontFamily={fonts.mono}>{ohms} Ω</SvgText>
          </G>
        );
      })}
      {count > 1 ? <SvgText x={120 + (count - 1) * 23} y={16} fontSize={8.5} fill={INK.metalHi} textAnchor="middle" fontFamily={fonts.oswaldMedium}>IN PARALLEL</SvgText> : null}
      {bridged ? (
        <G>
          <Path d={`M 78 ${portA} L 72 ${portA} L 72 ${portB} L 78 ${portB}`} stroke={colors.cyanBright} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <Circle cx={78} cy={portB} r={2} fill={colors.cyanBright} />
          <SvgText x={81} y={portB + 3} fontSize={9} fill={colors.cyanBright} fontFamily={fonts.oswaldMedium}>CH B</SvgText>
        </G>
      ) : null}
      {cabs.map((i) => (
        <Circle key={`p${i}`} cx={78} cy={portY(i)} r={2} fill={wire} />
      ))}
    </Svg>
  );
}

function PageLoads({ ctx }: { ctx: PageCtx }) {
  const [ohms, setOhms] = useState(8);
  const [count, setCount] = useState(1);
  const [bridged, setBridged] = useState(false);
  const [sawUnsafe, setSawUnsafe] = useState(false);
  const [sawSafe, setSawSafe] = useState(false);
  const load = parallelLoad(Array.from({ length: count }, () => ohms));
  const min = bridged ? AMP.minOhmsBridged ?? 8 : AMP.minOhms;
  const verdict = loadVerdict(load.ohms, min);
  if (verdict === 'unsafe' && !sawUnsafe) setSawUnsafe(true);
  if (verdict === 'safe' && count >= 2 && !sawSafe) setSawSafe(true);
  const goals = [{ label: 'Wire a load the amplifier cannot drive', hit: sawUnsafe }, { label: 'Wire two or more cabinets safely', hit: sawSafe }];
  const latched = useVisitGoals(ctx, goals);
  const watts = wattsIntoLoad(AMP, load.ohms, bridged);
  const loadTint = verdict === 'unsafe' ? colors.red : verdict === 'marginal' ? colors.gold : colors.green;
  const params: DockParam[] = [
    {
      kind: 'fader',
      id: 'count',
      label: 'CABINETS',
      value: lanePos(count, 1, 4),
      onChange: (p) => setCount(laneVal(p, 1, 4, 1)),
      format: (p) => `${laneVal(p, 1, 4, 1)} in parallel`,
      formatShort: (p) => `${laneVal(p, 1, 4, 1)}`,
      tint: loadTint,
    },
    {
      kind: 'options',
      id: 'ohms',
      label: 'CABINET',
      valueLabel: `${ohms} Ω`,
      options: [16, 8, 4].map((z) => ({ id: `${z}`, label: `${z} Ω cabinets` })),
      selectedId: `${ohms}`,
      onSelect: (id) => setOhms(Number(id)),
      sticky: true,
    },
    { kind: 'toggle', id: 'bridged', label: 'BRIDGED', value: bridged, onToggle: () => setBridged((b) => !b) },
  ];
  return (
    <SoundSystemsRackLayout
      rack={{
        size: 'M',
        modelNote: 'The load is calculated with the Audio Calculator Laboratory.',
        initialParam: 'count',
        hideDragTag: true,
        bezel: [
          { k: 'TOTAL LOAD', caption: 'amp sees', kNarrow: 'LOAD', v: fmtOhms(load.ohms), tint: loadTint, flex: 1.2 },
          { k: 'AMP MIN', v: `${min} Ω` },
          { k: 'INTO LOAD', caption: 'power to boxes', v: watts == null ? '—' : `${watts} W` },
          { k: 'VERDICT', v: verdict.toUpperCase(), tint: loadTint, flex: 1.2 },
        ],
        stage: (w, h) => (
          <StageFit w={w} h={h} aspect={RIG_W / RIG_H}>
            <LoadRig ohms={ohms} count={count} bridged={bridged} verdict={verdict} />
          </StageFit>
        ),
        params,
      }}
      caption="Slide CABINETS to add boxes across the channel and watch the load fall. Find the point where the amplifier can no longer drive it."
      wellTop={
        <>
          <VerdictLine ok={verdict === 'safe'} warn={verdict === 'marginal' || verdict === 'open'}>
            {loadVerdictCopy(verdict, load.ohms, min)}
          </VerdictLine>
          {load.warning ? <VerdictLine ok={false}>{load.warning}</VerdictLine> : null}
        </>
      }
    >
      <ChapterTag n={8}>AMPLIFIERS AND LOUDSPEAKER COMPATIBILITY · LOADS</ChapterTag>
      {/* SS-01 (owner 2026-11-15: "build waves 1 thru 3"): the idea in plain words first; the formula is folded under GO DEEPER. */}
      <Body>The idea: every cabinet you add in parallel lowers the load’s impedance, so the amplifier must deliver more current, until the load is too low to drive safely. Here, one amplifier channel and its cabinets: the wire turns gold at the amplifier’s minimum and red below it.</Body>
      <Prompt>Add cabinets and watch the load fall. Find the point where the amplifier can no longer drive it.</Prompt>
      <GoalChips goals={goals} latched={latched} />
      <Card tone="math">
        <Eyebrow>WHY THE LOAD FALLS</Eyebrow>
        <Body>A passive loudspeaker is a load. Parallel cabinets share the amplifier’s voltage and each draws its own current; the total impedance is always lower than any one cabinet’s impedance, and the amplifier must deliver the sum of the currents. Bridging joins two channels into one with twice the voltage swing — and DOUBLES the minimum impedance (twice the per-channel minimum, often 8 Ω), so a load below the bridged minimum is the classic mistake.</Body>
        <Body>This amplifier’s ratings — {AMP.at8} W at 8 Ω, {AMP.at4} W at 4 Ω, {AMP.bridged8} W bridged at 8 Ω, {AMP.minOhms} Ω minimum — are an example. Read YOUR amplifier’s table; never assume that the watts double when the ohms halve.</Body>
      </Card>
      <FormulaFold formula="Ztot = 1 ÷ Σ(1/Zi)">
        <CalcLink id={CALC_LINKS.parallel.workspace} label="Parallel loads" />
        <CalcLink id="cable" label="Speaker cable loss and gauge" />
        <LabLink route="AmpLab" label="Amplifier Principles Lab" />
      </FormulaFold>
    </SoundSystemsRackLayout>
  );
}

/* ── 14 · Power and headroom ────────────────────────────────────────────── */

const CABINET = { continuous: 400, program: 800, sensitivity: 97 };
const AMP_MIN_W = 100;
const AMP_MAX_W = 1600;
const LISTENER_M = [2, 10, 30];
const LISTENER_MAX_M = 30;

/** The cabinet's power band — continuous to program — with the chosen
 *  amplifier's mark on it, between the amplifier and the cabinet it drives. */
function PowerBand({ amp, match, dist, spl, w, h }: { amp: number; match: 'under' | 'ok' | 'over'; dist: number; spl: number; w: number; h: number }) {
  const band = (x: number) => Math.min(100, Math.max(1, (x / AMP_MAX_W) * 100));
  const tint = match === 'ok' ? colors.green : match === 'under' ? colors.red : colors.gold;
  const glyph = Math.round(Math.min(64, Math.max(36, h * 0.32)));
  // 'ok' reaches a little past the program rating (the limiter allowance in
  // ampMatch); the words must say so, because the drawn band stops at program.
  const justOver = match === 'ok' && amp > CABINET.program;
  // To scale, from the cabinet at the line's left end.
  const out = (m: number) => (m / LISTENER_MAX_M) * 100;
  return (
    <View style={[styles.bandStage, { width: w, height: h }]} accessible accessibilityLabel={`Amplifier ${amp} watts against a cabinet rated ${CABINET.continuous} watts continuous and ${CABINET.program} watts program: ${justOver ? 'just over the band, fine with the limiter set' : match === 'ok' ? 'in the band' : match === 'under' ? 'under the band' : 'over the band'}. Listener ${dist} meters from the cabinet: ${spl.toFixed(1)} dB SPL`}>
      <View style={styles.bandRow}>
        <View style={styles.bandEnd}>
          <GearGlyph kind="amp" size={glyph} label="Amplifier" legends={false} />
          <Text style={[styles.bandEndText, { color: tint }]}>{amp} W</Text>
        </View>
        <View style={styles.bandWrap}>
          <View style={styles.band}>
            <View style={[styles.bandOk, { left: `${band(CABINET.continuous)}%`, width: `${band(CABINET.program) - band(CABINET.continuous)}%` }]} />
            <View style={[styles.bandMark, { left: `${band(amp)}%`, backgroundColor: tint }]} />
          </View>
          <View style={styles.bandLabels}>
            <Text style={styles.bandText}>0 W</Text>
            <Text style={[styles.bandText, { color: colors.green }]}>{CABINET.continuous}–{CABINET.program} W · THE BAND</Text>
            <Text style={styles.bandText}>{AMP_MAX_W} W</Text>
          </View>
          <Text style={[styles.bandVerdict, { color: tint }]}>{justOver ? '● JUST OVER — OK WITH THE LIMITER SET' : match === 'ok' ? '● IN THE BAND' : match === 'under' ? '△ UNDERPOWERED — CLIPS FIRST' : '△ OVERSIZED — KEEP THE EXTRA AS HEADROOM'}</Text>
        </View>
        <View style={styles.bandEnd}>
          <GearGlyph kind="passiveSpeaker" size={glyph} label="Cabinet" legends={false} />
          <Text style={styles.bandEndText}>{CABINET.continuous} W cont.</Text>
        </View>
      </View>
      <View style={styles.listenRow}>
        <View style={styles.listenEnd}>
          <Text style={styles.bandText}>LISTENER</Text>
          <Text style={styles.listenSub}>from cabinet</Text>
        </View>
        <View style={styles.listenLine}>
          <View style={styles.listenTrack}>
            <View style={[styles.listenRun, { width: `${out(dist)}%` }]} />
          </View>
          {LISTENER_M.map((m) => (
            <Text key={m} style={[styles.listenStop, { left: `${out(m)}%` }, m === dist && { color: colors.amber }]}>{m} m</Text>
          ))}
          <View testID="ss-listener-mark" style={[styles.listenMark, { left: `${out(dist)}%` }]} />
        </View>
        <View style={styles.listenEnd}>
          <Text style={styles.bandText}>SPL</Text>
          <Text style={styles.listenSpl}>{spl.toFixed(1)} dB</Text>
        </View>
      </View>
    </View>
  );
}

function PagePower({ ctx }: { ctx: PageCtx }) {
  const [amp, setAmp] = useState(500);
  const [dist, setDist] = useState(10);
  const [tried, setTried] = useState<Set<string>>(new Set());
  const match = ampMatch(amp, CABINET.continuous, CABINET.program);
  if (!tried.has(match)) setTried((t) => new Set(t).add(match));
  const goals = [{ label: 'Try an underpowered, a matched and an oversized amplifier', hit: tried.size >= 3 }];
  const latched = useVisitGoals(ctx, goals);
  const spl = predictedSpl(CABINET.sensitivity, amp, dist, 6);
  const tint = match === 'ok' ? colors.green : match === 'under' ? colors.red : colors.gold;
  const params: DockParam[] = [
    {
      kind: 'fader',
      id: 'amp',
      label: 'AMP',
      value: lanePos(amp, AMP_MIN_W, AMP_MAX_W),
      onChange: (p) => setAmp(laneVal(p, AMP_MIN_W, AMP_MAX_W, 50)),
      format: (p) => `${laneVal(p, AMP_MIN_W, AMP_MAX_W, 50)} W into 8 Ω`,
      formatShort: (p) => `${laneVal(p, AMP_MIN_W, AMP_MAX_W, 50)} W`,
      tint,
    },
    {
      kind: 'options',
      id: 'dist',
      label: 'LISTENER',
      valueLabel: `${dist} m`,
      options: LISTENER_M.map((d) => ({ id: `${d}`, label: `${d} m from the cabinet` })),
      selectedId: `${dist}`,
      onSelect: (id) => setDist(Number(id)),
      sticky: true,
    },
  ];
  return (
    <SoundSystemsRackLayout
      rack={{
        size: 'S',
        // View-built band and readouts: nothing in it grows with the box, so no full-screen zoom.
        fullScreen: false,
        modelNote: 'Calculated with the Audio Calculator Laboratory: one cabinet, in free field.',
        initialParam: 'amp',
        hideDragTag: true,
        bezel: [
          { k: 'MATCH', v: match === 'ok' ? (amp > CABINET.program ? 'JUST OVER' : 'IN BAND') : match === 'under' ? 'UNDER' : 'OVER', tint },
          { k: 'CONTINUOUS', caption: 'steady power', v: `${CABINET.continuous} W`, flex: 1.1 },
          { k: 'PROGRAM', caption: 'music power', v: `${CABINET.program} W` },
          { k: `SPL @ ${dist} m`, kNarrow: 'SPL', v: `${spl.toFixed(1)} dB`, tint: colors.amber, flex: 1.2 },
        ],
        stage: (w, h) => <PowerBand amp={amp} match={match} dist={dist} spl={spl} w={w} h={h} />,
        params,
      }}
      caption="Slide AMP across the cabinet’s power band and read which side of it the amplifier lands on. Move the LISTENER and watch the SPL fall with distance."
      wellTop={<VerdictLine ok={match === 'ok'} warn={match === 'over'}>{ampMatchCopy(match, amp, CABINET.continuous, CABINET.program)}</VerdictLine>}
    >
      <ChapterTag n={8}>POWER RATINGS, HEADROOM AND PROTECTION</ChapterTag>
      {/* SS-01: the idea in plain words first; the formula is folded under GO DEEPER. */}
      <Body>The idea: pick an amplifier inside the cabinet’s power band and run it clean; doubling the watts makes it only a little louder. The band runs from continuous to program, and the mark is where the chosen amplifier lands.</Body>
      <Prompt>Try each side of the band and read what it costs.</Prompt>
      <GoalChips goals={goals} latched={latched} />
      <Card tone="math">
        <Eyebrow>HOW LOUD, WHERE · FROM THE CALCULATOR</Eyebrow>
        <ReadoutRow>
          <Readout k="SENSITIVITY" v={`${CABINET.sensitivity} dB · 1 W / 1 m`} />
          <Readout k="LISTENER AT" v={`${dist} m`} />
          <Readout k="WITH 6 dB HEADROOM" v={`${spl.toFixed(1)} dB SPL`} tint={colors.amber} />
        </ReadoutRow>
        <Body>This is for one cabinet in a free field (no walls to reflect the sound), with 6 dB kept in reserve for peaks. That is the MINIMUM; music with wide dynamics needs 10–12 dB. Every doubling of power adds 3 dB; every doubling of distance loses 6 dB. That is why you plan the placement and number of cabinets before you add watts.</Body>
      </Card>
      <KeyFact>A loudspeaker carries three power numbers — continuous, program and peak — and an amplifier carries one per load. To match them, aim for a band: an amplifier rated between the cabinet’s continuous and program ratings, run clean. The wrong side of the band is not the side most people expect — an underpowered amplifier driven into clipping kills more high-frequency drivers than a big one run with headroom.</KeyFact>
      <Card>
        <Eyebrow>PROTECTING HIGH-FREQUENCY DRIVERS</Eyebrow>
        <Body>Tweeters die from clipped amplifiers and from sustained feedback far more often than from clean power. The processor’s limiter, set for the cabinet; a powered loudspeaker’s input gain left at its nominal mark; and an operator who reduces gain before the clip light stays on — these are the protections. Sensitivity and maximum SPL on the data sheet tell you how loud a cabinet CAN go; headroom tells you how loud you should ASK it to go.</Body>
      </Card>
      <FormulaFold formula="SPL = sensitivity + 10·log10(P) − 20·log10(d) − headroom">
        <CalcLink id={CALC_LINKS.spl.workspace} label="Loudspeaker power and SPL" />
        <CalcLink id={CALC_LINKS.splDistance.workspace} label="SPL at a distance" />
      </FormulaFold>
    </SoundSystemsRackLayout>
  );
}

/* ── 15 · Deployment sequence ───────────────────────────────────────────── */

function PageDeployment({ ctx }: { ctx: PageCtx }) {
  const [open, setOpen] = useState<Set<number>>(new Set());
  const goals = [{ label: 'Open eight of the sixteen steps', hit: open.size >= 8 }, { label: 'Open step 9 — verify before power', hit: open.has(9) }];
  const latched = useVisitGoals(ctx, goals);
  return (
    <View style={{ gap: 12 }}>
      <ChapterTag n={9}>SYSTEM SETUP AND DEPLOYMENT</ChapterTag>
      <Lead>
        A professional setup is a sequence, and the order is not a preference. Each step exists because the one after it would be unsafe, or wasted, without it. Open the steps to read why.
      </Lead>
      <GoalChips goals={goals} latched={latched} />
      {SETUP_SEQUENCE.map((s) => {
        const o = open.has(s.n);
        return (
          <Pressable key={s.n} onPress={() => setOpen((v) => new Set(v).add(s.n))} style={[styles.step, o && styles.stepOpen, s.n === 9 && styles.stepKey]} accessibilityRole="button" accessibilityState={{ expanded: o }} aria-expanded={o} accessibilityLabel={`Step ${s.n}: ${s.title}${o ? `. ${s.why}` : ''}`}>
            <View style={styles.stepHead}>
              <Text style={[styles.stepN, o && { color: colors.cyanBright }]}>{String(s.n).padStart(2, '0')}</Text>
              <Text style={[styles.stepTitle, o && { color: colors.textPrimary }]}>{s.title}</Text>
            </View>
            {o ? <Text style={styles.stepWhy}>{s.why}</Text> : null}
          </Pressable>
        );
      })}
      <KeyFact>Step 9 is the one that saves loudspeakers: routing is verified on meters and headphones with the amplifiers OFF. A wrong output at full level destroys a driver in under a second. Steps 11–13 are one common show-day order — outputs first, then inputs, then gain — and small gigs fold them into a single pass.</KeyFact>
      <DeeperRow>
        <LabLink route="SoundSystemsOperate" label="OPERATE mode — power up, line check, gain" />
        <LabLink route="PreProdLab" label="Audio Pre-Production" />
      </DeeperRow>
    </View>
  );
}

export const SS_LEARN_PAGES_B: SsPageDef[] = [
  { title: 'Subwoofer feeds', short: 'SUB FEED', Component: PageSubFeeds, manualDone: true, rack: true },
  { title: 'Subwoofer placement and arrays', short: 'SUB PLACE', Component: PageSubPlacement, manualDone: true, rack: true },
  { title: 'Stage monitors', short: 'MONITORS', Component: PageMonitors, manualDone: true, rack: true },
  { title: 'Monitor console, splits and talkback', short: 'SPLITS', Component: PageMonitorWorld, manualDone: true, rack: true },
  { title: 'Wiring and connections', short: 'WIRING', Component: PageWiring, manualDone: true },
  { title: 'Amplifier loads', short: 'LOADS', Component: PageLoads, manualDone: true, rack: true },
  { title: 'Power and headroom', short: 'POWER', Component: PagePower, manualDone: true, rack: true },
  { title: 'The deployment sequence', short: 'DEPLOY', Component: PageDeployment, manualDone: true },
];

// GEAR is referenced so the catalogue is bundled with these pages for the bin previews.
void GEAR;

const styles = StyleSheet.create({
  path: { color: colors.cyanBright, fontFamily: fonts.oswaldMedium, fontSize: 12, letterSpacing: 0.5, lineHeight: 17 },
  inspectHead: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  levelRow: { gap: 1, paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: colors.hairlineDim },
  levelHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  levelName: { color: colors.textPrimary, fontFamily: fonts.oswaldMedium, fontSize: 11.5, letterSpacing: 1.2 },
  levelVolts: { color: colors.amberLabel, fontFamily: fonts.mono, fontSize: 10.5 },
  levelLine: { color: colors.textSub, fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17 },
  pairRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  arrow: { color: colors.amber, fontFamily: fonts.oswaldSemiBold, fontSize: 16 },
  pairText: { flex: 1, color: colors.textSecondary, fontFamily: fonts.barlowMedium, fontSize: 13 },
  bandStage: { justifyContent: 'center', paddingHorizontal: 10 },
  bandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  bandEnd: { alignItems: 'center', gap: 2, width: 72 },
  bandEndText: { color: colors.textSecondary, fontFamily: fonts.mono, fontSize: 10.5 },
  bandWrap: { flex: 1, gap: 5 },
  band: { height: 22, borderRadius: 11, backgroundColor: '#050609', borderWidth: 1, borderColor: '#1f2229', overflow: 'hidden' },
  bandOk: { position: 'absolute', top: 0, bottom: 0, backgroundColor: 'rgba(55,224,95,.22)', borderLeftWidth: 1, borderRightWidth: 1, borderColor: colors.green },
  bandMark: { position: 'absolute', top: -1, width: 5, height: 24, borderRadius: 2 },
  bandLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  bandText: { color: colors.textMuted, fontFamily: fonts.oswaldMedium, fontSize: 9.5, letterSpacing: 1 },
  bandVerdict: { fontFamily: fonts.oswaldMedium, fontSize: 10.5, letterSpacing: 0.8, textAlign: 'center' },
  listenRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 },
  listenEnd: { alignItems: 'center', width: 72 },
  listenSub: { color: colors.textMuted, fontFamily: fonts.barlowRegular, fontSize: 10 },
  listenSpl: { color: colors.amber, fontFamily: fonts.mono, fontSize: 12 },
  listenLine: { flex: 1, height: 26, marginRight: 12 },
  listenTrack: { position: 'absolute', top: 4, left: 0, right: 0, height: 2, backgroundColor: '#2a2e37' },
  listenRun: { height: 2, backgroundColor: colors.amber },
  listenMark: { position: 'absolute', top: 0, width: 10, height: 10, marginLeft: -5, borderRadius: 5, backgroundColor: colors.amber },
  listenStop: { position: 'absolute', top: 12, width: 36, marginLeft: -18, textAlign: 'center', color: colors.textMuted, fontFamily: fonts.mono, fontSize: 10 },
  step: { borderRadius: 10, borderWidth: 1, borderColor: colors.hairline, backgroundColor: '#101013', padding: 10, gap: 6, minHeight: 44 },
  stepOpen: { borderColor: '#2f4a5a', backgroundColor: '#0f1a22' },
  stepKey: { borderColor: 'rgba(255,198,77,.5)' },
  stepHead: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  stepN: { color: colors.amberLabel, fontFamily: fonts.mono, fontSize: 13 },
  stepTitle: { flex: 1, color: colors.textSecondary, fontFamily: fonts.barlowMedium, fontSize: 13.5 },
  stepWhy: { color: colors.textSub, fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17 },
});
