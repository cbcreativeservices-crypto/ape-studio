/**
 * Lesson 14 drawing, WHERE THINGS ARE: a top-down floor map of the fictional
 * Juniper Street Theater (stage at the top, the audience facing it, so house
 * left is the left of the map). Rooms, the exits E1 to E3, the alternative
 * route from the mix position, the assembly area at the far end of the
 * parking lot, and lettered markers for the AED, the first-aid kit, the alarm
 * point and the emergency lead. No person and no injury is drawn.
 *
 * Every place matches data/lesson14 (figure.key and the "find it" cards).
 * Design units, origin top-left, y down, box 360 × 340. Pure, zero React.
 */
import type { FigLabel, KeySwatch } from '../../../grounding/art/figureKey/types';
import { INK } from '../../../grounding/art/figureKey/types';

export const BOX = { w: 360, h: 340 } as const;

export const EXIT_GREEN = '#5bff85';
export const ROUTE_GREEN = '#7fe0a0';
export const AED_RED = '#ff8a7a';

/** The building and its rooms. */
export const BUILDING = { x: 8, y: 8, w: 280, h: 248 } as const;
export const ROOMS = {
  wing: { x: 14, y: 14, w: 52, h: 62, name: 'WING' },
  stage: { x: 70, y: 14, w: 160, h: 54, name: 'STAGE' },
  pit: { x: 70, y: 70, w: 160, h: 10, name: 'PIT' },
  corridor: { x: 234, y: 14, w: 48, h: 108, name: 'BACKSTAGE CORRIDOR' },
  equipment: { x: 234, y: 126, w: 48, h: 66, name: 'EQUIPMENT ROOM' },
  seating: { x: 14, y: 86, w: 216, h: 110, name: 'SEATING' },
  lobby: { x: 14, y: 200, w: 268, h: 50, name: 'LOBBY' },
  boxOffice: { x: 236, y: 203, w: 44, h: 26, name: 'BOX OFFICE' },
} as const;
export const MIX = { x: 98, y: 174, w: 58, h: 18 } as const;
export const DOCK = { x: 292, y: 14, w: 60, h: 64 } as const;
export const LOT = { x: 8, y: 266, w: 344, h: 70 } as const;
export const ASSEMBLY = { x: 282, y: 280, w: 64, h: 50 } as const;

/** Seat rows (short strokes across the seating). */
export const ROWS = Array.from({ length: 6 }, (_, i) => 98 + i * 12);

/** Exits: a gap in the wall with a green chip. */
export const EXITS = [
  { id: 'E1', cx: 150, cy: 256, wall: 'h' as const, chip: { x: 136, y: 240 } },
  { id: 'E2', cx: 8, cy: 140, wall: 'v' as const, chip: { x: 14, y: 132 } },
  // beside its door, inside the dock: under the dock's name, above its striped edge (S-ART2-026)
  { id: 'E3', cx: 288, cy: 46, wall: 'v' as const, chip: { x: 294, y: 50 } },
] as const;

/** The alternative route: from the mix position to E2 (dashed). It stops
 *  under the E2 chip, so the chip stays readable (S-ART2-005). */
export const ALT_ROUTE = 'M98 183 L36 183 L36 150';

/** Lettered markers (center, short letters, color). */
export const MARKERS = [
  { id: 'aed', cx: 222, cy: 214, text: 'AED', color: AED_RED, r: 11 },
  { id: 'first_aid', cx: 40, cy: 58, text: '+', color: EXIT_GREEN, r: 9 },
  // clear of the alarm pull station it marks (the small box at x 14–19, y 117–124; S-ART2-027)
  { id: 'alarm', cx: 30, cy: 109, text: 'AL', color: '#ffc64d', r: 9 },
  { id: 'lead', cx: 46, cy: 232, text: 'EL', color: '#9fd0ff', r: 9 },
  // 5 units higher than it was: the two-line ASSEMBLY / AREA words fit under it, inside the box (S-ART2-025)
  { id: 'assembly', cx: 314, cy: 293, text: 'AS', color: EXIT_GREEN, r: 10 },
] as const;

export const LABELS: readonly FigLabel[] = [
  { x: ROOMS.stage.x + ROOMS.stage.w / 2, y: 30, text: 'STAGE', fs: 11, color: INK.title, align: 'center', w: 120 },
  { x: ROOMS.pit.x + ROOMS.pit.w / 2, y: 69, text: 'PIT', fs: 9, color: INK.muted, align: 'center', w: 60 },
  { x: ROOMS.wing.x + ROOMS.wing.w / 2, y: 18, text: 'SM DESK', fs: 9, color: INK.text, align: 'center', w: 52 },
  { x: ROOMS.corridor.x + ROOMS.corridor.w / 2, y: 52, text: 'BACKSTAGE CORRIDOR', fs: 9, color: INK.text, align: 'center', w: 58 },
  { x: ROOMS.equipment.x + ROOMS.equipment.w / 2, y: 140, text: 'EQUIPMENT ROOM', fs: 9, color: INK.text, align: 'center', w: 58 },
  { x: 130, y: 120, text: 'SEATING', fs: 10, color: INK.muted, align: 'center', w: 100 },
  { x: MIX.x + MIX.w / 2, y: MIX.y + 3, text: 'MIX', fs: 9.5, color: INK.title, align: 'center', w: MIX.w },
  { x: 120, y: 206, text: 'LOBBY', fs: 10, color: INK.muted, align: 'center', w: 80 },
  { x: ROOMS.boxOffice.x + ROOMS.boxOffice.w / 2, y: 204, text: 'BOX OFFICE', fs: 9, color: INK.text, align: 'center', w: 44 },
  // two lines (LOADING / DOCK): one line was wider than the dock on a narrow phone (S-ART2-025)
  { x: DOCK.x + DOCK.w / 2, y: 22, text: 'LOADING DOCK', fs: 9, color: INK.text, align: 'center', w: 40 },
  { x: 20, y: 300, text: 'PARKING LOT', fs: 10, color: INK.muted, align: 'left', w: 120 },
  // two lines (ASSEMBLY / AREA) under the AS marker: one line was wider than the box on a narrow phone (S-ART2-025)
  { x: ASSEMBLY.x + ASSEMBLY.w / 2, y: 303, text: 'ASSEMBLY AREA', fs: 9, color: EXIT_GREEN, align: 'center', w: 44 },
  ...EXITS.map((e): FigLabel => ({ x: e.chip.x + 12, y: e.chip.y + 1, text: e.id, fs: 9.5, color: '#0b1a10', align: 'center', w: 24 })),
  ...MARKERS.map((m): FigLabel => ({ x: m.cx, y: m.cy - (m.text.length > 2 ? 5.5 : 6), text: m.text, fs: m.text.length > 2 ? 9 : 9.5, color: m.color, align: 'center', w: 26 })),
  { x: 40, y: 186, text: 'ALT. ROUTE', fs: 9, color: ROUTE_GREEN, align: 'left', w: 60 },
];

/** One swatch per figure.key line (data/lesson14), same order. */
export const KEY_SWATCHES: readonly KeySwatch[] = [
  { kind: 'chip', text: 'E1–3', color: EXIT_GREEN },
  { kind: 'line', color: ROUTE_GREEN, dash: true },
  { kind: 'letter', text: 'AS', color: EXIT_GREEN },
  { kind: 'letter', text: 'AED', color: AED_RED },
  { kind: 'letter', text: '+', color: EXIT_GREEN },
  { kind: 'letter', text: 'AL', color: '#ffc64d' },
  { kind: 'letter', text: 'EL', color: '#9fd0ff' },
  { kind: 'stop' },
];

/** Where the walk lights the exits (E2, the mix position and E1) and the AED. */
export const MARK_EXITS = { x: 0, y: 126, w: 172, h: 140 } as const;
export const MARK_AED = { x: 206, y: 198, w: 34, h: 32 } as const;
