/**
 * Electronics Workbench Lab, bench models of Lessons 5, 6 and 7 (builder BENCH-B, 2026-12-14).
 * Pins the pure models (src/screens/lab/electronics/benches/lesson05Model.ts, lesson06Model.ts, lesson07Model.ts)
 * against their lesson data: the dock wiring (benchProblems), every combination of options, the refusals, that
 * every task proof and walkthrough target is reachable from START with the locks applied, that every number a
 * walkthrough NOTICE or a state caption quotes is on the screen when it is shown, and the lessons' spec numbers.
 */
import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';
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

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

type AnyRec = Record<string, any>;
type Values = Record<string, string | number>;

const ROOT = '../src/screens/lab/electronics/';
const BT: AnyRec = await import(ROOT + 'bench/benchTypes.ts');
const FMT: AnyRec = await import(ROOT + 'engine/fmt.ts');
const MT: AnyRec = await import(ROOT + 'engine/meter.ts');
const L05: AnyRec = (await import(ROOT + 'data/lesson05.ts')).LESSON_05;
const L06: AnyRec = (await import(ROOT + 'data/lesson06.ts')).LESSON_06;
const L07: AnyRec = (await import(ROOT + 'data/lesson07.ts')).LESSON_07;
const M5: AnyRec = await import(ROOT + 'benches/lesson05Model.ts');
const M6: AnyRec = await import(ROOT + 'benches/lesson06Model.ts');
const M7: AnyRec = await import(ROOT + 'benches/lesson07Model.ts');
const NO = FMT.NO_READING as string;

type Bench = {
  lesson: AnyRec;
  start: Values;
  controls: AnyRec[];
  model: (v: Values) => AnyRec;
  settle?: (next: Values, changed: string) => Values;
  anchors: readonly string[];
};
const BENCHES: Record<string, Bench> = {
  '05': { lesson: L05, start: M5.START_05, controls: M5.CONTROLS_05, model: M5.model05, anchors: M5.ANCHORS_05 },
  '06': { lesson: L06, start: M6.START_06, controls: M6.CONTROLS_06, model: M6.model06, anchors: M6.ANCHORS_06 },
  '07': { lesson: L07, start: M7.START_07, controls: M7.CONTROLS_07, model: M7.model07, settle: M7.settle07, anchors: M7.ANCHORS_07 },
};

/* ── helpers ──────────────────────────────────────────────────────────── */

/** The page's lock rule (pages/BenchLessonPage.tsx lockReason). */
function lockReason(c: AnyRec, v: Values): string | undefined {
  if (c.circuit && BT.isPowered(v)) return BT.POWER_LOCK_REASON;
  return c.lockedWhen?.(v) ?? undefined;
}

/** The page's change: set the value, then settle. Fails when the control is locked. */
function change(b: Bench, v: Values, id: string, value: string): Values {
  const c = b.controls.find((x) => x.id === id);
  assert.ok(c, `no control ${id}`);
  assert.equal(lockReason(c, v), undefined, `${id} is locked at ${JSON.stringify(v)}`);
  const next = { ...v, [id]: String(value) };
  return b.settle ? b.settle(next, id) : next;
}

function combos(controls: AnyRec[], base: Values): Values[] {
  let out: Values[] = [{ ...base }];
  for (const c of controls) {
    if (c.kind !== 'keys' && c.kind !== 'steps') continue;
    const next: Values[] = [];
    for (const v of out) for (const o of c.options) next.push({ ...v, [c.id]: o.id });
    out = next;
  }
  return out;
}

/** Every value in a model's output is defined, finite and not null. */
function clean(x: unknown, path = 'out'): void {
  assert.notEqual(x, undefined, `${path} is undefined`);
  assert.notEqual(x, null, `${path} is null`);
  if (typeof x === 'number') assert.ok(Number.isFinite(x), `${path} = ${x}`);
  else if (typeof x === 'string') assert.ok(!/NaN|Infinity|undefined|null/.test(x), `${path} = "${x}"`);
  else if (Array.isArray(x) || ArrayBuffer.isView(x)) Array.from(x as ArrayLike<unknown>).forEach((y, i) => clean(y, `${path}[${i}]`));
  else if (typeof x === 'object') for (const [k, y] of Object.entries(x as object)) if (typeof y !== 'function') clean(y, `${path}.${k}`);
}

function strings(x: unknown, out: string[] = []): string[] {
  if (typeof x === 'string') out.push(x);
  else if (Array.isArray(x)) x.forEach((y) => strings(y, out));
  else if (x && typeof x === 'object') Object.values(x).forEach((y) => strings(y, out));
  return out;
}
function numbers(x: unknown, out: number[] = []): number[] {
  if (typeof x === 'number') out.push(x);
  else if (Array.isArray(x)) {
    if (x.length > 50) return out; // a trace's samples are not quoted numbers
    x.forEach((y) => numbers(y, out));
  } else if (x && typeof x === 'object') Object.values(x).forEach((y) => numbers(y, out));
  return out;
}

const UNIT_NUM = /[−+]?\d+(?:\.\d+)?\s(?:µV|mV|V|µA|mA|A|kΩ|MΩ|Ω|µs|ms|s|kHz|Hz|dB)(?![A-Za-z])/g;
const DIV_NUM = /(\d+(?:\.\d+)?) (?:whole )?divisions?\b/g;
const unitNumbers = (s: string): string[] => s.match(UNIT_NUM) ?? [];

/** What the page shows: the readouts and the drawing's data. */
function onScreen(m: AnyRec): { units: Set<string>; texts: string[]; nums: number[] } {
  const texts = [...m.bezel.map((b: AnyRec) => b.v), ...strings(m.scene)];
  const units = new Set<string>();
  for (const t of texts) for (const u of unitNumbers(t)) units.add(u);
  return { units, texts, nums: numbers(m.scene) };
}
function shows(screen: ReturnType<typeof onScreen>, token: string): boolean {
  if (screen.units.has(token) || screen.units.has(`+${token}`)) return true;
  return screen.texts.includes(token);
}

/** Numbers a caption or NOTICE quotes that must be on the screen; `alts` groups need one member; `exempt` are
 *  comparisons with another setting, checked in that lesson's spec test. */
function assertQuotedShown(m: AnyRec, text: string, where: string, alts: readonly (readonly string[])[] = [], exempt: readonly string[] = []) {
  const screen = onScreen(m);
  const altMembers = new Set(alts.flat());
  for (const tok of unitNumbers(text)) {
    if (exempt.includes(tok) || altMembers.has(tok)) continue;
    assert.ok(shows(screen, tok), `${where}: "${tok}" is quoted but not on the screen (bezel ${m.bezel.map((b: AnyRec) => b.v).join(' | ')})`);
  }
  for (const g of alts) assert.ok(g.some((t) => shows(screen, t)), `${where}: none of ${g.join(' / ')} on the screen`);
  for (const d of text.matchAll(DIV_NUM)) {
    const n = Number(d[1]);
    assert.ok(screen.nums.some((x) => Math.abs(x - n) < 1e-9), `${where}: "${d[0]}" is quoted but ${n} is not among the scene's numbers`);
  }
}

/** Every distinct settings reachable from START by single changes the locks allow (canonical by `key`). */
function reachable(b: Bench, key = (v: Values) => JSON.stringify(v)): Map<string, Values> {
  const seen = new Map<string, Values>([[key(b.start), b.start]]);
  const queue = [b.start];
  while (queue.length) {
    const v = queue.shift()!;
    for (const c of b.controls) {
      if (c.kind !== 'keys' && c.kind !== 'steps') continue;
      if (lockReason(c, v) !== undefined) continue;
      for (const o of c.options) {
        const next = b.settle ? b.settle({ ...v, [c.id]: o.id }, c.id) : { ...v, [c.id]: o.id };
        const k = key(next);
        if (!seen.has(k)) {
          seen.set(k, next);
          queue.push(next);
        }
      }
    }
  }
  return seen;
}

const stateIds = (L: AnyRec): Set<string> => new Set(L.interaction.states.map((s: AnyRec) => s.id));
const caption = (L: AnyRec, id: string): string => L.interaction.states.find((s: AnyRec) => s.id === id)!.caption;

function assertShape(L: AnyRec, m: AnyRec, where: string) {
  const ids = stateIds(L);
  assert.ok(m.states.length >= 1 && m.states.length <= 3, `${where}: ${m.states.length} states`);
  for (const s of m.states) assert.ok(ids.has(s), `${where}: unknown state ${s}`);
  assert.equal(new Set(m.states).size, m.states.length, `${where}: repeated state`);
  assert.ok(m.bezel.length >= 2 && m.bezel.length <= 5, `${where}: ${m.bezel.length} bezel items`);
  for (const b of m.bezel) {
    assert.ok(b.k && b.v && b.vA11y, `${where}: bezel item ${JSON.stringify(b)}`);
    assert.ok(!('tint' in b), `${where}: tint is for alerts only`);
  }
  assert.ok(typeof m.summary === 'string' && m.summary.trim().length > 20, `${where}: summary`);
  clean(m, where);
}

/* ── the dock wiring ──────────────────────────────────────────────────── */

describe('BENCH-B: benchProblems and the dock', () => {
  for (const [n, b] of Object.entries(BENCHES)) {
    it(`L${n}: benchProblems is empty`, () => {
      const problems = BT.benchProblems({
        lesson: b.lesson,
        start: b.start,
        controls: b.controls,
        view: () => {
          throw 0;
        },
        keyCells: b.lesson.figure.key.map(() => ({ swatch: null })),
      });
      assert.deepEqual(problems, []);
    });

    it(`L${n}: option ids are the lesson's value ids, labels short ALL CAPS (unit symbols keep their case)`, () => {
      for (const c of b.controls) {
        for (const o of c.options ?? []) {
          assert.ok(BT.isCapsLabel(o.label), `${c.id}.${o.id} "${o.label}"`);
          assert.ok(o.label.length <= 22, `${c.id}.${o.id} label too long`);
        }
      }
    });

    it(`L${n}: ANCHORS name panels the tour or walkthrough uses, and every such panel is listed`, () => {
      const used = new Set<string>();
      for (const step of [...(b.lesson.tour ?? []), ...(b.lesson.walkthrough ?? [])]) {
        for (const a of [step.anchor].flat()) used.add(String(a).split('.').at(-1)!);
      }
      const controlIds = new Set(b.controls.map((c) => c.id));
      const panels = [...used].filter((a) => !controlIds.has(a) && !['readouts', 'key', 'task', 'checks'].includes(a)).sort();
      assert.deepEqual([...b.anchors].sort(), panels);
    });

    it(`L${n}: START is the lesson header's START, and its state is not a task proof`, () => {
      const m = b.model(b.start);
      for (const t of b.lesson.task) for (const p of t.proof) assert.ok(!m.states.includes(p), `${t.id} proof ${p} is true at START`);
      assert.ok(b.lesson.task.length >= 2 && b.lesson.task.length <= 4);
    });
  }
});

/* ── every combination ────────────────────────────────────────────────── */

describe('BENCH-B: every combination of options', () => {
  for (const [n, b] of Object.entries(BENCHES)) {
    it(`L${n}: states exist, 2 to 5 readouts, a summary, nothing undefined, null, NaN or infinite`, () => {
      const bases: Values[] = [b.start];
      if (n === '07') {
        // with readings carried in every job, and each verdict
        const all = ['tp1', 'tp2', 'tp3', 'tp4'].flatMap((tp) => [`${tp}.meter_dc`, `${tp}.scope.sine`, `${tp}.scope.square`]).join(',');
        for (const verdict of ['not_enough', 'right', 'wrong']) bases.push({ ...b.start, seen_1: all, seen_2: all, seen_3: all, verdict });
      }
      let count = 0;
      for (const base of bases) {
        for (const v of combos(b.controls, base)) {
          const m = b.model(v);
          assertShape(b.lesson, m, `L${n} ${JSON.stringify(v)}`);
          count++;
        }
      }
      assert.ok(count > 100, `${count} combinations`);
    });

    it(`L${n}: every state caption's numbers are on the screen whenever that state is returned`, () => {
      const ALTS: Record<string, Record<string, string[][]>> = {
        '05': { e05_cable_through: [['0 Ω', 'BEEP']] },
        '06': { e06_size_good: [['1 V', '0.5 V']] },
        '07': {
          e07_tp2: [['200 mV', '141.4 mV']],
          e07_tp3_ok: [['400 mV', '282.8 mV']],
          e07_tp4_ok: [['400 mV', '282.8 mV']],
          e07_tp3_high: [['800 mV', '565.7 mV']],
          e07_tp4_high: [['800 mV', '565.7 mV']],
        },
      };
      // Comparisons with another setting (checked at that setting in the spec tests below).
      const EXEMPT: Record<string, Record<string, string[]>> = {
        '05': { e05_v_source: ['−5 V'], e05_beep_over_range: ['500 Ω'], e05_cable_through: ['0 Ω'] },
        '06': { e06_load_50: ['2 V', '707.1 mV'] },
        '07': {},
      };
      const seenStates = new Set<string>();
      const bases: Values[] = [b.start];
      if (n === '07') {
        const all = ['tp1', 'tp2', 'tp3', 'tp4'].map((tp) => `${tp}.scope.square`).join(',');
        for (const verdict of ['not_enough', 'right', 'wrong']) bases.push({ ...b.start, seen_1: all, seen_2: all, seen_3: all, verdict });
      }
      for (const base of bases) {
        for (const v of combos(b.controls, base)) {
          const m = b.model(v);
          for (const s of m.states) {
            seenStates.add(s);
            assertQuotedShown(m, caption(b.lesson, s), `L${n} ${s} at ${JSON.stringify(v)}`, ALTS[n]![s] ?? [], EXEMPT[n]![s] ?? []);
          }
        }
      }
      const never = [...stateIds(b.lesson)].filter((s) => !seenStates.has(s));
      const allowed: string[] = [];
      assert.deepEqual(never, allowed, 'states no combination returns');
    });

    it(`L${n}: a refused setup is refused first, and every numeric readout is NO_READING`, () => {
      const refusalStates = new Set(
        b.lesson.interaction.states.filter((s: AnyRec) => s.alert && /^Refused/.test(s.alert)).map((s: AnyRec) => s.id),
      );
      if (n === '05') refusalStates.add('e05_jack_mismatch'); // header REFUSALS rule 4
      let refusedCount = 0;
      for (const v of combos(b.controls, b.start)) {
        const m = b.model(v);
        const first = m.states[0];
        assert.equal(!!m.refused, refusalStates.has(first), `L${n} refused flag at ${JSON.stringify(v)} (${first})`);
        for (const s of m.states.slice(1)) assert.ok(!refusalStates.has(s), `L${n}: refusal ${s} not first`);
        if (!m.refused) continue;
        refusedCount++;
        for (const item of m.bezel) assert.ok(item.v === NO || unitNumbers(item.v).length === 0, `L${n} refused shows ${item.k} ${item.v}`);
      }
      if (n !== '07') assert.ok(refusedCount > 0);
    });
  }
});

/* ── reachability and the guided walk ─────────────────────────────────── */

describe('BENCH-B: proofs and targets are reachable from START with the locks applied', () => {
  for (const n of ['05', '06']) {
    it(`L${n}: every task proof state and walkthrough target`, () => {
      const b = BENCHES[n]!;
      const all = [...reachable(b).values()];
      const states = new Set(all.flatMap((v) => b.model(v).states));
      for (const t of b.lesson.task) for (const p of t.proof) assert.ok(states.has(p), `${t.id}: ${p} not reachable`);
      for (const w of b.lesson.walkthrough) {
        assert.ok(all.some((v) => String(v[w.target.control]) === w.target.value), `${w.id}: target not reachable`);
      }
    });
  }

  it('L07: each job’s proof by a path of allowed changes (the readings ride in the settings)', () => {
    const b = BENCHES['07']!;
    const walk = (steps: [string, string][]) => {
      let v = b.start;
      const seen = new Set<string>();
      for (const [id, x] of steps) {
        v = change(b, v, id, x);
        for (const s of b.model(v).states) seen.add(s);
      }
      return { v, seen };
    };
    const j1 = walk([['tool', 'scope'], ['test_point', 'tp3'], ['test_point', 'tp4'], ['found', 'output']]);
    assert.ok(j1.seen.has('e07_tp4_open') && j1.seen.has('e07_found_right'));
    const j2 = walk([['job', '2'], ['tool', 'scope'], ['test_point', 'tp4'], ['found', 'no_fault']]);
    assert.ok(j2.seen.has('e07_no_fault_right'));
    const j3 = walk([['job', '3'], ['tool', 'scope'], ['test_point', 'tp2'], ['test_point', 'tp3'], ['found', 'gain_stage']]);
    assert.ok(j3.seen.has('e07_tp3_high') && j3.seen.has('e07_found_right'));
    for (const t of b.lesson.task) for (const p of t.proof) assert.ok([j1, j2, j3].some((j) => j.seen.has(p)), `${t.id}: ${p}`);
  });

  for (const [n, b] of Object.entries(BENCHES)) {
    it(`L${n}: the walkthrough in order: each target allowed, its state is the step's, and every NOTICE number is on the screen`, () => {
      let v = b.start;
      for (const w of b.lesson.walkthrough) {
        const before = b.model(v);
        v = change(b, v, w.target.control, w.target.value);
        const m = b.model(v);
        assert.notDeepEqual({ s: m.states, b: m.bezel }, { s: before.states, b: before.bezel }, `${w.id}: nothing changed`);
        assert.ok(!m.refused || w.id === 'pick_a_dc', `${w.id}: refused`);
        assertQuotedShown(m, w.notice, `L${n} ${w.id}`);
      }
    });
  }
});

/* ── Lesson 5 spec ────────────────────────────────────────────────────── */

describe('BENCH-B Lesson 5: the multimeter and cable testing', () => {
  const S = M5.START_05 as Values;
  const at = (p: Values) => M5.model05({ ...S, ...p });
  const meter = (m: AnyRec) => m.bezel.find((b: AnyRec) => b.k === 'METER').v;

  it('the header READINGS table', () => {
    const rows: [Values, string, string][] = [
      [{ power: 'on', meter: 'v_dc', probes: 'across_source' }, '5 V', 'e05_v_source'],
      [{ power: 'on', meter: 'v_dc', probes: 'across_resistor', parallel: 'out' }, '5 V', 'e05_v_resistor'],
      [{ power: 'on', meter: 'v_dc', probes: 'across_resistor', parallel: 'in' }, '5 V', 'e05_v_resistor'],
      [{ meter: 'v_dc', probes: 'across_source' }, '0 V', 'e05_v_off'],
      [{ meter: 'v_dc', probes: 'across_resistor' }, '0 V', 'e05_v_off'],
      [{ power: 'on', meter: 'v_dc', probes: 'in_series' }, '5 V', 'e05_v_in_series'],
      [{ meter: 'v_dc', probes: 'in_series' }, '0 V', 'e05_v_off'],
      [{ power: 'on', meter: 'a_dc', red_lead: 'a_jack', probes: 'in_series', parallel: 'out' }, '5 mA', 'e05_a_series'],
      [{ power: 'on', meter: 'a_dc', red_lead: 'a_jack', probes: 'in_series', parallel: 'in' }, '10 mA', 'e05_a_series_r2'],
      [{ meter: 'a_dc', red_lead: 'a_jack', probes: 'in_series' }, '0 mA', 'e05_a_off'],
      [{ meter: 'ohm', parallel: 'out' }, '1 kΩ', 'e05_ohm_r1'],
      [{ meter: 'ohm', parallel: 'in' }, '500 Ω', 'e05_ohm_r1_r2'],
      [{ meter: 'ohm', probes: 'in_series' }, 'OL', 'e05_ohm_open_loop'],
      [{ meter: 'beep', probes: 'in_series' }, 'OL', 'e05_ohm_open_loop'],
      [{ meter: 'beep', parallel: 'out' }, 'OL', 'e05_beep_over_range'],
      [{ meter: 'beep', parallel: 'in' }, 'OL', 'e05_beep_over_range'],
      [{ meter: 'ohm', probes: 'across_source' }, NO, 'e05_ohm_source'],
      [{ meter: 'beep', probes: 'across_source' }, NO, 'e05_ohm_source'],
      [{ meter: 'v_dc', probes: 'cable_1_2' }, '0 V', 'e05_cable_wrong_mode'],
      [{ meter: 'a_dc', red_lead: 'a_jack', probes: 'cable_2_2' }, '0 mA', 'e05_cable_wrong_mode'],
      [{}, NO, 'e05_meter_off'],
    ];
    for (const [p, reads, state] of rows) {
      const m = at(p);
      assert.equal(meter(m), reads, JSON.stringify(p));
      assert.equal(m.states[0], state, JSON.stringify(p));
      assert.equal(m.scene.meter.display, reads);
    }
    // the branch currents beside R1 and R2: 5 mA each with R2 in
    const r2 = at({ power: 'on', meter: 'a_dc', red_lead: 'a_jack', probes: 'in_series', parallel: 'in' }).scene.loop.currents;
    assert.deepEqual(r2, { r1: '5 mA', r2: '5 mA' });
  });

  it('−5 V with the leads the other way round (e05_v_source), and BEEP’s range ends below 500 Ω', () => {
    const r = MT.readMeter({ circuit: M5.loopCircuit05({ ...S, power: 'on' }), mode: 'vdc', jack: 'v_ohm', connection: { across: ['ref', 'p'] }, powered: true });
    assert.equal(r.display, '−5 V');
    assert.ok(MT.BEEP_THRESHOLD_OHMS > 0 && MT.BEEP_THRESHOLD_OHMS < 500);
  });

  it('the refusals, in the header’s order', () => {
    for (const meter of ['off', 'v_dc', 'a_dc', 'ohm', 'beep']) {
      for (const probes of ['across_source', 'across_resistor']) {
        const m = at({ power: 'on', red_lead: 'a_jack', probes, meter });
        assert.equal(m.states[0], 'e05_short', `${meter} ${probes}`);
        assert.equal(m.refused, true);
      }
    }
    // POWER OFF: the A JACK across a part on A DC reads 0 mA, its own state (lead ruling 2, pass 2), not refused
    for (const probes of ['across_source', 'across_resistor']) {
      for (const parallel of ['in', 'out']) {
        const m = at({ red_lead: 'a_jack', probes, parallel, meter: 'a_dc' });
        assert.deepEqual(m.states, ['e05_a_across_off'], probes);
        assert.equal(m.refused, undefined);
        assert.equal(m.bezel[0].v, '0 mA');
      }
    }
    assert.equal(at({ red_lead: 'a_jack', probes: 'across_resistor', meter: 'v_dc' }).states[0], 'e05_jack_mismatch');
    for (const meter of ['ohm', 'beep']) {
      for (const probes of ['across_source', 'across_resistor', 'in_series']) {
        assert.equal(at({ power: 'on', meter, probes }).states[0], 'e05_ohm_powered', `${meter} ${probes}`);
      }
      // not refused on a cable: the cable is connected to nothing
      assert.equal(at({ power: 'on', meter, probes: 'cable_1_1', cable: 'b' }).states[0], 'e05_cable_through');
    }
    assert.equal(at({ power: 'on', meter: 'ohm', red_lead: 'a_jack', probes: 'in_series' }).states[0], 'e05_ohm_powered', 'rule 3 before rule 4');
    assert.equal(at({ meter: 'a_dc', probes: 'in_series' }).states[0], 'e05_jack_mismatch');
    assert.equal(at({ meter: 'v_dc', red_lead: 'a_jack', probes: 'in_series' }).states[0], 'e05_jack_mismatch');
    assert.equal(at({ meter: 'ohm', red_lead: 'a_jack', probes: 'cable_1_1' }).states[0], 'e05_jack_mismatch');
  });

  it('circuit changes with POWER ON are locked (the lock, never a refusal state)', () => {
    const on = { ...S, power: 'on' };
    const c = (id: string) => (M5.CONTROLS_05 as AnyRec[]).find((x) => x.id === id);
    assert.equal(lockReason(c('probes'), on), BT.POWER_LOCK_REASON);
    assert.equal(lockReason(c('parallel'), on), BT.POWER_LOCK_REASON);
    assert.equal(lockReason(c('red_lead'), on), undefined, 'red lead free while the meter is across');
    assert.equal(lockReason(c('red_lead'), { ...on, probes: 'in_series' }), BT.POWER_LOCK_REASON);
    for (const id of ['power', 'meter']) assert.equal(lockReason(c(id), { ...on, probes: 'in_series' }), undefined, id);
    // review FX-2 (EX-B-004, D75): CABLE and FLEX change nothing while PROBES is on the loop, so they are locked there
    for (const id of ['cable', 'flex']) assert.equal(lockReason(c(id), { ...on, probes: 'in_series' }), M5.CABLE_LOCK_05, id);
  });

  it('the cable truth table (0 Ω / BEEP or OL at every pair), FLEX changes only cable C pin 3', () => {
    const TABLE: Record<string, string> = { a: '000OO0', b: '000OOO', c: '000OOO', d: '0O0OOO', e: '0OOOO0' };
    const PAIRS = ['cable_1_1', 'cable_2_2', 'cable_3_3', 'cable_1_2', 'cable_1_3', 'cable_2_3'];
    for (const [letter, row] of Object.entries(TABLE)) {
      for (const flex of ['off', 'on']) {
        PAIRS.forEach((probes, i) => {
          let joined = row[i] === '0';
          if (flex === 'on' && letter === 'c' && probes === 'cable_3_3') joined = false;
          const ohm = at({ meter: 'ohm', probes, cable: letter, flex });
          const beep = at({ meter: 'beep', probes, cable: letter, flex });
          assert.equal(meter(ohm), joined ? '0 Ω' : 'OL', `${letter} ${probes} ${flex}`);
          assert.equal(meter(beep), joined ? 'BEEP' : 'OL', `${letter} ${probes} ${flex} beep`);
          const same = probes[6] === probes[8];
          const want = same ? (joined ? 'e05_cable_through' : 'e05_cable_open') : joined ? 'e05_cable_joined' : 'e05_cable_apart';
          assert.ok(ohm.states.includes(want), `${letter} ${probes} ${flex}: ${ohm.states}`);
          assert.equal(ohm.states.includes('e05_cable_flex_drop'), flex === 'on' && letter === 'c' && probes === 'cable_3_3');
        });
      }
    }
    // the cable's fault is never in the drawing's data
    const sc = at({ meter: 'ohm', probes: 'cable_2_3', cable: 'e' }).scene;
    assert.deepEqual(sc.cable, { letter: 'E', flexed: false });
    assert.ok(!JSON.stringify(sc).match(/swap|bridge|intermittent|open_pin/));
  });

  it('the drawing: R2 dashed when OUT, the loop opened IN SERIES, the switch with POWER', () => {
    const out = at({ parallel: 'out', probes: 'in_series' }).scene.loop;
    assert.equal(out.r2Dashed, true);
    assert.ok(!out.circuit.parts.some((p: AnyRec) => p.id === 'r2'));
    assert.equal(out.openedForMeter, true);
    assert.equal(out.circuit.parts.find((p: AnyRec) => p.id === 'gap').kind, 'open');
    assert.equal(out.switchClosed, false);
    assert.deepEqual(out.labels, { v1: '5 V', r1: 'R1 1 kΩ', r2: 'R2 1 kΩ' });
    assert.equal(at({ power: 'on' }).scene.loop.switchClosed, true);
  });
});

/* ── Lesson 6 spec ────────────────────────────────────────────────────── */

describe('BENCH-B Lesson 6: the oscilloscope and signal generator', () => {
  const S = M6.START_06 as Values;
  const at = (p: Values) => M6.model06({ ...S, ...p });
  const r = (m: AnyRec) => Object.fromEntries(m.bezel.map((b: AnyRec) => [b.k, b.v]));

  it('the header NUMBERS', () => {
    assert.deepEqual(r(at({})), { 'PK-PK': '2 V', RMS: '707.1 mV', PERIOD: '1 ms', FREQ: '1 kHz' });
    const l50 = at({ load: 'ohm_50', volts_div: '1_v' });
    assert.deepEqual(r(l50), { 'PK-PK': '1 V', RMS: '353.6 mV', PERIOD: '1 ms', FREQ: '1 kHz' });
    assert.equal(l50.scene.screen.peak, '500 mV');
    assert.equal(l50.states[0], 'e06_load_50');
    // the e06_load_50 comparison: 2 V and 707.1 mV with LOAD OPEN at the same settings
    assert.deepEqual([r(at({ volts_div: '1_v' }))['PK-PK'], r(at({ volts_div: '1_v' })).RMS], ['2 V', '707.1 mV']);
    const off50 = at({ load: 'ohm_50', offset: 'plus_2v', volts_div: '1_v' });
    assert.equal(off50.scene.screen.mid, '+1 V');
    assert.equal(off50.states[0], 'e06_load_50_offset');
    assert.equal(r(at({ probe: 'x10_set_x1' }))['PK-PK'], '200 mV');
    assert.equal(r(at({ probe: 'x1_set_x10' }))['PK-PK'], '20 V');
    const up = at({ offset: 'plus_2v', volts_div: '1_v' }).scene.screen;
    assert.deepEqual([up.min, up.mid, up.max], ['+1 V', '+2 V', '+3 V']);
    const ac = at({ offset: 'plus_2v', coupling: 'ac', volts_div: '1_v' }).scene.screen;
    assert.deepEqual([ac.min, ac.mid, ac.max], ['−1 V', '0 V', '+1 V']);
    for (const [td, cycles, state] of [['1_ms', 10, 'e06_cycles_10'], ['0_5_ms', 5, 'e06_cycles_5'], ['0_2_ms', 2, 'e06_cycles_2'], ['0_1_ms', 1, 'e06_cycles_1']] as const) {
      const m = at({ time_div: td });
      assert.equal(m.scene.screen.divisions.cycles, cycles);
      assert.ok(m.states.includes(state));
      assert.equal(m.scene.screen.divisions.perCycle, 10 / cycles);
    }
    for (const [vd, x] of Object.entries(M6.VOLTS_DIV_V as Record<string, number>)) {
      assert.equal(at({ volts_div: vd }).scene.screen.divisions.tall, Math.round((2 / x) * 1e9) / 1e9, vd);
    }
  });

  it('the walkthrough’s pictures: 2 divisions tall at 1 V, up 2 divisions with the offset, a fifth of a division when mismatched', () => {
    const one = at({ time_div: '0_2_ms', volts_div: '1_v' }).scene.screen.divisions;
    assert.deepEqual([one.tall, one.bottom, one.top], [2, -1, 1]);
    assert.equal(at({ offset: 'plus_2v', volts_div: '1_v' }).scene.screen.divisions.center, 2);
    assert.equal(at({ offset: 'plus_2v', coupling: 'ac', volts_div: '1_v', probe: 'x10_set_x1' }).scene.screen.divisions.tall, 0.2);
  });

  it('off screen past 4 divisions; the states the size captions need', () => {
    const big = at({ volts_div: '0_2_v' });
    assert.equal(big.states[0], 'e06_off_screen');
    assert.equal(big.scene.screen.offScreen, true);
    assert.ok(at({}).states.includes('e06_size_small'));
    assert.ok(at({ volts_div: '1_v' }).states.includes('e06_size_good'));
    assert.ok(at({ volts_div: '0_5_v' }).states.includes('e06_size_good'));
    assert.equal(at({ volts_div: '0_5_v' }).scene.screen.divisions.tall, 4);
  });

  it('CLIP on OUTPUT: refused, no trace, NO_READING, every other control locked until CLIP is back', () => {
    const m = at({ clip: 'output' });
    assert.deepEqual(m.states, ['e06_clip_refused']);
    assert.equal(m.refused, true);
    for (const b of m.bezel) assert.equal(b.v, NO);
    assert.deepEqual([m.scene.screen.xDiv.length, m.scene.screen.yDiv.length], [0, 0]);
    for (const c of M6.CONTROLS_06 as AnyRec[]) {
      const why = lockReason(c, { ...S, clip: 'output' });
      if (c.id === 'clip') assert.equal(why, undefined);
      else assert.match(String(why), /CLIP is on OUTPUT/);
      assert.equal(lockReason(c, S), undefined, `${c.id} free on REFERENCE`);
    }
  });

  it('the trace stands still at the wave’s middle and spans the screen', () => {
    const sc = at({ offset: 'plus_2v', volts_div: '1_v', time_div: '0_2_ms' }).scene.screen;
    assert.equal(sc.xDiv.length, M6.TRACE_POINTS_06);
    assert.ok(Math.abs(sc.yDiv[0] - 2) < 1e-6, 'starts at the middle (+2 V = 2 divisions)');
    assert.ok(sc.yDiv[1] > sc.yDiv[0], 'rising');
    assert.ok(Math.max(...sc.yDiv) <= 3 + 1e-9 && Math.min(...sc.yDiv) >= 1 - 1e-9);
  });
});

/* ── Lesson 7 spec ────────────────────────────────────────────────────── */

describe('BENCH-B Lesson 7: signal tracing', () => {
  const b = BENCHES['07']!;
  const S = M7.START_07 as Values;
  const r = (m: AnyRec) => Object.fromEntries(m.bezel.map((x: AnyRec) => [x.k, x.v]));

  it('the LEVELS TABLE, every job × test point × tool × wave', () => {
    const DC = { tp1: '0 V', tp2: '0 V', tp3: '4.5 V', tp4: '0 V' } as Record<string, string>;
    const HEALTHY: Record<string, Record<string, [string, string]>> = {
      sine: { tp1: ['707.1 mV', '1 V'], tp2: ['141.4 mV', '200 mV'], tp3: ['282.8 mV', '400 mV'], tp4: ['282.8 mV', '400 mV'] },
      square: { tp1: ['1 V', '1 V'], tp2: ['200 mV', '200 mV'], tp3: ['400 mV', '400 mV'], tp4: ['400 mV', '400 mV'] },
    };
    const HIGH: Record<string, [string, string]> = { sine: ['565.7 mV', '800 mV'], square: ['800 mV', '800 mV'] };
    for (const job of ['1', '2', '3']) {
      for (const tp of ['tp1', 'tp2', 'tp3', 'tp4']) {
        for (const wave of ['sine', 'square']) {
          const met = r(M7.model07({ ...S, job, test_point: tp, wave, tool: 'meter_dc' }));
          assert.equal(met.DC, DC[tp], `${job} ${tp} DC`);
          let want = HEALTHY[wave]![tp]!;
          if (job === '1' && tp === 'tp4') want = ['0 V', '0 V'];
          if (job === '3' && (tp === 'tp3' || tp === 'tp4')) want = HIGH[wave]!;
          const sc = r(M7.model07({ ...S, job, test_point: tp, wave, tool: 'scope' }));
          assert.deepEqual([sc.RMS, sc.PEAK], want, `${job} ${tp} ${wave}`);
        }
      }
    }
  });

  it('gains in dB: attenuator −13.98, gain stage +6.02 (JOB 3: +12.04), output stage 0', () => {
    // review FX-2 (EX-B-012): the gain shows once the test point before has been read on the scope with this wave
    const prev: Record<string, string> = { tp2: 'tp1', tp3: 'tp2', tp4: 'tp3' };
    const g = (job: string, tp: string) =>
      M7.model07({ ...S, job, test_point: tp, tool: 'scope', [`seen_${job}`]: `${prev[tp]}.scope.sine` }).bezel.find((x: AnyRec) => x.kNarrow === 'GAIN').v;
    assert.equal(M7.model07({ ...S, job: '2', test_point: 'tp2', tool: 'scope' }).bezel.find((x: AnyRec) => x.kNarrow === 'GAIN').v, NO, 'TP1 not read yet');
    assert.equal(g('2', 'tp2'), '−13.98 dB');
    assert.equal(g('2', 'tp3'), '+6.02 dB');
    assert.equal(g('2', 'tp4'), '0.00 dB');
    assert.equal(g('3', 'tp3'), '+12.04 dB');
    assert.equal(g('1', 'tp4'), NO, 'no signal arrives: no gain to show');
    assert.equal(M7.model07({ ...S, tool: 'scope' }).bezel.length, 3, 'TP1 has no stage before it');
  });

  it('the drawing prints the healthy chain’s level for the present wave and the DC level beside each test point', () => {
    const sine = M7.model07(S).scene.testPoints.map((t: AnyRec) => [t.predictRms, t.predictDc]);
    assert.deepEqual(sine, [['707.1 mV', '0 V'], ['141.4 mV', '0 V'], ['282.8 mV', '4.5 V'], ['282.8 mV', '0 V']]);
    const sq = M7.model07({ ...S, job: '3', wave: 'square' }).scene.testPoints.map((t: AnyRec) => t.predictRms);
    assert.deepEqual(sq, ['1 V', '200 mV', '400 mV', '400 mV'], 'the prediction never shows the fault');
    assert.deepEqual(M7.model07(S).scene.generator, { wave: 'sine', freq: '1 kHz', low: '−1 V', high: '+1 V' });
    assert.equal(M7.model07(S).scene.supply, '9 V');
  });

  it('the evidence rule: not enough before the readings, then right or wrong; a re-tap counts; JOB clears FOUND IT', () => {
    let v = b.start;
    v = change(b, v, 'found', 'output');
    assert.equal(M7.model07(v).states[0], 'e07_not_enough', 'a guess before any reading');
    v = change(b, v, 'tool', 'scope');
    v = change(b, v, 'test_point', 'tp4');
    assert.equal(M7.model07(v).states[0], 'e07_not_enough', 'the verdict is fixed at the tap');
    v = change(b, v, 'found', 'output');
    assert.equal(M7.model07(v).states[0], 'e07_not_enough', 'TP1 and TP4 do not bracket a stage');
    v = change(b, v, 'test_point', 'tp3');
    v = change(b, v, 'found', 'attenuator');
    assert.equal(M7.model07(v).states[0], 'e07_found_wrong');
    v = change(b, v, 'found', 'output');
    assert.equal(M7.model07(v).states[0], 'e07_found_right');
    assert.equal(v.verdict, 'right');
    assert.deepEqual(M7.seenTokens(v, '1'), ['tp1.meter_dc', 'tp1.scope.sine', 'tp4.scope.sine', 'tp3.scope.sine']);
    v = change(b, v, 'job', '2');
    assert.deepEqual([v.found, v.verdict], ['none', '']);
    assert.equal(M7.seenTokens(v, '1').length, 4, 'JOB 1 readings kept');
    assert.deepEqual(M7.seenTokens(v, '2'), ['tp3.scope.sine'], 'JOB 2 starts with the reading the probe is on');
    v = change(b, v, 'found', 'no_fault');
    assert.equal(M7.model07(v).states[0], 'e07_not_enough');
    v = change(b, v, 'test_point', 'tp1');
    v = change(b, v, 'test_point', 'tp4');
    v = change(b, v, 'found', 'no_fault');
    assert.equal(M7.model07(v).states[0], 'e07_no_fault_right');
    v = change(b, v, 'found', 'gain_stage');
    assert.equal(M7.model07(v).states[0], 'e07_found_wrong');
    // METER DC readings are recorded but prove nothing
    let m = change(b, { ...b.start, job: '3' }, 'job', '3');
    for (const tp of ['tp2', 'tp3']) m = change(b, m, 'test_point', tp);
    m = change(b, m, 'found', 'gain_stage');
    assert.equal(M7.model07(m).states[0], 'e07_not_enough');
    assert.deepEqual(M7.CARRIED_07, ['seen_1', 'seen_2', 'seen_3', 'verdict']);
  });

  it('the record keeps every reading of the job, with its prediction', () => {
    let v = b.start;
    for (const [id, x] of [['tool', 'scope'], ['wave', 'square'], ['test_point', 'tp3'], ['test_point', 'tp4']] as [string, string][]) v = change(b, v, id, x);
    const rec = M7.model07(v).scene.record;
    assert.deepEqual(
      rec.map((x: AnyRec) => [x.tp, x.tool, x.wave ?? '', x.prediction, x.reading, x.matches]),
      [
        ['TP1', 'METER DC', '', '0 V', '0 V', true],
        ['TP1', 'SCOPE', 'SINE', '707.1 mV', '707.1 mV', true],
        ['TP1', 'SCOPE', 'SQUARE', '1 V', '1 V', true],
        ['TP3', 'SCOPE', 'SQUARE', '400 mV', '400 mV', true],
        ['TP4', 'SCOPE', 'SQUARE', '400 mV', '0 V', false],
      ],
    );
  });

  it('the scope screen: AC coupled, the healthy wave 2 or 1.6 divisions tall, JOB 3 at TP3 clear of the frame', () => {
    // review FX-2 (EX-B-013): twice the healthy peak stays under 4 divisions, so a gain of 4 never looks clipped
    const tall: Record<string, number> = { tp1: 2, tp2: 2, tp3: 1.6, tp4: 1.6 };
    for (const tp of ['tp1', 'tp2', 'tp3', 'tp4']) {
      const sc = M7.model07({ ...S, job: '2', tool: 'scope', test_point: tp, wave: 'square' }).scene.scope;
      assert.equal(sc.coupling, 'AC');
      assert.ok(Math.abs(sc.divisionsTall - tall[tp]!) < 1e-9, tp);
    }
    const hi = M7.model07({ ...S, job: '3', tool: 'scope', test_point: 'tp3', wave: 'square' }).scene.scope;
    assert.ok(Math.abs(hi.divisionsTall - 3.2) < 1e-9);
    assert.ok(Math.max(...hi.yDiv.map(Math.abs)) < 4 - 1e-9);
    assert.deepEqual([hi.low, hi.high], ['−800 mV', '+800 mV']);
  });
});
