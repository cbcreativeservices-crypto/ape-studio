/**
 * Grounding & Electrical Fundamentals Lab — pins for audit pass 2 run again on
 * Fable (night of 2026-12-14), fixer FG-A: Lessons 2 to 4. Findings:
 * PASS2B_G2-A, PASS2B_X2.
 *
 *   G2-A-001   Lesson 3, guide step 2: the card names the whole layout it
 *              waits for ("Leave the other four cards on Circuit A.");
 *   G2-A-003   Lesson 3: a layout with no named state that EXCEEDS a rating
 *              carries the lesson's own warning (it showed a plain line);
 *   G2-A-006   Lesson 4, PE MISSING: the well's box is headed STOP WORK, so
 *              the alert under it does not open with "STOP WORK." again;
 *   G2-A-007   (a) (b) (c) no long dash as sentence punctuation in three
 *              learner sentences of Lessons 2 and 3;
 *   G2-A-008   Lesson 4: the dashed outline of a chassis that may be live
 *              wears the ink of the words under it (orange / red);
 *   G2-A-009   Lesson 4, guide step 3: "stay live", the page's own word;
 *   X2-002     Lesson 2, guide: a wrong pick on a STOP-WORK DECISION card
 *              "shows in a red STOP WORK box" (it is not "explained in full").
 *
 * Not pinned (ruled HOLD): G2-A-002, G2-A-007 (d) (lesson01.ts, owner pilot).
 * (wording updated 2026-12-24, text audit)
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

const G = '../src/screens/lab/grounding/';
const GP = 'src/screens/lab/grounding/';
const { LESSON_02 } = await import(`${G}data/lesson02.ts`);
const { LESSON_03 } = await import(`${G}data/lesson03.ts`);
const { LESSON_04 } = await import(`${G}data/lesson04.ts`);
const { evaluateLesson03, lesson03StateId } = await import(`${G}engine/evaluateDistribution.ts`);
const { evaluateFaultScenario } = await import(`${G}engine/evaluateFaultScenario.ts`);
const { chassisLive, pictureFor } = await import(`${G}art/faultPaths/model.ts`);

const PAGE03 = `${GP}pages/Lesson03Page.tsx`;
const PAGE04 = `${GP}pages/Lesson04Page.tsx`;
const SCENE04 = `${GP}art/faultPaths/scene.tsx`;

type Step = { id: string; do: string; notice?: string; why?: string };
type State = { id: string; label: string; caption: string; alert?: string };
const stepsOf = (L: { walkthrough: Step[] }): Step[] => L.walkthrough;
const statesOf = (L: { interaction: { states?: State[] } }): State[] => L.interaction.states ?? [];
/** Every learner string of a lesson, as one text. */
const textOf = (L: unknown) => JSON.stringify(L);

describe('G2-A-001: Lesson 3, the "split" step names the whole layout it waits for', () => {
  const step = stepsOf(LESSON_03).find((s) => s.id !== 'place_all_on_a' && /SUBWOOFER and LIGHTING/.test(s.do));
  it('the DO line says where the other four cards stay', () => {
    assert.ok(step, 'the split step is found');
    assert.equal(
      step!.do,
      'Tap CIRCUIT and pick B. Then tap EQUIPMENT and tap SUBWOOFER and LIGHTING to move them to Circuit B. Leave the other four cards on Circuit A.',
    );
    assert.ok(step!.do.length <= 200, 'within the card budget');
  });
  it('that is the layout the step waits for: four on A, sub and lighting on B', () => {
    const four = { mixer: 'A', stage_box: 'A', speaker_1: 'A', speaker_2: 'A' };
    assert.equal(lesson03StateId({ placements: { ...four, sub: 'B', lighting: 'B' }, stripB: '20', upstream: 'verified' }), 'split');
    // one of the four moved as well: the step does not finish, which is why the card must say so
    assert.equal(lesson03StateId({ placements: { ...four, speaker_2: 'B', sub: 'B', lighting: 'B' }, stripB: '20', upstream: 'verified' }), null);
  });
});

describe('G2-A-003: Lesson 3, an EXCEEDS verdict always carries the warning', () => {
  const five = { mixer: 'A', stage_box: 'A', speaker_1: 'A', speaker_2: 'A', sub: 'A' };
  it('the layout of the finding has no named state and Circuit A exceeds (the gap the page closes)', () => {
    const input = { placements: { ...five, lighting: 'B' }, stripB: '20' as const, upstream: 'verified' as const };
    assert.equal(lesson03StateId(input), null);
    const r = evaluateLesson03(input);
    assert.equal(r.ok, true);
    assert.equal(r.circuits.find((c: { id: string }) => c.id === 'A').verdict, 'exceeds');
    assert.equal(r.circuits.find((c: { id: string }) => c.id === 'B').verdict, 'within_stated_ratings');
  });
  it('so does 17 A through the 15 A strip on Circuit B', () => {
    const input = { placements: { mixer: 'A', stage_box: 'A', speaker_1: 'B', speaker_2: 'B', sub: 'B', lighting: 'B' }, stripB: '15' as const, upstream: 'verified' as const };
    assert.equal(lesson03StateId(input), null);
    assert.equal(evaluateLesson03(input).circuits.find((c: { id: string }) => c.id === 'B').verdict, 'exceeds');
  });
  it('the page shows such a layout as a state with the lesson’s own alert', () => {
    const src = code(PAGE03);
    assert.ok(
      src.includes("const over = !stateId && result.ok && (['A', 'B'] as const).some((id) => circuits[id]?.verdict === 'exceeds');"),
      'a free-play layout that exceeds is detected from the engine’s verdicts',
    );
    assert.ok(
      src.includes("? [{ id: 'free_exceeds', label: 'Your own layout', caption: freeLine(circuits), alert: STATE.all_on_a?.alert }]"),
      'and shown with the all-on-A alert',
    );
    assert.ok(!src.includes('const shown: SimState[] = stateId && STATE[stateId] ? [STATE[stateId]] : [];'), 'the old line is gone');
  });
  it('the alert it borrows is true of any circuit over its rating (it names no layout)', () => {
    const alert = statesOf(LESSON_03).find((s) => s.id === 'all_on_a')?.alert;
    assert.equal(alert, 'Exceeds the stated rating. Do not power this combination. Move loads only onto capacity the venue has verified.');
  });
  it('a layout within the ratings, or not verified, gets no warning from this rule', () => {
    const within = evaluateLesson03({ placements: { mixer: 'A' }, stripB: '20', upstream: 'verified' });
    assert.ok(within.circuits.every((c: { verdict: string }) => c.verdict !== 'exceeds'));
    // UPSTREAM = UNKNOWN is a named state ("not_verified"), so `over` (which needs no named state) is false
    assert.equal(lesson03StateId({ placements: { ...five, lighting: 'B' }, stripB: '20', upstream: 'unknown' }), 'not_verified');
  });
});

describe('G2-A-006: Lesson 4, the well does not say STOP WORK twice in a row', () => {
  const alert = statesOf(LESSON_04).find((s) => s.id === 'pe_missing')?.alert ?? '';
  it('the data line still opens with STOP WORK. (the plate on the drawing takes its head from it)', () => {
    assert.ok(alert.startsWith('STOP WORK. Do not touch the equipment'));
  });
  it('the page strips that head for the box, which is headed ⚠ STOP WORK', () => {
    const src = code(PAGE04);
    assert.ok(
      src.includes("<NowBox shown={shownState ? [{ ...shownState, alert: shownState.alert?.replace(/^STOP WORK\\.\\s+/, '') }] : []} alertHead=\"⚠ STOP WORK\" stop={!!shownState?.alert} />"),
    );
    assert.ok(!src.includes('<NowBox shown={shownState ? [shownState] : []}'), 'the old line is gone');
  });
  it('what the box then reads', () => {
    assert.equal(
      alert.replace(/^STOP WORK\.\s+/, ''),
      'Do not touch the equipment or anything connected to it. Keep others away and tell the person responsible for power. The device stays out of service until a qualified person repairs or replaces it.',
    );
  });
});

describe('G2-A-007 (a) (b) (c): no long dash as sentence punctuation', () => {
  const rows: readonly [string, unknown, string, string][] = [
    ['(a) Lesson 2, the cards’ intro', LESSON_02, 'Read every line on each card (voltage, frequency, AC or DC, polarity, current and connector) before you choose.', 'Read every line of both labels —'],
    ['(b) Lesson 2, the takeaway', LESSON_02, 'Read the whole label on both the device and the supply: voltage, frequency, AC or DC, polarity, current and connector.', 'Read the whole label on both ends'],
    ['(c) Lesson 3, the takeaway', LESSON_03, 'Plan power from real nameplate currents and verified distribution (circuit, feed and strip), never from free outlets or assumptions.', 'verified distribution —'],
  ];
  for (const [name, L, now, old] of rows) {
    it(name, () => {
      const t = textOf(L);
      assert.ok(t.includes(now), `new: ${now}`);
      assert.ok(!t.includes(old), `old gone: ${old}`);
    });
  }
});

describe('G2-A-008: Lesson 4, the dashed outline wears the ink of the chassis words', () => {
  it('the two fault cases have two inks (orange while PE is intact, red when it is missing)', () => {
    const intact = chassisLive(evaluateFaultScenario('fault_pe'));
    const missing = chassisLive(evaluateFaultScenario('pe_missing'));
    assert.equal(intact.word, 'MAY BE LIVE');
    assert.equal(missing.word, 'MAY STAY LIVE');
    assert.notEqual(intact.tint, missing.tint);
    assert.equal(pictureFor(evaluateFaultScenario('fault_pe')).chassisLive.tint, intact.tint);
    assert.equal(chassisLive(evaluateFaultScenario('normal')), null);
  });
  it('the outline takes that ink', () => {
    const src = code(SCENE04);
    assert.ok(src.includes('<ChassisDevice live={p.chassisMayBeLive} tint={p.chassisLive?.tint} />'), 'the scene passes the ink');
    assert.ok(src.includes('function ChassisDevice({ live, tint }: { live: boolean; tint?: string }) {'), 'the device takes it');
    assert.ok(src.includes("strokeWidth={live ? 2 : 1} color={live ? (tint ?? INK.red) : 'rgba(255,255,255,0.3)'}>"), 'the dashed outline wears it');
    assert.ok(!src.includes('color={live ? INK.red :'), 'the fixed red is gone');
  });
});

describe('G2-A-009: Lesson 4 says "live", the page’s own word', () => {
  it('guide step 3 WHY', () => {
    const t = textOf(LESSON_04);
    assert.ok(t.includes('Without PE, the metal case can stay live and the breaker may never switch the power off.'));
    assert.ok(!t.includes('can stay energized'));
  });
});

describe('X2-002 (first half): Lesson 2, what a wrong pick on a STOP-WORK DECISION card shows', () => {
  it('the guide line', () => {
    const t = textOf(LESSON_02);
    assert.ok(t.includes('On a card marked STOP-WORK DECISION, a wrong answer would put people at risk, so a wrong pick shows in a red STOP WORK box.'));
    assert.ok(!t.includes('every choice is explained in full'));
  });
});
