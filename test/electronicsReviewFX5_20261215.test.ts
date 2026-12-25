/**
 * Electronics Workbench Lab: review fixes FX5 (2026-12-15), Lessons 13, 14 and 15.
 * Pins each finding fixed from the expert review (EWREV_EX-D: EX-D-004 to EX-D-013) and the learning-design
 * review (EWREV_CG-3: CG-3-016 Lesson 13 part, CG-3-017 to CG-3-038, Lessons 13 to 15 parts).
 *
 *   • every KEY mark the review asked for is drawn exactly when its line is lit (glow, arrow, volts tag, frame,
 *     scope flags), so a key line never names something that is not on the screen;
 *   • Lesson 13 draws what drives the base (BASE DRIVE) and V RC beside VC, and shows a small base current
 *     setting a 100 times larger collector current (IB, IB SWING; a guide step reaches it);
 *   • Lesson 14 SINGLE SUPPLY tells one story: no REF on the 2.5 V point, MID 2.5 V with C and RB, the scope's
 *     center line named MID, every voltage read from the 0 V rail; a guide step reaches it;
 *   • Lesson 15 uses Lesson 6's meaning of RMS, gives real mic and line levels, says the interference is
 *     simplified and that a pickup needs no power, and a guide step reaches SOURCES DIFFERENT;
 *   • the wording fixes, line by line.
 * wording updated 2026-12-24, text audit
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
const { LESSON_13 } = await import(`${EW}data/lesson13.ts`);
const { LESSON_14 } = await import(`${EW}data/lesson14.ts`);
const { LESSON_15 } = await import(`${EW}data/lesson15.ts`);
const { LESSON_06 } = await import(`${EW}data/lesson06.ts`);
const M13 = await import(`${EW}benches/lesson13Model.ts`);
const M14 = await import(`${EW}benches/lesson14Model.ts`);
const M15 = await import(`${EW}benches/lesson15Model.ts`);
const { GUIDE_13 } = await import(`${EW}pages/guides/guide13.ts`);
const { GUIDE_14 } = await import(`${EW}pages/guides/guide14.ts`);
const { GUIDE_15 } = await import(`${EW}pages/guides/guide15.ts`);
const { CE_CURRENT_GAIN } = await import(`${EW}engine/transistor.ts`);

type AnyRec = Record<string, any>;
type Values = Record<string, string>;

const SRC = fileURLToPath(new URL(EW, import.meta.url));
const read = (p: string) => readFileSync(`${SRC}${p}`, 'utf8').replace(/\r\n/g, '\n');

function combos(controls: readonly AnyRec[]): Values[] {
  let out: Values[] = [{}];
  for (const c of controls) out = out.flatMap((v) => c.options.map((o: AnyRec) => ({ ...v, [c.id]: o.id })));
  return out;
}
const all = (M: AnyRec, n: string) => combos(M[`CONTROLS_${n}`]).map((v) => ({ v, m: M[`model${n}`]({ ...M[`START_${n}`], ...v }) }));
const keyAt = (lesson: AnyRec, re: RegExp) => {
  const i = lesson.figure.key.findIndex((k: string) => re.test(k));
  assert.ok(i >= 0, `no KEY line ${re}`);
  return i;
};
const live = (sheet: AnyRec) => sheet.wires.some((w: AnyRec) => w.look === 'live');
const walk = (lesson: AnyRec, id: string) => {
  const s = lesson.walkthrough.find((x: AnyRec) => x.id === id);
  assert.ok(s, `no step ${id}`);
  return s;
};
const cells = (n: string) => {
  const src = read(`benches/lesson${n}.tsx`);
  const body = src.slice(src.indexOf(`const KEY_CELLS_${n}`), src.indexOf('];', src.indexOf(`const KEY_CELLS_${n}`)));
  return [...body.matchAll(/(keySwatch|panelSwatch)\([^)]*\)/g)].map((m) => m[0]);
};

describe('FX5: Lesson 13', () => {
  it('EX-D-004 / CG-3-019: the AMPLIFIER drawing wires BASE DRIVE to the base, and the KEY and tour say what it is', () => {
    const sh = M13.model13({ ...M13.START_13 }).scene.sheet;
    const base = sh.parts.find((p: AnyRec) => p.id === 'base');
    assert.deepEqual([base.kind, base.name], ['terminal', 'BASE DRIVE']);
    const w = sh.wires.find((x: AnyRec) => x.id === 'w_b');
    assert.deepEqual(w.pts, [{ x: 1, y: 6 }, { x: 4, y: 6 }], 'BASE DRIVE reaches the NPN base pin (5 − 1, 6)');
    const i = keyAt(LESSON_13, /^BASE DRIVE:/);
    assert.equal(cells('13')[i], "keySwatch('terminal')");
    assert.match(LESSON_13.figure.caption, /base wired to BASE DRIVE/);
    assert.match(LESSON_13.tour.find((t: AnyRec) => t.id === 't_bias').says, /BASE DRIVE/);
  });

  it('EX-D-005 / CG-3-022: V RC is drawn beside VC; VC + V RC = 5 V at every instant with the power on', () => {
    for (const { v, m } of all(M13, '13')) {
      if (m.scene.view !== 'amplifier' || !m.scene.powered) continue;
      const [vc, vrc] = m.scene.graph.curves;
      assert.equal(vrc.label, 'V RC');
      vc.points.forEach((p: AnyRec, k: number) => assert.ok(Math.abs(p.y + vrc.points[k].y - 5) < 1e-9, JSON.stringify(v)));
    }
    assert.match(walk(LESSON_13, 'signal_large').why, /V RC \(the current × 1 kΩ\) peaks just where VC dips/);
    assert.ok(LESSON_13.figure.key.some((k: string) => /^V RC trace:/.test(k)));
  });

  it('CG-3-018: a small base current sets a 100 times larger collector current, shown and walked', () => {
    assert.equal(CE_CURRENT_GAIN, 100);
    const bez = (v: Values) => Object.fromEntries(M13.model13({ ...M13.START_13, power: 'on', ...v }).bezel.map((b: AnyRec) => [b.k, b.v]));
    assert.equal(bez({ current: '2_5_ma' }).IB, '25 µA');
    assert.equal(bez({ current: '2_5_ma', signal: 'small' })['IB SWING'], '10 µA');
    const st = walk(LESSON_13, 'signal_small');
    assert.deepEqual(st.target, { control: 'signal', value: 'small' });
    assert.match(st.notice, /IB SWING reads 10 µA/);
    assert.match(st.why, /100 times larger/);
    const ids = LESSON_13.walkthrough.map((s: AnyRec) => s.id);
    assert.equal(ids.indexOf('signal_small'), ids.indexOf('set_bias_middle') + 1);
    assert.ok(GUIDE_13.finish.steps.signal_small && GUIDE_13.map.taps.signal_small);
    assert.match(LESSON_13.model, /collector current ÷ 100: this model assumes a current gain of 100 \(the collector current is 100 times the base current\)/);
  });

  it('CG-3-021: the current arrow and the glowing wire have KEY lines, lit exactly when drawn', () => {
    const arrow = keyAt(LESSON_13, /^Arrow on a wire:/);
    const glow = keyAt(LESSON_13, /^Glowing wire:/);
    assert.equal(cells('13')[arrow], "keySwatch('current_arrow')");
    assert.equal(cells('13')[glow], "keySwatch('wire_live')");
    for (const { v, m } of all(M13, '13')) {
      assert.equal(m.keyHere.length, LESSON_13.figure.key.length);
      assert.equal(m.keyHere[arrow], (m.scene.sheet.arrows ?? []).length > 0, `arrow ${JSON.stringify(v)}`);
      assert.equal(m.keyHere[glow], live(m.scene.sheet), `glow ${JSON.stringify(v)}`);
    }
  });

  it('CG-3-016, CG-3-017, CG-3-018, CG-3-020, CG-3-023: the wording', () => {
    assert.match(LESSON_13.points[2], /which is called cutoff \(for a transistor the word means fully off; it is not a filter’s cutoff frequency\)/);
    assert.match(LESSON_13.points[3], /bias point, also called the operating point/);
    assert.match(LESSON_13.points[3], /room \(headroom\)/);
    assert.match(LESSON_13.points[4], /for a MOSFET, saturation is the region where it amplifies, and fully on is called the linear region\./);
    assert.match(walk(LESSON_13, 'set_bias_middle').why, /a small change in the base current makes a much larger change in the collector current/);
    assert.match(LESSON_13.tour.find((t: AnyRec) => t.id === 't_readouts').says, /^IC is the collector current in mA \(milliamps\), IB the base current/);
    assert.equal(GUIDE_13.finish.abbreviations.mA, 'milliamps');
  });
});

describe('FX5: Lesson 14', () => {
  const single = (v: Values = {}) => M14.model14({ ...M14.START_14, circuit: 'single_supply', ...v });

  it('EX-D-006 / CG-3-025: SINGLE SUPPLY draws MID 2.5 V with C and RB and no REF; the scope names MID', () => {
    const sh = single({ power: 'on' }).scene.sheet;
    const kinds = Object.fromEntries(sh.parts.map((p: AnyRec) => [p.id, [p.kind, p.name ?? null]]));
    assert.deepEqual(kinds.mid, ['terminal', 'MID 2.5 V']);
    assert.deepEqual(kinds.c, ['capacitor', 'C']);
    assert.deepEqual(kinds.rb, ['resistor', 'RB']);
    assert.equal(sh.parts.some((p: AnyRec) => p.kind === 'reference'), false, 'no REF on the 2.5 V point');
    assert.equal(single({ power: 'on' }).scene.scopePanel.caption, 'Center line: MID 2.5 V');
    for (const c of ['non_inverting', 'inverting']) {
      const s = M14.model14({ ...M14.START_14, circuit: c }).scene.sheet;
      assert.ok(s.parts.some((p: AnyRec) => p.kind === 'reference'), `${c} keeps REF`);
    }
    assert.match(LESSON_14.figure.key[keyAt(LESSON_14, /^REF:/)], /0 V, that every voltage is measured from/);
    assert.match(LESSON_14.interaction.states.find((s: AnyRec) => s.id === 'e14_single').caption, /measured from the 0 V end of the rail/);
    assert.match(LESSON_14.points[4], /not ground \(the 0 V end of the supply\)/);
  });

  it('CG-3-024: the guide takes the learner to SINGLE SUPPLY and powers it on', () => {
    const ids = LESSON_14.walkthrough.map((s: AnyRec) => s.id);
    assert.deepEqual(ids.slice(-5), ['power_off_repair', 'feedback_connected', 'input_500', 'circuit_single', 'power_on_single']);
    assert.deepEqual(walk(LESSON_14, 'circuit_single').target, { control: 'circuit', value: 'single_supply' });
    assert.match(walk(LESSON_14, 'power_on_single').notice, /from 1 V to 4 V/);
    for (const id of ids.slice(-5)) assert.ok(GUIDE_14.finish.steps[id] && GUIDE_14.map.taps[id], id);
  });

  it('EX-D-008 / CG-3-021 / CG-3-026: ASKS, the scope flags, the glow and the refusal graph have KEY lines, lit exactly when drawn', () => {
    const asks = keyAt(LESSON_14, /^CH2 ASKS, dashed:/);
    const flags = keyAt(LESSON_14, /^Numbered flags:/);
    const glow = keyAt(LESSON_14, /^Glowing wire:/);
    const mid = keyAt(LESSON_14, /^MID 2\.5 V/);
    const ref = keyAt(LESSON_14, /^REF:/);
    assert.match(LESSON_14.figure.key[asks], /no probe can measure it/);
    assert.match(LESSON_14.figure.key[keyAt(LESSON_14, /^Dashed curve/)], /the solid curve is INPUT 500 mV, and the straight lines are the 0 V and 5 V rails/i);
    assert.equal(cells('14')[flags], "panelSwatch('zero_marker')");
    for (const { v, m } of all(M14, '14')) {
      const sc = m.scene;
      assert.equal(m.keyHere.length, LESSON_14.figure.key.length);
      assert.equal(m.keyHere[glow], live(sc.sheet), `glow ${JSON.stringify(v)}`);
      assert.equal(m.keyHere[flags], !!sc.scopePanel, `flags ${JSON.stringify(v)}`);
      assert.equal(m.keyHere[asks], !!sc.scopePanel?.traces.some((t: AnyRec) => t.id === 'asks'), `asks ${JSON.stringify(v)}`);
      assert.equal(m.keyHere[mid], sc.sheet.parts.some((p: AnyRec) => p.id === 'mid'), `mid ${JSON.stringify(v)}`);
      assert.equal(m.keyHere[ref], sc.sheet.parts.some((p: AnyRec) => p.kind === 'reference'), `ref ${JSON.stringify(v)}`);
    }
  });

  it('EX-D-007, CG-3-023, CG-3-027, CG-3-029: the wording', () => {
    const power = LESSON_14.interaction.controls.find((c: AnyRec) => c.id === 'power');
    assert.match(power.note, /and the signal generator’s output\.$/);
    assert.match(LESSON_14.interaction.states.find((s: AnyRec) => s.id === 'e14_off').caption, /^The supply and the signal generator are off\./);
    assert.match(LESSON_14.points[3], /The output can never go past its limits\. The room between the signal’s peaks and those limits is called headroom\./);
    assert.match(LESSON_14.tour.find((t: AnyRec) => t.id === 't_readouts').says, /IN PK, ASKS PK and OUT PK show each peak \(PK\)\./);
    assert.doesNotMatch(LESSON_14.checks[0].prompt, /±4 V/);
    assert.match(LESSON_14.checks[0].prompt, /on this bench’s ±5 V rails/);
  });
});

describe('FX5: Lesson 15', () => {
  it('EX-D-009 / CG-3-032 / EX-D-013 / CG-3-034: RMS as Lesson 6 means it; real mic and line levels', () => {
    assert.match(LESSON_06.points[0], /RMS \(root mean square\) is the steady direct current \(DC\) voltage that would heat a resistor just as much/);
    assert.match(LESSON_15.points[0], /RMS \(root mean square: the steady DC voltage that would heat a resistor just as much\)/);
    assert.match(LESSON_15.points[0], /a few millivolts\. A line output, which sends the signal from one piece of gear to the next, gives a much larger one, about 0\.3 V to 1\.2 V RMS/);
    assert.match(LESSON_15.points[0], /blocks steady direct current, DC/);
    assert.doesNotMatch(JSON.stringify(LESSON_15), /average level a meter reads/);
  });

  it('EX-D-010 / EX-D-011: the interference is said to be simplified; a pickup needs no power', () => {
    assert.match(LESSON_15.model, /The interference here is a steady \+200 mV on both wires; real interference such as hum/);
    // Round 3 (EX2-B-08, WK-C-15-01): a PASSIVE pickup, and it is the bench's readouts that are off.
    const passive = /A passive pickup \(one with no battery\) needs no power and still makes its signal; only the buffer needs the supply\./;
    assert.match(LESSON_15.interaction.states.find((s: AnyRec) => s.id === 'e15_off').caption, passive);
    assert.match(LESSON_15.interaction.states.find((s: AnyRec) => s.id === 'e15_off').caption, /the bench’s readouts are off and show no reading/);
    assert.match(walk(LESSON_15, 'power_off').notice, passive);
    assert.match(walk(LESSON_15, 'power_off').notice, /^The bench’s readouts are off and show no reading\./);
    assert.doesNotMatch(JSON.stringify(LESSON_15), /A real pickup needs no power/);
  });

  it('CG-3-031: the guide reaches SOURCES DIFFERENT right after PHASE 180°', () => {
    const ids = LESSON_15.walkthrough.map((s: AnyRec) => s.id);
    assert.equal(ids.indexOf('sources_different'), ids.indexOf('phase_180') + 1);
    const m = M15.model15({ ...M15.START_15, phase: '180_deg', sources: 'different' });
    assert.deepEqual(m.states, ['e15_sum_different']);
    const bez = Object.fromEntries(m.bezel.map((b: AnyRec) => [b.k, b.v]));
    assert.deepEqual([bez['OUT RMS'], bez['IN STEP']], ['100 mV', '141.4 mV']);
    assert.match(walk(LESSON_15, 'sources_different').notice, /OUT RMS reads 100 mV\. IN STEP reads 141\.4 mV/);
  });

  it('EX-D-012 / CG-3-021 / CG-3-030: glow, volts tags, scope traces and flags, PICKUP frame and OUT have KEY lines, lit exactly when drawn', () => {
    const glow = keyAt(LESSON_15, /^Glowing wire:/);
    const volts = keyAt(LESSON_15, /^Voltage beside a wire/);
    const ch = keyAt(LESSON_15, /^CH1, CH2, CH3:/);
    const flags = keyAt(LESSON_15, /^Numbered flags:/);
    const frame = keyAt(LESSON_15, /^PICKUP \(dashed frame\)/);
    const out = keyAt(LESSON_15, /^OUT: /);
    assert.match(LESSON_15.figure.key[volts], /a peak value unless it says RMS/);
    const c = cells('15');
    assert.deepEqual([c[glow], c[volts], c[ch], c[flags], c[frame], c[out]], ["keySwatch('wire_live')", "keySwatch('tag_volts')", "panelSwatch('trace_a')", "panelSwatch('zero_marker')", "keySwatch('frame')", "keySwatch('terminal')"]);
    for (const { v, m } of all(M15, '15')) {
      const sc = m.scene;
      const tag = JSON.stringify(v);
      assert.equal(m.keyHere.length, LESSON_15.figure.key.length);
      assert.equal(m.keyHere[glow], live(sc.sheet), `glow ${tag}`);
      assert.equal(m.keyHere[volts], (sc.sheet.tags ?? []).some((t: AnyRec) => t.kind === 'volts'), `volts ${tag}`);
      assert.equal(m.keyHere[ch], !!sc.scopePanel, `traces ${tag}`);
      assert.equal(m.keyHere[flags], !!sc.scopePanel, `flags ${tag}`);
      assert.equal(m.keyHere[frame], (sc.sheet.frames ?? []).length > 0, `frame ${tag}`);
      assert.equal(m.keyHere[out], sc.sheet.parts.some((p: AnyRec) => p.id === 'out'), `out ${tag}`);
    }
    assert.match(LESSON_15.figure.caption, /a scope under the circuit shows the two inputs and the output over time/);
  });

  it('CG-3-033, CG-3-035, CG-3-036, CG-3-037, CG-3-038: the wording', () => {
    assert.match(LESSON_15.points[1], /for a sine, the same as shifting it half a cycle, 180°/);
    assert.match(LESSON_15.points[4], /phantom power \(the DC that powers some microphones over the same two signal wires\)/);
    assert.match(LESSON_15.points[5], /are grouped into classes \(A, B, AB and D\) by how their output stages use their transistors/);
    assert.match(LESSON_15.points[5], /an op-amp with its output wired straight back to its − input/);
    assert.match(LESSON_15.figure.key[keyAt(LESSON_15, /^HOT, COLD:/)], /\(pins 2 and 3 of an XLR cable\)/);
    assert.match(walk(LESSON_15, 'view_loading').notice, /LEVEL reads −6\.02 dB/);
    assert.match(LESSON_15.purpose, /in step \(rising and falling together\)/);
  });
});

describe('FX5 round 3 (EWREV2_EX2-B, EWREV2_CG2-B, EWWALK_WK-C)', () => {
  it('EX2-B-05: IB never prints a swing below 0 µA; at CURRENT 0 mA with a signal the cell reads IB PEAK', () => {
    for (const { v, m } of all(M13, '13')) {
      if (m.scene.view !== 'amplifier' || !m.scene.powered || v.signal === 'off') continue;
      const keys = m.bezel.map((b: AnyRec) => b.k);
      if (v.current === '0_ma') {
        assert.ok(keys.includes('IB PEAK') && !keys.includes('IB SWING'), JSON.stringify(v));
        assert.match(m.summary, /never falls below 0/);
      } else assert.ok(keys.includes('IB SWING') && !keys.includes('IB PEAK'), JSON.stringify(v));
    }
    const pk = (signal: string) => M13.model13({ ...M13.START_13, power: 'on', signal }).bezel.find((b: AnyRec) => b.k === 'IB PEAK').v;
    assert.deepEqual([pk('small'), pk('large')], ['10 µA', '20 µA']);
    assert.match(LESSON_13.interaction.states.find((s: AnyRec) => s.id === 'e13_clip_top').caption, /The base current cannot fall below zero either, so IB PEAK shows only how far it rises\./);
  });

  it('EX2-B-06: the base wire glows whenever the collector current (and so IB) flows', () => {
    for (const { v, m } of all(M13, '13')) {
      if (m.scene.view !== 'amplifier') continue;
      const wb = m.scene.sheet.wires.find((w: AnyRec) => w.id === 'w_b');
      const ic = m.bezel.find((b: AnyRec) => b.k === 'IB');
      if (ic) assert.equal(wb.look === 'live', ic.v !== '0 mA', JSON.stringify(v));
    }
  });

  it('EX2-B-10 / CG2-B-09: the KEY and the MODEL say the 100 is an assumed current gain, and what that means', () => {
    assert.match(LESSON_13.figure.key[keyAt(LESSON_13, /^BASE DRIVE:/)], /÷ 100: an assumed current gain of 100 \(the collector current is 100 times the base current\)$/);
  });

  it('CG2-B-07: signal_small names HIGH and LOW, and says voltage or current every time', () => {
    const s = walk(LESSON_13, 'signal_small');
    assert.match(s.notice, /Yet HIGH reads 3\.5 V and LOW 1\.5 V: the collector voltage swings 1 V each side of 2\.5 V\.$/);
    assert.match(s.why, /a 10 µA change in the base current makes a 1 mA change in the collector current/);
    assert.ok(s.notice.length <= 200 && s.why.length <= 240);
  });

  it('CG2-B-08: the tour names RC where the resistor first appears', () => {
    assert.match(LESSON_13.tour.find((t: AnyRec) => t.id === 't_drawing').says, /a 1 kΩ \(kilohm\) resistor, RC, runs from its collector/);
  });

  it('EX2-B-12 / CG2-B-10: C is a capacitor, RB a resistor, and only RB holds the + input at MID', () => {
    assert.match(LESSON_14.figure.key[keyAt(LESSON_14, /^C, RB/)], /the capacitor C passes the signal.*the resistor RB holds the \+ input at MID/);
    const n = walk(LESSON_14, 'circuit_single').notice;
    assert.match(n, /RB holds the \+ input at MID 2\.5 V, halfway up the rail\. C passes the signal in, and R1 runs from the − input to MID\./);
    assert.doesNotMatch(n, /C and RB hold/);
  });

  it('CG2-B-11: power_on_single says why GAIN reads 3', () => {
    const s = walk(LESSON_14, 'power_on_single');
    assert.match(s.notice, /^GAIN reads 3: with RF at 20 kΩ, this non-inverting circuit gives 1 \+ 20 kΩ ÷ 10 kΩ\./);
    assert.ok(s.notice.length <= 200);
    const m = M14.model14({ ...M14.START_14, power: 'on', circuit: 'single_supply', rf: '20k' });
    assert.equal(m.bezel.find((b: AnyRec) => b.k === 'GAIN').v, '3');
  });

  it('CG2-B-12: input_500 says "control", and why 500 mV comes before SINGLE SUPPLY', () => {
    const s = walk(LESSON_14, 'input_500');
    assert.match(s.notice, /The INPUT control shows the level the generator will give/);
    assert.match(s.why, /^The next step picks SINGLE SUPPLY, which the bench refuses at INPUT 3 V/);
    const refused = M14.model14({ ...M14.START_14, circuit: 'single_supply', input: '3_v' });
    assert.ok(refused.states.includes('e14_single_refused'));
  });

  it('WK-C-15-02: the KEY voltage line names BUF IN, a readout the LOADING view shows', () => {
    assert.match(LESSON_15.figure.key[keyAt(LESSON_15, /^Voltage beside a wire/)], /HOT, COLD, OUT, PICKUP, BUF IN and INPUT readouts/);
    const keys = M15.model15({ ...M15.START_15, view: 'loading', buffer: 'in' }).bezel.map((b: AnyRec) => b.k);
    assert.ok(keys.includes('BUF IN'));
  });

  /* The narrow forms (CG2-B render asks): rack/BezelReadouts.tsx shows `kNarrow` only when the full key does not fit
   * its cell (rack/dockFit.ts bezelKeyFit). The key is Oswald SemiBold 12 with 0.6 letter spacing; the cell is its
   * share of the 320 px strip at 338 wide, less 16 px of padding, 1 px of border and the 1 px web margin. With a
   * generous glyph width (0.6 em, W and M 0.85 em, I 0.3 em, a space 0.25 em) the full keys the NOTICEs name fit
   * whole at text scale 1, so the cell prints the same words the NOTICE uses. */
  const keyPx = (k: string) => [...k].reduce((a, ch) => a + 12 * (/[WM]/.test(ch) ? 0.85 : /I/.test(ch) ? 0.3 : ch === ' ' ? 0.25 : 0.6) + 0.6, 0);
  const room = (bz: AnyRec[], k: string) => {
    const total = bz.reduce((a, b) => a + (b.flex ?? 1), 0);
    const i = bz.findIndex((b) => b.k === k);
    return (320 * (bz[i].flex ?? 1)) / total - 16 - (i === 0 ? 0 : 1) - 1;
  };
  it('render ask: IB SWING (Lesson 13) and OUT RMS / IN STEP (Lesson 15) print in full at 338 wide, as the NOTICEs name them', () => {
    const b13 = M13.model13({ ...M13.START_13, power: 'on', current: '2_5_ma', signal: 'small' }).bezel;
    assert.ok(keyPx('IB SWING') <= room(b13, 'IB SWING'), `IB SWING ${keyPx('IB SWING').toFixed(1)} > ${room(b13, 'IB SWING').toFixed(1)}`);
    const b15 = M15.model15({ ...M15.START_15, phase: '180_deg', sources: 'different' }).bezel;
    for (const k of ['OUT RMS', 'IN STEP']) assert.ok(keyPx(k) <= room(b15, k), `${k} ${keyPx(k).toFixed(1)} > ${room(b15, k).toFixed(1)}`);
    assert.match(walk(LESSON_13, 'signal_small').notice, /^IB SWING reads/);
    assert.match(walk(LESSON_15, 'sources_different').notice, /OUT RMS reads 100 mV\. IN STEP reads 141\.4 mV/);
  });
});
describe('FX5 round 4 (EWWALK2_WK2-B)', () => {
  it('WK2-B-13-01: the stage glows whenever current flows at some point of the cycle; the arrow keeps the resting current', () => {
    for (const { v, m } of all(M13, '13')) {
      if (m.scene.view !== 'amplifier' || !m.scene.powered) continue;
      const restFlows = v.current !== '0_ma';
      const flowsSometime = restFlows || v.signal !== 'off';
      assert.equal(live(m.scene.sheet), flowsSometime, JSON.stringify(v));
      assert.ok(m.scene.sheet.wires.every((w: AnyRec) => (w.look === 'live') === flowsSometime), JSON.stringify(v));
      assert.equal(m.scene.sheet.arrows.length > 0, restFlows, JSON.stringify(v));
      assert.equal(m.keyHere[keyAt(LESSON_13, /^Glowing wire:/)], flowsSometime, JSON.stringify(v));
      assert.equal(m.keyHere[keyAt(LESSON_13, /^Arrow on a wire:/)], restFlows, JSON.stringify(v));
    }
    assert.equal(
      LESSON_13.figure.key[keyAt(LESSON_13, /^Glowing wire:/)],
      'Glowing wire: current flows in it, for at least part of each cycle (at CURRENT 0 mA with a signal, only while the wave pushes the current above 0)',
    );
  });

  it('WK2-B-14-01: with FEEDBACK OPEN and POWER OFF no cell says the resistors set the gain', () => {
    for (const { v, m } of all(M14, '14')) {
      if (v.power !== 'off' || v.feedback !== 'open' || m.refused) continue;
      const cell = m.bezel[1];
      assert.deepEqual([cell.k, cell.v], ['FEEDBACK', 'OPEN'], JSON.stringify(v));
      assert.equal(cell.vA11y, 'the feedback path is open, so the resistors set no gain');
      assert.ok(!m.bezel.some((b: AnyRec) => b.k === 'GAIN'));
      assert.doesNotMatch(m.summary, /resistors set a gain/);
      assert.match(m.summary, /The feedback path is open, so the resistors set no gain until FEEDBACK is CONNECTED again\./);
    }
    const fixed = M14.model14({ ...M14.START_14, power: 'off' });
    assert.equal(fixed.bezel[1].k, 'GAIN');
  });

  it('WK2-B-14-02: the REF KEY line is dimmed in every SINGLE SUPPLY state (no REF mark is drawn there)', () => {
    const ref = keyAt(LESSON_14, /^REF:/);
    for (const { v, m } of all(M14, '14')) {
      const drawn = m.scene.sheet.parts.some((p: AnyRec) => p.kind === 'reference');
      assert.equal(m.keyHere[ref], drawn, JSON.stringify(v));
      if (v.circuit === 'single_supply') assert.equal(drawn, false);
    }
  });
});
describe('FX5 round 5 (EWWALK3_WK3-B, EWWALK3_WK3-D)', () => {
  it('WK3-B-14-01: FEEDBACK OPEN with POWER OFF has its own state, whose VISIBLE caption says the resistors set no gain', () => {
    const st = LESSON_14.interaction.states.find((s: AnyRec) => s.id === 'e14_off_open');
    assert.equal(st.label, 'Power off, feedback open');
    assert.equal(
      st.caption,
      'The supply and the signal generator are off, and all three traces lie flat at 0 V. The feedback path is open, so the resistors set no gain until FEEDBACK is CONNECTED again.',
    );
    for (const { v, m } of all(M14, '14')) {
      if (v.power !== 'off' || m.refused) continue;
      assert.deepEqual(m.states, [v.feedback === 'open' ? 'e14_off_open' : 'e14_off'], JSON.stringify(v));
    }
    assert.doesNotMatch(LESSON_14.interaction.states.find((s: AnyRec) => s.id === 'e14_off').caption, /feedback/i);
  });

  it('WK3-D-15-01: the VIEW key reads BALANCED (a whole word short enough for its dock key), the same everywhere', () => {
    const view = M15.CONTROLS_15.find((c: AnyRec) => c.id === 'view');
    assert.deepEqual(view.options.map((o: AnyRec) => o.label), ['SUMMING', 'BALANCED', 'LOADING']);
    // DIFFERENTIAL (12 letters) ran about 12 px past its key at 375 wide; SUMMING and LOADING (7) fit, and so did the
    // first 9 letters "DIFFERENT". BALANCED is 8.
    for (const o of view.options) assert.ok(o.label.length <= 8, o.label);
    const texts = [JSON.stringify(LESSON_15), JSON.stringify(GUIDE_15), read('benches/lesson15Model.ts')];
    for (const t of texts) assert.doesNotMatch(t, /\bDIFFERENTIAL\b/);
    assert.equal(walk(LESSON_15, 'view_differential').do, 'Tap VIEW and pick BALANCED.');
    assert.match(LESSON_15.tour.map((t: AnyRec) => t.says).join(' '), /VIEW also has BALANCED \(a balanced line into a differential receiver, with the NOISE control\)/);
    const noise = M15.CONTROLS_15.find((c: AnyRec) => c.id === 'noise');
    assert.equal(noise.lockedWhen(M15.START_15), 'NOISE belongs to the BALANCED view. Pick VIEW BALANCED first.');
  });

  it('WK3-D-15-02: the IN 1 PK and IN 2 PK spoken labels carry the sub line’s own text, so the frequency is said once', () => {
    for (const { v, m } of all(M15, '15')) {
      for (const b of m.bezel) {
        if (!b.sub) continue;
        assert.ok(b.vA11y.toLowerCase().includes(b.sub.trim().toLowerCase()), `${b.k} ${JSON.stringify(v)}`);
        assert.doesNotMatch(b.vA11y, /kilohertz/);
      }
    }
    const m = M15.model15({ ...M15.START_15, power: 'on', view: 'summing', phase: '180_deg', sources: 'different' });
    const in2 = m.bezel.find((b: AnyRec) => b.k === 'IN 2 PK');
    assert.match(in2.vA11y, /^input 2: .* peak at [\d.]+ kHz, upside down$/);
  });
});