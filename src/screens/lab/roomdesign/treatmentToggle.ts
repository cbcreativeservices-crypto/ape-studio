/**
 * Room Design, ADD TREATMENT: the ON/OFF rule for the item buttons and the
 * RESET (owner 2026-12-11: "once added, tapping it again does not remove it,
 * and there is no way to start over").
 *
 * The cause was the double-tap guard in modTreatment's addKind / addTraps: a
 * second tap found the item already in its spot (sameSpot / the taken-corner
 * set) and kept the list as it was, so the button could only ever ADD. Now a
 * kind button is a toggle judged on the LATEST list: the room has that kind
 * → every item of that kind comes out; it has none → the new one goes in.
 * Everything the screen shows (plan, side view, RT60, TREATED, VS BARE) is
 * analysed from `design.treatment`, so taking an item out of the list puts
 * every readout back to the room without it.
 */
import type { RoomDesign, Treatment } from './roomModel';

/** The ADD tray buttons that switch an item kind in and out of the room.
 *  ABSORB NEXT is not one: it steps to the next untreated reflection point
 *  each tap; its panels come out with REMOVE (ITEMS) or RESET TREATMENT. */
export const TOGGLE_KINDS = ['basstrap', 'cloud', 'rug', 'diffuser', 'gobo'] as const satisfies readonly Treatment['kind'][];
export type ToggleKind = (typeof TOGGLE_KINDS)[number];

export function hasKind(ts: readonly Treatment[], kind: Treatment['kind']): boolean {
  return ts.some((t) => t.kind === kind);
}

/** In → out, out → in. `make` builds what goes in (bass traps: the free
 *  corners), judged against the list it is given; an empty make changes
 *  nothing. */
export function toggleKind(ts: Treatment[], kind: ToggleKind, make: (ts: Treatment[]) => Treatment[]): Treatment[] {
  if (hasKind(ts, kind)) return ts.filter((t) => t.kind !== kind);
  const add = make(ts);
  return add.length ? [...ts, ...add] : ts;
}

/** RESET TREATMENT: the room as it was before any treatment went in. The
 *  room, speakers and listening position stay (NEW ROOM in CREATE is the
 *  reset for those). */
export function clearTreatment(d: RoomDesign): RoomDesign {
  return { ...d, treatment: [] };
}

export const RESET_TREATMENT = {
  button: 'RESET TREATMENT',
  title: 'Reset treatment?',
  body: 'Take every treatment item out of this room: absorbers, bass traps, the ceiling cloud, the rug, diffusers and freestanding panels. The room, the speakers and the listening position stay as they are. Saved designs are not touched.',
  yes: 'RESET',
} as const;

/** The ADD tray's line that says how the buttons work. */
export const TOGGLE_HINT = 'A lit ● means the item is in the room: tap its button again to take it out. ○ means the item is not in the room yet. RESET TREATMENT takes every item out.';
