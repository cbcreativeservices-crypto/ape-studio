/**
 * Electronics Workbench lab, bench group C1 (Lessons 8, 9, 10), PASS 2: the drawing half, the guide and the
 * "explain this screen" page (builder BENCH-C1, 2026-12-14).
 *
 *   1. LAYOUT. Every panel the models build, at every setting: the schematic Sheet has no sheetProblems; no panel
 *      has labelClashes at its minH, at 200 (and 150 / 280 for a schematic) on both phone widths (PG.NARROW_PANEL_W
 *      338 and PG.PHONE_PANEL_W 353, EW width ruling 2026-12-15) or at 800 × 500 (text scale 1.6); each minH is
 *      MIN_H_C1's; at most three panels (rule E3). Every bezel value fits whole in its cell at 338 wide.
 *   2. THE STAGE. With BenchStage's own steps (stageFit, splitStage, panelHeights copied and held to the source),
 *      every panel gets at least its minH on both phone widths from a 160 to a 390 dp glass; at 338 and 353 × 255
 *      every graph plot and scope screen is at least 70 dp tall; every minH is the true least height (clean from
 *      it up to 300 on both widths); three panels of Lesson 9 would scroll (lead's ruling 7).
 *   3. THE GUIDES. guideProblems is empty; every anchor is a dock control of the right kind, `readouts`, or one of
 *      the lesson's own named spots; every rule names a setting the page reports; the KEEP lines of the lesson
 *      headers are the guide's kept and required settings.
 *   4. THE WALK, BOTH WAYS (rule 69, with walkthrough/evaluate.ts): from START, each step's done rule turns true
 *      exactly when its DO is done (after its "First, …" settings), and every NOTICE number is then on the
 *      display; with a kept setting left wrong, the DO does not count and that setting's hint shows.
 *   5. THE SCREEN GUIDES: budgets, and every number they quote is what the model prints.
 *   6. SOURCE RATCHETS: the bench .tsx files draw only (no `Math.`, no engine import, no number formatting); the
 *      KEY cells match the KEY lines; every state is returned, or its words are a lock's reason.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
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
type V = Record<string, string | number>;

const EW = '../src/screens/lab/electronics/';
const src = (p: string) => readFileSync(fileURLToPath(new URL(p, import.meta.url)), 'utf8').replace(/\r\n/g, '\n');

const BT = await import(`${EW}bench/benchTypes.ts`);
const M8 = await import(`${EW}benches/lesson08Model.ts`);
const M9 = await import(`${EW}benches/lesson09Model.ts`);
const M10 = await import(`${EW}benches/lesson10Model.ts`);
const { LESSON_08 } = await import(`${EW}data/lesson08.ts`);
const { LESSON_09 } = await import(`${EW}data/lesson09.ts`);
const { LESSON_10 } = await import(`${EW}data/lesson10.ts`);
const { GUIDE_08 } = await import(`${EW}pages/guides/guide08.ts`);
const { GUIDE_09 } = await import(`${EW}pages/guides/guide09.ts`);
const { GUIDE_10 } = await import(`${EW}pages/guides/guide10.ts`);
const { buildEwWalk } = await import(`${EW}pages/ewWalk.ts`);
const { finishGuide } = await import('../src/screens/lab/kit/guideFinish.ts');
const { guideProblems, quotedNames, capsNames } = await import('./support/guideChecks.ts');
const { createDoneCheck, leafHolds, ruleLeaves } = await import('../src/features/lab/walkthrough/evaluate.ts');
const { stepRule } = await import('../src/features/lab/walkthrough/flow.ts');
const { sheetProblems } = await import(`${EW}art/schematic/sheet.ts`);
const SG = await import(`${EW}art/schematic/geometry.ts`);
const PG = await import(`${EW}art/panels/geometry.ts`);
const { splitStage } = await import('../src/screens/lab/grounding/art/sharedB/fit.ts');
const { sceneFloor, sceneFit } = await import(`${EW}bench/stageFit.ts`);

/** pages/electronicsGuides.ts's two lines, read from its source (importing it would load every registered guide). */
const GUIDES_SRC = src(`${EW}pages/electronicsGuides.ts`);
const EW_END_NEXT = /export const EW_END_NEXT = '([^']+)';/.exec(GUIDES_SRC)![1]!;
const EW_FREE_PLAY = /export const EW_FREE_PLAY = '([^']+)';/.exec(GUIDES_SRC)![1]!;

type Lesson = {
  n: number;
  L: AnyRec;
  G: AnyRec;
  M: AnyRec;
  start: V;
  controls: AnyRec[];
  model: (v: V) => AnyRec;
  anchors: readonly string[];
  settle?: (next: V, changed: string) => V;
  /** slider values to scan */
  scan: Record<string, number[]>;
  /** extra settings the page carries beside the dock (Lesson 9's `last`) */
  extra?: V[];
};

const WIPERS = [0, 1, 2, 5, 10, 20, 25, 30, 40, 45, 46, 47, 48, 49, 50, 51, 60, 70, 75, 80, 90, 95, 99, 100];
const LESSONS: Lesson[] = [
  { n: 8, L: LESSON_08, G: GUIDE_08, M: M8, start: M8.START_08, controls: [...M8.CONTROLS_08], model: M8.model08, anchors: M8.ANCHORS_08, scan: { wiper: WIPERS } },
  {
    n: 9,
    L: LESSON_09,
    G: GUIDE_09,
    M: M9,
    start: M9.START_09,
    controls: [...M9.CONTROLS_09],
    model: M9.model09,
    anchors: M9.ANCHORS_09,
    settle: M9.settle09,
    scan: { time: [0, 10, 50, 100, 150, 200, 300, 490, 500] },
    extra: [{}, { last: 'coupling' }, { last: 'time' }],
  },
  { n: 10, L: LESSON_10, G: GUIDE_10, M: M10, start: M10.START_10, controls: [...M10.CONTROLS_10], model: M10.model10, anchors: M10.ANCHORS_10, scan: {} },
];
const nn = (n: number) => String(n).padStart(2, '0');

function* combos(controls: readonly AnyRec[], scan: Record<string, number[]>): Generator<V> {
  const live = controls.filter((c) => c.kind !== 'action');
  const doms = live.map((c) => (c.kind === 'slider' ? (scan[c.id] ?? [c.min, c.max]) : c.options.map((o: AnyRec) => o.id)));
  const idx = new Array(live.length).fill(0);
  for (;;) {
    const v: V = {};
    live.forEach((c, i) => (v[c.id] = doms[i]![idx[i]]!));
    yield v;
    let k = 0;
    while (k < live.length && ++idx[k]! >= doms[k]!.length) idx[k++] = 0;
    if (k === live.length) return;
  }
}
function* settings(l: Lesson): Generator<V> {
  for (const v of combos(l.controls, l.scan)) for (const x of l.extra ?? [{}]) yield { ...v, ...x };
}

/* ── the panels as the kits lay them out ───────────────────────────────── */

function scopeL(s: AnyRec, w: number, h: number, ts: number) {
  const specs = s.traces.map((t: AnyRec) => {
    const e = PG.traceExtent(t.samples, t.voltsPerDiv, t.zeroDiv);
    return { label: t.label, scale: PG.voltsPerDivText(t.voltsPerDiv), zeroDiv: t.zeroDiv, endDiv: e.endDiv, offTop: e.offTop, offBottom: e.offBottom, ink: t.ink };
  });
  return PG.scopeLayout(w, h, ts, { traces: specs, timeBase: PG.timePerDivText(s.timePerDiv), caption: s.caption, note: s.note, trigger: null });
}
/** GraphPanel's own end-label rule: the y of a curve's last point inside the x range. */
function endY(c: AnyRec, x: AnyRec): number | undefined {
  for (let i = c.points.length - 1; i >= 0; i--) {
    const p = c.points[i];
    if (Number.isFinite(p.x) && Number.isFinite(p.y) && p.x >= x.min && p.x <= x.max) return p.y;
  }
  return undefined;
}
function graphL(g: AnyRec, w: number, h: number, ts: number) {
  return PG.graphLayout(w, h, ts, { x: g.x, y: g.y }, { title: g.title, markerText: g.marker?.label, bands: g.bands, curves: g.curves.map((c: AnyRec) => ({ label: c.label, endY: endY(c, g.x), ink: c.ink })) });
}
function clashes(p: AnyRec, w: number, h: number, ts: number): string[] {
  if (p.art === 'schematic') return SG.labelClashes(SG.layoutSheet(p.sheet, w, h, ts));
  return PG.labelClashes(p.art === 'graph' ? graphL(p.graph, w, h, ts) : scopeL(p.scope, w, h, ts));
}

/** The two phone panel widths (EW width ruling 2026-12-15): a 360 dp phone and a 375 dp phone. */
const WIDTHS: readonly number[] = [PG.NARROW_PANEL_W, PG.PHONE_PANEL_W];

describe('1. every panel lays out with no clash, at every setting', () => {
  for (const l of LESSONS) {
    it(`Lesson ${l.n}`, () => {
      const bad = new Map<string, number>();
      const note = (k: string) => bad.set(k, (bad.get(k) ?? 0) + 1);
      let count = 0;
      for (const v of settings(l)) {
        const panels: AnyRec[] = l.model(v).scene.panels;
        assert.ok(panels.length >= 1 && panels.length <= 3, `rule E3: ${panels.length} panels at ${JSON.stringify(v)}`);
        for (const p of panels) {
          count++;
          assert.equal(p.minH, M8.MIN_H_C1[l.n][p.art], `${p.id}: minH is MIN_H_C1[${l.n}].${p.art}`);
          const sizes: [number, number, number][] = [
            [800, 500, 1.6],
            ...WIDTHS.flatMap((w): [number, number, number][] => (p.art === 'schematic' ? [150, 200, 280, p.minH] : [p.minH, 200]).map((h): [number, number, number] => [w, h, 1])),
          ];
          if (p.art === 'schematic') for (const s of sheetProblems(p.sheet)) note(`${p.id}: ${s}`);
          for (const [w, h, ts] of sizes) {
            const c = clashes(p, w, h, ts);
            if (c.length) note(`${p.id} ${w}×${h} @${ts}: ${c[0]!.replace(/"[^"]*"/g, '"…"')}`);
          }
        }
      }
      assert.ok(count > 30, `${count} panels checked`);
      assert.deepEqual([...bad].map(([k, n]) => `${n}× ${k}`), []);
    });
  }
  /** BezelReadouts' own measure (rack/BezelReadouts.tsx): Share Tech Mono at 0.6 em, the value at 13.5 pt and the sub
   *  line at 11 pt, in a cell 16 px of padding and 1 px of border narrower than its share of the strip; on a 338-wide
   *  panel the strip gives five equal cells about 64 dp each (320 in all). A value fits WHOLE, 1.2 px to spare. */
  const STRIP = PG.NARROW_PANEL_W - 18;
  const fitsCell = (text: string, size: number, cellW: number) => [...text].length * size * 0.6 <= cellW - 17 - 1.2;
  for (const l of LESSONS) {
    it(`Lesson ${l.n}: every bezel value and sub line fits whole in its cell at ${PG.NARROW_PANEL_W} wide`, () => {
      for (const v of settings(l)) {
        const bz: AnyRec[] = l.model(v).bezel;
        const total = bz.reduce((a, b) => a + (b.flex ?? 1), 0);
        for (const b of bz) {
          const cellW = (STRIP * (b.flex ?? 1)) / total;
          assert.ok(fitsCell(String(b.v), 13.5, cellW), `${b.k} "${b.v}" in ${cellW.toFixed(1)} dp (${JSON.stringify(v)})`);
          if (b.sub) assert.ok(fitsCell(String(b.sub), 11, cellW), `${b.k} sub "${b.sub}" in ${cellW.toFixed(1)} dp`);
        }
      }
    });
  }
});

/* ── the stage ─────────────────────────────────────────────────────────── */

/** bench/BenchStage.tsx panelHeights, copied (a .tsx does not load in node); the test below holds the copy to it. */
function panelHeights(panels: readonly AnyRec[], total: number, ts: number): number[] {
  if (!panels.length) return [];
  const flex = panels.map((p) => (p.flex && p.flex > 0 ? p.flex : 1));
  const sum = flex.reduce((a, b) => a + b, 0);
  let hs = flex.map((f) => (total * f) / sum);
  const mins = panels.map((p) => (p.minH ?? 0) * ts);
  const minSum = mins.reduce((a, b) => a + b, 0);
  if (minSum > 0 && minSum <= total) {
    let need = 0;
    let spare = 0;
    hs.forEach((x, i) => {
      if (x < mins[i]!) need += mins[i]! - x;
      else spare += x - mins[i]!;
    });
    if (need > 0 && spare > 0) {
      const k = Math.min(1, need / spare);
      hs = hs.map((x, i) => (x < mins[i]! ? mins[i]! : x - (x - mins[i]!) * k));
    }
  }
  return hs;
}
/** BenchStage: the drawing asks for its share of the glass (sceneFloor), the KEY gets the rest (splitStage); on a
 *  glass too short for the panels' least heights the drawing scrolls (sceneFit); then the panels share it. */
function stage(panels: readonly AnyRec[], keyItems: readonly string[], w: number, h: number, ts = 1) {
  const minScene = panels.reduce((s, p) => s + (p.minH ?? 0) * ts, 0);
  const S = splitStage(w, h, ts, keyItems.length, keyItems, sceneFloor(h, minScene));
  const { short, full } = sceneFit(S.scene.h, minScene);
  return { scene: S.scene.h, short, key: S.key.shown, heights: panelHeights(panels, full, ts) };
}
/** The height a graph or scope panel leaves for its plot (graph) or graticule (scope). */
function plotH(p: AnyRec, w: number, h: number, ts = 1): number {
  return p.art === 'graph' ? graphL(p.graph, w, h, ts).plot.h : scopeL(p.scope, w, h, ts).grat.h;
}

describe('2. the stage gives every panel its minH on a phone, and three Lesson 9 panels would not fit', () => {
  it('the stage copy follows BenchStage: sceneFloor, splitStage, sceneFit, then panelHeights', () => {
    const b = src(`${EW}bench/BenchStage.tsx`).replace(/\s+/g, ' ');
    for (const re of [/sceneFloor\(h, minScene\)/, /splitStage\(w, h, ts, keyItems\.length, keyItems, floor\)/, /sceneFit\(S\.scene\.h, minScene\)/, /panelHeights\(panels, sceneH, ts\)/]) assert.match(b, re);
  });
  it('the copy of panelHeights is BenchStage’s own', () => {
    const norm = (s: string) => s.replace(/\/\/.*$/gm, '').replace(/[!\s]/g, '').replace(/:readonlyBenchPanel\[\]|:readonlyAnyRec\[\]/, '');
    const theirs = /export function panelHeights[\s\S]*?\n}\n/.exec(src(`${EW}bench/BenchStage.tsx`))![0];
    const ours = /^function panelHeights[\s\S]*?\n}\n/m.exec(src('./electronicsBenchC1Pass2_20261214.wip.ts'.replace('.wip.ts', existsSync(fileURLToPath(new URL('./electronicsBenchC1Pass2_20261214.test.ts', import.meta.url))) ? '.test.ts' : '.wip.ts')))![0];
    assert.equal(norm(ours).replace(/^exportfunction|^function/, ''), norm(theirs).replace(/^exportfunction|^function/, ''));
  });
  for (const l of LESSONS) {
    it(`Lesson ${l.n}: every view at 338 and 353 wide, 160 to 390 tall`, () => {
      const seen = new Set<string>();
      for (const v of settings(l)) {
        const panels: AnyRec[] = l.model(v).scene.panels;
        const sig = panels.map((p) => `${p.art}:${p.minH}:${p.flex}`).join('|');
        if (seen.has(sig)) continue;
        seen.add(sig);
        for (const w of WIDTHS) for (const h of [160, 300, 340, 365, 390]) {
          const s = stage(panels, l.L.figure.key, w, h);
          panels.forEach((p, i) => assert.ok(s.heights[i]! >= p.minH - 1e-6, `${sig} at ${w} × ${h}: ${p.id} gets ${s.heights[i]!.toFixed(1)} of its ${p.minH}`));
          if (!s.short) assert.ok(s.key >= 40, `${sig} at ${w} × ${h}: the KEY keeps at least 40 dp (${s.key})`);
          panels.forEach((p, i) => assert.deepEqual(clashes(p, w, s.heights[i]!, 1), [], `${sig} at ${w} × ${h}: ${p.id}`));
        }
      }
      assert.ok(seen.size >= 1);
    });
  }
  it('browser finding 1 (2026-12-15): at 338 and 353 × 255 (a 365 dp glass) every graph plot and scope screen is at least 70 dp tall, the schematic keeps at least its minH', () => {
    const seen = new Map<string, number>();
    for (const l of LESSONS) {
      for (const v of settings(l)) {
        const panels: AnyRec[] = l.model(v).scene.panels;
        if (panels.length < 2) continue;
        for (const w of WIDTHS) for (const glass of [365, 390]) {
          const s = stage(panels, l.L.figure.key, w, glass);
          assert.ok(s.scene >= 255 && !s.short, `Lesson ${l.n} at ${glass}: the drawing gets ${s.scene}`);
          const hs = panelHeights(panels, 255, 1);
          for (const heights of [s.heights, hs]) {
            assert.ok(heights[0]! >= panels[0].minH - 1e-6, `Lesson ${l.n}: schematic ${heights[0]}`);
            assert.ok(heights[1]! > heights[0]!, `Lesson ${l.n}: the ${panels[1].art} gets more than the schematic`);
            const ph = plotH(panels[1], w, heights[1]!);
            const k = `L${l.n} ${panels[1].art}`;
            seen.set(k, Math.min(seen.get(k) ?? 1e9, ph));
            assert.ok(ph >= 70, `${k} at ${JSON.stringify(v)}: plot ${ph.toFixed(1)} dp at panel ${heights[1]!.toFixed(1)}`);
          }
        }
      }
    }
    assert.deepEqual([...seen.keys()].sort(), ['L10 scope', 'L8 graph', 'L9 graph', 'L9 scope']);
  });
  it('every minH is the TRUE least height: clean on 338 and 353 from it up to 300, clashing 1 dp under; FULL SCREEN 1.6 clean', () => {
    for (const l of LESSONS) {
      const byArt = new Map<string, Map<string, AnyRec>>();
      for (const v of settings(l)) for (const p of l.model(v).scene.panels) {
        const m = byArt.get(p.art) ?? new Map<string, AnyRec>();
        m.set(JSON.stringify(p), p);
        byArt.set(p.art, m);
      }
      for (const [art, m] of byArt) {
        const minH = M8.MIN_H_C1[l.n][art];
        const ps = [...m.values()];
        const at = (h: number) => ps.flatMap((p) => WIDTHS.flatMap((w) => clashes(p, w, h, 1).map((c) => `${w} × ${h}: ${c}`)));
        for (let h = minH; h <= 300; h++) assert.deepEqual(at(h), [], `Lesson ${l.n} ${art}`);
        assert.ok(at(minH - 1).length > 0, `Lesson ${l.n} ${art}: ${minH - 1} is also clean, so ${minH} is not the least`);
        for (const p of ps) assert.deepEqual(clashes(p, PG.NARROW_PANEL_W * 1.6, minH * 1.6, 1.6), [], `Lesson ${l.n} ${art}: FULL SCREEN at 1.6`);
      }
    }
  });
  it('Lesson 9: circuit + curves + coupling scope do NOT fit a 300 dp glass (ruling 7: the scope takes the curves’ place)', () => {
    const on = M9.model09({ ...M9.START_09, power: 'on', time: 100 }).scene.panels;
    const cpl = M9.model09({ ...M9.START_09, power: 'on', time: 100, last: 'coupling' }).scene.panels;
    assert.deepEqual(on.map((p: AnyRec) => p.art), ['schematic', 'graph']);
    assert.deepEqual(cpl.map((p: AnyRec) => p.art), ['schematic', 'scope']);
    const three = [...on, cpl[1]];
    const mins = three.reduce((s: number, p: AnyRec) => s + p.minH, 0);
    assert.equal(mins, 266, 'schematic 100 + graph 101 + scope 65');
    for (const w of WIDTHS) {
      const s = stage(three, LESSON_09.figure.key, w, 300);
      assert.ok(s.scene < mins && s.short, `${w}: the drawing gets ${s.scene} dp, under the ${mins} the three need: it would scroll`);
      const two = stage(on, LESSON_09.figure.key, w, 300);
      assert.ok(!two.short, `${w}: the two panels the lesson shows fit without scrolling`);
    }
  });
  it('Lesson 9: COUPLING CAP shows the scope; MODE, TIME and PART bring the curves back; POWER leaves the view', () => {
    let v: V = { ...M9.START_09 };
    const pick = (id: string, x: string | number) => (v = M9.settle09({ ...v, [id]: x }, id));
    const lower = () => M9.model09(v).scene.panels[1]?.art;
    assert.equal(lower(), 'graph', 'START');
    pick('coupling', 'short');
    assert.equal(lower(), 'scope');
    pick('power', 'on');
    assert.equal(lower(), 'scope', 'POWER leaves the scope');
    pick('time', 100);
    assert.equal(lower(), 'graph');
    pick('power', 'off');
    assert.equal(lower(), 'graph', 'POWER leaves the curves');
    pick('coupling', 'open');
    assert.equal(lower(), 'scope');
    pick('mode', 'discharge');
    assert.equal(lower(), 'graph');
  });
});

/* ── the guides ────────────────────────────────────────────────────────── */

const walks = new Map<number, { bare: AnyRec; walk: AnyRec }>();
for (const l of LESSONS) {
  const bare = buildEwWalk(l.L, l.G.map);
  walks.set(l.n, { bare, walk: finishGuide(bare, l.G.finish) });
}
const list = (a: unknown): string[] => (a == null ? [] : Array.isArray(a) ? (a as string[]) : [a as string]);

describe('3. the guides', () => {
  for (const l of LESSONS) {
    const { bare, walk } = walks.get(l.n)!;
    it(`Lesson ${l.n}: guideProblems is empty; the ending lines are the lab’s`, () => {
      const labels = l.L.interaction.controls.map((c: AnyRec) => String(c.label));
      assert.deepEqual(guideProblems(bare, walk, l.G.finish, { labels, endNext: EW_END_NEXT }), []);
      assert.equal(l.G.finish.endNext, EW_END_NEXT);
      assert.equal(l.G.finish.freePlay, EW_FREE_PLAY);
      assert.equal(l.G.num, l.n);
    });
    it(`Lesson ${l.n}: the dock map is the controls; every anchor is a control of its kind, readouts, or the lesson’s own spot`, () => {
      const dock = l.G.map.dock;
      assert.deepEqual(Object.keys(dock).sort(), l.controls.map((c) => c.id).sort());
      for (const c of l.controls) assert.equal(dock[c.id], c.kind === 'slider' ? 'slider' : c.kind === 'steps' ? 'steps' : 'keys', c.id);
      const all = [
        ...walk.tour.flatMap((c: AnyRec) => [...list(c.anchor), ...list(c.tapTargets), ...list(c.introduces)]),
        ...walk.steps.flatMap((s: AnyRec) => [...list(s.anchor), ...list(s.noticeAnchor), ...list(s.tapTargets), ...(s.requires ?? []).flatMap((r: AnyRec) => list(r.tap))]),
        ...list(walk.introduces),
      ];
      const locals = new Set([...l.anchors, 'key', 'task', 'checks']);
      for (const a of new Set(all)) {
        if (a === 'readouts') continue;
        const rack = /^(key|lane):(.+)$/.exec(a);
        if (rack) {
          assert.ok(rack[2]! in dock, `${a}: no control`);
          assert.equal(rack[1], dock[rack[2]!] === 'slider' || dock[rack[2]!] === 'steps' ? 'lane' : 'key', a);
          continue;
        }
        const m = new RegExp(`^ew\\.${nn(l.n)}\\.(.+)$`).exec(a);
        assert.ok(m && locals.has(m[1]!), `${a}: not one of the lesson's spots`);
      }
      for (const t of walk.tour) assert.ok(t.title && /^[A-Z0-9][A-Z0-9 ,.()&/’-]+$/.test(t.title), `${t.id}: ${t.title}`);
    });
    it(`Lesson ${l.n}: every rule names a reported setting; every kept rule counts`, () => {
      const names = new Set([...l.controls.map((c) => c.id), 'state', 'picks', 'refused']);
      for (const s of walk.steps) {
        const rules = [...(s.done ? [s.done] : []), ...(s.keep ?? []).map((k: AnyRec) => k.rule), ...(s.requires ?? []).map((r: AnyRec) => r.rule)];
        for (const leaf of rules.flatMap((r: AnyRec) => ruleLeaves(r))) {
          const name = 'param' in leaf ? leaf.param : 'state' in leaf ? leaf.state : null;
          assert.ok(name && names.has(name), `${s.id}: ${JSON.stringify(leaf)}`);
        }
        const flat = (r: AnyRec): string[] => ('all' in r ? r.all.flatMap(flat) : [JSON.stringify(r)]);
        for (const k of s.keep ?? []) for (const r of flat(k.rule)) assert.ok(flat(s.done).includes(r), `${s.id}: ${r} is kept but does not count`);
        assert.ok(s.done, `${s.id}: every step of this guide counts when done`);
      }
    });
    it(`Lesson ${l.n}: every on-screen name a DO, hint or restore line uses is on the page (not only in the guide’s words)`, () => {
      const data = src(`${EW}data/lesson${nn(l.n)}.ts`).replace(/\n  tour: \[[\s\S]*?\n  \],/, '').replace(/\n  walkthrough: \[[\s\S]*?\n  \],/, '');
      const page = [data, ...[`benches/lesson${nn(l.n)}Model.ts`, `benches/lesson${nn(l.n)}.tsx`, 'pages/BenchLessonPage.tsx', 'pages/lessonParts.tsx'].map((p) => src(`${EW}${p}`))].join('\n');
      for (const q of quotedNames(walk)) assert.ok(page.includes(q), `“${q}” is not on the page`);
      for (const c of capsNames(walk)) assert.ok(page.includes(c), `${c} is not on the page`);
      assert.ok(capsNames(walk).length > 5);
    });
    it(`Lesson ${l.n}: the lesson header’s KEEP lines are the guide’s kept and required settings`, () => {
      const data = src(`${EW}data/lesson${nn(l.n)}.ts`);
      const header: Record<string, string[]> = {};
      for (const m of data.matchAll(/^ \* KEEP for (\w+): (.+)$/gm)) header[m[1]!] = m[2]!.split(',').map((p) => p.trim()).sort();
      const guide: Record<string, string[]> = {};
      for (const [id, f] of Object.entries(l.G.finish.steps) as [string, AnyRec][]) {
        const rules = [...(f.keep ?? []).map((k: AnyRec) => k.rule), ...(f.requires ?? []).map((r: AnyRec) => r.rule)];
        if (rules.length) guide[id] = rules.map((r: AnyRec) => `${r.param}=${r.eq}`).sort();
      }
      assert.deepEqual(guide, header);
    });
  }
});

/* ── the walk, both ways ───────────────────────────────────────────────── */

const NUM = /(?<![\d.])[−-]?\d+(?:\.\d+)?\s(?:µV|mV|V|µA|mA|A|MΩ|kΩ|Ω|µW|mW|W|kHz|Hz|µs|ms|s|µF|mH|dB|%)(?![A-Za-zΩµ\d])/gu;
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Every string on the display: the readouts, the scene (every label the drawing prints), and the dock's own words
 *  for the current settings (an option's label, a slider's value). */
function shown(l: Lesson, v: V, o: AnyRec): string[] {
  const out: string[] = [];
  for (const b of o.bezel) {
    out.push(String(b.v));
    if (b.sub !== undefined) out.push(String(b.sub));
  }
  const walk = (x: unknown) => {
    if (typeof x === 'string') out.push(x);
    else if (Array.isArray(x)) x.forEach(walk);
    else if (x && typeof x === 'object') Object.values(x).forEach(walk);
  };
  walk(o.scene);
  for (const c of l.controls) {
    if (c.kind === 'slider') out.push(c.format(Number(v[c.id])));
    else out.push(String(c.options.find((x: AnyRec) => x.id === v[c.id])?.label ?? ''));
  }
  return out;
}
function quotesOnDisplay(l: Lesson, v: V, text: string, where: string, elsewhere: readonly string[] = []) {
  const o = l.model(v);
  const all = shown(l, v, o);
  for (const m of text.matchAll(NUM)) {
    const n = m[0];
    if (elsewhere.includes(n)) continue;
    const re = new RegExp(`(?<![\\d.])${esc(n)}(?![\\d])`, 'u');
    assert.ok(all.some((s) => re.test(s)), `${where}: "${n}" is quoted but not on the display (${all.filter((s) => s.length < 30).join(' | ')})`);
  }
}

/** The page's lock (BenchLessonPage): the POWER lock on a circuit control, else the control's own. */
function lockReason(c: AnyRec, v: V): string | null {
  if (c.circuit && BT.isPowered(v)) return BT.POWER_LOCK_REASON;
  return c.lockedWhen?.(v) ?? null;
}
/** Set a control as a learner would; a lock POWER OFF lifts is lifted that way first. Null when it stays locked. */
function setVia(l: Lesson, v: V, id: string, x: string | number): V | null {
  const c = l.controls.find((k) => k.id === id)!;
  let cur = v;
  if (lockReason(c, cur) && BT.isPowered(cur) && !lockReason(c, { ...cur, power: 'off' })) {
    const p = l.controls.find((k) => k.id === 'power')!;
    if (lockReason(p, cur)) return null;
    cur = l.settle ? l.settle({ ...cur, power: 'off' }, 'power') : { ...cur, power: 'off' };
  }
  if (lockReason(c, cur)) return null;
  const next = { ...cur, [id]: x };
  return l.settle ? l.settle(next, id) : next;
}
function walkState(l: Lesson, v: V): AnyRec {
  const o = l.model(v);
  return { ...v, state: o.states[0], refused: !!o.refused };
}
/** The value a rule leaf asks for. */
function leafValue(r: AnyRec): string | number {
  assert.ok('param' in r && 'eq' in r, `a kept or required rule is a plain setting: ${JSON.stringify(r)}`);
  return r.eq;
}
/** What the DO sets: the lesson's target (a target on the shown state is reached through its control). */
const DO_SETS: Record<string, [string, string | number]> = { 'ew.09.part_reversed': ['part', 'v16_reversed'] };
function doOf(l: Lesson, s: AnyRec): [string, string | number] {
  if (DO_SETS[s.id]) return DO_SETS[s.id]!;
  const t = l.L.walkthrough.find((w: AnyRec) => `ew.${nn(l.n)}.${w.id}` === s.id).target;
  const c = l.controls.find((k) => k.id === t.control)!;
  return [t.control, c.kind === 'slider' ? Number(t.value) : t.value];
}
/** NOTICE numbers that belong to another setting the line names (rule 73 comparisons). */
const ELSEWHERE: Record<string, string[]> = {
  'ew.08.load_100k': ['500 mV'], // "against 500 mV with LOAD 10 kΩ"
  'ew.08.taper_log': ['500 mV'], // FX3 CG-2-030: "from 500 mV on LINEAR"
  'ew.10.freq_100': ['62.83 Ω', '1 kHz', '15.92 mA'], // FX3 CG-2-030: the 1 kHz numbers, named as such
};

describe('4. the walk, both ways (rule 69)', () => {
  for (const l of LESSONS) {
    const { walk } = walks.get(l.n)!;
    it(`Lesson ${l.n}: from START, each step counts exactly when its DO is done, and its NOTICE numbers are on the display`, () => {
      let v: V = { ...l.start };
      for (const s of walk.steps) {
        const rule = stepRule(s)!;
        const check = createDoneCheck(rule);
        check.prime(walkState(l, v));
        assert.equal(check.update(walkState(l, v)), false, `${s.id}: counts before its DO`);
        for (const k of s.keep ?? []) {
          if (leafHolds(k.rule, walkState(l, v))) continue;
          const nv = setVia(l, v, k.rule.param, leafValue(k.rule));
          assert.ok(nv, `${s.id}: "${k.hint}" cannot be done (locked)`);
          v = nv!;
          assert.equal(check.update(walkState(l, v)), false, `${s.id}: counts after "${k.hint}" alone`);
        }
        const [id, x] = doOf(l, s);
        const nv = setVia(l, v, id, x);
        assert.ok(nv, `${s.id}: the DO is locked`);
        v = nv!;
        for (const r of s.requires ?? []) if (!leafHolds(r.rule, walkState(l, v))) v = setVia(l, v, r.rule.param, leafValue(r.rule))!;
        assert.equal(check.update(walkState(l, v)), true, `${s.id}: does not count once its DO is done (${JSON.stringify(v)})`);
        quotesOnDisplay(l, v, s.notice, `${s.id} NOTICE`, ELSEWHERE[s.id]);
      }
    });
    it(`Lesson ${l.n}: NEXT with a kept setting left wrong, the DO does not count and that setting’s hint shows`, () => {
      let v: V = { ...l.start };
      let broken = 0;
      for (const s of walk.steps) {
        const rule = stepRule(s)!;
        // bring the student to the step's DO, as way 1 does
        for (const k of s.keep ?? []) if (!leafHolds(k.rule, walkState(l, v))) v = setVia(l, v, k.rule.param, leafValue(k.rule))!;
        const ready = v;
        for (const k of [...(s.keep ?? []), ...(s.requires ?? [])]) {
          const c = l.controls.find((x) => x.id === k.rule.param)!;
          const wrong = c.kind === 'slider' ? (k.rule.eq === c.min ? c.max : c.min) : c.options.map((o: AnyRec) => o.id).find((id: string) => id !== k.rule.eq);
          let w = setVia(l, ready, k.rule.param, wrong);
          if (!w) continue; // this setting cannot be put wrong from here
          const check = createDoneCheck(rule);
          check.prime(walkState(l, w));
          const [id, x] = doOf(l, s);
          w = setVia(l, w, id, x) ?? w;
          if (!leafHolds(k.rule, walkState(l, w))) {
            broken++;
            assert.equal(check.update(walkState(l, w)), false, `${s.id}: counts with ${k.rule.param} left at ${wrong}`);
            const text = 'hint' in k ? k.hint : k.restore;
            assert.ok(/^First, |^To see /.test(text), `${s.id}: the line that asks for ${k.rule.param}`);
          }
        }
        const [id, x] = doOf(l, s);
        v = setVia(l, ready, id, x)!;
        for (const r of s.requires ?? []) if (!leafHolds(r.rule, walkState(l, v))) v = setVia(l, v, r.rule.param, leafValue(r.rule))!;
      }
      assert.ok(broken >= walk.steps.length - 1, `kept settings put wrong: ${broken}`);
    });
  }
  it('Lesson 9: the coupling step’s NOTICE reads the small scope, and the scope is on the display then', () => {
    const v = M9.settle09(M9.settle09({ ...M9.START_09, coupling: 'short' }, 'coupling'), 'power');
    const on = { ...v, power: 'on' };
    const o = M9.model09(on);
    assert.deepEqual(o.scene.panels.map((p: AnyRec) => p.art), ['schematic', 'scope'], 'SHORT, then POWER ON: the scope');
    const ch2 = o.scene.panels[1].scope.traces[1];
    assert.equal(ch2.label, 'CH2 NEXT STAGE');
    const mean = ch2.samples.reduce((a: number, b: number) => a + b, 0) / ch2.samples.length;
    assert.ok(Math.abs(mean - 2.5) < 0.05, `CH2 sits at 2.5 V DC (${mean})`);
    assert.ok(Math.abs(Math.max(...ch2.samples) - 3.5) < 0.02, 'with the 1 V peak riding on it');
  });
  it('Lesson 10: the STEADY DC step shows the scope with the switch-on pulse, captioned as not measured', () => {
    const o = M10.model10({ ...M10.START_10, power: 'on', part: 'transformer', source: 'dc' });
    const sc = o.scene.panels.find((p: AnyRec) => p.art === 'scope').scope;
    assert.equal(sc.caption, 'TIMING NOT MEASURED');
    assert.ok(Math.max(...sc.traces[0].samples) > 0.45, 'the pulse');
    assert.ok(sc.traces[0].samples.at(-1) < 0.01, 'then 0 V');
    assert.match(LESSON_10.model, /switch-on pulse on STEADY DC is an illustration: its shape shows that the pulse happens once and dies away, but its timing is not measured/);
    assert.equal(M10.model10({ ...M10.START_10, power: 'on', part: 'transformer' }).scene.panels[1].scope.caption, '1 kHz');
    assert.equal(M10.model10({ ...M10.START_10, power: 'on', part: 'transformer' }).scene.panels[1].scope.timePerDiv, 0.0002, '200 µs/div: two periods of 1 kHz');
  });
});

/* ── the screen guides ─────────────────────────────────────────────────── */

/** Every number a screen-guide line quotes, and the settings where the model prints it. */
const SCREEN_AT: Record<number, [string, V[]][]> = {
  8: [
    ['start', [{ wiper: 50 }, { wiper: 50, taper: 'log' }]],
    ['tryThis.0', [{ wiper: 50 }, { wiper: 50, load: 'r10k' }]],
    ['tryThis.1', [{ view: 'direct', source: 'r10k', load: 'r10k' }, { view: 'direct', source: 'r10k', load: 'r100k' }]],
    ['tryThis.2', [{ fault: 'dirty_wiper', wiper: 47 }, { fault: 'dirty_wiper', wiper: 50 }]],
  ],
  9: [
    ['start', [{ power: 'on' }, { power: 'on', time: 100 }]],
    ['tryThis.0', [{ power: 'on', time: 100 }, { power: 'on', time: 500 }]],
    ['tryThis.1', [{ mode: 'discharge', time: 100 }]],
    ['tryThis.2', [{ power: 'on', coupling: 'short' }, { power: 'on', coupling: 'open' }]],
  ],
  10: [
    ['start', [{ power: 'on' }, { power: 'on', freq: 'hz100' }]],
    ['tryThis.0', [{ power: 'on' }, { power: 'on', freq: 'hz100' }]],
    ['tryThis.1', [{ power: 'on', part: 'transformer' }]],
    ['tryThis.2', [{ power: 'on', part: 'transformer', load: 'open' }]],
  ],
};

describe('5. the screen guides', () => {
  for (const l of LESSONS) {
    const g = l.G.screen;
    it(`Lesson ${l.n}: intro caps, 3 to 5 lines a section, the budgets, the words`, () => {
      const words = (t: string) => t.trim().split(/\s+/).length;
      assert.ok(words(g.intro.learning) <= 30, `learning: ${words(g.intro.learning)} words`);
      assert.ok(words(g.intro.start) <= 40, `start: ${words(g.intro.start)} words`);
      for (const k of ['seeing', 'control', 'changes', 'teaches', 'tryThis']) assert.ok(g[k].length >= 3 && g[k].length <= 5, `${k}: ${g[k].length} lines`);
      const total = (k: string) => g[k].reduce((s: number, x: string) => s + x.length, 0);
      for (const k of ['seeing', 'changes', 'teaches']) assert.ok(total(k) <= 410, `${k}: ${total(k)} characters`);
      assert.ok(total('control') <= 700, `control: ${total('control')} characters`);
      for (const t of g.tryThis) assert.ok(t.length <= 200, `tryThis: ${t.length} characters: ${t}`);
      const all = JSON.stringify(g);
      assert.doesNotMatch(all, /[→←↑↓▸►]|\brecommend|--| - |\byour\b/i);
      assert.doesNotMatch(all, /\b(is|are|it’s|looks|seems|stays|remains|completely|perfectly|totally) safe\b/i);
      for (const c of l.L.interaction.controls) assert.ok(g.control.join(' ').includes(String(c.label)), `WHAT YOU CONTROL names ${c.label}`);
    });
    it(`Lesson ${l.n}: every number WHERE TO START and TRY THIS quote is what the model prints`, () => {
      const at = SCREEN_AT[l.n]!;
      assert.equal(at.filter(([k]) => k.startsWith('tryThis')).length, g.tryThis.length);
      for (const [k, vs] of at) {
        const text = k === 'start' ? g.intro.start : g.tryThis[Number(k.split('.')[1])];
        const nums = [...text.matchAll(NUM)].map((m) => m[0]);
        assert.ok(nums.length > 0, `${k}: quotes numbers`);
        for (const n of nums) {
          const re = new RegExp(`(?<![\\d.])${esc(n)}(?![\\d])`, 'u');
          assert.ok(vs.some((x) => { const v = { ...l.start, ...x }; return shown(l, v, l.model(v)).some((s) => re.test(s)); }), `${k}: "${n}" is not printed at ${JSON.stringify(vs)}`);
        }
      }
    });
  }
  it('the exact numbers the TRY THIS lines quote (pinned)', () => {
    const b = (o: AnyRec, k: string) => o.bezel.find((x: AnyRec) => x.k === k);
    const m8 = (v: V) => M8.model08({ ...M8.START_08, ...v });
    assert.equal(b(m8({ wiper: 50, load: 'r10k' }), 'OUT').v, '400 mV');
    assert.deepEqual([b(m8({ view: 'direct', source: 'r10k', load: 'r100k' }), 'OUT').v, b(m8({ view: 'direct', source: 'r10k', load: 'r100k' }), 'LEVEL').v], ['909.1 mV', '−0.83 dB']);
    assert.equal(b(m8({ fault: 'dirty_wiper', wiper: 47 }), 'OUT').v, '—');
    assert.equal(b(m8({ wiper: 50, taper: 'log' }), 'OUT').v, '100 mV');
    const m9 = (v: V) => M9.model09({ ...M9.START_09, ...v });
    assert.deepEqual([b(m9({ power: 'on', time: 500 }), 'VC').v, b(m9({ power: 'on', time: 500 }), 'I').v], ['4.966 V', '3.369 µA']);
    assert.deepEqual([b(m9({ mode: 'discharge', time: 100 }), 'VC').v, b(m9({ mode: 'discharge', time: 100 }), 'I').v], ['1.839 V', '−183.9 µA']);
    assert.deepEqual([b(m9({ power: 'on', coupling: 'open' }), 'DC').v, b(m9({ power: 'on', coupling: 'open' }), 'SIGNAL').v], ['0 V', '0 V']);
    const m10 = (v: V) => M10.model10({ ...M10.START_10, ...v });
    const open = m10({ power: 'on', part: 'transformer', load: 'open' });
    assert.deepEqual([b(open, 'SEC').v, b(open, 'PRI').sub, b(open, 'Z IN').v], ['500 mV', '0 µA', '—']);
  });
});

/* ── source ratchets ───────────────────────────────────────────────────── */

describe('6. source ratchets', () => {
  for (const l of LESSONS) {
    it(`benches/lesson${nn(l.n)}.tsx only draws: no Math., no engine import, no number formatting`, () => {
      const s = src(`${EW}benches/lesson${nn(l.n)}.tsx`);
      assert.doesNotMatch(s.replace(/^\s*(\/\*\*|\*).*$/gm, ''), /\bMath\./);
      assert.doesNotMatch(s, /from '\.\.\/engine\//);
      assert.doesNotMatch(s.replace(/^\s*(\/\*\*|\*).*$/gm, ''), /\.toFixed\(|\.toPrecision\(|\bfmt[A-Z]\w*\(|\bsig\(|\bvolts\(|\bamps\(|\bohms\(|\bpct\(|toLocaleString/);
      assert.ok(!s.includes('\r'), 'LF line endings');
    });
    it(`Lesson ${l.n}: one KEY cell per KEY line; keyHere has one entry per line`, () => {
      const s = src(`${EW}benches/lesson${nn(l.n)}.tsx`);
      const block = new RegExp(`const KEY_CELLS_${nn(l.n)}: readonly KeyCell\\[\\] = \\[([\\s\\S]*?)\\n\\];`).exec(s)![1]!;
      assert.equal((block.match(/(keySwatch|panelSwatch)\(/g) ?? []).length, l.L.figure.key.length);
      for (const v of [l.start, ...[...settings(l)].slice(0, 40)]) assert.equal(l.model(v).keyHere.length, l.L.figure.key.length);
    });
    it(`Lesson ${l.n}: every state is returned at some setting, or its words are a lock’s reason`, () => {
      const seen = new Set<string>();
      for (const v of settings(l)) l.model(v).states.forEach((x: string) => seen.add(x));
      const reasons = new Set<string>();
      for (const v of settings(l)) for (const c of l.controls) {
        const r = c.lockedWhen?.(v);
        if (r) reasons.add(r);
      }
      for (const st of l.L.interaction.states) assert.ok(seen.has(st.id) || reasons.has(st.caption), `${st.id} is never returned and no lock says its words`);
    });
  }
  it('Lesson 8: e08_pot_turning is the general state WITH POT wherever no named state is true (rule E2)', () => {
    for (const v of combos(M8.CONTROLS_08, { wiper: WIPERS })) {
      const o = M8.model08(v);
      assert.ok(o.states.length >= 1, JSON.stringify(v));
      if (o.states.includes('e08_pot_turning')) assert.deepEqual(o.states, ['e08_pot_turning']);
    }
    const s = LESSON_08.interaction.states.find((x: AnyRec) => x.id === 'e08_pot_turning');
    assert.equal(s.label, 'Volume control at this setting');
  });
  it('the model files keep LF line endings and no r4 pre-rounding', () => {
    for (const f of ['lesson08Model', 'lesson09Model', 'lesson10Model']) {
      const s = src(`${EW}benches/${f}.ts`);
      assert.ok(!s.includes('\r'), f);
      assert.doesNotMatch(s, /\br4\(/, `${f}: fmt.ts rounds before it picks the unit`);
    }
    for (const f of ['guide08', 'guide09', 'guide10']) assert.ok(!src(`${EW}pages/guides/${f}.ts`).includes('\r'), f);
  });
});
