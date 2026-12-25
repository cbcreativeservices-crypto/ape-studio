/**
 * Mixing lab — shared page kit (owner GO 2026-09-11). COPY IS NEW — owner
 * ratification pending; copy sheet: docs/APE_MIXING_LAB_COPY_2026_09_11.md.
 *
 * Machinery shared by both mixing labs:
 *  • MixMantra — the central lesson, repeated deliberately.
 *  • useVisitGoals / GoalChips — the patchbay latched-goals pattern.
 *  • useMixPlayback — decide → RENDER (real DSP, off the tap) → listen. Wraps
 *    the ear-lab player; renders are async with an honest RENDERING state,
 *    playback stops on unmount so page navigation never overlaps audio, and
 *    every play sits behind the app-wide audio output gate.
 *  • AbPlayer — level-matchable A/B comparisons (matched by measured RMS —
 *    never compare at different loudness).
 *  • MiniConsole — fader/pan/mute/Ø strips with stepper controls (44 pt,
 *    screen-reader adjustable; steppers, not drags — WCAG 2.5.7).
 */
import { useCallback, useEffect, useMemo, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { AccessibilityInfo, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { colors, fonts } from '../../../theme/tokens';
import { useAudioOutputGate } from '../../../features/audio/AudioOutputGate';
import { useStopWhenSilenced } from '../../../features/audio/useStopWhenSilenced';
import { useStopOnClose } from '../../../features/audio/useStopOnBlur';
import { armFence, startFenced } from '../../../features/audio/startFenced';
import { isAudioOutputEnabled } from '../../../features/audio/audioOutputStore';
import { navigationRef } from '../../../navigation/navigationRef';
import { EarClipPlayer } from '../../../features/ear/earPlayer';
import { AUDIO_UNAVAILABLE_MESSAGE } from '../../../../modules/ape-dsp';
import { Btn, Row, useMarkWhen } from '../tuning/components/primitives';
import { GearButton, GearFader, GearKnob, ScribbleStrip, StripFrame } from '../kit/gear';
import { createLaneFeed, type LaneFeed } from '../rack/laneFeed';
import { NOT_HEARD, SoundOffLine, useSoundOff } from '../rack/silentPath';
import type { PageCtx } from '../kit/PagedLab';
import { persistAllowed } from '../../../features/commercial/tier';
import { useTier } from '../../../features/commercial/useTier';
import { holdSessionWork, registerSessionCarry } from '../../../features/lab/sessionCarry';
import {
  FLAT,
  matchGainDb,
  soloActiveIn,
  renderMix,
  sessionStemsWarm,
  type MixSettings,
  type RenderedMix,
  type SharedVerb,
  type TrackSettings,
} from './audio/mixAudio.ts';
import { SESSION_TRACKS, type TrackId } from './engine/mixModel.ts';

/* ── the learner's focal-point decision (page 1 → reused later) ──────────── */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createLocalStore } from '../../../features/storage/localStore';
import { registerLocalStoreReset } from '../../../features/storage/localStoreRegistry';
import { armSaveFailureReport } from '../../../features/storage/saveFailureNotice';

const FOCAL_KEY = 'ape:mixing:focal';
/** The ledger keys for the two commitments (features/lab/sessionCarry). */
const FOCAL_CARRY = 'mixing:focal';
const PRIORITIES_CARRY = 'mixing:priorities';
let focalCurrent: string | null = null;
/** Chosen in THIS app run (never read from storage) — what a guest sees. */
let focalSession: string | null = null;
const focalListeners = new Set<() => void>();
/** Set by a choice or an account wipe (full run 2, 2026-10-01): the
 *  import-time read below then lost the race and must not land. It wrote a
 *  previous account's stored choice back over resetMixingCommitments(), or
 *  an older stored choice over one just made. */
let focalTouched = false;
/** The read THREW (wave 2, 2026-10-02): the stored choice is unknown, not
 *  "none" — the next screen that shows it reads again. Nothing is written
 *  from it: the focal point is ONE value, written only as the learner's own
 *  new choice (a deliberate replacement), so a failed read has no copy to
 *  write over. */
let focalUnreadable = false;
// A MODULE-LEVEL read: it runs at import time, so a rejection here has no
// component to surface in and becomes a bare unhandled rejection at startup.
// Failing it just leaves the default (and the flag above).
function readFocal(): void {
  focalUnreadable = false;
  void AsyncStorage.getItem(FOCAL_KEY)
    .then((v) => {
      if (v != null && !focalTouched) {
        focalCurrent = v;
        focalListeners.forEach((l) => l());
      }
    })
    .catch(() => {
      focalUnreadable = true;
    });
}
readFocal();

/** The song's declared focal point — a COMMITMENT, not a correct answer.
 *  Persisted so later pages (static-mix anchor) can honour it. */
/**
 * Forget both Mixing-lab commitments — the account-wipe entry point.
 *
 * `focalCurrent` and the priorities list are the LEARNER'S OWN decisions: the
 * focal point they chose on page 1 and the mix priorities they committed to on
 * page 2, both echoed back to them later in the lab as "what you said". They
 * are module-level, so the stored keys were swept on an account change and the
 * values were not — and the next person was shown a stranger's answers as their
 * own (2026-09-17, caught by the registry test rather than by eye).
 */
export function resetMixingCommitments(): void {
  focalTouched = true;
  focalUnreadable = false;
  focalCurrent = null;
  focalSession = null;
  prioritiesSession = null;
  // A new generation: a read or write in flight for the departing account
  // lands nowhere (the shared store also registers this with the wipe).
  prioritiesStore.reset();
  focalListeners.forEach((l) => l());
  prioritiesListeners.forEach((l) => l());
}

export function useFocalChoice(): [string | null, (id: string) => void] {
  const [, force] = useState(0);
  // HOUSE GUEST RULE (bug hunt 2026-09-30 pass 2): kit/PagedLab saves no
  // page progress for a signed-out guest (its end screen: "nothing here is
  // saved"), but this commitment was written and came back on the next open.
  // A guest's choice now lives in memory for the session only.
  //
  // TRI-STATE (pattern hunt wave 3, 2026-10-02; closer A5): `guestRef` means
  // SESSION ONLY — a known guest, a members-only preview, or the tier NOT
  // KNOWN YET. The two-state guest reading (useLabEndGuest) was false in that
  // window, so a tap before the first entitlement read landed wrote a guest's choice to
  // the device (and a toggle below edited the stored priorities). A choice
  // made while blocked is HELD by the shared ledger instead, and written to
  // the account it turns out to belong to — the signed-in learner whose read
  // was slow straight away, a guest at sign-in. A preview holds nothing.
  const guestRef = useRef(false);
  guestRef.current = !persistAllowed(useTier());
  useEffect(() => {
    const l = () => force((n) => n + 1);
    focalListeners.add(l);
    if (focalUnreadable && !focalTouched) readFocal(); // the boot read failed: try again
    return () => {
      focalListeners.delete(l);
    };
  }, []);
  const set = useCallback((id: string) => {
    focalTouched = true;
    focalCurrent = id;
    focalSession = id;
    focalListeners.forEach((l) => l());
    // The learner's pick, refused by the device: told (owner 2026-10-03).
    if (!guestRef.current) void AsyncStorage.setItem(FOCAL_KEY, id).catch(armSaveFailureReport());
    else holdSessionWork<string>(FOCAL_CARRY, () => id);
  }, []);
  // ...and nothing is RESTORED for a guest either (bug pass 3, 2026-09-30):
  // the import-time read above restored the stored choice for everyone, so a
  // signed-out device showed the previous account's focal point as "what you
  // said". A guest sees only what they chose this session. The tier reads
  // 'unknown' until `resolved`, so a signed-in learner sees their stored
  // choice as soon as the read lands, and a choice made meanwhile is theirs
  // on screen and held for them by the ledger.
  return [guestRef.current ? focalSession : focalCurrent, set];
}

/* ── the AML mix-priorities commitment (page 2 → echoed at the final) ────── */

const PRIORITIES_KEY = 'ape:mixing:priorities';
/** The stored list, on the shared safe store (pattern catalog 2026-10-02,
 *  wave 2). A toggle is an EDIT of the list, so it must land on the stored
 *  one: a read that THREW used to leave the list empty, and the next toggle
 *  saved a one-item list over the three priorities on the device; a toggle
 *  before the import-time read landed did the same. Now a failed read is
 *  never written over, a toggle is applied to the HYDRATED list (queued
 *  until the read lands), and a read or write in flight across the account
 *  wipe lands nowhere. */
const prioritiesStore = createLocalStore<readonly string[]>({
  key: PRIORITIES_KEY,
  empty: () => [],
  parse: (p) => {
    if (!Array.isArray(p)) throw new Error('not a priority list');
    return p.filter((x): x is string => typeof x === 'string');
  },
});
/** Committed in THIS app run (never read from storage) — what a guest sees. */
let prioritiesSession: string[] | null = null;
const prioritiesListeners = new Set<() => void>();
// Both commitments are registered with the account wipe the moment this module
// is first evaluated (perf start trim 2026-10-04) — placed after everything
// resetMixingCommitments touches. The wipe no longer imports this lab kit,
// which pulled the mixing engine into app start. A session that never opened
// a Mixing lab holds nothing here to reset (the import-time focal read runs on
// first open, after any wipe), and ape:mixing:focal / ape:mixing:priorities
// are taken by the wipe's ape:* sweep either way.
registerLocalStoreReset(resetMixingCommitments);

/** Pure: the list after toggling `id` — at most three. */
function togglePriority(base: readonly string[], id: string, add: boolean): string[] {
  if (!add) return base.filter((x) => x !== id);
  return base.includes(id) || base.length >= 3 ? [...base] : [...base, id];
}

/** The learner's three declared mix priorities — a commitment, not an answer. */
export function useMixPriorities(): [readonly string[], (id: string) => void] {
  const [, force] = useState(0);
  const stored = prioritiesStore.use();
  // HOUSE GUEST RULE — see useFocalChoice (session only while the tier is
  // a guest, a preview, or not known yet).
  const guestRef = useRef(false);
  guestRef.current = !persistAllowed(useTier());
  useEffect(() => {
    const l = () => force((n) => n + 1);
    prioritiesListeners.add(l);
    return () => {
      prioritiesListeners.delete(l);
    };
  }, []);
  const toggle = useCallback((id: string) => {
    if (guestRef.current) {
      // A guest edits their OWN session list, never the restored one, and
      // nothing is written.
      const base = prioritiesSession ?? [];
      prioritiesSession = togglePriority(base, id, !base.includes(id));
      prioritiesListeners.forEach((l) => l());
      // Held for the account this session turns out to belong to (a whole
      // session copy that started empty — only this session's toggles).
      holdSessionWork<readonly string[]>(PRIORITIES_CARRY, () => prioritiesSession ?? []);
      return;
    }
    // The intent comes from the list the learner SEES; the edit is applied to
    // the HYDRATED list.
    const add = !prioritiesStore.get().includes(id);
    void prioritiesStore.mutate((list) => togglePriority(list, id, add));
    prioritiesSession = [...prioritiesStore.get()];
    prioritiesListeners.forEach((l) => l());
  }, []);
  // Nothing restored for a guest (bug pass 3, 2026-09-30) — see useFocalChoice.
  return [guestRef.current ? (prioritiesSession ?? []) : stored, toggle];
}

/** Pure: the stored priorities plus a session's, stored first, at most three. */
export function mergeMixPriorities(stored: readonly string[], session: readonly string[]): string[] {
  const out = [...stored];
  for (const id of session) if (!out.includes(id) && out.length < 3) out.push(id);
  return out;
}

// The ledger's writers (wave 3, 2026-10-02): what was held while the tier
// was a guest or unknown is written to the account the ledger names — after
// its wipe, which emptied this module's memory, so the memory is refilled too.
registerSessionCarry<string>(FOCAL_CARRY, async (id) => {
  const reportRefused = armSaveFailureReport();
  try {
    await AsyncStorage.setItem(FOCAL_KEY, id);
  } catch {
    reportRefused(); // the guest's carried pick
    return false;
  }
  focalTouched = true;
  focalCurrent = id;
  focalSession = id;
  focalListeners.forEach((l) => l());
  return true;
});
registerSessionCarry<readonly string[]>(PRIORITIES_CARRY, async (session) => {
  const ok = await prioritiesStore.mutate((list) => mergeMixPriorities(list, session));
  if (ok) {
    prioritiesSession = [...prioritiesStore.get()];
    prioritiesListeners.forEach((l) => l());
  }
  return ok;
});

/** The lab's central lesson (owner brief, verbatim) — repeated on purpose. */
export const MIX_MANTRA =
  'Mixing is a sequence of listening decisions used to create balance, clarity, depth, movement, and emotional focus.';

export function MixMantra() {
  return (
    <View style={styles.mantra}>
      <Text style={styles.mantraEyebrow}>THE MIXER’S MANTRA</Text>
      <Text style={styles.mantraText}>{MIX_MANTRA}</Text>
    </View>
  );
}

/**
 * A Mixing page COUNTS ONLY ONCE ITS HANDS-ON PART IS DONE (owner ruling
 * 2026-10-14, #16). Every Mixing page is `manualDone` and marks itself through
 * useVisitGoals below — NEXT never marks it (labs never block navigation: NEXT
 * still moves on). The what's-left screen lists a page left that way with this
 * line. Already-banked credit is never removed (pinned by
 * test/mixingHandsOnCredit_20261014).
 *
 * Said ONCE above the what's-left list (HOW A PAGE COUNTS), so it speaks of
 * "a page", and it says the one rule a learner could not guess (checker C2,
 * 2026-11-14): the goal chips live only for one visit (useVisitGoals keeps
 * them in a ref), so leaving a page before every chip is ✓ clears them.
 */
export const HANDS_ON_DETAIL = 'A page counts once all its goals are met in one visit; leaving a page before then clears its marks. NEXT moves on without counting it.';

/** Sticky exploration goals (patchbay pattern): each goal latches once its
 *  predicate has been true; all latched → the page marks itself done. */
export function useVisitGoals(ctx: PageCtx, goals: { label: string; hit: boolean }[]): boolean[] {
  const seen = useRef<boolean[]>(goals.map(() => ctx.isDone));
  // A page already finished (this visit or an earlier one — isDone can arrive
  // after the first render, once saved progress loads) shows every goal met.
  // The chips used to restart at ○ / "not yet" on every mount (bug hunt
  // 2026-09-29). Before the loop, so a finished page announces nothing.
  if (ctx.isDone && !seen.current.every(Boolean)) seen.current = goals.map(() => true);
  goals.forEach((g, i) => {
    if (g.hit && !seen.current[i]) {
      seen.current[i] = true;
      // A chip flipping at the page's foot is invisible mid-page — announce
      // the latch for assistive tech (design pass 11).
      AccessibilityInfo.announceForAccessibility?.(`Goal complete: ${g.label}`);
    }
  });
  // A page with NO goals never marks itself on a visit ([].every is true).
  const all = seen.current.length > 0 && seen.current.every(Boolean);
  useMarkWhen(all, () => {
    if (!ctx.isDone) ctx.markDone();
  });
  return [...seen.current];
}

export function GoalChips({ goals, latched }: { goals: { label: string }[]; latched: boolean[] }) {
  return (
    <View style={styles.chips} accessibilityRole="list">
      {goals.map((g, i) => (
        <View
          key={g.label}
          style={[styles.chip, latched[i] && styles.chipDone]}
          accessible
          accessibilityLabel={`${g.label}: ${latched[i] ? 'done' : 'not yet'}`}
        >
          <Text style={[styles.chipText, latched[i] && { color: colors.green }]}>
            {latched[i] ? '✓ ' : '○ '}
            {g.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

/* ── playback ────────────────────────────────────────────────────────────── */

export interface MixVariant {
  id: string;
  label: string;
  settings: MixSettings;
  masterDb?: number;
  mono?: boolean;
  /** The shared reverb return this variant's `verbSendDb` sends feed. WITHOUT
   *  this, sends are silently ignored — cognition audit P1-1 (2026-09-11)
   *  caught page 10 playing three identical renders. */
  sharedVerb?: SharedVerb;
  /** AML bus stages, passed straight to the renderer. */
  busComp?: { thresholdDb: number; ratio: number; attackMs: number; releaseMs: number };
  busDriveDb?: number;
  masterWidth?: number;
  /** Level-match this variant to another variant's measured RMS before it is
   *  ever heard (§honesty: loudness-changed comparisons must be matched). */
  matchTo?: string;
}

type PlaybackStatus = 'idle' | 'rendering' | 'ready';

export interface MixPlayback {
  status: PlaybackStatus;
  /** Render (once) then play the variant; stops anything else. */
  play: (id: string) => void;
  stop: () => void;
  /** The currently sounding variant id, or null. */
  active: string | null;
  /** The variant queued to play once the render finishes (design pass 4). */
  pending: string | null;
  /** Measurements, available once ready. */
  measured: Record<string, { peakDb: number; rmsDb: number }>;
  /** Ids that have been listened to, OR (sound off) pressed and looked at:
   *  the listening-goal chips read this. THE SILENT PATH (lab fix round,
   *  phase 2, 2026-11-14): with sound off a ▶ press used to do nothing, so 9
   *  of Beginning Mixing's 16 pages could never be finished silently ("13
   *  pages still to finish"). */
  heard: readonly string[];
  /** The ids in `heard` that were only LOOKED AT, with sound off. */
  studied: readonly string[];
  /** The variant whose requested play could not sound because its clips
   *  failed to load (K8, hunt 11 2026-10-04) — its row shows the shared
   *  AUDIO_UNAVAILABLE_MESSAGE. Cleared by the next press or a good render. */
  failed: string | null;
}

/** Armed: a settled console edit re-renders and replays after this pause. */
const REPLAY_MS = 350;
/** Quiet pre-render after a page opens or the console settles (perf hunt
 *  2026-10-03) — past the page turn and past REPLAY_MS, so an armed replay
 *  always goes first. */
const PRERENDER_MS = 900;

/** Decide → render → listen. Renders ALL variants of the set on first play
 *  (so A/B switching is instant afterwards), with real measurements. */
export function useMixPlayback(variants: readonly MixVariant[]): MixPlayback {
  const { requestAudioOutput } = useAudioOutputGate();
  const [status, setStatus] = useState<PlaybackStatus>('idle');
  const [active, setActive] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [measured, setMeasured] = useState<Record<string, { peakDb: number; rmsDb: number }>>({});
  const [heardBySound, setHeard] = useState<string[]>([]);
  const [studied, setStudied] = useState<string[]>([]);
  const heard = useMemo(() => (studied.length ? [...new Set([...heardBySound, ...studied])] : heardBySound), [heardBySound, studied]);
  const [failed, setFailed] = useState<string | null>(null);
  const playerRef = useRef<EarClipPlayer | null>(null);
  const idsRef = useRef<string[]>([]);
  const pendingRef = useRef<string | null>(null);
  const aliveRef = useRef(true);
  /** In-flight render bookkeeping — SYNCHRONOUS refs, set before the first
   *  await, because `status` cannot close this window: play() awaits the audio
   *  gate first, so a second tap arrives hundreds of ms later still holding the
   *  PRE-render `status` from its own closure. Both taps then ran a full
   *  renderAll; the loser still reached EarClipPlayer.load(), which overwrites
   *  its `files` list — stranding that render's temp WAVs (up to ~2 MB each)
   *  in the cache dir with nothing left to delete them.
   *  • renderingSigRef — the variant signature currently rendering; a second
   *    call for the SAME set returns immediately.
   *  • renderSeqRef — generation counter, so a render superseded by a genuine
   *    variant change (the repair page's console edits) aborts at its next
   *    await instead of racing the new one to load(). */
  const renderingSigRef = useRef<string | null>(null);
  const renderSeqRef = useRef(0);
  /** The armed replay (night pass 3, 2026-10-01 — the Mastering lab's fix).
   *  The variant outlives one effect run: a fader DRAG changes the set on
   *  every tick, and by the second tick `active` and `pending` were already
   *  null, so the replay was forgotten and a drag silently stopped the sound
   *  it promised to replay. Cleared when the replay fires or is cancelled;
   *  a ▶ press or a stop/mute/close inside the pause cancels it, so the old
   *  variant cannot start over the one just pressed. */
  const replayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const replayIdRef = useRef<string | null>(null);
  const cancelReplay = useCallback(() => {
    if (replayTimerRef.current != null) clearTimeout(replayTimerRef.current);
    replayTimerRef.current = null;
    replayIdRef.current = null;
  }, []);

  const signature = useMemo(() => JSON.stringify(variants), [variants]);

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      playerRef.current?.stop();
      void playerRef.current?.dispose?.();
      playerRef.current = null;
    };
  }, []);

  /**
   * ⛔ STOP ON BLUR, NOT ONLY ON UNMOUNT.
   *
   * Unmount is the wrong hook for this lab, because this lab PUSHES siblings:
   * `OpenLabLink` below navigates to the EQ Lab and to the other mixing lab,
   * and React Navigation keeps the pushed-from screen mounted. So the 10-second
   * stem loop carried on playing UNDER the EQ Lab and mixed with that lab's own
   * audition tone — with the transport on the covered screen, there was nothing
   * on the visible one that could stop it. Only Back, shake-to-mute or
   * backgrounding silenced it.
   *
   * Every other audio lab already does exactly this (AutotuneLabScreen:191,
   * BassLabScreen:178, BinauralLabScreen:151, cymatics/useDriveTone:134); the
   * mixing labs build their own shell and were missed. Dispose stays on
   * unmount — blur should silence the lab, not throw away the render the
   * learner comes back to.
   */
  //
  // Bug hunt 2026-09-29 — two holes the stop-on-blur left open:
  //  • ■ OVER SILENCE: blur paused the player but never cleared `active`, so
  //    the pressed button still read "■ MY MIX" when the learner came back to
  //    a silent page. Blur now also drops `active`.
  //  • A QUEUED PLAY UNDER THE NEXT SCREEN: tap ▶ MY MIX, then OPEN THE EQ LAB
  //    while it is RENDERING — the render finished under the pushed EQ Lab and
  //    played `pendingRef`. focusedRef AND the output gate are checked before
  //    anything is started.
  //
  // SUPERSEDED IN PART (owner 2026-09-29, later): "only stop when closed, keep
  // playing when switching screens". What is SOUNDING now plays on under a
  // pushed screen and stops on close (useStopOnClose below); opening a lab
  // that makes its own sound (the EQ Lab's audition) stops it first, through
  // labOutputOwner — never two labs at once. A NEW start (a queued render
  // finishing, a console-edit replay) still never begins under another
  // screen: focusedRef stays the gate for starts.
  const focusedRef = useRef(true);
  /** The generation of the QUIET pre-render in flight (0 = none). */
  const quietSeqRef = useRef(0);
  useFocusEffect(
    useCallback(() => {
      focusedRef.current = true;
      return () => {
        focusedRef.current = false;
        // A QUIET pre-render nobody asked for stops at blur (hunt 12,
        // 2026-10-04; the Drum lab's preload rule "never off-screen"): the
        // learner pushed the EQ Lab or the other mixing lab, and every variant
        // went on rendering — full DSP per variant plus the WAV writes — under
        // the lab now in front. Retired exactly as a console edit retires one
        // (the generation bump); a ▶ that has JOINED it (pendingRef) keeps it.
        if (
          quietSeqRef.current !== 0 &&
          quietSeqRef.current === renderSeqRef.current &&
          renderingSigRef.current !== null &&
          pendingRef.current == null
        ) {
          quietSeqRef.current = 0;
          renderSeqRef.current++;
          renderingSigRef.current = null;
          setStatus('idle');
        }
      };
    }, []),
  );

  // STAYS ARMED (owner 2026-09-29: ▶ arms a lab — every change plays the new
  // sound until ■). A console edit while a variant is sounding (or has rung
  // out with ■ still lit) re-renders the set and plays that SAME variant
  // again once the console settles (REPLAY_MS) — it used to drop to ▶ and wait
  // for a press. activeRef mirrors `active` for this effect.
  const activeRef = useRef<string | null>(null);
  activeRef.current = active;

  // New variant set → old renders (AND old listening credit) are stale.
  useEffect(() => {
    const again = activeRef.current ?? pendingRef.current ?? replayIdRef.current;
    replayIdRef.current = again;
    // Stop the sounding render FIRST. It is now stale — the console moved under
    // it — and without this the scribble strips light the new solo state while
    // the learner's ears carry on with the previous, un-soloed mix for the rest
    // of the loop. Worse, `active` goes null, so the button they pressed
    // reverts to the play glyph and NOTHING on the page stops the sound.
    playerRef.current?.stop();
    setStatus('idle');
    setActive(null);
    setPending(null);
    setMeasured({});
    setHeard([]);
    setStudied([]);
    setFailed(null);
    idsRef.current = [];
    pendingRef.current = null;
    // Retire any render still in flight for the OLD set: bumping the generation
    // makes it abort at its next await (so it can't reach load() and publish
    // stale ids as 'ready'), and clearing the in-flight signature keeps the
    // double-tap guard from blocking a set the user edits back to a previous
    // value.
    renderSeqRef.current++;
    renderingSigRef.current = null;
    if (!again) return;
    // Armed: replay the same variant on the new console. The queued play goes
    // through renderAll's own focus + open-gate checks; a blur or a mute
    // inside the pause forgets it here.
    // …and so does leaving the app with "Mute audio when I leave the app" OFF
    // (full run 1, 2026-10-01; the Mastering lab's useMasterPlayback fix):
    // stopAllSound leaves the gate OPEN, and inside this pause `active` and
    // `pending` are both null, so useStopWhenSilenced did not cancel it — the
    // replay rendered and played behind the user. The fence is armed now and
    // asked when the timer fires (armFence).
    const blocked = armFence(() => aliveRef.current && focusedRef.current);
    const t = setTimeout(() => {
      replayTimerRef.current = null;
      replayIdRef.current = null;
      if (blocked()) return; // muted, left, or every sound was stopped meanwhile: stay quiet
      pendingRef.current = again;
      setPending(again);
      void renderAllRef.current();
    }, REPLAY_MS);
    replayTimerRef.current = t;
    return () => {
      clearTimeout(t);
      if (replayTimerRef.current === t) replayTimerRef.current = null;
    };
  }, [signature]);

  // PRE-RENDER WHILE THE LEARNER READS (perf hunt 2026-10-03). The first ▶ on
  // every page waited for the whole set to render, encode and load (~0.5–2 s
  // on a phone, the RENDERING banner). Once the page has settled, the set is
  // rendered and loaded quietly — the same renderAll, so a ▶ pressed meanwhile
  // simply joins it (the double-tap guard returns, the render plays the
  // queued `pendingRef` when it lands) and a console edit retires it (the
  // generation bump above). NEVER plays on its own: nothing is queued.
  // Only when the stems are already warm (a cold synthesis is one long block
  // and stays on the press), the screen is in front and sound output is on —
  // the tuning lab's preload rule (no audio-session work before the learner
  // has enabled sound).
  useEffect(() => {
    if (!sessionStemsWarm()) return;
    const t = setTimeout(() => {
      if (!aliveRef.current || !focusedRef.current || !isAudioOutputEnabled()) return;
      if (idsRef.current.length > 0 || renderingSigRef.current !== null) return;
      void renderAllRef.current(true);
    }, PRERENDER_MS);
    return () => clearTimeout(t);
  }, [signature]);

  const renderAll = useCallback(async (quiet = false) => {
    // Synchronous double-tap guard (see the ref declarations above). MUST run
    // before the first await, and MUST be a ref — a useState flag is not
    // visible to the second tap until React has re-rendered.
    if (renderingSigRef.current === signature) return;
    renderingSigRef.current = signature;
    const my = ++renderSeqRef.current;
    quietSeqRef.current = quiet ? my : 0;
    /** Still the render this screen wants? (mounted AND not superseded) */
    const current = () => aliveRef.current && my === renderSeqRef.current;
    try {
      setStatus('rendering');
      // A quiet pre-render says nothing — the learner did not ask for it.
      if (!quiet) AccessibilityInfo.announceForAccessibility?.('Rendering the mix.');
      // Yield a frame so the RENDERING state paints before the DSP burst.
      await new Promise((r) => setTimeout(r, 30));
      if (!current()) return;
      const out: { id: string; mix: RenderedMix }[] = [];
      const byId: Record<string, RenderedMix> = {};
      for (const v of variants) {
        let master = v.masterDb ?? 0;
        const ropts = { mono: v.mono, sharedVerb: v.sharedVerb, busComp: v.busComp, busDriveDb: v.busDriveDb, masterWidth: v.masterWidth };
        let mix = renderMix(v.settings, master, ropts);
        // A SOLOED render is a monitor feed, not a comparison. Loudness-matching
        // one channel up to a full mix is both a lie and a clip — soloing the
        // snare asked for +14.6 dB and landed at +8 dBFS, under a page note
        // promising the render is matched "so any improvement you hear is
        // decisions, not loudness" (audit 2026-09-12).
        if (v.matchTo && byId[v.matchTo] && !soloActiveIn(v.settings)) {
          master += matchGainDb(byId[v.matchTo], mix);
          // Breathe between the probe render and the matched re-render — two
          // full renders in one tick is the freeze class the null-test page
          // hit on device (2026-09-11).
          await new Promise((r) => setTimeout(r, 0));
          if (!current()) return;
          mix = renderMix(v.settings, master, ropts);
        }
        byId[v.id] = mix;
        out.push({ id: v.id, mix });
        await new Promise((r) => setTimeout(r, 0)); // keep the UI thread breathing
        if (!current()) return;
      }
      if (!playerRef.current) {
        playerRef.current = new EarClipPlayer();
        // Natural end of a clip: ■ STAYS LIT (owner 2026-09-29 — ▶ arms the
        // lab; the next console change plays the new mix). It used to drop
        // back to ▶ here (design pass 2), so a change after the clip ended
        // was silent until the learner pressed again.
        playerRef.current.onEnded = null;
      }
      // The superseded-render check sits BEFORE load() on purpose: load() is
      // what writes the temp WAVs, so a loser never creates files to strand.
      const player = playerRef.current;
      // The fence (startFenced): a mute, a leave, or a stop-all during the
      // load means the queued play never fires; the render still lands.
      const fenced = await startFenced({
        start: () => player.load(out.map((o) => o.mix.stereo)),
        stop: () => {}, // loaded, not sounding: nothing to silence
        isCurrent: current,
      });
      if (!current()) {
        // UNMOUNTED DURING load() (perf audit 2026-09-11). load() is the slow
        // part — WAV encode + base64 + file write, ~0.5–2 s on device for up to
        // four 10 s stereo variants — and the last liveness check before it sits
        // at the end of the render loop. Leaving the screen inside that window
        // runs the unmount cleanup (dispose + playerRef = null) BEFORE load()
        // resolves, so the instance it just populated is orphaned: its
        // expo-audio players are never .remove()d and its temp WAVs (~2 MB each)
        // are never deleted. Nothing else holds a reference to do it.
        // `playerRef.current !== player` is exactly the unmounted case — a
        // merely SUPERSEDED render on a live screen leaves the ref pointing at
        // this same instance, which the winning render reuses (load() unloads
        // the old files itself), so that path is untouched.
        if (playerRef.current !== player) player.dispose();
        return;
      }
      idsRef.current = out.map((o) => o.id);
      setMeasured(Object.fromEntries(out.map((o) => [o.id, { peakDb: o.mix.peakDb, rmsDb: o.mix.rmsDb }])));
      setFailed(null);
      setStatus('ready');
      const want = pendingRef.current;
      pendingRef.current = null;
      setPending(null);
      // A queued play fires only onto a screen that is still in front AND an
      // output gate that is still open (the fence above). Shake-to-mute, the
      // idle auto-mute or backgrounding can land inside the 0.5–2 s render;
      // playing then would sound with the gate locked (bug hunt 2026-09-29).
      // Either check failing drops the request — the learner presses ▶ again.
      if (fenced.status === 'started' && want && focusedRef.current) {
        const i = idsRef.current.indexOf(want);
        if (i >= 0) {
          playerRef.current.play(i);
          setActive(want);
          setHeard((h) => (h.includes(want) ? h : [...h, want]));
        }
      }
    } catch {
      // A clip write failing (disk full, cache cleared — EarClipPlayer.load
      // rethrows) escaped the `void renderAll()` callers as an unhandled
      // rejection and left the page reading RENDERING with the queued play
      // stuck (night pass 3, 2026-10-01 — the Mastering lab's fix). Back to
      // idle: the next ▶ renders afresh.
      // …and a play the learner ASKED for is told it could not sound (K8,
      // hunt 11 2026-10-04) — it used to drop back to ▶ with no word. A
      // quiet pre-render nobody asked for stays quiet.
      if (current()) {
        if (pendingRef.current) setFailed(pendingRef.current);
        idsRef.current = [];
        pendingRef.current = null;
        setPending(null);
        setStatus('idle');
      }
    } finally {
      // Only the generation that still owns the slot may release it.
      if (my === renderSeqRef.current) renderingSigRef.current = null;
    }
  }, [signature, variants]);
  /** play() awaits the audio gate before it may start a render; the renderAll
   *  its closure captured can be a render stale by then (a fader moved while
   *  the gate was up) and would render the OLD console (bug hunt 2026-09-29).
   *  Always call the newest one after the await. */
  const renderAllRef = useRef(renderAll);
  renderAllRef.current = renderAll;

  const play = useCallback(
    (id: string) => {
      cancelReplay();
      setFailed(null);
      void (async () => {
        if (!(await requestAudioOutput())) {
          // THE SILENT PATH: sound stays off, so this version is LOOKED AT
          // (the page's drawing and notes show it; onPick already moved the
          // drawing) and its listening goal can still be met.
          if (aliveRef.current && !isAudioOutputEnabled()) setStudied((s) => (s.includes(id) ? s : [...s, id]));
          return;
        }
        if (!aliveRef.current || !focusedRef.current) return;
        // REFS, not `status`: the gate above is an await, and this closure's
        // `status` is the value from the render that created it. idsRef is set
        // and cleared in lockstep with status ('ready' ⇔ non-empty), so it is
        // the same test read from live state; renderAll's own synchronous
        // guard collapses a double tap instead of a stale `!== 'rendering'`.
        if (idsRef.current.length === 0) {
          pendingRef.current = id;
          setPending(id);
          void renderAllRef.current();
          return;
        }
        const i = idsRef.current.indexOf(id);
        if (i < 0 || !playerRef.current) return;
        playerRef.current.play(i);
        setActive(id);
        setHeard((h) => (h.includes(id) ? h : [...h, id]));
      })();
    },
    [requestAudioOutput, cancelReplay],
  );

  const stop = useCallback(() => {
    playerRef.current?.stop();
    setActive(null);
  }, []);

  // Backgrounding, shake-to-mute and the idle auto-mute close the output gate
  // from outside the lab — unwind ■ (and any queued play) with it, so the
  // transport never reads "playing" over silence (bug hunt 2026-09-29).
  const stopAll = useCallback(() => {
    cancelReplay();
    pendingRef.current = null;
    setPending(null);
    stop();
  }, [stop, cancelReplay]);
  useStopWhenSilenced(active != null || pending != null, stopAll);
  // Stops on CLOSE, or when another sound lab comes to the front — not on
  // blur (owner 2026-09-29; see the focus note above).
  useStopOnClose(stopAll);

  return { status, play, stop, active, pending, measured, heard, studied, failed };
}

/** The mixing labs' own sound-off line (phase 2): it sits above every ▶ row. */
export const MIX_SOUND_OFF_LINE =
  'Sound off? Tap ▶ anyway: each version counts as looked at, not heard, so the page can still be finished. The drawing and the note under the buttons show what you would hear.';

/** A/B(/C…) comparison row driven by useMixPlayback. The RENDERING banner
 *  shows only when the pending variant belongs to THIS row, and the pressed
 *  button itself carries the pending state (design pass 4). */
export function AbPlayer({
  pb,
  variants,
  note,
  onPick,
}: {
  pb: MixPlayback;
  variants: readonly MixVariant[];
  note?: string;
  /** Told which variant was pressed, at once — before the audio gate or the
   *  render — so a page's drawing can show that variant's routing and
   *  settings even with sound off (Advanced Mixing art fix 2026-10-16). */
  onPick?: (id: string) => void;
}) {
  const pendingHere = pb.pending != null && variants.some((v) => v.id === pb.pending);
  const failedHere = pb.failed != null && variants.some((v) => v.id === pb.failed);
  const soundOff = useSoundOff();
  const lookedHere = variants.filter((v) => pb.studied.includes(v.id)).map((v) => v.label);
  return (
    <View style={styles.ab}>
      <SoundOffLine text={MIX_SOUND_OFF_LINE} />
      <Row>
        {variants.map((v) => {
          const isActive = pb.active === v.id;
          const isPending = pb.pending === v.id;
          return (
            <Btn
              key={v.id}
              label={isActive ? `■ ${v.label}` : isPending ? `… ${v.label}` : `▶ ${v.label}`}
              tone={isActive || isPending ? 'primary' : 'plain'}
              selected={isActive || isPending}
              onPress={() => {
                onPick?.(v.id);
                if (isActive) pb.stop();
                else pb.play(v.id);
              }}
              a11y={isActive ? `Stop ${v.label}` : isPending ? `${v.label} is rendering` : `Play ${v.label}`}
            />
          );
        })}
      </Row>
      {pb.status === 'rendering' && pendingHere ? (
        <Text style={styles.rendering} accessibilityLiveRegion="polite">
          RENDERING THE MIX — one moment…
        </Text>
      ) : null}
      {failedHere ? (
        <Text style={styles.unavailable} accessibilityRole="alert">
          {AUDIO_UNAVAILABLE_MESSAGE}
        </Text>
      ) : null}
      {soundOff && lookedHere.length ? (
        <Text style={styles.abNote} accessibilityLiveRegion="polite">{`Looked at (${NOT_HEARD}): ${lookedHere.join(' · ')}.`}</Text>
      ) : null}
      {note ? <Text style={styles.abNote}>{note}</Text> : null}
    </View>
  );
}

/**
 * GO DEEPER ▾ (phase 3, owner's decision 5, 2026-11-14: "long pages:
 * beginner core first … fold the depth under Go deeper ▾"). The page's main
 * experiment comes first; its second lesson (a toolkit list) waits folded
 * under its own title. Nothing is removed: tap to open; a goal that needs it
 * still names it at the page's foot. Closed again on every visit.
 *
 * A REQUIRED STEP NEVER HIDES (checker K2, 2026-11-14): on these pages the
 * check draws on the folded list, so `openWhen` opens the fold by itself the
 * moment the page's first goal (its experiment) is met: the list and the
 * check then are the next step. While closed, `note` says why to open it.
 * After that the learner's own taps decide.
 */
export function GoDeeper({ title, children, openWhen, note }: { title: string; children: ReactNode; openWhen?: boolean; note?: string }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (openWhen) setOpen(true);
  }, [openWhen]);
  return (
    <View style={styles.deeper}>
      <Pressable
        onPress={() => setOpen((o) => !o)}
        style={styles.deeperHead}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        accessibilityLabel={`${title}. ${open ? 'Fold it away' : 'Go deeper: open it'}`}
      >
        <Text style={styles.deeperTitle}>{title}</Text>
        <Text style={styles.deeperKey}>{open ? 'FOLD ▴' : 'GO DEEPER ▾'}</Text>
      </Pressable>
      {!open && note ? <Text style={styles.deeperNote}>{note}</Text> : null}
      {open ? children : null}
    </View>
  );
}

/** The concept-list pattern the design pass standardised (page 11's term-row
 *  grammar): a short button that opens LEFT-ALIGNED prose beneath it — never
 *  a paragraph baked into a button label. */
export function ConceptList({
  items,
  opened,
  onOpen,
}: {
  items: readonly { id: string; name: string; blurb: string }[];
  opened: ReadonlySet<string>;
  onOpen: (id: string) => void;
}) {
  return (
    <View style={styles.conceptList}>
      {items.map((it) => {
        const open = opened.has(it.id);
        return (
          <View key={it.id} style={styles.conceptRow}>
            <Btn label={open ? `✓ ${it.name}` : it.name} tone={open ? 'primary' : 'plain'} selected={open} onPress={() => onOpen(it.id)} a11y={open ? `${it.name}: ${it.blurb}` : `Open ${it.name}`} />
            {open ? <Text style={styles.conceptNote}>{it.blurb}</Text> : null}
          </View>
        );
      })}
    </View>
  );
}

/* ── the mini console ────────────────────────────────────────────────────── */

export type ConsoleShow = { fader?: boolean; pan?: boolean; mute?: boolean; pol?: boolean };

function stepValue(v: number, delta: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v + delta));
}

/** A dragged channel fader hands the page at most one value per tick (the
 *  rack lane's laneFeed rate, 16 ms — a timer, never a rAF). */
export const STRIP_FADER_TICK_MS = 16;

/**
 * The channel fader's live PREVIEW (slider audit held item #20, owner 2026-10-14). Every
 * dB step of a drag went straight to the page, which rebuilds the whole
 * console, the variant set and the render pipeline — so the cap and its dB
 * label only caught up when the page did, and on a busy page the fader drew
 * nothing until the finger stopped. Now the STRIP draws the finger's value at
 * once (strip-local state: only this strip re-renders) and the page gets the
 * newest value through the rack's laneFeed — ≤ 1 per tick, the last one never
 * lost. The preview hands back to the page's value as soon as the page has
 * caught up, or the moment the page changes it itself (RESET MIX mid-drag).
 */
function useFaderPreview(pageDb: number, deliver: (db: number) => void): { shownDb: number; onDrag: (db: number) => void } {
  const [previewDb, setPreviewDb] = useState<number | null>(null);
  const deliverRef = useRef(deliver);
  deliverRef.current = deliver;
  /** The value most recently handed to the page — a page value equal to it
   *  is our own drag landing; anything else is the page's own change. */
  const sentRef = useRef<number | null>(null);
  const feedRef = useRef<LaneFeed | null>(null);
  if (feedRef.current == null) {
    feedRef.current = createLaneFeed({
      deliver: (v) => {
        sentRef.current = v;
        deliverRef.current(v);
      },
      schedule: (cb) => setTimeout(cb, STRIP_FADER_TICK_MS),
      cancel: (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
    });
  }
  // Unmount mid-drag (page turn): the last value still reaches the page.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => () => feedRef.current?.end(), []);
  useEffect(() => {
    if (previewDb == null) return;
    // Caught up — or changed by the page itself (not the value we sent).
    if (pageDb === previewDb || pageDb !== sentRef.current) setPreviewDb(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only a PAGE change decides
  }, [pageDb]);
  const onDrag = useCallback((db: number) => {
    setPreviewDb(db);
    feedRef.current?.move(db);
  }, []);
  return { shownDb: previewDb ?? pageDb, onDrag };
}

/** One channel strip — now drawn as GEAR (owner design pass 2026-09-11: "our
 *  console is switches and buttons… it creates no familiarity with the gear").
 *  Same wired state, same 2 dB / 25-step increments, same a11y reach — but the
 *  student now faces what they will face on a real desk, in the real order:
 *  input-section polarity at the top, PAN pot, illuminated MUTE, a long-throw
 *  fader with a true (non-linear) dB taper, and the channel name on a scribble
 *  strip at the BOTTOM — where consoles actually put the tape, and itself a
 *  recognition detail worth teaching.
 *
 *  The strip is still NOT an accessible container — an `accessible` ancestor
 *  would flatten the controls away from VoiceOver (design pass 1; the patchbay
 *  jack lesson). Each gear control carries the track name in its own label,
 *  is screen-reader `adjustable`, and keeps a visible tap path (WCAG 2.5.7 —
 *  the drag is never the only way). */
function Strip({
  id,
  value,
  onChange,
  show,
  anySolo,
  onPanGesture,
}: {
  id: TrackId;
  value: TrackSettings;
  onChange: (id: TrackId, next: Partial<TrackSettings>) => void;
  show: ConsoleShow;
  /** Freeze/unfreeze the channel scroller while a pot is being turned. */
  onPanGesture: (active: boolean) => void;
  /** True while ANY channel on the console is soloed — drives the desk-wide
   *  tape lighting (owner ruling 2026-09-11: soloed tape glows amber, every
   *  other tape turns light blue). */
  anySolo: boolean;
}) {
  const t = SESSION_TRACKS.find((x) => x.id === id)!;
  const fader = useFaderPreview(value.faderDb, (db) => onChange(id, { faderDb: db }));
  return (
    <StripFrame>
      {show.pol ? (
        <GearButton
          label="Ø"
          engaged={!!value.polarity}
          ledColor={colors.amber}
          onPress={() => onChange(id, { polarity: !value.polarity })}
          a11y={`${t.name}: ${value.polarity ? 'set polarity back to normal' : 'invert polarity'}`}
        />
      ) : null}
      {show.pan ? (
        <GearKnob
          name={t.name}
          value={value.pan}
          onChange={(pan) => onChange(id, { pan: stepValue(pan, 0, -100, 100) })}
          onGestureActive={onPanGesture}
        />
      ) : null}
      {show.mute ? (
        <GearButton
          label={value.mute ? 'MUTED' : 'MUTE'}
          engaged={!!value.mute}
          onPress={() => onChange(id, { mute: !value.mute })}
          a11y={`${t.name} ${value.mute ? 'unmute' : 'mute'}`}
        />
      ) : null}
      {show.fader !== false ? (
        <GearFader
          name={t.name}
          valueDb={fader.shownDb}
          onChangeDb={(db) => fader.onDrag(stepValue(db, 0, -60, 12))}
        />
      ) : null}
      {/* The tape is also the SOLO switch (owner ruling 2026-09-11) — real
          solo-in-place, rendered by mixAudio: while any tape is lit, the
          un-lit channels are silenced in the render only; nobody's MUTE
          state is rewritten, so dropping out of solo returns the exact mix. */}
      <ScribbleStrip
        name={t.name}
        solo={value.solo ? 'soloed' : anySolo ? 'others-soloed' : 'none'}
        onToggleSolo={() => onChange(id, { solo: !value.solo })}
      />
    </StripFrame>
  );
}

/** Why the Ø button moves so little in this session (function audit decision
 *  6, measured from an offline render). Shown while a track is flipped. */
const POLARITY_NOTE = 'A flip changes very little here: these tracks are separate parts, not two mics on one source, so no pair really cancels.';

/** The session console: a horizontal strip row (scrolls on phones), with an
 *  explicit swipe cue and the scroll indicator ON — off-screen strips must be
 *  discoverable (design pass 6). */
export function MiniConsole({
  tracks,
  value,
  onChange,
  show = { fader: true, pan: true, mute: true, pol: false },
  focus = null,
}: {
  tracks: readonly TrackId[];
  value: MixSettings;
  /** A state DISPATCHER, not a plain callback: two faders moved in the same
   *  frame each spread the same stale `value`, and the second write erased the
   *  first. The functional updater merges onto the latest state instead (bug
   *  hunt 2026-09-29). Every caller passes its useState setter. */
  onChange: Dispatch<SetStateAction<MixSettings>>;
  show?: ConsoleShow;
  /** BM-02 (owner 2026-11-15: "build waves 1 thru 3", D62): the channel the
   *  page asks the learner to move. On a phone only about three strips show,
   *  so the row scrolls to it (once per channel named, never fighting a
   *  swipe): the anchor on page 5, GTR and KEYS on page 7. */
  focus?: TrackId | null;
}) {
  const scrollRef = useRef<ScrollView>(null);
  const stripX = useRef<Partial<Record<TrackId, number>>>({});
  /** The channel the row last scrolled to: each named channel scrolls once. */
  const scrolledTo = useRef<TrackId | null>(null);
  const scrollToFocus = useCallback(() => {
    if (!focus || scrolledTo.current === focus) return;
    const x = stripX.current[focus];
    if (x == null) return;
    scrolledTo.current = focus;
    // Instant, not animated: a smooth scroll can be dropped mid-way (seen in
    // the web preview), and a jump never fights the learner's own swipe.
    scrollRef.current?.scrollTo({ x: Math.max(0, x - 8), animated: false });
  }, [focus]);
  useEffect(scrollToFocus, [scrollToFocus]);
  const change = (id: TrackId, next: Partial<TrackSettings>) =>
    onChange((prev) => ({ ...prev, [id]: { ...FLAT, ...(prev[id] ?? {}), ...next } }));
  const anySolo = tracks.some((id) => !!value[id]?.solo);
  // Owner ruling 2026-09-11: the pan band is off limits to the channel
  // scroller. Refusing the gesture in JS was not enough on device — the native
  // scroller took it anyway — so the row is genuinely DISABLED for exactly as
  // long as a pot is being turned. Same remedy the page scroller needed.
  const [panBusy, setPanBusy] = useState(false);
  return (
    <View>
      <Text style={styles.consoleCue}>{tracks.length} CHANNELS — SWIPE →</Text>
      {/* directionalLockEnabled mirrors the graphic-EQ board: iOS keeps the
          axes separate, so a fader's vertical pull cannot creep the channel
          row sideways while the page itself is frozen by the drag lock. */}
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator
        directionalLockEnabled
        scrollEnabled={!panBusy}
        contentContainerStyle={styles.console}
      >
        {tracks.map((id) => (
          <View
            key={id}
            onLayout={(e) => {
              stripX.current[id] = e.nativeEvent.layout.x;
              if (id === focus) scrollToFocus();
            }}
          >
            <Strip
              id={id}
              value={{ ...FLAT, ...(value[id] ?? {}) }}
              onChange={change}
              show={show}
              anySolo={anySolo}
              onPanGesture={setPanBusy}
            />
          </View>
        ))}
      </ScrollView>
      {show.pol && tracks.some((id) => value[id]?.polarity) ? (
        <Text style={styles.conceptNote} accessibilityLiveRegion="polite">
          {POLARITY_NOTE}
        </Text>
      ) : null}
    </View>
  );
}

/** Cross-lab link ("link to, not duplicate" — brief requirement): navigates
 *  the ROOT stack to a sibling lab. Inert in the web preview harness (route
 *  not registered there) — guarded, never throws. */
export function OpenLabLink({ route, label }: { route: string; label: string }) {
  return (
    <Btn
      label={label}
      onPress={() => {
        try {
          if (navigationRef.isReady()) (navigationRef as { navigate: (r: string) => void }).navigate(route);
        } catch {
          /* preview harness: route absent — the button is a no-op there */
        }
      }}
      a11y={label}
    />
  );
}

/** How many tracks the learner has actually shaped (page 5 + the final). */
export function countTouched(mix: MixSettings, tracks: readonly TrackId[]): number {
  return tracks.filter((id) => {
    const s = mix[id];
    return s && ((s.faderDb ?? 0) !== 0 || (s.pan ?? 0) !== 0 || s.mute || s.polarity || s.hpHz || s.eq);
  }).length;
}

/* ── styles ──────────────────────────────────────────────────────────────── */

const styles = StyleSheet.create({
  mantra: { borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,198,77,.4)', backgroundColor: 'rgba(255,198,77,.06)', padding: 12, gap: 5 },
  mantraEyebrow: { color: colors.amberLabel, fontFamily: fonts.oswaldMedium, fontSize: 10, letterSpacing: 2 },
  mantraText: { color: colors.textPrimary, fontFamily: fonts.barlowMedium, fontSize: 14.5, lineHeight: 21 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { borderRadius: 8, borderWidth: 1, borderColor: colors.hairline, backgroundColor: '#101013', paddingHorizontal: 9, paddingVertical: 6, minHeight: 32, justifyContent: 'center' },
  chipDone: { borderColor: colors.green, backgroundColor: '#0f2416' },
  chipText: { color: colors.textMuted, fontFamily: fonts.oswaldMedium, fontSize: 10.5, letterSpacing: 0.8 },
  ab: { gap: 8 },
  abNote: { color: colors.textMuted, fontFamily: fonts.barlowRegular, fontSize: 12, lineHeight: 16 },
  rendering: { color: colors.amber, fontFamily: fonts.mono, fontSize: 11.5 },
  unavailable: { color: '#ff6b5e', fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17 },
  console: { gap: 8, paddingVertical: 4 },
  consoleCue: { color: colors.textMuted, fontFamily: fonts.oswaldMedium, fontSize: 10, letterSpacing: 1.4, marginBottom: 2 },
  // The stepper-column strip styles left with the stepper column itself —
  // the strip is drawn by the gear kit now (../kit/gear.tsx).
  conceptList: { gap: 8 },
  deeper: { gap: 8 },
  deeperHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, minHeight: 44 },
  deeperTitle: { flex: 1, color: colors.amberLabel, fontFamily: fonts.oswaldMedium, fontSize: 10.5, letterSpacing: 2 },
  deeperKey: { color: colors.amber, fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1 },
  deeperNote: { color: colors.textSub, fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17 },
  conceptRow: { gap: 4 },
  conceptNote: { color: colors.textSecondary, fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17 },
});
