/**
 * VacuumTubeLabScreen — "Vacuum Tube Fundamentals" (owner 2026-07-29).
 * Single mission: HOW A TUBE AMPLIFIES BY CONTROLLING ELECTRON FLOW.
 *
 * RACK UNIT CONVERSION (APE_LAB_UX_PROPOSAL 2026-08-23, owner-approved):
 * each concept section is one RackUnit — the animated drawing PINS on the
 * stage glass (reading may scroll; operating may not), the old MeterBars
 * become live bezel cells, and the DragSliders ride the dock lane. The
 * sections are MODULES on the SHARED LAB NAVIGATION strip (kit/LabNavBar,
 * owner 2026-09-30: ⏮ / ‹ PREV / MODULE n / 9 ▾ / NEXT ›, FINISH › on VS,
 * CONTENTS from the readout); the rack appends "NEXT: <section> ›" to every
 * well. The ELECTRON VIEW toggle is a dock key on the sections that use it;
 * the Tube Reference library is a dock ACTION key (it navigates — it never
 * pretended to be a stage section again). Per-section RackUnits are
 * key-remounted so each section owns its state.
 *
 * VISUAL-FIRST LAUNCH: an interactive-animation lab — no audio playback;
 * stated on-screen. Every drawing is an ILLUSTRATIVE MODEL (schematic
 * cross-sections, a normalized tanh transfer curve) — never measured tube
 * data (§1.7), and each stage badges that on its faceplate strip.
 *
 * THE STAR (owner spec): the global ELECTRON VIEW toggle — Physical view
 * (glass, electrodes, filament glow) vs Electron view (blue cloud, flow
 * lines, the grid's field) — one switch connecting the outside of the tube
 * to what happens inside it.
 */
import { useEffect, useMemo, useState, type MutableRefObject, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { colors, fonts } from '../../../theme/tokens';
import type { RootStackParamList } from '../../../navigation/types';
// Screen Guide (owner 2026-10-31): the header ⓘ explains each module's screen.
import { ScreenGuideHost } from '../../../features/lab/screenGuide';
import { TUBE_END_GUIDE, TUBE_SCREEN_GUIDES, type TubeSectionId } from './tubeScreenGuides';
import { markLabVisit, useLabVisits, useLabVisitsUnreadable } from '../../../features/lab/labVisits';
import { LabEndScreen, useLabEndGuest } from '../kit/LabEndScreen';
import { LabHeader, LabNavBar, LabNavProvider, useLabNav } from '../kit/LabNavBar';
import { GuidedLessonSheet, getLabLesson } from '../../../features/lab/guidedLessons';
import { VizUnavailableCard, type CheckSpec } from '../foundations/bits';
import { GoalCheck, ModuleGoalProvider, useMetWhen } from '../meter/moduleGoal';
import { RackUnit } from '../rack/RackUnit';
import type { DockParam, LaneNudge } from '../rack/rackTypes';
import { GlassShape, useGlassSize, type GlassSize } from '../glassShape';
import { requireTubeViz, type TubeVizModule } from './skiaGate';
import { TUBE_INK } from './tubeInks';
import { CUTOFF_WORDS, GRID_CUTOFF, gridState, plateCurrentFrac } from './gridModel';
import { useEntitlement } from '../../../features/commercial/EntitlementProvider';
import { safeGoBack } from '../../../lib/safeGoBack';
import { LabUnderstandingBlock } from '../../../components/LabUnderstandingBlock';
import { useLabClearedUnits, useLabCompletionUnreadable } from '../../../features/lab/labCompletion';
import { UNDERSTANDING_UNIT, understandingFor } from '../../../features/lab/understanding';
import type { LabEndUnit } from '../kit/labEnd';
import { biasZone } from './biasCurve';
import { plateCurrentShare } from './flowModel';

// ── Screen-owned data (no Skia dependency) ──────────────────────────────────

type TubePart = 'envelope' | 'heater' | 'cathode' | 'grid' | 'screen' | 'suppressor' | 'plate' | 'vacuum';

// BUILD ORDER (owner 2026-08-10): the chips march in the order a tube is
// conceptually assembled — container → heat → emitter → collector (a working
// DIODE), then each grid in the order history added them (triode → tetrode →
// pentode). The live physics readout follows the SAME order, so "what's needed
// next" is always the leftmost missing chip.
const PARTS: { key: TubePart; label: string; note: string; pentodeOnly?: boolean }[] = [
  { key: 'envelope', label: 'GLASS', note: 'Step 1 — the container. The glass envelope seals the vacuum in and the air out. Break the seal and the tube dies: air ruins the cathode and burns out the hot heater.' },
  { key: 'vacuum', label: 'VACUUM', note: 'The empty space inside the glass. With no air molecules in the way, electrons fly freely from cathode to plate. Without a vacuum, the tube can’t work.' },
  { key: 'heater', label: 'HEATER', note: 'Step 2 — the heat. A resistance wire that glows to warm the cathode. It is the reason tubes need warm-up time (and why they glow).' },
  { key: 'cathode', label: 'CATHODE', note: 'Step 3 — the electron source: in most tubes, a coated sleeve around the heater that BOILS OFF electrons when hot (thermionic emission).' },
  { key: 'plate', label: 'PLATE', note: 'Step 4 — the collector. The plate (anode), held at high positive voltage, attracts the electron stream — with just these parts you have a working DIODE.' },
  { key: 'grid', label: 'CONTROL GRID', note: 'Step 5 — the valve (TRIODE). A sparse spiral of wire. Its small negative voltage controls the whole electron stream, and that is how a tube amplifies.' },
  { key: 'screen', label: 'SCREEN GRID', note: 'Step 6 — the accelerator (TETRODE). A second, positive grid that pulls electrons along and shields the control grid from the plate. The stream moves faster, and the gain is higher and more stable.', pentodeOnly: true },
  { key: 'suppressor', label: 'SUPPRESSOR', note: 'Step 7 — the cleanup (PENTODE). A third grid near the plate that pushes secondary electrons (knocked off the plate) back where they belong.', pentodeOnly: true },
];

// LIVE PHYSICS READOUT (owner 2026-08-10): hiding a part changes what the
// electrons DO in the drawing — this line names the consequence of the FIRST
// missing part in BUILD ORDER (= the leftmost dim chip), so the suggested
// next step always matches the button row, left to right.
const PHYSICS: Partial<Record<TubePart, string>> = {
  envelope: 'NO GLASS — the seal is broken and air floods in (gray dots), so the VACUUM is gone too. Electrons can’t cross the air: they hit gas molecules and scatter.',
  vacuum: 'NO VACUUM — the bottle is sealed but still full of air (gray dots). Air blocks the path: any electron that leaves the cathode hits gas molecules and scatters. Pump the air out.',
  heater: 'NO HEATER — no heat, and nothing can boil electrons out of the cathode. No emission, no current.',
  cathode: 'NO CATHODE — the heater glows, but there is no coated emitter surface to boil electrons from. No emission.',
  plate: 'NO PLATE — nothing pulls the electrons across. They drift out, stall, and fall back into a cloud around the cathode (the space charge).',
  grid: 'NO CONTROL GRID — the flow runs WIDE OPEN. Full current, but nothing can shape it to follow a signal.',
  screen: 'NO SCREEN GRID — a triode again: the plate still pulls the electrons across, but its pull reaches back to the control grid and limits gain. The screen grid shields the control grid from the plate.',
  suppressor: 'NO SUPPRESSOR — electrons strike the plate hard enough to knock SECONDARY ELECTRONS loose (shown in red in ⚡ E-VIEW). They escape backward toward the screen grid, which takes away some of the plate current.',
};

const FLOW_STAGES: { until: number; text: string }[] = [
  { until: 0.15, text: '1 · Cold: nothing moves. A tube does nothing until the heater warms up.' },
  { until: 0.35, text: '2 · The heater glows, warming the cathode sleeve around it.' },
  // Stage 4 fires at the SAME heat the meter/viz start conducting (fix
  // 2026-08-31: the caption said "electrons begin streaming" while PLATE I
  // read 0% and the drawn cloud stood still).
  { until: 0.7, text: '3 · The hot cathode starts boiling off electrons — the plate collects a trickle too small to read.' },
  { until: 0.85, text: '4 · Emission climbs steeply — the stream to the positive plate grows big enough to read.' },
  { until: 1.01, text: '5 · Steady current flows from cathode to plate. The tube is warm and ready to amplify.' },
];

// The old 8-tube "Classics" teaser was RETIRED 2026-08-09 — replaced by the
// full 40-card Tube Reference library, now the dock's green-key ACTION
// (rack conversion 2026-08-23: it navigates; it is not a stage section).

// ── Shared bits ─────────────────────────────────────────────────────────────

const DIM = '#7a7f8a';

type SectionProps = {
  viz: TubeVizModule | null;
  focused: boolean;
  electron: boolean;
  onToggleElectron: () => void;
  help: (k?: string) => void;
  openReference: () => void;
  title: string;
  blurb: string;
};

/** The shared dock tail: ⚡ ELECTRON VIEW toggle (sections that use it) + the
 *  Tube Reference ACTION key (navigation — never a stage section). */
function tailParams(p: SectionProps, usesElectron: boolean): DockParam[] {
  const out: DockParam[] = [];
  if (usesElectron) {
    out.push({
      kind: 'toggle',
      id: 'eview',
      label: '⚡ E-VIEW',
      value: p.electron,
      onToggle: p.onToggleElectron,
      helpKey: 'electron_view',
    });
  }
  // leavesFull (hunt 13): in full screen the rack steps out of full screen
  // first, so the Tube Reference never opens UNDER the full-screen Modal.
  out.push({ kind: 'action', id: 'tuberef', label: 'TUBE REF ›', onPress: p.openReference, leavesFull: true });
  return out;
}

/** Stage renderer with the honest no-Skia fallback centered in the glass.
 *  FULL SCREEN (full-screen build 2026-09-30, hard rule D35): every tube
 *  drawing is laid out in glass points and painted through a Group scaled by
 *  StageTextScale (tube/viz.tsx), so the full-screen box keeps the glass's
 *  shape (GlassShape, one `glass` ref per section) and each zoom step is the
 *  glass drawing, larger — bottle, electrodes, electrons, waves, glows. */
function stageGlass(
  viz: TubeVizModule | null,
  glass: MutableRefObject<GlassSize | null>,
  draw: (viz: TubeVizModule, w: number, h: number) => ReactNode,
): (w: number, h: number) => ReactNode {
  return (w, h) => (
    <GlassShape w={w} h={h} glass={glass}>
      {viz ? (
        draw(viz, w, h)
      ) : (
        <View style={{ width: w, height: h, justifyContent: 'center', padding: 14 }}>
          <VizUnavailableCard />
        </View>
      )}
    </GlassShape>
  );
}

/** Common well tail: title + blurb up top, guided-lesson entry + the no-audio
 *  notice at the bottom (owner 2026-08-19: notices at the bottom). The rack
 *  appends the shared "NEXT: <section> ›" / FINISH under this (LabNavProvider). */
function SectionWell({ title, blurb, help, children }: { title: string; blurb: string; help: (k?: string) => void; children?: ReactNode }) {
  return (
    <>
      <Text style={styles.sectionTitle}>{title}</Text>
      <Text style={styles.body}>{blurb}</Text>
      {children}
      {/* Guided-lesson entry lives at the BOTTOM (owner 2026-07-29, LabShell v2). */}
      <Pressable
        style={styles.lessonRow}
        onPress={() => help(undefined)}
        accessibilityRole="button"
        accessibilityLabel="Open the guided lesson"
      >
        {/* TB-01 (owner 2026-11-15: "build waves 1 thru 3"): visible help, not
            long-press. A tray's own ⓘ opens that control's entry. */}
        <Text style={styles.lessonRowText}>{TUBE_LESSON_ROW}</Text>
      </Pressable>
      <Text style={styles.futureNote}>🔈 This lab teaches visually — no audio playback.</Text>
    </>
  );
}

const pct = (v: number) => `${Math.round(v * 100)}%`;

/** The well's guided-lesson row (TB-01): a tap here, or the ⓘ in an open tray. */
export const TUBE_LESSON_ROW = 'ⓘ GUIDED LESSON · tap here, or the ⓘ in an open tray, for help with a control';

/** Module 1's one opening line (TB-04): what a tube is, then one instruction. */
export const TUBE_INSIDE_BLURB =
  'A tube is a valve for electrons: a tiny voltage controls a big flow. Open PARTS and tap a part to take it out and see what stops working.';

/** Removing the control grid, said big (TB-05): the module's payoff. */
export const NO_GRID_RESULT = 'With no grid, nothing controls the flow, so the tube can’t amplify';
/** Where the way on is (the rack's own NEXT: ELECTRON FLOW ›), never a second link. */
export const NO_GRID_NEXT_TRAY = 'Next, warm the tube up: tap ✕ to close this tray, then tap NEXT: ELECTRON FLOW.';
export const NO_GRID_NEXT_WELL = 'Next, warm the tube up: tap NEXT: ELECTRON FLOW below.';

// ── 1 · What's inside ───────────────────────────────────────────────────────

const ALL_PART_KEYS: TubePart[] = PARTS.map((p) => p.key);

function InsideSection(p: SectionProps) {
  // Show/hide toggles (owner 2026-08-10): every chip switches its part's view
  // in the drawing; HIDE ALL leaves only the glass. The last-tapped part still
  // glows (when visible) and drives the explainer note.
  const [visible, setVisible] = useState<TubePart[]>(ALL_PART_KEYS);
  const [lastTouched, setLastTouched] = useState<TubePart | null>(null);
  // The section counts once every part has been tapped (its blurb: "tap each
  // piece to learn its job") — owner's decision 1, phase 3: done = work done.
  const [touched, setTouched] = useState<ReadonlySet<TubePart>>(() => new Set());
  useMetWhen(touched.size >= PARTS.length);
  const allOn = visible.length === ALL_PART_KEYS.length;
  const sel = PARTS.find((part) => part.key === lastTouched) ?? null;
  const togglePart = (key: TubePart) => {
    setVisible((v) => {
      const has = v.includes(key);
      let next = has ? v.filter((x) => x !== key) : [...v, key];
      // PHYSICAL COUPLING (owner 2026-08-10): states must stay possible.
      //  · Remove the GLASS → the seal is broken, so the VACUUM goes with it.
      //  · Re-adding the GLASS alone does NOT restore the vacuum — the bottle
      //    is back but still full of air until you pump it down (tap VACUUM).
      //  · Adding the VACUUM needs a bottle to hold it → brings GLASS along.
      if (key === 'envelope' && has) next = next.filter((x) => x !== 'vacuum');
      if (key === 'vacuum' && !has && !next.includes('envelope')) next = [...next, 'envelope'];
      return next;
    });
    setLastTouched(key);
    setTouched((t) => (t.has(key) ? t : new Set([...t, key])));
  };
  const toggleAll = () => {
    // HIDE ALL = glass only (owner 2026-08-10); SHOW ALL restores everything.
    setVisible(allOn ? ['envelope'] : ALL_PART_KEYS);
    setLastTouched(null);
  };
  const highlight = lastTouched && visible.includes(lastTouched) ? lastTouched : null;
  const firstMissing = PARTS.find((part) => !visible.includes(part.key) && PHYSICS[part.key]);
  const physics = firstMissing
    ? `${PHYSICS[firstMissing.key]}  ▸ Tap ${firstMissing.label} to add it back.`
    : null;
  // TB-05: the control grid out is the module's payoff, said in large type.
  // Shown in the open tray AND in the well (the tray covers the well); the
  // one way on is the rack's own NEXT: ELECTRON FLOW ›, named, never a
  // second link (checker fix, 2026-11-15).
  const noGrid = firstMissing?.key === 'grid';
  const noGridResult = (where: 'tray' | 'well') => (
    <View style={{ gap: 6 }}>
      <Text style={styles.bigResult} accessibilityRole="header">{NO_GRID_RESULT}</Text>
      <Text style={styles.readout}>{`▸ Tap CONTROL GRID to add it back. ${where === 'tray' ? NO_GRID_NEXT_TRAY : NO_GRID_NEXT_WELL}`}</Text>
    </View>
  );

  // Bezel physics state — mirrors the drawing's own rules (viz.tsx): emission
  // needs heater+cathode; air kills transit; no plate = no pull; G1 meters it.
  const emitting = visible.includes('heater') && visible.includes('cathode');
  const airInside = !visible.includes('envelope') || !visible.includes('vacuum');
  const flowing = emitting && !airInside && visible.includes('plate');
  const current = !flowing ? 'NONE' : visible.includes('grid') ? 'METERED' : 'WIDE OPEN';
  const glass = useGlassSize();

  const params: DockParam[] = [
    {
      kind: 'group',
      id: 'parts',
      label: 'PARTS',
      // "Start here" on the key until a part is tapped (TB-04), then the count.
      valueLabel: touched.size === 0 ? 'START HERE' : `${visible.length}/${ALL_PART_KEYS.length}`,
      helpKey: 'cutaway',
      // Part chips carry the reference-card INK CODE (owner 2026-08-10): each
      // chip is the same color as its element in the drawing AND on the Tube
      // Reference cards — the chip row doubles as the color key. Lit chip =
      // part shown; dim chip = part hidden. Group tray = always sticky: toggle
      // parts while the glass reacts (the lesson).
      render: () => (
        <View style={{ gap: 10 }}>
          <View style={styles.chipRow}>
            <Pressable
              style={[styles.partChip, styles.allChip]}
              onPress={toggleAll}
              accessibilityRole="button"
              accessibilityLabel={allOn ? 'Hide all parts — show only the glass' : 'Show all parts'}
            >
              <Text style={[styles.partChipText, styles.allChipText]}>{allOn ? 'HIDE ALL' : 'SHOW ALL'}</Text>
            </Pressable>
            {PARTS.map((part) => {
              const ink = TUBE_INK[part.key];
              const on = visible.includes(part.key);
              return (
                <Pressable
                  key={part.key}
                  style={[styles.partChip, { borderColor: on ? ink : `${ink}40` }, on && { backgroundColor: `${ink}1f` }]}
                  onPress={() => togglePart(part.key)}
                  onLongPress={() => p.help('cutaway')}
                  delayLongPress={350}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  aria-pressed={on}
                  accessibilityLabel={`${part.label} — ${on ? 'shown, tap to hide' : 'hidden, tap to show'}`}
                >
                  <Text style={[styles.partChipText, { color: ink }, !on && { opacity: 0.38 }]}>{part.label}</Text>
                </Pressable>
              );
            })}
          </View>
          {/* Checker fix (TB-05): the tray stays open while parts are toggled
              and covers the well, so the "No grid" result shows here too. */}
          {noGrid ? noGridResult('tray') : physics ? <Text style={styles.readout}>{physics}</Text> : null}
        </View>
      ),
    },
    ...tailParams(p, true),
  ];

  return (
    <RackUnit
      initialParam="parts"
      params={params}
      onHelp={p.help}
      stage={{
        size: 'L',
        fullScreen: true, // full-screen build 2026-09-30: ⤢ FULL SCREEN, PARTS tray and E-VIEW ride inside
        // S3's plain model note (phase 3, owner decision 3), not an all-caps badge.
        modelNote: 'A drawn cross-section, not measured tube data.',
        onGuide: () => p.help('cutaway'),
        bezel: [
          { k: 'PARTS', v: `${visible.length}/${ALL_PART_KEYS.length}`, helpKey: 'cutaway' },
          { k: 'EMISSION', v: emitting ? 'ON' : 'OFF', tint: emitting ? undefined : DIM, helpKey: 'cutaway', caption: 'electrons out' },
          { k: 'CURRENT', v: current, tint: flowing ? '#5bff85' : DIM, flex: 1.3, helpKey: 'cutaway' },
        ],
        render: stageGlass(p.viz, glass, (viz, w, h) => (
          <CutawayViz viz={viz} width={w} height={h} kind="pentode" highlight={highlight} electron={p.electron} running={p.focused} visible={visible} />
        )),
      }}
    >
      <SectionWell title={p.title} blurb={p.blurb} help={p.help}>
        {/* TB-05 (owner 2026-11-15: "build waves 1 thru 3"): taking out the
            control grid is the module's payoff, so it reads in large type with
            the way on; every other missing part keeps its plain line. */}
        {noGrid ? noGridResult('well') : physics ? <Text style={styles.readout}>{physics}</Text> : null}
        <Text style={styles.caption}>
          {sel
            ? `${sel.note}${visible.includes(sel.key) ? '' : '  (Hidden — tap its chip again to bring it back.)'}`
            : // TB-04: the second instruction that disagreed with the blurb is gone;
              // what is left adds only what the blurb does not say.
              'Turn on ⚡ E-VIEW to watch what the electrons do when a part is hidden. Each part wears the same color it has on the Tube Reference cards.'}
        </Text>
      </SectionWell>
    </RackUnit>
  );
}
function CutawayViz({ viz, width, height, kind, highlight, electron, running, secondary, visible }: { viz: TubeVizModule; width: number; height: number; kind: 'triode' | 'tetrode' | 'pentode'; highlight: TubePart | null; electron: boolean; running: boolean; secondary?: boolean; visible?: TubePart[] }) {
  const phase = viz.usePhaseClock(running, 0.6);
  return <viz.TubeCutawayView phase={phase} width={width} height={height} kind={kind} highlight={highlight} electronView={electron} showSecondary={secondary} visible={visible} />;
}

// ── 2 · Electron flow (warm-up) ─────────────────────────────────────────────

function FlowSection(p: SectionProps) {
  const [heat, setHeat] = useState(0);
  const stage = FLOW_STAGES.find((s) => heat < s.until) ?? FLOW_STAGES[4];
  const stageNum = FLOW_STAGES.indexOf(stage) + 1;
  // The section counts once the tube is warmed up to steady current (stage 5).
  useMetWhen(stageNum === FLOW_STAGES.length);
  const current = plateCurrentShare(heat);
  const heatWord = (v: number) => (v < 0.15 ? 'cold' : v < 0.7 ? 'warming…' : 'conducting');
  const glass = useGlassSize();

  const params: DockParam[] = [
    {
      kind: 'fader',
      id: 'warmup',
      label: 'WARM-UP',
      value: heat,
      onChange: setHeat,
      format: (v) => `${pct(v)} · ${heatWord(v)}`,
      formatShort: (v) => pct(v),
      helpKey: 'warm_up',
    },
    ...tailParams(p, false),
  ];

  return (
    <RackUnit
      initialParam="warmup"
      params={params}
      onHelp={p.help}
      stage={{
        size: 'L',
        fullScreen: true, // full-screen build 2026-09-30: ⤢ FULL SCREEN with the WARM-UP lane docked inside
        modelNote: 'The warm-up drawn slowly; real electrons are invisible and countless.',
        onGuide: () => p.help('warm_up'),
        bezel: [
          { k: 'HEAT', v: pct(heat), helpKey: 'warm_up' },
          { k: 'STAGE', v: `${stageNum}/5`, helpKey: 'warm_up' },
          { k: 'PLATE I', v: pct(current), tint: current > 0 ? '#5bff85' : DIM, helpKey: 'warm_up', caption: 'plate current' },
        ],
        render: stageGlass(p.viz, glass, (viz, w, h) => <FlowViz viz={viz} width={w} height={h} heat={heat} running={p.focused} />),
      }}
    >
      <SectionWell title={p.title} blurb={p.blurb} help={p.help}>
        <Text style={styles.readout}>{stage.text}</Text>
        <Text style={styles.caption}>
          The vacuum matters because electrons can only fly freely when there is NOTHING in the way.
          The heat matters too: without it, the cathode gives off no electrons, so there is no sound.
          That is why tube gear has to warm up.
        </Text>
      </SectionWell>
    </RackUnit>
  );
}
function FlowViz({ viz, width, height, heat, running }: { viz: TubeVizModule; width: number; height: number; heat: number; running: boolean }) {
  const phase = viz.usePhaseClock(running, 0.55);
  return <viz.ElectronFlowView phase={phase} width={width} height={height} heat01={heat} />;
}

// ── 3 · The control grid ────────────────────────────────────────────────────

const GRID_CHECK: CheckSpec = {
  question: 'The control grid sits between cathode and plate. How does it control the LARGE plate current?',
  options: [
    'It physically blocks electrons like a shutter',
    'Its small negative voltage pushes the stream back',
    'It heats up and emits extra electrons',
  ],
  correctIdx: 1,
  why: {
    0: 'The grid is an open mesh; electrons could pass straight through. Turn on ⚡ E-VIEW, slide GRID V and watch the field arrows.',
    2: 'Only the heated cathode gives off electrons. The grid works by its voltage.',
  },
  reveal:
    'The grid is a sparse spiral — most electrons could fly right through the gaps. What stops them is its FIELD: a small negative voltage repels the (negative) electrons back toward the cathode. Change that voltage slightly and the whole stream grows or shrinks. A tiny voltage controlling a large current IS amplification.',
  wrongHint: 'Slide the GRID V fader and watch — do the grid wires move, or does something invisible change?',
};

/** GRID V's lane ends, in words (TB-02): tap = one 5 % step, hold = that end. */
export function gridNudges(set: (next: number | ((prev: number) => number)) => void): LaneNudge[] {
  // A functional update, so two quick taps move two steps (checker note).
  const step = (d: number) => set((prev) => Math.max(0, Math.min(1, Math.round((prev + d) * 100) / 100)));
  return [
    { label: '◂ CLOSES', onPress: () => step(-0.05), onLongPress: () => set(0), a11y: 'Close the grid by 5 percent, which makes it more negative. Hold to close it fully' },
    { label: 'OPENS ▸', onPress: () => step(0.05), onLongPress: () => set(1), a11y: 'Open the grid by 5 percent, which makes it less negative. Hold to open it fully' },
  ];
}

function GridSection(p: SectionProps) {
  const [v, setV] = useState(0.5);
  // At cutoff the readout says "cut off — no current flows" (owner hold #10,
  // 2026-10-14), and PLATE I and the electrons both read zero there.
  const plateI = plateCurrentFrac(v);
  const glass = useGlassSize();

  const params: DockParam[] = [
    {
      kind: 'fader',
      id: 'gridv',
      label: 'GRID V',
      value: v,
      onChange: setV,
      // Percentage first (slider pass 2026-10-14): the word alone sat still
      // over 70 % of the travel, so the lane looked dead. TB-02 (owner
      // 2026-11-15: "build waves 1 thru 3"): the % now says what it measures,
      // OPEN, so a low number reads as "closed", and the lane's ends read in
      // words (◂ CLOSES / OPENS ▸) instead of − / +. Same lane, same model.
      // The state words are the bezel's own (PARTIAL / FULL FLOW); at cutoff the
      // owner's words (hold #10) stand. Short enough to show whole at 390
      // (SH-27 checker fix, owner 2026-11-15: "build waves 1 thru 3").
      format: (x) => (x <= GRID_CUTOFF ? `${pct(x)} · ${CUTOFF_WORDS}` : `${pct(x)} open · ${gridState(x).toLowerCase()}`),
      formatShort: (x) => pct(x),
      nudges: gridNudges(setV),
      helpKey: 'grid_voltage',
    },
    ...tailParams(p, true),
  ];

  return (
    <RackUnit
      initialParam="gridv"
      params={params}
      onHelp={p.help}
      stage={{
        size: 'L',
        fullScreen: true, // full-screen build 2026-09-30: ⤢ FULL SCREEN with the GRID V lane and E-VIEW docked inside
        modelNote: '⚡ E-VIEW adds the grid’s field lines. The current is drawn to show the idea, not measured.',
        onGuide: () => p.help('grid_voltage'),
        bezel: [
          { k: 'GRID', v: gridState(v), flex: 1.2, helpKey: 'grid_voltage' },
          { k: 'PLATE I', v: pct(plateI), tint: plateI === 0 ? colors.textSub : plateI > 0.85 ? '#ffd76b' : '#5bff85', helpKey: 'grid_voltage', caption: 'plate current' },
        ],
        render: stageGlass(p.viz, glass, (viz, w, h) => (
          <GridViz viz={viz} width={w} height={h} cond={v} flow={plateI} electron={p.electron} running={p.focused} />
        )),
      }}
    >
      <SectionWell title={p.title} blurb={p.blurb} help={p.help}>
        <Text style={styles.caption}>
          A very small voltage change at the grid controls a much larger current through the tube.
          That is why vacuum tubes changed the world. Slide the GRID V fader and watch the
          current change.
        </Text>
        <GoalCheck spec={GRID_CHECK} />
      </SectionWell>
    </RackUnit>
  );
}
function GridViz({ viz, width, height, cond, flow, electron, running }: { viz: TubeVizModule; width: number; height: number; cond: number; flow: number; electron: boolean; running: boolean }) {
  const phase = viz.usePhaseClock(running, 0.6);
  return <viz.GridControlView phase={phase} width={width} height={height} cond={cond} flow={flow} electronView={electron} />;
}

// ── 4 · Amplification ───────────────────────────────────────────────────────

/** The section's own check (phase 3, 2026-11-14): a reading section needs a
 *  task to count, and this is the one idea it teaches. */
const AMPLIFY_CHECK: CheckSpec = {
  question: 'Your signal wiggles the GRID a little. What leaves the PLATE?',
  options: ['A bigger copy, flipped upside down', 'The same small wiggle, unchanged', 'A smaller copy, the same way up'],
  correctIdx: 0,
  why: {
    1: 'The grid only gates the big cathode-to-plate stream. Compare the wave going in with the wave coming out.',
    2: 'The plate stream is the large one. Look at how tall the wave on the right is next to the one on the left.',
  },
  reveal:
    'A small grid wiggle opens and chokes the much larger cathode-to-plate current, so the plate carries a bigger copy of your signal, inverted: a more positive grid means more current, and more current pulls the plate voltage down.',
  wrongHint: 'Follow the colors: blue goes in at the grid, amber comes out of the plate.',
};

function AmplifySection(p: SectionProps) {
  const glass = useGlassSize();
  return (
    <RackUnit
      initialParam="none"
      params={tailParams(p, false)}
      onHelp={p.help}
      stage={{
        size: 'L',
        fullScreen: true, // full-screen build 2026-09-30: ⤢ FULL SCREEN
        modelNote: 'Gain drawn at about ×7; the output is inverted, as in a real tube.',
        onGuide: () => p.help('amplification'),
        bezel: [
          { k: 'GAIN', v: '~×7', helpKey: 'amplification' },
          { k: 'IN', v: 'GRID', tint: TUBE_INK.grid, helpKey: 'amplification' },
          { k: 'OUT', v: 'PLATE', tint: TUBE_INK.plate, helpKey: 'amplification' },
        ],
        render: stageGlass(p.viz, glass, (viz, w, h) => <AmplifyViz viz={viz} width={w} height={h} running={p.focused} />),
      }}
    >
      <SectionWell title={p.title} blurb={p.blurb} help={p.help}>
        <Text style={styles.caption}>
          Follow the color code: the small BLUE wave rides the blue wire INTO THE GRID — watch the
          grid dots swell in time with it. Inside the glass, the much larger electron stream
          from cathode to plate follows the same rhythm: when the grid swings up, more electrons flow,
          and when it swings down, fewer do. The AMBER wire carries the result out of the PLATE.
        </Text>
        <Text style={styles.caption}>
          That plate current, pulled through a resistor, becomes a LARGE copy of the input — flipped
          upside down: a MORE POSITIVE grid means MORE current, and more current means the plate voltage DROPS.
          Most tube mic preamps, guitar amps, compressors and broadcast consoles are built from stages
          like this one, plus other kinds, such as the cathode follower (a stage that does not flip the signal).
        </Text>
        <GoalCheck spec={AMPLIFY_CHECK} />
      </SectionWell>
    </RackUnit>
  );
}
function AmplifyViz({ viz, width, height, running }: { viz: TubeVizModule; width: number; height: number; running: boolean }) {
  const phase = viz.usePhaseClock(running, 0.6);
  return <viz.AmplifyView phase={phase} width={width} height={height} />;
}

// ── 5 · Why high voltage ────────────────────────────────────────────────────

function HighVoltSection(p: SectionProps) {
  const [highB, setHighB] = useState(false);
  // The section counts once the high-voltage supply (B+) has been switched in.
  useMetWhen(highB);
  const glass = useGlassSize();

  const params: DockParam[] = [
    {
      kind: 'options',
      id: 'supply',
      label: 'SUPPLY',
      valueLabel: highB ? 'B+' : 'SMALL',
      options: [
        { id: 'small', label: 'SMALL SUPPLY', blurb: 'A modest plate voltage: the field is weak, so few electrons cross and little current flows.' },
        { id: 'high', label: 'HIGH-VOLTAGE SUPPLY (B+)', blurb: 'Hundreds of volts on the plate, as in real tube gear. A strong field sweeps the electron cloud across, for full current and full gain.' },
      ],
      selectedId: highB ? 'high' : 'small',
      onSelect: (id) => setHighB(id === 'high'),
      sticky: true, // A/B the attraction while the glass reacts — the lesson
      helpKey: 'high_voltage',
    },
    ...tailParams(p, false),
  ];

  return (
    <RackUnit
      initialParam="supply"
      params={params}
      onHelp={p.help}
      stage={{
        size: 'L',
        fullScreen: true, // full-screen build 2026-09-30: ⤢ FULL SCREEN with the SUPPLY tray inside
        modelNote: 'Attraction drawn as arrow length and electron count, not measured.',
        onGuide: () => p.help('high_voltage'),
        bezel: [
          { k: 'SUPPLY', v: highB ? 'B+ HIGH' : 'SMALL', helpKey: 'high_voltage' },
          { k: 'PULL', v: highB ? 'STRONG' : 'WEAK', tint: highB ? '#5bff85' : DIM, helpKey: 'high_voltage' },
          { k: 'STREAM', v: highB ? 'DENSE' : 'SPARSE', tint: highB ? '#5bff85' : DIM, helpKey: 'high_voltage' },
        ],
        render: stageGlass(p.viz, glass, (viz, w, h) => <HvViz viz={viz} width={w} height={h} highB={highB} running={p.focused} />),
      }}
    >
      <SectionWell title={p.title} blurb={p.blurb} help={p.help}>
        <Text style={styles.caption}>
          {highB
            ? 'A high-voltage plate pulls HARD, so the electron stream is dense and fast, with room for a big signal to swing. This is why tube circuits run at hundreds of volts — the “B+” supply.'
            : 'With a small supply the plate barely attracts the electrons, so few of them cross, and they cross slowly. There is too little current and no headroom (room for a big signal to swing).'}
        </Text>
        {/* ⛔ "DESERVES RESPECT" IS A EUPHEMISM FOR A CHARGE THAT KILLS.
            The Tube REFERENCE screens say "lethal" plainly; this is the screen
            that actually teaches the high-voltage procedure, and it was the
            softer of the two. Say it the same way in both places. */}
        <Text style={styles.caption}>
          This is also why a tube chassis is dangerous to open. The B+ supply runs at
          hundreds of volts, and the filter capacitors HOLD that charge long after the amplifier
          is switched off and unplugged — it is enough to kill. Only a qualified technician should
          service, measure or bias anything inside a tube chassis.
        </Text>
      </SectionWell>
    </RackUnit>
  );
}
function HvViz({ viz, width, height, highB, running }: { viz: TubeVizModule; width: number; height: number; highB: boolean; running: boolean }) {
  const phase = viz.usePhaseClock(running, 0.6);
  return <viz.HighVoltageView phase={phase} width={width} height={height} highB={highB} />;
}

// ── 6 · Tube types ──────────────────────────────────────────────────────────

// Each type's NEWEST element GLOWS in its card ink in the drawing (owner
// 2026-08-10: visual differentiation) and the text is structured so the three
// stack as a story: grids · what the new grid adds · the cost · the fix.
const TYPES: {
  kind: 'triode' | 'tetrode' | 'pentode';
  label: string;
  grids: string;
  newPart: TubePart;
  newShort: string;
  adds: string;
  strength: string;
  weakness: string;
}[] = [
  {
    kind: 'triode',
    label: 'TRIODE',
    grids: '1 GRID',
    newPart: 'grid',
    newShort: 'G1 CONTROL',
    adds: 'THE CONTROL GRID (blue, glowing) — the valve itself. Three elements total: cathode, grid, plate.',
    strength: 'Simple, warm, linear — the classic preamp tube (both halves of a 12AX7 are triodes).',
    weakness: 'The plate’s field reaches back through that single grid, which limits the gain and how well the tube handles high frequencies.',
  },
  {
    kind: 'tetrode',
    label: 'TETRODE',
    grids: '2 GRIDS',
    newPart: 'screen',
    newShort: 'G2 SCREEN',
    adds: 'THE SCREEN GRID (purple, glowing) — a second, POSITIVE grid between control grid and plate.',
    strength: 'The screen grid shields the control grid from the plate and speeds up the stream, for much higher gain and better handling of high frequencies.',
    weakness: 'This brings a new problem, drawn in red in ⚡ E-VIEW: electrons hit the plate hard enough to knock SECONDARY electrons loose, and the positive screen steals them, so some plate current is lost.',
  },
  {
    kind: 'pentode',
    label: 'PENTODE',
    grids: '3 GRIDS',
    newPart: 'suppressor',
    newShort: 'G3 SUPPR',
    adds: 'THE SUPPRESSOR GRID (gold, glowing) — a third grid right beside the plate.',
    strength: 'The suppressor grid turns the secondary electrons around (turn on ⚡ E-VIEW and watch the red dots go back to the plate). High gain, high power, well-behaved — the classic output tube (EL34, EL84).',
    weakness: 'It costs more and is more complex, with five elements in the bottle. For a clean, warm sound from a small signal, the simple triode is still the classic preamp choice.',
  },
];

function TypesSection(p: SectionProps) {
  const [idx, setIdx] = useState(0);
  const t = TYPES[idx];
  // The section counts once all three types have been looked at.
  const [seenTypes, setSeenTypes] = useState<ReadonlySet<number>>(() => new Set([0]));
  useEffect(() => setSeenTypes((v) => (v.has(idx) ? v : new Set([...v, idx]))), [idx]);
  useMetWhen(seenTypes.size >= TYPES.length);
  const ink = TUBE_INK[t.newPart];
  const glass = useGlassSize();

  const params: DockParam[] = [
    {
      kind: 'options',
      id: 'type',
      label: 'TYPE',
      valueLabel: t.label,
      // Each type's `strength` line doubles as the tray blurb — what this many
      // grids buys you, readable while the cutaway rebuilds.
      options: TYPES.map((ty) => ({ id: ty.kind, label: `${ty.label} · ${ty.grids}`, blurb: ty.strength })),
      selectedId: t.kind,
      onSelect: (id) => {
        const i = TYPES.findIndex((ty) => ty.kind === id);
        if (i >= 0) setIdx(i);
      },
      sticky: true, // step triode → tetrode → pentode while the glass reacts
      helpKey: 'tube_types',
    },
    ...tailParams(p, true),
  ];

  return (
    <RackUnit
      initialParam="type"
      params={params}
      onHelp={p.help}
      stage={{
        size: 'L',
        fullScreen: true, // full-screen build 2026-09-30: ⤢ FULL SCREEN with the TYPE tray and E-VIEW inside
        modelNote: 'The newest grid glows; in ⚡ E-VIEW, red dots are secondary electrons.',
        onGuide: () => p.help('tube_types'),
        bezel: [
          { k: 'TYPE', v: t.label, helpKey: 'tube_types' },
          { k: 'GRIDS', v: t.grids, helpKey: 'tube_types' },
          { k: 'NEW', v: t.newShort, tint: ink, flex: 1.3, helpKey: 'tube_types' },
        ],
        render: stageGlass(p.viz, glass, (viz, w, h) => (
          <CutawayViz viz={viz} width={w} height={h} kind={t.kind} highlight={t.newPart} electron={p.electron} running={p.focused} secondary={idx > 0} />
        )),
      }}
    >
      <SectionWell title={p.title} blurb={p.blurb} help={p.help}>
        <Text style={[styles.readout, { color: ink }]}>ADDS: {t.adds}</Text>
        <Text style={styles.caption}>{t.strength}</Text>
        <Text style={styles.caption}>{t.weakness}</Text>
      </SectionWell>
    </RackUnit>
  );
}

// ── 7 · Bias ────────────────────────────────────────────────────────────────

const BIAS_CHECK: CheckSpec = {
  question: 'A tube biased FAR too negative sits in cutoff. What happens to the signal?',
  options: [
    'It gets cleaner, because the tube rests',
    'Part or all of the wave is shut off',
    'It gets louder, because the tube works harder',
  ],
  correctIdx: 1,
  why: {
    0: 'Slide BIAS far left and look at the output wave: almost all of it is gone.',
    2: 'In cutoff the tube passes less, not more. Watch ZONE as you slide BIAS.',
  },
  reveal:
    'Bias sets WHERE on the transfer curve the tube idles. If it is too negative, the stream is shut off for much of the swing, so part of the wave (or all of it) is lost. Correct bias parks the idle point mid-curve so the whole swing stays on the straight part. If the bias is too positive, the top of the swing flattens in saturation instead.',
  wrongHint: 'Slide the BIAS fader to the far left and watch the output wave on the right of the display.',
};

function BiasSection(p: SectionProps) {
  const [b, setB] = useState(0.5);
  // One zone rule with the drawn curve (biasCurve.ts, audit B7): CUTOFF exactly
  // when the bottom of the swing has a flat stretch at zero current.
  const zk = biasZone(b);
  const bad = zk !== 'linear';
  const zone = zk === 'cutoff' ? 'TOO NEGATIVE — CUTOFF: the bottom of the swing flatlines' : zk === 'saturation' ? 'TOO POSITIVE — SATURATION: the top of the swing flattens' : 'CORRECT BIAS — the swing rides the straight part of the curve';
  const glass = useGlassSize();

  const params: DockParam[] = [
    {
      kind: 'fader',
      id: 'bias',
      label: 'BIAS',
      value: b,
      onChange: setB,
      format: (x) => `${pct(x)} · ${biasZone(x) === 'cutoff' ? 'too negative' : biasZone(x) === 'saturation' ? 'too positive' : 'correct'}`,
      formatShort: (x) => pct(x),
      tint: bad ? '#ff6b5e' : undefined,
      helpKey: 'bias',
    },
    ...tailParams(p, false),
  ];

  return (
    <RackUnit
      initialParam="bias"
      params={params}
      onHelp={p.help}
      stage={{
        size: 'L',
        fullScreen: true, // full-screen build 2026-09-30: ⤢ FULL SCREEN with the BIAS lane docked inside
        modelNote: 'A simplified transfer curve: the idle point (left) and the output (right).',
        onGuide: () => p.help('bias'),
        bezel: [
          { k: 'BIAS', v: pct(b), helpKey: 'bias' },
          { k: 'ZONE', v: zk === 'cutoff' ? 'CUTOFF' : zk === 'saturation' ? 'SATURATION' : 'LINEAR', tint: bad ? '#ff6b5e' : '#5bff85', flex: 1.3, helpKey: 'bias' },
        ],
        render: stageGlass(p.viz, glass, (viz, w, h) => <BiasViz viz={viz} width={w} height={h} bias={b} running={p.focused} />),
      }}
    >
      <SectionWell title={p.title} blurb={p.blurb} help={p.help}>
        <Text style={[styles.readout, bad ? styles.readoutBad : null]}>{zone}</Text>
        <Text style={styles.caption}>
          Bias is the idle point — where the tube rests with no signal. Set it mid-curve and the
          whole wave is amplified cleanly; set it wrong and one side of the wave flattens first. This is
          what “biasing an amp” after a tube change means — and on a real amplifier it is done
          inside an energized chassis at lethal voltage, by a qualified technician. Learn what
          bias IS here; have the work done by someone trained to do it.
        </Text>
        <GoalCheck spec={BIAS_CHECK} />
      </SectionWell>
    </RackUnit>
  );
}
function BiasViz({ viz, width, height, bias, running }: { viz: TubeVizModule; width: number; height: number; bias: number; running: boolean }) {
  const phase = viz.usePhaseClock(running, 0.5);
  return <viz.BiasView phase={phase} width={width} height={height} bias01={bias} />;
}

// ── 8 · Saturation ──────────────────────────────────────────────────────────

function SaturationSection(p: SectionProps) {
  const [drive, setDrive] = useState(0.2);
  const state = drive < 0.3 ? 'CLEAN' : drive < 0.7 ? 'ROUNDING' : 'SATURATED';
  // The section counts once the tube has been driven into saturation.
  useMetWhen(state === 'SATURATED');
  const glass = useGlassSize();

  const params: DockParam[] = [
    {
      kind: 'fader',
      id: 'drive',
      label: 'DRIVE',
      level: true,
      value: drive,
      onChange: setDrive,
      // Short enough to show whole at 390 (SH-27 checker fix, owner 2026-11-15:
      // "build waves 1 thru 3"); it was cut to "clean — straight-lin…".
      format: (x) => `${pct(x)} · ${x < 0.3 ? 'clean' : x < 0.7 ? 'peaks rounding' : 'soft clipping'}`,
      formatShort: (x) => pct(x),
      helpKey: 'saturation',
    },
    ...tailParams(p, false),
  ];

  return (
    <RackUnit
      initialParam="drive"
      params={params}
      onHelp={p.help}
      stage={{
        size: 'L',
        fullScreen: true, // full-screen build 2026-09-30: ⤢ FULL SCREEN with the DRIVE lane docked inside
        modelNote: 'A simplified soft-clipping curve (left) and the input and output waves (right).',
        onGuide: () => p.help('saturation'),
        bezel: [
          { k: 'DRIVE', v: pct(drive), helpKey: 'saturation' },
          { k: 'STATE', v: state, tint: drive < 0.3 ? '#5bff85' : drive < 0.7 ? undefined : '#ffd76b', flex: 1.2, helpKey: 'saturation' },
        ],
        render: stageGlass(p.viz, glass, (viz, w, h) => <SatViz viz={viz} width={w} height={h} drive={drive} running={p.focused} />),
      }}
    >
      <SectionWell title={p.title} blurb={p.blurb} help={p.help}>
        <Text style={styles.caption}>
          WHY it rounds: the tube can only open so far. Near full swing the plate voltage cannot fall much lower, and the grid starts to draw current. At the other extreme the stream pinches off. So each extra dB of input adds less and less output, and the straight line bends over. Compare the two sides: at low DRIVE the wave uses only the straight middle of the curve on the left; push harder and the peaks reach the bend, so the output wave on the right rounds over.
        </Text>
        <Text style={styles.caption}>
          WHY it sounds good: rounding COMPRESSES (squeezes) the loudest moments
          and adds mostly low, gentle harmonics of the note, which the ear hears as warmth and grit. When a circuit
          clips hard, it shears the peaks off flat, adding strong high harmonics that sound harsh and fizzy. That
          difference is most of what people call “tube sound”.
        </Text>
      </SectionWell>
    </RackUnit>
  );
}
function SatViz({ viz, width, height, drive, running }: { viz: TubeVizModule; width: number; height: number; drive: number; running: boolean }) {
  const phase = viz.usePhaseClock(running, 0.55);
  return <viz.SaturationView phase={phase} width={width} height={height} drive01={drive} />;
}

// ── 9 · Tube vs transistor ──────────────────────────────────────────────────

/** The section's own check (phase 3, 2026-11-14). */
const VERSUS_CHECK: CheckSpec = {
  question: 'Which one needs a heater warm-up and hundreds of volts to work?',
  options: ['The tube', 'The transistor', 'Both, equally'],
  correctIdx: 0,
  why: {
    1: 'A transistor moves carriers through a solid junction at a few volts, with nothing to warm up.',
    2: 'Only one of them boils electrons off a hot cathode. Read the two columns above.',
  },
  reveal:
    'The tube heats its cathode to boil electrons off, then needs hundreds of volts on the plate to pull them across the vacuum. A transistor moves carriers through a semiconductor junction at a few volts and works the instant it is powered.',
  wrongHint: 'Which side of the drawing glows and has to warm up?',
};

function VersusSection(p: SectionProps) {
  const glass = useGlassSize();
  return (
    <RackUnit
      initialParam="none"
      params={tailParams(p, false)}
      onHelp={p.help}
      stage={{
        size: 'L',
        fullScreen: true, // full-screen build 2026-09-30: ⤢ FULL SCREEN
        modelNote: 'Left: electrons cross a vacuum. Right: carriers cross a semiconductor junction.',
        onGuide: () => p.help('tube_vs_transistor'),
        bezel: [
          { k: 'TUBE', v: 'VACUUM', tint: TUBE_INK.plate, helpKey: 'tube_vs_transistor' },
          { k: 'TRANSISTOR', v: 'JUNCTION', tint: TUBE_INK.grid, flex: 1.2, helpKey: 'tube_vs_transistor' },
        ],
        render: stageGlass(p.viz, glass, (viz, w, h) => <VersusViz viz={viz} width={w} height={h} running={p.focused} />),
      }}
    >
      <SectionWell title={p.title} blurb={p.blurb} help={p.help}>
        <View style={styles.vsRow}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.vsHead}>TUBE</Text>
            <Text style={styles.caption}>An electron cloud crosses a vacuum · a GRID’s field gates the stream · hundreds of volts · glows, warms up, wears out</Text>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.vsHead}>TRANSISTOR</Text>
            <Text style={styles.caption}>Charge carriers (moving charges) cross semiconductor junctions · a tiny BASE current (the blue pulses climbing the middle leg) gates the flow at the thin blue base layer · a few volts · instant-on, tiny, long-lasting</Text>
          </View>
        </View>
        <Text style={styles.caption}>
          Both are amplifiers — a small signal controlling a large one — built on completely
          different physics. Neither is “better”: the transistor won on size, cost and reliability;
          the tube survives wherever its soft overload behavior IS the sound.
        </Text>
        <GoalCheck spec={VERSUS_CHECK} />
      </SectionWell>
    </RackUnit>
  );
}
function VersusViz({ viz, width, height, running }: { viz: TubeVizModule; width: number; height: number; running: boolean }) {
  const phase = viz.usePhaseClock(running, 0.6);
  return <viz.TubeVsTransistorView phase={phase} width={width} height={height} />;
}

// ── The sectioned shell ─────────────────────────────────────────────────────
// The Tube Reference library left this list (rack conversion 2026-08-23): it
// navigates from the dock's TUBE REF action key — it is not a stage section.

/** "Done = work done" (owner's decision 1, phase 3, 2026-11-14): what makes
 *  each module count. A number is how many CHECK YOURSELF questions must be
 *  answered right; 0 is a hands-on goal (TUBE_SECTION_GOALS says which). */
export const TUBE_SECTION_CHECKS: Record<TubeSectionId, number> = {
  inside: 0,
  flow: 0,
  grid: 1,
  amplify: 1,
  highv: 0,
  types: 0,
  bias: 1,
  sat: 0,
  versus: 1,
};
export const TUBE_SECTION_GOALS: Record<TubeSectionId, string> = {
  inside: 'Tap every part chip once.',
  flow: 'Warm the tube up to steady current (stage 5).',
  grid: 'Answer the CHECK YOURSELF question correctly.',
  amplify: 'Answer the CHECK YOURSELF question correctly.',
  highv: 'Switch to the high-voltage supply (B+).',
  types: 'Look at all three types.',
  bias: 'Answer the CHECK YOURSELF question correctly.',
  sat: 'Drive the tube into saturation.',
  versus: 'Answer the CHECK YOURSELF question correctly.',
};
export const TUBE_HOW_IT_COUNTS =
  'A module counts once its own task is done: a CHECK YOURSELF answered right, or its goal reached. Once a module counts, opening it again or practicing never undoes that.';

const SECTIONS: { key: TubeSectionId; label: string; title: string; blurb: string; Comp: (p: SectionProps) => React.JSX.Element }[] = [
  { key: 'inside', label: 'INSIDE', title: 'WHAT’S INSIDE A VACUUM TUBE?', blurb: TUBE_INSIDE_BLURB, Comp: InsideSection },
  { key: 'flow', label: 'FLOW', title: 'ELECTRON FLOW', blurb: 'Slide the WARM-UP fader. Watch heat boil electrons off the cathode, and watch them flow to the plate as current.', Comp: FlowSection },
  { key: 'grid', label: 'GRID', title: 'THE CONTROL GRID', blurb: 'This is where a tube amplifies: a tiny voltage on the grid controls a large current.', Comp: GridSection },
  { key: 'amplify', label: 'AMPLIFY', title: 'SIGNAL AMPLIFICATION', blurb: 'Your signal never touches the big current — it drives the GRID (blue). The grid is a valve: its tiny wiggle opens and chokes the tube’s much larger cathode-to-plate stream, and that gated stream leaves the PLATE (amber) as a big, flipped copy of the input.', Comp: AmplifySection },
  { key: 'highv', label: 'HIGH V', title: 'WHY TUBES NEED HIGH VOLTAGE', blurb: 'If the plate’s pull is weak, the current is weak. That is why tube circuits run at hundreds of volts.', Comp: HighVoltSection },
  { key: 'types', label: 'TYPES', title: 'TRIODE · TETRODE · PENTODE', blurb: 'Each type adds ONE more grid to fix the previous type’s weakness. Switch between them — the newest grid glows in its own color, and the text below says what it fixes (and what it costs).', Comp: TypesSection },
  { key: 'bias', label: 'BIAS', title: 'TUBE BIAS', blurb: 'The BIAS fader sets where the tube rests on its transfer curve (grid voltage in, plate current out): in cutoff, in the linear part or in saturation.', Comp: BiasSection },
  { key: 'sat', label: 'SATURATE', title: 'TUBE SATURATION', blurb: 'Every amplifier has a limit. When you drive a tube toward its limit, its transfer curve bends, ROUNDING the loudest peaks instead of chopping them off. That gentle bend is soft clipping, and it is most of what “tube sound” means.', Comp: SaturationSection },
  { key: 'versus', label: 'VS', title: 'TUBE vs TRANSISTOR', blurb: 'Tubes and transistors do the same job with completely different physics.', Comp: VersusSection },
];

export function VacuumTubeLabScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const focused = useIsFocused();
  const [sectionIdx, setSectionIdx] = useState(0);
  const [electron, setElectron] = useState(false);
  const viz = useState(() => requireTubeViz())[0];

  const [lessonKey, setLessonKey] = useState<string | undefined>(undefined);
  const [lessonOpen, setLessonOpen] = useState(false);
  const help = (k?: string) => {
    setLessonKey(k);
    setLessonOpen(true);
  };

  /**
   * THE LAB ENDS ON THE WHAT'S-LEFT SCREEN (owner 2026-09-29: "every lab ends
   * with a 'what's left' screen"; always allow review and redo). This lab
   * banks no credit and kept no record, so it remembers which sections were
   * OPENED (labVisits — progress, never credit; a guest's last only this
   * session). FINISH › on the strip (VS), the WHAT'S LEFT row in CONTENTS and
   * the rack's own FINISH at the foot of VS swap LabEndScreen in for the
   * rack: sections not yet opened, a jump to each, PRACTISE AGAIN from INSIDE
   * (clears nothing) and DONE.
   */
  const [ending, setEnding] = useState(false);
  const guest = useLabEndGuest();
  const { resolved: entResolved } = useEntitlement();
  const visited = useLabVisits('tube');
  // A failed read of the visits is said, never shown as all left (owner 2026-10-03, "do 2").
  const visitsUnreadable = useLabVisitsUnreadable();
  // THE CHECK IS A UNIT (D41 J2, owner 2026-11-01; the Mic Selection fix): the
  // understanding check is what completes this lab for certificates, so it is
  // the end screen's last row (kind 'check', the PagedLab pattern) and LAB
  // COMPLETE can never show above an unpassed check. Read from the banked
  // record, never cleared by a practice run (credit is never removed).
  const bankedUnits = useLabClearedUnits('tube');
  const completionUnreadable = useLabCompletionUnreadable();
  const hasCheck = !!understandingFor('tube');
  // Either record unread = the end screen's note, never "all left" (D51).
  const progressUnreadable = visitsUnreadable || (hasCheck && completionUnreadable);
  const endUnits = useMemo(() => tubeEndUnits(hasCheck), [hasCheck]);
  const endCleared = useMemo(() => tubeEndCleared(visited, bankedUnits), [visited, bankedUnits]);
  // "DONE = WORK DONE" (owner's decision 1, phase 3, 2026-11-14): a module
  // counts once its own task is done (TUBE_SECTION_GOALS), never on opening —
  // it used to be marked here whenever a section was shown, so paging through
  // read "✓ 9 DONE". Modules already marked stay marked.
  const [goalsMet, setGoalsMet] = useState<ReadonlySet<TubeSectionId>>(() => new Set());
  useEffect(() => {
    // Wait for the tier (bug hunt 2026-09-30): the provider boots at
    // 'anonymous'-but-unresolved, so a cold-start guest's work would be
    // PERSISTED before `guest` could turn true.
    if (!entResolved) return;
    goalsMet.forEach((key) => markLabVisit('tube', key, { persist: !guest }));
  }, [goalsMet, guest, entResolved]);
  const openSection = (i: number) => {
    setEnding(false);
    setSectionIdx(i);
  };

  const s = SECTIONS[sectionIdx];
  const sectionProps: SectionProps = {
    viz,
    focused,
    electron,
    onToggleElectron: () => setElectron((v) => !v),
    help,
    openReference: () => navigation.navigate('TubeReference'),
    title: s.title,
    blurb: s.blurb,
  };

  // THE SHARED LAB NAVIGATION (kit/LabNavBar, owner 2026-09-30): the nine
  // sections are the strip's MODULES; the opened ones read ✓ in CONTENTS.
  const nav = useLabNav({
    units: SECTIONS.map((sec) => ({ id: sec.key, title: sec.title, done: visited.has(sec.key) })),
    index: sectionIdx,
    ending,
    go: openSection,
    finish: () => setEnding(true),
    unEnd: () => setEnding(false),
  });

  return (
    <LabNavProvider value={nav}>
    <View style={[styles.root, { paddingTop: insets.top + 10 }]}>
      {/* Screen Guide (owner 2026-10-31): the overlay renders as this root's
          last child, its steps placed away from the display / dock they
          explain (measured from the module's Rack Unit; none on the
          what's-left screen). A module change closes an open guide. */}
      <ScreenGuideHost resetKey={ending ? 'end' : s.key} regions={!ending}>
      {/* The ⓘ explains THIS module's screen (or the what's-left screen).
          Vacuum Tube Fundamentals is a CONCEPT lab — every drawing is badged
          an illustrative model, no live input, no real-world measurement — so
          the accuracy chip is gone and the ⓘ takes its spot (owner rule
          2026-10-31). The lethal-voltage warning it carried stays in the
          HIGH V and BIAS wells, in those modules' guides, and on the Tube
          Reference screens, which keep their chip (real data-sheet ratings). */}
      <LabHeader
        title="VACUUM TUBE FUNDAMENTALS"
        subtitle="Amplification by controlling electron flow"
        guide={ending ? TUBE_END_GUIDE : TUBE_SCREEN_GUIDES[s.key]}
        guideTitle={ending ? 'WHAT’S LEFT' : s.title}
      />
      <LabNavBar nav={nav} />
      {/* One RackUnit per section, key-remounted so each section owns its
          state; the frame needs the full remaining height (flex:1). */}
      <View style={styles.rackArea}>
        {ending ? (
          <LabEndScreen
            // The recap and next-lab card (labEndContent.ts, S4).
            labId="tube"
            labTitle="Vacuum Tube Fundamentals"
            units={endUnits}
            cleared={endCleared}
            unreadable={progressUnreadable}
            mode="progress"
            // One word for the unit, as on the strip: module (phase 3, 2026-11-14).
            howItCounts={TUBE_HOW_IT_COUNTS}
            // The CHECK row stays here: the check is drawn on this screen (extra).
            onJump={(id) => { if (id !== UNDERSTANDING_UNIT) openSection(Math.max(0, SECTIONS.findIndex((sec) => sec.key === id))); }}
            // D41 K6: the CHECK row moves the screen to the check drawn here (extra).
            shownHereId={UNDERSTANDING_UNIT}
            onPracticeAgain={() => openSection(0)}
            onDone={() => safeGoBack(navigation)}
            bottomInset
            // Certificate credit (owner 2026-10-13): the understanding check, shown
            // only once questions are authored for this lab.
            extra={<LabUnderstandingBlock labId="tube" labTitle="Vacuum Tube Fundamentals" />}
          />
        ) : (
          <ModuleGoalProvider
            need={TUBE_SECTION_CHECKS[s.key]}
            onMet={() => setGoalsMet((g) => (g.has(s.key) ? g : new Set([...g, s.key])))}
            resetKey={s.key}
          >
            <s.Comp key={s.key} {...sectionProps} />
          </ModuleGoalProvider>
        )}
      </View>
      <GuidedLessonSheet
        visible={lessonOpen}
        lesson={getLabLesson('tube')}
        controlKey={lessonKey}
        onClose={() => setLessonOpen(false)}
      />
      </ScreenGuideHost>
    </View>
    </LabNavProvider>
  );
}

/** The end screen's units: every section in order, then the understanding
 *  check as a CHECK row when questions are authored for this lab (D41 J2). */
export function tubeEndUnits(hasCheck: boolean): LabEndUnit[] {
  // Each row says what is still to do on it (phase 3: done = work done).
  const units: LabEndUnit[] = SECTIONS.map((sec) => ({ id: sec.key, label: sec.title, detail: `Still to do: ${TUBE_SECTION_GOALS[sec.key].replace(/^./, (c) => c.toLowerCase())}` }));
  if (hasCheck) units.push({ id: UNDERSTANDING_UNIT, label: 'Check your understanding', kind: 'check', detail: 'Get every answer right — retry as often as you need.' });
  return units;
}

/** Sections opened (device progress) plus the check once it is banked. */
export function tubeEndCleared(visited: ReadonlySet<string>, banked: ReadonlySet<string>): ReadonlySet<string> {
  const out = new Set(visited);
  if (banked.has(UNDERSTANDING_UNIT)) out.add(UNDERSTANDING_UNIT);
  return out;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.screenBg },
  // The header (‹, title, subtitle) and the strip are kit/LabNavBar's.
  rackArea: { flex: 1 },
  sectionTitle: { fontFamily: fonts.oswaldMedium, fontSize: 20, letterSpacing: 0.6, color: colors.textPrimary },
  body: { fontFamily: fonts.barlowRegular, fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  caption: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17, color: colors.textSub },
  readout: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 0.5, lineHeight: 18, color: colors.amber },
  bigResult: { fontFamily: fonts.oswaldSemiBold, fontSize: 19, letterSpacing: 0.4, lineHeight: 25, color: colors.amber },
  readoutBad: { color: '#ff6b5e' },
  futureNote: {
    fontFamily: fonts.barlowMedium,
    fontSize: 12.5,
    lineHeight: 17,
    color: colors.textSub,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#26262c',
    backgroundColor: '#101014',
    padding: 10,
  },
  vsRow: { flexDirection: 'row', gap: 12 },
  vsHead: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.2, color: colors.amber },
  // Ink-coded part chips (owner 2026-08-10) — reference-card color language;
  // they now live in the PARTS group tray (rack conversion 2026-08-23).
  partChip: {
    borderRadius: 8,
    borderWidth: 1,
    backgroundColor: '#131316',
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  partChipText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 0.8 },
  allChip: { borderColor: 'rgba(55,224,95,.6)', backgroundColor: '#0c2012' },
  allChipText: { color: colors.green },
  // Bottom guided-lesson row — mirrors LabShell v2's lessonRow styling.
  lessonRow: {
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#26262c',
    backgroundColor: '#131316',
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginTop: 4,
  },
  lessonRowText: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 0.9, color: colors.textSecondary },
});
