/**
 * Lesson 9 drawing, WHERE THINGS ARE: six scene cards side by side (three
 * across, two down), one per scene card in data/lesson09: the documented
 * access platform, the ladder with a cracked rail, a chair on a road case, the
 * fixture with no secondary support, the array with no approval paperwork, and
 * a floor marker for a technician below overhead work. A hazard cue shows only
 * once that card is answered right. No person is drawn (the technician
 * is a floor marker); nothing touches a hazard; no rigging assembly detail.
 *
 * Design units, origin top-left, y down, box 360 × 272. Pure, zero React.
 */
import type { FigLabel, KeySwatch } from '../../../grounding/art/figureKey/types';
import { INK } from '../../../grounding/art/figureKey/types';

export const BOX = { w: 360, h: 272 } as const;
export const PANEL = { w: 114, h: 130 } as const;
export const CUE_ORANGE = '#ff9a3c';
export const GO_GREEN = '#5bff85';

export type SceneId = 'platform' | 'ladder' | 'chair' | 'fixture' | 'array' | 'below';

export const SCENES: readonly {
  id: SceneId;
  n: number;
  cardId: string;
  short: string;
  /** Spoken name of the touch spot. */
  name: string;
  x: number;
  y: number;
  critical: boolean;
  /** The paperwork tag, when the scene has one. */
  tag?: 'present' | 'missing';
  /** The hazard cue, shown once the card is answered right. */
  cue: string;
}[] = [
  { id: 'platform', n: 1, cardId: 's09_card_approved', short: 'PLATFORM', name: 'Scene 1, the access platform', x: 4, y: 4, critical: false, tag: 'present', cue: 'PROCEED IN YOUR ROLE' },
  { id: 'ladder', n: 2, cardId: 's09_card_damaged_ladder', short: 'LADDER', name: 'Scene 2, the stepladder', x: 123, y: 4, critical: true, cue: 'CRACKED RAIL, NO FOOT' },
  { id: 'chair', n: 3, cardId: 's09_card_chair', short: 'CHAIR ON CASE', name: 'Scene 3, the chair on a road case', x: 242, y: 4, critical: true, cue: 'NOT ACCESS EQUIPMENT' },
  { id: 'fixture', n: 4, cardId: 's09_card_fixture', short: 'FIXTURE', name: 'Scene 4, the overhead fixture', x: 4, y: 138, critical: true, tag: 'missing', cue: 'NO SECONDARY SUPPORT' },
  { id: 'array', n: 5, cardId: 's09_card_array', short: 'ARRAY', name: 'Scene 5, the hanging loudspeaker array', x: 123, y: 138, critical: true, tag: 'missing', cue: 'NO VERIFIED APPROVAL' },
  { id: 'below', n: 6, cardId: 's09_card_below', short: 'BELOW WORK', name: 'Scene 6, the floor below overhead work', x: 242, y: 138, critical: true, cue: 'UNDER ACTIVE WORK' },
];

/** Inside a panel: the floor line, the tag chip and the cue line. */
export const FLOOR_Y = 92;
export const TAG = { dx: 6, dy: 98, w: 62, h: 13 } as const;
/**
 * The width of each tag's plate. The green paper tag is wider (owner answer A4, 2026-12-15, "after a fit
 * check"): its words, TAG AND PLAN, are 55.5 pt wide at the 9 pt floor, and on a 320-wide phone a 62-unit
 * plate is only 49 pt, so the first and last letters fell off the green onto the dark panel and could not be
 * read (the words it replaced, with a check mark after each, were as wide and were cut the same way). 74 units is 58 pt there.
 * NO RECORD (44.6 pt) fits the 62-unit plate on every phone and is unchanged.
 */
export const TAG_W: Readonly<Record<'present' | 'missing', number>> = { present: 74, missing: TAG.w };
export const CUE_DY = 114;
/** The keep-out zone on the floor of scenes 1, 5 and 6 (panel-relative). */
export const ZONE: Readonly<Record<'platform' | 'array' | 'below', { dx: number; dy: number; w: number; h: number }>> = {
  platform: { dx: 10, dy: 84, w: 94, h: 10 },
  array: { dx: 26, dy: 84, w: 62, h: 10 },
  below: { dx: 8, dy: 84, w: 54, h: 10 },
};

/** The fixed words: each scene's number and short name, and its tag. */
export const LABELS: readonly FigLabel[] = SCENES.flatMap((s): FigLabel[] => [
  { x: s.x + 12, y: s.y + 5, text: String(s.n), fs: 10, color: INK.title, align: 'center', w: 16 },
  { x: s.x + 24, y: s.y + 5, text: s.short, fs: 9.5, color: INK.text, align: 'left', w: 70 },
  ...(s.tag
    ? [{ x: s.x + TAG.dx + TAG_W[s.tag] / 2, y: s.y + TAG.dy + 0.5, text: s.tag === 'present' ? 'TAG AND PLAN' : 'NO RECORD', fs: 9, color: s.tag === 'present' ? '#0b1a10' : '#ffd0a6', align: 'center' as const, w: TAG_W[s.tag] }]
    : []),
]);

/** The cue under each scene the caller says to show: the scene shows one once
 *  its card is answered right (S-TXT2-027: a wrong pick no longer gives the
 *  hazard away). */
export function cueLabels(shown: (cardId: string) => boolean): FigLabel[] {
  return SCENES.filter((s) => shown(s.cardId)).map((s) => ({
    x: s.x + PANEL.w / 2,
    y: s.y + CUE_DY,
    text: s.cue,
    fs: 9,
    color: s.critical ? CUE_ORANGE : GO_GREEN,
    align: 'center' as const,
    w: PANEL.w - 6,
  }));
}

/** The cues that are showing, as words a screen reader can speak (the words
 *  over the drawing are hidden from it). Empty when no cue shows. */
export function cueWords(shown: (cardId: string) => boolean): string {
  const on = SCENES.filter((s) => shown(s.cardId));
  if (!on.length) return '';
  return ` Cues showing: ${on.map((s) => `scene ${s.n}, ${s.cue}`).join('; ')}.`;
}

/** One swatch per figure.key line (data/lesson09), same order. */
export const KEY_SWATCHES: readonly KeySwatch[] = [
  { kind: 'box', fill: INK.panel, stroke: INK.panelEdge, text: '1–6', textColor: INK.title },
  { kind: 'chip', text: 'CUE', color: CUE_ORANGE },
  { kind: 'chip', text: 'TAG', color: GO_GREEN },
  { kind: 'line', color: CUE_ORANGE, dash: true, under: '#f2f2ee' },
  { kind: 'stop' },
  { kind: 'chip', text: 'GO ON', color: GO_GREEN },
];

/** Where the walk lights the paperwork tag (scene 1) and the keep-out area (scene 5). */
export const MARK_PAPERWORK = { x: SCENES[0].x + TAG.dx - 2, y: SCENES[0].y + TAG.dy - 2, w: TAG_W.present + 4, h: TAG.h + 4 } as const;
export const MARK_EXCLUSION = { x: SCENES[4].x + ZONE.array.dx - 4, y: SCENES[4].y + 50, w: ZONE.array.w + 8, h: 48 } as const;
