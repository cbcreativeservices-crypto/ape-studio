/**
 * SignalChainLabScreen — the Pillar B CAPSTONE (v4 MASTER §8): the full
 * processing chain as one instrument. Single labs teach each effect alone;
 * this teaches the INTERACTIONS — what each module feeds the next changes
 * what the next one does.
 *
 * RACK UNIT (APE_LAB_UX_PROPOSAL 2026-08-23, owner-approved): the CHAIN
 * DIAGRAM is the hero and PINS on the stage — Source → EQ → Comp → Gate →
 * Dist → Mod → Delay → Reverb → Stereo → Limiter → Out, drawn as nine
 * half-rack units on one patch lane (chainRack.tsx, art fix 2026-10-16: lit
 * = in the chain, dark = bypassed; the MODULES dock key toggles each LIVE),
 * the comp/gate/limiter units carrying their own GR LEDs and live GR number
 * (real fxGrStatus): toggle a module and WATCH the dynamics react at the
 * unit, nothing scrolls away. Bezel = source / chain count / scenario /
 * transport state. Dock: SCENARIO and SOURCE as sticky trays (A/B while the
 * chain re-lights), CLEAR CHAIN in the scenario tray (reset-in-container);
 * PLAY/STOP is the compact HeaderPlayButton. Teaching prose scrolls in the
 * well.
 *
 * HONESTY (§1.7): modules run their lab-default teaching parameters (each
 * module's full controls live in its own lab — stated on screen); the chain
 * order is this rack's fixed order (reordering is a future lesson; the
 * order lessons live in the ⓘ Common Mistakes). GR meters are measured.
 * Audio needs the v6 engine build — below it the diagram + lessons stay live
 * with the standard honest note.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SoundOnReminder } from '../../features/lab/SoundOnReminder';
import { ApeDsp, AUDIO_UNAVAILABLE_MESSAGE, FX, FX_PARAM, EQ_BAND_TYPES, GEN_MODES, type GenParams } from '../../../modules/ape-dsp';
import { GEN_STEREO_OFF } from './fxStereoNeutral';
import { useAudioOutputGate } from '../../features/audio/AudioOutputGate';
import { noteAudioActivity } from '../../features/audio/audioOutputStore';
import { startFenced } from '../../features/audio/startFenced';
import { noteLabSoundStopped } from '../../features/audio/labOutputOwner';
import { NeedsSoundTag } from './rack/silentPath';
import { GuidedLessonSheet, getLabLesson, SOURCE_LESSON, type LessonContent } from '../../features/lab/guidedLessons';
import { LabReviewButton } from '../../features/lab/LabReviewButton';
import { ReviewLabEnd } from './kit/ReviewLabEnd';
import { CheckQuestion, type CheckSpec } from './foundations/bits';
import { EngineGate } from '../tools/EngineGate';
import type { EngineState } from '../../features/tools/engine/useDspEngine';
import { colors, fonts } from '../../theme/tokens';
import { CollapsibleSection, LabChip, LabShell, HeaderPlayButton } from './LabShell';
import { useStopOnAudioMute } from '../../features/audio/useStopOnAudioMute';
import { useStopWhenSilenced } from '../../features/audio/useStopWhenSilenced';
import { useStopOnClose } from '../../features/audio/useStopOnBlur';
import { ChainRack, type ChainUnit } from './chainRack';
import { CHAIN_GR_ZERO, createChainGrStore } from './chainGrStore';
import { chainScreenGuide } from './chainScreenGuides';

const GEN_LEVEL_DB = -20;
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
// The readings go to a small store (chainGrStore.ts), not this screen's state:
// it drops a move the 0.1 dB display cannot show (CHAIN_GR_EPS_DB) and only the
// rack's GR LEDs and GR lines re-render per reading (2026-12-09).
const P = FX_PARAM;

/** SC-03 (owner 2026-11-15, D62): each unit's `plain` words show under it while it is dark.
 *  The chain modules in this rack's fixed order (matches fx::Id routing),
 *  drawn as half-rack units (chainRack.tsx, art fix 2026-10-16): each with
 *  its teaching default printed under it and its knobs set there (pointer
 *  0..1 on the unit's teaching range — log for time, ratio and frequency). */
const lg = (v: number, lo: number, hi: number) => Math.log(v / lo) / Math.log(hi / lo);
/** LOW CUT (owner 2026-11-22: "the gate is usually before any eq and compression. Low Cut as well (not
 *  shown currently)"; then "Low Cut now, gate at build"). A rack-only id: the engine has no separate
 *  low-cut node, so this unit IS the EQ node's last band, set to a 12 dB/octave high-pass at 80 Hz. The EQ
 *  node runs first in the engine's fixed order and its bands are filters in series (the same result in
 *  either order), so "LOW CUT, then EQ" is what the engine does. Moving GATE ahead of EQ and COMP needs
 *  the native engine and the store build: must-do E9. */
const LOW_CUT = 100;
const LOW_CUT_BAND = 5;
const LOW_CUT_HZ = 80;
const MODULES: ChainUnit[] = [
  { id: LOW_CUT, label: 'LOW CUT', plain: 'removes rumble', setting: 'below 80 Hz', knobs: [lg(LOW_CUT_HZ, 20, 500)] },
  { id: FX.eq, label: 'EQ', plain: 'tone control', setting: '+9 dB @150 Hz', knobs: [lg(150, 20, 20000), (9 + 15) / 30, lg(0.7, 0.3, 10)] },
  { id: FX.comp, label: 'COMP', plain: 'evens out level', setting: '−30 dB · 4:1', knobs: [30 / 60, lg(4, 1, 20), lg(5, 0.1, 100), lg(120, 10, 2000)], gr: 'comp', grMax: 24 },
  { id: FX.gate, label: 'GATE', plain: 'cuts quiet parts', setting: 'opens −35 dB', knobs: [45 / 80, 70 / 80, lg(100, 10, 2000)], gr: 'gate', grMax: 70 },
  { id: FX.dist, label: 'DIST', plain: 'distortion', setting: 'drive +12 dB', knobs: [12 / 40, 1] },
  { id: FX.mod, label: 'MOD', plain: 'chorus shimmer', setting: 'chorus 0.25 Hz', knobs: [lg(0.25, 0.05, 10), 0.5, 0.5] },
  { id: FX.delay, label: 'DELAY', plain: 'echo', setting: '375 ms · 40 %', knobs: [lg(375, 1, 2000), 0.4, 0.5] },
  { id: FX.reverb, label: 'REVERB', plain: 'room sound', setting: 'RT60 1.5 s', knobs: [lg(1.5, 0.1, 10), 0.5] },
  { id: FX.stereo, label: 'STEREO', plain: 'width', setting: 'width 150 %', knobs: [150 / 200] },
  { id: FX.limiter, label: 'LIMIT', plain: 'loudness ceiling', setting: 'low ceiling −25 dB', knobs: [5 / 30, lg(120, 10, 2000)], gr: 'limiter', grMax: 24 },
];

type FxOp = { fx: number; param: number; value: number };

/** Teaching-default params per module (pushed whenever a scenario arms it —
 *  each module's full controls live in its own lab).
 *
 *  ⚠️ EVERY param another lab or screen can change is written here (D41 J3,
 *  2026-11-01). Engine params PERSIST across labs (EffectChain::reset only
 *  disables nodes), so an unwritten param is whatever the last lab left: the
 *  Phase lab's DELAY R / INVERTED Ø / MONO-FOLD, the Playground's PAN, the
 *  EQ Lab's extra bands, the Flanger's FEEDBACK all leaked into FULL CHAIN.
 *  Values = each lab's initial value, which is also the engine's default.
 *  test/screenGuide_chain_20261031.test.ts §6 fails if a lab writes a param
 *  this table does not. */
const DEFAULTS: Record<number, FxOp[]> = {
  [FX.eq]: [
    { fx: FX.eq, param: P.eqBand(0, 'type'), value: EQ_BAND_TYPES.lowShelf },
    { fx: FX.eq, param: P.eqBand(0, 'freq'), value: 150 },
    { fx: FX.eq, param: P.eqBand(0, 'q'), value: 0.7 },
    { fx: FX.eq, param: P.eqBand(0, 'gain'), value: 9 },
    // Bands 1–5 off: the EQ audition modules push up to six live bands.
    { fx: FX.eq, param: P.eqBand(1, 'type'), value: EQ_BAND_TYPES.off },
    { fx: FX.eq, param: P.eqBand(2, 'type'), value: EQ_BAND_TYPES.off },
    { fx: FX.eq, param: P.eqBand(3, 'type'), value: EQ_BAND_TYPES.off },
    { fx: FX.eq, param: P.eqBand(4, 'type'), value: EQ_BAND_TYPES.off },
    { fx: FX.eq, param: P.eqBand(5, 'type'), value: EQ_BAND_TYPES.off },
  ],
  [FX.comp]: [
    { fx: FX.comp, param: P.thresholdDb, value: -30 },
    { fx: FX.comp, param: P.ratio, value: 4 },
    { fx: FX.comp, param: P.attackMs, value: 5 },
    { fx: FX.comp, param: P.releaseMs, value: 120 },
    // Engine params persist across labs (D41 J3): the Compression lab's MAKEUP +6 dB would otherwise ride into the chain and hand LIMIT 6 dB more to catch.
    { fx: FX.comp, param: P.makeupDb, value: 0 },
  ],
  [FX.gate]: [
    { fx: FX.gate, param: P.thresholdDb, value: -35 },
    { fx: FX.gate, param: P.rangeDb, value: -70 },
    { fx: FX.gate, param: P.releaseMs, value: 100 },
    // Same 1 ms attack the Gate lab writes (D41 #15): at the engine's built-in 10 ms a short click never opens a −35 dB gate, and params persist across labs.
    { fx: FX.gate, param: P.attackMs, value: 1 },
    // HOLD written too (D41 J3): unwritten, the gate kept whatever HOLD the Gate lab last set (0/100/300 ms since 2026-12-04; 0/10/100 before) and its GR peak swung 38–47 dB. 10 ms = the engine's own default (the Gate lab opened at it until 2026-12-04).
    { fx: FX.gate, param: P.holdMs, value: 10 },
  ],
  [FX.dist]: [
    { fx: FX.dist, param: P.distType, value: 1 },
    { fx: FX.dist, param: P.driveDb, value: 12 },
    { fx: FX.dist, param: P.distMix, value: 1 },
    { fx: FX.dist, param: P.oversample, value: 1 },
  ],
  [FX.mod]: [
    { fx: FX.mod, param: P.modMode, value: 0 },
    { fx: FX.mod, param: P.rateHz, value: 0.25 },
    { fx: FX.mod, param: P.depth, value: 0.5 },
    { fx: FX.mod, param: P.modMix, value: 0.5 },
    // The Flanger / Phaser labs leave FEEDBACK (up to RESONANCE) and the voice delay behind.
    { fx: FX.mod, param: P.modFeedback, value: 0 },
    { fx: FX.mod, param: P.centerMs, value: 20 },
  ],
  [FX.delay]: [
    { fx: FX.delay, param: P.timeMs, value: 375 },
    { fx: FX.delay, param: P.delayFeedback, value: 0.4 },
    { fx: FX.delay, param: P.delayMix, value: 0.5 },
    { fx: FX.delay, param: P.pingpong, value: 0 },
    { fx: FX.delay, param: P.dampHz, value: 6000 },
  ],
  [FX.reverb]: [
    { fx: FX.reverb, param: P.rt60, value: 1.5 },
    { fx: FX.reverb, param: P.reverbMix, value: 0.5 },
    { fx: FX.reverb, param: P.preDelayMs, value: 20 },
    { fx: FX.reverb, param: P.reverbDampHz, value: 5500 },
  ],
  [FX.stereo]: [
    { fx: FX.stereo, param: P.widthPct, value: 150 },
    // The Stereo + Phase labs and the Playground's PAN would otherwise ride into FULL CHAIN.
    { fx: FX.stereo, param: P.pan, value: 0 },
    { fx: FX.stereo, param: P.monoFold, value: 0 },
    { fx: FX.stereo, param: P.invertR, value: 0 },
    { fx: FX.stereo, param: P.delayRms, value: 0 },
    { fx: FX.stereo, param: P.bassMonoHz, value: 0 },
  ],
  [FX.limiter]: [
    { fx: FX.limiter, param: P.ceilingDb, value: -25 },
    { fx: FX.limiter, param: P.releaseMs, value: 120 },
  ],
};

/** LOW CUT's band on the EQ node (see LOW_CUT above). Every field is written each time, as for DEFAULTS:
 *  engine params persist across labs. */
const LOW_CUT_OPS: FxOp[] = [
  { fx: FX.eq, param: P.eqBand(LOW_CUT_BAND, 'type'), value: EQ_BAND_TYPES.highPass },
  { fx: FX.eq, param: P.eqBand(LOW_CUT_BAND, 'freq'), value: LOW_CUT_HZ },
  { fx: FX.eq, param: P.eqBand(LOW_CUT_BAND, 'q'), value: 0.707 },
  { fx: FX.eq, param: P.eqBand(LOW_CUT_BAND, 'gain'), value: 0 },
];

/** Everything the engine's EQ node needs for the two rack units it carries (EQ = the shelf on band 0,
 *  LOW CUT = the high-pass on band 5): a unit that is out has its band switched off. */
function eqNodeOps(en: Record<number, boolean>): FxOp[] {
  const shelfType = P.eqBand(0, 'type');
  const cutType = P.eqBand(LOW_CUT_BAND, 'type');
  return [
    ...DEFAULTS[FX.eq].filter((op) => op.param !== cutType).map((op) => (op.param === shelfType && !en[FX.eq] ? { ...op, value: EQ_BAND_TYPES.off } : op)),
    ...LOW_CUT_OPS.map((op) => (op.param === cutType && !en[LOW_CUT] ? { ...op, value: EQ_BAND_TYPES.off } : op)),
  ];
}
const eqNodeOn = (en: Record<number, boolean>) => !!(en[FX.eq] || en[LOW_CUT]);

/** Scenario presets — each demonstrates a signature INTERACTION.
 *  `short` = the dock-button/bezel value (~7 mono chars). */
/** `hot` = the patches the scenario is ABOUT (index i = the cable INTO
 *  MODULES[i]): lit on the rack so the interaction shows where it happens. */
const SCENARIOS: { key: string; label: string; short: string; enable: number[]; sourceIdx: number; lesson: string; hot: number[] }[] = [
  {
    key: 'bass_comp', label: 'EQ BOOST → COMP', short: 'EQ→COMP', enable: [FX.eq, FX.comp], sourceIdx: 1, hot: [2],
    lesson: 'The +9 dB low shelf feeds the compressor MORE bass. Bypass EQ, then put it back in and watch COMP’s GR rise: EQ before compression changes what the compressor reacts to. On the phone speaker most of the boosted bass is filtered out at the source, before the chain, to protect the speaker, so GR stays near 0 — use headphones with the volume turned down first, or set SOURCE to SINE 220.',
  },
  {
    key: 'delay_reverb', label: 'DELAY → REVERB', short: 'DLY→REV', enable: [FX.delay, FX.reverb], sourceIdx: 0, hot: [7],
    lesson: 'Each echo goes into the reverb, so every repeat gets its own reverb tail. With the delay after the reverb, that whole tail would repeat instead. The order is a creative choice.',
  },
  {
    key: 'gate_click', label: 'GATE THE CLICK', short: 'GATE', enable: [FX.gate], sourceIdx: 0, hot: [3],
    lesson: 'The gate opens on every click and slams shut in between. Watch its GR drop to zero on each click and come back in the silence.',
  },
  {
    // `short` keeps the button's own words (beginner audit 2026-11-14: SCENE
    // read "SQUASH" while the button said HOT INTO LIMITER).
    key: 'squash', label: 'HOT INTO LIMITER', short: 'HOT→LIMIT', enable: [FX.eq, FX.comp, FX.limiter], sourceIdx: 1, hot: [2, 9],
    lesson: 'The +9 dB boost sends a hotter signal down the chain. Watch BOTH meters, COMP and LIMIT. If LIMIT barely moves, COMP has already turned the signal down, so LIMIT has little left to do. On the phone speaker most of the boosted bass is filtered out at the source, before the chain, to protect the speaker, so both meters stay near 0 — use headphones with the volume turned down first, or set SOURCE to SINE 220.',
  },
  {
    // All TEN units (LOW CUT joined 2026-11-22) — the name says FULL and the lesson says "the whole path
    // lit"; it used to light only six (Bug+Hater night I2-02).
    key: 'full', label: 'FULL CHAIN', short: 'FULL', enable: [LOW_CUT, FX.eq, FX.comp, FX.gate, FX.dist, FX.mod, FX.delay, FX.reverb, FX.stereo, FX.limiter], sourceIdx: 0, hot: [],
    lesson: 'Every unit is switched in. Bypass modules one at a time and notice what changes in the sound and on the GR meters. That shows you how the units affect each other.',
  },
];

const SOURCES: { label: string; short: string; gen: GenParams; srcKey: string; blurb: string }[] = [
  { label: 'CLICK 90', short: 'CLICK', gen: { mode: GEN_MODES.click, clickBpm: 90 }, srcKey: 'click', blurb: 'A dry click at 90 BPM — sharp and separate, so every echo and tail the chain adds is exposed.' },
  { label: 'PINK NOISE', short: 'PINK', gen: { mode: GEN_MODES.pink }, srcKey: 'pink', blurb: 'Steady noise with every frequency in it. It is good for HEARING what EQ changes, but it hides echoes.' },
  { label: 'SINE 220', short: 'SINE', gen: { mode: GEN_MODES.sine, frequency: 220 }, srcKey: 'sine', blurb: 'One pure tone. Any new frequencies you hear were ADDED by the chain, so distortion is easy to hear.' },
];

/** Recognition checks (learning pass 2026-08-31): the lab had ZERO retrieval —
 *  completion was a self-report button. Three application questions drawn from
 *  the lab's own Common Mistakes list. NEW COPY — owner review. */
const CHAIN_CHECKS: CheckSpec[] = [
  {
    question: 'You boost the bass +9 dB BEFORE the compressor. What happens to the compressor\u2019s gain reduction?',
    options: [
      'Nothing — EQ and compression are independent',
      'It rises — the compressor now reacts to the boosted bass',
      'It falls — EQ absorbs some of the level',
    ],
    correctIdx: 1,
    why: {
      0: 'Each unit works on what the one before hands it. Run EQ BOOST → COMP and watch COMP’s GR.',
      2: 'A boost adds level, so the compressor sees MORE, not less.',
    },
    reveal:
      'The compressor reacts to whatever reaches it. Boost the bass first and it turns the level down on every bass note, so the EQ\u2019s tone change becomes a change in dynamics too. That is why order matters.',
    wrongHint: 'Run EQ BOOST \u2192 COMP and tap ▶. Then bypass EQ and watch the COMP meter.',
  },
  {
    question: 'Where does a brickwall limiter belong in the chain?',
    options: [
      'First — protect everything downstream',
      'Right after the compressor, before the effects',
      'Last — the final safety ceiling before the output',
    ],
    correctIdx: 2,
    why: {
      0: 'Anything after the limiter could push past its ceiling again.',
      1: 'The effects after it can still add level, so the ceiling would not hold.',
    },
    reveal:
      'The limiter sets the output ceiling, so every boost, echo and tail has to pass through it. Anything placed after the limiter can push the level back over that ceiling.',
    wrongHint: 'If another unit came AFTER the limiter, what could it do to the level?',
  },
  {
    question: 'DELAY \u2192 REVERB and REVERB \u2192 DELAY sound different. Why?',
    options: [
      'They don\u2019t — both add the same two effects',
      'Delay\u2192reverb blurs each echo; reverb\u2192delay repeats the tail',
      'Reverb always has to come last in any chain',
    ],
    correctIdx: 1,
    why: {
      0: 'Same two units, different order: the second one always processes what the first one hands it.',
      2: 'Order is a creative choice; there is no rule that reverb always goes last.',
    },
    reveal:
      'Each stage processes what the previous stage hands it. When echoes go INTO the reverb, every repeat gets its own tail. When reverb goes INTO the delay, the whole reverb tail repeats. Neither is wrong: the order is a creative choice.',
    wrongHint: 'Run DELAY \u2192 REVERB on the click, then imagine the delay coming second and repeating the whole reverb tail.',
  },
];

export function SignalChainLabScreen() {
  const { requestAudioOutput } = useAudioOutputGate();

  const [gate] = useState<EngineState>(() => {
    if (!ApeDsp.isAvailable()) return 'absent';
    return ApeDsp.engineVersion() >= 2 ? 'idle' : 'spike';
  });
  const engineReady = gate === 'idle';
  const fxReady = engineReady && ApeDsp.fxAvailable();

  const [sourceIdx, setSourceIdx] = useState(0);
  const [enabled, setEnabled] = useState<Record<number, boolean>>({});
  const [scenarioKey, setScenarioKey] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  // Something else can silence this lab — backgrounding, shake-to-mute, the
  // idle auto-mute. Without this the transport stayed lit over silence.
  useStopOnAudioMute(setRunning);

  const [genError, setGenError] = useState('');
  // ▶ that cannot sound (sound kept off, or no audio on this device) used to
  // do nothing visible (beginner audit 2026-11-14). It now says so on the
  // OUT readout and in a note that gives the GR numbers the meters would show.
  const [silent, setSilent] = useState<null | 'off' | 'device'>(null);
  // The live GR readings: a store, NOT state — a reading re-renders only the
  // GR LEDs and GR lines that show it, never this whole lab (2026-12-09).
  const [grStore] = useState(createChainGrStore);

  const [lessonKey, setLessonKey] = useState<string | undefined>(undefined);
  const [lessonOpen, setLessonOpen] = useState(false);
  const [lessonContent, setLessonContent] = useState<LessonContent>(() => getLabLesson('chain'));
  const openLesson = useCallback((key?: string) => {
    setLessonContent(getLabLesson('chain'));
    setLessonKey(key);
    setLessonOpen(true);
  }, []);
  const openSourceHelp = useCallback((srcKey: string) => {
    setLessonContent(SOURCE_LESSON);
    setLessonKey(srcKey);
    setLessonOpen(true);
  }, []);

  const genRef = useRef(0);
  // Double-tap ▶ (bug hunt 2026-09-30, FmLab's pattern): a superseded start
  // only stops/resets when nothing newer wants it — its fxReset otherwise
  // bypassed the chain the newer start had just pushed.
  const wantRef = useRef(false);
  const latestRef = useRef({ sourceIdx, enabled });
  latestRef.current = { sourceIdx, enabled };

  /** Push defaults + enables for the current map (targets-first per module). */
  const pushChain = useCallback((en: Record<number, boolean>) => {
    ApeDsp.fxReset();
    // The EQ node carries two rack units (LOW CUT and EQ): written once, on if either is in.
    if (eqNodeOn(en)) {
      for (const op of eqNodeOps(en)) ApeDsp.fxSet(op.fx, op.param, op.value);
      ApeDsp.fxSet(FX.eq, 0, 1);
    }
    for (const m of MODULES) {
      if (m.id === LOW_CUT || m.id === FX.eq || !en[m.id]) continue;
      for (const op of DEFAULTS[m.id] ?? []) ApeDsp.fxSet(op.fx, op.param, op.value);
      ApeDsp.fxSet(m.id, 0, 1);
    }
  }, []);

  const start = useCallback(async () => {
    if (!fxReady) {
      setSilent('device');
      return;
    }
    const gen = ++genRef.current;
    wantRef.current = true;
    const ok = await requestAudioOutput();
    if (gen !== genRef.current) return;
    if (!ok) {
      setSilent('off');
      return;
    }
    setSilent(null);
    setGenError('');
    ApeDsp.genSet(GEN_STEREO_OFF); // D41: a plain mono voice, whatever an earlier lab left (owner ruling 2026-12-02)
    ApeDsp.genSet({ levelDb: GEN_LEVEL_DB, ...SOURCES[sourceIdx].gen });
    pushChain(enabled);
    try {
      // The fence (startFenced): a mute, a stop, or a stop-all that lands
      // while the native start is in flight wins — this start never sounds on.
      const fenced = await startFenced({
        start: () => ApeDsp.genStart(),
        // A newer ▶ owns the voice and the chain; a stop meanwhile silences both.
        stop: (_s, why) => {
          if (why === 'superseded' && wantRef.current) return;
          void ApeDsp.genStop();
          ApeDsp.fxReset();
        },
        isCurrent: () => gen === genRef.current,
      });
      if (fenced.status !== 'started') return;
      // Pills/source tapped while the start was in flight skipped their live
      // push (running was still false) — send the newest chain now.
      const latest = latestRef.current;
      if (latest.sourceIdx !== sourceIdx) ApeDsp.genSet({ levelDb: GEN_LEVEL_DB, ...SOURCES[latest.sourceIdx].gen });
      if (latest.enabled !== enabled) pushChain(latest.enabled);
      setRunning(true);
      noteAudioActivity();
    } catch (e) {
      if (gen === genRef.current) setGenError(AUDIO_UNAVAILABLE_MESSAGE);
      // Only a start that still owns the chain disarms it (bug pass 3,
      // 2026-09-30): a SUPERSEDED start failing late reset the newer start's
      // chain — ■ lit, the pills lit, the tone playing dry.
      if (gen === genRef.current || !wantRef.current) ApeDsp.fxReset();
    }
  }, [fxReady, requestAudioOutput, sourceIdx, enabled, pushChain]);

  const stop = useCallback(() => {
    genRef.current++;
    wantRef.current = false;
    noteLabSoundStopped(); // a headphone restart waiting on the route never undoes this ■
    void ApeDsp.genStop();
    ApeDsp.fxReset();
    setRunning(false);
    grStore.set(CHAIN_GR_ZERO);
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
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      const g = ApeDsp.fxGrStatus();
      // To the store, never to this screen's state (2026-12-09): a reading
      // used to re-render the whole lab 20 times a second. The store drops a
      // move under 0.05 dB (perf hunt 2026-10-03) and wakes only the readouts.
      if (g) grStore.set(g);
    }, GR_POLL_MS);
    return () => clearInterval(id);
  }, [running, grStore]);

  /** Toggle one module (live when sounding). Clears the scenario tag — the
   *  chain is now the student's own. */
  const toggleModule = (id: number) => {
    setEnabled((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      if (running && (id === LOW_CUT || id === FX.eq)) {
        // LOW CUT and EQ share the engine's EQ node: rewrite its bands for the new pair, on if either is in.
        if (eqNodeOn(next)) for (const op of eqNodeOps(next)) ApeDsp.fxSet(op.fx, op.param, op.value);
        ApeDsp.fxSet(FX.eq, 0, eqNodeOn(next) ? 1 : 0);
        noteAudioActivity();
      } else if (running) {
        if (next[id]) {
          for (const op of DEFAULTS[id] ?? []) ApeDsp.fxSet(op.fx, op.param, op.value);
          ApeDsp.fxSet(id, 0, 1);
        } else {
          ApeDsp.fxSet(id, 0, 0);
        }
        noteAudioActivity();
      }
      return next;
    });
    setScenarioKey(null);
  };

  const applyScenario = (key: string) => {
    const sc = SCENARIOS.find((s) => s.key === key)!;
    const en: Record<number, boolean> = {};
    for (const id of sc.enable) en[id] = true;
    setEnabled(en);
    setScenarioKey(key);
    setSourceIdx(sc.sourceIdx);
    if (running) {
      ApeDsp.genSet({ levelDb: GEN_LEVEL_DB, ...SOURCES[sc.sourceIdx].gen });
      pushChain(en);
      noteAudioActivity();
    }
  };

  /** Empty the chain (scenario-tray ⟲ — reset-in-container). Live = go dry. */
  const clearChain = () => {
    setEnabled({});
    setScenarioKey(null);
    if (running) {
      pushChain({});
      noteAudioActivity();
    }
  };

  const scenario = scenarioKey ? SCENARIOS.find((s) => s.key === scenarioKey) : null;
  const anyOn = MODULES.some((m) => enabled[m.id]);
  const chainCount = MODULES.filter((m) => enabled[m.id]).length;
  const anyDyn = !!(enabled[FX.comp] || enabled[FX.gate] || enabled[FX.limiter]);

  return (
    <LabShell
      labId="chain"
      title="SIGNAL CHAIN BUILDER"
      subtitle="Effects interact"
      intro={getLabLesson('chain').whatItIs}
      exploreCaption="Tap modules in or out of the chain, or start from a scenario that shows how the units affect each other."
      // Screen Guide (2026-10-31): the ⓘ explains the tab on screen (EXPLORE
      // rack, LEARN reading page). A CONCEPT lab — its GR numbers are this
      // engine's own exact gain reduction on a synthetic test source, nothing
      // read from a mic or a real room — so the accuracy chip gives its spot
      // to the ⓘ (accuracy chip rule, owner 2026-10-31).
      guide={chainScreenGuide}
      accuracy={false}
      headerAction={
        <HeaderPlayButton
          playing={running}
          onPress={() => (running ? stop() : void start())}
          label={running ? 'Stop' : anyOn ? 'Play the chain' : 'Play (chain empty — dry)'}
        />
      }
      rack={{
        // No continuous params in this lab (modules run lab defaults — each
        // module's fader lives in its OWN lab), so no fader binds the lane;
        // the id is nominal and the frame hides the lane.
        initialParam: 'scenario',
        onHelp: openLesson,
        stage: {
          size: 'L', // the chain diagram IS the lab — earns the tall glass
          // Ten units are four rows of three (LOW CUT joined 2026-11-22): one more row than 'L' holds.
          phoneHeight: 310,
          // S3's plain model note (phase 3, owner decision 3), not an all-caps badge.
          modelNote: 'Each unit uses fixed teaching settings; the GR meters are measured live.',
          // Silent learner (phase 2, S3): the lab's own line, true here: every
          // step can be read with sound off, and ▶ gives the GR numbers.
          soundOffLine: 'Sound off? Every step still works: build the chain, then tap ▶ for the GR numbers each unit would show.',
          onGuide: () => openLesson('display'),
          bezel: [
            { k: 'SRC', v: SOURCES[sourceIdx].label, caption: 'sound in' },
            { k: 'CHAIN', v: `${chainCount}/${MODULES.length}`, helpKey: 'module_toggle', caption: 'units in' },
            { k: 'SCENE', v: scenario?.short ?? (anyOn ? 'CUSTOM' : '—'), flex: 1.4, helpKey: 'chain_order', caption: 'scenario' },
            { k: 'OUT', v: running ? 'LIVE' : silent ? 'SILENT' : 'IDLE', tint: !running && silent ? '#ff8a7e' : undefined, helpKey: 'gain_staging', caption: 'playing?' },
          ],
          render: (w, h) => (
            <View style={[styles.stageInner, { height: h }]}>
              {/* THE CHAIN — the hero: the nine units drawn as outboard on one
                  patch lane, the dynamics units' GR LEDs and numbers MEASURED
                  live (chainRack.tsx). No button is DRAWN on it (owner rule
                  2026-10-10), but a tap on a unit switches it in or out
                  (owner 2026-11-22: the page says "Tap modules in or out of
                  the chain" and it did nothing; "Make the rack tappable").
                  The MODULES dock key does the same; a long-press opens the
                  lesson. */}
              <Text style={styles.stageHead}>
                {chainCount === 0
                  ? 'THE CHAIN — ALL BYPASSED: THE SIGNAL PASSES DRY · TAP A UNIT'
                  : 'THE CHAIN — THIS RACK’S FIXED ORDER · TAP A UNIT IN OR OUT'}
              </Text>
              <Pressable onLongPress={() => openLesson(anyDyn ? 'gain_reduction' : 'module_toggle')} delayLongPress={350} accessible={false}>
                <ChainRack
                  w={w - 20}
                  h={h - 20 - 20 - 18}
                  units={MODULES}
                  enabled={enabled}
                  live={running}
                  grStore={grStore}
                  hotPatches={scenario?.hot ?? []}
                  onToggle={toggleModule}
                  onLongPressUnit={() => openLesson('module_toggle')}
                />
              </Pressable>
              {/* R3-SC-01 (owner 2026-10-21): the engine is stereo and outboard
                  is patched at the rear; the one drawn lane stands for both. */}
              <Text style={styles.stageNote}>ONE LANE = THE STEREO PAIR · PATCHED AT THE REAR</Text>
            </View>
          ),
        },
        params: [
          {
            kind: 'options',
            id: 'source',
            label: 'SOURCE',
            valueLabel: SOURCES[sourceIdx].short,
            options: SOURCES.map((s) => ({
              id: s.srcKey,
              label: s.label,
              blurb: s.blurb,
              // Source long-presses keep their OWN lesson book (SOURCE_LESSON).
              onLongPress: () => openSourceHelp(s.srcKey),
            })),
            selectedId: SOURCES[sourceIdx].srcKey,
            onSelect: (id) => {
              const i = SOURCES.findIndex((s) => s.srcKey === id);
              if (i < 0) return;
              setSourceIdx(i);
              if (running) {
                ApeDsp.genSet({ levelDb: GEN_LEVEL_DB, ...SOURCES[i].gen });
                noteAudioActivity();
              }
            },
            sticky: true, // hear the SAME chain on click vs noise vs sine
          },
          {
            // Toggle each module live — was a tap on the module pills drawn on
            // the display (owner rule 2026-10-10: controls live in the dock).
            kind: 'group',
            id: 'modules',
            label: 'MODULES',
            valueLabel: `${chainCount}/${MODULES.length}`,
            valueA11y: `${chainCount} of ${MODULES.length} units in the chain`,
            helpKey: 'module_toggle',
            render: () => (
              <View style={{ gap: 10 }}>
                <Text style={styles.stageHead}>MODULES — TAP TO PUT IN / BYPASS (LIVE)</Text>
                <View style={styles.chainWrap}>
                  {MODULES.map((m) => (
                    <LabChip key={m.id} label={m.label} selected={!!enabled[m.id]} onPress={() => toggleModule(m.id)} onLongPress={() => openLesson('module_toggle')} />
                  ))}
                </View>
              </View>
            ),
          },
          {
            kind: 'options',
            id: 'scenario',
            label: 'SCENARIO',
            valueLabel: scenario?.short ?? (anyOn ? 'CUSTOM' : '—'),
            // Each scenario's lesson line doubles as its tray blurb — the learner reads
            // WHY this chain order matters while the chain rebuilds live.
            options: SCENARIOS.map((s) => ({ id: s.key, label: s.label, blurb: s.lesson })),
            selectedId: scenarioKey,
            onSelect: applyScenario,
            sticky: true, // A/B interactions while the chain re-lights — the lesson
            onReset: { label: 'CLEAR CHAIN', onPress: clearChain },
            helpKey: 'chain_order',
          },
        ],
      }}
    >
      {!engineReady ? <EngineGate state={gate} /> : null}

      {silent && !running ? (
        <Text style={styles.silentNote}>
          {`${
            silent === 'off'
              ? 'Sound is off, so the chain is not playing and every GR meter stays at 0.'
              : 'This device cannot play the chain, so every GR meter stays at 0.'
          } Here is what they show when it plays: with SOURCE on SINE 220 and LIMIT alone, LIMIT turns the tone down by about 4 to 5 dB (GR −4.5). Put DIST in too and LIMIT’s GR jumps to about −16 dB, because DIST hands it a signal about 12 dB hotter.${
            silent === 'off' ? ' To watch it live, tap ▶ again and turn sound on.' : ''
          }`}
        </Text>
      ) : null}

      {/* Side detail about this rack, starts CLOSED (owner 2026-11-21: "Build
          all 40", collapsed-sections proposal); every word kept. The first move
          is the caption above LAB NOTES. */}
      <CollapsibleSection title="ABOUT THIS RACK’S SETTINGS AND ORDER" startOpen={false}>
        <Text style={styles.caption}>
          Each module uses fixed teaching settings. You will find its full controls in its
          own lab. The order is this rack’s fixed order, not a universal one; COMMON MISTAKES in the ⓘ GUIDED LESSON explains WHY order matters.
          LOW CUT comes first, where engineers usually put it: it clears rumble below 80 Hz before any later unit
          reacts to it. On the phone speaker the deep bass is already cut before the chain, so LOW CUT changes
          little there; use headphones with the volume turned down first. One
          thing is unusual: this rack runs COMP before GATE. On a real mixer you
          would usually gate FIRST, so the compressor doesn’t lift the noise the gate is there to remove. COMMON MISTAKES
          explains this too. The limiter’s ceiling is set LOW (−25 dB) on purpose, so it has work to do on
          this −20 dB test source; a real output ceiling sits just under full scale (commonly
          around −1 dBTP).
        </Text>
      </CollapsibleSection>

      {scenario ? (
        <Text style={styles.scenarioLesson}>
          {scenario.lesson}
          {/* DELAY → REVERB shows on no meter: only the ear tells the two
              orders apart (phase 2, S3 needs-sound tag). */}
          {scenario.key === 'delay_reverb' ? <NeedsSoundTag /> : null}
          {scenario.key === 'delay_reverb'
            ? ' Can’t listen now? Read the chain left to right: the echoes reach the reverb first, so each repeat gets its own tail.'
            : null}
        </Text>
      ) : anyOn ? (
        // A customized chain used to lose ALL interpretive text the moment the
        // learner made it theirs (learning pass 2026-08-31). NEW COPY — owner
        // review.
        <Text style={styles.scenarioLesson}>
          This is your own chain. Toggle ONE module at a time, watch the GR meters and listen for
          what changed.
        </Text>
      ) : null}

      {engineReady ? (
        fxReady ? (
          <>
            <Text style={styles.caption}>
              {`${SOURCES[sourceIdx].label.toLowerCase()} → ${
                MODULES.filter((m) => enabled[m.id]).map((m) => m.label.toLowerCase()).join(' → ') || '(nothing)'
              } → output. Tap ▶ in the header, then toggle modules while the chain plays.`}
            </Text>
            {genError ? <Text style={styles.error}>{genError}</Text> : null}
          </>
        ) : (
          <Text style={styles.caption}>
            {__DEV__
              ? 'Chain AUDIO needs the v6 engine build — this dev client predates the effects path. The diagram, scenarios, and lessons are fully live; install the next dev build to hear it.'
              : 'The chain cannot play sound on this device. The diagram, the scenarios and the lessons all work, and ▶ tells you what the GR meters would read.'}
          </Text>
        )
      ) : null}

      {CHAIN_CHECKS.map((c, i) => (
        <CheckQuestion key={i} spec={c} />
      ))}

      {/* R6c: sandbox capstone — no modules/challenge; explicit review credit. */}
      <LabReviewButton labKey="af_signal_chain" />
      {/* Every lab ends with a what's-left screen (owner ruling 2026-10-14, #21). */}
      <ReviewLabEnd labKey="af_signal_chain" labTitle="Signal Chain Builder" onOpen={stop} />

      <GuidedLessonSheet
        visible={lessonOpen}
        lesson={lessonContent}
        controlKey={lessonKey}
        onClose={() => setLessonOpen(false)}
      />
      <SoundOnReminder introKey="soundReminderChain" />
    </LabShell>
  );
}

const styles = StyleSheet.create({
  caption: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17, color: colors.textSub },
  scenarioLesson: { fontFamily: fonts.barlowMedium, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  error: { fontFamily: fonts.barlowRegular, fontSize: 12.5, color: '#ff6b5e' },
  silentNote: { fontFamily: fonts.barlowMedium, fontSize: 13, lineHeight: 18, color: colors.amber },

  // Stage: chain diagram on top, GR meter row anchored below on the same glass.
  stageInner: { padding: 10, gap: 6 },
  stageHead: { fontFamily: fonts.oswaldSemiBold, fontSize: 9.5, letterSpacing: 1.2, color: colors.textSub },
  // Short enough for one line on the narrowest stage (~300 pt), so no cap and no "…".
  stageNote: { fontFamily: fonts.oswaldSemiBold, fontSize: 9, letterSpacing: 0.8, color: '#8d8f99', lineHeight: 12 },

  chainWrap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4 },
});
