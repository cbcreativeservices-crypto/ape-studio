/**
 * Grounding & Electrical Fundamentals Lab — Phase 3 simulation engines
 * (src/screens/lab/grounding/engine). Pins every numeric example in the
 * handoff spec (§4 L1, §6 L3, §7 L4, §9 L6, §12 L9, §16 capstone, §18
 * matrix): refusals for NaN / negative / out-of-range input (D53), no
 * "safe" verdict anywhere, the six capstone cases, and that every state id
 * a mapping function returns exists in the lesson data.
 *
 * The L1 engine CALLS the Calculator Lab's ohmspower/pFromVZ, whose files use
 * extensionless imports, so this file registers the same resolve hook as the
 * calc tests (test/calcAmpacity_20261004.test.ts) and loads the engines
 * dynamically after it.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && !/\.[cm]?[jt]s$/.test(specifier)) {
      const candidate = new URL(specifier + '.ts', context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const ENGINE = '../src/screens/lab/grounding/engine/';
const { idealResistiveLoad, shortCircuitDemo, lesson01StateId, L01_TRACE_STATE_IDS } = await import(`${ENGINE}idealResistiveLoad.ts`);
const { evaluateDistribution, continuousLoadCheck, evaluateLesson03, lesson03StateId, L03_EQUIPMENT, VERDICT_LABEL } = await import(
  `${ENGINE}evaluateDistribution.ts`
);
const { evaluateFaultScenario, lesson04StateId, FAULT_CASES } = await import(`${ENGINE}evaluateFaultScenario.ts`);
const { differentialSignal, noiseTrace, sineTrace, lesson06StateId, SOURCE_TYPES, SOURCE_EXPLANATION } = await import(
  `${ENGINE}differentialSignal.ts`
);
const { evaluateRouting, chooseRoute, lesson09CardId, L09_ROUTES, L09_BALANCE_OPTIONS, RISK_LABEL } = await import(`${ENGINE}evaluateRouting.ts`);
const { evaluateCapstone, recordCapstonePass, CAPSTONE_PASS_MIN_CORRECT } = await import(`${ENGINE}evaluateCapstone.ts`);
const { WORKSPACES_LEVELS } = await import('../src/screens/lab/calc/workspaces/levels.ts');
const { LESSON_01 } = await import('../src/screens/lab/grounding/data/lesson01.ts');
const { LESSON_03 } = await import('../src/screens/lab/grounding/data/lesson03.ts');
const { LESSON_04 } = await import('../src/screens/lab/grounding/data/lesson04.ts');
const { LESSON_06 } = await import('../src/screens/lab/grounding/data/lesson06.ts');
const { LESSON_09 } = await import('../src/screens/lab/grounding/data/lesson09.ts');
const { CAPSTONE } = await import('../src/screens/lab/grounding/data/capstone.ts');
const { CAPSTONE_UNIT } = await import('../src/screens/lab/grounding/units.ts');

type AnyRec = Record<string, any>;

const stateIds = (lesson: AnyRec): Set<string> => new Set((lesson.interaction.states ?? []).map((s: AnyRec) => s.id));
const stateOf = (lesson: AnyRec, id: string): AnyRec => lesson.interaction.states.find((s: AnyRec) => s.id === id);
const cardIds = (lesson: AnyRec): Set<string> => new Set((lesson.interaction.cards ?? []).map((c: AnyRec) => c.id));

/** Every string anywhere in a value. */
function strings(v: unknown, out: string[] = []): string[] {
  if (typeof v === 'string') out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => strings(x, out));
  else if (v && typeof v === 'object') Object.values(v).forEach((x) => strings(x, out));
  return out;
}

/** Engine outputs collected across the file, checked for "safe" at the end. */
const OUTPUTS: unknown[] = [];
const keep = <T>(x: T): T => {
  OUTPUTS.push(x);
  return x;
};

const engineSrc = (f: string) =>
  readFileSync(new URL(`${ENGINE}${f}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

// ─────────────────────────────────────────────────────────────────────────────
describe('L1 idealResistiveLoad (spec §4)', () => {
  it('6 V / 100 Ω closed = 0.06 A = 60 mA and 0.36 W', () => {
    const r = keep(idealResistiveLoad(6, 100, true));
    assert.equal(r.ok, true);
    assert.equal(r.amps, 0.06);
    assert.equal(r.mA, 60);
    assert.equal(r.watts, 0.36);
  });
  it('12 V / 100 Ω closed = 0.12 A and 1.44 W', () => {
    const r = keep(idealResistiveLoad(12, 100, true));
    assert.equal(r.amps, 0.12);
    assert.equal(r.mA, 120);
    assert.equal(r.watts, 1.44);
  });
  it('12 V / 1000 Ω closed = 0.012 A (12 mA) and 0.144 W (lesson01 more_r caption)', () => {
    const r = keep(idealResistiveLoad(12, 1000, true));
    assert.equal(r.amps, 0.012);
    assert.equal(r.mA, 12);
    assert.equal(r.watts, 0.144);
  });
  it('open switch: 0 A load current, 0 W, but the battery keeps its voltage', () => {
    const r = keep(idealResistiveLoad(6, 100, false));
    assert.equal(r.ok, true);
    assert.equal(r.amps, 0);
    assert.equal(r.mA, 0);
    assert.equal(r.watts, 0);
    assert.equal(r.sourceVolts, 6);
  });
  it('increasing R lowers I at constant V', () => {
    let last = Infinity;
    for (const ohms of [10, 22, 47, 100, 220, 470, 1000]) {
      const r = idealResistiveLoad(9, ohms, true);
      assert.ok(r.amps < last, `${ohms} Ω`);
      last = r.amps;
    }
  });
  it('the numbers ARE the shared calculator’s (ohmspower / pFromVZ), not a copy', () => {
    const fn = WORKSPACES_LEVELS.find((w: AnyRec) => w.id === 'ohmspower').functions.find((f: AnyRec) => f.key === 'pFromVZ');
    for (const [v, z] of [[1, 10], [7, 330], [12, 47], [3.3, 680]]) {
      const out = fn.compute({ vrms: v, z });
      const r = idealResistiveLoad(v, z, true);
      const rel = (a: number, b: number) => Math.abs(a - b) / Math.abs(b);
      assert.ok(rel(r.amps, out.find((o: AnyRec) => o.label === 'CURRENT').value) < 1e-11, `${v} V / ${z} Ω current`);
      assert.ok(rel(r.watts, out.find((o: AnyRec) => o.label === 'POWER').value) < 1e-11, `${v} V / ${z} Ω power`);
    }
    const src = engineSrc('idealResistiveLoad.ts');
    assert.match(src, /from '\.\.\/\.\.\/calc\/workspaces\/levels\.ts'/);
    assert.match(src, /'pFromVZ'/);
    assert.doesNotMatch(src, /volts\s*\/\s*ohms|\/\s*ohms\b/, 'no local V ÷ R copy');
  });
  it('refuses NaN, R ≤ 0 and out-of-range values in words, never as a number', () => {
    const cases: [number, number, string][] = [
      [NaN, 100, 'not_a_number'],
      [6, NaN, 'not_a_number'],
      [Infinity, 100, 'not_a_number'],
      [6, 0, 'resistance_zero_or_negative'],
      [6, -100, 'resistance_zero_or_negative'],
      [-6, 100, 'volts_out_of_range'],
      [0.5, 100, 'volts_out_of_range'],
      [13, 100, 'volts_out_of_range'],
      [6, 5, 'ohms_out_of_range'],
      [6, 2000, 'ohms_out_of_range'],
    ];
    for (const [v, o, reason] of cases) {
      for (const closed of [true, false]) {
        const r = keep(idealResistiveLoad(v, o, closed));
        assert.equal(r.ok, false, `${v} V / ${o} Ω`);
        assert.equal(r.reason, reason, `${v} V / ${o} Ω`);
        assert.equal('amps' in r, false);
        assert.ok(r.message.length > 10);
        assert.doesNotMatch(r.message, /NaN|Infinity|undefined/);
      }
    }
  });
  it('the short circuit is a separate warning state, never 0 Ω division', () => {
    const s = keep(shortCircuitDemo());
    assert.equal(s.stateId, 'short');
    assert.equal(s.currentLimited, true);
    assert.equal(s.showsNumber, false);
    assert.equal(lesson01StateId({ volts: 6, ohms: 100, switchClosed: true, short: true }), 'short');
  });
  it('maps controls to the lesson01 state ids', () => {
    assert.equal(lesson01StateId({ volts: 6, ohms: 100, switchClosed: true }), 'ex_6v_100');
    assert.equal(lesson01StateId({ volts: 12, ohms: 100, switchClosed: true }), 'ex_12v_100');
    assert.equal(lesson01StateId({ volts: 12, ohms: 1000, switchClosed: true }), 'more_r');
    assert.equal(lesson01StateId({ volts: 7, ohms: 330, switchClosed: true }), 'closed');
    assert.equal(lesson01StateId({ volts: 6, ohms: 100, switchClosed: false }), 'open');
    assert.equal(lesson01StateId({ volts: 6, ohms: 0, switchClosed: true }), null);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
describe('L3 evaluateDistribution (spec §6)', () => {
  const ALL_A = Object.fromEntries(L03_EQUIPMENT.map((e: AnyRec) => [e.id, 'A']));
  const FOUR = { mixer: 'A', stage_box: 'A', speaker_1: 'A', speaker_2: 'A' };
  const circ = (r: AnyRec, id: string) => r.circuits.find((c: AnyRec) => c.id === id);

  it('all six cards: 18.7 A of equipment, 20.7 A with the existing 2 A, exceeds 15 A', () => {
    const r = keep(evaluateLesson03({ placements: ALL_A, stripB: '20', upstream: 'verified' }));
    assert.equal(r.ok, true);
    const a = circ(r, 'A');
    assert.equal(a.equipmentA, 18.7);
    assert.equal(a.totalA, 20.7);
    assert.equal(a.limitingRatingA, 15);
    assert.equal(a.verdict, 'exceeds');
  });
  it('first four: 8.7 A, 10.7 A with the existing load, within the stated ratings', () => {
    const a = circ(keep(evaluateLesson03({ placements: FOUR, stripB: '20', upstream: 'verified' })), 'A');
    assert.equal(a.equipmentA, 8.7);
    assert.equal(a.totalA, 10.7);
    assert.equal(a.verdict, 'within_stated_ratings');
  });
  it('first five: 14.7 A looks like it fits, but the existing 2 A makes 16.7 A: exceeds', () => {
    const a = circ(keep(evaluateLesson03({ placements: { ...FOUR, sub: 'A' }, stripB: '20', upstream: 'verified' })), 'A');
    assert.equal(a.equipmentA, 14.7);
    assert.equal(a.totalA, 16.7);
    assert.equal(a.verdict, 'exceeds');
  });
  it('split: A 10.7 of 15 A, B 10 of 20 A, both within', () => {
    const r = keep(evaluateLesson03({ placements: { ...FOUR, sub: 'B', lighting: 'B' }, stripB: '20', upstream: 'verified' }));
    assert.equal(circ(r, 'A').totalA, 10.7);
    assert.equal(circ(r, 'B').totalA, 10);
    assert.equal(circ(r, 'B').limitingRatingA, 20);
    assert.equal(circ(r, 'A').verdict, 'within_stated_ratings');
    assert.equal(circ(r, 'B').verdict, 'within_stated_ratings');
  });
  it('a 20 A circuit through a 15 A strip is limited to 15 A (speakers moved too: 17 A exceeds)', () => {
    const b = circ(keep(evaluateLesson03({ placements: { ...FOUR, sub: 'B', lighting: 'B' }, stripB: '15', upstream: 'verified' })), 'B');
    assert.equal(b.limitingRatingA, 15);
    assert.equal(b.limitedBy, 'strip');
    assert.equal(b.verdict, 'within_stated_ratings');
    const b2 = circ(
      keep(evaluateLesson03({ placements: { mixer: 'A', stage_box: 'A', speaker_1: 'B', speaker_2: 'B', sub: 'B', lighting: 'B' }, stripB: '15', upstream: 'verified' })),
      'B',
    );
    assert.equal(b2.totalA, 17);
    assert.ok(b2.totalA < 20, 'under the breaker …');
    assert.equal(b2.verdict, 'exceeds', '… but over the strip');
  });
  it('unknown upstream loads: NOT VERIFIED and no total', () => {
    const r = keep(evaluateLesson03({ placements: FOUR, stripB: '20', upstream: 'unknown' }));
    for (const c of r.circuits) {
      assert.equal(c.verdict, 'not_verified');
      assert.equal(c.totalA, null);
    }
    assert.equal(VERDICT_LABEL.not_verified, 'NOT VERIFIED');
  });
  it('continuous teaching check: 10 A continuous + 3 A = 15.5 A, fails an ordinary 15 A circuit (plain sum 13 A passes)', () => {
    const c = keep(continuousLoadCheck(10, 3, 15));
    assert.equal(c.equivalentA, 15.5);
    assert.equal(c.verdict, 'exceeds');
    const r = keep(
      evaluateDistribution({
        circuits: [{ id: 'X', ratingA: 15, verified: true, existingLoadA: 0 }],
        equipment: [
          { id: 'amp_rack', amps: 10 },
          { id: 'misc', amps: 3 },
        ],
        placements: { amp_rack: 'X', misc: 'X' },
        continuous: { equipmentIds: ['amp_rack'] },
      }),
    );
    const x = r.circuits[0];
    assert.equal(x.totalA, 13);
    assert.equal(x.verdict, 'within_stated_ratings');
    assert.equal(x.continuous.continuousA, 10);
    assert.equal(x.continuous.noncontinuousA, 3);
    assert.equal(x.continuous.equivalentA, 15.5);
    assert.equal(x.continuous.verdict, 'exceeds');
    assert.equal(continuousLoadCheck(8, 4, 15).verdict, 'within_stated_ratings'); // 14 A
    assert.equal(continuousLoadCheck(NaN, 3, 15), null);
    assert.equal(continuousLoadCheck(10, -3, 15), null);
  });
  it('refuses NaN, negative and impossible inputs', () => {
    const base = { circuits: [{ id: 'A', ratingA: 15, verified: true, existingLoadA: 0 }], placements: {}, equipment: [{ id: 'm', amps: 1 }] };
    const bad: [AnyRec, string][] = [
      [{ ...base, equipment: [{ id: 'm', amps: NaN }] }, 'invalid_current'],
      [{ ...base, equipment: [{ id: 'm', amps: -1 }] }, 'invalid_current'],
      [{ ...base, circuits: [{ id: 'A', ratingA: 0, verified: true, existingLoadA: 0 }] }, 'invalid_rating'],
      [{ ...base, circuits: [{ id: 'A', ratingA: NaN, verified: true, existingLoadA: 0 }] }, 'invalid_rating'],
      [{ ...base, circuits: [{ id: 'A', ratingA: 20, verified: true, existingLoadA: 0, strip: { ratingA: -15 } }] }, 'invalid_rating'],
      [{ ...base, circuits: [{ id: 'A', ratingA: 15, verified: true, existingLoadA: -2 }] }, 'invalid_current'],
      [{ ...base, placements: { m: 'Z' } }, 'unknown_circuit'],
      [{ ...base, placements: { ghost: 'A' } }, 'unknown_equipment'],
    ];
    for (const [input, reason] of bad) {
      const r = keep(evaluateDistribution(input));
      assert.equal(r.ok, false, reason);
      assert.equal(r.reason, reason);
    }
  });
  it('maps layouts to the lesson03 state ids', () => {
    assert.equal(lesson03StateId({ placements: ALL_A, stripB: '20', upstream: 'verified' }), 'all_on_a');
    assert.equal(lesson03StateId({ placements: FOUR, stripB: '20', upstream: 'verified' }), 'first_four');
    assert.equal(lesson03StateId({ placements: { ...FOUR, sub: 'A' }, stripB: '20', upstream: 'verified' }), 'first_five');
    assert.equal(lesson03StateId({ placements: { ...FOUR, sub: 'B', lighting: 'B' }, stripB: '20', upstream: 'verified' }), 'split');
    assert.equal(lesson03StateId({ placements: { ...FOUR, sub: 'B', lighting: 'B' }, stripB: '15', upstream: 'verified' }), 'strip_limit');
    assert.equal(lesson03StateId({ placements: FOUR, stripB: '20', upstream: 'unknown' }), 'not_verified');
    assert.equal(lesson03StateId({ placements: { mixer: 'B' }, stripB: '20', upstream: 'verified' }), null);
  });
  it('a state with an alert in lesson03 is one the engine calls exceeds / not verified', () => {
    assert.ok(stateOf(LESSON_03, 'all_on_a').alert);
    assert.ok(stateOf(LESSON_03, 'first_five').alert);
    assert.ok(stateOf(LESSON_03, 'not_verified').alert);
    assert.equal(stateOf(LESSON_03, 'first_four').alert, undefined);
    assert.equal(stateOf(LESSON_03, 'split').alert, undefined);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
describe('L4 evaluateFaultScenario (spec §7)', () => {
  it('normal: load current on L/N only, PE carries no load current, no alert', () => {
    const r = keep(evaluateFaultScenario('normal'));
    assert.equal(r.loadPath, 'carries_current');
    assert.equal(r.peCarriesLoadCurrent, false);
    assert.equal(r.faultPath, 'none');
    assert.equal(r.stopWork, false);
    assert.equal(r.protectionMayOperate, false);
  });
  it('fault with PE intact: fault current via chassis and PE back to the source; protection MAY operate; metal not guaranteed harmless', () => {
    const r = keep(evaluateFaultScenario('fault_pe'));
    assert.equal(r.faultPath, 'chassis_pe_to_source');
    assert.equal(r.protectionMayOperate, true);
    assert.equal(r.exposedMetalMayBeEnergized, true);
    assert.ok(r.notes.some((n: string) => /back to the source/.test(n)));
    assert.ok(!r.notes.some((n: string) => /vanish/i.test(n)));
  });
  it('PE missing: no protective path, metal may stay energized, stop-work alert', () => {
    const r = keep(evaluateFaultScenario('pe_missing'));
    assert.equal(r.faultPath, 'no_protective_path');
    assert.equal(r.exposedMetalMayBeEnergized, true);
    assert.equal(r.protectionMayOperate, false);
    assert.equal(r.stopWork, true);
  });
  it('Class II: a separate intact design without PE, not a Class I with ground missing', () => {
    const r = keep(evaluateFaultScenario('class2'));
    assert.equal(r.construction, 'class2');
    assert.equal(r.faultPath, 'none');
    assert.equal(r.stopWork, false);
  });
  it('stop-work cases, and the intact-PE fault (owner G-05, 2026-12-25), carry the lesson04 alert, and every case is a lesson04 state', () => {
    for (const c of FAULT_CASES) {
      const r = evaluateFaultScenario(c);
      assert.ok(stateIds(LESSON_04).has(r.stateId), c);
      assert.equal(lesson04StateId(c), c);
      const alert = stateOf(LESSON_04, r.stateId).alert;
      assert.equal(r.stopWork || c === 'fault_pe', Boolean(alert), c);
      if (alert) assert.match(alert, /^STOP WORK\. Do not touch the equipment/, c);
      assert.ok(!strings(r).some((s) => /\d+\s*(mA|A|V)\b/.test(s)), `${c}: no shock numbers`);
    }
  });
  it('refuses an unknown case', () => {
    const r = keep(evaluateFaultScenario('ground_lift'));
    assert.equal(r.ok, false);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
describe('L6 differentialSignal (spec §9)', () => {
  it('V+ = 0.5s + n, V− = −0.5s + n → out = s exactly', () => {
    for (const [s, n] of [[0.8, 0.3], [1, 1], [-0.4, 0.9], [0.3, 0.7], [0, 0.5]]) {
      const r = keep(differentialSignal(s, n, 0, 'differential'));
      assert.equal(r.vPlus, Number((0.5 * s + n).toPrecision(12)));
      assert.equal(r.vMinus, Number((-0.5 * s + n).toPrecision(12)));
      assert.equal(r.out, s, `s=${s} n=${n}`);
    }
  });
  it('a seeded noise trace cancels exactly on a whole sine trace', () => {
    const s = sineTrace(256, 3);
    const n = noiseTrace(256, 1, 42);
    const r = keep(differentialSignal(s, n, 0, 'differential'));
    assert.equal(r.ok, true);
    assert.deepEqual(r.out, s);
  });
  it('a 5 % mismatch leaves a residual: out = s + 0.05n (lesson06 mismatch caption)', () => {
    const r = keep(differentialSignal(0.8, 0.3, 0.05, 'differential'));
    assert.equal(r.vPlus, 0.715);
    assert.equal(r.vMinus, -0.1);
    assert.equal(r.out, 0.815);
    assert.notEqual(r.out, 0.8);
  });
  it('impedance-balanced: V+ = s + n, V− = n → out = s (balanced, not unbalanced)', () => {
    const r = keep(differentialSignal(0.8, 0.3, 0, 'impedance_balanced'));
    assert.equal(r.vPlus, 1.1);
    assert.equal(r.vMinus, 0.3);
    assert.equal(r.out, 0.8);
    assert.match(SOURCE_EXPLANATION.impedance_balanced, /balanced line/);
  });
  it('unbalanced: the noise has no partner, out = s + n, and it is explained', () => {
    const r = keep(differentialSignal(0.8, 0.3, 0, 'unbalanced'));
    assert.equal(r.out, 1.1);
    assert.match(SOURCE_EXPLANATION.unbalanced, /no matching partner/);
  });
  it('refuses NaN, out-of-range mismatch, unknown source and unequal traces', () => {
    const bad: [unknown[], string][] = [
      [[NaN, 0.3, 0, 'differential'], 'not_a_number'],
      [[0.8, Infinity, 0, 'differential'], 'not_a_number'],
      [[0.8, 0.3, NaN, 'differential'], 'not_a_number'],
      [[0.8, 0.3, -0.01, 'differential'], 'out_of_range'],
      [[0.8, 0.3, 0.2, 'differential'], 'out_of_range'],
      [[0.8, 0.3, 0, 'tube'], 'unknown_source'],
      [[[0.1, 0.2], [0.1], 0, 'differential'], 'length_mismatch'],
      [[[0.1, NaN], [0.1, 0.1], 0, 'differential'], 'not_a_number'],
      [[0.8, [0.3], 0, 'differential'], 'length_mismatch'],
    ];
    for (const [args, reason] of bad) {
      const r = keep((differentialSignal as (...a: unknown[]) => AnyRec)(...args));
      assert.equal(r.ok, false, JSON.stringify(args));
      assert.equal(r.reason, reason, JSON.stringify(args));
    }
  });
  it('the noise helper is seeded, bounded and reproducible', () => {
    assert.deepEqual(noiseTrace(64, 0.5, 7), noiseTrace(64, 0.5, 7));
    assert.notDeepEqual(noiseTrace(64, 0.5, 7), noiseTrace(64, 0.5, 8));
    assert.ok(noiseTrace(500, 0.5, 3).every((x: number) => Math.abs(x) <= 0.5));
    assert.ok(noiseTrace(10, 0, 3).every((x: number) => x === 0));
    assert.equal(noiseTrace(NaN, 1).length, 0);
  });
  it('maps controls to the lesson06 state ids', () => {
    assert.equal(lesson06StateId('differential', 0), 'ideal');
    assert.equal(lesson06StateId('differential', 5), 'mismatch');
    assert.equal(lesson06StateId('impedance_balanced', 0), 'imp_balanced');
    assert.equal(lesson06StateId('unbalanced', 0), 'unbalanced');
    assert.equal(lesson06StateId('differential', 25), null);
    assert.equal(lesson06StateId('differential', NaN), null);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
describe('L9 evaluateRouting (spec §12)', () => {
  const card = (id: string) => LESSON_09.interaction.cards.find((c: AnyRec) => c.id === id);
  const correctText = (id: string) => {
    const c = card(id);
    return c.choices.find((x: AnyRec) => x.id === c.correctId).text as string;
  };

  it('Route A (long close parallel to the feeder) is higher risk — matches the card', () => {
    const r = keep(evaluateRouting(L09_ROUTES.l09_card_parallel));
    assert.equal(r.risk, 'higher');
    assert.match(correctText('l09_card_parallel'), /^Higher risk/);
  });
  it('Route B (separate path) is lower risk — matches the card', () => {
    const r = keep(evaluateRouting(L09_ROUTES.l09_card_separate));
    assert.equal(r.risk, 'lower');
    assert.match(correctText('l09_card_separate'), /^Lower risk/);
  });
  it('Route C (short right-angle crossing) is lower than running parallel, but not "cancelled"', () => {
    const r = keep(evaluateRouting(L09_ROUTES.l09_card_crossing));
    assert.equal(r.risk, 'lower');
    assert.ok(r.reasons.some((x: string) => /does not cancel/.test(x)));
    assert.match(correctText('l09_card_crossing'), /better choice/);
  });
  it('Route D (beside the dimmer rack / transformer) is higher risk — matches the card', () => {
    const r = keep(evaluateRouting(L09_ROUTES.l09_card_transformer));
    assert.equal(r.risk, 'higher');
    assert.match(correctText('l09_card_transformer'), /^Higher risk/);
  });
  it('balanced vs unbalanced: the DI + balanced line kept away is the lowest; the long unbalanced line is higher', () => {
    const opts = ['a_unbal', 'b_anywhere', 'c_di'] as const;
    const pick = keep(chooseRoute(opts.map((k) => L09_BALANCE_OPTIONS[k])));
    assert.equal(opts[pick.index], card('l09_card_balance').correctId);
    assert.equal(evaluateRouting(L09_BALANCE_OPTIONS.a_unbal).risk, 'higher');
    const anywhere = evaluateRouting(L09_BALANCE_OPTIONS.b_anywhere);
    assert.notEqual(anywhere.risk, 'lower', 'balanced is not a licence to run beside the feeder');
  });
  it('no allowed route → escalate, never a forced crossing', () => {
    const r = keep(evaluateRouting(L09_ROUTES.l09_card_no_route));
    assert.equal(r.result, 'escalate');
    assert.equal(card('l09_card_no_route').correctId, 'a_escalate');
    const none = keep(chooseRoute([{ ...L09_ROUTES.l09_card_crossing, allowed: false }, { ...L09_ROUTES.l09_card_separate, allowed: false }]));
    assert.equal(none.index, -1);
    assert.equal(none.result.result, 'escalate');
  });
  it('the coiled power reel is a heat note, not a noise verdict', () => {
    const r = keep(evaluateRouting(L09_ROUTES.l09_card_reel));
    assert.ok(r.notes.some((n: string) => /heat issue, not a noise issue/.test(n)));
    assert.equal(card('l09_card_reel').correctId, 'b_reel');
  });
  it('qualitative only: no dB, no distances, no numbers in any reason', () => {
    for (const route of [...Object.values(L09_ROUTES), ...Object.values(L09_BALANCE_OPTIONS)]) {
      const r = evaluateRouting(route);
      for (const s of strings(r)) {
        assert.doesNotMatch(s, /\d/, s);
        assert.doesNotMatch(s, /\bdB\b/, s);
      }
    }
    assert.deepEqual(Object.keys(RISK_LABEL).sort(), ['higher', 'lower', 'moderate']);
  });
  it('more exposure never lowers the risk', () => {
    const order = { lower: 0, moderate: 1, higher: 2 } as Record<string, number>;
    const base = { sourceStrength: 'high', separation: 'moderate', susceptibility: 'high', balance: 'balanced' };
    const lens = ['none', 'short', 'long'].map((p) => order[evaluateRouting({ ...base, parallelLength: p }).risk]);
    assert.ok(lens[0] <= lens[1] && lens[1] <= lens[2]);
    const seps = ['far', 'moderate', 'close'].map((s) => order[evaluateRouting({ ...base, parallelLength: 'short', separation: s }).risk]);
    assert.ok(seps[0] <= seps[1] && seps[1] <= seps[2]);
  });
  it('refuses an incomplete route', () => {
    assert.equal(keep(evaluateRouting({ sourceStrength: 'high' })).result, 'refused');
    assert.equal(evaluateRouting({ ...L09_ROUTES.l09_card_parallel, separation: 'toString' }).result, 'refused');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
describe('capstone evaluateCapstone + recordCapstonePass (spec §16, D5)', () => {
  const allCorrect = (): Record<string, string> => Object.fromEntries(CAPSTONE.map((i: AnyRec) => [i.id, i.correctId]));
  const wrongId = (id: string) => {
    const item = CAPSTONE.find((i: AnyRec) => i.id === id);
    return item.choices.find((c: AnyRec) => c.id !== item.correctId).id as string;
  };
  const withWrong = (ids: string[]) => {
    const a = allCorrect();
    for (const id of ids) a[id] = wrongId(id);
    return a;
  };
  const ordinary = CAPSTONE.filter((i: AnyRec) => !i.critical).map((i: AnyRec) => i.id);
  const critical = CAPSTONE.filter((i: AnyRec) => i.critical).map((i: AnyRec) => i.id);

  it('the bank is 15 items, 9 critical; the pass mark is 12', () => {
    assert.equal(CAPSTONE.length, 15);
    assert.equal(critical.length, 9);
    assert.equal(CAPSTONE_PASS_MIN_CORRECT, 12);
  });
  it('15/15 passes', () => {
    const r = keep(evaluateCapstone(allCorrect()));
    assert.equal(r.correct, 15);
    assert.equal(r.total, 15);
    assert.equal(r.passed, true);
  });
  it('12/15 with all critical correct → pass', () => {
    const r = keep(evaluateCapstone(withWrong(ordinary.slice(0, 3))));
    assert.equal(r.correct, 12);
    assert.equal(r.criticalAllCorrect, true);
    assert.equal(r.passed, true);
  });
  it('14/15 with one critical wrong → fail', () => {
    const r = keep(evaluateCapstone(withWrong(['C01'])));
    assert.equal(r.correct, 14);
    assert.equal(r.criticalAllCorrect, false);
    assert.deepEqual(r.wrongCritical, ['C01']);
    assert.equal(r.passed, false);
  });
  it('11/15 with all critical correct → fail', () => {
    const r = keep(evaluateCapstone(withWrong(ordinary.slice(0, 4))));
    assert.equal(r.correct, 11);
    assert.equal(r.criticalAllCorrect, true);
    assert.equal(r.passed, false);
  });
  it('missing answers → fail (even with every given answer correct)', () => {
    const a = allCorrect();
    delete a.C15;
    const r = keep(evaluateCapstone(a));
    assert.equal(r.correct, 14);
    assert.deepEqual(r.missing, ['C15']);
    assert.equal(r.passed, false);
    const b = allCorrect();
    delete b.C05;
    const rb = evaluateCapstone(b);
    assert.equal(rb.criticalAllCorrect, false);
    assert.equal(rb.passed, false);
    const empty = keep(evaluateCapstone({}));
    assert.equal(empty.missing.length, 15);
    assert.equal(empty.passed, false);
  });
  it('an answer id that is not a choice is wrong, never correct', () => {
    const a = allCorrect();
    a.C02 = 'z_made_up';
    const r = evaluateCapstone(a);
    assert.deepEqual(r.wrongCritical, ['C02']);
    assert.equal(r.passed, false);
  });
  it('a repeated pass adds nothing; a later fail removes nothing', () => {
    const pass = evaluateCapstone(allCorrect());
    const start = new Set(['l01_sim', 'l01_check']);
    const first = recordCapstonePass(start, pass);
    assert.equal(first.added, true);
    assert.ok(first.units.has(CAPSTONE_UNIT));
    assert.equal(start.has(CAPSTONE_UNIT), false, 'input set not changed');
    const second = recordCapstonePass(first.units, pass);
    assert.equal(second.added, false);
    assert.equal(second.units.size, first.units.size);
    const fail = evaluateCapstone(withWrong(['C01']));
    const third = recordCapstonePass(second.units, fail);
    assert.equal(third.added, false);
    assert.deepEqual([...third.units].sort(), [...first.units].sort());
    const neverPassed = recordCapstonePass(start, fail);
    assert.equal(neverPassed.units.has(CAPSTONE_UNIT), false);
  });
  it('identical result regardless of option order (scored by answer id, never position)', () => {
    let seed = 99;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 2 ** 32);
    const shuffled = CAPSTONE.map((i: AnyRec) => {
      const choices = [...i.choices];
      for (let k = choices.length - 1; k > 0; k--) {
        const j = Math.floor(rnd() * (k + 1));
        [choices[k], choices[j]] = [choices[j], choices[k]];
      }
      return { ...i, choices };
    });
    const moved = shuffled.filter(
      (s: AnyRec, n: number) => s.choices.findIndex((c: AnyRec) => c.id === s.correctId) !== CAPSTONE[n].choices.findIndex((c: AnyRec) => c.id === CAPSTONE[n].correctId),
    );
    assert.ok(moved.length > 0, 'the shuffle moved at least one correct answer');
    for (const answers of [allCorrect(), withWrong(ordinary.slice(0, 3)), withWrong(['C01']), withWrong(ordinary.slice(0, 4)), {}]) {
      assert.deepEqual(evaluateCapstone(answers, shuffled), evaluateCapstone(answers));
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
describe('mapping functions agree with the lesson data', () => {
  it('every state id a mapping function returns exists in its lesson', () => {
    const l1 = stateIds(LESSON_01);
    for (const v of [1, 3, 6, 9, 12, 0, 13, NaN])
      for (const o of [10, 47, 100, 330, 1000, 0, -1, 2000])
        for (const closed of [true, false])
          for (const short of [false, true]) {
            const id = lesson01StateId({ volts: v, ohms: o, switchClosed: closed, short });
            if (id !== null) assert.ok(l1.has(id), id);
          }
    for (const id of L01_TRACE_STATE_IDS) assert.ok(l1.has(id), id);
    assert.ok(l1.has(shortCircuitDemo().stateId));

    const l3 = stateIds(LESSON_03);
    const ids = L03_EQUIPMENT.map((e: AnyRec) => e.id);
    for (let mask = 0; mask < 3 ** ids.length; mask++) {
      const placements: Record<string, string> = {};
      let m = mask;
      for (const id of ids) {
        const where = m % 3;
        m = Math.floor(m / 3);
        if (where === 1) placements[id] = 'A';
        if (where === 2) placements[id] = 'B';
      }
      for (const stripB of ['20', '15'] as const)
        for (const upstream of ['verified', 'unknown'] as const) {
          const id = lesson03StateId({ placements, stripB, upstream });
          if (id !== null) assert.ok(l3.has(id), id);
        }
    }

    const l4 = stateIds(LESSON_04);
    for (const c of FAULT_CASES) assert.ok(l4.has(lesson04StateId(c)), c);

    const l6 = stateIds(LESSON_06);
    for (const s of SOURCE_TYPES)
      for (const pct of [0, 1, 5, 10, 11, -1, NaN]) {
        const id = lesson06StateId(s, pct);
        if (id !== null) assert.ok(l6.has(id), id);
      }

    const l9 = cardIds(LESSON_09);
    for (const k of [...Object.keys(L09_ROUTES), ...Object.keys(L09_BALANCE_OPTIONS)]) assert.ok(l9.has(lesson09CardId(k)), k);
    assert.equal(lesson09CardId('nope'), null);
  });
  it('every engine-driven lesson state is reachable (only the stated exceptions are not)', () => {
    const reach1 = new Set<string>([...L01_TRACE_STATE_IDS, 'short', 'open', 'closed', 'ex_6v_100', 'ex_12v_100', 'more_r']);
    assert.deepEqual([...stateIds(LESSON_01)].filter((s) => !reach1.has(s)), []);
    // 'adjacent' is a teaching card (the outlet next door); no layout reaches it.
    assert.deepEqual(
      [...stateIds(LESSON_03)].filter((s) => !['all_on_a', 'first_four', 'first_five', 'split', 'strip_limit', 'not_verified'].includes(s)),
      ['adjacent'],
    );
    assert.deepEqual([...stateIds(LESSON_04)].sort(), [...FAULT_CASES].sort());
    // job_* states belong to the cable picker, not the differential engine.
    assert.deepEqual([...stateIds(LESSON_06)].filter((s) => !s.startsWith('job_')).sort(), ['ideal', 'imp_balanced', 'mismatch', 'unbalanced']);
    assert.ok([...cardIds(LESSON_09)].every((id) => lesson09CardId(id) === id || id === 'l09_card_balance'));
  });
  it('walkthrough targets in the lesson data are values the engines accept', () => {
    const t = (l: AnyRec) => l.walkthrough.filter((w: AnyRec) => w.target).map((w: AnyRec) => w.target);
    for (const x of t(LESSON_04)) assert.ok(FAULT_CASES.includes(x.value), x.value);
    for (const x of t(LESSON_06).filter((y: AnyRec) => y.control === 'source')) assert.ok(SOURCE_TYPES.includes(x.value), x.value);
    for (const x of t(LESSON_06).filter((y: AnyRec) => y.control === 'mismatch')) assert.notEqual(lesson06StateId('differential', Number(x.value)), null);
    for (const x of t(LESSON_03).filter((y: AnyRec) => y.control === 'state')) assert.ok(stateIds(LESSON_03).has(x.value), x.value);
    for (const x of t(LESSON_03).filter((y: AnyRec) => y.control === 'strip_b')) assert.ok(['20', '15'].includes(x.value), x.value);
    for (const x of t(LESSON_09)) assert.ok(lesson09CardId(x.value) === x.value || x.value === 'l09_card_balance', x.value);
    const r = t(LESSON_01).find((y: AnyRec) => y.control === 'resistance');
    const v = t(LESSON_01).filter((y: AnyRec) => y.control === 'volts');
    for (const vv of v) assert.equal(idealResistiveLoad(Number(vv.value), Number(r.value), true).ok, true);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
describe('no "safe" verdict anywhere (spec §6, §18)', () => {
  it('no engine output string says "safe"', () => {
    // A sweep on top of everything collected above.
    for (const c of FAULT_CASES) keep(evaluateFaultScenario(c));
    for (const s of SOURCE_TYPES) keep(differentialSignal(0.5, 0.5, 0.05, s));
    keep(SOURCE_EXPLANATION);
    keep(VERDICT_LABEL);
    keep(RISK_LABEL);
    for (const route of Object.values(L09_ROUTES)) keep(evaluateRouting(route));
    const all = strings(OUTPUTS);
    assert.ok(all.length > 50, `collected ${all.length} strings`);
    for (const s of all) assert.doesNotMatch(s, /safe/i, s);
  });
  it('no engine source names "safe" as a verdict or label', () => {
    const dir = new URL(ENGINE, import.meta.url);
    for (const f of readdirSync(dir).filter((x) => x.endsWith('.ts'))) {
      const src = engineSrc(f);
      assert.doesNotMatch(src, /'safe'|"safe"|SAFE/, f);
    }
  });
});
