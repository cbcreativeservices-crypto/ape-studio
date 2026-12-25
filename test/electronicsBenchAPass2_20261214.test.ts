/**
 * Electronics Workbench lab, GROUP A pass 2 (builder BENCH-A): the drawings, the benches and the guides of
 * Lessons 2, 3 and 4.
 *
 *   1. the schematics: every setting's Sheet has no sheetProblems, solves through toCircuit to the model's own
 *      currents, and lays out with no label clash at both phone panel widths (PG.NARROW_PANEL_W 338 and
 *      PG.PHONE_PANEL_W 353, the lead's width ruling 2026-12-15) from the least height to 300, and at 800 × 500
 *      (text scale 1.6); Lesson 2's schematic always draws the circuit as designed, whole for every WIRING
 *      (CG-1-009, ruled 2026-12-15), with arrows only when the board carries current;
 *   2. the breadboard (art/breadboard): true pitch, the source off the left edge, rows of five, split rails, every
 *      word ≥ 9 pt and clear, the open point marked AND named in words, for every setting at phone and tablet sizes;
 *   3. the resistor close up (art/resistorBands) and the supply's face (lesson03Layout.ts): words clear, true sizes;
 *   4. the bench files: no Math, no engine import, no number formatting; one KEY cell per figure.key line; panels;
 *   5. the guides: guideProblems, unknown ids, anchors of the right kind, rules on reported values, names on the
 *      page, the screen guide's caps and its numbers pinned to the model;
 *   6. each guide walked in node both ways (rule 69), through the page's locks;
 *   7. the lead's rulings: e02_fault_on_board first on the board with a fault (e02_fault_on_schematic on the
 *      schematic); no refused state left.
 * wording updated 2026-12-24, text audit.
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
const { isPowered, POWER_LOCK_REASON } = await import(`${EW}bench/benchTypes.ts`);
const { solveDc } = await import(`${EW}engine/network.ts`);
const S = await import(`${EW}art/schematic/sheet.ts`);
const SG = await import(`${EW}art/schematic/geometry.ts`);
const BB = await import(`${EW}art/breadboard/geometry.ts`);
const RB = await import(`${EW}art/resistorBands/geometry.ts`);
const PG = await import(`${EW}art/panels/geometry.ts`);
const FL = await import(`${EW}benches/lesson03Layout.ts`);
const M2 = await import(`${EW}benches/lesson02Model.ts`);
const M3 = await import(`${EW}benches/lesson03Model.ts`);
const M4 = await import(`${EW}benches/lesson04Model.ts`);
const { LESSON_02 } = await import(`${EW}data/lesson02.ts`);
const { LESSON_03 } = await import(`${EW}data/lesson03.ts`);
const { LESSON_04 } = await import(`${EW}data/lesson04.ts`);
const { GUIDE_02 } = await import(`${EW}pages/guides/guide02.ts`);
const { GUIDE_03 } = await import(`${EW}pages/guides/guide03.ts`);
const { GUIDE_04 } = await import(`${EW}pages/guides/guide04.ts`);
const { buildEwWalk } = await import(`${EW}pages/ewWalk.ts`);
const { EW_END_NEXT, EW_FREE_PLAY } = await import(`${EW}pages/electronicsGuides.ts`);
const { finishGuide, unknownFinishIds } = await import('../src/screens/lab/kit/guideFinish.ts');
const { leafHolds, ruleLeaves } = await import('../src/features/lab/walkthrough/evaluate.ts');
const { TAP_WORDS } = await import('../src/features/lab/walkthrough/tapTargets.ts');
const { SCREEN_GUIDE_BUDGET, SCREEN_GUIDE_SECTIONS } = await import('../src/features/lab/screenGuide/types.ts');
const { guideProblems, quotedNames, capsNames } = await import('./support/guideChecks.ts');
const { lessonProblems } = await import('./support/electronicsLessonChecks.ts');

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
  slider: Record<string, number[]>;
};

const POT_SOME = [0, 25, 50, 75, 100];
const DEFS: Def[] = [
  { num: '02', lesson: LESSON_02, guide: GUIDE_02, start: M2.START_02, controls: M2.CONTROLS_02, model: M2.model02, anchors: M2.ANCHORS_02, slider: {} },
  { num: '03', lesson: LESSON_03, guide: GUIDE_03, start: M3.START_03, controls: M3.CONTROLS_03, model: M3.model03, anchors: M3.ANCHORS_03, slider: {} },
  { num: '04', lesson: LESSON_04, guide: GUIDE_04, start: M4.START_04, controls: M4.CONTROLS_04, model: M4.model04, settle: M4.settle04, anchors: M4.ANCHORS_04, slider: { pot: POT_SOME } },
];
const D = (n: string) => DEFS.find((d) => d.num === n)!;

/** The two phone panel widths (EW_WIDTH_RULING, 2026-12-15): a 360 dp and a 375 dp phone. */
const PHONE_WS: number[] = [PG.NARROW_PANEL_W, PG.PHONE_PANEL_W];
/** Every height a drawing can be given on a phone: its least height up to 300, and the tall phone's 255. */
const heightsFrom = (minH: number): number[] => [...new Set([minH, 255, 300, ...Array.from({ length: 30 }, (_, i) => minH + i * 10).filter((h) => h <= 300)])].sort((a, b) => a - b);
/** Each schematic's least height (the models' SHEET_MIN_H_NN, the benches' minH; Lesson 3's sits under its face). */
const SHEET_MIN: Record<string, number> = { '02': M2.SHEET_MIN_H_02, '03': M3.SHEET_MIN_H_03, '04': M4.SHEET_MIN_H_04 };
const sheetSizes = (n: string): [number, number, number][] => [...PHONE_WS.flatMap((w) => heightsFrom(SHEET_MIN[n]!).map((h): [number, number, number] => [w, h, 1])), [800, 500, 1.6]];

function lockReason(c: AnyRec, v: V): string | undefined {
  if (c.circuit && isPowered(v)) return POWER_LOCK_REASON;
  return c.lockedWhen?.(v) ?? undefined;
}
function optionValues(d: Def, c: AnyRec): (string | number)[] {
  if (c.kind === 'keys' || c.kind === 'steps') return c.options.map((o: AnyRec) => o.id);
  if (c.kind === 'slider') return d.slider[c.id] ?? [c.min, c.max];
  return [];
}
function combos(d: Def): V[] {
  let out: V[] = [{}];
  for (const c of d.controls) {
    const vals = optionValues(d, c);
    out = out.flatMap((o) => vals.map((x) => ({ ...o, [c.id]: x })));
  }
  return out;
}
/** Every string a learner can read in a model's result (readouts, summary, every scene string). */
function strings(x: unknown, out: string[] = []): string[] {
  if (typeof x === 'string') out.push(x);
  else if (Array.isArray(x)) for (const y of x) strings(y, out);
  else if (x && typeof x === 'object') for (const y of Object.values(x)) strings(y, out);
  return out;
}
const TOKEN = /(¼|\d+(?:\.\d+)?)\s(mA|µA|mV|V|mW|W|kΩ|Ω|%)(?![A-Za-z])/g;
const tokens = (t: string): string[] => [...t.replace(/0 V REF/g, '').matchAll(TOKEN)].map((m) => `${m[1]} ${m[2]}`);
const bez = (o: Out, k: string) => o.bezel.find((b) => b.k === k)!.v;

/* ── 1. the schematics ───────────────────────────────────────────────────────────────────────────────────────── */

/** The model's engine part id ↔ the sheet's part id, for the current comparison. */
const PART_MAP: Record<string, Record<string, string>> = {
  '02': { V1: 'v1', R1: 'r1' },
  '03': { V1: 'psu', R1: 'r1' },
  '04': { V1: 'v1', R1: 'r1', R2: 'r2', R_LOAD: 'rl', P_LO: 'pot:aw', P_UP: 'pot:wb' },
};

describe('1. the schematics (schematic kit Sheets built in the models)', () => {
  for (const d of DEFS) {
    it(`L${d.num}: every setting: no sheetProblems, toCircuit solves to the model's currents, no label clash at four sizes`, () => {
      let n = 0;
      for (const v0 of combos(d)) {
        const v = d.num === '02' ? { ...v0, view: 'schematic' } : d.num === '03' ? { ...v0, view: 'circuit' } : v0;
        const o = d.model(v);
        const sh = o.scene.sheet;
        assert.deepEqual(S.sheetProblems(sh), [], `${JSON.stringify(v)}`);
        const tc = S.toCircuit(sh, o.scene.sheetValues, '');
        assert.deepEqual(tc.skipped, [], 'every part solves');
        const s1 = solveDc(tc.circuit);
        // the circuit the model's engine solved; Lesson 2's schematic draws the circuit AS DESIGNED (CG-1-009, ruled
        // 2026-12-15), so its sheet solves to the design, and its arrows follow the BOARD's current
        const s0 = solveDc(d.num === '02' ? o.scene.schematic.circuit : o.scene.circuit);
        if (d.num === '02') assert.equal(sh.arrows.length > 0, o.scene.arrows.length > 0, `${JSON.stringify(v)}: arrows only when the board carries current`);
        // An open loop leaves the board's circuit with a floating node, which the solver refuses; the sheet must then
        // carry no current either.
        if (!s0.ok) assert.ok(!s1.ok || Math.abs(s1.current[PART_MAP[d.num]!.V1!] ?? 0) < 1e-12, `${JSON.stringify(v)}: an open loop carries current on the sheet`);
        if (s0.ok) {
          assert.ok(s1.ok);
          for (const [eng, sid] of Object.entries(PART_MAP[d.num]!)) {
            const a = s0.current[eng];
            const b = s1.current[sid];
            if (a === undefined || b === undefined) continue;
            assert.ok(Math.abs(Math.abs(a) - Math.abs(b)) < 1e-9, `${JSON.stringify(v)} ${eng}: ${a} vs ${sid}: ${b}`);
            n++;
          }
        }
        for (const [w, h, ts] of sheetSizes(d.num)) assert.deepEqual(SG.labelClashes(SG.layoutSheet(sh, w, h, ts)), [], `${JSON.stringify(v)} at ${w} × ${h}`);
      }
      assert.ok(n > 10, 'currents were compared');
    });
  }

  it('L2: the schematic draws the circuit as designed for every WIRING (CG-1-009): no broken or missing wire; the board’s readouts', () => {
    for (const v of combos(D('02'))) {
      const o = M2.model02({ ...v, view: 'schematic' });
      const design = M2.model02({ ...v, view: 'schematic', wiring: 'correct_loop' });
      assert.deepEqual(o.scene.sheet.wires.filter((w: AnyRec) => w.look === 'broken' || w.look === 'missing'), [], JSON.stringify(v));
      assert.deepEqual(o.scene.sheet.wires.map((w: AnyRec) => w.pts), design.scene.sheet.wires.map((w: AnyRec) => w.pts));
      assert.deepEqual(o.scene.sheet.parts, design.scene.sheet.parts, 'the same parts, the switch lever as SWITCH sets it');
      assert.equal(o.scene.schematic.boardDiffers, v.wiring !== 'correct_loop');
    }
    // the readouts stay the board's: a split rail, switch closed, POWER ON reads 0 mA and the sheet carries no arrow
    const br = M2.model02({ ...M2.START_02, wiring: 'broken_rail', switch: 'closed', power: 'on' });
    assert.equal(bez(br, 'I'), '0 mA');
    assert.deepEqual(br.scene.sheet.arrows, []);
    assert.ok(br.scene.sheet.wires.every((w: AnyRec) => w.look === 'normal'));
    // the caption's junction dot: 0 V REF joins the bottom wire at a dot
    assert.ok(S.junctions(M2.model02(M2.START_02).scene.sheet).length > 0);
  });

  it('L4: PARALLEL puts R1 on the left and R2 on the right (I LEFT / I RIGHT), each standing between the two rails', () => {
    const sh = M4.model04({ ...M4.START_04, circuit: 'parallel' }).scene.sheet;
    const at = (id: string) => sh.parts.find((p: AnyRec) => p.id === id).at;
    assert.ok(at('r1').x < at('r2').x);
    assert.equal(at('r1').y, at('r2').y);
  });
});

/* ── 1b. browser findings, 2026-12-15 (coordinator, 375 × 812) ─────────────────────────────────────────────── */

/** Clearance (px) every schematic word keeps from every symbol body (its own included) and from the drawn ink of
 *  every wire. The kit's labelClashes skips a part's own body for its words and counts 0 px as clear. */
const WORD_CLEAR = 3;
const sheetPhoneSizes = (n: string): [number, number][] => PHONE_WS.flatMap((w) => heightsFrom(SHEET_MIN[n]!).map((h): [number, number] => [w, h]));
const gapBetween = (a: AnyRec, b: AnyRec) => Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w), b.y - (a.y + a.h), a.y - (b.y + b.h));
function wordsTouching(L: AnyRec): string[] {
  const out: string[] = [];
  const half = L.stroke.wire / 2;
  const segs = L.wires.flatMap((wl: AnyRec) =>
    wl.pts.slice(1).map((b: AnyRec, i: number) => {
      const a = wl.pts[i];
      return { id: wl.id, r: { x: Math.min(a.x, b.x) - half, y: Math.min(a.y, b.y) - half, w: Math.abs(b.x - a.x) + 2 * half, h: Math.abs(b.y - a.y) + 2 * half } };
    }),
  );
  for (const l of L.labels) {
    if (l.within) continue; // a word set inside its own part (a meter's letter): the kit checks it stays inside
    for (const p of L.parts) for (const r of p.rects) if (gapBetween(l, r) < WORD_CLEAR) out.push(`"${l.text}" on or against ${p.id}`);
    for (const sg of segs) if (gapBetween(l, sg.r) < WORD_CLEAR) out.push(`"${l.text}" on or against wire ${sg.id}`);
  }
  return out;
}

describe('1b. browser findings 2026-12-15: words clear of symbols and wires; whole bezel values', () => {
  for (const d of DEFS) {
    it(`L${d.num}: every schematic word ${WORD_CLEAR} px clear of every symbol body and every wire, at 338 and 353 wide, from its least height to 300`, () => {
      for (const v0 of combos(d)) {
        const v = d.num === '02' ? { ...v0, view: 'schematic' } : d.num === '03' ? { ...v0, view: 'circuit' } : v0;
        const sh = d.model(v).scene.sheet;
        for (const [w, h] of sheetPhoneSizes(d.num)) assert.deepEqual(wordsTouching(SG.layoutSheet(sh, w, h, 1)), [], `${JSON.stringify(v)} at ${w} × ${h}`);
      }
    });
  }

  it('L2: V1 and 5 V sit LEFT of the source circle, clear of it; A and B sit ABOVE the top wire, clear of it', () => {
    for (const v of combos(D('02'))) {
      const sh = M2.model02({ ...v, view: 'schematic' }).scene.sheet;
      for (const [w, h] of sheetPhoneSizes('02')) {
        const L = SG.layoutSheet(sh, w, h, 1);
        const src = L.parts.find((p: AnyRec) => p.id === 'v1');
        const r = 0.5 * L.fit.s; // the kit's DC source circle (glyphOf: r 0.5)
        const lab = (t: string) => L.labels.find((l: AnyRec) => l.text === t);
        for (const t of ['V1', '5 V']) {
          const l = lab(t);
          assert.ok(l, `${t} is drawn`);
          assert.ok(l.x + l.w <= src.x - 2, `${t} sits LEFT of V1's leads (${w} × ${h})`);
          // nearest point of the word's box to the circle's center, at least 6 px outside the circle
          const nx = Math.max(l.x, Math.min(src.x, l.x + l.w));
          const ny = Math.max(l.y, Math.min(src.y, l.y + l.h));
          assert.ok(Math.hypot(nx - src.x, ny - src.y) >= r + 6, `${t} at least 6 px clear of the circle and its + and − (${w} × ${h})`);
        }
        assert.ok(lab('V1').y + lab('V1').h <= src.y - r && lab('5 V').y >= src.y + r, 'the name above the circle, the value below it');
        const wireY = L.fit.oy + 1 * L.fit.s;
        for (const t of ['A', 'B']) assert.ok(lab(t).y + lab(t).h <= wireY - L.stroke.wire / 2 - WORD_CLEAR, `${t} above the top wire, ${WORD_CLEAR} px clear of its ink (${w} × ${h})`);
      }
    }
    assert.equal(M2.model02(M2.START_02).scene.sheet.parts.find((p: AnyRec) => p.id === 'v1').name, undefined, 'the kit sets no second V1 beside the circle');
  });

  /** BezelReadouts' own measure: Share Tech Mono at 0.6 em, the value at 13.5 pt and the sub line at 11 pt, in a
   *  cell 16 px of padding and 1 px of border narrower than its share. The strip's cells share the panel width less
   *  18 px (five cells about 68 px each at 359, about 64 px at 338: the coordinator's measures). A value or sub line
   *  must fit WHOLE at its own size, 1.2 px to spare. */
  const stripOf = (w: number) => w - 18;
  const fitsCell = (text: string, size: number, cellW: number) => [...text].length * size * 0.6 <= cellW - 17 - 1.2;
  for (const d of DEFS) {
    it(`L${d.num}: every bezel value and sub line the model can show fits whole in its cell at 338 and 353 wide`, () => {
      for (const W of PHONE_WS)
      for (const v of combos(d)) {
        const bz = d.model(v).bezel;
        const total = bz.reduce((a: number, b: AnyRec) => a + (b.flex ?? 1), 0);
        for (const b of bz) {
          const cellW = (stripOf(W) * (b.flex ?? 1)) / total;
          assert.ok(fitsCell(b.v, 13.5, cellW), `${b.k} "${b.v}" in ${cellW.toFixed(1)} px (${JSON.stringify(v)})`);
          if (b.sub) assert.ok(fitsCell(b.sub, 11, cellW), `${b.k} sub "${b.sub}" in ${cellW.toFixed(1)} px (${JSON.stringify(v)})`);
        }
      }
    });
  }

  it('L2: LOOP shows every open point in whole words (ROWS 4 AND 5, − RAIL SPLIT, NO RETURN, AT SWITCH)', () => {
    const subs = new Set<string>();
    for (const v of combos(D('02'))) {
      const b = M2.model02(v).bezel.find((x: AnyRec) => x.k === 'LOOP');
      if (b.sub) subs.add(b.sub);
    }
    assert.deepEqual([...subs].sort(), ['AT SWITCH', 'NO RETURN', 'ROWS 4 AND 5', '− RAIL SPLIT'].sort());
    assert.deepEqual(M2.BEZEL_FLEX_02, { I: 0.81, P: 0.95, V_RESISTOR: 0.78, V_SWITCH: 0.88, LOOP: 1.58 });
  });

  it('L3: RATING reads INSIDE or OVER (the key says RATING); its spoken words stay whole', () => {
    const vals = new Set(combos(D('03')).map((v) => bez(M3.model03(v), 'RATING')));
    assert.deepEqual([...vals].sort(), ['INSIDE', 'OVER']);
    const over = M3.model03({ ...M3.START_03, power: 'on', load: 'r_100' }).bezel.find((b: AnyRec) => b.k === 'RATING');
    assert.match(over.vA11y, /^Over rating: /);
  });
});

/* ── 1c. the least heights (EW width ruling 2026-12-15) ──────────────────────────────────────────────────────── */

describe('1c. every minH is the TRUE least height at 338 wide: clean there, a clash one pixel lower', () => {
  const W = PG.NARROW_PANEL_W;
  const sheetClean = (sh: AnyRec, h: number) => {
    const L = SG.layoutSheet(sh, W, h, 1);
    return SG.labelClashes(L).length === 0 && wordsTouching(L).length === 0;
  };
  const cases: [string, number, (h: number) => boolean][] = [
    ['L2 schematic', M2.SHEET_MIN_H_02, (h) => combos(D('02')).every((v) => sheetClean(M2.model02({ ...v, view: 'schematic' }).scene.sheet, h))],
    ['L2 breadboard', BB.MIN_H, (h) => combos(D('02')).every((v) => BB.boardClashes(BB.boardLayout(M2.model02({ ...v, view: 'breadboard' }).scene.boardArt, W, h, 1)).length === 0)],
    ['L3 schematic', M3.SHEET_MIN_H_03, (h) => combos(D('03')).every((v) => sheetClean(M3.model03({ ...v, view: 'circuit' }).scene.sheet, h))],
    ['L3 close up', RB.MIN_H, (h) => combos(D('03')).every((v) => RB.bandsClashes(RB.bandsLayout(M3.model03(v).scene.closeUp, W, h, 1)).length === 0)],
    ['L4 schematic', M4.SHEET_MIN_H_04, (h) => combos(D('04')).every((v) => sheetClean(M4.model04(v).scene.sheet, h))],
  ];
  for (const [name, minH, clean] of cases) {
    it(`${name}: least height ${minH}`, () => {
      assert.ok(clean(minH), `${name} is clean at ${W} × ${minH}`);
      assert.equal(clean(minH - 1), false, `${name} still clean at ${W} × ${minH - 1}: minH is not the least`);
    });
  }
  it('the benches use these least heights (Lesson 3: its face plus the larger of the two drawings under it)', () => {
    assert.match(read(`${DIR}/benches/lesson02.tsx`), /minH: board \? BOARD_MIN_H : SHEET_MIN_H_02,/);
    assert.match(read(`${DIR}/benches/lesson03.tsx`), /const BELOW_MIN_H = SHEET_MIN_H_03 > BANDS_MIN_H \? SHEET_MIN_H_03 : BANDS_MIN_H;[\s\S]*minH: FACE_H \+ BELOW_MIN_H,/);
    assert.match(read(`${DIR}/benches/lesson04.tsx`), /minH: SHEET_MIN_H_04,/);
  });
});

/* ── 2. the breadboard ───────────────────────────────────────────────────────────────────────────────────────── */

const BOARD_SIZES: [number, number, number][] = [...PHONE_WS.flatMap((w) => heightsFrom(BB.MIN_H).map((h): [number, number, number] => [w, h, 1])), [800, 500, 1.6]];

describe('2. the breadboard (art/breadboard)', () => {
  it('every setting at phone and tablet sizes: no word under 9 pt, outside the panel, on another word or over a part, wire, hole or mark', () => {
    for (const v of combos(D('02'))) {
      const b = M2.model02({ ...v, view: 'breadboard' }).scene.boardArt;
      for (const [w, h, ts] of BOARD_SIZES) assert.deepEqual(BB.boardClashes(BB.boardLayout(b, w, h, ts)), [], `${JSON.stringify(v)} at ${w} × ${h}`);
    }
  });

  it('true proportions: one pitch between holes both ways and between the rails, a ¼ W body 6.3 by 2.4 mm, leads 4 pitches apart', () => {
    const L = BB.boardLayout(M2.model02({ ...M2.START_02, view: 'breadboard', wiring: 'correct_loop' }).scene.boardArt, PG.NARROW_PANEL_W, 200, 1);
    const rowHoles = L.holes.filter((h: AnyRec) => h.kind === 'row');
    const xs = [...new Set(rowHoles.map((h: AnyRec) => h.x.toFixed(3)))].map(Number).sort((a, b) => a - b);
    const ys = [...new Set(rowHoles.map((h: AnyRec) => h.y.toFixed(3)))].map(Number).sort((a, b) => a - b);
    assert.equal(xs.length, M2.BOARD_02.rows);
    assert.equal(ys.length, 5, 'rows of five holes, a to e');
    for (let i = 1; i < xs.length; i++) assert.ok(Math.abs(xs[i]! - xs[i - 1]! - L.p) < 2e-3);
    for (let i = 1; i < ys.length; i++) assert.ok(Math.abs(ys[i]! - ys[i - 1]! - L.p) < 2e-3);
    assert.ok(Math.abs((BB.RAIL_Y.minus - BB.RAIL_Y.plus) - 1) < 1e-9, 'the rail pair is one pitch apart');
    const MM = 2.54;
    assert.ok(Math.abs(L.resistor.body.w / L.p - 6.3 / MM) < 0.01);
    assert.ok(Math.abs(L.resistor.body.h / L.p - 2.4 / MM) < 0.01);
    const leads = L.resistor.leads;
    assert.ok(Math.abs((leads[1].b.x - leads[0].a.x) / L.p - 4) < 1e-6, 'the resistor’s leads are 4 holes (0.4 inch) apart');
    // the source sits off the board's left edge; the rails are split (two stripe pieces each)
    assert.ok(L.source.box.x + L.source.box.w < L.body.x);
    assert.equal(L.stripes.filter((s: AnyRec) => s.rail === 'plus').length, 2);
    assert.equal(L.stripes.filter((s: AnyRec) => s.rail === 'minus').length, 2);
    // the resistor carries four bands: brown, black, red, gold (1 kΩ ±5 %)
    assert.deepEqual(L.resistor.bands.map((b: AnyRec) => b.band), ['brown', 'black', 'red', 'gold']);
    // row numbers and node tags are at least 9 pt at 338 wide
    for (const l of L.labels) assert.ok(l.fs >= 9, `${l.id} ${l.fs}`);
  });

  it('each jumper is its own lane: no two jumpers share a hole; J1 crosses the − rail between its holes', () => {
    for (const v of combos(D('02'))) {
      const b = M2.model02({ ...v, view: 'breadboard' }).scene.boardArt;
      const ends = b.jumpers.flatMap((j: AnyRec) => [JSON.stringify(j.from), JSON.stringify(j.to)]);
      assert.equal(new Set(ends).size, ends.length);
      // J1 runs from the + rail to row 2 a over the − rail (a jumper lies on top of the board): no − rail hole sits
      // under the middle of its insulation, so it never reads as plugged into one
      const L = BB.boardLayout(b, PG.NARROW_PANEL_W, 200, 1);
      const j1 = L.jumpers.find((j: AnyRec) => j.id === 'J1');
      if (!j1) continue;
      const railMinus = L.holes.filter((h: AnyRec) => h.kind === 'rail' && Math.abs(h.y - (L.oy + BB.RAIL_Y.minus * L.p)) < 1e-6);
      for (const h of railMinus) {
        const t = (h.y - j1.seg.a.y) / (j1.seg.b.y - j1.seg.a.y);
        const x = j1.seg.a.x + (j1.seg.b.x - j1.seg.a.x) * t;
        assert.ok(Math.abs(x - h.x) > j1.seg.w / 2, 'J1 clears every − rail hole’s center');
      }
    }
  });

  it('the open point is marked AND named: a red cross on the board, the LOOP words beside it, a dashed wire for NO RETURN', () => {
    const at = (wiring: string, sw = 'open') => M2.model02({ view: 'breadboard', wiring, switch: sw, power: 'off' });
    for (const [wiring, where, sub] of [
      ['wrong_row', 'rows', 'ROWS 4 AND 5'],
      ['broken_rail', 'rail_split', '− RAIL SPLIT'],
      ['no_return', 'missing', 'NO RETURN'],
    ] as const) {
      const o = at(wiring);
      assert.equal(o.scene.boardArt.openAt, where);
      assert.deepEqual(o.scene.boardArt.openWords, ['LOOP OPEN', sub]);
      const L = BB.boardLayout(o.scene.boardArt, PG.NARROW_PANEL_W, 200, 1);
      assert.equal(L.badges.length, 2, 'a cross on the board and one beside the words');
      assert.ok(L.labels.some((l: AnyRec) => l.text === sub && l.tone === 'fault'));
      assert.equal(o.bezel.find((b) => b.k === 'LOOP')!.sub, sub, 'the board names the point as the LOOP readout does');
    }
    assert.equal(at('no_return').scene.boardArt.missing.id, 'J2');
    assert.deepEqual(at('wrong_row').scene.boardArt.outlineRows, [4, 5]);
    const sw = at('correct_loop');
    assert.equal(sw.scene.boardArt.openAt, 'switch');
    assert.deepEqual(sw.scene.boardArt.openWords, ['LOOP OPEN', 'AT SWITCH']);
    const ok = at('correct_loop', 'closed');
    assert.equal(ok.scene.boardArt.openAt, null);
    assert.deepEqual(ok.scene.boardArt.openWords, []);
  });
});

/* ── 3. the resistor close up and the supply's face ──────────────────────────────────────────────────────────── */

describe('3. Lesson 3: the close up (art/resistorBands) and the face (lesson03Layout.ts)', () => {
  it('every setting: the close up and the face have every word clear at phone and tablet sizes', () => {
    for (const v of combos(D('03'))) {
      const s = M3.model03(v).scene;
      for (const [w, h, ts] of [...PHONE_WS.flatMap((w) => heightsFrom(RB.MIN_H).map((h) => [w, h, 1] as const)), [800, 500 - FL.FACE_H * 1.6, 1.6] as const])
        assert.deepEqual(RB.bandsClashes(RB.bandsLayout(s.closeUp, w, h, ts)), [], `${JSON.stringify(v)} close up at ${w} × ${h}`);
      for (const [w, ts] of [...PHONE_WS.map((w) => [w, 1] as const), [800, 1.6] as const])
        assert.deepEqual(FL.faceClashes(FL.faceLayout(s.face, w, FL.FACE_H * ts, ts)), [], `${JSON.stringify(v)} face at ${w}`);
    }
  });

  it('true sizes on one scale: the 2 W part is drawn 15 by 5 mm, the ¼ W part 6.3 by 2.4 mm', () => {
    const lay = (part: string) => RB.bandsLayout(M3.model03({ ...M3.START_03, view: 'bands', part }).scene.closeUp, PG.NARROW_PANEL_W, 200, 1);
    const q = lay('quarter_w');
    const t = lay('two_w');
    assert.equal(q.k, t.k, 'one scale');
    assert.ok(Math.abs(q.body.w / q.k - 6.3) < 1e-9 && Math.abs(q.body.h / q.k - 2.4) < 1e-9);
    assert.ok(Math.abs(t.body.w / t.k - 15) < 1e-9 && Math.abs(t.body.h / t.k - 5) < 1e-9);
  });

  it('each band is named in words with what it means; the value line gives the tolerance range', () => {
    const c = M3.model03({ ...M3.START_03, view: 'bands' }).scene.closeUp;
    assert.deepEqual(
      c.bands.map((b: AnyRec) => [b.ink, b.head, b.sub]),
      [
        ['brown', 'BAND 1: BROWN', 'FIRST DIGIT 1'],
        ['black', 'BAND 2: BLACK', 'SECOND DIGIT 0'],
        ['red', 'BAND 3: RED', 'MULTIPLIER × 100'],
        ['gold', 'BAND 4: GOLD', 'TOLERANCE ±5 %'],
      ],
    );
    assert.equal(c.valueText, '1 kΩ ±5 %: 950 Ω TO 1.05 kΩ');
    assert.equal(c.partText, '¼ W PART');
    const h = M3.model03({ ...M3.START_03, view: 'bands', load: 'r_100' }).scene.closeUp;
    assert.equal(h.bands[2].sub, 'MULTIPLIER × 10');
    assert.equal(h.valueText, '100 Ω ±5 %: 95 Ω TO 105 Ω');
  });

  it('the face: CV lit with LIMIT OFF, CC lit with the 100 Ω load at 20 mA and what it would draw; a lit lamp is filled', () => {
    const cv = M3.model03({ ...M3.START_03, power: 'on' }).scene.face;
    assert.deepEqual([cv.cvLit, cv.ccLit, cv.limitWords, cv.outputWords, cv.demandWords], [true, false, 'LIMIT OFF', 'OUTPUT 12 V', '']);
    const cc = M3.model03({ ...M3.START_03, power: 'on', load: 'r_100', limit: 'ma_20' }).scene.face;
    assert.deepEqual([cc.cvLit, cc.ccLit, cc.limitWords, cc.outputWords, cc.demandWords], [false, true, 'LIMIT 20 mA', 'OUTPUT 2 V', 'AT 12 V THE LOAD WOULD DRAW 120 mA']);
    const L = FL.faceLayout(cc, PG.NARROW_PANEL_W, FL.FACE_H, 1);
    assert.deepEqual(L.lamps.map((l: AnyRec) => [l.id, l.lit]), [['cv', false], ['cc', true]]);
    assert.ok(L.words.find((w: AnyRec) => w.id === 'cc').bright && !L.words.find((w: AnyRec) => w.id === 'cv').bright);
  });

  it('OVER RATING: R1 drawn hot with the words beside it in the CIRCUIT view', () => {
    const sh = M3.model03({ ...M3.START_03, power: 'on', load: 'r_100' }).scene.sheet;
    assert.equal(sh.parts.find((p: AnyRec) => p.id === 'r1').look, 'over');
    assert.ok(sh.tags.some((t: AnyRec) => t.text === 'OVER RATING'));
    const two = M3.model03({ ...M3.START_03, power: 'on', load: 'r_100', part: 'two_w' }).scene.sheet;
    assert.equal(two.parts.find((p: AnyRec) => p.id === 'r1').look, 'normal');
  });
});

/* ── 4. the bench files ──────────────────────────────────────────────────────────────────────────────────────── */

describe('4. benches/lesson0{2,3,4}.tsx', () => {
  for (const d of DEFS) {
    const src = read(`${DIR}/benches/lesson${d.num}.tsx`);
    const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    it(`L${d.num}: RATCHET: no Math, no engine import, no number formatting`, () => {
      assert.doesNotMatch(code, /\bMath\./);
      assert.doesNotMatch(code, /from '\.\.\/engine\//);
      assert.doesNotMatch(code, /\bfmt[A-Z]\w*\(|toFixed|toPrecision|toLocaleString|\bsig\(/);
    });
    it(`L${d.num}: one KEY cell per figure.key line; the drawing panel anchored ew.${d.num}.drawing; the view passes the model through`, () => {
      const cells = /KEY_CELLS_\d\d: readonly KeyCell\[\] = \[([\s\S]*?)\n\];/.exec(code)![1]!;
      const count = (cells.match(/^\s+(keySwatch|boardSwatch|bandsSwatch)\(|^\s+\{ swatch:/gm) ?? []).length;
      assert.equal(count, d.lesson.figure.key.length);
      assert.match(code, new RegExp(`anchor: ewAnchor\\(LESSON_${d.num}\\.num, 'drawing'\\)`));
      assert.deepEqual(d.anchors, ['drawing']);
      assert.match(code, new RegExp(`const m = model${d.num}\\(v\\);\\n\\s+return \\{ states: m\\.states, \\.\\.\\.\\(m\\.refused \\? \\{ refused: true \\} : null\\), bezel: m\\.bezel, summary: m\\.summary, keyHere: m\\.keyHere, panels: \\[drawingPanel\\(m\\.scene\\)\\] \\};`));
      for (const v of combos(d)) assert.equal(d.model(v).keyHere!.length, d.lesson.figure.key.length);
    });
  }
  it('L4 hands settle04 to the page', () => {
    assert.match(read(`${DIR}/benches/lesson04.tsx`), /settle: settle04,/);
  });
});

/* ── 5. the guides ───────────────────────────────────────────────────────────────────────────────────────────── */

const list = (a: unknown): string[] => (a == null ? [] : Array.isArray(a) ? (a as string[]) : [a as string]);
const holds = (rule: AnyRec, s: AnyRec): boolean => ('all' in rule ? rule.all.every((r: AnyRec) => holds(r, s)) : leafHolds(rule, s));
const walkOf = (d: Def) => {
  const bare = buildEwWalk(d.lesson, d.guide.map);
  return { bare, walk: finishGuide(bare, d.guide.finish) };
};
const LABELS = (d: Def): string[] => d.lesson.interaction.controls.map((c: AnyRec) => c.label);
/** Every string the page can show for this lesson: its own source files plus every rendered model string. */
function pageText(d: Def): string {
  const files = [`${DIR}/data/lesson${d.num}.ts`, `${DIR}/benches/lesson${d.num}Model.ts`, `${DIR}/benches/lesson${d.num}.tsx`, `${DIR}/pages/lessonParts.tsx`, `${DIR}/pages/BenchLessonPage.tsx`]
    .filter((f) => existsSync(join(ROOT, f)))
    .map(read)
    .join('\n');
  const rendered = combos(d)
    .flatMap((v) => strings(d.model(v)))
    .join('\n');
  return `${files}\n${rendered}`;
}

describe('5. the guides', () => {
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
      const dock = Object.fromEntries(d.controls.map((c) => [c.id, c.kind === 'slider' || c.kind === 'steps' ? 'slider' : 'keys']));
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
      const reported = new Set(['state', 'picks', 'refused', ...d.controls.map((c) => c.id)]);
      for (const s of walk.steps) {
        for (const k of s.keep ?? []) assert.match(k.hint, /^First, /);
        const rules = [...(s.done ? [s.done] : []), ...(s.keep ?? []).map((k: AnyRec) => k.rule)];
        for (const leaf of rules.flatMap((r: AnyRec) => ruleLeaves(r))) {
          const name = 'param' in leaf ? leaf.param : leaf.state;
          assert.ok(reported.has(name), name);
          const c = d.controls.find((x) => x.id === name);
          if (c && c.kind === 'keys') assert.ok(optionValues(d, c).includes(leaf.eq), `${name} = ${leaf.eq}`);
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

  it('GUIDE_02: the screen guide’s numbers are what model02 prints', () => {
    const g = GUIDE_02.screen;
    const at = (v: V) => M2.model02({ ...M2.START_02, ...v });
    const on = at({ wiring: 'correct_loop', switch: 'closed', power: 'on' });
    assert.deepEqual(['I', 'P', 'V RESISTOR', 'V SWITCH'].map((k) => bez(on, k)), ['5 mA', '25 mW', '5 V', '0 V']);
    assert.match(g.tryThis[0], /I reads 5 mA, P reads 25 mW, V RESISTOR reads 5 V and V SWITCH reads 0 V/);
    const open = at({ wiring: 'correct_loop', switch: 'open', power: 'on' });
    assert.deepEqual([bez(open, 'I'), bez(open, 'V SWITCH')], ['0 mA', '5 V']);
    assert.match(g.tryThis[1], /I reads 0 mA and V SWITCH reads 5 V/);
    const subs = ['wrong_row', 'broken_rail', 'no_return'].map((wiring) => at({ wiring, view: 'breadboard' }).bezel.find((b) => b.k === 'LOOP')!.sub);
    assert.deepEqual(subs, ['ROWS 4 AND 5', '− RAIL SPLIT', 'NO RETURN']);
    assert.match(g.tryThis[2], /ROWS 4 AND 5, − RAIL SPLIT or NO RETURN/);
    // WHERE TO START: START is WRONG ROW with POWER OFF; on the board the red cross and its words show the open point
    assert.deepEqual([M2.START_02.wiring, M2.START_02.power], ['wrong_row', 'off']);
    assert.equal(at({ view: 'breadboard' }).scene.boardArt.openAt, 'rows');
  });

  it('GUIDE_03: the screen guide’s numbers are what model03 prints', () => {
    const g = GUIDE_03.screen;
    const at = (v: V) => M3.model03({ ...M3.START_03, ...v });
    const s = at({ power: 'on' });
    assert.deepEqual(['MODE', 'I', 'P'].map((k) => bez(s, k)), ['CV', '12 mA', '144 mW']);
    assert.match(g.intro.start, /the supply shows CV, I reads 12 mA and P reads 144 mW/);
    const over = at({ power: 'on', load: 'r_100' });
    assert.deepEqual(['I', 'P', 'RATING'].map((k) => bez(over, k)), ['120 mA', '1.44 W', 'OVER']);
    assert.match(g.tryThis[0], /I reads 120 mA, P reads 1\.44 W, and RATING reads OVER\./);
    const two = at({ power: 'on', load: 'r_100', part: 'two_w' });
    assert.deepEqual(['P', 'RATING'].map((k) => bez(two, k)), ['1.44 W', 'INSIDE']);
    assert.match(g.tryThis[1], /P still reads 1\.44 W, and RATING reads INSIDE\./);
    const cc = at({ power: 'on', load: 'r_100', limit: 'ma_20' });
    assert.deepEqual(['MODE', 'V', 'P'].map((k) => bez(cc, k)), ['CC', '2 V', '40 mW']);
    assert.match(g.tryThis[2], /MODE reads CC, V reads 2 V and P reads 40 mW/);
    assert.equal(at({}).scene.face.setText, 'SET 12 V');
  });

  it('GUIDE_04: the screen guide’s numbers are what model04 prints', () => {
    const g = GUIDE_04.screen;
    const at = (v: V) => M4.model04({ ...M4.START_04, ...v });
    const s = at({ power: 'on' });
    assert.deepEqual([bez(s, 'I'), bez(s, 'OUT')], ['5 mA', '5 V']);
    assert.match(g.intro.start, /I reads 5 mA and OUT reads 5 V, half the 10 V source/);
    const ld = at({ power: 'on', load: 'r_1k' });
    assert.deepEqual([bez(ld, 'OUT'), bez(ld, 'I')], ['3.333 V', '6.667 mA']);
    assert.match(g.tryThis[0], /OUT reads 3\.333 V and I reads 6\.667 mA/);
    const par = at({ power: 'on', circuit: 'parallel' });
    assert.deepEqual(['I', 'I LEFT', 'I RIGHT'].map((k) => bez(par, k)), ['20 mA', '10 mA', '10 mA']);
    assert.match(g.tryThis[1], /I reads 20 mA, and I LEFT and I RIGHT each read 10 mA/);
    assert.equal(bez(at({ power: 'on', circuit: 'pot', load: 'r_1k', pot: 50 }), 'OUT'), '3.333 V');
    assert.equal(bez(at({ power: 'on', circuit: 'pot', load: 'r_1k', pot: 25 }), 'OUT'), '1.818 V');
    assert.match(g.tryThis[2], /OUT reads 3\.333 V at POT 50 % and 1\.818 V at POT 25 %/);
  });
});

/* ── 6. the guides walked in node, both ways (rule 69) ───────────────────────────────────────────────────────── */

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

/** Do a step's DO: tap its target control and pick its value ("Tap X and pick Y."), or drag a slider to its value
 *  (Lesson 4's POT, CG-1-023): the lane hands the page a number, as BenchLessonPage's walk setters do. */
function doStep(pg: Page, step: AnyRec): boolean {
  const c = pg.d.controls.find((x) => x.id === step.target.control) as AnyRec;
  return pg.change(step.target.control, c?.kind === 'slider' ? Number(step.target.value) : step.target.value);
}

describe('6. the guides walked in node', () => {
  for (const d of DEFS) {
    const { walk } = walkOf(d);
    const lessonStep = (id: string) => d.lesson.walkthrough.find((s: AnyRec) => `ew.${d.num}.${s.id}` === id)!;

    it(`GUIDE_${d.num} (1) from START, in order: done turns true exactly when the DO is done, with every NOTICE number on screen`, () => {
      const pg = new Page(d);
      for (const s of walk.steps) {
        const ls = lessonStep(s.id);
        const tc = d.controls.find((c) => c.id === ls.target.control)! as AnyRec;
        const name = d.lesson.interaction.controls.find((c: AnyRec) => c.id === ls.target.control).label;
        // a slider step (Lesson 4's POT, CG-1-023) is one drag to one printed value, as the lane prints it
        if (tc.kind === 'slider') assert.equal(s.do, `Drag the ${name} slider to ${tc.format(Number(ls.target.value))}.`, `${s.id}: one drag`);
        else assert.equal(s.do, `Tap ${name} and pick ${tc.options.find((o: AnyRec) => o.id === ls.target.value).label}.`, `${s.id}: one tap, one pick`);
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
          const wrong = optionValues(d, c).find((x) => x !== k.rule.eq)!;
          // the student left it wrong (set straight on the page's values: a lock never makes a setting right)
          pg.v = { ...pg.v, [k.rule.param]: wrong };
          doStep(pg, lessonStep(s.id));
          const rep = pg.reported();
          if (rep[k.rule.param] === k.rule.eq) continue; // settle put it back: nothing was left wrong
          assert.equal(leafHolds(k.rule, rep), false);
          assert.equal(holds(s.done, rep), false, `${s.id} must not count with ${k.rule.param} = ${rep[k.rule.param]}`);
          assert.match(k.hint, /^First, /);
        }
      }
    });
  }
});

/* ── 7. the lead's rulings ───────────────────────────────────────────────────────────────────────────────────── */

describe('7. the lead’s rulings (2026-12-14)', () => {
  it('ruling 1: e02_fault_on_board comes first on the board with a fault, never otherwise; its caption quotes no number', () => {
    for (const v of combos(D('02'))) {
      const st = M2.model02(v).states;
      const fault = v.wiring !== 'correct_loop';
      const board = v.view === 'breadboard' && fault;
      assert.equal(st[0] === 'e02_fault_on_board', board, JSON.stringify(v));
      assert.equal(st.includes('e02_fault_on_board'), board);
      if (board) assert.equal(st[1], `e02_${v.wiring}`);
      // CG-1-009 (ruled 2026-12-15): on the SCHEMATIC, which draws the design, a fault is one state, and no fault's own
      assert.equal(st[0] === 'e02_fault_on_schematic', v.view === 'schematic' && fault, JSON.stringify(v));
      for (const w of ['wrong_row', 'broken_rail', 'no_return']) assert.equal(st.includes(`e02_${w}`), board && v.wiring === w);
      assert.ok(st.length <= 3);
    }
    const cap = LESSON_02.interaction.states.find((s: AnyRec) => s.id === 'e02_fault_on_board');
    assert.equal(cap.label, 'The fault on the board');
    assert.doesNotMatch(cap.caption, /\d/);
    assert.doesNotMatch(LESSON_02.interaction.states.find((s: AnyRec) => s.id === 'e02_fault_on_schematic').caption, /\d/);
    // CG-1-013 (ruled 2026-12-15): each fault's own state shows on the BREADBOARD only, so the proof is all three
    assert.deepEqual(LESSON_02.task[0].proof, ['e02_wrong_row', 'e02_broken_rail', 'e02_no_return']);
  });

  it('ruling 2: no refused state is left in the lesson data; every circuit control is the POWER lock while POWER is ON', () => {
    for (const d of DEFS) {
      assert.equal(d.lesson.interaction.states.some((s: AnyRec) => /_refused$/.test(s.id)), false);
      for (const v of combos(d)) if (isPowered(v)) for (const c of d.controls.filter((x) => x.circuit)) assert.equal(lockReason(c, v), POWER_LOCK_REASON);
    }
  });

  it('E1: unit symbols keep their case in every label and drawing word', () => {
    for (const d of DEFS)
      for (const v of combos(d)) for (const t of strings(d.model(v).scene)) assert.doesNotMatch(t, /\d (KΩ|MA|MW|KV)\b/, `${d.num}: ${t}`);
  });
});
