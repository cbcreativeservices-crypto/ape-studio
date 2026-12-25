/**
 * Lesson 4 drawing — WHERE THINGS ARE: six task panels (two columns, three
 * rows), each with its TASK CONTROLS listed first (a tick box and words) and
 * its protective equipment second (labeled PPE chips, or words where no PPE
 * fits yet). A panel shows them only once its own card is answered right (owner
 * answer R7, 2026-12-20: the drawing used to give the answers away); until then
 * its tick box is empty and it says where to answer. Then a TOOL TRAY: a flush cutter, a utility knife and a cutter
 * with a cracked handle carrying a DEFECTIVE tag. Objects and words only: no
 * person, no hands.
 *
 * Design units, origin top-left, y down, box 360 × 392. Pure, zero React.
 */
import type { FigLabel, KeySwatch } from '../../../grounding/art/figureKey/types';
import { SA_INK, type Box } from '../sharedA/ink';

export const BOX = { w: 360, h: 392 } as const;

export type PpeId = 'ear' | 'foot' | 'glove' | 'eye' | 'head' | 'vest';
export const PPE: Readonly<Record<PpeId, { word: string; color: string }>> = {
  ear: { word: 'EAR', color: '#7fd4ff' },
  foot: { word: 'FOOT', color: '#c9a6ff' },
  glove: { word: 'GLOVE', color: '#5bff85' },
  eye: { word: 'EYE', color: '#ffd479' },
  head: { word: 'HEAD', color: '#ff9f6b' },
  vest: { word: 'VEST', color: '#d4ff4f' },
};

export type TaskPanel = {
  /** The card this panel shows. */
  cardId: string;
  title: string;
  controls: string;
  ppe: readonly PpeId[];
  /** Words in place of chips (no PPE fits, or not yet). */
  ppeNote?: string;
  /** Draw the exclusion zone boundary in this panel. */
  zone?: true;
};

export const PANELS: readonly TaskPanel[] = [
  { cardId: 's04_card_drums', title: 'LOUD DRUMS', controls: 'Pause playing to move mics; limit time in the room', ppe: ['ear'] },
  { cardId: 's04_card_truck', title: 'LOADING A TRUCK', controls: 'Plan route and crew; stay clear of the lift gate', ppe: ['foot', 'glove', 'vest'] },
  { cardId: 's04_card_sharp', title: 'SHARP CASES', controls: 'Band cutter; cut away from people', ppe: ['glove', 'eye'] },
  { cardId: 's04_card_overhead_zone', title: 'OVERHEAD ZONE', controls: 'Stay out; route around the zone', ppe: ['head'], ppeNote: 'zone crew only', zone: true },
  { cardId: 's04_card_editing', title: 'EDITING', controls: 'Moderate level; listening breaks', ppe: [], ppeNote: 'No special PPE' },
  { cardId: 's04_card_dust', title: 'UNKNOWN DUST', controls: 'Hold; qualified assessment first', ppe: [], ppeNote: 'Chosen after the assessment' },
];

export const PANEL_W = 168;
export const PANEL_H = 86;
export function panelBox(i: number): Box {
  return { x: 8 + (i % 2) * 176, y: 8 + Math.floor(i / 2) * 94, w: PANEL_W, h: PANEL_H };
}
/** The PPE chip row inside a panel. */
export const CHIP = { w: 44, h: 16, gap: 5, dy: 62 } as const;
export function chipBox(p: Box, j: number): Box {
  return { x: p.x + 8 + j * (CHIP.w + CHIP.gap), y: p.y + CHIP.dy, w: CHIP.w, h: CHIP.h };
}
/** The exclusion zone boundary drawn in the overhead panel. */
export function zoneBox(p: Box): Box {
  return { x: p.x + 112, y: p.y + 50, w: 48, h: 30 };
}

export const TRAY: Box = { x: 8, y: 292, w: 344, h: 94 };
/** Tool positions in the tray (each a 104-wide slot). */
export const TOOLS = {
  flush: { x: 22, y: 310 },
  knife: { x: 136, y: 310 },
  cracked: { x: 248, y: 310 },
} as const;
/** A cutter seen from above: the jaw at the top, two handles spreading down. */
export function cutterPaths(o: { x: number; y: number }) {
  const cx = o.x + 36;
  return {
    jaw: `M${cx - 6} ${o.y + 2} L${cx + 6} ${o.y + 2} L${cx + 5} ${o.y + 16} L${cx - 5} ${o.y + 16} Z`,
    left: `M${cx - 4} ${o.y + 16} L${cx - 18} ${o.y + 52}`,
    right: `M${cx + 4} ${o.y + 16} L${cx + 18} ${o.y + 52}`,
    crack: `M${cx + 9} ${o.y + 30} L${cx + 14} ${o.y + 33} L${cx + 10} ${o.y + 36} L${cx + 15} ${o.y + 40}`,
  };
}
export const KNIFE = {
  body: { x: TOOLS.knife.x + 14, y: TOOLS.knife.y + 22, w: 46, h: 14 },
  blade: `M${TOOLS.knife.x + 60} ${TOOLS.knife.y + 24} L${TOOLS.knife.x + 76} ${TOOLS.knife.y + 29} L${TOOLS.knife.x + 60} ${TOOLS.knife.y + 34} Z`,
} as const;
export const DEFECT_TAG: Box = { x: TOOLS.cracked.x + 50, y: TOOLS.cracked.y + 8, w: 52, h: 17 };

/** What a panel says until its card is answered right. */
export const PANEL_OPEN = 'Answer its card below.';

/** Which panels are answered right, as one word of 1s and 0s in PANELS order
 *  (a plain string, so the memoised figure redraws only when it changes). */
export type PanelsRight = string;
export const panelsRight = (right: (cardId: string) => boolean): PanelsRight => PANELS.map((p) => (right(p.cardId) ? '1' : '0')).join('');
export const NONE_RIGHT: PanelsRight = panelsRight(() => false);
export const ALL_RIGHT: PanelsRight = panelsRight(() => true);

/** The answered panels said aloud (the words over the drawing are hidden from a screen reader). */
export function panelWords(right: PanelsRight): string {
  return PANELS.map((p, i) => {
    if (right[i] !== '1') return ` ${p.title}: not answered yet.`;
    const ppe = [p.ppe.map((id) => PPE[id].word).join(', '), p.ppeNote ?? ''].filter(Boolean).join(', ');
    return ` ${p.title}: ${p.controls}. Protective equipment: ${ppe}.`;
  }).join('');
}

export function panelLabels(right: PanelsRight = ALL_RIGHT): FigLabel[] {
  const out: FigLabel[] = [];
  PANELS.forEach((p, i) => {
    const b = panelBox(i);
    out.push({ x: b.x + 8, y: b.y + 5, text: p.title, fs: 10, color: SA_INK.title, align: 'left', w: b.w - 16 });
    if (p.zone) {
      const z = zoneBox(b);
      out.push({ x: z.x + z.w / 2, y: z.y + 4, text: 'ZONE', fs: 9, color: SA_INK.stop, align: 'center', w: z.w });
    }
    if (right[i] !== '1') {
      out.push({ x: b.x + 24, y: b.y + 21, text: PANEL_OPEN, fs: 9, color: SA_INK.muted, align: 'left', w: b.w - 32, face: 'body' });
      return;
    }
    // b.w - 44: every controls line wraps to two lines inside its own panel on a 320 to 430 pt phone (S-ART2-007)
    out.push({ x: b.x + 24, y: b.y + 21, text: p.controls, fs: 9, color: SA_INK.text, align: 'left', w: p.zone ? 86 : b.w - 44, face: 'body' });
    p.ppe.forEach((id, j) => {
      const c = chipBox(b, j);
      out.push({ x: c.x + c.w / 2, y: c.y + 2, text: PPE[id].word, fs: 9, color: PPE[id].color, align: 'center', w: c.w });
    });
    if (p.ppeNote) {
      const x = b.x + 8 + p.ppe.length * (CHIP.w + CHIP.gap);
      // the zone panel's note is two lines ("zone crew" / "only"): it starts higher so "only" stays above the panel's bottom border (S-ART2-035)
      out.push({ x, y: b.y + CHIP.dy + (p.zone ? -4 : 2), text: p.ppeNote, fs: 9, color: SA_INK.muted, align: 'left', w: p.zone ? 56 : b.w - 16, face: 'body' });
    }
  });
  return out;
}

/** The words over the drawing: the six panels, then the tool tray. */
export const figureLabels = (right: PanelsRight): readonly FigLabel[] => [
  ...panelLabels(right),
  { x: TRAY.x + 8, y: TRAY.y + 4, text: 'TOOL TRAY', fs: 9.5, color: SA_INK.muted, align: 'left', w: 100 },
  { x: TOOLS.flush.x + 36, y: TRAY.y + 74, text: 'FLUSH CUTTER', fs: 9, color: SA_INK.text, align: 'center', w: 100 },
  { x: TOOLS.knife.x + 44, y: TRAY.y + 74, text: 'UTILITY KNIFE', fs: 9, color: SA_INK.text, align: 'center', w: 100 },
  { x: TOOLS.cracked.x + 36, y: TRAY.y + 74, text: 'CRACKED HANDLE', fs: 9, color: '#ffd0c8', align: 'center', w: 100 },
  { x: DEFECT_TAG.x + DEFECT_TAG.w / 2, y: DEFECT_TAG.y + 2, text: 'DEFECTIVE', fs: 9, color: '#ffffff', align: 'center', w: DEFECT_TAG.w + 8, face: 'bold' },
];
/** Every word the drawing can show (all six cards answered right). */
export const LABELS: readonly FigLabel[] = figureLabels(ALL_RIGHT);

/** One swatch per figure.key line, in the lesson's order. */
export const KEY_SWATCHES: readonly KeySwatch[] = [
  { kind: 'tick' },
  { kind: 'chip', text: 'EAR', color: PPE.ear.color },
  { kind: 'chip', text: 'FOOT', color: PPE.foot.color },
  { kind: 'chip', text: 'GLOVE', color: PPE.glove.color },
  { kind: 'chip', text: 'EYE', color: PPE.eye.color },
  { kind: 'chip', text: 'HEAD', color: PPE.head.color },
  { kind: 'chip', text: 'VEST', color: PPE.vest.color },
  { kind: 'line', color: SA_INK.stop, dash: true, width: 2 },
  { kind: 'box', fill: '#3a1a16', stroke: '#c94a3a', text: 'CUT' },
  { kind: 'chip', text: 'TAG', color: SA_INK.stop },
];
