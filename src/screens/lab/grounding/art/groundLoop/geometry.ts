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
 *
 * Owner answers 2026-12-15:
 *   C5  where the powered speaker has the OLDER input (model.ts pin1ViaAudio),
 *       pins 2, 3 AND pin 1 are drawn running into an AUDIO CIRCUIT box inside
 *       the speaker, and the box has its own lead to the chassis; the loop
 *       path follows that lead through the box. On the healthy system pin 1
 *       still goes straight to the chassis and nothing else changed.
 *   A9  the USB loop no longer runs across the mixer's panel: it leaves the
 *       USB cable under the mixer and runs in its own lane BELOW the case to
 *       the mixer's power cord (wiring rulebook R1: its own traceable lane).
 */
import type { Pt, Rect } from '../sharedB/fit.ts';
import type { LoopId } from './model.ts';

export const BOX = { w: 340, h: 214 } as const;
/** The least height the drawing keeps (px) while the glass has it: what a 360 x 800 phone already gave it, so no
 *  tall phone changes. On a short phone the KEY shows less and scrolls more (owner answer R15, 2026-12-20). */
export const MIN_SCENE_H = 183;
/** … and on a short display (a phone under 760 pt tall) as much as leaves the KEY its heading and first lines. */
export const minSceneH = (h: number): number => (h < 260 ? 205 : MIN_SCENE_H);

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

/* ── the older input (owner answer C5, 2026-12-15) ───────────────────────── */

/** The powered speaker's AUDIO CIRCUIT, drawn cut away in the free band
 *  between the horn (down to y 50) and the top of the woofer (y 68). */
export const AUDIO: Rect = { x: 254, y: 52, w: 66, h: 14.5 };
const AUDIO_FLOOR = AUDIO.y + AUDIO.h;
/** Where each lead meets the box's lower edge. Left of the woofer the three
 *  pins rise in three lanes 3 DU apart, in the order that lets no two cross
 *  (pin 2 enters highest, so its lane is nearest the wall; pin 1 enters
 *  lowest, so its lane is the farthest in). The lead to the chassis leaves
 *  on the far side, between the woofer and the cabinet wall. */
export const AUDIO_LANE = { p2: 256, p3: 259, pin1: 262, chassis: 314 } as const;
/** The signal pair into the audio circuit (the older input only). */
export const PAIR_AUDIO = {
  p2: [{ x: WALL.speaker, y: ROW.p2 }, { x: AUDIO_LANE.p2, y: ROW.p2 }, { x: AUDIO_LANE.p2, y: AUDIO_FLOOR }] as Pt[],
  p3: [{ x: WALL.speaker, y: ROW.p3 }, { x: AUDIO_LANE.p3, y: ROW.p3 }, { x: AUDIO_LANE.p3, y: AUDIO_FLOOR }] as Pt[],
};
/** Pin 1 on the older input: INTO the audio circuit, and the circuit's own
 *  lead on to the chassis (the mark hangs under the last point). */
export const BOND1_AUDIO = {
  in: [{ x: WALL.speaker, y: ROW.shield }, { x: AUDIO_LANE.pin1, y: ROW.shield }, { x: AUDIO_LANE.pin1, y: AUDIO_FLOOR }] as Pt[],
  out: [{ x: AUDIO_LANE.chassis, y: AUDIO_FLOOR }, { x: AUDIO_LANE.chassis, y: 102 }] as Pt[],
};
/** The height the loop path crosses the box at (behind its words; the box is
 *  drawn over the path, so nothing shows through it). */
const AUDIO_MID = AUDIO.y + AUDIO.h / 2;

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
/** The USB loop's own lane under the mixer (owner answer A9): 5 DU below the
 *  case, so the arrows (3.9 DU each side of the lane) clear its lower edge. */
export const USB_LANE_Y = MIXER.y + MIXER.h + 5;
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
  // Owner answer A9 (2026-12-15): AROUND the mixer. Down the mixer's power
  // cord, the building earth, up the charger, through the laptop, along the
  // USB cable, then left in its own lane under the mixer's case back to the
  // cord. No point of it is inside the mixer's body.
  usb: [
    { x: CORD_X.mixer, y: USB_LANE_Y },
    { x: CORD_X.mixer, y: EARTH_Y },
    { x: CORD_X.charger, y: EARTH_Y },
    { x: CORD_X.charger, y: USB_Y },
    { x: LAPTOP.base.x + LAPTOP.base.w, y: USB_Y },
    { x: LAPTOP.base.x, y: USB_Y },
    { x: USB_PORT.x, y: USB_Y },
    { x: USB_PORT.x, y: USB_LANE_Y },
    { x: CORD_X.mixer, y: USB_LANE_Y },
  ],
};

/** The pe_shield loop where the speaker has the older input (answer C5): from
 *  the speaker's PE bond through the case to the chassis lead, up it into the
 *  AUDIO CIRCUIT, across the circuit, and out on pin 1's lead to the shield. */
export const LOOP_PE_SHIELD_AUDIO: readonly Pt[] = [
  PE_BOND.mixer,
  { x: CORD_X.mixer, y: EARTH_Y },
  { x: CORD_X.speaker, y: EARTH_Y },
  PE_BOND.speaker,
  { x: AUDIO_LANE.chassis, y: PE_BOND.speaker.y },
  { x: AUDIO_LANE.chassis, y: AUDIO_MID },
  { x: AUDIO_LANE.pin1, y: AUDIO_MID },
  { x: AUDIO_LANE.pin1, y: ROW.shield },
  { x: 104, y: ROW.shield },
  { x: 104, y: PE_BOND.mixer.y },
  PE_BOND.mixer,
];

/** A loop's path for the input the scenario has. */
export function loopPoints(id: LoopId, viaAudio: boolean): readonly Pt[] {
  return id === 'pe_shield' && viaAudio ? LOOP_PE_SHIELD_AUDIO : LOOP_POINTS[id];
}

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
/** The same broken loop where the speaker has the older input (answer C5). */
export const BROKEN_LOOP_AUDIO: readonly Pt[] = [
  { x: ISO.x + ISO.w, y: ROW.shield },
  { x: AUDIO_LANE.pin1, y: ROW.shield },
  { x: AUDIO_LANE.pin1, y: AUDIO_MID },
  { x: AUDIO_LANE.chassis, y: AUDIO_MID },
  { x: AUDIO_LANE.chassis, y: PE_BOND.speaker.y },
  PE_BOND.speaker,
  { x: CORD_X.speaker, y: EARTH_Y },
  { x: CORD_X.mixer, y: EARTH_Y },
  PE_BOND.mixer,
  { x: 104, y: PE_BOND.mixer.y },
  { x: 104, y: ROW.shield },
  { x: ISO.x, y: ROW.shield },
];

/** Spans of a loop path's arc length that sit inside a part (no arrow). */
export function loopHide(id: LoopId, cum: readonly number[], viaAudio = false): [number, number][] {
  // The USB loop is outside the mixer from end to end (answer A9): only the laptop hides it.
  if (id === 'usb') return [[cum[4] - 2, cum[5] + 2]];
  const out: [number, number][] = [[0, 8], [cum[cum.length - 1] - 8, cum[cum.length - 1]]];
  // The older input (answer C5): no arrow inside the AUDIO CIRCUIT box or on
  // pin 1's short riser beside the other two pins (three lanes 3 DU apart: an
  // arrow there would cover its neighbors). The path's glow still marks it.
  if (viaAudio) out.push([cum[4] + (PE_BOND.speaker.y - AUDIO_FLOOR) - 2, cum[7] + 2]);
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
  // the older input's AUDIO CIRCUIT (answer C5): its words, centered in its box
  audio: { x: AUDIO.x + AUDIO.w / 2, y: AUDIO.y + AUDIO.h / 2 },
} as const;
