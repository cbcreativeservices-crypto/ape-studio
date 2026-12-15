/**
 * Electronics Workbench lab, Lesson 3: THE SUPPLY'S FACE, as a strip over the drawing (both views). Pure layout,
 * zero React: the node tests load it; lesson03.tsx only draws what `faceLayout` returns.
 *
 * WHAT IS DRAWN (one strip, two rows; the face of a bench supply, read only: every control is in the dock):
 *   row 1  SET 12 V   ● CV   ○ CC   (LIMIT knob) LIMIT 20 mA   + −  (the output posts)
 *   row 2  OUTPUT 12 V                                   in CC only: "AT 12 V THE LOAD WOULD DRAW 120 mA"
 * A lamp that is lit is a FILLED amber dot with its word in bright print; an unlit lamp is a hollow ring with its
 * word dim, so the lit lamp reads without color. The LIMIT knob's pointer sits near the counter-clockwise stop for
 * 20 mA and at the clockwise stop for OFF (the knob turned fully up); the word beside it says which.
 *
 * Every word comes from the model (scene.supply / scene.face). `faceClashes` proves no word under 9 pt, no two
 * words touching, and every word inside the strip, at the widths the tests list.
 */
import { textBox } from '../art/schematic/geometry.ts';

export type FaceInput = {
  setText: string;
  cvLit: boolean;
  ccLit: boolean;
  limitWords: string;
  /** The knob's pointer: false = OFF (turned fully up, the clockwise stop), true = 20 mA (near the counter-clockwise stop). */
  limitOn: boolean;
  outputWords: string;
  /** In CC only: what the load would draw with no limit ("AT 12 V THE LOAD WOULD DRAW 120 mA"), else ''. */
  demandWords: string;
};

export const FACE_FS = { main: 10, small: 9.5 } as const;
export const MIN_PT = 9;
const PAD = 8;
const GAP = 10;
const LAMP_R = 4.5;
const KNOB_R = 9;
const POST_R = 7;
/** The LIMIT knob's pointer angle (radians, counter-clockwise from 3 o'clock, y up). A knob turns clockwise from
 *  its stop at about 7:30 to its stop at about 4:30, and a real supply's limit rises as it turns: 20 mA, a low
 *  limit, sits just clockwise of the counter-clockwise stop (about 8 o'clock); OFF stands for the knob turned
 *  fully up, at the clockwise stop (4:30). */
export const LIMIT_ANGLE = { ma20: (-Math.PI * 3) / 4 - 0.35, off: -Math.PI / 4 } as const;

/** The strip's height at text scale 1 (two rows). */
export const FACE_H = 54;

export type FaceWord = { id: string; text: string; x: number; y: number; w: number; h: number; fs: number; bright: boolean };
export type FaceLayout = {
  w: number;
  h: number;
  ts: number;
  words: FaceWord[];
  lamps: { id: 'cv' | 'cc'; x: number; y: number; r: number; lit: boolean }[];
  /** The knob and its pointer line (from 0.35 r to 0.85 r along its angle). */
  knob: { x: number; y: number; r: number; angle: number; p0: { x: number; y: number }; p1: { x: number; y: number } };
  posts: { sign: '+' | '−'; x: number; y: number; r: number }[];
  /** The marks' boxes (lamps, knob, posts), for the clash check. */
  marks: { id: string; x: number; y: number; w: number; h: number }[];
};

/** The face laid out across a strip w × h (h ≥ FACE_H × ts). Rows are centered in their half of the strip. */
export function faceLayout(f: FaceInput, w: number, h: number, ts: number): FaceLayout {
  const fs = (a: number) => Math.max(MIN_PT, a) * ts;
  const pad = PAD * ts;
  const gap = GAP * ts;
  const y1 = h * 0.3;
  const y2 = h * 0.76;
  const words: FaceWord[] = [];
  const marks: FaceLayout['marks'] = [];
  const word = (id: string, text: string, x: number, cy: number, ask: number, bright: boolean) => {
    const tb = textBox(text, fs(ask));
    words.push({ id, text, x, y: cy - tb.h / 2, w: tb.w, h: tb.h, fs: fs(ask), bright });
    return x + tb.w;
  };
  let x = pad;
  x = word('set', f.setText, x, y1, FACE_FS.main, true) + gap;
  const lamps: FaceLayout['lamps'] = [];
  for (const [id, lit] of [
    ['cv', f.cvLit],
    ['cc', f.ccLit],
  ] as const) {
    const r = LAMP_R * ts;
    lamps.push({ id, x: x + r, y: y1, r, lit });
    marks.push({ id: `lamp:${id}`, x, y: y1 - r, w: 2 * r, h: 2 * r });
    x = word(id, id.toUpperCase(), x + 2 * r + 3 * ts, y1, FACE_FS.main, lit) + gap;
  }
  const kr = KNOB_R * ts;
  const angle = f.limitOn ? LIMIT_ANGLE.ma20 : LIMIT_ANGLE.off;
  const kx = x + kr;
  const knob = {
    x: kx,
    y: y1,
    r: kr,
    angle,
    p0: { x: kx + Math.cos(angle) * kr * 0.35, y: y1 - Math.sin(angle) * kr * 0.35 },
    p1: { x: kx + Math.cos(angle) * kr * 0.85, y: y1 - Math.sin(angle) * kr * 0.85 },
  };
  marks.push({ id: 'knob', x, y: y1 - kr, w: 2 * kr, h: 2 * kr });
  word('limit', f.limitWords, x + 2 * kr + 4 * ts, y1, FACE_FS.main, true);
  // the output posts at the right end
  const pr = POST_R * ts;
  const posts: FaceLayout['posts'] = [
    { sign: '+', x: w - pad - 3 * pr - 4 * ts, y: y1, r: pr },
    { sign: '−', x: w - pad - pr, y: y1, r: pr },
  ];
  for (const p of posts) marks.push({ id: `post:${p.sign}`, x: p.x - p.r, y: p.y - p.r, w: 2 * p.r, h: 2 * p.r });
  // row 2
  word('output', f.outputWords, pad, y2, FACE_FS.small, true);
  if (f.demandWords) {
    const tb = textBox(f.demandWords, fs(FACE_FS.small));
    word('demand', f.demandWords, w - pad - tb.w, y2, FACE_FS.small, true);
  }
  return { w, h, ts, words, lamps, knob, posts, marks };
}

const overlaps = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }, clear = 0) =>
  a.x < b.x + b.w + clear && b.x < a.x + a.w + clear && a.y < b.y + b.h + clear && b.y < a.y + a.h + clear;

/** Everything wrong with the face's words (empty = all clear). The post signs are drawn inside the posts. */
export function faceClashes(L: FaceLayout): string[] {
  const out: string[] = [];
  for (const wd of L.words) {
    if (wd.fs < MIN_PT * Math.min(1, L.ts) - 1e-9) out.push(`${wd.id} "${wd.text}" is ${wd.fs} pt`);
    if (wd.x < 0 || wd.y < 0 || wd.x + wd.w > L.w || wd.y + wd.h > L.h) out.push(`${wd.id} "${wd.text}" runs outside the strip`);
    for (const m of L.marks) if (overlaps(wd, m, 1)) out.push(`${wd.id} "${wd.text}" lies on ${m.id}`);
  }
  for (let i = 0; i < L.words.length; i++)
    for (let j = i + 1; j < L.words.length; j++) if (overlaps(L.words[i]!, L.words[j]!, 2)) out.push(`"${L.words[i]!.text}" and "${L.words[j]!.text}" overlap`);
  for (let i = 0; i < L.marks.length; i++) for (let j = i + 1; j < L.marks.length; j++) if (overlaps(L.marks[i]!, L.marks[j]!, 1)) out.push(`${L.marks[i]!.id} and ${L.marks[j]!.id} overlap`);
  return out;
}
