/**
 * Electronics Workbench lab, Lesson 5: THE LETTERED XLR CABLE on the bench, seen from its two plug faces. Pure,
 * zero React / Skia, every relative import carries `.ts`: the node tests load it. Builder BENCH-B, 2026-12-14.
 *
 * WHAT IS DRAWN (left to right): the words NEAR END and MALE, the near plug's face, the cable, the far plug's face,
 * the words FAR END and FEMALE. Above the cable its letter ("CABLE A"), with ", BENT" while FLEX is ON; the cable is
 * then drawn with a sharp bend in the middle. The probe tips: a ring on the pin each tip touches, a short needle
 * from that pin straight up (an upper pin) or straight down (pin 3) out past the shell, and the lead's word (RED at
 * the near end, BLACK at the far end) beyond it.
 *
 * TRUE PROPORTIONS (mm, one scale for both faces): shell 19 mm across (radius 9.5), insert radius 7.75, the pins on a
 * 4.8 mm circle, a pin or socket 1.6 mm across, the cable 6.5 mm thick, the latch key 3 mm wide at the top.
 * PIN NUMBERS (art/solder/geometry.ts, charter §4): the MALE face (looking at the pins): 1 upper left, 2 upper right,
 * 3 bottom; the FEMALE face (looking into the sockets) is its mirror: 2 upper left, 1 upper right, 3 bottom. The
 * near end is drawn MALE, the far end FEMALE, and the words say so on the drawing. The numbers sit beside their pins,
 * as they are molded.
 *
 * Every word is a LabelBox of the panels kit and `labelClashes` (panels/geometry.ts) checks the layout: no word
 * under 9 pt, off the panel, over a pin, a needle, the cable or another word; the molded numbers stay inside their
 * face. XLR_MIN_H is the least height at text scale 1 with no clash at 359 wide (the pass-2 test proves it).
 */
import { XLR_FEMALE_FRONT, XLR_MALE_FRONT, type PinNo } from '../solder/geometry.ts';
import { mkLabel, pt, textWidth, type Clashable, type KeepOut, type LabelBox, type Rect } from '../panels/geometry.ts';

export type { PinNo };
export type Pt = { x: number; y: number };

export const XLR_MM = { shellR: 9.5, insertR: 7.75, pinR: 0.8, cable: 6.5, keyW: 3, keyD: 1.2 } as const;
/** Word size (pt at ts 1), the panel's edge pad, the needle past the shell and the gap before its word (× ts). */
export const XLR = { FS: 9, PAD: 3, NEEDLE_OUT: 5, WORD_GAP: 2, SIDE_GAP: 6, RING: 1.6, BEND: 0.55 } as const;
/** The least height at text scale 1 (dp) with no word clash at 359 wide. */
export const XLR_MIN_H = 82;

export type XlrOpts = { letter: string; flexed: boolean; nearPin: PinNo; farPin: PinNo };

export type XlrFace = {
  end: 'near' | 'far';
  gender: 'male' | 'female';
  c: Pt;
  /** px per mm */
  s: number;
  shellR: number;
  insertR: number;
  pinR: number;
  pins: Readonly<Record<PinNo, Pt>>;
  /** the latch key at the top of the shell */
  key: Rect;
};

export type XlrProbe = { lead: 'red' | 'black'; pin: Pt; ringR: number; from: Pt; to: Pt };

export type XlrLayout = Clashable & {
  ts: number;
  near: XlrFace;
  far: XlrFace;
  /** the cable's center line, near shell to far shell */
  cable: Pt[];
  cableW: number;
  probes: XlrProbe[];
};

const f = (n: number): number => Math.round(n * 100) / 100;
const box = (a: Pt, b: Pt, half: number): Rect => ({ x: Math.min(a.x, b.x) - half, y: Math.min(a.y, b.y) - half, w: Math.abs(b.x - a.x) + 2 * half, h: Math.abs(b.y - a.y) + 2 * half });

function face(end: 'near' | 'far', c: Pt, s: number): XlrFace {
  const gender = end === 'near' ? 'male' : 'female';
  const mm = gender === 'male' ? XLR_MALE_FRONT : XLR_FEMALE_FRONT;
  const pins = {} as Record<PinNo, Pt>;
  for (const p of [1, 2, 3] as const) pins[p] = { x: f(c.x + mm[p].x * s), y: f(c.y + mm[p].y * s) };
  const shellR = XLR_MM.shellR * s;
  const kw = XLR_MM.keyW * s;
  return {
    end,
    gender,
    c,
    s,
    shellR,
    insertR: XLR_MM.insertR * s,
    pinR: XLR_MM.pinR * s,
    pins,
    key: { x: c.x - kw / 2, y: c.y - shellR, w: kw, h: XLR_MM.keyD * s },
  };
}

/** The cable drawing for a panel w × h at text scale ts. */
export function xlrLayout(w: number, h: number, ts: number, o: XlrOpts): XlrLayout {
  const fs = pt(XLR.FS, ts);
  const lineH = 1.35 * fs;
  const pad = XLR.PAD * ts;
  const needle = XLR.NEEDLE_OUT * ts;
  const gap = XLR.WORD_GAP * ts;
  const side = XLR.SIDE_GAP * ts;
  const nearWords = ['NEAR END', 'MALE'];
  const farWords = ['FAR END', 'FEMALE'];
  const wordsW = Math.max(...[...nearWords, ...farWords].map((t) => textWidth(t, fs, 'label')));
  // the shell's radius: room above and below for a needle and a word, and room across for both faces
  const rH = (h - 2 * pad - 2 * (needle + gap + lineH)) / 2;
  // two faces (4 r) and a cable run as wide as its longest word
  const cableWordW = textWidth(`CABLE ${o.letter}, BENT`, fs, 'label') + 2 * gap;
  const rW = (w - 2 * (pad + wordsW + side) - cableWordW) / 4;
  const R = Math.max(4, Math.min(rH, rW));
  const s = R / XLR_MM.shellR;
  const cy = h / 2;
  const near = face('near', { x: pad + wordsW + side + R, y: cy }, s);
  const far = face('far', { x: w - (pad + wordsW + side + R), y: cy }, s);
  const cableW = XLR_MM.cable * s;

  // the cable: straight, or with a sharp bend in the middle while FLEX is ON
  const x1 = near.c.x + R;
  const x2 = far.c.x - R;
  const mid = (x1 + x2) / 2;
  const dip = Math.min(R * XLR.BEND * 2, h - pad - cy - cableW);
  const run = (x2 - x1) / 4;
  const cable: Pt[] = o.flexed
    ? [
        { x: x1, y: cy },
        { x: mid - run, y: cy },
        { x: mid, y: cy + dip },
        { x: mid + run, y: cy },
        { x: x2, y: cy },
      ]
    : [
        { x: x1, y: cy },
        { x: x2, y: cy },
      ];

  const keepOut: KeepOut[] = [
    { id: 'near_face', r: { x: near.c.x - R, y: cy - R, w: 2 * R, h: 2 * R }, solid: true },
    { id: 'far_face', r: { x: far.c.x - R, y: cy - R, w: 2 * R, h: 2 * R }, solid: true },
  ];
  // the cable runs on behind each shell: its boxes are clipped to the run between the shells
  for (let i = 1; i < cable.length; i++) {
    const b = box(cable[i - 1]!, cable[i]!, cableW / 2);
    const l = Math.max(b.x, x1);
    const r = Math.min(b.x + b.w, x2);
    keepOut.push({ id: `cable_${i}`, r: { x: l, y: b.y, w: r - l, h: b.h } });
  }
  for (const F of [near, far])
    for (const p of [1, 2, 3] as const) {
      const q = F.pins[p];
      const r = F.pinR + XLR.RING * ts;
      keepOut.push({ id: `${F.end}_pin${p}`, r: { x: q.x - r, y: q.y - r, w: 2 * r, h: 2 * r } });
    }

  const labels: LabelBox[] = [];
  // the molded numbers beside each pin, away from the face's middle line (left of a left pin, right of a right one
  // and of the bottom pin), inside the face
  for (const F of [near, far])
    for (const p of [1, 2, 3] as const) {
      const q = F.pins[p];
      const left = q.x < F.c.x - 1e-6;
      const off = F.pinR + XLR.RING * ts + gap;
      labels.push(mkLabel(`${F.end}_n${p}`, 'number', String(p), left ? q.x - off : q.x + off, q.y, fs, 'label', left ? 'right' : 'left', { host: `${F.end}_face` }));
    }
  // the words for each end, beside its face
  const wordRows = (words: string[], x: number, align: 'left' | 'right', id: string) =>
    words.forEach((t, i) => labels.push(mkLabel(`${id}_${i}`, 'end', t, x, cy + (i - (words.length - 1) / 2) * (lineH + gap), fs, 'label', align)));
  wordRows(nearWords, near.c.x - R - side, 'right', 'near_words');
  wordRows(farWords, far.c.x + R + side, 'left', 'far_words');
  // the cable's letter above its middle
  labels.push(mkLabel('cable_word', 'cable', `CABLE ${o.letter}${o.flexed ? ', BENT' : ''}`, mid, cy - cableW / 2 - gap - lineH / 2, fs, 'label', 'center'));

  // the probe tips: a ring on the pin, a needle out past the shell, the lead's word beyond it
  const probes: XlrProbe[] = [];
  const tip = (F: XlrFace, pin: PinNo, lead: 'red' | 'black') => {
    const q = F.pins[pin];
    // straight up from an upper pin, straight down from pin 3: the needle never crosses another pin or a number
    const u = { x: 0, y: q.y < F.c.y ? -1 : 1 };
    const ringR = F.pinR + XLR.RING * ts;
    const from = { x: q.x, y: q.y + u.y * ringR };
    const to = { x: q.x, y: F.c.y + u.y * (R + needle) };
    probes.push({ lead, pin: q, ringR, from, to });
    keepOut.push({ id: `${lead}_needle`, r: box(from, to, 1.2 * ts) });
    const word = lead === 'red' ? 'RED' : 'BLACK';
    const ww = textWidth(word, fs, 'label');
    const reach = Math.abs(u.x) * (ww / 2) + Math.abs(u.y) * (lineH / 2) + gap;
    labels.push(mkLabel(`${lead}_word`, lead === 'red' ? 'leadRed' : 'leadBlack', word, to.x + u.x * reach, to.y + u.y * reach, fs, 'label', 'center'));
  };
  tip(near, o.nearPin, 'red');
  tip(far, o.farPin, 'black');

  return { w, h, ts, near, far, cable, cableW, probes, labels, keepOut };
}

/** Every legibility fault of the drawing (the panels kit's own check). */
export { labelClashes as xlrClashes } from '../panels/geometry.ts';
