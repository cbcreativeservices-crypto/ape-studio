/**
 * Lesson 10 drawing, WHERE THINGS ARE: the rack and stage area as eleven
 * numbered item tiles (one per card in data/lesson10, same order), plus the
 * three response tags. An item's response tag shows once the learner has
 * answered its card right. Equipment only: no person is drawn, nothing touches
 * a hazard, no flame and no injury.
 *
 * Design units, origin top-left, y down, box 360 × 268. Pure, zero React.
 */
import type { FigLabel, KeySwatch } from '../../../grounding/art/figureKey/types';
import { INK } from '../../../grounding/art/figureKey/types';

export const BOX = { w: 360, h: 268 } as const;
export const TILE = { w: 86, h: 84 } as const;
export const COLS = [4, 94, 184, 274] as const;
export const ROWS = [4, 92, 180] as const;

export type Response = 'routine' | 'remove' | 'emergency';
export const RESPONSE: Readonly<Record<Response, { word: string; color: string }>> = {
  routine: { word: 'ROUTINE USE', color: '#5bff85' },
  // "NO USE", never "REMOVE": the tag also sits under the locked switch, where
  // the rule is to leave another person's lock and tag alone (S-ART2-003).
  remove: { word: 'NO USE + NOTIFY', color: '#ff9a3c' },
  emergency: { word: 'EMERGENCY', color: '#ff6b5e' },
};

export type ItemIcon = 'supply' | 'plug' | 'cord' | 'mic' | 'distro' | 'breaker' | 'amp' | 'rack_smoke' | 'battery' | 'lock' | 'rack_cord';

export const ITEMS: readonly { n: number; cardId: string; short: string; icon: ItemIcon; response: Response; critical: boolean }[] = [
  { n: 1, cardId: 's10_card_class2', short: 'KEYBOARD SUPPLY', icon: 'supply', response: 'routine', critical: false },
  { n: 2, cardId: 's10_card_missing_pe', short: 'BASS AMP PLUG', icon: 'plug', response: 'remove', critical: true },
  { n: 3, cardId: 's10_card_cord', short: 'SPEAKER CORD', icon: 'cord', response: 'remove', critical: true },
  { n: 4, cardId: 's10_card_tingle', short: 'VOCAL MIC', icon: 'mic', response: 'remove', critical: true },
  { n: 5, cardId: 's10_card_wet', short: 'DISTRO BOX', icon: 'distro', response: 'remove', critical: true },
  { n: 6, cardId: 's10_card_trip', short: 'BREAKER PANEL', icon: 'breaker', response: 'remove', critical: true },
  { n: 7, cardId: 's10_card_warm', short: 'POWER AMP', icon: 'amp', response: 'routine', critical: false },
  { n: 8, cardId: 's10_card_smoke', short: 'AMP RACK', icon: 'rack_smoke', response: 'emergency', critical: true },
  { n: 9, cardId: 's10_card_battery', short: 'BATTERY PACK', icon: 'battery', response: 'remove', critical: false },
  { n: 10, cardId: 's10_card_lockout', short: 'LOCKED SWITCH', icon: 'lock', response: 'remove', critical: true },
  { n: 11, cardId: 's10_card_contact', short: 'METAL RACK', icon: 'rack_cord', response: 'emergency', critical: true },
];

export const tileAt = (i: number) => ({ x: COLS[i % 4], y: ROWS[Math.floor(i / 4)] });
/** Slot 12: the three response tags. */
export const LEGEND = { x: COLS[3], y: ROWS[2] } as const;
export const TAG_DY = 66;

export const LABELS: readonly FigLabel[] = [
  ...ITEMS.flatMap((it, i): FigLabel[] => {
    const t = tileAt(i);
    return [
      { x: t.x + 11, y: t.y + 5, text: String(it.n), fs: 9.5, color: INK.title, align: 'center', w: 18 },
      // A critical tile carries the stop mark in its corner: its name box is narrow
      // enough that every name breaks into two lines clear of the mark (S-ART2-002).
      { x: t.x + 22, y: t.y + 4, text: it.short, fs: 9, color: INK.text, align: 'left', w: it.critical ? 40 : 62 },
    ];
  }),
  { x: LEGEND.x + TILE.w / 2, y: LEGEND.y + 4, text: 'RESPONSE TAGS', fs: 9, color: INK.title, align: 'center', w: TILE.w },
  ...(['routine', 'remove', 'emergency'] as const).map((r, i): FigLabel => ({ x: LEGEND.x + TILE.w / 2, y: LEGEND.y + 21 + i * 20, text: RESPONSE[r].word, fs: 9, color: RESPONSE[r].color, align: 'center', w: TILE.w - 6 })),
  // the two plugs and the lock carry their words
  { x: tileAt(0).x + 62, y: tileAt(0).y + 40, text: 'NO PIN BY DESIGN', fs: 9, color: INK.muted, align: 'center', w: 46 },
  { x: tileAt(1).x + 66, y: tileAt(1).y + 40, text: 'PIN GONE', fs: 9, color: '#ff9a3c', align: 'center', w: 40 },
];

/** The tag under each item the caller says to show: the scene shows one once
 *  its card is answered right (S-TXT2-027: a wrong pick no longer gives the
 *  response away). */
export function tagLabels(shown: (cardId: string) => boolean): FigLabel[] {
  return ITEMS.flatMap((it, i): FigLabel[] => {
    if (!shown(it.cardId)) return [];
    const t = tileAt(i);
    const r = RESPONSE[it.response];
    return [{ x: t.x + TILE.w / 2, y: t.y + TAG_DY + 1, text: r.word, fs: 9, color: r.color, align: 'center', w: TILE.w - 6 }];
  });
}

/** The tags that are showing, as words a screen reader can speak (the words
 *  over the drawing are hidden from it). Empty when no tag shows. */
export function tagWords(shown: (cardId: string) => boolean): string {
  const on = ITEMS.filter((it) => shown(it.cardId));
  if (!on.length) return '';
  return ` Response tags showing: ${on.map((it) => `item ${it.n}, ${RESPONSE[it.response].word.replace(' + ', ' and ')}`).join('; ')}.`;
}

/** One swatch per figure.key line (data/lesson10), same order. */
export const KEY_SWATCHES: readonly KeySwatch[] = [
  { kind: 'chip', text: 'ROUTINE', color: RESPONSE.routine.color },
  { kind: 'chip', text: 'NO USE', color: RESPONSE.remove.color },
  { kind: 'chip', text: 'EMERG.', color: RESPONSE.emergency.color },
  { kind: 'stop' },
  { kind: 'chip', text: 'PIN', color: '#5bff85' },
  { kind: 'chip', text: 'LOCK', color: '#ffc64d' },
];

/** Where the walk lights the two plugs (ground pin) and the lock and tag. */
export const MARK_EARTH_PIN = { x: COLS[0], y: ROWS[0], w: COLS[1] + TILE.w - COLS[0], h: TILE.h } as const;
export const MARK_LOCK_TAG = { x: tileAt(9).x + 10, y: tileAt(9).y + 24, w: 66, h: 42 } as const;
