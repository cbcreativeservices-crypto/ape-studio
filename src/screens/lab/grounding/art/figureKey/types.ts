/**
 * The KEY of a Grounding & Electrical card-lesson drawing (Lessons 2, 5, 9,
 * 11, 12): one swatch per key line, in the lesson's figure.key order. The key
 * is always part of the drawing (owner rule 2026-11-12); the page passes the
 * lesson's own figure.key as the words, and each figure's geometry file lists
 * the swatch for each line (same length, same order — pinned by
 * test/screenGuide_groundingC_20261129.test.ts).
 *
 * PURE, zero React: swatches are described here and drawn by
 * pages/DecisionCards.tsx (KeyPanel) with plain views, so the key's words wrap
 * at any width and stay ≥ 9 pt.
 */

export type KeySwatch =
  /** A cable or path: solid, dashed, or two parallel strokes (a balanced pair). `under`: a wider line
   *  drawn first, under the stroke (a dashed line over a light one, as a keep-out zone is drawn). */
  | { kind: 'line'; color: string; dash?: true; double?: true; width?: number; under?: string }
  /** One dot or ring, or three in a row: a position mark, a conflict ring, three reply choices. */
  | { kind: 'dots'; color: string; n?: 1 | 3; fill?: true }
  /** A small box (a device, a box in a tree, a column). */
  | { kind: 'box'; fill: string; stroke: string; text?: string; textColor?: string }
  /** A conductor letter in a badge: L, N, PE, A, B… */
  | { kind: 'letter'; text: string; color: string }
  /** The stop-work symbol (a red octagon). */
  | { kind: 'stop' }
  /** An arrow (next step, current direction). */
  | { kind: 'arrow'; color: string }
  /** The Class II mark: a square inside a square. */
  | { kind: 'class2' }
  /** The DC polarity symbol (center pin +). */
  | { kind: 'polarity' }
  /** A word chip (KEEP / REMOVE / ESCALATE, a risk word). */
  | { kind: 'chip'; text: string; color: string }
  /** A coiled reel (spiral). */
  | { kind: 'reel' }
  /** A checklist tick box. */
  | { kind: 'tick' }
  /** A breaker module with its lever. */
  | { kind: 'breaker' }
  /** A waveform with a voltage spike. */
  | { kind: 'spike' }
  /** Three small squares in three colors (three verdicts). */
  | { kind: 'trio'; colors: readonly [string, string, string] };

/** A word on a drawing, in DESIGN units: (x, y) is the TOP of the text box;
 *  `align` says which point x is ('center' = the middle of a box `w` wide).
 *  Drawn as React Native Text over the canvas at max(9, fs × scale) pt. */
export type FigLabel = {
  x: number;
  y: number;
  text: string;
  fs?: number;
  color?: string;
  align?: 'left' | 'center' | 'right';
  w?: number;
  face?: 'label' | 'body' | 'bold' | 'mono';
};

/** The house ink for L, N and PE (always with the letters, never color alone). */
export const INK = {
  L: '#ffc64d',
  N: '#6fa8ff',
  PE: '#5bff85',
  stop: '#ff6b5e',
  signal: '#5bb0ff',
  metal: '#cfb46a',
  panel: '#111318',
  panelEdge: '#2a2d35',
  title: '#ffc64d',
  muted: '#9a9ca5',
  text: '#e6e6e6',
} as const;
