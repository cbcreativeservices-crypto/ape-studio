/**
 * MicPrinciplesLabScreen — "Microphone Principles" (owner 2026-07-29).
 * Single mission: HOW MICROPHONES CAPTURE SOUND.
 *
 * RACK UNIT (APE_LAB_UX_PROPOSAL 2026-08-23, owner-approved): each interactive
 * section now declares the Rack Unit frame directly (LiveSpectrumEq idiom) —
 * *reading may scroll; operating may not*. The section's canvas PINS on the
 * stage (the polar drag surface and the hand-grip drag no longer share a
 * scroller with anything, so the old InteractionZone scroll-lock workaround is
 * retired for staged canvases); live numbers read on the bezel; chips became
 * sticky option trays and sliders became dock faders. The prose, checks and
 * the mistakes carousel live in the scroll well. CAPSULE and MISTAKES have
 * zero operable controls — pure reading — so they render as a plain scroll
 * (the law holds trivially; the tall portrait cutaway reads in-flow, where it
 * fits). The ten sections are MODULES on the SHARED LAB NAVIGATION strip
 * (kit/LabNavBar, owner 2026-09-30): ⏮ / ‹ PREV / MODULE n / 10 ▾ / NEXT ›,
 * FINISH › on MISTAKES, CONTENTS from the readout; the rack appends
 * "NEXT: <section> ›" to each well and the two reading pages draw it
 * themselves at the end of their scroll.
 *
 * VISUAL-FIRST LAUNCH (owner decision): every concept is taught through
 * manipulable drawings — no audio playback; the screen states plainly that
 * audio demonstrations are coming in a future release (§1.7: say what is and
 * isn't real). Every curve is an ILLUSTRATIVE MODEL and badged as such
 * (verbatim honesty text on each stage's badge strip).
 *
 * VISUALS: Skia via micspeaker/skiaGate (pre-Skia clients get the honest
 * card; text still teaches). Help: every control long-presses into the
 * two-tier guided-lesson popup ('mic' lesson); the bezel ⓘ opens the display
 * guide.
 */
import { useContext, useEffect, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import { PanResponder, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, fonts } from '../../../theme/tokens';
import { cardColumn } from '../../../theme/readingColumn';
import { levelColor, levelColorForDb, rampColors } from '../../../features/tools/levelColor';
// Screen Guide (owner 2026-10-31): a CONCEPT lab — every number is an
// illustrative model drawn from the equations, no live microphone — so the
// header's accuracy chip gives its spot to the ⓘ "this screen, explained" key.
import { ScreenGuideHost } from '../../../features/lab/screenGuide';
import { MIC_END_GUIDE, MIC_SCREEN_GUIDES, type MicSectionId } from './micSpeakerScreenGuides';
import { goalCounts, moduleGoalDetail } from '../foundations/endRows';
import { CheckCreditScope } from '../foundations/CheckCredit';

/** The two modules with no CHECK YOURSELF card: they count on NEXT (phase 3). */
const MIC_NO_CHECK: ReadonlySet<string> = new Set(['capsule', 'pop']);
import type { RootStackParamList } from '../../../navigation/types';
import { LabChip, CollapsibleSection } from '../LabShell';
import { markLabUnit, registerLabUnits, useLabClearedUnits, useLabCompletionUnreadable } from '../../../features/lab/labCompletion';
import { LabEndScreen } from '../kit/LabEndScreen';
import { LabHeader, LabNavBar, LabNavProvider, LabNextButton, useLabNav } from '../kit/LabNavBar';
import { MIC_PRINCIPLES_LAB_KEY, MIC_PRINCIPLES_UNITS } from './units';
import { GuidedLessonSheet, getLabLesson, DisplayGuideButton } from '../../../features/lab/guidedLessons';
import { CheckQuestion, VizUnavailableCard, type CheckSpec } from '../foundations/bits';
import { captionedRack } from '../foundations/captionedRack';
import { MIC_CAPTIONS } from '../foundations/bezelCaptions';

/** Every section's rack with first-visit bezel captions (phase 2, 2026-11-14). */
const RackUnit = captionedRack(MIC_CAPTIONS, { modelNotes: true, drawingPlaceholder: true });
import type { DockParam } from '../rack/rackTypes';
import { StageAspectReport, StageInFullScreen, useStageTextScale } from '../rack/stageAspect';
import { GlassShape, useGlassSize, type GlassSize } from '../glassShape';
import { requireMsViz, skiaAvailable, type MsVizModule } from './skiaGate';
import { MicCutaway } from './MicCutaway';
import { MIC_ASPECT } from './micCutawayAsset';
import { ExpandableFigure } from '../kit/ExpandableFigure';
import { safeGoBack } from '../../../lib/safeGoBack';
import { GestureExclusionZone, STAGE_BAND_DP } from '../../../../modules/ape-gesture-exclusion';

// ── Pure models the SCREEN owns (no Skia dependency — readouts must work
//    even on pre-Skia clients showing the honest card). ─────────────────────

const PATTERNS: { key: string; label: string; a: number; b: number; blurb: string }[] = [
  { key: 'omni', label: 'OMNI', a: 1, b: 0, blurb: 'Hears equally in every direction — no rejection anywhere. Natural sound, zero feedback protection.' },
  { key: 'cardioid', label: 'CARDIOID', a: 0.5, b: 0.5, blurb: 'The heart shape: full sensitivity in front, dead at the REAR. The live-vocal standard — point the null at the monitor.' },
  { key: 'super', label: 'SUPER', a: 0.37, b: 0.63, blurb: 'Tighter in front than cardioid, but the null moves to ~126° and a small rear lobe appears — place monitors at the null, not at the rear lobe.' },
  { key: 'hyper', label: 'HYPER', a: 0.25, b: 0.75, blurb: 'Tighter still, with a bigger rear lobe — the best side rejection of the cardioid family, but it hears a fair amount from directly behind (only about 6 dB down).' },
  { key: 'fig8', label: 'FIGURE-8', a: 0, b: 1, blurb: 'Hears the front and back equally, with the sides completely DEAD — the pattern of most ribbon mics, and one half of a mid-side stereo pair.' },
];

function gainAt(a: number, b: number, deg: number): number {
  return Math.abs(a + b * Math.cos((deg * Math.PI) / 180));
}

/** One-decimal dB readout with negative zero normalised (B-102) — a value
 *  just below 0 (e.g. off-axis loss at 1–9°) would otherwise print "-0.0 dB",
 *  which reads as an impossible value on a meter. Same guard the Meter lab
 *  uses (modMeterB.tsx). */
function fmtDb1(v: number): string {
  const s = v.toFixed(1);
  return s === '-0.0' ? '0.0' : s;
}

// ── POLAR: free source positioning with a COLLISION FLOOR (owner 2026-07-29)
// The source used to be pinned to a fixed radius and blocked from approaching
// the mic. It is now the CLAVES icon (owner 2026-07-29), draggable ANYWHERE on
// the canvas, and the only restriction is that its silhouette may not INTERSECT
// the mic's — it may come right up next to it. Solved here (not in viz.tsx)
// because this screen must also run on pre-Skia clients, which never load
// viz.tsx; the numbers mirror viz.tsx's CLAVES_COLLIDERS / clavesScaleForMic
// exactly. Claves do NOT rotate — the crossing point is the acoustic origin,
// so colliders place directly (no face-angle rotation).
// RACK 2026-08-23: the canvas height is now the STAGE's glass height, so the
// clamp/angle math is height-parametric (viz.PolarPatternView already was).
const POLAR_GR = 8; // grille radius
const POLAR_LEN = 37; // body length
const POLAR_MIC_DY = -6; // grille centre offset from the canvas centre
/** clavesScaleForMic(): a 20 cm clave against the 16 cm mic actually drawn
 *  (canon length 44 units). Mirrors viz.tsx clavesScaleForMic exactly. */
const POLAR_CLAVES_S = ((1.72 * POLAR_GR + POLAR_LEN) * (20 / 16)) / 44;
/** The claves silhouette as three circles in icon units (origin = the crossing
 *  = the acoustic origin; the icon never rotates). Mirrors CLAVES_COLLIDERS. */
const CLAVES_CIRCLES: [number, number, number][] = [
  [0, 0, 10],
  [10.9, 15.6, 8],
  [-10.9, 15.6, 8],
];

/** Signed distance from a point to the mic's rounded-rect silhouette. */
function micSdf(px: number, py: number, cx: number, cy: number): number {
  const halfW = POLAR_GR;
  const top = cy + POLAR_MIC_DY - POLAR_GR;
  const bot = cy + POLAR_MIC_DY + POLAR_GR * 0.72 + POLAR_LEN;
  const my = (top + bot) / 2;
  const halfH = (bot - top) / 2;
  const r = POLAR_GR * 0.8;
  const qx = Math.abs(px - cx) - (halfW - r);
  const qy = Math.abs(py - my) - (halfH - r);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

/**
 * Collision FLOOR (not a keep-out radius): push the claves out along the
 * mic→source axis just far enough that no part of its silhouette overlaps the
 * mic. Touching is allowed; intersecting is not. The claves icon does not
 * rotate, so colliders place directly (no face-angle transform).
 */
function clampPolarSource(x: number, y: number, w: number, h: number): { x: number; y: number } {
  const cx = w / 2;
  const cy = h / 2;
  const my = cy + POLAR_MIC_DY + (POLAR_GR * 0.72 + POLAR_LEN) / 2 - POLAR_GR / 2;
  let px = Math.max(2, Math.min(w - 2, x));
  let py = Math.max(2, Math.min(h - 2, y));
  for (let iter = 0; iter < 4; iter++) {
    let worst = 0;
    for (const [u, v, r] of CLAVES_CIRCLES) {
      const wx = px + u * POLAR_CLAVES_S;
      const wy = py + v * POLAR_CLAVES_S;
      worst = Math.max(worst, r * POLAR_CLAVES_S - micSdf(wx, wy, cx, cy));
    }
    if (worst <= 0.25) break;
    let dx = px - cx;
    let dy = py - my;
    const d = Math.hypot(dx, dy) || 1;
    dx /= d;
    dy /= d;
    px += dx * worst;
    py += dy * worst;
  }
  return { x: px, y: py };
}

/** The scene opens the same way it always has: the source at 35°, near the
 *  edge — expressed against the ACTUAL glass size the stage granted. */
function defaultPolarSrc(w: number, h: number): { x: number; y: number } {
  const R = Math.min(w, h) / 2 - 16;
  const th = (35 * Math.PI) / 180;
  return clampPolarSource(w / 2 + R * Math.sin(th), h / 2 - R * Math.cos(th), w, h);
}

const OFF_ANGLES = [0, 30, 60, 90, 180];

// Vertical level ramps for the response graphs (owner 2026-08-05). PROXIMITY
// only boosts (0…+10 dB): green at unity → red at the top. OFF-AXIS spans a
// loss range: MIDI blue at −26 dB (the null) and below, up through warm to red on top.
//
// Colours DERIVED from the standard, not typed by hand: these were five
// near-miss hexes (#37e05f where the ramp's green is #3fae52, #ff5a48 where its
// red is #ff5f4e), so the response graphs spoke a slightly different colour
// language than the meters beside them. levelColorForDb maps each stop's own dB
// through the ramp, so the tint and the number can never disagree.
//
// These stay on the METER ramp (levelColorForDb), not heatColor: a response
// graph's floor is the bottom of its plotted RANGE, not an absence of signal,
// so MIDI-0 blue is right there and the fade-to-black rule does not apply.
// PROXIMITY only ever BOOSTS (0…+12 dB), so its 0 dB is UNITY — "no boost" —
// not silence. The window is offset to −8 so unity lands on GREEN and the top
// on red, preserving the original green→red intent; mapping 0…12 straight onto
// the ramp would have painted unity BLUE, i.e. "no signal", which is a
// different claim entirely.
const PROX_STOPS = [
  { db: 0, color: levelColorForDb(0, -8, 12) },
  { db: 6, color: levelColorForDb(6, -8, 12) },
  { db: 12, color: levelColorForDb(12, -8, 12) },
];
const OFFAXIS_STOPS = [
  { db: -26, color: levelColorForDb(-26, -26, 6) },
  { db: -14, color: levelColorForDb(-14, -26, 6) },
  { db: -2, color: levelColorForDb(-2, -26, 6) },
  { db: 6, color: levelColorForDb(6, -26, 6) },
];

/** Illustrative proximity low-shelf boost (dB) as the mic nears the mouth —
 *  smooth so a slider can drive it. ~+10 dB at 1 in, tapering to ~0 by 12 in. */
function proxBoostForInches(inches: number): number {
  const t = Math.max(0, Math.min(1, (12 - inches) / 11));
  return Math.round(10 * Math.pow(t, 1.4) * 10) / 10;
}

const POP_MODES: { key: 'none' | 'pop' | 'foam' | 'blimp'; label: string; pass: number; note: string }[] = [
  { key: 'none', label: 'NONE', pass: 1, note: 'The full plosive blast hits the capsule — a low-frequency POP that can overload it.' },
  { key: 'pop', label: 'POP FILTER', pass: 0.3, note: 'A mesh disc a few inches out breaks up the air burst; the voice passes untouched.' },
  { key: 'foam', label: 'FOAM', pass: 0.5, note: 'Foam over the grille softens wind and breath — good outdoors, with a slight loss of highs.' },
  { key: 'blimp', label: 'SHOTGUN WINDSHIELD', pass: 0.12, note: 'A full basket creates still air around the mic — the outdoor standard for wind.' },
];

// ── Grip zones — DERIVED from the drawn geometry (owner defect ruling
//    2026-07-29). These numbers are exactly viz.tsx's GRIP_P_CORRECT /
//    GRIP_P_RIM / GRIP_P_FULL / GRIP_P_DEFAULT. They are duplicated here
//    rather than imported because this screen must also work on pre-Skia
//    clients, which never load viz.tsx.
//
//    Panel geometry (viz.tsx HandPlacementView, fixed 216-px panel):
//      grilleR 15 · bodyLen 70 → total 95.8 ≈ 3.2 × the 30-px grille
//      diameter · grille ball centre y = 73 · grille RIM (the grille/body
//      joint) y = 83.8 · tail end y = 153.8 · the canonical hand at scale
//      1.11 is 40.5 px tall = 58 % of the body.
//    Grip centre travels yC(p) = 130.71 − 57.71·p (p = 0 rests the hand on
//    the tail, p = 1 centres it on the grille ball), so the gap between the
//    TOP EDGE of the hand and the rim is clearance(p) = 27.48 − 57.71·p:
//      clearance > 13.74 (over half the slack still unused) → LOW HANDLE
//                                                             p < 0.24
//      0 < clearance ≤ 13.74 — hand fully on the body, top edge just below
//      the rim, touching nothing                            → CORRECT
//                                                             p < 0.48
//      clearance ≤ 0 — the top of the hand has REACHED the rim and
//      fingertips overlap the ball                          → PARTIAL CUP
//                                                             p < 0.81
//      grip CENTRE at/above the rim — hand around the ball  → FULL CUP
const ZONE_P_CORRECT = 0.24;
const ZONE_P_RIM = 0.48;
const ZONE_P_FULL = 0.81;
/** Default/showcase grip — mid-band inside CORRECT (7.3 px of clearance). */
const ZONE_P_DEFAULT = 0.35;

const HAND_POSITIONS: { label: string; pos: number; title: string; note: string; good?: boolean }[] = [
  { label: 'LOW HANDLE', pos: 0, title: 'Low grip — acceptable', note: 'Hand at the bottom of the handle. The pattern stays intact, so this grip is fine — but you have less control of the mic, and on a wireless mic the antenna is here (see MISTAKES).' },
  { label: 'CORRECT', pos: ZONE_P_DEFAULT, good: true, title: 'Correct grip ✅', note: 'Hand on the upper body with its TOP EDGE just below the grille rim — on the body, not touching the grille at all. The cardioid pattern stays intact and the response stays flat, so the mic rejects feedback as well as it can.' },
  { label: 'GRILLE RIM', pos: 0.62, title: 'Partial cup — fingers on the rim', note: 'The top of the hand has reached the grille rim and fingertips now overlap it, partly covering the rear ports. The pattern begins to collapse, and the response grows peaks and dips. Feedback becomes more likely, and the words get harder to understand.' },
  { label: 'FULL CUP', pos: 1, title: 'Cupping the mic ❌', note: 'The hand surrounds the grille and covers the rear ports, so the mic cannot work as intended. The cardioid collapses toward omni, the sound is strongly colored, and feedback becomes much more likely.' },
];

/** pos01 → grip zone (mirrors the tint thresholds in viz exactly). */
function zoneAt(pos: number): (typeof HAND_POSITIONS)[number] {
  return pos < ZONE_P_CORRECT
    ? HAND_POSITIONS[0]
    : pos < ZONE_P_RIM
      ? HAND_POSITIONS[1]
      : pos < ZONE_P_FULL
        ? HAND_POSITIONS[2]
        : HAND_POSITIONS[3];
}

/**
 * Owner device pass 2026-08-27 marked STEREO "explain better / EZ". The four
 * notes were correct and unreadable: COINCIDENT, figure-8, mono fold-down and
 * mono-compatible all in the first breath, with nothing saying what the
 * technique IS or when you would reach for it. Each entry now leads with a
 * plain sentence and a "reach for it when" line; `note` keeps the precise
 * geometry for the reader who wants it, one layer down.
 */
const STEREO_TECHS: {
  key: 'xy' | 'ortf' | 'ab' | 'ms';
  label: string;
  from: string;
  /** No-jargon: what the two mics are actually doing. */
  plain: string;
  /** When an engineer picks this one. */
  use: string;
  /** What happens when the two channels are summed to one speaker. */
  mono: string;
  note: string;
}[] = [
  {
    key: 'xy',
    label: 'XY',
    from: 'LEVEL',
    plain: 'Two mics in the same spot, angled apart like a V.',
    use: 'Reach for it when the mix might get summed to mono (left and right mixed into one) — a club, a broadcast feed, a phone speaker.',
    mono: 'Safe. Nothing cancels, because both mics hear the sound at the same instant.',
    note: 'Two cardioids COINCIDENT (capsules stacked over one point) at ~90°. The only difference between the channels is LEVEL, so the image is narrow but rock-solid.',
  },
  {
    key: 'ortf',
    label: 'ORTF',
    from: 'LEVEL+TIME',
    plain: 'Two mics spaced about as far apart as your ears, angled outward.',
    use: 'The safe default for a room, a choir, an acoustic guitar — it sounds as if you were standing there.',
    mono: 'Good. The spacing is small enough that summing takes away the width but changes the tone only a little.',
    note: 'Two cardioids 17 cm apart at 110° — deliberately ear-like. Each channel differs in LEVEL and in a fraction of a millisecond of TIME, which is exactly how your own hearing places a sound.',
  },
  {
    key: 'ab',
    label: 'AB',
    from: 'TIME',
    plain: 'Two mics set well apart, both aimed straight ahead.',
    use: 'Reach for it when you want a big, wide, open sound — an orchestra, a piano, an ensemble.',
    mono: 'Risky. Wide spacing means a sound reaches the two mics at different times, so summing can comb-filter it and leave it hollow.',
    note: 'Two spaced omnis facing forward. The channels differ almost entirely in arrival TIME. Widest image of the four, and the least predictable when summed to mono.',
  },
  {
    key: 'ms',
    label: 'MID-SIDE',
    from: 'MIX',
    plain: 'One mic forward, one sideways — you set the width afterwards, not now.',
    use: 'Reach for it when you cannot re-record: film, live capture, anything you only get one take of.',
    mono: 'Perfectly safe. In mono the sideways mic cancels itself out, and you are left with the forward mic alone.',
    note: 'Cardioid forward (MID) + figure-8 sideways (SIDE) at one point. The pair is decoded to left/right later, so WIDTH becomes a mix decision you can still change.',
  },
];

const MISTAKES: { kind: 'correct' | 'grille' | 'cup' | 'away' | 'far' | 'switch' | 'antenna'; title: string; note: string }[] = [
  { kind: 'correct', title: '✅ Correct grip', note: 'Hand below the grille, capsule pointed at the mouth, a hand-width away.' },
  { kind: 'grille', title: '❌ Holding the grille', note: 'Fingers on the grille color the sound and start to distort the pickup pattern.' },
  { kind: 'cup', title: '❌ Cupping the grille', note: 'The hand blocks the rear ports — the pattern collapses and feedback becomes much more likely.' },
  { kind: 'away', title: '❌ Pointing away', note: 'The most sensitive axis misses the mouth — thin, quiet, off-axis sound.' },
  { kind: 'far', title: '❌ Too far away', note: 'Level drops and the room takes over — distant, roomy, feedback-prone.' },
  { kind: 'switch', title: '❌ Covering the switch', note: 'A hand over the switch can mute the mic mid-sentence (wired or wireless).' },
  { kind: 'antenna', title: '❌ Blocking the antenna', note: 'On wireless mics, a hand over the transmitter antenna can cause dropouts.' },
];

// ── Small shared bits ────────────────────────────────────────────────────────

function IllustrationBadge({ text }: { text?: string }) {
  // One plain sentence-case note (owner's decision 3, 2026-11-14; checker K1).
  return <Text style={styles.modelNote}>{text ?? 'An illustrative model drawn from the equations. It is not a measurement.'}</Text>;
}

/** A thin labeled meter bar (RN — works on every client). */
/**
 * A bar whose LENGTH encodes a level/share/amount — so per the app-wide
 * amplitude standard it must wear the ramp, not a flat colour (owner
 * 2026-08-28; ruling of record 2026-08-16 in levelColor.ts: "a bar whose SIZE
 * encodes a level must show the RAMP climbing from silence (blue) up to the
 * level's colour — the peak colour belongs only at the TIP").
 *
 * Every bar on this screen used to be painted one hardcoded hex (green for
 * DIRECT, blue for ROOM, green/red for VIBRATION), which said nothing about
 * magnitude and contradicted the standard the rest of the app follows.
 */
function MeterBar({ label, frac }: { label: string; frac: number }) {
  const f = Math.max(0, Math.min(1, frac));
  return (
    <View style={{ gap: 3 }}>
      <Text style={styles.meterLabel}>{label}</Text>
      <View style={styles.meterTrack}>
        <LinearGradient
          colors={rampColors(f)}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={[styles.meterFill, { width: `${Math.max(2, Math.min(100, f * 100))}%` }]}
        />
      </View>
    </View>
  );
}

type SectionProps = {
  viz: MsVizModule | null;
  focused: boolean;
  help: (k?: string) => void;
  /** Shared well header: honest no-Skia card + title + blurb. First thing in
   *  every section's scroll region. */
  wellTop: ReactNode;
  /** Shared well footer: the guided-lesson entry row (+ the in-flow NEXT on
   *  the two reading pages; a rack appends its own). */
  wellBottom: ReactNode;
};

// ── 0 · Inside the capsule — the generator (react-native-svg, works on every
//    client; does NOT use the Skia viz module). PURE READING — no operable
//    controls — so this section is a plain scroll: the tall portrait cutaway
//    (width/0.7732 ≈ 1.3× width) reads in-flow, where it fits. ───────────────

function CapsuleSection({ focused, help, wellTop, wellBottom }: SectionProps) {
  const [width, setWidth] = useState(0);
  // + the bottom inset (toddler pass 2026-10-13): the in-flow NEXT sat under
  // Android's three-button bar.
  const insets = useSafeAreaInsets();
  return (
    <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: 30 + insets.bottom }]}>
      {wellTop}
      {/* panelCard consumes 24 padding + 2 border → content box is −26. */}
      <View onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width) - 26)}>
        {width > 0 ? (
          <View style={styles.panelCard}>
            {/* Legibility pass 2026-09-25: the cutaway is dense, so it gets a
                ⤢ FULL SCREEN button directly UNDER it (ExpandableFigure —
                never over the drawing). No controls travel: this section is
                pure reading. Height = width ÷ MIC_ASPECT, the SVG's own shape,
                so nothing stretches at any zoom. */}
            <ExpandableFigure
              width={width}
              aspect={MIC_ASPECT}
              render={(w) => <MicCutaway width={w} running={focused} />}
              badge="A model cutaway: the coil’s travel is exaggerated about 1,000×; amber is the induced current."
              title="INSIDE THE CAPSULE"
            />
            <IllustrationBadge text="A moving-coil dynamic cutaway, an illustrative model: the coil’s travel is exaggerated about 1,000×; amber is the induced current (⊗/⊙ mark its direction, and flip as it reverses)." />
            <DisplayGuideButton onPress={() => help('capsule')} />
            <Text style={styles.readout}>e = B · l · v (field × wire length × speed) — voltage tracks the coil’s VELOCITY</Text>
            {/* Starts CLOSED (owner 2026-11-21: "Build all 40", collapsed-sections proposal): extra reading, one tap away. */}
            <CollapsibleSection title="WHAT'S HAPPENING" startOpen={false} onHelp={() => help('capsule')}>
              <Text style={styles.caption}>
                A dynamic mic is a tiny generator — a speaker run in reverse. Sound pressure moves the diaphragm, the diaphragm moves a coil of wire through the magnet’s gap, and moving a wire through a magnetic field induces a voltage — e = B·l·v. The output follows the coil’s SPEED, not its position: it peaks when the coil moves fastest and reverses every half-cycle (watch the coil: the glow is brightest as it passes the middle, and the ⊗/⊙ markers flip where it stops and turns back). The little humbucking coil outside the gap cancels stray hum. The rear port and phase-shift felt (felt that slows sound coming in the rear port) are what make it directional — the same parts that explain POLAR, PROXIMITY and the cutaway in HAND GRIP.
              </Text>
            </CollapsibleSection>
          </View>
        ) : null}
      </View>
      {wellBottom}
    </ScrollView>
  );
}

// ── 1 · Polar patterns — the star drag surface, pinned on the stage ─────────

function PolarSection({ viz, focused, help, wellTop, wellBottom }: SectionProps) {
  // The lab's single richest interaction — dragging the source — had NO
  // visible affordance once the badge stopped carrying it (learning pass
  // 2026-08-31: "the #1 learning defect"). A chip on the glass invites the
  // drag and clears the moment the first pan is granted.
  const [dragged, setDragged] = useState(false);
  const [patIdx, setPatIdx] = useState(1);
  // The source is a FREE position in canvas px, not an angle on a fixed
  // radius. It spawns at the old 35° / near-edge spot once the stage reports
  // its glass size, then may be dragged anywhere (collision-clamped off the
  // mic). The drag lives ON the stage — outside every ScrollView — so the old
  // InteractionZone scroll-lock is retired here.
  const [dims, setDims] = useState<{ w: number; h: number } | null>(null);
  const [src, setSrc] = useState<{ x: number; y: number } | null>(null);
  const dimsRef = useRef(dims);
  dimsRef.current = dims;
  // Glass resized (stage auto-drop on rotation/short viewports): re-clamp a
  // dragged source back inside the new bounds.
  useEffect(() => {
    if (dims) setSrc((s) => (s ? clampPolarSource(s.x, s.y, dims.w, dims.h) : s));
  }, [dims]);

  const pat = PATTERNS[patIdx];
  const eff = src ?? (dims ? defaultPolarSrc(dims.w, dims.h) : null);
  // Polar math UNCHANGED: θ is still measured from the mic's front axis (up).
  const angle =
    eff && dims
      ? Math.round((Math.atan2(eff.x - dims.w / 2, -(eff.y - (dims.h / 2 + POLAR_MIC_DY))) * 180) / Math.PI)
      : 35;
  const g = gainAt(pat.a, pat.b, angle);
  const angle360 = ((angle % 360) + 360) % 360;

  const params: DockParam[] = [
    {
      kind: 'options',
      id: 'pattern',
      label: 'PATTERN',
      valueLabel: pat.label,
      options: PATTERNS.map((p) => ({ id: p.key, label: p.label, blurb: p.blurb })),
      selectedId: pat.key,
      onSelect: (id) => {
        const i = PATTERNS.findIndex((p) => p.key === id);
        if (i >= 0) setPatIdx(i);
      },
      sticky: true, // A/B the patterns while the field redraws — the lesson
      helpKey: 'polar_pattern',
    },
  ];

  return (
    <RackUnit
      initialParam="pattern"
      params={params}
      onHelp={help}
      stage={{
        size: 'L', // the pickup field IS the lab — earns the tall glass
        fullScreen: true, // full-screen build 2026-09-30: the rack shows ⤢ FULL SCREEN; the drag and the field zoom together (PolarStage)
        // De-laminated (design+learning pass 2026-08-31): the badge carries the
        // HONESTY claim + the model's equation only. The operating instruction
        // ("drag the speaker anywhere") lived at the badge's clamped tail and
        // was amputated at phone width — an instruction should never ride
        // inside a disclosure. It now lives on the glass as a chip that clears
        // on the first drag.
        badge:
          'CONCEPTUAL PICKUP FIELD — ILLUSTRATIVE MODEL, NOT A MEASURED POLAR RESPONSE · color = the pattern’s sensitivity by angle, r(θ) = |A + B·cosθ|, × 1/d distance falloff',
        onGuide: () => help('polar_pattern'),
        bezel: [
          { k: 'PATTERN', v: pat.label, helpKey: 'polar_pattern' },
          { k: 'SOURCE', v: dims ? `${angle360}°` : '—', helpKey: 'polar_pattern' },
          {
            k: 'PICKUP',
            v: !dims ? '—' : g < 0.05 ? 'NULL ≤−26 dB' : `${fmtDb1(20 * Math.log10(g))} dB`,
            tint: g < 0.05 ? '#ff6b5e' : undefined,
            flex: 1.3,
            helpKey: 'polar_pattern',
          },
        ],
        render: (w, h) => (
          <PolarStage
            w={w}
            h={h}
            viz={viz}
            a={pat.a}
            b={pat.b}
            eff={eff}
            dims={dims}
            dimsRef={dimsRef}
            onDims={(gw, gh) => setDims((d) => (d && d.w === gw && d.h === gh ? d : { w: gw, h: gh }))}
            dragged={dragged}
            onDragged={() => setDragged(true)}
            setSrc={setSrc}
            running={focused}
          />
        ),
      }}
    >
      {wellTop}
      {/* Stays OPEN (owner 2026-11-21 build of the collapsed-sections proposal): it glosses
          "monitor wedge" before the check asks about it (MI-03), so it is not folded. */}
      <CollapsibleSection title="WHAT'S HAPPENING" onHelp={() => help('polar_pattern')}>
        <Text style={styles.caption}>
          The pattern is the mic’s sensitivity by direction. Cardioid rejects the rear, where the monitor
          wedge (a floor speaker pointing back at the performer) sits. Figure-8 has two lobes and two deep side nulls. Omni hears everything —
          no up-close bass boost (proximity effect), no null to aim. These shapes are drawn as if no
          wall reflected any sound. In a real room, reflections reach the null too, so a cardioid’s
          rear is often only 10–20 dB down, not silent.
        </Text>
      </CollapsibleSection>
      <CheckQuestion
        spec={{
          question: 'Where does the monitor wedge go for a cardioid vocal mic?',
          options: [
            'In front of the mic, facing the singer',
            'Behind the mic, in the null',
            'Anywhere — the mic cannot hear a wedge',
          ],
          why: { 0: 'In front is where the mic hears best, so the wedge would feed straight back. Drag the speaker there and read PICKUP.', 2: 'Drag the speaker around and read PICKUP: in most directions the mic hears the wedge clearly.' },
          correctIdx: 1,
          reveal:
            'Cardioid’s null points straight behind the mic — that is where the wedge sits, which is why cardioid is the usual choice for live vocals. Cover the rear ports (the small openings behind the grille that make it directional; HAND GRIP shows how) and that null disappears.',
          wrongHint: 'Drag the speaker behind the mic and watch the PICKUP cell hit NULL.',
        }}
      />
      {wellBottom}
    </RackUnit>
  );
}
/**
 * The polar glass — one instance on the glass, a second inside FULL SCREEN
 * (full-screen build 2026-09-30, hard rule D35). The source lives in GLASS
 * points: the glass instance records the glass size (`dims`), the full-screen
 * instance reports that shape so its box is the glass × scale at every zoom
 * step and sideways, and PolarPatternView paints through a <Group> scaled by
 * StageTextScale. Each instance owns its OWN PanResponder, dividing the
 * finger by its own scale, so a drag at 2× lands on the same glass point the
 * bezel's SOURCE angle is read from. The drag-discovery chip grows with the
 * picture.
 */
function PolarStage({
  w,
  h,
  viz,
  a,
  b,
  eff,
  dims,
  dimsRef,
  onDims,
  dragged,
  onDragged,
  setSrc,
  running,
}: {
  w: number;
  h: number;
  viz: MsVizModule | null;
  a: number;
  b: number;
  eff: { x: number; y: number } | null;
  dims: { w: number; h: number } | null;
  dimsRef: MutableRefObject<{ w: number; h: number } | null>;
  onDims: (w: number, h: number) => void;
  dragged: boolean;
  onDragged: () => void;
  setSrc: (p: { x: number; y: number }) => void;
  running: boolean;
}) {
  const full = useContext(StageInFullScreen);
  const report = useContext(StageAspectReport);
  const ts = useStageTextScale();
  useEffect(() => {
    if (full && dims) report?.aspect(dims.w / dims.h, 0);
  }, [full, report, dims]);
  const tsRef = useRef(ts);
  tsRef.current = ts;
  const posBaseRef = useRef({ x: 0, y: 0 }); // anchored-drag base — see onPanResponderGrant
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_e, gs) => Math.abs(gs.dx) > 4 || Math.abs(gs.dy) > 4,
      onPanResponderGrant: (e, gs) => {
        onDragged(); // clears the drag-discovery chip
        // Anchor to the gesture START (owner 2026-08-23): base = location − dx —
        // in glass points (÷ the instance's scale).
        const k = tsRef.current;
        posBaseRef.current = { x: (e.nativeEvent.locationX - gs.dx) / k, y: (e.nativeEvent.locationY - gs.dy) / k };
      },
      onPanResponderMove: (_e, gs) => {
        // Free positioning: the head follows the finger. base + gestureState
        // reproduces the true finger position without re-basing, so it no longer
        // teleports when the finger leaves the canvas bounds. The ONLY limit is
        // the collision floor against the mic's silhouette.
        const d = dimsRef.current;
        if (!d) return;
        const k = tsRef.current;
        setSrc(clampPolarSource(posBaseRef.current.x + gs.dx / k, posBaseRef.current.y + gs.dy / k, d.w, d.h));
      },
      onPanResponderTerminationRequest: () => false,
    }),
  ).current;
  return (
    <View
      style={{ width: w, height: h }}
      // Only the GLASS instance measures: the full-screen box is derived from it.
      onLayout={full ? undefined : () => onDims(w, h)}
      {...pan.panHandlers}
    >
      {/* Android gesture nav: a drag that starts at the screen edge must not
          start the system back gesture (modules/ape-gesture-exclusion; the
          stage band, so lane 48 + 140 stays inside the 200 dp per-edge cap).
          Renders nothing on iOS, web and builds without the module. */}
      <GestureExclusionZone maxHeightDp={STAGE_BAND_DP} />
      {viz && eff ? (
        <PolarViz viz={viz} width={w} height={h} a={a} b={b} src={eff} running={running} />
      ) : viz ? null : (
        <VizUnavailableCard />
      )}
      {!dragged ? (
        <View
          pointerEvents="none"
          style={[styles.dragChip, { bottom: 10 * ts, borderRadius: 7 * ts, paddingHorizontal: 10 * ts, paddingVertical: 5 * ts }]}
        >
          <Text style={[styles.dragChipText, { fontSize: 10.5 * ts, letterSpacing: 1.4 * ts }]}>DRAG THE SPEAKER — ANYWHERE</Text>
        </View>
      ) : null}
    </View>
  );
}
function PolarViz({
  viz,
  width,
  height,
  a,
  b,
  src,
  running,
}: {
  viz: MsVizModule;
  width: number;
  height: number;
  a: number;
  b: number;
  src: { x: number; y: number };
  running: boolean;
}) {
  const phase = viz.usePhaseClock(running, 0.7);
  return <viz.PolarPatternView phase={phase} width={width} height={height} a={a} b={b} srcX={src.x} srcY={src.y} />;
}

// ── 2 · Distance ────────────────────────────────────────────────────────────

function DistanceSection({ viz, focused, help, wellTop, wellBottom }: SectionProps) {
  const [d01, setD01] = useState(0.3);
  const inches = Math.round(4 + d01 * 44);
  const relDb = -20 * Math.log10(inches / 4);
  // DIRECT-to-REVERBERANT SHARE (fix 2026-08-28 — owner marked these bars "NOT
  // WORKING"). They were `6 / inches` (a hyperbola that spent almost all its
  // travel in the first few percent of the fader) and a hard literal `0.32`
  // that could never move at all — so the ROOM bar AND the ROOM bezel % were
  // frozen for every distance.
  //
  // Now both bars show each source's SHARE of what the mic picks up, which is
  // the actual lesson the caption already states ("beyond that, the room starts
  // winning"). Direct energy obeys the inverse-square law from the 4-inch
  // reference; the room's reverberant energy really is ~constant, so the SHARE
  // is what moves. ROOM_E is set so the two cross at ~12 in — the critical
  // distance, matching the stated 4–12 in working range.
  const directE = Math.pow(4 / inches, 2);
  const ROOM_E = Math.pow(4 / 12, 2); // equal shares at 12 in
  const direct = directE / (directE + ROOM_E);
  const room = ROOM_E / (directE + ROOM_E);
  const glass = useGlassSize();

  const params: DockParam[] = [
    {
      kind: 'fader',
      id: 'dist',
      label: 'DISTANCE',
      value: d01,
      onChange: setD01,
      format: () => `${inches} in · ${fmtDb1(relDb)} dB vs 4 in`,
      formatShort: () => `${inches} in`,
      helpKey: 'distance',
    },
  ];

  return (
    <RackUnit
      initialParam="dist"
      params={params}
      onHelp={help}
      stage={{
        size: 'M',
        fullScreen: true, // full-screen build 2026-09-30: the rack shows ⤢ FULL SCREEN; the scene zooms as one (DistanceView's scaled Group)
        badge: 'CONCEPTUAL SOUND FIELD — ILLUSTRATIVE MODEL, NOT A MEASUREMENT · direct energy fading into the room glow; wavefronts slowed for visibility',
        onGuide: () => help('distance'),
        bezel: [
          { k: 'DIST', v: `${inches} in`, helpKey: 'distance' },
          // Level-bearing readouts wear the amplitude ramp (owner 2026-08-28):
          // LEVEL is a real dB value; DIRECT/ROOM are shares of what the mic
          // hears, so each is tinted by its own magnitude rather than by a
          // fixed identity colour.
          { k: 'LEVEL', v: `${fmtDb1(relDb)} dB`, tint: levelColorForDb(relDb, -24, 0), helpKey: 'distance' },
          { k: 'DIRECT', v: `${Math.round(direct * 100)}%`, tint: levelColor(direct), helpKey: 'distance' },
          { k: 'ROOM', v: `${Math.round(room * 100)}%`, tint: levelColor(room), helpKey: 'distance' },
        ],
        render: (w, h) => (
          <GlassShape w={w} h={h} glass={glass}>
            {viz ? <DistanceViz viz={viz} width={w} height={h} d01={d01} running={focused} /> : <VizUnavailableCard />}
          </GlassShape>
        ),
      }}
    >
      {wellTop}
      <MeterBar label="DIRECT SOUND — share of what the mic hears" frac={direct} />
      <MeterBar label="ROOM SOUND — share of what the mic hears" frac={room} />
      <CheckQuestion
        spec={{
          question: 'You back off from 4 in to 16 in. What changes most about what the mic hears?',
          options: [
            'It just gets quieter — turn up the gain and nothing else changes',
            'The balance flips — the room overtakes the direct sound',
            'The pitch drops as distance grows',
          ],
          why: { 0: 'Watch the two bars: getting quieter is not all that changes. One bar overtakes the other.', 2: 'Distance does not change pitch. Watch the DIRECT and ROOM bars instead.' },
          correctIdx: 1,
          reveal:
            'Direct sound obeys the inverse-square law; the room’s reverberant level barely changes. Past the crossing point (the critical distance, ~12 in here) the room wins — and gain cannot fix it, because turning the gain up brings the room up too.',
          wrongHint: 'Move the DISTANCE fader past 12 inches and watch which bar overtakes the other.',
        }}
      />
      {/* Starts CLOSED (owner 2026-11-21: "Build all 40", collapsed-sections proposal): extra reading, one tap away. */}
      <CollapsibleSection title="WHAT'S HAPPENING" startOpen={false} onHelp={() => help('distance')}>
        <Text style={styles.caption}>
          Halving the distance gains ~6 dB of DIRECT sound while the room’s reverberant energy stays
          put — so what changes is the BALANCE, and that ratio is what “close” sounds like. The two
          bars are each source’s share of what the mic picks up. In this model they cross at about 12
          inches (the critical distance): closer than that you mostly record the talker, farther than
          that the room. In a real room the crossing point depends on the room and the mic, and is often
          farther. For speech, a mic is usually about 4–12 inches from the mouth.
        </Text>
      </CollapsibleSection>
      {wellBottom}
    </RackUnit>
  );
}
function DistanceViz({ viz, width, height, d01, running }: { viz: MsVizModule; width: number; height: number; d01: number; running: boolean }) {
  const phase = viz.usePhaseClock(running, 0.55);
  return <viz.DistanceView phase={phase} width={width} height={height} dist01={d01} />;
}

// ── 3 · Proximity effect ────────────────────────────────────────────────────

const PROX_CHECK: CheckSpec = {
  question: 'Which microphone gets BASSIER as you move in close?',
  options: [
    'Any microphone — closeness always adds bass',
    'Directional mics only — omnis have no proximity effect',
    'Only large-diaphragm studio mics',
  ],
  why: { 0: 'Switch MIC to OMNI and watch the curve: does closeness still add bass?', 2: 'Diaphragm size is not the cause. Switch MIC between CARDIOID and OMNI, move DISTANCE, and watch which design keeps a flat curve.' },
  correctIdx: 1,
  reveal:
    'Proximity effect comes from the PRESSURE-GRADIENT design that makes a mic directional — the same rear ports that create the cardioid pattern create the up-close bass boost. An omni is a pure pressure mic: no ports, no gradient, no proximity effect.',
  wrongHint: 'Switch MIC between CARDIOID and OMNI, then move DISTANCE. Which curve does not change?',
};

function ProximitySection({ viz, focused, help, wellTop, wellBottom }: SectionProps) {
  // Distance is a continuous control (owner 2026-08-05): slide DISTANCE to
  // bring the mic in toward the mouth and watch the low-shelf grow.
  // SAME DIRECTION AS MODULE 3 (lab fix round 2026-11-14, G1 module 4: here
  // right moved the mic IN, in Module 3 right moved it OUT): d01 = 0 close
  // (1 in) → 1 far (12 in), starting far, so right = farther in both.
  const [d01, setD01] = useState(1);
  const [directional, setDirectional] = useState(true);
  const inches = Math.round((1 + d01 * 11) * 10) / 10;
  const boostDb = proxBoostForInches(inches);
  const glass = useGlassSize();

  const params: DockParam[] = [
    {
      kind: 'fader',
      id: 'dist',
      label: 'DISTANCE',
      value: d01,
      onChange: setD01,
      // OMNI has no proximity effect: the lane said "+N dB low-shelf" over a
      // flat curve and a FLAT bezel (slider audit 2026-10-14).
      format: () =>
        !directional ? `${inches} in · omni — no boost` : inches >= 12 ? '12 in · no extra boost' : `${inches} in · +${boostDb} dB low-shelf`,
      formatShort: () => `${inches} in`,
      helpKey: 'proximity',
    },
    {
      kind: 'options',
      id: 'micpat',
      label: 'MIC',
      valueLabel: directional ? 'CARDIOID' : 'OMNI',
      options: [
        { id: 'cardioid', label: 'CARDIOID', blurb: 'Directional mics get their pattern from a pressure-GRADIENT design. That same design boosts the bass up close, which is called the proximity effect.' },
        { id: 'omni', label: 'OMNI', blurb: 'A pure pressure design: no gradient, so NO proximity effect — the same bass at any distance. Watch the curve stay flat.' },
      ],
      selectedId: directional ? 'cardioid' : 'omni',
      onSelect: (id) => setDirectional(id === 'cardioid'),
      sticky: true, // A/B the two designs while the curve reacts — the lesson
      helpKey: 'proximity',
    },
  ];

  return (
    <RackUnit
      initialParam="dist"
      params={params}
      onHelp={help}
      stage={{
        size: 'L', // approach scene + response curve stack on one glass
        fullScreen: true, // legibility pass 2026-09-25: the rack shows ⤢ FULL SCREEN and docks the controls inside
        badge: 'ILLUSTRATIVE — conceptual approach scene + a simplified bass-boost (low-shelf) curve; real mics vary by design',
        onGuide: () => help('proximity'),
        bezel: [
          { k: 'DIST', v: `${inches} in`, helpKey: 'proximity' },
          {
            k: 'BOOST',
            v: directional ? (boostDb > 0 ? `+${boostDb} dB` : 'NONE') : 'FLAT',
            // Magnitude → the ramp (same window PROX_STOPS justifies), never
            // hand-typed stoplight hexes.
            tint: levelColorForDb(boostDb, -8, 12),
            helpKey: 'proximity',
          },
          { k: 'MIC', v: directional ? 'CARDIOID' : 'OMNI', helpKey: 'proximity' },
        ],
        render: (w, h) => {
          if (!viz) return <VizUnavailableCard />;
          const sceneH = Math.round(h * 0.5);
          // GlassShape (2026-09-30): sideways, the full-screen box keeps the
          // glass's shape, so the glass-point scene never collapses.
          return (
            <GlassShape w={w} h={h} glass={glass}>
              <View style={{ width: w, height: h }}>
                <ProxApproachViz viz={viz} width={w} height={sceneH} inches={inches} boostDb={boostDb} directional={directional} running={focused} />
                <viz.ResponseCurveView
                  width={w}
                  height={h - sceneH}
                  dbAt={(f) => (directional ? viz.proximityDb(f, boostDb) : 0)}
                  floorDb={0}
                  ceilDb={12}
                  vStops={directional ? PROX_STOPS : undefined}
                />
              </View>
            </GlassShape>
          );
        },
      }}
    >
      {wellTop}
      {/* Starts CLOSED (owner 2026-11-21: "Build all 40", collapsed-sections proposal): extra reading, one tap away. */}
      <CollapsibleSection title="WHAT'S HAPPENING" startOpen={false} onHelp={() => help('proximity')}>
        <Text style={styles.caption}>
          Radio-voice warmth IS this effect, used on purpose. It is also why a singer whose lips
          touch the mic can sound muddy — and one reason most channel strips have a high-pass filter, which cuts
          the lowest bass.
        </Text>
      </CollapsibleSection>
      <CheckQuestion spec={PROX_CHECK} />
      {wellBottom}
    </RackUnit>
  );
}
function ProxApproachViz({
  viz,
  width,
  height,
  inches,
  boostDb,
  directional,
  running,
}: {
  viz: MsVizModule;
  width: number;
  height: number;
  inches: number;
  boostDb: number;
  directional: boolean;
  running: boolean;
}) {
  const phase = viz.usePhaseClock(running, 0.55);
  return (
    <viz.ProximityApproachView
      phase={phase}
      width={width}
      height={height}
      inches={inches}
      boostDb={boostDb}
      directional={directional}
    />
  );
}

// ── 4 · Off-axis response ───────────────────────────────────────────────────

function OffAxisSection({ viz, help, wellTop, wellBottom }: SectionProps) {
  const [angle, setAngle] = useState(0);
  const glass = useGlassSize();

  const params: DockParam[] = [
    {
      kind: 'fader',
      id: 'angle',
      label: 'ANGLE',
      // Continuous sweep 0–180° — the lane IS the old chip row, made smooth.
      value: angle / 180,
      onChange: (v) => setAngle(Math.round(Math.max(0, Math.min(1, v)) * 180)),
      format: () => `${angle}° off-axis`,
      formatShort: () => `${angle}°`,
      helpKey: 'off_axis',
    },
    {
      kind: 'options',
      id: 'preset',
      label: 'PRESET',
      valueLabel: OFF_ANGLES.includes(angle) ? `${angle}°` : '·',
      options: OFF_ANGLES.map((a) => ({ id: String(a), label: `${a}°` })),
      selectedId: OFF_ANGLES.includes(angle) ? String(angle) : null,
      onSelect: (id) => setAngle(Number(id)),
      sticky: true, // A/B the canonical angles while the curve reacts
      helpKey: 'off_axis',
    },
  ];

  return (
    <RackUnit
      initialParam="angle"
      params={params}
      onHelp={help}
      stage={{
        size: 'L', // mic diagram + response curve stack on one glass
        fullScreen: true, // legibility pass 2026-09-25: the rack shows ⤢ FULL SCREEN and docks the controls inside
        badge: 'ILLUSTRATIVE — overall level loss off-axis + highs rolling off faster as the angle grows',
        onGuide: () => help('off_axis'),
        bezel: [
          { k: 'ANGLE', v: `${angle}°`, helpKey: 'off_axis' },
          { k: '@100 Hz', v: viz ? `${fmtDb1(viz.offAxisDb(100, angle))} dB` : '—', helpKey: 'off_axis' },
          { k: '@8 kHz', v: viz ? `${fmtDb1(viz.offAxisDb(8000, angle))} dB` : '—', tint: '#7fd4ff', helpKey: 'off_axis' },
        ],
        render: (w, h) => {
          if (!viz) return <VizUnavailableCard />;
          // The mic panel's 110-pt cap is a glass-point cap: in FULL SCREEN
          // it grows with the step, like everything else (D35).
          const ts = glass.current ? w / glass.current.w : 1;
          const micH = Math.min(110 * ts, Math.round(h * 0.42));
          return (
            <GlassShape w={w} h={h} glass={glass}>
              <View style={{ width: w, height: h }}>
                <viz.OffAxisMicView width={w} height={micH} angleDeg={angle} />
                <viz.ResponseCurveView
                  width={w}
                  height={h - micH}
                  dbAt={(f) => viz.offAxisDb(f, angle)}
                  floorDb={-36} // room for 16 kHz straight behind (−35 dB)
                  ceilDb={6}
                  vStops={OFFAXIS_STOPS}
                />
              </View>
            </GlassShape>
          );
        },
      }}
    >
      {wellTop}
      {/* Starts CLOSED (owner 2026-11-21: "Build all 40", collapsed-sections proposal): extra reading, one tap away. */}
      <CollapsibleSection title="WHAT'S HAPPENING" startOpen={false} onHelp={() => help('off_axis')}>
        <Text style={styles.caption}>
          Off-axis sound is quieter, and it is also DULLER, because the highs fall off faster than the lows.
          That’s why a singer who drifts off-mic sounds dull before they sound quiet, and why good
          off-axis behavior is a mark of a great microphone.
        </Text>
      </CollapsibleSection>
      <CheckQuestion
        spec={{
          question: 'A singer drifts 60° off-mic. What does the audience notice FIRST?',
          options: [
            'The voice only gets quieter, with the same tone',
            'The voice gets duller — the highs go before the level does',
            'Nothing, until they leave the pattern entirely',
          ],
          why: { 0: 'Compare @100 Hz and @8 kHz at 60°: they do not drop by the same amount.', 2: 'At 60° both readouts have already dropped. Watch @8 kHz as you turn the mic.' },
          correctIdx: 1,
          reveal:
            'High frequencies fall off faster off-axis than lows, so tone changes before level. That is why drifting singers sound muffled first — and why smooth off-axis response is a mark of a great microphone.',
          wrongHint: 'Compare the @100 Hz and @8 kHz readouts as you move the ANGLE fader — which one drops faster?',
        }}
      />
      {wellBottom}
    </RackUnit>
  );
}

// ── 6 · Plosives & wind ─────────────────────────────────────────────────────

function PopSection({ viz, focused, help, wellTop, wellBottom }: SectionProps) {
  const [modeIdx, setModeIdx] = useState(0);
  const m = POP_MODES[modeIdx];
  // Magnitude wears the ramp; stoplight hexes stay for verdicts only.
  const blastTint = levelColor(m.pass);
  const glass = useGlassSize();

  const params: DockParam[] = [
    {
      kind: 'options',
      id: 'barrier',
      label: 'BARRIER',
      valueLabel: m.label,
      options: POP_MODES.map((p) => ({ id: p.key, label: p.label, blurb: p.note })),
      selectedId: m.key,
      onSelect: (id) => {
        const i = POP_MODES.findIndex((p) => p.key === id);
        if (i >= 0) setModeIdx(i);
      },
      sticky: true, // A/B the barriers while the blast redraws — the lesson
      helpKey: 'pop_filter',
    },
  ];

  return (
    <RackUnit
      initialParam="barrier"
      params={params}
      onHelp={help}
      stage={{
        size: 'M',
        fullScreen: true, // full-screen build 2026-09-30: the rack shows ⤢ FULL SCREEN; the scene zooms as one (PopFilterView's scaled Group)
        badge: 'CONCEPTUAL — blue = the air blast (wind), amber = the voice; the voice always passes',
        onGuide: () => help('pop_filter'),
        bezel: [
          { k: 'BARRIER', v: m.label, flex: 1.5, helpKey: 'pop_filter' },
          { k: 'BLAST AT CAPSULE', v: `${Math.round(m.pass * 100)}%`, tint: blastTint, flex: 1.5, helpKey: 'pop_filter' },
        ],
        render: (w, h) => (
          <GlassShape w={w} h={h} glass={glass}>
            {viz ? <PopViz viz={viz} width={w} height={h} mode={m.key} running={focused} /> : <VizUnavailableCard />}
          </GlassShape>
        ),
      }}
    >
      {wellTop}
      <MeterBar label="PLOSIVE ENERGY REACHING THE CAPSULE" frac={m.pass} />
      <CollapsibleSection title="WHAT'S HAPPENING" onHelp={() => help('pop_filter')}>
        <Text style={styles.caption}>{m.note}</Text>
        <Text style={styles.caption}>
          “P” and “B” fire a jet of air, not just sound. Most fixes share one idea: break up
          the MOVING AIR before it hits the diaphragm while letting the sound wave through.
        </Text>
      </CollapsibleSection>
      {wellBottom}
    </RackUnit>
  );
}
function PopViz({ viz, width, height, mode, running }: { viz: MsVizModule; width: number; height: number; mode: 'none' | 'pop' | 'foam' | 'blimp'; running: boolean }) {
  const phase = viz.usePhaseClock(running, 0.5);
  return <viz.PopFilterView phase={phase} width={width} height={height} mode={mode} />;
}

// ── 7 · Handling noise & isolation ──────────────────────────────────────────

// ShockMountView draws at a FIXED 262-px internal height (floor strip and
// stand-shake readout live at fixed y) — it is the one non-parametric viz, so
// the stage fits it by uniform scale instead of clipping the bottom readout.
const SHOCK_H = 262;

function ShockSection({ viz, focused, help, wellTop, wellBottom }: SectionProps) {
  const [shock, setShock] = useState(false);
  const glass = useGlassSize();

  // The lab's cleanest single-variable experiment (90% → 15% into the mic) hid
  // behind its weakest control: one dim toggle reading as a caption. Six other
  // sections trained "trays = A/B me" — this is now that idiom, with blurbs
  // (house pattern: conceptual options ship blurbs).
  const params: DockParam[] = [
    {
      kind: 'options',
      id: 'mount',
      label: 'MOUNT',
      valueLabel: shock ? 'SHOCK' : 'RIGID',
      options: [
        {
          id: 'rigid',
          label: 'RIGID MOUNT',
          blurb: 'A hard clip: the stand’s shake passes straight into the body — about 90% arrives at the capsule.',
        },
        {
          id: 'shock',
          label: 'SHOCK MOUNT',
          blurb: 'An elastic cradle: the ring shakes with the stand while the bands soak up most of the shake. About 15% gets through.',
        },
      ],
      selectedId: shock ? 'shock' : 'rigid',
      onSelect: (id) => setShock(id === 'shock'),
      sticky: true, // A/B the mounts while the shake redraws — the lesson
      helpKey: 'shock_mount',
    },
  ];

  return (
    <RackUnit
      initialParam="mount"
      params={params}
      onHelp={help}
      stage={{
        size: 'L',
        fullScreen: true, // full-screen build 2026-09-30: the rack shows ⤢ FULL SCREEN; the 262-pt scene is painted at h ÷ 262 (sharp vectors, labels too)
        badge: 'CONCEPTUAL — the STAND is being shaken (red readout, bottom). The readout above the capsule shows how much of that shake actually arrives at the mic; with a shock mount you can watch the elastic bands soak up most of it.',
        onGuide: () => help('shock_mount'),
        bezel: [
          { k: 'MOUNT', v: shock ? 'SHOCK' : 'RIGID', helpKey: 'shock_mount' },
          // Magnitude, so it wears the ramp rather than a green/red state colour.
          { k: 'INTO MIC', v: shock ? '15%' : '90%', tint: levelColor(shock ? 0.15 : 0.9), helpKey: 'shock_mount' },
        ],
        render: (w, h) => {
          if (!viz) return <VizUnavailableCard />;
          // The scene is PAINTED at h ÷ 262 (ShockMountView's `scale`): the
          // Skia vectors and the two labels are re-drawn sharp at that size,
          // where the old RN transform magnified a glass-sized raster. In
          // FULL SCREEN the box keeps the glass width over 262 (GlassShape
          // fixedH), so every zoom step is the glass scene, larger.
          const s = h / SHOCK_H;
          return (
            <GlassShape w={w} h={h} glass={glass} fixedH={SHOCK_H}>
              <View style={{ width: w, height: h, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                <ShockViz viz={viz} width={w} scale={s} shock={shock} running={focused} />
              </View>
            </GlassShape>
          );
        },
      }}
    >
      {wellTop}
      <MeterBar label="VIBRATION TRANSMITTED INTO THE MIC" frac={shock ? 0.15 : 0.9} />
      {/* Starts CLOSED (owner 2026-11-21: "Build all 40", collapsed-sections proposal): extra reading, one tap away. */}
      <CollapsibleSection title="WHAT'S HAPPENING" startOpen={false} onHelp={() => help('shock_mount')}>
        <Text style={styles.caption}>
          Footsteps, cable tugs and stand knocks travel THROUGH solids into the capsule as
          low-frequency thumps. A shock mount is a soft spring between stand and mic — most of the vibration
          stays in the stand. (The high-pass filter is the electrical version of the same idea.)
        </Text>
      </CollapsibleSection>
      <CheckQuestion
        spec={{
          question: 'Footsteps thump into the recording even though the stage is quiet. How did they get in?',
          options: [
            'Through the air — the mic heard them',
            'Through the floor and stand — vibration conducted through solids',
            'Electrical interference from the lighting rig',
          ],
          why: { 0: 'The stage is quiet, so the air carries little. Watch INTO MIC as you switch mounts.', 2: 'Lights can hum, but they do not thump in step with footsteps. Watch the stand’s shake travel up.' },
          correctIdx: 1,
          reveal:
            'Vibration travels through solids straight into the capsule — no air required. That is what the shock mount is for: the ring shakes with the stand while the elastic bands soak up most of the shake.',
          wrongHint: 'Flip between RIGID and SHOCK and watch the INTO MIC cell: 90% versus 15% of the stand’s shake.',
        }}
      />
      {wellBottom}
    </RackUnit>
  );
}
function ShockViz({ viz, width, scale, shock, running }: { viz: MsVizModule; width: number; scale: number; shock: boolean; running: boolean }) {
  const phase = viz.usePhaseClock(running, 0.8);
  return <viz.ShockMountView phase={phase} width={width} scale={scale} shockMount={shock} />;
}

// ── 5 · Stereo techniques ───────────────────────────────────────────────────

function StereoSection({ viz, help, wellTop, wellBottom }: SectionProps) {
  const [techIdx, setTechIdx] = useState(0);
  const t = STEREO_TECHS[techIdx];
  const glass = useGlassSize();

  const params: DockParam[] = [
    {
      kind: 'options',
      id: 'tech',
      label: 'TECHNIQUE',
      valueLabel: t.label,
      // Tray blurbs describe the SELECTED option live (house pattern), so the
      // plain sentence goes here — the reader is choosing, not studying yet.
      options: STEREO_TECHS.map((s) => ({ id: s.key, label: s.label, blurb: `${s.plain} ${s.use}` })),
      selectedId: t.key,
      onSelect: (id) => {
        const i = STEREO_TECHS.findIndex((s) => s.key === id);
        if (i >= 0) setTechIdx(i);
      },
      sticky: true, // A/B the arrays while the field redraws — the lesson
      helpKey: 'stereo_pair',
    },
  ];

  return (
    <RackUnit
      initialParam="tech"
      params={params}
      onHelp={help}
      stage={{
        size: 'L',
        fullScreen: true, // full-screen build 2026-09-30: the rack shows ⤢ FULL SCREEN; the pair and its field zoom as one (StereoTechniqueView's scaled Group)
        badge: "CONCEPTUAL PICKUP FIELD — ILLUSTRATIVE MODEL, NOT A MEASUREMENT · each capsule’s pattern |A + B·cosθ| × 1/d distance falloff, added together for this technique’s layout · the lit deck at the top is the stage",
        onGuide: () => help('stereo_pair'),
        bezel: [
          { k: 'TECHNIQUE', v: t.label, flex: 1.3, helpKey: 'stereo_pair' },
          { k: 'STEREO FROM', v: t.from, flex: 1.3, helpKey: 'stereo_pair' },
        ],
        render: (w, h) => (
          <GlassShape w={w} h={h} glass={glass}>
            {viz ? <viz.StereoTechniqueView width={w} height={h} tech={t.key} /> : <VizUnavailableCard />}
          </GlassShape>
        ),
      }}
    >
      {wellTop}
      {/* The plain answer sits OUTSIDE the collapsible: a learner who never
          opens "WHAT'S HAPPENING" should still leave knowing what this
          technique is and when to use it. */}
      <Text style={styles.readout}>{t.plain}</Text>
      <Text style={styles.caption}>{t.use}</Text>
      <CollapsibleSection title="WHAT'S HAPPENING" onHelp={() => help('stereo_pair')}>
        <Text style={styles.caption}>
          You have two ears, and you place a sound by the tiny differences between what each one
          hears: which side is LOUDER, and which side it reaches FIRST. Two microphones do the same
          thing — and each technique on this page is a different way of arranging them to
          produce one or both of those differences.
        </Text>
        <Text style={styles.caption}>{t.note}</Text>
        <Text style={styles.caption}>
          IN MONO — {t.mono} Summing to mono really happens: club rigs, broadcast feeds and phone
          speakers all do it. When you choose a technique, weigh its stereo width against how it holds up in
          mono.
        </Text>
      </CollapsibleSection>
      <CheckQuestion
        spec={{
          question: 'The venue sums your feed to mono. Which technique ends up sounding hollow?',
          options: [
            'XY — coincident pairs fall apart in mono',
            'AB — its time differences become phase cancellation',
            'Mid-Side — the side mic cancels the mid',
          ],
          why: { 0: 'XY capsules sit at one spot, so their sound arrives together. Read its IN MONO line.', 2: 'Mid-Side is built to fold down: the side parts cancel and the mid stays. Read its IN MONO line.' },
          correctIdx: 1,
          reveal:
            'AB makes stereo from TIME differences, and summed to one speaker those become comb filtering — the sound goes hollow and phasey. XY differs only in level, so it stays clean in mono. Mid-Side leaves only the MID mic in mono, so it is safe too.',
          wrongHint: 'Read each technique’s IN MONO line — one of the three is built entirely from arrival-time differences.',
        }}
      />
      {wellBottom}
    </RackUnit>
  );
}

// ── 8 · Hand placement — the cupping star ───────────────────────────────────

const CUP_CHECK: CheckSpec = {
  question: 'Cupping a cardioid mic’s grille makes feedback MORE likely because…',
  options: [
    'The hand reflects the monitor’s sound back into the mic',
    'It turns the pattern toward omni, so the null facing the monitor is gone',
    'It boosts the microphone’s output level, so it runs hotter',
  ],
  why: { 0: 'A hand is too small and close to send much back. Watch the rear of the polar panel at FULL CUP.', 2: 'Output level is not the issue. Watch what happens to the null at the back of the pattern.' },
  correctIdx: 1,
  reveal:
    'The cardioid null is what lets the mic sit near a monitor wedge without howling. The rear ports CREATE that null — cover them and the mic hears in nearly every direction, like an omni. The monitor pours straight in, and the engineer must pull the fader down. So a cupped mic ends up quieter in the mix, and its tone is worse too.',
  wrongHint: 'Watch the polar panel as you move the GRIP fader to FULL CUP — what happens to the rear of the pattern?',
};

// HandPlacementView draws at a fixed 216-px height; the drag maps the canvas
// y-range 16…200 → pos 1…0 — both unchanged. The pan handlers wrap the panel
// itself (content-height view), so locationY math is untouched; the stage
// merely centers it in the glass.
const HAND_PANEL_H = 216;

function HandSection({ viz, focused, help, wellTop, wellBottom }: SectionProps) {
  // Starts in the CORRECT zone by construction (ZONE_P_CORRECT ≤ 0.35 < ZONE_P_RIM).
  const [pos, setPos] = useState(ZONE_P_DEFAULT);
  const [why, setWhy] = useState(false);
  const [wellW, setWellW] = useState(0);
  const zone = zoneAt(pos);
  const glass = useGlassSize();

  const params: DockParam[] = [
    {
      kind: 'fader',
      id: 'grip',
      label: 'GRIP',
      value: pos,
      onChange: (v) => setPos(Math.max(0, Math.min(1, v))),
      format: () => zone.label,
      tint: pos >= ZONE_P_RIM ? '#ff6b5e' : zone.good ? '#5bff85' : undefined,
      helpKey: 'hand_position',
    },
    {
      kind: 'options',
      id: 'position',
      label: 'POSITION',
      valueLabel: zone.label,
      options: HAND_POSITIONS.map((p) => ({ id: p.label, label: p.label, blurb: p.note })),
      selectedId: zone.label,
      onSelect: (id) => {
        const p = HAND_POSITIONS.find((x) => x.label === id);
        if (p) setPos(p.pos);
      },
      sticky: true, // A/B the grips while all three panels react — the lesson
      helpKey: 'hand_position',
    },
  ];

  return (
    <RackUnit
      initialParam="grip"
      params={params}
      onHelp={help}
      stage={{
        size: 'L', // three synchronized panels — earns the tall glass
        fullScreen: true, // full-screen build 2026-09-30: the rack shows ⤢ FULL SCREEN; the 216-pt panel and its drag zoom together (HandStage)
        badge: 'THREE SYNCHRONIZED PANELS — mic & hand · polar pattern (ghost = intended cardioid) · frequency response. ILLUSTRATIVE MODEL',
        onGuide: () => help('hand_position'),
        bezel: [
          {
            k: 'GRIP',
            v: zone.label,
            tint: pos >= ZONE_P_RIM ? '#ff6b5e' : zone.good ? '#5bff85' : undefined,
            helpKey: 'hand_position',
          },
          {
            k: 'PATTERN',
            v: pos < ZONE_P_RIM ? 'INTACT' : pos < ZONE_P_FULL ? 'DEGRADING' : 'COLLAPSED',
            tint: pos < ZONE_P_RIM ? '#5bff85' : pos < ZONE_P_FULL ? '#ffd76b' : '#ff6b5e',
            helpKey: 'cupping_why',
          },
        ],
        render: (w, h) => <HandStage w={w} h={h} viz={viz} pos={pos} setPos={setPos} glass={glass} />,
      }}
    >
      {wellTop}
      <Text style={[styles.readout, !zone.good && pos >= ZONE_P_RIM ? styles.readoutBad : null]}>{zone.title}</Text>
      <CollapsibleSection title="WHAT'S HAPPENING" onHelp={() => help('hand_position')}>
        <Text style={styles.caption}>{zone.note}</Text>
      </CollapsibleSection>
      <View style={styles.chipRow}>
        <LabChip label={why ? 'HIDE — WHY IT HAPPENS ▴' : 'WHY IT HAPPENS ▾'} selected={why} onPress={() => setWhy((v) => !v)} onLongPress={() => help('cupping_why')} />
      </View>
      {/* "Blocked" starts exactly where the hand reaches the rim — the same
          onset cupMorph() now uses, so the picture and the physics agree. */}
      <View onLayout={(e) => setWellW(Math.round(e.nativeEvent.layout.width))}>
        {why && wellW > 0 ? <WhyCutaway viz={viz} width={wellW} blocked={pos >= ZONE_P_RIM} help={help} /> : null}
      </View>
      <CheckQuestion spec={CUP_CHECK} />
      {wellBottom}
    </RackUnit>
  );
}

/**
 * The hand-grip glass — one instance on the glass, a second inside FULL
 * SCREEN (full-screen build 2026-09-30, hard rule D35). The panel is a fixed
 * 216-pt drawing: on the glass it sits at scale 1 (shrinking only to fit a
 * short glass); in full screen the box keeps the glass width over 216
 * (GlassShape fixedH) and the panel is PAINTED at h ÷ 216, so each zoom step
 * re-draws it sharp, larger. Each instance owns its own PanResponder and
 * divides the finger by its own scale: the drag maps the canvas y-range
 * 16…200 → pos 1…0 in panel points, unchanged.
 */
function HandStage({
  w,
  h,
  viz,
  pos,
  setPos,
  glass,
}: {
  w: number;
  h: number;
  viz: MsVizModule | null;
  pos: number;
  setPos: (p: number) => void;
  glass: MutableRefObject<GlassSize | null>;
}) {
  const full = useContext(StageInFullScreen);
  const s = full ? h / HAND_PANEL_H : Math.min(1, h / HAND_PANEL_H);
  const sRef = useRef(s);
  sRef.current = s;
  const baseYRef = useRef(0); // anchored-drag base — see onPanResponderGrant
  const pan = useRef(
    PanResponder.create({
      // Claim on TOUCH START — kept from the in-scroll era (harmless on the
      // stage, where no ScrollView competes; the GRIP lane and the POSITION
      // tray remain the no-drag alternatives).
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_e, gs) => Math.abs(gs.dy) > 2,
      onPanResponderGrant: (e, gs) => {
        // Anchor to the gesture's START Y (owner 2026-08-23): base + gestureState.dy
        // reproduces the true finger Y without re-basing, so dragging past the
        // canvas edge no longer whips the hand to the opposite end.
        baseYRef.current = (e.nativeEvent.locationY - gs.dy) / sRef.current;
        setPos(Math.max(0, Math.min(1, 1 - (baseYRef.current - 16) / 184)));
      },
      onPanResponderMove: (_e, gs) => {
        // Drag the hand along the mic body: top of the canvas = full cup.
        const y = baseYRef.current + gs.dy / sRef.current;
        setPos(Math.max(0, Math.min(1, 1 - (y - 16) / 184)));
      },
      onPanResponderTerminationRequest: () => false,
    }),
  ).current;
  return (
    <GlassShape w={w} h={h} glass={glass} fixedH={HAND_PANEL_H}>
      <View style={{ width: w, height: h, justifyContent: 'center' }}>
        <View {...pan.panHandlers}>
          {viz ? <viz.HandPlacementView width={w} pos01={pos} scale={s} /> : <VizUnavailableCard />}
        </View>
      </View>
    </GlassShape>
  );
}

function WhyCutaway({ viz, width, blocked, help }: { viz: MsVizModule | null; width: number; blocked: boolean; help: (k?: string) => void }) {
  return (
    <View style={{ gap: 8 }}>
      {viz ? <CutawayViz viz={viz} width={width} blocked={blocked} /> : <VizUnavailableCard />}
      <IllustrationBadge text="A cutaway: the diaphragm, the front entry (top) and the rear ports (sides). Green dots are sound reaching each entry." />
      <Pressable accessibilityHint="Press and hold for an explanation." onLongPress={() => help('cupping_why')} delayLongPress={300}>
        <Text style={styles.caption}>
          A cardioid is a PRESSURE-GRADIENT design: sound reaches the diaphragm from the front AND
          — through the rear ports — from behind, timed so rear sound cancels itself. Cover the
          ports and only the front path remains: a pressure (omni) mic with none of the intended
          rejection, plus a resonant cavity (your hand) stuck on the front.
        </Text>
      </Pressable>
    </View>
  );
}
function CutawayViz({ viz, width, blocked }: { viz: MsVizModule; width: number; blocked: boolean }) {
  const focused = useIsFocused();
  const phase = viz.usePhaseClock(focused, 0.6);
  return <viz.MicCutawayView phase={phase} width={width} blocked={blocked} />;
}

// ── 9 · Common handheld mistakes — swipeable gallery. PURE READING (no
//    operable controls), so a plain scroll; the horizontal snap carousel is
//    reading and scrolls inside the vertical flow, exactly as before. ────────

function MistakesSection({ viz, help, wellTop, wellBottom }: SectionProps) {
  const [width, setWidth] = useState(0);
  const cardW = Math.max(200, width - 44);
  const insets = useSafeAreaInsets(); // NEXT clears the three-button bar (2026-10-13)
  return (
    <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: 30 + insets.bottom }]}>
      {wellTop}
      {/* panelCard consumes 24 padding + 2 border → content box is −26. */}
      <View onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width) - 26)}>
        {width > 0 ? (
          <View style={styles.panelCard}>
            <DisplayGuideButton onPress={() => help('mistakes')} />
            <ScrollView horizontal pagingEnabled={false} snapToInterval={cardW + 10} decelerationRate="fast" showsHorizontalScrollIndicator={false}>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                {MISTAKES.map((mk) => (
                  <Pressable accessibilityHint="Press and hold for an explanation." key={mk.kind} style={[styles.mistakeCard, { width: cardW }]} onLongPress={() => help('mistakes')} delayLongPress={300}>
                    {viz ? <viz.MistakeIllustration width={cardW - 20} kind={mk.kind} /> : <VizUnavailableCard />}
                    <Text style={styles.mistakeTitle}>{mk.title}</Text>
                    <Text style={styles.caption}>{mk.note}</Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>
            {/* Starts CLOSED (owner 2026-11-21: "Build all 40", collapsed-sections proposal): extra reading, one tap away. */}
            <CollapsibleSection title="WHAT'S HAPPENING" startOpen={false} onHelp={() => help('mistakes')}>
              <Text style={styles.caption}>
                Swipe through the cards. These habits help right away in live sound, presentations, theater,
                houses of worship, and broadcast.
              </Text>
            </CollapsibleSection>
            {/* SPOT THE MISTAKE (learning pass 2026-08-31): the field guide was
                pure reading — a recognition goldmine never asked for
                recognition. Three rounds: the illustration WITHOUT its title,
                name the habit. The reveal names the section that taught the
                principle, which doubles as cumulative review. */}
            {viz ? <SpotTheMistake viz={viz} /> : null}
          </View>
        ) : null}
      </View>
      {wellBottom}
    </ScrollView>
  );
}

/** Three-round recognition drill over the mistake illustrations. */
function SpotTheMistake({ viz }: { viz: MsVizModule }) {
  // Pick 3 distinct ❌ habits once per visit; decoys come from the same pool so
  // every option is a plausible habit name.
  const [rounds] = useState(() => {
    const pool = MISTAKES.filter((m) => m.kind !== 'correct');
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, 3).map((target) => {
      const decoys = shuffled.filter((m) => m.kind !== target.kind).slice(0, 2);
      return { target, options: [target, ...decoys] };
    });
  });
  const clean = (t: string) => t.replace(/^[✅❌]\s*/, '');
  const ORIGIN: Record<string, string> = {
    grille: 'HAND GRIP shows the pattern collapsing',
    cup: 'HAND GRIP shows the pattern collapsing',
    away: 'OFF-AXIS shows the highs dropping fastest',
    far: 'DISTANCE shows the room taking over',
    switch: 'This is stagecraft: a mute switch is often right under the hand',
    antenna: 'This is stagecraft: keep your hand clear of the antenna',
  };
  return (
    <View style={{ gap: 10 }}>
      <Text style={styles.spotEyebrow}>SPOT THE MISTAKE — 3 ROUNDS</Text>
      {rounds.map(({ target, options }, i) => (
        <View key={target.kind} style={{ gap: 6 }}>
          <viz.MistakeIllustration width={200} kind={target.kind} />
          <CheckQuestion
            spec={{
              question: `Round ${i + 1} — what is going wrong in this picture?`,
              options: options.map((o) => clean(o.title)),
              correctIdx: 0,
              reveal: `${clean(target.title)}. ${target.note} (${ORIGIN[target.kind] ?? 'see the field guide'}.)`,
              wrongHint: 'Look at where the hand and the capsule are — then check the matching field-guide card.',
            }}
          />
        </View>
      ))}
    </View>
  );
}

// ── The sectioned shell ─────────────────────────────────────────────────────

// `reading`: a plain-scroll page (no RackUnit), so the host's wellBottom draws
// the in-flow NEXT / FINISH that a rack would append itself.
// MI-04 (owner 2026-11-15, "build waves 1 thru 3", D62): the lab opens on the
// hands-on PICKUP PATTERNS; INSIDE THE CAPSULE moves to the end, "for the
// curious". Units are key-based, so banked credit is untouched by the order.
const SECTIONS: { key: MicSectionId; label: string; title: string; blurb: string; Comp: (p: SectionProps) => React.JSX.Element; reading?: boolean }[] = [
  { key: 'polar', label: 'POLAR', title: 'PICKUP PATTERNS', blurb: 'A microphone hears some directions better than others. Drag the speaker around the mic and watch PICKUP: the pattern is its map of sensitivity.', Comp: PolarSection },
  { key: 'distance', label: 'DISTANCE', title: 'DISTANCE & THE ROOM', blurb: 'Move in and the direct sound wins; back off and the room takes over.', Comp: DistanceSection },
  { key: 'proximity', label: 'PROXIMITY', title: 'PROXIMITY EFFECT', blurb: 'Directional mics get bassier as you move in, which can help or hurt the sound.', Comp: ProximitySection },
  { key: 'offaxis', label: 'OFF-AXIS', title: 'OFF-AXIS RESPONSE', blurb: 'Turn the mic away and the sound gets quieter — and duller.', Comp: OffAxisSection },
  // STEREO moved up beside the placement-physics arc (learning pass
  // 2026-08-31): it was wedged mid-handheld (HANDLING→STEREO→HAND GRIP),
  // breaking both arcs. Physics now runs POLAR…OFF-AXIS→STEREO; practice runs
  // PLOSIVES→HANDLING→HAND GRIP→MISTAKES unbroken.
  { key: 'stereo', label: 'STEREO', title: 'STEREO TECHNIQUES', blurb: 'XY · ORTF · AB · Mid-Side — level differences, time differences, or both.', Comp: StereoSection },
  { key: 'pop', label: 'PLOSIVES', title: 'PLOSIVES & WIND', blurb: '“P” and “B” fire moving air at the diaphragm. Barriers stop the wind, not the voice.', Comp: PopSection },
  { key: 'shock', label: 'HANDLING', title: 'HANDLING NOISE & ISOLATION', blurb: 'Vibration travels through solids into the capsule. A shock mount keeps most of it out.', Comp: ShockSection },
  { key: 'hand', label: 'HAND GRIP', title: 'HOW YOUR HAND CHANGES THE MIC', blurb: 'Everyone has seen a singer cup the mic. Here is exactly what that does.', Comp: HandSection },
  { key: 'mistakes', label: 'MISTAKES', title: 'COMMON HANDHELD MISTAKES', blurb: 'A field guide — what to do, and the six habits to unlearn.', Comp: MistakesSection, reading: true },
  { key: 'capsule', label: 'CAPSULE', title: 'FOR THE CURIOUS: INSIDE THE CAPSULE', blurb: 'How a dynamic mic turns sound into voltage — a coil moving in a magnetic gap.', Comp: CapsuleSection, reading: true },
];

if (__DEV__ && SECTIONS.map((x) => x.key).join(',') !== MIC_PRINCIPLES_UNITS.join(',')) {
  // units.ts can't import SECTIONS (it feeds the boot-loaded completion store,
  // which must stay React-free) — this keeps the two lists honest.
  throw new Error(
    `Mic Principles section keys drifted: SECTIONS has [${SECTIONS.map((x) => x.key).join(', ')}], ` +
      `units.ts says [${MIC_PRINCIPLES_UNITS.join(', ')}]. ` +
      'Update MIC_PRINCIPLES_UNITS in src/screens/lab/micspeaker/units.ts.',
  );
}

export function MicPrinciplesLabScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const focused = useIsFocused();
  const [sectionIdx, setSectionIdx] = useState(0);
  const viz = useState(() => requireMsViz())[0];

  const [lessonKey, setLessonKey] = useState<string | undefined>(undefined);
  const [lessonOpen, setLessonOpen] = useState(false);
  const help = (k?: string) => {
    setLessonKey(k);
    setLessonOpen(true);
  };

  // R6c: mark each section viewed → the Microphone Principles lab completes once
  // all sections have been seen. The unit set is ALSO declared statically in
  // units.ts (which the boot-loaded store reads, so a completion banked offline
  // is retried at launch); this call keeps the runtime registration for the
  // in-lab re-check. The dev guard above keeps the two lists honest.
  useEffect(() => {
    registerLabUnits(MIC_PRINCIPLES_LAB_KEY, MIC_PRINCIPLES_UNITS);
  }, []);
  // "DONE = WORK DONE" (owner's decision 1, 2026-11-14): a module counts when
  // its CHECK YOURSELF card(s) are answered right (MISTAKES: all three picture
  // rounds), not when it is opened. CAPSULE and PLOSIVES have no card: they
  // count when the learner moves on from them with NEXT. Stored credit stays.
  const creditSection = (i: number) => markLabUnit(MIC_PRINCIPLES_LAB_KEY, SECTIONS[i].key);

  /**
   * THE LAB ENDS ON THE WHAT'S-LEFT SCREEN (owner 2026-09-29: "every lab ends
   * with a 'what's left' screen"; keep credit, always allow a redo). FINISH ›
   * on the strip (MISTAKES), the WHAT'S LEFT row in CONTENTS and the in-flow
   * FINISH at the foot of MISTAKES swap LabEndScreen in for the section:
   * sections not yet credited, a jump to each, PRACTISE AGAIN from PICKUP
   * PATTERNS (clears nothing) and DONE.
   */
  const [ending, setEnding] = useState(false);
  const banked = useLabClearedUnits(MIC_PRINCIPLES_LAB_KEY);
  // A failed read of the banked units is said, never shown as all left (owner 2026-10-03, "do 2").
  const progressUnreadable = useLabCompletionUnreadable();
  const openSection = (i: number) => {
    setEnding(false);
    setSectionIdx(i);
  };

  const s = SECTIONS[sectionIdx];

  // THE SHARED LAB NAVIGATION (kit/LabNavBar, owner 2026-09-30): the ten
  // sections are the strip's MODULES; the credited ones read ✓ in CONTENTS.
  const nav = useLabNav({
    units: SECTIONS.map((sec) => ({ id: sec.key, title: sec.title, done: banked.has(sec.key) })),
    index: sectionIdx,
    ending,
    go: (i: number) => {
      if (i === sectionIdx + 1 && MIC_NO_CHECK.has(SECTIONS[sectionIdx].key)) creditSection(sectionIdx);
      openSection(i);
    },
    // CAPSULE, now the last module, has no card: FINISH at its foot counts it,
    // as NEXT does on any other module without one (MI-04).
    finish: () => {
      if (sectionIdx === SECTIONS.length - 1 && MIC_NO_CHECK.has(SECTIONS[sectionIdx].key)) creditSection(sectionIdx);
      setEnding(true);
    },
    unEnd: () => setEnding(false),
  });

  // Shared well header/footer every section places in its scroll region.
  const wellTop = (
    <View style={{ gap: 12 }}>
      {!skiaAvailable ? <VizUnavailableCard /> : null}
      <Text style={styles.sectionTitle}>{s.title}</Text>
      <Text style={styles.body}>{s.blurb}</Text>
    </View>
  );
  // Guided-lesson entry lives at the BOTTOM (owner 2026-07-29, LabShell v2).
  // A reading page (no rack) draws the in-flow NEXT / FINISH after it; a
  // rack section gets the same button from RackUnit under the provider.
  const wellBottom = (
    <>
      <Pressable
        style={styles.lessonRow}
        onPress={() => help(undefined)}
        accessibilityRole="button"
        accessibilityLabel="Open the guided lesson"
      >
        <Text style={styles.lessonRowText}>ⓘ GUIDED LESSON — long-press any control for its own entry</Text>
      </Pressable>
      {s.reading ? <LabNextButton nav={nav} /> : null}
    </>
  );

  return (
    <LabNavProvider value={nav}>
    <View style={[styles.root, { paddingTop: insets.top + 10 }]}>
      {/* The guide overlay is the root's last child; a section change closes
          an open guide. Regions only where a Rack Unit draws them (the two
          reading pages and the end screen have none). */}
      <ScreenGuideHost resetKey={ending ? 'end' : s.key} regions={!ending && !s.reading}>
      <LabHeader
        title="MICROPHONE PRINCIPLES"
        subtitle="How microphones capture sound"
        guide={ending ? MIC_END_GUIDE : MIC_SCREEN_GUIDES[s.key]}
        guideTitle={ending ? 'MICROPHONE PRINCIPLES' : s.title}
      />
      <LabNavBar nav={nav} />
      {/* The RackUnit (or reading scroll) owns everything below the strip —
          it needs the full flex:1 vertical space. Keyed remount per section:
          each section declares its own rack, exactly as it owned its own
          panel before. */}
      <View style={{ flex: 1 }}>
        {ending ? (
          <LabEndScreen
            labTitle="Microphone Principles"
            labId="af_mic_principles"
            units={SECTIONS.map((sec) => ({ id: sec.key, label: sec.title, detail: moduleGoalDetail(MIC_NO_CHECK.has(sec.key) ? 'next' : 'check', MIC_SCREEN_GUIDES[sec.key]?.intro?.learning) }))}
            howItCounts={goalCounts({ next: true })}
            cleared={banked}
            unreadable={progressUnreadable}
            mode="credit"
            onJump={(id) => openSection(Math.max(0, SECTIONS.findIndex((sec) => sec.key === id)))}
            onPracticeAgain={() => openSection(0)}
            onDone={() => safeGoBack(navigation)}
            bottomInset
          />
        ) : (
          <CheckCreditScope key={s.key} onComplete={() => creditSection(sectionIdx)}>
            <s.Comp key={s.key} viz={viz} focused={focused} help={help} wellTop={wellTop} wellBottom={wellBottom} />
          </CheckCreditScope>
        )}
      </View>
      <GuidedLessonSheet
        visible={lessonOpen}
        lesson={getLabLesson('mic')}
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
  // Plain-scroll sections (CAPSULE · MISTAKES — reading only) keep the old
  // page rhythm; rack wells carry their own padding.
  // Tablet (owner 2026-09-29): the section pages sit in the centred card
  // column - the capsule cutaway drew ~990 pt square, labels at 26 pt, the
  // text pushed off the first screen. Figures size off the measured width.
  scroll: { padding: 16, paddingBottom: 30, gap: 12, ...cardColumn },
  sectionTitle: { fontFamily: fonts.oswaldMedium, fontSize: 20, letterSpacing: 0.6, color: colors.textPrimary },
  body: { fontFamily: fonts.barlowRegular, fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  panelCard: { gap: 10, borderRadius: 10, borderWidth: 1, borderColor: '#26262c', backgroundColor: '#131316', padding: 12 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  caption: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17, color: colors.textSub },
  badge: { fontFamily: fonts.oswaldSemiBold, fontSize: 9, letterSpacing: 1, lineHeight: 13, color: colors.textSub },
  modelNote: { fontFamily: fonts.barlowRegular, fontSize: 12, lineHeight: 16, color: colors.textSub },
  readout: { fontFamily: fonts.oswaldSemiBold, fontSize: 14, letterSpacing: 0.5, color: colors.amber },
  readoutBad: { color: '#ff6b5e' },
  meterLabel: { fontFamily: fonts.oswaldSemiBold, fontSize: 10, letterSpacing: 1.1, color: colors.textSecondary },
  meterTrack: { height: 9, borderRadius: 5, backgroundColor: '#1c1c22', overflow: 'hidden' },
  meterFill: { height: 9 },
  mistakeCard: { gap: 6, borderRadius: 9, borderWidth: 1, borderColor: '#26262c', backgroundColor: '#0f0f13', padding: 10 },
  mistakeTitle: { fontFamily: fonts.oswaldMedium, fontSize: 14.5, letterSpacing: 0.4, color: colors.textPrimary },
  // Drag-discovery chip — sits on the glass until the first pan grant.
  dragChip: {
    position: 'absolute',
    bottom: 10,
    alignSelf: 'center',
    borderRadius: 7,
    borderWidth: 1,
    borderColor: 'rgba(255,198,77,.55)',
    backgroundColor: 'rgba(12,12,12,.82)',
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  dragChipText: { fontFamily: fonts.oswaldSemiBold, fontSize: 10.5, letterSpacing: 1.4, color: colors.amber },
  spotEyebrow: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 1.7, color: colors.amberLabel, marginTop: 4 },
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
