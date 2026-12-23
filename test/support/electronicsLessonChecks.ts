/**
 * Electronics Workbench Lab — the lesson and case standard as a function, so
 * the content test and a lesson's writer run the SAME checks
 * (test/electronicsContent_20261214.test.ts; the builders' common brief §5).
 *
 * `lessonProblems(lesson)` and `caseProblems(caseDef)` return plain sentences,
 * one per problem; an empty list means the lesson meets the standard.
 * Pure: no file reads, no React.
 */
import { ELECTRONICS_LESSON_UNITS } from '../../src/screens/lab/electronics/units.ts';
import type { CaseDef, Choice, ElectronicsLessonDef } from '../../src/screens/lab/electronics/labTypes.ts';
import { WALK_BUDGET } from '../../src/features/lab/walkthrough/types.ts';

/** Keys whose values are ids or code, not words a student reads. */
const NON_TEXT = new Set([
  'id', 'correctId', 'unit', 'checkUnit', 'anchor', 'control', 'value', 'kind', 'introduces', 'section', 'num',
  'faultId', 'required', 'verify', 'diagnosisId', 'actionId', 'glossary', 'showMe', 'at', 'proof',
]);

export function learnerStrings(v: unknown, out: string[] = []): string[] {
  if (typeof v === 'string') out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => learnerStrings(x, out));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (!NON_TEXT.has(k)) learnerStrings(x, out);
  return out;
}

/** House wording rules for every learner-facing string of this lab. */
export const BANNED: readonly [RegExp, string][] = [
  [/\bAES\s?\d|\bNEC\b|\bNFPA\b|\bOSHA\b|\bNIOSH\b|\bANSI\b|\bIEC\b|\bIPC\b|\bHSE\b|\bSDS\b/, 'a standards / agency name'],
  [/\bFluke\b|\bTektronix\b|\bAnalog Devices\b|\bTexas Instruments\b|\bRane\b|\bOpenStax\b/i, 'a maker or publisher name'],
  [/\b(this|that|it|circuit|setup|bench|voltage|battery|supply) is (now )?(completely |perfectly |totally )?safe\b/i, '"safe" as a verdict'],
  [/\bsafe (voltage|level|to touch)\b|\bharmless\b/i, 'calling a voltage or source safe / harmless'],
  [/\byou can now\b|\byou'?ll master\b|\byou(’|')?ll be able to\b|\byou will be able to\b/i, 'a skills claim (lessons give knowledge)'],
  [/\brecommend/i, '"recommend" (say "suggest")'],
  [/\bquiz/i, '"quiz" (they are quick checks)'],
  [/\bcolour|\bcentre\b|\bmetre\b|\bbehaviour|\bmains\b|\bearthed\b|\bearthing\b|\banalogue\b|\bgrey\b/i, 'a British spelling or "mains"'],
  [/[→⇒←↔➜➔]|->|=>/, 'an arrow in learner text'],
  [/—|–| - /, 'a dash used as punctuation'],
  [/\bit is important to\b|\bcrucial\b|\bensure\b|\bleverage\b|\bkey takeaway\b|\blet(’|')s\b|\bsimply\b|\bgreat job\b|\bwell done\b/i, 'filler wording'],
  [/\bplaceholder\b|\bTODO\b|\bPAUSED\b|\bHOLD \d|\bpreset\b|\bthe engine\b|\bv1\b|\bversion 1\b/i, 'a build note in learner text'],
  [/\b\d+ of \d+\b/, '"N of total" progress wording'],
  [/ {2,}/, 'a double space'],
  [/\btones?\b(?<!test tone)(?<!test tones)/i, '"tone" for frequencies (only "test tone" is allowed)'],
];

function wordingProblems(where: string, texts: string[]): string[] {
  const out: string[] = [];
  for (const t of texts) for (const [re, why] of BANNED) if (re.test(t)) out.push(`${where}: ${why}: "${t.slice(0, 80)}"`);
  return out;
}

function choiceProblems(where: string, choices: Choice[], correctId: string): string[] {
  const out: string[] = [];
  if (choices.length < 2 || choices.length > 4) out.push(`${where}: needs 2–4 choices, has ${choices.length}`);
  const ids = choices.map((c) => c.id);
  if (new Set(ids).size !== ids.length) out.push(`${where}: duplicate choice id`);
  if (!ids.includes(correctId)) out.push(`${where}: correctId '${correctId}' is not one of the choices`);
  for (const c of choices) {
    if (!c.text?.trim() || !c.why?.trim()) out.push(`${where}/${c.id}: needs text and why`);
    if (/^(in)?correct\.?$/i.test(c.why?.trim() ?? '')) out.push(`${where}/${c.id}: the why must explain`);
  }
  const right = choices.find((c) => c.id === correctId);
  if (right?.dangerous) out.push(`${where}: the correct choice is marked dangerous`);
  return out;
}

const ID = /^[a-z0-9_]+$/;
const anchorsOf = (a: string | readonly string[]): string[] => (typeof a === 'string' ? [a] : [...a]);

export function lessonProblems(l: ElectronicsLessonDef): string[] {
  const out: string[] = [];
  const nn = String(l.num).padStart(2, '0');
  const units = ELECTRONICS_LESSON_UNITS[l.id];
  if (!units) return [`${l.id}: not a lesson id in units.ts`];
  if (!l.id.startsWith(`e${nn}_`)) out.push(`${l.id}: id does not match num ${l.num}`);
  if (l.interaction.unit !== units[0] || l.checkUnit !== units[1]) out.push(`${l.id}: units must be [${units.join(', ')}]`);
  if (!['A', 'B', 'C', 'D', 'E'].includes(l.section)) out.push(`${l.id}: section`);
  if (!l.title?.trim() || !l.purpose?.trim() || !l.takeaway?.trim()) out.push(`${l.id}: title / purpose / takeaway`);
  if (!/^MODEL: \S/.test(l.model ?? '')) out.push(`${l.id}: model line must start "MODEL: "`);
  if (l.points.length < 3 || l.points.length > 6) out.push(`${l.id}: 3–6 points (has ${l.points.length})`);
  if (l.checks.length !== 3) out.push(`${l.id}: exactly three quick checks (has ${l.checks.length})`);
  if (!l.figure?.caption?.trim() || !(l.figure?.key?.length > 0)) out.push(`${l.id}: the drawing needs a caption and a key`);
  if (l.glossary.length < 4 || l.glossary.length > 8) out.push(`${l.id}: 4–8 glossary names (has ${l.glossary.length})`);

  l.checks.forEach((q, i) => {
    if (q.id !== `e${nn}_q${i + 1}`) out.push(`${l.id}: check id ${q.id} should be e${nn}_q${i + 1}`);
    out.push(...choiceProblems(`${l.id}/${q.id}`, q.choices, q.correctId));
  });
  const correctAt = new Set(l.checks.map((q) => q.choices.findIndex((c) => c.id === q.correctId)));
  if (l.checks.length === 3 && correctAt.size < 2) out.push(`${l.id}: the right answer sits in the same position in all three checks`);

  const ia = l.interaction;
  const controlIds = new Set<string>();
  if (ia.kind === 'cards') {
    // 4–9: the builders' brief said 4–8; Lesson 1 holds a ninth, the owner's C7 card (2026-12-22, "Add the card") [MD:D89].
    if (ia.cards.length < 4 || ia.cards.length > 9) out.push(`${l.id}: 4–9 cards (has ${ia.cards.length})`);
    for (const c of ia.cards) {
      if (!c.id.startsWith(`e${nn}_`)) out.push(`${l.id}: card id ${c.id} needs the e${nn}_ prefix`);
      if (!c.title?.trim() || !(c.details?.length > 0)) out.push(`${l.id}/${c.id}: title and details`);
      out.push(...choiceProblems(`${l.id}/${c.id}`, c.choices, c.correctId));
    }
  } else {
    if (!(ia.states?.length > 0)) out.push(`${l.id}: a bench lesson lists its states`);
    for (const s of ia.states ?? []) {
      if (!s.id.startsWith(`e${nn}_`)) out.push(`${l.id}: state id ${s.id} needs the e${nn}_ prefix`);
      if (!s.label?.trim() || !s.caption?.trim()) out.push(`${l.id}/${s.id}: label and caption`);
    }
    if (ia.kind === 'simulator') {
      if (ia.controls.length < 3 || ia.controls.length > 7) out.push(`${l.id}: 3–7 dock controls (has ${ia.controls.length})`);
      for (const c of ia.controls) {
        controlIds.add(c.id);
        if (!ID.test(c.id)) out.push(`${l.id}: control id ${c.id}`);
        if (c.label !== c.label.toUpperCase()) out.push(`${l.id}: dock label "${c.label}" must be ALL CAPS`);
        if (!c.range?.trim() || !c.note?.trim()) out.push(`${l.id}/${c.id}: a control needs its range and its note`);
      }
    }
  }

  // The guide's words: anchors, budgets, coverage, card steps.
  const covered = new Set<string>();
  if (l.tour.length < 2 || l.tour.length > 6) out.push(`${l.id}: 2–6 tour stops (has ${l.tour.length})`);
  // Step budget (raised 2026-12-15 after the expert + cognitive review): a guide must reach every idea its lesson's
  // points and quick checks lean on, and a new fact gets its own step, never a cut-down line. A bench or cards lesson
  // may run to 12 steps (Lesson 5: 16); Lesson 20 walks one whole job to PASSED (hazard, readings logged, diagnosis, action, retest).
  // Lesson 5 teaches three meter functions and the cable test, one tap per step: 16.
  const maxSteps = l.num === 20 ? 20 : l.num === 5 ? 16 : 12;
  if (l.walkthrough.length < 3 || l.walkthrough.length > maxSteps) out.push(`${l.id}: 3–${maxSteps} guide steps (has ${l.walkthrough.length})`);
  const seen = new Set<string>();
  for (const s of [...l.tour, ...l.walkthrough]) {
    if (!ID.test(s.id)) out.push(`${l.id}: guide id ${s.id}`);
    if (seen.has(s.id)) out.push(`${l.id}: duplicate guide id ${s.id}`);
    seen.add(s.id);
    for (const a of anchorsOf(s.anchor)) {
      if (!new RegExp(`^ew\\.${nn}\\.[a-z0-9_]+$`).test(a)) out.push(`${l.id}/${s.id}: anchor ${a} must be ew.${nn}.<local>`);
      covered.add(a.split('.')[2] ?? '');
    }
  }
  for (const t of l.tour) if (t.says.length > WALK_BUDGET.tourLine) out.push(`${l.id}/${t.id}: tour line ${t.says.length} > ${WALK_BUDGET.tourLine}`);
  for (const s of l.walkthrough) {
    if (s.do.length > WALK_BUDGET.do) out.push(`${l.id}/${s.id}: DO ${s.do.length} > ${WALK_BUDGET.do}`);
    if (s.notice.length > WALK_BUDGET.notice) out.push(`${l.id}/${s.id}: NOTICE ${s.notice.length} > ${WALK_BUDGET.notice}`);
    if (s.why.length > WALK_BUDGET.why) out.push(`${l.id}/${s.id}: WHY ${s.why.length} > ${WALK_BUDGET.why}`);
    if (/^(First|Then|Next|Now)\b/.test(s.do)) out.push(`${l.id}/${s.id}: DO starts with "${s.do.split(' ')[0]}"`);
    if (!s.target) out.push(`${l.id}/${s.id}: a step needs a target the page can check`);
    else if (ia.kind === 'simulator' && !controlIds.has(s.target.control) && !['state', 'picks'].includes(s.target.control)) {
      out.push(`${l.id}/${s.id}: target control '${s.target.control}' is not one of the lesson's controls`);
    }
    if (ia.kind === 'cards' && s.target && ['card', 'state', 'case', 'scenario'].includes(s.target.control) && s.showMe !== false) {
      out.push(`${l.id}/${s.id}: a step on a card choice carries showMe: false`);
    }
  }
  for (const x of l.introduces) if (!covered.has(x)) out.push(`${l.id}: introduces '${x}' but no tour stop or step points at it`);
  if (ia.kind === 'simulator') for (const c of ia.controls) if (!covered.has(c.id)) out.push(`${l.id}: control '${c.id}' is never shown by the tour or a step`);

  // YOUR TASK (a simulator lesson's hands-on work): each line is proved by states the display has shown.
  if (l.task) {
    if (ia.kind !== 'simulator') out.push(`${l.id}: only a simulator lesson has a task (a cards lesson's task is its cards)`);
    if (l.task.length < 2 || l.task.length > 4) out.push(`${l.id}: 2–4 task lines (has ${l.task.length})`);
    const stateIds = new Set(ia.kind === 'cards' ? [] : (ia.states ?? []).map((s) => s.id));
    l.task.forEach((t, i) => {
      if (t.id !== `e${nn}_t${i + 1}`) out.push(`${l.id}: task id ${t.id} should be e${nn}_t${i + 1}`);
      if (!t.text?.trim()) out.push(`${l.id}/${t.id}: a task line needs its words`);
      if (!(t.proof?.length > 0)) out.push(`${l.id}/${t.id}: a task line needs the states that prove it`);
      for (const id of t.proof ?? []) if (!stateIds.has(id)) out.push(`${l.id}/${t.id}: proof state '${id}' is not one of the lesson's states`);
    });
  }

  out.push(...wordingProblems(l.id, learnerStrings({ ...l, details: undefined })));
  out.push(...wordingProblems(`${l.id}/details`, learnerStrings(l.details ?? [])));
  return out;
}

export function caseProblems(c: CaseDef): string[] {
  const out: string[] = [];
  if (!c.title?.trim() || !c.takeaway?.trim() || !(c.brief?.length > 0)) out.push(`${c.id}: title / brief / takeaway`);
  if (!/^MODEL: \S/.test(c.model ?? '')) out.push(`${c.id}: model line must start "MODEL: "`);
  if (!c.figure?.caption?.trim() || !(c.figure?.key?.length > 0)) out.push(`${c.id}: the drawing needs a caption and a key`);
  if (!c.hazard?.critical) out.push(`${c.id}: the hazard card is critical`);
  out.push(...choiceProblems(`${c.id}/hazard`, c.hazard.choices, c.hazard.correctId));
  const ev = new Set(c.evidence.map((e) => e.id));
  const dx = new Set(c.diagnoses.map((d) => d.id));
  const ac = new Set(c.actions.map((a) => a.id));
  if (ev.size !== c.evidence.length) out.push(`${c.id}: duplicate evidence id`);
  if (c.diagnoses.length < 3) out.push(`${c.id}: at least three diagnoses to choose between`);
  if (c.actions.length < 3) out.push(`${c.id}: at least three actions to choose between`);
  for (const d of [...c.diagnoses, ...c.actions]) if (!d.text?.trim() || !d.why?.trim()) out.push(`${c.id}/${d.id}: text and why`);
  const ctl = new Set((c.controls ?? []).map((k) => k.id));
  if (ctl.size < 3 || ctl.size > 7) out.push(`${c.id}: 3–7 dock controls (has ${ctl.size})`);
  for (const k of c.controls ?? []) {
    if (k.label !== k.label.toUpperCase()) out.push(`${c.id}: dock label "${k.label}" must be ALL CAPS`);
    if (!k.range?.trim() || !k.note?.trim()) out.push(`${c.id}/${k.id}: a control needs its range and its note`);
  }
  for (const e of c.evidence) {
    if (!e.label?.trim() || !e.how?.trim()) out.push(`${c.id}/${e.id}: label and how`);
    const keys = Object.keys(e.at ?? {});
    if (keys.length === 0) out.push(`${c.id}/${e.id}: a reading names the bench settings it is taken at`);
    for (const k of keys) if (!ctl.has(k)) out.push(`${c.id}/${e.id}: 'at' names control '${k}', which the case bench does not have`);
  }
  if (c.jobs.length !== 3) out.push(`${c.id}: exactly three jobs (has ${c.jobs.length})`);
  const jobIds = c.jobs.map((j) => j.id);
  if (new Set(jobIds).size !== jobIds.length) out.push(`${c.id}: duplicate job id`);
  for (const j of c.jobs) {
    const where = `${c.id}/${j.id}`;
    if (!/^JOB \d$/.test(j.label)) out.push(`${where}: the label is neutral ("JOB 1"), never a hint`);
    if (!j.symptom?.trim() || !j.debrief?.trim() || !j.faultId?.trim()) out.push(`${where}: symptom / debrief / faultId`);
    if (!dx.has(j.diagnosisId)) out.push(`${where}: diagnosisId '${j.diagnosisId}' is not a diagnosis`);
    if (!ac.has(j.actionId)) out.push(`${where}: actionId '${j.actionId}' is not an action`);
    for (const r of [...j.required, ...j.verify]) if (!ev.has(r)) out.push(`${where}: reading '${r}' is not in the evidence list`);
    if (j.stopWork) {
      if (j.required.length > 0 || j.verify.length > 0) out.push(`${where}: a stop-work job asks for no readings`);
    } else if (j.required.length < 2) out.push(`${where}: a diagnosis needs at least two readings behind it`);
  }
  out.push(...wordingProblems(c.id, learnerStrings(c)));
  return out;
}
