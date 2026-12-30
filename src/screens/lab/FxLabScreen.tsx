/**
 * FxLabScreen — the config-driven screen for every EFFECT lab (v4 MASTER
 * Pillar B). One structure across all 12 labs so the student's attention goes
 * to the CONCEPT, not to relearning UI.
 *
 * RACK UNIT (APE_LAB_UX_PROPOSAL 2026-08-23, owner-approved): the lab sits on
 * LabShell's `rack` frame — *reading may scroll; operating may not*:
 *
 *   STAGE — the ANIMATED signal-flow hero (fxAnim, Skia — signal traveling
 *           through the effect) pinned on the glass; pre-Skia clients pin the
 *           static analytic hero instead. Tap the glass = play/stop (owner
 *           2026-07-31, same gate as the header ▶).
 *   BEZEL — the config's key values as legend cells (long-press = lesson),
 *           plus a LIVE measured GR cell on the dynamics labs (REAL engine
 *           readout, never simulated).
 *   DOCK  — ONE fader (the config's continuous teaching parameter, pre-bound
 *           to the lane so cause→effect costs zero taps) + the remaining
 *           params as STICKY option trays (A/B while the glass reacts) + the
 *           shared SOURCE tray. Configs with >4 params fold 2–3 interacting
 *           ones into a single group tray so the dock stays ≤5 keys.
 *           While the source is a CLICK, the SOURCE key is the house
 *           chooser-fader (owner 2026-11-25, click tempo, D85): tap = the same
 *           source tray, closing it hands the lane to the CLICK's tempo
 *           (30–240 BPM, − / + = 1 BPM, double-tap = the lab's own tempo).
 *   WELL  — teaching prose only: the static analytic hero (which ALWAYS
 *           renders — it is the response-curve source of truth), the dynamic
 *           caption, and the audio-path / honest engine notes.
 *
 * The primary source PLAY/STOP is the compact HeaderPlayButton at the TOP
 * RIGHT of the header (LabShell headerAction); LabShell wraps the well in the
 * single LAB NOTES collapsible and renders the Guided-Lesson entry row.
 *
 * HONESTY (§1.7):
 *  - static visuals: "DESIGNED RESPONSE — ANALYTIC" (same formulas as the DSP);
 *  - the animated hero is a MODEL of the signal flowing through the effect,
 *    computed from the SAME param values driving the audio and the SAME fxViz
 *    math — badged as a teaching visual, motion modeled, never a measurement
 *    (the bezel strip may ellipsize the badge; the full text prints in the
 *    well so the complete statement is always readable);
 *  - the GR bezel cell is measured (fxGrStatus), never simulated;
 *  - effect AUDIO needs the v6 engine build — below v6 the visuals + lessons
 *    are fully live and an honest note replaces the audio path.
 *
 * SKIA GATING (skiaGate idiom): fxAnim.tsx is loaded ONLY through
 * requireFxAnim() below — an inline require gated on the foundations probe —
 * so pre-Skia clients never evaluate it and keep today's static heroes.
 *
 * Audio lifecycle = the established generator idiom (gate → genSet/genStart →
 * generation counter → 2 Hz keepalive → stop on blur/unmount), plus: fx params
 * are pushed BEFORE the node is enabled (targets-first, mirrors genSet), and
 * stop disables the whole chain (fxReset) so no lab leaks effects into another.
 */
import { useCallback, useContext, useEffect, useMemo, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import { ApeDsp, AUDIO_UNAVAILABLE_MESSAGE, GEN_MODES, type GenParams } from '../../../modules/ape-dsp';
import { useAudioOutputGate } from '../../features/audio/AudioOutputGate';
import { noteAudioActivity } from '../../features/audio/audioOutputStore';
import { startFenced } from '../../features/audio/startFenced';
import { GuidedLessonSheet, getLabLesson, SOURCE_LESSON, type LabId, type LessonContent } from '../../features/lab/guidedLessons';
import { GrLadder, GrMeter } from '../../features/lab/fxViz';
import { createGrStore, useGr, type GrStore } from './grStore';
import { EngineGate } from '../tools/EngineGate';
import type { EngineState } from '../../features/tools/engine/useDspEngine';
import { colors, fonts } from '../../theme/tokens';
import { CollapsibleSection, HeaderPlayButton, LabChip, LabShell, type LabMode } from './LabShell';
import { LabCheckEnd } from './kit/LabCheckEnd';
import { STEREO_END_GUIDE } from './stereoScreenGuides';
import { useSoundOff } from './rack/silentPath';
import type { ScreenGuide } from '../../features/lab/screenGuide';
import { skiaAvailable } from './foundations/skiaGate';
import { CheckQuestion, type CheckSpec } from './foundations/bits';
import type { BezelItem, DockParam } from './rack/rackTypes';
import { StageAspectReport, StageGlassUnitsH, StageInFullScreen, useStageTextScale } from './rack/stageAspect';
import { ModelNote } from './rack/ModelNote';
import type { FxAnimModel } from './fxAnim';
import { useStopOnAudioMute } from '../../features/audio/useStopOnAudioMute';
// Guided walkthrough (owner plan 2026-11-29, wave 0 = Delay): the page
// reports its values in real units and hands the walk its setters ("Show me").
import { WalkAnchor } from '../../features/lab/walkthrough/WalkAnchor';
import { useGuideRegion } from '../../features/lab/screenGuide/guideRegions';
import { useWalkState, walkName } from '../../features/lab/walkthrough/useWalkState';
import type { WalkBinding, WalkSetters } from '../../features/lab/walkthrough/types';
import { fxWalkFor } from './fxWalks';
import { levelColor } from '../../features/tools/levelColor';
import { useSharedValue, type SharedValue } from 'react-native-reanimated';
import { compGrLevelFrac } from './compBurstGr';
import { gateGrLevelFrac } from './gateEventGr';
import { limitGrLevelFrac } from './limiterEventGr';
import { useStopWhenSilenced } from '../../features/audio/useStopWhenSilenced';
import { useStopOnClose } from '../../features/audio/useStopOnBlur';
import { noteLabSoundStopped } from '../../features/audio/labOutputOwner';
import {
  clampClickBpm,
  clickTempoBlurb,
  clickTempoFromPos,
  clickTempoPos,
  clickTempoRange,
  clickTempoReadout,
  clickTempoShort,
  clickTempoSteps,
  liveClickSource,
  clickPeriodMs,
  anchorAtStart,
  anchorAfterTempoWrite,
  GEN_RETRIGGER_DIP_MS,
  type ClickAnchor,
} from './fxClickTempo';

const GEN_LEVEL_DB = -20;
/** A bezel value the current settings ignore (ignoredBy) — EQ Lab module 6's gray. */
const IGNORED_TINT = '#7a7f8a';
const ACTIVITY_MS = 500;
// 20 Hz (owner 2026-09-11, gear design pass). Was 100 ms / 10 Hz, which is
// thin for a meter whose whole purpose is showing HOW FAST a processor grabs.
// 50 ms is the house rate for exactly this reason (AutotuneLabScreen's glide
// TICK_MS) and sits well inside the documented ≤30 Hz spike bridge rule —
// polling AT the 33 ms ceiling would leave no margin.
//
// ⚠️ What this does and does not buy: it doubles the resolution of the
// MOVEMENT, so the difference between a fast and a slow release is now
// legible. It does NOT make a 5 ms attack visible — fxGrStatus reports the
// INSTANTANEOUS reduction, so any attack shorter than the poll interval is
// still sampled, not captured. Showing true attack speed would need the
// engine to report peak-since-last-read, which is a native change, not a
// timer change.
const GR_POLL_MS = 50;
/** The animated flow panel's height in glass units — fxAnim's FLOW_H (that
 *  module is Skia-gated, so it cannot be imported here; a test pins the two). */
const FX_FLOW_PANEL_H = 118;
/** The compressor's taller display (fxAnim COMP_FLOW_H: the zoomed wave box
 *  plus its GR graph, owner review 2026-12-01); a test pins the two. */
const FX_COMP_FLOW_H = 157;
/** Its tall layout on the M glass (fxAnim COMP_FLOW_TALL_H; owner 2026-12-03:
 *  "Yes, taller display"); a test pins the two. */
const FX_COMP_FLOW_TALL_H = 198;

/** fxAnim — the Skia ANIMATED signal-flow heroes. Loaded ONLY via this inline
 *  require, gated on the foundations Skia probe (skiaGate idiom): pre-Skia
 *  clients never evaluate the module and keep the static fxViz heroes exactly
 *  as before. (`import type` above is erased — no eager load.) */
type FxAnimModule = typeof import('./fxAnim');
let fxAnimModule: FxAnimModule | null = null;
function requireFxAnim(): FxAnimModule | null {
  if (!skiaAvailable) return null;
  if (fxAnimModule == null) fxAnimModule = require('./fxAnim') as FxAnimModule;
  return fxAnimModule;
}

/** Honesty badge for the animated hero (§1.7 — a model, mirroring the math).
 *  Plain words (art grading 2026-10-16: "EXACT JS MIRROR OF THE DSP MATH"
 *  was programmer jargon on a learner's screen). */
const ANIM_BADGE = 'TEACHING MODEL · DRAWN FROM THE SAME MATH AS THE AUDIO · NOT A MEASUREMENT';

/**
 * The line under a dynamics lab's GAIN REDUCTION meter (lab fix round
 * 2026-11-14, report §7 + pattern 10). One GR truth: it says which number is
 * measured (the GR readout and this meter, only while ▶ plays) and which is
 * drawn (the compressor drawing's GR PEAK, worked out from the settings). It
 * never tells a learner to "update the app" — the developer line it replaced.
 */
function grMeterCaption(
  running: boolean,
  fxReady: boolean,
  kind: 'comp' | 'gate' | 'limiter',
  soundOff = false,
  /** The GR cell is showing the MODEL value right now (sound off + a steady
   *  source: BezelItem.silent swaps it in). The words must say the same. */
  modelShown = false,
): string {
  // A gate opens and closes; "grabs" is a compressor's word (two readers, 2026-12-04).
  if (running && kind === 'gate') return 'Measured from the live audio: watch how fast the gate opens and how it closes.';
  // A limiter's two things to watch, in its own words (2026-12-04).
  if (running && kind === 'limiter') return 'Measured from the live audio: watch how far the limiter turns each loud moment down and how fast it lets go.';
  if (running) return 'Measured from the live audio: watch how fast the compressor grabs and how it lets go.';
  // The compressor shows its MODEL whenever nothing is measured (owner
  // 2026-12-03): the GR readout and the GR meter say the same number.
  if (kind === 'comp' && modelShown) {
    const hear = fxReady ? ' Tap ▶ to measure the real one.' : Platform.OS === 'web' ? ' In the phone app, with sound on, ▶ measures the real one.' : '';
    return `Nothing is measured while the sound is stopped, so the GR readout and the GR meter show MODEL: the reduction your settings are designed to give (on SOUND EVENT, its deepest point).${hear}`;
  }
  // The gate the same way (2026-12-04), in its own words: its MODEL is the
  // display's GR PEAK on every source, and GR PEAK is the most a sound event
  // is turned down, which at RLS 500 ms is not the graph's deepest point.
  if ((kind === 'gate' || kind === 'limiter') && modelShown) {
    const hear = fxReady ? ' Tap ▶ to measure the real one.' : Platform.OS === 'web' ? ' In the phone app, with sound on, ▶ measures the real one.' : '';
    return `Nothing is measured while the sound is stopped, so the GR readout and the GR meter show MODEL, worked out from your settings: the readout shows GR PEAK, and the meter moves with the GR graph.${hear}`;
  }
  const drawn = kind === 'comp' ? ' On CLICK, the GR PEAK in the drawing is worked out from your settings, so it shows even while stopped.' : '';
  const measure = fxReady
    ? ' With sound on, ▶ measures the real one here.'
    : Platform.OS === 'web'
      ? ' In the phone app, with sound on, ▶ measures the real one.'
      : '';
  // Sound off (phase 2, S3; checker C4 FAIL-1): the words follow what the GR
  // cell shows in EVERY state — MODEL on a steady tone, "— dB" otherwise.
  if (soundOff && modelShown) {
    return `Sound is off, so nothing is measured: on this steady tone the GR readout shows MODEL, the reduction your settings are designed to give.${measure}`;
  }
  if (soundOff) {
    return `Sound is off, so nothing is measured and GR reads — dB: a click or noise has no steady level to model.${measure}${drawn}`;
  }
  if (fxReady) {
    return `Tap ▶ to measure the real reduction: this meter and the GR readout on the display then follow the live audio. Stopped, GR reads — dB.${drawn}`;
  }
  return Platform.OS === 'web'
    ? `On the web the effect audio can’t play, so nothing is measured here and GR reads — dB. In the phone app, ▶ plays the source and this meter shows the real reduction.${drawn}`
    : `The effect audio can’t play on this device, so nothing is measured here and GR reads — dB. The drawing and the lessons still work.${drawn}`;
}

/** "STEREO IMAGING LAB" → "Stereo Imaging Lab": the end layer names the lab
 *  as the learner reads it (LabCheckEnd `labTitle`). */
function labTitleWords(title: string): string {
  return title.toLowerCase().replace(/(^|\s)([a-z])/g, (_m, sp: string, c: string) => sp + c.toUpperCase());
}

/** The SOURCE_LESSON control key for a generator source, from its mode. */
function sourceKeyForGen(gen: GenParams): string {
  switch (gen.mode) {
    case GEN_MODES.sine: return 'sine';
    case GEN_MODES.white: return 'white';
    case GEN_MODES.pink: return 'pink';
    case GEN_MODES.brown: return 'brown';
    case GEN_MODES.blue: return 'blue';
    case GEN_MODES.violet: return 'violet';
    case GEN_MODES.sweepLin:
    case GEN_MODES.sweepLog: return 'sweep';
    case GEN_MODES.impulse:
    case GEN_MODES.click: return 'click';
    case GEN_MODES.burst: return 'burst';
    case GEN_MODES.additive: return 'additive';
    default: return 'sine';
  }
}

/** Continuous dock-fader spec for the config's teaching parameter. The range
 *  spans the taught chip values (nothing untested is reachable); `snap`
 *  quantizes the mapped value so readouts/captions stay clean. */
export type FxFaderSpec = {
  min: number;
  max: number;
  /** Log taper (frequencies, time constants). Default linear. */
  log?: boolean;
  snap?: (v: number) => number;
  format: (v: number) => string;
  /** ≤7 mono chars for the dock button / bezel cell. Defaults to `format`. */
  formatShort?: (v: number) => string;
  /** The param's NEUTRAL value in natural units — double-tapping the lane
   *  returns here (owner ruling 2026-09-11). Declared as a value, not a lane
   *  fraction, so it stays readable and survives a range change; the lane
   *  fraction is derived with the same faderPos the live value uses.
   *
   *  ⚠️ Most teaching faders have NO honest home and must omit this. They are
   *  POSITION parameters — which frequency, how long a delay, where the
   *  threshold sits — and no value on their scale is neutral. Only ten of the
   *  twelve effect labs were left without one deliberately (2026-09-11 audit);
   *  inventing a home for a delay time would teach a relationship that does
   *  not exist. */
  home?: number;
  /** How many equal steps the lane has (rack `DockParam.steps`): the lane's
   *  − / + keys then move exactly one step per tap. Phase's DELAY R: 100
   *  steps of 0.1 ms over 0–10 ms, so the 1.1 ms and 2.3 ms the steps quote
   *  can be set exactly (owner 2026-11-15: "build waves 1 thru 3", D62 PH-06). */
  steps?: number;
};

export type FxParamSpec = {
  /** Section head above the chip row (trays / group sheets). */
  label: string;
  /** SHORT dock-button label (Oswald 12, one line). Defaults to `label`. */
  short?: string;
  paramId: number;
  /** Guided-lesson control key (content.ts) — omitted = opens the lab lesson. */
  lessonKey?: string;
  /** A few plain words after the section head inside a GROUP tray, on the same
   *  line ("ATTACK · how fast it grabs"; owner 2026-11-15: "build waves 1 thru
   *  3", D62 CMP-02). No new element: it rides inside the head's Text. */
  hint?: string;
  /** Per-choice tray blurb (owner 2026-08-28) — author for CONCEPTUAL choices
   *  (filter types, modes); numeric teaching values stay label-only. */
  choices: { label: string; value: number; blurb?: string }[];
  initial: number;
  /** Present = this param docks as THE pre-bound lane fader instead of an
   *  options tray (exactly ONE per config — the teaching parameter). Its
   *  chips retire; the fader range spans them. */
  fader?: FxFaderSpec;
};

export type FxSourceSpec = {
  label: string;
  /** Compact dock-button value (~7 mono chars). Defaults to `label`. */
  short?: string;
  gen: GenParams;
  /** Tray blurb: why you'd audition THIS effect on THIS source. */
  blurb?: string;
  /** The level the ENGINE'S DETECTOR settles at for this source, when it
   *  settles at all. Only a steady tone has one: the detector is a one-pole
   *  peak follower (Effects.hpp DynamicsEffect::processStereo "Peak
   *  detector" lines, currently :393-396), so a click or a noise source never
   *  reaches its own peak — it under-reads by 7-13 dB depending on attack.
   *  A dynamics hero may mark the operating point ONLY where this is set;
   *  marking a transient source's peak draws an operating point the processor
   *  never occupies, and the drawing then contradicts the live GR meter
   *  beside it. */
  steadyPeakDb?: number;
  /** The MONO comparison beside stereo-spread sources (Stereo Imaging lab,
   *  engine 10): L == R, so the side is zero — the hero draws it that way
   *  ("nothing to widen") instead of the stereo test tone. */
  monoCompare?: boolean;
  /** Set by liveClickSource on a CLICK whose tempo the student moved: the
   *  lab's opening tempo, so a drawing scales its window by opening ÷ live
   *  and keeps step with the sound (owner 2026-11-25). */
  clickOpenBpm?: number;
  /** PACED (owner 2026-12-02: "slow down the tempo"; picked "1 burst a
   *  second"): the screen plays ONE of the generator's bursts every `paceMs`
   *  — it re-arms the mode each period (Generator.hpp setMode: a retrigger
   *  from silence restarts the burst at its start) and sets the generator to
   *  OFF once the burst has played (PACE_OFF_MS). JS only, so OTA-safe. */
  paceMs?: number;
  /** How long each paced sound plays before OFF (default PACE_OFF_MS).
   *  The compressor's SOUND EVENT is a 1 kHz tone held 300 ms (owner
   *  2026-12-03: "The attack should change the SLOPE of the GR AND NOT the
   *  amount of GR" → "Yes, 300 ms tone"): long enough for every ATTACK to
   *  reach full GR. The engine fades every start and stop over 10 ms. */
  paceOnMs?: number;
  /** THE PACED SOUND'S SHAPE (owner 2026-12-03: "a real ADSR shape"): the
   *  level the tone starts at and the level writes that follow, each
   *  `[ms after the start, dB]`, RELATIVE TO THE LAB LEVEL (0 = −20 dBFS).
   *  The engine glides each write over 15 ms, so small steps make a smooth
   *  rise, drop and fade (compBurstGr.ts compNoteSchedule). JS only, so
   *  OTA-safe. */
  paceEnv?: { startDb: number; steps: readonly (readonly [number, number])[] };
  /** DRY, THEN THROUGH THE EFFECT (owner 2026-12-05, Compression: "the note
   *  should start at screen left, then repeat again as it crosses the
   *  compressor bar"). Each period the note plays twice: first DRY, as the
   *  drawing's note starts at IN's left edge (each of `set` held at its
   *  `value`, settings where the effect does nothing), then again at
   *  `againAtMs`, through the effect at the student's own setting, as the
   *  drawn note crosses into COMP. A slider moved during the dry note is kept
   *  and sent when the second note starts. MAKEUP is one of them (owner
   *  2026-12-05: "Make up gain is affecting incoming signal. should only
   *  affect outgoing post compressor signal for user comparisson"). */
  paceDry?: { set: readonly { paramId: number; value: number }[]; againAtMs: number };
  /** The source's name for the guide and its help entry when the generator
   *  mode alone cannot tell it apart (the SOUND EVENT is a sine). */
  walkKey?: string;
};

/** When a paced burst is switched OFF: its 50 ms have played, and the engine's
 *  next own burst (250 ms in) is far off, so timer slack cannot cut either. */
export const PACE_OFF_MS = 70;

/** Every generator write from an effect lab: the lab level, the stereo spread
 *  CLEARED unless this source sets it (engine 10 — the spread persists
 *  natively like every generator target, so a source without it must not
 *  inherit the Stereo lab's), then the source's own params. */
function genParamsFor(src: FxSourceSpec): GenParams {
  return { levelDb: GEN_LEVEL_DB, stereoSpreadRad: 0, ...src.gen };
}

/** The lab's own tempo for a CLICK source, or undefined for any other source
 *  (owner 2026-11-25, click tempo). */
function clickPresetOf(src: FxSourceSpec | undefined): number | undefined {
  return src?.gen.mode === GEN_MODES.click ? clampClickBpm(src.gen.clickBpm) : undefined;
}

export type FxLabConfig = {
  labId: LabId;
  /** Screen Guide (owner 2026-10-31): the ⓘ per tab (explore / learn / check). */
  guide?: (mode: LabMode) => ScreenGuide | undefined;
  /** false = a concept lab: the ⓘ takes the accuracy chip's spot (chip rule, D37). */
  accuracy?: boolean;
  /** The silent learner's line (lab fix round 1, 2026-11-14, row 3; rack
   *  `RackStage.soundOffLine`): shown at the top of the well while sound is
   *  off. Only where the picture really shows what the ear would hear. */
  soundOffLine?: boolean | string;
  /** fx::Id of this lab's node. */
  fxId: number;
  title: string;
  subtitle: string;
  intro: string;
  exploreCaption: string;
  /** Added after the caption: words that follow the control values as well as
   *  the source. '' adds nothing. */
  captionExtra?: (values: Record<number, number>, source: FxSourceSpec) => string;
  /** A source that needs its own caption, by its label (owner 2026-11-05). */
  exploreCaptionBySource?: Record<string, string>;
  sources: FxSourceSpec[];
  /** Engine 10+ (ApeDsp.stereoSpreadAvailable): REPLACES `sources` when the
   *  generator can render a stereo-spread source. Older builds keep `sources`
   *  exactly, so a label never promises stereo the audio cannot play. */
  stereoSources?: FxSourceSpec[];
  params: FxParamSpec[];
  /** Fixed params pushed on start before the user params (e.g. mod mode). */
  fixed?: { paramId: number; value: number }[];
  /** Bezel legend cells (short ALL-CAPS keys, ≤4 — keep 3 where the LIVE GR
   *  cell auto-appends via `pollGr`; the SOURCE reads on its dock key). */
  bezel: {
    k: string;
    paramId: number;
    /** First-visit plain words (S3 `BezelItem.caption`, ≤ 14 chars). */
    caption?: string;
    /** A shorter key for a cell too narrow for `k` (rack `BezelItem.kNarrow`;
     *  Reverb's DECAY TIME (RT60) → DECAY TIME, owner 2026-11-15 D62 RV-01). */
    kNarrow?: string;
  }[];
  /** 2–3 INTERACTING params folded into ONE group tray so the dock stays ≤5
   *  keys. Grouped params drop their individual dock buttons. */
  dockGroups?: {
    id: string;
    label: string;
    paramIds: number[];
    /** Compact combined value for the dock key (~7 mono chars). */
    valueLabel: (values: Record<number, number>) => string;
    lessonKey?: string;
  }[];
  /** The hero teaching visual, rendered from the current param values. */
  Hero: (values: Record<number, number>, src?: FxSourceSpec) => ReactNode;
  heroBadge: string;
  /** Phase 3 (owner's decision 3, S3 `RackStage.modelNote`): ONE plain
   *  sentence, sentence case, saying what the moving picture is and is not —
   *  drawn where the all-caps ANIM_BADGE was. */
  modelNote?: string;
  /** Phase 3: the same for the DESIGNED RESPONSE curve in the well (instead
   *  of the all-caps heroBadge there). */
  curveNote?: string;
  /** `ctx` (owner 2026-11-25, click tempo): the selected source as it plays
   *  now, and the live tempo of this lab's CLICK (when it has one), so a
   *  caption that names the tempo names the one the student set. */
  heroCaption?: (values: Record<number, number>, ctx?: { source?: FxSourceSpec; clickBpm?: number }) => string;
  /** The ANIMATED signal-flow hero: maps the CURRENT param values to a fxAnim
   *  model. Optional — labs without an authored animation (or clients without
   *  Skia) pin the static Hero on the stage, exactly as before. */
  anim?: (values: Record<number, number>, src?: FxSourceSpec) => FxAnimModel;
  /** Poll the live GR readout while running (which field to show). */
  pollGr?: 'comp' | 'gate' | 'limiter';
  /** The GR the settings are DESIGNED to give on a steady source (the transfer
   *  curve's own number), shown on the GR cell marked MODEL while sound is off
   *  (phase 2, S3 `BezelItem.silent`). undefined = no honest model (a click or
   *  noise source): the cell keeps "— dB". */
  grModel?: (values: Record<number, number>, src: FxSourceSpec) => number | undefined;
  /** Optional honest note under the audio section. */
  note?: string;
  /** Retrieval checks rendered after THE AUDIO PATH (learning pass
   *  2026-08-31: the FX fleet was the app's sole zero-retrieval holdout —
   *  35 other lab files import CheckQuestion). Auto-shuffled. */
  checks?: CheckSpec[];
  /** A control the current settings IGNORE (Equalizer: GAIN on a pass filter,
   *  Q on the high-pass): return the plain reason, and the bezel cell reads
   *  "—" in gray while the dock key shows LOCKED, dimmed, and prints the
   *  reason on a tap (rackTypes `locked`) — EQ Lab module 6's grey-out, copied
   *  (lab fix round 2026-11-14, quick win 16). The value is kept, so it is
   *  back as it was when the shape uses it again.
   *  ADDITIVE (GATE-02, owner 2026-11-15: "build waves 1 thru 3", D62): it also
   *  gets the selected source and whether sound is off, and may return
   *  `{ why, value }` for a control that WORKS but shows nothing in this state:
   *  the key reads `value` instead of LOCKED (rack `lockedValue`, "not yet"),
   *  a tap prints `why`, and the bezel keeps the setting. Never "ignored". */
  ignoredBy?: (
    paramId: number,
    values: Record<number, number>,
    ctx: { source?: FxSourceSpec; soundOff: boolean },
  ) => string | { why: string; value: string } | undefined;
  /** While a `monoCompare` source is selected, text that only holds for the
   *  stereo sources is left out (owner 2026-10-24, Stereo lab): the badge, the
   *  caption in the states `caption` returns true for, and the wrong-answer
   *  hint of the listed check indexes. No replacement text. */
  monoCompareHides?: { badge?: boolean; caption?: (values: Record<number, number>) => boolean; wrongHintChecks?: number[] };
  /** A lower top for the CLICK tempo than twice the opening tempo, where this
   *  lab's drawing cannot follow the sound any faster (owner 2026-11-25, click
   *  tempo; the Gate). `why` is the plain line the tray says. */
  clickTempoMax?: { bpm: number; why: string };
};

/** A control's walkthrough name: its dock label in lower case, letters and
 *  digits only (TIME → time, PING-PONG → pingpong). fxWalks.ts names keys,
 *  readouts and done rules with it; a test checks every name is real. */
/** The dry note's settings on (paceDry): the effect does nothing to it. */
function dryOn(fxId: number, dry: NonNullable<FxSourceSpec['paceDry']>): void {
  for (const d of dry.set) ApeDsp.fxSet(fxId, d.paramId, d.value);
}
/** …and the student's own settings back, for the note through the effect. */
function dryOff(fxId: number, dry: NonNullable<FxSourceSpec['paceDry']>, vals: Record<number, number>): void {
  for (const d of dry.set) ApeDsp.fxSet(fxId, d.paramId, vals[d.paramId]);
}
export function fxWalkName(p: Pick<FxParamSpec, 'short' | 'label'>): string {
  return walkName(p.short ?? p.label);
}

/** The currently selected choice's chip label (bezel/valueLabel source). */
function choiceLabel(p: FxParamSpec, v: number): string {
  return p.choices.find((c) => c.value === v)?.label ?? String(v);
}

/** Compact value for a dock key / bezel cell: a short chip label stands as-is;
 *  a long one keeps its leading value token ('PEAK (BELL)' → 'PEAK') — but
 *  never amputates a unit ('80 ms SLAP' → '80 ms', not '80'; design pass
 *  2026-08-31: unitless bezel numbers were decodable only by someone who no
 *  longer needs the lab). */
function shortChoice(label: string): string {
  if (label.length <= 8) return label;
  const parts = label.split(' ');
  return parts.length > 1 && /^(dB|Hz|kHz|ms|s|%)$/.test(parts[1]) ? `${parts[0]} ${parts[1]}` : parts[0];
}

/** Fader 0..1 lane position ↔︎ param value (lin or log taper). */
function faderPos(s: FxFaderSpec, v: number): number {
  const p = s.log ? Math.log(v / s.min) / Math.log(s.max / s.min) : (v - s.min) / (s.max - s.min);
  return Math.max(0, Math.min(1, p));
}
function faderVal(s: FxFaderSpec, pos: number): number {
  const p = Math.max(0, Math.min(1, pos));
  const v = s.log ? s.min * Math.pow(s.max / s.min, p) : s.min + (s.max - s.min) * p;
  return s.snap ? s.snap(v) : v;
}

/* ── THE GLASS DRAWING, and the same drawing in FULL SCREEN ─────────────────
 * Owner 2026-09-30 (D35 — full screen is a WORKING surface): "full screen on
 * most labs … Stereo image, gate, compressor, limiter". The rack owns the
 * button and the viewer (stage.fullScreen); this component is what it draws,
 * on the glass AND inside the viewer, so the two never drift apart:
 *
 *  - It lays out in GLASS units × ts (useStageTextScale: 1 on the glass,
 *    rendered ÷ glass width in the viewer). The flow hero paints itself
 *    through a scaled Skia Group (fxAnim) and the GR ladder multiplies every
 *    one of its pixels by the same `scale`, so EVERYTHING zooms with the step
 *    — the ladder comes along because the learner works the compressor in
 *    full screen and must see the reduction move. The live GR number is
 *    already a bezel cell, so it rides the viewer's top readouts too.
 *  - It reports the GLASS's own shape (width ÷ height) through
 *    StageAspectReport, so the viewer's canvas at every zoom is the glass
 *    scaled, not a tall box with a thin strip in it. The glass instance records
 *    the shape; the viewer instance reports it (1× = the whole drawing).
 *  - The static (pre-Skia) hero is a fixed-height SVG whose text cannot grow:
 *    it reports `fixed()`, and the rack shows no FULL SCREEN key — the
 *    StageBox rule. Every shipping client has Skia, so all 12 labs get it.
 */
/** The GR meter fed straight from the lab's GR store: only this meter
 *  re-renders on each reading, never the whole lab (finding 2, 2026-12-08). */
function GrMeterLive({ store, ...rest }: { store: GrStore } & Omit<ComponentProps<typeof GrMeter>, 'grDb'>) {
  return <GrMeter grDb={useGr(store)} {...rest} />;
}

function FxStage({
  w,
  h,
  shape,
  onShape,
  onToggle,
  running,
  pollGr,
  grStore,
  grModel,
  grLive,
  anim,
  staticHero,
}: {
  w: number;
  h: number;
  /** The glass's width ÷ height (host state): the glass instance reports it
   *  through `onShape`, the viewer instance zooms in it. State, not a ref, so
   *  a rotation while the viewer is up re-reports the new shape. */
  shape: number;
  onShape: (shape: number) => void;
  onToggle?: () => void;
  running: boolean;
  pollGr?: 'comp' | 'gate' | 'limiter';
  /** The live measured GR (grStore.ts): read here, so a reading re-renders
   *  this stage and the ladder, never the whole lab. */
  grStore: GrStore;
  /** With nothing measured, the GR the settings are designed to give (the
   *  compressor: GR PEAK on the BURST, the settled GR on the SINE); the ladder
   *  shows it marked MODEL (owner 2026-12-03: "Vertical GR meter on far right
   *  does not show anything"). */
  grModel?: number;
  /** The drawing's GR at COMP, in time with the burst (fxAnim CompFlow). */
  grLive?: SharedValue<number>;
  /** The animated hero, or null when the static hero holds the stage. */
  anim: ReactNode | null;
  staticHero: ReactNode;
}) {
  const ts = useStageTextScale();
  const inFull = useContext(StageInFullScreen);
  const report = useContext(StageAspectReport);
  const hasAnim = anim != null;
  const grDb = useGr(grStore);
  // The CURRENT glass shape, on purpose: the flow scene is a fixed-height
  // strip that does not grow to fill a taller box, so reporting the upright
  // shape sideways left empty bands above and below it (tried 2026-10-01).
  // Sideways full screen uses FIT to fill the height instead.
  useEffect(() => {
    if (!inFull && w > 0 && h > 0) onShape(w / h);
  }, [inFull, w, h, onShape]);
  useEffect(() => {
    if (!report) return;
    if (!hasAnim) {
      report.fixed(); // a fixed-height SVG: no FULL SCREEN key
      return;
    }
    if (inFull) report.aspect(shape, 0);
  }, [report, hasAnim, inFull, shape]);
  // Glass units: on the glass this is (w, h); in the viewer the box is the
  // glass × ts, so dividing by ts gives the glass back.
  const gh = h / ts;
  // The Compression walk lights the GR ladder by name (rule 41, pre-review
  // 2026-12-01): a measured spot, not a share of the glass, which drifts on
  // wide screens.
  const ladderRef = useRef<View>(null);
  useGuideRegion(pollGr === 'comp' ? 'comp.ladder' : null, ladderRef);
  // The gate's GR meter, by its own name (walks/gateWalk.ts). One of the two is always off.
  useGuideRegion(pollGr === 'gate' ? 'gate.ladder' : null, ladderRef);
  // The limiter's, the same way (walks/limiterWalk.ts). Only one of the three is ever on.
  useGuideRegion(pollGr === 'limiter' ? 'limit.ladder' : null, ladderRef);
  return (
    // Tapping the display toggles play/stop (owner 2026-07-31).
    <Pressable
      style={{ width: w, height: h, flexDirection: 'row', alignItems: 'center' }}
      onPress={onToggle}
      accessibilityRole="button"
      accessibilityLabel={running ? 'Tap to stop the effect audio' : 'Tap to play the source through the effect'}
    >
      <View style={{ flex: 1, justifyContent: 'center' }}>
        {/* The drawing is told its room in glass units: the Compression display
            draws its tall layout on the M glass (fxAnim CompFlow). */}
        {hasAnim ? <StageGlassUnitsH.Provider value={gh}>{anim}</StageGlassUnitsH.Provider> : <View style={{ paddingHorizontal: 6 }}>{staticHero}</View>}
      </View>
      {/* The console's GR ladder, standing to the RIGHT of the display
          exactly as it does on the desk (owner 2026-09-11, from a Midas
          `dyn` page). It hangs from 0 at the top and grows DOWNWARD
          with the amount of reduction — gain reduction is a
          subtraction, and the meter reads like one. Dynamics labs only;
          fed the same real fxGrStatus value as the bezel cell, and 0
          while nothing is sounding. In full screen it scales with the
          drawing (`scale`), never left behind at glass size. */}
      {pollGr ? (
        <View ref={ladderRef} collapsable={false} style={{ paddingRight: 4 * ts, paddingLeft: 2 * ts }}>
          <GrLadder
            grDb={running ? grDb : (grModel ?? 0)}
            model={!running && grModel != null}
            // Room for the MODEL line inside the display's height (it was cut
            // off at the bottom, and the GR head at the top).
            captionRoom={grModel != null}
            // Stopped, the MODEL lights in time with the drawing: only once
            // the burst reaches COMP (owner 2026-12-03, "NOT BEFORE").
            liveDb={!running && grModel != null ? grLive : undefined}
            // The compressor's GR in the colour of the level it leaves, as
            // the GR graph (owner 2026-12-03: 0 dB = the peak's own colour).
            segColor={pollGr === 'comp' ? (d: number) => levelColor(compGrLevelFrac(d)) : undefined}
            maxDb={pollGr === 'gate' ? 70 : 30}
            // The column spans the flow PANEL (fxAnim FLOW_H = FX_FLOW_PANEL_H),
            // head included, so the ladder stands exactly as tall as the display
            // beside it — it used to run past the panel to within a few points
            // of the bezel (grading 2026-10-16: "top cut off").
            // The compressor's display fills a taller glass (a tablet, a desktop
            // window): the ladder stands as tall as it does (fxAnim CompFlow fillH).
            height={Math.max(60, Math.min(gh - 26, (pollGr === 'comp' ? (gh >= FX_COMP_FLOW_TALL_H - 1 ? Math.max(FX_COMP_FLOW_TALL_H, Math.floor(gh)) : FX_COMP_FLOW_H) : FX_FLOW_PANEL_H) - 20))}
            scale={ts}
            // The Gate's display is the compressor's layout (fxAnim GateFlow,
            // 2026-12-04): its meter stands as tall, and shows GR in the colour
            // of the level that leaves, on the gate's own 0 to 70 dB scale.
            {...(pollGr === 'gate'
              ? {
                  segColor: (d: number) => levelColor(gateGrLevelFrac(d)),
                  height: Math.max(60, Math.min(gh - 26, (gh >= FX_COMP_FLOW_TALL_H - 1 ? Math.max(FX_COMP_FLOW_TALL_H, Math.floor(gh)) : FX_COMP_FLOW_H) - 20)),
                }
              : {})}
            // The Limiter's display too (fxAnim LimitFlow, 2026-12-04), on its 0 to 30 dB scale.
            {...(pollGr === 'limiter'
              ? {
                  segColor: (d: number) => levelColor(limitGrLevelFrac(d)),
                  height: Math.max(60, Math.min(gh - 26, (gh >= FX_COMP_FLOW_TALL_H - 1 ? Math.max(FX_COMP_FLOW_TALL_H, Math.floor(gh)) : FX_COMP_FLOW_H) - 20)),
                }
              : {})}
          />
        </View>
      ) : null}
    </Pressable>
  );
}

export function FxLabScreen({ config }: { config: FxLabConfig }) {
  const { requestAudioOutput } = useAudioOutputGate();
  // The glass's width ÷ height — what FULL SCREEN zooms in (see FxStage).
  // Seeded with a 390-wide phone's 'S' glass; the glass reports its own.
  const [glassShape, setGlassShape] = useState(368 / 158);
  const focused = useIsFocused();
  /** The app's audio output is off (S3 silent path). */
  const soundOff = useSoundOff();

  const [gate] = useState<EngineState>(() => {
    if (!ApeDsp.isAvailable()) return 'absent';
    return ApeDsp.engineVersion() >= 2 ? 'idle' : 'spike';
  });
  const engineReady = gate === 'idle';
  const fxReady = engineReady && ApeDsp.fxAvailable();
  // The source list this build can actually play (engine 10 stereo sources).
  const presetSources = useMemo(
    () => (config.stereoSources && ApeDsp.stereoSpreadAvailable() ? config.stereoSources : config.sources),
    [config.stereoSources, config.sources],
  );
  /** The student's CLICK tempo, by source index (owner 2026-11-25, click tempo,
   *  D85). Screen state only, like every other dock value here: it lasts while
   *  this lab screen is open and is never saved, so the next visit opens at
   *  the lab's own tempo. Unset = the preset. */
  const [clickTempo, setClickTempoState] = useState<Record<number, number>>({});
  // The sources AS THEY PLAY NOW — the one source of truth for the sound
  // (genParamsFor), every drawing (anim / Hero), the captions and the dock.
  // At the lab's own tempo each is the very same object as the preset.
  const sources = useMemo(
    () => presetSources.map((s, i) => liveClickSource(s, clickPresetOf(s), clickTempo[i])),
    [presetSources, clickTempo],
  );
  /** The live tempo of this lab's CLICK (the first, the only one any lab has). */
  const labClickIdx = presetSources.findIndex((s) => clickPresetOf(s) != null);
  const labClickBpm = labClickIdx >= 0 ? clampClickBpm(sources[labClickIdx].gen.clickBpm) : undefined;

  const [sourceIdx, setSourceIdx] = useState(0);
  const [values, setValues] = useState<Record<number, number>>(() =>
    Object.fromEntries(config.params.map((p) => [p.paramId, p.initial])),
  );
  const [running, setRunning] = useState(false);
  /** THE CLICK ANCHOR (third pass, 2026-11-25; owner: "what you hear should
   *  match what you see"): the heard clicks sit at t0 + k·P in wall-clock time
   *  (performance.now()). Set when the click starts sounding (▶, or choosing
   *  the CLICK while playing) and moved on every tempo write, at the moment of
   *  the write (anchorAfterTempoWrite mirrors the generator's timer). Every
   *  drawing maps it onto the wall clock each frame (fxAnim useHitGrid), so a
   *  remount, a lost focus or a stalled frame never parts picture and sound.
   *  While nothing sounds it still moves with the tempo, so the picture stays
   *  continuous. */
  const [clickAnchor, setClickAnchor] = useState<ClickAnchor>(() => anchorAtStart(clickPeriodMs(labClickBpm), performance.now()));
  /** The tempo last written per source, ahead of the render (a drag sends many). */
  const writtenTempoRef = useRef<Record<number, number>>({});
  // Something else can silence this lab — backgrounding, shake-to-mute, the
  // idle auto-mute. Without this the transport stayed lit over silence.
  useStopOnAudioMute(setRunning);

  const [genError, setGenError] = useState('');
  // The live GR lives in a small store, not in this screen's state: a reading
  // every 50 ms re-rendered the WHOLE lab (150-300 ms of JS each), so during a
  // note the readout fell 170-310 ms behind the drawing (finding 2,
  // 2026-12-08). Only the GR cell, ladder and meter subscribe.
  const [grStore] = useState(createGrStore);
  /** The drawing's GR at COMP, written on the UI thread (the GR meter's MODEL). */
  const grLive = useSharedValue(0);

  // Help popup — one sheet, but it can show either the LAB lesson (controls,
  // GR meter) or the shared SOURCE lesson (test signals). Track which.
  const [help, setHelp] = useState<{ lesson: LessonContent; key?: string } | null>(null);
  const labLesson = useMemo(() => getLabLesson(config.labId), [config.labId]);
  const openLesson = useCallback((key?: string) => setHelp({ lesson: labLesson, key }), [labLesson]);
  const openSourceHelp = useCallback((gen: GenParams, walkKey?: string) => setHelp({ lesson: SOURCE_LESSON, key: walkKey ?? sourceKeyForGen(gen) }), []);
  // MONO comparison source: hide text that only holds in stereo (monoCompareHides).
  const monoSelected = sources[sourceIdx]?.monoCompare === true;
  const heroBadgeText = monoSelected && config.monoCompareHides?.badge ? undefined : config.heroBadge;
  const showCaption = !!config.heroCaption && !(monoSelected && config.monoCompareHides?.caption?.(values));
  // The rack's single help router: 'src' routes to the CURRENT source's entry
  // in the shared SOURCE lesson; everything else is a lab-lesson control key.
  const openHelp = useCallback(
    (key?: string) => {
      if (key === 'src') openSourceHelp(sources[sourceIdx].gen, sources[sourceIdx].walkKey);
      else openLesson(key);
    },
    [sources, sourceIdx, openSourceHelp, openLesson],
  );

  // The gated animated-hero module (null on pre-Skia clients).
  const fxAnim = useMemo(() => (config.anim ? requireFxAnim() : null), [config.anim]);
  const animOnStage = fxAnim != null && config.anim != null;

  // -- Audio lifecycle (generation-guarded; chain reset on every stop) -------
  const genRef = useRef(0);
  // Double-tap ▶ (bug hunt 2026-09-30, FmLab's pattern): a superseded start
  // only stops/resets when nothing newer wants it — otherwise its fxReset
  // disabled the effect the newer start had just enabled.
  const wantRef = useRef(false);
  const latestRef = useRef({ sourceIdx, values });
  /** True while a DRY note plays (paceDry): its setting is held at the dry value. */
  const dryRef = useRef(false);
  latestRef.current = { sourceIdx, values };
  /** The live sources, for a CLICK tempo moved while a start is in flight. */
  const sourcesRef = useRef(sources);
  sourcesRef.current = sources;
  /** The lab's own CLICK tempo while the student's differs (else null): stop
   *  writes it back, so a slowed click never outlives this lab in the native
   *  generator. (Every other CLICK in the app also sets its own tempo.) */
  const clickHomeRef = useRef<number | null>(null);
  clickHomeRef.current = labClickIdx >= 0 && sources[labClickIdx] !== presetSources[labClickIdx] ? clickPresetOf(presetSources[labClickIdx])! : null;

  const pushAllParams = useCallback(
    (vals: Record<number, number>) => {
      for (const f of config.fixed ?? []) ApeDsp.fxSet(config.fxId, f.paramId, f.value);
      for (const p of config.params) ApeDsp.fxSet(config.fxId, p.paramId, vals[p.paramId]);
      ApeDsp.fxSet(config.fxId, 0, 1); // enable LAST (targets-first)
    },
    [config],
  );

  const start = useCallback(async () => {
    if (!fxReady) return;
    const gen = ++genRef.current;
    wantRef.current = true;
    const ok = await requestAudioOutput();
    if (!ok || gen !== genRef.current) return;
    setGenError('');
    ApeDsp.genSet(genParamsFor(sources[sourceIdx]));
    pushAllParams(values);
    const dryAt = sources[sourceIdx].paceDry;
    if (dryAt) {
      // The first note plays DRY (paceDry): set before the start, so none of it is compressed.
      dryOn(config.fxId, dryAt);
      dryRef.current = true;
    }
    try {
      // The fence (startFenced): a mute, a stop, or a stop-all that lands
      // while the native start is in flight wins — this start never sounds on.
      const fenced = await startFenced({
        start: () => ApeDsp.genStart(),
        // A newer ▶ owns the voice and the effect; a stop meanwhile silences both.
        stop: (_s, why) => {
          if (why === 'superseded' && wantRef.current) return;
          void ApeDsp.genStop();
          ApeDsp.fxReset();
          ApeDsp.genSet({ stereoSpreadRad: 0 });
        },
        isCurrent: () => gen === genRef.current,
      });
      if (fenced.status !== 'started') return;
      /** The native start has just returned and the click plays at once from
       *  silence (Generator.hpp applyTrigger): this is the heard click's time,
       *  to within the start call's return (a few ms) and the output latency.
       *  (Not taken before the fence: it may wait on a notice first.) */
      const startedAt = performance.now();
      // A source/fader moved while the start was in flight skipped its live
      // push (running was still false) — send the newest now, so the display
      // and the audio agree (bug hunt 2026-09-30 day; Oscillator's fix).
      const latest = latestRef.current;
      let retriggered = false;
      if (latest.sourceIdx !== sourceIdx) {
        ApeDsp.genSet(genParamsFor(sources[latest.sourceIdx]));
        retriggered = true;
      }
      // …and a CLICK tempo moved meanwhile (owner 2026-11-25, click tempo).
      const liveNow = sourcesRef.current[latest.sourceIdx];
      if (liveNow !== sources[latest.sourceIdx]) {
        ApeDsp.genSet(genParamsFor(liveNow));
        retriggered = true;
      }
      if (latest.values !== values) pushAllParams(latest.values);
      setRunning(true);
      // The click sounds from the start; a write with a mode now (above) re-arms
      // it after the 10 ms dip (Generator.hpp renderInto), so it restarts then.
      if (labClickIdx >= 0) {
        const P = clickPeriodMs(sourcesRef.current[labClickIdx].gen.clickBpm);
        setClickAnchor(retriggered ? anchorAtStart(P, performance.now(), GEN_RETRIGGER_DIP_MS) : anchorAtStart(P, startedAt));
      }
      noteAudioActivity();
    } catch (e) {
      if (gen === genRef.current) setGenError(AUDIO_UNAVAILABLE_MESSAGE);
      // Only a start that still owns the effect disarms it (bug pass 3,
      // 2026-09-30): a SUPERSEDED start failing late reset the newer start's
      // effect — ■ lit, the faders set, the tone playing dry.
      if (gen === genRef.current || !wantRef.current) ApeDsp.fxReset();
    }
  }, [fxReady, requestAudioOutput, config, sources, sourceIdx, values, pushAllParams]);

  const stop = useCallback(() => {
    genRef.current++;
    wantRef.current = false;
    paceRef.current++; // a queued paced-burst timer never writes after a stop
    noteLabSoundStopped(); // a headphone restart waiting on the route never undoes this ■
    void ApeDsp.genStop();
    ApeDsp.fxReset(); // leave NOTHING armed for the next lab
    // …including the Stereo lab's stereo spread (engine 10): it persists
    // natively, and a tool that never heard of it must get mono. Cleared
    // during the 10 ms fade — the native crossfade keeps that click-free.
    ApeDsp.genSet({ stereoSpreadRad: 0 });
    // A moved CLICK tempo goes back to the lab's own (owner 2026-11-25, click
    // tempo): the generator keeps its tempo natively, like the spread.
    if (clickHomeRef.current != null) ApeDsp.genSet({ clickBpm: clickHomeRef.current });
    setRunning(false);
    grStore.set(0);
  }, [grStore]);
  // Shake-to-mute (and the idle/background lock) silences the voices from
  // outside this screen; without this the transport would keep saying it is
  // playing. See useStopWhenSilenced.
  useStopWhenSilenced(running, stop);

  useStopOnClose(stop); // on CLOSE, not blur - keeps playing under other screens (owner 2026-09-29, useStopOnBlur.ts)
  useEffect(() => {
    if (!running) return;
    const id = setInterval(noteAudioActivity, ACTIVITY_MS);
    return () => clearInterval(id);
  }, [running]);

  // THE PACED BURST (FxSourceSpec.paceMs). ▶ or the source pick has just
  // started one burst: switch it off once played, then re-arm one burst every
  // period. `paceRef` is bumped synchronously by every stop and source pick,
  // so a timer already queued never writes over a newer source or a stop.
  const paceRef = useRef(0);
  /** When the paced burst sounds, for the drawing (fxAnim: the burst travels
   *  through in time with it). */
  const [paceAnchor, setPaceAnchor] = useState<ClickAnchor | undefined>(undefined);
  const paceMs = sources[sourceIdx]?.paceMs;
  const paceMode = sources[sourceIdx]?.gen.mode;
  const paceOnMs = sources[sourceIdx]?.paceOnMs ?? PACE_OFF_MS;
  const paceEnv = sources[sourceIdx]?.paceEnv;
  const paceDry = sources[sourceIdx]?.paceDry;
  useEffect(() => {
    if (!running || !paceMs || paceMode == null) return;
    const token = ++paceRef.current;
    // ONE CLOCK (owner 2026-12-05: "slowly the sound and the display shift sync"): the drawing runs from this
    // anchor, and every note is now timed from it too (t0 + k × paceMs). A repeating timer fired a little late
    // each time and the lateness added up; scheduled from the anchor, a late note never makes the next one late.
    const t0 = performance.now();
    setPaceAnchor(anchorAtStart(paceMs, t0));
    let off: ReturnType<typeof setTimeout> | undefined;
    // The note's level writes (paceEnv), all timed from the note's start: by
    // the next note every one has fired, so the list is simply replaced.
    let shape: ReturnType<typeof setTimeout>[] = [];
    const shapeNote = () => {
      for (const t of shape) clearTimeout(t);
      shape = (paceEnv?.steps ?? []).map(([atMs, db]) =>
        setTimeout(() => {
          if (paceRef.current === token) ApeDsp.genSet({ levelDb: GEN_LEVEL_DB + db });
        }, atMs),
      );
    };
    const silenceSoon = () => {
      if (off) clearTimeout(off);
      off = setTimeout(() => {
        if (paceRef.current === token) ApeDsp.genSet({ mode: GEN_MODES.off });
      }, paceOnMs);
    };
    const sound = () => {
      ApeDsp.genSet(paceEnv ? { mode: paceMode, levelDb: GEN_LEVEL_DB + paceEnv.startDb } : { mode: paceMode });
      shapeNote();
      silenceSoon();
    };
    // DRY, THEN THROUGH THE EFFECT (paceDry): the same note again at
    // `againAtMs`, at the student's own setting.
    let again: ReturnType<typeof setTimeout> | undefined;
    const soundAgain = (cycleAt: number) => {
      if (!paceDry) return;
      again = setTimeout(() => {
        if (paceRef.current !== token) return;
        dryOff(config.fxId, paceDry, latestRef.current.values);
        dryRef.current = false;
        sound();
      }, Math.max(0, cycleAt + paceDry.againAtMs - performance.now()));
    };
    // ▶ or the source pick has just started the first note at its start level
    // (the source's own gen.levelDb), dry if paceDry: shape it from here.
    shapeNote();
    silenceSoon();
    soundAgain(t0);
    let k = 0;
    let id: ReturnType<typeof setTimeout> | undefined;
    const nextCycle = () => {
      k += 1;
      const at = t0 + k * paceMs;
      id = setTimeout(() => {
        if (paceRef.current !== token) return;
        if (paceDry) {
          dryOn(config.fxId, paceDry);
          dryRef.current = true;
        }
        sound();
        soundAgain(at);
        nextCycle();
      }, Math.max(0, at - performance.now()));
    };
    nextCycle();
    return () => {
      paceRef.current++;
      if (id) clearTimeout(id);
      if (off) clearTimeout(off);
      if (again) clearTimeout(again);
      // A dry note cut short gives the effect back the student's setting.
      if (paceDry && dryRef.current) {
        dryRef.current = false;
        dryOff(config.fxId, paceDry, latestRef.current.values);
      }
      for (const t of shape) clearTimeout(t);
      // The generator keeps its level natively: a note stopped mid-fade must
      // not leave the next source (or the next lab) quiet.
      if (paceEnv) ApeDsp.genSet({ levelDb: GEN_LEVEL_DB });
    };
  }, [running, paceMs, paceMode, paceOnMs, paceEnv, paceDry, config.fxId]);

  // Live GR polling — the REAL measured gain reduction (honest bezel cell).
  useEffect(() => {
    if (!running || !config.pollGr) return;
    const id = setInterval(() => {
      const g = ApeDsp.fxGrStatus();
      // The store skips a move the meter and the
      // 0.1 dB readout cannot show (perf hunt 2026-10-03).
      if (g) {
        const v = g[config.pollGr!];
        grStore.set(v);
      }
    }, GR_POLL_MS);
    return () => clearInterval(id);
  }, [running, config.pollGr, grStore]);

  // Param change: update state; push live when sounding.
  const setParam = (paramId: number, v: number) => {
    setValues((prev) => {
      const next = { ...prev, [paramId]: v };
      // During a DRY note (paceDry) the setting waits for the second note.
      const heldDry = dryRef.current && !!sources[sourceIdx]?.paceDry?.set.some((d) => d.paramId === paramId);
      if (running && !heldDry) {
        ApeDsp.fxSet(config.fxId, paramId, v);
        noteAudioActivity();
      }
      return next;
    });
  };
  const pickSource = (i: number) => {
    // Re-tapping the chosen source changes nothing, so nothing is sent: a
    // write with a mode re-arms the generator (Generator.hpp setMode) and
    // would restart the click off the drawn beat (third pass, item 3).
    if (i === sourceIdx) return;
    paceRef.current++; // a queued paced-burst timer never writes over the new source
    setSourceIdx(i);
    if (running) {
      // The new source's first note is DRY if it has paceDry; leaving such a source gives the setting back.
      const was = sources[sourceIdx].paceDry;
      const dry = sources[i].paceDry;
      if (dry) {
        dryOn(config.fxId, dry);
        dryRef.current = true;
      } else if (was && dryRef.current) {
        dryOff(config.fxId, was, values);
        dryRef.current = false;
      }
      ApeDsp.genSet(genParamsFor(sources[i]));
      noteAudioActivity();
      // The new mode restarts the click after the 10 ms dip: anchor it there.
      if (clickPresetOf(presetSources[i]) != null) {
        setClickAnchor(anchorAtStart(clickPeriodMs(sources[i].gen.clickBpm), performance.now(), GEN_RETRIGGER_DIP_MS));
      }
    }
  };
  /** The selected CLICK's tempo (owner 2026-11-25, click tempo, D85). Live while
   *  sounding through the same genSet path as every source write — only the
   *  tempo changes, so the click keeps running (no restart). Sound off or
   *  stopped, only the state moves, and the drawing follows it. */
  const setClickTempo = (bpm: number) => {
    const preset = clickPresetOf(presetSources[sourceIdx]);
    if (preset == null) return;
    const b = clampClickBpm(bpm, clickTempoRange(preset, config.clickTempoMax?.bpm));
    // The tempo last WRITTEN (a drag sends many writes per render).
    const was = writtenTempoRef.current[sourceIdx] ?? clampClickBpm(sources[sourceIdx].gen.clickBpm);
    if (b === was) return;
    writtenTempoRef.current[sourceIdx] = b;
    setClickTempoState((prev) => (prev[sourceIdx] === b ? prev : { ...prev, [sourceIdx]: b }));
    // Set now, not on the next render, so a stop in the same frame still
    // gives the generator back the lab's own tempo (checker nit, item 5).
    clickHomeRef.current = b !== preset ? preset : null;
    // The anchor moves AT the write, from the time of the genSet below (third
    // pass, item 2: an effect-time rebase was up to a period off the sound).
    const writeMs = performance.now();
    setClickAnchor((a) => anchorAfterTempoWrite(a, clickPeriodMs(b), writeMs));
    if (running) {
      ApeDsp.genSet({ clickBpm: b });
      noteAudioActivity();
    }
  };

  // ── RACK declaration (regenerated per render — the dock is React state) ───
  const paramById = (id: number) => config.params.find((p) => p.paramId === id)!;
  /** A param's compact current value (fader format or shortened chip label). */
  const compactValue = (p: FxParamSpec) =>
    p.fader ? (p.fader.formatShort ?? p.fader.format)(values[p.paramId]) : shortChoice(choiceLabel(p, values[p.paramId]));

  /** The designed GR on a steady source (grModel), or undefined. */
  const grModelDb = config.pollGr ? config.grModel?.(values, sources[sourceIdx]) : undefined;
  /** What ignoredBy says about this param right now: a plain string = the
   *  settings IGNORE it; `{ why, value }` = it works but cannot be SEEN in this
   *  state (GATE-02, owner 2026-11-15: "build waves 1 thru 3", D62). */
  const ignoredInfo = (paramId: number): { why: string; value?: string } | undefined => {
    const r = config.ignoredBy?.(paramId, values, { source: sources[sourceIdx], soundOff });
    return r == null ? undefined : typeof r === 'string' ? { why: r } : r;
  };
  /** Why the current settings ignore this param, or undefined (bezel "—", grayed tray section). */
  const ignored = (paramId: number) => {
    const i = ignoredInfo(paramId);
    return i && !i.value ? i.why : undefined;
  };
  /** A param that works but shows nothing in this state: its key reads `value`
   *  (rack `lockedValue`, "not yet") and a tap prints the true reason; its
   *  bezel cell keeps the setting. */
  const quiet = (paramId: number) => {
    const i = ignoredInfo(paramId);
    return i?.value ? (i as { why: string; value: string }) : undefined;
  };
  const bezel: BezelItem[] = [
    ...config.bezel.map((b) => {
      const p = paramById(b.paramId);
      return ignored(b.paramId)
        ? { k: b.k, kNarrow: b.kNarrow, v: '—', tint: IGNORED_TINT, helpKey: p.lessonKey, caption: b.caption }
        : { k: b.k, kNarrow: b.kNarrow, v: compactValue(p), helpKey: p.lessonKey, caption: b.caption };
    }),
    // LIVE measured GR (dynamics labs) — fxGrStatus, never simulated.
    ...(config.pollGr
      ? // "— dB" whenever nothing is measured; the well says why (no audio
        // engine in this build, or nothing playing) — "NO ENG" was jargon.
        [
          {
            k: 'GR',
            // Stopped, the compressor shows its MODEL too, the same number as
            // the GR meter beside the display (owner 2026-12-03).
            v: running ? grStore.live.get() : config.pollGr === 'comp' && grModelDb != null ? `${grModelDb.toFixed(1)} dB` : '— dB',
            ...(!running && config.pollGr === 'comp' && grModelDb != null ? { sub: 'MODEL' } : {}),
            // Playing, the cell reads the GR store itself (BezelReadouts).
            ...(running ? { live: grStore.live } : {}),
            // The Gate the same way (2026-12-04): stopped, the display's own GR PEAK, marked MODEL.
            ...(!running && config.pollGr === 'gate' && grModelDb != null ? { v: `${grModelDb.toFixed(1)} dB`, sub: 'MODEL' } : {}),
            // …and the Limiter (2026-12-04).
            ...(!running && config.pollGr === 'limiter' && grModelDb != null ? { v: `${grModelDb.toFixed(1)} dB`, sub: 'MODEL' } : {}),
            helpKey: 'gain_reduction',
            // First visit: what the code means (phase 2, S3 bezel captions).
            caption: 'turned down',
            // Sound off: the designed GR on a steady tone, marked MODEL.
            ...(grModelDb != null ? { silent: { v: `${grModelDb.toFixed(1)} dB`, sub: 'MODEL' } } : {}),
          },
        ]
      : []),
  ];

  const emittedGroups = new Set<string>();
  const dockParams: DockParam[] = [];
  for (const p of config.params) {
    const g = (config.dockGroups ?? []).find((x) => x.paramIds.includes(p.paramId));
    if (g) {
      // The group key sits where its FIRST member sat (authored order holds).
      if (emittedGroups.has(g.id)) continue;
      emittedGroups.add(g.id);
      dockParams.push({
        kind: 'group',
        id: g.id,
        anchor: walkName(g.id),
        label: g.label,
        valueLabel: g.valueLabel(values),
        helpKey: g.lessonKey,
        render: () => (
          <View style={{ gap: 10 }}>
            {g.paramIds.map((pid) => {
              const gp = paramById(pid);
              // A member the settings ignore (ignoredBy) is grayed with its
              // reason in the hint's place (owner 2026-11-15: "build waves 1
              // thru 3", D62 SH-64, as the Equalizer's dock keys do). Its
              // chips still answer a tap, so the value is ready when it counts.
              const why = ignored(pid);
              return (
                <WalkAnchor key={pid} id={`chip:${fxWalkName(gp)}`} style={{ gap: 8 }}>
                  <Text style={styles.sectionHead}>
                    {gp.label}
                    {why ? <Text style={styles.sectionHint}> · {why}</Text> : gp.hint ? <Text style={styles.sectionHint}> · {gp.hint}</Text> : null}
                  </Text>
                  <View style={[styles.chipRow, why ? styles.chipRowIgnored : null]}>
                    {gp.choices.map((c) => (
                      <LabChip
                        key={c.label}
                        label={c.label}
                        selected={values[pid] === c.value}
                        onPress={() => setParam(pid, c.value)}
                        onLongPress={() => openLesson(gp.lessonKey)}
                      />
                    ))}
                  </View>
                </WalkAnchor>
              );
            })}
          </View>
        ),
      });
    } else if (p.fader) {
      const s = p.fader;
      dockParams.push({
        kind: 'fader',
        id: String(p.paramId),
        anchor: fxWalkName(p),
        label: p.short ?? p.label,
        value: faderPos(s, values[p.paramId]),
        onChange: (pos) => setParam(p.paramId, faderVal(s, pos)),
        // The readout AT a lane position (laneStep.ts): an honest format lets
        // − / + step to the next value the readout shows, rather than a fixed
        // 5 % jump that skips a walkthrough's ±4 % target (wave 1 Chorus, 2026-11-30).
        format: (pos) => s.format(faderVal(s, pos)),
        formatShort: s.formatShort ? (pos) => s.formatShort!(faderVal(s, pos)) : undefined,
        home: s.home != null ? faderPos(s, s.home) : undefined,
        steps: s.steps,
        helpKey: p.lessonKey,
        locked: ignored(p.paramId) ?? quiet(p.paramId)?.why,
        lockedValue: quiet(p.paramId)?.value,
      });
    } else {
      dockParams.push({
        kind: 'options',
        id: String(p.paramId),
        anchor: fxWalkName(p),
        label: p.short ?? p.label,
        locked: ignored(p.paramId) ?? quiet(p.paramId)?.why,
        lockedValue: quiet(p.paramId)?.value,
        valueLabel: shortChoice(choiceLabel(p, values[p.paramId])),
        options: p.choices.map((c) => ({
          id: String(c.value),
          label: c.label,
          blurb: c.blurb,
          onLongPress: () => openLesson(p.lessonKey),
        })),
        selectedId: String(values[p.paramId]),
        onSelect: (id) => setParam(p.paramId, Number(id)),
        sticky: true, // A/B teaching values while the glass + audio react
        helpKey: p.lessonKey,
      });
    }
  }
  // SOURCE goes FIRST, far left (owner 2026-12-30: "You always start with your sound source"): unshift, not push.
  // The lane still opens on the lab's own main fader (initialParam). Swapping the signal while listening IS a lesson.
  // A CLICK's blurb ends with how to set its tempo, this lab's range, that the
  // picture keeps step, and (Gate) why the range stops early.
  const sourceOptions = sources.map((s, i) => {
    const preset = clickPresetOf(presetSources[i]);
    return {
      id: String(i),
      label: s.label,
      blurb:
        preset == null
          ? s.blurb
          : `${s.blurb ? `${s.blurb} ` : ''}${clickTempoBlurb(clickTempoRange(preset, config.clickTempoMax?.bpm), config.clickTempoMax?.why)}`,
      onLongPress: () => openSourceHelp(s.gen, s.walkKey),
    };
  });
  const clickPreset = clickPresetOf(presetSources[sourceIdx]);
  if (clickPreset != null) {
    // A CLICK is selected: the SAME key is the house chooser-fader (owner
    // 2026-11-25, click tempo, D85: "Add a way to change BPM in the lab screens
    // that show the waveform going by"). A tap opens the same sticky source
    // tray; picking CLICK hands the lane to the click's TEMPO at once (owner
    // 2026-11-28: autoBind + bindOnPick; closing with ✕ still binds it too).
    // − / + = 1 BPM (steps), hold = the lab's
    // lowest or highest tempo, double-tap = the lab's own tempo (home). The key
    // reads "CLICK 45", as its chip does (L-C, 2026-12-23); the lane and the
    // screen reader say "CLICK TEMPO 45 BPM".
    const range = clickTempoRange(clickPreset, config.clickTempoMax?.bpm);
    const bpm = clampClickBpm(sources[sourceIdx].gen.clickBpm, range);
    dockParams.unshift({
      kind: 'fader',
      id: 'src',
      label: 'SOURCE',
      value: clickTempoPos(bpm, range),
      onChange: (pos) => setClickTempo(clickTempoFromPos(pos, range)),
      format: (pos) => clickTempoReadout(clickTempoFromPos(pos, range)),
      formatShort: (pos) => clickTempoShort(clickTempoFromPos(pos, range)),
      home: clickTempoPos(clickPreset, range),
      steps: clickTempoSteps(range),
      helpKey: 'src',
      // Owner 2026-11-28 ("switch the fader to TEMPO when CLICK is picked"):
      // from another source the fader APPEARS (autoBind); re-picking CLICK
      // binds it too (bindOnPick). The tray stays open for A/B as before.
      autoBind: true,
      chooser: {
        title: 'SOURCE',
        options: sourceOptions,
        selectedId: String(sourceIdx),
        onSelect: (id) => pickSource(Number(id)),
        sticky: true,
        bindOnPick: true,
      },
    });
  } else {
    dockParams.unshift({
      kind: 'options',
      id: 'src',
      label: 'SOURCE',
      valueLabel: sources[sourceIdx].short ?? sources[sourceIdx].label,
      options: sourceOptions,
      selectedId: String(sourceIdx),
      onSelect: (id) => pickSource(Number(id)),
      sticky: true,
      helpKey: 'src',
    });
  }

  const faderParam = config.params.find((p) => p.fader);
  const AnimHero = animOnStage ? fxAnim!.FxAnimHero : null;
  const sourceCaption = config.exploreCaptionBySource?.[sources[sourceIdx]?.label] ?? config.exploreCaption;
  const captionExtra = config.captionExtra?.(values, sources[sourceIdx]);
  /** What a tempo-naming caption needs: the live source and the live CLICK tempo. */
  const captionCtx = { source: sources[sourceIdx], clickBpm: labClickBpm };

  // ── GUIDED WALKTHROUGH (owner plan 2026-11-29; wave 0 = Delay only) ──────
  // The values the walk's done rules read, in REAL units (ms, 0–1, Hz), by
  // the controls' walk names (fxWalkName), plus ▶ and the source; the setters
  // "Show me" moves them with (H10) — the lab's own setParam / pickSource. ▶
  // has no setter: the student plays it themselves.
  const walkDef = fxWalkFor(config.labId);
  // `tempo`: the lab's CLICK tempo (a NOTICE that says "each echo lands on the
  // next click" needs it at the lab's own; walkthrough/requires.ts).
  const walkRaw: Record<string, number | string | boolean> = { playing: running, source: sources[sourceIdx].walkKey ?? sourceKeyForGen(sources[sourceIdx].gen), tempo: labClickBpm ?? 0 };
  for (const p of config.params) walkRaw[fxWalkName(p)] = values[p.paramId];
  // G3 (Gate builder 2026-11-30): the sound switch, and which keys are LOCKED
  // right now (the dock's `locked`, the same test as below), so a card or a
  // requirement can say "while ▶ plays…" / "turn sound on" truthfully.
  walkRaw.soundOff = soundOff;
  // `srcHz` (Distortion builder 2026-11-30): the source's generator frequency,
  // 0 when it has none (noise, click), so a step can tell SINE 220 Hz from
  // SINE 5 kHz — `source` reads 'sine' for both.
  walkRaw.srcHz = sources[sourceIdx].gen.frequency ?? 0;
  // `monoSource` (Stereo builder 2026-11-30): PINK NOISE · MONO and PINK NOISE ·
  // STEREO both read `source: 'pink'`; this tells them apart.
  walkRaw.monoSource = sources[sourceIdx].monoCompare === true;
  for (const p of config.params) walkRaw[`locked:${fxWalkName(p)}`] = !!(ignored(p.paramId) ?? quiet(p.paramId)?.why);
  const walkState = useWalkState(walkRaw);
  const setParamRef = useRef(setParam);
  setParamRef.current = setParam;
  const pickSourceRef = useRef(pickSource);
  pickSourceRef.current = pickSource;
  const sourceIdxRef = useRef(sourceIdx);
  sourceIdxRef.current = sourceIdx;
  const walkSetters = useMemo<WalkSetters>(() => {
    const out: Record<string, WalkSetters[string]> = {};
    for (const p of config.params) {
      out[fxWalkName(p)] = { set: (v) => typeof v === 'number' && setParamRef.current(p.paramId, v), slider: !!p.fader, ...(p.fader ? { pos: (v: number) => faderPos(p.fader!, v) } : null) };
    }
    // Show me matches the SAME key the walk state reads (`walkRaw.source`
    // above): a SOUND EVENT is a sine-mode generator carrying walkKey 'burst',
    // so matching on the generator alone never found 'burst' and found the
    // SOUND EVENT for 'sine' (pass 1b audit, 2026-12-09).
    const walkKeyOf = (s: (typeof sources)[number]) => s.walkKey ?? sourceKeyForGen(s.gen);
    out.source = {
      set: (v) => {
        const i = sources.findIndex((s) => walkKeyOf(s) === v);
        if (i >= 0) pickSourceRef.current(i);
      },
    };
    // Show me picks the MONO or STEREO version of the same kind of source.
    out.monoSource = {
      set: (v) => {
        if (typeof v !== 'boolean') return;
        const kind = sourceKeyForGen(sources[sourceIdxRef.current]?.gen ?? sources[0].gen);
        const hit = (s: (typeof sources)[number]) => (s.monoCompare === true) === v;
        let i = sources.findIndex((s) => hit(s) && sourceKeyForGen(s.gen) === kind);
        if (i < 0) i = sources.findIndex(hit);
        if (i >= 0) pickSourceRef.current(i);
      },
    };
    // Show me picks the source whose frequency matches (the same kind as the
    // current source first: SINE 220 Hz → SINE 5 kHz, not a 5 kHz burst).
    out.srcHz = {
      set: (v) => {
        if (typeof v !== 'number') return;
        const kind = sourceKeyForGen(sources[sourceIdxRef.current]?.gen ?? sources[0].gen);
        const hit = (s: (typeof sources)[number]) => (s.gen.frequency ?? 0) === v;
        let i = sources.findIndex((s) => hit(s) && sourceKeyForGen(s.gen) === kind);
        if (i < 0) i = sources.findIndex(hit);
        if (i >= 0) pickSourceRef.current(i);
      },
    };
    return out;
  }, [config.params, sources]);
  const walkBlocked = useMemo(
    () =>
      fxReady
        ? undefined
        : {
            playing:
              Platform.OS === 'web'
                ? 'On the web the effect audio can’t play, so ▶ is grayed here. The display still moves.'
                : 'The effect audio can’t play on this device, so ▶ is grayed here. The display still moves.',
          },
    [fxReady],
  );
  const walk: WalkBinding | undefined = walkDef ? { walk: walkDef, state: walkState, setters: walkSetters, blocked: walkBlocked } : undefined;

  return (
    <LabShell
      labId={config.labId}
      title={config.title}
      subtitle={config.subtitle}
      intro={config.intro}
      exploreCaption={captionExtra ? `${sourceCaption} ${captionExtra}` : sourceCaption}
      guide={config.guide}
      accuracy={config.accuracy ?? true}
      walk={walk}
      // The what's-left screen under the CHECK (every lab ends on one; D41):
      // Stereo Imaging for now; the other effect labs are a separate change.
      // FINISH · SEE WHAT'S LEFT after the check, in EVERY effect lab (phase 2,
      // S2's FINISH API; quick win 4): onOpen stops the effect's sound when
      // the end layer opens. Stereo keeps its own end guide.
      checkEnd={
        <LabCheckEnd
          labId={config.labId}
          labTitle={labTitleWords(config.title)}
          onOpen={stop}
          endGuide={config.labId === 'stereo' ? STEREO_END_GUIDE : undefined}
        />
      }
      headerAction={
        <HeaderPlayButton
          playing={running}
          disabled={!fxReady}
          onPress={() => (running ? stop() : void start())}
          label={running ? 'Stop the effect audio' : 'Play the source through the effect'}
        />
      }
      rack={{
        initialParam: faderParam ? String(faderParam.paramId) : '',
        onHelp: openHelp,
        stage: {
          // The animated flow is compact (118dp); the static heroes want the
          // taller glass. Sized once at mount — skiaAvailable is static.
          // EQ's flow carries the LABELED curve strip (owner 2026-12-01), so it
          // takes the M glass.
          // Compression's display is taller on the M glass (owner 2026-12-03:
          // "Yes, taller display"); a short phone still gets S from the rack.
          size: animOnStage && config.labId !== 'eq' && config.pollGr !== 'comp' ? 'S' : 'M',
          // The Gate's display is the compressor's layout, so it asks for the same glass (2026-12-04).
          ...(config.pollGr === 'gate' ? { size: 'M' as const } : {}),
          // …and so does the Limiter's (2026-12-04).
          ...(config.pollGr === 'limiter' ? { size: 'M' as const } : {}),
          // …and the Chorus's: the scope, and under it the COPY DELAY graph (2026-12-04).
          ...(config.labId === 'chorus' ? { size: 'M' as const } : {}),
          // …and the Flanger's: the two frequency graphs, and under them the COPY DELAY graph (2026-12-04).
          ...(config.labId === 'flanger' ? { size: 'M' as const } : {}),
          // …and the Phaser's: the two frequency graphs, and under them the SWEEP graph (2026-12-04).
          ...(config.labId === 'phaser' ? { size: 'M' as const } : {}),
          // …and the Distortion's: the wave, and under it the FREQUENCY GRAPH (2026-12-04).
          ...(config.labId === 'distortion' ? { size: 'M' as const } : {}),
          ...(config.labId === 'reverb' ? { size: 'M' as const } : {}),
          // …and the Phase lab's: the L and R waves, and under them the frequency graph of the mono sum (2026-12-05).
          ...(config.labId === 'phase' ? { size: 'M' as const } : {}),
          // …and the Stereo lab's: the L and R waves, and under them the frequency graph of the SIDE (2026-12-05).
          ...(config.labId === 'stereo' ? { size: 'M' as const } : {}),
          // Honesty badge verbatim (§1.7). The strip may ellipsize the long
          // animated-model badge — its full text prints in the well below.
          badge: animOnStage ? ANIM_BADGE : heroBadgeText,
          // The plain sentence wins over the all-caps badge (S3 phase 3).
          modelNote: config.modelNote,
          onGuide: () => openLesson('display'),
          bezel,
          soundOffLine: config.soundOffLine,
          // FULL SCREEN (owner 2026-09-30, D35): the rack's button + viewer,
          // with the dock docked, the bezel (incl. the live GR cell) across
          // the top and the tray rising above. FxStage draws the same picture
          // in both places and scales every pixel; the static-hero path
          // declines the key (its SVG text cannot grow).
          fullScreen: true,
          render: (w, h) => (
            <FxStage
              w={w}
              h={h}
              shape={glassShape}
              onShape={setGlassShape}
              onToggle={fxReady ? () => (running ? stop() : void start()) : undefined}
              running={running}
              pollGr={config.pollGr}
              grStore={grStore}
              grModel={config.pollGr === 'comp' || config.pollGr === 'gate' || config.pollGr === 'limiter' ? grModelDb : undefined}
              grLive={grLive}
              anim={AnimHero ? <AnimHero model={config.anim!(values, sources[sourceIdx])} active={focused} clickAnchor={paceMs ? (running ? paceAnchor : undefined) : labClickIdx >= 0 ? clickAnchor : undefined} grLive={grLive} /> : null}
              staticHero={AnimHero ? null : config.Hero(values, sources[sourceIdx])}
            />
          ),
        },
        params: dockParams,
      }}
    >
      {!engineReady ? <EngineGate state={gate} /> : null}

      {/* GAIN REDUCTION — the dynamics labs' iconic meter (owner gear design
          pass 2026-09-11). The compressor, gate and limiter already MEASURED
          their gain reduction through fxGrStatus and then reported it as a
          single text cell on the bezel: the one number a dynamics processor
          exists to show, rendered as a word. Every hardware compressor ever
          built puts a needle or an LED ladder on it, because the SHAPE of the
          reduction over time — how fast it grabs, how it lets go — is the
          lesson, and a number that changes ten times a second cannot teach it.

          ⚠️ HONESTY: this is the SAME measured value the bezel already showed
          (ApeDsp.fxGrStatus), not an estimate derived from the settings, and
          it is fed 0 when the audio is not running rather than freezing at its
          last reading — a lit meter over silence would be a fake meter. The
          bezel cell stays: the meter shows the movement, the cell stays the
          precise readout, and the well below states which it is. */}
      {config.pollGr ? (
        <View style={{ gap: 6 }}>
          <Text style={styles.sectionHead}>
            {config.pollGr === 'gate' ? 'GATE ATTENUATION' : 'GAIN REDUCTION'}
          </Text>
          {/* ONE GR TRUTH (lab fix round 2026-11-14, report §7: "GR PEAK 5.5
              dB" / "GR — dB" / "0.0 dB" on one screen). The meter is drawn
              only while it measures something: stopped, it printed "0.0 dB"
              beside the bezel's "— dB" and the drawing's GR PEAK, three
              numbers for one quantity. Stopped, a sentence says which number
              is which instead. */}
          {running ? (
            <GrMeterLive
              store={grStore}
              // The gate's range is the outlier — it closes far harder than a
              // compressor reduces, and a 24 dB scale would peg instantly.
              maxDb={config.pollGr === 'gate' ? 70 : 30}
              // The meter names the PROCESSOR, not the quantity — the section
              // header above already says what is being measured, and printing
              // "GAIN REDUCTION" twice in two lines was the first draft's flaw.
              // It also matches the Signal Chain lab, where three of these sit
              // side by side and the name is the only thing telling them apart.
              label={config.pollGr === 'gate' ? 'GATE' : config.pollGr === 'limiter' ? 'LIMITER' : 'COMPRESSOR'}
            />
          ) : null}
          <Text style={styles.caption}>{grMeterCaption(running, fxReady, config.pollGr, soundOff, grModelDb != null)}</Text>
        </View>
      ) : null}

      {/* DESIGNED RESPONSE — the static analytic hero ALWAYS renders (§1.7:
          it is the response-curve source of truth). With Skia the animated
          model holds the stage and the curve reads here; pre-Skia clients
          already have it pinned above, so only the caption repeats. */}
      {animOnStage ? (
        <WalkAnchor id="well:designedResponse" style={{ gap: 6 }}>
          {/* ANIM_BADGE already labels the animated stage pinned above; this
              section is the STATIC designed-response curve, so it carries only
              its own heroBadge (device pass 2026-09-14b: the animated badge was
              printing twice on every Skia FX-rack lab). */}
          <Text style={styles.sectionHead}>DESIGNED RESPONSE</Text>
          {heroBadgeText ? (
            config.curveNote ? <ModelNote text={config.curveNote} style={styles.curveNote} /> : <Text style={styles.badge}>{heroBadgeText}</Text>
          ) : null}
          {config.Hero(values, sources[sourceIdx])}
          {showCaption ? (
            <WalkAnchor id="well:responseCaption">
              <Text style={styles.caption}>{config.heroCaption!(values, captionCtx)}</Text>
            </WalkAnchor>
          ) : null}
        </WalkAnchor>
      ) : showCaption ? (
        <View style={{ gap: 6 }}>
          <Text style={styles.sectionHead}>WHAT YOU’RE SEEING</Text>
          <Text style={styles.caption}>{config.heroCaption!(values, captionCtx)}</Text>
        </View>
      ) : null}

      {/* THE AUDIO PATH — status + honest engine notes. It starts CLOSED
          (owner 2026-11-21: "Build all 40", collapsed-sections proposal), but
          a sound error, or the line saying the effect audio cannot play here,
          stays in view above it (OSC-04: an error is never folded away). */}
      {engineReady && fxReady && genError ? <Text style={styles.error}>{genError}</Text> : null}
      {engineReady && !fxReady ? (
        <Text style={styles.caption}>
          {Platform.OS === 'web'
            ? 'On the web, the effect audio can’t play — it plays in the phone app. The visuals and lessons above work fully.'
            : __DEV__
              ? 'Effect AUDIO needs the v6 engine build — this dev client predates the effects path. The visuals and lessons above are fully live; install the next dev build to hear it.'
              : // Plain words, no "update the app" (lab fix round 2026-11-14, pattern 10).
                'The effect audio can’t play on this device. The visuals and lessons above work fully.'}
        </Text>
      ) : null}
      {(engineReady && fxReady) || config.note ? (
        <CollapsibleSection title="THE AUDIO PATH" startOpen={false}>
          <View style={{ gap: 6 }}>
            {engineReady && fxReady ? (
              <Text style={styles.caption}>
                {`▶ (top right) plays real audio: ${sources[sourceIdx].label} → ${config.title.replace(' LAB', '').toLowerCase()} → output. ${GEN_LEVEL_DB} dBFS · uncalibrated. Change any control while it plays.`}
              </Text>
            ) : null}
            {config.note ? <Text style={styles.caption}>{config.note}</Text> : null}
          </View>
        </CollapsibleSection>
      ) : null}

      {config.checks?.length ? (
        // Each card now carries its own collapsible CHECK YOURSELF header
        // (owner 2026-08-31) — a section head above them read twice.
        <View style={{ gap: 10 }}>
          {config.checks.map((c, i) => (
            <CheckQuestion key={i} spec={monoSelected && config.monoCompareHides?.wrongHintChecks?.includes(i) ? { ...c, wrongHint: undefined } : c} />
          ))}
        </View>
      ) : null}

      <GuidedLessonSheet
        visible={help != null}
        lesson={help?.lesson ?? labLesson}
        controlKey={help?.key}
        onClose={() => setHelp(null)}
      />
    </LabShell>
  );
}

const styles = StyleSheet.create({
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chipRowIgnored: { opacity: 0.45 },
  sectionHead: { fontFamily: fonts.oswaldSemiBold, fontSize: 12.5, letterSpacing: 1.5, color: colors.amber },
  sectionHint: { fontFamily: fonts.barlowMedium, fontSize: 12.5, letterSpacing: 0, color: colors.textSecondary },
  caption: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17, color: colors.textSub },
  error: { fontFamily: fonts.barlowRegular, fontSize: 12.5, color: '#ff6b5e' },
  badge: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 1.2, color: colors.textSub },
  // The well's plain curve note sits left, like the captions around it.
  curveNote: { textAlign: 'left', paddingHorizontal: 0 },
});
