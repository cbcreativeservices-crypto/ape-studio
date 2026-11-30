/**
 * Lesson 12 drawing — WHERE THINGS ARE: the job timeline in three columns
 * (1 Before, 2 During, 3 Shutdown) with checklist items in each, then the
 * emergency card (with the stop-work symbol) and the six-part report card.
 * Text cards and equipment only: no person is drawn (owner decision D10).
 * The item words are short forms of the lesson's own points (data/lesson12).
 *
 * Design units, origin top-left, y down, box 360 × 336. Pure, zero React.
 */
import type { FigLabel, KeySwatch } from '../figureKey/types';
import { INK } from '../figureKey/types';

export const BOX = { w: 360, h: 336 } as const;

export const COLUMNS = [
  { id: 'before', n: '1', title: 'BEFORE', x: 4, items: ['Read every label', 'Inspect gear and cords', 'Use verified circuits', 'Share the power plan'] },
  { id: 'during', n: '2', title: 'DURING', x: 123, items: ['Never defeat PE', 'No bypass, no bigger fuse', 'Stop if a breaker keeps tripping', 'Hands off damaged powered gear'] },
  { id: 'shutdown', n: '3', title: 'SHUTDOWN', x: 242, items: ['Mute first', 'Follow the maker’s order', 'Unplug by the plug', 'Mind stored energy'] },
] as const;
export const COL = { y: 26, w: 114, h: 172 } as const;
export const ITEM = { y0: 50, step: 36, tick: 11 } as const;

/** The timeline bar across the top (an arrow: the job runs left to right). */
export const BAR = { y: 13, x0: 10, x1: 346 } as const;

export const EMERGENCY = { x: 4, y: 206, w: 186, h: 126, stop: { cx: 20, cy: 222, r: 10 } } as const;
export const REPORT = { x: 196, y: 206, w: 160, h: 126 } as const;

export const EMERGENCY_LINES = [
  'Don’t touch them or the gear.',
  'Keep others back.',
  'Call emergency services.',
  'Power cut by an authorized person.',
  'First aid only once the power is confirmed off.',
] as const;
export const REPORT_LINES = ['1 Symptom', '2 Equipment involved', '3 Location', '4 Action taken', '5 Who was notified', '6 Restrictions still in place'] as const;

export const LABELS: readonly FigLabel[] = [
  ...COLUMNS.flatMap((c): FigLabel[] => [
    { x: c.x + COL.w / 2, y: COL.y + 5, text: `${c.n} ${c.title}`, fs: 10.5, color: INK.title, align: 'center', w: COL.w },
    ...c.items.map((t, i): FigLabel => ({ x: c.x + 24, y: ITEM.y0 + i * ITEM.step - 1, text: t, fs: 9, color: INK.text, align: 'left', w: COL.w - 28, face: 'body' })),
  ]),
  { x: EMERGENCY.x + 36, y: EMERGENCY.y + 7, text: 'EMERGENCY', fs: 10.5, color: INK.stop, align: 'left', w: 130 },
  ...EMERGENCY_LINES.map((t, i): FigLabel => ({ x: EMERGENCY.x + 10, y: EMERGENCY.y + 30 + i * 18, text: t, fs: 9, color: INK.text, align: 'left', w: EMERGENCY.w - 16, face: 'body' })),
  { x: REPORT.x + 10, y: REPORT.y + 7, text: 'REPORT · SIX PARTS', fs: 10.5, color: INK.title, align: 'left', w: 156 },
  ...REPORT_LINES.map((t, i): FigLabel => ({ x: REPORT.x + 10, y: REPORT.y + 28 + i * 15.5, text: t, fs: 9, color: INK.text, align: 'left', w: REPORT.w - 16, face: 'body' })),
];

export const KEY_SWATCHES: readonly KeySwatch[] = [
  { kind: 'box', fill: '#14161b', stroke: INK.title, text: '1', textColor: INK.title },
  { kind: 'box', fill: '#14161b', stroke: INK.title, text: '2', textColor: INK.title },
  { kind: 'box', fill: '#14161b', stroke: INK.title, text: '3', textColor: INK.title },
  { kind: 'tick' },
  { kind: 'stop' },
  { kind: 'box', fill: '#200c0a', stroke: INK.stop, text: 'CALL', textColor: INK.stop },
  { kind: 'box', fill: '#1a160c', stroke: INK.title, text: '1–6', textColor: INK.title },
];
