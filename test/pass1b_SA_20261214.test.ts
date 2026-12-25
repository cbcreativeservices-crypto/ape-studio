/**
 * Pro Audio Safety Lab — pins for the pass-1 redo of 2026-12-14, fixer SA
 * (pages, engine, the lab screen). Findings: PASS1B_S-CODE, PASS1B_S-TXT2,
 * PASS1B_S-TXT3.
 *
 *   S-CODE-001           RETRY MISSED ITEMS keeps the first missed object
 *                        inspected (it opens by itself; only an open marks it);
 *   S-CODE-003           Part 1 "passed … for this visit to the lab"; no
 *                        "on this device" claim (nothing is stored);
 *   S-CODE-004           Lessons 9 and 10: a card opened from the drawing is
 *                        drawn under the drawing, once; the slot under the
 *                        list says where it is;
 *   S-CODE-009           the what's-left rows of Lesson 15 and FINAL carry
 *                        their own rule;
 *   S-CODE-010           the debrief quotes the records that were scored;
 *   S-CODE-011           "Other hazards addressed" only where there are some;
 *   S-CODE-012           the scene line reads as a sentence ("you", "and");
 *   S-TXT3-004           … and names the decision that fits (guided only);
 *   S-CODE-013           one fitting control per line, pending note in place;
 *   S-CODE-014           no numbers on the three sheet titles;
 *   S-CODE-017           the unused imports and the unused `guide` field;
 *   S-TXT2-002           a `cautious` choice is never a STOP WORK failure;
 *   S-TXT3-021           the status legend uses the sheet's own words;
 *   S-TXT3-022           a normal item handled as a hazard is not "Not addressed".
 *
 * Not pinned (ruled HOLD or not done here): S-CODE-005 … 008, S-CODE-016,
 * S-TXT2-026.
 *
 * wording updated 2026-12-24, text audit
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
/** Source with comments stripped: a name in a comment proves nothing. */
const code = (p: string) =>
  read(p)
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier)) {
      const candidate = new URL(specifier + '.ts', context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const S = '../src/screens/lab/safety/';
const SP = 'src/screens/lab/safety/';
const I = await import(`${S}engine/inspection.ts`);
const { ENVIRONMENTS } = await import(`${S}data/index.ts`);
const { REQUIRED_INSPECTIONS } = await import(`${S}units.ts`);

type Control = { id: string; text: string; valid: boolean; unsafe?: true; needsAuthorized?: true };
type Obj = { id: string; label: string; hazard: boolean; critical?: true; exposed?: string[]; severity?: string; decision: string; controls: Control[] };
type Env = { id: string; title: string; objects: Obj[] };

const WORKBENCH = `${SP}pages/InspectorWorkbench.tsx`;
const PAGE15 = `${SP}pages/SafetyInspectorPage.tsx`;
const PAGE18 = `${SP}pages/SafetyAssessmentPage.tsx`;
const SCREEN = `${SP}SafetyLabScreen.tsx`;
const BPAGE = `${SP}pages/BLessonPage.tsx`;
const BPARTS = `${SP}pages/BCardParts.tsx`;

const studio: Env = ENVIRONMENTS.find((e: Env) => e.id === 'studio');
/** A record that addresses a hazard (or leaves a normal item alone), as a learner who opened it would write it. */
const rightRecord = (o: Obj) =>
  o.hazard
    ? { inspected: true, classification: 'hazard', controls: [o.controls.find((c) => c.valid)!.id], decision: o.decision === 'proceed' ? 'hold' : o.decision }
    : { inspected: true, classification: 'no_hazard', decision: 'proceed' };

describe('S-CODE-001 RETRY MISSED ITEMS: the object that opens by itself stays inspected', () => {
  const objects: Obj[] = I.inspectionObjects(studio);
  const crit = objects.find((o) => o.hazard && o.critical)!;
  // A first attempt: everything right except one critical hazard, which was opened and left unrecorded.
  const first = Object.fromEntries(objects.map((o) => [o.id, o.id === crit.id ? { inspected: true } : rightRecord(o)]));
  const r1 = I.evaluateInspection(studio, first);

  it('the first attempt misses exactly that critical hazard', () => {
    assert.equal(r1.passed, false);
    assert.deepEqual(r1.missed, [crit.id]);
  });
  it('a correct retry on the first missed object now passes the inspection', () => {
    const retry = I.recordsForRetry(first, r1.missed);
    assert.deepEqual(retry[crit.id], { inspected: true }, 'the missed record is emptied but stays inspected');
    // The learner does NOT open it again (the sheet is already open): they only classify, pick a control and decide.
    const { inspected: _open, ...typed } = rightRecord(crit);
    const after = { ...retry, [crit.id]: { ...retry[crit.id], ...typed } };
    assert.equal(I.evaluateObject(crit, after[crit.id]).ok, true);
    assert.equal(I.evaluateInspection(studio, after).passed, true);
  });
  it('the old behaviour (record removed, no inspected mark) scored "Not inspected" and failed again', () => {
    const { inspected: _open, ...typed } = rightRecord(crit);
    const out = I.evaluateObject(crit, typed);
    assert.equal(out.reason, 'not_inspected');
    assert.equal(out.fails, true);
  });
  it('only the FIRST missed object keeps the mark; the others start with no record; the rest are untouched', () => {
    const [a, b] = objects.filter((o) => o.hazard);
    const recs = Object.fromEntries(objects.map((o) => [o.id, rightRecord(o)]));
    const retry = I.recordsForRetry(recs, [a.id, b.id]);
    assert.deepEqual(retry[a.id], { inspected: true });
    assert.equal(retry[b.id], undefined);
    for (const o of objects) if (o.id !== a.id && o.id !== b.id) assert.deepEqual(retry[o.id], recs[o.id]);
    assert.deepEqual(I.recordsForRetry(recs, []), recs);
  });
  it('the workbench retries through it, and still opens the first missed object', () => {
    const W = code(WORKBENCH);
    assert.match(W, /setRecords\(\(r\) => recordsForRetry\(r, result\.missed\)\);/);
    assert.match(W, /setOpenId\(result\.missed\[0\]\);/);
  });
});

describe('S-CODE-003 the assessment promises only what the lab keeps', () => {
  const A = code(PAGE18);
  it('Part 1 stays passed for this visit', () => {
    assert.match(A, /Part 1 is passed\. It stays passed for this visit to the lab, whatever happens on a later attempt\./);
    assert.doesNotMatch(A, /Part 1 is recorded/);
  });
  it('no "on this device": nothing is stored', () => {
    assert.match(A, /This records what you decided in simulated scenarios\. It says nothing about any real site\./);
    assert.doesNotMatch(A, /on this device/);
  });
});

describe('S-CODE-004 Lessons 9 and 10: a card opened from the drawing is drawn under the drawing', () => {
  const P = code(BPAGE);
  const C = code(BPARTS);
  it('the page remembers where the card was opened from', () => {
    assert.match(P, /const \[openedOn, setOpenedOn\] = useState<'drawing' \| 'list'>\('list'\);/);
    assert.match(P, /const openFromDrawing = \(id: string\) => \{\s*setOpenedOn\('drawing'\);\s*onOpen\(id\);\s*\};/);
    assert.match(P, /const openFromList = \(id: string\) => \{\s*setOpenedOn\('list'\);\s*onOpen\(id\);\s*\};/);
    assert.match(P, /const underDrawing = !!open && openedOn === 'drawing';/);
  });
  it('the drawing opens through openFromDrawing, the list (and EARLIER / LATER) through openFromList', () => {
    assert.match(P, /figure=\{cfg\.figure\(\{ openId, onOpen: openFromDrawing, answers \}\)\}/);
    assert.match(P, /onOpen=\{openFromList\}/);
  });
  it('one card, one place: under the drawing OR under the list, never both', () => {
    assert.match(P, /const pickedUnderDrawing = open && underDrawing \? <BPickedCard /);
    assert.match(P, /afterCaption=\{pickedUnderDrawing\}/);
    assert.match(P, /openElsewhere=\{underDrawing\}/);
    assert.match(C, /\{open && openElsewhere \? \([\s\S]*?openUnderDrawingLine\(open\.title\)[\s\S]*?\) : open \? \(\s*<BPickedCard /);
    assert.equal(C.split('<BDecisionCard').length - 1, 1, 'the card component is drawn in ONE place (BPickedCard)');
    assert.equal(C.split('layout.stop!.anchor').length - 1, 2, 'the STOP anchor: the open card, or the list entry while it is closed');
  });
  it('the frame has the slot the card goes in (under the drawing and its caption)', () => {
    const D = code('src/screens/lab/grounding/pages/DecisionCards.tsx');
    assert.match(D, /\{figure\}\s*<Text style=\{styles\.p\}>\{L\.figure\.caption\}<\/Text>\s*\{afterCaption\}/);
  });
  it('the slot under the list says where the card is, by the card’s own title', () => {
    assert.match(C, /export const openUnderDrawingLine = \(title: string\): string => `“\$\{title\}” is open under the drawing\.`;/);
  });
  it('only the drawings of Lessons 9 and 10 open cards', () => {
    const pages = code(`${SP}pages/BLessonPages.tsx`);
    const withOpen = [...pages.matchAll(/lesson: (SAFETY_LESSON_\d\d),[\s\S]*?figure: \(([^)]*)\) =>/g)].filter((m) => /onOpen/.test(m[2])).map((m) => m[1]);
    assert.deepEqual(withOpen, ['SAFETY_LESSON_09', 'SAFETY_LESSON_10']);
  });
});

describe('S-CODE-009 the what’s-left rows of Lesson 15 and FINAL carry their own rule', () => {
  const X = code(SCREEN);
  it('each row has a line, true to its done rule', () => {
    assert.match(X, /INSPECTOR_LEFT_DETAIL = 'Counts once every practice card and quick check is right and you have passed guided inspections of the Recording Studio and of Touring Load-In and Load-Out\.';/);
    assert.match(X, /ASSESSMENT_LEFT_DETAIL = 'Counts once both parts are passed: Part 1, the decisions, and Part 2, the final inspection\.';/);
  });
  it('the Lesson 15 line names every REQUIRED site by its own title, and no other site', () => {
    const line = /INSPECTOR_LEFT_DETAIL = '([^']+)'/.exec(X)![1];
    const required = new Set(REQUIRED_INSPECTIONS as readonly string[]);
    for (const e of ENVIRONMENTS as Env[]) assert.equal(line.includes(e.title), required.has(`inspect_${e.id}`), e.title);
    // …and it is the page's own sentence
    assert.ok(code(PAGE15).includes(line.replace(/^Counts once /, 'This lesson counts once ')));
  });
  it('the lab passes them by page number, not by a position that a new page would move', () => {
    assert.match(X, /if \(index === safetyPageIndex\(INSPECTOR_NUM\)\) return INSPECTOR_LEFT_DETAIL;/);
    assert.match(X, /if \(index === safetyPageIndex\(ASSESSMENT_NUM\)\) return ASSESSMENT_LEFT_DETAIL;/);
    assert.match(X, /pageDetail=\{safetyPageDetail\}/);
  });
});

describe('the debrief (S-CODE-010, -011, -013)', () => {
  const W = code(WORKBENCH);
  it('S-CODE-010 it is handed the records that were scored', () => {
    assert.match(W, /<InspectorDebrief mode=\{mode\} env=\{env\} objects=\{objects\} result=\{result\} records=\{scored\(\)\}/);
    assert.match(W, /records: InspectionRecords;/);
  });
  it('S-CODE-011 "Other hazards addressed" shows only where the scene has other hazards', () => {
    // B3 (owner answers 2026-12-15): the words of the line moved into otherHazardsLine (pinned in test/answers1215_SB_20261215.test.ts); the guard is the same
    assert.match(W, /\{result\.nonCritical\.total > 0 \? <Text style=\{styles\.verdictLine\}>\{otherHazardsLine\(result\.nonCritical\)\}/);
    assert.match(I.otherHazardsLine({ total: 2, addressed: 1, needed: 2 }), /^Other hazards addressed: 1\. /);
  });
  it('S-CODE-011 … the line it hides: a set with critical hazards only read "0. A pass needs at least 0."', () => {
    const r = I.evaluateInspection(studio, {}, I.inspectionObjects(studio).filter((o: Obj) => !o.hazard || o.critical).map((o: Obj) => o.id));
    assert.equal(r.nonCritical.total, 0);
    assert.equal(r.nonCritical.needed, 0);
  });
  it('S-CODE-013 one fitting control per line; the pending note sits before the full stop', () => {
    assert.match(W, /\{better\.map\(\(c\) => \(\s*<View key=\{c\.id\} style=\{cardStyles\.point\}>/);
    assert.match(W, /\{fitLine\(c\)\}/);
    assert.doesNotMatch(W, /\.join\(' '\)/);
    assert.equal(I.fitLine({ text: 'Ask the venue’s qualified rigger to inspect it.', needsAuthorized: true }), 'Ask the venue’s qualified rigger to inspect it (pending qualified confirmation).');
    assert.equal(I.fitLine({ text: 'Reroute the cable along the wall.' }), 'Reroute the cable along the wall.');
    for (const e of ENVIRONMENTS as Env[]) for (const o of e.objects) for (const c of o.controls) assert.doesNotMatch(I.fitLine(c), /\. \(pending/, `${e.id}/${o.id}/${c.id}`);
  });
});

describe('S-CODE-012 / S-TXT3-004 the scene line under a recorded hazard', () => {
  it('reads as a sentence: "you", lower case, joined with "and"', () => {
    assert.equal(I.listWords([]), '');
    assert.equal(I.listWords(['crew']), 'crew');
    assert.equal(I.listWords(['crew', 'you']), 'crew and you');
    assert.equal(I.listWords(['crew', 'performers', 'the public']), 'crew, performers and the public');
    assert.deepEqual(I.GROUP_IN_SENTENCE, { crew: 'crew', performer: 'performers', public: 'the public', self: 'you' });
    assert.equal(
      I.sceneFactsLine({ hazard: true, exposed: ['crew', 'self'], severity: 'potentially_fatal', decision: 'hold' }),
      'In this scene, crew and you could be harmed. The severity is potentially fatal or life-altering. Of the four decisions, the one that fits here is “Hold”.',
    );
  });
  it('every hazard in every environment gets the line, with its own fitting decision; no normal item does', () => {
    for (const e of ENVIRONMENTS as Env[]) {
      for (const o of e.objects) {
        const line = I.sceneFactsLine(o);
        if (!o.hazard) {
          assert.equal(line, undefined, `${e.id}/${o.id}`);
          continue;
        }
        assert.ok(line, `${e.id}/${o.id}`);
        assert.ok(line.endsWith(` Of the four decisions, the one that fits here is “${I.DECISION_WORDS[o.decision]}”.`), `${e.id}/${o.id}`);
        assert.notEqual(o.decision, 'proceed', `${e.id}/${o.id}: a hazard is never "Proceed"`);
        assert.doesNotMatch(line, /Yourself|The public|Crew|Performers/, 'option labels are not sentence words');
        const who = I.listWords(o.exposed!.map((g) => I.GROUP_IN_SENTENCE[g]));
        assert.ok(line.startsWith(`In this scene, ${who} could be harmed. The severity is `), `${e.id}/${o.id}`);
        if (o.exposed!.length > 1) assert.match(who, / and [a-z ]+$/, 'the last two are joined with "and"');
      }
    }
  });
  it('the sheet shows it in guided feedback only', () => {
    const W = code(WORKBENCH);
    assert.match(W, /const facts = sceneFactsLine\(obj\);/);
    assert.match(W, /\{facts \? <Text style=\{styles\.whyLine\}>\{facts\}<\/Text> : null\}/);
    // the feedback block it sits in is the guided one
    assert.match(W, /const guided = feedbackShown\(mode\);/);
    const start = W.indexOf(') : guided && out ? (');
    assert.ok(start > 0);
    const guidedBlock = W.slice(start, W.indexOf('      ) : (\n', start));
    assert.ok(guidedBlock.includes('{facts ?'), 'inside the guided feedback block');
    assert.equal(W.split('{facts ?').length - 1, 1, 'and nowhere else');
    assert.equal(I.feedbackShown('assessment'), false);
    assert.equal(W.split('sceneFactsLine(').length - 1, 1);
    assert.doesNotMatch(W, /GROUP_WORDS\[g\]\)\.join\(', '\)/);
    // scoring does not read the fitting decision
    const eng = code(`${SP}engine/inspection.ts`);
    const evalFn = eng.slice(eng.indexOf('export function evaluateObject'), eng.indexOf('export type InspectionResult'));
    assert.doesNotMatch(evalFn, /obj\.decision/);
  });
});

describe('S-CODE-014 the sheet titles carry no numbers (the two after them never had one)', () => {
  const W = code(WORKBENCH);
  it('CLASSIFY, WHO COULD BE HARMED, HOW BADLY', () => {
    assert.match(W, /<Step title="CLASSIFY">/);
    assert.match(W, /<Step title="WHO COULD BE HARMED · CHOOSE ANY">/);
    assert.match(W, /<Step title="HOW BADLY">/);
    assert.doesNotMatch(W, /<Step title="\d/);
  });
});

describe('S-CODE-017 nothing imported and unused', () => {
  const unused: [string, string[]][] = [
    [`${SP}pages/SafetyLesson02Page.tsx`, ['SAFETY_SCREEN_GUIDES_C', 'lesson02Walk']],
    [`${SP}pages/SafetyLesson07Page.tsx`, ['SAFETY_SCREEN_GUIDES_C', 'lesson07Walk']],
    [PAGE15, ['SAFETY_SCREEN_GUIDES_D']],
    [BPAGE, ['TOUR_TITLES_B', 'bLessonWalk', 'ScreenGuide']],
    [`${SP}pages/BLessonPages.tsx`, ['SAFETY_SCREEN_GUIDES_B', 'guide:']],
    [WORKBENCH, ['SIM_WORDS']],
  ];
  for (const [file, names] of unused) {
    it(file.split('/').pop()!, () => {
      const src = code(file);
      for (const n of names) assert.ok(!src.includes(n), `${n} is gone`);
    });
  }
  it('the guides are still wired where they are read: the group lists', () => {
    assert.match(code(`${SP}pages/groupB.ts`), /guide: SAFETY_SCREEN_GUIDES_B\.s09_heights_rigging/);
    assert.match(code(`${SP}pages/groupD.ts`), /guide: SAFETY_SCREEN_GUIDES_D\.s15_inspector/);
    assert.match(code(`${SP}pages/groupC.ts`), /SAFETY_SCREEN_GUIDES_C/);
  });
});

describe('S-TXT2-002 a `cautious` choice is never a STOP WORK failure (the code half)', () => {
  it('group B cards carry Grounding’s rule', () => {
    const C = code(BPARTS);
    assert.match(C, /const stop = !isRightChoice && !c\.cautious && \(critical \|\| !!c\.dangerous\);/);
    assert.match(code('src/screens/lab/grounding/pages/DecisionCards.tsx'), /const stop = !isRightChoice && !c\.cautious && \(critical \|\| !!c\.dangerous\);/);
    // the screen reader's "Stop work: a safety failure." follows the same flag
    assert.match(C, /stop \? '\. Stop work: a safety failure\.'/);
  });
  it('the Safety choice type already has the flag (it is the Grounding type)', () => {
    assert.match(code(`${SP}labTypes.ts`), /Choice,/);
    assert.match(code(`${SP}labTypes.ts`), /from '\.\.\/grounding\/labTypes(\.ts)?';/);
    assert.match(code('src/screens/lab/grounding/labTypes.ts'), /cautious\?: true;/);
  });
  it('group A and the Lesson 15 practice cards draw Grounding’s own card', () => {
    assert.match(code(`${SP}pages/SafetyCardLessonPage.tsx`), /<DecisionCardView/);
    assert.match(code(PAGE15), /<DecisionCardView/);
  });
});

describe('S-TXT3-021 the status legend uses the words the list and the sheet print', () => {
  it('built from the engine’s own words', () => {
    assert.match(code(PAGE15), /STATUS_TAGS: readonly string\[\] = \[STATUS_WORDS\.unseen, STATUS_WORDS\.inspected, STATUS_WORDS\.recorded, SIM_WORDS\.pending, SIM_WORDS\.addressed\];/);
    assert.doesNotMatch(code(PAGE15), /Addressed in the simulation|'Pending qualified confirmation'/);
  });
  it('the note no longer says every object carries one', () => {
    assert.match(code(PAGE15), /These are the tags a hazard moves through\. An inspected hazard is not corrected yet\. A pending hazard is controlled for now and waits for the qualified person\./);
    assert.doesNotMatch(code(PAGE15), /Each object carries one of these/);
  });
});

describe('S-TXT3-022 a normal item handled as a hazard is not "Not addressed"', () => {
  const normal = I.inspectionObjects(studio).find((o: Obj) => !o.hazard)!;
  it('its state words say no action was needed', () => {
    const out = I.evaluateObject(normal, { inspected: true, classification: 'hazard', decision: 'hold' });
    assert.equal(out.reason, 'needless_action');
    assert.equal(I.simWordsFor(out), 'No hazard here: no action was needed');
    assert.notEqual(I.simWordsFor(out), I.SIM_WORDS.not_addressed);
  });
  it('every other state keeps its words; scoring is unchanged', () => {
    const hazard = I.inspectionObjects(studio).find((o: Obj) => o.hazard)!;
    assert.equal(I.simWordsFor(I.evaluateObject(hazard, { inspected: true })), I.SIM_WORDS.not_addressed);
    assert.equal(I.simWordsFor(I.evaluateObject(normal, { inspected: true, classification: 'no_hazard', decision: 'proceed' })), I.SIM_WORDS.normal);
    const unsafe = normal.controls.find((c: Control) => c.unsafe);
    if (unsafe) assert.equal(I.simWordsFor(I.evaluateObject(normal, { inspected: true, controls: [unsafe.id], decision: 'correct' })), I.SIM_WORDS.unsafe);
    assert.equal(I.evaluateObject(normal, { inspected: true, classification: 'hazard', decision: 'hold' }).state, 'not_addressed');
  });
  it('the list and the sheet both print through it', () => {
    const W = code(WORKBENCH);
    assert.equal(W.split('simWordsFor(').length - 1, 2);
    assert.doesNotMatch(W, /SIM_WORDS\[/);
  });
});
