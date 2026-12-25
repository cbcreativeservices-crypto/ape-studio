/**
 * Where the walkthrough draws (plan 4.3, owner dimming ruling 2026-11-29:
 * "the WHOLE screen dims except what is in focus").
 *
 * Pure, no React: the host hands in the MEASURED rectangles (relative to its
 * own root) and gets back the dim panes around the bright cut-outs and where
 * the card goes. The tests import it directly.
 */
import type { GlassBox } from './types';

export type Rect = { x: number; y: number; w: number; h: number };

/** Does `outer` hold all of `inner` (a tap target inside a lit spot)? A measured tap target carries TAP_PAD
 *  round it (WalkthroughHost measureTaps), so a card filling its block's width pokes out by that much: allowed,
 *  plus one point for rounding. */
export function rectHolds(outer: Rect, inner: Rect, slack: number = TAP_PAD + 1): boolean {
  return inner.x >= outer.x - slack && inner.y >= outer.y - slack && inner.x + inner.w <= outer.x + outer.w + slack && inner.y + inner.h <= outer.y + outer.h + slack;
}

/** A spot taller than the screen LEADS to its tap target: the spot holds it, and the target starts within half a
 *  screen of the spot's top, so showing the spot's top (card above it) shows the target's top too (Electronics
 *  Workbench Lesson 18: a drawing and, under it, the card to pick from). A long list whose target is far down is
 *  not one: there the card still goes beside the target. */
export function spotLeadsToTap(spot: Rect, tap: Rect, viewH: number): boolean {
  return rectHolds(spot, tap) && tap.y - spot.y <= viewH / 2;
}

/** Room left around a bright spot, and between the card and what it avoids. */
export const SPOT_PAD = 4;
/** The tap pulse's ring sits just outside the lit spot's outline. */
export const TAP_PAD = 7;
export const CARD_GAP = 8;
/** Below this the card scrolls inside a slot rather than shrink further. */
export const CARD_MIN_H = 160;
/**
 * A CARD HEIGHT THAT WOBBLES BY A PIXEL IS NOT A NEW HEIGHT (owner 2026-12-08, "Fix the card loop": Compression
 * SPEED card with its row of settings open, "Maximum update depth exceeded"). The card's fixed height is a sum
 * of measured parts; placement trims the card to it, the card moves by 1 pt, the phone's pixel snapping shifts
 * those parts by a fraction, the sum rounds the other way (172 / 173 / 172 …) and placement answers again,
 * forever. A change of 1 pt or less keeps the height already in use; a real change always comes through.
 */
export const CARD_H_WOBBLE = 1;
export function settleHeight(prev: number, next: number): number {
  return prev > 0 && next > 0 && Math.abs(next - prev) <= CARD_H_WOBBLE ? prev : next;
}

/**
 * A CARD THAT SHRANK TO ITS DO LINE REMEMBERS ITS FULL SIZE (Pixel 2026-12-25, Electronics Lesson 17 with the BLOCK
 * chooser open: "Maximum update depth exceeded"). The one-line card reported its own small height as the card's
 * height, so placement answered "the whole card fits here", the whole card did not, it shrank again, forever. It
 * needs a band of CARD_MIN_H or more that is still smaller than the whole card (a long DO). Now the whole card
 * gets ONE more try, measured fresh (its first measure can still be the last card's); if it shrinks a second time,
 * placement goes by the whole card's height, so it comes back only when the room or the words change.
 */
export type FullCard = { key: string; h: number; f: number; compact: boolean; shrunk: number };
export const NO_FULL_CARD: FullCard = { key: '', h: 0, f: 0, compact: false, shrunk: 0 };
export function noteFullCard(p: FullCard, key: string, h: number, f: number, compact: boolean): FullCard {
  const same = p.key === key;
  if (compact) {
    if (!same) return { key, h: 0, f: 0, compact: true, shrunk: 1 };
    return p.compact ? p : { ...p, compact: true, shrunk: p.shrunk + 1 };
  }
  const nh = same ? settleHeight(p.h, h) : h;
  const nf = same ? settleHeight(p.f, f) : f;
  return same && !p.compact && nh === p.h && nf === p.f ? p : { key, h: nh, f: nf, compact: false, shrunk: same ? p.shrunk : 0 };
}
/** The heights placement goes by: the ones on screen, or the whole card's once it has shrunk twice (above). */
export function placeHeights(p: FullCard, key: string, cardH: number, fixedH: number): { cardH: number; fixedH: number } {
  return p.key === key && p.compact && p.shrunk >= 2 && p.h > 0 ? { cardH: p.h, fixedH: p.f } : { cardH, fixedH };
}

export function padRect(r: Rect, p = SPOT_PAD): Rect {
  return { x: r.x - p, y: r.y - p, w: r.w + 2 * p, h: r.h + 2 * p };
}

/** Clip to the root; null when nothing is left. */
export function clipRect(r: Rect, W: number, H: number): Rect | null {
  const x0 = Math.max(0, r.x);
  const y0 = Math.max(0, r.y);
  const x1 = Math.min(W, r.x + r.w);
  const y1 = Math.min(H, r.y + r.h);
  return x1 - x0 >= 1 && y1 - y0 >= 1 ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : null;
}

/** A box inside the display drawing → a rectangle, from the measured glass. */
export function glassRect(glass: Rect, box: GlassBox): Rect {
  return { x: glass.x + box.x * glass.w, y: glass.y + box.y * glass.h, w: box.w * glass.w, h: box.h * glass.h };
}

/**
 * The dim as rectangles that cover the root EXCEPT the holes: the root is cut
 * into horizontal bands at every hole edge; in each band the gaps between the
 * holes crossing it are dim. Overlapping holes merge. None of these panes
 * takes a touch (the host draws them pointerEvents="none").
 */
export function dimPanes(holes: readonly Rect[], W: number, H: number): Rect[] {
  const hs = holes.map((h) => clipRect(h, W, H)).filter((h): h is Rect => h != null);
  if (!hs.length) return W > 0 && H > 0 ? [{ x: 0, y: 0, w: W, h: H }] : [];
  const ys = [...new Set([0, H, ...hs.flatMap((h) => [h.y, h.y + h.h])])].sort((a, b) => a - b);
  const out: Rect[] = [];
  for (let i = 0; i < ys.length - 1; i++) {
    const y0 = ys[i];
    const y1 = ys[i + 1];
    if (y1 - y0 < 0.5) continue;
    const xs = hs
      .filter((h) => h.y < y1 - 0.25 && h.y + h.h > y0 + 0.25)
      .map((h) => [h.x, h.x + h.w] as const)
      .sort((a, b) => a[0] - b[0]);
    let cx = 0;
    for (const [a, b] of xs) {
      if (a > cx) out.push({ x: cx, y: y0, w: a - cx, h: y1 - y0 });
      cx = Math.max(cx, b);
    }
    if (cx < W) out.push({ x: cx, y: y0, w: W - cx, h: y1 - y0 });
  }
  return out;
}

export type CardSlot = { top?: number; bottom?: number; maxHeight: number; compact?: true };

/** The one-line DO card (owner 2026-11-29, step 4 on a small phone with a
 *  tray open): when no band holds the whole card beside every lit spot, a DO
 *  card shrinks to its DO line and ✕ so the readouts and the display it talks
 *  about stay in view, rather than sitting on them. */
export const CARD_COMPACT_H = 60;

/** The least a card shrinks to (its head and buttons, its words scrolling
 *  inside) before it gives up a part of the display it names: a small phone
 *  with the card's own tray open (owner 2026-11-29: never over the lane, the
 *  dock or the key's own tray). */
export const CARD_SHRINK_H = 96;

/**
 * Where the card sits: in the tallest free band between the tab row and the
 * bottom inset that no bright spot crosses (the card never covers what it
 * points at). It hugs the edge of that band nearest the first bright spot, so
 * it reads as "next to" it. Three tiers of keep-out (owner 2026-11-29: "time
 * button options hidden behind the time callout", cardKeepOut below):
 *   HARD — never covered: the controls, the tap targets, the dock and the
 *          slider lane (a key's control surface), the card's own open tray;
 *   SOFT — the display and readout parts to watch: given up only when no band
 *          beside them holds even a scrolling card;
 *   MAY  — the reading area (LAB NOTES parts): given up before the SOFT ones.
 * The card shrinks and scrolls inside before it gives anything up.
 *
 * `cardH` = the card's measured height (0 before the first layout: the
 * tallest band is used).
 */
export function placeCard(i: {
  W: number;
  H: number;
  topLimit: number;
  bottomLimit: number;
  hard: readonly Rect[];
  soft: readonly Rect[];
  /** The reading area: covered before a SOFT spot is (MAY tier). */
  may?: readonly Rect[];
  /** The readout strip's cells the card names: given up after the reading
   *  area, before any part of the display — and only when the card's fixed
   *  part (its instruction, its NOTICE's first sentence) cannot fit beside
   *  them (owner 2026-11-29: nothing truncated). */
  readouts?: readonly Rect[];
  /** The spot the card talks about first (its edge is the one hugged). */
  primary?: Rect | null;
  cardH: number;
  /** This card may shrink to its one-line form (a DO card with nothing else to say). */
  compactOk?: boolean;
  /** The card's part that never scrolls (its instruction, its NOTICE): no
   *  band smaller than this is ever used while a bigger one exists (owner
   *  2026-11-29: nothing truncated). 0 = not measured yet. */
  minH?: number;
  /** The compact card's height for this DO (compactHeight). */
  compactH?: number;
  /** The primary spot is TALLER THAN THE SCREEN of a scrolling page (revealDelta.ts tallerThanScreen; owner
   *  2026-12-15, E6): the card goes in the free band that ends at the primary's TOP when one holds the card, so
   *  the page can show the card with the part's top under it (under a tall part only its foot could show with
   *  the card). No such band: placed as always. Missing or false (every rack page, every part that fits on
   *  screen): placement is exactly as before. */
  above?: boolean;
}): CardSlot {
  const lo = Math.max(0, i.topLimit + CARD_GAP);
  const hi = Math.min(i.H, i.bottomLimit - CARD_GAP);
  const bands = (spots: readonly Rect[]) => {
    const iv = spots
      .map((r) => [r.y - CARD_GAP, r.y + r.h + CARD_GAP] as const)
      .filter(([a, b]) => b > lo && a < hi)
      .sort((a, b) => a[0] - b[0]);
    const free: [number, number][] = [];
    let y = lo;
    for (const [a, b] of iv) {
      if (a > y) free.push([y, a]);
      y = Math.max(y, b);
    }
    if (y < hi) free.push([y, hi]);
    return free.filter(([a, b]) => b - a >= 1);
  };
  const minH = i.minH ?? 0;
  const need = Math.max(CARD_MIN_H, i.cardH, minH);
  const scrollFloor = Math.max(CARD_MIN_H, minH);
  const shrinkFloor = Math.max(CARD_SHRINK_H, minH);
  const compactNeed = Math.max(CARD_COMPACT_H, i.compactH ?? 0);
  const pick = (free: [number, number][], fit: number) => {
    const ok = free.filter(([a, b]) => b - a >= fit);
    if (!ok.length) return null;
    const p = i.primary;
    if (!p) return ok.sort((x, y) => y[1] - y[0] - (x[1] - x[0]))[0];
    // A primary taller than the screen (`above`): the band that ends at its top, the nearest one first.
    if (i.above) {
      const up = ok.filter(([, b]) => b <= p.y + 0.5);
      if (up.length) return up.sort((x, y) => y[1] - x[1])[0];
    }
    // The band closest to the primary spot.
    const dist = ([a, b]: [number, number]) => (b <= p.y ? p.y - b : a >= p.y + p.h ? a - (p.y + p.h) : 0);
    return ok.sort((x, y) => dist(x) - dist(y) || y[1] - y[0] - (x[1] - x[0]))[0];
  };
  const place = (band: [number, number]): CardSlot => {
    const [a, b] = band;
    const maxHeight = Math.round(b - a);
    const p = i.primary;
    // Hug the edge next to the primary spot: under it → top of the band;
    // above it → bottom of the band.
    if (p && b <= p.y + 0.5) return { bottom: Math.round(i.H - b), maxHeight };
    return { top: Math.round(a), maxHeight };
  };
  const display = [...i.hard, ...i.soft];
  const keep = [...display, ...(i.readouts ?? [])];
  const all = [...keep, ...(i.may ?? [])];
  const tallest = (free: [number, number][]) => free.sort((x, y) => y[1] - y[0] - (x[1] - x[0]))[0];
  // The tiers, given up in order: the reading area, then the readouts.
  const tiers = [all, ...(i.may?.length ? [keep] : []), ...(i.readouts?.length ? [display] : [])];
  for (const spots of tiers.slice(0, i.may?.length ? 2 : 1)) {
    // 1. Room for the whole card beside every spot.
    const b1 = pick(bands(spots), need);
    if (b1) return place(b1);
    // 2. Beside every spot, scrolling inside: what to watch stays in view (the
    //    card keeps its DO line and buttons outside its scroll).
    const b2 = tallest(bands(spots).filter(([a, b]) => b - a >= scrollFloor));
    if (b2) return place(b2);
    // 2b. A DO card shrinks to its DO alone (whole, wrapped) before it covers what to watch.
    if (i.compactOk) {
      const bc = pick(bands(spots), compactNeed);
      if (bc) return { ...place(bc), compact: true };
    }
  }
  // 2c. Shrunk below its usual least height, scrolling inside, before it
  //     covers what to watch.
  for (const spots of tiers.slice(0, i.may?.length ? 2 : 1)) {
    const bs = tallest(bands(spots).filter(([a, b]) => b - a >= shrinkFloor));
    if (bs) return place(bs);
  }
  // 2d. Over the readout strip before the display: the instruction is never cut.
  if (i.readouts?.length) {
    const br = pick(bands(display), need) ?? pick(bands(display), scrollFloor) ?? tallest(bands(display).filter(([a, b]) => b - a >= shrinkFloor));
    if (br) return place(br);
  }
  // 3. Only then over a SOFT spot, never a control — and where it covers the
  //    LEAST of what to watch (Reverb builder 2026-11-29: the display card
  //    landed square on the display with a tray open): leastCover.
  const hb = bands(i.hard);
  const lc = leastCover(hb.length ? hb : [[lo, hi]], { need, scrollFloor, shrinkFloor, soft: i.soft, readouts: i.readouts ?? [], may: i.may ?? [], primary: i.primary ?? null });
  return { top: lc.top, maxHeight: lc.maxHeight };
}

/**
 * The last tier's spot (placeCard step 3): inside the bands free of every HARD
 * spot, the card slides to where it covers the least of the SOFT spots (the
 * display parts to watch), then the readouts, then the reading area. Bands
 * that hold the whole card come first, then a scrolling card, then a shrunk
 * one, then whatever is left. Pure; exported for the tests.
 */
export function leastCover(
  free: readonly (readonly [number, number])[],
  i: { need: number; scrollFloor: number; shrinkFloor: number; soft: readonly Rect[]; readouts: readonly Rect[]; may: readonly Rect[]; primary: Rect | null },
): { top: number; maxHeight: number } {
  const cover = (y0: number, y1: number) => {
    const part = (rs: readonly Rect[], w: number) => rs.reduce((s, r) => s + Math.max(0, Math.min(y1, r.y + r.h) - Math.max(y0, r.y)) * r.w * w, 0);
    return part(i.soft, 1) + part(i.readouts, 0.6) + part(i.may, 0.3);
  };
  const cls = (h: number) => (h >= i.need ? 0 : h >= i.scrollFloor ? 1 : h >= i.shrinkFloor ? 2 : 3);
  let best: { top: number; maxHeight: number; c: number; cov: number; d: number; h: number } | null = null;
  for (const [a, b] of free) {
    const h = Math.min(i.need, b - a);
    if (h < 1) continue;
    const edges = [a, b - h, ...[...i.soft, ...i.readouts].flatMap((r) => [r.y + r.h + CARD_GAP, r.y - CARD_GAP - h])];
    for (const e of edges) {
      const t = Math.max(a, Math.min(b - h, e));
      const p = i.primary;
      const d = p ? (t + h <= p.y ? p.y - (t + h) : t >= p.y + p.h ? t - (p.y + p.h) : 0) : 0;
      const cand = { top: Math.round(t), maxHeight: Math.round(b - t), c: cls(h), cov: cover(t, t + h), d, h };
      // A band that holds the whole card: the least covered. Otherwise never
      // a sliver: the TALLEST band first (the card scrolls or shrinks least),
      // and only between equally tall spots the least covered.
      const better = (x: typeof cand, y: typeof cand) => {
        if (x.c !== y.c) return x.c < y.c;
        if (x.c > 0 && Math.abs(x.h - y.h) > 0.5) return x.h > y.h;
        if (Math.abs(x.cov - y.cov) > 0.5) return x.cov < y.cov;
        return x.d < y.d;
      };
      if (!best || better(cand, best)) best = cand;
    }
  }
  return best ? { top: best.top, maxHeight: best.maxHeight } : { top: Math.round(free[0]?.[0] ?? 0), maxHeight: Math.round((free[0]?.[1] ?? 0) - (free[0]?.[0] ?? 0)) };
}

/** A NOTICE split at its first sentence: that much always shows (owner
 *  2026-11-29); the rest may scroll with the WHY. */
export function firstSentence(t: string): [string, string] {
  const m = /^(.+?[.!?])\s+(\S[\s\S]*)$/.exec(t);
  return m ? [m[1], m[2]] : [t, ''];
}

/** The compact card's height for a DO: the whole DO wrapped at the card's
 *  width (no line is ever cut), at about 42 characters a line on a phone. */
export const CHARS_PER_LINE = 42;
export function compactHeight(doText: string): number {
  return 16 + 17 * Math.max(1, Math.ceil((doText.length + 8) / CHARS_PER_LINE));
}

/** A lit spot as placement sees it. */
export type PlaceSpot = { rect: Rect; hard: boolean; key: string };

/**
 * The three keep-out tiers for one card (placeCard). Pure: the host and the
 * placement ratchet build them the same way.
 *   lit      — the card's own spots (never the touch lights: they never move it);
 *   taps     — every tap target on screen (tapTargets.ts);
 *   blocks   — the dock and the slider lane: the keys' control surface. The
 *              card never sits on them, whatever it is about;
 *   watch    — the readout / display parts of the controls the card names
 *              (what lights when they are touched, touch.ts);
 *   avoid    — another key's open tray, or ▾ SHOW DISPLAY while asked for:
 *              given up first, with the reading area (MAY): it is not this
 *              card's control, and a card's hint says when to close it;
 *   rolling  — a NOTICE shows: its spots count as controls (never covered);
 *   trayNamed — the open tray is one the card NAMES (tapTargets.ts trayNamed:
 *              its key or a chip in it, from the words, a precondition or a
 *              restore): then `avoid` is HARD, never given up (engine gap A,
 *              2026-11-29: the step card sat on the open MIX tray whose
 *              50% EVEN chip its own "First, …" line asked for).
 * Every tap target in `taps` is HARD: the host passes cardTapTargets — the
 * card's own words AND its preconditions' and restores' controls.
 */
export function cardKeepOut(i: {
  lit: readonly PlaceSpot[];
  taps: readonly Rect[];
  blocks: readonly Rect[];
  watch: readonly Rect[];
  avoid: Rect | null;
  rolling: boolean;
  noticeKeys: ReadonlySet<string>;
  trayNamed?: boolean;
}): { hard: Rect[]; soft: Rect[]; readouts: Rect[]; may: Rect[] } {
  const reading = (l: PlaceSpot) => l.key.startsWith('well:');
  const readout = (l: PlaceSpot) => l.key === 'readouts' || l.key.startsWith('bezel:');
  const hardLit = (l: PlaceSpot) => l.hard || (i.rolling && i.noticeKeys.has(l.key) && !reading(l) && !readout(l));
  const ownTray = i.avoid && i.trayNamed ? [i.avoid] : [];
  return {
    hard: [...i.lit.filter(hardLit).map((l) => l.rect), ...i.blocks, ...i.taps, ...ownTray],
    soft: [...i.lit.filter((l) => !hardLit(l) && !reading(l) && !readout(l)).map((l) => l.rect), ...i.watch],
    readouts: i.lit.filter((l) => !hardLit(l) && readout(l)).map((l) => l.rect),
    may: [...i.lit.filter(reading).map((l) => l.rect), ...(i.avoid && !i.trayNamed ? [i.avoid] : [])],
  };
}

/** True when two rectangles overlap (the card-covers-control test). */
export function overlaps(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}
