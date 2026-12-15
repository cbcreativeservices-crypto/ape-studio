/**
 * Electronics Workbench Lab — bench models, group D1: Lessons 13 (transistors),
 * 14 (op-amps) and 15 (preamp stages). Tests the PURE half of each bench
 * (src/screens/lab/electronics/benches/lessonNNModel.ts) against its lesson's
 * data file (data/lessonNN.ts):
 *   • the dock matches the lesson (benchTypes.benchProblems);
 *   • every combination of dock settings gives real states, 2 to 5 readouts,
 *     a summary, and no NaN / Infinity / undefined / null in any printed value;
 *   • a refused setup is refused first, with every readout NO_READING;
 *   • every task proof state and walkthrough target is reachable from START
 *     through changes the locks allow (as the page applies them);
 *   • walking the guide in order lands on the states it describes, and every
 *     number a NOTICE or a state caption quotes is on the readouts or in the
 *     scene, printed exactly as the text prints it;
 *   • the spec's numbers at the settings the lesson header names.
 *
 * The models CALL the Calculator Lab through the engines (extensionless
 * imports inside levels.ts), so this file registers the common brief's hook.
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
const { NO_READING } = await import(`${EW}engine/fmt.ts`);
const { BANNED } = await import('./support/electronicsLessonChecks.ts');
const { LESSON_13 } = await import(`${EW}data/lesson13.ts`);
const { LESSON_14 } = await import(`${EW}data/lesson14.ts`);
const { LESSON_15 } = await import(`${EW}data/lesson15.ts`);
const M13 = await import(`${EW}benches/lesson13Model.ts`);
const M14 = await import(`${EW}benches/lesson14Model.ts`);
const M15 = await import(`${EW}benches/lesson15Model.ts`);

type AnyRec = Record<string, any>;
type Values = Record<string, string | number>;

/* ── helpers ──────────────────────────────────────────────────────────── */

/** The page's lock rule (pages/BenchLessonPage.tsx lockReason): circuit controls lock while POWER is ON, then lockedWhen. */
function lockReason(c: AnyRec, v: Values): string | null {
  if (c.circuit && BT.isPowered(v)) return BT.POWER_LOCK_REASON;
  return c.lockedWhen?.(v) ?? null;
}

/** Every combination of the dock's key / steps options. */
function combos(controls: readonly AnyRec[]): Values[] {
  let out: Values[] = [{}];
  for (const c of controls) {
    if (c.kind !== 'keys' && c.kind !== 'steps') continue;
    out = out.flatMap((v) => c.options.map((o: AnyRec) => ({ ...v, [c.id]: o.id })));
  }
  return out;
}

const keyOf = (v: Values) => JSON.stringify(Object.keys(v).sort().map((k) => [k, v[k]]));

/** Every setting reachable from START by one-control changes the locks allow. */
function reachable(start: Values, controls: readonly AnyRec[]): Values[] {
  const seen = new Map<string, Values>([[keyOf(start), start]]);
  const queue = [start];
  while (queue.length) {
    const v = queue.shift()!;
    for (const c of controls) {
      if (c.kind !== 'keys' && c.kind !== 'steps') continue;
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

/** Every string a learner can see in the readouts or the drawing (numeric arrays skipped). */
function shownStrings(m: AnyRec): string[] {
  const out: string[] = [];
  for (const b of m.bezel) {
    out.push(b.v);
    if (b.sub) out.push(b.sub);
  }
  const walk = (x: unknown) => {
    if (typeof x === 'string') out.push(x);
    else if (Array.isArray(x)) x.forEach(walk);
    else if (x && typeof x === 'object') Object.values(x).forEach(walk);
  };
  walk(m.scene);
  return out;
}

/** Numbers with units as a text prints them: "+4 V" and "±4 V" read as "4 V"; "−4 V" stays signed. */
const TOKEN = /([−+±]?)(\d+(?:\.\d+)?)\s?(mV|µV|V|mA|µA|A|kΩ|MΩ|Ω|kHz|Hz|°|dB|ms)(?![A-Za-z])/g;
function tokens(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(TOKEN)) out.push(`${m[1] === '−' ? '−' : ''}${m[2]}${m[3] === '°' ? '' : ' '}${m[3]}`);
  return out;
}
function shownTokens(m: AnyRec): Set<string> {
  return new Set(shownStrings(m).flatMap(tokens));
}

/** A unit symbol keeps its own case inside an ALL CAPS label ("2.5 mA", "10 kΩ", "+200 mV"). */
const UNIT_SYMBOL = /(?<=\d\s?)(mA|mV|µV|µA|kΩ|kHz|Hz|ms|µs|dB)(?![A-Za-z])/g;
const capsButUnits = (label: string) => {
  const rest = label.replace(UNIT_SYMBOL, '');
  return rest === rest.toUpperCase();
};

function learnerText(where: string, s: string): void {
  for (const [re, why] of BANNED as [RegExp, string][]) assert.doesNotMatch(s, re, `${where}: ${why}: "${s}"`);
  assert.doesNotMatch(s, /NaN|Infinity|undefined|null/, `${where}: a bad value in "${s}"`);
}

type Conditional = Record<string, { when: (v: Values) => boolean; tokens: string[] }[]>;
type Elsewhere = Record<string, { token: string; at: Values }[]>;
type Spec = {
  L: AnyRec;
  start: Values;
  controls: readonly AnyRec[];
  model: (v: Values) => AnyRec;
  anchors: readonly string[];
  /** Caption numbers that the caption itself ties to another setting ("with SIGNAL SMALL … with SIGNAL LARGE"). */
  conditional: Conditional;
  /** NOTICE numbers that name another setting ("against 50 mV with BUFFER OUT"): checked at that setting. */
  elsewhere: Elsewhere;
  /** The first state after each guide step, in order. */
  walkStates: string[];
  /** States no setting returns, by design (the dock's lock carries their words). */
  neverReturned: string[];
};

function benchSuite(s: Spec): void {
  const L = s.L;
  const states: AnyRec[] = L.interaction.states;
  const stateById = new Map(states.map((x) => [x.id, x]));
  const all = combos(s.controls);
  const nn = String(L.num).padStart(2, '0');

  it('the dock matches the lesson data (benchProblems is empty)', () => {
    const problems: string[] = BT.benchProblems({
      lesson: L,
      start: s.start,
      controls: s.controls,
      view: () => {
        throw 0;
      },
      keyCells: L.figure.key.map(() => ({ swatch: null })),
    });
    assert.deepEqual(problems, []);
    for (const c of s.controls) for (const o of c.options ?? []) assert.ok(BT.isCapsLabel(o.label) && capsButUnits(o.label), `label ${o.label}`);
    assert.deepEqual(
      s.controls.map((c) => c.id),
      L.interaction.controls.map((c: AnyRec) => c.id),
    );
  });

  it('every combination of settings: real states, 2 to 5 readouts, a summary, no bad values', () => {
    for (const v of all) {
      const m = s.model(v);
      const where = `L${nn} ${keyOf(v)}`;
      assert.ok(m.states.length >= 1 && m.states.length <= 3, `${where}: ${m.states.length} states`);
      for (const id of m.states) assert.ok(stateById.has(id), `${where}: unknown state ${id}`);
      assert.ok(m.bezel.length >= 2 && m.bezel.length <= 5, `${where}: ${m.bezel.length} readouts`);
      for (const b of m.bezel) {
        assert.equal(b.k, b.k.toUpperCase(), `${where}: readout key ${b.k}`);
        for (const x of [b.v, b.sub, b.vA11y].filter((y) => y !== undefined)) {
          assert.equal(typeof x, 'string');
          assert.doesNotMatch(x, /NaN|Infinity|undefined|null/, `${where}: ${b.k} = ${x}`);
        }
        assert.ok(b.vA11y && b.vA11y.length > 0, `${where}: ${b.k} needs words`);
        learnerText(`${where} ${b.k} vA11y`, b.vA11y);
      }
      assert.ok(m.summary.trim().length > 20, `${where}: summary`);
      learnerText(`${where} summary`, m.summary);
      if (m.keyHere) assert.equal(m.keyHere.length, L.figure.key.length, `${where}: keyHere`);
      const first = stateById.get(m.states[0])!;
      if (m.refused) {
        assert.ok(first.alert, `${where}: a refusal state carries an alert`);
        for (const b of m.bezel) assert.equal(b.v, NO_READING, `${where}: ${b.k} must print NO_READING`);
      } else {
        for (const id of m.states) assert.ok(!stateById.get(id)!.alert, `${where}: ${id} is an alert state but the setup is not refused`);
      }
      // numeric arrays in the scene are finite
      const finite = (x: unknown, p: string): void => {
        if (typeof x === 'number') assert.ok(Number.isFinite(x), `${where}: scene ${p} = ${x}`);
        else if (Array.isArray(x)) x.forEach((y, i) => finite(y, `${p}[${i}]`));
        else if (x && typeof x === 'object') for (const [k, y] of Object.entries(x)) finite(y, `${p}.${k}`);
      };
      finite(m.scene, 'scene');
      for (const c of s.controls) {
        const why = lockReason(c, v);
        if (why) learnerText(`${where} lock ${c.id}`, why);
      }
    }
  });

  it('every number a state caption quotes is on the readouts or in the scene whenever that state is shown', () => {
    for (const v of all) {
      const m = s.model(v);
      const shown = shownTokens(m);
      for (const id of m.states) {
        const skip = new Set((s.conditional[id] ?? []).filter((g) => !g.when(v)).flatMap((g) => g.tokens));
        for (const t of tokens(stateById.get(id)!.caption)) {
          if (skip.has(t)) continue;
          assert.ok(shown.has(t), `L${nn} ${keyOf(v)} ${id}: "${t}" is quoted but not shown (shown: ${[...shown].join(', ')})`);
        }
      }
    }
  });

  it('every state is reachable from START through unlocked changes (except the ones the locks stand for)', () => {
    const reach = reachable(s.start, s.controls);
    const seenStates = new Set(reach.flatMap((v) => s.model(v).states));
    for (const st of states) {
      if (s.neverReturned.includes(st.id)) assert.ok(!seenStates.has(st.id), `${st.id} is listed as never returned`);
      else assert.ok(seenStates.has(st.id), `state ${st.id} is never reached`);
    }
    const startStates = s.model(s.start).states;
    for (const t of L.task) {
      assert.ok(t.proof.length > 0);
      for (const id of t.proof) {
        assert.ok(seenStates.has(id), `task ${t.id}: proof ${id} unreachable`);
        assert.ok(!startStates.includes(id), `task ${t.id}: proof ${id} is already shown at START`);
      }
    }
    for (const step of L.walkthrough) {
      const { control, value } = step.target;
      if (control === 'state') assert.ok(seenStates.has(value), `step ${step.id}`);
      else assert.ok(reach.some((v) => String(v[control]) === value), `step ${step.id}: ${control}=${value} unreachable`);
    }
  });

  it('walking the guide in order from START: each change is allowed, lands on its state, and shows every number its NOTICE quotes', () => {
    let v: Values = { ...s.start };
    L.walkthrough.forEach((step: AnyRec, i: number) => {
      const { control, value } = step.target;
      const c = s.controls.find((x) => x.id === control)!;
      assert.ok(c, `step ${step.id}: control ${control}`);
      assert.equal(lockReason(c, v), null, `step ${step.id}: ${control} is locked here`);
      assert.notEqual(String(v[control]), value, `step ${step.id}: the target is already true`);
      v = { ...v, [control]: value };
      const m = s.model(v);
      assert.equal(m.states[0], s.walkStates[i], `step ${step.id}`);
      const shown = shownTokens(m);
      const other = s.elsewhere[step.id] ?? [];
      for (const t of tokens(step.notice)) {
        const away = other.find((o) => o.token === t);
        if (away) {
          assert.ok(shownTokens(s.model({ ...v, ...away.at })).has(t), `step ${step.id}: "${t}" not shown at ${keyOf(away.at)}`);
        } else assert.ok(shown.has(t), `step ${step.id}: NOTICE quotes "${t}" (shown: ${[...shown].join(', ')})`);
      }
    });
  });

  it('the anchors the tour and guide point at are the model\'s panels', () => {
    const controlIds = new Set(L.interaction.controls.map((c: AnyRec) => c.id));
    const locals = new Set<string>();
    for (const x of [...L.tour, ...L.walkthrough]) for (const a of [x.anchor].flat()) locals.add(a.split('.')[2]);
    const panels = [...locals].filter((a) => !controlIds.has(a) && !['readouts', 'key', 'task', 'checks'].includes(a)).sort();
    assert.deepEqual(panels, [...s.anchors].sort());
  });
}

const bez = (m: AnyRec, k: string) => m.bezel.find((b: AnyRec) => b.k === k)?.v;

/* ── Lesson 13 ─────────────────────────────────────────────────────────── */
describe('Lesson 13 bench model (transistors)', () => {
  const sig = (s: string) => (v: Values) => v.signal === s;
  benchSuite({
    L: LESSON_13,
    start: M13.START_13,
    controls: M13.CONTROLS_13,
    model: M13.model13,
    anchors: M13.ANCHORS_13,
    conditional: {
      // "in the AMPLIFIER view the collector reads 0 V": the SWITCH view has no collector.
      e13_off: [{ when: (v) => v.view === 'amplifier', tokens: ['0 V'] }],
      e13_clip_top: [
        { when: sig('small'), tokens: ['4 V'] },
        { when: sig('large'), tokens: ['3 V'] },
      ],
      e13_clip_bottom: [
        { when: sig('small'), tokens: ['1.2 V'] },
        { when: sig('large'), tokens: ['2.2 V'] },
      ],
    },
    elsewhere: {},
    // FX5 (CG-3-018): signal_small added after set_bias_middle (IB SWING 10 µA against a 1 V collector swing).
    walkStates: ['e13_cutoff', 'e13_saturation', 'e13_bias_middle', 'e13_small_middle', 'e13_large_middle', 'e13_clip_bottom', 'e13_switch_off', 'e13_switch_on'],
    neverReturned: [],
  });

  const amp = (current: string, signal = 'off') => M13.model13({ ...M13.START_13, power: 'on', current, signal });
  it('the header\'s numbers: 0 / 2.5 / 4.8 mA give 5 V / 2.5 V / 200 mV, room 2.5 V up and 2.3 V down at 2.5 mA', () => {
    assert.deepEqual([bez(amp('0_ma'), 'VC'), bez(amp('2_5_ma'), 'VC'), bez(amp('4_8_ma'), 'VC')], ['5 V', '2.5 V', '200 mV']);
    assert.deepEqual([bez(amp('0_ma'), 'V RC'), bez(amp('2_5_ma'), 'V RC'), bez(amp('4_8_ma'), 'V RC')], ['0 V', '2.5 V', '4.8 V']);
    assert.deepEqual([bez(amp('0_ma'), 'IC'), bez(amp('2_5_ma'), 'IC'), bez(amp('4_8_ma'), 'IC')], ['0 mA', '2.5 mA', '4.8 mA']);
    assert.deepEqual(amp('2_5_ma').scene.room, { upLabel: '2.5 V', downLabel: '2.3 V' });
    assert.deepEqual(amp('2_5_ma').scene.limits.map((l: AnyRec) => l.label), ['5 V', '200 mV']);
  });
  it('the swing table: 2.5 mA SMALL 1.5…3.5 V, LARGE 0.5…4.5 V; 0 mA top flat at 5 V; 4.8 mA bottom flat at 200 mV', () => {
    const want: [string, string, string, string, string][] = [
      ['2_5_ma', 'small', '3.5 V', '1.5 V', 'none'],
      ['2_5_ma', 'large', '4.5 V', '500 mV', 'none'],
      ['0_ma', 'small', '5 V', '4 V', 'top'],
      ['0_ma', 'large', '5 V', '3 V', 'top'],
      ['4_8_ma', 'small', '1.2 V', '200 mV', 'bottom'],
      ['4_8_ma', 'large', '2.2 V', '200 mV', 'bottom'],
    ];
    for (const [c, s, hi, lo, flat] of want) {
      const m = amp(c, s);
      assert.equal(bez(m, 'HIGH'), hi, `${c} ${s}`);
      assert.equal(bez(m, 'LOW'), lo, `${c} ${s}`);
      assert.equal(m.scene.flattened, flat);
      const vs = m.scene.trace.volts as number[];
      assert.ok(Math.abs(Math.max(...vs) - Number.parseFloat(hi) * (hi.endsWith('mV') ? 1e-3 : 1)) < 1e-6, `${c} ${s} trace top`);
      assert.ok(Math.abs(Math.min(...vs) - Number.parseFloat(lo) * (lo.endsWith('mV') ? 1e-3 : 1)) < 1e-6, `${c} ${s} trace bottom`);
    }
    assert.equal(amp('2_5_ma', 'small').scene.swingLabel, '1 V');
    assert.equal(amp('2_5_ma', 'large').scene.swingLabel, '2 V');
  });
  it('SWITCH view: GATE 0 V dark, 5 V lit (no LED current is printed); power off shows the collector at 0 V', () => {
    const sw = (gate: string, power = 'on') => M13.model13({ ...M13.START_13, power, view: 'switch', gate });
    assert.equal(bez(sw('0_v'), 'LED'), 'DARK');
    assert.equal(bez(sw('5_v'), 'LED'), 'LIT');
    assert.equal(sw('5_v').scene.ledLit, true);
    assert.equal(sw('5_v', 'off').scene.ledLit, false);
    for (const m of [sw('0_v'), sw('5_v')]) for (const b of m.bezel) assert.doesNotMatch(b.v, /A$/, 'no current readout in SWITCH');
    assert.equal(bez(M13.model13(M13.START_13), 'VC'), '0 V');
  });
  it('locks: CURRENT and SIGNAL only in AMPLIFIER, GATE only in SWITCH; nothing is a circuit change', () => {
    const c = Object.fromEntries(M13.CONTROLS_13.map((x: AnyRec) => [x.id, x]));
    const sw = { ...M13.START_13, view: 'switch' };
    assert.match(lockReason(c.current, sw)!, /AMPLIFIER/);
    assert.match(lockReason(c.signal, sw)!, /AMPLIFIER/);
    assert.equal(lockReason(c.gate, sw), null);
    assert.match(lockReason(c.gate, M13.START_13)!, /SWITCH/);
    for (const x of M13.CONTROLS_13) assert.ok(!x.circuit, x.id);
  });
});

/* ── Lesson 14 ─────────────────────────────────────────────────────────── */
describe('Lesson 14 bench model (op-amps)', () => {
  const rf = (r: string) => (v: Values) => v.rf === r;
  const dual = (v: Values) => v.circuit !== 'single_supply';
  const gainTwo = (v: Values) => (v.circuit === 'non_inverting' && v.rf === '10k') || (v.circuit === 'inverting' && v.rf === '20k');
  benchSuite({
    L: LESSON_14,
    start: M14.START_14,
    controls: M14.CONTROLS_14,
    model: M14.model14,
    anchors: M14.ANCHORS_14,
    conditional: {
      e14_noninv_more: [
        { when: rf('20k'), tokens: ['20 kΩ', '1.5 V'] },
        { when: rf('30k'), tokens: ['30 kΩ', '2 V'] },
      ],
      e14_inv_other: [{ when: rf('30k'), tokens: ['30 kΩ', '1.5 V'] }],
      e14_single_more: [
        { when: rf('20k'), tokens: ['20 kΩ'] },
        { when: rf('30k'), tokens: ['30 kΩ', '4.5 V'] },
      ],
      e14_clip: [{ when: gainTwo, tokens: ['6 V'] }],
      e14_feedback_open: [
        { when: dual, tokens: ['−4 V', '0 V'] },
        { when: (v) => !dual(v), tokens: ['1 V', '2.5 V'] },
      ],
    },
    elsewhere: {},
    // FX5 (EX-D-006, CG-3-024): five steps after feedback_open take the learner to SINGLE SUPPLY.
    walkStates: ['e14_noninv_gain2', 'e14_off', 'e14_off', 'e14_off', 'e14_inv_gain2', 'e14_clip', 'e14_feedback_open', 'e14_off_open', 'e14_off', 'e14_off', 'e14_off', 'e14_single_more'],
    neverReturned: [],
  });

  const on = (o: Values) => M14.model14({ ...M14.START_14, power: 'on', ...o });
  it('gains and 500 mV outputs: NON-INVERTING 2 / 3 / 4, INVERTING −1 / −2 / −3', () => {
    const want: [string, string, string, string, string][] = [
      ['non_inverting', '10k', '2', '1 V', 'e14_noninv_gain2'],
      ['non_inverting', '20k', '3', '1.5 V', 'e14_noninv_more'],
      ['non_inverting', '30k', '4', '2 V', 'e14_noninv_more'],
      ['inverting', '10k', '−1', '500 mV', 'e14_inv_other'],
      ['inverting', '20k', '−2', '1 V', 'e14_inv_gain2'],
      ['inverting', '30k', '−3', '1.5 V', 'e14_inv_other'],
    ];
    for (const [circuit, r, g, out, st] of want) {
      const m = on({ circuit, rf: r });
      assert.equal(bez(m, 'GAIN'), g, `${circuit} ${r}`);
      assert.equal(bez(m, 'OUT PK'), out, `${circuit} ${r}`);
      assert.equal(bez(m, 'IN PK'), '500 mV');
      assert.deepEqual(m.states, [st]);
      assert.equal(m.scene.scope.inverted, circuit === 'inverting');
    }
  });
  it('3 V in: gain 2 asks for 6 V peak and runs flat at ±4 V; gain −1 gives a clean 3 V peak', () => {
    const m = on({ input: '3_v' });
    assert.equal(bez(m, 'ASKS PK'), '6 V');
    assert.equal(bez(m, 'OUT PK'), '4 V');
    assert.deepEqual(m.states, ['e14_clip']);
    assert.ok(Math.max(...m.scene.scope.output) <= 4 + 1e-12 && Math.min(...m.scene.scope.output) >= -4 - 1e-12);
    assert.ok(Math.abs(Math.max(...m.scene.scope.demand) - 6) < 1e-3);
    const inv = on({ input: '3_v', circuit: 'inverting', rf: '20k' });
    assert.equal(bez(inv, 'ASKS PK'), '6 V');
    assert.deepEqual(inv.states, ['e14_clip']);
    const clean = on({ input: '3_v', circuit: 'inverting', rf: '10k' });
    assert.deepEqual(clean.states, ['e14_no_clip']);
    assert.equal(bez(clean, 'OUT PK'), '3 V');
    for (const r of ['20k', '30k']) assert.deepEqual(on({ input: '3_v', rf: r }).states, ['e14_clip']);
    assert.deepEqual(on({ input: '3_v', circuit: 'inverting', rf: '30k' }).states, ['e14_clip']);
  });
  it('SINGLE SUPPLY: 1 V to 4 V limits; RF 10 kΩ 1.5…3.5 V, 20 kΩ 1…4 V, 30 kΩ asks 500 mV…4.5 V and flattens', () => {
    const want: [string, string, string, string | null, string | null, boolean][] = [
      ['10k', '3.5 V', '1.5 V', '3.5 V', '1.5 V', false],
      ['20k', '4 V', '1 V', '4 V', '1 V', false],
      ['30k', '4 V', '1 V', '4.5 V', '500 mV', true],
    ];
    for (const [r, hi, lo, dHi, dLo, clips] of want) {
      const m = on({ circuit: 'single_supply', rf: r });
      const sc = m.scene.scope;
      assert.equal(sc.labels.outHigh, hi, r);
      assert.equal(sc.labels.outLow, lo, r);
      assert.equal(sc.labels.demandHigh, dHi, r);
      assert.equal(sc.labels.demandLow, dLo, r);
      assert.equal(sc.clipping, clips, r);
      assert.deepEqual(sc.limits.map((l: AnyRec) => l.label), ['4 V', '1 V']);
      assert.equal(sc.center.label, '2.5 V');
      assert.equal(m.scene.reference.voltsLabel, '2.5 V');
      assert.ok(Math.abs(Math.max(...sc.input) - 3) < 1e-3 && Math.abs(Math.min(...sc.input) - 2) < 1e-3, 'IN rides on 2.5 V');
    }
    assert.deepEqual(on({ circuit: 'single_supply' }).states, ['e14_single']);
  });
  it('SINGLE SUPPLY with INPUT 3 V is refused at any POWER: refusal first, every readout NO_READING', () => {
    for (const power of ['on', 'off']) {
      const m = M14.model14({ ...M14.START_14, power, circuit: 'single_supply', input: '3_v' });
      assert.equal(m.refused, true);
      assert.equal(m.states[0], 'e14_single_refused');
      for (const b of m.bezel) assert.equal(b.v, NO_READING);
      assert.equal(m.scene.scope, null);
      assert.deepEqual(m.scene.refusal.asked, { inputLabel: '3 V', low: '−500 mV', high: '5.5 V' });
      assert.deepEqual(m.scene.refusal.fits, { inputLabel: '500 mV', low: '2 V', high: '3 V' });
    }
    // reachable from START: power on in SINGLE SUPPLY, then INPUT (the generator) to 3 V
    const c = Object.fromEntries(M14.CONTROLS_14.map((x: AnyRec) => [x.id, x]));
    assert.equal(lockReason(c.input, { ...M14.START_14, power: 'on', circuit: 'single_supply' }), null);
  });
  it('FEEDBACK OPEN: the output sits at a limit and flips as the input crosses the center line', () => {
    const d = on({ feedback: 'open' });
    assert.equal(bez(d, 'OUT'), '4 V / −4 V');
    assert.equal(bez(d, 'FLIPS AT'), '0 V');
    assert.ok(d.scene.scope.output.every((x: number) => x === 4 || x === -4));
    assert.equal(d.scene.scope.demand, null);
    const s = on({ feedback: 'open', circuit: 'single_supply' });
    assert.equal(bez(s, 'OUT'), '4 V / 1 V');
    assert.equal(bez(s, 'FLIPS AT'), '2.5 V');
    assert.ok(s.scene.scope.output.every((x: number) => x === 4 || x === 1));
    // the output changes side exactly where IN crosses the center
    const sc = d.scene.scope;
    for (let i = 1; i < sc.t.length; i++) {
      if (Math.sign(sc.input[i]) !== 0 && Math.sign(sc.input[i - 1]) !== 0 && Math.sign(sc.input[i]) !== Math.sign(sc.input[i - 1])) {
        assert.notEqual(sc.output[i], sc.output[i - 1]);
      }
    }
  });
  it('locks: CIRCUIT and RF are circuit changes; FEEDBACK back to CONNECTED is refused while POWER is ON', () => {
    const c = Object.fromEntries(M14.CONTROLS_14.map((x: AnyRec) => [x.id, x]));
    assert.ok(c.circuit.circuit && c.rf.circuit);
    assert.ok(!c.input.circuit && !c.feedback.circuit);
    const onV = { ...M14.START_14, power: 'on' };
    assert.equal(lockReason(c.circuit, onV), BT.POWER_LOCK_REASON);
    assert.equal(lockReason(c.feedback, onV), null, 'OPEN is allowed while powered');
    assert.equal(lockReason(c.feedback, { ...onV, feedback: 'open' }), M14.FEEDBACK_REPAIR_LOCK);
    assert.equal(lockReason(c.feedback, { ...M14.START_14, feedback: 'open' }), null, 'the repair works with POWER off');
  });
  it('the start state powers off flat at 0 V', () => {
    const m = M14.model14(M14.START_14);
    assert.deepEqual(m.states, ['e14_off']);
    assert.ok(m.scene.scope.output.every((x: number) => x === 0) && m.scene.scope.input.every((x: number) => x === 0));
  });
});

/* ── Lesson 15 ─────────────────────────────────────────────────────────── */
describe('Lesson 15 bench model (preamp stages)', () => {
  benchSuite({
    L: LESSON_15,
    start: M15.START_15,
    controls: M15.CONTROLS_15,
    model: M15.model15,
    anchors: M15.ANCHORS_15,
    conditional: {
      e15_sum_different: [{ when: (v) => v.phase === '180_deg', tokens: ['180°'] }],
    },
    elsewhere: {
      phase_180: [{ token: '−200 mV', at: { phase: '0_deg' } }],
      power_on: [{ token: '50 mV', at: { buffer: 'out' } }],
    },
    // FX5 (CG-3-031): sources_different added after phase_180.
    walkStates: ['e15_sum_cancel', 'e15_sum_different', 'e15_diff_clean', 'e15_diff_noise', 'e15_load_direct', 'e15_off', 'e15_off', 'e15_load_buffered'],
    neverReturned: [],
  });

  const m = (o: Values) => M15.model15({ ...M15.START_15, ...o });
  it('SUMMING: in step −200 mV peak (141.4 mV RMS); IN 2 flipped 0 V; different signals 100 mV RMS against 141.4 mV', () => {
    assert.equal(bez(m({}), 'OUT PK'), '−200 mV');
    assert.equal(bez(m({}), 'OUT RMS'), '141.4 mV');
    assert.equal(m({}).scene.out.sumPeakLabel, '200 mV');
    const c = m({ phase: '180_deg' });
    assert.equal(bez(c, 'OUT PK'), '0 V');
    assert.ok(c.scene.scope.out.every((x: number) => Math.abs(x) < 1e-12));
    for (const phase of ['0_deg', '180_deg']) {
      const d = m({ sources: 'different', phase });
      assert.deepEqual(d.states, ['e15_sum_different']);
      assert.equal(bez(d, 'OUT RMS'), '100 mV');
      assert.equal(bez(d, 'IN STEP'), '141.4 mV');
      assert.deepEqual(d.bezel.map((b: AnyRec) => b.sub ?? null), ['1 kHz', '1.5 kHz', null, null]);
      const sc = d.scene.scope;
      for (let i = 0; i < sc.t.length; i++) assert.ok(Math.abs(sc.out[i] + (sc.in1[i] + sc.in2[i])) < 1e-12, 'OUT = the two waves summed, inverted');
    }
  });
  it('BALANCED: hot 100 mV, cold −100 mV, out 200 mV; with +200 mV noise hot 300 mV, cold 100 mV, out still 200 mV', () => {
    const clean = m({ view: 'differential' });
    assert.deepEqual([bez(clean, 'HOT'), bez(clean, 'COLD'), bez(clean, 'OUT')], ['100 mV', '−100 mV', '200 mV']);
    const noisy = m({ view: 'differential', noise: 'plus_200_mv' });
    assert.deepEqual([bez(noisy, 'HOT'), bez(noisy, 'COLD'), bez(noisy, 'OUT')], ['300 mV', '100 mV', '200 mV']);
    assert.ok(Math.abs(Math.max(...noisy.scene.scope.out) - 0.2) < 1e-6);
  });
  it('LOADING: 100 mV behind 10 kΩ into 10 kΩ = 50 mV; through the 1 MΩ buffer = 99.01 mV', () => {
    const direct = m({ view: 'loading' });
    assert.equal(bez(direct, 'INPUT'), '50 mV');
    assert.equal(bez(direct, 'PICKUP'), '100 mV');
    const buf = m({ view: 'loading', buffer: 'in' });
    assert.equal(bez(buf, 'INPUT'), '99.01 mV');
    assert.equal(bez(buf, 'BUF IN'), '99.01 mV');
    assert.equal(buf.scene.buffer.inputLabel, '1 MΩ');
    assert.deepEqual([buf.scene.rs.valueLabel, buf.scene.rin.valueLabel], ['10 kΩ', '10 kΩ']);
  });
  it('power off: every readout shows no reading, in every view', () => {
    for (const view of ['summing', 'differential', 'loading']) {
      const x = m({ power: 'off', view });
      assert.deepEqual(x.states, ['e15_off']);
      for (const b of x.bezel) assert.equal(b.v, NO_READING);
    }
  });
  it('locks: PHASE / SOURCES only in SUMMING, NOISE only in BALANCED, BUFFER only in LOADING and only with POWER off', () => {
    const c = Object.fromEntries(M15.CONTROLS_15.map((x: AnyRec) => [x.id, x]));
    assert.match(lockReason(c.phase, { ...M15.START_15, view: 'loading' })!, /SUMMING/);
    assert.match(lockReason(c.sources, { ...M15.START_15, view: 'differential' })!, /SUMMING/);
    assert.match(lockReason(c.noise, M15.START_15)!, /BALANCED/);
    assert.equal(lockReason(c.buffer, { ...M15.START_15, view: 'loading' }), BT.POWER_LOCK_REASON);
    assert.equal(lockReason(c.buffer, { ...M15.START_15, view: 'loading', power: 'off' }), null);
    assert.match(lockReason(c.buffer, { ...M15.START_15, power: 'off' })!, /LOADING/);
    assert.deepEqual(M15.CONTROLS_15.filter((x: AnyRec) => x.circuit).map((x: AnyRec) => x.id), ['buffer']);
  });
});
