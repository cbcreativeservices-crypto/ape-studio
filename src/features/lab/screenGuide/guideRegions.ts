/**
 * Screen-guide regions (owner 2026-10-31: "when showing, try to allow the
 * correct area of the screen below to be still seen so what is being read is
 * relevant").
 *
 * The shared Rack Unit registers the views a guide step talks about — the
 * glass ('display'), the bezel readout strip ('readouts') and the dock
 * ('dock') — and the guide overlay MEASURES them (measureInWindow) at the
 * moment it shows a step, so the card sits away from the area being read
 * about. Nothing is guessed from pixel offsets: the dock rides up under short
 * notes, the glass shrinks on short phones, HIDE DISPLAY removes it.
 *
 * Refs, not rectangles: a rectangle stored at layout time goes stale the
 * moment the well scrolls or a tray opens; a ref is measured when asked.
 * Registration is a stack per key — a screen pushed on top registers last
 * and wins; unmounting it hands the key back to the screen below.
 *
 * Pure module state: the Rack Unit is shared by every lab and costs nothing
 * here unless a guide asks.
 *
 * A SCROLLING PAGE'S GUIDE ASKS ONLY FOR ITS OWN PAGE'S REGIONS (Pixel 7 Pro,
 * 2026-12-15). The screen below stays mounted on a phone, and a key the top
 * screen never registers is still answered by the screen below: the Safety
 * lab's reading page, opened over the Grounding lab, was given the Grounding
 * rack's dock. Seen from a page that scrolls, that dock sits wherever the page
 * is scrolled to; the guide's card keeps clear of the dock, so the card moved
 * down each time the page scrolled to it and the page never came to rest.
 * `GuideRegionScope` marks a scrolling page's content (pageReveal.tsx provides
 * it); a region registered inside it carries that mark, and a guide that asks
 * WITH a mark is answered only by regions carrying the same one. With no mark
 * (every rack page, LabShell) the answer is the newest view, as it always was.
 */
import { createContext, useContext, useEffect, type RefObject } from 'react';
import type { View } from 'react-native';

/**
 * The three fixed regions, and (ADDITIVE, guided walkthrough 2026-11-29, plan
 * 4.2) an open set of named spots the walkthrough lights up: the lane, the
 * header ▶ ('play'), the tab row ('tabs'), the reading well ('well'), one dock
 * key ('key:<name>'), one readout cell ('bezel:<name>'), the chips of one
 * control in an open tray ('chip:<name>') and named parts of the reading area
 * ('well:<name>', WalkAnchor) or a free-form dotted name on a scene page
 * ('ge.08.scenario', WalkAnchor). Same register-only refs: nothing is measured
 * unless a guide or a walk asks.
 */
export type GuideRegionKey =
  | 'display'
  | 'readouts'
  | 'dock'
  | 'lane'
  | 'tray'
  | 'play'
  | 'tabs'
  | 'well'
  | 'glassWindow'
  | 'stageToggle'
  // Tap targets (2026-11-29): the big GUIDE ME button and the header ⓘ.
  | 'guideMe'
  | 'info'
  | `key:${string}`
  | `bezel:${string}`
  | `chip:${string}`
  | `well:${string}`
  | `${string}.${string}`;
export type GuideRect = { x: number; y: number; w: number; h: number };

/** The scrolling page a region is part of (null = not on one). Any object: only its identity is used. */
export type GuideScope = object | null;
export const GuideRegionScope = createContext<GuideScope>(null);

type Entry = { id: number; ref: RefObject<View | null>; scope: GuideScope };
const stacks = new Map<GuideRegionKey, Entry[]>();
let seq = 0;

/** Register a view as a guide region for as long as the caller is mounted.
 *  A null key registers nothing (a shared view that has no name here). */
export function useGuideRegion(key: GuideRegionKey | null, ref: RefObject<View | null>): void {
  const scope = useContext(GuideRegionScope);
  useEffect(() => {
    if (!key) return undefined;
    const id = ++seq;
    const list = stacks.get(key) ?? [];
    stacks.set(key, [...list, { id, ref, scope }]);
    return () => {
      stacks.set(key, (stacks.get(key) ?? []).filter((e) => e.id !== id));
    };
  }, [key, ref, scope]);
}

/**
 * Which registered view answers: the newest; for a guide on a scrolling page
 * (`scope` given), the newest that is part of that page, or none. Pure.
 */
export function pickGuideRegion<T extends { scope: GuideScope }>(list: readonly T[], scope: GuideScope = null): T | undefined {
  if (scope == null) return list[list.length - 1];
  for (let i = list.length - 1; i >= 0; i--) if (list[i].scope === scope) return list[i];
  return undefined;
}

/** Window rect of a ref'd view, or null (not mounted, not laid out, zero). */
export function measureView(ref: RefObject<View | null>): Promise<GuideRect | null> {
  const v = ref.current;
  if (!v || typeof v.measureInWindow !== 'function') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      v.measureInWindow((x, y, w, h) => {
        resolve(Number.isFinite(x) && Number.isFinite(y) && w > 0 && h > 0 ? { x, y, w, h } : null);
      });
    } catch {
      resolve(null);
    }
  });
}

/** Window rect of the newest registered view for `key`, or null. A guide on a
 *  scrolling page passes its page's `scope` (see the header). */
export function measureGuideRegion(key: GuideRegionKey, scope: GuideScope = null): Promise<GuideRect | null> {
  const top = pickGuideRegion(stacks.get(key) ?? [], scope);
  return top ? measureView(top.ref) : Promise.resolve(null);
}

/** For tests: how many views are registered under a key. */
export function guideRegionCount(key: GuideRegionKey): number {
  return (stacks.get(key) ?? []).length;
}
