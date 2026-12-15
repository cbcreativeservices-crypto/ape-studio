/**
 * Electronics Workbench lab: the drawings of the two CARDS lessons (Lesson 1, the bench;
 * Lesson 18, soldering and connectors). Loads ONLY the pure geometry files and the lesson data.
 *
 *   src/screens/lab/electronics/art/benchScene/geometry.ts
 *   src/screens/lab/electronics/art/solder/geometry.ts
 *
 * Pins: every word lies inside its drawing, on one line, never on another word or on a drawn
 * part (except a surface it names), at 9 pt or more on a 343 pt column (and still so on 320 and
 * 300 pt columns, where FigLabels grows a small word to 9 pt); one KEY swatch per key line; every
 * key word drawn; all eight Lesson 18 cards drawn; true size order on the bench; the XLR rear
 * view is the mirror of the mating face; each joint drawing shows its own evidence; the
 * bench-before-work card holds exactly the card's conditions.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import * as B from '../src/screens/lab/electronics/art/benchScene/geometry.ts';
import * as S from '../src/screens/lab/electronics/art/solder/geometry.ts';
import { LESSON_01 } from '../src/screens/lab/electronics/data/lesson01.ts';
import { LESSON_18 } from '../src/screens/lab/electronics/data/lesson18.ts';

const COLUMNS = [343, 320, 300] as const;
const ALL_SPECS: B.DrawingSpec[] = [B.SPEC, S.MAIN_SPEC, ...S.CARD_IDS.map((id) => S.CARD_SPECS[id])];
const keyWord = (line: string) => line.slice(0, line.indexOf(':'));

describe('every word in every drawing', () => {
  for (const spec of ALL_SPECS) {
    describe(spec.id, () => {
      it('asks for at least 9 pt on the 343 pt column (no word relies on the floor there)', () => {
        for (const l of spec.labels) {
          const pt = (l.fs ?? 10) * (B.REF_COLUMN / spec.box.w);
          assert.ok(pt >= B.MIN_PT - 1e-9, `${l.id}: ${pt.toFixed(2)} pt`);
          assert.ok(!l.face || l.face === 'label', `${l.id}: measured as Oswald, drawn in another face`);
        }
      });
      for (const col of COLUMNS) {
        const k = B.scaleFor(spec.box, col);
        const rects = spec.labels.map((l) => ({ l, r: B.labelRect(l, k) }));
        it(`at a ${col} pt column: one line, inside the box, ≥ 9 pt`, () => {
          for (const { l, r } of rects) {
            assert.ok(r.fits, `${l.id} "${l.text}" wraps (${r.w.toFixed(1)} > box)`);
            assert.ok(B.rectInside(r, spec.box), `${l.id} leaves the box: ${JSON.stringify(r)}`);
            assert.ok(r.fsScreen >= B.MIN_PT, `${l.id} at ${r.fsScreen} pt`);
          }
        });
        it(`at a ${col} pt column: no two words overlap`, () => {
          for (let i = 0; i < rects.length; i++)
            for (let j = i + 1; j < rects.length; j++) assert.ok(!B.rectsOverlap(rects[i].r, rects[j].r), `${rects[i].l.id} overlaps ${rects[j].l.id}`);
        });
        it(`at a ${col} pt column: no word covers a drawn part (a word may sit on the surface it names)`, () => {
          for (const { l, r } of rects)
            for (const p of spec.parts) {
              if (p.surface && l.on === p.id) continue;
              assert.ok(!B.rectsOverlap(r, p), `${l.id} covers ${p.id}`);
            }
        });
      }
      it('every leader line lies inside the box', () => {
        for (const d of spec.leaders) for (const [x, y] of [[d.x1, d.y1], [d.x2, d.y2]]) assert.ok(x >= 0 && y >= 0 && x <= spec.box.w && y <= spec.box.h, `${spec.id} leader ${x},${y}`);
      });
      it('a word sitting on a surface names a surface that exists', () => {
        for (const l of spec.labels) if (l.on) assert.ok(spec.parts.some((p) => p.id === l.on && p.surface), `${l.id} on ${l.on}`);
      });
    });
  }
});

describe('the KEYs', () => {
  const cards18 = LESSON_18.interaction.kind === 'cards' ? LESSON_18.interaction.cards : [];
  const words18 = LESSON_18.figure.key.flatMap((k) => keyWord(k).split(',').map((w) => w.trim()));
  const keyText18 = LESSON_18.figure.key.map((k) => k.slice(k.indexOf(':') + 1)).join(' ');
  it('Lesson 1: one swatch per key line; every key word is a word on the bench or, for the posts, a drawn mark', () => {
    assert.equal(B.KEY_SWATCHES.length, LESSON_01.figure.key.length);
    assert.deepEqual([...B.KEY_WORDS], LESSON_01.figure.key.map(keyWord));
    const texts = B.LABELS.map((l) => l.text);
    for (const w of B.KEY_WORDS) assert.ok(texts.includes(w) || B.KEY_MARKS.includes(w), `${w} is neither on the bench nor a drawn mark`);
    assert.deepEqual([...B.KEY_MARKS], ['+ AND −']);
    assert.ok(B.SUPPLY.posts.some((p) => p.plus) && B.SUPPLY.posts.some((p) => !p.plus), 'the supply has a + post and a − post');
    assert.ok(B.SUPPLY.posts[0]!.plus && B.SUPPLY.posts[0]!.x < B.SUPPLY.posts[1]!.x, '+ at the left, − at the right');
  });
  it('Lesson 1: the bench supply carries its LIMIT knob, labeled', () => {
    const lim = B.LABELS.find((l) => l.text === 'LIMIT');
    assert.ok(lim && lim.on === 'supply');
    assert.ok(Math.abs(lim.x - B.SUPPLY.limitKnob.x) < 1e-9 && lim.y > B.SUPPLY.limitKnob.y);
  });
  it('Lesson 18: one swatch per key line', () => {
    assert.equal(S.KEY_SWATCHES.length, LESSON_18.figure.key.length);
    assert.deepEqual(words18, ['PAD', 'LEAD', 'SOLDER', 'TRACK', 'PART', 'IRON IN STAND', 'EXTRACTOR', 'CUP', '1', '2', '3', 'FRONT', 'REAR', 'TIP', 'SLEEVE', 'STRAND', 'METER', 'PROBE']);
  });
  it('Lesson 18: every key word is written in the reference drawing or in a card drawing; the reference drawing carries all but the card-only ones', () => {
    const all = [S.MAIN_SPEC, ...Object.values(S.CARD_SPECS)].flatMap((sp) => sp.labels.flatMap((l) => l.text.split(': ')));
    for (const w of words18) assert.ok(all.includes(w), `"${w}" is written in no drawing`);
    const main = S.MAIN_SPEC.labels.map((l) => l.text);
    for (const w of words18.filter((x) => !['FRONT', 'METER', 'PROBE'].includes(x))) assert.ok(main.includes(w), `"${w}" is not in the reference drawing`);
  });
  it('Lesson 1: only key words and LIMIT are written on the bench', () => {
    const allowed1 = new Set([...LESSON_01.figure.key.map(keyWord), 'LIMIT']);
    for (const l of B.LABELS) assert.ok(allowed1.has(l.text), l.text);
  });
  it('Lesson 18: every word is a key word, or a name its own card’s text (or a key line) explains', () => {
    const wordIn = (w: string, t: string, caseless: boolean) => new RegExp(`(?<![A-Za-z0-9Ω])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![A-Za-z0-9Ω])`, caseless ? 'i' : '').test(t);
    const check = (sp: S.DrawingSpec, cardText: string) => {
      for (const l of sp.labels)
        for (const w of l.text.split(': ')) {
          const ok = words18.includes(w) || (cardText && wordIn(w.toLowerCase(), cardText, true)) || wordIn(w, keyText18, false);
          assert.ok(ok, `${sp.id}: "${w}" is neither a key word nor explained by the card's text or a key line`);
        }
    };
    check(S.MAIN_SPEC, '');
    for (const c of cards18) check(S.CARD_SPECS[c.id as S.CardId], [c.title, ...c.details].join(' '));
    // the words the lead asked for (pass 2)
    const t = (id: S.CardId) => S.CARD_SPECS[id].labels.map((l) => l.text);
    for (const w of ['STATION', 'DRINK', 'EYE PROTECTION']) assert.ok(t('e18_card_setup').includes(w), w);
    assert.ok(t('e18_card_connectors').includes('REAR') && t('e18_card_connectors').includes('CHART: FRONT'));
    assert.ok(t('e18_card_test').includes('METER') && t('e18_card_test').includes('PROBE') && t('e18_card_test').includes('REAR'));
    for (const id of ['e18_card_good', 'e18_card_little', 'e18_card_ball', 'e18_card_lifted'] as const) assert.ok(t(id).includes('PART'), `${id}: PART`);
    assert.ok(S.MAIN_SPEC.labels.some((l) => l.text === 'PART' && l.on === 'joint.body') && S.MAIN_SPEC.labels.some((l) => l.text === 'REAR'));
  });
  it('the cards name the connector: the cable’s female XLR (the end with three holes), seen from the rear', () => {
    for (const id of ['e18_card_connectors', 'e18_card_test']) {
      const c = cards18.find((x) => x.id === id)!;
      const text = c.details.join(' ');
      assert.match(text, /female XLR connector \(the end with three holes\)/, `${id}: the card text names the connector`);
      assert.match(text, /\brear\b/, `${id}: the card text says which side`);
      assert.match(S.CARD_A11Y[id], /female XLR connector \(the end with three holes\)/, `${id}: the accessibility label names the connector`);
    }
  });
  it('the PART word sits on the resistor body between its bands', () => {
    const lab = S.CARD_SPECS.e18_card_good.labels.find((l) => l.text === 'PART')!;
    const r = B.labelRect(lab, 1);
    const left = Math.max(...S.BODY_BANDS.filter((b) => b.x < 50).map((b) => b.x + S.BAND_W));
    const right = Math.min(...S.BODY_BANDS.filter((b) => b.x > 50).map((b) => b.x));
    assert.ok(r.x >= left && r.x + r.w <= right, `PART ${r.x}..${r.x + r.w} between ${left} and ${right}`);
    assert.equal(lab.color, S.WORD_DARK, 'dark ink on the light body');
  });
  it('no drawing labels a verdict', () => {
    const verdict = /\b(BRIDGE|BAD|GOOD|FAULT|WRONG|RIGHT|OK|SHORT|COLD|LIFTED|CRACK|BALL)\b/;
    for (const spec of ALL_SPECS) for (const l of spec.labels) assert.ok(!verdict.test(l.text), `${spec.id}: ${l.text}`);
  });
});

describe('Lesson 18 test card: the meter and every lead on its own lane', () => {
  const T = S.TEST;
  it('the jacks are A, COM, VΩ from left to right, as on the lab’s meter', () => {
    assert.deepEqual(S.METER_JACKS.map((j) => j.label), ['A', 'COM', 'VΩ']);
    const xs = S.METER_JACKS.map((j) => T.meter.jackX[j.id]);
    assert.ok(xs[0]! < xs[1]! && xs[1]! < xs[2]!);
    for (const j of S.METER_JACKS) {
      const l = S.CARD_SPECS.e18_card_test.labels.find((x) => x.id === `jack_${j.id}`);
      assert.ok(l && l.text === j.label && l.x === T.meter.jackX[j.id] && l.y < T.meter.jackY, `${j.label} is written above its jack`);
    }
    const lab = readFileSync(fileURLToPath(new URL('../src/screens/lab/electronics/art/panels/geometry.ts', import.meta.url)), 'utf8').replace(/\r\n/g, '\n');
    const m = /JACK_X: \{ amp: (\d+), com: (\d+), v_ohm: (\d+) \}/.exec(lab);
    assert.ok(m && +m[1]! < +m[2]! && +m[2]! < +m[3]!, 'the lab meter has A, COM, VΩ left to right too');
  });
  it('continuity: the red lead in VΩ, the black lead in COM; each lead ends at its own jack', () => {
    const red = T.probes.find((p) => p.color === 'red')!;
    const black = T.probes.find((p) => p.color === 'black')!;
    assert.equal(red.jack, 'v_ohm');
    assert.equal(black.jack, 'com');
    for (const p of T.probes) {
      const last = p.lead[p.lead.length - 1]!;
      assert.deepEqual(last, { x: T.meter.jackX[p.jack], y: T.meter.jackY }, `${p.color} lead ends in its jack`);
      assert.deepEqual(p.lead[0], p.end, `${p.color} lead starts at its probe's handle`);
    }
  });
  it('the probes sit on cups 2 and 3', () => {
    const c = T.xlr.cups;
    const on = (tip: S.Pt, pin: 2 | 3) => Math.abs(Math.hypot(tip.x - c[pin].x, tip.y - c[pin].y) - S.CUP_R) < 0.8;
    assert.ok(T.probes.some((p) => on(p.tip, 2)) && T.probes.some((p) => on(p.tip, 3)));
  });
  const dist = (a: S.Pt, b: S.Pt) => Math.hypot(a.x - b.x, a.y - b.y);
  const lanes = () => [
    { id: 'lead_red', pts: S.sampleCubic(T.probes.find((p) => p.color === 'red')!.lead) },
    { id: 'lead_black', pts: S.sampleCubic(T.probes.find((p) => p.color === 'black')!.lead) },
    { id: 'wire2', pts: S.sampleCubic(T.wire2Pts) },
    { id: 'wire3', pts: S.sampleCubic(T.wire3Pts) },
    { id: 'shield', pts: S.sampleCubic(T.shieldPts) },
  ];
  it('no two leads or wires touch or cross (each its own traceable lane, at least 4 units apart)', () => {
    const L = lanes();
    for (let i = 0; i < L.length; i++)
      for (let j = i + 1; j < L.length; j++) {
        let min = Infinity;
        // the cable's three conductors fan out from the same jacket end (x 30): their first 10 units are exempt
        for (const a of L[i]!.pts) for (const b of L[j]!.pts) if (a.x > 40 || b.x > 40) min = Math.min(min, dist(a, b));
        assert.ok(min >= 4, `${L[i]!.id} and ${L[j]!.id} come within ${min.toFixed(1)} units`);
      }
  });
  it('the red lead stays below the black lead wherever both run (they never cross)', () => {
    const red = S.sampleCubic(T.probes.find((p) => p.color === 'red')!.lead, 60);
    const black = S.sampleCubic(T.probes.find((p) => p.color === 'black')!.lead, 60);
    for (const b of black) {
      const under = red.filter((r) => Math.abs(r.x - b.x) < 1);
      for (const r of under) assert.ok(r.y > b.y, `at x ${b.x.toFixed(0)} the red lead (${r.y.toFixed(0)}) is above the black (${b.y.toFixed(0)})`);
    }
  });
  it('no word sits on a lead or a wire', () => {
    for (const col of COLUMNS) {
      const k = B.scaleFor(T.box, col);
      for (const l of S.CARD_SPECS.e18_card_test.labels) {
        const r = B.labelRect(l, k);
        for (const lane of lanes()) for (const p of lane.pts) assert.ok(!(p.x > r.x - 1 && p.x < r.x + r.w + 1 && p.y > r.y - 1 && p.y < r.y + r.h + 1), `${col}: ${l.id} sits on ${lane.id} at ${p.x.toFixed(0)},${p.y.toFixed(0)}`);
      }
    }
  });
  it('the pin 2 wire is blue and the pin 3 wire white: neither is a meter lead’s red or black', () => {
    assert.deepEqual(T.wireInk, { 2: '#3f7fe0', 3: '#e6e6e6' });
    const src = readFileSync(fileURLToPath(new URL('../src/screens/lab/electronics/art/solder/scene.tsx', import.meta.url)), 'utf8').replace(/\r\n/g, '\n');
    assert.match(src, /c: T\.wireInk\[2\]/);
    assert.match(src, /c: T\.wireInk\[3\]/);
  });
});

describe('Lesson 18: one drawing per card', () => {
  const cards = LESSON_18.interaction.kind === 'cards' ? LESSON_18.interaction.cards : [];
  it('the eight card ids are exactly the lesson’s', () => {
    assert.equal(cards.length, 8);
    assert.deepEqual([...S.CARD_IDS].sort(), cards.map((c) => c.id).sort());
  });
  it('every card has a drawing spec and an accessibility label', () => {
    for (const c of cards) {
      assert.ok(S.CARD_SPECS[c.id as S.CardId], c.id);
      assert.ok((S.CARD_A11Y[c.id as S.CardId] ?? '').length > 40, c.id);
    }
  });
  it('the accessibility labels follow the learner-text rules (one or two sentences, no banned words or marks)', () => {
    for (const [id, t] of Object.entries(S.CARD_A11Y)) {
      const sentences = t.split(/(?<=\.)\s+/).filter(Boolean);
      assert.ok(sentences.length >= 1 && sentences.length <= 2, `${id}: ${sentences.length} sentences`);
      assert.ok(!/\bsafe\b/i.test(t), `${id}: "safe"`);
      assert.ok(!/[—–→⇒]| - /.test(t), `${id}: a dash or an arrow`);
      assert.ok(!/\b(recommend|simply|ensure|crucial|°|degrees|seconds?)\b/i.test(t), `${id}: a banned word`);
      assert.ok(!/\b(bridge|good joint|bad|fault|wrong|correct)\b/i.test(t), `${id}: names a verdict`);
      assert.ok(!/\b(hand|hands|finger|person)\b/i.test(t), `${id}: a person`);
    }
  });
});

describe('Lesson 1: the bench at true proportions', () => {
  it('each instrument is drawn at SCALE × its real size', () => {
    for (const [k, mm] of Object.entries(B.REAL_MM)) {
      const d = B.DRAWN[k as B.Instrument];
      assert.ok(Math.abs(d.w - mm.w * B.SCALE) <= 0.1, `${k} width`);
      assert.ok(Math.abs(d.h - mm.h * B.SCALE) <= 0.1, `${k} height`);
    }
  });
  it('the sizes keep their true order', () => {
    const area = (k: B.Instrument) => B.DRAWN[k].w * B.DRAWN[k].h;
    assert.ok(area('multimeter') < area('generator'), 'a handheld meter is smaller than the generator');
    assert.ok(area('generator') < area('oscilloscope'));
    assert.ok(area('supply') < area('oscilloscope'));
    assert.ok(area('multimeter') < area('oscilloscope') / 3, 'a handheld meter is much smaller than a bench scope');
    for (const k of ['oscilloscope', 'generator', 'supply'] as const) assert.ok(B.DRAWN.multimeter.w < B.DRAWN[k].w, `meter narrower than ${k}`);
    assert.ok(B.DRAWN.oscilloscope.w > B.DRAWN.generator.w && B.DRAWN.oscilloscope.w > B.DRAWN.supply.w);
    assert.ok(B.DRAWN.lens.w < B.DRAWN.extractor.w);
  });
  it('the shelf instruments stand on the shelf, the bench items on the bench top, the mat in front', () => {
    for (const b of [B.SCOPE.body, B.GEN.body, B.SUPPLY.body]) assert.ok(Math.abs(b.y + b.h + 3 - B.PLANES.shelf.y) < 1e-9);
    const top = B.PLANES.top;
    for (const y of [B.METER.body.y + B.METER.body.h, B.EXTRACTOR.foot.y + B.EXTRACTOR.foot.h, B.IRON.base.y + B.IRON.base.h, B.MAGNIFIER.base.cy]) assert.ok(y > top.y && y < top.y + top.h);
    assert.ok(B.MAT_AREA.y + B.MAT_AREA.h <= top.y + top.h && B.MAT_AREA.y > B.MAGNIFIER.base.cy);
  });
  it('the iron rests in its stand: its tip inside the coil, its handle out of the coil’s top', () => {
    const { coilLow, coilHigh, tip, handleEnd } = B.IRON;
    const t = ((tip.x - coilLow.x) * (coilHigh.x - coilLow.x) + (tip.y - coilLow.y) * (coilHigh.y - coilLow.y)) / B.IRON.axis.len ** 2;
    assert.ok(t > 0 && t < 1);
    assert.ok(handleEnd.y < coilHigh.y);
  });
  it('the scope trace is a real sine on the screen (two cycles, inside the glass)', () => {
    const pts = [...B.scopeTrace().matchAll(/[ML]([\d.]+) ([\d.]+)/g)].map((m) => [+m[1], +m[2]]);
    const s = B.SCOPE.screen;
    for (const [x, y] of pts) assert.ok(x >= s.x - 1e-6 && x <= s.x + s.w + 1e-6 && y >= s.y && y <= s.y + s.h);
    // sign changes about the center line (points exactly on it are skipped): two cycles = 3 inside crossings
    const signs = pts.map(([, y]) => Math.sign(+(s.y + s.h / 2 - y).toFixed(6))).filter((v) => v !== 0);
    let crossings = 0;
    for (let i = 1; i < signs.length; i++) if (signs[i] !== signs[i - 1]) crossings++;
    assert.equal(crossings, 3);
  });
});

describe('the XLR: pin numbering and the mirrored rear view', () => {
  it('male mating face: 1 upper left, 2 upper right, 3 bottom center (latch at the top)', () => {
    const m = S.XLR_MALE_FRONT;
    assert.ok(m[1].x < 0 && m[1].y < 0 && m[2].x > 0 && m[2].y < 0 && m[3].x === 0 && m[3].y > 0);
    for (const p of S.PINS) assert.ok(Math.abs(Math.hypot(m[p].x, m[p].y) - S.XLR_PIN_R_MM) < 0.01);
  });
  it('the female face is the mirror of the male face; its rear (solder cups) is the mirror of its own face', () => {
    for (const p of S.PINS) {
      assert.equal(S.XLR_FEMALE_FRONT[p].x, -S.XLR_MALE_FRONT[p].x);
      assert.equal(S.XLR_FEMALE_FRONT[p].y, S.XLR_MALE_FRONT[p].y);
      assert.equal(S.XLR_FEMALE_REAR[p].x, -S.XLR_FEMALE_FRONT[p].x);
      assert.equal(S.XLR_FEMALE_REAR[p].y, S.XLR_FEMALE_FRONT[p].y);
    }
    assert.ok(S.XLR_FEMALE_FRONT[1].x > 0 && S.XLR_FEMALE_REAR[1].x < 0, 'pin 1 swaps sides between front and rear');
  });
  it('every drawn rear view places its cups as the rear layout, and the chart as the front layout', () => {
    for (const v of [S.MAIN_XLR, S.CONNECTORS.rear, S.TEST.xlr])
      for (const p of S.PINS) {
        assert.ok(Math.abs(v.cups[p].x - (v.cx + S.XLR_FEMALE_REAR[p].x * S.XLR_SCALE)) < 0.01);
        assert.ok(Math.abs(v.cups[p].y - (v.cy + S.XLR_FEMALE_REAR[p].y * S.XLR_SCALE)) < 0.01);
      }
    const f = S.CONNECTORS.front;
    const r = S.CONNECTORS.rear;
    for (const p of S.PINS) {
      assert.ok(Math.abs(f.cups[p].x - f.cx - -(r.cups[p].x - r.cx) * (4.4 / S.XLR_SCALE)) < 0.02, `chart pin ${p} mirrors the rear`);
      assert.ok(Math.abs(f.cups[p].y - f.cy - (r.cups[p].y - r.cy) * (4.4 / S.XLR_SCALE)) < 0.02);
    }
  });
  it('each molded number sits beside its own cup, inside the insert, nearer its own cup than any other', () => {
    for (const v of [S.MAIN_XLR, S.CONNECTORS.rear, S.TEST.xlr, S.CONNECTORS.front])
      for (const p of S.PINS) {
        const n = v.numbers[p];
        assert.ok(Math.hypot(n.x - v.cx, n.y - v.cy) < v.r - 6);
        const own = Math.hypot(n.x - v.cups[p].x, n.y - v.cups[p].y);
        for (const q of S.PINS) if (q !== p) assert.ok(own < Math.hypot(n.x - v.cups[q].x, n.y - v.cups[q].y));
      }
  });
  it('the number labels say 1, 2 and 3 at those places', () => {
    for (const [spec, prefix, v] of [
      [S.MAIN_SPEC, 'xlr', S.MAIN_XLR],
      [S.CARD_SPECS.e18_card_connectors, 'rear', S.CONNECTORS.rear],
      [S.CARD_SPECS.e18_card_connectors, 'front', S.CONNECTORS.front],
      [S.CARD_SPECS.e18_card_test, 'xlr', S.TEST.xlr],
    ] as const)
      for (const p of S.PINS) {
        const l = spec.labels.find((x) => x.id === `${prefix}${p}`);
        assert.ok(l && l.text === String(p) && Math.abs(l.x - v.numbers[p].x) < 1e-9, `${spec.id} ${prefix}${p}`);
      }
  });
});

describe('Lesson 18: each drawing shows its own evidence', () => {
  const pT = S.J.boardTop - S.J.cu;
  it('good: solder on both sides, wetting the whole pad from its outer edge, the hole filled', () => {
    const j = S.joint('good');
    assert.equal(j.solder.length, 2);
    assert.ok(j.solder[0].startsWith(`M${S.J.cx - S.J.padOut} ${pT}`) && j.solder[1].startsWith(`M${S.J.cx + S.J.padOut} ${pT}`));
    assert.equal(j.ball, null);
    assert.ok(j.solder.every((d) => /L150 149/.test(d)), 'the fill runs down through the hole');
  });
  it('little: solder on one side only; the other pad bare', () => {
    const j = S.joint('little');
    assert.equal(j.solder.length, 1);
    const xs = [...j.solder[0].matchAll(/[MLQ]\s?([\d.]+)/g)].map((m) => +m[1]);
    assert.ok(xs.every((x) => x <= S.J.cx), 'all of the solder is left of the lead');
  });
  it('ball: a ball on the lead, a gap under it, the pad bare, no fillet', () => {
    const j = S.joint('ball');
    assert.ok(j.ball && j.solder.length === 0);
    assert.ok(j.ball.cy + j.ball.r < pT, 'the ball does not reach the pad');
    assert.ok(Math.abs(j.ball.cx - S.J.cx) < 1e-9 && j.ball.cy - j.ball.r < j.lead.y0, 'the ball is on the lead');
  });
  it('lifted: the pads stand off the board with a gap under them, the track is cracked', () => {
    const j = S.joint('lifted');
    for (const p of j.padsTop) assert.ok(p.y + p.h < S.J.boardTop);
    assert.equal(j.gaps.length, 2);
    assert.ok(j.crack && j.track.length === 2, 'the track is in two pieces with a crack between');
    for (const v of ['good', 'little', 'ball'] as const) {
      const o = S.joint(v);
      assert.ok(o.crack === null && o.gaps.length === 0 && o.track.length === 1);
      for (const p of o.padsTop) assert.equal(p.y + p.h, S.J.boardTop);
    }
  });
  it('bridge: one blob joins two NEIGHBORING pads, from the outer edge of one to the outer edge of the other', () => {
    const [a, b] = S.CHIP.bridge;
    assert.equal(b - a, 1);
    const blob = S.bridgeBlob();
    const xs = [...blob.matchAll(/[MLQC]\s?([\d.]+)/g)].map((m) => +m[1]);
    const h = S.CHIP.padW / 2;
    assert.ok(Math.abs(Math.min(...xs) - (S.CHIP.leads[a] - h)) < 0.01 && Math.abs(Math.max(...xs) - (S.CHIP.leads[b] + h)) < 0.01);
    assert.ok(S.CHIP.leads[b] - S.CHIP.leads[a] - S.CHIP.padW > 10, 'a visible gap between the pads');
  });
  it('setup: exactly the card’s conditions, no more and no fewer', () => {
    const items = Object.keys(S.SETUP).filter((k) => !['box', 'wallH', 'apronY'].includes(k)).sort();
    assert.deepEqual(items, ['board', 'case', 'cord', 'drink', 'extractor', 'iron', 'station', 'stand'].sort());
    assert.equal(S.SETUP.stand.iron, null, 'the stand is empty: the iron is not in it');
    const ir = S.SETUP.iron;
    const sb = S.SETUP.stand.base;
    assert.ok(ir.end.x > sb.x + sb.w || ir.tip.y > sb.y + sb.h, 'the iron lies on the bench, away from its stand');
    assert.ok(ir.tip.x < S.SETUP.board.x, 'the iron is not touching the board');
    const d = S.SETUP.drink;
    assert.ok(Math.abs(d.x - (S.SETUP.board.x + S.SETUP.board.w)) < 15, 'the drink stands next to the board');
    assert.ok(S.SETUP.extractor.x > S.SETUP.board.x + S.SETUP.board.w, 'the extractor is beside the board, its face drawn on its far side (away from the board)');
    const card = (LESSON_18.interaction.kind === 'cards' ? LESSON_18.interaction.cards : []).find((c) => c.id === 'e18_card_setup')!;
    const text = card.details.join(' ');
    for (const w of ['station', 'switched on', 'lying on the bench, not in its stand', 'extractor is switched off', 'points away from the board', 'open drink', 'eye protection is still in its case']) assert.ok(text.includes(w), `the card says: ${w}`);
  });
  it('test: one strand runs from the pin 2 wire at cup 2 to the rim of cup 3; the probes touch cups 2 and 3', () => {
    const c = S.TEST.xlr.cups;
    const nums = [...S.TEST.strand.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => [+m[1], +m[2]]);
    const [sx, sy] = nums[0];
    const [ex, ey] = nums[nums.length - 1];
    assert.ok(Math.hypot(sx - c[2].x, sy - c[2].y) <= S.CUP_R + 0.5, 'starts at cup 2');
    assert.ok(Math.abs(Math.hypot(ex - c[3].x, ey - c[3].y) - S.CUP_R) < 0.6, 'ends on the rim of cup 3');
    for (const [tip, p] of [
      [S.TEST.probes.find((x) => x.color === 'black')!.tip, 2],
      [S.TEST.probes.find((x) => x.color === 'red')!.tip, 3],
    ] as const)
      assert.ok(Math.abs(Math.hypot(tip.x - c[p].x, tip.y - c[p].y) - S.CUP_R) < 0.8, `probe on cup ${p}`);
  });
  it('the reference drawing: the joint is the sound one, the stand holds the iron', () => {
    assert.ok(S.MAIN_STAND.iron);
  });
});

describe('the geometry files are pure', () => {
  for (const rel of ['benchScene/geometry.ts', 'solder/geometry.ts']) {
    it(rel, () => {
      const p = fileURLToPath(new URL(`../src/screens/lab/electronics/art/${rel}`, import.meta.url));
      const src = readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
      assert.ok(!/from '(react|react-native|@shopify\/react-native-skia)'/.test(src));
      assert.ok(!/Math\.random|Date\.now|new Date/.test(src));
    });
  }
});
