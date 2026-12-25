/**
 * Electronics Workbench lab, review fixes for Lessons 5, 6 and 7 (fixer FX-2, TAG FX2, 2026-12-15).
 * Each test pins one confirmed finding of EWREV_EX-B, EWREV_CG-1 (Lesson 5 rows) and EWREV_CG-2 (Lesson 6 and 7
 * rows): it fails on the code and text before the fix and passes after it. LEAD-LEN pins the lead's choice-length
 * target for the three lessons' quick checks.
 * (wording updated 2026-12-24, text audit)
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
const M5 = await import(`${EW}benches/lesson05Model.ts`);
const M6 = await import(`${EW}benches/lesson06Model.ts`);
const M7 = await import(`${EW}benches/lesson07Model.ts`);
const { LESSON_05 } = await import(`${EW}data/lesson05.ts`);
const { LESSON_06 } = await import(`${EW}data/lesson06.ts`);
const { LESSON_07 } = await import(`${EW}data/lesson07.ts`);
const { GUIDE_05 } = await import(`${EW}pages/guides/guide05.ts`);
const { GUIDE_06 } = await import(`${EW}pages/guides/guide06.ts`);
const { GUIDE_07 } = await import(`${EW}pages/guides/guide07.ts`);
const { POWER_LOCK_REASON, isPowered } = await import(`${EW}bench/benchTypes.ts`);

const caption = (L: AnyRec, id: string): string => L.interaction.states.find((s: AnyRec) => s.id === id)!.caption;
const step = (L: AnyRec, id: string): AnyRec => L.walkthrough.find((s: AnyRec) => s.id === id)!;
const check = (L: AnyRec, id: string): AnyRec => L.checks.find((q: AnyRec) => q.id === id)!;
const bez = (m: AnyRec, k: string): string => m.bezel.find((b: AnyRec) => b.k === k)?.v;
const lockOf = (controls: readonly AnyRec[], id: string, v: AnyRec): string | undefined => {
  const c = controls.find((x) => x.id === id)!;
  if (c.circuit && isPowered(v)) return POWER_LOCK_REASON;
  return c.lockedWhen?.(v) ?? undefined;
};

describe('FX2 Lesson 5', () => {
  it('EX-B-001 / CG-1-027: KEY line 1 names the circle the drawing shows, not a battery symbol', () => {
    assert.equal(LESSON_05.figure.key[0], 'Circle with + and −: the 5 V DC source');
    assert.doesNotMatch(JSON.stringify(LESSON_05.figure.key), /Battery symbol|plate/);
  });

  it('EX-B-002: Q1 describes an action the bench allows (probes placed with POWER OFF, then POWER ON is refused)', () => {
    const q = check(LESSON_05, 'e05_q1');
    assert.match(q.prompt, /with POWER OFF\. Someone turns POWER ON\./);
    assert.doesNotMatch(q.prompt, /moves the probes/);
    const off = { ...M5.START_05, meter: 'a_dc', red_lead: 'a_jack', probes: 'across_source' };
    assert.equal(lockOf(M5.CONTROLS_05, 'power', off), undefined, 'POWER can be turned on');
    assert.equal(M5.model05({ ...off, power: 'on' }).states[0], 'e05_short');
  });

  it('EX-B-003: pin 2 is signal + and pin 3 signal −, and crossed pins have a stated consequence', () => {
    assert.match(LESSON_05.points[5], /pin 2 carries signal \+ and pin 3 carries signal −/);
    assert.match(LESSON_05.points[5], /crossed still passes sound, but with its polarity flipped/);
    assert.ok(LESSON_05.figure.key.includes('1, 2, 3: the XLR pin numbers; 1 is the shield, 2 the signal +, 3 the signal −'));
  });

  it('EX-B-004 (D75): CABLE and FLEX are locked on the loop, PARALLEL R2 on the cable, each with its reason', () => {
    const loop = { ...M5.START_05 };
    const cable = { ...M5.START_05, probes: 'cable_1_1' };
    assert.equal(lockOf(M5.CONTROLS_05, 'cable', loop), M5.CABLE_LOCK_05);
    assert.equal(lockOf(M5.CONTROLS_05, 'flex', loop), M5.CABLE_LOCK_05);
    assert.equal(lockOf(M5.CONTROLS_05, 'parallel', loop), undefined);
    assert.equal(lockOf(M5.CONTROLS_05, 'cable', cable), undefined);
    assert.equal(lockOf(M5.CONTROLS_05, 'flex', cable), undefined);
    assert.equal(lockOf(M5.CONTROLS_05, 'parallel', cable), M5.PARALLEL_LOCK_05);
    // the locks are true: on the loop CABLE and FLEX change nothing, on the cable PARALLEL R2 changes nothing
    const same = (a: AnyRec, b: AnyRec) => JSON.stringify([a.states, a.bezel]) === JSON.stringify([b.states, b.bezel]);
    for (const probes of ['across_source', 'across_resistor', 'in_series']) {
      const v = { ...M5.START_05, meter: 'ohm', probes };
      assert.ok(same(M5.model05(v), M5.model05({ ...v, cable: 'd', flex: 'on' })), probes);
    }
    const c = { ...M5.START_05, meter: 'ohm', probes: 'cable_2_3' };
    assert.ok(same(M5.model05(c), M5.model05({ ...c, parallel: 'out' })));
  });

  it('EX-B-005: OL on BEEP for 1 kΩ is said of this meter, not of every meter', () => {
    assert.match(LESSON_05.points[4], /reads OL in this meter’s BEEP mode/);
  });

  it('EX-B-006: the through caption says a real cable reads a few tenths of an ohm', () => {
    assert.match(caption(LESSON_05, 'e05_cable_through'), /A real cable, read with the meter’s own leads, shows a few tenths of an ohm\./);
  });

  it('EX-B-007: e05_v_resistor no longer says R1 is the only part in the loop (it is reached with R2 IN)', () => {
    assert.ok(M5.model05({ ...M5.START_05, meter: 'v_dc', power: 'on' }).states.includes('e05_v_resistor'), 'R2 IN at START');
    assert.doesNotMatch(caption(LESSON_05, 'e05_v_resistor'), /only part in the loop/);
    assert.match(caption(LESSON_05, 'e05_v_resistor'), /nothing else in the loop takes a share of the voltage/);
  });

  it('EX-B-008: the screen guide line on A DC is exact (the VΩ JACK gives no number on A DC everywhere)', () => {
    const line = GUIDE_05.screen.changes[1];
    assert.match(line, /only IN SERIES with the red lead in the A JACK; with the red lead in the VΩ JACK it shows no number/);
    for (const probes of ['across_source', 'across_resistor', 'in_series', 'cable_1_1', 'cable_2_3'])
      for (const power of ['off', 'on']) {
        const m = M5.model05({ ...M5.START_05, meter: 'a_dc', red_lead: 'v_jack', probes, power });
        assert.equal(m.states[0], 'e05_jack_mismatch', `${probes} ${power}`);
      }
  });

  it('CG-1-028: the TRY IT intro is three short paragraphs', () => {
    const paras = LESSON_05.interaction.intro.split('\n\n');
    assert.equal(paras.length, 3);
    for (const p of paras) assert.ok(p.length < 300, `${p.length}`);
  });

  it('CG-1-029: the guide walks the cable half (bridge on A, apart and intermittent on C) and keeps the 5 mA ending', () => {
    const ids = LESSON_05.walkthrough.map((s: AnyRec) => s.id);
    assert.deepEqual(ids, ['v_dc', 'probes_source', 'power_on_5v', 'power_off_5v', 'probes_r1', 'ohm_with_r2', 'r2_out', 'cable_2_to_2', 'cable_2_to_3', 'cable_c', 'cable_3_to_3', 'flex_on', 'meter_into_loop', 'pick_a_dc', 'red_to_a', 'power_on_5ma']);
    let v: AnyRec = { ...M5.START_05 };
    const seen: string[] = [];
    for (const s of LESSON_05.walkthrough) {
      assert.equal(lockOf(M5.CONTROLS_05, s.target.control, v), undefined, `${s.id} allowed`);
      v = { ...v, [s.target.control]: s.target.value };
      seen.push(...M5.model05(v).states);
    }
    for (const st of ['e05_v_source', 'e05_cable_through', 'e05_cable_joined', 'e05_cable_apart', 'e05_cable_flex_drop', 'e05_a_series']) assert.ok(seen.includes(st), st);
    assert.equal(M5.model05({ ...M5.START_05, meter: 'ohm', parallel: 'out', probes: 'cable_2_3' }).bezel[0].v, '0 Ω');
    assert.equal(M5.model05({ ...M5.START_05, meter: 'ohm', parallel: 'out', probes: 'cable_3_3', cable: 'c', flex: 'on' }).bezel[0].v, 'OL');
  });

  it('ROUND 2: the guide reads the source’s 5 V first; every voltage NOTICE names what the meter shows', () => {
    const want: Record<string, [string, string]> = {
      v_dc: ['e05_v_off', '0 V'],
      probes_source: ['e05_v_off', '0 V'],
      power_on_5v: ['e05_v_source', '5 V'],
      power_off_5v: ['e05_v_off', '0 V'],
      probes_r1: ['e05_v_off', '0 V'],
      ohm_with_r2: ['e05_ohm_r1_r2', '500 Ω'],
    };
    let v: AnyRec = { ...M5.START_05 };
    for (const s of LESSON_05.walkthrough) {
      v = { ...v, [s.target.control]: s.target.value };
      const w = want[s.id];
      if (!w) continue;
      const m = M5.model05(v);
      assert.equal(m.states[0], w[0], s.id);
      assert.equal(m.bezel[0].v, w[1], s.id);
      assert.match(s.notice, new RegExp(`reads ${w[1]}`), s.id);
    }
    assert.equal(LESSON_05.walkthrough.at(-1).id, 'power_on_5ma');
    assert.ok(LESSON_05.walkthrough.length <= 16);
    assert.match(GUIDE_05.finish.walkIntro.next, /^You’ll read the source’s 5 V,/);
  });

  it('CG-1-031: Ω across the source gives its reason', () => {
    assert.match(caption(LESSON_05, 'e05_ohm_source'), /a real source, such as a battery or a supply with charge left inside it, can still hold a voltage of its own/);
  });

  it('CG-1-032: the minus sign is tied to the lower voltage, not the lower point on the drawing', () => {
    assert.match(caption(LESSON_05, 'e05_v_source'), /the red lead is on the point at the lower voltage/);
  });

  it('CG-1-033: interference and impedance are explained where used', () => {
    assert.match(LESSON_05.points[5], /interference \(unwanted noise picked up from outside\)/);
    assert.match(JSON.stringify(LESSON_05.details), /impedance \(its opposition to a changing signal\)/);
  });

  it('CG-1-034 (Lesson 5 part): the dot and the break use Lesson 2’s words; "amps", not "amperes"', () => {
    assert.ok(LESSON_05.figure.key.includes('Dot: a junction, where wires are joined'));
    assert.ok(LESSON_05.figure.key.some((k: string) => k.startsWith('Break with red ticks:')));
    assert.doesNotMatch(JSON.stringify(LESSON_05), /amperes/);
  });

  it('CG-2-008 (Lesson 5 twin): R2 is described as drawn, dim with its leads dashed', () => {
    assert.ok(LESSON_05.figure.key.includes('R2: the second 1 kΩ resistor; drawn dim, with its leads dashed, when PARALLEL R2 is OUT'));
  });
});

describe('FX2 Lesson 6', () => {
  const at = (v: AnyRec) => M6.model06({ ...M6.START_06, ...v });

  it('EX-B-009: a probe mismatch changes the voltages only, and the words say so', () => {
    const ok = at({ volts_div: '1_v' });
    for (const probe of ['x10_set_x1', 'x1_set_x10']) {
      const m = at({ volts_div: '1_v', probe, load: 'ohm_50' });
      assert.equal(bez(m, 'PERIOD'), bez(ok, 'PERIOD'));
      assert.equal(bez(m, 'FREQ'), bez(ok, 'FREQ'));
    }
    assert.match(caption(LESSON_06, 'e06_probe_mismatch_load'), /every voltage reading is wrong by a factor of ten: too small with a ×10 probe on a scope set to ×1, too large with a ×1 probe on a scope set to ×10/);
    assert.match(check(LESSON_06, 'e06_q2').choices[1].why, /every voltage reading is ten times too small/);
  });

  it('EX-B-010 / CG-2-001: RMS with the +2 V offset on DC coupling reads 2.121 V, and both lines say why', () => {
    const m = at({ volts_div: '1_v', offset: 'plus_2v' });
    assert.equal(bez(m, 'RMS'), '2.121 V');
    assert.ok(m.states.includes('e06_offset_dc'));
    assert.match(caption(LESSON_06, 'e06_offset_dc'), /RMS reads 2\.121 V: on DC coupling the scope’s RMS counts the steady \+2 V too/);
    assert.match(step(LESSON_06, 'offset_up').notice, /RMS reads 2\.121 V, because on DC coupling RMS counts the steady 2 V too/);
  });

  it('EX-B-011 / CG-2-002: the KEY puts the 50 Ω output resistance inside G; point 5 explains output resistance', () => {
    assert.ok(LESSON_06.figure.key.includes('G: the signal generator, a 1 kHz sine wave, 1 V peak with nothing connected; its 50 Ω output resistance sits inside it, in series with OUTPUT (not drawn)'));
    assert.match(LESSON_06.points[4], /output resistance \(a resistance inside it, in series with its output\)/);
  });

  it('CG-2-003: sine wave is explained at its first use in the points', () => {
    assert.match(LESSON_06.points[0], /a sine wave \(the smooth, evenly rounded wave the generator makes here\)/);
  });

  it('CG-2-004: the flag marked 1 and CH1 are named in Lessons 6 and 7', () => {
    const line = 'Flag marked 1 and center line: where 0 V sits for CH1 (channel 1, the scope input the probe feeds)';
    assert.equal(LESSON_06.figure.key[1], line);
    assert.equal(LESSON_07.figure.key[9], line);
    assert.match(GUIDE_06.screen.seeing[0], /CH1 \(channel 1, the scope input the probe feeds\), its 0 V at the flag marked 1\./);
  });

  it('CG-2-005: the tour ties PK-PK to peak to peak, and the guide lists the short form', () => {
    assert.match(LESSON_06.tour.find((t: AnyRec) => t.id === 't_screen').says, /PK-PK \(peak to peak\)/);
    assert.equal(GUIDE_06.finish.abbreviations['PK-PK'], 'peak to peak');
  });

  it('CG-2-006: task 4 is true in the state the walk ticks it (OFFSET +2 V on AC coupling)', () => {
    const m = at({ time_div: '0_2_ms', volts_div: '1_v', offset: 'plus_2v', coupling: 'ac', probe: 'x10_set_x10', load: 'ohm_50' });
    assert.equal(m.states[0], 'e06_load_50');
    assert.match(LESSON_06.task[3].text, /\(OFFSET 0 V, or COUPLING AC\)/);
  });

  it('CG-2-007: no "sweep" in the MODEL line', () => {
    assert.doesNotMatch(LESSON_06.model, /sweep/);
  });

  it('CG-2-008: the 50 Ω load is described as drawn (dim, lead dashed)', () => {
    assert.match(LESSON_06.figure.key[9], /drawn dim, with its lead dashed, when LOAD is OPEN/);
    const sheet = at({}).scene.sheet;
    assert.equal(sheet.parts.find((p: AnyRec) => p.id === 'rl').look, 'dim');
    assert.equal(sheet.wires.find((w: AnyRec) => w.id === 'w_load').look, 'missing');
  });

  it('CG-2-016 (Lesson 6 part): the intro says why LOAD changes with no POWER key', () => {
    assert.match(LESSON_06.interaction.intro, /This bench has no POWER key/);
    assert.equal(LESSON_06.interaction.controls.some((c: AnyRec) => c.id === 'power'), false);
  });
});

describe('FX2 Lesson 7', () => {
  const go = (v: AnyRec, id: string, x: string) => M7.settle07({ ...v, [id]: x }, id);
  const gain = (m: AnyRec) => m.bezel.find((b: AnyRec) => b.kNarrow === 'GAIN')?.v;

  it('EX-B-012: GAIN FROM TPn shows a number only after the test point before is read on the scope, same wave', () => {
    let v: AnyRec = { ...M7.START_07, job: '3', seen_3: '' };
    v = go(v, 'tool', 'scope');
    v = go(v, 'wave', 'square');
    v = go(v, 'test_point', 'tp3');
    assert.equal(gain(M7.model07(v)), '—', 'TP2 never read');
    v = go(v, 'test_point', 'tp2');
    v = go(v, 'test_point', 'tp3');
    assert.equal(gain(M7.model07(v)), '+12.04 dB');
    v = go(v, 'wave', 'sine');
    assert.equal(gain(M7.model07(v)), '—', 'TP2 read with SQUARE only');
    assert.match(GUIDE_07.screen.tryThis[0], /read TP2, then TP3/);
  });

  it('EX-B-013: twice the healthy peak stays under 4 divisions; JOB 3 never reaches the frame', () => {
    assert.deepEqual(['tp1', 'tp2', 'tp3', 'tp4'].map((tp) => M7.voltsPerDiv07(tp)), [1, 0.2, 0.5, 0.5]);
    for (const tp of ['tp3', 'tp4']) {
      const sc = M7.model07({ ...M7.START_07, job: '3', tool: 'scope', wave: 'square', test_point: tp }).scene.scope;
      assert.ok(Math.max(...sc.yDiv.map(Math.abs)) < 2, tp);
    }
    assert.match(LESSON_07.model, /sets its own VOLTS \/ DIV at each test point \(1 V, 200 mV, 500 mV and 500 mV at TP1 to TP4\)/);
  });

  it('EX-B-014: point 3 says AC coupling shows the signal centered on 0 V, and the scope does show that', () => {
    assert.match(LESSON_07.points[2], /shows only the signal, centered on the screen’s 0 V line/);
    const sc = M7.model07({ ...M7.START_07, tool: 'scope', test_point: 'tp3' }).scene.scope;
    assert.equal(sc.high, '+400 mV');
    assert.equal(sc.low, '−400 mV');
  });

  it('EX-B-015: TP4 flat proves a fault in the output stage, not an open path', () => {
    assert.match(caption(LESSON_07, 'e07_tp4_open'), /so the fault is between TP3 and TP4/);
    assert.match(step(LESSON_07, 'found_output').notice, /the fault is in the output stage\.$/);
    assert.doesNotMatch(caption(LESSON_07, 'e07_tp4_open') + step(LESSON_07, 'found_output').notice, /open path/);
  });

  it('CG-2-009 / CG-2-010: dB is taught from what the bench shows before the first dB readout the guide points at', () => {
    assert.match(LESSON_07.points[4], /0 dB means the same size, a plus sign means larger and a minus sign smaller/);
    const tp2 = step(LESSON_07, 'read_tp2');
    assert.match(tp2.notice, /GAIN FROM TP1 reads −13\.98 dB \(decibels\)/);
    assert.match(tp2.why, /0 dB means the same size, a plus sign larger and a minus sign smaller/);
    assert.match(caption(LESSON_07, 'e07_tp2'), /a minus sign means smaller/);
    assert.equal(GUIDE_07.finish.abbreviations.dB, 'decibels');
  });

  it('CG-2-011: the guide says the scope re-scales at TP2 and TP3', () => {
    assert.match(step(LESSON_07, 'read_tp2').notice, /drawn at 200 mV per division/);
    assert.match(step(LESSON_07, 'read_tp3').notice, /At 500 mV per division the trace looks shorter than at TP2/);
  });

  it('CG-2-012: the guide reads TP3 on METER DC (4.5 V) and again on the scope before TP4', () => {
    const ids = LESSON_07.walkthrough.map((s: AnyRec) => s.id);
    assert.deepEqual(ids.slice(3, 6), ['read_tp3', 'meter_tp3', 'scope_tp3']);
    let v: AnyRec = { ...M7.START_07 };
    for (const s of LESSON_07.walkthrough.slice(0, 5)) v = go(v, s.target.control, s.target.value);
    assert.equal(bez(M7.model07(v), 'DC'), '4.5 V');
  });

  it('CG-2-013: DC is written out as direct current; dB and RMS are listed', () => {
    assert.deepEqual(GUIDE_07.finish.abbreviations, { DC: 'direct current', dB: 'decibels', RMS: 'root mean square' });
  });

  it('CG-2-014: FOUND IT’s range names NO ANSWER and says what it does', () => {
    const c = LESSON_07.interaction.controls.find((x: AnyRec) => x.id === 'found');
    assert.equal(c.range, 'NO ANSWER / ATTENUATOR / GAIN STAGE / OUTPUT / NO FAULT');
    assert.match(c.note, /NO ANSWER takes your answer back/);
  });

  it('lead note: the generator’s 1 V is named as its peak in the KEY and the MODEL', () => {
    assert.match(LESSON_07.figure.key[0], /\(1 V peak\)/);
    assert.match(LESSON_07.model, /\(1 V peak\)/);
  });
});

describe('FX2 LEAD-LEN: the right answer is the single longest choice in at most one check per lesson', () => {
  for (const L of [LESSON_05, LESSON_06, LESSON_07]) {
    it(`Lesson ${L.num}`, () => {
      let longest = 0;
      for (const q of L.checks) {
        const lens = q.choices.map((c: AnyRec) => c.text.length);
        const max = Math.max(...lens);
        const right = q.choices.find((c: AnyRec) => c.id === q.correctId)!.text.length;
        if (right === max && lens.filter((n: number) => n === max).length === 1) longest++;
      }
      assert.ok(longest <= 1, `right answer longest in ${longest} checks`);
    });
  }
});

describe('FX2 ROUND 3 (second review, 2026-12-15)', () => {
  it('EX2-A-001: the PROBES-with-POWER-OFF rule is this bench’s rule, said so', () => {
    assert.match(step(LESSON_05, 'probes_source').why, /^On this bench, the probes are placed with POWER OFF\./);
    assert.match(step(LESSON_05, 'power_off_5v').why, /On this bench, PROBES moves only with POWER OFF\.$/);
    for (const s of LESSON_05.walkthrough) assert.doesNotMatch(s.why, /Where the probes go is changed only/, s.id);
  });
  it('EX2-A-005: the CABLE / FLEX lock reason says POWER OFF first', () => {
    assert.equal(M5.CABLE_LOCK_05, 'PROBES is on the loop, so no cable is being read. With POWER OFF, move PROBES to a CABLE position first.');
  });
  it('CG2-A-07: the off source on this bench gives 0 V; a real source can still hold a voltage', () => {
    assert.match(step(LESSON_05, 'power_off_5v').notice, /with POWER OFF, this bench’s source gives no voltage\./);
    assert.match(caption(LESSON_05, 'e05_ohm_source'), /a real source, such as a battery/);
  });
  it('CG2-A-08: meter_into_loop says the drawing goes back to the loop', () => {
    const i = LESSON_05.walkthrough.findIndex((s: AnyRec) => s.id === 'meter_into_loop');
    assert.equal(LESSON_05.walkthrough[i - 1].id, 'flex_on');
    assert.match(LESSON_05.walkthrough[i].notice, /^The drawing shows the loop again, now opened, with the meter filling the gap\. It reads OL/);
  });
  it('CG2-A-22: the control line names CABLE and FLEX, not "Both"', () => {
    const line = GUIDE_05.screen.control.find((l: string) => l.startsWith('PARALLEL R2'));
    assert.match(line, /CABLE and FLEX work only with PROBES on a CABLE position\.$/);
    assert.doesNotMatch(line, /Both/);
  });
  it('CG2-A-23: Lesson 6 intro, two sentences, no "small test signal"', () => {
    assert.match(LESSON_06.interaction.intro, /This bench has no POWER key: the generator runs for the whole lesson\. On a real bench, a 50 Ω load is put on a running generator like this one, so LOAD changes while it runs\./);
    assert.doesNotMatch(LESSON_06.interaction.intro, /small test signal/);
  });
  it('CG2-A-06: the decibel point keeps meaning and examples; the formula has its own card; the readout rule sits on TEST POINT', () => {
    assert.equal(LESSON_07.points[4], 'A gain is also written in decibels (dB). 0 dB means the same size, a plus sign means larger and a minus sign smaller: twice the voltage is +6.02 dB, half is −6.02 dB and one fifth is −13.98 dB.');
    const d = LESSON_07.details.find((x: AnyRec) => x.title === 'How the decibel number is worked out');
    assert.match(d.body[0], /20 times the base-10 logarithm of that ratio\. The base-10 logarithm of a number is the exponent that turns 10 into that number: the logarithm of 100 is 2, because 10 × 10 is 100\./);
    assert.match(d.body[1], /about \+6\.02 dB/);
    assert.ok(Math.abs(20 * Math.log10(2) - 6.02) < 0.005);
    const tp = LESSON_07.interaction.controls.find((c: AnyRec) => c.id === 'test_point');
    assert.match(tp.note, /from the test point just before it in the chain, once you have read that point on SCOPE with the same WAVE/);
  });
  it('CG2-A-25: e07_tp2 says "That matches" right after the readings', () => {
    assert.match(caption(LESSON_07, 'e07_tp2'), /sine wave\. That matches the prediction, so the attenuator works\. GAIN FROM TP1 gives the change in decibels: a minus sign means smaller\.$/);
  });
  it('CG2-A-26: read_tp2 says what the unchanged trace height means', () => {
    assert.match(step(LESSON_07, 'read_tp2').notice, /The trace looks as tall as at TP1, but it is now drawn at 200 mV per division, not 1 V\.$/);
  });
  it('EX2-A-009: e07_tp4_open says why there is no decibel number', () => {
    assert.match(caption(LESSON_07, 'e07_tp4_open'), /GAIN FROM TP3 shows no number: with no signal out, the ratio is 0, and a ratio of 0 has no decibel number\.$/);
  });
});

describe('FX2 ROUND 4 (second on-screen walk, 2026-12-15)', () => {
  it('WK2-A-6-01: the Lesson 6 seeing lines, short enough for 7 card lines at 375 wide (3 + 1 + 3, measured with the font)', () => {
    assert.deepEqual(GUIDE_06.screen.seeing, [
      'The scope screen: 10 divisions across by 8 up, and the trace of CH1 (channel 1, the scope input the probe feeds), its 0 V at the flag marked 1.',
      'Under it: TIME / DIV, coupling and the scope’s setting.',
      'Below, OUTPUT of G goes to the probe tip, marked with its factor, and REFERENCE to the clip. The 50 Ω load is dim, its lead dashed, while LOAD is OPEN.',
    ]);
    // A character cap that stands in for the measured wrap: 143 + 55 + 151 characters.
    assert.ok(GUIDE_06.screen.seeing.join(' ').length <= 360);
  });
  it('WK2-A-5-01: pick_a_dc names where the message is and quotes it', () => {
    const n = step(LESSON_05, 'pick_a_dc').notice;
    // R38 (2026-12-15, WK6-A-5-01): the block is below the screen and the guide never scrolls, so the NOTICE says where to scroll.
    assert.equal(n, 'The meter shows no number. Scroll the page to THE BENCH DOES NOT ALLOW THIS, under the display: it says “A DC reads current only through the A JACK”, and RED LEAD on the dock shows VΩ JACK.');
    const alert = LESSON_05.interaction.states.find((s: AnyRec) => s.id === 'e05_jack_mismatch').alert;
    assert.ok(alert.includes('A DC reads current only through the A JACK'), 'the quote is the panel’s own words');
  });
  it('WK2-A-7-02: the record tour card says it shows as many readings as fit and counts the rest', () => {
    const t = LESSON_07.tour.find((x: AnyRec) => x.id === 't_record').says;
    assert.match(t, /newest first, and counts any earlier ones that do not fit/);
    assert.doesNotMatch(t, /lists every reading/);
  });
  it('WK2-A-7-03 / 7-04: a test point read without the one before it gets e07_tp_alone, which says why GAIN FROM has no number', () => {
    const go = (v: AnyRec, id: string, x: string) => M7.settle07({ ...v, [id]: x }, id);
    const gain = (m: AnyRec): string => m.bezel.find((b: AnyRec) => String(b.k).startsWith('GAIN FROM'))?.v;
    let v: AnyRec = { ...M7.START_07, job: '2', seen_2: '' };
    v = go(v, 'tool', 'scope');
    v = go(v, 'wave', 'square');
    v = go(v, 'test_point', 'tp4');
    v = go(v, 'test_point', 'tp3');
    assert.deepEqual(M7.model07(v).states, ['e07_tp_alone']);
    assert.equal(gain(M7.model07(v)), '—');
    v = go(v, 'test_point', 'tp2');
    assert.deepEqual(M7.model07(v).states, ['e07_tp2'], 'TP1 was read on SCOPE SQUARE when TOOL and WAVE were set at TP1');
    v = go(v, 'test_point', 'tp3');
    assert.deepEqual(M7.model07(v).states, ['e07_tp3_ok'], 'TP2 now read: the comparison is real');
    v = go(v, 'wave', 'sine');
    assert.deepEqual(M7.model07(v).states, ['e07_tp_alone'], 'TP2 read with SQUARE only');
    const c = caption(LESSON_07, 'e07_tp_alone');
    assert.match(c, /GAIN FROM shows no number: the test point just before this one has not been read on SCOPE with this WAVE in this job\./);
    assert.doesNotMatch(c, /\d/, 'shown for every test point: no one case’s number');
  });
});

describe('FX2 round 5 (third on-screen walk, 2026-12-15)', () => {
  const at6 = (v: AnyRec) => M6.model06({ ...M6.START_06, ...v });
  it('WK3-A-6-01 / 6-02: TRY THIS items 2 and 3 name LOAD OPEN (and item 2 the probe setting); the guide ends on LOAD 50 Ω, where both differ', () => {
    const [, t2, t3] = GUIDE_06.screen.tryThis;
    assert.equal(t2, 'With LOAD OPEN, OFFSET at 0 V and ×10 PROBE, SCOPE ×10: VOLTS / DIV 0.2 V runs the wave off the top and bottom.');
    assert.equal(t3, 'With LOAD OPEN, ×1 PROBE, SCOPE ×10: peak to peak reads 20 V, ten times too large.');
    assert.equal(LESSON_06.walkthrough.at(-1).target.value, 'ohm_50');
    assert.ok(at6({ load: 'open', offset: 'zero', probe: 'x10_set_x10', volts_div: '0_2_v' }).states.includes('e06_off_screen'));
    assert.ok(!at6({ load: 'ohm_50', offset: 'zero', probe: 'x10_set_x10', volts_div: '0_2_v' }).states.includes('e06_off_screen'));
    assert.equal(bez(at6({ load: 'open', probe: 'x1_set_x10' }), 'PK-PK'), '20 V');
    // each item stays within the strip's 3 lines at 375 wide (Barlow Medium 13 pt, about 253 px: measured 3 and 2 lines)
    for (const t of [t2, t3]) assert.ok(t.length <= 115, t);
  });
  it('WK3-A-6-03: load_50 quotes only the printed PK-PK and RMS; the 500 mV peak is arithmetic from PK-PK', () => {
    const s = step(LESSON_06, 'load_50');
    assert.equal(s.notice, 'Peak to peak reads 1 V and RMS reads 353.6 mV, both half of their values with LOAD OPEN. The peak is half of the 1 V peak to peak: 500 mV.');
    const m = at6({ load: 'ohm_50', probe: 'x10_set_x10', coupling: 'ac' });
    assert.equal(bez(m, 'PK-PK'), '1 V');
    assert.equal(bez(m, 'RMS'), '353.6 mV');
    const open = at6({ load: 'open', probe: 'x10_set_x10', coupling: 'ac' });
    assert.deepEqual([bez(open, 'PK-PK'), bez(open, 'RMS')], ['2 V', '707.1 mV']);
  });
  it('WK3-A-7-01: a test point read again moves to the top of the record (newest first)', () => {
    const go = (v: AnyRec, id: string, x: string) => M7.settle07({ ...v, [id]: x }, id);
    let v: AnyRec = { ...M7.START_07, job: '2', seen_2: '' };
    v = go(v, 'tool', 'scope');
    v = go(v, 'wave', 'square');
    v = go(v, 'test_point', 'tp3');
    v = go(v, 'test_point', 'tp2');
    v = go(v, 'test_point', 'tp3');
    const toks = M7.seenTokens(v, '2');
    assert.equal(toks.at(-1), 'tp3.scope.square');
    assert.equal(toks.filter((t: string) => t === 'tp3.scope.square').length, 1, 'counted once');
    const rec = M7.model07(v).scene.record;
    assert.equal(rec.at(-1).tp, 'TP3', 'the present reading is the newest row');
    assert.equal(rec.length, toks.length);
    assert.match(LESSON_07.tour.find((x: AnyRec) => x.id === 't_record').says, /newest first/);
  });
});
