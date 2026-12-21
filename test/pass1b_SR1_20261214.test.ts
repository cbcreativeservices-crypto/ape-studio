/**
 * Pro Audio Safety Lab — pins for the pass-1 redo fixes of fixer SR1
 * (2026-12-14, findings PASS1B_S-ART1 and S-TXT3-014: the drawings of
 * Lessons 2, 7 and 15 and the Safety Inspector plans; geometry only, no
 * learner words changed).
 *
 *   1. Lesson 2 (S-ART1-001, -014, -015): no cell text wider than its cell
 *      at 9 pt for 1 to 6 segments at 320 / 360 / 375 / 430 wide; the "?"
 *      sits on its dashed box; the key's 100% swatch shows the red strip.
 *   2. Lesson 7 (S-ART1-002, -013, -020): the projection line never crosses
 *      the words PIVOT EDGE in any OUTSIDE state at the five glass sizes;
 *      LEG BLOCKED sits over the circled foot, clear of the stand, the road
 *      case and the speaker; the audience strip is at least 5 pt tall.
 *   3. Inspector plans (S-ART1-003, -008, S-TXT3-014, -009, -012): EXIT is
 *      beside its door; no plan word under a badge at four widths; the key
 *      names the two blue badge looks in the list's own words; the cord's
 *      own drawing runs.
 *   4. Lesson 15 workflow (S-ART1-016): PENDING QUALIFIED CONFIRMATION fits
 *      its chip at 320 wide; the step titles have room.
 *
 * Text widths are estimates, the way the art's own geometry files make
 * them: the mono face advances 0.54 em; the label face (caps) about 0.47 em,
 * taken here as 0.5 em so a pass has a margin. The Inspector plan words
 * (section 3) are measured with the font's own advances instead
 * (grounding/art/sharedB/textWidth.ts; pass 2 again, X2-010).
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
/** Source with comments stripped: a name in a comment proves nothing. */
const code = (p: string) =>
  read(p)
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier)) {
      const candidate = new URL(specifier + '.ts', context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const S = '../src/screens/lab/safety/';
const SP = 'src/screens/lab/safety/';
const KEYSTRIP = await import('../src/screens/lab/grounding/art/keyStripA/geometry.ts');
const EXP = await import(`${S}art/c_exposure/geometry.ts`);
const EXP_MODEL = await import(`${S}art/c_exposure/model.ts`);
const EXP_ENGINE = await import(`${S}engine/exposure.ts`);
const STAB = await import(`${S}art/c_stability/geometry.ts`);
const STAB_MODEL = await import(`${S}art/c_stability/model.ts`);
const STAB_ENGINE = await import(`${S}engine/stability.ts`);
const PLAN = await import(`${S}art/d_scene/geometry.ts`);
const { oswaldWidth } = await import('../src/screens/lab/grounding/art/sharedB/textWidth.ts');
const WF = await import(`${S}art/d_workflow/geometry.ts`);
const INSPECT = await import(`${S}engine/inspection.ts`);
const { ENVIRONMENTS } = await import(`${S}data/environments.ts`);
const { SAFETY_LESSON_02 } = await import(`${S}data/lesson02.ts`);
const { SAFETY_LESSON_07 } = await import(`${S}data/lesson07.ts`);

/** The drawing's glass on a phone, w × h in points (text scale 1): the
 *  sizes the art reader measured for Lessons 2 and 7. */
const GLASS: readonly (readonly [string, number, number])[] = [
  ['320x568', 298, 216],
  ['360x640', 338, 248],
  ['375x667', 353, 248],
  ['375x812', 353, 363],
  ['430x932', 408, 388],
];
/** One glass per phone width (the columns depend on the width only). */
const WIDTHS: readonly (readonly [string, number, number])[] = [GLASS[0], GLASS[1], GLASS[3], GLASS[4]];

/* ════════════════════════════════════════════════════════════════════════ */

describe('pass-1 redo SR1 · 1. Lesson 2, the planner drawing', () => {
  const key: string[] = SAFETY_LESSON_02.figure.key;
  const layout = (w: number, h: number, n: number) => EXP.expLayout(w, KEYSTRIP.stageSplit(w, h, 1, key.length, key, EXP.NEED_H).scene.h, 1, n, 150);
  const room = (colW: number) => colW + EXP.CELL_EXTRA_W;
  const widthAt9 = (t: string) => t.length * 9 * 0.54;
  const SCENE = code(`${SP}art/c_exposure/scene.tsx`);

  it('S-ART1-001: the finding is real: the full "1 h 30 min" does not fit a column with 6 segments at 375 wide', () => {
    const L = layout(353, 363, 6);
    assert.ok(widthAt9('1 h 30 min') > room(L.cols[0].w), 'if this now fits, the short forms are no longer needed');
    assert.equal(EXP.fitsCell('1 h 30 min', L.cols[0].w), false);
  });

  it('S-ART1-001: the forms of a time and of a level, longest first', () => {
    assert.deepEqual(EXP.timeForms('1 h 30 min'), ['1 h 30 min', '1 h 30 m', '1h 30m']);
    assert.deepEqual(EXP.timeForms('10 h 15 min'), ['10 h 15 min', '10 h 15 m', '10h 15m']);
    assert.deepEqual(EXP.timeForms('45 min'), ['45 min'], 'a one-unit time keeps its one form');
    assert.deepEqual(EXP.timeForms('2 h'), ['2 h']);
    assert.deepEqual(EXP.timeForms('0 min'), ['0 min']);
    assert.deepEqual(EXP.levelForms('< 80 dBA'), ['< 80 dBA', '<80 dBA']);
    assert.deepEqual(EXP.levelForms('85 dBA'), ['85 dBA']);
    assert.equal(EXP.fitForm(['aaaa', 'aaa', 'aa'], 1000), 'aaaa', 'the full form whenever it fits');
    assert.equal(EXP.fitForm(['aaaa', 'aaa', 'aa'], 0), 'aa', 'the shortest when none fits');
  });

  for (const [name, w, h] of WIDTHS) {
    for (let n = 1; n <= EXP_MODEL.MAX_SEGMENTS; n++) {
      it(`S-ART1-001: ${name}, ${n} segment${n > 1 ? 's' : ''}: no time or level wider than its cell at 9 pt`, () => {
        const L = layout(w, h, n);
        const col = L.cols[0].w;
        // every duration a segment can have
        for (const hours of EXP_MODEL.DURATION_STEPS as number[]) {
          const full = EXP_ENGINE.fmtTime(hours);
          const shown = EXP.fitForm(EXP.timeForms(full), col);
          assert.ok(widthAt9(shown) <= room(col), `segment time "${shown}" (from "${full}") is ${widthAt9(shown).toFixed(1)} pt in ${room(col).toFixed(1)}`);
          if (EXP.fitsCell(full, col)) assert.equal(shown, full, 'the full words wherever they fit');
        }
        // every level a segment can show
        const levels = [`< ${EXP_ENGINE.MODEL_MIN_DBA} dBA`, '? dBA', ...(EXP_MODEL.LEVEL_STEPS as number[]).map((v) => EXP_ENGINE.fmtDba(v))];
        for (const full of levels) {
          const shown = EXP.fitForm(EXP.levelForms(full), col);
          assert.ok(widthAt9(shown) <= room(col), `level "${shown}" is ${widthAt9(shown).toFixed(1)} pt in ${room(col).toFixed(1)}`);
        }
        // every total the day can reach: 5-minute steps up to 6 segments of 12 h
        for (let min = 0; min <= 72 * 60; min += 5) {
          const full = EXP_ENGINE.fmtTime(min / 60);
          const shown = EXP.fitForm(EXP.timeForms(full), L.total.w);
          assert.ok(widthAt9(shown) <= room(L.total.w), `TOTAL time "${shown}" (from "${full}") is ${widthAt9(shown).toFixed(1)} pt in ${room(L.total.w).toFixed(1)}`);
        }
      });
    }
  }

  it('S-ART1-001: the drawing prints the fitted form in the segment cells, the break level and the TOTAL', () => {
    assert.match(SCENE, /text=\{fitForm\(timeForms\(fmtTime\(s\.hours\)\), c\.w\)\}/);
    assert.match(SCENE, /text=\{d\.ok \? fitForm\(timeForms\(fmtTime\(d\.totalHours\)\), L\.total\.w\) : ''\}/);
    assert.match(SCENE, /fitForm\(levelForms\(`< \$\{MODEL_MIN_DBA\} dBA`\), c\.w\)/);
    assert.doesNotMatch(SCENE, /text=\{fmtTime\(/, 'no bare time left in a cell');
    assert.match(SCENE, /width: w \+ 2,/, 'the cell is still its column + 2 pt (CELL_EXTRA_W)');
    assert.equal(EXP.CELL_EXTRA_W, 2);
  });

  it('S-ART1-014: the "?" is centered on its dashed box, and never hangs below a box that can hold it', () => {
    for (const [name, w, h] of GLASS) {
      const L = layout(w, h, 3);
      for (let before = 0; before <= L.yMax; before += 5) {
        const b = EXP.unknownBox(L, before);
        assert.ok(b.top >= L.chart.y - 1e-6 && b.h >= -1e-6 && b.h <= 22 + 1e-6, `${name} at ${before}%: the box stays in the chart`);
        assert.equal(b.markTop, b.top, 'the "?" starts at the top of its box');
        assert.ok(b.markH >= 16, 'tall enough to hold the 13 pt glyph');
        if (b.h >= 16) assert.equal(b.markH, b.h, `${name} at ${before}%: the "?" has exactly its box's height, so it is centered on it`);
        // before the fix the "?" was always 22 pt from the same top
        assert.ok(b.markTop + b.markH <= b.top + Math.max(b.h, 16) + 1e-6);
      }
      assert.equal(EXP.unknownBox(L, 0).h, Math.min(22, L.chart.h), `${name}: a full box at the bottom of the scale`);
    }
    assert.equal((SCENE.match(/unknownBox\(L, /g) ?? []).length, 2, 'the box and the "?" read the same helper');
    assert.doesNotMatch(SCENE, /22 \* L\.ts/, 'no 22 pt "?" left');
    assert.doesNotMatch(SCENE, /yOf\(L, before\) - 22 \* k/, 'no second copy of the segment box math');
  });

  it('S-ART1-015: the key’s 100% line swatch shows the red strip the scale carries above that line', () => {
    const RED = 'rgba(255,107,94,0.55)';
    const sw = SCENE.slice(SCENE.indexOf("case 'line100':"));
    const block = sw.slice(0, sw.indexOf("case 'break':"));
    assert.ok(block.includes(RED), 'the swatch draws the strip');
    assert.ok(block.includes('INK.line100'), 'and still the dashed line');
    assert.equal(SCENE.split(RED).length - 1, 2, 'the same red on the rail and in its key swatch, nowhere else');
  });
});

/* ════════════════════════════════════════════════════════════════════════ */

describe('pass-1 redo SR1 · 2. Lesson 7, the stability drawing', () => {
  const key: string[] = SAFETY_LESSON_07.figure.key;
  const layout = (w: number, h: number) => STAB.stabLayout(w, KEYSTRIP.stageSplit(w, h, 1, key.length, key, STAB.NEED_H).scene.h, 1);
  const SCENE = code(`${SP}art/c_stability/scene.tsx`);
  const OUTSIDE: [number, number][] = [];
  for (const b of STAB_MODEL.B_STEPS as number[]) for (const x of STAB_MODEL.X_STEPS as number[]) if (STAB_ENGINE.staticStability(b, x, 'none').placement === 'outside') OUTSIDE.push([b, x]);

  it('there are OUTSIDE states to test (105 of them)', () => assert.equal(OUTSIDE.length, 105));

  for (const [name, w, h] of GLASS) {
    it(`S-ART1-002: ${name}: the projection line never crosses the words PIVOT EDGE, in every OUTSIDE state`, () => {
      const L = layout(w, h);
      const textW = STAB.PIVOT_TEXT.length * L.fs.axis * STAB.PIVOT_CHAR_EM;
      for (const [b, x] of OUTSIDE) {
        const at = `b ${b} x ${x}`;
        const lab = STAB.pivotLabel(L, b, x, STAB_MODEL.BODY.baseH);
        const line = STAB.px(L, x);
        const edge = STAB.px(L, b);
        assert.ok(line < lab.ink.x0 - 2 || line > lab.ink.x1 + 2, `${at}: the line at ${line.toFixed(1)} is inside the words ${lab.ink.x0.toFixed(1)}..${lab.ink.x1.toFixed(1)}`);
        assert.ok(edge <= lab.ink.x0 - 5 || edge >= lab.ink.x1 + 5, `${at}: the words sit on the edge mark or the pivot ring`);
        assert.ok(lab.ink.x0 >= 2 && lab.ink.x1 <= w - 2, `${at}: the words leave the glass`);
        assert.ok(lab.left <= lab.ink.x0 + 1e-6 && lab.left + lab.width >= lab.ink.x1 - 1e-6, `${at}: the text box holds the words`);
        assert.ok(Math.abs(lab.ink.x1 - lab.ink.x0 - textW) < 1e-6);
        const outerFree = line - edge >= 6 + textW + 3;
        assert.equal(lab.side, outerFree ? 'outer' : 'inner', `${at}: inner side exactly when the line would fall in the words`);
        if (lab.side === 'inner') {
          assert.ok(Math.abs(lab.ink.x1 - (edge - 6)) < 1e-6, `${at}: the words end 6 pt before the edge mark`);
          assert.ok(lab.top + lab.height <= L.floorY - STAB_MODEL.BODY.baseH * L.s - 1 + 1e-6, `${at}: the words clear the base plate`);
          // the stand's post is behind the words there in most states: a backing just wider than the words
          assert.equal(lab.backing, true, `${at}: a backing on the inner side`);
          assert.equal(lab.align, 'center');
          assert.ok(Math.abs(lab.left - (lab.ink.x0 - 2)) < 1e-6 && Math.abs(lab.left + lab.width - (lab.ink.x1 + 2)) < 1e-6, `${at}: the backing is the words + 2 pt each side`);
          assert.ok(lab.left + lab.width <= edge - 4 + 1e-6, `${at}: the backing stops before the edge mark`);
          assert.ok(line >= lab.left + lab.width + 4, `${at}: the backing never covers the projection line`);
        } else {
          assert.equal(lab.align, 'left');
          assert.equal(lab.backing, false, `${at}: no backing on the outer side (nothing is behind the words there)`);
          assert.ok(Math.abs(lab.ink.x0 - (edge + 6)) < 1e-6);
        }
      }
    });
  }

  it('S-ART1-002: a load hung on the other side mirrors the label', () => {
    const L = layout(353, 363);
    for (const [b, x] of OUTSIDE) {
      const r = STAB.pivotLabel(L, b, x, STAB_MODEL.BODY.baseH);
      const l = STAB.pivotLabel(L, b, -x, STAB_MODEL.BODY.baseH);
      assert.ok(Math.abs(l.ink.x0 - (2 * L.ox - r.ink.x1)) < 1e-6 && Math.abs(l.ink.x1 - (2 * L.ox - r.ink.x0)) < 1e-6, `b ${b} x ${x}`);
      assert.equal(l.side, r.side);
      assert.ok(Math.abs(l.left - (2 * L.ox - (r.left + r.width))) < 1e-6, `b ${b} x ${x}: the text box mirrors too`);
      if (r.side === 'outer') assert.deepEqual([r.align, l.align], ['left', 'right']);
    }
  });

  it('S-ART1-002: the drawing places the words with the helper, and the old fixed outer side is gone', () => {
    assert.match(SCENE, /const pivot = res\.ok && res\.placement === 'outside' \? pivotLabel\(L, res\.b, res\.x, BODY\.baseH\) : null;/);
    assert.match(SCENE, /left: pivot\.left, top: pivot\.top, width: pivot\.width, height: pivot\.height,/);
    assert.match(SCENE, /textAlign: pivot\.align/);
    assert.match(SCENE, /style=\{\[styles\.row, pivot\.backing \? styles\.backed : null, \{ left: pivot\.left/);
    assert.match(SCENE, /backed: \{ backgroundColor: INK\.glass \},/, 'the backing is the glass’s own color: it only hides what is behind the words');
    assert.doesNotMatch(SCENE, /\(res\.x >= 0 \? 6 : -66\)/);
    assert.equal(STAB.PIVOT_TEXT, 'PIVOT EDGE');
  });

  it('S-ART1-013: LEG BLOCKED sits over the circled foot, clear of the stand, the road case, the speaker and the plates', () => {
    // the scene the numbers below describe
    assert.match(SCENE, /<CaseSide L=\{L\} m=\{\{ x: 0\.0, y: 0, w: 0\.58, h: 0\.36 \}\} \/>/);
    assert.match(SCENE, /<Tripod L=\{L\} cx=\{-0\.3\} footL=\{-0\.57\} footR=\{-0\.03\} top=\{0\.82\} hub=\{0\.57\} \/>/);
    assert.match(SCENE, /<Circle cx=\{px\(L, -0\.03\)\} cy=\{py\(L, 0\)\} r=\{6 \* k\}/, 'the circled foot');
    const m = /leg_blocked: \{ tags: \[\{ text: 'LEG BLOCKED', x: (-?[\d.]+), y: (-?[\d.]+) \}\]/.exec(SCENE);
    assert.ok(m, 'the tag');
    const [tx, ty] = [Number(m![1]), Number(m![2])];
    assert.notDeepEqual([tx, ty], [0.62, 0.55], 'no longer on the far side of the road case');
    for (const [name, w, h] of GLASS) {
      const L = layout(w, h);
      const left = STAB.px(L, tx);
      const textW = 'LEG BLOCKED'.length * L.fs.axis * 0.5;
      const cy = STAB.py(L, ty);
      const HALF = 5; // the caps' ink, above and below the middle of the 12 pt box
      const foot = STAB.px(L, -0.03);
      assert.ok(foot >= left && foot <= left + textW * 0.4, `${name}: the circled foot (${foot.toFixed(1)}) is under the word LEG (${left.toFixed(1)}..${(left + textW * 0.4).toFixed(1)})`);
      // the hub collar and its knob reach 6.2 pt right of the pole
      assert.ok(left >= STAB.px(L, -0.3) + 6.2 + 1.5, `${name}: clear of the hub and its knob`);
      // the road case's top, and its corner balls (0.2 of their radius above it)
      const caseTop = STAB.py(L, 0.36) - 0.2 * Math.max(2, 0.04 * L.s);
      assert.ok(cy + HALF <= caseTop - 3, `${name}: ${(caseTop - cy - HALF).toFixed(1)} pt above the road case`);
      // the speaker's underside (the tag starts under its right corner)
      assert.ok(cy - HALF >= STAB.py(L, 0.82) + 6, `${name}: under the speaker with room`);
      const P = STAB.plateRects(L, 'SCENE · LEG BLOCKED', 'HOLD · PENDING QUALIFIED CORRECTION');
      assert.ok(cy - 6 >= Math.max(P.plateL.y + P.plateL.h, P.plateR.y + P.plateR.h) + 2, `${name}: under the plates`);
      assert.ok(left + textW <= w - 4, `${name}: inside the glass`);
      assert.ok(left + textW <= STAB.px(L, 0.98) - 4, `${name}: inside the restricted-area outline`);
    }
  });

  it('S-ART1-020: the audience area is a strip at least 5 pt tall, sitting on the floor, under its own tag', () => {
    for (const [name, w, h] of GLASS) {
      const L = layout(w, h);
      const strip = STAB.audienceStripH(L);
      assert.ok(strip >= 5, `${name}: ${strip.toFixed(1)} pt`);
      assert.equal(strip, Math.max(5, 0.04 * L.s));
      // AUDIENCE AREA is drawn with its middle 0.2 m above the floor
      assert.ok(0.2 * L.s - 5 >= strip + 1, `${name}: the tag’s letters stay above the strip`);
    }
    const short = layout(353, 248);
    assert.ok(0.04 * short.s < 3, 'on short glass 0.04 m is under 3 pt: the floor of 5 pt is what shows');
    assert.match(SCENE, /<Rect x=\{px\(L, 0\.2\)\} y=\{L\.floorY - audienceStripH\(L\)\} width=\{0\.82 \* L\.s\} height=\{audienceStripH\(L\)\}/);
    assert.match(SCENE, /public: \{ tags: \[\{ text: 'AUDIENCE AREA', x: 0\.25, y: 0\.2 \}\]/);
  });
});

/* ════════════════════════════════════════════════════════════════════════ */

type Label = { x: number; y: number; text: string; w?: number; fs?: number; align?: 'left' | 'center' | 'right' };
type Shape = { kind: string; d?: string; obj?: string; x?: number; y?: number; w?: number; h?: number };
type Env = { id: string; objects: { id: string; at: { x: number; y: number } }[] };

describe('pass-1 redo SR1 · 3. the Safety Inspector plans', () => {
  const ENVS = ENVIRONMENTS as Env[];
  /** Figure scale at 320 / 360 / 375 / 430 wide (design width 360). */
  const KS: readonly (readonly [string, number])[] = [['320', 0.79], ['360', 0.91], ['375', 0.95], ['430', 1.1]];
  const BADGE_HALF = 13; // a 26 pt badge, in screen points at every scale (art/d_scene/spots.ts BADGE)
  /** The letters' box on screen, as pages/DecisionCards FigLabels lays a label out. */
  const ink = (l: Label, k: number) => {
    const fs = Math.max(9, (l.fs ?? 10) * k);
    // The plan words print in the label face (pages/DecisionCards FACE.label = Oswald Medium, letterSpacing 0.4):
    // their width is the font's own advances, not this test's guess (pass 2 again, X2-010).
    const tw = oswaldWidth(l.text, fs, 0.4);
    const a = l.align ?? 'left';
    const x0 = a === 'left' ? l.x * k : a === 'right' ? l.x * k - tw : l.x * k - tw / 2;
    return { x0, x1: x0 + tw, y0: l.y * k, y1: l.y * k + fs * 1.22 };
  };
  const SCENE = code(`${SP}art/d_scene/scene.tsx`);

  it('the badge size this test assumes is the real one', () => {
    assert.match(read(`${SP}art/d_scene/spots.ts`), /export const BADGE = 26;/);
  });

  // Owner question A6 (HOLD): on a 320-wide phone the worship plan's badges
  // A, H and I crowd the storage corner, and badge I covers the top edge of
  // the word STORAGE by under 1 pt. That known case is left for the owner.
  const A6 = new Set(['solo_sub', 'cable_pathway', 'dolly_stored']);
  const heldForOwner = (envId: string, k: number, objectId: string) => envId === 'worship' && k === 0.79 && A6.has(objectId);

  for (const e of ENVS) {
    it(`S-ART1-003 / -008 / S-TXT3-014: ${e.id}: no plan word is under a badge at 320, 360, 375 or 430 wide`, () => {
      for (const [wn, k] of KS) {
        for (const l of PLAN.SCENES[e.id].labels as Label[]) {
          const r = ink(l, k);
          for (const o of e.objects) {
            if (heldForOwner(e.id, k, o.id)) continue;
            const p = PLAN.objectPoint(o.at);
            const [bx, by] = [p.x * k, p.y * k];
            const apart = r.x0 >= bx + BADGE_HALF || r.x1 <= bx - BADGE_HALF || r.y0 >= by + BADGE_HALF || r.y1 <= by - BADGE_HALF;
            assert.ok(apart, `${e.id} at ${wn}: "${l.text}" is under the badge of ${o.id}`);
          }
        }
      }
    });
  }

  it('the A6 exclusion is still needed, and only for STORAGE under badge I (remove it when the owner has ruled)', () => {
    const worship = ENVS.find((e) => e.id === 'worship')!;
    const hits: string[] = [];
    for (const l of PLAN.SCENES.worship.labels as Label[]) {
      const r = ink(l, 0.79);
      for (const o of worship.objects) {
        const p = PLAN.objectPoint(o.at);
        const [bx, by] = [p.x * 0.79, p.y * 0.79];
        if (!(r.x0 >= bx + BADGE_HALF || r.x1 <= bx - BADGE_HALF || r.y0 >= by + BADGE_HALF || r.y1 <= by - BADGE_HALF)) hits.push(`${l.text}/${o.id}`);
      }
    }
    assert.deepEqual(hits, ['STORAGE/dolly_stored']);
  });

  it('S-ART1-003: the word EXIT ends just inside its door, right under it, in the four plans with an exit in the right wall', () => {
    for (const id of ['studio', 'theater', 'worship', 'corporate']) {
      const sc = PLAN.SCENES[id] as { shapes: Shape[]; labels: Label[] };
      const door = /^M346 (\d+) V(\d+)$/.exec(sc.shapes.find((s) => s.kind === 'line' && s.obj === 'exit')!.d!);
      assert.ok(door, `${id}: an exit door in the right wall`);
      const exits = sc.labels.filter((l) => l.text === 'EXIT');
      assert.equal(exits.length, 1, id);
      const l = exits[0];
      assert.equal(l.align, 'right', `${id}: right-aligned`);
      assert.equal(l.x, 340, `${id}: ends 6 units inside the door at x 346`);
      const under = l.y - Number(door![2]);
      assert.ok(under >= 2 && under <= 12, `${id}: ${under} units under the door`);
      for (const [wn, k] of KS) {
        const r = ink(l, k);
        assert.ok(r.x0 >= 300 * k, `${id} at ${wn}: the word is at the door, not out in the room`);
        assert.ok(r.x1 <= 346 * k, `${id} at ${wn}: inside the wall`);
      }
    }
    // corporate: the drape hangs to y 118 just in front of the door; the word starts under it
    const drape = /^M336 (\d+) V(\d+)$/.exec((PLAN.SCENES.corporate.shapes as Shape[]).find((s) => s.obj === 'drape')!.d!);
    assert.ok((PLAN.SCENES.corporate.labels as Label[]).find((l) => l.text === 'EXIT')!.y >= Number(drape![2]) + 2);
  });

  it('S-ART1-008: STAGE DOOR, RAMP and REST AREA stay inside the walls after the move', () => {
    const moved: [string, string][] = [['touring', 'STAGE DOOR'], ['touring', 'RAMP'], ['festival', 'REST AREA']];
    for (const [id, text] of moved) {
      const l = (PLAN.SCENES[id].labels as Label[]).find((x) => x.text === text)!;
      for (const [wn, k] of KS) {
        const r = ink(l, k);
        assert.ok(r.x0 >= 14 * k && r.x1 <= 346 * k && r.y1 <= 256 * k, `${id} at ${wn}: "${text}" inside the walls`);
      }
    }
    // STAGE DOOR is still the word next to the stage door (left wall, x 14)
    const sd = (PLAN.SCENES.touring.labels as Label[]).find((x) => x.text === 'STAGE DOOR')!;
    assert.equal(sd.x, 18);
    const door = /^M14 (\d+) V(\d+)$/.exec((PLAN.SCENES.touring.shapes as Shape[]).find((s) => s.obj === 'exit')!.d!);
    assert.ok(sd.y >= Number(door![2]) && sd.y - Number(door![2]) <= 24, 'under the door, within 24 units');
    // REST AREA still starts over the rest area it names
    const rest = (PLAN.SCENES.festival.shapes as Shape[]).find((s) => s.obj === 'rest')!;
    const ra = (PLAN.SCENES.festival.labels as Label[]).find((x) => x.text === 'REST AREA')!;
    assert.ok(ra.x >= rest.x! && ra.x <= rest.x! + rest.w! && ra.y < rest.y!, 'over the rest area');
  });

  it('S-ART1-009: the key shows the three badge looks, the two blue ones in the list’s own status words', () => {
    assert.equal(INSPECT.STATUS_WORDS.inspected, 'Inspected');
    assert.equal(INSPECT.STATUS_WORDS.recorded, 'Action chosen');
    assert.match(SCENE, /const KEY_INSPECTED = STATUS_WORDS\.inspected;/);
    assert.match(SCENE, /const KEY_RECORDED = STATUS_WORDS\.recorded;/);
    assert.match(SCENE, /keyItems=\{\[\.\.\.env\.figure\.key, KEY_LETTER, KEY_INSPECTED, KEY_RECORDED, \.\.\.\(mode === 'guided' \? \[KEY_MARKED\] : \[\]\)\]\}/);
    // one swatch per key line, in the same order: the site's lines, then the three looks, then "!" (guided)
    assert.match(
      SCENE,
      /swatches=\{\[\s*\.\.\.keySwatches\(env\.id, env\.figure\.key\.length\),\s*badgeSwatch\('unseen'\),\s*badgeSwatch\('inspected'\),\s*badgeSwatch\('recorded'\),\s*\.\.\.\(mode === 'guided' \? \[\{ kind: 'chip' as const, text: '!'/,
    );
    assert.match(SCENE, /const badgeSwatch = \(st: ObjectStatus\) => \(\{ kind: 'box' as const, fill: BADGE_LOOK\[st\]\.bg, stroke: BADGE_LOOK\[st\]\.border, text: 'A', textColor: BADGE_LOOK\[st\]\.text \}\);/);
    assert.match(SCENE, /borderColor: open \? '#ffc64d' : look\.border,\s*backgroundColor: look\.bg,/, 'the badges on the plan use the same looks');
  });

  it('S-ART1-012: the cord (three bends) is drawn by its own case, before the straight-line early return', () => {
    const cords = Object.values(PLAN.SCENES as Record<string, { shapes: Shape[] }>).flatMap((s) => s.shapes.filter((x) => x.kind === 'line' && x.obj === 'cord'));
    assert.equal(cords.length, 3, 'three cords in the plans (home studio: one for each strip, 2026-12-20)');
    // scene.tsx `ends` reads one straight run only
    assert.match(SCENE, /const m = \/\^M\\s\*\(\[\\d\.\]\+\)\\s\+\(\[\\d\.\]\+\)\\s\*\(\[VH\]\)\\s\*\(\[\\d\.\]\+\)\$\/\.exec\(d\.trim\(\)\);/);
    assert.equal(/^M\s*([\d.]+)\s+([\d.]+)\s*([VH])\s*([\d.]+)$/.test(cords[1].d!.trim()), false, 'the cord bends, so `ends` returns null for it');
    const view = SCENE.slice(SCENE.indexOf('function LineView('), SCENE.indexOf('function ShapeView('));
    const cordAt = view.indexOf("if (s.obj === 'cord') {");
    const earlyAt = view.indexOf('if (!e || !s.obj) return plain;');
    assert.ok(cordAt > 0 && earlyAt > 0 && cordAt < earlyAt, 'the cord is drawn before the early return');
    assert.doesNotMatch(view, /case 'cord':/, 'the unreachable case is gone');
    assert.match(view.slice(cordAt, earlyAt), /strokeWidth=\{s\.width \+ 0\.6\} color="#3a1a06"/, 'jacket edge');
  });
});

/* ════════════════════════════════════════════════════════════════════════ */

describe('pass-1 redo SR1 · 4. Lesson 15, the workflow drawing', () => {
  type Chip = { x: number; y: number; w: number; text: string };
  const chips = [...(WF.STATUS_CHIPS as Chip[]), ...(WF.DECISION_CHIPS as Chip[])];
  const chip = (t: string) => chips.find((c) => c.text === t)!;
  /** Widths the art reader measured from the label face at 9 pt (PASS1B_S-ART1-016). */
  const MEASURED_9PT = { 'PENDING QUALIFIED CONFIRMATION': 136.7, '8 · SIMULATED STATE': 80.7 } as const;
  const K320 = 0.79;

  it('S-ART1-016: PENDING QUALIFIED CONFIRMATION fits inside its chip at 320 wide (9 pt floor)', () => {
    const c = chip('PENDING QUALIFIED CONFIRMATION');
    assert.equal(c.w, 176);
    assert.ok(170 * K320 < MEASURED_9PT[c.text as 'PENDING QUALIFIED CONFIRMATION'], 'the old 170 chip was narrower than its words');
    assert.ok(c.w * K320 - MEASURED_9PT[c.text as 'PENDING QUALIFIED CONFIRMATION'] >= 2, 'now there is room on both sides');
  });

  it('S-ART1-016: the chips keep their gaps, stay on the card and clear the stop symbol', () => {
    const rows = new Map<number, Chip[]>();
    for (const c of chips) rows.set(c.y, [...(rows.get(c.y) ?? []), c]);
    for (const row of rows.values()) {
      const sorted = [...row].sort((a, b) => a.x - b.x);
      for (let i = 1; i < sorted.length; i++) assert.ok(sorted[i].x - (sorted[i - 1].x + sorted[i - 1].w) >= 6, `"${sorted[i - 1].text}" and "${sorted[i].text}" 6 units apart`);
      const last = sorted[sorted.length - 1];
      assert.ok(last.x + last.w <= WF.CARD.x + WF.CARD.w - 8, `"${last.text}" inside the card`);
    }
    const addressed = chip('ADDRESSED');
    assert.equal(addressed.x, 254);
    assert.ok(addressed.y + WF.CHIP_HEIGHT <= WF.STOP.cy - WF.STOP.r - 2 - 3, 'above the stop symbol and its glow');
    // each chip's words are centered on it
    for (const c of chips) {
      const l = (WF.LABELS as Label[]).find((x) => x.text === c.text)!;
      assert.equal(l.x, c.x + c.w / 2, c.text);
      assert.equal(l.align, 'center');
    }
  });

  it('S-ART1-016: a one-line step title has 5 pt to spare at 320 wide, not 2', () => {
    const titles = (WF.LABELS as Label[]).filter((l) => /^\d · /.test(l.text));
    assert.equal(titles.length, 9);
    for (const l of titles) assert.equal(l.w, WF.STEP_SIZE.w - 4, l.text);
    // FigLabels: at the 9 pt floor a 10 pt label's box is w × 9 / 10 wide at any k under 0.9
    const box = (WF.STEP_SIZE.w - 4) * 0.9;
    assert.ok(box - MEASURED_9PT['8 · SIMULATED STATE'] >= 5, `${(box - MEASURED_9PT['8 · SIMULATED STATE']).toFixed(1)} pt to spare`);
    assert.ok((WF.STEP_SIZE.w - 8) * 0.9 - MEASURED_9PT['8 · SIMULATED STATE'] < 2.5, 'the old box left about 2 pt');
  });
});
