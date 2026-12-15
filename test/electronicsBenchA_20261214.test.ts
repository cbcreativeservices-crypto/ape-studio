/**
 * Electronics Workbench lab, bench models of GROUP A: Lessons 2, 3 and 4.
 * src/screens/lab/electronics/benches/lesson0{2,3,4}Model.ts
 *
 * Pins, per lesson: the bench's wiring to its lesson data (benchProblems); a sweep of EVERY
 * setting (states that exist, 2 to 5 readouts, a summary, no NaN / Infinity / undefined /
 * null anywhere a learner reads); that the lessons' refusals are locks (no setting the page can
 * reach is refused); that every task proof state and every walkthrough target is reachable from
 * START through changes the locks allow; the walkthrough walked IN ORDER from START with every
 * number its NOTICE quotes on the readouts or the drawing; every number a state caption, a task
 * line or a quick check quotes; the spec numbers of each lesson header; and cross-checks against
 * the engines (the board and the schematic of Lesson 2 solve alike, the Lesson 4 potentiometer
 * agrees with engine/loading.ts potOutput, the Lesson 3 bands with decodeFourBand).
 *
 * supply.ts and loading.ts CALL the Calculator Lab, whose files use extensionless imports, so
 * this file registers the resolve hook (common brief §5) and loads everything after it.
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
const { benchProblems, isPowered, POWER_LOCK_REASON } = await import(`${EW}bench/benchTypes.ts`);
const { NO_READING } = await import(`${EW}engine/fmt.ts`);
const { solveDc, netDifference } = await import(`${EW}engine/network.ts`);
const { decodeFourBand } = await import(`${EW}engine/resistors.ts`);
const { potOutput } = await import(`${EW}engine/loading.ts`);
const M2 = await import(`${EW}benches/lesson02Model.ts`);
const M3 = await import(`${EW}benches/lesson03Model.ts`);
const M4 = await import(`${EW}benches/lesson04Model.ts`);
const { LESSON_02 } = await import(`${EW}data/lesson02.ts`);
const { LESSON_03 } = await import(`${EW}data/lesson03.ts`);
const { LESSON_04 } = await import(`${EW}data/lesson04.ts`);

type AnyRec = Record<string, any>;
type Values = Readonly<Record<string, string | number>>;
type Out = { states: string[]; refused?: boolean; bezel: AnyRec[]; summary: string; keyHere?: boolean[]; scene: AnyRec };
type Def = {
  tag: string;
  lesson: AnyRec;
  start: Values;
  controls: readonly AnyRec[];
  model: (v: Values) => Out;
  settle?: (next: Values, changed: string) => Values;
  anchors: readonly string[];
  /** Slider values the sweep and the explorer use. */
  slider: Record<string, number[]>;
};

const POT_ALL = Array.from({ length: 21 }, (_, i) => i * 5);
const DEFS: Def[] = [
  { tag: 'L2', lesson: LESSON_02, start: M2.START_02, controls: M2.CONTROLS_02, model: M2.model02, anchors: M2.ANCHORS_02, slider: {} },
  { tag: 'L3', lesson: LESSON_03, start: M3.START_03, controls: M3.CONTROLS_03, model: M3.model03, anchors: M3.ANCHORS_03, slider: {} },
  { tag: 'L4', lesson: LESSON_04, start: M4.START_04, controls: M4.CONTROLS_04, model: M4.model04, settle: M4.settle04, anchors: M4.ANCHORS_04, slider: { pot: POT_ALL } },
];

/* ── helpers ──────────────────────────────────────────────────────────────── */

const stateIds = (L: AnyRec): Set<string> => new Set(L.interaction.states.map((s: AnyRec) => s.id));
const caption = (L: AnyRec, id: string): string => L.interaction.states.find((s: AnyRec) => s.id === id)!.caption;

/** The reason a control is locked now (BenchLessonPage.lockReason, re-stated for node). */
function lockReason(c: AnyRec, v: Values): string | undefined {
  if (c.circuit && isPowered(v)) return POWER_LOCK_REASON;
  return c.lockedWhen?.(v) ?? undefined;
}

function optionValues(d: Def, c: AnyRec): (string | number)[] {
  if (c.kind === 'keys' || c.kind === 'steps') return c.options.map((o: AnyRec) => o.id);
  if (c.kind === 'slider') return d.slider[c.id] ?? [c.min, c.max];
  return [];
}

/** Every combination of every control's values. */
function combos(d: Def): Values[] {
  let out: Record<string, string | number>[] = [{}];
  for (const c of d.controls) {
    const vals = optionValues(d, c);
    if (!vals.length) continue;
    out = out.flatMap((o) => vals.map((x) => ({ ...o, [c.id]: x })));
  }
  return out;
}

/** A change as the page makes it: refused (null) while the control is locked; then `settle`. */
function change(d: Def, v: Values, id: string, value: string | number): Values | null {
  const c = d.controls.find((x) => x.id === id);
  if (!c || lockReason(c, v)) return null;
  const next = { ...v, [id]: value };
  return d.settle ? d.settle(next, id) : next;
}

const keyOf = (v: Values): string => JSON.stringify(Object.keys(v).sort().map((k) => [k, v[k]]));

/** Every setting reachable from START through changes the locks allow. */
function explore(d: Def): Values[] {
  const seen = new Map<string, Values>([[keyOf(d.start), d.start]]);
  const queue: Values[] = [d.start];
  while (queue.length) {
    const v = queue.shift()!;
    for (const c of d.controls) {
      for (const x of optionValues(d, c)) {
        const n = change(d, v, c.id, x);
        if (!n) continue;
        const k = keyOf(n);
        if (!seen.has(k)) {
          seen.set(k, n);
          queue.push(n);
        }
      }
    }
  }
  return [...seen.values()];
}

const TOKEN = /(¼|\d+(?:\.\d+)?)\s(mA|µA|mV|V|mW|W|kΩ|Ω|%)(?![A-Za-z])/g;
/** Every "number unit" a text quotes ("0 V REF" is a name, not a reading, so it is left out). */
function tokens(text: string): string[] {
  return [...text.replace(/0 V REF/g, 'REF').matchAll(TOKEN)].map((m) => `${m[1]} ${m[2]}`);
}
function strings(x: unknown, out: string[] = []): string[] {
  if (typeof x === 'string') out.push(x);
  else if (Array.isArray(x)) x.forEach((y) => strings(y, out));
  else if (x && typeof x === 'object') Object.values(x).forEach((y) => strings(y, out));
  return out;
}
function numbers(x: unknown, out: number[] = []): number[] {
  if (typeof x === 'number') out.push(x);
  else if (Array.isArray(x)) x.forEach((y) => numbers(y, out));
  else if (x && typeof x === 'object') Object.values(x).forEach((y) => numbers(y, out));
  return out;
}
/** What the learner can read now: the readouts and every word on the drawing. */
function shown(o: Out): Set<string> {
  const txt = [...o.bezel.flatMap((b) => [b.v, b.sub ?? '']), ...strings(o.scene)];
  return new Set(txt.flatMap(tokens));
}
function missingTokens(text: string, o: Out, skip: readonly string[] = []): string[] {
  const have = shown(o);
  return tokens(text).filter((t) => !skip.includes(t) && !have.has(t));
}
const bez = (o: Out, k: string): string => {
  const b = o.bezel.find((x) => x.k === k);
  assert.ok(b, `no readout ${k}`);
  return b.v;
};
const BAD = /NaN|Infinity|undefined|null/;

/** Numbers a caption quotes only as examples at named settings (checked at those settings only). */
const EXAMPLES: Record<string, { control: string; at: Record<number, string[]> }> = {
  e04_pot: { control: 'pot', at: { 50: ['5 V', '50 %'], 25: ['2.5 V', '25 %'] } },
  e04_pot_loaded: { control: 'pot', at: { 50: ['3.333 V', '50 %', '5 V'], 25: ['1.818 V', '25 %', '2.5 V'] } },
};

/* ── generic checks, every lesson ─────────────────────────────────────────── */

for (const d of DEFS) {
  describe(`${d.tag} bench model: wiring and sweep`, () => {
    it('benchProblems is empty', () => {
      const p = benchProblems({
        lesson: d.lesson,
        start: d.start,
        controls: d.controls,
        view: () => {
          throw 0;
        },
        keyCells: d.lesson.figure.key.map(() => ({ swatch: null })),
      });
      assert.deepEqual(p, []);
    });

    it('anchors are the panels the tour and walkthrough point at', () => {
      const ctl = new Set(d.controls.map((c) => c.id));
      const nn = String(d.lesson.num).padStart(2, '0');
      const all = [...d.lesson.tour, ...d.lesson.walkthrough].flatMap((s: AnyRec) => (Array.isArray(s.anchor) ? s.anchor : [s.anchor]));
      const panels = new Set(
        all
          .map((a: string) => a.replace(`ew.${nn}.`, ''))
          .filter((l: string) => !ctl.has(l) && !['readouts', 'key', 'task', 'checks'].includes(l)),
      );
      assert.deepEqual([...panels].sort(), [...d.anchors].sort());
    });

    it('every combination: lesson states, 2 to 5 readouts, a summary, no bad values', () => {
      const ids = stateIds(d.lesson);
      const all = combos(d);
      assert.ok(all.length >= 32);
      for (const v of all) {
        const o = d.model(v);
        const tag = `${d.tag} ${JSON.stringify(v)}`;
        assert.ok(o.states.length >= 1 && o.states.length <= 3, `${tag}: ${o.states.length} states`);
        for (const s of o.states) assert.ok(ids.has(s), `${tag}: unknown state ${s}`);
        assert.equal(new Set(o.states).size, o.states.length, `${tag}: a state twice`);
        assert.ok(o.bezel.length >= 2 && o.bezel.length <= 5, `${tag}: ${o.bezel.length} readouts`);
        for (const b of o.bezel) {
          assert.ok(b.k && b.k === b.k.toUpperCase(), `${tag}: key ${b.k}`);
          for (const s of [b.v, b.vA11y, b.sub ?? '']) assert.ok(!BAD.test(String(s)), `${tag}: readout ${b.k} = ${s}`);
          assert.ok(b.v.length > 0, `${tag}: empty readout ${b.k}`);
        }
        assert.ok(o.summary.length > 20 && !BAD.test(o.summary), `${tag}: summary "${o.summary}"`);
        assert.ok(!/[—–]| - /.test(o.summary), `${tag}: a dash in the summary`);
        for (const s of strings(o.scene)) assert.ok(!BAD.test(s), `${tag}: scene text "${s}"`);
        for (const x of numbers(o.scene)) assert.ok(Number.isFinite(x), `${tag}: scene number ${x}`);
        assert.equal(o.keyHere?.length, d.lesson.figure.key.length, `${tag}: keyHere`);
        assert.notEqual(o.refused, true, `${tag}: no setting of this bench is refused (its refusals are locks)`);
      }
    });

    it('a circuit change while POWER is ON is the POWER lock, and the lesson keeps no refused state nothing can show (ruling 2)', () => {
      assert.equal(d.lesson.interaction.states.some((s: AnyRec) => /_refused$/.test(s.id)), false);
      const circuitCtl = d.controls.filter((c) => c.circuit);
      assert.ok(circuitCtl.length >= 1);
      for (const v of combos(d)) {
        if (!isPowered(v)) continue;
        for (const c of circuitCtl) assert.equal(lockReason(c, v), POWER_LOCK_REASON);
      }
      // Every state of the lesson is one the bench can show (no dead learner text).
      const reach = new Set(explore(d).flatMap((v) => d.model(v).states));
      for (const s of d.lesson.interaction.states) assert.ok(reach.has(s.id), `${s.id} is never shown`);
    });

    it('every task proof state and every walkthrough target is reachable from START', () => {
      const reach = explore(d);
      const seenStates = new Set(reach.flatMap((v) => d.model(v).states));
      const startStates = new Set(d.model(d.start).states);
      assert.ok(d.lesson.task?.length >= 2 && d.lesson.task.length <= 4);
      for (const t of d.lesson.task) {
        for (const s of t.proof) {
          assert.ok(seenStates.has(s), `${t.id}: ${s} not reachable`);
          assert.ok(!startStates.has(s), `${t.id}: ${s} is on screen at START`);
        }
      }
      for (const step of d.lesson.walkthrough) {
        const { control, value } = step.target;
        const ok = control === 'state' ? seenStates.has(value) : reach.some((v) => String(v[control]) === String(value));
        assert.ok(ok, `${step.id}: ${control}=${value} not reachable`);
      }
    });

    it('every number a state caption quotes is on the readouts or the drawing whenever that state shows', () => {
      for (const v of explore(d)) {
        const o = d.model(v);
        for (const s of o.states) {
          const ex = EXAMPLES[s];
          const skip = ex ? Object.values(ex.at).flat() : [];
          assert.deepEqual(missingTokens(caption(d.lesson, s), o, skip), [], `${d.tag} ${s} at ${JSON.stringify(v)}`);
          if (ex) {
            const here = ex.at[Number(v[ex.control])];
            if (here) for (const t of here) assert.ok(shown(o).has(t), `${s}: ${t} at ${ex.control} ${v[ex.control]}`);
          }
        }
      }
      // The example settings are themselves reachable with the state showing.
      for (const [s, ex] of Object.entries(EXAMPLES)) {
        if (!stateIds(d.lesson).has(s)) continue;
        for (const at of Object.keys(ex.at)) assert.ok(explore(d).some((v) => Number(v[ex.control]) === Number(at) && d.model(v).states.includes(s)), `${s} at ${at}`);
      }
    });

    it('every number a task line quotes is on screen whenever its proof state shows', () => {
      const reach = explore(d);
      // A proof state counts once it has been on the display (taskDone), so each one is checked on its own.
      for (const t of d.lesson.task) {
        for (const s of t.proof) {
          const at = reach.filter((v) => d.model(v).states.includes(s));
          assert.ok(at.length > 0, `${t.id} ${s}`);
          for (const v of at) assert.deepEqual(missingTokens(t.text, d.model(v)), [], `${t.id} at ${JSON.stringify(v)}`);
        }
      }
    });

    it('the walkthrough, walked in order from START: each target allowed, each NOTICE number on screen', () => {
      let v: Values = d.start;
      for (const step of d.lesson.walkthrough) {
        const { control, value } = step.target;
        const before = d.model(v);
        assert.notEqual(String(v[control]), String(value), `${step.id}: target already true`);
        const c = d.controls.find((x) => x.id === control)!;
        if (c.kind === 'keys') {
          const label = c.options.find((o: AnyRec) => o.id === value)?.label;
          assert.ok(label && step.do.includes(`pick ${label}.`), `${step.id}: DO names the key as it prints (${label})`);
        }
        const n = change(d, v, control, c.kind === 'slider' ? Number(value) : value);
        assert.ok(n, `${step.id}: ${control} is locked (${lockReason(c, v)})`);
        v = n!;
        const o = d.model(v);
        assert.ok(o.states.length && before.states.length);
        assert.deepEqual(missingTokens(step.notice, o), [], `${step.id}: ${step.notice}`);
      }
    });
  });
}

/* ── the words (not numbers) a NOTICE or a task line quotes from the readouts ─ */

describe('readout words the walkthrough and the task quote', () => {
  /** step id → readouts that must read so once the step is done (walked in order from START). */
  const AFTER: Record<string, Record<string, [string, string][]>> = {
    L2: { view_board: [['LOOP', 'OPEN']], power_on_open: [['LOOP', 'OPEN']], close_switch: [['LOOP', 'COMPLETE']] },
    L3: {
      power_on_1k: [['MODE', 'CV'], ['RATING', 'INSIDE']],
      power_off_1: [['MODE', 'OFF']],
      power_on_100: [['MODE', 'CV'], ['RATING', 'OVER']],
      limit_20: [['MODE', 'CC']],
    },
    L4: {},
  };
  for (const d of DEFS) {
    it(`${d.tag}: each step leaves the readouts its NOTICE names`, () => {
      let v: Values = d.start;
      for (const step of d.lesson.walkthrough) {
        v = change(d, v, step.target.control, step.target.value)!;
        const o = d.model(v);
        for (const [k, want] of AFTER[d.tag]![step.id] ?? []) assert.equal(bez(o, k), want, `${step.id} ${k}`);
        if (d.tag === 'L4' && step.id === 'pick_parallel') {
          const load = d.controls.find((c) => c.id === 'load')!;
          assert.equal(lockReason(load, v), caption(LESSON_04, 'e04_load_locked'), 'LOAD is locked after PARALLEL');
        }
      }
    });
  }
  it('task lines: LOOP COMPLETE, CV inside the rating, OVER RATING, CC', () => {
    const l2 = M2.model02({ view: 'breadboard', wiring: 'correct_loop', switch: 'closed', power: 'on' });
    assert.equal(bez(l2, 'LOOP'), 'COMPLETE');
    const l3 = (o: Record<string, string>) => M3.model03({ ...M3.START_03, power: 'on', ...o });
    assert.deepEqual([bez(l3({}), 'MODE'), bez(l3({}), 'RATING')], ['CV', 'INSIDE']);
    assert.equal(bez(l3({ load: 'r_100' }), 'RATING'), 'OVER');
    assert.equal(bez(l3({ load: 'r_100', limit: 'ma_20' }), 'MODE'), 'CC');
  });
});

/* ── Lesson 2 ─────────────────────────────────────────────────────────────── */

describe('L2 bench model: the board, the schematic and the numbers', () => {
  const at = (o: Partial<Record<string, string>>): Out => M2.model02({ ...M2.START_02, ...o });
  const WIRINGS = ['correct_loop', 'wrong_row', 'broken_rail', 'no_return'];

  it('header numbers: closed, powered, CORRECT LOOP = 5 mA, 25 mW, 5 V across R, 0 V across the switch', () => {
    const o = at({ wiring: 'correct_loop', switch: 'closed', power: 'on' });
    assert.equal(bez(o, 'I'), '5 mA');
    assert.equal(bez(o, 'P'), '25 mW');
    assert.equal(bez(o, 'V RESISTOR'), '5 V');
    assert.equal(bez(o, 'V SWITCH'), '0 V');
    assert.equal(bez(o, 'LOOP'), 'COMPLETE');
    assert.deepEqual(o.states, ['e02_closed']);
  });

  it('header numbers: open switch, powered = 0 mA, 5 V across the switch, 0 V across the resistor', () => {
    const o = at({ wiring: 'correct_loop', switch: 'open', power: 'on' });
    assert.equal(bez(o, 'I'), '0 mA');
    assert.equal(bez(o, 'V SWITCH'), '5 V');
    assert.equal(bez(o, 'V RESISTOR'), '0 V');
    assert.equal(bez(o, 'LOOP'), 'OPEN');
    assert.equal(o.bezel.find((b) => b.k === 'LOOP')!.sub, 'AT SWITCH');
  });

  it('any wrong WIRING, powered: 0 mA and no arrows; POWER OFF: 0 mA everywhere', () => {
    for (const w of WIRINGS)
      for (const s of ['open', 'closed'])
        for (const p of ['off', 'on']) {
          const o = at({ wiring: w, switch: s, power: p });
          const live = w === 'correct_loop' && s === 'closed' && p === 'on';
          assert.equal(bez(o, 'I'), live ? '5 mA' : '0 mA', `${w} ${s} ${p}`);
          assert.equal(o.scene.arrows.length > 0, live, `${w} ${s} ${p}: arrows`);
          if (w !== 'correct_loop') {
            assert.equal(bez(o, 'LOOP'), 'OPEN');
            // the SCHEMATIC draws the design (CG-1-009): one state says the board differs; the BREADBOARD names the fault
            assert.equal(o.states[0], 'e02_fault_on_schematic');
            assert.equal(at({ view: 'breadboard', wiring: w, switch: s, power: p }).states[1], `e02_${w}`);
            assert.equal(o.states.includes('e02_fault_powered'), p === 'on');
          }
        }
  });

  it('the LOOP line agrees with the engine: complete only for CORRECT LOOP with the switch closed', () => {
    for (const w of WIRINGS)
      for (const s of ['open', 'closed']) {
        const o = at({ wiring: w, switch: s });
        assert.equal(o.scene.loop.complete, w === 'correct_loop' && s === 'closed');
        assert.equal(o.scene.loop.openAt, w !== 'correct_loop' ? w : s === 'open' ? 'switch' : null);
      }
  });

  it('the board as built and the same circuit in the schematic’s node names solve to the same readings', () => {
    for (const w of WIRINGS)
      for (const closed of [false, true])
        for (const powered of [false, true]) {
          const b = M2.boardCircuit(w, closed, powered);
          const s = M2.schematicCircuit(w, closed, powered);
          const sb = solveDc(b);
          const ss = solveDc(s);
          assert.ok(sb.ok && ss.ok);
          assert.equal(sb.current.R1, ss.current.R1);
          assert.equal(sb.power.R1, ss.power.R1);
          const net = (c: AnyRec, id: string, leg: string) => c.parts.find((p: AnyRec) => p.id === id)[leg];
          for (const id of ['R1', 'S1']) {
            const db = netDifference(b, net(b, id, 'a'), net(b, id, 'b'));
            const ds = netDifference(s, net(s, id, 'a'), net(s, id, 'b'));
            assert.deepEqual(db, ds, `${w} ${closed} ${powered} ${id}`);
          }
        }
  });

  it('the board as data: holes to nets, the split rail, one fault per WIRING choice', () => {
    assert.equal(M2.holeNet({ kind: 'row', row: 4, hole: 'a' }), M2.holeNet({ kind: 'row', row: 4, hole: 'e' }));
    assert.notEqual(M2.holeNet({ kind: 'row', row: 4, hole: 'a' }), M2.holeNet({ kind: 'row', row: 5, hole: 'a' }));
    assert.equal(M2.holeNet({ kind: 'rail', rail: 'minus', pos: 1 }), M2.holeNet({ kind: 'rail', rail: 'minus', pos: 6 }));
    assert.notEqual(M2.holeNet({ kind: 'rail', rail: 'minus', pos: 6 }), M2.holeNet({ kind: 'rail', rail: 'minus', pos: 7 }));
    const good = M2.boardLayout('correct_loop');
    for (const w of ['wrong_row', 'broken_rail', 'no_return']) {
      const f = M2.boardLayout(w);
      const legDiff = good.legs.filter((l: AnyRec, i: number) => JSON.stringify(l) !== JSON.stringify(f.legs[i])).length;
      const jDiff = good.jumpers.filter((j: AnyRec) => !f.jumpers.some((k: AnyRec) => JSON.stringify(k) === JSON.stringify(j))).length;
      assert.equal(legDiff + jDiff, 1, `${w}: exactly one change from CORRECT LOOP`);
    }
    assert.ok(M2.boardLayout('no_return').missing);
    // Every leg sits in a hole the board has.
    for (const w of WIRINGS)
      for (const l of M2.boardLayout(w).legs) {
        const h = l.hole;
        if (h.kind === 'row') assert.ok(h.row >= 1 && h.row <= M2.BOARD_02.rows);
        else assert.ok(h.pos >= 1 && h.pos <= M2.BOARD_02.positions);
      }
  });

  it('the walkthrough NOTICE facts are true on the drawing', () => {
    // view_board: the resistor's left lead one row away from the switch's right lead; LOOP OPEN.
    const wr = at({ view: 'breadboard' });
    const leg = (o: Out, part: string, l: string) => o.scene.board.legs.find((x: AnyRec) => x.part === part && x.leg === l).hole;
    assert.equal(Math.abs(leg(wr, 'R1', 'a').row - leg(wr, 'S1', 'b').row), 1);
    assert.equal(bez(wr, 'LOOP'), 'OPEN');
    // pick_broken_rail: the return wire on the right half of the − rail, the source on the left half.
    const br = at({ view: 'breadboard', wiring: 'broken_rail' });
    const j2 = br.scene.board.jumpers.find((j: AnyRec) => j.id === 'J2');
    assert.ok(j2.to.pos > M2.BOARD_02.splitAfter);
    assert.ok(leg(br, 'V1', 'minus').pos <= M2.BOARD_02.splitAfter);
    // pick_no_return: no wire from the resistor's right-hand row to the − rail.
    const nr = at({ view: 'breadboard', wiring: 'no_return' });
    assert.equal(nr.scene.board.jumpers.some((j: AnyRec) => j.id === 'J2'), false);
    // pick_correct + view_schematic: node B is the row the switch and resistor share; 0 V REF = − rail and the return wire.
    const ok = at({ view: 'schematic', wiring: 'correct_loop', switch: 'closed', power: 'on' });
    assert.equal(leg(ok, 'R1', 'a').row, leg(ok, 'S1', 'b').row);
    const node = (o: Out, net: string) => o.scene.board.nodes.find((n: AnyRec) => n.net === net)?.node;
    assert.equal(node(ok, `row${M2.SWITCH_LOWER_ROW}`), 'B');
    assert.equal(node(ok, 'minus_left'), '0 V REF');
    assert.equal(node(ok, `row${M2.RETURN_ROW}`), '0 V REF');
    assert.equal(node(br, 'minus_right'), null, 'the split-off half is not 0 V REF');
  });

  it('quick check 3: with the switch closed, 5 mA returns through the 0 V REF wire', () => {
    const o = at({ wiring: 'correct_loop', switch: 'closed', power: 'on' });
    assert.equal(o.scene.arrows.find((a: AnyRec) => a.part === 'J2').label, '5 mA');
  });

  it('task line 1 is proved on the BREADBOARD only: START (SCHEMATIC) shows no fault’s own state, the proof is all three', () => {
    assert.deepEqual(M2.model02(M2.START_02).states, ['e02_fault_on_schematic']);
    assert.deepEqual(LESSON_02.task[0].proof, ['e02_wrong_row', 'e02_broken_rail', 'e02_no_return']);
  });
});

/* ── Lesson 3 ─────────────────────────────────────────────────────────────── */

describe('L3 bench model: Ohm’s law, the LIMIT and the ratings', () => {
  const at = (o: Partial<Record<string, string>>): Out => M3.model03({ ...M3.START_03, ...o });
  const row = (o: Out) => ['MODE', 'V', 'I', 'P', 'RATING'].map((k) => bez(o, k));

  it('header table', () => {
    for (const part of ['quarter_w', 'two_w'])
      for (const limit of ['off', 'ma_20']) assert.deepEqual(row(at({ power: 'on', load: 'r_1k', part, limit })), ['CV', '12 V', '12 mA', '144 mW', 'INSIDE']);
    assert.deepEqual(row(at({ power: 'on', load: 'r_100', part: 'quarter_w' })), ['CV', '12 V', '120 mA', '1.44 W', 'OVER']);
    assert.deepEqual(row(at({ power: 'on', load: 'r_100', part: 'two_w' })), ['CV', '12 V', '120 mA', '1.44 W', 'INSIDE']);
    for (const part of ['quarter_w', 'two_w']) assert.deepEqual(row(at({ power: 'on', load: 'r_100', part, limit: 'ma_20' })), ['CC', '2 V', '20 mA', '40 mW', 'INSIDE']);
    assert.deepEqual(row(at({})).slice(0, 4), ['OFF', '0 V', '0 mA', '0 W']);
  });

  it('OVER RATING always shows its words, its alert state and its tint; the 2 W part is 72 % of its rating', () => {
    const o = at({ power: 'on', load: 'r_100', part: 'quarter_w' });
    assert.equal(o.states[0], 'e03_r100_quarter');
    assert.ok(LESSON_03.interaction.states.find((s: AnyRec) => s.id === 'e03_r100_quarter').alert);
    assert.equal(o.scene.resistor.overRating, 'OVER RATING');
    assert.ok(o.bezel.find((b) => b.k === 'RATING')!.tint);
    assert.equal(o.keyHere![5], true);
    const two = at({ power: 'on', load: 'r_100', part: 'two_w' });
    assert.equal(two.scene.resistor.overRating, null);
    assert.equal(two.bezel.find((b) => b.k === 'RATING')!.tint, undefined);
  });

  it('CC with the 100 Ω load: the drawing shows what the load would draw at 12 V (120 mA) beside the 20 mA LIMIT', () => {
    const o = at({ power: 'on', load: 'r_100', limit: 'ma_20' });
    assert.deepEqual(o.states, ['e03_limit_r100']);
    assert.equal(o.scene.supply.demandText, '120 mA');
    assert.equal(o.scene.supply.limitText, '20 mA');
    assert.equal(o.scene.supply.ccLit, true);
    assert.equal(o.scene.supply.cvLit, false);
  });

  it('the COLOR BANDS view follows decodeFourBand, each band named in words', () => {
    const k = at({ view: 'bands' });
    assert.equal(k.states[0], 'e03_bands_1k');
    assert.deepEqual(
      k.scene.bands.items.map((b: AnyRec) => b.word),
      ['Brown', 'Black', 'Red', 'Gold'],
    );
    assert.equal(k.scene.bands.plainOhms, '1000 Ω');
    assert.deepEqual([k.scene.bands.valueText, k.scene.bands.minText, k.scene.bands.maxText, k.scene.bands.toleranceText], ['1 kΩ', '950 Ω', '1.05 kΩ', '±5 %']);
    const h = at({ view: 'bands', load: 'r_100' });
    assert.equal(h.states[0], 'e03_bands_100');
    assert.deepEqual(
      h.scene.bands.items.map((b: AnyRec) => b.word),
      ['Brown', 'Black', 'Brown', 'Gold'],
    );
    assert.deepEqual([h.scene.bands.valueText, h.scene.bands.minText, h.scene.bands.maxText], ['100 Ω', '95 Ω', '105 Ω']);
    // KEY: the band lines only in the COLOR BANDS view.
    // (FX1 2026-12-15: REF and the voltage-tag lines sit before the bands, at 7 and 8)
    assert.deepEqual(k.keyHere!.slice(9), [true, true, true]);
    assert.deepEqual(at({}).keyHere!.slice(9), [false, false, false]);
  });

  it('quick checks: 120 mA and 1.44 W; CC at 2 V with 40 mW; 1.02 kΩ is inside 1 kΩ ±5 %', () => {
    const q1 = at({ power: 'on', load: 'r_100' });
    assert.deepEqual([bez(q1, 'I'), bez(q1, 'P'), q1.scene.resistor.ratedText], ['120 mA', '1.44 W', '250 mW']);
    const q2 = at({ power: 'on', load: 'r_100', limit: 'ma_20' });
    assert.deepEqual([bez(q2, 'MODE'), bez(q2, 'V'), bez(q2, 'I'), bez(q2, 'P')], ['CC', '2 V', '20 mA', '40 mW']);
    const code = decodeFourBand('brown', 'black', 'red', 'gold');
    assert.ok(code.ok && 1020 >= code.min && 1020 <= code.max);
  });

  it('the drawn circuit solves to the supply’s numbers (solveDc agrees with benchSupply)', () => {
    for (const v of combos(DEFS[1]!)) {
      const o = M3.model03(v);
      const s = solveDc(o.scene.circuit);
      assert.ok(s.ok);
      const amps = s.current.R1;
      assert.equal(o.scene.arrows.length ? o.scene.arrows[0].label : '0 mA', amps === 0 ? '0 mA' : bez(o, 'I'));
    }
  });
});

/* ── Lesson 4 ─────────────────────────────────────────────────────────────── */

describe('L4 bench model: series, parallel, divider, potentiometer', () => {
  const at = (o: Partial<Record<string, string | number>>): Out => M4.model04({ ...M4.START_04, power: 'on', ...o });

  it('header numbers: SERIES and DIVIDER with LOAD NONE', () => {
    for (const circuit of ['series', 'divider']) {
      const o = at({ circuit });
      assert.equal(bez(o, 'I'), '5 mA');
      assert.equal(bez(o, circuit === 'series' ? 'MID' : 'OUT'), '5 V');
      assert.equal(bez(o, 'V UPPER'), '5 V');
      assert.equal(bez(o, 'V LOWER'), '5 V');
    }
    assert.equal(at({ circuit: 'series' }).scene.totalText, '2 kΩ');
  });

  it('header numbers: PARALLEL = 500 Ω, 20 mA, 10 mA in each branch, 10 V across each', () => {
    const o = at({ circuit: 'parallel' });
    assert.deepEqual([bez(o, 'I'), bez(o, 'I LEFT'), bez(o, 'I RIGHT'), bez(o, 'V')], ['20 mA', '10 mA', '10 mA', '10 V']);
    assert.equal(o.scene.totalText, '500 Ω');
    assert.deepEqual(o.states, ['e04_parallel', 'e04_load_locked']);
  });

  it('header numbers: DIVIDER with LOAD 1 kΩ = OUT 3.333 V, 6.667 mA, 6.667 V upper, 3.333 mA + 3.333 mA at OUT', () => {
    const o = at({ load: 'r_1k' });
    assert.deepEqual([bez(o, 'I'), bez(o, 'OUT'), bez(o, 'V UPPER'), bez(o, 'V LOWER')], ['6.667 mA', '3.333 V', '6.667 V', '3.333 V']);
    assert.equal(o.scene.lowerLegText, '500 Ω');
    const arrow = (id: string) => o.scene.arrows.find((a: AnyRec) => a.part === id)?.label;
    assert.deepEqual([arrow('R1'), arrow('R2'), arrow('R_LOAD')], ['6.667 mA', '3.333 mA', '3.333 mA']);
    assert.deepEqual(o.scene.compare, { label: 'LOAD NONE', outText: '5 V', ampsText: '5 mA' });
  });

  it('header numbers: POT, LOAD NONE = 10 V × POT %, 5 mA at every wiper position', () => {
    for (const pot of POT_ALL) {
      const o = at({ circuit: 'pot', pot });
      assert.equal(bez(o, 'I'), '5 mA', `pot ${pot}`);
    }
    assert.equal(bez(at({ circuit: 'pot', pot: 50 }), 'OUT'), '5 V');
    assert.equal(bez(at({ circuit: 'pot', pot: 25 }), 'OUT'), '2.5 V');
    assert.equal(bez(at({ circuit: 'pot', pot: 0 }), 'OUT'), '0 V');
    assert.equal(bez(at({ circuit: 'pot', pot: 100 }), 'OUT'), '10 V');
  });

  it('header numbers: POT, LOAD 1 kΩ = 3.333 V at 50 %, 1.818 V at 25 %; ends 0 V (5 mA) and 10 V (15 mA)', () => {
    assert.equal(bez(at({ circuit: 'pot', load: 'r_1k', pot: 50 }), 'OUT'), '3.333 V');
    const q = at({ circuit: 'pot', load: 'r_1k', pot: 25 });
    assert.equal(bez(q, 'OUT'), '1.818 V');
    assert.equal(q.scene.lowerLegText, '333.3 Ω');
    assert.equal(q.scene.pot.upperText, '1.5 kΩ');
    const lo = at({ circuit: 'pot', load: 'r_1k', pot: 0 });
    assert.deepEqual([bez(lo, 'OUT'), bez(lo, 'I')], ['0 V', '5 mA']);
    const hi = at({ circuit: 'pot', load: 'r_1k', pot: 100 });
    assert.deepEqual([bez(hi, 'OUT'), bez(hi, 'I')], ['10 V', '15 mA']);
  });

  it('the potentiometer agrees with engine/loading.ts potOutput (linear, 2 kΩ) between the ends', () => {
    for (const pot of POT_ALL.slice(1, -1)) {
      const p = potOutput({ totalOhms: 2000, position: pot / 100, taper: 'linear', loadOhms: 1000 });
      assert.ok(p.ok && p.unloaded.kind === 'level' && p.loaded?.kind === 'level');
      const c0 = solveDc(M4.circuit04('pot', false, pot, true));
      const c1 = solveDc(M4.circuit04('pot', true, pot, true));
      assert.ok(c0.ok && c1.ok);
      assert.ok(Math.abs(c0.volts.OUT - 10 * p.unloaded.ratio) <= 1e-9, `unloaded ${pot}`);
      assert.ok(Math.abs(c1.volts.OUT - 10 * p.loaded.ratio) <= 1e-9, `loaded ${pot}`);
    }
  });

  it('POWER OFF: every readout 0 mA or 0 V (the power_off NOTICE), in every layout', () => {
    for (const v of combos(DEFS[2]!)) {
      if (isPowered(v)) continue;
      const o = M4.model04(v);
      for (const b of o.bezel) assert.ok(b.v === '0 mA' || b.v === '0 V', `${JSON.stringify(v)} ${b.k}=${b.v}`);
      assert.equal(o.states[0], 'e04_off');
      assert.equal(o.scene.arrows.length, 0);
    }
  });

  it('locks: LOAD with SERIES and PARALLEL (the lesson’s own words), POT unless CIRCUIT is POT; settle clears the load', () => {
    const load = M4.CONTROLS_04.find((c: AnyRec) => c.id === 'load');
    const pot = M4.CONTROLS_04.find((c: AnyRec) => c.id === 'pot');
    const cap = caption(LESSON_04, 'e04_load_locked');
    for (const circuit of ['series', 'parallel']) {
      assert.equal(load.lockedWhen({ ...M4.START_04, circuit }), cap);
      assert.ok(pot.lockedWhen({ ...M4.START_04, circuit }));
      assert.deepEqual(M4.settle04({ ...M4.START_04, load: 'r_1k', circuit }, 'circuit').load, 'none');
    }
    assert.equal(load.lockedWhen({ ...M4.START_04, circuit: 'divider' }), null);
    assert.equal(pot.lockedWhen({ ...M4.START_04, circuit: 'pot' }), null);
    assert.ok(pot.lockedWhen({ ...M4.START_04, circuit: 'divider' }));
    // POT works with POWER ON (not a circuit change).
    assert.equal(lockReason(pot, { ...M4.START_04, circuit: 'pot', power: 'on' }), undefined);
    // A slider value with float dust snaps to its 5 % step, and the lane prints whole percents.
    assert.equal(M4.settle04({ ...M4.START_04, pot: 35.00000000000001 }, 'pot').pot, 35);
    assert.equal(pot.format(35.00000000000001), '35 %');
    assert.equal(pot.format(0), '0 %');
  });

  it('quick checks: OUT 3.333 V with a 1 kΩ load; 6.667 V across the upper resistor; a 500 Ω lower leg; 6.667 mA', () => {
    const o = at({ load: 'r_1k' });
    assert.equal(bez(o, 'OUT'), '3.333 V');
    assert.equal(bez(o, 'V UPPER'), '6.667 V');
    assert.equal(o.scene.lowerLegText, '500 Ω');
    assert.equal(bez(o, 'I'), '6.667 mA');
    assert.equal(bez(at({}), 'OUT'), '5 V');
  });

  it('KEY: the potentiometer, OUT and LOAD lines follow the layout; arrows only with POWER ON', () => {
    // (FX1 2026-12-15: two KEY lines added at the end: the voltage on a wire, the LOAD NONE note)
    assert.deepEqual(at({ circuit: 'series' }).keyHere, [true, true, false, false, false, true, true, true, true, false]);
    assert.deepEqual(at({ circuit: 'pot' }).keyHere, [true, false, true, true, false, true, true, true, true, false]);
    assert.deepEqual(at({ circuit: 'pot', load: 'r_1k' }).keyHere, [true, true, true, true, true, true, true, true, true, true]);
    assert.equal(M4.model04(M4.START_04).keyHere![7], false);
  });

  it('the readouts read NO_READING nowhere on this bench (every net is connected)', () => {
    for (const v of combos(DEFS[2]!)) for (const b of M4.model04(v).bezel) assert.notEqual(b.v, NO_READING);
  });
});
