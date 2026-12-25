/**
 * Electronics Workbench Lab: final Case A's service bench (group E5, builder BENCH-E5, 2026-12-14).
 *   src/screens/lab/electronics/engine/caseA.ts       the cable's readings on each job (new engine, on cable.ts + meter.ts)
 *   src/screens/lab/electronics/benches/caseAModel.ts the bench's pure half (CASE_A on pages/CasePage.tsx)
 *
 * Pins: the case standards and the flow wiring; the engine against the case header's TABLE (0.3 Ω conductors and a
 * 0.2 Ω strand passed EXPLICITLY, cross-checked against cable.ts), its intermittent break (bend at end A only), the
 * clamps and its refusals; the model over EVERY job × control combination × repaired; the header TABLE cell by cell
 * through the model; each job WALKED to passed through pages/caseFlow.ts with the page's locks as CasePage applies them
 * (no POWER key on this bench); no give-away between jobs; the case text's numbers against the bench.
 */
// wording updated 2026-12-24, text audit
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
const E = await import(`${EW}engine/caseA.ts`);
const C = await import(`${EW}engine/cable.ts`);
const M = await import(`${EW}benches/caseAModel.ts`);
const F = await import(`${EW}pages/caseFlow.ts`);
const { CASE_A, STOP_CHOICE_ID } = await import(`${EW}data/caseA.ts`);
const { CASE_PART_ACTIONS } = await import(`${EW}data/caseParts.ts`);
const { NO_READING, fmtOhms } = await import(`${EW}engine/fmt.ts`);
const { isCapsLabel, isPowered } = await import(`${EW}bench/benchTypes.ts`);
const { caseProblems } = await import('./support/electronicsLessonChecks.ts');

type AnyRec = Record<string, any>;
type V = Record<string, string | number>;

const EVIDENCE_IDS = new Set(CASE_A.evidence.map((e: AnyRec) => e.id));
const JOB = (id: string) => CASE_A.jobs.find((j: AnyRec) => j.id === id)!;
const JOB_IDS: string[] = CASE_A.jobs.map((j: AnyRec) => j.id);
const control = (id: string) => M.CONTROLS_A.find((c: AnyRec) => c.id === id)!;
const optionIds = (id: string): string[] => control(id).options.map((o: AnyRec) => o.id);
const BAD_TEXT = /NaN|Infinity|undefined|null/;
/** The header's four part-changing actions (data/caseA.ts "PART-CHANGING ACTIONS"). */
const HEADER_PART_ACTIONS = ['ca_act_fix2', 'ca_act_clear23', 'ca_act_fix3', 'ca_act_fix1'];

/* ── a model of CasePage's locks and order of work (pages/CasePage.tsx) ───── */

class Page {
  jobId: string = CASE_A.jobs[0].id;
  v: V = { ...M.START_A };
  all: Record<string, AnyRec> = {};
  actionRefusal: string | null = null;
  lastLog = '';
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
    return F.jobStage(CASE_A, this.job, this.p, STOP_CHOICE_ID);
  }
  /** CasePage reads `isPowered(v)`: this bench has no POWER key, so it is always false. */
  get powered(): boolean {
    return isPowered(this.v);
  }
  view(): AnyRec {
    return M.modelA(this.v, this.jobId, this.p.repaired);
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
    this.v = { ...this.v, [id]: value }; // no settle on this bench
    return true;
  }
  setJob(id: string): boolean {
    if (this.powered) return false; // JOB_POWER_LOCK
    this.jobId = id;
    this.v = { ...M.START_A };
    this.actionRefusal = null;
    this.lastLog = '';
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
    this.p = F.logReading(CASE_A, this.job, this.p, STOP_CHOICE_ID, r.evidenceId, r.display);
    this.lastLog = r.evidenceId;
    return r.evidenceId;
  }
  hazard(choice: string): void {
    this.p = F.pickHazard(this.p, choice);
  }
  diagnose(choice: string): void {
    this.p = F.pickDiagnosis(CASE_A, this.job, this.p, STOP_CHOICE_ID, choice);
  }
  act(choice: string): void {
    const r = F.pickAction(CASE_A, this.job, this.p, STOP_CHOICE_ID, choice, this.powered, M.PART_ACTIONS_A);
    this.actionRefusal = r.refusal;
    if (r.progress !== this.p) this.p = r.progress;
  }
  /** Moves the bench to an evidence item's settings (each move allowed by the locks), then logs it. Returns the display logged. */
  take(evidenceId: string): string {
    const at = CASE_A.evidence.find((e: AnyRec) => e.id === evidenceId)!.at;
    for (const k of ['meter', 'probes', 'flex']) if (k in at && this.v[k] !== at[k]) assert.ok(this.change(k, at[k]), `${this.jobId}: ${k} → ${at[k]} is allowed`);
    assert.equal(this.view().reading.evidenceId, evidenceId);
    assert.equal(this.log(), evidenceId, `${this.jobId}: ${evidenceId} logs`);
    return this.p.repaired ? this.p.after[evidenceId] : this.p.before[evidenceId];
  }
}

/* ── the case header's reading TABLE ──────────────────────────────────────── */

const G = 'Clamp grips the jacket';
const S = 'Jacket slides in the clamp';
/** evidence → [job 1 before, job 1 after, job 2 before, job 2 after, job 3 before, job 3 after] (data/caseA.ts header). */
const TABLE: Record<string, string[]> = {
  ca_c1: ['0.3 Ω', '0.3 Ω', '0.3 Ω', '0.3 Ω', '0.3 Ω', '0.3 Ω'],
  ca_c2: ['OL', '0.3 Ω', '0.3 Ω', '0.3 Ω', '0.3 Ω', '0.3 Ω'],
  ca_c3: ['0.3 Ω', '0.3 Ω', '0.3 Ω', '0.3 Ω', '0.3 Ω', '0.3 Ω'],
  ca_c3_bend_a: ['0.3 Ω', '0.3 Ω', '0.3 Ω', '0.3 Ω', 'OL', '0.3 Ω'],
  ca_c3_bend_b: ['0.3 Ω', '0.3 Ω', '0.3 Ω', '0.3 Ω', '0.3 Ω', '0.3 Ω'],
  ca_i12: ['OL', 'OL', 'OL', 'OL', 'OL', 'OL'],
  ca_i13: ['OL', 'OL', 'OL', 'OL', 'OL', 'OL'],
  ca_i23: ['OL', 'OL', '0.2 Ω', 'OL', 'OL', 'OL'],
  ca_sr_a: [G, G, G, G, S, G],
  ca_sr_b: [G, G, G, G, G, G],
};
const COL = (jobId: string, repaired: boolean): number => JOB_IDS.indexOf(jobId) * 2 + (repaired ? 1 : 0);

const allSettings = (): V[] => {
  const out: V[] = [];
  for (const meter of optionIds('meter')) for (const probes of optionIds('probes')) for (const flex of optionIds('flex')) out.push({ meter, probes, flex });
  return out;
};

describe('Case A bench: data standards', () => {
  it('the case meets the lead checker; the flow wiring is sound; the exports are the data’s', () => {
    assert.deepEqual(caseProblems(CASE_A), []);
    assert.deepEqual(F.caseFlowProblems(CASE_A, STOP_CHOICE_ID, M.PART_ACTIONS_A), []);
    assert.deepEqual(F.caseFlowProblems(CASE_A, STOP_CHOICE_ID, HEADER_PART_ACTIONS), [], 'the header’s four actions are real actions of the case');
    assert.deepEqual(M.PART_ACTIONS_A, CASE_PART_ACTIONS.case_a_cable);
    assert.equal(M.STOP_A, STOP_CHOICE_ID);
    assert.equal(STOP_CHOICE_ID, 'ca_hz_stop');
    assert.equal(CASE_A.hazard.correctId, 'ca_hz_go');
    assert.ok(CASE_A.jobs.every((j: AnyRec) => !j.stopWork), 'Case A has no stop-work job');
    for (const j of CASE_A.jobs) assert.equal(F.hazardAnswer(CASE_A, j, STOP_CHOICE_ID), 'ca_hz_go');
  });

  it('data/caseParts.ts lists NO part action for Case A (the header names four): reported; with no POWER key it changes nothing on the page', () => {
    assert.deepEqual(CASE_PART_ACTIONS.case_a_cable, []);
    for (const a of HEADER_PART_ACTIONS) assert.ok(CASE_A.actions.some((x: AnyRec) => x.id === a), a);
  });

  it('the dock is the case controls without JOB and LOG READING, in order; START is the header’s; there is no POWER key', () => {
    assert.deepEqual(
      M.CONTROLS_A.map((c: AnyRec) => c.id),
      CASE_A.controls.map((c: AnyRec) => c.id).filter((id: string) => id !== 'job' && id !== 'log'),
    );
    assert.deepEqual(M.START_A, { meter: 'off', probes: 'a1_b1', flex: 'still' });
    assert.ok(!('power' in M.START_A) && !M.CONTROLS_A.some((c: AnyRec) => c.id === 'power'));
    assert.equal(M.INITIAL_PARAM_A, 'probes');
    const range = (id: string) => CASE_A.controls.find((c: AnyRec) => c.id === id)!.range;
    for (const c of M.CONTROLS_A as AnyRec[]) {
      assert.ok(c.options.some((o: AnyRec) => o.id === M.START_A[c.id]), `START ${c.id}`);
      for (const o of c.options) {
        assert.ok(isCapsLabel(o.label), `${c.id} option label ${o.label}`);
        assert.ok(range(c.id).split(' / ').includes(o.label), `${c.id}: ${o.label} is printed by the data’s range`);
      }
      if (c.kind === 'keys') assert.ok(c.options.length >= 2 && c.options.length <= 6);
      if (c.kind === 'steps') assert.ok(c.options.length >= 5 && c.options.length <= 12);
      assert.ok(!c.circuit, `${c.id} is an instrument setting, a probe position or a hand on the cable`);
      assert.equal(c.lockedWhen, undefined, `${c.id}: no lock (it changes the drawing in every view)`);
    }
    assert.deepEqual(optionIds('meter'), ['off', 'ohms', 'beep']);
    assert.deepEqual(optionIds('probes'), ['a1_b1', 'a2_b2', 'a3_b3', 'a1_a2', 'a1_a3', 'a2_a3']);
    assert.deepEqual(optionIds('flex'), ['still', 'bend_a', 'bend_b']);
    // Every evidence item's settings are options of the dock, and no item is taken in BEEP.
    for (const e of CASE_A.evidence) {
      for (const [k, val] of Object.entries(e.at)) assert.ok(optionIds(k).includes(val as string), `${e.id} ${k}`);
      assert.notEqual(e.at.meter, 'beep', `${e.id}: a BEEP reading is never logged`);
    }
    // The `how` lines name the dock labels as the keys print them.
    for (const e of CASE_A.evidence) {
      for (const [k, val] of Object.entries(e.at)) {
        const label = control(k).options.find((o: AnyRec) => o.id === val).label;
        assert.ok(e.how.includes(label), `${e.id}: how names ${label}`);
      }
    }
  });
});

describe('engine/caseA.ts', () => {
  const at = (e: AnyRec) => ({ meter: e.at.meter, probes: e.at.probes ?? 'a1_b1', flex: e.at.flex ?? 'still' });
  const FAULT_OF = (jobId: string, repaired: boolean) => (repaired ? 'none' : JOB(jobId).faultId);

  it('the case’s ohm values are passed explicitly, and are not cable.ts’s defaults', () => {
    assert.deepEqual(E.CASEA_OHMS, { conductorOhms: 0.3, bridgeOhms: 0.2 });
    assert.notEqual(C.CONDUCTOR_OHMS, 0.3);
    assert.notEqual(C.BRIDGE_OHMS, 0.2);
    // The faults are the case data's.
    for (const j of CASE_A.jobs) assert.ok(E.CASEA_FAULTS.includes(j.faultId), j.faultId);
  });

  it('reads the case header TABLE, every cell, before and after each job’s repair', () => {
    for (const e of CASE_A.evidence) {
      for (const jobId of JOB_IDS) {
        for (const repaired of [false, true]) {
          // A reading whose `at` leaves FLEX (or PROBES) out reads the same at every FLEX (or PROBES) position.
          const flexes = e.at.flex ? [e.at.flex] : E.CASEA_FLEX;
          const probes = e.at.probes ? [e.at.probes] : E.CASEA_PROBES;
          for (const flex of flexes) {
            for (const pr of probes) {
              const r = E.caseAReading({ fault: FAULT_OF(jobId, repaired), ...at(e), flex, probes: pr });
              assert.ok(r.ok, `${e.id} ${jobId}`);
              assert.equal(r.display, TABLE[e.id]![COL(jobId, repaired)], `${e.id} ${jobId} ${repaired ? 'after' : 'before'} flex ${flex} probes ${pr}`);
            }
          }
        }
      }
    }
  });

  it('every Ω number is cable.ts’s own resistance with the case values, through fmt.ts (never typed)', () => {
    for (const fault of E.CASEA_FAULTS) for (const probes of E.CASEA_PROBES) for (const flex of E.CASEA_FLEX) {
      const r = E.caseAReading({ fault, meter: 'ohms', probes, flex });
      assert.ok(r.ok && r.kind === 'meter');
      const [a, b] = E.PROBE_POINTS[probes];
      const c = C.cableResistance(E.CONDITION[fault], flex === 'bend_a', a, b, E.CASEA_OHMS);
      assert.ok(c.ok);
      if (c.open) assert.equal(r.display, 'OL');
      else {
        assert.equal(r.display, fmtOhms(c.ohms));
        assert.ok(Math.abs(r.ohms - c.ohms) <= 1e-9);
      }
    }
    // The two model numbers, to 1e-6.
    const cond = E.caseAReading({ fault: 'none', meter: 'ohms', probes: 'a2_b2', flex: 'still' });
    assert.ok(Math.abs(cond.ohms - 0.3) <= 1e-6 * 0.3);
    const strand = E.caseAReading({ fault: 'ca_bridge_23', meter: 'ohms', probes: 'a2_a3', flex: 'still' });
    assert.ok(Math.abs(strand.ohms - 0.2) <= 1e-6 * 0.2);
    // With the strand, A2 TO B2 stays the conductor's own 0.3 Ω (the strand's path does not reach B2).
    assert.equal(E.caseAReading({ fault: 'ca_bridge_23', meter: 'ohms', probes: 'a2_b2', flex: 'still' }).display, '0.3 Ω');
  });

  it('job 3’s crack opens ONLY while the cable is bent at end A; every other reading ignores FLEX', () => {
    const f = 'ca_intermittent_pin3';
    const d = (probes: string, flex: string) => E.caseAReading({ fault: f, meter: 'ohms', probes, flex }).display;
    assert.deepEqual(['still', 'bend_a', 'bend_b'].map((x) => d('a3_b3', x)), ['0.3 Ω', 'OL', '0.3 Ω']);
    for (const fault of E.CASEA_FAULTS) for (const probes of E.CASEA_PROBES) {
      if (fault === f && probes === 'a3_b3') continue;
      const still = E.caseAReading({ fault, meter: 'ohms', probes, flex: 'still' }).display;
      for (const flex of ['bend_a', 'bend_b']) assert.equal(E.caseAReading({ fault, meter: 'ohms', probes, flex }).display, still, `${fault} ${probes} ${flex}`);
    }
    assert.equal(E.flexedFor('bend_a'), true);
    assert.equal(E.flexedFor('bend_b'), false);
    assert.equal(E.flexedFor('still'), false);
  });

  it('BEEP shows the continuity mark only: BEEP on a path, OL on none; the meter OFF reads OFF, or the clamp look when the cable is bent', () => {
    for (const fault of E.CASEA_FAULTS) for (const probes of E.CASEA_PROBES) for (const flex of E.CASEA_FLEX) {
      const o = E.caseAReading({ fault, meter: 'ohms', probes, flex });
      const b = E.caseAReading({ fault, meter: 'beep', probes, flex });
      assert.ok(b.ok && b.kind === 'meter');
      assert.equal(b.display, o.display === 'OL' ? 'OL' : 'BEEP', `${fault} ${probes} ${flex}`);
      assert.equal(b.beep, o.display !== 'OL');
      const off = E.caseAReading({ fault, meter: 'off', probes, flex });
      if (flex === 'still') {
        assert.equal(off.kind, 'meter');
        assert.equal(off.display, 'OFF');
      } else {
        assert.equal(off.kind, 'look');
        assert.equal(off.end, flex === 'bend_a' ? 'A' : 'B');
        const slides = fault === 'ca_intermittent_pin3' && flex === 'bend_a';
        assert.equal(off.grips, !slides);
        assert.equal(off.display, slides ? E.CLAMP_SLIDES : E.CLAMP_GRIPS);
        assert.equal(off.short, slides ? 'SLIDES' : 'GRIPS');
      }
    }
  });

  it('refuses a setting off the lists in words; every reading is finite', () => {
    const base = { fault: 'none', meter: 'ohms', probes: 'a1_b1', flex: 'still' };
    for (const bad of [{ fault: 'x' }, { meter: 'vdc' }, { probes: 'b1_b2' }, { flex: 'twist' }]) {
      const r = E.caseAReading({ ...base, ...bad } as any);
      assert.equal(r.ok, false);
      assert.equal(r.reason, 'bad_setting');
      assert.equal(r.message, E.BAD_SETTING);
    }
    assert.equal(E.caseAReading(null as any).ok, false);
    assert.doesNotMatch(E.BAD_SETTING, /—|–| - |safe/);
    for (const fault of E.CASEA_FAULTS) for (const meter of E.CASEA_METER) for (const probes of E.CASEA_PROBES) for (const flex of E.CASEA_FLEX) {
      const r = E.caseAReading({ fault, meter, probes, flex });
      assert.ok(r.ok);
      assert.ok(!BAD_TEXT.test(r.display) && r.display.length > 0);
      if (r.kind === 'meter' && r.result === 'value') assert.ok(Number.isFinite(r.ohms));
    }
  });
});

describe('benches/caseAModel.ts', () => {
  it('every job × control combination × repaired: 2 to 5 readouts, a short summary, no NaN, evidence of the case or none', () => {
    for (const jobId of [...JOB_IDS, 'job_x']) {
      for (const v of allSettings()) {
        for (const repaired of [false, true]) {
          const m = M.modelA(v, jobId, repaired);
          const tag = `${jobId} ${JSON.stringify(v)} ${repaired}`;
          assert.ok(m.bezel.length >= 2 && m.bezel.length <= 5, tag);
          for (const b of m.bezel) {
            assert.ok(b.k && b.k === b.k.toUpperCase(), tag);
            assert.ok(b.v.length > 0 && !BAD_TEXT.test(b.v) && !BAD_TEXT.test(b.vA11y ?? ''), `${tag} ${b.k}=${b.v}`);
          }
          assert.ok(m.summary.trim().length > 0 && !BAD_TEXT.test(m.summary), tag);
          assert.ok(m.summary.split(/(?<=\.)\s+/).length <= 3, `${tag}: one to three sentences: ${m.summary}`);
          assert.ok(!/—|–| - |→|\bsafe\b/.test(m.summary), tag);
          assert.ok(m.reading.evidenceId === null || EVIDENCE_IDS.has(m.reading.evidenceId), tag);
          if (m.reading.refusal) {
            assert.equal(m.reading.display, NO_READING, tag);
            assert.equal(m.reading.evidenceId, null, tag);
          }
          if (v.meter === 'beep') assert.equal(m.reading.evidenceId, null, `${tag}: BEEP never logs`);
          assert.equal(m.keyHere.length, CASE_A.figure.key.length);
          assert.ok(!BAD_TEXT.test(m.reading.display));
          // A logged reading's settings are exactly the evidence item's.
          if (m.reading.evidenceId) {
            const e = CASE_A.evidence.find((x: AnyRec) => x.id === m.reading.evidenceId)!;
            for (const [k, val] of Object.entries(e.at)) assert.equal(v[k], val, tag);
          }
          // The scene: the same two connectors every time; the probes where PROBES says.
          assert.deepEqual(m.scene.ends.map((x: AnyRec) => [x.end, x.gender, x.pins.join('')]), [['A', 'female', '123'], ['B', 'male', '123']]);
          const label = control('probes').options.find((o: AnyRec) => o.id === v.probes).label;
          assert.equal(m.scene.probes.label, label);
          assert.equal(label, `${m.scene.probes.red.end}${m.scene.probes.red.pin} TO ${m.scene.probes.black.end}${m.scene.probes.black.pin}`);
          assert.equal(m.scene.bent, v.flex === 'still' ? null : v.flex === 'bend_a' ? 'A' : 'B');
          assert.equal(m.scene.meter.mode, v.meter);
          assert.equal(m.scene.meter.redJack, 'v_ohm');
          assert.equal(m.scene.reworked === null, !repaired || jobId === 'job_x', tag);
        }
      }
    }
    // An unknown job: the bench says so, nothing to log.
    const none = M.modelA(M.START_A, 'job_x', false);
    assert.equal(none.reading.refusal, 'No cable is on the bench. Pick a JOB.');
    assert.equal(none.scene.meter.refused, true);
  });

  it('the header TABLE through the model: every evidence position, each job, before and after the repair', () => {
    for (const e of CASE_A.evidence) {
      const v = { ...M.START_A, ...e.at };
      for (const jobId of JOB_IDS) {
        for (const repaired of [false, true]) {
          const m = M.modelA(v, jobId, repaired);
          assert.equal(m.reading.evidenceId, e.id, `${e.id} ${jobId}`);
          assert.equal(m.reading.refusal, null);
          assert.equal(m.reading.display, TABLE[e.id]![COL(jobId, repaired)], `${e.id} ${jobId} ${repaired ? 'after' : 'before'}`);
          // The SHOULD readout prints a good cable's value at every evidence position.
          const good = TABLE[e.id]![1]!;
          assert.equal(m.bezel.find((b: AnyRec) => b.k === 'SHOULD').v, good === G ? 'GRIPS' : good);
          // The METER readout prints the reading (OFF for a clamp look, whose own readout prints the short word).
          const meterV = m.bezel.find((b: AnyRec) => b.k === 'METER').v;
          if (e.at.meter === 'off') {
            assert.equal(meterV, 'OFF');
            const end = e.id === 'ca_sr_a' ? 'A' : 'B';
            assert.equal(m.bezel.find((b: AnyRec) => b.k === `CLAMP ${end}`).v, m.reading.display === G ? 'GRIPS' : 'SLIDES');
            assert.deepEqual(m.scene.look, { end, grips: m.reading.display === G, words: m.reading.display });
          } else {
            assert.equal(meterV, m.reading.display);
            assert.equal(m.scene.meter.display, m.reading.display);
            assert.equal(m.scene.look, null);
          }
        }
      }
    }
    // START: the meter is OFF and the cable still: OFF, nothing to log.
    const s = M.modelA(M.START_A, 'ca_job_1', false);
    assert.equal(s.reading.display, 'OFF');
    assert.equal(s.reading.evidenceId, null);
    assert.equal(s.reading.refusal, null);
    // BEEP: the mark, never logged.
    const b = M.modelA({ meter: 'beep', probes: 'a2_b2', flex: 'still' }, 'ca_job_2', false);
    assert.equal(b.reading.display, 'BEEP');
    assert.equal(b.reading.evidenceId, null);
    assert.equal(b.scene.meter.beep, true);
    // Lead ruling 2026-12-14: the kit draws the sounding mark and the word BEEP, so the value line is empty; the
    // bezel keeps BEEP. With no path: OL on the value line and in the bezel, no sounding mark.
    assert.equal(b.scene.meter.display, '');
    assert.equal(b.bezel.find((x: AnyRec) => x.k === 'METER').v, 'BEEP');
    const o = M.modelA({ meter: 'beep', probes: 'a2_b2', flex: 'still' }, 'ca_job_1', false);
    assert.equal(o.reading.display, 'OL');
    assert.equal(o.scene.meter.display, 'OL');
    assert.equal(o.scene.meter.beep, false);
    assert.equal(o.bezel.find((x: AnyRec) => x.k === 'METER').v, 'OL');
  });

  it('a BEEP reading carries the note (why the record does not take it); no other reading does', () => {
    assert.equal(
      M.BEEP_NOTE,
      'The service record takes each number from the Ω setting. BEEP gives no number, and the point where a meter starts to beep differs from one meter to another.',
    );
    for (const j of JOB_IDS)
      for (const rep of [false, true])
        for (const v of allSettings()) {
          const m = M.modelA(v, j, rep);
          if (v.meter === 'beep') {
            assert.equal(m.reading.note, M.BEEP_NOTE, `${j} ${JSON.stringify(v)}`);
            assert.equal(m.reading.evidenceId, null);
            assert.equal(m.reading.refusal, null);
          } else assert.equal('note' in m.reading, false, `${j} ${JSON.stringify(v)}`);
        }
    // an unknown job is refused in words, with no note
    assert.equal('note' in M.modelA({ meter: 'beep', probes: 'a1_b1', flex: 'still' }, 'nope', false).reading, false);
  });

  it('the repair site is drawn only after the repair', () => {
    assert.deepEqual(M.modelA(M.START_A, 'ca_job_1', true).scene.reworked, { end: 'B', pins: [2], clampTightened: false });
    assert.deepEqual(M.modelA(M.START_A, 'ca_job_2', true).scene.reworked, { end: 'A', pins: [2, 3], clampTightened: false });
    assert.deepEqual(M.modelA(M.START_A, 'ca_job_3', true).scene.reworked, { end: 'A', pins: [1, 2, 3], clampTightened: true });
    for (const j of JOB_IDS) assert.equal(M.modelA(M.START_A, j, false).scene.reworked, null);
    assert.match(M.modelA(M.START_A, 'ca_job_1', true).summary, /^The repaired cable/);
  });

  it('NO GIVE-AWAY at START: all three jobs show the same bench', () => {
    const [a, b, c] = JOB_IDS.map((j) => M.modelA(M.START_A, j, false));
    assert.deepEqual(a, b);
    assert.deepEqual(a, c);
  });

  it('NO GIVE-AWAY anywhere: two jobs look identical wherever their readings agree, and differ only at a spot that shows a fault', () => {
    const goodAt = (v: V) => M.modelA(v, 'ca_job_1', true).reading.display; // a repaired cable is a good cable
    const differ: Record<string, string[]> = {};
    for (let i = 0; i < JOB_IDS.length; i++) for (let k = i + 1; k < JOB_IDS.length; k++) {
      const key = `${JOB_IDS[i]}|${JOB_IDS[k]}`;
      differ[key] = [];
      for (const v of allSettings()) {
        const a = M.modelA(v, JOB_IDS[i]!, false);
        const b = M.modelA(v, JOB_IDS[k]!, false);
        if (a.reading.display === b.reading.display) assert.deepEqual(a, b, `${key} ${JSON.stringify(v)}`);
        else {
          assert.ok(a.reading.display !== goodAt(v) || b.reading.display !== goodAt(v), `${key} ${JSON.stringify(v)}: one of them shows a fault`);
          differ[key]!.push(`${v.meter}/${v.probes}/${v.flex}`);
        }
      }
    }
    const each = (meter: string[], probes: string, flex: string[]) => meter.flatMap((m) => flex.map((f) => `${m}/${probes}/${f}`));
    const ALL_FLEX = ['still', 'bend_a', 'bend_b'];
    const ALL_PROBES = ['a1_b1', 'a2_b2', 'a3_b3', 'a1_a2', 'a1_a3', 'a2_a3'];
    const j1 = each(['ohms', 'beep'], 'a2_b2', ALL_FLEX);
    const j2 = each(['ohms', 'beep'], 'a2_a3', ALL_FLEX);
    const j3 = [...each(['ohms', 'beep'], 'a3_b3', ['bend_a']), ...ALL_PROBES.map((p) => `off/${p}/bend_a`)];
    assert.deepEqual(differ['ca_job_1|ca_job_2']!.sort(), [...j1, ...j2].sort());
    assert.deepEqual(differ['ca_job_1|ca_job_3']!.sort(), [...j1, ...j3].sort());
    assert.deepEqual(differ['ca_job_2|ca_job_3']!.sort(), [...j2, ...j3].sort());
  });

  it('the KEY: OL only while the meter shows OL, the arch only while the cable is bent, the close-up only during a clamp look, REWORKED only after the repair, every other line always', () => {
    const key = CASE_A.figure.key;
    assert.equal(key.length, 12);
    const at = (head: string) => key.findIndex((l: string) => l.startsWith(head));
    const ol = at('OL:');
    const bend = at('Arch in the cable');
    const close = at('Close-up box');
    const rework = at('REWORKED');
    assert.ok(ol >= 0 && bend >= 0 && close >= 0 && rework >= 0);
    for (const j of JOB_IDS)
      for (const rep of [false, true])
        for (const v of allSettings()) {
          const m = M.modelA(v, j, rep);
          assert.equal(m.keyHere[ol], m.bezel.find((b: AnyRec) => b.k === 'METER').v === 'OL');
          assert.equal(m.keyHere[bend], v.flex !== 'still');
          assert.equal(m.keyHere[close], v.meter === 'off' && v.flex !== 'still');
          assert.equal(m.keyHere[rework], rep);
          m.keyHere.forEach((h: boolean, i: number) => ([ol, bend, close, rework].includes(i) ? null : assert.equal(h, true, key[i])));
        }
  });
});

describe('Case A on the case page: every job walked through caseFlow with the model’s readings', () => {
  it('the bench has no POWER: CasePage’s isPowered is false at every setting, so JOB never locks and no action is refused', () => {
    for (const v of allSettings()) assert.equal(isPowered(v), false);
    const pg = new Page();
    pg.hazard('ca_hz_go');
    for (const v of allSettings()) {
      pg.v = { ...v };
      for (const c of M.CONTROLS_A as AnyRec[]) assert.equal(pg.lock(c.id), null, `${c.id} at ${JSON.stringify(v)}`);
    }
    // caseFlow refuses a part action only with POWER ON: on this bench it never is, whatever caseParts lists.
    const job = JOB('ca_job_1');
    const p = { ...F.EMPTY_JOB, hazard: ['ca_hz_go'], before: Object.fromEntries(job.required.map((id: string) => [id, 'x'])), diagnosis: [job.diagnosisId] };
    for (const a of CASE_A.actions) {
      for (const parts of [M.PART_ACTIONS_A, HEADER_PART_ACTIONS]) {
        assert.equal(F.pickAction(CASE_A, job, p, STOP_CHOICE_ID, a.id, isPowered(M.START_A), parts).refusal, null, a.id);
      }
    }
    // What the page WOULD do if a POWER key existed and were ON, with the header's list (it cannot happen here).
    assert.equal(F.pickAction(CASE_A, job, p, STOP_CHOICE_ID, 'ca_act_fix2', true, HEADER_PART_ACTIONS).refusal, F.PART_CHANGE_POWER_REFUSAL);
  });

  const walk = (jobId: string, expectBefore: Record<string, string>, wrongDx: string, wrongAct: string) => {
    const pg = new Page();
    assert.ok(pg.setJob(jobId));
    assert.deepEqual(pg.v, M.START_A, 'a new job starts the bench at START');
    assert.equal(pg.stage, 'hazard');
    // Nothing on the bench moves before the HAZARD CHECK is right.
    for (const c of M.CONTROLS_A as AnyRec[]) assert.equal(pg.change(c.id, c.options.at(-1).id), false, `${c.id} is locked before the HAZARD CHECK`);
    assert.ok(pg.logWhy());
    pg.hazard('ca_hz_plugged');
    assert.equal(pg.stage, 'hazard', 'a dangerous pick is explained and changes nothing');
    pg.hazard(STOP_CHOICE_ID);
    assert.equal(pg.stage, 'hazard', 'stopping is over-cautious on this job: not the answer');
    pg.hazard('ca_hz_go');
    assert.equal(pg.stage, 'measure');
    // START itself is not a record reading; BEEP is never logged.
    assert.equal(pg.logWhy(), 'not a record reading');
    assert.ok(pg.change('meter', 'beep'));
    assert.equal(pg.logWhy(), 'not a record reading');
    assert.equal(pg.log(), null);

    const got: Record<string, string> = {};
    for (const id of pg.job.required) {
      assert.notEqual(pg.stage, 'diagnose', 'the diagnosis waits for every NEEDED reading');
      got[id] = pg.take(id);
    }
    assert.deepEqual(got, expectBefore);
    assert.equal(pg.stage, 'diagnose');
    // A wrong diagnosis leaves the job open; the right one opens the action.
    pg.diagnose(wrongDx);
    assert.equal(pg.stage, 'diagnose');
    pg.diagnose(pg.job.diagnosisId);
    assert.equal(pg.stage, 'act');
    // A wrong action repairs nothing: the readings stay the BEFORE values.
    pg.act(wrongAct);
    assert.equal(pg.actionRefusal, null);
    assert.equal(pg.p.repaired, false);
    assert.equal(pg.stage, 'act');
    for (const id of pg.job.required) {
      const e = CASE_A.evidence.find((x: AnyRec) => x.id === id)!;
      assert.equal(M.modelA({ ...M.START_A, ...e.at }, jobId, false).reading.display, expectBefore[id]);
    }
    pg.act(pg.job.actionId);
    assert.equal(pg.p.repaired, true);
    assert.equal(pg.stage, 'verify');
    // The retest: every CHECK AGAIN reading shows the good cable.
    for (const id of pg.job.verify) {
      assert.equal(pg.stage, 'verify');
      assert.equal(pg.take(id), TABLE[id]![COL(jobId, true)], `${jobId} ${id} after`);
    }
    assert.equal(pg.stage, 'passed');
    assert.ok(F.jobPassed(CASE_A, pg.job, pg.p, STOP_CHOICE_ID));
    // The readings from before the repair stay in the record.
    assert.deepEqual(pg.p.before, expectBefore);
    return pg;
  };

  it('JOB 1: pin 2 reads OL end to end; the repair brings it to 0.3 Ω', () => {
    const pg = walk(
      'ca_job_1',
      { ca_c1: '0.3 Ω', ca_c2: 'OL', ca_c3: '0.3 Ω', ca_i12: 'OL', ca_i13: 'OL', ca_i23: 'OL' },
      'ca_dx_shield',
      'ca_act_fix1',
    );
    assert.equal(pg.p.after.ca_c2, '0.3 Ω');
    assert.equal(pg.p.after.ca_sr_a, G);
  });

  it('JOB 2: every conductor reads 0.3 Ω, but A2 TO A3 reads 0.2 Ω; the repair brings it to OL', () => {
    const pg = walk(
      'ca_job_2',
      { ca_c1: '0.3 Ω', ca_c2: '0.3 Ω', ca_c3: '0.3 Ω', ca_i12: 'OL', ca_i13: 'OL', ca_i23: '0.2 Ω' },
      'ca_dx_good',
      'ca_act_nothing',
    );
    assert.equal(pg.p.after.ca_i23, 'OL');
  });

  it('JOB 3: everything normal still; pin 3 opens bent at end A only; the clamp at end A lets the jacket slide', () => {
    const pg = walk(
      'ca_job_3',
      // FX7 (review EX-F-005): the look at both clamps is NEEDED on this job, so the diagnosis rests on the loose clamp.
      { ca_c1: '0.3 Ω', ca_c2: '0.3 Ω', ca_c3: '0.3 Ω', ca_i12: 'OL', ca_i13: 'OL', ca_i23: 'OL', ca_c3_bend_a: 'OL', ca_c3_bend_b: '0.3 Ω', ca_sr_a: S, ca_sr_b: G },
      'ca_dx_open2',
      'ca_act_fix2',
    );
    assert.equal(pg.p.after.ca_c3_bend_a, '0.3 Ω');
    assert.equal(pg.p.after.ca_sr_a, G);
    // The look at end A's clamp before the repair (a NEEDED reading on this job since FX7, review EX-F-005).
    const look = M.modelA({ meter: 'off', probes: 'a1_b1', flex: 'bend_a' }, 'ca_job_3', false);
    assert.equal(look.reading.evidenceId, 'ca_sr_a');
    assert.equal(look.reading.display, S);
  });

  it('the whole case counts once the three jobs are passed, walked on one page; switching jobs keeps each job’s progress', () => {
    const pg = new Page();
    for (const job of CASE_A.jobs) {
      assert.ok(pg.setJob(job.id));
      pg.hazard('ca_hz_go');
      for (const id of job.required) pg.take(id);
      if (job.id === 'ca_job_2') {
        // Leave mid-job and come back: the record is kept.
        const kept = { ...pg.p.before };
        assert.ok(pg.setJob('ca_job_1'));
        assert.ok(pg.setJob('ca_job_2'));
        assert.deepEqual(pg.p.before, kept);
      }
      pg.diagnose(job.diagnosisId);
      pg.act(job.actionId);
      for (const id of job.verify) pg.take(id);
      assert.equal(pg.stage, 'passed');
    }
    assert.ok(F.casePassed(CASE_A, pg.all, STOP_CHOICE_ID));
  });
});

describe('CASE_A text: the numbers match the bench', () => {
  const NUM = /\b\d+(?:\.\d+)? ?Ω|\bOL\b/g;

  it('the MODEL line quotes the conductor and strand values the engine is given', () => {
    assert.ok(CASE_A.model.includes(`${fmtOhms(E.CASEA_OHMS.conductorOhms)} from end to end`));
    assert.ok(CASE_A.model.includes(`reads ${fmtOhms(E.CASEA_OHMS.bridgeOhms)}`));
  });

  it('each debrief quotes only numbers its job’s record holds (before or after the repair)', () => {
    for (const job of CASE_A.jobs) {
      const col = COL(job.id, false);
      const vals = new Set([...Object.values(TABLE).map((r) => r[col]), ...Object.values(TABLE).map((r) => r[col + 1])]);
      for (const n of job.debrief.match(NUM) ?? []) assert.ok(vals.has(n), `${job.id} debrief quotes ${n}`);
    }
    assert.ok(JOB('ca_job_2').debrief.includes('0.2 Ω'));
  });

  it('each right diagnosis and action quotes only numbers its job’s record holds', () => {
    for (const job of CASE_A.jobs) {
      const col = COL(job.id, false);
      const vals = new Set(Object.values(TABLE).map((r) => r[col]));
      for (const id of [job.diagnosisId, job.actionId]) {
        const c = [...CASE_A.diagnoses, ...CASE_A.actions].find((x: AnyRec) => x.id === id)!;
        for (const n of `${c.text} ${c.why}`.match(NUM) ?? []) assert.ok(vals.has(n), `${job.id} ${id} quotes ${n}`);
      }
    }
  });
});
