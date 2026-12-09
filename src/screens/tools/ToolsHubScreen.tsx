/**
 * ToolsHubScreen — Measurement & Analysis tools dashboard (Booth 2026-07-09v).
 * Reached from the Home carousel's Measurement & Analysis card (left of the
 * Glossary card). Root-stack screen (bottom nav hidden). Lists the five
 * measurement tools with per-tool colored glass keys; each opens its
 * educational info screen (the live engine is Spike 0 — see toolsData notes).
 */
import { memo, useCallback, useEffect, useMemo, useRef, useState, type FC } from 'react';
import { markToolNavigate, markToolTap } from '../../features/tools/devTiming';
import { CoachMark } from '../../components/CoachMark';
import { HelpKey } from '../../components/HelpKey';
import { COACH_KEYS, useCoachMark } from '../../lib/coachMark';
import { runSoon } from '../../lib/afterInteractions';
import { Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { hapticsEnabled } from '../../features/settings/store';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  Line,
  LinearGradient as SvgLinearGradient,
  RadialGradient as SvgRadialGradient,
  Rect,
  Stop,
  type SvgProps,
} from 'react-native-svg';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
// Measurement-tool card strips (Booth 2026-08-17): full-width 2:1 SVG previews
// of each tool's display (replaced the old inline icon glyphs). Imported as
// components via react-native-svg-transformer (metro.config.js). The SVGs are
// the design deliverable — do not restyle/re-export them.
import ToolStripSpl from '../../../assets/tool-strips/tool_01_spl_reference_meter_strip.svg';
import ToolStripRta from '../../../assets/tool-strips/tool_02_spectrum_analyzer_rta_strip.svg';
import ToolStripWaveform from '../../../assets/tool-strips/tool_03_waveform_viewer_strip.svg';
import ToolStripSpectrogram from '../../../assets/tool-strips/tool_04_spectrogram_strip.svg';
import ToolStripRt60 from '../../../assets/tool-strips/tool_05_rt60_reverb_decay_strip.svg';
import ToolStripSignalgen from '../../../assets/tool-strips/tool_06_tone_noise_generator_strip.svg';
import ToolStripHzcounter from '../../../assets/tool-strips/tool_07_frequency_counter_tuner_strip.svg';
import ToolStripMultimeter from '../../../assets/tool-strips/tool_08_pro_audio_multimeter_strip.svg';
import { HomeOrBackKey } from '../../components/nav/HomeOrBackKey';
import { ScreenCircleMenu, goHome } from '../../components/nav/CircleMenu';
import { PlaceArt } from '../../components/nav/CircleMenuPanel';
import { menuClearance } from '../../components/nav/circleMenuPlaces';
import { safeGoBack } from '../../lib/safeGoBack';
import { useEntitlement } from '../../features/commercial/EntitlementProvider';
import { useMemberGate } from '../../features/commercial/useTier';
import { MEMBERSHIP_NOT_CONFIRMED } from '../../features/commercial/tier';
import { CONCEPT_MODULES } from '../../features/tools/learn';
import { colors, fonts } from '../../theme/tokens';
import { AccuracyNote } from '../../components/AccuracyNote';
import { toolByKey, type ToolKey } from './toolsData';
// HUB_LIGHT — the hub's ONE light (overhead softbox key + low ambient) and its
// intensity ladder; every lit surface on this screen reads its rungs from it.
// The model itself is written up at the top of TileChassis.tsx.
import { HUB_LIGHT, STRIP_ASPECT, TILE_GAP, TILE_STRIP_PAD, TILE_TITLE_H, tileLayout } from './TileChassis';
// Live tile previews (owner order 2026-08-19): the hub owns ONE shared mic/DSP
// session + tick (hubPreviewEngine); five tiles redraw their strip artwork from
// live frames, three run labeled scripted demos. All react-native-svg — the
// hub stays Skia-free and web-previewable.
import { useHubPreviewEngine, useTileWake } from './hubPreviewEngine';
import { HUB_LIVE_MINIS, HUB_SKIN_MINIS } from './hubPreviewsLive';
import { animationsAllowed } from '../../features/settings/a11y';
import { useDecorativeMotion } from '../../features/settings/decorativeMotion';
import { HUB_SIM_MINIS } from './hubPreviewsSim';
import {
  fmtClock,
  fmtDuration,
  getExposureSnapshot,
  subscribeExposure,
  type ExposureSnapshot,
} from '../../features/audio/exposureMonitor';
import type { RootStackParamList } from '../../navigation/types';
import { GRID_GAP, HUB_MAX_CONTENT_W, hubContentMaxW, tileWidthFor } from './hubGrid';
import { TabletGrid } from '../../components/TabletGrid';

/**
 * TILE WIDTH IS A FUNCTION OF THE LIVE WINDOW, NOT OF BOOT (2026-09-13).
 *
 * This was `Dimensions.get('window')` read once at module scope - at app BOOT,
 * in whatever geometry the app happened to launch in - and every tile then
 * carried that width as a FIXED style. `styles.grid` is flex-wrap, so a width
 * captured wide and rendered narrow (an iPad dragged into Split View, a
 * rotation) gives tiles wider than the pane that holds them: they drop to one
 * column and clip. The reverse leaves two undersized tiles against a large
 * empty gutter. Everything downstream - the visibility gating that decides
 * which previews animate, and the panel patina that paints the metal BETWEEN
 * the tiles - is laid out from the same number, so a stale one puts the wear
 * marks where the tiles are and the tiles where the wear marks are.
 *
 * TWO ACROSS, ALWAYS (owner, 2026-09-13: "Tools hub should keep side by side
 * arrangement"). The column count is NOT responsive. What changes on a wide
 * screen is that the hub's content column stops growing.
 *
 * ⛔ SUPERSEDED ON A TABLET (owner iPad report 2026-10-06): the capped column
 * read as "dead space … not designed for iPad". A tablet now takes the wide
 * column — two big displays across in portrait, four in landscape (still a
 * side-by-side rack) — see
 * `hubColumnsFor` in ./hubGrid. Phones keep everything below exactly.
 *
 * Two separate faults were found measuring this at tablet width.
 *
 * 1. THE TILES BALLOONED. The width was a pure fraction of the window, so an
 *    iPad portrait gave 8 tiles at 351 pt and an iPad landscape 479 pt - each
 *    display nearly half the screen, on a panel that is meant to read as a rack
 *    of instruments. HUB_MAX_CONTENT_W caps the whole hub column and centres
 *    it, so the panel stays a panel and the tiles stay side by side.
 *
 * 2. THE GRID FIT WITH NO SLACK AT ALL, and that is the serious one. The old
 *    arithmetic spent every available pixel: measured on the preview, a 393 pt
 *    window left ONE pixel spare and a 412 pt window - a common Android width -
 *    left ZERO. `styles.grid` is flex-wrap, so at zero slack a single rounding
 *    difference (a platform's scrollbar, a fractional layout pass) drops the
 *    second tile onto its own row and the hub silently becomes ONE COLUMN of
 *    half-width tiles. That is exactly what the web preview showed at 1024,
 *    where a 15 px scrollbar was enough to tip it. TILE_FIT_SLACK reserves the
 *    margin. It costs ONE pixel of tile width on every phone (163 -> 162 at
 *    393, 173 -> 172 at 412) and buys a layout that cannot collapse.
 *
 * INSIDE the gray panel: subtract the scroll padding (14x2), the panel's border
 * (1x2) + padding (12x2), the gap between the two tiles, and the slack.
 */
/** The hub's content column stops growing here and centres (see above). Tiles
 *  land at 247 pt on any screen at least this wide - bigger than a phone's 163,
 *  which is the point of a tablet, without becoming half the screen. */
// The tile arithmetic itself lives in ./hubGrid (pure, so node tests can run
// it at every phone and iPad size): GRID_GAP, HUB_MAX_CONTENT_W, the slack,
// and the tablet column rule (owner iPad report 2026-10-06).

/** A card/chip/row RIM under the hub's overhead key (HUB_LIGHT, TileChassis):
 *  the up-facing top edge catches (rung 3), the sides sit in ambient, the
 *  down-facing bottom edge falls into shadow (rung 5). All four sides are set
 *  explicitly so a later `borderColor` override can never leave a stale lit
 *  edge behind — a state that recolours a rim passes all three through here. */
const litRim = (top: string, side: string, bottom: string) => ({
  borderTopColor: top,
  borderLeftColor: side,
  borderRightColor: side,
  borderBottomColor: bottom,
});
/** The dark #121214 cards (hero, training rows) under that key. */
const CARD_RIM = litRim('#3b3c43', '#26262c', '#1b1b1f');

type Props = NativeStackScreenProps<RootStackParamList, 'ToolsHub'>;

/** Live dosimeter readout + the ONE entry into the Listening Exposure Monitor
 *  popup (owner 2026-08-12): the monitor runs silently in the background —
 *  this chip and the 15-minute check-ins are its only surfaces. */
function DosimeterChip({ onOpen }: { onOpen: () => void }) {
  const [snap, setSnap] = useState<ExposureSnapshot>(getExposureSnapshot());
  useEffect(() => subscribeExposure(() => setSnap(getExposureSnapshot())), []);
  const pct = Math.round(snap.todayDose * 100);
  // One rendered time for BOTH the screen-reader label and the visible chip
  // (B-186): fmtDuration(0) is "0 s" but the chip showed "0 min" — unify.
  // LIVE (owner 2026-09-05): while the monitor is tracking (mic capturing or
  // the app sounding) the time is a ticking m:ss clock and the label says so —
  // proof that tracking is active even when a quiet room adds no dose.
  const live = snap.soundingNow;
  const shownTime = live
    ? fmtClock(snap.todayActiveSec)
    : snap.todayActiveSec > 0
      ? fmtDuration(snap.todayActiveSec)
      : '0 min';
  return (
    <Pressable
      onPress={() => {
        markToolTap('dosimeter');
        if (hapticsEnabled()) void Haptics.selectionAsync().catch(() => {});
        markToolNavigate('dosimeter');
        onOpen();
      }}
      accessibilityRole="button"
      accessibilityLabel={`Listening exposure: dose ${pct} percent, ${shownTime} today${live ? ', tracking now' : ''}. Open the monitor.`}
      // Warning states recolour the whole rim (a status signal, uniform on
      // purpose) — routed through litRim so the lit top edge never lingers.
      style={[
        styles.dosiChip,
        pct >= 100 && litRim('rgba(255,42,42,.8)', 'rgba(255,42,42,.8)', 'rgba(255,42,42,.8)'),
        pct >= 80 && pct < 100 && litRim('rgba(255,180,0,.7)', 'rgba(255,180,0,.7)', 'rgba(255,180,0,.7)'),
      ]}
    >
      <Text style={[styles.dosiLabel, live && { color: colors.green }]}>{live ? '● DOSIMETER · TRACKING' : 'DOSIMETER'}</Text>
      <Text style={[styles.dosiValue, pct >= 100 && { color: '#ff6a5e' }]}>
        {`${pct}% · ${shownTime}`}
      </Text>
      <Text style={styles.dosiOpen}>OPEN ›</Text>
    </Pressable>
  );
}

/** Tile display order (owner 2026-08-17): 2-across, top→down / left→right —
 *  SPL · MultiMeter / Waveform · RTA / Spectrogram · Noise Gen / RT60 · Freq. */
/* Tile Forge (owner 2026-08-23): chassis geometry shared with TileChassis;
   per-tile wear seeds are stable so each tile's grit/scratch never shift. */
/** Chassis geometry for the CURRENT tile width (see tileWidthFor). */
const tileMetricsFor = (windowW: number, windowH: number) => {
  const w = tileWidthFor(windowW, windowH);
  return { w, ...tileLayout(w) };
};
type TileMetrics = ReturnType<typeof tileMetricsFor>;
const CHASSIS_SEED: Partial<Record<ToolKey, number>> = {
  spl: 11, multimeter: 23, waveform: 37, rta: 51, spectrogram: 61, signalgen: 71, rt60: 83, hzcounter: 97,
};

/**
 * POWER-ON personas (owner 2026-09-01; spec + hardware research at
 * docs/APE_HUB_POWERON_SPEC_2026_09_01.md). Each display powers on like the
 * hardware its tool implies — a VU lamp warms, a CRT blooms with overshoot, an
 * LED ladder strikes, a VFD runs its segment-test blink, a CCFL stutters then
 * ramps. Two pure-opacity layers on the native driver: `lit` (the content
 * block over the dark cap = the backlight) and `bloom` (a tinted flash
 * overlay). HONESTY (§1.7): only glass/backlight opacity animates — live
 * minis still gate on real frames, sims keep their DEMO tags, needles rest.
 * Stagger: 180 ms per tile in reading order ± a deterministic ±45 ms jitter
 * from CHASSIS_SEED, so the rack sequences up the same way every open.
 * REAL-TIME pass (owner 2026-09-01 v2: the first cut settled in ~1 s and
 * read as nothing) — durations now sit at hardware scale: lamps warm over
 * ~2 s, the CCFL brightens over ~2.3 s, the whole rack takes ~3.5 s to reach
 * full readiness. Tiles are interactive the entire time.
 */
type PowerStep = { to: number; ms: number; ease?: (v: number) => number };
type Persona = { lit: PowerStep[]; bloom?: { color: string; steps: PowerStep[] } };
const POWER_PERSONA: Record<string, Persona> = {
  // VU lamp warm-up: strikes first, glows to full LAST — analog warms while
  // digital snaps on.
  spl: {
    lit: [{ to: 1, ms: 2000, ease: Easing.inOut(Easing.quad) }],
    bloom: { color: 'rgba(255,190,120,1)', steps: [{ to: 0.1, ms: 900 }, { to: 0, ms: 1000 }] },
  },
  // DSP LCD boot: fast ramp, one-frame dip as the driver locks.
  multimeter: {
    lit: [{ to: 0.85, ms: 400, ease: Easing.out(Easing.quad) }, { to: 0.7, ms: 120 }, { to: 1, ms: 350, ease: Easing.out(Easing.quad) }],
    bloom: { color: 'rgba(200,225,255,1)', steps: [{ to: 0.3, ms: 100 }, { to: 0, ms: 160 }] },
  },
  // CRT bloom: brightness overshoot that settles — the classic scope power-on.
  waveform: {
    lit: [{ to: 1, ms: 900, ease: Easing.out(Easing.cubic) }],
    bloom: { color: 'rgba(210,235,255,1)', steps: [{ to: 0.45, ms: 500, ease: Easing.out(Easing.cubic) }, { to: 0, ms: 1100, ease: Easing.in(Easing.quad) }] },
  },
  // LED ladder strike: snappiest of the rack.
  rta: { lit: [{ to: 1, ms: 150 }, { to: 0.55, ms: 100 }, { to: 1, ms: 200 }] },
  // Modern TFT: one clean luminance ramp, no drama.
  spectrogram: { lit: [{ to: 1, ms: 1200, ease: Easing.inOut(Easing.sin) }] },
  // VFD segment test: rapid all-segments blinks before data.
  signalgen: {
    lit: [{ to: 1, ms: 130 }, { to: 0.25, ms: 180 }, { to: 1, ms: 130 }, { to: 0.35, ms: 150 }, { to: 1, ms: 280 }],
    bloom: { color: 'rgba(140,255,230,1)', steps: [{ to: 0.08, ms: 60 }, { to: 0, ms: 90 }] },
  },
  // CCFL strike + ramp: stutter, then the tube brightens.
  rt60: { lit: [{ to: 0.6, ms: 500 }, { to: 0.5, ms: 220 }, { to: 0.75, ms: 250 }, { to: 1, ms: 1300, ease: Easing.out(Easing.quad) }] },
  // Tuner display blink.
  hzcounter: {
    lit: [{ to: 1, ms: 180 }, { to: 0.6, ms: 130 }, { to: 1, ms: 230 }],
    bloom: { color: 'rgba(140,255,230,1)', steps: [{ to: 0.06, ms: 40 }, { to: 0, ms: 60 }] },
  },
};
// Global tempo for the whole power-up (owner 2026-09-01: +13% slower after
// the real-time pass). One dial: durations AND stagger both scale by it.
const POWER_TIME_SCALE = 1.13;
const powerSeq = (v: Animated.Value, steps: PowerStep[]) =>
  Animated.sequence(steps.map((st) => Animated.timing(v, { toValue: st.to, duration: Math.round(st.ms * POWER_TIME_SCALE), easing: st.ease ?? Easing.linear, useNativeDriver: true })));

/** Reading order (two columns on a wide pane). Owner 2026-11-20: Spectrogram
 *  and Waveform swapped places, and the Tuner & Frequency Counter swapped with
 *  the Tone / Noise Generator. Each tile keeps its own art, power-on persona,
 *  wear seed and telemetry (all keyed by tool, never by position); only the
 *  reading-order stagger follows the new order. */
const TILE_ORDER: ToolKey[] = [
  'spl',
  'multimeter',
  'spectrogram',
  'rta',
  'waveform',
  'hzcounter',
  'rt60',
  'signalgen',
];

/** Tool → card-strip component (2:1 SVG preview of the tool's display). */
const TOOL_STRIP: Record<ToolKey, FC<SvgProps>> = {
  spl: ToolStripSpl,
  rta: ToolStripRta,
  waveform: ToolStripWaveform,
  spectrogram: ToolStripSpectrogram,
  rt60: ToolStripRt60,
  signalgen: ToolStripSignalgen,
  hzcounter: ToolStripHzcounter,
  multimeter: ToolStripMultimeter,
};

/** Screen-reader description per strip (strips carry zero glyphs — Booth §6). */
const STRIP_LABEL: Record<ToolKey, string> = {
  spl: 'SPL reference meter: analog VU meter with needle beside a segmented LED level ladder',
  rta: 'Spectrum analyzer: bars with peak-hold markers, same band spacing as a 31-band graphic EQ, shown here from 25 Hz to 20 kHz',
  waveform: 'Waveform viewer: oscilloscope waveform around a center zero line',
  spectrogram: 'Spectrogram: frequency content over time as a color heat map',
  rt60: 'RT60 reverb decay: decay curve falling to a noise floor with a fitted decay line',
  signalgen: 'Tone and noise generator: a sine wave giving way to broadband noise',
  hzcounter: 'Tuner and frequency counter: tuning meter with a needle reading off center',
  multimeter: 'Pro audio multimeter: combined level bar, spectrum, spectrogram and oscilloscope',
};

/** Full-width 2:1 strip that replaces the old icon well above each tile title.
 *  Now the tile's DISPLAY (owner 2026-08-19). Three kinds:
 *
 *  - SKIN (spl, hzcounter): always mounted, paints its own complete face, and
 *    RESTS honestly with no signal. Nothing sits underneath it.
 *  - SIM (signalgen, rt60): a scripted animated demonstration, tagged DEMO.
 *  - LIVE (rta, waveform, spectrogram, multimeter): the static artwork IS the
 *    resting state and the mini fades in OVER it while frames flow.
 *
 *  ⚠️ The LIVE arrangement leaves the strip visible during any dropout - and the
 *  engine's dead-capture watchdog makes dropouts a normal event, not an edge
 *  case. It is only safe while the strip and the mini are the same instrument
 *  drawn the same way. The tuner was moved to SKIN on 2026-09-13 for exactly
 *  this reason: its strip is the retired round car-gauge tuner, so every dropout
 *  flashed obsolete artwork. Before adding a tool here, check what its strip
 *  looks like when the mini is NOT drawing.
 *
 *  Absent/spike/denied engines rest — never a frozen frame (no fake meters, §1.7). */
/** A tile's still artwork, MEMOISED (owner 2026-12-09, "busy after BACK"):
 *  it never changes, but it re-rendered with every ToolStrip render, and the
 *  spectrogram strip alone is ~4,800 SVG elements (the MultiMeter's ~1,400).
 *  Every hub wake / engine-live flip re-built them all for the same picture. */
const StaticStrip = memo(function StaticStrip({ tool }: { tool: ToolKey }) {
  const Strip = TOOL_STRIP[tool];
  return <Strip width="100%" height="100%" accessibilityRole="image" accessibilityLabel={STRIP_LABEL[tool]} />;
});

function ToolStrip({ tool, live: liveNow, active, visible, ready, index, micOff = false }: { tool: ToolKey; live: boolean; active: boolean; visible: boolean; ready: boolean; index: number; micOff?: boolean }) {
  // ONE TILE AT A TIME after BACK (useTileWake): the live display re-mounts
  // in its own macrotask, top tiles first; off is immediate, first open as before.
  const live = useTileWake(liveNow, index);
  const Sim = HUB_SIM_MINIS[tool];
  const Live = HUB_LIVE_MINIS[tool];
  // Always-on skinned display (SPL): its own photoreal face replaces the static
  // artwork in every state (needle rests when there's no live signal).
  const Skin = HUB_SKIN_MINIS[tool];
  // ⛔ The SIMULATED previews are decorative loops (P10b 2026-10-02): they ran
  // under "Reduce animations" and in Low-Light with no gate at all. Inactive,
  // each sim rests on its static frame — the same state as leaving the hub.
  const decorative = useDecorativeMotion();
  // POWER-ON (owner 2026-09-01): the deferred-ready mount becomes the rack
  // sequencing up — see POWER_PERSONA above. `lit` is the backlight; `bloom`
  // the strike/overshoot flash. One-shot (ran guard survives HMR re-renders);
  // reduced motion falls back to exactly the old 260 ms fade, no stagger.
  const lit = useRef(new Animated.Value(0)).current;
  const bloom = useRef(new Animated.Value(0)).current;
  const ran = useRef(false);

  /**
   * THE STAGGER MOUNTS THE DISPLAY, IT NO LONGER ONLY FADES IT (2026-09-13,
   * owner: "long delay between pressing the spl tile, it changing color and
   * animating and then more time until it opened" — measured at 5062 ms for a
   * 90 ms timer, i.e. the JS thread was blocked outright).
   *
   * The rack has always powered on in sequence: tile 0 at once, then roughly
   * every 200 ms to ~1.4 s for the last. But that delay was applied ONLY to the
   * opacity — every tile mounted its display the instant `ready` flipped, so all
   * EIGHT heavy SVG displays (a full strip each, or the skin's photoreal image,
   * or a live mini) were built in ONE synchronous burst, and seven of them were
   * built up to 1.4 seconds before anything could see them. That burst lands
   * exactly when the hub finishes opening and the user first reaches for a tile,
   * which is why the press feedback itself arrived late.
   *
   * Now the delay gates the MOUNT, and the power-on runs on arrival. Same
   * sequence, same look — those tiles were at opacity 0 for precisely this
   * interval anyway — with the work spread across it instead of stacked at the
   * front of it.
   */
  const start = useMemo(() => {
    const seed = CHASSIS_SEED[tool] ?? 1;
    return Math.round(Math.max(0, index * 180 + ((seed % 91) - 45)) * POWER_TIME_SCALE);
  }, [tool, index]);
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!ready || armed) return undefined;
    if (start === 0) {
      setArmed(true); // the first tile still appears as immediately as before
      return undefined;
    }
    const t = setTimeout(() => setArmed(true), start);
    return () => clearTimeout(t);
  }, [ready, armed, start]);

  useEffect(() => {
    // Runs as the display mounts, so the delay is no longer inside the
    // animation — Animated.delay would now double the stagger.
    if (!armed || ran.current) return;
    ran.current = true;
    if (!animationsAllowed()) {
      Animated.timing(lit, { toValue: 1, duration: 260, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
      return;
    }
    const persona = POWER_PERSONA[tool] ?? { lit: [{ to: 1, ms: 260, ease: Easing.out(Easing.quad) }] };
    const parts = [powerSeq(lit, persona.lit)];
    if (persona.bloom) parts.push(powerSeq(bloom, persona.bloom.steps));
    Animated.parallel(parts).start();
  }, [armed, tool, lit, bloom]);
  // Fast back-nav mid-sequence: stop cleanly on unmount only.
  useEffect(() => () => { lit.stopAnimation(); bloom.stopAnimation(); }, [lit, bloom]);
  return (
    <View style={styles.tileStrip} pointerEvents="none">
      {/* Inner keeps the strip's true 2:1 so it's never distorted; the outer
          2.5:1 crop (overflow hidden) trims only the safe top/bottom margin. */}
      <View style={styles.tileStripInner}>
        {/* Displays are DEFERRED until after the open transition (owner 2026-08-19
            perf): the heavy SVG art / skin PNG / minis would otherwise render
            synchronously during navigation and stall the screen from opening.
            Until ready the tile shows its dark screen (reads as "powering on"). */}
        {armed && (
          <Animated.View style={[StyleSheet.absoluteFill, { opacity: lit }]}>
            {Skin ? (
              <View style={StyleSheet.absoluteFill} accessibilityRole="image" accessibilityLabel={STRIP_LABEL[tool]}>
                {/* Scrolled out of view → paused: off the shared tick, holding
                    a picture nobody can see (perf pass 2026-10-15). */}
                <Skin paused={!visible} />
              </View>
            ) : Sim ? (
              <View
                style={StyleSheet.absoluteFill}
                accessibilityRole="image"
                accessibilityLabel={`${STRIP_LABEL[tool]} (animated demonstration)`}
              >
                <Sim active={active && decorative} />
              </View>
            ) : (
              <>
                <StaticStrip tool={tool} />
                {/* Stays MOUNTED while scrolled away (paused), so scrolling
                    back never replays the power-up fade. */}
                {live && Live ? <Live paused={!visible} /> : null}
              </>
            )}
          </Animated.View>
        )}
      </View>
      {/* Power-on strike/overshoot flash — pure opacity, rests at 0 forever
          after the sequence; glass sheen above stays on top (physically the
          flash is IN the display, under the glass). */}
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { backgroundColor: (POWER_PERSONA[tool]?.bloom?.color ?? 'transparent'), opacity: bloom }]}
      />
      {/* MIC OFF · DEMO (toddler hunt 2026-10-14 #29, owner-approved): with the
          mic refused or unavailable, a LIVE tile's colourful still picture read
          as a working meter. Said on the glass, ≥ 9 pt, on a dark plate. */}
      {armed && micOff && !Skin && !Sim ? (
        <View style={styles.micOffChip} accessibilityLabel="Microphone off. This picture is a demo, not a live reading.">
          <Text style={styles.micOffChipText}>MIC OFF · DEMO</Text>
        </View>
      ) : null}
    </View>
  );
}

// Bead-blast GRIT — the same deterministic random particulate the dashboard's
// study-method panels use (BlackFaceBg): a one-time xorshift point cloud stored
// as panel fractions, multiplied into pixel space so each speck stays a round
// dot at any size (no tiling, no streaks). Copied to match exactly.
const GRIT_SPECKS = (() => {
  let s = 0x2545f491 >>> 0;
  const rnd = () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 1_000_000) / 1_000_000;
  };
  const out: { fx: number; fy: number; r: number; light: boolean; a: number }[] = [];
  for (let i = 0; i < 130; i++) {
    out.push({ fx: rnd(), fy: rnd(), r: 0.45 + rnd() * 0.7, light: rnd() > 0.5, a: 0.05 + rnd() * 0.09 });
  }
  return out;
})();

/* ───────────────────────── PANEL PATINA (owner 2026-09-05) ─────────────────
 * "Tarnish and add patina to the surround gray panel … like the user has it in
 * front of them." The blank is the dashboard's gray (same coat, same 130-speck
 * grit) but it has LIVED IN A RACK: uneven anodising, chalky oxidation haze up
 * top, darker handling near the displays and across the lower half, a few
 * scuffs, three hairline scratches, finer bead-blast in the exposed metal — and
 * every raised glass casts its soft shadow DOWN onto the panel under the hub's
 * one overhead key (TileChassis HUB_LIGHT). Everything is generated ONCE per
 * panel size from a fixed xorshift seed, so the wear never shifts between
 * launches, and it is painted only into the metal that actually shows (the
 * outer margin and the gutters between tiles) so the node count stays low.
 * Device-scale rules: nothing under 1px, no mark under ~0.08 alpha; soft
 * gradients may fade to 0 (they are tone, not marks). */
const PANEL_PAD = 12; // styles.panel padding
// GRID_GAP is declared with the tile-geometry block above, which consumes it.
const TILE_RADIUS = 10; // styles.tileFrame borderRadius
const TILE_DROP_H = 6; // px the glass's shadow falls onto the panel below it

type PRect = { x: number; y: number; w: number; h: number };
type Blotch = { cx: number; cy: number; rx: number; ry: number; rot: number; kind: 'dark' | 'light' | 'warm' };
type Mark = { x1: number; y1: number; x2: number; y2: number; a: number; light: boolean };
type Speck = { cx: number; cy: number; r: number; a: number; light: boolean };
type Patina = { tiles: PRect[]; blotches: Blotch[]; scuffs: Mark[]; scratches: Mark[]; specks: Speck[] };

/** Same xorshift the grit uses, on its own seed — the wear is its own cloud. */
function seededRnd(seed: number) {
  let s = seed >>> 0;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 1_000_000) / 1_000_000;
  };
}

function buildPatina(w: number, h: number, tile: TileMetrics): Patina {
  const rnd = seededRnd(0x9e3779b9);
  // The tile rectangles this wear is laid AROUND - they must be the tiles
  // actually on screen, so they come from the live metrics, not from boot.
  const tw = tile.w;
  const th = tile.totalH;
  // Where the tiles sit (mirrors styles.grid: flex-wrap, gap 12, inside pad 12).
  const cols = Math.max(1, Math.floor((w - 2 * PANEL_PAD + GRID_GAP) / (tw + GRID_GAP)));
  const rows = Math.ceil(TILE_ORDER.length / cols);
  const tiles: PRect[] = TILE_ORDER.map((_, i) => ({
    x: PANEL_PAD + (i % cols) * (tw + GRID_GAP),
    y: PANEL_PAD + Math.floor(i / cols) * (th + GRID_GAP),
    w: tw,
    h: th,
  }));
  const gridRight = PANEL_PAD + cols * tw + (cols - 1) * GRID_GAP;
  const gridBottom = PANEL_PAD + rows * th + (rows - 1) * GRID_GAP;
  // The metal that shows: the margin ring + the gutters between tiles.
  const exposed: PRect[] = [
    { x: 0, y: 0, w, h: PANEL_PAD },
    { x: 0, y: gridBottom, w, h: Math.max(1, h - gridBottom) },
    { x: 0, y: PANEL_PAD, w: PANEL_PAD, h: gridBottom - PANEL_PAD },
    { x: gridRight, y: PANEL_PAD, w: Math.max(1, w - gridRight), h: gridBottom - PANEL_PAD },
  ];
  for (let c = 1; c < cols; c++) exposed.push({ x: PANEL_PAD + c * (tw + GRID_GAP) - GRID_GAP, y: PANEL_PAD, w: GRID_GAP, h: gridBottom - PANEL_PAD });
  for (let r = 1; r < rows; r++) exposed.push({ x: PANEL_PAD, y: PANEL_PAD + r * (th + GRID_GAP) - GRID_GAP, w: gridRight - PANEL_PAD, h: GRID_GAP });
  const area = exposed.reduce((s, r) => s + r.w * r.h, 0);
  // A point in the exposed metal, weighted toward the lower half (hands).
  const pointInExposed = () => {
    let pt = { x: 0, y: 0 };
    for (let tries = 0; tries < 4; tries++) {
      let t = rnd() * area;
      let rect = exposed[exposed.length - 1];
      for (const r of exposed) {
        if (t < r.w * r.h) {
          rect = r;
          break;
        }
        t -= r.w * r.h;
      }
      pt = { x: rect.x + rnd() * rect.w, y: rect.y + rnd() * rect.h };
      if (rnd() < 0.4 + 0.6 * (pt.y / h)) break;
    }
    return pt;
  };
  const seg = (x: number, y: number, len: number, deg: number) => {
    const a = (deg * Math.PI) / 180;
    return { x1: x, y1: y, x2: x + Math.cos(a) * len, y2: y + Math.sin(a) * len };
  };

  // 1 · Oxidation / uneven anodising: big soft ellipses of tone. Chalky light
  //     haze favours the upper half, handling darkness the lower half, plus a
  //     few faintly WARM patches — real tarnish on gray anodising yellows.
  //     Owner 2026-09-05 (second pass, "add more patina"): 26 blotches (was 14),
  //     larger, so the tone varies everywhere the metal shows.
  const blotches: Blotch[] = [];
  for (let i = 0; i < 26; i++) {
    const kind: Blotch['kind'] = i < 5 ? 'warm' : i < 15 ? 'dark' : 'light';
    const upper = kind === 'light' ? rnd() < 0.7 : rnd() < 0.3;
    const cy = upper ? rnd() * h * 0.5 : h * 0.5 + rnd() * h * 0.5;
    const rx = Math.min(w * 0.34, 30 + rnd() * 90);
    blotches.push({ cx: rnd() * w, cy, rx, ry: rx * (0.45 + rnd() * 0.5), rot: rnd() * 180, kind });
  }

  // 2 · Scuffs: short strokes in the exposed metal, most of them near-horizontal
  //     (rack-rail and fingertip drag), heavier low and beside the displays.
  //     Mostly DARK (a light 1px stroke on mid-gray reads as debris at 2-3x),
  //     within ±15° of horizontal, few enough to stay wear rather than noise.
  //     Second pass (owner: "add more patina"): 34 scuffs (was 18), a touch
  //     longer and darker — still near-horizontal, still mostly dark.
  const scuffs: Mark[] = [];
  for (let i = 0; i < 34; i++) {
    const p = pointInExposed();
    const light = rnd() < 0.25;
    const deg = (rnd() - 0.5) * 30;
    scuffs.push({ ...seg(p.x, p.y, 5 + rnd() * 16, deg), a: light ? 0.09 + rnd() * 0.03 : 0.13 + rnd() * 0.07, light });
  }

  // 3 · Three hairline scratches (a rail rub along the bottom margin, a
  //     screwdriver slip down the centre gutter, a drag across a lower gutter).
  const scratches: Mark[] = [];
  scratches.push({ ...seg(w * (0.12 + rnd() * 0.2), h - 4 - rnd() * 5, w * (0.25 + rnd() * 0.25), (rnd() - 0.5) * 2.5), a: 0.14, light: true });
  if (cols > 1) {
    const gx = PANEL_PAD + tw + GRID_GAP / 2 + (rnd() - 0.5) * 6;
    scratches.push({ ...seg(gx, h * (0.3 + rnd() * 0.3), 40 + rnd() * 50, 90 + (rnd() - 0.5) * 8), a: 0.14, light: true });
  }
  if (rows > 1) {
    const gy = PANEL_PAD + (rows - 1) * (th + GRID_GAP) - GRID_GAP / 2 + (rnd() - 0.5) * 6;
    scratches.push({ ...seg(PANEL_PAD + rnd() * w * 0.45, gy, 50 + rnd() * 60, (rnd() - 0.5) * 6), a: 0.14, light: true });
  }
  // Second pass (owner: "add more patina"): two more — a rub along the top
  // margin where the blank meets the rail above it, and a short slip down the
  // right margin.
  scratches.push({ ...seg(w * (0.45 + rnd() * 0.25), 3 + rnd() * 5, w * (0.12 + rnd() * 0.18), (rnd() - 0.5) * 2), a: 0.14, light: true });
  scratches.push({ ...seg(w - PANEL_PAD / 2 + (rnd() - 0.5) * 4, h * (0.55 + rnd() * 0.25), 24 + rnd() * 36, 90 + (rnd() - 0.5) * 10), a: 0.14, light: true });

  // 4 · Finer bead-blast in the exposed metal (the 130 shared specks mostly
  //     land under the tiles).
  //     Second pass (owner: "add more patina"): 160 (was 80), a shade stronger.
  const specks: Speck[] = [];
  for (let i = 0; i < 160; i++) {
    const p = pointInExposed();
    specks.push({ cx: p.x, cy: p.y, r: 0.5 + rnd() * 0.5, a: 0.09 + rnd() * 0.06, light: rnd() > 0.5 });
  }
  return { tiles, blotches, scuffs, scratches, specks };
}

/** PanelFace — the GRAY textured rack-blank the tool cutouts are mounted in.
 *  The dashboard study-method panel face (BlackFaceBg, default method gray):
 *  a medium-gray vertical gradient + bead-blasted grit + a lit top lip and a
 *  shadowed bottom edge, drawn in measured PIXEL space so the specks are round
 *  dots — now AGED (owner 2026-09-05, see PANEL PATINA above) and carrying the
 *  soft shadow each raised glass throws onto it. Decorative; never blocks touches. */
// memo (perf 2026-09-05): the face is ~400 static SVG nodes; it must never
// re-render with the screen (entitlement / engine-state / displaysReady
// changes) — it has no props, so React.memo makes it paint exactly once per
// panel size.
const PanelFace = memo(function PanelFace({ tile }: { tile: TileMetrics }) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  // The dashboard study-method panel coat, exactly (owner 2026-08-23 —
  // supersedes the 2026-08-17 darkening): BlackFaceBg's default method gray.
  const gradStops = [
    { o: 0, c: '#3a3a3e' },
    { o: 0.42, c: '#46464b' },
    { o: 1, c: '#2c2c30' },
  ];
  const patina = useMemo(() => (size.w > 0 && size.h > 0 ? buildPatina(size.w, size.h, tile) : null), [size.w, size.h, tile]);
  // The glass's shadow on the panel: a rounded rect the tile's own size, shifted
  // down TILE_DROP_H, whose only visible part is the strip below the tile —
  // dark where it meets the cut edge, gone TILE_DROP_H later. Bounding-box
  // gradient, so one def serves every tile.
  // The shadow ramps in from TILE_RADIUS above the tile's bottom edge (hidden
  // under the tile everywhere but the rounded corners, where it wraps the arc
  // instead of leaving a pale wedge), peaks at the edge, and is gone
  // TILE_DROP_H below it.
  const dropRamp = String(Math.max(0, (tile.totalH - TILE_DROP_H - TILE_RADIUS) / tile.totalH));
  const dropKnee = String(Math.max(0, (tile.totalH - TILE_DROP_H) / tile.totalH));
  const blotchFill: Record<Blotch['kind'], string> = {
    dark: 'url(#apeToolsPatDark)',
    light: 'url(#apeToolsPatLight)',
    warm: 'url(#apeToolsPatWarm)',
  };
  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        setSize((p) => (p.w === Math.round(width) && p.h === Math.round(height) ? p : { w: Math.round(width), h: Math.round(height) }));
      }}
    >
      {size.w > 0 && size.h > 0 && patina ? (
        <Svg accessibilityElementsHidden importantForAccessibility="no-hide-descendants" width={size.w} height={size.h}>
          <Defs>
            <SvgLinearGradient id="apeToolsPanelFace" x1="0" y1="0" x2="0" y2="1">
              {gradStops.map((st) => (
                <Stop key={st.o} offset={String(st.o)} stopColor={st.c} />
              ))}
            </SvgLinearGradient>
            {/* The softbox blooming in satin metal — one wide, soft lift high on the face. */}
            <SvgRadialGradient id="apeToolsSheen" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor="#fff" stopOpacity={0.08} />
              <Stop offset="1" stopColor="#fff" stopOpacity={0} />
            </SvgRadialGradient>
            <SvgRadialGradient id="apeToolsPatDark" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor="#000" stopOpacity={0.2} />
              <Stop offset="0.55" stopColor="#000" stopOpacity={0.08} />
              <Stop offset="1" stopColor="#000" stopOpacity={0} />
            </SvgRadialGradient>
            <SvgRadialGradient id="apeToolsPatLight" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor="#fff" stopOpacity={0.16} />
              <Stop offset="0.55" stopColor="#fff" stopOpacity={0.07} />
              <Stop offset="1" stopColor="#fff" stopOpacity={0} />
            </SvgRadialGradient>
            <SvgRadialGradient id="apeToolsPatWarm" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor="#9a7d52" stopOpacity={0.18} />
              <Stop offset="1" stopColor="#9a7d52" stopOpacity={0} />
            </SvgRadialGradient>
            <SvgLinearGradient id="apeToolsTileDrop" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#000" stopOpacity={0} />
              <Stop offset={dropRamp} stopColor="#000" stopOpacity={0} />
              <Stop offset={dropKnee} stopColor="#000" stopOpacity={0.3} />
              <Stop offset="1" stopColor="#000" stopOpacity={0} />
            </SvgLinearGradient>
          </Defs>
          <Rect x={0} y={0} width={size.w} height={size.h} fill="url(#apeToolsPanelFace)" />
          <Ellipse cx={size.w / 2} cy={size.h * 0.18} rx={size.w * 0.6} ry={size.h * 0.45} fill="url(#apeToolsSheen)" />
          {/* Oxidation / uneven anodising — tone only. */}
          {patina.blotches.map((b, i) => (
            <Ellipse
              key={`b${i}`}
              cx={b.cx}
              cy={b.cy}
              rx={b.rx}
              ry={b.ry}
              transform={`rotate(${b.rot.toFixed(1)} ${b.cx.toFixed(1)} ${b.cy.toFixed(1)})`}
              fill={blotchFill[b.kind]}
            />
          ))}
          {/* Random particulate specks — round dots at pixel radius (dashboard's cloud). */}
          {GRIT_SPECKS.map((g, i) => (
            <Circle
              key={i}
              cx={g.fx * size.w}
              cy={g.fy * size.h}
              r={g.r}
              fill={g.light ? `rgba(255,255,255,${g.a})` : `rgba(0,0,0,${g.a + 0.03})`}
            />
          ))}
          {/* Finer bead-blast in the exposed metal. */}
          {patina.specks.map((g, i) => (
            <Circle key={`s${i}`} cx={g.cx} cy={g.cy} r={g.r} fill={g.light ? `rgba(255,255,255,${g.a.toFixed(3)})` : `rgba(0,0,0,${g.a.toFixed(3)})`} />
          ))}
          {/* Scuffs. */}
          {patina.scuffs.map((m, i) => (
            <Line
              key={`m${i}`}
              x1={m.x1}
              y1={m.y1}
              x2={m.x2}
              y2={m.y2}
              stroke={m.light ? `rgba(255,255,255,${m.a.toFixed(3)})` : `rgba(0,0,0,${m.a.toFixed(3)})`}
              strokeWidth={1}
              strokeLinecap="round"
            />
          ))}
          {/* Hairline scratches under the overhead key: the groove's up-facing
              lower wall catches (bright line), its upper wall shadows (dark
              line 1px above) — the same physics as every lip on this screen. */}
          {patina.scratches.map((m, i) => (
            <Line key={`sc${i}`} x1={m.x1} y1={m.y1 - 1} x2={m.x2} y2={m.y2 - 1} stroke="rgba(0,0,0,0.16)" strokeWidth={1} strokeLinecap="round" />
          ))}
          {patina.scratches.map((m, i) => (
            <Line key={`sl${i}`} x1={m.x1} y1={m.y1} x2={m.x2} y2={m.y2} stroke={`rgba(255,255,255,${m.a})`} strokeWidth={1} strokeLinecap="round" />
          ))}
          {/* Each raised glass sits proud of the panel: a soft shadow falls onto
              the metal below it (the key is above and slightly in front), and a
              1px contact occlusion hugs the whole cut (ambient, all round). */}
          {patina.tiles.map((t, i) => (
            <Rect key={`d${i}`} x={t.x} y={t.y + TILE_DROP_H} width={t.w} height={t.h} rx={TILE_RADIUS} fill="url(#apeToolsTileDrop)" />
          ))}
          {patina.tiles.map((t, i) => (
            <Rect key={`o${i}`} x={t.x} y={t.y} width={t.w} height={t.h} rx={TILE_RADIUS} fill="none" stroke="rgba(0,0,0,0.12)" strokeWidth={2} />
          ))}
          {/* The blank's up-facing top lip catches the overhead key (rung 3);
              its down-facing bottom edge falls into shadow (rung 5). Full 1px
              strokes on half-pixel centres so they stay crisp on the phone. */}
          <Line x1={0} y1={0.5} x2={size.w} y2={0.5} stroke={HUB_LIGHT.lip} strokeWidth={1} />
          <Line x1={0} y1={size.h - 0.5} x2={size.w} y2={size.h - 0.5} stroke={HUB_LIGHT.lipShadow} strokeWidth={1} />
        </Svg>
      ) : null}
    </View>
  );
});

/** Smoked-glass display overlay over each tool tile (owner 2026-08-17).
 *  Re-lit 2026-09-05 under the hub's ONE overhead key (HUB_LIGHT, TileChassis):
 *  the softbox reflects in the glass as a soft horizontal band across its top
 *  — the same band, in the same place, on every tile — with one 1px edge
 *  specular where the glass meets the lip. The old diagonal top-left sweep
 *  (the dashboard GlassScreen's corner light) was the one surface on the hub
 *  lit from somewhere else; it is gone. Decorative; never blocks touches.
 *  Bottom dim held at 0.12 (owner 2026-08-17: the dim was too heavy). */
function TileGlass() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={styles.glassTint} />
      {/* The ONE reflection: the softbox as a band across the top of the slab —
          near-flat while the softbox's face fills the glass, then its diffused
          lower edge rolls off between ~28% and 48% — and below it the smoked
          glass falls into its own dim toward the bottom (polish pass
          2026-09-05: brighter core, a real shoulder instead of a straight ramp). */}
      <LinearGradient
        colors={[
          'rgba(255,255,255,0.18)',
          'rgba(255,255,255,0.155)',
          'rgba(255,255,255,0.09)',
          'rgba(255,255,255,0.025)',
          'rgba(255,255,255,0)',
          'rgba(0,0,0,0.04)',
          'rgba(0,0,0,0.13)',
        ]}
        locations={[0, 0.1, 0.28, 0.42, 0.5, 0.74, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {/* The bevel's second step: a real ground facet is not one line — just
          inside the specular top edge the glass's thickness catches the key
          again, fainter (rung 1 recessed); at the bottom its thickness reads
          as a hair of shadow inside the edge. Both live in the bevel, not the
          display. */}
      <View style={styles.glassFacetTop} />
      <View style={styles.glassFacetBottom} />
    </View>
  );
}

const TILE_SINK = 1; // px the display sinks when pressed (a subtle recess, owner 2026-08-17)

/** One tool tile as a pressable panel display — sinks into its recess with a
 *  haptic click, lights up (powers on) on press, then exits after a beat, the
 *  same hardware feel as the dashboard SwitchButtons (owner 2026-08-17). */
// memo (perf 2026-09-05): eight tiles, each with a Pressable, two Animated
// values, a gradient overlay and a live/sim display — a hub re-render must not
// re-render them. `onActivate` is a stable callback (useCallback in the hub)
// so the memo actually holds.
const ToolTile = memo(function ToolTile({
  tool,
  name,
  planned,
  live,
  micOff = false,
  active,
  visible,
  ready,
  index,
  tile,
  onActivate,
}: {
  tool: ToolKey;
  name: string;
  planned?: boolean;
  live: boolean;
  /** The mic is refused / unavailable — live tiles say MIC OFF · DEMO. */
  micOff?: boolean;
  active: boolean;
  /** Inside the scroll viewport (plus margin) — off-screen live/skin minis
   *  pause their per-tick redraw. */
  visible: boolean;
  ready: boolean;
  /** Reading-order position — drives the power-on stagger. */
  index: number;
  /** Live chassis geometry (see tileWidthFor) — the tile's own size. */
  tile: TileMetrics;
  onActivate: (tool: ToolKey) => void;
}) {
  const sink = useRef(new Animated.Value(0)).current;
  const glow = useRef(new Animated.Value(0)).current;
  const busy = useRef(false);
  // The 90 ms beat's timer, cleared on unmount (toddler pass 2026-09-30): a
  // tile tap followed by HOME / Android BACK inside the beat unmounted the hub,
  // then the beat still fired openTool — pushing ToolInfo over wherever the
  // user had just gone. GlassTile (the calculator copy) already clears its own.
  const beat = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (beat.current) clearTimeout(beat.current);
  }, []);

  const animateIn = () =>
    Animated.parallel([
      Animated.timing(sink, { toValue: 1, duration: 90, useNativeDriver: true }),
      Animated.timing(glow, { toValue: 1, duration: 170, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    ]).start();
  const animateOut = () =>
    Animated.parallel([
      Animated.timing(sink, { toValue: 0, duration: 140, useNativeDriver: true }),
      Animated.timing(glow, { toValue: 0, duration: 240, easing: Easing.in(Easing.quad), useNativeDriver: true }),
    ]).start();

  const onIn = () => {
    if (busy.current) return;
    // (The touch-down "Rigid" impact used here since 2026-08-17 was not felt
    // on the owner's iPhone — 2026-09-05: "it should have the haptic tick like
    // the others… I did not feel it." The tick now fires on the confirmed
    // press in activate(), the way the tool keys do; touch-down only sinks.)
    animateIn();
  };
  // On a real tap onPress sets busy + navigates; a cancelled press just reverts.
  const onOut = () => {
    setTimeout(() => {
      if (!busy.current) animateOut();
    }, 60);
  };
  const activate = () => {
    if (busy.current) return;
    busy.current = true;
    markToolTap(tool);
    // The haptic TICK every tool key gives on selection (owner 2026-09-05) —
    // on the confirmed press, so it lands even when a touch-down impact would
    // not (iOS). Same call as the rack dock keys and the Section headers.
    if (hapticsEnabled()) Haptics.selectionAsync().catch(() => {});
    // Hold the sunk + illuminated state a beat so the "power on" reads, then exit.
    // Perf (rev 22): trimmed 190→90 ms — still reads as a power-on tap but halves
    // the fixed latency before navigation starts.
    beat.current = setTimeout(() => {
      beat.current = null;
      markToolNavigate(tool);
      onActivate(tool);
      sink.setValue(0);
      glow.setValue(0);
      busy.current = false;
    }, 90);
  };

  const translateY = sink.interpolate({ inputRange: [0, 1], outputRange: [0, TILE_SINK] });

  return (
    <Pressable
      onPress={activate}
      onPressIn={onIn}
      onPressOut={onOut}
      accessibilityRole="button"
      accessibilityLabel={
        micOff && !HUB_SKIN_MINIS[tool] && !HUB_SIM_MINIS[tool] ? `${name}. Microphone off — the picture is a demo.` : name
      }
      style={[styles.tileFrame, { width: tile.w, height: tile.totalH }]}
    >
      {/* THE TILE IS THE SCREEN (owner 2026-09-05, see TileChassis.tsx): the
          Pressable is the true-black RECESS cut into the panel (its 1px rim is
          the panel's lip — bottom edge lit, top edge in shadow, under the
          overhead key). Inside it, ONE raised, bevelled GLASS holds the title
          band and the animated display behind the same surface; it is the
          only part that sinks on press. */}
      {/* The cut has thickness. Under the overhead key the hole's top wall
          faces down — the crevice the lip casts into the recess (rung 6),
          seen down the top gap and a hair more as the glass sinks — while its
          bottom wall faces UP and catches the key down the bottom gap (rung 3,
          graded: brightest at the lip, gone by the glass). Both sit UNDER the
          glass so the slab's own bevel is never darkened. */}
      <LinearGradient pointerEvents="none" colors={[HUB_LIGHT.crevice, 'rgba(0,0,0,0)']} style={styles.tileCavityTop} />
      <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0)', HUB_LIGHT.wall]} style={styles.tileCavityBottom} />
      <Animated.View style={[styles.glass, { transform: [{ translateY }] }]}>
        {/* Title band — part of the display, behind the glass, above the art. */}
        <View style={styles.glassTitleBand}>
          <Text style={styles.glassTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.62}>
            {name.toUpperCase()}
          </Text>
        </View>
        <View style={styles.stripWrap}>
          <ToolStrip tool={tool} live={live} active={active} visible={visible} ready={ready} index={index} micOff={micOff} />
        </View>
        <TileGlass />
        {/* Illumination — the screen powers on (glow ramps up) when pressed. */}
        <Animated.View pointerEvents="none" style={[styles.tileGlowLight, { opacity: glow }]} />
        {planned && (
          <View style={styles.comingChip}>
            <Text style={styles.comingChipText}>COMING</Text>
          </View>
        )}
      </Animated.View>
    </Pressable>
  );
});

export function ToolsHubScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  // The ONE source of tile geometry for this render: the chassis, the tiles,
  // the visibility gating and the panel patina all read it, so they cannot
  // disagree about how big a tile is or where it sits (see tileWidthFor).
  const { width: windowW, height: windowH } = useWindowDimensions();
  const tile = useMemo(() => tileMetricsFor(windowW, windowH), [windowW, windowH]);
  // 560 on a phone (unchanged); the wide column on a tablet (see hubColumnsFor).
  const hubCap = { maxWidth: hubContentMaxW(windowW, windowH) };
  const { isMember } = useEntitlement();
  // KNOWN, not merely resolved (tier sweep 2026-10-03): a member whose
  // membership read FAILED (no remembered tier) read as a non-member here and
  // got 🔒 rows and the Paywall. 'checking' holds the block; 'unconfirmed'
  // says so plainly; only a KNOWN non-member ('locked') sees the locks.
  const gate = useMemberGate();
  // ONE shared mic/DSP session + tick for the live tile previews (owner
  // 2026-08-19). Auto-starts on entry (OS permission prompt on first visit),
  // force-stops on blur/background, resumes on return; 'denied' rests the live
  // tiles on their static artwork without re-prompting.
  const hubPreview = useHubPreviewEngine();
  // ONE stable open handler for all eight tiles (so the memoised tiles never
  // re-render on a hub re-render). The Frequency Counter and the MultiMeter
  // have their own full live screens (each owns its useToolUsage telemetry);
  // the rest open their educational info screen (Booth 2026-07-18; MultiMeter
  // owner spec 2026-07-29). The hub's preview mic is released BEFORE
  // navigating so the tool's own engine session never races the hub teardown
  // (single native session, no refcount — hubPreviewEngine header).
  // Pillar B coach mark (plan §3): the live tile displays read as meters, not
  // buttons — say once that the display IS the way in. ONE tool open ever
  // retires it for good (owner 2026-09-20): a user who has opened a tool has
  // found the door, and saying it a second time is just clutter over the
  // instruments.
  const hubCoach = useCoachMark(COACH_KEYS.toolsHub, 1);
  const { retire: hubCoachRetire } = hubCoach;
  const { stopForNavigation } = hubPreview;
  // Each tile holds its own 90 ms beat and its own busy flag, so two tiles
  // tapped inside one beat (toddler, two fingers) both fired — FrequencyCounter
  // AND MultiMeter pushed on top of each other. One open per navigation.
  const lastOpenRef = useRef(0);
  const openTool = useCallback(
    (key: ToolKey) => {
      const now = Date.now();
      if (now - lastOpenRef.current < 700) return;
      lastOpenRef.current = now;
      hubCoachRetire(); // they found the door — never say it again
      stopForNavigation();
      if (key === 'hzcounter') navigation.navigate('FrequencyCounter');
      else if (key === 'multimeter') navigation.navigate('MultiMeter');
      else navigation.navigate('ToolInfo', { toolKey: key });
    },
    [hubCoachRetire, stopForNavigation, navigation],
  );
  // The hub's OTHER doors share the same one-open-per-navigation latch
  // (toddler pass 2026-09-30): a tile's 90 ms beat and a SAVED MEASUREMENTS /
  // training row / dosimeter tap inside it pushed two screens on top of each
  // other, whichever order they landed in.
  const openOnce = useCallback((go: () => void) => {
    const now = Date.now();
    if (now - lastOpenRef.current < 700) return;
    lastOpenRef.current = now;
    go();
  }, []);
  // Defer the tile displays until the open transition finishes so the heavy SVG
  // art / skin PNG / minis never render synchronously during navigation (owner
  // 2026-08-19: the screen was slow to open). The frame + titles paint instantly;
  // the displays fill a beat later.
  const [displaysReady, setDisplaysReady] = useState(false);

  // VIEWPORT GATING (perf audit 2026-09-05, done 2026-09-06): every tile used
  // to receive the same hub-wide `active` flag, so the four tiles scrolled off
  // the bottom kept their preview loops running (one re-rendering at 14 Hz).
  // Each tile now animates only while it is inside the ScrollView viewport
  // (plus half a tile of margin so nothing pops in late). Geometry, not
  // measurement: tiles are 2-across at tile.totalH + the grid gap, offset by
  // the panel's and grid's measured tops. State changes ONLY when the set of
  // visible tiles changes, so scrolling within a page costs no re-render.
  const viewRef = useRef({ y: 0, h: 0, panelY: 0, gridY: 0, gridW: 0 });
  const visMaskRef = useRef('');
  const [visMask, setVisMask] = useState('');
  const recomputeVisible = useCallback(() => {
    const v = viewRef.current;
    const gap = 12; // styles.grid gap
    const rowH = tile.totalH + gap;
    const margin = tile.totalH * 0.5;
    // Columns from the MEASURED grid width (one column on a phone, two on a
    // wide pane) — never assume the row count.
    const cols = Math.max(1, Math.floor((v.gridW + gap) / (tile.w + gap)));
    const mask = TILE_ORDER.map((_, i) => {
      if (v.h === 0 || v.gridW === 0) return '1'; // unmeasured: everything animates (old behaviour)
      const top = v.panelY + v.gridY + Math.floor(i / cols) * rowH;
      return top < v.y + v.h + margin && top + tile.totalH > v.y - margin ? '1' : '0';
    }).join('');
    if (mask !== visMaskRef.current) {
      visMaskRef.current = mask;
      setVisMask(mask);
    }
    // `tile` is a dependency now: gating tiles by a stale tile HEIGHT is how a
    // preview stops animating while still on screen (or keeps running off it).
  }, [tile]);
  const tileVisible = (i: number) => visMask === '' || visMask[i] !== '0';
  useEffect(() => {
    let done = false;
    const finish = () => {
      if (!done) {
        done = true;
        setDisplaysReady(true);
      }
    };
    // Prefer "after the open transition"; a timeout GUARANTEES the displays
    // still appear even if no interaction handle ever resolves.
    const handle = runSoon(finish, { idleTimeoutMs: 350 });
    const t = setTimeout(finish, 350);
    return () => {
      handle.cancel();
      clearTimeout(t);
    };
  }, []);
  // Saved Measurements + Measurement Training are Academy-only (owner
  // 2026-08-05) — free accounts see them grayed + locked → Paywall. Gate on
  // entitlement, not caps (matches the AudioLearning training gate) — now via
  // the shared provider isMember (real standing; see EntitlementProvider).
  return (
    <View style={styles.root}>
      <View style={{ paddingTop: insets.top + 10, flex: 1 }}>
        {/* Header — back + brand, TOOLS module tag right. */}
        {/* ⛔ THE SHARED COMPACT HEADER (owner 2026-09-19): logo, wordmark,
            HOME. The GLOSSARY and STUDY keys are GONE from here at the
            owner's instruction — this screen's top row is brand and nothing
            else now.

            ⚠️ THE ORIGINAL JUSTIFICATION NO LONGER HOLDS. When the keys were
            removed the note here read "both destinations are still one tap
            away on the bottom tab bar" — and then the bottom tab bar was
            removed from this screen later the same day. Glossary and Study
            are now TWO navigations from the hub (HOME, then the tab). Nothing
            is unreachable, but the premise is gone; if that two-step is not
            acceptable, one destination returns to the bar's `right` slot.

            The back chevron went with them: HOME is where back led anyway
            (the hub is entered from the Course Select card), and the shared
            bar has no chevron slot by design.

            HelpKey stays — per-screen help is a Pillar C requirement, not
            decoration, and it is the one thing the bar takes a slot for. */}
        {/* ⚠️ The width cap lives HERE, not in the component. The hub
            centres its content at HUB_MAX_CONTENT_W on a wide screen; the
            old header carried that itself. Pushing it into CompactBrandBar
            would be the first of the props that made the last three copies
            of this row drift apart. */}
        <View style={[styles.brandBarCap, hubCap]}>
          {/* Owner 2026-10-31: the screen shows ITS OWN title at the top, not a
            repeat of the app title and logo (the CompactBrandBar is gone). The
            way out leads the title row, top-left: HOME when back lands on
            Home, ‹ deeper in (HomeOrBackKey, owner rule 2026-10-14). */}
          <View style={styles.titleBar}>
            {/* HOME, always (owner 2026-11-20): the house, back to Home. */}
            <HomeOrBackKey alwaysHome onPress={() => goHome(navigation)} />
            {/* The section's menu icon leads the title (owner 2026-11-20). */}
            <View style={styles.titleArt} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              <PlaceArt place="tools" size={26} />
            </View>
            {/* Title + a small line under it, the Labs screen's subtitle look
                (owner 2026-11-24). The column shrinks before the keys do, so
                HOME, the icon and the keys keep their places on a 375 pt phone. */}
            <View style={styles.titleCol}>
              <Text style={styles.screenTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>AUDIO TOOLS</Text>
              <Text style={styles.screenSubtitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>Measure · generate · analyze</Text>
            </View>
            <View style={{ flex: 1 }} />
            {/* Owner 2026-11-05: it floated over the dosimeter in the hero. */}
            <AccuracyNote compact />
            <HelpKey search="tool" />
          </View>
        </View>

        <ScrollView
          // ⛔ THE BOTTOM INSET IS RUNTIME, NOT A CONSTANT. The screen's own
          //    tab bar used to sit below this ScrollView carrying
          //    `paddingBottom: insets.bottom`, and it was the ONLY thing holding
          //    the last row clear of the home indicator / gesture strip. It was
          //    removed 2026-09-19 and the 24 here was left behind, so the final
          //    row ran under the indicator. Keep the inset in the style prop.
          // The last row also clears the circle menu's MENU button (2026-11-20).
          contentContainerStyle={[styles.scroll, hubCap, { paddingBottom: menuClearance(insets.bottom) }]}
          scrollEventThrottle={100}
          onLayout={(e) => {
            viewRef.current.h = e.nativeEvent.layout.height;
            recomputeVisible();
          }}
          onScroll={(e) => {
            viewRef.current.y = e.nativeEvent.contentOffset.y;
            recomputeVisible();
          }}
        >
          {/* Hero — the module masthead (art can layer in later). */}
          <View style={styles.hero}>
            {/* The hero's diffuse face under the overhead key (rung 4): a hair
                lighter at the top, falling toward the bottom — the same
                falloff the tile faces and the panel show. */}
            <LinearGradient
              pointerEvents="none"
              colors={['#17171a', '#111113']}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <Text style={styles.heroEyebrow}>AUDIO MEASUREMENT TOOLS</Text>
            {/* Title row: title LEFT, dosimeter readout + open control RIGHT
                (owner 2026-08-12) — the ONE place the user interacts with the
                Listening Exposure Monitor's readings and settings. */}
            <View style={styles.heroTitleRow}>
              <Text style={styles.heroTitle}>Measurement{'\n'}& Analysis</Text>
              <DosimeterChip onOpen={() => openOnce(() => navigation.navigate('ExposureMonitor'))} />
            </View>
            <View style={styles.heroRule} />
          </View>

          {/* The 8 tools sit as recessed cutouts in ONE gray panel (owner
              2026-08-17): the panel's gray metal shows in the gaps between tiles
              and around the grid, and each tile's black cut-edge + glass makes it
              read as a display poking through from behind. */}
          <View
            style={styles.panelShadow}
            onLayout={(e) => {
              viewRef.current.panelY = e.nativeEvent.layout.y;
              recomputeVisible();
            }}
          >
            <View style={styles.panel}>
              <PanelFace tile={tile} />
              <View
                style={styles.grid}
                onLayout={(e) => {
                  viewRef.current.gridY = e.nativeEvent.layout.y;
                  viewRef.current.gridW = e.nativeEvent.layout.width;
                  recomputeVisible();
                }}
              >
              {TILE_ORDER.map(toolByKey).map((t, i) => (
                <ToolTile
                  key={t.key}
                  index={i}
                  tool={t.key}
                  name={t.name}
                  planned={t.planned}
                  live={hubPreview.engineLive}
                  micOff={hubPreview.micOff}
                  active={hubPreview.active && tileVisible(i)}
                  visible={tileVisible(i)}
                  ready={displaysReady}
                  tile={tile}
                  onActivate={openTool}
                />
              ))}
              </View>
            </View>
          </View>

          {/* Member-gated block — held until `resolved` so a real member never
              sees the 🔒 locked rows flash before the first entitlement read
              lands (M6 first-paint guard; launch audit 2026-09-09). It pops in a
              beat later with the correct lock state rather than mis-gating.
              While it is held, D52's 'checking' face says so (rulings
              2026-12-02, tools R6) — the block used to be simply missing,
              with nothing saying why. */}
          {gate === 'checking' ? <Text style={styles.lockedNote}>Checking your account…</Text> : null}
          {gate === 'unconfirmed' ? <Text style={styles.lockedNote}>{MEMBERSHIP_NOT_CONFIRMED}</Text> : null}
          {(gate === 'open' || gate === 'locked') && (
          <>
          {/* Saved Measurement Library — Academy-only (owner 2026-08-05). Free
              accounts see it grayed + locked; a tap routes to the Paywall. */}
          <Pressable
            style={[styles.libraryRow, !isMember && styles.lockedRow]}
            onPress={() => openOnce(() => (isMember ? navigation.navigate('ToolLibrary', undefined) : navigation.navigate('Paywall')))}
            accessibilityRole="button"
            accessibilityLabel={isMember ? 'Saved measurements' : 'Saved measurements — Academy membership required'}
          >
            <Text style={[styles.libraryRowText, !isMember && styles.lockedText]}>
              {!isMember ? '🔒 ' : ''}SAVED MEASUREMENTS
            </Text>
            <Text style={[styles.trainingChevron, !isMember && styles.lockedText]}>›</Text>
          </Pressable>
          {!isMember && <Text style={styles.lockedNote}>🔒 Academy membership required.</Text>}

          {/* Measurement-training concept modules — Academy-only (owner
              2026-08-05). Free accounts see the section + every link grayed +
              locked; taps route to the Paywall. */}
          {CONCEPT_MODULES.length > 0 && (
            <>
              <Text style={styles.trainingHead}>MEASUREMENT TRAINING</Text>
              <View style={styles.trainingList}>
                {/* Two columns of training rows on a tablet (owner iPad
                    report 2026-10-06); a phone renders the plain list. */}
                <TabletGrid minTile={360} maxCols={2} gap={8} inset={28}>
                {CONCEPT_MODULES.map((m) => (
                  <Pressable
                    key={m.key}
                    style={[styles.trainingRow, !isMember && styles.lockedRow]}
                    onPress={() =>
                      openOnce(() =>
                        isMember
                          ? navigation.navigate('ConceptModule', { conceptKey: m.key })
                          : navigation.navigate('Paywall'),
                      )
                    }
                    accessibilityRole="button"
                    accessibilityLabel={isMember ? m.title : `${m.title} — Academy membership required`}
                  >
                    <Text style={[styles.trainingNum, !isMember && styles.lockedText]}>
                      {!isMember ? '🔒' : String(m.num).padStart(2, '0')}
                    </Text>
                    <Text style={[styles.trainingTitle, !isMember && styles.lockedText]} numberOfLines={1}>
                      {m.title}
                    </Text>
                    <Text style={[styles.trainingChevron, !isMember && styles.lockedText]}>›</Text>
                  </Pressable>
                ))}
                </TabletGrid>
              </View>
              {!isMember && <Text style={styles.lockedNote}>🔒 Academy membership required.</Text>}
            </>
          )}
          </>
          )}
        </ScrollView>
      </View>

      {/* Tile reveal (Pillar B, plan §3). The +72 clearance was for this
          screen's own nav bar, which is gone — it sits on the safe area now. */}
      {hubCoach.visible ? (
        <CoachMark text="Tap any display to open the full instrument" bottom={menuClearance(insets.bottom)} />
      ) : null}

      {/* ⛔ NO BOTTOM NAV HERE (owner 2026-09-19: "in the tool menu, do not
          show the bottom nav buttons — users use the top right home button to
          exit"). This screen rendered its OWN copy of the tab bar because it
          lives outside MainTabs; it is gone, and HOME in the compact header
          is the way out.

          ⚠️ That makes the header's HOME load-bearing rather than a
          convenience — it is now the only control on this screen that leaves
          it. It is in CompactBrandBar, it uses `popTo` (see the note there),
          and the hardware back gesture still works. Do not remove it from
          the header without putting something else in its place. */}
      {/* The circle menu's MENU button (owner 2026-11-20: Audio Tools, Calculator
          Lab and Labs carry it too, on their landing screens only). Last, so
          it sits over the content; it lets every other touch through. */}
      <ScreenCircleMenu here="tools" />
    </View>
  );
}

const styles = StyleSheet.create({
  titleArt: { marginLeft: 4, marginRight: 6 },
  root: { flex: 1, backgroundColor: colors.screenBg },
  // Shares the hub's centred column (owner 2026-09-13). Left full-width, the
  //  brand pinned to the far left and GLOSSARY to the far right while the rack
  //  panel floated in the middle - three things on a wide screen with no shared
  //  edge. The bottom nav deliberately stays full width: a nav bar spanning the
  //  screen is the convention, and it reads as the app's frame, not the page.
  /* Was `header` plus its own brand type — all of it now lives in
     CompactBrandBar. Only the width cap is still this screen's business. */
  brandBarCap: { width: '100%', maxWidth: HUB_MAX_CONTENT_W, alignSelf: 'center' },
  /* Same row shape as Learning Labs and the Glossary: way out, title, help. */
  titleBar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 14, paddingRight: 14, paddingBottom: 8 },
  titleCol: { flexShrink: 1 },
  screenTitle: { flexShrink: 1, fontFamily: fonts.oswaldSemiBold, fontSize: 16, letterSpacing: 1.2, color: colors.textPrimary },
  // The Labs screen's subtitle (AudioLearningScreen `subtitle`), owner 2026-11-24.
  screenSubtitle: { fontFamily: fonts.barlowRegular, fontSize: 12.5, color: colors.textSub, marginTop: 1 },
  moduleTag: {
    fontFamily: fonts.oswaldSemiBold,
    fontSize: 12,
    letterSpacing: 1.6,
    color: '#5bb0ff',
    borderWidth: 1,
    borderColor: 'rgba(91,176,255,.5)',
    borderRadius: 4.5,
    paddingVertical: 5,
    paddingHorizontal: 10,
  },
  // The hub column centres once the screen is wider than it needs to be
  //  (owner 2026-09-13). alignSelf on the CONTENT container - the hero, the
  //  rack panel and the member rows share one centered column.
  // paddingBottom is the BASE only; the safe-area inset is added at the call
  //  site (nothing sits below this ScrollView any more to absorb it).
  scroll: { padding: 14, paddingBottom: 24, gap: 10, width: '100%', maxWidth: HUB_MAX_CONTENT_W, alignSelf: 'center' },

  // Compact hero (Booth 2026-07-11); tightened after the tool count was removed
  // (owner 2026-08-17).
  // Lit 2026-09-05 under the hub's overhead key: lit top rim, shadowed bottom
  // rim (CARD_RIM), a top→bottom diffuse face (the LinearGradient child —
  // hence overflow hidden; the ⓘ opens a Modal, so nothing here is clipped).
  hero: {
    borderRadius: 12,
    borderWidth: 1,
    ...CARD_RIM,
    backgroundColor: '#121214',
    overflow: 'hidden',
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 11,
    gap: 4,
  },
  heroEyebrow: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 2.2, color: colors.amber },
  heroTitle: { fontFamily: fonts.oswaldMedium, fontSize: 22, lineHeight: 26, color: colors.textPrimary },
  heroTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  // Dosimeter readout chip (owner 2026-08-12) — right of the hero title.
  // Same overhead key as the hero it sits in: lit top rim, shadowed bottom.
  dosiChip: {
    borderRadius: 9,
    borderWidth: 1,
    ...litRim('#41424a', '#2c2c33', '#1e1e23'),
    backgroundColor: '#131316',
    paddingVertical: 6,
    paddingHorizontal: 10,
    alignItems: 'flex-end',
    gap: 1,
  },
  dosiLabel: { fontFamily: fonts.oswaldSemiBold, fontSize: 9, letterSpacing: 1.4, color: colors.textSub },
  dosiValue: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 0.5, color: colors.textPrimary },
  dosiOpen: { fontFamily: fonts.oswaldSemiBold, fontSize: 9, letterSpacing: 1.2, color: colors.green },
  heroRule: { width: 40, height: 2, backgroundColor: colors.amber, borderRadius: 1, marginTop: 2 },

  // 2-across tile grid — short enough that all 3 rows fit above the nav without
  // scrolling (not perfect squares, Booth 2026-07-11).
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  // Tile height is now content-driven: a full-width 2:1 strip + the title
  // (Booth 2026-08-17, ruling D-1). This grows each tile ~40% vs the old fixed
  // 104 — approved; the grid now scrolls.
  // THE TILE IS THE SCREEN (owner 2026-09-05). The Pressable is the true-black
  // RECESS the glass sits in — the gap the old tiles showed at the bottom, now
  // all the way round (TILE_GAP). Its 1px rim is the panel's cut lip under the
  // overhead key: the up-facing bottom edge catches (rung 3), the sides sit in
  // ambient, the down-facing top edge is the shadow the panel casts (rung 5) —
  // the light touch that shows the darkness is a hole, not a border.
  tileFrame: {
    // width/height are supplied INLINE by the render site from the live window
    // metrics - deliberately absent here so there is no boot-width value left
    // to silently win if a call site ever forgets to pass them.
    borderRadius: TILE_RADIUS,
    borderWidth: 1,
    // Sides at the alpha floor (0.05 downsampled to nothing on the phone).
    ...litRim('rgba(0,0,0,0.55)', 'rgba(255,255,255,0.08)', HUB_LIGHT.lip),
    backgroundColor: '#000',
    padding: TILE_GAP - 1,
    overflow: 'hidden',
  },
  // The raised, bevelled GLASS — title band + display behind one surface; the
  // only part that sinks on press. Bevel under the overhead key: top edge is
  // the rung-1 specular, sides mid, bottom edge lit only by the bounce off the
  // recess's lit cut-edge beneath it (rung 5-bounce — a shadowed edge that
  // still reads as an edge against the black gap, instead of vanishing into it).
  glass: {
    flex: 1,
    borderRadius: 6,
    borderWidth: 1.5,
    ...litRim(HUB_LIGHT.specular, HUB_LIGHT.lip, HUB_LIGHT.bounce),
    backgroundColor: '#0b0c0e',
    overflow: 'hidden',
  },
  // The bevel's inner facet steps (see TileGlass) — 1px each, in the bevel.
  glassFacetTop: { position: 'absolute', top: 0, left: 0, right: 0, height: 1, backgroundColor: HUB_LIGHT.glassEdge },
  glassFacetBottom: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 1, backgroundColor: 'rgba(0,0,0,0.30)' },
  // Title band — the top of the display, behind the glass (not a plate on a frame).
  glassTitleBand: {
    height: TILE_TITLE_H,
    justifyContent: 'center',
    paddingHorizontal: 10,
    backgroundColor: '#0e1014',
  },
  glassTitle: {
    textAlign: 'center',
    fontFamily: fonts.oswaldMedium,
    fontSize: 12,
    lineHeight: 14,
    letterSpacing: 1.1,
    color: '#d5d9e0',
  },
  // The display art fills the glass edge to edge below the title band — no
  // margin, no "screen within the tile" (owner 2026-09-05: "black borders
  // bookshelving the display… need to be removed").
  stripWrap: { paddingHorizontal: 0, paddingBottom: 0 },
  // The recess's two walls, painted UNDER the glass (no zIndex — the old
  // zIndex 1 laid the crevice over the glass's top bevel and killed its
  // specular): the shadowed top wall, seen down the top gap and revealed a
  // hair more as the glass sinks; the lit bottom wall, filling the bottom gap.
  tileCavityTop: { position: 'absolute', top: 0, left: 0, right: 0, height: 8 },
  tileCavityBottom: { position: 'absolute', bottom: 0, left: 0, right: 0, height: TILE_GAP - 1 },
  // Power-on illumination that ramps up on press (lightens/glows the screen).
  // Peak brightness reduced 39% (0.24 → 0.146) per owner 2026-08-17.
  tileGlowLight: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(165,200,255,0.146)' },
  // The gray rack panel the cutouts are mounted in.
  // The outer surrounding panel stays SQUARE-cornered (owner 2026-08-17); only
  // the 8 tiles inside are rounded.
  panel: {
    borderRadius: 0,
    borderWidth: 1,
    borderColor: '#000',
    padding: 12,
    overflow: 'hidden',
  },
  // Wrapper carries the panel's drop shadow (a rounded overflow:hidden view
  // can't cast its own shadow on iOS). Square corners, matching the panel.
  panelShadow: {
    borderRadius: 0,
    backgroundColor: '#0a0a0c',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } },
      android: { elevation: 8 },
      default: {},
    }),
  },
  // Smoked-glass display overlay parts (re-lit 2026-09-05 — see TileGlass).
  glassTint: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(255,255,255,0.05)' },
  // (The 1px top glare is gone — the glass's own bevel is the top specular now.)
  // The display is the strip art's PLOT WINDOW (STRIP_VIEWBOX — inside the
  // art's own bezel, below its lit top line), shown edge to edge at its true
  // aspect. No crop any more: the 2.5:1 crop of the old 2:1 canvas was what
  // exposed the bezel's side walls as "black borders" and the plot-top line as
  // a highlight (owner 2026-09-05).
  tileStrip: {
    width: '100%',
    aspectRatio: STRIP_ASPECT,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileStripInner: { width: '100%', aspectRatio: STRIP_ASPECT },
  // Same typeface as the hero "Measurement & Analysis" title (Oswald Medium),
  // just smaller so tiles can be shorter (owner 2026-08-17). Two lines reserved
  // so two-up rows stay aligned regardless of title wrap.
  micOffChip: {
    position: 'absolute',
    left: 6,
    bottom: 6,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,198,77,.6)',
    backgroundColor: 'rgba(0,0,0,.78)',
    paddingVertical: 2,
    paddingHorizontal: 6,
  },
  micOffChipText: { fontFamily: fonts.oswaldSemiBold, fontSize: 10, letterSpacing: 1.2, color: '#ffc64d' },
  comingChip: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(215,224,234,.5)',
    paddingVertical: 2,
    paddingHorizontal: 6,
  },
  comingChipText: { fontFamily: fonts.oswaldSemiBold, fontSize: 9, letterSpacing: 1.4, color: '#d7e0ea' },
  // Saved-measurement library row (Phase 2).
  // Its cyan rim sits under the same overhead key: the top edge catches a
  // lighter cyan, the bottom edge falls off (2026-09-05).
  libraryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 10,
    borderWidth: 1,
    ...litRim('rgba(128,230,242,.68)', 'rgba(77,208,225,.45)', 'rgba(77,208,225,.28)'),
    backgroundColor: '#0d1517',
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  libraryRowText: { flex: 1, fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 1.6, color: '#4dd0e1' },
  // Measurement-training (concept modules) section below the tile grid.
  trainingHead: {
    fontFamily: fonts.oswaldSemiBold,
    fontSize: 12,
    letterSpacing: 2,
    color: colors.amberLabel,
    marginTop: 6,
  },
  trainingList: { gap: 8 },
  trainingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 10,
    borderWidth: 1,
    ...CARD_RIM,
    backgroundColor: '#131316',
    paddingVertical: 11,
    paddingHorizontal: 12,
  },
  trainingNum: { fontFamily: fonts.mono, fontSize: 12, color: colors.textSub },
  trainingTitle: { flex: 1, fontFamily: fonts.oswaldMedium, fontSize: 14, color: colors.textPrimary },
  trainingChevron: { fontFamily: fonts.oswaldSemiBold, fontSize: 20, color: colors.textSub },
  // Bottom nav bar (routes back into MainTabs).
  // Academy-locked container/row treatment — grayed steel, muted text.
  // (rim through litRim so the locked steel is still lit from above)
  lockedRow: { ...litRim('#474747', '#3a3a3a', '#2d2d2d'), backgroundColor: '#141414', opacity: 0.6 },
  lockedText: { color: colors.textSub },
  lockedNote: {
    fontFamily: fonts.barlowRegular,
    fontSize: 12.5,
    lineHeight: 17,
    color: colors.textMuted,
    marginTop: -4,
  },
});
