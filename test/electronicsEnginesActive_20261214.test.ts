/**
 * Electronics Workbench Lab — engines for Lessons 12 to 17 and final Cases B
 * and C (src/screens/lab/electronics/engine/{diode,transistor,opamp,stages,
 * psu,sampling}.ts). Pins every number the spec gives for these lessons (to
 * relative 1e-6 plus 1e-9 absolute near zero), every refusal, every assumed-
 * constant echo, the clipping cases, the Case B and Case C variants, and a
 * sweep over every documented control position asserting finite outputs.
 *
 * The engines CALL the Calculator Lab (levels.ts uses extensionless imports),
 * so this file registers the resolve hook from the common brief first.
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
const D = await import(`${E}diode.ts`);
const T = await import(`${E}transistor.ts`);
const O = await import(`${E}opamp.ts`);
const S = await import(`${E}stages.ts`);
const P = await import(`${E}psu.ts`);
const Q = await import(`${E}sampling.ts`);
const { WORKSPACES_LEVELS } = await import('../src/screens/lab/calc/workspaces/levels.ts');

type AnyRec = Record<string, any>;

function close(actual: number, expected: number, rel = 1e-6, abs = 1e-9): void {
  assert.ok(Number.isFinite(actual), `expected a finite number, got ${actual}`);
  assert.ok(Math.abs(actual - expected) <= rel * Math.abs(expected) + abs, `${actual} is not ${expected}`);
}

function ok(r: AnyRec): AnyRec {
  assert.equal(r.ok, true, `expected ok, got ${JSON.stringify(r)}`);
  return r;
}

function refused(r: AnyRec, reason: string): void {
  assert.equal(r.ok, false);
  assert.equal(r.reason, reason);
  assert.equal(typeof r.message, 'string');
  assert.ok(r.message.length > 10);
  assert.deepEqual(Object.keys(r).sort(), ['message', 'ok', 'reason'], 'a refusal carries no number');
}

/** Every number anywhere in a result is finite. */
function allFinite(v: unknown, path = 'result'): void {
  if (typeof v === 'number') assert.ok(Number.isFinite(v), `${path} = ${v}`);
  else if (Array.isArray(v)) v.forEach((x, i) => allFinite(x, `${path}[${i}]`));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) allFinite(x, `${path}.${k}`);
}

const LEARNER_KEYS = new Set([
  'message',
  'note',
  'meaning',
  'why',
  'symptomText',
  'conditions',
  'heatNote',
  'approximationNote',
  'referenceNote',
  'thresholdNote',
]);
const learnerTexts: string[] = [];
function collectText(v: unknown, key = ''): void {
  if (typeof v === 'string') {
    if (LEARNER_KEYS.has(key)) learnerTexts.push(v);
  } else if (Array.isArray(v)) v.forEach((x) => collectText(x, key));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) collectText(x, k);
}
function seen<R>(r: R): R {
  collectText(r);
  return r;
}

const calc = (ws: string, key: string) => WORKSPACES_LEVELS.find((w: AnyRec) => w.id === ws).functions.find((f: AnyRec) => f.key === key);
const calcOut = (ws: string, key: string, input: AnyRec, label: string): number =>
  calc(ws, key).compute(input).find((o: AnyRec) => o.label === label).value;

// ─────────────────────────────────────────────────────────────────────────────
describe('Lesson 12: LED with a series resistor (fixed-drop model)', () => {
  it('5 V, Vf 2 V, 330 Ω gives 9.09 mA and 27.27 mW, from the calculator', () => {
    const r = ok(seen(D.ledCircuit({ supplyVolts: 5, forwardVolts: 2, resistorOhms: 330, reversed: false })));
    close(r.amps, 3 / 330);
    close(r.mA, 9.090909090909);
    close(r.resistorWatts, 0.027272727272727);
    close(r.amps, calcOut('ohmspower', 'pFromVZ', { vrms: 3, z: 330 }, 'CURRENT'));
    close(r.resistorWatts, calcOut('ohmspower', 'pFromVZ', { vrms: 3, z: 330 }, 'POWER'));
    close(r.resistorWatts, r.amps * r.amps * 330);
    close(r.resistorVolts, 3);
    close(r.ledVolts, 2);
    assert.equal(r.lit, true);
    assert.equal(r.model, 'simplified');
    assert.equal(r.forwardVolts, 2);
    assert.equal(r.ratedAmps, D.LED_RATED_AMPS);
    assert.equal(r.overRated, false);
  });
  it('the forward voltage defaults to the assumed 2 V and is echoed', () => {
    const r = ok(D.ledCircuit({ supplyVolts: 5, resistorOhms: 330, reversed: false }));
    assert.equal(r.forwardVolts, D.LED_FORWARD_VOLTS_DEFAULT);
    assert.equal(D.LED_FORWARD_VOLTS_DEFAULT, 2);
  });
  it('a reversed LED passes 0 A and stays dark, with the reverse-voltage note', () => {
    const r = ok(seen(D.ledCircuit({ supplyVolts: 5, forwardVolts: 2, resistorOhms: 330, reversed: true })));
    assert.equal(r.amps, 0);
    assert.equal(r.lit, false);
    assert.equal(r.note, D.LED_REVERSE_NOTE);
    assert.match(r.note, /small reverse voltage/);
    close(r.ledVolts, -5);
  });
  it('a missing resistor (null or 0) is REFUSED in words, even when reversed', () => {
    for (const resistorOhms of [null, 0]) {
      for (const reversed of [false, true]) {
        const r = seen(D.ledCircuit({ supplyVolts: 5, forwardVolts: 2, resistorOhms, reversed }));
        refused(r, 'no_series_resistor');
        assert.match(r.message, /nothing limits the current/);
      }
    }
  });
  it('a supply at or below the forward voltage gives 0 A, dark', () => {
    for (const supplyVolts of [0, 1, 2]) {
      const r = ok(seen(D.ledCircuit({ supplyVolts, forwardVolts: 2, resistorOhms: 330, reversed: false })));
      assert.equal(r.amps, 0);
      assert.equal(r.lit, false);
      assert.ok(r.note);
    }
  });
  it('a current above the assumed rating is flagged', () => {
    const r = ok(seen(D.ledCircuit({ supplyVolts: 12, forwardVolts: 2, resistorOhms: 100, reversed: false })));
    close(r.amps, 0.1);
    assert.equal(r.overRated, true);
  });
  it('refuses bad input', () => {
    refused(D.ledCircuit({ supplyVolts: NaN, resistorOhms: 330, reversed: false }), 'not_a_number');
    refused(D.ledCircuit({ supplyVolts: 13, resistorOhms: 330, reversed: false }), 'supply_out_of_range');
    refused(D.ledCircuit({ supplyVolts: -1, resistorOhms: 330, reversed: false }), 'supply_out_of_range');
    refused(D.ledCircuit({ supplyVolts: 5, forwardVolts: 5, resistorOhms: 330, reversed: false }), 'forward_volts_out_of_range');
    refused(D.ledCircuit({ supplyVolts: 5, resistorOhms: 50, reversed: false }), 'resistor_out_of_range');
    refused(D.ledCircuit({ supplyVolts: 5, resistorOhms: -330, reversed: false }), 'resistor_out_of_range');
    refused(D.ledCircuit({ supplyVolts: 5, resistorOhms: Infinity, reversed: false }), 'not_a_number');
  });
});

describe('Lesson 12: rectifier from an isolated 6 V AC source', () => {
  it('pulse (ripple) frequency: half-wave = line, full-wave = twice the line', () => {
    for (const lineHz of [50, 60]) {
      assert.equal(ok(D.rectifier({ mode: 'half', lineHz, diodes: 'ideal' })).pulseHz, lineHz);
      assert.equal(ok(D.rectifier({ mode: 'full', lineHz, diodes: 'ideal' })).pulseHz, 2 * lineHz);
    }
    assert.equal(ok(D.rectifier({ mode: 'full', lineHz: 50, diodes: 'ideal' })).pulseHz, 100);
    assert.equal(ok(D.rectifier({ mode: 'full', lineHz: 60, diodes: 'ideal' })).pulseHz, 120);
  });
  it('peak output with and without drops; the bridge has two drops in its path', () => {
    const h = ok(D.rectifier({ mode: 'half', lineHz: 50, diodes: 'drop' }));
    const f = ok(D.rectifier({ mode: 'full', lineHz: 50, diodes: 'drop' }));
    const fi = ok(D.rectifier({ mode: 'full', lineHz: 50, diodes: 'ideal' }));
    assert.equal(h.dropsInPath, 1);
    assert.equal(f.dropsInPath, 2);
    close(h.peakVolts, 5.3);
    close(f.peakVolts, 4.6);
    close(fi.peakVolts, 6);
    close(f.peakIdealVolts, 6);
    close(f.peakWithDropsVolts, 4.6);
    assert.equal(f.dropVoltsPerDiode, D.RECT_DIODE_DROP_V);
    assert.equal(D.RECT_DIODE_DROP_V, 0.7);
    assert.equal(fi.model, 'ideal');
    assert.equal(f.model, 'simplified');
    assert.equal(f.sourceLabel, 'an isolated 6 V AC source');
    assert.doesNotMatch(JSON.stringify(f), /mains|wall/i);
  });
  it('exact samples', () => {
    const q = 1 / (4 * 50);
    close(ok(D.rectified({ mode: 'full', lineHz: 50, diodes: 'ideal' }, q)).outputVolts, 6);
    close(ok(D.rectified({ mode: 'half', lineHz: 50, diodes: 'ideal' }, 3 * q)).outputVolts, 0);
    close(ok(D.rectified({ mode: 'full', lineHz: 50, diodes: 'ideal' }, 3 * q)).outputVolts, 6);
    close(ok(D.rectified({ mode: 'full', lineHz: 50, diodes: 'drop' }, 3 * q)).outputVolts, 4.6);
    close(ok(D.rectified({ mode: 'half', lineHz: 50, diodes: 'drop' }, q)).outputVolts, 5.3);
    close(ok(D.rectified({ mode: 'half', lineHz: 50, diodes: 'ideal' }, 3 * q)).sourceVolts, -6);
    close(ok(D.rectified({ mode: 'full', lineHz: 50, diodes: 'drop' }, 0.0001)).outputVolts, 0);
    assert.equal(ok(D.rectified({ mode: 'full', lineHz: 50, diodes: 'ideal' }, q)).smoothedVolts, null);
  });
  it('smoothing: simulated ripple agrees with the small-ripple approximation within 25 % when small', () => {
    for (const mode of ['half', 'full'])
      for (const diodes of ['ideal', 'drop'])
        for (const lineHz of [50, 60])
          for (const [c, r] of [
            [1000e-6, 1000],
            [4700e-6, 1000],
            [470e-6, 10_000],
            [2200e-6, 470],
          ]) {
            const s = ok(seen(D.rectifier({ mode, lineHz, diodes, smoothing: { capacitanceF: c, loadOhms: r } }))).smoothing;
            assert.equal(s.model, 'simplified');
            if (s.approximationHolds) {
              assert.ok(Math.abs(s.rippleVpp - s.approxRippleVpp) <= 0.25 * s.approxRippleVpp, `${mode} ${diodes} ${c} ${r}: ${s.rippleVpp} vs ${s.approxRippleVpp}`);
              assert.equal(s.approximationNote, null);
            }
          }
    const s = ok(D.rectifier({ mode: 'full', lineHz: 50, diodes: 'ideal', smoothing: { capacitanceF: 1000e-6, loadOhms: 1000 } })).smoothing;
    close(s.approxRippleVpp, 0.06);
    close(s.loadAmps, 0.006);
    close(s.tauSeconds, 1);
    assert.equal(s.approximationHolds, true);
  });
  it('smoothing: the approximation is flagged when the ripple is not small', () => {
    const s = ok(seen(D.rectifier({ mode: 'half', lineHz: 50, diodes: 'ideal', smoothing: { capacitanceF: 10e-6, loadOhms: 100 } }))).smoothing;
    assert.equal(s.approximationHolds, false);
    assert.ok(s.approximationNote);
    assert.ok(s.approxRippleVpp > 6, 'the estimate is larger than the whole peak');
    assert.ok(s.rippleVpp <= 6 && s.rippleVpp > 5, 'the simplified model stays inside the peak');
  });
  it('smoothing: the closed-form ripple matches an independent small-step simulation', () => {
    for (const [mode, diodes, c, r] of [
      ['full', 'ideal', 1000e-6, 1000],
      ['half', 'drop', 470e-6, 470],
      ['full', 'drop', 100e-6, 1000],
      ['half', 'ideal', 47e-6, 220],
    ] as const) {
      const res = ok(D.rectifier({ mode, lineHz: 50, diodes, smoothing: { capacitanceF: c, loadOhms: r } }));
      const drop = diodes === 'drop' ? (mode === 'full' ? 1.4 : 0.7) : 0;
      const src = (t: number) => {
        const v = 6 * Math.sin(2 * Math.PI * 50 * t);
        return Math.max(0, (mode === 'full' ? Math.abs(v) : v) - drop);
      };
      const tau = r * c;
      const steps = 400_000;
      const span = 0.04; // two line periods; the capacitor reaches the peak in the first one
      const dt = span / steps;
      let vc = 0;
      let lo = Infinity;
      let hi = -Infinity;
      for (let k = 1; k <= steps; k++) {
        const t = k * dt;
        vc = Math.max(src(t), vc * Math.exp(-dt / tau));
        if (t >= 0.02) {
          lo = Math.min(lo, vc);
          hi = Math.max(hi, vc);
        }
      }
      close(res.smoothing.rippleVpp, hi - lo, 2e-3, 1e-4);
      const w = ok(D.rectifiedWave({ mode, lineHz: 50, diodes, smoothing: { capacitanceF: c, loadOhms: r } }, 0.04, 20_000));
      const pp = Math.max(...w.smoothed) - Math.min(...w.smoothed);
      close(pp, res.smoothing.rippleVpp, 5e-3, 1e-4);
    }
  });
  it('rectifiedWave: shapes and refusals', () => {
    const w = ok(D.rectifiedWave({ mode: 'full', lineHz: 60, diodes: 'ideal' }, 0.05, 500));
    assert.equal(w.t.length, 500);
    assert.equal(w.output.length, 500);
    assert.equal(w.smoothed, null);
    assert.ok(Math.min(...w.output) >= 0);
    refused(D.rectifiedWave({ mode: 'full', lineHz: 60, diodes: 'ideal' }, 0, 500), 'time_span_out_of_range');
    refused(D.rectifiedWave({ mode: 'full', lineHz: 60, diodes: 'ideal' }, 0.05, 1), 'sample_count_out_of_range');
    refused(D.rectifiedWave({ mode: 'full', lineHz: 60, diodes: 'ideal' }, 0.05, 20_001), 'sample_count_out_of_range');
    refused(D.rectifier({ mode: 'full', lineHz: 55, diodes: 'ideal' }), 'line_hz_out_of_range');
    refused(D.rectifier({ mode: 'triple' as any, lineHz: 50, diodes: 'ideal' }), 'unknown_mode');
    refused(D.rectifier({ mode: 'full', lineHz: 50, diodes: 'ideal', smoothing: { capacitanceF: 1, loadOhms: 1000 } }), 'capacitance_out_of_range');
    refused(D.rectifier({ mode: 'full', lineHz: 50, diodes: 'ideal', smoothing: { capacitanceF: 1e-3, loadOhms: 10 } }), 'load_out_of_range');
    refused(D.rectified({ mode: 'full', lineHz: 50, diodes: 'ideal' }, NaN), 'time_out_of_range');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
describe('Lesson 13: NPN common-emitter (collector current given)', () => {
  it('Ic 0 / 2.5 / 4.8 mA gives 5 / 2.5 / 0.2 V and the three regions', () => {
    const want = [
      [0, 5, 'cutoff'],
      [0.0025, 2.5, 'active'],
      [0.0048, 0.2, 'saturation'],
    ] as const;
    for (const [ic, vc, region] of want) {
      const r = ok(seen(T.commonEmitter(ic)));
      close(r.collectorVolts, vc);
      assert.equal(r.region, region);
      assert.equal(r.meaning, T.CE_REGION_MEANING[region]);
      assert.equal(r.vsatVolts, 0.2);
      assert.equal(r.vccVolts, 5);
      assert.equal(r.rcOhms, 1000);
    }
    assert.equal(T.CE_VSAT_V, 0.2);
    close(T.CE_IC_MAX_A, 0.0048);
    close(T.CE_CENTERED_BIAS_A, 0.0024);
  });
  it('refuses a collector current outside 0 to 4.8 mA', () => {
    refused(T.commonEmitter(0.005), 'collector_current_out_of_range');
    refused(T.commonEmitter(-0.001), 'collector_current_out_of_range');
    refused(T.commonEmitter(NaN), 'not_a_number');
  });
  it('headroom: centered bias clips symmetrically, poor bias on one side only', () => {
    const sym = ok(seen(T.headroom(T.CE_CENTERED_BIAS_A, 0.003)));
    close(sym.quiescentVolts, 2.6);
    close(sym.roomUpVolts, 2.4);
    close(sym.roomDownVolts, 2.4);
    assert.equal(sym.centered, true);
    assert.equal(sym.clip, 'symmetric');
    const top = ok(seen(T.headroom(0.001, 0.002)));
    close(top.roomUpVolts, 1);
    close(top.roomDownVolts, 3.8);
    assert.equal(top.clip, 'top_only');
    assert.equal(top.clipsTop, true);
    assert.equal(top.clipsBottom, false);
    const bottom = ok(seen(T.headroom(0.004, 0.001)));
    close(bottom.roomUpVolts, 4);
    close(bottom.roomDownVolts, 0.8);
    assert.equal(bottom.clip, 'bottom_only');
    const none = ok(seen(T.headroom(T.CE_CENTERED_BIAS_A, 0.002)));
    assert.equal(none.clip, 'none');
    close(none.maxCleanSwingVolts, 2.4);
    const uneven = ok(seen(T.headroom(0.0025, 0.003)));
    assert.equal(uneven.clip, 'both_uneven');
    assert.equal(uneven.centered, false);
    // Lesson 13's swing table: ±1 mA (SMALL) and ±2 mA (LARGE) at 0, 2.5 and 4.8 mA.
    const table = [
      [0.0025, 0.001, 3.5, 1.5],
      [0.0025, 0.002, 4.5, 0.5],
      [0, 0.001, 5, 4],
      [0, 0.002, 5, 3],
      [0.0048, 0.001, 1.2, 0.2],
      [0.0048, 0.002, 2.2, 0.2],
    ] as const;
    for (const [b, s, hi, lo] of table) {
      const h = ok(T.headroom(b, s));
      close(h.swingHighVolts, hi);
      close(h.swingLowVolts, lo);
      const w = ok(T.collectorWave({ biasAmps: b, swingAmps: s }, 0.002, 201));
      close(Math.max(...w.vc), hi, 1e-6);
      close(Math.min(...w.vc), lo, 1e-6);
    }
    const mid = ok(T.headroom(0.0025));
    close(mid.roomUpVolts, 2.5);
    close(mid.roomDownVolts, 2.3);
    close(mid.swingHighVolts, 2.5);
    close(mid.swingLowVolts, 2.5);
    refused(T.headroom(0.006), 'bias_out_of_range');
    refused(T.headroom(0.002, 0.006), 'swing_out_of_range');
    refused(T.headroom(NaN), 'not_a_number');
  });
  it('collectorWave clips at 5 V (top, cutoff) and at 0.2 V (bottom, saturation)', () => {
    const top = ok(T.collectorWave({ biasAmps: 0.001, swingAmps: 0.002 }, 0.002, 2001));
    close(Math.max(...top.vc), 5);
    assert.ok(Math.min(...top.vc) > 0.2 + 1e-6);
    assert.ok(Math.max(...top.vcIdeal) > 5.5);
    const bottom = ok(T.collectorWave({ biasAmps: 0.004, swingAmps: 0.001 }, 0.002, 2001));
    close(Math.min(...bottom.vc), 0.2);
    assert.ok(Math.max(...bottom.vc) < 5);
    const sym = ok(T.collectorWave({ biasAmps: T.CE_CENTERED_BIAS_A, swingAmps: 0.003 }, 0.002, 2001));
    close(Math.max(...sym.vc), 5);
    close(Math.min(...sym.vc), 0.2);
    refused(T.collectorWave({ biasAmps: 0.001, swingAmps: 0.001, freqHz: 5 }, 0.002, 100), 'frequency_out_of_range');
  });
  it('MOSFET ideal switch: off at or below the model threshold, on above; current limit', () => {
    const off = ok(seen(T.mosfetSwitch({ gateVolts: 1, supplyVolts: 12, loadOhms: 100 })));
    assert.equal(off.on, false);
    assert.equal(off.loadAmps, 0);
    assert.equal(off.thresholdVolts, 2);
    assert.equal(off.model, 'ideal_switch');
    assert.match(off.thresholdNote, /BEGINS to conduct/);
    assert.equal(ok(T.mosfetSwitch({ gateVolts: 2, supplyVolts: 12, loadOhms: 100 })).on, false);
    const on = ok(seen(T.mosfetSwitch({ gateVolts: 5, supplyVolts: 12, loadOhms: 100 })));
    assert.equal(on.on, true);
    close(on.loadAmps, 0.12);
    close(on.loadAmps, calcOut('ohmspower', 'pFromVZ', { vrms: 12, z: 100 }, 'CURRENT'));
    close(on.loadVolts, 12);
    assert.equal(on.limited, false);
    const lim = ok(seen(T.mosfetSwitch({ gateVolts: 5, supplyVolts: 12, loadOhms: 100, supplyLimitAmps: 0.05 })));
    assert.equal(lim.limited, true);
    close(lim.loadAmps, 0.05);
    close(lim.loadVolts, 5);
    refused(T.mosfetSwitch({ gateVolts: 11, supplyVolts: 12, loadOhms: 100 }), 'gate_out_of_range');
    refused(T.mosfetSwitch({ gateVolts: 5, supplyVolts: 12, loadOhms: 0 }), 'load_out_of_range');
    refused(T.mosfetSwitch({ gateVolts: 5, supplyVolts: 20, loadOhms: 100 }), 'supply_out_of_range');
    refused(T.mosfetSwitch({ gateVolts: 5, supplyVolts: 12, loadOhms: 100, supplyLimitAmps: 5 }), 'limit_out_of_range');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
describe('Lesson 14: op-amp gains, limits, faults, single supply', () => {
  it('ideal closed-loop gains', () => {
    assert.equal(ok(O.closedLoopGain({ config: 'buffer' })).gain, 1);
    assert.equal(ok(O.closedLoopGain({ config: 'non_inverting', rf: 10_000, rg: 10_000 })).gain, 2);
    assert.equal(ok(O.closedLoopGain({ config: 'inverting', rf: 20_000, rin: 10_000 })).gain, -2);
    assert.equal(ok(O.closedLoopGain({ config: 'non_inverting', rf: 30_000, rg: 10_000 })).gain, 4);
    refused(O.closedLoopGain({ config: 'non_inverting', rf: 500, rg: 10_000 }), 'resistor_out_of_range');
    refused(O.closedLoopGain({ config: 'inverting', rf: 20_000, rin: 200_000 }), 'resistor_out_of_range');
    refused(O.closedLoopGain({ config: 'inverting', rf: 20_000 }), 'not_a_number');
    refused(O.closedLoopGain({ config: 'adder' as any }), 'unknown_config');
  });
  it('0.5 V peak in gives 1 V peak out with the right polarity', () => {
    const ni = ok(seen(O.opampOutput({ config: 'non_inverting', rf: 10_000, rg: 10_000, inputPeak: 0.5, supply: 'dual' })));
    close(ni.outputPeak, 1);
    assert.equal(ni.polarity, 'same');
    assert.equal(ni.clips, false);
    const inv = ok(seen(O.opampOutput({ config: 'inverting', rf: 20_000, rin: 10_000, inputPeak: 0.5, supply: 'dual' })));
    close(inv.outputPeak, -1);
    assert.equal(inv.polarity, 'inverted');
    assert.doesNotMatch(inv.message, /-/);
    assert.deepEqual(inv.outputLimits, { low: -4, high: 4 });
    assert.equal(O.OPAMP_DUAL_OUT_LIMIT_V, 4);
    const buf = ok(O.opampOutput({ config: 'buffer', inputPeak: 0.5, supply: 'dual' }));
    close(buf.outputPeak, 0.5);
  });
  it('3 V peak in demands 6 V peak and clips at the assumed ±4 V', () => {
    const r = ok(seen(O.opampOutput({ config: 'non_inverting', rf: 10_000, rg: 10_000, inputPeak: 3, supply: 'dual' })));
    close(r.demandPeak, 6);
    close(r.demandHigh, 6);
    close(r.demandLow, -6);
    close(r.outputHigh, 4);
    close(r.outputLow, -4);
    close(r.outputPeak, 4);
    assert.equal(r.clips, true);
    close(r.clipByVolts, 2);
    const inv = ok(O.opampOutput({ config: 'inverting', rf: 20_000, rin: 10_000, inputPeak: 3, supply: 'dual' }));
    close(inv.outputPeak, -4);
    assert.equal(inv.clips, true);
  });
  it('outputWave returns input, ideal demand and clipped actual output', () => {
    const w = ok(O.outputWave({ config: 'non_inverting', rf: 10_000, rg: 10_000, inputPeak: 3, supply: 'dual' }, 0.001, 1001));
    for (const k of ['t', 'input', 'opInput', 'demand', 'output']) assert.equal(w[k].length, 1001);
    close(Math.max(...w.demand), 6, 1e-4);
    close(Math.max(...w.output), 4);
    close(Math.min(...w.output), -4);
    close(Math.max(...w.input), 3, 1e-4);
    const inv = ok(O.outputWave({ config: 'inverting', rf: 20_000, rin: 10_000, inputPeak: 0.5, supply: 'dual' }, 0.001, 1001));
    const k = 250; // a quarter period of 1 kHz: the input is at its positive peak
    close(inv.input[k], 0.5, 1e-6);
    close(inv.output[k], -1, 1e-6);
    refused(O.outputWave({ config: 'buffer', inputPeak: 1, supply: 'dual' }, 0.001, 100, 50_000), 'frequency_out_of_range');
  });
  it("fault 'feedback_open': the output is driven to an output limit, in words plus the limit", () => {
    const r = ok(seen(O.opampOutput({ config: 'non_inverting', rf: 10_000, rg: 10_000, inputPeak: 0.5, supply: 'dual', fault: 'feedback_open' })));
    assert.equal(r.atLimit, true);
    assert.equal(r.clips, false);
    close(r.outputHigh, 4);
    close(r.outputLow, -4);
    assert.match(r.message, /open-loop gain/);
    assert.match(r.message, /4 V/);
    const w = ok(O.outputWave({ config: 'non_inverting', rf: 10_000, rg: 10_000, inputPeak: 0.5, supply: 'dual', fault: 'feedback_open' }, 0.002, 401));
    for (const v of w.output) assert.ok(v === 4 || v === -4);
    const still = ok(seen(O.opampOutput({ config: 'inverting', rf: 20_000, rin: 10_000, inputPeak: 0, supply: 'dual', fault: 'feedback_open' })));
    close(still.outputHigh, 4);
    close(still.outputLow, 4);
  });
  it('single supply (Lesson 14): 2.5 V reference, 1 V to 4 V output range, reference is not ground or earth', () => {
    const r = ok(seen(O.opampOutput({ config: 'non_inverting', rf: 10_000, rg: 10_000, inputPeak: 0.5, supply: 'single' })));
    close(r.referenceVolts, 2.5);
    close(r.outputHigh, 3.5);
    close(r.outputLow, 1.5);
    assert.deepEqual(r.outputLimits, { low: 1, high: 4 });
    assert.match(r.referenceNote, /not ground/);
    assert.match(r.referenceNote, /not protective earth/);
    // RF 20 kΩ (gain 3): 1 V…4 V, right at the limits, not clipped.
    const g3 = ok(seen(O.opampOutput({ config: 'non_inverting', rf: 20_000, rg: 10_000, inputPeak: 0.5, supply: 'single' })));
    close(g3.outputHigh, 4);
    close(g3.outputLow, 1);
    assert.equal(g3.clips, false);
    // RF 30 kΩ (gain 4): asks 0.5 V…4.5 V, flat at 1 V and 4 V.
    const g4 = ok(seen(O.opampOutput({ config: 'non_inverting', rf: 30_000, rg: 10_000, inputPeak: 0.5, supply: 'single' })));
    close(g4.demandHigh, 4.5);
    close(g4.demandLow, 0.5);
    close(g4.outputHigh, 4);
    close(g4.outputLow, 1);
    assert.equal(g4.clips, true);
    close(g4.clipByVolts, 0.5);
    const c = ok(O.opampOutput({ config: 'non_inverting', rf: 10_000, rg: 10_000, inputPeak: 2, supply: 'single' }));
    assert.equal(c.clips, true);
    close(c.outputHigh, 4);
    close(c.outputLow, 1);
    close(c.clipByVolts, 2.5);
    const w = ok(O.outputWave({ config: 'non_inverting', rf: 10_000, rg: 10_000, inputPeak: 0.5, supply: 'single' }, 0.001, 1001));
    close(w.output[250], 3.5, 1e-6);
    close(w.opInput[0], 2.5);
    const w4 = ok(O.outputWave({ config: 'non_inverting', rf: 30_000, rg: 10_000, inputPeak: 0.5, supply: 'single' }, 0.001, 1001));
    close(Math.max(...w4.output), 4);
    close(Math.min(...w4.output), 1);
    const fo = ok(O.outputWave({ config: 'non_inverting', rf: 10_000, rg: 10_000, inputPeak: 0.5, supply: 'single', fault: 'feedback_open' }, 0.002, 401));
    for (const v of fo.output) assert.ok(v === 4 || v === 1);
    assert.equal(O.OPAMP_SINGLE_REF_V, 2.5);
    assert.equal(O.OPAMP_SINGLE_OUT_MIN_V, 1);
    assert.equal(O.OPAMP_SINGLE_OUT_MAX_V, 4);
    assert.match(O.OPAMP_MODEL_NOTE, /1 V to 4 V/);
  });
  it('inputSwing: 3 V peak on the 2.5 V reference swings −0.5 V…5.5 V, past both rails of the single supply', () => {
    const s = ok(O.inputSwing('single', 3));
    close(s.high, 5.5);
    close(s.low, -0.5);
    assert.deepEqual(s.railVolts, { low: 0, high: 5 });
    assert.equal(s.withinRails, false);
    assert.equal(ok(O.inputSwing('single', 0.5)).withinRails, true);
    assert.equal(ok(O.inputSwing('dual', 3)).withinRails, true);
    close(ok(O.inputSwing('dual', 3)).low, -3);
    refused(O.inputSwing('single', 6), 'input_out_of_range');
    refused(O.inputSwing('single', NaN), 'not_a_number');
    refused(O.inputSwing('triple' as any, 1), 'unknown_supply');
  });
  it('input coupling open: no AC at the op-amp input; output shows only the reference', () => {
    const d = ok(seen(O.opampOutput({ config: 'non_inverting', rf: 10_000, rg: 10_000, inputPeak: 0.5, supply: 'dual', fault: 'input_coupling_open' })));
    assert.equal(d.opInputPeak, 0);
    assert.equal(d.outputPeak, 0);
    assert.equal(d.outputHigh, 0);
    const s = ok(O.opampOutput({ config: 'non_inverting', rf: 10_000, rg: 10_000, inputPeak: 0.5, supply: 'single', fault: 'input_coupling_open' }));
    close(s.outputHigh, 2.5);
    close(s.outputLow, 2.5);
  });
  it('refusals', () => {
    refused(O.opampOutput({ config: 'buffer', inputPeak: 6, supply: 'dual' }), 'input_out_of_range');
    refused(O.opampOutput({ config: 'buffer', inputPeak: NaN, supply: 'dual' }), 'not_a_number');
    refused(O.opampOutput({ config: 'buffer', inputPeak: 1, supply: 'triple' as any }), 'unknown_supply');
    refused(O.opampOutput({ config: 'buffer', inputPeak: 1, supply: 'dual', fault: 'smoke' as any }), 'unknown_fault');
  });
});

describe('Case B: preamp with the wrong output', () => {
  it('the four variants read as the spec says', () => {
    const c = ok(O.caseBReadings('correct'));
    close(c.outputPeakVolts, 1);
    assert.equal(c.measuredRatio, 2);
    assert.equal(c.gainCorrect, true);
    const rf = ok(O.caseBReadings('rf_30k'));
    assert.equal(rf.gainFromResistors, 4);
    close(rf.outputPeakVolts, 2);
    assert.equal(rf.clips, false, 'inside the declared limits');
    assert.equal(rf.gainCorrect, false);
    const open = ok(O.caseBReadings('input_coupling_open'));
    close(open.sourcePeakVolts, 0.5);
    assert.equal(open.opInputPeakVolts, 0);
    assert.equal(open.outputPeakVolts, 0);
    assert.equal(open.measuredRatio, null);
    const od = ok(O.caseBReadings('input_overdriven'));
    assert.equal(od.clips, true);
    assert.equal(od.gainFromResistors, 2, 'clipping with the CORRECT gain');
    assert.equal(od.gainCorrect, true);
    close(od.outputPeakVolts, 4);
    close(od.demandPeakVolts, 6);
    refused(O.caseBReadings('melted' as any), 'unknown_variant');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
describe('Lesson 15: summing, differential receiver, loading, output load', () => {
  const two = (phase2: number) => ({
    rf: 10_000,
    inputs: [
      { peak: 0.1, phaseDeg: 0, rOhms: 10_000 },
      { peak: 0.1, phaseDeg: phase2, rOhms: 10_000 },
    ],
  });
  it('two 0.1 V peak in-phase inputs give −0.2 V peak; 180° apart cancel', () => {
    const a = ok(S.summingAmp(two(0)));
    close(a.outputPeak, 0.2);
    close(a.signedPeakVsInput1, -0.2);
    close(a.outputPhaseDeg, 180);
    assert.equal(a.cancelled, false);
    const b = ok(S.summingAmp(two(180)));
    assert.equal(b.outputPeak, 0);
    assert.equal(b.cancelled, true);
    const c = ok(S.summingAmp(two(90)));
    close(c.outputPeak, 0.2 / Math.SQRT2);
    const w = ok(S.summingWave(two(0), 0.001, 1001));
    close(w.output[250], -0.2, 1e-6);
    const z = ok(S.summingWave(two(180), 0.001, 1001));
    for (const v of z.output) assert.ok(Math.abs(v) < 1e-12);
  });
  it('uncorrelated sources add as power, with the formula exported', () => {
    const u = ok(S.uncorrelatedSum({ rf: 10_000, inputs: [{ rmsVolts: 0.1, rOhms: 10_000 }, { rmsVolts: 0.1, rOhms: 10_000 }] }));
    close(u.outputRms, 0.1 * Math.SQRT2);
    close(u.coherentInPhaseRms, 0.2);
    assert.equal(u.formula, S.UNCORRELATED_FORMULA);
    refused(S.uncorrelatedSum({ rf: 10_000, inputs: [] }), 'input_count_out_of_range');
  });
  it('differential receiver: 0.2 V difference ideally; finite CMRR leaks the common mode', () => {
    const i = ok(S.differentialReceiver({ ...S.DIFF_EXAMPLE }));
    close(i.plusTotal, 0.3);
    close(i.minusTotal, 0.1);
    close(i.differenceVolts, 0.2);
    close(i.commonModeVolts, 0.2);
    close(i.output, 0.2);
    assert.equal(i.leakedCommonMode, 0);
    assert.equal(i.model, 'ideal');
    const f = ok(S.differentialReceiver({ ...S.DIFF_EXAMPLE, cmrrDb: 40 }));
    close(f.leakedCommonMode, 0.2 * calcOut('level', 'dbToAmp', { dbAmp: -40 }, 'AMPLITUDE RATIO'));
    close(f.leakedCommonMode, 0.002);
    close(f.output, 0.202);
    close(f.idealOutput, 0.2);
    refused(S.differentialReceiver({ ...S.DIFF_EXAMPLE, cmrrDb: 10 }), 'cmrr_out_of_range');
    refused(S.differentialReceiver({ ...S.DIFF_EXAMPLE, commonMode: 9 }), 'common_mode_out_of_range');
  });
  it('source loading: 100 kΩ instrument into 10 kΩ, direct and through a buffer', () => {
    const d = ok(S.sourceLoading({ buffered: false }));
    assert.equal(d.sourceOhms, S.INSTRUMENT_SOURCE_OHMS);
    assert.equal(d.loadOhms, S.LOW_INPUT_OHMS);
    close(d.keptRatio, 10_000 / 110_000);
    close(d.keptDb, calcOut('level', 'ampToDb', { ampRatio: 10_000 / 110_000 }, 'LEVEL CHANGE'));
    close(d.keptDb, -20.827853703);
    close(d.lostDb, 20.827853703);
    const b = ok(S.sourceLoading({ buffered: true }));
    assert.equal(b.bufferInputOhms, S.BUFFER_INPUT_OHMS);
    close(b.keptRatio, 10_000_000 / 10_100_000);
    close(b.keptDb, -0.0864274757);
    assert.ok(b.lostDb < d.lostDb);
    close(b.loadVolts, b.keptRatio, 1e-6, 1e-9);
    refused(S.sourceLoading({ sourceOhms: 10, buffered: false }), 'source_out_of_range');
    refused(S.sourceLoading({ loadOhms: 10, buffered: false }), 'load_out_of_range');
    refused(S.sourceLoading({ buffered: true, bufferInputOhms: 10 }), 'buffer_input_out_of_range');
    refused(S.sourceLoading({ buffered: true, sourceVolts: -1 }), 'source_volts_out_of_range');
    refused(S.sourceLoading({ buffered: true, sourceVolts: NaN }), 'not_a_number');
  });
  it("source loading with Lesson 15's values: 100 mV behind 10 kΩ into 10 kΩ = 50 mV; through a 1 MΩ buffer = 99.01 mV", () => {
    const lesson = { sourceOhms: 10_000, loadOhms: 10_000, bufferInputOhms: 1_000_000, sourceVolts: 0.1 };
    const d = ok(S.sourceLoading({ ...lesson, buffered: false }));
    close(d.keptRatio, 0.5);
    close(d.loadVolts, 0.05);
    assert.equal(d.bufferInputOhms, null);
    const b = ok(S.sourceLoading({ ...lesson, buffered: true }));
    close(b.keptRatio, 1_000_000 / 1_010_000);
    close(b.loadVolts, 0.1 * (1_000_000 / 1_010_000));
    close(b.loadVolts, 0.0990099);
    assert.equal(b.bufferInputOhms, 1_000_000);
    assert.equal(b.seenOhms, 1_000_000);
  });
  it('differentialWave: hot and cold carry the signal opposite plus the common mode; the output keeps only the difference', () => {
    const w = ok(S.differentialWave({ signalPeak: 0.1, commonMode: 0.2 }, 0.001, 1001));
    for (const k of ['t', 'hot', 'cold', 'output']) assert.equal(w[k].length, 1001);
    close(w.hot[250], 0.3, 1e-6);
    close(w.cold[250], 0.1, 1e-6);
    close(w.output[250], 0.2, 1e-6);
    close(Math.max(...w.output), 0.2, 1e-6);
    close(Math.min(...w.output), -0.2, 1e-6);
    const c = ok(S.differentialWave({ signalPeak: 0.1, commonMode: 0 }, 0.001, 1001));
    close(c.hot[250], 0.1, 1e-6);
    close(c.cold[250], -0.1, 1e-6);
    refused(S.differentialWave({ signalPeak: 0.1, commonMode: 9 }, 0.001, 100), 'common_mode_out_of_range');
    refused(S.differentialWave({ signalPeak: 0.1, commonMode: 0 }, 0.001, 100, 5), 'frequency_out_of_range');
  });
  it('summingWave: inputs of different frequencies (1 kHz + 1.5 kHz) add sample by sample; their RMS over 2 ms is the power sum', () => {
    const p = {
      rf: 10_000,
      inputs: [
        { peak: 0.1, phaseDeg: 0, rOhms: 10_000, freqHz: 1000 },
        { peak: 0.1, phaseDeg: 0, rOhms: 10_000, freqHz: 1500 },
      ],
    };
    const n = 2000;
    const w = ok(S.summingWave(p, 0.002 * (n - 1) / n, n));
    const rms = Math.sqrt(w.output.reduce((a: number, v: number) => a + v * v, 0) / n);
    close(rms, 0.1, 1e-6);
    close(w.output[100], -(w.inputs[0][100] + w.inputs[1][100]), 1e-9);
    refused(S.summingWave({ ...p, inputs: [{ ...p.inputs[0], freqHz: 50_000 }] }, 0.002, 100), 'frequency_out_of_range');
  });
  it('outputLoadCheck: within or too low, in words', () => {
    const w = ok(seen(S.outputLoadCheck(10_000)));
    assert.equal(w.status, 'within');
    assert.equal(w.minLoadOhms, S.STAGE_MIN_LOAD_OHMS);
    const lo = ok(seen(S.outputLoadCheck(600, 2_000)));
    assert.equal(lo.status, 'too_low');
    assert.match(lo.message, /2 kΩ/);
    assert.equal(ok(S.outputLoadCheck(2_000, 2_000)).status, 'within');
    refused(S.outputLoadCheck(0), 'resistance_zero_or_negative');
    refused(S.outputLoadCheck(NaN), 'not_a_number');
  });
  it('summing refusals', () => {
    refused(S.summingAmp({ rf: 10_000, inputs: [] }), 'input_count_out_of_range');
    refused(S.summingAmp({ rf: 500, inputs: [{ peak: 0.1, phaseDeg: 0, rOhms: 10_000 }] }), 'resistor_out_of_range');
    refused(S.summingAmp({ rf: 10_000, inputs: [{ peak: 2, phaseDeg: 0, rOhms: 10_000 }] }), 'input_out_of_range');
    refused(S.summingAmp({ rf: 10_000, inputs: [{ peak: 0.1, phaseDeg: 400, rOhms: 10_000 }] }), 'phase_out_of_range');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
describe('Lesson 16: reservoir ripple, regulator', () => {
  it('ΔV ≈ I ÷ (f × C): 0.1 V, 0.0833 V, 1 V; flags when the approximation does not hold', () => {
    const a = ok(P.reservoirRipple({ loadAmps: 0.01, rippleHz: 100, capacitanceF: 1000e-6 }));
    close(a.approxVpp, 0.1);
    assert.equal(a.railVolts, 9);
    assert.equal(a.approximationHolds, true);
    assert.equal(a.simplifiedVpp, null);
    close(a.reportedVpp, 0.1);
    assert.equal(a.reportedModel, 'small_ripple');
    const b = ok(P.reservoirRipple({ loadAmps: 0.01, rippleHz: 120, capacitanceF: 1000e-6 }));
    close(b.approxVpp, 0.0833333333333);
    const c = ok(seen(P.reservoirRipple({ loadAmps: 0.01, rippleHz: 100, capacitanceF: 100e-6 })));
    close(c.approxVpp, 1);
    assert.equal(c.approximationHolds, false, '1 V is more than 5 % of a 9 V rail');
    assert.ok(c.note);
    assert.equal(c.reportedModel, 'simplified');
    assert.ok(c.simplifiedVpp > 0.7 && c.simplifiedVpp < 1, `simplified ${c.simplifiedVpp}`);
    assert.equal(c.reportedVpp, c.simplifiedVpp);
    const d = ok(P.reservoirRipple({ loadAmps: 0.005, rippleHz: 100, capacitanceF: 100e-6, railVolts: 12 }));
    assert.equal(d.approximationHolds, true, '0.5 V is within 5 % of a 12 V rail');
    assert.equal(P.PSU_APPROX_FRACTION, 0.05);
    const e = ok(P.reservoirRipple({ loadAmps: 0.01, rippleHz: 120, capacitanceF: 1000e-6 * 0.1 }));
    assert.equal(e.approximationHolds, false, '833.3 mV is more than 5 % of a 9 V rail (Lesson 16 calls it rough)');
  });
  it('the simplified model matches an independent small-step simulation', () => {
    for (const [I, f, C] of [
      [0.01, 100, 100e-6],
      [0.1, 120, 220e-6],
      [0.5, 100, 10e-6],
    ]) {
      const k = I / C;
      const src = (t: number) => 9 * Math.abs(Math.sin(Math.PI * f * t));
      const steps = 400_000;
      const span = 2 / f;
      const dt = span / steps;
      let vc = 9;
      let lo = Infinity;
      let hi = -Infinity;
      for (let n = 1; n <= steps; n++) {
        const t = 0.5 / f + n * dt;
        vc = Math.max(src(t), Math.max(0, vc - k * dt));
        if (n > steps / 2) {
          lo = Math.min(lo, vc);
          hi = Math.max(hi, vc);
        }
      }
      const r = ok(P.reservoirRipple({ loadAmps: I, rippleHz: f, capacitanceF: C }));
      assert.notEqual(r.simplifiedVpp, null);
      close(r.simplifiedVpp, hi - lo, 2e-3, 1e-4);
    }
  });
  it('rippleWave peak-to-peak equals the reported value in both models', () => {
    for (const C of [1000e-6, 100e-6]) {
      const r = ok(P.reservoirRipple({ loadAmps: 0.01, rippleHz: 100, capacitanceF: C }));
      const w = ok(P.rippleWave({ loadAmps: 0.01, rippleHz: 100, capacitanceF: C }, 0.05, 20_000));
      assert.equal(w.model, r.approximationHolds ? 'small_ripple_sawtooth' : 'simplified');
      close(Math.max(...w.volts) - Math.min(...w.volts), r.reportedVpp, 5e-3);
      close(Math.max(...w.volts), 9, 1e-6);
    }
  });
  it('linear regulator: 9 V in, 5 V out, 100 mA → 0.4 W; dropout and heat against assumed limits', () => {
    const r = ok(seen(P.regulatorCheck(P.REG_EXAMPLE)));
    close(r.dissipationWatts, 0.4);
    assert.equal(r.status, 'regulating');
    assert.equal(r.dropoutVolts, 2);
    assert.equal(r.heatLimitWatts, 1);
    assert.equal(r.hot, false);
    assert.equal(r.heatNote, null);
    const d = ok(seen(P.regulatorCheck({ vinVolts: 6, voutVolts: 5, loadAmps: 0.1 })));
    assert.equal(d.status, 'dropout');
    close(d.outputVolts, 4);
    assert.match(d.message, /no longer held/);
    const z = ok(seen(P.regulatorCheck({ vinVolts: 1, voutVolts: 5, loadAmps: 0.1 })));
    assert.equal(z.outputVolts, 0);
    const edge = ok(P.regulatorCheck({ vinVolts: 7, voutVolts: 5, loadAmps: 0.1 }));
    assert.equal(edge.status, 'regulating');
    const h = ok(seen(P.regulatorCheck({ vinVolts: 12, voutVolts: 5, loadAmps: 0.5 })));
    close(h.dissipationWatts, 3.5);
    assert.equal(h.hot, true);
    assert.ok(h.heatNote);
    refused(P.regulatorCheck({ vinVolts: 30, voutVolts: 5, loadAmps: 0.1 }), 'vin_out_of_range');
    refused(P.regulatorCheck({ vinVolts: 9, voutVolts: 1, loadAmps: 0.1 }), 'vout_out_of_range');
    refused(P.regulatorCheck({ vinVolts: 9, voutVolts: 5, loadAmps: 2 }), 'load_out_of_range');
    refused(P.reservoirRipple({ loadAmps: 0.01, rippleHz: 50, capacitanceF: 1e-3 }), 'ripple_hz_out_of_range');
    refused(P.reservoirRipple({ loadAmps: 0.01, rippleHz: 100, capacitanceF: 1 }), 'capacitance_out_of_range');
    refused(P.reservoirRipple({ loadAmps: 0, rippleHz: 100, capacitanceF: 1e-3 }), 'load_out_of_range');
    refused(P.reservoirRipple({ loadAmps: 0.01, rippleHz: 100, capacitanceF: 1e-3, railVolts: 40 }), 'rail_out_of_range');
  });
});

describe('Lesson 16 bench (BENCH-D2): the short-formula model and the AC-coupled trace', () => {
  const SF = 'short_formula';
  it('short_formula prints the short formula everywhere it gives a number, rough past 5 % of the rail', () => {
    for (const [I, f, C, vpp, holds] of [
      [0.01, 100, 1000e-6, 0.1, true],
      [0.01, 120, 1000e-6, 0.0833333333333, true],
      [0.1, 100, 1000e-6, 1, false],
      [0.1, 120, 1000e-6, 0.833333333333, false],
      [0.01, 100, 100e-6, 1, false],
      [0.01, 120, 100e-6, 0.833333333333, false],
    ] as const) {
      const r = ok(seen(P.reservoirRipple({ loadAmps: I, rippleHz: f, capacitanceF: C, model: SF })));
      assert.equal(r.model, SF);
      close(r.reportedVpp, vpp);
      close(r.approxVpp, vpp);
      assert.equal(r.reportedModel, 'small_ripple');
      assert.equal(r.approximationHolds, holds);
      assert.equal(r.note === null, holds);
      if (!holds) assert.ok(r.simplifiedVpp < r.approxVpp, 'the simplified model stays below the short formula');
    }
  });
  it('short_formula gives no number past half the rail (100 µF feeding 100 mA)', () => {
    assert.equal(P.PSU_SHORT_FORMULA_LIMIT_FRACTION, 0.5);
    for (const f of [100, 120]) {
      refused(seen(P.reservoirRipple({ loadAmps: 0.1, rippleHz: f, capacitanceF: 100e-6, model: SF })), 'beyond_short_formula');
      refused(P.rippleWave({ loadAmps: 0.1, rippleHz: f, capacitanceF: 100e-6, model: SF }, 0.02, 200), 'beyond_short_formula');
      // The default model still answers with the simplified value (Case C relies on it).
      assert.equal(ok(P.reservoirRipple({ loadAmps: 0.1, rippleHz: f, capacitanceF: 100e-6 })).reportedModel, 'simplified');
    }
    refused(P.reservoirRipple({ loadAmps: 0.01, rippleHz: 100, capacitanceF: 1e-3, model: 'guess' as any }), 'unknown_model');
  });
  it('rippleWave: a sawtooth with the short formula, and acVolts averages to 0 over a period in both models', () => {
    for (const [C, model] of [
      [1000e-6, SF],
      [100e-6, SF],
      [1000e-6, 'auto'],
      [100e-6, 'auto'],
    ] as const) {
      const p = { loadAmps: 0.01, rippleHz: 100, capacitanceF: C, model };
      const r = ok(P.reservoirRipple(p));
      const w = ok(P.rippleWave(p, 0.01, 4001));
      assert.equal(w.model, r.reportedModel === 'small_ripple' ? 'small_ripple_sawtooth' : 'simplified');
      close(Math.max(...w.volts) - Math.min(...w.volts), r.reportedVpp, 5e-3);
      close(Math.max(...w.acVolts) - Math.min(...w.acVolts), r.reportedVpp, 5e-3);
      const mean = w.acVolts.slice(0, 4000).reduce((s: number, v: number) => s + v, 0) / 4000;
      close(mean, 0, 0, 2e-3 * r.reportedVpp);
      w.volts.forEach((v: number, i: number) => close(w.acVolts[i], v - w.averageVolts, 1e-9, 1e-9));
      allFinite(w);
    }
    const saw = ok(P.rippleWave({ loadAmps: 0.01, rippleHz: 100, capacitanceF: 100e-6, model: SF }, 0.02, 2001));
    close(saw.averageVolts, 9 - 0.5);
    close(Math.max(...saw.acVolts), 0.5, 1e-9);
  });
  // FX6 round 3 (ruling R14): Case C (and Lesson 16's scope and spectrum) read the charge-and-drain model at EVERY size.
  it("model 'charge_drain': the simplified model at small ripple too; the short formula stays as approxVpp; Case C reads it", () => {
    const a = ok(P.reservoirRipple({ loadAmps: 0.01, rippleHz: 100, capacitanceF: 1000e-6, model: 'charge_drain' }));
    close(a.approxVpp, 0.1);
    assert.equal(a.approximationHolds, true);
    assert.equal(a.reportedModel, 'simplified');
    assert.equal(a.note, null);
    close(a.reportedVpp, 0.0953072053375, 1e-9);
    close(ok(P.reservoirRipple({ loadAmps: 0.01, rippleHz: 120, capacitanceF: 1000e-6, model: 'charge_drain' })).reportedVpp, 0.0797601591787, 1e-9);
    const w = ok(P.rippleWave({ loadAmps: 0.01, rippleHz: 100, capacitanceF: 1000e-6, model: 'charge_drain' }, 0.05, 20_000));
    assert.equal(w.model, 'simplified');
    close(Math.max(...w.volts) - Math.min(...w.volts), a.reportedVpp, 5e-3);
    close(ok(P.noiseEvidence('failed_capacitor')).railRippleVpp, ok(P.reservoirRipple({ loadAmps: 0.01, rippleHz: 100, capacitanceF: 100e-6 })).simplifiedVpp);
    close(ok(P.noiseEvidence('nominal')).railRippleVpp, a.reportedVpp);
    // 'auto' is unchanged: the short formula while it holds.
    close(ok(P.reservoirRipple({ loadAmps: 0.01, rippleHz: 100, capacitanceF: 1000e-6 })).reportedVpp, 0.1);
    refused(P.reservoirRipple({ loadAmps: 0.01, rippleHz: 100, capacitanceF: 1000e-6, model: 'guess' as any }), 'unknown_model');
  });
});

describe('Case C: noise in an audio device', () => {
  it('nominal, failed capacitor and injected noise are told apart by the rail AND the signal path', () => {
    const n = ok(P.noiseEvidence('nominal'));
    const f = ok(P.noiseEvidence('failed_capacitor'));
    const j = ok(P.noiseEvidence('injected_noise'));
    close(n.railRippleVpp, 0.0953072053375, 1e-9);
    assert.equal(n.capacitanceF, 1000e-6);
    assert.equal(f.capacitanceF, 100e-6);
    assert.ok(f.railRippleVpp > 5 * n.railRippleVpp, 'the failed capacitor raises the rail ripple');
    assert.equal(f.approximationHolds, false);
    assert.equal(f.railRippleModel, 'simplified');
    close(j.railRippleVpp, n.railRippleVpp, 1e-9);
    assert.equal(n.dominantOutputHz, 100);
    assert.equal(f.dominantOutputHz, 100);
    assert.equal(j.dominantOutputHz, P.INJECTED_NOISE_HZ);
    assert.ok(![50, 60, 100, 120].includes(P.INJECTED_NOISE_HZ));
    assert.ok(f.outputNoiseVpp > 5 * n.outputNoiseVpp);
    assert.ok(j.outputNoiseVpp > 5 * n.outputNoiseVpp);
    assert.ok(j.outputNoiseVpp / f.outputNoiseVpp < 4 && f.outputNoiseVpp / j.outputNoiseVpp < 4, 'the output level alone does not tell them apart');
    close(n.outputNoiseVpp, n.railRippleVpp * calcOut('level', 'dbToAmp', { dbAmp: -40 }, 'AMPLITUDE RATIO'));
    close(j.outputComponents[1].vpp, 2 * P.INJECTED_NOISE_PEAK_V * P.CASE_C_STAGE_GAIN);
    assert.deepEqual(j.assumed, { psrrDb: 40, stageGain: 2, injectedHz: 2000, injectedPeakVolts: 0.005 });
    refused(P.noiseEvidence('smoke' as any), 'unknown_variant');
  });
  it('noiseWave: rail and output traces', () => {
    for (const v of P.CASE_C_VARIANTS) {
      const w = ok(P.noiseWave(v, 0.02, 4000));
      assert.equal(w.rail.length, 4000);
      allFinite(w);
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
describe('Lesson 17: sampling, quantizing, overrange, which block', () => {
  it('fs 8 kHz, 5 kHz in → 3 kHz; Nyquist 4 kHz; the samples are the alias sine’s samples', () => {
    const a = ok(Q.aliasFrequency(5000, 8000));
    assert.equal(a.aliasHz, 3000);
    assert.equal(a.aliasSignedHz, -3000);
    assert.equal(a.nyquistHz, 4000);
    assert.equal(a.aliased, true);
    const b = ok(Q.aliasFrequency(3000, 8000));
    assert.equal(b.aliasHz, 3000);
    assert.equal(b.aliased, false);
    assert.equal(ok(Q.aliasFrequency(9000, 8000)).aliasHz, 1000);
    const s = ok(Q.samples(5000, 8000, 32));
    for (let k = 0; k < 32; k++) close(s.v[k], Math.sin(2 * Math.PI * -3000 * (k / 8000)), 1e-9, 1e-9);
    const aw = ok(Q.aliasWave(5000, 8000, 31 / 8000, 32));
    for (let k = 0; k < 32; k++) close(aw.v[k], s.v[k], 1e-9, 1e-9);
    const c = ok(Q.continuous(5000, 0.001, 101));
    assert.equal(c.v.length, 101);
    assert.match(Q.SAMPLING_NOTE, /phone/);
    refused(Q.aliasFrequency(5000, 100), 'sample_rate_out_of_range');
    refused(Q.aliasFrequency(-1, 8000), 'frequency_out_of_range');
    refused(Q.samples(5000, 8000, 0), 'sample_count_out_of_range');
  });
  it('uniform quantizer: levels, step, value, clipping', () => {
    const q = ok(Q.quantize(3, 1, 0.3));
    assert.equal(q.levels, 8);
    close(q.stepVolts, 0.25);
    close(q.quantizedVolts, 0.25);
    assert.equal(q.code, 1);
    close(q.errorVolts, 0.05);
    const hi = ok(Q.quantize(3, 1, 2));
    assert.equal(hi.clipped, true);
    assert.equal(hi.code, 3);
    close(hi.quantizedVolts, 0.75);
    const lo = ok(Q.quantize(3, 1, -2));
    assert.equal(lo.code, -4);
    close(lo.quantizedVolts, -1);
    const b16 = ok(Q.quantize(16, 1, 0.5));
    assert.equal(b16.levels, 65536);
    close(b16.stepVolts, 2 / 65536);
    const qs = ok(Q.quantizedSamples(1000, 8000, 16, 4, 1, 0.9));
    for (const v of qs.q) assert.ok(Math.abs(v / qs.stepVolts - Math.round(v / qs.stepVolts)) < 1e-9);
    refused(Q.quantize(1, 1, 0), 'bits_out_of_range');
    refused(Q.quantize(8.5, 1, 0), 'bits_out_of_range');
    refused(Q.quantize(8, 50, 0), 'full_scale_out_of_range');
  });
  it('converter overrange clips AT THE CONVERTER regardless of digital volume; three separate flags', () => {
    for (const db of [0, -6, -20, -60]) {
      const r = ok(seen(Q.converterChain({ inputPeakVolts: 1, analogGain: 4, digitalVolumeDb: db, outputGain: 1 })));
      assert.equal(r.converter.clips, true);
      assert.equal(r.clippedBeforeDigitalVolume, true);
      assert.equal(r.analog.clips, false);
      assert.equal(r.output.clips, false);
    }
    const a = ok(seen(Q.converterChain({ inputPeakVolts: 20, analogGain: 1, digitalVolumeDb: 0, outputGain: 1 })));
    assert.equal(a.analog.clips, true);
    close(a.analog.peakVolts, 10);
    const o = ok(seen(Q.converterChain({ inputPeakVolts: 1, analogGain: 1.5, digitalVolumeDb: 0, outputGain: 4 })));
    assert.equal(o.analog.clips, false);
    assert.equal(o.converter.clips, false);
    assert.equal(o.output.clips, true);
    close(o.output.demandVolts, 6);
    close(o.output.peakVolts, 5);
    const clean = ok(seen(Q.converterChain({ inputPeakVolts: 1, analogGain: 1, digitalVolumeDb: -6, outputGain: 1 })));
    assert.equal(clean.analog.clips || clean.converter.clips || clean.output.clips, false);
    close(clean.digital.ratio, calcOut('level', 'dbToAmp', { dbAmp: -6 }, 'AMPLITUDE RATIO'));
    assert.equal(a.analog.limitVolts, Q.ANALOG_STAGE_LIMIT_V);
    assert.equal(a.converter.fullScaleVolts, Q.CONVERTER_FULL_SCALE_V);
    assert.equal(a.output.limitVolts, Q.OUTPUT_STAGE_LIMIT_V);
    refused(Q.converterChain({ inputPeakVolts: 1, analogGain: 1, digitalVolumeDb: 6, outputGain: 1 }), 'digital_volume_out_of_range');
  });
  it('blockFor: five symptoms, one block and one test point each', () => {
    const blocks = new Set<string>();
    assert.equal(Q.SYMPTOMS.length, 5);
    for (const s of Q.SYMPTOMS) {
      const r = ok(seen(Q.blockFor(s)));
      assert.ok(Q.CHAIN_BLOCKS.includes(r.block));
      assert.ok(r.testPoint in Q.TEST_POINTS);
      assert.ok(r.why.length > 20);
      blocks.add(r.block);
    }
    assert.equal(blocks.size, 5, 'each symptom points at a different block');
    assert.equal(ok(Q.blockFor('alias_frequency')).block, 'anti_alias_filter');
    assert.equal(ok(Q.blockFor('clipped_at_any_volume')).block, 'converter');
    assert.equal(ok(Q.blockFor('clicks_and_pitch_wobble')).block, 'clock');
    refused(Q.blockFor('smoke' as any), 'unknown_symptom');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
describe('Lesson 17 bench (BENCH-D2): the sampling close-up', () => {
  const view = (freqHz: number, filter: 'in' | 'out', level: 'normal' | 'too_hot', tEnd = 0.001, n = 401) =>
    ok(seen(Q.sampleView({ freqHz, sampleRateHz: Q.ALIAS_EXAMPLE.sampleRateHz, filter, inputPeakVolts: Q.LESSON17_LEVEL_PEAK_V[level], turnDownDb: level === 'too_hot' ? Q.TURN_DOWN_DB : null }, tEnd, n)));
  it('the turned-down trace is half the level, −6.02 dB, from the calculator', () => {
    close(Q.TURN_DOWN_DB, calcOut('level', 'ampToDb', { ampRatio: 0.5 }, 'LEVEL CHANGE'));
    close(Q.TURN_DOWN_DB, -6.020599913279624);
    assert.ok(Q.LESSON17_LEVEL_PEAK_V.normal < Q.CONVERTER_FULL_SCALE_V && Q.LESSON17_LEVEL_PEAK_V.too_hot > Q.CONVERTER_FULL_SCALE_V);
  });
  it('ideal filter: 1 and 3 kHz pass either way; 5 kHz is removed with FILTER IN and comes out as 3 kHz with FILTER OUT', () => {
    for (const filter of ['in', 'out'] as const) {
      const a = view(1000, filter, 'normal');
      assert.equal(a.outHz, 1000);
      assert.equal(a.samplesPerCycle, 8);
      assert.equal(a.removed || a.aliased || a.clipped, false);
      const b = view(3000, filter, 'normal');
      assert.equal(b.outHz, 3000);
      assert.ok(b.samplesPerCycle < 3);
    }
    const c = view(5000, 'in', 'normal');
    assert.equal(c.removed, true);
    assert.equal(c.outHz, null);
    assert.equal(c.cutoffHz, 4000);
    for (const v of [...c.dots.v, ...c.rebuilt.v]) assert.equal(v, 0);
    const d = view(5000, 'out', 'normal');
    assert.equal(d.aliased, true);
    assert.equal(d.outHz, 3000);
  });
  it('the rebuilt wave passes through every sample, and for an unclipped sine IS the alias sine', () => {
    for (const f of [1000, 3000, 5000]) {
      const r = view(f, 'out', 'normal', 0.001, 401);
      r.dots.t.forEach((tk: number, k: number) => {
        const i = Math.round((tk / 0.001) * 400);
        close(r.rebuilt.v[i], r.dots.v[k], 1e-9, 1e-9);
        close(r.dots.v[k], 1.5 * Math.sin(2 * Math.PI * f * tk), 1e-9, 1e-9);
      });
      const aw = ok(Q.aliasWave(f, 8000, 0.001, 401));
      r.rebuilt.v.forEach((v: number, i: number) => close(v, 1.5 * aw.v[i], 1e-9, 1e-9));
    }
  });
  it('TOO HOT: samples past full scale are written as full scale; turning down afterward keeps the flat tops', () => {
    for (const f of [1000, 3000, 5000]) {
      const r = view(f, 'out', 'too_hot');
      assert.equal(r.clipped, true);
      assert.ok(r.dots.v.some((v: number) => v === 2) && r.dots.v.every((v: number) => Math.abs(v) <= 2));
      r.dots.t.forEach((_: number, k: number) => {
        const i = Math.round((r.dots.t[k] / 0.001) * 400);
        close(r.rebuilt.v[i], r.dots.v[k], 1e-9, 1e-9);
      });
      close(r.turnedDown.ratio, 0.5);
      r.turnedDown.dots.v.forEach((v: number, k: number) => close(v, r.dots.v[k] * 0.5, 1e-9, 1e-12));
      assert.ok(r.turnedDown.dots.v.some((v: number) => Math.abs(v - 1) < 1e-9), 'the turned-down tops sit at half of full scale, still flat');
    }
    assert.equal(view(5000, 'in', 'too_hot').clipped, false, 'a removed input reaches nothing to clip');
  });
  it('refusals and a finite sweep', () => {
    refused(Q.sampleView({ freqHz: 1000.5, sampleRateHz: 8000, filter: 'in', inputPeakVolts: 1 }, 0.001, 10), 'not_whole_hertz');
    refused(Q.sampleView({ freqHz: 1000, sampleRateHz: 8000, filter: 'maybe' as any, inputPeakVolts: 1 }, 0.001, 10), 'unknown_filter');
    refused(Q.sampleView({ freqHz: 1000, sampleRateHz: 8000, filter: 'in', inputPeakVolts: 30 }, 0.001, 10), 'input_out_of_range');
    refused(Q.sampleView({ freqHz: 1000, sampleRateHz: 8000, filter: 'in', inputPeakVolts: 1, turnDownDb: 3 }, 0.001, 10), 'digital_volume_out_of_range');
    refused(Q.sampleView({ freqHz: 1000, sampleRateHz: 8000, filter: 'in', inputPeakVolts: 1 }, 2, 10), 'time_span_out_of_range');
    for (const f of [0, 1000, 3000, 4000, 5000, 8000, 9000, 20_000])
      for (const filter of ['in', 'out'] as const)
        for (const A of [0, 1.5, 3])
          for (const turnDownDb of [null, -6, -60]) {
            const r = ok(seen(Q.sampleView({ freqHz: f, sampleRateHz: 8000, filter, inputPeakVolts: A, turnDownDb }, 0.002, 200)));
            allFinite(r);
            if (r.outHz === null) for (const v of r.rebuilt.v) close(v, 0, 0, 1e-9);
          }
  });
});

describe('Sweep over every documented control position: finite outputs only', () => {
  it('Lesson 12', () => {
    for (const supplyVolts of [0, 3, 5, 9, 12])
      for (const forwardVolts of [1.5, 2, 3.5])
        for (const resistorOhms of [100, 330, 1000, 10_000])
          for (const reversed of [false, true]) allFinite(ok(seen(D.ledCircuit({ supplyVolts, forwardVolts, resistorOhms, reversed }))));
    for (const mode of ['half', 'full'])
      for (const lineHz of [50, 60])
        for (const diodes of ['ideal', 'drop'])
          for (const sm of [null, ...[10e-6, 100e-6, 1000e-6, 4700e-6].flatMap((c) => [100, 1000, 100_000].map((r) => ({ capacitanceF: c, loadOhms: r })))]) {
            const p = { mode, lineHz, diodes, smoothing: sm };
            allFinite(ok(seen(D.rectifier(p))));
            allFinite(ok(D.rectified(p, 0.0123)));
            allFinite(ok(D.rectifiedWave(p, 0.05, 200)));
          }
  });
  it('Lesson 13', () => {
    for (const ic of T.CE_IC_POSITIONS_A) allFinite(ok(seen(T.commonEmitter(ic))));
    for (const b of T.CE_BIAS_POSITIONS_A)
      for (const s of [0, ...T.CE_SWING_POSITIONS_A]) {
        allFinite(ok(seen(T.headroom(b, s))));
        allFinite(ok(T.collectorWave({ biasAmps: b, swingAmps: s }, 0.002, 200)));
      }
    for (const gateVolts of [0, 1, 2, 3, 5, 10])
      for (const loadOhms of [10, 100, 1000, 10_000])
        for (const supplyLimitAmps of [null, 0.01, 0.1, 3]) allFinite(ok(seen(T.mosfetSwitch({ gateVolts, supplyVolts: 12, loadOhms, supplyLimitAmps }))));
  });
  it('Lesson 14 and Case B', () => {
    const rs = [1_000, 10_000, 20_000, 30_000, 100_000];
    for (const supply of ['dual', 'single'])
      for (const fault of ['none', 'feedback_open', 'input_coupling_open'])
        for (const inputPeak of [0, 0.5, 1, 3, 5])
          for (const rf of rs)
            for (const r2 of rs)
              for (const p of [
                { config: 'buffer' },
                { config: 'non_inverting', rf, rg: r2 },
                { config: 'inverting', rf, rin: r2 },
              ]) {
                const params = { ...p, inputPeak, supply, fault };
                allFinite(ok(seen(O.opampOutput(params))));
              }
    allFinite(ok(O.outputWave({ config: 'inverting', rf: 100_000, rin: 1_000, inputPeak: 5, supply: 'single', fault: 'none' }, 0.002, 300)));
    for (const v of O.CASE_B_VARIANTS) allFinite(ok(O.caseBReadings(v)));
    for (const supply of ['dual', 'single']) for (const inputPeak of [0, 0.5, 1, 3, 5]) allFinite(ok(O.inputSwing(supply, inputPeak)));
  });
  it('Lesson 15', () => {
    for (const ph of [0, 90, 180, 270, -360, 360])
      for (const r of [1_000, 10_000, 100_000]) {
        const p = { rf: 10_000, inputs: [{ peak: 0.1, phaseDeg: 0, rOhms: 10_000 }, { peak: 1, phaseDeg: ph, rOhms: r }] };
        allFinite(ok(S.summingAmp(p)));
        allFinite(ok(S.summingWave(p, 0.001, 100)));
      }
    for (const cmrrDb of [null, 20, 40, 60, 120]) allFinite(ok(S.differentialReceiver({ ...S.DIFF_EXAMPLE, cmrrDb })));
    for (const sourceOhms of [100, 10_000, 100_000, 1_000_000])
      for (const loadOhms of [1_000, 10_000, 10_000_000]) for (const buffered of [false, true]) allFinite(ok(S.sourceLoading({ sourceOhms, loadOhms, buffered })));
    for (const bufferInputOhms of [10_000, 1_000_000, 100_000_000])
      for (const sourceVolts of [0, 0.1, 10]) for (const buffered of [false, true]) allFinite(ok(S.sourceLoading({ sourceOhms: 10_000, loadOhms: 10_000, bufferInputOhms, sourceVolts, buffered })));
    for (const commonMode of [-5, 0, 0.2, 5]) for (const cmrrDb of [null, 20, 120]) allFinite(ok(S.differentialWave({ signalPeak: 0.1, commonMode, cmrrDb }, 0.002, 200)));
    for (const l of [1, 8, 600, 2_000, 10_000, 10_000_000]) allFinite(ok(seen(S.outputLoadCheck(l))));
  });
  it('Lesson 16 and Case C', () => {
    for (const loadAmps of [0.001, 0.01, 0.1, 0.5])
      for (const rippleHz of [100, 120])
        for (const capacitanceF of [10e-6, 100e-6, 1000e-6, 10_000e-6])
          for (const railVolts of [3, 9, 15]) {
            const p = { loadAmps, rippleHz, capacitanceF, railVolts };
            allFinite(ok(seen(P.reservoirRipple(p))));
            allFinite(ok(P.rippleWave(p, 0.03, 300)));
          }
    for (const vinVolts of [0, 5, 7, 9, 12, 24])
      for (const voutVolts of [1.5, 3.3, 5, 9, 15])
        for (const loadAmps of [0, 0.1, 0.5, 1]) allFinite(ok(seen(P.regulatorCheck({ vinVolts, voutVolts, loadAmps }))));
    for (const v of P.CASE_C_VARIANTS) allFinite(ok(seen(P.noiseEvidence(v))));
  });
  it('Lesson 17', () => {
    for (const f of [0, 1000, 3000, 4000, 5000, 7000, 9000, 20_000])
      for (const fs of [8000, 44_100, 48_000]) {
        allFinite(ok(Q.aliasFrequency(f, fs)));
        allFinite(ok(Q.samples(f, fs, 64)));
        allFinite(ok(Q.aliasWave(f, fs, 0.002, 200)));
      }
    for (const bits of [2, 3, 4, 8, 16, 24]) for (const v of [-5, -1, 0, 0.3, 1, 5]) allFinite(ok(Q.quantize(bits, 1, v)));
    for (const inputPeakVolts of [0, 0.5, 1, 5, 20])
      for (const analogGain of [0.1, 1, 4, 10])
        for (const digitalVolumeDb of [-60, -20, -6, 0]) for (const outputGain of [0.5, 1, 4]) allFinite(ok(seen(Q.converterChain({ inputPeakVolts, analogGain, digitalVolumeDb, outputGain }))));
    for (const s of Q.SYMPTOMS) allFinite(ok(Q.blockFor(s)));
  });
});

describe('Learner text and engine hygiene', () => {
  it('every learner sentence follows the banned-word list', () => {
    const notes = [D.LED_MODEL_NOTE, D.LED_REVERSE_NOTE, D.RECT_MODEL_NOTE, T.CE_MODEL_NOTE, T.MOSFET_THRESHOLD_NOTE, O.OPAMP_MODEL_NOTE, O.OPAMP_SINGLE_REF_NOTE, P.RIPPLE_CONDITIONS, Q.SAMPLING_NOTE];
    const refusalTexts = [
      D.ledCircuit({ supplyVolts: 5, resistorOhms: null, reversed: false }),
      D.ledCircuit({ supplyVolts: 50, resistorOhms: 330, reversed: false }),
      T.commonEmitter(1),
      T.mosfetSwitch({ gateVolts: 50, supplyVolts: 1, loadOhms: 1 }),
      O.opampOutput({ config: 'buffer', inputPeak: 9, supply: 'dual' }),
      S.outputLoadCheck(0),
      P.regulatorCheck({ vinVolts: 99, voutVolts: 5, loadAmps: 0 }),
      Q.converterChain({ inputPeakVolts: 99, analogGain: 1, digitalVolumeDb: 0, outputGain: 1 }),
    ].map((r: AnyRec) => r.message);
    const all = [...notes, ...refusalTexts, ...learnerTexts, ...Object.values(T.CE_REGION_MEANING), ...Object.values(Q.TEST_POINTS)] as string[];
    assert.ok(learnerTexts.length > 100, `collected ${learnerTexts.length} learner strings`);
    for (const s of new Set(all)) {
      assert.doesNotMatch(s, /—|–| - /, `dash in: ${s}`);
      assert.doesNotMatch(s, /\bsafe(ly|ty)?\b/i, `"safe" in: ${s}`);
      assert.doesNotMatch(s, /\bmains\b|colour|centre|metre|behaviour|earthed/i, `British or "mains" in: ${s}`);
      assert.doesNotMatch(s, /\b(simply|ensure|crucial|leverage|recommend|let's|quiz)\b/i, `banned word in: ${s}`);
      assert.doesNotMatch(s, /→|⇒|NaN|Infinity|undefined/, `symbol or bad value in: ${s}`);
      assert.doesNotMatch(s, /\d\.\d{6,}/, `unrounded number in: ${s}`);
    }
  });
  it('engines are deterministic, React-free and import with .ts extensions', () => {
    for (const f of ['diode', 'transistor', 'opamp', 'stages', 'psu', 'sampling']) {
      const src = readFileSync(fileURLToPath(new URL(`${E}${f}.ts`, import.meta.url)), 'utf8').replace(/\r\n/g, '\n');
      assert.doesNotMatch(src, /Math\.random|Date\.|new Date|setTimeout|setInterval/, f);
      assert.doesNotMatch(src, /from 'react|from "react|@shopify\/react-native-skia/, f);
      for (const m of src.matchAll(/from '(\.[^']+)'/g)) assert.match(m[1], /\.ts$/, `${f}: ${m[1]}`);
      assert.match(src, /assumed for this model/i, f);
    }
  });
});
