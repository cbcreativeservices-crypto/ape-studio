/**
 * Electronics Workbench Lab: the DC and instrument engines (Lessons 2, 3, 4, 5 and Case A).
 * src/screens/lab/electronics/engine/{network,supply,resistors,meter,cable}.ts
 *
 * Pins every number the spec gives for these lessons (relative 1e-6, absolute 1e-9 near 0),
 * cross-checks the network solver against the Calculator Lab (seriesR, parallelR, divider,
 * pFromVZ), every refusal, the spec §16 connectivity cases, the five cable conditions, and a
 * sweep proving no NaN / Infinity in any ok result.
 *
 * supply.ts CALLS the Calculator Lab, whose files use extensionless imports, so this file
 * registers the resolve hook (brief §5) and loads the engines after it.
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
const E = '../src/screens/lab/electronics/engine/';
const { solveDc, equivalentResistance, netDifference } = await import(`${E}network.ts`);
const { benchSupply, SUPPLY_VOLTS_RANGE } = await import(`${E}supply.ts`);
const { decodeFourBand, ratingCheck, E12_OHMS, BAND_COLORS, DERATING_NOTE } = await import(`${E}resistors.ts`);
const { readMeter, METER_INPUT_10M, BEEP_THRESHOLD_OHMS } = await import(`${E}meter.ts`);
const { cableResistance, expectedTable, diagnose, cableCircuit, CABLE_CONDITIONS, CONDUCTOR_OHMS, BRIDGE_OHMS } = await import(
  `${E}cable.ts`
);
const { WORKSPACES_LEVELS } = await import('../src/screens/lab/calc/workspaces/levels.ts');

type AnyRec = Record<string, any>;

// ── helpers ─────────────────────────────────────────────────────────────────

function close(actual: unknown, expected: number, what = ''): void {
  assert.equal(typeof actual, 'number', `${what}: not a number (${String(actual)})`);
  const a = actual as number;
  const tol = Math.max(1e-9, 1e-6 * Math.abs(expected));
  assert.ok(Math.abs(a - expected) <= tol, `${what}: expected ${expected}, got ${a}`);
}

/** Every number anywhere in a value is finite. */
function allFinite(v: unknown, path = 'result'): void {
  if (typeof v === 'number') assert.ok(Number.isFinite(v), `${path} is ${v}`);
  else if (Array.isArray(v)) v.forEach((x, i) => allFinite(x, `${path}[${i}]`));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) allFinite(x, `${path}.${k}`);
}

/** Learner-text fields collected across the file, checked at the end. */
const TEXTS: string[] = [];
function keep<T>(x: T): T {
  const walk = (v: unknown, key = ''): void => {
    if (typeof v === 'string' && (key === 'message' || key === 'note')) TEXTS.push(v);
    else if (Array.isArray(v)) v.forEach((y) => walk(y));
    else if (v && typeof v === 'object') for (const [k, y] of Object.entries(v)) walk(y, k);
  };
  walk(x);
  return x;
}

const calc = (ws: string, key: string) => {
  const fn = WORKSPACES_LEVELS.find((w: AnyRec) => w.id === ws)?.functions.find((f: AnyRec) => f.key === key);
  assert.ok(fn, `calculator ${ws}/${key} missing`);
  return (inputs: AnyRec) => {
    const out = fn.compute(inputs) as AnyRec[];
    return (label: string) => out.find((o) => o.label === label)!.value as number;
  };
};
const seriesR = (rs: number[]) => calc('electronics', 'seriesR')({ rlist: rs })('TOTAL RESISTANCE');
const parallelR = (rs: number[]) => calc('electronics', 'parallelR')({ rlist: rs })('TOTAL RESISTANCE');
const dividerOut = (vin: number, r1: number, r2: number) => calc('electronics', 'divider')({ vin, r1, r2 })('OUTPUT VOLTAGE');
const ohms = (v: number, z: number) => {
  const f = calc('ohmspower', 'pFromVZ')({ vrms: v, z });
  return { amps: f('CURRENT'), watts: f('POWER') };
};

// ── circuits from the spec ──────────────────────────────────────────────────

/** Lesson 2: 5 V source, switch, 1 kΩ, closed loop. */
const l2 = (closed: boolean) => ({
  parts: [
    { kind: 'source', id: 'bat', plus: 'p', minus: 'gnd', volts: 5 },
    { kind: 'switch', id: 'sw', a: 'p', b: 's', closed },
    { kind: 'resistor', id: 'r1', a: 's', b: 'gnd', ohms: 1000 },
  ],
  reference: 'gnd',
});

/** Lesson 3: 12 V into one resistor. */
const l3 = (r: number) => ({
  parts: [
    { kind: 'source', id: 'src', plus: 'p', minus: 'gnd', volts: 12 },
    { kind: 'resistor', id: 'load', a: 'p', b: 'gnd', ohms: r },
  ],
  reference: 'gnd',
});

/** Lesson 4: two 1 kΩ in series on 10 V, optional 1 kΩ load across the lower one. */
const l4Divider = (load: boolean) => ({
  parts: [
    { kind: 'source', id: 'src', plus: 'top', minus: 'gnd', volts: 10 },
    { kind: 'resistor', id: 'r_top', a: 'top', b: 'mid', ohms: 1000 },
    { kind: 'resistor', id: 'r_bot', a: 'mid', b: 'gnd', ohms: 1000 },
    ...(load ? [{ kind: 'resistor', id: 'r_load', a: 'mid', b: 'gnd', ohms: 1000 }] : []),
  ],
  reference: 'gnd',
});

/** Lesson 4: two 1 kΩ in parallel on 10 V. */
const l4Parallel = {
  parts: [
    { kind: 'source', id: 'src', plus: 'top', minus: 'gnd', volts: 10 },
    { kind: 'resistor', id: 'ra', a: 'top', b: 'gnd', ohms: 1000 },
    { kind: 'resistor', id: 'rb', a: 'top', b: 'gnd', ohms: 1000 },
  ],
  reference: 'gnd',
};

/** Lesson 5 bench: 5 V source, a removable link, a 1 kΩ branch; optional parallel 1 kΩ. */
const l5 = (opts: { link?: 'in' | 'out'; parallel?: boolean } = {}) => ({
  parts: [
    { kind: 'source', id: 'bat', plus: 'p', minus: 'gnd', volts: 5 },
    opts.link === 'out' ? { kind: 'open', id: 'link', a: 'p', b: 'r_top' } : { kind: 'wire', id: 'link', a: 'p', b: 'r_top' },
    { kind: 'resistor', id: 'r1', a: 'r_top', b: 'gnd', ohms: 1000 },
    ...(opts.parallel ? [{ kind: 'resistor', id: 'r2', a: 'r_top', b: 'gnd', ohms: 1000 }] : []),
  ],
  reference: 'gnd',
});

/** Lesson 5 loading: two 1 MΩ on 10 V. */
const l5HighDivider = {
  parts: [
    { kind: 'source', id: 'src', plus: 'top', minus: 'gnd', volts: 10 },
    { kind: 'resistor', id: 'ra', a: 'top', b: 'mid', ohms: 1e6 },
    { kind: 'resistor', id: 'rb', a: 'mid', b: 'gnd', ohms: 1e6 },
  ],
  reference: 'gnd',
};

// ─────────────────────────────────────────────────────────────────────────────
describe('Lesson 2: 5 V, switch, 1 kΩ (spec §6)', () => {
  it('closed switch: 5 mA and 25 mW, the same as the calculator', () => {
    const s = keep(solveDc(l2(true)));
    assert.equal(s.ok, true);
    close(s.current.r1, 0.005, 'I(r1)');
    close(s.current.sw, 0.005, 'I(switch)');
    close(s.current.bat, 0.005, 'I(out of +)');
    close(s.power.r1, 0.025, 'P(r1)');
    close(s.power.bat, 0.025, 'P supplied');
    const c = ohms(5, 1000);
    close(s.current.r1, c.amps, 'calc I');
    close(s.power.r1, c.watts, 'calc P');
  });
  it('open switch: 0 A, 5 V across the switch, 0 V across the resistor', () => {
    const s = keep(solveDc(l2(false)));
    assert.equal(s.ok, true);
    assert.equal(s.current.r1, 0);
    assert.equal(s.current.sw, 0);
    assert.equal(s.current.bat, 0);
    close(s.volts.p - s.volts.s, 5, 'V across switch');
    close(s.volts.s - s.volts.gnd, 0, 'V across resistor');
    assert.deepEqual(s.floating, []);
  });
});

describe('Lesson 3: Ohm’s law, power and ratings (spec §6)', () => {
  it('12 V into 100 Ω = 120 mA, 1.44 W; a 0.25 W part is rejected', () => {
    const s = keep(solveDc(l3(100)));
    close(s.current.load, 0.12, 'I');
    close(s.power.load, 1.44, 'P');
    close(s.power.load, ohms(12, 100).watts, 'calc P');
    const r = keep(ratingCheck(s.power.load, 0.25));
    assert.equal(r.ok, true);
    assert.equal(r.verdict, 'over');
    close(r.ratio, 5.76, 'ratio');
    assert.match(r.message, /^Rejected/);
  });
  it('12 V into 1 kΩ = 12 mA, 0.144 W; within a 0.25 W rating, with the derating note', () => {
    const s = keep(solveDc(l3(1000)));
    close(s.current.load, 0.012, 'I');
    close(s.power.load, 0.144, 'P');
    const r = keep(ratingCheck(s.power.load, 0.25));
    assert.equal(r.verdict, 'within');
    close(r.ratio, 0.576, 'ratio');
    assert.ok(r.message.includes(DERATING_NOTE));
    assert.ok(!/\bmargin of\b|\d+ ?% margin/i.test(r.message), 'no universal margin');
  });
  it('rating check refusals', () => {
    for (const [p, w, reason] of [
      [NaN, 0.25, 'not_a_number'],
      [0.1, Infinity, 'not_a_number'],
      [-1, 0.25, 'bad_power'],
      [0.1, 0, 'bad_rating'],
      [0.1, -0.25, 'bad_rating'],
    ] as const) {
      const r = keep(ratingCheck(p, w));
      assert.equal(r.ok, false);
      assert.equal(r.reason, reason);
    }
  });
  it('supply: 12 V set, 20 mA limit, 100 Ω = 2 V, 0.04 W, constant current', () => {
    const r = keep(benchSupply({ on: true, setVolts: 12, limitAmps: 0.02, loadOhms: 100 }));
    assert.equal(r.ok, true);
    assert.equal(r.mode, 'cc');
    close(r.volts, 2, 'V');
    close(r.amps, 0.02, 'I');
    close(r.watts, 0.04, 'P');
    assert.equal(r.display.volts, '2 V');
    assert.equal(r.display.amps, '20 mA');
    assert.equal(r.display.watts, '40 mW');
  });
  it('supply: 12 V set, 20 mA limit, 1 kΩ = constant voltage, 12 mA', () => {
    const r = keep(benchSupply({ on: true, setVolts: 12, limitAmps: 0.02, loadOhms: 1000 }));
    assert.equal(r.mode, 'cv');
    close(r.volts, 12, 'V');
    close(r.amps, 0.012, 'I');
    close(r.watts, 0.144, 'P');
  });
  it('supply: off, open load, short with a limit, short with no limit, 0 V', () => {
    const off = keep(benchSupply({ on: false, setVolts: 12, limitAmps: 0.02, loadOhms: 100 }));
    assert.deepEqual([off.mode, off.volts, off.amps, off.watts], ['off', 0, 0, 0]);
    const open = keep(benchSupply({ on: true, setVolts: 9, limitAmps: null, loadOhms: { open: true } }));
    assert.deepEqual([open.mode, open.volts, open.amps], ['cv', 9, 0]);
    const short = keep(benchSupply({ on: true, setVolts: 12, limitAmps: 0.1, loadOhms: 0 }));
    assert.deepEqual([short.mode, short.volts, short.amps, short.watts], ['cc', 0, 0.1, 0]);
    const bad = keep(benchSupply({ on: true, setVolts: 12, limitAmps: null, loadOhms: 0 }));
    assert.equal(bad.ok, false);
    assert.equal(bad.reason, 'short_no_limit');
    assert.ok(!/\d/.test(bad.message), 'a short with no limit shows words, never a number');
    const zero = keep(benchSupply({ on: true, setVolts: 0, limitAmps: null, loadOhms: 0 }));
    assert.deepEqual([zero.mode, zero.volts, zero.amps], ['cv', 0, 0]);
    const nolimit = keep(benchSupply({ on: true, setVolts: 12, limitAmps: null, loadOhms: 100 }));
    assert.deepEqual([nolimit.mode, nolimit.amps], ['cv', 0.12]);
  });
  it('supply refusals', () => {
    const cases: [AnyRec, string][] = [
      [{ on: true, setVolts: NaN, limitAmps: 0.02, loadOhms: 100 }, 'not_a_number'],
      [{ on: true, setVolts: 12, limitAmps: 0.02, loadOhms: Infinity }, 'not_a_number'],
      [{ on: 'yes', setVolts: 12, limitAmps: 0.02, loadOhms: 100 }, 'not_a_number'],
      [{ on: true, setVolts: 12.5, limitAmps: 0.02, loadOhms: 100 }, 'volts_out_of_range'],
      [{ on: true, setVolts: -1, limitAmps: 0.02, loadOhms: 100 }, 'volts_out_of_range'],
      [{ on: true, setVolts: 12, limitAmps: 0.0005, loadOhms: 100 }, 'limit_out_of_range'],
      [{ on: true, setVolts: 12, limitAmps: 2, loadOhms: 100 }, 'limit_out_of_range'],
      [{ on: true, setVolts: 12, limitAmps: 0.02, loadOhms: -5 }, 'load_out_of_range'],
      [{ on: false, setVolts: 99, limitAmps: 0.02, loadOhms: 100 }, 'volts_out_of_range'],
    ];
    for (const [input, reason] of cases) {
      const r = keep(benchSupply(input));
      assert.equal(r.ok, false, JSON.stringify(input));
      assert.equal(r.reason, reason, JSON.stringify(input));
    }
  });
  it('brown-black-red-gold = 1000 Ω ±5 % = 950 to 1050 Ω, with word labels', () => {
    const r = keep(decodeFourBand('brown', 'black', 'red', 'gold'));
    assert.equal(r.ok, true);
    assert.equal(r.ohms, 1000);
    assert.equal(r.tolerancePct, 5);
    assert.equal(r.min, 950);
    assert.equal(r.max, 1050);
    assert.equal(r.words, 'Brown, Black, Red, Gold');
    assert.equal(r.display.ohms, '1 kΩ');
    for (const c of BAND_COLORS) assert.ok(c.label.length > 0);
  });
  it('more color codes and the refused combinations', () => {
    const y = decodeFourBand('yellow', 'violet', 'orange', 'silver');
    assert.deepEqual([y.ohms, y.min, y.max], [47000, 42300, 51700]);
    const g = decodeFourBand('red', 'red', 'gold', 'gold');
    close(g.ohms, 2.2, '2.2 Ω');
    for (const [bands, reason] of [
      [['black', 'brown', 'red', 'gold'], 'leading_zero'],
      [['gold', 'black', 'red', 'gold'], 'not_a_digit'],
      [['brown', 'silver', 'red', 'gold'], 'not_a_digit'],
      [['brown', 'black', 'red', 'white'], 'not_a_tolerance'], // orange has a tolerance (0.05 %) since F-0013, 2026-12-16
      [['brown', 'black', 'pink', 'gold'], 'unknown_color'],
    ] as const) {
      const r = keep(decodeFourBand(...(bands as unknown as [string, string, string, string])));
      assert.equal(r.ok, false, bands.join());
      assert.equal(r.reason, reason, bands.join());
    }
  });
  it('E12 list, 100 Ω to 100 kΩ', () => {
    assert.equal(E12_OHMS.length, 37);
    assert.equal(E12_OHMS[0], 100);
    assert.equal(E12_OHMS[E12_OHMS.length - 1], 100000);
    assert.ok(E12_OHMS.includes(1000) && E12_OHMS.includes(4700) && E12_OHMS.includes(82000));
    for (let i = 1; i < E12_OHMS.length; i++) assert.ok(E12_OHMS[i] > E12_OHMS[i - 1]);
  });
});

describe('Lesson 4: series, parallel, Kirchhoff, dividers (spec §6)', () => {
  it('two 1 kΩ in series on 10 V: 5 mA, midpoint 5 V (calculator seriesR and divider)', () => {
    const s = keep(solveDc(l4Divider(false)));
    close(s.current.r_top, 0.005, 'I');
    close(s.current.r_bot, 0.005, 'I');
    close(s.volts.mid, 5, 'Vmid');
    close(s.volts.mid, dividerOut(10, 1000, 1000), 'calc divider');
    close(10 / s.current.src, seriesR([1000, 1000]), 'calc seriesR');
    const r = equivalentResistance(l4Divider(false), 'top', 'gnd');
    close(r.ohms, 2000, 'Req');
  });
  it('two 1 kΩ in parallel on 10 V: 500 Ω, 20 mA total (calculator parallelR)', () => {
    const s = keep(solveDc(l4Parallel));
    close(s.current.src, 0.02, 'I total');
    close(s.current.ra, 0.01, 'I a');
    const r = keep(equivalentResistance(l4Parallel, 'top', 'gnd'));
    close(r.ohms, 500, 'Req');
    close(r.ohms, parallelR([1000, 1000]), 'calc parallelR');
  });
  it('1 kΩ load across the lower resistor: 500 Ω lower leg, 3.333… V out, 6.667 mA from the source', () => {
    const c = l4Divider(true);
    const s = keep(solveDc(c));
    close(s.volts.mid, 10 / 3, 'Vout');
    close(s.current.src, 0.02 / 3, 'I source');
    const lower = { parts: c.parts.filter((p: AnyRec) => p.id === 'r_bot' || p.id === 'r_load'), reference: 'gnd' };
    close(equivalentResistance(lower, 'mid', 'gnd').ohms, 500, 'lower leg');
    close(s.volts.mid, dividerOut(10, 1000, parallelR([1000, 1000])), 'calc divider with the parallel leg');
    assert.ok(s.volts.mid < dividerOut(10, 1000, 1000), 'loaded reads lower than unloaded');
  });
  it('current into a three-branch node sums to zero (Kirchhoff current law)', () => {
    const s = solveDc(l4Divider(true));
    // r_top flows a→b INTO mid; r_bot and r_load flow a→b OUT of mid.
    close(s.current.r_top - s.current.r_bot - s.current.r_load, 0, 'KCL at mid');
    close(s.current.r_bot, 0.01 / 3, 'branch');
  });
  it('voltage drops around a loop sum to the source (Kirchhoff voltage law)', () => {
    for (const c of [l4Divider(false), l4Divider(true)]) {
      const s = solveDc(c);
      const drop = (id: string) => s.current[id] * c.parts.find((p: AnyRec) => p.id === id)!.ohms;
      close(drop('r_top') + drop('r_bot'), 10, 'KVL');
    }
  });
  it('power supplied equals power turned to heat', () => {
    for (const c of [l2(true), l3(100), l4Divider(true), l4Parallel, l5({ parallel: true })]) {
      const s = solveDc(c);
      let supplied = 0;
      let heat = 0;
      for (const p of c.parts as AnyRec[]) {
        if (p.kind === 'source') supplied += s.power[p.id];
        if (p.kind === 'resistor') heat += s.power[p.id];
      }
      close(supplied, heat, 'power balance');
    }
  });
});

describe('Lesson 5: the multimeter (spec §7)', () => {
  const across = (red: string, black: string) => ({ across: [red, black] as [string, string] });
  it('5 V DC across the source; reversed leads read −5 V', () => {
    const r = keep(readMeter({ circuit: l5(), mode: 'vdc', jack: 'v_ohm', connection: across('p', 'gnd'), powered: true }));
    assert.equal(r.ok, true);
    close(r.value, 5, 'V');
    assert.equal(r.display, '5 V');
    assert.equal(r.unit, 'V');
    const rev = keep(readMeter({ circuit: l5(), mode: 'vdc', jack: 'v_ohm', connection: across('gnd', 'p'), powered: true }));
    close(rev.value, -5, 'reversed');
    assert.equal(rev.display, '−5 V');
    assert.ok(rev.note);
  });
  it('5 mA in series with the 1 kΩ branch (link removed, meter in the gap)', () => {
    const r = keep(readMeter({ circuit: l5({ link: 'out' }), mode: 'adc', jack: 'amp', connection: { inSeriesAt: 'link' }, powered: true }));
    assert.equal(r.ok, true);
    close(r.value, 0.005, 'I');
    assert.equal(r.display, '5 mA');
    const rev = keep(readMeter({ circuit: l5({ link: 'out' }), mode: 'adc', jack: 'amp', connection: { inSeriesAt: 'link', reversed: true }, powered: true }));
    close(rev.value, -0.005, 'reversed');
    const r1 = readMeter({ circuit: l5(), mode: 'adc', jack: 'amp', connection: { inSeriesAt: 'r1' }, powered: true });
    close(r1.value, 0.005, 'I at r1');
    const off = readMeter({ circuit: l5({ link: 'out' }), mode: 'adc', jack: 'amp', connection: { inSeriesAt: 'link' }, powered: false });
    assert.equal(off.value, 0);
  });
  it('power off: 1 kΩ alone, 500 Ω with a 1 kΩ in parallel (calculator parallelR)', () => {
    const one = keep(readMeter({ circuit: l5({ link: 'out' }), mode: 'ohms', jack: 'v_ohm', connection: across('r_top', 'gnd'), powered: false }));
    close(one.value, 1000, 'R');
    assert.equal(one.display, '1 kΩ');
    const two = keep(readMeter({ circuit: l5({ link: 'out', parallel: true }), mode: 'ohms', jack: 'v_ohm', connection: across('r_top', 'gnd'), powered: false }));
    close(two.value, 500, 'R parallel');
    close(two.value, parallelR([1000, 1000]), 'calc');
    // The switched-off source is an open output: with the link in, the reading is still 1 kΩ.
    const linkIn = readMeter({ circuit: l5(), mode: 'ohms', jack: 'v_ohm', connection: across('p', 'gnd'), powered: false });
    close(linkIn.value, 1000, 'source removed');
  });
  it('a 10 MΩ meter on two 1 MΩ on 10 V reads 100/21 V (below 5 V); the ideal meter reads 5 V', () => {
    const ideal = keep(readMeter({ circuit: l5HighDivider, mode: 'vdc', jack: 'v_ohm', connection: across('mid', 'gnd'), powered: true }));
    close(ideal.value, 5, 'ideal');
    const real = keep(
      readMeter({ circuit: l5HighDivider, mode: 'vdc', jack: 'v_ohm', connection: across('mid', 'gnd'), powered: true, inputOhms: METER_INPUT_10M }),
    );
    const lower = parallelR([1e6, 10e6]);
    const expected = dividerOut(10, 1e6, lower);
    close(expected, 100 / 21, 'hand value');
    close(real.value, 100 / 21, '10 MΩ meter');
    assert.ok(real.value < 5);
    assert.equal(real.display, '4.762 V');
    assert.ok(real.note);
  });
  it('mode OFF is a no-reading result, not a refusal', () => {
    const r = readMeter({ circuit: l5(), mode: 'off', jack: 'v_ohm', connection: across('p', 'gnd'), powered: true });
    assert.equal(r.ok, true);
    assert.equal(r.kind, 'none');
    assert.equal(r.display, 'OFF');
  });
  it('every refusal', () => {
    const cases: [AnyRec, string][] = [
      [{ circuit: l5(), mode: 'adc', jack: 'amp', connection: across('p', 'gnd'), powered: true }, 'current_jack_across_source'],
      [{ circuit: l5(), mode: 'vdc', jack: 'amp', connection: across('p', 'gnd'), powered: true }, 'current_jack_across_source'],
      [{ circuit: l5({ link: 'out' }), mode: 'adc', jack: 'v_ohm', connection: across('p', 'gnd'), powered: true }, 'current_jack_across_source'],
      [{ circuit: l5(), mode: 'ohms', jack: 'v_ohm', connection: across('r_top', 'gnd'), powered: true }, 'ohms_on_powered'],
      [{ circuit: l5(), mode: 'beep', jack: 'v_ohm', connection: across('r_top', 'gnd'), powered: true }, 'ohms_on_powered'],
      [{ circuit: l5(), mode: 'vdc', jack: 'amp', connection: across('p', 'gnd'), powered: false }, 'wrong_jack_for_volts'],
      [{ circuit: l5({ link: 'out' }), mode: 'adc', jack: 'v_ohm', connection: { inSeriesAt: 'link' }, powered: true }, 'wrong_jack_for_current'],
      [{ circuit: l5(), mode: 'ohms', jack: 'amp', connection: across('r_top', 'gnd'), powered: false }, 'wrong_jack_for_ohms'],
      [{ circuit: l5(), mode: 'vdc', jack: 'v_ohm', connection: { inSeriesAt: 'link' }, powered: true }, 'needs_two_points'],
      [{ circuit: l5(), mode: 'adc', jack: 'amp', connection: across('p', 'r_top'), powered: true }, 'current_needs_series'],
      [{ circuit: l5(), mode: 'vdc', jack: 'v_ohm', connection: across('p', 'nowhere'), powered: true }, 'probe_not_on_circuit'],
      [{ circuit: l5(), mode: 'adc', jack: 'amp', connection: { inSeriesAt: 'nothing' }, powered: true }, 'no_such_part'],
      [{ circuit: l5(), mode: 'volts', jack: 'v_ohm', connection: across('p', 'gnd'), powered: true }, 'bad_setting'],
      [{ circuit: l5(), mode: 'vdc', jack: 'v_ohm', connection: across('p', 'gnd'), powered: true, inputOhms: -1 }, 'bad_setting'],
      [{ circuit: l5(), mode: 'vdc', jack: 'v_ohm', connection: {}, powered: true }, 'bad_setting'],
    ];
    for (const [input, reason] of cases) {
      const r = keep(readMeter(input));
      assert.equal(r.ok, false, `${reason}: ${JSON.stringify(input.connection)} ${input.mode}`);
      assert.equal(r.reason, reason);
      assert.ok(!('value' in r));
      assert.ok(r.message.length > 40);
    }
    // A gap straight across the source: closing it with the meter would short the source.
    const gap = {
      parts: [
        { kind: 'source', id: 'bat', plus: 'p', minus: 'gnd', volts: 5 },
        { kind: 'open', id: 'link', a: 'p', b: 'gnd' },
        { kind: 'resistor', id: 'r1', a: 'p', b: 'gnd', ohms: 1000 },
      ],
      reference: 'gnd',
    };
    const g = keep(readMeter({ circuit: gap, mode: 'adc', jack: 'amp', connection: { inSeriesAt: 'link' }, powered: true }));
    assert.equal(g.reason, 'current_jack_across_source');
  });
  it('a floating point reads "no stable reading", never 0 V', () => {
    const c = l2(false);
    const floatC = { parts: [...c.parts, { kind: 'open', id: 'stub', a: 's', b: 'loose' }], reference: 'gnd' };
    const r = keep(readMeter({ circuit: floatC, mode: 'vdc', jack: 'v_ohm', connection: across('loose', 'gnd'), powered: true }));
    assert.equal(r.ok, true);
    assert.equal(r.kind, 'none');
    assert.equal(r.value, undefined);
    assert.match(r.note, /No stable reading/);
  });
  it('with no source on anywhere, V DC reads 0 V even across a break, and A DC across two points reads 0 mA (Lesson 5)', () => {
    // The loop of Lesson 5 with POWER OFF: source off, switch open, link removed.
    const loopOff = {
      parts: [
        { kind: 'source', id: 'bat', plus: 'p', minus: 'gnd', volts: 5 },
        { kind: 'switch', id: 'sw', a: 'p', b: 's', closed: false },
        { kind: 'open', id: 'link', a: 's', b: 'r_top' },
        { kind: 'resistor', id: 'r1', a: 'r_top', b: 'gnd', ohms: 1000 },
      ],
      reference: 'gnd',
    };
    for (const [red, black] of [['p', 'gnd'], ['s', 'r_top'], ['r_top', 'gnd']] as [string, string][]) {
      const v = keep(readMeter({ circuit: loopOff, mode: 'vdc', jack: 'v_ohm', connection: across(red, black), powered: false }));
      assert.equal(v.kind, 'value', `${red}-${black}`);
      assert.equal(v.value, 0);
      assert.equal(v.display, '0 V');
    }
    // The same break with the source ON still floats on one side: no stable reading.
    const floatOn = keep(readMeter({ circuit: loopOff, mode: 'vdc', jack: 'v_ohm', connection: across('s', 'r_top'), powered: true }));
    assert.equal(floatOn.kind, 'none');
    // A cable connected to nothing: 0 V and 0 mA on any two pins.
    const cab = cableCircuit('good', false);
    const a = keep(readMeter({ circuit: cab, mode: 'adc', jack: 'amp', connection: across('A1', 'B2'), powered: false }));
    assert.equal(a.ok, true);
    assert.equal(a.value, 0);
    assert.equal(a.display, '0 mA');
    const v2 = keep(readMeter({ circuit: cab, mode: 'vdc', jack: 'v_ohm', connection: across('A1', 'B2'), powered: false }));
    assert.equal(v2.display, '0 V');
    // With a source on, A DC across two points is still refused.
    assert.equal(keep(readMeter({ circuit: l5(), mode: 'adc', jack: 'amp', connection: across('p', 'r_top'), powered: true })).reason, 'current_needs_series');
  });
  it('ohms OL on an open path; beep below this model meter’s 30 Ω only', () => {
    const open = keep(readMeter({ circuit: l2(false), mode: 'ohms', jack: 'v_ohm', connection: across('p', 's'), powered: false }));
    assert.equal(open.kind, 'open');
    assert.equal(open.display, 'OL');
    const closed = keep(readMeter({ circuit: l2(true), mode: 'beep', jack: 'v_ohm', connection: across('p', 's'), powered: false }));
    assert.equal(closed.beep, true);
    close(closed.value, 0, '0 Ω');
    const k1 = keep(readMeter({ circuit: l2(true), mode: 'beep', jack: 'v_ohm', connection: across('s', 'gnd'), powered: false }));
    assert.equal(k1.beep, false);
    assert.equal(BEEP_THRESHOLD_OHMS, 30);
    assert.match(k1.note, /model meter/);
  });
});

describe('Lesson 5 and Case A: the XLR cable (spec §7, §12)', () => {
  const o = { open: true };
  const c = CONDUCTOR_OHMS;
  const EXPECTED: Record<string, AnyRec> = {
    good: { e2e: [[c, o, o], [o, c, o], [o, o, c]], A: [o, o, o], B: [o, o, o] },
    open_pin2: { e2e: [[c, o, o], [o, o, o], [o, o, c]], A: [o, o, o], B: [o, o, o] },
    swap_2_3: { e2e: [[c, o, o], [o, o, c], [o, c, o]], A: [o, o, o], B: [o, o, o] },
    bridge_2_3: {
      e2e: [[c, o, o], [o, c, c + BRIDGE_OHMS], [o, c + BRIDGE_OHMS, c]],
      A: [o, o, BRIDGE_OHMS],
      B: [o, o, 2 * c + BRIDGE_OHMS],
    },
    intermittent_pin3: { e2e: [[c, o, o], [o, c, o], [o, o, c]], A: [o, o, o], B: [o, o, o] },
    intermittent_pin3_flexed: { e2e: [[c, o, o], [o, c, o], [o, o, o]], A: [o, o, o], B: [o, o, o] },
  };
  const match = (got: AnyRec, want: number | AnyRec, what: string) => {
    if (typeof want === 'number') close(got.ohms, want, what);
    else assert.deepEqual(got, { open: true }, what);
  };
  for (const [name, want] of Object.entries(EXPECTED)) {
    it(`table: ${name}`, () => {
      const flexed = name.endsWith('_flexed');
      const cond = flexed ? name.replace('_flexed', '') : name;
      const t = keep(expectedTable(cond, flexed));
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) match(t.endToEnd[i][j], want.e2e[i][j], `${name} A${i + 1}-B${j + 1}`);
      ['1-2', '1-3', '2-3'].forEach((k, n) => {
        match(t.sameEnd.A[k], want.A[n], `${name} A ${k}`);
        match(t.sameEnd.B[k], want.B[n], `${name} B ${k}`);
      });
    });
  }
  it('ohm values are parameters: defaults unchanged; Lesson 5 passes 0 Ω; Case A can pass its own', () => {
    assert.deepEqual(expectedTable('bridge_2_3', false, {}), expectedTable('bridge_2_3', false));
    assert.deepEqual(cableCircuit('good', false), cableCircuit('good', false, { conductorOhms: CONDUCTOR_OHMS, bridgeOhms: BRIDGE_OHMS }));
    // Lesson 5: ideal wires (0 Ω), its printed table.
    const Z = { conductorOhms: 0, bridgeOhms: 0 };
    const zero = (cond: string, flexed: boolean, i: number, j: number) => cableResistance(cond, flexed, P('A', i), P('B', j), Z);
    const L5: Record<string, (number | 'OL')[]> = {
      // 1_1, 2_2, 3_3, 1_2, 1_3, 2_3 (near pin to far pin)
      bridge_2_3: [0, 0, 0, 'OL', 'OL', 0],
      good: [0, 0, 0, 'OL', 'OL', 'OL'],
      intermittent_pin3: [0, 0, 0, 'OL', 'OL', 'OL'],
      open_pin2: [0, 'OL', 0, 'OL', 'OL', 'OL'],
      swap_2_3: [0, 'OL', 'OL', 'OL', 'OL', 0],
    };
    const PAIRS6: [number, number][] = [[1, 1], [2, 2], [3, 3], [1, 2], [1, 3], [2, 3]];
    for (const [cond, row] of Object.entries(L5)) {
      PAIRS6.forEach(([i, j], n) => {
        const r = keep(zero(cond, false, i, j));
        if (row[n] === 'OL') assert.equal(r.open, true, `${cond} ${i}_${j}`);
        else assert.equal(r.ohms, 0, `${cond} ${i}_${j}`);
      });
    }
    assert.equal(zero('intermittent_pin3', true, 3, 3).open, true, 'flexed pin 3 opens');
    // Case A style values.
    const caseA = { conductorOhms: 0.3, bridgeOhms: 0.2 };
    close(keep(cableResistance('good', false, P('A', 2), P('B', 2), caseA)).ohms, 0.3, 'conductor 0.3');
    close(keep(cableResistance('bridge_2_3', false, P('A', 2), P('A', 3), caseA)).ohms, 0.2, 'strand 0.2');
    assert.equal(keep(diagnose([...PAIRS.map(([a, b]) => ({ from: a, to: b, reading: ((r) => (r.open ? { open: true } : { ohms: r.ohms }))(cableResistance('swap_2_3', false, a, b, caseA)) })), ...[1, 2, 3].map((pin) => ({ from: P('A', pin), to: P('B', pin), flexed: true, reading: ((r) => (r.open ? { open: true } : { ohms: r.ohms }))(cableResistance('swap_2_3', true, P('A', pin), P('B', pin), caseA)) }))], caseA)).named, 'swap_2_3');
    for (const bad of [{ conductorOhms: -1 }, { bridgeOhms: Number.NaN }, { conductorOhms: 5000 }]) {
      assert.equal(keep(cableResistance('good', false, P('A', 1), P('B', 1), bad)).reason, 'bad_ohms');
      assert.equal(keep(expectedTable('good', false, bad)).reason, 'bad_ohms');
      assert.equal(keep(diagnose([], bad)).reason, 'bad_ohms');
    }
  });
  it('flexed changes only the intermittent cable', () => {
    for (const cond of CABLE_CONDITIONS.filter((x: string) => x !== 'intermittent_pin3')) {
      assert.deepEqual(expectedTable(cond, true), expectedTable(cond, false), cond);
    }
  });
  it('cableResistance agrees with the meter on the same cable circuit', () => {
    const r = cableResistance('bridge_2_3', false, { end: 'B', pin: 2 }, { end: 'B', pin: 3 });
    const m = readMeter({ circuit: cableCircuit('bridge_2_3', false), mode: 'ohms', jack: 'v_ohm', connection: { across: ['B2', 'B3'] }, powered: false });
    close(m.value, r.ohms, 'meter = table');
    const bad = keep(cableResistance('frayed', false, { end: 'A', pin: 1 }, { end: 'B', pin: 1 }));
    assert.equal(bad.reason, 'bad_condition');
    const badPt = keep(cableResistance('good', false, { end: 'C', pin: 1 }, { end: 'B', pin: 1 }));
    assert.equal(badPt.reason, 'bad_point');
  });

  const P = (end: string, pin: number) => ({ end, pin });
  const PAIRS: [AnyRec, AnyRec][] = [];
  for (const a of [P('A', 1), P('A', 2), P('A', 3), P('B', 1), P('B', 2), P('B', 3)]) {
    for (const b of [P('A', 1), P('A', 2), P('A', 3), P('B', 1), P('B', 2), P('B', 3)]) {
      if (`${a.end}${a.pin}` < `${b.end}${b.pin}`) PAIRS.push([a, b]);
    }
  }
  const read = (cond: string, flexed: boolean, a: AnyRec, b: AnyRec) => {
    const r = cableResistance(cond, flexed, a, b);
    return { from: a, to: b, flexed, reading: r.open ? { open: true } : { ohms: r.ohms } };
  };

  it('diagnose refuses to name a fault from pin 1 alone', () => {
    for (const cond of CABLE_CONDITIONS) {
      const d = keep(diagnose([read(cond, false, P('A', 1), P('B', 1)), read(cond, true, P('A', 1), P('B', 1))]));
      assert.equal(d.ok, true);
      assert.equal(d.named, null, cond);
      assert.ok(d.missing.length >= 5, cond);
      assert.match(d.message, /not pin 1 alone/);
    }
  });
  it('diagnose names each condition from full continuity, isolation and flex evidence', () => {
    for (const cond of CABLE_CONDITIONS) {
      const readings = [
        ...PAIRS.map(([a, b]) => read(cond, false, a, b)),
        ...[1, 2, 3].map((pin) => read(cond, true, P('A', pin), P('B', pin))),
      ];
      const d = keep(diagnose(readings));
      assert.equal(d.named, cond, cond);
      assert.deepEqual(d.missing, []);
    }
  });
  it('a good cable is not named good until the flex test is done', () => {
    const base = [
      read('good', false, P('A', 1), P('B', 1)),
      read('good', false, P('A', 2), P('B', 2)),
      read('good', false, P('A', 3), P('B', 3)),
      read('good', false, P('A', 1), P('A', 2)),
      read('good', false, P('A', 1), P('A', 3)),
      read('good', false, P('A', 2), P('A', 3)),
    ];
    const d = keep(diagnose(base));
    assert.equal(d.named, null);
    assert.deepEqual([...d.candidates].sort(), ['good', 'intermittent_pin3']);
    assert.ok(d.missing.length === 3 && d.missing.every((m: AnyRec) => m.flexed), 'the flex test of every conductor');
    const done = diagnose([...base, ...[1, 2, 3].map((pin) => read('good', true, P('A', pin), P('B', pin)))]);
    assert.equal(done.named, 'good');
  });
  it('an open pin 2 is named from the six required readings; without isolation it is not', () => {
    const six = [
      read('open_pin2', false, P('A', 1), P('B', 1)),
      read('open_pin2', false, P('A', 2), P('B', 2)),
      read('open_pin2', false, P('A', 3), P('B', 3)),
      read('open_pin2', false, P('A', 1), P('A', 2)),
      read('open_pin2', false, P('B', 1), P('B', 3)),
      read('open_pin2', false, P('A', 2), P('A', 3)),
    ];
    assert.equal(diagnose(six).named, 'open_pin2');
    const noIsolation = diagnose(six.slice(0, 3));
    assert.equal(noIsolation.named, null);
    assert.equal(noIsolation.missing.length, 3);
  });
  it('readings that fit no cable, and bad readings', () => {
    const d = keep(diagnose([{ from: P('A', 1), to: P('B', 1), reading: { ohms: 500 } }]));
    assert.equal(d.named, null);
    assert.deepEqual(d.candidates, []);
    assert.equal(keep(diagnose([{ from: P('A', 1), to: P('B', 1), reading: { ohms: NaN } }])).reason, 'bad_reading');
    assert.equal(keep(diagnose([{ from: P('A', 9), to: P('B', 1), reading: { open: true } }])).reason, 'bad_point');
  });
});

describe('Connectivity (spec §5, §16)', () => {
  it('missing reference / reference not in the circuit', () => {
    const r1 = keep(solveDc({ ...l2(true), reference: '' }));
    assert.equal(r1.reason, 'no_reference');
    const r2 = keep(solveDc({ ...l2(true), reference: 'chassis' }));
    assert.equal(r2.reason, 'reference_not_in_circuit');
  });
  it('a floating net reads null, not 0 V', () => {
    const c = { parts: [...l2(true).parts, { kind: 'open', id: 'gap', a: 'p', b: 'float' }], reference: 'gnd' };
    const s = keep(solveDc(c));
    assert.equal(s.ok, true);
    assert.equal(s.volts.float, null);
    assert.deepEqual(s.floating, ['float']);
    close(s.volts.p, 5, 'Vp');
  });
  it('a disconnected component: currents solved, voltages null', () => {
    const c = {
      parts: [
        ...l2(true).parts,
        { kind: 'source', id: 'island_bat', plus: 'x', minus: 'y', volts: 5 },
        { kind: 'resistor', id: 'island_r', a: 'x', b: 'y', ohms: 1000 },
        { kind: 'resistor', id: 'lonely', a: 'm', b: 'n', ohms: 470 },
      ],
      reference: 'gnd',
    };
    const s = keep(solveDc(c));
    assert.deepEqual(s.floating, ['x', 'y', 'm', 'n']);
    close(s.current.island_r, 0.005, 'island current');
    assert.equal(s.current.lonely, 0);
    const d = netDifference(c, 'x', 'y');
    close(d.volts, 5, 'island difference');
    assert.equal(netDifference(c, 'x', 'gnd').connected, false);
  });
  it('a shorted source (wire or closed switch across it) is refused', () => {
    const w = keep(solveDc({ parts: [...l3(100).parts, { kind: 'wire', id: 'w', a: 'p', b: 'gnd' }], reference: 'gnd' }));
    assert.equal(w.reason, 'shorted_source');
    assert.deepEqual(w.ids, ['src']);
    const sw = keep(solveDc({ parts: [...l3(100).parts, { kind: 'switch', id: 'sw', a: 'p', b: 'gnd', closed: true }], reference: 'gnd' }));
    assert.equal(sw.reason, 'shorted_source');
    const swOpen = solveDc({ parts: [...l3(100).parts, { kind: 'switch', id: 'sw', a: 'p', b: 'gnd', closed: false }], reference: 'gnd' });
    assert.equal(swOpen.ok, true);
  });
  it('conflicting sources and equal sources in parallel are refused', () => {
    const two = (v: number) => ({
      parts: [...l3(100).parts, { kind: 'source', id: 'src2', plus: 'p', minus: 'gnd', volts: v }],
      reference: 'gnd',
    });
    assert.equal(keep(solveDc(two(9))).reason, 'conflicting_sources');
    assert.equal(keep(solveDc(two(12))).reason, 'sources_in_parallel');
    // Two sources in series are fine.
    const series = solveDc({
      parts: [
        { kind: 'source', id: 's1', plus: 'a', minus: 'gnd', volts: 5 },
        { kind: 'source', id: 's2', plus: 'b', minus: 'a', volts: 5 },
        { kind: 'resistor', id: 'r', a: 'b', b: 'gnd', ohms: 1000 },
      ],
      reference: 'gnd',
    });
    close(series.current.r, 0.01, 'series sources');
  });
  it('duplicate ids and bad values are refused', () => {
    const dup = keep(solveDc({ parts: [...l2(true).parts, { kind: 'resistor', id: 'r1', a: 's', b: 'gnd', ohms: 1000 }], reference: 'gnd' }));
    assert.equal(dup.reason, 'duplicate_id');
    for (const ohmsV of [NaN, 0, -100, Infinity]) {
      const r = keep(solveDc({ parts: [{ kind: 'source', id: 's', plus: 'p', minus: 'g', volts: 5 }, { kind: 'resistor', id: 'r', a: 'p', b: 'g', ohms: ohmsV }], reference: 'g' }));
      assert.equal(r.reason, 'bad_value', String(ohmsV));
    }
    assert.equal(keep(solveDc({ parts: [{ kind: 'source', id: 's', plus: 'p', minus: 'g', volts: NaN }], reference: 'g' })).reason, 'bad_value');
    assert.equal(keep(solveDc({ parts: [{ kind: 'capacitor', id: 'c', a: 'p', b: 'g' }], reference: 'g' })).reason, 'bad_value');
    assert.equal(keep(solveDc({ parts: [{ kind: 'wire', id: 'w', a: '', b: 'g' }], reference: 'g' })).reason, 'bad_value');
  });
  it('no source: every connected net reads 0 V and every current is 0', () => {
    const s = solveDc({ parts: [{ kind: 'resistor', id: 'r', a: 'a', b: 'g', ohms: 1000 }, { kind: 'wire', id: 'w', a: 'a', b: 'b' }], reference: 'g' });
    assert.equal(s.ok, true);
    assert.equal(s.hasSource, false);
    assert.deepEqual(s.volts, { a: 0, g: 0, b: 0 });
    assert.equal(s.current.r, 0);
  });
  it('wires: currents follow Kirchhoff; a loop of two wires shares the current', () => {
    const c = {
      parts: [
        { kind: 'source', id: 'bat', plus: 'p', minus: 'gnd', volts: 5 },
        { kind: 'wire', id: 'w1', a: 'p', b: 'q' },
        { kind: 'wire', id: 'w2', a: 'p', b: 'q' },
        { kind: 'resistor', id: 'r', a: 'q', b: 'gnd', ohms: 1000 },
      ],
      reference: 'gnd',
    };
    const s = keep(solveDc(c));
    close(s.current.w1, 0.0025, 'w1');
    close(s.current.w2, 0.0025, 'w2');
    close(s.volts.q, 5, 'Vq');
  });
  it('equivalent resistance: open, same net, 0 Ω path, unknown net', () => {
    assert.deepEqual(equivalentResistance(l2(false), 'p', 's'), { ok: true, open: true });
    assert.deepEqual(equivalentResistance(l2(true), 'p', 'p'), { ok: true, ohms: 0 });
    assert.deepEqual(equivalentResistance(l2(true), 'p', 's'), { ok: true, ohms: 0 });
    assert.equal(keep(equivalentResistance(l2(true), 'p', 'zz')).reason, 'net_not_in_circuit');
  });
});

describe('Sweeps: no NaN / Infinity in any ok result', () => {
  it('supply: 0 to 12 V in 0.5 V steps × every E12 load × limit off / 20 mA / 100 mA', () => {
    let n = 0;
    for (let v = SUPPLY_VOLTS_RANGE.min; v <= SUPPLY_VOLTS_RANGE.max; v += 0.5) {
      for (const r of E12_OHMS) {
        for (const limit of [null, 0.02, 0.1]) {
          for (const on of [true, false]) {
            const out = benchSupply({ on, setVolts: v, limitAmps: limit, loadOhms: r });
            assert.equal(out.ok, true);
            allFinite(out);
            assert.ok(!out.display.volts.includes('—') && !out.display.amps.includes('—'));
            if (limit !== null) assert.ok(out.amps <= limit * (1 + 1e-9), `I ≤ limit at ${v} V ${r} Ω`);
            assert.ok(out.volts <= v + 1e-9);
            if (on && v > 0) close(out.volts / r, out.amps, 'Ohm');
            n++;
          }
        }
      }
    }
    assert.equal(n, 25 * 37 * 3 * 2);
  });
  it('network and meter: every E12 pair as a divider, every reading finite', () => {
    for (const r1 of E12_OHMS) {
      for (const r2 of E12_OHMS) {
        const c = {
          parts: [
            { kind: 'source', id: 'src', plus: 'top', minus: 'gnd', volts: 10 },
            { kind: 'resistor', id: 'r1', a: 'top', b: 'mid', ohms: r1 },
            { kind: 'resistor', id: 'r2', a: 'mid', b: 'gnd', ohms: r2 },
          ],
          reference: 'gnd',
        };
        const s = solveDc(c);
        allFinite(s);
        close(s.volts.mid, dividerOut(10, r1, r2), 'calc divider');
        allFinite(readMeter({ circuit: c, mode: 'vdc', jack: 'v_ohm', connection: { across: ['mid', 'gnd'] }, powered: true, inputOhms: METER_INPUT_10M }));
        allFinite(readMeter({ circuit: c, mode: 'ohms', jack: 'v_ohm', connection: { across: ['mid', 'gnd'] }, powered: false }));
        close(equivalentResistance(c, 'top', 'gnd').ohms, seriesR([r1, r2]), 'calc seriesR');
      }
    }
  });
  it('cable: every condition × flexed × every pin pair', () => {
    for (const cond of CABLE_CONDITIONS) for (const f of [false, true]) allFinite(expectedTable(cond, f));
  });
});

describe('Learner text and engine source rules (brief §2, §3)', () => {
  it('refusal messages and notes avoid the banned words and marks', () => {
    assert.ok(TEXTS.length > 30, `collected ${TEXTS.length}`);
    const banned: [RegExp, string][] = [
      [/\bsafe(ly|ty)?\b/i, 'safe'],
      [/\bmains\b/i, 'mains'],
      [/\brecommend/i, 'recommend'],
      [/\bquiz/i, 'quiz'],
      [/\bensure\b|\bcrucial\b|\bsimply\b|\blet's\b|\bleverage\b/i, 'filler'],
      [/[—–→⇒]| - /, 'dash or arrow'],
      [/\bcolour|\bcentre|\bmetre|\bbehaviour|\bearthed\b/i, 'British spelling'],
      [/\byou can now\b|\byou'll be able\b|\bmaster\b/i, 'skills claim'],
      [/\bstate\b|\bengine\b|\bpreset\b|\bTODO\b/i, 'developer word'],
    ];
    for (const t of new Set(TEXTS)) for (const [re, what] of banned) assert.ok(!re.test(t), `${what} in: ${t}`);
  });
  it('engines are pure, deterministic and Node-loadable', () => {
    for (const f of ['network.ts', 'supply.ts', 'resistors.ts', 'meter.ts', 'cable.ts']) {
      const src = readFileSync(new URL(`${E}${f}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
      assert.ok(!/from 'react|from "react|@shopify\/react-native-skia/.test(src), `${f}: React import`);
      assert.ok(!/Math\.random|new Date|Date\.now|setTimeout|setInterval/.test(src), `${f}: non-deterministic`);
      for (const m of src.matchAll(/^import[^;]*from '(\.[^']+)'/gm)) assert.match(m[1]!, /\.ts$/, `${f}: ${m[1]}`);
      assert.match(src, /^\/\*\*[\s\S]*?(Lesson|Case)/, `${f}: header names its lessons`);
    }
  });
});
