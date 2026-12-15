/**
 * Electronics Workbench lab, Lesson 19 (circuit boards and part identification), PASS 2: the drawing half and the
 * guide. Builder BENCH-E1 (TAG BENCHE1), 2026-12-14.
 *
 * Widths (EW width ruling 2026-12-15): both phone panels, art/panels/geometry.ts NARROW_PANEL_W (338, a 360 dp
 * phone) and PHONE_PANEL_W (353, a 375 dp phone), at text scale 1; FULL SCREEN at 800 × 500, ts 1.6.
 *   1. THE BOARD (art/board/geometry.ts): for every board, layer, SELECT and SHOW setting, no clash at both widths
 *      at every height from the drawing's least height (198) to 300, at three times 338 × 198 (ts 3) and in FULL
 *      SCREEN: names ≥ 9 pt, inside the board, clear of every pad, via, body, track shown, fault mark, stop mark and
 *      return line. The column names the layer; the bottom layer is said to be seen through the board, in the
 *      column and in the KEY.
 *   2. THE SCHEMATIC (lesson19Layout.ts sheet19): sheetProblems empty and no label clash at both widths from 198 to
 *      300 and at 800 × 500 (ts 1.6), for every SELECT; the board's reference names; lit nets in the kit's highlight.
 *   3. THE STRIP: every setting, no clash at both widths from its least height (55) up, at three times and in FULL
 *      SCREEN; the scope's spikes stand at least 7 pt tall at 55 (under 7 at 54: 55 is the true least height); Ω
 *      with POWER ON shows the refused dashes and REFUSED.
 *   4. THE STAGE: two panels whose least heights add to 253, inside the drawing's 255 dp share of a 365 dp phone
 *      glass; both lay out clean in 255 at both widths and in FULL SCREEN beside the 12 KEY lines. Every bezel value
 *      and sub line fits whole in its cell at both widths.
 *   5. THE BENCH FILES: lesson19.tsx has no `Math.`, no engine import, no number formatting, no number; it passes the
 *      model's states, readouts, summary and KEY marks on unchanged; one KEY mark per KEY line. The board's Skia
 *      files import no engine code (geometry.ts: types only).
 *   6. THE GUIDE: the shared guide checks; spots; short forms; on-screen names; walked BOTH ways (rule 69) under the
 *      page's locks, each NOTICE's numbers on the display at DONE; the walk ends on board D reading OL (rule 65).
 *   7. THE SCREEN GUIDE: word caps; every TRY THIS and START fact is what the model prints.
 *
 * Run alone: node --test --test-timeout=120000 test/electronicsBenchE1Pass2_20261214.test.ts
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

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const EW = '../src/screens/lab/electronics/';
const DIR = 'src/screens/lab/electronics';
const BT = await import(`${EW}bench/benchTypes.ts`);
const { LESSON_19 } = await import(`${EW}data/lesson19.ts`);
const M = await import(`${EW}benches/lesson19Model.ts`);
const LY = await import(`${EW}benches/lesson19Layout.ts`);
const G = await import(`${EW}art/board/geometry.ts`);
const SH = await import(`${EW}art/schematic/sheet.ts`);
const SG = await import(`${EW}art/schematic/geometry.ts`);
const PGEO = await import(`${EW}art/panels/geometry.ts`);
const { GUIDE_19 } = await import(`${EW}pages/guides/guide19.ts`);
const { buildEwWalk } = await import(`${EW}pages/ewWalk.ts`);
const { EW_END_NEXT, EW_FREE_PLAY } = await import(`${EW}pages/electronicsGuides.ts`);
const { finishGuide } = await import('../src/screens/lab/kit/guideFinish.ts');
const { createWalkRunner } = await import('../src/features/lab/walkthrough/flow.ts');
const { leafHolds, ruleLeaves } = await import('../src/features/lab/walkthrough/evaluate.ts');
const { stageSplit } = await import('../src/screens/lab/grounding/art/keyStripA/geometry.ts');
const { guideProblems, inOrder, anyTime, tokenOf, quotedNames, capsNames } = await import('./support/guideChecks.ts');

type AnyRec = Record<string, any>;
type Values = Record<string, string>;

const CONTROLS: readonly AnyRec[] = M.CONTROLS_19;
const START: Values = { ...M.START_19 };
const model = (v: Values): AnyRec => M.model19(v);
const at = (o: Values): AnyRec => model({ ...START, ...o });

/** Every combination of the six controls' keys (5 × 2 × 3 × 6 × 4 × 2 = 1440). */
const ALL: Values[] = (() => {
  let all: Values[] = [{}];
  for (const c of CONTROLS) all = all.flatMap((v) => c.options.map((o: AnyRec) => ({ ...v, [c.id]: o.id })));
  return all;
})();
/** The drawing differs only by board, layer, SELECT and SHOW (TOOL and POWER change the strip). */
const DRAWINGS: Values[] = ALL.filter((v) => v.tool === 'off' && v.power === 'off');
const tag = (v: Values) => JSON.stringify(v);

/* ── the page's rules, as BenchLessonPage applies them ─────────────────── */

function lockOf(id: string, v: Values): string | null {
  const c = CONTROLS.find((x) => x.id === id);
  assert.ok(c, `no control ${id}`);
  if (c.circuit && BT.isPowered(v)) return BT.POWER_LOCK_REASON;
  return c.lockedWhen?.(v) ?? null;
}
function change(v: Values, id: string, value: string): Values {
  const why = lockOf(id, v);
  if (why) throw new Error(`${id} → ${value} is locked at ${tag(v)}: ${why}`);
  return { ...v, [id]: value };
}
function reported(v: Values, picks = 0): AnyRec {
  const m = model(v);
  return { ...v, state: m.states[0] ?? '', refused: !!m.refused, picks };
}

/* ── the stage split (bench/BenchStage.tsx panelHeights, written out: that file imports React Native) ── */

const PANEL_MINS = [LY.DRAWING_MIN_H_19, LY.STRIP_MIN_H_19];
/** Both panels' flex equals their least height, so above the least heights the two grow in proportion. */
function panelHeights(total: number, ts: number): [number, number] {
  const sum = PANEL_MINS[0] + PANEL_MINS[1];
  const hs = PANEL_MINS.map((f) => (total * f) / sum);
  const mins = PANEL_MINS.map((m) => m * ts);
  return [Math.max(hs[0]!, Math.min(mins[0]!, total)), Math.max(hs[1]!, Math.min(mins[1]!, total))] as [number, number];
}

/* ══ 1. the board ══════════════════════════════════════════════════════ */

const NARROW: number = PGEO.NARROW_PANEL_W;
const PHONE: number = PGEO.PHONE_PANEL_W;
const DMIN: number = LY.DRAWING_MIN_H_19;
const SMIN: number = LY.STRIP_MIN_H_19;

describe('1. the board drawing: no clash for any board, layer, SELECT and SHOW', () => {
  for (const [w, h, ts] of [
    [NARROW, DMIN, 1],
    [PHONE, DMIN, 1],
    [3 * NARROW, 3 * DMIN, 3],
    [NARROW, 300, 1],
    [PHONE, 300, 1],
  ] as const) {
    it(`${w} × ${h}, text scale ${ts}: every setting`, () => {
      for (const v of DRAWINGS) {
        const s = model(v).scene;
        if (s.view !== 'board') continue;
        assert.deepEqual(G.boardClashes(G.boardLayout(s, w, h, ts)), [], tag(v));
      }
    });
  }
  for (const [w, ts, hi, step] of [
    [NARROW, 1, 300, 2],
    [PHONE, 1, 300, 2],
    [800, 1.6, 480, 6],
  ] as const) {
    it(`every drawing height from its least height up, ${w} wide, text scale ${ts}`, () => {
      const lo = Math.ceil(DMIN * ts);
      for (let h = lo; h <= hi; h += step) {
        for (const v of DRAWINGS.filter((x) => x.select === 'c2' || x.select === 'tp3')) {
          const s = model(v).scene;
          if (s.view !== 'board') continue;
          assert.deepEqual(G.boardClashes(G.boardLayout(s, w, h, ts)), [], `${h}: ${tag(v)}`);
        }
      }
    });
  }
  it('at its least height the board is drawn at 5.0 pt per mm at both phone widths, every name at 9 pt', () => {
    for (const w of [NARROW, PHONE]) assert.ok(Math.abs(G.boardLayout(at({}).scene, w, DMIN, 1).k - 5.0) < 1e-9);
    assert.ok(G.boardLayout(at({}).scene, NARROW, 300, 1).k > 5.1, 'taller, the width sets it at 338: 5.13');
    const L = G.boardLayout(at({}).scene, NARROW, DMIN, 1);
    assert.ok(L.words.every((x: AnyRec) => x.fs >= 9));
    assert.deepEqual(
      L.words.filter((x: AnyRec) => x.role === 'name').map((x: AnyRec) => x.text).sort(),
      ['C1', 'C2', 'C3', 'C4', 'J1 IN', 'J2 OUT', 'J3 POWER', 'R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'TP1', 'TP2', 'TP3', 'TP4', 'U1'].sort(),
    );
  });
  it('the layer in words: the column, and the KEY’s last line, say the bottom layer is seen through the board', () => {
    assert.equal(G.columnLines(at({ layer: 'bottom' }).scene).join(' '), 'BOARD C BOTTOM LAYER, SEEN THROUGH THE BOARD FROM ABOVE');
    assert.equal(G.columnLines(at({ layer: 'top', board: 'd' }).scene).join(' '), 'BOARD D TOP LAYER, SEEN FROM ABOVE');
    assert.match(LESSON_19.figure.key.at(-1), /^BOTTOM LAYER: drawn as seen through the board from above/);
    assert.equal(at({ layer: 'bottom' }).keyHere.at(-1), true);
    assert.equal(at({ layer: 'top' }).keyHere.at(-1), false);
  });
  it('the shown layer is bright, the other faint: tracks and the plane follow LAYER', () => {
    for (const layer of ['top', 'bottom']) {
      const s = at({ layer }).scene;
      for (const t of s.traces) assert.equal(t.onShownLayer, t.layer === layer, t.id);
      assert.equal(s.plane.onShownLayer, layer === 'bottom');
    }
  });
  it('fault marks only where the scene puts them: the obstacle list holds a fault mark exactly when the scene lists one', () => {
    for (const v of DRAWINGS) {
      const s = model(v).scene;
      if (s.view !== 'board') continue;
      const L = G.boardLayout(s, NARROW, DMIN, 1);
      const drawn = L.obstacles.filter((o: AnyRec) => o.kind === 'fault').length;
      const listed = s.faults.filter((f: AnyRec) => f.mark.kind === 'solder_blob' || f.mark.kind === 'crack').length;
      assert.equal(drawn, listed, tag(v));
      if (v.board === 'c') assert.equal(s.faults.length, 0);
    }
  });
  it('the return loop and the lit net are separate marks with their own KEY lines', () => {
    const s = at({ select: 'c2', show: 'return_path' }).scene;
    assert.ok(s.returnPath && s.returnPath.segments.length > 0);
    assert.ok(s.traces.some((t: AnyRec) => t.lit));
    assert.match(LESSON_19.figure.key[8], /^Bright outline:/);
    assert.match(LESSON_19.figure.key[9], /^Bright loop:/);
    const scene = read(`${DIR}/art/board/scene.tsx`);
    const ink = /lit: '(#[0-9a-f]{6})'[\s\S]*?ret: '(#[0-9a-f]{6})'/.exec(scene);
    assert.ok(ink && ink[1] !== ink[2], 'the lit net and the return loop have their own colors');
  });
});

/* ══ 2. the schematic ══════════════════════════════════════════════════ */

describe('2. the schematic (the schematic kit): every SELECT', () => {
  const sheets = CONTROLS.find((c) => c.id === 'select')!.options.map((o: AnyRec) => [o.id, at({ select: o.id, show: 'schematic' }).scene.schematic.sheet] as [string, AnyRec]);
  it('sheetProblems is empty', () => {
    for (const [id, sheet] of sheets) assert.deepEqual(SH.sheetProblems(sheet), [], id);
  });
  for (const [w, h, ts] of LY.SHEET_SIZES_19) {
    it(`no label clash at ${w} × ${h}, text scale ${ts}`, () => {
      for (const [id, sheet] of sheets) assert.deepEqual(SG.labelClashes(SG.layoutSheet(sheet, w, h, ts)), [], id);
    });
  }
  it('no label clash at every height from the drawing’s least height to 300, at 338 and 353 wide', () => {
    assert.deepEqual([...new Set(LY.SHEET_SIZES_19.filter((s: number[]) => s[2] === 1).map((s: number[]) => s[0]))], [NARROW, PHONE]);
    for (const w of [NARROW, PHONE]) for (let h = DMIN; h <= 300; h += 2) for (const [id, sheet] of sheets) assert.deepEqual(SG.labelClashes(SG.layoutSheet(sheet, w, h, 1)), [], `${id} ${w} × ${h}`);
  });
  it('the board’s names, and SELECT’s nets lit in the kit’s highlight', () => {
    const [, sheet] = sheets.find(([id]) => id === 'c2')!;
    const names = sheet.parts.map((p: AnyRec) => p.name).filter(Boolean);
    for (const n of ['R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'C1', 'C2', 'C3', 'C4', 'U1', 'TP1', 'TP2', 'TP3', 'TP4', 'J1', 'J2', 'J3']) assert.ok(names.some((x: string) => x === n || x.startsWith(`${n} `)), `${n} is on the sheet`);
    const live = sheet.wires.filter((w: AnyRec) => w.look === 'live').map((w: AnyRec) => w.net);
    assert.deepEqual([...new Set(live)].sort(), ['+9V', '0V'].sort());
  });
});

/* ══ 3. the strip ══════════════════════════════════════════════════════ */

describe('3. the instrument strip', () => {
  for (const [w, h, ts] of [
    [NARROW, SMIN, 1],
    [PHONE, SMIN, 1],
    [3 * NARROW, 3 * SMIN, 3],
    [NARROW, 70, 1],
    [PHONE, 70, 1],
    [800, SMIN * 1.6, 1.6],
  ] as const) {
    it(`${w} × ${h}, text scale ${ts}: every setting, no clash`, () => {
      for (const v of ALL) assert.deepEqual(G.stripClashes(G.stripLayout(model(v).scene, w, h, ts)), [], tag(v));
    });
  }
  it('55 is the strip’s true least height: board E’s spikes stand at least 7 pt tall there at both widths, under 7 at 54; the good board’s line is flat', () => {
    const eAt = (w: number, h: number) => G.spikeHeights(G.stripLayout(at({ board: 'e', select: 'c2', tool: 'scope', power: 'on' }).scene, w, h, 1));
    for (const w of [NARROW, PHONE]) {
      const hs = eAt(w, SMIN);
      assert.ok(hs.length > 0 && Math.max(...hs) >= 7, `spikes ${hs.map((x: number) => x.toFixed(2)).join(', ')} pt`);
      assert.ok(Math.max(...eAt(w, SMIN - 1)) < 7);
    }
    const e = G.stripLayout(at({ board: 'e', select: 'c2', tool: 'scope', power: 'on' }).scene, NARROW, SMIN, 1);
    const c = G.stripLayout(at({ board: 'c', tool: 'scope', power: 'on' }).scene, NARROW, SMIN, 1);
    assert.deepEqual(G.spikeHeights(c), []);
    assert.deepEqual(
      e.words.filter((x: AnyRec) => x.tone === 'level').map((x: AnyRec) => x.text),
      ['0 V', '9 V'],
    );
  });
  it('Ω with POWER ON: the meter kit’s refused dashes and REFUSED, no reading', () => {
    const S = G.stripLayout(at({ tool: 'ohms', power: 'on' }).scene, NARROW, SMIN, 1);
    assert.equal(G.REFUSED_DASHES, PGEO.REFUSED_DASHES);
    assert.deepEqual(S.words.filter((x: AnyRec) => x.tone === 'refused').map((x: AnyRec) => x.text), [G.REFUSED_DASHES, 'REFUSED']);
    assert.ok(!S.words.some((x: AnyRec) => x.tone === 'reading'));
  });
  it('the parts-list lines: C2’s value and its two connections, U1’s five pins', () => {
    assert.deepEqual(at({ select: 'c2' }).scene.selected.callout, { title: 'C2 100 nF', joins: ['+9 V, U1 pin 7', '0 V, U1 pin 4'] });
    assert.equal(at({ select: 'u1' }).scene.selected.callout.joins.length, 3);
  });
});

/* ══ 4. the stage ══════════════════════════════════════════════════════ */

describe('4. the stage: two panels beside the 12 KEY lines', () => {
  it('two panels (rule E3); their least heights add to 253, inside the drawing’s 255 dp share of a 365 dp glass', () => {
    assert.equal(DMIN + SMIN, 253);
    assert.equal(M.STAGE_19.drawingMinH, DMIN);
    assert.equal(M.STAGE_19.w, NARROW);
    assert.equal(M.STAGE_19.phoneW, PHONE);
    assert.equal(LESSON_19.figure.key.length, 12); // FX6 2026-12-15: + R3's bands (CG-4-010)
  });
  for (const [w, sceneH, ts] of [
    [NARROW, 255, 1],
    [PHONE, 255, 1],
    [NARROW, 300, 1],
  ] as const) {
    it(`a ${w} × ${sceneH} drawing (ts ${ts}): each panel gets its least height, and lays out clean there`, () => {
      const [dh, sh] = panelHeights(sceneH, ts);
      assert.ok(dh >= DMIN * ts - 1e-9 && sh >= SMIN * ts - 1e-9, `${dh} + ${sh}`);
      for (const v of ALL) {
        const s = model(v).scene;
        if (s.view === 'board') assert.deepEqual(G.boardClashes(G.boardLayout(s, w, dh, ts)), [], `board ${tag(v)}`);
        else assert.deepEqual(SG.labelClashes(SG.layoutSheet(s.schematic.sheet, w, dh, ts)), [], `sheet ${tag(v)}`);
        assert.deepEqual(G.stripClashes(G.stripLayout(s, w, sh, ts)), [], `strip ${tag(v)}`);
      }
    });
  }
  for (const [w, h, ts] of [[800, 500, 1.6]] as const) {
    it(`FULL SCREEN ${w} × ${h} (ts ${ts}): the drawing gets its least heights beside the KEY, and both panels lay out clean there`, () => {
      const minScene = (DMIN + SMIN) * ts;
      const S = stageSplit(w, h, ts, LESSON_19.figure.key.length, LESSON_19.figure.key, Math.max(minScene, h * 0.7));
      assert.ok(S.scene.h >= minScene - 1e-9, `the drawing gets ${S.scene.h}, needs ${minScene}`);
      const [dh, sh] = panelHeights(S.scene.h, ts);
      assert.ok(dh >= LY.DRAWING_MIN_H_19 * ts - 1e-9 && sh >= LY.STRIP_MIN_H_19 * ts - 1e-9, `${dh} + ${sh}`);
      for (const v of ALL.filter((x) => x.layer === 'bottom' || x.select === 'c2')) {
        const s = model(v).scene;
        if (s.view === 'board') assert.deepEqual(G.boardClashes(G.boardLayout(s, w, dh, ts)), [], `board ${tag(v)}`);
        else assert.deepEqual(SG.labelClashes(SG.layoutSheet(s.schematic.sheet, w, dh, ts)), [], `sheet ${tag(v)}`);
        assert.deepEqual(G.stripClashes(G.stripLayout(s, w, sh, ts)), [], `strip ${tag(v)}`);
      }
    });
  }
});

/* ── the bezel (rack/BezelReadouts.tsx's own measure, as test/electronicsBenchAPass2: Share Tech Mono at 0.6 em, the
 *    value at 13.5 pt and the sub line at 11 pt, in a cell 17 px narrower than its share, 1.2 px to spare; the
 *    strip is the panel width less 19 px) ── */
const fitsCell = (text: string, size: number, cellW: number) => [...text].length * size * 0.6 <= cellW - 17 - 1.2;

describe('4b. every bezel value whole at both phone widths', () => {
  for (const w of [NARROW, PHONE]) {
    it(`${w} wide: every value and sub line the model can show fits whole in its cell; three cells`, () => {
      const strip = w - 19;
      for (const v of ALL) {
        const bz = model(v).bezel;
        assert.equal(bz.length, 3);
        const total = bz.reduce((a: number, b: AnyRec) => a + (b.flex ?? 1), 0);
        for (const b of bz) {
          const cellW = (strip * (b.flex ?? 1)) / total;
          assert.ok(fitsCell(b.v, 13.5, cellW), `${b.k} "${b.v}" in ${cellW.toFixed(1)} px (${tag(v)})`);
          if (b.sub) assert.ok(fitsCell(b.sub, 11, cellW), `${b.k} sub "${b.sub}" in ${cellW.toFixed(1)} px (${tag(v)})`);
        }
      }
    });
  }
  it('the bezel keys: BOARD, the tool, BOARD C (narrow key C); the flex weights', () => {
    assert.deepEqual(at({ tool: 'ohms' }).bezel.map((b: AnyRec) => b.k), ['BOARD', 'Ω', 'BOARD C']);
    assert.deepEqual(M.BEZEL_FLEX_19, { BOARD: 0.6, TOOL: 1, BOARD_C: 1 });
  });
});

/* ══ 5. the bench files ════════════════════════════════════════════════ */

describe('5. the bench files draw only what the model built', () => {
  const src = read(`${DIR}/benches/lesson19.tsx`);
  const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  it('no Math., no engine import, no number formatting, no number', () => {
    assert.doesNotMatch(code, /\bMath\./);
    assert.doesNotMatch(code, /from ['"][^'"]*engine\//);
    assert.doesNotMatch(code, /\bfmt[A-Z]\w*|toFixed|toPrecision|toLocaleString|Intl\./);
    const body = code.replace(/^import .*$/gm, '');
    assert.doesNotMatch(body, /(?<![A-Za-z_\d])\d/, 'a number in the bench file');
  });
  it('states, readouts, summary and KEY marks passed on unchanged; the drawing anchored ew.19.drawing; the strip has no spot of its own', () => {
    assert.match(code, /states: m\.states, \.\.\.\(m\.refused \? \{ refused: true \} : null\), bezel: m\.bezel, summary: m\.summary, keyHere: m\.keyHere/);
    assert.match(code, /anchor: ewAnchor\(LESSON_19\.num, 'drawing'\)/);
    assert.equal((code.match(/anchor:/g) ?? []).length, 1);
    assert.deepEqual([...M.ANCHORS_19], ['drawing']);
    assert.match(code, /flex: DRAWING_MIN_H_19,\s+minH: DRAWING_MIN_H_19/);
    assert.match(code, /flex: STRIP_MIN_H_19,\s+minH: STRIP_MIN_H_19/);
  });
  it('one KEY mark per KEY line, in order, the board drawing’s own marks', () => {
    const block = /const KEY_CELLS_19: readonly KeyCell\[\] = \[([\s\S]*?)\n\];/.exec(code);
    assert.ok(block, 'the KEY list');
    const marks = block![1].split('\n').map((l) => l.trim().replace(/,$/, '')).filter(Boolean);
    assert.deepEqual(marks, ['resistor', 'capacitor', 'plus', 'chip', 'header', 'test_point', 'via', 'plane', 'lit', 'return', 'resistor', 'seen_through'].map((n) => `pcbSwatch('${n}')`));
    assert.equal(marks.length, LESSON_19.figure.key.length);
  });
  it('the board’s Skia files take no engine code: scene.tsx and swatches.tsx import none, geometry.ts types only', () => {
    const files = readdirSync(join(ROOT, `${DIR}/art/board`));
    assert.deepEqual(files.sort(), ['geometry.ts', 'scene.tsx', 'swatches.tsx']);
    for (const f of ['scene.tsx', 'swatches.tsx']) assert.doesNotMatch(read(`${DIR}/art/board/${f}`), /from ['"][^'"]*engine\//, f);
    for (const line of read(`${DIR}/art/board/geometry.ts`).split('\n').filter((l) => /from ['"][^'"]*engine\//.test(l))) assert.match(line, /^import type /, line);
    assert.doesNotMatch(read(`${DIR}/art/board/scene.tsx`), /\bfmt[A-Z]\w*|toFixed/);
  });
});

/* ══ 6. the guide ══════════════════════════════════════════════════════ */

const SHORT_FORMS = ['dB', 'Hz', 'kHz', 'kΩ', 'Ω', 'nF', 'µF', 'V', 'mV', 'mA', 'AC', 'DC', 'RMS', 'GND', 'OL'];
const flatRule = (r: AnyRec): AnyRec[] => ('all' in r ? r.all.flatMap(flatRule) : [r]);
const holdsAll = (rules: AnyRec[], s: AnyRec) => rules.every((r) => leafHolds(r, s));

/** What is on the display: the bezel, the KEY, every word of the scene. */
function displayStrings(m: AnyRec): string[] {
  const out: string[] = [...m.bezel.map((x: AnyRec) => x.v), ...LESSON_19.figure.key];
  const walk = (x: unknown): void => {
    if (typeof x === 'string') out.push(x);
    else if (Array.isArray(x)) x.forEach(walk);
    else if (x && typeof x === 'object') for (const y of Object.values(x)) walk(y);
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
const NUMBER_RE = /[−+]?\d+(?:\.\d+)?(?:\s?(?:kΩ|Ω|mV|V|nF|µF)(?![A-Za-z]))?/g;
function missingNumbers(text: string, m: AnyRec): string[] {
  const hay = displayStrings(m);
  const missing: string[] = [];
  for (const t of text.matchAll(NUMBER_RE)) if (!hay.some((h) => appears(t[0], h))) missing.push(t[0]);
  // the words a NOTICE quotes from the display
  for (const w of text.match(/\b(OL|TP\d)\b/g) ?? []) if (!hay.some((h) => appears(w, h))) missing.push(w);
  return missing;
}

describe('6. Lesson 19’s guide', () => {
  const L = LESSON_19;
  const bare = buildEwWalk(L, GUIDE_19.map);
  const walk = finishGuide(bare, GUIDE_19.finish);
  const labels = L.interaction.controls.map((c: AnyRec) => String(c.label));
  assert.ok(labels.length === 6 && labels.every((l: string) => l.length > 1));

  it('the shared guide checks pass; the ending and free-play lines are the lab’s', () => {
    assert.deepEqual(guideProblems(bare, walk, GUIDE_19.finish, { labels, endNext: EW_END_NEXT }), []);
    assert.equal(GUIDE_19.finish.endNext, EW_END_NEXT);
    assert.equal(GUIDE_19.finish.freePlay, EW_FREE_PLAY);
    assert.equal(GUIDE_19.num, 19);
  });
  it('the dock map lists exactly the page’s controls; every tour card has a heading', () => {
    assert.deepEqual(GUIDE_19.map.dock, Object.fromEntries(CONTROLS.map((c) => [c.id, c.kind])));
    for (const t of L.tour) assert.ok(GUIDE_19.map.titles[t.id], `${t.id}: no title`);
  });
  it('every spot is a dock control of its kind, the readouts, or a named page spot', () => {
    const list = (a: unknown): string[] => (a == null ? [] : Array.isArray(a) ? a : [a as string]);
    const all = [
      ...walk.tour.flatMap((c: AnyRec) => [...list(c.anchor), ...list(c.tapTargets), ...list(c.introduces)]),
      ...walk.steps.flatMap((s: AnyRec) => [...list(s.anchor), ...list(s.noticeAnchor), ...list(s.tapTargets)]),
      ...list(walk.introduces),
    ];
    const locals = new Set([...M.ANCHORS_19, 'key', 'task', 'checks']);
    for (const a of new Set(all)) {
      if (a === 'readouts') continue;
      const rack = /^(key|lane):(.+)$/.exec(a);
      if (rack) {
        assert.equal(GUIDE_19.map.dock[rack[2]], 'keys', a);
        assert.equal(rack[1], 'key', a);
        continue;
      }
      const m = /^ew\.19\.(.+)$/.exec(a);
      assert.ok(m && locals.has(m[1]), `${a}: not a spot on the page`);
    }
  });
  it('every short form the guide uses is in its list, and the first card that uses it writes it out', () => {
    const texts = [...inOrder(walk), ...anyTime(walk)];
    for (const abbr of SHORT_FORMS) {
      const used = texts.some((t: AnyRec) => tokenOf(abbr).test(t.text));
      if (used) assert.ok(walk.abbreviations?.[abbr], `${abbr} is used but not written out in the list`);
    }
  });
  it('every on-screen name a step tells the student to use is on the page', () => {
    const withoutGuide = (data: string) => data.replace(/\n  tour: \[[\s\S]*?\n  \],/, '').replace(/\n  walkthrough: \[[\s\S]*?\n  \],/, '');
    const src = [withoutGuide(read(`${DIR}/data/lesson19.ts`)), read(`${DIR}/benches/lesson19Model.ts`), read(`${DIR}/benches/lesson19.tsx`), read(`${DIR}/pages/BenchLessonPage.tsx`)].join('\n');
    for (const q of quotedNames(walk)) assert.ok(src.includes(q), `“${q}” is not on the page`);
    for (const c of capsNames(walk)) assert.ok(src.includes(c), `${c} is not on the page`);
  });
  it('every rule names a setting the page reports', () => {
    const names = new Set([...CONTROLS.map((c) => c.id), 'state', 'refused', 'picks']);
    for (const s of walk.steps) for (const r of [...(s.done ? [s.done] : []), ...(s.keep ?? []).map((k: AnyRec) => k.rule)]) for (const leaf of ruleLeaves(r)) assert.ok(names.has(leaf.param ?? leaf.state), `${s.id}: ${JSON.stringify(leaf)}`);
  });

  /** Puts the kept settings right in the order a student can (POWER OFF first when BOARD must change, SHOW before
   *  LAYER, the rest, POWER ON last), then does the DO; returns where it ended and when the step turned DONE. */
  function playStep(step: AnyRec, from: Values, runner: AnyRec): { v: Values; doneAt: Values | null } {
    let v = { ...from };
    let doneAt: Values | null = null;
    const push = (id: string, x: string) => {
      if (doneAt) return;
      if (String(v[id]) === String(x)) return;
      v = change(v, id, x);
      if (runner.setState(reported(v))) doneAt = { ...v };
    };
    const kept = (step.keep ?? []).flatMap((k: AnyRec) => flatRule(k.rule));
    const own = flatRule(step.done).filter((r) => !kept.some((k: AnyRec) => JSON.stringify(k) === JSON.stringify(r)));
    const want = [...kept, ...own];
    const circuitWrong = want.some((r: AnyRec) => CONTROLS.find((c) => c.id === r.param)?.circuit && String(v[r.param]) !== String(r.eq));
    if (circuitWrong && BT.isPowered(v)) push('power', 'off');
    for (const r of want) if (r.param === 'power' && r.eq === 'off') push('power', 'off');
    for (const r of want) if (r.param === 'show') push('show', r.eq);
    for (const r of want) if (r.param !== 'show' && r.param !== 'power') push(r.param, r.eq);
    for (const r of want) if (r.param === 'power') push('power', r.eq);
    return { v, doneAt };
  }

  it('WALKED IN ORDER from START (rule 69, way 1): every DO is open when its step comes, each step turns DONE, the NOTICE’s numbers are on the display, and the walk ends on board D reading OL (rule 65)', () => {
    let v: Values = { ...START };
    const runner = createWalkRunner(walk, reported(v));
    while (runner.view().kind !== 'do') runner.next();
    for (const step of walk.steps) {
      const view = runner.view();
      assert.equal(view.kind, 'do');
      assert.equal(view.step.id, step.id);
      const { v: after, doneAt } = playStep(step, v, runner);
      assert.ok(doneAt, `${step.id}: never DONE (at ${tag(after)})`);
      assert.ok(holdsAll(flatRule(step.done), reported(doneAt!)), `${step.id}: DONE with its rule broken`);
      assert.deepEqual(missingNumbers(step.notice, model(doneAt!)), [], `${step.id}: NOTICE at ${tag(doneAt!)}`);
      v = doneAt!;
    }
    assert.equal(runner.view().kind, 'free');
    assert.deepEqual(v, { select: 'tp3', layer: 'bottom', show: 'return_path', board: 'd', tool: 'ohms', power: 'off' });
    const end = model(v);
    assert.ok(end.states.includes('e19_d_found'), end.states.join(', '));
    assert.equal(end.bezel.find((b: AnyRec) => b.k === 'Ω').v, 'OL');
    assert.equal(end.bezel.find((b: AnyRec) => b.k === 'BOARD C').v, '0 Ω');
  });

  it('WALKED WITH SETTINGS LEFT WRONG (rule 69, way 2): from every step, each kept setting wrong, the DO alone never turns the step DONE; following the card does', () => {
    for (const step of walk.steps) {
      const kept = (step.keep ?? []).flatMap((k: AnyRec) => flatRule(k.rule));
      if (!kept.length) continue;
      const wrong: Values = { ...START };
      for (const r of kept) wrong[r.param] = CONTROLS.find((x) => x.id === r.param)!.options.find((o: AnyRec) => o.id !== r.eq).id;
      const idx = createWalkRunner(walk, {}).items.findIndex((it: AnyRec) => it.kind === 'step' && it.step.id === step.id);
      const runner = createWalkRunner(walk, reported(wrong), idx);
      assert.equal(runner.view().step.id, step.id);
      const own = flatRule(step.done).filter((r) => !kept.some((k: AnyRec) => JSON.stringify(k) === JSON.stringify(r)));
      let v = wrong;
      for (const r of own) {
        if (lockOf(r.param, v)) continue;
        v = change(v, r.param, r.eq);
        assert.equal(runner.setState(reported(v)), false, `${step.id}: DONE by the DO alone with ${tag(v)}`);
      }
      const { doneAt } = playStep(step, v, runner);
      assert.ok(doneAt, `${step.id}: never DONE from ${tag(wrong)}`);
      assert.ok(holdsAll(kept, reported(doneAt!)), `${step.id}: DONE with a kept setting wrong`);
      assert.deepEqual(missingNumbers(step.notice, model(doneAt!)), [], `${step.id}: NOTICE at ${tag(doneAt!)}`);
    }
  });

  it('what each NOTICE points at is drawn: C2 beside U1 and its loop, the crack and the stop on the bottom layer', () => {
    const loop = at({ select: 'c2', show: 'return_path' }).scene.returnPath;
    assert.ok(loop.complete);
    const d = at({ board: 'd', layer: 'bottom', show: 'return_path', select: 'c2' }).scene;
    assert.ok(d.faults.some((f: AnyRec) => f.mark.kind === 'crack'), 'the crack is drawn on board D’s bottom layer');
    const tp3 = at({ board: 'd', layer: 'bottom', show: 'return_path', select: 'tp3' }).scene;
    assert.ok(tp3.selected.stopsAt, 'the light stops at the crack');
    assert.ok(G.boardLayout(tp3, NARROW, DMIN, 1).obstacles.some((o: AnyRec) => o.kind === 'stop'), 'the stop mark is drawn');
  });
});

/* ══ 7. the screen guide ═══════════════════════════════════════════════ */

describe('7. the "explain this screen" guide', () => {
  const g = GUIDE_19.screen;
  const words = (t: string) => t.trim().split(/\s+/).length;
  it('within its word caps, five sections of two to five lines', () => {
    assert.ok(words(g.intro.learning) <= 30, `${words(g.intro.learning)} words`);
    assert.ok(words(g.intro.start) <= 40, `${words(g.intro.start)} words`);
    for (const k of ['seeing', 'control', 'changes', 'teaches', 'tryThis']) assert.ok(g[k].length >= 2 && g[k].length <= 5, k);
    const all = JSON.stringify(g);
    assert.doesNotMatch(all, /[→←↑↓▸►]|\brecommend|--| - /i);
  });
  it('every TRY THIS and START fact is what the model prints', () => {
    const cell = (m: AnyRec, k: string) => m.bezel.find((b: AnyRec) => b.k === k);
    const a = at({ board: 'a', select: 'r3', tool: 'ohms' });
    assert.equal(cell(a, 'Ω').v, '100 kΩ');
    assert.equal(cell(a, 'BOARD C').v, '10 kΩ');
    assert.equal(a.scene.parts.find((p: AnyRec) => p.id === 'R3').bands[2], 'yellow');
    assert.equal(at({ board: 'c' }).scene.parts.find((p: AnyRec) => p.id === 'R3').bands[2], 'orange');
    const b = at({ board: 'b', select: 'u1', tool: 'ohms' });
    assert.equal(cell(b, 'Ω').v, '0 Ω');
    assert.equal(cell(b, 'BOARD C').v, '110 kΩ');
    assert.equal(b.scene.instrument.words, 'Ω · PIN 3 TO 4');
    const e = at({ board: 'e', select: 'c2', tool: 'scope', power: 'on' });
    assert.equal(cell(e, 'SCOPE').v, '9 V');
    assert.equal(cell(e, 'SCOPE').sub, 'SPIKES');
    assert.equal(cell(e, 'BOARD C').sub, 'CLEAN LINE');
    assert.ok(e.states.includes('e19_e_found'));
    for (const t of g.tryThis) assert.deepEqual(missingNumbers(t, t.startsWith('BOARD A') ? a : t.startsWith('BOARD B') ? b : e), [], t);
    // START: C2 lights beside U1 with its two connections in the strip
    assert.equal(at({ select: 'c2' }).scene.selected.callout.joins.length, 2);
    assert.match(g.intro.start, /two connections/);
  });
});
