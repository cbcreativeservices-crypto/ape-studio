/**
 * THE CALCULATOR FIRST, THEN ITS INTRO (owner 2026-12-09: "opening a
 * calculator shows its intro popup over a black screen before the calculator
 * renders behind it").
 *
 * The first-visit intro card (ScreenGuideHost) presents WITH the page
 * (SCREEN_INTRO_SETTLE_MS = 0), so on a calculator it came up inside the
 * push, before the calculator's own screen had painted, and the student saw
 * the card over an empty screen. The house rule for a popup that must wait for
 * another surface is a `hold`: a calculator screen passes this hook's value as
 * its ScreenGuideHost `hold` until
 *   1. the slide that opened it has finished (transitionEnd; a fallback after
 *      CALC_INTRO_PAINT_FALLBACK_MS if that event never comes),
 *   2. any popup that was closing as it opened has finished its fade
 *      (rootModalHoldMs: never present during a dismiss), and
 *   3. one more macrotask (runSoon), so the painted frame is on screen.
 * `hold` DEFERS, it never retires: the card stays owed and comes up right
 * after. Labs are untouched (their hosts pass no such hold).
 */
import { useEffect, useState } from 'react';
import { rootModalHoldMs } from '../../../components/DimModal';
import { runSoon, type SoonHandle } from '../../../lib/afterInteractions';

/** Longest a calculator's intro waits for the opening slide's transitionEnd. */
export const CALC_INTRO_PAINT_FALLBACK_MS = 600;

type TransitionSource = { addListener: (e: 'transitionEnd', cb: () => void) => () => void };

/** True while the calculator screen has not yet painted: pass as the
 *  ScreenGuideHost `hold`. */
export function useCalcIntroHold(navigation: unknown): boolean {
  const [held, setHeld] = useState(true);
  useEffect(() => {
    if (!held) return undefined;
    let done = false;
    let fade: ReturnType<typeof setTimeout> | null = null;
    let soon: SoonHandle | null = null;
    const release = () => {
      if (done) return;
      done = true;
      const paint = () => {
        soon = runSoon(() => setHeld(false));
      };
      const wait = rootModalHoldMs();
      if (wait > 0) fade = setTimeout(paint, wait);
      else paint();
    };
    const off = (navigation as TransitionSource).addListener('transitionEnd', release);
    const t = setTimeout(release, CALC_INTRO_PAINT_FALLBACK_MS);
    return () => {
      done = true;
      off();
      clearTimeout(t);
      if (fade) clearTimeout(fade);
      soon?.cancel();
    };
  }, [held, navigation]);
  return held;
}
