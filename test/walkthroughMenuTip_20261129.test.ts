/**
 * The lab menus' switch tip (owner 2026-11-29, learning-path session: "add the
 * walkthrough tip for the switch"): spotTip.ts + SpotTipHost.tsx.
 *
 *   1. the definition: the approved words, word for word; its anchor is the
 *      WalkAnchor EarLabScreen wraps the switch in; its tap targets are the
 *      two halves, in the switch's own order;
 *   2. the tap targets resolve: each box is one half of the measured switch;
 *   3. it never auto-starts where the switch is not shown (the combined menu),
 *      and every house gate holds it (Low-Light / kill switch, focus, another
 *      popup up or already on this visit, another intro card, the lab term);
 *   4. once per device for both menus, in ape:intro:walkthroughs; a failed
 *      read owes nothing;
 *   5. house rules in the source: no native Modal, the dim takes no touch,
 *      Android BACK closes it, the house pulse, WalkAnchor only watches taps.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier)) {
      const candidate = new URL(specifier + '.ts', context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const code = (p: string) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');

const ST = await import('../src/features/lab/walkthrough/spotTip.ts');
const LY = await import('../src/features/lab/walkthrough/layout.ts');
const TT = await import('../src/features/lab/walkthrough/tapTargets.ts');
const tip = ST.LAB_MENU_SWITCH_TIP;
const MENU = code('src/screens/lab/EarLabScreen.tsx');

describe('1. the definition', () => {
  it('the approved words, word for word', () => {
    assert.equal(tip.title, 'TWO WAYS TO SEE THE LABS');
    assert.equal(
      tip.line,
      'BY CATEGORY groups the labs by subject. LEARNING PATH lists them in a suggested order, each one building on the last. Any lab still opens at any time.',
    );
    assert.equal(ST.SPOT_TIP_TEXT.gotIt, 'GOT IT');
  });
  it('its anchor is the WalkAnchor the menu wraps the switch in, and only the single-section menus draw the switch', () => {
    assert.equal(tip.anchor, 'labmenu.viewSwitch');
    assert.match(MENU, /<WalkAnchor id="labmenu\.viewSwitch">\s*<View testID="lab-menu-view-switch"/);
    assert.match(MENU, /\{section \? <LabMenuViewSwitch view=\{view\} onChange=\{changeView\} \/> : null\}/);
  });
  it('its tap targets are the two halves, in the switch’s order (BY CATEGORY, then LEARNING PATH)', () => {
    assert.deepEqual(tip.tapTargets, ['box:byCategory', 'box:learningPath']);
    assert.match(MENU, /\{ view: 'category', label: 'BY CATEGORY'[^\n]*\n\s*\{ view: 'path', label: 'LEARNING PATH'/);
    assert.match(MENU, /viewHalf: \{ flex: 1,/, 'two equal halves');
    for (const t of tip.tapTargets) {
      assert.ok(t.startsWith('box:'));
      const b = tip.boxes?.[t.slice(4)];
      assert.ok(b, `${t} has a box`);
      for (const v of [b.x, b.y, b.x + b.w, b.y + b.h]) assert.ok(v >= 0 && v <= 1);
    }
  });
  it('one id for both menus (once per device), in the walk store; version 1', () => {
    assert.equal(tip.id, 'labmenu.viewSwitch');
    assert.equal(tip.version, 1);
  });
});

describe('2. the tap targets resolve to the halves of the switch', () => {
  it('each box is one half of the measured switch, side by side, together the whole switch', () => {
    const sw = { x: 16, y: 120, w: 343, h: 48 };
    const [a, b] = tip.tapTargets.map((t) => LY.glassRect(sw, tip.boxes![t.slice(4)]));
    assert.deepEqual(a, { x: 16, y: 120, w: 171.5, h: 48 });
    assert.deepEqual(b, { x: 187.5, y: 120, w: 171.5, h: 48 });
    assert.equal(TT.tapName('box:byCategory'), 'box:byCategory');
  });
  it('they take turns (motion on) or hold steady together (motion off), like every card the student reads', () => {
    const walk = { id: tip.id, version: 1, title: tip.title, tour: [], steps: [], freePlay: '', introduces: [] };
    const ctx = { walk, state: {}, used: new Set<string>(), tray: null };
    assert.deepEqual(TT.pulseTargets(tip.tapTargets, ctx, () => true, 0), ['box:byCategory']);
    assert.deepEqual(TT.pulseTargets(tip.tapTargets, ctx, () => true, 1), ['box:learningPath']);
    assert.deepEqual(TT.pulseTargets(tip.tapTargets, ctx, () => true, 0, true), ['box:byCategory', 'box:learningPath']);
  });
});

describe('3. when it may start', () => {
  const clear = { owed: true as const, focused: true, suppressed: false, modalUp: false, popupThisVisit: false, introBusy: false, labTermFirst: false, anchorShown: true };
  it('clear page, switch on screen: yes', () => {
    assert.equal(ST.spotTipMayPresent(clear), true);
  });
  it('NEVER where the switch is not shown (the combined menu), whatever else', () => {
    assert.equal(ST.spotTipMayPresent({ ...clear, anchorShown: false }), false);
    const host = code('src/features/lab/walkthrough/SpotTipHost.tsx');
    assert.match(host, /measureGuideRegion\(tip\.anchor as GuideRegionKey\)\.then\(\(r\) => \{\s*if \(live\) setAnchorShown\(!!r && r\.y \+ r\.h > 0\);/);
    assert.match(host, /const may = spotTipMayPresent\(\{ owed, focused, suppressed, modalUp, popupThisVisit, introBusy, labTermFirst, anchorShown \}\);/);
  });
  it('every house gate holds it', () => {
    for (const k of ['suppressed', 'modalUp', 'popupThisVisit', 'introBusy', 'labTermFirst'] as const) assert.equal(ST.spotTipMayPresent({ ...clear, [k]: true }), false, k);
    assert.equal(ST.spotTipMayPresent({ ...clear, focused: false }), false, 'focus');
    assert.equal(ST.spotTipMayPresent({ ...clear, owed: 'loading' }), false, 'still reading');
    assert.equal(ST.spotTipMayPresent({ ...clear, owed: false }), false, 'seen');
  });
  it('after the push and after any popup’s closing; Low-Light re-checked at the moment it would show', () => {
    const host = code('src/features/lab/walkthrough/SpotTipHost.tsx');
    assert.match(host, /if \(areOverlaysSuppressed\(\)\) return;\s*setUp\(true\);/);
    assert.match(host, /SPOT_TIP_SETTLE_MS \+ rootModalHoldMs\(\)/);
    assert.match(host, /if \(focused && modalUp && !up\) setPopupThisVisit\(true\);/, 'one popup per visit');
  });
});

describe('4. once per device, in the walk store', () => {
  it('owed only with no entry (or an older version); a failed read owes nothing; the dev bypass always', () => {
    assert.equal(ST.spotTipOwed('loading', 1), 'loading');
    assert.equal(ST.spotTipOwed('unreadable', 1), false);
    assert.equal(ST.spotTipOwed(undefined, 1), true);
    assert.equal(ST.spotTipOwed({ v: 1, s: 'done', at: 0 } as never, 1), false);
    assert.equal(ST.spotTipOwed({ v: 1, s: 'skipped', at: 0 } as never, 2), true);
    assert.equal(ST.spotTipOwed({ v: 1, s: 'done', at: 0 } as never, 1, true), true);
    const host = code('src/features/lab/walkthrough/SpotTipHost.tsx');
    assert.match(host, /const entry = useWalkEntry\(tip\.id\);/);
    assert.match(host, /if \(!bypass\) void markWalkAt\(tip\.id, tip\.version, 0\);/, 'shown = seen, even if the student leaves');
    assert.match(host, /if \(!bypass\) void markWalkEnded\(tip\.id, tip\.version, how\);/);
  });
});

describe('5. house rules in the source', () => {
  const host = code('src/features/lab/walkthrough/SpotTipHost.tsx');
  it('in the screen’s own tree: no native Modal, no raw Alert, no InteractionManager; the dim takes no touch', () => {
    assert.doesNotMatch(host, /\bModal\b(?!HostOpen)/);
    assert.doesNotMatch(host, /\bAlert\b|InteractionManager/);
    assert.match(host, /<View key=\{i\} pointerEvents="none" style=\{\[styles\.pane,/);
    assert.match(host, /<View ref=\{rootRef\} collapsable=\{false\} style=\{styles\.overlay\} pointerEvents="box-none">/);
  });
  it('moves on with a tap on the switch or GOT IT; SKIP, ✕ and Android BACK close it', () => {
    assert.match(host, /return onAnchorTap\(\(id\) => \{\s*if \(id === tip\.anchor\) endRef\.current\('done'\);/);
    assert.match(host, /onPress=\{\(\) => end\('done'\)\}/);
    assert.equal((host.match(/onPress=\{\(\) => end\('skipped'\)\}/g) ?? []).length, 2, 'SKIP and ✕');
    assert.match(host, /useBackWhileFocused\(up, \(\) => \{\s*end\('skipped'\);\s*return true;/);
  });
  it('every other first-open popup waits while it is up', () => {
    assert.match(host, /setIntroCardOwed\(signalId, up\);\s*setScreenIntroCardBusy\(busyId, up\);/);
  });
  it('the house pulse (TapPulse → usePulseStyle → useDecorativeMotion); turns only with motion on', () => {
    assert.match(host, /<TapPulse key=\{t\.key\} rect=\{t\.rect\} lowLight=\{lowLight\} \/>/);
    assert.match(host, /const turnsOn = motion && up && tip\.tapTargets\.length > 1;/);
    assert.match(host, /turn,\s*!motion,\s*\)/);
  });
  it('WalkAnchor only WATCHES a tap (a short, still touch): it never takes the touch from the switch', () => {
    const anchor = code('src/features/lab/walkthrough/WalkAnchor.tsx');
    assert.doesNotMatch(anchor, /onStartShouldSetResponder|onResponder|Pressable|onPress/);
    assert.match(anchor, /Math\.abs\(x - d\.x\) <= TAP_SLOP && Math\.abs\(y - d\.y\) <= TAP_SLOP && Date\.now\(\) - d\.at <= TAP_MAX_MS\) noteAnchorTap\(id\);/);
  });
});
