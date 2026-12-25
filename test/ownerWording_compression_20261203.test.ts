/**
 * COMPRESSION GUIDE: THE OWNER'S WORDING IS LOCKED (owner 2026-12-03, evening).
 *
 * What happened. The owner corrected the guide's cards line by line on the morning of 2026-12-03. That afternoon the
 * sound event became a note with a loud start and a held part, and to make room for the new facts inside the
 * 200-character cards, three of his corrected cards were rewritten: his words were dropped ("lower in volume, shown
 * smaller on OUT"; "the more the sound is turned down") and whole sentences became fragments ("GR PEAK: the deepest
 * dip.", "Lower, GR dips deeper, to the FULL GR line."). He found it at card 1 the same evening:
 *   "you changed text AGAIN! and it reads wrong AGAIN!. I fixed this text before- it read correct."
 *   "WHY MUST WE GO IN CIRCLES"
 *   "stop ... changin good things for bad"
 *
 * THE RULE THIS FILE ENFORCES (rulebook 64):
 *   1. A line marked OWNER below is the owner's own correction, or a line he read and passed. It changes ONLY on a new
 *      instruction from him, quoted next to the line. Never because a model, a number budget or a new fact "needs room".
 *   2. A new fact gets a card of its own, or goes into a line marked NEW. It is never squeezed into an OWNER line.
 *   3. A line marked NEW was written after his last review. It may be improved, and every change to one is listed
 *      in the report to the owner, old next to new, with the reason.
 *   4. No line is ever shortened into fragments to fit a limit. If it does not fit, it is two cards.
 * The other Compression tests pin today's words too; this file is the one that says WHOSE words they are.
 */
// wording updated 2026-12-25, owner "Approve all"
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier)) {
      const candidate = new URL(specifier + '.ts', context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const { COMPRESSION_WALK } = await import('../src/screens/lab/walks/compressionWalk.ts');
const { LAB_LESSONS } = await import('../src/features/lab/guidedLessons/content.ts');
const walk = COMPRESSION_WALK!;
const steps = LAB_LESSONS.compression.steps as { do: string; notice: string; why: string }[];
const card = (id: string) => walk.tour.find((c) => c.id === id)!.line;

/** OWNER: his own correction (the quote), or a line he read and passed on 2026-12-03 (commit 6b291eea). */
const OWNER_CARDS: Record<string, { line: string; owner: string }> = {
  display: {
    line: 'On the display, each sound event goes IN, through COMP, and OUT. Over the dashed THRESH (THRESHOLD) line it is turned down: lower in volume, shown smaller on OUT.',
    owner: '"NOTHING is slowing down. it is being turned down in level." · "so it comes out lower in volume, shown smaller in the display" · "sound event", never "burst"',
  },
  gr: {
    line: 'The GR (GAIN REDUCTION) graph and the GR meter start at 0 dB (decibels): nothing turned down. The deeper they dip, the more the sound is turned down. GR PEAK is the deepest dip.',
    owner: '"explain 0dB so then the Deeper means more makes sense" · "It should be the more the sound is turned down." · "remove under OUT"',
  },
  readouts: {
    line: 'The readouts show THRESH (THRESHOLD), RATIO and GR: the level where the compressor starts, how hard it turns the sound down, and how much it is turning it down now. Long-press one for its lesson.',
    owner: 'read and passed 2026-12-03',
  },
  thresh: {
    line: 'THRESH is the level where the compressor starts turning loud parts down. Drag the slider from −50 to −10 dB. The lower the dashed line, the more is turned down: the GR graph dips deeper.',
    owner: 'read and passed 2026-12-03',
  },
  ratio: {
    line: 'RATIO sets how hard the compressor turns down what goes over THRESH. 1:1 turns nothing down. Drag the RATIO slider from 1:1 to 20:1. At 20:1, loud parts come out just over THRESH, shown near its line.',
    owner: '"at 20:1 setting, the waveform up top should not be going past the threshold level" · read and passed 2026-12-03 · last sentence changed on his word 2026-12-06 ("Yes, apply them", rule 74: say what is heard). Was: "At 20:1 the sound comes out near the dashed THRESH line." · last sentence changed again, owner 2026-12-25, "Approve all". Was: "At 20:1 the loud parts sound just over THRESH, shown near its line."',
  },
  env: {
    line: 'Tap SPEED. Two rows of settings open. Pick ATTACK 0.5 ms FAST, 5 ms, 50 ms PUNCH or 100 ms (milliseconds). Pick RELEASE 30, 120 or 500 ms. They set how fast the volume drops and returns (GR graph).',
    owner: 'unchanged since his 2026-12-03 review, except 25 ms PUNCH became 50 ms PUNCH on his word (owner 2026-12-05: "25ms is not letting tranisetn pass", picked "PUNCH = 50 ms")',
  },
  makeup: {
    line: 'MAKEUP turns the sound up after the compressor. At 0 dB (decibels) it adds nothing. Drag the MAKEUP slider to +12 dB. The sound event comes out louder, shown bigger, but the GR graph stays the same.',
    owner: 'unchanged since his 2026-12-03 review',
  },
  src: {
    line: 'Tap SOURCE. A row of settings opens. Pick SOUND EVENT 1 kHz (kilohertz), CLICK 120, SINE 440 Hz (hertz) or PINK NOISE. At IN, each peaks near −20 dBFS (decibels relative to full scale).',
    owner: 'unchanged since his 2026-12-03 review',
  },
  play: {
    line: 'Tap the play button at the top to hear the compressor; tap it again to stop. While it plays, the GR readout and GR meter are measured. When it stops, they show MODEL: worked out from the settings.',
    owner: 'unchanged since his 2026-12-03 review, except the last sentence, owner 2026-12-25, "Approve all". Was: "While it plays, the GR readout and the GR meter are measured; stopped, they show the MODEL."',
  },
};

/** NEW: written after his last review. Not yet read by the owner. A change here is reported to him, old next to new. */
const NEW_CARDS: Record<string, string> = {
  event: 'Each sound event is one note. On IN, before the compressor, it has three parts: a short loud start first, then a quieter held part, shown smaller, then a fade at the end.',
  peak: 'The dotted ORIGINAL PEAK line shows how high the loud start reached on IN. On OUT the loud start is lower in volume, shown smaller. The gap between the two is how much quieter the loud start is heard.',
  knee: 'HARD KNEE means there is no in-between. Just under THRESH, the compressor aims to turn nothing down. Just over THRESH, it aims for the full RATIO.',
};

/** The THRESH, RATIO and MAKEUP steps (now 4 to 6) are unchanged since his review (OWNER), except the NOTICE of steps 4 and 5,
 *  changed on his word 2026-12-06 ("Yes, apply them", rule 74). Was: 'At −30 dB, GR stays at about 6 dB. At −20 dB it falls to 0.0.'
 *  and 'GR reads about 4, 6, 7, then 8 dB. It never passes 10 dB, the amount the tone goes over THRESH.' Steps 1 and 2 follow the
 *  note he chose that afternoon (NEW). Step 3, RELEASE, was added on his word that evening ("Yes, add it"): NEW. */
const OWNER_STEPS: Record<number, { do: string; notice: string; why: string }> = {
  4: {
    do: 'Tap SPEED and, under ATTACK, pick 5 ms. Then set SOURCE to SINE 440 Hz, the RATIO slider to 4:1 and THRESH to −30 dB. Then drag THRESH up to −20 dB.',
    notice: 'At THRESH −30 dB, GR stays at about 6 dB: the tone is heard about 6 dB quieter. At THRESH −20 dB, GR falls to 0.0: the tone is heard at full volume, not turned down.',
    why: 'The tone’s loudest moments are near −20 dBFS. With THRESH at −20 dB, nothing goes over it, so the compressor turns nothing down.',
  },
  5: {
    do: 'Drag THRESH back down to −30 dB. Then drag the RATIO slider to 2:1, 4:1, 8:1, then 20:1, stopping at each one.',
    notice: 'GR reads about 4, 6, 7, then 8 dB: at each higher RATIO the tone is heard a little quieter. GR never passes 10 dB, the amount the tone’s peaks go over THRESH.',
    why: 'A higher RATIO turns down more of the part that goes over THRESH. But it can only turn down that part, so GR never passes 10 dB. At ATTACK 5 ms it stops near 8 dB, because the compressor reads the tone’s level a little under its peaks.',
  },
  6: {
    do: 'Drag the MAKEUP slider up to +6 dB.',
    notice: 'The sound comes out louder, shown bigger on OUT, but GR stays the same.',
    why: 'MAKEUP turns the sound up after the compressor. It changes how loud you hear it, not how much is turned down.',
  },
};
const OWNER_DO = {
  // Changed on his word 2026-12-05 ("fix the Compression step 1 too"). Was: 'Tap SOURCE and pick SOUND EVENT 1 kHz from its row of settings. Then tap the play button at the top to play it.'
  1: 'Tap the play button at the top to play the sound event.',
  // 2026-12-05 on his word (owner 2026-12-05: "25ms is not letting tranisetn pass", picked "PUNCH = 50 ms"). Was: '... pick 25 ms PUNCH, then 0.5 ms FAST.'
  2: 'Tap SPEED and, under ATTACK, pick 50 ms PUNCH, then 0.5 ms FAST.',
};
/** The RELEASE step: every line of it is NEW (the owner asked for the step; he has not read its words). */
const NEW_RELEASE_STEP = {
  do: 'Tap SPEED and, under RELEASE, pick 500 ms. Watch one sound event go through. Then pick 30 ms.',
  notice: 'At RELEASE 500 ms, the GR graph climbs back slowly: the compressor keeps turning the sound down for longer. So the held part is heard lower in volume than at RELEASE 30 ms, shown smaller on OUT.',
  why: 'RELEASE sets how fast the compressor stops turning the sound down. At RELEASE 500 ms, the GR from the loud start is still there when the held part comes, so the held part is turned down more than the 9 dB it gets at RELEASE 30 ms.',
};
const NEW_STEPS: Record<number, { notice: string; why: string }> = {
  1: {
    notice: 'GR PEAK reads 15.0 dB: the GR graph dips deepest at the loud start, so the loud start is turned down the most. On OUT, the whole sound event is heard lower in volume, shown smaller than on IN.',
    why: 'At RATIO 4:1, every 4 dB over THRESH comes out as 1 dB over. The loud start is 20 dB over and is turned down 15 dB. The held part is 12 dB over and is turned down 9 dB. Loud and quiet parts come out closer together.',
  },
  2: {
    notice: 'At ATTACK 50 ms PUNCH, the loud start is shown tall on OUT: it sounds loud before compression begins. At ATTACK 0.5 ms FAST, the loud start is shown small on OUT: it is compressed almost immediately.',
    why: 'The ATTACK time begins when the sound goes over THRESH. It sets how fast the compressor turns the sound down. At ATTACK 50 ms, the loud start gets through before it is turned down. On a drum, that strong start is called punch.',
  },
};

describe('1. the cards the owner corrected or passed read exactly as he left them', () => {
  for (const [id, { line, owner }] of Object.entries(OWNER_CARDS)) {
    it(`OWNER · ${id}: unchanged (${owner})`, () => {
      assert.equal(card(id), line, `The "${id}" card is the owner's wording. Change it only on a new instruction from him, quoted in this file. A new fact goes on its own card.`);
    });
  }
  it('OWNER · the opening card and the end card', () => {
    assert.equal(walk.walkIntro!.learn, 'How a compressor turns only the loud parts down, and how fast it grabs and lets go.');
    assert.equal(walk.walkIntro!.next, 'You’ll set the compressor yourself and see each change as it happens.');
    assert.equal(walk.freePlay, 'You’ve tried every control. Play freely.');
  });
  it('OWNER · steps 4, 5 and 6 (THRESH, RATIO, MAKEUP), and the DO of steps 1 and 2', () => {
    for (const [n, s] of Object.entries(OWNER_STEPS)) assert.deepEqual(steps[Number(n) - 1], s, `step ${n}`);
    for (const [n, d] of Object.entries(OWNER_DO)) assert.equal(steps[Number(n) - 1].do, d, `step ${n} DO`);
  });
});

describe('2. the lines written after his last review are listed as NEW, so a change to one is seen and reported', () => {
  it('NEW · the three cards he has not read yet (the FULL GR card was removed on his word, 2026-12-04)', () => {
    for (const [id, line] of Object.entries(NEW_CARDS)) assert.equal(card(id), line, id);
  });
  it('NEW · the NOTICE and WHY of steps 1 and 2 (the note he chose: "Real ADSR, true GR")', () => {
    for (const [n, s] of Object.entries(NEW_STEPS)) {
      assert.equal(steps[Number(n) - 1].notice, s.notice, `step ${n} NOTICE`);
      assert.equal(steps[Number(n) - 1].why, s.why, `step ${n} WHY`);
    }
  });
  it('every card of the guide is on one list or the other: a new card cannot arrive unlisted', () => {
    const listed = [...Object.keys(OWNER_CARDS), ...Object.keys(NEW_CARDS)].sort();
    assert.deepEqual(walk.tour.map((c) => c.id).sort(), listed);
    assert.equal(steps.length, 6);
  });
  it('NEW · step 3, RELEASE (owner 2026-12-03: "Yes, add it"): its DO, NOTICE and WHY', () => {
    assert.deepEqual(steps[2], NEW_RELEASE_STEP);
    assert.match(steps[2].notice, /lower in volume than at RELEASE 30 ms, shown smaller on OUT/, 'quieter is said with its picture, and "than what"');
  });
});

describe('2b. the rule is written down where the next builder reads it', () => {
  it('rulebook 64: the owner’s wording is locked; a new fact gets its own card; the changed lines are reported old next to new', async () => {
    const { readFileSync } = await import('node:fs');
    const book = readFileSync(new URL('../docs/walkthrough/CALLOUT_RULEBOOK.md', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    assert.match(book, /64\. \*\*The owner's wording is locked; a new fact gets its own card\.\*\*/);
    assert.match(book, /changes ONLY on a new instruction from him/);
    assert.match(book, /never shorten a sentence into fragments to fit a limit/);
    assert.match(book, /give him the list of changed lines, old next to new, with the reason for each/);
  });
});

describe('3. his corrections stay corrected, in every card and step', () => {
  const all = [walk.walkIntro!.learn, walk.walkIntro!.next, ...walk.tour.map((c) => c.line), ...steps.flatMap((s) => [s.do, s.notice, s.why]), walk.freePlay];
  const never: [RegExp, string][] = [
    [/slow(ed)? (down|motion)/i, '"NOTHING is slowing down. it is being turned down in level."'],
    [/\bbursts?\b/i, '"I still do not like the word Burst ... The term should be the sound event"'],
    [/under OUT|at the right/i, '"remove under OUT it is visibly highlighted"'],
    [/starts loud|drops to a quieter|then fades\b/i, '"It starts loud, drops to a quieter held part, then fades ... THIS READ WRING NOW" (it reads as the compressor acting)'],
    [/stands tall|flattened|sharp start/i, 'the fragments and loose words of the 2026-12-03 afternoon rewrite'],
    [/[→←↑↓]/, 'rule 33: no arrows in a sentence'],
  ];
  it('rule 74 (owner 2026-12-06: "what that means to the AUDIO!"): every line that says what is shown also says what is heard', () => {
    for (const t of all) {
      if (!/shown/.test(t)) continue;
      assert.match(t, /heard|sounds?|lower in volume|louder|quieter/, `a picture with no sound: ${t}`);
    }
    assert.match(steps[1].notice, /shown tall on OUT: it sounds loud before compression begins/);
    assert.match(steps[1].notice, /shown small on OUT: it is compressed almost immediately/);
  });
  it('none of the wordings he threw out is back', () => {
    for (const t of all) for (const [re, why] of never) assert.doesNotMatch(t, re, `${why}\n  in: ${t}`);
  });
  it('quieter or louder is said with its picture: "lower in volume, shown smaller" / "louder, shown bigger"', () => {
    assert.match(card('display'), /lower in volume, shown smaller on OUT/);
    assert.match(card('peak'), /lower in volume, shown smaller/);
    assert.match(steps[0].notice, /lower in volume, shown smaller than on IN/);
    assert.match(card('makeup'), /louder, shown bigger/);
    assert.match(steps[1].notice, /At ATTACK 0\.5 ms FAST, the loud start is shown small on OUT: it is compressed almost immediately/);
  });
  it('no card is a string of fragments: every sentence of a tour card has a verb-length body, no "LABEL: fragment."', () => {
    for (const c of walk.tour) {
      assert.doesNotMatch(c.line, /(?:^|\. )(?:[A-Z]{2,}(?: [A-Z]{2,})*): [a-z][^.]{0,45}\.(?: |$)/, `${c.id}: a label followed by a fragment`);
      assert.doesNotMatch(c.line, /(?:^|\. )(?:Lower|Higher|Deeper), /, `${c.id}: a one-word lead-in fragment`);
    }
  });
});
