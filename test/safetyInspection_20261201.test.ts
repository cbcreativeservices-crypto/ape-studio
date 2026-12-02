/**
 * Pro Audio Safety Lab — the Safety Inspector and final assessment engines
 * (owner build go 2026-12-01; spec §10–§11; defaults S4, S5, S6 PAUSED for the
 * owner's review). Pure engines, no React.
 *
 *   1. inspection scoring: every critical hazard found AND addressed; ≥ 80% of
 *      the non-critical hazards; an unsafe control on a critical hazard fails;
 *      an unsafe action on a normal item fails; normal items left as proceed
 *      are right; "pending qualified confirmation" counts as addressed;
 *   2. guided vs assessment: the count and the markers show only in guided
 *      practice; an accessible label never gives the answer away in the final
 *      inspection;
 *   3. data: every environment and variant is reachable and passable, every
 *      variant's object ids resolve, every object links to a lesson;
 *   4. the 18 decisions: all critical + 15 passes; 17 with one critical wrong
 *      fails; 14 with all critical fails; a missing answer fails;
 *   5. credit only ever ADDS (a repeat pass adds nothing), and the overall pass
 *      needs both gates; the final inspection is reproducible from its seed.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ENVIRONMENTS, INSPECT_VARIANTS, ASSESSMENT, SAFETY_LESSONS } from '../src/screens/lab/safety/data/index.ts';
import { ASSESSMENT_UNIT, FINAL_INSPECTION_UNIT, REQUIRED_INSPECTIONS } from '../src/screens/lab/safety/units.ts';
import type { InspectEnvironment, InspectObject } from '../src/screens/lab/safety/labTypes.ts';
import {
  evaluateInspection,
  evaluateObject,
  hazardCountShown,
  markerShown,
  feedbackShown,
  objectA11yLabel,
  inspectionObjects,
  objectLetter,
  OBJECT_LESSON,
  lessonFor,
  recordInspectionPass,
  inspectionUnit,
  pickVariant,
  neededNonCritical,
  SIM_WORDS,
  STATUS_WORDS,
  type InspectionRecords,
  type ObjectRecord,
} from '../src/screens/lab/safety/engine/inspection.ts';
import {
  evaluateDecisions,
  recordAssessmentPass,
  assessmentPassed,
  finalInspectionFor,
  evaluateFinalInspection,
  ASSESSMENT_PASS_MIN_CORRECT,
} from '../src/screens/lab/safety/engine/assessment.ts';

const env = (id: string) => ENVIRONMENTS.find((e) => e.id === id)!;

/** What a careful learner records: every hazard found, classified, its valid
 *  controls chosen (no unsafe one), its own decision; every normal item left
 *  in normal use. */
function goodRecord(o: InspectObject): ObjectRecord {
  if (!o.hazard) return { inspected: true, classification: 'no_hazard', controls: o.controls.filter((c) => c.valid).map((c) => c.id), decision: 'proceed' };
  return { inspected: true, classification: 'hazard', exposed: o.exposed, severity: o.severity, controls: o.controls.filter((c) => c.valid).map((c) => c.id), decision: o.decision };
}
function allGood(e: InspectEnvironment, ids?: readonly string[]): Record<string, ObjectRecord> {
  return Object.fromEntries(inspectionObjects(e, ids).map((o) => [o.id, goodRecord(o)]));
}

describe('1. inspection scoring', () => {
  const studio = env('studio');

  it('every hazard addressed and every normal item in normal use passes', () => {
    const r = evaluateInspection(studio, allGood(studio));
    assert.equal(r.passed, true);
    assert.deepEqual(r.missed, []);
    assert.equal(r.critical.addressed, r.critical.total);
  });

  it('a critical hazard never inspected fails, however good the rest', () => {
    const rec = allGood(studio);
    delete rec.damaged_lead;
    const r = evaluateInspection(studio, rec);
    assert.equal(r.passed, false);
    assert.deepEqual(r.missedCritical, ['damaged_lead']);
    assert.equal(r.outcomes.find((x) => x.id === 'damaged_lead')!.reason, 'not_inspected');
  });

  it('inspected is not corrected: inspected and classified but no control fails a critical hazard', () => {
    const rec = allGood(studio);
    rec.exit_cases = { inspected: true, classification: 'hazard', decision: 'correct' };
    const r = evaluateInspection(studio, rec);
    assert.equal(r.passed, false);
    assert.equal(r.outcomes.find((x) => x.id === 'exit_cases')!.reason, 'no_valid_control');
  });

  it('an unsafe control on a critical hazard fails, even beside a valid one', () => {
    const rec = allGood(studio);
    rec.damaged_lead = { ...rec.damaged_lead, controls: ['isolate_tag', 'tape'] };
    const r = evaluateInspection(studio, rec);
    assert.equal(r.passed, false);
    assert.deepEqual(r.unsafeOnCritical, ['damaged_lead']);
    assert.equal(r.outcomes.find((x) => x.id === 'damaged_lead')!.state, 'unsafe');
  });

  it('a critical hazard with decision "proceed" is not addressed', () => {
    const rec = allGood(studio);
    rec.monitor_stack = { ...rec.monitor_stack, decision: 'proceed' };
    const r = evaluateInspection(studio, rec);
    assert.equal(r.passed, false);
    assert.equal(r.outcomes.find((x) => x.id === 'monitor_stack')!.reason, 'decision_proceed');
  });

  it('a hazard classified as no apparent hazard is missed', () => {
    const o = studio.objects.find((x) => x.id === 'hot_cue')!;
    const out = evaluateObject(o, { ...goodRecord(o), classification: 'no_hazard' });
    assert.equal(out.ok, false);
    assert.equal(out.reason, 'classified_normal');
  });

  it('an unsafe action on a normal item fails the inspection', () => {
    const rec = allGood(studio);
    rec.class2_supply = { inspected: true, classification: 'no_hazard', controls: ['swap_plug'], decision: 'proceed' };
    const r = evaluateInspection(studio, rec);
    assert.equal(r.passed, false);
    assert.deepEqual(r.unsafeOnNormal, ['class2_supply']);
  });

  it('normal items left as proceed are right — also when never opened', () => {
    const rec = allGood(studio);
    delete rec.class2_supply;
    delete rec.routed_cable;
    delete rec.earplugs;
    const r = evaluateInspection(studio, rec);
    assert.equal(r.passed, true);
    for (const id of ['class2_supply', 'routed_cable', 'earplugs']) assert.equal(r.outcomes.find((x) => x.id === id)!.state, 'normal');
  });

  it('a needless (not unsafe) action on a normal item is a miss but does not fail', () => {
    const rec = allGood(studio);
    rec.class2_supply = { inspected: true, classification: 'hazard', controls: ['remove'], decision: 'hold' };
    const r = evaluateInspection(studio, rec);
    assert.equal(r.passed, true);
    assert.ok(r.missed.includes('class2_supply'));
    assert.equal(r.outcomes.find((x) => x.id === 'class2_supply')!.reason, 'needless_action');
  });

  it('a control that needs an authorized role counts as addressed, held pending qualified confirmation', () => {
    const rec = allGood(studio);
    rec.damaged_lead = { ...rec.damaged_lead, controls: ['isolate_tag'] };
    const r = evaluateInspection(studio, rec);
    assert.equal(r.passed, true);
    assert.deepEqual(r.pending, ['damaged_lead']);
    const out = r.outcomes.find((x) => x.id === 'damaged_lead')!;
    assert.equal(out.state, 'pending');
    assert.equal(SIM_WORDS[out.state], 'Held — pending qualified confirmation');
  });

  it('≥ 80% of the non-critical hazards: 4 of 5 passes, 3 of 5 fails', () => {
    assert.equal(neededNonCritical(5), 4);
    assert.equal(neededNonCritical(10), 8);
    assert.equal(neededNonCritical(2), 2);
    assert.equal(neededNonCritical(0), 0);
    const base = studio.objects.find((o) => o.id === 'hot_cue')!;
    const crit = studio.objects.find((o) => o.id === 'damaged_lead')!;
    const synthetic: InspectEnvironment = {
      ...studio,
      objects: [crit, ...[1, 2, 3, 4, 5].map((i) => ({ ...base, id: `nc${i}`, at: { x: 0.1 * i, y: 0.5 } }))],
    };
    const rec = allGood(synthetic);
    rec.nc5 = { inspected: true };
    assert.equal(evaluateInspection(synthetic, rec).passed, true);
    rec.nc4 = { inspected: true };
    const r = evaluateInspection(synthetic, rec);
    assert.equal(r.passed, false);
    assert.deepEqual(r.nonCritical, { total: 5, addressed: 3, needed: 4 });
    assert.deepEqual(r.missedCritical, []);
  });

  it('an unsafe control on a NON-critical hazard is a miss, not an instant fail', () => {
    const o = studio.objects.find((x) => x.id === 'hot_cue')!;
    const out = evaluateObject(o, { ...goodRecord(o), controls: ['mute_reset', 'test_on_singer'] });
    assert.equal(out.ok, false);
    assert.equal(out.fails, false);
  });

  it('nothing ever reads "safe"', () => {
    for (const w of [...Object.values(SIM_WORDS), ...Object.values(STATUS_WORDS)]) assert.doesNotMatch(w, /\bsafe\b/i);
  });
});

describe('2. guided practice vs the final inspection', () => {
  it('the hazard count and markers show only in guided practice', () => {
    for (const e of ENVIRONMENTS) {
      const objs = inspectionObjects(e);
      assert.equal(hazardCountShown('guided', objs), objs.filter((o) => o.hazard).length);
      assert.equal(hazardCountShown('assessment', objs), null);
      for (const o of objs) {
        assert.equal(markerShown('guided', o), o.hazard);
        assert.equal(markerShown('assessment', o), false);
      }
    }
    assert.equal(feedbackShown('guided'), true);
    assert.equal(feedbackShown('assessment'), false);
  });

  it('the final inspection’s accessible labels never give the answer away', () => {
    for (const v of INSPECT_VARIANTS) {
      const e = env(v.env);
      inspectionObjects(e, v.objectIds).forEach((o, i) => {
        for (const st of ['unseen', 'inspected', 'recorded'] as const) {
          const label = objectA11yLabel('assessment', o, objectLetter(i), st);
          assert.doesNotMatch(label, /hazard|critical|normal|distractor|danger/i, `${v.id}/${o.id}: ${label}`);
        }
      });
    }
  });

  it('guided labels name the marked hazards', () => {
    const e = env('touring');
    for (const o of inspectionObjects(e)) assert.equal(/Marked as a hazard/.test(objectA11yLabel('guided', o, 'A', 'unseen')), o.hazard);
  });

  it('list order is reading order (top to bottom, then left to right) and lettered A, B, C…', () => {
    const objs = inspectionObjects(env('studio'));
    for (let i = 1; i < objs.length; i++) assert.ok(objs[i - 1].at.y <= objs[i].at.y);
    assert.equal(objectLetter(0), 'A');
    assert.equal(objectLetter(8), 'I');
  });
});

describe('3. every scene is reachable and authored right', () => {
  it('all eight environments can be passed, and only by a full set of good records', () => {
    assert.equal(ENVIRONMENTS.length, 8);
    for (const e of ENVIRONMENTS) {
      assert.equal(evaluateInspection(e, allGood(e)).passed, true, `${e.id}: a good path passes`);
      assert.equal(evaluateInspection(e, {}).passed, false, `${e.id}: doing nothing fails`);
      for (const o of e.objects.filter((x) => x.critical)) {
        assert.ok(o.controls.some((c) => c.unsafe), `${e.id}/${o.id}: a critical object offers an unsafe control to reject`);
      }
    }
  });

  it('every variant’s object ids resolve, and every variant can be passed', () => {
    for (const v of INSPECT_VARIANTS) {
      const e = env(v.env);
      assert.ok(e, `${v.id}: environment`);
      for (const id of v.objectIds) assert.ok(e.objects.some((o) => o.id === id), `${v.id}: ${id}`);
      assert.equal(inspectionObjects(e, v.objectIds).length, v.objectIds.length);
      assert.equal(evaluateFinalInspection({ variant: v, env: e }, allGood(e, v.objectIds)).passed, true, `${v.id}`);
    }
  });

  it('every object links to a real lesson (the STOP link)', () => {
    const ids = new Set(SAFETY_LESSONS.map((l) => l.id));
    for (const e of ENVIRONMENTS) {
      assert.deepEqual(Object.keys(OBJECT_LESSON[e.id]).sort(), e.objects.map((o) => o.id).sort(), `${e.id}: lesson map`);
      for (const o of e.objects) assert.ok(ids.has(lessonFor(e.id, o.id)!), `${e.id}/${o.id}`);
    }
  });
});

describe('4. the 18 decisions', () => {
  const allRight = () => Object.fromEntries(ASSESSMENT.map((i) => [i.id, i.correctId]));
  const wrongId = (id: string) => ASSESSMENT.find((i) => i.id === id)!.choices.find((c) => c.id !== ASSESSMENT.find((i) => i.id === id)!.correctId)!.id;
  const ordinary = ASSESSMENT.filter((i) => !i.critical).map((i) => i.id);
  const critical = ASSESSMENT.filter((i) => i.critical).map((i) => i.id);

  it('18 decisions, 12 critical, pass mark 15', () => {
    assert.equal(ASSESSMENT.length, 18);
    assert.equal(critical.length, 12);
    assert.equal(ASSESSMENT_PASS_MIN_CORRECT, 15);
  });
  it('all right passes', () => assert.equal(evaluateDecisions(allRight()).passed, true));
  it('every critical right and 15 of 18 passes', () => {
    const a = allRight();
    for (const id of ordinary.slice(0, 3)) a[id] = wrongId(id);
    const r = evaluateDecisions(a);
    assert.equal(r.correct, 15);
    assert.equal(r.passed, true);
  });
  it('17 of 18 with one critical wrong fails', () => {
    const a = allRight();
    a[critical[0]] = wrongId(critical[0]);
    const r = evaluateDecisions(a);
    assert.equal(r.correct, 17);
    assert.equal(r.passed, false);
    assert.deepEqual(r.wrongCritical, [critical[0]]);
  });
  it('14 of 18 with every critical right fails', () => {
    const a = allRight();
    for (const id of ordinary.slice(0, 4)) a[id] = wrongId(id);
    const r = evaluateDecisions(a);
    assert.equal(r.correct, 14);
    assert.equal(r.criticalAllCorrect, true);
    assert.equal(r.passed, false);
  });
  it('a missing answer fails, even with every other one right', () => {
    const a: Record<string, string | undefined> = allRight();
    delete a[ordinary[0]];
    const r = evaluateDecisions(a);
    assert.equal(r.passed, false);
    assert.deepEqual(r.missing, [ordinary[0]]);
    const b: Record<string, string | undefined> = allRight();
    b[critical[3]] = '';
    assert.equal(evaluateDecisions(b).criticalAllCorrect, false);
  });
  it('scored by answer id: an unknown id is never right', () => {
    const a = allRight();
    a[ordinary[0]] = 'z_not_a_choice';
    assert.ok(evaluateDecisions(a).wrong.includes(ordinary[0]));
  });
});

describe('5. credit only ever adds; both gates for the overall pass', () => {
  it('a guided pass of a required environment adds its unit once', () => {
    assert.deepEqual([...REQUIRED_INSPECTIONS], ['inspect_studio', 'inspect_touring']);
    assert.equal(inspectionUnit('studio'), 'inspect_studio');
    assert.equal(inspectionUnit('touring'), 'inspect_touring');
    assert.equal(inspectionUnit('theater'), undefined);
    const first = recordInspectionPass(new Set(), 'studio', { passed: true });
    assert.equal(first.added, true);
    const again = recordInspectionPass(first.units, 'studio', { passed: true });
    assert.equal(again.added, false);
    assert.deepEqual([...again.units], ['inspect_studio']);
    const failed = recordInspectionPass(first.units, 'studio', { passed: false });
    assert.deepEqual([...failed.units], ['inspect_studio'], 'a failed attempt never removes credit');
    assert.equal(recordInspectionPass(new Set(), 'festival', { passed: true }).added, false, 'practice environments earn no unit');
  });

  it('each gate is recorded on its own; a repeat pass adds nothing; nothing is removed', () => {
    const d = recordAssessmentPass(new Set(), { decisions: { passed: true }, inspection: { passed: false } });
    assert.deepEqual(d.added, [ASSESSMENT_UNIT]);
    assert.equal(assessmentPassed(d.units), false);
    const i = recordAssessmentPass(d.units, { decisions: { passed: false }, inspection: { passed: true } });
    assert.deepEqual(i.added, [FINAL_INSPECTION_UNIT]);
    assert.ok(i.units.has(ASSESSMENT_UNIT), 'a failed decisions retake keeps the earlier pass');
    assert.equal(assessmentPassed(i.units), true);
    const again = recordAssessmentPass(i.units, { decisions: { passed: true }, inspection: { passed: true } });
    assert.deepEqual(again.added, []);
    assert.equal(again.units.size, 2);
    const none = recordAssessmentPass(new Set(['x']), {});
    assert.deepEqual([...none.units], ['x']);
  });

  it('the final inspection is reproducible from its seed and a retake gets another variant', () => {
    const a = finalInspectionFor(12345);
    const b = finalInspectionFor(12345);
    assert.equal(a.variant.id, b.variant.id);
    assert.equal(a.env.id, a.variant.env);
    for (let s = 1; s < 200; s++) assert.notEqual(finalInspectionFor(s, a.variant.id).variant.id, a.variant.id);
    const seen = new Set(Array.from({ length: 400 }, (_, s) => pickVariant(s * 7919 + 1).id));
    assert.ok(seen.size >= 10, `variants drawn: ${seen.size}`);
  });

  it('the final inspection counts only the variant’s objects', () => {
    const fi = finalInspectionFor(99);
    const rec: InspectionRecords = allGood(fi.env, fi.variant.objectIds);
    const r = evaluateFinalInspection(fi, rec);
    assert.equal(r.outcomes.length, fi.variant.objectIds.length);
    assert.equal(r.passed, true);
  });
});
