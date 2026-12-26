/**
 * Pass-1 redo, fixer GR1 (2026-12-14) — Grounding & Electrical lab, art A:
 * the circuit loop (Lesson 1), the fault paths (Lesson 4), the balanced line
 * (Lesson 6), shields and phantom power (Lesson 7) and the ground loop
 * (Lesson 8).
 *
 * Every layout here is a pure function, so each fix is pinned by NUMBERS at
 * the glass a 360 x 800, a 375 x 812 and a 430 x 932 phone gives the lesson
 * (the rack's own height rule, the scene's own split and fit), with the words
 * measured from the real font files (advance widths, no kerning: the real
 * line is never wider; cap height for where the ink sits). A scene's wiring is
 * pinned by a source ratchet. A 320 x 568 phone is a short window: its open
 * findings (G-ART1-016 … -020) are owner decisions and are NOT pinned here;
 * only "no worse than before" is.
 *
 *   G-CODE-006   balanced: UNBALANCED noise is "on the line", never "both";
 *   G-ART1-001   balanced: the XLR head stays on the glass (two lines);
 *   G-ART1-006   balanced: "V+ − V−" sits under the output wire, not on it;
 *   G-ART1-007   balanced: the noise bolts end above the SHIELD word;
 *   G-ART1-008   balanced: the width guess is tight and still on the safe side;
 *   G-ART1-010   balanced: the three panel titles wear a dark backing;
 *   G-ART1-011   balanced: every pin number is on the insert, off its pin and
 *                off the shell; no pin moved;
 *   G-ART1-002   fault paths: the STOP WORK plate carries the chassis words;
 *   G-ART1-005   fault paths: LOAD sits beside the load, off the neutral wire;
 *   G-ART1-009   fault paths: SIGNAL REF sits inside the chassis box;
 *   G-ART1-003   circuit: the ammeter's digits are never under 9 pt and are
 *                drawn on a 360 pt wide phone;
 *   G-ART1-015   circuit: a KEY line too long for a 320 pt wide phone takes a
 *                second row; nothing changes from 330 pt up;
 *   G-ART1-004   shields: "+48 V" and MATCHED clear the feed's wires;
 *   G-ART1-012   ground loop: SIGNAL PAIR ends before the isolator.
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

const G = '../src/screens/lab/grounding/';
const GP = 'src/screens/lab/grounding/';
const CIR = await import(`${G}art/circuit/geometry.ts`);
const FLT = await import(`${G}art/faultPaths/geometry.ts`);
const FLT_M = await import(`${G}art/faultPaths/model.ts`);
const BAL = await import(`${G}art/balanced/geometry.ts`);
const BAL_M = await import(`${G}art/balanced/model.ts`);
const SHD = await import(`${G}art/shields/geometry.ts`);
const SHD_M = await import(`${G}art/shields/model.ts`);
const LOOP = await import(`${G}art/groundLoop/geometry.ts`);
const LOOP_M = await import(`${G}art/groundLoop/model.ts`);
const KEYA = await import(`${G}art/keyStripA/geometry.ts`);
const FITB = await import(`${G}art/sharedB/fit.ts`);
// Owner answer A7 (2026-12-15): the Grounding scenes lay their KEY out from the font's own line widths.
const { keyLineW } = await import(`${G}art/sharedB/textWidth.ts`);
const { LESSON_01 } = await import(`${G}data/lesson01.ts`);
const { LESSON_04 } = await import(`${G}data/lesson04.ts`);
const { LESSON_06 } = await import(`${G}data/lesson06.ts`);
const { LESSON_07 } = await import(`${G}data/lesson07.ts`);
const { LESSON_08 } = await import(`${G}data/lesson08.ts`);
const { evaluateFaultScenario } = await import(`${G}engine/evaluateFaultScenario.ts`);

/* ── the real fonts: advance widths (cmap 4 / 12 + hmtx) and where the ink of
      a CAPITAL sits in a scene label ─────────────────────────────────────── */

type Font = {
  width: (text: string, fs: number, spacing?: number) => number;
  /** The top and bottom of capitals / digits (pt) for a scene label drawn at
   *  `y`: every scene's Lbl puts its line box at y − 0.72 fs, 1.35 fs tall,
   *  and the text engine centers the font's own ascent + descent in it. */
  ink: (y: number, fs: number) => [number, number];
};
function font(rel: string): Font {
  const b = readFileSync(join(ROOT, 'node_modules/@expo-google-fonts', rel));
  const t: Record<string, number> = {};
  for (let i = 0, n = b.readUInt16BE(4); i < n; i++) t[b.toString('latin1', 12 + i * 16, 16 + i * 16)] = b.readUInt32BE(20 + i * 16);
  const upm = b.readUInt16BE(t.head + 18);
  const nH = b.readUInt16BE(t.hhea + 34);
  const asc = b.readInt16BE(t.hhea + 4) / upm;
  const desc = -b.readInt16BE(t.hhea + 6) / upm;
  const cap = b.readUInt16BE(t['OS/2']) >= 2 ? b.readInt16BE(t['OS/2'] + 88) / upm : 0.7;
  const adv = (g: number) => b.readUInt16BE(t.hmtx + Math.min(g, nH - 1) * 4);
  const c = t.cmap;
  let sub = -1;
  let fmt = 0;
  for (let i = 0, n = b.readUInt16BE(c + 2); i < n; i++) {
    const plat = b.readUInt16BE(c + 4 + i * 8);
    const enc = b.readUInt16BE(c + 6 + i * 8);
    const off = c + b.readUInt32BE(c + 8 + i * 8);
    const f = b.readUInt16BE(off);
    if (!((plat === 3 && (enc === 1 || enc === 10)) || plat === 0)) continue;
    if (f === 12 || (f === 4 && fmt !== 12)) {
      sub = off;
      fmt = f;
    }
  }
  assert.ok(sub > 0, `${rel}: a Unicode cmap`);
  const gid = (cp: number): number => {
    if (fmt === 12) {
      for (let i = 0, n = b.readUInt32BE(sub + 12); i < n; i++) {
        const o = sub + 16 + i * 12;
        if (cp >= b.readUInt32BE(o) && cp <= b.readUInt32BE(o + 4)) return b.readUInt32BE(o + 8) + (cp - b.readUInt32BE(o));
      }
      return 0;
    }
    const segX2 = b.readUInt16BE(sub + 6);
    const endO = sub + 14;
    const startO = endO + segX2 + 2;
    const deltaO = startO + segX2;
    const rangeO = deltaO + segX2;
    for (let i = 0; i < segX2; i += 2) {
      if (cp > b.readUInt16BE(endO + i)) continue;
      const start = b.readUInt16BE(startO + i);
      if (cp < start) return 0;
      const delta = b.readInt16BE(deltaO + i);
      const ro = b.readUInt16BE(rangeO + i);
      if (ro === 0) return (cp + delta) & 0xffff;
      const g = b.readUInt16BE(rangeO + i + ro + (cp - start) * 2);
      return g === 0 ? 0 : (g + delta) & 0xffff;
    }
    return 0;
  };
  return {
    width: (text, fs, spacing = 0) => {
      let w = 0;
      for (const ch of text) {
        const g = gid(ch.codePointAt(0) ?? 0);
        assert.ok(g > 0, `${rel}: no glyph for “${ch}”`);
        w += (adv(g) / upm) * fs + spacing;
      }
      return w;
    },
    ink: (y, fs) => {
      const base = y - 0.72 * fs + ((1.35 - (asc + desc)) / 2 + asc) * fs;
      return [base - cap * fs, base];
    },
  };
}
const OSWALD = font('oswald/500Medium/Oswald_500Medium.ttf');
const BARLOW = font('barlow/500Medium/Barlow_500Medium.ttf');
const MONO = font('share-tech-mono/400Regular/ShareTechMono_400Regular.ttf');

/** A paragraph's lines in a box `w` wide (greedy, word by word; a no-break space joins two words). */
function wrap(f: Font, text: string, fs: number, w: number, spacing = 0): string[] {
  const out: string[] = [];
  let cur = '';
  for (const word of text.split(' ')) {
    const next = cur ? `${cur} ${word}` : word;
    if (cur && f.width(next, fs, spacing) > w) {
      out.push(cur);
      cur = word;
    } else cur = next;
  }
  if (cur) out.push(cur);
  return out;
}

/* ── the glass a phone gives a lesson (RackUnit's phone rule: size L, 250 pt;
      a lesson's own taller glass from 760 pt of window height; one size down
      under 700 pt; never more than the window less 350 pt; the glass is the
      window less 22 pt wide and 2 pt less tall) ──────────────────────────── */

type Phone = { name: string; w: number; h: number };
const PHONES: readonly Phone[] = [
  { name: '360 x 800', w: 360, h: 800 },
  { name: '375 x 812', w: 375, h: 812 },
  { name: '430 x 932', w: 430, h: 932 },
];
const SHORT: Phone = { name: '320 x 568', w: 320, h: 568 };
function glass(p: Phone, lo: number, hi: number, share: number): { w: number; h: number } {
  const asked = p.h >= 760 ? Math.max(lo, Math.min(hi, Math.round(p.h * share))) : undefined;
  const base = p.h < 700 ? 200 : asked ? Math.max(250, asked) : 250;
  return { w: p.w - 22, h: Math.min(base, Math.max(100, p.h - 350)) - 2 };
}

type Fit = { s: number; ox: number; oy: number };
type View = { fit: Fit; gw: number; X: (x: number) => number; Y: (y: number) => number };
const view = (fit: Fit, gw: number): View => ({ fit, gw, X: (x) => fit.ox + x * fit.s, Y: (y) => fit.oy + y * fit.s });

/** Lesson 6 (pages/Lesson06Page glassHeight: 290 … 370, 43 %). */
function balancedView(p: Phone): View {
  const g = glass(p, 290, 370, 0.43);
  const key = LESSON_06.figure.key as readonly string[];
  const sp = KEYA.stageSplit(g.w, g.h, 1, key.length, key, Math.round(BAL.BOX.h * 0.7), keyLineW);
  return view(BAL.fitBox({ x: 0, y: 0, w: g.w, h: sp.scene.h }, 5), g.w);
}
/** Lesson 4 (290 … 370, 43 %). */
function faultView(p: Phone): View {
  const g = glass(p, 290, 370, 0.43);
  const key = LESSON_04.figure.key as readonly string[];
  const sp = KEYA.stageSplit(g.w, g.h, 1, key.length, key, Math.round(FLT.BOX.h * 0.75), keyLineW);
  return view(FLT.fitBox({ x: 0, y: 0, w: g.w, h: sp.scene.h }, 5), g.w);
}
/** Lesson 1 (290 … 360, 42 %). */
function circuitView(p: Phone): View & { g: { w: number; h: number } } {
  const g = glass(p, 290, 360, 0.42);
  const st = CIR.stageLayout(g.w, g.h, 1, LESSON_01.figure.key);
  return { ...view(CIR.fitBox({ x: 0, y: 0, w: g.w, h: st.scene.h }, 6), g.w), g };
}
/** Lesson 7 (290 … 360, 42 %). */
function shieldsView(p: Phone): View {
  const g = glass(p, 290, 360, 0.42);
  const sp = FITB.splitStageFont(g.w, g.h, 1, SHD_M.KEY_SYMBOLS.length, LESSON_07.figure.key, Math.round(SHD.BOX.h * 0.75));
  return view(FITB.fitBox(SHD.BOX, { x: 0, y: 0, w: g.w, h: sp.scene.h }, 6), g.w);
}
/** Lesson 8 (290 … 360, 42 %). */
function loopView(p: Phone): View {
  const g = glass(p, 290, 360, 0.42);
  const sp = FITB.splitStageFont(g.w, g.h, 1, LOOP_M.KEY_SYMBOLS.length, LESSON_08.figure.key, 183);
  return view(FITB.fitBox(LOOP.BOX, { x: 0, y: 0, w: g.w, h: sp.scene.h }, 6), g.w);
}

const BAL_SCENE = `${GP}art/balanced/scene.tsx`;
const FLT_SCENE = `${GP}art/faultPaths/scene.tsx`;
const CIR_SCENE = `${GP}art/circuit/scene.tsx`;
const SHD_SCENE = `${GP}art/shields/scene.tsx`;
const LOOP_SCENE = `${GP}art/groundLoop/scene.tsx`;

describe('the glass model matches the sizes the fixes were measured at', () => {
  it('a 375 x 812 phone draws Lessons 1, 4, 6, 7 and 8 at the measured scales', () => {
    const p = PHONES[1];
    const near = (got: number, want: number, what: string) => assert.ok(Math.abs(got - want) < 0.002, `${what}: scale ${got.toFixed(4)}, measured ${want}`);
    near(circuitView(p).fit.s, 1.003, 'Lesson 1');
    near(faultView(p).fit.s, 1.009, 'Lesson 4');
    near(balancedView(p).fit.s, 1.009, 'Lesson 6');
    near(shieldsView(p).fit.s, 0.935, 'Lesson 7');
    near(loopView(p).fit.s, 1.003, 'Lesson 8');
  });
});

/* ════════════════════════════ Lesson 6 · balanced ════════════════════════ */

describe('G-CODE-006: an unbalanced line’s noise is never said to be on both legs', () => {
  const noiseCell = (source: string) => {
    const t = BAL_M.tracesFor(40, 0, source);
    const cell = (BAL_M.balancedReadouts(40, 0, source, t) as { k: string; v: string; vA11y?: string; caption?: string }[]).find((c) => c.k === 'NOISE');
    assert.ok(cell, `${source}: a NOISE readout`);
    return cell;
  };
  it('UNBALANCED: the caption is “on the line” and the spoken words name the one signal conductor', () => {
    const c = noiseCell('unbalanced');
    assert.equal(c.caption, 'on the line');
    assert.equal(c.vA11y, 'Noise 40 percent on the signal conductor');
    assert.doesNotMatch(`${c.caption} ${c.vA11y}`, /both|legs|conductors/i);
    assert.equal(c.v, '40 %');
  });
  it('DIFFERENTIAL and IMPEDANCE-BALANCED keep “on both legs” (two conductors really carry it)', () => {
    for (const s of ['differential', 'impedance_balanced']) {
      const c = noiseCell(s);
      assert.equal(c.caption, 'on both legs', s);
      assert.equal(c.vA11y, 'Noise 40 percent, the same on both conductors', s);
    }
  });
});

describe('G-ART1-007: the noise bolts end above the SHIELD word', () => {
  /** A bolt is the scene's path `l3 5 l-4 4 l3 5 l-4 4 l2 5` from NOISE_AT: 23 DU tall. */
  const BOLT_H = 23;
  it('the scene still draws that 23 DU bolt from NOISE_AT', () => {
    const src = code(BAL_SCENE);
    assert.ok(src.includes('M${n.x + dx} ${n.y} l3 5 l-4 4 l3 5 l-4 4 l2 5'), 'the bolt path');
    assert.equal(5 + 4 + 5 + 4 + 5, BOLT_H);
  });
  for (const p of PHONES) {
    it(`${p.name}: T · R · S, the noise label, the bolts and SHIELD each keep 1.5 pt of air`, () => {
      const v = balancedView(p);
      const trs = OSWALD.ink(v.Y(BAL.LABEL_AT.tip.y), 9);
      const label = OSWALD.ink(v.Y(BAL.LABEL_AT.noise.y), 9.5);
      const bolts = [v.Y(BAL.NOISE_AT.y), v.Y(BAL.NOISE_AT.y + BOLT_H)];
      const shield = OSWALD.ink(v.Y(BAL.LABEL_AT.shield.y), 9);
      assert.ok(label[0] - trs[1] >= 1.5, `noise label under T · R · S: ${(label[0] - trs[1]).toFixed(2)} pt`);
      assert.ok(bolts[0] - label[1] >= 1.5, `bolts under their label: ${(bolts[0] - label[1]).toFixed(2)} pt`);
      assert.ok(shield[0] - bolts[1] >= 1.5, `SHIELD under the bolts: ${(shield[0] - bolts[1]).toFixed(2)} pt`);
      assert.ok(shield[1] < v.Y(BAL.CABLE.y), 'SHIELD stays above the cable');
    });
  }
  it(`${SHORT.name} (short window, G-ART1-019 open): the bolts no longer run through SHIELD`, () => {
    const v = balancedView(SHORT);
    const shield = OSWALD.ink(v.Y(BAL.LABEL_AT.shield.y), 9);
    assert.ok(v.Y(BAL.NOISE_AT.y + BOLT_H) <= shield[0], 'the bolts end at or above the SHIELD letters');
    // Before (NOISE_AT.y 132) they ended 6 pt inside the word.
    assert.ok(v.Y(132 + BOLT_H) > shield[0] + 5);
  });
});

describe('G-ART1-006: “V+ − V−” sits under the receiver’s output wire', () => {
  it('the scene draws it in the mono face at LABEL_AT.receiverSub', () => {
    assert.match(code(BAL_SCENE), /LABEL_AT\.receiverSub\)\.y\} fs=\{fs\} color=\{INK\.dim\} face="mono"/);
  });
  for (const p of PHONES) {
    it(`${p.name}: 6 pt under the wire and 6 pt above the OUT panel`, () => {
      const v = balancedView(p);
      const ink = MONO.ink(v.Y(BAL.LABEL_AT.receiverSub.y), 9.5);
      const wire = v.Y(BAL.RX_OUT.y);
      assert.ok(ink[0] - wire >= 6, `under the output wire: ${(ink[0] - wire).toFixed(2)} pt`);
      assert.ok(v.Y(BAL.PANEL_OUT.y) - ink[1] >= 6, `above the OUT panel: ${(v.Y(BAL.PANEL_OUT.y) - ink[1]).toFixed(2)} pt`);
      // Before (RECEIVER.y + 22) the wire ran along the tops of the letters: under 1.5 pt between them.
      const old = MONO.ink(v.Y(BAL.RECEIVER.y + 22), 9.5);
      assert.ok(old[0] - (wire + 0.6 * v.fit.s) < 1.5, `the old spot left ${(old[0] - wire - 0.6 * v.fit.s).toFixed(2)} pt under the wire`);
    });
  }
});

describe('G-ART1-001: the XLR head stays on the glass', () => {
  const HEAD = 'XLR MALE · PIN SIDE';
  it('the scene gives the head the measured box and keeps PIN SIDE together', () => {
    const src = code(BAL_SCENE);
    assert.match(src, /LABEL_AT\.xlrHead\)\.y\} fs=\{fs\} color=\{INK\.print\} width=\{xlrHeadW\(fit\)\} wrap>/);
    assert.ok(src.includes("`XLR ${XLR_VIEW}`.replace('PIN SIDE', 'PIN\\u00a0SIDE')"), 'the no-break space');
    assert.equal(`XLR ${BAL_M.XLR_VIEW}`.replace('PIN SIDE', 'PIN SIDE'), HEAD);
    assert.ok(!src.includes('width={96 * fit.s + 16}'), 'the old fixed box is gone');
  });
  for (const p of [...PHONES, SHORT]) {
    it(`${p.name}: the box and every letter are on the glass, clear of the trace panels`, () => {
      const v = balancedView(p);
      const cx = v.X(BAL.XLR.cx);
      const box = BAL.xlrHeadW(v.fit);
      assert.ok(box <= 96 * v.fit.s + 16 + 1e-9, 'never wider than before');
      assert.ok(cx - box / 2 >= 2 - 1e-9, `box left ${(cx - box / 2).toFixed(2)}`);
      assert.ok(cx + box / 2 <= v.X(BAL.PANEL_VP.x) - 2 * v.fit.s + 1e-9, `box right ${(cx + box / 2).toFixed(2)} vs the panels at ${v.X(BAL.PANEL_VP.x).toFixed(2)}`);
      const lines = wrap(OSWALD, HEAD, 9.5, box, 0.5);
      assert.ok(lines.length <= 2, `${lines.length} lines`);
      for (const l of lines) {
        const w = OSWALD.width(l, 9.5, 0.5);
        assert.ok(w <= box, `“${l}” ${w.toFixed(1)} pt in ${box.toFixed(1)} pt`);
        assert.ok(cx - w / 2 >= 2, `“${l}” starts at ${(cx - w / 2).toFixed(1)} pt`);
      }
    });
  }
  it('360 and 375 wide: two lines, “XLR MALE ·” over “PIN SIDE”, ending above the TRS plug', () => {
    for (const p of PHONES.slice(0, 2)) {
      const v = balancedView(p);
      const box = BAL.xlrHeadW(v.fit);
      assert.deepEqual(wrap(OSWALD, HEAD, 9.5, box, 0.5), ['XLR MALE ·', 'PIN SIDE'], p.name);
      // The scene wraps on its width guess: it must call for two lines too.
      assert.ok(HEAD.length * (9.5 * 0.45 + 0.5) > box, `${p.name}: the scene's guess also wraps`);
      // Line 2 is one line box (1.35 fs) under line 1.
      const line2 = OSWALD.ink(v.Y(BAL.LABEL_AT.xlrHead.y) + 9.5 * 1.35, 9.5);
      assert.ok(v.Y(BAL.TRS.y) - line2[1] >= 4, `${p.name}: ${(v.Y(BAL.TRS.y) - line2[1]).toFixed(1)} pt above the TRS plug`);
      // Before: a 96 s + 16 box, centered on the face, started left of the glass.
      assert.ok(v.X(BAL.XLR.cx) - (96 * v.fit.s + 16) / 2 < 0, `${p.name}: the old box left the glass`);
    }
  });
  it('430 wide: still one line', () => {
    const v = balancedView(PHONES[2]);
    assert.equal(wrap(OSWALD, HEAD, 9.5, BAL.xlrHeadW(v.fit), 0.5).length, 1);
  });
});

describe('G-ART1-011: every pin number is on the insert, beside or above its own pin', () => {
  const pinAt = (pin: { x: number; y: number }, s: number) => {
    const c = BAL.xlrPin(pin.x, pin.y);
    return { x: (c.x - BAL.XLR.cx) * s, y: (c.y - BAL.XLR.cy) * s };
  };
  it('no pin moved (the pin POSITIONS are an open reviewer question)', () => {
    assert.deepEqual(BAL_M.XLR_PINS, [
      { pin: 1, x: 0.3, y: 0.42 },
      { pin: 2, x: 0.7, y: 0.42 },
      { pin: 3, x: 0.5, y: 0.76 },
    ]);
    assert.deepEqual({ ...BAL.XLR }, { cx: 34, cy: 32, r: 22 });
    assert.equal(BAL.XLR_PIN_R, 3.4);
  });
  it('the digit box the layout uses is the mono font’s own (advance 0.54 em, cap height 0.7 em)', () => {
    assert.ok(Math.abs(MONO.width('3', 100) / 100 - BAL.MONO_DIGIT.w) < 0.005);
    const ink = MONO.ink(0, 100);
    assert.ok(Math.abs((ink[1] - ink[0]) / 100 - BAL.MONO_DIGIT.h) < 0.005);
    // A label drawn at y has its digit's ink centered lblY em above y.
    assert.ok(Math.abs(-(ink[0] + ink[1]) / 2 / 100 - BAL.MONO_DIGIT.lblY) < 0.005);
  });
  for (const p of PHONES) {
    it(`${p.name}: each digit is inside the insert, 1.5 pt off its pin, clear of the other pins`, () => {
      const s = balancedView(p).fit.s;
      const fs = 9;
      const hw = (BAL.MONO_DIGIT.w * fs) / 2;
      const hh = (BAL.MONO_DIGIT.h * fs) / 2;
      const pr = BAL.XLR_PIN_R * s;
      const insert = (BAL.XLR.r - 4) * s;
      const nums = BAL.xlrPinNumbers(BAL_M.XLR_PINS, s, fs) as { pin: number; dx: number; dy: number }[];
      assert.deepEqual(nums.map((n) => n.pin), [1, 2, 3]);
      /** The gap between a digit's ink box and a pin's circle. */
      const gap = (n: { dx: number; dy: number }, c: { x: number; y: number }) => Math.hypot(Math.max(0, Math.abs(n.dx - c.x) - hw), Math.max(0, Math.abs(n.dy - c.y) - hh)) - pr;
      for (const n of nums) {
        const far = Math.hypot(Math.abs(n.dx) + hw, Math.abs(n.dy) + hh);
        assert.ok(far <= insert, `pin ${n.pin}: its farthest corner is ${far.toFixed(2)} pt out, the insert ends at ${insert.toFixed(2)} (never on the metal shell)`);
        for (const q of BAL_M.XLR_PINS as { pin: number; x: number; y: number }[]) {
          const g = gap(n, pinAt(q, s));
          if (q.pin === n.pin) assert.ok(g >= 1.5 - 1e-6 && g <= 3, `pin ${n.pin}: ${g.toFixed(2)} pt from its own pin`);
          else assert.ok(g >= 5, `pin ${n.pin}'s number is ${g.toFixed(2)} pt from pin ${q.pin}`);
        }
      }
      const [n1, n2, n3] = nums;
      const [p1, p2, p3] = (BAL_M.XLR_PINS as { x: number; y: number }[]).map((q) => pinAt(q, s));
      assert.ok(n1.dy < p1.y - pr && n2.dy < p2.y - pr, '1 and 2 read above their pins');
      assert.ok(Math.abs(n1.dx + n2.dx) < 1e-9 && Math.abs(n1.dy - n2.dy) < 1e-9, '1 and 2 mirror each other');
      assert.ok(Math.abs(n1.dx - p1.x) <= 4 && Math.abs(n2.dx - p2.x) <= 4, '1 and 2 stay over their own pins');
      assert.ok(n3.dx > p3.x + pr && Math.abs(n3.dy - p3.y) <= 2, '3 reads beside its pin');
    });
  }
  it(`${SHORT.name} (short window, G-ART1-019 open): the old under-the-pin spot is kept, unchanged`, () => {
    const s = balancedView(SHORT).fit.s;
    const nums = BAL.xlrPinNumbers(BAL_M.XLR_PINS, s, 9) as { pin: number; dx: number; dy: number }[];
    for (const [i, q] of (BAL_M.XLR_PINS as { x: number; y: number }[]).entries()) {
      const c = pinAt(q, s);
      assert.ok(Math.abs(nums[i].dx - c.x) < 1e-9, 'under its pin');
      // The old label y was the pin + (pin radius + 5) DU; its ink center is lblY em above that.
      assert.ok(Math.abs(nums[i].dy - (c.y + (BAL.XLR_PIN_R + 5) * s - BAL.MONO_DIGIT.lblY * 9)) < 1e-9);
    }
  });
  it('the scene draws the numbers from that layout', () => {
    const src = code(BAL_SCENE);
    assert.ok(src.includes('xlrPinNumbers(XLR_PINS, fit.s, 9 * ts).map('));
    assert.ok(src.includes('y={c.y + n.dy + MONO_DIGIT.lblY * 9 * ts}'));
    assert.ok(!src.includes('XLR_PIN_R + 5'), 'the old placement is no longer in the scene');
  });
});

describe('G-ART1-008: the width guess is tight, and never under the real width', () => {
  const guess = (t: string, fs: number) => t.length * (fs * 0.45 + 0.5);
  const FULL: Record<string, { vp: string; vm: string }> = {
    differential: { vp: 'V+ · XLR PIN 2 / TRS TIP · 0.5s + n', vm: 'V− · XLR PIN 3 / TRS RING · −0.5s + n' },
    impedance_balanced: { vp: 'V+ · XLR PIN 2 / TRS TIP · s + n', vm: 'V− · XLR PIN 3 / TRS RING · n (NO SIGNAL)' },
    unbalanced: { vp: 'SIGNAL CONDUCTOR · s + n', vm: '− INPUT · THE RETURN IN THE SHIELD (0)' },
  };
  const OUT = ['OUTPUT · s + n (DASHED: s ALONE)', 'OUTPUT = V+ − V− (DASHED: s ALONE)'];
  const OTHER = ['DIFFERENTIAL RECEIVER', 'n · NOISE ARRIVES', 'XLR MALE · PIN SIDE'];
  const titles = (source: string, extra: boolean) => ({ vp: FULL[source].vp + (extra ? ' + extra' : ''), vm: FULL[source].vm });
  it('the scene uses the 0.45 em guess (the 0.55 em one is gone) and still holds these words', () => {
    const src = code(BAL_SCENE);
    assert.ok(src.includes('text.length * (fs * 0.45 + 0.5)'));
    assert.ok(!src.includes('fs * 0.55 + 0.5'));
    for (const s of Object.keys(FULL)) for (const t of [FULL[s].vp, FULL[s].vm]) assert.ok(src.includes(`'${t}'`), t);
    for (const t of [...OUT, 'DIFFERENTIAL RECEIVER', 'n · NOISE ARRIVES']) assert.ok(src.includes(`'${t}'`), t);
  });
  it('for every label that uses it, the guess is at least the real printed width (Oswald, 0.5 pt spacing)', () => {
    const all = [...OUT, ...OTHER];
    for (const s of Object.keys(FULL)) for (const e of s === 'unbalanced' ? [false] : [false, true]) all.push(titles(s, e).vp, titles(s, e).vm);
    for (const t of all)
      for (const fs of [9, 9.5]) {
        const real = OSWALD.width(t, fs, 0.5);
        assert.ok(guess(t, fs) >= real, `“${t}” at ${fs} pt: guess ${guess(t, fs).toFixed(1)}, real ${real.toFixed(1)}`);
        assert.ok(guess(t, fs) <= real * 1.21, `“${t}” at ${fs} pt: the guess is within 21 % of the real width`);
      }
  });
  for (const p of PHONES) {
    it(`${p.name}: all three sources show their FULL titles, and each really fits its panel`, () => {
      const v = balancedView(p);
      const panelW = BAL.PANEL_VP.w * v.fit.s - 8;
      for (const s of Object.keys(FULL))
        for (const e of s === 'unbalanced' ? [false] : [false, true]) {
          const t = titles(s, e);
          for (const title of [t.vp, t.vm, OUT[s === 'unbalanced' ? 0 : 1]]) {
            assert.ok(guess(title, 9.5) <= panelW, `${s}${e ? ' + extra' : ''}: “${title}” is chosen (guess ${guess(title, 9.5).toFixed(1)} in ${panelW.toFixed(1)})`);
            assert.ok(OSWALD.width(title, 9.5, 0.5) <= panelW, `“${title}” fits`);
          }
        }
      const rxW = (BAL.PANEL_OUT.x + BAL.PANEL_OUT.w - BAL.LABEL_AT.receiver.x) * v.fit.s;
      assert.ok(guess('DIFFERENTIAL RECEIVER', 9.5) <= rxW && OSWALD.width('DIFFERENTIAL RECEIVER', 9.5, 0.5) <= rxW);
      const noiseW = 90 * v.fit.s + 10;
      assert.ok(guess('n · NOISE ARRIVES', 9.5) <= noiseW && OSWALD.width('n · NOISE ARRIVES', 9.5, 0.5) <= noiseW);
      // The TRS contacts keep their letters on a phone (the words need 1.25 x).
      assert.ok(guess('RING', 9) + guess('TIP', 9) > 2 * 16 * v.fit.s - 8);
    });
  }
  it('with the old guess a 360 or 375 wide phone fell back to the short titles for two sources', () => {
    const old = (t: string, fs: number) => t.length * (fs * 0.55 + 0.5);
    for (const p of PHONES.slice(0, 2)) {
      const panelW = BAL.PANEL_VP.w * balancedView(p).fit.s - 8;
      assert.ok(old(titles('differential', true).vp, 9.5) > panelW, p.name);
      assert.ok(old(titles('impedance_balanced', false).vm, 9.5) > panelW, p.name);
    }
  });
  it('TIP / RING / SLEEVE words appear only where TIP and RING keep 3 pt between them (for these two short words the guess runs 0.2 pt under the real width; the 8 pt of air covers it)', () => {
    assert.ok(code(BAL_SCENE).includes("labelW('RING', 9 * ts) + labelW('TIP', 9 * ts) <= 2 * 16 * fit.s - 8 * ts"));
    const first = (guess('RING', 9) + guess('TIP', 9) + 8) / 32;
    const between = 16 * first - (OSWALD.width('TIP', 9, 0.5) + OSWALD.width('RING', 9, 0.5)) / 2;
    assert.ok(between >= 3, `${between.toFixed(2)} pt between TIP and RING at ${first.toFixed(3)} x`);
  });
});

describe('G-ART1-010: the three panel titles wear a dark backing', () => {
  it('each title is a TitleLbl; its backing is as wide as the words, at most the panel', () => {
    const src = code(BAL_SCENE);
    for (const panel of ['PANEL_VP', 'PANEL_VM', 'PANEL_OUT']) assert.ok(src.includes(`<TitleLbl x={S(LABEL_AT.panelTitle(${panel})).x} y={S(LABEL_AT.panelTitle(${panel})).y} fs={fs}`), panel);
    assert.equal(src.split('<TitleLbl ').length - 1, 3);
    assert.ok(!/<Lbl x=\{S\(LABEL_AT\.panelTitle/.test(src), 'no title is a bare label any more');
    assert.match(src, /titleBack: \{ position: 'absolute', paddingHorizontal: 3, borderRadius: 3, backgroundColor: 'rgba\(11,12,15,0\.6\)' \}/);
    assert.match(src, /styles\.titleBack, \{ left: x - 3, top: y - fs \* 0\.72, maxWidth: width \+ 6 \}/);
    // The title keeps its 9 pt floor and its face.
    assert.match(src, /function TitleLbl[\s\S]{0,400}<Text allowFontScaling=\{false\} \{\.\.\.fitValue\(fs\)\} style=\{\{ color, fontFamily: fonts\.oswaldMedium, fontSize: fs, lineHeight: fs \* 1\.35, letterSpacing: 0\.5 \}\}>/);
  });
});

/* ══════════════════════════ Lesson 4 · fault paths ═══════════════════════ */

describe('G-ART1-005: LOAD sits beside the load, off the neutral wire', () => {
  it('the scene reads it right-aligned at LABEL_AT.load', () => {
    assert.match(code(FLT_SCENE), /LABEL_AT\.load\)\.y\} fs=\{small\} color=\{INK\.print\} align="right" width=\{50 \* fit\.s \+ 10\}>\s*LOAD/);
  });
  for (const p of PHONES) {
    it(`${p.name}: the word ends before the load and no wire is within 5 pt of it`, () => {
      const v = faultView(p);
      const right = v.X(FLT.LABEL_AT.load.x);
      const left = right - OSWALD.width('LOAD', 9.5, 0.5);
      const [top, bottom] = OSWALD.ink(v.Y(FLT.LABEL_AT.load.y), 9.5);
      assert.ok(v.X(FLT.LOAD.x) - right >= 3, `${(v.X(FLT.LOAD.x) - right).toFixed(1)} pt left of the load`);
      assert.ok(left >= v.X(FLT.DEVICE.x) + 5, 'inside the chassis');
      const segs: [{ x: number; y: number }, { x: number; y: number }][] = [];
      for (const w of [FLT.WIRES.L_IN, FLT.WIRES.N_IN] as { x: number; y: number }[][]) for (let i = 0; i + 1 < w.length; i++) segs.push([w[i], w[i + 1]]);
      for (const [a, b] of segs) {
        const x0 = v.X(Math.min(a.x, b.x));
        const x1 = v.X(Math.max(a.x, b.x));
        const y0 = v.Y(Math.min(a.y, b.y));
        const y1 = v.Y(Math.max(a.y, b.y));
        const dx = Math.max(0, x0 - right, left - x1);
        const dy = Math.max(0, y0 - bottom, top - y1);
        assert.ok(Math.hypot(dx, dy) >= 5, `a wire from (${a.x}, ${a.y}) to (${b.x}, ${b.y}) is ${Math.hypot(dx, dy).toFixed(1)} pt away`);
      }
      // Before: centered under the load, on the neutral wire that leaves the load there.
      const oldInk = OSWALD.ink(v.Y(FLT.LOAD.y + FLT.LOAD.h + 9), 9.5);
      assert.ok(oldInk[0] < v.Y(FLT.ROW.N) && oldInk[1] > v.Y(FLT.LOAD.y + FLT.LOAD.h), 'the old spot lay along the neutral wire’s drop');
    });
  }
});

describe('G-ART1-009: SIGNAL REF sits under its board, inside the chassis box', () => {
  it('the board is inside the chassis box and still above the braid’s wires’ entry line', () => {
    const d = FLT.PANEL_DEVICE;
    assert.ok(FLT.BOARD.x >= d.x && FLT.BOARD.x + FLT.BOARD.w <= d.x + d.w);
    assert.ok(FLT.BOARD.y >= d.y + 12 && FLT.BOARD.y + FLT.BOARD.h <= d.y + d.h, 'under the box’s own name, inside the box');
    assert.equal(FLT.SIGNAL_REF.y, FLT.BOARD.y + FLT.BOARD.h / 2, 'the signal reference mark follows the board');
    assert.deepEqual(FLT.LABEL_AT.signalRef, { x: FLT.BOARD.x + 2, y: FLT.BOARD.y + FLT.BOARD.h + 6 });
  });
  for (const p of PHONES) {
    it(`${p.name}: the letters are 1.5 pt under the board and 3 pt inside the box`, () => {
      const v = faultView(p);
      const d = FLT.PANEL_DEVICE;
      const ink = OSWALD.ink(v.Y(FLT.LABEL_AT.signalRef.y), 9.5);
      const left = v.X(FLT.LABEL_AT.signalRef.x);
      const right = left + OSWALD.width('SIGNAL REF', 9.5, 0.5);
      assert.ok(ink[0] - v.Y(FLT.BOARD.y + FLT.BOARD.h) >= 1.5, `${(ink[0] - v.Y(FLT.BOARD.y + FLT.BOARD.h)).toFixed(2)} pt under the board`);
      assert.ok(v.Y(d.y + d.h) - ink[1] >= 3, `${(v.Y(d.y + d.h) - ink[1]).toFixed(2)} pt inside the box’s bottom edge`);
      assert.ok(left >= v.X(d.x) + 3 && right <= v.X(d.x + d.w) - 3, 'inside the box left and right');
      // The box's own name over the board keeps clear of it too.
      const name = OSWALD.ink(v.Y(FLT.LABEL_AT.panelDevice.y), 9.5);
      assert.ok(v.Y(FLT.BOARD.y) - name[1] >= 1.5, `${(v.Y(FLT.BOARD.y) - name[1]).toFixed(2)} pt between the box’s name and the board`);
      // Before (board at y 186, label 7 under it) the letters crossed the box's bottom edge.
      assert.ok(OSWALD.ink(v.Y(186 + 12 + 7), 9.5)[1] > v.Y(d.y + d.h));
    });
  }
});

describe('G-ART1-002: the STOP WORK plate carries the chassis words it covers', () => {
  it('while the plate is up, the label under it is skipped and the plate’s first line says the same words', () => {
    const src = code(FLT_SCENE);
    assert.ok(src.includes("const chassisWords = p.device === 'class1' ? (p.chassisLive ? `CHASSIS · ${p.chassisLive.word}` : 'CHASSIS (METAL)') : 'CLASS II · INSULATED';"));
    assert.ok(src.includes("const chassisOnPlate = p.stopWork && p.device === 'class1' && p.chassisLive != null;"));
    assert.match(src, /\{chassisOnPlate \? null : \(\s*<Lbl x=\{S\(LABEL_AT\.device\)\.x\}[^>]*wrap>\s*\{chassisWords\}\s*<\/Lbl>\s*\)\}/);
    assert.match(src, /\{chassisOnPlate \? \(\s*<Text allowFontScaling=\{false\} \{\.\.\.fitValue\(9\.5 \* ts\)\} style=\{\[styles\.plateChassis, \{ color: p\.chassisLive\?\.tint, fontSize: 9\.5 \* ts, lineHeight: 12 \* ts \}\]\}>\s*\{chassisWords\}\s*<\/Text>\s*\) : null\}\s*<StopHead/);
    assert.equal(src.split('{chassisWords}').length - 1, 2, 'one set of words, drawn in one of two places');
  });
  it('no new wording: the line is the model’s own chassis word, in its own color', () => {
    const src = code(FLT_SCENE);
    assert.ok(!/MAY STAY LIVE|MAY BE LIVE/.test(src), 'the scene holds no chassis wording of its own');
    const r = evaluateFaultScenario('pe_missing');
    assert.equal(r.stopWork, true);
    assert.deepEqual(FLT_M.chassisLive(r), { word: 'MAY STAY LIVE', tint: '#ff6b5e' });
  });
  it('the plate starts 3 DU under the neutral wire and its box ends above the signal panel', () => {
    const pl = FLT.LABEL_AT.stopPlate;
    assert.equal(pl.y, FLT.ROW.N + 3);
    assert.ok(pl.y + pl.h < FLT.PANEL.y);
    assert.ok(pl.x >= FLT.DEVICE.x && pl.x + pl.w <= FLT.DEVICE.x + FLT.DEVICE.w);
  });
  for (const p of PHONES) {
    it(`${p.name}: “CHASSIS · MAY STAY LIVE” fits the plate on one line at 9.5 pt`, () => {
      const v = faultView(p);
      const pl = FLT.LABEL_AT.stopPlate;
      // The scene: plW = max(plate.w s, min(glass − 4 − left, 150)); 1.5 pt border and 3 pt padding each side.
      const plW = Math.max(pl.w * v.fit.s, Math.min(v.gw - 4 - v.X(pl.x), 150));
      const inner = plW - 2 * 1.5 - 2 * 3;
      const line = OSWALD.width('CHASSIS · MAY STAY LIVE', 9.5);
      assert.ok(line <= inner, `${line.toFixed(1)} pt in ${inner.toFixed(1)} pt`);
      assert.ok(v.X(pl.x) + plW <= v.gw - 4 + 1e-9, 'the plate stays on the glass');
    });
  }
  it('the scene’s plate has the 3 pt padding and the no-spacing chassis line those numbers assume', () => {
    const src = code(FLT_SCENE);
    assert.ok(src.includes('const plW = Math.max(plate.w * fit.s, Math.min(w - 4 - plTL.x, 150 * ts));'));
    assert.ok(src.includes('width: plW, minHeight: plH, padding: 3 * ts,'));
    assert.match(src, /plate: \{ position: 'absolute', borderWidth: 1\.5,/);
    assert.match(src, /plateChassis: \{ fontFamily: fonts\.oswaldMedium \}/);
  });
});

/* ════════════════════════════ Lesson 1 · circuit ═════════════════════════ */

describe('G-ART1-003: the ammeter’s digits are never under 9 pt', () => {
  it('the scene takes the size and the “drawn” flag from lcdText', () => {
    const src = code(CIR_SCENE);
    assert.ok(src.includes('const { fs: lcdFs, shown: lcdFits } = lcdText(fit.s, ts);'));
    assert.ok(!src.includes('lcdFs >= 9'), 'the old “blank under 9 pt” test is gone');
  });
  it('never under 9 pt at any scale; 78 % of the window where that is more; at most 13 pt', () => {
    for (let s = 0.3; s <= 3.001; s += 0.01) {
      const { fs, shown } = CIR.lcdText(s, 1);
      const win = CIR.AMMETER_LCD.h * s;
      assert.ok(fs >= 9 && fs <= 13, `scale ${s.toFixed(2)}: ${fs}`);
      assert.equal(fs, Math.max(9, Math.min(win * 0.78, 13)));
      assert.equal(shown, win >= 10.5);
      // Drawn digits always fit the window's height (their ink is 0.7 em tall).
      if (shown) assert.ok(MONO.ink(0, fs)[1] - MONO.ink(0, fs)[0] <= win - 3, `scale ${s.toFixed(2)}`);
    }
  });
  it('360 x 800: the meter shows its reading at 9 pt (it was blank: 8.97 pt)', () => {
    const v = circuitView(PHONES[0]);
    const win = { w: CIR.AMMETER_LCD.w * v.fit.s, h: CIR.AMMETER_LCD.h * v.fit.s };
    assert.ok(win.h * 0.78 < 9, `the old size was ${(win.h * 0.78).toFixed(2)} pt: under the floor, so nothing was drawn`);
    const lcd = CIR.lcdText(v.fit.s, 1);
    assert.deepEqual(lcd, { fs: 9, shown: true });
    for (const reading of ['LIMIT', '----', '0.120', '1200', '12.0']) assert.ok(MONO.width(reading, lcd.fs) <= win.w - 3, `${reading} fits the window`);
  });
  it('375 x 812 and 430 x 932: unchanged (78 % of the window, over 9 pt)', () => {
    for (const p of PHONES.slice(1)) {
      const v = circuitView(p);
      const lcd = CIR.lcdText(v.fit.s, 1);
      assert.equal(lcd.shown, true);
      assert.ok(lcd.fs > 9 && Math.abs(lcd.fs - CIR.AMMETER_LCD.h * v.fit.s * 0.78) < 1e-9, p.name);
    }
  });
  it(`${SHORT.name} (short window, G-ART1-016 open): the window is too short for a 9 pt digit, so none is drawn`, () => {
    const v = circuitView(SHORT);
    assert.ok(CIR.AMMETER_LCD.h * v.fit.s < 9);
    assert.equal(CIR.lcdText(v.fit.s, 1).shown, false);
  });
});

describe('G-ART1-015: a KEY line too long for a 320 pt wide phone takes a second row', () => {
  const key = LESSON_01.figure.key as readonly string[];
  const room = (c: { x: number; w: number; textX: number }) => c.x + c.w - c.textX - 2;
  it('the lesson’s key has the 12 lines the layout is built for', () => {
    assert.equal(key.length, CIR.KEY_ITEMS);
  });
  it('the safe guess is never under the real width of a key line at the 9 pt floor', () => {
    for (const t of key) assert.ok(CIR.keyTextAtFloor(t) >= BARLOW.width(t, 9), `“${t}”: guess ${CIR.keyTextAtFloor(t).toFixed(1)}, real ${BARLOW.width(t, 9).toFixed(1)}`);
  });
  it('320 wide (strip 298 pt): one-row lines fit at 9 pt or more; two-row lines needed it and fit in two', () => {
    const lay = CIR.keyLayout(298, 1, CIR.KEY_ITEMS, key);
    const two = lay.cells.filter((c: { lines: number }) => c.lines === 2);
    assert.ok(two.length >= 1 && two.length <= 4, `${two.length} lines take two rows`);
    for (const c of lay.cells as { i: number; x: number; w: number; textX: number; lines: number; y: number; swatch: { y: number; h: number } }[]) {
      const t = key[c.i];
      if (c.lines === 1) assert.ok(BARLOW.width(t, 9) <= room(c), `“${t}” fits one row at 9 pt (${BARLOW.width(t, 9).toFixed(1)} in ${room(c).toFixed(1)})`);
      else {
        assert.ok(BARLOW.width(t, 10) > room(c), `“${t}” does not fit one row at its 10 pt size`);
        const lines = wrap(BARLOW, t, 10, room(c));
        assert.equal(lines.length, 2, `“${t}” takes exactly two lines: ${JSON.stringify(lines)}`);
      }
    }
    // Rows never overlap: each row starts where the row above ends.
    const rows = Math.ceil(CIR.KEY_ITEMS / lay.cols);
    const cells = lay.cells as { i: number; y: number; lines: number }[];
    for (let r = 0; r + 1 < rows; r++) {
      const tall = Math.max(...cells.filter((c) => c.i % rows === r).map((c) => c.lines));
      assert.equal(cells[r + 1].y - cells[r].y, CIR.KEY_ROW * tall, `row ${r}`);
    }
    assert.ok(lay.height > CIR.keyLayout(298, 1, CIR.KEY_ITEMS).height, 'the key is longer; it scrolls inside the display');
  });
  it('from 330 pt up (a 360, 375 or 430 wide phone, a tablet) the layout is exactly what it was', () => {
    for (const w of [330, 338, 353, 408, 700, 1000]) assert.deepEqual(CIR.keyLayout(w, 1, CIR.KEY_ITEMS, key), CIR.keyLayout(w, 1, CIR.KEY_ITEMS), `${w} pt`);
    for (const w of [338, 353, 408]) for (const c of CIR.keyLayout(w, 1, CIR.KEY_ITEMS, key).cells) assert.ok(BARLOW.width(key[c.i], 9) <= room(c), `${w} pt: “${key[c.i]}” fits one row`);
    // Without labels every cell is one line, whatever the width.
    assert.ok(CIR.keyLayout(298, 1, CIR.KEY_ITEMS).cells.every((c: { lines: number }) => c.lines === 1));
  });
  it('the drawing is never made smaller by a wrapped line', () => {
    for (const p of [SHORT, ...PHONES]) {
      const g = glass(p, 290, 360, 0.42);
      const a = CIR.stageLayout(g.w, g.h, 1, key);
      const b = CIR.stageLayout(g.w, g.h, 1);
      assert.deepEqual(a.scene, b.scene, p.name);
      assert.equal(a.key.shown, b.key.shown, p.name);
      assert.ok(a.key.need >= b.key.need, p.name);
    }
  });
  it('the scene gives a two-row line two lines of text and the room for them', () => {
    const src = code(CIR_SCENE);
    assert.ok(src.includes('stageLayout(w, h, ts, st.keyItems)'));
    assert.ok(src.includes('{...(c.lines === 2 ? { numberOfLines: 2 } : fitValue(layout.fs))}'));
    assert.ok(src.includes('height: 15 * ts * c.lines'));
  });
});

/* ════════════════════════ Lesson 7 · shields and phantom ═════════════════ */

describe('G-ART1-004: “+48 V” and MATCHED clear the phantom feed’s wires', () => {
  it('the scene reads “+48 V” right-aligned, so it ends at its anchor', () => {
    const src = code(SHD_SCENE);
    assert.match(src, /LABEL_AT\.plus48\)\.y\} fs=\{fs\} color=\{INK\.blue\} face="mono" align="right" width=\{W\(28\)\} value>\s*\+48 V/);
    assert.match(src, /LABEL_AT\.matched\)\.y\} fs=\{9 \* ts\} color=\{INK\.dim\} width=\{W\(40\)\} value tight>\s*MATCHED/);
  });
  it('the feed is still where these numbers assume', () => {
    assert.deepEqual(JSON.parse(JSON.stringify(SHD.FEED)), { res: { x: 256, w: 16, h: 6 }, busX: 288, busTop: 70, supply: { x: 316, y: 86, r: 7 } });
    assert.deepEqual({ ...SHD.ROW }, { 1: 116, 2: 76, 3: 90 });
    assert.equal(SHD.LABEL_AT.matched.x, SHD.FEED.res.x + SHD.FEED.res.w, 'MATCHED stays centered where it was');
  });
  for (const p of PHONES) {
    it(`${p.name}: the two words are stacked with 1.5 pt of air to each other and to every wire`, () => {
      const v = shieldsView(p);
      const W = (du: number) => du * v.fit.s;
      const half = 0.6 * v.fit.s; // half a 1.2 DU wire
      // “+48 V” shrinks to its 28 DU box where the box is narrower (never under 9 pt).
      const fs48 = Math.min(9.5, (9.5 * W(28)) / MONO.width('+48 V', 9.5));
      assert.ok(fs48 >= 9, `“+48 V” is drawn at ${fs48.toFixed(2)} pt`);
      const a = { right: v.X(SHD.LABEL_AT.plus48.x), ink: MONO.ink(v.Y(SHD.LABEL_AT.plus48.y), fs48) };
      const m = { ink: OSWALD.ink(v.Y(SHD.LABEL_AT.matched.y), 9), w: OSWALD.width('MATCHED', 9) };
      const mLeft = v.X(SHD.LABEL_AT.matched.x) - m.w / 2;
      assert.ok(m.w <= W(40), 'MATCHED fits its box');
      const lead = v.X(SHD.FEED.supply.x) - half;
      assert.ok(lead - a.right >= 1.5, `“+48 V” ends ${(lead - a.right).toFixed(2)} pt before the 0 V lead`);
      assert.ok(a.ink[0] - m.ink[1] >= 1.5, `“+48 V” is ${(a.ink[0] - m.ink[1]).toFixed(2)} pt under MATCHED`);
      assert.ok(v.Y(SHD.ROW[1]) - half - a.ink[1] >= 1.5, `“+48 V” is ${(v.Y(SHD.ROW[1]) - half - a.ink[1]).toFixed(2)} pt above the pin 1 row`);
      assert.ok(a.ink[0] >= v.Y(SHD.ROW[3]) + 2, 'the +48 V bus (it ends on the pin 3 row) stays above the letters');
      const resBottom = v.Y(SHD.ROW[3] + SHD.FEED.res.h / 2);
      assert.ok(m.ink[0] - resBottom >= 1.5, `MATCHED is ${(m.ink[0] - resBottom).toFixed(2)} pt under the lower resistor`);
      const shell = v.X(SHD.SHELL.R.x + SHD.SHELL.R.w);
      assert.ok(mLeft - shell >= 2, `MATCHED starts ${(mLeft - shell).toFixed(2)} pt right of the connector shell`);
      // Before: “+48 V” was centered on x 308 and the 0 V lead (x 316) ran through it.
      const oldRight = v.X(308) + MONO.width('+48 V', fs48) / 2;
      assert.ok(oldRight > v.X(SHD.FEED.supply.x) + half, 'the old spot straddled the 0 V lead');
    });
  }
});

/* ═══════════════════════════ Lesson 8 · ground loop ══════════════════════ */

describe('G-ART1-012: SIGNAL PAIR ends before the isolator', () => {
  it('the scene draws it left-aligned without letter spacing', () => {
    assert.match(code(LOOP_SCENE), /LABEL_AT\.pair\)\.y\} fs=\{fs\} color=\{PAIR\.p2\} align="left" width=\{W\(70\)\} tight>\s*SIGNAL PAIR/);
    assert.match(code(`${GP}art/sharedB/parts.tsx`), /const spacing = face === 'label' && !tight \? 0\.5 : 0;/);
  });
  it('the isolator and the mixer’s wall are still where these numbers assume', () => {
    assert.deepEqual({ ...LOOP.ISO }, { x: 166, y: 60, w: 40, h: 40 });
    assert.equal(LOOP.WALL.mixer, 112);
    assert.deepEqual(LOOP.LABEL_AT.pair, { x: 114, y: LOOP.ROW.p2 - 7 });
  });
  for (const p of PHONES) {
    it(`${p.name}: 2 pt of air to the isolator, 1.5 pt to the mixer’s wall, above the pin 2 wire`, () => {
      const v = loopView(p);
      const left = v.X(LOOP.LABEL_AT.pair.x);
      const w = OSWALD.width('SIGNAL PAIR', 9.5);
      assert.ok(w <= 70 * v.fit.s, 'the words fit their box (never cut off)');
      assert.ok(v.X(LOOP.ISO.x) - (left + w) >= 2, `${(v.X(LOOP.ISO.x) - (left + w)).toFixed(2)} pt before the isolator`);
      assert.ok(left - v.X(LOOP.WALL.mixer) >= 1.5, `${(left - v.X(LOOP.WALL.mixer)).toFixed(2)} pt off the mixer’s wall`);
      const ink = OSWALD.ink(v.Y(LOOP.LABEL_AT.pair.y), 9.5);
      assert.ok(v.Y(LOOP.ROW.p2) - 0.6 * v.fit.s - ink[1] >= 1.5, 'above the pin 2 wire');
    });
  }
  it('before, on a 360 or 375 wide phone the words ran into the isolator’s box', () => {
    for (const p of PHONES.slice(0, 2)) {
      const v = loopView(p);
      assert.ok(v.X(116) + OSWALD.width('SIGNAL PAIR', 9.5, 0.5) > v.X(LOOP.ISO.x), p.name);
    }
  });
});
