/**
 * Lesson 12 drawing — WHERE THINGS ARE: the job timeline in three columns
 * (1 Before, 2 During, 3 Shutdown) with checklist items in each, then the
 * emergency card (with the stop-work symbol) and the six-part report card.
 * Text cards and equipment only: no person is drawn (owner decision D10).
 * The item words are short forms of the lesson's own points (data/lesson12).
 *
 * Design units, origin top-left, y down, box 360 × 344. Pure, zero React.
 */
import type { FigLabel, KeySwatch } from '../figureKey/types';
import { INK } from '../figureKey/types';

export const BOX = { w: 360, h: 344 } as const;

export const COLUMNS = [
  { id: 'before', n: '1', title: 'BEFORE', x: 4, items: ['Read every label', 'Inspect gear and cords', 'Use verified circuits', 'Share the power plan'] },
  { id: 'during', n: '2', title: 'DURING', x: 123, items: ['Never defeat protective earth', 'No bypass, no bigger fuse', 'Stop if a breaker keeps tripping', 'Hands off damaged powered gear'] },
  { id: 'shutdown', n: '3', title: 'SHUTDOWN', x: 242, items: ['Mute first', 'Follow the maker’s order', 'Unplug by the plug', 'Mind stored energy'] },
] as const;
export const COL = { y: 26, w: 114, h: 172 } as const;
/** How wide a checklist line may print (design units; on a phone the words stay 9 pt, so this is points there).
 *  80, so a line ends inside its column on a 360 pt wide phone (scale 0.906: the words start 21.7 pt into a
 *  103.3 pt column, 21.7 + 80 = 101.7). It was 86: “Share the power plan” (82.9 pt) stayed on one line and
 *  passed the column’s edge by 1.4 pt. Now it takes two lines, like its neighbors. Pass-1 redo G-ART2-007. */
export const ITEM_TEXT_W = COL.w - 34;
export const ITEM = { y0: 50, step: 36, tick: 11 } as const;

/** The timeline bar across the top (an arrow: the job runs left to right). */
export const BAR = { y: 13, x0: 10, x1: 346 } as const;

/** The two cards are 134 tall (were 126) so the EMERGENCY card’s last line, which takes two lines at every
 *  phone width, ends inside the card: 8 pt to spare at 375 wide, 7 at 360, 3 at 320. Pass-1 redo G-ART2-008. */
export const EMERGENCY = { x: 4, y: 206, w: 186, h: 134, stop: { cx: 20, cy: 222, r: 10 } } as const;
export const REPORT = { x: 196, y: 206, w: 160, h: 134 } as const;
/** How wide an EMERGENCY line may print: 156 (was 170), so the long last line breaks before “confirmed” and
 *  both its lines end inside the card on a 360 pt wide phone (it ran 4.6 pt past the card’s right edge there). */
export const EMERGENCY_TEXT_W = EMERGENCY.w - 30;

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
    ...c.items.map((t, i): FigLabel => ({ x: c.x + 24, y: ITEM.y0 + i * ITEM.step - 1, text: t, fs: 9, color: INK.text, align: 'left', w: ITEM_TEXT_W, face: 'body' })),
  ]),
  { x: EMERGENCY.x + 36, y: EMERGENCY.y + 7, text: 'EMERGENCY', fs: 10.5, color: INK.stop, align: 'left', w: 130 },
  ...EMERGENCY_LINES.map((t, i): FigLabel => ({ x: EMERGENCY.x + 10, y: EMERGENCY.y + 30 + i * 18, text: t, fs: 9, color: INK.text, align: 'left', w: EMERGENCY_TEXT_W, face: 'body' })),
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
