/**
 * SpeakerCoverageLabScreen — "Speaker Placement & Coverage" (owner 2026-07-29).
 * Single mission: HOW LOUDSPEAKERS DISTRIBUTE SOUND.
 *
 * RACK UNIT (APE_LAB_UX_PROPOSAL 2026-08-23, owner-approved): the coverage
 * map PINS on the stage — reading may scroll; operating may not. TOP VIEW and
 * SIDE VIEW render the RackUnit frame (canvas on the glass, live readouts on
 * the bezel, sliders on the dock lane, collections in trays); READING IT is
 * pure prose and keeps a plain ScrollView. The three sections are MODULES on
 * the SHARED LAB NAVIGATION strip (kit/LabNavBar, owner 2026-09-30): ⏮ /
 * ‹ PREV / MODULE n / 3 ▾ / NEXT ›, FINISH › on READING IT, CONTENTS from the
 * readout; the rack appends "NEXT: <section> ›" to each well and READING IT
 * draws the in-flow FINISH itself. The old InteractionZone scroll-lock
 * workaround (owner 2026-07-29 drag-vs-scroll fix) is RETIRED here: the staged
 * canvas lives outside any ScrollView, so there is no scroll to fight.
 *
 * VISUAL-FIRST LAUNCH: conceptual coverage only — the map is a TEACHING
 * MODEL (within-dispersion × distance falloff drawn as a continuous jet
 * heat map), NEVER an SPL prediction, and every panel says so (§1.7). Audio
 * demonstrations are marked as coming in a future release.
 */
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { colors, fonts } from '../../../theme/tokens';
import { cardColumn } from '../../../theme/readingColumn';
import { AccuracyNote } from '../../../components/AccuracyNote';
// Screen Guide (owner 2026-10-31): the ⓘ "this screen, explained" key sits
// BESIDE the accuracy chip — speaker coverage is one of the owner's own named
// examples of a lab that keeps the chip (mirrors Room Design).
import { ScreenGuideHost } from '../../../features/lab/screenGuide';
import { SPEAKER_END_GUIDE, SPEAKER_SCREEN_GUIDES, type SpeakerSectionId } from './micSpeakerScreenGuides';
import { goalCounts, moduleGoalDetail } from '../foundations/endRows';
import { CheckCreditScope } from '../foundations/CheckCredit';
import type { RootStackParamList } from '../../../navigation/types';
import { LabChip, CollapsibleSection } from '../LabShell';
import { markLabUnit, registerLabUnits, useLabClearedUnits, useLabCompletionUnreadable } from '../../../features/lab/labCompletion';
import { LabEndScreen } from '../kit/LabEndScreen';
import { LabHeader, LabNavBar, LabNavProvider, LabNextButton, useLabNav } from '../kit/LabNavBar';
import { SPEAKER_COVERAGE_LAB_KEY, SPEAKER_COVERAGE_UNITS } from './units';
import { GuidedLessonSheet, getLabLesson, DisplayGuideButton } from '../../../features/lab/guidedLessons';
import { CheckQuestion, DragSlider, VizUnavailableCard, type CheckSpec } from '../foundations/bits';
import { jetColor } from './viz';
import { captionedRack } from '../foundations/captionedRack';
import { SPEAKER_CAPTIONS } from '../foundations/bezelCaptions';

/** The racks with first-visit bezel captions (phase 2, 2026-11-14). */
const RackUnit = captionedRack(SPEAKER_CAPTIONS, { modelNotes: true });
import type { DockParam, RackStage } from '../rack/rackTypes';
import { GlassShape, useGlassSize } from '../glassShape';
import { requireMsViz } from './skiaGate';
import { safeGoBack } from '../../../lib/safeGoBack';

// Dispersion presets the screen owns (no Skia dependency for the labels).
const DISPERSIONS: { key: string; label: string; hDeg: number; vDeg: number; blurb: string }[] = [
  { key: '60x40', label: '60°×40°', hDeg: 60, vDeg: 40, blurb: 'A tight long-throw box: narrow beam, more level at distance, little spill onto walls and ceiling. Needs careful aiming.' },
  { key: '90x60', label: '90°×60°', hDeg: 90, vDeg: 60, blurb: 'The all-rounder — wide enough for most rooms, controlled enough to keep sound off the walls.' },
  { key: '100x100', label: '100°×100°', hDeg: 100, vDeg: 100, blurb: 'Very wide both ways: great close-up coverage, but it sprays the ceiling and floor — reflections cost clarity.' },
  { key: '120x60', label: '120°×60°', hDeg: 120, vDeg: 60, blurb: 'Extra-wide horizontally, controlled vertically — covers a wide shallow room from one box.' },
];

// Honesty text — silk-screened on the faceplate under each staged display
// (verbatim from the pre-rack IllustrationBadge, §1.7).
// Short enough to survive two lines at 375 with no ellipsis — an honesty badge
// truncated mid-sentence is a weakened badge (design pass 2026-08-31). The
// caveat detail lives in the guided lesson.
const TOP_BADGE = 'CONCEPTUAL LEVEL MAP — ILLUSTRATIVE MODEL, NOT AN SPL PREDICTION';
const SIDE_BADGE = 'CONCEPTUAL LEVEL MAP — ILLUSTRATIVE, NOT SPL';

// Heat-map legend, SAMPLED FROM THE MAP'S OWN COLORMAP.
//
// Every swatch here used to be a hand-typed hex, and not one of the five
// matched what the map actually paints — the "red" was #d81f1f against the
// map's #ff5f4e, and the dead-zone swatch claimed a DEEP BLUE (#0b1c4a) for a
// zone the map renders BLACK. A legend that disagrees with its own map is worse
// than no legend, because the reader trusts it. Sampling jetColor at each
// row's own level means it cannot drift again.
function Legend() {
  const rows: { c: string; t: string }[] = [
    { c: jetColor(1), t: 'RED / ORANGE — hottest: right in front of a box, or heavy overlap' },
    { c: jetColor(0.55), t: 'YELLOW — strong, upper end of the listening range' },
    { c: jetColor(0.32), t: 'GREEN — the target listening range' },
    { c: jetColor(0.14), t: 'CYAN / BLUE — quiet: past the pattern’s edge, or far away' },
    // Zero coverage reads BLACK, not blue (owner 2026-08-28: blue fades to
    // black at zero signal, so "nothing there" is honest rather than decorative).
    { c: jetColor(0), t: 'BLACK — the pattern doesn’t reach it at a workable level (dead zone)' },
  ];
  return (
    <View style={{ gap: 3 }}>
      {rows.map((r) => (
        <View key={r.t} style={styles.legendRow}>
          <View style={[styles.swatch, { backgroundColor: r.c }]} />
          <Text style={styles.caption}>{r.t}</Text>
        </View>
      ))}
      {/* The map's physics in one breath (fix pass 2026-10-16): the ramp is a
          level scale, the distance law and the rated-angle meaning are real. */}
      <Text style={styles.caption}>
        Red to deep blue spans about 20 dB; BLACK is below that: the pattern does not reach those seats. Each
        time the distance doubles, a seat drops about 6 dB down the color key, and the edges of a box’s
        rated angle (90°, 60°…) are where the sound is already 6 dB quieter than straight ahead. Overlapping speakers read
        as hot ridges where their beams cross.
      </Text>
      <Text style={styles.caption}>
        People, chairs and cabinets are drawn to the same scale as the room. The 5 m bar under each map shows that scale.
      </Text>
    </View>
  );
}

const TOP_CHECK: CheckSpec = {
  question: 'Two main speakers overlap across the middle seats and the map runs HOT there. In a real room those seats hear…',
  options: [
    'Cleaner, louder sound — two speakers always beat one',
    'Rough, comb-filtered sound — two arrivals of the same signal interfere',
    'No difference — the colors only add in the drawing',
  ],
  why: { 0: 'Two arrivals of the same signal do not simply add. Watch the ridge where the wedges cross.', 2: 'The colors show real overlap: both speakers reach those seats, a little apart in time.' },
  correctIdx: 1,
  reveal:
    'Where both boxes cover the same seats, energy piles up AND the two sounds arrive at different times and interfere — boosting some frequencies, canceling others (comb filtering, the Wave lab’s Module 7). Real designs minimize or carefully control overlap.',
  // WHAT'S HAPPENING starts closed (owner 2026-11-21: "Build all 40"), so the hint says open it.
  wrongHint: 'Watch the ridge where the two wedges cross — then open WHAT’S HAPPENING.',
};

const READING_CHECK: CheckSpec = {
  question: 'A seat painted BLACK on the coverage map is…',
  options: [
    'Just far away — it will still hear the show fine',
    'A dead zone — the pattern never reaches it at a usable level',
    'Too loud — black marks the very hottest spots',
  ],
  why: { 0: 'Black is past the quiet blue end of the color key. Read the BLACK row again.', 2: 'The hottest spots are red. Check which end of the color key black sits on.' },
  correctIdx: 1,
  reveal:
    'BLACK means the pattern never reaches that seat at a workable level — a dead zone. Distance alone paints cool blues; black means the speaker’s position, aim and pattern miss that seat. The fixes are aim, fills, or a delay speaker — turning the level up alone rarely fixes it.',
  wrongHint: 'Check the color key: which end is black on?',
};

const SIDE_CHECK: CheckSpec = {
  question:
    'When the rear seats are much quieter than the front seats, the classic fix is…',
  options: [
    'Turn the whole system up until the back is loud enough',
    'Raise the speaker and tilt it down to even out front and back',
    'Move the speaker closer to the front row so it covers more',
  ],
  why: { 0: 'Turning it up makes the front rows louder by the same amount as the back, so the gap stays. Try HEIGHT and TILT instead.', 2: 'Moving the speaker closer makes the front rows even louder than the back. Watch the side view.' },
  correctIdx: 1,
  reveal:
    'Raise the box and aim the loud CENTER of its vertical pattern at the DISTANT rows, so the near rows sit at the quieter EDGE. The far rows lose level to distance and the near rows lose level at the edge of the pattern, so front and back hear similar levels. Turning the whole system up just makes the already-loud front rows louder; moving the box closer to the front makes the front-to-back imbalance worse.',
  wrongHint: 'Raise the HEIGHT fader and add down-tilt with the TILT fader so the pattern’s center reaches the back rows, not just the front.',
};

// ── READING IT — the four colors + wrap-up (prose only, plain scroll) ───────

function ConceptsSection({ help }: { help: (k: string) => void }) {
  const rows: { t: string; d: string }[] = [
    { t: 'COVERAGE', d: 'Every listener inside the pattern at a workable level — the entire goal of placement.' },
    { t: 'DISPERSION', d: 'The wedge a cabinet is rated to cover, written as width × height in degrees (such as 90°×60°). Outside it, the level drops and the tone changes.' },
    { t: 'HOT SPOT', d: 'Somewhere too loud — usually too close to a box, or two boxes overlapping.' },
    { t: 'DEAD ZONE', d: 'Somewhere the pattern never reaches at a workable level (the lows may still leak in, dull and muddy) — the rear rows under a balcony are the classic example.' },
    { t: 'OVERLAP', d: 'Two speakers covering the same seats: louder, but rough — real systems minimize or control it.' },
    { t: 'FRONT FILLS', d: 'Small speakers along the stage lip covering the front rows that the sound from the main speakers passes over.' },
    { t: 'DELAY SPEAKERS', d: 'Extra cabinets deeper in the room, time-aligned to the main speakers. They carry the coverage to the back rows.' },
  ];
  return (
    <View style={styles.panelCard}>
      <DisplayGuideButton onPress={() => help('coverage_legend')} />
      <Legend />
      {rows.map((r) => (
        <Pressable accessibilityHint="Press and hold for an explanation." key={r.t} onLongPress={() => help('coverage_legend')} delayLongPress={300}>
          <Text style={styles.conceptT}>{r.t}</Text>
          <Text style={styles.caption}>{r.d}</Text>
        </Pressable>
      ))}
      <CollapsibleSection title="THE BIG IDEA" onHelp={() => help('coverage_legend')}>
        <Text style={styles.caption}>
          One idea unifies all of it: a loudspeaker is a flashlight for sound. Placement, aim,
          height, and pattern choice decide who stands in the beam.
        </Text>
      </CollapsibleSection>
      <CheckQuestion spec={READING_CHECK} />
    </View>
  );
}

// ── Shell ───────────────────────────────────────────────────────────────────

function FutureAudioNote() {
  return (
    <Text style={styles.futureNote}>
      🔈 This lab teaches visually — no audio playback.
    </Text>
  );
}

function LessonRow({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      style={styles.lessonRow}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Open the guided lesson"
    >
      <Text style={styles.lessonRowText}>ⓘ GUIDED LESSON — long-press any control for its own entry</Text>
    </Pressable>
  );
}

const SECTIONS: { key: SpeakerSectionId; label: string; title: string; blurb: string }[] = [
  // SPK-02 (owner 2026-11-15, "build waves 1 thru 3", D62): each word gets its plain
  // meaning where modules 1 and 2 first use it (READING IT, the full list, stays last).
  { key: 'top', label: 'TOP VIEW', title: 'COVERAGE FROM ABOVE', blurb: 'Move the speakers, choose their PATTERN (how wide they spread), aim them — and watch who they reach. Black seats (dead zones) get no useful sound: add SPKR 2 or FILLS (small speakers on the stage lip). (Stage right is the performers’ right — the left of your screen.)' },
  { key: 'side', label: 'SIDE VIEW', title: 'HEIGHT & TILT', blurb: 'Raise and tilt the speaker, and shape the room, so the wedge lands on every row.' },
  { key: 'read', label: 'READING IT', title: 'READING A COVERAGE MAP', blurb: 'The heat-map colors, and the vocabulary every system tech uses.' },
];

if (__DEV__ && SECTIONS.map((x) => x.key).join(',') !== SPEAKER_COVERAGE_UNITS.join(',')) {
  // units.ts can't import SECTIONS (it feeds the boot-loaded completion store,
  // which must stay React-free) — this keeps the two lists honest.
  throw new Error(
    `Speaker Coverage section keys drifted: SECTIONS has [${SECTIONS.map((x) => x.key).join(', ')}], ` +
      `units.ts says [${SPEAKER_COVERAGE_UNITS.join(', ')}]. ` +
      'Update SPEAKER_COVERAGE_UNITS in src/screens/lab/micspeaker/units.ts.',
  );
}

// Stage left/right are the PERFORMER'S perspective (owner 2026-08-31): the
// top view draws the stage at the top with performers facing the audience
// below, so the performer's LEFT is the SCREEN'S right. The old mapping was
// the audience's view — backwards.
const posWord = (x: number) => (x < 0.35 ? 'stage right' : x > 0.65 ? 'stage left' : 'center');
const spreadWord = (v: number) => (v < 0.33 ? 'tight' : v > 0.66 ? 'wide' : 'mid');
// Identity tints (match the cabinet outlines in the viz).
const SPK2_TINT = '#6fa8ff';
const FILLS_TINT = '#5bff85';
const heightWord = (h: number) => (h < 0.3 ? 'low' : h > 0.7 ? 'flown high' : 'mid');
const lowMidHigh = (v: number) => (v < 0.33 ? 'low' : v > 0.66 ? 'high' : 'mid');
/** The lane's own number beside its word (slider audit held item #21, owner
 *  2026-10-14: "add the number next to the word"). The map has no honest
 *  metre scale across the stage, so the number is the slider's travel. */
const pct = (v: number) => `${Math.round(Math.max(0, Math.min(1, v)) * 100)} %`;
const pctShort = (v: number) => `${Math.round(Math.max(0, Math.min(1, v)) * 100)}%`;

export function SpeakerCoverageLabScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [sectionIdx, setSectionIdx] = useState(0);
  const viz = useState(() => requireMsViz())[0];

  // ── TOP VIEW state (hoisted so the dock declaration can bind it) ──────────
  const [topDispIdx, setTopDispIdx] = useState(1);
  const [twoOn, setTwoOn] = useState(false);
  const [fills, setFills] = useState(false);
  const [s1, setS1] = useState({ x: 0.3, aim: 0 });
  const [s2, setS2] = useState({ x: 0.7, aim: 0 });
  /** What the POSITION lane edits (owner 2026-08-31): speaker 1 (amber),
   *  speaker 2 (blue) or the fill pair (green — moves them in/out from the
   *  stage's center line, always symmetric). */
  const [editTarget, setEditTarget] = useState<'spk1' | 'spk2' | 'fills'>('spk1');
  // Default 0.125 puts the fills at 0.4 / 0.6 — inboard of the default mains,
  // on the centre-front gap they exist to cover (audio review 2026-10-16).
  const [fillSpread, setFillSpread] = useState(0.125);

  // ── SIDE VIEW state ───────────────────────────────────────────────────────
  const [sideDispIdx, setSideDispIdx] = useState(1);
  const [h01, setH01] = useState(0.35);
  const [tilt, setTilt] = useState(12);
  const [stage01, setStage01] = useState(0.4);
  const [ceil01, setCeil01] = useState(0.6);
  // Default 0.35 (was 0.85): the front row ≈ 2.5 m off the lip, like the plan
  // view's house, so a LOW box visibly blasts the front rows (audio review 2026-10-16).
  const [depth01, setDepth01] = useState(0.35);
  const [sloped, setSloped] = useState(false);
  const [delayOn, setDelayOn] = useState(false);
  const [lineArray, setLineArray] = useState(false);
  const [rearDelay, setRearDelay] = useState(false);
  const [timeAligned, setTimeAligned] = useState(true);
  // FULL SCREEN (full-screen build 2026-09-30, hard rule D35): both maps are
  // laid out in glass points and painted through a scaled Group, so the
  // full-screen box keeps each glass's shape (GlassShape) and every zoom step
  // is the glass map, larger — cabinets, seats, people, wavefronts and field.
  const topGlass = useGlassSize();
  const sideGlass = useGlassSize();

  const [lessonKey, setLessonKey] = useState<string | undefined>(undefined);
  const [lessonOpen, setLessonOpen] = useState(false);
  const help = (k?: string) => {
    setLessonKey(k);
    setLessonOpen(true);
  };

  // R6c: mark each section viewed → the Speaker Placement & Coverage lab
  // completes once all sections have been seen. The unit set is ALSO declared
  // statically in units.ts (which the boot-loaded store reads, so a completion
  // banked offline is retried at launch); this call keeps the runtime
  // registration for the in-lab re-check. The dev guard above keeps the two
  // lists honest.
  useEffect(() => {
    registerLabUnits(SPEAKER_COVERAGE_LAB_KEY, SPEAKER_COVERAGE_UNITS);
  }, []);
  // "DONE = WORK DONE" (owner's decision 1, 2026-11-14): each of the three
  // modules counts when its CHECK YOURSELF card is answered right
  // (CheckCreditScope below), not when it is opened. Stored credit stays.

  const topDisp = DISPERSIONS[topDispIdx];
  const sideDisp = DISPERSIONS[sideDispIdx];
  const spkEditable2 = twoOn && editTarget === 'spk2';
  const fillsTarget = fills && editTarget === 'fills';
  const active = spkEditable2 ? s2 : s1;
  const setActive = spkEditable2 ? setS2 : setS1;

  // ── TOP VIEW rack declaration ─────────────────────────────────────────────
  const topStage: RackStage = {
    size: 'L', // the map IS the lab — earns the tall glass
    fullScreen: true, // the rack shows ⤢ FULL SCREEN; the dock and trays ride inside
    badge: TOP_BADGE,
    onGuide: () => help('top_view'),
    bezel: [
      {
        k: 'EDIT',
        v: fillsTarget ? 'FILLS' : `SPK ${spkEditable2 ? 2 : 1}`,
        helpKey: 'second_speaker',
        // Read-only (owner rule 2026-10-10): the SPKR 1 / SPKR 2 / FILLS dock
        // keys choose what the slider edits.
      },
      {
        k: 'POS',
        v: fillsTarget ? `fills ${spreadWord(fillSpread)}` : posWord(active.x),
        flex: 1.2,
        helpKey: fillsTarget ? 'front_fills' : 'position',
      },
      { k: 'AIM', v: fillsTarget ? '—' : `${active.aim}°`, helpKey: 'aim' },
      { k: 'PATTERN', v: topDisp.label, flex: 1.2, helpKey: 'dispersion' },
    ],
    render: (w, h) => (
      <GlassShape w={w} h={h} glass={topGlass}>
        {viz ? (
          <viz.TopCoverageView
            width={w}
            height={h}
            spk1x01={s1.x}
            spk1AimDeg={s1.aim}
            spk2On={twoOn}
            spk2x01={s2.x}
            spk2AimDeg={s2.aim}
            hDeg={topDisp.hDeg}
            frontFills={fills}
            fillSpread01={fillSpread}
            // SPK-03 (owner 2026-11-15, "build waves 1 thru 3"): ring the box the
            // sliders move, once there is more than one to choose from.
            selected={!twoOn && !fills ? undefined : fillsTarget ? 'fills' : spkEditable2 ? 'spk2' : 'spk1'}
          />
        ) : (
          <VizUnavailableCard />
        )}
      </GlassShape>
    ),
  };

  // Owner 2026-08-31: the SPKRS tray (with its cryptic "E1/E2" = "editing
  // speaker N") is replaced by direct SPKR 1 / SPKR 2 keys. POSITION and AIM were LABEL-ONLY keys
  // (formatShort ''); the owner reversed that 2026-10-14 (slider audit held item
  // #22: "the value on the dock key is empty — show the value"), so both keys
  // carry their number again. The slider wears the target's identity:
  // amber = speaker 1, blue = speaker 2, green = the fill pair (which the
  // slider moves in/out from the stage's center line, always symmetric).
  const topParams: DockParam[] = [
    {
      kind: 'fader',
      id: 'pos',
      label: 'POSITION',
      value: fillsTarget ? fillSpread : active.x,
      onChange: (v) => (fillsTarget ? setFillSpread(v) : setActive({ ...active, x: v })),
      format: () =>
        fillsTarget
          ? `fills · ${spreadWord(fillSpread)} · ${pct(fillSpread)} — in ↔ out from center`
          : `spk ${spkEditable2 ? 2 : 1} · ${posWord(active.x)} · ${pct(active.x)}`,
      formatShort: () => pctShort(fillsTarget ? fillSpread : active.x),
      tint: fillsTarget ? FILLS_TINT : spkEditable2 ? SPK2_TINT : undefined,
      helpKey: fillsTarget ? 'front_fills' : 'position',
    },
    // Fills fire straight into the audience — AIM leaves the dock while the
    // slider is theirs (RackUnit reconciles the bound lane per render).
    ...(fillsTarget
      ? []
      : ([
          {
            kind: 'fader',
            id: 'aim',
            label: 'AIM',
            value: (active.aim + 60) / 120,
            onChange: (v: number) => setActive({ ...active, aim: Math.round(v * 120 - 60) }),
            format: () => `spk ${spkEditable2 ? 2 : 1} · ${active.aim}°`,
            formatShort: () => `${active.aim}°`,
            tint: spkEditable2 ? SPK2_TINT : undefined,
            helpKey: 'aim',
          },
        ] as DockParam[])),
    {
      kind: 'options',
      id: 'disp',
      label: 'PATTERN',
      valueLabel: topDisp.label,
      options: DISPERSIONS.map((d) => ({ id: d.key, label: d.label, blurb: d.blurb })),
      selectedId: topDisp.key,
      onSelect: (id) => {
        const i = DISPERSIONS.findIndex((d) => d.key === id);
        if (i >= 0) setTopDispIdx(i);
      },
      sticky: true, // A/B narrow vs wide while the map repaints — the lesson
      helpKey: 'dispersion',
    },
    {
      kind: 'toggle',
      id: 'spk1',
      label: 'SPKR 1',
      value: !spkEditable2 && !fillsTarget,
      onToggle: () => setEditTarget('spk1'),
      helpKey: 'position',
    },
    {
      kind: 'toggle',
      id: 'spk2',
      label: 'SPKR 2',
      value: twoOn,
      onToggle: () => {
        if (!twoOn) {
          setTwoOn(true);
          setEditTarget('spk2');
        } else if (editTarget !== 'spk2') {
          setEditTarget('spk2');
        } else {
          // Tap while it's the slider's target = take it off the stage.
          setTwoOn(false);
          setEditTarget('spk1');
        }
      },
      helpKey: 'second_speaker',
    },
    {
      kind: 'toggle',
      id: 'fills',
      label: 'FILLS',
      value: fills,
      onToggle: () => {
        if (!fills) {
          setFills(true);
          setEditTarget('fills');
        } else if (editTarget !== 'fills') {
          setEditTarget('fills');
        } else {
          setFills(false);
          setEditTarget('spk1');
        }
      },
      helpKey: 'front_fills',
    },
  ];

  // ── SIDE VIEW rack declaration ────────────────────────────────────────────
  const sideStage: RackStage = {
    size: 'L',
    fullScreen: true, // the rack shows ⤢ FULL SCREEN; the dock and trays ride inside
    badge: SIDE_BADGE,
    onGuide: () => help('side_view'),
    bezel: [
      { k: 'HEIGHT', v: heightWord(h01), flex: 1.2, helpKey: 'height_tilt' },
      { k: 'TILT', v: `${tilt}°`, helpKey: 'height_tilt' },
      // In array mode the vertical behavior comes from the box count/splay,
      // not one box's pattern — the cell says so instead of quoting a number
      // the map is ignoring (owner 2026-08-31).
      { k: 'V PATTERN', v: lineArray ? 'ARRAY' : `${sideDisp.vDeg}°`, flex: 1.3, helpKey: lineArray ? 'line_array' : 'dispersion' },
      {
        k: 'ROOM',
        v: `${sloped ? 'sloped' : 'flat'}${delayOn || rearDelay ? ' · delay' : ''}`,
        flex: 1.2,
        helpKey: 'room_shape',
      },
    ],
    render: (w, h) => (
      <GlassShape w={w} h={h} glass={sideGlass}>
        {viz ? (
          <viz.SideCoverageView
            width={w}
            height={h}
            h01={h01}
            tiltDeg={tilt}
            vDeg={sideDisp.vDeg}
            stage01={stage01}
            ceil01={ceil01}
            depth01={depth01}
            sloped={sloped}
            delayOn={delayOn}
            lineArray={lineArray}
            rearDelayOn={rearDelay}
            timeAligned={timeAligned}
          />
        ) : (
          <VizUnavailableCard />
        )}
      </GlassShape>
    ),
  };

  const sideParams: DockParam[] = [
    {
      // FIRST fader = the section's teaching parameter: `initialParam` ('aim')
      // is a top-view id, so the frame's reconciliation binds this one when
      // the SIDE section mounts its params (RackUnit fallback rule).
      kind: 'fader',
      id: 'height',
      label: 'HEIGHT',
      value: h01,
      onChange: setH01,
      format: () => `${heightWord(h01)} · ${pct(h01)}`,
      formatShort: () => heightWord(h01).replace('flown ', '').toUpperCase(),
      helpKey: 'height_tilt',
    },
    {
      kind: 'fader',
      id: 'tilt',
      label: 'TILT',
      value: (tilt + 5) / 40,
      onChange: (v) => setTilt(Math.round(v * 40 - 5)),
      format: () => `${Math.abs(tilt)}° ${tilt < 0 ? 'up' : 'down'}-tilt`,
      formatShort: () => `${tilt}°`,
      helpKey: 'height_tilt',
    },
    // V PATTERN leaves the dock while the array is up (owner 2026-08-31): the
    // array's vertical behavior comes from box count + splay, so the chooser
    // changed nothing on screen — a dead control. Same pattern as AIM
    // stepping aside for the fills in the top view.
    ...(lineArray && sectionIdx === 1
      ? []
      : ([
          {
            kind: 'options',
            id: 'vdisp',
            label: 'V PATTERN',
            valueLabel: `${sideDisp.vDeg}°`,
            // "V PATTERN" spelled out (owner 2026-08-31): the VERTICAL
            // coverage angle — how tall the wedge of sound is.
            options: DISPERSIONS.map((d) => ({ id: d.key, label: `V ${d.vDeg}°  (${d.label})`, blurb: d.blurb })),
            selectedId: sideDisp.key,
            onSelect: (id: string) => {
              const i = DISPERSIONS.findIndex((d) => d.key === id);
              if (i >= 0) setSideDispIdx(i);
            },
            sticky: true,
            helpKey: 'dispersion',
          },
        ] as DockParam[])),
    {
      kind: 'group',
      id: 'room',
      label: 'ROOM',
      valueLabel: sloped ? 'SLOPED' : 'FLAT',
      helpKey: 'room_shape',
      // DragSliders are safe in the tray: its content fits without scrolling,
      // so the tray's ScrollView never contests the horizontal drags.
      render: () => (
        <View style={{ gap: 10 }}>
          <Text style={styles.trayHead}>ROOM SHAPE</Text>
          <DragSlider value={stage01} onChange={setStage01} label="STAGE HEIGHT" readout={`${lowMidHigh(stage01)} · ${pct(stage01)}`} onHelp={() => help('room_shape')} />
          <DragSlider value={ceil01} onChange={setCeil01} label="CEILING HEIGHT" readout={`${lowMidHigh(ceil01)} · ${pct(ceil01)}`} onHelp={() => help('room_shape')} />
          {/* Moves the whole audience block closer to / farther from the stage —
              the audience keeps its size and spacing (owner 2026-08-05). */}
          <DragSlider
            value={depth01}
            onChange={setDepth01}
            label="AUDIENCE DISTANCE"
            readout={`${depth01 < 0.35 ? 'near the stage' : depth01 > 0.7 ? 'far from stage' : 'mid'} · ${pct(depth01)}`}
            onHelp={() => help('room_shape')}
          />
          <View style={styles.chipRow}>
            <LabChip label={sloped ? 'SLOPED SEATING ●' : 'FLAT SEATING'} selected={sloped} onPress={() => setSloped((v) => !v)} onLongPress={() => help('room_shape')} />
          </View>
        </View>
      ),
    },
    {
      kind: 'group',
      id: 'system',
      label: 'SYSTEM',
      valueLabel:
        [delayOn ? 'DLY' : '', lineArray ? 'ARR' : '', rearDelay ? 'REAR' : ''].filter(Boolean).join('·') || 'OFF',
      helpKey: 'delay_speaker',
      render: () => (
        <View style={{ gap: 10 }}>
          <Text style={styles.trayHead}>COVERAGE HELPERS</Text>
          <View style={styles.chipRow}>
            <LabChip label={delayOn ? 'DELAY SPEAKER ●' : 'ADD DELAY SPEAKER'} selected={delayOn} onPress={() => setDelayOn((v) => !v)} onLongPress={() => help('delay_speaker')} />
            <LabChip label={lineArray ? 'LINE ARRAY ●' : 'LINE ARRAY'} selected={lineArray} onPress={() => setLineArray((v) => !v)} onLongPress={() => help('line_array')} />
          </View>
          <View style={styles.chipRow}>
            <LabChip label={rearDelay ? 'REAR DELAY ●' : 'REAR DELAY SPKR'} selected={rearDelay} onPress={() => setRearDelay((v) => !v)} onLongPress={() => help('delay_speaker')} />
            {rearDelay ? (
              <LabChip label={timeAligned ? 'TIME-ALIGNED ●' : 'MISALIGNED'} selected={timeAligned} onPress={() => setTimeAligned((v) => !v)} onLongPress={() => help('delay_speaker')} />
            ) : null}
          </View>
        </View>
      ),
    },
  ];

  /**
   * THE LAB ENDS ON THE WHAT'S-LEFT SCREEN (owner 2026-09-29: "every lab ends
   * with a 'what's left' screen"; keep credit, always allow a redo). FINISH ›
   * on the strip (READING IT), the WHAT'S LEFT row in CONTENTS and the in-flow
   * FINISH at the foot of the last section swap LabEndScreen in for the
   * section: sections not yet credited, a jump to each, PRACTISE AGAIN from
   * the first (clears nothing) and DONE.
   */
  const [ending, setEnding] = useState(false);
  const banked = useLabClearedUnits(SPEAKER_COVERAGE_LAB_KEY);
  // A failed read of the banked units is said, never shown as all left (owner 2026-10-03, "do 2").
  const progressUnreadable = useLabCompletionUnreadable();
  const openSection = (i: number) => {
    setEnding(false);
    setSectionIdx(i);
  };

  const s = SECTIONS[sectionIdx];
  const rack = sectionIdx === 0 ? { stage: topStage, params: topParams } : sectionIdx === 1 ? { stage: sideStage, params: sideParams } : null;

  // THE SHARED LAB NAVIGATION (kit/LabNavBar, owner 2026-09-30): the three
  // sections are the strip's MODULES; the credited ones read ✓ in CONTENTS.
  const nav = useLabNav({
    units: SECTIONS.map((sec) => ({ id: sec.key, title: sec.title, done: banked.has(sec.key) })),
    index: sectionIdx,
    ending,
    go: openSection,
    finish: () => setEnding(true),
    unEnd: () => setEnding(false),
  });

  return (
    <LabNavProvider value={nav}>
    <View style={[styles.root, { paddingTop: insets.top + 10 }]}>
      {/* The guide overlay is the root's last child; a section change closes
          an open guide. Regions only on the two Rack Unit sections. */}
      <ScreenGuideHost resetKey={ending ? 'end' : s.key} regions={!ending && rack !== null}>
      <LabHeader
        title="SPEAKER PLACEMENT & COVERAGE"
        subtitle="How loudspeakers distribute sound"
        right={<AccuracyNote compact />}
        guide={ending ? SPEAKER_END_GUIDE : SPEAKER_SCREEN_GUIDES[s.key]}
        guideTitle={ending ? 'SPEAKER PLACEMENT & COVERAGE' : s.title}
      />
      <LabNavBar nav={nav} />
      <CheckCreditScope key={ending ? 'end' : s.key} onComplete={() => markLabUnit(SPEAKER_COVERAGE_LAB_KEY, s.key)}>
      {ending ? (
        <LabEndScreen
          labTitle="Speaker Placement & Coverage"
          labId="af_speaker_coverage"
          units={SECTIONS.map((sec) => ({ id: sec.key, label: sec.title, detail: moduleGoalDetail('check', SPEAKER_SCREEN_GUIDES[sec.key]?.intro?.learning) }))}
          howItCounts={goalCounts()}
          cleared={banked}
          unreadable={progressUnreadable}
          mode="credit"
          onJump={(id) => openSection(Math.max(0, SECTIONS.findIndex((sec) => sec.key === id)))}
          onPracticeAgain={() => openSection(0)}
          onDone={() => safeGoBack(navigation)}
          bottomInset
        />
      ) : rack ? (
        // ── TOP / SIDE — the Rack Unit: pinned canvas + bezel + dock; only
        //    the teaching prose below scrolls in the well. ───────────────────
        // Keyed per section (bug hunt 2026-09-30): TOP → SIDE kept the well's
        // scroll offset and landed mid-way down SIDE's notes. Section state
        // lives in this host, so the remount loses nothing.
        <RackUnit key={s.key} initialParam="aim" params={rack.params} stage={rack.stage} onHelp={help}>
          <Text style={styles.sectionTitle}>{s.title}</Text>
          <Text style={styles.body}>{s.blurb}</Text>
          {sectionIdx === 0 ? (
            <CollapsibleSection title="READING THE COLORS" onHelp={() => help('coverage_legend')}>
              <Legend />
            </CollapsibleSection>
          ) : null}
          {sectionIdx === 1 && lineArray ? (
            <Text style={styles.modelNote}>
              This is a conceptual model of a line array, not an SPL prediction. The map adds up the sound of several
              hung boxes, angled apart, to show why they hold their level deeper into the room than one box does. Real array prediction is far more involved.
            </Text>
          ) : null}
          {sectionIdx === 1 && rearDelay ? (
            <Text style={styles.modelNote}>
              Delay alignment, simplified: measured along the floor. The two moving green
              lines are the sound from the stage and the sound from the rear speaker. When TIME-ALIGNED, the rear speaker fires late, so both reach the rear rows together. In a
              real room the delay is set a few milliseconds longer still, so the ear keeps locating the sound on
              the stage (the precedence effect). The lines are slowed down so you can watch them; both move at
              one speed, and the aligned rear speaker waits exactly as long as the stage sound takes to reach it.
            </Text>
          ) : null}
          {/* Starts CLOSED (owner 2026-11-21: "Build all 40", collapsed-sections proposal): extra reading, one tap away. */}
          <CollapsibleSection title="WHAT'S HAPPENING" startOpen={false} onHelp={() => help(sectionIdx === 0 ? 'top_view' : 'side_view')}>
            {/* ⛔ "FALL OFF FAST" WAS AN INVERSE-SQUARE ERROR. A 120° box loses
                level with distance at exactly the same rate as a 60° one — what
                differs is directivity, so it is quieter at EVERY distance,
                including one metre. The old wording planted a distance-law
                mistake a learner carries into system design. */}
            {sectionIdx === 0 ? (
              <Text style={styles.caption}>
                Narrow boxes (60°) put the same power into a smaller wedge, so their sound arrives louder at the
                back, but they need careful aim. Wide boxes (120°) spread that power over far more
                area, so they cover wide, nearby seating, but at a lower level everywhere, not just at the back.
                Where two speakers overlap (cover the same seats), those seats run hotter: about +3 dB on average.
                In a real room the overlap also causes comb filtering: up to +6 dB at some frequencies, deep cuts at others. Front fills cover the gap between the mains (the main
                speakers) at the front — and, when the mains are hung high, the first rows their sound passes over.
              </Text>
            ) : (
              <Text style={styles.caption}>
                The vertical pattern is a wedge: aim its CENTER at the far seats and let its EDGE graze the
                near ones. In a deep room, one box can’t reach every row evenly. A LINE ARRAY angles several boxes apart so the
                level stays even from front to back, and a REAR DELAY speaker (fired late, so its sound arrives in step
                with the mains) covers the back rows. Both are conceptual illustrations, not SPL predictions.
              </Text>
            )}
          </CollapsibleSection>
          {sectionIdx === 0 ? <CheckQuestion spec={TOP_CHECK} /> : null}
          {sectionIdx === 1 ? <CheckQuestion spec={SIDE_CHECK} /> : null}

          <LessonRow onPress={() => help(undefined)} />
          <FutureAudioNote />
        </RackUnit>
      ) : (
        // ── READING IT — pure prose: the whole page may scroll. ─────────────
        <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: 30 + insets.bottom }]}>
          <Text style={styles.sectionTitle}>{s.title}</Text>
          <Text style={styles.body}>{s.blurb}</Text>
          <ConceptsSection help={help} />
          <LessonRow onPress={() => help(undefined)} />
          <FutureAudioNote />
          {/* No rack here, so the reading page draws the in-flow NEXT / FINISH itself. */}
          <LabNextButton />
        </ScrollView>
      )}
      </CheckCreditScope>
      <GuidedLessonSheet
        visible={lessonOpen}
        lesson={getLabLesson('speaker')}
        controlKey={lessonKey}
        onClose={() => setLessonOpen(false)}
      />
      </ScreenGuideHost>
    </View>
    </LabNavProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.screenBg },
  // The header (‹, title, subtitle) and the strip are kit/LabNavBar's.
  // Tablet (owner 2026-09-29): the section pages sit in the centred card
  // column - the capsule cutaway drew ~990 pt square, labels at 26 pt, the
  // text pushed off the first screen. Figures size off the measured width.
  scroll: { padding: 16, paddingBottom: 30, gap: 12, ...cardColumn },
  sectionTitle: { fontFamily: fonts.oswaldMedium, fontSize: 20, letterSpacing: 0.6, color: colors.textPrimary },
  body: { fontFamily: fonts.barlowRegular, fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  panelCard: { gap: 10, borderRadius: 10, borderWidth: 1, borderColor: '#26262c', backgroundColor: '#131316', padding: 12 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  trayHead: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.2, color: colors.amber },
  caption: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17, color: colors.textSub },
  badge: { fontFamily: fonts.oswaldSemiBold, fontSize: 9, letterSpacing: 1, lineHeight: 13, color: colors.textSub },
  modelNote: { fontFamily: fonts.barlowRegular, fontSize: 12, lineHeight: 16, color: colors.textSub },
  conceptT: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.2, color: colors.amber, marginTop: 4 },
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
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  swatch: { width: 12, height: 12, borderRadius: 3 },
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
