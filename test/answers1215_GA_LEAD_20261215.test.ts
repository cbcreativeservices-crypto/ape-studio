/**
 * Owner answers of 2026-12-15 (tap choices), the two Grounding changes that
 * live outside the lesson data and the guide text files (fixer GA handed them
 * to the lead):
 *
 *   T9   Lesson 8: the meter word for a lower, still present hum is
 *        SOME HUM REMAINS (it read LOWER HUM, STILL THERE, which is untrue
 *        when the hum has just gone UP from NEGLIGIBLE). The word is printed
 *        by engine/hum.ts; the lesson's guide step and the screen guide quote
 *        it, character for character.
 *   F7   Lesson 9: the hint under an open, unanswered card is
 *        "<CARD NAME>: the right answer shows its risk." It takes two lines in
 *        the RISK LABEL box at 360 and 375 pt wide for every card name, also
 *        with 3 pt less room than computed (the old hint took three lines for
 *        the three long names at 360).
 *
 * Source is read as text (line endings normalised); widths come from the font
 * file itself.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const GP = 'src/screens/lab/grounding/';
const code = (rel: string) => readFileSync(join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n');

/* ── the real font: advance widths from the TTF (cmap 4 / 12 + hmtx) ─────── */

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

const BARLOW_MEDIUM = font('barlow/500Medium/Barlow_500Medium.ttf');

describe('T9 · Lesson 8: the meter prints SOME HUM REMAINS (owner 2026-12-15)', () => {
  const hum = code(`${GP}engine/hum.ts`);
  it('the engine’s word', () => {
    assert.ok(hum.includes("const word = kind === 'none' ? 'NEGLIGIBLE' : kind === 'radio' ? 'RADIO BUZZ' : humLevel >= 0.75 ? 'AUDIBLE HUM' : 'SOME HUM REMAINS';"));
    assert.ok(!hum.includes('LOWER HUM'));
  });
  it('the guide lines quote the same word, and the old word is nowhere in the lab', () => {
    assert.ok(code(`${GP}data/lesson08.ts`).includes('the meter rises from NEGLIGIBLE to SOME HUM REMAINS.'));
    const g = code(`${GP}groundingScreenGuidesB.ts`);
    assert.ok(g.includes('SOME HUM REMAINS or RADIO BUZZ.') && g.includes('the meter reads SOME HUM REMAINS.'));
    for (const f of ['engine/hum.ts', 'data/lesson08.ts', 'groundingScreenGuidesB.ts', 'pages/Lesson08Page.tsx', 'art/groundLoop/model.ts', 'art/groundLoop/scene.tsx'])
      assert.ok(!code(GP + f).includes('STILL THERE'), f);
  });
});

describe('F7 · Lesson 9: the open-card hint takes two lines in the RISK LABEL box (owner 2026-12-15)', () => {
  const page = code(`${GP}pages/Lesson09Page.tsx`);
  const geo = code(`${GP}art/stagePlan/geometry.ts`);
  const scene = code(`${GP}art/stagePlan/scene.tsx`);
  const TAIL = ': the right answer shows its risk.';
  it('the hint, as the page builds it', () => {
    assert.ok(page.includes('const hint = open ? `${shortName(open.id)}' + TAIL + '` : PLAN_HINT;'));
    assert.ok(!page.includes('shows the risk words.'));
  });
  it('the box and the font this measures are the scene’s own', () => {
    assert.match(geo, /export const RISK_BOX = \{ x: 104, y: 64, w: 136, h: 40 \} as const;/);
    assert.ok(scene.includes('width: (RISK_BOX.w - 12) * k'));
    assert.ok(scene.includes('fontFamily: risk ? fonts.oswaldSemiBold : fonts.barlowMedium, fontSize: figFont(risk ? 11 : 9.5, k)'));
  });
  it('every card name: two lines at 360 and 375 pt wide, also with 3 pt less room', () => {
    // The names the page gives the box: ROUTE A to D, and the three cards that are not a route.
    const short = [...page.matchAll(/l09_card_\w+: '([A-Z ]+)',/g)].map((m) => m[1]);
    assert.deepEqual(short, ['THE GUITAR LINE', 'THE POWER TRAY', 'THE POWER REEL']);
    const names = ['ROUTE A', 'ROUTE B', 'ROUTE C', 'ROUTE D', ...short];
    for (const phone of [360, 375]) {
      const k = (phone - 34) / 360; // a card figure is the phone less 34 pt, in a 360-unit box
      const fs = Math.max(9, 9.5 * k); // figFont(9.5, k)
      const w = (136 - 12) * k;
      for (const n of names) {
        for (const less of [0, 3]) assert.ok(wrap(BARLOW_MEDIUM, n + TAIL, fs, w - less).length <= 2, `${phone} pt wide, ${less} pt less: “${n}${TAIL}”`);
      }
      // head line (one line) + two hint lines fit the box's height
      assert.ok(Math.max(9, 9 * k) * 1.2 + 2 * fs * 1.2 <= (40 - 4) * k, `${phone}: three lines of text fit the box`);
      // the old hint took three lines for the long names at 360
      if (phone === 360) assert.equal(wrap(BARLOW_MEDIUM, 'THE POWER REEL: the right answer shows the risk words.', fs, w).length, 3);
    }
  });
});
