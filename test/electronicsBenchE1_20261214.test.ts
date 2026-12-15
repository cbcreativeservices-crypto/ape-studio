/**
 * Electronics Workbench Lab — bench model, group E1: Lesson 19 (circuit boards and
 * part identification). Builder BENCH-E1, 2026-12-14.
 *
 * Tests:
 *   • engine/board.ts: every reading of the lesson header's table (Ω at each SELECT
 *     spot on each board, V DC TP3 to TP4, the scope on TP1, board B's TP2), the
 *     refusals, the gain from opamp.ts, board C against the schematic, what SELECT
 *     lights, the return loops, and the drawing's geometry rules (true footprint
 *     sizes, no same-layer crossings, clearances, 9 pt names, the stage size);
 *   • the bench model (benches/lesson19Model.ts) against data/lesson19.ts:
 *     benchProblems, the full sweep of settings, the refusal, reachability under
 *     the locks, the walkthrough NOTICE numbers, the caption and task numbers.
 *
 * The engines import the Calculator Lab (extensionless imports), so this file
 * registers the common brief's resolve hook.
 */
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier)) {
      const candidate = new URL(specifier + '.ts', context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const EW = '../src/screens/lab/electronics/';
const BT = await import(`${EW}bench/benchTypes.ts`);
const { NO_READING, fmtVolts } = await import(`${EW}engine/fmt.ts`);
const { solveDc } = await import(`${EW}engine/network.ts`);
const { decodeFourBand } = await import(`${EW}engine/resistors.ts`);
const B = await import(`${EW}engine/board.ts`);
const { LESSON_19 } = await import(`${EW}data/lesson19.ts`);
const M = await import(`${EW}benches/lesson19Model.ts`);

type AnyRec = Record<string, any>;
type Values = Record<string, string | number>;
type Pt = { x: number; y: number };

/* ── helpers ──────────────────────────────────────────────────────────── */

function lockReason(c: AnyRec, v: Values): string | null {
  if (c.circuit && BT.isPowered(v)) return BT.POWER_LOCK_REASON;
  return c.lockedWhen?.(v) ?? null;
}
function combos(controls: readonly AnyRec[]): Values[] {
  let out: Values[] = [{}];
  for (const c of controls) out = out.flatMap((v) => c.options.map((o: AnyRec) => ({ ...v, [c.id]: o.id })));
  return out;
}
const keyOf = (v: Values) => JSON.stringify(Object.keys(v).sort().map((k) => [k, v[k]]));
function reachable(start: Values, controls: readonly AnyRec[]): Values[] {
  const seen = new Map<string, Values>([[keyOf(start), start]]);
  const queue = [start];
  while (queue.length) {
    const v = queue.shift()!;
    for (const c of controls) {
      if (lockReason(c, v)) continue;
      for (const o of c.options) {
        const next = { ...v, [c.id]: o.id };
        const k = keyOf(next);
        if (!seen.has(k)) {
          seen.set(k, next);
          queue.push(next);
        }
      }
    }
  }
  return [...seen.values()];
}
/** Every string the readouts and the scene carry. */
function texts(m: AnyRec): string[] {
  const out: string[] = [];
  const walk = (x: unknown) => {
    if (typeof x === 'string') out.push(x);
    else if (Array.isArray(x)) x.forEach(walk);
    else if (x && typeof x === 'object') Object.values(x).forEach(walk);
  };
  walk(m.bezel);
  walk(m.scene);
  return out;
}
const shows = (m: AnyRec, s: string) => texts(m).some((t) => t.includes(s));
/** Free-standing numbers in learner text (not the digits of a name such as R3, TP1, U1). */
const numbersIn = (s: string) => s.match(/(?<![A-Za-z0-9.])\d+(?:\.\d+)?/g) ?? [];
const state = (id: string) => LESSON_19.interaction.states.find((s: AnyRec) => s.id === id);
const read = (board: string, tool: string, spot: string, powered: boolean) => {
  const r = B.boardReading({ board, tool, spot, powered });
  return r.ok ? r.display : `REFUSED ${r.reason}`;
};

function segX(a: Pt, b: Pt, c: Pt, d: Pt): boolean {
  const o = (p: Pt, q: Pt, r: Pt) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
  const on = (p: Pt, q: Pt, r: Pt) => Math.min(p.x, r.x) - 1e-9 <= q.x && q.x <= Math.max(p.x, r.x) + 1e-9 && Math.min(p.y, r.y) - 1e-9 <= q.y && q.y <= Math.max(p.y, r.y) + 1e-9;
  const o1 = o(a, b, c), o2 = o(a, b, d), o3 = o(c, d, a), o4 = o(c, d, b);
  if (o1 !== o2 && o3 !== o4) return true;
  return (o1 === 0 && on(a, c, b)) || (o2 === 0 && on(a, d, b)) || (o3 === 0 && on(c, a, d)) || (o4 === 0 && on(c, b, d));
}
function distPtSeg(p: Pt, a: Pt, b: Pt): number {
  const dx = b.x - a.x, dy = b.y - a.y;
  const L = dx * dx + dy * dy;
  const t = L === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / L));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}
const segs = (pts: readonly Pt[]) => pts.slice(1).map((p, i) => [pts[i]!, p] as const);
type R = { x: number; y: number; w: number; h: number };
const overlap = (a: R, b: R) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const bodyRect = (b: AnyRec): R => (b.kind === 'rect' ? b.rect : { x: b.c.x - b.r, y: b.c.y - b.r, w: 2 * b.r, h: 2 * b.r });
const padRect = (p: AnyRec): R => ({ x: p.at.x - p.w / 2, y: p.at.y - p.h / 2, w: p.w, h: p.h });
const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);

/* ── the engine ───────────────────────────────────────────────────────── */

describe('engine/board', () => {
  const BOARDS = ['a', 'b', 'c', 'd', 'e', 'f'];
  it('Ω at each SELECT spot on each board, POWER OFF (the header table)', () => {
    const table: Record<string, string[]> = {
      r3: ['100 kΩ', '10 kΩ', '10 kΩ', '10 kΩ', '10 kΩ', '10 kΩ'],
      c2: ['20 kΩ', '19.09 kΩ', '20 kΩ', '20 kΩ', '20 kΩ', '20 kΩ'],
      c3: ['10 kΩ', '9.091 kΩ', '10 kΩ', '10 kΩ', '10 kΩ', '0 Ω'],
      u1: ['110 kΩ', '0 Ω', '110 kΩ', '110 kΩ', '110 kΩ', '110 kΩ'],
      tp3: ['0 Ω', '0 Ω', '0 Ω', 'OL', '0 Ω', '0 Ω'],
    };
    for (const [spot, row] of Object.entries(table)) assert.deepEqual(BOARDS.map((b) => read(b, 'ohms', spot, false)), row, spot);
    const d = B.boardReading({ board: 'd', tool: 'ohms', spot: 'tp3', powered: false });
    assert.equal(d.ok && d.tool === 'ohms' && d.kind, 'open');
  });
  // FX6 2026-12-15 (EX-E-011): the V DC meter has a real meter's 10 MΩ input, so board D's undriven TP3 reads 0 V.
  it('V DC TP3 to TP4: POWER ON A 4.5 V · B 0 V · C 4.5 V · D 0 V (the meter’s own input) · E 4.5 V · F 4.5 V; POWER OFF 0 V', () => {
    assert.deepEqual(BOARDS.map((b) => read(b, 'vdc', 'r3', true)), ['4.5 V', '0 V', '4.5 V', '0 V', '4.5 V', '4.5 V']);
    assert.deepEqual(BOARDS.map((b) => read(b, 'vdc', 'r3', false)), BOARDS.map(() => '0 V'));
    const d = B.boardReading({ board: 'd', tool: 'vdc', spot: 'r3', powered: true });
    assert.ok(d.ok && d.tool === 'vdc' && d.kind === 'value' && d.volts === 0, 'a point nothing drives reads 0 V through the meter’s 10 MΩ');
    for (const spot of B.BOARD_SPOTS) assert.equal(read('c', 'vdc', spot, true), '4.5 V', 'V DC always reads TP3, whatever SELECT picks');
  });
  it('SCOPE on TP1: a flat 9 V line, spikes only on board E with POWER ON; POWER OFF a flat 0 V', () => {
    for (const b of BOARDS) {
      const on = B.boardReading({ board: b, tool: 'scope', spot: 'c2', powered: true });
      const off = B.boardReading({ board: b, tool: 'scope', spot: 'c2', powered: false });
      assert.ok(on.ok && on.tool === 'scope' && off.ok && off.tool === 'scope');
      assert.equal(on.display, '9 V');
      assert.equal(on.spikes, b === 'e', b);
      assert.equal(off.display, '0 V');
      assert.equal(off.spikes, false);
      assert.equal(on.trace.scaled, false, 'the spikes are a drawing with no scale');
      assert.ok(off.trace.pts.every((p: Pt) => p.y === 0));
      if (b !== 'e') assert.ok(on.trace.pts.every((p: Pt) => p.y === 1), 'a clean line');
      else assert.ok(on.trace.pts.some((p: Pt) => p.y !== 1));
    }
  });
  it('DC points: healthy TP1 9 V, TP2 4.5 V, TP3 4.5 V; board B TP2 3.462 V with U1 on its bottom rail; board D TP3 floats', () => {
    const c = B.boardStage('c', true);
    assert.ok(c.ok);
    assert.deepEqual([c.tp1Volts, c.tp2Volts, c.tp3Volts, c.opampOutVolts], [9, 4.5, 4.5, 4.5]);
    const b = B.boardStage('b', true);
    assert.ok(b.ok);
    assert.equal(fmtVolts(b.tp2Volts), '3.462 V');
    assert.equal(b.opampOutVolts, 0);
    assert.equal(b.outputAtRail, true);
    const d = B.boardStage('d', true);
    assert.ok(d.ok && d.tp3Volts === null && d.signalRmsAtTp3 === 0);
    const off = B.boardStage('c', false);
    assert.ok(off.ok && off.tp1Volts === 0 && off.tp3Volts === 0);
  });
  it('gain from opamp.ts closedLoopGain with R3 and R2 passed explicitly: 2, board A 11; 200 mV RMS at TP3 on board C', () => {
    for (const b of BOARDS) {
      const s = B.boardStage(b, true);
      assert.ok(s.ok);
      assert.equal(s.gain, b === 'a' ? 11 : 2, b);
    }
    const c = B.boardStage('c', true);
    assert.ok(c.ok);
    assert.equal(c.signalRmsAtTp3, 2 * B.STAGE_SIGNAL_RMS_V);
    assert.equal(c.signalRmsAtTp3, 0.2);
    assert.equal(B.OPAMP_OUT_LOW_V, 0);
    assert.equal(B.OPAMP_OUT_HIGH_V, 9, "this lesson's own rails, independent of opamp.ts defaults");
  });
  it('resistor values come from their bands (resistors.ts): board A R3 brown, black, yellow = 100 kΩ', () => {
    const a = B.bandsOf('a', 'R3');
    assert.deepEqual(a.slice(0, 3), ['brown', 'black', 'yellow']);
    assert.deepEqual(B.bandsOf('c', 'R3').slice(0, 3), ['brown', 'black', 'orange']);
    const d = decodeFourBand(...(a as [any, any, any, any]));
    assert.ok(d.ok && d.ohms === 100e3);
    assert.equal(B.resistorOhms('a', 'R3'), 100e3);
    for (const r of ['R2', 'R3', 'R4', 'R5']) assert.equal(B.resistorOhms('c', r), 10e3, r);
    for (const r of ['R1', 'R6']) assert.equal(B.resistorOhms('c', r), 100e3, r);
  });
  it('refusals, in words: Ω with POWER ON, POWER ON with Ω, BOARD changed with POWER ON, a bad setting', () => {
    const r1 = B.boardReading({ board: 'c', tool: 'ohms', spot: 'r3', powered: true });
    assert.ok(!r1.ok && r1.reason === 'ohms_on_powered' && r1.message.length > 20);
    const r2 = B.boardReading({ board: 'c', tool: 'ohms', spot: 'r3', powered: true, previous: { board: 'c', tool: 'ohms', powered: false } });
    assert.ok(!r2.ok && r2.reason === 'power_on_with_ohms');
    const r3 = B.boardReading({ board: 'd', tool: 'off', spot: 'r3', powered: true, previous: { board: 'c', tool: 'off', powered: true } });
    assert.ok(!r3.ok && r3.reason === 'board_change_powered');
    const r4 = B.boardReading({ board: 'z' as any, tool: 'off', spot: 'r3', powered: false });
    assert.ok(!r4.ok && r4.reason === 'bad_setting');
    for (const r of [r1, r2, r3, r4]) assert.ok(!r.ok && !/NaN|undefined|null/.test(r.message));
  });
  it('board C is the schematic: copper joins exactly the pads of one design net, and both solve to the same DC points', () => {
    const parts = B.boardPassive('c');
    for (const pad of B.PADS) {
      if (pad.net === null) continue;
      const reach = B.copperReach(parts, [pad.id]).nodes;
      const pads = B.PADS.filter((p: AnyRec) => reach.has(p.id)).map((p: AnyRec) => p.id).sort();
      const same = B.PADS.filter((p: AnyRec) => p.net === pad.net && (p.net !== '0V' || p.through || reach.has(p.id))).map((p: AnyRec) => p.id).sort();
      assert.deepEqual(pads, same, `${pad.id} (${pad.net})`);
    }
    const s = solveDc(B.designCircuit(true));
    assert.ok(s.ok);
    assert.equal(s.volts['BIAS'], 4.5);
    assert.equal(s.volts['IN_N'], 4.5);
    assert.equal(s.volts['+9V'], 9);
    const ids = B.designCircuit(false).parts.map((p: AnyRec) => p.id).sort();
    assert.deepEqual(ids, ['C1', 'C2', 'C3', 'C4', 'R1', 'R2', 'R3', 'R4', 'R5', 'R6'], 'the schematic uses the board’s reference names');
    for (const d of B.DESIGN_TABLE) {
      const p = B.PART_BY_ID.get(d.id);
      assert.deepEqual(p.pads.map((x: string) => B.PAD_BY_ID.get(x).net), [d.a, d.b], `${d.id} pads sit on its schematic nets`);
    }
  });
  it('SELECT lights the net through copper only; on board D the light from TP3 stops at the crack', () => {
    const c = B.boardLit('c', 'tp3');
    assert.ok(c.nodes.includes('U1.6') && c.traces.includes(B.CRACK_TRACE));
    const d = B.boardLit('d', 'tp3');
    assert.ok(!d.nodes.includes('U1.6') && d.nodes.includes('K2') && !d.nodes.includes('K1'));
    assert.ok(!d.traces.includes(B.CRACK_TRACE));
    assert.ok(B.boardLit('c', 'c2').plane, 'C2 lights the 0 V plane');
    assert.ok(B.boardLit('b', 'u1').bridge && !B.boardLit('c', 'u1').bridge);
  });
  it('return loops: C2 a short loop, board E (no C2) a long one; board D’s TP3 loop broken at the crack', () => {
    const c2 = B.boardReturn('c', 'c2');
    const e = B.boardReturn('e', 'c2');
    assert.ok(c2.complete && e.complete);
    assert.ok(e.areaMm2 > 2.5 * c2.areaMm2, `short ${c2.areaMm2} against long ${e.areaMm2}`);
    assert.match(c2.words, /U1 pin 7.*0 V plane.*U1 pin 4/);
    const d = B.boardReturn('d', 'tp3');
    assert.ok(!d.complete && d.brokenAt === B.CRACK_TRACE);
    for (const spot of B.BOARD_SPOTS) {
      const r = B.boardReturn('c', spot);
      for (let i = 1; i < r.segments.length; i++) {
        const a = r.segments[i - 1].pts.at(-1);
        const b = r.segments[i].pts[0];
        assert.ok(dist(a, b) < 1e-9, `${spot}: leg ${i} starts where leg ${i - 1} ends`);
      }
      assert.ok(dist(r.segments.at(-1).pts.at(-1), r.segments[0].pts[0]) < 1e-9, `${spot}: the loop closes`);
    }
  });
  it('geometry: true footprint sizes, everything on the board, no clashes', () => {
    const pad = (id: string) => B.PAD_BY_ID.get(id).at;
    for (const r of ['R1', 'R2', 'R3', 'R4', 'R5', 'R6']) {
      const p = B.PART_BY_ID.get(r);
      assert.ok(Math.abs(dist(pad(p.pads[0]), pad(p.pads[1])) - 10.16) < 0.011, `${r} lead pitch 10.16 mm`);
      const rr = p.body.rect;
      assert.deepEqual([Math.max(rr.w, rr.h), Math.min(rr.w, rr.h)], [6.3, 2.5], `${r} body 6.3 × 2.5 mm`);
    }
    for (const n of [1, 2, 3]) assert.ok(Math.abs(dist(pad(`U1.${n}`), pad(`U1.${n + 1}`)) - 2.54) < 0.011, 'DIP pitch 2.54 mm');
    assert.ok(Math.abs(dist(pad('U1.1'), pad('U1.8')) - 7.62) < 0.011, 'DIP rows 7.62 mm apart');
    assert.ok(Math.abs(dist(pad('C1.1'), pad('C1.2')) - 5.0) < 0.011);
    assert.ok(Math.abs(dist(pad('C2.1'), pad('C2.2')) - 1.9) < 0.011);
    for (const c of ['C3', 'C4']) assert.ok(Math.abs(dist(pad(`${c}.P`), pad(`${c}.N`)) - 2.0) < 0.011);
    for (const j of ['J1', 'J2', 'J3']) assert.ok(Math.abs(dist(pad(`${j}.1`), pad(`${j}.2`)) - 2.54) < 0.011);
    const inBoard = (r: R) => r.x >= 0 && r.y >= 0 && r.x + r.w <= B.BOARD_W_MM && r.y + r.h <= B.BOARD_H_MM;
    for (const p of B.PADS) assert.ok(inBoard(padRect(p)), `${p.id} on the board`);
    for (const p of B.PARTS) {
      assert.ok(inBoard(bodyRect(p.body)), `${p.id} body on the board`);
      assert.ok(inBoard(p.label.rect), `${p.id} name on the board`);
    }
    const bodies = B.PARTS.filter((p: AnyRec) => p.kind !== 'test_point');
    for (let i = 0; i < bodies.length; i++)
      for (let j = i + 1; j < bodies.length; j++) assert.ok(!overlap(bodyRect(bodies[i].body), bodyRect(bodies[j].body)), `${bodies[i].id} and ${bodies[j].id} bodies clash`);
    const labels = [...B.PARTS.map((p: AnyRec) => [p.id, p.label.rect]), ...B.PLUS_MARKS.map((m: AnyRec) => [`+${m.part}`, m.rect])] as [string, R][];
    for (let i = 0; i < labels.length; i++) {
      for (let j = i + 1; j < labels.length; j++) assert.ok(!overlap(labels[i]![1], labels[j]![1]), `${labels[i]![0]} and ${labels[j]![0]} names clash`);
      for (const p of B.PADS) assert.ok(!overlap(labels[i]![1], padRect(p)), `${labels[i]![0]} name covers pad ${p.id}`);
      for (const p of B.PARTS) if (`${p.id}` !== labels[i]![0] && `+${p.id}` !== labels[i]![0]) assert.ok(!overlap(labels[i]![1], bodyRect(p.body)) || p.kind === 'electrolytic' && labels[i]![0].startsWith('+'), `${labels[i]![0]} name on ${p.id}'s body`);
    }
    for (const via of B.VIAS) assert.ok(inBoard({ x: via.at.x - 0.45, y: via.at.y - 0.45, w: 0.9, h: 0.9 }));
  });
  it('tracks: no same-layer crossings, each its own lane, clear of other nets’ pads; the plane routes stay off the bottom track', () => {
    const at = (id: string): Pt => B.PAD_BY_ID.get(id)?.at ?? B.VIAS.find((v: AnyRec) => v.id === id)?.at ?? B.JUNCTIONS[id];
    for (const t of B.TRACES) {
      assert.ok(dist(t.pts[0], at(t.from)) < 1e-9 && dist(t.pts.at(-1), at(t.to)) < 1e-9, `${t.id} runs from ${t.from} to ${t.to}`);
      for (const [a, b] of segs(t.pts)) assert.ok(a.x === b.x || a.y === b.y, `${t.id}: straight runs only`);
    }
    const ends = (t: AnyRec) => new Set([t.from, t.to]);
    for (let i = 0; i < B.TRACES.length; i++)
      for (let j = i + 1; j < B.TRACES.length; j++) {
        const s = B.TRACES[i], u = B.TRACES[j];
        if (s.layer !== u.layer) continue;
        const shared = [...ends(s)].filter((n) => ends(u).has(n));
        for (const [a, b] of segs(s.pts))
          for (const [c, d] of segs(u.pts)) {
            if (!segX(a, b, c, d)) continue;
            const touchAtShared = shared.some((n) => {
              const p = at(n);
              return (dist(p, a) < 1e-9 || dist(p, b) < 1e-9) && (dist(p, c) < 1e-9 || dist(p, d) < 1e-9);
            });
            assert.ok(touchAtShared, `${s.id} and ${u.id} cross or share a lane on the ${s.layer} layer`);
          }
      }
    for (const t of B.TRACES) {
      for (const p of B.PADS) {
        if (p.net === t.net && (p.net !== null)) continue;
        if (t.layer === 'bottom' && !p.through) continue;
        const clear = Math.min(...segs(t.pts).map(([a, b]) => distPtSeg(p.at, a, b))) - Math.max(p.w, p.h) / 2 - t.widthMm / 2;
        assert.ok(clear >= 0.25, `${t.id} passes ${clear.toFixed(2)} mm from ${p.id}`);
      }
    }
    const bottom = B.TRACES.filter((t: AnyRec) => t.layer === 'bottom');
    for (const spot of B.BOARD_SPOTS)
      for (const board of ['c', 'e']) {
        for (const s of B.boardReturn(board, spot).segments) {
          if (s.leg.kind !== 'plane') continue;
          for (const [a, b] of segs(s.pts)) for (const t of bottom) for (const [c, d] of segs(t.pts)) assert.ok(!segX(a, b, c, d), `${spot} plane route crosses ${t.id}`);
        }
      }
  });
  it('names at 9 pt or more; the drawing and the strip least heights add to 253; proved at both phone panel widths', async () => {
    assert.ok(B.LABEL_PT >= 9);
    assert.ok(B.LABEL_H_MM * B.STAGE_PT_PER_MM >= 9);
    const S = M.STAGE_19;
    const PG = await import('../src/screens/lab/electronics/art/panels/geometry.ts');
    assert.equal(S.w, PG.NARROW_PANEL_W);
    assert.equal(S.phoneW, PG.PHONE_PANEL_W);
    assert.equal(S.drawingMinH + S.stripMinH, 253, 'the two least heights fit the drawing’s 255 dp share of a 365 dp glass');
    assert.equal(S.ptPerMm, B.STAGE_PT_PER_MM);
  });
});

/* ── the bench model ──────────────────────────────────────────────────── */

const ALL = combos(M.CONTROLS_19);
const STATE_IDS = new Set(LESSON_19.interaction.states.map((s: AnyRec) => s.id));

/** Every number each state's caption quotes: shown in the readouts or the scene whenever the state is returned, or a
 *  reading the caption names its own settings for ("With POWER ON, …"), checked at those settings. */
const CAPTION_NUMBERS: Record<string, { text: string; ok: (m: AnyRec) => boolean }[]> = {
  e19_good: [
    { text: '4.5 V', ok: (m) => shows(m, '4.5 V') && read('c', 'vdc', 'r3', true) === '4.5 V' },
    { text: '9 V', ok: (m) => m.scene.circuit.supply === '9 V' },
  ],
  e19_a_found: [
    { text: '100 kΩ', ok: (m) => m.bezel[1].v === '100 kΩ' },
    { text: '10 kΩ', ok: (m) => m.scene.schematic.values.R3 === '10 kΩ' },
    { text: '4.5 V', ok: () => read('a', 'vdc', 'r3', true) === '4.5 V' },
    { text: '11', ok: (m) => m.scene.circuit.gain === 11 },
    { text: '2', ok: (m) => m.scene.circuit.designGain === 2 },
  ],
  e19_b_found: [
    { text: 'pin 3', ok: (m) => shows(m, 'pin 3') },
    { text: 'pin 4', ok: (m) => shows(m, 'pin 4') },
    { text: '0 Ω', ok: (m) => m.bezel[1].v === '0 Ω' },
    { text: '110 kΩ', ok: (m) => m.bezel[2].v === '110 kΩ' },
    { text: '100 kΩ', ok: (m) => m.scene.schematic.values.R1 === '100 kΩ' },
    { text: '10 kΩ', ok: (m) => m.scene.schematic.values.R5 === '10 kΩ' },
    { text: '0 V', ok: () => read('b', 'vdc', 'r3', true) === '0 V' },
    { text: '4.5 V', ok: () => read('c', 'vdc', 'r3', true) === '4.5 V' },
  ],
  e19_d_found: [
    { text: 'pin 6', ok: (m) => shows(m, 'pin 6') },
    { text: 'OL', ok: (m) => m.bezel[1].v === 'OL' },
    { text: '0 Ω', ok: (m) => m.bezel[2].v === '0 Ω' },
    { text: '0 V', ok: () => read('d', 'vdc', 'tp3', true) === '0 V' },
    { text: '4.5 V', ok: () => read('c', 'vdc', 'tp3', true) === '4.5 V' },
  ],
  e19_e_found: [
    { text: '20 kΩ', ok: () => read('e', 'ohms', 'c2', false) === '20 kΩ' && read('c', 'ohms', 'c2', false) === '20 kΩ' },
    { text: '4.5 V', ok: () => read('e', 'vdc', 'c2', true) === '4.5 V' },
    { text: '9 V', ok: (m) => m.bezel[1].v === '9 V' && m.bezel[1].sub === 'SPIKES' && m.bezel[2].sub === 'CLEAN LINE' },
  ],
  e19_f_found: [
    { text: '0 Ω', ok: (m) => m.bezel[1].v === '0 Ω' },
    { text: '4.5 V', ok: (m) => m.scene.circuit.bias === '4.5 V' },
    { text: '10 kΩ', ok: (m) => m.bezel[2].v === '10 kΩ' },
  ],
  e19_return_c2: [
    { text: 'pin 7', ok: (m) => shows(m, 'U1 pin 7') },
    { text: 'pin 4', ok: (m) => shows(m, 'U1 pin 4') },
    { text: '0 V', ok: (m) => shows(m, '0 V plane') },
  ],
  e19_return_open: [],
  e19_fault_search: [],
  e19_ohms_refused: [],
};

describe('Lesson 19 bench model', () => {
  it('the dock matches the lesson (benchProblems), option labels included', () => {
    const problems = BT.benchProblems({
      lesson: LESSON_19,
      start: M.START_19,
      controls: M.CONTROLS_19,
      view: () => {
        throw 0;
      },
      keyCells: LESSON_19.figure.key.map(() => ({ swatch: null })),
    });
    assert.deepEqual(problems, []);
    assert.deepEqual(M.ANCHORS_19, ['drawing']);
  });

  it('every caption number is listed (none skipped)', () => {
    for (const s of LESSON_19.interaction.states) {
      const list = CAPTION_NUMBERS[s.id];
      assert.ok(list, `${s.id} has a number list`);
      for (const n of numbersIn(s.caption)) assert.ok(list!.some((e) => new RegExp(`(?<![0-9.])${n.replace('.', '\\.')}(?![0-9])`).test(e.text)), `${s.id}: "${n}" is not checked`);
    }
  });

  it(`sweep of all ${ALL.length} settings: real states, 2 to 5 readouts, a summary, no NaN / Infinity / undefined / null, captions true`, () => {
    const seen = new Set<string>();
    for (const v of ALL) {
      const m = M.model19(v);
      const tag = keyOf(v);
      assert.ok(m.states.length >= 1 && m.states.length <= 3, `${tag}: ${m.states.length} states`);
      for (const s of m.states) {
        assert.ok(STATE_IDS.has(s), `${tag}: unknown state ${s}`);
        seen.add(s);
        for (const e of CAPTION_NUMBERS[s]!) assert.ok(e.ok(m), `${tag}: ${s} quotes "${e.text}" but the display does not show it`);
      }
      assert.ok(m.bezel.length >= 2 && m.bezel.length <= 5);
      assert.ok(m.summary.trim().length > 20);
      for (const b of m.bezel) for (const x of [b.k, b.v, b.vA11y ?? '', b.sub ?? '']) assert.ok(!/NaN|Infinity|undefined|null/.test(x), `${tag}: "${x}"`);
      assert.ok(!/NaN|Infinity|undefined|null/.test(m.summary), `${tag}: ${m.summary}`);
      assert.ok(!/NaN|Infinity|undefined/.test(JSON.stringify(m.scene)), `${tag}: scene`);
      assert.equal(m.keyHere.length, LESSON_19.figure.key.length);
      // the drawing's size rules and the circuit's facts are two fields (tsc 02:10: one `stage` field was declared twice)
      assert.ok(m.scene.stageSize && m.scene.stageSize === M.STAGE_19, `${tag}: scene.stageSize`);
      assert.ok(m.scene.circuit && typeof m.scene.circuit.supply === 'string' && Number.isFinite(m.scene.circuit.gain), `${tag}: scene.circuit`);
      assert.ok(!('stage' in m.scene), `${tag}: no field named stage`);
      // the found states and their task conditions are the same thing
      const found = m.states.find((s: string) => s.endsWith('_found'));
      if (found) assert.equal(found, `e19_${v.board}_found`);
      if (v.board === 'c') assert.ok(m.states.includes('e19_good'));
      else assert.ok(!m.states.includes('e19_good'));
    }
    assert.deepEqual([...seen].sort(), [...STATE_IDS].sort(), 'every state is returned somewhere');
    assert.ok(!STATE_IDS.has('e19_board_refused'), 'the never-returned board refusal is gone from the lesson (lead ruling 1)');
  });

  it('a refused setup: TOOL Ω with POWER ON, refused first, readings NO_READING', () => {
    for (const v of ALL.filter((x) => x.tool === 'ohms' && x.power === 'on')) {
      const m = M.model19(v);
      assert.equal(m.refused, true);
      assert.equal(m.states[0], 'e19_ohms_refused');
      assert.equal(m.bezel[1].v, NO_READING);
      assert.equal(m.bezel[2].v, NO_READING);
      assert.equal(m.scene.instrument.display, NO_READING);
    }
    for (const v of ALL.filter((x) => !(x.tool === 'ohms' && x.power === 'on'))) assert.equal(M.model19(v).refused, undefined);
  });

  it('locks: BOARD with POWER ON (the circuit lock), LAYER on SCHEMATIC; nothing else', () => {
    const c = (id: string) => M.CONTROLS_19.find((x: AnyRec) => x.id === id);
    assert.equal(lockReason(c('board'), { ...M.START_19, power: 'on' }), BT.POWER_LOCK_REASON);
    assert.equal(lockReason(c('board'), M.START_19), null);
    assert.ok(lockReason(c('layer'), { ...M.START_19, show: 'schematic' }));
    for (const v of ALL) for (const id of ['select', 'show', 'tool', 'power']) assert.equal(lockReason(c(id), v), null);
    for (const v of ALL.filter((x) => x.show === 'schematic')) {
      const a = M.model19({ ...v, layer: 'top' });
      const b = M.model19({ ...v, layer: 'bottom' });
      assert.deepEqual([a.states, a.bezel, a.summary], [b.states, b.bezel, b.summary], 'LAYER does nothing on the schematic');
    }
  });

  it('every task proof state and walkthrough target is reachable from START under the locks; no proof is the start state', () => {
    const R = reachable(M.START_19, M.CONTROLS_19);
    const states = new Set(R.flatMap((v) => M.model19(v).states));
    const start = M.model19(M.START_19).states;
    assert.deepEqual(start, ['e19_good']);
    const task = LESSON_19.task as AnyRec[];
    assert.ok(task.length >= 2 && task.length <= 4);
    task.forEach((t, i) => {
      assert.equal(t.id, `e19_t${i + 1}`);
      for (const p of t.proof) {
        assert.ok(states.has(p), `${p} reachable`);
        assert.ok(!start.includes(p), `${p} is not the start state`);
      }
    });
    for (const s of LESSON_19.walkthrough) assert.ok(R.some((v) => v[s.target.control] === s.target.value), `${s.id} target reachable`);
  });

  it('task lines: the numbers they quote are on the display at their settings', () => {
    const at: Record<string, Values> = {
      e19_a_found: { board: 'a', select: 'r3', tool: 'ohms', power: 'off' },
      e19_b_found: { board: 'b', select: 'u1', tool: 'ohms', power: 'off' },
      e19_d_found: { board: 'd', select: 'tp3', tool: 'ohms', power: 'off' },
      e19_e_found: { board: 'e', select: 'c2', tool: 'scope', power: 'on' },
      e19_f_found: { board: 'f', select: 'c3', tool: 'ohms', power: 'off' },
    };
    const quoted: Record<string, string[]> = {
      e19_t1: ['100 kΩ', '10 kΩ'],
      e19_t2: ['pin 3', 'pin 4', '0 Ω'],
      e19_t3: ['pin 6', 'OL'],
      e19_t4: ['9 V'],
    };
    for (const t of LESSON_19.task as AnyRec[]) {
      for (const n of numbersIn(t.text)) assert.ok(quoted[t.id]!.some((q) => q.includes(n)), `${t.id}: "${n}" not checked`);
      for (const p of t.proof) {
        const m = M.model19({ ...M.START_19, ...at[p] });
        assert.ok(m.states.includes(p), `${t.id}: ${p} at its settings`);
        for (const q of quoted[t.id]!) {
          const here = shows(m, q) || (q === '10 kΩ' && m.scene.schematic.values.R3 === q);
          if (t.id === 'e19_t2' && (q === 'pin 3' || q === 'pin 4') && p === 'e19_f_found') continue;
          assert.ok(here, `${t.id} at ${p}: "${q}" is on the display`);
        }
      }
    }
  });

  it('walking the guide in order: each NOTICE’s numbers and words are on the display, and the guide lands on its states', () => {
    const quoted: Record<string, string[]> = {
      select_c2: ['100 nF', '+9 V', 'pin 7', '0 V'],
      return_path: ['pin 7', '0 V plane', 'pin 4'],
      layer_bottom: ['0 V plane'],
      board_d: ['pin 6'],
      select_tp3: ['pin 6'],
      ohms_tp3: ['pin 6', 'OL', '0 Ω'],
    };
    let v: Values = { ...M.START_19 };
    for (const s of LESSON_19.walkthrough) {
      const c = M.CONTROLS_19.find((x: AnyRec) => x.id === s.target.control);
      assert.equal(lockReason(c, v), null, `${s.id}: ${s.target.control} is not locked`);
      v = { ...v, [s.target.control]: s.target.value };
      const m = M.model19(v);
      for (const n of numbersIn(s.notice)) assert.ok(quoted[s.id]!.some((q) => q.includes(n)), `${s.id}: "${n}" not checked`);
      for (const q of quoted[s.id]!) assert.ok(shows(m, q), `${s.id}: "${q}" is not on the display`);
      if (s.id === 'select_c2') assert.equal(m.scene.selected.callout.title, 'C2 100 nF');
      if (s.id === 'return_path') assert.ok(m.states.includes('e19_return_c2') && m.scene.returnPath.complete);
      if (s.id === 'layer_bottom') assert.ok(m.scene.plane.onShownLayer && m.keyHere[7]);
      if (s.id === 'board_d') assert.deepEqual(m.scene.faults.map((f: AnyRec) => f.mark.kind), ['crack']);
      if (s.id === 'select_tp3') assert.equal(m.scene.selected.stopsAt?.node, 'K2', 'the light stops at the crack');
      if (s.id === 'ohms_tp3') {
        assert.equal(m.states[0], 'e19_d_found');
        assert.deepEqual([m.bezel[1].v, m.bezel[2].v], ['OL', '0 Ω']);
      }
    }
  });

  it('fault marks only where the lesson says the clue can be seen; none on board C or the schematic', () => {
    const where: Record<string, string[]> = { a: ['top'], b: ['top', 'bottom'], c: [], d: ['bottom'], e: ['top'], f: ['top'] };
    for (const v of ALL) {
      const m = M.model19(v);
      const expect = v.show !== 'schematic' && where[v.board as string]!.includes(v.layer as string);
      assert.equal(m.scene.faults.length, expect ? 1 : 0, keyOf(v));
    }
  });

  it('the scene: SELECT light and return loop as the lesson describes, the schematic with the board’s names', () => {
    const m = M.model19({ ...M.START_19, select: 'c2', show: 'return_path' });
    assert.ok(m.scene.parts.find((p: AnyRec) => p.id === 'C2').selected);
    assert.ok(m.scene.parts.find((p: AnyRec) => p.id === 'C2').pads.every((p: AnyRec) => p.lit));
    assert.ok(m.scene.returnPath && m.scene.returnPath.segments.some((s: AnyRec) => s.layer === 'bottom'));
    assert.equal(M.model19({ ...M.START_19, show: 'board' }).scene.returnPath, null);
    const e = M.model19({ ...M.START_19, board: 'e', select: 'c2' });
    assert.equal(e.scene.parts.find((p: AnyRec) => p.id === 'C2').fitted, false);
    const f = M.model19({ ...M.START_19, board: 'f' });
    assert.equal(f.scene.parts.find((p: AnyRec) => p.id === 'C3').stripePad, 'C3.P');
    assert.equal(M.model19(M.START_19).scene.parts.find((p: AnyRec) => p.id === 'C3').stripePad, 'C3.N');
    const s = M.model19({ ...M.START_19, show: 'schematic', select: 'u1' });
    assert.equal(s.scene.view, 'schematic');
    assert.deepEqual([...s.scene.schematic.lit.nets].sort(), ['+9V', '0V', 'AMP_OUT', 'IN_N', 'IN_P']);
    assert.equal(s.keyHere[6], false, 'no vias on the schematic');
    const scope = M.model19({ ...M.START_19, board: 'e', select: 'c2', tool: 'scope', power: 'on' });
    assert.ok(scope.scene.instrument.scope.spikes);
    assert.deepEqual(scope.scene.instrument.probes, ['TP1.1', 'TP4.1']);
  });
});
