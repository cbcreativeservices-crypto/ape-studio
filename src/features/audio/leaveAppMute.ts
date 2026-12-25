/**
 * "Mute audio when I leave the app" (owner 2026-10-01: "Leaving the app mutes
 * audio — make it optional in Settings").
 *
 * Pure module — no React Native, no storage — so the decision and the copy can
 * be tested in node. The persisted value lives in `ape:settings`
 * (`muteAudioOnLeave`, settings/store.ts), which pushes it here on load, save
 * and account reset; this is the synchronous mirror the AppState handler in
 * AudioOutputGate reads at the moment the app is backgrounded.
 *
 * DEFAULT ON — today's behaviour (2026-09-17): leaving the app runs
 * panicMuteAudio(), which stops every voice AND re-locks the output gate.
 *
 * OFF — leaving the app STILL stops every sounding voice (stopAllSound()); it
 * only leaves the gate on. ⛔ The setting never permits a tone to keep playing
 * behind the user: on Android the ape-dsp Oboe stream holds no audio focus and
 * would play on with nothing to stop it. The 20-minute idle rule is unchanged —
 * coming back after 20 minutes untouched still finds the output off.
 */

export const MUTE_ON_LEAVE_DEFAULT = true;

let muteOnLeave = MUTE_ON_LEAVE_DEFAULT;
// Listeners so a screen showing words that depend on the setting (the Profile
// AUDIO OUTPUT row hint) re-renders when Settings changes it (rulings 2026-12-02).
const muteOnLeaveListeners = new Set<() => void>();
export function subscribeMuteOnLeave(cb: () => void): () => void {
  muteOnLeaveListeners.add(cb);
  return () => {
    muteOnLeaveListeners.delete(cb);
  };
}

/** Read by the AppState handler — synchronous, never awaits storage. */
/**
 * A system sheet WE opened (owner 2026-10-09: "pressing the save button auto
 * muted the Pixel"). Android's share sheet is another app's window, so the app
 * reads 'background' and the leave-the-app mute fired. While a sheet the app
 * itself opened is up, that background is not "leaving". Bounded: after
 * `maxMs` the normal leave rule applies again (AudioOutputGate re-checks).
 */
let sheetUntil = 0;
export function expectSystemSheet(maxMs = 60_000): () => void {
  sheetUntil = Date.now() + maxMs;
  return () => {
    sheetUntil = 0;
  };
}
/** ms left on an open system sheet (0 = none). */
export function systemSheetMsLeft(): number {
  return Math.max(0, sheetUntil - Date.now());
}

export function muteOnLeaveEnabled(): boolean {
  return muteOnLeave;
}

/** Fed by settings/store.ts (load / save / resetLocal). */
export function setMuteOnLeave(on: boolean): void {
  const next = on !== false; // anything but an explicit false keeps the safe default
  if (next === muteOnLeave) return;
  muteOnLeave = next;
  for (const l of [...muteOnLeaveListeners]) {
    try {
      l();
    } catch {
      /* one listener never skips the rest */
    }
  }
}

export type LeaveAction = 'mute' | 'stopSound';

/**
 * What leaving the app does. Both branches stop every sound; only 'mute'
 * locks the output gate as well.
 *
 * `keepOn` = the enable popup's "Keep audio on for this session" box is ticked
 * (owner 2026-12-11, on the Pixel: "Sound mutes anyway"). The box promises
 * "audio stays on until you mute it", but leaving the app still muted, and on
 * Android a system window over the app (the share sheet, the screen-recording
 * prompt) reads as leaving. Ticked: every sound still stops (nothing plays
 * behind the user), and audio output stays on for when they come back.
 */
export function onLeaveApp(
  muteOnLeaveOn: boolean,
  fx: { panicMute: () => void; stopAllSound: () => void },
  keepOn = false,
): LeaveAction {
  if (muteOnLeaveOn && !keepOn) {
    fx.panicMute();
    return 'mute';
  }
  fx.stopAllSound();
  return 'stopSound';
}

/** The enable-audio popup's body sentence — true for the current setting. */
export function enableAudioBody(muteOnLeaveOn: boolean): string {
  return muteOnLeaveOn
    ? "Hold the button for 5 seconds to allow sound. It stays on while you're using the app, mutes itself after 20 minutes untouched, and mutes when you leave the app — so nothing keeps playing in the background."
    : "Hold the button for 5 seconds to allow sound. It stays on while you're using the app and mutes itself after 20 minutes untouched. When you leave the app, any sound that is playing stops — so nothing keeps playing in the background.";
}

/**
 * The Profile AUDIO OUTPUT · ON hint — names only the auto-mutes that will
 * really happen (rulings 2026-12-02: the old "auto-mutes … or on reopen" was
 * not true when coming back from another app with "Mute audio when I leave the
 * app" OFF, and "after 20 min idle" was not true with the idle timer bypassed).
 * A restart always mutes: audio output is never saved between app runs.
 */
export function audioOnHint(opts: { muteOnLeaveOn: boolean; idleBypass: boolean; idleMin: number }): string {
  const when: string[] = [];
  if (!opts.idleBypass) when.push(`after ${opts.idleMin} min untouched`);
  // The keep-on box also keeps output on when they leave (onLeaveApp keepOn).
  if (opts.muteOnLeaveOn && !opts.idleBypass) when.push('when you leave the app');
  when.push('when the app restarts');
  const list =
    when.length === 1
      ? when[0]
      : when.length === 2
        ? `${when[0]} or ${when[1]}`
        : `${when.slice(0, -1).join(', ')}, or ${when[when.length - 1]}`;
  return `Shake to mute · mutes itself ${list}`;
}

/** Settings row copy. */
export const MUTE_ON_LEAVE_LABEL = 'Mute audio when I leave the app';
export const MUTE_ON_LEAVE_HINT =
  'On: switching apps or locking the phone turns audio output off, and you turn it back on when you return. If you checked "Keep audio on for this session", audio output stays on. Off: any sound that is playing stops when you leave, but audio output stays on for when you return (it still turns itself off after 20 minutes untouched).';
