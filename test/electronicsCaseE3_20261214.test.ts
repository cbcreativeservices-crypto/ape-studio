/**
 * Electronics Workbench Lab: final Case B's service bench (group E3, builder BENCH-E3, 2026-12-14).
 *   src/screens/lab/electronics/engine/caseB.ts        the preamp's readings on the bench (new engine, on opamp.ts)
 *   src/screens/lab/electronics/benches/caseBModel.ts  the bench's pure half (CASE_B on pages/CasePage.tsx)
 *
 * Pins: the case standards and the flow wiring; the dock; the engine's every reading against the case header's TABLE,
 * its refusals, the Rf reading, Cin's corner; the model over EVERY job × control combination × repaired; the header
 * TABLE cell by cell through the model; each job WALKED to passed through pages/caseFlow.ts with the page's locks as
 * CasePage applies them; part actions refused with POWER ON; no give-away between jobs; every number the case text
 * quotes is one the bench prints.
 *
 * engine/caseB.ts reaches the Calculator Lab (extensionless imports), so this file registers the resolve hook
 * (common brief §5) and loads everything after it.
 */
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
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
const E = await import(`${EW}engine/caseB.ts`);
const OP = await import(`${EW}engine/opamp.ts`);
const { solveDc } = await import(`${EW}engine/network.ts`);
const { readMeter } = await import(`${EW}engine/meter.ts`);
const { CLIP_NOT_ON_REFERENCE_MESSAGE } = await import(`${EW}engine/scope.ts`);
const M = await import(`${EW}benches/caseBModel.ts`);
const F = await import(`${EW}pages/caseFlow.ts`);
const { CASE_B, STOP_CHOICE_ID } = await import(`${EW}data/caseB.ts`);
const { CASE_PART_ACTIONS } = await import(`${EW}data/caseParts.ts`);
const { NO_READING, fmtVolts } = await import(`${EW}engine/fmt.ts`);
const { isCapsLabel, POWER_LOCK_REASON } = await import(`${EW}bench/benchTypes.ts`);
const { caseProblems } = await import('./support/electronicsLessonChecks.ts');

type AnyRec = Record<string, any>;
type V = Record<string, string | number>;

const EVIDENCE_IDS = new Set(CASE_B.evidence.map((e: AnyRec) => e.id));
const JOB = (id: string) => CASE_B.jobs.find((j: AnyRec) => j.id === id)!;
const JOB_IDS: string[] = CASE_B.jobs.map((j: AnyRec) => j.id);
const control = (id: string) => M.CONTROLS_B.find((c: AnyRec) => c.id === id)!;
const optionIds = (id: string): string[] => control(id).options.map((o: AnyRec) => o.id);
const BAD_TEXT = /NaN|Infinity|undefined|null/;
const DASH = /—|–| - |→/;

/* ── the case header's reading TABLE: [before the action, after the right action] ── */

const TABLE: Record<string, Record<string, [string, string]>> = {
  cb_tp1: { cb_job_1: ['500 mV peak', '500 mV peak'], cb_job_2: ['500 mV peak', '500 mV peak'], cb_job_3: ['3 V peak', '500 mV peak'] },
  cb_tp2: { cb_job_1: ['500 mV peak', '500 mV peak'], cb_job_2: ['0 V, no signal', '500 mV peak'], cb_job_3: ['3 V peak', '500 mV peak'] },
  cb_tp3: {
    cb_job_1: ['2 V peak, clean', '1 V peak, clean'],
    cb_job_2: ['0 V, no signal', '1 V peak, clean'],
    cb_job_3: ['4 V peak, flattened at +4 V and −4 V', '1 V peak, clean'],
  },
  cb_rails: { cb_job_1: ['+5 V and −5 V', '+5 V and −5 V'], cb_job_2: ['+5 V and −5 V', '+5 V and −5 V'], cb_job_3: ['+5 V and −5 V', '+5 V and −5 V'] },
  cb_rf: { cb_job_1: ['30 kΩ', '10 kΩ'], cb_job_2: ['10 kΩ', '10 kΩ'], cb_job_3: ['10 kΩ', '10 kΩ'] },
};
const VARIANT: Record<string, [string, string]> = {
  cb_job_1: ['rf_30k', 'correct'],
  cb_job_2: ['input_coupling_open', 'correct'],
  cb_job_3: ['input_overdriven', 'correct'],
};
/** An evidence item's settings as the engine's input. */
const engineAt = (e: AnyRec) => ({ tool: e.at.tool, point: e.at.point, clip: e.at.clip ?? 'reference', powered: e.at.power === 'on' });

const allSettings = (): V[] => {
  const out: V[] = [];
  for (const tool of optionIds('tool')) for (const point of optionIds('point')) for (const clip of optionIds('clip')) for (const power of optionIds('power')) out.push({ tool, point, clip, power });
  return out;
};

/* ── a model of CasePage's locks and order of work (pages/CasePage.tsx) ───── */

class Page {
  jobId: string = CASE_B.jobs[0].id;
  v: V = { ...M.START_B };
  all: Record<string, AnyRec> = {};
  actionRefusal: string | null = null;
  get job(): AnyRec {
    return JOB(this.jobId);
  }
  get p(): AnyRec {
    return this.all[this.jobId] ?? F.EMPTY_JOB;
  }
  set p(next: AnyRec) {
    this.all = { ...this.all, [this.jobId]: next };
  }
  get stage(): string {
    return F.jobStage(CASE_B, this.job, this.p, M.STOP_B);
  }
  get powered(): boolean {
    return this.v.power === 'on';
  }
  view(): AnyRec {
    return M.modelB(this.v, this.jobId, this.p.repaired);
  }
  /** CasePage benchLock: the reason a bench control cannot move now, or null. */
  lock(id: string): string | null {
    if (this.stage === 'hazard') return 'hazard first';
    if (this.job.stopWork) return 'job ended';
    const c: AnyRec = control(id);
    if (c.circuit && this.powered) return POWER_LOCK_REASON;
    return c.lockedWhen?.(this.v) ?? null;
  }
  change(id: string, value: string | number): boolean {
    if (this.lock(id)) return false;
    this.actionRefusal = null;
    this.v = { ...this.v, [id]: value }; // the bench has no settle
    return true;
  }
  setJob(id: string): boolean {
    if (this.powered) return false; // JOB_POWER_LOCK
    this.jobId = id;
    this.v = { ...M.START_B };
    this.actionRefusal = null;
    return true;
  }
  logWhy(): string | null {
    const r = this.view().reading;
    if (this.stage === 'hazard') return 'hazard first';
    if (this.job.stopWork) return 'job ended';
    if (r.refusal) return r.refusal;
    if (r.evidenceId == null) return 'not a record reading';
    return null;
  }
  log(): string | null {
    if (this.logWhy()) return null;
    const r = this.view().reading;
    this.p = F.logReading(CASE_B, this.job, this.p, M.STOP_B, r.evidenceId, r.display);
    return r.evidenceId;
  }
  hazard(choice: string): void {
    this.p = F.pickHazard(this.p, choice);
  }
  diagnose(choice: string): void {
    this.p = F.pickDiagnosis(CASE_B, this.job, this.p, M.STOP_B, choice);
  }
  act(choice: string): void {
    const r = F.pickAction(CASE_B, this.job, this.p, M.STOP_B, choice, this.powered, M.PART_ACTIONS_B);
    this.actionRefusal = r.refusal;
    if (r.progress !== this.p) this.p = r.progress;
  }
  /** Moves the bench to an evidence item's settings the way a learner can under the locks (Ω: POWER OFF first; the
   *  scope: TOOL, then CLIP, TEST POINT, POWER last; V DC: TOOL, TEST POINT, POWER), then logs it. Returns the display
   *  the record now holds. */
  take(evidenceId: string): string {
    const at = CASE_B.evidence.find((e: AnyRec) => e.id === evidenceId)!.at;
    const order = at.tool === 'meter_ohms' ? ['power', 'tool', 'point'] : at.tool === 'scope' ? ['tool', 'clip', 'point', 'power'] : ['tool', 'point', 'power'];
    for (const k of order) if (k in at && this.v[k] !== at[k]) assert.ok(this.change(k, at[k]), `${this.jobId}: ${k} to ${at[k]} is allowed (${this.lock(k)})`);
    assert.equal(this.view().reading.evidenceId, evidenceId);
    assert.equal(this.log(), evidenceId, `${this.jobId}: ${evidenceId} logs`);
    return this.p.repaired ? this.p.after[evidenceId] : this.p.before[evidenceId];
  }
}

/* ══ tests ═════════════════════════════════════════════════════════════════ */

describe('Case B bench: data standards and the dock', () => {
  it('the case meets the lead checker; the flow wiring is sound; the part actions and the stop choice are the data’s', () => {
    assert.deepEqual(caseProblems(CASE_B), []);
    assert.deepEqual(F.caseFlowProblems(CASE_B, M.STOP_B, M.PART_ACTIONS_B), []);
    assert.deepEqual(M.PART_ACTIONS_B, CASE_PART_ACTIONS.case_b_preamp);
    assert.deepEqual([...M.PART_ACTIONS_B], ['cb_act_rf', 'cb_act_cin', 'cb_act_opamp']);
    assert.equal(M.STOP_B, STOP_CHOICE_ID);
    assert.equal(M.STOP_B, 'cb_hz_stop');
    assert.ok(CASE_B.jobs.every((j: AnyRec) => !j.stopWork), 'Case B has no stop-work job');
  });

  it('the dock is the case controls without JOB and LOG READING, in order; START is the header’s; labels keep unit case', () => {
    assert.deepEqual(
      M.CONTROLS_B.map((c: AnyRec) => c.id),
      CASE_B.controls.map((c: AnyRec) => c.id).filter((id: string) => id !== 'job' && id !== 'log'),
    );
    assert.deepEqual(M.START_B, { tool: 'scope', point: 'tp1', clip: 'reference', power: 'off' });
    assert.equal(M.INITIAL_PARAM_B, 'point');
    const range = (id: string) => CASE_B.controls.find((c: AnyRec) => c.id === id)!.range;
    for (const c of M.CONTROLS_B as AnyRec[]) {
      assert.ok(c.options.some((o: AnyRec) => o.id === M.START_B[c.id]), `START ${c.id}`);
      for (const o of c.options) {
        assert.ok(isCapsLabel(o.label), `${c.id} option label ${o.label}`);
        assert.ok(range(c.id).includes(o.label), `${c.id}: the data’s range prints ${o.label}`);
      }
      if (c.kind === 'keys') assert.ok(c.options.length >= 2 && c.options.length <= 6, c.id);
      if (c.kind === 'steps') assert.ok(c.options.length >= 5 && c.options.length <= 12, c.id);
      assert.ok(!c.circuit, `${c.id}: an instrument setting, a probe position or POWER, never a circuit change`);
    }
    assert.equal(control('point').kind, 'steps');
    for (const e of CASE_B.evidence) for (const [k, val] of Object.entries(e.at)) assert.ok(optionIds(k).includes(val as string), `${e.id} ${k}`);
  });

  it('CLIP is free with the scope and locked, with its reason, while TOOL is on a meter; OUTPUT stays selectable', () => {
    const clip: AnyRec = control('clip');
    assert.equal(clip.lockedWhen({ ...M.START_B }), null);
    assert.equal(clip.lockedWhen({ ...M.START_B, clip: 'output' }), null);
    for (const tool of ['meter_vdc', 'meter_ohms']) assert.equal(clip.lockedWhen({ ...M.START_B, tool }), M.CLIP_LOCK_B);
    assert.ok(!DASH.test(M.CLIP_LOCK_B) && /Tap TOOL and pick SCOPE/.test(M.CLIP_LOCK_B));
    for (const id of ['tool', 'point', 'power']) assert.equal(control(id).lockedWhen, undefined, `${id} is never locked by the bench`);
  });
});

describe('engine/caseB.ts', () => {
  it('reads the case header TABLE, every cell, before and after the right action', () => {
    for (const e of CASE_B.evidence) {
      for (const jobId of JOB_IDS) {
        for (const side of [0, 1] as const) {
          const r = E.caseBBench({ variant: VARIANT[jobId]![side], ...engineAt(e) });
          assert.ok(r.ok, `${e.id} ${jobId} ${side}`);
          assert.equal(r.display, TABLE[e.id]![jobId]![side], `${e.id} ${jobId} ${side ? 'after' : 'before'}`);
        }
      }
    }
  });

  it('every peak is opamp.ts caseBReadings’ own number; Rf reads CASE_B_PARAMS’ resistor; the rails are its rail volts', () => {
    for (const variant of E.CASE_B_VARIANTS) {
      const b = OP.caseBReadings(variant);
      assert.ok(b.ok);
      const at = (point: string) => E.caseBBench({ variant, tool: 'scope', point, clip: 'reference', powered: true });
      assert.equal(at('tp1').peakVolts, b.sourcePeakVolts);
      assert.equal(at('tp2').peakVolts, b.opInputPeakVolts);
      assert.equal(at('tp3').peakVolts, b.outputPeakVolts);
      assert.equal(at('tp3').shape, b.outputPeakVolts === 0 ? 'no_signal' : b.clips ? 'flattened' : 'clean');
      const rf = E.caseBBench({ variant, tool: 'meter_ohms', point: 'rf', clip: 'reference', powered: false });
      assert.ok(rf.ok);
      assert.equal(rf.ohms, OP.CASE_B_PARAMS[variant].rf);
      const rails = E.caseBBench({ variant, tool: 'meter_vdc', point: 'rails', clip: 'reference', powered: true });
      assert.deepEqual(rails.volts, [b.railVolts.high, b.railVolts.low]);
    }
    // The NUMBERS of the case text: 500 mV in at gain 2 gives 1 V; gain 4 gives 2 V; 3 V in asks for 6 V and stops at 4 V.
    const hot = OP.caseBReadings('input_overdriven');
    assert.ok(hot.ok);
    assert.deepEqual([hot.gainFromResistors, hot.demandPeakVolts, hot.outputPeakVolts, hot.clips], [2, 6, 4, true]);
    const j1 = OP.caseBReadings('rf_30k');
    assert.ok(j1.ok);
    assert.deepEqual([j1.gainFromResistors, j1.outputPeakVolts, j1.clips], [4, 2, false]);
  });

  it('METER V DC: 0 V at every test point and across RF on every job and either POWER; the rails read 0 V and 0 V with POWER OFF', () => {
    for (const variant of E.CASE_B_VARIANTS) for (const powered of [false, true]) {
      for (const point of ['tp1', 'tp2', 'tp3', 'rf']) {
        const r = E.caseBBench({ variant, tool: 'meter_vdc', point, clip: 'reference', powered });
        assert.ok(r.ok);
        assert.deepEqual(r.volts, [0]);
        assert.equal(r.display, '0 V');
      }
    }
    const off = E.caseBBench({ variant: 'correct', tool: 'meter_vdc', point: 'rails', clip: 'reference', powered: false });
    assert.equal(off.display, '0 V and 0 V');
  });

  it('the DC network solves, holds Rf alone between TP3 and the − input with POWER off, and is the same drawing on every job', () => {
    for (const variant of E.CASE_B_VARIANTS) for (const powered of [false, true]) {
      const c = E.caseBDcCircuit(variant, powered);
      assert.ok(!('ok' in c));
      const s = solveDc(c);
      assert.ok(s.ok, `${variant} ${powered}`);
      if (powered) {
        assert.equal(s.volts.v_pos, 5);
        assert.equal(s.volts.v_neg, -5);
        for (const n of ['tp1', 'tp2', 'tp3', 'in_minus']) assert.equal(s.volts[n], 0, n);
      }
    }
    assert.equal(E.caseBDcCircuit('nope', true).ok, false);
    assert.equal(E.caseBDcCircuit('correct', 'yes').ok, false);
    const parts = E.CASEB_SCHEMATIC.parts;
    assert.equal(parts.find((p: AnyRec) => p.id === 'rf').ohms, 10_000);
    assert.equal(parts.find((p: AnyRec) => p.id === 'rg').ohms, 10_000);
    assert.equal(parts.find((p: AnyRec) => p.id === 'rb').ohms, 100_000);
    assert.equal(parts.find((p: AnyRec) => p.id === 'cin').kind, 'open', 'a capacitor is an open for DC');
  });

  it('Cin with Rb: the corner is 1.592 Hz (Calculator Lab rcCutoff), far below the 1 kHz test signal', () => {
    const c = E.cinCorner();
    assert.equal(c.display, '1.592 Hz');
    const want = 1 / (2 * Math.PI * 100_000 * 1e-6);
    assert.ok(Math.abs(c.hz - want) <= 1e-6 * want);
    assert.ok(c.hz * 100 < E.CASEB_GEN_HZ);
  });

  it('the scope trace is the same wave as the readout: two cycles, the peak reached, the flattened wave at the ±4 V limit, inside the screen', () => {
    const t3 = E.caseBBench({ variant: 'input_overdriven', tool: 'scope', point: 'tp3', clip: 'reference', powered: true });
    assert.ok(t3.ok);
    assert.equal(t3.samples.length, E.CASEB_TRACE_POINTS);
    assert.equal(Math.max(...t3.samples), 4);
    assert.equal(Math.min(...t3.samples), -4);
    assert.ok(t3.samples.filter((x: number) => x === 4).length > 10, 'a flat top');
    assert.equal(t3.limitVolts, 4);
    assert.equal(t3.triggered, true);
    for (const variant of E.CASE_B_VARIANTS) for (const point of ['tp1', 'tp2', 'tp3']) {
      const r = E.caseBBench({ variant, tool: 'scope', point, clip: 'reference', powered: true });
      assert.ok(r.ok);
      const top = Math.max(...r.samples.map(Math.abs));
      assert.ok(top <= r.peakVolts + 1e-12 && top >= 0.99 * r.peakVolts, `${variant} ${point}: trace peak ${top} for ${r.peakVolts}`);
      assert.equal(r.voltsPerDiv, E.CASEB_VOLTS_PER_DIV[point], 'VOLTS / DIV is set per test point, the same on every job');
      assert.ok(top / r.voltsPerDiv <= 4, 'on screen');
      if (point === 'tp3') assert.ok(r.limitVolts / r.voltsPerDiv < 4, 'the limit lines sit inside the screen, never on its edge');
      assert.equal(r.triggered, r.peakVolts > 0);
      // POWER OFF: a flat 0 V line that rolls.
      const off = E.caseBBench({ variant, tool: 'scope', point, clip: 'reference', powered: false });
      assert.ok(off.ok);
      assert.equal(off.display, '0 V, no signal');
      assert.ok(off.samples.every((x: number) => x === 0));
      assert.equal(off.triggered, false);
    }
  });

  it('refuses in words: the clip on OUTPUT, the scope at RAILS or RF, Ω with POWER on, Ω away from RF, unknown settings', () => {
    for (const point of E.CASEB_POINTS) for (const powered of [false, true]) {
      const r = E.caseBBench({ variant: 'correct', tool: 'scope', point, clip: 'output', powered });
      assert.equal(r.reason, 'clip_not_on_reference', `${point}: the clip rule comes first`);
      assert.equal(r.message, CLIP_NOT_ON_REFERENCE_MESSAGE);
    }
    assert.equal(E.caseBBench({ variant: 'correct', tool: 'scope', point: 'rails', clip: 'reference', powered: true }).message, E.SCOPE_NOT_AT_RAILS);
    assert.equal(E.caseBBench({ variant: 'correct', tool: 'scope', point: 'rf', clip: 'reference', powered: true }).message, E.SCOPE_NOT_ACROSS_RF);
    const live = readMeter({ circuit: E.caseBDcCircuit('correct', true), mode: 'ohms', jack: 'v_ohm', connection: { across: ['tp3', 'in_minus'] }, powered: true });
    for (const point of E.CASEB_POINTS) {
      const r = E.caseBBench({ variant: 'rf_30k', tool: 'meter_ohms', point, clip: 'reference', powered: true });
      assert.equal(r.reason, 'ohms_on_powered', `${point}: Ω on a powered circuit comes first`);
      assert.equal(r.message, live.message, 'meter.ts’s own words');
      if (point !== 'rf') assert.equal(E.caseBBench({ variant: 'rf_30k', tool: 'meter_ohms', point, clip: 'reference', powered: false }).message, E.OHMS_ONLY_ACROSS_RF);
    }
    for (const bad of [{ variant: 'x' }, { tool: 'dmm' }, { point: 'tp9' }, { clip: 'chassis' }, { powered: 'yes' }]) {
      const r = E.caseBBench({ variant: 'correct', tool: 'scope', point: 'tp1', clip: 'reference', powered: true, ...bad } as any);
      assert.equal(r.ok, false);
      assert.equal(r.reason, 'bad_setting');
    }
    assert.equal(E.caseBBench(null as any).reason, 'bad_setting');
    for (const m of [E.SCOPE_NOT_AT_RAILS, E.SCOPE_NOT_ACROSS_RF, E.OHMS_ONLY_ACROSS_RF]) {
      assert.ok(!DASH.test(m) && !/\bsafe\b|simply|ensure|recommend/i.test(m), m);
    }
  });

  it('every variant × tool × point × clip × power is a finite reading or a refusal, never NaN', () => {
    for (const variant of E.CASE_B_VARIANTS) for (const tool of E.CASEB_TOOLS) for (const point of E.CASEB_POINTS) for (const clip of E.CASEB_CLIPS) for (const powered of [false, true]) {
      const r = E.caseBBench({ variant, tool, point, clip, powered });
      if (!r.ok) {
        assert.ok(r.message.length > 20);
        continue;
      }
      assert.ok(!BAD_TEXT.test(r.display) && r.display !== NO_READING);
      if (r.tool === 'scope') assert.ok(Number.isFinite(r.peakVolts) && r.samples.every(Number.isFinite));
      if (r.tool === 'meter_vdc') assert.ok(r.volts.every(Number.isFinite));
      if (r.tool === 'meter_ohms') assert.ok(Number.isFinite(r.ohms));
    }
  });
});

describe('benches/caseBModel.ts', () => {
  it('every job × control combination × repaired: 2 to 5 readouts, a short summary, no NaN, evidence of the case or none', () => {
    for (const jobId of [...JOB_IDS, 'job_x']) {
      for (const v of allSettings()) {
        for (const repaired of [false, true]) {
          const m = M.modelB(v, jobId, repaired);
          const tag = `${jobId} ${JSON.stringify(v)} ${repaired}`;
          assert.ok(m.bezel.length >= 2 && m.bezel.length <= 5, tag);
          for (const b of m.bezel) {
            assert.ok(b.k && b.k === b.k.toUpperCase(), tag);
            assert.ok(!BAD_TEXT.test(b.v) && !BAD_TEXT.test(b.vA11y ?? '') && !BAD_TEXT.test(b.sub ?? ''), `${tag} ${b.k}=${b.v}`);
          }
          assert.ok(m.summary.trim().length > 0 && !BAD_TEXT.test(m.summary), tag);
          assert.ok(m.summary.split(/(?<=\.)\s+/).length <= 3, `${tag}: one to three sentences: ${m.summary}`);
          assert.ok(!DASH.test(m.summary), `${tag}: ${m.summary}`);
          assert.ok(m.reading.evidenceId === null || EVIDENCE_IDS.has(m.reading.evidenceId), tag);
          assert.ok(!BAD_TEXT.test(m.reading.display), tag);
          if (m.reading.refusal) {
            assert.equal(m.reading.display, NO_READING, tag);
            assert.equal(m.reading.evidenceId, null, tag);
            assert.equal(m.scene.refused, true, tag);
            for (const b of m.bezel.slice(1)) assert.equal(b.v, NO_READING, `${tag}: a refused setup prints no number (${b.k})`);
          } else {
            assert.ok(m.summary.includes(M.sayB(m.reading.display)), `${tag}: the summary says the reading`);
          }
          assert.equal(m.keyHere.length, CASE_B.figure.key.length);
          if (m.reading.evidenceId) {
            const e = CASE_B.evidence.find((x: AnyRec) => x.id === m.reading.evidenceId)!;
            for (const [k, val] of Object.entries(e.at)) assert.equal(v[k], val, tag);
          }
          // The dashed output-limit lines are in the drawing only with the scope's trace at TP3.
          assert.equal(m.keyHere.at(-1), m.scene.instrument.kind === 'scope' && v.point === 'tp3' && !m.reading.refusal, tag);
        }
      }
    }
    assert.ok(CASE_B.figure.key.at(-1).startsWith('Dashed lines'));
  });

  it('the header TABLE through the model: every evidence position, each job, before and after the repair', () => {
    for (const e of CASE_B.evidence) {
      const v = { ...M.START_B, ...e.at };
      for (const jobId of JOB_IDS) {
        const before = M.modelB(v, jobId, false);
        assert.equal(before.reading.evidenceId, e.id);
        assert.equal(before.reading.refusal, null);
        assert.equal(before.reading.display, TABLE[e.id]![jobId]![0], `${e.id} ${jobId} before`);
        const after = M.modelB(v, jobId, true);
        assert.equal(after.reading.display, TABLE[e.id]![jobId]![1], `${e.id} ${jobId} after`);
      }
    }
    // The readouts at TP3 on JOB 3 and RAILS.
    const t3 = M.modelB({ ...M.START_B, point: 'tp3', power: 'on' }, 'cb_job_3', false);
    assert.deepEqual(t3.bezel.map((b: AnyRec) => [b.k, b.v]), [['POINT', 'TP3'], ['PEAK', '4 V'], ['SHAPE', 'FLATTENED'], ['SHOULD', '1 V']]);
    assert.ok(t3.summary.includes('4 volts peak, flattened at plus 4 volts and minus 4 volts'));
    const rails = M.modelB({ ...M.START_B, tool: 'meter_vdc', point: 'rails', power: 'on' }, 'cb_job_2', false);
    assert.deepEqual(rails.bezel.map((b: AnyRec) => [b.k, b.v]), [['POINT', 'RAILS'], ['+RAIL', '+5 V'], ['−RAIL', '−5 V'], ['SHOULD', '+5 V']]);
    assert.equal(rails.bezel[3].sub, '−5 V');
    const rf = M.modelB({ ...M.START_B, tool: 'meter_ohms', point: 'rf' }, 'cb_job_1', false);
    assert.deepEqual(rf.bezel.map((b: AnyRec) => [b.k, b.v]), [['POINT', 'RF'], ['Ω', '30 kΩ'], ['SHOULD', '10 kΩ']]);
  });

  it('positions that are not record readings: the scope with POWER OFF, V DC at a test point, the rails with POWER OFF', () => {
    const off = M.modelB({ ...M.START_B, point: 'tp2' }, 'cb_job_1', false);
    assert.deepEqual([off.reading.display, off.reading.evidenceId, off.reading.refusal], ['0 V, no signal', null, null]);
    assert.equal(off.scene.instrument.shape, 'no_signal');
    const vdc = M.modelB({ ...M.START_B, tool: 'meter_vdc', point: 'tp3', power: 'on' }, 'cb_job_3', false);
    assert.deepEqual([vdc.reading.display, vdc.reading.evidenceId], ['0 V', null]);
    const railsOff = M.modelB({ ...M.START_B, tool: 'meter_vdc', point: 'rails' }, 'cb_job_1', false);
    assert.deepEqual([railsOff.reading.display, railsOff.reading.evidenceId], ['0 V and 0 V', null]);
    // CLIP OUTPUT with the scope: selectable, refused in scope.ts's words, nothing to log.
    const clip = M.modelB({ ...M.START_B, clip: 'output', power: 'on' }, 'cb_job_1', false);
    assert.equal(clip.reading.refusal, CLIP_NOT_ON_REFERENCE_MESSAGE);
    assert.deepEqual(clip.scene.leads, { kind: 'scope', tip: 'tp1', clip: 'tp3' });
    // Ω with POWER ON: refused in meter.ts's words.
    const ohms = M.modelB({ ...M.START_B, tool: 'meter_ohms', point: 'rf', power: 'on' }, 'cb_job_1', false);
    assert.match(ohms.reading.refusal, /Turn POWER off first/);
    // An unknown job: no unit on the bench.
    assert.equal(M.modelB(M.START_B, 'job_x', false).reading.refusal, 'No unit is on the bench. Pick a JOB.');
  });

  it('the scene: the preamp as designed on every job, the leads where the settings put them, the repair only after it', () => {
    const scenes = JOB_IDS.map((j) => M.modelB(M.START_B, j, false).scene);
    for (const s of scenes) {
      assert.deepEqual(s.circuit, E.CASEB_SCHEMATIC.parts);
      assert.deepEqual(s.values, { cin: '1 µF', rb: '100 kΩ', rg: '10 kΩ', rf: '10 kΩ', railPos: '+5 V', railNeg: '−5 V', limitHigh: '+4 V', limitLow: '−4 V' });
      assert.equal(s.repair, null);
    }
    assert.deepEqual(
      JOB_IDS.map((j) => M.modelB(M.START_B, j, true).scene.repair),
      ['rf', 'cin', 'level'],
    );
    const rails = M.modelB({ ...M.START_B, tool: 'meter_vdc', point: 'rails' }, 'cb_job_1', false).scene;
    assert.deepEqual(rails.leads, { kind: 'meter', pairs: [['v_pos', 'ref'], ['v_neg', 'ref']] });
    const rf = M.modelB({ ...M.START_B, tool: 'meter_ohms', point: 'rf' }, 'cb_job_1', false).scene;
    assert.deepEqual(rf.leads, { kind: 'meter', pairs: [['tp3', 'in_minus']] });
    assert.deepEqual(rf.instrument, { kind: 'meter', mode: 'ohms', display: '30 kΩ', sub: 'ACROSS RF', refused: false });
    const parked = M.modelB({ ...M.START_B, point: 'rails' }, 'cb_job_1', false).scene;
    assert.deepEqual(parked.leads, { kind: 'scope', tip: null, clip: 'ref' });
    const t3 = M.modelB({ ...M.START_B, point: 'tp3', power: 'on' }, 'cb_job_3', false).scene.instrument;
    assert.equal(t3.limitVolts, 4);
    assert.equal(t3.voltsPerDiv, 2);
    assert.equal(t3.timePerDiv, 0.2e-3);
    assert.equal(M.modelB({ ...M.START_B, point: 'tp2', power: 'on' }, 'cb_job_3', false).scene.instrument.limitVolts, null, 'the output limit is drawn at TP3 only');
  });

  it('NO GIVE-AWAY: two jobs look identical wherever their readings agree, and differ only at a spot that shows the fault', () => {
    const expect: Record<string, string[]> = {
      // (CLIP does nothing with the meter, so Ω across RF differs at either CLIP position.)
      'cb_job_1|cb_job_2': ['meter_ohms/rf/output/off', 'meter_ohms/rf/reference/off', 'scope/tp2/reference/on', 'scope/tp3/reference/on'],
      'cb_job_1|cb_job_3': ['meter_ohms/rf/output/off', 'meter_ohms/rf/reference/off', 'scope/tp1/reference/on', 'scope/tp2/reference/on', 'scope/tp3/reference/on'],
      'cb_job_2|cb_job_3': ['scope/tp1/reference/on', 'scope/tp2/reference/on', 'scope/tp3/reference/on'],
    };
    for (const [pair, want] of Object.entries(expect)) {
      const [ja, jb] = pair.split('|') as [string, string];
      const differ: string[] = [];
      for (const v of allSettings()) {
        const a = M.modelB(v, ja, false);
        const b = M.modelB(v, jb, false);
        if (a.reading.display === b.reading.display) assert.deepEqual(a, b, `${pair} ${JSON.stringify(v)}`);
        else differ.push(`${v.tool}/${v.point}/${v.clip}/${v.power}`);
      }
      assert.deepEqual(differ.sort(), want, pair);
      // Each differing spot is one of the record's readings, where the fault shows.
      for (const d of differ) {
        const [tool, point, clip, power] = d.split('/');
        assert.ok(M.evidenceAtB({ tool, point, clip, power }), d);
      }
    }
    // At START every job shows the same bench.
    const [a, b, c] = JOB_IDS.map((j) => M.modelB(M.START_B, j, false));
    assert.deepEqual(a, b);
    assert.deepEqual(a, c);
  });
});

describe('Case B on the case page: every job walked through caseFlow with the model’s readings', () => {
  const walk = (jobId: string, pg = new Page()): Page => {
    if (pg.jobId !== jobId) assert.ok(pg.setJob(jobId));
    const job = JOB(jobId);
    assert.equal(pg.stage, 'hazard');
    // Nothing on the bench moves, and nothing logs, before the HAZARD CHECK is right.
    for (const c of M.CONTROLS_B as AnyRec[]) assert.ok(pg.lock(c.id), c.id);
    assert.ok(pg.logWhy());
    for (const wrong of ['cb_hz_clip_output', 'cb_hz_ohms_live', STOP_CHOICE_ID]) {
      pg.hazard(wrong);
      assert.equal(pg.stage, 'hazard', `${jobId}: ${wrong} is explained and changes nothing`);
    }
    pg.hazard(F.hazardAnswer(CASE_B, job, M.STOP_B));
    assert.equal(pg.stage, 'measure');

    // The required readings, as the record asks, under the page's locks.
    for (const id of job.required) assert.equal(pg.take(id), TABLE[id]![jobId]![0], `${jobId} ${id} before`);
    assert.equal(pg.stage, 'diagnose');
    // The record's words are the diagnosis card's details.
    for (const id of job.required) assert.ok(pg.p.before[id]);

    // A wrong diagnosis leaves the job open; the right one opens the action.
    for (const d of CASE_B.diagnoses.map((x: AnyRec) => x.id).filter((x: string) => x !== job.diagnosisId)) {
      pg.diagnose(d);
      assert.equal(pg.stage, 'diagnose', `${jobId}: ${d}`);
    }
    pg.diagnose(job.diagnosisId);
    assert.equal(pg.stage, 'act');

    // POWER ON: JOB is locked and every part action is refused with caseFlow's sentence, right or wrong.
    if (!pg.powered) assert.ok(pg.change('power', 'on'));
    assert.equal(pg.setJob(JOB_IDS.find((j) => j !== jobId)!), false, 'JOB is locked while POWER is ON');
    for (const a of M.PART_ACTIONS_B) {
      pg.act(a);
      assert.equal(pg.actionRefusal, F.PART_CHANGE_POWER_REFUSAL, `${jobId}: ${a} with POWER ON`);
      assert.equal(pg.p.repaired, false);
    }
    assert.ok(pg.change('power', 'off'));
    assert.equal(pg.actionRefusal, null, 'a change clears the refusal');
    // A wrong action (POWER OFF) repairs nothing: the bench still reads the BEFORE values.
    const wrong = CASE_B.actions.map((x: AnyRec) => x.id).find((x: string) => x !== job.actionId && x !== 'cb_act_level')!;
    pg.act(wrong);
    assert.equal(pg.p.repaired, false, `${jobId}: ${wrong} is not the repair`);
    assert.equal(pg.stage, 'act');
    for (const id of job.required) {
      const e = CASE_B.evidence.find((x: AnyRec) => x.id === id)!;
      assert.equal(M.modelB({ ...M.START_B, ...e.at }, jobId, pg.p.repaired).reading.display, TABLE[id]![jobId]![0], `${jobId}: after ${wrong}, ${id} still reads the BEFORE value`);
    }
    pg.act(job.actionId);
    assert.equal(pg.p.repaired, true);
    assert.equal(pg.stage, 'verify');

    // The retest: the readings logged again show the repair.
    for (const id of job.verify) assert.equal(pg.take(id), TABLE[id]![jobId]![1], `${jobId} ${id} after`);
    assert.equal(pg.stage, 'passed');
    for (const id of job.required) assert.equal(pg.p.before[id], TABLE[id]![jobId]![0], 'the readings from before the action stay in the record');
    return pg;
  };

  it('JOB 1 (Rf 30 kΩ): readings, diagnosis, Rf replaced with POWER OFF, the retest', () => {
    walk('cb_job_1');
  });

  it('JOB 2 (Cin open): readings, diagnosis, Cin replaced with POWER OFF, the retest', () => {
    walk('cb_job_2');
  });

  it('JOB 3 (source too hot): readings, diagnosis, the level turned down (no part, any POWER), the retest', () => {
    walk('cb_job_3');
    // The level action changes no part: with POWER ON it is not refused.
    const pg = new Page();
    assert.ok(pg.setJob('cb_job_3'));
    pg.hazard('cb_hz_go');
    for (const id of JOB('cb_job_3').required) pg.take(id);
    pg.diagnose('cb_dx_hot');
    assert.ok(pg.change('power', 'on'));
    assert.ok(!M.PART_ACTIONS_B.includes('cb_act_level'));
    pg.act('cb_act_level');
    assert.equal(pg.actionRefusal, null);
    assert.equal(pg.p.repaired, true);
    // With POWER still ON, TP3 now reads clean.
    assert.ok(pg.change('tool', 'scope'));
    assert.ok(pg.change('point', 'tp3'));
    assert.equal(pg.view().reading.display, '1 V peak, clean');
  });

  it('CLIP OUTPUT and Ω with POWER ON on the page: selectable, refused in words, nothing logs', () => {
    const pg = new Page();
    pg.hazard('cb_hz_go');
    assert.ok(pg.change('power', 'on'));
    assert.ok(pg.change('point', 'tp3'));
    assert.ok(pg.change('clip', 'output'), 'CLIP OUTPUT can be picked');
    assert.equal(pg.logWhy(), CLIP_NOT_ON_REFERENCE_MESSAGE);
    assert.equal(pg.log(), null);
    assert.ok(pg.change('tool', 'meter_ohms'));
    assert.equal(pg.lock('clip'), M.CLIP_LOCK_B, 'CLIP does nothing with a meter');
    assert.ok(pg.change('point', 'rf'));
    assert.match(pg.logWhy()!, /Turn POWER off first/);
    assert.equal(pg.log(), null);
    assert.deepEqual(pg.p.before, {});
    assert.ok(pg.change('tool', 'scope'));
    assert.equal(pg.lock('clip'), null);
    assert.ok(pg.change('clip', 'reference'));
  });

  it('the whole case counts once the three jobs are passed, walked on one page', () => {
    const pg = new Page();
    for (const jobId of JOB_IDS) {
      walk(jobId, pg);
      if (pg.powered) assert.ok(pg.change('power', 'off'));
    }
    assert.ok(F.casePassed(CASE_B, pg.all, M.STOP_B));
  });
});

describe('Case B text: every number it quotes is one the bench prints', () => {
  it('the brief, the evidence, the diagnoses, the actions and the debriefs', () => {
    const NUMBER = /\d+(?:\.\d+)? ?(?:mV|V|kΩ|Ω|kHz|Hz|µF)(?![A-Za-z])/g;
    const printed = new Set<string>();
    const add = (s: string) => (s.match(NUMBER) ?? []).forEach((n) => printed.add(n));
    for (const jobId of [...JOB_IDS]) for (const v of allSettings()) for (const repaired of [false, true]) {
      const m = M.modelB(v, jobId, repaired);
      add(m.reading.display);
      m.bezel.forEach((b: AnyRec) => add(`${b.v} ${b.sub ?? ''}`));
      Object.values(m.scene.values).forEach((x) => add(x as string));
    }
    // Numbers the case text quotes that are not a readout, each from the engines: the demand at JOB 3, the test
    // frequency, and the brief's restatement of 500 mV as 0.5 V.
    const hot = OP.caseBReadings('input_overdriven');
    add(fmtVolts(hot.demandPeakVolts));
    add('1 kHz');
    add(`${OP.CASE_B_PARAMS.correct.inputPeak} V`);
    const texts = [
      ...CASE_B.brief,
      ...CASE_B.evidence.flatMap((e: AnyRec) => [e.label, e.how]),
      ...CASE_B.diagnoses.flatMap((d: AnyRec) => [d.text, d.why]),
      ...CASE_B.actions.flatMap((a: AnyRec) => [a.text, a.why]),
      ...CASE_B.jobs.flatMap((j: AnyRec) => [j.symptom, j.debrief]),
    ];
    for (const t of texts) for (const n of t.match(NUMBER) ?? []) assert.ok(printed.has(n), `"${n}" in: ${t.slice(0, 90)}`);
    assert.equal(fmtVolts(hot.demandPeakVolts), '6 V');
  });
});
