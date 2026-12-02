/**
 * Pro Audio Safety Lab, page group A drawings — the shared ink and shapes.
 * PURE, zero React (the geometry files and the test import it).
 *
 * People (owner decision S10): the Grounding lab has no approved figure
 * component, so a person is a plan-view POSITION MARK (a small round mark,
 * as on a floor plan) with a word beside it, always drawn clear of every
 * hazard. No body, no hands.
 */
export const SA_INK = {
  crew: '#7fd4ff',
  performer: '#c9a6ff',
  public: '#ffd479',
  lead: '#ffc64d',
  exit: '#5bff85',
  exitFill: 'rgba(91,255,133,0.14)',
  access: '#7fd4ff',
  cable: '#ffb347',
  stop: '#ff6b5e',
  stopFill: 'rgba(255,107,94,0.16)',
  vehicle: '#ff8a1e',
  vehicleFill: 'rgba(255,138,30,0.13)',
  wet: 'rgba(111,168,255,0.38)',
  edge: '#ffd479',
  grip: '#cfb46a',
  floor: '#14161b',
  floorEdge: '#33363e',
  stage: '#17140f',
  stageEdge: '#3f382b',
  gear: '#3a3d45',
  gearEdge: '#9a9faa',
  title: '#ffc64d',
  text: '#e6e6e6',
  muted: '#9a9ca5',
  ok: '#5bff85',
  warn: '#ffb347',
} as const;

/** A rectangle in design units. */
export type Box = { x: number; y: number; w: number; h: number };

/** A part of a drawing that the walk names on its own (a WalkAnchor laid over
 *  the canvas at this box). */
export type Zone = Box & { anchor: `sa.${string}` };
