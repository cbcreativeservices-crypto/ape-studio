/**
 * Lesson 15 drawing — the inspection WORKFLOW (Pro Audio Safety Lab). Nine
 * numbered steps in a snake of three rows (read 1 → 9: left to right, then
 * right to left, then left to right, an arrow between each), and below them
 * an OBJECT CARD with its status tags and the four decisions. No person is
 * drawn (S10); no sound (S7). The KEY (exactly lesson15 figure.key, in order)
 * sits inside the same frame: one swatch per line below.
 *
 * Design units, origin top-left, y down, box 360 × 284. Pure, zero React.
 */
import type { FigLabel, KeySwatch } from '../../../grounding/art/figureKey/types';

export const BOX = { w: 360, h: 284 } as const;

export const INK = {
  step: { fill: '#16181d', stroke: '#5a5f6a' },
  brief: { fill: '#0f1a2b', stroke: '#6fa8ff' },
  card: { fill: '#121318', stroke: '#8a7a4a' },
  arrow: '#9a9ca5',
  text: '#e6e6e6',
  muted: '#9a9ca5',
  title: '#ffc64d',
  unseen: '#9a9ca5',
  inspected: '#6fa8ff',
  chosen: '#9fd0ff',
  pending: '#ffc64d',
  addressed: '#5bff85',
  decision: '#e6e6e6',
  stop: '#d8362a',
} as const;

const W = 100;
const H = 42;
const COLS = [10, 130, 250] as const;
const ROWS = [10, 66, 122] as const;

/** The nine steps, in workflow order, each placed on the snake. */
export const STEPS: readonly { n: number; title: string; x: number; y: number; brief?: true }[] = [
  { n: 1, title: 'SITE', x: COLS[0], y: ROWS[0] },
  { n: 2, title: 'BRIEF', x: COLS[1], y: ROWS[0], brief: true },
  { n: 3, title: 'INSPECT', x: COLS[2], y: ROWS[0] },
  { n: 4, title: 'CLASSIFY', x: COLS[2], y: ROWS[1] },
  { n: 5, title: 'WHO AND HOW BADLY', x: COLS[1], y: ROWS[1] },
  { n: 6, title: 'CONTROLS', x: COLS[0], y: ROWS[1] },
  { n: 7, title: 'DECISION', x: COLS[0], y: ROWS[2] },
  { n: 8, title: 'SIMULATED STATE', x: COLS[1], y: ROWS[2] },
  { n: 9, title: 'DEBRIEF', x: COLS[2], y: ROWS[2] },
];
export const STEP_SIZE = { w: W, h: H } as const;

/** One arrow between each pair of steps: [x1, y1, x2, y2] (the head is at x2, y2). */
export const ARROWS: readonly (readonly [number, number, number, number])[] = (() => {
  const out: [number, number, number, number][] = [];
  for (let i = 0; i < STEPS.length - 1; i++) {
    const a = STEPS[i];
    const b = STEPS[i + 1];
    if (a.y === b.y) {
      const right = b.x > a.x;
      out.push(right ? [a.x + W + 2, a.y + H / 2, b.x - 2, b.y + H / 2] : [a.x - 2, a.y + H / 2, b.x + W + 2, b.y + H / 2]);
    } else {
      out.push([a.x + W / 2, a.y + H + 2, b.x + W / 2, b.y - 2]);
    }
  }
  return out;
})();

/** The object card under the steps. */
export const CARD = { x: 10, y: 178, w: 340, h: 98 } as const;

export type Chip = { x: number; y: number; w: number; text: string; color: string };
const CHIP_H = 16;
export const CHIP_HEIGHT = CHIP_H;

export const STATUS_CHIPS: readonly Chip[] = [
  { x: 72, y: 198, w: 74, text: 'NOT YET SEEN', color: INK.unseen },
  { x: 152, y: 198, w: 62, text: 'INSPECTED', color: INK.inspected },
  { x: 220, y: 198, w: 80, text: 'ACTION CHOSEN', color: INK.chosen },
  // 176 wide: at the 9 pt floor (a 320-wide phone) the words are 137 pt and a 170 chip was 135 pt (art audit S-ART1-016)
  { x: 72, y: 220, w: 176, text: 'PENDING QUALIFIED CONFIRMATION', color: INK.pending },
  { x: 254, y: 220, w: 68, text: 'ADDRESSED', color: INK.addressed },
];
export const DECISION_CHIPS: readonly Chip[] = [
  { x: 72, y: 250, w: 56, text: 'PROCEED', color: INK.decision },
  { x: 134, y: 250, w: 56, text: 'CORRECT', color: INK.decision },
  { x: 196, y: 250, w: 40, text: 'HOLD', color: INK.decision },
  { x: 242, y: 250, w: 66, text: 'EMERGENCY', color: INK.decision },
];
/** The stop-work symbol beside HOLD and EMERGENCY. */
export const STOP = { cx: 326, cy: 258, r: 9 } as const;

export function octagon(cx: number, cy: number, r: number): string {
  const pts = Array.from({ length: 8 }, (_, i) => {
    const a = Math.PI / 8 + (i * Math.PI) / 4;
    return `${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`;
  });
  return `M${pts.join(' L')} Z`;
}

export const LABELS: readonly FigLabel[] = [
  ...STEPS.map<FigLabel>((s) => ({ x: s.x + W / 2, y: s.y + 6, w: W - 4, align: 'center', text: `${s.n} · ${s.title}`, fs: 10, color: s.brief ? '#bcd6ff' : INK.text })),
  { x: CARD.x + 8, y: CARD.y + 4, text: 'OBJECT CARD', fs: 10, color: INK.title, w: 160 },
  { x: CARD.x + 8, y: 200, text: 'STATUS', fs: 9, color: INK.muted, w: 54 },
  { x: CARD.x + 8, y: 252, text: 'DECISION', fs: 9, color: INK.muted, w: 54 },
  ...[...STATUS_CHIPS, ...DECISION_CHIPS].map<FigLabel>((c) => ({ x: c.x + c.w / 2, y: c.y + 2.5, w: c.w + 4, align: 'center', text: c.text, fs: 9, color: c.color, face: 'label' })),
];

/** One swatch per lesson15 figure.key line, same order. */
export const KEY_SWATCHES: readonly KeySwatch[] = [
  { kind: 'box', fill: INK.step.fill, stroke: INK.step.stroke },
  { kind: 'box', fill: INK.brief.fill, stroke: INK.brief.stroke },
  { kind: 'box', fill: INK.card.fill, stroke: INK.card.stroke },
  { kind: 'chip', text: 'INSPECTED', color: INK.inspected },
  { kind: 'chip', text: 'PENDING', color: INK.pending },
  { kind: 'chip', text: 'ADDRESSED', color: INK.addressed },
  { kind: 'chip', text: 'HOLD', color: INK.decision },
  { kind: 'stop' },
];
