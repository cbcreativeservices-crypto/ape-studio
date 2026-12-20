/**
 * Electronics Workbench Lab: final Case A, PASS 2 (group E5, builder BENCH-E5, 2026-12-14): the drawing half.
 *   src/screens/lab/electronics/art/micCable/geometry.ts  the cable drawing, pure (proved here)
 *   src/screens/lab/electronics/art/micCable/scene.tsx    its Skia paint and KEY swatches (React: read as source only)
 *   src/screens/lab/electronics/benches/caseA.tsx         CASE_BENCH_A (React: read as source only)
 *   src/screens/lab/electronics/benches/caseAModel.ts     the scene it draws (its own test: electronicsCaseE5_20261214)
 *
 * Pins:
 *   1. every state the bench can reach (job × METER × PROBES × FLEX × repaired) and every probe pair × flex × clamp
 *      look × rework state: words one line, inside the box, at least 9 pt, no two overlapping, none on a part, a
 *      face, a ring, the cable, a lead or the leader; at the drawing's scale on the 338 and 353 wide panels (a 360
 *      and a 375 dp phone, EW_WIDTH_RULING 2026-12-15) at every height from its least height to 300, in FULL
 *      SCREEN at 800 wide and text scale 1.6, and at 3x;
 *   2. both panels fit the 338 x 255 and 353 x 255 stage (a 365 dp glass): BenchStage's own panelHeights (read from
 *      its source) with stageFit and the case's KEY; the meter kit's labelClashes is empty for every meter state;
 *   2c. every bezel value and sub line whole in its cell at 338 and 353 wide;
 *   2b. ONE meter: each lead runs from its jack (meter panel, leadsUp) to its probe (drawing) as one line, meeting
 *      at the join within 0.5 px, never crossing the other; the kit without leadsUp is byte for byte as before;
 *   3. the drawing is the real thing: the pins on the XLR triangle of art/solder (imported, not restated), the tips
 *      on the pins PROBES names, the leads in their own lanes to the bottom edge, both clamps alike, the arch beside
 *      the bent end only, the close-up only during a clamp look, the rework marks only after the repair;
 *   4. the drawing never shows the fault: the scene and the layout hold no fault, and two jobs draw the same picture
 *      wherever their readings agree;
 *   5. the KEY: one cell per figure.key line, every word the drawing prints is named by a key line;
 *   6. caseA.tsx: no Math, no engine import, no number formatting, two panels, the kit's meter at minHeight.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks, stripTypeScriptTypes } from 'node:module';
import { join } from 'node:path';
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
const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const EW = '../src/screens/lab/electronics/';
const DIR = 'src/screens/lab/electronics';
const M = await import(`${EW}benches/caseAModel.ts`);
const G = await import(`${EW}art/micCable/geometry.ts`);
const SO = await import(`${EW}art/solder/geometry.ts`);
const B = await import(`${EW}art/benchScene/geometry.ts`);
const PG = await import(`${EW}art/panels/geometry.ts`);
const FIT = await import('../src/screens/lab/grounding/art/sharedB/fit.ts');
const SF = await import(`${EW}bench/stageFit.ts`);
const { CASE_A } = await import(`${EW}data/caseA.ts`);

type AnyRec = Record<string, any>;
type V = Record<string, string>;
type Pt = { x: number; y: number };

const JOB_IDS = CASE_A.jobs.map((j: AnyRec) => j.id) as string[];
const ctl = (id: string) => M.CONTROLS_A.find((c: AnyRec) => c.id === id).options.map((o: AnyRec) => o.id) as string[];
function allSettings(): V[] {
  const out: V[] = [];
  for (const meter of ctl('meter')) for (const probes of ctl('probes')) for (const flex of ctl('flex')) out.push({ meter, probes, flex });
  return out;
}
/** Every scene the case page can show. */
function reachableScenes(): { tag: string; scene: AnyRec }[] {
  const out: { tag: string; scene: AnyRec }[] = [];
  for (const j of JOB_IDS) for (const rep of [false, true]) for (const v of allSettings()) out.push({ tag: `${j}/${rep ? 'repaired' : 'before'}/${v.meter}/${v.probes}/${v.flex}`, scene: M.modelA(v, j, rep).scene });
  return out;
}
/** Every probe pair × flex × clamp look × rework state (including ones no job reaches). */
function everyDrawing(): { tag: string; scene: AnyRec }[] {
  const out: { tag: string; scene: AnyRec }[] = [];
  const pairs = ctl('probes').map((id) => {
    const s = M.modelA({ meter: 'ohms', probes: id, flex: 'still' }, JOB_IDS[0]!, false).scene.probes;
    return { id, red: s.red, black: s.black };
  });
  const looks = [null, ...(['A', 'B'] as const).flatMap((end) => [true, false].map((grips) => ({ end, grips, words: grips ? 'Clamp grips the jacket' : 'Jacket slides in the clamp' })))];
  const reworks = [null, { end: 'B', pins: [2], clampTightened: false }, { end: 'A', pins: [2, 3], clampTightened: false }, { end: 'A', pins: [3], clampTightened: true }, { end: 'A', pins: [1, 2, 3], clampTightened: true }, { end: 'B', pins: [1, 2, 3], clampTightened: true }];
  for (const p of pairs)
    for (const bent of [null, 'A', 'B'] as const)
      for (const look of looks) {
        if (look && look.end !== bent) continue; // a look needs the cable bent at that end
        for (const rw of reworks) out.push({ tag: `${p.id}/${bent}/${look ? look.end + (look.grips ? 'grips' : 'slides') : '-'}/${rw ? rw.end + rw.pins.join('') : '-'}`, scene: { probes: { red: p.red, black: p.black }, bent, look, reworked: rw } });
      }
  return out;
}

/* ── the stage: BenchStage's own panelHeights, read from its source ───────── */

function benchPanelHeights(): (panels: AnyRec[], total: number, ts: number) => number[] {
  const src = read(`${DIR}/bench/BenchStage.tsx`);
  const start = src.indexOf('export function panelHeights');
  assert.ok(start >= 0, 'BenchStage.tsx exports panelHeights');
  const end = src.indexOf('\n}\n', start);
  const fn = stripTypeScriptTypes(src.slice(start, end + 2).replace(/^export /, ''));
  return new Function(`${fn}\nreturn panelHeights;`)();
}
const panelHeights = benchPanelHeights();
const KEY = CASE_A.figure.key as string[];
const METER_MIN = PG.minHeight('meter') as number;
const PANELS = [
  { id: 'drawing', flex: 2, minH: G.MIC_CABLE_MIN_H },
  { id: 'meter', minH: METER_MIN },
];
/** The phone panels (EW_WIDTH_RULING 2026-12-15): 338 (a 360 dp phone) and 353 (a 375 dp phone), from the kit. */
const PHONE_WS = [PG.NARROW_PANEL_W, PG.PHONE_PANEL_W] as number[];
/** The case page's stage on a tall phone's 365 dp glass, as BenchStage splits it (stageFit's floor and fit,
 *  splitStage, panelHeights): about 255 for the drawing. */
const stageAt = (W: number, glass = 365) => {
  const minScene = PANELS.reduce((s, p) => s + p.minH, 0);
  const split = FIT.splitStage(W, glass, 1, KEY.length, KEY, SF.sceneFloor(glass, minScene));
  const { full: sceneH } = SF.sceneFit(split.scene.h, minScene);
  const [drawingH, meterH] = panelHeights(PANELS, sceneH, 1);
  return { W, glass, split, sceneH, drawingH: drawingH!, meterH: meterH!, k: G.micCableFit(W).k };
};
const STAGES = PHONE_WS.map((W) => stageAt(W));
const STAGE = STAGES[0]!;
/** Every scale the drawing is shown at: each phone width at every height from its least height to 300 (the scale
 *  depends on the width only: proved below), FULL SCREEN at 800 wide and text scale 1.6, and 3x of the smallest. */
const SCALES = (() => {
  const ks = new Set<number>();
  for (const W of PHONE_WS) ks.add(G.micCableFit(W).k);
  ks.add(G.micCableFit(800, 1.6).k);
  ks.add(Math.min(...ks) * 3);
  return [...ks];
})();

/* ── the clash proof ───────────────────────────────────────────────────── */

function clashes(L: AnyRec, k: number): string[] {
  const out: string[] = [];
  const rects = L.labels.map((l: AnyRec) => ({ l, r: B.labelRect(l, k) }));
  for (const { l, r } of rects) {
    if (!r.fits) out.push(`${l.id} "${l.text}" wraps`);
    if (!B.rectInside(r, L.box)) out.push(`${l.id} leaves the box`);
    if (r.fsScreen < B.MIN_PT) out.push(`${l.id} at ${r.fsScreen} pt`);
    if ((l.fs ?? 10) * k < B.MIN_PT - 1e-9) out.push(`${l.id} leans on the 9 pt floor (${((l.fs ?? 10) * k).toFixed(2)} pt asked)`);
    for (const p of L.parts) if (!(p.surface && l.on === p.id) && B.rectsOverlap(r, p)) out.push(`${l.id} covers ${p.id}`);
    for (const c of L.circles) if (G.circleHitsRect(c, r)) out.push(`${l.id} covers ${c.id}`);
    for (const lane of L.lanes)
      for (const p of lane.pts as Pt[])
        if (p.x > r.x - lane.half - 1 && p.x < r.x + r.w + lane.half + 1 && p.y > r.y - lane.half - 1 && p.y < r.y + r.h + lane.half + 1) {
          out.push(`${l.id} sits on ${lane.id}`);
          break;
        }
  }
  for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) if (B.rectsOverlap(rects[i].r, rects[j].r)) out.push(`${rects[i].l.id} overlaps ${rects[j].l.id}`);
  return out;
}

const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);

describe('the cable drawing: every word clear at 338 and 353 wide, in FULL SCREEN and at 3x', () => {
  it('the least height is TRUE: the box at its width limit on the 353 panel plus the leads’ tail; at 338 and 353 the scale is the width limit at every height from there to 300, and the box fits', () => {
    // the least height: the box at its width limit on the wider phone panel (353) plus the tail, rounded up
    const k353 = PG.PHONE_PANEL_W / G.MIC_BOX.w;
    assert.ok(G.MIC_CABLE_MIN_H >= G.MIC_BOX.h * k353 + G.TAIL_MIN - 1e-9 && G.MIC_CABLE_MIN_H < G.MIC_BOX.h * k353 + G.TAIL_MIN + 1, `${G.MIC_CABLE_MIN_H}`);
    for (const W of PHONE_WS) {
      const { k, ox, boxH } = G.micCableFit(W);
      assert.equal(k, W / G.MIC_BOX.w, `${W}`);
      assert.ok(Math.abs(ox) < 1e-9, `${W}: the box spans the panel`);
      for (let h = G.MIC_CABLE_MIN_H; h <= 300; h += 0.5) assert.ok(boxH + G.TAIL_MIN <= h + 1e-9, `${W} x ${h}`);
      assert.ok(G.WORD_FS * k >= 9, `${W}: words ask ${(G.WORD_FS * k).toFixed(2)} pt`);
    }
    // FULL SCREEN (text scale 1.6, 800 wide): the box fits the least height × 1.6, and the words grow with it
    const fs = G.micCableFit(800, 1.6);
    assert.ok(fs.boxH + G.TAIL_MIN <= G.MIC_CABLE_MIN_H * 1.6 + 1e-9 && fs.k > 1.5);
  });
  it('a face’s size on the phone panels (the scale is the width limit there, so more height cannot grow it)', () => {
    const face = (W: number) => (2 * G.SHELL_R * G.micCableFit(W).k).toFixed(1);
    assert.equal(face(PG.NARROW_PANEL_W), '41.2');
    assert.equal(face(PG.PHONE_PANEL_W), '43.0');
  });
  it('the check itself catches a clash (a word moved onto a face, onto a lead, onto another word)', () => {
    const L = G.micCableLayout(M.modelA({ meter: 'ohms', probes: 'a1_a3', flex: 'bend_a' }, JOB_IDS[0]!, true).scene);
    const moved = (id: string, x: number, y: number) => ({ ...L, labels: L.labels.map((l: AnyRec) => (l.id === id ? { ...l, x, y } : l)) });
    assert.deepEqual(clashes(L, STAGE.k), []);
    assert.ok(clashes(moved('end_A', G.FACE_X.A, G.FACE_Y), STAGE.k).some((c) => c.includes('covers face_A')));
    assert.ok(clashes(moved('probe_red', L.probes[0].pin.x, 78), STAGE.k).some((c) => c.includes('sits on lead_red')));
    assert.ok(clashes(moved('end_B', G.FACE_X.A, 0), STAGE.k).some((c) => c.includes('overlaps')));
  });
  for (const [name, list] of [
    ['every state the bench can reach', reachableScenes],
    ['every probe pair × flex × clamp look × rework state', everyDrawing],
  ] as const) {
    it(`${name}: words one line, inside, ≥ 9 pt, no overlaps, nothing covered (at 338, 353, FULL SCREEN 800 at 1.6, and 3x)`, () => {
      const seen = new Set<string>();
      let n = 0;
      for (const { tag, scene } of list()) {
        const L = G.micCableLayout(scene);
        const sig = JSON.stringify(L);
        if (seen.has(sig)) continue;
        seen.add(sig);
        n++;
        for (const k of SCALES) assert.deepEqual(clashes(L, k), [], `${tag} at scale ${k.toFixed(3)}`);
      }
      assert.ok(n > 20, `${n} distinct drawings`);
    });
  }
});

describe('both panels fit the 338 x 255 and 353 x 255 stage (a tall phone’s 365 dp glass)', () => {
  it('panelHeights (BenchStage’s own) gives each panel at least its least height, and they fill the drawing area', () => {
    for (const S of STAGES) {
      assert.ok(S.sceneH >= 255 - 1e-9 && S.sceneH < 256, `${S.W}: drawing area ${S.sceneH}`);
      assert.ok(S.drawingH >= G.MIC_CABLE_MIN_H - 1e-9, `${S.W}: drawing ${S.drawingH}`);
      assert.ok(S.meterH >= METER_MIN - 1e-9, `${S.W}: meter ${S.meterH} < ${METER_MIN}`);
      assert.ok(Math.abs(S.drawingH + S.meterH - S.sceneH) < 1e-6);
      assert.ok(S.split.scene.h + S.split.key.shown <= S.glass + 1e-9);
    }
  });
  it('the meter kit: no clash for any meter state the scene passes, with the leads up, at 338 and 353 and the meter panel’s height', () => {
    const seen = new Set<string>();
    for (const { tag, scene } of reachableScenes()) {
      const m = scene.meter;
      const key = JSON.stringify(m) + JSON.stringify(scene.probes);
      if (seen.has(key)) continue;
      seen.add(key);
      for (const S of STAGES) {
        const L = PG.meterLayout(S.W, S.meterH, 1, { mode: m.mode, display: m.display, redJack: m.redJack, refused: m.refused, beep: m.beep, leadsUp: G.leadExitsPx(scene.probes, S.W) });
        assert.deepEqual(PG.labelClashes(L), [], `${tag} at ${S.W} ${key}`);
      }
    }
    assert.ok(seen.size >= 5, `${seen.size} meter states`);
  });
  it('BEEP: the scene passes an empty value with the sounding mark on a path, OL without it on none (the kit prints BEEP once)', () => {
    for (const { scene } of reachableScenes()) {
      if (scene.meter.mode !== 'beep') continue;
      if (scene.meter.beep) assert.equal(scene.meter.display, '');
      else assert.equal(scene.meter.display, 'OL');
      const L = PG.meterLayout(STAGE.W, STAGE.meterH, 1, { mode: 'beep', display: scene.meter.display, redJack: 'v_ohm', beep: scene.meter.beep, leadsUp: G.leadExitsPx(scene.probes, STAGE.W) });
      assert.equal(L.labels.filter((l: AnyRec) => l.text === 'BEEP' && l.role !== 'dial').length, scene.meter.beep ? 1 : 0);
    }
  });
});

/* ── one meter: each lead ONE line from its jack to its probe, across the two stacked panels ─────────────── */

type Seg = [Pt, Pt];
const segsOf = (pts: readonly Pt[]): Seg[] => pts.slice(1).map((p, i) => [pts[i]!, p]);
function segsCross(a: Seg, b: Seg): boolean {
  const o = (p: Pt, q: Pt, r: Pt) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
  return o(a[0], a[1], b[0]) * o(a[0], a[1], b[1]) < 0 && o(b[0], b[1], a[0]) * o(b[0], b[1], a[1]) < 0;
}
function segDist(a: Seg, b: Seg): number {
  const ps = (p: Pt, s: Seg) => {
    const [u, v] = s;
    const L2 = (v.x - u.x) ** 2 + (v.y - u.y) ** 2;
    const t = L2 ? Math.max(0, Math.min(1, ((p.x - u.x) * (v.x - u.x) + (p.y - u.y) * (v.y - u.y)) / L2)) : 0;
    return dist(p, { x: u.x + t * (v.x - u.x), y: u.y + t * (v.y - u.y) });
  };
  if (segsCross(a, b)) return 0;
  return Math.min(ps(a[0], b), ps(a[1], b), ps(b[0], a), ps(b[1], a));
}
const ROUTE_STATES = () => {
  const out: { tag: string; scene: AnyRec }[] = [];
  for (const { tag, scene } of everyDrawing()) if (!scene.reworked) out.push({ tag, scene });
  return out;
};
/** The snapshot of every meter layout WITHOUT leadsUp, taken before the option was added (sha-256 of the JSON). */
const METER_BEFORE_SHA = 'ef30c85051e3b4e91ce4b12c2524f371d7a252066d7b366de8cf2962f85619e6';

describe('one meter: each lead is one line from its jack to its probe', () => {
  /** Each case: the panel width, text scale, drawing panel height, meter panel height (both from their least heights). */
  const JOINS: [number, number, number, number][] = [
    ...PHONE_WS.flatMap((W): [number, number, number, number][] => [
      [W, 1, G.MIC_CABLE_MIN_H, METER_MIN],
      [W, 1, 89, 166],
      [W, 1, 130, 220],
      [W, 1, 300, 300],
    ]),
    [800, 1.6, G.MIC_CABLE_MIN_H * 1.6, PG.minHeight('meter', 1.6)],
    [800, 1.6, 300, 500],
  ];
  it('for every probe pair × FLEX × look, at 338, 353 and FULL SCREEN 800 at 1.6: the drawing’s lead meets its bottom edge where the meter’s lead meets its top edge (within 0.5 px), straight down across the join', () => {
    let n = 0;
    for (const { tag, scene } of ROUTE_STATES())
      for (const [w, ts, dh, mh] of JOINS) {
        const L = G.micCableLayout(scene);
        const fit = G.micCableFit(w, ts);
        assert.ok(fit.boxH + G.TAIL_MIN <= dh + 1e-9, `${w} x ${dh}: the box fits`);
        const ex = G.leadExitsPx(scene.probes, w, ts);
        const M2 = PG.meterLayout(w, mh, ts, { mode: 'ohms', display: '0.3 Ω', redJack: 'v_ohm', leadsUp: ex });
        for (const c of ['red', 'black'] as const) {
          const p = L.probes.find((x: AnyRec) => x.color === c);
          const end = p.lead[p.lead.length - 1];
          // inside the box the lead ends on the box's bottom edge at L.exits; the panel's tail runs on from there
          assert.equal(end.y, G.MIC_BOX.h, `${tag} ${c}`);
          assert.equal(end.x, L.exits[c], `${tag} ${c}`);
          const tailTop = { x: fit.ox + L.exits[c] * fit.k, y: fit.boxH };
          const tailEnd = { x: ex[c], y: dh };
          assert.ok(Math.abs(tailTop.x - tailEnd.x) <= 1e-9, `${tag} ${c} at ${w}: the tail runs straight down`);
          // the meter's lead: from its own jack to the top edge at the same x
          const mp = M2.leads.find((x: AnyRec) => x.color === c).pts;
          assert.deepEqual(mp[0], { x: M2.jacks.find((j: AnyRec) => j.id === (c === 'red' ? 'v_ohm' : 'com')).x, y: mp[0].y }, `${tag} ${c} starts at its jack`);
          const top = mp[mp.length - 1];
          assert.equal(top.y, 0);
          assert.ok(Math.abs(top.x - tailEnd.x) <= 0.5, `${tag} ${c} at ${w}: drawing ${tailEnd.x.toFixed(2)} vs meter ${top.x.toFixed(2)}`);
          n++;
        }
        // the two tails keep apart
        assert.ok(Math.abs(ex.red - ex.black) >= 4, `${tag} tails at ${w}`);
      }
    assert.ok(n > 100, `${n} joins`);
  });
  it('the meter with leadsUp: no clash at 338 and 353 (minHeight, 220, 300) and FULL SCREEN 800 at 1.6; the leads never cross, keep the kit’s lane gap, stay clear of the body, the display and the dial; no stubs, no RED / BLACK words', () => {
    let n = 0;
    for (const { tag, scene } of ROUTE_STATES())
      for (const [w, ts] of [...PHONE_WS.map((W) => [W, 1] as const), [800, 1.6] as const, [800, 1] as const])
        for (const h of [PG.minHeight('meter', ts), 220, 300]) {
            const ex = G.leadExitsPx(scene.probes, w, ts);
            for (const [mode, display, beep] of [
              ['off', 'OFF', false],
              ['ohms', '0.3 Ω', false],
              ['beep', '', true],
              ['beep', 'OL', false],
            ] as const) {
              const M2 = PG.meterLayout(w, h, ts, { mode, display, beep, redJack: 'v_ohm', leadsUp: ex });
              n++;
              const t = `${tag} ${w}x${h} ts ${ts} ${mode}`;
              assert.deepEqual(PG.labelClashes(M2), [], t);
              assert.equal(M2.leadsUp, true);
              assert.equal(M2.labels.some((l: AnyRec) => l.role === 'leadRed' || l.role === 'leadBlack'), false, `${t}: RED / BLACK not repeated`);
              for (const ld of M2.leads) assert.equal(ld.stub.w, 0, `${t}: no stub`);
              const [a, b] = M2.leads.map((ld: AnyRec) => segsOf(ld.pts));
              const gap = (PG.METER.LANES[1] - PG.METER.LANES[0]) * M2.s;
              let min = Infinity;
              for (const x of a!) for (const y of b!) min = Math.min(min, segDist(x, y));
              assert.ok(min >= gap - 1e-6, `${t}: leads ${min.toFixed(2)} apart (gap ${gap.toFixed(2)})`);
              const bodyGap = PG.METER.STUB.gap * ts;
              for (const ld of M2.leads) {
                const riser = ld.pts[ld.pts.length - 1];
                assert.ok(riser.x <= M2.body.x - bodyGap + 1e-6 || riser.x >= M2.body.x + M2.body.w + bodyGap - 1e-6, `${t}: ${ld.color} riser clear of the body`);
                for (const sg of segsOf(ld.pts)) {
                  for (let i = 0; i <= 20; i++) {
                    const p = { x: sg[0].x + ((sg[1].x - sg[0].x) * i) / 20, y: sg[0].y + ((sg[1].y - sg[0].y) * i) / 20 };
                    const wi = M2.win;
                    assert.ok(!(p.x > wi.x && p.x < wi.x + wi.w && p.y > wi.y && p.y < wi.y + wi.h), `${t}: ${ld.color} over the display`);
                    assert.ok(dist(p, { x: M2.dial.cx, y: M2.dial.cy }) > M2.dial.knob + 21 * M2.s, `${t}: ${ld.color} over the dial`);
                  }
                }
              }
            }
          }
    assert.ok(n > 300, `${n} meter layouts`);
  });
  it('without leadsUp the meter kit is byte for byte what it was (every other lesson draws exactly as before)', async () => {
    const { createHash } = await import('node:crypto');
    const out: AnyRec[] = [];
    for (const [w, h] of [
      [359, 166],
      [359, 220],
      [343, 180],
      [800, 500],
    ])
      for (const ts of [1, 1.6])
        for (const mode of ['off', 'vdc', 'adc', 'ohms', 'beep'])
          for (const [display, sub, refused, beep] of [
            ['0.3 Ω', 'OHMS', false, false],
            ['OL', undefined, false, false],
            ['', undefined, false, true],
            ['707.1 mV', 'DC VOLTS', true, false],
          ])
            for (const redJack of ['v_ohm', 'amp']) out.push(PG.meterLayout(w, h, ts, { mode, display, sub, refused, beep, redJack }));
    out.push(PG.meterLayout(359, 166, 1));
    assert.equal(out.length, 321);
    assert.equal(createHash('sha256').update(JSON.stringify(out)).digest('hex'), METER_BEFORE_SHA);
  });
  it('the drawing’s leads: red never crosses black, and no lead runs over a part (the close-up, a handle, a tip) but its own', () => {
    for (const { tag, scene } of everyDrawing()) {
      const L = G.micCableLayout(scene);
      const [r, b] = L.probes.map((p: AnyRec) => SO.sampleCubic(p.lead, 30));
      let min = Infinity;
      for (const x of r!) for (const y of b!) min = Math.min(min, dist(x, y));
      assert.ok(min >= 4, `${tag}: leads ${min.toFixed(1)} apart`);
      for (const p of L.probes) {
        const pts = SO.sampleCubic(p.lead, 30);
        for (const part of L.parts) {
          if (part.id === `handle_${p.color}` || part.id === `tip_${p.color}`) continue;
          for (const q of pts) assert.ok(!(q.x > part.x - 1 && q.x < part.x + part.w + 1 && q.y > part.y - 1 && q.y < part.y + part.h + 1), `${tag}: ${p.color} lead over ${part.id}`);
        }
      }
    }
  });
});

describe('the bezel on the phone panels', () => {
  /** BezelReadouts' own measure (rack/BezelReadouts.tsx), as the other benches pin it: Share Tech Mono at 0.6 em, the
   *  value at 13.5 pt and the sub line at 11 pt, in a cell 16 px of padding and 1 px of border narrower than its share
   *  of a strip 19 px narrower than the panel; whole at its own size with 1.2 px to spare, so it is never cropped. */
  it('every bezel value and sub line the model can show fits whole in its cell at 338 and 353 wide', () => {
    const fitsCell = (text: string, size: number, cellW: number) => [...text].length * size * 0.6 <= cellW - 17 - 1.2;
    let widest = '';
    for (const W of PHONE_WS)
      for (const j of [...JOB_IDS, 'no_such_job'])
        for (const v of allSettings())
          for (const repaired of [false, true]) {
            const bz = M.modelA(v, j, repaired).bezel as AnyRec[];
            const total = bz.reduce((a: number, b: AnyRec) => a + (b.flex ?? 1), 0);
            for (const b of bz) {
              const cellW = ((W - 19) * (b.flex ?? 1)) / total;
              if ([...b.v].length > [...widest].length) widest = b.v;
              assert.ok(fitsCell(b.v, 13.5, cellW), `${b.k} "${b.v}" in ${cellW.toFixed(1)} px at ${W}`);
              if (b.sub) assert.ok(fitsCell(b.sub, 11, cellW), `${b.k} sub "${b.sub}" in ${cellW.toFixed(1)} px at ${W}`);
            }
          }
    assert.ok(widest.length > 0);
  });
});

describe('the drawing is the real thing', () => {
  it('the faces use art/solder’s XLR layout (imported, not restated): male front 1 upper left, 2 upper right, 3 bottom; the female front its mirror', () => {
    const src = read(`${DIR}/art/micCable/geometry.ts`);
    assert.match(src, /from '\.\.\/solder\/geometry\.ts'/);
    assert.doesNotMatch(src, /XLR_PIN_R_MM\s*=|XLR_INSERT_R_MM\s*=|XLR_MALE_FRONT\s*=|XLR_FEMALE_FRONT\s*=/);
    for (const [end, face] of [
      ['A', SO.XLR_FEMALE_FRONT],
      ['B', SO.XLR_MALE_FRONT],
    ] as const) {
      const v = G.FACES[end];
      for (const p of [1, 2, 3] as const) {
        assert.ok(Math.abs(v.cups[p].x - (v.cx + face[p].x * G.FACE_SCALE)) < 0.01);
        assert.ok(Math.abs(v.cups[p].y - (v.cy + face[p].y * G.FACE_SCALE)) < 0.01);
      }
    }
    assert.equal(G.FACES.A.gender, 'female');
    assert.equal(G.FACES.B.gender, 'male');
    // female front: 2 upper left, 1 upper right; male front: 1 upper left, 2 upper right; 3 at the bottom of both
    assert.ok(G.FACES.A.cups[2].x < G.FACES.A.cups[1].x && G.FACES.B.cups[1].x < G.FACES.B.cups[2].x);
    for (const e of ['A', 'B'] as const) assert.ok(G.FACES[e].cups[3].y > G.FACES[e].cups[1].y);
    // true sizes: insert 7.75 mm and pin circle 4.8 mm at the face's scale; the shell 19 mm across
    assert.equal(G.INSERT_R, Math.round(SO.XLR_INSERT_R_MM * G.FACE_SCALE * 100) / 100);
    assert.equal(G.PIN_OFFSET, Math.round(SO.XLR_PIN_R_MM * G.FACE_SCALE * 100) / 100);
    assert.equal(G.SHELL_R_MM * 2, 19);
  });
  it('each number sits beside its own pin: nearer its pin than any other pin of that face', () => {
    for (const e of ['A', 'B'] as const)
      for (const p of [1, 2, 3] as const) {
        const n = G.numberAt(e, p);
        const own = dist(n, G.FACES[e].cups[p]);
        for (const q of [1, 2, 3] as const) if (q !== p) assert.ok(own < dist(n, G.FACES[e].cups[q]), `END ${e} number ${p}`);
        assert.ok(dist(n, { x: G.FACES[e].cx, y: G.FACES[e].cy }) > G.SHELL_R, `END ${e} number ${p} is outside the shell`);
      }
  });
  it('the tips are on the pins PROBES names, and each lead runs in its own lane to the bottom edge (the meter below)', () => {
    for (const { tag, scene } of everyDrawing()) {
      const L = G.micCableLayout(scene);
      const [red, black] = L.probes;
      assert.equal(red.color, 'red');
      assert.equal(black.color, 'black');
      for (const p of L.probes) {
        const want = scene.probes[p.color];
        const pin = G.FACES[want.end].cups[want.pin];
        assert.deepEqual(p.pin, pin, `${tag} ${p.color}`);
        assert.ok(Math.abs(p.tip.x + p.tip.w / 2 - pin.x) < 1e-9 && p.tip.y === pin.y, `${tag} ${p.color} tip on its pin`);
        assert.equal(p.lead[p.lead.length - 1].y, G.MIC_BOX.h, `${tag} ${p.color} lead reaches the bottom edge`);
      }
      // the two probes never touch, and the two leads keep at least 4 units apart all the way
      assert.ok(!B.rectsOverlap(red.handle, black.handle) && !B.rectsOverlap(red.tip, black.tip), `${tag} probes touch`);
      const rl = SO.sampleCubic(red.lead, 30);
      const bl = SO.sampleCubic(black.lead, 30);
      let min = Infinity;
      for (const a of rl) for (const b of bl) min = Math.min(min, dist(a, b));
      assert.ok(min >= 4, `${tag}: leads ${min.toFixed(1)} apart`);
      // no lead crosses the cable or another probe's tip or handle
      const cable = SO.sampleCubic(L.cable, 30);
      for (const a of [...rl, ...bl]) for (const c of cable) assert.ok(dist(a, c) > G.JACKET_W / 2 + 1, `${tag}: a lead touches the cable`);
      for (const a of rl) assert.ok(!(a.x > black.handle.x - 1 && a.x < black.handle.x + black.handle.w + 1 && a.y > black.handle.y && a.y < black.handle.y + black.handle.h), `${tag}: red lead on the black handle`);
      for (const a of bl) assert.ok(!(a.x > red.handle.x - 1 && a.x < red.handle.x + red.handle.w + 1 && a.y > red.handle.y && a.y < red.handle.y + red.handle.h), `${tag}: black lead on the red handle`);
      // RED and BLACK are printed by their own handles
      for (const p of L.probes) {
        const l = L.labels.find((x: AnyRec) => x.id === `probe_${p.color}`);
        assert.equal(l.text, p.color === 'red' ? 'RED' : 'BLACK');
        const r = B.labelRect(l, STAGE.k);
        const gap = r.x > p.handle.x ? r.x - (p.handle.x + p.handle.w) : p.handle.x - (r.x + r.w);
        assert.ok(gap >= 0 && gap < 6, `${tag}: ${l.text} beside its handle (${gap.toFixed(1)})`);
      }
    }
  });
  it('both clamps are drawn alike; the arch sits beside the bent end only; the cable is straight when held still', () => {
    const a = G.clampRect('A');
    const b = G.clampRect('B');
    assert.equal(a.w, b.w);
    assert.equal(a.h, b.h);
    assert.equal(a.y, b.y);
    const flat = (c: AnyRec[]) => SO.sampleCubic(c, 30).every((p: Pt) => Math.abs(p.y - G.CABLE_Y) < 1e-6);
    assert.ok(flat(G.cablePath(null)));
    for (const end of ['A', 'B'] as const) {
      const pts = SO.sampleCubic(G.cablePath(end), 30);
      const up = pts.filter((p: Pt) => p.y < G.CABLE_Y - 1);
      assert.ok(up.length > 0, `bent at ${end}: the cable arches`);
      const start = G.cableStart(end);
      for (const p of up) assert.ok(Math.abs(p.x - start.x) <= G.ARCH.len, `bent at ${end}: the arch is beside end ${end}'s clamp`);
      assert.ok(Math.min(...pts.map((p: Pt) => p.y)) >= G.CABLE_Y - G.ARCH.rise - 1e-6);
    }
  });
  it('the close-up shows only during a clamp look, of that clamp, with the record’s own words; the rework marks only after the repair', () => {
    for (const { tag, scene } of reachableScenes()) {
      const L = G.micCableLayout(scene);
      if (scene.look) {
        assert.ok(L.inset, tag);
        assert.equal(L.inset.end, scene.look.end);
        const words = L.labels.find((l: AnyRec) => l.id === 'look_words').text;
        assert.ok(['Clamp grips the jacket', 'Jacket slides in the clamp'].includes(words), `${tag}: ${words}`);
        assert.equal(words, scene.look.words);
        // the leader joins the close-up to that end's clamp
        const c = L.clamps[scene.look.end];
        assert.ok(L.inset.leader.x1 >= c.x && L.inset.leader.x1 <= c.x + c.w && L.inset.leader.y1 === c.y + c.h, tag);
      } else {
        assert.equal(L.inset, null, tag);
        assert.equal(L.labels.some((l: AnyRec) => l.id === 'look_words'), false, tag);
      }
      const repaired = tag.includes('/repaired/');
      assert.equal(L.rings.length > 0, repaired, tag);
      assert.equal(L.labels.some((l: AnyRec) => l.text === G.REWORK_WORD), repaired, tag);
    }
  });
});

describe('the drawing never shows the fault', () => {
  it('the scene names no fault, and the drawing holds nothing but what the scene says', () => {
    for (const { tag, scene } of reachableScenes()) {
      const s = JSON.stringify(scene);
      assert.doesNotMatch(s, /ca_open|ca_bridge|ca_intermittent|open_pin|bridge_2|intermittent|fault/i, tag);
    }
    // the drawing's code (comments aside) imports no engine and names no fault
    const src = (read(`${DIR}/art/micCable/geometry.ts`) + read(`${DIR}/art/micCable/scene.tsx`)).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    assert.doesNotMatch(src, /engine\/|faultId|CONDITION|LOOSE_CLAMP|REPAIR_SITE/);
  });
  it('before the repair, two jobs draw the same picture wherever their readings agree', () => {
    for (const v of allSettings())
      for (let i = 0; i < JOB_IDS.length; i++)
        for (let k = i + 1; k < JOB_IDS.length; k++) {
          const a = M.modelA(v, JOB_IDS[i]!, false);
          const b = M.modelA(v, JOB_IDS[k]!, false);
          if (a.reading.display === b.reading.display) assert.deepEqual(G.micCableLayout(a.scene), G.micCableLayout(b.scene), JSON.stringify(v));
        }
  });
  it('a clamp that grips and one that lets the jacket slide differ only inside the close-up (the clamps on the cable are drawn alike)', () => {
    const v = { meter: 'off', probes: 'a1_b1', flex: 'bend_a' };
    const slides = G.micCableLayout(M.modelA(v, 'ca_job_3', false).scene);
    const grips = G.micCableLayout(M.modelA(v, 'ca_job_1', false).scene);
    assert.equal(slides.inset.grips, false);
    assert.equal(grips.inset.grips, true);
    assert.deepEqual(slides.clamps, grips.clamps);
    assert.deepEqual(slides.cable, grips.cable);
    assert.deepEqual(slides.probes, grips.probes);
    assert.deepEqual(
      slides.labels.filter((l: AnyRec) => l.id !== 'look_words'),
      grips.labels.filter((l: AnyRec) => l.id !== 'look_words'),
    );
  });
});

describe('the KEY and the words', () => {
  const benchSrc = read(`${DIR}/benches/caseA.tsx`);
  it('one KEY cell per figure.key line, in order, each the mark the drawing makes', () => {
    const cells = [...benchSrc.matchAll(/micKeyCell\('(\w+)'\)/g)].map((m) => m[1]);
    assert.deepEqual(cells, ['end_a', 'end_b', 'numbers', 'pin1', 'pair', 'probes', 'ohms', 'ol', 'clamp', 'arch', 'closeup', 'rework']);
    assert.equal(cells.length, KEY.length);
    const heads = ['END A FRONT:', 'END B FRONT:', '1, 2, 3:', 'Pin 1:', 'Pin 2 and pin 3:', 'Red probe and black probe:', 'Ω:', 'OL:', 'Clamp:', 'Arch in the cable', 'Close-up box:', 'REWORKED'];
    KEY.forEach((line, i) => assert.ok(line.startsWith(heads[i]!), `${i}: ${line}`));
    const scene = read(`${DIR}/art/micCable/scene.tsx`);
    for (const c of cells) assert.match(scene, new RegExp(`case '${c}':`), `scene.tsx draws the ${c} swatch`);
  });
  it('every word the drawing prints is named by a KEY line (or is a pin number, or the record’s own words in the close-up)', () => {
    const keyText = KEY.join(' ');
    for (const { tag, scene } of everyDrawing())
      for (const l of G.micCableLayout(scene).labels) {
        if (/^[123]$/.test(l.text)) continue;
        if (l.id === 'look_words') continue;
        const named = l.text === 'RED' || l.text === 'BLACK' ? /Red probe and black probe/.test(keyText) : keyText.includes(l.text);
        assert.ok(named, `${tag}: "${l.text}" has no KEY line`);
      }
  });
  it('the KEY lines follow the learner-text rules', () => {
    for (const line of KEY) {
      assert.doesNotMatch(line, /\bsafe\b|recommend|\bmains\b|→|←| - | – | — /i, line);
      assert.ok(line.length <= 170, `${line.length}: ${line}`);
    }
  });
});

describe('benches/caseA.tsx (source ratchet)', () => {
  const src = read(`${DIR}/benches/caseA.tsx`);
  const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  it('no Math, no engine import, no number formatting', () => {
    assert.doesNotMatch(code, /\bMath\./);
    assert.doesNotMatch(code, /from '\.\.\/engine\//);
    assert.doesNotMatch(code, /toFixed|toPrecision|toLocaleString|Intl\.|fmt[A-Z]\w*\(|String\(\s*\d/);
  });
  it('CASE_BENCH_A: the model’s view unchanged, two panels, the kit meter at its minHeight, no guide', () => {
    assert.match(code, /export const CASE_BENCH_A: CaseBench = \{/);
    assert.match(code, /def: CASE_A,/);
    assert.match(code, /stopChoiceId: STOP_A,/);
    assert.match(code, /partActions: PART_ACTIONS_A,/);
    assert.match(code, /start: START_A,/);
    assert.match(code, /controls: CONTROLS_A,/);
    assert.match(code, /initialParam: INITIAL_PARAM_A,/);
    assert.match(code, /keyCells: KEY_CELLS_A,/);
    assert.doesNotMatch(code, /lesson:|lessonStates:|settle:/);
    assert.match(code, /return \{ bezel: m\.bezel, summary: m\.summary, reading: m\.reading, keyHere: m\.keyHere, panels: panelsA\(m\.scene\) \};/);
    assert.equal((code.match(/id: '(drawing|meter)'/g) ?? []).length, 2);
    assert.match(code, /flex: DRAWING_FLEX,\s*minH: MIC_CABLE_MIN_H,/);
    assert.match(code, /const DRAWING_FLEX = 2;/);
    assert.match(code, /minH: minHeight\('meter'\),/);
    assert.match(
      code.replace(/\s+/g, ' '),
      /<MeterPanel w=\{w\} h=\{h\} ts=\{ts\} mode=\{scene\.meter\.mode\} display=\{scene\.meter\.display\} redJack=\{scene\.meter\.redJack\} refused=\{scene\.meter\.refused\} beep=\{scene\.meter\.beep\} leadsUp=\{leadExitsPx\(scene\.probes, w, ts\)\} \/>/,
    );
  });
  // One kind of line ending per file, never mixed. A Windows checkout (core.autocrlf=true) writes CRLF, so the
  // working copy is not required to be LF; git stores LF either way (found on a clean worktree, 2026-12-20).
  it('the new files have one kind of line ending', () => {
    for (const p of ['benches/caseA.tsx', 'art/micCable/geometry.ts', 'art/micCable/scene.tsx', 'benches/caseAModel.ts', 'data/caseA.ts'])
      assert.ok(oneLineEnding(readFileSync(join(ROOT, DIR, p), 'utf8')), p);
  });
});
