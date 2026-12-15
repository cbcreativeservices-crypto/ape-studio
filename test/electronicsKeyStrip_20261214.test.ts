/**
 * Electronics Workbench lab — the drawing's KEY never cuts a line (bench/keyStrip.ts, bench/KeyStripEW.tsx).
 *
 * Found in the browser on 2026-12-15 at 375 × 812, by measuring the page: the shared key strip gives a line two
 * lines of room and cuts the rest with "…". Lesson 6's "REFERENCE: …" line needed five lines and showed two; 144
 * of the lab's 275 key lines were longer than two lines in a phone's half-width column. Pinned here:
 *   1. the width table is the font's own (Barlow Medium, read from the font file);
 *   2. the line count is never under what the real font needs, at the widths the lab is drawn for;
 *   3. every key line of every lesson and case gets the room its lines need, no cell over another;
 *   4. columns: side by side only while every line fits in two lines, else one column;
 *   5. the strip draws by that layout and the bench display uses it.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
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

const DIR = 'src/screens/lab/electronics';
const read = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const KS = await import(`../${DIR}/bench/keyStrip.ts`);
const PG = await import(`../${DIR}/art/panels/geometry.ts`);
const DATA = await import(`../${DIR}/data/index.ts`);
const KIT = await import('../src/screens/lab/grounding/art/keyStripA/geometry.ts');

type Fig = { id: string; figure: { key: readonly string[] } };
const PAGES: Fig[] = [...(DATA.ELECTRONICS_LESSONS as Fig[]), ...(DATA.ELECTRONICS_CASES as Fig[])];

/* ── the real font: advance widths from the TTF (cmap 4 / 12 + hmtx) ─────── */
function fontAdvance(rel: string): (cp: number) => number {
  const b = readFileSync(`node_modules/@expo-google-fonts/${rel}`);
  const t: Record<string, number> = {};
  for (let i = 0, n = b.readUInt16BE(4); i < n; i++) t[b.toString('latin1', 12 + i * 16, 16 + i * 16)] = b.readUInt32BE(20 + i * 16);
  const upm = b.readUInt16BE(t.head + 18);
  const nH = b.readUInt16BE(t.hhea + 34);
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
  /** The advance in 1/1000 em, or −1 when the font has no glyph (the text engine then borrows another font). */
  return (cp) => {
    const g = gid(cp);
    return g > 0 ? (adv(g) / upm) * 1000 : -1;
  };
}
const BARLOW = fontAdvance('barlow/500Medium/Barlow_500Medium.ttf');
/** The real printed width where the font has the glyph; the table's own figure where it borrows one. */
const realWidth = (text: string, fs: number): number => {
  let u = 0;
  for (const ch of text) {
    const a = BARLOW(ch.codePointAt(0) ?? 0);
    u += a >= 0 ? a : KS.barlowWidth(ch, 1000);
  }
  return (u / 1000) * fs;
};
/** The real line count in a box `w` wide: word by word, as the text engine breaks it. */
const realLines = (text: string, fs: number, w: number): number => {
  let lines = 1;
  let cur = '';
  for (const word of text.split(' ')) {
    const t = cur ? `${cur} ${word}` : word;
    if (!cur || realWidth(t, fs) <= w) cur = t;
    else {
      lines++;
      cur = word;
    }
  }
  return lines;
};

/** The widths the key is drawn at: the two phone panels, a tablet, and FULL SCREEN at its text scale. */
const SIZES: { w: number; ts: number }[] = [
  { w: PG.NARROW_PANEL_W, ts: 1 },
  { w: PG.PHONE_PANEL_W, ts: 1 },
  { w: 746, ts: 1 },
  { w: 800, ts: 1.6 },
  { w: 1100, ts: 1.6 },
];

describe('1. the width table is the font’s own', () => {
  it('every character in the table has the font file’s advance (rounded up), where the font has the glyph', () => {
    let checked = 0;
    for (const ch of KS.BARLOW_TABLE_CHARS as string) {
      const a = BARLOW(ch.codePointAt(0) ?? 0);
      if (a < 0) continue; // borrowed from another font: the table's figure is the browser's measure
      const mine = KS.barlowWidth(ch, 1000);
      assert.ok(mine >= a - 0.01 && mine <= a + 1.01, `“${ch}”: table ${mine}, font ${a.toFixed(2)}`);
      checked++;
    }
    assert.ok(checked >= 95, `the font covers the printable ASCII range (${checked} checked)`);
  });

  it('every character of every key line is in the table (none counted as unknown)', () => {
    const table = new Set([...(KS.BARLOW_TABLE_CHARS as string)]);
    const missing = new Set<string>();
    for (const p of PAGES) for (const line of p.figure.key) for (const ch of line) if (!table.has(ch)) missing.add(ch);
    assert.deepEqual([...missing], []);
  });
});

describe('2. the line count is on the safe side of the real font', () => {
  it('keyLines: one line, a wrap at a word, a word wider than the box', () => {
    assert.equal(KS.keyLines('Zigzag: a resistor', 10, 200), 1);
    assert.equal(KS.keyLines('Zigzag: a resistor that limits the current', 10, 150), 2);
    assert.ok(KS.keyLines('Zigzag: a resistor that limits the current in the loop', 10, 120) >= 3);
    assert.ok(KS.keyLines('Wwwwwwwwwwwwwwwwwwww', 10, 60) >= 3);
  });

  it('for every key line at every size: counted lines ≥ the real font’s lines in the same box', () => {
    for (const { w, ts } of SIZES) {
      for (const p of PAGES) {
        const L = KS.keyLayoutEW(w, ts, p.figure.key);
        for (const c of L.cells) {
          const need = realLines(p.figure.key[c.i], L.fs, c.textW);
          assert.ok(c.lines >= need, `${p.id} line ${c.i + 1} at ${w} × ts ${ts}: counted ${c.lines}, the font needs ${need}`);
        }
      }
    }
  });
});

describe('3. every key line gets the room its lines need', () => {
  it('each cell is as tall as its text, inside the strip, its text beside its swatch, and no cell lies over another', () => {
    for (const { w, ts } of SIZES) {
      for (const p of PAGES) {
        const L = KS.keyLayoutEW(w, ts, p.figure.key);
        assert.equal(L.cells.length, p.figure.key.length, `${p.id}: one cell per key line`);
        L.cells.forEach((c: { i: number; x: number; y: number; w: number; h: number; lines: number; textX: number; textW: number; swatch: { x: number; y: number; w: number; h: number } }, n: number) => {
          const at = `${p.id} line ${c.i + 1} at ${w} × ts ${ts}`;
          assert.equal(c.i, n, `${at}: the lesson’s order`);
          assert.ok(c.h >= c.lines * L.fs * KS.LINE_H - 0.01, `${at}: ${c.lines} lines need ${c.lines * L.fs * KS.LINE_H}, the cell is ${c.h}`);
          assert.ok(c.y >= KIT.KEY_HEAD * ts - 0.01 && c.y + c.h <= L.height + 0.01, `${at}: inside the strip, under the header`);
          assert.ok(c.textX >= c.swatch.x + c.swatch.w && c.textX + c.textW <= c.x + c.w + 0.01 && c.x + c.w <= w + 0.01, `${at}: text beside its swatch, inside its column`);
          assert.ok(c.swatch.y >= c.y - 0.01 && c.swatch.y + c.swatch.h <= c.y + c.h + 0.01, `${at}: the swatch inside its row`);
          assert.ok(L.fs >= 9, `${at}: text at ${L.fs} pt`);
        });
        for (let i = 0; i < L.cells.length; i++) {
          for (let j = i + 1; j < L.cells.length; j++) {
            const a = L.cells[i];
            const b = L.cells[j];
            const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
            const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
            assert.ok(!(ox > 0.01 && oy > 0.01), `${p.id} at ${w} × ts ${ts}: lines ${i + 1} and ${j + 1} overlap`);
          }
        }
      }
    }
  });

  it('the row for one line and for two is the shared strip’s own (the two labs’ keys look alike)', () => {
    const short = ['Dot: a junction', 'Zigzag: a resistor', 'Arrow: current', 'Circle: the source'];
    for (const w of [PG.NARROW_PANEL_W, PG.PHONE_PANEL_W]) {
      const mine = KS.keyLayoutEW(w, 1, short);
      const kit = KIT.keyLayout(w, 1, short.length, short);
      assert.equal(mine.cols, kit.cols);
      assert.equal(mine.height, kit.height);
      mine.cells.forEach((c: { y: number; h: number; lines: number }, i: number) => {
        assert.equal(c.y, kit.cells[i].y);
        assert.equal(c.h, KIT.KEY_ROW * c.lines);
      });
    }
  });
});

describe('4. columns', () => {
  it('side by side only while every line fits in two lines; otherwise one column', () => {
    let one = 0;
    let many = 0;
    for (const { w, ts } of SIZES) {
      for (const p of PAGES) {
        const L = KS.keyLayoutEW(w, ts, p.figure.key);
        const max = Math.max(...L.cells.map((c: { lines: number }) => c.lines));
        if (L.cols > 1) {
          many++;
          assert.ok(max <= 2, `${p.id} at ${w} × ts ${ts}: ${L.cols} columns with a ${max}-line cell`);
        } else one++;
        assert.ok(L.cols <= (w >= 600 * ts ? 3 : 2), `${p.id} at ${w}: ${L.cols} columns`);
      }
    }
    assert.ok(one > 0 && many > 0, `both layouts are in use (one column ${one}, side by side ${many})`);
  });

  it('the line seen cut in the browser: Lesson 6 REFERENCE is whole on both phone panels', () => {
    const L6 = PAGES.find((p) => /06/.test(p.id) && p.figure.key.some((k) => k.startsWith('REFERENCE:')))!;
    assert.ok(L6, 'Lesson 6 has a REFERENCE key line');
    const i = L6.figure.key.findIndex((k) => k.startsWith('REFERENCE:'));
    for (const w of [PG.NARROW_PANEL_W, PG.PHONE_PANEL_W]) {
      const L = KS.keyLayoutEW(w, 1, L6.figure.key);
      const c = L.cells[i];
      assert.ok(c.lines >= realLines(L6.figure.key[i], L.fs, c.textW) && c.h >= c.lines * 13, `at ${w}: ${c.lines} lines in ${c.h}`);
    }
  });
});

describe('5. the strip draws by the layout, and the bench display uses it', () => {
  const STRIP = read(`${DIR}/bench/KeyStripEW.tsx`);
  const BS = read(`${DIR}/bench/BenchStage.tsx`);

  it('KeyStripEW gives a line its counted lines (never a fixed two), in the cell’s own box', () => {
    assert.match(STRIP, /numberOfLines: c\.lines/);
    assert.doesNotMatch(STRIP, /numberOfLines: 2\b|numberOfLines=\{2\}/);
    assert.match(STRIP, /width: c\.textW, height: c\.h/);
    assert.match(STRIP, /lineHeight: layout\.fs \* LINE_H/);
    assert.match(STRIP, /fitValue\(layout\.fs\)/, 'a one-line key line shrinks, it never ends in "…" (house rule)');
    assert.match(STRIP, /END OF THE KEY/);
    assert.match(STRIP, /▼ MORE/);
  });

  it('BenchStage lays the key out with keyLayoutEW and draws KeyStripEW in the height the shared split gives', () => {
    assert.match(BS, /keyLayoutEW\(w, ts, keyItems\)/);
    assert.match(BS, /<KeyStripEW w=\{w\} layout=\{K\} shown=\{S\.key\.shown\}/);
    assert.doesNotMatch(BS, /<KeyStrip\b/);
  });
});

/* Also found by the same browser measurement: the rack's note under the display is cut after two lines, and every
 * lesson's MODEL line (126 to 585 characters) was passed to it, so the disclosure read "ideal parts. The source
 * holds exactly 5 V, …" and stopped mid-claim. The display now carries one short sentence and the page prints the
 * lesson's MODEL line whole. */
describe('6. the display’s model note is never cut, and the MODEL line is printed whole', () => {
  const PARTS = read(`${DIR}/pages/lessonParts.tsx`);
  const BENCH = read(`${DIR}/pages/BenchLessonPage.tsx`);
  const CASE = read(`${DIR}/pages/CasePage.tsx`);
  const NOTE = /export const MODEL_NOTE = '([^']+)';/.exec(PARTS)?.[1] ?? '';
  const REGULAR = fontAdvance('barlow/400Regular/Barlow_400Regular.ttf');

  it('MODEL_NOTE is one sentence that fits two lines of the rack’s note on a 360 dp phone', () => {
    assert.ok(NOTE.length > 20, 'MODEL_NOTE is in lessonParts.tsx');
    assert.equal((NOTE.match(/[.!?](\s|$)/g) ?? []).length, 1, 'one sentence');
    // ModelNote.tsx: Barlow Regular 12 pt, 8 pt of padding each side, inside the rack's own side room.
    const box = 360 - PG.STAGE_SIDE_ROOM - 16;
    const width = (t: string) => [...t].reduce((u, ch) => u + Math.max(0, REGULAR(ch.codePointAt(0) ?? 0)), 0) * 0.012;
    let lines = 1;
    let cur = '';
    for (const word of NOTE.split(' ')) {
      const t = cur ? `${cur} ${word}` : word;
      if (!cur || width(t) <= box * KS.WRAP_SAFE) cur = t;
      else {
        lines++;
        cur = word;
      }
    }
    assert.ok(lines <= 2, `the note takes ${lines} lines in ${box} pt`);
  });

  it('the bench and case pages give the rack MODEL_NOTE, never a lesson’s long MODEL line', () => {
    assert.match(BENCH, /modelNote: MODEL_NOTE,/);
    assert.match(CASE, /modelNote: MODEL_NOTE,/);
    assert.doesNotMatch(BENCH + CASE, /modelNote: modelNote\(/);
  });

  it('every page prints its MODEL line whole: under THE DRAWING on a lesson, with the case’s caption on a case', () => {
    assert.match(PARTS, /<Text style=\{partStyles\.p\}>\{L\.figure\.caption\}<\/Text>\n\s*<ModelLine model=\{L\.model\} \/>/);
    assert.match(CASE, /\{L \? null : <ModelLine model=\{def\.model\} \/>\}/);
    assert.match(PARTS, /export function ModelLine\(\{ model \}: \{ model: string \}\) \{\n\s*return <Text style=\{styles\.model\}>\{model\}<\/Text>;/);
    assert.doesNotMatch(/export function ModelLine[\s\S]*?\n\}/.exec(PARTS)![0], /numberOfLines/);
  });
});
