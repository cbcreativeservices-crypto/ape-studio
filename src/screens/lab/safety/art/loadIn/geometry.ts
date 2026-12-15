/**
 * Lesson 5 drawing — WHERE THINGS ARE: a fictional load-in map and five
 * equipment cards.
 *
 *   THE MAP  the truck, a loading ramp, a corridor with a door threshold and a
 *            tight corner, the stage with its set-down area and a low riser
 *            where two cases sit with a narrow gap (the PINCH marker). The
 *            route is dashed. A cart and a hand truck (rated handling aids)
 *            with crew position marks beside them; the CREW LEAD mark near
 *            the riser. People are position marks, no body, no hands.
 *   THE CARDS five items, each with its illustrative mass (read from the
 *            card titles, kg / lb), its grips or handles and whether it rolls.
 *
 * Design units, origin top-left, y down, box 360 × 358. Pure, zero React.
 */
import type { FigLabel, KeySwatch } from '../../../grounding/art/figureKey/types';
import { SA_INK, type Box, type Zone } from '../sharedA/ink';

export const BOX = { w: 360, h: 358 } as const;

export const MAP: Box = { x: 6, y: 6, w: 348, h: 198 };
export const TRUCK: Box = { x: 12, y: 18, w: 60, h: 64 };
export const RAMP: Box = { x: 72, y: 34, w: 46, h: 32 };
export const CORRIDOR: readonly Box[] = [
  { x: 118, y: 34, w: 166, h: 32 },
  { x: 252, y: 34, w: 32, h: 114 },
];
export const THRESHOLD = 'M186 30 V70';
export const STAGE: Box = { x: 140, y: 148, w: 208, h: 52 };
export const SET_DOWN: Box = { x: 258, y: 153, w: 84, h: 42 };
export const RISER: Box = { x: 150, y: 154, w: 82, h: 40 };
export const RISER_CASES: readonly Box[] = [
  { x: 157, y: 160, w: 30, h: 28 },
  { x: 194, y: 160, w: 30, h: 28 },
];
/** The pinch point: the narrow gap between the two cases on the riser. */
export const PINCH = { x: 190.5, y: 174 } as const;
/** The route: truck → ramp → threshold → corner → set-down. */
export const ROUTE = 'M58 50 H268 V173 H300';
export const CART: Box = { x: 84, y: 84, w: 42, h: 22 };
export const HAND_TRUCK: Box = { x: 140, y: 82, w: 16, h: 30 };
export const CREW: readonly { x: number; y: number }[] = [
  { x: 96, y: 134 },
  { x: 118, y: 134 },
];
export const LEAD = { x: 200, y: 108 } as const;

export type EquipCard = { cardId: string; name: string; lines: readonly [string, string]; grip: 'ok' | 'poor' | 'none'; rolls: boolean };
export const ITEMS: readonly EquipCard[] = [
  { cardId: 's05_card_mic_case', name: 'MIC CASE', lines: ['GRIPS: TWO GOOD', 'ROLLS: NO'], grip: 'ok', rolls: false },
  { cardId: 's05_card_console', name: 'CONSOLE CASE', lines: ['HANDLES: SHALLOW', 'ROLLS: NO'], grip: 'poor', rolls: false },
  { cardId: 's05_card_sub', name: 'POWERED SUB', lines: ['HANDLES: TWO RATED', 'BACK PANEL: NOT A GRIP'], grip: 'ok', rolls: false },
  { cardId: 's05_card_rack', name: 'ROLLING RACK', lines: ['ROLLS: YES', 'CASTERS: RATED'], grip: 'none', rolls: true },
  { cardId: 's05_card_transport', name: 'TRANSPORT CASE', lines: ['ROLLS: NO', 'CART: RATED BELOW IT'], grip: 'none', rolls: false },
];
export function itemBox(i: number): Box {
  return { x: 6 + (i % 3) * 118, y: 210 + Math.floor(i / 3) * 74, w: 112, h: 68 };
}
/** The illustrative mass in a card title ('Console case, 25 kg / 55 lb, awkward' → '25 kg / 55 lb'). */
export function massOf(title: string): string {
  return title.match(/\d+ kg \/ \d+ lb/)?.[0] ?? '';
}
export const NOTE_BOX: Box = { x: 242, y: 284, w: 112, h: 68 };

export const ZONES: readonly Zone[] = [
  { anchor: 'sa.05.lead', x: 170, y: 78, w: 62, h: 42 },
  { anchor: 'sa.05.pinch', x: 150, y: 154, w: 82, h: 40 },
];

const GRIP_COLOR = { ok: SA_INK.grip, poor: SA_INK.warn, none: '#5a5d66' } as const;
export const gripColor = (g: EquipCard['grip']) => GRIP_COLOR[g];

export function itemLabels(masses: readonly string[]): FigLabel[] {
  const out: FigLabel[] = [];
  ITEMS.forEach((it, i) => {
    const b = itemBox(i);
    out.push({ x: b.x + 7, y: b.y + 4, text: it.name, fs: 9.5, color: SA_INK.text, align: 'left', w: 84, face: 'bold' });
    out.push({ x: b.x + 7, y: b.y + 18, text: masses[i] ?? '', fs: 10, color: SA_INK.title, align: 'left', w: 98, face: 'mono' });
    // 92, not 98: the longest second line (BACK PANEL: NOT A GRIP) wraps inside its card on a 360 pt phone (S-ART2-031)
    out.push({ x: b.x + 7, y: b.y + 33, text: it.lines[0], fs: 9, color: SA_INK.muted, align: 'left', w: 92 });
    out.push({ x: b.x + 7, y: b.y + 45, text: it.lines[1], fs: 9, color: SA_INK.muted, align: 'left', w: 92 });
  });
  return out;
}

export const LABELS: readonly FigLabel[] = [
  { x: TRUCK.x + TRUCK.w / 2, y: TRUCK.y + 26, text: 'TRUCK', fs: 9.5, color: SA_INK.text, align: 'center', w: TRUCK.w },
  { x: RAMP.x + RAMP.w / 2, y: RAMP.y + 34, text: 'RAMP', fs: 9, color: SA_INK.grip, align: 'center', w: 50 },
  { x: 186, y: 72, text: 'THRESHOLD', fs: 9, color: SA_INK.warn, align: 'center', w: 70 },
  { x: 290, y: 22, text: 'TIGHT CORNER', fs: 9, color: '#9fd0ff', align: 'left', w: 62 },
  { x: CART.x + CART.w / 2, y: CART.y + CART.h + 2, text: 'CART', fs: 9, color: SA_INK.text, align: 'center', w: 50 },
  { x: HAND_TRUCK.x + HAND_TRUCK.w / 2, y: HAND_TRUCK.y + HAND_TRUCK.h + 2, text: 'HAND TRUCK', fs: 9, color: SA_INK.text, align: 'center', w: 64 },
  { x: 130, y: 128, text: 'CREW', fs: 9, color: SA_INK.crew, align: 'left', w: 40 },
  { x: LEAD.x, y: LEAD.y - 24, text: 'CREW LEAD', fs: 9, color: SA_INK.lead, align: 'center', w: 60, face: 'bold' },
  { x: 344, y: 135, text: 'STAGE', fs: 9, color: SA_INK.muted, align: 'right', w: 50 },
  { x: SET_DOWN.x + SET_DOWN.w / 2, y: SET_DOWN.y + 25, text: 'SET-DOWN', fs: 9, color: SA_INK.ok, align: 'center', w: SET_DOWN.w },
  // Beside the riser, on the floor left of the stage, level with the riser's
  // middle. Under the riser it sat across the stage edge and the map's bottom
  // border; inside the riser there is no room clear of the two cases (S-ART2-032).
  { x: STAGE.x - 4, y: RISER.y + RISER.h / 2 - 6, text: 'RISER', fs: 9, color: SA_INK.muted, align: 'right', w: 60 },
  { x: PINCH.x, y: RISER.y - 12, text: 'PINCH', fs: 9, color: SA_INK.stop, align: 'center', w: 40, face: 'bold' },
  { x: NOTE_BOX.x + NOTE_BOX.w / 2, y: NOTE_BOX.y + 16, text: 'EVERY MASS HERE IS ILLUSTRATIVE', fs: 9, color: SA_INK.muted, align: 'center', w: NOTE_BOX.w - 12 },
];

/** One swatch per figure.key line, in the lesson's order. */
export const KEY_SWATCHES: readonly KeySwatch[] = [
  { kind: 'box', fill: '#121419', stroke: '#5a6a80', text: 'kg' },
  { kind: 'line', color: SA_INK.grip, width: 4 },
  { kind: 'reel' },
  { kind: 'line', color: '#9fd0ff', dash: true, width: 2 },
  { kind: 'box', fill: 'rgba(91,255,133,0.12)', stroke: SA_INK.ok, text: 'SET', textColor: SA_INK.ok },
  { kind: 'box', fill: '#2a2d35', stroke: '#c9ccd2', text: 'AID' },
  { kind: 'dots', color: SA_INK.lead, fill: true },
  { kind: 'chip', text: 'PINCH', color: SA_INK.stop },
];
