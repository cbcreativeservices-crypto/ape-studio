/**
 * Electronics Workbench lab — how the bench display shares its glass between the drawing and the KEY, in numbers
 * only (pure, so a node test can pin it; BenchStage.tsx draws by it).
 *
 * Two rules, both found in the browser on 2026-12-15 (Lesson 9 at 375 × 812):
 *  1. The drawing takes at least SCENE_SHARE of the glass. With only the panels' least heights as its floor, a
 *     graph under a schematic was drawn at its smallest on every phone while a long KEY took the room.
 *  2. A SHORT glass never squeezes a panel. The rack may lower the glass to 160 dp (a short phone, or a card over
 *     the page). When the drawing's share is under the panels' least heights together, every panel keeps its
 *     least height and the drawing scrolls inside the display, marked ▼ MORE. Squeezed panels printed their words
 *     over each other.
 */

/** The drawing's least share of the glass; the KEY keeps the rest (never under the shared key strip's own floor). */
export const SCENE_SHARE = 0.7;

/** What the drawing asks the shared split for: the panels' least heights together, or its share, whichever is more. */
export function sceneFloor(glassH: number, minScene: number): number {
  return Math.max(minScene, glassH * SCENE_SHARE);
}

/** The drawing as given `shown` dp by the split: `short` when that is under the panels' least heights together,
 *  and `full`, the height the panels are laid out in (their least heights together when short, else what shows). */
export function sceneFit(shown: number, minScene: number): { short: boolean; full: number } {
  const short = minScene > 0 && shown < minScene - 0.5;
  return { short, full: short ? minScene : shown };
}

/** The guide's name for a page's drawing, from its KEY's name (`ew.08.key` → `ew.08.drawing`). */
export function drawingAnchorOf(keyAnchor: `${string}.${string}`): `${string}.${string}` {
  return keyAnchor.replace(/\.[^.]+$/, '.drawing') as `${string}.${string}`;
}

/**
 * Whether the guide's `drawing` spot is the WHOLE drawing (every panel) instead of the one panel that carries the
 * name. Found in the browser on 2026-12-15, Lesson 8's guide: the card "THE CIRCUIT AND THE TAPER GRAPH" lit only
 * the schematic panel, and the card itself then sat over the graph it was describing. A panel with no spot of its
 * own (a graph under a schematic) can only be pointed at through `drawing`, so `drawing` must cover it.
 * True when: more than one panel, one of them carries the drawing's name, and at least one has no name at all.
 * When every panel has its own name (a schematic and a `scope`), each stays its own spot.
 */
export function wholeDrawing(panelAnchors: readonly (string | undefined)[], drawingAnchor: string): boolean {
  return panelAnchors.length > 1 && panelAnchors.includes(drawingAnchor) && panelAnchors.some((a) => !a);
}
