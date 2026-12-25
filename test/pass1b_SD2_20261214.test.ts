/**
 * Pass-1 redo (Fable, 2026-12-14), fixer SD2: the words and flags of Safety
 * Lessons 9–15 (data/lesson09.ts … lesson15.ts). Findings S-TXT2-002 … -025 of
 * the reader's list, plus the cross-note of S-TXT3 on the Lesson 15 practice card.
 *
 *   1. the two labs agree on a damaged, energized cord and on a person in
 *      contact with live gear (the stricter Grounding rule: nobody handles it,
 *      nobody touches the person, until the power is confirmed off);
 *   2. a wrong pick on a stop-work card says what the harm is; "4:10 p.m.
 *      Thunder again" is a stop-work card (six in Lesson 12); the one reply
 *      that is MORE careful than the right one is `cautious`, and no choice
 *      that leaves a hazard in place is;
 *   3. a tour card or step lights the part of the page it talks about, and a
 *      step names a card by its own title;
 *   4. a caption says what is drawn and carries no build note (D58);
 *   5. small slips: the LATER button by name, "scheduled", "marked", glossary
 *      chips the lesson uses, three answers on every Lesson 15 quick check.
 *
 * Held for the owner and NOT changed here: S-TXT2-028 (the "safety-critical
 * failure" sentence), -029 (A3), -030 (A4), -031 (T6), -032 (T4).
 * Not in this set: S-TXT2-001 and -027 (art), -026 (pages), the figure half of
 * -004 (art), the Lesson 11 KEY line of -016 (needs a key swatch in art).
 *
 * wording updated 2026-12-24, text audit
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { WALK_BUDGET } from '../src/features/lab/walkthrough/types.ts';
import { SAFETY_LESSON_09 } from '../src/screens/lab/safety/data/lesson09.ts';
import { SAFETY_LESSON_10 } from '../src/screens/lab/safety/data/lesson10.ts';
import { SAFETY_LESSON_11 } from '../src/screens/lab/safety/data/lesson11.ts';
import { SAFETY_LESSON_12 } from '../src/screens/lab/safety/data/lesson12.ts';
import { SAFETY_LESSON_13 } from '../src/screens/lab/safety/data/lesson13.ts';
import { SAFETY_LESSON_14 } from '../src/screens/lab/safety/data/lesson14.ts';
import { SAFETY_LESSON_15 } from '../src/screens/lab/safety/data/lesson15.ts';

const SP = 'src/screens/lab/safety/';
const read = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const L = (n: number) => read(`${SP}data/lesson${String(n).padStart(2, '0')}.ts`);

type Choice = { id: string; text: string; why: string; dangerous?: true; cautious?: true };
type Card = { id: string; title: string; critical?: true; details: string[]; choices: Choice[]; correctId: string };
type Lesson = {
  num: number;
  glossary: string[];
  figure: { caption: string; key: string[] };
  interaction: { cards: Card[] };
  checks: { id: string; choices: Choice[]; correctId: string }[];
  tour: { id: string; anchor: string | string[]; says: string }[];
  walkthrough: { id: string; anchor: string | string[]; do: string; notice: string; why: string; target?: unknown }[];
};
const LESSONS = [SAFETY_LESSON_09, SAFETY_LESSON_10, SAFETY_LESSON_11, SAFETY_LESSON_12, SAFETY_LESSON_13, SAFETY_LESSON_14, SAFETY_LESSON_15] as unknown as Lesson[];
const lesson = (n: number) => LESSONS.find((l) => l.num === n)!;
const card = (n: number, id: string) => lesson(n).interaction.cards.find((c) => c.id === id)!;
const choice = (n: number, cardId: string, id: string) => card(n, cardId).choices.find((c) => c.id === id)!;
const tour = (n: number, id: string) => lesson(n).tour.find((t) => t.id === id)!;
const step = (n: number, id: string) => lesson(n).walkthrough.find((s) => s.id === id)!;

/** [finding, lesson number, the new words (present), the old words (gone)] */
const LINES: readonly [string, number, string, string][] = [
  // 003: a damaged cord that is plugged in and on (Grounding Lesson 5's rule)
  ['S-TXT2-003', 10, 'A powered speaker is plugged in and switched on. Its cord has been crushed under a case wheel.', "A powered speaker\\'s cord has been crushed"],
  ['S-TXT2-003', 10, "text: 'Keep everyone clear of the cord, have the responsible person isolate the power, then have it taken out of use'", 'Keep hands off the damaged section'],
  ['S-TXT2-003', 10, 'Nobody handles it while it is energized. Once the power is isolated, the cord is taken out of service and replaced.', 'fire hazard. It leaves service and is replaced.'],
  // 004: the card and the step say what the drawing's clock shows (pass 2 again, S2-C-001: 20 MIN until the card is answered correctly, then BACK TO 0)
  ['S-TXT2-004', 12, "'Everyone is sheltered. It has been twenty minutes since the last thunder.'", 'The thunder clock reads 20 minutes'],
  ['S-TXT2-004', 12, "notice: 'The THUNDER CLOCK reads 20 MIN until this card is answered correctly. Then it reads BACK TO 0.'", 'The thunder clock read 20 minutes'],
  // 005: one wording for a person in contact with live gear
  ['S-TXT2-005', 10, 'Call for help and have the power cut at once; nobody touches the person until the power is confirmed off.', 'help follows once responders confirm it'],
  // 006: the smoke answer's reason names the call
  ['S-TXT2-006', 14, "why: 'Right. Raise the alarm, evacuate, call the emergency number as the site plan directs, and stay out until the fire department says it is clear.'", "why: 'Right. Alarm, evacuate, and stay out"],
  // 007: the wrong answers on the new stop-work card name the harm
  ['S-TXT2-007', 12, 'Going back out early puts people in the open while lightning can still strike them.', "why: 'The new thunder resets the wait. The 30 minutes start again"],
  ['S-TXT2-007', 12, 'Thunder you can hear, even far away, means lightning can still strike people in the open.', 'Distant thunder still means lightning can reach you.'],
  // 008: a stop-work box says what the failure is
  ['S-TXT2-008', 9, 'a dropped tool or part can still hit the technician. The person below has to move clear.', "why: 'Care above does not remove the hazard below. The person"],
  ['S-TXT2-008', 10, 'The person who placed the lock may be working on that equipment, and powering it another way could shock them.', 'defeats its purpose. Ask the responsible person.'],
  ['S-TXT2-008', 12, 'Water on energized gear can shock anyone who touches it or stands in the water around it, now and when work restarts.', 'Water on energized gear is a hazard now'],
  ['S-TXT2-008', 12, 'Powering up wet gear before it is checked can give someone an electric shock.', 'before it is checked puts people at risk'],
  ['S-TXT2-008', 14, 'A person hurt in a fall can get worse fast when left without help, and someone else could fall from the open edge.', "why: 'A serious fall needs a call"],
  ['S-TXT2-008', 14, 'An improvised announcement can set off a panic and get more people hurt', 'Improvised announcements can cause panic'],
  ['S-TXT2-008', 14, "why: 'This choice is a safety-critical failure. Moving them can cause harm and delays trained help. Call emergency services.'", "why: 'Moving them can cause harm"],
  ['S-TXT2-008', 15, 'The cable stays across the aisle during the show, when the most people can trip on it.', 'The hazard is there during the show'],
  // 002 (the replies that stay stop-work): the box names what is left in place
  ['S-TXT2-002', 13, 'Meanwhile the unit is still a shock risk, and nobody has been told to keep it out of use.', 'less likely to report. State the hazard'],
  ['S-TXT2-002', 13, 'Long arguments lose time, and the crew stays out in the open while lightning is nearby.', "why: 'Long arguments lose time. Point"],
  // 009: the three responses are the drawing's tags
  ['S-TXT2-009', 10, 'For each item, choose what to do. The drawing then tags the item: routine use within the maker', 'For each item, choose the response:'],
  ['S-TXT2-009', 10, 'The drawing tags each item with one of three responses once its card is answered correctly: routine use within the maker’s guidance, no use and notify, or emergency response.', 'There are three responses: routine use as the maker intends'],
  // 010: what a stop-work card does differently
  ['S-TXT2-010', 9, 'In those scenes, a wrong answer is shown in a STOP WORK box.', 'On those scenes every choice is explained in full.'],
  ['S-TXT2-010', 10, 'On those items a wrong answer is shown in a STOP WORK box.', 'On those items every choice is explained in full.'],
  // 011: the timeline before the shift cards are answered
  ['S-TXT2-011', 11, 'with places for breaks, role swaps and the transport plan. They fill in as you answer the shift cards correctly.', "the drive home, with breaks, role swaps and the transport plan.',"],
  // 013: four parts in the words, four in the drawing
  ['S-TXT2-013', 13, 'offers a safer alternative, and brings in the responsible person to confirm the plan.', 'brings in the responsible person, and confirms the plan.'],
  // 014: a step names a card by its title
  ['S-TXT2-014', 13, 'do: \'Open “Manager: ‘Just move that console yourself’”.\'', 'Open the manager’s request to move the console alone.'],
  ['S-TXT2-014', 13, 'do: \'Open “Coworker: ‘Ready to power the amps?’”.\'', 'Open the coworker’s question about powering the amps.'],
  // 015: the button by its name
  ['S-TXT2-015', 12, 'One fictional festival day, in order. Tap LATER to move to the next step of the day; nothing here is timed.', 'Move the clock forward with the buttons;'],
  ['S-TXT2-015', 12, 'One fictional festival day, from setup to late afternoon. Tap LATER to move to the next step. Nothing is timed.', 'Move the clock forward with the buttons.'],
  // 016: Lesson 12's tour says what the stop-work symbol means
  ['S-TXT2-016', 12, 'shelters and stop-work symbol. That symbol marks a step where a wrong answer is a safety failure.', "shelters and stop-work symbol.',"],
  // 018: no build note closes a caption
  ['S-TXT2-018', 9, "Hazard cues are labeled after a correct answer.',", 'no person is drawn touching a hazard'],
  ['S-TXT2-018', 10, "Each item gets one of three response tags.',", 'No person is drawn touching any item'],
  // T6 (owner answers 2026-12-15, pinned in test/answers1215_SA_20261215.test.ts): Lessons 11, 12 and 14 gained one "what it means for people" sentence after these words.
  ['S-TXT2-018', 11, "with places for breaks, role swaps and the transport plan. A setup that fits the person, and a shift with planned breaks, mean less strain and fewer tired mistakes.',", 'No body measurements are shown'],
  ['S-TXT2-018', 12, "and the thunder clock. When the wind reaches the plan’s action threshold, work stops or changes as the plan says, and while the thunder clock is running, people stay in substantial shelter.',", 'No live weather is used'],
  ['S-TXT2-018', 13, "A small loop diagram shows say, repeat back, confirm.',", 'never as a figure'],
  ['S-TXT2-018', 14, "where the emergency lead is based. Finding these places before work starts means no time is lost looking for them in an emergency.',", 'No injuries are drawn'],
  // 019: a caption says what is drawn
  ['S-TXT2-019', 10, 'a keyboard power supply, a bass amp plug, a speaker cord, a vocal mic, a distribution box, a breaker panel, a power amp, an amp rack giving off smoke, a battery pack, a locked and tagged switch, and a metal rack with a damaged cord against it.', 'power supplies, cords, a mic'],
  ['S-TXT2-019', 12, 'crew canopy, a substantial shelter building and the vehicle lot, above a timeline from setup to late afternoon.', 'beside a timeline'],
  ['S-TXT2-019', 15, 'drawn as nine numbered steps in three rows:', 'a row of nine steps'],
  ['S-TXT2-019', 15, 'Below them, an object card shows its status tags:', 'Beside it, an object card'],
  // 020 · 021 · 023
  ['S-TXT2-020', 15, 'In the final inspection, nothing is marked and there is no count of hazards to find.', 'nothing is numbered'],
  // pass 2 again (S2-D-006): the DO is true whether or not the site already holds a finished debrief
  ['S-TXT2-021', 15, "do: 'Look below the site’s list of objects: the debrief appears there.'", 'When an inspection is finished, read its debrief.'],
  ['S-TXT2-021', 15, "notice: 'The debrief appears here when the inspection is finished: what was addressed, anything missed and why, and a retry.'", 'The debrief goes through anything that was missed'],
  ['S-TXT2-023', 11, 'The same two people are scheduled to do all the heavy handling.', 'are down to do'],
  // 024: the wait is the event plan's; 30 minutes is the common figure
  ['S-TXT2-024', 12, 'Stay sheltered for the wait the event plan sets, commonly at least 30 minutes after the last thunder, and restart the wait if it thunders again.', 'Stay sheltered at least 30 minutes after the last thunder'],
  ['S-TXT2-024', 12, 'this plan’s 30 minutes start again from the latest thunder', 'The 30 minutes start again'],
  ['S-TXT2-024', 12, 'After the wait the event plan sets, commonly at least 30 minutes from this latest thunder, and only with the decision-maker', "text: 'At least 30 minutes after this latest thunder"],
  // S-TXT3 cross-note: the workbench has two classifications, and "unknown" is not one
  ['S-TXT3 note', 15, "text: 'Classify it as a hazard to be careful, since two pins mean no ground'", 'Mark it "unknown" to be careful'],
  ['S-TXT3 note', 15, 'Calling a normal item a hazard is not the careful choice: false hazards hide the real ones.', 'Unknown is for when essential facts are truly missing'],
];

describe('pass-1 redo · SD2 · Safety Lessons 9–15: the words', () => {
  for (const [id, n, now, gone] of LINES) {
    it(`${id} · Lesson ${n}: “${now.slice(0, 56)}…”`, () => {
      const src = L(n);
      assert.ok(src.includes(now), `missing: ${now}`);
      assert.ok(!src.includes(gone), `still there: ${gone}`);
    });
  }

  it('no build note is left in any caption of Lessons 9–15 (D58)', () => {
    for (const l of LESSONS) assert.doesNotMatch(l.figure.caption, /\b(is|are) (drawn|shown) (touching|as a printed)|No (person|people|injuries|body measurements|live weather)\b/, `Lesson ${l.num}`);
  });

  it('every tour line of Lessons 9–15 fits its card', () => {
    for (const l of LESSONS) for (const t of l.tour) assert.ok(t.says.length <= WALK_BUDGET.tourLine, `Lesson ${l.num} ${t.id}: ${t.says.length}`);
  });
});

describe('pass-1 redo · SD2 · stop-work cards and the cautious flag', () => {
  it('S-TXT2-007: “4:10 p.m. Thunder again” is a stop-work card; Lesson 12 has six, in day order', () => {
    assert.equal(card(12, 's12_card_thunder_again').critical, true);
    assert.deepEqual(
      lesson(12).interaction.cards.filter((c) => c.critical).map((c) => c.id),
      ['s12_card_heatstroke', 's12_card_wind', 's12_card_thunder', 's12_card_rain_power', 's12_card_thunder_again', 's12_card_clearing'],
    );
  });

  it('S-TXT2-007: which cards close their other choices is a separate list, and it has not changed', () => {
    // `stopFirst` (pages/bWalk.ts), not `critical`, closes the other choices: the screen guide's sentence
    // about “1:45 p.m. A crew member is confused” and “3:40 p.m. Thunder” stays true.
    assert.match(read(`${SP}pages/bWalk.ts`), /stopFirst: \['s12_card_heatstroke', 's12_card_thunder'\],/);
  });

  it('S-TXT2-024: the day still adds up (the plan’s wait is 30 minutes; 4:10 + 35 minutes = 4:45)', () => {
    assert.equal(choice(12, 's12_card_thunder_again', 'b_reset').text, 'Restart the 30-minute wait from this thunder, and stay sheltered');
    assert.equal(card(12, 's12_card_thunder_again').correctId, 'b_reset');
    assert.match(card(12, 's12_card_clearing').details[0], /The last thunder was 35 minutes ago\./);
    assert.ok(lesson(12).figure.key.includes('Thunder clock (30-minute wait)'));
  });

  it('S-TXT2-002: `cautious` exists on the shared choice type; in Lessons 9–15 only the blunt in-ear refusal carries it', () => {
    assert.match(read('src/screens/lab/grounding/labTypes.ts'), /\n  cautious\?: true;/);
    const marked: string[] = [];
    for (const l of LESSONS) for (const c of l.interaction.cards) for (const ch of c.choices) if (ch.cautious) marked.push(`${c.id}/${ch.id}`);
    assert.deepEqual(marked, ['s13_card_iem/b_refuse']);
  });

  it('S-TXT2-002: a cautious choice is never the right answer, never `dangerous`, and never one whose own reason says a hazard is left in place', () => {
    for (const l of LESSONS) {
      for (const c of [...l.interaction.cards, ...l.checks]) {
        for (const ch of c.choices) {
          if (!ch.cautious) continue;
          assert.notEqual(ch.id, c.correctId, `${c.id}/${ch.id}: the right answer`);
          assert.ok(!ch.dangerous, `${c.id}/${ch.id}: dangerous`);
          assert.doesNotMatch(ch.why, /safety-critical failure|someone else|still a shock risk|in the open|nobody (is|has been) (notified|told)/i, `${c.id}/${ch.id}`);
        }
      }
    }
    // the replies that walk away from a hazard, or leave people exposed, stay stop-work picks
    for (const [cardId, id] of [['s13_card_console', 'c_evasive'], ['s13_card_earth', 'c_blame'], ['s13_card_weather', 'c_argue'], ['s13_card_insist', 'c_shout'], ['s13_card_doors', 'c_sign']] as const) {
      assert.equal(choice(13, cardId, id).cautious, undefined, `${cardId}/${id}`);
    }
  });

  it('S-TXT2-008: on a stop-work card, a wrong answer flagged `dangerous` carries the failure sentence (Lesson 14’s collapse card did not)', () => {
    for (const l of LESSONS) {
      for (const c of l.interaction.cards.filter((x) => x.critical)) {
        for (const ch of c.choices.filter((x) => x.dangerous)) assert.match(ch.why, /^This choice is a safety-critical failure\. /, `${c.id}/${ch.id}`);
      }
    }
  });
});

describe('pass-1 redo · SD2 · what a card lights, and how a step names a card', () => {
  it('S-TXT2-009: Lesson 10’s three-responses card lights the drawing (the tags are drawn there), not the open card’s answers', () => {
    assert.equal(tour(10, 't_responses').anchor, 'sa.10.items');
    // the answers list is still introduced, by the smoke step
    assert.ok([step(10, 'open_smoke').anchor].flat().includes('sa.10.responses'));
    // one wording for the tag: the key, the intro and the tour card
    assert.ok(lesson(10).figure.key[0].includes('within the maker'));
    assert.doesNotMatch(tour(10, 't_responses').says, /as the maker intends/);
  });

  it('S-TXT2-012: Lesson 13’s request card lights the drawing, where the speech box is', () => {
    assert.equal(tour(13, 't_request').anchor, 'sa.13.conversation');
    assert.ok(lesson(13).walkthrough.some((s) => [s.anchor].flat().includes('sa.13.request')), 'the request block is still introduced by a step');
  });

  it('S-TXT2-025: Lesson 9’s task-card step lights the list (the task card has no scene on the drawing)', () => {
    assert.equal(step(9, 'open_task').anchor, 'sa.09.cards');
    for (const s of lesson(9).walkthrough.filter((x) => x.id !== 'open_task')) assert.ok([s.anchor].flat().includes('sa.09.scenes'), s.id);
  });

  it('S-TXT2-014: every “Open …” step of Lessons 9–15 quotes a card title exactly', () => {
    for (const l of LESSONS) {
      const titles = l.interaction.cards.map((c) => c.title);
      for (const s of l.walkthrough.filter((x) => /^Open /.test(x.do))) {
        // the whole line is “Open”, the title in curly quotes, a full stop (a title may itself hold a quoted request, printed in single marks inside the double ones: Lesson 13)
        assert.ok(titles.some((t) => s.do === `Open “${t.replace(/“/g, '‘').replace(/”/g, '’')}”.`), `Lesson ${l.num} ${s.id}: ${s.do}`);
      }
    }
  });

  it('S-TXT2-021: Lesson 15’s last step is a reading step that quotes the line on the page', () => {
    const s = step(15, 'read_debrief');
    assert.equal(s.target, undefined);
    // the guide's own tap words (walkthrough/tapTargets.ts TAP_WORDS): a step with no done rule asks for no tap
    assert.doesNotMatch(s.do, /\b(tap|taps|tapping|press|presses|open|opens|pick|picks|switch|switches|slide|slides|drag|drags)\b/i);
    const tail = 'what was addressed, anything missed and why, and a retry.';
    assert.ok(s.notice.endsWith(tail));
    assert.ok(read(`${SP}pages/InspectorWorkbench.tsx`).includes(`The debrief appears here when you finish the inspection: ${tail}`));
  });
});

describe('pass-1 redo · SD2 · glossary chips and quick checks', () => {
  it('S-TXT2-017: a lesson offers only glossary names its own text uses', () => {
    assert.deepEqual(lesson(10).glossary, ['Safety ground', 'Circuit Breaker', 'Fuse', 'GFCI', 'RCD']);
    assert.deepEqual(lesson(12).glossary, []);
    assert.doesNotMatch(L(12).replace(/\n\s*\/\/[^\n]*/g, ''), /GFCI/);
    assert.doesNotMatch(L(10).replace(/\n\s*\/\/[^\n]*/g, ''), /Equipment Grounding Conductor/);
  });

  it('S-TXT2-022: every quick check of Lessons 9–15 has at least three answers; the two new ones are wrong for a reason the lesson taught', () => {
    for (const l of LESSONS) for (const q of l.checks) assert.ok(q.choices.length >= 3, `${q.id}: ${q.choices.length} answers`);
    const q1 = lesson(15).checks.find((q) => q.id === 's15_q1')!;
    const q3 = lesson(15).checks.find((q) => q.id === 's15_q3')!;
    assert.deepEqual([q1.correctId, q3.correctId], ['b_no', 'b_real']);
    assert.deepEqual(q1.choices.map((c) => c.id), ['b_no', 'a_yes', 'c_note']); // B1 2026-12-23: answers reordered
    assert.deepEqual(q3.choices.map((c) => c.id), ['a_cert', 'b_real', 'c_qualified']);
    assert.match(q1.choices[2].why, /^A note does not remove the hazard\./);
    assert.match(q3.choices[2].why, /^A practice inspection does not make anyone the qualified person\./);
    // answers in Lessons 9–15 carry no final period (owner question T4, held)
    for (const c of [q1.choices[2], q3.choices[2]]) assert.doesNotMatch(c.text, /\.$/);
  });

  it('S-TXT3 note: the Lesson 15 practice card offers only what the workbench has (HAZARD or NO APPARENT HAZARD)', () => {
    assert.match(read(`${SP}pages/InspectorWorkbench.tsx`), /\(\['hazard', 'no_hazard'\] as Classification\[\]\)/);
    for (const ch of card(15, 's15_card_normal').choices) assert.doesNotMatch(`${ch.text} ${ch.why}`, /unknown/i, ch.id);
    assert.equal(card(15, 's15_card_normal').correctId, 'a_normal');
  });
});
