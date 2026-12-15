/**
 * Electronics Workbench lab, final Case A: the mic cable drawing, WHERE THINGS
 * ARE. Pure, zero React / Skia: the node test loads it. Builder BENCH-E5
 * (TAG BENCHE5), 2026-12-14.
 *
 * Coordinates: design units (DU), origin top-left, y down, in one box 343 DU
 * wide (1 DU = 1 pt on a 343 pt column). The panel fits the box with ONE
 * uniform scale (micCableFit); on a phone the drawing panel is
 * at least 89 tall and the scale is the width limit (0.985 at 338, 1.029 at
 * 353), so no word leans on the 9 pt floor and the layout proved here is the
 * layout drawn (also at 3x).
 *
 * WHAT IS DRAWN (the same cable on every job; the drawing never shows a fault):
 *   • END A (female XLR, left) and END B (male XLR, right), each seen from the
 *     FRONT, the side that plugs in, standing on the bench with its face to the
 *     reader. Pins on their true triangle (art/solder XLR_* layout, 4.8 mm pin
 *     radius, 7.75 mm insert radius, a 19 mm shell, all at FACE_SCALE DU per
 *     mm): male front 1 upper left, 2 upper right, 3 bottom; the female front
 *     is its mirror. Each number sits just outside the shell beside its pin.
 *   • The cable leaves the back of each connector and comes out beside it,
 *     through that connector's clamp (the strain relief): both clamps drawn
 *     alike, always. FLEX arches the cable up right next to the bent end's
 *     clamp (a real bend, not a sign).
 *   • The two probes: each metal tip lies on the pin PROBES names, its handle
 *     below the face, and its lead runs down, in its own lane, to the box's
 *     bottom edge and on to the panel's bottom edge at leadExitsPx, where the
 *     meter panel below (MeterPanel leadsUp) takes the SAME lead on, up from
 *     its jack: one continuous lead from jack to pin, never crossing the other
 *     (leadExitsDu). The words RED and BLACK sit on the outer side of each
 *     handle (color never carries the meaning alone); the meter does not
 *     repeat them.
 *   • METER OFF with the cable bent at one end (the case's clamp look): a
 *     close-up box under the cable, joined to that end's clamp by a leader,
 *     showing the clamp on the jacket and the record's own words for what the
 *     look found (engine/caseA.ts CLAMP_GRIPS / CLAMP_SLIDES, passed in).
 *   • After the job's repair only: an amber ring on each reworked pin (and on
 *     the clamp when it was tightened) and the word REWORKED by that end.
 * No person, no hands.
 */
import { XLR_FEMALE_FRONT, XLR_INSERT_R_MM, XLR_MALE_FRONT, XLR_PIN_R_MM, xlrView, type Cubic, type PinNo, type Pt, type XlrView } from '../solder/geometry.ts';
import type { Box, Lab, Leader, Part, Rect } from '../benchScene/geometry.ts';

export type { Box, Cubic, Lab, Leader, Part, PinNo, Pt, Rect, XlrView };

export type MicEnd = 'A' | 'B';
export type MicPoint = { end: MicEnd; pin: PinNo };
/** What the drawing needs from the case model's scene (benches/caseAModel.ts SceneA has these fields). */
export type MicCableScene = {
  probes: { red: MicPoint; black: MicPoint };
  bent: MicEnd | null;
  look: { end: MicEnd; grips: boolean; words: string } | null;
  reworked: { end: MicEnd; pins: readonly PinNo[]; clampTightened: boolean } | null;
};

/* ── the box and the parts' sizes ──────────────────────────────────────── */

export const MIC_BOX: Box = { w: 343, h: 84 };
/** Below the box, the leads always run on down to the panel's bottom edge, at least this many px (where the meter
 *  panel's leads come up to meet them). */
export const TAIL_MIN = 2;
/** The drawing panel's least height (dp, EW_WIDTH_RULING 2026-12-15): the box at its width limit on the 353 panel
 *  (scale 1.029: 86.5) plus TAIL_MIN, so on both phone panels (338 and 353) the scale is the width limit (micCableFit
 *  caps it at this height × ts). 338 alone would need 85. With the meter's 166 it is the 255 dp a tall phone gives
 *  the drawing. */
export const MIC_CABLE_MIN_H = 89;

/** DU per mm for both connector faces. */
export const FACE_SCALE = 2.2;
/** An XLR cable connector's shell: about 19 mm across. */
export const SHELL_R_MM = 9.5;
/** A contact: the female socket's opening and its ring, the male pin (1.6 mm across). */
export const SOCKET_R_MM = { hole: 1.1, ring: 1.6 } as const;
export const MALE_PIN_R_MM = 0.8;

const f = (n: number) => Math.round(n * 100) / 100;

export const SHELL_R = f(SHELL_R_MM * FACE_SCALE);
export const INSERT_R = f(XLR_INSERT_R_MM * FACE_SCALE);
export const PIN_OFFSET = f(XLR_PIN_R_MM * FACE_SCALE);

/** The two faces: end A (female) on the left, end B (male) on the right, both on the same row. */
export const FACE_Y = 38;
export const FACE_X: Readonly<Record<MicEnd, number>> = { A: 52, B: 291 };
export const FACES: Readonly<Record<MicEnd, XlrView & { end: MicEnd; gender: 'female' | 'male' }>> = {
  A: { ...xlrView(FACE_X.A, FACE_Y, XLR_FEMALE_FRONT, FACE_SCALE, 0), end: 'A', gender: 'female' },
  B: { ...xlrView(FACE_X.B, FACE_Y, XLR_MALE_FRONT, FACE_SCALE, 0), end: 'B', gender: 'male' },
};
/** The latch: the female connector's release tab and the male shell's slot, both at the top. */
export const LATCH = { w: 7, h: 3.5 } as const;

/** Where each pin's number sits (its center): just outside the shell. Pins 1 and 2 straight out from the middle;
 *  pin 3 to the side away from the other pin-3 probe lanes (lower left on end A, lower right on end B). */
const NUMBER_R = 27;
const PIN3_NUMBER = { dx: 18, dy: 21.4 } as const;
export function numberAt(end: MicEnd, pin: PinNo): Pt {
  const v = FACES[end];
  if (pin === 3) return { x: f(v.cx + (end === 'A' ? -PIN3_NUMBER.dx : PIN3_NUMBER.dx)), y: f(v.cy + PIN3_NUMBER.dy) };
  const c = v.cups[pin];
  const dx = c.x - v.cx;
  const dy = c.y - v.cy;
  const d = Math.hypot(dx, dy);
  return { x: f(v.cx + (dx / d) * NUMBER_R), y: f(v.cy + (dy / d) * NUMBER_R) };
}

/** The cable: 6 mm across (a mic cable), drawn 7 DU; its run between the two clamps. */
export const JACKET_W = 7;
export const CABLE_Y = FACE_Y;
/** Each clamp where the cable comes out beside its connector: tucked under the shell's edge, 13 DU long, 9 DU tall. */
export const CLAMP = { len: 13, h: 9, tuck: 2 } as const;
export function clampRect(end: MicEnd): Rect {
  const edge = end === 'A' ? FACE_X.A + SHELL_R : FACE_X.B - SHELL_R;
  const x = end === 'A' ? edge - CLAMP.tuck : edge + CLAMP.tuck - CLAMP.len;
  return { x: f(x), y: f(CABLE_Y - CLAMP.h / 2), w: CLAMP.len, h: CLAMP.h };
}
/** Where the free cable starts beside each clamp. */
export function cableStart(end: MicEnd): Pt {
  const r = clampRect(end);
  return { x: end === 'A' ? f(r.x + r.w) : r.x, y: CABLE_Y };
}

/** FLEX: the arch next to the bent end's clamp (centerline peak height, length along the cable). */
export const ARCH = { rise: 20, len: 50 } as const;

/** The cable's centerline as cubic segments, from end A's clamp to end B's clamp. */
export function cablePath(bent: MicEnd | null): Cubic {
  const a = cableStart('A');
  const b = cableStart('B');
  const top = CABLE_Y - ARCH.rise;
  const straight = (p: Pt, q: Pt): Pt[] => [{ x: f(p.x + (q.x - p.x) / 3), y: p.y }, { x: f(p.x + ((q.x - p.x) * 2) / 3), y: q.y }, q];
  if (bent === 'A') {
    const mid = { x: f(a.x + ARCH.len / 2), y: top };
    const back = { x: f(a.x + ARCH.len), y: CABLE_Y };
    return [a, { x: a.x + 14, y: CABLE_Y }, { x: f(mid.x - 13), y: top }, mid, { x: f(mid.x + 13), y: top }, { x: back.x - 14, y: CABLE_Y }, back, ...straight(back, b)];
  }
  if (bent === 'B') {
    const back = { x: f(b.x - ARCH.len), y: CABLE_Y };
    const mid = { x: f(b.x - ARCH.len / 2), y: top };
    return [a, ...straight(a, back), { x: back.x + 14, y: CABLE_Y }, { x: f(mid.x - 13), y: top }, mid, { x: f(mid.x + 13), y: top }, { x: b.x - 14, y: CABLE_Y }, b];
  }
  return [a, ...straight(a, b)];
}

/* ── the probes ─────────────────────────────────────────────────────────── */

/** Red's lane along the bottom when it has to reach the far exit, and that exit (x, DU): right of the meter body,
 *  left of every end B pin, past the close-up box. */
export const RED_RUN_Y = 80.5;
export const RED_FAR_EXIT = 256;
/** The middle of the box: the meter body sits centered under it. */
const MID = MIC_BOX.w / 2;

/** Where each lead leaves the drawing's bottom edge (DU). The meter's jacks are COM (black) left of VΩ (red), so two
 *  leads reach them without crossing only when: both exits are left of the meter with red outer, both right with
 *  black outer, or black left and red right. Black always drops straight from its probe; red drops straight when that
 *  is one of those orders, and otherwise runs along the bottom to RED_FAR_EXIT (right of the meter, left of black). */
export function leadExitsDu(probes: MicCableScene['probes']): { red: number; black: number } {
  const r = FACES[probes.red.end].cups[probes.red.pin].x;
  const b = FACES[probes.black.end].cups[probes.black.pin].x;
  const straight = (r < MID && b < MID && r < b) || (r > MID && b > MID && r < b) || (b < MID && r > MID);
  return { red: straight ? r : RED_FAR_EXIT, black: b };
}

/** The drawing fitted into its panel: one uniform scale k, the box at the top, centered across; below it each lead
 *  runs straight down to the panel's bottom edge. k is the width limit, or (FULL SCREEN, text scale ts, where the
 *  panel is wide but may be only its least height MIC_CABLE_MIN_H × ts tall) the box at that least height. It never
 *  depends on the height the panel is given: the meter panel, which knows only its own size, must put its leads at
 *  the same x (leadExitsPx), and a box scaled by a height it cannot see would bend every lead at the join. On a phone
 *  (338, 353 wide) k is the width limit at every height from the least height up. */
export function micCableFit(w: number, ts = 1): { k: number; ox: number; boxH: number } {
  const k = Math.max(0.05, Math.min(w / MIC_BOX.w, (MIC_CABLE_MIN_H * ts - TAIL_MIN) / MIC_BOX.h));
  return { k, ox: (w - MIC_BOX.w * k) / 2, boxH: MIC_BOX.h * k };
}

/** Where each lead meets the drawing panel's bottom edge, in panel px: ONE function for both panels (the meter
 *  panel's leads come up from their jacks to these x), so they cannot drift apart. */
export function leadExitsPx(probes: MicCableScene['probes'], w: number, ts = 1): { red: number; black: number } {
  const e = leadExitsDu(probes);
  const { k, ox } = micCableFit(w, ts);
  return { red: ox + e.red * k, black: ox + e.black * k };
}

/** A probe, true to the kind of probe a bench meter has: a thin metal tip (2 mm, drawn 1.4 DU) that lies across the
 *  face from the pin down past the shell, the handle under the face, the lead from the handle's end down to its exit
 *  (straight down, or along RED_RUN_Y to RED_FAR_EXIT). The lead is 3.5 wide: the meter panel's cable at its least
 *  height on a phone (about 3.5 px), so a lead keeps its width across the join. */
export const PROBE = { tipW: 1.4, tipEndY: 61, handleW: 6, handleEndY: 73, leadW: 3.5 } as const;

export type ProbeGeom = {
  color: 'red' | 'black';
  at: MicPoint;
  /** the pin's center (where the tip touches) */
  pin: Pt;
  tip: Rect;
  handle: Rect;
  /** the lead: from the handle's end straight down to the drawing's bottom edge (the meter is in the panel below) */
  lead: Cubic;
};

const line = (p: Pt, q: Pt): Pt[] => [
  { x: f(p.x + (q.x - p.x) / 3), y: f(p.y + (q.y - p.y) / 3) },
  { x: f(p.x + ((q.x - p.x) * 2) / 3), y: f(p.y + ((q.y - p.y) * 2) / 3) },
  q,
];

export function probeGeom(color: 'red' | 'black', at: MicPoint, exitX?: number): ProbeGeom {
  const pin = FACES[at.end].cups[at.pin];
  const x = pin.x;
  const tip: Rect = { x: f(x - PROBE.tipW / 2), y: pin.y, w: PROBE.tipW, h: f(PROBE.tipEndY - pin.y) };
  const handle: Rect = { x: f(x - PROBE.handleW / 2), y: PROBE.tipEndY, w: PROBE.handleW, h: PROBE.handleEndY - PROBE.tipEndY };
  const y0 = PROBE.handleEndY;
  const y1 = MIC_BOX.h;
  const ex = exitX ?? x;
  const a = { x, y: y0 };
  const lead: Cubic =
    Math.abs(ex - x) < 1e-9
      ? [a, ...line(a, { x, y: y1 })]
      : [a, ...line(a, { x, y: RED_RUN_Y }), ...line({ x, y: RED_RUN_Y }, { x: ex, y: RED_RUN_Y }), ...line({ x: ex, y: RED_RUN_Y }, { x: ex, y: y1 })];
  return { color, at, pin: { x: pin.x, y: pin.y }, tip, handle, lead };
}

/* ── the close-up and the rework marks ──────────────────────────────────── */

/** The close-up box under the cable's middle (only during a clamp look). */
export const INSET: Rect = { x: 87, y: 44, w: 168, h: 34 };
/** Inside the close-up: the jacket's run, its thickness, the clamp's two plates (width, thickness) and the gap a loose
 *  clamp leaves above and below the jacket. */
export const INSET_ART = { jacketY: 55, jacketX0: 97, jacketX1: 245, jacketW: 8, plateW: 40, plateH: 3, looseGap: 2, screwR: 1.6 } as const;
/** A rework ring's radius around a pin, and its margin around a tightened clamp. */
export const RING_R = 5;
export const RING_PAD = 2;

/* ── the words ──────────────────────────────────────────────────────────── */

/** 9.2: at the 338 panel (scale 0.985) a word still asks for 9.07 pt, never leaning on the 9 pt floor. */
export const WORD_FS = 9.2;
const LINE = WORD_FS * 1.22;
/** The words' inks (light on the dark bench; RED in the kit's red word, BLACK in the kit's print). */
export const MIC_INK = {
  word: '#eceef2',
  number: '#d9dbe0',
  red: '#ff7a6e',
  black: '#e9eaee',
  rework: '#ffc64d',
} as const;
export const REWORK_WORD = 'REWORKED';
export const END_WORD: Readonly<Record<MicEnd, string>> = { A: 'END A FRONT', B: 'END B FRONT' };
export const PROBE_WORD: Readonly<Record<'red' | 'black', string>> = { red: 'RED', black: 'BLACK' };
/** A probe word's gap from its handle, and its top. */
const PROBE_WORD_GAP = 3;
const PROBE_WORD_Y = 65.5;

const lab = (id: string, x: number, y: number, text: string, align: 'left' | 'center' | 'right', w: number, color: string, on?: string): Lab => ({
  id,
  x: f(x),
  y: f(y),
  text,
  fs: WORD_FS,
  align,
  w,
  color,
  face: 'label',
  ...(on ? { on } : {}),
});

/* ── the whole drawing for one scene ────────────────────────────────────── */

export type MicCableLayout = {
  box: Box;
  faces: typeof FACES;
  latch: typeof LATCH;
  clamps: Readonly<Record<MicEnd, Rect>>;
  cable: Cubic;
  probes: readonly ProbeGeom[];
  /** the close-up during a clamp look: which end, whether it grips, the leader to that end's clamp */
  inset: { end: MicEnd; grips: boolean; box: Rect; leader: Leader } | null;
  /** where each lead leaves the box's bottom edge (DU) */
  exits: { red: number; black: number };
  /** amber rings after the repair: around each reworked pin (circles) and around a tightened clamp (a rect) */
  rings: readonly { x: number; y: number; r: number }[];
  clampRing: Rect | null;
  labels: readonly Lab[];
  /** solid things no word may cover (a word may sit on a surface it names: `on` = the part's id) */
  parts: readonly Part[];
  /** round things no word may cover (the faces, the rings) */
  circles: readonly { id: string; x: number; y: number; r: number }[];
  /** every line drawn as a lane (the cable's centerline, the leads, the leader), sampled, for the tests */
  lanes: readonly { id: string; pts: readonly Pt[]; half: number }[];
};

function sample(c: Cubic, n = 24): Pt[] {
  const out: Pt[] = [c[0]!];
  for (let i = 1; i + 2 < c.length; i += 3) {
    const [a, b, d, e] = [c[i - 1]!, c[i]!, c[i + 1]!, c[i + 2]!];
    for (let k = 1; k <= n; k++) {
      const t = k / n;
      const m = 1 - t;
      out.push({ x: m * m * m * a.x + 3 * m * m * t * b.x + 3 * m * t * t * d.x + t * t * t * e.x, y: m * m * m * a.y + 3 * m * m * t * b.y + 3 * m * t * t * d.y + t * t * t * e.y });
    }
  }
  return out;
}

export function micCableLayout(s: MicCableScene): MicCableLayout {
  const clamps = { A: clampRect('A'), B: clampRect('B') };
  const cable = cablePath(s.bent);
  const exits = leadExitsDu(s.probes);
  const probes = [probeGeom('red', s.probes.red, exits.red), probeGeom('black', s.probes.black, exits.black)];
  const labels: Lab[] = [];

  // END A FRONT / END B FRONT over each face
  for (const end of ['A', 'B'] as const) labels.push(lab(`end_${end}`, FACE_X[end], 0, END_WORD[end], 'center', 60, MIC_INK.word));
  // the pin numbers
  for (const end of ['A', 'B'] as const)
    for (const pin of [1, 2, 3] as const) {
      const n = numberAt(end, pin);
      labels.push(lab(`num_${end}${pin}`, n.x, n.y - LINE / 2, String(pin), 'center', 12, MIC_INK.number));
    }
  // RED and BLACK on the outer side of each handle: the left handle's word to its left, the right one's to its right
  const [red, black] = probes;
  for (const p of probes) {
    const other = p === red ? black! : red!;
    const left = p.pin.x < other.pin.x || (p.pin.x === other.pin.x && p.color === 'red');
    const x = left ? p.handle.x - PROBE_WORD_GAP : p.handle.x + p.handle.w + PROBE_WORD_GAP;
    labels.push(lab(`probe_${p.color}`, x, PROBE_WORD_Y, PROBE_WORD[p.color], left ? 'right' : 'left', 30, MIC_INK[p.color]));
  }
  // the close-up
  let inset: MicCableLayout['inset'] = null;
  if (s.look) {
    const c = clamps[s.look.end];
    const leader: Leader =
      s.look.end === 'A'
        ? { x1: c.x + c.w, y1: c.y + c.h, x2: INSET.x + 2, y2: INSET.y }
        : { x1: c.x, y1: c.y + c.h, x2: INSET.x + INSET.w - 2, y2: INSET.y };
    inset = { end: s.look.end, grips: s.look.grips, box: INSET, leader };
    labels.push(lab('look_words', INSET.x + INSET.w / 2, INSET.y + INSET.h - LINE - 1, s.look.words, 'center', INSET.w - 4, MIC_INK.word, 'inset'));
  }
  // the rework marks (after the repair only)
  const rings: { x: number; y: number; r: number }[] = [];
  let clampRing: Rect | null = null;
  if (s.reworked) {
    const v = FACES[s.reworked.end];
    for (const pin of s.reworked.pins) rings.push({ x: v.cups[pin].x, y: v.cups[pin].y, r: RING_R });
    if (s.reworked.clampTightened) {
      const c = clamps[s.reworked.end];
      clampRing = { x: c.x - RING_PAD, y: c.y - RING_PAD, w: c.w + 2 * RING_PAD, h: c.h + 2 * RING_PAD };
    }
    const c = clamps[s.reworked.end];
    labels.push(
      s.reworked.end === 'A'
        ? lab('rework', c.x + c.w - 3, 0, REWORK_WORD, 'left', 50, MIC_INK.rework)
        : lab('rework', c.x + 3, 0, REWORK_WORD, 'right', 50, MIC_INK.rework),
    );
  }

  const parts: Part[] = [
    { id: 'clamp_A', ...clamps.A },
    { id: 'clamp_B', ...clamps.B },
    ...probes.flatMap((p) => [
      { id: `tip_${p.color}`, ...p.tip },
      { id: `handle_${p.color}`, ...p.handle },
    ]),
    ...(inset ? [{ id: 'inset', ...INSET, surface: true }] : []),
    ...(clampRing ? [{ id: 'clamp_ring', ...clampRing }] : []),
  ];
  const latchCircles = (['A', 'B'] as const).map((end) => ({ id: `latch_${end}`, x: FACE_X[end], y: FACE_Y - SHELL_R - LATCH.h / 2, r: LATCH.w / 2 }));
  const circles = [
    ...(['A', 'B'] as const).map((end) => ({ id: `face_${end}`, x: FACE_X[end], y: FACE_Y, r: SHELL_R })),
    ...latchCircles,
    ...rings.map((r, i) => ({ id: `ring_${i}`, x: r.x, y: r.y, r: r.r })),
  ];
  const lanes = [
    { id: 'cable', pts: sample(cable), half: JACKET_W / 2 },
    ...probes.map((p) => ({ id: `lead_${p.color}`, pts: sample(p.lead), half: PROBE.leadW / 2 })),
    ...(inset ? [{ id: 'leader', pts: sample([{ x: inset.leader.x1, y: inset.leader.y1 }, { x: inset.leader.x1, y: inset.leader.y1 }, { x: inset.leader.x2, y: inset.leader.y2 }, { x: inset.leader.x2, y: inset.leader.y2 }]), half: 0.4 }] : []),
  ];
  return { box: MIC_BOX, faces: FACES, latch: LATCH, clamps, cable, probes, inset, exits, rings, clampRing, labels, parts, circles, lanes };
}

/** A circle and a rectangle overlap (for the tests and the clash check). */
export function circleHitsRect(c: { x: number; y: number; r: number }, r: Rect): boolean {
  const nx = Math.max(r.x, Math.min(c.x, r.x + r.w));
  const ny = Math.max(r.y, Math.min(c.y, r.y + r.h));
  return (nx - c.x) ** 2 + (ny - c.y) ** 2 < c.r * c.r;
}
