// Pass 2 again, on Fable (night of 2026-12-14 / 15): the lead's own small fixes.
// wording updated 2026-12-24, text audit
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');

describe('Grounding Lesson 10: on A the clean program is described, never the picked noise', () => {
  it('the read-aloud line says "broadband" only on B (the drawing already guarded this)', () => {
    const scene = src('src/screens/lab/grounding/art/humScope/scene.tsx');
    assert.match(scene, /: st\.ab === 'b' && a\.recipe\.broadband \? 'No single peak: broadband\.' : 'No steady noise peak\.'/);
    assert.doesNotMatch(scene, /\.` : a\.recipe\.broadband \? 'No single peak/);
  });
  it('the SOUND control note says where the symptom and peak list show', () => {
    const l10 = src('src/screens/lab/grounding/data/lesson10.ts');
    assert.ok(l10.includes("note: 'Tap to pick one of the nine sounds. On B, each sound shows its written symptom and peak list.'"));
    // never said of A, in the first wording or in today's
    assert.doesNotMatch(l10, /(one per sound|nine sounds)\. Each (sound )?shows its written symptom/);
  });
});

describe('a quote inside a quote is printed in single marks (never two closing quotes in a row)', () => {
  it('the three lines that name a Lesson 13 card', () => {
    const l13 = src('src/screens/lab/safety/data/lesson13.ts');
    assert.ok(l13.includes("do: 'Open “Manager: ‘Just move that console yourself’”.'"));
    assert.ok(l13.includes("do: 'Open “Coworker: ‘Ready to power the amps?’”.'"));
    assert.ok(src('src/screens/lab/safety/safetyScreenGuidesB.ts').includes('Open “Coworker: ‘Ready to power the amps?’” and follow the CLOSED LOOP'));
    for (const f of ['data/lesson13.ts', 'safetyScreenGuidesB.ts']) assert.ok(!src(`src/screens/lab/safety/${f}`).includes('””'), f);
  });
});

describe('Safety Lesson 12, guide step 4: the NOTICE is true before and after the card is answered', () => {
  it('says what the clock reads in both states', () => {
    const l12 = src('src/screens/lab/safety/data/lesson12.ts');
    assert.ok(l12.includes("notice: 'The THUNDER CLOCK reads 20 MIN until this card is answered correctly. Then it reads BACK TO 0.'"));
    assert.ok(!l12.includes('Answer the card correctly and the clock goes BACK TO 0.'));
  });
});

describe('Recording Studio plan: the words put the cable channel where the plan draws it', () => {
  it('the booth-door object no longer says the channel is beside the door (it is drawn along the bottom wall)', () => {
    const env = src('src/screens/lab/safety/data/environments.ts');
    assert.ok(env.includes('There is a cable channel along the base of the wall nearby.'));
    assert.ok(!env.includes('along the wall beside the door'));
  });
});

describe('Safety Lesson 2, THE DAY IN WORDS: curly quote marks in the below-range line', () => {
  it('the line a QUIET BREAK prints uses “ ”, never straight marks', () => {
    const page = src('src/screens/lab/safety/pages/SafetyLesson02Page.tsx');
    assert.ok(page.includes('That is below the model’s range, so the model counts no dose. It does not mean “no risk”.`'));
    assert.ok(!page.includes('"no risk"'));
  });
});
