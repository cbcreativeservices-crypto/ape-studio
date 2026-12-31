/**
 * A lab's ARRIVAL sound ask is still to come (LabShell publishes it; once asked, its popup is an open Modal). The "First lesson in audio"
 * reminder waits for it: on the Pixel (2026-12-30) the reminder opened in the short wait before the Sound Safety
 * warning, and both were up at once; the warning comes first, alone, and iOS refuses a second Modal.
 */
const pending = new Set<number>();
let last = 0;

/** Starts a wait; call the returned function when the ask is made or will not be (safe to call twice). */
export function holdForArrivalAsk(): () => void {
  const id = ++last;
  pending.add(id);
  return () => void pending.delete(id);
}
export const isArrivalAskPending = (): boolean => pending.size > 0;
