/**
 * FmLabScreen — WAVE-2 expansion lab "FM Synth" (owner 2026-07-26) on the
 * shared LabShell. Carrier + modulator FM with full explanations: ratio places
 * the sidebands (harmonic vs inharmonic), index sets brightness, and an index
 * envelope makes the classic bell/pluck.
 *
 * HERO (lockstep rule): the sideband spectrum is computed from the SAME math
 * the native voice implements — amplitudes J_k(I) at fc ± k·fm (Bessel
 * functions, evaluated exactly here in JS) — so the graph IS the audio's
 * spectrum, not an illustration (on PLUCK/BELL: the spectrum at the strike —
 * the voice's index then decays, the graph keeps the fader's index). CAVEAT
 * (2026-10-31, DFT-verified): each component is drawn on its own, but a
 * folded one merges with the stick it lands on (default 220/2/2: 220 Hz is
 * J0 + J1 ≈ 0.80, 660 Hz is J1 − J2 ≈ 0.22), so the copy never says "exact
 * spectrum"; summing them is a picture change held for the owner. Carson
 * bandwidth vs Nyquist is displayed honestly (extreme settings can alias; the graph marks it).
 *
 * AUDIO: engineVersion ≥ 7 (GEN_MODES.fm through the existing generator
 * lifecycle — gate → genSet → genStart; STRIKE retriggers the index-decay
 * envelope click-free). Below v7 the visuals + lessons work fully and the
 * audio states the build requirement (§1.7).
 *
 * RACK UNIT (APE_LAB_UX_PROPOSAL 2026-08-23, owner-approved): the Bessel
 * spectrum pins on the stage with FC/FM/I/BW on the bezel; the INDEX — the
 * lab's cause→effect dial, continuous in the math (J_k(I)) and ramped
 * natively — rides the pre-bound lane; carrier / ratio / envelope open trays
 * (ratio STICKY: A/B harmonic vs inharmonic while the sticks move IS the
 * lesson); STRIKE is a dock key (retriggers the index-decay envelope, which
 * the header ▶ play/stop can't express). Only the teaching prose scrolls.
 */
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Svg, { Circle, Line, Rect, Text as SvgText } from 'react-native-svg';
import { ApeDsp, AUDIO_UNAVAILABLE_MESSAGE, GEN_MODES } from '../../../modules/ape-dsp';
import { GEN_STEREO_OFF } from './fxStereoNeutral';
import { useAudioOutputGate } from '../../features/audio/AudioOutputGate';
import { noteAudioActivity } from '../../features/audio/audioOutputStore';
import { startFenced } from '../../features/audio/startFenced';
import { noteLabSoundStopped } from '../../features/audio/labOutputOwner';
import { GuidedLessonSheet, getLabLesson } from '../../features/lab/guidedLessons';
import { EngineGate } from '../tools/EngineGate';
import type { EngineState } from '../../features/tools/engine/useDspEngine';
import { colors, fonts } from '../../theme/tokens';
import { CheckQuestion } from './foundations/bits';
import { LabShell, HeaderPlayButton } from './LabShell';
import { LabCheckEnd } from './kit/LabCheckEnd';
import { FM_END_GUIDE, fmScreenGuide } from './fmScreenGuides';
import { useStageTextScale } from './rack/stageAspect';
import { FM_AXIS_KNEE_FRAC, FM_AXIS_KNEE_HZ, fmAxisFrac, fmAxisLabels, fmNoteGrid, fmNoteStep, fmStickShown } from './fmGrid';
import { useStopOnAudioMute } from '../../features/audio/useStopOnAudioMute';
import { useStopWhenSilenced } from '../../features/audio/useStopWhenSilenced';
import { useStopOnClose } from '../../features/audio/useStopOnBlur';

const GEN_LEVEL_DB = -20;
const ACTIVITY_MS = 500;
/** Armed PLUCK/BELL: a settled control change strikes again after this pause. */
const RESTRIKE_MS = 150;
const NYQUIST = 24000; // display Nyquist (48 kHz engine rate)

const CARRIERS = [110, 220, 440] as const;
/** SH-76 (owner 2026-11-15, "build waves 1 thru 3"): each FC choice says what it is, in one line. */
const CARRIER_BLURBS: Record<number, string> = {
  110: 'A low A: the note the new tones gather around.',
  220: 'The A one octave above 110 Hz. The starting note.',
  440: 'The A that orchestras tune to, one octave above 220 Hz.',
};
// Tray blurbs (owner 2026-08-28): the WHOLE FM lesson lives in this choice —
// integer ratios land the sidebands ON the harmonic series (pitched), while
// irrational ones (✳) land them BETWEEN it (bells, metal).
const RATIOS = [
  { v: 0.5, label: '0.5', blurb: 'Modulator at HALF the carrier: sidebands land on a harmonic series that starts an octave below the note (a sub-octave), so the tone is still perfectly pitched.' },
  { v: 1, label: '1', blurb: 'Modulator = carrier: sidebands land exactly on the harmonic series. Bright but fully pitched — the vintage FM electric-piano zone.' },
  { v: 1.41, label: '1.41 ✳', blurb: 'About √2, an irrational number: no simple fraction equals it, so the sidebands fall BETWEEN the harmonics. Nothing lines up, and you hear a bell or a metallic clang.' },
  { v: 2, label: '2', blurb: 'Modulator one octave above the carrier: only the odd harmonics are made. The tone is hollow, like a square wave, and still pitched.' },
  { v: 3.5, label: '3.5', blurb: 'A half-integer ratio: some sidebands land on the carrier’s harmonics and some fall halfway between them. Together they fit a harmonic series that starts an octave lower, with many gaps. The tone is still harmonic, but it can sound hollow and clangy. Compare with 2 or 7.' },
  { v: 7, label: '7', blurb: 'A high whole number: sidebands spread far up the series. The tone is thin and glassy, but still harmonic.' },
] as const;
// INDEX range for the lane (continuous — J_k(I) is exact to I = 8 and the
// native index ramps click-free; the old 0/1/2/4/8 chips were samples of it).
const INDEX_MAX = 8;
const ENVS = [
  { key: 'sustain', label: 'SUSTAIN', decaySec: 0, blurb: 'The index holds steady — the tone keeps its brightness for as long as it sounds.' },
  { key: 'pluck', label: 'PLUCK', decaySec: 0.15, blurb: 'The index falls in about 150 ms, so a bright attack quickly turns into a plain tone. This is how FM imitates a plucked string.' },
  { key: 'bell', label: 'BELL', decaySec: 0.6, blurb: 'A slow ~0.6 s index decay: a bright strike that dulls as it rings — the classic FM bell.' },
] as const;

/** Bessel function of the first kind J_k(x) — ascending series, exact to
 *  double precision for the lab's range (x ≤ 8, k ≤ ~24). THE same identity
 *  the native voice realizes physically (goldens verify J_k(1) to 4 digits). */
function besselJ(k: number, x: number): number {
  if (x === 0) return k === 0 ? 1 : 0;
  const half = x / 2;
  // term_0 = (x/2)^k / k!
  let term = 1;
  for (let i = 1; i <= k; i++) term *= half / i;
  let sum = term;
  for (let m = 1; m <= 40; m++) {
    term *= -(half * half) / (m * (m + k));
    sum += term;
    if (Math.abs(term) < 1e-15) break;
  }
  return sum;
}

const INTRO =
  'FM synthesis makes complex timbres from just two sine waves: a modulator wiggles the ' +
  'phase of a carrier, which adds new tones called sidebands at carrier ± k×modulator (k = 1, 2, 3…). The ratio ' +
  'decides WHERE they land, and the index decides HOW MANY you hear. An index that falls after each strike gives ' +
  'the classic FM bell.';

export function FmLabScreen() {
  const { requestAudioOutput } = useAudioOutputGate();

  const [gate] = useState<EngineState>(() => {
    if (!ApeDsp.isAvailable()) return 'absent';
    return ApeDsp.engineVersion() >= 2 ? 'idle' : 'spike';
  });
  const engineReady = gate === 'idle';
  const fmReady = engineReady && ApeDsp.wave2Available();

  const [carrier, setCarrier] = useState<number>(220);
  const [ratioIdx, setRatioIdx] = useState(3); // ratio 2
  const [index, setIndex] = useState<number>(2);
  const [envKey, setEnvKey] = useState<(typeof ENVS)[number]['key']>('sustain');
  const [running, setRunning] = useState(false);
  // Something else can silence this lab — backgrounding, shake-to-mute, the
  // idle auto-mute. Without this the transport stayed lit over silence.
  useStopOnAudioMute(setRunning);

  const [genError, setGenError] = useState('');

  const [lessonKey, setLessonKey] = useState<string | undefined>(undefined);
  const [lessonOpen, setLessonOpen] = useState(false);
  const openLesson = useCallback((key?: string) => {
    setLessonKey(key);
    setLessonOpen(true);
  }, []);

  const ratio = RATIOS[ratioIdx].v;
  const env = ENVS.find((e) => e.key === envKey)!;
  const fm = carrier * ratio;
  const carson = 2 * fm * (index + 1);
  // Aliasing depends on where the TOP of the Carson band sits (carrier + half
  // the width), not on the width alone (fact audit R2, F084866).
  const bandTop = carrier + carson / 2;
  const pastNyquist = bandTop > NYQUIST;
  // Harmonicity follows the ✳ scheme, not integer-ness (F03): a simple fraction
  // like 0.5 (=1/2) is still perfectly pitched, so the caption keys off the ✳
  // marks (the irrational bell/metallic ratios) rather than an integer-only test.
  const isInharmonic = RATIOS[ratioIdx].label.includes('✳');

  // ---- Audio (generator FM mode; strike = retrigger) -------------------------
  const genRef = useRef(0);
  /** The voice SHOULD be sounding (armed). A superseded strike only stops the
   *  generator when nothing newer wants it — back-to-back re-strikes while
   *  armed must never kill each other (owner 2026-09-29). */
  const wantRef = useRef(false);

  const pushParams = useCallback(() => {
    ApeDsp.genSet({
      mode: GEN_MODES.fm,
      frequency: carrier,
      fm: { ratio, index, decaySec: env.decaySec },
      levelDb: GEN_LEVEL_DB,
    });
  }, [carrier, ratio, index, env]);
  const pushRef = useRef(pushParams);
  pushRef.current = pushParams;

  const strike = useCallback(async () => {
    if (!fmReady) return;
    const gen = ++genRef.current;
    wantRef.current = true;
    const ok = await requestAudioOutput();
    if (!ok || gen !== genRef.current) return;
    setGenError('');
    ApeDsp.genSet(GEN_STEREO_OFF); // D41: a plain mono voice, whatever an earlier lab left (owner ruling 2026-12-02)
    pushParams();
    try {
      // genStart on a running tone = the STRIKE (click-free retrigger — the
      // env dip restarts the index-decay envelope).
      // The fence (startFenced): a mute, a stop, or a stop-all that lands
      // while the native start is in flight wins — this start never sounds on.
      const fenced = await startFenced({
        start: () => ApeDsp.genStart(),
        // A newer ▶ owns the voice; a stop meanwhile silences it.
        stop: (_s, why) => (why === 'superseded' && wantRef.current ? undefined : ApeDsp.genStop()),
        isCurrent: () => gen === genRef.current,
      });
      if (fenced.status !== 'started') return;
      // A carrier/ratio/index/envelope picked while the start was in flight
      // skipped its live push (running was still false, so the effect below
      // returned) — send the newest now, so the spectrum and the voice agree
      // (bug hunt 2026-09-30 day; Oscillator's fix).
      if (pushRef.current !== pushParams) pushRef.current();
      setRunning(true);
      noteAudioActivity();
    } catch (e) {
      if (gen === genRef.current) setGenError(AUDIO_UNAVAILABLE_MESSAGE);
    }
  }, [fmReady, requestAudioOutput, pushParams]);

  const stop = useCallback(() => {
    genRef.current++;
    wantRef.current = false;
    noteLabSoundStopped(); // a headphone restart waiting on the route never undoes this ■
    void ApeDsp.genStop();
    setRunning(false);
  }, []);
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

  // Control changes retarget in place while sounding (index/ratio ramp
  // natively; sustained env follows live).
  //
  // STAYS ARMED (owner 2026-09-29: ▶ arms a lab — every change plays the new
  // sound until ■). PLUCK and BELL decay to a plain tone within a second, so
  // a change after that used to be inaudible until the learner struck again;
  // now, once the control settles (RESTRIKE_MS), the voice is struck again
  // with the new setting. strike is read from a ref so a start's own
  // re-render can never re-run this.
  const strikeRef = useRef(strike);
  strikeRef.current = strike;
  useEffect(() => {
    if (!running) return;
    pushParams();
    noteAudioActivity();
    if (env.decaySec <= 0) return;
    const t = setTimeout(() => {
      if (wantRef.current) void strikeRef.current(); // not after a ■ meanwhile
    }, RESTRIKE_MS);
    return () => clearTimeout(t);
  }, [carrier, ratioIdx, index, envKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── RACK UNIT (APE_LAB_UX_PROPOSAL 2026-08-23) ────────────────────────────
  // Spectrum + FC/FM/I/BW pin on the stage/bezel; INDEX is the pre-bound lane;
  // carrier/ratio/envelope are trays; STRIKE keys the retrigger. Prose scrolls.
  return (
    <LabShell
      labId="fm"
      title="FM SYNTH LAB"
      // FM-01 (owner 2026-11-15, "build waves 1 thru 3"): plain words, not five jargon words.
      subtitle="One tone shakes another · new tones appear"
      intro={INTRO}
      // Screen Guide (owner 2026-10-31): the ⓘ on every tab, per tab.
      guide={fmScreenGuide}
      // A CONCEPT lab (owner rule 2026-10-31): its readouts are synthesis
      // settings and the computed Bessel spectrum of its own voice — no live
      // microphone, no real-world measurement — so no accuracy chip; the ⓘ
      // takes its spot.
      accuracy={false}
      // The what's-left screen under the CHECK (every lab ends on one; D41).
      checkEnd={<LabCheckEnd labId="fm" labTitle="FM Synth Lab" onOpen={stop} endGuide={FM_END_GUIDE} />}
      // PLUCK/BELL decay the voice's index after each strike (Generator.hpp
      // fmSample: I = index × e^(−t/τ)) while the graph draws the fader's
      // index — so on those envelopes it is the spectrum AT THE STRIKE.
      // FM-01 (owner 2026-11-15, "build waves 1 thru 3"): no Bessel; the rare dashed and red sticks
      // are explained in the ⓘ lesson, not here.
      exploreCaption={
        env.decaySec > 0
          ? 'Drag INDEX and watch new tones spread out around the note, then strike the voice. The sticks show the sound at the strike; PLUCK and BELL then let the new tones fade until only the note is left.'
          : 'Drag INDEX and watch new tones spread out around the note: each stick is one tone. Then strike the voice to hear them.'
      }
      headerAction={
        <HeaderPlayButton
          playing={running}
          disabled={!fmReady}
          onPress={() => (running ? stop() : void strike())}
          label={running ? 'Stop' : 'Strike the FM voice'}
        />
      }
      rack={{
        initialParam: 'index',
        onHelp: openLesson,
        stage: {
          // The silent learner's line (fix round 2026-11-14, S3 §1): every EXPLORE step here works with sound off.
          soundOffLine: 'Sound off? INDEX and RATIO still redraw the sticks: watch them spread and move.',
          size: 'L', // the spectrum IS the lab (lockstep hero) — earns the tall glass
          fullScreen: true, // the rack's ⤢ FULL SCREEN (full-screen build 2026-09-30)
          badge:
            env.decaySec > 0
              ? 'SIDEBAND SPECTRUM — BESSEL AMPLITUDES Jₖ(I) · AT THE STRIKE'
              : 'SIDEBAND SPECTRUM — BESSEL AMPLITUDES Jₖ(I) · EACH AT FC ± k·FM',
          // Phase 3 (owner decision 3, 2026-11-14, S3 §2): the disclosure as one plain sentence.
          // FM-01 (owner 2026-11-15, "build waves 1 thru 3"): the same disclosure, in plain words.
          modelNote:
            env.decaySec > 0
              ? 'Worked out from the math: each stick is one tone. Its height shows how strong it is at the strike.'
              : 'Worked out from the math: each stick is one tone, and its height shows how strong that tone is.',
          onGuide: () => openLesson('display'),
          bezel: [
            // Plain-word captions on the first visit (fix round 2026-11-14, S3 §4).
            { k: 'FC', v: `${carrier} Hz`, helpKey: 'carrier', caption: 'the note' },
            // FM-02 (owner 2026-11-15, "build waves 1 thru 3"): MOD, so "FM" only ever means the technique.
            { k: 'MOD', v: `${fm.toFixed(0)} Hz`, helpKey: 'ratio', caption: 'the shaker' },
            { k: 'I', v: index.toFixed(1), helpKey: 'index', caption: 'how hard' },
            {
              k: 'BW',
              v: `${(carson / 1000).toFixed(1)} kHz`,
              // Top of the Carson band past Nyquist = folding — the bezel flags it red.
              tint: pastNyquist ? '#ff6b5e' : undefined,
              helpKey: 'display',
              caption: 'how wide',
            },
          ],
          render: (w, h) => (
            // Tapping the display toggles play/stop (owner 2026-07-31) — same
            // gate as the header button (needs the v7 FM engine).
            <Pressable
              onPress={fmReady ? () => (running ? stop() : void strike()) : undefined}
              accessibilityRole={fmReady ? 'button' : undefined}
              accessibilityLabel={fmReady ? (running ? 'Tap to stop' : 'Tap to strike the FM voice') : undefined}
            >
              <SidebandGraph fc={carrier} fm={fm} index={index} inharmonic={isInharmonic} w={w} h={h} />
            </Pressable>
          ),
        },
        params: [
          {
            kind: 'fader',
            id: 'index',
            label: 'INDEX',
            // Linear 0..8 — the Bessel series (and the goldens) cover exactly
            // this range; one decimal keeps the readout (and genSet) calm.
            value: index / INDEX_MAX,
            onChange: (v) => setIndex(Math.round(v * INDEX_MAX * 10) / 10),
            format: () => `I = ${index.toFixed(1)}`,
            formatShort: () => index.toFixed(1),
            helpKey: 'index',
          },
          {
            kind: 'options',
            id: 'carrier',
            label: 'FC',
            valueLabel: `${carrier} Hz`,
            options: CARRIERS.map((c) => ({ id: String(c), label: `${c} Hz`, blurb: CARRIER_BLURBS[c] })),
            selectedId: String(carrier),
            onSelect: (id) => setCarrier(Number(id)),
            helpKey: 'carrier',
          },
          {
            kind: 'options',
            id: 'ratio',
            label: 'RATIO',
            valueLabel: RATIOS[ratioIdx].label,
            options: RATIOS.map((r) => ({ id: r.label, label: r.label, blurb: r.blurb })),
            selectedId: RATIOS[ratioIdx].label,
            onSelect: (id) => {
              const i = RATIOS.findIndex((r) => r.label === id);
              if (i >= 0) setRatioIdx(i);
            },
            sticky: true, // A/B harmonic vs inharmonic while the sticks move — the lesson
            helpKey: 'ratio',
          },
          {
            kind: 'options',
            id: 'env',
            label: 'ENV',
            valueLabel: env.label,
            options: ENVS.map((e) => ({ id: e.key, label: e.label, blurb: e.blurb })),
            selectedId: envKey,
            onSelect: (id) => setEnvKey(id as (typeof ENVS)[number]['key']),
            helpKey: 'index_env',
          },
          // STRIKE stays a real key: re-striking a running voice restarts the
          // index-decay envelope, which the header ▶ play/stop can't express.
          // …and only where it can sound: with no FM voice (engine below v7) it was a dead key (toddler P1 2026-12-01).
          ...(fmReady ? [{ kind: 'action', id: 'strike', label: 'STRIKE', onPress: () => void strike() } as const] : []),
        ],
      }}
    >
      {!engineReady ? <EngineGate state={gate} /> : null}

      <View style={{ gap: 6 }}>
        <Text style={styles.sectionHead}>WHAT YOU’RE SEEING</Text>
        <Text style={styles.caption}>
          {index === 0
            ? 'Index 0 — no modulation: the pure carrier alone.'
            : `Sidebands at ${carrier} ± k·${fm.toFixed(0)} Hz, amplitudes |Jₖ(${index.toFixed(1)})|. ` +
              (isInharmonic
                ? 'Inharmonic ratio (✳) — sidebands fall BETWEEN the harmonics: the bell/metallic family. ✳ on a RATIO marks these.'
                : 'Simple ratio — sidebands land ON a harmonic series (pitched), even for a fraction like 0.5.')}
        </Text>
        <Text style={pastNyquist ? styles.advisory : styles.caption}>
          Carson bandwidth ≈ 2·fm·(I+1) = {(carson / 1000).toFixed(1)} kHz
          {pastNyquist
            ? ` — its top (carrier + half the width ≈ ${(bandTop / 1000).toFixed(1)} kHz) passes Nyquist (${NYQUIST / 1000} kHz): sidebands above that limit fold back, which is aliasing you can hear. The BW readout turns red.`
            : `; its top (carrier + half the width ≈ ${(bandTop / 1000).toFixed(1)} kHz) stays under the ${NYQUIST / 1000} kHz Nyquist limit.`}
        </Text>
      </View>

      <View style={{ gap: 6 }}>
        <Text style={styles.sectionHead}>THE VOICE</Text>
        {/* AUDIO — engine-gated ≥ v7, honest below. The header ▶ starts/stops;
            STRIKE on the dock is the secondary retrigger. */}
        {engineReady ? (
          fmReady ? (
            <>
              <Text style={styles.caption}>
                {env.decaySec > 0
                  ? `Each STRIKE restarts the index decay (time constant τ = ${env.decaySec} s): a bright attack that dulls to a pure tone, the FM ${envKey}. The header ▶ strikes once and ■ stops.`
                  : 'Sustained index: the controls change the voice while it plays, and index and ratio glide smoothly without clicks. The header ▶ starts the voice and ■ stops it; STRIKE starts it again.'}{' '}
                Output {GEN_LEVEL_DB} dBFS · uncalibrated.
              </Text>
              {genError ? <Text style={styles.error}>{genError}</Text> : null}
            </>
          ) : (
            <Text style={styles.caption}>
              {__DEV__
                ? 'FM audio needs the v7 engine build — this dev client predates it. The sideband graph and lessons are fully functional; install the v7 build to hear the voice.'
                : 'This version of the app cannot play the FM voice yet. The sideband graph and lessons work fully.'}
            </Text>
          )
        ) : null}
      </View>

{/* Retrieval (learning pass 2026-08-31) — NEW COPY, owner review. */}
      <CheckQuestion
        spec={{
          question: 'You want a bell sound: metallic, and not quite in tune with itself. Which ratio should you choose?',
          options: [
            'An irrational ratio like 1.41 (√2)',
            'An integer ratio like 1 or 2',
            'The highest ratio available',
          ],
          correctIdx: 0,
          // Checker C2 (2026-11-14): a reason per wrong option, by authored index; never the answer.
          why: {
            1: 'Whole-number ratios put the sidebands on a harmonic series, so the tone keeps a clear pitch. Compare RATIO 1 with 1.41 ✳.',
            2: 'A high ratio spreads the sticks wide, but a whole number still lands them in tune. Watch where the sticks land.',
          },
          reveal:
            'Integer ratios — and simple fractions like 0.5 or 3.5 — drop the sidebands ON a harmonic series, so the tone keeps a pitch. An irrational ratio like √2 drops them BETWEEN the harmonics: nothing lines up, and that is what makes the sound bell-like.',
          wrongHint: 'Compare RATIO 1 with 1.41 ✳ and watch where the sticks land.',
        }}
      />
      <CheckQuestion
        spec={{
          question: 'The sidebands sit at equal spacing around the carrier. What sets that spacing?',
          options: ['The modulator frequency', 'The index', 'The carrier frequency'],
          correctIdx: 0,
          // Checker C2 (2026-11-14): a reason per wrong option, by authored index; never the answer.
          why: {
            1: 'Ride the INDEX fader: the sticks multiply but never move. INDEX sets how many, not where.',
            2: 'The carrier is the center the sidebands sit around, not the gap between them. Change RATIO and watch the gaps.',
          },
          reveal:
            'Sidebands land at fc ± k·fm — the MODULATOR\u2019s frequency is the step size. The index decides how MANY are audible (how far the energy spreads), not where they sit.',
          wrongHint: 'Ride the INDEX fader: the sticks multiply but never move.',
        }}
      />

      <GuidedLessonSheet
        visible={lessonOpen}
        lesson={getLabLesson('fm')}
        controlKey={lessonKey}
        onClose={() => setLessonOpen(false)}
      />
    </LabShell>
  );
}

// ─────────────────────────────────────────────────────────────────────────────

const PAD = 14;
const FC_TAG_MIN_X = 20; // half of the "fc 110" tag's width at 11 pt mono
// Color-key strip inside the glass, under the plot. Two lines (bug hunt
// 2026-09-30): the key wraps on every phone glass, and at 18 the fixed-height
// glass clipped line two — "red dashed = ALIASED past Nyquist".
const LEGEND_H = 36; // two lines of the 11.5-pt key (art grading 2026-10-16: 10.5 read too small)

/** The sticks at this carrier: |J_k(I)| at fc ± k·fm, k = 0..K where K covers
 *  Carson + 2. Folds (negative frequencies / above-Nyquist) keep their folded
 *  position and say so, so the graph can draw them dashed. */
function sidebandSticks(fc: number, fm: number, index: number) {
  const K = Math.min(24, Math.ceil(index + 2) + 2);
  // 'reflect' = negative-frequency reflection (normal FM math, harmless);
  // 'alias' = folded past Nyquist (a genuine digital fault). They were one
  // red flag before — an alarm state at safe defaults (fix 2026-08-31).
  const out: { f: number; a: number; fold: 'none' | 'reflect' | 'alias' }[] = [];
  for (let k = 0; k <= K; k++) {
    const a = Math.abs(besselJ(k, index));
    if (a < 0.004) continue;
    const push = (f: number) => {
      let fold: 'none' | 'reflect' | 'alias' = 'none';
      let ff = f;
      if (ff < 0) {
        ff = -ff;
        fold = 'reflect';
      }
      if (ff > NYQUIST) {
        ff = 2 * NYQUIST - ff;
        fold = 'alias';
      }
      if (ff < 0) return; // double-fold — out of teaching range
      // A sideband landing on 0 Hz (RATIO 1, k = 1; RATIO 0.5, k = 2) is a
      // steady offset, not a sound: nothing is heard there, so no stick is
      // drawn (owner ruling 2026-12-02, labsSound [LEAD]).
      if (ff < 0.5) return;
      out.push({ f: ff, a, fold });
    };
    push(fc + k * fm);
    if (k > 0) push(fc - k * fm);
  }
  return out;
}

/** The sideband stick spectrum, honest about aliasing rather than hiding it.
 *  Sized by the stage glass (w × h) — never self-measured on the stage. */
function SidebandGraph({ fc, fm, index, inharmonic, w, h }: { fc: number; fm: number; index: number; inharmonic: boolean; w: number; h: number }) {
  // FULL SCREEN (2026-09-30, D35 "everything zooms"): the graph is authored
  // in GLASS pixels and painted through a viewBox of (w ÷ ts) × (gh ÷ ts), so
  // the sticks, baseline, pads and the two SVG labels are all × the step; the
  // RN legend under it multiplies its own font and strip height. ts = 1 on the
  // glass, so the glass picture is unchanged.
  const ts = useStageTextScale();
  const gh = h - LEGEND_H * ts;
  const lw = w / ts; // logical (glass-pixel) width
  const lgh = gh / ts; // logical graph height

  const sticks = useMemo(() => sidebandSticks(fc, fm, index), [fc, fm, index]);

  // X axis: ONE fixed axis for every FC, RATIO and INDEX (owner 2026-11-25,
  // fix-first 15; the mapping and why are in fmGrid.ts `fmAxisFrac`). Linear
  // 0–5 kHz over most of the glass (linear is the honest picture of equal
  // ±k·fm spacing, WHICH IS the lesson), then 5 kHz–Nyquist squeezed into the
  // last strip so the extreme settings' sidebands and fold-backs stay drawn.
  // Riding INDEX adds sticks where they belong; RATIO changes the gaps in
  // proportion; FC moves every stick (fm is fc × ratio).
  const ratio = fm / fc;
  const plotW = lw - 2 * PAD;
  const xOf = (f: number) => PAD + fmAxisFrac(f, NYQUIST) * plotW;
  const xKnee = xOf(FM_AXIS_KNEE_HZ);

  // A real frequency axis (art grading 2026-10-16: only "fc" and the right
  // end were labelled): round 1 kHz ticks across the linear part, in Hz, and
  // the Nyquist end of the squeezed strip.
  const ticks: number[] = [];
  for (let f = 0; f <= FM_AXIS_KNEE_HZ; f += 1000) ticks.push(f);
  const base = lgh - 24; // baseline y
  const ampH = lgh - 54; // |J| = 1 height
  // FM-03 (owner 2026-11-15, "build waves 1 thru 3"): faint lines at the in-tune spots (fmGrid.ts).
  // Sticks ON them = a clear note; sticks BETWEEN them = a bell. Hidden when too dense to read.
  // Drawn over the linear part only (in the squeezed strip they would be a grey wash).
  const noteLines = fmNoteGrid(fmNoteStep(fc, ratio, inharmonic), FM_AXIS_KNEE_HZ, (plotW * FM_AXIS_KNEE_FRAC) / FM_AXIS_KNEE_HZ);

  return (
    <View style={{ width: w, height: h }}>
      <Svg accessibilityElementsHidden importantForAccessibility="no-hide-descendants" width={w} height={gh} viewBox={`0 0 ${lw} ${lgh}`}>
        <Rect x={0} y={0} width={lw} height={lgh} fill="#0c0c0f" />
        {noteLines.map((f) => (
          <Line key={`n${f}`} x1={xOf(f)} y1={base} x2={xOf(f)} y2={base - ampH} stroke="#2b2d3a" strokeWidth={1} />
        ))}
        {/* Amplitude guides: |J| = 1 and 0.5 (the stick heights are exact
            Bessel magnitudes, so the scale is real). */}
        {[1, 0.5].map((a) => (
          <Fragment key={`g${a}`}>
            <Line x1={PAD} y1={base - a * ampH} x2={lw - PAD} y2={base - a * ampH} stroke="#23242c" strokeWidth={1} strokeDasharray="2 4" />
            <SvgText x={lw - PAD} y={base - a * ampH - 3} fill="#7a7a86" fontSize={10.5} fontFamily={fonts.mono} textAnchor="end">
              {a === 1 ? '|J| 1' : '0.5'}
            </SvgText>
          </Fragment>
        ))}
        {/* Baseline + frequency ticks: solid over the linear 0–5 kHz part,
            dashed over the squeezed 5 kHz–Nyquist strip (fmAxisFrac). */}
        <Line x1={PAD} y1={base} x2={xKnee} y2={base} stroke="#3a3b46" strokeWidth={1.5} />
        <Line x1={xKnee} y1={base} x2={lw - PAD} y2={base} stroke="#3a3b46" strokeWidth={1.5} strokeDasharray="2 3" />
        {ticks.map((f) => (
          <Line key={`t${f}`} x1={xOf(f)} y1={base} x2={xOf(f)} y2={base + 4} stroke="#55566a" strokeWidth={1} />
        ))}
        {/* The Nyquist end of the squeezed strip: its tick. */}
        <Line x1={lw - PAD} y1={base} x2={lw - PAD} y2={base + 4} stroke="#55566a" strokeWidth={1} />
        {/* The axis numbers (fmGrid.ts `fmAxisLabels`): "0 Hz" at the left, 1k…5k on
            their ticks, "24k" anchored at its own tick (owner 2026-11-25, round 2). */}
        {fmAxisLabels(PAD, plotW, NYQUIST).map((l) => (
          <SvgText key={`l${l.text}`} x={l.x} y={base + 16} fill="#9a9aa6" fontSize={11} fontFamily={fonts.mono} textAnchor={l.anchor}>
            {l.text}
          </SvgText>
        ))}
        {sticks.map((s, i) => {
          // The squeezed strip skips hair-thin stubs (fmStickShown, |J| < 0.01 above 5 kHz).
          if (!fmStickShown(s.f, s.a)) return null;
          const x = xOf(s.f);
          const sh = s.a * ampH;
          // Folded sticks never wear carrier green (QA night 2026-09-01):
          // a reflect landing exactly on fc contradicted the legend.
          const isCarrier = s.fold === 'none' && Math.abs(s.f - fc) < 1e-6;
          const col = s.fold === 'alias' ? '#ff6b5e' : isCarrier ? '#5bff85' : colors.amber;
          return (
            <Fragment key={i}>
              <Line
                x1={x}
                y1={base}
                x2={x}
                y2={base - sh}
                stroke={col}
                strokeWidth={isCarrier ? 3 : 2}
                strokeDasharray={s.fold !== 'none' ? '3 3' : undefined}
                opacity={s.fold === 'reflect' ? 0.55 : 1}
              />
              {/* the stick's head: where its amplitude reads (true components
                  only — a folded copy stays a plain dashed line, so where it
                  lands on top of another stick it does not add a second dot) */}
              {s.fold === 'none' ? <Circle cx={x} cy={base - sh} r={2.6} fill={col} /> : null}
            </Fragment>
          );
        })}
        {/* fc tag rides above the carrier stick (green, like the stick). */}
        {(() => {
          // A low carrier on a wide axis sits on the left edge; the tag stays whole.
          const tagX = Math.max(FC_TAG_MIN_X, xOf(fc));
          // Above the TALLEST thing under the tag: a reflected sideband can land
          // on fc, and a low carrier's sidebands crowd in beside it.
          const top = Math.max(0, ...sticks.filter((s) => Math.abs(xOf(s.f) - tagX) <= FC_TAG_MIN_X + 3).map((s) => s.a));
          const y = base - top * ampH - 8;
          return (
            <SvgText x={tagX} y={Math.max(12, y)} fill="#5bff85" fontSize={11} fontFamily={fonts.mono} textAnchor="middle">
              {`fc ${fc}`}
            </SvgText>
          );
        })()}
      </Svg>
      {/* No numberOfLines (2026-09-11 layout pass): this is a 106-character
          sentence — ~530px of 10.5px Barlow in a ~328px card, so a one-line
          clamp cut it at roughly "dim dashed = re…" and the reader never saw
          "red dashed = ALIASED past Nyquist", the only thing that explains the
          red trace. It was truncating at the DESIGN text size, not just a
          large one. It wraps now. */}
      <Text style={[styles.legend, ts !== 1 ? { fontSize: 11.5 * ts, lineHeight: 15 * ts, paddingTop: 2 * ts } : null]}>
        {/* FM-01 + FM-03 (owner 2026-11-15, "build waves 1 thru 3"): the key in plain words; the
            rare dim-dashed and red-dashed sticks are explained in the ⓘ lesson. */}
        {'green = the note · amber = new tones FM adds\nfaint lines = in-tune spots for a clear note'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionHead: { fontFamily: fonts.oswaldSemiBold, fontSize: 12.5, letterSpacing: 1.5, color: colors.amber },
  caption: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17, color: colors.textSub },
  advisory: { fontFamily: fonts.barlowMedium, fontSize: 12, lineHeight: 16, color: colors.amber },
  error: { fontFamily: fonts.barlowRegular, fontSize: 12.5, color: '#ff6b5e' },
  legend: { fontFamily: fonts.barlowRegular, fontSize: 11.5, lineHeight: 15, color: colors.textSub, textAlign: 'center', paddingTop: 2 },
});
