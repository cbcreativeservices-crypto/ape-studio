/**
 * Electronics Workbench lab: THE SCHEMATIC DRAWING KIT.
 * src/screens/lab/electronics/art/schematic/{sheet,geometry,samples}.ts (pure) and a source scan of
 * symbols.tsx and SchematicPanel.tsx (Skia, not loaded here).
 *
 * Pins: every pin of every kind lands on a grid point at all four turns (and mirrored); a T gets a junction dot
 * and a crossing does not; the drawing of samples (a) and (b) solves to the spec's numbers (5 mA; 3.333 V and
 * 6.667 mA); every sample is a sound drawing, and each kind of drawing problem is reported on a broken copy;
 * every sample lays out with no word clash at 359 × 150, 359 × 200, 359 × 280 and 800 × 500 (ts 1.6), every word
 * at 9 pt or more; the symbol shapes stay inside their parts' boxes; the Skia files use no SVG, no animation, no
 * timers, no randomness and no font under 9.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

const D = '../src/screens/lab/electronics/art/schematic/';
const S = await import(`${D}sheet.ts`);
const G = await import(`${D}geometry.ts`);
const X = await import(`${D}samples.ts`);
const { solveDc } = await import('../src/screens/lab/electronics/engine/network.ts');

type Sheet = import('../src/screens/lab/electronics/art/schematic/sheet.ts').Sheet;
type SheetPart = import('../src/screens/lab/electronics/art/schematic/sheet.ts').SheetPart;

const ROTS = [0, 90, 180, 270] as const;
const SIZES: [number, number, number][] = [
  [359, 150, 1],
  [359, 200, 1],
  [359, 280, 1],
  [800, 500, 1.6],
];
const clone = (s: Sheet): Sheet => JSON.parse(JSON.stringify(s));
const near = (a: number, b: number, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));

describe('pinsOf: every pin on a grid point', () => {
  for (const kind of S.PART_KINDS) {
    it(`${kind} at all four turns, plain and mirrored`, () => {
      for (const rot of ROTS)
        for (const flip of [false, true]) {
          const p: SheetPart = { id: 'p', kind, at: { x: 7, y: 6 }, rot, flip };
          const pins = S.pinsOf(p);
          const names = Object.keys(pins);
          assert.ok(names.length >= 1, `${kind} has pins`);
          assert.deepEqual(names.sort(), Object.keys(S.PINS[kind]).sort(), `${kind} keeps its pin names`);
          const seen = new Set<string>();
          for (const [n, q] of Object.entries(pins) as [string, { x: number; y: number }][]) {
            assert.ok(Number.isInteger(q.x) && Number.isInteger(q.y), `${kind} rot ${rot} flip ${flip}: pin ${n} at (${q.x}, ${q.y})`);
            seen.add(`${q.x},${q.y}`);
          }
          assert.equal(seen.size, names.length, `${kind} rot ${rot}: two pins share a point`);
        }
    });
  }
  it('a turn is clockwise: a resistor at rot 90 has pin a above pin b', () => {
    const pins = S.pinsOf({ id: 'r', kind: 'resistor', at: { x: 5, y: 5 }, rot: 90 });
    assert.deepEqual(pins.a, { x: 5, y: 4 });
    assert.deepEqual(pins.b, { x: 5, y: 6 });
  });
  it('a mirrored op-amp swaps its inputs and keeps its rails', () => {
    const a = S.pinsOf({ id: 'u', kind: 'opamp', at: { x: 5, y: 5 } });
    const b = S.pinsOf({ id: 'u', kind: 'opamp', at: { x: 5, y: 5 }, flip: true });
    assert.deepEqual(a.plus, b.minus);
    assert.deepEqual(a.minus, b.plus);
    assert.deepEqual(a.vp, b.vp);
    assert.deepEqual(a.out, b.out);
  });
});

describe('junctions', () => {
  it('a T of one net gets a dot', () => {
    const sh: Sheet = {
      cols: 8,
      rows: 6,
      parts: [],
      wires: [
        { id: 'a', net: 'n', pts: [{ x: 1, y: 1 }, { x: 5, y: 1 }] },
        { id: 'b', net: 'n', pts: [{ x: 3, y: 1 }, { x: 3, y: 4 }] },
      ],
    };
    assert.deepEqual(S.junctions(sh), [{ x: 3, y: 1 }]);
  });
  it('a crossing of two nets gets none', () => {
    const sh: Sheet = {
      cols: 8,
      rows: 6,
      parts: [],
      wires: [
        { id: 'a', net: 'n1', pts: [{ x: 1, y: 2 }, { x: 5, y: 2 }] },
        { id: 'b', net: 'n2', pts: [{ x: 3, y: 0 }, { x: 3, y: 4 }] },
      ],
    };
    assert.deepEqual(S.junctions(sh), []);
  });
  it('a corner gets none; a wire ending on a pin that another wire passes gets one', () => {
    const corner: Sheet = { cols: 8, rows: 6, parts: [], wires: [{ id: 'a', net: 'n', pts: [{ x: 1, y: 1 }, { x: 4, y: 1 }, { x: 4, y: 4 }] }] };
    assert.deepEqual(S.junctions(corner), []);
    const loop = X.SAMPLE_LOOP as Sheet;
    assert.deepEqual(S.junctions(loop), [{ x: 5, y: 5 }], 'the reference joins the return wire with a dot');
  });
  it('a missing wire makes no dot', () => {
    const sh: Sheet = {
      cols: 8,
      rows: 6,
      parts: [],
      wires: [
        { id: 'a', net: 'n', pts: [{ x: 1, y: 1 }, { x: 5, y: 1 }] },
        { id: 'b', net: 'n', pts: [{ x: 3, y: 1 }, { x: 3, y: 4 }], look: 'missing' },
      ],
    };
    assert.deepEqual(S.junctions(sh), []);
  });
});

describe('netsOf + toCircuit + solveDc on the samples', () => {
  it('(a) the Lesson 2 loop: 5 mA through R1, 5 V on its top', () => {
    const sh = X.SAMPLE_LOOP as Sheet;
    const nets = S.netsOf(sh);
    assert.equal(nets.r1.a, 'mid');
    assert.equal(nets.v1.minus, 'ref');
    const c = S.toCircuit(sh, X.LOOP_VALUES, '');
    assert.deepEqual(c.skipped, []);
    assert.deepEqual(c.missing, []);
    const r = solveDc(c.circuit);
    assert.equal(r.ok, true);
    if (!r.ok) return;
    assert.ok(near(r.current.r1!, 0.005), `I(R1) = ${r.current.r1}`);
    assert.ok(near(r.volts[c.netOf.r1!.a!]!, 5));
    assert.ok(near(r.volts[c.netOf.v1!.minus!]!, 0, 1e-9));
  });
  it('(a) with the switch drawn open: no current', () => {
    const sh = clone(X.SAMPLE_LOOP as Sheet);
    sh.parts.find((p) => p.id === 's1')!.closed = false;
    const r = solveDc(S.toCircuit(sh, X.LOOP_VALUES, 'ref').circuit);
    assert.equal(r.ok, true);
    if (r.ok) assert.ok(near(r.current.r1!, 0, 1e-12));
  });
  it('(b) the Lesson 4 divider with its 1 kΩ load: 3.333 V at OUT, 6.667 mA from the source', () => {
    const sh = X.SAMPLE_DIVIDER as Sheet;
    const c = S.toCircuit(sh, X.DIVIDER_VALUES, '');
    const r = solveDc(c.circuit);
    assert.equal(r.ok, true);
    if (!r.ok) return;
    assert.ok(near(r.volts[c.netOf.out!.t!]!, 10 / 3), `V(OUT) = ${r.volts[c.netOf.out!.t!]}`);
    assert.ok(near(r.current.r1!, 0.02 / 3), `I(R1) = ${r.current.r1}`);
    assert.ok(near(Math.abs(r.current.v1!), 0.02 / 3));
  });
  it('a missing wire is left out of the circuit; a broken wire splits its net', () => {
    const miss = clone(X.SAMPLE_LOOP as Sheet);
    miss.wires.find((w) => w.id === 'w2')!.look = 'missing';
    miss.arrows = [];
    const r1 = solveDc(S.toCircuit(miss, X.LOOP_VALUES, 'ref').circuit);
    assert.equal(r1.ok, true);
    if (r1.ok) assert.ok(near(r1.current.r1 ?? 0, 0, 1e-12));
    const brk = clone(X.SAMPLE_LOOP as Sheet);
    brk.wires.find((w) => w.id === 'w2')!.look = 'broken';
    const c2 = S.toCircuit(brk, X.LOOP_VALUES, 'ref');
    assert.notEqual(c2.netOf.s1!.b, c2.netOf.r1!.a, 'the two sides of a broken wire are different nodes');
    const r2 = solveDc(c2.circuit);
    assert.equal(r2.ok, true);
    if (r2.ok) assert.ok(near(r2.current.r1 ?? 0, 0, 1e-12));
  });
  it('(c) lists the op-amp, the capacitor and the AC source as skipped; markers are never listed', () => {
    const c = S.toCircuit(X.SAMPLE_OPAMP as Sheet, X.OPAMP_VALUES, '');
    assert.deepEqual([...c.skipped].sort(), ['c1', 'u1', 'v1']);
    assert.deepEqual(c.missing, []);
  });
});

describe('sheetProblems', () => {
  for (const [name, sh] of Object.entries(X.SAMPLES) as [string, Sheet][]) {
    it(`sample ${name} is a sound drawing`, () => assert.deepEqual(S.sheetProblems(sh), []));
  }

  const base = () => clone(X.SAMPLE_LOOP as Sheet);
  const part = (sh: Sheet, id: string) => sh.parts.find((p) => p.id === id)!;
  const wire = (sh: Sheet, id: string) => sh.wires.find((w) => w.id === id)!;
  const P = (x: number, y: number) => ({ x, y });
  const BROKEN: [string, (sh: Sheet) => void, RegExp][] = [
    ['no size', (sh) => { sh.cols = 0; }, /cols and rows/],
    ['an id used twice', (sh) => { part(sh, 's1').id = 'v1'; }, /used twice/],
    ['an unknown kind', (sh) => { (part(sh, 'r1') as { kind: string }).kind = 'flux'; }, /unknown kind/],
    ['a bad turn', (sh) => { (part(sh, 'r1') as { rot: number }).rot = 45; }, /rot must be/],
    ['a position that is not a number', (sh) => { part(sh, 'r1').at = P(Number.NaN, 3); }, /not a number/],
    ['a wiper out of range', (sh) => { sh.parts.push({ id: 'p9', kind: 'pot', at: P(6, 3), wiper: 1.5 }); }, /wiper must be 0 to 1/],
    ['a pin off the grid', (sh) => { part(sh, 's1').at = P(5.5, 1); }, /not on a grid point/],
    ['a part outside the sheet', (sh) => { part(sh, 'v1').at = P(0, 3); }, /runs outside/],
    ['two parts overlapping', (sh) => { sh.parts.push({ id: 'r9', kind: 'resistor', at: P(9, 3), rot: 90 }); }, /overlap/],
    ['a wire of one point', (sh) => { wire(sh, 'w1').pts = [P(2, 2)]; }, /two points or more/],
    ['a wire point off the half grid', (sh) => { wire(sh, 'w1').pts = [P(2, 2), P(2, 1.25), P(2, 1), P(4, 1)]; }, /half grid/],
    ['a wire point outside the sheet', (sh) => { sh.wires.push({ id: 'wx', net: 'top', pts: [P(4, 1), P(4, -1)] }); }, /point \(4, -1\) is outside the sheet/],
    ['a segment of length 0', (sh) => { wire(sh, 'w1').pts = [P(2, 2), P(2, 2), P(2, 1), P(4, 1)]; }, /length 0/],
    ['a slanted segment', (sh) => { wire(sh, 'w1').pts = [P(2, 2), P(4, 1)]; }, /not horizontal or vertical/],
    ['a wire end on nothing', (sh) => { wire(sh, 'w2').pts = [P(6, 1), P(10, 1)]; }, /lands on no pin/],
    ['two nets on top of each other', (sh) => { sh.wires.push({ id: 'wz', net: 'ref', pts: [P(7, 1), P(8, 1)] }); }, /on top of each other/],
    ['two nets touching', (sh) => { sh.wires.push({ id: 'wz', net: 'ref', pts: [P(7, 5), P(7, 1)] }); }, /touch at \(7, 1\)/],
    ['a pin on two nets', (sh) => { sh.wires.push({ id: 'wp', net: 'ref', pts: [P(9, 2), P(11, 2), P(11, 5), P(9, 5)] }); }, /pin a touches nets/],
    ['a wire through a part', (sh) => { sh.wires.push({ id: 'wb', net: 'mid', pts: [P(9, 2), P(9, 4)] }); }, /runs through part r1/],
    ['a reference on no wire', (sh) => { part(sh, 'ref').at = P(11, 6); }, /no wire reaches it/],
    ['a net in two pieces', (sh) => { wire(sh, 'w2').net = 'top'; }, /net top is drawn in 2 separate pieces/],
    ['a tag on nothing', (sh) => { sh.tags = [{ at: P(7, 3), text: '1 V', kind: 'volts' }]; }, /tag "1 V" at \(7, 3\) is on no wire/],
    ['a tag outside', (sh) => { sh.tags = [{ at: P(20, 1), text: '1 V', kind: 'volts' }]; }, /tag "1 V" is outside the sheet/],
    ['a probe on nothing', (sh) => { sh.probes = [{ at: P(7, 3), lead: 'red' }]; }, /probe red at \(7, 3\) is on no wire/],
    ['a probe outside', (sh) => { sh.probes = [{ at: P(20, 3), lead: 'red' }]; }, /probe red is outside the sheet/],
    ['an arrow on no wire', (sh) => { sh.arrows = [{ wire: 'zz', dir: 1 }]; }, /no wire "zz"/],
    ['an arrow on a missing wire', (sh) => { wire(sh, 'w1').look = 'missing'; }, /missing wire carries no current/],
    ['a frame outside', (sh) => { sh.frames = [{ x: 8, y: 1, w: 9, h: 3, title: 'LOAD' }]; }, /frame "LOAD" is outside the sheet/],
    ['a frame through a part', (sh) => { sh.frames = [{ x: 2, y: 0.5, w: 5, h: 5, title: 'SRC' }]; }, /frame "SRC" cuts through part v1/],
  ];
  for (const [what, edit, re] of BROKEN) {
    it(`reports ${what}`, () => {
      const sh = base();
      edit(sh);
      const ps: string[] = S.sheetProblems(sh);
      assert.ok(ps.some((p) => re.test(p)), `expected ${re} in:\n  ${ps.join('\n  ')}`);
    });
  }
});

describe('layoutSheet + labelClashes', () => {
  for (const [name, sh] of Object.entries(X.SAMPLES) as [string, Sheet][]) {
    for (const [w, h, ts] of SIZES) {
      it(`${name} at ${w} × ${h}, ts ${ts}: no clash, every word ≥ 9 pt, everything inside`, () => {
        const L = G.layoutSheet(sh, w, h, ts);
        assert.deepEqual(G.labelClashes(L), []);
        assert.deepEqual(L.unplaced, []);
        assert.ok(L.labels.length > 0);
        for (const l of L.labels) {
          assert.ok(l.fs >= 9, `"${l.text}" at ${l.fs} pt`);
          assert.ok(l.x >= 0 && l.y >= 0 && l.x + l.w <= w + 1e-6 && l.y + l.h <= h + 1e-6, `"${l.text}" leaves the panel`);
        }
        for (const p of L.parts) assert.ok(p.bounds.x >= -1e-6 && p.bounds.y >= -1e-6 && p.bounds.x + p.bounds.w <= w + 1e-6 && p.bounds.y + p.bounds.h <= h + 1e-6, `part ${p.id} leaves the panel`);
        for (const d of L.dots) assert.ok(d.x > 0 && d.x < w && d.y > 0 && d.y < h);
        // every name the sheet gives is on screen
        for (const p of sh.parts) if (p.name) assert.ok(L.labels.some((l) => l.owner === p.id && l.text === p.name), `${p.id} has its name ${p.name}`);
        for (const t of sh.tags ?? []) assert.ok(L.labels.some((l) => l.text === t.text), `tag ${t.text} is shown`);
      });
    }
  }
  it('the junction dots on screen are the sheet junctions', () => {
    for (const sh of Object.values(X.SAMPLES) as Sheet[]) {
      const L = G.layoutSheet(sh, 359, 200, 1);
      assert.equal(L.dots.length, S.junctions(sh).length);
    }
  });
  it('a bigger text scale never shrinks a word', () => {
    const a = G.layoutSheet(X.SAMPLE_DIVIDER as Sheet, 800, 500, 1);
    const b = G.layoutSheet(X.SAMPLE_DIVIDER as Sheet, 800, 500, 1.6);
    for (const l of b.labels) {
      const m = a.labels.find((x: { id: string }) => x.id === l.id);
      if (m) assert.ok(l.fs >= m.fs - 1e-9, `${l.id}: ${m.fs} → ${l.fs}`);
    }
  });
});

describe('symbol shapes stay inside their parts', () => {
  for (const kind of S.PART_KINDS) {
    it(kind, () => {
      for (const look of ['normal', 'lit', 'fault', 'off'] as const)
        for (const closed of [true, false]) {
          const p: SheetPart = { id: 'p', kind, at: { x: 0, y: 0 }, look, closed, letter: 'V', wiper: 0.3 };
          const g = G.glyphOf(p, new Set(['top', 'bottom']));
          const rs = [...S.localRects(p)];
          // a test point's dot sits ON its wire (its body box is the flag only, so a wire may run through the
          // point): allow the dot's own small square round the pin
          if (kind === 'test_point') rs.push({ x0: -0.12, y0: -0.12, x1: 0.12, y1: 0.12 });
          const out = G.glyphPoints(g).filter((q: { x: number; y: number }) => !rs.some((r: { x0: number; y0: number; x1: number; y1: number }) => q.x >= r.x0 - 0.02 && q.x <= r.x1 + 0.02 && q.y >= r.y0 - 0.02 && q.y <= r.y1 + 0.02));
          assert.deepEqual(out, [], `${kind} (${look}, closed ${closed}) draws outside its boxes`);
        }
    });
  }
});

describe('sheetSummary', () => {
  for (const [name, sh] of Object.entries(X.SAMPLES) as [string, Sheet][]) {
    it(`${name}: plain words, every named part, no dash, no verdict`, () => {
      const t: string = S.sheetSummary(sh);
      for (const p of sh.parts) if (p.name) assert.ok(t.includes(p.name), `${p.name} is named`);
      assert.ok(!/[—–]| - /.test(t), 'no dash as punctuation');
      assert.ok(!/\bsafe\b|\bmains\b/i.test(t));
      assert.ok(/REF/.test(t));
    });
  }
  it('says a missing wire and a broken wire', () => {
    const sh = clone(X.SAMPLE_LOOP as Sheet);
    sh.wires.find((w) => w.id === 'w2')!.look = 'missing';
    sh.wires.find((w) => w.id === 'w3')!.look = 'broken';
    sh.arrows = [];
    const t: string = S.sheetSummary(sh);
    assert.match(t, /A wire is missing between S1 and R1/);
    assert.match(t, /A wire is broken between R1 and V1/);
  });
});

describe('source scan: the Skia files', () => {
  const read = (f: string) => readFileSync(new URL(`${D}${f}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  for (const f of ['symbols.tsx', 'SchematicPanel.tsx']) {
    it(`${f}: Skia only, static, no font under 9`, () => {
      const src = read(f);
      assert.ok(!/react-native-svg/.test(src), 'no react-native-svg');
      assert.ok(!/\buseFrame\b|\bsetTimeout\b|\bsetInterval\b|\brequestAnimationFrame\b|\bwithTiming\b|\bwithRepeat\b|\buseSharedValue\b/.test(src), 'no animation or timer');
      assert.ok(!/Math\.random/.test(src), 'no randomness');
      for (const m of src.matchAll(/(?:fontSize|\bfs)\s*[:=]\s*\{?\s*(\d+(?:\.\d+)?)/g)) assert.ok(Number(m[1]) >= 9, `a font of ${m[1]} in ${f}`);
    });
  }
  it('every placed word is drawn with Lbl (the 9 pt floor)', () => {
    const src = read('SchematicPanel.tsx');
    assert.match(src, /<Lbl\b/);
    assert.ok(!/<Text\b/.test(src));
  });
  it('the KEY covers every part kind and the wire, dot, crossing, arrow, probe, missing-wire and frame marks', () => {
    const src = read('symbols.tsx');
    for (const n of ['wire', 'junction', 'crossing', 'current_arrow', 'probe_red', 'probe_black', 'probe_clip', 'probe_scope', 'missing_wire', 'frame']) assert.match(src, new RegExp(`case '${n}':`), n);
    assert.match(src, /\.\.\.PART_KINDS/);
    assert.match(src, /PART_KINDS as readonly string\[\]\)\.includes\(name\)/);
  });
  it('geometry asks for no word under 9 pt', () => {
    for (const v of Object.values(G.ASK) as number[]) assert.ok(v >= 9);
    assert.equal(G.MIN_PT, 9);
  });
});
