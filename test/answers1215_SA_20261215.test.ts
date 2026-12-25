/**
 * Owner answers 2026-12-15 (tap choices in chat), fixer SA: the Safety lab's
 * WORDS in src/screens/lab/safety/data/**. Each pin names its question id from
 * Downloads/2026-12-14_GROUNDING_SAFETY_AUDIT_QUESTIONS.
 *
 *   T1  three takeaways reworded (Lessons 2, 8, 9); Lessons 6 and 13 stay.
 *   T3  Lesson 3 key idea 6 now teaches the audience guideline its check 3 asks about.
 *   T4  house style: an answer choice has no final full stop (Lessons 1 to 8 and
 *       the final test joined Lessons 9 to 15).
 *   T5  reference pages 16 and 17: six approved rewordings, nothing else.
 *   T6  one "what it means for people" sentence on the captions of Lessons 11,
 *       12, 14, 15 and the eight site plans (rule 74).
 *   A3  six captions say what is drawn (position marks, a labeled box, a floor
 *       marker, a platform), not "standing figures" or "a technician".
 *   C8  Lesson 15 TAKEAWAY no longer says "You addressed…" (it shows before any
 *       inspection); the debrief's after-a-pass line keeps the spec's sentence.
 *   B3  the final test intro says every other hazard must be handled (the rule
 *       is unchanged: 80% of at most four is always all of them).
 *   B4  the final test intro says what really happens on a wrong critical decision.
 *
 * Source is read with line endings normalised (Windows checkouts are CRLF).
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');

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
type AnyRec = Record<string, any>;
const { SAFETY_LESSONS, ENVIRONMENTS, INSPECT_VARIANTS, ASSESSMENT, ASSESSMENT_INTRO } = await import(`${S}data/index.ts`);
const INSPECT = await import(`${S}engine/inspection.ts`);
const REF = await import(`${S}data/reference.ts`);
const DOCK = await import(`${S}art/dockRoute/geometry.ts`);
const LOADIN = await import(`${S}art/loadIn/geometry.ts`);
const MONITOR = await import(`${S}art/monitorPath/geometry.ts`);
const ROOM = await import(`${S}art/rehearsalRoom/geometry.ts`);
const SCENES9 = await import(`${S}art/b_scenes/geometry.ts`);

const lesson = (n: number): AnyRec => SAFETY_LESSONS.find((l: AnyRec) => l.num === n);
const env = (id: string): AnyRec => ENVIRONMENTS.find((e: AnyRec) => e.id === id);
const L = (n: number) => read(`${SP}data/lesson${String(n).padStart(2, '0')}.ts`);
const inside = (p: { x: number; y: number }, b: { x: number; y: number; w: number; h: number }) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
/** Every answer choice a lesson holds: its cards' choices and its quick checks' choices. */
const choicesOf = (l: AnyRec): { where: string; text: string }[] => [
  ...((l.interaction?.cards ?? []) as AnyRec[]).flatMap((c) => (c.choices as AnyRec[]).map((x) => ({ where: `${c.id}/${x.id}`, text: x.text as string }))),
  ...((l.checks ?? []) as AnyRec[]).flatMap((c) => (c.choices as AnyRec[]).map((x) => ({ where: `${c.id}/${x.id}`, text: x.text as string }))),
];

describe('owner answers 2026-12-15 · SA · T1: three takeaways reworded', () => {
  it('Lesson 2: the report’s proposed sentence, as approved ("Yes, as suggested"), instead of "consume substantial exposure budget"', () => {
    // independent check 2026-12-15 (CK3 L4): the approved proposal word for word; the lesson's worked day still holds it
    assert.equal(lesson(2).takeaway, 'Plan hearing protection across the whole day, because one loud hour of soundcheck can use half of the day’s recommended dose.');
    assert.ok(!L(2).includes('consume substantial exposure budget'));
    // the number is the lesson's own: 91 dBA for 1 h is 50% in its worked day
    assert.ok(L(2).includes('soundcheck 91 dBA for 1 h (50%)'));
  });
  it('Lesson 8 says what "finished" needs, and the fatigue card repeats the same sentence', () => {
    assert.equal(lesson(8).takeaway, 'Load-out is not finished until the load is secured and a rested driver is ready for the trip.');
    const c = (lesson(8).interaction.cards as AnyRec[]).find((x) => x.id === 's08_card_fatigue')!;
    assert.equal(c.choices.find((x: AnyRec) => x.id === 'b_slow_rotate').why, 'Right. Load-out is not finished until the load is secured and a rested driver is ready for the trip; fatigue is a hazard to plan for.');
    assert.ok(!L(8).includes('travel safely'));
  });
  it('Lesson 9 reads "a verified plan"', () => {
    assert.equal(lesson(9).takeaway, 'Rigging and work at height require the right equipment, training, authorization and a verified plan.');
  });
  it('Lessons 6 and 13 keep the spec’s sentences', () => {
    assert.equal(lesson(6).takeaway, 'Every person needs a clear, stable and visible path, including people with mobility needs.');
    assert.equal(lesson(13).takeaway, 'Safety is a shared responsibility, and professional teamwork includes speaking up.');
  });
});

describe('owner answers 2026-12-15 · SA · T3: Lesson 3 teaches what its check 3 asks', () => {
  it('key idea 6 ends with the audience guideline sentence', () => {
    const p = lesson(3).points[5] as string;
    assert.ok(p.startsWith('Audiences need protection too:'));
    assert.ok(p.endsWith('quiet zones and clear information. An international guideline for venues sets a maximum level for audiences. It is a ceiling, not a target, and not a worker’s allowance.'));
    assert.equal(lesson(3).points.length, 6);
  });
  it('the check that asks about it is still there', () => {
    assert.ok(choicesOf(lesson(3)).some((c) => c.text === 'The audience guideline’s maximum level is the level the show should reach, and the crew can work at it all day as well'));
  });
});

describe('owner answers 2026-12-15 · SA · T4: no final full stop on an answer choice', () => {
  it('no choice in Lessons 1 to 15 ends with a bare full stop', () => {
    let n = 0;
    for (const l of SAFETY_LESSONS as AnyRec[]) {
      for (const c of choicesOf(l)) {
        // a quoted reply keeps the full stop INSIDE its closing quote mark (Lesson 13); a bare one at the end is gone
        assert.doesNotMatch(c.text, /\.$/, `Lesson ${l.num} ${c.where}: ${c.text}`);
        n++;
      }
    }
    assert.ok(n >= 400, `only ${n} choices were looked at`);
  });
  it('no choice in the final test ends with a full stop', () => {
    let n = 0;
    for (const item of ASSESSMENT as AnyRec[]) {
      for (const c of item.choices as AnyRec[]) {
        assert.doesNotMatch(c.text, /\.$/, `${item.id}/${c.id}`);
        n++;
      }
    }
    assert.equal(n, 68);
  });
  it('only the LAST full stop went: a two-sentence choice keeps the one between its sentences', () => {
    const a = (lesson(1).interaction.cards as AnyRec[]).find((x) => x.id === 's01_card_cable_aisle')!.choices.find((x: AnyRec) => x.id === 'a_reroute').text as string;
    assert.equal(a, 'Reroute the cable along the wall, out of the aisle. If that is not possible, use a suitable protector on an approved path that keeps the walking route and accessible route open');
  });
  it('explanations keep their full stops', () => {
    for (const l of SAFETY_LESSONS as AnyRec[]) {
      for (const c of (l.checks ?? []) as AnyRec[]) for (const x of c.choices as AnyRec[]) assert.match(x.why, /[.!?”)]$/, `Lesson ${l.num} ${c.id}/${x.id}`);
    }
  });
});

describe('owner answers 2026-12-15 · SA · T5: reference pages 16 and 17', () => {
  const body = (id: string) => (REF.TEN_PRINCIPLES as AnyRec[]).find((p) => p.id === id)!.body;
  const item = (id: string) => (REF.PREPRODUCTION_CHECKLIST as AnyRec[]).flatMap((s) => s.items as AnyRec[]).find((i) => i.id === id)!.text;
  it('the three reworded principles', () => {
    assert.equal(body('p05_lift'), 'Plan every lift, and use handling aids or more people.');
    assert.equal(body('p07_suspended'), 'Never work beneath a suspended load whose attachment or approval you cannot confirm.');
    assert.equal(body('p10_stop'), 'When conditions are unsafe, stop, and correct them only through appropriate, authorized action.');
  });
  it('the two reworded checklist items', () => {
    assert.equal(item('during_zones'), 'Keep restricted zones in place.');
    assert.equal(item('after_transport'), 'Arrange transport with a rested driver.');
  });
  it('the note names no mark the page does not have (it has one practice check mark)', () => {
    assert.equal(
      REF.CHECKLIST_NOTE,
      'This checklist is an educational reminder, not a real-site sign-off. A check mark here is for practice only. On a real job, an item that seems not to apply, or that no one can confirm, does not mean there is no hazard. If an item that could cause serious harm is still unconfirmed, hold the work and confirm that item before work goes ahead.',
    );
    assert.doesNotMatch(REF.CHECKLIST_NOTE, /marked|"/);
  });
  it('the words the owner agreed to drop are gone from the reference data', () => {
    const src = read(`${SP}data/reference.ts`).replace(/\/\*[\s\S]*?\*\//g, '');
    for (const gone of ['make them safe', 'uncontrolled', 'intelligently', 'Arrange safe transport', "'Keep restricted zones.'"]) assert.ok(!src.includes(gone), gone);
  });
  it('nothing else on the two pages moved', () => {
    assert.deepEqual(
      (REF.TEN_PRINCIPLES as AnyRec[]).filter((p) => !['p05_lift', 'p07_suspended', 'p10_stop'].includes(p.id)).map((p) => p.body),
      [
        'People come before equipment and production.',
        'Protect your hearing and the hearing of others.',
        'Never defeat an electrical safety device.',
        'Inspect equipment before using it.',
        'Keep walkways and emergency exits clear.',
        'Work within your training and qualifications.',
        'Communicate hazards before they become incidents.',
      ],
    );
    assert.equal(item('before_induction'), 'Complete the site orientation.');
    assert.equal(item('before_authorized'), 'Confirm the authorized personnel.');
    assert.equal(item('during_levels'), 'Monitor levels.');
    assert.equal((REF.PREPRODUCTION_CHECKLIST as AnyRec[]).flatMap((s) => s.items).length, 25);
  });
});

describe('owner answers 2026-12-15 · SA · T6: each caption says what the picture means for people', () => {
  it('Lessons 11, 12, 14 and 15 end with their new sentence', () => {
    assert.ok(lesson(11).figure.caption.endsWith(' A setup that fits the person, and a shift with planned breaks, mean less strain and fewer tired mistakes.'));
    assert.ok(lesson(12).figure.caption.endsWith(' When the wind reaches the plan’s action threshold, work stops or changes as the plan says, and while the thunder clock is running, people stay in substantial shelter.'));
    assert.ok(lesson(14).figure.caption.endsWith(' Finding these places before work starts means no time is lost looking for them in an emergency.'));
    assert.ok(lesson(15).figure.caption.endsWith(' An object that is only inspected still has its hazard; it is addressed when a fitting control and decision are chosen and, where needed, a qualified person confirms the control.'));
  });
  it('Lesson 12’s sentence uses the lesson’s own words (action threshold, thunder clock, substantial shelter)', () => {
    const key = lesson(12).figure.key as string[];
    assert.ok(key.includes('Wind action threshold (from the event plan)'));
    assert.ok(key.includes('Thunder clock (30-minute wait)'));
    assert.ok(key.includes('Substantial shelter'));
  });
  const SITE_END: Record<string, string> = {
    studio: ' The singer, the keyboard player and the engineer spend the whole session in these two rooms, so a hazard left here stays beside them for hours.',
    theater: ' The cast and crew work on the stage and in the wings, and the audience fills the house, so a hazard in any of these places has people near it during the show.',
    worship: ' The people who come to the service, children included, sit, walk and leave through this room, and most of them will not know where the equipment is.',
    corporate: ' Guests line up at registration, walk the center aisle and sit near the stage, and they will not be looking for equipment or cables.',
    festival: ' The crew and the crowd are outdoors here, so a change in the weather reaches every person on this plan at once.',
    home_studio: ' This is also someone’s home, so a hazard left in this room stays with the people who live here after the recording ends.',
    install: ' Other workers and office staff walk the corridor while the installation goes on, so the crew’s work area is also their walking route.',
    touring: ' People on foot share this dock with moving vehicles and heavy rolling cases at the end of a long day, when everyone is tired.',
  };
  it('each of the eight site captions ends with one sentence about the people there', () => {
    assert.equal(ENVIRONMENTS.length, 8);
    for (const e of ENVIRONMENTS as AnyRec[]) {
      assert.ok(SITE_END[e.id], e.id);
      assert.ok(e.figure.caption.endsWith(SITE_END[e.id]), `${e.id}: ${e.figure.caption}`);
    }
  });
  it('a site sentence never names a control, a decision or the number of hazards (the final inspection shows the same caption unmarked)', () => {
    for (const s of Object.values(SITE_END)) assert.doesNotMatch(s, /\b(hold|stop work|emergency|correct|proceed|critical|\d+ hazards?)\b/i, s);
  });
  it('no caption uses a long dash as punctuation or a straight quote mark', () => {
    for (const c of [...(SAFETY_LESSONS as AnyRec[]).map((l) => l.figure.caption as string), ...(ENVIRONMENTS as AnyRec[]).map((e) => e.figure.caption as string)]) {
      assert.doesNotMatch(c, /[—–]|"|(?<=\w)'(?=\w)/, c);
    }
  });
});

describe('owner answers 2026-12-15 · SA · A3: the captions say what is drawn', () => {
  it('no Safety caption or key says "standing figure(s)", and no caption draws a technician who is not there', () => {
    for (const l of SAFETY_LESSONS as AnyRec[]) {
      assert.doesNotMatch(l.figure.caption, /standing figures?/, `Lesson ${l.num}`);
      for (const k of l.figure.key as string[]) assert.doesNotMatch(k, /\bfigures?\b/, `Lesson ${l.num} key`);
    }
    assert.doesNotMatch(lesson(9).figure.caption, /a technician standing/);
    assert.doesNotMatch(env('install').figure.caption, /technician|fit-out/);
  });
  it('Lesson 1: round marks labeled CREW, PERFORMER and PUBLIC, as the drawing labels them', () => {
    assert.ok(lesson(1).figure.caption.endsWith('People are shown as round marks labeled CREW, PERFORMER and PUBLIC, all well clear of each hazard.'));
    assert.ok((lesson(1).figure.key as string[]).includes('Crew, performer and public marks'));
    const words = (ROOM.LABELS as AnyRec[]).map((l) => l.text);
    for (const w of ['CREW', 'PERFORMER', 'PUBLIC']) assert.ok(words.includes(w), w);
  });
  it('Lesson 3: the listener is a labeled box, as drawn', () => {
    assert.ok(lesson(3).figure.caption.includes('to a listener shown as a box labeled LISTENER, with an in-ear pack and earphones drawn inside it.'));
    assert.ok((MONITOR.LABELS as AnyRec[]).some((l) => l.text === 'LISTENER'));
    assert.ok(MONITOR.LISTENER.w > 0 && MONITOR.LISTENER.h > 0);
  });
  it('Lesson 5: position marks beside the cart and hand truck, and the CREW LEAD mark', () => {
    assert.ok(lesson(5).figure.caption.endsWith('Crew are shown as round position marks beside a cart and a hand truck, with a mark labeled CREW LEAD near the riser.'));
    assert.equal(LOADIN.CREW.length, 2);
    assert.ok((LOADIN.LABELS as AnyRec[]).some((l) => l.text === 'CREW LEAD'));
  });
  it('Lesson 8: two crew marks in the pedestrian lane, one beside the ramp, and the operator in the lift truck (counted on the drawing)', () => {
    assert.ok(lesson(8).figure.caption.endsWith('Crew are shown as round position marks: two in the pedestrian lane and one beside the ramp. A mark labeled OPERATOR is in the lift truck.'));
    const crew = DOCK.CREW as { x: number; y: number }[];
    assert.equal(crew.length, 3);
    assert.equal(crew.filter((p) => inside(p, DOCK.PED_LANE)).length, 2, 'two in the pedestrian lane');
    const third = crew.find((p) => !inside(p, DOCK.PED_LANE))!;
    assert.ok(!inside(third, DOCK.RAMP) && !inside(third, DOCK.TRUCK_LANE), 'the third is on neither the ramp nor the lift-truck lane');
    assert.ok(third.x >= DOCK.RAMP.x && third.x <= DOCK.RAMP.x + DOCK.RAMP.w && third.y - (DOCK.RAMP.y + DOCK.RAMP.h) <= 20, 'it stands at the foot of the ramp');
    assert.ok(inside(DOCK.OPERATOR, DOCK.LIFT_TRUCK), 'the operator mark is in the lift truck');
    assert.ok((DOCK.LABELS as AnyRec[]).some((l) => l.text === 'OPERATOR'));
  });
  it('Lesson 9: a floor marker, not a person, below the overhead work', () => {
    assert.ok(lesson(9).figure.caption.includes('and a floor marker showing where a technician stands below overhead work.'));
    assert.ok((SCENES9.SCENES as AnyRec[]).some((s) => s.short === 'BELOW WORK'));
  });
  it('Install site: a platform with overhead work, as its key says', () => {
    assert.ok(env('install').figure.caption.startsWith('An office floor being fitted out, seen from above: corridor, meeting room, a platform with overhead work under way, the stock pile and the holding area.'));
    assert.ok((env('install').figure.key as string[]).includes('Platform with overhead work'));
  });
});

describe('owner answers 2026-12-15 · SA · C8, B3, B4', () => {
  it('C8: the Lesson 15 takeaway is true before any inspection', () => {
    assert.equal(lesson(15).takeaway, 'Addressing the hazards in this exercise is practice. Real workplaces require site-specific checks and qualified approvals.');
    assert.doesNotMatch(lesson(15).takeaway, /^You addressed/);
  });
  it('B4: the intro says what happens to a wrong critical decision at SUBMIT', () => {
    assert.ok(ASSESSMENT_INTRO.body.includes('If a critical decision is wrong when you submit, the attempt does not pass: the result explains why and points you to the lesson, and you can try again.'));
    assert.ok(!ASSESSMENT_INTRO.body.includes('the scenario stops'));
  });
  it('B3: the intro says every other hazard, not "80%" (owner wording, 2026-12-15)', () => {
    assert.ok(ASSESSMENT_INTRO.body.includes('find and address every critical hazard, handle every other hazard as well, and take no unsafe action on normal equipment.'));
    assert.doesNotMatch(ASSESSMENT_INTRO.body, /80\s?%|required items/);
  });
  it('B3: the words are true for every site and every final version (the unchanged 80% rule always works out to all of them)', () => {
    let n = 0;
    const check = (name: string, objects: AnyRec[]) => {
      const other = objects.filter((o) => o.hazard && !o.critical).length;
      assert.ok(other <= 4, `${name}: ${other} other hazards`);
      assert.equal(INSPECT.neededNonCritical(other), other, `${name}: needs ${INSPECT.neededNonCritical(other)} of ${other}`);
      n++;
    };
    for (const e of ENVIRONMENTS as AnyRec[]) check(e.id, INSPECT.inspectionObjects(e));
    for (const v of INSPECT_VARIANTS as AnyRec[]) check(v.id, INSPECT.inspectionObjects(env(v.env), v.objectIds));
    assert.equal(INSPECT.NON_CRITICAL_SHARE, 0.8, 'the rule itself was not changed');
    assert.ok(n >= 8 + 19, `${n} plans checked`);
  });
});
