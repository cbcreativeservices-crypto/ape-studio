/**
 * Electronics Workbench lab: fixer FX1 (expert review EX-A and learning-design review CG-1, 2026-12-15), Lessons 2,
 * 3 and 4. One pin per fixed finding: each fails on the text or code before the fix and passes after it.
 *
 * supply.ts and loading.ts call the Calculator Lab (extensionless imports), so this file registers the resolve hook
 * (as test/electronicsBenchA_20261214) and loads everything after it.
 */
// wording updated 2026-12-24, text audit
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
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

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const EW = '../src/screens/lab/electronics/';
const DIR = 'src/screens/lab/electronics';
const FL = await import(`${EW}benches/lesson03Layout.ts`);
const M2 = await import(`${EW}benches/lesson02Model.ts`);
const M3 = await import(`${EW}benches/lesson03Model.ts`);
const M4 = await import(`${EW}benches/lesson04Model.ts`);
const { LESSON_02 } = await import(`${EW}data/lesson02.ts`);
const { LESSON_03 } = await import(`${EW}data/lesson03.ts`);
const { LESSON_04 } = await import(`${EW}data/lesson04.ts`);
const { GUIDE_02 } = await import(`${EW}pages/guides/guide02.ts`);
const { GUIDE_03 } = await import(`${EW}pages/guides/guide03.ts`);
const { GUIDE_04 } = await import(`${EW}pages/guides/guide04.ts`);

type AnyRec = Record<string, any>;
const cap = (L: AnyRec, id: string): string => L.interaction.states.find((s: AnyRec) => s.id === id).caption;
const control = (L: AnyRec, id: string): AnyRec => L.interaction.controls.find((c: AnyRec) => c.id === id);
const bez = (o: AnyRec, k: string): string => o.bezel.find((b: AnyRec) => b.k === k).v;
const allText = (L: AnyRec): string => JSON.stringify(L);

describe('FX1: Lesson 2', () => {
  it('EX-A-003: the KEY’s row mark is five holes one above the other (as the board draws a row), with no groove strip', () => {
    const src = read(`${DIR}/art/breadboard/swatches.tsx`);
    assert.match(src, /export const ROW_YS = \[2, 4, 6, 8, 10\] as const;/);
    const rowCase = /case 'row':([\s\S]*?)case 'rails':/.exec(src)![1]!;
    assert.match(rowCase, /ROW_YS\.map\(\(y\) => \(\s*<Rect key=\{`r\$\{y\}`\} x=\{12 - 0\.8\}/);
    assert.doesNotMatch(rowCase, /groove/);
    assert.doesNotMatch(rowCase, /holes\(6, \[4, 8, 12, 16, 20\]\)/);
  });

  it('EX-A-004 / CG-1-014: the KEY names the schematic’s REF and the board’s 0 V REF as one point', () => {
    assert.ok(LESSON_02.figure.key.includes('REF (0 V REF, as the breadboard view prints it): the reference point every voltage is measured from'));
    assert.ok(!LESSON_02.figure.key.some((k: string) => k.startsWith('0 V REF:')));
    // the breadboard still tags row 8 "0 V REF" and the schematic still carries the REF symbol
    const ok = M2.model02({ ...M2.START_02, view: 'breadboard', wiring: 'correct_loop' });
    assert.ok(ok.scene.boardArt.nodeTags.some((t: AnyRec) => t.text === '0 V REF'));
    assert.ok(ok.scene.sheet.parts.some((p: AnyRec) => p.kind === 'reference'));
  });

  it('CG-1-008: each fault caption says the fault is on the breadboard, and says nothing about the schematic (CG-1-009)', () => {
    for (const w of ['wrong_row', 'broken_rail', 'no_return']) {
      assert.match(cap(LESSON_02, `e02_${w}`), /^LOOP OPEN: on the breadboard, /);
      assert.doesNotMatch(cap(LESSON_02, `e02_${w}`), /schematic/i);
    }
  });

  it('CG-1-009 (ruled 2026-12-15): the SCHEMATIC view always draws the circuit as designed; a fault shows on the BREADBOARD only', () => {
    const W = ['correct_loop', 'wrong_row', 'broken_rail', 'no_return'];
    for (const wiring of W)
      for (const sw of ['open', 'closed'])
        for (const power of ['off', 'on']) {
          const v = { view: 'schematic', wiring, switch: sw, power };
          const o = M2.model02(v);
          const design = M2.model02({ ...v, wiring: 'correct_loop' });
          // the same drawing as the design: every wire whole, the same parts, the lever as SWITCH sets it
          assert.ok(o.scene.sheet.wires.every((x: AnyRec) => x.look === 'normal' || x.look === 'live'), JSON.stringify(v));
          assert.deepEqual(o.scene.sheet.parts, design.scene.sheet.parts);
          assert.deepEqual(o.scene.schematic.circuit, design.scene.schematic.circuit);
          // the readouts are the board's, and the schematic draws arrows only when the board carries current
          assert.deepEqual(o.bezel, M2.model02({ ...v, view: 'breadboard' }).bezel);
          assert.equal(o.scene.sheet.arrows.length > 0, wiring === 'correct_loop' && sw === 'closed' && power === 'on');
          // the KEY's dashed wire and red cross are lit on the breadboard only
          assert.deepEqual(o.keyHere.slice(11), [false, false]);
          // states: one schematic state for a fault; each fault's own state only on the board
          if (wiring !== 'correct_loop') {
            assert.equal(o.states[0], 'e02_fault_on_schematic');
            assert.deepEqual(M2.model02({ ...v, view: 'breadboard' }).states.slice(0, 2), ['e02_fault_on_board', `e02_${wiring}`]);
            assert.match(o.summary, /^Schematic view: the circuit as designed, .* The board as built does not match this design: it is wired with /);
          }
        }
    const onSch = cap(LESSON_02, 'e02_fault_on_schematic');
    assert.equal(onSch, 'The schematic shows the circuit as designed. The board as built does not match it, and the readouts measure the board. Tap VIEW and pick BREADBOARD to see where the board differs.');
    assert.match(cap(LESSON_02, 'e02_fault_powered'), /^0 mA flows: on the board as built, the loop is open/);
    // the KEY: a dashed missing wire and a red cross are the board's marks; no "break with red ticks" anywhere in the lesson
    assert.deepEqual(LESSON_02.figure.key.slice(11), ['Dashed line: the return wire missing from the board', 'Red cross: where the loop on the board is open']);
    assert.doesNotMatch(allText(LESSON_02) + JSON.stringify(GUIDE_02), /red ticks|The schematic shows the same gap|Both views show the same circuit/);
    const sw = /case 'open':([\s\S]*?)\n {6}\};/.exec(read(`${DIR}/art/breadboard/swatches.tsx`))![1]!;
    assert.match(sw, /<FaultBadge x=\{12\} y=\{6\} r=\{4\.6\} \/>/);
    assert.doesNotMatch(sw, /SCH\.broken/);
    // the lesson says it: a schematic is what a build is checked against
    assert.match(LESSON_02.purpose, /it shows the circuit as designed, and a build is checked against it\./);
    assert.equal(control(LESSON_02, 'view').note, 'Switches the drawing between the schematic (the circuit as designed) and the breadboard (the board as built). The two match only when the board is wired correctly.');
  });

  it('CG-1-013 (ruled 2026-12-15): task line 1 needs the BREADBOARD view: its proof is the three faults’ own states', () => {
    const t1 = LESSON_02.task[0];
    assert.equal(t1.id, 'e02_t1');
    assert.deepEqual(t1.proof, ['e02_wrong_row', 'e02_broken_rail', 'e02_no_return']);
    for (const w of ['wrong_row', 'broken_rail', 'no_return'])
      for (const view of ['schematic', 'breadboard'])
        for (const power of ['off', 'on'])
          assert.equal(M2.model02({ ...M2.START_02, view, wiring: w, power }).states.includes(`e02_${w}`), view === 'breadboard');
    assert.deepEqual(M2.model02(M2.START_02).states, ['e02_fault_on_schematic'], 'nothing of the proof is on screen at START');
  });

  it('CG-1-010: close_switch WHY names Ohm’s law and power as heat, and points to Lesson 3', () => {
    const why = LESSON_02.walkthrough.find((s: AnyRec) => s.id === 'close_switch').why;
    assert.match(why, /^Ohm’s law gives the current I = 5 V ÷ 1 kΩ \(1 kilohm\) = 5 mA\. The power P, the heat in the resistor, is 5 V × 5 mA = 25 mW\. Lesson 3 explains both\./);
    const on = M2.model02({ ...M2.START_02, wiring: 'correct_loop', switch: 'closed', power: 'on' });
    assert.deepEqual([bez(on, 'I'), bez(on, 'P')], ['5 mA', '25 mW']);
  });

  it('CG-1-011: mA and kΩ are written out where Lesson 2 first uses them', () => {
    assert.match(LESSON_02.points[5], /0 mA \(milliamps, thousandths of an amp\)/);
    assert.ok(LESSON_02.figure.key.includes('Zigzag: the 1 kΩ (1,000 ohms) resistor'));
  });

  it('CG-1-012 (ruled 2026-12-15): quick check 1 asks about the bench’s split rail; the stripe fact stays in MORE DETAIL', () => {
    const body = LESSON_02.details.flatMap((d: AnyRec) => d.body).join(' ');
    assert.match(body, /a common electrolytic capacitor \(a polarized part\) marks its − lead with a stripe printed with minus signs\. Other polarized parts mark their leads in other ways, so read each part’s own marking\./);
    const q = LESSON_02.checks[0];
    assert.equal(q.id, 'e02_q1');
    assert.doesNotMatch(q.prompt, /capacitor|stripe/);
    assert.deepEqual(q.choices.map((c: AnyRec) => c.id), ['a_one_rail', 'b_open', 'c_half']);
    assert.equal(q.correctId, 'b_open');
    assert.match(q.choices[1].text, /^0 mA: /);
    // the bench agrees: the split rail with the switch closed and POWER ON carries 0 mA; the correct loop 5 mA
    const at = (wiring: string) => bez(M2.model02({ ...M2.START_02, wiring, switch: 'closed', power: 'on' }), 'I');
    assert.deepEqual([at('broken_rail'), at('correct_loop')], ['0 mA', '5 mA']);
    // the right answer sits in a different place in each of the three checks
    assert.deepEqual(LESSON_02.checks.map((c: AnyRec) => c.choices.findIndex((x: AnyRec) => x.id === c.correctId)), [1, 2, 0]);
  });

  it('CG-1-016: no unexplained "drops no voltage"; the open-switch caption says 0 V across the resistor', () => {
    assert.doesNotMatch(allText(LESSON_02), /drops no voltage/);
    assert.match(cap(LESSON_02, 'e02_open_switch'), /a resistor with no current through it has 0 V across it\./);
    const open = M2.model02({ ...M2.START_02, wiring: 'correct_loop', power: 'on' });
    assert.equal(bez(open, 'V RESISTOR'), '0 V');
  });
});

describe('FX1: Lesson 3', () => {
  it('EX-A-005: the LIMIT knob turns UP for OFF (clockwise stop, 4:30) and sits near the counter-clockwise stop for 20 mA', () => {
    // angle: counter-clockwise from 3 o'clock with y up; the stops are 7:30 (-3π/4) and 4:30 (-π/4)
    assert.equal(FL.LIMIT_ANGLE.off, -Math.PI / 4);
    assert.ok(FL.LIMIT_ANGLE.ma20 < (-3 * Math.PI) / 4 && FL.LIMIT_ANGLE.ma20 > -Math.PI, '20 mA is just clockwise of the 7:30 stop');
    const face = (limit: string) => M3.model03({ ...M3.START_03, power: 'on', limit }).scene.face;
    const k20 = FL.faceLayout(face('ma_20'), 338, FL.FACE_H, 1).knob;
    const kOff = FL.faceLayout(face('off'), 338, FL.FACE_H, 1).knob;
    assert.ok(k20.p1.x < k20.x && k20.p1.y > k20.y, '20 mA: pointer down and to the left (about 8 o’clock)');
    assert.ok(kOff.p1.x > kOff.x && kOff.p1.y > kOff.y, 'OFF: pointer down and to the right (4:30)');
    assert.doesNotMatch(read(`${DIR}/benches/lesson03Layout.ts`), /at the left stop for OFF/);
  });

  it('EX-A-006: LIMIT OFF is explained as the knob turned fully up (a real supply always keeps a limit)', () => {
    assert.match(control(LESSON_03, 'limit').note, /OFF stands for the knob turned fully up: a real supply always keeps some limit, usually far above the 120 mA the 100 Ω load can draw\. With LIMIT at OFF, this bench applies no limit\./);
    assert.equal(bez(M3.model03({ ...M3.START_03, power: 'on', load: 'r_100' }), 'I'), '120 mA');
  });

  it('CG-1-017: a step sets VIEW back to CIRCUIT after the bands, so the hot R1 and its words are seen in the guide', () => {
    const ids = LESSON_03.walkthrough.map((s: AnyRec) => s.id);
    assert.deepEqual(ids.slice(0, 2), ['view_bands', 'view_circuit']);
    const step = LESSON_03.walkthrough[1];
    assert.deepEqual(step.target, { control: 'view', value: 'circuit' });
    assert.equal(GUIDE_03.finish.steps.view_circuit.doneLine, 'You switched the drawing back to the circuit.');
    assert.ok(GUIDE_03.finish.steps.power_on_100.keep.some((k: AnyRec) => k.rule.param === 'view' && k.rule.eq === 'circuit'));
    // walked in order from START: view is CIRCUIT when power_on_100 is done, and R1 is drawn hot with its words
    let v: AnyRec = { ...M3.START_03 };
    for (const s of LESSON_03.walkthrough) {
      v = { ...v, [s.target.control]: s.target.value };
      if (s.id === 'power_on_100') {
        const o = M3.model03(v);
        assert.equal(v.view, 'circuit');
        assert.equal(o.scene.sheet.parts.find((p: AnyRec) => p.id === 'r1').look, 'over');
        assert.ok(o.scene.sheet.tags.some((t: AnyRec) => t.text === 'OVER RATING'));
        assert.match(s.notice, /The drawing marks R1 hot, with OVER RATING beside it\./);
      }
    }
  });

  it('CG-1-018: the KEY has lines for REF and the voltage tag, shown in the CIRCUIT view only', () => {
    const key = LESSON_03.figure.key;
    assert.equal(key[7], 'REF (0 V REF): the reference point every voltage is measured from');
    assert.equal(key[8], 'Number on a wire, such as 12 V: the voltage at that point, measured from 0 V REF');
    const c = M3.model03({ ...M3.START_03, power: 'on' });
    assert.deepEqual(c.keyHere.slice(7, 9), [true, true]);
    assert.ok(c.scene.sheet.parts.some((p: AnyRec) => p.kind === 'reference'));
    assert.ok(c.scene.sheet.tags.some((t: AnyRec) => t.kind === 'volts' && t.text === '12 V'));
    assert.deepEqual(M3.model03({ ...M3.START_03, view: 'bands' }).keyHere.slice(7, 9), [false, false]);
    const cells = /KEY_CELLS_03: readonly KeyCell\[\] = \[([\s\S]*?)\n\];/.exec(read(`${DIR}/benches/lesson03.tsx`))![1]!;
    assert.match(cells, /keySwatch\('current_arrow'\),\n  keySwatch\('reference'\),\n  keySwatch\('tag_volts'\),\n  bandsSwatch\('digits'\),/);
  });

  it('CG-1-019: derating is against the air around the part; no unexplained "margin"', () => {
    const t = allText(LESSON_03);
    assert.doesNotMatch(t, /as it gets hotter/);
    assert.doesNotMatch(t, /margin/);
    assert.match(LESSON_03.points[2], /A real part’s limit drops as the air around it gets hotter, .*How much room to leave below the limit is different for each part\./);
  });

  it('CG-1-020: "load" is explained where Lesson 3 first uses it in the points', () => {
    assert.match(LESSON_03.points[4], /If the load \(the part the supply powers\) tries to draw/);
  });

  it('CG-1-021: AC is written out in the Lesson 3 and Lesson 4 quick checks', () => {
    assert.equal(LESSON_03.checks[0].choices.find((c: AnyRec) => c.id === 'c_ac_only').text, 'Yes: the value is right, and power ratings matter only for AC (alternating current).');
    assert.equal(LESSON_04.checks[0].choices.find((c: AnyRec) => c.id === 'c_makes_ac').text, 'A divider turns DC into AC (alternating current), which the device cannot use.');
  });

  it('CG-1-022: the load_100 NOTICE names the readouts that read 0 (MODE reads OFF, RATING INSIDE)', () => {
    const n = LESSON_03.walkthrough.find((s: AnyRec) => s.id === 'load_100').notice;
    assert.equal(n, 'The drawing now shows a 100 Ω resistor. With POWER OFF, the current reads 0 mA and the power 0 W.');
    const o = M3.model03({ ...M3.START_03, load: 'r_100' });
    assert.deepEqual([bez(o, 'I'), bez(o, 'P'), bez(o, 'MODE')], ['0 mA', '0 W', 'OFF']);
  });
});

describe('FX1: Lesson 4', () => {
  it('EX-A-007 / CG-1-026: Kirchhoff’s voltage law is stated for a loop through the source, "voltage drops" explained', () => {
    assert.match(LESSON_04.points[2], /The voltages across the parts around any loop through the source \(their voltage drops\) add up to the source voltage \(Kirchhoff’s voltage law\)\./);
    assert.doesNotMatch(LESSON_04.points[2], /The voltage drops around any loop add up/);
    // the loop through the source: V UPPER + V LOWER = 10 V; the loop through R2 and LOAD alone has no source and sums to 0 V
    const o = M4.model04({ ...M4.START_04, power: 'on', load: 'r_1k' });
    assert.deepEqual([bez(o, 'V UPPER'), bez(o, 'V LOWER')], ['6.667 V', '3.333 V']);
    assert.match(LESSON_04.checks[2].choices[0].why, /around the loop through the source/);
  });

  it('EX-A-008 / CG-1-024: point 5 no longer says a divider cannot power a load (the bench shows it powering one)', () => {
    assert.doesNotMatch(LESSON_04.points[4], /cannot power a load/);
    assert.match(LESSON_04.points[4], /so OUT holds near 5 V only for a load that draws far less current than the 5 mA flowing through the two resistors\.$/);
    const loaded = M4.model04({ ...M4.START_04, power: 'on', load: 'r_1k' });
    assert.equal(loaded.scene.arrows.find((a: AnyRec) => a.part === 'R_LOAD').label, '3.333 mA');
    assert.equal(bez(M4.model04({ ...M4.START_04, power: 'on' }), 'I'), '5 mA');
  });

  it('EX-A-009: the loaded-pot caption says a potentiometer sets a voltage and is not made to feed a load', () => {
    assert.match(cap(LESSON_04, 'e04_pot_loaded'), /A real potentiometer is made to set a voltage, not to feed a load: with a load and the wiper near the 10 V end, a short piece of the track and the wiper carry most of the current, and can overheat or wear\.$/);
    // POT 95 %, LOAD 1 kΩ: the top 5 % of the track carries the whole source current and the wiper most of it
    const o = M4.model04({ ...M4.START_04, circuit: 'pot', load: 'r_1k', pot: 95, power: 'on' });
    const c = (id: string) => o.scene.arrows.find((a: AnyRec) => a.part === id)?.label;
    assert.deepEqual([c('V1'), c('P_UP'), c('R_LOAD')], ['13.24 mA', '13.24 mA', '8.676 mA']);
  });

  it('CG-1-014 / CG-1-025: the KEY names REF as 0 V REF, the voltage on a wire and the LOAD NONE note', () => {
    const key = LESSON_04.figure.key;
    assert.equal(key[5], 'REF (0 V REF): the reference point every voltage is measured from');
    assert.equal(key[8], 'Number on a wire, such as 5 V: the voltage at that point, measured from 0 V REF');
    assert.equal(key[9], 'LOAD NONE beside OUT: a note of what OUT reads with no load, to compare');
    const at = (o: AnyRec) => M4.model04({ ...M4.START_04, ...o }).keyHere;
    assert.deepEqual(at({ power: 'on', load: 'r_1k' }).slice(8), [true, true]);
    assert.deepEqual(at({ power: 'off', load: 'r_1k' }).slice(8), [true, false]);
    assert.deepEqual(at({ power: 'on', circuit: 'parallel' }).slice(8), [true, false]);
    const sheet = M4.model04({ ...M4.START_04, power: 'on', load: 'r_1k' }).scene.sheet;
    assert.ok(sheet.tags.some((t: AnyRec) => t.text === 'LOAD NONE: 5 V'));
    const cells = /KEY_CELLS_04: readonly KeyCell\[\] = \[([\s\S]*?)\n\];/.exec(read(`${DIR}/benches/lesson04.tsx`))![1]!;
    assert.match(cells, /keySwatch\('current_arrow'\),\n  keySwatch\('tag_volts'\),\n  \{ swatch: null, letter: 'NONE', letterColor: INK\.print \},$/);
  });
});

describe('FX1: Lesson 4, CG-1-023 (ruled 2026-12-15): the POT in the guide and the task', () => {
  it('four steps, one action each, after the parallel pair: POWER OFF, CIRCUIT POT, POWER ON, POT 25 %', () => {
    const ids = LESSON_04.walkthrough.map((s: AnyRec) => s.id);
    assert.deepEqual(ids.slice(7), ['power_off_3', 'pick_pot', 'power_on_pot', 'pot_25']);
    assert.ok(ids.length <= 12);
    const step = (id: string) => LESSON_04.walkthrough.find((s: AnyRec) => s.id === id);
    assert.equal(step('pot_25').do, 'Drag the POT slider to 25 %.');
    assert.deepEqual(step('pot_25').target, { control: 'pot', value: '25' });
    assert.deepEqual(GUIDE_04.map.taps.pot_25, ['ew.04.pot']);
    assert.deepEqual(GUIDE_04.finish.steps.power_on_pot.keep.map((k: AnyRec) => `${k.rule.param}=${k.rule.eq}`), ['circuit=pot', 'load=none', 'pot=50']);
    assert.deepEqual(GUIDE_04.finish.steps.pot_25.keep.map((k: AnyRec) => `${k.rule.param}=${k.rule.eq}`), ['circuit=pot', 'load=none', 'power=on']);
    // walked from START in order (settle04 as the page does): each NOTICE's readouts are what the model prints
    let v: AnyRec = { ...M4.START_04 };
    for (const s of LESSON_04.walkthrough) {
      v = M4.settle04({ ...v, [s.target.control]: s.target.control === 'pot' ? Number(s.target.value) : s.target.value }, s.target.control);
      const o = M4.model04(v);
      if (s.id === 'pick_pot') assert.deepEqual([v.circuit, v.load, v.pot, v.power], ['pot', 'none', 50, 'off']);
      if (s.id === 'power_on_pot') assert.deepEqual([bez(o, 'OUT'), bez(o, 'I'), o.states[0]], ['5 V', '5 mA', 'e04_pot']);
      if (s.id === 'pot_25') assert.deepEqual([bez(o, 'OUT'), bez(o, 'V UPPER'), bez(o, 'I'), o.states[0]], ['2.5 V', '7.5 V', '5 mA', 'e04_pot']);
    }
  });

  it('a fourth task line, proved by the unloaded POT with POWER ON; three quick checks unchanged', () => {
    assert.equal(LESSON_04.task.length, 4);
    assert.deepEqual(LESSON_04.task[3], {
      id: 'e04_t4',
      text: 'With POWER OFF, set CIRCUIT to POT and LOAD to NONE, then turn POWER ON and move POT. OUT follows the wiper: OUT is the same percentage of 10 V as the POT setting.',
      proof: ['e04_pot'],
    });
    assert.equal(LESSON_04.checks.length, 3);
    assert.ok(!M4.model04(M4.START_04).states.includes('e04_pot'), 'not on screen at START');
    for (const pot of [0, 25, 50, 75, 100]) assert.equal(bez(M4.model04({ ...M4.START_04, circuit: 'pot', pot, power: 'on' }), 'OUT'), `${pot / 10} V`);
  });
});

describe('FX1: ROUND 3 (EX2-A, CG2-A, WK-A, 2026-12-15)', () => {
  it('EX2-A-002: task e04_t4 names LOAD NONE; from where task line 2 leaves the bench (DIVIDER, LOAD 1 kΩ) its steps reach e04_pot', () => {
    // where task line 2 leaves the bench: LOAD 1 kΩ is kept when CIRCUIT goes to POT (settle04 clears it only for SERIES and PARALLEL)
    let v: AnyRec = { ...M4.START_04, circuit: 'divider', load: 'r_1k', power: 'off' };
    v = M4.settle04({ ...v, circuit: 'pot' }, 'circuit');
    assert.equal(v.load, 'r_1k');
    assert.equal(M4.model04({ ...v, power: 'on' }).states[0], 'e04_pot_loaded', 'without LOAD NONE the proof never shows');
    v = M4.settle04({ ...v, load: 'none' }, 'load');
    assert.equal(M4.model04({ ...v, power: 'on' }).states[0], 'e04_pot');
    assert.match(LESSON_04.task[3].text, /^With POWER OFF, set CIRCUIT to POT and LOAD to NONE, then turn POWER ON and move POT\./);
  });

  it('EX2-A-008: the 10 Ω wrong choice in Lesson 3 check 2 says what 10 Ω at 20 mA would read', () => {
    const c = LESSON_03.checks[1].choices.find((x: AnyRec) => x.id === 'c_resistor_changed');
    assert.match(c.why, / A 10 Ω load held at 20 mA would read only 0\.2 V\.$/);
  });

  it('CG2-A-14 / 15 / 16: Lesson 2 glosses in brackets, the landing caption says what to look for, the figure says designed and built', () => {
    assert.match(LESSON_02.figure.caption, /^One circuit, as designed and as built\. The schematic shows the circuit as designed: /);
    const tour = LESSON_02.tour.find((t: AnyRec) => t.id === 't_drawing').says;
    assert.equal(tour, 'The drawing shows one circuit, as designed and as built. VIEW switches between the schematic (the circuit as designed) and the breadboard (the board as built). A wiring fault shows on the breadboard.');
    assert.match(GUIDE_02.screen.seeing[0], /^SCHEMATIC, the circuit as designed: the 5 V source V1, /);
    assert.doesNotMatch(allText(LESSON_02), /One circuit in two views|to find where/);
  });

  it('CG2-A-17: REF has one KEY wording in Lessons 2, 3 and 4, and every wire-voltage line measures from 0 V REF', () => {
    const ref = (L: AnyRec) => L.figure.key.find((k: string) => k.startsWith('REF'));
    assert.equal(ref(LESSON_03), 'REF (0 V REF): the reference point every voltage is measured from');
    assert.equal(ref(LESSON_04), 'REF (0 V REF): the reference point every voltage is measured from');
    assert.match(ref(LESSON_02), /^REF \(0 V REF, as the breadboard view prints it\): the reference point every voltage is measured from$/);
    for (const L of [LESSON_03, LESSON_04]) assert.match(L.figure.key.find((k: string) => k.startsWith('Number on a wire')), /measured from 0 V REF$/);
  });

  it('CG2-A-18 / 19: Lesson 3 says "a 1 kΩ resistor rated ¼ W" and "With LIMIT at OFF, this bench applies no limit"', () => {
    assert.match(LESSON_03.walkthrough.find((s: AnyRec) => s.id === 'view_circuit').notice, /the supply wired to R1, a 1 kΩ resistor rated ¼ W\./);
    assert.doesNotMatch(control(LESSON_03, 'limit').note, /model/);
  });

  it('CG2-A-21 / WK-A-4-03: the LOAD NONE KEY line is a note, and the loaded-pot caption says where the wiper is', () => {
    assert.ok(LESSON_04.figure.key.includes('LOAD NONE beside OUT: a note of what OUT reads with no load, to compare'));
    assert.match(cap(LESSON_04, 'e04_pot_loaded'), /^With the wiper anywhere between the two ends of the track, the load pulls OUT below its value with LOAD NONE: /);
  });

  it('WK-A-4-01: the POT tour card points at CIRCUIT (where POT is picked), not at the POT lane that is locked during the tour', () => {
    const t = LESSON_04.tour.find((x: AnyRec) => x.id === 't_pot');
    assert.equal(t.anchor, 'ew.04.circuit');
    assert.equal(t.says, 'Pick POT under CIRCUIT to swap the two resistors for one potentiometer. Then the POT slider moves its wiper from the 0 V REF end at 0 % to the 10 V end at 100 %, even with POWER ON.');
    assert.deepEqual(GUIDE_04.map.taps.t_pot, ['ew.04.circuit']);
    // the tour shows START: CIRCUIT DIVIDER, POWER OFF, so CIRCUIT takes a pick and the POT lane is locked
    const pot = M4.CONTROLS_04.find((c: AnyRec) => c.id === 'pot');
    assert.ok(pot.lockedWhen(M4.START_04));
    assert.equal(M4.START_04.power, 'off');
    // the POT lane is still pointed at by a step that is done with CIRCUIT on POT (pot_25)
    assert.ok(LESSON_04.walkthrough.some((s: AnyRec) => [s.anchor].flat().includes('ew.04.pot')));
  });
});

describe('FX1: round 5 (third on-screen walk, WK3-A, 2026-12-15)', () => {
  it('WK3-A-2-01: the pick_no_return NOTICE quotes the LOOP line as printed (OPEN, NO RETURN), then says what it means', () => {
    const n = LESSON_02.walkthrough.find((s: AnyRec) => s.id === 'pick_no_return').notice;
    assert.equal(n, 'No wire joins the resistor’s right-hand row to the − rail. The LOOP line reads OPEN and NO RETURN: current has no path back to the source.');
    const o = M2.model02({ ...M2.START_02, view: 'breadboard', wiring: 'no_return' });
    const loop = o.bezel.find((b: AnyRec) => b.k === 'LOOP');
    assert.deepEqual([loop.v, loop.sub], ['OPEN', 'NO RETURN']);
  });

  it('WK3-A-3-01: the drawing’s supply prints SET 12 V (the setting), so it is not read as the output in CC', () => {
    for (const v of [{ power: 'off' }, { power: 'on' }, { power: 'on', load: 'r_100', limit: 'ma_20' }]) {
      const o = M3.model03({ ...M3.START_03, ...v, view: 'circuit' });
      const psu = o.scene.sheet.parts.find((p: AnyRec) => p.id === 'psu');
      assert.deepEqual([psu.name, psu.value], ['SUPPLY', 'SET 12 V']);
    }
    // in CC the output wire carries the 2 V the supply actually gives, beside the SET 12 V label
    const cc = M3.model03({ ...M3.START_03, power: 'on', load: 'r_100', limit: 'ma_20', view: 'circuit' });
    assert.ok(cc.scene.sheet.tags.some((t: AnyRec) => t.kind === 'volts' && t.text === '2 V'));
  });
});

describe('FX1: LEAD-LEN (CG-1-035, Lessons 2 to 4): the right answer does not stand out by length', () => {
  const singleLongest = (q: AnyRec): boolean => {
    const len = (c: AnyRec) => [...c.text].length;
    const right = q.choices.find((c: AnyRec) => c.id === q.correctId);
    return q.choices.every((c: AnyRec) => c === right || len(c) < len(right));
  };
  for (const L of [LESSON_02, LESSON_03, LESSON_04]) {
    it(`Lesson ${L.num}: the right answer is the single longest choice in at most one of the three checks`, () => {
      const n = L.checks.filter(singleLongest).length;
      assert.ok(n <= 1, `${n} checks`);
    });
  }
  it('choice ids and correct ids are unchanged (e02_q1 new by the CG-1-012 ruling)', () => {
    assert.deepEqual(
      [LESSON_02, LESSON_03, LESSON_04].map((L) => L.checks.map((q: AnyRec) => [q.correctId, ...q.choices.map((c: AnyRec) => c.id)])),
      [
        [['b_open', 'a_one_rail', 'b_open', 'c_half'], ['c_not_joined', 'a_touch', 'b_same_voltage', 'c_not_joined'], ['a_reference', 'a_reference', 'b_outlet_ground', 'c_no_current']],
        [['a_no_over', 'a_no_over', 'b_target', 'c_ac_only'], ['b_limited', 'a_broken', 'b_limited', 'c_resistor_changed'], ['c_in_tolerance', 'a_exact', 'b_five_watt', 'c_in_tolerance']],
        [['b_upper_drop', 'a_reads_5v', 'b_upper_drop', 'c_makes_ac'], ['c_8', 'a_32', 'b_same', 'c_8'], ['a_6667', 'a_6667', 'b_5', 'c_10']],
      ],
    );
  });
  it('a shortened right answer kept its fact: the fact moved into its why', () => {
    assert.match(LESSON_03.checks[0].choices[0].why, /The part needs a power rating above 1\.44 W, checked against its data sheet\./);
    assert.match(LESSON_03.checks[1].choices[1].why, /The load would draw 120 mA at 12 V/);
    assert.match(LESSON_03.checks[2].choices[2].why, /which runs from 950 Ω to 1\.05 kΩ/);
  });
});
