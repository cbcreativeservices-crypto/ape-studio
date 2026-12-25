/**
 * Guided walkthrough, WAVE 1 batch B: the STEREO IMAGING lab's EXPLORE walk
 * (src/screens/lab/walks/stereoWalk.ts), pinned to the builder guide Part 2H,
 * docs/walkthrough/CALLOUT_RULEBOOK.md and the batch B addendum, plus what is
 * special to this lab:
 *   • VERSION 2 (2026-12-05, the standard the owner signed off for Compression
 *     on 2026-12-04): the lab has its own display (fxAnim StereoFlow; its
 *     numbers are stereoScope.ts). IN and OUT draw the picked SOURCE, L amber
 *     and R blue; OUT runs the engine's order (the SIDE through BASS, × WIDTH,
 *     MONO CHECK, PAN last). Under the waves a GREEN graph shows how much SIDE
 *     is left at each frequency (THE SIDE AFTER THE GREEN STAGE, AT EACH
 *     FREQUENCY), with the reason written on it when there is none (NO SIDE: …).
 *     So BASS is SEEN (version 1 showed it as a line of words) and no step
 *     needs sound or LAB NOTES;
 *   • M/S (MID/SIDE), L (left) and R (right) are written out on first use;
 *   • BASS is LOCKED (key grayed, readout "—") while MONO CHECK is ON or WIDTH
 *     is 0%: anything that asks for BASS asks first for what unlocks it;
 *   • `source` reads 'pink' for both PINK NOISE · STEREO and · MONO, so the
 *     walk reads the page's `monoSource` and `srcHz` (engine fix 2026-11-30).
 * Every claim a card or a NOTICE makes is re-run here on the model, over every
 * setting its done rule and requirements allow.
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

const { STEREO_WALK, STEREO_NEEDS } = await import('../src/screens/lab/walks/stereoWalk.ts');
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
const SS = await import('../src/screens/lab/stereoScope.ts');

const walk = STEREO_WALK!;
type Walk = typeof walk;
type Step = Walk['steps'][number];
type Card = Walk['tour'][number];
type Rule = NonNullable<Step['done']>;
type State = Record<string, number | string | boolean>;
type Src = 'sine' | 'pink' | 'mono' | 'monoSine';
const lower = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
const asList = <X,>(a: X | X[] | undefined): X[] => (a == null ? [] : Array.isArray(a) ? a : [a]);
const step = (id: string) => walk.steps.find((s) => s.id === id)!;
const card = (id: string) => walk.tour.find((c) => c.id === id)!;
const json = (x: unknown) => JSON.stringify(x);

const CONFIGS = code('src/screens/lab/fxLabConfigs.tsx');
const STEREO = CONFIGS.slice(CONFIGS.indexOf('const stereoConfig: FxLabConfig = {'), CONFIGS.indexOf('export const StereoLabScreen'));
const ANIM = code('src/screens/lab/fxAnim.tsx');
/** StereoFlow, the Stereo lab's display (2026-12-05). */
const FLOW = ANIM.slice(ANIM.indexOf('function StereoFlow('), ANIM.indexOf('function FlowBody('));
const MODEL = code('src/screens/lab/stereoScope.ts');

/** The page's controls by walk name (FxLabScreen fxWalkName: short ?? label). */
const PARAMS = [...STEREO.matchAll(/label: '([^']+)'(?:, short: '([^']+)')?, paramId: P\.(\w+)/g)].map((m) => ({ name: lower(m[2] ?? m[1]), id: m[3] }));
const BEZEL = [...STEREO.matchAll(/\{ k: '([A-Z ]+)'(?:, kNarrow: '[A-Z]+')?, paramId: P\.\w+/g)].map((m) => lower(m[1]));
/** What each control can reach, read from the source and pinned here. */
const REACH: Record<string, { min: number; max: number } | number[]> = {
  width: { min: 0, max: 200 },
  pan: [-1, 0, 1],
  bass: [0, 120],
  monocheck: [0, 1],
  // The page's source flags (FxLabScreen walkRaw): only PINK NOISE · MONO is
  // monoCompare; the noise sources have no frequency, the sine is 440 Hz.
  monoSource: [true, false] as unknown as number[],
  srcHz: [0, 440],
};
/** The width fader snaps to 5% (fxLabConfigs: Math.round(v / 5) * 5). */
const WIDTH_GRID = [...Array(41).keys()].map((i) => i * 5);
/** The defaults the page opens with (web preview: engine 10 sources, PINK NOISE · STEREO first). */
const START: State = { width: 100, pan: 0, bass: 0, monocheck: 0, source: 'pink', monoSource: false, srcHz: 0, playing: false, tempo: 0 };
const MONO: State = { source: 'pink', monoSource: true, srcHz: 0 };
const ST_PINK: State = { source: 'pink', monoSource: false, srcHz: 0 };
const ST_SINE: State = { source: 'sine', monoSource: false, srcHz: 440 };
/** Where the tour leaves the page: its THE DOT card asks for SINE 440 Hz · STEREO. */
const TOUR_END: State = { ...START, ...ST_SINE };

// ── the model, run the way the display runs it ──────────────────────────────
/** The display's source for a page state (StereoFlow: monoIn and srcIsNoise). */
const srcOf = (st: State): Src => (st.monoSource ? 'mono' : st.srcHz === 440 ? 'sine' : 'pink');
const PARTS: Record<Src, ReturnType<typeof SS.stereoParts>> = { sine: SS.stereoParts('sine'), pink: SS.stereoParts('pink'), mono: SS.stereoParts('mono'), monoSine: SS.stereoParts('monoSine') };
/** 200 moments, 0.07 ms apart: 14 ms, past three cycles of the sine and most of the noise's lowest. */
const TIMES = [...Array(200).keys()].map((i) => i * 0.00007);
const outOf = (st: State) => TIMES.map((t) => SS.stereoOutAt(PARTS[srcOf(st)], t, Number(st.width), Number(st.pan), st.monocheck === 1, Number(st.bass) > 0));
const inOf = (st: State) => TIMES.map((t) => SS.stereoInAt(PARTS[srcOf(st)], t));
const maxAbs = (xs: number[]) => Math.max(...xs.map(Math.abs));
const rms = (xs: number[]) => Math.sqrt(xs.reduce((a, x) => a + x * x, 0) / xs.length);
/** L and R drawn as one line. */
const oneLine = (lr: [number, number][]) => lr.every(([l, r]) => Math.abs(l - r) < 1e-9);
const shareOf = (st: State, f: number) => SS.stereoSideShare(f, srcOf(st), Number(st.width), st.monocheck === 1, Number(st.bass));
const noteOf = (st: State) => SS.stereoNoSideNote(srcOf(st), Number(st.width), st.monocheck === 1);

/** Every setting the page can be in, playing. */
const ALL_STATES: State[] = WIDTH_GRID.flatMap((width) =>
  [-1, 0, 1].flatMap((pan) => [0, 120].flatMap((bass) => [0, 1].flatMap((monocheck) => [MONO, ST_PINK, ST_SINE].map((src) => ({ ...START, playing: true, width, pan, bass, monocheck, ...src }))))),
);
const holdsAll = (rules: Rule[], st: State) => rules.every((r) => E.ruleLeaves(r).every((l: Rule) => E.leafHolds(l, st)));
/** The settings a tour card's words are shown on (its requirements met). */
const cardStates = (c: Card) => ALL_STATES.filter((st) => holdsAll((c.requires ?? []).map((r) => r.rule as Rule), st));
/** The settings a step's NOTICE is shown on: its whole rule (done + requires) holds at its end. */
const stepStates = (s: Step) => ALL_STATES.filter((st) => RQ.ruleEndHolds(F.stepRule(s)!, st));

describe('0. the page, read from the source', () => {
  it('the Stereo controls by name, their readouts, chips, the fader and the sources', () => {
    assert.deepEqual(PARAMS.map((p) => p.name), ['width', 'pan', 'bass', 'monocheck']);
    assert.deepEqual(BEZEL, ['width', 'pan', 'bass', 'monocheck']);
    assert.match(STEREO, /fader: \{ min: 0, max: 200, snap: \(v\) => Math\.round\(v \/ 5\) \* 5,/);
    assert.match(STEREO, /\{ label: 'L', value: -1,[^}]*\},\s*\{ label: 'CENTER', value: 0,[^}]*\},\s*\{ label: 'R', value: 1,/);
    assert.match(STEREO, /label: 'BASS-MONO', short: 'BASS',[\s\S]*?\{ label: 'OFF', value: 0,[^}]*\},\s*\{ label: '120 Hz', value: 120,/);
    assert.match(STEREO, /label: 'MONO CHECK',[\s\S]*?\{ label: 'OFF', value: 0,[^}]*\},\s*\{ label: 'ON', value: 1,/);
    assert.match(STEREO, /stereoSources: \[SRC_PINK_STEREO, SRC_SINE_STEREO, SRC_PINK_MONO\]/);
    assert.match(CONFIGS, /label: 'PINK NOISE · STEREO'/);
    assert.match(CONFIGS, /label: 'SINE 440 Hz · STEREO'/);
    assert.match(CONFIGS, /label: 'PINK NOISE · MONO'/);
    assert.match(STEREO, /initial: 100,/);
    // BASS is ignored (LOCKED, "—") with MONO CHECK on or WIDTH 0%.
    assert.match(STEREO, /paramId === P\.bassMonoHz && \(v\[P\.monoFold\] > 0\.5 \|\| v\[P\.widthPct\] === 0\)/);
  });
  it('the walk is registered for the Stereo lab', () => {
    assert.equal(fxWalkFor('stereo'), walk);
    assert.equal(walk.id, 'stereo.explore');
    assert.equal(walk.version, 2);
    assert.equal(walk.title, 'STEREO IMAGING LAB');
  });
  it('the page tells the sources apart: `source` is the generator mode ("pink" twice), `monoSource` marks PINK NOISE · MONO, `srcHz` the sine', () => {
    const fx = code('src/screens/lab/FxLabScreen.tsx');
    assert.match(fx, /source: sources\[sourceIdx\]\.walkKey \?\? sourceKeyForGen\(sources\[sourceIdx\]\.gen\)/);
    assert.match(fx, /walkRaw\.monoSource = sources\[sourceIdx\]\.monoCompare === true;/);
    assert.match(fx, /walkRaw\.srcHz = sources\[sourceIdx\]\.gen\.frequency \?\? 0;/);
    assert.match(CONFIGS, /const SRC_PINK_MONO = \{\s*label: 'PINK NOISE · MONO'[\s\S]{0,120}?monoCompare: true,/);
    // Each source answers exactly one of the three rules the walk uses.
    const isMono = { param: 'monoSource', eq: true } as Rule;
    const isStereoPink = { all: [{ param: 'monoSource', eq: false }, { param: 'srcHz', eq: 0 }] } as Rule;
    const isStereo = { param: 'monoSource', eq: false } as Rule;
    const holds = (r: Rule, st: State) => E.ruleLeaves(r).every((l: Rule) => E.leafHolds(l, st));
    assert.deepEqual([MONO, ST_PINK, ST_SINE].map((st) => holds(isMono, st)), [true, false, false]);
    assert.deepEqual([MONO, ST_PINK, ST_SINE].map((st) => holds(isStereoPink, st)), [false, true, false]);
    assert.deepEqual([MONO, ST_PINK, ST_SINE].map((st) => holds(isStereo, st)), [false, true, true]);
    assert.deepEqual([MONO, ST_PINK, ST_SINE].map(srcOf), ['mono', 'pink', 'sine']);
  });
  it('the M glass, and what the page hands the display: the source (monoIn, srcIsNoise), WIDTH, PAN, MONO CHECK, BASS', () => {
    // the tall glass (the waves and the graph both fit), as the Phase lab's
    assert.match(code('src/screens/lab/FxLabScreen.tsx'), /config\.labId === 'stereo' \? \{ size: 'M' as const \} : \{\}/);
    assert.match(STEREO, /anim: \(v, src\) => \(\{\s*kind: 'stereo',\s*flavor: 'width',/);
    assert.match(STEREO, /widthPct: v\[P\.widthPct\],/);
    assert.match(STEREO, /monoFold: v\[P\.monoFold\] > 0\.5,/);
    // a source with no stereo spread is the same in L and R (PINK NOISE · MONO; before engine 10, every source)
    assert.match(STEREO, /monoIn: src\?\.monoCompare === true \|\| !\(src\?\.gen\?\.stereoSpreadRad\),\s*srcIsNoise: isNoiseSrc\(src\),\s*bassMonoHz: v\[P\.bassMonoHz\],/);
    assert.match(CONFIGS, /const SRC_PINK_STEREO = \{\s*label: 'PINK NOISE · STEREO', short: 'ST PINK',\s*gen: \{ mode: GEN_MODES\.pink, stereoSpreadRad: STEREO_TEST_LR_RAD \},/);
    assert.match(CONFIGS, /const SRC_SINE_STEREO = \{\s*label: 'SINE 440 Hz · STEREO', short: 'ST 440',\s*gen: \{ mode: GEN_MODES\.sine, frequency: 440, stereoSpreadRad: STEREO_TEST_LR_RAD \},/);
    // the dispatcher: the Phase lab has its own display; every other 'stereo' model is StereoFlow
    assert.match(ANIM, /if \(model\.flavor === 'phase'\) \{\s*return <PhaseFlow [^\n]*\/>;\s*\}\s*return \(\s*<StereoFlow\s+w=\{w\}\s+active=\{active\}\s+label=\{label\}\s+widthPct=\{model\.widthPct\}\s+pan=\{model\.pan\}\s+monoFold=\{model\.monoFold\}\s+monoIn=\{model\.monoIn\}\s+srcIsNoise=\{model\.srcIsNoise\}\s+bassMonoHz=\{model\.bassMonoHz\}\s*\/>/);
    assert.match(ANIM, /case 'stereo': return model\.flavor === 'phase' \? 'FLIP · DELAY' : 'M\/S WIDTH';/);
  });
  it('the display code (fxAnim StereoFlow) draws from stereoScope.ts: the picked source, the engine order at OUT, one scale per source, the graph, the dot, the reading and the NO SIDE words', () => {
    assert.ok(FLOW.length > 4000, 'StereoFlow found');
    assert.match(ANIM, /import \{ STEREO_BASS_HZ, STEREO_HZ_ROW, STEREO_SHARE_MAX, STEREO_TONE_HZ, stereoCurve, stereoHzFrac, stereoNoSideNote, stereoParts, stereoPeakOf, stereoSideShare, stereoSrcIsMono, stereoSrcIsSine, stereoToneText, type StereoSrc \} from '\.\/stereoScope';/);
    // the picked SOURCE is what is drawn
    assert.match(FLOW, /const src: StereoSrc = monoIn \? \(srcIsNoise \? 'mono' : 'monoSine'\) : srcIsNoise \? 'pink' : 'sine';/);
    assert.match(FLOW, /const parts = useMemo\(\(\) => stereoParts\(src\), \[src\]\);/);
    // one scale per source, never a control (rule 61)
    assert.match(FLOW, /const A = useMemo\(\(\) => \(\(\(hw - COMP_TOP_ROW - COMP_BOT_ROW\) \/ 2\) \* 0\.94\) \/ stereoPeakOf\(src\), \[src, hw\]\);/);
    // IN: L = MID + SIDE, R = MID − SIDE
    assert.match(FLOW, /v \+= \(mRe\[j\] \+ sRe\[j\]\) \* Math\.sin\(th\) \+ \(mIm\[j\] \+ sIm\[j\]\) \* Math\.cos\(th\);/);
    assert.match(FLOW, /v \+= \(mRe\[j\] - sRe\[j\]\) \* Math\.sin\(th\) \+ \(mIm\[j\] - sIm\[j\]\) \* Math\.cos\(th\);/);
    // OUT, both traces: the SIDE through BASS, × WIDTH, MONO CHECK takes it away, PAN last
    assert.equal((FLOW.match(/const wd = widthG\.value \* \(1 - foldG\.value\);/g) ?? []).length, 2);
    assert.equal((FLOW.match(/sd \+= \(sRe\[j\] \+ bg \* \(sbRe\[j\] - sRe\[j\]\)\) \* sn \+ \(sIm\[j\] \+ bg \* \(sbIm\[j\] - sIm\[j\]\)\) \* cs;/g) ?? []).length, 2);
    assert.match(FLOW, /const gL = Math\.cos\(\(\(panG\.value \+ 1\) \* Math\.PI\) \/ 4\) \* Math\.SQRT2;/);
    assert.match(FLOW, /const gR = Math\.sin\(\(\(panG\.value \+ 1\) \* Math\.PI\) \/ 4\) \* Math\.SQRT2;/);
    assert.match(FLOW, /const y = mid - A \* \(m \+ sd \* wd\) \* gL;/);
    assert.match(FLOW, /const y = mid - A \* \(m - sd \* wd\) \* gR;/);
    // the graph: from the model, never from PAN
    assert.match(FLOW, /const pts = stereoCurve\(src, widthPct, monoFold, bassMonoHz, Math\.max\(24, Math\.round\(\(gx1 - gx0\) \/ 3\)\)\);/);
    assert.match(FLOW, /\}, \[src, widthPct, monoFold, bassMonoHz, gx0, gx1, gy0, gy1\]\);/);
    assert.match(FLOW, /dot\.addCircle\(xOf\(STEREO_TONE_HZ\), yOf\(stereoSideShare\(STEREO_TONE_HZ, src, widthPct, monoFold, bassMonoHz\)\), 3\.4\);/);
    assert.match(FLOW, /const noSide = stereoNoSideNote\(src, widthPct, monoFold\);/);
    assert.match(FLOW, /const toneText = stereoToneText\(src, widthPct, monoFold, bassMonoHz\);/);
    assert.match(FLOW, /const showTone = stereoSrcIsSine\(src\);/);
    // its title, in the stage's GREEN; the line and the fill GREEN too (amber is L on this display)
    assert.match(FLOW, /color: STAGE_GREEN \}\]\}>\s*THE SIDE AFTER THE GREEN STAGE, AT EACH FREQUENCY\s*<\/Text>/);
    assert.match(FLOW, /<Path path=\{graph\.line\} color=\{STAGE_GREEN\} style="stroke"/);
    assert.match(FLOW, /\{src === 'pink' \? <Path path=\{graph\.area\} color=\{STAGE_GREEN\} opacity=\{0\.14\} \/> : null\}/);
    assert.doesNotMatch(FLOW, /graph\.(line|area)\} color=\{AMBER\}/);
    // the dashed 100% line is drawn AFTER (over) the line, so it shows where the line lies on it (rule 50)
    assert.ok(FLOW.indexOf('<Path path={graph.ref}') > FLOW.indexOf('<Path path={graph.line}'), 'the dashed line on top');
    // the dot and the reading with the sine only; the NO SIDE words whenever there are some
    assert.match(FLOW, /\{showTone \? <Path path=\{graph\.dot\} color=\{colors\.textPrimary\} \/> : null\}/);
    assert.match(FLOW, /\{toneText\}/);
    assert.match(FLOW, /\{noSide \? \(\s*<Text[^>]*>\s*\{noSide\}\s*<\/Text>\s*\) : null\}/);
    // the note under IN: which source is drawn
    assert.match(FLOW, /note=\{stereoSrcIsMono\(src\) \? \(srcIsNoise \? 'MONO: SAME NOISE IN L AND R' : 'MONO: SAME TONE IN L AND R'\) : 'STEREO: L AND R DIFFER'\}/);
    assert.match(FLOW, /legend=\{\[\{ label: 'L', color: AMBER \}, \{ label: 'R', color: BLUE \}\]\}/);
    // the named parts the walk lights (rule 41)
    assert.deepEqual([...FLOW.matchAll(/useGuideRegion\('(stereo\.[a-z]+)', [a-z]+Ref\)/g)].map((m) => m[1]), ['stereo.wave', 'stereo.in', 'stereo.out', 'stereo.graph', 'stereo.tone', 'stereo.reading', 'stereo.low']);
    // version 1 is gone: its constant, its words and the Phase lab's branches
    assert.doesNotMatch(ANIM, /\bconst STEREO_A\b/);
    assert.doesNotMatch(FLOW, /TONE 440 Hz: NO CHANGE|STEREO TEST TONE|PART OF THE NOISE|BASS-MONO|\bflavor\b|\binvertR\b|\bdelayRms\b|\bcancelled\b/);
  });
});

describe('1. the display law (stereoScope.ts), by number', () => {
  const at = (src: Src, o: { width?: number; pan?: number; fold?: boolean; bass?: boolean }) => TIMES.map((t) => SS.stereoOutAt(PARTS[src], t, o.width ?? 100, o.pan ?? 0, o.fold ?? false, o.bass ?? false));
  const inAt = (src: Src) => TIMES.map((t) => SS.stereoInAt(PARTS[src], t));
  it('the sources as drawn: the sine is one sine, R 1.1 rad behind L; PINK NOISE is nineteen sines, four below 120 Hz and one at 440; the mono sources are the same in L and R', () => {
    assert.equal(SS.STEREO_TONE_HZ, 440);
    assert.equal(SS.STEREO_BASS_HZ, 120);
    assert.equal(PARTS.sine.length, 1);
    assert.equal(PARTS.pink.length, 19);
    assert.deepEqual(PARTS.pink.map((p) => p.f), [...SS.STEREO_NOISE_HZ]);
    assert.ok(SS.STEREO_NOISE_HZ.includes(440));
    assert.equal(SS.STEREO_NOISE_HZ.filter((f) => f < 120).length, 4);
    for (const t of TIMES) {
      const [l, r] = SS.stereoInAt(PARTS.sine, t);
      assert.ok(Math.abs(l - Math.sin(2 * Math.PI * 440 * t)) < 1e-9 && Math.abs(r - Math.sin(2 * Math.PI * 440 * t - SS.STEREO_LR_RAD)) < 1e-9);
    }
    for (const src of ['mono', 'monoSine'] as const) assert.ok(oneLine(inAt(src)), src);
    assert.ok(!oneLine(inAt('sine')) && !oneLine(inAt('pink')));
    assert.deepEqual([SS.stereoSrcIsMono('mono'), SS.stereoSrcIsMono('monoSine'), SS.stereoSrcIsMono('pink'), SS.stereoSrcIsMono('sine')], [true, true, false, false]);
    assert.deepEqual([SS.stereoSrcIsSine('mono'), SS.stereoSrcIsSine('monoSine'), SS.stereoSrcIsSine('pink'), SS.stereoSrcIsSine('sine')], [false, true, false, true]);
  });
  it('STEREO_LR_RAD is fxViz’s STEREO_TEST_LR_RAD (what the generator spreads the stereo sources by)', () => {
    const viz = code('src/features/lab/fxViz.tsx').match(/export const STEREO_TEST_LR_RAD = ([\d.]+);/);
    assert.ok(viz);
    assert.equal(SS.STEREO_LR_RAD, Number(viz[1]));
    assert.match(MODEL, /^export const STEREO_LR_RAD = 1\.1;$/m);
  });
  it('at WIDTH 100%, PAN CENTER, BASS OFF and MONO CHECK OFF, OUT equals IN exactly, on every source', () => {
    for (const src of ['sine', 'pink', 'mono', 'monoSine'] as const) {
      const o = at(src, {});
      const i = inAt(src);
      o.forEach(([l, r], k) => assert.ok(Math.abs(l - i[k][0]) < 1e-9 && Math.abs(r - i[k][1]) < 1e-9, `${src} ${TIMES[k]}`));
    }
  });
  it('one line (L = R) at WIDTH 0% on every source, in MONO CHECK at every WIDTH, and on a mono source at IN and at OUT on every WIDTH and BASS', () => {
    for (const src of ['sine', 'pink'] as const) {
      assert.ok(oneLine(at(src, { width: 0 })), `${src} at 0%`);
      assert.ok(oneLine(at(src, { width: 0, bass: true })), `${src} at 0%, BASS on`);
      for (const width of WIDTH_GRID) for (const bass of [false, true]) assert.ok(oneLine(at(src, { width, fold: true, bass })), `${src} MONO CHECK ${width}%`);
      for (const width of WIDTH_GRID.filter((v) => v > 0)) assert.ok(!oneLine(at(src, { width })), `${src} ${width}%: two lines`);
    }
    for (const src of ['mono', 'monoSine'] as const) {
      assert.ok(oneLine(inAt(src)), `${src} IN`);
      for (const width of WIDTH_GRID) for (const bass of [false, true]) assert.ok(oneLine(at(src, { width, bass })), `${src} OUT ${width}%`);
    }
  });
  it('MONO CHECK leaves the MID, (L + R) / 2 of what came in; at WIDTH 200% that one line is smaller than each of the two lines was', () => {
    for (const src of ['sine', 'pink'] as const) {
      const f = at(src, { width: 200, fold: true });
      const i = inAt(src);
      f.forEach(([l], k) => assert.ok(Math.abs(l - (i[k][0] + i[k][1]) / 2) < 1e-9));
      const two = at(src, { width: 200 });
      const one = rms(f.map(([l]) => l));
      assert.ok(one < rms(two.map(([l]) => l)) && one < rms(two.map(([, r]) => r)), `${src}: ${one}`);
    }
  });
  it('PAN L turns R off exactly and lifts L by √2 (3.01 dB); PAN R the other way; on every source, WIDTH and MONO CHECK', () => {
    assert.equal((20 * Math.log10(Math.SQRT2)).toFixed(2), '3.01');
    for (const src of ['sine', 'pink', 'mono'] as const) {
      for (const width of [0, 50, 100, 200]) {
        for (const fold of [false, true]) {
          const c = at(src, { width, fold });
          const l = at(src, { width, fold, pan: -1 });
          const r = at(src, { width, fold, pan: 1 });
          c.forEach(([cl, cr], k) => {
            assert.ok(l[k][1] === 0 && Math.abs(l[k][0] - cl * Math.SQRT2) < 1e-9, `${src} ${width} ${fold} L`);
            // cos(π/2)·√2 is 8.7e-17 in floating point, not 0: flat to 1e-12 of the scale
            assert.ok(Math.abs(r[k][0]) < 1e-12 && Math.abs(r[k][1] - cr * Math.SQRT2) < 1e-9, `${src} ${width} ${fold} R`);
          });
        }
      }
    }
  });
  it('WIDTH scales the SIDE and only it: 200% doubles L − R, the MID stays', () => {
    for (const src of ['sine', 'pink'] as const) {
      const i = inAt(src);
      for (const width of WIDTH_GRID) {
        const o = at(src, { width });
        o.forEach(([l, r], k) => {
          assert.ok(Math.abs(l - r - (width / 100) * (i[k][0] - i[k][1])) < 1e-9, `${src} ${width}% L − R`);
          assert.ok(Math.abs((l + r) / 2 - (i[k][0] + i[k][1]) / 2) < 1e-9, `${src} ${width}% MID`);
        });
      }
    }
  });
  it('the graph’s line (stereoSideShare): 1 at WIDTH 100%, 2 at 200%, 0 for each reason there is no SIDE; it takes no PAN', () => {
    assert.equal(SS.STEREO_SHARE_MAX, 2);
    assert.equal(SS.stereoSideShare.length, 5, 'f, source, WIDTH, MONO CHECK, BASS: no PAN');
    for (const f of [20, 55, 120, 440, 1000, 20000]) {
      for (const src of ['sine', 'pink'] as const) {
        assert.equal(SS.stereoSideShare(f, src, 100, false, 0), 1);
        assert.equal(SS.stereoSideShare(f, src, 200, false, 0), 2);
        assert.equal(SS.stereoSideShare(f, src, 0, false, 0), 0);
        assert.equal(SS.stereoSideShare(f, src, 200, true, 120), 0);
      }
      assert.equal(SS.stereoSideShare(f, 'mono', 200, false, 0), 0);
      assert.equal(SS.stereoSideShare(f, 'monoSine', 200, false, 0), 0);
    }
    for (const src of ['sine', 'pink', 'mono', 'monoSine'] as const) {
      for (const width of WIDTH_GRID) for (const fold of [false, true]) assert.equal(SS.stereoNoSide(src, width, fold), SS.stereoNoSideNote(src, width, fold) !== '', `${src} ${width} ${fold}`);
    }
  });
  it('the NO SIDE words: three texts, the source first, then MONO CHECK, then WIDTH', () => {
    const SRC = 'NO SIDE: THIS SOURCE IS THE SAME IN L AND R';
    const FOLD = 'NO SIDE: MONO CHECK ADDED L AND R INTO ONE';
    const ZERO = 'NO SIDE: WIDTH IS AT 0%';
    for (const src of ['mono', 'monoSine'] as const) for (const width of [0, 100]) for (const fold of [false, true]) assert.equal(SS.stereoNoSideNote(src, width, fold), SRC);
    for (const src of ['sine', 'pink'] as const) {
      assert.equal(SS.stereoNoSideNote(src, 0, true), FOLD);
      assert.equal(SS.stereoNoSideNote(src, 200, true), FOLD);
      assert.equal(SS.stereoNoSideNote(src, 0, false), ZERO);
      for (const width of WIDTH_GRID.filter((v) => v > 0)) assert.equal(SS.stereoNoSideNote(src, width, false), '');
    }
  });
  it('the reading with the sine: "440 Hz: SIDE 100%", "…200%", "…0%"', () => {
    assert.equal(SS.stereoToneText('sine', 100, false, 0), '440 Hz: SIDE 100%');
    assert.equal(SS.stereoToneText('sine', 200, false, 0), '440 Hz: SIDE 200%');
    assert.equal(SS.stereoToneText('sine', 0, false, 0), '440 Hz: SIDE 0%');
    assert.equal(SS.stereoToneText('sine', 200, true, 0), '440 Hz: SIDE 0%');
    assert.equal(SS.stereoToneText('monoSine', 200, false, 0), '440 Hz: SIDE 0%');
    // BASS on 120 Hz leaves 99.7% at 440 Hz: the reading still says 100%
    assert.equal(SS.stereoToneText('sine', 100, false, 120), '440 Hz: SIDE 100%');
    assert.equal(SS.stereoTonePct('sine', 150, false, 0), 150);
  });
  it('BASS: the 120 Hz high-pass on the SIDE lets through ≈ 0.707 at 120 Hz, ≈ 0.21 at 55 Hz, > 0.98 at 300 Hz, > 0.99 at 440 Hz; OFF lets all through', () => {
    assert.ok(Math.abs(SS.stereoBassGain(120, 120) - Math.SQRT1_2) < 1e-12);
    assert.ok(Math.abs(SS.stereoBassGain(55, 120) - 0.21) < 0.01);
    assert.ok(SS.stereoBassGain(300, 120) > 0.98);
    assert.ok(SS.stereoBassGain(440, 120) > 0.99);
    for (const f of [20, 55, 120, 440, 20000]) assert.equal(SS.stereoBassGain(f, 0), 1);
    // |H|² = r⁴ / (1 + r⁴), r = f / 120 (Butterworth, as the file's header says)
    for (const f of [30, 80, 120, 200, 1000]) {
      const r = f / 120;
      assert.ok(Math.abs(SS.stereoBassGain(f, 120) ** 2 - r ** 4 / (1 + r ** 4)) < 1e-12, `${f}`);
    }
  });
  it('the curve bends only at the low end: below 120 Hz it is at most 71% of the line with BASS OFF, from 300 Hz up at least 98%, and it never falls as the frequency rises', () => {
    for (const width of [5, 100, 200]) {
      const off = SS.stereoCurve('pink', width, false, 0, 120);
      const on = SS.stereoCurve('pink', width, false, 120, 120);
      assert.deepEqual(on.map(([f]) => f), off.map(([f]) => f));
      assert.ok(on.some(([f]) => f === 120) && on.some(([f]) => f === 440), 'the curve hits 120 Hz and 440 Hz exactly');
      on.forEach(([f, v], k) => {
        const ratio = v / off[k][1];
        if (f <= 120) assert.ok(ratio <= Math.SQRT1_2 + 1e-12, `${f} Hz ${ratio}`);
        if (f >= 300) assert.ok(ratio >= 0.98, `${f} Hz ${ratio}`);
        if (k > 0) assert.ok(v >= on[k - 1][1] - 1e-12, `${f} Hz falls`);
      });
      assert.equal(on[0][0], SS.STEREO_F_MIN);
      assert.ok(Math.abs(on[on.length - 1][0] - SS.STEREO_F_MAX) < 1e-9);
    }
    // BASS bends the SIDE of the drawn noise: its sines below 120 Hz are the ones it takes most from.
    const sOff = at('pink', {});
    const sOn = at('pink', { bass: true });
    assert.ok(rms(sOn.map(([l, r]) => l - r)) < rms(sOff.map(([l, r]) => l - r)));
    assert.ok(oneLine(at('mono', { bass: true })), 'a mono source has no SIDE to take');
  });
  it('the graph’s scale: 20 Hz at the left edge to 20 kHz at the right, the Hz row with BASS’s own 120', () => {
    assert.equal(SS.STEREO_F_MIN, 20);
    assert.equal(SS.STEREO_F_MAX, 20000);
    assert.equal(SS.stereoHzFrac(20), 0);
    assert.equal(SS.stereoHzFrac(20000), 1);
    assert.equal(SS.stereoHzFrac(5), 0);
    assert.ok(Math.abs(SS.stereoHzFrac(Math.sqrt(20 * 20000)) - 0.5) < 1e-12, 'each step right a multiplication');
    assert.deepEqual(SS.STEREO_HZ_ROW.map(([, t]) => t), ['20', '120', '1k', '10k', '20k Hz']);
  });
  it('rule 61: the scale is set once per source and never follows a control; a mono source is drawn on its stereo form’s scale', () => {
    assert.equal(SS.stereoPeakOf('mono'), SS.stereoPeakOf('pink'));
    assert.equal(SS.stereoPeakOf('monoSine'), SS.stereoPeakOf('sine'));
    assert.equal(SS.stereoPeakOf('pink'), SS.stereoPeak(SS.stereoParts('pink')));
    assert.equal(SS.stereoPeakOf('sine'), SS.stereoPeak(SS.stereoParts('sine')));
  });
  it('rule 61: no setting runs out of the box (the scale is "the tallest any setting can make it")', () => {
    // stereoScope.ts stereoPeak and the StereoFlow header say the scale (WIDTH 200% with PAN on L or R, BASS OFF or on 120 Hz)
    // is the tallest the drawing can get. Every setting is re-run here, BASS on included, over the same 0.3 s.
    for (const src of ['sine', 'pink'] as const) {
      let mx = 0;
      let worst = '';
      for (let i = 0; i < 6000; i++) {
        const t = i * 0.00005;
        for (const width of [100, 150, 200]) {
          for (const pan of [-1, 0, 1]) {
            for (const bass of [false, true]) {
              const [l, r] = SS.stereoOutAt(PARTS[src], t, width, pan, false, bass);
              const m = Math.max(Math.abs(l), Math.abs(r));
              if (m > mx) {
                mx = m;
                worst = `WIDTH ${width}%, PAN ${pan}, BASS ${bass ? '120 Hz' : 'OFF'}`;
              }
            }
          }
        }
      }
      assert.ok(mx <= SS.stereoPeakOf(src) + 1e-9, `${src}: ${mx.toFixed(3)} at ${worst} > the scale's ${SS.stereoPeakOf(src).toFixed(3)} (${((mx / SS.stereoPeakOf(src)) * 0.94).toFixed(3)} of the half box)`);
    }
  });
});

describe('2. every claim, checked against the model on every setting where it shows', () => {
  it('THE DISPLAY and MID AND SIDE: true on every setting (they need nothing); "The green stage changes only the SIDE" (PAN CENTER, MONO CHECK OFF: the MID leaves as it came in)', () => {
    for (const id of ['display', 'midside']) assert.deepEqual(card(id).requires, [], id);
    for (const st of ALL_STATES.filter((x) => x.pan === 0 && x.monocheck === 0)) {
      const o = outOf(st);
      const i = inOf(st);
      o.forEach(([l, r], k) => assert.ok(Math.abs((l + r) / 2 - (i[k][0] + i[k][1]) / 2) < 1e-9, json(st)));
    }
  });
  it('L AND R: "jagged … a noise", "partly alike, so the lines are close only in places" holds on PINK NOISE · STEREO, the card’s requirement', () => {
    assert.deepEqual((card('lr').requires ?? []).map((r) => r.rule), [{ all: [{ param: 'monoSource', eq: false }, { param: 'srcHz', eq: 0 }] }]);
    // The drawn noise's L and R over all time, worked out exactly from its sines (each sine's L = MID + SIDE,
    // R = MID − SIDE; two sines of different frequencies average to nothing together).
    const pw = (sign: number) => PARTS.pink.reduce((a, p) => a + ((p.mRe + sign * p.sRe) ** 2 + (p.mIm + sign * p.sIm) ** 2) / 2, 0);
    const cross = PARTS.pink.reduce((a, p) => a + ((p.mRe + p.sRe) * (p.mRe - p.sRe) + (p.mIm + p.sIm) * (p.mIm - p.sIm)) / 2, 0);
    const corr = cross / Math.sqrt(pw(1) * pw(-1));
    // partly alike, as the engine's stereo noise is (R = cos 1.1 · L + sin 1.1 · a second noise: +0.45)
    assert.ok(Math.abs(corr - Math.cos(SS.STEREO_LR_RAD)) < 0.02, `L-R correlation ${corr.toFixed(3)} vs cos 1.1 = ${Math.cos(SS.STEREO_LR_RAD).toFixed(3)}`);
    // L and R equally loud
    assert.ok(Math.abs(10 * Math.log10(pw(1) / pw(-1))) < 0.1, `L/R ${(10 * Math.log10(pw(1) / pw(-1))).toFixed(3)} dB`);
    // …the sampled drawing agrees: close in places, apart in others
    const i = inOf(ST_PINK);
    const L = i.map(([l]) => l);
    assert.ok(i.some(([l, r]) => Math.abs(l - r) < 0.05 * maxAbs(L)) && i.some(([l, r]) => Math.abs(l - r) > 0.5 * maxAbs(L)), 'close in places, apart in others');
    assert.equal(PARTS.pink.length, 19, 'many sines: jagged');
    // the noise seed the drawing uses (engineer reader, 2026-12-05: the one whose L and R match the engine's)
    assert.match(MODEL, /let seed = 0x3cee8916;/);
  });
  it('THE GRAPH: "At 0% there is none, so the stage sends L and R the same sound. 200% is twice as much."', () => {
    for (const st of ALL_STATES.filter((x) => x.pan === 0)) {
      const none = [20, 120, 440, 20000].every((f) => shareOf(st, f) === 0);
      if (none) assert.ok(oneLine(outOf(st)), json(st));
    }
    assert.equal(shareOf({ ...START, width: 200 }, 1000), 2);
    assert.equal(card('graph').requires!.length, 0);
  });
  it('HOW TO READ IT: 20 Hz to 20k (20,000 Hz)', () => {
    assert.match(card('scale').line, /from low, deep sounds at 20 Hz to high, bright ones at 20k \(20,000 Hz\)\./);
    assert.equal(SS.STEREO_F_MIN, 20);
    assert.equal(SS.STEREO_F_MAX, 20000);
  });
  it('THE FILLED AREA: wherever its words show (PINK NOISE · STEREO, MONO CHECK OFF, WIDTH above 0%) there is SIDE at every frequency, and the area is drawn', () => {
    const states = cardStates(card('noise'));
    assert.ok(states.length > 0);
    for (const st of states) {
      assert.equal(srcOf(st), 'pink');
      for (const f of [20, 55, 440, 3520, 20000]) assert.ok(shareOf(st, f) > 0, `${json(st)} ${f} Hz`);
    }
    // …and each requirement is needed: without it the line lies at 0% and there is nothing to fill
    assert.equal(shareOf({ ...START, monocheck: 1 }, 1000), 0);
    assert.equal(shareOf({ ...START, width: 0 }, 1000), 0);
    assert.equal(shareOf({ ...START, ...MONO }, 1000), 0);
  });
  it('WIDTH: "The MID stays the same", "More SIDE pulls the two lines at OUT apart and raises the graph’s line", on every setting its words show on', () => {
    const states = cardStates(card('width'));
    assert.ok(states.every((st) => st.pan === 0 && st.monocheck === 0 && st.monoSource === false));
    for (const st of states.filter((x) => x.width === 100)) {
      const wider = { ...st, width: 150 };
      const o = outOf(st);
      const w = outOf(wider);
      assert.ok(rms(w.map(([l, r]) => l - r)) > rms(o.map(([l, r]) => l - r)), `apart ${json(st)}`);
      w.forEach(([l, r], k) => assert.ok(Math.abs((l + r) / 2 - (o[k][0] + o[k][1]) / 2) < 1e-9, 'the MID stays'));
      assert.ok(shareOf(wider, 1000) > shareOf(st, 1000));
    }
  });
  it('PAN: "L turns the right channel off, and R the left. At OUT, one line goes flat and one grows. The graph stays the same: it shows the SIDE before PAN." on EVERY setting (it needs nothing)', () => {
    assert.deepEqual(card('pan').requires, []);
    for (const st of ALL_STATES.filter((x) => x.pan === 0 && x.width % 25 === 0)) {
      const c = outOf(st);
      const l = outOf({ ...st, pan: -1 });
      const r = outOf({ ...st, pan: 1 });
      assert.ok(l.every(([, x]) => x === 0) && r.every(([x]) => Math.abs(x) < 1e-12), `one line flat ${json(st)}`);
      assert.ok(maxAbs(l.map(([x]) => x)) > maxAbs(c.map(([x]) => x)) && maxAbs(r.map(([, x]) => x)) > maxAbs(c.map(([, x]) => x)), `the other grows ${json(st)}`);
      for (const f of [55, 440, 5000]) assert.equal(shareOf({ ...st, pan: -1 }, f), shareOf(st, f));
    }
  });
  it('BASS: "takes the SIDE out of the bass, the deep sounds, so they turn mono. The graph’s line bends down toward 20 Hz." (the lower, the more is taken: checked on the model) where its words show (BASS unlocked, PINK NOISE · STEREO)', () => {
    const states = cardStates(card('bass'));
    assert.ok(states.length > 0);
    for (const st of states.filter((x) => x.bass === 0)) {
      const on = { ...st, bass: 120 };
      assert.ok(shareOf(on, 20) < shareOf(on, 55) && shareOf(on, 55) < shareOf(on, 120) && shareOf(on, 120) < shareOf(on, 440), json(st));
      assert.ok(shareOf(on, 20) < 0.05 * shareOf(st, 20), 'down toward 20 Hz');
      assert.equal(srcOf(st), 'pink', 'the noise has deep sounds; the sine has none');
      assert.ok(st.monocheck === 0 && Number(st.width) >= 5, 'BASS is not LOCKED');
    }
  });
  it('MONO CHECK: "At OUT, the two lines become one. On the graph, the line drops to 0%." where its words show (WIDTH above 0%, a stereo source, PAN CENTER: two lines before)', () => {
    const states = cardStates(card('monocheck'));
    assert.ok(states.length > 0);
    for (const st of states.filter((x) => x.monocheck === 0)) {
      assert.ok(!oneLine(outOf(st)), `two lines before ${json(st)}`);
      const on = { ...st, monocheck: 1 };
      assert.ok(oneLine(outOf(on)), json(on));
      assert.equal(shareOf(on, 440), 0);
      assert.ok(shareOf(st, 440) > 0);
    }
  });
  it('SOURCE: "IN shows the one you pick. PINK NOISE · MONO is the same in L and R, so it has no SIDE."', () => {
    assert.ok(oneLine(inOf(MONO)));
    for (const f of [55, 440, 5000]) assert.equal(shareOf({ ...START, ...MONO }, f), 0);
    // three sources, three different drawings at IN
    const a = inOf(ST_PINK);
    const b = inOf(ST_SINE);
    const c = inOf(MONO);
    assert.ok(a.some(([l], k) => Math.abs(l - b[k][0]) > 0.1) && a.some(([, r], k) => Math.abs(r - c[k][1]) > 0.1));
  });
  it('THE DOT: "R is the same wave as L, a little later", "only the white dot is this sound", "The reading that starts with 440 Hz gives its SIDE"', () => {
    const lag = SS.STEREO_LR_RAD / (2 * Math.PI * 440);
    assert.ok(lag > 0 && lag < 0.0005, `${lag * 1000} ms`);
    for (const t of TIMES) assert.ok(Math.abs(SS.stereoInAt(PARTS.sine, t)[1] - SS.stereoInAt(PARTS.sine, t - lag)[0]) < 1e-9);
    assert.deepEqual((card('tone').requires ?? []).map((r) => r.rule), [{ all: [{ param: 'monoSource', eq: false }, { param: 'srcHz', eq: 440 }] }]);
    for (const st of cardStates(card('tone'))) {
      assert.equal(srcOf(st), 'sine');
      assert.ok(SS.stereoToneText('sine', Number(st.width), st.monocheck === 1, Number(st.bass)).startsWith('440 Hz: SIDE '));
    }
  });
  it('the step NOTICEs quote the display’s own words, and only on settings where it writes them', () => {
    const quoted = (t: string) => t.match(/NO SIDE: [A-Z0-9 :%]+?(?= appear\.|\. WIDTH|$)/)?.[0];
    assert.equal(quoted(step('stereo.mono').notice), 'NO SIDE: WIDTH IS AT 0%');
    assert.equal(quoted(step('stereo.fold').notice), 'NO SIDE: MONO CHECK ADDED L AND R INTO ONE');
    assert.equal(quoted(step('stereo.monosource').notice), 'NO SIDE: THIS SOURCE IS THE SAME IN L AND R');
    for (const s of walk.steps) {
      const q = quoted(s.notice);
      if (!q) continue;
      const states = stepStates(s);
      assert.ok(states.length > 0, s.id);
      for (const st of states) assert.equal(noteOf(st), q, `${s.id}: ${json(st)}`);
    }
    assert.deepEqual(walk.steps.filter((s) => quoted(s.notice)).map((s) => s.id), ['stereo.mono', 'stereo.fold', 'stereo.monosource']);
  });
  it('step 1 NOTICE and WHY: one line at OUT, the graph at 0%, and what is left is the MID', () => {
    for (const st of stepStates(step('stereo.mono'))) {
      const o = outOf(st);
      const i = inOf(st);
      assert.ok(oneLine(o), json(st));
      o.forEach(([l], k) => assert.ok(Math.abs(l - (i[k][0] + i[k][1]) / 2) < 1e-9, 'the MID'));
      assert.equal(shareOf(st, 440), 0);
    }
  });
  it('step 2 NOTICE: "At 100% they come out as they went in. At 200% they are further apart and taller. … the dashed line at 100%, then to 200%"', () => {
    for (const st of stepStates(step('stereo.widen'))) {
      assert.equal(st.width, 200);
      const at100 = { ...st, width: 100 };
      const o100 = outOf(at100);
      const i = inOf(st);
      o100.forEach(([l, r], k) => assert.ok(Math.abs(l - i[k][0]) < 1e-9 && Math.abs(r - i[k][1]) < 1e-9, `as they went in ${json(st)}`));
      const o200 = outOf(st);
      assert.ok(rms(o200.map(([l, r]) => l - r)) > rms(o100.map(([l, r]) => l - r)), 'further apart');
      assert.ok(maxAbs(o200.map(([l]) => l)) > maxAbs(o100.map(([l]) => l)) && maxAbs(o200.map(([, r]) => r)) > maxAbs(o100.map(([, r]) => r)), 'taller');
      assert.equal(shareOf(at100, 1000), 1);
      assert.equal(shareOf(st, 1000), 2);
    }
  });
  it('step 2 WHY: "It is also louder", "Past about 160%, L and R start to move in opposite ways" (the sine: they turn opposite at 163%)', () => {
    const corr = (width: number) => {
      const o = TIMES.map((t) => SS.stereoOutAt(PARTS.sine, t * 0.3, width, 0, false, false));
      const L = o.map(([l]) => l);
      const R = o.map(([, r]) => r);
      return L.reduce((a, l, k) => a + l * R[k], 0) / Math.sqrt(L.reduce((a, l) => a + l * l, 0) * R.reduce((a, r) => a + r * r, 0));
    };
    assert.ok(corr(155) > 0 && corr(170) < 0, `${corr(155)} ${corr(170)}`);
    const c = Math.cos(SS.STEREO_LR_RAD);
    assert.equal(Math.round(100 * Math.sqrt((1 + c) / (1 - c))), 163);
    for (const src of ['sine', 'pink'] as const) {
      const pow = (width: number) => { const o = TIMES.map((t) => SS.stereoOutAt(PARTS[src], t, width, 0, false, false)); return rms(o.map(([l]) => l)) ** 2 + rms(o.map(([, r]) => r)) ** 2; };
      assert.ok(pow(200) > pow(100) && pow(100) > pow(0), `${src}: louder`);
    }
  });
  it('step 3 NOTICE: "the two lines become one, smaller than the two were", on every setting it can be done on', () => {
    for (const st of stepStates(step('stereo.fold'))) {
      const one = outOf(st);
      const two = outOf({ ...st, monocheck: 0 });
      assert.ok(oneLine(one), json(st));
      assert.ok(rms(one.map(([l]) => l)) < rms(two.map(([l]) => l)) && rms(one.map(([l]) => l)) < rms(two.map(([, r]) => r)), `smaller ${json(st)}`);
      assert.equal(shareOf(st, 440), 0);
    }
  });
  it('step 4 NOTICE and WHY: "the blue R line goes flat and the amber L line grows taller. PAN does not move the line on the graph", 3 dB', () => {
    for (const st of stepStates(step('stereo.pan')).filter((x) => x.width % 25 === 0)) {
      const o = outOf(st);
      const c = outOf({ ...st, pan: 0 });
      assert.ok(o.every(([, r]) => r === 0), json(st));
      assert.ok(maxAbs(o.map(([l]) => l)) > maxAbs(c.map(([l]) => l)), `grows ${json(st)}`);
      assert.equal(shareOf(st, 1000), shareOf({ ...st, pan: 0 }, 1000));
    }
    assert.match(step('stereo.pan').why, /makes the left 3 dB \(decibels\) louder/);
  });
  it('step 5 NOTICE: "At IN and at OUT, L and R now draw as one line … WIDTH moves nothing", on every setting it can be done on', () => {
    const states = stepStates(step('stereo.monosource'));
    assert.ok(states.length > 0);
    for (const st of states) {
      assert.ok(oneLine(inOf(st)) && oneLine(outOf(st)), json(st));
      const o = outOf(st);
      for (const width of [0, 100, 200]) {
        const w = outOf({ ...st, width });
        w.forEach(([l, r], k) => assert.ok(Math.abs(l - o[k][0]) < 1e-9 && Math.abs(r - o[k][1]) < 1e-9, `WIDTH ${width} moves nothing ${json(st)}`));
      }
    }
  });
  it('step 6 NOTICE: "bends down toward 20 Hz. From about 300 Hz up it stays where WIDTH put it. At OUT the two lines change shape but still differ"', () => {
    assert.ok(SS.stereoBassGain(300, 120) > 0.98 && SS.stereoBassGain(200, 120) < 0.95, 'about 300 Hz');
    const states = stepStates(step('stereo.bassmono'));
    assert.ok(states.length > 0);
    for (const st of states) {
      const off = { ...st, bass: 0 };
      assert.ok(shareOf(st, 20) < 0.05 * shareOf(off, 20), json(st));
      for (const f of [300, 440, 1000, 20000]) assert.ok(shareOf(st, f) >= 0.98 * shareOf(off, f), `${f} Hz`);
      const o = outOf(st);
      const b = outOf(off);
      assert.ok(!oneLine(o), `still differ ${json(st)}`);
      assert.ok(o.some(([l], k) => Math.abs(l - b[k][0]) > 1e-3), `change shape ${json(st)}`);
    }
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
  s.add('lane:src');
  for (const b of BEZEL) s.add(`bezel:${b}`);
  // The display's named parts (rule 41): StereoFlow measures and registers them itself.
  for (const m of ANIM.matchAll(/useGuideRegion\('(stereo\.[a-z]+)'/g)) s.add(m[1]);
  for (const m of code('src/screens/lab/FxLabScreen.tsx').matchAll(/<WalkAnchor id="(well:[A-Za-z]+)"/g)) s.add(m[1]);
  return s;
}
/** …plus what a tap target may name: each options key's chips (DockTray), the source chips, GUIDE ME, the ⓘ. */
function tapAnchors(): Set<string> {
  const s = validAnchors();
  for (const p of PARAMS) s.add(`chip:${p.name}`);
  s.add('chip:src');
  s.add('guideMe');
  s.add('info');
  return s;
}

describe('3. content', () => {
  const valid = validAnchors();
  it('the Try steps are content.ts’s Stereo steps, word for word, each with a unique id', () => {
    const src = LAB_LESSONS.stereo.steps ?? [];
    assert.equal(walk.steps.length, 6);
    walk.steps.forEach((s: Step, i: number) => {
      assert.equal(s.do, src[i].walkDo ?? src[i].do);
      assert.equal(s.notice, src[i].notice);
      assert.equal(s.why, src[i].why);
    });
    const ids = walk.steps.map((s: Step) => s.id);
    assert.deepEqual(ids, ['stereo.mono', 'stereo.widen', 'stereo.fold', 'stereo.pan', 'stereo.monosource', 'stereo.bassmono']);
    assert.equal(new Set(ids).size, ids.length);
  });
  it('the lab’s words, version 2 (2026-12-05, after two independent readers): every DO, NOTICE and WHY, character for character', () => {
    const s = LAB_LESSONS.stereo.steps ?? [];
    assert.deepEqual(s.map((x) => x.do), [
      'Tap the play button at the top to play the sound. Then drag the WIDTH slider all the way to 0%.',
      'Drag the WIDTH slider to 100%, then all the way to 200%.',
      'WIDTH is already at 200%, as its readout shows. Tap MONO CHECK if its settings are closed, and pick ON.',
      'Tap MONO CHECK if its settings are closed, and pick OFF. Then tap PAN and pick L.',
      'Tap PAN if its settings are closed, and pick CENTER. Tap SOURCE and pick PINK NOISE · MONO. Then drag WIDTH down to 100%.',
      'Tap SOURCE if its settings are closed, and pick PINK NOISE · STEREO. Then tap BASS and pick OFF, then 120 Hz.',
    ]);
    // A step that owns the open SOURCE settings keeps its DO at 118 characters or under (the card sits beside the graph).
    assert.ok(s[5].do.length <= 118, `${s[5].do.length}`);
    assert.deepEqual(s.map((x) => x.notice), [
      'At OUT the amber L and the blue R become one line: both speakers play the same sound, heard in the middle. On the graph, the line drops to 0% and the words NO SIDE: WIDTH IS AT 0% appear.',
      'At OUT the two lines pull apart. At WIDTH 100% they come out as they went in. At WIDTH 200% they are further apart and taller: the sound is wider and louder. The graph’s line rises to 100%, then 200%.',
      'At OUT the two lines become one, smaller than at MONO CHECK OFF: the sound is quieter and mono. On the graph, the line drops to 0% and the words NO SIDE: MONO CHECK ADDED L AND R INTO ONE appear.',
      'At OUT the blue R line goes flat and the amber L line grows taller: only the left speaker plays, 3 dB (decibels) louder. PAN does not move the line on the graph.',
      'At IN and at OUT, L and R now draw as one line: both speakers play the same noise. On the graph, the line lies at 0% with the words NO SIDE: THIS SOURCE IS THE SAME IN L AND R. WIDTH moves nothing.',
      'The graph’s line bends down toward 20 Hz: the deep sounds turn mono. From about 300 Hz up it stays where WIDTH put it. At OUT the two lines change shape but still differ.',
    ]);
    // The end card cut this NOTICE (2026-12-05, on-screen walk): the clause went; the WHY says it ("Higher sounds keep their width").
    assert.doesNotMatch(s[5].notice, /since the higher frequencies keep their SIDE/);
    assert.match(s[5].why, /Higher sounds keep their width\./);
    assert.deepEqual(s.map((x) => x.why), [
      'With no SIDE, left and right carry the exact same sound. That is called mono. What you see at OUT is the MID, the part L and R share. In a song, the main voice, kick drum and bass are mostly in the MID.',
      'More SIDE makes the sound seem wider between the two speakers. It is also louder, since there is more sound in total. Past a WIDTH of about 160%, L and R start to move in opposite ways, and the middle of the sound gets weak.',
      'Adding L and R together keeps what they share (the MID). The SIDE pushes L one way and R the opposite way, so it cancels out when they are added. The width you added is gone on a single speaker.',
      'PAN works here as a balance control. It sets how loud each channel is. At L it turns the right channel off and makes the left 3 dB (decibels) louder. L and R now differ a lot, but the graph shows the SIDE before PAN, so its line stays.',
      'A mono source is the same in L and R, so it has no SIDE. This WIDTH can only turn up or down a difference that is already there. Other tools, such as a short delay on one channel, can make a mono sound wide.',
      'BASS takes the SIDE out of the deep sounds, more the lower they go, so they turn mono. Higher sounds keep their width. Engineers do this since we can hardly hear where deep sounds come from, and many big systems play them from one place.',
    ]);
    // RATCHET (addendum): no NOTICE or DO points at a LAB NOTES part, which sits under the card.
    for (const x of s) for (const t of [x.do, x.notice]) assert.doesNotMatch(t, /LAB NOTES|DESIGNED RESPONSE|CORRELATION|goniometer|\bscope\b/, t);
    // "lane" is not a word on screen: the slider is.
    for (const x of s) assert.doesNotMatch(x.do, /\blane\b/, x.do);
    // Each NOTICE leads with what is seen: OUT, IN or the graph.
    for (const x of s) assert.match(x.notice, /^(At OUT|At IN|The graph’s line)/, x.notice);
  });
  it('the walk’s own words, version 2: the opening card, every tour line, done line, keep hint, restore line and the end card, character for character', () => {
    assert.deepEqual(walk.walkIntro, {
      learn: 'Stereo is sound for two speakers, with a part both share and a part where they differ.',
      next: 'You’ll set the width yourself and see each change as it happens.',
    });
    assert.deepEqual(Object.fromEntries(walk.tour.map((c) => [c.id, [c.title, c.line]])), {
      display: ['THE DISPLAY', 'The display shows a stereo sound. It has two channels, one for each speaker, L (left) and R (right). Both enter at IN, go through the green M/S (MID/SIDE) WIDTH stage and leave at OUT.'],
      lr: ['L AND R', 'L is drawn in amber and R in blue. Each is a wave, rising and falling. They are jagged since this sound is a noise, a steady hiss. L and R are partly alike, so the lines are close only in places.'],
      midside: ['MID AND SIDE', 'A stereo sound can be split into two parts. The MID is what L and R share. The SIDE is where they differ. The green stage changes only the SIDE. Then it turns the MID and SIDE back into L and R.'],
      graph: ['THE GRAPH', 'The graph’s green line shows the SIDE as it leaves the green stage. The dashed line is 100%, as much as came in. At 0% there is none, so the stage sends L and R the same sound. 200% is twice as much.'],
      scale: ['HOW TO READ IT', 'A frequency is how fast a sound vibrates, in Hz (hertz), the number of times each second. The graph runs from low, deep sounds at 20 Hz to high, bright ones at 20k (20,000 Hz).'],
      noise: ['THE FILLED AREA', 'A noise, like PINK NOISE, has every frequency at once, from low to high. So it has SIDE at every frequency, and the graph is filled in under its line. The waves are jagged for the same reason.'],
      readouts: ['THE READOUTS', 'The readouts show WIDTH, PAN, BASS and MONO CHECK. These four settings change how the sound spreads between left and right. Long-press one for its lesson.'],
      width: ['WIDTH', 'WIDTH turns the SIDE up or down. The MID stays the same. Drag the slider from 0% to 200%. More SIDE sounds wider, pulls the lines at OUT apart and raises the graph’s line. Less SIDE does the reverse.'],
      pan: ['PAN', 'Tap PAN. A row of settings opens. Pick L, CENTER or R. L turns the right channel off, and R the left. At OUT, one line goes flat and one grows. The graph stays the same: it shows the SIDE before PAN.'],
      bass: ['BASS', 'Tap BASS. A row of settings opens. Pick OFF or 120 Hz (hertz). 120 Hz takes the SIDE out of the bass, the deep sounds, so they turn mono. The graph’s line bends down toward 20 Hz.'],
      monocheck: ['MONO CHECK', 'Tap MONO CHECK. A row of settings opens. Pick OFF or ON. ON adds L and R into one, called mono, as a single phone speaker does. At OUT, the two lines become one. On the graph, the line drops to 0%.'],
      src: ['SOURCE', 'Tap SOURCE. A row of settings opens. Pick PINK NOISE · STEREO, SINE 440 Hz · STEREO or PINK NOISE · MONO. IN shows the one you pick. PINK NOISE · MONO is the same in L and R, so it has no SIDE.'],
      tone: ['THE DOT', 'SINE 440 Hz · STEREO is a smooth wave with one frequency. R is the same wave as L, a little later. Only the white dot on the graph shows this sound. The reading that starts with 440 Hz gives its SIDE.'],
      play: ['PLAY', 'Tap the play button at the top to hear the sound, and tap it again to stop. The display is a model. It is worked out from the settings, not measured, so it moves with the sound on or off.'],
    });
    assert.deepEqual(Object.fromEntries(Object.entries(STEREO_NEEDS).map(([k, r]) => [k, [r.restore, r.tap]])), {
      panCenter: ['Tap PAN if its settings are closed, and pick CENTER. At PAN L (left) or R (right) one channel is turned off, and its line at OUT stays flat.', ['key:pan', 'chip:pan']],
      monoOff: ['Tap MONO CHECK if its settings are closed, and pick OFF. ON draws L (left) and R (right) as one line: the sound turns mono.', ['key:monocheck', 'chip:monocheck']],
      widthUp: ['Drag the WIDTH slider above 0%. At WIDTH 0% the two lines at OUT are already one: the sound is mono.', ['lane:width']],
      bassMonoOff: ['Tap MONO CHECK if its settings are closed, and pick OFF. BASS is LOCKED while MONO CHECK is ON, since no SIDE is left.', ['key:monocheck', 'chip:monocheck']],
      bassWidthUp: ['Drag the WIDTH slider above 0%. BASS is LOCKED at WIDTH 0%, since no SIDE is left.', ['lane:width']],
      bassOff: ['Tap BASS if its settings are closed, and pick OFF. At BASS 120 Hz (hertz) the graph’s line bends: the deep sounds turn mono. While BASS reads LOCKED, drag the WIDTH slider above 0% to unlock it.', ['key:bass', 'chip:bass', 'lane:width']],
      stereoSrc: ['Tap SOURCE if its settings are closed, and pick PINK NOISE · STEREO. PINK NOISE · MONO has no SIDE, so WIDTH has nothing to widen.', ['key:src', 'chip:src']],
      fillMonoOff: ['Tap MONO CHECK if its settings are closed, and pick OFF. ON adds L (left) and R (right) into one, so no SIDE is left to fill in.', ['key:monocheck', 'chip:monocheck']],
      fillWidthUp: ['Drag the WIDTH slider above 0%. At WIDTH 0% no SIDE is left, so the sound is mono and the graph has nothing to fill in.', ['lane:width']],
      bassNoise: ['Tap SOURCE if its settings are closed, and pick PINK NOISE · STEREO. BASS works on the deep sounds, and this noise has them.', ['key:src', 'chip:src']],
      monoStereoSrc: ['Tap SOURCE if its settings are closed, and pick PINK NOISE · STEREO. PINK NOISE · MONO has no SIDE, so its two lines are already one: the noise is mono.', ['key:src', 'chip:src']],
      pinkStereo: ['To see the noise in stereo, tap SOURCE if its settings are closed, and pick PINK NOISE · STEREO.', ['key:src', 'chip:src']],
      sine: ['To see the dot at 440 Hz (hertz), tap SOURCE if its settings are closed, and pick SINE 440 Hz · STEREO.', ['key:src', 'chip:src']],
    });
    assert.deepEqual(walk.steps.map((s) => [s.doneLine, s.given, (s.keep ?? []).map((k) => k.hint)]), [
      ['You pressed play and set WIDTH to 0%.', undefined, []],
      ['You dragged WIDTH to 100%, then to 200%.', undefined, ['First, tap MONO CHECK if its settings are closed, and pick OFF.']],
      ['You turned MONO CHECK on at WIDTH 200%.', 'WIDTH is already at 200%, as its readout shows.', ['First, drag the WIDTH slider all the way to 200%.', 'First, tap PAN if its settings are closed, and pick CENTER.']],
      ['You turned MONO CHECK off and set PAN to L.', undefined, []],
      ['You picked PINK NOISE · MONO and moved WIDTH.', undefined, []],
      ['You picked PINK NOISE · STEREO and BASS 120 Hz.', undefined, ['First, drag the WIDTH slider to 100% or more.']],
    ]);
    assert.equal(walk.freePlay, 'You’ve tried every control. Play freely.');
    assert.equal(walk.endNext, 'Next: the CHECK tab has four questions on what you learned.');
  });
  it('the restore lines on each card are that card’s own words: the needs each card and step uses', () => {
    const keys = (rs: readonly unknown[] | undefined) => (rs ?? []).map((r) => Object.keys(STEREO_NEEDS).find((k) => (STEREO_NEEDS as Record<string, unknown>)[k] === r));
    assert.deepEqual(Object.fromEntries(walk.tour.map((c) => [c.id, keys(c.requires)])), {
      display: [], lr: ['pinkStereo'], midside: [], graph: [], scale: [], noise: ['pinkStereo', 'fillMonoOff', 'fillWidthUp'], readouts: [],
      width: ['panCenter', 'monoOff', 'stereoSrc'], pan: [], bass: ['bassMonoOff', 'bassWidthUp', 'bassNoise'], monocheck: ['widthUp', 'monoStereoSrc', 'panCenter'],
      src: [], tone: ['sine'], play: [],
    });
    assert.deepEqual(Object.fromEntries(walk.steps.map((s) => [s.id, keys(s.requires)])), {
      'stereo.mono': ['panCenter', 'monoOff', 'stereoSrc', 'bassOff'],
      'stereo.widen': ['panCenter', 'bassOff', 'stereoSrc'],
      'stereo.fold': ['monoStereoSrc'],
      'stereo.pan': [],
      'stereo.monosource': [],
      'stereo.bassmono': ['bassMonoOff', 'panCenter'],
    });
    // The bassOff line names the lock and how to undo it, and pulses the slider for that.
    assert.match(STEREO_NEEDS.bassOff.restore, /While BASS reads LOCKED, drag the WIDTH slider above 0% to unlock it\.$/);
    assert.ok(STEREO_NEEDS.bassOff.tap.includes('lane:width'));
  });
  it('every anchor names a real key, readout or named part of the display; no NOTICE anchors a LAB NOTES part (addendum)', () => {
    for (const s of walk.steps) for (const a of [...asList(s.anchor), ...asList(s.noticeAnchor)]) assert.ok(valid.has(a), `${s.id}: ${a}`);
    for (const c of walk.tour) for (const a of [...asList(c.anchor), ...(c.introduces ?? []), ...asList((c as { hide?: string | string[] }).hide)]) assert.ok(valid.has(a), `${c.id}: ${a}`);
    for (const a of walk.introduces) assert.ok(valid.has(a), a);
    for (const s of walk.steps) for (const a of [...asList(s.anchor), ...asList(s.noticeAnchor)]) assert.doesNotMatch(a, /^well:/, `${s.id}: ${a} sits under the card`);
  });
  it('every DO step has a done rule; every value equals a real chip value exactly, or lands on the WIDTH fader’s 5% grid', () => {
    for (const s of walk.steps) {
      assert.ok(s.done, `${s.id}: a DO with no done rule`);
      for (const r of E.ruleLeaves(s.done as Rule)) {
        if ('state' in r) {
          assert.ok(['playing'].includes(r.state), `${s.id}: ${r.state} ("source" cannot tell the pinks apart)`);
          continue;
        }
        assert.ok('param' in r, `${s.id}: unknown rule`);
        const reach = REACH[r.param];
        assert.ok(reach, `${s.id}: ${r.param} is not a control on this page`);
        if (Array.isArray(reach)) {
          assert.ok('eq' in r, `${s.id}: ${r.param} is a choice key: exact (eq) only (H4)`);
          assert.ok((reach as unknown[]).includes(r.eq), `${s.id}: ${r.param} ${r.eq} is not a chip value`);
        } else {
          // At least one value on the fader's grid passes every WIDTH leaf.
          assert.ok(WIDTH_GRID.some((v) => E.leafHolds(r, { width: v })), `${s.id}: no WIDTH value can pass ${json(r)}`);
          for (const v of ['near', 'min', 'max', 'show'].map((k) => (r as Record<string, unknown>)[k]).filter((v): v is number => typeof v === 'number')) {
            assert.ok(v >= reach.min && v <= reach.max, `${s.id}: ${r.param} ${v} outside ${reach.min}–${reach.max}`);
            if (k(r, v)) assert.ok(WIDTH_GRID.includes(v), `${s.id}: show ${v} is not on the grid`);
          }
        }
      }
    }
    function k(r: Rule, v: number) {
      return (r as Record<string, unknown>).show === v;
    }
  });
  it('WIDTH: "0%", "100%" and "200%" each accept exactly the one value the readout shows; step 5 takes one move down from 200%; step 6 keeps 100% or more', () => {
    const accepts = (r: Rule) => WIDTH_GRID.filter((v) => E.leafHolds(r, { width: v }));
    const widthLeaves = (id: string) => E.ruleLeaves(step(id).done as Rule).filter((r: Rule) => 'param' in r && r.param === 'width');
    assert.deepEqual(widthLeaves('stereo.mono').map(accepts), [[0]]);
    const [hundred, twoHundred] = widthLeaves('stereo.widen');
    assert.deepEqual(accepts(hundred), [100]);
    assert.deepEqual(accepts(twoHundred), [200]);
    assert.deepEqual(widthLeaves('stereo.fold').map(accepts), [[200]]);
    // ONE move down counts (Pixel 2026-12-15: holding − jumped 200% to 0% in one change and the old
    // two-move seq could never finish there).
    assert.deepEqual(widthLeaves('stereo.monosource').map(accepts), [WIDTH_GRID.filter((v) => v <= 200), WIDTH_GRID.filter((v) => v <= 195)]);
    assert.deepEqual(widthLeaves('stereo.bassmono').map(accepts), [WIDTH_GRID.filter((v) => v >= 100)]);
  });
  it('step 5 finishes on ONE move down, a held − that jumps 200% to 0% in one change included (Pixel 2026-12-15)', () => {
    for (const to of [0, 195, 100]) {
      const c = E.createDoneCheck(step('stereo.monosource').done!);
      c.prime({ ...START, ...ST_PINK, width: 200 });
      assert.equal(c.update({ ...START, ...MONO, width: 200 }), false, 'picking the source alone does not finish it');
      assert.equal(c.update({ ...START, ...MONO, width: to }), true, `200% to ${to}% in one move`);
    }
  });
  it('no step waits on sound or NEXT: every NOTICE is seen on the display (version 1’s NOTICEs sent the learner to LAB NOTES)', () => {
    for (const s of walk.steps) assert.equal(s.needsSound, undefined, s.id);
    // No ban on sound words (hear, sounds wider …) any more: rule 74 (owner 2026-12-06, "what that means to the AUDIO!")
    // asks every picture line to say what is heard. The step still completes without sound (needsSound unset, above).
    for (const s of walk.steps) assert.match(s.notice, /\bOUT\b|\bgraph/, s.id);
  });
});

describe('4. budgets and wording', () => {
  it('DO / NOTICE / WHY and every Tour line fit the budgets; the restore lines and the end card too', () => {
    for (const s of walk.steps) {
      assert.ok(s.do.length <= T.WALK_BUDGET.do, `${s.id} DO ${s.do.length}`);
      assert.ok(s.notice.length <= T.WALK_BUDGET.notice, `${s.id} NOTICE ${s.notice.length}`);
      assert.ok(s.why.length <= T.WALK_BUDGET.why, `${s.id} WHY ${s.why.length}`);
    }
    for (const c of walk.tour) assert.ok(c.line.length <= T.WALK_BUDGET.tourLine, `${c.id} ${c.line.length}`);
    for (const r of Object.values(STEREO_NEEDS)) assert.ok(r.restore.length <= T.WALK_BUDGET.tourLine, r.restore);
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
  it('"At the start settings" is never said (addendum); the walk’s own lines never send the student to LAB NOTES (it sits under the card)', () => {
    for (const t of allTexts()) assert.doesNotMatch(t.text, /start settings/i, t.id);
    for (const t of allTexts().filter((x) => !/\.(do|notice|why)$/.test(x.id))) assert.doesNotMatch(t.text, /LAB NOTES|DESIGNED RESPONSE|goniometer|CORRELATION|\bscope\b/i, t.id);
  });
  it('the display’s parts are NAMED regions it measures itself (rule 41), never fractions of the glass; rule 40: the graph is covered until its own card', () => {
    assert.equal(walk.glass, undefined);
    const regions = new Set([...ANIM.matchAll(/useGuideRegion\('(stereo\.[a-z]+)'/g)].map((m) => m[1]));
    assert.deepEqual([...regions].sort(), ['stereo.graph', 'stereo.in', 'stereo.low', 'stereo.out', 'stereo.reading', 'stereo.tone', 'stereo.wave']);
    const hidden = (id: string) => asList((card(id) as { hide?: string | string[] }).hide);
    const used = [
      ...walk.tour.flatMap((c) => [...asList(c.anchor), ...hidden(c.id)]),
      ...walk.steps.flatMap((s) => [...asList(s.anchor), ...asList(s.noticeAnchor)]),
      ...walk.introduces,
    ].filter((a) => /^(stereo\.|glass:)/.test(a));
    for (const a of used) assert.ok(regions.has(a), a);
    assert.ok(!used.some((a) => a.startsWith('glass:')), 'no glass boxes any more');
    // every named part is used by some card or step
    for (const r of regions) assert.ok(used.includes(r), `${r}: never lit`);
    for (const id of ['display', 'lr', 'midside']) assert.deepEqual(hidden(id), ['stereo.graph'], id);
    for (const c of walk.tour.slice(3)) assert.deepEqual(hidden(c.id), [], c.id);
    // the glass the spots are measured on, and the note's place under IN (FlowScene)
    assert.match(ANIM, /const STAGE_FRAC = 0\.42;/);
    assert.match(ANIM, /const FLOW_H = 118;/);
    assert.match(ANIM, /flowStyles\.note, \{ fontSize: 10 \* ts, left: 8 \* ts, bottom: 3 \* ts \}/);
    // IN is left of the stage, OUT right of it
    assert.match(FLOW, /<View ref=\{inRef\} collapsable=\{false\} pointerEvents="none" style=\{\{ position: 'absolute', left: 0, top: 0, width: \(stageX - 8\) \* ts, height: hw \* ts \}\} \/>/);
    assert.match(FLOW, /<View ref=\{outRef\} collapsable=\{false\} pointerEvents="none" style=\{\{ position: 'absolute', left: \(stageX \+ 8\) \* ts, top: 0,/);
    // the low end BASS works on: 20 Hz to a little past 120 Hz (up to 400 Hz)
    assert.match(FLOW, /<View ref=\{lowRef\} collapsable=\{false\} pointerEvents="none" style=\{\{ position: 'absolute', left: 0, top: PHASE_TITLE_ROW \* ts, width: \(xHz\(400\) - 4\) \* ts,/);
  });
});

describe('5. tour: one card per thing on screen, in screen order', () => {
  const controlOf = (a: string) => (a === 'play' ? 'play' : a.replace(/^(key|lane|chip):/, ''));
  const LABEL: Record<string, RegExp> = { width: /WIDTH/, pan: /PAN/, bass: /BASS/, monocheck: /MONO CHECK/, src: /SOURCE/, play: /play button/, display: /display/i };
  const word = (a: string) => LABEL[a === 'display' ? 'display' : controlOf(a.replace(/^bezel:/, ''))] ?? /$^/;
  it('every dock key, every readout and the display is introduced, each by a card that names it', () => {
    const need = ['display', 'play', 'lane:width', 'key:width', 'key:pan', 'key:bass', 'key:monocheck', 'key:src', ...BEZEL.map((b) => `bezel:${b}`)];
    for (const n of need) assert.ok(walk.introduces.includes(n as never), `${n} is not introduced`);
    for (const a of walk.introduces) {
      const ok = walk.tour.some((c) => (c.introduces ?? []).includes(a) && word(a).test(c.line));
      assert.ok(ok, `${a}: no card names it`);
    }
  });
  it('one card per dock control, in dock order, then ▶; the display’s own cards first; never one card for the whole dock', () => {
    const cards = walk.tour.filter((c) => (c.introduces ?? []).some((a) => /^(key:|lane:|play$)/.test(a)));
    assert.deepEqual(cards.map((c) => controlOf((c.introduces ?? [])[0])), ['width', 'pan', 'bass', 'monocheck', 'src', 'play']);
    // The display's own cards (the waves, the two lines, MID and SIDE, the graph, how to read it, the filled
    // area), then the readouts, then the dock in dock order. A new fact gets its own card (rule 64): THE DOT
    // follows SOURCE.
    assert.deepEqual(walk.tour.map((c) => c.id), ['display', 'lr', 'midside', 'graph', 'scale', 'noise', 'readouts', 'width', 'pan', 'bass', 'monocheck', 'src', 'tone', 'play']);
    for (const c of walk.tour) assert.ok(!asList(c.anchor).includes('dock'), c.id);
  });
  it('the readouts card names them in bezel order: WIDTH, PAN, BASS, MONO CHECK', () => {
    const r = card('readouts');
    const at = ['WIDTH', 'PAN', 'BASS', 'MONO CHECK'].map((w) => r.line.indexOf(w));
    assert.deepEqual([...at].sort((a, b) => a - b), at);
    assert.deepEqual(r.introduces, ['bezel:width', 'bezel:pan', 'bezel:bass', 'bezel:monocheck']);
    assert.match(r.line, /Long-press one for its lesson\.$/);
  });
  it('RATCHET: WIDTH’s key and slider are ONE card that pulses the slider; no two cards in a row ask for the same action', () => {
    const width = walk.tour.filter((c) => (c.introduces ?? []).some((a) => controlOf(a) === 'width'));
    assert.equal(width.length, 1);
    assert.deepEqual([...(width[0].introduces ?? [])].sort(), ['key:width', 'lane:width']);
    assert.deepEqual(width[0].tapTargets, ['lane:width']);
    assert.doesNotMatch(width[0].line, /Tap WIDTH/, 'WIDTH is already on the slider');
    const action = (c: Card) => [...new Set((c.tapTargets ?? []).map(controlOf))].sort().join('|');
    for (let i = 1; i < walk.tour.length; i++) {
      const a = action(walk.tour[i - 1]);
      if (a) assert.notEqual(action(walk.tour[i]), a, `${walk.tour[i - 1].id} → ${walk.tour[i].id}`);
    }
  });
  it('the connection: each control card lights its readout and the part of the display it changes', () => {
    const lit = (id: string) => asList(card(id).anchor);
    for (const [id, cell] of [['width', 'bezel:width'], ['pan', 'bezel:pan'], ['bass', 'bezel:bass'], ['monocheck', 'bezel:monocheck']]) assert.ok(lit(id).includes(cell as never), `${id} → ${cell}`);
    for (const id of ['width', 'pan', 'monocheck']) assert.ok(lit(id).includes('stereo.out' as never) && lit(id).includes('stereo.graph' as never), `${id} → OUT and the graph`);
    assert.deepEqual(lit('bass'), ['key:bass', 'bezel:bass', 'stereo.low'], 'BASS → the low end it bends');
    assert.deepEqual(lit('src'), ['key:src', 'stereo.in'], 'SOURCE → IN');
    assert.deepEqual(lit('display'), ['stereo.wave']);
    assert.deepEqual(lit('lr'), ['stereo.in'], 'only IN: at OUT the lines can be one or flat');
    assert.deepEqual(lit('midside'), ['stereo.wave']);
    for (const id of ['graph', 'scale']) assert.deepEqual(lit(id), ['stereo.graph'], id);
    assert.deepEqual(lit('noise'), ['stereo.graph', 'stereo.wave']);
    assert.deepEqual(lit('tone'), ['stereo.in', 'stereo.tone', 'stereo.reading']);
    assert.deepEqual(lit('play'), ['play', 'stereo.in', 'stereo.out']);
    for (const s of walk.steps) assert.ok(asList(s.anchor).some((a) => /^stereo\./.test(a)), `${s.id}: no part of the display`);
    for (const s of walk.steps) assert.ok(asList(s.noticeAnchor ?? s.anchor).some((a) => /^(stereo\.|bezel:|key:)/.test(a)), `${s.id}: NOTICE points at nothing on screen`);
    // Each NOTICE lights what it names: IN on step 5 ("At IN and at OUT"), the low end on step 6.
    assert.deepEqual(asList(step('stereo.monosource').noticeAnchor), ['stereo.in', 'stereo.out', 'stereo.graph']);
    assert.deepEqual(asList(step('stereo.bassmono').noticeAnchor), ['stereo.low', 'stereo.out', 'bezel:bass']);
    for (const s of walk.steps) if (/\bgraph/.test(s.notice)) assert.ok(asList(s.noticeAnchor).some((a) => a === 'stereo.graph' || a === 'stereo.low'), `${s.id}: names the graph`);
    for (const s of walk.steps) if (/\bOUT\b/.test(s.notice)) assert.ok(asList(s.noticeAnchor).includes('stereo.out' as never), `${s.id}: names OUT`);
  });
  it('touch lights: ▶ and the source have keys of their own (monoSource and srcHz are SOURCE’s); every control has a watch spot', () => {
    assert.equal(TO.paramControl(walk, 'source'), 'src');
    assert.equal(TO.paramControl(walk, 'monoSource'), 'src');
    assert.equal(TO.paramControl(walk, 'srcHz'), 'src');
    assert.equal(TO.paramControl(walk, 'playing'), 'play');
    for (const c of ['lane:width', 'key:width', 'key:pan', 'key:bass', 'key:monocheck', 'key:src', 'play']) {
      assert.ok(TO.watchSpots(walk, c).some((a: string) => /^(stereo\.|bezel:)/.test(a)), `${c}: no watch spot`);
    }
    assert.deepEqual(TO.watchSpots(walk, 'lane:width'), ['bezel:width', 'stereo.out', 'stereo.graph']);
    assert.deepEqual(TO.watchSpots(walk, 'key:bass'), ['bezel:bass', 'stereo.low']);
    assert.deepEqual(TO.watchSpots(walk, 'key:src'), ['stereo.in']);
  });
});

describe('6. tap targets: named, registered, in word order', () => {
  const ok = tapAnchors();
  const texts = (): { id: string; text: string; taps: string[] }[] => [
    { id: 'intro', text: `${walk.walkIntro!.learn} ${walk.walkIntro!.next}`, taps: walk.introTapTargets ?? [] },
    ...walk.tour.map((c) => ({ id: `tour.${c.id}`, text: c.line, taps: c.tapTargets ?? [] })),
    ...walk.steps.map((s) => ({ id: s.id, text: [...(s.keep ?? []).map((k) => k.hint), s.do].join(' '), taps: s.tapTargets ?? [] })),
    { id: 'free', text: `${walk.freePlay} ${ST.SCREEN_INTRO_WALK_NOTE}`, taps: walk.freeTapTargets ?? [] },
  ];
  /** The words a target goes by on screen. */
  const WORDS: Record<string, RegExp> = {
    width: /WIDTH/, pan: /PAN/, bass: /BASS/, monocheck: /MONO CHECK/, src: /SOURCE|PINK NOISE|SINE 440/, play: /play button/, guideMe: /GUIDE ME/, info: /ⓘ/,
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
    for (const id of ['display', 'lr', 'midside', 'graph', 'scale', 'noise', 'readouts', 'tone']) assert.equal(card(id).tapTargets, undefined, id);
    assert.deepEqual(step('stereo.mono').tapTargets, ['play', 'lane:width']);
    assert.deepEqual(step('stereo.widen').tapTargets, ['key:monocheck', 'chip:monocheck', 'lane:width']);
    assert.deepEqual(step('stereo.fold').tapTargets, ['lane:width', 'key:pan', 'chip:pan', 'key:monocheck', 'chip:monocheck']);
    assert.deepEqual(step('stereo.pan').tapTargets, ['key:monocheck', 'chip:monocheck', 'key:pan', 'chip:pan']);
    assert.deepEqual(step('stereo.monosource').tapTargets, ['key:pan', 'chip:pan', 'key:src', 'chip:src', 'lane:width']);
    assert.deepEqual(step('stereo.bassmono').tapTargets, ['lane:width', 'key:src', 'chip:src', 'key:bass', 'chip:bass']);
  });
  const now = (id: string, st: State, tray: string | null = null) => {
    const s = step(id);
    return TT.pulseTargets(s.tapTargets!, { walk, rule: s.done, keep: (s.keep ?? []).map((k) => k.rule), state: { ...START, ...st }, used: new Set<string>(), tray }, () => true);
  };
  it('the pulse walks the DO one target at a time; a kept value is pulsed only while it is off', () => {
    // Step 1: ▶, then the slider.
    assert.deepEqual(now('stereo.mono', {}), ['play']);
    assert.deepEqual(now('stereo.mono', { playing: true }), ['lane:width']);
    // Step 2: the slider; MONO CHECK first while it is ON (its keep).
    assert.deepEqual(now('stereo.widen', { width: 0 }), ['lane:width']);
    assert.deepEqual(now('stereo.widen', { width: 0, monocheck: 1 }), ['key:monocheck']);
    assert.deepEqual(now('stereo.widen', { width: 0, monocheck: 1 }, 'monocheck'), ['chip:monocheck']);
    // Step 3: WIDTH off 200% pulses first (its keep), then PAN off CENTER, then MONO CHECK.
    assert.deepEqual(now('stereo.fold', { width: 150 }), ['lane:width']);
    assert.deepEqual(now('stereo.fold', { width: 200, pan: -1 }), ['key:pan']);
    assert.deepEqual(now('stereo.fold', { width: 200, pan: -1 }, 'pan'), ['chip:pan']);
    assert.deepEqual(now('stereo.fold', { width: 200 }), ['key:monocheck']);
    assert.deepEqual(now('stereo.fold', { width: 200 }, 'monocheck'), ['chip:monocheck']);
    // Step 4: MONO CHECK off first, then PAN.
    assert.deepEqual(now('stereo.pan', { width: 200, monocheck: 1 }), ['key:monocheck']);
    assert.deepEqual(now('stereo.pan', { width: 200 }), ['key:pan']);
    assert.deepEqual(now('stereo.pan', { width: 200 }, 'pan'), ['chip:pan']);
    // Step 5: PAN, then SOURCE, then the slider.
    assert.deepEqual(now('stereo.monosource', { width: 200, pan: -1 }), ['key:pan']);
    assert.deepEqual(now('stereo.monosource', { width: 200 }), ['key:src']);
    assert.deepEqual(now('stereo.monosource', { width: 200 }, 'src'), ['chip:src']);
    assert.deepEqual(now('stereo.monosource', { width: 200, ...MONO }), ['lane:width']);
    // Step 6: WIDTH below 100% first (its keep), then SOURCE until PINK NOISE · STEREO, then BASS.
    assert.deepEqual(now('stereo.bassmono', { width: 50, ...MONO }), ['lane:width']);
    assert.deepEqual(now('stereo.bassmono', { width: 150, ...MONO }), ['key:src'], 'on MONO: SOURCE first');
    assert.deepEqual(now('stereo.bassmono', { width: 150, ...ST_SINE }), ['key:src'], 'on the sine: SOURCE first');
    assert.deepEqual(now('stereo.bassmono', { width: 150, ...ST_PINK }), ['key:bass']);
    assert.deepEqual(now('stereo.bassmono', { width: 150, ...ST_PINK }, 'bass'), ['chip:bass']);
    assert.deepEqual(now('stereo.bassmono', { width: 150, ...ST_PINK, bass: 120 }), ['key:bass'], 'BASS already on: OFF, then 120 Hz');
    assert.deepEqual(now('stereo.bassmono', { width: 150, ...ST_PINK, bass: 120 }, 'bass'), ['chip:bass']);
  });
});

describe('7. the text is always true for what is on screen', () => {
  it('every step and Tour card declares what its words need (an empty list = checked, needs nothing)', () => {
    for (const s of walk.steps) assert.ok(Array.isArray(s.requires), s.id);
    for (const c of walk.tour) assert.ok(Array.isArray(c.requires), c.id);
  });
  it('what each NOTICE needs is pinned: the done rule or a requirement holds it', () => {
    const pins = (s: Step, f: (r: Rule) => boolean) => [...E.ruleLeaves(s.done as Rule), ...(s.requires ?? []).flatMap((r) => E.ruleLeaves(r.rule as Rule))].some(f);
    const is = (param: string, v: number | string | boolean) => (r: Rule) => ('param' in r && r.param === param && 'eq' in r && r.eq === v) || ('state' in r && r.state === param && r.eq === v);
    /** A WIDTH leaf that on the fader's grid takes `v` and no neighbour of it (200% is the top: nothing is above it). */
    const width = (v: number) => (r: Rule) => 'param' in r && r.param === 'width' && E.leafHolds(r, { width: v }) && (v === 200 || !E.leafHolds(r, { width: v + 5 })) && (v === 0 || !E.leafHolds(r, { width: v - 5 }));
    // 1: one line, NO SIDE: WIDTH IS AT 0% → PAN CENTER, MONO CHECK OFF, a stereo source, WIDTH 0%.
    for (const f of [is('pan', 0), is('monocheck', 0), is('monoSource', false), width(0)]) assert.ok(pins(step('stereo.mono'), f));
    // 2: as they went in at 100%, apart at 200% → PAN CENTER, BASS OFF, MONO CHECK OFF, a stereo source, 100 then 200.
    for (const f of [is('pan', 0), is('bass', 0), is('monocheck', 0), is('monoSource', false), width(100), width(200)]) assert.ok(pins(step('stereo.widen'), f));
    // 3: one line, smaller, NO SIDE: MONO CHECK … → MONO CHECK ON, WIDTH 200%, PAN CENTER, a stereo source.
    for (const f of [is('monocheck', 1), is('pan', 0), is('monoSource', false), width(200)]) assert.ok(pins(step('stereo.fold'), f));
    // 4: R flat, L taller → PAN L, MONO CHECK OFF (true at every WIDTH and source).
    for (const f of [is('pan', -1), is('monocheck', 0)]) assert.ok(pins(step('stereo.pan'), f));
    // 5: one line at IN and OUT, NO SIDE: THIS SOURCE … → PINK NOISE · MONO, PAN CENTER.
    for (const f of [is('monoSource', true), is('pan', 0)]) assert.ok(pins(step('stereo.monosource'), f));
    // 6: the bend, OUT still differs → PINK NOISE · STEREO, BASS 120 Hz, MONO CHECK OFF, PAN CENTER, WIDTH 100% or more.
    for (const f of [is('monoSource', false), is('srcHz', 0), is('bass', 120), is('monocheck', 0), is('pan', 0)]) assert.ok(pins(step('stereo.bassmono'), f));
    assert.ok(pins(step('stereo.bassmono'), (r) => 'param' in r && r.param === 'width' && !E.leafHolds(r, { width: 95 }) && E.leafHolds(r, { width: 100 })));
  });
  it('RATCHET (addendum): a step’s `requires` never names a value the NEXT step’s card asks to change — that is a `keep`', () => {
    for (let i = 0; i + 1 < walk.steps.length; i++) {
      for (const r of walk.steps[i].requires ?? []) assert.equal(RQ.nextTaskBreaks(r, walk.steps[i + 1]), false, `${walk.steps[i].id}: ${json(r.rule)}`);
    }
  });
  it('every keep is part of its step’s done rule (the engine counts only done + requires)', () => {
    for (const s of walk.steps) for (const k of s.keep ?? []) assert.ok(json(s.done).includes(json(k.rule)), `${s.id}: ${k.hint}`);
  });
  /** The rules a card is judged on: its own done rule, requires and keeps. */
  const pinsOf = (rules: Rule[], param: string) => rules.flatMap((r) => E.ruleLeaves(r)).filter((r: Rule) => 'param' in r && r.param === param);
  const stepRules = (s: Step) => [...(s.done ? [s.done as Rule] : []), ...(s.requires ?? []).map((r) => r.rule as Rule), ...(s.keep ?? []).map((k) => k.rule as Rule)];
  it('RATCHET: "one line / pull apart" at OUT needs PAN on CENTER (at L or R one line is flat), unless MONO CHECK is ON (it adds L and R before PAN)', () => {
    for (const s of walk.steps) {
      if (!/one line|become one|pull apart/.test(s.notice)) continue;
      if (pinsOf([s.done as Rule], 'monocheck').some((r: Rule) => 'eq' in r && r.eq === 1)) {
        // …yet step 3 keeps PAN CENTER: step 4 starts from it.
        assert.ok(pinsOf(stepRules(s), 'pan').some((r: Rule) => 'eq' in r && r.eq === 0), s.id);
        continue;
      }
      assert.ok(pinsOf(stepRules(s), 'pan').some((r: Rule) => 'eq' in r && r.eq === 0), `${s.id}: says nothing about PAN`);
    }
    for (const id of ['width', 'monocheck']) assert.ok((card(id).requires ?? []).some((r) => json(r.rule) === json({ param: 'pan', eq: 0 })), id);
  });
  it('RATCHET: "pull apart / grow" needs MONO CHECK OFF (ON draws one line at every WIDTH)', () => {
    assert.ok((card('width').requires ?? []).some((r) => json(r.rule) === json({ param: 'monocheck', eq: 0 })));
    assert.ok(pinsOf([step('stereo.widen').done as Rule], 'monocheck').some((r: Rule) => 'eq' in r && r.eq === 0), 'step 2 keeps it OFF (step 3 turns it ON)');
    assert.ok(pinsOf([step('stereo.pan').done as Rule], 'monocheck').some((r: Rule) => 'eq' in r && r.eq === 0), 'step 4 turns it off itself');
    // PAN needs none: the engine adds L and R before PAN, so at L one line still goes flat (section 2).
    assert.deepEqual(card('pan').requires, []);
  });
  it('RATCHET: anything that asks for BASS asks first for what unlocks it (MONO CHECK OFF and WIDTH above 0%)', () => {
    const unlock = [json({ param: 'monocheck', eq: 0 }), json({ param: 'width', min: 5 })];
    const bass = card('bass');
    assert.deepEqual((bass.requires ?? []).slice(0, 2).map((r) => json(r.rule)), unlock);
    // Step 6: MONO CHECK OFF is required; WIDTH 100% or more is kept (step 5 leaves it where the drag ended), which unlocks it too.
    const s6 = step('stereo.bassmono');
    assert.ok((s6.requires ?? []).some((r) => json(r.rule) === unlock[0]));
    assert.deepEqual((s6.keep ?? []).map((k) => k.rule), [{ param: 'width', min: 100, show: 100 }]);
    for (const r of [...(bass.requires ?? []).slice(0, 2), ...(s6.requires ?? []).filter((x) => json(x.rule) === unlock[0])]) {
      assert.match(r.restore, /^(Tap MONO CHECK if its settings are closed, and pick OFF|Drag the WIDTH slider above 0%)\. BASS is LOCKED (while MONO CHECK is ON|at WIDTH 0%), since no SIDE is left\.$/);
    }
    // WIDTH 5% is the first value above 0 on the fader's grid.
    assert.ok(E.leafHolds({ param: 'width', min: 5 }, { width: 5 }) && !E.leafHolds({ param: 'width', min: 5 }, { width: 0 }));
    // Steps 1 and 2 ask for BASS OFF: the bassOff line says how to unlock the key first (step 1's own WIDTH 0% locks it).
    for (const id of ['stereo.mono', 'stereo.widen']) assert.ok((step(id).requires ?? []).includes(STEREO_NEEDS.bassOff), id);
    assert.match(STEREO_NEEDS.bassOff.restore, /While BASS reads LOCKED, drag the WIDTH slider above 0% to unlock it\./);
    assert.deepEqual(STEREO_NEEDS.bassOff.tap, ['key:bass', 'chip:bass', 'lane:width']);
  });
  it('RATCHET: a line about the OUT lines moving (pull apart, become one, bend) needs a stereo source: on PINK NOISE · MONO they are one line at every WIDTH', () => {
    const stereo = json({ param: 'monoSource', eq: false });
    const pinsStereo = (rules: Rule[]) => rules.flatMap((r) => E.ruleLeaves(r)).some((r: Rule) => json(r) === stereo);
    for (const id of ['width', 'monocheck', 'bass', 'noise', 'lr', 'tone']) assert.ok(pinsStereo((card(id).requires ?? []).map((r) => r.rule as Rule)), id);
    for (const id of ['stereo.mono', 'stereo.widen', 'stereo.fold', 'stereo.bassmono']) assert.ok(pinsStereo(stepRules(step(id))), id);
    const lead = RQ.stepDoNow(step('stereo.widen'), { ...START, ...MONO, width: 0 });
    assert.deepEqual(lead.lead, ['First, tap SOURCE if its settings are closed, and pick PINK NOISE · STEREO. PINK NOISE · MONO has no SIDE, so WIDTH has nothing to widen.']);
    assert.deepEqual(lead.tap, ['key:src', 'chip:src']);
  });
  it('step 1 with PINK NOISE · MONO left on: the card asks for a stereo source first, and the step does not count until it is picked (2026-12-05, second walk on screen)', () => {
    const s1 = step('stereo.mono');
    // The engine never asks first for a value the step's own done rule names: the source is a requirement only.
    assert.deepEqual(s1.done, { all: [{ state: 'playing' }, { param: 'width', near: 0, tol: 2 }] });
    assert.ok((s1.requires ?? []).includes(STEREO_NEEDS.stereoSrc));
    const lead = RQ.stepDoNow(s1, { ...START, ...MONO, width: 160 });
    assert.deepEqual(lead.lead, ['First, tap SOURCE if its settings are closed, and pick PINK NOISE · STEREO. PINK NOISE · MONO has no SIDE, so WIDTH has nothing to widen.']);
    assert.deepEqual(lead.tap, ['key:src', 'chip:src']);
    assert.equal(lead.text, s1.do);
    const rule = F.stepRule(s1) as Rule;
    assert.equal(holdsAll([rule], { ...START, ...MONO, playing: true, width: 0 }), false, 'not done on the mono source');
    assert.equal(holdsAll([rule], { ...START, ...ST_PINK, playing: true, width: 0 }), true);
    assert.equal(holdsAll([rule], { ...START, ...ST_SINE, playing: true, width: 0 }), true, 'the sine is a stereo source too');
  });
  it('step 6 asks for BASS OFF, then 120 Hz (engineer reader 2026-12-05): with BASS already on, picking the source alone would pass a bend that was never seen happen', () => {
    assert.deepEqual(step('stereo.bassmono').done, {
      all: [
        { all: [{ param: 'monoSource', eq: false }, { param: 'srcHz', eq: 0 }] },
        { param: 'width', min: 100, show: 100 },
        { seq: [{ param: 'bass', eq: 0 }, { param: 'bass', eq: 120 }] },
      ],
    });
    assert.match(step('stereo.bassmono').do, /Then tap BASS and pick OFF, then 120 Hz.$/);
  });
  it('steps 5 and 6 tell PINK NOISE · MONO from PINK NOISE · STEREO (the Stereo HOLD, closed 2026-11-30)', () => {
    const leaves = (id: string) => E.ruleLeaves(step(id).done as Rule).map((r: Rule) => json(r));
    assert.ok(leaves('stereo.monosource').includes(json({ param: 'monoSource', eq: true })));
    assert.ok(leaves('stereo.bassmono').includes(json({ param: 'monoSource', eq: false })));
    assert.ok(leaves('stereo.bassmono').includes(json({ param: 'srcHz', eq: 0 })), 'PINK NOISE · STEREO, not the sine');
    for (const s of walk.steps) assert.ok(!E.ruleLeaves(s.done as Rule).some((r: Rule) => 'state' in r && r.state === 'source'), `${s.id}: "source" cannot tell the pinks apart`);
  });
  it('each card’s restore line, on the settings that break it: its own words, its own controls; the cards true everywhere need none', () => {
    const one = (id: string, st: State) => RQ.viewRestore({ kind: 'tour', at: 3, card: card(id), first: false } as never, { ...START, ...st });
    const N = STEREO_NEEDS;
    // L AND R and THE FILLED AREA need the noise in stereo
    for (const id of ['lr', 'noise']) {
      assert.equal(one(id, {}), null, id);
      assert.deepEqual(one(id, ST_SINE)!.lines, [N.pinkStereo.restore], id);
      assert.deepEqual(one(id, MONO)!.lines, [N.pinkStereo.restore], id);
    }
    // THE FILLED AREA: no SIDE to fill in MONO CHECK or at WIDTH 0%
    assert.deepEqual(one('noise', { monocheck: 1 })!.lines, [N.fillMonoOff.restore]);
    assert.deepEqual(one('noise', { width: 0 })!.lines, [N.fillWidthUp.restore]);
    assert.deepEqual(one('noise', { width: 0 })!.tap, ['lane:width']);
    // WIDTH
    assert.equal(one('width', {}), null);
    assert.equal(one('width', ST_SINE), null, 'the sine has a SIDE too');
    assert.deepEqual(one('width', { pan: -1 })!.lines, [N.panCenter.restore]);
    assert.deepEqual(one('width', { monocheck: 1 })!.lines, [N.monoOff.restore]);
    assert.deepEqual(one('width', MONO)!.lines, [N.stereoSrc.restore]);
    // BASS: the lock in BASS's words, and the noise
    assert.equal(one('bass', {}), null);
    assert.deepEqual(one('bass', { monocheck: 1 })!.lines, [N.bassMonoOff.restore]);
    assert.deepEqual(one('bass', { width: 0 })!.lines, [N.bassWidthUp.restore]);
    assert.deepEqual(one('bass', ST_SINE)!.lines, [N.bassNoise.restore]);
    assert.deepEqual(one('bass', MONO)!.lines, [N.bassNoise.restore]);
    // MONO CHECK: in its own words
    assert.equal(one('monocheck', {}), null);
    assert.equal(one('monocheck', { monocheck: 1 }), null, 'the card invites ON');
    assert.deepEqual(one('monocheck', { width: 0 })!.lines, [N.widthUp.restore]);
    assert.deepEqual(one('monocheck', MONO)!.lines, [N.monoStereoSrc.restore]);
    assert.deepEqual(one('monocheck', { pan: 1 })!.lines, [N.panCenter.restore]);
    // THE DOT
    assert.deepEqual(one('tone', {})!.lines, [N.sine.restore]);
    assert.equal(one('tone', ST_SINE), null);
    // true on every setting
    for (const id of ['display', 'midside', 'graph', 'scale', 'readouts', 'pan', 'src', 'play']) assert.equal(one(id, { ...MONO, pan: -1, monocheck: 1, width: 0, bass: 120 }), null, id);
  });
  it('step 1 from the start: the DO alone; after a tour that moved things, the "First, …" lines lead, in order, with the bassOff line that unlocks the key', () => {
    assert.deepEqual(RQ.stepDoNow(step('stereo.mono'), START).lead, []);
    assert.deepEqual(RQ.stepDoNow(step('stereo.mono'), TOUR_END).lead, [], 'SINE 440 Hz · STEREO is a stereo source');
    const panL = RQ.stepDoNow(step('stereo.mono'), { ...START, pan: -1 });
    assert.deepEqual(panL.lead, ['First, tap PAN if its settings are closed, and pick CENTER. At PAN L (left) or R (right) one channel is turned off, and its line at OUT stays flat.']);
    assert.deepEqual(panL.tap, ['key:pan', 'chip:pan']);
    const moved = RQ.stepDoNow(step('stereo.mono'), { ...TOUR_END, pan: 1, monocheck: 1, bass: 120 });
    assert.deepEqual(moved.lead, [
      'First, tap PAN if its settings are closed, and pick CENTER. At PAN L (left) or R (right) one channel is turned off, and its line at OUT stays flat.',
      'Then tap MONO CHECK if its settings are closed, and pick OFF. ON draws L (left) and R (right) as one line: the sound turns mono.',
      'Then tap BASS if its settings are closed, and pick OFF. At BASS 120 Hz (hertz) the graph’s line bends: the deep sounds turn mono. While BASS reads LOCKED, drag the WIDTH slider above 0% to unlock it.',
    ]);
    assert.deepEqual(moved.tap, ['key:pan', 'chip:pan', 'key:monocheck', 'chip:monocheck', 'key:bass', 'chip:bass', 'lane:width']);
    assert.equal(moved.text, step('stereo.mono').do);
    // Later steps open the same line with "Next, …" (one "First" in the whole guide).
    assert.deepEqual(RQ.leadForStep(['First, tap PAN if its settings are closed, and pick CENTER.'], 3), ['Next, tap PAN if its settings are closed, and pick CENTER.']);
  });
  it('step 3: the "already at 200%" sentence shows only while WIDTH 200% and PAN CENTER both hold; otherwise the keep hint leads', () => {
    const s3 = step('stereo.fold');
    assert.ok(s3.do.startsWith(s3.given!), 'the given sentence opens the DO');
    const on = RQ.stepDoNow(s3, { ...START, width: 200 });
    assert.deepEqual(on.lead, []);
    assert.equal(on.text, s3.do);
    const rest = 'Tap MONO CHECK if its settings are closed, and pick ON.';
    const off = RQ.stepDoNow(s3, { ...START, width: 150 });
    assert.deepEqual(off.lead, ['First, drag the WIDTH slider all the way to 200%.']);
    assert.equal(off.text, rest);
    const panned = RQ.stepDoNow(s3, { ...START, width: 200, pan: -1 });
    assert.deepEqual(panned.lead, ['First, tap PAN if its settings are closed, and pick CENTER.']);
    assert.equal(panned.text, rest);
    const both = RQ.stepDoNow(s3, { ...START, width: 150, pan: 1 });
    assert.deepEqual(both.lead, ['First, drag the WIDTH slider all the way to 200%.', 'Then tap PAN if its settings are closed, and pick CENTER.']);
    assert.equal(both.text, rest);
    // on PINK NOISE · MONO the source leads, in MONO CHECK's words; the given still holds
    const mono = RQ.stepDoNow(s3, { ...START, width: 200, ...MONO });
    assert.deepEqual(mono.lead, ['First, tap SOURCE if its settings are closed, and pick PINK NOISE · STEREO. PINK NOISE · MONO has no SIDE, so its two lines are already one: the noise is mono.']);
    assert.equal(mono.text, s3.do);
    // what the keeps ask for, the step needs
    assert.ok(s3.keep!.every((k) => json(s3.done).includes(json(k.rule))));
  });
  it('step 2 with MONO CHECK ON or BASS 120 Hz, step 6 with MONO CHECK ON and WIDTH 0%: the right lines lead, in order', () => {
    assert.deepEqual(RQ.stepDoNow(step('stereo.widen'), { ...START, width: 0, monocheck: 1 }).lead, ['First, tap MONO CHECK if its settings are closed, and pick OFF.']);
    assert.deepEqual(RQ.stepDoNow(step('stereo.widen'), { ...START, width: 0, bass: 120 }).lead, [`First, ${STEREO_NEEDS.bassOff.restore[0].toLowerCase()}${STEREO_NEEDS.bassOff.restore.slice(1)}`]);
    const lead = RQ.stepDoNow(step('stereo.bassmono'), { ...START, monocheck: 1, width: 0 });
    assert.deepEqual(lead.lead, [
      'First, tap MONO CHECK if its settings are closed, and pick OFF. BASS is LOCKED while MONO CHECK is ON, since no SIDE is left.',
      'Then drag the WIDTH slider to 100% or more.',
    ]);
    assert.deepEqual(lead.tap, ['key:monocheck', 'chip:monocheck']);
    assert.deepEqual(RQ.stepDoNow(step('stereo.bassmono'), { ...START, width: 50, ...MONO }).lead, ['First, drag the WIDTH slider to 100% or more.']);
    assert.deepEqual(RQ.stepDoNow(step('stereo.bassmono'), { ...START, width: 190, ...MONO }).lead, [], 'PINK NOISE · STEREO is the task itself, not a precondition');
  });
  it('the hand-off: a NOTICE is judged only on what the next task leaves alone; no requirement here is one the next task breaks', () => {
    const items = F.walkItems(walk);
    const view = (id: string) => {
      const at = items.findIndex((it: { kind: string; step?: { id: string } }) => it.kind === 'step' && it.step?.id === id);
      const next = (items[at + 1] as { step: Step }).step;
      return { kind: 'do', step: next, notice: { step: step(id), n: at } } as never;
    };
    for (const id of ['stereo.mono', 'stereo.widen', 'stereo.fold', 'stereo.pan', 'stereo.monosource']) {
      assert.deepEqual(RQ.noticeRequires(view(id)).map((r: { rule: Rule }) => json(r.rule)), (step(id).requires ?? []).map((r) => json(r.rule)), id);
    }
    // Step 3's NOTICE under step 4's task: PINK NOISE · MONO swaps it for MONO CHECK's restore line.
    assert.deepEqual(RQ.viewRestore(view('stereo.fold'), { ...START, width: 200, ...MONO })!.lines, [STEREO_NEEDS.monoStereoSrc.restore]);
    // Step 1's NOTICE under step 2's task: BASS 120 Hz swaps it for the bassOff line.
    assert.deepEqual(RQ.viewRestore(view('stereo.mono'), { ...START, width: 0, bass: 120 })!.lines, [STEREO_NEEDS.bassOff.restore]);
  });
  it('RATCHET: every step counts only with its requirements met (flow.ts stepRule)', () => {
    for (const s of walk.steps) {
      const rule = json(F.stepRule(s));
      for (const r of s.requires ?? []) assert.ok(rule.includes(json(r.rule)), `${s.id}: ${json(r.rule)}`);
    }
  });
  it('every restore control is a real anchor', () => {
    const ok = tapAnchors();
    for (const r of [...walk.steps.flatMap((s) => s.requires ?? []), ...walk.tour.flatMap((c) => c.requires ?? []), ...Object.values(STEREO_NEEDS)]) for (const a of r.tap ?? []) assert.ok(ok.has(a), a);
  });
});

describe('8. the whole walk, done as a student does it', () => {
  const items = F.walkItems(walk);
  const first = items.findIndex((it: { kind: string }) => it.kind === 'step');
  type V = { kind: string; n?: number; notice?: { n: number; step: { id: string } } };
  const at = (id: string) => items.findIndex((it: { kind: string; step?: { id: string } }) => it.kind === 'step' && it.step?.id === id);
  /** Steps 1 to 6 in order from `from`, the moves a student makes; ends on the end card with step 6's NOTICE. */
  const wholeWalk = (from: State) => {
    let s: State = { ...from };
    const r = F.createWalkRunner(walk, s, first);
    const go = (o: State) => {
      s = { ...s, ...o };
      r.setState(s);
    };
    const n = () => (r.view() as V).n;
    const seen = () => (r.view() as V).notice?.n;
    assert.equal(n(), 1);
    go({ playing: true });
    assert.equal(n(), 1, '▶ alone is half of step 1');
    go({ width: 0 });
    assert.equal(n(), 2);
    assert.equal(seen(), 1);
    go({ width: 100 });
    assert.equal(n(), 2, '100% alone is half of step 2');
    go({ width: 200 });
    assert.equal(n(), 3);
    go({ monocheck: 1 });
    assert.equal(n(), 4);
    go({ monocheck: 0 });
    assert.equal(n(), 4, 'MONO CHECK OFF alone is half of step 4');
    go({ pan: -1 });
    assert.equal(n(), 5);
    go({ pan: 0 });
    go(MONO);
    assert.equal(n(), 5, 'not before WIDTH moves');
    go({ width: 195 });
    assert.equal(n(), 6, 'ONE WIDTH move down made on PINK NOISE · MONO, a 5% snap (Pixel 2026-12-15: two moves could never finish after a held − jump to 0%)');
    assert.equal(seen(), 5);
    go(ST_SINE);
    assert.equal(n(), 6, 'the sine is not PINK NOISE · STEREO');
    go(ST_PINK);
    assert.equal(n(), 6, 'the source alone is half of step 6');
    go({ bass: 120 });
    const v = r.view() as V;
    assert.equal(v.kind, 'free');
    assert.equal(v.notice?.n, 6);
    assert.equal(v.notice?.step.id, 'stereo.bassmono');
    return s;
  };
  it('from the start settings (PINK NOISE · STEREO): each step completes from where the one before leaves it, in order, to the end card with step 6’s NOTICE', () => {
    const end = wholeWalk(START);
    assert.deepEqual({ width: end.width, pan: end.pan, bass: end.bass, monocheck: end.monocheck, src: srcOf(end) }, { width: 195, pan: 0, bass: 120, monocheck: 0, src: 'pink' });
  });
  it('from where the tour leaves the page (SINE 440 Hz · STEREO): the same moves, the same end', () => {
    wholeWalk(TOUR_END);
  });
  it('each NOTICE is true on the setting the student leaves it on (the NOTICE truth of section 2, at the walk’s own states)', () => {
    let s: State = { ...START, playing: true };
    const moves: [string, State][] = [
      ['stereo.mono', { width: 0 }],
      ['stereo.widen', { width: 200 }],
      ['stereo.fold', { monocheck: 1 }],
      ['stereo.pan', { monocheck: 0, pan: -1 }],
      ['stereo.monosource', { pan: 0, ...MONO, width: 185 }],
      ['stereo.bassmono', { ...ST_PINK, bass: 120 }],
    ];
    for (const [id, o] of moves) {
      s = { ...s, ...o };
      assert.ok(RQ.ruleEndHolds(F.stepRule(step(id))!, s), id);
      assert.ok(stepStates(step(id)).some((x) => json(x) === json({ ...x, ...s, tempo: x.tempo })), `${id}: the walk's state is one section 2 checked`);
    }
  });
  it('step 5: a WIDTH moved before PAN is back on CENTER does not count; one moved after it does', () => {
    let s: State = { ...START, ...MONO, width: 200, pan: -1 };
    const r = F.createWalkRunner(walk, s, at('stereo.monosource'));
    const go = (o: State) => {
      s = { ...s, ...o };
      r.setState(s);
    };
    go({ width: 100 });
    go({ pan: 0 });
    assert.equal((r.view() as V).n, 5, 'WIDTH moved while PAN was still on L');
    go({ width: 80 });
    assert.equal((r.view() as V).n, 6);
  });
  it('step 5: a WIDTH moved on PINK NOISE · STEREO does not count by itself; the next move on PINK NOISE · MONO does', () => {
    let s: State = { ...START, width: 200 };
    const r = F.createWalkRunner(walk, s, at('stereo.monosource'));
    const go = (o: State) => {
      s = { ...s, ...o };
      r.setState(s);
    };
    go({ width: 150 });
    assert.equal((r.view() as V).n, 5, 'WIDTH moved on a stereo source');
    go(MONO);
    assert.equal((r.view() as V).n, 5, 'not before WIDTH moves on the mono source');
    go({ width: 145 });
    assert.equal((r.view() as V).n, 6);
  });
  /** A runner on step 6 from `from`; `go` applies each move and returns the view. */
  const step6 = (from: State) => {
    let s: State = { ...from };
    const r = F.createWalkRunner(walk, s, at('stereo.bassmono'));
    return {
      go: (o: State) => {
        s = { ...s, ...o };
        r.setState(s);
        return r.view() as V;
      },
      view: () => r.view() as V,
    };
  };
  it('step 6, BASS OFF when it starts (the walk’s own path): pick the source, then 120 Hz, and it is done', () => {
    const w = step6({ ...START, playing: true, width: 185, ...MONO });
    assert.equal(w.go(ST_PINK).n, 6);
    assert.equal(w.go({ bass: 120 }).kind, 'free');
  });
  it('step 6, BASS already on 120 Hz when it starts: picking PINK NOISE · STEREO does NOT finish it; OFF and then 120 Hz does (the bend is seen happen)', () => {
    const w = step6({ ...START, playing: true, width: 185, ...MONO, bass: 120 });
    assert.equal(w.go(ST_PINK).n, 6, 'the bend was already there: nothing was seen to change');
    assert.equal(w.go({ bass: 0 }).n, 6, 'OFF is half of it');
    assert.equal(w.go({ bass: 120 }).kind, 'free');
    // the same from the sine, BASS on
    const s = step6({ ...START, playing: true, ...ST_SINE, bass: 120 });
    assert.equal(s.go(ST_PINK).n, 6);
    assert.equal(s.go({ bass: 0 }).n, 6);
    assert.equal(s.go({ bass: 120 }).kind, 'free');
  });
  it('step 6 is not done while BASS is LOCKED (MONO CHECK ON); once unlocked, OFF then 120 Hz finishes it', () => {
    const w = step6({ ...START, monocheck: 1 });
    assert.equal(w.go({ bass: 120 }).n, 6);
    assert.equal(w.go({ monocheck: 0 }).n, 6, 'the 120 Hz picked while LOCKED was not seen to bend anything');
    assert.equal(w.go({ bass: 0 }).n, 6);
    assert.equal(w.go({ bass: 120 }).kind, 'free', 'unlocked: the BASS readout now shows 120 Hz');
  });
  it('step 6 is not done below WIDTH 100% (its keep), and is once WIDTH is back', () => {
    // in the order the card asks (the keep line leads: WIDTH first), it is done
    const w = step6({ ...START, width: 50, ...MONO });
    assert.equal(w.go({ width: 100 }).n, 6);
    w.go(ST_PINK);
    assert.equal(w.go({ bass: 120 }).kind, 'free');
    // with WIDTH still at 50%, 120 Hz is not seen to bend the line as the NOTICE says: OFF and 120 Hz again once WIDTH is back
    const x = step6({ ...START, width: 50, ...MONO });
    x.go(ST_PINK);
    assert.equal(x.go({ bass: 120 }).n, 6);
    assert.equal(x.go({ width: 100 }).n, 6);
    assert.equal(x.go({ bass: 0 }).n, 6);
    assert.equal(x.go({ bass: 120 }).kind, 'free');
  });
  it('step 3 is not done with PAN off CENTER or WIDTH off 200% (its keeps)', () => {
    let s: State = { ...START, width: 200, pan: -1 };
    const r = F.createWalkRunner(walk, s, at('stereo.fold'));
    s = { ...s, monocheck: 1 };
    r.setState(s);
    assert.equal((r.view() as V).n, 3);
    s = { ...s, pan: 0 };
    r.setState(s);
    assert.equal((r.view() as V).n, 4);
  });
  it('step 2: the slider is judged on release, then the 1 s beat', () => {
    let s: State = { ...START, width: 0 };
    const r = F.createWalkRunner(walk, s, at('stereo.widen'), { deferDone: true });
    const g = SG.createDoneGate(() => r);
    const feed = (o: State, dragging: boolean, t: number) => {
      s = { ...s, ...o };
      return g.change(s, dragging, t);
    };
    assert.equal(feed({ width: 100 }, true, 0), 'held');
    assert.equal(feed({}, false, 10), 'none', '100% alone is not the task');
    assert.equal(feed({ width: 200 }, true, 20), 'held', 'never mid-drag');
    assert.equal(feed({}, false, 30), 'done');
    assert.equal(g.tick(1029), false);
    assert.equal(g.tick(1030), true);
    assert.equal((r.view() as V).n, 3);
  });
  it('step 6’s NOTICE on the end card: PINK NOISE · MONO or MONO CHECK ON swaps it for its restore line', () => {
    let s: State = { ...START, playing: true, width: 185, ...MONO };
    const r = F.createWalkRunner(walk, s, at('stereo.bassmono'));
    for (const o of [ST_PINK, { bass: 120 }]) {
      s = { ...s, ...o };
      r.setState(s);
    }
    assert.equal((r.view() as V).kind, 'free');
    assert.equal((r.view() as V).notice?.step.id, 'stereo.bassmono');
    assert.equal(RQ.viewRestore(r.view(), s), null);
    assert.deepEqual(RQ.viewRestore(r.view(), { ...s, monocheck: 1 })!.lines, [STEREO_NEEDS.bassMonoOff.restore]);
    assert.deepEqual(RQ.viewRestore(r.view(), { ...s, pan: -1 })!.lines, [STEREO_NEEDS.panCenter.restore]);
  });
  it('Show me: every step but ▶ can be shown, through the page’s own setters (monoSource and srcHz pick the source)', () => {
    const setters = Object.fromEntries([...PARAMS.map((p) => p.name), 'source', 'monoSource', 'srcHz'].map((n) => [n, { set: () => {} }]));
    const showable = walk.steps.filter((s) => s.done && E.ruleShowable(s.done, setters)).map((s) => s.id);
    assert.deepEqual(showable, ['stereo.widen', 'stereo.fold', 'stereo.pan', 'stereo.monosource', 'stereo.bassmono']);
    // step 6: the source, then BASS OFF, then 120 Hz (its seq), so the bend is seen happen
    assert.deepEqual(E.showMePlan(step('stereo.bassmono').done as Rule, { ...START, ...MONO }), [
      { param: 'monoSource', value: false },
      { param: 'bass', value: 0 },
      { param: 'bass', value: 120 },
    ]);
    assert.deepEqual(E.showMePlan(step('stereo.bassmono').done as Rule, { ...START, ...ST_SINE }), [
      { param: 'srcHz', value: 0 },
      { param: 'bass', value: 0 },
      { param: 'bass', value: 120 },
    ]);
    assert.deepEqual(E.showMePlan(step('stereo.bassmono').done as Rule, { ...START, width: 0 }), [
      { param: 'width', value: 100 },
      { param: 'bass', value: 0 },
      { param: 'bass', value: 120 },
    ]);
    assert.deepEqual(E.showMePlan(step('stereo.bassmono').done as Rule, { ...START, ...MONO, bass: 120 }), [
      { param: 'monoSource', value: false },
      { param: 'bass', value: 0 },
      { param: 'bass', value: 120 },
    ]);
    assert.deepEqual(E.showMePlan(step('stereo.monosource').done as Rule, { ...START, width: 200, pan: -1 }), [
      { param: 'pan', value: 0 },
      { param: 'monoSource', value: true },
      // The seq's "any WIDTH" first (already 200%: no visible move), then ONE move down (2026-12-16).
      { param: 'width', value: 200 },
      { param: 'width', value: 100 },
    ]);
    assert.deepEqual(E.showMePlan(step('stereo.widen').done as Rule, { ...START, width: 0 }), [
      { param: 'width', value: 100 },
      { param: 'width', value: 200 },
    ]);
    assert.deepEqual(E.showMePlan(step('stereo.fold').done as Rule, { ...START, width: 150, pan: -1 }), [
      { param: 'width', value: 200 },
      { param: 'pan', value: 0 },
      { param: 'monocheck', value: 1 },
    ]);
    assert.deepEqual(E.showMePlan(step('stereo.pan').done as Rule, { ...START, width: 200, monocheck: 1 }), [
      { param: 'monocheck', value: 0 },
      { param: 'pan', value: -1 },
    ]);
  });
});

describe('9. words: every instruction names what to tap, what opens, what to pick, exactly as drawn', () => {
  /** Every option label the Stereo page draws, plus its sources. */
  const LABELS = new Set<string>([...STEREO.matchAll(/\{ label: '([^']+)', value:/g)].map((m) => m[1]));
  for (const l of ['PINK NOISE · STEREO', 'SINE 440 Hz · STEREO', 'PINK NOISE · MONO']) LABELS.add(l);
  /** Option-like words in an instruction. */
  const quoted = (t: string): string[] => [...t.matchAll(/PINK NOISE · (?:STEREO|MONO)|SINE 440 Hz · STEREO|\b120 Hz\b|\bCENTER\b|\bOFF\b|\bON\b/g)].map((m) => m[0]);
  const texts = () => [
    ...walk.tour.map((c) => ({ id: `tour.${c.id}`, text: c.line, tray: ['pan', 'bass', 'monocheck', 'src'].includes(c.id) })),
    ...walk.tour.flatMap((c) => (c.requires ?? []).map((r) => ({ id: `tour.${c.id}.restore`, text: r.restore, tray: false }))),
    ...walk.steps.map((s) => ({ id: s.id, text: [...(s.keep ?? []).map((k) => k.hint), s.do].join(' '), tray: false })),
    ...walk.steps.flatMap((s) => (s.requires ?? []).map((r) => ({ id: `${s.id}.restore`, text: r.restore, tray: false }))),
  ];
  it('RATCHET: a tour card that opens a row says so, and every chip it offers, exactly', () => {
    for (const t of texts().filter((x) => x.tray)) {
      assert.match(t.text, /\bA row of settings opens\b/, `${t.id}: does not say what opens`);
      assert.match(t.text, /\b[Pp]ick\b/, `${t.id}: does not say what to pick`);
    }
    assert.match(card('pan').line, /Pick L, CENTER or R\./);
    assert.match(card('bass').line, /Pick OFF or 120 Hz \(hertz\)\./);
    assert.match(card('monocheck').line, /Pick OFF or ON\./);
    assert.match(card('src').line, /Pick PINK NOISE · STEREO, SINE 440 Hz · STEREO or PINK NOISE · MONO\./);
  });
  it('RATCHET: every option label quoted is drawn on the page, character for character', () => {
    for (const t of texts()) for (const q of quoted(t.text)) assert.ok(LABELS.has(q), `${t.id}: "${q}" is not a label on the page`);
  });
  it('every printed word the walk quotes is drawn by the display or the page: the NO SIDE words, the graph’s 100% and 200%, the reading', () => {
    for (const q of ['NO SIDE: WIDTH IS AT 0%', 'NO SIDE: MONO CHECK ADDED L AND R INTO ONE', 'NO SIDE: THIS SOURCE IS THE SAME IN L AND R']) assert.ok(MODEL.includes(`'${q}'`), q);
    assert.match(FLOW, />200%<\/Text>/);
    assert.match(FLOW, />100%<\/Text>/);
    assert.match(FLOW, />0%<\/Text>/);
    assert.match(card('tone').line, /The reading that starts with 440 Hz gives its SIDE\./);
    assert.match(MODEL, /return `\$\{STEREO_TONE_HZ\} Hz: SIDE \$\{stereoTonePct\(src, widthPct, monoFold, bassHz\)\}%`;/);
  });
  it('action → result: the tap first, then (its own sentence) what changes and where to look (OUT, IN or the graph)', () => {
    for (const c of walk.tour.filter((x) => ['width', 'pan', 'bass', 'monocheck', 'src'].includes(x.id))) {
      if (c.id === 'width') assert.match(c.line, /Drag the slider/);
      else assert.match(c.line, /^Tap [A-Z ]+\./, c.id);
      assert.ok(c.line.split(/(?<=\.)\s+/).length >= 2, `${c.id}: the result is its own sentence`);
      assert.match(c.line, /\b(OUT|IN)\b|graph/, `${c.id}: says where to look`);
    }
  });
  it('each tour claim names every option it is true for (checked against the model in section 2)', () => {
    // PAN: L and R each flatten one line (CENTER is named as the third option, not the flattener).
    assert.match(card('pan').line, /L turns the right channel off, and R the left\. At OUT, one line goes flat and one grows\./);
    assert.match(card('pan').line, /The graph stays the same: it shows the SIDE before PAN\.$/);
    // BASS: only 120 Hz bends the line.
    assert.match(card('bass').line, /120 Hz takes the SIDE out of the bass, the deep sounds, so they turn mono\. The graph’s line bends down toward 20 Hz\.$/);
    // MONO CHECK: only ON joins them.
    assert.match(card('monocheck').line, /ON adds L and R into one, called mono, as a single phone speaker does\. At OUT, the two lines become one\. On the graph, the line drops to 0%\.$/);
    // SOURCE: what IN shows, and the one source with no SIDE.
    assert.match(card('src').line, /IN shows the one you pick\. PINK NOISE · MONO is the same in L and R, so it has no SIDE\.$/);
  });
});

describe('10. the opening card, abbreviations, done lines', () => {
  const PARTS_RE = /[▸▶ⓘ■]|\b(IN|OUT|WIDTH|PAN|BASS|MONO CHECK|SOURCE|PINK|SINE|MID|SIDE|L|R|M\/S|GUIDE ME|LAB NOTES|DESIGNED RESPONSE|CORRELATION)\b/;
  it('RATCHET: the opening card calms: learn ≤ 90 characters, no control or screen-part names, two sentences', () => {
    const { learn, next } = walk.walkIntro!;
    assert.ok(learn.length <= 90, `${learn.length}`);
    assert.doesNotMatch(`${learn} ${next}`, PARTS_RE);
    assert.doesNotMatch(`${learn} ${next}`, /\byour\b/i);
    assert.match(next, /^You’ll set the width yourself/);
    // Rulebook 2: one plain line on what they will learn, one inviting line.
    assert.equal(`${learn} ${next}`.split(/(?<=[.!?])\s+/).filter((x) => x.trim()).length, 2, `learn is ${learn.split(/(?<=[.!?])\s+/).length} sentences: "${learn}"`);
  });
  const map = walk.abbreviations ?? {};
  const TOKEN: Record<string, RegExp> = { 'M/S': /\bM\/S\b/, L: /\bL\b/, R: /\bR\b/, Hz: /\bHz\b/ };
  const explained = (t: string, abbr: string) => t.includes(`(${map[abbr]})`) || t.includes(`= ${map[abbr]}`) || t.includes(`${abbr} (${map[abbr]})`);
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
  it('the map: M/S (MID/SIDE), L (left), R (right), Hz (hertz)', () => {
    assert.deepEqual(map, { 'M/S': 'MID/SIDE', L: 'left', R: 'right', Hz: 'hertz' });
  });
  it('RATCHET: the first card that uses each short form writes it out; a line that can show any time always does', () => {
    for (const abbr of Object.keys(map)) {
      const first = inOrder().find((t) => TOKEN[abbr].test(t.text));
      assert.ok(first, `${abbr} is never used`);
      assert.ok(explained(first.text, abbr), `${abbr} first appears on ${first.id} without (${map[abbr]})`);
    }
    // M/S, L and R first appear on THE DISPLAY card; Hz on HOW TO READ IT.
    for (const abbr of ['M/S', 'L', 'R']) assert.equal(inOrder().find((t) => TOKEN[abbr].test(t.text))!.id, 'tour.display', abbr);
    assert.equal(inOrder().find((t) => TOKEN.Hz.test(t.text))!.id, 'tour.scale');
    for (const t of anyTime()) for (const abbr of Object.keys(map)) if (TOKEN[abbr].test(t.text)) assert.ok(explained(t.text, abbr), `${t.id}: ${abbr} not written out`);
  });
  it('RATCHET: every ALL-CAPS short word (2–5 letters) is a plain word or an on-screen label, or it is in the map', () => {
    // The NO SIDE words are printed on the graph (stereoScope.ts stereoNoSideNote): NO, SIDE, IS, AT, THIS, THE, SAME, ADDED, INTO, ONE.
    const KNOWN = new Set(['IN', 'OUT', 'WIDTH', 'PAN', 'BASS', 'MONO', 'CHECK', 'OFF', 'ON', 'SIDE', 'MID', 'PINK', 'NOISE', 'SINE', 'SAME', 'AND', 'NO', 'GUIDE', 'ME', 'STEP', 'BY', 'SOURCE', 'LOCKED', 'STEREO', 'IS', 'AT', 'THIS', 'THE', 'ADDED', 'INTO', 'ONE']);
    const unknown = new Set<string>();
    for (const t of [...inOrder(), ...anyTime()]) for (const m of t.text.matchAll(/\b[A-Z]{2,5}\b/g)) if (!KNOWN.has(m[0]) && !(m[0] in map)) unknown.add(m[0]);
    assert.deepEqual([...unknown], []);
    // …and each of those NO SIDE words is one the display prints
    const printed = ['NO SIDE: WIDTH IS AT 0%', 'NO SIDE: MONO CHECK ADDED L AND R INTO ONE', 'NO SIDE: THIS SOURCE IS THE SAME IN L AND R'].join(' ');
    for (const w of ['IS', 'AT', 'THIS', 'THE', 'ADDED', 'INTO', 'ONE']) assert.match(printed, new RegExp(`\\b${w}\\b`), w);
  });
  it('RATCHET: every step says what the student did: ≤ 60 characters, "You …", the exact labels', () => {
    for (const s of walk.steps) {
      assert.ok(s.doneLine && s.doneLine.length <= SG.DONE_LINE_MAX, `${s.id}: ${s.doneLine?.length}`);
      assert.match(s.doneLine!, /^You /, s.id);
    }
    assert.equal(step('stereo.bassmono').doneLine, 'You picked PINK NOISE · STEREO and BASS 120 Hz.');
    assert.equal(step('stereo.monosource').doneLine, 'You picked PINK NOISE · MONO and moved WIDTH.');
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
  it('every step NOTICE names what is heard, true by stereoScope.ts (MONO CHECK: L = R = MID; PAN L: R × 0, L × √2)', () => {
    for (const s of walk.steps) assert.match(s.notice, /\b(heard|hear|sounds?|speakers?|vanishes|quieter|louder|mono|hiss)\b/i, s.id);
    assert.match(step('stereo.mono').notice, /both speakers play the same sound, heard in the middle/);
    assert.match(step('stereo.widen').notice, /the sound is wider and louder/);
    assert.match(step('stereo.fold').notice, /the sound is quieter and mono/);
    assert.match(step('stereo.pan').notice, /only the left speaker plays, 3 dB \(decibels\) louder/);
    assert.match(step('stereo.monosource').notice, /both speakers play the same noise/);
    assert.match(step('stereo.bassmono').notice, /the deep sounds turn mono/);
    assert.match(tour('width'), /More SIDE sounds wider/);
    assert.match(tour('bass'), /so they turn mono/);
  });
  it('the tour line that still shows a picture with no sound is the known HOLD (L AND R), no more', () => {
    // HOLD (sweep 2026-12-06): "the hiss sounds wide" is false at WIDTH 0% or MONO CHECK ON, which this card allows,
    // and the line is at 195 of 200 characters.
    assert.doesNotMatch(tour('lr').replace('a steady hiss', ''), /\b(heard|hear|sounds? wide|speakers?)\b/i, 'lr: fixed? then drop it from this HOLD list');
  });
});
