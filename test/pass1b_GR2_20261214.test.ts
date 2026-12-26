/**
 * Pass-1 redo, fixer GR2 (2026-12-14) — Grounding & Electrical lab, art B:
 * the distribution stage (Lesson 3), the hum scope (Lesson 10), the stage
 * plan (Lesson 9), the protection, connector and job-timeline card figures
 * (Lessons 5, 2, 12) and the shared key strip.
 *
 * Every layout here is a pure function, so each fix is pinned by NUMBERS at
 * the glass sizes of 320, 360, 375 and 430 pt wide phones, with the words
 * measured from the real font files (advance widths, no kerning: the real
 * line is never wider). A scene's wiring is pinned by a source ratchet.
 *
 *   G-ART2-002 / -003  hum scope: no two peak labels of a panel overlap and
 *                      none leaves its panel (every SOUND × REGION × A/B);
 *   G-ART2-015 / -016  hum scope: the KEY's waveform swatch wears the trace's
 *                      own color; the dB scale prints a true minus;
 *   G-ART2-004         distribution: the strip's tag never covers the cord's
 *                      tag; the three rings do not run into each other;
 *   G-ART2-011         distribution: every cord is drawn before any card;
 *   G-ART2-018         distribution: the picked circuit's tag is ringed (an
 *                      optional prop; left out, nothing changes);
 *   G-ART2-005 / -021  stage plan: the RISK LABEL head is one line; risk
 *                      words that cannot fit one line take two;
 *   G-ART2-007 / -008  job timeline: checklist lines end inside their column
 *                      at 360 and wider; the EMERGENCY card holds its lines;
 *   G-ART2-012 / -013  protection: the spike stands on the wave; "then
 *                      choose" comes before the three choices;
 *   G-ART2-020         connectors: the locking connector's PE letters clear
 *                      the blade's bent tip;
 *   G-ART2-022         key strip: the end row's padding follows the text scale.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
/** Source with comments stripped — a name in a comment proves nothing. */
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
const TW = await import(`${G}art/sharedB/textWidth.ts`);
const HUM = await import(`${G}art/humScope/geometry.ts`);
const HUM_M = await import(`${G}art/humScope/model.ts`);
const DIST = await import(`${G}art/distribution/geometry.ts`);
const DIST_M = await import(`${G}art/distribution/model.ts`);
const KEYA = await import(`${G}art/keyStripA/geometry.ts`);
const PLAN = await import(`${G}art/stagePlan/geometry.ts`);
const JOB = await import(`${G}art/jobTimeline/geometry.ts`);
const PROT = await import(`${G}art/protection/geometry.ts`);
const CONN = await import(`${G}art/connectors/geometry.ts`);
const { LESSON_03 } = await import(`${G}data/lesson03.ts`);
const { RISK_LABEL } = await import(`${G}engine/evaluateRouting.ts`);

/* ── the real fonts: advance widths from the TTF (cmap 4 / 12 + hmtx) ─────── */

type Font = { width: (text: string, fs: number, spacing?: number) => number };
function font(rel: string): Font {
  const b = readFileSync(join(ROOT, 'node_modules/@expo-google-fonts', rel));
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
  };
}
const OSWALD_MEDIUM = font('oswald/500Medium/Oswald_500Medium.ttf');
const OSWALD_SEMIBOLD = font('oswald/600SemiBold/Oswald_600SemiBold.ttf');
const BARLOW_MEDIUM = font('barlow/500Medium/Barlow_500Medium.ttf');
const MONO = font('share-tech-mono/400Regular/ShareTechMono_400Regular.ttf');

/** A paragraph's lines in a box `w` wide (greedy, word by word, as the text engine breaks it). */
function wrap(f: Font, text: string, fs: number, w: number): string[] {
  const lines: string[] = [];
  let cur = '';
  for (const word of text.split(' ')) {
    const t = cur ? `${cur} ${word}` : word;
    if (!cur || f.width(t, fs) <= w) cur = t;
    else {
      lines.push(cur);
      cur = word;
    }
  }
  lines.push(cur);
  return lines;
}

/** The Rack Unit glass, by phone: width, and the stage's height on that phone. */
const GLASS = [
  { phone: '320×568', w: 298, h: 198 },
  { phone: '360×640', w: 338, h: 198 },
  { phone: '375×667', w: 353, h: 198 },
  { phone: '360×800', w: 338, h: 350 },
  { phone: '375×812', w: 353, h: 355 },
  { phone: '430×932', w: 408, h: 378 },
] as const;
/** A card figure's scale, by phone width (the figure is the phone less 34 pt, in a 360-unit box). */
const FIG_K = [
  { phone: 320, k: 286 / 360 },
  { phone: 360, k: 326 / 360 },
  { phone: 375, k: 341 / 360 },
  { phone: 430, k: 396 / 360 },
] as const;

type Rect = { x: number; y: number; w: number; h: number };

describe('the label-width table is the fonts’ own', () => {
  it('every Oswald advance in art/sharedB/textWidth.ts is the font file’s', () => {
    for (const [face, f] of [
      ['medium', OSWALD_MEDIUM],
      ['semiBold', OSWALD_SEMIBOLD],
    ] as const) {
      for (const ch of TW.OSWALD_TABLE_CHARS as string) {
        assert.ok(Math.abs(TW.oswaldWidth(ch, 1000, 0, face) - f.width(ch, 1000)) <= 0.5, `${face} “${ch}”`);
      }
    }
    // letter spacing is added once per character, as React Native does
    assert.ok(Math.abs(TW.oswaldWidth('CORD 20 A', 9, 0.4) - (OSWALD_MEDIUM.width('CORD 20 A', 9) + 9 * 0.4)) < 0.05);
    // a character outside the table is never counted narrow
    assert.ok(TW.oswaldWidth('é', 10) >= 7);
  });
});

/* ── Lesson 10: the hum scope ────────────────────────────────────────────── */

describe('G-ART2-002 / -003 · Lesson 10: peak labels never overlap and never leave the glass', () => {
  const TS = [1, 1.3];
  it('every SOUND × REGION × A/B at 320 / 360 / 375 / 430: clear of each other, inside the panel, the real words inside the label', () => {
    let labels = 0;
    for (const ts of TS)
      for (const w of [298, 338, 353, 408])
        for (const sound of HUM_M.SOUND_IDS)
          for (const region of [50, 60])
            for (const ab of ['a', 'b']) {
              const L = HUM.scopeLayout({ x: 0, y: 0, w: w * ts, h: 240 * ts }, ts);
              const rows = HUM.peakLabelRows(L, HUM_M.labeledPeaks(sound, region, ab), ts);
              for (const [name, panel, row] of [
                ['low', L.low, rows.low],
                ['full', L.full, rows.full],
              ] as const) {
                const at = `${sound} ${region} Hz ${ab} ${name} at ${w} × ${ts}`;
                (row as { text: string; x: number; align: string; left: number; right: number }[]).forEach((p, i) => {
                  labels++;
                  assert.ok(p.left >= panel.x - 0.01 && p.right <= panel.x + panel.w + 0.01, `${at}: “${p.text}” leaves the panel (${p.left.toFixed(1)}..${p.right.toFixed(1)})`);
                  assert.ok(p.right <= w * ts, `${at}: “${p.text}” leaves the glass`);
                  if (i > 0) assert.ok(p.left >= row[i - 1].right + HUM.PEAK_LABEL_GAP * ts - 0.01, `${at}: “${p.text}” starts inside “${row[i - 1].text}”`);
                  // the box the scene gives the words is the box counted here
                  const real = MONO.width(p.text, 9 * ts);
                  assert.ok(real <= p.right - p.left + 0.05, `${at}: “${p.text}” is ${real.toFixed(1)} pt, counted ${(p.right - p.left).toFixed(1)}`);
                  assert.ok(real <= 56 * ts, `${at}: wider than the label’s own box`);
                  // the words hang off their own triangle
                  if (p.align === 'left') assert.ok(Math.abs(p.left - (p.x + HUM.PEAK_LABEL_OFF * ts)) < 0.01);
                  else assert.ok(Math.abs(p.right - (p.x - HUM.PEAK_LABEL_OFF * ts)) < 0.01);
                });
              }
            }
    assert.ok(labels >= 150, `${labels} labels checked`);
  });
  it('the two cases the audit named are the ones that move, and nothing else does', () => {
    for (const w of [298, 338, 353, 408]) {
      const moved: string[] = [];
      for (const sound of HUM_M.SOUND_IDS)
        for (const region of [50, 60]) {
          const L = HUM.scopeLayout({ x: 0, y: 0, w, h: 240 }, 1);
          const rows = HUM.peakLabelRows(L, HUM_M.labeledPeaks(sound, region, 'b'), 1);
          for (const p of [...rows.low, ...rows.full]) if (p.align === 'right') moved.push(`${sound} ${region} ${p.text}`);
        }
      assert.deepEqual(moved.sort(), ['rf 50 ≈ 433 Hz', 'rf 60 ≈ 433 Hz', 'transformer_acoustic 50 300'].sort(), `at ${w}`);
    }
  });
  it('before the fix: both labels to the right overlapped by 20 pt, and “300” started past the panel', () => {
    const L = HUM.scopeLayout({ x: 0, y: 0, w: 353, h: 240 }, 1);
    const rf = HUM_M.labeledPeaks('rf', 60, 'b').filter((p: { hz: number }) => p.hz > HUM.LOW_MAX_HZ);
    const x0 = HUM.logX(L.full, rf[0].hz) + 10;
    const x1 = HUM.logX(L.full, rf[1].hz) + 10;
    assert.ok(x0 + MONO.width('≈ 433 Hz', 9) - x1 > 19, 'the old overlap');
    assert.ok(HUM.lowX(L.low, 300) + 10 > L.low.x + L.low.w, 'the old “300” started off the panel');
  });
  it('RATCHET: the scene places every peak label from the geometry', () => {
    const s = code(`${GP}art/humScope/scene.tsx`);
    assert.match(s, /const labels = peakLabelRows\(L, peaks, ts\);/);
    assert.match(s, /\{labels\.low\.map\(\(p\) => \(\s*<PeakLabel key=\{p\.hz\} at=\{p\}/);
    assert.match(s, /\{labels\.full\.map\(\(p\) => \(\s*<PeakLabel key=\{p\.hz\} at=\{p\}/);
    assert.match(s, /<Lbl x=\{at\.align === 'left' \? at\.x \+ off : at\.x - off\} y=\{ly\} fs=\{fs\} color=\{PEAK_INK\[kind\]\} face="mono" align=\{at\.align\}/);
    assert.doesNotMatch(s, /<Lbl x=\{x \+ 10 \* ts\}/);
  });
});

describe('G-ART2-015 / -016 · Lesson 10: the KEY’s waveform swatch and the dB scale', () => {
  const s = code(`${GP}art/humScope/scene.tsx`);
  it('the waveform swatch wears the color of the trace on screen (A blue, B amber)', () => {
    assert.match(s, /<Path path=\{mk\(d\)\} style="stroke" strokeWidth=\{1\.1\} color=\{st\.ab === 'a' \? WAVE_INK\.a : WAVE_INK\.b\} \/>/);
    assert.doesNotMatch(s, /strokeWidth=\{1\.1\} color=\{WAVE_INK\.b\}/);
  });
  it('the bottom of the dB scale prints a true minus sign', () => {
    assert.match(s, /\{String\(DB_BOTTOM\)\.replace\('-', '−'\)\}/);
    assert.equal(String(HUM.DB_BOTTOM).replace('-', '−'), '−84');
  });
});

/* ── Lesson 3: the distribution stage ────────────────────────────────────── */

const tagsAt = (g: { w: number; h: number }, c: 'A' | 'B', stripB: '20' | '15') => {
  const key = LESSON_03.figure.key as string[];
  // Owner answer A7 (2026-12-15): the scene lays its KEY out from the font's own line widths.
  const S = KEYA.stageSplit(g.w, g.h, 1, key.length, key, DIST.NEED_COMPACT_H, TW.keyLineW);
  const L = DIST.distLayout(g.w, S.scene.h);
  const p = DIST_M.pathParts(c, stripB);
  const box = L.lanes[c];
  const T = DIST.laneTags(L, box, {
    circuit: `CIRCUIT ${c}`,
    breaker: `${p[0].label} ${DIST_M.fmtA(p[0].ratingA)}`,
    cord: `${p[1].label} ${DIST_M.fmtA(p[1].ratingA)}`,
    strip: `${p[2].label} ${DIST_M.fmtA(p[2].ratingA)}`,
    stripShort: `${DIST_M.PART_SHORT[p[2].part]} ${DIST_M.fmtA(p[2].ratingA)}`,
  });
  return { L, box, T, p };
};
const STATES = [
  ['A', '20'],
  ['B', '20'],
  ['B', '15'],
] as const;

describe('G-ART2-004 · Lesson 3: the strip’s tag never covers the cord’s tag; the rings stay apart', () => {
  it('at every phone size and state: the strip’s tag is clear to the right of the cord’s tag, on the strip', () => {
    for (const g of GLASS)
      for (const [c, sb] of STATES) {
        const { L, box, T } = tagsAt(g, c, sb);
        const at = `${g.phone} ${c}/${sb}`;
        assert.equal(DIST.overlaps(T.cord, T.strip), false, `${at}: the strip’s tag over the cord’s tag`);
        assert.ok(T.strip.x >= T.cord.x + T.cord.w + DIST.TAG_GAP_X - 0.01, `${at}: ${(T.strip.x - T.cord.x - T.cord.w).toFixed(1)} pt between the tags`);
        assert.ok(T.strip.x + T.strip.w <= box.strip.x + box.strip.w + 0.01, `${at}: the strip’s tag runs off the strip`);
        // the tag boxes counted are the real ones: the font's own widths
        assert.ok(OSWALD_MEDIUM.width(T.stripText, L.fs.part, 0.4) + 8 <= T.strip.w + 0.05, `${at}: strip tag wider than counted`);
        assert.ok(OSWALD_MEDIUM.width(`FEED ${c === 'A' ? 15 : 20} A`, L.fs.part, 0.4) + 8 <= T.cord.w + 0.05, `${at}: cord tag wider than counted`); // the tag reads FEED since Comp B F-0022 (owner 2026-12-16)
        assert.ok(Math.abs(T.strip.h - (L.fs.part * 1.25 + 2)) < 1e-9);
      }
  });
  it('the cord’s tag is clear under the breaker’s tag (the short layout ran 0.4 pt into it)', () => {
    for (const g of GLASS)
      for (const [c, sb] of STATES) {
        const { T } = tagsAt(g, c, sb);
        assert.equal(DIST.overlaps(T.cord, T.breaker), false, `${g.phone} ${c}/${sb}`);
        assert.ok(T.cord.y >= T.breaker.y + T.breaker.h + DIST.TAG_GAP_Y - 0.01, `${g.phone} ${c}/${sb}: ${(T.cord.y - T.breaker.y - T.breaker.h).toFixed(2)} pt`);
      }
    // the full layout keeps the cord's tag where it was (its own gap is larger than the least one)
    const { L, box, T } = tagsAt(GLASS[4], 'B', '20');
    assert.equal(L.mode, 'full');
    assert.ok(Math.abs(T.cord.y - (box.cordLabel.y - L.fs.part * 0.72 - 1)) < 1e-9);
    // the short layout lowers it by the 0.4 pt it overlapped and the 1 pt gap
    const short = tagsAt(GLASS[2], 'A', '20');
    assert.equal(short.L.mode, 'compact');
    assert.ok(Math.abs(short.T.cord.y - (short.box.cordLabel.y - short.L.fs.part * 0.72 - 1) - 1.39) < 0.02);
  });
  it('the full name is printed wherever it fits beside the cord’s tag; the short one only where it does not', () => {
    const got: Record<string, string> = {};
    for (const g of GLASS) for (const [c, sb] of STATES) got[`${g.phone} ${c}/${sb}`] = tagsAt(g, c, sb).T.stripText;
    for (const g of GLASS) {
      assert.equal(got[`${g.phone} A/20`], 'STRIP 15 A');
      assert.equal(got[`${g.phone} B/15`], 'STRIP 15 A');
    }
    assert.equal(got['360×640 B/20'], 'DISTRIBUTION 20 A');
    assert.equal(got['375×667 B/20'], 'DISTRIBUTION 20 A');
    assert.equal(got['375×812 B/20'], 'DISTRIBUTION 20 A');
    assert.equal(got['430×932 B/20'], 'DISTRIBUTION 20 A');
    // too short a strip for the full name beside the cord's tag: the page's own short word
    assert.equal(got['320×568 B/20'], 'DIST. 20 A');
    assert.equal(got['360×800 B/20'], 'DIST. 20 A');
    assert.match(read(`${GP}pages/Lesson03Page.tsx`), /'20 A DIST\.'/, 'the short word is the page’s own (the B STRIP readout)');
  });
  it('before the fix: centered on the whole strip, the strip’s tag covered the cord’s tag (the audit’s numbers)', () => {
    const old = (g: { w: number; h: number }, c: 'A' | 'B', sb: '20' | '15') => {
      const { L, box, T, p } = tagsAt(g, c, sb);
      const w = DIST.tagW(`${p[2].label} ${DIST_M.fmtA(p[2].ratingA)}`, L.fs.part);
      const strip: Rect = { x: box.strip.x + (box.strip.w - w) / 2, y: box.strip.y - 1 + (box.strip.h - T.strip.h) / 2, w, h: T.strip.h };
      const cord: Rect = { ...T.cord, w: DIST.tagW(`CORD ${DIST_M.fmtA(p[1].ratingA)}`, L.fs.part), y: box.cordLabel.y - L.fs.part * 0.72 - 1 }; // the tag then read CORD (FEED since 2026-12-16)
      return { x: Math.min(cord.x + cord.w, strip.x + strip.w) - Math.max(cord.x, strip.x), y: cord.y + cord.h - strip.y };
    };
    const a = old(GLASS[4], 'B', '20');
    assert.ok(Math.abs(a.x - 25.2) < 0.1 && Math.abs(a.y - 3.0) < 0.1, `375×812: ${a.x.toFixed(1)} × ${a.y.toFixed(1)}`);
    const b = old(GLASS[3], 'B', '20');
    assert.ok(Math.abs(b.x - 51.0) < 0.1 && Math.abs(b.y - 3.0) < 0.1, `360×800: ${b.x.toFixed(1)} × ${b.y.toFixed(1)}`);
    const c = old(GLASS[2], 'B', '20');
    assert.ok(Math.abs(c.x - 19.9) < 0.1 && Math.abs(c.y - 3.9) < 0.1, `375×667: ${c.x.toFixed(1)} × ${c.y.toFixed(1)}`);
  });
  it('RATCHET: the scene places the cord’s tag and the strip’s tag from laneTags', () => {
    const s = code(`${GP}art/distribution/scene.tsx`);
    assert.match(s, /const T = laneTags\(L, box, \{/);
    assert.match(s, /<View style=\{\[styles\.abs, \{ left: T\.cord\.x, top: T\.cord\.y \}\]\}>/);
    assert.match(s, /<View style=\{\[styles\.abs, styles\.center, \{ left: T\.stripArea\.x, top: T\.strip\.y - 1, width: T\.stripArea\.w, height: T\.strip\.h \+ 2 \}\]\}>\s*<Tag text=\{T\.stripText\}/);
    assert.doesNotMatch(s, /left: box\.strip\.x, top: box\.strip\.y - 1, width: box\.strip\.w/);
    // the tag the geometry counts is the tag the scene draws
    assert.match(s, /tag: \{ borderRadius: 3, borderWidth: 1, borderColor: 'transparent', paddingHorizontal: 3, flexShrink: 1 \}/);
    assert.match(s, /fontSize: fs, lineHeight: fs \* 1\.25, letterSpacing: 0\.4 \}\}/);
  });
});

describe('G-ART2-011 · Lesson 3: every cord is drawn before any card', () => {
  it('RATCHET: the cords are one pass, the cards the next, and a card’s group draws no cord', () => {
    const s = code(`${GP}art/distribution/scene.tsx`);
    const cords = s.indexOf('<Group key={`cord-${id}`}>');
    const cards = s.indexOf('<Shadow x={cell.x} y={cell.y}');
    const meter = s.indexOf('<MeterArt box={box}');
    assert.ok(cords > 0 && cards > cords && meter > cards, 'cords, then cards, then the meter');
    const cardPass = s.slice(s.indexOf('{placed.map(', cords + 1), meter);
    assert.doesNotMatch(cardPass, /box\.strip\.y \+ box\.strip\.h/, 'no cord inside the card pass');
    assert.equal((s.match(/p1=\{vec\(cell\.x \+ cell\.w \/ 2(?: - 0\.3 \* k)?, box\.strip\.y \+ box\.strip\.h\)\}/g) ?? []).length, 2, 'the cord (jacket and highlight) is drawn once');
  });
  it('a second-row card’s cord does pass behind the first-row card above it (why the order matters)', () => {
    const { box } = tagsAt(GLASS[4], 'A', '20');
    const first = box.cells[0];
    const fourth = box.cells[3];
    assert.ok(Math.abs(fourth.x - first.x) < 1e-9 && fourth.y > first.y + first.h, 'the fourth card is under the first');
    assert.ok(box.strip.y + box.strip.h < first.y, 'its cord starts above the first card');
  });
});

describe('G-ART2-018 · Lesson 3: the picked circuit’s tag wears the selection ring', () => {
  const s = code(`${GP}art/distribution/scene.tsx`);
  it('the stage takes the picked circuit as an OPTIONAL prop and hands it to that circuit’s words', () => {
    assert.match(s, /export function DistributionStage\(\{ w, h, st, picked \}: \{ w: number; h: number; st: DistStageState; picked\?: CircuitId \}\)/);
    assert.match(s, /<DistScene w=\{w\} h=\{S\.scene\.h\} st=\{st\} picked=\{picked\} \/>/);
    assert.match(s, /<LaneWords key=\{c\} c=\{c\} box=\{L\.lanes\[c\]\} L=\{L\} st=\{st\} picked=\{picked === c\} \/>/);
    assert.match(s, /function LaneWords\(\{ c, box, L, st, picked = false \}/);
  });
  it('the ring is the selected card’s ink, and it moves nothing (the -1 margin takes up the wider ring)', () => {
    assert.match(s, /<Tag text=\{`CIRCUIT \$\{c\}`\} weakest=\{false\} fs=\{fs\.title\} style=\{\[styles\.circuitTag, picked && styles\.circuitPicked\]\} \/>/);
    assert.match(s, /circuitPicked: \{ borderColor: INK\.sel, borderWidth: 2, margin: -1 \},/);
    assert.match(s, /color=\{sel \? INK\.sel : '#3a3d44'\}/, 'the same ink a selected card wears');
  });
  it('nothing new in the key: the key has no line for a selection', () => {
    assert.deepEqual(DIST_M.KEY_SYMBOLS, ['breaker', 'circuitTag', 'cord', 'strip', 'card', 'existing', 'weakest', 'total', 'notVerified']);
    assert.equal((LESSON_03.figure.key as string[]).length, 9);
  });
});

/* ── Lesson 9: the stage plan's RISK LABEL box ───────────────────────────── */

describe('G-ART2-005 / -021 · Lesson 9: the RISK LABEL box', () => {
  const TITLES = ['ROUTE A', 'ROUTE B', 'ROUTE C', 'ROUTE D', 'THE GUITAR LINE', 'THE POWER TRAY', 'THE POWER REEL'];
  const WORDS = [...Object.values(RISK_LABEL as Record<string, string>), 'ESCALATE: NO ALLOWED ROUTE', 'A HEAT ISSUE, NOT NOISE'];
  const inner = (k: number) => (PLAN.RISK_BOX.w - 12) * k;
  it('the names and risk words tested are the page’s own', () => {
    const p = read(`${GP}pages/Lesson09Page.tsx`);
    for (const t of TITLES.slice(4)) assert.ok(p.includes(`'${t}'`), t);
    assert.ok(p.includes('`ROUTE ${r.letter}`'));
    for (const w of WORDS.slice(-2)) assert.ok(p.includes(`'${w}'`), w);
  });
  it('the first line is always ONE line inside the box, at the 9 pt floor, for every card at every width', () => {
    for (const { phone, k } of FIG_K)
      for (const title of TITLES)
        for (const word of WORDS) {
          const f = PLAN.riskLabelFit(title, word, k);
          if (f.head == null) continue;
          const real = OSWALD_MEDIUM.width(f.head, 9, f.headSpacing);
          assert.ok(real + PLAN.RISK_HEAD_SPARE <= inner(k) + 0.01, `${phone}: “${f.head}” is ${real.toFixed(1)} pt in ${inner(k).toFixed(1)}`);
          assert.ok(f.head === `RISK LABEL · ${title}` || f.head === title, f.head);
        }
  });
  it('what each width prints for the three long names (it wrapped at 360: 117.6 pt in 112.3)', () => {
    const at = (phone: number, title: string) => PLAN.riskLabelFit(title, 'HIGHER RISK', FIG_K.find((x) => x.phone === phone)!.k);
    assert.ok(OSWALD_MEDIUM.width('RISK LABEL · THE POWER TRAY', 9, 0.4) > inner(326 / 360), 'the old line did not fit at 360');
    for (const title of TITLES.slice(4)) {
      assert.deepEqual(at(430, title), { head: `RISK LABEL · ${title}`, headSpacing: 0.4, wordLines: 1 }, `430 ${title}`);
      assert.deepEqual(at(375, title), { head: `RISK LABEL · ${title}`, headSpacing: 0, wordLines: 1 }, `375 ${title}`);
      assert.deepEqual(at(360, title), { head: `RISK LABEL · ${title}`, headSpacing: 0, wordLines: 1 }, `360 ${title}`);
      assert.deepEqual(at(320, title), { head: title, headSpacing: 0.4, wordLines: 1 }, `320 ${title}`);
    }
    // a route's short name always fits whole, with its letter spacing
    for (const { phone } of FIG_K) assert.deepEqual(at(phone, 'ROUTE A'), { head: 'RISK LABEL · ROUTE A', headSpacing: 0.4, wordLines: 1 }, `${phone}`);
  });
  it('risk words take two lines only where one 9 pt line cannot hold them, and then they fit the box', () => {
    for (const { phone, k } of FIG_K)
      for (const word of WORDS) {
        const f = PLAN.riskLabelFit('THE POWER TRAY', word, k);
        const one = OSWALD_SEMIBOLD.width(word, 9) + PLAN.RISK_WORD_SPARE <= inner(k);
        assert.equal(f.wordLines, one ? 1 : 2, `${phone} “${word}”`);
        // one line is only ever promised with room to spare; two lines hold any of the risk words
        if (f.wordLines === 2) assert.ok(wrap(OSWALD_SEMIBOLD, word, 9, inner(k)).length <= 2, `${phone} “${word}”`);
        const lines = (f.head == null ? 0 : Math.max(9, 9 * k) * 1.2) + (f.wordLines === 2 ? 2 * 9 * 1.2 : Math.max(9, 11 * k) * 1.2);
        assert.ok(4 * k + lines <= PLAN.RISK_BOX.h * k + 0.01, `${phone} “${word}”: ${lines.toFixed(1)} pt of lines in a ${(PLAN.RISK_BOX.h * k).toFixed(1)} pt box`);
      }
    // the one case: 111.0 pt in 98.5 pt on a 320 pt wide phone
    assert.deepEqual(PLAN.riskLabelFit('THE POWER TRAY', 'ESCALATE: NO ALLOWED ROUTE', 286 / 360), { head: null, headSpacing: 0, wordLines: 2 });
    assert.deepEqual(wrap(OSWALD_SEMIBOLD, 'ESCALATE: NO ALLOWED ROUTE', 9, inner(286 / 360)), ['ESCALATE: NO ALLOWED', 'ROUTE']);
    // 360: one line fits by 1.3 pt only (111.0 in 112.3), so two lines are allowed and the first line stays
    assert.deepEqual(PLAN.riskLabelFit('THE POWER TRAY', 'ESCALATE: NO ALLOWED ROUTE', 326 / 360), { head: 'RISK LABEL · THE POWER TRAY', headSpacing: 0, wordLines: 2 });
    assert.deepEqual(wrap(OSWALD_SEMIBOLD, 'ESCALATE: NO ALLOWED ROUTE', 9, inner(326 / 360)), ['ESCALATE: NO ALLOWED ROUTE']);
    assert.equal(PLAN.riskLabelFit('THE POWER TRAY', 'ESCALATE: NO ALLOWED ROUTE', 341 / 360).wordLines, 1);
    // every other risk word is one line at every width
    for (const { phone, k } of FIG_K) for (const word of WORDS.filter((x) => !x.startsWith('ESCALATE'))) assert.equal(PLAN.riskLabelFit('ROUTE A', word, k).wordLines, 1, `${phone} “${word}”`);
  });
  it('RATCHET: the scene prints what the fit says, and leaves the hint alone', () => {
    const s = code(`${GP}art/stagePlan/scene.tsx`);
    assert.match(s, /const fit = risk \? riskLabelFit\(risk\.title, risk\.word, k\) : null;/);
    assert.match(s, /const head = fit \? fit\.head : 'RISK LABEL';/);
    assert.match(s, /<Text allowFontScaling=\{false\} \{\.\.\.fitValue\(figFont\(9, k\)\)\} style=\{\{ color: INK\.muted, fontFamily: fonts\.oswaldMedium, fontSize: figFont\(9, k\), lineHeight: figFont\(9, k\) \* 1\.2, letterSpacing: fit \? fit\.headSpacing : 0\.4 \}\}>/);
    assert.match(s, /\{risk && fit && fit\.wordLines === 2 \? \(\s*<Text allowFontScaling=\{false\} numberOfLines=\{2\} style=\{\{ color: risk\.color, fontFamily: fonts\.oswaldSemiBold, fontSize: 9, lineHeight: 9 \* 1\.2 \}\}>/);
    assert.match(s, /\{risk \? risk\.word : hint\}<\/Text>/, 'the hint is still printed as it was (owner question F7)');
    assert.doesNotMatch(s, /\{risk \? `RISK LABEL · \$\{risk\.title\}` : 'RISK LABEL'\}/);
  });
  it('the plan itself is untouched: the routes, badges and devices are where they were', () => {
    assert.deepEqual(
      PLAN.ROUTES.map((r: { letter: string; d: string; badge: { x: number; y: number } }) => [r.letter, r.d, r.badge.x, r.badge.y]),
      [
        ['A', 'M250 58 V116 H84 V344 H120', 170, 116],
        ['B', 'M250 46 V24 H26 V362 H150 V350', 140, 24],
        ['C', 'M256 52 H268 V290 H210 V314', 268, 92],
        ['D', 'M254 47 H292 V304 H224 V314', 292, 180],
      ],
    );
    assert.deepEqual(PLAN.RISK_BOX, { x: 104, y: 64, w: 136, h: 40 });
    assert.deepEqual(PLAN.BOX, { w: 360, h: 372 });
  });
});

/* ── Lesson 12: the job timeline ─────────────────────────────────────────── */

describe('G-ART2-007 / -008 · Lesson 12: the words stay inside their cards', () => {
  /** A label's box on screen: the design width × the scale, grown by the 9 pt floor (pages/DecisionCards FigLabels). */
  const boxW = (w: number, k: number) => w * k * (Math.max(9, 9 * k) / (9 * k));
  const fs = (k: number) => Math.max(9, 9 * k);
  it('every checklist line ends inside its column at 360 and wider (“Share the power plan” passed it by 1.4 pt at 360)', () => {
    for (const { phone, k } of FIG_K.filter((x) => x.phone >= 360))
      for (const c of JOB.COLUMNS as { x: number; items: string[] }[])
        for (const t of c.items) {
          const lines = wrap(BARLOW_MEDIUM, t, fs(k), boxW(JOB.ITEM_TEXT_W, k));
          assert.ok(lines.length <= 2, `${phone} “${t}”: ${lines.length} lines`);
          for (const l of lines) {
            const end = (c.x + 24) * k + BARLOW_MEDIUM.width(l, fs(k));
            assert.ok(end <= (c.x + JOB.COL.w) * k, `${phone} “${l}” ends ${(end - (c.x + JOB.COL.w) * k).toFixed(1)} pt past its column`);
          }
        }
    // the old box (86) kept the line whole, and it passed the column at 360
    const k = 326 / 360;
    assert.deepEqual(wrap(BARLOW_MEDIUM, 'Share the power plan', 9, boxW(86, k)), ['Share the power plan']);
    assert.ok(24 * k + BARLOW_MEDIUM.width('Share the power plan', 9) - JOB.COL.w * k > 1.3);
    assert.deepEqual(wrap(BARLOW_MEDIUM, 'Share the power plan', 9, boxW(JOB.ITEM_TEXT_W, k)), ['Share the power', 'plan']);
    assert.equal(JOB.ITEM_TEXT_W, 80);
    // two lines of a checklist item fit its row at every width
    for (const { phone, k: kk } of FIG_K) assert.ok(2 * fs(kk) * 1.22 <= JOB.ITEM.step * kk, `${phone}`);
  });
  it('every checklist label uses that width (no line keeps the old one)', () => {
    const items = (JOB.COLUMNS as { items: string[] }[]).flatMap((c) => c.items);
    for (const t of items) assert.equal((JOB.LABELS as { text: string; w: number }[]).find((l) => l.text === t)!.w, JOB.ITEM_TEXT_W, t);
    assert.doesNotMatch(code(`${GP}art/jobTimeline/geometry.ts`), /COL\.w - 28/);
  });
  it('the EMERGENCY card holds every line at every width: inside its right edge, above its bottom edge', () => {
    assert.equal(JOB.EMERGENCY_TEXT_W, 156);
    for (const { phone, k } of FIG_K) {
      (JOB.EMERGENCY_LINES as string[]).forEach((t, i) => {
        const lines = wrap(BARLOW_MEDIUM, t, fs(k), boxW(JOB.EMERGENCY_TEXT_W, k));
        assert.equal(lines.length, i === 4 ? 2 : 1, `${phone} “${t}”`);
        for (const l of lines) {
          const end = (JOB.EMERGENCY.x + 10) * k + BARLOW_MEDIUM.width(l, fs(k));
          assert.ok(end <= (JOB.EMERGENCY.x + JOB.EMERGENCY.w) * k, `${phone} “${l}” ends ${(end - (JOB.EMERGENCY.x + JOB.EMERGENCY.w) * k).toFixed(1)} pt past the card`);
        }
        const bottom = (JOB.EMERGENCY.y + 30 + i * 18) * k + lines.length * fs(k) * 1.22;
        assert.ok(bottom + 3 <= (JOB.EMERGENCY.y + JOB.EMERGENCY.h) * k, `${phone} “${t}” ends ${((JOB.EMERGENCY.y + JOB.EMERGENCY.h) * k - bottom).toFixed(1)} pt above the card’s bottom`);
        // a line never runs into the next one
        if (i < 4) assert.ok(lines.length * fs(k) * 1.22 <= 18 * k + 0.01 || lines.length === 1, `${phone} “${t}”`);
      });
    }
    assert.deepEqual(wrap(BARLOW_MEDIUM, JOB.EMERGENCY_LINES[4], 9, 156), ['First aid only once the power is', 'confirmed off.']);
    // the old box (170) broke after “confirmed”, and that line passed the card at 360
    assert.deepEqual(wrap(BARLOW_MEDIUM, JOB.EMERGENCY_LINES[4], 9, 170), ['First aid only once the power is confirmed', 'off.']);
    assert.ok(14 * (326 / 360) + BARLOW_MEDIUM.width('First aid only once the power is confirmed', 9) - 190 * (326 / 360) > 4.5);
  });
  it('the two cards are 134 tall, side by side, inside a 344 tall drawing', () => {
    assert.equal(JOB.EMERGENCY.h, 134);
    assert.equal(JOB.REPORT.h, 134);
    assert.equal(JOB.EMERGENCY.y, JOB.REPORT.y);
    assert.deepEqual(JOB.BOX, { w: 360, h: 344 });
    assert.equal(JOB.BOX.h - (JOB.EMERGENCY.y + JOB.EMERGENCY.h), 4, 'the same 4 units under the cards as beside them');
    // the report card's six lines and rules are where they were, inside the taller card
    const last = (JOB.LABELS as { text: string; y: number }[]).find((l) => l.text === JOB.REPORT_LINES[5])!;
    assert.equal(last.y, JOB.REPORT.y + 28 + 5 * 15.5);
    assert.ok(last.y + 12 < JOB.REPORT.y + JOB.REPORT.h);
  });
});

/* ── Lesson 5: the protection figure ─────────────────────────────────────── */

describe('G-ART2-012 · Lesson 5: the spike stands on the wave', () => {
  it('both feet are on the trace; the right one is 6.3 units higher than the left (both were on the center line)', () => {
    const [l, r] = PROT.spikeFeet();
    const mid = PROT.SPD.y + PROT.SPD.h * 0.64;
    assert.ok(Math.abs(l.y - PROT.spdWaveY(l.x)) < 1e-9 && Math.abs(r.y - PROT.spdWaveY(r.x)) < 1e-9);
    assert.ok(Math.abs(mid - r.y - 7) < 0.01, `right foot ${(mid - r.y).toFixed(2)} above the center line`);
    assert.ok(Math.abs(mid - l.y - 0.72) < 0.02, `left foot ${(mid - l.y).toFixed(2)} above the center line`);
    assert.ok(Math.abs(r.x - l.x - 8) < 1e-9);
  });
  it('spdWaveY is the trace spikeWave draws', () => {
    const w = PROT.spikeWave();
    const pts = [...(w.base as string).matchAll(/[ML]([\d.]+) ([\d.]+)/g)].map((m) => ({ x: Number(m[1]), y: Number(m[2]) }));
    assert.equal(pts.length, 61);
    for (const p of pts) assert.ok(Math.abs(PROT.spdWaveY(p.x) - p.y) < 0.02, `x ${p.x}`);
  });
  it('the dashed spike and the clamped one both start and end at those feet, and rise from them', () => {
    const w = PROT.spikeWave();
    const [l, r] = PROT.spikeFeet();
    for (const d of [w.spike, w.clipped] as string[]) {
      const pts = [...d.matchAll(/[ML]([\d.]+) ([\d.]+)/g)].map((m) => ({ x: Number(m[1]), y: Number(m[2]) }));
      assert.ok(Math.abs(pts[0].x - l.x) < 0.01 && Math.abs(pts[0].y - l.y) < 0.01, d);
      const end = pts[pts.length - 1];
      assert.ok(Math.abs(end.x - r.x) < 0.01 && Math.abs(end.y - r.y) < 0.01, d);
      for (const p of pts.slice(1, -1)) assert.ok(p.y < r.y && p.y < l.y, 'the peak is above both feet');
    }
  });
});

describe('G-ART2-013 · Lesson 5: “then choose” comes before the three choices', () => {
  it('the words are first, at the left; the chips follow in order and stay inside the strip', () => {
    assert.deepEqual(PROT.VERDICT_LEAD, { text: 'then choose', x: 12, w: 62 });
    assert.deepEqual(
      (PROT.VERDICTS as { text: string; x: number; w: number }[]).map((v) => [v.text, v.x, v.w]),
      [
        ['KEEP', 78, 54],
        ['REMOVE', 138, 68],
        ['ESCALATE', 212, 82],
      ],
    );
    const V = PROT.VERDICTS as { x: number; w: number }[];
    for (let i = 1; i < V.length; i++) assert.equal(V[i].x - (V[i - 1].x + V[i - 1].w), 6, 'the same 6 units between chips as before');
    const panel = (PROT.PANELS as { id: string; x: number; w: number }[]).find((p) => p.id === 'inspect')!;
    assert.ok(V[2].x + V[2].w <= panel.x + panel.w - 8);
  });
  it('the words end before the first chip at every width (they stay 9 pt while the chips shrink)', () => {
    for (const { phone, k } of FIG_K) {
      const f = Math.max(9, 9 * k);
      const end = PROT.VERDICT_LEAD.x * k + BARLOW_MEDIUM.width('then choose', f);
      assert.ok(end + 3 <= PROT.VERDICTS[0].x * k, `${phone}: ${(PROT.VERDICTS[0].x * k - end).toFixed(1)} pt before KEEP`);
      assert.ok(BARLOW_MEDIUM.width('then choose', f) <= PROT.VERDICT_LEAD.w * k * (f / (9 * k)), `${phone}: one line`);
    }
  });
  it('in the label list the words come before the chips’ own words, once', () => {
    const texts = (PROT.LABELS as { text: string; x: number }[]).map((l) => l.text);
    assert.equal(texts.filter((t) => t === 'then choose').length, 1);
    assert.ok(texts.indexOf('then choose') < texts.indexOf('KEEP'));
    assert.equal((PROT.LABELS as { text: string; x: number }[]).find((l) => l.text === 'then choose')!.x, 12);
  });
});

/* ── Lesson 2: the connector faces ───────────────────────────────────────── */

describe('G-ART2-020 · Lesson 2: the locking connector’s PE letters clear the blade’s bent tip', () => {
  it('the label is 3 units lower (75), and the tip ends above it even on a 320 pt wide phone', () => {
    const pe = (CONN.LABELS as { text: string; x: number; y: number }[]).filter((l) => l.text === 'PE' && l.x === CONN.LOCK.cx);
    assert.equal(pe.length, 1);
    assert.equal(pe[0].y, 75);
    const tipY = CONN.LOCK.cy + CONN.LOCK.rSlot * Math.sin((CONN.LOCK.pe.tipAt * Math.PI) / 180);
    for (const { phone, k } of FIG_K) assert.ok((pe[0].y - tipY) * k >= 4.9, `${phone}: ${((pe[0].y - tipY) * k).toFixed(1)} pt from the tip’s end to the label’s box`);
    // and it still sits above the L / N line and inside the face
    const ln = (CONN.LABELS as { text: string; x: number; y: number }[]).find((l) => l.text === 'L / N' && l.x === CONN.LOCK.cx)!;
    assert.ok(pe[0].y + 14 < ln.y);
    assert.ok(pe[0].y + 14 < CONN.LOCK.cy + CONN.LOCK.rFace);
  });
  it('the C13 / C14 face’s PE letters are where they were (that face is not touched); the plug’s follow its ground pin', () => {
    const L = CONN.LABELS as { text: string; x: number; y: number }[];
    // Owner answer A2 (2026-12-15): the NEMA 5-15 plug's ground pin moved up 4.8 units to its true
    // distance from the blades, and its PE letters with it (y 102 → 97.2: still 1 unit under the pin).
    assert.deepEqual(L.filter((l) => l.text === 'PE').map((l) => [l.x, l.y]), [
      [60, 97.2],
      [186, 62],
      [300, 75],
    ]);
  });
});

/* ── the key strip ───────────────────────────────────────────────────────── */

describe('G-ART2-022 · the key strip’s end row follows the full-screen text scale', () => {
  it('RATCHET: the shared key strip (Lessons 7, 8, 10) scales its end row’s left padding', () => {
    const s = code(`${GP}art/sharedB/parts.tsx`);
    assert.match(s, /<Text allowFontScaling=\{false\} style=\{\[styles\.keyEnd, \{ fontSize: 9\.5 \* ts, paddingLeft: 8 \* ts \}\]\}>END OF THE KEY<\/Text>/);
  });
  it('inline (text scale 1) the row is exactly as it was: 8 pt', () => {
    assert.match(code(`${GP}art/sharedB/parts.tsx`), /keyEnd: \{ paddingLeft: 8, paddingVertical: 3,/);
    assert.equal(8 * 1, 8);
  });
});
