/**
 * Guided walkthrough, WAVE 1 batch B: the PHASE lab's EXPLORE walk
 * (src/screens/lab/walks/phaseWalk.ts), pinned to the builder guide Part 2H,
 * docs/walkthrough/CALLOUT_RULEBOOK.md and the batch B addendum, plus what is
 * special to this lab:
 *   • a two-signal display: L (amber) and R (blue). In STEREO they are drawn
 *     apart; in MONO (L+R) BOTH traces draw their sum, so they are always one
 *     line there. A card that says what R does against L needs STEREO;
 *   • POLARITY IS NOT PHASE: FLIP R turns R upside down (every frequency at
 *     once); DELAY R makes R late. No card may say a flip delays or shifts
 *     phase, or that a delay flips;
 *   • VERSION 2 (2026-12-05, the standard the owner signed off for Compression
 *     on 2026-12-04): the lab has its own display (fxAnim PhaseFlow; its
 *     numbers are phaseScope.ts). It draws the picked SOURCE (SINE 440 Hz, or
 *     PINK NOISE as sixteen sines) and, under the waves, a graph of how much of
 *     each frequency is kept IN MONO (L+R). So the comb is SEEN, and no step
 *     needs sound (version 1's steps 5 and 6 were heard);
 *   • the DELAY R fader snaps to 0.1 ms, so 1.1 ms is the only value the
 *     "440 Hz: 5% KEPT" and "440 Hz: 100% KEPT" NOTICEs hold for.
 * (wording updated 2026-12-24, text audit)
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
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

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
/** Source with comments stripped: a name in a comment proves nothing. */
const code = (p: string) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');

const { PHASE_WALK } = await import('../src/screens/lab/walks/phaseWalk.ts');
const { fxWalkFor } = await import('../src/screens/lab/fxWalks.ts');
const { LAB_LESSONS } = await import('../src/features/lab/guidedLessons/content.ts');
const E = await import('../src/features/lab/walkthrough/evaluate.ts');
const F = await import('../src/features/lab/walkthrough/flow.ts');
const T = await import('../src/features/lab/walkthrough/types.ts');
const RQ = await import('../src/features/lab/walkthrough/requires.ts');
const TT = await import('../src/features/lab/walkthrough/tapTargets.ts');
const TO = await import('../src/features/lab/walkthrough/touch.ts');
const SG = await import('../src/features/lab/walkthrough/segue.ts');
const ST = await import('../src/features/lab/screenGuide/types.ts');
const PS = await import('../src/screens/lab/phaseScope.ts');

const walk = PHASE_WALK!;
type Walk = typeof walk;
type Step = Walk['steps'][number];
type Rule = NonNullable<Step['done']>;
const lower = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
const asList = <X,>(a: X | X[] | undefined): X[] => (a == null ? [] : Array.isArray(a) ? a : [a]);
const step = (id: string) => walk.steps.find((s) => s.id === id)!;

const CONFIGS = code('src/screens/lab/fxLabConfigs.tsx');
const PHASE = CONFIGS.slice(CONFIGS.indexOf('const phaseConfig: FxLabConfig = {'), CONFIGS.indexOf('export const PhaseLabScreen'));

/** The page's controls by walk name (FxLabScreen fxWalkName: short ?? label). */
const PARAMS = [...PHASE.matchAll(/label: '([^']+)', short: '([^']+)', paramId: (\w+(?:\.\w+)?)/g)].map((m) => ({ name: lower(m[2]), id: m[3] }));
const BEZEL = [...PHASE.matchAll(/\{ k: '([A-Z ]+)', paramId: [\w.]+/g)].map((m) => lower(m[1]));
/** What each control can reach, read from the source and pinned here. */
const REACH: Record<string, { min: number; max: number } | number[]> = {
  delayr: { min: 0, max: 10 },
  flipr: [0, 1],
  listen: [0, 1],
};
/** Every value the DELAY R fader can land on (snap: round to 0.1 ms). */
const GRID = [...Array(101).keys()].map((i) => Math.round(i) / 10);
/** The defaults the page opens with. */
const START = { delayr: 0, flipr: 0, listen: 0, source: 'sine', playing: false, tempo: 0 };

describe('0. the page, read from the source', () => {
  it('the Phase controls by name, its readouts, its sources', () => {
    assert.deepEqual(PARAMS.map((p) => p.name), ['delayr', 'flipr', 'listen']);
    assert.deepEqual(BEZEL, ['flipr', 'delayr', 'listen']);
    assert.match(PHASE, /fader: \{ min: 0, max: 10, snap: \(v\) => Math\.round\(v \* 10\) \/ 10, format: \(v\) => `\$\{v\} ms`, home: 0, steps: 100 \}/);
    assert.match(PHASE, /\{ label: 'NORMAL', value: 0 \},\s*\{ label: 'FLIPPED Ø', value: 1,/);
    assert.match(PHASE, /\{ label: 'STEREO', value: 0 \},\s*\{ label: 'MONO \(L\+R\)', value: 1,/);
    assert.match(PHASE, /sources: \[srcSine\(440\), SRC_PINK\]/);
    assert.equal((PHASE.match(/initial: 0,/g) ?? []).length, 3, 'DELAY R 0 ms, FLIP R NORMAL, LISTEN STEREO');
    assert.match(PHASE, /toneHz=\{440\}/, 'the scope is the 440 Hz model whatever the source');
  });
  it('the walk is registered for the Phase lab', () => {
    assert.equal(fxWalkFor('phase'), walk);
    assert.equal(walk.id, 'phase.explore');
    assert.equal(walk.title, 'PHASE LAB');
  });
  it('the display law the cards rely on (fxAnim PhaseFlow, numbers from phaseScope.ts): the picked source, MONO draws both traces on their sum, the SILENCE label only at 0 ms, the graph and its reading', () => {
    const anim = code('src/screens/lab/fxAnim.tsx');
    const flow = anim.slice(anim.indexOf('function PhaseFlow('), anim.indexOf('const GATE_SPAN_MS'));
    assert.ok(flow.length > 2000, 'PhaseFlow found');
    assert.match(anim, /if \(model\.flavor === 'phase'\) \{\s*return <PhaseFlow w=\{w\} active=\{active\} label=\{label\} invertR=\{model\.invertR\} delayRms=\{model\.delayRms\} monoFold=\{model\.monoFold\} srcIsNoise=\{model\.srcIsNoise\} \/>;/);
    assert.match(code('src/screens/lab/phaseScope.ts'), /^export const PHASE_TONE_HZ = 440;$/m);
    assert.match(anim, /const STAGE_FRAC = 0\.42;/);
    assert.match(anim, /case 'stereo': return model\.flavor === 'phase' \? 'FLIP · DELAY'/);
    // the picked SOURCE is what is drawn: one sine, or the noise's sixteen
    assert.match(flow, /const parts = useMemo\(\(\) => phaseParts\(srcIsNoise\), \[srcIsNoise\]\);/);
    assert.equal(PS.phaseParts(false).length, 1);
    assert.equal(PS.phaseParts(true).length, 16);
    // MONO (L+R): both OUT traces draw (L + R) / 2
    assert.equal((flow.match(/\(\(l \+ r\) \/ 2\) \* pg/g) ?? []).length, 2, 'both OUT traces');
    assert.match(flow, /const cancelled = invertR && monoFold && delayRms === 0;/);
    assert.match(flow, /text=\{'SILENCE: THE TWO SIDES\\nERASED EACH OTHER'\}/);
    assert.match(flow, /note=\{srcIsNoise \? 'SAME NOISE IN L AND R' : 'SAME TONE IN L AND R'\}/);
    assert.match(flow, /legend=\{monoFold \? \[\{ label: 'L\+R ADDED', color: AMBER \}\] : \[\{ label: 'L', color: AMBER \}, \{ label: 'R', color: BLUE \}\]\}/);
    // the graph: its printed title, the reading, the dot on SINE 440 Hz only, the filled area on PINK NOISE only
    assert.match(flow, /IN MONO \(L\+R\): HOW MUCH OF EACH FREQUENCY IS KEPT/);
    assert.match(flow, /const toneText = phaseToneText\(delayRms, invertR\);/);
    assert.match(flow, /\{srcIsNoise \? <Path path=\{graph\.area\} color=\{AMBER\} opacity=\{0\.16\} \/> : /);
    assert.match(flow, /\{srcIsNoise \? null : <Path path=\{graph\.dot\} color=\{colors\.textPrimary\} \/>\}/);
    // the tall glass (the waves and the graph both fit)
    assert.match(code('src/screens/lab/FxLabScreen.tsx'), /config\.labId === 'phase' \? \{ size: 'M' as const \} : \{\}/);
  });
});

/** The PhaseFlow law (fxAnim.tsx) for SINE 440 Hz: L and R at one moment of the wave. */
function drawn(o: { flipr: number; delayr: number; listen: number }, phase: number) {
  const l = Math.sin(phase);
  const r = (o.flipr ? -1 : 1) * Math.sin(phase - 2 * Math.PI * 440 * o.delayr * 0.001);
  const mono = (l + r) / 2;
  return o.listen ? { L: mono, R: mono } : { L: l, R: r };
}
const peak = (o: { flipr: number; delayr: number; listen: number }, ch: 'L' | 'R') => Math.max(...[...Array(360).keys()].map((d) => Math.abs(drawn(o, (d * Math.PI) / 180)[ch])));
const same = (o: { flipr: number; delayr: number; listen: number }) => [...Array(360).keys()].every((d) => Math.abs(drawn(o, (d * Math.PI) / 180).L - drawn(o, (d * Math.PI) / 180).R) < 1e-9);

describe('1. every Tour claim, checked against every option (addendum: Flanger’s FDBK card)', () => {
  const ALL = GRID.flatMap((delayr) => [0, 1].flatMap((flipr) => [0, 1].map((listen) => ({ delayr, flipr, listen }))));
  it('L AND R "When they match, they draw as one line": on every setting, matching channels are one line', () => {
    for (const o of ALL) if (o.flipr === 0 && o.delayr === 0) assert.ok(same(o), JSON.stringify(o));
  });
  it('LISTEN "OUT then draws one line, named L+R ADDED": on every DELAY R and FLIP R', () => {
    for (const o of ALL.filter((x) => x.listen === 1)) assert.ok(same(o), JSON.stringify(o));
  });
  it('FLIP R "At OUT, only the blue R flips over": true in STEREO at every delay; in MONO nothing flips (hence APART)', () => {
    for (const delayr of GRID) {
      const n = { delayr, flipr: 0, listen: 0 };
      const f = { delayr, flipr: 1, listen: 0 };
      for (let d = 0; d < 360; d += 7) assert.ok(Math.abs(drawn(f, d).R + drawn(n, d).R) < 1e-9);
      for (let d = 0; d < 360; d += 7) assert.ok(Math.abs(drawn(f, d).L - drawn(n, d).L) < 1e-9, 'L never changes');
    }
    assert.ok(same({ delayr: 0, flipr: 1, listen: 1 }), 'in MONO both draw one (flat) line');
    const card = walk.tour.find((c) => c.id === 'flipr')!;
    assert.deepEqual((card.requires ?? []).map((r) => r.rule), [{ param: 'listen', eq: 0 }]);
  });
  it('DELAY R "the blue R slides sideways, away from the amber L": in STEREO R parts from L; in MONO they do not part (hence APART)', () => {
    for (const delayr of GRID.filter((v) => v > 0 && Math.abs(((v * 0.44) % 1) - 0) > 0.02 && Math.abs(((v * 0.44) % 1) - 1) > 0.02)) {
      assert.ok(!same({ delayr, flipr: 0, listen: 0 }), `${delayr} ms: R parts from L`);
      assert.ok(same({ delayr, flipr: 0, listen: 1 }), `${delayr} ms in MONO: one line`);
    }
    const card = walk.tour.find((c) => c.id === 'delayr')!;
    assert.deepEqual((card.requires ?? []).map((r) => r.rule), [{ param: 'listen', eq: 0 }]);
  });
  it('the step NOTICE values on the display: 0 ms FLIPPED in MONO is flat, 1.1 ms NORMAL ≈ 5 %, 1.1 ms FLIPPED ≈ full', () => {
    assert.ok(peak({ delayr: 0, flipr: 1, listen: 1 }, 'L') < 1e-9);
    assert.ok(Math.abs(peak({ delayr: 1.1, flipr: 0, listen: 1 }, 'L') - 0.05) < 0.01);
    assert.ok(peak({ delayr: 1.1, flipr: 1, listen: 1 }, 'L') > 0.99);
    assert.ok(peak({ delayr: 0, flipr: 0, listen: 1 }, 'L') > 0.99, 'step 6: full again');
  });
  it('the graph (phaseScope.ts) at the values the done rules land on: flat at 100%, flat at 0%, "440 Hz: 5% KEPT", "440 Hz: 100% KEPT"; the NOTICEs quote the display character for character', () => {
    for (const f of [50, 440, 1000, 3999]) {
      assert.ok(Math.abs(PS.phaseMonoLeft(f, 0, false) - 1) < 1e-9, `step 1 and step 6: ${f} Hz whole`);
      assert.ok(PS.phaseMonoLeft(f, 0, true) < 1e-9, `step 2: ${f} Hz gone`);
    }
    assert.equal(PS.phaseAllGone(0, true), true);
    assert.equal(PS.phaseToneText(0, false), '440 Hz: 100% KEPT');
    assert.equal(PS.phaseToneText(0, true), '440 Hz: 0% KEPT');
    assert.equal(PS.phaseToneText(1.1, false), '440 Hz: 5% KEPT');
    assert.equal(PS.phaseToneText(1.1, true), '440 Hz: 100% KEPT');
    assert.ok(step('phase.delay').notice.includes(PS.phaseToneText(1.1, false)));
    assert.ok(step('phase.undo').notice.includes(PS.phaseToneText(1.1, true)));
    for (const s of walk.steps) assert.match(s.notice, /OUT/, s.id);
    for (const s of walk.steps) assert.match(s.notice, /\bgraph\b/, s.id);
    // Step 2 quotes the drawing's own label (section 0 pins it in fxAnim; it is drawn on two lines).
    assert.ok(step('phase.flip').notice.includes('SILENCE: THE TWO SIDES ERASED EACH OTHER'));
    // Step 3 WHY: "one wave … lasts about 2.3 ms", "almost half a wave behind".
    assert.equal((1000 / 440).toFixed(1), '2.3');
    assert.ok(Math.abs(1.1 / (1000 / 440) - 0.5) < 0.02);
  });
  it('THE GAPS card and steps 3 to 6: gaps evenly spaced, closer with a longer delay; a flip moves them and never closes them; only 0 ms on NORMAL has none', () => {
    assert.deepEqual(PS.phaseGapsHz(0, false), []);
    const n = PS.phaseGapsHz(1.1, false);
    const f = PS.phaseGapsHz(1.1, true);
    assert.deepEqual(n.map(Math.round), [455, 1364, 2273, 3182]);
    assert.deepEqual(f.map(Math.round), [0, 909, 1818, 2727, 3636]);
    // Step 3: "the white dot at 440 Hz sits in the first gap" (15 Hz from its middle; 5% is kept).
    assert.ok(Math.abs(n[0] - 440) < 16);
    // Step 4: "They now sit where the line was at 100% before."
    for (const g of f) assert.ok(Math.abs(PS.phaseMonoLeft(g, 1.1, false) - 1) < 1e-6, `${g} Hz was whole on NORMAL`);
    for (const g of n) assert.ok(Math.abs(PS.phaseMonoLeft(g, 1.1, true) - 1) < 1e-6, `${g} Hz is whole on FLIPPED Ø`);
    // "At a gap the line dips to 0%."
    for (const g of n) assert.ok(PS.phaseMonoLeft(g, 1.1, false) < 1e-6);
    for (const g of f) assert.ok(PS.phaseMonoLeft(g, 1.1, true) < 1e-6);
    // "evenly spaced … A longer delay puts them closer together": 1000 ÷ the delay in ms apart, on either FLIP R.
    let last = Infinity;
    for (const ms of GRID.filter((v) => v > 0)) {
      for (const flipped of [false, true]) {
        const g = PS.phaseGapsHz(ms, flipped);
        for (let i = 1; i < g.length; i++) assert.ok(Math.abs(g[i] - g[i - 1] - 1000 / ms) < 1e-6, `${ms} ms`);
      }
      assert.ok(PS.phaseGapSpacingHz(ms) < last, `${ms} ms: closer than the step before`);
      last = PS.phaseGapSpacingHz(ms);
    }
    // The card asks for 2 ms or more: from there eight or more gaps are on the graph (below 0.2 ms NORMAL has none in view).
    for (const ms of GRID.filter((v) => v >= 2)) for (const flipped of [false, true]) assert.ok(PS.phaseGapsHz(ms, flipped).length >= 8, `${ms} ms`);
    assert.deepEqual(PS.phaseGapsHz(0.1, false), []);
    const gaps = walk.tour.find((c) => c.id === 'gaps')!;
    assert.deepEqual((gaps.requires ?? []).map((r) => r.rule), [{ param: 'delayr', min: 2, show: 2 }]);
  });
  it('PINK NOISE (steps 5 and 6): in MONO (L+R) the noise drawn at OUT never matches the noise at IN while there is a delay, on either FLIP R; at 0 ms on NORMAL it matches exactly', () => {
    const parts = PS.phaseParts(true);
    const at = (t: number, ms: number, flipped: boolean) => {
      let l = 0;
      let r = 0;
      for (const p of parts) {
        l += p.a * Math.sin(2 * Math.PI * p.f * t + p.ph);
        r += (flipped ? -1 : 1) * p.a * Math.sin(2 * Math.PI * p.f * (t - ms / 1000) + p.ph);
      }
      return { in: l, out: (l + r) / 2 };
    };
    const T = [...Array(400).keys()].map((i) => i * 0.00005);
    const peakIn = Math.max(...T.map((t) => Math.abs(at(t, 0, false).in)));
    const off = (ms: number, flipped: boolean) => Math.max(...T.map((t) => Math.abs(at(t, ms, flipped).out - at(t, ms, flipped).in))) / peakIn;
    assert.ok(off(0, false) < 1e-9, 'step 6: the noise at OUT matches the noise at IN');
    for (const ms of GRID.filter((v) => v > 0)) for (const flipped of [false, true]) assert.ok(off(ms, flipped) > 0.05, `${ms} ms ${flipped ? 'FLIPPED' : 'NORMAL'}: ${off(ms, flipped)}`);
    // …because each of its sines is kept at its own share (the comb), not all at one.
    for (const flipped of [false, true]) {
      const shares = parts.map((p) => PS.phaseMonoLeft(p.f, 1.1, flipped));
      assert.ok(Math.max(...shares) > 0.9 && Math.min(...shares) < 0.2, `${flipped}`);
    }
    // The dot and its reading are for SINE 440 Hz: the PINK NOISE card and steps 5 and 6 ask for the noise.
    assert.deepEqual((walk.tour.find((c) => c.id === 'noise')!.requires ?? []).map((r) => r.rule), [{ state: 'source', eq: 'pink' }]);
    assert.deepEqual((walk.tour.find((c) => c.id === 'tone')!.requires ?? []).map((r) => r.rule), [{ state: 'source', eq: 'sine' }]);
  });
  it('POLARITY IS NOT PHASE: FLIP R is "upside down", DELAY R is "later"; no line mixes them up', () => {
    const line = (id: string) => walk.tour.find((c) => c.id === id)!.line;
    assert.match(line('flipr'), /upside down/);
    assert.doesNotMatch(line('flipr'), /\b(delay|later|late|phase|shift)/i);
    assert.match(line('delayr'), /arrive later/);
    assert.doesNotMatch(line('delayr'), /\b(flip|upside|polarity|invert)/i);
    for (const c of walk.tour) assert.doesNotMatch(c.line, /\bflip\w* (shifts?|delays?)\b|\bdelay\w* (flips?|inverts?)\b/i, c.id);
  });
});

/** Every anchor this page has. */
function validAnchors(): Set<string> {
  const s = new Set<string>(['display', 'readouts', 'dock', 'lane', 'tray', 'play']);
  for (const p of PARAMS) {
    s.add(`key:${p.name}`);
    s.add(`lane:${p.name}`);
  }
  s.add('key:src');
  for (const b of BEZEL) s.add(`bezel:${b}`);
  // The display's named parts (rule 41): PhaseFlow measures and registers them itself.
  for (const m of code('src/screens/lab/fxAnim.tsx').matchAll(/useGuideRegion\('(phase\.[a-z]+)'/g)) s.add(m[1]);
  for (const m of code('src/screens/lab/FxLabScreen.tsx').matchAll(/<WalkAnchor id="(well:[A-Za-z]+)"/g)) s.add(m[1]);
  return s;
}
/** …plus what a tap target may name: each options key's chips (DockTray), the source chips, GUIDE ME, the ⓘ. */
function tapAnchors(): Set<string> {
  const s = validAnchors();
  s.add('chip:flipr');
  s.add('chip:listen');
  s.add('chip:src');
  s.add('guideMe');
  s.add('info');
  return s;
}

describe('2. content', () => {
  const valid = validAnchors();
  it('the Try steps are content.ts’s Phase steps, word for word, each with a unique id', () => {
    const src = LAB_LESSONS.phase.steps ?? [];
    assert.equal(walk.steps.length, 6);
    walk.steps.forEach((s: Step, i: number) => {
      assert.equal(s.do, src[i].walkDo ?? src[i].do);
      assert.equal(s.notice, src[i].notice);
      assert.equal(s.why, src[i].why);
    });
    const ids = walk.steps.map((s: Step) => s.id);
    assert.deepEqual(ids, ['phase.play', 'phase.flip', 'phase.delay', 'phase.undo', 'phase.noise', 'phase.clear']);
    assert.equal(new Set(ids).size, ids.length);
  });
  it('the lab’s words, version 2 (2026-12-05, after two independent readers): every DO, NOTICE and WHY, character for character', () => {
    const s = LAB_LESSONS.phase.steps ?? [];
    assert.deepEqual(s.map((x) => x.do), [
      'Tap SOURCE if its settings are closed, and pick SINE 440 Hz. Then tap the play button at the top to play it.',
      'Tap FLIP R if its settings are closed, and pick FLIPPED Ø. Watch what the graph does. Then tap LISTEN and pick MONO (L+R).',
      'Tap FLIP R if its settings are closed, and pick NORMAL. Then drag the DELAY R slider, or tap − or +, until DELAY R reads 1.1 ms.',
      'Tap FLIP R if its settings are closed, and pick FLIPPED Ø.',
      'Tap SOURCE if its settings are closed, and pick PINK NOISE. Then tap FLIP R and pick NORMAL, then FLIPPED Ø.',
      'Tap FLIP R if its settings are closed, and pick NORMAL. Then double-tap the DELAY R slider to set it back to 0 ms.',
    ]);
    assert.deepEqual(s.map((x) => x.notice), [
      'At OUT the amber L and the blue R draw as one line, so the two channels match: both speakers play the same tone. The graph is a flat line at 100%. Adding L and R would leave every frequency whole.',
      'The line at OUT is flat and reads SILENCE: THE TWO SIDES ERASED EACH OTHER. The graph is at 0% for every frequency. Nothing is left of the sound.',
      'The line at OUT shrinks until it is nearly flat: the tone nearly vanishes. On the graph, gaps appear, and the white dot at 440 Hz sits in the first gap. The reading says 440 Hz: 5% KEPT.',
      'The line at OUT grows back to full height: the tone is heard at full volume. The reading says 440 Hz: 100% KEPT. The graph still has gaps. They’re now where the line was at 100% with FLIP R on NORMAL.',
      'PINK NOISE has every frequency, so the graph is filled in under the line. Each flip moves the gaps, but there are always gaps. At OUT the noise changes shape and sounds hollow, unlike the noise at IN.',
      'The gaps are gone. The graph is a flat line at 100% again, and the noise at OUT matches the noise at IN: the noise no longer sounds hollow.',
    ]);
    assert.deepEqual(s.map((x) => x.why), [
      'Two channels that rise and fall together are in phase. Added together, they give the whole sound back. Nothing is lost.',
      'The flip makes R the exact opposite of L at every moment. Whenever L goes up, R goes down. Added together, they cancel out to zero, at every frequency.',
      'At 440 Hz, one wave (one rise and fall) lasts about 2.3 ms. So DELAY R 1.1 ms puts R almost half a wave behind L. Then R goes down whenever L goes up, so they cancel. How far behind, in parts of one wave, is called phase.',
      'At 440 Hz the flip undid the cancellation, but R is still 1.1 ms late. Most sounds have many frequencies at once, and the graph shows that others are now gone. A flip moves the gaps. It cannot close them.',
      'The same delay is a different part of a wave for each frequency (a different phase). Some frequencies cancel and others add, like the teeth of a comb. This is comb filtering, and it sounds hollow. No flip lines all the frequencies up.',
      'With no delay between L and R, every frequency lines up again. A flip fixes only a channel that is upside down. A delay is fixed by lining the two channels up in time.',
    ]);
    // RATCHET (addendum): no NOTICE or DO points at a LAB NOTES part, which sits under the card.
    for (const x of s) for (const t of [x.do, x.notice]) assert.doesNotMatch(t, /LAB NOTES|DESIGNED RESPONSE|CORRELATION|\bscope\b/, t);
    // "lane" is not a word on screen: the slider is.
    for (const x of s) assert.doesNotMatch(x.do, /\blane\b/, x.do);
    // POLARITY IS NOT PHASE: a WHY never says the flip undid, removed or fixed the DELAY (reader 2026-12-05).
    for (const x of s) assert.doesNotMatch(x.why, /flip (undid|removed|fixed|cancel\w*) the delay/i, x.why);
    // "LEFT" would read as the left channel in a lab about L and R: the display and the NOTICEs say KEPT.
    for (const x of s) assert.doesNotMatch(`${x.do} ${x.notice}`, /% LEFT\b/, x.notice);
  });
  it('every anchor names a real key, readout or spot on this page; no NOTICE anchors a LAB NOTES part (addendum)', () => {
    for (const s of walk.steps) for (const a of [...asList(s.anchor), ...asList(s.noticeAnchor)]) assert.ok(valid.has(a), `${s.id}: ${a}`);
    for (const c of walk.tour) for (const a of [...asList(c.anchor), ...(c.introduces ?? [])]) assert.ok(valid.has(a), `${c.id}: ${a}`);
    for (const a of walk.introduces) assert.ok(valid.has(a), a);
    for (const s of walk.steps) for (const a of [...asList(s.anchor), ...asList(s.noticeAnchor)]) assert.doesNotMatch(a, /^well:/, `${s.id}: ${a} sits under the card`);
  });
  it('every DO step has a done rule; every value equals a real chip value exactly, or sits on the fader’s grid', () => {
    for (const s of walk.steps) {
      assert.ok(s.done, `${s.id}: a DO with no done rule`);
      for (const r of E.ruleLeaves(s.done as Rule)) {
        if ('state' in r) {
          assert.ok(['playing', 'source'].includes(r.state), `${s.id}: ${r.state}`);
          if (r.state === 'source') assert.ok(['sine', 'pink'].includes(String(r.eq)), `${s.id}: source ${r.eq}`);
          continue;
        }
        assert.ok('param' in r, `${s.id}: unknown rule`);
        const reach = REACH[r.param];
        assert.ok(reach, `${s.id}: ${r.param} is not a control on this page`);
        if (Array.isArray(reach)) {
          assert.ok('eq' in r, `${s.id}: ${r.param} is a choice key: exact (eq) only (H4)`);
          assert.ok(reach.includes(r.eq as number), `${s.id}: ${r.param} ${r.eq} is not a chip value`);
        } else {
          for (const v of ['near', 'min', 'max', 'show'].map((k) => (r as Record<string, unknown>)[k]).filter((v): v is number => typeof v === 'number')) {
            assert.ok(v >= reach.min - 0.01 && v <= reach.max + 0.01, `${s.id}: ${r.param} ${v} outside ${reach.min}–${reach.max}`);
          }
        }
      }
    }
  });
  it('DELAY R: "1.1 ms" accepts exactly 1.1 on the fader’s 0.1 ms grid, "0 ms" exactly 0', () => {
    const accepts = (r: Rule) => GRID.filter((v) => E.leafHolds(r, { delayr: v }));
    const leaf = (id: string, pick: (r: Rule) => boolean) => E.ruleLeaves(step(id).done as Rule).find((r: Rule) => 'param' in r && r.param === 'delayr' && pick(r)) as Rule;
    for (const id of ['phase.delay', 'phase.undo', 'phase.noise']) assert.deepEqual(accepts(leaf(id, () => true)), [1.1], id);
    for (const id of ['phase.play', 'phase.flip', 'phase.clear']) assert.deepEqual(accepts(leaf(id, () => true)), [0], id);
    // − / + step exactly 0.1 ms: 1.1 ms is 11 taps from 0.
    assert.equal(Math.round(11 * 0.1 * 10) / 10, 1.1);
  });
  it('no step waits on sound: every NOTICE is seen on the display, playing or stopped (version 1’s steps 5 and 6 were heard, while the display drew one 440 Hz tone)', () => {
    assert.deepEqual(walk.steps.filter((s) => s.needsSound).map((s) => s.id), []);
    // No ban on sound words (hear, sounds hollow …) any more: rule 74 (owner 2026-12-06, "what that means to the AUDIO!")
    // asks every picture line to say what is heard. The step still completes without sound (needsSound unset, above).
  });
});

describe('3. budgets and wording', () => {
  it('DO / NOTICE / WHY and every Tour line fit the budgets; the end card too', () => {
    for (const s of walk.steps) {
      assert.ok(s.do.length <= T.WALK_BUDGET.do, `${s.id} DO ${s.do.length}`);
      assert.ok(s.notice.length <= T.WALK_BUDGET.notice, `${s.id} NOTICE ${s.notice.length}`);
      assert.ok(s.why.length <= T.WALK_BUDGET.why, `${s.id} WHY ${s.why.length}`);
    }
    for (const c of walk.tour) assert.ok(c.line.length <= T.WALK_BUDGET.tourLine, `${c.id} ${c.line.length}`);
    for (const c of walk.tour) for (const r of c.requires ?? []) assert.ok(r.restore.length <= T.WALK_BUDGET.tourLine, `${c.id} restore`);
    assert.ok(walk.freePlay.length <= T.WALK_BUDGET.tourLine);
  });
  /** Everything the walk can put on a card. */
  const allTexts = (): { id: string; text: string }[] => [
    { id: 'walkIntro', text: `${walk.walkIntro!.learn} ${walk.walkIntro!.next}` },
    ...walk.tour.flatMap((c) => [{ id: `tour.${c.id}`, text: c.line }, ...(c.requires ?? []).map((r) => ({ id: `tour.${c.id}.restore`, text: r.restore }))]),
    ...walk.steps.flatMap((s) => [
      { id: `${s.id}.do`, text: s.do },
      { id: `${s.id}.notice`, text: s.notice },
      { id: `${s.id}.why`, text: s.why },
      { id: `${s.id}.doneLine`, text: s.doneLine ?? '' },
      ...(s.keep ?? []).map((k, i) => ({ id: `${s.id}.keep${i}`, text: k.hint })),
      ...(s.requires ?? []).map((r, i) => ({ id: `${s.id}.restore${i}`, text: r.restore })),
    ]),
    { id: 'freePlay', text: walk.freePlay },
  ];
  it('house copy: no "N of total", no "your" for what is not met, no "recommend", American spelling, no fix-it "if it does not"', () => {
    const CONDITIONAL = /\bif (it|they|that|this|the \w+) (does|do|is|are|reads?|shows?)( not|n[’']t)\b|\bif not\b|\botherwise\b|\bunless\b/i;
    for (const t of allTexts()) {
      assert.doesNotMatch(t.text, /\b\d+ of \d+\b/, t.id);
      assert.doesNotMatch(t.text, /\brecommend/i, t.id);
      assert.doesNotMatch(t.text, /\bcolour|\bgrey\b|\bbehaviour|\bcentre\b|\bmetre\b/i, t.id);
      assert.doesNotMatch(t.text, CONDITIONAL, `${t.id}: ${t.text}`);
    }
    for (const t of allTexts().filter((x) => !/\.(do|notice|why)$/.test(x.id))) assert.doesNotMatch(t.text, /\byour\b/i, t.id);
  });
  it('"At the start settings" is never said (addendum); the walk’s own lines never point at LAB NOTES', () => {
    for (const t of allTexts()) assert.doesNotMatch(t.text, /start settings/i, t.id);
    for (const t of allTexts().filter((x) => !/\.(do|notice|why)$/.test(x.id))) assert.doesNotMatch(t.text, /LAB NOTES|DESIGNED RESPONSE|CORRELATION|\bscope\b/, t.id);
  });
  it('the display’s parts are NAMED regions it measures itself (rule 41), never fractions of the glass; rule 40: the graph is covered until its own card', () => {
    assert.equal(walk.glass, undefined);
    const regions = new Set([...code('src/screens/lab/fxAnim.tsx').matchAll(/useGuideRegion\('(phase\.[a-z]+)'/g)].map((m) => m[1]));
    assert.deepEqual([...regions].sort(), ['phase.graph', 'phase.in', 'phase.out', 'phase.reading', 'phase.tone', 'phase.wave']);
    const hidden = (id: string) => asList((walk.tour.find((c) => c.id === id) as { hide?: string | string[] }).hide);
    const used = [
      ...walk.tour.flatMap((c) => [...asList(c.anchor), ...hidden(c.id)]),
      ...walk.steps.flatMap((s) => [...asList(s.anchor), ...asList(s.noticeAnchor)]),
    ].filter((a) => /^(phase\.|glass:)/.test(a));
    for (const a of used) assert.ok(regions.has(a), a);
    assert.deepEqual(hidden('display'), ['phase.graph']);
    assert.deepEqual(hidden('lr'), ['phase.graph']);
    for (const c of walk.tour.slice(2)) assert.deepEqual(hidden(c.id), [], c.id);
  });
});

describe('4. tour: one card per thing on screen, in screen order', () => {
  const controlOf = (a: string) => (a === 'play' ? 'play' : a.replace(/^(key|lane|chip):/, ''));
  const LABEL: Record<string, RegExp> = { delayr: /DELAY R/, flipr: /FLIP R/, listen: /LISTEN/, src: /SOURCE/, play: /play button/, display: /display/i };
  const word = (a: string) => LABEL[a === 'display' ? 'display' : controlOf(a.replace(/^bezel:/, ''))] ?? /$^/;
  it('every dock key, every readout and the display is introduced, each by a card that names it', () => {
    const need = ['display', 'play', 'lane:delayr', 'key:delayr', 'key:flipr', 'key:listen', 'key:src', ...BEZEL.map((b) => `bezel:${b}`)];
    for (const n of need) assert.ok(walk.introduces.includes(n as never), `${n} is not introduced`);
    for (const a of walk.introduces) {
      const ok = walk.tour.some((c) => (c.introduces ?? []).includes(a) && word(a).test(c.line));
      assert.ok(ok, `${a}: no card names it`);
    }
  });
  it('one card per dock control, in dock order, then ▶; never one card for the whole dock', () => {
    const cards = walk.tour.filter((c) => (c.introduces ?? []).some((a) => /^(key:|lane:|play$)/.test(a)));
    assert.deepEqual(cards.map((c) => controlOf((c.introduces ?? [])[0])), ['delayr', 'flipr', 'listen', 'src', 'play']);
    // The display's own cards first (the waves, the two lines, the graph, how to read it, the dot), then the
    // readouts, then the dock in dock order. A new fact gets its own card (rule 64): THE GAPS follows DELAY R,
    // PINK NOISE follows SOURCE.
    assert.deepEqual(walk.tour.map((c) => c.id), ['display', 'lr', 'graph', 'scale', 'tone', 'readouts', 'delayr', 'gaps', 'flipr', 'listen', 'src', 'noise', 'play']);
    for (const c of walk.tour) assert.ok(!asList(c.anchor).includes('dock'), c.id);
  });
  it('the readouts card names them in bezel order: FLIP R, DELAY R, LISTEN', () => {
    const r = walk.tour.find((c) => c.id === 'readouts')!;
    assert.ok(r.line.indexOf('FLIP R') < r.line.indexOf('DELAY R') && r.line.indexOf('DELAY R') < r.line.indexOf('LISTEN'));
    assert.deepEqual(r.introduces, ['bezel:flipr', 'bezel:delayr', 'bezel:listen']);
    assert.match(r.line, /Long-press one for its lesson\.$/);
  });
  it('RATCHET: DELAY R’s key and slider are ONE card that pulses the slider; no two cards in a row ask for the same action', () => {
    const d = walk.tour.filter((c) => (c.introduces ?? []).some((a) => controlOf(a) === 'delayr'));
    assert.equal(d.length, 1);
    assert.deepEqual([...(d[0].introduces ?? [])].sort(), ['key:delayr', 'lane:delayr']);
    assert.deepEqual(d[0].tapTargets, ['lane:delayr']);
    assert.doesNotMatch(d[0].line, /Tap DELAY R/, 'DELAY R is already on the slider');
    const action = (c: (typeof walk.tour)[number]) => [...new Set((c.tapTargets ?? []).map(controlOf))].sort().join('|');
    for (let i = 1; i < walk.tour.length; i++) {
      const a = action(walk.tour[i - 1]);
      if (a) assert.notEqual(action(walk.tour[i]), a, `${walk.tour[i - 1].id} → ${walk.tour[i].id}`);
    }
  });
  it('the connection: each control card lights its readout and the part of the display it changes', () => {
    const lit = (id: string) => asList(walk.tour.find((c) => c.id === id)!.anchor);
    for (const [id, cell] of [['delayr', 'bezel:delayr'], ['flipr', 'bezel:flipr'], ['listen', 'bezel:listen']]) assert.ok(lit(id).includes(cell as never), `${id} → ${cell}`);
    for (const id of ['delayr', 'flipr', 'listen']) assert.ok(lit(id).includes('phase.out' as never), `${id} → OUT`);
    assert.ok(lit('src').includes('phase.in' as never), 'SOURCE → IN');
    assert.deepEqual(lit('lr'), ['phase.out']);
    for (const id of ['graph', 'scale', 'gaps']) assert.deepEqual(lit(id), ['phase.graph'], id);
    assert.deepEqual(lit('tone'), ['phase.tone', 'phase.reading']);
    assert.deepEqual(lit('noise'), ['phase.in', 'phase.graph']);
    for (const s of walk.steps) assert.ok(asList(s.anchor).some((a) => /^phase\./.test(a)), `${s.id}: no part of the display`);
    for (const s of walk.steps) assert.ok(asList(s.noticeAnchor ?? s.anchor).some((a) => /^(phase\.|bezel:|key:)/.test(a)), `${s.id}: NOTICE points at nothing on screen`);
    // Each NOTICE lights what it names: the reading on steps 3 and 4, IN on step 6 ("matches the noise at IN").
    for (const id of ['phase.delay', 'phase.undo']) assert.ok(asList(step(id).noticeAnchor).includes('phase.reading' as never), id);
    assert.ok(asList(step('phase.clear').noticeAnchor).includes('phase.in' as never));
  });
  it('touch lights: SOURCE and ▶ have keys of their own; each control has a watch spot', () => {
    assert.equal(TO.paramControl(walk, 'source'), 'src');
    assert.equal(TO.paramControl(walk, 'playing'), 'play');
    assert.equal(TO.paramControl(walk, 'flipr'), 'flipr');
    for (const c of ['lane:delayr', 'key:delayr', 'key:flipr', 'key:listen', 'key:src', 'play']) {
      assert.ok(TO.watchSpots(walk, c).some((a: string) => /^(phase\.|bezel:)/.test(a)), `${c}: no watch spot`);
    }
    assert.deepEqual(TO.watchSpots(walk, 'key:src'), ['phase.in']);
    assert.deepEqual(TO.watchSpots(walk, 'lane:delayr'), ['bezel:delayr', 'phase.out']);
  });
});

describe('5. tap targets: named, registered, in word order', () => {
  const ok = tapAnchors();
  const texts = (): { id: string; text: string; taps: string[] }[] => [
    { id: 'intro', text: `${walk.walkIntro!.learn} ${walk.walkIntro!.next}`, taps: walk.introTapTargets ?? [] },
    ...walk.tour.map((c) => ({ id: `tour.${c.id}`, text: c.line, taps: c.tapTargets ?? [] })),
    ...walk.steps.map((s) => ({ id: s.id, text: [...(s.keep ?? []).map((k) => k.hint), s.do].join(' '), taps: s.tapTargets ?? [] })),
    { id: 'free', text: `${walk.freePlay} ${ST.SCREEN_INTRO_WALK_NOTE}`, taps: walk.freeTapTargets ?? [] },
  ];
  /** The words a target goes by on screen. */
  const WORDS: Record<string, RegExp> = {
    delayr: /DELAY R/, flipr: /FLIP R|NORMAL|FLIPPED Ø/, listen: /LISTEN|STEREO|MONO \(L\+R\)/,
    src: /SOURCE|SINE 440 Hz|PINK NOISE/, play: /play button/, guideMe: /GUIDE ME/, info: /ⓘ/,
  };
  it('RATCHET: every text that says tap / pick / open / switch / slide / drag declares tap targets; each is a registered anchor', () => {
    for (const t of texts()) {
      if (TT.TAP_WORDS.test(t.text)) assert.ok(t.taps.length > 0, `${t.id}: no tapTargets`);
      for (const a of t.taps) assert.ok(ok.has(a), `${t.id}: ${a} is not a registered anchor`);
    }
    assert.equal(walk.introTapTargets, undefined, 'the calm opening card names no control');
    assert.deepEqual(walk.freeTapTargets, ['guideMe', 'info']);
  });
  it('RATCHET: every tap target is a control the words name, in the order they name them', () => {
    for (const t of texts()) {
      let at = -1;
      for (const a of t.taps) {
        const re = WORDS[TT.tapName(a)];
        assert.ok(re, `${t.id}: ${a} has no word`);
        const m = re.exec(t.text.slice(Math.max(0, at)));
        assert.ok(m, `${t.id}: ${a} is not named (after position ${at})`);
        at = Math.max(0, at) + m.index;
      }
    }
  });
  it('the tour cards pulse their own key; the steps pulse the kept values first, then key → chip → next key', () => {
    for (const c of walk.tour.filter((x) => (x.introduces ?? []).some((a) => /^(key:|lane:|play$)/.test(a)))) assert.deepEqual(c.tapTargets, (c.introduces ?? []).slice(0, 1), c.id);
    // The cards about a part of the display ask for no tap.
    for (const id of ['display', 'lr', 'graph', 'scale', 'tone', 'readouts', 'gaps', 'noise']) assert.equal(walk.tour.find((c) => c.id === id)!.tapTargets, undefined, id);
    // Step 1 keeps STEREO too (the tour's LISTEN card invites MONO, where OUT draws one line named L+R ADDED).
    assert.deepEqual(step('phase.play').tapTargets, ['key:listen', 'chip:listen', 'key:flipr', 'chip:flipr', 'lane:delayr', 'key:src', 'chip:src', 'play']);
    assert.deepEqual(step('phase.flip').tapTargets, ['lane:delayr', 'key:flipr', 'chip:flipr', 'key:listen', 'chip:listen']);
    assert.deepEqual(step('phase.delay').tapTargets, ['key:listen', 'chip:listen', 'key:flipr', 'chip:flipr', 'lane:delayr']);
    assert.deepEqual(step('phase.undo').tapTargets, ['key:listen', 'chip:listen', 'lane:delayr', 'key:src', 'chip:src', 'key:flipr', 'chip:flipr']);
    assert.deepEqual(step('phase.noise').tapTargets, ['key:listen', 'chip:listen', 'lane:delayr', 'key:src', 'chip:src', 'key:flipr', 'chip:flipr']);
    assert.deepEqual(step('phase.clear').tapTargets, ['key:flipr', 'chip:flipr', 'lane:delayr']);
  });
  const now = (id: string, st: Record<string, unknown>, tray: string | null = null) => {
    const s = step(id);
    return TT.pulseTargets(s.tapTargets!, { walk, rule: s.done, keep: (s.keep ?? []).map((k) => k.rule), state: { ...START, ...st }, used: new Set<string>(), tray }, () => true);
  };
  it('the pulse walks the DO one target at a time; a kept value is pulsed only while it is off', () => {
    // Step 1 from the start: FLIP R and DELAY R are right, so SOURCE is already right too: ▶.
    assert.deepEqual(now('phase.play', {}), ['play']);
    assert.deepEqual(now('phase.play', { source: 'pink' }), ['key:src']);
    assert.deepEqual(now('phase.play', { source: 'pink' }, 'src'), ['chip:src']);
    assert.deepEqual(now('phase.play', { flipr: 1 }), ['key:flipr']);
    assert.deepEqual(now('phase.play', { delayr: 2 }), ['lane:delayr']);
    assert.deepEqual(now('phase.play', { listen: 1 }), ['key:listen']);
    assert.deepEqual(now('phase.play', { listen: 1 }, 'listen'), ['chip:listen']);
    // Step 2: FLIP R, then LISTEN.
    assert.deepEqual(now('phase.flip', {}), ['key:flipr']);
    assert.deepEqual(now('phase.flip', { flipr: 1 }), ['key:listen']);
    assert.deepEqual(now('phase.flip', { flipr: 1 }, 'listen'), ['chip:listen']);
    // Step 3 (MONO kept): FLIP R back, then the slider.
    assert.deepEqual(now('phase.delay', { flipr: 1, listen: 1 }), ['key:flipr']);
    assert.deepEqual(now('phase.delay', { listen: 1 }), ['lane:delayr']);
    assert.deepEqual(now('phase.delay', { flipr: 1, listen: 0 }), ['key:listen'], 'MONO lost: its keep pulses first');
    // Step 5: PINK NOISE, then FLIP R.
    assert.deepEqual(now('phase.noise', { flipr: 1, listen: 1, delayr: 1.1 }), ['key:src']);
    assert.deepEqual(now('phase.noise', { flipr: 1, listen: 1, delayr: 1.1, source: 'pink' }), ['key:flipr']);
  });
});

describe('6. the text is always true for what is on screen', () => {
  it('every step and card declares what its NOTICE / line needs (an empty list = checked, needs nothing)', () => {
    for (const s of walk.steps) assert.ok(Array.isArray(s.requires), s.id);
    for (const c of walk.tour) assert.ok(Array.isArray(c.requires), c.id);
  });
  it('what each NOTICE needs is pinned: the done rule or a requirement holds it', () => {
    const pins = (s: Step, f: (r: Rule) => boolean) => [...E.ruleLeaves(s.done as Rule), ...(s.requires ?? []).flatMap((r) => E.ruleLeaves(r.rule))].some(f);
    const is = (param: string, v: number | string) => (r: Rule) => ('param' in r && r.param === param && 'eq' in r && r.eq === v) || ('state' in r && r.state === param && r.eq === v);
    const delay = (v: number) => (r: Rule) => 'param' in r && r.param === 'delayr' && E.leafHolds(r, { delayr: v }) && !E.leafHolds(r, { delayr: v + 0.1 });
    // 1: L and R as one line, the graph flat at 100% → STEREO, NORMAL, 0 ms, SINE.
    assert.ok(pins(step('phase.play'), is('flipr', 0)) && pins(step('phase.play'), delay(0)));
    assert.ok(pins(step('phase.play'), is('listen', 0)) && pins(step('phase.play'), is('source', 'sine')));
    // 2: flat, SILENCE, the graph at 0% → FLIPPED, MONO, 0 ms.
    assert.ok(pins(step('phase.flip'), is('flipr', 1)) && pins(step('phase.flip'), is('listen', 1)) && pins(step('phase.flip'), delay(0)));
    // 3: nearly flat, the dot in the first gap, 5% KEPT → NORMAL, MONO, 1.1 ms, SINE.
    for (const f of [is('flipr', 0), is('listen', 1), delay(1.1), is('source', 'sine')]) assert.ok(pins(step('phase.delay'), f));
    // 4: full height, 100% KEPT → FLIPPED, MONO, 1.1 ms, SINE.
    for (const f of [is('flipr', 1), is('listen', 1), delay(1.1), is('source', 'sine')]) assert.ok(pins(step('phase.undo'), f));
    // 5: gaps on either flip, the noise at OUT unlike IN → PINK, MONO, 1.1 ms.
    for (const f of [is('source', 'pink'), is('listen', 1), delay(1.1)]) assert.ok(pins(step('phase.noise'), f));
    // 6: the gaps are gone, OUT matches IN → NORMAL, 0 ms, still PINK in MONO.
    for (const f of [is('flipr', 0), delay(0), is('source', 'pink'), is('listen', 1)]) assert.ok(pins(step('phase.clear'), f));
  });
  it('RATCHET (addendum): a step’s `requires` never names a value the NEXT step’s card asks to change — that is a `keep`', () => {
    for (let i = 0; i + 1 < walk.steps.length; i++) {
      for (const r of walk.steps[i].requires ?? []) assert.equal(RQ.nextTaskBreaks(r, walk.steps[i + 1]), false, `${walk.steps[i].id}: ${JSON.stringify(r.rule)}`);
    }
  });
  it('every keep is part of its step’s done rule (the engine counts only done + requires)', () => {
    for (const s of walk.steps) for (const k of s.keep ?? []) assert.ok(JSON.stringify(s.done).includes(JSON.stringify(k.rule)), `${s.id}: ${k.hint}`);
  });
  it('the L AND R, DELAY R and FLIP R cards in MONO: the restore line (STEREO) is added; THE DOT asks for SINE 440 Hz, THE GAPS for 2 ms or more, PINK NOISE for the noise; the rest need nothing', () => {
    const card = (id: string) => walk.tour.find((c) => c.id === id)!;
    const one = (id: string, st: Record<string, unknown>) => RQ.viewRestore({ kind: 'tour', at: 3, card: card(id), first: false }, { ...START, ...st });
    for (const id of ['lr', 'delayr', 'flipr']) {
      assert.equal(one(id, {}), null);
      const r = one(id, { listen: 1 });
      assert.ok(r, id);
      assert.deepEqual(r.lines, ['To see both L (left) and R (right) at OUT, tap LISTEN if its settings are closed, and pick STEREO.']);
      assert.deepEqual(r.tap, ['key:listen', 'chip:listen']);
    }
    assert.equal(one('tone', {}), null);
    assert.deepEqual(one('tone', { source: 'pink' })!.lines, ['To see the dot at 440 Hz (hertz), tap SOURCE if its settings are closed, and pick SINE 440 Hz.']);
    assert.deepEqual(one('gaps', {})!.lines, ['To see the gaps, drag the DELAY R slider to 2 ms (milliseconds) or more.']);
    assert.deepEqual(one('gaps', {})!.tap, ['lane:delayr']);
    assert.ok(one('gaps', { delayr: 1.9 }));
    assert.equal(one('gaps', { delayr: 2 }), null);
    assert.equal(one('gaps', { delayr: 10, flipr: 1, listen: 1, source: 'pink' }), null);
    assert.deepEqual(one('noise', {})!.lines, ['To see the noise, tap SOURCE if its settings are closed, and pick PINK NOISE.']);
    assert.equal(one('noise', { source: 'pink' }), null);
    for (const id of ['display', 'graph', 'scale', 'readouts', 'listen', 'src', 'play']) assert.equal(one(id, { listen: 1, flipr: 1, delayr: 4.4, source: 'pink' }), null, id);
  });
  it('step 1 after a tour that moved things: the "First, …" lines lead, in order (the later ones begin "Then"); from the start, the DO alone', () => {
    assert.deepEqual(RQ.stepDoNow(step('phase.play'), START).lead, []);
    assert.deepEqual(RQ.stepDoNow(step('phase.play'), { ...START, flipr: 1, delayr: 2.3 }).lead, [
      'First, tap FLIP R if its settings are closed, and pick NORMAL.',
      'Then double-tap the DELAY R slider to set 0 ms.',
    ]);
    assert.deepEqual(RQ.stepDoNow(step('phase.play'), { ...START, listen: 1, flipr: 1, delayr: 2.3 }).lead, [
      'First, tap LISTEN if its settings are closed, and pick STEREO.',
      'Then tap FLIP R if its settings are closed, and pick NORMAL.',
      'Then double-tap the DELAY R slider to set 0 ms.',
    ]);
  });
  it('step 3 with LISTEN on STEREO, step 3 on PINK NOISE, step 4 on PINK NOISE, step 6 on SINE in STEREO: the right line leads; step 5 from step 4 needs none', () => {
    assert.deepEqual(RQ.stepDoNow(step('phase.delay'), { ...START, flipr: 1 }).lead, ['First, tap LISTEN if its settings are closed, and pick MONO (L+R).']);
    assert.deepEqual(RQ.stepDoNow(step('phase.delay'), { ...START, listen: 1, source: 'pink' }).lead, ['First, to see the dot at 440 Hz (hertz), tap SOURCE if its settings are closed, and pick SINE 440 Hz.']);
    assert.deepEqual(RQ.stepDoNow(step('phase.noise'), { ...START, listen: 1, delayr: 1.1, flipr: 1 }).lead, [], 'PINK NOISE is the task itself, not a precondition');
    assert.deepEqual(RQ.stepDoNow(step('phase.undo'), { ...START, listen: 1, delayr: 1.1, source: 'pink' }).lead, ['First, tap SOURCE if its settings are closed, and pick SINE 440 Hz.']);
    // The slider cannot be dragged to an exact value blind: the line says where to read it (reader 2026-12-05).
    assert.deepEqual(RQ.stepDoNow(step('phase.undo'), { ...START, listen: 1, delayr: 0.5 }).lead, ['First, drag the DELAY R slider, or tap − or +, until DELAY R reads 1.1 ms.']);
    assert.deepEqual(RQ.stepDoNow(step('phase.noise'), { ...START, listen: 1, delayr: 2, flipr: 1 }).lead, ['First, drag the DELAY R slider, or tap − or +, until DELAY R reads 1.1 ms.']);
    assert.deepEqual(RQ.stepDoNow(step('phase.clear'), { ...START, listen: 0, delayr: 1.1, source: 'sine', flipr: 1 }).lead, [
      'First, to see the noise, tap SOURCE if its settings are closed, and pick PINK NOISE.',
      'Then, to see L (left) and R (right) added at OUT, tap LISTEN if its settings are closed, and pick MONO (L+R).',
    ]);
  });
  it('RATCHET: every step counts only with its requirements met (flow.ts stepRule)', () => {
    for (const s of walk.steps) {
      const rule = JSON.stringify(F.stepRule(s));
      for (const r of s.requires ?? []) assert.ok(rule.includes(JSON.stringify(r.rule)), `${s.id}: ${JSON.stringify(r.rule)}`);
    }
  });
  it('every restore control is a real anchor', () => {
    const ok = tapAnchors();
    for (const r of [...walk.steps.flatMap((s) => s.requires ?? []), ...walk.tour.flatMap((c) => c.requires ?? [])]) for (const a of r.tap ?? []) assert.ok(ok.has(a), a);
  });
});

describe('7. the whole walk, done as a student does it, from the start settings', () => {
  const items = F.walkItems(walk);
  const first = items.findIndex((it: { kind: string }) => it.kind === 'step');
  type V = { kind: string; n?: number; notice?: { n: number; step: { id: string } } };
  const at = (id: string) => items.findIndex((it: { kind: string; step?: { id: string } }) => it.kind === 'step' && it.step?.id === id);
  it('each step completes from where the one before leaves it, in order; no step waits on sound; the end card carries step 6’s NOTICE', () => {
    let s: Record<string, number | string | boolean> = { ...START };
    const r = F.createWalkRunner(walk, s, first);
    const go = (o: Record<string, number | string | boolean>) => {
      s = { ...s, ...o };
      r.setState(s);
    };
    const n = () => (r.view() as V).n;
    const seen = () => (r.view() as V).notice?.n;
    assert.equal(n(), 1);
    go({ playing: true });
    assert.equal(n(), 2, 'SINE 440 Hz, STEREO, NORMAL and 0 ms are the start: ▶ alone does step 1');
    assert.equal(seen(), 1);
    go({ flipr: 1 });
    assert.equal(n(), 2);
    go({ listen: 1 });
    assert.equal(n(), 3);
    go({ flipr: 0 });
    go({ delayr: 1 });
    assert.equal(n(), 3, '1.0 ms is not 1.1 ms');
    go({ delayr: 1.1 });
    assert.equal(n(), 4);
    go({ flipr: 1 });
    assert.equal(n(), 5);
    go({ flipr: 0 });
    go({ flipr: 1 });
    assert.equal(n(), 5, 'switching FLIP R on SINE does not count');
    go({ source: 'pink' });
    go({ flipr: 0 });
    assert.equal(n(), 5, 'one way is half the task');
    go({ flipr: 1 });
    // Version 1 waited here on a NEEDS SOUND card (the comb was heard, not drawn). It is on the
    // graph now: step 6's task at once, under step 5's NOTICE.
    assert.equal((r.view() as V).kind, 'do');
    assert.equal(n(), 6);
    assert.equal(seen(), 5);
    go({ flipr: 0 });
    assert.equal(n(), 6);
    go({ delayr: 0 });
    const v = r.view() as V;
    assert.equal(v.kind, 'free');
    assert.equal(v.notice?.n, 6);
    assert.equal(v.notice?.step.id, 'phase.clear');
  });
  it('step 5’s NOTICE under step 6’s task: switching LISTEN to STEREO or the source to SINE 440 Hz swaps it for its restore line; so does the end card with step 6’s NOTICE', () => {
    const MONO = 'To see L (left) and R (right) added at OUT, tap LISTEN if its settings are closed, and pick MONO (L+R).';
    const PINK = 'To see the noise, tap SOURCE if its settings are closed, and pick PINK NOISE.';
    let s: Record<string, number | string | boolean> = { ...START, playing: true, listen: 1, delayr: 1.1, flipr: 1, source: 'pink' };
    const r = F.createWalkRunner(walk, s, at('phase.noise'));
    for (const o of [{ flipr: 0 }, { flipr: 1 }]) {
      s = { ...s, ...o };
      r.setState(s);
    }
    assert.equal((r.view() as V).n, 6);
    assert.equal((r.view() as V).notice?.n, 5);
    assert.equal(RQ.viewRestore(r.view(), s), null);
    assert.deepEqual(RQ.viewRestore(r.view(), { ...s, listen: 0 })!.lines, [MONO]);
    assert.deepEqual(RQ.viewRestore(r.view(), { ...s, source: 'sine' })!.lines, [PINK]);
    for (const o of [{ flipr: 0 }, { delayr: 0 }]) {
      s = { ...s, ...o };
      r.setState(s);
    }
    assert.equal((r.view() as V).kind, 'free');
    assert.equal(RQ.viewRestore(r.view(), s), null);
    assert.deepEqual(RQ.viewRestore(r.view(), { ...s, listen: 0 })!.lines, [MONO]);
    assert.deepEqual(RQ.viewRestore(r.view(), { ...s, source: 'sine' })!.lines, [PINK]);
  });
  it('step 2 in either order: MONO first, then the flip, also counts at once', () => {
    let s: Record<string, number | string | boolean> = { ...START, playing: true, listen: 1 };
    const r = F.createWalkRunner(walk, s, at('phase.flip'));
    s = { ...s, flipr: 1 };
    r.setState(s);
    assert.equal((r.view() as V).n, 3);
  });
  it('step 2 with DELAY R off 0 ms: the flat line is not there, so it does not count until DELAY R is back', () => {
    let s: Record<string, number | string | boolean> = { ...START, playing: true, delayr: 0.5 };
    const r = F.createWalkRunner(walk, s, at('phase.flip'));
    s = { ...s, flipr: 1, listen: 1 };
    r.setState(s);
    assert.equal((r.view() as V).n, 2);
    s = { ...s, delayr: 0 };
    r.setState(s);
    assert.equal((r.view() as V).n, 3);
  });
  it('step 3: the slider is judged on release, then the 1 s beat', () => {
    let s: Record<string, number | string | boolean> = { ...START, listen: 1, flipr: 0 };
    const r = F.createWalkRunner(walk, s, at('phase.delay'), { deferDone: true });
    const g = SG.createDoneGate(() => r);
    const feed = (o: Record<string, number>, dragging: boolean, t: number) => {
      s = { ...s, ...o };
      return g.change(s, dragging, t);
    };
    assert.equal(feed({ delayr: 1.1 }, true, 0), 'held', 'never mid-drag');
    assert.equal(feed({}, false, 10), 'done');
    assert.equal(g.tick(1009), false);
    assert.equal(g.tick(1010), true);
    assert.equal((r.view() as V).n, 4);
  });
  it('Show me: every step but ▶ (step 1) can be shown, source picks included', () => {
    const setters = Object.fromEntries([...PARAMS.map((p) => p.name), 'source'].map((n) => [n, { set: () => {} }]));
    const showable = walk.steps.filter((s) => s.done && E.ruleShowable(s.done, setters)).map((s) => s.id);
    // A source pick has a setter (evaluate.ts ruleShowable, Limiter builder 2026-11-30); ▶ never.
    assert.deepEqual(showable, ['phase.flip', 'phase.delay', 'phase.undo', 'phase.noise', 'phase.clear']);
    assert.deepEqual(E.showMePlan(step('phase.delay').done as Rule, { ...START, listen: 1, flipr: 1 }), [
      { param: 'flipr', value: 0 },
      { param: 'delayr', value: 1.1 },
    ]);
    assert.deepEqual(E.showMePlan(step('phase.clear').done as Rule, { ...START, flipr: 1, delayr: 1.1 }), [
      { param: 'flipr', value: 0 },
      { param: 'delayr', value: 0 },
    ]);
  });
});

describe('8. words: every instruction names what to tap, what opens, what to pick, exactly as drawn', () => {
  /** Every option label the Phase page draws. */
  const LABELS = new Set<string>([...PHASE.matchAll(/\{ label: '([^']+)', value:/g)].map((m) => m[1]));
  LABELS.add('SINE 440 Hz');
  LABELS.add('PINK NOISE');
  const cfg = code('src/screens/lab/fxLabConfigs.tsx');
  assert.match(cfg, /const SRC_PINK = \{ label: 'PINK NOISE'/);
  assert.match(cfg, /const srcSine = \(hz: number\) => \(\{ label: `SINE \$\{hz\} Hz`/);
  /** Option-like words in an instruction. */
  const quoted = (t: string): string[] => [...t.matchAll(/FLIPPED Ø|NORMAL|STEREO|MONO \(L\+R\)|SINE \d+ Hz|PINK NOISE/g)].map((m) => m[0]);
  const texts = () => [
    ...walk.tour.map((c) => ({ id: `tour.${c.id}`, text: c.line, tray: ['flipr', 'listen', 'src'].includes(c.id) })),
    ...walk.tour.flatMap((c) => (c.requires ?? []).map((r) => ({ id: `tour.${c.id}.restore`, text: r.restore, tray: false }))),
    ...walk.steps.map((s) => ({ id: s.id, text: [...(s.keep ?? []).map((k) => k.hint), s.do].join(' '), tray: false })),
    ...walk.steps.flatMap((s) => (s.requires ?? []).map((r) => ({ id: `${s.id}.restore`, text: r.restore, tray: false }))),
  ];
  it('RATCHET: a tour card that opens a row says so, says what to pick, and names every chip', () => {
    for (const t of texts().filter((x) => x.tray)) {
      assert.match(t.text, /\bA row of settings opens\b/, `${t.id}: does not say what opens`);
      assert.match(t.text, /\b[Pp]ick\b/, `${t.id}: does not say what to pick`);
      assert.ok(quoted(t.text).length > 0, t.id);
    }
    assert.match(walk.tour.find((c) => c.id === 'flipr')!.line, /Pick NORMAL or FLIPPED Ø\. FLIPPED Ø turns R upside down, so its wave goes down where it went up\./);
    assert.match(walk.tour.find((c) => c.id === 'listen')!.line, /Pick STEREO or MONO \(L\+R\)/);
    assert.match(walk.tour.find((c) => c.id === 'src')!.line, /Pick SINE 440 Hz or PINK NOISE \(a steady hiss\)\./);
    // What changes, and where to look: the picked sound is drawn at IN (PhaseFlow, pinned in section 0).
    assert.match(walk.tour.find((c) => c.id === 'src')!.line, /The sound at IN changes to the one you pick, the same in L and R\.$/);
  });
  it('RATCHET: every option label quoted is drawn on the page, character for character', () => {
    for (const t of texts()) for (const q of quoted(t.text)) assert.ok(LABELS.has(q), `${t.id}: "${q}" is not a label on the page`);
  });
  it('action → result: the tap first, then (its own sentence) what changes and where to look', () => {
    for (const c of walk.tour.filter((x) => ['delayr', 'flipr', 'listen', 'src'].includes(x.id))) {
      assert.match(c.line, c.id === 'delayr' ? /Drag the slider/ : /^Tap [A-Z ]+\./, c.id);
      assert.ok(c.line.split(/(?<=\.)\s+/).length >= 2, `${c.id}: the result is its own sentence`);
      assert.match(c.line, /OUT|IN/, `${c.id}: says where to look`);
    }
  });
  it('the DO names a control inside no group key (this lab has none): every tray is one key', () => {
    assert.doesNotMatch(PHASE, /groups:/);
  });
});

describe('9. the opening card, abbreviations, done lines', () => {
  const PARTS = /[▸▶ⓘ■Ø]|\b(IN|OUT|DELAY R|FLIP R|LISTEN|SOURCE|SINE|PINK|STEREO|MONO|NORMAL|FLIPPED|GUIDE ME|LAB NOTES|DESIGNED RESPONSE|CORRELATION)\b/;
  it('RATCHET: the opening card calms: learn ≤ 90 characters, two sentences, no control or screen-part names', () => {
    const { learn, next } = walk.walkIntro!;
    assert.ok(learn.length <= 90, `${learn.length}`);
    assert.equal(`${learn} ${next}`.split(/(?<=[.!?])\s+/).filter((x) => x.trim()).length, 2);
    assert.doesNotMatch(`${learn} ${next}`, PARTS);
    assert.doesNotMatch(`${learn} ${next}`, /\byour\b/i);
    assert.match(next, /^You’ll flip and delay one side of a stereo sound yourself/);
  });
  const map = walk.abbreviations ?? {};
  const TOKEN: Record<string, RegExp> = { L: /\bL\b/, R: /\bR\b/, ms: /\d\s?ms\b/, Hz: /\bHz\b/ };
  const explained = (t: string, abbr: string) => t.includes(`(${map[abbr]})`) || t.includes(`= ${map[abbr]}`);
  const inOrder = (): { id: string; text: string }[] => [
    { id: 'opening', text: `${walk.walkIntro!.learn} ${walk.walkIntro!.next}` },
    ...walk.tour.map((c) => ({ id: `tour.${c.id}`, text: c.line })),
    ...walk.steps.flatMap((s) => [
      ...(s.keep ?? []).map((k, i) => ({ id: `${s.id}.keep${i + 1}`, text: k.hint })),
      { id: `${s.id}.do`, text: s.do },
      { id: `${s.id}.done`, text: s.doneLine ?? '' },
      { id: `${s.id}.notice`, text: s.notice },
      { id: `${s.id}.why`, text: s.why },
    ]),
    { id: 'free', text: `${walk.freePlay} ${ST.SCREEN_INTRO_WALK_NOTE}` },
  ];
  const anyTime = () => [...walk.tour.flatMap((c) => (c.requires ?? []).map((r) => ({ id: `tour.${c.id}.restore`, text: r.restore }))), ...walk.steps.flatMap((s) => (s.requires ?? []).map((r) => ({ id: `${s.id}.restore`, text: r.restore })))];
  it('the map: L (left), R (right), ms (milliseconds), Hz (hertz)', () => {
    assert.deepEqual(map, { L: 'left', R: 'right', ms: 'milliseconds', Hz: 'hertz' });
  });
  it('RATCHET: the first card that uses each short form writes it out; a line that can show any time always does', () => {
    for (const abbr of Object.keys(map)) {
      const first = inOrder().find((t) => TOKEN[abbr].test(t.text));
      if (first) assert.ok(explained(first.text, abbr), `${abbr} first appears on ${first.id} without (${map[abbr]})`);
    }
    // DELAY R and FLIP R are names printed on their keys, not a short form of "right" to work out.
    const bare = (t: string) => t.replace(/\b(DELAY|FLIP) R\b/g, '');
    for (const t of anyTime()) for (const abbr of Object.keys(map)) if (TOKEN[abbr].test(bare(t.text))) assert.ok(explained(t.text, abbr), `${t.id}: ${abbr} not written out`);
  });
  it('RATCHET: every ALL-CAPS short word (2–5 letters) is a plain word or an on-screen label, or it is in the map', () => {
    const KNOWN = new Set(['IN', 'OUT', 'DELAY', 'FLIP', 'MONO', 'SINE', 'PINK', 'NOISE', 'THE', 'TWO', 'SIDES', 'EACH', 'OTHER', 'ADDED', 'KEPT', 'GUIDE', 'ME', 'STEP', 'BY']);
    const unknown = new Set<string>();
    for (const t of [...inOrder(), ...anyTime()]) for (const m of t.text.matchAll(/\b[A-Z]{2,5}\b/g)) if (!KNOWN.has(m[0]) && !(m[0] in map)) unknown.add(m[0]);
    assert.deepEqual([...unknown], []);
  });
  it('RATCHET: every step says what the student did: ≤ 60 characters, "You …", the exact labels', () => {
    for (const s of walk.steps) {
      assert.ok(s.doneLine && s.doneLine.length <= SG.DONE_LINE_MAX, `${s.id}: ${s.doneLine?.length}`);
      assert.match(s.doneLine!, /^You /, s.id);
    }
    assert.equal(step('phase.play').doneLine, 'You picked SINE 440 Hz and pressed play.');
    assert.equal(step('phase.delay').doneLine, 'You set FLIP R to NORMAL and DELAY R to 1.1 ms.');
  });
});

describe('rule 74 (owner 2026-12-06: "what that means to the AUDIO!"): picture lines also say what is heard', () => {
  const tour = (id: string) => walk.tour.find((c) => c.id === id)!.line;
  it('every tour line or step NOTICE that says what is shown also says what is heard', () => {
    const all = [...walk.tour.map((c) => c.line), ...walk.steps.map((s) => s.notice)];
    for (const t of all) {
      if (!/\bshown\b/.test(t)) continue;
      assert.match(t, /\b(heard|hear|sounds?|speakers?|vanishes|quieter|louder|mono|hiss)\b/i, `a picture with no sound: ${t}`);
    }
  });
  it('every step NOTICE names what is heard, with the true sound of its setting (phaseScreenGuides header: 1.1 ms in MONO nearly vanishes, FLIPPED Ø returns, PINK NOISE combs)', () => {
    for (const s of walk.steps) assert.match(s.notice, /\b(heard|hear|sounds?|speakers?|vanishes|quieter|louder|mono|hiss)\b/i, s.id);
    assert.match(step('phase.play').notice, /both speakers play the same tone/);
    assert.match(step('phase.delay').notice, /nearly flat: the tone nearly vanishes/);
    assert.match(step('phase.undo').notice, /full height: the tone is heard at full volume/);
    assert.match(step('phase.noise').notice, /sounds hollow/);
    assert.match(step('phase.clear').notice, /no longer sounds hollow/);
  });
  it('the tour lines that still show a picture with no sound are the known HOLDs (L AND R, FLIP R), no more', () => {
    // HOLD (sweep 2026-12-06): "lr" is at its 200-character budget; "flipr" has no true STEREO sound claim in the
    // truth sheet, and its MONO claim needs the word "delay", which the POLARITY IS NOT PHASE test bans here.
    assert.match(tour('noise'), /as a hiss is many waves added up/);
    for (const id of ['lr', 'flipr']) assert.doesNotMatch(tour(id), /(heard|hear|speakers?|silence)/i, `${id}: fixed? then drop it from this HOLD list`);
  });
});
