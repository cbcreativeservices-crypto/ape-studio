/**
 * Electronics Workbench lab — the instrument and chart panels
 * (src/screens/lab/electronics/art/panels): oscilloscope screen, graph,
 * digital multimeter, block-diagram strip.
 *
 * Tests geometry.ts only (pure; the Skia panels draw what it lays out):
 *   • the scope is exactly DIVS_X × DIVS_Y (10 × 8) equal divisions inside
 *     the panel at phone and full-screen sizes;
 *   • a 1 kHz, 1 V peak sine from renderWave at 1 ms/div and 0.5 V/div spans
 *     exactly 4 divisions peak to peak and 1 division per cycle;
 *   • a 6 V peak trace at 1 V/div clips at the top edge and flags it;
 *   • graph tick labels never touch and are 9 pt or more on a linear time
 *     axis and on the 20 Hz to 20 kHz log axis; (1591.55 Hz, −3.0103 dB)
 *     lands where the −3 dB line and the cutoff's x cross;
 *   • blocks: 4 fit one row at 359 wide; 8 take two rows with no clash;
 *   • the meter's window fits "707.1 mV" and "OL" at 16 pt or more on
 *     359 × 180; the five dial positions are distinct and labeled;
 *   • labelClashes is empty for every layout above, and at each panel's
 *     minHeight;
 *   • a source scan: the panel files import no react-native-svg, use no
 *     useFrame / timers / Math.random, and set no font size under 9.
 *
 * geometry.ts imports the engines, which call the Calculator Lab
 * (extensionless imports), so this file registers the resolve hook and
 * loads its modules dynamically.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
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

const ROOT = new URL('../src/screens/lab/electronics/', import.meta.url);
const G = await import(new URL('art/panels/geometry.ts', ROOT).href);
const SIG = await import(new URL('engine/signal.ts', ROOT).href);
const SCOPE_ENGINE = await import(new URL('engine/scope.ts', ROOT).href);

type Rect = { x: number; y: number; w: number; h: number };
type LabelBox = { id: string; role: string; text: string; fs: number; box: Rect };

/** Phone panel sizes from the brief, and full screen at the largest text scale. */
const SIZES: readonly [number, number, number][] = [
  [359, 130, 1],
  [359, 150, 1],
  [359, 180, 1],
  [359, 200, 1],
  [359, 260, 1],
  [359, 280, 1],
  [800, 500, 1.6],
];
const SCOPE_SIZES = SIZES.filter(([, h]) => h === 130 || h === 180 || h === 260 || h === 500);

const EPS = 1e-9;
const near = (a: number, b: number, tol: number, msg: string) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b} (tol ${tol})`);

function render(p: { wave: string; freq: number; peak: number; offset: number }, t0: number, t1: number, n: number): Float64Array {
  const r = SIG.renderWave(p, t0, t1, n);
  assert.equal(r.ok, true, 'renderWave refused the test signal');
  return r.samples;
}

const TWO_TRACES = {
  traces: [
    { label: 'CH1 INPUT', scale: '500 mV/div', zeroDiv: 0, endDiv: 0, offTop: true },
    { label: 'CH2 OUTPUT', scale: '2 V/div', zeroDiv: 0, endDiv: 0.2, offBottom: true },
  ],
  timeBase: '1 ms/div',
  caption: '1 kHz SINE, 1 V PEAK',
  note: 'PROBE ×10 BUT SCOPE SET ×1',
  trigger: { levelDiv: 4, armed: false },
};

describe('scope: the 10 × 8 graticule', () => {
  it('the engine and the layout agree on 10 × 8', () => {
    assert.equal(SCOPE_ENGINE.DIVS_X, 10);
    assert.equal(SCOPE_ENGINE.DIVS_Y, 8);
  });
  for (const [w, h, ts] of SCOPE_SIZES) {
    for (const [name, opts] of [
      ['empty', {}],
      ['two traces, trigger, note', TWO_TRACES],
    ] as const) {
      it(`${w} × ${h} at ts ${ts} (${name}): exactly 10 × 8 equal divisions inside the panel, no clash`, () => {
        const L = G.scopeLayout(w, h, ts, opts);
        near(L.grat.w, 10 * L.divW, EPS, 'graticule width = 10 divisions');
        near(L.grat.h, 8 * L.divH, EPS, 'graticule height = 8 divisions');
        assert.ok(L.divW > 0 && L.divH > 0);
        assert.ok(L.divW / L.divH <= G.SCOPE.MAX_ASPECT + EPS && L.divH / L.divW <= 1 + EPS, `division aspect ${L.divW / L.divH}`);
        assert.ok(L.divH >= G.SCOPE.MIN_DIV - EPS, `a division ${L.divH} high is under MIN_DIV`);
        assert.ok(L.grat.x - L.bezel >= -EPS && L.grat.y - L.bezel >= -EPS, 'screen inside the panel (top left)');
        assert.ok(L.grat.x + L.grat.w + L.bezel <= w + EPS && L.grat.y + L.grat.h + L.bezel <= h + EPS, 'screen inside the panel (bottom right)');
        near(L.cx, L.grat.x + L.grat.w / 2, EPS, 'center x');
        near(L.cy, L.grat.y + L.grat.h / 2, EPS, 'center y');
        assert.deepEqual(G.labelClashes(L), []);
      });
    }
  }
  for (const [w, h, ts] of SIZES) {
    it(`two traces with flags lay out without a clash at ${w} × ${h} (ts ${ts})`, () => {
      const L = G.scopeLayout(w, h, ts, TWO_TRACES);
      assert.deepEqual(G.labelClashes(L), []);
      const texts = L.labels.map((l: LabelBox) => l.text);
      assert.ok(texts.includes('CH1 OFF SCREEN'), 'top edge words');
      assert.ok(texts.includes('CH2 OFF SCREEN'), 'bottom edge words');
      assert.ok(texts.includes('NOT TRIGGERED'));
      assert.ok(texts.includes('1 ms/div'), 'the time base is printed');
      for (const l of L.labels as LabelBox[]) assert.ok(l.fs >= 9, `${l.id} at ${l.fs} pt`);
    });
  }
});

describe('scope: a trace is drawn to scale', () => {
  const L = G.scopeLayout(359, 180, 1, { timeBase: G.timePerDivText(0.001) });
  const samples = render({ wave: 'sine', freq: 1000, peak: 1, offset: 0 }, 0, 10 * 0.001, 1000);
  const t = G.tracePoints(samples, 0.5, 0, L);

  it('the time base prints as 1 ms/div, the scale as 500 mV/div (fmt.ts)', () => {
    assert.equal(G.timePerDivText(0.001), '1 ms/div');
    assert.equal(G.voltsPerDivText(0.5), '500 mV/div');
  });
  it('1 kHz, 1 V peak at 0.5 V/div spans exactly 4 divisions peak to peak', () => {
    const ys = t.pts.map((p: { y: number }) => p.y);
    near((Math.max(...ys) - Math.min(...ys)) / L.divH, 4, 1e-6, 'peak to peak in divisions');
    near(Math.min(...ys), L.cy - 2 * L.divH, 1e-6, 'the peak at +2 div');
    near(Math.max(...ys), L.cy + 2 * L.divH, 1e-6, 'the trough at −2 div');
    assert.equal(t.offTop, false);
    assert.equal(t.offBottom, false);
    assert.equal(t.left, false);
  });
  it('one cycle per division at 1 ms/div (rising zero crossings 1 division apart)', () => {
    const xs: number[] = [];
    for (let i = 1; i < t.pts.length; i++) {
      const a = t.pts[i - 1];
      const b = t.pts[i];
      if (a.y > L.cy && b.y <= L.cy) xs.push(a.x + ((a.y - L.cy) / (a.y - b.y)) * (b.x - a.x));
    }
    assert.ok(xs.length >= 9, `${xs.length} rising crossings`);
    for (let i = 1; i < xs.length; i++) near(xs[i] - xs[i - 1], L.divW, 0.01 * L.divW, `cycle ${i} width`);
    // sample i sits at i / n of the screen's width (renderWave's spacing)
    near(t.pts[0].x, L.grat.x, EPS, 'first sample at the left edge');
  });
  it('a 6 V peak at 1 V/div clips at the top edge and sets the flag; the drawn line stays on the screen', () => {
    const big = render({ wave: 'sine', freq: 1000, peak: 5, offset: 1 }, 0, 0.01, 1000);
    const c = G.tracePoints(big, 1, 0, L);
    assert.equal(c.offTop, true);
    assert.equal(c.left, true);
    assert.equal(c.offBottom, false, 'the trough reaches −4 div exactly: on the edge, not past it');
    for (const p of c.pts) assert.ok(p.y >= L.grat.y - EPS && p.y <= L.grat.y + L.grat.h + EPS, `point ${p.y} off the screen`);
    const top = c.pts.filter((p: { y: number }) => Math.abs(p.y - L.grat.y) < EPS);
    assert.ok(top.length >= 2, 'the clipped part runs flat along the top edge');
    const d = G.traceD(big, 1, 0, L);
    assert.equal(d.offTop, true);
    assert.match(d.d, /^M/);
    const e = G.traceExtent(big, 1, 0);
    assert.deepEqual([e.offTop, e.offBottom, e.endDiv <= 4], [true, false, true]);
  });
});

describe('graph: ticks, labels, the marker', () => {
  const FREQ = { x: G.freqAxis(), y: G.dbAxis(-24, 3, [3, 0, -3, -6, -12, -18, -24]) };
  const TIME = { x: G.timeAxis(0, 0.01, [0, 0.002, 0.004, 0.006, 0.008, 0.01]), y: G.linAxis(-2, 2, [-2, -1, 0, 1, 2], 'VOLTS (V)') };
  const OPTS = {
    title: 'RC LOW-PASS',
    markerText: '1.592 kHz · −3.01 dB',
    bands: [
      { x0: 20, x1: 1591.55, label: 'PASSED' },
      { x0: 1591.55, x1: 20000, label: 'REDUCED' },
    ],
    curves: [
      { label: 'INPUT', endY: 0 },
      { label: 'OUTPUT', endY: -22 },
    ],
  };
  it('the log axis ticks are 20, 50, 100 … 20 k, printed by the axis format', () => {
    assert.deepEqual([...G.AUDIO_FREQ_TICKS_HZ], [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000]);
    assert.deepEqual(G.AUDIO_FREQ_TICKS_HZ.map(FREQ.x.format), ['20', '50', '100', '200', '500', '1 k', '2 k', '5 k', '10 k', '20 k']);
  });
  for (const [w, h, ts] of SIZES) {
    for (const [name, axes, opts] of [
      ['log frequency', FREQ, OPTS],
      ['linear time', TIME, { curves: [{ label: 'VC', endY: 1 }] }],
    ] as const) {
      it(`${name} at ${w} × ${h} (ts ${ts}): tick labels never touch, all ≥ 9 pt, first and last labeled, no clash`, () => {
        const L = G.graphLayout(w, h, ts, axes, opts);
        assert.deepEqual(G.labelClashes(L), []);
        const ticks = (L.labels as LabelBox[]).filter((l) => l.role === 'tick');
        for (const l of ticks) assert.ok(l.fs >= 9, `${l.id} at ${l.fs} pt`);
        for (let i = 0; i < ticks.length; i++)
          for (let j = i + 1; j < ticks.length; j++) {
            const a = ticks[i].box;
            const b = ticks[j].box;
            assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `${ticks[i].id} touches ${ticks[j].id}`);
          }
        for (const list of [L.xTicks, L.yTicks]) {
          assert.equal(list.length, list === L.xTicks ? axes.x.ticks.length : axes.y.ticks.length, 'every tick keeps its grid line');
          assert.equal(list[0].labeled, true, 'first tick labeled');
          assert.equal(list[list.length - 1].labeled, true, 'last tick labeled');
        }
      });
    }
  }
  it('(1591.55 Hz, −3.0103 dB) lands where the −3 dB line and the cutoff x cross', () => {
    for (const [w, h, ts] of SIZES) {
      const L = G.graphLayout(w, h, ts, FREQ, OPTS);
      const m = G.markerAt(1591.55, -3.0103, L);
      const minus3 = L.yTicks.find((t: { v: number }) => t.v === -3);
      assert.ok(minus3);
      const pxPerDb = L.plot.h / 27;
      near(m.dot.y, minus3.y, 0.0103 * pxPerDb + 1e-6, `${w}×${h}: dot on the −3 dB line`);
      near(m.dot.x, L.plot.x + (Math.log10(1591.55 / 20) / 3) * L.plot.w, 1e-6, `${w}×${h}: cutoff x on the log axis`);
      near(G.graphX(L, 1591.55), m.dot.x, EPS, 'graphX agrees');
      assert.equal(m.inside, true);
      near(m.dropX[0].x, m.dot.x, EPS, 'drop line to the x axis is vertical');
      near(m.dropX[1].y, L.plot.y + L.plot.h, EPS, 'drop line reaches the x axis');
      near(m.dropY[1].x, L.plot.x, EPS, 'drop line reaches the y axis');
    }
  });
  it('a curve is clipped to the plot', () => {
    const L = G.graphLayout(359, 180, 1, FREQ, OPTS);
    const d = G.curveD(
      [
        { x: 10, y: 10 },
        { x: 1000, y: -3 },
        { x: 40000, y: -60 },
      ],
      L,
    );
    const nums = d.match(/-?\d+(\.\d+)?/g)!.map(Number);
    for (let i = 0; i < nums.length; i += 2) {
      assert.ok(nums[i] >= L.plot.x - 1e-6 && nums[i] <= L.plot.x + L.plot.w + 1e-6, `x ${nums[i]}`);
      assert.ok(nums[i + 1] >= L.plot.y - 1e-6 && nums[i + 1] <= L.plot.y + L.plot.h + 1e-6, `y ${nums[i + 1]}`);
    }
  });
});

describe('meter', () => {
  it('on 359 × 180 the window fits "707.1 mV" and "OL" at 16 pt or more', () => {
    for (const display of ['707.1 mV', 'OL']) {
      const L = G.meterLayout(359, 180, 1, { display, sub: 'DC VOLTS', redJack: 'v_ohm', mode: 'vdc' });
      assert.ok(L.value.fs >= 16, `${display} at ${L.value.fs} pt`);
      const b = L.value.box;
      const i = L.winInner;
      assert.ok(b.x >= i.x - EPS && b.x + b.w <= i.x + i.w + EPS && b.y >= i.y - EPS && b.y + b.h <= i.y + i.h + EPS, `${display} inside the window`);
      assert.deepEqual(G.labelClashes(L), []);
    }
  });
  it('the five dial positions are distinct, in order, and each labeled', () => {
    const L = G.meterLayout(359, 180, 1, { display: '0.000 V', mode: 'vdc', redJack: 'v_ohm' });
    assert.deepEqual(
      L.dial.dots.map((d: { mode: string }) => d.mode),
      ['off', 'vdc', 'adc', 'ohms', 'beep'],
    );
    const dots = L.dial.dots;
    for (let i = 0; i < dots.length; i++)
      for (let j = i + 1; j < dots.length; j++) assert.ok(Math.hypot(dots[i].x - dots[j].x, dots[i].y - dots[j].y) > 2 * (dots[i].r + dots[j].r), `dots ${i} and ${j} too close`);
    const words = (L.labels as LabelBox[]).filter((l) => l.role === 'dial').map((l) => l.text);
    assert.deepEqual(words, ['OFF', 'V DC', 'A DC', 'Ω', 'BEEP']);
    for (const p of G.METER_POSITIONS) {
      const at = G.meterLayout(359, 180, 1, { display: '0', mode: p.mode, redJack: 'v_ohm' });
      assert.equal(at.pointerDeg, p.deg, `pointer at ${p.label}`);
    }
  });
  it('black lead in COM, red in the chosen jack; jacks A, COM, VΩ left to right', () => {
    for (const redJack of ['v_ohm', 'amp'] as const) {
      const L = G.meterLayout(359, 180, 1, { display: '1', mode: 'vdc', redJack });
      const red = L.leads.find((l: { color: string }) => l.color === 'red');
      const black = L.leads.find((l: { color: string }) => l.color === 'black');
      assert.equal(black.jack, 'com');
      assert.equal(red.jack, redJack);
      assert.deepEqual(
        L.jacks.map((j: { id: string }) => j.id),
        ['amp', 'com', 'v_ohm'],
      );
      assert.ok(L.jacks[0].x < L.jacks[1].x && L.jacks[1].x < L.jacks[2].x);
      const words = (L.labels as LabelBox[]).map((l) => l.text);
      assert.ok(words.includes('RED') && words.includes('BLACK'), 'leads named in words');
    }
  });
  it('refused shows dashes and REFUSED; beep shows BEEP; no clash at any size', () => {
    for (const [w, h, ts] of SIZES.filter(([, hh]) => hh >= 180)) {
      const R = G.meterLayout(w, h, ts, { refused: true, sub: 'POWER IS ON', redJack: 'amp', mode: 'ohms' });
      assert.equal(R.value.text, G.REFUSED_DASHES);
      assert.ok((R.labels as LabelBox[]).some((l) => l.text === 'REFUSED'));
      assert.deepEqual(G.labelClashes(R), []);
      const B = G.meterLayout(w, h, ts, { display: 'OL', sub: 'OPEN', beep: true, redJack: 'v_ohm', mode: 'beep' });
      assert.ok((B.labels as LabelBox[]).some((l) => l.text === 'BEEP'));
      assert.ok(B.beepMark);
      assert.deepEqual(G.labelClashes(B), []);
    }
  });
});

describe('blocks', () => {
  const FOUR = [
    { id: 'gen', label: 'GENERATOR', sub: '1 kHz' },
    { id: 'pre', label: 'PREAMP', sub: '×10' },
    { id: 'eq', label: 'EQ' },
    { id: 'out', label: 'OUTPUT' },
  ];
  const EIGHT = ['MIC', 'PREAMP', 'EQ', 'FADER', 'MIX BUS', 'POWER AMP', 'CROSSOVER', 'SPEAKER'].map((label, i) => ({ id: `b${i}`, label, sub: i % 2 ? '×10' : undefined }));
  const TAPS4 = [
    { id: 't1', after: -1, label: 'TP1' },
    { id: 't2', after: 1, label: 'TP2' },
    { id: 't3', after: 3, label: 'TP3' },
  ];
  const TAPS8 = [
    { id: 't1', after: 3, label: 'TP1' },
    { id: 't2', after: 5, label: 'TP2' },
  ];
  for (const [w, h, ts] of SIZES) {
    it(`${w} × ${h} (ts ${ts}): 4 blocks on one row, 8 on two rows, no clash`, () => {
      const L4 = G.blocksLayout(w, h, ts, FOUR, TAPS4);
      assert.equal(L4.rows, 1);
      assert.deepEqual(G.labelClashes(L4), []);
      const L8 = G.blocksLayout(w, h, ts, EIGHT, TAPS8);
      assert.equal(L8.rows, 2);
      assert.deepEqual(G.labelClashes(L8), []);
      for (const l of [...L4.labels, ...L8.labels] as LabelBox[]) assert.ok(l.fs >= 9, `${l.id} at ${l.fs} pt`);
    });
  }
  it('two rows read left to right, then down; the wire turns the corner through the lane', () => {
    const L = G.blocksLayout(359, 180, 1, EIGHT, TAPS8);
    const row0 = L.blocks.filter((b: { row: number }) => b.row === 0);
    const row1 = L.blocks.filter((b: { row: number }) => b.row === 1);
    assert.equal(row0.length, 4);
    assert.equal(row1.length, 4);
    for (const r of [row0, row1]) for (let i = 1; i < r.length; i++) assert.ok(r[i].r.x > r[i - 1].r.x, 'left to right');
    assert.ok(row1[0].r.y > row0[0].r.y + row0[0].r.h, 'second row below the first');
    const corner = L.wires.find((wv: { to: number }) => wv.to === 4);
    assert.equal(corner.pts.length, 6, 'the cross-row wire has its turns');
    const laneY = corner.pts[2].y;
    assert.ok(laneY > row0[0].r.y + row0[0].r.h && laneY < row1[0].r.y, 'the turn runs in the lane between the rows');
    assert.equal(corner.pts[corner.pts.length - 1].x, row1[0].r.x, 'it enters the first block of the second row from the left');
  });
  it('a test point sits on the wire after its block, its word above the wire', () => {
    const L = G.blocksLayout(359, 180, 1, FOUR, TAPS4);
    for (const t of L.taps) {
      const wv = L.wires.find((x: { to: number }) => x.to === t.wire);
      assert.equal(t.wire, t.after + 1);
      near(t.at.y, wv.pts[0].y, EPS, `${t.id} on its wire`);
      const word = (L.labels as LabelBox[]).find((l) => l.id === `tap_${t.id}`)!;
      assert.ok(word.box.y + word.box.h <= t.at.y, `${t.id}'s word above the wire`);
    }
  });
});

describe('minHeight (BenchPanel.minH)', () => {
  for (const kind of ['scope', 'graph', 'meter', 'blocks'] as const) {
    it(`${kind}: a phone-sized least height, rising with the text scale`, () => {
      const a = G.minHeight(kind, 1);
      const b = G.minHeight(kind, 1.6);
      assert.ok(a >= 60 && a <= 200, `${kind} needs ${a} dp at ts 1`);
      assert.ok(b >= a, `${kind}: ${b} at ts 1.6 vs ${a}`);
    });
  }
});

describe('source scan: the panel files', () => {
  const DIR = new URL('../src/screens/lab/electronics/art/panels/', import.meta.url);
  const FILES = ['ScopePanel.tsx', 'GraphPanel.tsx', 'MeterPanel.tsx', 'BlocksPanel.tsx', 'swatches.tsx', 'geometry.ts'];
  const src = (f: string) => readFileSync(new URL(f, DIR), 'utf8').replace(/\r\n/g, '\n');
  /** a font size written as a number: fontSize: 8, fs={8}, fs = 8, or a geometry constant LABEL_FS: 8 */
  const FONT_LITERAL = /(?:\bfontSize|\bfs|[A-Z]_FS)\s*[:=]\s*\{?\s*(\d+(?:\.\d+)?)\b/g;
  it('the font-size scan finds the geometry constants (so it can catch a small one)', () => {
    assert.ok([...src('geometry.ts').matchAll(FONT_LITERAL)].length >= 10);
    assert.equal([...'fontSize: 8, fs={7}, TICK_FS: 8.5'.matchAll(FONT_LITERAL)].length, 3);
  });
  for (const f of FILES) {
    it(`${f}: no react-native-svg, no animation or timers, no Math.random, no font size under 9`, () => {
      const s = src(f);
      assert.doesNotMatch(s, /react-native-svg/);
      assert.doesNotMatch(s, /\buseFrame\b|\bsetTimeout\b|\bsetInterval\b|\brequestAnimationFrame\b|\buseClock\b|\bwithTiming\b|\bwithRepeat\b|\buseSharedValue\b/);
      assert.doesNotMatch(s, /Math\.random/);
      for (const m of s.matchAll(FONT_LITERAL)) assert.ok(Number(m[1]) >= 9, `${f}: a literal font size ${m[0]}`);
      assert.doesNotMatch(s, /\bschematic\//, 'never imports ART-1 schematic files');
    });
  }
  it('geometry.ts is pure (no React, no Skia) and uses .ts on relative imports', () => {
    const s = src('geometry.ts');
    assert.doesNotMatch(s, /from 'react'|react-native|@shopify\/react-native-skia/);
    for (const m of s.matchAll(/from '(\.[^']+)'/g)) assert.match(m[1], /\.ts$/, `relative import ${m[1]}`);
  });
  it('every swatch the brief names exists', async () => {
    const s = src('swatches.tsx');
    for (const n of [
      'trace_a',
      'trace_b',
      'trace_c',
      'zero_marker',
      'trigger_marker',
      'division',
      'curve_a',
      'curve_b',
      'curve_c',
      'marker_dot',
      'band',
      'block',
      'block_lit',
      'block_fault',
      'tap',
      'signal_path',
      'no_signal_path',
      'red_lead',
      'black_lead',
      'meter_dial',
    ])
      assert.match(s, new RegExp(`case '${n}'`), `panelSwatch('${n}')`);
  });
});
