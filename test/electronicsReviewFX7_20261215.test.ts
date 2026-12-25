/**
 * FX7 2026-12-15: pins the review fixes on Lesson 20 "Systematic troubleshooting" and the final Cases A, B and C
 * (reviews EWREV_EX-F rows EX-F-001..014 and EWREV_CG-4 rows CG-4-001..004, 011, 013..017, 019).
 * The guide walk itself (CG-4-002) is pinned step by step in electronicsCaseE2_20261214 and E2Pass2; this file pins
 * the words and numbers each finding changed.
 * wording updated 2026-12-24, text audit
 */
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

type AnyRec = Record<string, any>;
const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const EW = '../src/screens/lab/electronics/';
const DIR = 'src/screens/lab/electronics';
const { LESSON_20 } = await import(`${EW}data/lesson20.ts`);
const { CASE_20 } = await import(`${EW}data/case20.ts`);
const { CASE_A } = await import(`${EW}data/caseA.ts`);
const { CASE_B } = await import(`${EW}data/caseB.ts`);
const { CASE_C } = await import(`${EW}data/caseC.ts`);
const { GUIDE_20 } = await import(`${EW}pages/guides/guide20.ts`);
const M20 = await import(`${EW}benches/case20Model.ts`);
const MC = await import(`${EW}benches/caseCModel.ts`);
const M_A = await import(`${EW}benches/caseAModel.ts`);
const M_B = await import(`${EW}benches/caseBModel.ts`);
const { bezelCellSaid } = await import('../src/screens/lab/rack/bezelRules.ts');
const EC = await import(`${EW}engine/caseC.ts`);
const { lessonProblems } = await import('./support/electronicsLessonChecks.ts');
const DF = await import('../src/screens/lab/rack/dockFit.ts');

const choice = (card: AnyRec, id: string): AnyRec => card.choices.find((c: AnyRec) => c.id === id)!;
const byId = (list: AnyRec[], id: string): AnyRec => list.find((c: AnyRec) => c.id === id)!;
const job = (def: AnyRec, id: string): AnyRec => def.jobs.find((j: AnyRec) => j.id === id)!;
const check = (id: string): AnyRec => LESSON_20.checks.find((q: AnyRec) => q.id === id)!;

describe('Lesson 20', () => {
  it('EX-F-001 / CG-4-001: the first key point puts the hazard check first, as the takeaway, the guide and every HAZARD CHECK do', () => {
    const p0: string = LESSON_20.points[0];
    assert.ok(p0.startsWith('Check for hazards before anything else.'));
    assert.ok(p0.indexOf('hazards') < p0.indexOf('confirm the symptom'));
    assert.match(LESSON_20.takeaway, /^Hazards first\. Then confirm the symptom/);
    assert.equal(LESSON_20.walkthrough[0].id, 'hazard_go_on');
  });

  it('EX-F-014: the simple things come before readings', () => {
    assert.match(LESSON_20.points[1], /^Check the simple things first: the settings, the cables and the power switch\. Then look before you measure/);
  });

  it('EX-F-002: the TP1 step names all three causes the scope cannot tell apart, and the meter step says the track is unbroken', () => {
    const s = (id: string) => LESSON_20.walkthrough.find((x: AnyRec) => x.id === id)!;
    assert.match(s('probe_tp1').why, /^Three causes still fit: a break in RV1’s track between TP1 and the wiper, an open wiper, or a short pulling TP2 to 0 V, at TP2 itself or at TP3 through C1\./);
    assert.match(s('power_off_ohms').notice, /so the track is unbroken\.$/);
    assert.match(s('power_off_ohms').why, /tell the three causes apart/);
  });

  it('EX-F-003: the MODEL line says Ω readings are shown settled, on the lesson and on the case, word for word', () => {
    // Round 3 (EX2-B-17): 10 µF through 1 MΩ is 10 s a time constant, so the creep lasts up to a minute.
    const line = 'Ω readings are shown once they settle: with C1 in the path, a real meter’s reading creeps for up to a minute first.';
    assert.ok(LESSON_20.model.includes(line));
    assert.ok(CASE_20.model.includes(line));
  });

  it('EX-F-004: dx_short_tp3 is ruled out by the scope record too', () => {
    assert.match(byId(CASE_20.diagnoses, 'dx_short_tp3').why, /C1 passes the test signal, so a TP2 that reads the signal rules out this short too\./);
  });

  it('CG-4-011: no quick check gives its answer away by length; each wrong choice stays wrong', () => {
    for (const q of LESSON_20.checks as AnyRec[]) {
      const right = choice(q, q.correctId).text.length;
      const others = q.choices.filter((c: AnyRec) => c.id !== q.correctId).map((c: AnyRec) => c.text.length);
      assert.ok(right <= Math.max(...others) + 10, `${q.id}: right ${right} against ${others.join('/')}`);
    }
    assert.equal(choice(check('e20_q1'), 'b_middle').text, 'TP2 or TP3, near the middle of the signal path.');
    assert.equal(choice(check('e20_q3'), 'c_find_cause').text, 'Leave the bigger fuse out and find what drew too much current.');
    assert.match(choice(check('e20_q3'), 'c_find_cause').why, /only a fuse of the type and rating the maker specifies ever goes back in\.$/); // C5, owner 2026-12-20
  });

  it('CG-4-011 (cases): no right answer is the longest choice by far on a diagnosis or action card', () => {
    for (const def of [CASE_20, CASE_A, CASE_B, CASE_C] as AnyRec[]) {
      const rights = new Set([...def.jobs.map((j: AnyRec) => j.diagnosisId), ...def.jobs.map((j: AnyRec) => j.actionId)]);
      for (const list of [def.diagnoses, def.actions] as AnyRec[][]) {
        const wrong = list.filter((c: AnyRec) => !rights.has(c.id)).map((c: AnyRec) => c.text.length);
        for (const c of list.filter((x: AnyRec) => rights.has(x.id))) assert.ok(c.text.length <= Math.max(...wrong) * 1.35, `${def.id} ${c.id}: ${c.text.length} against ${wrong.join('/')}`);
      }
    }
  });

  it('CG-4-002 / CG-4-013: the guide walks JOB 1 to passed; the screen guide says when each card opens', () => {
    assert.deepEqual(lessonProblems(LESSON_20), []);
    const ids = LESSON_20.walkthrough.map((s: AnyRec) => s.id);
    for (const id of ['log_tp4', 'log_tp2', 'log_tp1', 'log_wiper', 'pick_diagnosis', 'pick_action', 'relog_tp2', 'relog_tp4']) assert.ok(ids.includes(id), id);
    for (const id of ['pick_diagnosis', 'pick_action']) assert.equal(LESSON_20.walkthrough.find((s: AnyRec) => s.id === id).showMe, false, id);
    assert.deepEqual(LESSON_20.walkthrough.at(-1).target, { control: 'state', value: 'e20_job_passed' });
    for (const a of ['diagnosis', 'action']) assert.ok(M20.PAGE_ANCHORS_20.includes(a), a);
    const page = read(`${DIR}/pages/CasePage.tsx`);
    assert.match(page, /<Spot id=\{at\('diagnosis'\)\}>\s*<Section title="DIAGNOSIS">/);
    assert.match(page, /<Spot id=\{at\('action'\)\}>\s*<Section title="ACTION">/);
    assert.ok(GUIDE_20.screen.control.includes('The DIAGNOSIS card opens once every reading marked NEEDED is in the record; the ACTION card opens once the diagnosis is right.'));
  });
});

describe('the case page', () => {
  it('CG-4-014: the verify line does not say "once more"', () => {
    const page = read(`${DIR}/pages/CasePage.tsx`);
    assert.ok(page.includes("? 'The action is done. Take the readings marked CHECK AGAIN and log each one. The job is done only when the new readings show that the action worked.'"));
    // Lead, round 4 (walker WK2-D-21-02): a reading never taken before the action is tagged CHECK, not CHECK AGAIN.
    assert.ok(page.includes(": 'The action is done. Take the readings marked CHECK or CHECK AGAIN and log each one. The job is done only when the new readings show that the action worked.'"));
    assert.ok(page.includes("{e.id in p.before ? '  CHECK AGAIN' : '  CHECK'}"));
    assert.ok(page.includes('Still to check after the action: '));
    assert.doesNotMatch(page, /Still to check again/);
    assert.doesNotMatch(page, /CHECK AGAIN once more/);
  });

  it('CG-4-015: every case brief says what SHOULD is', () => {
    for (const def of [CASE_A, CASE_B, CASE_C] as AnyRec[]) assert.ok(def.brief.some((l: string) => /^The SHOULD readout beside each reading shows what a working .+ reads at the same spot\.$/.test(l)), def.id);
  });

  it('CG-4-016: a powered Case C reading the record does not take says which tool it does take, and the page shows it', () => {
    const m = MC.modelC({ tool: 'scope_ac', point: 'signal_in', power: 'on' }, 'cc_job_2', false);
    assert.equal(m.reading.evidenceId, null);
    assert.equal(m.reading.note, 'At SIGNAL IN and OUTPUT the service record takes the SPECTRUM. Tap TOOL and pick SPECTRUM.');
    assert.equal(MC.modelC({ tool: 'spectrum', point: 'rail', power: 'on' }, 'cc_job_1', false).reading.note, MC.NOTE_TAKES_SCOPE);
    assert.match(read(`${DIR}/pages/CasePage.tsx`), /reading\.evidenceId == null \? \(reading\.note \?\? NOT_A_RECORD_READING\)/);
  });
});

describe('Case A', () => {
  it('EX-F-005: JOB 3 needs the look at both clamps before its diagnosis, and its debrief says what the look showed', () => {
    const j = job(CASE_A, 'ca_job_3');
    for (const id of ['ca_sr_a', 'ca_sr_b']) assert.ok(j.required.includes(id), id);
    assert.match(j.debrief, /the jacket slid in end A’s clamp, while end B’s clamp gripped it/);
  });

  it('EX-F-006: the MODEL line says a real bend break flickers', () => {
    assert.match(CASE_A.model, /a real one often flickers between OL and a low reading as the cable moves/);
  });

  it('EX-F-007 / EX-F-008: the bend repair re-terminates all three pins; the open-pin repair allows a break inside the cable', () => {
    assert.equal(byId(CASE_A.actions, 'ca_act_fix3').text, 'Cut the cable back at end A past the bent length, solder all three wires to their pins again, tighten the strain relief clamp onto the jacket, then retest.');
    assert.match(job(CASE_A, 'ca_job_3').debrief, /soldered all three wires to their pins again/);
    assert.match(byId(CASE_A.actions, 'ca_act_fix2').text, /or replace the cable if both joints are good, then retest\.$/);
  });
});

describe('Case B', () => {
  it('EX-F-009: the clip-on-output why says the 0 V is already earthed', () => {
    assert.match(choice(CASE_B.hazard, 'cb_hz_clip_output').why, /this bench’s 0 V is already joined to earth ground through the generator’s ground/); // "earth ground": F-0015, 2026-12-16
  });

  it('EX-F-010: the level action tells the customer', () => {
    assert.match(byId(CASE_B.actions, 'cb_act_level').text, /^Tell the customer the source is set too high/);
    assert.match(job(CASE_B, 'cb_job_3').debrief, /told the customer the source was set too high/);
  });

  it('CG-4-017: the hot-input diagnosis says "flattens … (clipping)", never "clips"', () => {
    const t = byId(CASE_B.diagnoses, 'cb_dx_hot').text;
    assert.match(t, /flattens at its 4 V limit \(clipping\)\.$/);
    assert.doesNotMatch(t, /\bclips\b/);
  });
});

describe('Case C', () => {
  it('EX-F-011: JOB 2 is a high-pitched whine', () => {
    const j = job(CASE_C, 'cc_job_2');
    assert.match(j.symptom, /steady high-pitched whine/);
    assert.match(j.debrief, /steady high-pitched whine/);
  });

  it('EX-F-012: the 100 µF comes from a test of the removed capacitor, not from the record', () => {
    assert.match(job(CASE_C, 'cc_job_1').debrief, /a test of the removed capacitor showed it had dropped from 1000 µF to 100 µF/);
  });

  it('CG-4-019: the capacitor action has no bench-building talk', () => {
    assert.equal(byId(CASE_C.actions, 'cc_act_cap').text, 'With POWER off, replace the reservoir capacitor with one of the same capacitance and voltage rating, fitted the right way around. On a real unit this is work for a trained person.');
  });

  it('CG-4-003: the KEY and the TOOL note say how to read a spectrum and what a peak is there', () => {
    const key = CASE_C.figure.key.find((l: string) => l.startsWith('Spectrum:'));
    assert.match(key, /frequency runs across and level runs up/);
    assert.match(key, /a peak means one such line, not the top of a wave/);
    assert.match(CASE_C.controls.find((c: AnyRec) => c.id === 'tool').note, /On a spectrum, that line is called a peak\./);
  });

  it('EX-F-013 / CG-4-004: SPECTRUM at RAIL names the largest line, so the faulty rail reads as the larger ripple', () => {
    const rail = (job: string, repaired = false) => MC.modelC({ tool: 'spectrum', point: 'rail', power: 'on' }, job, repaired);
    const bad = rail('cc_job_1');
    const good = rail('cc_job_1', true);
    // Round 3: Case C's ripple model and its spectrum words are FX6's this round (lead ruling R14), so the counts,
    // levels and wording are pinned in FX6's tests; this pin keeps only what EX-F-013 asked for.
    const level = (variant: string) => EC.caseCReading({ variant, tool: 'spectrum', point: 'rail', powered: true }).largest.rmsVolts;
    assert.match(bad.bezel[1].sub, /^LARGEST \d/);
    assert.match(good.bezel[1].sub, /^LARGEST \d/);
    assert.ok(level('failed_capacitor') > 5 * level('nominal'), 'the faulty rail’s largest line is far larger than the healthy one’s');
    const l = (hz: number, v: number) => ({ hz, rmsVolts: v, db: 0 });
    assert.deepEqual(EC.largestLine([l(100, 1), l(200, 2), l(300, 2)]), l(200, 2));
    assert.equal(EC.largestLine([]), null);
  });
});

describe('round 3 (EWREV2_EX2-B, EWREV2_CG2-B)', () => {
  const step = (id: string): AnyRec => LESSON_20.walkthrough.find((x: AnyRec) => x.id === id)!;
  const state = (id: string): AnyRec => LESSON_20.interaction.states.find((x: AnyRec) => x.id === id)!;

  it('EX2-B-09: after the JOB 3 repair the drawing rings all three pins at end A and the clamp, as the action and the debrief say', () => {
    const MA = M_A;
    assert.deepEqual(MA.modelA(MA.START_A, 'ca_job_3', true).scene.reworked, { end: 'A', pins: [1, 2, 3], clampTightened: true });
    assert.match(byId(CASE_A.actions, 'ca_act_fix3').text, /solder all three wires to their pins again/);
  });

  it('EX2-B-16: the WIPER TO TRACK notice says which short reads 0 Ω', () => {
    assert.equal(step('wiper_track').notice, 'The meter reads OL (over limit): no connection from the wiper to the track. A short at TP2 would read 0 Ω here. A good RV1 reads 5 kΩ, even with a short at TP3, because C1 blocks the meter’s current.');
    assert.match(step('wiper_track').why, /^OL rules out both shorts/);
  });

  it('EX2-B-18: pick_action lands on "Repair made", whose caption claims no reading yet; at passed only "Job passed" shows', () => {
    assert.equal(step('pick_action').target.value, 'e20_verified');
    assert.equal(state('e20_verified').label, 'Repair made');
    assert.equal(state('e20_verified').caption, 'The repair is made. With POWER ON, TP2, TP3 and TP4 should now read 498.8 mV; the job is done once the readings marked CHECK AGAIN are logged again.');
    const jobOne = CASE_20.jobs[0];
    const at = (stage: string) => M20.lessonStates20({ stage, job: jobOne, v: { ...M20.START_20, power: 'off' }, reading: { evidenceId: null, display: '', refusal: null }, repaired: true, actionRefused: false });
    assert.equal(at('verify')[0], 'e20_verified');
    assert.ok(!at('passed').includes('e20_verified'));
    assert.equal(at('passed')[0], 'e20_job_passed');
  });

  it('EX2-B-19 / CG2-B-26 / CG2-B-27: Case A says when re-soldering pin 1 fits, never says "re-terminate", and says "good" joints', () => {
    assert.equal(byId(CASE_A.actions, 'ca_act_fix1').why, 'This fits a record where pin 1 reads OL from end to end, but only if the break is at a joint: a break inside the cable needs a new cable. Work on pin 1 does nothing for a fault on pin 2 or pin 3.');
    assert.doesNotMatch(read(`${DIR}/data/caseA.ts`), /re-terminat|joints are sound/);
  });

  it('CG2-B-23: SHOULD is explained where Lesson 20 first shows it, and in the brief', () => {
    assert.equal(step('power_on').notice, 'The scope on TP4 reads 0 V (volts): the output really is silent. SHOULD, beside it, gives what a working unit reads there: 498.8 mV (millivolts).');
    const firstShould = LESSON_20.walkthrough.findIndex((s: AnyRec) => /SHOULD/.test(s.notice + s.why + s.do));
    assert.equal(LESSON_20.walkthrough[firstShould].id, 'power_on');
    assert.ok(CASE_20.brief.includes('The SHOULD readout beside each reading shows what a working unit reads at the same spot.'));
  });

  it('CG2-B-24 / CG2-B-25: the last two WHY lines', () => {
    assert.match(step('relog_tp4').why, /reads; then the cause, the repair and the proof are all written down\.$/);
  });
});

describe('round 4 (EWWALK2_WK2-D)', () => {
  const step = (id: string): AnyRec => LESSON_20.walkthrough.find((x: AnyRec) => x.id === id)!;

  it('WK2-D-20-01: step 6 and step 7 say where the SIGNAL is lost, never that the fault must sit between TP1 and TP2', () => {
    assert.equal(step('probe_tp1').notice, 'TP1 reads 1 V: the test signal gets in. So the signal is lost between TP1 and TP2.');
    assert.equal(step('log_tp1').why, 'With 1 V at TP1 and 0 V at TP2 both in the record, the record itself shows that the signal is lost between those two test points.');
    assert.match(step('probe_tp1').why, /at TP3 through C1/);
    const all = JSON.stringify([LESSON_20.walkthrough, GUIDE_20.screen]);
    assert.doesNotMatch(all, /fault lies between TP1 and TP2|fault lies between those two test points/);
  });

  it('WK2-D-20-02: step 17’s WHY says why the retest ends at TP4 and does not repeat its NOTICE', () => {
    const s = step('retest_tp4');
    assert.equal(s.why, 'A good TP2 alone could still hide a second fault further along the path. TP4 is the output, where the owner reported no sound, so the retest ends there.');
    assert.doesNotMatch(s.why, /output is back/);
  });

  it('WK2-D-20-03: the spoken readouts say "1 volt", never "1 volts"', () => {
    const m = M20.model20({ tool: 'scope', probes: 'tp1', power: 'on' }, 'job_1', false);
    const said = m.bezel.map((b: AnyRec) => bezelCellSaid(b)).join(' | ');
    assert.doesNotMatch(said, /\b1 volts\b/);
    assert.match(said, /\b1 volt\b/);
    assert.equal(M20.spoken('498.8 mV'), '498.8 millivolts');
  });

  it('WK2-D-21-01: the FLEX label says where the bend is once', () => {
    for (const [flex, end] of [['bend_a', 'A'], ['bend_b', 'B']]) {
      const cell = M_A.modelA({ ...M_A.START_A, flex }, 'ca_job_1', false).bezel.find((b: AnyRec) => b.k === 'FLEX');
      assert.equal(bezelCellSaid(cell), `the cable is bent at ${end}, next to end ${end}’s connector`);
    }
  });

  it('WK2-D-22-01: the SHAPE label with no signal is a sentence', () => {
    const seen: string[] = [];
    for (const job of CASE_B.jobs as AnyRec[]) for (const point of ['tp1', 'tp2', 'tp3'])
      for (const v of [{ ...M_B.START_B, tool: 'scope', point, power: 'on' }, { ...M_B.START_B, tool: 'scope', point, power: 'off' }]) {
        const shape = M_B.modelB(v, job.id, false).bezel.find((b: AnyRec) => b.k === 'SHAPE');
        if (shape) assert.doesNotMatch(bezelCellSaid(shape), /wave is no signal/);
        if (shape?.v === 'NO SIGNAL') seen.push(bezelCellSaid(shape));
      }
    assert.ok(seen.length > 0 && seen.every((x) => x === 'the scope shows no signal'), seen.join(' | '));
  });
});

/* ── round 5 (third on-screen walk, EWWALK3_WK3-D) ───────────────────────── */

/** A TTF's advance widths, read straight from the font file (as answers1215_GB): the dock's real letters. */
function fontWidth(rel: string): (text: string, fs: number) => number {
  const b = readFileSync(join(ROOT, 'node_modules/@expo-google-fonts', rel));
  const t: Record<string, number> = {};
  for (let i = 0, n = b.readUInt16BE(4); i < n; i++) t[b.toString('latin1', 12 + i * 16, 16 + i * 16)] = b.readUInt32BE(20 + i * 16);
  const upm = b.readUInt16BE(t.head + 18);
  const nH = b.readUInt16BE(t.hhea + 34);
  const adv = (g: number) => b.readUInt16BE(t.hmtx + Math.min(g, nH - 1) * 4);
  let sub = -1;
  let fmt = 0;
  for (let i = 0, n = b.readUInt16BE(t.cmap + 2); i < n; i++) {
    const plat = b.readUInt16BE(t.cmap + 4 + i * 8);
    const enc = b.readUInt16BE(t.cmap + 6 + i * 8);
    const off = t.cmap + b.readUInt32BE(t.cmap + 8 + i * 8);
    const f = b.readUInt16BE(off);
    if (!((plat === 3 && (enc === 1 || enc === 10)) || plat === 0)) continue;
    if (f === 12 || (f === 4 && fmt !== 12)) {
      sub = off;
      fmt = f;
    }
  }
  const gid = (cp: number): number => {
    if (fmt === 12) {
      for (let i = 0, n = b.readUInt32BE(sub + 12); i < n; i++) {
        const o = sub + 16 + i * 12;
        if (cp >= b.readUInt32BE(o) && cp <= b.readUInt32BE(o + 4)) return b.readUInt32BE(o + 8) + (cp - b.readUInt32BE(o));
      }
      return 0;
    }
    const segX2 = b.readUInt16BE(sub + 6);
    const endO = sub + 14;
    const startO = endO + segX2 + 2;
    const deltaO = startO + segX2;
    const rangeO = deltaO + segX2;
    for (let i = 0; i < segX2; i += 2) {
      if (cp > b.readUInt16BE(endO + i)) continue;
      const start = b.readUInt16BE(startO + i);
      if (cp < start) return 0;
      const delta = b.readInt16BE(deltaO + i);
      const ro = b.readUInt16BE(rangeO + i);
      if (ro === 0) return (cp + delta) & 0xffff;
      const g = b.readUInt16BE(rangeO + i + ro + (cp - start) * 2);
      return g === 0 ? 0 : (g + delta) & 0xffff;
    }
    return 0;
  };
  return (text, fs) => {
    let w = 0;
    for (const ch of text) {
      const g = gid(ch.codePointAt(0) ?? 0);
      // A letter the font lacks (Ω in Share Tech Mono) comes from a fallback font: count it a generous 0.8 em.
      w += g > 0 ? (adv(g) / upm) * fs : 0.8 * fs;
    }
    return w;
  };
}

describe('FX7 round 5: Lesson 20 says where the SIGNAL is lost, never where the fault must sit (WK3-D-20-01)', () => {
  const step = (id: string): AnyRec => byId(LESSON_20.walkthrough, id);
  it('step 4 and step 5 WHY lines say where the signal is lost', () => {
    assert.equal(step('probe_tp2').why, 'TP2 sits near the middle of the path. A bad reading there means the signal is lost before TP2, so the reading at TP3 can wait.');
    assert.equal(step('log_tp2').why, 'Each logged reading rules causes in or out. With 0 V at TP2 in the record, anyone who reads the record can see that the signal is lost before TP2.');
  });
  it('the half-split point, the quick check and the help screen say the same', () => {
    assert.equal(
      LESSON_20.points[2],
      'Start in the middle of the signal path. A good reading there means the signal is lost after that point; a bad reading means it is lost before that point. Each reading rules causes in or out and halves the search again.',
    );
    assert.ok(JSON.stringify(LESSON_20.checks).includes('a good reading in the middle means the signal is lost after that point, and a bad one means it is lost before that point.'));
    assert.ok(JSON.stringify(GUIDE_20).includes('With POWER ON, if the signal no longer reaches a test point, that point reads 0 V while SHOULD shows the working value.'));
  });
  it('no Lesson 20 line places the fault from a reading (lesson, its states and the guide)', () => {
    const all = JSON.stringify([LESSON_20, GUIDE_20]);
    for (const bad of [/puts? the fault/, /fault lies (before|after|between)/, /past the fault/, /search is down to/, /fault first showed/]) assert.doesNotMatch(all, bad);
  });
});

describe('FX7 round 5: the caption quotes the printed figures and names their job (WK3-D-20-02)', () => {
  it('JOB 1 TP1 reads 1 V and JOB 2 TP2 reads 500 mV on the bench, as the caption says', () => {
    const st = byId(LESSON_20.interaction.states, 'e20_signal_lost');
    assert.equal(st.caption, 'One test point reads the signal (1 V at TP1 on JOB 1, 500 mV at TP2 on JOB 2) and the next one along reads 0 V. The signal is lost between those two points.');
    assert.equal(M20.model20({ tool: 'scope', probes: 'tp1', power: 'on' }, 'job_1', false).bezel[1].v, '1 V');
    assert.equal(M20.model20({ tool: 'scope', probes: 'tp2', power: 'on' }, 'job_2', false).bezel[1].v, '500 mV');
    assert.equal(M20.model20({ tool: 'scope', probes: 'tp2', power: 'on' }, 'job_1', true).bezel[1].v, '498.8 mV');
  });
});

describe('FX7 round 5: the retest WHY says what TP2 was (WK3-D-20-03)', () => {
  it('TP2 is the first test point along the path where the signal was missing', () => {
    const s = byId(LESSON_20.walkthrough, 'retest_tp2');
    assert.equal(s.why, 'TP2 is the first test point along the path where the signal was missing. A good reading there is the first sign that the new RV1 fixed the cause, not only the symptom.');
    assert.ok(s.why.length <= 240);
  });
});

describe('FX7 round 5: the case page NEXT line is true on every job (WK3-D-B-03)', () => {
  it('both verify-stage lines end "The job is done only when the new readings show that the action worked."', () => {
    const page = read(`${DIR}/pages/CasePage.tsx`);
    assert.ok(page.includes("? 'The action is done. Take the readings marked CHECK AGAIN and log each one. The job is done only when the new readings show that the action worked.'"));
    assert.ok(page.includes(": 'The action is done. Take the readings marked CHECK or CHECK AGAIN and log each one. The job is done only when the new readings show that the action worked.'"));
    assert.doesNotMatch(page, /The repair counts only/);
  });
});

describe('FX7 round 5: Case B dock, every key whole at 338, 353 and 375 (WK3-D-B-01)', () => {
  const OSWALD = fontWidth('oswald/600SemiBold/Oswald_600SemiBold.ttf');
  const MONO = fontWidth('share-tech-mono/400Regular/ShareTechMono_400Regular.ttf');
  // The verb glyph (▸ / ▪) is drawn in the system font at 12: allow 12 px, and 3.4 px for its space (generous).
  const GLYPH = 12;
  const SPACE = 3.4;
  const labelW = (s: string) => OSWALD(s, 12) + 0.5 * s.length; // DockButton styles.label: 12 pt, letterSpacing 0.5
  type K = { label: string; glyph?: boolean; value?: string; valueCounts?: boolean };
  const needOf = (k: K) =>
    DF.dockKeyNeed({
      chrome: 2 + 2 * DF.DOCK_KEY_PAD,
      labelBase: 12,
      label: labelW(k.label) + (k.glyph ? SPACE + GLYPH : 0),
      spaced: k.glyph ? labelW(`${k.label} `) : 0,
      spacedGlyph: k.glyph ? labelW(`${k.label} `) + GLYPH : 0,
      trackPx: (k.label.length + 1) * 0.5,
      lines: 1,
      valueBase: 14,
      value: k.valueCounts && k.value ? MONO(k.value, 14) : 0,
    });
  const label = (id: string): string => byId(CASE_B.controls, id).label;
  const optionsOf = (id: string): string[] => byId(M_B.CONTROLS_B, id).options.map((o: AnyRec) => o.label);
  // Every face the six keys can show: each option, or LOCKED (hazard first, POWER ON, CLIP with the meter).
  const faces = (id: string) => [...optionsOf(id), 'LOCKED'];
  const docks: K[][] = [];
  for (const job of ['JOB 1', 'LOCKED'])
    for (const tool of faces('tool'))
      for (const clip of faces('clip'))
        for (const power of faces('power'))
          docks.push([
            { label: 'JOB', glyph: true, value: job, valueCounts: true },
            { label: label('tool'), glyph: true, value: tool, valueCounts: true },
            { label: label('point'), glyph: true }, // a fader key: its value never asks for room (DockButton)
            { label: label('clip'), glyph: true, value: clip, valueCounts: true },
            { label: label('power'), glyph: true, value: power, valueCounts: true },
            { label: 'LOG READING' }, // the action key: label only
          ]);

  it('CLIP reads REF, the name the drawing and the hazard card give the reference point', () => {
    assert.deepEqual(optionsOf('clip'), ['REF', 'OUTPUT']);
    assert.equal(byId(CASE_B.controls, 'clip').range, 'REF / OUTPUT');
    const words = JSON.stringify(CASE_B);
    assert.doesNotMatch(words, /CLIP on REFERENCE|Only REFERENCE/);
    assert.match(words, /marked REF: 0 V/);
  });

  for (const screen of [338, 353, 375]) {
    it(`at ${screen} wide every dock face stays on one row and every key gets at least its need`, () => {
      const strip = screen - 16; // RackUnit dock: 8 px of faceplate each side
      for (const keys of docks) {
        const needs = keys.map(needOf);
        const row = DF.dockStripFit(needs, strip);
        const tag = `${screen}: ${keys.map((k) => k.value ?? k.label).join(' | ')}`;
        if (row == null) {
          const even = (strip - DF.DOCK_KEY_GAP * (keys.length - 1)) / keys.length;
          assert.ok(needs.every((n: number) => n <= even), tag);
          continue;
        }
        assert.equal(row.wrap, false, tag);
        row.widths.forEach((w: number, i: number) => assert.ok(w + 2 * (DF.DOCK_KEY_PAD - row.padX) + 0.01 >= needs[i], `${tag}: key ${i} ${w} < ${needs[i]}`));
        // LOG READING (last) draws at 9 pt or more in what its key leaves inside.
        const inner = row.widths[5] - 2 - 2 * row.padX;
        const fit = DF.dockLabelFit(12, labelW('LOG READING'), inner, 0, 0, 12 * 0.5, DF.LABEL_FIT_MARGIN_PX);
        assert.ok(fit.fs >= 9 && (fit.fs < 12 || labelW('LOG READING') <= inner), `${tag}: LOG READING at ${fit.fs} pt in ${inner.toFixed(2)} px`);
        if (screen === 375) assert.equal(row.padX, DF.DOCK_KEY_PAD, `${tag}: no tightened chrome at 375`);
      }
    });
  }
});
