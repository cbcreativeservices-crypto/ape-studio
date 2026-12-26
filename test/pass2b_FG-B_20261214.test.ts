/**
 * Grounding & Electrical Fundamentals — pins for audit pass 2 on 2026-12-14
 * (second run), fixer FG-B: Lessons 5 to 8 and the Lesson 7 drawing.
 * Findings: PASS2B_G2-B.
 *
 *   G2-B-001   Lesson 8 "Susceptible system": the caption says what the drawing
 *              shows. Until 2026-12-15 that was "the outside wiring only"; the
 *              owner's answer C5 then drew pin 1 into an AUDIO CIRCUIT box, so
 *              the caption now names that box (the old sentence had become false);
 *   G2-B-002   Lesson 6 guide step 2: NOTICE names the RESIDUAL readout, not
 *              a change on the output trace;
 *   G2-B-003   Lesson 5 guide steps 2 and 3 light their own card only;
 *   G2-B-004   Lesson 7: the mic's fixed label reads RUNS ON PHANTOM, and it
 *              is narrower than the label it replaced;
 *   G2-B-005   Lesson 8 "Radio interference": the caption names the noise;
 *   G2-B-006   Lesson 6 IMPEDANCE-BALANCED: the caption covers MISMATCH above
 *              0 % too;
 *   G2-B-008   Lesson 5: the drawing's caption names the middle panel;
 *   G2-B-009   Lesson 8 KEY: no scenario numbers;
 *   G2-B-010   Lesson 6 KEY: the noise line is true for one conductor too.
 *
 * Not pinned here: G2-B-007 (the screen-guide line belongs to another file
 * set; the banner is held).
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

const L: Record<number, AnyRec> = {};
for (const n of [5, 6, 7, 8]) {
  const nn = String(n).padStart(2, '0');
  L[n] = (await import(`${G}data/lesson${nn}.ts`))[`LESSON_${nn}`];
}
const { oswaldWidth } = await import(`${G}art/sharedB/textWidth.ts`);

const stateOf = (n: number, id: string): AnyRec => L[n].interaction.states.find((s: AnyRec) => s.id === id);
const stepOf = (n: number, id: string): AnyRec => L[n].walkthrough.find((s: AnyRec) => s.id === id);
const anchors = (a: string | string[]): string[] => (Array.isArray(a) ? a : [a]);
const has = (text: string, want: string, where: string) => assert.ok(text.includes(want), `${where}: missing “${want}”`);
const gone = (text: string, old: string, where: string) => assert.ok(!text.includes(old), `${where}: still says “${old}”`);

describe('Grounding pass 2 (second run), Lesson 5', () => {
  it('G2-B-003: guide steps 2 and 3 light the card their words name, and nothing on another card', () => {
    assert.deepEqual(anchors(stepOf(5, 'escalate_exposed').anchor), ['ge.05.card_exposed']);
    assert.deepEqual(anchors(stepOf(5, 'verdict_class2').anchor), ['ge.05.card_class2']);
    // Step 1 is on the first card, whose own choice list carries ge.05.verdict.
    assert.deepEqual(anchors(stepOf(5, 'verdict_crushed').anchor), ['ge.05.card_crushed', 'ge.05.verdict']);
    // The Tour card THE VERDICT still points at it.
    assert.equal(L[5].tour.find((t: AnyRec) => t.id === 't_verdict').anchor, 'ge.05.verdict');
  });

  it('G2-B-008: the caption of the drawing names the path panel between the devices and the inspection points', () => {
    const c: string = L[5].figure.caption;
    has(
      c,
      'Under them, one simple path from a source to a load: line (L) out, neutral (N) back, protective earth (PE) from the metal chassis, and a dashed leakage path that does not return on neutral. At the bottom, INSPECT FIRST: four numbered points on a cord (1 jacket, 2 plug pins, 3 connector body, 4 rating label), then the three verdicts: KEEP, REMOVE and ESCALATE.',
      'L5 caption',
    );
    gone(c, 'Below them, a row of inspection points', 'L5 caption');
    // Every part the caption now names has its KEY line.
    // (Checker C2B-06: `includes('L')` on the joined key could not fail; each letter must start its own line.)
    const key: string[] = L[5].figure.key;
    for (const word of ['L', 'N', 'PE']) assert.ok(key.some((k) => k.startsWith(`${word} — `)), `L5 KEY has no line for “${word}”`);
    assert.ok(key.some((k) => /eakage/.test(k)), 'L5 KEY has no leakage line');
  });
});

describe('Grounding pass 2 (second run), Lesson 6', () => {
  it('G2-B-002: guide step 2 points at the RESIDUAL readout, which the step itself lights', () => {
    const s = stepOf(6, 'mismatch_5');
    assert.equal(s.notice, 'RESIDUAL now reads 5 %: a small part of the noise is left in the output, and a little of it would be heard.');
    gone(JSON.stringify(L[6].walkthrough), 'now shows on the output trace', 'L6 guide');
    assert.ok(s.notice.length <= 200, `NOTICE is ${s.notice.length} characters`);
    // The number in the words is the number the step asks for.
    assert.equal(s.target.value, '5');
    assert.ok(anchors(s.anchor).includes('ge.06.output'));
  });

  it('G2-B-006: the IMPEDANCE-BALANCED caption says what happens at 0 % and above 0 %', () => {
    const c: string = stateOf(6, 'imp_balanced').caption;
    has(
      c,
      'so with MISMATCH at 0 % noise arrives equally on both legs and the output is s alone. Above 0 %, V+ picks up a little more noise, and RESIDUAL shows the share that is left.',
      'L6 imp_balanced',
    );
    gone(c, 'so noise still arrives equally.', 'L6 imp_balanced');
    has(c, 'This is a balanced line, not an unbalanced one.', 'L6 imp_balanced');
  });

  it('G2-B-010: the KEY line for n is true with one signal conductor as well as two', () => {
    const key: string[] = L[6].figure.key;
    assert.ok(key.includes('n — noise picked up along the cable'));
    gone(key.join(' | '), 'the same on both conductors', 'L6 KEY');
    gone(key.join(' | '), 'induced noise', 'L6 KEY');
    // The balanced-line fact is still taught, in the caption of the drawing.
    has(L[6].figure.caption, 'plus the same noise', 'L6 caption');
  });
});

describe('Grounding pass 2 (second run), Lesson 7', () => {
  const scene = code(`${GP}art/shields/scene.tsx`);

  it('G2-B-004: the mic is labelled by what it runs on, not as powered', () => {
    assert.match(scene, />\s*RUNS ON PHANTOM\s*<\/Lbl>/);
    gone(scene, 'PHANTOM-POWERED', 'shields scene');
    // The status word beside it is still the one that says powered or not.
    assert.match(scene, /\{powered \? 'POWERED' : 'NO POWER'\}/);
  });

  it('G2-B-004: the new label is no wider than the old one, and fits its 94-unit box at the scene\'s text size', () => {
    // scene.tsx: fs = 9.5 × text scale; a `label` face Lbl adds 0.5 pt of letter spacing.
    assert.match(scene, /const fs = 9\.5 \* ts;/);
    assert.match(scene, /width=\{Wt\(94\)\}>\s*RUNS ON PHANTOM/);
    const now = oswaldWidth('RUNS ON PHANTOM', 9.5, 0.5);
    const was = oswaldWidth('PHANTOM-POWERED', 9.5, 0.5);
    assert.ok(now < was, `${now} is not under ${was}`);
    assert.ok(now <= 94 * 0.85, `${now.toFixed(2)} pt needs a drawing scale over 0.85`);
  });
});

describe('Grounding pass 2 (second run), Lesson 8', () => {
  it('G2-B-001: “Susceptible system” says what the drawing shows (pin 1 into the AUDIO CIRCUIT box, owner answer C5)', () => {
    const c: string = stateOf(8, 's2_susceptible').caption;
    has(c, 'so shield current gets into the audio. The drawing shows pin 1 running into the AUDIO CIRCUIT box inside the powered speaker. On “Healthy balanced system” pin 1 goes straight to the chassis. Modeled hum: audible,', 'L8 s2_susceptible');
    assert.ok(!c.includes('looks the same as on'), 'the old sentence is false since the C5 redraw');
    // The scenario it names is a real choice, by its own label.
    assert.ok(L[8].interaction.states.some((s: AnyRec) => s.label === 'Healthy balanced system'));
  });

  it('G2-B-005: “Radio interference” names its noise and what the isolator does to it', () => {
    const c: string = stateOf(8, 's5_rf').caption;
    has(c, 'Modeled noise: radio buzz, which the isolator does not lower.', 'L8 s5_rf');
    gone(c, 'unchanged by isolation', 'L8 s5_rf');
  });

  it('G2-B-009: no KEY line carries a scenario number', () => {
    const key: string[] = L[8].figure.key;
    for (const line of ['Line-level isolator', 'Laptop on its charger — second path', 'Radio transmitter']) assert.ok(key.includes(line), `KEY has no line “${line}”`);
    for (const line of key) assert.doesNotMatch(line, /scenario/i);
    // The choices are named, never numbered, anywhere in the lesson's words.
    assert.doesNotMatch(JSON.stringify(L[8]), /scenario \d/i);
  });
});
