/**
 * Electronics Workbench lab — group C2, PASS 2: the drawing half and the guides of Lesson 11 (passive filters) and
 * Lesson 12 (diodes, LEDs and rectifiers). Builder BENCH-C2, 2026-12-14.
 *
 *   1. THE SHEETS: every schematic the models build (every view and setting) breaks no sheet rule and lays out with
 *      no label clash at 150, 200 and 280 tall on both phone panels (PG.NARROW_PANEL_W 338 and PG.PHONE_PANEL_W 353,
 *      lead's width ruling 2026-12-15) and at 800 × 500 (text scale 1.6); the least heights the layout files give the
 *      schematics are true at 338 wide (clash-free there, a clash just under) and clash-free at 353.
 *   2. THE PANELS: the graph and the scope with this bench's own content, every setting, clash-free on both phone
 *      panels at the kit's least height; one drawing panel per view fits a 300 tall stage beside its KEY (rule E3),
 *      and every part of it gets at least its least height, on both phone panels and at 800 × 500 (text scale 1.6);
 *      at 255 tall the Lesson 11 graph's plot is at least 70 dp; nothing clashes from the panel's minH up to 300;
 *      every bezel value fits whole in its cell on the 338 panel.
 *   3. THE BENCH FILES (.tsx): no `Math.`, no engine import, no number formatting, no number; the model's states,
 *      readouts, summary and KEY marks passed on unchanged; the panel anchored ew.NN.drawing; one KEY mark per KEY
 *      line, the same marks and inks as the drawing.
 *   4. THE GUIDES: the shared guide checks; every spot is a dock control of its kind, the readouts or a named page
 *      spot; every short form the guide uses is written out; the guide walked in node BOTH ways (rule 69): in order
 *      from START, and from every step with its kept settings left wrong. Each step turns DONE only with every kept
 *      setting right, and at that moment the NOTICE's numbers are on the display.
 *   5. THE SCREEN GUIDES: within their word caps; every TRY THIS and START number is what the model prints.
 *
 * Run alone: node --test --test-timeout=120000 test/electronicsBenchC2Pass2_20261214.test.ts
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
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

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const EW = '../src/screens/lab/electronics/';
const DIR = 'src/screens/lab/electronics';
const BT = await import(`${EW}bench/benchTypes.ts`);
const { LESSON_11 } = await import(`${EW}data/lesson11.ts`);
const { LESSON_12 } = await import(`${EW}data/lesson12.ts`);
const M11 = await import(`${EW}benches/lesson11Model.ts`);
const M12 = await import(`${EW}benches/lesson12Model.ts`);
const L11 = await import(`${EW}benches/lesson11Layout.ts`);
const L12 = await import(`${EW}benches/lesson12Layout.ts`);
const SH = await import(`${EW}art/schematic/sheet.ts`);
const SG = await import(`${EW}art/schematic/geometry.ts`);
const PG = await import(`${EW}art/panels/geometry.ts`);
const { GUIDE_11 } = await import(`${EW}pages/guides/guide11.ts`);
const { GUIDE_12 } = await import(`${EW}pages/guides/guide12.ts`);
const { buildEwWalk, ewAnchorFor } = await import(`${EW}pages/ewWalk.ts`);
const { EW_END_NEXT, EW_FREE_PLAY } = await import(`${EW}pages/electronicsGuides.ts`);
const { finishGuide } = await import('../src/screens/lab/kit/guideFinish.ts');
const { createWalkRunner } = await import('../src/features/lab/walkthrough/flow.ts');
const { leafHolds, ruleLeaves } = await import('../src/features/lab/walkthrough/evaluate.ts');
const { stageSplit } = await import('../src/screens/lab/grounding/art/keyStripA/geometry.ts');
const { guideProblems, inOrder, anyTime, tokenOf, quotedNames, capsNames } = await import('./support/guideChecks.ts');

type AnyRec = Record<string, any>;
type Values = Record<string, string | number>;

/* ── the page's rules, as BenchLessonPage applies them ─────────────────── */

type Bench = { num: number; lesson: AnyRec; start: Values; controls: readonly AnyRec[]; model: (v: Values) => AnyRec; settle: (v: Values, id: string) => Values; guide: AnyRec };

function lockOf(b: Bench, id: string, v: Values): string | null {
  const c = b.controls.find((x) => x.id === id);
  assert.ok(c, `no control ${id}`);
  if (c.circuit && BT.isPowered(v)) return BT.POWER_LOCK_REASON;
  return c.lockedWhen?.(v) ?? null;
}
function change(b: Bench, v: Values, id: string, value: string | number): Values {
  const why = lockOf(b, id, v);
  if (why) throw new Error(`${id} → ${value} is locked at ${JSON.stringify(v)}: ${why}`);
  return b.settle({ ...v, [id]: value }, id);
}
/** What the page reports to the guide (BenchLessonPage walkState). */
function reported(b: Bench, v: Values, picks = 0): AnyRec {
  const m = b.model(v);
  return { ...v, state: m.states[0] ?? '', refused: !!m.refused, picks };
}

/** Every combination of key options × the slider values given. */
function combos(b: Bench, sliderValues: readonly number[]): Values[] {
  let all: Values[] = [{}];
  for (const c of b.controls) {
    if (c.kind === 'slider') continue;
    all = all.flatMap((v) => c.options.map((o: AnyRec) => ({ ...v, [c.id]: o.id })));
  }
  const slider = b.controls.find((c) => c.kind === 'slider');
  if (!slider) return all;
  return all.flatMap((v) => sliderValues.map((x) => ({ ...v, [slider.id]: x })));
}

/* ── what is on the display, and the numbers a text quotes (as test/electronicsBenchC2_20261214) ── */

function displayStrings(lesson: AnyRec, m: AnyRec): string[] {
  const out: string[] = [...m.bezel.map((x: AnyRec) => x.v), ...lesson.figure.key];
  const walk = (x: unknown, key?: string): void => {
    if (key === 'ticks') return;
    if (typeof x === 'string') out.push(x);
    else if (Array.isArray(x)) {
      if (x.length && typeof x[0] === 'number') return;
      x.forEach((y) => walk(y));
    } else if (x && typeof x === 'object') for (const [k, y] of Object.entries(x)) walk(y, k);
  };
  walk(m.scene);
  return out;
}
function appears(token: string, h: string): boolean {
  for (let i = h.indexOf(token); i >= 0; i = h.indexOf(token, i + 1)) {
    const before = i > 0 ? h[i - 1]! : ' ';
    const after = h[i + token.length] ?? ' ';
    if (!/[\d.−+]/.test(before) && !/\d/.test(after)) return true;
  }
  return false;
}
const NUMBER_RE = /[−+]?\d+(?:\.\d+)?(?:\s?(?:kHz|Hz|dB|mA|mW|kΩ|Ω|mV|V|°|nF|µF|ms|W)(?![A-Za-z]))?/g;
function missingNumbers(text: string, lesson: AnyRec, m: AnyRec): string[] {
  const hay = displayStrings(lesson, m);
  const labels: string[] = lesson.interaction.controls.map((c: AnyRec) => c.label);
  const skip = new RegExp(`(?:\\bLesson|\\babout|(?:^|[^A-Za-z-])(?:${labels.map((l) => l.replace(/[^A-Z ]/g, '')).join('|')}))\\s$`);
  const missing: string[] = [];
  for (const sentence of text.split(/(?<=\.)\s+/)) {
    for (const clause of sentence.split(/[,:;]\s+/)) {
      let body = clause;
      const cond = /^(.*?)\s(?:at LINE|from)\s(\d+ Hz)\.?$/.exec(clause);
      if (cond) {
        if (cond[2] !== m.scene.rectifier?.lineLabel) continue;
        body = cond[1]!;
      }
      for (const t of body.matchAll(NUMBER_RE)) {
        if (skip.test(body.slice(0, t.index))) continue;
        if (!hay.some((h) => appears(t[0], h))) missing.push(t[0]);
      }
    }
  }
  return missing;
}

/* ── the two benches ────────────────────────────────────────────────────── */

const B11: Bench = { num: 11, lesson: LESSON_11, start: M11.START_11, controls: M11.CONTROLS_11, model: M11.model11, settle: M11.settle11, guide: GUIDE_11 };
const B12: Bench = { num: 12, lesson: LESSON_12, start: M12.START_12, controls: M12.CONTROLS_12, model: M12.model12, settle: (v) => v, guide: GUIDE_12 };

/** FREQ values that reach every printed point and region: the ends, every cutoff stop, between. */
const FREQS_11 = [20, 63.25, 159.2, 632.5, 1592, 1751, 6325, 10_000, 15_920, 17_510, 20_000];
const ALL_11 = combos(B11, FREQS_11);
const ALL_12 = combos(B12, []);

/** The two phone panels (lead's width ruling 2026-12-15): a 360 dp phone and a 375 dp phone. */
const PHONES: readonly number[] = [PG.NARROW_PANEL_W, PG.PHONE_PANEL_W];
const SIZES: readonly [number, number, number][] = [
  ...PHONES.flatMap((w) => [150, 200, 280].map((h) => [w, h, 1] as [number, number, number])),
  [800, 500, 1.6],
];

/* ══ 1. the sheets ═════════════════════════════════════════════════════ */

describe('1. the schematics: every view and setting, sheet rules and label clashes', () => {
  const cases: [string, AnyRec, string][] = [
    ...ALL_11.map((v) => ['11', M11.model11(v).scene.circuit.sheet, JSON.stringify(v)] as [string, AnyRec, string]),
    ...ALL_12.map((v) => ['12', M12.model12(v).scene.sheet, JSON.stringify(v)] as [string, AnyRec, string]),
  ];
  it('sheetProblems is empty for every sheet', () => {
    for (const [n, sheet, tag] of cases) assert.deepEqual(SH.sheetProblems(sheet), [], `L${n} ${tag}`);
  });
  for (const [w, h, ts] of SIZES) {
    it(`no label clash at ${w} × ${h}, text scale ${ts}`, () => {
      for (const [n, sheet, tag] of cases) assert.deepEqual(SG.labelClashes(SG.layoutSheet(sheet, w, h, ts)), [], `L${n} ${tag}`);
    });
  }
  it('the least heights the layout files use are true: every sheet clash-free there on both phone panels, one clashes 2 points under at 338 wide', () => {
    const check = (sheets: AnyRec[], minH: number, name: string) => {
      for (const w of PHONES) for (const s of sheets) assert.deepEqual(SG.labelClashes(SG.layoutSheet(s, w, minH, 1)), [], `${name} at ${w} × ${minH}`);
      assert.ok(sheets.some((s) => SG.labelClashes(SG.layoutSheet(s, PG.NARROW_PANEL_W, minH - 2, 1)).length > 0), `${name}: ${minH} is not the least height`);
    };
    check(ALL_11.map((v) => M11.model11(v).scene.circuit.sheet), L11.SHEET_MIN_H_11, 'L11');
    check(ALL_12.filter((v) => v.view === 'led').map((v) => M12.model12(v).scene.sheet), L12.SHEET_MIN_H_12_LED, 'L12 LED');
    check(ALL_12.filter((v) => v.view === 'rectifier').map((v) => M12.model12(v).scene.sheet), L12.SHEET_MIN_H_12_RECT, 'L12 RECTIFIER');
  });
  it('what each sheet draws', () => {
    const at11 = (o: Values) => M11.model11({ ...M11.START_11, ...o }).scene.circuit.sheet;
    const kinds = (s: AnyRec) => s.parts.map((p: AnyRec) => p.kind).sort();
    assert.deepEqual(kinds(at11({})), ['capacitor', 'reference', 'resistor', 'source_ac', 'terminal']);
    assert.deepEqual(kinds(at11({ load: 'r10k' })), ['capacitor', 'reference', 'resistor', 'resistor', 'source_ac', 'terminal']);
    assert.equal(at11({ type: 'low_pass' }).parts.find((p: AnyRec) => p.at.x === 4 && p.at.y === 1).kind, 'resistor', 'LOW-PASS: R in the path, C to REF');
    assert.equal(at11({ type: 'high_pass' }).parts.find((p: AnyRec) => p.at.x === 4 && p.at.y === 1).kind, 'capacitor', 'HIGH-PASS: C in the path, R to REF');
    const at12 = (o: Values) => M12.model12({ ...M12.START_12, ...o }).scene.sheet;
    const led = at12({ power: 'on' });
    assert.equal(led.parts.find((p: AnyRec) => p.kind === 'led').look, 'lit');
    assert.equal(led.parts.find((p: AnyRec) => p.kind === 'source_dc').value, '5 V');
    assert.equal(led.parts.find((p: AnyRec) => p.kind === 'resistor').value, '330 Ω');
    assert.equal(at12({ power: 'on', led: 'reversed' }).parts.find((p: AnyRec) => p.kind === 'led').look, undefined, 'reversed: dark');
    assert.equal(at12({ power: 'on', led: 'reversed' }).parts.find((p: AnyRec) => p.kind === 'led').rot, 270, 'reversed: the triangle points back up');
    assert.equal((at12({ power: 'on' }).arrows ?? []).length, 2, 'current arrows while lit');
    assert.equal((at12({ power: 'on', led: 'reversed' }).arrows ?? []).length, 0, 'no arrows with no current');
    assert.ok(at12({ resistor: 'none' }).tags.some((t: AnyRec) => t.text === 'NONE REFUSED'));
    assert.equal(at12({ resistor: 'none' }).parts.find((p: AnyRec) => p.kind === 'resistor').value, '330 Ω', 'the resistor stays drawn');
    const half = at12({ view: 'rectifier' });
    const full = at12({ view: 'rectifier', rectifier: 'full', capacitor: 'in' });
    assert.equal(half.parts.filter((p: AnyRec) => p.kind === 'diode').length, 1);
    assert.equal(full.parts.filter((p: AnyRec) => p.kind === 'diode').length, 4);
    assert.equal(full.parts.find((p: AnyRec) => p.kind === 'capacitor_polar').value, '100 µF');
    assert.equal(full.parts.find((p: AnyRec) => p.id === 'rl').value, '1 kΩ');
    assert.equal(half.parts.find((p: AnyRec) => p.kind === 'capacitor_polar'), undefined);
    assert.equal(half.parts.find((p: AnyRec) => p.kind === 'source_ac').value, '6 V PEAK'); // FX4, EX-D-001
  });
});

/* ══ 2. the panels ═════════════════════════════════════════════════════ */

function graphClashes(spec: AnyRec, w: number, h: number, ts: number): string[] {
  const endY = (c: AnyRec) => {
    for (let i = c.points.length - 1; i >= 0; i--) {
      const p = c.points[i];
      if (Number.isFinite(p.x) && Number.isFinite(p.y) && p.x >= spec.x.min && p.x <= spec.x.max && (spec.x.scale !== 'log' || p.x > 0)) return p.y;
    }
    return undefined;
  };
  const shown = spec.curves.slice(0, 3);
  const L = PG.graphLayout(w, h, ts, { x: spec.x, y: spec.y }, { title: spec.title, markerText: spec.marker?.label, curves: shown.map((c: AnyRec) => ({ label: c.label, endY: endY(c), ink: c.ink })) });
  return PG.labelClashes(L);
}
function scopeClashes(spec: AnyRec, w: number, h: number, ts: number): string[] {
  const specs = spec.traces.slice(0, 3).map((t: AnyRec) => {
    const e = PG.traceExtent(t.samples, t.voltsPerDiv, t.zeroDiv);
    return { label: t.label, scale: PG.voltsPerDivText(t.voltsPerDiv), zeroDiv: t.zeroDiv, endDiv: e.endDiv, offTop: e.offTop, offBottom: e.offBottom, ink: t.ink };
  });
  return PG.labelClashes(PG.scopeLayout(w, h, ts, { traces: specs, timeBase: PG.timePerDivText(spec.timePerDiv), caption: spec.caption, note: spec.note, trigger: null }));
}
function graphPlotH(spec: AnyRec, w: number, h: number, ts: number): number {
  const endY = (c: AnyRec) => c.points.at(-1).y;
  return PG.graphLayout(w, h, ts, { x: spec.x, y: spec.y }, { title: spec.title, markerText: spec.marker?.label, curves: spec.curves.map((c: AnyRec) => ({ label: c.label, endY: endY(c), ink: c.ink })) }).plot.h;
}

describe('2. the graph and the scope with this bench’s content; the drawing fits its stage', () => {
  it('Lesson 11 graph: every setting, no label clash on both phone panels at the kit’s least height', () => {
    const h = PG.minHeight('graph');
    for (const w of PHONES) for (const v of ALL_11) assert.deepEqual(graphClashes(M11.model11(v).scene.graph.panel, w, h, 1), [], `${w}: ${JSON.stringify(v)}`);
  });
  it('Lesson 11 scope (VIEW WAVES): every setting, no label clash on both phone panels at the kit’s least height; 2 to 10 cycles across', () => {
    const h = PG.minHeight('scope');
    for (const v of ALL_11) {
      const tr = M11.model11(v).scene.traces;
      for (const w of PHONES) assert.deepEqual(scopeClashes(tr.panel, w, h, 1), [], `${w}: ${JSON.stringify(v)}`);
      const cycles = 10 * tr.panel.timePerDiv * Number(v.freq);
      assert.ok(cycles >= 2 && cycles <= 10.5, `${cycles} cycles at ${v.freq} Hz`);
      assert.deepEqual(tr.panel.traces.map((t: AnyRec) => [t.label, t.ink]), [['CH1 IN', 'a'], ['CH2 OUT', 'b']]);
    }
  });
  it('Lesson 12 scope (VIEW RECTIFIER): every setting, no label clash on both phone panels at the kit’s least height', () => {
    const h = PG.minHeight('scope');
    for (const v of ALL_12) {
      const sc = M12.model12(v).scene.rectifier.scope;
      for (const w of PHONES) assert.deepEqual(scopeClashes(sc, w, h, 1), [], `${w}: ${JSON.stringify(v)}`);
      assert.deepEqual(sc.traces.map((t: AnyRec) => [t.label, t.ink]), [['CH1 SOURCE', 'a'], ['CH2 OUT', 'b']]);
      for (const t of sc.traces) assert.equal(t.samples.length, M12.TRACE_POINTS - 1, 'sample i sits at i ÷ n of the width');
    }
    // CH2 OUT is the capacitor's voltage when it is IN
    const on = M12.model12({ ...M12.START_12, power: 'on', view: 'rectifier', rectifier: 'full', capacitor: 'in' }).scene.rectifier;
    assert.deepEqual(on.scope.traces[1].samples, on.trace.smoothed.slice(0, -1));
    assert.equal(on.scope.caption, '6 V PEAK AC · 60 Hz'); // FX4, EX-D-001
  });

  const stageCases: [string, Bench, Values, number][] = [
    ['L11 CIRCUIT', B11, { view: 'circuit' }, LESSON_11.figure.key.length],
    ['L11 WAVES', B11, { view: 'waves' }, LESSON_11.figure.key.length],
    ['L12 LED', B12, { view: 'led' }, LESSON_12.figure.key.length],
    ['L12 RECTIFIER', B12, { view: 'rectifier' }, LESSON_12.figure.key.length],
  ];
  for (const [w, h, ts] of [...PHONES.map((x) => [x, 300, 1] as const), [800, 500, 1.6] as const]) {
    it(`rule E3: one drawing panel per view fits a ${w} × ${h} stage beside its KEY (text scale ${ts}); every part keeps its least height and lays out with no clash`, () => {
      for (const [name, b, over, keyN] of stageCases) {
        const L = b.lesson;
        const view = String(over.view);
        const mins = b.num === 11 ? L11.drawingMins11(view) : L12.drawingMins12(view);
        const minScene = mins.minH * ts;
        const S = stageSplit(w, h, ts, keyN, L.figure.key, minScene);
        assert.ok(S.scene.h >= minScene - 1e-9, `${name}: the drawing gets ${S.scene.h}, needs ${minScene}`);
        assert.ok(S.key.shown >= 40 - 1e-9, `${name}: the KEY keeps its 40`);
        const sceneH = S.scene.h;
        for (const v of (b.num === 11 ? ALL_11 : ALL_12).filter((x) => x.view === view)) {
          const m = b.model(v);
          if (b.num === 11) {
            const hs = L11.drawingHeights11(view, sceneH, ts);
            assert.ok(hs.upper >= mins.upperMin * ts - 1e-9 && hs.graph >= mins.graphMin * ts - 1e-9, `${name}: ${JSON.stringify(hs)}`);
            if (view === 'circuit') assert.deepEqual(SG.labelClashes(SG.layoutSheet(m.scene.circuit.sheet, w, hs.upper, ts)), [], `${name} sheet ${JSON.stringify(v)}`);
            else assert.deepEqual(scopeClashes(m.scene.traces.panel, w, hs.upper, ts), [], `${name} scope ${JSON.stringify(v)}`);
            assert.deepEqual(graphClashes(m.scene.graph.panel, w, hs.graph, ts), [], `${name} graph ${JSON.stringify(v)}`);
          } else {
            const hs = L12.drawingHeights12(view, sceneH, ts);
            assert.ok(hs.sheet >= mins.sheetMin * ts - 1e-9 && hs.scope >= mins.scopeMin * ts - 1e-9, `${name}: ${JSON.stringify(hs)}`);
            assert.deepEqual(SG.labelClashes(SG.layoutSheet(m.scene.sheet, w, hs.sheet, ts)), [], `${name} sheet ${JSON.stringify(v)}`);
            if (mins.scope) assert.deepEqual(scopeClashes(m.scene.rectifier.scope, w, hs.scope, ts), [], `${name} scope ${JSON.stringify(v)}`);
          }
        }
      }
    });
  }
  it('the phone (lead 2026-12-15): at 338 × 255 and 353 × 255 the graph’s plot is at least 70 dp tall in both Lesson 11 views, every setting; the upper canvas gets its least height plus a little, no more', () => {
    for (const view of ['circuit', 'waves']) {
      const d = L11.drawingMins11(view);
      const hs = L11.drawingHeights11(view, 255, 1);
      assert.equal(hs.upper, d.upperMin + L11.UPPER_SLACK_11);
      for (const v of ALL_11.filter((x) => x.view === view)) {
        for (const w of PHONES) {
          const plot = graphPlotH(M11.model11(v).scene.graph.panel, w, hs.graph, 1);
          assert.ok(plot >= 70, `${view} at ${w} ${JSON.stringify(v)}: the plot is ${plot.toFixed(1)} dp`);
        }
      }
    }
    // VIEW WAVES: the graph's title words move to the scope's note
    const w = M11.model11({ ...M11.START_11, view: 'waves', type: 'low_pass', freq: 15_000 }).scene;
    assert.equal(w.graph.panel.title, undefined);
    assert.equal(w.traces.panel.note, '10 kHz: −16.07 dB · 20 kHz: −22.01 dB');
    assert.equal(M11.model11({ ...M11.START_11, type: 'low_pass', freq: 15_000 }).scene.graph.panel.title, w.traces.panel.note);
    assert.equal(M11.model11(M11.START_11).scene.traces.panel.note, undefined);
    assert.equal(L12.drawingHeights12('rectifier', 255, 1).scope, 255 - L12.drawingHeights12('rectifier', 255, 1).sheet);
    assert.ok(L12.drawingHeights12('rectifier', 300, 1).sheet === L12.SHEET_MIN_H_12_RECT + L12.SHEET_SLACK_12);
  });
  for (const [w, ts] of [...PHONES.map((x) => [x, 1] as const), [800, 1.6] as const]) {
    it(`no clash in any view from the panel’s minH up to 300 × ts, ${w} wide, text scale ${ts}; every part keeps its least height`, () => {
      const views: [Bench, string][] = [[B11, 'circuit'], [B11, 'waves'], [B12, 'led'], [B12, 'rectifier']];
      for (const [b, view] of views) {
        const mins = b.num === 11 ? L11.drawingMins11(view) : L12.drawingMins12(view);
        const lo = Math.ceil(mins.minH * ts);
        const hi = 300 * ts;
        const heights = [lo, ...Array.from({ length: Math.ceil((hi - lo) / 3) }, (_, k) => lo + 3 * (k + 1)).filter((x) => x < hi), hi];
        const settings = (b.num === 11 ? ALL_11 : ALL_12).filter((x) => x.view === view);
        for (const h of heights) {
          for (const v of settings) {
            const m = b.model(v);
            const tag = `L${b.num} ${view} ${w} × ${h}: ${JSON.stringify(v)}`;
            if (b.num === 11) {
              const hs = L11.drawingHeights11(view, h, ts);
              assert.ok(hs.upper >= mins.upperMin * ts - 1e-9 && hs.graph >= mins.graphMin * ts - 1e-9, tag);
              if (view === 'circuit') assert.deepEqual(SG.labelClashes(SG.layoutSheet(m.scene.circuit.sheet, w, hs.upper, ts)), [], tag);
              else assert.deepEqual(scopeClashes(m.scene.traces.panel, w, hs.upper, ts), [], tag);
              assert.deepEqual(graphClashes(m.scene.graph.panel, w, hs.graph, ts), [], tag);
            } else {
              const hs = L12.drawingHeights12(view, h, ts);
              assert.ok(hs.sheet >= mins.sheetMin * ts - 1e-9 && hs.scope >= mins.scopeMin * ts - 1e-9, tag);
              assert.deepEqual(SG.labelClashes(SG.layoutSheet(m.scene.sheet, w, hs.sheet, ts)), [], tag);
              if (mins.scope) assert.deepEqual(scopeClashes(m.scene.rectifier.scope, w, hs.scope, ts), [], tag);
            }
          }
        }
      }
    });
  }
  /** BezelReadouts' own measure (as test/electronicsBenchAPass2): Share Tech Mono at 0.6 em, the value at 13.5 pt,
   *  the sub line at 11 pt, in a cell 17 px narrower than its share; the strip is the panel less 19 (359 → 340). */
  it('every bezel value and sub line either bench can show fits whole in its cell on the 338 panel', () => {
    const strip = PG.NARROW_PANEL_W - 19;
    const fitsCell = (text: string, size: number, cellW: number) => [...text].length * size * 0.6 <= cellW - 17 - 1.2;
    for (const [b, all] of [[B11, ALL_11], [B12, ALL_12]] as const) {
      for (const v of all) {
        const bz = b.model(v).bezel;
        const total = bz.reduce((a: number, x: AnyRec) => a + (x.flex ?? 1), 0);
        for (const x of bz) {
          const cellW = (strip * (x.flex ?? 1)) / total;
          assert.ok(fitsCell(x.v, 13.5, cellW), `L${b.num} ${x.k} "${x.v}" in ${cellW.toFixed(1)} px (${JSON.stringify(v)})`);
          if (x.sub) assert.ok(fitsCell(x.sub, 11, cellW), `L${b.num} ${x.k} sub "${x.sub}" in ${cellW.toFixed(1)} px (${JSON.stringify(v)})`);
        }
      }
    }
  });
  it('the drawing is ONE panel holding at most two canvases (rule E3: at most three panels)', () => {
    assert.ok(L11.drawingMins11('circuit').minH <= 260 && L11.drawingMins11('waves').minH <= 260);
    assert.ok(L12.drawingMins12('led').minH <= 260 && L12.drawingMins12('rectifier').minH <= 260);
    assert.equal(L12.drawingMins12('led').scope, false);
    assert.equal(L11.drawingMins11('waves').upper, 'scope');
  });
});

/* ══ 3. the bench files ════════════════════════════════════════════════ */

describe('3. the bench files draw only what the model built', () => {
  const EXPECT_KEY: Record<number, string[]> = {
    11: ["keySwatch('source_ac')", "keySwatch('resistor')", "keySwatch('capacitor')", "keySwatch('terminal')", "keySwatch('resistor')", "keySwatch('reference')", "panelSwatch('curve_c')", "panelSwatch('marker_dot')", "panelSwatch('curve_c', { dashed: true })", "panelSwatch('trace_a')", "panelSwatch('trace_b')", "panelSwatch('zero_marker')"],
    12: ["keySwatch('diode')", "keySwatch('led')", "keySwatch('resistor')", "keySwatch('source_dc')", "keySwatch('source_ac')", "keySwatch('diode')", "keySwatch('capacitor_polar')", "keySwatch('terminal')", "keySwatch('reference')", "keySwatch('current_arrow')", "panelSwatch('trace_a')", "panelSwatch('trace_b')", "panelSwatch('zero_marker')"],
  };
  for (const n of [11, 12]) {
    const src = read(`${DIR}/benches/lesson${n}.tsx`);
    const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    it(`Lesson ${n}: no Math., no engine import, no number formatting, no number`, () => {
      assert.doesNotMatch(code, /\bMath\./);
      assert.doesNotMatch(code, /from ['"][^'"]*engine\//);
      assert.doesNotMatch(code, /\bfmt[A-Z]\w*|toFixed|toPrecision|toLocaleString|Intl\./);
      const body = code.replace(/^import .*$/gm, '');
      assert.doesNotMatch(body, /(?<![A-Za-z_\d])\d/, 'a number in the bench file');
    });
    it(`Lesson ${n}: states, readouts, summary and KEY marks passed on unchanged; the panel anchored ew.${n}.drawing`, () => {
      assert.match(code, /states: m\.states, (\.\.\.\(m\.refused \? \{ refused: true \} : null\), )?bezel: m\.bezel, summary: m\.summary, keyHere: m\.keyHere/);
      assert.match(code, new RegExp(`anchor: ewAnchor\\(LESSON_${n}\\.num, 'drawing'\\)`));
      const anchors = n === 11 ? M11.ANCHORS_11 : M12.ANCHORS_12;
      assert.deepEqual([...anchors], ['drawing']);
    });
    it(`Lesson ${n}: one KEY mark per KEY line, in order, the drawing’s own marks`, () => {
      const block = new RegExp(`const KEY_CELLS_${n}: readonly KeyCell\\[\\] = \\[([\\s\\S]*?)\\n\\];`).exec(code);
      assert.ok(block, 'the KEY list');
      const marks = block![1].split('\n').map((l) => l.trim().replace(/,$/, '')).filter(Boolean);
      assert.deepEqual(marks, EXPECT_KEY[n]);
      const L = n === 11 ? LESSON_11 : LESSON_12;
      assert.equal(marks.length, L.figure.key.length);
    });
  }
  it('the inks match: the graph’s curve and cutoff line are ink c; CH1 is ink a and CH2 ink b on both scopes', () => {
    const g = M11.model11(M11.START_11).scene.graph.panel;
    assert.deepEqual(g.curves.map((c: AnyRec) => [c.ink, !!c.dashed]), [['c', false], ['c', true]]);
    assert.ok(/^Curve:/.test(LESSON_11.figure.key[6]) && /^Dashed line:/.test(LESSON_11.figure.key[8]));
    assert.ok(/^CH1 IN:/.test(LESSON_11.figure.key[9]) && /^CH2 OUT:/.test(LESSON_11.figure.key[10]));
    assert.ok(/^CH1 SOURCE:/.test(LESSON_12.figure.key[10]) && /^CH2 OUT:/.test(LESSON_12.figure.key[11]));
  });
});

/* ══ 4. the guides ═════════════════════════════════════════════════════ */

/** The short forms that need writing out wherever a guide uses one. */
const SHORT_FORMS = ['dB', 'Hz', 'kHz', 'kΩ', 'Ω', 'nF', 'µF', 'V', 'mA', 'mW', 'AC', 'DC', 'LED', 'RL', 'REF', 'CH1', 'CH2', 'R', 'C', 'I', 'P', 'ms', 'OL'];

const flatRule = (r: AnyRec): AnyRec[] => ('all' in r ? r.all.flatMap(flatRule) : [r]);
const holdsAll = (rules: AnyRec[], s: AnyRec) => rules.every((r) => leafHolds(r, s));

for (const b of [B11, B12]) {
  const n = b.num;
  const L = b.lesson;
  const bare = buildEwWalk(L, b.guide.map);
  const walk = finishGuide(bare, b.guide.finish);
  const labels = L.interaction.controls.map((c: AnyRec) => c.label);

  describe(`4. Lesson ${n}’s guide`, () => {
    it('the shared guide checks pass; the ending and free-play lines are the lab’s', () => {
      assert.deepEqual(guideProblems(bare, walk, b.guide.finish, { labels, endNext: EW_END_NEXT }), []);
      assert.equal(b.guide.finish.endNext, EW_END_NEXT);
      assert.equal(b.guide.finish.freePlay, EW_FREE_PLAY);
      assert.equal(b.guide.num, n);
    });
    it('the dock map lists exactly the page’s controls, each of its kind', () => {
      assert.deepEqual(b.guide.map.dock, Object.fromEntries(b.controls.map((c) => [c.id, c.kind])));
      for (const t of L.tour) assert.ok(b.guide.map.titles[t.id], `${t.id}: no title`);
    });
    it('every spot is a dock control of its kind, the readouts, or a named page spot', () => {
      const list = (a: unknown): string[] => (a == null ? [] : Array.isArray(a) ? a : [a as string]);
      const all = [
        ...walk.tour.flatMap((c: AnyRec) => [...list(c.anchor), ...list(c.tapTargets), ...list(c.introduces)]),
        ...walk.steps.flatMap((s: AnyRec) => [...list(s.anchor), ...list(s.noticeAnchor), ...list(s.tapTargets)]),
        ...list(walk.introduces),
      ];
      const anchors = n === 11 ? M11.ANCHORS_11 : M12.ANCHORS_12;
      const locals = new Set([...anchors, 'key', 'task', 'checks']);
      for (const a of new Set(all)) {
        if (a === 'readouts') continue;
        const rack = /^(key|lane):(.+)$/.exec(a);
        if (rack) {
          const kind = b.guide.map.dock[rack[2]];
          assert.ok(kind, `${a}: not a dock control`);
          assert.equal(rack[1], kind === 'slider' || kind === 'steps' ? 'lane' : 'key', a);
          continue;
        }
        const m = new RegExp(`^ew\\.${n}\\.(.+)$`).exec(a);
        assert.ok(m && locals.has(m[1]), `${a}: not a spot on the page`);
      }
      // a slider's spot is its lane
      if (n === 11) assert.equal(ewAnchorFor(11, b.guide.map, 'ew.11.freq'), 'lane:freq');
    });
    it('every short form the guide uses is in its list, and the first card that uses it writes it out', () => {
      const texts = [...inOrder(walk), ...anyTime(walk)];
      for (const abbr of SHORT_FORMS) {
        const used = texts.some((t: AnyRec) => tokenOf(abbr).test(t.text));
        if (used) assert.ok(walk.abbreviations?.[abbr], `${abbr} is used but not written out in the list`);
      }
    });
    it('every on-screen name a step tells the student to use is on the page (as test/walkthroughElectronics section 5)', () => {
      const withoutGuide = (data: string) => data.replace(/\n  tour: \[[\s\S]*?\n  \],/, '').replace(/\n  walkthrough: \[[\s\S]*?\n  \],/, '');
      const src = [withoutGuide(read(`${DIR}/data/lesson${n}.ts`)), read(`${DIR}/benches/lesson${n}Model.ts`), read(`${DIR}/benches/lesson${n}.tsx`), read(`${DIR}/pages/BenchLessonPage.tsx`)].join('\n');
      for (const q of quotedNames(walk)) assert.ok(src.includes(q), `“${q}” is not on the page`);
      for (const c of capsNames(walk)) assert.ok(src.includes(c), `${c} is not on the page`);
    });
    it('every rule names a setting the page reports', () => {
      const names = new Set([...b.controls.map((c) => c.id), 'state', 'refused', 'picks']);
      for (const s of walk.steps) for (const r of [...(s.done ? [s.done] : []), ...(s.keep ?? []).map((k: AnyRec) => k.rule)]) for (const leaf of ruleLeaves(r)) assert.ok(names.has(leaf.param ?? leaf.state), `${s.id}: ${JSON.stringify(leaf)}`);
    });

    /** Puts the kept settings right in the order a student can (POWER OFF first, VIEW, the rest, POWER ON last),
     *  then does the DO; returns every state on the way and when the step turned DONE. */
    function playStep(step: AnyRec, from: Values, runner: AnyRec): { v: Values; doneAt: Values | null } {
      let v = { ...from };
      let doneAt: Values | null = null;
      const push = (id: string, x: string | number) => {
        if (doneAt) return;
        if (String(v[id]) === String(x)) return;
        v = change(b, v, id, x);
        if (runner.setState(reported(b, v))) doneAt = { ...v };
      };
      const kept = (step.keep ?? []).flatMap((k: AnyRec) => flatRule(k.rule));
      const own = flatRule(step.done).filter((r) => !kept.some((k: AnyRec) => JSON.stringify(k) === JSON.stringify(r)));
      const want = [...kept, ...own];
      const circuitWrong = want.some((r: AnyRec) => b.controls.find((c) => c.id === r.param)?.circuit && String(v[r.param]) !== String(r.eq));
      if (circuitWrong && BT.isPowered(v)) push('power', 'off');
      for (const r of want) if (r.param === 'view') push('view', r.eq);
      for (const r of want) if (r.param !== 'view' && r.param !== 'power' && b.controls.find((c) => c.id === r.param)?.circuit) push(r.param, r.eq);
      for (const r of want) if (r.param !== 'view' && r.param !== 'power' && !b.controls.find((c) => c.id === r.param)?.circuit) push(r.param, r.eq);
      for (const r of want) if (r.param === 'power') push('power', r.eq);
      return { v, doneAt };
    }

    it('WALKED IN ORDER from START (rule 69, way 1): each step turns DONE on its own DO or a kept setting, and the NOTICE’s numbers are on the display then', () => {
      let v: Values = { ...b.start };
      const runner = createWalkRunner(walk, reported(b, v));
      while (runner.view().kind !== 'do') runner.next();
      for (const step of walk.steps) {
        const view = runner.view();
        assert.equal(view.kind, 'do');
        assert.equal(view.step.id, step.id);
        const { v: after, doneAt } = playStep(step, v, runner);
        assert.ok(doneAt, `${step.id}: never DONE (at ${JSON.stringify(after)})`);
        assert.ok(holdsAll(flatRule(step.done), reported(b, doneAt!)), `${step.id}: DONE with its rule broken`);
        assert.deepEqual(missingNumbers(step.notice, L, b.model(doneAt!)), [], `${step.id}: NOTICE at ${JSON.stringify(doneAt)}`);
        v = doneAt!;
      }
      assert.equal(runner.view().kind, 'free');
    });

    it('WALKED WITH SETTINGS LEFT WRONG (rule 69, way 2): from every step, each kept setting wrong, the DO alone never turns the step DONE; following the card does', () => {
      for (const [i, step] of walk.steps.entries()) {
        const kept = (step.keep ?? []).flatMap((k: AnyRec) => flatRule(k.rule));
        if (!kept.length) continue;
        // every kept setting on another value (a slider far from its kept value)
        let wrong: Values = { ...b.start };
        for (const r of kept) {
          const c = b.controls.find((x) => x.id === r.param)!;
          wrong[r.param] = c.kind === 'slider' ? (Number(r.eq) > 1000 ? 100 : 3000) : c.options.find((o: AnyRec) => o.id !== r.eq).id;
        }
        wrong = b.settle(wrong, 'type');
        const idx = runner0Index(walk, step.id);
        const runner = createWalkRunner(walk, reported(b, wrong), idx);
        assert.equal(runner.view().step.id, step.id);
        // the DO alone, where the page allows it now
        const own = flatRule(step.done).filter((r) => !kept.some((k: AnyRec) => JSON.stringify(k) === JSON.stringify(r)));
        let v = wrong;
        for (const r of own) {
          if (lockOf(b, r.param, v)) continue;
          v = change(b, v, r.param, r.eq);
          assert.equal(runner.setState(reported(b, v)), false, `${step.id}: DONE by the DO alone with ${JSON.stringify(v)}`);
        }
        // the card's "First, …" lines, then the DO
        const { doneAt } = playStep(step, v, runner);
        assert.ok(doneAt, `${step.id}: never DONE from ${JSON.stringify(wrong)}`);
        assert.ok(holdsAll(kept, reported(b, doneAt!)), `${step.id}: DONE with a kept setting wrong`);
        assert.deepEqual(missingNumbers(step.notice, L, b.model(doneAt!)), [], `${step.id}: NOTICE at ${JSON.stringify(doneAt)}`);
        void i;
      }
    });
  });
}

function runner0Index(walk: AnyRec, stepId: string): number {
  const r = createWalkRunner(walk, {});
  return r.items.findIndex((it: AnyRec) => it.kind === 'step' && it.step.id === stepId);
}

/* ══ 5. the screen guides ══════════════════════════════════════════════ */

describe('5. the "explain this screen" guides', () => {
  const words = (t: string) => t.trim().split(/\s+/).length;
  for (const b of [B11, B12]) {
    it(`Lesson ${b.num}: intro within its word caps; five sections of 2 to 5 lines; no arrow, dash or "recommend"`, () => {
      const g = b.guide.screen;
      assert.ok(words(g.intro.learning) <= 30, `learning: ${words(g.intro.learning)} words`);
      assert.ok(words(g.intro.start) <= 40, `start: ${words(g.intro.start)} words`);
      for (const k of ['seeing', 'control', 'changes', 'teaches', 'tryThis']) assert.ok(g[k].length >= 2 && g[k].length <= 5, `${k}: ${g[k].length} lines`);
      const all = JSON.stringify(g);
      assert.doesNotMatch(all, /[→←↑↓▸►]|\brecommend|--| - /i);
      // every ALL-CAPS name is an on-screen name of this page
      const onPage = new Set<string>([...b.lesson.interaction.controls.flatMap((c: AnyRec) => [c.label]), ...b.controls.flatMap((c) => (c.options ?? []).map((o: AnyRec) => o.label)), ...b.model(b.start).bezel.map((x: AnyRec) => x.k)]);
      for (const v of combos(b, [20])) for (const x of b.model(v).bezel) onPage.add(x.k);
      const extra = b.num === 11 ? ['CH1 IN', 'CH2 OUT', 'OUT', 'REF', 'RL', 'LOG'] : ['CH1 SOURCE', 'CH2 OUT', 'REF', 'RL', 'LED', 'AC', 'DC'];
      const text = all.replace(new RegExp(`\\b(?:${extra.map((e) => e.replace(/ /g, '\\s')).join('|')})\\b`, 'g'), '');
      for (const name of text.match(/\b[A-Z][A-Z-]{2,}(?:\s[A-Z][A-Z-]{2,})*\b/g) ?? []) {
        const parts = name.split(/\s+/);
        assert.ok(parts.every((p) => [...onPage].some((o) => o.split(/[\s/]+/).includes(p))), `${name} is not on the page`);
      }
    });
  }
  it('Lesson 11: every START and TRY THIS number is what the model prints', () => {
    const g = GUIDE_11.screen;
    const read = (o: Values) => Object.fromEntries(M11.model11({ ...M11.START_11, ...o }).bezel.map((x: AnyRec) => [x.k, x.v]));
    const has = (line: string, s: string) => assert.ok(line.includes(s), `"${s}" not in: ${line}`);
    const hp = read({ freq: 1592 });
    has(g.intro.start, hp.CUTOFF);
    has(g.intro.start, hp.LEVEL);
    has(g.intro.start, hp.PHASE);
    has(g.tryThis[0], read({ type: 'low_pass', freq: 20_000 }).LEVEL);
    has(g.tryThis[0], read({ type: 'low_pass', freq: 10_000 }).LEVEL);
    assert.equal(read({ r: 'r10k', c: 'c10n' }).CUTOFF, read({}).CUTOFF);
    has(g.tryThis[1], read({ r: 'r10k', c: 'c10n' }).CUTOFF);
    has(g.tryThis[2], read({ type: 'low_pass', load: 'r10k', freq: 20 }).CUTOFF);
    has(g.tryThis[2], read({ type: 'low_pass', load: 'r10k', freq: 20 }).LEVEL);
    has(g.teaches[0], M11.model11({ ...M11.START_11, freq: 1592, type: 'low_pass' }).scene.graph.cutoff.ratioLabel);
  });
  it('Lesson 12: every START and TRY THIS number is what the model prints; the drawing’s values are the ones named', () => {
    const g = GUIDE_12.screen;
    const read = (o: Values) => Object.fromEntries(M12.model12({ ...M12.START_12, ...o }).bezel.map((x: AnyRec) => [x.k, x.v]));
    const has = (line: string, s: string) => assert.ok(line.includes(s), `"${s}" not in: ${line}`);
    has(g.intro.start, read({ power: 'on' }).I);
    has(g.tryThis[0], read({ power: 'on' }).I);
    has(g.tryThis[0], read({ power: 'on' }).P);
    has(g.tryThis[1], read({ power: 'on', view: 'rectifier', rectifier: 'half' }).RATE);
    has(g.tryThis[1], read({ power: 'on', view: 'rectifier', rectifier: 'full' }).RATE);
    has(g.tryThis[2], read({ power: 'on', view: 'rectifier', rectifier: 'half' }).PEAK);
    has(g.tryThis[2], read({ power: 'on', view: 'rectifier', rectifier: 'full' }).PEAK);
    has(g.changes[0], read({ power: 'on', led: 'reversed' }).I);
    const s = M12.model12({ ...M12.START_12, power: 'on' }).scene;
    has(g.seeing[0], s.led.supplyLabel);
    has(g.seeing[0], s.led.resistorLabel);
    has(g.seeing[0], s.led.dropLabel);
    has(g.seeing[1], s.rectifier.sourceLabel);
    has(g.seeing[1], s.rectifier.loadLabel);
    has(g.seeing[1], M12.model12({ ...M12.START_12, view: 'rectifier', capacitor: 'in' }).scene.rectifier.capacitor.label);
  });
});
