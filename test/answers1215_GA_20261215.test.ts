/**
 * Owner answers of 2026-12-15 (tap choices), fixer GA: Grounding words in the
 * lesson data and the guide text files.
 *
 *   C9   Lesson 1 pilot sentence: brackets, not long dashes. The four Lesson 9
 *        route card titles: a colon. KEY labels keep their dash (a separator).
 *   T9   Lesson 8: the meter word quoted by the lesson's guide step and by the
 *        screen guide is SOME HUM REMAINS (the word is printed by
 *        engine/hum.ts, which is outside this fixer's files: see the lead's
 *        pin for the engine).
 *   T10  Lesson 2, "Unplugging while current is flowing": the softer wording
 *        (audit pass 2, G2-020). Ordinary C13 / C14 cords are no longer called
 *        "not rated". Still on the electrical reviewer's list.
 *
 * Source is read as text (line endings normalised) or imported from pure data.
 */
// wording updated 2026-12-24, text audit
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = join(import.meta.dirname, '..');
const GP = 'src/screens/lab/grounding/';
const code = (rel: string) => readFileSync(join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n');
const load = (rel: string) => import(pathToFileURL(join(ROOT, rel)).href);

type AnyRec = Record<string, any>;
const { LESSON_01 } = (await load(`${GP}data/lesson01.ts`)) as AnyRec;
const { LESSON_02 } = (await load(`${GP}data/lesson02.ts`)) as AnyRec;
const { LESSON_08 } = (await load(`${GP}data/lesson08.ts`)) as AnyRec;
const { LESSON_09 } = (await load(`${GP}data/lesson09.ts`)) as AnyRec;

/** Every string in a value, however deep. */
function strings(v: unknown, out: string[] = []): string[] {
  if (typeof v === 'string') out.push(v);
  else if (Array.isArray(v)) for (const x of v) strings(x, out);
  else if (v && typeof v === 'object') for (const x of Object.values(v)) strings(x, out);
  return out;
}

describe('C9 · Lesson 1: the pilot sentence uses brackets (owner 2026-12-15)', () => {
  const src = code(`${GP}data/lesson01.ts`);
  it('the sentence, whole, with nothing else changed', () => {
    assert.ok(
      src.includes(
        "'Every cable in an audio system carries electricity, from a tiny microphone signal to wall power. Four plain ideas (voltage, current, resistance and power) explain why some connections carry only a small sound signal and others can injure people.',",
      ),
    );
    assert.ok(!src.includes('Four plain ideas —'));
    assert.ok(strings(LESSON_01).some((s) => s.includes('Four plain ideas (voltage, current, resistance and power) explain')));
  });
  it('KEY labels keep their dash: it separates a symbol from its name', () => {
    for (const k of ['V — voltage (volts)', 'I — current (amperes)', 'R — resistance (ohms, Ω)', 'P — power (watts)']) assert.ok(LESSON_01.figure.key.includes(k), k);
  });
});

describe('C9 · Lesson 9: the four route titles use a colon (owner 2026-12-15)', () => {
  const titles: string[] = LESSON_09.interaction.cards.map((c: AnyRec) => c.title);
  it('the four titles, word for word', () => {
    assert.deepEqual(
      titles.filter((t) => t.startsWith('Route ')),
      ['Route A: along the lighting feeder', 'Route B: a separate path', 'Route C: one short crossing', 'Route D: beside the dimmer rack'],
    );
  });
  it('no card title carries a long dash any more', () => {
    for (const t of titles) assert.ok(!t.includes('—'), t);
  });
  it('the KEY lines for the routes are labels and keep their dash', () => {
    for (const k of ['Route A — parallel to the feeder', 'Route B — separate path', 'Route C — short right-angle crossing', 'Route D — beside the dimmer rack'])
      assert.ok(LESSON_09.figure.key.includes(k), k);
  });
  it('the three route card sentences of open question R2 are untouched', () => {
    const src = code(`${GP}data/lesson09.ts`);
    assert.ok(src.includes('The mic line runs right next to a busy lighting power feeder for most of the stage width.'));
    assert.ok(/short path runs right alongside a dimmer rack/.test(src));
    assert.ok(/moves away from it/.test(src));
  });
});

describe('T9 · Lesson 8: the guide lines quote SOME HUM REMAINS (owner 2026-12-15)', () => {
  it('the lesson’s own guide step', () => {
    const step = LESSON_08.walkthrough.find((s: AnyRec) => s.id === 'tap_second_path');
    assert.equal(
      step.notice,
      'A laptop on its charger adds a new loop through its USB cable. LOOP PATHS goes from NONE to 1, and the meter rises from NEGLIGIBLE to SOME HUM REMAINS.',
    );
  });
  it('the screen guide (two lines)', () => {
    const g = code(`${GP}groundingScreenGuidesB.ts`);
    assert.ok(g.includes("'A second path or a radio brings noise back: SOME HUM REMAINS or RADIO BUZZ.',"));
    assert.ok(g.includes("'Pick Second signal path: the arrows trace the USB loop, and the meter reads SOME HUM REMAINS.',"));
  });
  it('the old word is in no lesson data file and no guide text file', () => {
    for (const f of ['data/lesson08.ts', 'groundingScreenGuidesA.ts', 'groundingScreenGuidesB.ts', 'groundingScreenGuidesC.ts', 'pages/groundingGuides.ts'])
      assert.ok(!code(GP + f).includes('LOWER HUM'), f);
  });
});

describe('T10 · Lesson 2: unplugging while current flows, the softer wording (owner 2026-12-15)', () => {
  const d = LESSON_02.details.find((x: AnyRec) => x.title === 'Unplugging while current is flowing');
  it('the two lines of the detail', () => {
    assert.deepEqual(d.body, [
      'Many locking stage power connectors are not rated to be connected or disconnected while current flows. Some locking models are rated for it. Pulling any power connector while current flows can make a spark that wears the contacts and can send a loud pop through the system.',
      'Only the documentation for that exact product can tell you whether it is rated to be unplugged while current flows. The connector’s shape cannot. As a beginner, always switch the equipment off first.',
    ]);
  });
  it('ordinary C13 / C14 cords are no longer called “not rated”', () => {
    const src = code(`${GP}data/lesson02.ts`);
    assert.ok(!src.includes('Most appliance couplers'));
    assert.ok(!/C13 \/ C14 cords[^.]*not rated/.test(src));
  });
});
