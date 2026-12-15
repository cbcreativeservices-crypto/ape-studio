/**
 * The first walk of the Grounding and Safety labs ON A PHONE (Pixel 7 Pro,
 * 411 x 891 pt at 2.625 px per pt, 2026-12-15, must-do D89). The web preview
 * lays out on whole points and keeps one screen mounted, so it showed none of
 * these:
 *
 *   1. RackUnit (`stage.minWell`): the glass flipped between two heights one
 *      point apart without end ("Maximum update depth exceeded" about every
 *      7 s) on Grounding Lesson 1 with its first-visit captions up.
 *   2. A guide on a scrolling page was answered by the rack of the screen left
 *      mounted underneath: the card kept clear of that rack's dock, which,
 *      seen from a page that scrolls, is wherever the page is scrolled to. The
 *      card and the page chased each other and START was out of reach.
 *   3. The Safety Inspector's key printed "INSPECT" and "ADDRES": a phone
 *      gives a word swatch only its box's width.
 *   4. Choosing a site opened its brief below the screen and nothing moved.
 *
 * Each rule is pure and run here on the numbers the phone gave.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { WELL_CHROME_GRID_PT, nextWellChrome } from '../src/screens/lab/rack/wellChrome.ts';
import { pickGuideRegion } from '../src/features/lab/screenGuide/guideRegions.ts';
import { REVEAL_CHASE_MOVED, REVEAL_CHASE_STILL, revealChased } from '../src/features/lab/walkthrough/revealDelta.ts';
import { SWATCH_SPARE, SWATCH_W, swatchColumn, swatchWordWidth } from '../src/screens/lab/grounding/art/figureKey/swatchColumn.ts';
import type { KeySwatch } from '../src/screens/lab/grounding/art/figureKey/types.ts';
import { KEY_SWATCHES as WORKFLOW_SWATCHES } from '../src/screens/lab/safety/art/d_workflow/geometry.ts';

const ROOT = join(import.meta.dirname, '..');
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const walk = (dir: string, out: string[] = []): string[] => {
  for (const f of readdirSync(join(ROOT, dir))) {
    const p = `${dir}/${f}`;
    if (statSync(join(ROOT, p)).isDirectory()) walk(p, out);
    else if (/\.tsx?$/.test(f)) out.push(p);
  }
  return out;
};

const RACK = read('src/screens/lab/rack/RackUnit.tsx');
const HOST = read('src/features/lab/walkthrough/WalkthroughHost.tsx');
const REVEAL = read('src/features/lab/walkthrough/pageReveal.tsx');
const REGIONS = read('src/features/lab/screenGuide/guideRegions.ts');
const CARDS = read('src/screens/lab/grounding/pages/DecisionCards.tsx');
const INSPECTOR = read('src/screens/lab/safety/pages/SafetyInspectorPage.tsx');

describe('1 · the measured well: a one-point reading is the pixel grid, never a change', () => {
  // What the Pixel reported for Grounding Lesson 1 (captions up): the well's top for each glass height.
  const WELL_TOP: Record<number, number> = { 360: 520.3809814453125, 329: 489.5238037109375, 328: 488.3809509277344 };
  // RackUnit's fit rule with the phone's own numbers: rack 739, safe area 24, dock 130, minWell 96, glass declared 360.
  const fit = (chrome: number) => Math.max(Math.min(360, 160), Math.min(360, Math.round(739 - 24 - 130 - chrome - 96)));
  /** Lay out, read the chrome, set the glass; again until nothing changes. Returns how many rounds it took. */
  const settle = (rule: (held: number, wellTop: number, glassH: number) => number): number => {
    let glass = 360;
    let chrome = 0;
    for (let round = 1; round <= 60; round++) {
      const top = WELL_TOP[glass];
      assert.ok(top != null, `a glass of ${glass} was measured on the phone`);
      const c = rule(chrome, top, glass);
      const g = fit(c);
      if (c === chrome && g === glass) return round;
      chrome = c;
      glass = g;
    }
    return Infinity;
  };

  it('the rule before (any new reading counts) never settles on the phone’s numbers', () => {
    const before = (held: number, wellTop: number, glassH: number) => {
      const c = Math.round(wellTop) - glassH;
      return c > 0 && c !== held ? c : held;
    };
    assert.equal(settle(before), Infinity, 'chrome 160, 161, 160… and glass 329, 328, 329…');
  });

  it('the rule now settles in three rounds, on the first reading’s glass', () => {
    assert.ok(settle(nextWellChrome) <= 3);
    assert.equal(nextWellChrome(0, WELL_TOP[360], 360), 160);
    assert.equal(fit(160), 329);
    assert.equal(nextWellChrome(160, WELL_TOP[329], 329), 160, '161 read, 160 held: the grid');
  });

  it('a real change is taken, a first reading is taken, a reading of nothing is not', () => {
    assert.equal(WELL_CHROME_GRID_PT, 1);
    assert.equal(nextWellChrome(147, 489.14 + 13, 342), 160, 'the captions arrive: 13 pt more');
    assert.equal(nextWellChrome(160, 507.05, 360), 147, 'the captions leave');
    assert.equal(nextWellChrome(160, 162 + 300, 300), 162, 'two points is a change');
    assert.equal(nextWellChrome(0, 146.4 + 322, 322), 146, 'nothing held yet');
    assert.equal(nextWellChrome(146, 100, 322), 146, 'a well above its own glass is no reading');
  });

  it('RATCHET: RackUnit reads the chrome only through the rule, and only for stage.minWell', () => {
    assert.match(RACK, /import \{ nextWellChrome \} from '\.\/wellChrome';/);
    assert.match(RACK, /if \(!stage\.minWell \|\| stageCollapsed \|\| folded\) return;/);
    assert.match(RACK, /const c = nextWellChrome\(wellChromeH, e\.nativeEvent\.layout\.y, glassH\);\n\s*if \(c !== wellChromeH\) setWellChromeH\(c\);/);
    assert.doesNotMatch(RACK, /Math\.round\(e\.nativeEvent\.layout\.y\) - glassH/);
    assert.equal(RACK.split('setWellChromeH(').length - 1, 1, 'one place sets it');
  });
});

describe('2 · a scrolling page’s guide is answered only by its own page', () => {
  const pageA = { name: 'the Safety page' };
  const pageB = { name: 'another page' };
  const under = { id: 1, scope: null }; // the Grounding rack’s dock, on the screen underneath
  const own = { id: 2, scope: pageA };
  const newer = { id: 3, scope: pageA };
  const other = { id: 4, scope: pageB };

  it('with no page named (every rack page, LabShell) the newest view answers, as it always did', () => {
    assert.equal(pickGuideRegion([under, own, other]), other);
    assert.equal(pickGuideRegion([under], null), under);
    assert.equal(pickGuideRegion([]), undefined);
  });

  it('with a page named, only that page’s views answer: the newest of them, or none', () => {
    assert.equal(pickGuideRegion([under], pageA), undefined, 'the rack underneath is not this page’s dock');
    assert.equal(pickGuideRegion([under, own, other], pageA), own);
    assert.equal(pickGuideRegion([own, under, newer, other], pageA), newer);
    assert.equal(pickGuideRegion([under, own], pageB), undefined);
  });

  it('RATCHET: a region remembers its page, and the page that scrolls marks its content', () => {
    assert.match(REGIONS, /export const GuideRegionScope = createContext<GuideScope>\(null\);/);
    assert.match(REGIONS, /const scope = useContext\(GuideRegionScope\);/);
    assert.match(REGIONS, /stacks\.set\(key, \[\.\.\.list, \{ id, ref, scope \}\]\);/);
    assert.match(REGIONS, /\}, \[key, ref, scope\]\);/);
    assert.match(REGIONS, /export function measureGuideRegion\(key: GuideRegionKey, scope: GuideScope = null\)/);
    assert.match(REGIONS, /const top = pickGuideRegion\(stacks\.get\(key\) \?\? \[\], scope\);/);
    assert.match(REVEAL, /<Ctx\.Provider value=\{value\}>\n\s*<GuideRegionScope\.Provider value=\{value\}>\{children\}<\/GuideRegionScope\.Provider>\n\s*<\/Ctx\.Provider>/);
  });

  it('RATCHET: the host names its page in EVERY measure of its layout pass', () => {
    assert.match(HOST, /const regionScope = useContext\(GuideRegionScope\);/);
    const from = HOST.indexOf('const measure = useCallback(async () => {');
    const to = HOST.indexOf('}, [resolved, trayOpen, tapList, watchList, hideList, lane, walk.glass, cardKey, pageScrolls, regionScope]);');
    assert.ok(from > 0 && to > from, 'the layout pass, and it runs again when the page changes');
    const pass = HOST.slice(from, to);
    const asks = pass.match(/measureGuideRegion\([^)]*\)/g) ?? [];
    assert.equal(asks.length, 8, 'tabs, well, glass window, tray, toggle, dock, lane, each lit region');
    for (const a of asks) assert.match(a, /, regionScope\)$/, a);
    assert.equal(pass.split('measureTaps(').length - 1, 3);
    assert.equal(pass.split(', off, regionScope)').length - 1, 3, 'tap targets, watched parts, hidden parts');
    // …and the tap targets are measured for the page they were asked for
    assert.match(HOST, /scope: GuideScope = null,\n\): Promise<Lit\[\]> \{/);
    assert.match(HOST, /const w = await measureGuideRegion\(r\.region, scope\);/);
  });
});

describe('3 · a card that follows the screen ends the chase after one scroll', () => {
  it('what the Pixel logged: the page went down 206 pt, the card stayed at 879 on screen', () => {
    const looks = [
      { at: 0, top: 879.2381591796875 },
      { at: 206.09524536132812, top: 879.2381591796875 },
      { at: 412.5714416503906, top: 877.71435546875 },
    ];
    assert.equal(revealChased(null, looks[0]), false, 'the first look has nothing to compare');
    assert.equal(revealChased(looks[0], looks[1]), true);
    assert.equal(revealChased(looks[1], looks[2]), true);
  });

  it('a card that is part of the page moves up the screen by what the page scrolls: never a chase', () => {
    assert.equal(revealChased({ at: 0, top: 879 }, { at: 206, top: 673 }), false);
    assert.equal(revealChased({ at: 1301.33, top: -1140.95 }, { at: 0, top: 160.38 }), false, 'the page went back up to the card');
    assert.equal(revealChased({ at: 500, top: 300 }, { at: 500, top: 300 }), false, 'the page did not move');
    assert.equal(revealChased({ at: 500, top: 300 }, { at: 500 + REVEAL_CHASE_MOVED - 1, top: 300 }), false, 'a scroll that hit the page’s end');
    assert.equal(revealChased({ at: 0, top: 300 }, { at: 100, top: 300 + REVEAL_CHASE_STILL }), false, 'the card grew or moved');
    assert.ok(REVEAL_CHASE_MOVED >= 8 && REVEAL_CHASE_STILL <= 8);
  });

  it('RATCHET: once chased, that card asks for no more scrolls; a new card starts clean', () => {
    assert.match(REVEAL, /if \(chased\.current\) return 'done' as const;\n\s*const now = \{ at: from, top: card\.y \};\n\s*if \(revealChased\(lastLook\.current, now\)\) \{\n\s*chased\.current = \{ key \};\n\s*return 'done' as const;\n\s*\}\n\s*lastLook\.current = \{ key, \.\.\.now \};\n\s*return api\.reveal\(/);
    assert.match(REVEAL, /if \(lastLook\.current && lastLook\.current\.key !== key\) lastLook\.current = null;/);
    assert.match(REVEAL, /if \(chased\.current && chased\.current\.key !== key\) chased\.current = null;/);
  });
});

describe('4 · a word swatch in a key is never cut', () => {
  const chip = (text: string): KeySwatch => ({ kind: 'chip', text, color: '#fff' });

  it('the Safety Inspector’s key: INSPECTED and ADDRESSED get a column as wide as the wider word', () => {
    const words = (WORKFLOW_SWATCHES as readonly KeySwatch[]).filter((s) => s.kind === 'chip').map((s) => (s as { text: string }).text);
    assert.deepEqual(words, ['INSPECTED', 'PENDING', 'ADDRESSED', 'HOLD'], 'the drawing’s own tags, whole');
    assert.ok(swatchWordWidth(chip('INSPECTED')) > SWATCH_W && swatchWordWidth(chip('ADDRESSED')) > SWATCH_W, 'both are wider than the 44 box');
    const col = swatchColumn(WORKFLOW_SWATCHES as readonly KeySwatch[]);
    assert.equal(col, Math.ceil(swatchWordWidth(chip('ADDRESSED'))) + SWATCH_SPARE);
    assert.equal(col, 56);
    for (const s of WORKFLOW_SWATCHES as readonly KeySwatch[]) assert.ok(swatchWordWidth(s) <= col - SWATCH_SPARE, JSON.stringify(s));
  });

  it('a key whose words fit keeps the 44 column (it looks exactly as before)', () => {
    assert.equal(swatchColumn([chip('PENDING'), chip('HOLD'), { kind: 'stop' }, { kind: 'box', fill: '#000', stroke: '#fff', text: 'REQUEST' }]), SWATCH_W);
    assert.equal(swatchColumn([]), SWATCH_W);
    assert.equal(swatchWordWidth({ kind: 'box', fill: '#000', stroke: '#fff' }), 0, 'a box with no word');
  });

  it('SWEEP: every other key in the two labs still fits the 44 box', () => {
    const wide: string[] = [];
    for (const f of [...walk('src/screens/lab/safety'), ...walk('src/screens/lab/grounding')]) {
      const s = read(f);
      for (const m of s.matchAll(/\{ kind: 'chip', text: '([^']*)'/g)) if (swatchWordWidth(chip(m[1])) > SWATCH_W) wide.push(`${f}: ${m[1]}`);
      for (const m of s.matchAll(/\{ kind: 'box',[^}]*\btext: '([^']*)'/g)) {
        if (swatchWordWidth({ kind: 'box', fill: '#000', stroke: '#fff', text: m[1] }) > SWATCH_W) wide.push(`${f}: ${m[1]}`);
      }
    }
    assert.deepEqual(wide, ['src/screens/lab/safety/art/d_workflow/geometry.ts: INSPECTED', 'src/screens/lab/safety/art/d_workflow/geometry.ts: ADDRESSED']);
  });

  it('RATCHET: the key lays every row out on that column, and the widths are the styles’ own numbers', () => {
    assert.match(CARDS, /const col = swatchColumn\(swatches\);\n\s*const wide = col > SWATCH_W \? \{ width: col \} : null;/);
    assert.match(CARDS, /<View style=\{\[styles\.swatchBox, wide\]\}>/);
    assert.ok(CARDS.includes("swatchBox: { width: 44, height: 20, alignItems: 'center', justifyContent: 'center' },"));
    assert.ok(CARDS.includes("swChip: { height: 18, borderRadius: 4, borderWidth: 1.2, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },"));
    assert.ok(CARDS.includes('swChipText: { fontFamily: fonts.oswaldSemiBold, fontSize: 9, lineHeight: 12, letterSpacing: 0.3 },'));
    assert.ok(CARDS.includes("swBox: { minWidth: 36, height: 18, borderRadius: 3, borderWidth: 1.2, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 },"));
    assert.ok(CARDS.includes('swBoxText: { fontFamily: fonts.oswaldMedium, fontSize: 9, lineHeight: 12, letterSpacing: 0.3 },'));
  });
});

describe('5 · Safety Lesson 15: a newly chosen site shows its brief', () => {
  it('RATCHET: choose() asks the page for the brief, unless a guide card is up', () => {
    const from = INSPECTOR.indexOf('const choose = (id: EnvironmentId) => {');
    const body = INSPECTOR.slice(from, INSPECTOR.indexOf('\n  };', from));
    assert.ok(from > 0);
    assert.match(body, /if \(id === envId\) return;\n\s*setEnvId\(id\);\n\s*setAttempt\(\(n\) => n \+ 1\);/, 'the site already open stays as it is');
    assert.match(body, /if \(!walkUp\) bringLater\(\(\) => briefRef\.current\);/);
    assert.match(INSPECTOR, /const walkUp = useWalkUp\(\);/);
    assert.match(INSPECTOR, /<View ref=\{briefRef\} collapsable=\{false\}>/);
  });
});

describe('6 · nothing left from the phone session', () => {
  it('no debug line in the shared files this work touched', () => {
    for (const f of [
      'src/screens/lab/rack/RackUnit.tsx',
      'src/screens/lab/rack/wellChrome.ts',
      'src/screens/lab/kit/PagedLab.tsx',
      'src/features/lab/walkthrough/pageReveal.tsx',
      'src/features/lab/walkthrough/revealDelta.ts',
      'src/features/lab/walkthrough/WalkthroughHost.tsx',
      'src/features/lab/screenGuide/guideRegions.ts',
      'src/screens/lab/grounding/pages/DecisionCards.tsx',
      'src/screens/lab/safety/pages/SafetyInspectorPage.tsx',
    ]) {
      assert.doesNotMatch(read(f), /FXDBG/, f);
    }
    assert.match(RACK, /const showCaptions = captionsId != null && captionsShownRef\.current === captionsId;/, 'captions show on the first visit only');
  });
});
