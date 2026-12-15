/**
 * Lesson 9 drawing — WHERE THINGS ARE: a top-down stage and rack. The mic
 * line from the stage to the mixer has four routes, each its OWN lane (no two
 * lanes cross or share a run; every lane starts at the mic and ends at its own
 * point on the mixer):
 *
 *   A  along the lighting feeder for most of the stage width (12 units away);
 *   B  a separate path round the back and far side of the stage;
 *   C  one short crossing of the feeder at a right angle, then away from it;
 *   D  the shortest path, crossing the feeder and running right alongside
 *      the dimmer rack.
 *
 * The guitar's short UNBALANCED lead goes to a DI on the stage; the DI's
 * BALANCED line has its own lane. Power is drawn apart from signal: the
 * feeder, the dimmer rack and its transformer, the power tray (audio not
 * allowed) and the coiled power reel by the amp rack. Risk is shown in WORDS
 * only (engine/evaluateRouting), never a number.
 *
 * Design units, origin top-left, y down, box 360 × 372. Pure, zero React.
 */
import type { FigLabel, KeySwatch } from '../figureKey/types';
import { INK } from '../figureKey/types';
import { oswaldWidth } from '../sharedB/textWidth';

export const BOX = { w: 360, h: 372 } as const;

export const STAGE = { x: 16, y: 12, w: 328, h: 124 } as const;
export const MIC = { cx: 250, cy: 52, r: 6 } as const;
export const GUITAR = { cx: 56, cy: 44 } as const;
export const DI = { x: 46, y: 84, w: 20, h: 16 } as const;
export const MIXER = { x: 120, y: 314, w: 110, h: 36 } as const;
export const AMP_RACK = { x: 104, y: 168, w: 60, h: 36 } as const;
export const REEL = { cx: 134, cy: 236, r: 14 } as const;
export const RACK = { x: 300, y: 230, w: 48, h: 60 } as const;
export const RISK_BOX = { x: 104, y: 64, w: 136, h: 40 } as const;

/** The words in the RISK LABEL box start 6 units in from each side and 4 down. */
export const RISK_PAD = { x: 6, top: 4 } as const;
/** The smallest type on a drawing (pt): the words stop shrinking here. */
const FLOOR_PT = 9;
const RISK_LINE = 1.2;
/** The room (pt) a line must have to spare to be called a fit. */
export const RISK_HEAD_SPARE = 3;
export const RISK_WORD_SPARE = 2;

export type RiskLabelFit = {
  /** The box's first line, always ONE line; null where the risk words need the room. */
  head: string | null;
  /** The first line's letter spacing (pt): 0.4, or 0 where 0.4 would not fit. */
  headSpacing: number;
  /** The risk words: one line (fitted, never under 9 pt), or two at 9 pt. */
  wordLines: 1 | 2;
};

/**
 * What the RISK LABEL box prints for an answered card at scale `k` (pure).
 * Pass-1 redo 2026-12-14:
 *   G-ART2-005  "RISK LABEL · THE POWER TRAY" is 117.6 pt at the 9 pt floor;
 *               the box holds 112.3 pt on a 360 pt wide phone, so the line
 *               wrapped onto a second one. It now stays on ONE line: with
 *               its letter spacing where that fits, without it where that
 *               fits (106.8 pt), else the card's short name alone.
 *   G-ART2-021  "ESCALATE: NO ALLOWED ROUTE" is 111.0 pt at 9 pt; the box
 *               holds 98.5 pt on a 320 pt wide phone, so its last word was
 *               cut. Risk words that do not fit one line at 9 pt take two
 *               lines (also at 360, where one line fits by only 1.3 pt);
 *               where the box is too short for three lines the first line
 *               gives way (the label goes, never the risk words).
 * `title` is the card's short name ("ROUTE A", "THE POWER TRAY").
 */
export function riskLabelFit(title: string, word: string, k: number): RiskLabelFit {
  const inner = (RISK_BOX.w - RISK_PAD.x * 2) * k;
  // A one-line text that turns out wider than its box is cut, so a line is called a fit only with room to
  // spare: RISK_HEAD_SPARE pt for the first line, RISK_WORD_SPARE pt for the risk words (two lines cost nothing
  // where one would do: the words still print on one line when they fit it).
  const wordLines: 1 | 2 = oswaldWidth(word, FLOOR_PT, 0, 'semiBold') + RISK_WORD_SPARE <= inner ? 1 : 2;
  const fits = (text: string, spacing: number) => oswaldWidth(text, FLOOR_PT, spacing) + RISK_HEAD_SPARE <= inner;
  const full = `RISK LABEL · ${title}`;
  const head = fits(full, 0) ? full : title;
  const headSpacing = fits(head, 0.4) ? 0.4 : 0;
  const headPt = Math.max(FLOOR_PT, FLOOR_PT * k);
  const room = (RISK_BOX.h - RISK_PAD.top) * k;
  if (wordLines === 2 && headPt * RISK_LINE + 2 * FLOOR_PT * RISK_LINE > room) return { head: null, headSpacing: 0, wordLines };
  return { head, headSpacing, wordLines };
}

/** The lighting feeder: across the stage front, then down into the rack. */
export const FEEDER = 'M96 128 H324 V230';
export const FEEDER_W = 5;

/** The power tray from the rack to the mixer (no audio allowed in it). */
export const TRAY = [
  { x: 318, y: 290, w: 12, h: 54 },
  { x: 230, y: 332, w: 100, h: 12 },
] as const;

/** The four mic-line routes, each its own lane, keyed by the lesson card. */
export const ROUTES: readonly { cardId: string; letter: 'A' | 'B' | 'C' | 'D'; d: string; badge: { x: number; y: number } }[] = [
  { cardId: 'l09_card_parallel', letter: 'A', d: 'M250 58 V116 H84 V344 H120', badge: { x: 170, y: 116 } },
  { cardId: 'l09_card_separate', letter: 'B', d: 'M250 46 V24 H26 V362 H150 V350', badge: { x: 140, y: 24 } },
  { cardId: 'l09_card_crossing', letter: 'C', d: 'M256 52 H268 V290 H210 V314', badge: { x: 268, y: 92 } },
  { cardId: 'l09_card_transformer', letter: 'D', d: 'M254 47 H292 V304 H224 V314', badge: { x: 292, y: 180 } },
];

/**
 * Route D's own color (owner answer A1, 2026-12-15): its lane, its letter
 * badge and its KEY swatch. Routes C and D leave the mic side by side and run
 * down the same side of the plan, and both were the mic-line blue. A rose
 * pink is far from that blue, from the feeder's orange, the guitar lead's
 * violet, the DI line's pale blue and the open card's amber, also for the
 * common kinds of color blindness (test/answers1215_GB). Routes A, B and C
 * keep the mic-line blue; nothing else on the plan changed.
 */
export const ROUTE_D_INK = '#ff6fae';
/** Route D's badge when its card is closed: the same dark disc as the others, in its own hue. */
export const ROUTE_D_BADGE = ['#4a1f36', '#2a1120', '#1b0a14'] as const;
export const routeInk = (letter: string): string => (letter === 'D' ? ROUTE_D_INK : INK.signal);

/** The guitar's unbalanced lead (to the DI) and the DI's balanced line. */
export const UNBALANCED = 'M56 52 V84';
export const BALANCED = 'M56 100 V356 H130 V350';

/** The touch spot of every card on the plan (centers; each spot is a 44 pt
 *  target on screen whatever the scale). */
export const SPOTS: Readonly<Record<string, { x: number; y: number; name: string }>> = {
  l09_card_parallel: { ...ROUTES[0].badge, name: 'Route A' },
  l09_card_separate: { ...ROUTES[1].badge, name: 'Route B' },
  l09_card_crossing: { ...ROUTES[2].badge, name: 'Route C' },
  l09_card_transformer: { ...ROUTES[3].badge, name: 'Route D' },
  l09_card_balance: { x: DI.x + DI.w / 2, y: DI.y + DI.h / 2, name: 'The guitar line and its DI' },
  l09_card_no_route: { x: 280, y: 338, name: 'The power tray' },
  l09_card_reel: { x: REEL.cx, y: REEL.cy, name: 'The coiled power reel' },
};
export const BADGE_R = 9;

/** Polyline points of an 'M x y H x V y …' path (for tests: no two lanes
 *  share a point except where the model says). */
export function lanePoints(d: string): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  let x = 0;
  let y = 0;
  for (const m of d.matchAll(/([MHVL])\s*([\d.]+)(?:\s+([\d.]+))?/g)) {
    const [, c, a, b] = m;
    if (c === 'M' || c === 'L') {
      x = Number(a);
      y = Number(b);
    } else if (c === 'H') x = Number(a);
    else y = Number(a);
    out.push({ x, y });
  }
  return out;
}

export const LABELS: readonly FigLabel[] = [
  { x: 290, y: 15, text: 'STAGE', fs: 9.5, color: INK.muted, align: 'left', w: 50 },
  { x: 242, y: 46, text: 'MIC', fs: 9.5, color: INK.signal, align: 'right', w: 40, face: 'bold' },
  { x: 70, y: 37, text: 'GUITAR', fs: 9, color: '#c9a6ff', align: 'left', w: 50 },
  { x: DI.x + DI.w / 2, y: DI.y + 2, text: 'DI', fs: 9, color: '#0b0c0f', align: 'center', w: DI.w, face: 'bold' },
  { x: 100, y: 137, text: 'LIGHTING FEEDER', fs: 9, color: '#ff8a1e', align: 'left', w: 110 },
  { x: RACK.x + RACK.w / 2, y: RACK.y + 5, text: 'DIMMER', fs: 9, color: INK.text, align: 'center', w: RACK.w },
  { x: RACK.x + RACK.w / 2, y: RACK.y + 16, text: 'RACK', fs: 9, color: INK.text, align: 'center', w: RACK.w },
  { x: AMP_RACK.x + AMP_RACK.w / 2, y: AMP_RACK.y + 12, text: 'AMP RACK', fs: 9, color: INK.text, align: 'center', w: AMP_RACK.w },
  { x: REEL.cx, y: REEL.cy + REEL.r + 3, text: 'POWER REEL', fs: 9, color: INK.text, align: 'center', w: 80 },
  { x: MIXER.x + MIXER.w / 2, y: MIXER.y + 11, text: 'MIXER', fs: 10, color: INK.text, align: 'center', w: MIXER.w },
  { x: 280, y: 348, text: 'POWER TRAY', fs: 9, color: '#e0a35c', align: 'center', w: 100 },
];

export const KEY_SWATCHES: readonly KeySwatch[] = [
  { kind: 'line', color: INK.signal },
  { kind: 'line', color: '#ff8a1e', width: 5 },
  { kind: 'box', fill: '#2a2d35', stroke: '#9a9faa', text: 'DIM' },
  { kind: 'reel' },
  { kind: 'letter', text: 'A', color: INK.signal },
  { kind: 'letter', text: 'B', color: INK.signal },
  { kind: 'letter', text: 'C', color: INK.signal },
  { kind: 'letter', text: 'D', color: ROUTE_D_INK },
  { kind: 'line', color: '#9fd0ff', double: true },
  { kind: 'line', color: '#c9a6ff', dash: true, width: 2 },
  { kind: 'chip', text: 'RISK', color: INK.title },
];
