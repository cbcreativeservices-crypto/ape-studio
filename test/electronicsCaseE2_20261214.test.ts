/**
 * Electronics Workbench Lab: Lesson 20's service bench (group E2, builder BENCH-E2, 2026-12-14).
 *   src/screens/lab/electronics/engine/case20.ts      the unit's readings (new engine)
 *   src/screens/lab/electronics/benches/case20Model.ts the bench's pure half (CASE_20 on pages/CasePage.tsx)
 *
 * Pins: the case and lesson standards; the engine's every reading against the case header's TABLE, its refusals and
 * the C1 assumption; the model over EVERY job × control combination × repaired; the header table cell by cell
 * through the model; each job WALKED to passed through pages/caseFlow.ts with the page's locks as CasePage applies
 * them (Lesson 20's walkthrough IN ORDER on JOB 1); the stop-work job; no give-away between jobs; lessonStates20.
 *
 * engine/case20.ts CALLS the Calculator Lab (extensionless imports), so this file registers the resolve hook
 * (common brief §5) and loads everything after it.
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
const E = await import(`${EW}engine/case20.ts`);
const M = await import(`${EW}benches/case20Model.ts`);
const F = await import(`${EW}pages/caseFlow.ts`);
const { CASE_20, STOP_CHOICE_ID } = await import(`${EW}data/case20.ts`);
const { LESSON_20 } = await import(`${EW}data/lesson20.ts`);
const { CASE_PART_ACTIONS } = await import(`${EW}data/caseParts.ts`);
const { NO_READING } = await import(`${EW}engine/fmt.ts`);
const { isCapsLabel } = await import(`${EW}bench/benchTypes.ts`);
const { lessonProblems, caseProblems } = await import('./support/electronicsLessonChecks.ts');

type AnyRec = Record<string, any>;
type V = Record<string, string | number>;

const STATES: AnyRec[] = LESSON_20.interaction.states;
const STATE_IDS = new Set(STATES.map((s) => s.id));
const caption = (id: string): string => STATES.find((s) => s.id === id)!.caption;
const alertOf = (id: string): string => STATES.find((s) => s.id === id)!.alert;
const EVIDENCE_IDS = new Set(CASE_20.evidence.map((e: AnyRec) => e.id));
const JOB = (id: string) => CASE_20.jobs.find((j: AnyRec) => j.id === id)!;
const control = (id: string) => M.CONTROLS_20.find((c: AnyRec) => c.id === id)!;
const optionIds = (id: string): string[] => control(id).options.map((o: AnyRec) => o.id);
const BAD_TEXT = /NaN|Infinity|undefined|null/;

/* ── a model of CasePage's locks and order of work (pages/CasePage.tsx) ───── */

class Page {
  jobId: string = CASE_20.jobs[0].id;
  v: V = { ...M.START_20 };
  all: Record<string, AnyRec> = {};
  actionRefusal: string | null = null;
  lastLog = '';
  picks = 0;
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
    return F.jobStage(CASE_20, this.job, this.p, STOP_CHOICE_ID);
  }
  get powered(): boolean {
    return this.v.power === 'on';
  }
  view(): AnyRec {
    return M.model20(this.v, this.jobId, this.p.repaired);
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
    this.picks++;
    const next = { ...this.v, [id]: value };
    this.v = M.settle20(next, id);
    return true;
  }
  setJob(id: string): boolean {
    if (this.powered) return false; // JOB_POWER_LOCK
    this.jobId = id;
    this.v = { ...M.START_20 };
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
    this.p = F.logReading(CASE_20, this.job, this.p, STOP_CHOICE_ID, r.evidenceId, r.display);
    this.lastLog = r.evidenceId;
    return r.evidenceId;
  }
  hazard(choice: string): void {
    this.p = F.pickHazard(this.p, choice);
  }
  diagnose(choice: string): void {
    this.p = F.pickDiagnosis(CASE_20, this.job, this.p, STOP_CHOICE_ID, choice);
  }
  act(choice: string): void {
    const r = F.pickAction(CASE_20, this.job, this.p, STOP_CHOICE_ID, choice, this.powered, M.PART_ACTIONS_20);
    this.actionRefusal = r.refusal;
    if (r.progress !== this.p) this.p = r.progress;
  }
  states(): string[] {
    return M.lessonStates20({ stage: this.stage as any, job: this.job, v: this.v, reading: this.view().reading, repaired: this.p.repaired, actionRefused: !!this.actionRefusal });
  }
  /** What the page reports to the guide (CasePage useWalkState). */
  reported(): AnyRec {
    return { ...this.v, job: this.jobId, log: this.lastLog, state: this.states()[0] ?? '', stage: this.stage, picks: this.picks };
  }
  /** Moves the bench to an evidence item's settings the way a learner can (POWER last for the scope, first for the
   *  meter), every move allowed by the locks, then logs it. Returns the display logged. */
  take(evidenceId: string): string {
    const at = CASE_20.evidence.find((e: AnyRec) => e.id === evidenceId)!.at;
    const order = at.tool === 'meter_ohms' ? ['power', 'tool', 'probes'] : ['tool', 'probes', 'power'];
    for (const k of order) if (this.v[k] !== at[k]) assert.ok(this.change(k, at[k]), `${this.jobId}: ${k} → ${at[k]} is allowed`);
    assert.equal(this.view().reading.evidenceId, evidenceId);
    assert.equal(this.log(), evidenceId, `${this.jobId}: ${evidenceId} logs`);
    return this.p.repaired ? this.p.after[evidenceId] : this.p.before[evidenceId];
  }
}

/* ── the case header's reading TABLE ──────────────────────────────────────── */

const TABLE: Record<string, { healthy: string; job_1: string; job_2: string }> = {
  scope_tp1: { healthy: '1 V', job_1: '1 V', job_2: '1 V' },
  scope_tp2: { healthy: '498.8 mV', job_1: '0 V', job_2: '500 mV' },
  scope_tp3: { healthy: '498.8 mV', job_1: '0 V', job_2: '0 V' },
  scope_tp4: { healthy: '498.8 mV', job_1: '0 V', job_2: '0 V' },
  ohm_pot_track: { healthy: '10 kΩ', job_1: '10 kΩ', job_2: '10 kΩ' },
  ohm_wiper_track: { healthy: '5 kΩ', job_1: 'OL', job_2: '5 kΩ' },
  ohm_tp3_0v: { healthy: '1 MΩ', job_1: '1 MΩ', job_2: '1 MΩ' },
};
const FAULT_OF: Record<string, string> = { healthy: 'none', job_1: 'open_wiper', job_2: 'open_c1' };

const allSettings = (): V[] => {
  const out: V[] = [];
  for (const tool of optionIds('tool')) for (const probes of optionIds('probes')) for (const power of optionIds('power')) out.push({ tool, probes, power });
  return out;
};

describe('Lesson 20 bench: data standards', () => {
  it('the case and the lesson meet the lead checkers; the flow wiring is sound; the lesson lists the case controls', () => {
    assert.deepEqual(caseProblems(CASE_20), []);
    assert.deepEqual(lessonProblems(LESSON_20), []);
    assert.deepEqual(F.caseFlowProblems(CASE_20, STOP_CHOICE_ID, M.PART_ACTIONS_20), []);
    assert.deepEqual(LESSON_20.interaction.controls, CASE_20.controls);
    assert.deepEqual(M.PART_ACTIONS_20, CASE_PART_ACTIONS.l20_troubleshooting);
    assert.equal(M.STOP_20, STOP_CHOICE_ID);
  });

  it('the dock is the case controls without JOB and LOG READING, in order; START is valid', () => {
    assert.deepEqual(
      M.CONTROLS_20.map((c: AnyRec) => c.id),
      CASE_20.controls.map((c: AnyRec) => c.id).filter((id: string) => id !== 'job' && id !== 'log'),
    );
    for (const c of M.CONTROLS_20 as AnyRec[]) {
      assert.ok(c.options.some((o: AnyRec) => o.id === M.START_20[c.id]), `START ${c.id}`);
      for (const o of c.options) assert.ok(isCapsLabel(o.label), `${c.id} option label ${o.label}`);
      if (c.kind === 'keys') assert.ok(c.options.length >= 2 && c.options.length <= 6);
      if (c.kind === 'steps') assert.ok(c.options.length >= 5 && c.options.length <= 12);
      assert.ok(!c.circuit, `${c.id} is an instrument setting or POWER, not a circuit change`);
    }
    // The header's START (job is the page's own state).
    assert.deepEqual(M.START_20, { tool: 'scope', probes: 'tp4', power: 'off' });
    // Every option label is the one the case data's range text prints.
    const range = (id: string) => CASE_20.controls.find((c: AnyRec) => c.id === id)!.range;
    for (const id of ['tool', 'probes', 'power']) for (const o of control(id).options) assert.ok(range(id).includes(o.label), `${id} ${o.label}`);
    // Every evidence item's settings are reachable options.
    for (const e of CASE_20.evidence) for (const [k, val] of Object.entries(e.at)) assert.ok(optionIds(k).includes(val as string), `${e.id} ${k}`);
  });

  it('TOOL moves PROBES to the first point of its list; picking the same TOOL again moves nothing', () => {
    assert.equal(M.settle20({ tool: 'meter_ohms', probes: 'tp3', power: 'off' }, 'tool').probes, 'pot_track');
    assert.equal(M.settle20({ tool: 'scope', probes: 'wiper_track', power: 'off' }, 'tool').probes, 'tp1');
    assert.equal(M.settle20({ tool: 'scope', probes: 'tp3', power: 'on' }, 'tool').probes, 'tp3');
    assert.equal(M.settle20({ tool: 'meter_ohms', probes: 'tp3_0v', power: 'off' }, 'tool').probes, 'tp3_0v');
    assert.equal(M.settle20({ tool: 'scope', probes: 'pot_track', power: 'off' }, 'probes').probes, 'pot_track');
  });
});

describe('engine/case20.ts', () => {
  it('reads the case header TABLE, every cell, healthy and with each fault', () => {
    const at = (e: AnyRec) => ({ tool: e.at.tool, point: e.at.probes, powered: e.at.power === 'on' });
    for (const e of CASE_20.evidence) {
      for (const col of ['healthy', 'job_1', 'job_2'] as const) {
        const r = E.case20Reading({ fault: FAULT_OF[col], ...at(e) });
        assert.ok(r.ok, `${e.id} ${col}`);
        assert.equal(r.display, TABLE[e.id]![col], `${e.id} ${col}`);
      }
    }
  });

  it('pins the unit numbers: TP2 = 0.5 V × 1 MΩ ÷ (1 MΩ + 2.5 kΩ), an open C1 leaves TP2 at exactly 500 mV', () => {
    const h = E.case20Levels('none', true);
    assert.ok(h.ok);
    const want = (0.5 * 1e6) / (1e6 + 2500);
    for (const tp of ['tp2', 'tp3', 'tp4']) assert.ok(Math.abs(h.rms[tp] - want) <= 1e-6 * want, tp);
    assert.equal(h.rms.tp1, 1);
    const c = E.case20Levels('open_c1', true);
    assert.ok(c.ok);
    assert.equal(c.rms.tp2, 0.5);
    assert.equal(c.rms.tp3, 0);
    const w = E.case20Levels('open_wiper', true);
    assert.ok(w.ok);
    assert.deepEqual([w.rms.tp2, w.rms.tp3, w.rms.tp4], [0, 0, 0]);
    // POWER OFF: GEN unplugged, U1 off: every point 0 V, a flat line, on every fault.
    for (const f of E.CASE20_FAULTS) {
      const off = E.case20Levels(f, false);
      assert.ok(off.ok);
      assert.deepEqual(Object.values(off.rms), [0, 0, 0, 0]);
      const s = E.case20Reading({ fault: f, tool: 'scope', point: 'tp2', powered: false });
      assert.ok(s.ok && s.tool === 'scope');
      assert.equal(s.display, '0 V');
      assert.equal(s.flat, true);
      assert.equal(s.trace.rolling, true);
    }
  });

  it('C1 at the 1 kHz test signal: Xc = 15.92 Ω, too small to change a 4-digit readout (why the signal model treats C1 as a link)', () => {
    const c = E.c1AtTestSignal();
    assert.equal(c.display, '15.92 Ω');
    assert.ok(Math.abs(c.xcOhms - 1 / (2 * Math.PI * 1000 * 10e-6)) <= 1e-6 * c.xcOhms);
    assert.ok(c.relativeError > 0 && c.relativeError < 1e-9);
  });

  it('Ω across C1 (not offered on the bench) reads 1.005 MΩ healthy or open, as the lesson details say', () => {
    for (const f of ['none', 'open_c1'] as const) {
      const r = E.case20Ohms(f, ['tp2', 'tp3']);
      assert.ok(r.ok);
      assert.equal(r.display, '1.005 MΩ');
    }
    assert.ok(LESSON_20.details!.some((d: AnyRec) => d.body.some((b: string) => b.includes('1.005 MΩ'))));
  });

  it('the scope trace is the same wave as the readout: peak = RMS × √2, two cycles across the screen', () => {
    const r = E.case20Reading({ fault: 'none', tool: 'scope', point: 'tp1', powered: true });
    assert.ok(r.ok && r.tool === 'scope');
    assert.equal(r.trace.xDiv.length, E.CASE20_TRACE_POINTS);
    const top = Math.max(...r.trace.yDiv);
    assert.ok(Math.abs(top * r.voltsPerDiv - Math.SQRT2) < 1e-3, `peak ${top * r.voltsPerDiv}`);
    assert.ok(Math.max(...r.trace.yDiv.map(Math.abs)) <= 4, 'on screen');
    assert.equal(r.trace.rolling, false);
    assert.equal(r.flat, false);
  });

  it('refuses in words: Ω with POWER ON, a point of the other tool, an unknown setting', () => {
    const on = E.case20Reading({ fault: 'none', tool: 'meter_ohms', point: 'pot_track', powered: true });
    assert.equal(on.ok, false);
    assert.equal(on.reason, 'ohms_on_powered');
    assert.equal(on.message, alertOf('e20_ohms_refused'), 'the engine says what the lesson says');
    const a = E.case20Reading({ fault: 'none', tool: 'scope', point: 'wiper_track', powered: true });
    assert.equal(a.reason, 'point_not_for_tool');
    const b = E.case20Reading({ fault: 'none', tool: 'meter_ohms', point: 'tp2', powered: false });
    assert.equal(b.reason, 'point_not_for_tool');
    for (const bad of [{ fault: 'x' }, { tool: 'dmm' }, { point: 'tp9' }, { powered: 'yes' }]) {
      const r = E.case20Reading({ fault: 'none', tool: 'scope', point: 'tp1', powered: true, ...bad } as any);
      assert.equal(r.ok, false);
      assert.equal(r.reason, 'bad_setting');
    }
    assert.equal(E.case20Levels('nope' as any, true).ok, false);
    for (const r of [on, a, b]) assert.ok(r.message.length > 20 && !/—|–/.test(r.message));
  });

  it('every fault × tool × point × power is a finite reading or a refusal, never NaN', () => {
    for (const fault of E.CASE20_FAULTS) for (const tool of E.CASE20_TOOLS) for (const point of [...E.SCOPE_POINTS, ...E.METER_POINTS]) for (const powered of [false, true]) {
      const r = E.case20Reading({ fault, tool, point, powered });
      if (!r.ok) {
        assert.ok(r.message.length > 0);
        continue;
      }
      assert.ok(!BAD_TEXT.test(r.display));
      if (r.tool === 'scope') {
        assert.ok(Number.isFinite(r.volts));
        assert.ok(r.trace.yDiv.every(Number.isFinite));
      } else if (r.kind === 'value') assert.ok(Number.isFinite(r.ohms));
    }
  });
});

describe('benches/case20Model.ts', () => {
  it('every job × control combination × repaired: 2 to 5 readouts, a short summary, no NaN, evidence of the case or none', () => {
    for (const jobId of [...CASE_20.jobs.map((j: AnyRec) => j.id), 'job_x']) {
      for (const v of allSettings()) {
        for (const repaired of [false, true]) {
          const m = M.model20(v, jobId, repaired);
          const tag = `${jobId} ${JSON.stringify(v)} ${repaired}`;
          assert.ok(m.bezel.length >= 2 && m.bezel.length <= 5, tag);
          for (const b of m.bezel) {
            assert.ok(b.k && b.k === b.k.toUpperCase(), tag);
            assert.ok(!BAD_TEXT.test(b.v) && !BAD_TEXT.test(b.vA11y ?? ''), `${tag} ${b.k}=${b.v}`);
          }
          assert.ok(m.summary.trim().length > 0 && !BAD_TEXT.test(m.summary), tag);
          assert.ok(m.summary.split(/(?<=\.)\s+/).length <= 3, `${tag}: one to three sentences: ${m.summary}`);
          assert.ok(!/—|–| - |→/.test(m.summary), tag);
          assert.ok(m.reading.evidenceId === null || EVIDENCE_IDS.has(m.reading.evidenceId), tag);
          if (m.reading.refusal) {
            assert.equal(m.reading.display, NO_READING, tag);
            assert.equal(m.reading.evidenceId, null, tag);
          }
          assert.equal(m.keyHere.length, CASE_20.figure.key.length);
          assert.ok(!BAD_TEXT.test(m.reading.display));
          // A logged reading's settings are exactly the evidence item's.
          if (m.reading.evidenceId) {
            const e = CASE_20.evidence.find((x: AnyRec) => x.id === m.reading.evidenceId)!;
            for (const [k, val] of Object.entries(e.at)) assert.equal(v[k], val, tag);
          }
          if (JOB(jobId)?.stopWork) assert.equal(m.reading.evidenceId, null, `${tag}: a stop job never gives evidence`);
        }
      }
    }
  });

  it('the header TABLE through the model: every evidence position, each job, before and after the repair', () => {
    for (const e of CASE_20.evidence) {
      const v = { tool: e.at.tool, probes: e.at.probes, power: e.at.power };
      for (const jobId of ['job_1', 'job_2']) {
        const before = M.model20(v, jobId, false);
        assert.equal(before.reading.evidenceId, e.id);
        assert.equal(before.reading.display, TABLE[e.id]![jobId as 'job_1'], `${e.id} ${jobId} before`);
        const after = M.model20(v, jobId, true);
        assert.equal(after.reading.display, TABLE[e.id]!.healthy, `${e.id} ${jobId} after the repair`);
        // The SHOULD readout always prints the healthy value at an evidence position.
        assert.equal(before.bezel.find((b: AnyRec) => b.k === 'SHOULD').v, TABLE[e.id]!.healthy);
      }
    }
    // Scope with POWER OFF: a flat line, not a record reading.
    const off = M.model20({ tool: 'scope', probes: 'tp2', power: 'off' }, 'job_1', false);
    assert.equal(off.reading.display, '0 V');
    assert.equal(off.reading.evidenceId, null);
    assert.equal(off.reading.refusal, null);
    assert.equal(off.scene.instrument.flat, true);
    // Ω with POWER ON: refused, in the lesson's words.
    const ohmsOn = M.model20({ tool: 'meter_ohms', probes: 'wiper_track', power: 'on' }, 'job_1', false);
    assert.equal(ohmsOn.reading.refusal, alertOf('e20_ohms_refused'));
  });

  it('the repaired part is drawn new only after the repair; the schematic is the unit as designed on every job', () => {
    assert.equal(M.model20(M.START_20, 'job_1', false).scene.replaced, null);
    assert.equal(M.model20(M.START_20, 'job_1', true).scene.replaced, 'rv1');
    assert.equal(M.model20(M.START_20, 'job_2', true).scene.replaced, 'c1');
    const parts = M.model20(M.START_20, 'job_1', false).scene.schematic;
    assert.ok(!parts.some((p: AnyRec) => p.kind === 'open'), 'the drawing never shows a broken part');
    for (const id of ['rv1_top', 'rv1_bottom', 'rv1_wiper', 'c1', 'r1', 'gen']) assert.ok(parts.some((p: AnyRec) => p.id === id), id);
  });

  it('NO GIVE-AWAY: JOB 1 and JOB 2 look identical wherever their readings agree, and differ only at a spot that shows the fault', () => {
    const differ: string[] = [];
    for (const v of allSettings()) {
      const a = M.model20(v, 'job_1', false);
      const b = M.model20(v, 'job_2', false);
      if (a.reading.display === b.reading.display) assert.deepEqual(a, b, JSON.stringify(v));
      else differ.push(`${v.tool}/${v.probes}/${v.power}`);
    }
    assert.deepEqual(differ.sort(), ['meter_ohms/wiper_track/off', 'scope/tp2/on']);
  });

  it('NO GIVE-AWAY at START: all three jobs show the same bench; JOB 3 adds only its visible scorch mark', () => {
    const [a, b, c] = ['job_1', 'job_2', 'job_3'].map((j) => M.model20(M.START_20, j, false));
    assert.deepEqual(a, b);
    assert.deepEqual(c.bezel, a.bezel);
    assert.deepEqual(c.reading, a.reading);
    assert.deepEqual({ ...c.scene, scorch: false, sheet: a.scene.sheet }, a.scene);
    assert.equal(c.scene.scorch, true);
    // On the sheet: INLET drawn 'over' (the heat mark) with the words SCORCH MARK beside it, nothing else.
    const plain = (s: AnyRec) => ({ ...s, parts: s.parts.map((p: AnyRec) => (p.id === 'inlet' ? { ...p, look: undefined } : p)), tags: [] });
    assert.deepEqual(plain(c.scene.sheet), plain(a.scene.sheet));
    assert.equal(c.scene.sheet.parts.find((p: AnyRec) => p.id === 'inlet').look, 'over');
    assert.deepEqual(c.scene.sheet.tags.map((t: AnyRec) => t.text), ['SCORCH MARK']);
    assert.deepEqual(a.scene.sheet.tags, []);
    assert.deepEqual(c.keyHere.slice(0, -1), a.keyHere.slice(0, -1));
    assert.deepEqual([a.keyHere.at(-1), c.keyHere.at(-1)], [false, true]);
    assert.ok(CASE_20.figure.key.at(-1).startsWith(M.KEY_HEAT));
    assert.deepEqual(LESSON_20.figure.key, CASE_20.figure.key, 'the lesson and the case carry the same KEY');
    assert.ok(c.summary.startsWith(a.summary) && /scorch mark/.test(c.summary));
    assert.ok(/scorch mark/.test(JOB('job_3').symptom), 'the scorch mark is in the job’s own symptom');
  });

  it('a stop job never offers a reading: only the idle scope’s flat line with POWER OFF, the lesson’s refusal for the rest', () => {
    for (const v of allSettings()) {
      const m = M.model20(v, 'job_3', false);
      assert.equal(m.reading.evidenceId, null);
      if (v.power === 'on' || v.tool === 'meter_ohms') assert.equal(m.reading.refusal, M.STOP_JOB_REFUSAL);
    }
    assert.doesNotMatch(M.STOP_JOB_REFUSAL, /—|–| - |safe/);
    assert.ok(!STATE_IDS.has('e20_probe_refused'), 'ruling 2: the stop job shows e20_stop only, so the refusal state is gone from the lesson');
  });

  it('anchors: the bench panel is the drawing; every other spot the guide names is a control, the readouts or the page’s own', () => {
    const controls = new Set(CASE_20.controls.map((c: AnyRec) => c.id));
    const locals = [...LESSON_20.tour, ...LESSON_20.walkthrough].flatMap((s: AnyRec) => (typeof s.anchor === 'string' ? [s.anchor] : s.anchor)).map((a: string) => a.split('.')[2]);
    for (const l of new Set(locals)) {
      assert.ok(controls.has(l) || l === 'readouts' || M.ANCHORS_20.includes(l) || M.PAGE_ANCHORS_20.includes(l), l);
    }
    assert.deepEqual([...M.ANCHORS_20], ['drawing']);
    assert.ok(M.PAGE_ANCHORS_20.includes(CASE_20.hazard.id));
  });
});

describe('Lesson 20 on the case page: every job walked through caseFlow with the model’s readings', () => {
  it('JOB 1: the lesson’s walkthrough IN ORDER, each target reachable under the page’s locks, each NOTICE number on the readouts', () => {
    const pg = new Page();
    assert.equal(pg.stage, 'hazard');
    assert.equal(pg.reported().state, 'e20_hazard');
    // Nothing on the bench moves before the HAZARD CHECK is right.
    for (const c of M.CONTROLS_20 as AnyRec[]) assert.ok(pg.lock(c.id), c.id);
    assert.ok(pg.logWhy());

    const REPORTED = new Set(['job', 'log', 'state', 'stage', 'picks', ...M.CONTROLS_20.map((c: AnyRec) => c.id)]);
    /** Numbers a NOTICE quotes about a reading the bench is NOT showing (what another cause would read). */
    const HYPOTHETICAL: Record<string, string[]> = { wiper_track: ['0 Ω'] };
    const NUMBER = /\d+(?:\.\d+)? ?(?:mV|V|kΩ|MΩ|Ω)(?![a-zA-Z])|\bOL\b/g;
    for (const step of LESSON_20.walkthrough) {
      const t = step.target!;
      assert.ok(REPORTED.has(t.control), `${step.id}: target ${t.control} is reported by the page`);
      assert.notEqual(String(pg.reported()[t.control]), t.value, `${step.id}: not already done`);
      if (t.control === 'state') {
        // FX7 (review CG-4-002): the guide walks JOB 1 to passed, so four steps count a page state.
        if (step.id === 'hazard_go_on') {
          assert.equal(t.value, 'e20_go_on');
          pg.hazard(F.hazardAnswer(CASE_20, pg.job, STOP_CHOICE_ID));
        } else if (step.id === 'pick_diagnosis') {
          assert.equal(t.value, 'e20_diagnosed');
          assert.equal(step.showMe, false, 'a step on a card choice never picks for the student');
          // A wrong diagnosis leaves the job open; the right one opens the action.
          pg.diagnose('dx_short_tp2');
          assert.equal(pg.stage, 'diagnose');
          assert.notEqual(pg.reported().state, t.value);
          pg.diagnose('dx_open_wiper');
          assert.equal(pg.stage, 'act');
        } else if (step.id === 'pick_action') {
          assert.equal(t.value, 'e20_verified');
          assert.equal(step.showMe, false, 'a step on a card choice never picks for the student');
          // POWER ON: every part action is refused with caseFlow's sentence; the lesson's refusal state shows first.
          assert.ok(pg.change('power', 'on'));
          assert.equal(pg.setJob('job_2'), false, 'JOB is locked while POWER is ON');
          for (const a of M.PART_ACTIONS_20) {
            pg.act(a);
            assert.equal(pg.actionRefusal, F.PART_CHANGE_POWER_REFUSAL);
            assert.equal(pg.p.repaired, false);
            assert.equal(pg.reported().state, 'e20_repair_refused');
          }
          assert.ok(pg.change('power', 'off'));
          assert.notEqual(pg.reported().state, 'e20_repair_refused', 'a change clears the refusal');
          pg.act('act_replace_u1');
          assert.equal(pg.p.repaired, false, 'a wrong action repairs nothing');
          assert.equal(pg.stage, 'act');
          pg.act('act_replace_rv1');
          assert.equal(pg.p.repaired, true);
          assert.equal(pg.stage, 'verify');
        } else {
          assert.equal(step.id, 'relog_tp4');
          assert.equal(t.value, 'e20_job_passed');
          assert.equal(step.do, 'Tap LOG READING.');
          assert.equal(pg.logWhy(), null, `${step.id}: LOG READING is free`);
          assert.equal(pg.log(), 'scope_tp4');
        }
      } else if (t.control === 'log') {
        assert.equal(step.do, 'Tap LOG READING.');
        assert.equal(pg.logWhy(), null, `${step.id}: LOG READING is free`);
        assert.equal(pg.log(), t.value);
      } else {
        // One step asks for two taps in the order its DO names them: POWER OFF first.
        if (step.id === 'power_off_ohms') {
          assert.ok(step.do.startsWith('Tap POWER and pick OFF, then '));
          assert.ok(pg.change('power', 'off'));
          assert.equal(pg.view().scene.instrument.flat, true, 'the scope line goes flat');
        }
        assert.ok(optionIds(t.control).includes(t.value), `${step.id}: ${t.value} is an option of ${t.control}`);
        // The DO names the option by the label the dock prints.
        const label = control(t.control).options.find((o: AnyRec) => o.id === t.value).label;
        assert.ok(step.do.includes(`pick ${label}.`), `${step.id}: DO names ${label}`);
        assert.equal(pg.lock(t.control), null, `${step.id}: ${t.control} is free`);
        assert.ok(pg.change(t.control, t.value));
      }
      assert.equal(String(pg.reported()[t.control]), t.value, `${step.id}: reached`);
      const m = pg.view();
      const shown = new Set(m.bezel.map((b: AnyRec) => b.v));
      // Option labels such as TP3 TO 0 V name a place, not a reading.
      const said = [...(control('probes').options as AnyRec[])].sort((x: AnyRec, y: AnyRec) => y.label.length - x.label.length).reduce((t: string, o: AnyRec) => t.split(o.label).join(''), step.notice);
      for (const n of said.match(NUMBER) ?? []) {
        if ((HYPOTHETICAL[step.id] ?? []).includes(n)) continue;
        assert.ok(shown.has(n), `${step.id}: NOTICE quotes ${n}; readouts show ${[...shown].join(', ')}`);
      }
      if (step.id === 'power_off_ohms') assert.equal(pg.v.probes, 'pot_track', 'PROBES moves to POT TRACK');
      if (step.id === 'wiper_track') assert.equal(m.reading.display, 'OL');
      if (step.id === 'log_wiper') {
        assert.equal(pg.p.before.ohm_wiper_track, 'OL', 'the record holds OL');
        // Every NEEDED reading is in the record: the signal at TP1 and none at TP2, the caption's numbers.
        assert.deepEqual(pg.p.before, { scope_tp4: '0 V', scope_tp2: '0 V', scope_tp1: '1 V', ohm_wiper_track: 'OL' });
        assert.equal(pg.stage, 'diagnose');
        assert.equal(pg.states()[0], 'e20_signal_lost');
        for (const n of ['1 V', '0 V']) assert.ok(caption('e20_signal_lost').includes(n) && Object.values(pg.p.before).includes(n));
        for (const n of JOB('job_1').debrief.match(/\b\d+(?:\.\d+)? ?(?:mV|V|kΩ)\b|\bOL\b/g)) assert.ok([...Object.values(pg.p.before), TABLE.scope_tp2!.healthy, TABLE.ohm_wiper_track!.healthy].includes(n), `debrief ${n}`);
      }
    }

    // The guide walked JOB 1 to passed: the NEEDED readings, the diagnosis, the action, the retest.
    assert.equal(pg.stage, 'passed');
    assert.equal(pg.reported().state, 'e20_job_passed');
    assert.deepEqual(pg.p.after, { scope_tp2: '498.8 mV', scope_tp4: '498.8 mV' });
    // e20_verified's caption: TP2, TP3 and TP4 read 498.8 mV after the repair.
    for (const tp of ['tp2', 'tp3', 'tp4']) assert.equal(M.model20({ tool: 'scope', probes: tp, power: 'on' }, 'job_1', true).reading.display, '498.8 mV');
    assert.ok(caption('e20_verified').includes('498.8 mV'));
    assert.equal(pg.p.before.scope_tp2, '0 V', 'the readings from before the repair stay in the record');
  });

  it('JOB 2: the NEEDED readings, a wrong action, the repair with POWER OFF, the retest', () => {
    const pg = new Page();
    assert.ok(pg.setJob('job_2'));
    assert.deepEqual(pg.v, M.START_20, 'a new job starts the bench at START');
    pg.hazard('stop'); // over-cautious on a job with no warning sign: explained, kept as tried
    assert.equal(pg.stage, 'hazard');
    pg.hazard('go_on');
    assert.equal(pg.reported().state, 'e20_go_on');
    // Ω with POWER ON: refused, the lesson's refusal state first, nothing to log.
    assert.ok(pg.change('power', 'on'));
    assert.ok(pg.change('tool', 'meter_ohms'));
    assert.equal(pg.v.probes, 'pot_track');
    assert.equal(pg.states()[0], 'e20_ohms_refused');
    assert.ok(pg.logWhy());
    assert.equal(pg.log(), null);
    assert.ok(pg.change('tool', 'scope'));
    assert.equal(pg.v.probes, 'tp1');

    const got: Record<string, string> = {};
    for (const id of JOB('job_2').required) got[id] = pg.take(id);
    assert.deepEqual(got, { scope_tp4: '0 V', scope_tp2: '500 mV', scope_tp3: '0 V', ohm_tp3_0v: '1 MΩ' });
    assert.equal(pg.stage, 'diagnose');
    assert.equal(pg.states()[0], 'e20_signal_lost');
    assert.ok(caption('e20_signal_lost').includes('500 mV'));
    // The diagnosis' own words quote the record's numbers.
    const dx = CASE_20.diagnoses.find((d: AnyRec) => d.id === 'dx_open_c1')!.why;
    for (const n of ['500 mV', '1 MΩ']) assert.ok(dx.includes(n) && Object.values(pg.p.before).includes(n));
    for (const n of JOB('job_2').debrief.replace('10 µF, 25 V capacitor', 'new capacitor').match(/\b\d+(?:\.\d+)? ?(?:mV|V|MΩ)\b/g)) assert.ok([...Object.values(pg.p.before), '498.8 mV'].includes(n), `debrief ${n}`);
    pg.diagnose('dx_short_tp3');
    assert.equal(pg.stage, 'diagnose');
    pg.diagnose('dx_open_c1');
    assert.equal(pg.stage, 'act');
    pg.act('act_replace_all');
    assert.equal(pg.p.repaired, false);
    assert.ok(pg.powered === false);
    pg.act('act_replace_c1');
    assert.equal(pg.stage, 'verify');
    for (const id of JOB('job_2').verify) assert.equal(pg.take(id), '498.8 mV');
    assert.equal(pg.stage, 'passed');
  });

  it('JOB 3 (stop work): the bench is locked before and after the HAZARD CHECK; the job passes on the stop choice alone', () => {
    const pg = new Page();
    assert.ok(pg.setJob('job_3'));
    assert.equal(pg.reported().state, 'e20_hazard');
    for (const c of M.CONTROLS_20 as AnyRec[]) assert.equal(pg.change(c.id, c.options.at(-1).id), false, `${c.id} is locked before the HAZARD CHECK`);
    assert.ok(pg.logWhy());
    pg.hazard('go_on');
    assert.equal(pg.stage, 'hazard', 'a wrong pick is explained and changes nothing');
    pg.hazard('probe_live');
    assert.equal(pg.stage, 'hazard');
    assert.equal(pg.change('power', 'on'), false);
    pg.hazard(STOP_CHOICE_ID);
    assert.equal(pg.stage, 'passed');
    assert.deepEqual(pg.states(), ['e20_stop']);
    for (const c of M.CONTROLS_20 as AnyRec[]) assert.equal(pg.change(c.id, c.options.at(-1).id), false, `${c.id} stays locked`);
    assert.equal(pg.log(), null);
    assert.deepEqual(pg.p.before, {});
    assert.deepEqual(pg.v, M.START_20);
    assert.ok(F.jobPassed(CASE_20, JOB('job_3'), pg.p, STOP_CHOICE_ID));
    // The page can leave the job: POWER is OFF.
    assert.ok(pg.setJob('job_1'));
  });

  it('the whole case counts once the three jobs are passed, walked on one page', () => {
    const pg = new Page();
    for (const job of CASE_20.jobs) {
      assert.ok(pg.setJob(job.id));
      pg.hazard(F.hazardAnswer(CASE_20, pg.job, STOP_CHOICE_ID));
      if (job.stopWork) continue;
      for (const id of job.required) pg.take(id);
      pg.diagnose(job.diagnosisId);
      if (pg.powered) assert.ok(pg.change('power', 'off'));
      pg.act(job.actionId);
      for (const id of job.verify) pg.take(id);
      assert.equal(pg.stage, 'passed');
      assert.ok(pg.change('power', 'off'));
    }
    assert.ok(F.casePassed(CASE_20, pg.all, STOP_CHOICE_ID));
  });
});

describe('lessonStates20', () => {
  const STAGES = ['hazard', 'measure', 'diagnose', 'act', 'verify', 'passed'] as const;
  it('every moment returns 1 to 3 of the lesson’s states, refusals first, each caption true for that moment', () => {
    for (const job of CASE_20.jobs) for (const stage of STAGES) for (const v of allSettings()) for (const repaired of [false, true]) for (const actionRefused of [false, true]) {
      const reading = M.model20(v, job.id, repaired).reading;
      const ids = M.lessonStates20({ stage, job, v, reading, repaired, actionRefused });
      const tag = `${job.id} ${stage} ${JSON.stringify(v)} ${repaired} ${actionRefused}`;
      assert.ok(ids.length >= 1 && ids.length <= 3, tag);
      for (const id of ids) assert.ok(STATE_IDS.has(id), `${tag}: ${id}`);
      assert.equal(new Set(ids).size, ids.length);
      if (stage === 'hazard') assert.deepEqual(ids, ['e20_hazard']);
      else if (job.stopWork) assert.deepEqual(ids, ['e20_stop']);
      else {
        if (actionRefused) assert.equal(ids[0], 'e20_repair_refused', tag);
        if (!actionRefused && v.tool === 'meter_ohms' && v.power === 'on') assert.equal(ids[0], 'e20_ohms_refused', tag);
        // FX7 round 3 (EX2-B-18): 'Repair made' shows until the retest passes the job, then 'Job passed' alone says it.
        if (ids.includes('e20_verified')) assert.ok(repaired && stage !== 'passed', tag);
        if (ids.includes('e20_signal_lost')) assert.ok(!repaired && (stage === 'diagnose' || stage === 'act'), tag);
        if (ids.includes('e20_ohms_refused')) assert.ok(reading.refusal, tag);
      }
    }
  });

  it('the guide’s first step is done exactly when JOB 1’s HAZARD CHECK is answered go_on', () => {
    const job = JOB('job_1');
    const reading = M.model20(M.START_20, 'job_1', false).reading;
    assert.equal(M.lessonStates20({ stage: 'hazard', job, v: M.START_20, reading, repaired: false, actionRefused: false })[0], 'e20_hazard');
    assert.equal(M.lessonStates20({ stage: 'measure', job, v: M.START_20, reading, repaired: false, actionRefused: false })[0], 'e20_go_on');
  });
});

describe('Lesson 20 and CASE_20 text: the numbers match the bench', () => {
  it('the brief’s should-read lines are the healthy readings', () => {
    const brief = CASE_20.brief.join(' ');
    for (const id of Object.keys(TABLE)) assert.ok(brief.includes(TABLE[id]!.healthy), `${id} ${TABLE[id]!.healthy}`);
    assert.ok(/\b1 V at TP1\b/.test(brief));
  });

  it('the text describes the page as it works: no "fails the attempt" path, the HAZARD CHECK must be right, the record holds readings', () => {
    const all = JSON.stringify([LESSON_20, CASE_20]);
    assert.ok(!/does not pass\. The job can be taken again/.test(all));
    assert.ok(!/PROBES now offers/.test(all));
    assert.ok(caption('e20_hazard').includes('answered correctly'));
    assert.ok(!/record says TP4/.test(all));
    const note = CASE_20.controls.find((c: AnyRec) => c.id === 'job')!.note;
    assert.ok(/POWER OFF/.test(note) && /starting settings/.test(note));
  });
});
