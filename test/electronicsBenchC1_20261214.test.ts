/**
 * Electronics Workbench lab — bench models for Lessons 8, 9 and 10 (group C1):
 * benches/lesson08Model.ts, lesson09Model.ts, lesson10Model.ts.
 *
 * Pins, for each lesson: the bench wiring to the lesson data (benchProblems);
 * every combination of the dock's options (sliders at min, each stop, max and
 * three values between) gives states the lesson has, 2 to 5 readouts, a
 * summary, and no NaN / Infinity / undefined / null in any printed value; the
 * refusals; that every task proof state and every guide target is reachable
 * from START through the locks the page applies; that walking the guide in
 * order (with its KEEP settings and power-off moments) shows every number
 * each NOTICE quotes, printed exactly as the NOTICE prints it; that every
 * number a state caption or a task line quotes is on the display whenever
 * that state is shown; and the header's spec numbers.
 *
 * The models call engines that call the Calculator Lab (extensionless
 * imports), so this file registers the resolve hook and loads them
 * dynamically.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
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
const M8 = await import(`${EW}benches/lesson08Model.ts`);
const M9 = await import(`${EW}benches/lesson09Model.ts`);
const M10 = await import(`${EW}benches/lesson10Model.ts`);
const { LESSON_08 } = await import(`${EW}data/lesson08.ts`);
const { LESSON_09 } = await import(`${EW}data/lesson09.ts`);
const { LESSON_10 } = await import(`${EW}data/lesson10.ts`);

type AnyRec = Record<string, any>;
type V = Record<string, string | number>;
type Out = { states: string[]; refused?: boolean; bezel: AnyRec[]; summary: string; keyHere?: boolean[]; scene: AnyRec };

/* ── the page's rules, as BenchLessonPage applies them ─────────────────────── */

function lockReason(c: AnyRec, v: V): string | undefined {
  if (c.circuit && BT.isPowered(v)) return BT.POWER_LOCK_REASON;
  return c.lockedWhen?.(v) ?? undefined;
}

/** A slider's test values: min, each stop, max, three between, and any value the lesson names. */
function sliderValues(c: AnyRec, extra: number[] = []): number[] {
  const span = c.max - c.min;
  const between = [0.23, 0.5, 0.77].map((f) => {
    const x = c.min + span * f;
    return c.steps ? c.min + Math.round(((x - c.min) / span) * (c.steps - 1)) * (span / (c.steps - 1)) : x;
  });
  return [...new Set([c.min, ...(c.stops ?? []), c.max, ...between, ...extra])];
}

function domain(c: AnyRec, extra: number[] = []): (string | number)[] {
  if (c.kind === 'keys' || c.kind === 'steps') return c.options.map((o: AnyRec) => o.id);
  if (c.kind === 'slider') return sliderValues(c, extra);
  return [];
}

function* combos(controls: readonly AnyRec[], extras: Record<string, number[]>): Generator<V> {
  const ids = controls.filter((c) => c.kind !== 'action').map((c) => c.id);
  const doms = controls.filter((c) => c.kind !== 'action').map((c) => domain(c, extras[c.id]));
  const idx = new Array(ids.length).fill(0);
  for (;;) {
    const v: V = {};
    ids.forEach((id, i) => (v[id] = doms[i]![idx[i]]!));
    yield v;
    let k = 0;
    while (k < ids.length && ++idx[k] >= doms[k]!.length) idx[k++] = 0;
    if (k === ids.length) return;
  }
}

/** Every printed string on the display: readout values and sub-lines, and every string in the scene. */
function shown(o: Out): string[] {
  const out: string[] = [];
  for (const b of o.bezel) {
    out.push(String(b.v));
    if (b.sub !== undefined) out.push(String(b.sub));
  }
  const walk = (x: unknown) => {
    if (typeof x === 'string') out.push(x);
    else if (Array.isArray(x)) x.forEach(walk);
    else if (x && typeof x === 'object') Object.values(x).forEach(walk);
  };
  walk(o.scene);
  return out;
}

const NUM = /(?<![\d.])[−-]?\d+(?:\.\d+)?\s(?:µV|mV|V|µA|mA|A|MΩ|kΩ|Ω|µW|mW|W|kHz|Hz|µs|ms|s|µF|mH|dB|%)(?![A-Za-zΩµ\d])/gu;
const RATIO = /RATIO (\d+(?:\.\d+)?)/g;
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The numbers (with units) a learner line quotes, plus RATIO values written as "RATIO 0.5". */
function quoted(text: string): { nums: string[]; ratios: string[] } {
  return { nums: [...text.matchAll(NUM)].map((m) => m[0]), ratios: [...text.matchAll(RATIO)].map((m) => m[1]!) };
}

function onDisplay(o: Out, needle: string): boolean {
  const re = new RegExp(`(?<![\\d.])${esc(needle)}(?![\\d])`, 'u');
  return shown(o).some((s) => re.test(s));
}

/** Every quoted number (except those the line itself says belong to another setting) is on the display. */
function assertQuotes(o: Out, text: string, where: string, elsewhere: readonly string[] = []): void {
  const { nums, ratios } = quoted(text);
  for (const n of nums) {
    if (elsewhere.includes(n)) continue;
    assert.ok(onDisplay(o, n), `${where}: "${n}" is quoted but not on the display (${shown(o).filter((s) => s.length < 40).join(' | ')})`);
  }
  for (const r of ratios) {
    const cell = o.bezel.find((b) => b.k === 'RATIO');
    assert.equal(cell?.v, r, `${where}: RATIO ${r}`);
  }
}

const bezelOf = (o: Out, k: string) => o.bezel.find((b) => b.k === k);

/** The header's KEEP lines: step id → the settings the guide keeps for it. */
function keeps(file: string, sliders: readonly string[]): Record<string, V> {
  const src = readFileSync(fileURLToPath(new URL(`${EW}data/${file}`, import.meta.url)), 'utf8').replace(/\r\n/g, '\n');
  const out: Record<string, V> = {};
  for (const m of src.matchAll(/^ \* KEEP for (\w+): (.+)$/gm)) {
    const v: V = {};
    for (const pair of m[2]!.split(',')) {
      const [k, x] = pair.trim().split('=');
      v[k!] = sliders.includes(k!) ? Number(x) : x!;
    }
    out[m[1]!] = v;
  }
  return out;
}

type Bench = { lesson: AnyRec; start: V; controls: readonly AnyRec[]; model: (v: V) => Out; anchors: readonly string[] };

function sliderIds(b: Bench): string[] {
  return b.controls.filter((c) => c.kind === 'slider').map((c) => c.id);
}
const coerce = (b: Bench, id: string, x: string): string | number => (sliderIds(b).includes(id) ? Number(x) : x);

/** Set one control as the learner would: a lock that POWER OFF lifts (the page's POWER lock, or a lock that gives a
 *  refusal state's words, lead's ruling 4) is lifted by turning POWER OFF first (a power-off moment); any other lock
 *  fails the test. Returns the new settings and whether POWER had to go off. */
function setVia(b: Bench, v: V, id: string, x: string | number, where: string): { v: V; powerOff: boolean } {
  if (v[id] === x) return { v, powerOff: false };
  const c = b.controls.find((k) => k.id === id);
  assert.ok(c, `${where}: no control ${id}`);
  let cur = v;
  let powerOff = false;
  let why = lockReason(c, cur);
  if (why !== undefined && BT.isPowered(cur) && lockReason(c, { ...cur, [BT.POWER_ID]: BT.POWER_OFF }) === undefined) {
    const p = b.controls.find((k) => k.id === BT.POWER_ID)!;
    assert.equal(lockReason(p, cur), undefined, `${where}: POWER is locked`);
    cur = { ...cur, [BT.POWER_ID]: BT.POWER_OFF };
    powerOff = true;
    why = lockReason(c, cur);
  }
  assert.equal(why, undefined, `${where}: ${id} is locked: ${why}`);
  return { v: { ...cur, [id]: x }, powerOff };
}

/** Breadth-first over every setting reachable from START through the page's locks (sliders on their test values). */
function reachable(b: Bench, extras: Record<string, number[]>): { nodes: V[]; states: Set<string> } {
  const ctl = b.controls.filter((c) => c.kind !== 'action');
  const key = (v: V) => ctl.map((c) => String(v[c.id])).join('|');
  const seen = new Map<string, V>([[key(b.start), b.start]]);
  const queue: V[] = [b.start];
  const states = new Set<string>();
  while (queue.length) {
    const v = queue.shift()!;
    b.model(v).states.forEach((s) => states.add(s));
    for (const c of ctl) {
      if (lockReason(c, v)) continue;
      for (const x of domain(c, extras[c.id])) {
        if (x === v[c.id]) continue;
        const n = { ...v, [c.id]: x };
        const k = key(n);
        if (!seen.has(k)) {
          seen.set(k, n);
          queue.push(n);
        }
      }
    }
  }
  return { nodes: [...seen.values()], states };
}

/* ── the checks every lesson in the group gets ─────────────────────────────── */

function commonChecks(b: Bench, extras: Record<string, number[]>, captionElsewhere: Record<string, string[]>) {
  const L = b.lesson;
  const stateIds = new Set(L.interaction.states.map((s: AnyRec) => s.id));
  const caption = Object.fromEntries(L.interaction.states.map((s: AnyRec) => [s.id, s.caption]));

  it('the bench matches its lesson data (benchProblems is empty), and the anchors are the lesson’s panels', () => {
    const problems = BT.benchProblems({ lesson: L, start: b.start, controls: b.controls, view: () => { throw 0; }, keyCells: L.figure.key.map(() => ({ swatch: null })) });
    assert.deepEqual(problems, []);
    const notPanels = new Set([...L.interaction.controls.map((c: AnyRec) => c.id), 'readouts', 'key', 'task', 'checks']);
    const anchors = new Set<string>();
    for (const s of [...L.tour, ...L.walkthrough]) for (const a of typeof s.anchor === 'string' ? [s.anchor] : s.anchor) anchors.add(a.split('.')[2]);
    assert.deepEqual([...anchors].filter((a) => !notPanels.has(a)).sort(), [...b.anchors].sort());
  });

  it('every combination: lesson states, 2 to 5 readouts, a summary, no NaN / Infinity / undefined / null, captions true', () => {
    let n = 0;
    for (const v of combos(b.controls, extras)) {
      n++;
      const o = b.model(v);
      const where = `L${L.num} ${JSON.stringify(v)}`;
      assert.ok(o.states.length <= 3, `${where}: at most three states`);
      for (const s of o.states) assert.ok(stateIds.has(s), `${where}: unknown state ${s}`);
      assert.equal(new Set(o.states).size, o.states.length, `${where}: a state twice`);
      assert.ok(o.bezel.length >= 2 && o.bezel.length <= 5, `${where}: ${o.bezel.length} readouts`);
      for (const it of o.bezel) {
        assert.match(it.k, /^[A-Z0-9 ]+$/, `${where}: readout key ${it.k}`);
        for (const t of [it.v, it.sub, it.vA11y]) if (t !== undefined) assert.doesNotMatch(String(t), /NaN|Infinity|undefined|null/, `${where}: ${it.k} = ${t}`);
      }
      assert.ok(o.summary.trim().length > 20, `${where}: summary`);
      assert.doesNotMatch(o.summary, /NaN|Infinity|undefined|null/, `${where}: summary`);
      if (o.keyHere) assert.equal(o.keyHere.length, L.figure.key.length, `${where}: keyHere`);
      for (const p of o.scene.panels) assert.ok(['schematic', 'graph', 'scope', 'meter', 'blocks', 'illustration'].includes(p.art));
      for (const a of b.anchors) assert.ok(o.scene.panels.some((p: AnyRec) => p.anchor === a), `${where}: no panel carries the ${a} anchor`);
      if (o.refused) {
        assert.ok(L.interaction.states.find((x: AnyRec) => x.id === o.states[0])?.alert, `${where}: a refusal shows its state first, with its alert`);
        for (const it of o.bezel) assert.equal(it.v, NO_READING, `${where}: refused, ${it.k} prints no reading`);
      }
      for (const s of o.states) assertQuotes(o, caption[s], `${where} caption ${s}`, captionElsewhere[s]);
      for (const t of shown(o)) assert.doesNotMatch(t, /NaN|Infinity|undefined/, `${where}: scene text ${t}`);
    }
    assert.ok(n > 20, `${n} combinations`);
  });

  it('summaries and lock reasons follow the learner text rules', () => {
    const texts = new Set<string>();
    for (const v of combos(b.controls, extras)) {
      texts.add(b.model(v).summary);
      for (const c of b.controls) {
        const r = c.lockedWhen?.(v);
        if (r) texts.add(r);
      }
    }
    for (const t of texts) {
      for (const [re, why] of BANNED as [RegExp, string][]) assert.doesNotMatch(t, re, `${why}: "${t}"`);
      assert.doesNotMatch(t, /\b(state|engine|preset|model)\b/i, `developer word: "${t}"`);
    }
  });

  it('every task proof state and every guide target is reachable from START through the locks', () => {
    const r = reachable(b, extras);
    for (const t of L.task) for (const s of t.proof) assert.ok(r.states.has(s), `task ${t.id}: ${s} is never shown`);
    for (const t of L.task) for (const s of t.proof) assert.ok(!b.model(b.start).states.includes(s), `task ${t.id}: ${s} is already shown at START`);
    for (const s of L.walkthrough) {
      const { control, value } = s.target;
      const hit = r.nodes.some((v) => (control === 'state' ? b.model(v).states[0] === value : v[control] === coerce(b, control, value)));
      assert.ok(hit, `step ${s.id}: target ${control}=${value} is not reachable`);
    }
  });

  it('walking the guide in order shows every number each NOTICE quotes', () => {
    const keep = keeps(`lesson${String(L.num).padStart(2, '0')}.ts`, sliderIds(b));
    let v: V = { ...b.start };
    let powerOffMoments = 0;
    for (const s of L.walkthrough) {
      const where = `L${L.num} step ${s.id}`;
      for (const [k, x] of Object.entries(keep[s.id] ?? {})) {
        const r = setVia(b, v, k, x, `${where} KEEP`);
        v = r.v;
        if (r.powerOff) powerOffMoments++;
      }
      const { control, value } = s.target;
      if (control === 'state') {
        // the one change that shows the refusal: try each control's values
        let found: V | null = null;
        for (const c of b.controls) {
          if (found || lockReason(c, v)) continue;
          for (const x of domain(c)) {
            const n = { ...v, [c.id]: x };
            if (b.model(n).states[0] === value) {
              found = n;
              break;
            }
          }
        }
        assert.ok(found, `${where}: no single change shows ${value}`);
        v = found!;
      } else {
        assert.notDeepEqual(v[control], coerce(b, control, value), `${where}: the target is already true`);
        const r = setVia(b, v, control, coerce(b, control, value), where);
        v = r.v;
        if (r.powerOff) powerOffMoments++;
      }
      const o = b.model(v);
      if (control === 'state') assert.equal(o.states[0], value, `${where}: shows ${value} first`);
      assertQuotes(o, s.notice, `${where} NOTICE`, NOTICE_ELSEWHERE[`${L.num}:${s.id}`]?.map((e) => e.n) ?? []);
      for (const e of NOTICE_ELSEWHERE[`${L.num}:${s.id}`] ?? []) {
        assert.ok(onDisplay(b.model({ ...v, ...e.at }), e.n), `${where}: "${e.n}" at ${JSON.stringify(e.at)}`);
      }
    }
    assert.ok(powerOffMoments <= 2, `${powerOffMoments} power-off moments (at most two)`);
  });
}

/** Numbers a NOTICE quotes for ANOTHER setting ("against 500 mV with LOAD 10 kΩ"): checked at that setting. */
const NOTICE_ELSEWHERE: Record<string, { n: string; at: V }[]> = {
  '8:load_100k': [{ n: '500 mV', at: { load: 'r10k' } }],
  '8:taper_log': [{ n: '500 mV', at: { taper: 'linear' } }], // FX3 CG-2-030: "from 500 mV on LINEAR"
  '9:coupling_short': [{ n: '0 V', at: { coupling: 'good' } }],
  // FX3 CG-2-030: "falls from 62.83 Ω at 1 kHz … from 15.92 mA"
  '10:freq_100': [{ n: '62.83 Ω', at: { freq: 'khz1' } }, { n: '1 kHz', at: { freq: 'khz1' } }, { n: '15.92 mA', at: { freq: 'khz1' } }],
};

/** Every number in each task line, checked at the settings the line names. */
function taskNumbers(b: Bench, at: Record<string, V[]>) {
  it('every number a task line quotes is on the display at the settings it names', () => {
    for (const t of b.lesson.task) {
      const outs = (at[t.id] ?? []).map((v) => b.model({ ...b.start, ...v }));
      assert.ok(outs.length > 0, `${t.id}: no settings listed`);
      for (const p of t.proof) assert.ok(outs.some((o) => o.states.includes(p)), `${t.id}: ${p} at the listed settings`);
      for (const n of quoted(t.text).nums) assert.ok(outs.some((o) => onDisplay(o, n)), `${t.id}: "${n}"`);
    }
  });
}

/* ══ Lesson 8 ══════════════════════════════════════════════════════════════ */

const B8: Bench = { lesson: LESSON_08, start: M8.START_08, controls: M8.CONTROLS_08, model: M8.model08, anchors: M8.ANCHORS_08 };
const X8 = { wiper: [20, 47] }; // inside two of the dirty spots (seed 1)

describe('Lesson 8: potentiometers and loading (lesson08Model.ts)', () => {
  commonChecks(B8, X8, { e08_pot_loaded: ['500 mV'] });
  taskNumbers(B8, {
    e08_t1: [{ wiper: 50 }, { wiper: 50, taper: 'log' }],
    e08_t2: [{ view: 'direct', source: 'r10k', load: 'r10k' }, { view: 'direct', source: 'r10k', load: 'r100k' }],
    e08_t3: [{ fault: 'dirty_wiper', wiper: 47 }],
    e08_t4: [{ wiper: 50 }, { wiper: 50, load: 'r10k' }],
  });

  const at = (v: V) => M8.model08({ ...M8.START_08, ...v });
  const read = (o: Out) => [bezelOf(o, 'OUT')!.v, bezelOf(o, 'RATIO')!.v, bezelOf(o, 'LEVEL')!.v];

  it('the header’s numbers', () => {
    assert.deepEqual(read(at({ view: 'direct', source: 'r10k', load: 'r10k' })), ['500 mV', '0.5', '−6.02 dB']);
    assert.deepEqual(read(at({ view: 'direct', source: 'r10k', load: 'r100k' })), ['909.1 mV', '0.9091', '−0.83 dB']);
    for (const source of ['low', 'r10k']) assert.deepEqual(read(at({ view: 'direct', source, load: 'open' })), ['1 V', '1', '0.00 dB']);
    for (const load of ['r10k', 'r100k']) assert.deepEqual(read(at({ view: 'direct', source: 'low', load })), ['1 V', '1', '0.00 dB']);
    assert.deepEqual(read(at({ wiper: 50 })), ['500 mV', '0.5', '−6.02 dB']);
    assert.deepEqual(read(at({ wiper: 50, load: 'r10k' })), ['400 mV', '0.4', '−7.96 dB']);
    assert.deepEqual(read(at({ wiper: 50, taper: 'log' })), ['100 mV', '0.1', '−20.00 dB'], 'log taper at half rotation: one tenth');
    assert.equal(at({ wiper: 50, load: 'r10k' }).scene.pot.lowerLabel, '5 kΩ');
  });

  it('OPEN WIPER: no load = no reading (never 0 V); a load fitted = 0 V', () => {
    const floating = at({ fault: 'open_wiper', wiper: 50 });
    assert.deepEqual(floating.states, ['e08_open_wiper_unloaded']);
    assert.deepEqual(read(floating), [NO_READING, NO_READING, NO_READING]);
    assert.equal(floating.scene.out.floating, true);
    assert.equal(floating.scene.pot.wiperTouching, false);
    for (const load of ['r10k', 'r100k']) {
      const held = at({ fault: 'open_wiper', wiper: 50, load });
      assert.deepEqual(held.states, ['e08_open_wiper_loaded']);
      assert.equal(bezelOf(held, 'OUT')!.v, '0 V');
      assert.equal(held.scene.out.heldAtZero, true);
    }
  });

  it('DIRTY WIPER: drops out inside the spots (as OPEN WIPER), reads normally elsewhere; the scene carries the spots', () => {
    const spots = at({ fault: 'dirty_wiper' }).scene.pot.dropoutSpotsPct;
    assert.ok(spots.length >= 3);
    const inSpot = at({ fault: 'dirty_wiper', wiper: 47 });
    assert.deepEqual(inSpot.states, ['e08_dirty_dropout'], 'FX3 EX-C-002: inside a spot, the dropout state');
    assert.equal(bezelOf(inSpot, 'OUT')!.v, NO_READING);
    assert.equal(bezelOf(at({ fault: 'dirty_wiper', wiper: 47, load: 'r10k' }), 'OUT')!.v, '0 V');
    const clear = at({ fault: 'dirty_wiper', wiper: 50 });
    assert.deepEqual(clear.states, ['e08_dirty_wiper', 'e08_pot_linear_half']);
    assert.equal(bezelOf(clear, 'OUT')!.v, '500 mV');
    const g = at({ fault: 'dirty_wiper' }).scene.panels.find((p: AnyRec) => p.art === 'graph').graph;
    assert.deepEqual(g.bands.map((b: AnyRec) => [b.x0, b.x1]), spots.map((s: AnyRec) => [s.from, s.to]), 'the dirty spots are the graph’s bands');
  });

  it('the taper graph: both curves 0 to 100 %, LOG at half rotation = 0.1, the marker on the selected curve', () => {
    const g = at({ wiper: 50, taper: 'log' }).scene.panels.find((p: AnyRec) => p.art === 'graph').graph;
    const [lin, log] = g.curves;
    assert.equal(lin.points.length, 101);
    assert.equal(log.points[50].y, 0.1);
    assert.equal(lin.points[50].y, 0.5);
    assert.equal(log.dashed, true, 'LOG dashed, as the KEY says');
    assert.deepEqual([g.marker.x, g.marker.y], [50, 0.1]);
    assert.deepEqual(at({ view: 'direct' }).scene.panels.map((p: AnyRec) => p.art), ['schematic']);
    assert.equal(at({ view: 'direct' }).scene.pot, null);
  });

  it('WIPER, TAPER and FAULT are locked in VIEW DIRECT with the reason', () => {
    const v = { ...M8.START_08, view: 'direct' };
    for (const id of ['wiper', 'taper', 'fault']) {
      const c = M8.CONTROLS_08.find((k: AnyRec) => k.id === id);
      assert.match(c.lockedWhen(v), /WITH POT/);
      assert.equal(c.lockedWhen(M8.START_08), null);
    }
  });

  it('WITH POT, FAULT NONE away from the three named settings: the general state e08_pot_turning (rule E2), START included', () => {
    assert.deepEqual(at({}).states, ['e08_pot_turning'], 'START: WIPER 100 %');
    assert.deepEqual(at({ wiper: 30 }).states, ['e08_pot_turning']);
    assert.deepEqual(at({ wiper: 50, source: 'r10k' }).states, ['e08_pot_turning']);
    assert.deepEqual(read(at({})), ['1 V', '1', '0.00 dB']);
    assert.deepEqual(at({ wiper: 50 }).states, ['e08_pot_linear_half'], 'a named state, not the general one');
  });

  it('every reachable setting shows at least one state', () => {
    for (const v of combos(M8.CONTROLS_08, X8)) assert.ok(M8.model08(v).states.length > 0, JSON.stringify(v));
  });
});

/* ══ Lesson 9 ══════════════════════════════════════════════════════════════ */

const B9: Bench = { lesson: LESSON_09, start: M9.START_09, controls: M9.CONTROLS_09, model: M9.model09, anchors: M9.ANCHORS_09 };

describe('Lesson 9: capacitors and RC (lesson09Model.ts)', () => {
  // the refusal captions name the PART option to go back to ("16 V RIGHT WAY"), not a reading
  commonChecks(B9, {}, { e09_refused_rating: ['16 V'], e09_refused_reversed: ['16 V'] });
  taskNumbers(B9, {
    e09_t1: [{ power: 'on', time: 100 }, { power: 'on', time: 500 }],
    e09_t2: [{ mode: 'discharge', time: 100 }],
    e09_t3: [{ power: 'on', coupling: 'short' }],
    e09_t4: [{ part: 'v16_reversed' }],
  });

  const at = (v: V) => M9.model09({ ...M9.START_09, ...v });
  const read = (o: Out) => [bezelOf(o, 'VC')!.v, bezelOf(o, 'I')!.v];

  it('the header’s numbers: τ 100 ms; charge and discharge at 0, 100 and 500 ms', () => {
    assert.equal(at({}).scene.graph.tau.label, '100 ms');
    assert.deepEqual(read(at({ power: 'on', time: 0 })), ['0 V', '500 µA']);
    assert.deepEqual(read(at({ power: 'on', time: 100 })), ['3.161 V', '183.9 µA']);
    assert.deepEqual(read(at({ power: 'on', time: 500 })), ['4.966 V', '3.369 µA']);
    for (const power of ['on', 'off']) {
      assert.deepEqual(read(at({ power, mode: 'discharge', time: 0 })), ['5 V', '−500 µA']);
      assert.deepEqual(read(at({ power, mode: 'discharge', time: 100 })), ['1.839 V', '−183.9 µA']);
      assert.deepEqual(read(at({ power, mode: 'discharge', time: 500 })), ['33.69 mV', '−3.369 µA']);
    }
    assert.deepEqual(read(at({ time: 100 })), ['0 V', '0 µA'], 'POWER OFF: nothing charges it');
  });

  it('the coupling view at the lesson’s levels: GOOD 0 V and 1 V, OPEN 0 V and 0 V, SHORT 2.5 V and 1 V; 15.92 Ω at 1 kHz', () => {
    const cp = (coupling: string) => {
      const o = at({ power: 'on', coupling });
      return [bezelOf(o, 'DC')!.v, bezelOf(o, 'SIGNAL')!.v];
    };
    assert.deepEqual(cp('good'), ['0 V', '1 V']);
    assert.deepEqual(cp('open'), ['0 V', '0 V']);
    assert.deepEqual(cp('short'), ['2.5 V', '1 V']);
    assert.equal(at({ power: 'on' }).scene.coupling.reactanceLabel, '15.92 Ω');
    assert.equal(at({}).scene.coupling.running, false);
  });

  it('a refused PART: the refusal first, refused, every readout no reading, POWER locked until PART is back', () => {
    for (const [part, state] of [['v16_reversed', 'e09_refused_reversed'], ['v4_right', 'e09_refused_rating']]) {
      const o = at({ part });
      assert.equal(o.states[0], state);
      assert.equal(o.refused, true);
      for (const b of o.bezel) assert.equal(b.v, NO_READING, `${part}: ${b.k}`);
      assert.equal(o.scene.capacitor.fitted, false);
      assert.equal(o.scene.graph, null);
      const power = M9.CONTROLS_09.find((c: AnyRec) => c.id === 'power');
      assert.match(power.lockedWhen({ ...M9.START_09, part }), /16 V RIGHT WAY/);
    }
    assert.equal(at({}).refused, undefined);
  });

  it('PART is locked while POWER is ON; COUPLING CAP takes a fault at any POWER, the repair is locked while POWER is ON', () => {
    const part = M9.CONTROLS_09.find((c: AnyRec) => c.id === 'part');
    const cpl = M9.CONTROLS_09.find((c: AnyRec) => c.id === 'coupling');
    const said = (id: string) => LESSON_09.interaction.states.find((s: AnyRec) => s.id === id).caption;
    assert.equal(lockReason(part, { ...M9.START_09, power: 'on' }), said('e09_refused_power_on'), 'the refusal state’s words (lead’s ruling 4)');
    assert.equal(lockReason(cpl, { ...M9.START_09, power: 'on' }), undefined, 'a fault may go in with POWER ON');
    assert.equal(lockReason(cpl, { ...M9.START_09, power: 'on', coupling: 'short' }), said('e09_refused_repair_on'));
    assert.equal(lockReason(cpl, { ...M9.START_09, coupling: 'short' }), undefined, 'the repair with POWER OFF');
  });

  it('DISCHARGE with POWER OFF shows the warning state first and still starts from 5 V', () => {
    const o = at({ mode: 'discharge', time: 100 });
    assert.deepEqual(o.states, ['e09_discharge_power_off', 'e09_discharge_one_tau']);
    assert.equal(o.scene.graph.startLabel, '5 V');
  });

  it('the graph: VC and I as separate traces over 0 to 500 ms, the marker at TIME', () => {
    const o = at({ power: 'on', time: 100 });
    assert.deepEqual(o.scene.graph.marker, { ms: 100, label: '100 ms', vcLabel: '3.161 V', iLabel: '183.9 µA' });
    const g = o.scene.panels.find((p: AnyRec) => p.art === 'graph').graph;
    const [vc, i] = g.curves;
    // browser finding 2 (2026-12-15): one axis carries both curves, so each end label names its own scale
    assert.deepEqual([vc.label, i.label, i.dashed], ['VC, % OF 5 V', 'I, % OF 500 µA', true]);
    assert.equal(vc.points.length, 101);
    assert.equal(vc.points[100].x, 500);
    assert.equal(i.points[0].y, 100, 'I starts at 100 % of 500 µA');
    assert.ok(Math.abs(vc.points[20].y - 63.21) < 0.01, 'VC at 100 ms: 63.2 % of 5 V');
    assert.deepEqual(g.bands, [{ x0: 0, x1: 100, label: 'τ' }]);
  });

  it('each curve names its scale the same way in its end label and its KEY line; the y label claims no one scale (finding 2)', () => {
    for (const v of [{ power: 'on', time: 0 }, { power: 'on', mode: 'discharge', time: 100 }, {}]) {
      const g = at(v).scene.panels.find((p: AnyRec) => p.art === 'graph')?.graph;
      if (!g) continue;
      assert.doesNotMatch(g.y.label, /\d/, `the shared y label names no single scale: ${g.y.label}`);
      for (const c of g.curves) {
        const m = /^(VC|I), % OF (.+)$/.exec(c.label);
        assert.ok(m, `end label ${c.label}`);
        const line = LESSON_09.figure.key.find((k: string) => k.startsWith(`${m![1]}: `));
        assert.ok(line && line.includes(`% of ${m![2]})`), `KEY line for ${m![1]} says % of ${m![2]}: ${line}`);
        assert.ok(line.includes(c.dashed ? 'dashed curve' : 'solid curve'), line);
      }
    }
  });
});

/* ══ Lesson 10 ═════════════════════════════════════════════════════════════ */

const B10: Bench = { lesson: LESSON_10, start: M10.START_10, controls: M10.CONTROLS_10, model: M10.model10, anchors: M10.ANCHORS_10 };

describe('Lesson 10: inductors and transformers (lesson10Model.ts)', () => {
  commonChecks(B10, {}, {});
  taskNumbers(B10, {
    e10_t1: [{ power: 'on' }, { power: 'on', freq: 'hz100' }],
    e10_t2: [{ power: 'on', part: 'transformer' }],
    e10_t3: [{ power: 'on', part: 'transformer', source: 'dc' }],
  });

  const at = (v: V) => M10.model10({ ...M10.START_10, ...v });

  it('the header’s numbers: the inductor at 1 kHz and 100 Hz; the transformer with 600 Ω and open', () => {
    const a = at({ power: 'on' });
    assert.deepEqual([bezelOf(a, 'REACTANCE')!.v, bezelOf(a, 'I')!.v], ['62.83 Ω', '15.92 mA']);
    const b = at({ power: 'on', freq: 'hz100' });
    assert.deepEqual([bezelOf(b, 'REACTANCE')!.v, bezelOf(b, 'I')!.v], ['6.283 Ω', '159.2 mA']);
    for (const freq of ['hz100', 'khz1']) {
      const t = at({ power: 'on', part: 'transformer', freq });
      assert.deepEqual([bezelOf(t, 'PRI')!.v, bezelOf(t, 'PRI')!.sub, bezelOf(t, 'SEC')!.v, bezelOf(t, 'SEC')!.sub, bezelOf(t, 'Z IN')!.v], ['1 V', '416.7 µA', '500 mV', '833.3 µA', '2.4 kΩ']);
      assert.deepEqual([t.scene.transformer.pri.powerLabel, t.scene.transformer.sec.powerLabel], ['416.7 µW', '416.7 µW']);
      assert.deepEqual(t.states, ['e10_transformer_600', 'e10_transformer_freq']);
    }
    const open = at({ power: 'on', part: 'transformer', load: 'open' });
    assert.deepEqual([bezelOf(open, 'PRI')!.sub, bezelOf(open, 'SEC')!.v, bezelOf(open, 'SEC')!.sub, bezelOf(open, 'Z IN')!.v], ['0 µA', '500 mV', '0 µA', NO_READING]);
  });

  it('steady DC: a current-limit warning and no number for the held current, never a refusal', () => {
    const ind = at({ power: 'on', source: 'dc' });
    assert.deepEqual(ind.states, ['e10_inductor_dc']);
    assert.ok(!ind.refused);
    assert.equal(bezelOf(ind, 'I')!.v, NO_READING);
    assert.equal(bezelOf(ind, 'REACTANCE')!.v, '0 Ω');
    assert.equal(ind.scene.source.limiting, true);
    const tr = at({ power: 'on', part: 'transformer', source: 'dc' });
    assert.deepEqual(tr.states, ['e10_transformer_dc']);
    assert.equal(bezelOf(tr, 'PRI')!.sub, NO_READING);
    assert.equal(bezelOf(tr, 'PRI')!.v, NO_READING, 'FX3 EX-C-011: no 1 V across a winding the current limit holds');
    assert.equal(bezelOf(tr, 'SEC')!.v, '0 V');
    assert.ok(LESSON_10.interaction.states.find((s: AnyRec) => s.id === 'e10_transformer_dc').alert);
  });

  it('the SEC trace: two periods of the sine on AC; one switch-on pulse then 0 V on steady DC; flat with POWER OFF', () => {
    const ac = at({ power: 'on', part: 'transformer' }).scene.trace;
    assert.equal(ac.xMax, 2);
    assert.ok(Math.max(...ac.y) > 0.7 && Math.max(...ac.y) < 0.71);
    const dc = at({ power: 'on', part: 'transformer', source: 'dc' }).scene.trace;
    assert.equal(dc.switchOnMs, 2);
    assert.equal(dc.illustrative, true);
    const iOn = dc.x.findIndex((t: number) => t >= dc.switchOnMs);
    assert.ok(dc.y.slice(0, iOn).every((y: number) => y === 0), 'nothing before switch-on');
    assert.ok(Math.abs(dc.y[iOn] - 0.5) < 0.05, 'the pulse starts near 500 mV');
    assert.ok(dc.y[dc.y.length - 1] < 0.01, 'then 0 V');
    assert.ok(at({ part: 'transformer' }).scene.trace.y.every((y: number) => y === 0));
    assert.equal(at({ power: 'on' }).scene.trace, null, 'no trace with the inductor');
  });

  it('LOAD is locked with PART INDUCTOR, FREQ on STEADY DC; PART and LOAD change the circuit', () => {
    const load = M10.CONTROLS_10.find((c: AnyRec) => c.id === 'load');
    const freq = M10.CONTROLS_10.find((c: AnyRec) => c.id === 'freq');
    assert.match(lockReason(load, M10.START_10)!, /TRANSFORMER/);
    assert.equal(lockReason(load, { ...M10.START_10, part: 'transformer' }), undefined);
    const said = LESSON_10.interaction.states.find((s: AnyRec) => s.id === 'e10_refused_power_on').caption;
    assert.equal(lockReason(load, { ...M10.START_10, part: 'transformer', power: 'on' }), said, 'the refusal state’s words (lead’s ruling 4)');
    assert.equal(lockReason(M10.CONTROLS_10.find((c: AnyRec) => c.id === 'part'), { ...M10.START_10, power: 'on' }), said);
    assert.match(lockReason(freq, { ...M10.START_10, source: 'dc' })!, /SOURCE AC/);
    assert.equal(lockReason(freq, { ...M10.START_10, power: 'on' }), undefined, 'FREQ works with POWER ON');
  });

  it('POWER OFF: every voltage and current reads 0; REACTANCE and Z IN need a signal', () => {
    const ind = at({});
    assert.deepEqual(ind.states, ['e10_off']);
    assert.deepEqual([bezelOf(ind, 'REACTANCE')!.v, bezelOf(ind, 'I')!.v], [NO_READING, '0 mA']);
    const tr = at({ part: 'transformer' });
    assert.deepEqual([bezelOf(tr, 'PRI')!.v, bezelOf(tr, 'SEC')!.v, bezelOf(tr, 'Z IN')!.v], ['0 V', '0 V', NO_READING]);
  });
});

/* ══ the model files themselves ════════════════════════════════════════════ */

describe('the model files are pure and node-loadable', () => {
  it('no React, no randomness, no clock, .ts on every relative import', () => {
    for (const f of ['lesson08Model', 'lesson09Model', 'lesson10Model']) {
      const s = readFileSync(fileURLToPath(new URL(`${EW}benches/${f}.ts`, import.meta.url)), 'utf8').replace(/\r\n/g, '\n');
      assert.doesNotMatch(s, /Math\.random|Date\.|new Date|setTimeout|setInterval|from 'react/, f);
      for (const m of s.matchAll(/^import (?!type).* from '(\.[^']+)';$/gm)) assert.match(m[1]!, /\.ts$/, `${f}: ${m[1]} carries .ts`);
      assert.ok(!s.includes('\r'), `${f}: LF line endings`);
    }
  });

  it('the same settings give the same result', () => {
    assert.deepEqual(M8.model08(M8.START_08), M8.model08(M8.START_08));
    assert.deepEqual(M9.model09({ ...M9.START_09, power: 'on', time: 100 }), M9.model09({ ...M9.START_09, power: 'on', time: 100 }));
    assert.deepEqual(M10.model10({ ...M10.START_10, power: 'on', part: 'transformer', source: 'dc' }), M10.model10({ ...M10.START_10, power: 'on', part: 'transformer', source: 'dc' }));
  });
});
