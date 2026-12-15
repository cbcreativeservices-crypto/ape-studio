/**
 * A STOP that fades (owner answer D4, 2026-12-15): when a Lesson 10 hum
 * example is stopped it fades out over about 30 ms instead of being cut, so
 * the stop makes no click.
 *
 * The example plays through an expo-audio player (audio/humPlayer.ts), which
 * has no fade of its own, so the fade is the player's VOLUME stepped down a
 * raised-cosine curve by a short timer, then the pause, then the volume put
 * back to exactly what it was. It only ever turns the sound DOWN from the
 * level the output ceiling set (applyCeiling): no step is above it, and the
 * level it puts back is the one it found.
 *
 *   • HOW A SOUND STARTS IS NOT TOUCHED: the gate, the fence (startFenced)
 *     and the one play() are in humPlayer. This file holds no start.
 *   • SAFETY STOPS ARE NOT SLOWED: shake-to-mute, the mute key, the idle
 *     lock and leaving the app pause every file player directly (the safety
 *     registry, features/audio/filePlayers.ts). A player that is no longer
 *     sounding is paused here at once, with no fade.
 *   • A NEW START, OR THE PAGE CLOSING, ENDS A FADE IN FLIGHT (`end`): the
 *     player is paused and its volume put back at once, so a fade's last
 *     step can never pause a newer start or leave the level turned down
 *     (the lesson of filePlayers.ts: nothing else would ever restore it).
 *   • HOW SMOOTH: the timer asks for a step every STOP_FADE_TICK_MS. A
 *     browser gives about six steps. A phone's timers tick with the screen
 *     (about every 16 ms), so there it is two or three steps, each smoothed
 *     by the system mixer: about 30 to 50 ms in all. A sample-by-sample fade
 *     would need native code, which this is not.
 *
 * Pure (no React, no native module; the clock is handed in), so a node test
 * can run it with a hand-driven clock.
 */

/** How long the fade lasts, about. */
export const STOP_FADE_MS = 30;
/** How often a step is asked for. */
export const STOP_FADE_TICK_MS = 5;

/** The slice of an expo-audio player the fade needs. */
export type FadePlayer = { volume?: number; playing?: boolean; pause?: () => void };

export type FadeClock = {
  now: () => number;
  set: (fn: () => void, ms: number) => unknown;
  clear: (handle: unknown) => void;
};

const realClock: FadeClock = {
  now: () => Date.now(),
  set: (fn, ms) => setTimeout(fn, ms),
  clear: (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
};

/** The fade's gain at `t` (0 = the stop, 1 = the end): a raised cosine from 1
 *  down to 0, never above 1 and never below 0. */
export function stopFadeGain(t: number): number {
  if (!(t > 0)) return 1;
  if (t >= 1) return 0;
  return 0.5 + 0.5 * Math.cos(Math.PI * t);
}

export type StopFade = {
  /** Fade this player out, then pause it. A player that is not sounding (or
   *  whose level cannot be read) is paused at once. Safe to call again while
   *  its fade runs: the fade in flight carries on. */
  stop(p: FadePlayer | null | undefined): void;
  /** End a fade in flight NOW: paused, volume back. Safe when none runs. */
  end(): void;
  /** A fade is in flight. */
  readonly fading: boolean;
};

export function createStopFade(clock: FadeClock = realClock): StopFade {
  let cur: { p: FadePlayer; from: number; handle: unknown } | null = null;

  const pause = (p: FadePlayer) => {
    try {
      p.pause?.();
    } catch {
      /* released */
    }
  };

  /** The pause, then the level back to what it was found at. */
  const finish = () => {
    const c = cur;
    if (!c) return;
    cur = null;
    clock.clear(c.handle);
    pause(c.p);
    try {
      c.p.volume = c.from;
    } catch {
      /* released */
    }
  };

  return {
    stop(p) {
      if (!p) return;
      if (cur && cur.p === p) return;
      finish(); // another player's fade ends first (there is one player; this keeps it true)
      let from: unknown;
      let sounding = false;
      try {
        from = p.volume;
        sounding = p.playing === true;
      } catch {
        /* released */
      }
      if (!sounding || typeof from !== 'number' || !(from > 0)) {
        pause(p);
        return;
      }
      const full = from;
      const t0 = clock.now();
      const step = () => {
        const c = cur;
        if (!c || c.p !== p) return;
        const t = (clock.now() - t0) / STOP_FADE_MS;
        if (t >= 1) {
          // Silent first, the pause one tick later: the mixer has taken the level to zero before the pause lands.
          try {
            p.volume = 0;
          } catch {
            /* released */
          }
          c.handle = clock.set(finish, STOP_FADE_TICK_MS);
          return;
        }
        try {
          p.volume = full * stopFadeGain(t);
        } catch {
          finish();
          return;
        }
        c.handle = clock.set(step, STOP_FADE_TICK_MS);
      };
      cur = { p, from: full, handle: clock.set(step, STOP_FADE_TICK_MS) };
    },
    end: finish,
    get fading() {
      return cur !== null;
    },
  };
}
