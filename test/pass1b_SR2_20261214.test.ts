/**
 * Pro Audio Safety Lab — pins for the pass-1 redo fixes of fixer SR2
 * (2026-12-14): the drawings of Lessons 1, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 14
 * (findings PASS1B_S-ART2 and three rows of PASS1B_S-TXT2).
 *
 *   S-ART2-003 = S-TXT2-001  the short response tag is NO USE + NOTIFY, never
 *                  REMOVE (it also sits under the locked switch);
 *   S-ART2-002     a critical item's name breaks clear of the stop mark;
 *   S-TXT2-027     Lesson 9 cues and Lesson 10 tags show for the cards the
 *                  page says are answered right (an optional prop; without it
 *                  they show after any choice, as before);
 *   S-TXT2-004     the THUNDER CLOCK reads 20 MIN on the "Thunder again" step
 *                  until that card is right, then BACK TO 0 (optional prop);
 *   S-ART2-011     the clock's idle reading is one line: NONE YET;
 *   S-ART2-004     the mouse is inside the reach area, the controller outside;
 *   S-ART2-005 / -025 / -026 / -027  the theater map: the alternative route
 *                  stops under the E2 chip; LOADING DOCK and ASSEMBLY AREA are
 *                  two lines inside their boxes; the E3 chip is beside its
 *                  door; the AL marker is clear of the alarm box;
 *   S-ART2-007 / -035  Lesson 4: every controls line wraps inside its panel;
 *                  the zone panel's note stays above the panel's border;
 *   S-ART2-009 / -010  no cable crosses a seat (Lessons 6 and 1);
 *   S-ART2-018 / -019  Lesson 3: no RELATIVE label; listening = three green
 *                  segments;
 *   S-ART2-028     the Lesson 11 "Break or role swap" swatch is the pill as drawn;
 *   S-ART2-031 / -032 / -034 / -038  label boxes and places (Lessons 5, 8, 6);
 *   S-ART2-039     Lessons 9 to 13: the spoken label carries the state words
 *                  that are showing, and never a cue or tag that is not.
 *
 * Word widths are the measured widths at 9 pt in the app's own fonts (Oswald
 * 500 with 0.4 letter spacing), taken with the reader's script on 2026-12-14;
 * they are scaled up linearly for a larger font, which over-estimates slightly.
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

const A = '../src/screens/lab/safety/art/';
const AP = 'src/screens/lab/safety/art/';
const ITEMS = await import(`${A}b_items/geometry.ts`);
const SCENES = await import(`${A}b_scenes/geometry.ts`);
const FEST = await import(`${A}b_festival/geometry.ts`);
const ERGO = await import(`${A}b_ergo/geometry.ts`);
const TALK = await import(`${A}b_conversation/geometry.ts`);
const THEATER = await import(`${A}b_theater/geometry.ts`);
const PPE = await import(`${A}ppePanels/geometry.ts`);
const VENUE = await import(`${A}venuePlan/geometry.ts`);
const ROOM = await import(`${A}rehearsalRoom/geometry.ts`);
const MON = await import(`${A}monitorPath/geometry.ts`);
const LOADIN = await import(`${A}loadIn/geometry.ts`);
const DOCKROUTE = await import(`${A}dockRoute/geometry.ts`);

type Label = { x: number; y: number; text: string; fs?: number; align?: 'left' | 'center' | 'right'; w?: number };
type Box = { x: number; y: number; w: number; h: number };

/** The drawing's scale on a 320 / 360 / 375 / 430 pt phone (column = screen − 34; every box here is 360 wide). */
const PHONES: readonly (readonly [number, number])[] = [[320, 286 / 360], [360, 326 / 360], [375, 341 / 360], [430, 396 / 360]];
/** From 360 up (a 320 pt phone is an open owner question, A6). */
const FROM_360 = PHONES.filter(([p]) => p >= 360);
/** FigLabels' maths (grounding/pages/DecisionCards.tsx): words at max(9, fs × k) pt; lines 1.22 × that. */
const ptOf = (fs: number, k: number) => Math.max(9, fs * k);
/** A line's height in design units. */
const lineU = (fs: number, k: number) => (ptOf(fs, k) * 1.22) / k;
/** A word's width in design units, from its measured width at 9 pt. */
const wordU = (pt9: number, fs: number, k: number) => (pt9 * (ptOf(fs, k) / 9)) / k;
/** The label box's width in pt (it grows with the 9 pt floor, so the line breaks stay as designed). */
const boxPt = (w: number, fs: number, k: number) => w * k * (ptOf(fs, k) / (fs * k));
/** Where the letters end, top to bottom (the reader's rule: 18 % in from the top, 12 % up from the bottom). */
const inkBottom = (y: number, lines: number, fs: number, k: number) => y + lines * lineU(fs, k) - 0.12 * lineU(fs, k);

const W9 = { NO_USE_NOTIFY: 64.2, NONE_YET: 36.2, MIN_20: 27.4, PANEL_BARRIER: 65.4, OPEN_PANEL: 46.7, RAISE_IT_HERE: 54.5, RISER: 22.9, ASSEMBLY: 40.0, LOADING: 33.8, BREAKER: 34.5 } as const;

/** A path of M / H / V / L / Q commands as points 0.5 units apart. */
function samplePath(d: string): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  let x = 0;
  let y = 0;
  const line = (x1: number, y1: number) => {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x, y1 - y) / 0.5));
    for (let i = 1; i <= n; i++) out.push({ x: x + ((x1 - x) * i) / n, y: y + ((y1 - y) * i) / n });
    x = x1;
    y = y1;
  };
  for (const m of d.matchAll(/([MHVLQ])\s*([-\d.\s]+)/g)) {
    const v = m[2].trim().split(/\s+/).map(Number);
    if (m[1] === 'M') {
      x = v[0];
      y = v[1];
      out.push({ x, y });
    } else if (m[1] === 'H') line(v[0], y);
    else if (m[1] === 'V') line(x, v[0]);
    else if (m[1] === 'L') line(v[0], v[1]);
    else {
      const [cx, cy, x1, y1] = v;
      const x0 = x;
      const y0 = y;
      for (let i = 1; i <= 24; i++) {
        const t = i / 24;
        out.push({ x: (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1, y: (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1 });
      }
      x = x1;
      y = y1;
    }
  }
  return out;
}
const inside = (p: { x: number; y: number }, b: Box, pad = 0) => p.x > b.x - pad && p.x < b.x + b.w + pad && p.y > b.y - pad && p.y < b.y + b.h + pad;
const label = (labels: readonly Label[], text: string): Label => {
  const l = labels.find((q) => q.text === text);
  assert.ok(l, `no label "${text}"`);
  return l;
};

describe('S-ART2-003 = S-TXT2-001 Lesson 10: the short tag is NO USE + NOTIFY', () => {
  it('the response word, on every tile that carries it and in the legend', () => {
    assert.equal(ITEMS.RESPONSE.remove.word, 'NO USE + NOTIFY');
    const tags: Label[] = ITEMS.tagLabels(() => true);
    const carriers = ITEMS.ITEMS.filter((x: { response: string }) => x.response === 'remove');
    assert.equal(tags.filter((t) => t.text === 'NO USE + NOTIFY').length, carriers.length);
    assert.ok(carriers.some((x: { cardId: string }) => x.cardId === 's10_card_lockout'), 'the locked switch carries it');
    assert.ok(ITEMS.LABELS.some((l: Label) => l.text === 'NO USE + NOTIFY'), 'the legend');
  });
  it('no drawing string says REMOVE any more: the tag, the legend, the KEY chip, the spoken words', () => {
    for (const f of ['b_items/geometry.ts', 'b_items/scene.tsx']) assert.doesNotMatch(code(`${AP}${f}`), /'[^'\n]*REMOVE[^'\n]*'/, f);
    assert.deepEqual(ITEMS.KEY_SWATCHES[1], { kind: 'chip', text: 'NO USE', color: ITEMS.RESPONSE.remove.color });
    assert.doesNotMatch(ITEMS.tagWords(() => true), /remove/i);
    assert.match(ITEMS.tagWords(() => true), /item 10, NO USE and NOTIFY/);
  });
  it('it is one line inside its tile on a 320, 360, 375 and 430 pt phone', () => {
    const tag: Label = ITEMS.tagLabels(() => true).find((t: Label) => t.text === 'NO USE + NOTIFY');
    for (const [phone, k] of PHONES) {
      const words = wordU(W9.NO_USE_NOTIFY, tag.fs!, k);
      assert.ok(words * k <= boxPt(tag.w!, tag.fs!, k), `${phone}: one line`);
      assert.ok(ITEMS.TILE.w - words >= 4, `${phone}: ${(ITEMS.TILE.w - words).toFixed(1)} units to spare in the tile`);
    }
  });
});

describe('S-ART2-002 Lesson 10: a critical item’s name stays clear of the stop mark', () => {
  it('a critical name box is 40 wide (two lines); the others keep 62', () => {
    ITEMS.ITEMS.forEach((x: { short: string; critical: boolean }, i: number) => {
      const t = ITEMS.tileAt(i);
      const l = ITEMS.LABELS.find((q: Label) => q.text === x.short && q.x === t.x + 22 && q.y === t.y + 4);
      assert.ok(l, x.short);
      assert.equal(l.w, x.critical ? 40 : 62, x.short);
      if (x.critical) assert.match(x.short, / /, `${x.short}: two words, so it breaks`);
    });
  });
  it('from 360 up the whole name box ends left of the mark; its widest single word fits the box', () => {
    // the mark: an octagon, radius 7, centered 10 in from the tile's right edge (scene.tsx)
    assert.match(code(`${AP}b_items/scene.tsx`), /<StopMark cx=\{t\.x \+ TILE\.w - 10\} cy=\{t\.y \+ 10\} r=\{7\} \/>/);
    const markLeft = ITEMS.TILE.w - 10 - 7 * Math.cos(Math.PI / 8);
    for (const [phone, k] of FROM_360) {
      assert.ok(22 + boxPt(40, 9, k) / k <= markLeft, `${phone}: box ends at ${(22 + boxPt(40, 9, k) / k).toFixed(1)}, mark from ${markLeft.toFixed(1)}`);
      assert.ok(W9.BREAKER * (ptOf(9, k) / 9) <= boxPt(40, 9, k), `${phone}: BREAKER fits one line`);
    }
  });
});

describe('S-TXT2-027 Lessons 9 and 10: a cue or tag shows only for a card the page says is right', () => {
  it('the label builders show exactly the cards the predicate names', () => {
    assert.deepEqual(SCENES.cueLabels(() => false), []);
    assert.deepEqual(ITEMS.tagLabels(() => false), []);
    const oneScene: Label[] = SCENES.cueLabels((id: string) => id === 's09_card_damaged_ladder');
    assert.deepEqual(oneScene.map((l) => l.text), ['CRACKED RAIL, NO FOOT']);
    const oneItem: Label[] = ITEMS.tagLabels((id: string) => id === 's10_card_smoke');
    assert.deepEqual(oneItem.map((l) => l.text), ['EMERGENCY']);
  });
  for (const [f, fn] of [['b_scenes/scene.tsx', 'cueLabels'], ['b_items/scene.tsx', 'tagLabels']] as const) {
    it(`${f}: an optional isRight decides; without it, any choice (as before)`, () => {
      const c = code(`${AP}${f}`);
      assert.match(c, /isRight\?: \(cardId: string\) => boolean;/);
      assert.match(c, /const chosen = \(cardId: string\) => \(answers\[cardId\]\?\.length \?\? 0\) > 0;\n\s*const shown = isRight \?\? chosen;/);
      assert.match(c, new RegExp(`labels=\\{\\[\\.\\.\\.LABELS, \\.\\.\\.${fn}\\(shown\\)\\]\\}`));
      assert.doesNotMatch(c, new RegExp(`${fn}\\(chosen\\)`));
    });
  }
});

describe('S-TXT2-004 Lesson 12: the clock does not answer the "Thunder again" card', () => {
  const titles = ['3:50 p.m. Rain', '4:10 p.m. Thunder again'];
  it('20 MIN until that card is right, BACK TO 0 after; nothing changes when the page says nothing', () => {
    assert.equal(FEST.THUNDER_AGAIN_CARD, 's12_card_thunder_again');
    assert.deepEqual(FEST.weatherAt(FEST.THUNDER_AGAIN_CARD, false), { windOver: true, clock: '20 MIN', minutes: 20 });
    assert.deepEqual(FEST.weatherAt(FEST.THUNDER_AGAIN_CARD, true), { windOver: true, clock: 'BACK TO 0', minutes: 0 });
    assert.deepEqual(FEST.weatherAt(FEST.THUNDER_AGAIN_CARD), FEST.weatherAt(FEST.THUNDER_AGAIN_CARD, true));
    // no other step changes with it
    for (const id of [undefined, 's12_card_wind', 's12_card_thunder', 's12_card_rain_power', 's12_card_clearing']) assert.deepEqual(FEST.weatherAt(id, false), FEST.weatherAt(id, true), String(id));
  });
  it('the drawn reading follows: one line on the clock’s center, inside the clock', () => {
    const l: Label = FEST.stepLabels(titles, 1, FEST.THUNDER_AGAIN_CARD, false)[0];
    assert.equal(l.text, '20 MIN');
    assert.equal(l.y, FEST.CLOCK.cy - 6);
    for (const [phone, k] of PHONES) assert.ok(W9.MIN_20 * (ptOf(9, k) / 9) <= boxPt(l.w!, 9, k), `${phone}: one line`);
    assert.equal(FEST.stepLabels(titles, 1, FEST.THUNDER_AGAIN_CARD, true)[0].text, 'BACK TO 0');
    assert.equal(FEST.stepLabels(titles, 1, FEST.THUNDER_AGAIN_CARD)[0].text, 'BACK TO 0');
  });
  it('the scene takes an optional thunderAgainRight (default true) and hands it to the dial, the words and the spoken label', () => {
    const c = code(`${AP}b_festival/scene.tsx`);
    assert.match(c, /thunderAgainRight = true,/);
    assert.match(c, /thunderAgainRight\?: boolean;/);
    assert.match(c, /weatherAt\(openIdx >= 0 \? cards\[openIdx\]\?\.id : undefined, thunderAgainRight\)/);
    assert.match(c, /stepLabels\(titles, openIdx, openId, thunderAgainRight\)/);
    assert.match(c, /stepWords\(titles, openIdx, openId, thunderAgainRight\)/);
  });
});

describe('S-ART2-011 Lesson 12: the clock’s idle reading is one line', () => {
  it('NONE YET, before any thunder and on the wind step', () => {
    assert.equal(FEST.CLOCK_IDLE, 'NONE YET');
    assert.equal(FEST.weatherAt(undefined).clock, 'NONE YET');
    assert.equal(FEST.weatherAt('s12_card_wind').clock, 'NONE YET');
    assert.doesNotMatch(code(`${AP}b_festival/geometry.ts`), /NO THUNDER YET/);
  });
  it('it sits on the clock’s center and fits the box on every phone', () => {
    const l: Label = FEST.stepLabels(['8:00 a.m. Setup'], -1, undefined)[0];
    assert.equal(l.text, 'NONE YET');
    assert.equal(l.y, FEST.CLOCK.cy - 6, 'the one-line offset');
    for (const [phone, k] of PHONES) assert.ok(W9.NONE_YET * (ptOf(9, k) / 9) <= boxPt(l.w!, 9, k) - 2, `${phone}: one line with 2 pt to spare`);
  });
});

describe('S-ART2-004 Lesson 11: often-used controls are inside the reach area', () => {
  const scene = code(`${AP}b_ergo/scene.tsx`);
  it('the keyboard and the mouse are inside its edge on the desk top; the controller is outside', () => {
    // the scene draws the keyboard from x 86 to 116 and the mouse from 120 to 129, on the desk top (y 122 to 126)
    assert.match(scene, /<Path path="M86 126 L116 126 L116 122\.6 L87 124\.4 Z">/);
    assert.match(scene, /<Oval x=\{120\} y=\{122\.2\} width=\{9\} height=\{4\} color="#c9ccd3" \/>/);
    for (const y of [122.2, 126]) {
      assert.ok(ERGO.reachEdgeX(y) >= 129 + 1.5, `the edge at y ${y}: ${ERGO.reachEdgeX(y).toFixed(1)}`);
      assert.ok(ERGO.reachEdgeX(y) <= ERGO.CONTROLLER.x - 10, 'the controller stays well outside');
    }
    assert.equal(ERGO.REACH.r, 78);
    assert.match(scene, /const \{ cx, cy, r \} = REACH;/);
  });
  it('REACH AREA sits above the area’s top; RAISE IT HERE is right of its edge and inside the panel', () => {
    const top = ERGO.REACH.cy - ERGO.REACH.r * Math.sin(Math.PI / 3);
    const ra = label(ERGO.LABELS, 'REACH AREA');
    // owner answer B9 (2026-12-15): RAISE IT HERE is no longer printed from the start. It shows only once
    // the card “Studio: the low display” is answered right (ERGO.workLabels), at the place it had before.
    assert.ok(!(ERGO.LABELS as Label[]).some((l) => l.text === 'RAISE IT HERE'));
    const rh = ERGO.LABEL_RAISE as Label;
    assert.equal(rh.text, 'RAISE IT HERE');
    for (const [phone, k] of PHONES) assert.ok(inkBottom(ra.y, 1, 9, k) <= top - 2, `${phone}: REACH AREA ends ${(top - inkBottom(ra.y, 1, 9, k)).toFixed(1)} above the edge`);
    for (const [phone, k] of FROM_360) {
      const half = wordU(W9.RAISE_IT_HERE, 9, k) / 2;
      // the edge leans right going down: take it at the bottom of the letters
      const edge = ERGO.reachEdgeX(inkBottom(rh.y, 1, 9, k));
      assert.ok(rh.x - half >= edge + 2, `${phone}: ${(rh.x - half - edge).toFixed(1)} right of the edge`);
      assert.ok(rh.x + half <= ERGO.LEFT.x + ERGO.LEFT.w - 2, `${phone}: inside the panel`);
    }
    // it stays over the raised display the scene draws there after the right answer (x 146 to 151, from y 64);
    // the dashed "raise it here" outline of the as-found view is gone (B9)
    assert.deepEqual(ERGO.DISPLAY_UP, { x: 146, y: 64, w: 5, h: 23 });
    assert.doesNotMatch(scene, /<Stroke d="M146 64 h5 v24 h-5 Z"/);
    assert.ok(Math.abs(rh.x - 148.5) <= 3 && inkBottom(rh.y, 1, 9, 286 / 360) <= 64);
  });
});

describe('S-ART2-005 / -025 / -026 / -027 Lesson 14: the theater map', () => {
  const scene = code(`${AP}b_theater/scene.tsx`);
  const CHIP = { w: 24, h: 13 };
  it('the chip the scene draws is 24 × 13', () => assert.match(scene, /<RoundedRect x=\{e\.chip\.x\} y=\{e\.chip\.y\} width=\{24\} height=\{13\} r=\{3\}>/));
  it('-005 the alternative route stops under the E2 chip; two arrowheads, none on the chip', () => {
    const e2 = THEATER.EXITS[1];
    const chip: Box = { ...e2.chip, ...CHIP };
    const pts = samplePath(THEATER.ALT_ROUTE);
    for (const p of pts) assert.ok(!inside(p, chip, 2), `the route at ${p.x},${p.y} is on the E2 chip`);
    const end = pts[pts.length - 1];
    assert.deepEqual(end, { x: 36, y: 150 });
    assert.ok(end.x > chip.x && end.x < chip.x + chip.w && end.y - (chip.y + chip.h) <= 6, 'it ends just under the chip');
    assert.equal((scene.match(/<RouteArrow /g) ?? []).length, 2);
    assert.match(scene, /<RouteArrow x=\{36\} y=\{160\} dx=\{0\} dy=\{-1\} \/>/);
    assert.doesNotMatch(scene, /<RouteArrow x=\{22\} y=\{140\}/);
  });
  it('-025 LOADING DOCK and ASSEMBLY AREA are two lines inside their boxes; BOX OFFICE starts at 204', () => {
    const dock = label(THEATER.LABELS, 'LOADING DOCK');
    const asm = label(THEATER.LABELS, 'ASSEMBLY AREA');
    assert.equal(dock.w, 40);
    assert.equal(asm.w, 44);
    assert.equal(label(THEATER.LABELS, 'BOX OFFICE').y, 204);
    const badge = THEATER.MARKERS.find((m: { id: string }) => m.id === 'assembly');
    assert.ok(badge.cy - badge.r >= THEATER.ASSEMBLY.y + 2, 'the AS marker is inside the box');
    assert.ok(asm.y >= badge.cy + badge.r, 'the words start under the AS marker');
    for (const [phone, k] of PHONES) {
      // one word per line: each word fits the box, the two together do not
      assert.ok(W9.LOADING * (ptOf(9, k) / 9) <= boxPt(40, 9, k), `${phone}: LOADING fits`);
      assert.ok(W9.ASSEMBLY * (ptOf(9, k) / 9) <= boxPt(44, 9, k), `${phone}: ASSEMBLY fits`);
      assert.ok(wordU(W9.LOADING, 9, k) <= THEATER.DOCK.w - 6, `${phone}: inside the dock`);
      assert.ok(wordU(W9.ASSEMBLY, 9, k) <= THEATER.ASSEMBLY.w - 6, `${phone}: inside the assembly box`);
      assert.ok(inkBottom(asm.y, 2, 9, k) <= THEATER.ASSEMBLY.y + THEATER.ASSEMBLY.h - 0.5, `${phone}: ASSEMBLY AREA ends at ${inkBottom(asm.y, 2, 9, k).toFixed(1)}`);
    }
  });
  it('-026 the E3 chip is beside its door, inside the dock: under the dock’s name, above the dock’s striped edge', () => {
    const e3 = THEATER.EXITS[2];
    const chip: Box = { ...e3.chip, ...CHIP };
    const D = THEATER.DOCK;
    assert.ok(chip.x >= D.x + 2 && chip.x + chip.w <= D.x + D.w && chip.y >= D.y, 'inside the dock');
    assert.ok(chip.x - e3.cx <= 8, 'next to the wall the door is in');
    assert.ok(chip.y <= e3.cy + 10 && chip.y + chip.h >= e3.cy, 'level with the door (y 36 to 56)');
    // the dock's striped edge (scene.tsx: DockEdge at DOCK.y + DOCK.h - 8, 5.2 thick)
    assert.match(scene, /<DockEdge x0=\{DOCK\.x \+ 3\} x1=\{DOCK\.x \+ DOCK\.w - 3\} y=\{DOCK\.y \+ DOCK\.h - 8\}/);
    assert.ok(chip.y + chip.h <= D.y + D.h - 8 - 2.6 - 2, 'above the striped edge');
    const name = label(THEATER.LABELS, 'LOADING DOCK');
    for (const [phone, k] of PHONES) assert.ok(inkBottom(name.y, 2, 9, k) <= chip.y - 1.5, `${phone}: the name ends at ${inkBottom(name.y, 2, 9, k).toFixed(1)}`);
  });
  it('-027 the AL marker is clear of the alarm pull station it marks', () => {
    assert.match(scene, /<WallBox x=\{seat\.x\} y=\{117\} w=\{5\} h=\{7\} face="#ffd0c8" mark="pull" \/>/);
    const box: Box = { x: THEATER.ROOMS.seating.x, y: 117, w: 5, h: 7 };
    const al = THEATER.MARKERS.find((m: { id: string }) => m.id === 'alarm');
    const dx = Math.max(box.x - al.cx, 0, al.cx - (box.x + box.w));
    const dy = Math.max(box.y - al.cy, 0, al.cy - (box.y + box.h));
    assert.ok(Math.hypot(dx, dy) >= al.r + 2, `${(Math.hypot(dx, dy) - al.r).toFixed(1)} units clear`);
    assert.ok(Math.hypot(dx, dy) <= al.r + 8, 'and still next to it');
  });
});

describe('S-ART2-007 / -035 Lesson 4: the words stay inside their panels', () => {
  const labels: Label[] = PPE.panelLabels();
  it('-007 a controls line’s box is 44 narrower than its panel (the zone panel keeps 86)', () => {
    PPE.PANELS.forEach((p: { controls: string; zone?: true }, i: number) => {
      const b = PPE.panelBox(i);
      const l = label(labels, p.controls);
      assert.equal(l.w, p.zone ? 86 : b.w - 44, p.controls);
      // the box, at its 9 pt size, ends inside the panel from 360 up, so no line can pass the border
      // (at 320 the box is wider than the panel; the wrapped lines measured 2.2 pt or more inside it)
      if (!p.zone) for (const [phone, k] of FROM_360) assert.ok(l.x + boxPt(l.w!, 9, k) / k <= b.x + b.w, `${phone}: ${p.controls}`);
    });
  });
  it('-035 the zone panel’s two-line note ends above the panel’s bottom border; the other notes did not move', () => {
    PPE.PANELS.forEach((p: { ppeNote?: string; zone?: true }, i: number) => {
      if (!p.ppeNote) return;
      const b = PPE.panelBox(i);
      const l = label(labels, p.ppeNote);
      assert.equal(l.y, b.y + PPE.CHIP.dy + (p.zone ? -4 : 2), p.ppeNote);
      if (p.zone) for (const [phone, k] of PHONES) assert.ok(inkBottom(l.y, 2, 9, k) <= b.y + b.h - 1.5, `${phone}: ends at ${inkBottom(l.y, 2, 9, k).toFixed(1)}, border at ${b.y + b.h}`);
    });
  });
});

describe('S-ART2-009 / -010 no cable is drawn across a seat', () => {
  /** Half the cable's drawn width, plus a hair. */
  const PAD = 1.5;
  it('-009 Lesson 6 BEFORE: in front of the stage, down the gap beside the aisle, across the aisle to the desk', () => {
    const pts = samplePath(VENUE.CABLE_BEFORE);
    for (const s of VENUE.SEATS as Box[]) for (const p of pts) assert.ok(!inside(p, s, PAD), `the cable at ${p.x},${p.y} is on the seat row at y ${s.y}`);
    assert.ok(pts.some((p) => inside(p, VENUE.AISLE)), 'it still crosses the main aisle (the hazard the card names)');
    // the same starting point on the stage as the AFTER run and the proposed reroute
    assert.match(VENUE.CABLE_BEFORE, /^M40 72 /);
    assert.match(VENUE.CABLE_AFTER, /^M40 /);
    assert.match(VENUE.CABLE_PROPOSED, /^M36 72 /);
    // its own lane: never on the proposed reroute's line
    const proposed = samplePath(VENUE.CABLE_PROPOSED);
    for (const p of pts) for (const q of proposed) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) >= 3.5, `the cable and the reroute meet at ${p.x},${p.y}`);
    // the scene's connector end is where the run ends
    assert.deepEqual(pts[pts.length - 1], { x: 230, y: 100 });
    assert.match(code(`${AP}venuePlan/scene.tsx`), /<CableRun d=\{CABLE_BEFORE\} w=\{2\.4\} ends=\{\[\{ x: 230, y: 100, dx: 1, dy: 0 \}\]\} \/>/);
  });
  it('-009 OPEN PANEL (BEFORE) is right of the panel, above the desk, off the cable', () => {
    const l = label(VENUE.labelsFor('before'), 'OPEN PANEL');
    assert.equal(l.align, 'left');
    assert.ok(l.x >= VENUE.PANEL.x + VENUE.PANEL.w + 3);
    const cable = samplePath(VENUE.CABLE_BEFORE);
    for (const [phone, k] of PHONES) {
      const box: Box = { x: l.x, y: l.y, w: wordU(W9.OPEN_PANEL, 9, k), h: lineU(9, k) };
      assert.ok(inkBottom(l.y, 1, 9, k) <= VENUE.DESK.y - 1.5, `${phone}: above the desk`);
      for (const p of cable) assert.ok(!inside(p, box, PAD), `${phone}: the cable runs under OPEN PANEL at ${p.x},${p.y}`);
    }
  });
  it('-010 Lesson 1: down the gap between the left seat rows and the aisle, then across the aisle', () => {
    const pts = samplePath(ROOM.CABLE);
    for (const s of [...ROOM.SEATS_LEFT, ...ROOM.SEATS_RIGHT] as Box[]) for (const p of pts) assert.ok(!inside(p, s, PAD), `the cable at ${p.x.toFixed(1)},${p.y.toFixed(1)} is on the seat row at y ${s.y}`);
    assert.ok(pts.some((p) => inside(p, ROOM.AISLE)), 'it still crosses the main aisle');
    assert.deepEqual({ x: ROOM.CABLE_ENDS[0].x, y: ROOM.CABLE_ENDS[0].y }, pts[0]);
    assert.deepEqual({ x: ROOM.CABLE_ENDS[1].x, y: ROOM.CABLE_ENDS[1].y }, pts[pts.length - 1]);
    // the stage-end connector (2.6 × 2.6 = 6.76 long, pointing up) stays clear of the dashed AREA BELOW box
    assert.match(code(`${AP}rehearsalRoom/scene.tsx`), /<CableRun d=\{CABLE\} w=\{2\.6\} ends=\{CABLE_ENDS\} \/>/);
    const tip = ROOM.CABLE_ENDS[0].y - 2.6 * 2.6;
    assert.ok(tip >= ROOM.BELOW.y + ROOM.BELOW.h + 1, `the connector tip at y ${tip.toFixed(1)}, the box ends at ${ROOM.BELOW.y + ROOM.BELOW.h}`);
    assert.ok(ROOM.CABLE_ENDS[0].y - ROOM.STAGE.y - ROOM.STAGE.h <= 3, 'the connector still lies on the stage edge');
  });
});

describe('S-ART2-018 / -019 Lesson 3: the meter', () => {
  it('-018 the scale has two words, LOW and HIGH (the KEY says it is a relative meter)', () => {
    const texts = (MON.LABELS as Label[]).map((l) => l.text);
    assert.ok(texts.includes('LOW') && texts.includes('HIGH'));
    assert.ok(!texts.includes('RELATIVE'));
    assert.doesNotMatch(code(`${AP}monitorPath/geometry.ts`), /'RELATIVE'/);
  });
  it('-019 listening lights the three green segments and no amber one', () => {
    const scene = code(`${AP}monitorPath/scene.tsx`);
    assert.match(scene, /const SEG_COLOR = \(i: number\) => \(i < 3 \? SA_INK\.ok : i < 6 \? SA_INK\.warn : SA_INK\.stop\);/);
    // owner answer B8 (2026-12-15): the status follows each card on its own, so it is asked by card, not by a stage count
    const at = (n: number) => MON.monitorStatus({ start: n >= 1, verify: n >= 2, test: n >= 3, bringUp: n >= 4 });
    assert.equal(at(4).meter, 3);
    assert.equal(at(4).head, 'STATUS · LISTENING');
    // the other states did not change
    assert.equal(at(0).meter, 8);
    for (const s of [1, 2, 3]) assert.equal(at(s).meter, 1);
  });
});

describe('S-ART2-028 the KEY swatch shows what is drawn', () => {
  it('Lesson 11 "Break or role swap": the green pill with its word, not a ringed letter', () => {
    assert.deepEqual(ERGO.KEY_SWATCHES[6], { kind: 'chip', text: 'BREAK', color: ERGO.REACH_GREEN });
    assert.ok(ERGO.SLOTS.some((s: { word: string }) => s.word === 'BREAK'));
    assert.ok(!ERGO.KEY_SWATCHES.some((s: { kind: string }) => s.kind === 'letter'));
  });
});

describe('S-ART2-031 / -032 Lesson 5', () => {
  it('-031 an equipment card’s two lines have a 92 wide box (the mass line keeps 98)', () => {
    const labels: Label[] = LOADIN.itemLabels(['1 kg / 2 lb', '', '', '', '']);
    LOADIN.ITEMS.forEach((x: { lines: readonly [string, string] }, i: number) => {
      const b = LOADIN.itemBox(i);
      for (const [n, dy] of [[0, 33], [1, 45]] as const) {
        const l = labels.find((q) => q.text === x.lines[n] && q.x === b.x + 7 && q.y === b.y + dy);
        assert.ok(l, x.lines[n]);
        assert.equal(l.w, 92);
      }
    });
    assert.equal(labels.find((q) => q.text === '1 kg / 2 lb')!.w, 98);
  });
  it('-032 RISER is beside the riser, on the floor left of the stage: on no edge, on no case', () => {
    const l = label(LOADIN.LABELS, 'RISER');
    assert.equal(l.align, 'right');
    assert.ok(l.x <= LOADIN.STAGE.x - 3, 'its right end is left of the stage');
    assert.ok(LOADIN.RISER.x - l.x <= 16, 'and within 16 units of the riser');
    for (const [phone, k] of PHONES) {
      const top = l.y + 0.18 * lineU(9, k);
      const bottom = inkBottom(l.y, 1, 9, k);
      assert.ok(top >= LOADIN.RISER.y && bottom <= LOADIN.RISER.y + LOADIN.RISER.h, `${phone}: level with the riser`);
      assert.ok(bottom <= LOADIN.MAP.y + LOADIN.MAP.h - 4, `${phone}: above the map’s bottom border`);
      assert.ok(l.x - wordU(W9.RISER, 9, k) >= LOADIN.MAP.x + 4, `${phone}: inside the map`);
      // clear of the crew marks (radius 6) above it
      for (const c of LOADIN.CREW as { x: number; y: number }[]) assert.ok(top >= c.y + 6 + 4, `${phone}: under the crew mark`);
    }
  });
});

describe('S-ART2-034 Lesson 8: DOWNHILL PATH', () => {
  it('starts at y 67: its second line ends above the pedestrian lane’s lower border from 360 up, and under the arrow', () => {
    const l = label(DOCKROUTE.LABELS, 'DOWNHILL PATH');
    assert.equal(l.y, 67);
    const border = DOCKROUTE.PED_LANE.y + DOCKROUTE.PED_LANE.h;
    for (const [phone, k] of FROM_360) assert.ok(inkBottom(l.y, 2, 9, k) <= border - 2, `${phone}: ends at ${inkBottom(l.y, 2, 9, k).toFixed(1)}, border at ${border}`);
    // the dashed downhill line is at y 64, 2 wide
    assert.ok(l.y + 0.18 * lineU(9, 1) >= DOCKROUTE.DOWNHILL.y + 1 + 1.5);
  });
});

describe('S-ART2-038 Lesson 6 AFTER: PANEL · BARRIER is off the seats', () => {
  it('under the barrier, between the aisle and the desk, on one line', () => {
    const l = label(VENUE.labelsFor('after'), 'PANEL · BARRIER');
    assert.equal(l.align, 'center');
    assert.ok(l.y >= VENUE.PANEL_BARRIER.y + VENUE.PANEL_BARRIER.h + 2, 'under the barrier');
    for (const [phone, k] of PHONES) assert.ok(W9.PANEL_BARRIER * (ptOf(9, k) / 9) <= boxPt(l.w!, 9, k) - 2, `${phone}: one line`);
    for (const [phone, k] of FROM_360) {
      const half = wordU(W9.PANEL_BARRIER, 9, k) / 2;
      assert.ok(l.x - half >= VENUE.AISLE.x + VENUE.AISLE.w + 2, `${phone}: right of the aisle`);
      assert.ok(l.x + half <= VENUE.DESK.x - 2, `${phone}: left of the desk`);
      for (const s of VENUE.SEATS as Box[]) assert.ok(!(l.x - half < s.x + s.w && l.x + half > s.x && l.y < s.y + s.h && l.y + lineU(9, k) > s.y), `${phone}: on the seat row at y ${s.y}`);
    }
    // the barrier's label and the open panel's label are two labels now
    assert.ok(!VENUE.labelsFor('after').some((q: Label) => q.text === 'OPEN PANEL'));
    assert.ok(!VENUE.labelsFor('before').some((q: Label) => q.text === 'PANEL · BARRIER'));
  });
});

describe('S-ART2-039 Lessons 9 to 13: the spoken label says what is showing', () => {
  it('each scene appends its state words to the caption', () => {
    assert.match(code(`${AP}b_scenes/scene.tsx`), /a11yLabel=\{`\$\{a11yLabel\}\$\{cueWords\(shown\)\}`\}/);
    assert.match(code(`${AP}b_items/scene.tsx`), /a11yLabel=\{`\$\{a11yLabel\}\$\{tagWords\(shown\)\}`\}/);
    // B9 (2026-12-15): the workstation's two answers are spoken too, before the shift's
    assert.match(code(`${AP}b_ergo/scene.tsx`), /a11yLabel=\{`\$\{a11yLabel\}\$\{workWords\(displayFixed, reachFixed\)\}\$\{stateWords\(shiftFixed, driverFixed\)\}`\}/);
    assert.match(code(`${AP}b_festival/scene.tsx`), /a11yLabel=\{`\$\{a11yLabel\}\$\{stepWords\(titles, openIdx, openId, thunderAgainRight\)\}`\}/);
    assert.match(code(`${AP}b_conversation/scene.tsx`), /a11yLabel=\{`\$\{a11yLabel\}\$\{requestWords\(openId\)\}`\}/);
  });
  it('Lessons 9 and 10: only what is on the drawing, by the same test as the drawing', () => {
    assert.equal(SCENES.cueWords(() => false), '');
    assert.equal(ITEMS.tagWords(() => false), '');
    assert.equal(SCENES.cueWords((id: string) => id === 's09_card_array'), ' Cues showing: scene 5, NO VERIFIED APPROVAL.');
    assert.equal(ITEMS.tagWords((id: string) => id === 's10_card_class2' || id === 's10_card_contact'), ' Response tags showing: item 1, ROUTINE USE; item 11, EMERGENCY.');
    // every cue and tag the drawing can show is spoken with the same words
    for (const s of SCENES.SCENES as { cardId: string; cue: string }[]) assert.ok(SCENES.cueWords((id: string) => id === s.cardId).includes(s.cue));
  });
  it('Lesson 11: the break slots and the driver line', () => {
    assert.equal(ERGO.stateWords(false, false), ' Break / swap: NO BREAKS PLANNED. Drive home: DRIVER AWAKE 20 HOURS.');
    assert.equal(ERGO.stateWords(true, true), ' Break / swap: BREAK, SWAP, BREAK. Drive home: RESTED DRIVER.');
    const drawn = [...ERGO.dynamicLabels(false, false), ...ERGO.dynamicLabels(true, true)].map((l: Label) => l.text);
    for (const w of ['NO BREAKS PLANNED', 'DRIVER AWAKE 20 HOURS', 'BREAK', 'SWAP', 'RESTED DRIVER']) assert.ok(drawn.includes(w), `${w} is a word on the drawing`);
  });
  it('Lesson 12: the open step, the wind reading and the thunder clock, as drawn', () => {
    const titles = ['8:00 a.m. Setup', '4:10 p.m. Thunder again'];
    assert.equal(FEST.stepWords(titles, -1, undefined), ' Wind: UNDER THRESHOLD. Thunder clock: NONE YET.');
    assert.equal(FEST.stepWords(titles, 1, FEST.THUNDER_AGAIN_CARD, false), ' Step shown: 4:10 p.m. Wind: OVER THRESHOLD. Thunder clock: 20 MIN.');
    assert.equal(FEST.stepWords(titles, 1, FEST.THUNDER_AGAIN_CARD, true), ' Step shown: 4:10 p.m. Wind: OVER THRESHOLD. Thunder clock: BACK TO 0.');
    const drawn = FEST.stepLabels(titles, 1, FEST.THUNDER_AGAIN_CARD, false).map((l: Label) => l.text);
    for (const w of ['OVER THRESHOLD', '20 MIN', '4:10']) assert.ok(drawn.includes(w), w);
  });
  it('Lesson 13: who is asking and the open request; nothing when no request is open', () => {
    assert.equal(TALK.requestWords(undefined), '');
    assert.equal(TALK.requestWords('s13_card_doors'), ' WHO: STAGE MANAGER. REQUEST: “Open the doors.”');
    for (const id of Object.keys(TALK.REQUESTS)) {
      const drawn = TALK.requestLabels(id).map((l: Label) => l.text);
      assert.ok(drawn.includes(TALK.REQUESTS[id].role) && drawn.includes(TALK.REQUESTS[id].says), id);
    }
  });
});

// ── Lead follow-ups (2026-12-14): the page edits and shared swatch kinds the art fixes needed ──────────────
describe('Lead: the pages hand the drawings the right answers; the keys show what is drawn', () => {
  const read = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
  const PAGES = read('src/screens/lab/safety/pages/BLessonPages.tsx');
  it('S-TXT2-027: Lessons 9 and 10 pass isRight, so a wrong pick never shows the cue or the tag', () => {
    assert.match(PAGES, /<ScenesFigure [^>]*isRight=\{\(id\) => rightIn\(SAFETY_LESSON_09, answers, id\)\}/);
    assert.match(PAGES, /<ItemsFigure [^>]*isRight=\{\(id\) => rightIn\(SAFETY_LESSON_10, answers, id\)\}/);
  });
  it('S-TXT2-004: Lesson 12 tells the clock whether "Thunder again" is answered right', () => {
    assert.match(PAGES, /thunderAgainRight=\{rightIn\(SAFETY_LESSON_12, answers, THUNDER_AGAIN_CARD\)\}/);
  });
  it('the guide and caption lines say "correctly", as the drawings now behave', () => {
    const B = read('src/screens/lab/safety/safetyScreenGuidesB.ts');
    assert.ok(B.includes('Once you answer a scene’s card correctly, its hazard cue appears on the drawing,'));
    assert.ok(B.includes('Once you answer an item’s card correctly, its response tag appears under it on the drawing.'));
    assert.ok(B.includes('the THUNDER CLOCK reads 20 MIN. Answer the card correctly and watch it go BACK TO 0.'));
    assert.ok(!/Once you choose on/.test(B));
    assert.ok(read('src/screens/lab/safety/data/lesson09.ts').includes("'Hazard cue (labeled after a correct answer)'"));
  });
  it('S-ART2-014 / -015 / -028 / -029: ring and dot swatches exist and are used', () => {
    const types = read('src/screens/lab/grounding/art/figureKey/types.ts');
    assert.match(types, /kind: 'dots'; color: string; n\?: 1 \| 3; fill\?: true/);
    assert.match(types, /kind: 'line';[^}]*under\?: string/);
    assert.match(read('src/screens/lab/grounding/pages/DecisionCards.tsx'), /case 'dots': \{/);
    assert.ok(read('src/screens/lab/safety/art/b_scenes/geometry.ts').includes("{ kind: 'line', color: CUE_ORANGE, dash: true, under: '#f2f2ee' }"));
    assert.ok(read('src/screens/lab/safety/art/b_conversation/geometry.ts').includes("{ kind: 'dots', color: '#8a8e98', n: 3 }"));
    assert.ok(!read('src/screens/lab/safety/art/b_conversation/geometry.ts').includes('○'));
    for (const f of ['loadIn', 'dockRoute']) assert.ok(read(`src/screens/lab/safety/art/${f}/geometry.ts`).includes("{ kind: 'dots', color: SA_INK.lead, fill: true }"), f);
    const venue = read('src/screens/lab/safety/art/venuePlan/geometry.ts');
    assert.ok(venue.includes("{ kind: 'dots', color: SA_INK.stop }"));
    assert.ok(read('src/screens/lab/safety/data/lesson06.ts').includes("'Red ring: a conflict (BEFORE)',"));
  });
});
