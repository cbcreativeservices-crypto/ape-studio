/**
 * Grounding & Electrical Fundamentals — Lesson 10's LISTEN player (Phase 5,
 * owner "Start Phase 5", 2026-11-29). The ONLY sound in the lab.
 *
 * The house pattern for an in-app-made clip (Ear Training → Drum Tuning,
 * drumtuning/useDrumPlayback.ts): a synthesized buffer (audio/humExamples.ts)
 * is encoded to a WAV (earPlayer.bufToWavFile) and played through expo-audio.
 *
 *   • NOTHING PLAYS UNTIL A PRESS. `play` is called only from the LISTEN key;
 *     the page never calls it from an effect, and a SOUND / REGION / A-B
 *     change only ever STOPS (Lesson10Page).
 *   • THE GATE FIRST. requestAudioOutput() before every start (muted by
 *     default; the 5-second hold). Declined → nothing plays and `declined`
 *     is set, so the page can say, in one line, that the symptom and the
 *     spectrum carry the same information. Never a lock on progress.
 *   • THE FENCE. The WAV write + player load runs as startFenced's `start`,
 *     so a mute, a stop, a newer press, a blur or a stop-all inside it means
 *     nothing sounds.
 *   • THE CEILING. applyCeiling on the one player (−12 dB, and the safety
 *     registry, so shake-to-mute and leaving the app stop it); its measured
 *     level is handed to the exposure monitor (setFilePlayerLevel).
 *   • STOPS on the LISTEN key, on a new start, on any control change, when
 *     the page closes (useStopOnClose, the house rule; a press never starts
 *     while the screen is out of focus), and when sound is silenced
 *     app-wide (useStopWhenSilenced: mute, idle lock, leaving the app, a lost
 *     headphone route). The example also ends by itself after EXAMPLE_S.
 *   • A STOP FADES (owner answer D4, 2026-12-15): the LISTEN key's second
 *     tap and a SOUND / REGION / A-B change fade the example out over about
 *     30 ms, then pause it (audio/stopFade.ts), so the stop makes no click.
 *     A new start and the close end a fade in flight at once; a safety stop
 *     (shake, mute, idle lock, leaving the app) is never slowed by it.
 *   • CACHE. One encoded WAV per example key, written on first use and freed
 *     when the page closes.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import * as FileSystem from 'expo-file-system/legacy';
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { useAudioOutputGate } from '../../../../features/audio/AudioOutputGate';
import { startFenced } from '../../../../features/audio/startFenced';
import { applyCeiling } from '../../../../features/audio/outputCeiling';
import { measuredClipLevelDb, setFilePlayerLevel, unregisterFilePlayer } from '../../../../features/audio/filePlayers';
import { useStopOnClose } from '../../../../features/audio/useStopOnBlur';
import { useStopWhenSilenced } from '../../../../features/audio/useStopWhenSilenced';
import { bufToWavFile } from '../../../../features/ear/earPlayer';
import { runSoon } from '../../../../lib/afterInteractions';
import type { AB, Region, SoundId } from '../engine/hum';
import { clearHumExamples, exampleKey, humExample } from './humExamples';
import { createStoppableWait, type StoppableWait } from './stoppableWait';
import { createStopFade, type StopFade } from './stopFade';

export type HumPlayback = {
  /** The example is sounding. */
  playing: boolean;
  /** A press is loading its example (after the gate said yes). */
  pending: boolean;
  /** The last press was refused by the audio gate (sound stays off). */
  declined: boolean;
  /** The last press could not load its example (a file or player error). */
  failed: boolean;
  /** Play the example for this state. Resolves true only when it sounds. */
  play: (sound: SoundId, region: Region, ab: AB) => Promise<boolean>;
  stop: () => void;
};

type Clip = { uri: string; level: number };

const isWeb = Platform.OS === 'web';

async function freeUri(uri: string): Promise<void> {
  if (isWeb) {
    try {
      URL.revokeObjectURL(uri);
    } catch {}
    return;
  }
  await FileSystem.deleteAsync(uri, { idempotent: true }).catch(() => {});
}

/** Play in silent mode too: an example the learner pressed for is content.
 *  Re-asserted on every start; waited for once per app run, never longer
 *  than 1.5 s (earPlayer.settleMode's rule). */
let modeAsked = false;
async function settleMode(): Promise<void> {
  const mode = setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  if (modeAsked) return;
  modeAsked = true;
  let t: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([mode, new Promise<void>((r) => (t = setTimeout(r, 1500)))]);
  if (t !== undefined) clearTimeout(t);
}

/** Back to the start, and WAITED for (audit G-C-006, 2026-12-14): play()
 *  right after an un-awaited seek could sound the old position for a moment.
 *  Never longer than SEEK_WAIT_MS, so a seek that does not settle cannot hold
 *  LISTEN; a released player is left alone. */
const SEEK_WAIT_MS = 400;
async function seekToStart(p: AudioPlayer): Promise<void> {
  let t: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([Promise.resolve(p.seekTo(0)).catch(() => {}), new Promise<void>((r) => (t = setTimeout(r, SEEK_WAIT_MS)))]);
  } catch {
    /* released */
  }
  if (t !== undefined) clearTimeout(t);
}

export function useHumPlayer(): HumPlayback {
  const { requestAudioOutput } = useAudioOutputGate();
  const [playing, setPlaying] = useState(false);
  const [pending, setPending] = useState(false);
  const [declined, setDeclined] = useState(false);
  const [failed, setFailed] = useState(false);
  const playerRef = useRef<AudioPlayer | null>(null);
  const subRef = useRef<{ remove: () => void } | null>(null);
  const loadedRef = useRef<string | null>(null);
  const clipsRef = useRef(new Map<string, Promise<Clip>>());
  const aliveRef = useRef(true);
  const focusedRef = useRef(true);
  /** The newest press; a stop bumps it too, so an older press still in the
   *  gate or the load never sounds when it lands. */
  const tokRef = useRef(0);
  /** The wait for a clip that is still being made. A stop, a newer press and the close end it at once, so
   *  a stopped press returns and frees LISTEN's latch (pass-1 redo, G-CODE-003: a third quick tap did
   *  nothing while the first clip was written). The clip itself keeps being written and stays cached. */
  const clipWaitRef = useRef<StoppableWait | null>(null);
  if (clipWaitRef.current == null) clipWaitRef.current = createStoppableWait();
  const clipWait = clipWaitRef.current;
  /** The fade of a stop (owner answer D4, 2026-12-15): about 30 ms, then the pause (audio/stopFade.ts). */
  const stopFadeRef = useRef<StopFade | null>(null);
  if (stopFadeRef.current == null) stopFadeRef.current = createStopFade();
  const stopFade = stopFadeRef.current;

  useFocusEffect(
    useCallback(() => {
      focusedRef.current = true;
      return () => {
        focusedRef.current = false;
      };
    }, []),
  );

  /** The encoded WAV for a key, written once and kept until the page closes. */
  const clipFor = useCallback((key: string, make: () => Float32Array): Promise<Clip> => {
    let c = clipsRef.current.get(key);
    if (!c) {
      c = (async () => {
        await new Promise<void>((r) => runSoon(r)); // off the tap's frame
        const buf = make();
        const uri = await bufToWavFile(buf);
        if (!aliveRef.current) {
          await freeUri(uri);
          throw new Error('closed');
        }
        return { uri, level: measuredClipLevelDb([buf]) };
      })();
      clipsRef.current.set(key, c);
      // A failed write is not cached: the next press tries again.
      c.catch(() => {
        if (clipsRef.current.get(key) === c) clipsRef.current.delete(key);
      });
    }
    return c;
  }, []);

  const ensurePlayer = useCallback((uri: string): AudioPlayer => {
    let p = playerRef.current;
    if (!p) {
      p = createAudioPlayer({ uri });
      // The hard output ceiling + the safety registry (shake-to-mute,
      // leaving the app): expo-audio would otherwise play at full volume.
      applyCeiling(p);
      playerRef.current = p;
      try {
        subRef.current = p.addListener('playbackStatusUpdate', (st: { didJustFinish?: boolean }) => {
          if (st?.didJustFinish && aliveRef.current) setPlaying(false);
        });
      } catch {
        /* an older expo-audio without the event: LISTEN stays on until tapped */
      }
    }
    return p;
  }, []);

  const stop = useCallback(() => {
    tokRef.current++;
    clipWait.cancel();
    // A stop fades the example out, then pauses it: no click (D4). Not sounding = paused at once.
    stopFade.stop(playerRef.current);
    setPending(false);
    setPlaying(false);
    // A stop (a SOUND / REGION / A-B change, a second tap) also takes down the "could not play" and "sound is
    // off" lines: they were about the example that was asked for before (audit pass 2, G2-042).
    setDeclined(false);
    setFailed(false);
  }, [clipWait, stopFade]);

  const play = useCallback(
    (sound: SoundId, region: Region, ab: AB): Promise<boolean> => {
      // A new start stops the one before it. A fade-out still in flight ends first (paused, level back), so its
      // last step can never pause this start (D4).
      stopFade.end();
      try {
        playerRef.current?.pause();
      } catch {}
      setPlaying(false);
      const t = ++tokRef.current;
      clipWait.cancel();
      const current = () => aliveRef.current && focusedRef.current && t === tokRef.current;
      setDeclined(false);
      setFailed(false);
      return (async () => {
        const granted = await requestAudioOutput();
        if (!current()) return false;
        if (!granted) {
          setDeclined(true);
          setPending(false);
          return false;
        }
        setPending(true);
        const key = exampleKey(sound, region, ab);
        const fenced = await startFenced({
          start: async () => {
            // The page may have closed (or a newer press landed) while the
            // gate or the audio notice was up: never make a player then
            // (audit G-C-004: it was made after the close cleanup had run,
            // and nothing ever released it).
            if (!current()) throw new Error('superseded');
            await settleMode();
            // A stop that landed while the audio mode settled ends the press here, before the clip wait (checker CHK-2).
            if (!current()) throw new Error('superseded');
            // A stop ends this wait at once (the clip keeps being written for the next press).
            const clip = await clipWait.wait(clipFor(key, () => humExample(sound, region, ab)));
            if (!current()) throw new Error('superseded');
            const p = ensurePlayer(clip.uri);
            if (loadedRef.current !== key) {
              // A new source starts at 0 on its own.
              if (loadedRef.current !== null) p.replace({ uri: clip.uri });
              loadedRef.current = key;
              setFilePlayerLevel(p, clip.level);
            } else {
              // The same example again: back to the start BEFORE the fence
              // is read, so play() follows the fence with no wait between.
              await seekToStart(p);
            }
            return p;
          },
          // Loaded, not sounding yet: nothing to silence.
          stop: () => {},
          isCurrent: current,
        }).catch(() => {
          if (current()) setFailed(true);
          return null;
        });
        if (!current()) {
          // The lesson lost focus while the clip loaded (no newer press, no stop: those own `pending`). LISTEN
          // must not stay on with nothing playing (audit pass 2, G2-042).
          if (aliveRef.current && t === tokRef.current) setPending(false);
          return false;
        }
        setPending(false);
        if (!fenced || fenced.status !== 'started') return false;
        const p = fenced.value;
        p.play();
        setPlaying(true);
        return true;
      })().catch(() => false);
    },
    [requestAudioOutput, clipFor, ensurePlayer, clipWait, stopFade],
  );

  // Close: the player and every written file go.
  useEffect(() => {
    aliveRef.current = true;
    const clips = clipsRef.current;
    return () => {
      aliveRef.current = false;
      tokRef.current++;
      clipWait.cancel();
      stopFade.end(); // no fade outlives the page: paused now, level back, before the player is released
      subRef.current?.remove();
      subRef.current = null;
      const p = playerRef.current;
      playerRef.current = null;
      if (p) {
        try {
          p.pause();
        } catch {}
        unregisterFilePlayer(p);
        try {
          p.remove();
        } catch {}
      }
      loadedRef.current = null;
      for (const c of clips.values()) void c.then((clip) => freeUri(clip.uri)).catch(() => {});
      clips.clear();
      // The synthesized buffers go too (audit G-C-005): up to ~10 MB that
      // nothing reads once the page has closed.
      clearHumExamples();
    };
  }, [clipWait, stopFade]);

  useStopOnClose(stop);
  useStopWhenSilenced(playing || pending, stop);

  return useMemo(() => ({ playing, pending, declined, failed, play, stop }), [playing, pending, declined, failed, play, stop]);
}
