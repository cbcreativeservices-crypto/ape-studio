/**
 * Electronics Workbench Lab: final Case C's service bench, PASS 2 (group E4, builder BENCH-E4, 2026-12-14): the
 * drawing half. A final case has no guide and no "explain this screen" page.
 *   src/screens/lab/electronics/benches/caseCLayout.ts  the unit as a kit schematic Sheet (sheetC) and the spectrum's
 *                                                       graph content (spectrumView)
 *   src/screens/lab/electronics/benches/caseCModel.ts   SceneC.sheet and the instrument panel's content
 *   src/screens/lab/electronics/benches/caseC.tsx       CASE_BENCH_C (React: read here as source only)
 *
 * Pins (width ruling 2026-12-15: every drawing at PG.NARROW_PANEL_W and PG.PHONE_PANEL_W wide, text scale 1, at every
 * height from its least height to 300; text scale 1.6 only at 800 × 500, the full-screen case):
 *   1. the sheet: sheetProblems empty and labelClashes empty for EVERY job × tool × test point × power × repaired, and
 *      SHEET_MIN_H is the true least height (one dp less clashes at 338); the probe touches the net its TEST POINT names
 *      and the clip the 0 V line; CH1 by its own test point; AUDIO STAGE's name just above its box in every view; the
 *      same unit on every job but JOB 3's crack;
 *   2. the instrument panel with this bench's own content: ScopePanel's and the spectrum GraphPanel's layouts
 *      clash-free from their least height to 300; the spectrum's rulings (every line above the floor named by its
 *      frequency and marked at its tip, the 100 / 200 / 300 Hz words apart, lines under the floor dim with no word and
 *      never above the floor's line, the floor a labeled curve, the level axis "dB re 1 V", PEAKS naming the peaks);
 *      every bezel value and sub line whole in its cell at 338;
 *   3. both panels fit a 338 × 255, 353 × 255 and 300-high stage by BenchStage's own panelHeights, bench/stageFit.ts
 *      and the kits' minHeight;
 *   4. caseC.tsx: no Math, no engine import, no number formatting, two panels, one KEY cell per figure.key line;
 *   5. the case text: the MODEL line in plain words, no "about" on an exact number, the KEY names what is drawn.
 * (wording updated 2026-12-24, text audit)
 */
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
const M = await import(`${EW}benches/caseCModel.ts`);
const LC = await import(`${EW}benches/caseCLayout.ts`);
const SG = await import(`${EW}art/schematic/geometry.ts`);
const SH = await import(`${EW}art/schematic/sheet.ts`);
const PG = await import(`${EW}art/panels/geometry.ts`);
const E = await import(`${EW}engine/caseC.ts`);
const SF = await import(`${EW}bench/stageFit.ts`);
const { CASE_C } = await import(`${EW}data/caseC.ts`);

type AnyRec = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

const JOBS: string[] = CASE_C.jobs.map((j: AnyRec) => j.id);
const [J1, J2, J3] = JOBS;
function allSettings(): AnyRec[] {
  const out: AnyRec[] = [];
  for (const tool of ['scope_ac', 'spectrum']) for (const point of ['rail', 'signal_in', 'output']) for (const power of ['off', 'on']) out.push({ tool, point, power });
  return out;
}
const tag = (v: AnyRec, job: string, repaired: boolean) => `${job}/${v.tool}/${v.point}/${v.power}${repaired ? '/repaired' : ''}`;
/** Every view the bench can give: every job (and none) × setting × repaired. */
function everyView(): { m: AnyRec; t: string; v: AnyRec; job: string }[] {
  const out: { m: AnyRec; t: string; v: AnyRec; job: string }[] = [];
  for (const job of [...JOBS, 'no_such_job']) for (const v of allSettings()) for (const repaired of [false, true]) out.push({ m: M.modelC(v, job, repaired), t: tag(v, job, repaired), v, job });
  return out;
}
const VIEWS = everyView();

/* ── 1. the sheet ────────────────────────────────────────────────────────────────────────────────────────────── */

const TSX = read(`${DIR}/benches/caseC.tsx`);
const SHEET_MIN_H = Number(/export const SHEET_MIN_H = (\d+);/.exec(TSX)![1]);
/** The two real panel widths (art/panels/geometry.ts): a 360 dp and a 375 dp phone. */
const WIDTHS: number[] = [PG.NARROW_PANEL_W, PG.PHONE_PANEL_W];
const TOP_H = 300;
const heightsFrom = (h0: number) => Array.from({ length: TOP_H - h0 + 1 }, (_, i) => h0 + i);
/** Every size the sheet can be given: both widths at every height from SHEET_MIN_H to 300, and full screen at 1.6. */
const SIZES: [number, number, number][] = [...WIDTHS.flatMap((w) => heightsFrom(SHEET_MIN_H).map((h) => [w, h, 1] as [number, number, number])), [800, 500, 1.6]];
const labelOf = (L: AnyRec, text: string) => L.labels.find((l: AnyRec) => l.text === text);
const gapOf = (a: AnyRec, b: AnyRec) => Math.hypot(Math.max(0, b.x - (a.x + a.w), a.x - (b.x + b.w)), Math.max(0, b.y - (a.y + a.h), a.y - (b.y + b.h)));
const TP: Record<string, string> = { rail: 'tp_rail', signal_in: 'tp_in', output: 'tp_out' };
/** The probe rule (coordinator finding 2026-12-15): the word CH1 nearer its own test point than any other test
 *  point's flag or name, and a grid cell clear of them; CLIP a grid cell clear of AUDIO STAGE's name. */
function probeFaults(L: AnyRec, point: string): string[] {
  const out: string[] = [];
  const cell = L.fit.s;
  const word = L.labels.find((l: AnyRec) => l.owner === 'probe:0');
  const own = Math.min(gapOf(word, L.parts.find((p: AnyRec) => p.id === TP[point]).bounds), ...L.labels.filter((l: AnyRec) => l.owner === TP[point]).map((l: AnyRec) => gapOf(word, l)));
  for (const [other, id] of Object.entries(TP)) {
    if (other === point) continue;
    for (const r of [L.parts.find((p: AnyRec) => p.id === id).bounds, ...L.labels.filter((l: AnyRec) => l.owner === id)]) {
      const d = gapOf(word, r);
      if (!(d > own && d >= cell)) out.push(`CH1 is ${d.toFixed(1)} from ${other} (own ${own.toFixed(1)}, cell ${cell.toFixed(1)})`);
    }
  }
  const clip = L.labels.find((l: AnyRec) => l.owner === 'probe:1');
  const stage = labelOf(L, 'AUDIO STAGE');
  if (gapOf(clip, stage) < cell) out.push(`CLIP is ${gapOf(clip, stage).toFixed(1)} from AUDIO STAGE`);
  return out;
}

/** The wire a point lies on (its net), or null. */
function netAt(sheet: AnyRec, p: AnyRec): string | null {
  for (const w of sheet.wires) {
    for (let i = 1; i < w.pts.length; i++) {
      const a = w.pts[i - 1];
      const b = w.pts[i];
      const onX = Math.abs(a.x - b.x) < 1e-9 && Math.abs(p.x - a.x) < 1e-9 && p.y >= Math.min(a.y, b.y) - 1e-9 && p.y <= Math.max(a.y, b.y) + 1e-9;
      const onY = Math.abs(a.y - b.y) < 1e-9 && Math.abs(p.y - a.y) < 1e-9 && p.x >= Math.min(a.x, b.x) - 1e-9 && p.x <= Math.max(a.x, b.x) + 1e-9;
      if (onX || onY) return w.net;
    }
  }
  return null;
}

describe('1. the sheet (benches/caseCLayout.ts sheetC through the model)', () => {
  it('sheetProblems empty and labelClashes empty at 338 and 353 wide from SHEET_MIN_H to 300 and at 800 × 500 (ts 1.6), every view; one dp less clashes', () => {
    const seen = new Set<string>();
    let under = 0;
    for (const { m, t, v } of VIEWS) {
      const key = JSON.stringify(m.scene.sheet);
      if (seen.has(key)) continue;
      seen.add(key);
      assert.deepEqual(SH.sheetProblems(m.scene.sheet), [], t);
      for (const [w, h, ts] of SIZES) assert.deepEqual(SG.labelClashes(SG.layoutSheet(m.scene.sheet, w, h, ts)), [], `${t} at ${w} × ${h} ts ${ts}`);
      const L = SG.layoutSheet(m.scene.sheet, PG.NARROW_PANEL_W, SHEET_MIN_H - 1, 1);
      under += SG.labelClashes(L).length + probeFaults(L, v.point).length;
    }
    // POWER (2) × probe on each of the three points (3) × crack (2): every drawing the bench can show was checked.
    assert.equal(seen.size, 12);
    assert.ok(under > 0, `SHEET_MIN_H ${SHEET_MIN_H} is the true least height at ${PG.NARROW_PANEL_W} wide: one dp less breaks a word or the probe rule`);
  });

  it('the probe CH1 touches the net its TEST POINT names, its CLIP the 0 V line; both TOOL positions use the same probe', () => {
    for (const { m, v, t } of VIEWS) {
      const pr = m.scene.sheet.probes;
      assert.deepEqual(pr.map((p: AnyRec) => [p.lead, p.label ?? null]), [['scope', 'CH1'], ['clip', null]], t);
      assert.equal(netAt(m.scene.sheet, pr[0].at), v.point, t);
      assert.equal(netAt(m.scene.sheet, pr[1].at), '0v', t);
      const tp = m.scene.sheet.parts.find((p: AnyRec) => p.kind === 'test_point' && p.at.x === pr[0].at.x && p.at.y === pr[0].at.y);
      assert.equal(tp?.name, M.CONTROLS_C.find((c: AnyRec) => c.id === 'point').options.find((o: AnyRec) => o.id === v.point).label, t);
    }
  });

  it('CH1 sits by its own test point: nearer it than any other test point’s flag or name, and a grid cell clear; CLIP clear of AUDIO STAGE', () => {
    // coordinator finding 2026-12-15: at START (RAIL) the word CH1 printed beside SIGNAL IN's flag, reading as if CH1 were there
    let checked = 0;
    for (const job of [J1, J3]) for (const power of ['off', 'on']) for (const point of Object.keys(TP)) {
      const sheet = M.modelC({ tool: 'scope_ac', point, power }, job, false).scene.sheet;
      for (const [w, h, ts] of SIZES) {
        const L = SG.layoutSheet(sheet, w, h, ts);
        assert.equal(L.labels.find((l: AnyRec) => l.owner === 'probe:0').text, 'CH1');
        assert.deepEqual(probeFaults(L, point), [], `${job}/${point}/${power} at ${w} × ${h} ts ${ts}`);
        checked++;
      }
    }
    assert.equal(checked, 2 * 2 * 3 * SIZES.length);
  });

  it('AUDIO STAGE’s name sits just above its box in every view, never beside SIGNAL IN (found at 338: with the probe on OUTPUT the kit moved it under SIGNAL IN’s flag)', () => {
    const seen = new Set<string>();
    for (const { m, t } of VIEWS) {
      const key = JSON.stringify(m.scene.sheet);
      if (seen.has(key)) continue;
      seen.add(key);
      for (const [w, h, ts] of SIZES) {
        const L = SG.layoutSheet(m.scene.sheet, w, h, ts);
        const box = L.parts.find((p: AnyRec) => p.id === 'stage').bounds;
        const name = labelOf(L, 'AUDIO STAGE');
        const at = `${t} at ${w} × ${h} ts ${ts}`;
        assert.ok(name.y + name.h <= box.y && box.y - (name.y + name.h) <= L.fit.s, `${at}: just above the box`);
        assert.ok(name.x < box.x + box.w && name.x + name.w > box.x, `${at}: over the box`);
      }
    }
    assert.equal(seen.size, 12);
    assert.equal(M.modelC(M.START_C, J1, false).scene.sheet.parts.find((p: AnyRec) => p.id === 'stage').name, undefined, 'the name is the tag, not printed twice');
  });

  it('WALL POWER is the kit’s generic block, CLOSED, its legs named as sheet.ts names them; no test point on it', () => {
    const sheet = M.modelC(M.START_C, J1, false).scene.sheet;
    const wall = sheet.parts.find((p: AnyRec) => p.id === 'wall');
    assert.equal(wall.kind, 'block');
    assert.ok((SH.PART_KINDS as readonly string[]).includes('block'));
    assert.equal(wall.text, 'CLOSED');
    assert.deepEqual(sheet.tags.map((x: AnyRec) => [x.text, x.kind]), [['WALL POWER', 'name'], ['AUDIO STAGE', 'name']]);
    const pins = SH.pinsOf(wall);
    assert.deepEqual(Object.keys(pins).sort(), ['bottom', 'in', 'out', 'top']);
    assert.equal(netAt(sheet, pins.out), 'rail', 'out feeds the RAIL');
    assert.equal(netAt(sheet, pins.bottom), '0v', 'bottom is its 0 V return');
    assert.equal(netAt(sheet, pins.in), null, 'in, the wall cord’s side, is wired to nothing on this bench');
    assert.equal(netAt(sheet, pins.top), null);
    const tps = sheet.parts.filter((p: AnyRec) => p.kind === 'test_point').map((p: AnyRec) => netAt(sheet, p.at));
    assert.deepEqual(tps.sort(), ['output', 'rail', 'signal_in']);
    assert.equal(sheet.parts.find((p: AnyRec) => p.id === 'c1').kind, 'capacitor_polar');
    assert.equal(netAt(sheet, SH.pinsOf(sheet.parts.find((p: AnyRec) => p.id === 'c1')).plus), 'rail', 'C1’s + side on the RAIL');
    assert.deepEqual(sheet.arrows, [{ wire: 'w_rail', dir: 1, label: 'LOAD 10 mA' }]);
  });

  it('the same unit on every job: only POWER (the blocks off), the probe and JOB 3’s crack (✕ and CRACKED COVER) change', () => {
    for (const v of allSettings()) for (const repaired of [false, true]) {
      const [a, b, c] = [J1, J2, J3].map((j) => M.modelC(v, j, repaired).scene.sheet);
      assert.deepEqual(a, b, tag(v, 'J1 J2', repaired));
      const wallC = c.parts.find((p: AnyRec) => p.id === 'wall');
      assert.equal(wallC.look, 'fault', 'the kit’s ✕ badge marks the crack');
      assert.deepEqual(c.tags.map((x: AnyRec) => x.text), ['WALL POWER', 'CRACKED COVER', 'AUDIO STAGE']);
      const strip = (s: AnyRec) => ({ ...s, parts: s.parts.filter((p: AnyRec) => p.id !== 'wall'), tags: s.tags.filter((x: AnyRec) => x.text !== 'CRACKED COVER') });
      assert.deepEqual(strip(c), strip(a));
      const off = v.power === 'off' ? 'off' : undefined;
      assert.equal(a.parts.find((p: AnyRec) => p.id === 'wall').look, off);
      assert.equal(a.parts.find((p: AnyRec) => p.id === 'stage').look, off);
    }
  });
});

/* ── 2. the instrument panel ─────────────────────────────────────────────────────────────────────────────────── */

function scopeOpts(s: AnyRec): AnyRec {
  const e = PG.traceExtent(s.samples, s.voltsPerDiv, 0);
  return {
    traces: [{ label: s.label, scale: PG.voltsPerDivText(s.voltsPerDiv), zeroDiv: 0, endDiv: e.endDiv, offTop: e.offTop, offBottom: e.offBottom, ink: 'a' }],
    timeBase: PG.timePerDivText(s.timePerDiv),
    caption: s.caption,
    trigger: null,
  };
}

/** Both widths at every height from the kit's least height to 300, and full screen at 1.6. */
const panelSizes = (kind: 'scope' | 'graph'): [number, number, number][] => [...WIDTHS.flatMap((w) => heightsFrom(PG.minHeight(kind)).map((h) => [w, h, 1] as [number, number, number])), [800, 500, 1.6]];

describe('2. the instrument panel with this bench’s own content, at 338 and 353 wide', () => {
  it('ScopePanel and the spectrum GraphPanel: no word clashes from their least height to 300 (and 800 × 500 at 1.6), every view', () => {
    const seen = new Set<string>();
    for (const { m, t } of VIEWS) {
      const ins = m.scene.instrument;
      const key = JSON.stringify(ins);
      if (seen.has(key)) continue;
      seen.add(key);
      if (ins.kind === 'scope') {
        for (const [w, h, ts] of panelSizes('scope')) {
          const L = PG.scopeLayout(w, h, ts, scopeOpts(ins));
          assert.deepEqual(PG.labelClashes(L), [], `${t} at ${w} × ${h} ts ${ts}`);
          assert.ok(L.divH >= PG.SCOPE.MIN_DIV);
        }
        const e = PG.traceExtent(ins.samples, ins.voltsPerDiv, 0);
        assert.ok(!e.offTop && !e.offBottom, `${t}: the trace stays on the screen`);
        assert.equal(ins.label, `CH1 ${m.bezel[0].v}`);
        assert.equal(ins.caption, m.reading.refusal ? 'AC COUPLED, NO READING' : 'AC COUPLED');
      } else {
        for (const [w, h, ts] of panelSizes('graph')) {
          const g = LC.spectrumView(ins, w, h, ts);
          assert.deepEqual(PG.labelClashes(g.layout), [], `${t} at ${w} × ${h} ts ${ts}`);
        }
      }
    }
  });

  it('the spectrum: each line above the floor named by its frequency and marked at its tip; the floor a labeled curve; "dB re 1 V"', () => {
    for (const { m, t, v } of VIEWS) {
      const ins = m.scene.instrument;
      if (ins.kind !== 'spectrum') continue;
      for (const w of WIDTHS) {
      const g = LC.spectrumView(ins, w, PG.minHeight('graph'), 1);
      assert.equal(g.y.label, 'dB re 1 V');
      assert.deepEqual([g.x.min, g.x.max, g.x.scale], [20, 20000, 'log']);
      assert.deepEqual(g.curves.map((c: AnyRec) => [c.label, c.ink]), [['SPECTRUM', 'a'], ['NOISE FLOOR', 'b']]);
      assert.deepEqual(g.curves[1].points, ins.floorLine.map((f: AnyRec) => ({ x: f.hz, y: f.db })));
      // every line above the floor: a spike up to its level with a flat cap at the tip
      const tips = g.curves[0].points;
      assert.equal(tips.length, 6 * ins.peaks.length);
      ins.peaks.forEach((p: AnyRec, i: number) => {
        const s = tips.slice(6 * i, 6 * i + 6);
        assert.deepEqual(s.map((q: AnyRec) => q.y), [ins.axis.minDb, p.db, p.db, p.db, p.db, ins.axis.minDb]);
        assert.ok(s[2].x < p.hz && s[3].x > p.hz, 'the cap spans the line');
        assert.ok(p.rmsVolts > E.CASE_C_NOISE_FLOOR_V);
      });
      // its word: its own frequency (every line), or ONE word naming the whole run where the words cannot all be placed
      if (g.eachLabeled) assert.deepEqual(g.bands.map((b: AnyRec) => b.label), ins.peaks.map((p: AnyRec) => p.freqText), t);
      else {
        assert.equal(v.point, 'rail', `${t}: only the RAIL's long run of 100 Hz multiples is named as a run`);
        assert.deepEqual(g.bands.map((b: AnyRec) => b.label), [ins.runWords]);
        assert.match(ins.runWords, /^\d+ PEAKS, LARGEST \d[\d.]* m?V AT 100 Hz$/);
      }
      for (const b of g.bands) assert.ok(g.layout.labels.some((l: AnyRec) => l.role === 'band' && l.text === b.label), `${t}: "${b.label}" is printed`);
      // lines under the floor: dim, no word, never above the floor's drawn line
      const P = g.layout.plot;
      assert.equal(g.dim.length, ins.under.filter((u: AnyRec) => u.db > ins.axis.minDb).length);
      for (const u of ins.under) assert.ok(u.db <= ins.floorDb + 1e-9, `${t}: ${u.hz} Hz is under the floor`);
      for (const d of g.dim) {
        assert.ok(d.x >= P.x - 1e-6 && d.x <= P.x + P.w + 1e-6, t);
        assert.ok(d.y0 === P.y + P.h && d.y1 <= d.y0 && d.y1 >= P.y, t);
      }
      ins.under.forEach((u: AnyRec, i: number) => {
        const top = Math.min(u.db, LC.floorAt(ins.floorLine, u.hz));
        const d = g.dim[i];
        if (d) assert.ok(Math.abs(d.y1 - PG.graphY(g.layout, top)) < 1e-6, `${t}: dim line ${u.hz} Hz stops at its level or the floor's line`);
      });
      }
    }
  });

  it('JOB 1’s OUTPUT: 100, 200 and 300 Hz each named, on a log axis, words apart (staggered rows), at 338 and 353 and at 1.6', () => {
    const ins = M.modelC({ tool: 'spectrum', point: 'output', power: 'on' }, J1, false).scene.instrument;
    assert.deepEqual(ins.peaks.map((p: AnyRec) => p.freqText), ['100 Hz', '200 Hz', '300 Hz']);
    // 300 Hz is 1.5 dB over the 500 µV floor: no eye can judge that, so the words say it
    assert.ok(ins.peaks[2].db - ins.floorDb > 1.4 && ins.peaks[2].db - ins.floorDb < 1.6);
    for (const [w, h, ts] of panelSizes('graph')) {
      const g = LC.spectrumView(ins, w, h, ts);
      assert.equal(g.eachLabeled, true);
      const words = g.layout.labels.filter((l: AnyRec) => l.role === 'band');
      assert.deepEqual(words.map((l: AnyRec) => l.text), ['100 Hz', '200 Hz', '300 Hz']);
      for (let i = 0; i < words.length; i++) for (let j = i + 1; j < words.length; j++) assert.ok(!PG.overlaps(words[i].box, words[j].box, PG.LABEL_GAP), `${words[i].text} / ${words[j].text}`);
      // where 100 Hz and 200 Hz would touch on one row (both phone widths), the kit steps 200 Hz to the second row
      if (ts === 1) assert.notEqual(words[1].box.y, words[0].box.y, `200 Hz steps to the second row at ${w} × ${h}`);
      assert.deepEqual(PG.labelClashes(g.layout), []);
    }
  });

  it('the PEAKS readout counts the peaks and names them under the count; SHOULD counts; the panel says what the bezel says', () => {
    const at = (point: string, job: string, repaired = false) => M.modelC({ tool: 'spectrum', point, power: 'on' }, job, repaired);
    const pick = (m: AnyRec) => m.bezel.map((b: AnyRec) => [b.k, b.v, b.sub ?? null]);
    assert.deepEqual(pick(at('output', J1)), [['POINT', 'OUTPUT', null], ['PEAKS', '3 PEAKS', '100, 200, 300 Hz'], ['SHOULD', 'NONE', null]]);
    assert.deepEqual(pick(at('output', J2)), [['POINT', 'OUTPUT', null], ['PEAKS', '1 PEAK', '2 kHz'], ['SHOULD', 'NONE', null]]);
    assert.deepEqual(pick(at('rail', J1)), [['POINT', 'RAIL', null], ['PEAKS', '31 PEAKS', 'LARGEST 219.5 mV'], ['SHOULD', '18 PEAKS', 'LARGEST 22.45 mV']]);
    assert.deepEqual(pick(at('output', J1, true)), [['POINT', 'OUTPUT', null], ['PEAKS', 'NONE', null], ['SHOULD', 'NONE', null]]);
    assert.match(at('rail', J1).bezel[2].vA11y, /100 hertz to 1\.8 kilohertz|18 peaks/i, 'SHOULD’s spoken words keep the run');
    assert.match(at('output', J1).bezel[1].vA11y, /^above the noise floor, the spectrum shows peaks at 100 hertz, 200 hertz and 300 hertz$/);
    for (const { m } of VIEWS) {
      const ins = m.scene.instrument;
      if (ins.kind === 'scope') assert.equal(ins.display, m.reading.display);
      else if (m.reading.refusal) assert.equal(m.bezel[1].v, '—');
      else {
        const n = ins.peaks.length;
        assert.equal(m.bezel[1].v, n === 0 ? 'NONE' : n === 1 ? '1 PEAK' : `${n} PEAKS`);
        if (n > 3) assert.match(m.bezel[1].sub, /^LARGEST \d[\d.]* m?V$/);
        else if (n > 0) {
          const parts = ins.peaks.map((p: AnyRec) => p.freqText.split(' '));
          const oneUnit = n > 1 && parts.every((x: string[]) => x[1] === parts[0][1]);
          assert.equal(m.bezel[1].sub, oneUnit ? `${parts.map((x: string[]) => x[0]).join(', ')} ${parts[0][1]}` : parts.map((x: string[]) => x.join(' ')).join(', '));
        }
      }
    }
  });

  /** BezelReadouts' own measure (as test/electronicsBenchAPass2 uses it): Share Tech Mono at 0.6 em, the value at 13.5
   *  pt and the sub line at 11 pt, in a cell 16 px of padding and 1 px of border narrower than its share of the strip,
   *  1.2 px to spare. The strip is the panel less 19 dp (340 at 359, as Bench A measured); at 338 that is 319, the
   *  ruling's five cells of about 64 dp. */
  it('every bezel value and sub line fits whole in its cell at 338 wide (a cropped readout would drop its label)', () => {
    const STRIP = PG.NARROW_PANEL_W - 19;
    const fitsCell = (text: string, size: number, cellW: number) => [...text].length * size * 0.6 <= cellW - 17 - 1.2;
    for (const { m, t } of VIEWS) {
      const total = m.bezel.reduce((a: number, b: AnyRec) => a + (b.flex ?? 1), 0);
      for (const b of m.bezel) {
        const cellW = (STRIP * (b.flex ?? 1)) / total;
        assert.ok(fitsCell(b.v, 13.5, cellW), `${t}: ${b.k} "${b.v}" in ${cellW.toFixed(1)} px`);
        // A sub line is drawn at the largest size that fits, never under 9 pt (BezelReadouts: dockValueFitSize on the
        // web, fitValue on a phone). Only the spectrum's PEAKS and SHOULD sub lines (up to 16 characters: "LARGEST 219.5 mV",
        // "100, 200, 300 Hz") need less than 11 pt (FX6 rounds 4 and 5, WK2-C-23-01: by this 0.6 em estimate; in the real face they fit at 11 pt); every other one fits whole.
        if (b.sub && (b.k === 'PEAKS' || b.k === 'SHOULD')) assert.ok(fitsCell(b.sub, 9, cellW), `${t}: ${b.k} sub "${b.sub}" at 9 pt in ${cellW.toFixed(1)} px`);
        else if (b.sub) assert.ok(fitsCell(b.sub, 11, cellW), `${t}: ${b.k} sub "${b.sub}" in ${cellW.toFixed(1)} px`);
      }
    }
  });
});

/* ── 3. the stage ────────────────────────────────────────────────────────────────────────────────────────────── */

/** BenchStage.tsx's own panelHeights (the .tsx cannot load in node: its function is read from the source, types removed). */
const BS = read(`${DIR}/bench/BenchStage.tsx`);
const fnSrc = /export function panelHeights[\s\S]*?\n\}\n/.exec(BS)![0].replace(/^export /, '');
const panelHeights = new Function(`${stripTypeScriptTypes(fnSrc)}\nreturn panelHeights;`)() as (p: AnyRec[], total: number, ts: number) => number[];

describe('3. both panels fit a 338 × 255, a 353 × 255 and a 300-high stage', () => {
  it('stageFit + panelHeights with SHEET_MIN_H and the kit’s minHeight: each panel at or above its least height, both clash-free there', () => {
    assert.equal(SHEET_MIN_H, 154);
    const flex = Number(/const SHEET_FLEX = (\d+);/.exec(TSX)![1]);
    let checked = 0;
    for (const w of WIDTHS) for (const shown of [255, TOP_H]) for (const kind of ['scope', 'graph'] as const) {
      const minI = PG.minHeight(kind);
      // the page's own rule (bench/stageFit.ts): a drawing shown shorter than its panels' least heights scrolls at them
      const { full } = SF.sceneFit(shown, SHEET_MIN_H + minI);
      const hs = panelHeights([{ flex, minH: SHEET_MIN_H }, { minH: minI }], full, 1);
      assert.ok(hs[0] >= SHEET_MIN_H - 1e-9 && hs[1] >= minI - 1e-9, `${kind} at ${w} × ${shown}: ${hs}`);
      assert.ok(Math.abs(hs[0] + hs[1] - full) < 1e-6);
      for (const { m, t } of VIEWS) {
        const ins = m.scene.instrument;
        if ((ins.kind === 'scope') !== (kind === 'scope')) continue;
        assert.deepEqual(SG.labelClashes(SG.layoutSheet(m.scene.sheet, w, hs[0], 1)), [], `${t}: the sheet at ${w} × ${hs[0]}`);
        if (ins.kind === 'scope') assert.deepEqual(PG.labelClashes(PG.scopeLayout(w, hs[1], 1, scopeOpts(ins))), [], `${t} at ${w} × ${hs[1]}`);
        else assert.deepEqual(PG.labelClashes(LC.spectrumView(ins, w, hs[1], 1).layout), [], `${t} at ${w} × ${hs[1]}`);
        checked++;
      }
    }
    assert.equal(checked, 2 * 2 * VIEWS.length);
  });
});

/* ── 4. caseC.tsx: draws only ────────────────────────────────────────────────────────────────────────────────── */

describe('4. benches/caseC.tsx', () => {
  const code = TSX.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  it('RATCHET: no Math, no engine import, no number formatting', () => {
    assert.doesNotMatch(code, /\bMath\./);
    assert.doesNotMatch(code, /from '\.\.\/engine\//);
    assert.doesNotMatch(code, /\bfmt[A-Z]\w*\(|toFixed|toPrecision|toLocaleString|\bsig\(/);
  });
  it('two panels (the sheet and one instrument), a KEY cell per figure.key line, each the mark the drawing uses', () => {
    const cells = [...code.matchAll(/(keySwatch|panelSwatch)\('([\w:]+)'\)/g)].map((x) => x[2]);
    assert.deepEqual(cells, ['block', 'fault', 'test_point', 'capacitor_polar', 'current_arrow', 'test_point', 'test_point', 'reference', 'probe_scope', 'trace_a', 'curve_a', 'curve_b', 'band']);
    assert.equal(cells.length, CASE_C.figure.key.length);
    const key: string[] = CASE_C.figure.key;
    const starts = ['Box marked CLOSED, named WALL POWER', 'Red cross', 'RAIL:', 'C1:', 'Arrows marked LOAD 10 mA', 'SIGNAL IN:', 'OUTPUT:', 'Triangle marked REF', 'CH1 and CLIP', 'Scope trace', 'Spectrum', 'Noise floor', 'Light shading'];
    starts.forEach((s, i) => assert.ok(key[i].startsWith(s), `${i}: ${key[i]}`));
    assert.match(code, /traces=\{\[\{ id: 'ch1', label: s\.label, samples: s\.samples, voltsPerDiv: s\.voltsPerDiv, zeroDiv: 0, ink: 'a' \}\]\}/);
    assert.match(code, /id: 'drawing'/);
    assert.equal((code.match(/\bid: '(drawing|scope|spectrum)'/g) ?? []).length, 3, 'drawing + scope OR spectrum');
    assert.doesNotMatch(code, /anchor:/, 'a final case has no guide: no anchors');
    assert.deepEqual(M.ANCHORS_C, []);
    assert.match(code, /CASE_BENCH_C: CaseBench/);
    assert.match(code, /view: \(v, jobId, repaired\) => \{\n\s+const m = modelC\(v, jobId, repaired\);\n\s+return \{ bezel: m\.bezel, summary: m\.summary, reading: m\.reading, keyHere: m\.keyHere, panels: panelsC\(m\.scene\) \};/);
  });
});

/* ── 5. the case text ────────────────────────────────────────────────────────────────────────────────────────── */

describe('5. CASE_C text (ruling 2): plain words, exact numbers', () => {
  it('the MODEL line: no dash as punctuation, no "about" on an exact number, the numbers the bench prints', () => {
    const model: string = CASE_C.model;
    assert.doesNotMatch(model, /[—–]| - /);
    assert.doesNotMatch(model, /\babout\b/);
    // FX6 round 3 (ruling R14): the healthy rail reads 95.31 mV; the formula's 100 mV is named as the formula's.
    for (const n of ['10 mA', '100 Hz', '50 Hz', '120 Hz', '1000 µF', 'reads 95.31 mV peak to peak', '100 mV peak to peak for 1000 µF', '100 µF', '1 V peak to peak', 'reads 854.5 mV', 'noise floor is set at 500 µV']) assert.ok(model.includes(n), n);
    const healthy = M.modelC({ tool: 'scope_ac', point: 'rail', power: 'on' }, J2, false).bezel[1].v;
    assert.equal(healthy, '95.31 mV', 'the healthy rail reads exactly 95.31 mV: never "about"');
  });
  it('no "about 100 mV" anywhere in the case: the healthy rail reads exactly 100 mV', () => {
    assert.doesNotMatch(JSON.stringify(CASE_C), /about 100 mV/);
    for (const line of CASE_C.figure.key) assert.doesNotMatch(line, /[—–]| - |→|←/);
  });
});
