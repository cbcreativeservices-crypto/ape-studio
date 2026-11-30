/**
 * Where a walk's anchors are on screen (plan 4.2), pure: the host measures
 * them, and the placement ratchet (pilot test, section 14) builds the same
 * spots from measured page geometry. Moved out of WalkthroughHost.tsx
 * unchanged (2026-11-29).
 */
import type { GuideRegionKey } from '../screenGuide/guideRegions';
import type { WalkView } from './flow';
import type { AnchorId } from './types';

export type Resolved = { key: string; region: GuideRegionKey; box?: { x: number; y: number; w: number; h: number }; hard: boolean; keyName?: string; touch?: boolean };

/** An anchor → the region to measure (plan 4.2). `lane:<name>` is the lane
 *  while it drives <name>, else the <name> key (tap it first). */
export function resolveAnchor(a: AnchorId, lane: string | null, glass: Record<string, Resolved['box']> | undefined): Resolved | null {
  if (a === 'display' || a === 'readouts') return { key: a, region: a, hard: false };
  if (a === 'dock' || a === 'lane' || a === 'tray' || a === 'play' || a === 'guideMe' || a === 'info') return { key: a, region: a, hard: true };
  const i = a.indexOf(':');
  // A free-form dotted spot on a scene page (WalkAnchor id="ge.08.scenario").
  if (i < 0) return a.includes('.') ? { key: a, region: a as GuideRegionKey, hard: false } : null;
  const kind = a.slice(0, i);
  const name = a.slice(i + 1);
  if (kind === 'key') return { key: a, region: `key:${name}`, hard: true, keyName: name };
  if (kind === 'lane') return lane === name ? { key: a, region: 'lane', hard: true } : { key: a, region: `key:${name}`, hard: true, keyName: name };
  if (kind === 'chip') return { key: a, region: `chip:${name}`, hard: true };
  if (kind === 'bezel') return { key: a, region: `bezel:${name}`, hard: false };
  if (kind === 'well') return { key: a, region: `well:${name}`, hard: false };
  if (kind === 'glass') {
    const box = glass?.[name];
    return box ? { key: a, region: 'display', box, hard: false } : null;
  }
  return null;
}

export const list = (a: AnchorId | AnchorId[] | undefined): AnchorId[] => (a == null ? [] : Array.isArray(a) ? a : [a]);

/** What a view lights (plan 4.3 + H1): a Tour card its element; a DO its
 *  control + what to watch, with the step just done's NOTICE spot rolled in;
 *  a NEEDS SOUND notice its NOTICE spot; the intro nothing; Free play is not
 *  dimmed at all. */
export function viewAnchors(v: WalkView): AnchorId[] {
  if (v.kind === 'intro') return [];
  // The end card carrying the last step's NOTICE (Reverb builder 2026-11-29:
  // "Only the wash is left on OUT" while the card sat on ▸ OUT): its NOTICE's
  // spots, so placement keeps them clear as on a DO card. Free play is still
  // never dimmed (the host draws no dim on it).
  if (v.kind === 'free') return v.notice ? list(v.notice.step.noticeAnchor ?? v.notice.step.anchor) : [];
  if (v.kind === 'tour') return list(v.card.anchor);
  if (v.kind === 'listen') return list(v.step.noticeAnchor ?? v.step.anchor);
  const notice = v.notice ? list(v.notice.step.noticeAnchor ?? v.notice.step.anchor) : [];
  return [...new Set([...notice, ...list(v.step.anchor)])];
}

/**
 * READY (owner 2026-11-29): the dock keys that keep their normal look — never
 * walkDim — while a card is up: every key the card lights, the key of a
 * slider it names (lane:<n> → <n>, whichever way the lane is bound), every
 * tap target and every restore target. Pure; the ratchet imports it.
 */
export function focusKeys(resolved: readonly { keyName?: string }[], named: readonly string[]): string[] {
  const out = new Set<string>(resolved.filter((r) => r.keyName).map((r) => r.keyName as string));
  for (const a of named) {
    const m = /^(key|lane):(.+)$/.exec(a);
    if (m) out.add(m[2]);
  }
  return [...out];
}
