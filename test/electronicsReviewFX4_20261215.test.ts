/**
 * Electronics Workbench lab — fixer FX4 (2026-12-15): the expert and learning-design review findings for Lesson 11
 * (passive filters) and Lesson 12 (diodes, LEDs and rectifiers). One pin per FIXED finding; each fails on the code
 * and text as they stood at dadc5f53 and passes now. Findings: EWREV_EX-C.md (EX-C-013 to 016), EWREV_EX-D.md
 * (EX-D-001, 002), EWREV_CG-3.md (CG-3-001 to 012, 014 to 016, the Lesson 11 part of 038), and the lead's LEAD-LEN
 * (a right answer is the single longest choice in at most one of a lesson's three quick checks).
 *
 * Run alone: node --test --test-timeout=120000 test/electronicsReviewFX4_20261215.test.ts
 */
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier) && context.parentURL) {
      const candidate = new URL(specifier + '.ts', context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

type AnyRec = Record<string, any>;
const EW = '../src/screens/lab/electronics/';
const BT = await import(`${EW}bench/benchTypes.ts`);
const { LESSON_11 } = await import(`${EW}data/lesson11.ts`);
const { LESSON_12 } = await import(`${EW}data/lesson12.ts`);
const M11 = await import(`${EW}benches/lesson11Model.ts`);
const M12 = await import(`${EW}benches/lesson12Model.ts`);
const { GUIDE_11 } = await import(`${EW}pages/guides/guide11.ts`);
const { GUIDE_12 } = await import(`${EW}pages/guides/guide12.ts`);
const { laneStepValue } = await import('../src/screens/lab/rack/laneStep.ts');

const FREQ = M11.CONTROLS_11.find((c: AnyRec) => c.id === 'freq');
const read = (m: AnyRec) => Object.fromEntries(m.bezel.map((b: AnyRec) => [b.k, b.v]));
const state = (L: AnyRec, id: string) => L.interaction.states.find((s: AnyRec) => s.id === id);
const step = (L: AnyRec, id: string) => L.walkthrough.find((s: AnyRec) => s.id === id);
const tour = (L: AnyRec, id: string) => L.tour.find((s: AnyRec) => s.id === id);
const check = (L: AnyRec, id: string) => L.checks.find((c: AnyRec) => c.id === id);
const settleFreq = (over: AnyRec, f: number) => M11.settle11({ ...M11.START_11, ...over, freq: f }, 'freq').freq;

/** Every learner string of a lesson, flattened. */
function learnerText(L: AnyRec): string[] {
  const out: string[] = [L.purpose, ...L.points, L.figure.caption, ...L.figure.key, L.model, L.interaction.intro, L.takeaway];
  for (const c of L.interaction.controls) out.push(c.range, c.note);
  for (const s of L.interaction.states) out.push(s.caption, ...(s.alert ? [s.alert] : []));
  for (const q of L.checks) out.push(q.prompt, ...q.choices.flatMap((c: AnyRec) => [c.text, c.why]));
  for (const d of L.details) out.push(...d.body);
  for (const t of L.tour) out.push(t.says);
  for (const s of L.walkthrough) out.push(s.do, s.notice, s.why);
  for (const t of L.task) out.push(t.text);
  return out;
}

describe('FX4 · Lesson 11', () => {
  it('EX-C-013: the FREQ stop reaches 1 % of the lane, so 1.4 kHz, 1.72 kHz and 1.8 kHz can be read; the − / + keys leave the stop in one tap and a walk of taps lands on it', () => {
    assert.equal(M11.FREQ_STOP_REACH, 0.01);
    for (const f of [1400, 1720, 1800]) assert.equal(settleFreq({ type: 'low_pass' }, f), f, `${f} Hz stays`);
    assert.equal(read(M11.model11({ ...M11.START_11, type: 'low_pass', freq: 1400 })).LEVEL, '−2.49 dB');
    assert.equal(read(M11.model11({ ...M11.START_11, type: 'low_pass', freq: 1800 })).LEVEL, '−3.58 dB');
    for (const f of [1500, 1700]) assert.equal(settleFreq({}, f), 1592, `${f} Hz still snaps`);
    const fmt = (t: number) => FREQ.format(BT.fromLane(FREQ, t));
    const fromStop = (dir: 1 | -1) => settleFreq({}, BT.fromLane(FREQ, laneStepValue(BT.toLane(FREQ, 1592), dir, fmt)));
    assert.ok(fromStop(1) > 1800 && fromStop(1) < 1850, `+ key: ${fromStop(1)}`);
    assert.ok(fromStop(-1) > 1350 && fromStop(-1) < 1400, `− key: ${fromStop(-1)}`);
    for (const [load, stop] of [['open', 1592], ['r10k', 1751]] as const) {
      let x = 20;
      let hit = false;
      for (let i = 0; i < 80 && x < 20_000; i++) {
        x = settleFreq({ load }, BT.fromLane(FREQ, laneStepValue(BT.toLane(FREQ, x), 1, fmt)));
        if (x === stop) hit = true;
      }
      assert.ok(hit, `a walk of + taps lands on ${stop} Hz (LOAD ${load})`);
    }
  });

  it('EX-C-014 + CG-3-002 + round 3 EX2-B-11 / CG2-B-02: the readouts card says "below the pass-band level" (true loaded too) and PHASE is against the input’s wave; the 360° cycle is in point 2', () => {
    const s = tour(LESSON_11, 't_readouts').says;
    assert.match(s, /3\.01 dB below the pass-band level/);
    assert.match(s, /ahead \(\+\) of or behind \(−\) the input’s, in degrees/);
    assert.ok(!/3\.01 dB down/.test(s));
    assert.ok(s.length <= 200);
    // the loaded cutoff really is 3.01 dB under the loaded pass band, not 3.01 dB down from the input
    const m = M11.model11({ ...M11.START_11, type: 'low_pass', load: 'r10k', freq: 1751 });
    assert.equal(read(m).LEVEL, '−3.84 dB');
    assert.match(LESSON_11.points[1], /in degrees: one whole cycle is 360°/);
  });

  it('EX-C-015: the slope is stated for both filter types (doubling or halving) and per tenfold change', () => {
    assert.match(LESSON_11.points[2], /on the side the filter holds back/);
    assert.match(LESSON_11.points[2], /\(each halving, on a high-pass\)/);
    // round 3 CG2-B-03: octave is named only after the sentence that explains it; the tenfold slope is in MORE DETAIL
    assert.equal(LESSON_11.points[2].indexOf('octave'), LESSON_11.points[2].indexOf('octave, so'));
    assert.ok(!/tenfold/.test(LESSON_11.points[2]));
    assert.ok(LESSON_11.details[0].body.some((b: string) => /about 20 dB for each tenfold change in frequency/.test(b)));
    assert.ok(!GUIDE_11.screen.teaches.some((t: string) => /frequency doubles/.test(t)));
    // the high-pass falls about 6 dB per halving below its cutoff: 100 Hz to 50 Hz
    const hp = (f: number) => Number(read(M11.model11({ ...M11.START_11, freq: f })).LEVEL.replace('−', '-').replace(' dB', ''));
    assert.ok(Math.abs(hp(100) - hp(50) - 6) < 0.1);
  });

  it('EX-C-016: RL is written out as the load resistor, in the guide and where the tour first names it', () => {
    assert.equal(GUIDE_11.finish.abbreviations.RL, 'load resistor');
    assert.match(tour(LESSON_11, 't_key').says, /the load resistor RL/);
  });

  it('CG-3-001 + CG-3-038: the four general captions name the cutoff’s level and phase, and say what "in step" means', () => {
    for (const id of ['e11_low_pass_above', 'e11_low_pass_below', 'e11_high_pass_above', 'e11_high_pass_below']) {
      const c = state(LESSON_11, id).caption;
      assert.ok(!/than at the cutoff/.test(c), id);
      assert.match(c, /−3\.01 dB, the level the dashed line marks at the cutoff/, id);
      assert.match(c, /[−+]45\.0°, its value at the cutoff/, id);
    }
    for (const id of ['e11_low_pass_below', 'e11_high_pass_above']) assert.match(state(LESSON_11, id).caption, /in step with the input’s \(rising and falling together\)/);
    // the landing shows the high-pass below its cutoff, and its numbers agree with the words
    const m = M11.model11(M11.START_11);
    assert.deepEqual(m.states, ['e11_high_pass_below']);
    assert.equal(read(m).PHASE, '+86.4°');
    assert.equal(m.scene.graph.dashed.label, '−3.01 dB');
  });

  it('CG-3-003 + round 3 EX2-B-07 / CG2-B-01: "pass band" has one meaning on the page (frequencies); its level is the "pass-band level"', () => {
    assert.equal(LESSON_11.figure.key[8], 'Dashed line: 3.01 dB below the pass-band level (the level across the frequencies the filter passes), the level that marks the cutoff');
    const all = [...learnerText(LESSON_11), ...GUIDE_11.screen.seeing, ...GUIDE_11.screen.changes];
    for (const t of all) assert.ok(!/pass band/.test(t), `bare "pass band" left: ${t}`);
    const loaded = M11.model11({ ...M11.START_11, type: 'low_pass', load: 'r10k', freq: 20 });
    assert.equal(loaded.scene.graph.panel.title, 'PASS-BAND LEVEL: 0.9091 OF THE INPUT');
  });

  it('CG-3-004 + CG-3-005: the load goes in with the circuit on screen, and the NOTICE names the reference setting', () => {
    const keep = GUIDE_11.finish.steps.load_10k.keep;
    assert.ok(keep.some((k: AnyRec) => k.rule.param === 'view' && k.rule.eq === 'circuit'));
    const at = M11.model11({ ...M11.START_11, type: 'low_pass', freq: 20, load: 'r10k', view: 'circuit' });
    assert.equal(at.keyHere[4], true, 'the KEY’s RL line is lit: RL is drawn');
    assert.ok(at.scene.circuit.sheet.parts.some((p: AnyRec) => p.id === 'rl'));
    const n = step(LESSON_11, 'load_10k').notice;
    assert.match(n, /^RL now sits across OUT\./);
    assert.match(n, /than with LOAD OPEN\.$/);
    assert.ok(!/The whole curve has changed/.test(n));
    assert.deepEqual([read(at).LEVEL, read(at).CUTOFF], ['−0.83 dB', '1.751 kHz']);
  });

  it('CG-3-007 + CG-3-008 + CG-3-016 (Lesson 11 part): the load is the next circuit’s input; the coupling capacitor tie; "cutoff" is the cutoff frequency', () => {
    assert.ok(!/next input/.test(LESSON_11.interaction.intro));
    assert.match(LESSON_11.interaction.intro, /the input of whatever the filter feeds/);
    assert.match(LESSON_11.points[4], /A coupling capacitor \(one that passes the signal on to the next circuit and blocks DC\) and the input it feeds form this same high-pass/);
    assert.match(LESSON_11.purpose, /what sets the cutoff frequency/);
    assert.match(LESSON_11.points[1], /^The cutoff frequency \(the cutoff, for short\)/);
  });

  it('CG-3-006: quick check 3’s right answer carries no extra parenthesis and is not the longest', () => {
    const q = check(LESSON_11, 'e11_q3');
    const right = q.choices.find((c: AnyRec) => c.id === q.correctId).text;
    assert.ok(!/\(/.test(right));
    assert.ok(q.choices.some((c: AnyRec) => c.id !== q.correctId && c.text.length >= right.length));
  });
});

describe('FX4 · round 4 (second on-screen walk)', () => {
  it('WK2-B-11-01: step 4 says where the 10 kHz figure is, and that figure is on screen at step 4 in both views', () => {
    const n = step(LESSON_11, 'freq_20k').notice;
    assert.equal(n, 'LEVEL reads −22.01 dB. The words at the left, just over the graph, give the level at 10 kHz: −16.07 dB. Far above the cutoff, each doubling of the frequency drops the level by about 6 dB.'); // round 5 WK3-B-11-01: says which words
    assert.ok(n.length <= 200);
    const waves = M11.model11({ ...M11.START_11, type: 'low_pass', freq: 20_000, view: 'waves' });
    const circuit = M11.model11({ ...M11.START_11, type: 'low_pass', freq: 20_000, view: 'circuit' });
    assert.equal(read(waves).LEVEL, '−22.01 dB');
    assert.equal(waves.scene.traces.panel.note, '10 kHz: −16.07 dB', 'VIEW WAVES (as step 3 leaves it): the scope’s note, just over the graph');
    assert.equal(circuit.scene.graph.panel.title, '10 kHz: −16.07 dB', 'VIEW CIRCUIT: the graph’s title');
  });
});

describe('FX4 · round 5 (third on-screen walk)', () => {
  it('WK3-B-11-01: step 4 names where the 10 kHz words are (left), in position words only', () => {
    const n = step(LESSON_11, 'freq_20k').notice;
    assert.match(n, /The words at the left, just over the graph, give the level at 10 kHz: −16\.07 dB\./);
    assert.ok(!/amber/i.test(n));
    // the right-hand words over the graph are the dot's: 20 kHz, not 10 kHz
    const m = M11.model11({ ...M11.START_11, type: 'low_pass', freq: 20_000, view: 'circuit' });
    assert.equal(m.scene.graph.panel.marker.label, '20 kHz · −22.01 dB');
    assert.equal(m.scene.graph.panel.title, '10 kHz: −16.07 dB');
  });

  it('WK3-B-12-01: step 1 says what the RESISTOR key reads AND what the bench did; the key keeps NONE so the refusal stays on screen', () => {
    const n = step(LESSON_12, 'resistor_none').notice;
    assert.equal(n, 'The RESISTOR key reads NONE, but the bench refuses it: with no resistor, nothing would limit the LED’s current. The drawing keeps the 330 Ω resistor, and the readouts show no reading.');
    assert.ok(n.length <= 200);
    const m = M12.model12({ ...M12.START_12, resistor: 'none' });
    assert.equal(m.states[0], 'e12_refused_no_resistor');
    assert.equal(m.scene.led.resistorLabel, '330 Ω');
    assert.ok(m.bezel.every((b: AnyRec) => b.v === '—'), 'the readouts show no reading');
    assert.equal(GUIDE_12.finish.steps.resistor_none.done.eq, 'none', 'step 1 turns DONE on the key reading NONE');
  });
});

describe('FX4 · Lesson 12', () => {
  const at = (over: AnyRec) => M12.model12({ ...M12.START_12, ...over });

  it('EX-D-001: the AC source is printed as 6 V PEAK (never a bare "6 V AC", which reads as RMS at a real bench)', () => {
    const m = at({ view: 'rectifier', power: 'on' });
    assert.equal(m.scene.rectifier.sourceLabel, '6 V PEAK AC');
    assert.equal(m.scene.rectifier.scope.caption, '6 V PEAK AC · 60 Hz');
    assert.equal(m.scene.sheet.parts.find((p: AnyRec) => p.kind === 'source_ac').value, '6 V PEAK');
    for (const t of [...learnerText(LESSON_12), ...GUIDE_12.screen.seeing]) assert.ok(!/6 V AC\b/.test(t), t);
    assert.match(LESSON_12.figure.caption, /an AC source of 6 V peak/);
  });

  it('EX-D-002: the MODEL line says CH1 on FULL-WAVE is not a real two-probe measurement', () => {
    assert.match(LESSON_12.model, /two probes’ 0 V clips are joined inside the scope, so with one clip on the bridge’s input and the other on its − output, the scope itself would join those two points and short one of the bridge’s diodes\./);
  });

  it('CG-3-009: POWER OFF speaks only of the circuit on screen', () => {
    assert.deepEqual(at({}).states, ['e12_off']);
    assert.ok(!/rectifier|scope|capacitor/i.test(state(LESSON_12, 'e12_off').caption));
    for (const rectifier of ['half', 'full']) {
      assert.deepEqual(at({ view: 'rectifier', rectifier }).states, ['e12_off_rectifier']);
    }
    const c = state(LESSON_12, 'e12_off_rectifier').caption;
    assert.ok(!/LED/.test(c));
    assert.equal(read(at({ view: 'rectifier' })).PEAK, '0 V');
  });

  it('CG-3-010: the guide points at PEAK on half-wave and on the smoothed bridge, with the model’s numbers', () => {
    assert.match(step(LESSON_12, 'line_50').notice, /PEAK reads 5\.3 V: in this model, one diode drop below the source’s 6 V peak\./);
    assert.equal(read(at({ power: 'on', view: 'rectifier', rectifier: 'half', line: 'hz50' })).PEAK, '5.3 V');
    assert.match(step(LESSON_12, 'power_on_smoothed').notice, /PEAK reads 4\.6 V: two diode drops below the 6 V peak\./);
    assert.equal(read(at({ power: 'on', view: 'rectifier', rectifier: 'full', capacitor: 'in', line: 'hz50' })).PEAK, '4.6 V');
    for (const id of ['line_50', 'power_on_smoothed']) assert.ok(step(LESSON_12, id).notice.length <= 200);
  });

  it('CG-3-011 + CG-3-015 + CG-3-016 (Lesson 12 part): line frequency, isolated and clip are explained where first used', () => {
    assert.match(LESSON_12.points[2], /the line frequency \(the frequency wall power runs at, 50 or 60 Hz;/);
    assert.match(LESSON_12.figure.caption, /isolated \(no wire joins it to wall power\)/);
    assert.match(LESSON_12.points[4], /clip \(flatten\)/);
    assert.ok(!/cut off/.test(LESSON_12.points[4]));
  });

  it('CG-3-012: the intro and the guide’s opening card follow the steps’ order (the refusal first, then the lit LED)', () => {
    const intro = LESSON_12.interaction.intro;
    assert.ok(intro.indexOf('will not build') < intro.indexOf('light the LED'));
    assert.match(GUIDE_12.finish.walkIntro.next, /^You’ll see why the diode needs a resistor, light it,/);
    assert.equal(LESSON_12.walkthrough[0].id, 'resistor_none');
  });

  it('CG-3-014: quick check 3’s right answer is plain; the 0.7 V caution is in its why', () => {
    const q = check(LESSON_12, 'e12_q3');
    const right = q.choices.find((c: AnyRec) => c.id === q.correctId);
    assert.equal(right.text, 'The drop depends on the diode, its current and its temperature.'); // round 3 CG2-B-05
    assert.match(right.why, /0\.7 V is only a rough figure for some silicon diodes/);
  });
});

describe('FX4 · LEAD-LEN: the right answer is not the giveaway', () => {
  for (const L of [LESSON_11, LESSON_12]) {
    it(`Lesson ${L.num}: the right answer is the single longest choice in at most one quick check; ids and correctId unchanged`, () => {
      let single = 0;
      for (const q of L.checks) {
        const len = (c: AnyRec) => c.text.length;
        const right = q.choices.find((c: AnyRec) => c.id === q.correctId);
        if (q.choices.every((c: AnyRec) => c === right || len(c) < len(right))) single++;
      }
      assert.ok(single <= 1, `${single} checks`);
    });
  }
  it('ids and right answers as before', () => {
    assert.deepEqual(LESSON_11.checks.map((q: AnyRec) => [q.correctId, q.choices.map((c: AnyRec) => c.id)]), [
      ['b_three', ['a_zero', 'b_three', 'c_six']],
      ['a_high_pass', ['a_high_pass', 'b_low_higher', 'c_nothing']],
      ['c_both', ['a_nothing', 'b_down', 'c_both']],
    ]);
    assert.deepEqual(LESSON_12.checks.map((q: AnyRec) => [q.correctId, q.choices.map((c: AnyRec) => c.id)]), [
      ['b_9', ['a_15', 'b_9', 'c_6']],
      ['a_120', ['a_120', 'b_60', 'c_30']],
      ['c_depends', ['a_fixed', 'b_led', 'c_depends']],
    ]);
  });
  it('the reworded wrong choices stay wrong for a stated reason', () => {
    const q2 = check(LESSON_12, 'e12_q2').choices.find((c: AnyRec) => c.id === 'c_30');
    assert.equal(q2.text, '240 times a second, 240 Hz.');
    assert.match(q2.why, /2 × 60 Hz = 120 Hz/);
    assert.equal(read(M12.model12({ ...M12.START_12, power: 'on', view: 'rectifier', rectifier: 'full', line: 'hz60' })).RATE, '120 Hz');
    assert.equal(check(LESSON_12, 'e12_q1').choices.find((c: AnyRec) => c.id === 'b_9').text, '9.091 mA: 3 V ÷ 330 Ω.');
  });
});
