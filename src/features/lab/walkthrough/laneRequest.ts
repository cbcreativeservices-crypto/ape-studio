/**
 * laneRequest — the walk asks the rack to put a control's slider on the lane
 * (owner 2026-12-01: "sliders should already be out and visible when the
 * corresponding button/call out for it is open. It should not require an
 * extra click to open up the slider").
 *
 * The walk host calls requestLane('<name>') when a card or step centres on
 * 'lane:<name>'; a mounted RackUnit binds the fader whose walk anchor is that
 * name (after the finger lifts, if the lane is in use). No rack, no listener:
 * nothing happens. Pure and tiny, so it adds nothing to the start graph.
 */
type Listener = (name: string) => void;

const listeners = new Set<Listener>();

export function requestLane(name: string): void {
  for (const l of listeners) l(name);
}

export function onLaneRequest(l: Listener): () => void {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

/** The slider a view centres on: the first 'lane:<name>' among its anchors. */
export function laneOf(anchors: readonly string[]): string | null {
  for (const a of anchors) if (a.startsWith('lane:')) return a.slice(5);
  return null;
}
