/**
 * Electronics Workbench lab, review fixes FX3 (2026-12-15): Lessons 8, 9 and 10 after the expert review (EX-C) and
 * the learning-design review (CG-2). One pin per FIXED finding; each fails on the code and text as they stood at
 * dadc5f53 and passes now. The numbers come from the bench models, run here.
 * wording updated 2026-12-24, text audit
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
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
type V = Record<string, string | number>;

const EW = '../src/screens/lab/electronics/';
const src = (p: string) => readFileSync(fileURLToPath(new URL(p, import.meta.url)), 'utf8').replace(/\r\n/g, '\n');

const { NO_READING } = await import(`${EW}engine/fmt.ts`);
const M8 = await import(`${EW}benches/lesson08Model.ts`);
const M9 = await import(`${EW}benches/lesson09Model.ts`);
const M10 = await import(`${EW}benches/lesson10Model.ts`);
const { LESSON_08 } = await import(`${EW}data/lesson08.ts`);
const { LESSON_09 } = await import(`${EW}data/lesson09.ts`);
const { LESSON_10 } = await import(`${EW}data/lesson10.ts`);
const { GUIDE_08 } = await import(`${EW}pages/guides/guide08.ts`);
const { GUIDE_09 } = await import(`${EW}pages/guides/guide09.ts`);
const { GUIDE_10 } = await import(`${EW}pages/guides/guide10.ts`);

const at8 = (v: V) => M8.model08({ ...M8.START_08, ...v });
const at9 = (v: V) => M9.model09({ ...M9.START_09, ...v });
const at10 = (v: V) => M10.model10({ ...M10.START_10, ...v });
const cell = (o: AnyRec, k: string) => o.bezel.find((b: AnyRec) => b.k === k);
const caption = (L: AnyRec, id: string): string => L.interaction.states.find((s: AnyRec) => s.id === id)?.caption ?? '';
const step = (L: AnyRec, id: string): AnyRec => L.walkthrough.find((s: AnyRec) => s.id === id);
const keptRules = (G: AnyRec, id: string) => (G.finish.steps[id].keep ?? []).map((k: AnyRec) => k.rule);

describe('Lesson 8 (FX3)', () => {
  it('EX-C-001: the taper graph’s y axis is the share of the track below the wiper, not RATIO', () => {
    const o = at8({ source: 'r10k', wiper: 100 });
    const g = o.scene.panels.find((p: AnyRec) => p.art === 'graph').graph;
    assert.equal(cell(o, 'RATIO').v, '0.5', 'SOURCE 10 kΩ, WIPER 100 %: RATIO 0.5');
    assert.equal(g.marker.y, 1, 'while the dot sits at the top of the track');
    assert.equal(g.y.label, 'RESISTANCE BELOW WIPER', 'round 3, EX2-A-003: the share of the RESISTANCE, not of the length');
    assert.doesNotMatch(g.y.label, /RATIO/);
    assert.match(LESSON_08.figure.caption, /how much of the 10 kΩ track’s resistance sits below the wiper at each WIPER setting, from 0 Ω to 10 kΩ\.$/); // round 5 wording
  });

  it('EX-C-002 / CG-2-015: a guide step moves WIPER into a dirty spot, so the learner sees the dropout', () => {
    const ids = LESSON_08.walkthrough.map((s: AnyRec) => s.id);
    assert.equal(ids[ids.indexOf('fault_dirty') + 1], 'dirty_spot', 'the dropout step follows the fault step');
    assert.deepEqual(step(LESSON_08, 'dirty_spot').target, { control: 'wiper', value: '47' });
    assert.deepEqual(keptRules(GUIDE_08, 'dirty_spot'), [{ param: 'view', eq: 'pot' }, { param: 'fault', eq: 'dirty_wiper' }]);
    assert.match(step(LESSON_08, 'fault_dirty').notice, /^Shaded bands appear on the taper graph: the dirty spots on the track\. At WIPER 50 % the wiper is outside them, so OUT still reads 100 mV\./);
    // the state the guide reaches: after taper_log (WIPER 50 %, LOG) and DIRTY WIPER, WIPER to 47 %
    const o = at8({ taper: 'log', wiper: 47, fault: 'dirty_wiper' });
    assert.equal(cell(o, 'OUT').v, NO_READING);
    assert.deepEqual(o.states, ['e08_dirty_dropout']);
    const spot = o.scene.pot.dropoutSpotsPct.find((s: AnyRec) => s.from <= 47 && 47 <= s.to);
    assert.ok(spot, '47 % is inside a shaded band');
    assert.match(step(LESSON_08, 'dirty_spot').notice, /^OUT shows no reading: at WIPER 47 %.*shaded band/);
    // outside a band the wiper touches and OUT reads
    const clear = at8({ taper: 'log', wiper: 50, fault: 'dirty_wiper' });
    assert.equal(cell(clear, 'OUT').v, '100 mV');
    assert.equal(clear.states[0], 'e08_dirty_wiper');
    // the task's proof is the dropout itself
    assert.deepEqual(LESSON_08.task.find((t: AnyRec) => t.id === 'e08_t3').proof, ['e08_dirty_dropout']);
    assert.match(src(`${EW}data/lesson08.ts`), /KEEP for dirty_spot: view=pot, fault=dirty_wiper/);
  });

  it('EX-C-003: the open-wiper caption says what a real meter shows there', () => {
    assert.match(caption(LESSON_08, 'e08_open_wiper_unloaded'), /A real meter touched there becomes the load itself, so it shows about 0 V, or a small voltage that wanders because of hum\./);
  });

  it('EX-C-004 / CG-2-029: the 1 V test signal is named RMS at first use, in the KEY and in the MODEL line', () => {
    assert.match(LESSON_08.figure.caption, /^A 1 V RMS \(root mean square, the signal’s effective level\) test signal source/);
    assert.equal(LESSON_08.figure.key[0], 'Circle with a wave: the 1 V RMS test signal source');
    assert.match(LESSON_08.model, /a 1 V RMS test signal/);
    assert.match(LESSON_08.tour[0].says, /^A 1 V RMS \(one volt, root mean square\)/);
    assert.equal(GUIDE_08.finish.abbreviations.RMS, 'root mean square');
  });

  it('EX-C-005 / CG-2-020: RS and RL are written out in full', () => {
    assert.equal(GUIDE_08.finish.abbreviations.RS, 'source resistance');
    assert.equal(GUIDE_08.finish.abbreviations.RL, 'load resistance');
  });

  it('EX-C-006: the DIRTY WIPER TRY THIS line names TAPER LINEAR, where 50 % reads 500 mV', () => {
    const line = GUIDE_08.screen.tryThis[2];
    assert.match(line, /^FAULT DIRTY WIPER on TAPER LINEAR:/);
    assert.equal(cell(at8({ fault: 'dirty_wiper', wiper: 50 }), 'OUT').v, '500 mV');
    assert.equal(cell(at8({ fault: 'dirty_wiper', wiper: 50, taper: 'log' }), 'OUT').v, '100 mV', 'on LOG it would be 100 mV');
  });

  it('CG-2-016: the intro says why this bench has no POWER key', () => {
    const intro = LESSON_08.interaction.intro;
    assert.match(intro, /This bench has no POWER key/);
    assert.match(intro, /parts change only with POWER OFF\./);
    assert.doesNotMatch(intro, /\bsmall\b|harmless|\bsafe\b/i, 'never a "small" or "safe" voltage');
  });

  it('CG-2-017: a task line reaches the loaded taper (the takeaway’s second idea)', () => {
    const t = LESSON_08.task.find((x: AnyRec) => x.id === 'e08_t4');
    assert.deepEqual(t.proof, ['e08_pot_loaded']);
    const o = at8({ wiper: 50, load: 'r10k' });
    assert.deepEqual(o.states, ['e08_pot_loaded']);
    assert.equal(cell(o, 'OUT').v, '400 mV');
    assert.equal(cell(at8({ wiper: 50 }), 'OUT').v, '500 mV');
    assert.match(t.text, /OUT falls from 500 mV with LOAD OPEN to 400 mV/);
  });

  it('CG-2-018: where OUT reads 0 V and LEVEL shows no reading, the caption says why', () => {
    const o = at8({ fault: 'open_wiper', load: 'r10k', wiper: 50 });
    assert.deepEqual([cell(o, 'OUT').v, cell(o, 'LEVEL').v], ['0 V', NO_READING]);
    assert.match(caption(LESSON_08, 'e08_open_wiper_loaded'), /LEVEL shows no reading, because a level in decibels needs some signal\./);
    const zero = at8({ wiper: 0 });
    assert.deepEqual([zero.states, cell(zero, 'LEVEL').v], [['e08_pot_turning'], NO_READING]);
    assert.match(caption(LESSON_08, 'e08_pot_turning'), /When OUT reads 0 V, LEVEL shows no reading/);
  });

  it('CG-2-019: the general caption says OUT, not "the load" (START has no load)', () => {
    assert.match(caption(LESSON_08, 'e08_pot_turning'), /reaches OUT at this WIPER setting/);
    assert.doesNotMatch(caption(LESSON_08, 'e08_pot_turning'), /reaches the load/);
  });

  it('CG-2-021: the KEY names the graph’s dot; the KEY cell is the marker dot; it is shown only with the graph', () => {
    assert.equal(LESSON_08.figure.key.at(-1), 'Dot on the graph: where WIPER sits on the selected taper curve');
    assert.match(src(`${EW}benches/lesson08.tsx`), /panelSwatch\('band'\),\n  panelSwatch\('marker_dot'\),\n\];/);
    assert.equal(at8({}).keyHere[M8.KEY_08.dot], true);
    assert.equal(at8({ view: 'direct' }).keyHere[M8.KEY_08.dot], false);
  });

  it('CG-2-028: impedance is the TOTAL opposition (resistance with any reactance)', () => {
    assert.match(LESSON_08.points[3], /Impedance is the total opposition a circuit gives to alternating current \(AC\)/);
    assert.match(LESSON_08.checks[2].choices[0].text, /^Impedance is the total opposition to AC/);
  });

  it('CG-2-030: the LOG step names the setting it compares with', () => {
    assert.match(step(LESSON_08, 'taper_log').notice, /OUT drops from 500 mV on LINEAR to 100 mV on LOG/);
    assert.equal(cell(at8({ wiper: 50, taper: 'log' }), 'OUT').v, '100 mV');
  });

  it('CG-2-032: RATIO is tied to Lesson 7’s gain', () => {
    assert.match(LESSON_08.tour.find((t: AnyRec) => t.id === 't_readouts').says, /RATIO is OUT divided by the source’s 1 V: a gain, output over input, as in Lesson 7\./);
  });
});

describe('Lesson 9 (FX3)', () => {
  it('EX-C-007: the MODEL line says DISCHARGE always starts from a full 5 V (as the model does)', () => {
    assert.match(LESSON_09.model, /DISCHARGE always starts from a full 5 V\./);
    assert.equal(cell(at9({ mode: 'discharge', time: 0 }), 'VC').v, '5 V', 'POWER OFF from START, never charged');
  });

  it('EX-C-009 / CG-2-023: every TIME position has words for the curve; 0, 100 and 500 ms keep their own', () => {
    for (let ms = 0; ms <= 500; ms += 10) {
      for (const mode of ['charge', 'discharge']) {
        const st: string[] = at9({ power: 'on', mode, time: ms }).states;
        const rc = st.filter((s) => !s.startsWith('e09_coupling'));
        assert.equal(rc.length, 1, `${mode} ${ms} ms: one curve state (${st})`);
        const named = mode === 'charge' ? { 0: 'e09_charge_start', 100: 'e09_charge_one_tau', 500: 'e09_charge_five_tau' } : { 100: 'e09_discharge_one_tau', 500: 'e09_discharge_five_tau' };
        assert.equal(rc[0], (named as Record<number, string>)[ms] ?? (mode === 'charge' ? 'e09_charging' : 'e09_discharging'), `${mode} ${ms} ms`);
      }
    }
    assert.deepEqual(at9({ power: 'on', time: 10 }).states, ['e09_charging']);
    assert.equal(cell(at9({ power: 'on', time: 10 }), 'VC').v, '475.8 mV');
    assert.deepEqual(at9({ power: 'on', mode: 'discharge', time: 50 }).states, ['e09_discharging']);
    assert.deepEqual(at9({ mode: 'discharge', time: 300 }).states, ['e09_discharge_power_off', 'e09_discharging']);
    assert.match(caption(LESSON_09, 'e09_charging'), /^Charging: VC climbs toward 5 V while I falls/);
    assert.match(caption(LESSON_09, 'e09_discharging'), /^Discharging: VC falls from 5 V toward 0 V/);
  });

  it('CG-2-022: a GOOD coupling path that is not drawn gets no words; its scope or a fault brings them', () => {
    assert.deepEqual(at9({ power: 'on', time: 100 }).states, ['e09_charge_one_tau']);
    assert.deepEqual(at9({ power: 'on', time: 100, last: 'coupling' }).states, ['e09_charge_one_tau', 'e09_coupling_good']);
    assert.deepEqual(at9({ power: 'on', time: 100, coupling: 'short' }).states, ['e09_charge_one_tau', 'e09_coupling_short']);
  });

  it('EX-C-010 / CG-2-020: VC is written out as the capacitor voltage', () => {
    assert.equal(GUIDE_09.finish.abbreviations.VC, 'capacitor voltage');
    assert.match(LESSON_09.tour.find((t: AnyRec) => t.id === 't_key').says, /VC \(capacitor voltage\)/);
  });

  it('CG-2-021: the KEY names the graph’s dot; it is shown only with the curves', () => {
    assert.equal(LESSON_09.figure.key.at(-1), 'Dot on the graph: the TIME picked, with VC and I beside it');
    assert.match(src(`${EW}benches/lesson09.tsx`), /panelSwatch\('trace_b'\),\n  panelSwatch\('marker_dot'\),\n\];/);
    assert.equal(at9({ power: 'on', time: 100 }).keyHere[M9.KEY_09.dot], true);
    assert.equal(at9({ power: 'on', time: 100, last: 'coupling' }).keyHere[M9.KEY_09.dot], false);
    assert.equal(at9({ part: 'v16_reversed' }).keyHere[M9.KEY_09.dot], false);
  });

  it('CG-2-024: a guide step turns POWER OFF in DISCHARGE, the state that shows the lesson’s point', () => {
    const ids = LESSON_09.walkthrough.map((s: AnyRec) => s.id);
    assert.equal(ids[ids.indexOf('coupling_short') + 1], 'power_off_discharge', 'round 3, CG2-A-05: after the coupling step');
    const s = step(LESSON_09, 'power_off_discharge');
    assert.deepEqual(s.target, { control: 'power', value: 'off' });
    assert.deepEqual(keptRules(GUIDE_09, 'power_off_discharge'), [{ param: 'part', eq: 'v16_right' }, { param: 'mode', eq: 'discharge' }, { param: 'time', eq: 100 }]); // part: R37 sweep, 2026-12-15
    const on = at9({ power: 'on', mode: 'discharge', time: 100 });
    const o = at9({ power: 'off', mode: 'discharge', time: 100 });
    assert.equal(cell(on, 'VC').v, '1.839 V', 'the reference: POWER ON');
    assert.equal(cell(o, 'VC').v, '1.839 V', 'POWER OFF changes nothing');
    assert.deepEqual(o.states, ['e09_discharge_power_off', 'e09_discharge_one_tau']);
    assert.ok(LESSON_09.interaction.states.find((x: AnyRec) => x.id === 'e09_discharge_power_off').alert);
    assert.match(s.notice, /^VC still reads 1\.839 V at 100 ms: in DISCHARGE the supply is not in the loop, so turning the power off does not empty the capacitor\./);
    assert.match(s.why, /a job for a qualified technician\.$/);
    assert.doesNotMatch(JSON.stringify(LESSON_09), /\b(short|bleed|drain) (it|the capacitor) (with|through)|screwdriver|bleeder/i, 'no discharge procedure');
    assert.deepEqual(LESSON_09.task.find((t: AnyRec) => t.id === 'e09_t2').proof, ['e09_discharge_power_off', 'e09_discharge_one_tau']);
    assert.equal(LESSON_09.walkthrough.at(-1).id, 'power_off_discharge', 'round 3, CG2-A-05: the last step, so no later step needs POWER ON');
  });

  it('CG-2-025: the KEY and the coupling NOTICE say where each channel’s 0 V sits', () => {
    assert.equal(M9.COUPLING_SCOPE_09.outZeroDiv, -2.5);
    assert.equal(M9.COUPLING_SCOPE_09.inZeroDiv, 0);
    assert.match(LESSON_09.figure.key[10], /^CH2 on the small scope: the next stage’s input; its 0 V is the flag marked 2, 2\.5 divisions below the center line$/);
    assert.match(LESSON_09.figure.key[9], /its 0 V is the flag marked 1, on the center line$/);
    assert.match(step(LESSON_09, 'coupling_short').notice, /rides 2\.5 divisions above its own 0 V flag \(marked 2\)/);
  });

  it('CG-2-026: the COUPLING CAP lock does not call every change a repair', () => {
    const c = caption(LESSON_09, 'e09_refused_repair_on');
    assert.equal(c, 'The bench refuses: once a fault is in, COUPLING CAP changes only with POWER OFF. Tap POWER and pick OFF first.');
    const cpl = M9.CONTROLS_09.find((k: AnyRec) => k.id === 'coupling');
    assert.equal(cpl.lockedWhen({ ...M9.START_09, power: 'on', coupling: 'short' }), c);
  });

  it('CG-2-027: τ = R × C shows its units', () => {
    assert.match(LESSON_09.points[1], /10 kΩ × 10 µF = 100 ms \(10,000 Ω × 0\.00001 F = 0\.1 s\)/);
  });

  it('CG-2-028: reactance and impedance carry different definitions', () => {
    assert.match(LESSON_09.points[2], /Reactance is the opposition a capacitor or a coil gives to alternating current, and it changes with frequency/);
    assert.match(LESSON_09.points[2], /Impedance, from Lesson 8, is the total: resistance and reactance together\./);
    assert.doesNotMatch(LESSON_09.points[2], /reactance \(its opposition to a changing signal\)/);
  });
});

describe('Lesson 10 (FX3)', () => {
  it('EX-C-011 (HIGH): on STEADY DC, PRI shows no 1 V beside SEC 0 V; the caption gives the steady CURRENT as the reason', () => {
    const o = at10({ power: 'on', part: 'transformer', source: 'dc' });
    const pri = cell(o, 'PRI');
    assert.deepEqual([pri.v, pri.sub, cell(o, 'SEC').v], [NO_READING, NO_READING, '0 V']);
    assert.equal(pri.tint, M10.LIMIT_TINT_10);
    assert.match(pri.vA11y, /current limit is holding the primary current/);
    assert.equal(o.scene.transformer.pri.voltsLabel, NO_READING);
    assert.equal(o.scene.source.limiting, true, 'the CURRENT LIMIT tag is drawn');
    const c = caption(LESSON_10, 'e10_transformer_dc');
    assert.match(c, /once the current stops changing, the field in the core stops changing and passes nothing/);
    assert.match(c, /This ideal bench leaves that resistance out, so PRI shows no reading\.$/);
    assert.doesNotMatch(c, /a voltage that does not change passes nothing/);
    assert.match(step(LESSON_10, 'source_dc').notice, /PRI shows no reading/);
    assert.match(o.summary, /this ideal bench shows no reading for PRI\./);
    // AC still holds the turns rule
    const ac = at10({ power: 'on', part: 'transformer' });
    assert.deepEqual([cell(ac, 'PRI').v, cell(ac, 'SEC').v], ['1 V', '500 mV']);
  });

  it('EX-C-012: point 5 says what a DI’s transformer does at a real bench', () => {
    assert.match(LESSON_10.points[4], /Isolating it can also break a ground path \(a path through the shared 0 V wiring\) that carries hum\. Isolating the signal path does not make the equipment electrically safe\./);
    assert.match(LESSON_10.points[4], /its turns ratio also makes an instrument’s high output impedance look low to the mixer/);
  });

  it('CG-2-028: reactance is worded as the AC opposition of a coil or a capacitor, apart from impedance', () => {
    assert.match(LESSON_10.points[1], /That push-back is the inductor’s reactance: the opposition a coil or a capacitor gives to alternating current \(AC\), which changes with frequency/);
    assert.doesNotMatch(LESSON_10.points[1], /That opposition to alternating current \(AC\), the inductor’s reactance/);
  });

  it('CG-2-029: the 1 V source is named RMS; the KEY ties the trace’s 707.1 mV peak to SEC’s 500 mV', () => {
    assert.match(LESSON_10.model, /fed by a 1 V RMS source with a current limit/);
    assert.match(LESSON_10.figure.caption, /^A 1 V RMS \(root mean square, the signal’s effective level\) source/);
    assert.equal(LESSON_10.figure.key[8], 'Trace on the scope: the secondary voltage over time; SEC reads it as RMS, so on AC its 707.1 mV peak reads 500 mV');
    const o = at10({ power: 'on', part: 'transformer' });
    const peak = Math.max(...o.scene.panels[1].scope.traces[0].samples);
    assert.ok(Math.abs(peak - 0.7071) < 0.001, `peak ${peak}`);
    assert.equal(cell(o, 'SEC').v, '500 mV');
    assert.match(LESSON_10.tour[0].says, /^A 1 V RMS \(one volt, root mean square\)/);
  });

  it('CG-2-020: RL is written out as the load resistance', () => {
    assert.equal(GUIDE_10.finish.abbreviations.RL, 'load resistance');
  });

  it('CG-2-030: the 100 Hz step names the 1 kHz numbers it compares with', () => {
    assert.match(step(LESSON_10, 'freq_100').notice, /^REACTANCE falls from 62\.83 Ω at 1 kHz to 6\.283 Ω, and I rises from 15\.92 mA to 159\.2 mA\./);
    const k1 = at10({ power: 'on' });
    assert.deepEqual([cell(k1, 'REACTANCE').v, cell(k1, 'I').v], ['62.83 Ω', '15.92 mA']);
  });

  it('CG-2-031: Z IN is built from the two readouts with Ohm’s law', () => {
    assert.match(step(LESSON_10, 'power_on_transformer').why, /Z IN is PRI’s voltage over its current: 1 V ÷ 416\.7 µA = 2\.4 kΩ\./);
    const o = at10({ power: 'on', part: 'transformer' });
    assert.deepEqual([cell(o, 'PRI').v, cell(o, 'PRI').sub, cell(o, 'Z IN').v], ['1 V', '416.7 µA', '2.4 kΩ']);
  });
});

describe('ROUND 3 (FX3): the second review (EX2-A, CG2-A) and the on-screen walk (WK-B)', () => {
  it('EX2-A-003: the taper graph names the share of the RESISTANCE below the wiper (the dot at LOG 50 % is 0.1)', () => {
    const o = at8({ taper: 'log', wiper: 50 });
    const g = o.scene.panels.find((p: AnyRec) => p.art === 'graph').graph;
    assert.equal(g.y.label, 'RESISTANCE BELOW WIPER');
    assert.ok(Math.abs(g.marker.y - 0.1) < 1e-9, 'half the length, a tenth of the resistance');
    assert.match(LESSON_08.figure.caption, /: how much of the 10 kΩ track’s resistance sits below the wiper/); // round 5 wording
    assert.doesNotMatch(LESSON_08.figure.caption, /the share of the track that sits/);
  });

  it('WK-B-8-01: the dirty-spot bands are drawn again, evenly shaded with both edges lined', () => {
    const g = at8({ fault: 'dirty_wiper' }).scene.panels.find((p: AnyRec) => p.art === 'graph').graph;
    assert.equal(g.bands.length > 0, true);
    assert.equal(g.bandEdges, true);
    assert.equal(at8({}).scene.panels.find((p: AnyRec) => p.art === 'graph').graph.bandEdges, undefined, 'no bands, no overlay');
    const tsx = src(`${EW}benches/lesson08.tsx`);
    assert.match(tsx, /const BAND_FILL = 'rgba\(111,168,255,0\.12\)';\nconst BAND_EDGE = 'rgba\(111,168,255,0\.5\)';/);
    assert.match(tsx, /if \(!g\.bandEdges \|\| !g\.bands\?\.length\) return panel;/);
    assert.match(tsx, /<Line p1=\{vec\(b\.x0, p\.y\)\}[^\n]*\n\s*<Line p1=\{vec\(b\.x1, p\.y\)\}/);
  });

  it('WK-B-8-03: with LOAD OPEN the DIRECT step does not name a load that is not drawn', () => {
    assert.match(step(LESSON_08, 'view_direct').notice, /^The potentiometer is out of the drawing: the source connects straight to OUT\. SOURCE LOW/);
    assert.equal(at8({ view: 'direct' }).scene.load.open, true);
  });

  it('WK-B-8-04: the bridging step says what impedance is, on the card', () => {
    assert.match(step(LESSON_08, 'load_100k').why, /their input impedance \(the opposition to an alternating signal, in ohms\) is many times/);
  });

  it('CG2-A-27: the intro explains a patch cable and points back to benches the learner has used; the tour names the dot and the gain', () => {
    const intro = LESSON_08.interaction.intro;
    assert.match(intro, /a patch cable \(a short cable that joins two pieces of equipment\)/);
    assert.match(intro, /On a bench with POWER, as in Lessons 2 to 5, parts change only with POWER OFF\./);
    assert.match(LESSON_08.tour.find((t: AnyRec) => t.id === 't_key').says, /the two taper curves and the dot on the graph\.$/);
  });

  it('CG2-A-05: the POWER OFF step is last, so the coupling step starts from POWER ON with no "First" tap', () => {
    const ids = LESSON_09.walkthrough.map((s: AnyRec) => s.id);
    assert.deepEqual(ids.slice(-3), ['discharge_one_tau', 'coupling_short', 'power_off_discharge']);
    assert.deepEqual(keptRules(GUIDE_09, 'coupling_short'), [{ param: 'part', eq: 'v16_right' }, { param: 'power', eq: 'on' }]); // part first: bug hunt 2, 2026-12-16
    const src9 = src(`${EW}data/lesson09.ts`);
    assert.match(src9, /KEEP for coupling_short: part=v16_right, power=on\n \* KEEP for power_off_discharge: part=v16_right, mode=discharge, time=100\n/);
    // the bench as the guide leaves it: SHORT after discharge_one_tau, then POWER OFF; the scope stays (POWER keeps
    // the view) and goes flat; VC is unchanged
    const shortOn = at9({ power: 'on', mode: 'discharge', time: 100, coupling: 'short', last: 'coupling' });
    assert.deepEqual(shortOn.states, ['e09_discharge_one_tau', 'e09_coupling_short']);
    const v = M9.settle09({ ...M9.START_09, mode: 'discharge', time: 100, coupling: 'short', last: 'coupling', power: 'off' }, 'power');
    const off = M9.model09(v);
    assert.deepEqual(off.states, ['e09_discharge_power_off', 'e09_discharge_one_tau']);
    assert.equal(cell(off, 'VC').v, '1.839 V');
    const sc = off.scene.panels.find((p: AnyRec) => p.art === 'scope');
    assert.ok(sc, 'the small scope stays');
    for (const t of sc.scope.traces) assert.ok(t.samples.every((x: number) => x === 0), `${t.label} is flat`);
    assert.equal(step(LESSON_09, 'power_off_discharge').notice, 'VC still reads 1.839 V at 100 ms: in DISCHARGE the supply is not in the loop, so turning the power off does not empty the capacitor. The small scope goes flat: the signal path has no power.');
  });

  it('CG2-A-28: the charging caption says zero, not a bare 0; the coupling NOTICE compares with the DC readout the learner saw', () => {
    assert.match(caption(LESSON_09, 'e09_charging'), /while I falls toward zero,/);
    assert.match(caption(LESSON_09, 'e09_charging'), /closes nearly two thirds of the gap that is left\.$/);
    assert.match(step(LESSON_09, 'coupling_short').notice, /With COUPLING CAP GOOD, DC read 0 V\.$/);
    assert.equal(cell(at9({ power: 'on', mode: 'discharge', time: 100 }), 'DC').v, '0 V');
  });

  it('EX2-A-004: STEADY DC says what a real meter would read on PRI and names the gap as this bench’s', () => {
    const c = caption(LESSON_10, 'e10_transformer_dc');
    assert.match(c, /The source cannot keep 1 V across the winding: a real meter there would read close to 0 V, set by the winding’s small resistance\. This ideal bench leaves that resistance out, so PRI shows no reading\.$/);
    assert.match(LESSON_10.model, /no winding resistance/);
    assert.match(GUIDE_10.screen.changes[2], /The source’s current limit holds the primary current, and this ideal bench shows no reading for PRI\.$/);
    assert.match(at10({ power: 'on', part: 'transformer', source: 'dc' }).summary, /The current limit is holding the primary current; this ideal bench shows no reading for PRI\./);
  });

  it('CG2-A-04: the isolation point gives the safety line its own subject', () => {
    assert.match(LESSON_10.points[4], /That isolates the signal path\. Isolating it can also break a ground path/);
    assert.doesNotMatch(LESSON_10.points[4], /; it is not a statement/);
  });

  it('CG2-A-03 / CG2-A-09 / CG2-A-29: the quick-check choices carry no padding and do not echo the KEY IDEAS', () => {
    const q3 = LESSON_10.checks.find((q: AnyRec) => q.id === 'e10_q3');
    const t = (id: string) => q3.choices.find((c: AnyRec) => c.id === id).text;
    assert.equal(t('a_isolated'), 'Only the signal path is isolated; each piece of equipment keeps its shock hazards.');
    assert.equal(t('b_shock'), 'Both pieces of equipment are now protected against electric shock by the transformer.');
    assert.equal(t('c_no_hum'), 'Hum and noise from the first piece of equipment can no longer reach the second.');
    assert.equal(q3.correctId, 'a_isolated');
    const q2 = LESSON_10.checks.find((q: AnyRec) => q.id === 'e10_q2');
    assert.equal(q2.choices.find((c: AnyRec) => c.id === 'b_1200').text, '1.2 kΩ: the 2 to 1 ratio makes the load look twice as large.');
    assert.doesNotMatch(JSON.stringify(LESSON_10.checks), /by it\.|at all\.|scales once/);
  });
});

describe('round 5 (FX3): the third on-screen walk (WK3-B)', () => {
  it('WK3-B-8-01: every y tick on the taper graph carries its unit, ohms of the 10 kΩ track; the caption agrees', () => {
    for (const v of [{}, { fault: 'dirty_wiper', wiper: 50 }, { taper: 'log', wiper: 47, fault: 'dirty_wiper' }] as V[]) {
      const g = at8(v).scene.panels.find((p: AnyRec) => p.art === 'graph').graph;
      assert.equal(g.y.label, 'RESISTANCE BELOW WIPER');
      assert.deepEqual(g.y.ticks.map((t: number) => g.y.format(t)), ['0 Ω', '2.5 kΩ', '5 kΩ', '7.5 kΩ', '10 kΩ']);
    }
    // the dot stays a share: LOG 50 % is a tenth of the track, 1 kΩ, at the "1 kΩ" height between 0 Ω and 2.5 kΩ
    const o = at8({ taper: 'log', wiper: 50 });
    const g = o.scene.panels.find((p: AnyRec) => p.art === 'graph').graph;
    assert.ok(Math.abs(g.marker.y - 0.1) < 1e-9);
    assert.equal(o.scene.pot.lowerLabel, g.y.format(g.marker.y), 'the drawing’s lower leg equals the dot’s height in ohms');
    assert.match(LESSON_08.figure.caption, /how much of the 10 kΩ track’s resistance sits below the wiper at each WIPER setting, from 0 Ω to 10 kΩ\.$/);
    assert.match(src(`${EW}benches/lesson08Model.ts`), /'RESISTANCE BELOW WIPER', \(v\) => ohms\(v \* POT_OHMS_08\)\)/);
  });
});

describe('LEAD-LEN (FX3): the right answer is the single longest choice in at most one quick check per lesson', () => {
  for (const L of [LESSON_08, LESSON_09, LESSON_10]) {
    it(`Lesson ${L.num}`, () => {
      let longest = 0;
      for (const q of L.checks) {
        const lens = q.choices.map((c: AnyRec) => c.text.length);
        const max = Math.max(...lens);
        const right = q.choices.find((c: AnyRec) => c.id === q.correctId).text.length;
        if (right === max && lens.filter((n: number) => n === max).length === 1) longest++;
      }
      assert.ok(longest <= 1, `right answer longest in ${longest} checks`);
    });
  }
});
