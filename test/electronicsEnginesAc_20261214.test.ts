/**
 * Electronics Workbench Lab — the signal, instrument and passive-circuit
 * engines for Lessons 6 to 11 (src/screens/lab/electronics/engine:
 * signal, scope, chain, loading, rc, reactance, filter).
 *
 * Pins every number the spec gives for these lessons (relative 1e-6, plus
 * 1e-9 absolute near zero), every refusal, the scope's reference-clip rule,
 * that ONE renderWave array gives the scope's peak to peak, the meter's RMS
 * and the spectrum's peak, and sweeps every documented control position
 * asserting finite outputs.
 *
 * The engines CALL the Calculator Lab, whose files use extensionless imports,
 * so this file registers the resolve hook and loads the engines dynamically.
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
const S = await import(`${E}signal.ts`);
const SC = await import(`${E}scope.ts`);
const CH = await import(`${E}chain.ts`);
const LO = await import(`${E}loading.ts`);
const RC = await import(`${E}rc.ts`);
const RE = await import(`${E}reactance.ts`);
const FI = await import(`${E}filter.ts`);
const { fft } = await import('../src/screens/lab/grounding/engine/hum.ts');

type AnyRec = Record<string, any>;

/** Relative 1e-6 plus 1e-9 absolute near zero. */
function close(actual: number, expected: number, what = ''): void {
  assert.ok(Number.isFinite(actual), `${what}: ${actual} is not finite`);
  const tol = Math.max(1e-9, Math.abs(expected) * 1e-6);
  assert.ok(Math.abs(actual - expected) <= tol, `${what}: expected ${expected}, got ${actual}`);
}

function ok(r: AnyRec, what = ''): AnyRec {
  assert.equal(r.ok, true, `${what}: refused (${r.reason}: ${r.message})`);
  return r;
}

function refused(r: AnyRec, reason: string, what = ''): AnyRec {
  assert.equal(r.ok, false, `${what}: expected refusal ${reason}`);
  assert.equal(r.reason, reason, `${what}: reason`);
  assert.equal(typeof r.message, 'string');
  assert.ok(r.message.length > 20, `${what}: message too short`);
  assert.ok(!/\d/.test(r.reason), 'reason is snake_case words');
  LEARNER_TEXT.push(r.message);
  return r;
}

/** Every number (and every typed-array element) in a result is finite. */
function allFinite(v: unknown, path = 'result'): void {
  if (typeof v === 'number') {
    assert.ok(Number.isFinite(v), `${path} = ${v}`);
  } else if (v instanceof Float64Array || v instanceof Float32Array) {
    for (let i = 0; i < v.length; i++) assert.ok(Number.isFinite(v[i]), `${path}[${i}] = ${v[i]}`);
  } else if (Array.isArray(v)) {
    v.forEach((x, i) => allFinite(x, `${path}[${i}]`));
  } else if (v && typeof v === 'object') {
    for (const [k, x] of Object.entries(v)) allFinite(x, `${path}.${k}`);
  }
}

/** Every learner string the tests see is checked against the text rules at the end. */
const LEARNER_TEXT: string[] = [];
function collect(...xs: (string | null | undefined)[]): void {
  for (const x of xs) if (typeof x === 'string') LEARNER_TEXT.push(x);
}

const SINE_1K = { wave: 'sine', freq: 1000, peak: 1, offset: 0 } as const;
const SCOPE = (over: AnyRec = {}, ch: AnyRec = {}): AnyRec => ({
  timePerDiv: 0.0005,
  channel: { voltsPerDiv: 0.5, coupling: 'dc', probe: 'x1', scopeSet: 'x1', ...ch },
  trigger: { level: 0, slope: 'rising' },
  clipAt: 'gnd',
  referencePoint: 'gnd',
  ...over,
});

/* ══ Lesson 6: signal generator ═════════════════════════════════════════ */

describe('Lesson 6: the signal (signal.ts)', () => {
  it('1 kHz sine, 1 V peak, centered on 0 V: 2 V peak to peak, 0.7071 V RMS, period 1 ms', () => {
    const s = ok(S.waveStats({ wave: 'sine', peak: 1, offset: 0 }));
    close(s.peak, 1, 'peak');
    close(s.peakToPeak, 2, 'pp');
    close(s.rmsAc, 0.7071067811865476, 'rms');
    close(s.rmsTotal, 0.7071067811865476, 'rms total');
    close(s.average, 0, 'average');
    close(ok(S.period(1000)).seconds, 0.001, 'period');
  });

  it('the sine RMS factor comes from the calculator; square = peak; triangle = peak ÷ √3', () => {
    close(S.RMS_FACTOR.sine, Math.SQRT1_2, 'sine');
    close(S.RMS_FACTOR.square, 1, 'square');
    close(S.RMS_FACTOR.triangle, 1 / Math.sqrt(3), 'triangle');
    close(ok(S.waveStats({ wave: 'square', peak: 1, offset: 0 })).rmsAc, 1, 'square rms');
    close(ok(S.waveStats({ wave: 'triangle', peak: 3, offset: 0 })).rmsAc, Math.sqrt(3), 'triangle rms');
    close(ok(S.peakFromRms('sine', 0.7071067811865476)).peak, 1, 'rmsToPeak');
    close(ok(S.peakFromRms('triangle', 1)).peak, Math.sqrt(3), 'triangle peak');
  });

  it('an offset raises the average and the total RMS, not the AC RMS', () => {
    const s = ok(S.waveStats({ wave: 'sine', peak: 1, offset: 2 }));
    close(s.average, 2, 'avg');
    close(s.rmsAc, Math.SQRT1_2, 'ac rms');
    close(s.rmsTotal, Math.sqrt(0.5 + 4), 'total rms');
    close(s.max, 3, 'max');
    close(s.min, 1, 'min');
  });

  it('sampleWave gives the exact value; the three waves start at 0 and rise together', () => {
    close(ok(S.sampleWave(SINE_1K, 0.00025)).volts, 1, 'sine top');
    close(ok(S.sampleWave(SINE_1K, 0.00075)).volts, -1, 'sine bottom');
    close(ok(S.sampleWave({ ...SINE_1K, wave: 'square' }, 0.0001)).volts, 1, 'square high');
    close(ok(S.sampleWave({ ...SINE_1K, wave: 'square' }, 0.0006)).volts, -1, 'square low');
    close(ok(S.sampleWave({ ...SINE_1K, wave: 'triangle' }, 0.00025)).volts, 1, 'triangle top');
    close(ok(S.sampleWave({ ...SINE_1K, wave: 'triangle' }, 0.000125)).volts, 0.5, 'triangle rising');
    close(ok(S.sampleWave({ ...SINE_1K, phaseDeg: 90 }, 0)).volts, 1, 'phase 90');
    close(ok(S.sampleWave({ ...SINE_1K, offset: 2 }, 0)).volts, 2, 'offset');
  });

  it('50 Ω source into 50 Ω = half the open-circuit voltage; into an open circuit = all of it', () => {
    const half = ok(S.generatorOutput({ openCircuitPeak: 1, sourceOhms: 50, loadOhms: 50 }));
    close(half.ratio, 0.5, 'ratio');
    close(half.loadedPeak, 0.5, 'loaded peak');
    close(half.loadedPeakToPeak, 1, 'loaded pp');
    close(half.db as number, -6.020599913279624, 'dB');
    close(half.loadPeakAmps, 0.01, 'load current');
    const open = ok(S.generatorOutput({ openCircuitPeak: 1, open: true }));
    close(open.ratio, 1, 'open ratio');
    close(open.loadedPeak, 1, 'open peak');
    close(open.db as number, 0, 'open dB');
    assert.equal(open.loadOhms, null);
    close(open.loadPeakAmps, 0, 'open current');
    // default source is the generator's 50 Ω
    close(ok(S.generatorOutput({ openCircuitPeak: 2, loadOhms: 50, openCircuitOffset: 2 })).loadedOffset, 1, 'offset halves');
    // a 0 V level has no dB
    assert.equal(ok(S.generatorOutput({ openCircuitPeak: 0, loadOhms: 50 })).loadedPeak, 0);
  });

  it('refuses every out-of-range or non-number setting in words', () => {
    refused(S.waveStats({ wave: 'sine', peak: Number.NaN, offset: 0 }), 'not_a_number');
    refused(S.waveStats({ wave: 'sawtooth' as never, peak: 1, offset: 0 }), 'unknown_wave');
    refused(S.waveStats({ wave: 'sine', peak: 6, offset: 0 }), 'peak_out_of_range');
    refused(S.waveStats({ wave: 'sine', peak: -1, offset: 0 }), 'peak_out_of_range');
    refused(S.waveStats({ wave: 'sine', peak: 1, offset: 6 }), 'offset_out_of_range');
    refused(S.period(0), 'freq_out_of_range');
    refused(S.period(200_000), 'freq_out_of_range');
    refused(S.period(Number.POSITIVE_INFINITY), 'not_a_number');
    refused(S.sampleWave({ ...SINE_1K, phaseDeg: 400 }, 0), 'phase_out_of_range');
    refused(S.sampleWave(SINE_1K, Number.NaN), 'not_a_number');
    refused(S.renderWave(SINE_1K, 0, 0, 10), 'span_out_of_range');
    refused(S.renderWave(SINE_1K, 0, 0.01, 1), 'n_out_of_range');
    refused(S.renderWave(SINE_1K, 0, 0.01, 10.5), 'n_out_of_range');
    refused(S.generatorOutput({ openCircuitPeak: 1, loadOhms: 0 }), 'load_out_of_range');
    refused(S.generatorOutput({ openCircuitPeak: 1, sourceOhms: -1, loadOhms: 50 }), 'source_out_of_range');
    refused(S.peakFromRms('sine', 4), 'peak_out_of_range');
    refused(S.rmsOf('sine', 9), 'peak_out_of_range');
  });
});

/* ══ Lesson 6: oscilloscope ═════════════════════════════════════════════ */

describe('Lesson 6: the oscilloscope (scope.ts)', () => {
  it('exports 1-2-5 step lists and a 10 × 8 screen', () => {
    assert.equal(SC.DIVS_X, 10);
    assert.equal(SC.DIVS_Y, 8);
    assert.deepEqual(SC.VOLTS_DIV_STEPS_V, [0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10]);
    assert.equal(SC.TIME_DIV_STEPS_S[0], 1e-6);
    assert.equal(SC.TIME_DIV_STEPS_S.at(-1), 1);
    assert.equal(SC.TIME_DIV_STEPS_S.length, 19);
    for (const list of [SC.VOLTS_DIV_STEPS_V, SC.TIME_DIV_STEPS_S]) {
      for (const v of list) {
        const m = v / 10 ** Math.floor(Math.log10(v) + 1e-9);
        assert.ok([1, 2, 5].some((x) => Math.abs(m - x) < 1e-9), `${v} is a 1-2-5 step`);
      }
    }
  });

  it('matched probe: 2 V peak to peak, 4 divisions tall at 0.5 V / DIV, 5 cycles at 0.5 ms / DIV', () => {
    const v = ok(SC.scopeView(SINE_1K, SCOPE()));
    close(v.displayedPeakToPeak, 2, 'pp');
    close(v.displayedOffset, 0, 'offset');
    close(v.divisionsTall, 4, 'divs');
    close(v.cyclesOnScreen, 5, 'cycles');
    close(v.screenSeconds, 0.005, 'screen time');
    close(v.periodSeconds, 0.001, 'period');
    assert.equal(v.probeMatched, true);
    assert.equal(v.readingError, 'none');
    assert.equal(v.probeMessage, null);
    assert.equal(v.clippedOnScreen, false, 'exactly 4 divisions each way still fits');
    assert.equal(v.triggered, true);
  });

  it('×10 probe with the scope set to ×1 reads ten times too small', () => {
    const v = ok(SC.scopeView(SINE_1K, SCOPE({}, { probe: 'x10', scopeSet: 'x1' })));
    close(v.displayedPeakToPeak, 0.2, 'pp');
    close(v.truePeakToPeak, 2, 'true pp');
    close(v.factor, 0.1, 'factor');
    assert.equal(v.readingError, 'reads_ten_times_small');
    assert.match(v.probeMessage, /ten times too small/);
    collect(v.probeMessage);
  });

  it('×1 probe with the scope set to ×10 reads ten times too large', () => {
    const v = ok(SC.scopeView(SINE_1K, SCOPE({}, { probe: 'x1', scopeSet: 'x10', voltsPerDiv: 5 })));
    close(v.displayedPeakToPeak, 20, 'pp');
    assert.equal(v.readingError, 'reads_ten_times_large');
    assert.match(v.probeMessage, /ten times too large/);
    collect(v.probeMessage);
  });

  it('displayed RMS and divisions per cycle (Lesson 6 readouts)', () => {
    const v = ok(SC.scopeView(SINE_1K, SCOPE()));
    close(v.displayedRms, Math.SQRT1_2, '707.1 mV');
    close(v.divisionsPerCycle, 2, '0.5 ms / DIV: 2 divisions a cycle');
    close(ok(SC.scopeView(SINE_1K, SCOPE({ timePerDiv: 0.0002 }))).divisionsPerCycle, 5, '0.2 ms / DIV');
    close(ok(SC.scopeView({ ...SINE_1K, peak: 0.5 }, SCOPE())).displayedRms, 0.5 * Math.SQRT1_2, '353.6 mV');
    close(ok(SC.scopeView(SINE_1K, SCOPE({}, { probe: 'x10', scopeSet: 'x1' }))).displayedRms, 0.1 * Math.SQRT1_2, 'ten times too small');
    close(ok(SC.scopeView(SINE_1K, SCOPE({}, { probe: 'x1', scopeSet: 'x10', voltsPerDiv: 5 }))).displayedRms, 10 * Math.SQRT1_2, 'ten times too large');
    // a DC-coupled offset is part of what the screen shows; AC coupling leaves it out
    const sig = { ...SINE_1K, offset: 2 };
    close(ok(SC.scopeView(sig, SCOPE({}, { voltsPerDiv: 1 }))).displayedRms, Math.sqrt(0.5 + 4), 'DC: offset included');
    close(ok(SC.scopeView(sig, SCOPE({}, { voltsPerDiv: 1, coupling: 'ac' }))).displayedRms, Math.SQRT1_2, 'AC: offset removed');
    close(ok(SC.scopeView({ ...SINE_1K, wave: 'square' }, SCOPE())).displayedRms, 1, 'square: RMS = peak');
    const up = ok(SC.scopeView(sig, SCOPE({}, { voltsPerDiv: 1 })));
    close(up.maxDivisions, 3, 'top at +3 divisions');
    close(up.minDivisions, 1, 'bottom at +1 division');
    close(v.maxDivisions, 2, 'top at 0.5 V / DIV');
    close(v.minDivisions, -2, 'bottom at 0.5 V / DIV');
  });

  it('×10 probe with the scope set to ×10 reads the true value', () => {
    const v = ok(SC.scopeView(SINE_1K, SCOPE({}, { probe: 'x10', scopeSet: 'x10' })));
    close(v.displayedPeakToPeak, 2, 'pp');
    assert.equal(v.probeMatched, true);
  });

  it('+2 V offset: DC coupling shows it; AC coupling removes it (ideal, settled)', () => {
    const sig = { ...SINE_1K, offset: 2 };
    const dc = ok(SC.scopeView(sig, SCOPE({ trigger: { level: 2, slope: 'rising' } }, { voltsPerDiv: 1 })));
    close(dc.displayedOffset, 2, 'dc offset');
    close(dc.displayedMax, 3, 'dc max');
    close(dc.displayedMin, 1, 'dc min');
    close(dc.offsetDivisions, 2, 'dc offset divs');
    close(dc.acOffsetRemoved, 0, 'nothing removed');
    const ac = ok(SC.scopeView(sig, SCOPE({}, { voltsPerDiv: 1, coupling: 'ac' })));
    close(ac.displayedOffset, 0, 'ac offset');
    close(ac.displayedPeakToPeak, 2, 'ac pp');
    close(ac.acOffsetRemoved, 2, 'removed');
    close(ac.acLowCutoffHz, 10, 'cutoff');
    close(ac.acSettleSeconds, 5 / (2 * Math.PI * 10), 'settle');
    assert.equal(ac.acLowFrequencyNote, null, '1 kHz is far above the AC cutoff');
    // settling: offset decays with τ = 1 ÷ (2π·10 Hz)
    close(ok(SC.acCoupledOffsetAt(2, 0)).volts, 2, 't=0');
    const settled = ok(SC.acCoupledOffsetAt(2, SC.AC_SETTLE_SECONDS));
    close(settled.volts, 2 * Math.exp(-5), '5τ');
    assert.equal(settled.settled, true);
    // a low frequency with AC coupling gets the note
    const low = ok(SC.scopeView({ ...sig, freq: 20 }, SCOPE({ timePerDiv: 0.02 }, { voltsPerDiv: 1, coupling: 'ac' })));
    assert.equal(typeof low.acLowFrequencyNote, 'string');
    collect(low.acLowFrequencyNote);
  });

  it('a trigger level outside the wave is untriggered and says the picture would roll', () => {
    const v = ok(SC.scopeView(SINE_1K, SCOPE({ trigger: { level: 1.5, slope: 'rising' } })));
    assert.equal(v.triggered, false);
    assert.equal(v.triggerStatus, 'untriggered');
    assert.equal(v.triggerTime, null);
    assert.match(v.triggerMessage, /roll/);
    collect(v.triggerMessage);
    // AC coupling moves the wave: a 2 V level triggers on DC but not on AC
    const sig = { ...SINE_1K, offset: 2 };
    assert.equal(ok(SC.scopeView(sig, SCOPE({ trigger: { level: 2, slope: 'rising' } }, { voltsPerDiv: 1 }))).triggered, true);
    assert.equal(ok(SC.scopeView(sig, SCOPE({ trigger: { level: 2, slope: 'rising' } }, { voltsPerDiv: 1, coupling: 'ac' }))).triggered, false);
    // a flat line never triggers
    const flat = ok(SC.scopeView({ ...SINE_1K, peak: 0 }, SCOPE()));
    assert.equal(flat.triggered, false);
    collect(flat.triggerMessage);
  });

  it('trigger time: the first crossing at the set level and slope', () => {
    const r = ok(SC.scopeView(SINE_1K, SCOPE({ trigger: { level: 0.5, slope: 'rising' } })));
    close(r.triggerTime, 1 / 12 / 1000, 'rising 0.5');
    const f = ok(SC.scopeView(SINE_1K, SCOPE({ trigger: { level: 0.5, slope: 'falling' } })));
    close(f.triggerTime, 5 / 12 / 1000, 'falling 0.5');
    for (const wave of S.WAVES) {
      for (const slope of SC.SLOPES) {
        const sig = { ...SINE_1K, wave, phaseDeg: 30 };
        const v = ok(SC.scopeView(sig, SCOPE({ trigger: { level: 0.25, slope } })));
        if (wave === 'square') continue; // the edge is vertical: any level in between
        close(ok(S.sampleWave(sig, v.triggerTime)).volts, 0.25, `${wave} ${slope} crossing`);
      }
    }
    const tr = ok(SC.scopeTrace(SINE_1K, SCOPE({ trigger: { level: 0.5, slope: 'rising' } }), 500));
    close(tr.yDiv[0], 1, 'trace starts at the level (0.5 V ÷ 0.5 V/div)');
    assert.equal(tr.rolling, false);
    close(tr.xDiv[0], 0, 'x0');
    assert.ok(tr.xDiv[499] < 10);
    const roll = ok(SC.scopeTrace(SINE_1K, SCOPE({ trigger: { level: 3, slope: 'rising' } }), 100));
    assert.equal(roll.rolling, true);
  });

  it('a trace past ±4 divisions runs off the screen', () => {
    const v = ok(SC.scopeView(SINE_1K, SCOPE({}, { voltsPerDiv: 0.2 })));
    assert.equal(v.clippedOnScreen, true);
    close(v.divisionsTall, 10, 'divs');
    assert.match(v.clipMessage, /larger VOLTS \/ DIV/);
    collect(v.clipMessage);
    const off = ok(SC.scopeView({ ...SINE_1K, offset: 2 }, SCOPE({ trigger: { level: 2, slope: 'rising' } }, { voltsPerDiv: 0.5 })));
    assert.equal(off.clippedOnScreen, true, 'the offset pushes the top off the screen');
  });

  it('the reference clip is allowed only on the marked reference point', () => {
    const r = refused(SC.scopeView(SINE_1K, SCOPE({ clipAt: 'tp2' })), 'clip_not_on_reference');
    assert.match(r.message, /wall-power ground/);
    assert.match(r.message, /short/);
    assert.match(r.message, /differential probe/);
    assert.doesNotMatch(r.message, /float|lift|cheater|adapter/i, 'never teaches floating a scope');
    assert.equal(r.message, SC.CLIP_NOT_ON_REFERENCE_MESSAGE);
    refused(SC.scopeView(SINE_1K, SCOPE({ clipAt: null })), 'clip_not_connected');
    assert.equal(SC.checkClip('gnd', 'gnd'), null);
    assert.equal(SC.checkClip('out', 'gnd').reason, 'clip_not_on_reference');
    assert.equal(refused(SC.scopeTrace(SINE_1K, SCOPE({ clipAt: 'tp3' }), 100), 'clip_not_on_reference').ok, false);
  });

  it('refuses bad scope settings in words', () => {
    refused(SC.scopeView(SINE_1K, SCOPE({ timePerDiv: 2 })), 'time_div_out_of_range');
    refused(SC.scopeView(SINE_1K, SCOPE({}, { voltsPerDiv: 0 })), 'volts_div_out_of_range');
    refused(SC.scopeView(SINE_1K, SCOPE({}, { coupling: 'gnd' })), 'unknown_coupling');
    refused(SC.scopeView(SINE_1K, SCOPE({}, { probe: 'x100' })), 'unknown_probe');
    refused(SC.scopeView(SINE_1K, SCOPE({ trigger: { level: Number.NaN, slope: 'rising' } })), 'not_a_number');
    refused(SC.scopeView(SINE_1K, SCOPE({ trigger: { level: 0, slope: 'up' } })), 'unknown_slope');
    refused(SC.scopeView({ ...SINE_1K, freq: 0 }, SCOPE()), 'freq_out_of_range');
    refused(SC.acCoupledOffsetAt(2, -1), 'time_out_of_range');
  });

  it('phase between two sines of the same frequency', () => {
    const a = SINE_1K;
    const p90 = ok(SC.phaseBetween(a, { ...a, phaseDeg: 90 }));
    close(p90.degrees, 90, '90');
    assert.equal(p90.relation, 'b_leads');
    close(p90.timeShiftSeconds, 0.00025, 'time shift');
    const m90 = ok(SC.phaseBetween(a, { ...a, phaseDeg: 270 }));
    close(m90.degrees, -90, '270 wraps to −90');
    assert.equal(m90.relation, 'b_lags');
    assert.equal(ok(SC.phaseBetween(a, { ...a, phaseDeg: 180 })).relation, 'opposite');
    assert.equal(ok(SC.phaseBetween(a, { ...a, phaseDeg: -180 })).degrees, 180);
    assert.equal(ok(SC.phaseBetween(a, a)).relation, 'in_phase');
    refused(SC.phaseBetween(a, { ...a, freq: 1001 }), 'not_same_frequency');
    refused(SC.phaseBetween(a, { ...a, wave: 'square' }), 'not_sine');
    // the rendered waves agree: B at 90° is A shifted a quarter period earlier
    const ra = ok(S.renderWave(a, 0.00025, 0.00125, 400));
    const rb = ok(S.renderWave({ ...a, phaseDeg: 90 }, 0, 0.001, 400));
    for (let i = 0; i < 400; i += 37) close(rb.samples[i], ra.samples[i], `sample ${i}`);
  });
});

/* ══ Lesson 6: ONE waveform for meter, scope and spectrum ══════════════ */

describe('Lesson 6: meter, scope and spectrum read the same renderWave array', () => {
  it('1 kHz sine, 1 V peak: scope 2 V pp, meter 0.7071 V RMS, spectrum peak at 1 kHz', () => {
    const r = ok(S.renderWave(SINE_1K, 0, 0.01, 4800)); // 10 whole cycles, 480 kHz
    close(r.sampleRate, 480_000, 'sample rate');
    const st = S.sampleStats(r.samples);
    const view = ok(SC.scopeView(SINE_1K, SCOPE()));
    close(st.peakToPeak * view.factor, view.displayedPeakToPeak, 'scope pp from the array');
    close(st.rmsAc, ok(S.waveStats(SINE_1K)).rmsAc, 'meter RMS from the array');
    close(st.mean, 0, 'mean');
    const X = fft(r.samples);
    const binHz = r.sampleRate / r.samples.length; // 100 Hz
    let best = 1;
    let bestMag = 0;
    for (let k = 1; k <= r.samples.length / 2; k++) {
      const m = Math.hypot(X.re[k], X.im[k]);
      if (m > bestMag) {
        bestMag = m;
        best = k;
      }
    }
    close(best * binHz, 1000, 'spectrum peak');
    close((2 * bestMag) / r.samples.length, 1, 'spectrum peak amplitude = 1 V');
  });

  it('with a +2 V offset and a ×10 mismatch the same array still agrees', () => {
    const sig = { ...SINE_1K, offset: 2 };
    const r = ok(S.renderWave(sig, 0, 0.01, 4800));
    const st = S.sampleStats(r.samples);
    const dc = ok(SC.scopeView(sig, SCOPE({ trigger: { level: 0.2, slope: 'rising' } }, { probe: 'x10', voltsPerDiv: 0.1 })));
    close(st.peakToPeak * dc.factor, dc.displayedPeakToPeak, 'pp ÷ 10');
    close(st.mean * dc.factor, dc.displayedOffset, 'offset ÷ 10');
    close(st.rmsTotal, ok(S.waveStats(sig)).rmsTotal, 'meter RMS with offset');
    close(st.rmsAc, Math.SQRT1_2, 'AC part');
  });

  it('square and triangle arrays give their RMS factors', () => {
    const sq = S.sampleStats(ok(S.renderWave({ ...SINE_1K, wave: 'square' }, 0, 0.01, 4800)).samples);
    close(sq.rmsAc, 1, 'square');
    const tri = S.sampleStats(ok(S.renderWave({ ...SINE_1K, wave: 'triangle' }, 0, 0.01, 48_000)).samples);
    assert.ok(Math.abs(tri.rmsAc - 1 / Math.sqrt(3)) < 1e-4, `triangle ${tri.rmsAc}`);
  });
});

/* ══ Lesson 7: chain ════════════════════════════════════════════════════ */

describe('Lesson 7: the three-stage chain (chain.ts)', () => {
  it('0.2 V RMS in, 0.4 V RMS out = gain 2 = +6.02 dB; power ratio uses 10·log10', () => {
    const g = ok(CH.levelChange(0.2, 0.4));
    close(g.ratio, 2, 'ratio');
    close(g.db, 6.020599913279624, 'dB');
    close(ok(CH.powerChange(1, 2)).db, 3.010299956639812, 'power dB');
    close(ok(CH.powerChange(1, 4)).db, 6.020599913279624, 'power ×4');
    assert.equal(ok(CH.levelChange(0.2, 0)).db, null, 'silence has no dB');
    refused(CH.levelChange(0, 0.4), 'no_input');
    refused(CH.powerChange(0, 1), 'no_input');
  });

  it('±1 V square = 1 V RMS; ±1 V sine = 0.7071 V RMS (rmsOf re-exported)', () => {
    assert.equal(CH.rmsOf, S.rmsOf);
    close(ok(CH.rmsOf('square', 1)).rms, 1, 'square');
    close(ok(CH.rmsOf('sine', 1)).rms, 0.7071067811865476, 'sine');
  });

  it('healthy chain (Lesson 7): TP1 1, TP2 0.2, TP3 0.4, TP4 0.4 V RMS; DC 0, 0, 4.5, 0 V', () => {
    const c = ok(CH.chainLevels({ wave: 'square', rms: 1 }, 'none'));
    close(c.points.tp1.rms, 1, 'tp1');
    close(c.points.tp2.rms, 0.2, 'tp2');
    close(c.points.tp3.rms, 0.4, 'tp3');
    close(c.points.tp4.rms, 0.4, 'tp4');
    assert.deepEqual(
      CH.TEST_POINTS.map((tp: string) => c.points[tp].dc),
      [0, 0, 4.5, 0],
    );
    close(c.points.tp1.peak, 1, 'square tp1 peak');
    close(c.stageGains.attenuator.ratio, 0.2, 'atten one fifth');
    close(c.stageGains.attenuator.db, -13.979400086720377, 'atten dB');
    close(c.stageGains.gain_stage.ratio, 2, 'gain');
    close(c.stageGains.gain_stage.db, 6.020599913279624, 'gain dB');
    close(c.stageGains.output.ratio, 1, 'output');
    close(c.overall.ratio, 0.4, 'overall');
    close(c.overall.db, -7.958800173440752, 'overall dB');
    assert.equal(c.clipped, false);
    // the sine wave swinging ±1 V: 707.1, 141.4, 282.8, 282.8 mV RMS; peaks 1, 0.2, 0.4, 0.4 V
    const sineRms = ok(CH.rmsOf('sine', 1)).rms;
    const s = ok(CH.chainLevels({ wave: 'sine', rms: sineRms }, 'none'));
    close(s.points.tp1.rms, Math.SQRT1_2, 'sine tp1');
    close(s.points.tp2.rms, 0.2 * Math.SQRT1_2, 'sine tp2');
    close(s.points.tp3.rms, 0.4 * Math.SQRT1_2, 'sine tp3');
    close(s.points.tp4.rms, 0.4 * Math.SQRT1_2, 'sine tp4');
    close(s.points.tp1.peak, 1, 'sine tp1 peak');
    close(s.points.tp2.peak, 0.2, 'sine tp2 peak');
    close(s.points.tp3.peak, 0.4, 'sine tp3 peak');
  });

  it('open path: signal up to the break, none after (each point held by a resistor or the bias)', () => {
    const at23 = ok(CH.chainLevels({ wave: 'sine', rms: 0.2 }, 'open_path'));
    assert.equal(at23.openAt, 'tp2_tp3');
    assert.deepEqual(
      CH.TEST_POINTS.map((tp: string) => at23.points[tp].hasSignal),
      [true, true, false, false],
    );
    close(at23.points.tp3.dc, 4.5, 'bias still there');
    assert.equal(at23.overall.db, null);
    const at12 = ok(CH.chainLevels({ wave: 'sine', rms: 0.2 }, 'open_path', 'tp1_tp2'));
    assert.deepEqual(CH.TEST_POINTS.map((tp: string) => at12.points[tp].hasSignal), [true, false, false, false]);
    const at34 = ok(CH.chainLevels({ wave: 'sine', rms: 0.2 }, 'open_path', 'tp3_tp4'));
    assert.deepEqual(CH.TEST_POINTS.map((tp: string) => at34.points[tp].hasSignal), [true, true, true, false]);
  });

  it('wrong gain (Lesson 7 JOB 3): the gain stage gives 4 instead of 2, so TP3 and TP4 read 0.8 V (square) and +12.04 dB', () => {
    const w = ok(CH.chainLevels({ wave: 'square', rms: 1 }, 'wrong_gain'));
    close(w.points.tp2.rms, 0.2, 'tp2 as healthy');
    close(w.points.tp3.rms, 0.8, 'tp3');
    close(w.points.tp4.rms, 0.8, 'tp4');
    close(w.points.tp3.peak, 0.8, 'tp3 peak');
    close(w.stageGains.gain_stage.ratio, 4, 'stage');
    close(w.stageGains.gain_stage.db, 12.041199826559248, 'stage dB');
    close(w.overall.ratio, 0.8, 'overall');
    const ws = ok(CH.chainLevels({ wave: 'sine', rms: ok(CH.rmsOf('sine', 1)).rms }, 'wrong_gain'));
    close(ws.points.tp3.rms, 0.8 * Math.SQRT1_2, 'sine tp3 565.7 mV');
    assert.equal(w.clipped, false, '4.5 V ± 0.8 V stays inside the 9 V supply');
  });

  it('the gain stage would clip past 4.5 V peak at its output; no input in range reaches that', () => {
    for (const wave of S.WAVES) {
      for (const fault of CH.CHAIN_FAULTS) {
        const c = ok(CH.chainLevels({ wave, rms: CH.INPUT_RMS_RANGE.max }, fault));
        assert.equal(c.clipped, false, `${wave} ${fault}`);
        assert.equal(c.clipMessage, null);
      }
    }
    assert.equal(CH.SUPPLY_V - CH.BIAS_V, 4.5, 'headroom');
  });

  it('provenFault: Lesson 7 evidence rule', () => {
    const IN = { wave: 'square', rms: 1 };
    const healthy = ok(CH.chainLevels(IN, 'none'));
    const job1 = ok(CH.chainLevels(IN, 'open_path', 'tp3_tp4'));
    const job3 = ok(CH.chainLevels(IN, 'wrong_gain'));
    const P = (c: AnyRec, taken: string[]) => ok(CH.provenFault(c, healthy, taken)).proven;
    // JOB 1: TP3 and TP4 prove the output stage; TP4 alone, or TP2 and TP4, prove nothing.
    assert.equal(P(job1, ['tp3', 'tp4']), 'output');
    assert.equal(P(job1, ['tp4']), null);
    assert.equal(P(job1, ['tp2', 'tp4']), null);
    assert.equal(P(job1, ['tp1', 'tp4']), null);
    // JOB 2 (healthy): TP1 and TP4 prove no fault.
    assert.equal(P(healthy, ['tp1', 'tp4']), 'no_fault');
    assert.equal(P(healthy, ['tp1']), null);
    assert.equal(P(healthy, ['tp2', 'tp3']), null);
    // JOB 3: TP2 and TP3 prove the gain stage.
    assert.equal(P(job3, ['tp2', 'tp3']), 'gain_stage');
    assert.equal(P(job3, ['tp3', 'tp4']), null);
    assert.equal(P(job3, ['tp1', 'tp4']), null);
    const m = ok(CH.provenFault(job3, healthy, ['tp2', 'tp3']));
    assert.deepEqual(m.matches, { tp1: null, tp2: true, tp3: false, tp4: null });
    // the sine wave gives the same verdicts (ratios do not depend on the wave)
    const sIn = { wave: 'sine', rms: ok(CH.rmsOf('sine', 1)).rms };
    assert.equal(ok(CH.provenFault(ok(CH.chainLevels(sIn, 'open_path', 'tp3_tp4')), ok(CH.chainLevels(sIn, 'none')), ['tp3', 'tp4'])).proven, 'output');
    refused(CH.provenFault(job1, healthy, ['tp9']), 'bad_readings');
  });

  it('locateFault names a stage only with enough evidence', () => {
    assert.deepEqual(ok(CH.locateFault({})).needed, ['tp1']);
    assert.equal(ok(CH.locateFault({ tp1: 0 })).status, 'no_input');
    const gap = ok(CH.locateFault({ tp1: 0.2, tp4: 0 }));
    assert.equal(gap.status, 'need_more');
    assert.deepEqual(gap.needed, ['tp2', 'tp3']);
    const open = ok(CH.locateFault({ tp1: 0.2, tp2: 0.04, tp3: 0 }));
    assert.equal(open.status, 'located');
    assert.equal(open.stage, 'gain_stage');
    assert.equal(open.kind, 'open_path');
    const wrong = ok(CH.locateFault({ tp1: 0.2, tp2: 0.04, tp3: 0.16, tp4: 0.16 }));
    assert.equal(wrong.stage, 'gain_stage');
    assert.equal(wrong.kind, 'wrong_gain');
    const att = ok(CH.locateFault({ tp1: 0.2, tp2: 0 }));
    assert.equal(att.stage, 'attenuator');
    assert.equal(att.kind, 'open_path');
    const out = ok(CH.locateFault({ tp1: 0.2, tp2: 0.04, tp3: 0.08, tp4: 0 }));
    assert.equal(out.stage, 'output');
    const partial = ok(CH.locateFault({ tp1: 0.2, tp2: 0.04 }));
    assert.equal(partial.status, 'need_more');
    assert.deepEqual(partial.needed, ['tp3', 'tp4']);
    assert.equal(ok(CH.locateFault({ tp1: 0.2, tp2: 0.04, tp3: 0.08, tp4: 0.08 })).status, 'no_fault');
    assert.equal(ok(CH.locateFault({ tp1: 0.2, tp2: 0.0408, tp3: 0.078, tp4: 0.082 })).status, 'no_fault', 'within 5 %');
    // the chain's own readings, fault by fault, always locate the right stage
    const STAGE_OF: AnyRec = { tp1_tp2: 'attenuator', tp2_tp3: 'gain_stage', tp3_tp4: 'output' };
    for (const at of CH.OPEN_AT) {
      const c = ok(CH.chainLevels({ wave: 'sine', rms: 0.2 }, 'open_path', at));
      const rd = Object.fromEntries(CH.TEST_POINTS.map((tp: string) => [tp, c.points[tp].rms]));
      const l = ok(CH.locateFault(rd));
      assert.equal(l.stage, STAGE_OF[at], at);
      collect(l.message);
    }
    for (const x of [gap, open, wrong, att, partial]) collect(x.message);
    refused(CH.locateFault({ tp1: -1 }), 'reading_out_of_range');
    refused(CH.locateFault({ tp1: Number.NaN }), 'reading_out_of_range');
    refused(CH.chainLevels({ wave: 'sine', rms: 3 }, 'none'), 'input_out_of_range');
    refused(CH.chainLevels({ wave: 'sine', rms: 0.2 }, 'smoke' as never), 'unknown_fault');
    refused(CH.chainLevels({ wave: 'sine', rms: 0.2 }, 'open_path', 'tp4_tp5' as never), 'unknown_open_at');
  });
});

/* ══ Lesson 8: loading and potentiometers ═══════════════════════════════ */

describe('Lesson 8: source into load and the potentiometer (loading.ts)', () => {
  it('10 kΩ into 10 kΩ = 0.5 = −6.02 dB; into 100 kΩ = 0.9091 = −0.83 dB', () => {
    const a = ok(LO.sourceIntoLoad({ sourceOhms: 10_000, loadOhms: 10_000, openCircuitVolts: 2 }));
    close(a.ratio, 0.5, 'ratio');
    close(a.db, -6.020599913279624, 'dB');
    close(a.loadedVolts, 1, 'volts');
    const b = ok(LO.sourceIntoLoad({ sourceOhms: 10_000, loadOhms: 100_000 }));
    close(b.ratio, 10 / 11, 'ratio');
    close(b.db, 20 * Math.log10(10 / 11), 'dB');
    assert.equal(Number(b.ratio.toFixed(4)), 0.9091);
    assert.equal(Number(b.db.toFixed(2)), -0.83);
    close(ok(LO.sourceIntoLoad({ sourceOhms: 10_000, open: true })).ratio, 1, 'open');
    close(ok(LO.sourceIntoLoad({ sourceOhms: 0, loadOhms: 600 })).ratio, 1, 'ideal source');
  });

  it('linear at 50 % unloaded = 0.5 (−6.02 dB); the illustrative log taper at 50 % = 0.1 (−20 dB)', () => {
    const lin = ok(LO.potOutput({ totalOhms: 10_000, position: 0.5, taper: 'linear' }));
    assert.equal(lin.unloaded.kind, 'level');
    close(lin.unloaded.ratio, 0.5, 'lin');
    close(lin.unloaded.db, -6.020599913279624, 'lin dB');
    assert.equal(lin.loaded, null);
    assert.equal(lin.taperNote, null);
    const log = ok(LO.potOutput({ totalOhms: 10_000, position: 0.5, taper: 'log' }));
    close(log.resistanceFraction, 0.1, 'log fraction');
    close(log.unloaded.ratio, 0.1, 'log');
    close(log.unloaded.db, -20, 'log dB');
    assert.match(log.taperNote, /illustration/);
    collect(log.taperNote, LO.LOG_TAPER_NOTE);
    // the taper's ends and corner
    close(ok(LO.taperFraction('log', 0)).fraction, 0, 'log 0');
    close(ok(LO.taperFraction('log', 1)).fraction, 1, 'log 1');
    close(ok(LO.taperFraction('log', 0.75)).fraction, 0.55, 'log 0.75');
    assert.equal(ok(LO.potOutput({ totalOhms: 10_000, position: 0, taper: 'linear' })).unloaded.db, null, 'fully down: silence');
  });

  it('a load across the wiper leg lowers the output', () => {
    const p = ok(LO.potOutput({ totalOhms: 10_000, position: 0.5, taper: 'linear', loadOhms: 10_000 }));
    // lower 5 kΩ ∥ 10 kΩ = 3333.3 Ω; ratio = 3333.3 ÷ (5000 + 3333.3) = 0.4
    close(p.loaded.ratio, 0.4, 'loaded');
    close(p.unloaded.ratio, 0.5, 'unloaded');
    const withSource = ok(LO.potOutput({ totalOhms: 10_000, position: 1, taper: 'linear', sourceOhms: 10_000 }));
    close(withSource.unloaded.ratio, 0.5, 'source resistance in series');
  });

  it('open wiper: with no load the output floats (words, never 0 V); with a load fitted the load holds it at 0 V', () => {
    const p = ok(LO.potOutput({ totalOhms: 10_000, position: 0.5, taper: 'linear', loadOhms: 10_000, fault: 'open_wiper' }));
    assert.equal(p.unloaded.kind, 'floating');
    assert.equal('ratio' in p.unloaded, false);
    assert.match(p.unloaded.message, /no defined voltage/);
    assert.deepEqual(p.loaded, { kind: 'level', ratio: 0, db: null }, 'the load joins the output to 0 V');
    const noLoad = ok(LO.potOutput({ totalOhms: 10_000, position: 0.5, taper: 'linear', fault: 'open_wiper' }));
    assert.equal(noLoad.unloaded.kind, 'floating');
    assert.equal(noLoad.loaded, null);
    collect(p.unloaded.message);
  });

  it('dirty wiper: deterministic dropout spots from the seed', () => {
    const a = LO.dirtyWiperSpots(1);
    assert.deepEqual(a, LO.dirtyWiperSpots(1), 'same seed, same spots');
    assert.notDeepEqual(a, LO.dirtyWiperSpots(2), 'another seed, other spots');
    assert.ok(a.length >= 3 && a.length <= 5);
    for (const s of a) assert.ok(s.from >= 0.1 && s.to <= 0.9 && s.to > s.from);
    const mid = (a[0].from + a[0].to) / 2;
    const inSpot = ok(LO.potOutput({ totalOhms: 10_000, position: mid, taper: 'linear', fault: 'dirty_wiper', seed: 1 }));
    assert.equal(inSpot.unloaded.kind, 'dropout');
    collect(inSpot.unloaded.message);
    const inSpotLoaded = ok(LO.potOutput({ totalOhms: 10_000, position: mid, taper: 'linear', fault: 'dirty_wiper', seed: 1, loadOhms: 10_000 }));
    assert.equal(inSpotLoaded.unloaded.kind, 'dropout');
    assert.deepEqual(inSpotLoaded.loaded, { kind: 'level', ratio: 0, db: null }, 'in a spot the load holds the output at 0 V, as with an open wiper');
    const clear = ok(LO.potOutput({ totalOhms: 10_000, position: 0.05, taper: 'linear', fault: 'dirty_wiper', seed: 1 }));
    assert.equal(clear.unloaded.kind, 'level');
    close(clear.unloaded.ratio, 0.05, 'clean spot');
    assert.deepEqual(clear.dropoutSpots, a);
  });

  it('refuses bad values in words', () => {
    refused(LO.sourceIntoLoad({ sourceOhms: 10_000, loadOhms: 0 }), 'load_out_of_range');
    refused(LO.sourceIntoLoad({ sourceOhms: -5, loadOhms: 600 }), 'source_out_of_range');
    refused(LO.sourceIntoLoad({ sourceOhms: Number.NaN, loadOhms: 600 }), 'not_a_number');
    refused(LO.potOutput({ totalOhms: 10_000, position: 1.2, taper: 'linear' }), 'position_out_of_range');
    refused(LO.potOutput({ totalOhms: 10_000, position: 0.5, taper: 'audio' as never }), 'unknown_taper');
    refused(LO.potOutput({ totalOhms: 0, position: 0.5, taper: 'linear' }), 'pot_out_of_range');
    refused(LO.potOutput({ totalOhms: 10_000, position: 0.5, taper: 'linear', fault: 'melted' as never }), 'unknown_fault');
    refused(LO.potOutput({ totalOhms: 10_000, position: 0.5, taper: 'linear', fault: 'dirty_wiper', seed: 1.5 }), 'seed_out_of_range');
  });
});

/* ══ Lesson 9: capacitors and RC ═══════════════════════════════════════ */

describe('Lesson 9: RC time constant, charge, discharge, parts (rc.ts)', () => {
  it('10 kΩ × 10 µF = τ 0.1 s (calculator rcTau)', () => {
    close(ok(RC.timeConstant(10_000, 10e-6)).tau, 0.1, 'tau');
  });

  it('5 V step: 3.1606 V at τ, 4.9663 V at 5τ; discharge from 5 V: 1.8394 V at τ', () => {
    close(ok(RC.rcAt('charge', 5, 10_000, 10e-6, 0.1)).volts, 5 * (1 - Math.exp(-1)), 'τ');
    assert.equal(Number(ok(RC.rcAt('charge', 5, 10_000, 10e-6, 0.1)).volts.toFixed(4)), 3.1606);
    const five = ok(RC.rcAt('charge', 5, 10_000, 10e-6, 0.5));
    close(five.volts, 5 * (1 - Math.exp(-5)), '5τ');
    assert.equal(Number(five.volts.toFixed(4)), 4.9663);
    assert.ok(five.volts < 5, 'not exactly fully charged');
    close(five.tauMultiples, 5, '5τ multiples');
    const dis = ok(RC.rcAt('discharge', 5, 10_000, 10e-6, 0.1));
    close(dis.volts, 5 * Math.exp(-1), 'discharge τ');
    assert.equal(Number(dis.volts.toFixed(4)), 1.8394);
  });

  it('current: 0.5 mA at the start of the charge, −0.5 mA at the start of the discharge, then decays', () => {
    close(ok(RC.rcAt('charge', 5, 10_000, 10e-6, 0)).amps, 0.0005, 'charge i0');
    close(ok(RC.rcAt('discharge', 5, 10_000, 10e-6, 0)).amps, -0.0005, 'discharge i0');
    close(ok(RC.rcAt('charge', 5, 10_000, 10e-6, 0.1)).amps, 0.0005 * Math.exp(-1), 'charge i(τ)');
  });

  it('curve gives voltage and current as separate series', () => {
    const c = ok(RC.curve('charge', 5, 10_000, 10e-6, 0.5, 101));
    assert.equal(c.t.length, 101);
    assert.equal(c.voltage.length, 101);
    assert.equal(c.current.length, 101);
    assert.notEqual(c.voltage, c.current);
    close(c.voltage[0], 0, 'v0');
    close(c.voltage[20], 5 * (1 - Math.exp(-1)), 'v(τ)');
    close(c.voltage[100], 5 * (1 - Math.exp(-5)), 'v(5τ)');
    close(c.current[0], 0.0005, 'i0');
    for (let i = 1; i < 101; i++) {
      assert.ok(c.voltage[i] > c.voltage[i - 1], 'voltage rises');
      assert.ok(c.current[i] < c.current[i - 1], 'current falls');
    }
    const d = ok(RC.curve('discharge', 5, 10_000, 10e-6, 0.5, 11));
    close(d.voltage[2], 5 * Math.exp(-1), 'discharge v(τ)');
    assert.ok(d.current[0] < 0, 'discharge current is negative');
  });

  it('stored energy E = ½CV²: 10 µF at 5 V = 125 µJ', () => {
    close(ok(RC.storedEnergy(10e-6, 5)).joules, 125e-6, 'E');
  });

  it('part choice: reversed polarized part and a low rating are refused; a fit carries the margin note', () => {
    const fit = ok(RC.capacitorFit({ polarized: true, orientation: 'correct', ratedVolts: 25, circuitVolts: 12 }));
    assert.equal(fit.fits, true);
    assert.match(fit.note, /data sheet/);
    collect(fit.note);
    refused(RC.capacitorFit({ polarized: true, orientation: 'reversed', ratedVolts: 25, circuitVolts: 12 }), 'reversed_polarity');
    refused(RC.capacitorFit({ polarized: false, orientation: 'correct', ratedVolts: 6.3, circuitVolts: 12 }), 'rating_too_low');
    assert.equal(ok(RC.capacitorFit({ polarized: false, orientation: 'reversed', ratedVolts: 25, circuitVolts: 12 })).fits, true, 'a non-polarized part has no wrong way round');
  });

  it('coupling capacitor: ok blocks DC and passes the signal above its cutoff; open passes nothing; short passes DC', () => {
    const good = ok(RC.couplingCap({ state: 'ok', capFarads: 10e-6, inputOhms: 10_000, freq: 1000, signalRms: 0.5, inputDcVolts: 4.5 }));
    close(good.cutoffHz, 1 / (2 * Math.PI * 0.1), 'cutoff');
    close(good.outDcVolts, 0, 'dc blocked');
    assert.equal(good.passesDc, false);
    assert.ok(good.acRatio > 0.999);
    const atFc = ok(RC.couplingCap({ state: 'ok', capFarads: 1e-6, inputOhms: 10_000, freq: 15.915494309189533 }));
    close(atFc.acRatio, Math.SQRT1_2, 'at its cutoff');
    const open = ok(RC.couplingCap({ state: 'open' }));
    close(open.outSignalRms, 0, 'no signal');
    close(open.outDcVolts, 0, 'no dc');
    const short = ok(RC.couplingCap({ state: 'short', inputDcVolts: 4.5, signalRms: 0.5 }));
    close(short.outDcVolts, 4.5, 'dc passes');
    close(short.outSignalRms, 0.5, 'signal passes');
    assert.equal(short.passesDc, true);
    collect(good.message, open.message, short.message);
  });

  it('refuses bad values in words', () => {
    refused(RC.timeConstant(0, 10e-6), 'r_out_of_range');
    refused(RC.timeConstant(10_000, 0), 'c_out_of_range');
    refused(RC.rcAt('charge', 15, 10_000, 10e-6, 0), 'v_out_of_range');
    refused(RC.rcAt('charge', 5, 10_000, 10e-6, -1), 't_out_of_range');
    refused(RC.rcAt('boil' as never, 5, 10_000, 10e-6, 0), 'unknown_mode');
    refused(RC.curve('charge', 5, 10_000, 10e-6, 0, 10), 't_out_of_range');
    refused(RC.curve('charge', 5, 10_000, 10e-6, 1, 1), 'n_out_of_range');
    refused(RC.storedEnergy(Number.NaN, 5), 'not_a_number');
    refused(RC.capacitorFit({ polarized: true, orientation: 'correct', ratedVolts: 0, circuitVolts: 5 }), 'rating_out_of_range');
    refused(RC.couplingCap({ state: 'melted' as never }), 'unknown_state');
  });
});

/* ══ Lesson 10: reactance and transformers ══════════════════════════════ */

describe('Lesson 10: reactance and the ideal transformer (reactance.ts)', () => {
  it('10 mH: 62.83 Ω at 1 kHz, 6.283 Ω at 100 Hz (calculator xl)', () => {
    const a = ok(RE.inductiveReactance(10e-3, 1000));
    close(a.ohms, 2 * Math.PI * 10, '1 kHz');
    assert.equal(Number(a.ohms.toFixed(2)), 62.83);
    assert.equal(a.phaseDeg, 90);
    const b = ok(RE.inductiveReactance(10e-3, 100));
    close(b.ohms, 2 * Math.PI, '100 Hz');
    assert.equal(Number(b.ohms.toFixed(3)), 6.283);
  });

  it('capacitive reactance falls with frequency (calculator xc)', () => {
    const c = ok(RE.capacitiveReactance(1e-6, 1000));
    close(c.ohms, 1 / (2 * Math.PI * 1000 * 1e-6), '1 µF at 1 kHz');
    assert.equal(c.phaseDeg, -90);
    close(ok(RE.capacitiveReactance(1e-6, 100)).ohms, 10 * c.ohms, 'ten times at 100 Hz');
  });

  it('inductor energy E = ½LI²', () => {
    close(ok(RE.inductorEnergy(10e-3, 0.1)).joules, 5e-5, 'E');
  });

  it('2:1 with 1 V RMS in = 0.5 V RMS out; 600 Ω on the secondary reflects as 2.4 kΩ; power in = power out', () => {
    const t = ok(RE.transformer({ np: 2, ns: 1, primaryVolts: 1, loadOhms: 600 }));
    close(t.turnsRatio, 2, 'N');
    close(t.secondaryVolts, 0.5, 'Vs');
    close(t.reflected.ohms, 2400, 'reflected');
    close(t.secondaryAmps, 0.5 / 600, 'Is');
    close(t.primaryAmps, 0.5 / 600 / 2, 'Ip');
    close(t.currentRatio, 2, 'Is ÷ Ip');
    close(t.powerIn, t.powerOut, 'power');
    close(t.powerIn, 0.25 / 600, 'P');
    assert.equal(t.isolated, true);
    assert.match(t.isolationNote, /not a statement about electrical safety/);
    collect(t.isolationNote);
    // the calculator's ratioFromZ agrees
    close(ok(RE.turnsFromImpedances(2400, 600)).turnsRatio, 2, 'ratioFromZ');
    // step-up
    close(ok(RE.transformer({ np: 1, ns: 2, primaryVolts: 1, loadOhms: 600 })).reflected.ohms, 150, '1:2');
  });

  it('an open secondary: no current, the reflected load is open, not a number', () => {
    const t = ok(RE.transformer({ np: 2, ns: 1, primaryVolts: 1, open: true }));
    assert.deepEqual(t.reflected, { open: true });
    close(t.secondaryVolts, 0.5, 'Vs still there');
    close(t.secondaryAmps, 0, 'Is');
    close(t.primaryAmps, 0, 'Ip');
  });

  it('a steady DC input gives 0 V steady on the secondary, with the learner note', () => {
    const t = ok(RE.transformer({ np: 2, ns: 1, primaryVolts: 1, loadOhms: 600, input: 'steady_dc' }));
    assert.equal(t.secondaryVolts, 0);
    assert.equal(t.secondaryAmps, 0, '0 V across the load: no secondary current');
    assert.equal(t.primaryAmps, null, 'the primary DC current is not modeled');
    assert.match(t.dcNote, /changing/);
    assert.equal(t.powerIn, null);
    collect(t.dcNote);
  });

  it('an inductor on the 1 V source: 15.92 mA at 1 kHz, 159.2 mA at 100 Hz; steady DC shorts the source (no number)', () => {
    const a = ok(RE.inductorOnSource({ L: 10e-3, volts: 1, input: 'ac', freq: 1000 }));
    close(a.reactanceOhms, 2 * Math.PI * 10, 'XL 1 kHz');
    close(a.amps, 1 / (2 * Math.PI * 10), 'I 1 kHz');
    assert.equal(Number((a.amps * 1000).toFixed(2)), 15.92);
    assert.equal(a.shorted, false);
    const b = ok(RE.inductorOnSource({ L: 10e-3, volts: 1, input: 'ac', freq: 100 }));
    close(b.amps, 1 / (2 * Math.PI), 'I 100 Hz');
    assert.equal(Number((b.amps * 1000).toFixed(1)), 159.2);
    close(ok(RE.inductorOnSource({ L: 10e-3, volts: 0, input: 'ac', freq: 1000 })).amps, 0, 'source off');
    const dc = ok(RE.inductorOnSource({ L: 10e-3, volts: 1, input: 'steady_dc', freq: 1000 }));
    assert.equal(dc.reactanceOhms, 0);
    assert.equal(dc.amps, null, 'never a number on steady DC');
    assert.equal(dc.shorted, true);
    collect(dc.note, RE.INDUCTOR_DC_NOTE);
    refused(RE.inductorOnSource({ L: 10e-3, volts: 1, input: 'ac', freq: 0 }), 'freq_out_of_range');
    refused(RE.inductorOnSource({ L: 10e-3, volts: 20, input: 'ac', freq: 1000 }), 'volts_out_of_range');
    refused(RE.inductorOnSource({ L: 0, volts: 1, input: 'ac', freq: 1000 }), 'l_out_of_range');
    refused(RE.inductorOnSource({ L: 10e-3, volts: 1, input: 'pulse' as never, freq: 1000 }), 'unknown_input');
  });

  it('the secondary trace: a 500 mV RMS sine on AC; one switch-on pulse of 500 mV then 0 V on steady DC', () => {
    const ac = ok(RE.secondaryTrace({ np: 2, ns: 1, primaryVolts: 1, input: 'ac', freq: 1000, n: 200 }));
    close(ac.tEnd, 0.002, 'two periods');
    close(ac.peakVolts, 0.5 * Math.SQRT2, 'peak');
    assert.equal(ac.switchOnAt, null);
    assert.equal(ac.illustrative, false);
    assert.ok(Math.max(...ac.volts) <= ac.peakVolts + 1e-12 && Math.max(...ac.volts) > 0.7);
    const dc = ok(RE.secondaryTrace({ np: 2, ns: 1, primaryVolts: 1, input: 'steady_dc', freq: 1000, n: 400 }));
    const P = RE.SWITCH_ON_PULSE;
    close(dc.tEnd, P.windowS, 'window');
    close(dc.peakVolts, 0.5, 'pulse height = Vp ÷ N');
    assert.equal(dc.illustrative, true);
    const on = Math.ceil(P.atS / (P.windowS / 400));
    for (let i = 0; i < on; i++) assert.equal(dc.volts[i], 0, 'nothing before switch-on');
    close(dc.volts[on], 0.5 * Math.exp(-(dc.t[on] - P.atS) / P.tauS), 'the pulse');
    assert.ok(dc.volts[399] < 0.01, 'back to 0 V once the DC is steady');
    const off = ok(RE.secondaryTrace({ np: 2, ns: 1, primaryVolts: 0, input: 'steady_dc', freq: 1000, n: 50 }));
    assert.ok(off.volts.every((v: number) => v === 0), 'source off: a flat 0 V trace');
    refused(RE.secondaryTrace({ np: 2, ns: 1, primaryVolts: 1, input: 'ac', freq: 1000, n: 1 }), 'n_out_of_range');
    refused(RE.secondaryTrace({ np: 2, ns: 1, primaryVolts: 1, input: 'ac', freq: 0, n: 100 }), 'freq_out_of_range');
  });

  it('shared windings (an autotransformer) are not isolated', () => {
    const t = ok(RE.transformer({ np: 2, ns: 1, primaryVolts: 1, loadOhms: 600, windings: 'shared' }));
    assert.equal(t.isolated, false);
    collect(t.isolationNote);
  });

  it('refuses bad values in words', () => {
    refused(RE.inductiveReactance(0, 1000), 'l_out_of_range');
    refused(RE.inductiveReactance(10e-3, 0), 'freq_out_of_range');
    refused(RE.capacitiveReactance(1e-6, Number.NaN), 'not_a_number');
    refused(RE.inductorEnergy(10e-3, 5), 'i_out_of_range');
    refused(RE.transformer({ np: 0, ns: 1, primaryVolts: 1, loadOhms: 600 }), 'turns_out_of_range');
    refused(RE.transformer({ np: 2, ns: 1, primaryVolts: 20, loadOhms: 600 }), 'primary_out_of_range');
    refused(RE.transformer({ np: 2, ns: 1, primaryVolts: 1, loadOhms: 0 }), 'load_out_of_range');
    refused(RE.transformer({ np: 2, ns: 1, primaryVolts: 1, loadOhms: 600, input: 'pulse' as never }), 'unknown_input');
    refused(RE.turnsFromImpedances(0, 600), 'z_out_of_range');
  });
});

/* ══ Lesson 11: filters ═════════════════════════════════════════════════ */

describe('Lesson 11: first-order RC filters (filter.ts)', () => {
  const FC = 1 / (2 * Math.PI * 1000 * 100e-9);

  it('1 kΩ + 100 nF: fc = 1591.55 Hz (calculator rcCutoff)', () => {
    const r = ok(FI.response('low_pass', 1000, 100e-9, [1000]));
    close(r.cutoffHz, FC, 'fc');
    assert.equal(Number(r.cutoffHz.toFixed(2)), 1591.55);
    close(r.actualCutoffHz, FC, 'no load: actual = formula');
  });

  it('at fc: 0.7071, −3.0103 dB, −45° (low-pass) and +45° (high-pass)', () => {
    const lp = ok(FI.response('low_pass', 1000, 100e-9, [FC])).points[0];
    close(lp.magnitude, Math.SQRT1_2, 'lp mag');
    close(lp.db, -3.010299956639812, 'lp dB');
    close(lp.phaseDeg, -45, 'lp phase');
    const hp = ok(FI.response('high_pass', 1000, 100e-9, [FC])).points[0];
    close(hp.magnitude, Math.SQRT1_2, 'hp mag');
    close(hp.db, -3.010299956639812, 'hp dB');
    close(hp.phaseDeg, 45, 'hp phase');
  });

  it("matches the spec's formulas at other frequencies", () => {
    for (const f of [20, 100, 1000, 5000, 20_000]) {
      const x = f / FC;
      const lp = ok(FI.response('low_pass', 1000, 100e-9, [f])).points[0];
      close(lp.magnitude, 1 / Math.sqrt(1 + x * x), `lp ${f}`);
      close(lp.phaseDeg, (-Math.atan(x) * 180) / Math.PI, `lp phase ${f}`);
      const hp = ok(FI.response('high_pass', 1000, 100e-9, [f])).points[0];
      close(hp.magnitude, x / Math.sqrt(1 + x * x), `hp ${f}`);
      close(hp.phaseDeg, 90 - (Math.atan(x) * 180) / Math.PI, `hp phase ${f}`);
    }
  });

  it('sweep: 20 Hz to 20 kHz, log-spaced; low-pass falls, high-pass rises', () => {
    const s = ok(FI.sweep('low_pass', 1000, 100e-9));
    assert.equal(s.points.length, 61);
    close(s.points[0].freq, 20, 'start');
    close(s.points[60].freq, 20_000, 'end');
    close(s.points[30].freq, Math.sqrt(20 * 20_000), 'log middle');
    for (let i = 1; i < 61; i++) assert.ok(s.points[i].magnitude < s.points[i - 1].magnitude);
    const h = ok(FI.sweep('high_pass', 1000, 100e-9, undefined, 11));
    assert.equal(h.points.length, 11);
    for (let i = 1; i < 11; i++) assert.ok(h.points[i].magnitude > h.points[i - 1].magnitude);
  });

  it('about 6 dB per octave far from fc', () => {
    const lp = ok(FI.octaveSlope('low_pass', 1000, 100e-9, 40_000));
    assert.ok(Math.abs(lp.dbPerOctave + 6.02) < 0.05, `lp ${lp.dbPerOctave}`);
    const hp = ok(FI.octaveSlope('high_pass', 1000, 100e-9, 20));
    assert.ok(Math.abs(hp.dbPerOctave - 6.02) < 0.05, `hp ${hp.dbPerOctave}`);
  });

  it('a finite load: the ACTUAL gain and cutoff, not the unloaded formula', () => {
    // low-pass, 1 kΩ + 100 nF, RL 1 kΩ across C: k = 0.5, fc' = 1 ÷ (2π · 500 Ω · 100 nF) = 2 × fc
    const lp = ok(FI.response('low_pass', 1000, 100e-9, [FC, 2 * FC], 1000));
    close(lp.passbandGain, 0.5, 'k');
    close(lp.passbandDb, -6.020599913279624, 'k dB');
    close(lp.actualCutoffHz, 2 * FC, "fc'");
    close(lp.cutoffHz, FC, 'formula fc kept for comparison');
    close(lp.points[1].magnitude, 0.5 * Math.SQRT1_2, "3 dB below its own passband at fc'");
    close(lp.points[1].phaseDeg, -45, "−45° at fc'");
    close(lp.points[0].magnitude, 0.5 / Math.sqrt(1 + 0.25), 'at the old fc');
    // direct complex check of H = Z ÷ (R + Z), Z = RL ∥ 1/(jωC)
    for (const f of [100, 1000, 7000]) {
      const w = 2 * Math.PI * f;
      const R = 1000;
      const RL = 1000;
      const C = 100e-9;
      // H = RL ÷ (R + RL + jωR·RL·C)
      const re = R + RL;
      const im = w * R * RL * C;
      const mag = RL / Math.hypot(re, im);
      close(ok(FI.response('low_pass', R, C, [f], RL)).points[0].magnitude, mag, `lp loaded ${f}`);
    }
    // high-pass, RL 1 kΩ across R: Rp = 500 Ω, passband 1, fc' = 2 × fc
    const hp = ok(FI.response('high_pass', 1000, 100e-9, [2 * FC, 20_000], 1000));
    close(hp.passbandGain, 1, 'hp k');
    close(hp.actualCutoffHz, 2 * FC, "hp fc'");
    close(hp.points[0].magnitude, Math.SQRT1_2, "hp at fc'");
    close(hp.points[0].phaseDeg, 45, "hp +45° at fc'");
    const hpAtFc = ok(FI.response('high_pass', 1000, 100e-9, [FC], 1000));
    assert.ok(hpAtFc.atUnloadedCutoff.magnitude < Math.SQRT1_2, 'the loaded filter is lower than 0.7071 at the old fc');
  });

  it('refuses values outside R 100 Ω to 100 kΩ, C 1 nF to 10 µF', () => {
    refused(FI.response('low_pass', 50, 100e-9, [1000]), 'r_out_of_range');
    refused(FI.response('low_pass', 1000, 100e-6, [1000]), 'c_out_of_range');
    refused(FI.response('band_pass' as never, 1000, 100e-9, [1000]), 'unknown_type');
    refused(FI.response('low_pass', 1000, 100e-9, [0]), 'freq_out_of_range');
    refused(FI.response('low_pass', 1000, 100e-9, []), 'freqs_out_of_range');
    refused(FI.response('low_pass', 1000, 100e-9, [1000], 10), 'load_out_of_range');
    refused(FI.sweep('low_pass', 1000, 100e-9, undefined, 1), 'n_out_of_range');
    refused(FI.octaveSlope('low_pass', 1000, 100e-9, 80_000), 'freq_out_of_range');
  });
});

/* ══ every control position ═════════════════════════════════════════════ */

describe('every documented control position gives finite outputs', () => {
  it('generator × coupling × probe × scope setting × slope', () => {
    let n = 0;
    for (const wave of S.WAVES) {
      for (const freq of S.FREQ_STEPS_HZ) {
        for (const peak of S.PEAK_STEPS_V) {
          for (const offset of S.OFFSET_STEPS_V) {
            const sig = { wave, freq, peak, offset };
            allFinite(ok(S.waveStats(sig)));
            for (const coupling of SC.COUPLINGS) {
              for (const probe of SC.PROBE_FACTORS) {
                for (const scopeSet of SC.PROBE_FACTORS) {
                  for (const slope of SC.SLOPES) {
                    const v = ok(SC.scopeView(sig, SCOPE({ trigger: { level: 0.5, slope } }, { coupling, probe, scopeSet, voltsPerDiv: 1 })));
                    allFinite(v);
                    n++;
                  }
                }
              }
            }
            for (const load of S.GEN_LOAD_OPTIONS) {
              allFinite(ok(S.generatorOutput(load === 'open' ? { openCircuitPeak: peak, open: true, openCircuitOffset: offset } : { openCircuitPeak: peak, loadOhms: load, openCircuitOffset: offset })));
            }
          }
        }
        allFinite(ok(S.renderWave({ wave, freq, peak: 5, offset: 5 }, 0, 10 / freq, 1000)));
      }
    }
    assert.ok(n > 30_000);
  });

  it('TIME / DIV × VOLTS / DIV × trigger level, and the trace', () => {
    for (const timePerDiv of SC.TIME_DIV_STEPS_S) {
      for (const voltsPerDiv of SC.VOLTS_DIV_STEPS_V) {
        for (const level of SC.TRIGGER_LEVEL_STEPS_V) {
          allFinite(ok(SC.scopeView(SINE_1K, SCOPE({ timePerDiv, trigger: { level, slope: 'rising' } }, { voltsPerDiv }))));
        }
      }
      allFinite(ok(SC.scopeTrace({ ...SINE_1K, wave: 'triangle', offset: 1 }, SCOPE({ timePerDiv, trigger: { level: 1, slope: 'falling' } }, { coupling: 'ac' }), 256)));
    }
  });

  it('chain: every input step × fault × break location; locateFault on each', () => {
    for (const wave of S.WAVES) {
      for (const rms of CH.INPUT_RMS_STEPS_V) {
        for (const fault of CH.CHAIN_FAULTS) {
          for (const at of CH.OPEN_AT) {
            const c = ok(CH.chainLevels({ wave, rms }, fault, at));
            allFinite(c.points);
            for (const g of Object.values(c.stageGains) as AnyRec[]) assert.ok(g.db === null || Number.isFinite(g.db));
            const rd = Object.fromEntries(CH.TEST_POINTS.map((tp: string) => [tp, c.points[tp].rms]));
            allFinite(ok(CH.locateFault(rd)));
          }
        }
      }
    }
  });

  it('loading: source × load, and pot total × position × taper × load × fault', () => {
    for (const sourceOhms of LO.SOURCE_STEPS_OHMS) {
      for (const loadOhms of LO.LOAD_STEPS_OHMS) {
        const r = ok(LO.sourceIntoLoad({ sourceOhms, loadOhms, openCircuitVolts: 1 }));
        allFinite({ ...r, db: r.db ?? 0, loadToSource: r.loadToSource ?? 0 });
      }
      allFinite(ok(LO.sourceIntoLoad({ sourceOhms, open: true })));
    }
    for (const totalOhms of LO.POT_STEPS_OHMS) {
      for (const position of LO.POSITION_STEPS) {
        for (const taper of LO.TAPERS) {
          for (const fault of LO.POT_FAULTS) {
            for (const loadOhms of [undefined, ...LO.LOAD_STEPS_OHMS]) {
              for (const sourceOhms of LO.SOURCE_STEPS_OHMS) {
                const p = ok(LO.potOutput({ totalOhms, position, taper, fault, loadOhms, sourceOhms }));
                for (const o of [p.unloaded, p.loaded]) {
                  if (o && o.kind === 'level') {
                    assert.ok(Number.isFinite(o.ratio));
                    assert.ok(o.db === null || Number.isFinite(o.db));
                  }
                }
                allFinite([p.lowerOhms, p.upperOhms, p.resistanceFraction]);
              }
            }
          }
        }
      }
    }
  });

  it('rc: R × C × V × mode × τ multiple; coupling states', () => {
    for (const R of RC.R_STEPS_OHMS) {
      for (const C of RC.C_STEPS_F) {
        const tau = ok(RC.timeConstant(R, C)).tau;
        for (const V of RC.V_STEPS) {
          for (const mode of RC.RC_MODES) {
            for (const m of RC.TAU_MULTIPLES) allFinite(ok(RC.rcAt(mode, V, R, C, m * tau)));
            allFinite(ok(RC.curve(mode, V, R, C, 5 * tau, 64)));
          }
          allFinite(ok(RC.storedEnergy(C, V)));
        }
        for (const state of RC.COUPLING_STATES) allFinite(ok(RC.couplingCap({ state, capFarads: C, inputOhms: Math.max(R, 1000) })));
      }
    }
  });

  it('reactance: L × f, transformer presets × loads × inputs × windings', () => {
    for (const L of RE.L_STEPS_H) for (const f of RE.F_STEPS_HZ) allFinite(ok(RE.inductiveReactance(L, f)));
    for (const L of RE.L_STEPS_H) {
      for (const f of RE.F_STEPS_HZ) {
        for (const volts of [0, ...RE.PRIMARY_V_STEPS]) {
          for (const input of ['ac', 'steady_dc']) {
            const d = ok(RE.inductorOnSource({ L, volts, input, freq: f }));
            allFinite({ ...d, amps: d.amps ?? 0, freq: d.freq ?? 0 });
          }
        }
      }
    }
    for (const { np, ns } of RE.TURNS_PRESETS) {
      for (const f of RE.F_STEPS_HZ) {
        for (const input of ['ac', 'steady_dc']) {
          const tr = ok(RE.secondaryTrace({ np, ns, primaryVolts: 1, input, freq: f, n: 64 }));
          allFinite({ ...tr, switchOnAt: tr.switchOnAt ?? 0 });
        }
      }
    }
    for (const { np, ns } of RE.TURNS_PRESETS) {
      for (const load of RE.XFMR_LOAD_STEPS) {
        for (const primaryVolts of RE.PRIMARY_V_STEPS) {
          for (const input of ['ac', 'steady_dc']) {
            for (const windings of ['separate', 'shared']) {
              const t = ok(RE.transformer(load === 'open' ? { np, ns, primaryVolts, open: true, input, windings } : { np, ns, primaryVolts, loadOhms: load, input, windings }));
              for (const k of ['secondaryVolts', 'turnsRatio', 'currentRatio', 'secondaryAmps', 'primaryAmps', 'powerIn', 'powerOut']) {
                assert.ok(t[k] === null || Number.isFinite(t[k]), `${k}`);
              }
              if ('ohms' in t.reflected) assert.ok(Number.isFinite(t.reflected.ohms));
            }
          }
        }
      }
    }
  });

  it('filter: type × R × C × load, full sweep', () => {
    for (const type of FI.FILTER_TYPES) {
      for (const R of FI.R_STEPS_OHMS) {
        for (const C of FI.C_STEPS_F) {
          for (const load of [undefined, ...FI.LOAD_STEPS_OHMS]) {
            allFinite(ok(FI.sweep(type, R, C, load)));
          }
        }
      }
    }
  });
});

/* ══ engine hygiene and learner text ════════════════════════════════════ */

describe('engine files and learner text', () => {
  const FILES = ['signal', 'scope', 'chain', 'loading', 'rc', 'reactance', 'filter'];
  const src = (f: string): string =>
    readFileSync(fileURLToPath(new URL(`${E}${f}.ts`, import.meta.url)), 'utf8').replace(/\r\n/g, '\n');

  it('pure, deterministic, Node-loadable', () => {
    for (const f of FILES) {
      const s = src(f);
      assert.doesNotMatch(s, /Math\.random|Date\.|new Date|setTimeout|setInterval|from 'react/, f);
      for (const m of s.matchAll(/^import (?!type).* from '(\.[^']+)';$/gm)) assert.match(m[1], /\.ts$/, `${f}: ${m[1]} carries .ts`);
      assert.match(s, /RANGES?\b/, `${f} documents its ranges`);
      assert.match(s, /MODEL/, `${f} states its model`);
    }
  });

  it('every refusal and note the learner can read follows the text rules', () => {
    collect(
      SC.CLIP_NOT_ON_REFERENCE_MESSAGE,
      RC.MARGIN_NOTE,
      RE.ISOLATION_NOTE_SEPARATE,
      RE.ISOLATION_NOTE_SHARED,
      RE.STEADY_DC_NOTE,
      LO.LOG_TAPER_NOTE,
    );
    assert.ok(LEARNER_TEXT.length > 80, `checked ${LEARNER_TEXT.length} strings`);
    const banned: [RegExp, string][] = [
      [/\bsafe\b/i, '"safe" as a verdict'],
      [/\bharmless\b/i, 'harmless'],
      [/recommend/i, 'recommend'],
      [/\bquiz/i, 'quiz'],
      [/\bmains\b/i, 'mains'],
      [/colour|centre|metre|behaviour|earthed/i, 'British spelling'],
      [/[—–→⇒]| - /, 'dash or arrow'],
      [/it is important|crucial|\bensure|leverage|let's|\bsimply\b|great job/i, 'filler'],
      [/\b(state|engine|preset|placeholder|TODO|HOLD|PAUSED)\b/, 'developer word'],
      [/you can now|you'll be able|master/i, 'skills claim'],
      [/\btone\b/i, '"tone" for a band'],
    ];
    for (const t of LEARNER_TEXT) {
      for (const [re, why] of banned) assert.doesNotMatch(t, re, `${why}: "${t}"`);
    }
  });
});
