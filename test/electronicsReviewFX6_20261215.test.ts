/**
 * Electronics Workbench lab: review fixes for Lessons 16, 17 and 19 (fixer FX6, 2026-12-15). Each block names the
 * review finding it pins (EWREV_EX-E.md, EWREV_CG-4.md in the shared notes).
 *   Lesson 16: one ripple number for one rail (the scope reads the charge-and-drain model Case C reads, the short
 *     formula is the note's prediction), the SPECTRUM view drawn and counted as Case C draws and counts its RAIL
 *     spectrum, the KEY lines for CH1 / CLIP and the spectrum, C1's marked value with its wear in words, the 9 V rail,
 *     the LOAD readout with POWER OFF, the regulator details card, the task lines.
 *   Lesson 17: the TOO HOT caption explains the rebuilt wave past the FS lines (and it does pass them), the MODEL line
 *     names real converters and the drawn samples' missing rounding, the TOO HOT task line, the symptom cards' words.
 *   Lesson 19: the V DC meter's 10 MΩ input (board D reads 0 V), the MODEL line, board B / D / F captions, R3's bands
 *     in words and on the KEY, task lines without the answers, the failed-part details card.
 *   Quick checks (CG-4-011): in each of the three lessons the right answer is the longest choice in at most one check.
 * Round 3 (EWREV2_EX2-B.md, EWREV2_CG2-B.md, EWWALK_WK-C.md; lead ruling R14): the scope and the spectrum of Lesson 16
 *   and Case C show the charge-and-drain model at EVERY size (psu.ts `model: 'charge_drain'`), the short formula only
 *   the note's prediction; every quoted number re-derived; the captions picked by case; the KEY says what the words
 *   above the spectrum are and what dB re 1 V means; hints in an order that can be done; Case C's words.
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

type AnyRec = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const EW = '../src/screens/lab/electronics/';
const DIR = 'src/screens/lab/electronics';
const P = await import(`${EW}engine/psu.ts`);
const E = await import(`${EW}engine/caseC.ts`);
const B = await import(`${EW}engine/board.ts`);
const PG = await import(`${EW}art/panels/geometry.ts`);
const LC = await import(`${EW}benches/caseCLayout.ts`);
const MC = await import(`${EW}benches/caseCModel.ts`);
const SG = await import(`${EW}art/schematic/geometry.ts`);
const M16 = await import(`${EW}benches/lesson16Model.ts`);
const M17 = await import(`${EW}benches/lesson17Model.ts`);
const M19 = await import(`${EW}benches/lesson19Model.ts`);
const { LESSON_16 } = await import(`${EW}data/lesson16.ts`);
const { LESSON_17 } = await import(`${EW}data/lesson17.ts`);
const { LESSON_19 } = await import(`${EW}data/lesson19.ts`);
const { CASE_C } = await import(`${EW}data/caseC.ts`);
const { GUIDE_16 } = await import(`${EW}pages/guides/guide16.ts`);

const at16 = (o: AnyRec) => M16.model16({ ...M16.START_16, ...o });
const on16 = (o: AnyRec) => at16({ power: 'on', ...o });
const cell = (m: AnyRec, k: string) => m.bezel.find((b: AnyRec) => b.k === k);
const state = (L: AnyRec, id: string) => L.interaction.states.find((s: AnyRec) => s.id === id);
const RAIL_SETTINGS: AnyRec[] = [];
for (const line of ['50_hz', '60_hz']) for (const fault of ['none', 'weak_cap']) for (const load of ['10_ma', '100_ma']) RAIL_SETTINGS.push({ line, fault, load });
const WIDTHS = [PG.NARROW_PANEL_W, PG.PHONE_PANEL_W];

/* ── Lesson 16 ───────────────────────────────────────────────────────────────────────────────────────────────── */

describe('Lesson 16: one ripple number for one rail (CG-4-005, EX-E-001, lead ruling 2)', () => {
  it('psu.rippleSpectrum gives Case C’s RAIL spectrum line for line (10 mA, 100 Hz, 1000 µF and 100 µF)', () => {
    for (const [variant, cf] of [['nominal', 1000e-6], ['failed_capacitor', 100e-6]] as const) {
      const a = P.rippleSpectrum({ loadAmps: 0.01, rippleHz: 100, capacitanceF: cf });
      const b = E.spectrumLines(variant, 'rail', true);
      assert.ok(a.ok && b.ok);
      assert.equal(a.lines.length, b.lines.length);
      a.lines.forEach((l: AnyRec, i: number) => assert.deepEqual([l.hz, l.rmsVolts], [b.lines[i].hz, b.lines[i].rmsVolts], `${variant} line ${i}`));
    }
  });
  it('the existing psu exports still return what Case C runs on (short formula and auto unchanged)', () => {
    const r = P.reservoirRipple({ loadAmps: 0.01, rippleHz: 100, capacitanceF: 100e-6 });
    assert.ok(r.ok);
    assert.equal(r.approxVpp, 1);
    assert.equal(Number(r.reportedVpp.toFixed(4)), 0.8545);
  });
  it('the RIPPLE view reads what Case C’s scope reads on the same rail: 854.5 mV for 100 µF at 10 mA and 100 Hz', () => {
    const c = E.pointVpp('failed_capacitor', 'rail', true);
    assert.ok(c.ok);
    const m = on16({ fault: 'weak_cap', line: '50_hz' });
    assert.equal(cell(m, 'P-P').v, '854.5 mV');
    assert.ok(Math.abs(c.vpp - 0.8545) < 5e-5);
    // Round 3 (R14): at small ripple too, the same charge-and-drain number as Case C's healthy rail.
    const n = E.pointVpp('nominal', 'rail', true);
    assert.ok(n.ok && Math.abs(n.vpp - 0.09531) < 5e-6);
    assert.equal(cell(on16({}), 'P-P').v, '95.31 mV');
    assert.equal(cell(on16({ line: '60_hz' }), 'P-P').v, '79.76 mV');
  });
  it('every reachable RIPPLE setting shows a number, a trace that fits the screen, FREQ and LOAD; the note gives the short formula', () => {
    for (const s of RAIL_SETTINGS) {
      const m = on16(s);
      const sc = m.scene.scope;
      assert.ok(sc.trace && !sc.withheld, JSON.stringify(s));
      assert.ok(Math.max(...sc.trace.v.map(Math.abs)) <= sc.vRange[1] + 1e-12, `${JSON.stringify(s)} fits at ${sc.voltsLabel}`);
      assert.equal(cell(m, 'FREQ').v, s.line === '50_hz' ? '100 Hz' : '120 Hz');
      assert.equal(cell(m, 'LOAD').v, s.load === '10_ma' ? '10 mA' : '100 mA');
      assert.match(sc.note, /^SHORT FORMULA PREDICTS \d/);
      assert.ok(!m.bezel.some((b: AnyRec) => b.sub === 'ROUGH'));
    }
    const big = on16({ fault: 'weak_cap', load: '100_ma', line: '50_hz' });
    assert.deepEqual([cell(big, 'P-P').v, big.scene.scope.voltsLabel, big.scene.scope.note], ['5.646 V', '1 V', 'SHORT FORMULA PREDICTS 10 V']);
  });
  it('no learner line of Lesson 16 or its screen guide still calls the short formula’s figure a reading, or says ROUGH', () => {
    const text = JSON.stringify(LESSON_16) + JSON.stringify(GUIDE_16.screen);
    assert.doesNotMatch(text, /ROUGH|no ripple number|shows no number|about ten times larger/);
    assert.match(LESSON_16.points[2], /predicts/);
    for (const id of ['e16_ripple_load', 'e16_weak_cap']) assert.match(state(LESSON_16, id).caption, /854\.5 mV at 100 Hz and 722\.4 mV at 120 Hz/);
  });
  it('the task lines reach e16_ripple_load (CG-4-006) and the SPECTRUM view (CG-4-003)', () => {
    const proofs = LESSON_16.task.flatMap((t: AnyRec) => t.proof);
    assert.ok(proofs.includes('e16_ripple_load'));
    assert.ok(proofs.includes('e16_spectrum_big'));
  });
});

describe('Lesson 16: the SPECTRUM view, Case C’s picture and numbers (CG-4-003, lead ruling 1)', () => {
  it('VIEW offers RIPPLE, SPECTRUM, REGULATOR; LINE and FAULT work in SPECTRUM; the panel is anchored ew.16.spectrum', () => {
    const view = M16.CONTROLS_16.find((c: AnyRec) => c.id === 'view');
    assert.deepEqual(view.options.map((o: AnyRec) => o.id), ['ripple', 'spectrum', 'regulator']);
    for (const id of ['line', 'fault']) assert.equal(M16.CONTROLS_16.find((c: AnyRec) => c.id === id).lockedWhen?.({ ...M16.START_16, view: 'spectrum' }) ?? null, null);
    assert.ok(M16.ANCHORS_16.includes('spectrum'));
    assert.match(read(`${DIR}/benches/lesson16.tsx`), /anchor: ewAnchor\(16, 'spectrum'\)/);
  });
  it('the same rail gives Case C’s lines, axis and run words: 18 peaks to 1.8 kHz healthy, 31 with the worn capacitor', () => {
    const axisC = MC.modelC({ tool: 'spectrum', point: 'rail', power: 'on' }, CASE_C.jobs[0].id, false).scene.instrument.axis;
    for (const [fault, variant, n] of [['none', 'nominal', 18], ['weak_cap', 'failed_capacitor', 31]] as const) {
      const sp = on16({ view: 'spectrum', fault, line: '50_hz' }).scene.spectrum;
      const lines = (E.spectrumLines(variant, 'rail', true) as AnyRec).lines.filter((l: AnyRec) => l.rmsVolts > E.CASE_C_NOISE_FLOOR_V);
      assert.equal(sp.peaks.length, n);
      assert.deepEqual(sp.peaks.map((p: AnyRec) => [p.hz, p.rmsVolts, p.db]), lines.map((l: AnyRec) => [l.hz, l.rmsVolts, l.db]));
      assert.deepEqual(sp.axis, axisC);
      assert.deepEqual(sp.floorLine, E.noiseFloorLine());
      assert.match(sp.runWords, /^\d+ PEAKS, LARGEST \d[\d.]* m?V AT 100 Hz$/);
    }
  });
  it('the readouts: PEAKS with its LARGEST line, FREQ where it stands, LOAD; the numbers the captions and guide quote', () => {
    const rows: [AnyRec, string, string, string][] = [
      [{ line: '50_hz' }, '18 PEAKS', 'LARGEST 22.45 mV', '100 Hz'],
      [{ line: '60_hz' }, '18 PEAKS', 'LARGEST 18.72 mV', '120 Hz'],
      [{ line: '50_hz', fault: 'weak_cap' }, '31 PEAKS', 'LARGEST 219.5 mV', '100 Hz'],
      [{ line: '60_hz', fault: 'weak_cap' }, '29 PEAKS', 'LARGEST 183.7 mV', '120 Hz'],
      [{ line: '50_hz', fault: 'weak_cap', load: '100_ma' }, '50 PEAKS', 'LARGEST 1.709 V', '100 Hz'],
      [{ line: '60_hz', fault: 'weak_cap', load: '100_ma' }, '49 PEAKS', 'LARGEST 1.495 V', '120 Hz'],
      [{ line: '50_hz', load: '100_ma' }, '31 PEAKS', 'LARGEST 219.5 mV', '100 Hz'],
      [{ line: '60_hz', load: '100_ma' }, '29 PEAKS', 'LARGEST 183.7 mV', '120 Hz'],
    ];
    for (const [o, v, sub, hz] of rows) {
      const m = on16({ view: 'spectrum', ...o });
      assert.deepEqual([cell(m, 'PEAKS').v, cell(m, 'PEAKS').sub, cell(m, 'FREQ').v], [v, sub, hz], JSON.stringify(o));
    }
    assert.equal(on16({ view: 'spectrum', line: '50_hz', fault: 'weak_cap', load: '100_ma' }).scene.spectrum.axis.maxDb, 20, 'a line above 0 dB lifts the top');
    const off = at16({ view: 'spectrum' });
    assert.deepEqual(off.states, ['e16_off']);
    assert.deepEqual(off.scene.spectrum.peaks, []);
  });
  it('the spectrum panel lays out clean at both phone widths from its least height to 300, and at 800 × 500 (1.6)', () => {
    const seen = new Set<string>();
    for (const s of RAIL_SETTINGS) {
      const sp = on16({ view: 'spectrum', ...s }).scene.spectrum;
      const key = JSON.stringify(sp);
      if (seen.has(key)) continue;
      seen.add(key);
      const sizes: [number, number, number][] = [...WIDTHS.flatMap((w) => Array.from({ length: 300 - PG.minHeight('graph') + 1 }, (_, i) => [w, PG.minHeight('graph') + i, 1] as [number, number, number])), [800, 500, 1.6]];
      for (const [w, h, ts] of sizes) {
        const g = LC.spectrumView(sp, w, h, ts);
        assert.deepEqual(PG.labelClashes(g.layout), [], `${JSON.stringify(s)} at ${w} × ${h} ts ${ts}`);
        for (const b of g.bands) assert.ok(g.layout.labels.some((l: AnyRec) => l.role === 'band' && l.text === b.label));
      }
    }
  });
  it('the KEY: CH1 and CLIP, the spectrum and the noise floor in Case C’s words; C1 named; one mark per line', () => {
    const key: string[] = LESSON_16.figure.key;
    assert.equal(key.length, 13);
    assert.match(key[1], /^C1, the capacitor/);
    assert.match(key[9], /^CH1 and CLIP: the probe on the rail and its reference clip on the return, 0 V$/);
    assert.match(key[10], /^Spectrum: frequency runs across and level runs up\. Each line that stands above the noise floor is one frequency present at the probe/);
    // Round 3 (WK-C-16-02, CG2-B-14): the words above the graph are the run's words, and dB re 1 V is explained.
    assert.match(key[10], /the words above the graph say how many lines stand there and give the largest line’s level and frequency\./);
    assert.doesNotMatch(key[10], /its frequency written above the graph/);
    assert.match(key[10], /The level scale is in dB re 1 V: 0 dB is a line of 1 V RMS \(root mean square\), −20 dB one of 100 mV, −40 dB one of 10 mV\.$/);
    // Round 3 (WK-C-16-01): the 5 V written at REG is its setting.
    assert.equal(key[4], 'REG: the regulator, with its IN, OUT and REF legs. The 5 V written at REG is the output the regulator is set for, not a reading');
    assert.match(key[10], /a peak: one frequency, not the top of a wave/);
    assert.equal(key[11], 'Noise floor: the uneven line below the middle of the spectrum, between about −66 and −72 dB. It shows the background noise every circuit has. Lines smaller than the noise floor are drawn dim, under the noise floor’s line.');
    assert.ok(CASE_C.figure.key.some((k: string) => k === key[11]), 'the noise floor line is Case C’s');
    const block = /const KEY_CELLS_16: readonly KeyCell\[\] = \[([\s\S]*?)\n\];/.exec(read(`${DIR}/benches/lesson16.tsx`))![1];
    const marks = block.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('//'));
    assert.deepEqual(marks.slice(-4), ["keySwatch('probe_scope'),", "panelSwatch('curve_a'),", "panelSwatch('curve_b'),", "panelSwatch('band'),"]);
    for (const view of ['ripple', 'spectrum', 'regulator']) for (const power of ['on', 'off']) assert.equal(at16({ view, power }).keyHere.length, 13);
    assert.deepEqual(on16({ view: 'spectrum' }).keyHere.slice(9), [true, true, true, true]);
    assert.deepEqual(on16({}).keyHere.slice(9), [true, false, false, false]);
  });
  it('a guide step reaches SPECTRUM from the weak-capacitor step, and its NOTICE’s 120 Hz, 240 Hz and 360 Hz are on the display', () => {
    const steps = LESSON_16.walkthrough;
    const i = steps.findIndex((s: AnyRec) => s.id === 'view_spectrum');
    assert.ok(i > steps.findIndex((s: AnyRec) => s.id === 'weak_cap'));
    assert.deepEqual(steps[i].target, { control: 'view', value: 'spectrum' });
    const words = on16({ view: 'spectrum', line: '60_hz', fault: 'weak_cap' }).scene.spectrum.peaks.map((p: AnyRec) => p.freqText);
    for (const hz of ['120 Hz', '240 Hz', '360 Hz']) assert.ok(words.includes(hz) && steps[i].notice.includes(hz), hz);
    assert.match(state(LESSON_16, 'e16_spectrum').caption, /not the top of a wave/);
  });
});

describe('Lesson 16: the drawing and the words around it (EX-E-002, -003, -004, CG-4-007, CG-4-020)', () => {
  it('C1 keeps its marked 1000 µF; the worn one carries "100 µF LEFT"; the rail carries 9 V with POWER ON (EX-E-002, -003)', () => {
    for (const s of RAIL_SETTINGS) {
      for (const power of ['on', 'off']) {
        const sh = at16({ power, ...s }).scene.sheet;
        assert.equal(sh.parts.find((p: AnyRec) => p.id === 'c1').value, '1000 µF');
        assert.equal(sh.tags.some((t: AnyRec) => t.text === '100 µF LEFT'), s.fault === 'weak_cap');
        assert.equal(sh.tags.some((t: AnyRec) => t.text === '9 V' && t.kind === 'volts'), power === 'on');
        for (const w of WIDTHS) assert.deepEqual(SG.labelClashes(SG.layoutSheet(sh, w, 148, 1)), [], `${JSON.stringify(s)} ${power} at ${w}`);
      }
    }
    assert.match(LESSON_16.model, /The rail charges to 9 V at each recharge/);
    assert.match(LESSON_16.figure.key[1], /100 µF LEFT: a worn C1 has only 100 µF left/);
  });
  it('the details card ties the ripple to the regulator: the lowest point of the ripple (EX-E-004)', () => {
    const card = LESSON_16.details.find((d: AnyRec) => d.title === 'Which voltage the regulator needs');
    assert.ok(card);
    // Round 3 (CG2-B-15): "dropout" is not used as an amount.
    assert.match(card.body.join(' '), /the lowest point of the ripple, not only the average, must stay above the output by at least the room the regulator needs \(2 V in this model\)\./);
    assert.doesNotMatch(card.body.join(' '), /the dropout above/);
  });
  it('LOAD with POWER OFF reads 0 mA with its setting under it, in every view (CG-4-020)', () => {
    for (const view of ['ripple', 'spectrum', 'regulator'])
      for (const load of ['10_ma', '100_ma']) {
        const c = cell(at16({ view, load }), 'LOAD');
        assert.deepEqual([c.v, c.sub], ['0 mA', `SET ${load === '10_ma' ? '10' : '100'} mA`]);
      }
  });
});

/* ── Lesson 17 ───────────────────────────────────────────────────────────────────────────────────────────────── */

describe('Lesson 17 (EX-E-005, -006, -007, CG-4-008, CG-4-012)', () => {
  it('TOO HOT: the dots stop at FS, the rebuilt wave passes the FS lines between them, and the caption says so', () => {
    for (const freq of ['1_khz', '3_khz']) {
      const s = M17.model17({ ...M17.START_17, level: 'too_hot', freq }).scene;
      const fs = s.fullScaleVolts;
      assert.ok(Math.max(...s.dots.v.map(Math.abs)) <= fs + 1e-9, `${freq}: the dots sit on FS`);
      assert.ok(Math.max(...s.rebuilt.v.map(Math.abs)) > fs + 0.05, `${freq}: the rebuilt wave passes FS`);
    }
    // Round 3 (CG2-B-18): the solid line is named as the rebuilt wave, the dots as the stored numbers.
    assert.match(state(LESSON_17, 'e17_too_hot').caption, /Between the dots the solid line, the wave rebuilt from them, can bulge past the FS lines; the dots are the numbers actually stored, and their flat rows are the clipping, written into the recording\./);
  });
  it('the MODEL line names real converters and the drawn samples’ missing rounding; point 3 names the common real cause', () => {
    assert.match(LESSON_17.model, /Real converters usually sample much faster first and do most of this filtering inside the converter chip/);
    assert.match(LESSON_17.model, /The samples are drawn without the converter’s rounding/);
    assert.match(LESSON_17.points[2], /wrong sample-rate or clock setting/);
  });
  it('a task line reaches LEVEL TOO HOT (CG-4-008)', () => {
    const t = LESSON_17.task.find((x: AnyRec) => x.id === 'e17_t3');
    assert.deepEqual(t.proof, ['e17_too_hot']);
    assert.match(t.text, /set LEVEL to TOO HOT/);
  });
  it('no symptom card names its own answer block (CG-4-012)', () => {
    assert.match(state(LESSON_17, 'e17_sym_overload').caption, /The recording level meter hits its top/);
    assert.match(state(LESSON_17, 'e17_sym_output').caption, /this interface distorts when its playback level is turned up/);
    for (const id of ['e17_sym_overload', 'e17_sym_overload_wrong', 'e17_sym_output']) assert.doesNotMatch(state(LESSON_17, id).caption, /converter’s meter|interface’s output/);
  });
});

/* ── Lesson 19 ───────────────────────────────────────────────────────────────────────────────────────────────── */

describe('Lesson 19 (EX-E-011 … -017, CG-4-009, CG-4-010)', () => {
  it('V DC with a real meter’s 10 MΩ input: board D’s TP3 reads 0 V, the other boards unchanged (EX-E-011)', () => {
    const vdc = (board: string, powered: boolean) => (B.boardReading({ board, tool: 'vdc', spot: 'tp3', powered }) as AnyRec).display;
    assert.deepEqual(['a', 'b', 'c', 'd', 'e', 'f'].map((b) => vdc(b, true)), ['4.5 V', '0 V', '4.5 V', '0 V', '4.5 V', '4.5 V']);
    assert.match(state(LESSON_19, 'e19_d_found').caption, /V DC at TP3 reads 0 V, where board C reads 4\.5 V/);
    assert.match(LESSON_19.model, /10 MΩ input/);
  });
  it('the MODEL line says what a missing bypass capacitor really shows (EX-E-012)', () => {
    assert.match(LESSON_19.model, /may show nothing at this light load, or it may let the chip break into oscillation \(a fast, unwanted swing of its own\)/);
  });
  it('board F ends stop, secure, report; board B names the real op-amp; the bottom layer has one track (EX-E-013, -014, -015)', () => {
    assert.match(state(LESSON_19, 'e19_f_found').caption, /stop work, switch the power off and leave it off, and report it\.$/);
    assert.match(state(LESSON_19, 'e19_b_found').caption, /a real op-amp’s output stops a little above 0 V/);
    assert.match(LESSON_19.walkthrough.find((s: AnyRec) => s.id === 'layer_bottom').notice, /with one track\./);
  });
  it('R3’s bands in words in its callout, as fitted (board A yellow), and a KEY line for the bands (EX-E-016, CG-4-010)', () => {
    const callout = (board: string) => M19.model19({ ...M19.START_19, board, select: 'r3' }).scene.selected.callout;
    assert.equal(callout('a').joins.at(-1), 'brown, black, yellow, gold');
    assert.equal(callout('c').joins.at(-1), 'brown, black, orange, gold');
    assert.match(LESSON_19.figure.key[10], /^R3’s bands: brown, black, orange means 1, 0 and three zeros, 10 kΩ\. Yellow in the third place means four zeros, 100 kΩ\./);
    assert.match(LESSON_19.figure.key[11], /^BOTTOM LAYER/);
  });
  it('the task lines ask for the search, not the answer: no number and no part to pick (CG-4-009)', () => {
    for (const t of LESSON_19.task) {
      assert.doesNotMatch(t.text, /\d|\bR3\b|\bU1\b|\bC2\b|\bC3\b|\bTP3\b|\bOL\b/, t.id);
      assert.match(t.text, /BOARD [A-F]/);
    }
  });
  it('a details card shows signs of a failed part, ending stop, secure, report (EX-E-017)', () => {
    const card = LESSON_19.details.find((d: AnyRec) => d.title === 'Signs of a failed part');
    assert.ok(card);
    assert.match(card.body.join(' '), /stop work, switch the power off and leave the board unplugged, and report it/);
  });
});

/* ── quick checks ────────────────────────────────────────────────────────────────────────────────────────────── */

describe('quick checks: the right answer is not the giveaway (CG-4-011)', () => {
  for (const L of [LESSON_16, LESSON_17, LESSON_19]) {
    it(`${L.id}: the right answer is the longest choice in at most one of the three checks`, () => {
      const longest = L.checks.filter((q: AnyRec) => {
        const right = q.choices.find((c: AnyRec) => c.id === q.correctId).text.length;
        return q.choices.every((c: AnyRec) => c.id === q.correctId || c.text.length < right);
      });
      assert.ok(longest.length <= 1, longest.map((q: AnyRec) => q.id).join(', '));
    });
  }
});

/* ── round 3 (lead ruling R14; EWREV2_EX2-B, EWREV2_CG2-B, EWWALK_WK-C) ─────────────────────────────────────────── */

describe('round 3: the charge-and-drain model at every size (ruling R14, EX2-B-02)', () => {
  const fmt = (v: number) => (v >= 1 ? `${Number(v.toPrecision(4))} V` : `${Number((v * 1000).toPrecision(4))} mV`);
  it("psu 'charge_drain' at small ripple: 95.31 mV and 79.76 mV against the formula's 100 mV and 83.33 mV; the wave closes each period", () => {
    for (const [hz, want, formula] of [[100, 0.09531, 0.1], [120, 0.07976, 0.08333]] as const) {
      const p = { loadAmps: 0.01, rippleHz: hz, capacitanceF: 1000e-6, model: 'charge_drain' as const };
      const r = P.reservoirRipple(p);
      assert.ok(r.ok);
      assert.ok(Math.abs(r.reportedVpp - want) < 5e-6, `${hz} Hz: ${r.reportedVpp}`);
      assert.ok(Math.abs(r.approxVpp - formula) < 5e-6);
      const w = P.rippleWave(p, 2 / hz, 4001);
      assert.ok(w.ok);
      assert.equal(w.model, 'simplified', 'never the instant-recharge sawtooth');
      assert.ok(Math.abs(w.volts[0] - w.volts[2000]) < 1e-9 && Math.abs(w.volts[0] - w.volts[4000]) < 1e-9, 'one period later the rail is where it was');
    }
  });
  it('every RIPPLE setting: P-P is the charge-and-drain value, always below the note’s short formula; the trace spans it', () => {
    for (const s of RAIL_SETTINGS) {
      const p = { loadAmps: s.load === '10_ma' ? 0.01 : 0.1, rippleHz: s.line === '50_hz' ? 100 : 120, capacitanceF: s.fault === 'weak_cap' ? 100e-6 : 1000e-6, model: 'charge_drain' as const };
      const r = P.reservoirRipple(p);
      const m = on16(s);
      assert.equal(cell(m, 'P-P').v, fmt(r.reportedVpp), JSON.stringify(s));
      assert.equal(m.scene.scope.note, `SHORT FORMULA PREDICTS ${fmt(r.approxVpp)}`);
      assert.ok(r.reportedVpp < r.approxVpp, `${JSON.stringify(s)}: the scope reads less than the formula`);
      const tr = m.scene.scope.trace.v as number[];
      assert.ok(Math.abs(Math.max(...tr) - Math.min(...tr) - r.reportedVpp) < 0.01 * r.reportedVpp + 1e-3);
    }
  });
  it('no learner line says the scope and the formula agree, or that the scope reads 100 mV or 83.33 mV', () => {
    const text = JSON.stringify(LESSON_16) + JSON.stringify(GUIDE_16.screen) + JSON.stringify(CASE_C);
    assert.doesNotMatch(text, /\bagree\b|scope reads 100 mV|scope reads 83\.33 mV|reads 100 mV|ripple reads 100 mV|read 100 mV/);
    assert.match(LESSON_16.points[2], /The formula assumes the capacitor refills in an instant, but the refill takes up part of each cycle, so the real ripple is always smaller than the prediction: only a little smaller while the ripple is small\./);
    assert.match(state(LESSON_16, 'e16_ripple_50').caption, /= 100 mV\. The scope reads a little less, 95\.31 mV peak to peak, repeating 100 times a second, because the capacitor refills during part of each cycle, not in an instant\.$/);
    assert.match(state(LESSON_16, 'e16_ripple_60').caption, /= 83\.33 mV\. The scope reads a little less, 79\.76 mV peak to peak, because the capacitor refills during part of each cycle, not in an instant\.$/);
    assert.match(LESSON_16.details[0].body[0], /the scope reads a little less than the formula predicts while the ripple is small compared with the 9 V rail: 95\.31 mV where the formula predicts 100 mV\.$/);
    assert.match(GUIDE_16.screen.teaches[0], /It assumes an instant refill, so the scope always reads less: a little less while the ripple is small, 95\.31 mV against 100 mV, and far less once the ripple is large\.$/);
    assert.match(LESSON_16.task[0].text, /95\.31 mV and 79\.76 mV peak to peak/);
  });
  it('the guide steps quote the scope’s numbers; the WHY names the formula’s and says the scope reads a little less', () => {
    const step = (id: string) => LESSON_16.walkthrough.find((s: AnyRec) => s.id === id);
    assert.match(step('power_on').notice, /it rises quickly at each recharge and sags in between\. The ripple reads 95\.31 mV peak to peak/);
    assert.match(step('power_on').why, /= 100 mV\. The scope reads a little less: the refill is not instant\.$/);
    assert.equal(step('line_60').notice, 'The ripple now repeats 120 times a second and reads 79.76 mV peak to peak, against 95.31 mV with LINE at 50 Hz.');
    assert.match(step('line_60').why, /= 83\.33 mV; the scope reads a little less\.$/);
    assert.match(step('weak_cap').notice, /against 79\.76 mV with FAULT at NONE/);
    for (const s of LESSON_16.walkthrough) assert.ok(s.notice.length <= 200 && s.why.length <= 240, s.id);
  });
});

describe('round 3: captions true for every case they show (EX2-B-01, EX2-B-03, CG2-B-13, WK-C-16-03)', () => {
  it('e16_beyond: each prediction named with its ripple frequency, both halves true', () => {
    assert.match(state(LESSON_16, 'e16_beyond').caption, /The short formula predicts 10 V at 100 Hz, more than the 9 V rail itself, and 8\.333 V at 120 Hz, nearly all of the 9 V rail, so here the short formula is no guide at all\.$/);
  });
  it('SPECTRUM: the model picks the caption by case; each figure named with its LINE and settings; no "compare heights" line', () => {
    for (const s of RAIL_SETTINGS) {
      const want = s.fault === 'none' && s.load === '10_ma' ? 'e16_spectrum' : s.fault === 'weak_cap' && s.load === '100_ma' ? 'e16_spectrum_huge' : 'e16_spectrum_big';
      assert.deepEqual(on16({ view: 'spectrum', ...s }).states, [want], JSON.stringify(s));
    }
    const big = state(LESSON_16, 'e16_spectrum_big').caption;
    assert.match(big, /With FAULT at WEAK CAPACITOR or with LOAD at 100 mA, the largest line reads 219\.5 mV RMS \(root mean square\) at 100 Hz with LINE at 50 Hz, or 183\.7 mV at 120 Hz with LINE at 60 Hz\./);
    assert.match(big, /With FAULT at NONE and LOAD at 10 mA, the largest line reads 22\.45 mV at 100 Hz or 18\.72 mV at 120 Hz\./);
    assert.match(big, /more of the multiples now reach above the noise floor\. Toward the right the lines sit too close together to tell apart at this size; PEAKS shows how many there are\.$/);
    assert.doesNotMatch(big, /not how many there are/);
    assert.match(state(LESSON_16, 'e16_spectrum_huge').caption, /the largest line reads 1\.709 V RMS \(root mean square\) at 100 Hz with LINE at 50 Hz, or 1\.495 V at 120 Hz with LINE at 60 Hz\./);
    // "more of the multiples": 31 against 18 at 100 Hz, 29 against 18 at 120 Hz.
    for (const line of ['50_hz', '60_hz']) {
      const n = (o: AnyRec) => on16({ view: 'spectrum', line, ...o }).scene.spectrum.peaks.length;
      assert.ok(n({ fault: 'weak_cap' }) > n({}) && n({ load: '100_ma' }) > n({}), line);
    }
  });
  it('view_spectrum’s NOTICE says FREQ reads 120 Hz, and it does (CG2-B-17)', () => {
    const st = LESSON_16.walkthrough.find((s: AnyRec) => s.id === 'view_spectrum');
    assert.match(st.notice, /the largest line stands at 120 Hz \(FREQ reads 120 Hz\), the ripple’s own frequency/);
    assert.equal(cell(on16({ view: 'spectrum', line: '60_hz', fault: 'weak_cap' }), 'FREQ').v, '120 Hz');
  });
});

describe('round 3: the guide’s hints and tour (WK-C-16-04, CG2-B-16)', () => {
  it('FAULT back to NONE (POWER OFF) comes before any POWER ON hint in every step’s kept rules', () => {
    for (const [id, st] of Object.entries(GUIDE_16.finish.steps) as [string, AnyRec][]) {
      const hints: string[] = (st.keep ?? []).map((k: AnyRec) => k.hint);
      const off = hints.findIndex((h) => /POWER OFF/.test(h));
      const on = hints.findIndex((h) => /^First, tap POWER and pick ON\.$/.test(h));
      if (off >= 0 && on >= 0) assert.ok(off < on, `${id}: ${hints.join(' / ')}`);
    }
    // round 4 (WK2-C-16-01): VIEW RIPPLE first, then FAULT NONE, which turns POWER OFF itself
    assert.match(GUIDE_16.finish.steps.line_60.keep[1].hint, /tap POWER and pick OFF/);
    assert.match(GUIDE_16.finish.steps.power_on.keep[1].hint, /tap POWER and pick OFF/);
  });
  it('the tour title promises only what its line says', () => {
    assert.equal(GUIDE_16.map.titles.t_readouts, 'THE SCOPE AND READOUTS');
    assert.doesNotMatch(LESSON_16.tour.find((t: AnyRec) => t.id === 't_readouts').says, /spectrum/i);
  });
  it('the screen guide quotes the round-3 numbers', () => {
    assert.match(GUIDE_16.screen.changes[0], /95\.31 mV at LINE 50 Hz and 79\.76 mV at LINE 60 Hz/);
    assert.match(GUIDE_16.screen.tryThis[0], /read P-P: 95\.31 mV, then 79\.76 mV, a little under the short formula’s 100 mV and 83\.33 mV\.$/);
    assert.match(GUIDE_16.screen.tryThis[2], /against 18\.72 mV with FAULT at NONE\.$/);
  });
});

describe('round 3: Lessons 17 and 19 (EX2-B-14, CG2-B-20)', () => {
  it('the alias symptom names the converter’s 8 kHz rate', () => {
    assert.equal(state(LESSON_17, 'e17_sym_alias').caption, 'SYMPTOM: The 8 kHz sample-rate setting has been checked and is right. A 5 kHz test tone goes in, and a 3 kHz pitch that was never played comes out instead.');
  });
  it('Lesson 19 q1’s wrong choices are bare names again', () => {
    const q1 = LESSON_19.checks.find((q: AnyRec) => q.id === 'e19_q1');
    assert.deepEqual(q1.choices.map((c: AnyRec) => c.text), ['A resistor.', 'A test point.', 'An integrated circuit (a chip).']);
  });
});

describe('round 3: Case C on the charge-and-drain rail (R14, EX2-B-04, CG2-B-14, -28, -29, -30, WK-C-16-02)', () => {
  it('the healthy rail: 95.31 mV peak to peak; its spectrum 18 peaks to 1.8 kHz, the largest, 22.45 mV, at 100 Hz', () => {
    assert.equal(E.caseCReading({ variant: 'nominal', tool: 'scope_ac', point: 'rail', powered: true }).display, '95.31 mV peak to peak');
    assert.equal(E.caseCReading({ variant: 'nominal', tool: 'spectrum', point: 'rail', powered: true }).display, '18 peaks, from 100 Hz to 1.8 kHz, the largest, 22.45 mV, at 100 Hz');
    const r = MC.modelC({ tool: 'spectrum', point: 'rail', power: 'on' }, CASE_C.jobs[0].id, false);
    assert.equal(r.scene.instrument.runWords, '31 PEAKS, LARGEST 219.5 mV AT 100 Hz');
  });
  it('the learner text quotes 95.31 mV for the healthy rail, the formula’s 100 mV only as the formula’s', () => {
    assert.match(CASE_C.model, /with a healthy 1000 µF reservoir capacitor the rail ripple reads 95\.31 mV peak to peak\. The simple ripple formula, load current ÷ \(ripple frequency × capacitance\), assumes the capacitor refills in an instant, so the formula predicts more: 100 mV peak to peak for 1000 µF, a little more than the bench reads, and 1 V peak to peak for a 100 µF capacitor, where the bench reads 854\.5 mV\./);
    const text = JSON.stringify(CASE_C.diagnoses) + JSON.stringify(CASE_C.actions) + JSON.stringify(CASE_C.jobs);
    assert.doesNotMatch(text, /100 mV/);
    assert.ok((text.match(/95\.31 mV/g) ?? []).length >= 5);
  });
  it('the KEY says what the words above the spectrum are and what dB re 1 V means; the TOOL note says a line is an RMS level', () => {
    const key = CASE_C.figure.key.find((l: string) => l.startsWith('Spectrum:'));
    assert.match(key, /The words above the graph name each line’s frequency, or, for a long run of lines, how many there are and the largest line’s level and frequency; lines under the floor are drawn dim\./);
    assert.doesNotMatch(key, /its frequency written above the graph/);
    assert.match(key, /The level scale is in dB re 1 V: 0 dB is a line of 1 V RMS \(root mean square\), −20 dB one of 100 mV, −40 dB one of 10 mV\. /);
    assert.match(CASE_C.controls.find((c: AnyRec) => c.id === 'tool').note, /On a spectrum, that line is called a peak\. A line’s level is the RMS \(root mean square\) size of that one frequency, so the ripple’s largest line reads smaller than the ripple’s peak-to-peak size on SCOPE AC\.$/);
    // and it does: 22.45 mV RMS against 95.31 mV peak to peak.
    const sp = E.caseCReading({ variant: 'nominal', tool: 'spectrum', point: 'rail', powered: true });
    const sc = E.caseCReading({ variant: 'nominal', tool: 'scope_ac', point: 'rail', powered: true });
    assert.ok(sp.largest.rmsVolts < sc.vpp);
  });
  it('SHOULD says what its level is, in PEAKS’s word: "LARGEST 22.45 mV" beside "LARGEST 219.5 mV" (WK2-C-23-01, round 4)', () => {
    const r = MC.modelC({ tool: 'spectrum', point: 'rail', power: 'on' }, CASE_C.jobs[0].id, false);
    const [, peaks, should] = r.bezel;
    assert.deepEqual([peaks.k, peaks.sub, should.k, should.v, should.sub], ['PEAKS', 'LARGEST 219.5 mV', 'SHOULD', '18 PEAKS', 'LARGEST 22.45 mV']);
  });
  it('the SPECTRUM bezel at 338, 353 and 375 wide: POINT whole by the kit’s estimate; the LARGEST lines whole at 11 pt in the real face (WK2-C-23-01, corrected in round 5)', () => {
    // Round 5 (WK3-C-23-01): the round-4 claim (9.7 pt at 338) rested on the kit's web shrink, which the third walk saw
    // not run. The lines are now sized to fit at 11 pt in the face they are drawn in: Share Tech Mono, 95 px for 16
    // characters at 11 px (0.54 em), measured on screen. The strip is taken 24 dp narrower than the panel (the walk's
    // measured 93 px text box at [6, 7, 7] puts it at 314 to 317 dp at 338), and cell widths floor to whole px (web).
    const total = MC.SPECTRUM_BEZEL_FLEX.reduce((a: number, b: number) => a + b, 0);
    const over: Record<number, number> = {};
    for (const W of [338, 353, 375]) {
      const strip = W - 24;
      let worst = -Infinity;
      for (const job of CASE_C.jobs) for (const point of ['rail', 'signal_in', 'output']) for (const repaired of [false, true]) {
        const m = MC.modelC({ tool: 'spectrum', point, power: 'on' }, job.id, repaired);
        m.bezel.forEach((b: AnyRec, i: number) => {
          const cellW = Math.floor((strip * MC.SPECTRUM_BEZEL_FLEX[i]) / total);
          // the kit's own value test (BezelReadouts fits): 0.6 em at 13.5 pt within the cell less its 16 px of padding
          assert.ok([...b.v].length * 13.5 * 0.6 <= cellW - 16, `${W}: ${b.k} "${b.v}" whole at 13.5 pt (its key line kept)`);
          if (b.sub) worst = Math.max(worst, [...b.sub].length * 11 * 0.54 - (cellW - 17));
        });
      }
      over[W] = Math.round(worst * 10) / 10;
    }
    // past the text box by at most 1.1 px at 338 on the narrowest strip the walk allows (inside the cell's 8 px of
    // padding, nothing cut; it was 2 px at [6, 7, 7]); clear at 353 and 375
    assert.ok(over[338] <= 1.1, `338: ${over[338]} px`);
    assert.ok(over[353] < 0 && over[375] < 0, JSON.stringify(over));
  });
});

/* ── round 4 (EWWALK2_WK2-C.md, the second on-screen walk) ─────────────────────────────────────────────────────── */

describe('round 4: Lesson 16’s hints can be done top to bottom from any bench state (WK2-C-16-01)', () => {
  type V = Record<string, string>;
  const C16: AnyRec[] = [...M16.CONTROLS_16];
  const byLabel = (label: string) => C16.find((c) => (c.label ?? c.id.toUpperCase()) === label);
  /** The "tap X and pick Y" actions of a hint, in order, as control and option ids. */
  const actions = (hint: string): [string, string][] =>
    [...hint.matchAll(/tap ([A-Z]+) and pick ([A-Z0-9][A-Za-z0-9 .]*?)(?= \(|,|\.$|$)/g)].map((m) => {
      const c = byLabel(m[1]!);
      assert.ok(c, `${hint}: no key ${m[1]}`);
      const o = c.options.find((x: AnyRec) => x.label === m[2]);
      assert.ok(o, `${hint}: ${m[1]} has no ${m[2]}`);
      return [c.id, o.id];
    });
  const tap = (v: V, id: string, value: string, why: string): V => {
    const lock = C16.find((c) => c.id === id).lockedWhen?.(v) ?? null;
    assert.equal(lock, null, `${why}: ${id} is locked at ${JSON.stringify(v)}`);
    return { ...v, [id]: value };
  };
  const ALL: V[] = [];
  for (const power of ['off', 'on']) for (const view of ['ripple', 'spectrum', 'regulator']) for (const load of ['10_ma', '100_ma'])
    for (const line of ['50_hz', '60_hz']) for (const fault of ['none', 'weak_cap']) for (const volts of ['9_v', '6_v']) ALL.push({ power, view, load, line, fault, volts });
  /** The guide's end state: every control where its last steps left it (the walker's ‹ BACK start). */
  const END: V = { power: 'on', view: 'regulator', volts: '6_v', load: '100_ma', fault: 'weak_cap', line: '60_hz' };

  for (const step of LESSON_16.walkthrough as AnyRec[]) {
    it(`${step.id}: the printed hints, then the step’s own DO, complete it from all ${ALL.length} states (the end state included)`, () => {
      const keep: AnyRec[] = GUIDE_16.finish.steps[step.id].keep ?? [];
      const holds = (v: V, k: AnyRec) => v[k.rule.param] === k.rule.eq;
      for (const start of [END, ...ALL]) {
        let v: V = { ...start };
        for (let guard = 0; ; guard++) {
          assert.ok(guard < 8, `${step.id}: the hints never settle from ${JSON.stringify(start)}`);
          const top = keep.find((k) => !holds(v, k)); // the shell prints the broken ones, live, in keep order
          if (!top) break;
          for (const [id, value] of actions(top.hint)) v = tap(v, id, value, `${step.id} hint "${top.hint}" from ${JSON.stringify(start)}`);
          assert.ok(holds(v, top), `${step.id}: doing "${top.hint}" does not make it true`);
        }
        // Already at the step's setting, the step is complete once its keeps hold (kit/guideFinish withKeptRules).
        if (v[step.target.control] !== step.target.value) v = tap(v, step.target.control, step.target.value, `${step.id} DO from ${JSON.stringify(start)}`);
        assert.equal(v[step.target.control], step.target.value);
        for (const k of keep) assert.ok(holds(v, k), `${step.id}: after the DO, "${k.hint}" no longer holds (from ${JSON.stringify(start)})`);
        // Round 5 (WK3-C-16-01): after every tap of the walk, the list the card prints asks for each tap once only.
        let w: V = { ...start };
        for (let guard = 0; guard < 12; guard++) {
          const printed = keep.filter((x) => !holds(w, x)).flatMap((x) => actions(x.hint).map(([id, value]) => `${id}=${value}`));
          assert.equal(new Set(printed).size, printed.length, `${step.id}: the list asks for a tap twice at ${JSON.stringify(w)}: ${printed.join(' / ')}`);
          const top = keep.find((x) => !holds(w, x));
          if (!top) break;
          const [id, value] = actions(top.hint).find(([i, val]) => w[i] !== val) ?? actions(top.hint)[0]!;
          w = tap(w, id, value, `${step.id} one tap of "${top.hint}"`);
        }
      }
    });
  }
  it('the FAULT hint turns POWER OFF itself, and VIEW comes before FAULT and POWER ON in every keep list', () => {
    const steps = GUIDE_16.finish.steps as Record<string, AnyRec>;
    assert.equal(steps.power_on.keep.find((k: AnyRec) => k.rule.param === 'fault').hint, 'First, tap POWER and pick OFF (setting FAULT back to NONE needs POWER OFF), then tap FAULT and pick NONE.');
    assert.equal(steps.line_60.keep.find((k: AnyRec) => k.rule.param === 'fault').hint, 'First, tap POWER and pick OFF (setting FAULT back to NONE needs POWER OFF), then tap FAULT and pick NONE.');
    for (const [id, st] of Object.entries(steps)) {
      const order = (st.keep ?? []).map((k: AnyRec) => k.rule.param);
      const at = (p: string) => order.indexOf(p);
      if (at('view') >= 0 && at('fault') >= 0) assert.ok(at('view') < at('fault'), id);
      if (at('view') >= 0 && at('power') >= 0) assert.ok(at('view') < at('power'), id);
      if (at('fault') >= 0 && at('power') >= 0) assert.ok(at('fault') < at('power'), id);
    }
  });
});

describe('round 4: the spectrum’s words say what is truly drawn (WK2-C-16-03/-05/-06, WK2-C-23-02/-03/-04, WK2-C-19-01)', () => {
  const FLOOR = 'Noise floor: the uneven line below the middle of the spectrum, between about −66 and −72 dB. It shows the background noise every circuit has. Lines smaller than the noise floor are drawn dim, under the noise floor’s line.';
  const SHADE = 'Light shading behind a line or a run of lines on the spectrum: the span that the blue words above the graph name.';
  const CROWD = 'Toward the right the lines sit too close together to tell apart at this size; PEAKS shows how many there are.';
  it('the noise floor KEY line, the same in both labs, gives the level it is truly drawn at (the floor line lies between −52 and −46 dB)', () => {
    assert.equal(LESSON_16.figure.key[11], FLOOR);
    assert.ok(CASE_C.figure.key.includes(FLOOR));
    const line = E.noiseFloorLine();
    const dbs = line.map((f: AnyRec) => f.db);
    // 500 µV is −66.02 dB re 1 V; the floor dips up to 6 dB under it
    assert.ok(Math.max(...dbs) <= -66 && Math.min(...dbs) >= -72.1, `${Math.min(...dbs)} to ${Math.max(...dbs)}`);
    // below the middle of the plot on both level scales the spectrum uses (−100 to 0: middle −50; −100 to +20: middle −40)
    for (const top of [0, 20]) for (const d of dbs) assert.ok(d < (top - 100) / 2, `${d} dB on −100 to ${top}`);
    for (const t of [...LESSON_16.figure.key, ...CASE_C.figure.key, ...GUIDE_16.screen.seeing]) assert.doesNotMatch(String(t), /low, uneven|along the bottom of the spectrum/);
    assert.match(GUIDE_16.screen.seeing.find((x: string) => x.startsWith('SPECTRUM view')), /\(the uneven background line below the middle of the plot\)/);
  });
  it('the shaded span the band words name has its KEY line and mark in both labs, lit with the spectrum only', () => {
    assert.equal(LESSON_16.figure.key[12], SHADE);
    assert.equal(CASE_C.figure.key[CASE_C.figure.key.length - 1], SHADE);
    for (const f of ['benches/lesson16.tsx', 'benches/caseC.tsx']) assert.match(read(`${DIR}/${f}`), /panelSwatch\('curve_b'\),\n  panelSwatch\('band'\),\n\];/, f);
    const job = CASE_C.jobs[0].id;
    const last = (m: AnyRec) => m.keyHere[m.keyHere.length - 1];
    assert.equal(last(MC.modelC({ tool: 'spectrum', point: 'rail', power: 'on' }, job, false)), true);
    assert.equal(last(MC.modelC({ tool: 'scope_ac', point: 'rail', power: 'on' }, job, false)), false);
    assert.equal(at16({ power: 'on', view: 'spectrum' }).keyHere[12], true);
    assert.equal(at16({ power: 'on', view: 'regulator' }).keyHere[12], false);
    // the shading IS drawn as the KEY line says: one band from the first line to the last, named by the run's words
    const ins = MC.modelC({ tool: 'spectrum', point: 'rail', power: 'on' }, job, false).scene.instrument;
    const sv = LC.spectrumView(ins, 338, 150, 1);
    assert.equal(sv.eachLabeled, false);
    assert.deepEqual(sv.bands.map((b: AnyRec) => b.label), [ins.runWords]);
    assert.ok(sv.bands[0].x0 < ins.peaks[0].hz && sv.bands[0].x1 > ins.peaks[ins.peaks.length - 1].hz);
  });
  it('where the lines crowd together the words say so (both Lesson 16 captions of a long run, Case C’s Spectrum KEY line)', () => {
    const cap = (id: string) => state(LESSON_16, id).caption as string;
    for (const id of ['e16_spectrum_big', 'e16_spectrum_huge']) assert.ok(cap(id).endsWith(` ${CROWD}`), id);
    assert.match(CASE_C.figure.key.find((k: string) => k.startsWith('Spectrum')), /In a long run, the lines toward the right sit too close together to tell apart at this size; PEAKS shows how many there are\.$/);
    // the spectrum bezel has the PEAKS cell the words name
    assert.equal(at16({ power: 'on', view: 'spectrum', fault: 'weak_cap' }).bezel[0].k, 'PEAKS');
    assert.equal(MC.modelC({ tool: 'spectrum', point: 'rail', power: 'on' }, CASE_C.jobs[0].id, false).bezel[1].k, 'PEAKS');
  });
  it('the RMS sentence is where the Case C learner reads it: the Spectrum KEY line', () => {
    assert.match(CASE_C.figure.key.find((k: string) => k.startsWith('Spectrum')), /A line’s level is the RMS size of that one frequency, so the ripple’s largest line reads smaller than the ripple’s peak-to-peak size on SCOPE AC\./);
  });
  it('the board’s words column is drawn flush left, one edge for every line (WK2-C-19-01)', () => {
    const src = read(`${DIR}/art/board/scene.tsx`);
    assert.match(src, /l\.role === 'column' \? \(\n\s*<Lbl key=\{l\.id\} x=\{l\.x\} [^>]*align="left"/);
  });
});

/* ── round 5 (EWWALK3_WK3-C.md, the third on-screen walk) ──────────────────────────────────────────────────────── */

describe('round 5: words and drawings that match the screen (WK3-C-16-01/-02/-03, -17-02, -19-01, -23-01/-02)', () => {
  it('the noise floor line points at no axis mark: the level labels printed change with the panel size (WK3-C-16-03, -23-02)', () => {
    const FLOOR = 'Noise floor: the uneven line below the middle of the spectrum, between about −66 and −72 dB. It shows the background noise every circuit has. Lines smaller than the noise floor are drawn dim, under the noise floor’s line.';
    assert.equal(LESSON_16.figure.key[11], FLOOR);
    assert.ok(CASE_C.figure.key.includes(FLOOR));
    // no line the learner reads names a dB mark of the axis
    const texts = [...LESSON_16.figure.key, ...CASE_C.figure.key, ...GUIDE_16.screen.seeing, ...LESSON_16.interaction.states.map((s: AnyRec) => s.caption)];
    for (const t of texts) assert.doesNotMatch(String(t), /dB mark|mark of the spectrum/, String(t));
    // why: the kit prints only some level labels, and which ones depends on the size (−60 is not always one)
    const labels = new Set<string>();
    for (const h of [120, 150, 200, 300]) {
      const sv = LC.spectrumView({ peaks: [], under: [], floorLine: E.noiseFloorLine(), axis: { minHz: 20, maxHz: 20000, minDb: -100, maxDb: 0 }, runWords: '' }, 338, h, 1);
      labels.add(sv.layout.yTicks.filter((t: AnyRec) => t.labeled).map((t: AnyRec) => t.v).join(','));
    }
    assert.ok(labels.size > 1 && [...labels].some((l) => !l.split(',').includes('-60')), [...labels].join(' | '));
  });
  it('step LINE 60’s FAULT hint asks for no POWER ON of its own (the shell adds that line): no tap is asked twice (WK3-C-16-01)', () => {
    const fault = GUIDE_16.finish.steps.line_60.keep.find((k: AnyRec) => k.rule.param === 'fault');
    assert.doesNotMatch(fault.hint, /pick ON/);
    assert.match(read(`${DIR}/pages/guides/guide16.ts`), /line_60: \{ doneLine: 'You set LINE to 60 Hz\.', keep: \[K\.ripple, K\.faultNone, K\.on, K\.load10\] \}/);
  });
  it('step WEAK CAPACITOR’s done line says what is so, true when FAULT already read WEAK CAPACITOR after ‹ BACK (WK3-C-16-02)', () => {
    assert.equal(GUIDE_16.finish.steps.weak_cap.doneLine, 'You have FAULT set to WEAK CAPACITOR.');
    // from the guide's end state, after the step's kept hints, the step holds with no tap on FAULT (whose key is locked)
    const END = { power: 'on', view: 'regulator', volts: '6_v', load: '100_ma', fault: 'weak_cap', line: '60_hz' };
    const after = { ...END, view: 'ripple', load: '10_ma' };
    assert.ok(M16.CONTROLS_16.find((c: AnyRec) => c.id === 'fault').lockedWhen(after));
    for (const k of GUIDE_16.finish.steps.weak_cap.keep) assert.equal((after as AnyRec)[k.rule.param], k.rule.eq);
    assert.equal(after.fault, 'weak_cap');
  });
  it('Lesson 17’s card names which symptom its RIGHT line answers (WK3-C-17-02)', () => {
    let v: AnyRec = { ...M17.START_17, view: 'blocks' };
    const right = ['filter', 'converter', 'clock', 'output'];
    for (let i = 0; i < 4; i++) {
      v = M17.settle17({ ...v, block: right[i] }, 'block');
      assert.equal(v.last, 'right', `${right[i]} answers symptom ${i + 1}`);
      const card = M17.model17(v).scene.card;
      assert.match(card.resultLine, /^LAST SYMPTOM: RIGHT, (ANTI-ALIAS FILTER|CONVERTER|CLOCK|OUTPUT STAGE)\.( TEST AT TP\d\.)?$/, card.resultLine);
      assert.ok([...card.resultLine].length * 10 * 0.6 <= PG.NARROW_PANEL_W - 14, 'one row at 338');
    }
  });
  it('Lesson 19: no return loop is drawn round a crack; the caption under the display says why (WK3-C-19-01)', () => {
    const open = M19.model19({ ...M19.START_19, board: 'd', layer: 'bottom', show: 'return_path', select: 'tp3' });
    assert.equal(open.scene.returnPath, null, 'no loop through the cracked track');
    assert.ok(open.states.includes('e19_return_open'));
    assert.equal(state(LESSON_19, 'e19_return_open').caption, 'On board D the crack leaves TP3’s return loop open: the copper between U1 and TP3 is broken, so no current can flow around the loop, and no return path is lit.');
    const loopKey = LESSON_19.figure.key.findIndex((k: string) => k.startsWith('Bright loop'));
    assert.equal(open.keyHere[loopKey], false, 'the bright loop KEY line is dim with no loop drawn');
    assert.match(open.summary, /The crack leaves this part’s return loop open/);
    // every loop that IS drawn is whole copper, on every board
    for (const board of ['a', 'b', 'c', 'd', 'e', 'f']) for (const select of M19.CONTROLS_19.find((c: AnyRec) => c.id === 'select').options.map((o: AnyRec) => o.id)) {
      const m = M19.model19({ ...M19.START_19, board, show: 'return_path', select });
      const rp = m.scene.returnPath;
      if (rp) assert.ok(rp.complete && rp.segments.every((s: AnyRec) => s.conducts), `${board}/${select}`);
      else assert.ok(m.states.includes('e19_return_open') || m.states.includes('e19_ohms_refused'), `${board}/${select}`);
      assert.equal(m.keyHere[loopKey], !!rp, `${board}/${select}`);
    }
    // a whole loop is still drawn where the copper is whole (board C, TP3)
    assert.ok(M19.model19({ ...M19.START_19, board: 'c', show: 'return_path', select: 'tp3' }).scene.returnPath?.complete);
  });
  it('the crack has no KEY line on purpose: it is the clue the learner finds, as the solder blob, the empty C2 pads and the backward C3 are (WK3-C-19-03)', () => {
    for (const k of LESSON_19.figure.key) assert.doesNotMatch(k, /crack|blob|solder|backward/i);
  });
});
