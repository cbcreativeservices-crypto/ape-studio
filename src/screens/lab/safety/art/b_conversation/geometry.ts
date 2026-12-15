/**
 * Lesson 13 drawing, WHERE THINGS ARE. Left: the request in a speech box,
 * with WHO IS ASKING beside it (a role tag, not a drawn person), and under it
 * the reply area: the reply choices and the four parts of a good reply. Right:
 * the closed loop (say, repeat back, confirm). The speech box quotes the OPEN
 * card's request (words from data/lesson13). No person is drawn, no gear.
 *
 * Design units, origin top-left, y down, box 360 × 206. Pure, zero React.
 */
import type { FigLabel, KeySwatch } from '../../../grounding/art/figureKey/types';
import { INK } from '../../../grounding/art/figureKey/types';

export const BOX = { w: 360, h: 206 } as const;
export const ROLE = { x: 6, y: 6, w: 54, h: 54 } as const;
export const SPEECH = { x: 66, y: 6, w: 170, h: 54 } as const;
export const REPLY = { x: 6, y: 68, w: 230, h: 134 } as const;
export const LOOP = { x: 242, y: 6, w: 114, h: 196, cx: 299, cy: 110, r: 36 } as const;

export const REQUEST_BLUE = '#9fd0ff';
export const LOOP_GREEN = '#7fe0a0';
export const PART_COLORS = ['#ffc64d', '#ff6b5e', '#7fe0a0', '#9fd0ff'] as const;
export const PARTS = ['NAME THE CONCERN', 'HOLD OR STOP', 'OFFER A SAFER WAY', 'NOTIFY AND CONFIRM'] as const;
export const CHOICE_Y = [REPLY.y + 22, REPLY.y + 36, REPLY.y + 50] as const;
export const PART_Y0 = REPLY.y + 76;
export const PART_STEP = 14;

/** Who is asking, and the request in their words, per card. */
export const REQUESTS: Readonly<Record<string, { role: string; says: string }>> = {
  s13_card_console: { role: 'MANAGER', says: '“Just move that console yourself.”' },
  s13_card_iem: { role: 'PERFORMER', says: '“Make my in-ears way louder.”' },
  s13_card_earth: { role: 'PRODUCER', says: '“The ground pin doesn’t matter.”' },
  s13_card_doors: { role: 'STAGE MANAGER', says: '“Open the doors.”' },
  s13_card_rigging: { role: 'MANAGER', says: '“Set up under the speakers.”' },
  s13_card_weather: { role: 'ORGANIZER', says: '“The storm will miss us.”' },
  s13_card_insist: { role: 'MANAGER', says: '“I said do it. We don’t have time for this.”' },
  s13_card_loop: { role: 'COWORKER', says: '“Ready to power the amps?”' },
  s13_card_near_miss: { role: 'COWORKER', says: '“No harm done, let’s not make a thing of it.”' },
};

/** The loop's three steps, clockwise from the top. */
export const LOOP_STEPS = [
  { word: 'SAY IT', a: -90 },
  { word: 'REPEAT BACK', a: 30 },
  { word: 'CONFIRM', a: 150 },
] as const;
export const loopPoint = (deg: number, r: number = LOOP.r) => ({ x: LOOP.cx + r * Math.cos((deg * Math.PI) / 180), y: LOOP.cy + r * Math.sin((deg * Math.PI) / 180) });

export const LABELS: readonly FigLabel[] = [
  { x: ROLE.x + ROLE.w / 2, y: ROLE.y + 3, text: 'WHO', fs: 9, color: INK.text, align: 'center', w: ROLE.w }, // on the badge's colored header band: the muted grey was hard to read on the red band (lead, seen at 375 x 812)
  { x: REPLY.x + 8, y: REPLY.y + 5, text: 'REPLY CHOICES · UNDER TRY IT', fs: 9, color: INK.title, align: 'left', w: 200 },
  { x: REPLY.x + 8, y: REPLY.y + 60, text: 'A GOOD REPLY:', fs: 9, color: INK.title, align: 'left', w: 200 },
  ...PARTS.map((p, i): FigLabel => ({ x: REPLY.x + 30, y: PART_Y0 + i * PART_STEP - 5.5, text: p, fs: 9, color: INK.text, align: 'left', w: 190 })),
  ...PARTS.map((_, i): FigLabel => ({ x: REPLY.x + 17, y: PART_Y0 + i * PART_STEP - 5.5, text: String(i + 1), fs: 9, color: PART_COLORS[i], align: 'center', w: 12 })),
  { x: LOOP.x + LOOP.w / 2, y: LOOP.y + 5, text: 'CLOSED LOOP', fs: 9.5, color: LOOP_GREEN, align: 'center', w: LOOP.w },
  ...LOOP_STEPS.map((s): FigLabel => {
    const p = loopPoint(s.a, LOOP.r + 14);
    // The two lower words sit on one row: pin them to the panel's two edges
    // (centered, CONFIRM and REPEAT BACK ran into each other at 375 wide).
    if (s.a === 150) return { x: LOOP.x + 4, y: LOOP.cy + LOOP.r + 8, text: s.word, fs: 9, color: INK.text, align: 'left', w: 50 };
    if (s.a === 30) return { x: LOOP.x + LOOP.w - 4, y: LOOP.cy + LOOP.r + 8, text: s.word, fs: 9, color: INK.text, align: 'right', w: 60 };
    return { x: Math.min(Math.max(p.x, LOOP.x + 30), LOOP.x + LOOP.w - 30), y: p.y - (s.a === -90 ? 14 : -2), text: s.word, fs: 9, color: INK.text, align: 'center', w: 60 };
  }),
];

/** The role tag and the speech box words for the open card. */
export function requestLabels(cardId: string | undefined): FigLabel[] {
  const r = cardId ? REQUESTS[cardId] : undefined;
  return [
    { x: ROLE.x + ROLE.w / 2, y: ROLE.y + 17, text: r?.role ?? '?', fs: 9, color: REQUEST_BLUE, align: 'center', w: ROLE.w - 4 },
    { x: SPEECH.x + 10, y: SPEECH.y + 6, text: 'REQUEST', fs: 9, color: REQUEST_BLUE, align: 'left', w: 80 },
    { x: SPEECH.x + 10, y: SPEECH.y + 18, text: r?.says ?? 'Open a request below to see it here.', fs: 9, color: INK.text, align: 'left', w: SPEECH.w - 16, face: 'body' },
  ];
}

/** Who is asking and the open request, as words a screen reader can speak (the
 *  words over the drawing are hidden from it). Empty when no request is open. */
export function requestWords(cardId: string | undefined): string {
  const r = cardId ? REQUESTS[cardId] : undefined;
  return r ? ` WHO: ${r.role}. REQUEST: ${r.says}` : '';
}

/** One swatch per figure.key line (data/lesson13), same order. */
export const KEY_SWATCHES: readonly KeySwatch[] = [
  { kind: 'box', fill: '#0e1622', stroke: REQUEST_BLUE, text: 'REQUEST', textColor: REQUEST_BLUE },
  { kind: 'dots', color: '#8a8e98', n: 3 },
  { kind: 'letter', text: '1', color: PART_COLORS[0] },
  { kind: 'letter', text: '2', color: PART_COLORS[1] },
  { kind: 'letter', text: '3', color: PART_COLORS[2] },
  { kind: 'letter', text: '4', color: PART_COLORS[3] },
  { kind: 'arrow', color: LOOP_GREEN },
];

export const MARK_LOOP = { x: LOOP.x, y: LOOP.y, w: LOOP.w, h: LOOP.h } as const;
