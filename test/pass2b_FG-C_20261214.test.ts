/**
 * Grounding & Electrical lab — pins for audit pass 2 run again on Fable (owner 2026-12-14: "run audit pass 2
 * again on Fable"), fixer FG-C: Lessons 9 to 12, the capstone and the guides.
 * Findings: side-session notes PASS2B_G2-C.md, PASS2B_G2-A.md, PASS2B_G2-B.md, PASS2B_X2.md.
 *
 *   G2-C-001  Lesson 10: on A · clean the box WHAT THE DISPLAY SHOWS carries the clean program's words (it
 *             kept the picked noise's symptom above a peak list that said "no noise added"); guide step 6
 *             reads the symptom, so it keeps B · noisy.
 *   G2-C-002  Capstone: TO REVIEW prints the words STOP-WORK only on the items that count as stop-work
 *             decisions (a dangerous pick on another item made a tenth one under "every one correct").
 *   G2-C-003  Lesson 11: "Noise never justifies defeating protective earth" (it said defeating it "never
 *             fixes noise", which is not true and not the reason).
 *   G2-C-004  Lesson 9 screen guide: the model's words are promised after the RIGHT answer.
 *   X2-004    … and the one card where each answer is a routing option says so.
 *   G2-C-005  Lesson 9: the hint in the RISK LABEL box names the right answer.
 *   G2-C-006  Lesson 12 guide: THE REPORT tour card says what the lit card does.
 *   X2-002    Lesson 12 guide: a stop-work card shows a wrong answer in a STOP WORK box.
 *   G2-C-007  Lesson 12: "protective earth" written out on the drawing and in the screen guide.
 *   G2-C-008  Capstone: after an earlier pass, a failed attempt is headed THIS ATTEMPT: NOT PASSED.
 *   G2-B-007  Lesson 5 screen guide: an UNSAFE answer shows the red box (a more careful one does not).
 *   G2-A-004  Lesson 2 guide: "example devices" (the cards are fictional).
 *   G2-A-005  Card lessons 2, 5, 9, 11, 12: the guide's end card never says "every part of this page".
 *
 * Not pinned (ruled HOLD): G2-C-009 and the Route titles (the owner's stage plan and wording).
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
/** Source with comments stripped: a word in a comment proves nothing. */
const code = (p: string) =>
  read(p)
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');

// Some lab files import without extensions (the calc tests' hook).
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier)) {
      const candidate = new URL(specifier + '.ts', context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const G = '../src/screens/lab/grounding/';
const GP = 'src/screens/lab/grounding/';

type AnyRec = Record<string, any>;

const { GROUNDING_LESSONS } = await import(`${G}data/index.ts`);
const { GROUNDING_WALKS } = await import(`${G}pages/groundingGuides.ts`);
const { GROUNDING_SCREEN_GUIDES_C } = await import(`${G}groundingScreenGuidesC.ts`);
const { CAPSTONE } = await import(`${G}data/capstone.ts`);
const { evaluateCapstone } = await import(`${G}engine/evaluateCapstone.ts`);
const { modelFor, L09_BALANCE_CARD } = await import(`${G}pages/lesson09Model.ts`);
const HUM = await import(`${G}art/humScope/model.ts`);
const JOB = await import(`${G}art/jobTimeline/geometry.ts`);

const lesson = (n: number): AnyRec => (GROUNDING_LESSONS as AnyRec[]).find((l) => l.num === n)!;
const cardsOf = (n: number): AnyRec[] => lesson(n).interaction.cards;
const card = (n: number, id: string): AnyRec => cardsOf(n).find((c) => c.id === id)!;
const choice = (c: AnyRec, id: string): AnyRec => c.choices.find((x: AnyRec) => x.id === id);
const step = (n: number, id: string): AnyRec => (GROUNDING_WALKS[n].steps as AnyRec[]).find((s) => s.id.endsWith(`.${id}`))!;
const tourCard = (n: number, id: string): AnyRec => (lesson(n).tour as AnyRec[]).find((t) => t.id === id)!;
const guideC = (key: string): AnyRec => (GROUNDING_SCREEN_GUIDES_C as AnyRec)[key];
const allLines = (g: AnyRec): string => [g.intro.learning, g.intro.start, ...g.seeing, ...g.control, ...g.changes, ...g.teaches, ...g.tryThis].join('\n');

describe('G2-C-001 · Lesson 10: on A the written symptom is the clean program’s', () => {
  const page = code(`${GP}pages/Lesson10Page.tsx`);
  const states: AnyRec[] = lesson(10).interaction.states;

  it('the lesson has the clean program’s own words, and they are true of A', () => {
    const clean = states.find((s) => s.id === 'clean')!;
    assert.equal(clean.label, 'Clean program');
    assert.match(clean.caption, /^Symptom: music only\./);
    assert.match(clean.caption, /no peak at 60 or 120 Hz \(50 or 100 Hz\)/);
    // the peak list of the same box says the same on A, whatever noise is picked
    for (const s of HUM.SOUND_IDS as string[]) assert.deepEqual(HUM.peakList(s, 60, 'a'), ['A is the clean program alone: no noise added, no steady peak at 50, 60, 100 or 120 Hz.'], s);
  });
  it('RATCHET: the box and the drawing’s read-aloud symptom follow A / B', () => {
    assert.ok(page.includes("const onGlass = ab === 'a' ? (STATE.clean ?? st) : st;"));
    assert.ok(page.includes('const shown: SimState[] = onGlass ? [onGlass] : [];'));
    assert.ok(page.includes("symptom: onGlass?.caption ?? ''"));
    assert.ok(!page.includes('const shown: SimState[] = st ? [st] : [];'), 'the box still shows the picked noise on A');
    assert.ok(!page.includes('symptom: st?.caption'), 'the read-aloud symptom still names the picked noise on A');
    // one box, fed by `shown`
    assert.equal((page.match(/<NowBox/g) ?? []).length, 1);
    assert.match(page, /<NowBox\n\s*shown=\{shown\}/);
  });
  it('guide step 6 reads the symptom of the picked noise, so it keeps B · noisy', () => {
    const s = step(10, 'pick_room_hum');
    assert.match(s.notice, /^The written symptom says this hum comes from the device itself/);
    assert.deepEqual(s.keep, [{ rule: { param: 'ab', eq: 'b' }, hint: 'First, tap A / B and pick “B · noisy”.' }]);
    // the step can only finish with B showing
    assert.deepEqual(s.done, { all: [{ param: 'ab', eq: 'b' }, { param: 'sound', eq: 'transformer_acoustic' }] });
    // the words it reads are the picked noise's own
    assert.match(states.find((x) => x.id === 'transformer_acoustic')!.caption, /^Symptom: a hum heard from the device itself, not from the speakers, that stays when the system is muted\./);
  });
});

describe('G2-C-002 · Capstone: the words STOP-WORK only on the stop-work decisions', () => {
  const items = CAPSTONE as AnyRec[];
  const right = Object.fromEntries(items.map((i) => [i.id, i.correctId]));

  it('a dangerous pick on an item that is not a stop-work decision still passes, with every stop-work decision correct', () => {
    const c15 = items.find((i) => i.id === 'C15')!;
    assert.equal(c15.critical, false);
    assert.equal(choice(c15, 'b_lift_grounds').dangerous, true);
    assert.equal(items.filter((i) => i.critical).length, 9);
    const r = evaluateCapstone({ ...right, C15: 'b_lift_grounds' });
    assert.equal(r.passed, true);
    assert.equal(r.criticalAllCorrect, true);
    assert.deepEqual(r.wrong, ['C15']);
    assert.deepEqual(r.wrongCritical, []);
  });
  it('RATCHET: the review head reads `critical`; the red and the symbol still read the dangerous flag', () => {
    const c = code(`${GP}pages/CapstonePage.tsx`);
    assert.ok(c.includes("{`${item.id} · ${CAPSTONE_INTRO.productions[item.production].name}${item.critical ? ' · STOP-WORK' : ''}`}"));
    assert.ok(!c.includes("${stop ? ' · STOP-WORK' : ''}"), 'a dangerous pick on another item is again listed as a stop-work decision');
    assert.equal((c.match(/ · STOP-WORK/g) ?? []).length, 1);
    assert.ok(c.includes('const stop = item.critical || !!pick?.dangerous;'));
    assert.ok(c.includes('<View key={item.id} style={[styles.reviewItem, stop && styles.reviewCritical]}>'));
    assert.ok(c.includes('{stop ? <StopGlyph size={16} /> : null}'));
  });
});

describe('G2-C-008 · Capstone: a failed attempt after an earlier pass', () => {
  it('RATCHET: the head speaks of this attempt once the capstone is passed on this device', () => {
    const c = code(`${GP}pages/CapstonePage.tsx`);
    assert.ok(c.includes("{passed ? 'CAPSTONE PASSED' : ctx.isDone ? 'THIS ATTEMPT: NOT PASSED' : 'NOT PASSED YET'}"));
    assert.ok(!c.includes("{passed ? 'CAPSTONE PASSED' : 'NOT PASSED YET'}"));
    // the same flag prints the line it must agree with
    assert.ok(c.includes('{ctx.isDone ? <Text style={cardStyles.allRight}>✓ You have passed the capstone on this device.</Text> : null}'));
  });
});

describe('G2-C-003 · Lesson 11: why the ground-lifting adapter is refused', () => {
  it('the reason is the capstone’s own: noise never justifies it', () => {
    const c = choice(card(11, 'l11_card_usb'), 'c_adapter');
    assert.equal(c.why, 'Safety-critical failure. Noise never justifies defeating protective earth. After the hazard check, use a signal-path remedy instead.');
    assert.equal(c.dangerous, true);
    assert.ok((CAPSTONE as AnyRec[]).some((i) => i.rationale.startsWith('Noise never justifies defeating protective earth')));
    assert.ok(!read(`${GP}data/lesson11.ts`).includes('never fixes noise'));
  });
});

describe('G2-C-004 / X2-004 / G2-C-005 · Lesson 9: the model’s words come with the right answer', () => {
  const g = guideC('l09_routing');
  const cards = cardsOf(9);

  it('the rule the words describe: a wrong pick on a route card shows nothing; the long-line card shows the option picked', () => {
    for (const c of cards.filter((x) => x.id !== L09_BALANCE_CARD)) {
      const wrong = c.choices.find((x: AnyRec) => x.id !== c.correctId).id;
      assert.equal(modelFor(c, { [c.id]: [wrong] }), null, c.id);
      assert.ok(modelFor(c, { [c.id]: [wrong, c.correctId] }), c.id);
    }
    const bal = cards.find((x) => x.id === L09_BALANCE_CARD)!;
    assert.equal(bal.title, 'A long line from the stage: balanced or unbalanced?');
    for (const x of bal.choices as AnyRec[]) assert.ok(modelFor(bal, { [bal.id]: [x.id] }), x.id);
  });
  it('the screen guide promises the words after the right answer, and names the one exception', () => {
    assert.ok(g.intro.start.endsWith('Answer it correctly, then read the RISK LABEL.'));
    assert.ok(g.control.includes('Answer the open card to see why your choice is right or wrong. WHAT THE ROUTING MODEL SAYS appears once the card is answered correctly.'));
    assert.ok(g.tryThis[0].startsWith('Open Route A, then Route B, answering each correctly: the RISK LABEL goes from HIGHER RISK to LOWER RISK'));
    assert.ok(g.changes[1].startsWith('Once its card is answered correctly, the RISK LABEL shows the model’s words:'));
    assert.ok(g.changes[1].endsWith(' On “A long line from the stage”, the RISK LABEL and WHAT THE ROUTING MODEL SAYS show the result of the option you picked.'));
    const all = allLines(g);
    for (const old of ['Answer it, then read the RISK LABEL.', 'to see its reason and WHAT THE ROUTING MODEL SAYS.', 'answering each:']) assert.ok(!all.includes(old), old);
  });
  it('RATCHET: the hint in the RISK LABEL box names the right answer', () => {
    const p = code(`${GP}pages/Lesson09Page.tsx`);
    assert.ok(p.includes('const hint = open ? `${shortName(open.id)}: the right answer shows its risk.` : PLAN_HINT;')); // shortened 2026-12-15 (owner answer F7)
    assert.ok(!p.includes('answer its card to see the risk words'));
  });
});

describe('G2-C-006 / X2-002 · Lesson 12 guide: the tour cards say what is on screen', () => {
  it('THE REPORT card speaks of the card that is lit, not of six parts', () => {
    assert.equal(tourCard(12, 't_report').says, 'The card “The report” asks which parts a short incident report needs. The practice report never asks for names or personal details.');
    assert.equal(card(12, 'l12_card_report').title, 'The report');
    assert.ok(!JSON.stringify(lesson(12).tour).includes('The report card has six parts'));
  });
  it('the stop-work card: a wrong answer shows in a STOP WORK box (every card explains every pick)', () => {
    assert.equal(tourCard(12, 't_stop_work').says, 'The stop-work symbol marks a card where a wrong answer is a safety failure. On those cards a wrong answer is shown in a STOP WORK box.');
    assert.ok(!JSON.stringify(lesson(12).tour).includes('every choice is explained in full'));
    // true of Lesson 12: no stop-work card has a wrong answer the lesson marks as merely more careful
    const critical = cardsOf(12).filter((c) => c.critical);
    assert.equal(critical.length, 6);
    for (const c of critical) for (const x of c.choices as AnyRec[]) assert.ok(x.id === c.correctId || !x.cautious, `${c.id}.${x.id}`);
  });
});

describe('G2-C-007 · Lesson 12: protective earth is written out', () => {
  it('the DURING column’s first item, and its label', () => {
    const during = (JOB.COLUMNS as AnyRec[]).find((c) => c.id === 'during')!;
    assert.equal(during.items[0], 'Never defeat protective earth');
    assert.ok((JOB.LABELS as AnyRec[]).some((l) => l.text === 'Never defeat protective earth' && l.w === JOB.ITEM_TEXT_W));
    assert.ok(!read(`${GP}art/jobTimeline/geometry.ts`).includes('Never defeat PE'));
  });
  it('the screen guide', () => {
    const g = guideC('l12_safe_operation');
    assert.ok(g.teaches.includes('Never defeat protective earth (PE), bypass protection, fit a higher-rated fuse or keep resetting a breaker.'));
    assert.ok(!allLines(g).includes('Never defeat PE,'));
  });
});

describe('G2-B-007 · Lesson 5 screen guide: the red box is for an unsafe answer', () => {
  it('the line', () => {
    const g = guideC('l05_faults_protection');
    assert.ok(g.control.includes('A card marked STOP-WORK DECISION explains an unsafe answer in a red STOP WORK box. QUICK CHECKS: three at the end of the page.'));
    assert.ok(!allLines(g).includes('explains a wrong answer in a red STOP WORK box'));
  });
  it('why: Lesson 5 has stop-work cards with a wrong answer that is only more careful', () => {
    const careful = cardsOf(5).filter((c) => c.critical && c.choices.some((x: AnyRec) => x.id !== c.correctId && x.cautious));
    assert.deepEqual(careful.map((c) => c.id), ['l05_card_crushed', 'l05_card_no_pin']);
  });
});

describe('G2-A-004 · Lesson 2 guide: the opening card', () => {
  it('"example devices", never "real examples"', () => {
    assert.equal(GROUNDING_WALKS[2].walkIntro.next, 'You’ll check example devices and see the reason behind each answer.');
    assert.ok(!read(`${GP}pages/groundingGuides.ts`).includes('check real examples'));
  });
});

describe('G2-A-005 · card lessons: the guide’s end card is true', () => {
  /** The cards a lesson's guide opens or answers (a step's target names the card, or picks it in the list). */
  const opened = (n: number): Set<string> => {
    const ids = new Set(cardsOf(n).map((c) => c.id));
    const out = new Set<string>();
    for (const s of lesson(n).walkthrough as AnyRec[]) {
      const t = s.target;
      if (!t) continue;
      if (t.control === 'card' && ids.has(t.value)) out.add(t.value);
      else if (ids.has(t.control)) out.add(t.control);
    }
    return out;
  };
  const END: Readonly<Record<number, string>> = {
    2: 'You’ve done every guided step. The other cards on this page work the same way.',
    5: 'You’ve done every guided step. The other cards on this page work the same way.',
    9: 'You’ve done every guided step. The other cards on this page work the same way.',
    11: 'You’ve done every guided step. The other cases on this page work the same way.',
    12: 'You’ve done every guided step. The other cards on this page work the same way.',
  };
  const COUNTS: Readonly<Record<number, readonly [number, number]>> = { 2: [4, 8], 5: [4, 11], 9: [5, 7], 11: [2, 5], 12: [3, 10] };

  for (const n of [2, 5, 9, 11, 12]) {
    it(`Lesson ${n}: the guide opens ${COUNTS[n][0]} of the ${COUNTS[n][1]} cards, and its end card says so`, () => {
      assert.deepEqual([opened(n).size, cardsOf(n).length], COUNTS[n]);
      assert.equal(GROUNDING_WALKS[n].freePlay, END[n]);
    });
  }
  it('RULE: a guide that leaves a card unopened never ends on "every part of this page"', () => {
    for (const l of GROUNDING_LESSONS as AnyRec[]) {
      if (l.interaction?.kind !== 'cards' || !GROUNDING_WALKS[l.num]) continue;
      if (opened(l.num).size < cardsOf(l.num).length) assert.doesNotMatch(GROUNDING_WALKS[l.num].freePlay, /every part|every card|every case/, `Lesson ${l.num}`);
    }
  });
  it('Lesson 11 calls its cards cases', () => {
    assert.match(tourCard(11, 't_cases')?.says ?? (lesson(11).tour as AnyRec[]).map((t) => t.says).join(' '), /Five cases\./);
  });
});
