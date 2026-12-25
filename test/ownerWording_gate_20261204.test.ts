/**
 * GATE GUIDE: THE OWNER'S FIRST CORRECTION OF A GATE LINE, AND THE REREAD HE ORDERED (owner 2026-12-04).
 *
 * The tour card "THE SOUND EVENT" read: "First comes a note, loud and shown tall; its short start is even louder."
 * His words:
 *   "its short part is even louder... "makes no sense because nothing has change it yet .... to say "even..."
 *   "CHECK ALL TEXT AGAIN FOR CORRECT GRAMMAR< SPPECH, CONTEXT  and errors similar to this"
 *
 * "Even louder" compares with something that made the note louder, and nothing had. Two earlier rounds of readers
 * graded every line for clarity and missed it, because the line is clear; it is the CONTEXT that is wrong.
 *
 * THE RULE THIS FILE ENFORCES (rulebook 71, with rulebook 64):
 *   1. The corrected card reads as below. It was corrected on his word and he has not read the new line yet, so
 *      it is marked CORRECTED, not OWNER. Once he passes it, it changes only on a new instruction from him.
 *   2. A word that compares or continues (even, back, too, also, quieter, smaller, each time ...) needs what it
 *      compares with, said or shown before it. The lines of the Gate lab that had no such reference are pinned
 *      here in their corrected form, each with what was wrong.
 *   3. A lesson entry, an "explain this screen" line, a caption and a quiz line are read on their own. None leans
 *      on another lab ("In Compression you saw ...").
 * The other Gate tests pin today's words too; this file says why these lines read as they do.
 */
// wording updated 2026-12-25, owner "Approve all"
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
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

const { GATE_WALK } = await import('../src/screens/lab/walks/gateWalk.ts');
const { LAB_LESSONS } = await import('../src/features/lab/guidedLessons/content.ts');
const { GATE_SCREEN_GUIDES } = await import('../src/screens/lab/gateScreenGuides.ts');
const { PRACTICE_LAB_CHECKS } = await import('../src/features/lab/understandingChecks.ts');

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const walk = GATE_WALK!;
const lesson = LAB_LESSONS.gate;
const steps = lesson.steps as { do: string; notice: string; why: string }[];
const card = (id: string) => walk.tour.find((c) => c.id === id)!.line;
const CFG = read('src/screens/lab/fxLabConfigs.tsx');
const GATE_CFG = CFG.slice(CFG.indexOf('const SRC_GATE_EVENT'), CFG.indexOf('export const GateLabScreen'));

/** Every string the learner can read in the Gate lab's guide, lesson, "explain this screen" pages and CHECK tab. */
function strings(x: unknown, out: string[] = []): string[] {
  if (typeof x === 'string') out.push(x);
  else if (Array.isArray(x)) for (const v of x) strings(v, out);
  else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) { out.push(k); strings(v, out); }
  return out;
}
const ALL = [...strings(walk), ...strings(lesson), ...strings(GATE_SCREEN_GUIDES), ...strings(PRACTICE_LAB_CHECKS.gate)];

describe('1. the card the owner corrected', () => {
  it('CORRECTED on his word, 2026-12-04 · THE SOUND EVENT: no "even louder"', () => {
    assert.equal(
      card('event'),
      'Each sound event has two parts. First comes a note, loud and shown tall. Its short start is loudest. Then comes a quiet part, shown smaller. It stands for the hum or room noise left after a note.',
    );
  });
  it('"even" is never used to compare, anywhere in the Gate lab', () => {
    const cmp = /\beven (louder|quieter|more|less|bigger|smaller|taller|lower|higher|deeper|faster|slower|longer|shorter|sooner|later)\b/i;
    for (const t of ALL) assert.doesNotMatch(t, cmp, `"even ..." compares with a change the reader has not seen\n  in: ${t}`);
    assert.doesNotMatch(GATE_CFG, cmp);
  });
});

describe('2. a word that compares or continues has its reference (rulebook 71)', () => {
  it('step 3: after −40 dB the pick of −20 dB makes the quiet part BIGGER, so the NOTICE says what it is smaller than', () => {
    // Was: "At −20 dB GENTLE, the quiet part comes out lower in volume, shown smaller: ..." (true against IN, but the
    // reader had just seen it smaller still at −40 dB, so the words described a change that did not happen).
    assert.equal(
      steps[2].notice,
      'At −20 dB GENTLE, the quiet part is turned down by 20 dB, shown smaller than on IN: GR PEAK reads 20.0 dB. At −70 dB SILENCE, it is gone from OUT: GR PEAK reads 70.0 dB. The note is as tall as on IN.',
    );
    // 2026-12-05 (four checks): "stays the same" had nothing said to compare with; the note is named against IN.
    // IN is lit with OUT while that NOTICE is up (rule 65).
    const s3 = walk.steps.find((s) => s.id === 'gate.range')!;
    assert.deepEqual(s3.noticeAnchor, ['gate.wave', 'gate.gr']);
  });
  it('"explain this screen", TRY THIS 1: no "each time" (the first pick, −20 dB, makes the quiet part louder than the opening −40 dB)', () => {
    assert.equal(
      GATE_SCREEN_GUIDES.explore.tryThis[0],
      'On SOUND EVENT 1 kHz with THRESH −35 dB, HOLD 0 ms and RLS 100 ms, try RANGE at −20, −40 and −70 dB: GR PEAK reads 20.0, 40.0, then 70.0 dB, and the quiet part on OUT gets quieter, shown smaller.',
    );
    for (const t of strings(GATE_SCREEN_GUIDES)) assert.doesNotMatch(t, /each time/);
  });
  it('"explain this screen": THRESH is never dragged "back" to a value it has not been at', () => {
    // Was: "Drag THRESH up to −20 dB and back down to −50 dB" (it opens at −35 dB).
    assert.match(GATE_SCREEN_GUIDES.explore.intro.start, /^Drag THRESH up to −20 dB, then down to −50 dB, and watch/);
    for (const t of strings(GATE_SCREEN_GUIDES)) assert.doesNotMatch(t, /back down to −50/);
  });
  it('"explain this screen": "quieter" is not said with nothing to compare with', () => {
    // Was: "the quiet part after it is quieter, shown smaller."
    assert.match(GATE_SCREEN_GUIDES.explore.seeing[0], /the quiet part after it is turned down, shown smaller\./);
  });
  it('LEARN page: nothing is "left" after it was said to be stopped', () => {
    // Was: "How hold stops chatter ..., and how a slower release softens the chatter that is left."
    // Last words changed from "makes each close gentler": owner 2026-12-25, "Approve all".
    assert.match(GATE_SCREEN_GUIDES.learn.teaches.join(' '), /How hold stops chatter when the level moves around the threshold, and why a slower release only makes the gate close more gently\./);
  });
  it('the tour: "too" is not used in two meanings in one sentence, and the sentence has its subject', () => {
    // Was: "Set too low, the quiet part gets through too. Set too high, the note is cut off."
    assert.match(card('thresh'), /If THRESH is too low, the quiet part also gets through\. If it is too high, the note is cut off\.$/);
  });
  it('"back" is used only where the reader has moved the control away from that value', () => {
    // The THRESH card asks for a drag, then (only if it was left elsewhere) "drag THRESH back to −35 dB".
    assert.match(walk.tour.find((c) => c.id === 'thresh')!.nextRequires![0].restore, /^Before NEXT, drag THRESH back to −35 dB/);
    // Step 2 leaves THRESH at −50 dB; step 3 starts "Drag THRESH back to −35 dB."
    assert.match(steps[1].do, /Then drag the slider down to −50 dB\.$/);
    assert.match(steps[2].do, /^Drag THRESH back to −35 dB\./);
  });
});

describe('3. a line read on its own leans on nothing outside it', () => {
  it('the lesson does not assume another lab was done first', () => {
    // Was: "In Compression you saw a compressor turn down sound above its threshold; ..."
    for (const t of ALL) assert.doesNotMatch(t, /\bIn (Compression|the Compression lab) you (saw|learned|heard)\b/i, t);
    assert.match(lesson.whatItIs, /A compressor turns down sound above its threshold\. A gate works on the other side of the threshold \(THRESH\): on sound below THRESH,/);
  });
  it('a quiz that says "threshold" does not answer with "the line"', () => {
    assert.match(GATE_CFG, /Opposite sides of the threshold: the compressor turns loud sound down;/);
    assert.doesNotMatch(GATE_CFG, /sides of the line/);
    const m2 = lesson.commonMistakes[1];
    assert.match(m2, /With THRESH too low, bleed and noise stay above it\./);
  });
  it('one name for one thing: sound (not signal) in the CHECK options, bleed (not leakage), HOLD and RLS (not "a minimum open time, a gentler close")', () => {
    for (const q of PRACTICE_LAB_CHECKS.gate) for (const o of q.options) assert.doesNotMatch(o, /\bsignal\b/i, o);
    for (const t of strings(GATE_SCREEN_GUIDES)) assert.doesNotMatch(t, /leakage/i, t);
    // owner 2026-12-25, "Approve all": "makes the gate close more gently" (was "makes each close gentler").
    assert.match(lesson.commonMistakes[2], /HOLD or hysteresis stops it; a slower RLS only makes the gate close more gently\.$/);
  });
  it('a quiz does not call a "fix" what its own explanation says does not stop the chatter', () => {
    // Owner ruling 2026-12-10: HOLD stops chatter; a longer RELEASE only makes the gate close more gently
    // (last words: owner 2026-12-25, "Approve all").
    const q = PRACTICE_LAB_CHECKS.gate.find((x) => x.id === 'chatter')!;
    assert.match(q.prompt, /\(chatter\)\. What stops it\?$/);
    assert.equal(q.correct, 'Add a HOLD longer than the wobbles');
    assert.match(q.explanation, /A longer release does not stop the flicker; it only makes the gate close more gently\./);
    assert.match(GATE_CFG, /on a fading note: chatter\. What stops it\?/);
    assert.doesNotMatch(GATE_CFG, /What fixes it\?/);
  });
});

describe('4. "it" and "this" have one owner', () => {
  it('the lines where "it" could be read as the wrong thing name the thing', () => {
    assert.equal(steps[1].do, 'Drag the THRESH slider up to −25 dB. Watch one sound event. Then drag the slider down to −50 dB.');
    assert.match(steps[5].notice, /HOLD 300 ms keeps the graph at 0 dB\.$/);
    assert.match(steps[5].why, /A HOLD longer than the dips keeps the gate open through them\.$/);
    assert.match(steps[3].why, /This stops the gate from closing in the middle of a sound that gets quieter for a moment\.$/);
    assert.match(card('readouts'), /how far the closed gate turns the sound down, and how much the sound is turned down right now\./);
    assert.match(card('play'), /While it plays, the GR readout and GR meter measure the gate\. When it stops, they show MODEL: worked out from the settings\.$/);
    assert.match(GATE_CFG, /RANGE sets how far down the graph goes when the gate is closed\./);
    assert.match(GATE_SCREEN_GUIDES.check.teaches.join(' '), /how RANGE changes what you hear when the gate closes\./);
  });
});

describe('5. the rule is written down where the next builder reads it', () => {
  it('rulebook 71 carries his words and the check', () => {
    const book = read('docs/walkthrough/CALLOUT_RULEBOOK.md');
    assert.match(book, /71\. \*\*A word that compares or continues needs its reference, said or shown BEFORE it\.\*\*/);
    assert.match(book, /makes no sense because nothing has change it yet/);
    assert.match(book, /even, still, again, back, too, also/);
  });
});
