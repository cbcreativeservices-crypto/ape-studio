/**
 * Electronics Workbench lab — the order of work on a service-bench case
 * (spec §12; DECISIONS E5, E11). Pure: no React, loadable by the node tests.
 *
 * One JOB runs in this order, and the page shows only what the present stage
 * allows:
 *
 *   hazard    the hazard check that opens every job. Nothing on the bench can
 *             be touched before it is answered correctly. On a STOP-WORK job
 *             the stop choice is the right answer and the job ends there: no
 *             reading is taken on that unit.
 *   measure   readings are taken on the bench and written into the service
 *             record with LOG READING (nothing is typed, E11).
 *   diagnose  open once every REQUIRED reading is in the record ("evidence,
 *             not guessing the fault name").
 *   act       open once the diagnosis is right. An action that changes a part
 *             is refused while POWER is ON.
 *   verify    the job's verify readings are taken AGAIN after the action.
 *   passed    the debrief is shown.
 *
 * A wrong pick is explained and can be changed: unlimited tries, no timer, no
 * lock (E5). Progress is kept per job, so switching jobs loses nothing.
 */
import type { CaseDef, CaseJob } from '../labTypes';
import type { CaseStage } from '../bench/benchTypes';

export type { CaseStage };

/** A logged reading: evidence id → what the instrument showed when it was logged. */
export type CaseRecord = Readonly<Record<string, string>>;

export type JobProgress = {
  /** Choice ids tried on the hazard card, in order (the last is the present pick). */
  hazard: readonly string[];
  /** Readings logged before the action. */
  before: CaseRecord;
  diagnosis: readonly string[];
  action: readonly string[];
  /** The job's right action has been carried out. */
  repaired: boolean;
  /** Readings logged after the action. */
  after: CaseRecord;
};

export const EMPTY_JOB: JobProgress = { hazard: [], before: {}, diagnosis: [], action: [], repaired: false, after: {} };

/** The hazard card's right answer on this job: the stop choice on a stop-work job, the card's own answer otherwise. */
export function hazardAnswer(def: CaseDef, job: CaseJob, stopChoiceId: string): string {
  return job.stopWork ? stopChoiceId : def.hazard.correctId;
}

/** Ids in `need` that the record does not hold yet, in `need`'s order. */
export function missing(need: readonly string[], record: CaseRecord): string[] {
  return need.filter((id) => !(id in record));
}

export function jobStage(def: CaseDef, job: CaseJob, p: JobProgress, stopChoiceId: string): CaseStage {
  if (!p.hazard.includes(hazardAnswer(def, job, stopChoiceId))) return 'hazard';
  if (job.stopWork) return 'passed';
  if (missing(job.required, p.before).length) return 'measure';
  if (!p.diagnosis.includes(job.diagnosisId)) return 'diagnose';
  if (!p.repaired) return 'act';
  if (missing(job.verify, p.after).length) return 'verify';
  return 'passed';
}

export const jobPassed = (def: CaseDef, job: CaseJob, p: JobProgress | undefined, stopChoiceId: string): boolean => jobStage(def, job, p ?? EMPTY_JOB, stopChoiceId) === 'passed';

export const casePassed = (def: CaseDef, all: Readonly<Record<string, JobProgress>>, stopChoiceId: string): boolean => def.jobs.every((j) => jobPassed(def, j, all[j.id], stopChoiceId));

/* ── the moves (each returns the job's new progress; an unknown or early move returns it unchanged) ── */

export function pickHazard(p: JobProgress, choiceId: string): JobProgress {
  return { ...p, hazard: [...p.hazard.filter((x) => x !== choiceId), choiceId] };
}

/** Writes a reading into the record: before the action, or after it once the action is done. */
export function logReading(def: CaseDef, job: CaseJob, p: JobProgress, stopChoiceId: string, evidenceId: string, display: string): JobProgress {
  const stage = jobStage(def, job, p, stopChoiceId);
  if (stage === 'hazard' || job.stopWork) return p;
  if (!def.evidence.some((e) => e.id === evidenceId)) return p;
  return p.repaired ? { ...p, after: { ...p.after, [evidenceId]: display } } : { ...p, before: { ...p.before, [evidenceId]: display } };
}

export function pickDiagnosis(def: CaseDef, job: CaseJob, p: JobProgress, stopChoiceId: string, choiceId: string): JobProgress {
  const stage = jobStage(def, job, p, stopChoiceId);
  if (stage === 'hazard' || stage === 'measure' || job.stopWork) return p;
  return { ...p, diagnosis: [...p.diagnosis.filter((x) => x !== choiceId), choiceId] };
}

export type ActionResult = { progress: JobProgress; refusal: string | null };

/** The words the page shows when an action that changes a part is picked with POWER ON. */
export const PART_CHANGE_POWER_REFUSAL = 'POWER is ON. Set POWER to OFF before you change a part.';

/**
 * Picks an action. An action that changes a part (`partActions`) is refused
 * while POWER is ON, right or wrong, so the refusal never gives the answer
 * away. The job's right action carries the repair out.
 */
export function pickAction(def: CaseDef, job: CaseJob, p: JobProgress, stopChoiceId: string, choiceId: string, powered: boolean, partActions: readonly string[]): ActionResult {
  const stage = jobStage(def, job, p, stopChoiceId);
  if (stage !== 'act' && stage !== 'verify' && stage !== 'passed') return { progress: p, refusal: null };
  if (p.repaired) return { progress: p, refusal: null };
  if (powered && partActions.includes(choiceId)) return { progress: p, refusal: PART_CHANGE_POWER_REFUSAL };
  const action = [...p.action.filter((x) => x !== choiceId), choiceId];
  return { progress: { ...p, action, repaired: choiceId === job.actionId }, refusal: null };
}

/** Problems with a case's own wiring that the flow depends on (empty = sound). */
export function caseFlowProblems(def: CaseDef, stopChoiceId: string, partActions: readonly string[]): string[] {
  const out: string[] = [];
  const ev = new Set(def.evidence.map((e) => e.id));
  if (!def.hazard.choices.some((c) => c.id === stopChoiceId)) out.push(`${def.id}: the stop choice "${stopChoiceId}" is not on the hazard card`);
  for (const a of partActions) if (!def.actions.some((c) => c.id === a)) out.push(`${def.id}: part action "${a}" is not one of the case's actions`);
  for (const j of def.jobs) {
    for (const id of [...j.required, ...j.verify]) if (!ev.has(id)) out.push(`${def.id} ${j.id}: reading "${id}" is not in the case's evidence`);
    if (!j.stopWork) {
      if (!def.diagnoses.some((c) => c.id === j.diagnosisId)) out.push(`${def.id} ${j.id}: diagnosis "${j.diagnosisId}" is not offered`);
      if (!def.actions.some((c) => c.id === j.actionId)) out.push(`${def.id} ${j.id}: action "${j.actionId}" is not offered`);
      if (!j.required.length) out.push(`${def.id} ${j.id}: a job with readings needs required evidence`);
      if (!j.verify.length) out.push(`${def.id} ${j.id}: a job with readings needs verify readings`);
    }
  }
  return out;
}
