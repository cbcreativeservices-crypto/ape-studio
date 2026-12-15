/**
 * Electronics Workbench lab — the order of work on a service-bench case
 * (src/screens/lab/electronics/pages/caseFlow.ts). Walks every job of the
 * three final cases and Lesson 20's case the right way and several wrong ways, on the data only
 * (no bench, no React): hazard first, evidence before a diagnosis, POWER off
 * before a part changes, the repair verified with readings taken again.
 */
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  EMPTY_JOB,
  PART_CHANGE_POWER_REFUSAL,
  caseFlowProblems,
  casePassed,
  hazardAnswer,
  jobStage,
  logReading,
  missing,
  pickAction,
  pickDiagnosis,
  pickHazard,
  type JobProgress,
} from '../src/screens/lab/electronics/pages/caseFlow.ts';
import { CASE_A, STOP_CHOICE_ID as STOP_A } from '../src/screens/lab/electronics/data/caseA.ts';
import { CASE_B, STOP_CHOICE_ID as STOP_B } from '../src/screens/lab/electronics/data/caseB.ts';
import { CASE_C, STOP_CHOICE_ID as STOP_C } from '../src/screens/lab/electronics/data/caseC.ts';
import { CASE_20, STOP_CHOICE_ID as STOP_20 } from '../src/screens/lab/electronics/data/case20.ts';
import { CASE_PART_ACTIONS } from '../src/screens/lab/electronics/data/caseParts.ts';
import type { CaseDef } from '../src/screens/lab/electronics/labTypes.ts';

const CASES: readonly { def: CaseDef; stop: string }[] = [
  { def: CASE_A, stop: STOP_A },
  { def: CASE_B, stop: STOP_B },
  { def: CASE_C, stop: STOP_C },
  { def: CASE_20, stop: STOP_20 },
];

const logAll = (def: CaseDef, jobIdx: number, p: JobProgress, stop: string, ids: readonly string[]): JobProgress => ids.reduce((acc, id) => logReading(def, def.jobs[jobIdx]!, acc, stop, id, `value of ${id}`), p);

describe('electronics case flow', () => {
  for (const { def, stop } of CASES) {
    const parts = CASE_PART_ACTIONS[def.id] ?? [];

    test(`${def.id}: the case's wiring is sound`, () => {
      assert.deepEqual(caseFlowProblems(def, stop, parts), []);
    });

    def.jobs.forEach((job, i) => {
      test(`${def.id} ${job.id}: the right path passes, and only in order`, () => {
        let p: JobProgress = EMPTY_JOB;
        assert.equal(jobStage(def, job, p, stop), 'hazard');

        // Nothing is logged, diagnosed or done before the hazard check.
        assert.equal(logAll(def, i, p, stop, def.evidence.map((e) => e.id)), p);
        assert.equal(pickDiagnosis(def, job, p, stop, job.diagnosisId), p);
        assert.equal(pickAction(def, job, p, stop, job.actionId, false, parts).progress, p);

        // A wrong hazard pick is kept as tried and changes nothing else.
        const wrong = def.hazard.choices.find((c) => c.id !== hazardAnswer(def, job, stop))!;
        p = pickHazard(p, wrong.id);
        assert.equal(jobStage(def, job, p, stop), 'hazard');
        p = pickHazard(p, hazardAnswer(def, job, stop));

        if (job.stopWork) {
          assert.equal(jobStage(def, job, p, stop), 'passed');
          // No reading is ever taken on a stop-work unit.
          assert.equal(logAll(def, i, p, stop, def.evidence.map((e) => e.id)), p);
          return;
        }

        assert.equal(jobStage(def, job, p, stop), 'measure');
        // A diagnosis without the evidence does not count.
        assert.equal(pickDiagnosis(def, job, p, stop, job.diagnosisId), p);
        // All but one required reading: still measuring.
        p = logAll(def, i, p, stop, job.required.slice(0, -1));
        assert.equal(jobStage(def, job, p, stop), 'measure');
        assert.deepEqual(missing(job.required, p.before), job.required.slice(-1));
        p = logAll(def, i, p, stop, job.required.slice(-1));
        assert.equal(jobStage(def, job, p, stop), 'diagnose');

        // A wrong diagnosis is kept as tried; the action stays shut.
        const wrongDx = def.diagnoses.find((c) => c.id !== job.diagnosisId)!;
        p = pickDiagnosis(def, job, p, stop, wrongDx.id);
        assert.equal(jobStage(def, job, p, stop), 'diagnose');
        assert.equal(pickAction(def, job, p, stop, job.actionId, false, parts).progress, p);
        p = pickDiagnosis(def, job, p, stop, job.diagnosisId);
        assert.equal(jobStage(def, job, p, stop), 'act');

        // A part is never changed with POWER on, whichever action it is.
        for (const a of parts) {
          const r = pickAction(def, job, p, stop, a, true, parts);
          assert.equal(r.refusal, PART_CHANGE_POWER_REFUSAL);
          assert.equal(r.progress, p);
        }
        // A wrong action repairs nothing.
        const wrongAct = def.actions.find((c) => c.id !== job.actionId)!;
        p = pickAction(def, job, p, stop, wrongAct.id, false, parts).progress;
        assert.equal(p.repaired, false);
        assert.equal(jobStage(def, job, p, stop), 'act');
        p = pickAction(def, job, p, stop, job.actionId, false, parts).progress;
        assert.equal(p.repaired, true);
        assert.equal(jobStage(def, job, p, stop), 'verify');

        // Readings from before the action do not verify it.
        assert.deepEqual(missing(job.verify, p.after), job.verify);
        p = logAll(def, i, p, stop, job.verify);
        assert.equal(jobStage(def, job, p, stop), 'passed');
        // The readings from before the action are still in the record.
        for (const id of job.required) assert.ok(id in p.before);
      });
    });

    test(`${def.id}: the case counts only when every job is passed`, () => {
      const done: Record<string, JobProgress> = {};
      for (const job of def.jobs) {
        assert.equal(casePassed(def, done, stop), false);
        let p = pickHazard(EMPTY_JOB, hazardAnswer(def, job, stop));
        if (!job.stopWork) {
          p = job.required.reduce((acc, id) => logReading(def, job, acc, stop, id, 'x'), p);
          p = pickDiagnosis(def, job, p, stop, job.diagnosisId);
          p = pickAction(def, job, p, stop, job.actionId, false, parts).progress;
          p = job.verify.reduce((acc, id) => logReading(def, job, acc, stop, id, 'y'), p);
        }
        done[job.id] = p;
      }
      assert.equal(casePassed(def, done, stop), true);
    });
  }

  test('an unknown reading id is never written into a record', () => {
    const job = CASE_B.jobs[0]!;
    const p = pickHazard(EMPTY_JOB, hazardAnswer(CASE_B, job, STOP_B));
    assert.equal(logReading(CASE_B, job, p, STOP_B, 'not_a_reading', '1 V'), p);
  });
});
