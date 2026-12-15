/**
 * Electronics Workbench lab — bench models, builder group D2 (BENCH-D2):
 * Lesson 16 (power supplies: ripple and regulators) and Lesson 17 (the
 * analog / digital boundary). Loads the PURE models
 * (src/screens/lab/electronics/benches/lesson16Model.ts, lesson17Model.ts)
 * and pins, per lesson:
 *   • the contract: benchProblems is empty, the dock matches the lesson data;
 *   • every combination of key options (Lesson 17: also every symptom-card
 *     position): states that exist, 2 to 5 readouts, a summary, no bad values;
 *   • no setup is refused on either bench (neither lesson has a refusal the
 *     bench shows as a state: Lesson 16's repair refusal is the FAULT lock,
 *     REPAIR_REFUSED in the model),
 *     and Lesson 16's e16_beyond shows its large ripple at 1 V per division (FX6 2026-12-15);
 *   • every task proof state and walkthrough target is reachable from START
 *     through the controls the locks allow;
 *   • the walkthrough walked in order from START: each NOTICE's numbers are on
 *     the display exactly as the NOTICE prints them;
 *   • every number a state caption or alert quotes is on the display whenever
 *     that state is returned (a number that names ANOTHER setting, "ten times
 *     the 40 mW at 10 mA", is checked at that setting);
 *   • the spec's numbers at the settings the lesson names.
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
const { benchProblems, POWER_LOCK_REASON, isPowered } = await import(`${EW}bench/benchTypes.ts`);
const { LESSON_16 } = await import(`${EW}data/lesson16.ts`);
const { LESSON_17 } = await import(`${EW}data/lesson17.ts`);
const M16 = await import(`${EW}benches/lesson16Model.ts`);
const M17 = await import(`${EW}benches/lesson17Model.ts`);
const { BANNED } = await import('./support/electronicsLessonChecks.ts');

type AnyRec = Record<string, any>;
type Values = Record<string, string | number>;
type Ref = { tokens: string[]; at: Values };

// ── helpers ────────────────────────────────────────────────────────────────

/** What the page does: a circuit control is locked while POWER is ON, else the control's own lock. */
function lockReason(c: AnyRec, v: Values): string | undefined {
  if (c.circuit && isPowered(v)) return POWER_LOCK_REASON;
  return c.lockedWhen?.(v) ?? undefined;
}
/** A change as the page makes it (null when the control is locked). */
function change(L: Bench, v: Values, id: string, value: string | number): Values | null {
  const c = L.controls.find((x: AnyRec) => x.id === id);
  if (!c || lockReason(c, v)) return null;
  const next = { ...v, [id]: value };
  return L.settle ? L.settle(next, id) : next;
}
const keyOf = (v: Values) => JSON.stringify(Object.keys(v).sort().map((k) => [k, v[k]]));

/** Numbers with a unit as a learner line prints them ("83.33 mV", "−6.02 dB"), plus "N times a second" as hertz. */
const TOKEN = /(?<![\d.,])([−-]?\d[\d,]*(?:\.\d+)?) (kHz|Hz|mV|V|mA|A|µF|mW|W|dB|ms)(?![A-Za-z])/g;
const PER_SECOND = /(\d[\d,]*) times a second/g;
function tokens(text: string): { exact: string[]; hz: number[] } {
  return {
    exact: [...text.matchAll(TOKEN)].map((m) => `${m[1]} ${m[2]}`),
    hz: [...text.matchAll(PER_SECOND)].map((m) => Number(m[1].replace(/,/g, ''))),
  };
}
function strings(x: unknown, out: string[] = []): string[] {
  if (typeof x === 'string') out.push(x);
  else if (Array.isArray(x)) x.forEach((y) => strings(y, out));
  else if (x && typeof x === 'object') Object.values(x).forEach((y) => strings(y, out));
  return out;
}
/** Everything the display prints: the readouts and every label in the scene. */
function shown(m: AnyRec): { exact: Set<string>; hz: Set<number> } {
  const text = [...m.bezel.flatMap((b: AnyRec) => [b.v, b.sub ?? '']), ...strings(m.scene)];
  const exact = new Set<string>();
  const hz = new Set<number>();
  for (const s of text) {
    for (const t of tokens(s).exact) exact.add(t);
    if (/^\d+(\.\d+)? k?Hz$/.test(s)) hz.add(Number(s.split(' ')[0]) * (s.endsWith('kHz') ? 1000 : 1));
  }
  return { exact, hz };
}
/** The numbers in `text` that the display at `v` does not show (refs: numbers naming another setting). */
function missingNumbers(L: Bench, v: Values, text: string, refs: Ref[] = []): string[] {
  const here = shown(L.model(v));
  const t = tokens(text);
  const out: string[] = [];
  for (const tok of t.exact) {
    if (here.exact.has(tok)) continue;
    const ok = refs.some((r) => r.tokens.includes(tok) && shown(L.model({ ...v, ...r.at })).exact.has(tok));
    if (!ok) out.push(tok);
  }
  for (const f of t.hz) if (!here.hz.has(f)) out.push(`${f} times a second`);
  return out;
}
function noBadValue(s: string, where: string) {
  assert.equal(typeof s, 'string', where);
  assert.doesNotMatch(s, /NaN|Infinity|undefined|null/, `${where}: "${s}"`);
}
function learnerWording(s: string, where: string) {
  for (const [re, why] of BANNED as [RegExp, string][]) assert.doesNotMatch(s, re, `${where}: ${why}: "${s}"`);
}
function finiteScene(x: unknown, path: string) {
  if (typeof x === 'number') assert.ok(Number.isFinite(x), `${path} = ${x}`);
  else if (Array.isArray(x)) x.forEach((y, i) => finiteScene(y, `${path}[${i}]`));
  else if (x && typeof x === 'object') for (const [k, y] of Object.entries(x)) finiteScene(y, `${path}.${k}`);
}
function cartesian(axes: [string, (string | number)[]][]): Values[] {
  let out: Values[] = [{}];
  for (const [id, vals] of axes) out = out.flatMap((v) => vals.map((x) => ({ ...v, [id]: x })));
  return out;
}

type Bench = {
  lesson: AnyRec;
  start: Values;
  controls: AnyRec[];
  model: (v: Values) => AnyRec;
  settle?: (v: Values, id: string) => Values;
  /** Bench-state keys that are not dock controls, and their values (every combination is checked). */
  extra: [string, (string | number)[]][];
  anchors: readonly string[];
  /** Numbers in a state's caption / alert or a step's NOTICE that name another setting. */
  refs: Record<string, Ref[]>;
};

const BENCHES: Bench[] = [
  {
    lesson: LESSON_16,
    start: M16.START_16,
    controls: [...M16.CONTROLS_16],
    model: M16.model16,
    extra: [],
    anchors: M16.ANCHORS_16,
    refs: {
      // FX6 2026-12-15: the scope reads the charge-and-drain model; the short formula's figure is the note's prediction.
      e16_ripple_load: [
        { tokens: ['833.3 mV', '722.4 mV', '120 Hz'], at: { line: '60_hz' } },
        { tokens: ['1 V', '854.5 mV', '100 Hz'], at: { line: '50_hz' } },
      ],
      e16_weak_cap: [
        { tokens: ['833.3 mV', '722.4 mV', '120 Hz'], at: { line: '60_hz' } },
        { tokens: ['1 V', '854.5 mV', '100 Hz'], at: { line: '50_hz' } },
      ],
      e16_beyond: [
        { tokens: ['4.996 V', '8.333 V', '120 Hz'], at: { line: '60_hz' } },
        { tokens: ['5.646 V', '10 V', '100 Hz'], at: { line: '50_hz' } },
      ],
      e16_spectrum: [
        { tokens: ['50 Hz', '100 Hz', '200 Hz', '300 Hz'], at: { line: '50_hz' } },
        { tokens: ['60 Hz', '120 Hz', '240 Hz', '360 Hz'], at: { line: '60_hz' } },
      ],
      // FX6 round 3 (R14, CG2-B-13, WK-C-16-03): the caption names each figure with its LINE and settings.
      e16_spectrum_big: [
        { tokens: ['219.5 mV', '100 Hz', '50 Hz'], at: { fault: 'weak_cap', load: '10_ma', line: '50_hz' } },
        { tokens: ['183.7 mV', '120 Hz', '60 Hz'], at: { fault: 'weak_cap', load: '10_ma', line: '60_hz' } },
        { tokens: ['100 mA'], at: { fault: 'none', load: '100_ma' } },
        { tokens: ['10 mA', '22.45 mV', '100 Hz'], at: { fault: 'none', load: '10_ma', line: '50_hz' } },
        { tokens: ['18.72 mV', '120 Hz'], at: { fault: 'none', load: '10_ma', line: '60_hz' } },
      ],
      e16_spectrum_huge: [
        { tokens: ['1.709 V', '100 Hz', '50 Hz'], at: { line: '50_hz' } },
        { tokens: ['1.495 V', '120 Hz', '60 Hz'], at: { line: '60_hz' } },
      ],
      e16_reg_100: [{ tokens: ['40 mW', '10 mA'], at: { load: '10_ma' } }],
      line_60: [{ tokens: ['95.31 mV', '50 Hz'], at: { line: '50_hz' } }],
      weak_cap: [{ tokens: ['79.76 mV'], at: { fault: 'none' } }],
      load_100: [{ tokens: ['40 mW', '10 mA'], at: { load: '10_ma' } }],
    },
  },
  {
    lesson: LESSON_17,
    start: M17.START_17,
    controls: [...M17.CONTROLS_17],
    model: M17.model17,
    settle: M17.settle17,
    extra: [
      ['symptom', [1, 2, 3, 4, 5]],
      ['last', ['none', 'right', 'wrong']],
    ],
    anchors: M17.ANCHORS_17,
    refs: {
      e17_filter_out_low: [
        { tokens: ['1 kHz'], at: { freq: '1_khz' } },
        { tokens: ['3 kHz'], at: { freq: '3_khz' } },
      ],
    },
  },
];

const allCombos = (B: Bench): Values[] => cartesian([...B.controls.map((c): [string, string[]] => [c.id, c.options.map((o: AnyRec) => o.id)]), ...B.extra]);

/** Every setting the page can reach from START through the controls the locks allow (every pick, also a re-pick). */
function reachable(B: Bench): Values[] {
  const seen = new Map<string, Values>([[keyOf(B.start), B.start]]);
  const queue = [B.start];
  while (queue.length) {
    const v = queue.shift()!;
    for (const c of B.controls)
      for (const o of c.options) {
        const n = change(B, v, c.id, o.id);
        if (n && !seen.has(keyOf(n))) {
          seen.set(keyOf(n), n);
          queue.push(n);
        }
      }
  }
  return [...seen.values()];
}

// ── the tests ──────────────────────────────────────────────────────────────

describe('the number check itself', () => {
  it('finds the numbers a line prints and catches one the display does not show', () => {
    assert.deepEqual(tokens('10 mA ÷ (100 Hz × 1000 µF) = 100 mV, −6.02 dB, 8 kHz − 5 kHz').exact, ['10 mA', '100 Hz', '1000 µF', '100 mV', '−6.02 dB', '8 kHz', '5 kHz']);
    assert.deepEqual(tokens('8,000 times a second').hz, [8000]);
    const on = { ...M16.START_16, power: 'on' };
    assert.deepEqual(missingNumbers(BENCHES[0], on, 'The ripple reads 100 mV at 100 Hz.'), []);
    assert.deepEqual(missingNumbers(BENCHES[0], on, 'The ripple reads 99 mV, 120 times a second.'), ['99 mV', '120 times a second']);
    assert.deepEqual(missingNumbers(BENCHES[1], M17.START_17, 'Sampled 8,000 times a second at 8 kHz.'), []);
  });
});

for (const B of BENCHES) {
  const L = B.lesson;
  const N = L.num;
  const STATE = new Map<string, AnyRec>(L.interaction.states.map((s: AnyRec) => [s.id, s]));

  describe(`Lesson ${N} bench model`, () => {
    it('the contract: benchProblems is empty; ids, order and START match the lesson data', () => {
      const bench = { lesson: L, start: B.start, controls: B.controls, view: () => { throw 0; }, keyCells: L.figure.key.map(() => ({ swatch: null })) };
      assert.deepEqual(benchProblems(bench), []);
      assert.deepEqual(B.controls.map((c) => c.id), L.interaction.controls.map((c: AnyRec) => c.id));
      for (const c of B.controls) assert.equal(c.kind, 'keys', `${c.id}: every control of this lesson is a tap key`);
      assert.ok(!B.controls.some((c) => c.circuit), 'no control of this lesson changes the circuit while it runs');
    });

    it('every anchor the tour and walkthrough name that is not a control is a panel the model names', () => {
      const ctl = new Set(B.controls.map((c) => c.id));
      const locals = new Set<string>();
      for (const s of [...L.tour, ...L.walkthrough]) for (const a of [s.anchor].flat()) locals.add(String(a).split('.')[2]);
      const panels = [...locals].filter((x) => !ctl.has(x) && !['readouts', 'key', 'task', 'checks'].includes(x)).sort();
      assert.deepEqual([...B.anchors].sort(), panels);
    });

    it('every combination: states that exist and are true, 2 to 5 readouts, a summary, no bad values, nothing refused', () => {
      const combos = allCombos(B);
      assert.ok(combos.length >= 32);
      for (const v of combos) {
        const m = B.model(v);
        const where = `L${N} ${JSON.stringify(v)}`;
        assert.ok(m.states.length >= 1 && m.states.length <= 3, `${where}: ${m.states.length} states`);
        assert.equal(new Set(m.states).size, m.states.length, `${where}: a state twice`);
        for (const id of m.states) assert.ok(STATE.has(id), `${where}: unknown state ${id}`);
        assert.ok(!m.refused, `${where}: nothing on this bench is refused as a state`);
        assert.ok(m.bezel.length >= 2 && m.bezel.length <= 5, `${where}: ${m.bezel.length} readouts`);
        for (const b of m.bezel) {
          assert.match(b.k, /^[A-Z][A-Z -]*$/, `${where}: readout key ${b.k}`);
          noBadValue(b.v, `${where} ${b.k}`);
          assert.ok(b.v.length > 0);
          noBadValue(b.vA11y ?? '', `${where} ${b.k} vA11y`);
        }
        assert.ok(m.summary.length > 20, `${where}: summary`);
        noBadValue(m.summary, `${where} summary`);
        learnerWording(m.summary, `${where} summary`);
        assert.equal(m.keyHere?.length, L.figure.key.length, `${where}: keyHere`);
        finiteScene(m.scene, `${where} scene`);
        for (const s of strings(m.scene)) noBadValue(s, `${where} scene`);
        // Every number a state caption or alert quotes is on the display while that state is shown.
        for (const id of m.states) {
          const st = STATE.get(id)!;
          const miss = missingNumbers(B, v, `${st.caption} ${st.alert ?? ''}`, B.refs[id]);
          assert.deepEqual(miss, [], `${where}: ${id} quotes ${miss.join(', ')}, which the display does not show`);
        }
      }
    });

    it('every lock reason is learner text, and a locked control is locked for a reason', () => {
      for (const v of allCombos(B))
        for (const c of B.controls) {
          const why = lockReason(c, v);
          if (why) {
            assert.ok(why.length > 15);
            learnerWording(why, `L${N} ${c.id}`);
          }
        }
    });

    it('every task proof state and every walkthrough target is reachable from START through unlocked controls', () => {
      const reach = reachable(B);
      const statesSeen = new Set(reach.flatMap((v) => B.model(v).states));
      for (const t of L.task) for (const id of t.proof) assert.ok(statesSeen.has(id), `${t.id}: ${id} is never shown`);
      for (const t of L.task) for (const id of t.proof) assert.ok(!B.model(B.start).states.includes(id), `${t.id}: ${id} is already the START state`);
      for (const s of L.walkthrough) {
        const { control, value } = s.target;
        const hit = control === 'state' ? reach.some((v) => B.model(v).states[0] === value) : reach.some((v) => String(v[control]) === value);
        assert.ok(hit, `${s.id}: target ${control}=${value} is not reachable`);
        assert.notEqual(String(B.start[control]), value, `${s.id}: the target is already true at START`);
      }
      // Each task line's numbers are on the display at the settings that prove it.
      for (const t of L.task) {
        const proving = reach.filter((v) => B.model(v).states.some((id: string) => t.proof.includes(id)));
        const union = new Set(proving.flatMap((v) => [...shown(B.model(v)).exact]));
        for (const tok of tokens(t.text).exact) assert.ok(union.has(tok), `${t.id}: "${tok}" is not shown where the task is proved`);
      }
    });

    it('the walkthrough walked in order from START: every NOTICE number is on the display as printed', () => {
      let v: Values = { ...B.start };
      for (const s of L.walkthrough) {
        const { control, value } = s.target;
        const c = B.controls.find((x) => x.id === control);
        assert.ok(c, `${s.id}: ${control} is a dock control`);
        assert.equal(lockReason(c, v), undefined, `${s.id}: ${control} is locked: ${lockReason(c, v)}`);
        v = change(B, v, control, value)!;
        assert.equal(String(v[control]), value);
        const miss = missingNumbers(B, v, s.notice, B.refs[s.id]);
        assert.deepEqual(miss, [], `${s.id}: NOTICE quotes ${miss.join(', ')}, which the display does not show`);
      }
    });
  });
}

// ── Lesson 16 specifics ──────────────────────────────────────────────────────

describe('Lesson 16: the numbers, the FAULT lock and the scope', () => {
  const S = M16.START_16;
  const at = (o: Values) => M16.model16({ ...S, ...o });
  const read = (m: AnyRec, k: string) => m.bezel.find((b: AnyRec) => b.k === k);
  const fault = M16.CONTROLS_16.find((c: AnyRec) => c.id === 'fault');

  // FX6 2026-12-15 (CG-4-005, EX-E-001): the scope reads the charge-and-drain model Case C reads; the short formula's
  // figure is the note's prediction, rough once the ripple is large.
  // FX6 round 3 (ruling R14): the charge-and-drain model at small ripple too: 95.31 mV / 79.76 mV against the
  // formula's 100 mV / 83.33 mV.
  it('ripple: 95.31 mV / 79.76 mV and 854.5 mV / 722.4 mV, where the short formula predicts 100 mV / 83.33 mV and 1 V / 833.3 mV', () => {
    for (const [o, pp, hz, rough, state, formula] of [
      [{ line: '50_hz' }, '95.31 mV', '100 Hz', false, 'e16_ripple_50', '100 mV'],
      [{ line: '60_hz' }, '79.76 mV', '120 Hz', false, 'e16_ripple_60', '83.33 mV'],
      [{ load: '100_ma', line: '50_hz' }, '854.5 mV', '100 Hz', true, 'e16_ripple_load', '1 V'],
      [{ load: '100_ma', line: '60_hz' }, '722.4 mV', '120 Hz', true, 'e16_ripple_load', '833.3 mV'],
      [{ fault: 'weak_cap', line: '50_hz' }, '854.5 mV', '100 Hz', true, 'e16_weak_cap', '1 V'],
      [{ fault: 'weak_cap', line: '60_hz' }, '722.4 mV', '120 Hz', true, 'e16_weak_cap', '833.3 mV'],
    ] as const) {
      const m = at({ power: 'on', ...o });
      assert.deepEqual(m.states, [state]);
      assert.equal(read(m, 'P-P').v, pp);
      assert.equal(read(m, 'FREQ').v, hz);
      assert.equal(read(m, 'P-P').sub, undefined);
      assert.equal(m.scene.scope.note, `SHORT FORMULA PREDICTS ${formula}`);
      assert.equal(m.scene.scope.rough, rough);
      const tr = m.scene.scope.trace.v as number[];
      const vpp = Math.max(...tr) - Math.min(...tr);
      assert.ok(Math.abs(vpp - Number(pp.split(' ')[0]) * (pp.endsWith('mV') ? 1e-3 : 1)) < 0.01, `${state}: the trace spans ${vpp} V`);
      assert.ok(Math.max(...tr.map(Math.abs)) <= m.scene.scope.vRange[1], 'the trace stays on the screen');
    }
  });

  // FX6 2026-12-15 (EX-E-001): the scope shows the large ripple, at 1 V per division so it fits whole.
  it('WEAK CAPACITOR feeding 100 mA: 5.646 V / 4.996 V at 1 V per division (e16_beyond, a warning, not a refusal)', () => {
    for (const [line, pp, hz] of [['50_hz', '5.646 V', '100 Hz'], ['60_hz', '4.996 V', '120 Hz']] as const) {
      const m = at({ power: 'on', fault: 'weak_cap', load: '100_ma', line });
      assert.deepEqual(m.states, ['e16_beyond']);
      assert.ok(!m.refused);
      assert.deepEqual(m.bezel.map((b: AnyRec) => b.v), [pp, hz, '100 mA']);
      assert.equal(m.scene.scope.voltsPerDiv, 1);
      assert.equal(m.scene.scope.withheld, false);
      const tr = m.scene.scope.trace.v as number[];
      assert.ok(Math.max(...tr.map(Math.abs)) <= m.scene.scope.vRange[1], 'the trace stays on the screen');
      assert.ok(STATE16('e16_beyond').alert);
    }
  });

  it('regulator: 40 mW, 400 mW, and dropout to 4 V at 6 V in', () => {
    const r10 = at({ power: 'on', view: 'regulator' });
    assert.deepEqual(r10.states, ['e16_reg_10']);
    assert.deepEqual([read(r10, 'IN').v, read(r10, 'OUT').v, read(r10, 'HEAT').v, read(r10, 'LOAD').v], ['9 V', '5 V', '40 mW', '10 mA']);
    assert.equal(r10.scene.reg.headroomLabel, '4 V');
    const r100 = at({ power: 'on', view: 'regulator', load: '100_ma' });
    assert.deepEqual(r100.states, ['e16_reg_100']);
    assert.equal(read(r100, 'HEAT').v, '400 mW');
    assert.equal(read(r100, 'OUT').v, '5 V');
    for (const load of ['10_ma', '100_ma']) {
      const d = at({ power: 'on', view: 'regulator', volts: '6_v', load });
      assert.deepEqual(d.states, ['e16_dropout']);
      assert.equal(read(d, 'OUT').v, '4 V');
      assert.equal(d.scene.reg.headroomLabel, '1 V');
      assert.equal(d.scene.reg.dropoutLabel, '2 V');
      assert.equal(read(d, 'HEAT').v, load === '10_ma' ? '20 mW' : '200 mW', 'the header: (6 V − 4 V) × I');
    }
  });

  it('POWER OFF: e16_off in every view, no ripple and no heat', () => {
    for (const view of ['ripple', 'spectrum', 'regulator']) {
      const m = at({ view });
      assert.deepEqual(m.states, ['e16_off']);
      assert.ok(!m.bezel.some((b: AnyRec) => /^[1-9]/.test(b.v)), 'no non-zero reading with POWER OFF');
    }
  });

  it('FAULT: WEAK CAPACITOR at any POWER; back to NONE refused while POWER is ON, in the lesson’s own words', () => {
    const refusal = M16.REPAIR_REFUSED;
    assert.ok(!STATE16('e16_refused'), 'the repair refusal is the FAULT lock only, never a state (lead, pass 2)');
    assert.match(refusal, /tap POWER and pick OFF first/);
    assert.equal(lockReason(fault, { ...S, power: 'on' }), undefined, 'the fault can go in with POWER ON');
    assert.equal(lockReason(fault, { ...S, power: 'on', fault: 'weak_cap' }), refusal);
    assert.equal(lockReason(fault, { ...S, power: 'off', fault: 'weak_cap' }), undefined, 'the repair is allowed with POWER OFF');
    assert.match(lockReason(fault, { ...S, view: 'regulator' })!, /RIPPLE view/);
    assert.match(lockReason(M16.CONTROLS_16.find((c: AnyRec) => c.id === 'line'), { ...S, view: 'regulator' })!, /RIPPLE view/);
    assert.match(lockReason(M16.CONTROLS_16.find((c: AnyRec) => c.id === 'volts'), S)!, /REGULATOR view/);
  });
});
function STATE16(id: string): AnyRec {
  return LESSON_16.interaction.states.find((s: AnyRec) => s.id === id);
}
function STATE17(id: string): AnyRec {
  return LESSON_17.interaction.states.find((s: AnyRec) => s.id === id);
}

// ── Lesson 17 specifics ──────────────────────────────────────────────────────

describe('Lesson 17: the numbers, the sampling close-up and the symptom card', () => {
  const S = M17.START_17;
  const B17 = BENCHES[1];
  const at = (o: Values) => M17.model17({ ...S, ...o });
  const read = (m: AnyRec, k: string) => m.bezel.find((b: AnyRec) => b.k === k)?.v;

  it('8 kHz sampling, 4 kHz cutoff: 1 and 3 kHz true, 5 kHz removed with FILTER IN, a false 3 kHz with FILTER OUT', () => {
    const a = at({});
    assert.deepEqual(a.states, ['e17_sample_1k']);
    assert.deepEqual([read(a, 'RATE'), read(a, 'IN'), read(a, 'OUT')], ['8 kHz', '1 kHz', '1 kHz']);
    assert.equal(a.scene.samplesPerCycle, 8);
    assert.equal(a.scene.cutoffLabel, '4 kHz');
    assert.deepEqual(at({ freq: '3_khz' }).states, ['e17_sample_3k']);
    const f = at({ freq: '5_khz' });
    assert.deepEqual(f.states, ['e17_filtered_5k']);
    assert.equal(read(f, 'OUT'), 'FLAT');
    assert.ok(f.scene.rebuilt.v.every((x: number) => x === 0));
    const al = at({ freq: '5_khz', filter: 'out' });
    assert.deepEqual(al.states, ['e17_alias']);
    assert.equal(read(al, 'OUT'), '3 kHz');
    assert.deepEqual(at({ filter: 'out' }).states, ['e17_filter_out_low', 'e17_sample_1k']);
    assert.deepEqual(at({ filter: 'out', freq: '3_khz' }).states, ['e17_filter_out_low', 'e17_sample_3k']);
  });

  it('TOO HOT: OVER, flat-topped samples at full scale, and a second trace at −6.02 dB', () => {
    const m = at({ level: 'too_hot' });
    assert.deepEqual(m.states, ['e17_too_hot']);
    assert.equal(read(m, 'ADC'), 'OVER');
    assert.equal(read(m, 'VOLUME'), '−6.02 dB');
    assert.ok(m.scene.dots.v.every((x: number) => Math.abs(x) <= m.scene.fullScaleVolts));
    assert.ok(m.scene.dots.v.some((x: number) => x === m.scene.fullScaleVolts));
    assert.ok(m.scene.turnedDown.dots.v.some((x: number) => Math.abs(x - m.scene.fullScaleVolts / 2) < 1e-9));
    const removed = at({ level: 'too_hot', freq: '5_khz' });
    assert.deepEqual(removed.states, ['e17_filtered_5k'], 'nothing reaches the converter to clip');
    assert.equal(removed.scene.turnedDown, null);
    const blocks = at({ view: 'blocks', level: 'too_hot' });
    assert.equal(read(blocks, 'ADC'), 'OVER');
    assert.equal(blocks.scene.blocks.find((b: AnyRec) => b.id === 'adc').over, true);
    assert.equal(blocks.keyHere[13], true, 'the OVER key line is drawn');
    assert.ok(blocks.states.includes('e17_blocks_over'), 'BLOCKS with the ADC OVER has its own state');
    assert.equal(blocks.scene.chain.blocks.find((b: AnyRec) => b.id === 'adc').sub, 'OVER', 'the drawing marks the ADC block OVER');
    assert.equal(read(at({ view: 'blocks' }), 'ADC'), 'BELOW FS');
    assert.ok(!at({ view: 'blocks' }).states.includes('e17_blocks_over'));
  });

  it('the card: a wrong pick shows _wrong and stays, a right pick moves on, the block lights only after a right pick', () => {
    let v: Values = { ...S, view: 'blocks' };
    let m = M17.model17(v);
    assert.equal(m.states[0], 'e17_sym_alias');
    assert.equal(m.scene.highlight, null);
    const RIGHT = ['filter', 'converter', 'clock', 'output'];
    for (let i = 0; i < 4; i++) {
      const sym = M17.SYMPTOM_STATES[i];
      const wrong = RIGHT.find((b, j) => j !== i)!;
      v = change(B17, v, 'block', wrong)!;
      m = M17.model17(v);
      assert.deepEqual(m.states.slice(0, 2), [`${sym}_wrong`, sym], `wrong pick on ${sym}`);
      assert.equal(m.scene.highlight, null, 'no hint after a wrong pick');
      assert.ok(!m.scene.blocks.some((b: AnyRec) => b.highlighted));
      // A re-pick of the same wrong block counts again and stays wrong.
      v = change(B17, v, 'block', wrong)!;
      assert.equal(v.symptom, i + 1);
      v = change(B17, v, 'block', RIGHT[i])!;
      m = M17.model17(v);
      assert.equal(m.states[0], `${sym}_right`);
      assert.ok(m.scene.highlight, 'the answered block lights after the right pick');
      assert.equal(m.scene.blocks.filter((b: AnyRec) => b.highlighted).length, 1);
    }
    assert.ok(m.states.includes('e17_all_found'));
    assert.deepEqual(m.scene.highlight, { block: 'out', testPoint: 'TP6' });
    const block = M17.CONTROLS_17.find((c: AnyRec) => c.id === 'block');
    assert.equal(lockReason(block, v), undefined, 'BLOCK is never locked in the BLOCKS view: the lab can be done again');
    // Another pick once all four are traced leaves the finished card; NONE starts it again at the first symptom.
    const again = change(B17, v, 'block', 'clock')!;
    assert.deepEqual([again.symptom, again.last], [5, 'none']);
    assert.deepEqual(M17.model17(again).states.slice(0, 1), ['e17_all_found']);
    const restart = change(B17, again, 'block', 'none')!;
    assert.deepEqual([restart.symptom, restart.last], [1, 'none']);
    assert.equal(M17.model17(restart).states[0], 'e17_sym_alias');
    assert.match(STATE17('e17_all_found').caption, /pick NONE on BLOCK and the card starts over at the first symptom/);
    assert.deepEqual(
      [1, 2, 3].map((k) => {
        const answered = { ...S, view: 'blocks', symptom: k + 1, last: 'right' };
        return M17.model17(answered).scene.highlight;
      }),
      [
        { block: 'aaf', testPoint: 'TP2' },
        { block: 'adc', testPoint: 'TP2' },
        { block: 'clk', testPoint: 'TP3' },
      ],
    );
    const cleared = change(B17, { ...S, view: 'blocks', symptom: 2, last: 'wrong' }, 'block', 'none')!;
    assert.equal(cleared.last, 'none');
    assert.equal(cleared.symptom, 2);
  });

  it('the walkthrough picks land on each symptom’s right state, in order, and end at e17_all_found', () => {
    let v: Values = { ...S };
    for (const s of LESSON_17.walkthrough) {
      v = change(B17, v, s.target.control, s.target.value)!;
      const m = M17.model17(v);
      const expect: Record<string, string> = {
        pick_filter: 'e17_sym_alias_right',
        pick_converter: 'e17_sym_overload_right',
        pick_clock: 'e17_sym_clicks_right',
        pick_output: 'e17_sym_output_right',
      };
      if (expect[s.id]) assert.equal(m.states[0], expect[s.id], s.id);
      if (s.id === 'pick_output') assert.ok(m.states.includes('e17_all_found'));
      if (s.id === 'view_blocks') assert.equal(m.states[0], 'e17_sym_alias');
    }
  });

  it('BLOCKS with FILTER OUT: its own state, and the drawing marks the anti-alias filter BYPASSED', () => {
    for (const level of ['normal', 'too_hot']) {
      const m = at({ view: 'blocks', filter: 'out', level });
      assert.ok(m.states.includes('e17_blocks_filter_out'));
      assert.ok(!m.states.includes('e17_blocks'), 'the "through the anti-alias filter" caption is not true with FILTER OUT');
      assert.equal(m.scene.chain.blocks.find((b: AnyRec) => b.id === 'aaf').sub, 'BYPASSED');
    }
    const inn = at({ view: 'blocks' });
    assert.equal(inn.states[inn.states.length - 1], 'e17_blocks');
    assert.equal(inn.scene.chain.blocks.find((b: AnyRec) => b.id === 'aaf').sub, undefined);
  });

  it('locks: FREQ only in SAMPLING, BLOCK only in BLOCKS; nothing is a circuit change', () => {
    const freq = M17.CONTROLS_17.find((c: AnyRec) => c.id === 'freq');
    const block = M17.CONTROLS_17.find((c: AnyRec) => c.id === 'block');
    assert.equal(lockReason(freq, S), undefined);
    assert.match(lockReason(freq, { ...S, view: 'blocks' })!, /SAMPLING view/);
    assert.match(lockReason(block, S)!, /BLOCKS view/);
    assert.equal(lockReason(block, { ...S, view: 'blocks' }), undefined);
    assert.equal(M17.settle17({ ...S, block: 'filter' }, 'block').symptom, 1, 'a pick outside the BLOCKS view moves nothing');
  });
});
