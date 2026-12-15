/**
 * Lesson 12 drawing, WHERE THINGS ARE. Top left: the fictional festival site
 * plan (stage, mix tent, power distribution, crew canopy, the shelter
 * building and the hard-topped vehicle lot), each place marked as substantial
 * shelter or not a shelter. Top right: the fictional weather panel (forecast,
 * the wind against the event plan's action threshold, and the thunder clock
 * with its 30-minute wait). Bottom: the day's timeline, one tick per card in
 * data/lesson12 (array order), evenly spaced; the open card's tick is lit.
 * No live weather, no numbers for wind; no person is drawn.
 *
 * Design units, origin top-left, y down, box 360 × 262. Pure, zero React.
 */
import type { FigLabel, KeySwatch } from '../../../grounding/art/figureKey/types';
import { INK } from '../../../grounding/art/figureKey/types';

export const BOX = { w: 360, h: 262 } as const;
export const SITE = { x: 4, y: 4, w: 212, h: 172 } as const;
export const WX = { x: 222, y: 4, w: 134, h: 172 } as const;
export const LINE = { x: 4, y: 182, w: 352, h: 76 } as const;

export const SHELTER_GREEN = '#5bff85';
export const NOT_SHELTER = '#ff9a3c';
export const WIND_RED = '#ff6b5e';

/** Places on the site plan. `shelter`: substantial shelter (true) or not (false); undefined = not a shelter question. */
export const PLACES = [
  { id: 'stage', name: 'STAGE', x: 64, y: 22, w: 92, h: 34, shelter: false },
  { id: 'power', name: 'POWER', x: 22, y: 66, w: 34, h: 18, shelter: undefined },
  { id: 'mix', name: 'MIX TENT', x: 88, y: 98, w: 46, h: 24, shelter: false },
  { id: 'crew', name: 'CREW CANOPY', x: 142, y: 66, w: 68, h: 30, shelter: false },
  { id: 'building', name: 'SHELTER BUILDING', x: 12, y: 116, w: 58, h: 52, shelter: true },
  { id: 'lot', name: 'HARD-TOP VEHICLES', x: 146, y: 116, w: 64, h: 52, shelter: true },
] as const;

/** The wind bar and the plan's threshold mark (no numbers). */
export const WIND = { x: 230, y: 74, w: 116, h: 9, threshold: 0.72 } as const;
/** How far above the bar the WIND row's words start: clear of the threshold pointer (top at 6.5 above the bar). */
export const WIND_WORD_DY = 17;
export const CLOCK = { cx: 262, cy: 140, r: 24 } as const;

/** The timeline ticks: one per card, evenly spaced. */
export const TICK = { x0: 26, x1: 334, y: 226 } as const;
export const tickX = (i: number, n: number) => TICK.x0 + ((TICK.x1 - TICK.x0) * i) / Math.max(1, n - 1);

/** The time at the start of a card title ("8:00 a.m. Setup…" → "8:00"). */
export const timeOf = (title: string) => /^(\d{1,2}:\d{2})/.exec(title)?.[1] ?? '';
export const halfOf = (title: string) => /^\d{1,2}:\d{2} ([ap])\.m\./.exec(title)?.[1] === 'a' ? 'a.m.' : 'p.m.';

/** The card on which thunder comes again, 20 minutes into the wait. */
export const THUNDER_AGAIN_CARD = 's12_card_thunder_again';
/** The clock's reading before any thunder: one line inside the round clock
 *  (it was NO / THUNDER / YET on three lines, which hung below the clock on a
 *  narrow phone; the words THUNDER CLOCK stand beside it; S-ART2-011). */
export const CLOCK_IDLE = 'NONE YET';

/** What the weather panel shows at each step of the day (by card id).
 *  `thunderAgainRight`: whether the "Thunder again" card is answered right.
 *  Until it is, that step's clock reads what the card says it reads (20 MIN),
 *  so the clock does not answer the card; after, BACK TO 0 (S-TXT2-004). Left
 *  out, the step reads BACK TO 0 as before. */
export function weatherAt(cardId: string | undefined, thunderAgainRight: boolean = true): { windOver: boolean; clock: string; minutes: number | null } {
  switch (cardId) {
    case 's12_card_wind':
      return { windOver: true, clock: CLOCK_IDLE, minutes: null };
    case 's12_card_thunder':
      return { windOver: true, clock: '0 MIN', minutes: 0 };
    case 's12_card_rain_power':
      // Thunder is still rumbling at 3:50 (the card says so): the 4:10 card's "20 minutes since the last thunder"
      // counts from here. It read 10 MIN, which made 4:10 a full 30 minutes (S2-008).
      return { windOver: true, clock: '0 MIN', minutes: 0 };
    case THUNDER_AGAIN_CARD:
      return thunderAgainRight ? { windOver: true, clock: 'BACK TO 0', minutes: 0 } : { windOver: true, clock: '20 MIN', minutes: 20 };
    case 's12_card_clearing':
      return { windOver: false, clock: '35 MIN', minutes: 35 };
    default:
      return { windOver: false, clock: CLOCK_IDLE, minutes: null };
  }
}

export const LABELS: readonly FigLabel[] = [
  { x: SITE.x + 8, y: SITE.y + 4, text: 'SITE PLAN (FICTIONAL)', fs: 9.5, color: INK.title, align: 'left', w: 150 },
  ...PLACES.map((p): FigLabel => ({ x: p.x + p.w / 2, y: p.y + p.h / 2 - (p.name.length > 10 ? 11 : 5.5), text: p.name, fs: 9, color: p.shelter === true ? SHELTER_GREEN : p.shelter === false ? NOT_SHELTER : INK.text, align: 'center', w: p.w + 4 })),
  { x: WX.x + 8, y: WX.y + 4, text: 'WEATHER (FICTIONAL)', fs: 9.5, color: INK.title, align: 'left', w: 124 },
  { x: WX.x + 8, y: WX.y + 20, text: 'Forecast: storms and strong gusts this afternoon', fs: 9, color: INK.text, align: 'left', w: 120, face: 'body' },
  // WIND_WORD_DY above the bar: the threshold mark's pointer reaches 6.5 above it and ran into the S of THRESHOLD at 13 (lead, seen at 375 x 812)
  { x: WIND.x, y: WIND.y - WIND_WORD_DY, text: 'WIND', fs: 9, color: INK.muted, align: 'left', w: 40 },
  { x: WIND.x + WIND.w * WIND.threshold, y: WIND.y + 14, text: 'PLAN THRESHOLD', fs: 9, color: INK.text, align: 'center', w: 80 },
  { x: CLOCK.cx + CLOCK.r + 6, y: CLOCK.cy - 22, text: 'THUNDER CLOCK', fs: 9, color: INK.muted, align: 'left', w: 56 },
  { x: CLOCK.cx + CLOCK.r + 6, y: CLOCK.cy + 2, text: 'WAIT: 30 MIN', fs: 9, color: INK.text, align: 'left', w: 56 },
  { x: LINE.x + 8, y: LINE.y + 4, text: 'THE DAY, IN ORDER', fs: 9.5, color: INK.title, align: 'left', w: 200 },
];

/** The words that follow the open step: the clock reading and each tick's time. */
export function stepLabels(titles: readonly string[], openIdx: number, cardId: string | undefined, thunderAgainRight: boolean = true): FigLabel[] {
  const w = weatherAt(cardId, thunderAgainRight);
  return [
    // one line sits on the clock's center; only BACK TO 0 is long enough to need the two-line offset
    { x: CLOCK.cx, y: CLOCK.cy - (w.clock.length > CLOCK_IDLE.length ? 11 : 6), text: w.clock, fs: 9, color: w.minutes === null ? INK.muted : INK.text, align: 'center', w: CLOCK.r * 2 - 6 },
    { x: WIND.x + WIND.w, y: WIND.y - WIND_WORD_DY, text: w.windOver ? 'OVER THRESHOLD' : 'UNDER THRESHOLD', fs: 9, color: w.windOver ? WIND_RED : SHELTER_GREEN, align: 'right', w: 92 },
    ...titles.map((t, i): FigLabel => ({ x: tickX(i, titles.length), y: TICK.y + 8, text: timeOf(t), fs: 9, color: i === openIdx ? INK.title : INK.text, align: 'center', w: 40 })),
    ...titles.map((t, i): FigLabel => ({ x: tickX(i, titles.length), y: TICK.y + 19, text: halfOf(t), fs: 9, color: INK.muted, align: 'center', w: 40 })),
  ];
}

/** What the weather panel and the timeline show at the open step, as words a
 *  screen reader can speak (the words over the drawing are hidden from it). */
export function stepWords(titles: readonly string[], openIdx: number, cardId: string | undefined, thunderAgainRight: boolean = true): string {
  const w = weatherAt(cardId, thunderAgainRight);
  const t = openIdx >= 0 ? titles[openIdx] : undefined;
  // halfOf ends in a full stop ("p.m."), which also ends the sentence
  const step = t ? ` Step shown: ${timeOf(t)} ${halfOf(t)}` : '';
  return `${step} Wind: ${w.windOver ? 'OVER THRESHOLD' : 'UNDER THRESHOLD'}. Thunder clock: ${w.clock}.`;
}

export const windFill = (over: boolean) => (over ? 0.9 : 0.45);

/** One swatch per figure.key line (data/lesson12), same order. */
export const KEY_SWATCHES: readonly KeySwatch[] = [
  { kind: 'box', fill: '#1a160c', stroke: INK.title, text: '8:00', textColor: INK.title },
  { kind: 'box', fill: INK.panel, stroke: INK.panelEdge, text: 'WEATHER', textColor: INK.text },
  { kind: 'line', color: INK.text, width: 2 },
  { kind: 'chip', text: '30 MIN', color: INK.text },
  { kind: 'box', fill: '#0f2416', stroke: SHELTER_GREEN, text: 'SHELTER', textColor: SHELTER_GREEN },
  { kind: 'line', color: NOT_SHELTER, dash: true },
  { kind: 'stop' },
];

export const MARK_WEATHER = { x: WX.x, y: WX.y, w: WX.w, h: 92 } as const;
export const MARK_CLOCK = { x: CLOCK.cx - CLOCK.r - 6, y: CLOCK.cy - CLOCK.r - 6, w: WX.x + WX.w - (CLOCK.cx - CLOCK.r - 6), h: CLOCK.r * 2 + 12 } as const;
export const MARK_SHELTER = SITE;
