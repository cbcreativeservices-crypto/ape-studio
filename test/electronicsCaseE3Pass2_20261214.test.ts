/**
 * Electronics Workbench Lab: final Case B's bench, PASS 2, the drawing half (group E3, builder BENCH-E3, 2026-12-14).
 *   src/screens/lab/electronics/benches/caseBLayout.ts  the preamp as a schematic sheet; the scope's layout and limit lines
 *   src/screens/lab/electronics/benches/caseB.tsx       CASE_BENCH_B: the panels and the KEY (React: not loaded here)
 *
 * WIDTH RULING (lead, 2026-12-15): the phone panel is PG.NARROW_PANEL_W (338, a 360 dp phone) or PG.PHONE_PANEL_W
 * (353, a 375 dp phone) wide; every drawing is clash-free at both, text scale 1, at every height from its minH to 300.
 * 1. THE SHEET: sheetProblems is empty and labelClashes(layoutSheet(...)) is empty at both phone widths from
 *    SHEET_MIN_H_B to 300 tall (text scale 1) and at 800 × 500 (text scale 1.6), for every job × TOOL × TEST POINT × CLIP ×
 *    POWER × repaired; SHEET_MIN_H_B is the true least height; the sheet is the same on every job; its nets are the engine's; the leads sit on the nets the
 *    engine reads.
 * 2. THE INSTRUMENT PANELS with this case's own content at both phone widths: the scope's and the meter's labelClashes
 *    are empty from the kit's minHeight to 300; the scope's divisions and the meter's value stay readable. Every bezel
 *    value and sub line fits whole in its cell at 338 wide.
 * 3. VOLTS / DIV per test point, the same on every job: the largest wave any job shows fits on the screen, the working
 *    wave is as tall as the scope's 1, 2, 5 steps allow, and the ±4 V limit lines sit inside the screen at TP3 (where the
 *    flattened JOB 3 wave runs along them).
 * 4. THE STAGE: with BenchStage's panelHeights (copied, held to the source) and the kits' minHeight, both panels get their
 *    least height on a 338 × 255 and a 353 × 255 drawing when their least heights fit it; otherwise the page scrolls at
 *    the least heights (bench/stageFit.ts), which needs only true minH values.
 * 5. THE KEY: one cell per figure.key line, in order (source), each line marked only while its mark is drawn; the
 *    rewritten lines are the lead's rulings.
 * 6. SOURCE RATCHET: caseB.tsx draws only (no Math., no engine import, no number formatting).
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
/** True when a file uses one kind of line ending throughout (all CRLF or all LF) and has no lone CR. */
const oneLineEnding = (t: string): boolean => {
  const crlf = (t.match(/\r\n/g) ?? []).length;
  const lf = (t.match(/\n/g) ?? []).length;
  return !/\r(?!\n)/.test(t) && (crlf === 0 || crlf === lf);
};

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier) && context.parentURL) {
      const candidate = new URL(specifier + '.ts', context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});
const EW = '../src/screens/lab/electronics/';
const E = await import(`${EW}engine/caseB.ts`);
const M = await import(`${EW}benches/caseBModel.ts`);
const LB = await import(`${EW}benches/caseBLayout.ts`);
const S = await import(`${EW}art/schematic/sheet.ts`);
const G = await import(`${EW}art/schematic/geometry.ts`);
const PG = await import(`${EW}art/panels/geometry.ts`);
const { DIVS_Y } = await import(`${EW}engine/scope.ts`);
const { CASE_B } = await import(`${EW}data/caseB.ts`);
const { isCapsLabel } = await import(`${EW}bench/benchTypes.ts`);

type AnyRec = Record<string, any>;
type V = Record<string, string>;

const src = (rel: string): string => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8').replace(/\r\n/g, '\n');
const JOB_IDS: string[] = CASE_B.jobs.map((j: AnyRec) => j.id);
const ids = (cid: string): string[] => M.CONTROLS_B.find((c: AnyRec) => c.id === cid)!.options.map((o: AnyRec) => o.id);

/** Every setting of the dock (3 × 5 × 2 × 2 = 60). */
function allSettings(): V[] {
  const out: V[] = [];
  for (const tool of ids('tool')) for (const point of ids('point')) for (const clip of ids('clip')) for (const power of ids('power')) out.push({ tool, point, clip, power });
  return out;
}
/** Every view the bench can draw: job × setting × repaired, with the model's result. */
const VIEWS: { tag: string; v: V; jobId: string; repaired: boolean; m: AnyRec }[] = [];
for (const jobId of JOB_IDS) for (const v of allSettings()) for (const repaired of [false, true]) VIEWS.push({ tag: `${jobId} ${JSON.stringify(v)} ${repaired}`, v, jobId, repaired, m: M.modelB(v, jobId, repaired) });

/** The two phone panel widths (width ruling 2026-12-15): never retyped. */
const WIDTHS: readonly number[] = [PG.NARROW_PANEL_W, PG.PHONE_PANEL_W];
const S_W = PG.NARROW_PANEL_W;
/** Every height a panel can be given, from its least height to 300 (every dp). */
const heightsFrom = (minH: number): number[] => {
  const out: number[] = [];
  for (let h = minH; h <= 300; h++) out.push(h);
  return out;
};

/* ── bench/BenchStage.tsx panelHeights, copied (a .tsx does not load in node); the test below holds the copy to it ── */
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
/** The two panels caseB.tsx mounts for a scene (sizes only: caseBLayout's sheet sizes, the kits' minHeight). */
const panelsOf = (scene: AnyRec): AnyRec[] => [
  { id: 'drawing', flex: LB.SHEET_FLEX_B, minH: LB.SHEET_MIN_H_B },
  { id: scene.instrument.kind, minH: PG.minHeight(scene.instrument.kind) },
];
/** The drawing's share of the 365 dp glass on a tall phone (width ruling). */
const STAGE_H = 255;
const heightsOf = (scene: AnyRec, total = STAGE_H): number[] => panelHeights(panelsOf(scene), total, 1);

/* ── 1. the sheet ───────────────────────────────────────────────────────── */

describe('1. the preamp sheet', () => {
  it('sheetProblems is empty and labelClashes is empty at 338 and 353 wide from SHEET_MIN_H_B to 300 (1) and at 800 × 500 (1.6), on every view', () => {
    const seen = new Map<string, string>();
    for (const x of VIEWS) {
      const sheet = x.m.scene.sheet;
      const key = JSON.stringify(sheet);
      if (seen.has(key)) continue;
      seen.set(key, x.tag);
      assert.deepEqual(S.sheetProblems(sheet), [], x.tag);
      for (const w of WIDTHS) for (const h of heightsFrom(LB.SHEET_MIN_H_B)) {
        assert.deepEqual(G.labelClashes(G.layoutSheet(sheet, w, h, 1)), [], `${x.tag} at ${w} × ${h}`);
      }
      assert.deepEqual(G.labelClashes(G.layoutSheet(sheet, 800, 500, 1.6)), [], `${x.tag} at 800 × 500, text scale 1.6`);
    }
    assert.ok(seen.size >= 20, `${seen.size} distinct sheets checked`);
  });

  it('SHEET_MIN_H_B is the TRUE least height at 338 wide: one dp less and some view loses a word', () => {
    const sheets = new Map(VIEWS.map((x) => [JSON.stringify(x.m.scene.sheet), x.m.scene.sheet]));
    const clashAt = (h: number) => [...sheets.values()].some((sh) => G.labelClashes(G.layoutSheet(sh, PG.NARROW_PANEL_W, h, 1)).length > 0);
    assert.equal(clashAt(LB.SHEET_MIN_H_B), false);
    assert.equal(clashAt(LB.SHEET_MIN_H_B - 1), true);
  });

  it('the SAME preamp on every job and after every repair: only POWER and the leads change the sheet', () => {
    for (const v of allSettings()) {
      const sheets = JOB_IDS.flatMap((j) => [false, true].map((r) => JSON.stringify(M.modelB(v, j, r).scene.sheet)));
      assert.equal(new Set(sheets).size, 1, JSON.stringify(v));
    }
    const a = M.modelB({ ...M.START_B, power: 'on' }, 'cb_job_1', false).scene.sheet;
    const b = M.modelB({ ...M.START_B, power: 'off' }, 'cb_job_1', false).scene.sheet;
    assert.deepEqual(a.wires, b.wires);
    assert.deepEqual(
      a.parts.map((p: AnyRec) => ({ ...p, look: undefined })),
      b.parts.map((p: AnyRec) => ({ ...p, look: undefined })),
    );
    assert.deepEqual(b.parts.filter((p: AnyRec) => p.look === 'off').map((p: AnyRec) => p.id), ['gen', 'u1'], 'POWER OFF: the generator and the op-amp are off');
    assert.equal(a.parts.filter((p: AnyRec) => p.look).length, 0, 'POWER ON: nothing marked');
    assert.equal(a.parts.filter((p: AnyRec) => p.kind === 'reference').length, 1, 'one REF mark');
    assert.ok(a.parts.every((p: AnyRec) => p.value === undefined), 'no values on the sheet (they are in the KEY lines and the SHOULD readout)');
  });

  it('the drawing’s nets are the engine’s: every pin on the net engine/caseB.ts solves', () => {
    const sheet = M.modelB(M.START_B, 'cb_job_1', false).scene.sheet;
    const nets = S.netsOf(sheet);
    const N = E.NET_B;
    assert.deepEqual(nets.gen, { plus: N.tp1, minus: N.ref });
    assert.deepEqual(nets.cin, { plus: N.tp1, minus: N.tp2 });
    assert.deepEqual(nets.u1, { plus: N.tp2, minus: N.inMinus, out: N.tp3, vp: N.vPos, vn: N.vNeg });
    assert.deepEqual(nets.vpos, { t: N.vPos });
    assert.deepEqual(nets.vneg, { t: N.vNeg });
    assert.deepEqual(nets.ref, { p: N.ref });
    for (const [tp, net] of Object.entries({ tp1: N.tp1, tp2: N.tp2, tp3: N.tp3 })) assert.deepEqual(nets[tp], { p: net }, tp);
    // The resistors join the same two nets as the engine's parts (either way round).
    const engine = Object.fromEntries(E.CASEB_SCHEMATIC.parts.map((p: AnyRec) => [p.id, [p.a, p.b].sort()]));
    for (const id of ['rb', 'rg', 'rf']) assert.deepEqual([nets[id].a, nets[id].b].sort(), engine[id], id);
    assert.deepEqual([nets.cin.plus, nets.cin.minus].sort(), engine.cin, 'Cin (an open part for DC) between TP1 and TP2');
    // The rails as drawn are the engine's names (a terminal is a port).
    assert.equal(sheet.parts.find((p: AnyRec) => p.id === 'vpos').name, '+5 V');
    assert.equal(sheet.parts.find((p: AnyRec) => p.id === 'vneg').name, '−5 V');
  });

  it('the leads: the scope tip on the test point TEST POINT picks and its clip on the net CLIP names; the meter’s RED and BLACK on the nets the engine reads; parked leads are not drawn', () => {
    const netAt = (sheet: AnyRec, at: AnyRec): string[] => sheet.wires.filter((w: AnyRec) => S.onPath(at, w.pts)).map((w: AnyRec) => w.net);
    let scopeViews = 0;
    let meterViews = 0;
    for (const x of VIEWS) {
      const { sheet, leads } = x.m.scene;
      const probes: AnyRec[] = sheet.probes ?? [];
      if (leads.kind === 'scope') {
        if (!leads.tip) {
          assert.deepEqual(probes, [], `${x.tag}: the probe is parked`);
          continue;
        }
        scopeViews++;
        assert.deepEqual(probes.map((p) => p.lead), ['scope', 'clip'], x.tag);
        assert.deepEqual(probes[0]!.at, LB.TP_AT_B[x.v.point], `${x.tag}: CH1 on the test point`);
        assert.equal(probes[0]!.label, 'CH1');
        assert.ok(netAt(sheet, probes[0]!.at).includes(leads.tip), x.tag);
        assert.ok(netAt(sheet, probes[1]!.at).includes(leads.clip), `${x.tag}: the clip on ${leads.clip}`);
        assert.equal(leads.clip, x.v.clip === 'output' ? E.NET_B.tp3 : E.NET_B.ref, x.tag);
      } else {
        meterViews++;
        assert.deepEqual(probes.map((p) => p.lead), ['red', 'black'], x.tag);
        const [red, black] = leads.pairs[0];
        assert.ok(netAt(sheet, probes[0]!.at).includes(red), `${x.tag}: RED on ${red}`);
        assert.ok(netAt(sheet, probes[1]!.at).includes(black), `${x.tag}: BLACK on ${black}`);
      }
    }
    assert.ok(scopeViews > 0 && meterViews > 0);
    // RF is read across Rf: RED on TP3's net, BLACK on the − input's, the two ends of Rf.
    const rf = M.modelB({ ...M.START_B, tool: 'meter_ohms', point: 'rf' }, 'cb_job_1', false).scene;
    const nets = S.netsOf(rf.sheet);
    const pr = rf.sheet.probes;
    assert.deepEqual([netAt(rf.sheet, pr[0].at)[0], netAt(rf.sheet, pr[1].at)[0]].sort(), [nets.rf.a, nets.rf.b].sort());
  });
});

/* ── 2. the instrument panels ───────────────────────────────────────────── */

describe('2. the instrument panels with this case’s content at 338 and 353 wide', () => {
  it('the scope (limit lines included): labelClashes is empty from its minHeight to 300, on every view; the divisions stay readable', () => {
    const seen = new Set<string>();
    for (const x of VIEWS) {
      const s = x.m.scene.instrument;
      if (s.kind !== 'scope') continue;
      const key = JSON.stringify([s.label, s.voltsPerDiv, s.caption, s.trigger, s.limitVolts, s.samples.length ? PG.traceExtent(s.samples, s.voltsPerDiv, 0) : null]);
      if (seen.has(key)) continue;
      seen.add(key);
      for (const w of WIDTHS) for (const h of heightsFrom(PG.minHeight('scope'))) {
        const L = LB.scopeLayoutB(s, w, h, 1);
        assert.deepEqual(PG.labelClashes(L), [], `${x.tag} at ${w} × ${h}`);
        assert.ok(L.divH >= PG.SCOPE.MIN_DIV, `${x.tag}: a division is ${L.divH} dp at ${w} × ${h}`);
        for (const r of LB.limitRulesB(s, w, h, 1)) assert.ok(r.y > L.grat.y + 1 && r.y < L.grat.y + L.grat.h - 1, `${x.tag}: ${r.id} inside the screen at ${w} × ${h}`);
      }
    }
    assert.ok(seen.size >= 6);
  });

  it('the meter (RAILS included): labelClashes is empty from its minHeight to 300, on every view; the value stays large', () => {
    const seen = new Set<string>();
    for (const x of VIEWS) {
      const s = x.m.scene.instrument;
      if (s.kind !== 'meter') continue;
      const key = JSON.stringify(s);
      if (seen.has(key)) continue;
      seen.add(key);
      for (const w of WIDTHS) for (const h of heightsFrom(PG.minHeight('meter'))) {
        const L = PG.meterLayout(w, h, 1, { mode: s.mode, display: s.display, sub: s.sub, refused: s.refused, redJack: 'v_ohm' });
        assert.deepEqual(PG.labelClashes(L), [], `${x.tag} at ${w} × ${h}`);
        if (!s.refused) assert.ok(L.value.fs >= PG.METER.VALUE_MIN_FS, `${x.tag}: the value at ${L.value.fs} pt (${w} × ${h})`);
      }
    }
    assert.ok(seen.has(JSON.stringify({ kind: 'meter', mode: 'vdc', display: '+5 V', sub: '+5 V RAIL', refused: false })), 'RAILS checked');
    assert.ok(seen.size >= 6);
  });

  /** BezelReadouts' own measure (rack/BezelReadouts.tsx): Share Tech Mono at 0.6 em, the value at 13.5 pt and the sub
   *  line at 11 pt, 16 px of padding and 1 px of border, 1.2 px to spare; the strip at 338 wide is about 320 dp (five
   *  cells about 64 dp each, width ruling). A value or sub line fits WHOLE at its own size. */
  it('every bezel value and sub line the model can show fits whole in its cell at 338 wide', () => {
    const STRIP = PG.NARROW_PANEL_W - 18;
    const fitsCell = (text: string, size: number, cellW: number) => [...text].length * size * 0.6 <= cellW - 17 - 1.2;
    for (const x of VIEWS) {
      const bz = x.m.bezel;
      const total = bz.reduce((a: number, b: AnyRec) => a + (b.flex ?? 1), 0);
      for (const b of bz) {
        const cellW = (STRIP * (b.flex ?? 1)) / total;
        assert.ok(fitsCell(b.v, 13.5, cellW), `${x.tag}: ${b.k} "${b.v}" in ${cellW.toFixed(1)} dp`);
        if (b.sub) assert.ok(fitsCell(b.sub, 11, cellW), `${x.tag}: ${b.k} sub "${b.sub}" in ${cellW.toFixed(1)} dp`);
      }
    }
    assert.deepEqual(M.BEZEL_FLEX_B, { POINT: 0.9, PEAK: 1, SHAPE: 1.4, SHOULD: 1 });
  });

  it('what each panel shows: the trace and its tag, NOT TRIGGERED on a flat line, the bench’s words when it gives no trace; the meter’s value, its line and REFUSED', () => {
    const at = (v: V, j = 'cb_job_3', r = false) => M.modelB({ ...M.START_B, ...v }, j, r).scene.instrument;
    const t3 = at({ point: 'tp3', power: 'on' });
    assert.deepEqual([t3.label, t3.voltsPerDiv, t3.trigger, t3.caption, t3.limitVolts], ['CH1 TP3', 2, { levelDiv: 0, armed: true }, '', 4]);
    const off = at({ point: 'tp2' });
    assert.deepEqual([off.label, off.trigger.armed, off.caption, off.samples.every((y: number) => y === 0)], ['CH1 TP2', false, '', true], 'POWER OFF: a flat line, NOT TRIGGERED');
    assert.deepEqual([at({ point: 'rails', power: 'on' }).label, at({ point: 'rails', power: 'on' }).caption], ['CH1', 'NO READING: PROBE PARKED']);
    assert.deepEqual([at({ clip: 'output', power: 'on' }).caption, at({ clip: 'output', power: 'on' }).samples.length], ['NO READING: CLIP IS ON OUTPUT', 0]);
    assert.equal(at({ power: 'on' }, 'job_x').caption, 'NO UNIT ON THE BENCH');
    assert.deepEqual(at({ tool: 'meter_vdc', point: 'rails', power: 'on' }), { kind: 'meter', mode: 'vdc', display: '+5 V', sub: '+5 V RAIL', refused: false });
    assert.deepEqual(at({ tool: 'meter_vdc', point: 'tp2', power: 'on' }), { kind: 'meter', mode: 'vdc', display: '0 V', sub: 'TP2 TO REF', refused: false });
    assert.deepEqual(at({ tool: 'meter_ohms', point: 'rf' }, 'cb_job_1'), { kind: 'meter', mode: 'ohms', display: '30 kΩ', sub: 'ACROSS RF', refused: false });
    assert.deepEqual(at({ tool: 'meter_ohms', point: 'rf', power: 'on' }), { kind: 'meter', mode: 'ohms', display: '—', sub: 'POWER IS ON', refused: true });
    assert.deepEqual(at({ tool: 'meter_ohms', point: 'tp1' }), { kind: 'meter', mode: 'ohms', display: '—', sub: 'RF ONLY', refused: true });
    // Every panel word is a capital label with its unit symbols in their own case.
    for (const x of VIEWS) {
      const s = x.m.scene.instrument;
      for (const w of s.kind === 'scope' ? [s.label, s.caption] : [s.sub]) assert.ok(isCapsLabel(w), `${x.tag}: ${w}`);
    }
  });
});

/* ── 3. VOLTS / DIV ─────────────────────────────────────────────────────── */

describe('3. VOLTS / DIV per test point, the same on every job', () => {
  const HALF = DIVS_Y / 2;
  const STEPS = [0.1, 0.2, 0.5, 1, 2, 5];
  it('one setting per test point on every job, printed on the screen (the kit) and said in the summary', () => {
    for (const point of ['tp1', 'tp2', 'tp3']) {
      const vs = new Set<number>();
      for (const jobId of JOB_IDS) for (const repaired of [false, true]) for (const power of ['on', 'off']) {
        const m = M.modelB({ ...M.START_B, point, power }, jobId, repaired);
        vs.add(m.scene.instrument.voltsPerDiv);
        const words = `${M.sayB(PG.voltsPerDivText(m.scene.instrument.voltsPerDiv).replace('/div', ''))} per division`;
        assert.ok(m.summary.includes(words), `${point} ${jobId}: the summary says "${words}": ${m.summary}`);
      }
      assert.deepEqual([...vs], [E.CASEB_VOLTS_PER_DIV[point]], point);
    }
    assert.deepEqual(E.CASEB_VOLTS_PER_DIV, { tp1: 1, tp2: 1, tp3: 2 });
    assert.equal(PG.voltsPerDivText(1), '1 V/div');
    assert.equal(PG.voltsPerDivText(2), '2 V/div');
  });

  it('the largest wave any job shows fits the screen; one step finer would not; at TP3 the limit lines sit inside the screen, never on its edge', () => {
    for (const point of ['tp1', 'tp2', 'tp3']) {
      const vpd = E.CASEB_VOLTS_PER_DIV[point];
      let largest = 0;
      for (const variant of E.CASE_B_VARIANTS) {
        const r = E.caseBBench({ variant, tool: 'scope', point, clip: 'reference', powered: true });
        largest = Math.max(largest, ...r.samples.map(Math.abs));
      }
      assert.ok(largest / vpd <= HALF, `${point}: ${largest} V at ${vpd} V/div fits`);
      const finer = STEPS[STEPS.indexOf(vpd) - 1]!;
      const limitDiv = 4 / finer;
      // One step finer: the largest wave leaves the screen (TP1, TP2), or the ±4 V limit sits on its edge (TP3).
      assert.ok(largest / finer > HALF || (point === 'tp3' && limitDiv >= HALF), `${point}: ${finer} V/div would not do`);
    }
    const t3 = E.caseBBench({ variant: 'input_overdriven', tool: 'scope', point: 'tp3', clip: 'reference', powered: true });
    assert.ok(t3.limitVolts / t3.voltsPerDiv < HALF);
    // The working unit's waves: 0.5 division peak at each test point (500 mV at 1 V/div, 1 V at 2 V/div).
    for (const point of ['tp1', 'tp2', 'tp3']) {
      const r = E.caseBBench({ variant: 'correct', tool: 'scope', point, clip: 'reference', powered: true });
      assert.equal(r.peakVolts / r.voltsPerDiv, 0.5, point);
    }
  });

  it('the ±4 V limit lines: two dashed rules across the screen at ±2 divisions at TP3 only; JOB 3’s flattened wave runs along them', () => {
    for (const x of VIEWS) {
      const s = x.m.scene.instrument;
      if (s.kind !== 'scope') continue;
      const [, h] = heightsOf(x.m.scene);
      const rules = LB.limitRulesB(s, S_W, h!, 1);
      const want = x.v.point === 'tp3' && !x.m.reading.refusal;
      assert.equal(rules.length, want ? 2 : 0, x.tag);
      if (!want) continue;
      const L = LB.scopeLayoutB(s, S_W, h!, 1);
      for (const r of rules) {
        assert.ok(r.y > L.grat.y + 1 && r.y < L.grat.y + L.grat.h - 1, `${x.tag}: ${r.id} inside the screen`);
        assert.deepEqual([r.x0, r.x1], [L.grat.x, L.grat.x + L.grat.w]);
      }
      assert.ok(Math.abs(rules[0]!.y - (L.cy - 2 * L.divH)) < 1e-9 && Math.abs(rules[1]!.y - (L.cy + 2 * L.divH)) < 1e-9, x.tag);
    }
    const s = M.modelB({ ...M.START_B, point: 'tp3', power: 'on' }, 'cb_job_3', false).scene.instrument;
    for (const w of WIDTHS) {
      const L = LB.scopeLayoutB(s, w, PG.minHeight('scope'), 1);
      const top = PG.tracePoints(s.samples, s.voltsPerDiv, 0, L).pts.reduce((a: number, p: AnyRec) => Math.min(a, p.y), Infinity);
      assert.ok(Math.abs(top - LB.limitRulesB(s, w, PG.minHeight('scope'), 1)[0]!.y) < 1e-9, `the flattened top is the +4 V line (${w})`);
    }
  });
});

/* ── 4. the stage ───────────────────────────────────────────────────────── */

describe('4. the stage: 338 × 255 and 353 × 255', () => {
  it('the copy of panelHeights is BenchStage’s own', () => {
    const norm = (s: string) => s.replace(/\/\/.*$/gm, '').replace(/[!\s]/g, '').replace(/:readonlyBenchPanel\[\]|:readonlyAnyRec\[\]/, '');
    const theirs = /export function panelHeights[\s\S]*?\n}\n/.exec(src(`${EW}bench/BenchStage.tsx`))![0];
    const here = fileURLToPath(import.meta.url);
    const ours = /^function panelHeights[\s\S]*?\n}\n/m.exec(readFileSync(here, 'utf8').replace(/\r\n/g, '\n'))![0];
    assert.equal(norm(ours).replace(/^exportfunction|^function/, ''), norm(theirs).replace(/^exportfunction|^function/, ''));
  });

  it('at 255 tall (text scale 1): the schematic and the scope each get at least their least height; the schematic with the meter scrolls at their least heights', () => {
    assert.equal(PG.minHeight('scope'), 114);
    assert.equal(PG.minHeight('meter'), 166);
    const scope = heightsOf({ instrument: { kind: 'scope' } });
    assert.ok(LB.SHEET_MIN_H_B + PG.minHeight('scope') <= STAGE_H, 'the scope view’s least heights fit 255');
    assert.ok(scope[0]! >= LB.SHEET_MIN_H_B - 1e-9 && scope[1]! >= 114 - 1e-9, `scope view: ${scope.join(' / ')}`);
    // The meter view needs 119 + 166 = 285 > 255: the page scrolls at the least heights (bench/stageFit.ts), both
    // proven clash-free above at 338 and 353 wide.
    assert.ok(LB.SHEET_MIN_H_B + PG.minHeight('meter') > STAGE_H);
    // Every height the schematic is given at 255 is one proven clash-free (section 1 covers SHEET_MIN_H_B to 300).
    assert.ok(scope[0]! <= 300);
  });
});

/* ── 5. the KEY ─────────────────────────────────────────────────────────── */

describe('5. the KEY', () => {
  const tsx = src(`${EW}benches/caseB.tsx`);
  it('one cell per figure.key line, in order, each the mark the drawing uses', () => {
    const block = /const KEY_CELLS_B: readonly KeyCell\[\] = \[([\s\S]*?)\n\];/.exec(tsx)![1]!;
    const cells = [...block.matchAll(/keySwatch\('([\w:]+)'\)|(LIMIT_SWATCH)/g)].map((m) => m[1] ?? m[2]);
    const want = ['source_ac', 'test_point', 'test_point', 'capacitor_polar', 'test_point', 'resistor', 'opamp', 'resistor', 'resistor', 'test_point', 'terminal', 'reference', 'probe_scope', 'probe_red', 'LIMIT_SWATCH'];
    assert.equal(CASE_B.figure.key.length, want.length);
    assert.deepEqual(cells, want);
    const lead = ['Circle with a wave', 'TP1, TP2, TP3', 'TP1:', 'Cin:', 'TP2:', 'Rb:', 'Triangle', 'Rg:', 'Rf:', 'TP3:', '+5 V and −5 V', 'Stem with a small open triangle, marked REF', 'CH1 and CLIP', 'RED and BLACK', 'Dashed lines'];
    CASE_B.figure.key.forEach((line: string, i: number) => assert.ok(line.startsWith(lead[i]!), `${i}: ${line}`));
  });

  it('a probe line or the limit lines are marked only while the drawing shows them; every other line always', () => {
    const idx = (start: string) => CASE_B.figure.key.findIndex((l: string) => l.startsWith(start));
    for (const x of VIEWS) {
      const leads = new Set((x.m.scene.sheet.probes ?? []).map((p: AnyRec) => p.lead));
      const s = x.m.scene.instrument;
      const k = x.m.keyHere;
      assert.equal(k[idx('CH1 and CLIP')], leads.has('scope'), x.tag);
      assert.equal(k[idx('RED and BLACK')], leads.has('red'), x.tag);
      assert.equal(k[idx('Dashed lines')], s.kind === 'scope' && LB.limitRulesB(s, S_W, PG.minHeight('scope'), 1).length === 2, x.tag);
      k.forEach((on: boolean, i: number) => {
        if (![idx('CH1 and CLIP'), idx('RED and BLACK'), idx('Dashed lines')].includes(i)) assert.equal(on, true, `${x.tag}: line ${i}`);
      });
    }
  });

  it('the lead’s text rulings: caption, the REF mark, the probe lines, the POWER note', () => {
    assert.ok(CASE_B.figure.caption.endsWith('Below the schematic, the instrument that TOOL picks: the scope screen shows the wave at the test point that TEST POINT picks, and the meter shows its reading.'));
    assert.ok(!CASE_B.figure.key.some((l: string) => /Three short lines/.test(l)), 'the drawn mark is a stem with an open triangle');
    assert.match(CASE_B.figure.key.find((l: string) => l.startsWith('Stem'))!, /0 V, the reference point every reading is taken from/);
    const power = CASE_B.controls.find((c: AnyRec) => c.id === 'power')!;
    assert.match(power.note, /POWER OFF also turns off the signal generator/);
    assert.match(CASE_B.figure.key.find((l: string) => l.startsWith('Rf:'))!, /^Rf: the feedback resistor, 10 kΩ, /, 'Rf’s value is in its KEY line');
    assert.match(CASE_B.figure.key.find((l: string) => l.startsWith('RED and BLACK'))!, /At RAILS they are drawn on the \+5 V rail and REF/, 'which rail the one pair is on');
    assert.ok(CASE_B.glossary.includes('Clipping'), 'left as it is (lead): NOT VERIFIED against the glossary');
  });
});

/* ── 6. source ratchet ──────────────────────────────────────────────────── */

describe('6. source ratchet', () => {
  it('benches/caseB.tsx only draws: no Math., no engine import, no number formatting, at most three panels', () => {
    const s = src(`${EW}benches/caseB.tsx`);
    const code = s.replace(/\/\*\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    assert.doesNotMatch(code, /\bMath\./);
    assert.doesNotMatch(code, /from '\.\.\/engine\//);
    assert.doesNotMatch(code, /\.toFixed\(|\.toPrecision\(|\bfmt[A-Z]\w*\(|\bsig\(|toLocaleString|voltsPerDivText\(|timePerDivText\(/);
    assert.ok((code.match(/\bid: '/g) ?? []).length <= 3 + 1, 'the drawing, the scope or the meter (rule E3: at most three panels)');
    assert.match(code, /export const CASE_BENCH_B: CaseBench = \{/);
  });
  // One kind of line ending per file, never mixed. A Windows checkout (core.autocrlf=true) writes CRLF, so the
  // working copy is not required to be LF; git stores LF either way (found on a clean worktree, 2026-12-20).
  it('the new files have one kind of line ending', () => {
    for (const f of ['benches/caseB.tsx', 'benches/caseBLayout.ts', 'benches/caseBModel.ts', 'engine/caseB.ts', 'data/caseB.ts']) {
      assert.ok(oneLineEnding(readFileSync(fileURLToPath(new URL(`${EW}${f}`, import.meta.url)), 'utf8')), f);
    }
  });
});
