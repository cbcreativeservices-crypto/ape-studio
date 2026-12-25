/**
 * Grounding & Electrical Fundamentals — Lesson 10's LISTEN sound (Phase 5,
 * owner "Start Phase 5", 2026-11-29) — receipts.
 *
 *   1. the examples (audio/humExamples.ts): deterministic per key, 3–6 s at
 *      48 kHz, peak ≤ the limit and never NaN, fades from / to ~0 over at
 *      least 20 ms, DC removed, A / B the same program level, the 50 / 60 Hz
 *      region moves the hum peak;
 *   2. the player (audio/humPlayer.ts): the gate before every start, the
 *      fence around the load, the ceiling on the player, stops on blur /
 *      close / silenced, files freed on close;
 *   3. the page (pages/Lesson10Page.tsx): LISTEN is the only start; nothing
 *      plays in an effect or on a SOUND / REGION / A-B change (a change only
 *      stops); a declined gate says so in one line and never locks progress.
 */
// wording updated 2026-12-24, text audit
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
/** Source with comments stripped — a name in a comment proves nothing. */
const code = (p: string) =>
  read(p)
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');

const G = '../src/screens/lab/grounding/';
const GP = 'src/screens/lab/grounding/';
const EX = await import(`${G}audio/humExamples.ts`);
const HUM = await import(`${G}engine/hum.ts`);
const PLAYER = `${GP}audio/humPlayer.ts`;
const PAGE = `${GP}pages/Lesson10Page.tsx`;
const ALL: [string, 60 | 50, 'a' | 'b'][] = [];
for (const s of HUM.SOUND_IDS as string[]) for (const r of [60, 50] as const) ALL.push([s, r, 'b']);
ALL.push(['clean', 60, 'a']);

const peakOf = (x: Float32Array) => x.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
const meanOf = (x: Float32Array) => x.reduce((m, v) => m + v, 0) / x.length;

describe('1. the examples', () => {
  it('3–6 s at 48 kHz; fades of at least 20 ms; the limit is under 0 dBFS with headroom', () => {
    assert.equal(EX.EXAMPLE_SR, 48_000);
    assert.ok(EX.EXAMPLE_S >= 3 && EX.EXAMPLE_S <= 6);
    assert.equal(EX.EXAMPLE_N, EX.EXAMPLE_SR * EX.EXAMPLE_S);
    assert.ok(EX.FADE_MS >= 20);
    assert.ok(EX.EXAMPLE_PEAK_DBFS <= -6);
    for (const [s, r, ab] of ALL) assert.equal(EX.humExample(s, r, ab).length, EX.EXAMPLE_N, `${s} ${r} ${ab}`);
  });

  it('deterministic per key: a fresh render of the same recipe is sample-for-sample identical', () => {
    for (const [s, r, ab] of [['mains_hum', 50, 'b'], ['hiss', 60, 'b'], ['crackle', 60, 'b'], ['clean', 60, 'a']] as const) {
      const cached = EX.humExample(s, r, ab);
      const fresh = EX.shapeExample(HUM.humSignal(s, r, ab, 7, EX.EXAMPLE_N));
      assert.deepEqual(fresh, cached, `${s} ${r} ${ab}`);
      assert.equal(EX.humExample(s, r, ab), cached, 'cached');
    }
    assert.equal(EX.exampleKey('hiss', 50, 'b'), EX.exampleKey('hiss', 60, 'b'), 'region does not change hiss');
    assert.notEqual(EX.exampleKey('mains_hum', 50, 'b'), EX.exampleKey('mains_hum', 60, 'b'));
    assert.equal(EX.exampleKey('buzz', 50, 'a'), 'a');
  });

  it('the 1 s analysis buffers are unchanged by the longer renders (default length)', () => {
    assert.equal(HUM.humSignal('crackle', 60, 'b').length, HUM.HUM_N);
    assert.deepEqual(HUM.humSignal('crackle', 60, 'b'), HUM.humSignal('crackle', 60, 'b', 7, HUM.HUM_N));
  });

  it('peak ≤ the limit, never NaN, DC removed, and every example is audible (not silence)', () => {
    for (const [s, r, ab] of ALL) {
      const x = EX.humExample(s, r, ab);
      assert.ok(x.every((v: number) => Number.isFinite(v)), `${s}: finite`);
      const pk = peakOf(x);
      assert.ok(pk <= EX.EXAMPLE_PEAK + 1e-6, `${s} ${r} ${ab}: peak ${pk}`);
      assert.ok(pk > 0.05, `${s} ${r} ${ab}: audible (${pk})`);
      assert.ok(Math.abs(meanOf(x)) < 1e-3, `${s} ${r} ${ab}: mean ${meanOf(x)}`);
    }
  });

  it('fades: the first and last samples are ~0, the first and last 20 ms ramp, the middle does not', () => {
    const n20 = Math.round(0.02 * EX.EXAMPLE_SR);
    const n1 = Math.round(0.001 * EX.EXAMPLE_SR);
    for (const [s, r, ab] of ALL) {
      const x = EX.humExample(s, r, ab);
      const N = x.length;
      assert.ok(Math.abs(x[0]) < 1e-6 && Math.abs(x[N - 1]) < 1e-6, `${s}: ends at 0`);
      const head = peakOf(x.subarray(0, n1));
      const tail = peakOf(x.subarray(N - n1));
      const body = peakOf(x.subarray(EX.EXAMPLE_SR, 2 * EX.EXAMPLE_SR));
      assert.ok(head < 0.02 * body && tail < 0.02 * body, `${s} ${r} ${ab}: first / last 1 ms ${head} / ${tail} vs ${body}`);
      // still rising at 20 ms: the ramp is at least 20 ms long
      const g = 0.5 - 0.5 * Math.cos((Math.PI * n20) / EX.FADE_N);
      assert.ok(g < 1 && EX.FADE_N >= n20);
    }
  });

  it('A and B keep the same program level (one shared reference, not a per-clip loudness match)', () => {
    const a = EX.humExample('clean', 60, 'a');
    const cleanB = EX.humExample('clean', 60, 'b');
    assert.deepEqual(a, cleanB, 'clean B is the program alone, at the same level as A');
    assert.ok(peakOf(EX.humExample('mains_hum', 60, 'b')) > peakOf(a), 'adding hum makes B louder than A');
  });

  it('the 50 / 60 Hz region moves the hum peak (power-line hum, buzz; ripple doubles it)', () => {
    const lowPeak = (s: string, r: 60 | 50) => {
      const x = EX.humExample(s, r, 'b');
      const db = HUM.spectrumDb(x.subarray(EX.EXAMPLE_SR, 2 * EX.EXAMPLE_SR));
      return HUM.peakBin(db, 30, 300).hz;
    };
    assert.equal(lowPeak('mains_hum', 60), 60);
    assert.equal(lowPeak('mains_hum', 50), 50);
    assert.equal(lowPeak('ripple', 60), 120);
    assert.equal(lowPeak('ripple', 50), 100);
    assert.equal(lowPeak('buzz', 50), 50);
  });

  it('a hostile buffer (NaN, DC, overshoot) comes out finite, centered and under the limit', () => {
    const bad = new Float64Array(EX.EXAMPLE_N);
    for (let i = 0; i < bad.length; i++) bad[i] = 3 + 9 * Math.sin(i / 7);
    bad[100] = NaN;
    bad[200] = Infinity;
    const y = EX.shapeExample(bad);
    assert.ok(y.every((v: number) => Number.isFinite(v)));
    assert.ok(peakOf(y) <= EX.EXAMPLE_PEAK + 1e-6);
    assert.ok(Math.abs(meanOf(y)) < 1e-2);
    assert.ok(EX.shapeExample(new Float64Array(EX.EXAMPLE_N)).every((v: number) => v === 0), 'silence stays silence');
  });
});

describe('2. the player', () => {
  const p = code(PLAYER);
  const playBody = p.slice(p.indexOf('const play = useCallback'), p.indexOf('// Close: the player'));
  it('asks the gate before every start, and a refusal plays nothing and says so', () => {
    assert.match(p, /const \{ requestAudioOutput \} = useAudioOutputGate\(\);/);
    const ask = playBody.indexOf('await requestAudioOutput()');
    assert.ok(ask > 0);
    assert.ok(ask < playBody.indexOf('startFenced('), 'the gate comes before the fence');
    assert.match(playBody, /if \(!granted\) \{\s*setDeclined\(true\);\s*setPending\(false\);\s*return false;/);
  });
  it('the load is the fence\'s start, with the press token as isCurrent; it sounds only after "started"', () => {
    assert.match(p, /import \{ startFenced \} from '(\.\.\/)+features\/audio\/startFenced'/);
    assert.match(playBody, /startFenced\(\{\s*start: async \(\) => \{/);
    assert.match(playBody, /isCurrent: current,/);
    const sounds = playBody.indexOf('p.play()');
    assert.ok(sounds > playBody.indexOf("fenced.status !== 'started'"), 'play() only after the fence says started');
    assert.equal(p.match(/\.play\(\)/g)?.length, 1, 'one play() in the whole player');
  });
  it('a new start stops the previous one; a stop voids a press in flight', () => {
    assert.ok(playBody.indexOf('pause()') < playBody.indexOf('++tokRef.current'));
    assert.match(p, /const stop = useCallback\(\(\) => \{\s*tokRef\.current\+\+;/);
  });
  it('the ceiling is on the one player (and the safety registry); its measured level feeds the exposure monitor', () => {
    assert.equal(p.match(/createAudioPlayer\(/g)?.length, 1);
    assert.match(p, /p = createAudioPlayer\(\{ uri \}\);\s*applyCeiling\(p\);/);
    assert.match(p, /setFilePlayerLevel\(p, clip\.level\)/);
    assert.match(p, /measuredClipLevelDb\(\[buf\]\)/);
  });
  it('stops on close (house policy) and when sound is silenced app-wide; frees the player and the files on close', () => {
    assert.match(p, /useStopOnClose\(stop\);/);
    assert.doesNotMatch(p, /useStopOnBlur\(/, 'house policy: labs stop on CLOSE (labSoundPolicy20260929)');
    assert.match(p, /useStopWhenSilenced\(playing \|\| pending, stop\);/);
    assert.match(p, /unregisterFilePlayer\(p\);/);
    assert.match(p, /p\.remove\(\)/);
    assert.match(p, /freeUri\(clip\.uri\)/);
  });
  it('one encoded WAV per example key (cached), from the in-app synthesis only', () => {
    assert.match(p, /clipFor\(key, \(\) => humExample\(sound, region, ab\)\)/);
    assert.match(p, /const key = exampleKey\(sound, region, ab\);/);
    assert.doesNotMatch(p, /fetch\(|https?:\/\/|require\(|\.mp3|\.wav'|storage\.from|InteractionManager/);
  });
  it('no effect in the player plays anything', () => {
    for (const m of p.matchAll(/useEffect\(\(\) => \{([\s\S]*?)\n {2}\}, \[/g)) assert.doesNotMatch(m[1], /\bplay\(|\.play\(/);
  });
});

describe('3. the page', () => {
  const p = code(PAGE);
  it('LISTEN is the only start: a latched press, a second tap stops', () => {
    assert.match(p, /const hum = useHumPlayer\(\);/);
    assert.match(p, /const startListen = useLatchedPress\(\(\) => hum\.play\(sound, region, ab\)\);/);
    assert.equal(p.match(/hum\.play\(/g)?.length, 1, 'hum.play appears once (the LISTEN press)');
    assert.equal(p.match(/startListen\(\)/g)?.length, 1, 'startListen is called only from the LISTEN key');
    assert.match(p, /onToggle: \(\) => \(listenOn \? hum\.stop\(\) : startListen\(\)\)/);
  });
  it('no autoplay: no effect plays, and a SOUND / REGION / A-B change only stops', () => {
    for (const m of p.matchAll(/useEffect\(\(\) => \{([\s\S]*?)\n {2}\}, \[/g)) assert.doesNotMatch(m[1], /play\(|startListen/);
    assert.match(p, /useEffect\(\(\) => \{\s*if \(heardRef\.current === heard\) return;\s*heardRef\.current = heard;\s*stopHum\(\);\s*\}, \[heard, stopHum\]\);/);
    const params = p.slice(p.indexOf('const params: DockParam[]'), p.indexOf('const walkState'));
    for (const m of params.matchAll(/onSelect: \(id\) => \{?([\s\S]*?)\},\n/g)) assert.doesNotMatch(m[1], /play|startListen/);
    const setters = p.slice(p.indexOf('const walkSetters'), p.indexOf('const walk: WalkBinding'));
    assert.doesNotMatch(setters, /play|startListen|\blisten:/);
  });
  it('a declined gate (or a failed load) says so in one line; progress never depends on sound', () => {
    assert.match(p, /export const SOUND_OFF_NOTE = 'Sound is off\. The written symptom and the spectrum give the same information as the sound\.';/);
    assert.match(p, /\{hum\.declined \? SOUND_OFF_NOTE : SOUND_FAILED_NOTE\}/);
    assert.doesNotMatch(p, /markDone|locked:|LISTEN_LOCKED/, 'the page never marks done or locks on sound');
    assert.doesNotMatch(p, /hum\.(playing|declined|failed)[^\n]*LessonEnd/);
  });
  it('learner text: no build notes, no calibrated / SPL claim, no hold for LISTEN', async () => {
    const { LESSON_10 } = await import(`${G}data/lesson10.ts`);
    const { GROUNDING_SCREEN_GUIDES_B } = await import(`${G}groundingScreenGuidesB.ts`);
    const learner = [JSON.stringify(LESSON_10), JSON.stringify(GROUNDING_SCREEN_GUIDES_B.l10_hum_buzz), p.match(/'Sound is off[^']*'/)?.[0], p.match(/'This sound could not play[^']*'/)?.[0]].join('\n');
    assert.doesNotMatch(learner, /next build|not built|coming soon|for now|\bSPL\b|(?<!not a )calibrated|hold LISTEN/i);
  });
});
