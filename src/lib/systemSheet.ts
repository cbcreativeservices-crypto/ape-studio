/**
 * holdThroughSystemSheet — "a system sheet WE opened is not leaving the app"
 * (owner 2026-10-09, Pixel: "pressing the save button auto muted the Pixel"),
 * for EVERY share / save sheet, not only the calculator's image share.
 *
 * Android's share chooser is another app's window, so AppState reads
 * 'background' and the leave-the-app mute (AudioOutputGate) fires. The mark
 * (leaveAppMute.expectSystemSheet) tells it this background is ours.
 *
 * WHEN THE MARK ENDS — the part the calc idiom (`finally(endSheet)`) gets
 * wrong for a plain-text share: React Native's Android `Share.share` resolves
 * as soon as the chooser is LAUNCHED, before the app is backgrounded, so
 * ending on resolve cleared the mark before the 'background' it was for.
 *   • the app went away and came back ('active')  → end;
 *   • the open REJECTED (no sheet)                → end;
 *   • it resolved and the platform is not Android → end (iOS sheets are
 *     in-process and resolve on dismissal);
 *   • otherwise the cap (`maxMs`, the mark's own window) ends it.
 * After the mark ends the normal rule applies; AudioOutputGate already
 * re-checks a background that outlived the window.
 *
 * Pure: React Native comes in through `deps` (shareSheet.ts wires it), so the
 * node tests drive it directly.
 */
export type SheetDeps = {
  /** leaveAppMute.expectSystemSheet */
  expect: (maxMs: number) => () => void;
  /** AppState.addEventListener('change', …) */
  onAppState: (cb: (state: string) => void) => { remove: () => void };
  isAndroid: boolean;
  setTimer?: (fn: () => void, ms: number) => unknown;
  clearTimer?: (t: unknown) => void;
};

export const SYSTEM_SHEET_MAX_MS = 60_000;

export function holdThroughSystemSheet<T>(open: () => Promise<T>, deps: SheetDeps, maxMs = SYSTEM_SHEET_MAX_MS): Promise<T> {
  const setTimer = deps.setTimer ?? ((fn: () => void, ms: number) => setTimeout(fn, ms));
  const clearTimer = deps.clearTimer ?? ((t: unknown) => clearTimeout(t as ReturnType<typeof setTimeout>));
  const end = deps.expect(maxMs);
  let finished = false;
  let away = false;
  let sub: { remove: () => void } | null = null;
  let cap: unknown = null;
  const finish = () => {
    if (finished) return;
    finished = true;
    try {
      sub?.remove();
    } catch {
      /* already gone */
    }
    if (cap != null) clearTimer(cap);
    end();
  };
  sub = deps.onAppState((state) => {
    if (state !== 'active') away = true;
    else if (away) finish();
  });
  cap = setTimer(finish, maxMs);
  let run: Promise<T>;
  try {
    run = open();
  } catch (e) {
    finish();
    return Promise.reject(e);
  }
  return Promise.resolve(run).then(
    (v) => {
      if (!deps.isAndroid) finish();
      return v;
    },
    (e) => {
      finish();
      throw e;
    },
  );
}
