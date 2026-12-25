/**
 * Lines that lost their ends on a phone (found in the look-over before OTA 23,
 * 2026-12-25). Two causes, both fixed in the layout, no wording touched:
 *   • the badge under a lab's display was held to two lines;
 *   • three KEY lines of the Safety drawings (Lessons 2 and 7) need three rows
 *     on a phone, and the key strip drew two at most.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { keyLayout, stageSplit, keyTextW, KEY_FS } from '../src/screens/lab/grounding/art/keyStripA/geometry.ts';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const LAB = 'src/screens/lab/';
const LONG = [
  'Model banner: recommended occupational exposure model, not a legal compliance meter',
  'Condition tags: UNKNOWN RATING, POOR FOOTING, WIND, IMPACT, HEIGHT CHANGE',
  'Model banner: idealized and conceptual, not an equipment calculator',
];

describe('a badge keeps its whole sentence', () => {
  it('up to four lines, and it still shrinks a little before it could cut', () => {
    assert.match(read(`${LAB}rack/RackUnit.tsx`), /<Text style=\{styles\.badgeStrip\} numberOfLines=\{4\} adjustsFontSizeToFit minimumFontScale=\{0\.85\}>/);
  });
});

describe('a Safety KEY line gets a third row where two cannot hold it', () => {
  it('the three lines are still in the lessons', () => {
    const src = read(`${LAB}safety/data/lesson02.ts`) + read(`${LAB}safety/data/lesson07.ts`);
    for (const l of LONG) assert.ok(src.includes(l), l);
  });
  it('on a phone glass each has three rows, and the rows under it move down', () => {
    for (const w of [320, 353, 390, 412]) {
      const items = [LONG[0], 'Short', LONG[1], LONG[2]];
      const L = keyLayout(w - 22, 1, items.length, items, keyTextW, 3);
      for (const c of L.cells) {
        const textW = c.x + c.w - c.textX - 2;
        const want = Math.min(3, Math.ceil(keyTextW(items[c.i], KEY_FS) / textW));
        assert.equal(c.lines, want, `${w}: ${items[c.i]}`);
      }
      assert.ok(L.cells[1].y >= L.cells[0].y + 15 * L.cells[0].lines - 1e-9);
    }
  });
  it('opt-in: without it the layout is the two-row one, so no other lab moves', () => {
    const items = [LONG[0], 'Short'];
    assert.deepEqual(keyLayout(300, 1, 2, items).cells.map((c) => c.lines), [2, 1]);
  });
  it('the drawing over the key keeps its size on every phone', () => {
    const items = [...LONG, 'Short', 'Another short one', 'A third'];
    for (const w of [298, 331, 353, 390]) for (const h of [220, 260, 320, 388, 460]) {
      const two = stageSplit(w, h, 1, items.length, items, 150);
      const three = stageSplit(w, h, 1, items.length, items, 150, keyTextW, 3);
      if (three.layout.height > h * 0.4 && two.layout.height > h * 0.4) assert.equal(three.scene.h, two.scene.h, `${w} × ${h}`);
      assert.ok(three.scene.h >= h * 0.55 - 1e-9, `${w} × ${h}`);
    }
  });
  it('both Safety drawings ask for it, and the strip draws as many lines as the row has', () => {
    for (const f of ['c_exposure', 'c_stability']) assert.match(read(`${LAB}safety/art/${f}/scene.tsx`), /stageSplit\([^\n]*, keyTextW, 3\)/, f);
    assert.match(read(`${LAB}grounding/art/keyStripA/scene.tsx`), /c\.lines > 1 \? \{ numberOfLines: c\.lines \}/);
  });
});
