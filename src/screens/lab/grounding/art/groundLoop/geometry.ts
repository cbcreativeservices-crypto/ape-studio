/**
 * Lesson 8 ground loops — WHERE THINGS ARE (charter §2 layer 2). Pure, zero
 * React / React Native: the node tests import it directly.
 *
 * Design units (DU), origin top-left, y DOWN, in a 340 × 214 DU box, fitted
 * to the glass with one uniform scale (sharedB/fit.ts).
 *
 *   modeled noise meter (top left) · radio (top middle, scenario 5) · speaker label
 *   MIXER ──── signal pair (pins 2, 3) + shield (pin 1) ──── POWERED SPEAKER
 *     │ PE                   [isolator, 3–5]                          PE │
 *   outlet          laptop on its charger (scenario 4)            outlet
 *     └──────────── building PE (one conceptual path) ────────────────┘
 *
 * The loop paths are polylines through the parts, so the arrows that trace
 * them ride exactly the conductors drawn (and hide inside a part's body).
 */
import type { Pt, Rect } from '../sharedB/fit.ts';
import type { LoopId } from './model.ts';

export const BOX = { w: 340, h: 214 } as const;

export const METER: Rect = { x: 8, y: 2, w: 146, h: 40 };

export const MIXER: Rect = { x: 10, y: 52, w: 102, h: 56 };
export const SPEAKER: Rect = { x: 252, y: 22, w: 70, h: 102 };
export const WOOFER = { x: 287, y: 90, r: 22 } as const;
export const HORN: Rect = { x: 271, y: 34, w: 32, h: 16 };

export const WALL = { mixer: MIXER.x + MIXER.w, speaker: SPEAKER.x } as const;
/** Conductor rows of the balanced cable. */
export const ROW = { p2: 70, p3: 78, shield: 90 } as const;

/** Pin 1 to each case at the connector. */
export const BOND1 = {
  mixer: [{ x: WALL.mixer, y: ROW.shield }, { x: 104, y: ROW.shield }, { x: 104, y: 99 }] as Pt[],
  speaker: [{ x: WALL.speaker, y: ROW.shield }, { x: 260, y: ROW.shield }, { x: 260, y: 99 }] as Pt[],
};

/** PE: where each cord's PE bonds to its case, the cord, and its outlet. */
export const PE_BOND = { mixer: { x: 30, y: 100 }, speaker: { x: 300, y: 117 } } as const;
export const CORD_X = { mixer: 30, speaker: 300, charger: 222 } as const;
export const OUTLET_Y = 150;
export const OUTLET = { w: 16, h: 14 } as const;
/** The building's protective earth joining the outlets (one conceptual path). */
export const EARTH_Y = 178;

/** The isolator in the cable (scenarios 3–5). */
export const ISO: Rect = { x: 166, y: 60, w: 40, h: 40 };
export const ISO_COIL = { pri: 176, sec: 196, bulge: 4, top: ROW.p2, bottom: ROW.p3, turns: 2 } as const;
export const ISO_CORE = [184.5, 187.5] as const;

/** The laptop on its charger (scenario 4), linked to the mixer by USB. */
export const LAPTOP = { screen: { x: 130, y: 116, w: 40, h: 22 } as Rect, base: { x: 124, y: 138, w: 52, h: 5 } as Rect };
export const USB_Y = 141;
export const USB_PORT = { x: 96, y: MIXER.y + MIXER.h };
export const CHARGER: Rect = { x: 190, y: 136, w: 16, h: 9 };

/** The radio transmitter (scenario 5): a handheld radio, its antenna, and
 *  three arcs for the field it radiates (a symbol, not a field plot). */
// Left of center so RADIO / TRANSMITTER fit before the speaker (browser check 2026-11-29).
export const RADIO = { body: { x: 160, y: 14, w: 14, h: 28 } as Rect, antenna: { x: 164, top: 3 }, arcs: [9, 14, 19] } as const;

/** The loop paths (closed polylines). */
export const LOOP_POINTS: Readonly<Record<LoopId, readonly Pt[]>> = {
  pe_shield: [
    PE_BOND.mixer,
    { x: CORD_X.mixer, y: EARTH_Y },
    { x: CORD_X.speaker, y: EARTH_Y },
    PE_BOND.speaker,
    { x: 260, y: PE_BOND.speaker.y },
    { x: 260, y: ROW.shield },
    { x: 104, y: ROW.shield },
    { x: 104, y: PE_BOND.mixer.y },
    PE_BOND.mixer,
  ],
  usb: [
    PE_BOND.mixer,
    { x: CORD_X.mixer, y: EARTH_Y },
    { x: CORD_X.charger, y: EARTH_Y },
    { x: CORD_X.charger, y: USB_Y },
    { x: LAPTOP.base.x + LAPTOP.base.w, y: USB_Y },
    { x: LAPTOP.base.x, y: USB_Y },
    { x: USB_PORT.x, y: USB_Y },
    { x: USB_PORT.x, y: PE_BOND.mixer.y },
    PE_BOND.mixer,
  ],
};

/** The pe_shield loop with the isolator in the cable: the same path, open
 *  across the isolator (its two shield terminals are not joined). */
export const BROKEN_LOOP: readonly Pt[] = [
  { x: ISO.x + ISO.w, y: ROW.shield },
  { x: 260, y: ROW.shield },
  { x: 260, y: PE_BOND.speaker.y },
  PE_BOND.speaker,
  { x: CORD_X.speaker, y: EARTH_Y },
  { x: CORD_X.mixer, y: EARTH_Y },
  PE_BOND.mixer,
  { x: 104, y: PE_BOND.mixer.y },
  { x: 104, y: ROW.shield },
  { x: ISO.x, y: ROW.shield },
];

/** Spans of a loop path's arc length that sit inside a part (no arrow). */
export function loopHide(id: LoopId, cum: readonly number[]): [number, number][] {
  const out: [number, number][] = [[0, 8], [cum[cum.length - 1] - 8, cum[cum.length - 1]]];
  if (id === 'usb') out.push([cum[4] - 2, cum[5] + 2]); // through the laptop
  return out;
}

/** Where the drawing's own words sit (DU anchors). */
export const LABEL_AT = {
  mixer: { x: 61, y: 47 },
  speaker: { x: 287, y: 14 },
  // x 114 (was 116), 2 DU off the mixer's wall, and drawn without letter
  // spacing: the words then end 3 to 5 pt before the isolator's box (x 166),
  // which they overlapped in scenarios 3 to 5 (pass-1 redo, G-ART1-012).
  pair: { x: 114, y: ROW.p2 - 7 },
  shield: { x: 116, y: ROW.shield + 8 },
  iso: { x: 186, y: 55 },
  broken: { x: 186, y: 110 },
  peMixer: { x: 38, y: 128 },
  peSpeaker: { x: 292, y: 138 },
  outlet: { mixer: { x: 42, y: 160 }, speaker: { x: 288, y: 160 } },
  earth: { x: 165, y: 190 },
  laptop: { x: 150, y: 152 },
  radio: { x: 179, y: 24 },
} as const;
