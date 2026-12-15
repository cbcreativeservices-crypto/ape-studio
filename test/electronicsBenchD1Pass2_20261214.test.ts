/**
 * Electronics Workbench lab — BENCH-D1, PASS 2 (TAG BENCHD1, 2026-12-14): the drawing half, the guides and the
 * "explain this screen" pages of Lessons 13, 14 and 15.
 *
 *   1. every schematic, in every setting: sheetProblems is empty, and no label clashes at 338 and 353 wide (the real
 *      phone panels, PG.NARROW_PANEL_W and PG.PHONE_PANEL_W) × 150 / 200 / 280, 800 × 500 (text scale 1.6), and
 *      from each view's proved least height (benches/lessonNNLayout.ts) up to 300; every view fits whole at 338 × 255
 *      and 353 × 255 with its plot or screen at least 70 dp tall (EW_WIDTH_RULING 2026-12-15);
 *   2. every graph and scope, with this lesson's own content, lays out with no clash at 338 and 353 wide from the panels
 *      kit's least height up (and at 800 wide, text scale 1.6); no trace leaves the glass except Lesson 14's dashed
 *      ASKS trace when the ask passes the screen (owner ruling 3: the ASKS PK readout carries the number, and no
 *      caption says the dashed trace shows it);
 *   3. the KEY's marks are the drawing's own marks (each graph / scope ink and dash against its KEY row);
 *   4. the bench .tsx files only DRAW: no `Math.`, no engine import, no number formatting; every anchor the guide
 *      names on the drawing is the panel's `ewAnchor(…, 'drawing')`;
 *   5. the guides: the shared guide checks, every anchor is a real spot, every rule names a reported setting, every
 *      on-screen name a step uses is on the page, kept rules count;
 *   6. THE WALK, both ways (rule 69): from START each step's DO turns it DONE exactly then, and every number its
 *      NOTICE quotes is on the screen; with a kept setting left wrong, its hint shows and the step never counts;
 *   7. the "explain this screen" pages: caps and counts, and every TRY THIS number is the model's.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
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

type AnyRec = Record<string, any>;
const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const DIR = 'src/screens/lab/electronics';
const EW = '../src/screens/lab/electronics/';

const BT = await import(`${EW}bench/benchTypes.ts`);
const SG = await import(`${EW}art/schematic/geometry.ts`);
const { sheetProblems } = await import(`${EW}art/schematic/sheet.ts`);
const PG = await import(`${EW}art/panels/geometry.ts`);
const { buildEwWalk, ewAnchorFor } = await import(`${EW}pages/ewWalk.ts`);
const { EW_END_NEXT, EW_FREE_PLAY } = await import(`${EW}pages/electronicsGuides.ts`);
const { finishGuide } = await import('../src/screens/lab/kit/guideFinish.ts');
const { leafHolds, createDoneCheck, ruleLeaves } = await import('../src/features/lab/walkthrough/evaluate.ts');
const { guideProblems, quotedNames, capsNames } = await import('./support/guideChecks.ts');

const LESSONS: Record<string, AnyRec> = {
  '13': (await import(`${EW}data/lesson13.ts`)).LESSON_13,
  '14': (await import(`${EW}data/lesson14.ts`)).LESSON_14,
  '15': (await import(`${EW}data/lesson15.ts`)).LESSON_15,
};
const MODELS: Record<string, AnyRec> = {
  '13': await import(`${EW}benches/lesson13Model.ts`),
  '14': await import(`${EW}benches/lesson14Model.ts`),
  '15': await import(`${EW}benches/lesson15Model.ts`),
};
const LAYOUTS: Record<string, AnyRec> = {
  '13': await import(`${EW}benches/lesson13Layout.ts`),
  '14': await import(`${EW}benches/lesson14Layout.ts`),
  '15': await import(`${EW}benches/lesson15Layout.ts`),
};
const GUIDES: Record<string, AnyRec> = {
  '13': (await import(`${EW}pages/guides/guide13.ts`)).GUIDE_13,
  '14': (await import(`${EW}pages/guides/guide14.ts`)).GUIDE_14,
  '15': (await import(`${EW}pages/guides/guide15.ts`)).GUIDE_15,
};
const NUMS = ['13', '14', '15'] as const;

const controlsOf = (n: string): AnyRec[] => MODELS[n][`CONTROLS_${n}`];
const startOf = (n: string): AnyRec => MODELS[n][`START_${n}`];
const modelOf = (n: string) => MODELS[n][`model${n}`] as (v: AnyRec) => AnyRec;
const anchorsOf = (n: string): readonly string[] => MODELS[n][`ANCHORS_${n}`];
/** Every combination of every control's options. */
const combos = (n: string): AnyRec[] => controlsOf(n).reduce((acc: AnyRec[], c: AnyRec) => acc.flatMap((v) => c.options.map((o: AnyRec) => ({ ...v, [c.id]: o.id }))), [{}]);
const show = (v: AnyRec) => JSON.stringify(Object.entries(v).sort());

/** The page's lock rule (pages/BenchLessonPage.tsx lockReason, pinned below against its source). */
function lockReason(c: AnyRec, v: AnyRec): string | undefined {
  if (c.circuit && BT.isPowered(v)) return BT.POWER_LOCK_REASON;
  return c.lockedWhen?.(v) ?? undefined;
}

/** The view a lesson's model gives, with the drawing panel's height shared out (the layout files). */
const viewKey = (n: string, sc: AnyRec): string => (n === '14' ? (sc.refusalGraph ? 'refused' : 'scope') : sc.view);
const sheetMin = (n: string, sc: AnyRec): number => {
  const L = LAYOUTS[n];
  if (n === '13') return L.drawingMins13(sc.view).sheetMin;
  if (n === '14') return L.drawingMins14(!!sc.refusalGraph).sheetMin;
  return L.drawingMins15(sc.view).sheetMin;
};

/** One distinct scene per drawn sheet (settings that draw the same sheet are proved once). */
function distinctSheets(n: string): { v: AnyRec; sc: AnyRec }[] {
  const seen = new Map<string, { v: AnyRec; sc: AnyRec }>();
  for (const v of combos(n)) {
    const sc = modelOf(n)(v).scene;
    const k = `${viewKey(n, sc)}|${JSON.stringify(sc.sheet)}`;
    if (!seen.has(k)) seen.set(k, { v, sc });
  }
  return [...seen.values()];
}

const endY = (c: AnyRec, x: AnyRec): number | undefined => {
  for (let i = c.points.length - 1; i >= 0; i--) {
    const p = c.points[i];
    if (Number.isFinite(p.x) && Number.isFinite(p.y) && p.x >= x.min && p.x <= x.max) return p.y;
  }
  return undefined;
};
/** The GraphPanel's own layout call (art/panels/GraphPanel.tsx), with this lesson's content. */
const graphL = (g: AnyRec, w: number, h: number, ts: number) => PG.graphLayout(w, h, ts, { x: g.x, y: g.y }, { title: g.title, curves: g.curves.map((c: AnyRec) => ({ label: c.label, endY: endY(c, g.x), ink: c.ink })) });
/** The ScopePanel's own layout call (art/panels/ScopePanel.tsx), with this lesson's content. */
const scopeL = (s: AnyRec, w: number, h: number, ts: number) =>
  PG.scopeLayout(w, h, ts, {
    traces: s.traces.map((t: AnyRec) => {
      const e = PG.traceExtent(t.samples, t.voltsPerDiv, t.zeroDiv);
      return { label: t.label, scale: PG.voltsPerDivText(t.voltsPerDiv), zeroDiv: t.zeroDiv, endDiv: e.endDiv, offTop: e.offTop, offBottom: e.offBottom, ink: t.ink };
    }),
    timeBase: PG.timePerDivText(s.timePerDiv),
    caption: s.caption,
    note: s.note,
    trigger: null,
  });
/** The panels of a scene, as the bench draws them. */
function panelsOf(sc: AnyRec): { kind: 'graph' | 'scope'; content: AnyRec }[] {
  const out: { kind: 'graph' | 'scope'; content: AnyRec }[] = [];
  if (sc.graph) out.push({ kind: 'graph', content: sc.graph });
  if (sc.refusalGraph) out.push({ kind: 'graph', content: sc.refusalGraph });
  if (sc.scopePanel) out.push({ kind: 'scope', content: sc.scopePanel });
  return out;
}

/** The two real phone panels (EW_WIDTH_RULING 2026-12-15): 338 wide on a 360 dp phone, 353 on a 375 dp phone. */
const PHONE_WS: number[] = [PG.NARROW_PANEL_W, PG.PHONE_PANEL_W];
/** The drawing's share of a phone's glass (BenchStage: at least 70 % of about 365 dp). */
const PHONE_DRAWING_H = 255;
/** The least plot or screen height under the schematic at 338 × 255 and 353 × 255 (the coordinator, 2026-12-15). */
const LEAST_PLOT_H = 70;

/** The drawing panel's split, as the bench .tsx draws it. */
function split(n: string, sc: AnyRec, h: number, ts = 1): { sheet: number; lower: number } {
  const L = LAYOUTS[n];
  if (n === '13') { const r = L.drawingHeights13(sc.view, h, ts); return { sheet: r.sheet, lower: r.graph }; }
  if (n === '14') { const r = L.drawingHeights14(!!sc.refusalGraph, h, ts); return { sheet: r.sheet, lower: r.lower }; }
  const r = L.drawingHeights15(sc.view, h, ts);
  return { sheet: r.sheet, lower: r.scope };
}
const minHOf = (n: string, sc: AnyRec): number => {
  const L = LAYOUTS[n];
  if (n === '13') return L.drawingMins13(sc.view).minH;
  if (n === '14') return L.drawingMins14(!!sc.refusalGraph).minH;
  return L.drawingMins15(sc.view).minH;
};

describe('1. every schematic, in every setting, lays out clean', () => {
  for (const n of NUMS) {
    it(`Lesson ${n}: sheetProblems [] and no label clash at 338 and 353 wide × 150 / 200 / 280, and 800 × 500 (ts 1.6)`, () => {
      const all = distinctSheets(n);
      assert.ok(all.length >= 2);
      for (const { v, sc } of all) {
        assert.deepEqual(sheetProblems(sc.sheet), [], `L${n} ${show(v)}`);
        const sizes: number[][] = [...PHONE_WS.flatMap((w) => [150, 200, 280].map((h) => [w, h, 1])), [800, 500, 1.6]];
        for (const [w, h, ts] of sizes) {
          assert.deepEqual(SG.labelClashes(SG.layoutSheet(sc.sheet, w, h, ts)), [], `L${n} ${show(v)} at ${w} × ${h} ts ${ts}`);
        }
      }
    });
    it(`Lesson ${n}: no label clash at 338 and 353 wide from the view's proved least height up to 300 (lesson${n}Layout.ts)`, () => {
      for (const { v, sc } of distinctSheets(n)) {
        const min = sheetMin(n, sc);
        for (const w of PHONE_WS) {
          for (let h = min; h <= 300; h += 2) assert.deepEqual(SG.labelClashes(SG.layoutSheet(sc.sheet, w, h, 1)), [], `L${n} ${show(v)} at ${w} × ${h}`);
        }
      }
    });
    it(`Lesson ${n}: each least height is TRUE: 4 dp less clashes in some setting of the view at 338 or 353 wide`, () => {
      const byMin = new Map<number, AnyRec[]>();
      for (const { sc } of distinctSheets(n)) {
        const m = sheetMin(n, sc);
        byMin.set(m, [...(byMin.get(m) ?? []), sc]);
      }
      for (const [m, scs] of byMin) {
        assert.ok(
          scs.some((sc) => PHONE_WS.some((w) => SG.labelClashes(SG.layoutSheet(sc.sheet, w, m - 4, 1)).length > 0)),
          `L${n}: a least height of ${m} is more than the sheets need`,
        );
      }
    });
  }
  it('the drawing panel: least heights add up; the schematic gets its least height plus a little, the graph or scope the rest', () => {
    const g = PG.minHeight('graph');
    const s = PG.minHeight('scope');
    assert.equal(LAYOUTS['13'].drawingMins13('amplifier').minH, LAYOUTS['13'].SHEET_MIN_H_13_AMP + g);
    assert.equal(LAYOUTS['14'].drawingMins14(false).minH, LAYOUTS['14'].SHEET_MIN_H_14.scope + s);
    assert.equal(LAYOUTS['14'].drawingMins14(true).minH, LAYOUTS['14'].SHEET_MIN_H_14.refused + g);
    for (const view of ['summing', 'differential']) assert.equal(LAYOUTS['15'].drawingMins15(view).minH, LAYOUTS['15'].SHEET_MIN_H_15[view] + s);
    const mins = [LAYOUTS['13'].drawingMins13('amplifier'), LAYOUTS['13'].drawingMins13('switch'), LAYOUTS['14'].drawingMins14(false), LAYOUTS['14'].drawingMins14(true), ...['summing', 'differential', 'loading'].map((x) => LAYOUTS['15'].drawingMins15(x))];
    for (const m of mins) assert.ok(m.minH <= PHONE_DRAWING_H, `a drawing needs ${m.minH}, more than a phone's ${PHONE_DRAWING_H}`);
    // at the panel's least height each canvas gets exactly its own least height
    const h13 = LAYOUTS['13'].drawingHeights13('amplifier', LAYOUTS['13'].drawingMins13('amplifier').minH);
    assert.ok(Math.abs(h13.sheet - LAYOUTS['13'].SHEET_MIN_H_13_AMP) < 1e-9 && Math.abs(h13.graph - g) < 1e-9);
    // above it, the graph or scope takes most of the spare height
    const d = LAYOUTS['14'].drawingMins14(false);
    const h14 = LAYOUTS['14'].drawingHeights14(false, d.minH + 100);
    assert.ok(h14.lower - s > h14.sheet - d.sheetMin, 'the scope gets most of the spare height');
    // a view with no graph or scope gives the schematic the whole panel
    assert.equal(LAYOUTS['13'].drawingHeights13('switch', 255).sheet, 255);
    assert.equal(LAYOUTS['15'].drawingHeights15('loading', 255).sheet, 255);
  });
  for (const n of NUMS) {
    it(`Lesson ${n}: every view fits whole at 338 × 255 and 353 × 255, the plot or screen at least ${LEAST_PLOT_H} dp tall, and at 800 × 500 (ts 1.6)`, () => {
      for (const v of combos(n)) {
        const sc = modelOf(n)(v).scene;
        const sizes: number[][] = [...PHONE_WS.map((w) => [w, Math.max(PHONE_DRAWING_H, minHOf(n, sc)), 1]), [800, 500, 1.6]];
        for (const [w, h, ts] of sizes) {
          const at = `L${n} ${show(v)} at ${w} × ${h} ts ${ts}`;
          const sp = split(n, sc, h, ts);
          assert.ok(sp.sheet >= sheetMin(n, sc) * ts - 1e-9, `${at}: the schematic under its least height`);
          assert.deepEqual(SG.labelClashes(SG.layoutSheet(sc.sheet, w, sp.sheet, ts)), [], `${at}: schematic`);
          for (const p of panelsOf(sc)) {
            const L = p.kind === 'graph' ? graphL(p.content, w, sp.lower, ts) : scopeL(p.content, w, sp.lower, ts);
            assert.deepEqual(PG.labelClashes(L), [], `${at}: ${p.kind}`);
            if (ts === 1) {
              const plotH = p.kind === 'graph' ? L.plot.h : L.grat.h;
              assert.ok(plotH >= LEAST_PLOT_H, `${at}: the ${p.kind}'s plot is ${plotH.toFixed(1)} dp tall`);
            }
          }
          if (!panelsOf(sc).length) assert.equal(sp.lower, 0);
        }
      }
    });
  }
});

describe('2. every graph and scope, with this lesson’s content', () => {
  for (const n of NUMS) {
    it(`Lesson ${n}: no label clash at 338 and 353 wide from the kit's least height up to 300, and at 800 × 300 (ts 1.6)`, () => {
      let count = 0;
      for (const v of combos(n)) {
        for (const p of panelsOf(modelOf(n)(v).scene)) {
          count++;
          const lay = p.kind === 'graph' ? graphL : scopeL;
          for (const w of PHONE_WS) {
            for (let h = PG.minHeight(p.kind); h <= 300; h += 6) assert.deepEqual(PG.labelClashes(lay(p.content, w, h, 1)), [], `L${n} ${show(v)} ${p.kind} at ${w} × ${h}`);
          }
          assert.deepEqual(PG.labelClashes(lay(p.content, 800, 300, 1.6)), [], `L${n} ${show(v)} ${p.kind} at 800 × 300 ts 1.6`);
          if (p.kind === 'graph') assert.ok(p.content.curves.length >= 1 && p.content.curves.length <= 3);
          else assert.ok(p.content.traces.length >= 1 && p.content.traces.length <= 3);
        }
      }
      assert.ok(count > 0);
    });
  }
  it('Lesson 13: AMPLIFIER draws VC, V RC and the two limits (one dashed curve) on the graph; SWITCH draws no graph', () => {
    for (const v of combos('13')) {
      const sc = modelOf('13')(v).scene;
      if (sc.view === 'switch') {
        assert.equal(sc.graph, undefined);
        continue;
      }
      // FX5 (EX-D-005, CG-3-022): V RC, the collector current × 1 kΩ, is drawn beside VC; the panel holds 3 curves,
      // so the 5 V top and the 200 mV floor are one dashed curve.
      assert.deepEqual(
        sc.graph.curves.map((c: AnyRec) => [c.label, c.ink, !!c.dashed]),
        [
          ['VC', 'a', false],
          ['V RC', 'b', false],
          ['TOP 5 V, FLOOR 200 mV', 'c', true],
        ],
      );
      for (const c of sc.graph.curves.slice(0, 2)) for (const p of c.points) assert.ok(p.y >= sc.graph.y.min && p.y <= sc.graph.y.max, `L13 ${show(v)}: ${c.label} leaves the graph`);
      assert.deepEqual(sc.graph.curves[0].points.map((p: AnyRec) => p.y), [...sc.trace.volts]);
    }
  });
  it('Lesson 14 (ruling 3): IN and OUT never leave the glass; the dashed ASKS leaves it only when ASKS PK passes the screen, and no caption says the dashed trace shows it', () => {
    const offs: string[] = [];
    for (const v of combos('14')) {
      const m = modelOf('14')(v);
      const s = m.scene.scopePanel;
      if (!s) {
        assert.ok(m.refused && m.scene.refusalGraph, `L14 ${show(v)}: a scope or the refusal graph`);
        continue;
      }
      for (const t of s.traces) {
        const e = PG.traceExtent(t.samples, t.voltsPerDiv, t.zeroDiv);
        if (t.id !== 'asks') assert.ok(!e.offTop && !e.offBottom, `L14 ${show(v)}: ${t.label} leaves the glass`);
        else if (e.offTop || e.offBottom) {
          const asks = m.bezel.find((b: AnyRec) => b.k === 'ASKS PK');
          assert.ok(asks, `L14 ${show(v)}: the readout carries the ask`);
          assert.ok(Math.max(...t.samples.map((x: number) => Math.abs(x))) > (8 * 2) / 2, `L14 ${show(v)}: off screen only past ±8 V`);
          offs.push(`${asks.v}`);
        }
      }
    }
    assert.deepEqual([...new Set(offs)].sort(), ['12 V', '9 V']);
    const sim = LESSONS['14'].interaction;
    for (const st of sim.states) assert.doesNotMatch(st.caption, /dashed trace (shows|reaches)/i, `${st.id}: a caption says the dashed trace shows a height`);
  });
  it('Lesson 14: the refusal graph draws INPUT 500 mV inside the rails and INPUT 3 V past both', () => {
    const m = modelOf('14')({ ...startOf('14'), circuit: 'single_supply', input: '3_v' });
    const g = m.scene.refusalGraph;
    assert.deepEqual(
      g.curves.map((c: AnyRec) => [c.label, c.ink, !!c.dashed]),
      [
        ['INPUT 500 mV', 'a', false],
        ['INPUT 3 V', 'a', true],
        ['RAILS 0 V, 5 V', 'b', false],
      ],
    );
    const ys = (i: number) => g.curves[i].points.map((p: AnyRec) => p.y);
    assert.ok(Math.abs(Math.min(...ys(0)) - 2) < 1e-9 && Math.abs(Math.max(...ys(0)) - 3) < 1e-9);
    assert.ok(Math.abs(Math.min(...ys(1)) + 0.5) < 1e-9 && Math.abs(Math.max(...ys(1)) - 5.5) < 1e-9);
    for (const y of [...ys(0), ...ys(1)]) assert.ok(y > g.y.min && y < g.y.max, 'both inputs stay inside the graph');
    // the rails: two straight lines at 0 V and 5 V; the turn between them lies wholly right of the plot
    const inX = g.curves[2].points.filter((p: AnyRec) => p.x >= g.x.min && p.x <= g.x.max);
    assert.deepEqual([...new Set(inX.map((p: AnyRec) => p.y))].sort(), [0, 5]);
    for (const p of g.curves[2].points) if (p.x > g.x.max) assert.ok(p.x > g.x.max * 1.5);
  });
  it('Lesson 15: every trace stays on the glass; LOADING has no scope; POWER OFF draws flat traces', () => {
    for (const v of combos('15')) {
      const sc = modelOf('15')(v).scene;
      if (sc.view === 'loading') {
        assert.equal(sc.scopePanel, null);
        continue;
      }
      for (const t of sc.scopePanel.traces) {
        const e = PG.traceExtent(t.samples, t.voltsPerDiv, t.zeroDiv);
        assert.ok(!e.offTop && !e.offBottom, `L15 ${show(v)}: ${t.label} leaves the glass`);
        if (v.power === 'off') assert.ok(t.samples.every((x: number) => x === 0));
      }
    }
  });
});

describe('2b. every bezel value fits whole at 338 wide (EW_WIDTH_RULING 2026-12-15)', () => {
  /** BezelReadouts' own measure: Share Tech Mono at 0.6 em, the value at 13.5 pt and the sub line at 11 pt, in a cell
   *  16 px of padding and 1 px of border narrower than its share, 1.2 px to spare. On a 360 dp phone the strip is the
   *  338 wide panel less its frame: 320 px, about 64 px a cell with five cells. A value must fit WHOLE at its own size. */
  const STRIP = PG.NARROW_PANEL_W - 18;
  const fitsCell = (text: string, size: number, cellW: number) => [...text].length * size * 0.6 <= cellW - 17 - 1.2;
  for (const n of NUMS) {
    it(`Lesson ${n}: every bezel value and sub line the model can show fits whole in its cell`, () => {
      for (const v of combos(n)) {
        const bz = modelOf(n)(v).bezel;
        assert.ok(bz.length <= 5);
        const total = bz.reduce((a: number, b: AnyRec) => a + (b.flex ?? 1), 0);
        for (const b of bz) {
          const cellW = (STRIP * (b.flex ?? 1)) / total;
          assert.ok(fitsCell(b.v, 13.5, cellW), `L${n} ${b.k} "${b.v}" in ${cellW.toFixed(1)} px (${show(v)})`);
          if (b.sub) assert.ok(fitsCell(b.sub, 11, cellW), `L${n} ${b.k} sub "${b.sub}" in ${cellW.toFixed(1)} px (${show(v)})`);
        }
      }
    });
  }
});

describe('3. the KEY’s marks are the drawing’s own marks', () => {
  const cells = (n: string): string[] => {
    const src = read(`${DIR}/benches/lesson${n}.tsx`);
    const m = new RegExp(`const KEY_CELLS_${n}: readonly KeyCell\\[\\] = \\[\\n([\\s\\S]*?)\\n\\];`).exec(src);
    assert.ok(m, `L${n}: KEY_CELLS_${n}`);
    return m![1].split('\n').map((l) => l.trim().replace(/,$/, ''));
  };
  const swatchOf = (kind: 'trace' | 'curve', ink: string, dashed: boolean) => `panelSwatch('${kind}_${ink}'${dashed ? ', { dashed: true }' : ''})`;
  for (const n of NUMS) {
    it(`Lesson ${n}: one cell per KEY line`, () => assert.equal(cells(n).length, LESSONS[n].figure.key.length));
  }
  it('Lesson 13: the solid VC curve, the solid V RC curve and the dashed limit lines', () => {
    const g = modelOf('13')({ ...startOf('13'), power: 'on' }).scene.graph;
    const c = cells('13');
    assert.equal(c[11], swatchOf('curve', g.curves[0].ink, !!g.curves[0].dashed));
    assert.equal(c[12], swatchOf('curve', g.curves[1].ink, !!g.curves[1].dashed));
    assert.equal(c[13], swatchOf('curve', g.curves[2].ink, !!g.curves[2].dashed));
    assert.deepEqual(c.slice(0, 11), [
      "keySwatch('npn')",
      "keySwatch('npn')",
      "keySwatch('terminal')",
      "keySwatch('mosfet_n')",
      "keySwatch('resistor')",
      "keySwatch('terminal')",
      "keySwatch('reference')",
      "keySwatch('led')",
      "keySwatch('resistor')",
      "keySwatch('current_arrow')",
      "keySwatch('wire_live')",
    ]);
  });
  it('Lesson 14: IN, the dashed ASKS, OUT, and the refusal graph’s dashed curve', () => {
    const s = modelOf('14')({ ...startOf('14'), power: 'on' }).scene.scopePanel;
    const c = cells('14');
    const tr = (id: string) => s.traces.find((t: AnyRec) => t.id === id);
    // FX5: MID, C and RB (EX-D-006 / CG-3-025) and the glowing wire (CG-3-021) come before the traces; the 0 V flags
    // line (CG-3-026) after them.
    assert.equal(c[9], swatchOf('trace', tr('in').ink, !!tr('in').dashed));
    assert.equal(c[10], swatchOf('trace', tr('asks').ink, !!tr('asks').dashed));
    assert.equal(c[11], swatchOf('trace', tr('out').ink, !!tr('out').dashed));
    assert.equal(c[12], "panelSwatch('zero_marker')");
    const g = modelOf('14')({ ...startOf('14'), circuit: 'single_supply', input: '3_v' }).scene.refusalGraph;
    const asked = g.curves.find((x: AnyRec) => x.id === 'asked');
    assert.equal(c[13], swatchOf('curve', asked.ink, !!asked.dashed));
    assert.match(LESSONS['14'].figure.key[13], /^Dashed curve/);
  });
  it('Lesson 15: schematic marks, then (FX5, CG-3-030) the scope’s traces and its 0 V flags', () => {
    const c = cells('15');
    assert.deepEqual(
      c.filter((x) => !/^keySwatch\('/.test(x)),
      ["panelSwatch('trace_a')", "panelSwatch('zero_marker')"],
    );
    assert.equal(c.indexOf("panelSwatch('trace_a')"), 12);
    assert.match(LESSONS['15'].figure.key[12], /^CH1, CH2, CH3/);
    assert.match(LESSONS['15'].figure.key[13], /flags/);
  });
});

describe('4. the bench .tsx files only draw', () => {
  it('the page’s lock rule is the one this test uses', () => {
    const page = read(`${DIR}/pages/BenchLessonPage.tsx`);
    assert.match(page, /if \(c\.circuit && isPowered\(v\)\) return POWER_LOCK_REASON;\n {2}return c\.lockedWhen\?\.\(v\) \?\? undefined;/);
  });
  for (const n of NUMS) {
    it(`Lesson ${n}: no Math., no engine import, no number formatting; the drawing panel carries every anchor`, () => {
      const full = read(`${DIR}/benches/lesson${n}.tsx`);
      const src = full.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
      assert.doesNotMatch(src, /\bMath\./);
      assert.doesNotMatch(src, /from '\.\.\/engine\//);
      assert.doesNotMatch(src, /\bfmt[A-Z]\w*\(|toFixed|toPrecision|toLocaleString|Intl\./);
      assert.doesNotMatch(src, /\bnew Date\b|Number\(|parseFloat|parseInt/);
      for (const a of anchorsOf(n)) assert.match(full, new RegExp(`ewAnchor\\(LESSON_${n}\\.num, '${a}'\\)`), `L${n}: the panel '${a}'`);
      assert.match(src, new RegExp(`export const BENCH_${n}: LessonBench = \\{\\n {2}lesson: LESSON_${n},\\n {2}start: START_${n},\\n {2}controls: CONTROLS_${n},\\n {2}keyCells: KEY_CELLS_${n},`));
      assert.match(src, /return \{ states: m\.states, \.\.\.\(m\.refused \? \{ refused: true \} : null\), bezel: m\.bezel, summary: m\.summary, keyHere: m\.keyHere, panels: \[drawingPanel\(m\.scene\)\] \};/);
    });
  }
});

/* ── the guides ─────────────────────────────────────────────────────────── */
const labelsOf = (n: string): string[] => LESSONS[n].interaction.controls.map((c: AnyRec) => String(c.label));
const bareOf = (n: string) => buildEwWalk(LESSONS[n], GUIDES[n].map);
const walkOf = (n: string) => finishGuide(bareOf(n), GUIDES[n].finish);
const list = (a: unknown): string[] => (a == null ? [] : Array.isArray(a) ? (a as string[]) : [a as string]);
const filesIn = (dir: string): string[] =>
  readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? filesIn(`${dir}/${e.name}`) : /\.tsx?$/.test(e.name) ? [`${dir}/${e.name}`] : []));

describe('5. the guides', () => {
  it('the copied ending lines are electronicsGuides.ts’s, word for word', () => {
    for (const n of NUMS) {
      const src = read(`${DIR}/pages/guides/guide${n}.ts`);
      assert.ok(src.includes(`const END_NEXT = '${EW_END_NEXT}';`), `guide${n}: END_NEXT`);
      assert.ok(src.includes(`const FREE_PLAY = '${EW_FREE_PLAY}';`), `guide${n}: FREE_PLAY`);
    }
  });
  for (const n of NUMS) {
    it(`Lesson ${n}: guideProblems is empty`, () => {
      assert.equal(GUIDES[n].num, Number(n));
      assert.deepEqual(guideProblems(bareOf(n), walkOf(n), GUIDES[n].finish, { labels: labelsOf(n), endNext: EW_END_NEXT }), []);
    });
    it(`Lesson ${n}: the dock map is the dock; every anchor is a key, the readouts, or a named spot of the page`, () => {
      const ids = controlsOf(n).map((c: AnyRec) => c.id);
      const dock = GUIDES[n].map.dock;
      assert.deepEqual(Object.keys(dock).sort(), [...ids].sort());
      for (const id of ids) assert.equal(dock[id], 'keys', `${id}: every control here is a row of keys`);
      for (const t of LESSONS[n].tour) assert.ok(GUIDES[n].map.titles[t.id], `${t.id}: a heading`);
      for (const t of Object.values(GUIDES[n].map.titles) as string[]) assert.match(t, /^[A-Z0-9][A-Z0-9 ,.()&/’-]+$/);
      const w = walkOf(n);
      const all = [
        ...w.tour.flatMap((c: AnyRec) => [...list(c.anchor), ...list(c.tapTargets), ...list(c.introduces)]),
        ...w.steps.flatMap((s: AnyRec) => [...list(s.anchor), ...list(s.noticeAnchor), ...list(s.tapTargets)]),
        ...list(w.introduces),
      ];
      const locals = new Set([...anchorsOf(n), 'key', 'task', 'checks']);
      for (const a of new Set(all)) {
        if (a === 'readouts') continue;
        const k = /^key:(.+)$/.exec(a);
        if (k) {
          assert.ok(ids.includes(k[1]), `${a}: a dock control`);
          continue;
        }
        const m = new RegExp(`^ew\\.${n}\\.(.+)$`).exec(a);
        assert.ok(m && locals.has(m[1]), `${a}: one of ANCHORS_${n} ∪ key, task, checks`);
      }
      for (const s of w.steps) for (const t of list(s.tapTargets)) assert.match(t, /^key:/, `${s.id}: a tap target is a key`);
      assert.equal(ewAnchorFor(Number(n), GUIDES[n].map, `ew.${n}.drawing`), `ew.${n}.drawing`);
    });
    it(`Lesson ${n}: every rule names a setting the page reports; kept rules count`, () => {
      const names = new Set([...controlsOf(n).map((c: AnyRec) => c.id), 'state', 'picks', 'refused']);
      const w = walkOf(n);
      const flat = (r: AnyRec): AnyRec[] => ('all' in r ? r.all.flatMap(flat) : [r]);
      for (const s of w.steps) {
        const rules = [...(s.done ? [s.done] : []), ...(s.keep ?? []).map((k: AnyRec) => k.rule), ...(s.requires ?? []).map((r: AnyRec) => r.rule)];
        for (const leaf of rules.flatMap((r: AnyRec) => ruleLeaves(r))) {
          const name = 'param' in leaf ? leaf.param : 'state' in leaf ? leaf.state : null;
          if (name) assert.ok(names.has(name), `${s.id}: ${name}`);
          if ('param' in leaf && 'eq' in leaf && controlsOf(n).some((c: AnyRec) => c.id === leaf.param)) {
            const c = controlsOf(n).find((x: AnyRec) => x.id === leaf.param);
            assert.ok(c.options.some((o: AnyRec) => o.id === leaf.eq), `${s.id}: ${leaf.param} = ${leaf.eq} is an option`);
          }
        }
        if (s.keep?.length) {
          const own = flat(s.done).map((r) => JSON.stringify(r));
          for (const k of s.keep) for (const r of flat(k.rule)) assert.ok(own.includes(JSON.stringify(r)), `${s.id}: kept ${JSON.stringify(r)} counts`);
        }
      }
    });
    it(`Lesson ${n}: every on-screen name a step tells the student to use is on the page`, () => {
      const withoutGuide = (data: string) => data.replace(/\n  tour: \[[\s\S]*?\n  \],/, '').replace(/\n  walkthrough: \[[\s\S]*?\n  \],/, '');
      const LAB = [...filesIn(DIR), 'src/screens/lab/kit/PagedLab.tsx', 'src/screens/lab/grounding/pages/lessonPartsA.tsx']
        .filter((f) => !/data\/lesson\d\d\.ts$/.test(f) && !/pages\/guides\//.test(f) && !/electronicsGuides\.ts$/.test(f) && !/electronics\/dev\//.test(f))
        .map(read)
        .join('\n');
      const src = `${withoutGuide(read(`${DIR}/data/lesson${n}.ts`))}\n${LAB}`;
      for (const q of quotedNames(walkOf(n))) assert.ok(src.includes(q), `L${n}: “${q}”`);
      for (const c of capsNames(walkOf(n))) assert.ok(src.includes(c), `L${n}: ${c}`);
    });
  }
});

/* ── THE WALK, both ways (rule 69) ──────────────────────────────────────── */
type W = { v: AnyRec; ws: AnyRec; m: AnyRec };
function at(n: string, v: AnyRec, picks = 0): W {
  const m = modelOf(n)(v);
  return { v, m, ws: { ...v, state: m.states[0] ?? '', refused: !!m.refused, picks } };
}
/** A DO through the page: a locked control is not settable (owner ruling 5). */
function apply(n: string, v: AnyRec, target: AnyRec): { v: AnyRec; blocked: boolean } {
  const c = controlsOf(n).find((x: AnyRec) => x.id === target.control);
  assert.ok(c, `no control ${target.control}`);
  if (lockReason(c, v)) return { v, blocked: true };
  return { v: { ...v, [target.control]: target.value }, blocked: false };
}
/** Every unit-bearing number a line quotes ("4.8 mA", "−200 mV", "1 MΩ"). */
const quoted = (t: string): string[] => [...t.matchAll(/(−?\d+(?:\.\d+)?) ?(mV|V|mA|kΩ|MΩ|Ω|kHz|Hz|dB|ms)(?![A-Za-z])/g)].map((m) => `${m[1]} ${m[2]}`);
/** Everything the screen prints: the readouts, and every word of the scene (sheet, panels, labels). */
function onScreen(m: AnyRec): string {
  const words: string[] = [];
  const walkScene = (x: unknown) => {
    if (typeof x === 'string') words.push(x);
    else if (Array.isArray(x)) x.forEach(walkScene);
    else if (x && typeof x === 'object') Object.values(x).forEach(walkScene);
  };
  walkScene(m.scene);
  for (const b of m.bezel) words.push(b.k, b.v, b.sub ?? '');
  return words.join(' | ');
}
const ruleOf = (s: AnyRec) => s.done;
/** A NOTICE may quote a number from the setting it names in full (rule 73), e.g. "where it read −200 mV peak with
 *  PHASE at 0°": the number must be on the screen at that named setting. */
const NAMED_SETTING: Readonly<Record<string, Readonly<Record<string, AnyRec>>>> = {
  'ew.15.phase_180': { '−200 mV': { phase: '0_deg' } },
  'ew.15.power_on': { '50 mV': { buffer: 'out' } },
};
/** Does a rule hold where the student stands now (the engine's own checker, primed there)? */
function holds(rule: AnyRec, ws: AnyRec): boolean {
  const c = createDoneCheck(rule);
  c.prime(ws);
  return c.update(ws);
}

describe('6. THE WALK, both ways', () => {
  for (const n of NUMS) {
    it(`Lesson ${n}: from START, each DO turns its step DONE exactly then, and its NOTICE's numbers are on the screen`, () => {
      const w = walkOf(n);
      const L = LESSONS[n];
      let v = { ...startOf(n) };
      for (const [i, s] of w.steps.entries()) {
        const step = L.walkthrough[i];
        const rule = ruleOf(s);
        assert.ok(rule, `${s.id}: a done rule`);
        const before = at(n, v);
        assert.equal(holds(rule, before.ws), false, `${s.id}: DONE before its DO`);
        const r = apply(n, v, step.target);
        assert.equal(r.blocked, false, `${s.id}: the DO's control is locked on the guided path`);
        v = r.v;
        const after = at(n, v, 1);
        assert.equal(holds(rule, after.ws), true, `${s.id}: not DONE after its DO (${show(v)})`);
        for (const k of s.keep ?? []) assert.ok(leafHolds(k.rule, after.ws), `${s.id}: a kept setting is wrong on the guided path`);
        const screen = onScreen(after.m);
        for (const q of quoted(step.notice)) {
          const named = NAMED_SETTING[s.id]?.[q];
          if (named) {
            assert.ok(step.notice.length > 0 && !screen.includes(q), `${s.id}: ${q} is on the screen now: drop the NAMED_SETTING entry`);
            assert.ok(onScreen(at(n, { ...v, ...named }).m).includes(q), `${s.id}: ${q} is not on the screen at ${show(named)}`);
          } else assert.ok(screen.includes(q), `${s.id}: NOTICE quotes ${q}, not on the screen (${show(v)})`);
        }
      }
    });
    it(`Lesson ${n}: NEXT with settings left wrong: each kept setting's hint shows and the step never counts`, () => {
      const w = walkOf(n);
      const L = LESSONS[n];
      // the guided path's state after each DO
      let v = { ...startOf(n) };
      const afterEach: AnyRec[] = [];
      for (const step of L.walkthrough) {
        v = apply(n, v, step.target).v;
        afterEach.push(v);
      }
      for (const [i, s] of w.steps.entries()) {
        const rule = ruleOf(s);
        for (const k of s.keep ?? []) {
          const leaf = k.rule;
          const c = controlsOf(n).find((x: AnyRec) => x.id === leaf.param);
          for (const o of c.options.filter((x: AnyRec) => x.id !== leaf.eq)) {
            const wrong = at(n, { ...afterEach[i], [leaf.param]: o.id }, 1);
            assert.equal(leafHolds(leaf, wrong.ws), false, `${s.id}: ${leaf.param} = ${o.id} reads as kept`);
            assert.match(k.hint, /^First, /);
            assert.equal(holds(rule, wrong.ws), false, `${s.id}: counts with ${leaf.param} = ${o.id}`);
          }
        }
        // skipped ahead: from START, only this step's DO (when the page lets it be done)
        const r = apply(n, { ...startOf(n) }, L.walkthrough[i].target);
        const skip = at(n, r.v, 1);
        const keptOk = (s.keep ?? []).every((k: AnyRec) => leafHolds(k.rule, skip.ws));
        if (!r.blocked) assert.equal(holds(rule, skip.ws), keptOk && leafHolds({ param: L.walkthrough[i].target.control, eq: L.walkthrough[i].target.value }, skip.ws), `${s.id}: skipped ahead`);
      }
    });
  }
});

/* ── the "explain this screen" pages ───────────────────────────────────── */
describe('7. the "explain this screen" pages', () => {
  const words = (t: string) => t.trim().split(/\s+/).length;
  for (const n of NUMS) {
    it(`Lesson ${n}: intro within the word caps, five sections of 2 to 5 lines, no banned wording`, () => {
      const g = GUIDES[n].screen;
      assert.ok(words(g.intro.learning) <= 30, `learning: ${words(g.intro.learning)} words`);
      assert.ok(words(g.intro.start) <= 40, `start: ${words(g.intro.start)} words`);
      for (const k of ['seeing', 'control', 'changes', 'teaches', 'tryThis']) assert.ok(g[k].length >= 2 && g[k].length <= 5, `${k}: ${g[k].length} lines`);
      const all = JSON.stringify(g);
      assert.doesNotMatch(all, /[→←↑↓▸►]/);
      assert.doesNotMatch(all, /\brecommend|--| - /i);
      assert.doesNotMatch(all, /\b(is|are|it’s|looks|seems|stays|remains|completely|perfectly|totally) safe\b/i);
      assert.doesNotMatch(all, / {2,}|\s[,.;:]|\.\./);
      for (const c of [...new Set((all.match(/\b[A-Z][A-Z0-9]{2,}(?:[ -][A-Z][A-Z0-9]+)*\b/g) ?? []) as string[])]) {
        const src = `${read(`${DIR}/data/lesson${n}.ts`)}\n${read(`${DIR}/benches/lesson${n}Model.ts`)}`;
        assert.ok(src.includes(c), `L${n}: ${c} is not on the page`);
      }
    });
  }
  const bez = (n: string, v: AnyRec): Record<string, string> => Object.fromEntries(modelOf(n)({ ...startOf(n), ...v }).bezel.map((b: AnyRec) => [b.k, b.v]));
  it('Lesson 13: TRY THIS and the intro numbers are the model’s', () => {
    // FX5 (CG-3-018): IB (the base current, IC ÷ 100 in this model) joins the readouts; with a signal IB SWING takes
    // IC REST's place (four cells fit at 338 wide; the CURRENT key shows the resting collector current).
    assert.deepEqual(bez('13', { power: 'on' }), { IC: '0 mA', VC: '5 V', 'V RC': '0 V', IB: '0 mA' });
    assert.deepEqual(bez('13', { power: 'on', current: '2_5_ma' }), { IC: '2.5 mA', VC: '2.5 V', 'V RC': '2.5 V', IB: '25 µA' });
    assert.deepEqual(bez('13', { power: 'on', current: '2_5_ma', signal: 'small' }), { 'VC REST': '2.5 V', HIGH: '3.5 V', LOW: '1.5 V', 'IB SWING': '10 µA' });
    assert.deepEqual(bez('13', { power: 'on', current: '2_5_ma', signal: 'large' }), { 'VC REST': '2.5 V', HIGH: '4.5 V', LOW: '500 mV', 'IB SWING': '20 µA' });
    assert.deepEqual(bez('13', { power: 'on', current: '4_8_ma', signal: 'large' }), { 'VC REST': '200 mV', HIGH: '2.2 V', LOW: '200 mV', 'IB SWING': '20 µA' });
    assert.deepEqual(bez('13', { power: 'on', current: '0_ma', signal: 'small' }), { 'VC REST': '5 V', HIGH: '5 V', LOW: '4 V', 'IB PEAK': '10 µA' });
    assert.equal(bez('13', { power: 'on', current: '2_5_ma' }).VC, '2.5 V');
    assert.equal(bez('13', { power: 'on', current: '4_8_ma' }).VC, '200 mV');
    const sw = modelOf('13')({ ...startOf('13'), power: 'on', view: 'switch', gate: '5_v' });
    assert.equal(sw.scene.ledLit, true);
    const t = GUIDES['13'].screen.tryThis.join(' ');
    for (const q of ['500 mV', '4.5 V', '200 mV', '2.2 V', '5 V', '4 V', '2.5 mA', '4.8 mA', '0 mA']) assert.ok(t.includes(q), q);
  });
  it('Lesson 14: TRY THIS and the intro numbers are the model’s', () => {
    assert.deepEqual(bez('14', { power: 'on' }), { 'IN PK': '500 mV', GAIN: '2', 'ASKS PK': '1 V', 'OUT PK': '1 V' });
    const clip = modelOf('14')({ ...startOf('14'), power: 'on', input: '3_v' });
    assert.equal(clip.scene.scope.labels.outHigh, '4 V');
    assert.deepEqual(bez('14', { power: 'on', circuit: 'inverting', rf: '20k' }), { 'IN PK': '500 mV', GAIN: '−2', 'ASKS PK': '1 V', 'OUT PK': '1 V' });
    assert.equal(modelOf('14')({ ...startOf('14'), power: 'on', circuit: 'inverting', rf: '20k' }).scene.scope.inverted, true);
    const big = modelOf('14')({ ...startOf('14'), power: 'on', rf: '30k', input: '3_v' });
    assert.deepEqual(Object.fromEntries(big.bezel.map((b: AnyRec) => [b.k, b.v])), { 'IN PK': '3 V', GAIN: '4', 'ASKS PK': '12 V', 'OUT PK': '4 V' });
    assert.deepEqual([big.scene.scope.labels.outHigh, big.scene.scope.labels.outLow], ['4 V', '−4 V']);
    const single = modelOf('14')({ ...startOf('14'), power: 'on', circuit: 'single_supply', rf: '20k' });
    assert.deepEqual([single.scene.scope.labels.outLow, single.scene.scope.labels.outHigh, single.scene.reference.voltsLabel], ['1 V', '4 V', '2.5 V']);
  });
  it('Lesson 15: TRY THIS and the intro numbers are the model’s', () => {
    assert.equal(bez('15', {})['OUT PK'], '−200 mV');
    assert.equal(bez('15', { phase: '180_deg' })['OUT PK'], '0 V');
    assert.deepEqual(bez('15', { sources: 'different' }), { 'IN 1 PK': '100 mV', 'IN 2 PK': '100 mV', 'OUT RMS': '100 mV', 'IN STEP': '141.4 mV' });
    assert.deepEqual(bez('15', { view: 'differential', noise: 'plus_200_mv' }), { HOT: '300 mV', COLD: '100 mV', NOISE: '200 mV', OUT: '200 mV' });
    assert.deepEqual(bez('15', { view: 'loading' }), { PICKUP: '100 mV', INPUT: '50 mV', LEVEL: '−6.02 dB' });
    assert.deepEqual(bez('15', { view: 'loading', buffer: 'in' }), { PICKUP: '100 mV', 'BUF IN': '99.01 mV', INPUT: '99.01 mV', LEVEL: '−0.09 dB' });
  });
});
