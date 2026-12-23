/**
 * Pro Audio Safety Lab — pins for audit pass 2 (again, 2026-12-14), fixer FS-B
 * (Lessons 6 to 10, the Lesson 7 page, the card-lesson page's imports, screen
 * guide B, the Lesson 10 key). Findings: PASS2B_S2-B, PASS2B_X2, PASS2B_S2-D.
 *
 *   S2-B-001   Lesson 8: the words no longer call the lift-truck lane "shorter"
 *              (the drawing shows the pedestrian lane as the straight row);
 *   S2-B-002   Lesson 7: THRESHOLD and OUTSIDE alerts are headed ⚠ WARNING, so
 *              HOLD keeps one meaning on the page;
 *   S2-B-003   Lesson 6: the tour has its own STOP-WORK DECISION card;
 *   S2-B-004   Lesson 6, step 2: NOTICE says where the wall route is drawn;
 *   S2-B-005/6 a card step lights the stop-work banner only when its own card
 *              carries it (Lessons 6 and 8);
 *   S2-B-008   screen guides 9 and 10: a dangerous pick on any other card
 *              shows the same box;
 *   S2-B-009   Lesson 8: the runaway card names places the map names;
 *   S2-B-010   Lesson 7: the key calls the HOLD plate a plate;
 *   S2-B-011   Lesson 10: the ground-pin key swatch is the ring on the drawing;
 *   S2-B-014   Lesson 8: one vehicle, one name (truck);
 *   X2-005     Lessons 9 and 10, guide B: curly quotes on learner lines;
 *   X2-008     Lesson 6's BEFORE / AFTER step: the rule and the wiring it needs;
 *   X2-011     the card-lesson page imports only what it uses;
 *   S2-D-013   page 17: "Ticks are never saved and never count toward the lab."
 *
 * Not pinned (ruled HOLD): S2-B-012, S2-B-013, X2-013.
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
type AnyRec = Record<string, any>;
const { SAFETY_LESSONS } = await import(`${S}data/index.ts`);
const { SAFETY_WALKS } = await import(`${S}pages/safetyGuides.ts`);
const { TOUR_TITLES_SA } = await import(`${S}pages/safetyCardWalkA.ts`);
const { SAFETY_SCREEN_GUIDES_B } = await import(`${S}safetyScreenGuidesB.ts`);
const DOCK = await import(`${S}art/dockRoute/geometry.ts`);
const ITEMS = await import(`${S}art/b_items/geometry.ts`);
const { WALK_BUDGET } = await import('../src/features/lab/walkthrough/types.ts');

const lesson = (n: number): AnyRec => SAFETY_LESSONS.find((l: AnyRec) => l.num === n);
const L = (n: number) => read(`${SP}data/lesson${String(n).padStart(2, '0')}.ts`);
const card = (n: number, id: string): AnyRec => lesson(n).interaction.cards.find((c: AnyRec) => c.id === id);
const anchorsOf = (x: AnyRec): string[] => [x.anchor].flat();
/** Every string a lesson holds, at any depth. */
const stringsOf = (v: unknown): string[] =>
  typeof v === 'string' ? [v] : Array.isArray(v) ? v.flatMap(stringsOf) : v && typeof v === 'object' ? Object.values(v).flatMap(stringsOf) : [];
const inside = (p: { x: number; y: number }, b: { x: number; y: number; w: number; h: number }) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;

describe('Lesson 8: the words agree with the route map', () => {
  it('S2-B-001: no line calls the lift-truck lane shorter, or the pedestrian lane longer', () => {
    const c = card(8, 's08_card_lanes');
    assert.deepEqual(c.details, [
      'The dock has a marked pedestrian lane and, beside it, an active lane where a lift truck is moving pallets.',
      'The lift-truck lane is wider and has no crew standing in it, so it looks like the faster way across the dock.',
    ]);
    assert.equal(c.choices.find((x: AnyRec) => x.id === 'a_short').text, 'Take the lift-truck lane; it is wider, and the operator will see you clearly from the seat'); // B1 2026-12-23. T4 2026-12-15: no final full stop on a choice
    const step = lesson(8).walkthrough.find((s: AnyRec) => s.id === 'choose_lane');
    assert.equal(step.notice, 'The answer takes the pedestrian lane and waits for the lift-truck operator’s clear signal before stepping into any part of the truck’s area.');
    assert.ok(step.notice.length <= WALK_BUDGET.notice);
    const src = L(8);
    for (const old of ['is the shorter route to the ramp', 'it is shorter and the operator', 'the longer route']) assert.ok(!src.includes(old), old);
    assert.ok(!/\b(shorter|longer)\b/.test(stringsOf(lesson(8)).join('\n')), 'no lane is called shorter or longer anywhere in the lesson');
  });
  it('S2-B-001: the two new facts are on the drawing (wider lane; the crew stand in the pedestrian lane)', () => {
    assert.ok(DOCK.TRUCK_LANE.h > DOCK.PED_LANE.h);
    assert.equal(DOCK.CREW.filter((p: AnyRec) => inside(p, DOCK.PED_LANE)).length, 2);
    assert.equal(DOCK.CREW.filter((p: AnyRec) => inside(p, DOCK.TRUCK_LANE)).length, 0);
    // the pedestrian lane and the ramp are one straight row; the lift-truck lane lies below it
    assert.equal(DOCK.PED_LANE.y, DOCK.RAMP.y);
    assert.equal(DOCK.PED_LANE.x + DOCK.PED_LANE.w, DOCK.RAMP.x);
    assert.ok(DOCK.TRUCK_LANE.y >= DOCK.PED_LANE.y + DOCK.PED_LANE.h);
  });
  it('S2-B-009: the runaway card names the ramp and the DOWNHILL PATH, the map’s own words', () => {
    assert.deepEqual(card(8, 's08_card_runaway').details, ['A heavy case breaks free on the ramp and rolls back down toward the dock, along the DOWNHILL PATH.']);
    const src = L(8);
    assert.ok(!src.includes('dock slope'));
    assert.ok(!src.includes('street end'));
    const labels: string[] = DOCK.LABELS.map((l: AnyRec) => l.text);
    assert.ok(labels.includes('DOWNHILL PATH'));
    assert.ok(labels.includes('RAMP · UP'));
    assert.ok(!labels.some((t) => /STREET|SLOPE/.test(t)));
    // the marked path starts at the foot of the ramp and runs back along the dock
    assert.equal(DOCK.DOWNHILL.x0, DOCK.RAMP.x);
    assert.ok(DOCK.DOWNHILL.x1 < DOCK.DOWNHILL.x0 && DOCK.DOWNHILL.x1 >= DOCK.DOCK.x);
  });
  it('S2-B-014: the vehicle is a truck on the card, as on the map and in the key', () => {
    const c = card(8, 's08_card_dock_ready');
    assert.equal(c.title, 'Dock edge and truck');
    assert.equal(
      c.details[0],
      'The truck has just backed up to the dock. No one has said whether the dock plate (the metal plate that bridges the gap between the dock and the truck) is in place or the truck is secured against moving.',
    );
    assert.equal(c.choices.find((x: AnyRec) => x.id === 'a_roll_in').why, 'A gap, a loose plate or a truck that creeps forward can drop a case and a person off the dock edge.');
    assert.equal(c.choices.find((x: AnyRec) => x.id === 'b_confirm').text, 'Wait until the responsible person confirms the dock is ready and the truck secured'); // T4 2026-12-15
    assert.ok(!/trailer/i.test(stringsOf(c).join('\n')), 'the card');
    assert.ok(!L(8).includes('Dock edge and trailer'));
    const labels: string[] = DOCK.LABELS.map((l: AnyRec) => l.text);
    assert.ok(labels.includes('TRUCK') && !labels.some((t) => /TRAILER/.test(t)));
    assert.ok(lesson(8).figure.key.some((k: string) => /truck/i.test(k)) && !lesson(8).figure.key.some((k: string) => /trailer/i.test(k)));
  });
});

describe('Lessons 6 and 8: the stop-work banner is lit only with its own card', () => {
  for (const n of [6, 8]) {
    it(`S2-B-005 / S2-B-006: Lesson ${n}`, () => {
      const alert = `sa.0${n}.alert`;
      // the page puts the banner anchor on the FIRST stop-work card only
      const first = lesson(n).interaction.cards.find((c: AnyRec) => c.critical);
      for (const s of lesson(n).walkthrough as AnyRec[]) {
        if (anchorsOf(s).includes(alert)) assert.equal(s.target.control, first.id, `${s.id} lights the banner of another card`);
      }
    });
  }
  it('the two steps named by the findings light their card alone', () => {
    assert.equal(lesson(6).walkthrough.find((s: AnyRec) => s.id === 'guard_panel').anchor, 'sa.06.card_panel');
    assert.equal(lesson(8).walkthrough.find((s: AnyRec) => s.id === 'runaway').anchor, 'sa.08.card_runaway');
  });
  it('the page still anchors the banner on the first stop-work card only (what the rule above rests on)', () => {
    const P = code(`${SP}pages/SafetyCardLessonPage.tsx`);
    assert.match(P, /const firstCritical = cards\.find\(\(c\) => c\.critical\)\?\.id;/);
    assert.match(P, /stop: id === firstCritical \? layout\.firstStop : undefined,/);
  });
});

describe('Lesson 6: the guide', () => {
  it('S2-B-003: the tour has a STOP-WORK DECISION card of its own; BEFORE AND AFTER lights only its keys', () => {
    const tour = lesson(6).tour as AnyRec[];
    assert.deepEqual(tour.map((t) => t.id), ['t_plan', 't_key', 't_cards', 't_conflicts', 't_views', 't_alert', 't_checks']);
    assert.equal(tour.find((t) => t.id === 't_views').anchor, 'sa.06.before_after');
    const a = tour.find((t) => t.id === 't_alert');
    assert.equal(a.anchor, 'sa.06.alert');
    assert.equal(a.says, 'A card marked STOP-WORK DECISION is one where a wrong answer would leave people with a blocked exit or an open hole in the floor.');
    assert.ok(a.says.length <= WALK_BUDGET.tourLine);
    assert.equal(TOUR_TITLES_SA[6].t_alert, 'STOP-WORK DECISION');
    const shown = SAFETY_WALKS[6].tour.find((t: AnyRec) => t.id === 'sa.06.t_alert');
    assert.deepEqual({ anchor: shown.anchor, title: shown.title, line: shown.line }, { anchor: 'sa.06.alert', title: 'STOP-WORK DECISION', line: a.says });
    // every part the lesson says it introduces is still lit by a tour card
    const lit = new Set(tour.flatMap(anchorsOf));
    for (const part of lesson(6).introduces as string[]) assert.ok(lit.has(`sa.06.${part}`), part);
    // the two stop-work cards of this lesson are the blocked exit and the open panel
    assert.deepEqual(lesson(6).interaction.cards.filter((c: AnyRec) => c.critical).map((c: AnyRec) => c.id), ['s06_card_exit', 's06_card_panel']);
  });
  it('S2-B-004: step 2 says where the wall route is drawn, in the drawing’s own words', () => {
    const s = lesson(6).walkthrough.find((x: AnyRec) => x.id === 'reroute_aisle');
    assert.equal(s.notice, 'The wall route takes the cable out of the aisle, and it does not cross any door. The AFTER view draws it: CABLE UNDER THE STAGE LIP.');
    assert.ok(s.notice.length <= WALK_BUDGET.notice);
    assert.ok(!L(6).includes("notice: 'The wall route takes the cable out of the aisle, and it does not cross any door.',"));
    // that label belongs to the AFTER view of the plan
    assert.match(code(`${SP}art/venuePlan/geometry.ts`), /text: 'CABLE UNDER THE STAGE LIP'/);
  });
  it('X2-008: the BEFORE / AFTER step finishes on after, before, after, and the page reports each tap', () => {
    assert.deepEqual(SAFETY_WALKS[6].steps.at(-1).done, { seq: [{ param: 'view', eq: 'after' }, { param: 'view', eq: 'before' }, { param: 'view', eq: 'after' }] });
    const P = code(`${SP}pages/SafetyCardLessonPage.tsx`);
    assert.match(P, /const \[reported, setReported\] = useState<Record<string, string>>\(\{\}\);/);
    assert.match(P, /picks, \.\.\.reported \}\)/);
    assert.match(P, /onView=\{\(v\) => report\('view', v\)\}/);
    assert.match(code(`${SP}art/venuePlan/scene.tsx`), /setView\(v\);\s*onView\?\.\(v\);/);
  });
});

describe('Lesson 7: HOLD has one meaning', () => {
  it('S2-B-002, turned by owner answer C2 (2026-12-15): THRESHOLD and OUTSIDE alerts are headed ⚠ HOLD, as STATUS now reads there; only the unsafe response is ⚠ STOP', () => {
    // Pass 2 headed these two ⚠ WARNING because STATUS did not read HOLD at THRESHOLD or OUTSIDE. The owner
    // answered that STATUS reads HOLD there, so the head, the readout and the plate say the one word again.
    const P = code(`${SP}pages/SafetyLesson07Page.tsx`);
    assert.ok(P.includes("headOf={(st) => (st.id === 'response_unsafe' ? '⚠ STOP' : '⚠ HOLD')}"));
    assert.ok(!P.includes('⚠ WARNING'));
    // both states exist and carry an alert, so the head is shown for them
    const states = lesson(7).interaction.states as AnyRec[];
    for (const id of ['threshold', 'outside']) assert.ok(states.find((s) => s.id === id).alert, id);
  });
  it('S2-B-010: the key names the HOLD plate as the guide does; "banner" is the model banner only', () => {
    const key: string[] = lesson(7).figure.key;
    assert.ok(key.includes('HOLD plate (top right)'));
    assert.ok(!L(7).includes('HOLD banner'));
    assert.deepEqual(key.filter((k) => /banner/i.test(k)), ['Model banner: idealized and conceptual, not an equipment calculator']);
  });
});

describe('Lesson 10: the key', () => {
  it('S2-B-011: the ground-pin swatch is the orange ring drawn round the broken stub', () => {
    const i = (lesson(10).figure.key as string[]).indexOf('Ground pin (present or missing)');
    assert.equal(i, 4);
    assert.deepEqual(ITEMS.KEY_SWATCHES[i], { kind: 'dots', color: '#ff9a3c' });
    assert.equal(ITEMS.KEY_SWATCHES.length, lesson(10).figure.key.length);
    // the same orange as the words PIN GONE and the ring on item 2
    assert.equal(ITEMS.LABELS.find((l: AnyRec) => l.text === 'PIN GONE').color, '#ff9a3c');
    assert.match(code(`${SP}art/b_items/scene.tsx`), /const ORANGE = '#ff9a3c';/);
    assert.ok(!code(`${SP}art/b_items/geometry.ts`).includes("text: 'PIN'"));
  });
});

describe('Screen guide B', () => {
  const G = SAFETY_SCREEN_GUIDES_B as AnyRec;
  const SAME = 'A dangerous pick on any other card shows the same box.';
  it('S2-B-008: Lessons 9 and 10 say a dangerous pick on any other card shows the same box', () => {
    assert.ok(G.s09_heights_rigging.control.includes(`Pick an answer to see why it is right or wrong. A STOP-WORK DECISION card explains a wrong pick in a red STOP WORK box. ${SAME}`));
    assert.ok(G.s10_electrical_fire.changes.includes(`A STOP-WORK DECISION card explains a wrong pick in a red STOP WORK box: never just a red mark. ${SAME}`));
    // the rule it describes: a dangerous pick fails as stop-work on any card
    assert.ok(lesson(9).interaction.cards.some((c: AnyRec) => !c.critical && c.choices.some((x: AnyRec) => x.dangerous)));
    assert.ok(lesson(10).interaction.cards.some((c: AnyRec) => !c.critical && c.choices.some((x: AnyRec) => x.dangerous)));
  });
  it('S2-D-013: page 17 says ticks never count; it no longer says nothing counts', () => {
    assert.deepEqual(G.ref_checklist.control, ['Tap an item to check or uncheck it for practice. CLEAR MY CHECKS removes every check mark. Check marks are never saved and never count toward the lab.']);
    assert.ok(!read(`${SP}safetyScreenGuidesB.ts`).includes('Nothing is saved and nothing counts toward the lab.'));
  });
  it('X2-005: the quoted card title uses curly quotes', () => {
    assert.ok(G.s13_communication.tryThis.includes('Open “Coworker: ‘Ready to power the amps?’” and follow the CLOSED LOOP on the drawing as you pick.'));
    assert.ok(!/["']/.test(stringsOf(G).join('\n')), 'no straight quote on any line of screen guide B');
  });
});

describe('X2-005: Lessons 9 and 10 print curly quotes', () => {
  for (const n of [9, 10]) {
    it(`Lesson ${n}: no straight ' or " in any learner string, and none escaped in the source`, () => {
      const bad = stringsOf(lesson(n)).filter((s) => /["']/.test(s));
      assert.deepEqual(bad, []);
      assert.ok(!code(`${SP}data/lesson${String(n).padStart(2, '0')}.ts`).includes("\\'"));
    });
  }
  it('the lines changed, old against new', () => {
    const pairs: [number, string, string][] = [
      [9, 'follow the site’s rules.', "follow the site\\'s rules."],
      [9, 'never “used carefully just this once”.', 'never "used carefully just this once".'],
      [9, '“Fine all week” is not an inspection.', '"Fine all week" is not an inspection.'],
      [9, '“It has not fallen yet” is not a check.', '"It has not fallen yet" is not a check.'],
      [9, 'the rigger “probably checked it”.', 'the rigger "probably checked it".'],
      [9, '“Probably checked” is not verified approval.', '"Probably checked" is not verified approval.'],
      [10, 'routine use within the maker’s guidance, no use and notify', "routine use within the maker\\'s guidance"],
      [10, 'threaten people’s lives.', "threaten people\\'s lives."],
      [10, 'Never remove or work around another person’s lock or tag.', "another person\\'s lock or tag"],
      [10, 'never use it “just for today”.', 'never use it "just for today".'],
    ];
    for (const [n, now, old] of pairs) {
      assert.ok(L(n).includes(now), now);
      assert.ok(!L(n).includes(old), old);
    }
  });
});

describe('X2-011: the card-lesson page imports only what it uses', () => {
  it('TOUR_TITLES_SA and safetyCardWalk are gone from the page', () => {
    const P = code(`${SP}pages/SafetyCardLessonPage.tsx`);
    assert.ok(!/\bTOUR_TITLES_SA\b/.test(P));
    assert.ok(!/\bsafetyCardWalk\b/.test(P));
    // every name still imported from safetyCardWalkA is used below the import
    const m = P.match(/import \{([^}]*)\} from '\.\/safetyCardWalkA';/);
    assert.ok(m);
    const body = P.replace(m![0], '');
    for (const raw of m![1].split(',').map((x) => x.trim()).filter(Boolean)) {
      const name = raw.replace(/^type /, '');
      assert.ok(new RegExp(`\\b${name}\\b`).test(body), `${name} is imported but not used`);
    }
  });
});
