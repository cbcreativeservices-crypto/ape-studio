/**
 * Comp B's independent accuracy audit of the three new labs (returned 2026-12-16,
 * Downloads/2026-12-16_COMP_B_RETURNS): the Grounding and Safety corrections, and
 * the owner's rulings of 2026-12-16 on its ten needs-owner findings (all ten as
 * suggested). Electronics findings F-0013 to F-0016 belong to the Electronics
 * session and are pinned there.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const G = (f: string) => read(`src/screens/lab/grounding/${f}`);
const S = (f: string) => read(`src/screens/lab/safety/${f}`);

describe('Comp B 2026-12-16 · owner rulings', () => {
  it('F-0007: the collapse card’s right answer starts chest compressions', () => {
    const t = S('data/lesson14.ts');
    assert.ok(t.includes("and start chest compressions as the dispatcher talks you through them'"));
    assert.ok(!t.includes('and follow the dispatcher’s instructions\''));
  });
  it('F-0022: the drawing’s CORD is the venue’s rated FEED, and a strip plugs into a wall outlet', () => {
    const m = G('art/distribution/model.ts');
    assert.ok(m.includes("cord: 'FEED'") && !m.includes("label: 'CORD'"));
    const l = G('data/lesson03.ts');
    assert.ok(l.includes('An ordinary power strip plugs straight into a wall outlet, not into an extension cord, unless its maker’s instructions allow it.'));
    assert.ok(l.includes('through the venue’s rated feed to a strip or distribution unit'));
    assert.ok(l.includes("'Rated feed (A)'"));
    assert.ok(G('groundingScreenGuidesA.ts').includes('through a rated FEED to a STRIP'));
  });
  it('F-0005: the broom answer stays wrong but no longer says "never part of your role"', () => {
    const t = G('data/lesson12.ts');
    assert.ok(t.includes('This lab does not teach moving a person or a live source with an object.'));
    assert.ok(!t.includes('never part of your role'));
  });
  it('F-0002: the capstone amplifiers have fixed cords, so taking the amp out of service fits', () => {
    assert.ok(G('data/capstone.ts').includes("'Power amplifiers: Class I, with fixed three-prong NEMA 5-15 power cords.'"));
  });
  it('F-0017: the UNKNOWN RATING caption is true at every OFFSET', () => {
    const t = S('data/lesson07.ts');
    assert.ok(t.includes('Wherever the projection falls in the model, no one knows'));
    assert.ok(!t.includes('Even with the projection inside'));
  });
  it('F-0018: Route D is a short path, never "the shortest" (Route C is shorter on the plan)', () => {
    const t = G('data/lesson09.ts');
    assert.ok(!t.includes('The shortest path runs right alongside') && !t.includes("'Fine, because it is the shortest path'"));
    assert.ok(t.includes("text: 'Fine: a short path always picks up the least noise',")); // B1 2026-12-23, still never "the shortest"
    assert.ok(t.includes("'This short path runs right alongside a dimmer rack with a large transformer.'"));
  });
  it('F-0019: ROUTE CHECK BEFORE names the cases at the exit, and the box keeps its bottom edge', async () => {
    const t = S('art/venuePlan/geometry.ts');
    assert.ok(t.includes("{ text: 'Cases at the exit door: BLOCKS EXIT', blocked: true },"));
    const m = /CHECK_BOX: Box = \{ x: (\d+), y: (\d+), w: (\d+), h: (\d+) \}/.exec(t)!;
    assert.equal(Number(m[2]) + Number(m[4]), 256, 'bottom edge unchanged, clear of the corridor at 262');
    assert.ok(Number(m[2]) > 158, 'clear of STORAGE above (bottom at 158)');
    assert.ok(Number(m[1]) > 218, 'clear of the seats to the left (right edge at 218)');
  });
  it('F-0021: the plug label states positions only', () => {
    const t = G('art/connectors/geometry.ts');
    assert.ok(t.includes("text: 'L left · N right'") && !t.includes('narrow L · wide N'));
  });
  it('F-0011: one US term, site orientation, in the checklist and both lessons', () => {
    for (const f of ['data/reference.ts', 'data/lesson01.ts', 'data/lesson13.ts']) assert.ok(!S(f).includes('site induction'), f);
  });
});

describe('Comp B 2026-12-16 · corrections without a ruling', () => {
  it('F-0001, F-0003, F-0008, F-0012, F-0020: the facts', () => {
    assert.ok(G('data/capstone.ts').includes('electrical rules generally keep signal cables out of a conduit that carries power wiring'));
    assert.ok(!/rapid cooling as (the dispatcher )?directs?/.test(S('data/assessment.ts') + S('data/environments.ts')), 'cooling starts at once');
    const l4 = S('data/lesson04.ts');
    assert.ok(l4.includes('No ordinary glove or general-purpose PPE protects against live electricity'));
    assert.ok(l4.includes('a medical check, a fit test and training') && !l4.includes('fit check'));
    assert.ok(S('data/lesson07.ts').includes('so it has 0.3 m to spare: INSIDE'));
  });
  it('F-0004, F-0006, F-0009, F-0010: US English', () => {
    assert.ok(!/agree a time|Agree a team rule/.test(S('data/assessment.ts') + S('data/environments.ts')));
    const l4g = G('data/lesson04.ts').split('\n').filter((ln) => !/^\s*(\*|\/\/|\/\*)/.test(ln)).join('\n');
    assert.ok(!/\bearth electrode|to earth\b|meets earth|neutral-to-earth/.test(l4g));
    assert.ok(!/fire service/.test(S('data/lesson14.ts')));
    const tick = /\btick|\bTICKS|untick/;
    for (const f of ['data/reference.ts', 'pages/BReferencePages.tsx', 'safetyScreenGuidesA.ts', 'safetyScreenGuidesB.ts']) {
      const visible = S(f).split('\n').filter((ln) => !/^\s*(\*|\/\/|\/\*)/.test(ln) && !/ticked|setTicked|local\.tick|^\s*tick: \{/.test(ln));
      assert.ok(!visible.some((ln) => tick.test(ln)), f);
    }
    assert.ok(S('pages/BReferencePages.tsx').includes('>CLEAR MY CHECKS</Text>'));
  });
});
