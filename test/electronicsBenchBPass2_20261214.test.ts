/**
 * Electronics Workbench lab, GROUP B pass 2 (builder BENCH-B, TAG BENCHB, 2026-12-14): the drawings, the benches and
 * the guides of Lessons 5, 6 and 7.
 *
 *   1. the lead's rulings: e05_change_refused gone, e05_a_across_off and e06_probe_mismatch_load returned where they
 *      belong, the meter in BEEP (a path: display '' with the kit's mark; no path: OL), the bezel keeps BEEP / OL;
 *   2. Lesson 5: every loop setting's Sheet has no sheetProblems, solves through toCircuit to the model's currents,
 *      lays out with no clash at both phone widths (PG.NARROW_PANEL_W, PG.PHONE_PANEL_W) at every height from its
 *      least one to 300, and at 800 × 500 (ts 1.6); the XLR cable drawing for every letter, FLEX and pin pair; the
 *      meter faces;
 *   3. Lesson 6: the hookup Sheet and the scope screen for every setting;
 *   4. Lesson 7: the chain, the level row, the instrument and the record for every setting; the fault never drawn;
 *   5. the fit: every view's panels inside a 365 dp glass at both phone widths and 800 × 500 at ts 1.6 (BenchStage's
 *      own split and share), each canvas at or over its least height, each drawing clear at the heights it is given;
 *      every bezel value whole on one line at both phone widths (EW_WIDTH_RULING 2026-12-15);
 *   6. the bench files: no Math, no engine import, no number formatting; one KEY cell per figure.key line; anchors;
 *      at most three canvases; the record is words only;
 *   7. the guides: guideProblems, anchors of the right kind, rules on reported values, names on the page, the screen
 *      guide's caps and its numbers pinned to the models;
 *   8. each guide walked in node both ways (rule 69), through the page's locks and settle.
 */
// wording updated 2026-12-24, text audit
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks, stripTypeScriptTypes } from 'node:module';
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
const { isPowered, POWER_LOCK_REASON } = await import(`${EW}bench/benchTypes.ts`);
const { sceneFloor, sceneFit } = await import(`${EW}bench/stageFit.ts`);
const { stageSplit } = await import('../src/screens/lab/grounding/art/keyStripA/geometry.ts');
const { solveDc } = await import(`${EW}engine/network.ts`);
const { fmtAmps } = await import(`${EW}engine/fmt.ts`);
const S = await import(`${EW}art/schematic/sheet.ts`);
const SG = await import(`${EW}art/schematic/geometry.ts`);
const P = await import(`${EW}art/panels/geometry.ts`);
const X = await import(`${EW}art/xlrCable/geometry.ts`);
const SOL = await import(`${EW}art/solder/geometry.ts`);
const Y5 = await import(`${EW}benches/lesson05Layout.ts`);
const Y6 = await import(`${EW}benches/lesson06Layout.ts`);
const Y7 = await import(`${EW}benches/lesson07Layout.ts`);
const M5 = await import(`${EW}benches/lesson05Model.ts`);
const M6 = await import(`${EW}benches/lesson06Model.ts`);
const M7 = await import(`${EW}benches/lesson07Model.ts`);
const { LESSON_05 } = await import(`${EW}data/lesson05.ts`);
const { LESSON_06 } = await import(`${EW}data/lesson06.ts`);
const { LESSON_07 } = await import(`${EW}data/lesson07.ts`);
const { GUIDE_05 } = await import(`${EW}pages/guides/guide05.ts`);
const { GUIDE_06 } = await import(`${EW}pages/guides/guide06.ts`);
const { GUIDE_07 } = await import(`${EW}pages/guides/guide07.ts`);
const { buildEwWalk } = await import(`${EW}pages/ewWalk.ts`);
const { EW_END_NEXT, EW_FREE_PLAY } = await import(`${EW}pages/electronicsGuides.ts`);
const { finishGuide, unknownFinishIds } = await import('../src/screens/lab/kit/guideFinish.ts');
const { leafHolds, ruleLeaves } = await import('../src/features/lab/walkthrough/evaluate.ts');
const { TAP_WORDS } = await import('../src/features/lab/walkthrough/tapTargets.ts');
const { SCREEN_GUIDE_BUDGET, SCREEN_GUIDE_SECTIONS } = await import('../src/features/lab/screenGuide/types.ts');
const { guideProblems, quotedNames, capsNames } = await import('./support/guideChecks.ts');
const { lessonProblems } = await import('./support/electronicsLessonChecks.ts');

/** BenchStage.tsx's own panelHeights (a .tsx the tests cannot import): its source, types stripped. */
const panelHeights: (panels: readonly AnyRec[], total: number, ts: number) => number[] = (() => {
  const src = read(`${DIR}/bench/BenchStage.tsx`);
  const a = src.indexOf('export function panelHeights');
  const b = src.indexOf('\n}\n', a) + 2;
  assert.ok(a > 0 && b > a, 'BenchStage.tsx exports panelHeights');
  const js = stripTypeScriptTypes(src.slice(a, b).replace(/^export /, ''));
  return new Function(`${js}\nreturn panelHeights;`)();
})();

type AnyRec = Record<string, any>;
type V = Record<string, string | number>;
type Out = { states: string[]; refused?: boolean; bezel: AnyRec[]; summary: string; keyHere?: boolean[]; scene: AnyRec };
type Def = {
  num: string;
  lesson: AnyRec;
  guide: AnyRec;
  start: V;
  controls: readonly AnyRec[];
  model: (v: V) => Out;
  settle?: (next: V, changed: string) => V;
  anchors: readonly string[];
};

const DEFS: Def[] = [
  { num: '05', lesson: LESSON_05, guide: GUIDE_05, start: M5.START_05, controls: M5.CONTROLS_05, model: M5.model05, anchors: M5.ANCHORS_05 },
  { num: '06', lesson: LESSON_06, guide: GUIDE_06, start: M6.START_06, controls: M6.CONTROLS_06, model: M6.model06, anchors: M6.ANCHORS_06 },
  { num: '07', lesson: LESSON_07, guide: GUIDE_07, start: M7.START_07, controls: M7.CONTROLS_07, model: M7.model07, settle: M7.settle07, anchors: M7.ANCHORS_07 },
];
const D = (n: string) => DEFS.find((d) => d.num === n)!;

/** The two phone panel widths (lead's width ruling 2026-12-15): a 360 dp and a 375 dp phone, from the kit. */
const PHONE_WS: readonly number[] = [P.NARROW_PANEL_W, P.PHONE_PANEL_W];
/** Every height a drawing can be given on a phone: from its least height to 300, every 2 dp, and the 255 share. */
const heightsFrom = (minH: number): number[] => [...new Set([...Array.from({ length: Math.floor((300 - minH) / 2) + 1 }, (_, i) => minH + 2 * i), 300, ...(minH <= 255 ? [255] : [])])];
/** [w, h, ts]: both phone widths at every height from minH to 300 (ts 1), and FULL SCREEN at 800 × 500 (ts 1.6). */
const sizesFrom = (minH: number): [number, number, number][] => [...PHONE_WS.flatMap((w) => heightsFrom(minH).map((h) => [w, h, 1] as [number, number, number])), [800, 500, 1.6]];
/** The glass a tall phone gives the page (the drawing's share is 255 of it, or the panels' least heights). */
const GLASS_H = 365;
const PHONES = PHONE_WS.map((w) => ({ w, h: GLASS_H, ts: 1 }));
const TABLET = { w: 800, h: 500, ts: 1.6 };

function lockReason(c: AnyRec, v: V): string | undefined {
  if (c.circuit && isPowered(v)) return POWER_LOCK_REASON;
  return c.lockedWhen?.(v) ?? undefined;
}
const optionValues = (c: AnyRec): string[] => (c.options ?? []).map((o: AnyRec) => o.id);
function combos(d: Def): V[] {
  let out: V[] = [{}];
  for (const c of d.controls) out = out.flatMap((o) => optionValues(c).map((x) => ({ ...o, [c.id]: x })));
  return out.map((o) => ({ ...d.start, ...o }));
}
/** Every string a learner can read in a model's result. */
function strings(x: unknown, out: string[] = []): string[] {
  if (typeof x === 'string') out.push(x);
  else if (Array.isArray(x)) for (const y of x) strings(y, out);
  else if (x && typeof x === 'object') for (const y of Object.values(x)) strings(y, out);
  return out;
}
const TOKEN = /([+−-]?\d+(?:\.\d+)?)\s(mA|µA|mV|V|kΩ|Ω|ms|dB|kHz)(?![A-Za-z])/g;
const tokens = (t: string): string[] => [...t.matchAll(TOKEN)].map((m) => `${m[1]!.replace(/^[+−-]/, '')} ${m[2]}`);
const bez = (o: Out, k: string) => o.bezel.find((b) => b.k === k)!.v;
const scopeOpts = (sp: AnyRec) => {
  const t = sp.traces[0];
  const e = P.traceExtent(t.samples, t.voltsPerDiv, t.zeroDiv);
  return { traces: [{ label: t.label, scale: P.voltsPerDivText(t.voltsPerDiv), zeroDiv: t.zeroDiv, endDiv: e.endDiv, offTop: e.offTop, offBottom: e.offBottom, ink: t.ink }], timeBase: sp.timeBaseText ?? P.timePerDivText(sp.timePerDiv), caption: sp.caption, trigger: null };
};
const scopeBad = (w: number, h: number, ts: number, sp: AnyRec): string[] => {
  const L = P.scopeLayout(w, h, ts, scopeOpts(sp));
  const out = P.labelClashes(L);
  if (Math.min(L.divW, L.divH) < P.SCOPE.MIN_DIV * Math.min(1, ts)) out.push(`a division ${Math.min(L.divW, L.divH)} < ${P.SCOPE.MIN_DIV}`);
  return out;
};
const meterBad = (w: number, h: number, ts: number, mp: AnyRec): string[] => {
  const L = P.meterLayout(w, h, ts, mp);
  const out = P.labelClashes(L);
  if (!mp.refused && mp.display && L.value.fs < P.METER.VALUE_MIN_FS) out.push(`value at ${L.value.fs} pt`);
  return out;
};

/* ── 1. the lead's rulings ───────────────────────────────────────────────────────────────────────────────────── */

describe('1. the lead’s rulings (pass 2)', () => {
  it('ruling 1: e05_change_refused is gone from the lesson; every state the model returns is written', () => {
    const ids = new Set(LESSON_05.interaction.states.map((s: AnyRec) => s.id));
    assert.equal(ids.has('e05_change_refused'), false);
    for (const d of DEFS) {
      const written = new Set(d.lesson.interaction.states.map((s: AnyRec) => s.id));
      for (const v of combos(d)) for (const s of d.model(v).states) assert.ok(written.has(s), `${d.num}: ${s}`);
    }
  });

  it('ruling 2: the A JACK across a part with POWER OFF returns e05_a_across_off, 0 mA, no refusal', () => {
    let n = 0;
    for (const v of combos(D('05'))) {
      const o = M5.model05(v);
      const want = v.red_lead === 'a_jack' && v.meter === 'a_dc' && v.power === 'off' && (v.probes === 'across_source' || v.probes === 'across_resistor');
      assert.equal(o.states.includes('e05_a_across_off'), want, JSON.stringify(v));
      if (want) {
        assert.equal(o.refused, undefined);
        assert.equal(bez(o, 'METER'), '0 mA');
        n++;
      }
    }
    assert.ok(n > 0);
  });

  it('ruling 3: a probe mismatch with the 50 Ω load returns e06_probe_mismatch_load, never with LOAD OPEN', () => {
    let n = 0;
    for (const v of combos(D('06'))) {
      const o = M6.model06(v);
      if (o.refused) continue;
      const mismatch = v.probe === 'x10_set_x1' || v.probe === 'x1_set_x10';
      assert.equal(o.states.includes('e06_probe_mismatch_load') || (mismatch && v.load === 'ohm_50' && o.states.length === 3), mismatch && v.load === 'ohm_50', JSON.stringify(v));
      if (o.states.includes('e06_probe_mismatch_load')) n++;
    }
    assert.ok(n > 0);
  });

  it('BEEP: with a path the kit draws its mark (display "", beep true); with no path OL; the bezel keeps BEEP / OL', () => {
    let path = 0;
    let open = 0;
    for (const v of combos(D('05'))) {
      if (v.meter !== 'beep') continue;
      const o = M5.model05(v);
      const mp = o.scene.meterPanel;
      if (o.refused) {
        assert.equal(mp.refused, true);
        continue;
      }
      if (bez(o, 'METER') === 'BEEP') {
        assert.deepEqual([mp.display, mp.beep], ['', true]);
        assert.ok((mp.sub ?? '').length <= 8, mp.sub);
        path++;
      } else {
        // no path: OL (ACROSS SOURCE gives no reading at all: the source is not a resistance, e05_ohm_source)
        assert.deepEqual([mp.display, mp.beep], [bez(o, 'METER'), false]);
        if (mp.display === 'OL') open++;
        else assert.equal(o.states[0], 'e05_ohm_source');
      }
    }
    assert.ok(path > 0 && open > 0);
  });

  it('every meter face: sub at most 8 characters with beep; refused faces carry no number', () => {
    for (const v of combos(D('05'))) {
      const mp = M5.model05(v).scene.meterPanel;
      if (mp.beep) assert.ok((mp.sub ?? '').length <= 8);
      if (mp.refused) assert.equal(mp.display, '');
    }
  });
});

/* ── 2. Lesson 5 ─────────────────────────────────────────────────────────────────────────────────────────────── */

describe('2. Lesson 5: the loop, the cable, the meter', () => {
  it('every loop setting: no sheetProblems, the sheet solves to the model’s currents, no clash from its least height to 300 at both phone widths and in FULL SCREEN', () => {
    let n = 0;
    const seen = new Set<string>();
    for (const v of combos(D('05'))) {
      const o = M5.model05(v);
      if (o.scene.view !== 'loop') continue;
      const sh = o.scene.loop.sheet;
      const key = JSON.stringify(sh);
      if (!seen.has(key)) {
        seen.add(key);
        assert.deepEqual(S.sheetProblems(sh), [], JSON.stringify(v));
        for (const [w, h, ts] of sizesFrom(Y5.SHEET_MIN_H_05)) assert.deepEqual(SG.labelClashes(SG.layoutSheet(sh, w, h, ts)), [], `${JSON.stringify(v)} at ${w} × ${h}`);
      }
      const c = o.scene.loop.currents;
      if (!c) continue;
      // the meter fills the gap IN SERIES: solve the drawing with the gap closed, as the meter closes it
      const closed = { ...sh, wires: sh.wires.map((w: AnyRec) => (w.look === 'broken' ? { ...w, look: undefined } : w)) };
      const ev: AnyRec = { v1: { volts: M5.SOURCE_VOLTS_05 }, r1: { ohms: M5.R_OHMS_05 } };
      if (!o.scene.loop.r2Dashed) ev.r2 = { ohms: M5.R_OHMS_05 };
      const tc = S.toCircuit(closed, ev, 'ref');
      const s = solveDc(tc.circuit);
      assert.ok(s.ok, JSON.stringify(v));
      assert.equal(fmtAmps(Math.abs(s.current.r1 ?? 0)), c.r1, JSON.stringify(v));
      if (c.r2) assert.equal(fmtAmps(Math.abs(s.current.r2 ?? 0)), c.r2);
      n++;
    }
    assert.ok(n > 3, 'currents were compared');
  });

  it('R2 is drawn dashed and dim while OUT; the gap is drawn broken IN SERIES only; V1 off and the switch open with POWER OFF', () => {
    const at = (v: V) => M5.model05({ ...M5.START_05, ...v }).scene.loop.sheet;
    const look = (sh: AnyRec, id: string) => sh.wires.find((w: AnyRec) => w.id === id).look;
    const out = at({ parallel: 'out' });
    assert.equal(look(out, 'w_r2a'), 'missing');
    assert.equal(look(out, 'w_r2b'), 'missing');
    assert.equal(out.parts.find((p: AnyRec) => p.id === 'r2').look, 'dim');
    assert.equal(look(at({ parallel: 'in' }), 'w_r2a'), undefined);
    assert.equal(look(at({ probes: 'in_series' }), 'w_gap'), 'broken');
    assert.equal(look(at({ probes: 'across_resistor' }), 'w_gap'), undefined);
    const off = at({});
    assert.equal(off.parts.find((p: AnyRec) => p.id === 'v1').look, 'off');
    assert.equal(off.parts.find((p: AnyRec) => p.id === 's1').closed, false);
    assert.equal(at({ power: 'on' }).parts.find((p: AnyRec) => p.id === 's1').closed, true);
    // with R2 IN three wires meet at R1's pins: the kit draws the dots (the KEY's Dot line is lit then)
    assert.ok(S.junctions(at({ parallel: 'in' })).length > 0);
    assert.equal(S.junctions(at({ parallel: 'out' })).length, 0);
  });

  it('the XLR cable: every letter, FLEX and pin pair from its least height to 300 at both phone widths and in FULL SCREEN, no clash', () => {
    for (const letter of ['A', 'B', 'C', 'D', 'E'])
      for (const flexed of [false, true])
        for (const nearPin of [1, 2, 3] as const)
          for (const farPin of [1, 2, 3] as const)
            for (const [w, h, ts] of sizesFrom(X.XLR_MIN_H))
              assert.deepEqual(X.xlrClashes(X.xlrLayout(w, h, ts, { letter, flexed, nearPin, farPin })), [], `${letter} ${flexed} ${nearPin}-${farPin} at ${w} × ${h}`);
  });

  it('the XLR cable: true proportions, MALE near and FEMALE far, pins where the charter puts them, words say which end', () => {
    const L = X.xlrLayout(P.NARROW_PANEL_W, 150, 1, { letter: 'A', flexed: false, nearPin: 2, farPin: 2 });
    assert.equal(L.near.gender, 'male');
    assert.equal(L.far.gender, 'female');
    assert.ok(Math.abs(L.near.insertR / L.near.shellR - X.XLR_MM.insertR / X.XLR_MM.shellR) < 1e-9);
    assert.ok(Math.abs(L.cableW / L.near.shellR - X.XLR_MM.cable / X.XLR_MM.shellR) < 1e-9);
    for (const p of [1, 2, 3] as const) {
      assert.ok(Math.abs((L.near.pins[p].x - L.near.c.x) / L.near.s - SOL.XLR_MALE_FRONT[p].x) < 0.01);
      assert.ok(Math.abs((L.far.pins[p].x - L.far.c.x) / L.far.s - SOL.XLR_FEMALE_FRONT[p].x) < 0.01);
    }
    // male: 1 upper left, 2 upper right, 3 bottom; female: its mirror
    assert.ok(L.near.pins[1].x < L.near.pins[2].x && L.near.pins[3].y > L.near.pins[1].y);
    assert.ok(L.far.pins[1].x > L.far.pins[2].x);
    const words = L.labels.map((l: AnyRec) => l.text);
    for (const w of ['NEAR END', 'MALE', 'FAR END', 'FEMALE', 'CABLE A', 'RED', 'BLACK', '1', '2', '3']) assert.ok(words.includes(w), w);
    assert.ok(X.xlrLayout(P.NARROW_PANEL_W, 150, 1, { letter: 'C', flexed: true, nearPin: 3, farPin: 3 }).labels.some((l: AnyRec) => l.text === 'CABLE C, BENT'));
    for (const l of L.labels) assert.ok(l.fs >= 9);
  });

  it('every meter face from its least height to 300 at both phone widths: no clash, the value at least METER.VALUE_MIN_FS', () => {
    const faces = new Map<string, AnyRec>();
    for (const v of combos(D('05'))) {
      const mp = M5.model05(v).scene.meterPanel;
      faces.set(JSON.stringify(mp), mp);
    }
    for (const mp of faces.values()) for (const [w, h, ts] of sizesFrom(Y5.METER_MIN_H_05)) assert.deepEqual(meterBad(w, h, ts, mp), [], `${JSON.stringify(mp)} at ${w} × ${h}`);
  });
});

/* ── 3. Lesson 6 ─────────────────────────────────────────────────────────────────────────────────────────────── */

describe('3. Lesson 6: the scope screen and the hookup', () => {
  it('every setting: the hookup has no sheetProblems and no clash from its least height to 300 at both phone widths and in FULL SCREEN; the load dashed while OPEN', () => {
    const seen = new Set<string>();
    for (const v of combos(D('06'))) {
      const sh = M6.model06(v).scene.sheet;
      const key = JSON.stringify(sh);
      if (seen.has(key)) continue;
      seen.add(key);
      assert.deepEqual(S.sheetProblems(sh), [], JSON.stringify(v));
      for (const [w, h, ts] of sizesFrom(Y6.SHEET_MIN_H_06)) assert.deepEqual(SG.labelClashes(SG.layoutSheet(sh, w, h, ts)), [], `${JSON.stringify(v)} at ${w} × ${h}`);
      const load = sh.wires.find((w: AnyRec) => w.id === 'w_load');
      assert.equal(load.look === 'missing', v.load === 'open');
      const clip = sh.probes.find((p: AnyRec) => p.lead === 'clip');
      assert.equal(clip.at.y === 1, v.clip === 'output', 'the clip on the OUTPUT wire only with CLIP OUTPUT');
      assert.equal(sh.probes.find((p: AnyRec) => p.lead === 'scope').label, `${M6.model06(v).scene.probe.factor} PROBE`);
    }
    assert.ok(seen.size >= 8);
  });

  it('every setting: the scope screen from its least height to 300 at both phone widths, no clash, every division at least 9; no line while refused', () => {
    const seen = new Set<string>();
    for (const v of combos(D('06'))) {
      const o = M6.model06(v);
      const sp = o.scene.scopePanel;
      if (o.refused) assert.equal(sp.traces[0].samples.length, 0);
      else {
        assert.equal(sp.traces[0].samples.length, o.scene.screen.yDiv.length);
        assert.equal(sp.traces[0].voltsPerDiv, M6.VOLTS_DIV_V[v.volts_div as string]);
        assert.equal(sp.timePerDiv, M6.TIME_DIV_S[v.time_div as string]);
      }
      const key = JSON.stringify(scopeOpts(sp));
      if (seen.has(key)) continue;
      seen.add(key);
      for (const [w, h, ts] of sizesFrom(Y6.SCOPE_MIN_H_06)) assert.deepEqual(scopeBad(w, h, ts, sp), [], `${JSON.stringify(v)} at ${w} × ${h}`);
    }
  });
});

/* ── 4. Lesson 7 ─────────────────────────────────────────────────────────────────────────────────────────────── */

describe('4. Lesson 7: the chain, the levels, the instrument, the record', () => {
  it('every setting: all four blocks and test points on ONE row, the level row and the instrument clear, from their least heights to 300 at both phone widths and at 800 (ts 1.6)', () => {
    const seen = new Set<string>();
    for (const v of combos(D('07'))) {
      const s = M7.model07(v).scene;
      const c = Y7.chain07(s);
      const key = JSON.stringify([c, s.tool, s.testPoints, s.scopePanel && scopeOpts(s.scopePanel), s.meterPanel]);
      if (seen.has(key)) continue;
      seen.add(key);
      for (const [w, H, ts] of [...PHONE_WS.flatMap((w) => heightsFrom(Y7.drawingMinH07(s.tool)).map((h) => [w, h, 1] as const)), [800, Y7.drawingMinH07(s.tool) * 1.6, 1.6] as const]) {
        const hs = Y7.drawingHeights07(s.tool, H, ts);
        const BL = P.blocksLayout(w, hs.blocks, ts, c.blocks, c.taps);
        assert.equal(BL.rows, 1, `one row of blocks at ${w} × ${hs.blocks}`);
        assert.deepEqual(P.labelClashes(BL), [], `${JSON.stringify(v)} blocks at ${w}`);
        const lw = Y7.levelWords07(s, w, hs.blocks, ts);
        assert.deepEqual(P.labelClashes({ w, h: lw.h, labels: lw.labels, keepOut: [] }), [], `${JSON.stringify(v)} levels at ${w}`);
        assert.ok(lw.h <= hs.level + 1e-9);
        assert.equal(lw.labels.length, 4);
        if (s.scopePanel) assert.deepEqual(scopeBad(w, hs.tool, ts, s.scopePanel), [], `${JSON.stringify(v)} scope at ${w}`);
        else assert.deepEqual(meterBad(w, hs.tool, ts, s.meterPanel), [], `${JSON.stringify(v)} meter at ${w}`);
      }
    }
  });

  it('the level under each test point is the healthy chain’s for the present TOOL; the record’s columns are the model’s', () => {
    const s = M7.model07({ ...M7.START_07, tool: 'scope' }).scene;
    assert.deepEqual(
      Y7.levelWords07(s, P.NARROW_PANEL_W, Y7.BLOCKS_MIN_H_07, 1).labels.map((l: AnyRec) => l.text),
      s.testPoints.map((t: AnyRec) => `${t.predictRms} RMS`),
    );
    const m = M7.model07(M7.START_07).scene;
    assert.deepEqual(
      Y7.levelWords07(m, P.NARROW_PANEL_W, Y7.BLOCKS_MIN_H_07, 1).labels.map((l: AnyRec) => l.text),
      m.testPoints.map((t: AnyRec) => `${t.predictDc} DC`),
    );
    const r = Y7.recordLines07(m.record, 200, 1);
    assert.deepEqual(r.lines[0], { key: 'row0', tp: 'TP1', tool: 'METER DC', predicted: m.record[0].prediction, read: m.record[0].reading });
  });

  it('the fault is never drawn: no fault badge, no dimmed path; the lit block is only the one FOUND IT names', () => {
    for (const v of combos(D('07'))) {
      const s = M7.model07(v).scene;
      const c = Y7.chain07(s);
      assert.equal('fault' in c, false);
      assert.equal('dimAfter' in c, false);
      assert.equal(c.active, v.found === 'none' || v.found === 'no_fault' ? undefined : v.found, JSON.stringify(v));
      assert.equal(c.probeAt, v.test_point);
    }
    const src = read(`${DIR}/benches/lesson07.tsx`);
    assert.doesNotMatch(src, /\bfault=|\bdimAfter=/);
  });

  it('the record: newest first, as many as fit, the rest counted in words; at its least height the heading, the newest reading and the count', () => {
    let v: V = { ...M7.START_07 };
    for (const [id, x] of [
      ['tool', 'scope'],
      ['test_point', 'tp2'],
      ['test_point', 'tp3'],
      ['test_point', 'tp4'],
      ['wave', 'square'],
    ] as const)
      v = M7.settle07({ ...v, [id]: x }, id);
    const rows = M7.model07(v).scene.record;
    assert.ok(rows.length >= 5);
    const small = Y7.recordLines07(rows, Y7.RECORD_MIN_H_07, 1);
    assert.equal(small.lines.length, 1);
    assert.equal(small.lines[0]!.key, `row${rows.length - 1}`, 'the newest reading');
    assert.equal(small.hidden, `${rows.length - 1} EARLIER READINGS NOT SHOWN`);
    const one = Y7.recordLines07(rows.slice(0, 1), Y7.RECORD_MIN_H_07, 1);
    assert.equal(one.lines.length, 1);
    assert.equal(one.hidden, '');
    const big = Y7.recordLines07(rows, 400, 1);
    assert.equal(big.lines.length, rows.length);
    assert.equal(big.lines[0]!.key, `row${rows.length - 1}`, 'newest first');
    const mid = Y7.recordLines07(rows, 60, 1);
    assert.equal(mid.lines.length + Number(mid.hidden.split(' ')[0]), rows.length);
    for (const r of [small, one, big]) assert.ok(r.fs >= 9);
    // the 1 dp border is inside the panel's height: at its least height the three lines fit inside border and padding
    assert.ok(3 * small.lineH + 2 * small.pad + 2 * Y7.RECORD_BORDER_07 <= Y7.RECORD_MIN_H_07 + 1e-9);
  });

  it('width ruling 2026-12-15: the stage words are short enough for ONE row at 338 and 353, and the KEY names each in full', () => {
    const s = M7.model07(M7.START_07).scene;
    const c = Y7.chain07(s);
    assert.deepEqual(c.blocks.map((b: AnyRec) => b.label), ['G', 'ATTEN', 'GAIN', 'OUTPUT']);
    const box = LESSON_07.figure.key.find((k: string) => k.startsWith('Box:'));
    for (const [word, name] of [
      ['ATTEN', 'attenuator'],
      ['GAIN', 'gain stage'],
      ['OUTPUT', 'output stage'],
    ])
      assert.ok(box.includes(`${word} ${word === 'ATTEN' ? 'is ' : ''}the ${name}`), `the KEY names ${word}`);
    for (const w of PHONE_WS) assert.equal(P.blocksLayout(w, Y7.BLOCKS_MIN_H_07, 1, c.blocks, c.taps).rows, 1, `one row at ${w}`);
    // the full names would not fit one row at the phone width (the browser finding at 353)
    const full = c.blocks.map((b: AnyRec) => ({ ...b, label: b.id === 'g' ? 'G' : s.stages.find((st: AnyRec) => st.id === b.id).name }));
    assert.equal(P.blocksLayout(P.PHONE_PANEL_W, 80, 1, full, c.taps).rows, 2);
  });

  it('width ruling 2026-12-15: every record cell whole in its column at 338 and 353 ("SCOPE, SQUARE" included), the headings too', () => {
    const rows: AnyRec[] = [];
    for (const job of optionValues(M7.CONTROLS_07.find((c: AnyRec) => c.id === 'job')))
      for (const tool of ['meter_dc', 'scope'])
        for (const wave of ['sine', 'square']) {
          let v: V = M7.settle07({ ...M7.START_07, job }, 'job');
          v = M7.settle07({ ...v, tool }, 'tool');
          v = M7.settle07({ ...v, wave }, 'wave');
          for (const tp of ['tp1', 'tp2', 'tp3', 'tp4']) v = M7.settle07({ ...v, test_point: tp }, 'test_point');
          rows.push(...M7.model07(v).scene.record);
        }
    const tools = new Set(Y7.recordLines07(rows, 4000, 1).lines.map((l: AnyRec) => l.tool));
    assert.ok(tools.has('SCOPE, SQUARE') && tools.has('METER DC'));
    for (const w of PHONE_WS) {
      const C = Y7.recordColumns07(w, 1);
      for (const l of Y7.recordLines07(rows, 4000, 1).lines) {
        assert.ok(P.textWidth(l.tp, Y7.RECORD_FS_07, 'label') <= C.tp, `${l.tp} at ${w}`);
        assert.ok(P.textWidth(l.tool, Y7.RECORD_FS_07, 'label') <= C.tool, `${l.tool} at ${w}`);
        assert.ok(P.textWidth(l.predicted, Y7.RECORD_FS_07, 'mono') <= C.predicted, `${l.predicted} at ${w}`);
        assert.ok(P.textWidth(l.read, Y7.RECORD_FS_07, 'mono') <= C.read, `${l.read} at ${w}`);
      }
      for (const [k, t] of Object.entries(Y7.RECORD_HEAD_07)) assert.ok(P.textWidth(t, Y7.RECORD_FS_07, 'label') <= (C as AnyRec)[k], `${t} at ${w}`);
      assert.ok(P.textWidth(`${rows.length} EARLIER READINGS NOT SHOWN`, Y7.RECORD_FS_07, 'label') <= w - 2 * Y7.RECORD_BORDER_07 - 2 * Y7.RECORD_PAD_07);
    }
    // the bench lays the columns out with the same shares, and every one-line cell uses the house fitValue
    const src = read(`${DIR}/benches/lesson07.tsx`);
    assert.match(src, /cTp: \{ flex: RECORD_COLS_07\.tp \}/);
    assert.match(src, /cTool: \{ flex: RECORD_COLS_07\.tool \}/);
    assert.match(src, /cNum: \{ flex: RECORD_COLS_07\.read, textAlign: 'right' \}/);
    assert.equal(Y7.RECORD_COLS_07.predicted, Y7.RECORD_COLS_07.read);
    assert.match(src, /borderWidth: RECORD_BORDER_07/);
    assert.doesNotMatch(src, /numberOfLines=\{1\}/);
  });
});

/* ── 5. the fit ──────────────────────────────────────────────────────────────────────────────────────────────── */

/** The panels each view hands BenchStage, as the bench files build them (ids, flex, least heights). */
function panelsOf(num: string, v: V): AnyRec[] {
  if (num === '05') return [{ id: 'drawing', minH: Y5.drawingMins05(M5.model05(v).scene.view).minH }];
  if (num === '06') return [{ id: 'drawing', minH: Y6.drawingMins06().minH }];
  const s = M7.model07(v).scene;
  return [
    { id: 'drawing', flex: 4, minH: Y7.drawingMinH07(s.tool) },
    { id: 'record', flex: 1, minH: Y7.RECORD_MIN_H_07 },
  ];
}
/** BenchStage's split for a stage: the panels' heights. */
function stage(d: Def, panels: AnyRec[], w: number, h: number, ts: number): number[] {
  const minScene = panels.reduce((a, p) => a + (p.minH ?? 0) * ts, 0);
  const S2 = stageSplit(w, h, ts, d.lesson.figure.key.length, d.lesson.figure.key, sceneFloor(h, minScene));
  const fit = sceneFit(S2.scene.h, minScene);
  assert.equal(fit.short, false, `${d.num}: the panels fit the ${w} × ${h} stage without scrolling`);
  return panelHeights(panels, fit.full, ts);
}

describe('5. the fit: every view inside a 365 dp glass at both phone widths, each part at or over its least height and clear there', () => {
  it('each bench’s view mins are what the bench files hand BenchStage', () => {
    const s5 = read(`${DIR}/benches/lesson05.tsx`);
    assert.match(s5, /const d = drawingMins05\(s\.view\);[\s\S]*minH: d\.minH,/);
    const s6 = read(`${DIR}/benches/lesson06.tsx`);
    assert.match(s6, /const d = drawingMins06\(\);[\s\S]*minH: d\.minH,/);
    const s7 = read(`${DIR}/benches/lesson07.tsx`);
    assert.match(s7, /const DRAWING_FLEX = 4;/);
    assert.match(s7, /const RECORD_FLEX = 1;/);
    assert.match(s7, /minH: drawingMinH07\(s\.tool\),/);
    assert.match(s7, /minH: RECORD_MIN_H_07,/);
  });

  for (const d of DEFS) {
    it(`L${d.num}: every setting at 338 / 353 × a 365 glass (ts 1) and 800 × 500 (ts 1.6): no scrolling, the drawing at least 255, every canvas at or over its least height, every drawing clear`, () => {
      const seen = new Set<string>();
      for (const v of combos(d)) {
        const o = d.model(v);
        const panels = panelsOf(d.num, v);
        assert.ok(panels.length <= 3);
        for (const { w, h, ts } of [...PHONES, TABLET]) {
          const key = JSON.stringify([w, ts, panels, d.num === '07' ? [o.scene.tool, o.scene.found, o.scene.probeAt, o.scene.record.length] : d.num === '05' ? [o.scene.view, o.scene.meterPanel, o.scene.probes, o.scene.cable] : [o.scene.scopePanel.caption, o.scene.sheet]]);
          if (seen.has(key)) continue;
          seen.add(key);
          const hs = stage(d, panels, w, h, ts);
          if (ts === 1) assert.ok(hs.reduce((a, b) => a + b, 0) >= 255 - 1e-6, `${d.num}: the drawing gets its 255 share at ${w}`);
          panels.forEach((p, i) => assert.ok(hs[i]! >= p.minH * ts - 1e-6, `${p.id} ${hs[i]} < ${p.minH * ts}`));
          const H = hs[0]!;
          if (d.num === '05') {
            const s = o.scene;
            const sub = Y5.drawingHeights05(s.view, H);
            const mins = Y5.drawingMins05(s.view);
            assert.ok(sub.upper >= mins.upperMin * ts - 1e-6 && sub.meter >= mins.meterMin * ts - 1e-6);
            if (s.view === 'loop') assert.deepEqual(SG.labelClashes(SG.layoutSheet(s.loop.sheet, w, sub.upper, ts)), [], JSON.stringify(v));
            else assert.deepEqual(X.xlrClashes(X.xlrLayout(w, sub.upper, ts, { letter: s.cable.letter, flexed: s.cable.flexed, nearPin: s.probes.nearPin, farPin: s.probes.farPin })), []);
            assert.deepEqual(meterBad(w, sub.meter, ts, s.meterPanel), [], JSON.stringify(v));
          } else if (d.num === '06') {
            const s = o.scene;
            const sub = Y6.drawingHeights06(H);
            assert.ok(sub.scope >= Y6.SCOPE_MIN_H_06 * ts - 1e-6 && sub.sheet >= Y6.SHEET_MIN_H_06 * ts - 1e-6);
            assert.deepEqual(scopeBad(w, sub.scope, ts, s.scopePanel), [], JSON.stringify(v));
            assert.deepEqual(SG.labelClashes(SG.layoutSheet(s.sheet, w, sub.sheet, ts)), [], JSON.stringify(v));
          } else {
            const s = o.scene;
            const sub = Y7.drawingHeights07(s.tool, H, ts);
            const c = Y7.chain07(s);
            assert.ok(sub.blocks >= Y7.BLOCKS_MIN_H_07 * ts - 1e-6);
            assert.deepEqual(P.labelClashes(P.blocksLayout(w, sub.blocks, ts, c.blocks, c.taps)), []);
            const lw = Y7.levelWords07(s, w, sub.blocks, ts);
            assert.deepEqual(P.labelClashes({ w, h: lw.h, labels: lw.labels, keepOut: [] }), []);
            if (s.scopePanel) assert.deepEqual(scopeBad(w, sub.tool, ts, s.scopePanel), []);
            else assert.deepEqual(meterBad(w, sub.tool, ts, s.meterPanel), []);
            assert.ok(Y7.recordLines07(s.record, hs[1]!, ts).lines.length >= 1, 'the record shows at least the newest reading');
          }
        }
      }
    });
  }

  it('the stated least heights are measured, not guessed: one step lower clashes somewhere (sheet, cable, meter, L6 sheet)', () => {
    const sheets5 = combos(D('05')).map((v) => M5.model05(v).scene).filter((s: AnyRec) => s.view === 'loop').map((s: AnyRec) => s.loop.sheet);
    assert.ok(sheets5.some((sh: AnyRec) => SG.labelClashes(SG.layoutSheet(sh, P.NARROW_PANEL_W, Y5.SHEET_MIN_H_05 - 2, 1)).length > 0));
    const anyXlr = [1, 2, 3].some((a) => [1, 2, 3].some((b) => [false, true].some((f) => X.xlrClashes(X.xlrLayout(P.NARROW_PANEL_W, X.XLR_MIN_H - 2, 1, { letter: 'E', flexed: f, nearPin: a, farPin: b })).length > 0)));
    assert.ok(anyXlr);
    const faces = combos(D('05')).map((v) => M5.model05(v).scene.meterPanel);
    assert.ok(faces.some((mp: AnyRec) => meterBad(P.NARROW_PANEL_W, Y5.METER_MIN_H_05 - 1, 1, mp).length > 0));
    const sheets6 = combos(D('06')).map((v) => M6.model06(v).scene.sheet);
    assert.ok(sheets6.some((sh: AnyRec) => SG.labelClashes(SG.layoutSheet(sh, P.NARROW_PANEL_W, Y6.SHEET_MIN_H_06 - 2, 1)).length > 0));    const chains = combos(D('07')).map((v) => Y7.chain07(M7.model07(v).scene));
    assert.ok(chains.some((c: AnyRec) => {
      const L = P.blocksLayout(P.NARROW_PANEL_W, Y7.BLOCKS_MIN_H_07 - 1, 1, c.blocks, c.taps);
      return L.rows !== 1 || P.labelClashes(L).length > 0;
    }));
  });

  /** BezelReadouts' own measure (as BENCH-A's pass-2 test): Share Tech Mono at 0.6 em, the value at 13.5 pt in a
   *  cell 16 dp of padding and 1 dp of border narrower than its share, 1.2 dp to spare; the strip's cells share the
   *  panel width less 18 dp. A value that does not fit whole loses its key line in the app: it must never come to that. */
  const fitsCell = (text: string, size: number, cellW: number) => [...text].length * size * 0.6 <= cellW - 17 - 1.2;
  for (const d of DEFS) {
    it(`L${d.num}: every bezel value the model can show is whole on one line in its cell at 338 and 353 wide`, () => {
      for (const w of PHONE_WS)
        for (const v of combos(d)) {
          const bz = d.model(v).bezel;
          const total = bz.reduce((a: number, b: AnyRec) => a + (b.flex ?? 1), 0);
          for (const b of bz) {
            const cellW = ((w - 18) * (b.flex ?? 1)) / total;
            assert.ok(fitsCell(b.v, 13.5, cellW), `${b.k} "${b.v}" in ${cellW.toFixed(1)} dp at ${w} (${JSON.stringify(v)})`);
            if (b.sub) assert.ok(fitsCell(b.sub, 11, cellW), `${b.k} sub "${b.sub}" at ${w}`);
          }
        }
    });
  }
});

/* ── 6. the bench files ──────────────────────────────────────────────────────────────────────────────────────── */

describe('6. benches/lesson0{5,6,7}.tsx', () => {
  for (const d of DEFS) {
    const src = read(`${DIR}/benches/lesson${d.num}.tsx`);
    const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    it(`L${d.num}: RATCHET: no Math, no engine import, no number formatting`, () => {
      assert.doesNotMatch(code, /\bMath\./);
      assert.doesNotMatch(code, /from '\.\.\/engine\//);
      assert.doesNotMatch(code, /\bfmt[A-Z]\w*\(|toFixed|toPrecision|toLocaleString|\bsig\(/);
    });
    it(`L${d.num}: one KEY cell per figure.key line; keyHere one per line on every setting; the view passes the model through`, () => {
      const cells = /KEY_CELLS_\d\d: readonly KeyCell\[\] = \[([\s\S]*?)\n\];/.exec(code)![1]!;
      const count = (cells.match(/^ {2}(keySwatch|panelSwatch|blockCell|word|xlrFaceSwatch|xlrEndsSwatch)\(|^ {2}\{/gm) ?? []).length;
      assert.equal(count, d.lesson.figure.key.length);
      for (const v of combos(d)) assert.equal(d.model(v).keyHere!.length, d.lesson.figure.key.length);
      assert.match(code, new RegExp(`const m = model${d.num}\\(v\\);\\n\\s+return \\{ states: m\\.states, \\.\\.\\.\\(m\\.refused \\? \\{ refused: true \\} : null\\), bezel: m\\.bezel, summary: m\\.summary, keyHere: m\\.keyHere, panels: \\[`));
      assert.match(code, new RegExp(`anchor: ewAnchor\\(LESSON_${d.num}\\.num, 'drawing'\\)`));
    });
    it(`L${d.num}: at most three canvases at once`, () => {
      // each drawing panel stacks two kit panels (one canvas each); Lesson 7's record and level row are words only
      const kits = code.match(/<(SchematicPanel|MeterPanel|ScopePanel|BlocksPanel|XlrCablePanel|GraphPanel)\b/g) ?? [];
      const alt = d.num === '05' || d.num === '07' ? 1 : 0; // one of two is drawn: cable or sheet; scope or meter
      assert.ok(kits.length - alt <= 3, `${kits.length} kit panels`);
      assert.doesNotMatch(code, /<Canvas\b/);
    });
  }
  it('anchors: Lesson 5 and 6 register drawing; Lesson 7 drawing and record; L7 hands settle07 to the page', () => {
    assert.deepEqual(M5.ANCHORS_05, ['drawing']);
    assert.deepEqual(M6.ANCHORS_06, ['drawing']);
    assert.deepEqual(M7.ANCHORS_07, ['drawing', 'record']);
    const s7 = read(`${DIR}/benches/lesson07.tsx`);
    assert.match(s7, /anchor: ewAnchor\(LESSON_07\.num, 'record'\)/);
    assert.match(s7, /settle: settle07,/);
  });
  it('the KEY lights what is drawn: loop or cable lines by view, the gap IN SERIES, OL when shown; L7 the scope or the meter', () => {
    const k5 = (v: V) => M5.model05({ ...M5.START_05, ...v }).keyHere!;
    const keys5 = LESSON_05.figure.key as string[];
    const idx = (p: string) => keys5.findIndex((k) => k.startsWith(p));
    assert.equal(k5({})[idx('XLR plug')], false);
    assert.equal(k5({ probes: 'cable_1_1' })[idx('XLR plug')], true);
    assert.equal(k5({ probes: 'cable_1_1' })[idx('Zigzag')], false);
    assert.equal(k5({ probes: 'in_series' })[idx('Break')], true);
    assert.equal(k5({})[idx('Break')], false);
    assert.equal(k5({ meter: 'ohm', probes: 'cable_1_2' })[idx('OL')], true);
    const keys7 = LESSON_07.figure.key as string[];
    const k7 = (v: V) => M7.model07({ ...M7.START_07, ...v }).keyHere!;
    const i7 = (p: string) => keys7.findIndex((k) => k.startsWith(p));
    assert.equal(k7({})[i7('Meter')], true);
    assert.equal(k7({})[i7('Trace')], false);
    assert.equal(k7({ tool: 'scope' })[i7('Trace')], true);
    assert.equal(k7({})[i7('Lit box')], false);
    assert.equal(k7({ found: 'attenuator' })[i7('Lit box')], true);
  });
});

/* ── 7. the guides ───────────────────────────────────────────────────────────────────────────────────────────── */

const list = (a: unknown): string[] => (a == null ? [] : Array.isArray(a) ? (a as string[]) : [a as string]);
const holds = (rule: AnyRec, s: AnyRec): boolean => ('all' in rule ? rule.all.every((r: AnyRec) => holds(r, s)) : leafHolds(rule, s));
const walkOf = (d: Def) => {
  const bare = buildEwWalk(d.lesson, d.guide.map);
  return { bare, walk: finishGuide(bare, d.guide.finish) };
};
const LABELS = (d: Def): string[] => d.lesson.interaction.controls.map((c: AnyRec) => c.label);
function pageText(d: Def): string {
  const files = [
    `${DIR}/data/lesson${d.num}.ts`,
    `${DIR}/benches/lesson${d.num}Model.ts`,
    `${DIR}/benches/lesson${d.num}Layout.ts`,
    `${DIR}/benches/lesson${d.num}.tsx`,
    `${DIR}/pages/lessonParts.tsx`,
    `${DIR}/pages/BenchLessonPage.tsx`,
    ...(d.num === '05' ? [`${DIR}/art/xlrCable/geometry.ts`] : []),
  ]
    .filter((f) => existsSync(join(ROOT, f)))
    .map(read)
    .join('\n');
  const rendered = combos(d)
    .flatMap((v) => strings(d.model(v)))
    .join('\n');
  return `${files}\n${rendered}`;
}

describe('7. the guides', () => {
  for (const d of DEFS) {
    const { bare, walk } = walkOf(d);
    it(`GUIDE_${d.num}: the lead’s checks: lessonProblems, unknownFinishIds, guideProblems; END and FREE PLAY lines`, () => {
      assert.deepEqual(lessonProblems(d.lesson), []);
      assert.deepEqual(unknownFinishIds(bare, d.guide.finish), []);
      assert.deepEqual(guideProblems(bare, walk, d.guide.finish, { labels: LABELS(d), endNext: EW_END_NEXT }), []);
      assert.equal(walk.endNext, EW_END_NEXT);
      assert.equal(walk.freePlay, EW_FREE_PLAY);
      assert.equal(d.guide.num, Number(d.num));
    });

    it(`GUIDE_${d.num}: the map is the dock; tour titles are on-screen style; every tap word has a target`, () => {
      const dock = Object.fromEntries(d.controls.map((c) => [c.id, c.kind]));
      assert.deepEqual(d.guide.map.dock, dock);
      for (const t of d.lesson.tour) assert.match(d.guide.map.titles[t.id], /^[A-Z0-9][A-Z0-9 ,.()&/’-]+$/, t.id);
      for (const c of walk.tour) if (TAP_WORDS.test(c.line)) assert.ok(c.tapTargets?.length, `tour ${c.id}`);
      for (const s of walk.steps) if (TAP_WORDS.test(s.do)) assert.ok(s.tapTargets?.length, `step ${s.id}`);
    });

    it(`GUIDE_${d.num}: every spot is a dock control of the right kind, the readouts, or a spot the bench registers`, () => {
      const local = new Set([...d.anchors, 'key', 'task', 'checks']);
      const all = [
        ...walk.tour.flatMap((c: AnyRec) => [...list(c.anchor), ...list(c.tapTargets), ...list(c.introduces)]),
        ...walk.steps.flatMap((s: AnyRec) => [...list(s.anchor), ...list(s.noticeAnchor), ...list(s.tapTargets), ...(s.requires ?? []).flatMap((r: AnyRec) => list(r.tap))]),
        ...list(walk.introduces),
      ];
      for (const a of new Set(all)) {
        if (a === 'readouts') continue;
        const rack = /^(key|lane):(.+)$/.exec(a);
        if (rack) {
          const kind = d.guide.map.dock[rack[2]!];
          assert.ok(kind, `${a}: a dock control`);
          assert.equal(rack[1], kind === 'steps' || kind === 'slider' ? 'lane' : 'key', a);
          continue;
        }
        const m = new RegExp(`^ew\\.${d.num}\\.(.+)$`).exec(a);
        assert.ok(m && local.has(m[1]!), `${a}: a spot the bench registers`);
      }
    });

    it(`GUIDE_${d.num}: every value a step counts or keeps is one the page reports; keep hints start "First, "`, () => {
      const reported = new Set(['state', 'picks', 'refused', ...d.controls.map((c) => c.id), ...(d.num === '07' ? M7.CARRIED_07 : [])]);
      const states = new Set(d.lesson.interaction.states.map((s: AnyRec) => s.id));
      for (const s of walk.steps) {
        for (const k of s.keep ?? []) assert.match(k.hint, /^First, /);
        const rules = [...(s.done ? [s.done] : []), ...(s.keep ?? []).map((k: AnyRec) => k.rule)];
        for (const leaf of rules.flatMap((r: AnyRec) => ruleLeaves(r))) {
          const name = 'param' in leaf ? leaf.param : leaf.state;
          assert.ok(reported.has(name), name);
          if (name === 'state') assert.ok(states.has(leaf.eq), leaf.eq);
          const c = d.controls.find((x) => x.id === name);
          if (c) assert.ok(optionValues(c).includes(leaf.eq), `${name} = ${leaf.eq}`);
        }
      }
    });

    it(`GUIDE_${d.num}: every on-screen name a step or the screen guide uses is on the page`, () => {
      const text = pageText(d);
      for (const q of quotedNames(walk)) assert.ok(text.includes(q), `“${q}”`);
      for (const c of capsNames(walk)) assert.ok(text.includes(c), c);
      const g = JSON.stringify(d.guide.screen);
      for (const c of new Set(g.match(/\b[A-Z][A-Z0-9]{2,}(?: [A-Z0-9][A-Z0-9Ω]*)*\b/g) ?? [])) assert.ok(text.includes(c), `${c} (screen guide)`);
    });

    it(`GUIDE_${d.num}: the screen guide: intro within its word caps, 3 to 5 lines a section, budgets, the house words`, () => {
      const g = d.guide.screen;
      const words = (t: string) => t.trim().split(/\s+/).length;
      assert.ok(words(g.intro.learning) <= 30, `learning: ${words(g.intro.learning)} words`);
      assert.ok(words(g.intro.start) <= 40, `start: ${words(g.intro.start)} words`);
      for (const s of SCREEN_GUIDE_SECTIONS) {
        const lines: string[] = g[s.key];
        assert.ok(lines.length >= 3 && lines.length <= 5, `${s.key}: ${lines.length} lines`);
        const cap = s.place === 'high' ? SCREEN_GUIDE_BUDGET.high : SCREEN_GUIDE_BUDGET.low;
        if (s.key === 'tryThis') for (const l of lines) assert.ok(l.length <= SCREEN_GUIDE_BUDGET.tryItem, `tryThis: ${l.length}`);
        else assert.ok(lines.join(' ').length <= cap, `${s.key}: ${lines.join(' ').length} > ${cap}`);
      }
      const all = JSON.stringify(g);
      assert.doesNotMatch(all, /[→←↑↓▸►—–]| - |--|  /);
      assert.doesNotMatch(all, /\brecommend|\bquiz\b|\b(ensure|crucial|simply)\b|\bmains\b|\bgrey\b|\bcolour|\byour\b/i);
      assert.doesNotMatch(all, /\b(is|are|it’s|looks|seems|stays|remains|completely|perfectly|totally) safe\b/i);
      assert.doesNotMatch(all, /\byou can now|you will be able to|\bmaster\b/i);
    });
  }

  it('GUIDE_05: the screen guide’s numbers are what model05 prints', () => {
    const g = GUIDE_05.screen;
    const at = (v: V) => M5.model05({ ...M5.START_05, ...v });
    assert.equal(bez(at({ meter: 'ohm' }), 'METER'), '500 Ω');
    assert.match(g.intro.start, /Tap METER and pick Ω: the meter reads 500 Ω, the two 1 kΩ resistors in parallel/);
    assert.equal(bez(at({ meter: 'v_dc', probes: 'across_source', power: 'on' }), 'METER'), '5 V');
    assert.match(g.tryThis[0], /METER on V DC, PROBES on ACROSS SOURCE, POWER ON: the meter reads 5 V\./);
    assert.equal(bez(at({ meter: 'a_dc', red_lead: 'a_jack', probes: 'in_series', parallel: 'in', power: 'on' }), 'METER'), '10 mA');
    assert.match(g.tryThis[1], /PROBES on IN SERIES, METER on A DC, RED LEAD on A JACK, PARALLEL R2 on IN, POWER ON: the meter reads 10 mA\./);
    assert.equal(bez(at({ meter: 'ohm', cable: 'c', probes: 'cable_3_3' }), 'METER'), '0 Ω');
    assert.equal(bez(at({ meter: 'ohm', cable: 'c', probes: 'cable_3_3', flex: 'on' }), 'METER'), 'OL');
    assert.match(g.tryThis[2], /PROBES on CABLE 3 TO 3, then CABLE on C, METER on Ω: 0 Ω with FLEX on OFF, OL with FLEX on ON\./);
  });

  it('GUIDE_06: the screen guide’s numbers are what model06 prints', () => {
    const g = GUIDE_06.screen;
    const at = (v: V) => M6.model06({ ...M6.START_06, ...v });
    assert.ok(at({ time_div: '0_2_ms' }).states.includes('e06_cycles_2'));
    assert.match(g.intro.start, /Tap TIME \/ DIV and pick 0\.2 ms: two whole cycles fill the screen\./);
    assert.ok(at({ time_div: '0_1_ms' }).states.includes('e06_cycles_1'));
    assert.match(g.tryThis[0], /TIME \/ DIV 0\.1 ms: one cycle fills the whole screen/);
    // review FX-2 round 5 (WK3-A-6-01/02): each item names LOAD OPEN; with LOAD 50 Ω the results differ
    assert.equal(at({ load: 'open', offset: 'zero', probe: 'x10_set_x10', volts_div: '0_2_v' }).scene.screen.offScreen, true);
    assert.equal(at({ load: 'ohm_50', offset: 'zero', probe: 'x10_set_x10', volts_div: '0_2_v' }).scene.screen.offScreen, false);
    assert.match(g.tryThis[1], /^With LOAD OPEN, OFFSET at 0 V and ×10 PROBE, SCOPE ×10: VOLTS \/ DIV 0\.2 V runs the wave off the top and bottom\./);
    assert.equal(bez(at({ load: 'open', probe: 'x1_set_x10' }), 'PK-PK'), '20 V');
    assert.equal(bez(at({ load: 'ohm_50', probe: 'x1_set_x10' }), 'PK-PK'), '10 V');
    assert.match(g.tryThis[2], /^With LOAD OPEN, ×1 PROBE, SCOPE ×10: peak to peak reads 20 V, ten times too large\./);
  });

  it('GUIDE_07: the screen guide’s numbers are what model07 prints', () => {
    const g = GUIDE_07.screen;
    let v: V = { ...M7.START_07 };
    const go = (id: string, x: string) => {
      v = M7.settle07({ ...v, [id]: x }, id);
      return M7.model07(v);
    };
    assert.equal(bez(go('tool', 'scope'), 'RMS'), '707.1 mV');
    assert.equal(M7.model07(v).scene.testPoints[0].predictRms, '707.1 mV');
    assert.match(g.intro.start, /Tap TOOL and pick SCOPE: TP1 reads 707\.1 mV RMS, the level printed under TP1\./);
    go('job', '3');
    go('wave', 'square');
    go('test_point', 'tp2');
    const tp3 = go('test_point', 'tp3');
    assert.deepEqual([bez(tp3, 'RMS'), tp3.scene.testPoints[2].predictRms, bez(tp3, 'GAIN FROM TP2')], ['800 mV', '400 mV', '+12.04 dB']);
    // JOB 2 and JOB 3 are the learner's own tasks: the guide says what to compare and never prints the readings or the fault.
    assert.match(g.tryThis[0], /^JOB 3, SCOPE, SQUARE: read TP2, then TP3\. Compare each reading with the level printed under it, and look at GAIN FROM TP2\.$/);
    assert.doesNotMatch(g.tryThis.join(' '), /800 mV|400 mV|12\.04|NO FAULT/);
    for (const job of ['1', '2', '3']) {
      const m3 = M7.model07({ ...M7.START_07, job, tool: 'meter_dc', test_point: 'tp3' });
      const m4 = M7.model07({ ...M7.START_07, job, tool: 'meter_dc', test_point: 'tp4' });
      assert.deepEqual([bez(m3, 'DC'), bez(m4, 'DC')], ['4.5 V', '0 V']);
    }
    assert.match(g.tryThis[1], /METER DC on any job: TP3 reads 4\.5 V, the gain stage’s resting level, and TP4 reads 0 V\./);
    v = { ...M7.START_07 };
    go('job', '2');
    go('tool', 'scope');
    go('wave', 'square');
    const j2tp1 = go('test_point', 'tp1');
    assert.deepEqual([bez(j2tp1, 'RMS'), j2tp1.scene.testPoints[0].predictRms], ['1 V', '1 V']);
    const j2tp4 = go('test_point', 'tp4');
    assert.deepEqual([bez(j2tp4, 'RMS'), j2tp4.scene.testPoints[3].predictRms], ['400 mV', '400 mV']);
    assert.equal(go('found', 'no_fault').states[0], 'e07_no_fault_right');
    assert.match(g.tryThis[2], /^JOB 2, SCOPE, SQUARE: read TP1, then TP4\. Compare each reading with the level printed under it, then answer with FOUND IT\.$/);
  });
});

/* ── 8. the guides walked in node, both ways (rule 69) ───────────────────────────────────────────────────────── */

/** BenchLessonPage in node: the locks, `settle`, and what the page reports to the walk. */
class Page {
  v: V;
  picks = 0;
  d: Def;
  constructor(d: Def) {
    this.d = d;
    this.v = { ...d.start };
  }
  change(id: string, value: string | number): boolean {
    const c = this.d.controls.find((x) => x.id === id)!;
    if (lockReason(c, this.v)) return false;
    const next = { ...this.v, [id]: value };
    this.v = this.d.settle ? this.d.settle(next, id) : next;
    this.picks++;
    return true;
  }
  view(): Out {
    return this.d.model(this.v);
  }
  reported(): AnyRec {
    const m = this.view();
    return { ...this.v, state: m.states[0], refused: m.refused ?? false, picks: this.picks };
  }
}
const doStep = (pg: Page, step: AnyRec): boolean => pg.change(step.target.control, step.target.value);

describe('8. the guides walked in node', () => {
  for (const d of DEFS) {
    const { walk } = walkOf(d);
    const lessonStep = (id: string) => d.lesson.walkthrough.find((s: AnyRec) => `ew.${d.num}.${s.id}` === id)!;

    it(`GUIDE_${d.num} (1) from START, in order: done turns true exactly when the DO is done, with every NOTICE number on screen`, () => {
      const pg = new Page(d);
      for (const s of walk.steps) {
        const ls = lessonStep(s.id);
        const label = d.controls.find((c) => c.id === ls.target.control)!.options.find((o: AnyRec) => o.id === ls.target.value).label;
        const name = d.lesson.interaction.controls.find((c: AnyRec) => c.id === ls.target.control).label;
        assert.equal(s.do, `Tap ${name} and pick ${label}.`, `${s.id}: one tap, one pick`);
        assert.equal(holds(s.done, pg.reported()), false, `${s.id}: not done before its DO`);
        for (const k of s.keep ?? []) assert.ok(leafHolds(k.rule, pg.reported()), `${s.id}: "${k.hint}" already holds`);
        assert.ok(doStep(pg, ls), `${s.id}: the page accepts the DO`);
        assert.ok(holds(s.done, pg.reported()), `${s.id}: done once its DO is done`);
        const o = pg.view();
        const shown = new Set(strings({ bezel: o.bezel, scene: o.scene }).flatMap(tokens));
        for (const n of tokens(s.notice)) assert.ok(shown.has(n), `${s.id}: NOTICE quotes ${n}`);
      }
    });

    it(`GUIDE_${d.num} (2) a kept setting left wrong: the step never counts, its "First, " hint is due`, () => {
      for (let i = 0; i < walk.steps.length; i++) {
        const s = walk.steps[i]!;
        for (const k of s.keep ?? []) {
          const pg = new Page(d);
          for (const prev of walk.steps.slice(0, i)) assert.ok(doStep(pg, lessonStep(prev.id)));
          const c = d.controls.find((x) => x.id === k.rule.param)!;
          for (const wrong of optionValues(c).filter((x) => x !== k.rule.eq)) {
            const q = new Page(d);
            q.v = { ...pg.v, [k.rule.param]: wrong };
            q.picks = pg.picks;
            doStep(q, lessonStep(s.id));
            const rep = q.reported();
            if (rep[k.rule.param] === k.rule.eq) continue; // settle put it back: nothing was left wrong
            assert.equal(leafHolds(k.rule, rep), false);
            assert.equal(holds(s.done, rep), false, `${s.id} must not count with ${k.rule.param} = ${rep[k.rule.param]}`);
          }
        }
      }
    });
  }

  it('GUIDE_07: FOUND IT OUTPUT before the readings that prove it does not count (e07_not_enough), the step stays open', () => {
    const d = D('07');
    const { walk } = walkOf(d);
    const s = walk.steps.find((x: AnyRec) => x.id === 'ew.07.found_output')!;
    const pg = new Page(d);
    pg.change('found', 'output');
    const rep = pg.reported();
    assert.equal(rep.state, 'e07_not_enough');
    assert.equal(holds(s.done, rep), false);
  });
});
