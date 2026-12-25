/**
 * Pass-1 redo (Fable, 2026-12-14), fixer SD1: the words of Safety Lessons 1–8
 * and screen guides A and B. Findings S-TXT1-002 … -024 of the reader's list.
 *
 *   1. a line says only what the screen does (ROUTE CHECK follows BEFORE /
 *      AFTER, never a card; the status tags follow four cards; a readout is
 *      named by its label; the plate carries the HOLD words);
 *   2. a wrong pick with serious harm is a STOP WORK pick on every card, not
 *      only on some (eight choices now `dangerous`);
 *   3. a NOTICE after a card step says what the right answer does, not the
 *      card's own details again;
 *   4. no build notes in a caption, no figurative "beats", small slips.
 *
 * Held for the owner and NOT changed here: choice length and order
 * (S-TXT1-001), the Lesson 7 unknown-rating caption (-004), "standing figures"
 * (-008, A3), -009 (T3), -025 (A5), -026 (T1), -027 (T7), -028 (T4), and the
 * approved-scene caption that keeps "simulated controls addressed" (-012).
 * Since then the owner answered A3, T1, T3 and T4 (2026-12-15): those four are
 * applied and pinned in test/answers1215_SA_20261215.test.ts.
 * (wording updated 2026-12-24, text audit)
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { WALK_BUDGET } from '../src/features/lab/walkthrough/types.ts';

const SP = 'src/screens/lab/safety/';
const read = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const L = (n: number) => read(`${SP}data/lesson0${n}.ts`);
const GA = read(`${SP}safetyScreenGuidesA.ts`);
const GB = read(`${SP}safetyScreenGuidesB.ts`);

/** [finding, source text, the new words (present), the old words (gone)] */
const LINES: readonly [string, string, string, string][] = [
  // 002 · 005: the ROUTE CHECK box answers to BEFORE / AFTER, and lists three problems in BEFORE
  ['S-TXT1-002', L(6), 'Tap BEFORE and AFTER above the drawing and read the ROUTE CHECK box: a fix must not block', 'After each choice, look at the ROUTE CHECK box'],
  ['S-TXT1-005', L(6), 'In BEFORE, the ROUTE CHECK box lists three problems: cases at the exit door, a reroute through that door, and a case on the step-free route. In AFTER, the exit path and the step-free route read CLEAR.', 'lists what blocks the exit path'],
  // 003: the ramp card no longer opens with crew in the downhill path
  ['S-TXT1-003', L(8), 'Two crew members are moving the case up the ramp, one on each side of it. A third crew member wants to help.', 'Two crew are pushing the case up the ramp.'],
  // 007: which cards the status tags follow
  // 2026-12-15 (independent check CK3 H1): “in order” was false since B8; the tags follow the cards in any order
  ['S-TXT1-007', L(3), 'Each card is one moment and states its own status in words. Four of the cards change the tags on the drawing. “Starting condition”, “Verifying the signal” and “Before a test signal on stage” each set their own tags, and you can do them in any order. Once those three are right, “Bringing the mix up” turns the status to LISTENING.', 'read from the console’s status tags'],
  // 010 · 011: Lesson 7 names its readouts and its plate
  ['S-TXT1-010', L(7), 'The plate on the drawing reads HOLD · PENDING QUALIFIED CORRECTION until the problem is fixed and the fix is verified.', 'The status reads PENDING QUALIFIED CORRECTION'],
  ['S-TXT1-011', L(7), 'The PROJECTION readout says INSIDE, THRESHOLD or OUTSIDE.', 'sideways. The readout says INSIDE'],
  ['S-TXT1-011', L(7), "notice: 'The PROJECTION readout says INSIDE: the projection line lands inside the base.'", "notice: 'The readout says INSIDE"],
  ['S-TXT1-011', L(7), 'and the PROJECTION readout says THRESHOLD.', 'and the readout says THRESHOLD.'],
  ['S-TXT1-011', L(7), "notice: 'The PROJECTION readout says OUTSIDE, and a dashed outline", "notice: 'The readout says OUTSIDE"],
  ['S-TXT1-011', L(7), 'STATUS now reads HOLD, and the plate on the drawing reads HOLD · UNKNOWN RATING, although PROJECTION reads INSIDE again.', 'HOLD appears, although'],
  // 013: nine NOTICE lines say what the right answer does
  ['S-TXT1-013', L(4), 'The answer keeps you out of the zone: the cable run goes around it, and the zone lead opens it if you need to pass.', 'and a hard hat hangs by the door.'],
  ['S-TXT1-013', L(4), 'The answer holds your work there until the site lead gets a qualified assessment of the dust and the right controls are named.', 'the only masks by the door are basic paper ones'],
  ['S-TXT1-013', L(5), 'The answer holds the move and asks the crew lead for an aid rated for the case and enough crew.', 'the only cart is rated below the mass of the case'],
  ['S-TXT1-013', L(5), 'The answer says no to the solo lift and asks the crew lead for help or a handling aid.', 'everyone else is busy, and the sub is'],
  ['S-TXT1-013', L(6), 'The cases go to proper storage before anyone is let in, and the stage manager is told.', 'The stacked cases block one of the exits'],
  ['S-TXT1-013', L(6), 'The answer stops people walking near the open panel, keeps a person or a barrier at it, and tells the technician or venue staff.', 'while the technician is away, and people are walking nearby'],
  ['S-TXT1-013', L(8), 'The right answer is to stop the move before the ramp. The case is tagged, the caster is reported, and the rated cart carries the case from here.', "notice: 'One caster wobbles and drags"],
  ['S-TXT1-013', L(8), 'The right answer is to take the pedestrian lane and wait for the lift-truck operator’s clear signal before stepping into any part of the truck’s area.', 'is the shorter route, and a lift truck is working in it'],
  ['S-TXT1-013', L(8), 'The right answer is to get out of the path of the case and shout a warning to anyone ahead. Nobody tries to stop the case.', "notice: 'The case is rolling free"],
  // 014: build notes out of three captions
  ['S-TXT1-014', L(4), "a utility knife and a cutter with a cracked handle.',", 'No people or hands are drawn'],
  // A3 (owner answers 2026-12-15, pinned in test/answers1215_SA_20261215.test.ts): the captions now say what is drawn (round position marks).
  ['S-TXT1-014', L(5), "Crew are shown as round position marks beside a cart and a hand truck, with a mark labeled CREW LEAD near the riser.',", 'no hands are drawn'],
  ['S-TXT1-014', L(8), "Crew are shown as round position marks: two in the pedestrian lane and one beside the ramp. A mark labeled OPERATOR is in the lift truck.',", 'no one is drawn in a vehicle'],
  // 015: what a STOP-WORK DECISION card does
  ['S-TXT1-015', L(1), 'a wrong answer would put people at risk, so a wrong pick shows in a red STOP WORK box.', 'so every choice is explained in full'],
  ['S-TXT1-015', L(3), 'On a card marked STOP-WORK DECISION, a wrong pick shows in a red STOP WORK box.', 'every choice is explained in full'],
  // 016: control notes say what the control does
  ['S-TXT1-016', L(2), 'Add or remove a part of the day: LOAD-IN, SOUNDCHECK, REHEARSAL, SHOW PEAK, LOAD-OUT, AWAY FROM WORK. Order does not change the total.', 'Add or remove: load-in, soundcheck'],
  ['S-TXT1-016', L(2), "note: 'Hours and minutes. Zero time adds nothing.' }", 'negative or blank values are refused'],
  ['S-TXT1-016', L(7), 'KEEP GOING. Open a scene first, then choose.', 'the page never picks it for you'],
  // 017
  ['S-TXT1-017', L(2), 'The planner’s “average level” is an equivalent continuous level: a changing sound described as one steady level with the same total energy.', '(Leq)'],
  ['S-TXT1-017', L(2), 'so sound exposure is planned across the whole day.', 'so it is planned for across the whole day'],
  // 018
  ['S-TXT1-018', L(5), 'More than one plan can control the risk. No number on a card makes a load right for one person to lift alone.', 'acceptable for anyone alone by its number'],
  ['S-TXT1-018', GA, 'and why the weight alone never shows that one person can lift a load.', 'no mass is acceptable for one person by its number'],
  // 020
  ['S-TXT1-020', L(1), 'Seen from the floor, a bolt on the clamp looks loose.', 'looks loose from the floor'],
  ['S-TXT1-020', L(8), 'The job goes on with an approved handling aid and enough crew.', 'carry on the job'],
  ['S-TXT1-020', L(4), 'under a program that includes a medical check, a fit test and training.', 'with training and fit.'],
  ['S-TXT1-020', L(4), "title: 'Bench work is not part of this lab'", 'Bench work belongs elsewhere'],
  ['S-TXT1-020', L(7), 'and watch where the projection lands.', 'watch where it falls'],
  // 021 · 022
  ['S-TXT1-021', L(6), "text: 'Close it yourself and carry on, since an open panel helps no one',", 'Slam it shut'], // T4 2026-12-15: no final full stop on a choice
  ['S-TXT1-021', L(6), 'Someone may be working there, and closing it is the responsible person’s job. Guard it and tell them.', 'Closing it on someone working there'],
  ['S-TXT1-022', L(5), 'A test lift is still a lift. Plan the route, the destination, the help and the aids first.', 'Test-lifting before planning is how strains start'],
  // 023
  ['S-TXT1-023', GB, 'such as “CRACKED RAIL, NO FOOT” on scene 2 or “NO VERIFIED APPROVAL” on scene 5.', 'such as CRACKED RAIL, NO FOOT or NO VERIFIED APPROVAL'],
  // 024
  ['S-TXT1-024', L(6), "do: 'Tap BEFORE above the drawing. Then, on the card “A reroute that crosses the exit”, pick the answer that fits.'", "do: 'On the card “A reroute that crosses the exit”, pick"],
];

describe('pass-1 redo · SD1 · Safety Lessons 1–8 and guides A / B: the words', () => {
  for (const [id, src, now, gone] of LINES) {
    it(`${id}: “${now.slice(0, 58)}…”`, () => {
      assert.ok(src.includes(now), `missing: ${now}`);
      assert.ok(!src.includes(gone), `still there: ${gone}`);
    });
  }

  it('S-TXT1-019: no figurative "beats" in Lessons 1–8 or guide A', () => {
    for (const src of [L(1), L(2), L(3), L(4), L(5), L(6), L(7), L(8), GA]) assert.ok(!/\bbeats\b/.test(src));
    assert.ok(L(1).includes('(elimination) works better than warning about it or guarding against it.'));
    assert.ok(L(5).includes('Waiting for help is better than an injury.'));
    assert.ok(L(6).includes('Removing the cable from the walking route works better than covering it or warning about it.'));
    assert.ok(L(6).includes('Removing the hazard from where people walk works better than warning about it.'));
    assert.ok(GA.includes('rerouting the cable is stronger than a sign or boots.'));
    assert.ok(GA.includes('Removing a hazard from the path works better than signs and tape.'));
    assert.ok(GA.includes('and why a slower, clear route is better than a fast one.'));
  });

  it('S-TXT1-015: all six card-lesson guides say a dangerous pick on another card shows the same box', () => {
    assert.equal(GA.split('A dangerous pick on any other card shows the same box.').length - 1, 6);
  });
});

describe('pass-1 redo · SD1 · S-TXT1-006: serious harm is a STOP WORK pick on every card', async () => {
  const { SAFETY_LESSONS } = (await import('../src/screens/lab/safety/data/index.ts')) as unknown as {
    SAFETY_LESSONS: readonly { num: number; interaction: { kind: string; cards?: readonly Card[] } }[];
  };
  type Choice = { id: string; why: string; dangerous?: boolean };
  type Card = { id: string; critical?: boolean; correctId: string; choices: readonly Choice[] };
  const card = (lesson: number, id: string): Card => {
    const l = SAFETY_LESSONS.find((x) => x.num === lesson);
    const c = l?.interaction.cards?.find((x) => x.id === id);
    assert.ok(c, `card ${id}`);
    return c!;
  };
  const NEW: readonly [number, string, string][] = [
    [8, 's08_card_dock_ready', 'a_roll_in'],
    [8, 's08_card_dock_ready', 'c_jump'],
    [6, 's06_card_reroute_exit', 'a_accept'],
    [6, 's06_card_reroute_exit', 'c_ramp_door'],
    [6, 's06_card_during', 'a_after'],
    [1, 's01_card_authorized', 'a_let_them'],
    [1, 's01_card_authorized', 'c_watch_them'],
    [3, 's03_card_bring_up', 'b_snap_up'],
  ];
  for (const [lesson, cardId, choiceId] of NEW) {
    it(`Lesson ${lesson} ${cardId} / ${choiceId} is dangerous, is not the right answer, and its reason names the harm`, () => {
      const c = card(lesson, cardId);
      const ch = c.choices.find((x) => x.id === choiceId);
      assert.ok(ch, choiceId);
      assert.equal(ch!.dangerous, true);
      assert.notEqual(c.correctId, choiceId);
      assert.ok(ch!.why.length > 40);
    });
  }
  it('the unauthorized overhead work reason now says who gets hurt', () => {
    const ch = card(1, 's01_card_authorized').choices.find((x) => x.id === 'a_let_them')!;
    assert.ok(ch.why.endsWith('A fixture secured by someone who is not approved can fall on the people below.'));
  });
  it('a right answer is never dangerous (Lessons 1–8)', () => {
    for (const l of SAFETY_LESSONS.filter((x) => x.num <= 8)) for (const c of l.interaction.cards ?? []) assert.ok(!c.choices.find((x) => x.id === c.correctId)?.dangerous, c.id);
  });
});

describe('pass-1 redo · SD1 · the guide lines still fit their cards', async () => {
  const { SAFETY_LESSONS } = (await import('../src/screens/lab/safety/data/index.ts')) as unknown as {
    SAFETY_LESSONS: readonly { num: number; tour?: readonly { id: string; says: string }[]; walkthrough?: readonly { id: string; do: string; notice: string; why: string; anchor: string | readonly string[] }[] }[];
  };
  it('every tour line, DO, NOTICE and WHY of Lessons 1–8 is inside its budget', () => {
    for (const l of SAFETY_LESSONS.filter((x) => x.num <= 8)) {
      for (const t of l.tour ?? []) assert.ok(t.says.length <= WALK_BUDGET.tourLine, `L${l.num} tour ${t.id}: ${t.says.length}`);
      for (const s of l.walkthrough ?? []) {
        assert.ok(s.do.length <= WALK_BUDGET.do, `L${l.num} ${s.id} DO`);
        assert.ok(s.notice.length <= WALK_BUDGET.notice, `L${l.num} ${s.id} NOTICE: ${s.notice.length}`);
        assert.ok(s.why.length <= WALK_BUDGET.why, `L${l.num} ${s.id} WHY`);
      }
    }
  });
  it('S-TXT1-024: the step that reads the BEFORE line lights the BEFORE / AFTER keys', () => {
    const s = SAFETY_LESSONS.find((x) => x.num === 6)!.walkthrough!.find((x) => x.id === 'reject_exit_route')!;
    assert.deepEqual(s.anchor, ['sa.06.card_reroute_exit', 'sa.06.conflicts', 'sa.06.before_after']);
    assert.match(read(`${SP}art/venuePlan/scene.tsx`), /<WalkAnchor id="sa\.06\.before_after"/);
    assert.match(read(`${SP}art/venuePlan/geometry.ts`), /Reroute through the exit door: BLOCKS EXIT/);
  });
  it('S-TXT1-011 / -010: the readout and plate words the lines name are the ones the page shows', () => {
    const page = read(`${SP}pages/SafetyLesson07Page.tsx`);
    const scene = read(`${SP}art/c_stability/scene.tsx`);
    assert.match(page, /k: 'PROJECTION'/);
    // owner answer C2 (2026-12-15): STATUS reads HOLD at THRESHOLD and at OUTSIDE too. It read '—' there
    // with CONDITION on NONE (`r.hold ? 'HOLD' : '—'`); the answer now comes from model.modelHoldWhy.
    assert.match(page, /const why = modelHoldWhy\(s\);\n\s*if \(!why\) return \{ k: 'STATUS', v: '—'/);
    assert.match(page, /return \{ k: 'STATUS', v: 'HOLD', sub: reason,/);
    assert.doesNotMatch(page, /k: 'STATUS', v: r\.hold \? 'HOLD' : '—'/);
    assert.match(scene, /HOLD · \$\{CONDITION_LABEL\[s\.condition\]\}/);
    assert.match(read(`${SP}engine/stability.ts`), /unknown_rating: 'UNKNOWN RATING'/);
    assert.match(scene, /HOLD · PENDING QUALIFIED CORRECTION/);
  });
  it('S-TXT1-007: the four cards the intro names are the four the status tags follow', () => {
    assert.match(read(`${SP}art/monitorPath/geometry.ts`), /STAGE_CARDS = \['s03_card_start', 's03_card_verify', 's03_card_test_signal', 's03_card_bring_up'\]/);
    const l3 = L(3);
    for (const [id, title] of [['s03_card_start', 'Starting condition'], ['s03_card_verify', 'Verifying the signal'], ['s03_card_test_signal', 'Before a test signal on stage'], ['s03_card_bring_up', 'Bringing the mix up']]) {
      assert.match(l3, new RegExp(`id: '${id}',\\n\\s*title: '${title}'`));
    }
  });
  it('S-TXT1-016: the six SEGMENTS keys carry the names the note lists', () => {
    const m = read(`${SP}art/c_exposure/model.ts`);
    for (const label of ['LOAD-IN', 'SOUNDCHECK', 'REHEARSAL', 'SHOW PEAK', 'LOAD-OUT', 'AWAY FROM WORK']) assert.ok(m.includes(`label: '${label}'`), label);
  });
});
