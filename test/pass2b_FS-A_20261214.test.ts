/**
 * Pro Audio Safety Lab — pins for audit pass 2 (again) of 2026-12-14, fixer
 * FS-A (Lessons 1–5 data, the Lesson 2 page, the guide finish layer, the
 * Lesson 3 drawing, the screen guides of Lessons 1–8). Findings: PASS2B_S2-A,
 * PASS2B_S2-B (row 007).
 *
 *   S2-A-001   Lesson 2: a day over 100% always shows the red WARNING (a quiet
 *              break added to the example day keeps it; a day of the learner's
 *              own gets it too); a warning is never doubled;
 *   S2-A-002   Lessons 1, 4, 5: a guide step lights the STOP-WORK banner only
 *              on the card that carries it (the first critical card);
 *   S2-A-003   Lesson 3: after the test-signal card the LISTENER tag reads
 *              WEARING, as the next card ("Bringing the mix up") says;
 *   S2-A-004   Lesson 3, step 2 lights the status tags its NOTICE names;
 *   S2-A-006   Lesson 4: "One flush cutter in the kit…";
 *   S2-A-007   Lesson 5 help: the ramp runs DOWN from the truck;
 *   S2-A-008   Lesson 4: "One choice on each card fits" (true of the cards);
 *   S2-A-009   Lesson 2, steps 2 and 6 light the readout strip they name;
 *   S2-B-007   Lesson 9 opening: three scenes and the task card.
 *
 * Not pinned (ruled HOLD): S2-A-005, S2-A-010.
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
const { SAFETY_WALKS } = await import(`${S}pages/safetyGuides.ts`);
const { SAFETY_LESSONS } = await import(`${S}data/index.ts`);
const { SAFETY_LESSON_02 } = await import(`${S}data/lesson02.ts`);
const { SAFETY_LESSON_07 } = await import(`${S}data/lesson07.ts`);
const { dailyDose, fmtPct, lesson02StateId, LESSON02_STATE_IDS } = await import(`${S}engine/exposure.ts`);
const PLAN = await import(`${S}art/c_exposure/model.ts`);
const G3 = await import(`${S}art/monitorPath/geometry.ts`);
const { SAFETY_SCREEN_GUIDES_A } = await import(`${S}safetyScreenGuidesA.ts`);

type AnyRec = Record<string, any>;
type State = { id: string; label: string; caption: string; alert?: string };
const lesson = (n: number): AnyRec => (Object.values(SAFETY_LESSONS) as AnyRec[]).find((l) => l.num === n)!;
const step = (n: number, id: string): AnyRec => SAFETY_WALKS[n].steps.find((s: AnyRec) => s.id.endsWith(`.${id}`));
const anchorsOf = (s: AnyRec): string[] => [s.anchor].flat();

const PAGE2 = read(`${SP}pages/SafetyLesson02Page.tsx`);
const PARTS = read(`${SP}pages/groupCParts.tsx`);

/* ── S2-A-001 · the page's own lines, run on real days ───────────────────── */

const FROM = '  const named: SimState[] = stateId && STATE[stateId] ? [STATE[stateId]] : [];\n';
const TO = '      : named;\n';
/** The page's `shown` lines, cut from the source and run as they stand (only
 *  the type annotation is taken off). Remove the fix and this has nothing to cut. */
function shownOf(plan: AnyRec): State[] {
  const a = PAGE2.indexOf(FROM);
  const b = PAGE2.indexOf(TO, a);
  assert.ok(a > 0 && b > a, 'the page builds `shown` from `named` plus the over-100% warning');
  const js = PAGE2.slice(a, b + TO.length).replace(/: SimState\[\]/g, '');
  const STATE = Object.fromEntries((SAFETY_LESSON_02.interaction.states as State[]).map((s) => [s.id, s]));
  const segs = PLAN.toSegments(plan);
  const run = new Function('stateId', 'STATE', 'dose', 'dayLine', 'fmtPct', `${js}\nreturn shown;`);
  return run(lesson02StateId(segs), STATE, dailyDose(segs), () => 'THE DAY LINE', fmtPct);
}
const exampleDay = () => PLAN.addPreset(PLAN.addPreset(PLAN.START, 'soundcheck'), 'show');
const OVER = (pct: string) => `Recommended daily dose exceeded (${pct}). Lower the level, shorten the time, or both.`;

describe('S2-A-001 · Lesson 2: over 100% always shows the warning', () => {
  it('the example day warns once, in its own words', () => {
    const shown = shownOf(exampleDay());
    assert.deepEqual(shown.map((s) => s.id), ['example_day']);
    assert.match(shown[0].alert!, /^Recommended daily dose exceeded \(125%\)\./);
  });

  it('example day + QUIET BREAK keeps the warning', () => {
    const plan = PLAN.toggleBreak(exampleDay());
    const segs = PLAN.toSegments(plan);
    assert.equal(lesson02StateId(segs), 'quiet_break');
    assert.equal(dailyDose(segs).totalPct, 125);
    const shown = shownOf(plan);
    assert.deepEqual(shown.map((s) => s.id), ['quiet_break', 'over_100']);
    assert.equal(shown[0].alert, undefined, 'the break state has no warning of its own');
    assert.equal(shown[1].label, 'Over the recommended daily dose');
    assert.equal(shown[1].alert, OVER('125%'));
    assert.equal(shown[1].caption, '', 'the break’s caption already describes the day');
  });

  it('85 dBA for 9 h shows the warning', () => {
    const shown = shownOf(PLAN.setHours(PLAN.START, 9));
    assert.deepEqual(shown.map((s) => s.id), ['over_100']);
    assert.equal(shown[0].alert, OVER('112.5%'));
    assert.equal(shown[0].caption, 'THE DAY LINE', 'a day of the learner’s own keeps its day line');
  });

  it('100 dBA for 2 h shows the warning', () => {
    const shown = shownOf(PLAN.setHours(PLAN.setLevel(PLAN.START, 100), 2));
    assert.deepEqual(shown.map((s) => s.id), ['over_100']);
    assert.equal(shown[0].alert, OVER('800%'));
  });

  it('a day at or under 100% gets no over-100% warning', () => {
    assert.deepEqual(shownOf(PLAN.START), []); // 85 dBA for 2 h: 25%
    assert.deepEqual(shownOf(PLAN.setHours(PLAN.setLevel(PLAN.START, 88), 4)), []); // exactly 100%, not a named day
    assert.deepEqual(shownOf(PLAN.toggleBreak(PLAN.START)).map((s) => s.id), ['quiet_break']);
  });

  it('a named day that already warns is never warned twice; a partial total under 100% keeps its own box alone', () => {
    const twoHundred = shownOf(PLAN.setHours(PLAN.setLevel(PLAN.START, 94), 2));
    assert.deepEqual(twoHundred.map((s) => s.id), ['seg_94_2h']);
    // 85 dBA for 2 h measured (25%) + an unmeasured segment.
    const partial = shownOf(PLAN.setMeasured(PLAN.addPreset(PLAN.START, 'show'), false));
    assert.deepEqual(partial.map((s) => s.id), ['partial']);
    assert.ok(partial[0].alert);
  });

  it('checker C2B-01: a PARTIAL day whose measured segments are already over 100% warns too', () => {
    // 85 dBA for 9 h measured (112.5%) + an unmeasured segment: the worse day
    // must not get the weaker message.
    const plan = PLAN.setMeasured(PLAN.setHours(PLAN.setLevel(PLAN.addPreset(PLAN.setHours(PLAN.START, 9), 'show'), 97), 1), false);
    const dose = dailyDose(PLAN.toSegments(plan));
    assert.equal(dose.partial, true);
    assert.equal(dose.totalPct, 112.5);
    const shown = shownOf(plan);
    assert.deepEqual(shown.map((s) => s.id), ['partial', 'over_100']);
    assert.equal(shown[0].alert, 'Total is PARTIAL. Unknown exposure cannot be counted as zero.');
    assert.equal(shown[1].alert, 'The measured segments alone exceed the recommended daily dose (112.5%). Lower the level, shorten the time, or both.');
    assert.equal(shown[1].caption, '', 'the partial box’s caption already describes the day');
  });

  it('checker C2B-03: a day a hair over 100% never prints “exceeded (100%)”', () => {
    // 84 dBA for 10 h + 81 dBA for 10 min = 100.04%.
    const plan = PLAN.setHours(PLAN.setLevel(PLAN.addPreset(PLAN.setHours(PLAN.setLevel(PLAN.START, 84), 10), 'show'), 81), 1 / 6);
    const pct = dailyDose(PLAN.toSegments(plan)).totalPct;
    assert.ok(pct > 100 && pct < 100.05, String(pct));
    assert.equal(fmtPct(pct), '100%');
    const shown = shownOf(plan);
    assert.deepEqual(shown.map((s) => s.id), ['over_100']);
    assert.equal(shown[0].alert, 'Recommended daily dose exceeded (just over 100%). Lower the level, shorten the time, or both.');
  });

  it('the new box is a WARNING, and its id is not one of the lesson’s states', () => {
    assert.ok(!LESSON02_STATE_IDS.includes('over_100'));
    assert.ok(!(SAFETY_LESSON_02.interaction.states as State[]).some((s) => s.id === 'over_100'));
    assert.ok(PAGE2.includes("<NowBoxC shown={shown} fallback={dayLine(dose)} headOf={(s) => (s.id === 'partial' ? '⚠ PARTIAL TOTAL' : '⚠ WARNING')} />"));
    assert.ok(!PAGE2.includes('const shown: SimState[] = stateId && STATE[stateId] ? [STATE[stateId]] : [];'));
    assert.ok(PAGE2.includes('  const overPct = dose.ok && dose.totalPct > 100 && (dose.partial || !named.some((s) => s.alert)) ? dose.totalPct : null;\n'));
  });

  it('the box prints no empty caption line, and no state of Lessons 2 or 7 has an empty caption', () => {
    assert.ok(PARTS.includes('          {s.caption ? <Text style={partStyles.nowText}>{s.caption}</Text> : null}\n'));
    assert.ok(!PARTS.includes('          <Text style={partStyles.nowText}>{s.caption}</Text>\n'));
    for (const L of [SAFETY_LESSON_02, SAFETY_LESSON_07]) {
      for (const s of L.interaction.states as State[]) assert.ok(s.caption.trim().length > 0, s.id);
    }
  });
});

/* ── S2-A-002 · the STOP-WORK banner is lit only where it is drawn ───────── */

describe('S2-A-002 · Lessons 1, 4, 5: the banner anchor only on the first critical card', () => {
  it('the three later-card steps light their own card and nothing else', () => {
    assert.deepEqual(anchorsOf(step(1, 'decide_overhead')), ['sa.01.card_overhead']);
    assert.deepEqual(anchorsOf(step(4, 'decide_dust')), ['sa.04.card_dust']);
    assert.deepEqual(anchorsOf(step(5, 'refuse_solo')), ['sa.05.card_alone']);
  });

  it('every step that lights sa.NN.alert is on the lesson’s first critical card', () => {
    for (const n of [1, 3, 4, 5]) {
      const first = (lesson(n).interaction.cards as AnyRec[]).find((c) => c.critical);
      assert.ok(first, `Lesson ${n} has a critical card`);
      const cardAnchor = `sa.0${n}.${first.id.replace(/^s0\d_/, '')}`;
      const lit = (SAFETY_WALKS[n].steps as AnyRec[]).filter((s) => anchorsOf(s).includes(`sa.0${n}.alert`));
      assert.equal(lit.length, 1, `Lesson ${n}: one step lights the banner`);
      assert.ok(anchorsOf(lit[0]).includes(cardAnchor), `Lesson ${n}: ${lit[0].id} is on ${cardAnchor}`);
    }
  });
});

/* ── S2-A-003 / S2-A-004 · Lesson 3: the tags and the cards agree ────────── */

describe('S2-A-003 / S2-A-004 · Lesson 3: the LISTENER tag follows the cards', () => {
  // owner answer B8 (2026-12-15): each tag follows its own card. `at(n)` is the guide's order: the first n
  // of the four cards answered right. The any-order table is pinned in test/answers1215_SC_20261215.test.ts.
  const at = (n: number) => G3.monitorStatus({ start: n >= 1, verify: n >= 2, test: n >= 3, bringUp: n >= 4 });
  const listener = (stage: number) => at(stage).tags.listener;

  it('as found: wearing (a fault); set-up: earpieces out; after the test-signal card: wearing; listening: wearing', () => {
    assert.deepEqual(listener(0), { text: 'WEARING', ok: false });
    assert.deepEqual(listener(1), { text: 'NOT WEARING', ok: true });
    assert.deepEqual(listener(2), { text: 'NOT WEARING', ok: true });
    assert.deepEqual(listener(3), { text: 'WEARING', ok: true });
    assert.deepEqual(listener(4), { text: 'WEARING', ok: true });
  });

  it('at stage 3 the drawing shows every word of the card “Bringing the mix up”', () => {
    const st = at(3);
    assert.equal(st.head, 'STATUS · SETTING UP');
    assert.equal(st.tags.path.text, 'MUTED');
    assert.equal(st.meterWord, 'LOW');
    const card = (lesson(3).interaction.cards as AnyRec[]).find((c) => c.id === 's03_card_bring_up');
    assert.equal(G3.STAGE_CARDS[3], card.id);
    assert.equal(card.details[0], `Status: routing ${st.tags.routing.text}, limiter ${st.tags.limiter.text}, performer ${st.tags.performer.text}, path ${st.tags.path.text}, output ${st.meterWord}.`);
    assert.equal(card.details[1], 'The vocalist is wearing the earpieces with a good fit and is ready.');
    assert.equal(st.tags.listener.text, 'WEARING');
  });

  it('the guide’s NOTICE lines for stages 1 and 2 still read NOT WEARING, as drawn', () => {
    assert.match(step(3, 'set_start').notice, /the LISTENER tag reads NOT WEARING/);
    assert.match(step(3, 'verify_signal').notice, /The LISTENER tag reads NOT WEARING/);
    assert.equal(at(1).tags.listener.text, 'NOT WEARING');
    assert.equal(at(2).tags.listener.text, 'NOT WEARING');
  });

  it('the help text no longer says the earpieces stay out for all of SETTING UP', () => {
    const changes: string[] = SAFETY_SCREEN_GUIDES_A.s03_monitors_audience.changes;
    // B8 (2026-12-15): the line now names the cards that put the earpieces back in
    assert.ok(changes.some((l) => l === 'With all three right, in any order, LISTENER reads WEARING again and LIMITER reads CONFIGURED. Get “Bringing the mix up” right too, and STATUS goes from SETTING UP to LISTENING.'));
    assert.ok(!changes.join(' ').includes('earpieces out until the checks are done'));
    assert.ok(!changes.join(' ').includes('(muted, turned down, earpieces out)'));
  });

  it('S2-A-004: step 2 lights the card and the status tags (not the meter, which does not change)', () => {
    assert.deepEqual(anchorsOf(step(3, 'verify_signal')), ['sa.03.card_verify', 'sa.03.status']);
    assert.equal(at(1).meterWord, at(2).meterWord);
    assert.ok(G3.ZONES.some((z: AnyRec) => z.anchor === 'sa.03.status'));
  });
});

/* ── S2-A-006 / 007 / 008 · three learner lines ──────────────────────────── */

describe('S2-A-006 / S2-A-007 / S2-A-008 · learner lines', () => {
  const L4 = read(`${SP}data/lesson04.ts`);
  const GA = read(`${SP}safetyScreenGuidesA.ts`);

  it('S2-A-006: one flush cutter is cracked, not “the only” one', () => {
    const card = (lesson(4).interaction.cards as AnyRec[]).find((c) => c.id === 's04_card_defective');
    assert.deepEqual(card.details, ['One flush cutter in the kit has a cracked handle that pinches when squeezed.']);
    assert.ok(!L4.includes('The only flush cutter'));
  });

  it('S2-A-007: the load-in map runs down the ramp', () => {
    assert.ok(GA.includes('a load-in map from the TRUCK down the RAMP, over the THRESHOLD'));
    assert.ok(!GA.includes('up the RAMP'));
    assert.ok(read(`${SP}data/lesson05.ts`).includes('a short ramp down to the stage door'));
  });

  it('S2-A-008: “One choice on each card fits”, and that is true of every Lesson 4 card', () => {
    assert.ok(lesson(4).interaction.intro.includes('One choice on each card fits. In the others, protection is missing, wrong or damaged, or PPE is used instead of a control.'));
    assert.ok(GA.includes('One choice on each card fits; the wrong ones leave protection out, use the wrong kind, use damaged gear, or use PPE (protective equipment) in place of a control.'));
    assert.ok(!L4.includes('More than one combination can be right'));
    assert.ok(!GA.includes('More than one mix can be right'));
    for (const c of lesson(4).interaction.cards as AnyRec[]) {
      assert.equal(typeof c.correctId, 'string', c.id);
      assert.equal((c.choices as AnyRec[]).filter((x) => x.id === c.correctId).length, 1, c.id);
    }
  });
});

/* ── S2-A-009 / S2-B-007 · the guide finish layer ────────────────────────── */

describe('S2-A-009 / S2-B-007 · guide finish layer', () => {
  it('S2-A-009: Lesson 2 steps 2 and 6 light the readout strip their NOTICE reads from', () => {
    const two = step(2, 'raise_to_88');
    const six = step(2, 'mark_unmeasured');
    assert.deepEqual(anchorsOf(two), ['lane:duration', 'lane:level', 'sa.02.meter', 'readouts']);
    assert.deepEqual(anchorsOf(six), ['key:segments', 'key:measured', 'sa.02.meter', 'readouts']);
    assert.match(two.notice, /ALLOWED reads/);
    assert.match(six.notice, /SELECTED reads UNKNOWN/);
  });

  it('S2-B-007: Lesson 9 opens three scenes and the task card', () => {
    assert.equal(SAFETY_WALKS[9].walkIntro.next, 'You’ll open three scenes and the task card, and read what lets the work go ahead or makes it stop.');
    assert.ok(!read(`${SP}pages/safetyGuides.ts`).includes('four scenes'));
    const steps = SAFETY_WALKS[9].steps as AnyRec[];
    assert.equal(steps.filter((s) => anchorsOf(s).includes('sa.09.scenes')).length, 3);
    assert.deepEqual(anchorsOf(steps[3]), ['sa.09.cards']);
    assert.equal(steps[3].doneLine, 'You opened the task card.');
  });
});
