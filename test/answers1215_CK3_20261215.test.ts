/**
 * Independent check of the Safety lab, 2026-12-15 (CK3): what the lead fixed.
 *   L8  Lessons 2 and 7: the "one step is left" line names only what is not
 *       there yet (Lesson 2 opens with LOAD-IN already selected).
 *   H3  Lesson 3: the card “Bringing the mix up” keeps the limiter CONFIGURED
 *       in its status (an unrequested change had made it UNKNOWN), and the
 *       drawing's LIMITER tag shows CONFIGURED in the state that card describes.
 *   H1, H2, L7: learner lines made true (see the pins).
 * Tests that read source normalise line endings.
 * wording updated 2026-12-24, text audit
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier) && context.parentURL) {
      const candidate = new URL(specifier + '.ts', context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const SA = 'src/screens/lab/safety/';
const { SAFETY_WALKS } = await import(`../${SA}pages/safetyGuides.ts`);
const { SIM_GOAL_LEFT, simGoalLine, simGoalHolds } = await import(`../${SA}pages/simGoal.ts`);

describe('L8: the last-step line names only what is missing', () => {
  it('Lesson 2: LOAD-IN already selected, so only MEASURED is asked for', () => {
    const w = SAFETY_WALKS[2];
    assert.equal(simGoalLine(w, { selected: 'LOAD-IN', measured: 'measured' }), `${SIM_GOAL_LEFT} Tap MEASURED and pick UNMEASURED.`);
  });
  it('Lesson 2: MEASURED already right, so only the segment is asked for', () => {
    const w = SAFETY_WALKS[2];
    assert.equal(simGoalLine(w, { selected: 'SHOW', measured: 'unmeasured' }), `${SIM_GOAL_LEFT} Tap SEGMENTS and select LOAD-IN.`);
  });
  it('Lesson 2: neither there, so both, as written', () => {
    const w = SAFETY_WALKS[2];
    assert.equal(simGoalLine(w, { selected: 'SHOW', measured: 'measured' }), `${SIM_GOAL_LEFT} ${w.steps[w.steps.length - 1].do}`);
  });
  it('Lesson 7: PUBLIC NEARBY already open, so only the response is asked for', () => {
    const w = SAFETY_WALKS[7];
    assert.equal(simGoalLine(w, { scene: 'public', response: 'none' }), `${SIM_GOAL_LEFT} Tap RESPONSE and pick the response that protects people.`);
    assert.equal(simGoalHolds(w, { scene: 'public', response: 'restrict' }), true);
  });
});

describe('H3: the bring-up card keeps the limiter CONFIGURED, and the drawing agrees (pass2b_FS-A holds the card’s words against the drawing)', () => {
  const L3 = read(`${SA}data/lesson03.ts`);
  it('the card’s status line is the one that shipped before today', () => {
    assert.ok(L3.includes("'Status: routing VERIFIED, limiter CONFIGURED, performer WARNED, path MUTED, output LOW.'"));
    assert.ok(!L3.includes('limiter UNKNOWN, performer WARNED'));
    assert.ok(L3.includes("'Limiter CONFIGURED / UNKNOWN tag'"));
  });
  it('the LIMITER tag reads CONFIGURED in the state that card describes (the three checks right)', () => {
    const GEO = read(`${SA}art/monitorPath/geometry.ts`);
    assert.match(GEO, /limiter: tag\(r\.start && r\.verify && r\.test, 'CONFIGURED', 'UNKNOWN'\),/);
    assert.doesNotMatch(GEO, /no card configures a limiter/);
  });
});

describe('H1, H2, L7: learner lines made true', () => {
  it('H1: Lesson 3’s intro no longer says the tags follow the cards in order', () => {
    const L3 = read(`${SA}data/lesson03.ts`);
    assert.ok(!L3.includes('follow four of the cards, in order'));
    assert.ok(L3.includes('Four of the cards change the tags on the drawing. “Starting condition”, “Verifying the signal” and “Before a test signal on stage” each set their own tags, and you can do them in any order. Once those three are right, “Bringing the mix up” turns the status to LISTENING.'));
  });
  it('H2: Lesson 11’s two studio NOTICE lines speak of the card, as steps 3 and 4 do', () => {
    const L11 = read(`${SA}data/lesson11.ts`);
    assert.ok(L11.includes("notice: 'On this card, the controller the engineer uses most sits outside the reach area.'"));
    assert.ok(L11.includes("notice: 'On this card, the editor leans forward to read a display that sits too low.'"));
  });
  it('L7: a wrong item points at what the result really shows', () => {
    const P = read(`${SA}pages/SafetyAssessmentPage.tsx`);
    assert.ok(P.includes('Not correct. Why, and the lesson that teaches it, are in the result below.'));
    assert.ok(!P.includes('The reason and the lesson that teaches it are in the result below.'));
  });
});
