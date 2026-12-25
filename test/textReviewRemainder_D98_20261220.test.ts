/**
 * D98 remainder (2026-12-20, owner "Do the remainder"): the shared slips of the
 * text review (K5, K6, K7, K10, K16, K17), the miking items skipped on 12-13
 * (05-9/05-11, 10-7/10-8) and the quiz rewordings (06-13 … 12-18), B13
 * "sideline", to match B10 and B12 (12-65). The non-miking items are pinned in
 * textReviewSkippedFixes_D98_20261220.test.ts.
 * (wording updated 2026-12-24, text audit)
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
function walk(dir: string, out: string[] = []): string[] {
  for (const n of readdirSync(join(ROOT, dir))) {
    const p = `${dir}/${n}`;
    if (statSync(join(ROOT, p)).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(n)) out.push(p);
  }
  return out;
}
const MIKING = [...walk('src/screens/lab/miking'), ...walk('src/screens/lab/micselect')].map((p) => ({ p, t: read(p) }));
const hits = (re: RegExp) => MIKING.filter((f) => re.test(f.t)).map((f) => f.p);
const L = 'src/screens/lab/miking/lessons';

describe('D98 remainder · K16: a pattern, a null or a beam changes with FREQUENCY, not "pitch"', () => {
  const gone: [string, RegExp][] = [
    ['patterns change with pitch', /patterns? changes? with pitch/i],
    ['line up every pitch', /line up every pitch/],
    ['evenly spaced pitches', /evenly spaced pitches/],
    ['at higher / low pitches (cone)', /At (higher|low) pitches/],
    ['changes with pitch, direction', /changes with pitch, direction/],
    ['in the upper pitches', /in the upper pitches/],
    ['mid and high pitches', /mid and high pitches/],
  ];
  for (const [name, re] of gone) it(`gone: ${name}`, () => assert.deepEqual(hits(re), []));
  it('the new words are there', () => {
    assert.ok(hits(/Real mics change shape with frequency/).length >= 1);
    assert.ok(hits(/HIGHER FREQUENCIES: IT BEAMS/).length >= 1);
    assert.ok(hits(/At higher frequencies, the middle of the cone/).length >= 1);
  });
});

describe('D98 remainder · shared slips', () => {
  it('K5: the polarity key reads "Nothing yet:", never "Not yet:"', () => {
    assert.deepEqual(hits(/'Not yet: match the levels/), []);
    assert.ok(hits(/'Nothing yet: match the levels/).length >= 5);
  });
  it('K6: the cymbal two-mic lines name opposite polarity, not "out of step"', () => {
    assert.deepEqual(hits(/start out of step/), []);
    assert.match(read(`${L}/i01aHiHat/lesson.ts`), /Why might they start in opposite polarity\?/);
  });
  it('K10: the order task says what happens when you tap too early, in plain words', () => {
    assert.deepEqual(hits(/tapped too early is answered with why/), []);
    assert.ok(hits(/If you tap a step too early, you are told why it has to wait\./).length >= 20);
  });
  it('K7: "desk" meaning the mixer reads "mixer" (furniture desks stay)', () => {
    for (const re of [/power from the desk/, /into a desk input/, /at the mixing desk/, /on the mixing desk/, /before the desk shows it/, /desk’s input meter/, /desk’s channel/])
      assert.deepEqual(hits(re), [], String(re));
    assert.ok(hits(/phantom power from the mixer/).length >= 1);
    assert.match(read(`${L}/b02NewsAnchor/copy.ts`), /the desk’s bounce/, 'the news desk is still a desk');
  });
  it('K17: a plural "facing" never meets the shared "stays" (owner AIM wording kept)', () => {
    assert.match(read(`${L}/i03cMaracas/copy.ts`), /facing: 'each head',/);
    assert.match(read(`${L}/i04Tambourine/copy.ts`), /facing: 'the ring of jingles',/);
    assert.match(read(`${L}/shared/smallperc/copy.ts`), /stays in front of the mic, a little off its axis/);
  });
});

describe('D98 remainder · miking items skipped on 12-13', () => {
  it('05-9/05-11: the POLARITY readout says "sides: −" (a mic beside the source, not over a head)', () => {
    assert.match(read('src/screens/lab/miking/pages/PTwoMic.tsx'), /sideFlip \? 'sides: −'/);
    assert.match(read('src/screens/lab/miking/mikingScreenGuides.ts'), /reads sides: − or rear lobe: −/);
    assert.deepEqual(hits(/'heads: −'/), []);
  });
  it('10-7/10-8: E07 says 23 cm everywhere, and 3:1 is three times the ROUNDED number (69 cm)', () => {
    const t = read(`${L}/e07SingerInstrument/lesson.ts`);
    assert.doesNotMatch(t, /guitar mic ~?22 cm/);
    assert.match(t, /const NEED = 30 \* cm\(/);
  });
  it('B13: the learner text says sideline, not touchline, to match B10 and B12 (12-65)', () => {
    const t = read(`${L}/b13FieldDiamond/copy.ts`) + read(`${L}/b13FieldDiamond/lesson.ts`);
    assert.doesNotMatch(t.replace(/^\s*(\*|\/\/).*$/gm, ''), /touchline/i);
  });
});

describe('D98 remainder · quiz rewordings (item rules kept)', () => {
  const cases: [string, string, string, RegExp][] = [
    ['06-13', 'm11Kit/lesson.ts', 'Nothing — a clamp is safer than a floor stand', /in each and all cases/],
    ['07-39', 'i12Gong/lesson.ts', 'One mic on the front and one on the back of the gong', /Two mics on either face/],
    ['08-5', 'shared/freereed/freeReedItems.ts', 'Lower the input gain or use a pad the manual allows; re-check', /or a pad its manual allows, and/],
    ['08-32', 'a11Accordion/lesson.ts', 'To move the air through the reeds', /'It moves the air through the reeds'/],
    ['09-13', 'c05bMandolin/lesson.ts', 'Yes: the f-holes are what make a mandolin bright', /in each case/],
    ['09-23', 'c10Harp/lesson.ts', 'The soundbox’s back, which a mic should not face', /must not be looked at by a mic/],
    ['11-24', 'f06Ambience/lesson.ts', 'The mic’s place, and permission', /'Where it is, and permission'/],
    ['11-50', 'f13RoomAcoustics/lesson.ts', 'It can: a vocal mic records an impulse response too', /a mic of whatever kind/],
    ['11-51', 'f13RoomAcoustics/lesson.ts', 'A real late reflection that this room has', /the room has in it/],
    ['11-52', 'f13RoomAcoustics/lesson.ts', 'A feature of the room to put in the report', /A strength of the room to be reported/],
    ['11-57', 'f15Machinery/lesson.ts', 'Authorized people, power locked off', /'Authorized people, isolated'/],
    ['12-16', 'b03FieldReporter/lesson.ts', 'Lower it, then move the mic closer and re-aim it', /close and re-aim the mic/],
    ['12-18', 'b03FieldReporter/lesson.ts', 'The handheld hears the guest too, but later', /'It reaches the handheld later, too'/],
  ];
  for (const [id, f, now, old] of cases)
    it(`${id}: ${now}`, () => {
      const t = read(`${L}/${f}`);
      assert.ok(t.split(`'${now}'`).length - 1 >= 2, `${id}: the option and its key/why both read the new words`);
      assert.doesNotMatch(t, old);
    });
  it('12-12: the voiceover headset keeps both hands available for the script ("free" stays out)', () => {
    const t = read(`${L}/b07Voiceover/model.ts`);
    assert.match(t, /both hands available for the script/);
    assert.doesNotMatch(t, /both hands left for the script/);
  });
});
