/**
 * Electronics Workbench lab — bench models of group C2: Lesson 11 (passive
 * filters, benches/lesson11Model.ts) and Lesson 12 (diodes, LEDs and
 * rectifiers, benches/lesson12Model.ts).
 *
 * Pins, per lesson: the bench wiring (benchProblems); every combination of
 * key options (and FREQ at its ends, its cutoff stops and three values in
 * between) gives true lesson states, 2 to 5 readouts, a summary and no
 * NaN / Infinity / undefined / null; the refusal (Lesson 12, RESISTOR NONE)
 * comes first with every readout NO_READING; every task proof and walkthrough
 * target is reachable from START through the locks the page applies; the
 * walkthrough walked IN ORDER (KEEP lines and power-off moments from the
 * lesson header) shows every number its NOTICE quotes; every number a state
 * caption or a task line quotes is on the display whenever that state shows;
 * the header's spec numbers at the settings it names.
 *
 * "On the display" = a readout value, a label in the scene (axis tick labels
 * excluded) or a line of the lesson's KEY strip. A number right after a
 * control's label ("LINE 60 Hz", "R 10 kΩ") names a setting, not a reading,
 * and is not looked up; nor is "about N" or "Lesson N". Conditional clauses
 * are checked only when their condition is the present setting: "120 Hz from
 * 60 Hz" / "60 Hz at LINE 60 Hz" (LINE), "With R … and C …, …" (R and C).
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
const { LESSON_11 } = await import(`${EW}data/lesson11.ts`);
const { LESSON_12 } = await import(`${EW}data/lesson12.ts`);
const M11 = await import(`${EW}benches/lesson11Model.ts`);
const M12 = await import(`${EW}benches/lesson12Model.ts`);
const FMT = await import(`${EW}engine/fmt.ts`);
const D = await import(`${EW}engine/diode.ts`);
const FI = await import(`${EW}engine/filter.ts`);

type AnyRec = Record<string, any>;
type Values = Record<string, string | number>;
type Bench = {
  lesson: AnyRec;
  start: Values;
  controls: readonly AnyRec[];
  model: (v: Values) => AnyRec;
  settle: (v: Values, changed: string) => Values;
  /** slider values the reachability walk tries */
  sliderValues: readonly number[];
  /** KEEP lines of the header, by walkthrough step id */
  keep: Readonly<Record<string, Values>>;
  /** what the learner does for a step whose target is a page-reported state */
  stateActions: Readonly<Record<string, [string, string]>>;
};

/* ── the page's rules, as BenchLessonPage applies them ─────────────────── */

function lockOf(b: Bench, id: string, v: Values): string | null {
  const c = b.controls.find((x) => x.id === id);
  assert.ok(c, `no control ${id}`);
  if (c.circuit && BT.isPowered(v)) return BT.POWER_LOCK_REASON;
  return c.lockedWhen?.(v) ?? null;
}

/** One control change the page allows (throws when the control is locked). */
function change(b: Bench, v: Values, id: string, value: string | number): Values {
  const why = lockOf(b, id, v);
  if (why) throw new Error(`${id} → ${value} is locked: ${why}`);
  return b.settle({ ...v, [id]: value }, id);
}

const keyOf = (v: Values) => JSON.stringify(Object.keys(v).sort().map((k) => [k, v[k]]));

/** Every setting reachable from START through allowed changes. */
function reachable(b: Bench): Values[] {
  const seen = new Map<string, Values>([[keyOf(b.start), b.start]]);
  const queue: Values[] = [b.start];
  while (queue.length) {
    const v = queue.shift()!;
    for (const c of b.controls) {
      if (lockOf(b, c.id, v)) continue;
      const values = c.kind === 'slider' ? b.sliderValues : c.options.map((o: AnyRec) => o.id);
      for (const x of values) {
        const n = b.settle({ ...v, [c.id]: x }, c.id);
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

/* ── what is on the display, and the numbers a text quotes ─────────────── */

function displayStrings(lesson: AnyRec, m: AnyRec): string[] {
  const out: string[] = [...m.bezel.map((b: AnyRec) => b.v), ...lesson.figure.key];
  const walk = (x: unknown, key?: string): void => {
    if (key === 'ticks') return;
    if (typeof x === 'string') out.push(x);
    else if (Array.isArray(x)) {
      if (x.length && typeof x[0] === 'number') return;
      x.forEach((y) => walk(y));
    } else if (x && typeof x === 'object') for (const [k, y] of Object.entries(x)) walk(y, k);
  };
  walk(m.scene);
  return out;
}

/** Is `token` in `h` as a whole number (not the tail or head of a longer one)? */
function appears(token: string, h: string): boolean {
  for (let i = h.indexOf(token); i >= 0; i = h.indexOf(token, i + 1)) {
    const before = i > 0 ? h[i - 1]! : ' ';
    const after = h[i + token.length] ?? ' ';
    if (!/[\d.−+]/.test(before) && !/\d/.test(after)) return true;
  }
  return false;
}

const NUMBER_RE = /[−+]?\d+(?:\.\d+)?(?:\s?(?:kHz|Hz|dB|mA|mW|kΩ|Ω|mV|V|°|nF|µF|ms|W)(?![A-Za-z]))?/g;

function tokens(text: string, controlLabels: readonly string[]): string[] {
  const out: string[] = [];
  const skip = new RegExp(`(?:\\bLesson|\\babout|(?:^|[^A-Za-z-])(?:${controlLabels.map((l) => l.replace(/[^A-Z ]/g, '')).join('|')}))\\s$`);
  for (const m of text.matchAll(NUMBER_RE)) {
    const before = text.slice(0, m.index);
    if (skip.test(before)) continue;
    out.push(m[0]);
  }
  return out;
}

/** The numbers `text` quotes that the display does not show now (conditional clauses as in the file header). */
function missingNumbers(text: string, lesson: AnyRec, m: AnyRec): string[] {
  const hay = displayStrings(lesson, m);
  const labels = lesson.interaction.controls.map((c: AnyRec) => c.label);
  const missing: string[] = [];
  for (const sentence of text.split(/(?<=\.)\s+/)) {
    const w = /^With R (\S+ k?Ω) and C (\S+ [nµ]F)\b/.exec(sentence);
    if (w && (w[1] !== m.scene.circuit?.resistorLabel || w[2] !== m.scene.circuit?.capacitorLabel)) continue;
    for (const clause of sentence.split(/[,:;]\s+/)) {
      let body = clause;
      const cond = /^(.*?)\s(?:at LINE|from)\s(\d+ Hz)\.?$/.exec(clause);
      if (cond) {
        if (cond[2] !== m.scene.rectifier?.lineLabel) continue;
        body = cond[1]!;
      }
      for (const t of tokens(body, labels)) if (!hay.some((h) => appears(t, h))) missing.push(t);
    }
  }
  return missing;
}

const BAD_TEXT = /NaN|Infinity|undefined|null/;

function allFinite(x: unknown, path: string): void {
  if (typeof x === 'number') assert.ok(Number.isFinite(x), `${path} = ${x}`);
  else if (Array.isArray(x)) x.forEach((y, i) => allFinite(y, `${path}[${i}]`));
  else if (x && typeof x === 'object') for (const [k, y] of Object.entries(x)) allFinite(y, `${path}.${k}`);
}

/** Every combination of key options × the slider values given. */
function combos(b: Bench, sliderValues: (v: Values) => readonly number[]): Values[] {
  let all: Values[] = [{}];
  for (const c of b.controls) {
    if (c.kind === 'slider') continue;
    all = all.flatMap((v) => c.options.map((o: AnyRec) => ({ ...v, [c.id]: o.id })));
  }
  const slider = b.controls.find((c) => c.kind === 'slider');
  if (!slider) return all;
  return all.flatMap((v) => sliderValues(v).map((x) => ({ ...v, [slider.id]: x })));
}

/* ── the shared checks ──────────────────────────────────────────────────── */

function sharedChecks(b: Bench, comboSliders: (v: Values) => readonly number[], anchors: readonly string[]) {
  const L = b.lesson;
  const stateIds = new Set(L.interaction.states.map((s: AnyRec) => s.id));
  const caption = (id: string) => L.interaction.states.find((s: AnyRec) => s.id === id).caption as string;
  const reach = reachable(b);

  it('benchProblems: the dock and the start values match the lesson data', () => {
    const problems = BT.benchProblems({
      lesson: L,
      start: b.start,
      controls: b.controls,
      view: () => {
        throw 0;
      },
      keyCells: L.figure.key.map(() => ({ swatch: null })),
    });
    assert.deepEqual(problems, []);
  });

  it('every combination of settings: true lesson states, 2 to 5 readouts, a summary, no NaN', () => {
    const all = combos(b, comboSliders);
    assert.ok(all.length > 10);
    for (const v of all) {
      const m = b.model(v);
      const tag = JSON.stringify(v);
      assert.ok(m.states.length >= 1 && m.states.length <= 3, `${tag}: ${m.states.length} states`);
      for (const id of m.states) assert.ok(stateIds.has(id), `${tag}: unknown state ${id}`);
      assert.ok(m.bezel.length >= 2 && m.bezel.length <= 5, `${tag}: ${m.bezel.length} readouts`);
      for (const r of m.bezel) {
        assert.ok(r.k && r.k === r.k.toUpperCase(), `${tag}: readout key ${r.k}`);
        assert.ok(!BAD_TEXT.test(r.v) && !BAD_TEXT.test(r.vA11y ?? ''), `${tag}: ${r.k} = ${r.v} / ${r.vA11y}`);
      }
      assert.ok(m.summary.trim().length > 20, `${tag}: summary`);
      assert.ok(!BAD_TEXT.test(m.summary), `${tag}: ${m.summary}`);
      assert.ok(!/[—–→]/.test(m.summary), `${tag}: a dash or an arrow in the summary`);
      assert.equal(m.keyHere.length, L.figure.key.length, `${tag}: keyHere`);
      allFinite(m.scene, `${tag} scene`);
      if (m.refused) assert.ok(L.interaction.states.find((s: AnyRec) => s.id === m.states[0]).alert, `${tag}: a refusal's first state carries its alert`);
    }
  });

  it('every state a reachable setting returns: each number its caption quotes is on the display', () => {
    for (const v of reach) {
      const m = b.model(v);
      for (const id of m.states) {
        assert.deepEqual(missingNumbers(caption(id), L, m), [], `${id} at ${JSON.stringify(v)}`);
      }
    }
  });

  it('the task: 2 to 4 lines; each proof state is reachable, is not shown at START, and every number the line quotes shows with it', () => {
    assert.ok(L.task.length >= 2 && L.task.length <= 4);
    const startStates = b.model(b.start).states;
    for (const t of L.task) {
      for (const id of t.proof) {
        assert.ok(!startStates.includes(id), `${t.id}: ${id} shows at START`);
        const where = reach.filter((v) => b.model(v).states.includes(id));
        assert.ok(where.length > 0, `${t.id}: ${id} is not reachable`);
        for (const v of where) assert.deepEqual(missingNumbers(t.text, L, b.model(v)), [], `${t.id} at ${JSON.stringify(v)}`);
      }
    }
  });

  it('every walkthrough target is reachable from START', () => {
    for (const s of L.walkthrough) {
      const { control, value } = s.target;
      const hit = reach.some((v) => (control === 'state' ? b.model(v).states[0] === value : String(v[control]) === value));
      assert.ok(hit, `${s.id}: ${control} = ${value} is not reachable`);
    }
  });

  it('the walkthrough IN ORDER from START (KEEP lines applied through the locks): each NOTICE’s numbers are on the display', () => {
    let v: Values = { ...b.start };
    for (const s of L.walkthrough) {
      const keep = b.keep[s.id] ?? {};
      // POWER OFF first (it unlocks the circuit), POWER ON last.
      const order = Object.keys(keep).sort((a, z) => (a === 'power' && keep[a] === 'off' ? -1 : z === 'power' && keep[z] === 'off' ? 1 : a === 'power' ? 1 : z === 'power' ? -1 : 0));
      for (const id of order) if (v[id] !== keep[id]) v = change(b, v, id, keep[id]!);
      const { control, value } = s.target;
      const holds = (x: Values) => (control === 'state' ? b.model(x).states[0] === value : String(x[control]) === value);
      assert.ok(!holds(v), `${s.id}: the target holds before the step`);
      if (control === 'state') {
        const [id, x] = b.stateActions[s.id]!;
        v = change(b, v, id, x);
      } else {
        const c = b.controls.find((k) => k.id === control);
        v = change(b, v, control, c.kind === 'slider' ? Number(value) : value);
        if (c.kind === 'slider') assert.equal(v[control], Number(value), `${s.id}: the guide's target value is where the slider lands`);
      }
      assert.ok(holds(v), `${s.id}: the target does not hold after the step`);
      const m = b.model(v);
      assert.deepEqual(missingNumbers(s.notice, L, m), [], `${s.id}: NOTICE numbers at ${JSON.stringify(v)}`);
    }
  });

  it('ANCHORS: every panel the tour and the walkthrough point at', () => {
    const controlIds = new Set(L.interaction.controls.map((c: AnyRec) => c.id));
    const nn = String(L.num).padStart(2, '0');
    const locals = new Set<string>();
    for (const a of [...L.tour, ...L.walkthrough].flatMap((x: AnyRec) => (typeof x.anchor === 'string' ? [x.anchor] : x.anchor))) {
      const local = a.replace(`ew.${nn}.`, '');
      if (!controlIds.has(local) && !['readouts', 'key', 'task', 'checks'].includes(local)) locals.add(local);
    }
    assert.deepEqual([...anchors].sort(), [...locals].sort());
  });
}

/* ══ Lesson 11 ═════════════════════════════════════════════════════════ */

const B11: Bench = {
  lesson: LESSON_11,
  start: M11.START_11,
  controls: M11.CONTROLS_11,
  model: M11.model11,
  settle: M11.settle11,
  sliderValues: [20, 63.25, 100, 159.2, 632.5, 1000, 1592, 1700, 1751, 3000, 6325, 10_000, 15_920, 20_000],
  keep: {
    freq_cutoff: { type: 'high_pass', r: 'r1k', c: 'c100n', load: 'open' },
    type_low_pass: { freq: 1592, r: 'r1k', c: 'c100n', load: 'open' },
    view_waves: { type: 'low_pass', freq: 1592, r: 'r1k', c: 'c100n', load: 'open' },
    freq_20k: { type: 'low_pass', r: 'r1k', c: 'c100n', load: 'open' },
    freq_20: { type: 'low_pass', r: 'r1k', c: 'c100n', load: 'open' },
    load_10k: { type: 'low_pass', r: 'r1k', c: 'c100n', freq: 20 },
  },
  stateActions: {},
};

/** All the cutoff stops (every R / C / LOAD), so each combination also meets the others' cutoffs. */
const ALL_STOPS = (() => {
  const out = new Set<number>();
  for (const r of ['r1k', 'r10k']) for (const c of ['c10n', 'c100n']) for (const load of ['open', 'r10k']) out.add(M11.cutoffStop({ ...M11.START_11, r, c, load }));
  return [...out];
})();

describe('Lesson 11 bench model (passive filters)', () => {
  sharedChecks(B11, () => [20, 20_000, ...ALL_STOPS, 63.25, 632.5, 6325], M11.ANCHORS_11);

  const at = (over: Values) => M11.model11({ ...M11.START_11, ...over });
  const read = (over: Values) => Object.fromEntries(at(over).bezel.map((b: AnyRec) => [b.k, b.v]));

  it('header numbers, R 1 kΩ + C 100 nF, LOAD OPEN', () => {
    assert.equal(read({}).CUTOFF, '1.592 kHz');
    assert.deepEqual(read({ type: 'low_pass', freq: 1592 }), { CUTOFF: '1.592 kHz', LEVEL: '−3.01 dB', PHASE: '−45.0°' });
    assert.deepEqual(read({ type: 'high_pass', freq: 1592 }), { CUTOFF: '1.592 kHz', LEVEL: '−3.01 dB', PHASE: '+45.0°' });
    assert.equal(at({ type: 'low_pass', freq: 1592 }).scene.graph.cutoff.ratioLabel, '0.7071');
    assert.deepEqual(read({ type: 'low_pass', freq: 20 }), { CUTOFF: '1.592 kHz', LEVEL: '0.00 dB', PHASE: '−0.7°' });
    assert.equal(read({ type: 'low_pass', freq: 10_000 }).LEVEL, '−16.07 dB');
    assert.deepEqual(read({ type: 'low_pass', freq: 20_000 }), { CUTOFF: '1.592 kHz', LEVEL: '−22.01 dB', PHASE: '−85.5°' });
    assert.equal(read({ type: 'high_pass', freq: 20 }).LEVEL, '−38.02 dB');
    assert.deepEqual(read({ type: 'high_pass', freq: 20_000 }), { CUTOFF: '1.592 kHz', LEVEL: '−0.03 dB', PHASE: '+4.5°' });
    // "1591.55 Hz in the details card only": the engine's unrounded cutoff
    const r = FI.response('low_pass', 1000, 100e-9, [1000]);
    assert.ok(Math.abs(r.cutoffHz - 1591.549) < 0.001);
  });

  it('header numbers, LOAD 10 kΩ', () => {
    const lp = at({ type: 'low_pass', load: 'r10k', freq: 20 });
    assert.equal(lp.scene.graph.passband.gainLabel, '0.9091');
    assert.equal(lp.scene.graph.passband.dbLabel, '−0.83 dB');
    assert.deepEqual(read({ type: 'low_pass', load: 'r10k', freq: 20 }), { CUTOFF: '1.751 kHz', LEVEL: '−0.83 dB', PHASE: '−0.7°' });
    assert.deepEqual(read({ type: 'low_pass', load: 'r10k', freq: 1751 }), { CUTOFF: '1.751 kHz', LEVEL: '−3.84 dB', PHASE: '−45.0°' });
    assert.equal(lp.scene.graph.dashed.label, '−3.84 dB');
    assert.equal(lp.scene.graph.cutoff.freqLabel, '1.751 kHz');
    assert.equal(read({ type: 'high_pass', load: 'r10k' }).CUTOFF, '1.751 kHz');
    assert.equal(read({ type: 'high_pass', load: 'r10k', freq: 20_000 }).LEVEL, '−0.03 dB');
  });

  it('header numbers, other parts with LOAD OPEN', () => {
    assert.equal(read({ r: 'r10k', c: 'c100n' }).CUTOFF, '159.2 Hz');
    assert.equal(read({ r: 'r1k', c: 'c10n' }).CUTOFF, '15.92 kHz');
    assert.equal(read({ r: 'r10k', c: 'c10n' }).CUTOFF, '1.592 kHz');
  });

  it('the quick checks’ numbers are what the bench prints', () => {
    // q1: the low-pass at its cutoff, no load
    const q1 = at({ type: 'low_pass', freq: 1592 });
    assert.equal(q1.bezel[1].v, '−3.01 dB');
    assert.equal(q1.scene.graph.cutoff.ratioLabel, '0.7071');
    // q2: the same parts as a high-pass keep the 1.592 kHz cutoff
    assert.equal(read({ type: 'high_pass', freq: 1592 }).CUTOFF, '1.592 kHz');
    // q3: the 10 kΩ input on the low-pass
    const q3 = at({ type: 'low_pass', load: 'r10k' });
    assert.equal(q3.scene.graph.passband.gainLabel, '0.9091');
    assert.equal(q3.scene.graph.passband.dbLabel, '−0.83 dB');
    assert.equal(q3.bezel[0].v, '1.751 kHz');
  });

  it('the FREQ stop sits at the PRESENT cutoff, as CUTOFF prints it, and moves to 1.751 kHz with LOAD 10 kΩ; the ends never snap', () => {
    for (const r of ['r1k', 'r10k']) {
      for (const c of ['c10n', 'c100n']) {
        for (const load of ['open', 'r10k']) {
          const v = { ...M11.START_11, r, c, load };
          const stop = M11.cutoffStop(v);
          assert.equal(FMT.fmtHertz(stop), M11.model11(v).bezel[0].v, `${r} ${c} ${load}`);
          for (const k of [0.96, 1.04]) assert.equal(M11.settle11({ ...v, freq: stop * k }, 'freq').freq, stop, `${r} ${c} ${load} ×${k}`);
          for (const far of [20, 20_000]) assert.equal(M11.settle11({ ...v, freq: far }, 'freq').freq, far);
          assert.equal(M11.settle11({ ...v, freq: stop * 1.04 }, 'type').freq, stop * 1.04, 'only a FREQ change snaps');
        }
      }
    }
    assert.equal(M11.settle11({ ...M11.START_11, load: 'r10k', freq: 1700 }, 'freq').freq, 1751); // FX4, EX-C-013: 1 % reach
    assert.equal(M11.settle11({ ...M11.START_11, freq: 1700 }, 'freq').freq, 1592);
    // the walkthrough's "show me" sets 1592: it lands on 1592, so the guide's eq rule holds
    assert.equal(M11.settle11({ ...M11.START_11, freq: 1592 }, 'freq').freq, 1592);
  });

  it('no locks (rule E2): every control works at every setting, and every setting has a true state', () => {
    for (const v of combos(B11, () => [20, 20_000, ...ALL_STOPS, 63.25, 632.5, 6325])) {
      for (const c of M11.CONTROLS_11) assert.equal(lockOf(B11, c.id, v), null, `${c.id} at ${JSON.stringify(v)}`);
    }
    // LOAD 10 kΩ on other parts is reachable, with the general loaded state
    assert.deepEqual(at({ r: 'r10k', load: 'r10k' }).states, ['e11_loaded_parts']);
    assert.deepEqual(at({ c: 'c10n', load: 'r10k', type: 'low_pass' }).states, ['e11_loaded_parts']);
  });

  it('states follow the printed FREQ: the numbered captions only at the points they name, the general ones between', () => {
    const st = (over: Values) => at(over).states;
    // low-pass: 20 Hz | between | cutoff | between | 10 kHz and up
    assert.deepEqual(st({ type: 'low_pass', freq: 20 }), ['e11_low_pass_band']);
    assert.deepEqual(st({ type: 'low_pass', freq: 100 }), ['e11_low_pass_below']);
    assert.deepEqual(st({ type: 'low_pass', freq: 1592 }), ['e11_low_pass_cutoff']);
    assert.deepEqual(st({ type: 'low_pass', freq: 3000 }), ['e11_low_pass_above']);
    assert.deepEqual(st({ type: 'low_pass', freq: 9999 }), ['e11_low_pass_above']);
    assert.deepEqual(st({ type: 'low_pass', freq: 9999.7 }), ['e11_low_pass_far'], 'prints 10 kHz');
    assert.deepEqual(st({ type: 'low_pass', freq: 15_000 }), ['e11_low_pass_far']);
    // high-pass: 20 Hz | between | cutoff | between | 20 kHz
    assert.deepEqual(st({ type: 'high_pass', freq: 20 }), ['e11_high_pass_low']);
    assert.deepEqual(st({ type: 'high_pass', freq: 100 }), ['e11_high_pass_below']);
    assert.deepEqual(st({ type: 'high_pass', freq: 1592 }), ['e11_high_pass_cutoff']);
    assert.deepEqual(st({ type: 'high_pass', freq: 15_000 }), ['e11_high_pass_above']);
    assert.deepEqual(st({ type: 'high_pass', freq: 20_000 }), ['e11_high_pass_band']);
    // the same product keeps the numbered states; other parts get the general one, then their own
    assert.deepEqual(st({ type: 'low_pass', freq: 20_000, r: 'r10k', c: 'c10n' }), ['e11_low_pass_far', 'e11_same_product']);
    assert.deepEqual(st({ type: 'low_pass', freq: 20, r: 'r10k' }), ['e11_low_pass_below', 'e11_other_parts']);
    assert.deepEqual(st({ type: 'high_pass', freq: 159.2, r: 'r10k' }), ['e11_other_parts']);
    // the general captions quote no number but the cutoff's own −3.01 dB and ±45.0° (FX4, CG-3-001: the reference is
    // named; with LOAD OPEN, the only load these states show with, those hold for every R and C); the loaded one none
    for (const id of ['e11_low_pass_above', 'e11_low_pass_below', 'e11_high_pass_above', 'e11_high_pass_below', 'e11_loaded_parts']) {
      const s = LESSON_11.interaction.states.find((x: AnyRec) => x.id === id);
      const rest = s.caption.replace(/−3\.01 dB|[−+]45\.0°/g, '');
      assert.ok(!/\d/.test(rest), `${id} quotes a number`);
    }
  });

  it('the scene: curve, cutoff, dot and the two sine traces at their true level and phase', () => {
    for (const over of [{ type: 'low_pass', freq: 3000 }, { type: 'high_pass', freq: 300 }, { type: 'low_pass', load: 'r10k', freq: 1751 }]) {
      const m = at(over);
      const g = m.scene.graph;
      assert.equal(g.curve.length, M11.SWEEP_POINTS);
      assert.equal(g.curve[0].freq, 20);
      assert.equal(g.curve.at(-1).freq, 20_000);
      for (const p of g.curve) assert.ok(p.db <= 1e-9 && p.db >= g.panel.y.min, `curve point ${p.freq} Hz at ${p.db} dB`);
      assert.equal(g.dot.freq, over.freq);
      assert.equal(g.dot.levelLabel, m.bezel[1].v);
      assert.equal(g.dashed.db, g.cutoff.db);
      const tr = m.scene.traces;
      assert.equal(tr.t.length, M11.TRACE_POINTS);
      assert.equal(Math.max(...tr.input), Math.max(...tr.input.map(Math.abs)));
      assert.ok(Math.abs(Math.max(...tr.output.map(Math.abs)) - tr.outPeak) <= 0.01 * tr.outPeak, 'the OUT trace reaches its level');
      assert.ok(Math.abs(Math.max(...tr.input.map(Math.abs)) - 1) <= 0.01);
      // phase: + = OUT runs ahead (its first peak comes earlier than IN's)
      const firstPeak = (y: readonly number[]) => y.indexOf(Math.max(...y.slice(0, Math.floor(y.length / 2))));
      if (tr.phaseDeg > 1) assert.ok(firstPeak(tr.output) < firstPeak(tr.input));
      if (tr.phaseDeg < -1) assert.ok(firstPeak(tr.output) > firstPeak(tr.input));
    }
    assert.equal(at({}).scene.circuit.seriesPart, 'capacitor');
    assert.equal(at({ type: 'low_pass' }).scene.circuit.shuntPart, 'capacitor');
    assert.equal(at({}).scene.circuit.load, null);
    assert.equal(at({ load: 'r10k' }).scene.circuit.load.label, '10 kΩ');
    assert.deepEqual(at({}).keyHere, [true, true, true, true, false, true, true, true, true, false, false, false]);
    assert.equal(at({ load: 'r10k' }).keyHere[4], true);
    assert.deepEqual(at({ view: 'waves', load: 'r10k' }).keyHere, [false, false, false, false, false, false, true, true, true, true, true, true]);
  });

  it('the START state and the slider shape', () => {
    assert.deepEqual(at({}).states, ['e11_high_pass_below']);
    const f = M11.CONTROLS_11.find((c: AnyRec) => c.id === 'freq');
    assert.equal(f.kind, 'slider');
    assert.equal(f.taper, 'log');
    assert.equal(f.min, 20);
    assert.equal(f.max, 20_000);
    assert.ok(M11.CONTROLS_11.every((c: AnyRec) => !c.circuit), 'no POWER key: nothing is a circuit lock');
  });
});

/* ══ Lesson 12 ═════════════════════════════════════════════════════════ */

const B12: Bench = {
  lesson: LESSON_12,
  start: M12.START_12,
  controls: M12.CONTROLS_12,
  model: M12.model12,
  settle: (v) => v,
  sliderValues: [],
  keep: {
    resistor_none: { power: 'off' },
    power_on_led: { view: 'led', led: 'right', resistor: 'r330' },
    view_rectifier: { power: 'on', rectifier: 'half', capacitor: 'out', line: 'hz60' },
    line_50: { power: 'on', view: 'rectifier', rectifier: 'half', capacitor: 'out' },
    rectifier_full: { power: 'off', view: 'rectifier' },
    capacitor_in: { power: 'off', view: 'rectifier', rectifier: 'full' },
    power_on_smoothed: { view: 'rectifier', rectifier: 'full', capacitor: 'in', line: 'hz50' },
  },
  stateActions: { resistor_none: ['resistor', 'none'] },
};

describe('Lesson 12 bench model (diodes, LEDs and rectifiers)', () => {
  sharedChecks(B12, () => [], M12.ANCHORS_12);

  const at = (over: Values) => M12.model12({ ...M12.START_12, ...over });
  const read = (over: Values) => Object.fromEntries(at(over).bezel.map((b: AnyRec) => [b.k, b.v]));

  it('header numbers: the LED', () => {
    assert.deepEqual(read({ power: 'on' }), { I: '9.091 mA', P: '27.27 mW' });
    assert.deepEqual(at({ power: 'on' }).states, ['e12_led_lit']);
    assert.equal(at({ power: 'on' }).scene.led.lit, true);
    assert.equal(read({ power: 'on', led: 'reversed' }).I, '0 mA');
    assert.deepEqual(at({ power: 'on', led: 'reversed' }).states, ['e12_led_reversed']);
    assert.equal(at({ power: 'on', led: 'reversed' }).scene.led.lit, false);
    assert.equal(read({}).I, '0 mA');
    assert.deepEqual(at({}).states, ['e12_off']);
    // the quick check: (5 V − 2 V) ÷ 330 Ω
    const e = D.ledCircuit({ supplyVolts: 5, resistorOhms: 330, reversed: false });
    assert.equal(FMT.fmtAmps(e.amps), '9.091 mA');
  });

  it('header numbers: the rectifier (RATE = LINE half-wave, 2 × LINE full-wave; PEAK from the engine)', () => {
    const rect = (over: Values) => read({ power: 'on', view: 'rectifier', ...over });
    assert.deepEqual(rect({ rectifier: 'half', line: 'hz60' }), { PEAK: FMT.fmtVolts(D.rectifier({ mode: 'half', lineHz: 60, diodes: 'drop' }).peakVolts), RATE: '60 Hz' });
    assert.equal(rect({ rectifier: 'half', line: 'hz50' }).RATE, '50 Hz');
    assert.deepEqual(rect({ rectifier: 'full', line: 'hz60' }), { PEAK: FMT.fmtVolts(D.rectifier({ mode: 'full', lineHz: 60, diodes: 'drop' }).peakVolts), RATE: '120 Hz' });
    assert.equal(rect({ rectifier: 'full', line: 'hz50' }).RATE, '100 Hz');
    // q2: a bridge on 60 Hz, smoothed, repeats at 120 Hz
    assert.equal(rect({ rectifier: 'full', line: 'hz60', capacitor: 'in' }).RATE, '120 Hz');
    // PEAK: one drop below 6 V half-wave, two drops below 6 V full-wave
    const half = D.rectifier({ mode: 'half', lineHz: 60, diodes: 'drop' });
    const full = D.rectifier({ mode: 'full', lineHz: 60, diodes: 'drop' });
    assert.ok(full.peakVolts < half.peakVolts && half.peakVolts < D.RECT_SOURCE_PEAK_V);
    assert.equal(half.dropsInPath, 1);
    assert.equal(full.dropsInPath, 2);
  });

  it('the diode drop’s value is never printed in a readout or the summary', () => {
    const drop = [FMT.fmtVolts(D.RECT_DIODE_DROP_V), FMT.fmtVolts(2 * D.RECT_DIODE_DROP_V), String(D.RECT_DIODE_DROP_V), String(2 * D.RECT_DIODE_DROP_V)];
    for (const v of combos(B12, () => [])) {
      const m = M12.model12(v);
      const texts = [m.summary, ...m.bezel.flatMap((b: AnyRec) => [b.k, b.v, b.vA11y ?? ''])];
      for (const t of texts) for (const d of drop) assert.ok(!appears(d, t), `"${d}" in "${t}" at ${JSON.stringify(v)}`);
    }
  });

  it('RESISTOR NONE: always refused, first, every readout NO_READING, in both views and at both POWER settings', () => {
    for (const view of ['led', 'rectifier']) {
      for (const power of ['off', 'on']) {
        const m = at({ resistor: 'none', view, power });
        assert.equal(m.refused, true);
        assert.equal(m.states[0], 'e12_refused_no_resistor');
        for (const b of m.bezel) assert.equal(b.v, FMT.NO_READING, `${view} ${power} ${b.k}`);
        assert.equal(m.scene.led.resistorLabel, '330 Ω', 'the drawing keeps the 330 Ω resistor');
        assert.equal(m.scene.led.resistorRefused, true);
      }
    }
    // the engine is the one refusing
    assert.equal(D.ledCircuit({ supplyVolts: 5, resistorOhms: null, reversed: false }).reason, 'no_series_resistor');
    // the way back is never locked by the view, only by POWER
    assert.equal(lockOf(B12, 'resistor', { ...M12.START_12, view: 'rectifier', resistor: 'none' }), null);
    assert.match(lockOf(B12, 'resistor', { ...M12.START_12, view: 'rectifier' })!, /Pick VIEW LED first/);
    assert.equal(lockOf(B12, 'resistor', { ...M12.START_12, resistor: 'none', power: 'on' }), BT.POWER_LOCK_REASON);
    assert.equal(at({}).refused, undefined);
  });

  it('locks: part changes need POWER OFF; each view’s own controls', () => {
    const on = { ...M12.START_12, power: 'on' };
    for (const id of ['led', 'resistor']) assert.equal(lockOf(B12, id, on), BT.POWER_LOCK_REASON);
    for (const id of ['rectifier', 'capacitor']) assert.equal(lockOf(B12, id, { ...on, view: 'rectifier' }), BT.POWER_LOCK_REASON);
    for (const id of ['power', 'view']) assert.equal(lockOf(B12, id, on), null);
    assert.equal(lockOf(B12, 'line', { ...on, view: 'rectifier' }), null, 'LINE works with POWER ON');
    for (const id of ['rectifier', 'line', 'capacitor']) assert.match(lockOf(B12, id, M12.START_12)!, /Pick VIEW RECTIFIER first/);
    assert.match(lockOf(B12, 'led', { ...M12.START_12, view: 'rectifier' })!, /Pick VIEW LED first/);
  });

  it('POWER OFF with CAPACITOR IN shows 0 V: a flat trace, PEAK 0 V, no RATE', () => {
    const m = at({ view: 'rectifier', rectifier: 'full', capacitor: 'in' });
    assert.deepEqual(m.states, ['e12_off_rectifier']); // FX4, CG-3-009: the off caption of the view on screen
    assert.equal(m.bezel[0].v, '0 V');
    assert.equal(m.bezel[1].v, FMT.NO_READING);
    for (const k of ['source', 'output', 'smoothed']) assert.ok(m.scene.rectifier.trace[k].every((x: number) => x === 0), k);
  });

  it('the trace: one pulse per cycle half-wave, two per cycle full-wave; the capacitor leaves a smaller ripple full-wave', () => {
    const tr = (over: Values) => at({ power: 'on', view: 'rectifier', ...over }).scene.rectifier;
    const pulses = (y: readonly number[]) => y.reduce((n, x, i) => n + (i > 0 && y[i - 1]! <= 0.5 && x > 0.5 ? 1 : 0), 0);
    for (const [line, hz] of [['hz50', 50], ['hz60', 60]] as const) {
      const half = tr({ rectifier: 'half', line });
      const full = tr({ rectifier: 'full', line });
      const cycles = hz * M12.TRACE_SECONDS;
      assert.ok(Math.abs(pulses(half.trace.output) - cycles) <= 1, `half ${hz}`);
      assert.ok(Math.abs(pulses(full.trace.output) - 2 * cycles) <= 1, `full ${hz}`);
      assert.equal(half.pulseHz, hz);
      assert.equal(full.pulseHz, 2 * hz);
      assert.ok(Math.max(...half.trace.source) <= D.RECT_SOURCE_PEAK_V + 1e-9 && Math.min(...half.trace.source) < -5.9);
      const ripple = (y: readonly number[]) => Math.max(...y) - Math.min(...y);
      const hs = tr({ rectifier: 'half', line, capacitor: 'in' }).trace.smoothed;
      const fs = tr({ rectifier: 'full', line, capacitor: 'in' }).trace.smoothed;
      assert.ok(ripple(hs) > ripple(fs), `half-wave ripple larger at ${hz} Hz`);
      assert.ok(ripple(fs) < 0.15 * Math.max(...fs), 'the full-wave ripple is small');
      assert.ok(Math.min(...fs) > 0);
    }
    assert.equal(tr({}).capacitor, null);
    assert.equal(tr({ capacitor: 'in' }).capacitor.plusTo, 'output_positive');
    assert.equal(tr({ rectifier: 'full' }).diodeCount, 4);
    assert.deepEqual(at({ view: 'rectifier', rectifier: 'full', capacitor: 'in' }).keyHere, [true, false, true, false, true, true, true, true, true, false, true, true, true]);
    assert.deepEqual(at({}).keyHere, [false, true, true, true, false, false, false, false, true, false, false, false, false]);
    assert.equal(at({ power: 'on' }).keyHere[9], true, 'current arrows while the LED is lit');
  });

  it('states: smoothed views list the plain rectifier state second; every lesson state is returned somewhere (no dead learner text)', () => {
    assert.deepEqual(at({ power: 'on', view: 'rectifier', capacitor: 'in' }).states, ['e12_half_wave_smoothed', 'e12_half_wave']);
    assert.deepEqual(at({ power: 'on', view: 'rectifier', rectifier: 'full', capacitor: 'in' }).states, ['e12_full_wave_smoothed', 'e12_full_wave']);
    const seen = new Set(combos(B12, () => []).flatMap((v) => M12.model12(v).states));
    for (const s of LESSON_12.interaction.states) assert.ok(seen.has(s.id), `${s.id} is never returned`);
  });

  it('Lesson 11: every lesson state is returned somewhere (no dead learner text)', () => {
    const seen = new Set(reachable(B11).flatMap((v) => M11.model11(v).states));
    for (const s of LESSON_11.interaction.states) assert.ok(seen.has(s.id), `${s.id} is never returned`);
  });
});
