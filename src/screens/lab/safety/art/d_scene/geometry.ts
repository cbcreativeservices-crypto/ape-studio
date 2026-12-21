/**
 * Safety Inspector scenes — WHERE THINGS ARE, for all eight environments
 * (Lesson 15 and the final inspection). Schematic top-down plans: rooms,
 * zones and fixtures as plain shapes, each fixture tied to one line of the
 * environment's KEY (data/environments.ts figure.key, same order — one swatch
 * per key line, pinned by test/screenGuide_safetyD_20261201). The objects
 * themselves are lettered badges the page lays over the plan at each
 * object's `at` position (objectPoint); the plan draws no hazard state, so a
 * drawing never gives an answer away. No person is drawn (S10), no hands, no
 * injury, nothing flashes, no sound.
 *
 * Design units, origin top-left, y down, box 360 × 270. Pure, zero React.
 */
import type { FigLabel, KeySwatch } from '../../../grounding/art/figureKey/types';
import type { EnvironmentId } from '../../labTypes';

export const BOX = { w: 360, h: 270 } as const;
/** The plan area the objects' 0–1 positions map into. */
export const AREA = { x: 8, y: 8, w: 344, h: 254 } as const;

/** Where an object's badge sits, in design units. */
export function objectPoint(at: { x: number; y: number }): { x: number; y: number } {
  return { x: AREA.x + at.x * AREA.w, y: AREA.y + at.y * AREA.h };
}

/** The real object a rect is drawn as (art pass 2026-12-02): neutral
 *  equipment and rooms only, never a hazard state. Undefined = a plain zone. */
export type Obj =
  | 'shell' | 'room' | 'booth' | 'console' | 'desk' | 'speaker' | 'rack' | 'hp' | 'stage' | 'flown' | 'pit' | 'stairs' | 'stand' | 'wedge'
  | 'platform' | 'lamp' | 'seats' | 'aisle' | 'storage' | 'rug' | 'panel' | 'ramp' | 'protector' | 'roofstage' | 'foh' | 'tower' | 'distro'
  | 'tent' | 'building' | 'rest' | 'strip' | 'couch' | 'charger' | 'laptop' | 'ceilspk' | 'ladder' | 'ebox' | 'stock' | 'holding'
  | 'cabinet' | 'lane' | 'trailer' | 'van';
/** How a line is drawn: an exit door leaf, a door, a cable channel, a stage
 *  lip, a drape, a queue line, a dock edge or a cord. Undefined = plain. */
export type LineObj = 'exit' | 'door' | 'channel' | 'lip' | 'drape' | 'queue' | 'dock' | 'cord';

export type Shape =
  | { kind: 'rect'; x: number; y: number; w: number; h: number; fill: string; stroke: string; dash?: true; key?: number; obj?: Obj; floor?: 'wood' | 'carpet' | 'concrete' | 'grass' }
  | { kind: 'line'; d: string; color: string; width: number; dash?: true; key?: number; obj?: LineObj; /** A dock edge's bumpers (y). */ bumpers?: readonly number[] }
  | { kind: 'arrow'; x1: number; y1: number; x2: number; y2: number; color: string; key?: number };

export type SceneDef = { shapes: readonly Shape[]; labels: readonly FigLabel[] };

const FLOOR = { fill: '#121419', stroke: '#3e424c' } as const;
const ROOM = { fill: '#15171c', stroke: '#4a4e58' } as const;
const SEATS = { fill: '#17191f', stroke: '#2a2d35' } as const;
const EXIT = '#5bff85';
const L = '#9a9ca5';

const room = (x: number, y: number, w: number, h: number, obj: Obj = 'room'): Shape => ({ kind: 'rect', x, y, w, h, ...ROOM, obj });
/**
 * The meeting-room table, measured from its room's corner (the Commercial Installation plan; the only
 * 'room'). IT SITS UNDER THE CEILING SPEAKER (owner answer C4, 2026-12-15), as the object's words say: "the
 * meeting room table sits underneath". It used to stand at dx 12, to the speaker's left and clear of it on
 * purpose, so the plan showed nobody sitting under the unverified load. The speaker (x 276 to 290, y 56 to
 * 70 on the plan) is over the table's left part, 2 units in from its end and on its center line; the table
 * starts right of the speaker's badge, also on a 320-wide phone, where the badge is drawn largest.
 */
export const ROOM_TABLE = { dx: 54, dy: 36, w: 42, h: 22 } as const;
const lab = (x: number, y: number, text: string, w = 90, color = L): FigLabel => ({ x, y, text, w, fs: 9, color });
/** The word EXIT beside an exit door in the right wall: it ENDS at x 340,
 *  just inside the door (art audit S-ART1-003; it used to start 70 units to
 *  the left of the door, out in the room). */
const exitLab = (y: number): FigLabel => ({ ...lab(340, y, 'EXIT', 84), align: 'right' });

export const SCENES: Readonly<Record<EnvironmentId, SceneDef>> = {
  // ── Recording studio ─────────────────────────────────────────────────────
  studio: {
    shapes: [
      { kind: 'rect', x: 14, y: 14, w: 332, h: 242, ...FLOOR, obj: 'shell', floor: 'carpet' },
      room(14, 14, 110, 150, 'booth'),
      { kind: 'rect', x: 140, y: 64, w: 74, h: 32, fill: '#2a2d35', stroke: '#9a9faa', key: 0, obj: 'console' },
      { kind: 'rect', x: 196, y: 116, w: 64, h: 20, fill: '#2b2418', stroke: '#cfb46a', key: 1, obj: 'desk' },
      { kind: 'rect', x: 280, y: 58, w: 22, h: 16, fill: '#1c1e23', stroke: '#e6e6e6', key: 2, obj: 'speaker' },
      { kind: 'line', d: 'M124 116 V154', color: '#ffc64d', width: 4, key: 3, obj: 'door' },
      { kind: 'line', d: 'M346 148 V184', color: EXIT, width: 4, key: 4, obj: 'exit' },
      // Along the base of the bottom wall, as the words say (pass 2 again, S2-D-010): the 7-unit tray lies on the floor, y 244.5 to 251.5, against the wall's inner face at y 252.
      { kind: 'line', d: 'M18 248 H176', color: '#9a9ca5', width: 3, dash: true, key: 5, obj: 'channel' },
      { kind: 'rect', x: 18, y: 76, w: 10, h: 18, fill: '#1b2a40', stroke: '#6fa8ff', key: 6, obj: 'hp' },
      { kind: 'rect', x: 196, y: 196, w: 34, h: 16, fill: '#1c1e23', stroke: '#5a5f6a', obj: 'rack' },
    ],
    labels: [lab(18, 18, 'VOCAL BOOTH'), lab(130, 18, 'CONTROL ROOM'), exitLab(186), lab(234, 198, 'RACK', 60)],
  },

  // ── Theater and live sound ───────────────────────────────────────────────
  theater: {
    shapes: [
      { kind: 'rect', x: 14, y: 14, w: 332, h: 242, ...FLOOR, obj: 'shell', floor: 'concrete' },
      { kind: 'rect', x: 40, y: 18, w: 266, h: 188, fill: '#1a1712', stroke: '#4a4234', obj: 'stage' },
      { kind: 'rect', x: 160, y: 22, w: 42, h: 12, fill: '#1c1e23', stroke: '#c9a6ff', dash: true, key: 0, obj: 'flown' },
      { kind: 'rect', x: 60, y: 208, w: 220, h: 16, fill: '#0b0c0f', stroke: '#2a2d35', obj: 'pit' },
      { kind: 'line', d: 'M40 206 H306', color: '#ff8a1e', width: 3, key: 1, obj: 'lip' },
      { kind: 'rect', x: 16, y: 126, w: 22, h: 42, fill: '#22252c', stroke: '#9a9ca5', key: 2, obj: 'stairs' },
      { kind: 'line', d: 'M346 116 V154', color: EXIT, width: 4, key: 3, obj: 'exit' },
      { kind: 'rect', x: 262, y: 168, w: 12, h: 12, fill: '#1c1e23', stroke: '#e6e6e6', key: 4, obj: 'stand' },
      { kind: 'rect', x: 124, y: 104, w: 22, h: 12, fill: '#0f1a2b', stroke: '#9fd0ff', key: 5, obj: 'wedge' },
      { kind: 'rect', x: 196, y: 52, w: 58, h: 46, fill: '#1d1a12', stroke: '#cfb46a', dash: true, key: 6, obj: 'platform' },
      { kind: 'rect', x: 70, y: 180, w: 10, h: 10, fill: '#ffc64d', stroke: '#ffe29a', key: 7, obj: 'lamp' },
      { kind: 'rect', x: 40, y: 230, w: 266, h: 24, ...SEATS, obj: 'seats' },
    ],
    labels: [lab(46, 22, 'STAGE'), lab(232, 210, 'PIT', 60), lab(46, 236, 'HOUSE'), exitLab(158)],
  },

  // ── House of worship ─────────────────────────────────────────────────────
  worship: {
    shapes: [
      { kind: 'rect', x: 14, y: 14, w: 332, h: 242, ...FLOOR, obj: 'shell', floor: 'wood' },
      { kind: 'rect', x: 110, y: 16, w: 170, h: 52, fill: '#1a1712', stroke: '#cfb46a', key: 0, obj: 'stage' },
      { kind: 'rect', x: 96, y: 100, w: 68, h: 54, ...SEATS, obj: 'seats' },
      { kind: 'rect', x: 196, y: 100, w: 50, h: 110, ...SEATS, obj: 'seats' },
      { kind: 'rect', x: 168, y: 96, w: 24, h: 158, fill: '#151a24', stroke: '#6fa8ff', dash: true, key: 1, obj: 'aisle' },
      { kind: 'line', d: 'M346 82 V118', color: EXIT, width: 4, key: 2, obj: 'exit' },
      { kind: 'rect', x: 122, y: 176, w: 44, h: 18, fill: '#2a2d35', stroke: '#9a9faa', key: 3, obj: 'console' },
      { kind: 'rect', x: 300, y: 128, w: 14, h: 20, fill: '#1c1e23', stroke: '#e6e6e6', key: 4, obj: 'speaker' },
      { kind: 'rect', x: 14, y: 176, w: 58, h: 80, fill: '#16181d', stroke: '#9a9ca5', key: 5, obj: 'storage' },
      // Along the left side wall, as the words say (S2-D-010): the tray lies on the floor, x 18.5 to 25.5, against the wall's inner face at x 18.
      { kind: 'line', d: 'M22 96 V176', color: '#9a9ca5', width: 3, dash: true, key: 6, obj: 'channel' },
      { kind: 'rect', x: 256, y: 160, w: 84, h: 52, fill: '#141a14', stroke: '#3e4a3e', dash: true, obj: 'rug' },
    ],
    labels: [lab(116, 20, 'STAGE'), lab(18, 242, 'STORAGE', 54), exitLab(120), lab(260, 214, 'CHILDREN’S AREA', 84)],
  },

  // ── Corporate AV ─────────────────────────────────────────────────────────
  corporate: {
    shapes: [
      { kind: 'rect', x: 14, y: 14, w: 332, h: 242, ...FLOOR, obj: 'shell', floor: 'carpet' },
      { kind: 'rect', x: 130, y: 16, w: 100, h: 38, fill: '#1a1712', stroke: '#cfb46a', key: 0, obj: 'stage' },
      { kind: 'rect', x: 52, y: 86, w: 14, h: 20, fill: '#1c1e23', stroke: '#e6e6e6', key: 1, obj: 'speaker' },
      { kind: 'rect', x: 292, y: 30, w: 14, h: 20, fill: '#1c1e23', stroke: '#e6e6e6', obj: 'speaker' },
      { kind: 'rect', x: 72, y: 96, w: 90, h: 100, ...SEATS, obj: 'seats' },
      { kind: 'rect', x: 198, y: 96, w: 90, h: 100, ...SEATS, obj: 'seats' },
      { kind: 'rect', x: 168, y: 92, w: 24, h: 112, fill: '#151a24', stroke: '#6fa8ff', dash: true, key: 2, obj: 'aisle' },
      { kind: 'line', d: 'M346 76 V112', color: EXIT, width: 4, key: 3, obj: 'exit' },
      { kind: 'line', d: 'M336 70 V118', color: '#c9a6ff', width: 2, dash: true, obj: 'drape' },
      { kind: 'line', d: 'M20 214 H120', color: '#9fd0ff', width: 3, dash: true, key: 4, obj: 'queue' },
      { kind: 'rect', x: 180, y: 214, w: 70, h: 38, fill: '#1d1a14', stroke: '#cfb46a', key: 5, obj: 'ramp' },
      { kind: 'rect', x: 96, y: 16, w: 20, h: 14, fill: '#2b2418', stroke: '#ffc64d', key: 6, obj: 'panel' },
      { kind: 'rect', x: 302, y: 230, w: 36, h: 8, fill: '#3a2a14', stroke: '#ff8a1e', key: 7, obj: 'protector' },
    ],
    labels: [lab(136, 20, 'STAGE'), exitLab(122), lab(20, 200, 'REGISTRATION'), lab(262, 242, 'SERVICE', 46)],
  },

  // ── Outdoor festival ─────────────────────────────────────────────────────
  festival: {
    shapes: [
      { kind: 'rect', x: 14, y: 14, w: 332, h: 242, fill: '#10140f', stroke: '#2e3a2e', obj: 'shell', floor: 'grass' },
      { kind: 'rect', x: 160, y: 96, w: 92, h: 60, fill: '#1d1a14', stroke: '#cfb46a', key: 0, obj: 'roofstage' },
      { kind: 'rect', x: 200, y: 16, w: 40, h: 22, fill: '#0f1a2b', stroke: '#9fd0ff', key: 1, obj: 'foh' },
      // Out in the crowd area at front-of-house depth, not beside the stage (pass 2 again, S2-D-009: a delay tower stands farther back).
      { kind: 'rect', x: 316, y: 24, w: 16, h: 32, fill: '#1c1e23', stroke: '#e6e6e6', key: 2, obj: 'tower' },
      { kind: 'rect', x: 112, y: 168, w: 16, h: 14, fill: '#2b1e10', stroke: '#ff8a1e', key: 3, obj: 'distro' },
      { kind: 'rect', x: 66, y: 80, w: 56, h: 40, fill: '#1a1520', stroke: '#c9a6ff', dash: true, key: 4, obj: 'tent' },
      { kind: 'rect', x: 14, y: 140, w: 52, h: 42, fill: '#16181d', stroke: '#e6e6e6', key: 5, obj: 'building' },
      { kind: 'rect', x: 236, y: 214, w: 74, h: 38, fill: '#14201a', stroke: '#5bff85', dash: true, key: 6, obj: 'rest' },
      { kind: 'arrow', x1: 18, y1: 74, x2: 60, y2: 74, color: '#6fa8ff', key: 7 },
    ],
    labels: [lab(166, 159, 'STAGE'), lab(244, 20, 'FOH', 40), lab(72, 124, 'TENT', 50), lab(18, 186, 'SHELTER', 60), lab(270, 200, 'REST AREA', 80), lab(18, 80, 'STORM', 50)],
  },

  // ── Home studio and podcast ──────────────────────────────────────────────
  home_studio: {
    shapes: [
      { kind: 'rect', x: 14, y: 14, w: 332, h: 242, ...ROOM, obj: 'shell', floor: 'wood' },
      // Three strips, one plugged into the next, reaching under the desk's left end (drawn before the desk, so it
      // covers their last part), as the object's words say (owner answer R3, 2026-12-20: two were drawn, out on the
      // floor). Each cord leaves its strip's left end and ends in its plug: the first at the wall, the second on the
      // first strip, the third on the second.
      { kind: 'rect', x: 72, y: 112, w: 26, h: 8, fill: '#2b1e10', stroke: '#ff8a1e', key: 1, obj: 'strip' },
      { kind: 'rect', x: 72, y: 126, w: 26, h: 8, fill: '#2b1e10', stroke: '#ff8a1e', obj: 'strip' },
      { kind: 'rect', x: 72, y: 140, w: 26, h: 8, fill: '#2b1e10', stroke: '#ff8a1e', obj: 'strip' },
      { kind: 'rect', x: 90, y: 112, w: 160, h: 38, fill: '#2b2418', stroke: '#cfb46a', key: 0, obj: 'desk' },
      { kind: 'line', d: 'M72 114 H20', color: '#ff8a1e', width: 1.6, obj: 'cord' },
      { kind: 'line', d: 'M72 130 H62 V118 H75', color: '#ff8a1e', width: 1.6, obj: 'cord' },
      { kind: 'line', d: 'M72 144 H62 V132.5 H75', color: '#ff8a1e', width: 1.6, obj: 'cord' },
      { kind: 'rect', x: 262, y: 124, w: 70, h: 58, fill: '#1a1622', stroke: '#8a7aa8', key: 2, obj: 'couch' },
      { kind: 'line', d: 'M148 256 H212', color: EXIT, width: 4, key: 3, obj: 'door' },
      { kind: 'rect', x: 318, y: 74, w: 16, h: 10, fill: '#2b2418', stroke: '#ffc64d', key: 4, obj: 'charger' },
      { kind: 'rect', x: 124, y: 84, w: 24, h: 14, fill: '#0f1a2b', stroke: '#9fd0ff', key: 5, obj: 'laptop' },
    ],
    labels: [lab(96, 152, 'DESK', 60), lab(268, 184, 'COUCH', 60), lab(214, 242, 'TO THE HALL', 90)],
  },

  // ── Commercial installation ──────────────────────────────────────────────
  install: {
    shapes: [
      { kind: 'rect', x: 14, y: 14, w: 332, h: 242, ...FLOOR, obj: 'shell', floor: 'concrete' },
      { kind: 'rect', x: 160, y: 24, w: 50, h: 230, fill: '#151a24', stroke: '#6fa8ff', dash: true, key: 0 },
      room(220, 16, 126, 96),
      { kind: 'rect', x: 276, y: 56, w: 14, h: 14, fill: '#1c1e23', stroke: '#e6e6e6', key: 1, obj: 'ceilspk' },
      { kind: 'rect', x: 166, y: 74, w: 38, h: 26, fill: '#1d1a12', stroke: '#cfb46a', key: 2, obj: 'platform' },
      { kind: 'rect', x: 86, y: 96, w: 12, h: 30, fill: '#22252c', stroke: '#ff8a1e', key: 3, obj: 'ladder' },
      { kind: 'rect', x: 332, y: 132, w: 12, h: 22, fill: '#2b2418', stroke: '#ffc64d', key: 4, obj: 'ebox' },
      { kind: 'rect', x: 184, y: 236, w: 22, h: 14, fill: '#2b1e10', stroke: '#cf8a3a', key: 5, obj: 'stock' },
      { kind: 'rect', x: 290, y: 196, w: 52, h: 56, fill: '#141a14', stroke: '#5bff85', dash: true, key: 6, obj: 'holding' },
      { kind: 'rect', x: 16, y: 192, w: 22, h: 40, fill: '#1c1e23', stroke: '#9a9ca5', key: 7, obj: 'cabinet' },
    ],
    labels: [lab(226, 98, 'MEETING ROOM'), lab(110, 30, 'CORRIDOR', 48), lab(256, 184, 'HOLDING', 84)],
  },

  // ── Touring load-in and load-out ─────────────────────────────────────────
  // The trailer stands REAR TO THE DOCK (owner answer R4, 2026-12-20: it stood side-on, its long side along the
  // dock edge, inside the building). The dock edge is the building's right wall; the trailer is outside, flush to the
  // bumpers (the plan never draws the gap: that is the object's hazard), and its front runs off the plan. At the
  // plan's scale (the van is 44 long) a trailer is far longer than the yard shown.
  touring: {
    shapes: [
      { kind: 'rect', x: 14, y: 14, w: 278, h: 242, ...FLOOR, obj: 'shell', floor: 'concrete' },
      { kind: 'line', d: 'M14 90 V128', color: EXIT, width: 4, key: 0, obj: 'exit' },
      { kind: 'rect', x: 150, y: 190, w: 136, h: 22, fill: '#141a14', stroke: '#5bff85', dash: true, key: 1, obj: 'lane' },
      { kind: 'rect', x: 190, y: 24, w: 48, h: 160, fill: '#1d1a10', stroke: '#ffc64d', dash: true, key: 2, obj: 'lane' },
      { kind: 'rect', x: 106, y: 150, w: 44, h: 34, fill: '#1d1a14', stroke: '#cfb46a', key: 3, obj: 'ramp' },
      { kind: 'line', d: 'M290 26 V214', color: '#ff8a1e', width: 3, key: 4, obj: 'dock', bumpers: [40, 64] },
      { kind: 'rect', x: 296.4, y: 35, w: 80, h: 34, fill: '#1c1e23', stroke: '#9a9faa', key: 5, obj: 'trailer' },
      { kind: 'rect', x: 48, y: 210, w: 92, h: 42, fill: '#16181d', stroke: '#9a9ca5', dash: true, key: 6 },
      { kind: 'rect', x: 20, y: 20, w: 44, h: 20, fill: '#1c1e23', stroke: '#e6e6e6', key: 7, obj: 'van' },
    ],
    labels: [lab(18, 150, 'STAGE DOOR', 70), { ...lab(186, 108, 'LIFT TRUCK', 60), align: 'right' }, lab(250, 214, 'WALK', 34), lab(112, 132, 'RAMP', 40), lab(260, 152, 'DOCK', 26), lab(302, 90, 'OUTSIDE', 50), lab(54, 196, 'STAGING', 80)],
  },
};

/** The KEY's swatch for each key line, read from the shape that carries it. */
export function keySwatches(env: EnvironmentId, keyCount: number): KeySwatch[] {
  const out: KeySwatch[] = [];
  for (let i = 0; i < keyCount; i++) {
    const s = SCENES[env].shapes.find((x) => x.key === i);
    if (!s) out.push({ kind: 'box', fill: 'transparent', stroke: '#3e424c' });
    else if (s.kind === 'rect') out.push({ kind: 'box', fill: s.fill, stroke: s.stroke });
    else if (s.kind === 'line') out.push({ kind: 'line', color: s.color, ...(s.dash ? { dash: true as const } : null), width: Math.min(4, s.width) });
    else out.push({ kind: 'arrow', color: s.color });
  }
  return out;
}

/** Key indices the scene actually draws (the test pins one per key line). */
export function drawnKeys(env: EnvironmentId): number[] {
  return SCENES[env].shapes.filter((s) => s.key !== undefined).map((s) => s.key!);
}
