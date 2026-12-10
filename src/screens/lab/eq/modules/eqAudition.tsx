/**
 * eqAudition — HEAR the module's EQ curve on a live test signal (owner
 * 2026-08-10, EQ test-signal MVP). Routes the NATIVE generator through the
 * engine's FX EQ (engineVersion ≥ 6 · FX.eq · Effects.hpp kMaxBands = 6) and
 * keeps the bands live-synced to the module's curve while it plays — so a
 * boost/cut you drag is a boost/cut you hear, on the same math the effect
 * labs use.
 *
 * FxLabScreen idiom throughout: request the audio-output gate, genSet with the
 * −20 dBFS house level (core keeps the −12 hard cap + route-aware protection),
 * push band params THEN enable, generation-guarded start, genStop + fxReset on
 * stop, teardown on blur, activity keepalive for Low-Light suppression.
 *
 * On a build without the FX engine, `eqAuditionAvailable()` is false and
 * <EqAuditionBar/> renders NOTHING — callers keep their existing visual-only
 * notes (present-tense honesty; the bar simply exists when the build can hear).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { ApeDsp, AUDIO_UNAVAILABLE_MESSAGE, EQ_BAND_TYPES, FX, FX_PARAM, GEN_MODES, type GenParams } from '../../../../../modules/ape-dsp';
import { GEN_STEREO_OFF } from '../../fxStereoNeutral';
import { useAudioOutputGate } from '../../../../features/audio/AudioOutputGate';
import { noteAudioActivity } from '../../../../features/audio/audioOutputStore';
import { startFenced } from '../../../../features/audio/startFenced';
import { noteLabSoundStopped } from '../../../../features/audio/labOutputOwner';
import type { EqBandSpec } from '../../../../features/lab/fxViz';
import { colors, fonts } from '../../../../theme/tokens';
import { MiniBtn } from './eqBits';
import { NeedsSoundTag } from '../../rack/silentPath';
import { useStopOnAudioMute } from '../../../../features/audio/useStopOnAudioMute';
import { useStopWhenSilenced } from '../../../../features/audio/useStopWhenSilenced';
import { useStopOnClose } from '../../../../features/audio/useStopOnBlur';

const GEN_LEVEL_DB = -20; // house default; the core enforces the −12 dBFS cap
const ACTIVITY_MS = 500;
const MAX_BANDS = 6; // Effects.hpp kMaxBands — keep in lockstep

/** True when THIS build can play the EQ audibly (native FX engine present). */
export function eqAuditionAvailable(): boolean {
  return ApeDsp.isAvailable() && ApeDsp.fxAvailable();
}

/** Push up to 6 bands into the native EQ; unused slots go to `off`. Enable LAST
 *  (targets-first, the FxLabScreen rule). */
function pushBands(bands: EqBandSpec[]) {
  for (let i = 0; i < MAX_BANDS; i++) {
    const b = bands[i];
    ApeDsp.fxSet(FX.eq, FX_PARAM.eqBand(i, 'type'), b ? EQ_BAND_TYPES[b.type] : EQ_BAND_TYPES.off);
    if (b) {
      ApeDsp.fxSet(FX.eq, FX_PARAM.eqBand(i, 'freq'), b.freq);
      ApeDsp.fxSet(FX.eq, FX_PARAM.eqBand(i, 'q'), b.q);
      ApeDsp.fxSet(FX.eq, FX_PARAM.eqBand(i, 'gain'), b.gainDb);
    }
  }
  ApeDsp.fxSet(FX.eq, FX_PARAM.enabled, 1);
}

type SourceKey = 'pink' | 'sweep';
const SOURCES: { key: SourceKey; label: string; gen: GenParams }[] = [
  { key: 'pink', label: 'PINK NOISE', gen: { mode: GEN_MODES.pink } },
  {
    key: 'sweep',
    label: 'SWEEP',
    gen: { mode: GEN_MODES.sweepLog, sweep: { startHz: 40, endHz: 16000, seconds: 8, repeat: true } },
  },
];

/**
 * The one-row "hear it" bar: source chips + START/STOP. Drop it under a
 * module's controls and pass the CURRENT curve — band changes push live while
 * playing. Renders nothing when the build can't do audio.
 */
export function EqAuditionBar({ bands }: { bands: EqBandSpec[] }) {
  const available = eqAuditionAvailable();
  const { requestAudioOutput } = useAudioOutputGate();
  const [running, setRunning] = useState(false);
  // Something else can silence this lab — backgrounding, shake-to-mute, the
  // idle auto-mute. Without this the transport stayed lit over silence.
  useStopOnAudioMute(setRunning);

  const [source, setSource] = useState<SourceKey>('pink');
  // The chip the learner picked LAST, read by start() at the engine write
  // (bug pass 2 2026-09-30): a chip tapped while ▶ was still starting only
  // set state — `running` was false, so nothing was pushed — and the old
  // source played under the new chip.
  const sourceRef = useRef<SourceKey>('pink');
  const [error, setError] = useState('');
  const genRef = useRef(0);
  // Generation of the last stop(): a superseded start may only silence the
  // generator when a stop() came after it — never when the newer thing is a
  // second ▶ (double-tap), whose genStart that genStop would land after.
  const stopGenRef = useRef(0);

  const stop = useCallback(() => {
    stopGenRef.current = ++genRef.current;
    noteLabSoundStopped(); // a headphone restart waiting on the route never undoes this ■
    void ApeDsp.genStop();
    ApeDsp.fxReset(); // leave NOTHING armed for the next lab (FxLab rule)
    setRunning(false);
  }, []);
  // Shake-to-mute (and the idle/background lock) silences the voices from
  // outside this screen; without this the transport would keep saying it is
  // playing. See useStopWhenSilenced.
  useStopWhenSilenced(running, stop);

  const start = useCallback(
    async (_srcKey: SourceKey) => {
      if (!available) return;
      const gen = ++genRef.current;
      const ok = await requestAudioOutput();
      if (!ok || gen !== genRef.current) return;
      setError('');
      const srcOf = (k: SourceKey) => SOURCES.find((s) => s.key === k)!;
      const src = srcOf(sourceRef.current); // the latest chip, not the tap-time one
      ApeDsp.genSet(GEN_STEREO_OFF); // D41: a plain mono voice, whatever an earlier lab left (owner ruling 2026-12-02)
      ApeDsp.genSet({ levelDb: GEN_LEVEL_DB, ...src.gen });
      pushBands(bands);
      try {
        // The fence (startFenced): a mute, a stop, or a stop-all that lands
        // while the native start is in flight wins — this start never sounds on.
        const fenced = await startFenced({
          start: () => ApeDsp.genStart(),
          // Superseded: only while that stop() is still the latest act (bug
          // pass 3): ▶ ■ ▶ inside one native start must not silence the third ▶.
          stop: (_s, why) => {
            if (why === 'superseded' && stopGenRef.current !== genRef.current) return;
            void ApeDsp.genStop();
            ApeDsp.fxReset();
          },
          isCurrent: () => gen === genRef.current,
        });
        if (fenced.status !== 'started') return;
        if (sourceRef.current !== src.key) ApeDsp.genSet({ levelDb: GEN_LEVEL_DB, ...srcOf(sourceRef.current).gen });
        setRunning(true);
        noteAudioActivity();
      } catch (e) {
        if (gen === genRef.current) setError(AUDIO_UNAVAILABLE_MESSAGE);
        ApeDsp.fxReset();
      }
    },
    [available, requestAudioOutput, bands],
  );

  // Live-sync: while playing, every curve change lands in the native EQ.
  useEffect(() => {
    if (running && available) pushBands(bands);
  }, [bands, running, available]);

  // Close: never leave a test signal running once the lab is gone (owner 2026-09-29: keeps playing under other screens; a sound lab brought to the front stops it).
  useStopOnClose(stop); // on CLOSE, not blur - keeps playing under other screens (owner 2026-09-29, useStopOnBlur.ts)
  useEffect(() => {
    if (!running) return;
    const id = setInterval(noteAudioActivity, ACTIVITY_MS);
    return () => clearInterval(id);
  }, [running]);

  if (!available) return null;
  return (
    <View style={styles.bar}>
      <Text style={styles.head}>HEAR IT</Text>
      {/* Listening only (phase 2, S3): the task above is done on the graph;
          this bar is the one part that needs sound. */}
      <NeedsSoundTag />
      {SOURCES.map((s) => (
        <MiniBtn
          key={s.key}
          label={s.label}
          active={source === s.key}
          onPress={() => {
            sourceRef.current = s.key;
            setSource(s.key);
            // Switch the signal IN PLACE while playing (the FX lab's
            // pickSource idiom) — it used to stop and restart, flashing ▶ and
            // re-asking the gate on every A/B (owner 2026-09-29: ▶ stays armed).
            if (running) {
              ApeDsp.genSet({ levelDb: GEN_LEVEL_DB, ...s.gen });
              noteAudioActivity();
            }
          }}
        />
      ))}
      <View style={{ flex: 1 }} />
      <MiniBtn label={running ? '■ STOP' : '▶ PLAY'} active={running} onPress={() => (running ? stop() : void start(source))} />
      {error ? <Text style={styles.err}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  head: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 1.4, color: colors.green },
  err: { fontFamily: fonts.barlowRegular, fontSize: 12, color: '#ff5a48' },
});
