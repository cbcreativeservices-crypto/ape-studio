/**
 * Pro Audio Safety Lab — the Safety Inspector engine (Lesson 15 and the final
 * unmarked inspection; spec §10, defaults S4 / S5 in
 * docs/labs/pro-audio-safety/DECISIONS.md, PAUSED for the owner's review).
 *
 * ONE engine for all eight environments: the scenes are data
 * (data/environments.ts); this file only records what the learner did and
 * scores it. PURE, zero React; node-loadable (`.ts` imports).
 *
 * Per object the learner records, each separately:
 *   inspected       opened and looked at (never the same as corrected);
 *   classification  hazard / no apparent hazard;
 *   exposed groups  crew, performers, the public, yourself;
 *   severity        minor / serious / potentially fatal or life-altering;
 *   controls        one or more (multi-select);
 *   decision        proceed / correct / hold / emergency.
 *
 * Scoring an environment (or a variant's objects):
 *   • a hazard is ADDRESSED when it was inspected, classified as a hazard, at
 *     least one valid control was chosen, no unsafe control was chosen, and
 *     the decision is not 'proceed';
 *   • a critical hazard with `mustInclude` (owner answer C1, 2026-12-23) also
 *     needs those controls among the chosen ones: the control that protects
 *     people, not only one that reports the hazard;
 *   • an EMERGENCY hazard (the scene's own fitting decision, `obj.decision`,
 *     is 'emergency': the festival's thunder and heat-stroke today) is
 *     addressed ONLY with the Emergency decision. Correct or Hold leaves it
 *     not addressed, in practice and in the final inspection (owner answer
 *     B2, 2026-12-15). No other fitting decision is scored: a hazard whose
 *     fitting decision is Correct or Hold is still addressed by any decision
 *     except Proceed;
 *   • a valid control that needs another authorized role makes it "held —
 *     pending qualified confirmation": it counts as addressed in the
 *     simulation, never as an instant repair;
 *   • every CRITICAL hazard must be addressed; an unsafe control on a critical
 *     hazard fails the inspection outright;
 *   • at least 80% of the non-critical hazards must be addressed;
 *   • a normal item (a distractor) left as 'proceed' is right; an unsafe
 *     action on one fails the inspection;
 *   • exposed groups and severity are recorded and shown in the debrief; they
 *     do not gate (the spec scores the outcome, not one order of steps).
 *
 * Guided mode may show the hazard count and markers; assessment mode shows
 * NO count and NO markers, and an object's accessible label never says
 * whether it is a hazard. Nothing here ever calls a site "safe": the best
 * state is "simulated controls addressed".
 */
import type {
  Decision,
  EnvironmentId,
  Group,
  InspectEnvironment,
  InspectObject,
  InspectVariant,
  SafetyLessonId,
  Severity,
} from '../labTypes.ts';
import { ENVIRONMENTS, INSPECT_VARIANTS } from '../data/environments.ts';
import { REQUIRED_INSPECTIONS } from '../units.ts';

export type InspectMode = 'guided' | 'assessment';
export type Classification = 'hazard' | 'no_hazard';

/** What the learner recorded for one object. Every field is optional: an
 *  object nobody opened has no record at all. */
export type ObjectRecord = {
  inspected?: boolean;
  classification?: Classification;
  exposed?: readonly Group[];
  severity?: Severity;
  controls?: readonly string[];
  decision?: Decision;
};
export type InspectionRecords = Readonly<Record<string, ObjectRecord | undefined>>;

/** ≥ 80% of the non-critical hazards (spec §11, default S5). */
export const NON_CRITICAL_SHARE = 0.8;

/** The words for each choice the learner makes (the pages show exactly these). */
export const CLASS_WORDS: Readonly<Record<Classification, string>> = {
  hazard: 'Hazard',
  no_hazard: 'No apparent hazard',
};
export const GROUP_WORDS: Readonly<Record<Group, string>> = {
  crew: 'Crew',
  performer: 'Performers',
  public: 'The public',
  self: 'Yourself',
};
export const GROUP_ORDER: readonly Group[] = ['crew', 'performer', 'public', 'self'];
export const SEVERITY_WORDS: Readonly<Record<Severity, string>> = {
  minor: 'Minor',
  serious: 'Serious',
  potentially_fatal: 'Potentially fatal or life-altering',
};
export const SEVERITY_ORDER: readonly Severity[] = ['minor', 'serious', 'potentially_fatal'];
export const DECISION_WORDS: Readonly<Record<Decision, string>> = {
  proceed: 'Proceed',
  correct: 'Correct',
  hold: 'Hold',
  emergency: 'Emergency',
};
export const DECISION_ORDER: readonly Decision[] = ['proceed', 'correct', 'hold', 'emergency'];
export const LEVEL_WORDS = {
  elimination: 'Elimination',
  substitution: 'Substitution',
  engineering: 'Engineering control',
  administrative: 'Administrative control',
  ppe: 'PPE',
} as const;

// ── object status (from the learner's own actions — never from the answer) ──

export type ObjectStatus = 'unseen' | 'inspected' | 'recorded';

export const STATUS_WORDS: Readonly<Record<ObjectStatus, string>> = {
  unseen: 'Not yet seen',
  inspected: 'Inspected',
  recorded: 'Action chosen',
};

/** unseen → inspected → recorded (a decision has been chosen and recorded).
 *  Says nothing about whether it was right, so it is shown in both modes. */
export function objectStatus(rec: ObjectRecord | undefined, recorded: boolean): ObjectStatus {
  if (!rec?.inspected) return 'unseen';
  return recorded && rec.decision ? 'recorded' : 'inspected';
}

// ── one object's outcome ────────────────────────────────────────────────────

export type MissReason =
  | 'not_inspected'
  | 'not_classified'
  | 'classified_normal'
  | 'unsafe_control'
  | 'no_valid_control'
  | 'missing_must'
  | 'no_decision'
  | 'decision_proceed'
  | 'decision_not_emergency'
  | 'unsafe_on_normal'
  | 'needless_action';

export const MISS_WORDS: Readonly<Record<MissReason, string>> = {
  not_inspected: 'Not inspected.',
  not_classified: 'Inspected, but nothing was recorded for it.',
  classified_normal: 'Classified as no apparent hazard, but it is a hazard.',
  unsafe_control: 'An unsafe control was chosen.',
  no_valid_control: 'No control that fits this hazard was chosen.',
  missing_must: 'A control this hazard needs was not chosen.',
  no_decision: 'No decision was recorded.',
  decision_proceed: 'The decision was to proceed with the hazard still in place.',
  decision_not_emergency: 'This hazard is an emergency. Only the Emergency decision addresses it, and a different decision was recorded.',
  unsafe_on_normal: 'An unsafe action was taken on a normal item.',
  needless_action: 'A normal item was handled as if it were a hazard.',
};

/** The simulated state an object ends in (guided feedback and the debrief). */
export type SimulatedState = 'addressed' | 'pending' | 'normal' | 'not_addressed' | 'unsafe';

export const SIM_WORDS: Readonly<Record<SimulatedState, string>> = {
  addressed: 'Hazard addressed in this exercise',
  pending: 'Held: pending qualified confirmation',
  normal: 'No apparent hazard: kept in normal use',
  not_addressed: 'Not addressed',
  unsafe: 'Stop: an unsafe action was chosen',
};

export type ObjectOutcome = {
  id: string;
  hazard: boolean;
  critical: boolean;
  /** Hazard: addressed. Normal item: handled as normal. */
  ok: boolean;
  /** A valid control that needs another authorized role was chosen. */
  pending: boolean;
  /** An unsafe control was chosen. */
  unsafe: boolean;
  /** This object fails the inspection on its own (a critical hazard not
   *  addressed, an unsafe control on one, or an unsafe action on a normal item). */
  fails: boolean;
  reason?: MissReason;
  state: SimulatedState;
};

/** An EMERGENCY hazard: the scene's own fitting decision is Emergency (owner
 *  answer B2, 2026-12-15). Only that decision addresses it. */
export function needsEmergencyDecision(obj: InspectObject): boolean {
  return obj.hazard && obj.decision === 'emergency';
}

export function evaluateObject(obj: InspectObject, rec: ObjectRecord | undefined): ObjectOutcome {
  const chosen = new Set(rec?.controls ?? []);
  const picked = obj.controls.filter((c) => chosen.has(c.id));
  const unsafe = picked.some((c) => c.unsafe);
  const critical = !!obj.critical;
  if (!obj.hazard) {
    // A normal item: right when left in normal use with no unsafe or needless action.
    const decision = rec?.decision ?? 'proceed';
    const needless = decision !== 'proceed' || picked.some((c) => !c.valid) || rec?.classification === 'hazard';
    const reason: MissReason | undefined = unsafe ? 'unsafe_on_normal' : needless ? 'needless_action' : undefined;
    return { id: obj.id, hazard: false, critical, ok: !reason, pending: false, unsafe, fails: unsafe, reason, state: unsafe ? 'unsafe' : reason ? 'not_addressed' : 'normal' };
  }
  const validPicked = picked.filter((c) => c.valid);
  let reason: MissReason | undefined;
  if (!rec?.inspected) reason = 'not_inspected';
  else if (!rec.classification) reason = 'not_classified';
  else if (rec.classification !== 'hazard') reason = 'classified_normal';
  else if (unsafe) reason = 'unsafe_control';
  else if (!validPicked.length) reason = 'no_valid_control';
  // C1 (owner, 2026-12-23): a critical hazard's must-have control(s) must be among the chosen ones.
  else if (obj.mustInclude && !obj.mustInclude.every((g) => g.some((id) => chosen.has(id)))) reason = 'missing_must';
  else if (!rec.decision) reason = 'no_decision';
  else if (rec.decision === 'proceed') reason = 'decision_proceed';
  // B2 (owner, 2026-12-15): an emergency is addressed only with the Emergency decision.
  else if (needsEmergencyDecision(obj) && rec.decision !== 'emergency') reason = 'decision_not_emergency';
  const ok = !reason;
  const pending = ok && validPicked.some((c) => c.needsAuthorized);
  return {
    id: obj.id,
    hazard: true,
    critical,
    ok,
    pending,
    unsafe,
    fails: critical && !ok,
    reason,
    state: unsafe ? 'unsafe' : !ok ? 'not_addressed' : pending ? 'pending' : 'addressed',
  };
}

// ── a whole inspection ──────────────────────────────────────────────────────

export type InspectionResult = {
  passed: boolean;
  outcomes: ObjectOutcome[];
  critical: { total: number; addressed: number };
  nonCritical: { total: number; addressed: number; needed: number };
  /** Critical hazards not addressed (unsafe ones included). */
  missedCritical: string[];
  unsafeOnCritical: string[];
  unsafeOnNormal: string[];
  /** Every object not handled right, in list order. */
  missed: string[];
  /** Addressed, but held pending qualified confirmation. */
  pending: string[];
};

/** The objects of an environment, or of a variant's subset, in READING order
 *  (top to bottom, then left to right) — the list order and letter order. */
export function inspectionObjects(env: InspectEnvironment, objectIds?: readonly string[]): InspectObject[] {
  const pool = objectIds ? objectIds.map((id) => env.objects.find((o) => o.id === id)).filter((o): o is InspectObject => !!o) : [...env.objects];
  return pool.sort((a, b) => a.at.y - b.at.y || a.at.x - b.at.x);
}

/** The letter an object carries on the drawing and in the list (A, B, C…). */
export const objectLetter = (i: number): string => String.fromCharCode(65 + i);

export function neededNonCritical(total: number): number {
  return Math.max(0, Math.ceil(total * NON_CRITICAL_SHARE - 1e-9));
}

export function evaluateInspection(env: InspectEnvironment, records: InspectionRecords, objectIds?: readonly string[]): InspectionResult {
  const objects = inspectionObjects(env, objectIds);
  const outcomes = objects.map((o) => evaluateObject(o, records?.[o.id]));
  const crit = outcomes.filter((x) => x.hazard && x.critical);
  const non = outcomes.filter((x) => x.hazard && !x.critical);
  const needed = neededNonCritical(non.length);
  const nonAddressed = non.filter((x) => x.ok).length;
  const missedCritical = crit.filter((x) => !x.ok).map((x) => x.id);
  const unsafeOnCritical = crit.filter((x) => x.unsafe).map((x) => x.id);
  const unsafeOnNormal = outcomes.filter((x) => !x.hazard && x.unsafe).map((x) => x.id);
  const passed = objects.length > 0 && missedCritical.length === 0 && unsafeOnNormal.length === 0 && nonAddressed >= needed;
  return {
    passed,
    outcomes,
    critical: { total: crit.length, addressed: crit.length - missedCritical.length },
    nonCritical: { total: non.length, addressed: nonAddressed, needed },
    missedCritical,
    unsafeOnCritical,
    unsafeOnNormal,
    missed: outcomes.filter((x) => !x.ok).map((x) => x.id),
    pending: outcomes.filter((x) => x.pending).map((x) => x.id),
  };
}

/** The debrief's line about the hazards that are not critical (owner answer
 *  B3, 2026-12-15: "every other hazard"; the rule itself is unchanged,
 *  NON_CRITICAL_SHARE). In all eight sites and every final version the rule
 *  works out to every one of them, and the line says so. Were a set ever large
 *  enough for the rule to allow a miss, the line states the number the rule
 *  really needs instead of a false "every". */
export function otherHazardsLine(n: { total: number; addressed: number; needed: number }): string {
  return n.needed >= n.total
    ? `Other hazards addressed: ${n.addressed}. A pass needs every other hazard addressed as well.`
    : `Other hazards addressed: ${n.addressed}. A pass needs at least ${n.needed}.`;
}

/** Guided practice right after one object is recorded: does this choice stop
 *  the exercise (spec §3: a critical unsafe path ends before simulated work
 *  continues)? A critical hazard not addressed, or an unsafe action on a
 *  normal item. */
export function stopsWork(obj: InspectObject, rec: ObjectRecord | undefined): boolean {
  return evaluateObject(obj, rec).fails;
}

/** The SIMULATED STATE words for one recorded object. A NORMAL item that was
 *  handled as a hazard has nothing that needed addressing, so it never reads
 *  "Not addressed" (pass-1 redo 2026-12-14, S-TXT3-022); the reason line under
 *  it (MISS_WORDS.needless_action) says what went wrong. */
export const NEEDLESS_SIM_WORDS = 'No hazard here: no action was needed';
export function simWordsFor(out: ObjectOutcome): string {
  return !out.hazard && out.state === 'not_addressed' ? NEEDLESS_SIM_WORDS : SIM_WORDS[out.state];
}

/** RETRY MISSED ITEMS (guided practice): the missed objects start again with
 *  no record, and the FIRST one opens by itself. Opening an object is what
 *  marks it inspected, so that one keeps `inspected` (pass-1 redo 2026-12-14,
 *  S-CODE-001: without it a correct retry on that object still scored
 *  "Not inspected." and a critical hazard failed the inspection again). */
export function recordsForRetry(records: Readonly<Record<string, ObjectRecord>>, missed: readonly string[]): Record<string, ObjectRecord> {
  const gone = new Set(missed);
  const kept = Object.fromEntries(Object.entries(records).filter(([id]) => !gone.has(id)));
  const first = missed[0];
  return first ? { ...kept, [first]: { inspected: true } } : kept;
}

/** A control's words as a whole sentence, for the lists that run on into its
 *  reason: the choice itself has no final full stop (owner answer N7,
 *  2026-12-20); one that ends in a quoted sentence already has its own. */
export const asSentence = (text: string): string => (/[.!?][”"’']?$/.test(text) ? text : `${text}.`);

/** The debrief's "Controls that fit:" list: one control per line. A control
 *  that needs another authorized role carries its pending note INSIDE the
 *  sentence, before the full stop (S-CODE-013: the controls ran together and
 *  the note sat after the full stop). */
export function fitLine(c: { text: string; needsAuthorized?: boolean }): string {
  // The sentence's own full stop goes, also when it sits inside a closing quote (“Do not use.” → “Do not use”): checker CHK-3.
  return c.needsAuthorized ? `${c.text.replace(/\.(?=[”"’']?$)/, '')} (pending qualified confirmation).` : asSentence(c.text);
}

/** "a", "a and b", "a, b and c". */
export function listWords(words: readonly string[]): string {
  if (words.length <= 1) return words[0] ?? '';
  return `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;
}

/** The exposed groups as they read inside a sentence (the option labels are
 *  GROUP_WORDS; "Yourself could be harmed" is not a sentence). */
export const GROUP_IN_SENTENCE: Readonly<Record<Group, string>> = {
  crew: 'crew',
  performer: 'performers',
  public: 'the public',
  self: 'you',
};

/** Guided feedback after a hazard is recorded: who could be harmed, how
 *  badly, and the decision the scene calls for (S-CODE-012 / S-TXT3-004: the
 *  line was built from option labels, and the fitting decision was never
 *  shown anywhere). Scoring reads `obj.decision` for ONE case only: an
 *  emergency hazard needs the Emergency decision (needsEmergencyDecision, B2). */
export function sceneFactsLine(obj: InspectObject): string | undefined {
  if (!obj.hazard || !obj.exposed?.length || !obj.severity) return undefined;
  const who = listWords(obj.exposed.map((g) => GROUP_IN_SENTENCE[g]));
  return `In this scene, ${who} could be harmed. The severity is ${SEVERITY_WORDS[obj.severity].toLowerCase()}. Of the four decisions, the one that fits here is “${DECISION_WORDS[obj.decision]}”.`;
}

// ── what each mode may show ─────────────────────────────────────────────────

/** Guided practice shows the number of hazards; the final inspection shows
 *  no count at all (null). */
export function hazardCountShown(mode: InspectMode, objects: readonly InspectObject[]): number | null {
  return mode === 'guided' ? objects.filter((o) => o.hazard).length : null;
}

/** Guided practice marks the hazards; the final inspection marks nothing. */
export function markerShown(mode: InspectMode, obj: InspectObject): boolean {
  return mode === 'guided' && obj.hazard;
}

/** Feedback right after recording an object: guided practice only. */
export function feedbackShown(mode: InspectMode): boolean {
  return mode === 'guided';
}

/** The accessible label of an object's hotspot and list button. In the final
 *  inspection it never says hazard, critical or normal: only the letter, the
 *  name and the learner's own status. */
export function objectA11yLabel(mode: InspectMode, obj: InspectObject, letter: string, status: ObjectStatus): string {
  return `${letter}, ${obj.label}. ${STATUS_WORDS[status]}.${markerShown(mode, obj) ? ' Marked as a hazard.' : ''} Open to inspect.`;
}

// ── which lesson teaches each object (the STOP link) ─────────────────────────

/** Where each object is taught: the lesson a STOP or a miss links back to. */
export const OBJECT_LESSON: Readonly<Record<EnvironmentId, Readonly<Record<string, SafetyLessonId>>>> = {
  studio: {
    hot_cue: 's03_monitors_audience',
    booth_door_cable: 's06_slips_trips',
    damaged_lead: 's10_electrical_fire',
    monitor_stack: 's07_stability',
    posture: 's11_ergonomics',
    exit_cases: 's06_slips_trips',
    class2_supply: 's10_electrical_fire',
    routed_cable: 's06_slips_trips',
    earplugs: 's02_hearing',
  },
  theater: {
    suspended_speaker: 's09_heights_rigging',
    stage_edge: 's06_slips_trips',
    dark_stairs: 's06_slips_trips',
    blocked_exit: 's06_slips_trips',
    unstable_stand: 's07_stability',
    feedback_risk: 's03_monitors_audience',
    access_platform: 's09_heights_rigging',
    work_light: 's06_slips_trips',
  },
  worship: {
    solo_sub: 's05_lifting',
    children_speaker: 's07_stability',
    aisle_cable: 's06_slips_trips',
    lectern_tingle: 's10_electrical_fire',
    no_briefing: 's14_emergency',
    coffee_desk: 's10_electrical_fire',
    chained_exit: 's06_slips_trips',
    cable_pathway: 's06_slips_trips',
    dolly_stored: 's05_lifting',
  },
  corporate: {
    aisle_cables: 's06_slips_trips',
    exit_cases: 's06_slips_trips',
    speaker_proximity: 's03_monitors_audience',
    stand_table: 's07_stability',
    rolling_rack: 's08_docks_transport',
    unknown_power: 's10_electrical_fire',
    service_protector: 's06_slips_trips',
    lectern: 's06_slips_trips',
  },
  festival: {
    thunder: 's12_outdoor',
    wind: 's12_outdoor',
    wet_power: 's10_electrical_fire',
    heat: 's12_outdoor',
    temp_structure: 's12_outdoor',
    unsafe_shelter: 's12_outdoor',
    shelter_building: 's12_outdoor',
    water_station: 's12_outdoor',
  },
  home_studio: {
    daisy_chain: 's10_electrical_fire',
    drink: 's10_electrical_fire',
    hot_cue: 's03_monitors_audience',
    door_cable: 's06_slips_trips',
    strain: 's11_ergonomics',
    swollen_battery: 's10_electrical_fire',
    rated_adapter: 's10_electrical_fire',
    mic_arm: 's11_ergonomics',
  },
  install: {
    damaged_ladder: 's09_heights_rigging',
    overhead_no_zone: 's09_heights_rigging',
    unknown_fixing: 's09_heights_rigging',
    unauthorized_electrical: 's10_electrical_fire',
    sharp_debris: 's04_ppe_tools',
    blocked_walkway: 's06_slips_trips',
    tagged_amp: 's10_electrical_fire',
    storage_cabinet: 's07_stability',
  },
  touring: {
    forklift_lane: 's08_docks_transport',
    dock_edge: 's08_docks_transport',
    rolling_slope: 's08_docks_transport',
    faulty_caster: 's08_docks_transport',
    solo_lift: 's05_lifting',
    fatigued_driver: 's11_ergonomics',
    unsecured_load: 's08_docks_transport',
    ped_lane: 's08_docks_transport',
    staging_area: 's07_stability',
  },
};

export function lessonFor(env: EnvironmentId, objectId: string): SafetyLessonId | undefined {
  return OBJECT_LESSON[env]?.[objectId];
}

// ── environments, variants, seeds ───────────────────────────────────────────

export function environmentById(id: string): InspectEnvironment | undefined {
  return ENVIRONMENTS.find((e) => e.id === id);
}

/** A small deterministic generator (mulberry32): the same seed always picks
 *  the same variant, so an attempt can be reproduced from its seed. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The final inspection's variant for a seed, never the one just tried when
 *  another exists (a retake is a fresh, equivalent inspection). */
export function pickVariant(seed: number, exclude?: string, pool: readonly InspectVariant[] = INSPECT_VARIANTS): InspectVariant {
  const choices = pool.length > 1 && exclude ? pool.filter((v) => v.id !== exclude) : [...pool];
  const r = seededRandom(seed)();
  return choices[Math.min(choices.length - 1, Math.floor(r * choices.length))];
}

// ── guided credit (the two required inspections, default S4) ────────────────

/** The completion unit a guided pass of this environment earns, if any. */
export function inspectionUnit(env: EnvironmentId): string | undefined {
  const unit = `inspect_${env}`;
  return (REQUIRED_INSPECTIONS as readonly string[]).includes(unit) ? unit : undefined;
}

/** Records a guided pass. It only ever ADDS: a failed attempt, a practice
 *  environment or a repeat pass changes nothing, and nothing is removed.
 *  Returns a new set; the input is not changed. */
export function recordInspectionPass(
  banked: ReadonlySet<string>,
  env: EnvironmentId,
  result: Pick<InspectionResult, 'passed'>,
): { units: Set<string>; added: boolean } {
  const units = new Set(banked);
  const unit = inspectionUnit(env);
  if (!result.passed || !unit || units.has(unit)) return { units, added: false };
  units.add(unit);
  return { units, added: true };
}
