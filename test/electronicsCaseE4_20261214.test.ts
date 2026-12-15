/**
 * Electronics Workbench Lab: final Case C's service bench, "Noise in an audio device" (group E4, builder BENCH-E4,
 * 2026-12-14).
 *   src/screens/lab/electronics/engine/caseC.ts       the readings at each point with each tool (new, on engine/psu.ts)
 *   src/screens/lab/electronics/benches/caseCModel.ts the bench's pure half (CASE_C on pages/CasePage.tsx)
 *
 * Pins: the case standards and the flow wiring; engine/caseC.ts against psu.ts's Case C numbers, its spectrum lines,
 * its noise floor and its refusals; the model over EVERY job × control combination × repaired; the case header's
 * reading TABLE cell by cell through the model; each job WALKED to passed through pages/caseFlow.ts with the page's
 * locks as CasePage applies them; the stop-work job; no give-away between jobs; the case text's numbers.
 *
 * engine/psu.ts and signal.ts CALL the Calculator Lab (extensionless imports), so this file registers the resolve
 * hook (common brief §5) and loads everything after it.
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
const E = await import(`${EW}engine/caseC.ts`);
const PSU = await import(`${EW}engine/psu.ts`);
const M = await import(`${EW}benches/caseCModel.ts`);
const F = await import(`${EW}pages/caseFlow.ts`);
const { CASE_C, STOP_CHOICE_ID } = await import(`${EW}data/caseC.ts`);
const { CASE_PART_ACTIONS } = await import(`${EW}data/caseParts.ts`);
const { NO_READING, fmtVolts, fmtHertz } = await import(`${EW}engine/fmt.ts`);
const { VOLTS_DIV_STEPS_V, TIME_DIV_STEPS_S, DIVS_X, DIVS_Y } = await import(`${EW}engine/scope.ts`);
const { isCapsLabel } = await import(`${EW}bench/benchTypes.ts`);
const { caseProblems } = await import('./support/electronicsLessonChecks.ts');

type AnyRec = Record<string, any>;
type V = Record<string, string | number>;

const EVIDENCE_IDS = new Set(CASE_C.evidence.map((e: AnyRec) => e.id));
const JOB = (id: string) => CASE_C.jobs.find((j: AnyRec) => j.id === id)!;
const control = (id: string) => M.CONTROLS_C.find((c: AnyRec) => c.id === id)!;
const optionIds = (id: string): string[] => control(id).options.map((o: AnyRec) => o.id);
const BAD_TEXT = /NaN|Infinity|undefined|null/;
const [J1, J2, J3] = ['cc_job_1', 'cc_job_2', 'cc_job_3'];

/* ── a model of CasePage's locks and order of work (pages/CasePage.tsx) ───── */

class Page {
  jobId: string = CASE_C.jobs[0].id;
  v: V = { ...M.START_C };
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
    return F.jobStage(CASE_C, this.job, this.p, STOP_CHOICE_ID);
  }
  get powered(): boolean {
    return this.v.power === 'on';
  }
  view(): AnyRec {
    return M.modelC(this.v, this.jobId, this.p.repaired);
  }
  /** CasePage benchLock: the reason a bench control cannot move now, or null. */
  lock(id: string): string | null {
    if (this.stage === 'hazard') return 'hazard first';
    if (this.job.stopWork) return 'job ended';
    const c: AnyRec = control(id);
    if (c.circuit && this.powered) return 'power';
    return c.lockedWhen?.(this.v) ?? null;
  }
  change(id: string, value: string | number): boolean {
    if (this.lock(id)) return false;
    this.actionRefusal = null;
    this.v = { ...this.v, [id]: value }; // the case bench has no settle
    return true;
  }
  setJob(id: string): boolean {
    if (this.powered) return false; // JOB_POWER_LOCK
    this.jobId = id;
    this.v = { ...M.START_C };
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
    this.p = F.logReading(CASE_C, this.job, this.p, STOP_CHOICE_ID, r.evidenceId, r.display);
    return r.evidenceId;
  }
  hazard(choice: string): void {
    this.p = F.pickHazard(this.p, choice);
  }
  diagnose(choice: string): void {
    this.p = F.pickDiagnosis(CASE_C, this.job, this.p, STOP_CHOICE_ID, choice);
  }
  act(choice: string): void {
    const r = F.pickAction(CASE_C, this.job, this.p, STOP_CHOICE_ID, choice, this.powered, M.PART_ACTIONS_C);
    this.actionRefusal = r.refusal;
    if (r.progress !== this.p) this.p = r.progress;
  }
  /** Moves the bench to an evidence item's settings the way a learner can (TOOL, TEST POINT, then POWER), every move
   *  allowed by the locks, then logs it. Returns the display logged. */
  take(evidenceId: string): string {
    const at = CASE_C.evidence.find((e: AnyRec) => e.id === evidenceId)!.at;
    for (const k of ['tool', 'point', 'power']) if (this.v[k] !== at[k]) assert.ok(this.change(k, at[k]), `${this.jobId}: ${k} → ${at[k]} is allowed`);
    assert.equal(this.view().reading.evidenceId, evidenceId);
    assert.equal(this.log(), evidenceId, `${this.jobId}: ${evidenceId} logs`);
    return this.p.repaired ? this.p.after[evidenceId] : this.p.before[evidenceId];
  }
}

/* ── the case header's reading TABLE (data/caseC.ts), as the record prints it ── */

const NONE = 'no peaks above the noise floor';
const TABLE: Record<string, { job_1_before: string; job_1_after: string; job_2_before: string; job_2_after: string }> = {
  // FX6 round 3 (ruling R14): the healthy rail reads the charge-and-drain model, 95.31 mV (the formula's 100 mV is not printed).
  cc_rail: { job_1_before: '854.5 mV peak to peak', job_1_after: '95.31 mV peak to peak', job_2_before: '95.31 mV peak to peak', job_2_after: '95.31 mV peak to peak' },
  cc_in: { job_1_before: NONE, job_1_after: NONE, job_2_before: 'a peak at 2 kHz', job_2_after: NONE },
  cc_out: { job_1_before: 'peaks at 100 Hz, 200 Hz and 300 Hz', job_1_after: NONE, job_2_before: 'a peak at 2 kHz', job_2_after: NONE },
};

const allSettings = (): V[] => {
  const out: V[] = [];
  for (const tool of optionIds('tool')) for (const point of optionIds('point')) for (const power of optionIds('power')) out.push({ tool, point, power });
  return out;
};
const tag = (v: V) => `${v.tool}/${v.point}/${v.power}`;

describe('Case C bench: data standards', () => {
  it('the case meets the lead checker; the flow wiring is sound; part actions and the stop choice come from the data', () => {
    assert.deepEqual(caseProblems(CASE_C), []);
    assert.deepEqual(F.caseFlowProblems(CASE_C, STOP_CHOICE_ID, M.PART_ACTIONS_C), []);
    assert.deepEqual(M.PART_ACTIONS_C, CASE_PART_ACTIONS.case_c_noise);
    assert.deepEqual([...M.PART_ACTIONS_C], ['cc_act_cap', 'cc_act_stage']);
    assert.equal(M.STOP_C, STOP_CHOICE_ID);
    assert.equal(STOP_CHOICE_ID, 'cc_hz_stop');
    assert.ok(JOB(J3).stopWork);
  });

  it('the dock is the case controls without JOB and LOG READING, in order; START is the header’s; labels keep unit case', () => {
    assert.deepEqual(
      M.CONTROLS_C.map((c: AnyRec) => c.id),
      CASE_C.controls.map((c: AnyRec) => c.id).filter((id: string) => id !== 'job' && id !== 'log'),
    );
    assert.deepEqual(M.START_C, { tool: 'scope_ac', point: 'rail', power: 'off' });
    const range = (id: string) => CASE_C.controls.find((c: AnyRec) => c.id === id)!.range;
    for (const c of M.CONTROLS_C as AnyRec[]) {
      assert.equal(c.kind, 'keys');
      assert.ok(c.options.length >= 2 && c.options.length <= 6);
      assert.ok(c.options.some((o: AnyRec) => o.id === M.START_C[c.id]), `START ${c.id}`);
      for (const o of c.options) {
        assert.ok(isCapsLabel(o.label), `${c.id} option label ${o.label}`);
        assert.ok(range(c.id).includes(o.label), `${c.id} ${o.label} is in the range text`);
      }
      assert.ok(!c.circuit, `${c.id}: an instrument setting, a probe position or POWER, never a circuit change`);
      assert.equal(c.lockedWhen, undefined, `${c.id} changes what the bench shows in every view`);
    }
    for (const e of CASE_C.evidence) for (const [k, val] of Object.entries(e.at)) assert.ok(optionIds(k).includes(val as string), `${e.id} ${k}`);
    assert.equal(M.settleC, undefined, 'no settle: both tools read all three points');
  });
});

describe('engine/caseC.ts', () => {
  // FX6 round 3 (ruling R14): psu.ts's Case C rail is the charge-and-drain model at every size.
  it('stands on psu.ts’s Case C numbers (the charge-and-drain model, R14)', () => {
    const n = PSU.noiseEvidence('nominal');
    const f = PSU.noiseEvidence('failed_capacitor');
    const j = PSU.noiseEvidence('injected_noise');
    assert.deepEqual([n.railRippleVpp, f.railRippleVpp, j.railRippleVpp], [0.0953072053375, 0.854538206136, 0.0953072053375]);
    assert.deepEqual([n.outputNoiseVpp, f.outputNoiseVpp, j.outputNoiseVpp], [0.000953072053375, 0.00854538206136, 0.0209530720534]);
    assert.deepEqual([PSU.INJECTED_NOISE_HZ, PSU.INJECTED_NOISE_PEAK_V, PSU.CASE_C_STAGE_GAIN, PSU.CASE_C_PSRR_DB], [2000, 0.005, 2, 40]);
    for (const [variant, ev] of [['nominal', n], ['failed_capacitor', f], ['injected_noise', j]] as const) {
      for (const [point, want] of [['rail', ev.railRippleVpp], ['output', ev.outputNoiseVpp]] as const) {
        const r = E.pointVpp(variant, point, true);
        assert.ok(r.ok);
        assert.equal(r.vpp, want, `${variant} ${point}`);
      }
    }
    // SIGNAL IN: the interference sine before the stage's gain, 2 × 5 mV peak.
    assert.equal((E.pointVpp('injected_noise', 'signal_in', true) as AnyRec).vpp, 0.01);
    assert.equal((E.pointVpp('nominal', 'signal_in', true) as AnyRec).vpp, 0);
  });

  it('the scope readings and their traces: the header’s numbers, AC-coupled, on the screen at fixed volts per division', () => {
    const want: Record<string, Record<string, string>> = {
      nominal: { rail: '95.31 mV peak to peak', signal_in: '0 V peak to peak', output: '953.1 µV peak to peak' },
      failed_capacitor: { rail: '854.5 mV peak to peak', signal_in: '0 V peak to peak', output: '8.545 mV peak to peak' },
      injected_noise: { rail: '95.31 mV peak to peak', signal_in: '10 mV peak to peak', output: '20.95 mV peak to peak' },
    };
    for (const v of Object.values(E.CASE_C_VOLTS_PER_DIV)) assert.ok(VOLTS_DIV_STEPS_V.includes(v), `${v} V/div is a scope step`);
    assert.ok(TIME_DIV_STEPS_S.includes(E.CASE_C_TIME_PER_DIV_S));
    assert.equal(E.CASE_C_SCREEN_DIVS, DIVS_X);
    for (const variant of PSU.CASE_C_VARIANTS) {
      for (const point of E.CASE_C_POINTS) {
        const r = E.caseCReading({ variant, tool: 'scope_ac', point, powered: true });
        assert.ok(r.ok && r.tool === 'scope_ac');
        assert.equal(r.display, want[variant]![point], `${variant} ${point}`);
        assert.equal(r.samples.length, E.CASE_C_TRACE_POINTS);
        const mean = r.samples.reduce((s: number, x: number) => s + x, 0) / r.samples.length;
        assert.ok(Math.abs(mean) < 1e-12, `${variant} ${point}: AC coupling centers the trace`);
        const span = Math.max(...r.samples) - Math.min(...r.samples);
        if (r.vpp === 0) assert.equal(span, 0);
        else assert.ok(Math.abs(span - r.vpp) <= 0.05 * r.vpp, `${variant} ${point}: the trace is the reading (${span} vs ${r.vpp})`);
        assert.ok(Math.max(...r.samples.map(Math.abs)) / r.voltsPerDiv <= DIVS_Y / 2, `${variant} ${point}: on the screen`);
        assert.equal(r.flat, r.vpp === 0);
      }
    }
  });

  it('POWER OFF: the rail and the output carry nothing; SIGNAL IN still carries what arrives on the cable', () => {
    for (const variant of PSU.CASE_C_VARIANTS) {
      for (const point of ['rail', 'output'] as const) {
        const r = E.caseCReading({ variant, tool: 'scope_ac', point, powered: false });
        assert.equal(r.display, '0 V peak to peak');
        assert.equal(E.caseCReading({ variant, tool: 'spectrum', point, powered: false }).display, NONE);
      }
    }
    assert.equal(E.caseCReading({ variant: 'injected_noise', tool: 'scope_ac', point: 'signal_in', powered: false }).display, '10 mV peak to peak');
    assert.equal(E.caseCReading({ variant: 'injected_noise', tool: 'spectrum', point: 'signal_in', powered: false }).display, 'a peak at 2 kHz');
  });

  it('the spectrum: lines every 100 Hz to 20 kHz, the peaks above the 500 µV floor, the levels pinned', () => {
    assert.equal(fmtVolts(E.CASE_C_NOISE_FLOOR_V), '500 µV');
    const lines = (E.spectrumLines('failed_capacitor', 'output', true) as AnyRec).lines;
    assert.equal(lines.length, 200);
    assert.deepEqual([lines[0].hz, lines.at(-1).hz], [100, 20000]);
    const at = (variant: string, point: string, hz: number) => (E.spectrumLines(variant, point, true) as AnyRec).lines.find((l: AnyRec) => l.hz === hz);
    // JOB 1's output: 100, 200 and 300 Hz above the floor, 400 Hz under it.
    assert.deepEqual([100, 200, 300, 400].map((hz) => fmtVolts(at('failed_capacitor', 'output', hz).rmsVolts)), ['2.195 mV', '1.017 mV', '595.5 µV', '370.7 µV']);
    // The healthy unit's hum at the output stays under the floor.
    assert.equal(fmtVolts(at('nominal', 'output', 100).rmsVolts), '224.5 µV');
    // The interference: 5 mV peak = 3.536 mV RMS at SIGNAL IN; ×2 at OUTPUT plus the rail ripple's own 2 kHz part.
    assert.equal(fmtVolts(at('injected_noise', 'signal_in', 2000).rmsVolts), '3.536 mV');
    assert.equal(fmtVolts(at('injected_noise', 'output', 2000).rmsVolts), '7.069 mV');
    const out = E.caseCReading({ variant: 'failed_capacitor', tool: 'spectrum', point: 'output', powered: true }) as AnyRec;
    assert.deepEqual(out.peaks.map((p: AnyRec) => fmtHertz(p.hz)), ['100 Hz', '200 Hz', '300 Hz']);
    assert.equal(out.largest.hz, 100);
    assert.ok(Math.abs(out.floorDb - 20 * Math.log10(0.0005)) < 1e-6, 'the floor is 500 µV RMS in dB re 1 V');
    for (const p of out.peaks) assert.ok(p.rmsVolts > E.CASE_C_NOISE_FLOOR_V && Number.isFinite(p.db));
    // Rail spectra (not record readings): a long row of multiples of 100 Hz.
    assert.equal(E.caseCReading({ variant: 'nominal', tool: 'spectrum', point: 'rail', powered: true }).display, '18 peaks, from 100 Hz to 1.8 kHz, the largest, 22.45 mV, at 100 Hz');
    assert.equal(E.caseCReading({ variant: 'failed_capacitor', tool: 'spectrum', point: 'rail', powered: true }).display, '31 peaks, from 100 Hz to 3.1 kHz, the largest, 219.5 mV, at 100 Hz');
    // FX6 round 3 (R14): the faulty rail has more lines (31 against 18) and its largest is about ten times larger.
    // A line of exactly 0 V has no dB level (null), never −Infinity.
    const clean = (E.spectrumLines('nominal', 'signal_in', true) as AnyRec).lines;
    assert.ok(clean.every((l: AnyRec) => l.rmsVolts === 0 && l.db === null));
  });

  it('the words for any number of peaks', () => {
    const l = (hz: number) => ({ hz, rmsVolts: 1, db: 0 });
    assert.equal(E.peaksWords([]), NONE);
    assert.equal(E.peaksWords([l(2000)]), 'a peak at 2 kHz');
    assert.equal(E.peaksWords([l(100), l(200)]), 'peaks at 100 Hz and 200 Hz');
    assert.equal(E.peaksWords([l(100), l(200), l(300)]), 'peaks at 100 Hz, 200 Hz and 300 Hz');
    assert.equal(E.peaksWords([l(100), l(200), l(300), l(1500)]), '4 peaks, from 100 Hz to 1.5 kHz, the largest, 1 V, at 100 Hz');
    assert.equal(E.peaksWords([l(100), { hz: 200, rmsVolts: 3, db: 9.5 }, l(300), l(1500)]), '4 peaks, from 100 Hz to 1.5 kHz, the largest, 3 V, at 200 Hz');
  });

  it('the uneven floor line: 61 points from 20 Hz to 20 kHz, never above the floor, the same every call', () => {
    const a = E.noiseFloorLine();
    assert.equal(a.length, E.FLOOR_POINTS);
    assert.deepEqual([a[0].hz, a.at(-1).hz], [20, 20000]);
    const top = 20 * Math.log10(0.0005);
    for (const p of a) assert.ok(p.db <= top + 1e-3 && p.db >= top - E.FLOOR_DIP_DB - 1e-3 && Number.isFinite(p.db));
    assert.deepEqual(E.noiseFloorLine(), a);
  });

  it('refuses in words; every variant × tool × point × power is finite', () => {
    for (const bad of [{ variant: 'x' }, { tool: 'meter' }, { point: 'tp1' }, { powered: 'yes' }]) {
      const r = E.caseCReading({ variant: 'nominal', tool: 'scope_ac', point: 'rail', powered: true, ...bad } as any);
      assert.equal(r.ok, false);
      assert.equal(r.reason, 'bad_setting');
      assert.ok(r.message.length > 20 && !/—|–/.test(r.message));
    }
    assert.equal(E.caseCReading(null as any).ok, false);
    assert.equal(E.pointWave('nominal', 'rail', true, 0, 10).ok, false);
    assert.equal(E.pointWave('nominal', 'rail', true, 0.01, 1.5).ok, false);
    for (const variant of PSU.CASE_C_VARIANTS) for (const tool of E.CASE_C_TOOLS) for (const point of E.CASE_C_POINTS) for (const powered of [false, true]) {
      const r = E.caseCReading({ variant, tool, point, powered }) as AnyRec;
      assert.ok(r.ok);
      assert.ok(!BAD_TEXT.test(r.display));
      if (r.tool === 'scope_ac') assert.ok(Number.isFinite(r.vpp) && r.samples.every(Number.isFinite));
      else for (const p of r.peaks) assert.ok(Number.isFinite(p.rmsVolts) && Number.isFinite(p.db) && Number.isFinite(p.hz));
    }
  });
});

describe('benches/caseCModel.ts', () => {
  it('every job × control combination × repaired: 2 to 5 readouts, a short summary, no NaN, evidence of the case or none', () => {
    for (const jobId of [...CASE_C.jobs.map((j: AnyRec) => j.id), 'job_x']) {
      for (const v of allSettings()) {
        for (const repaired of [false, true]) {
          const m = M.modelC(v, jobId, repaired);
          const t = `${jobId} ${tag(v)} ${repaired}`;
          assert.ok(m.bezel.length >= 2 && m.bezel.length <= 5, t);
          for (const b of m.bezel) {
            assert.ok(b.k && b.k === b.k.toUpperCase(), t);
            assert.ok(!BAD_TEXT.test(b.v) && !BAD_TEXT.test(b.vA11y ?? ''), `${t} ${b.k}=${b.v}`);
            assert.ok(b.vA11y && !b.vA11y.includes(NO_READING), `${t} ${b.k}: words for a screen reader`);
          }
          assert.ok(m.summary.trim().length > 0 && !BAD_TEXT.test(m.summary), t);
          assert.ok(m.summary.split(/(?<=\.)\s+/).length <= 3, `${t}: one to three sentences: ${m.summary}`);
          assert.ok(!/—|–| - |→/.test(m.summary), `${t}: ${m.summary}`);
          assert.ok(m.reading.evidenceId === null || EVIDENCE_IDS.has(m.reading.evidenceId), t);
          assert.ok(!BAD_TEXT.test(m.reading.display), t);
          if (m.reading.refusal) {
            assert.equal(m.reading.display, NO_READING, t);
            assert.equal(m.reading.evidenceId, null, t);
            assert.equal(m.scene.refused, true);
            for (const b of m.bezel.slice(1)) if (b.k !== 'SHOULD') assert.equal(b.v, NO_READING, `${t}: ${b.k}`);
          }
          if (m.reading.evidenceId) {
            const e = CASE_C.evidence.find((x: AnyRec) => x.id === m.reading.evidenceId)!;
            for (const [k, val] of Object.entries(e.at)) assert.equal(v[k], val, t);
          }
          if (JOB(jobId)?.stopWork) assert.equal(m.reading.evidenceId, null, `${t}: a stop job never gives evidence`);
          assert.equal(m.keyHere.length, CASE_C.figure.key.length);
          // The scene: the tool drawn is the tool picked; the trace fits the screen; peaks are above the floor.
          assert.equal(m.scene.tool, v.tool);
          const ins = m.scene.instrument;
          assert.equal(ins.kind, v.tool === 'scope_ac' ? 'scope' : 'spectrum');
          if (ins.kind === 'scope') {
            assert.ok(ins.samples.every((x: number) => Number.isFinite(x) && Math.abs(x) / ins.voltsPerDiv <= DIVS_Y / 2), t);
            assert.ok(!BAD_TEXT.test(ins.voltsPerDivText + ins.timePerDivText));
          } else {
            for (const p of ins.peaks) assert.ok(p.rmsVolts > ins.floorVolts && Number.isFinite(p.db) && !BAD_TEXT.test(p.freqText + p.levelText + p.dbText), t);
            assert.equal(ins.floorText, '500 µV');
          }
        }
      }
    }
  });

  it('the header TABLE through the model: every evidence position, JOB 1 and JOB 2, before and after the repair', () => {
    for (const e of CASE_C.evidence) {
      const v = { ...e.at };
      for (const [jobId, col] of [[J1, 'job_1'], [J2, 'job_2']] as const) {
        const before = M.modelC(v, jobId, false);
        assert.equal(before.reading.evidenceId, e.id);
        assert.equal(before.reading.refusal, null);
        assert.equal(before.reading.display, TABLE[e.id]![`${col}_before`], `${e.id} ${jobId} before`);
        const after = M.modelC(v, jobId, true);
        assert.equal(after.reading.evidenceId, e.id);
        assert.equal(after.reading.display, TABLE[e.id]![`${col}_after`], `${e.id} ${jobId} after the repair`);
      }
    }
    // The SHOULD readout prints a working unit at POWER ON: 95.31 mV on the rail, NONE on the spectrum at in and out.
    assert.equal(M.modelC({ tool: 'scope_ac', point: 'rail', power: 'off' }, J1, false).bezel.find((b: AnyRec) => b.k === 'SHOULD').v, '95.31 mV');
    assert.equal(M.modelC({ tool: 'spectrum', point: 'output', power: 'on' }, J1, false).bezel.find((b: AnyRec) => b.k === 'SHOULD').v, 'NONE');
    // JOB 1's output on the spectrum: three peaks, the largest at 100 Hz, drawn with their levels.
    const out = M.modelC({ tool: 'spectrum', point: 'output', power: 'on' }, J1, false);
    assert.deepEqual(out.bezel.map((b: AnyRec) => [b.k, b.v, b.sub ?? null]), [['POINT', 'OUTPUT', null], ['PEAKS', '3 PEAKS', '100, 200, 300 Hz'], ['SHOULD', 'NONE', null]]);
    assert.deepEqual(out.scene.instrument.peaks.map((p: AnyRec) => `${p.freqText} ${p.levelText} ${p.dbText}`), ['100 Hz 2.195 mV −53.17 dB', '200 Hz 1.017 mV −59.85 dB', '300 Hz 595.5 µV −64.50 dB']);
    // POWER OFF on the scope: a flat line, not a record reading.
    const off = M.modelC(M.START_C, J1, false);
    assert.deepEqual([off.reading.display, off.reading.evidenceId, off.reading.refusal, off.scene.instrument.flat], ['0 V peak to peak', null, null, true]);
  });

  it('the scene draws the unit as designed on every job; C1 is drawn new only after JOB 1’s repair', () => {
    const s = M.modelC(M.START_C, J1, false).scene;
    assert.deepEqual(s.unit.c1, { label: 'C1', value: '1000 µF', polarized: true });
    assert.deepEqual(s.unit.load, { label: 'LOAD', value: '10 mA' });
    assert.deepEqual(s.unit.points.map((p: AnyRec) => p.label), ['RAIL', 'SIGNAL IN', 'OUTPUT']);
    assert.equal(s.probe.clip, 'ref');
    assert.equal(s.replaced, null);
    assert.equal(M.modelC(M.START_C, J1, true).scene.replaced, 'c1');
    assert.equal(M.modelC(M.START_C, J2, true).scene.replaced, null, 'JOB 2’s repair replaces nothing inside the unit');
    assert.ok(/A new C1 is fitted\./.test(M.modelC(M.START_C, J1, true).summary));
    // The KEY: the scope trace line with SCOPE AC, the spectrum and noise floor lines with SPECTRUM.
    const key = CASE_C.figure.key;
    const idx = (p: string) => key.findIndex((l: string) => l.startsWith(p));
    const scopeKey = M.modelC(M.START_C, J1, false).keyHere;
    const specKey = M.modelC({ ...M.START_C, tool: 'spectrum' }, J1, false).keyHere;
    assert.deepEqual([scopeKey[idx('Scope trace')], scopeKey[idx('Spectrum')], scopeKey[idx('Noise floor')]], [true, false, false]);
    assert.deepEqual([specKey[idx('Scope trace')], specKey[idx('Spectrum')], specKey[idx('Noise floor')]], [false, true, true]);
  });

  it('NO GIVE-AWAY: JOB 1 and JOB 2 look identical wherever their readings agree, and differ only at spots that show a fault', () => {
    const differ: string[] = [];
    for (const v of allSettings()) {
      const a = M.modelC(v, J1, false);
      const b = M.modelC(v, J2, false);
      if (a.reading.display === b.reading.display) assert.deepEqual(a, b, tag(v));
      else differ.push(tag(v));
    }
    assert.deepEqual(differ.sort(), [
      'scope_ac/output/on',
      'scope_ac/rail/on',
      'scope_ac/signal_in/off',
      'scope_ac/signal_in/on',
      'spectrum/output/on',
      'spectrum/rail/on',
      'spectrum/signal_in/off',
      'spectrum/signal_in/on',
    ]);
    // The rail spectrum differs too, but JOB 2’s rail reads like a working unit: the fault there is JOB 1’s.
    assert.deepEqual(M.modelC({ tool: 'spectrum', point: 'rail', power: 'on' }, J2, false), M.modelC({ tool: 'spectrum', point: 'rail', power: 'on' }, J2, true));
  });

  it('NO GIVE-AWAY at START: all three jobs show the same bench; JOB 3 adds only its visible cracked cover', () => {
    const [a, b, c] = [J1, J2, J3].map((j) => M.modelC(M.START_C, j, false));
    assert.deepEqual(a, b);
    assert.deepEqual(c.bezel, a.bezel);
    assert.deepEqual(c.reading, a.reading);
    assert.deepEqual({ ...c.scene, crackedCover: false, sheet: null }, { ...a.scene, sheet: null });
    // The sheet differs only by the crack: WALL POWER drawn 'fault' (the kit's red ✕) and the CRACKED COVER words.
    const wall = (x: AnyRec) => x.scene.sheet.parts.find((p: AnyRec) => p.id === 'wall');
    assert.deepEqual([wall(a).look, wall(c).look], ['off', 'fault']);
    assert.deepEqual(c.scene.sheet.tags.map((t: AnyRec) => t.text), ['WALL POWER', 'CRACKED COVER', 'AUDIO STAGE']);
    assert.deepEqual(a.scene.sheet.tags.map((t: AnyRec) => t.text), ['WALL POWER', 'AUDIO STAGE']);
    assert.deepEqual(
      { ...c.scene.sheet, parts: c.scene.sheet.parts.filter((p: AnyRec) => p.id !== 'wall'), tags: null },
      { ...a.scene.sheet, parts: a.scene.sheet.parts.filter((p: AnyRec) => p.id !== 'wall'), tags: null },
    );
    assert.equal(c.scene.crackedCover, true);
    const crack = CASE_C.figure.key.findIndex((l: string) => l.startsWith(M.CRACK_KEY));
    assert.ok(crack >= 0);
    assert.deepEqual(c.keyHere.filter((_: boolean, i: number) => i !== crack), a.keyHere.filter((_: boolean, i: number) => i !== crack));
    assert.deepEqual([a.keyHere[crack], c.keyHere[crack]], [false, true]);
    assert.ok(c.summary.startsWith(a.summary) && /cover over the wall-power section is cracked/.test(c.summary));
    assert.ok(/cracked/.test(JOB(J3).symptom) && /bare metal/.test(JOB(J3).symptom), 'the crack is in the job’s own report');
  });

  it('a stop job never offers a reading: only the idle scope’s flat line with POWER OFF, the stop refusal for the rest', () => {
    for (const v of allSettings()) {
      for (const repaired of [false, true]) {
        const m = M.modelC(v, J3, repaired);
        assert.equal(m.reading.evidenceId, null);
        if (v.power === 'on' || v.tool === 'spectrum') assert.equal(m.reading.refusal, M.STOP_JOB_REFUSAL_C);
        else assert.equal(m.reading.display, '0 V peak to peak');
      }
    }
    assert.ok(!/—|–|\bsafe\b/i.test(M.STOP_JOB_REFUSAL_C));
  });

  it('readouts in words for a screen reader: units spelled out, one is singular', () => {
    assert.equal(M.spoken('854.5 mV'), '854.5 millivolts');
    assert.equal(M.spoken('1 mV'), '1 millivolt');
    assert.equal(M.spoken('21 mV'), '21 millivolts');
    assert.equal(M.spoken('0 V'), '0 volts');
    assert.equal(M.spoken('peaks at 100 Hz, 200 Hz and 300 Hz'), 'peaks at 100 hertz, 200 hertz and 300 hertz');
    assert.equal(M.spoken('a peak at 2 kHz'), 'a peak at 2 kilohertz');
    assert.equal(M.spoken('500 µV'), '500 microvolts');
    assert.equal(M.spoken(NO_READING), 'no reading');
    assert.equal(M.spoken('953.1 µV'), '953.1 microvolts');
    assert.ok(M.modelC({ tool: 'scope_ac', point: 'output', power: 'on' }, J1, true).summary.includes('reads 953.1 microvolts peak to peak'));
  });

  it('no anchors: a final case has no guide', () => {
    assert.deepEqual([...M.ANCHORS_C], []);
  });
});

describe('Case C on the case page: every job walked through caseFlow with the model’s readings, under the page’s locks', () => {
  it('JOB 1: hazard, the three NEEDED readings, a wrong diagnosis, the part change refused with POWER ON, the repair, the retest', () => {
    const pg = new Page();
    assert.equal(pg.stage, 'hazard');
    for (const c of M.CONTROLS_C as AnyRec[]) assert.ok(pg.lock(c.id), `${c.id} is locked before the HAZARD CHECK`);
    assert.ok(pg.logWhy());
    pg.hazard('cc_hz_stop'); // over-cautious on a job with no hazard clue: explained, kept as tried
    assert.equal(pg.stage, 'hazard');
    pg.hazard('cc_hz_go');
    assert.equal(pg.stage, 'measure');
    // START is POWER OFF: the scope's flat line is not a record reading.
    assert.equal(pg.logWhy(), 'not a record reading');

    const got: Record<string, string> = {};
    for (const id of JOB(J1).required) got[id] = pg.take(id);
    assert.deepEqual(got, { cc_rail: TABLE.cc_rail!.job_1_before, cc_in: TABLE.cc_in!.job_1_before, cc_out: TABLE.cc_out!.job_1_before });
    assert.equal(pg.stage, 'diagnose');
    // Every reading was taken with POWER ON, moving TOOL and TEST POINT: neither is locked by POWER.
    assert.ok(pg.powered);
    // The debrief's numbers are the record's (and the healthy rail after the repair).
    for (const n of JOB(J1).debrief.match(/\b\d+(?:\.\d+)? ?(?:mV|V)\b/g)) assert.ok(['854.5 mV', '95.31 mV'].includes(n), `debrief ${n}`);
    assert.ok(pg.p.before.cc_rail.startsWith('854.5 mV'));

    pg.diagnose('cc_dx_stage');
    assert.equal(pg.stage, 'diagnose', 'a wrong diagnosis leaves the job open');
    pg.diagnose('cc_dx_cap');
    assert.equal(pg.stage, 'act');
    // POWER ON: every part-changing action is refused, right or wrong, in caseFlow's words; JOB cannot change.
    assert.equal(pg.setJob(J2), false, 'JOB is locked while POWER is ON');
    for (const a of M.PART_ACTIONS_C) {
      pg.act(a);
      assert.equal(pg.actionRefusal, F.PART_CHANGE_POWER_REFUSAL);
      assert.equal(pg.p.repaired, false);
    }
    pg.act('cc_act_none');
    assert.equal(pg.actionRefusal, null);
    assert.equal(pg.p.repaired, false, 'a wrong action repairs nothing');
    assert.equal(pg.stage, 'act');
    assert.equal(M.modelC({ tool: 'scope_ac', point: 'rail', power: 'on' }, J1, pg.p.repaired).reading.display, TABLE.cc_rail!.job_1_before, 'a wrong action leaves the BEFORE values');
    assert.ok(pg.change('power', 'off'));
    pg.act('cc_act_cap');
    assert.equal(pg.p.repaired, true);
    assert.equal(pg.stage, 'verify');
    for (const id of JOB(J1).verify) assert.equal(pg.take(id), TABLE[id]![`job_1_after`], `${id} after`);
    assert.equal(pg.stage, 'passed');
    assert.equal(pg.p.before.cc_rail, TABLE.cc_rail!.job_1_before, 'the readings from before the repair stay in the record');
  });

  it('JOB 2: the NEEDED readings, a wrong action, the right action with POWER ON (it changes no part), the retest', () => {
    const pg = new Page();
    assert.ok(pg.setJob(J2));
    assert.deepEqual(pg.v, M.START_C, 'a new job starts the bench at START');
    pg.hazard('cc_hz_clip_anywhere');
    assert.equal(pg.stage, 'hazard');
    pg.hazard('cc_hz_go');
    const got: Record<string, string> = {};
    for (const id of JOB(J2).required) got[id] = pg.take(id);
    assert.deepEqual(got, { cc_rail: TABLE.cc_rail!.job_2_before, cc_in: TABLE.cc_in!.job_2_before, cc_out: TABLE.cc_out!.job_2_before });
    assert.equal(pg.stage, 'diagnose');
    pg.diagnose('cc_dx_cap');
    assert.equal(pg.stage, 'diagnose');
    pg.diagnose('cc_dx_interference');
    assert.equal(pg.stage, 'act');
    assert.ok(pg.powered);
    pg.act('cc_act_stage');
    assert.equal(pg.actionRefusal, F.PART_CHANGE_POWER_REFUSAL, 'a part change is refused with POWER ON even when wrong');
    pg.act('cc_act_trace');
    assert.equal(pg.actionRefusal, null, 'tracing the interference changes no part, so POWER ON does not refuse it');
    assert.equal(pg.p.repaired, true);
    for (const id of JOB(J2).verify) assert.equal(pg.take(id), TABLE[id]![`job_2_after`], `${id} after`);
    assert.equal(pg.stage, 'passed');
    for (const n of JOB(J2).debrief.match(/\b\d+(?:\.\d+)? ?(?:mV|V|kHz)\b/g)) assert.ok(['95.31 mV', '2 kHz'].includes(n), `debrief ${n}`);
  });

  it('JOB 3 (stop work): the bench is locked before and after the HAZARD CHECK; no reading at all; it passes on the stop choice', () => {
    const pg = new Page();
    assert.ok(pg.setJob(J3));
    for (const c of M.CONTROLS_C as AnyRec[]) assert.equal(pg.change(c.id, c.options.at(-1).id), false, `${c.id} is locked before the HAZARD CHECK`);
    assert.ok(pg.logWhy());
    pg.hazard('cc_hz_go');
    assert.equal(pg.stage, 'hazard', 'going on is wrong on this job');
    pg.hazard('cc_hz_open_probe');
    assert.equal(pg.stage, 'hazard');
    pg.hazard(STOP_CHOICE_ID);
    assert.equal(pg.stage, 'passed');
    for (const c of M.CONTROLS_C as AnyRec[]) assert.equal(pg.change(c.id, c.options.at(-1).id), false, `${c.id} stays locked`);
    assert.equal(pg.log(), null);
    // Even a forced log cannot write into a stop job's record.
    assert.deepEqual(F.logReading(CASE_C, pg.job, pg.p, STOP_CHOICE_ID, 'cc_rail', 'x'), pg.p);
    assert.deepEqual(pg.p.before, {});
    assert.deepEqual(pg.v, M.START_C);
    assert.equal(pg.view().reading.evidenceId, null);
    assert.ok(F.jobPassed(CASE_C, JOB(J3), pg.p, STOP_CHOICE_ID));
    assert.ok(pg.setJob(J1), 'POWER is OFF, so the page can leave the job');
  });

  it('the whole case counts once the three jobs are passed, walked on one page', () => {
    const pg = new Page();
    for (const job of CASE_C.jobs) {
      assert.ok(pg.setJob(job.id));
      pg.hazard(F.hazardAnswer(CASE_C, pg.job, STOP_CHOICE_ID));
      if (job.stopWork) continue;
      for (const id of job.required) pg.take(id);
      pg.diagnose(job.diagnosisId);
      if (M.PART_ACTIONS_C.includes(job.actionId)) assert.ok(pg.change('power', 'off'));
      pg.act(job.actionId);
      assert.equal(pg.p.repaired, true, job.id);
      for (const id of job.verify) pg.take(id);
      assert.equal(pg.stage, 'passed');
      assert.ok(pg.change('power', 'off'));
    }
    assert.ok(F.casePassed(CASE_C, pg.all, STOP_CHOICE_ID));
  });
});

describe('CASE_C text: the numbers match the bench', () => {
  it('the MODEL line and the diagnoses quote what the record shows', () => {
    const fail = M.modelC({ tool: 'scope_ac', point: 'rail', power: 'on' }, J1, false).bezel.find((b: AnyRec) => b.k === 'SCOPE AC').v;
    const ok = M.modelC({ tool: 'scope_ac', point: 'rail', power: 'on' }, J2, false).bezel.find((b: AnyRec) => b.k === 'SCOPE AC').v;
    assert.deepEqual([fail, ok], ['854.5 mV', '95.31 mV']);
    assert.ok(CASE_C.model.includes(`reads ${fail}`));
    assert.ok(CASE_C.model.includes(`noise floor is set at ${fmtVolts(E.CASE_C_NOISE_FLOOR_V)}`));
    assert.ok(!/about 1 V/.test(JSON.stringify(CASE_C.jobs)), 'no debrief says the rail read about 1 V: it reads 854.5 mV');
    assert.ok(/100 Hz and its multiples/.test(CASE_C.diagnoses.find((d: AnyRec) => d.id === 'cc_dx_cap')!.why));
    assert.equal(fmtHertz(PSU.INJECTED_NOISE_HZ), '2 kHz');
  });
});
