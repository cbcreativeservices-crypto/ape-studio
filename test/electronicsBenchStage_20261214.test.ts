/**
 * Electronics Workbench lab — how the bench display shares its glass (bench/stageFit.ts, bench/BenchStage.tsx).
 *
 * Found in the browser on 2026-12-15, Lesson 9 at 375 × 812: with the page's WHERE TO START card up, the rack
 * lowered the glass to about 240 dp, two panels were squeezed under their least heights and the schematic's words
 * printed over each other. Pinned here:
 *   1. the drawing asks for its share of the glass (SCENE_SHARE) or its panels' least heights, whichever is more;
 *   2. on a glass too short for the panels' least heights, every panel KEEPS its least height (the drawing scrolls);
 *   3. BenchStage draws by those rules: a scroll view and a ▼ MORE mark on a short glass, never a squeezed panel.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks, stripTypeScriptTypes } from 'node:module';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier) && context.parentURL) {
      const candidate = new URL(specifier + '.ts', context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const DIR = 'src/screens/lab/electronics';
const read = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const FIT = await import(`../${DIR}/bench/stageFit.ts`);
const SPLIT = await import('../src/screens/lab/grounding/art/keyStripA/geometry.ts');
const BS = read(`${DIR}/bench/BenchStage.tsx`);
const fnSrc = /export function panelHeights[\s\S]*?\n\}\n/.exec(BS)![0].replace(/^export /, '');
const panelHeights = new Function(`${stripTypeScriptTypes(fnSrc)}\nreturn panelHeights;`)() as (
  p: { flex?: number; minH?: number }[],
  total: number,
  ts: number,
) => number[];

/** The panel sets the benches use: one panel, a schematic over a graph, a schematic over a scope, three panels. */
const SETS: { name: string; panels: { flex?: number; minH?: number }[] }[] = [
  { name: 'one panel', panels: [{ minH: 126 }] },
  { name: 'schematic over a graph', panels: [{ flex: 2, minH: 110 }, { minH: 116 }] },
  { name: 'schematic over a scope', panels: [{ flex: 2, minH: 150 }, { minH: 114 }] },
  { name: 'three panels', panels: [{ minH: 94 }, { minH: 80 }, { minH: 114 }] },
];
/** Glass heights the rack can give: its S floor, M, L, and the taller phone glass this lab asks for. */
const GLASS = [160, 200, 240, 250, 300, 365, 390, 500];
const KEY_LINES = Array.from({ length: 12 }, (_, i) => `Key line number ${i + 1}: a mark and what it means`);

describe('1. the drawing’s share of the glass', () => {
  it('SCENE_SHARE is 0.7 and the floor is the share or the panels’ least heights, whichever is more', () => {
    assert.equal(FIT.SCENE_SHARE, 0.7);
    assert.equal(FIT.sceneFloor(300, 100), 210);
    assert.equal(FIT.sceneFloor(300, 250), 250);
    assert.equal(FIT.sceneFloor(300, 0), 210);
  });

  it('with a long KEY the drawing still gets its share on every glass, and the KEY never vanishes', () => {
    for (const { name, panels } of SETS) {
      for (const ts of [1, 1.6]) {
        const minScene = panels.reduce((s, p) => s + (p.minH ?? 0) * ts, 0);
        for (const h of GLASS) {
          const S = SPLIT.stageSplit(359, h, ts, KEY_LINES.length, KEY_LINES, FIT.sceneFloor(h, minScene));
          assert.ok(S.key.shown >= 40 - 1e-9, `${name} at ${h}: the KEY shows ${S.key.shown}`);
          assert.ok(Math.abs(S.scene.h + S.key.shown - h) < 1e-6, `${name} at ${h}: drawing + KEY fill the glass`);
          assert.ok(S.scene.h >= Math.min(h - 40, h * FIT.SCENE_SHARE) - 1e-6, `${name} at ${h}: the drawing has ${S.scene.h}`);
        }
      }
    }
  });
});

describe('2. a short glass never squeezes a panel', () => {
  it('sceneFit: short only when the shown height is under the panels’ least heights together', () => {
    assert.deepEqual(FIT.sceneFit(200, 226), { short: true, full: 226 });
    assert.deepEqual(FIT.sceneFit(226, 226), { short: false, full: 226 });
    assert.deepEqual(FIT.sceneFit(300, 226), { short: false, full: 300 });
    assert.deepEqual(FIT.sceneFit(120, 0), { short: false, full: 120 });
  });

  it('every panel is at or above its least height on every glass, at text scale 1 and 1.6', () => {
    let shortSeen = 0;
    for (const { name, panels } of SETS) {
      for (const ts of [1, 1.6]) {
        const minScene = panels.reduce((s, p) => s + (p.minH ?? 0) * ts, 0);
        for (const h of GLASS) {
          const S = SPLIT.stageSplit(359, h, ts, KEY_LINES.length, KEY_LINES, FIT.sceneFloor(h, minScene));
          const fit = FIT.sceneFit(S.scene.h, minScene);
          if (fit.short) shortSeen++;
          const hs = panelHeights(panels, fit.full, ts);
          hs.forEach((x, i) => assert.ok(x >= (panels[i].minH ?? 0) * ts - 1e-6, `${name} at ${h} × ${ts}: panel ${i} is ${x}`));
          assert.ok(Math.abs(hs.reduce((a, b) => a + b, 0) - fit.full) < 1e-6, `${name} at ${h}: the panels fill the drawing`);
          if (fit.short) assert.ok(fit.full > S.scene.h, `${name} at ${h}: a short drawing is taller than what shows, so it scrolls`);
        }
      }
    }
    assert.ok(shortSeen > 0, 'the table covers a short glass');
  });
});

describe('3. BenchStage draws by those rules', () => {
  it('asks the split with sceneFloor, lays the panels out in sceneFit’s height, and scrolls a short drawing with a ▼ MORE mark', () => {
    assert.match(BS, /const floor = sceneFloor\(h, minScene\);/);
    assert.match(BS, /splitStage\(w, h, ts, keyItems\.length, keyItems, floor\)/);
    assert.match(BS, /const \{ short, full: sceneH \} = sceneFit\(S\.scene\.h, minScene\);/);
    assert.match(BS, /panelHeights\(panels, sceneH, ts\)/);
    assert.doesNotMatch(BS, /panelHeights\(panels, S\.scene\.h/, 'the panels are never laid out in a height under their least heights');
    assert.match(BS, /<ScrollView[\s\S]*?nestedScrollEnabled/);
    assert.match(BS, /▼ MORE/);
    const more = /fontSize: (\d+(?:\.\d+)?) \* ts \}\}>▼ MORE/.exec(BS);
    assert.ok(more && Number(more[1]) >= 9, 'the MORE mark is at least 9 pt');
  });

  it('both page kinds draw their display with BenchStage', () => {
    for (const f of ['pages/BenchLessonPage.tsx', 'pages/CasePage.tsx']) assert.match(read(`${DIR}/${f}`), /<BenchStage /, f);
  });
});

describe('4. the guide’s `drawing` spot covers every panel that has no spot of its own', () => {
  it('drawingAnchorOf: the drawing’s name from the KEY’s name', () => {
    assert.equal(FIT.drawingAnchorOf('ew.08.key'), 'ew.08.drawing');
    assert.equal(FIT.drawingAnchorOf('ew.case.key'), 'ew.case.drawing');
  });

  it('wholeDrawing: true only with several panels, one named `drawing`, and one with no name', () => {
    const D = 'ew.08.drawing';
    assert.equal(FIT.wholeDrawing([D, undefined], D), true, 'a schematic over an unnamed graph');
    assert.equal(FIT.wholeDrawing([D, undefined, 'ew.08.cards'], D), true);
    assert.equal(FIT.wholeDrawing([D], D), false, 'one panel is already the whole drawing');
    assert.equal(FIT.wholeDrawing([D, 'ew.08.scope'], D), false, 'every panel has its own name');
    assert.equal(FIT.wholeDrawing([undefined, undefined], D), false, 'no panel carries the name');
  });

  it('BenchStage wraps the drawing in that spot and does not name the same spot twice', () => {
    assert.match(BS, /const whole = wholeDrawing\(panels\.map\(\(p\) => p\.anchor\), drawingAnchor\);/);
    assert.match(BS, /<WholeAnchor id=\{whole \? drawingAnchor : null\} w=\{w\} h=\{S\.scene\.h\}>/);
    assert.match(BS, /p\.anchor && !\(whole && p\.anchor === drawingAnchor\) \?/);
  });
});
