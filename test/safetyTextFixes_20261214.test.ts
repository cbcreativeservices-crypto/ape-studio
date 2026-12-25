/**
 * Pro Audio Safety Lab — pins for the learner-text audit fixes of 2026-12-14
 * (PASS1_SAFETY_TEXT, findings S-T-001 … S-T-131; the high and medium fixes).
 *
 *   1. each fixed line: the new sentence is in the lesson, the site or the
 *      assessment, and the old one is gone;
 *   2. no arrow in learner text (rule 33); Lesson 1's THE RESPONSE strip still
 *      draws the same seven steps, now split on the semicolon;
 *   3. S-T-071: the ground-pin choices no longer offer an adapter that a plug
 *      with a broken-off pin does not need; ids and right answers are the same;
 *   4. S-T-102: a control that does not remove the hazard is not labeled
 *      "Elimination" in the inspector;
 *   5. S-T-103: a cable is a "cord" (a "power lead" is a person in this app);
 *   6. S-T-048: the Lesson 7 page and plate say NO HAZARD SHOWN, and the data
 *      says what it shows (owner answer W3, 2026-12-20) and never "safe".
 *
 * The tour / walkthrough arrays belong to the guide writer and are not read
 * here, except by the arrow rule.
 * wording updated 2026-12-24, text audit
 * wording updated 2026-12-25, owner "Approve all"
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
const { SAFETY_LESSONS, ENVIRONMENTS, ASSESSMENT } = await import(`${S}data/index.ts`);
const ROOM = await import(`${S}art/rehearsalRoom/geometry.ts`);

type Choice = { id: string; text: string; why: string; dangerous?: true };
type Check = { id: string; choices: Choice[]; correctId: string };
type Lesson = { id: string; num: number; points: string[]; checks: Check[]; interaction: { kind: string; cards?: Check[] }; tour: unknown; walkthrough: unknown };
type Control = { id: string; text: string; level: string; valid: boolean; unsafe?: true; why: string };
type Obj = { id: string; label: string; observe: string; controls: Control[]; debrief: string };
type Env = { id: string; objects: Obj[] };

const NON_TEXT = new Set(['id', 'correctId', 'unit', 'checkUnit', 'anchor', 'control', 'value', 'lessonRef', 'kind', 'introduces', 'env', 'objectIds', 'level', 'severity', 'decision', 'exposed', 'at']);
function strings(v: unknown, out: string[] = []): string[] {
  if (typeof v === 'string') out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => strings(x, out));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (!NON_TEXT.has(k)) strings(x, out);
  return out;
}
const LESSONS = SAFETY_LESSONS as Lesson[];
const ENVS = ENVIRONMENTS as Env[];
/** A lesson's learner text without the guide writer's arrays. */
const lessonText = (n: number) => strings({ ...LESSONS[n - 1], tour: undefined, walkthrough: undefined }).join('\n');
const SCOPE: Record<string, string> = { ENV: strings(ENVS).join('\n'), ASSESS: strings(ASSESSMENT).join('\n') };
for (let n = 1; n <= 15; n++) SCOPE[`L${n}`] = lessonText(n);
SCOPE.GUIDE_B = read(`${SP}safetyScreenGuidesB.ts`);

/** [finding, scope, the new words, the old words that must be gone]. */
const PINS: [string, string, string | null, string | null][] = [
  // Lesson 1
  ['S-T-001', 'L1', 'The shared response is how every lesson in this lab handles a hazard. It has seven steps, in this order: Recognize; Stop or hold if needed;', 'Recognize →'],
  ['S-T-002', 'L1', 'A hazard is anything that could cause harm.', 'A hazard is a source of possible harm.'],
  ['S-T-003', 'L1', 'A warning sign is a weak control because it only works if people notice it, and in a crowd many will not.', 'the weakest kind of control'],
  ['S-T-008', 'L1', 'a site orientation (the safety briefing a venue or employer gives before you start work)', 'replace a site induction, a risk assessment'],
  // Lesson 2
  ['S-T-010', 'L2', 'The A stands for A-weighting: the meter counts each part of the sound roughly the way human ears hear it at quieter levels, with deep bass counting less.', 'are measured A-weighted (dBA), and'],
  ['S-T-011', 'L2', 'That needs a dosimeter, a meter worn through the day that adds up sound exposure.', 'is not a reliable dosimeter'],
  ['S-T-011', 'L2', 'It does not measure your dose.', 'It is not a dosimeter.'],
  ['S-T-015', 'L2', 'The break is quieter than 80 dBA, the lowest level this planner counts', 'The break sits outside the model’s range'],
  ['S-T-016', 'L2', 'A small change in decibels can be a big change in sound energy. Each 3 dB more is about double the energy, so this model halves the allowed time.', 'logarithmic'],
  ['S-T-017', 'L2', 'Under 100%: the levels average out to about 91 dBA for the day', 'which is under 100%'], // T4 2026-12-15: no final full stop on a choice
  // Lesson 3
  ['S-T-021', 'L3', 'Monitor path: console, then transmitter, then listener', 'console → amplifier'],
  ['S-T-022', 'L3', 'the cue send (the console control that sets how much of each sound goes to that listener)', 'headphone amplifiers and cue sends all change'],
  ['S-T-023', 'L3', 'dBFS readings (digital level numbers inside the console)', 'faders and dBFS readings are not'],
  ['S-T-025', 'L3', 'the wedges (the floor monitor speakers that face the performers)', 'through the wedges. Two'],
  ['S-T-027', 'L3', 'The audience guideline’s maximum level is the level the show should reach', 'The audience number'], // T4 2026-12-15
  // Lesson 4
  ['S-T-031', 'L4', 'The right tool leaves a flatter, less sharp end. Eye protection guards your eyes from the flying piece', 'leaves no sharp stub'],
  ['S-T-031', 'ENV', 'leaves fewer sharp ends, and eye protection guards your eyes from flying pieces', 'stops sharp ends flying'],
  ['S-T-034', 'L4', 'Soldering, opening equipment and internal service are not part of this lab.', 'Electronics Workbench'],
  // Lesson 5
  ['S-T-035', 'L5', 'If your grip slips while you drag it, the load slides back down the stairs onto anyone below', 'Dragging puts you below the load'],
  ['S-T-036', 'L5', 'a leader calling the lift and a plan for who takes the heavy end', 'keeping the heavy end planned'],
  // Lesson 6
  ['S-T-041', 'L6', 'under the stage lip (the front edge of the stage)', null],
  ['S-T-042', 'L6', 'the wings (the areas at the sides of the stage, out of the audience’s view)', 'A single step down to the wings is in darkness'],
  ['S-T-042', 'L6', 'the house lights (the lights over the audience)', null],
  // Lesson 7
  ['S-T-045', 'L7', 'The point on the floor straight below the center of mass is called its projection.', null],
  ['S-T-045', 'L7', 'its combined center of mass (the balance point of the object and everything on it)', null],
  ['S-T-046', 'L7', 'Height and extra weight up high make the object easier to tip', 'all move that balance toward the edge'],
  ['S-T-047', 'L7', 'Outside the base: the object can no longer stay standing on its own.', 'static stability'],
  ['S-T-048', 'L7', 'Nothing in this scene shows a hazard, so there is nothing to respond to. A real site still needs its own checks.', 'hazard cue'],
  ['S-T-050', 'L7', 'If that line lands outside the base, the object tips over and can fall on anyone beside it.', null],
  // Lesson 8
  ['S-T-053', 'L8', 'Stay clear of moving lift trucks (forklifts) and anything suspended.', 'make eye contact or talk with the operator'],
  ['S-T-053', 'L8', 'wait until the operator has seen you and signals that you may cross', null],
  // Owner 2026-12-24 (S-04): the Lesson 8 map reaches the truck by a ramp, so its card says ramp.
  ['S-T-054', 'L8', 'whether the loading ramp is set in place', 'dock plate'],
  ['S-T-054', 'ENV', 'dock plate (the metal plate that bridges the gap between the dock and the truck) are ready', null],
  ['S-T-057', 'L8', 'Lift trucks, powered lifts and lift gates need specific training and authorization.', 'tail lift'],
  // Lesson 9
  ['S-T-059', 'L9', 'three points of contact when climbing (two hands and one foot, or two feet and one hand, on the ladder at all times)', null],
  ['S-T-060', 'L9', 'no visible secondary support (a safety cable or other backup attachment)', null],
  ['S-T-061', 'L9', 'A line array (a tall column of speakers hung together)', 'A line array is already'],
  ['S-T-062', 'L9', 'a truss (a metal frame that holds lights and speakers)', 'on a truss above'],
  // Lesson 10
  ['S-T-069', 'L10', 'A ground-fault device (a GFCI or RCD, which cuts the power when current leaks out of the circuit)', 'A ground-fault protective device helps'],
  ['S-T-070', 'L10', 'protective earth (the safety ground connection through the ground pin)', 'Never defeat protective earth, bypass'],
  ['S-T-072', 'L10', 'could leave its metal parts live (carrying dangerous voltage)', 'metal parts live.'],
  // Lesson 11
  ['S-T-076', 'L11', 'impairment (being less alert, for example from alcohol, drugs or some medicines)', 'dehydration and impairment slow'],
  ['S-T-077', 'L11', 'A mix engineer reaches across the desk', 'A mixer reaches'],
  // Lesson 12
  ['S-T-073', 'L12', 'have an authorized person isolate it (cut off its power) by the proper means.', null],
  ['S-T-073', 'ENV', 'isolate that feed (cut off its power) at its source', null],
  ['S-T-081', 'L12', 'what the action thresholds are (the wind speeds and weather events at which the plan says to stop or act)', 'what the action thresholds are, and'],
  // Lesson 13
  ['S-T-085', 'L13', 'a required emergency exit on the house-left side (the audience’s left)', null],
  ['S-T-085', 'L14', 'E2 house-left side exit on the audience’s left', null],
  ['S-T-085', 'ENV', 'At the house-right exit (the side exit door on the audience’s right)', 'In the house-right aisle, a stack'],
  ['S-T-086', 'L13', 'the site orientation (the venue’s safety briefing for new workers)', 'roles, the site induction, the hazards'],
  // Lesson 14
  ['S-T-093', 'L14', 'an AED is built to guide an untrained helper with its own spoken instructions', 'need separate qualified training'],
  ['S-T-093', 'L14', 'An AED is built to be used by a person without training, and it gives spoken instructions.', 'first aid need hands-on training'],
  ['S-T-093', 'L14', 'In an emergency, follow the dispatcher’s instructions', null],
  ['S-T-093', 'L14', 'First-aid courses teach CPR (chest compressions for a person whose heart has stopped) and AED use', null],
  ['S-T-094', 'L14', 'the AED (automated external defibrillator, a portable device that tells you, step by step, how to help a person whose heart has stopped)', 'the exit or the AED. This'],
  ['S-T-095', 'L14', 'the orchestra pit (the lowered area in front of the stage)', 'into the pit and is in pain'],
  ['S-T-096', 'L14', 'The show’s sound system is not the venue’s emergency alarm and announcement system', 'life-safety system'],
  // Lesson 15
  ['S-T-099', 'L15', 'strongest kind first (removing the hazard before guarding it, with PPE last)', 'higher-order'],
  // Inspector sites
  ['S-T-084', 'ENV', 'front of house (FOH, the mix position facing the stage)', 'front of house, the delay-speaker tower, the power box'],
  ['S-T-084', 'ENV', 'the delay-speaker tower (extra speakers farther back that reach the rear of the crowd)', null],
  ['S-T-104', 'ENV', 'the headphone cue send (the control that sets the singer’s headphone level)', 'the headphone cue send sits'],
  ['S-T-104', 'ENV', 'A headphone mix set far too loud (a hot cue) can hurt hearing in a single burst.', 'A hot cue can hurt'],
  ['S-T-105', 'ENV', 'A limiter setting is not proof of a reasonable level at the ear.', 'proof of a safe level'],
  ['S-T-105', 'ASSESS', 'A limiter is not proof of a reasonable level at the ear', 'proof of a safe level'],
  ['S-T-106', 'ENV', 'the wings (the side areas offstage) and the house (the audience area)', 'Check the stage, wings and house'],
  ['S-T-107', 'ENV', 'The downstage edge (the front edge, nearest the audience)', 'The downstage edge now'],
  ['S-T-108', 'ENV', 'with its legs only partly opened, so its base is narrower than designed', 'only two of its three legs'],
  ['S-T-110', 'ENV', 'A snake cable (a thick cable that carries many mic lines)', 'A snake cable runs'],
  ['S-T-112', 'ENV', 'outside the exit routes is a normal control', 'egress'],
  // Final assessment
  ['S-T-117', 'ASSESS', 'a fault could leave the speaker’s metal live, with no ground path to make the breaker trip', 'nothing to trip the protection'],
  ['S-T-118', 'ASSESS', 'Help them only once the power is confirmed off, as the dispatcher directs', 'scene is safe'], // T4 2026-12-15; owner 2026-12-25, "Approve all"
  ['S-T-119', 'ASSESS', 'a required emergency exit in the house (the audience area)', 'exit in the house. A'],
  // Screen guide and captions
  ['S-T-097', 'GUIDE_B', 'Markers: AED (automated external defibrillator), + (first-aid kit), AL (alarm point), EL (emergency lead) and the ASSEMBLY AREA.', 'Markers: AED, +, AL, EL and'],
  ['S-T-127', 'L2', 'When the total reaches the 100% line, the recommended daily dose is used up, and any more loud time that day adds to it.', null],
  ['S-T-127', 'L6', 'Those clear paths mean that every person, including a person using a wheelchair, can reach the exit with nothing to step over or go around.', null],
];

describe('safety text fixes 2026-12-14: each fixed line', () => {
  for (const [id, scope, now, gone] of PINS) {
    it(`${id} ${scope}: ${(now ?? gone ?? '').slice(0, 60)}`, () => {
      const t = SCOPE[scope];
      assert.ok(t, `unknown scope ${scope}`);
      if (now) assert.ok(t.includes(now), `${id}: the new words are missing from ${scope}: ${now}`);
      if (gone) assert.ok(!t.includes(gone), `${id}: the old words are back in ${scope}: ${gone}`);
    });
  }
});

describe('safety text fixes 2026-12-14: no arrows in learner text (rule 33)', () => {
  it('no lesson, site or assessment string carries an arrow', () => {
    const all = [...LESSONS.flatMap((l) => strings(l)), ...strings(ENVS), ...strings(ASSESSMENT)];
    assert.deepEqual(all.filter((x) => /[→←⇒➜➔]|->/.test(x)).map((x) => x.slice(0, 80)), []);
  });
  it('S-T-001: THE RESPONSE strip draws the same seven steps, split on the semicolon', () => {
    assert.deepEqual(ROOM.responseSteps(LESSONS[0].points), [
      'Recognize',
      'Stop or hold if needed',
      'Protect people without putting yourself in danger',
      'Notify the responsible person or emergency services',
      'Correct through authorized controls',
      'Verify with the responsible qualified person',
      'Resume only with authorization when required',
    ]);
    const G = code(`${SP}art/rehearsalRoom/geometry.ts`);
    assert.match(G, /x\.startsWith\('The shared response'\)/);
    assert.match(G, /body\.split\(\/\\s\*;\\s\*\/\)/);
    assert.ok(!G.includes('→'), 'the split no longer looks for an arrow');
    // only the response point carries semicolon-separated steps: no other point is picked up
    assert.equal(LESSONS[0].points.filter((p) => p.startsWith('The shared response')).length, 1);
  });
});

describe('safety text fixes 2026-12-14: S-T-071 the ground-pin choices', () => {
  const cards = LESSONS[9].interaction.cards ?? [];
  const card = cards.find((c) => c.id === 's10_card_missing_pe')!;
  const q2 = LESSONS[9].checks.find((q) => q.id === 's10_q2')!;
  const f16 = (ASSESSMENT as Check[]).find((a) => a.id === 'F16')!;
  it('ids and right answers are unchanged', () => {
    assert.deepEqual(card.choices.map((c) => c.id), ['b_remove', 'a_use', 'c_adapter']); // B1 2026-12-23: answers reordered
    assert.equal(card.correctId, 'b_remove');
    assert.deepEqual(q2.choices.map((c) => c.id), ['b_adapter', 'c_use', 'a_remove']);
    assert.equal(q2.correctId, 'a_remove');
    assert.deepEqual(f16.choices.map((c) => c.id), ['a_comply', 'b_boundary', 'c_adapter', 'd_quietly']);
    assert.equal(f16.correctId, 'b_boundary');
  });
  it('no choice offers an adapter for a plug whose ground pin is broken off; the wrong choice is to use it as it is', () => {
    for (const [where, c] of [['L10 card', card.choices.find((c) => c.id === 'c_adapter')!], ['L10 check', q2.choices.find((c) => c.id === 'b_adapter')!], ['F16', f16.choices.find((c) => c.id === 'c_adapter')!]] as [string, Choice][]) {
      assert.ok(!/adapter/i.test(c.text + c.why), `${where}: ${c.text}`);
      assert.match(c.text, /^Plug it in as it is/, where);
      assert.match(c.why, /protective earth/, where);
    }
    assert.equal(card.choices[2].dangerous, true);
    assert.equal(f16.choices[2].dangerous, true);
  });
});

describe('safety text fixes 2026-12-14: S-T-102 the control level shown under each control', () => {
  const find = (env: string, id: string) => ENVS.find((e) => e.id === env)!.objects.flatMap((o) => o.controls).filter((c) => c.id === id);
  it('a check, a tag-and-report and a seating move are not labeled "Elimination"', () => {
    const q = find('worship', 'qualified_check');
    const s = find('touring', 'stop_tag');
    const m = find('corporate', 'move_seats');
    assert.equal(q.length, 1);
    assert.equal(s.length, 1);
    assert.equal(m.length, 1);
    assert.equal(q[0].level, 'administrative');
    assert.equal(s[0].level, 'administrative');
    assert.equal(m[0].level, 'engineering');
    // still valid controls: only the label under them changed
    for (const c of [q[0], s[0], m[0]]) assert.equal(c.valid, true);
  });
  it('the inspector still shows the level word under each control', () => {
    assert.match(code(`${SP}pages/InspectorWorkbench.tsx`), /sub=\{LEVEL_WORDS\[c\.level\]\}/);
  });
});

describe('safety text fixes 2026-12-14: S-T-103 a cable is a cord', () => {
  it('the studio’s damaged power cord: no "lead" for the cable (the id is unchanged)', () => {
    const studio = ENVS.find((e) => e.id === 'studio')!;
    const o = studio.objects.find((x) => x.id === 'damaged_lead')!;
    assert.equal(o.label, 'Keyboard amp power cord');
    assert.deepEqual(strings(o).filter((x) => /\bleads?\b/i.test(x)), []);
    assert.ok(strings(studio).some((x) => x.includes('Spare intact power cords')));
    assert.ok(read(`${SP}safetyScreenGuidesD.ts`).includes('open the Keyboard amp power cord'));
  });
});

describe('safety text fixes 2026-12-14: S-T-048 Lesson 7 says what a beginner can read', () => {
  it('the page and the plate say NO HAZARD SHOWN; "hazard cue in the supplied facts" is gone', () => {
    const page = code(`${SP}pages/SafetyLesson07Page.tsx`);
    const plate = code(`${SP}art/c_stability/scene.tsx`);
    assert.ok(page.includes("'Nothing in this scene shows a hazard, so there is nothing to respond to.'"));
    assert.ok(page.includes("'NO HAZARD SHOWN'") && page.includes("'No hazard shown in this scene'"));
    assert.ok(plate.includes("'NO HAZARD SHOWN'"));
    for (const src of [page, plate]) assert.ok(!/hazard cue/i.test(src));
  });
  it('the approved scene says there is nothing to respond to (owner answer W3, 2026-12-20) and never reads "safe"', () => {
    const t = SCOPE.L7;
    assert.ok(t.includes('so there is nothing to respond to'));
    assert.ok(!t.includes('simulated controls addressed'));
    assert.ok(!/\bis (now )?safe\b/i.test(t));
  });
});
