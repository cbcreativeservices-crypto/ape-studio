/**
 * Module — Harmony in Motion (spec §3 item 7, Phase 3), on the RACK (judge
 * panel 2026-09-17: three displays of one parameter were spread over ~700 px
 * below the ratio chips). One pinned glass, VIEW-switched — WAVES (A, B,
 * A+B), LISSAJOUS, SPECTRUM. BASE rides the lane: both tones climb while the
 * figure stays identical — "harmony is a ratio, not a frequency" as a thumb
 * gesture. DETUNE is the second lane (beats). RATIO is a sticky tray. PLAY
 * is a dock toggle.
 *
 * SOUND (spec §2, the Harmonograph idiom): a locked small-integer ratio is
 * rendered EXACTLY by the additive engine as harmonics n₁ and n₂ of the base;
 * a detuned pair needs two free sines (GEN_MODES.dual, engine ≥ 8) — on this
 * client beats are visual-only and the module says so.
 *
 * COLOUR STANDARD: every waveform on the ± amplitude ramp (WAVE_LEVEL_STOPS)
 * with a MIDLINE_BLUE zero line; spectrum bars carry the ramp base → tip at
 * the level the pair actually plays.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Svg, { Defs, Line, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { ApeDsp, AUDIO_UNAVAILABLE_MESSAGE, GEN_MODES } from '../../../../../modules/ape-dsp';
import { useAudioOutputGate } from '../../../../features/audio/AudioOutputGate';
import { noteAudioActivity } from '../../../../features/audio/audioOutputStore';
import { startFenced } from '../../../../features/audio/startFenced';
import { noteLabSoundStopped } from '../../../../features/audio/labOutputOwner';
import { guardAdditiveForEngine } from '../../../../features/audio/speakerSafety';
import { MIDLINE_BLUE, WAVE_LEVEL_STOPS, rampColors } from '../../../../features/tools/levelColor';
import { formatHz, nearestNote } from '../../../../features/cymatics/music';
import { colors, fonts } from '../../../../theme/tokens';
import { LabChip } from '../../LabShell';
import type { DockParam } from '../../rack/rackTypes';
import type { RootStackParamList } from '../../../../navigation/types';
import type { CymaticsModuleProps } from '../CymaticsModuleScreen';
import { CymaticsRackLayout } from './rackLayout';
import { P, useGlassUnits } from './shared';
import { useStopOnAudioMute } from '../../../../features/audio/useStopOnAudioMute';
import { useStopWhenSilenced } from '../../../../features/audio/useStopWhenSilenced';
import { goToCymatics } from '../goToCymatics';
import { useDecorativeMotion } from '../../../../features/settings/decorativeMotion';
import { useStopOnClose } from '../../../../features/audio/useStopOnBlur';

const B_MIN = 55;
const B_MAX = 440;
const bFromPos = (v: number) => B_MIN * Math.pow(B_MAX / B_MIN, Math.max(0, Math.min(1, v)));
const posFromB = (b: number) => Math.log(Math.max(B_MIN, Math.min(B_MAX, b)) / B_MIN) / Math.log(B_MAX / B_MIN);
const DETUNE_MAX = 0.03;
/** Below this the pair counts as locked (0.005 %). Was 0.05 %, which on the
 *  square-taper DETUNE lane (slider pass 2026-10-14) left the first 13 % of
 *  travel reading "locked"; now it is the first ~4 % — a detent, not a dead start. */
const DETUNE_LOCK = 0.00005;
/** The pair plays at −18 dBFS; on the meters' −60…0 window that is this fraction — the bars show THAT level. */
const LEVEL_FRAC = (60 - 18) / 60;

type Ratio = { id: string; n1: number; n2: number; label: string; interval: string; short: string };
const RATIOS: Ratio[] = [
  { id: 'unison', n1: 1, n2: 1, label: '1 : 1', interval: 'unison', short: 'unison' },
  { id: 'octave', n1: 1, n2: 2, label: '1 : 2', interval: 'octave', short: 'octave' },
  // Words, not codes (owner 2026-11-15, D62 CY-03): was P5, P4, M3, m3.
  { id: 'fifth', n1: 2, n2: 3, label: '2 : 3', interval: 'perfect fifth', short: 'fifth' },
  { id: 'fourth', n1: 3, n2: 4, label: '3 : 4', interval: 'perfect fourth', short: 'fourth' },
  { id: 'majthird', n1: 4, n2: 5, label: '4 : 5', interval: 'major third', short: 'maj 3rd' },
  { id: 'minthird', n1: 5, n2: 6, label: '5 : 6', interval: 'minor third', short: 'min 3rd' },
  { id: 'tritone', n1: 5, n2: 7, label: '5 : 7', interval: 'tritone (near)', short: 'tritone' },
];
type ViewId = 'waves' | 'lissajous' | 'spectrum';
const VIEWS: { id: ViewId; label: string; short: string; blurb: string }[] = [
  { id: 'waves', label: 'Wave addition', short: 'Waves', blurb: 'A, B and A + B, sines added point by point. A locked ratio repeats exactly. A detuned pair is drawn over about two and a half beats: across that window the shape of A + B drifts and comes back — near unison it swells and cancels. That drift IS the beat.' },
  { id: 'lissajous', label: 'Lissajous figure', short: 'Lissa', blurb: 'Tone A moves the trace left and right, and tone B moves it up and down. A locked ratio closes into a stable figure. A detuned pair never quite closes, so the figure keeps turning. It turns at a steady pace that is easy to watch; the BEAT readout gives the real speed.' },
  { id: 'spectrum', label: 'Spectrum', short: 'Spec', blurb: 'There are only two lines, one for each tone. Whether the pair sounds consonant (smooth together) depends on the ratio between them, and a beat does not add a line.' },
];

function ratioPayload(f0: number, n1: number, n2: number): number[] {
  const amps = new Array(12).fill(0);
  const phases = new Array(12).fill(0);
  if (n1 >= 1 && n1 <= 12) amps[n1 - 1] = 1;
  if (n2 >= 1 && n2 <= 12) amps[n2 - 1] = 1;
  return [f0, ...amps, ...phases];
}

/** Locked-ratio audio through the additive engine (engine ≥ 3); a detuned pair needs dual (engine ≥ 8). */
function useRatioTone(f0: number, n1: number, n2: number, detune: number) {
  const { requestAudioOutput } = useAudioOutputGate();
  const engineReady = ApeDsp.isAvailable() && ApeDsp.engineVersion() >= 2;
  const additiveReady = engineReady && ApeDsp.engineVersion() >= 3;
  const dualReady = engineReady && ApeDsp.engineVersion() >= 8;
  const detuned = detune > DETUNE_LOCK;
  const playable = detuned ? dualReady : additiveReady;
  const [running, setRunning] = useState(false);
  // Something else can silence this lab — backgrounding, shake-to-mute, the
  // idle auto-mute. Without this the transport stayed lit over silence.
  useStopOnAudioMute(setRunning);
  /** A start the engine refused is SAID (hunt 9, 2026-10-03 — the hunt-7
   *  Nodes / Harmonics rule): PLAY just stayed off without a word. */
  const [error, setError] = useState('');

  const gen = useRef(0);
  // STAYS ARMED (owner 2026-09-29: ▶ arms a lab — every change plays the new
  // sound until ■). A pair this build cannot play (a detune without the dual
  // engine) used to STOP the tone, and setting DETUNE back was silent. Now
  // PLAY stays on: the tone goes quiet while the pair is unplayable and comes
  // back by itself when it is playable again. `want` = should be sounding;
  // `sounding` = the generator was started for it.
  const want = useRef(false);
  const sounding = useRef(false);
  const params = useCallback(() => {
    if (detuned) return { mode: GEN_MODES.dual, frequency: f0 * n1, dual: { freqB: f0 * n2 * (1 + detune), levelB: 1 }, levelDb: -18 };
    return { mode: GEN_MODES.additive, additive: guardAdditiveForEngine(ratioPayload(f0, n1, n2)), levelDb: -18 };
  }, [f0, n1, n2, detune, detuned]);
  const start = useCallback(async () => {
    if (!playable) return;
    const g = ++gen.current;
    want.current = true;
    const ok = await requestAudioOutput();
    if (!ok || g !== gen.current) return;
    setError('');
    ApeDsp.genSet(params());
    try {
      // The fence (startFenced): a mute, a stop/quiet, or a stop-all that lands
      // while the native start is in flight wins — this start never sounds on.
      const fenced = await startFenced({
        start: () => ApeDsp.genStart(),
        // A newer ▶ owns the voice; a stop/quiet meanwhile silences it.
        stop: (_s, why) => (why === 'superseded' && want.current ? undefined : ApeDsp.genStop()),
        isCurrent: () => g === gen.current,
      });
      if (fenced.status !== 'started') return;
      sounding.current = true;
      setRunning(true);
      noteAudioActivity();
    } catch {
      if (g === gen.current) setError(AUDIO_UNAVAILABLE_MESSAGE);
    }
  }, [playable, requestAudioOutput, params]);
  const stop = useCallback(() => {
    gen.current++;
    want.current = false;
    sounding.current = false;
    noteLabSoundStopped(); // a headphone restart waiting on the route never undoes this ■
    void ApeDsp.genStop();
    setRunning(false);
  }, []);
  // Shake-to-mute (and the idle/background lock) silences the voices from
  // outside this screen; without this the transport would keep saying it is
  // playing. See useStopWhenSilenced.
  useStopWhenSilenced(running, stop);
  const startRef = useRef(start);
  startRef.current = start;
  useEffect(() => {
    if (!running) return;
    if (!playable) {
      // Quiet, still armed (see `want`).
      gen.current++;
      want.current = false;
      if (sounding.current) {
        sounding.current = false;
        void ApeDsp.genStop();
      }
      return;
    }
    if (!sounding.current) {
      void startRef.current(); // playable again — sound again
      return;
    }
    ApeDsp.genSet(params());
    noteAudioActivity();
  }, [running, playable, params]);
  useStopOnClose(stop); // on CLOSE, not blur - keeps playing under other screens (owner 2026-09-29, useStopOnBlur.ts)
  useEffect(() => {
    if (!running) return;
    const id = setInterval(noteAudioActivity, 500);
    return () => clearInterval(id);
  }, [running]);
  return { running, error, start, stop, playable, additiveReady, dualReady, engineReady, detuned };
}

const STOPS = WAVE_LEVEL_STOPS.map((s) => ({ offset: `${Math.round(s.offset * 100)}%`, color: s.color }));

function wavePath(f: (t: number) => number, w: number, y0: number, amp: number): string {
  const n = 180;
  let d = '';
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = 8 + t * (w - 16);
    const y = y0 - f(t) * amp;
    d += (i === 0 ? 'M' : 'L') + x.toFixed(1) + ' ' + y.toFixed(1) + ' ';
  }
  return d;
}

/** Three ± waveforms on one glass, each on the amplitude ramp about its own MIDI-0 blue zero line. */
function WavesStage({ w: boxW, h: boxH, fA, fB, fSum, labels }: { w: number; h: number; fA: (t: number) => number; fB: (t: number) => number; fSum: (t: number) => number; labels: [string, string, string] }) {
  // FULL SCREEN (D35): glass units; the SVG scales by viewBox, the RN labels
  // ride a scaled overlay, so strokes, zero lines and names all grow together.
  const { w, h, svg, overlay } = useGlassUnits(boxW, boxH);
  const rowH = h / 3;
  const amp = rowH * 0.36;
  const rows = useMemo(
    () => [
      { id: 'wA', f: fA, y0: rowH * 0.5, a: amp },
      { id: 'wB', f: fB, y0: rowH * 1.5, a: amp },
      { id: 'wS', f: fSum, y0: rowH * 2.5, a: amp * 1.15 },
    ],
    [fA, fB, fSum, rowH, amp],
  );
  const paths = useMemo(() => rows.map((r) => wavePath(r.f, w, r.y0, r.a)), [rows, w]);
  return (
    // ANNOUNCE THE STAGE (2026-09-18, design review #8). This module had no
    // accessibility labels anywhere, so the three stacked waveforms — the whole
    // demonstration that harmony is a RATIO — were silent.
    <View
      style={{ width: boxW, height: boxH }}
      accessible
      accessibilityLabel={`Three stacked waveforms: ${labels[0]}, ${labels[1]}, and their sum ${labels[2]}`}
    >
      <Svg {...svg} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Defs>
          {rows.map((r) => (
            <SvgGradient key={r.id} id={r.id} x1="0" y1={r.y0 - r.a} x2="0" y2={r.y0 + r.a} gradientUnits="userSpaceOnUse">
              {STOPS.map((s, k) => (
                <Stop key={k} offset={s.offset} stopColor={s.color} />
              ))}
            </SvgGradient>
          ))}
        </Defs>
        {rows.map((r) => (
          <Line key={r.id + 'z'} x1={8} y1={r.y0} x2={w - 8} y2={r.y0} stroke={MIDLINE_BLUE} strokeWidth={1} />
        ))}
        {rows.map((r, i) => (
          <Path key={r.id + 'p'} d={paths[i]} stroke={`url(#${r.id})`} strokeWidth={2} fill="none" />
        ))}
      </Svg>
      <View pointerEvents="none" style={overlay}>
        {rows.map((r, i) => (
          <Text key={r.id + 'l'} numberOfLines={1} style={[styles.lbl, { top: r.y0 - rowH * 0.5 + 4, maxWidth: w - 20 }]}>
            {labels[i]}
          </Text>
        ))}
      </View>
    </View>
  );
}

/** The Lissajous figure — its own slow phase clock, so the precession never re-renders the rack. */
function LissajousStage({ w: boxW, h: boxH, n1, n2, detune, running }: { w: number; h: number; n1: number; n2: number; detune: number; running: boolean }) {
  const { w, h, svg } = useGlassUnits(boxW, boxH); // FULL SCREEN: glass units, scaled viewBox
  const [phase, setPhase] = useState(0);
  // the precession pacing is decorative (it runs with no tone): gated (owner ruling 2026-12-02)
  const motion = useDecorativeMotion();
  useEffect(() => {
    if (!running || !motion || detune <= DETUNE_LOCK) return;
    const id = setInterval(() => setPhase((t) => (t + 0.05) % 1), 100);
    return () => clearInterval(id);
  }, [running, motion, detune]);
  const R = Math.min(w, h) / 2 - 10;
  const d = useMemo(() => {
    const n = 720;
    let s = '';
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * 2 * Math.PI;
      const x = w / 2 + R * Math.sin(n1 * t + phase * Math.PI);
      const y = h / 2 + R * Math.sin(n2 * (1 + detune) * t);
      s += (i === 0 ? 'M' : 'L') + x.toFixed(1) + ' ' + y.toFixed(1) + ' ';
    }
    return s;
  }, [w, h, R, n1, n2, detune, phase]);
  return (
    <Svg {...svg} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Line x1={w / 2} y1={h / 2 - R} x2={w / 2} y2={h / 2 + R} stroke="#2a2b33" strokeWidth={1} />
      <Line x1={w / 2 - R} y1={h / 2} x2={w / 2 + R} y2={h / 2} stroke="#2a2b33" strokeWidth={1} />
      <Path d={d} stroke={colors.amber} strokeWidth={1.6} fill="none" />
    </Svg>
  );
}

function SpectrumStage({ w: boxW, h: boxH, f1, f2 }: { w: number; h: number; f1: number; f2: number }) {
  // FULL SCREEN (D35): plain Views laid out in glass units on a scaled layer.
  const { w, h, overlay } = useGlassUnits(boxW, boxH);
  const lo = 40;
  const hi = 3000;
  const x = (f: number) => (Math.log(f / lo) / Math.log(hi / lo)) * (w - 40) + 20;
  return (
    <View style={{ width: boxW, height: boxH }}>
     <View style={overlay}>
      <View style={{ position: 'absolute', left: 20, right: 20, bottom: 26, height: 1, backgroundColor: MIDLINE_BLUE }} />
      {[f1, f2].map((f, k) => (
        <View key={k} style={{ position: 'absolute', left: x(f) - 9, bottom: 26 }}>
          <LinearGradient colors={rampColors(LEVEL_FRAC, 4)} start={{ x: 0, y: 1 }} end={{ x: 0, y: 0 }} style={{ width: 18, height: (h - 60) * LEVEL_FRAC, borderRadius: 2 }} />
        </View>
      ))}
      {[f1, f2].map((f, k) => (
        <Text key={'t' + k} style={[styles.lbl, { left: x(f) - 30, width: 60, textAlign: 'center', bottom: 6 }]}>
          {formatHz(f)}
        </Text>
      ))}
     </View>
    </View>
  );
}

export function HarmonyModule({ help, focused }: CymaticsModuleProps) {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [ratioId, setRatioId] = useState('fifth');
  const [base, setBase] = useState(110);
  const [detune, setDetune] = useState(0);
  const [view, setView] = useState<ViewId>('waves');
  const ratio = RATIOS.find((r) => r.id === ratioId)!;
  const f1 = base * ratio.n1;
  const f2 = base * ratio.n2 * (1 + detune);
  const tone = useRatioTone(base, ratio.n1, ratio.n2, detune);
  /**
   * ⛔ THE BEAT IS BETWEEN THE COINCIDING PARTIALS, NOT BETWEEN THE TONES
   * (owner 2026-09-21 bug pass).
   *
   * This was `Math.abs(f2 - f1)` — the textbook formula for two tones at
   * ALMOST the same pitch. These two are an INTERVAL apart, so that
   * difference is the pitch gap, not a beat rate. At the default fifth with
   * 1% detune it printed 113.3 Hz, seventeen times the truth, and 113 Hz is
   * not a beat at all — nothing swells a hundred times a second.
   *
   * What actually beats when you detune one side of a just interval is the
   * pair of partials that used to coincide: partial n2 of A at base·n1·n2,
   * and partial n1 of B at base·n1·n2·(1+detune). Their difference is
   * base·n1·n2·detune — 6.6 Hz for the default fifth at 1%, which is a rate
   * you can hear and count, and which the tuner analogy at the bottom of this
   * module depends on.
   *
   * Fixing it also fixes the drawing: `beatWindow` below is 2.5 beats wide, so
   * at the old rate the strip spanned 22 ms and the envelope it promises to
   * show could never appear.
   *
   * ⚠️ CONTENT CAVEAT FOR THE OWNER, not a bug in this line. The rate is
   * base·n1·n2·detune, so it climbs with the partial order: the default fifth
   * at 1% is 6.6 Hz, but 5:7 at 440 Hz and 3% is over 400 Hz. The arithmetic
   * is right at both ends — what fades is the AUDIBILITY, because the
   * coincidence at 5:7 sits on the 35th partial, which is weak or absent in a
   * pair of sines. The wide ratios teach the figure, not the beat. Worth a
   * sentence in the copy, or capping DETUNE for the wide ratios.
   */
  const beatHz = Math.abs(ratio.n1 * f2 - ratio.n2 * f1);

  // Two cycles of the slower tone across the strip so the ratio is readable;
  // a detuned pair is drawn over ~2.5 beats so the envelope shows.
  const cycles = 2;
  const kA = cycles * (ratio.n1 / Math.min(ratio.n1, ratio.n2));
  const kB = cycles * ((ratio.n2 * (1 + detune)) / Math.min(ratio.n1, ratio.n2));
  const beatWindow = tone.detuned ? 2.5 / Math.max(0.2, beatHz) : 0;
  const fA = useCallback((t: number) => (beatWindow ? Math.sin(2 * Math.PI * f1 * t * beatWindow) : Math.sin(2 * Math.PI * kA * t)), [kA, f1, beatWindow]);
  const fB = useCallback((t: number) => (beatWindow ? Math.sin(2 * Math.PI * f2 * t * beatWindow) : Math.sin(2 * Math.PI * kB * t)), [kB, f2, beatWindow]);
  const fSum = useCallback((t: number) => (fA(t) + fB(t)) / 2, [fA, fB]);

  const params: DockParam[] = [
    {
      kind: 'fader',
      id: 'base',
      label: 'BASE',
      value: posFromB(base),
      onChange: (v) => setBase(Math.round(bFromPos(v))),
      format: () => `${formatHz(base)} · ${nearestNote(base).label} — both tones move, the figure stays`,
      formatShort: () => `${Math.round(base)}Hz`,
      home: posFromB(110),
      helpKey: 'ratio',
    },
    {
      kind: 'fader',
      id: 'detune',
      label: 'DETUNE',
      // Square taper + 0.001 % steps (slider pass 2026-10-14): the linear lane
      // had 30 coarse 0.1 % steps, a dead start and a thumb that snapped on
      // release. The slow beats live near zero, so the lane spends travel there.
      value: Math.sqrt(Math.max(0, detune) / DETUNE_MAX),
      onChange: (v) => {
        const t = Math.max(0, Math.min(1, v));
        setDetune(Math.round(t * t * DETUNE_MAX * 1e5) / 1e5);
      },
      format: () => (detune > DETUNE_LOCK ? `+${(detune * 100).toFixed(2)}% on B: beats at ${beatHz.toFixed(2)} Hz` : 'locked — no beats'),
      formatShort: () => (detune > DETUNE_LOCK ? `+${(detune * 100).toFixed(2)}%` : 'lock'),
      home: 0,
      helpKey: 'beats',
    },
    {
      kind: 'options',
      id: 'ratio',
      label: 'RATIO',
      valueLabel: ratio.label.replace(/ /g, ''),
      options: RATIOS.map((r) => ({ id: r.id, label: `${r.label} — ${r.interval}`, blurb: `${r.n1} : ${r.n2}. Played exactly as harmonics ${r.n1} and ${r.n2} of the base.` })),
      selectedId: ratioId,
      onSelect: setRatioId,
      sticky: true,
      helpKey: 'ratio',
    },
    { kind: 'options', id: 'view', label: 'VIEW', valueLabel: VIEWS.find((v) => v.id === view)!.short, options: VIEWS.map((v) => ({ id: v.id, label: v.label, blurb: v.blurb })), selectedId: view, onSelect: (id) => setView(id as ViewId), sticky: true, helpKey: 'lissajous' },
    // Shown while armed too, so an armed-but-quiet pair can always be stopped.
    ...(tone.playable || tone.running ? [{ kind: 'toggle', id: 'play', label: 'PLAY', value: tone.running, onToggle: () => (tone.running ? tone.stop() : void tone.start()) } as DockParam] : []),
  ];

  return (
    <CymaticsRackLayout
      rack={{
        size: 'L',
        badge: view === 'spectrum' ? 'CALCULATED — two lines, at the level the pair plays' : view === 'lissajous' ? 'CALCULATED — the Harmonograph’s geometry' : 'CALCULATED — sines added point by point, amplitude on a color ramp',
        modelNote: view === 'spectrum' ? 'Calculated: two lines, at the level the pair plays.' : view === 'lissajous' ? 'Calculated with the Harmonograph’s geometry.' : 'Calculated: the sines added point by point, with loudness as color.',
        onHelp: help,
        onGuide: () => help(view === 'lissajous' ? 'lissajous' : 'ratio'),
        initialParam: 'base',
        bezel: [
          { k: 'A', v: `${formatHz(f1)} ${nearestNote(f1).label}`, helpKey: 'ratio', flex: 1.2, caption: 'first tone' },
          { k: 'B', v: `${formatHz(f2)} ${nearestNote(f2).label}`, helpKey: 'ratio', flex: 1.2, caption: 'second tone' },
          { k: 'INTERVAL', v: tone.detuned ? 'detuned' : ratio.short, helpKey: 'ratio', flex: 1.2, caption: 'their ratio' },
          { k: 'BEAT', v: tone.detuned ? `${beatHz.toFixed(1)} Hz` : '—', tint: tone.detuned ? colors.amber : undefined, helpKey: 'beats', caption: 'wobble speed' },
        ],
        stage: (w, h) =>
          view === 'waves' ? (
            <WavesStage w={w} h={h} fA={fA} fB={fB} fSum={fSum} labels={[`A · ${formatHz(f1)}`, `B · ${formatHz(f2)}`, tone.detuned ? `A + B over ${beatWindow.toFixed(2)} s — the changing shape is the beat` : 'A + B']} />
          ) : view === 'lissajous' ? (
            <LissajousStage w={w} h={h} n1={ratio.n1} n2={ratio.n2} detune={detune} running={focused} />
          ) : (
            <SpectrumStage w={w} h={h} f1={f1} f2={f2} />
          ),
        params,
      }}
      caption="Ride BASE: both tones move together and the figure does not change, because harmony depends on the ratio. Then ride DETUNE and watch the beat appear."
    >
      <Text style={P.body}>
        Musical harmony is about <Text style={P.strong}>ratios</Text> between frequencies, not about any one frequency. Two tones at a small whole-number
        ratio line up again and again; detune them slightly and they drift in and out of step — you hear that as <Text style={P.strong}>beats</Text>.
        Simple ratios draw stable figures and, with rich tones (tones that carry many harmonics), sound consonant; plate modes are a different subject (they are inharmonic), so the two are never mixed here.
      </Text>
      <Text style={P.caption}>
        {!tone.engineReady
          ? 'This sound can’t play on this device.'
          : tone.detuned
            ? tone.dualReady
              ? 'PLAY sounds two separate sine waves mixed into one channel, so the beats you see are the beats you hear.'
              : 'A detuned pair is shown but not played, because this version of the app can only play locked pairs. Set DETUNE back to lock to hear the ratio.'
            : tone.additiveReady
              ? `PLAY sounds the pair EXACTLY: harmonics ${ratio.n1} and ${ratio.n2} of ${formatHz(base)}, built by additive synthesis.`
              : 'The locked ratios can’t be played on this device.'}
      </Text>
      {tone.error ? <Text style={[P.caption, { color: '#ff6b5e' }]}>{tone.error}</Text> : null}
      {tone.detuned ? (
        <View style={P.card}>
          <Text style={P.strong}>
            Beat frequency = |{ratio.n1} × f₂ − {ratio.n2} × f₁| = {beatHz.toFixed(1)} Hz
          </Text>
          <Text style={P.body}>
            At 1 : 1 the two tones are close to unison and beat plainly: loud, then silent, again and again. At every other ratio here they are an interval apart, so |f₂ − f₁| is the gap between
            their frequencies, not the beat rate. At those ratios, two pure sines have no extra partials to line up. Instead, as B drifts off the ratio, the
            {' '}<Text style={P.strong}>shape of their summed wave</Text> cycles {beatHz.toFixed(1)} times a second. When that number is small, you hear a faint, slow
            throb, not loud then silent. With rich tones, partial {ratio.n2} of A and partial {ratio.n1} of B land almost on the same frequency, so they
            beat at this rate. A beat is a slow swell; it is
            {' '}<Text style={P.strong}>not</Text> a third tone (that needs a nonlinear element). People who tune instruments listen for exactly this: when the beats stop, the interval is in tune.
          </Text>
        </View>
      ) : null}
      <Text style={P.h}>DRIVE THE SIMULATION</Text>
      <Text style={P.body}>
        When two tones drive the plate, it responds to each one, and the two motions add together. Each tone may or may not land on a mode. In the Plate
        Studio, DRIVE › SECOND TONE adds a 2:1, 3:2 or 4:3 partner; in the Liquid Studio, a second frequency makes the
        “superlattice” patterns (a larger pattern built on a smaller one) and, at other settings, quasiperiodic patterns (ordered, but never exactly repeating).
      </Text>
      <View style={P.chips}>
        <LabChip label="Plate studio · second tone ›" selected={false} onPress={() => goToCymatics(navigation, 'CymaticsPlateStudio', {})} />
        <LabChip label="Liquid studio · two frequencies ›" selected={false} onPress={() => goToCymatics(navigation, 'CymaticsLiquidStudio', {})} />
        <LabChip label="Harmonograph lab ›" selected={false} onPress={() => navigation.navigate('HarmonographLab' as never)} />
      </View>
    </CymaticsRackLayout>
  );
}

const styles = StyleSheet.create({
  lbl: { position: 'absolute', left: 10, fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.1, color: 'rgba(255,255,255,0.65)', backgroundColor: 'rgba(11,11,16,0.7)', paddingHorizontal: 4, borderRadius: 3 },
});
