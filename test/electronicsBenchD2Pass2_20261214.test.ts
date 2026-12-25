/**
 * Electronics Workbench lab — Lessons 16 and 17, PASS 2 (builder BENCH-D2): the drawing half, the guide and the
 * "explain this screen" page.
 *
 *   1. the guide: guideProblems is empty; the dock map is the bench's dock; every anchor of the finished walk is a
 *      dock control of the right kind, the readouts, or one of the lesson's own panels (ANCHORS_NN, key, task,
 *      checks); the ending lines are the lab's;
 *   2. the walk, both ways (rule 69): from START, each step's done rule turns true exactly when its DO is done;
 *      with the step before it skipped (NEXT pressed, settings left wrong), a step with a kept setting shows its
 *      "First, …" hint and never counts, and a step that counts anyway still shows what its NOTICE says;
 *   3. the "explain this screen" page: every number it quotes is pinned at the setting it names;
 *   4. the layout (width ruling 2026-12-15): every sheet passes sheetProblems; every drawing is clash-free at the
 *      338 and 353 dp panels (PG.NARROW_PANEL_W, PG.PHONE_PANEL_W) at every height from its least height to 300,
 *      and at 800 × 500 (text scale 1.6); a plot or scope screen is at least 70 dp tall on a 338 × 255 and a
 *      353 × 255 stage; every bezel value fits whole at 338; the heat
 *      mark always finds a free spot; a view never has more than three panels;
 *   5. the source ratchet: lesson16.tsx and lesson17.tsx hold no Math, no engine import, no number formatting.
 */
// wording updated 2026-12-24, text audit
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
/** True when a file uses one kind of line ending throughout (all CRLF or all LF) and has no lone CR. */
const oneLineEnding = (t: string): boolean => {
  const crlf = (t.match(/\r\n/g) ?? []).length;
  const lf = (t.match(/\n/g) ?? []).length;
  return !/\r(?!\n)/.test(t) && (crlf === 0 || crlf === lf);
};

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier) && context.parentURL) {
      const candidate = new URL(specifier + '.ts', context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const EW = '../src/screens/lab/electronics/';
const DIR = 'src/screens/lab/electronics';
const { POWER_LOCK_REASON, isPowered } = await import(`${EW}bench/benchTypes.ts`);
const { LESSON_16 } = await import(`${EW}data/lesson16.ts`);
const { LESSON_17 } = await import(`${EW}data/lesson17.ts`);
const M16 = await import(`${EW}benches/lesson16Model.ts`);
const M17 = await import(`${EW}benches/lesson17Model.ts`);
const L16 = await import(`${EW}benches/lesson16Layout.ts`);
const L17 = await import(`${EW}benches/lesson17Layout.ts`);
const { GUIDE_16 } = await import(`${EW}pages/guides/guide16.ts`);
const { GUIDE_17 } = await import(`${EW}pages/guides/guide17.ts`);
const { buildEwWalk } = await import(`${EW}pages/ewWalk.ts`);
const { EW_END_NEXT, EW_FREE_PLAY } = await import(`${EW}pages/electronicsGuides.ts`);
const { finishGuide } = await import('../src/screens/lab/kit/guideFinish.ts');
const { createDoneCheck } = await import('../src/features/lab/walkthrough/evaluate.ts');
const { guideProblems } = await import('./support/guideChecks.ts');
const { sheetProblems } = await import(`${EW}art/schematic/sheet.ts`);
const SG = await import(`${EW}art/schematic/geometry.ts`);
const PG = await import(`${EW}art/panels/geometry.ts`);
const { sceneFloor, sceneFit } = await import(`${EW}bench/stageFit.ts`);
const { splitStage } = await import('../src/screens/lab/grounding/art/sharedB/fit.ts');

type AnyRec = Record<string, any>;
type Values = Record<string, string | number>;
const nn = (n: number) => String(n).padStart(2, '0');
const list = (a: unknown): string[] => (a == null ? [] : Array.isArray(a) ? (a as string[]) : [a as string]);
const cartesian = (axes: [string, (string | number)[]][]): Values[] => axes.reduce<Values[]>((acc, [k, vs]) => acc.flatMap((v) => vs.map((x) => ({ ...v, [k]: x }))), [{}]);

type Lab = {
  num: number;
  lesson: AnyRec;
  guide: AnyRec;
  start: Values;
  controls: AnyRec[];
  model: (v: Values) => AnyRec;
  settle?: (v: Values, id: string) => Values;
  anchors: readonly string[];
  extra: [string, (string | number)[]][];
};
const LABS: Lab[] = [
  { num: 16, lesson: LESSON_16, guide: GUIDE_16, start: M16.START_16, controls: [...M16.CONTROLS_16], model: M16.model16, anchors: M16.ANCHORS_16, extra: [] },
  {
    num: 17,
    lesson: LESSON_17,
    guide: GUIDE_17,
    start: M17.START_17,
    controls: [...M17.CONTROLS_17],
    model: M17.model17,
    settle: M17.settle17,
    anchors: M17.ANCHORS_17,
    extra: [
      ['symptom', [1, 2, 3, 4, 5]],
      ['last', ['none', 'right', 'wrong']],
    ],
  },
];
const combos = (B: Lab): Values[] => cartesian([...B.controls.map((c): [string, string[]] => [c.id, c.options.map((o: AnyRec) => o.id)]), ...B.extra]);

/** What the page does: a circuit control is locked while POWER is ON, else the control's own lock. */
function lockReason(c: AnyRec, v: Values): string | undefined {
  if (c.circuit && isPowered(v)) return POWER_LOCK_REASON;
  return c.lockedWhen?.(v) ?? undefined;
}
function change(B: Lab, v: Values, id: string, value: string | number): Values | null {
  const c = B.controls.find((x) => x.id === id);
  if (!c || lockReason(c, v)) return null;
  const next = { ...v, [id]: value };
  return B.settle ? B.settle(next, id) : next;
}
/** What the page reports to the walk: the settings, the first state, refused, picks. */
function walkState(B: Lab, v: Values): AnyRec {
  const m = B.model(v);
  return { ...v, state: m.states[0], refused: !!m.refused, picks: 0 };
}
const holds = (rule: AnyRec, s: AnyRec): boolean => {
  const c = createDoneCheck(rule);
  c.prime(s);
  return c.update(s);
};
const bare = (B: Lab) => buildEwWalk(B.lesson, B.guide.map);
const finished = (B: Lab) => finishGuide(bare(B), B.guide.finish);

/** Numbers with a unit as a learner line prints them. */
const TOKEN = /(?<![\d.,])([−-]?\d[\d,]*(?:\.\d+)?) (kHz|Hz|mV|V|mA|A|µF|mW|W|dB|ms)(?![A-Za-z])/g;
const tokens = (t: string) => [...t.matchAll(TOKEN)].map((m) => `${m[1]} ${m[2]}`);
const strings = (x: unknown, out: string[] = []): string[] => {
  if (typeof x === 'string') out.push(x);
  else if (Array.isArray(x)) x.forEach((y) => strings(y, out));
  else if (x && typeof x === 'object') Object.values(x).forEach((y) => strings(y, out));
  return out;
};
const shown = (m: AnyRec): Set<string> => new Set([...m.bezel.flatMap((b: AnyRec) => [b.v, b.sub ?? '']), ...strings(m.scene)].flatMap((s) => tokens(s)));
const read16 = (v: Values, k: string) => M16.model16({ ...M16.START_16, ...v }).bezel.find((b: AnyRec) => b.k === k);
const read17 = (v: Values, k: string) => M17.model17({ ...M17.START_17, ...v }).bezel.find((b: AnyRec) => b.k === k)?.v;

// ── 1. the guide ─────────────────────────────────────────────────────────────

for (const B of LABS) {
  const N = B.num;
  describe(`Lesson ${N}: the guide`, () => {
    it('guideProblems is empty', () => {
      const labels = B.lesson.interaction.controls.map((c: AnyRec) => String(c.label));
      assert.deepEqual(guideProblems(bare(B), finished(B), B.guide.finish, { labels, endNext: EW_END_NEXT }), []);
    });
    it('the map: the dock is the bench’s dock, a heading per tour card, taps name the lesson’s own controls', () => {
      assert.equal(B.guide.num, N);
      assert.deepEqual(B.guide.map.dock, Object.fromEntries(B.controls.map((c) => [c.id, c.kind])));
      assert.deepEqual(Object.keys(B.guide.map.titles).sort(), B.lesson.tour.map((t: AnyRec) => t.id).sort());
      for (const t of Object.values(B.guide.map.titles) as string[]) assert.match(t, /^[A-Z0-9][A-Z0-9 ,.()&/’-]+$/);
      const ids = new Set([...B.lesson.tour, ...B.lesson.walkthrough].map((x: AnyRec) => x.id));
      for (const [id, taps] of Object.entries(B.guide.map.taps) as [string, string[]][]) {
        assert.ok(ids.has(id), `taps for an unknown card ${id}`);
        for (const a of taps) assert.ok(B.controls.some((c) => a === `ew.${nn(N)}.${c.id}`), `${id}: ${a} is not a dock control`);
      }
      const TAP = /\b(tap|taps|pick|picks|open|opens|drag|drags|switch|switches|set|sets)\b/i;
      for (const x of [...B.lesson.tour.map((t: AnyRec) => [t.id, t.says]), ...B.lesson.walkthrough.map((s: AnyRec) => [s.id, s.do])])
        if (TAP.test(x[1])) assert.ok(B.guide.map.taps[x[0]]?.length, `${x[0]} says to use a control but has no taps`);
    });
    it('every anchor of the finished walk is a dock control of its kind, the readouts, or a panel of this lesson', () => {
      const w = finished(B);
      const dock = new Map(B.controls.map((c) => [c.id, c.kind]));
      const locals = new Set([...B.anchors, 'key', 'task', 'checks']);
      const all = [
        ...w.tour.flatMap((c: AnyRec) => [...list(c.anchor), ...list(c.tapTargets), ...list(c.introduces)]),
        ...w.steps.flatMap((s: AnyRec) => [...list(s.anchor), ...list(s.noticeAnchor), ...list(s.tapTargets), ...(s.keep ?? []).flatMap((k: AnyRec) => list(k.tap))]),
        ...list(w.introduces),
      ];
      for (const a of new Set(all)) {
        if (a === 'readouts') continue;
        const k = /^key:(.+)$/.exec(a);
        if (k) {
          assert.equal(dock.get(k[1]), 'keys', `${a}: a tap key`);
          continue;
        }
        assert.ok(!/^lane:/.test(a), `${a}: this lesson has no slider`);
        const m = new RegExp(`^ew\\.${nn(N)}\\.(.+)$`).exec(a);
        assert.ok(m && locals.has(m[1]), `${a}: not a panel of Lesson ${N}`);
      }
      for (const local of B.anchors) assert.match(read(`${DIR}/benches/lesson${N}.tsx`), new RegExp(`ewAnchor\\(${N}, '${local}'\\)`), `the ${local} panel carries its anchor`);
    });
    it('the ending is the lab’s own, every step with a rule has a done line, every kept hint starts "First, "', () => {
      assert.equal(B.guide.finish.endNext, EW_END_NEXT);
      assert.equal(B.guide.finish.freePlay, EW_FREE_PLAY);
      const f = B.guide.finish;
      assert.ok(f.walkIntro.learn.length <= 90 && !/\byour\b/i.test(f.walkIntro.learn) && !/\b[A-Z]{2,}\b/.test(f.walkIntro.learn));
      assert.match(f.walkIntro.next, /^You’ll /);
      for (const s of finished(B).steps) {
        if (!s.done) continue;
        const d = f.steps[s.id.split('.')[2]].doneLine;
        assert.match(d, /^You .*\.$/);
        assert.ok(d.length <= 60, `${s.id}: ${d}`);
      }
    });
  });
}

// ── 2. the walk, both ways ───────────────────────────────────────────────────

for (const B of LABS) {
  describe(`Lesson ${B.num}: the walk, both ways (rule 69)`, () => {
    const steps = finished(B).steps;
    const lessonSteps = B.lesson.walkthrough;
    /** The settings after the first `k` steps' DO, in order from START (the steps in `skip` left undone). */
    const after = (k: number, skip: ReadonlySet<number> = new Set()): Values => {
      let v: Values = { ...B.start };
      for (let i = 0; i < k; i++) {
        if (skip.has(i)) continue;
        const t = lessonSteps[i].target;
        v = change(B, v, t.control, t.value) ?? v;
      }
      return v;
    };
    it('in order from START: each done rule turns true exactly when its DO is done, and the NOTICE is on the display', () => {
      lessonSteps.forEach((ls: AnyRec, i: number) => {
        const s = steps[i];
        const before = after(i);
        assert.ok(s.done, `${s.id}: has a done rule`);
        assert.equal(holds(s.done, walkState(B, before)), false, `${s.id}: done before its DO`);
        const v = change(B, before, ls.target.control, ls.target.value);
        assert.ok(v, `${s.id}: ${ls.target.control} is locked`);
        assert.equal(holds(s.done, walkState(B, v!)), true, `${s.id}: not done after its DO`);
        for (const k of s.keep ?? []) assert.ok(holds(k.rule, walkState(B, v!)), `${s.id}: a kept setting is wrong on the right path`);
      });
    });
    it('NEXT with the step before left undone: a kept setting shows its hint and the step never counts; a step that counts still shows its NOTICE', () => {
      let hinted = 0;
      for (let i = 1; i < lessonSteps.length; i++) {
        const s = steps[i];
        const ls = lessonSteps[i];
        const before = after(i, new Set([i - 1]));
        const v = change(B, before, ls.target.control, ls.target.value) ?? before;
        const ws = walkState(B, v);
        const broken = (s.keep ?? []).filter((k: AnyRec) => !holds(k.rule, ws));
        // A requirement leads the card the same way (Lesson 17's BLOCK steps ask for the BLOCKS view as one,
        // bug hunt 2, 2026-12-16), and the step counts only with its requirements met (flow.ts stepRule).
        const unmet = (s.requires ?? []).filter((r: AnyRec) => !holds(r.rule, ws));
        const done = holds(s.requires?.length ? { all: [s.done, ...s.requires.map((r: AnyRec) => r.rule)] } : s.done, ws);
        if (broken.length || unmet.length) {
          hinted++;
          assert.equal(done, false, `${s.id}: counted with a kept setting or a requirement unmet`);
          for (const k of broken) assert.match(k.hint, /^First, /);
          for (const r of unmet) assert.ok(r.restore.length > 0, `${s.id}: a requirement with no words`);
        } else if (done) {
          const right = shown(B.model(after(i + 1)));
          const here = shown(B.model(v));
          for (const t of tokens(ls.notice)) if (right.has(t)) assert.ok(here.has(t), `${s.id}: counted after a skip, but its NOTICE's ${t} is not on the display`);
        }
      }
      assert.ok(hinted >= 2, `${hinted} steps showed a kept-setting or requirement line`);
    });
  });
}

describe('Lesson 17: the BLOCK steps count only on their own symptom', () => {
  const B = LABS[1];
  const steps = finished(B).steps;
  const at = (id: string) => steps.find((s: AnyRec) => s.id === `ew.17.${id}`);
  it('the right block picked on another symptom does not count; it counts once the card reaches that symptom', () => {
    const blocks = { ...M17.START_17, view: 'blocks' };
    const conv = change(B, blocks, 'block', 'converter')!;
    assert.equal(M17.model17(conv).states[0], 'e17_sym_alias_wrong');
    assert.equal(holds(at('pick_converter').done, walkState(B, conv)), false);
    const filt = change(B, conv, 'block', 'filter')!;
    assert.equal(holds(at('pick_filter').done, walkState(B, filt)), true);
    const conv2 = change(B, filt, 'block', 'converter')!;
    assert.equal(holds(at('pick_converter').done, walkState(B, conv2)), true);
  });
  it('after all four, NONE starts the card again and pick_filter can count again', () => {
    let v: Values = { ...M17.START_17, view: 'blocks' };
    for (const b of ['filter', 'converter', 'clock', 'output']) v = change(B, v, 'block', b)!;
    assert.ok(M17.model17(v).states.includes('e17_all_found'));
    v = change(B, v, 'block', 'none')!;
    assert.equal(M17.model17(v).states[0], 'e17_sym_alias');
    assert.equal(holds(at('pick_filter').done, walkState(B, change(B, v, 'block', 'filter')!)), true);
  });
});

// ── 3. the "explain this screen" page: every number pinned ────────────────────

describe('the "explain this screen" pages: every number they quote', () => {
  it('Lesson 16', () => {
    const on = { power: 'on' };
    // FX6 round 3 (ruling R14): the scope reads the charge-and-drain model at small ripple too; the note gives the
    // short formula's 100 mV / 83.33 mV.
    assert.equal(read16({ ...on, line: '50_hz' }, 'P-P').v, '95.31 mV');
    assert.equal(read16({ ...on, line: '60_hz' }, 'P-P').v, '79.76 mV');
    assert.equal(M16.model16({ ...M16.START_16, ...on, line: '50_hz' }).scene.scope.note, 'SHORT FORMULA PREDICTS 100 mV');
    assert.equal(M16.model16({ ...M16.START_16, ...on, line: '60_hz' }).scene.scope.note, 'SHORT FORMULA PREDICTS 83.33 mV');
    // FX6 2026-12-15: the scope reads the charge-and-drain model; the note carries the short formula's prediction.
    const weak = read16({ ...on, line: '60_hz', fault: 'weak_cap' }, 'P-P');
    assert.deepEqual([weak.v, weak.sub], ['722.4 mV', undefined]);
    assert.equal(M16.model16({ ...M16.START_16, ...on, line: '60_hz', fault: 'weak_cap' }).scene.scope.note, 'SHORT FORMULA PREDICTS 833.3 mV');
    assert.equal(read16({ ...on, line: '50_hz', load: '100_ma' }, 'P-P').v, '854.5 mV');
    assert.equal(M16.model16({ ...M16.START_16, ...on, line: '50_hz', load: '100_ma' }).scene.scope.note, 'SHORT FORMULA PREDICTS 1 V');
    const beyond = M16.model16({ ...M16.START_16, ...on, line: '50_hz', fault: 'weak_cap', load: '100_ma' });
    assert.deepEqual([beyond.bezel[0].v, beyond.scene.scope.voltsLabel], ['5.646 V', '1 V']);
    const spec = (o: AnyRec) => M16.model16({ ...M16.START_16, ...on, view: 'spectrum', line: '60_hz', ...o }).bezel;
    assert.deepEqual(spec({ fault: 'weak_cap' }).slice(0, 2).map((x: AnyRec) => [x.k, x.v, x.sub]), [['PEAKS', '29 PEAKS', 'LARGEST 183.7 mV'], ['FREQ', '120 Hz', 'LARGEST']]);
    assert.equal(spec({ fault: 'none' })[0].sub, 'LARGEST 18.72 mV');
    assert.deepEqual([read16({}, 'LOAD').v, read16({}, 'LOAD').sub], ['0 mA', 'SET 10 mA']);
    const reg = { ...on, view: 'regulator', volts: '9_v' };
    assert.equal(read16({ ...reg, load: '10_ma' }, 'HEAT').v, '40 mW');
    assert.equal(read16({ ...reg, load: '100_ma' }, 'HEAT').v, '400 mW');
    assert.equal(read16({ ...reg, load: '100_ma' }, 'OUT').v, '5 V');
    assert.equal(read16({ ...on, view: 'regulator', volts: '6_v', load: '10_ma' }, 'OUT').v, '4 V');
    assert.equal(read16({ ...on, view: 'regulator', volts: '6_v', load: '10_ma' }, 'HEAT').v, '20 mW');
    // every number on the page is one of these, as the readouts print them
    const quoted = new Set(tokens(JSON.stringify(GUIDE_16.screen)));
    assert.deepEqual([...quoted].sort(), ['0 mA', '1 V', '10 mA', '100 Hz', '100 mA', '100 mV', '120 Hz', '18.72 mV', '183.7 mV', '20 mW', '4 V', '40 mW', '400 mW', '5 V', '5.646 V', '50 Hz', '6 V', '60 Hz', '722.4 mV', '79.76 mV', '83.33 mV', '833.3 mV', '854.5 mV', '9 V', '95.31 mV'].sort());
    for (const opt of ['10 mA', '100 mA', '50 Hz', '60 Hz', '9 V', '6 V']) assert.ok(M16.CONTROLS_16.some((c: AnyRec) => c.options.some((o: AnyRec) => o.label === opt)), `${opt} is a key's own label`);
  });
  it('Lesson 17', () => {
    assert.equal(read17({ freq: '3_khz', filter: 'in' }, 'OUT'), '3 kHz');
    assert.equal(read17({ freq: '5_khz', filter: 'out' }, 'OUT'), '3 kHz');
    assert.equal(read17({ freq: '5_khz', filter: 'in' }, 'OUT'), 'FLAT');
    assert.equal(read17({}, 'RATE'), '8 kHz');
    assert.equal(read17({ level: 'too_hot' }, 'ADC'), 'OVER');
    assert.equal(read17({ level: 'too_hot' }, 'VOLUME'), '−6.02 dB');
    assert.equal(M17.model17({ ...M17.START_17, level: 'too_hot' }).scene.cutoffLabel, '4 kHz');
    const hot = M17.model17({ ...M17.START_17, level: 'too_hot' }).scene;
    assert.equal(L17.samplingGraph(hot, 'turned_down', PG.NARROW_PANEL_W, 150, 1).title, 'TURNED DOWN −6.02 dB');
    const quoted = new Set(tokens(JSON.stringify(GUIDE_17.screen)));
    assert.deepEqual([...quoted].sort(), ['−6.02 dB', '3 kHz', '4 kHz', '5 kHz', '8 kHz'].sort());
    const blocks = M17.model17({ ...M17.START_17, view: 'blocks', filter: 'out', level: 'too_hot' }).scene;
    assert.equal(blocks.chain.blocks.find((b: AnyRec) => b.id === 'aaf').sub, 'BYPASSED');
    assert.equal(blocks.chain.blocks.find((b: AnyRec) => b.id === 'adc').sub, 'OVER');
    assert.ok(blocks.clockStrip.taps.some((t: AnyRec) => t.label === 'TP3'));
  });
});

// ── 4. the layout ────────────────────────────────────────────────────────────

/** The panel on a 360 and on a 375 dp phone (the ruling's widths, from the kit, never retyped). */
const PHONE_WS = [PG.NARROW_PANEL_W, PG.PHONE_PANEL_W] as const;
/** Every whole height from a panel's least height up to 300 (rule 1). */
const upTo300 = (h0: number): number[] => Array.from({ length: 300 - Math.ceil(h0) + 1 }, (_, i) => Math.ceil(h0) + i);
/** Every phone size of a panel at text scale 1, then FULL SCREEN's 800 × 500 at 1.6 (rule 3). */
const sizesFrom = (h0: number): [number, number, number][] => [...PHONE_WS.flatMap((w) => upTo300(h0).map((h) => [w, h, 1] as [number, number, number])), [800, 500, 1.6]];
/** The ruling's least plot or scope screen on a two-panel view (dp). */
const PLOT_MIN = 70;

/** The scope as ScopePanel lays it out for Lesson 16's one trace. */
function scope16(s: AnyRec, w: number, h: number, ts: number): AnyRec {
  const e = PG.traceExtent(s.samples, s.voltsPerDiv, 0);
  return PG.scopeLayout(w, h, ts, { traces: [{ label: s.channel, scale: PG.voltsPerDivText(s.voltsPerDiv), zeroDiv: 0, endDiv: e.endDiv, offTop: e.offTop, offBottom: e.offBottom, ink: 'a' }], timeBase: PG.timePerDivText(s.timePerDiv), caption: s.caption, note: s.note, trigger: null });
}
/** A sampling graph as GraphPanel lays it out. */
function graph17(sc: AnyRec, gid: string, w: number, h: number, ts: number): AnyRec {
  const g = L17.samplingGraph(sc, gid, w, h, ts);
  const endY = (c: AnyRec) => [...c.points].reverse().find((p: AnyRec) => Number.isFinite(p.y))?.y;
  return PG.graphLayout(w, h, ts, { x: g.x, y: g.y }, { title: g.title, curves: g.curves.map((c: AnyRec) => ({ label: c.label, endY: endY(c), ink: c.ink })) });
}

describe('Lesson 16: the sheets, the heat mark and the scope', () => {
  const B = LABS[0];
  const all = combos(B).map((v) => B.model(v));
  it('every sheet: sheetProblems empty and no clash at 338 and 353 wide from its least height to 300, and 800 × 500', () => {
    const seen = new Set<string>();
    for (const m of all) {
      const key = JSON.stringify(m.scene.sheet);
      if (seen.has(key)) continue;
      seen.add(key);
      assert.deepEqual(sheetProblems(m.scene.sheet), [], key);
      for (const [w, h, ts] of sizesFrom(L16.SHEET_MIN_H_16)) assert.deepEqual(SG.labelClashes(SG.layoutSheet(m.scene.sheet, w, h, ts)), [], `${w} × ${h}: ${key}`);
    }
    assert.ok(seen.size >= 12);
  });
  it('the heat mark: shown with POWER ON in REGULATOR, its words on the sheet, a free spot beside them at every size', () => {
    for (const m of all) {
      if (m.scene.view !== 'regulator') continue;
      assert.equal(m.scene.heat.shown, m.keyHere[8], 'the heat mark key line follows the mark');
      if (!m.scene.heat.shown) {
        assert.ok(!m.scene.sheet.tags.some((t: AnyRec) => /^HEAT /.test(t.text)));
        continue;
      }
      assert.equal(m.scene.heat.words, `HEAT ${m.bezel.find((b: AnyRec) => b.k === 'HEAT').v}`);
      for (const [w, h, ts] of sizesFrom(L16.SHEET_MIN_H_16)) {
        const L = SG.layoutSheet(m.scene.sheet, w, h, ts);
        const r = L16.heatMarkSpot(L, m.scene.heat.words);
        assert.ok(r, `no free spot for the heat mark at ${w} × ${h}`);
        const word = L.labels.find((l: AnyRec) => l.text === m.scene.heat.words);
        const gap = Math.max(word.x - (r.x + r.w), r.x - (word.x + word.w), word.y - (r.y + r.h), r.y - (word.y + word.h));
        assert.ok(gap <= 3 * ts, 'the mark sits right beside its words');
      }
    }
  });
  it('the scope: clash-free at 338 and 353 wide from its least height to 300, divisions readable; flat line with POWER OFF, nothing when no number', () => {
    for (const m of all) {
      if (m.scene.view !== 'ripple') continue;
      const s = m.scene.scope;
      const e = PG.traceExtent(s.samples, s.voltsPerDiv, 0);
      for (const [w, h, ts] of sizesFrom(L16.SCOPE_MIN_H_16)) {
        const L = scope16(s, w, h, ts);
        assert.deepEqual(PG.labelClashes(L), [], `scope ${w} × ${h}: ${s.caption}`);
        assert.ok(L.divH >= PG.SCOPE.MIN_DIV, `scope ${w} × ${h}: a division ${L.divH.toFixed(1)} dp`);
      }
      assert.ok(!e.offTop && !e.offBottom, 'the ripple stays on the screen');
      if (s.withheld) assert.deepEqual(s.samples, []);
      else {
        assert.equal(s.samples.length, M16.SCOPE_16.points);
        const dt = s.trace.t[1] - s.trace.t[0];
        assert.ok(Math.abs(dt * M16.SCOPE_16.points - s.divsX * s.timePerDiv) < 1e-12, 'sample i sits at i ÷ N of the screen');
      }
      if (!m.scene.powered) assert.ok(s.samples.every((x: number) => x === 0));
      if (!s.withheld && m.scene.powered) assert.match(s.caption, new RegExp(`${s.ppLabel} P-P, ${s.freqLabel}`));
    }
  });
  it('a view has one or two panels: the sheet, and the scope in RIPPLE', () => {
    const src = read(`${DIR}/benches/lesson16.tsx`);
    assert.match(src, /id: 'drawing'/);
    assert.match(src, /id: 'scope'/);
  });
});

describe('Lesson 17: the graphs, the block strips and the card', () => {
  const B = LABS[1];
  const all = combos(B).map((v) => ({ v, m: B.model(v) }));
  it('the sampling graphs: clash-free at 338 and 353 wide from their least height to 300, the plot as GraphPanel lays it out, the dots on the samples', () => {
    const seen = new Set<string>();
    for (const { v, m } of all) {
      const sc = m.scene;
      if (sc.view !== 'sampling') continue;
      const key = `${v.freq} ${v.filter} ${v.level}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const ids = L17.samplingGraphIds(sc);
      assert.ok(ids.length + 1 <= 3, 'at most three panels');
      assert.equal(ids.length, sc.turnedDown ? 2 : 1);
      for (const gid of ids)
        for (const [w, h, ts] of sizesFrom(L17.GRAPH_MIN_H_17)) {
          const g = L17.samplingGraph(sc, gid, w, h, ts);
          assert.ok(g.curves.length >= 2 && g.curves.length <= 3);
          const endY = (c: AnyRec) => [...c.points].reverse().find((p: AnyRec) => Number.isFinite(p.y))?.y;
          const L = PG.graphLayout(w, h, ts, { x: g.x, y: g.y }, { title: g.title, curves: g.curves.map((c: AnyRec) => ({ label: c.label, endY: endY(c), ink: c.ink })) });
          assert.deepEqual(PG.labelClashes(L), [], `${key} ${gid} ${w} × ${h}`);
          const L0 = PG.graphLayout(w, h, ts, { x: g.x, y: g.y }, { title: g.title, curves: g.curves.map((c: AnyRec) => ({ label: c.label, ink: c.ink })) });
          assert.deepEqual(L.plot, L0.plot, 'the dots were sized on the plot GraphPanel draws');
          const dots = gid === 'turned_down' ? sc.turnedDown.dots : sc.dots;
          const samples = g.curves.find((c: AnyRec) => c.id === 'samples');
          assert.equal(samples.points.filter((p: AnyRec) => !Number.isFinite(p.x)).length, 1 + dots.t.length, 'one break between the FS lines, one before each dot');
          assert.equal(samples.points.filter((p: AnyRec) => Number.isFinite(p.y) && Math.abs(Math.abs(p.y) - sc.fullScaleVolts) < 1e-12 && (p.x === sc.tRange[0] || p.x === sc.tRange[1])).length >= 4, true, 'the FS lines run edge to edge at ± full scale');
        }
      const rec = L17.samplingGraph(sc, 'recorded', PG.NARROW_PANEL_W, 150, 1);
      assert.deepEqual(rec.curves.map((c: AnyRec) => [c.id, c.ink, !!c.dashed]), [['rebuilt', 'c', false], ['input', 'a', true], ['samples', 'b', false]], 'the key: dashed line in, solid line rebuilt, dots and FS lines');
      if (sc.clipped) assert.ok(sc.dots.v.some((x: number) => x === sc.fullScaleVolts), 'TOO HOT: the dots sit on the FS line');
    }
    assert.equal(seen.size, 12);
  });
  it('the block strips: clash-free at 338 and 353 wide from their least height to 300; BYPASSED, OVER, lit block and probe as the model says', () => {
    const seen = new Set<string>();
    for (const { m } of all) {
      const sc = m.scene;
      if (sc.view !== 'blocks') continue;
      const key = JSON.stringify([sc.chain, sc.clockStrip]);
      if (seen.has(key)) continue;
      seen.add(key);
      for (const [w, h, ts] of sizesFrom(PG.minHeight('blocks')).slice(0, -1)) assert.deepEqual(PG.labelClashes(PG.blocksLayout(w, h, ts, sc.chain.blocks, sc.chain.taps)), [], `chain at ${w} × ${h}`);
      for (const [w, h, ts] of sizesFrom(L17.CLOCK_MIN_H_17).slice(0, -1)) assert.deepEqual(PG.labelClashes(PG.blocksLayout(w, h, ts, sc.clockStrip.blocks, sc.clockStrip.taps)), [], `clock at ${w} × ${h}`);
      for (const [w, h, ts] of [[800, 500, 1.6]] as [number, number, number][]) {
        assert.deepEqual(PG.labelClashes(PG.blocksLayout(w, h * 0.45, ts, sc.chain.blocks, sc.chain.taps)), []);
        assert.deepEqual(PG.labelClashes(PG.blocksLayout(w, h * 0.25, ts, sc.clockStrip.blocks, sc.clockStrip.taps)), []);
      }
      const lit = [...sc.chain.active, ...sc.clockStrip.active];
      assert.deepEqual(lit, sc.highlight ? [sc.highlight.block] : []);
      const probe = sc.chain.probeAt ?? sc.clockStrip.probeAt;
      assert.equal(probe, sc.highlight ? sc.highlight.testPoint.toLowerCase() : null);
      for (const s of [sc.chain, sc.clockStrip]) if (s.probeAt) assert.ok(s.taps.some((t: AnyRec) => t.id === s.probeAt), 'the probe touches a test point on its own strip');
    }
    assert.ok(seen.size >= 8);
  });
  it('the card: dimmed in SAMPLING, live in BLOCKS, its words from the model, at most four rows', () => {
    for (const { v, m } of all) {
      const c = m.scene.card;
      assert.equal(c.active, v.view === 'blocks');
      const rows = [c.head, c.text, c.evidenceLine, c.resultLine, c.againLine].filter(Boolean);
      assert.ok(rows.length >= 2 && rows.length <= 4, `${rows.length} rows: ${JSON.stringify(v)}`);
      for (const r of rows) assert.doesNotMatch(r, /NaN|undefined|null/);
      if (v.view === 'blocks' && c.stateId === 'e17_all_found') assert.match(c.againLine, /pick NONE on BLOCK/);
      if (v.view === 'sampling') {
        // the lead's browser finding (2026-12-15): no symptom and no numbers in SAMPLING, one plain line only
        assert.deepEqual(rows, ['SYMPTOM CARDS', M17.SAMPLING_CARD_LINE], JSON.stringify(v));
        assert.deepEqual(tokens(rows.join(' ')), []);
        assert.equal(m.keyHere.slice(0, 9).some(Boolean), false, 'the block KEY lines stay dimmed in SAMPLING');
      }
    }
  });
});

describe('the width ruling (2026-12-15): 338 × 255 and 353 × 255 stages, whole bezel values at 338', () => {
  const stageOf = (w: number, minScene: number, keyLabels: readonly string[]) => {
    const split = splitStage(w, 255, 1, keyLabels.length, keyLabels, sceneFloor(255, minScene));
    return sceneFit(split.scene.h, minScene);
  };
  const keyOf = (L: AnyRec): string[] => L.figure.key.map((k: AnyRec) => k.label ?? k.text ?? String(k));
  it('Lesson 16 RIPPLE (the sheet over the scope): the panels keep their least heights and the scope screen is at least 70 dp', () => {
    const m = M16.model16({ ...M16.START_16, view: 'ripple', power: 'on' });
    const minScene = L16.SHEET_MIN_H_16 + L16.SCOPE_MIN_H_16;
    for (const w of PHONE_WS) {
      assert.ok(stageOf(w, minScene, keyOf(LESSON_16)).full >= minScene, 'a short glass scrolls; it never squeezes a panel');
      const L = scope16(m.scene.scope, w, L16.SCOPE_MIN_H_16, 1);
      assert.ok(L.grat.h >= PLOT_MIN, `scope screen ${L.grat.h.toFixed(1)} dp at ${w} × ${L16.SCOPE_MIN_H_16}`);
    }
  });
  it('Lesson 17 SAMPLING (the graph over the card): the plot is at least 70 dp in every state, at the panel\'s least height', () => {
    for (const freq of ['1_khz', '3_khz', '5_khz'])
      for (const filter of ['in', 'out']) {
        const sc = M17.model17({ ...M17.START_17, view: 'sampling', freq, filter }).scene;
        assert.equal(L17.samplingGraphIds(sc).length, 1, 'LEVEL NORMAL: two panels');
        for (const w of PHONE_WS) {
          const fit = stageOf(w, L17.GRAPH_MIN_H_17 + L17.CARD_MIN_H_17, keyOf(LESSON_17));
          assert.ok(fit.full >= L17.GRAPH_MIN_H_17 + L17.CARD_MIN_H_17);
          const L = graph17(sc, 'recorded', w, L17.GRAPH_MIN_H_17, 1);
          assert.ok(L.plot.h >= PLOT_MIN, `plot ${L.plot.h.toFixed(1)} dp at ${w} × ${L17.GRAPH_MIN_H_17} (${freq}, filter ${filter})`);
        }
      }
  });
  it('the scope and the card: least heights as measured at 338 (card: four one-line rows and its padding)', () => {
    const inner = PG.NARROW_PANEL_W - 12 - 2;
    for (const { m } of combos(LABS[1]).map((v) => ({ m: LABS[1].model(v) }))) {
      const c = m.scene.card;
      // Oswald and Barlow capitals at no more than 0.55 em, the mono evidence line at 0.6 em: each row fits one line
      for (const [t, fs, em] of [[c.head, 10, 0.6], [c.text, 11, 0.55], [c.evidenceLine, 10, 0.6], [c.resultLine, 10, 0.6], [c.againLine, 10, 0.55]] as [string | null, number, number][])
        if (t) assert.ok([...t].length * fs * em <= inner, `"${t}" wraps at ${PG.NARROW_PANEL_W}`);
    }
    assert.ok(L17.CARD_MIN_H_17 >= 13 + 14.3 + 13 + 13 + 12 + 2);
  });
  /** BezelReadouts' own measure (as the lead's Lesson 2 and 3 tests take it): Share Tech Mono at 0.6 em, the value at
   *  13.5 pt and the sub line at 11 pt, 16 px of padding and 1 px of border, 1.2 px to spare; the 338 dp panel leaves
   *  about 319 dp of cells (five cells about 64 dp each). */
  const STRIP = PG.NARROW_PANEL_W - 19;
  const fitsCell = (text: string, size: number, cellW: number) => [...text].length * size * 0.6 <= cellW - 17 - 1.2;
  for (const [n, B] of [[16, LABS[0]], [17, LABS[1]]] as [number, AnyRec][])
    it(`L${n}: every bezel value and sub line the model can show fits whole in its cell at ${PG.NARROW_PANEL_W} wide`, () => {
      for (const v of combos(B)) {
        const bz = B.model(v).bezel;
        assert.ok(bz.length <= 5);
        const total = bz.reduce((a: number, b: AnyRec) => a + (b.flex ?? 1), 0);
        for (const b of bz) {
          const cellW = (STRIP * (b.flex ?? 1)) / total;
          assert.ok(fitsCell(b.v, 13.5, cellW), `${b.k} "${b.v}" in ${cellW.toFixed(1)} px (${JSON.stringify(v)})`);
          if (b.sub) assert.ok(fitsCell(b.sub, 11, cellW), `${b.k} sub "${b.sub}" in ${cellW.toFixed(1)} px (${JSON.stringify(v)})`);
        }
      }
    });
});

// ── 5. the source ratchet ────────────────────────────────────────────────────

describe('the drawing half decides nothing', () => {
  for (const n of [16, 17]) {
    it(`benches/lesson${n}.tsx: no Math, no engine import, no number formatting, the model's words unchanged`, () => {
      const src = read(`${DIR}/benches/lesson${n}.tsx`);
      const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
      assert.doesNotMatch(code, /\bMath\./);
      assert.doesNotMatch(code, /from '\.\.\/engine\//);
      assert.doesNotMatch(code, /\bfmt[A-Z]\w*\(|toFixed|toPrecision|toLocaleString|Intl\./);
      assert.match(code, new RegExp(`const m = model${n}\\(v\\);\\s*return \\{ states: m\\.states, bezel: m\\.bezel, summary: m\\.summary, keyHere: m\\.keyHere, panels: panels${n}\\(m\\.scene\\) \\};`));
      const keyBlock = new RegExp(`const KEY_CELLS_${n}: readonly KeyCell\\[\\] = \\[([\\s\\S]*?)\\n\\];`).exec(code)![1];
      const cells = keyBlock.split('\n').filter((l) => /^ {2}[^ }]/.test(l));
      const lesson = n === 16 ? LESSON_16 : LESSON_17;
      assert.equal(cells.length, lesson.figure.key.length, 'one KEY cell per figure.key line');
      for (const c of cells) assert.match(c, /keySwatch|panelSwatch|blockCell|swatch: <|^ {2}\{$/, `a KEY cell is a drawn mark: ${c}`);
    });
  }
  // One kind of line ending per file, never mixed. A Windows checkout (core.autocrlf=true) writes CRLF, so the
  // working copy is not required to be LF; git stores LF either way (found on a clean worktree, 2026-12-20).
  it('every file this pass wrote has one kind of line ending', () => {
    for (const f of ['benches/lesson16.tsx', 'benches/lesson17.tsx', 'benches/lesson16Layout.ts', 'benches/lesson17Layout.ts', 'benches/lesson16Model.ts', 'benches/lesson17Model.ts', 'data/lesson16.ts', 'data/lesson17.ts', 'pages/guides/guide16.ts', 'pages/guides/guide17.ts'])
      assert.ok(oneLineEnding(readFileSync(join(ROOT, DIR, f), 'utf8')), `${f} mixes CRLF and LF line endings`);
  });
});

describe('Lesson 17: a BLOCK step reached on another symptom says how to bring the card to it (bug hunt 2, 2026-12-16)', () => {
  const B = LABS[1];
  const steps = finished(B).steps;
  const RIGHT: Record<number, string> = { 1: 'filter', 2: 'converter', 3: 'clock', 4: 'output' };
  const OWN: Record<string, string> = { pick_filter: 'filter', pick_converter: 'converter', pick_clock: 'clock', pick_output: 'output' };
  it('from every card position, following the card (the DO, or the failing requirement’s words) finishes each BLOCK step', async () => {
    const { stepRule } = await import('../src/features/lab/walkthrough/flow.ts');
    let runs = 0;
    for (const [id, own] of Object.entries(OWN)) {
      const step = steps.find((s: AnyRec) => s.id === `ew.17.${id}`);
      assert.ok(step?.requires?.length, `${id} has requirements`);
      for (const symptom of [1, 2, 3, 4, 5]) {
        for (const last of ['none', 'right', 'wrong']) {
          // Only positions the card can reach: a right pick leaves BLOCK on that block and moves past symptom 1; a
          // wrong pick leaves BLOCK on a wrong block and is not possible once all four are traced.
          if (symptom === 1 && last === 'right') continue;
          if (symptom === 5 && last === 'wrong') continue;
          const block = last === 'right' ? RIGHT[symptom - 1]! : last === 'wrong' ? RIGHT[symptom === 1 ? 2 : 1]! : 'none';
          let v: Values = { ...M17.START_17, view: 'blocks', symptom, last, block };
          v = { ...v, card: M17.cardStep(v) };
          let done = false;
          for (let pick = 0; pick < 14 && !done; pick++) {
            const ws = walkState(B, v);
            if (holds(stepRule(step), ws)) { done = true; break; }
            const failing = step.requires.find((r: AnyRec) => !holds(r.rule, ws));
            const s = M17.symptomOf(v);
            // The card shows the failing requirement's words: pick the right block for the symptom shown, or NONE
            // once all four are traced. With none failing it shows the step's DO: pick the step's own block.
            const choice = failing ? (s >= M17.ALL_TRACED ? 'none' : RIGHT[s]!) : own;
            if (!failing && v.block === own) {
              // The DO is already done and the step still does not count: a dead end with no words.
              assert.fail(`${id} from symptom ${symptom} / ${last}: the DO is met, no requirement fails, step not done`);
            }
            v = change(B, v, 'block', choice)!;
            if (!failing) {
              assert.ok(holds(stepRule(step), walkState(B, v)), `${id} from symptom ${symptom} / ${last}: following the DO did not finish the step`);
              done = true;
            }
          }
          assert.ok(done, `${id} from symptom ${symptom} / ${last}: not finished in 14 picks`);
          runs++;
        }
      }
    }
    assert.equal(runs, 4 * 13);
  });
  it('the requirement words fit the card and name BLOCK; card is symptom × 2, less 1 after a right pick', () => {
    for (const id of Object.keys(OWN)) {
      const req = steps.find((s: AnyRec) => s.id === `ew.17.${id}`).requires;
      // BLOCK works only in the BLOCKS view and requirement lines lead the card, so the view is asked first.
      assert.deepEqual(req[0].rule, { param: 'view', eq: 'blocks' }, `${id}: the BLOCKS view is the first requirement`);
      for (const r of req.slice(1)) {
        assert.ok(r.restore.length <= 200, `${id}: ${r.restore.length} chars`);
        assert.match(r.restore, /^To (reach|go back to) the symptom card for .+, tap BLOCK and pick/);
        assert.deepEqual(r.tap, ['key:block']);
      }
    }
    assert.equal(M17.START_17.card, 2);
    let v: Values = { ...M17.START_17, view: 'blocks' };
    v = change(B, v, 'block', 'filter')!;
    assert.deepEqual([v.symptom, v.last, v.card], [2, 'right', 3]);
    v = change(B, v, 'block', 'clock')!;
    assert.deepEqual([v.symptom, v.last, v.card], [2, 'wrong', 4]);
  });
});
