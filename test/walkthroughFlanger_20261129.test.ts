/**
 * Guided walkthrough: the FLANGER lab's EXPLORE walk
 * (src/screens/lab/walks/flangerWalk.ts), rebuilt 2026-12-04 to the standard the
 * owner signed off for the Compression lab that day, as the Gate, Limiter and
 * Chorus labs were (builder guide START HERE rows 2 to 9), and pinned to
 * docs/walkthrough/CALLOUT_RULEBOOK.md. The Chorus test
 * (test/walkthroughChorus_20261129.test.ts) is the model: the same sections,
 * the same numbering. Round 2 (2026-12-04 evening): 20 Tour cards (the
 * SCALES and COMB MOVES cards, IN LEVEL before the dips, −70% HOLLOW after
 * MIX), step 3 small then large, step 5 70% then 40% on PINK NOISE, step 6
 * RATE only.
 *
 * What is special to this lab:
 *   • the display is the lab's own (fxAnim FlangerFlow): two frequency graphs,
 *     IN and OUT, on a STRAIGHT 0 to 4000 Hz scale (evenly spaced dips look
 *     evenly spaced), the dotted IN LEVEL line on OUT, and under them the COPY
 *     DELAY graph (the copy's delay over the last 10 s) with the delay's range
 *     and DIPS EVERY (or DIPS NONE) beside it;
 *   • ONE model (flangerScope.ts) is the engine's law (Effects.hpp ModEffect,
 *     flanger: τ = CENTER + DEPTH·0.85·CENTER·sin(2π·RATE·t), clamped 0.05 to
 *     50 ms; wet = x(t − τ) + FDBK·wet(t − τ); OUT = (1 − MIX)·x + MIX·wet);
 *   • the SWEEP key holds RATE and DEPTH (paramControls → sweep; the SWEEP
 *     readout shows RATE); FDBK has a negative chip (−70% HOLLOW, a real minus);
 *   • CENTER is the page's only slider and holds the lane from the start; it
 *     snaps to two significant figures, and 1.9 to 2.1 ms rest on 2.0 ms;
 *   • every NOTICE reads the drawing and the numbers beside the graph, which
 *     come from the settings alone, so steps 2 to 6 complete with the sound
 *     off; only step 1, whose DO says to press play, needs ▶;
 *   • section 10 re-runs the truth sheet: every number the words quote.
 */
// wording updated 2026-12-24, text audit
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

const { FLANGER_WALK, FLANGER_NEEDS } = await import('../src/screens/lab/walks/flangerWalk.ts');
const { fxWalkFor } = await import('../src/screens/lab/fxWalks.ts');
const { LAB_LESSONS } = await import('../src/features/lab/guidedLessons/content.ts');
const C = await import('../src/screens/lab/flangerScope.ts');
const E = await import('../src/features/lab/walkthrough/evaluate.ts');
const F = await import('../src/features/lab/walkthrough/flow.ts');
const T = await import('../src/features/lab/walkthrough/types.ts');
const RQ = await import('../src/features/lab/walkthrough/requires.ts');
const TT = await import('../src/features/lab/walkthrough/tapTargets.ts');
const TO = await import('../src/features/lab/walkthrough/touch.ts');
const SG = await import('../src/features/lab/walkthrough/segue.ts');
const ST = await import('../src/features/lab/screenGuide/types.ts');
const LS = await import('../src/screens/lab/rack/laneStep.ts');
const { snap2sig, fmt2sig } = await import('../src/features/lab/sliderMaps.ts');
const { FLANGER_SCREEN_GUIDES } = await import('../src/screens/lab/flangerScreenGuides.ts');

const walk = FLANGER_WALK!;
type Walk = NonNullable<typeof FLANGER_WALK>;
type Step = Walk['steps'][number];
type Rule = NonNullable<Step['done']>;
type State = Record<string, number | string | boolean>;
type View = Parameters<typeof RQ.viewRestore>[0];
const lower = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
const asList = <X,>(a: X | X[] | undefined): X[] => (a == null ? [] : Array.isArray(a) ? a : [a]);
const step = (id: string) => walk.steps.find((s) => s.id === id)!;
const tour = (id: string) => walk.tour.find((c) => c.id === id)!;

const CONFIGS = code('src/screens/lab/fxLabConfigs.tsx');
const FL = CONFIGS.slice(CONFIGS.indexOf('const flangerConfig: FxLabConfig = {'), CONFIGS.indexOf('export const FlangerLabScreen'));
const SCREEN = code('src/screens/lab/FxLabScreen.tsx');
const ANIM = code('src/screens/lab/fxAnim.tsx');
const FLOW = ANIM.slice(ANIM.indexOf('function FlangerFlow('), ANIM.indexOf('function phaserDipsPath('));
const COMB = ANIM.slice(ANIM.indexOf('function flangerCombPath('), ANIM.indexOf('function FlangerFlow('));
const CONTENT = code('src/features/lab/guidedLessons/content.ts');
const FLANGER_LESSON = CONTENT.slice(CONTENT.indexOf('  flanger: {'), CONTENT.indexOf('  phaser: {'));
/** The spots the flanger drawing registers by name (fxAnim FlangerFlow). */
const FLANGER_SPOTS = [...FLOW.matchAll(/useGuideRegion\('(flanger\.[a-z]+)', [a-z]+Ref\)/g)].map((m) => m[1]);

/** The page's controls by walk name (FxLabScreen fxWalkName: short ?? label). */
const PARAMS = [...FL.matchAll(/label: '([^']+)'(?:, short: '([^']+)')?, paramId: P\.(\w+)/g)].map((m) => ({ name: lower(m[2] ?? m[1]), id: m[3] }));
const GROUPS = [...FL.matchAll(/id: '([a-z]+)', label: '[A-Z]+', paramIds: \[([^\]]+)\]/g)].map((m) => ({ id: m[1], members: m[2] }));
const BEZEL = [...FL.matchAll(/\{ k: '([A-Z]+)', paramId: P\.\w+/g)].map((m) => lower(m[1]));
const grouped = (p: { id: string }) => GROUPS.some((g) => g.members.includes(`P.${p.id}`));
/** What each control can reach, read from the source and pinned here. */
const REACH: Record<string, { min: number; max: number } | number[]> = {
  center: { min: 0.5, max: 5 },
  rate: [0.1, 0.2, 1, 5],
  depth: [0.3, 0.5, 0.9],
  fdbk: [0, 0.4, 0.7, -0.7],
  mix: [0.5, 1],
};
/** The values the page opens with. */
const START: State = { center: 2, rate: 0.2, depth: 0.5, fdbk: 0.4, mix: 0.5, source: 'pink', playing: false, tempo: 0 };
/** The CENTER fader: log 0.50 … 5.0 ms, two significant figures, and 1.9 … 2.1 rest on 2.0 (fxLabConfigs flangerConfig). */
const centerSnap = (v: number) => {
  const r = snap2sig(v);
  return Math.abs(r - 2) < 0.15 ? 2 : r;
};
const centerAt = (pos: number) => centerSnap(0.5 * Math.pow(10, Math.max(0, Math.min(1, pos))));
const posOf = (v: number) => Math.log10(v / 0.5);
/** Every value the CENTER slider can land on. */
const CENTER_GRID = [...new Set([...Array(4001).keys()].map((i) => centerAt(i / 4000)))].sort((a, b) => a - b);
const STEP_IDS = ['flanger.play', 'flanger.spacing', 'flanger.depth', 'flanger.wet', 'flanger.feedback', 'flanger.rate'];
const TOUR_IDS = ['display', 'scales', 'copy', 'inlevel', 'dips', 'comb', 'graph', 'range', 'dipsevery', 'moves', 'stereo', 'readouts', 'center', 'sweep', 'depth', 'fdbk', 'mix', 'hollow', 'src', 'play'];
/** The Tour cards that read the dips (they need MIX 50% EVEN and FDBK off −70% HOLLOW). */
const DIPS_CARDS = ['dips', 'comb', 'dipsevery', 'moves', 'stereo'];
/** The Tour cards that read IN against 0 dB (PINK NOISE's flat line). */
const PINK_CARDS = ['scales', 'inlevel'];
const CENTERS = [0.5, 2, 5];
const DEPTHS = [0.3, 0.5, 0.9];
const FDBKS = [0, 0.4, 0.7, -0.7];
const MIXES = [0.5, 1];
/** "a and b ms", as the steps write a range: the drawing's own two numbers. */
const between = (ctr: number, d: number) => C.flangerRangeText(ctr, d).replace(' to ', ' and ');
/** The level, dB against IN LEVEL, the OUT line reaches at f for a copy τ late (white: the WHITE NOISE tilt FlangerFlow adds). */
const outDb = (f: number, tau: number, mix: number, fb: number, white = false) =>
  20 * Math.log10(Math.max(C.flangerMag(f, tau, mix, fb), 1e-5)) + (white ? 10 * Math.log10(Math.max(20, f) / 1000) : 0);
/** The lowest dip OUT draws over a whole swing at these settings (dips at (k + 0.5) / τ, inside 0 … 4000 Hz). */
const deepestDip = (ctr: number, d: number, mix: number, fb: number, white: boolean) => {
  let lo = Infinity;
  const [a, b] = C.flangerDelayRangeMs(ctr, d);
  for (let i = 0; i <= 200; i++) {
    const tau = a + ((b - a) * i) / 200;
    for (let k = 0; (k + 0.5) * (1000 / tau) <= C.FLANGER_F_MAX; k++) lo = Math.min(lo, outDb((k + 0.5) * (1000 / tau), tau, mix, fb, white));
  }
  return lo;
};
/** The share of one comb period within 3 dB of the top (MIX 50% EVEN): a narrower top has less. */
const topWidth = (fb: number) => {
  const t = Math.max(...C.flangerExtremesDb(0.5, fb));
  let n = 0;
  for (let i = 0; i < 2000; i++) if (20 * Math.log10(Math.max(C.flangerMag((500 * i) / 2000, 2, 0.5, fb), 1e-5)) > t - 3) n++;
  return n / 2000;
};
/** The lowest level of OUT against IN LEVEL at this MIX and FDBK (dB). */
const dipDb = (mix: number, fb: number) => Math.min(...C.flangerExtremesDb(mix, fb));

describe('0. the page, read from the source', () => {
  it('the Flanger controls by name, the SWEEP group, its chips, opening values, readouts and sources', () => {
    assert.deepEqual(PARAMS.map((p) => p.name), ['center', 'rate', 'depth', 'fdbk', 'mix']);
    assert.deepEqual(GROUPS.map((g) => g.id), ['sweep']);
    assert.equal(GROUPS[0].members.replace(/\s/g, ''), 'P.rateHz,P.depth');
    assert.deepEqual(BEZEL, ['center', 'sweep', 'fdbk'], 'the SWEEP readout shows RATE');
    // CENTER: the teaching slider, 0.50 … 5.0 ms, opening at 2.0; 1.9 … 2.1 rest on 2.0 (2026-12-04).
    assert.match(FL, /label: 'CENTER DELAY', short: 'CENTER', paramId: P\.centerMs, lessonKey: 'manual',[\s\S]*?initial: 2,\s*fader: \{\s*min: 0\.5, max: 5, log: true,\s*snap: \(v\) => \{\s*const r = snap2sig\(v\);\s*return Math\.abs\(r - 2\) < 0\.15 \? 2 : r;\s*\},\s*format: \(v\) => `\$\{fmt2sig\(v\)\} ms`,\s*\},/);
    assert.deepEqual([1.9, 1.95, 2, 2.05, 2.1].map(centerSnap), [2, 2, 2, 2, 2]);
    assert.deepEqual([0.5, 1.8, 2.2, 5].map(centerSnap), [0.5, 1.8, 2.2, 5]);
    assert.match(FL, /label: 'RATE', paramId: P\.rateHz, lessonKey: 'rate',\s*choices: \[\s*\{ label: '0\.1 Hz', value: 0\.1 \},\s*\{ label: '0\.2 Hz JET', value: 0\.2 \},\s*\{ label: '1 Hz', value: 1 \},\s*\{ label: '5 Hz WARBLE', value: 5 \},\s*\],\s*initial: 0\.2,/);
    assert.match(FL, /label: 'DEPTH', paramId: P\.depth, lessonKey: 'depth',\s*choices: \[\s*\{ label: '30%', value: 0\.3 \},\s*\{ label: '50%', value: 0\.5 \},\s*\{ label: '90%', value: 0\.9 \},\s*\],\s*initial: 0\.5,/);
    assert.match(FL, /label: 'FEEDBACK', short: 'FDBK', paramId: P\.modFeedback, lessonKey: 'feedback',\s*choices: \[\s*\{ label: '0%', value: 0 \},\s*\{ label: '40%', value: 0\.4 \},\s*\{ label: '70% METALLIC', value: 0\.7 \},\s*\{ label: '−70% HOLLOW', value: -0\.7 \},\s*\],\s*initial: 0\.4,/);
    assert.match(FL, /label: 'MIX', paramId: P\.modMix, lessonKey: 'mix',\s*choices: \[\s*\{ label: '50% EVEN', value: 0\.5,[^}]*\},\s*\{ label: '100%', value: 1\.0,[^}]*\},\s*\],\s*initial: 0\.5,/);
    assert.match(FL, /bezel: \[\s*\{ k: 'CENTER', paramId: P\.centerMs,[^}]*\},\s*\{ k: 'SWEEP', paramId: P\.rateHz,[^}]*\},\s*\{ k: 'FDBK', paramId: P\.modFeedback,[^}]*\},\s*\],/);
    assert.match(FL, /sources: \[SRC_PINK, SRC_WHITE\]/);
    assert.match(CONFIGS, /const SRC_PINK = \{ label: 'PINK NOISE'/);
    assert.match(CONFIGS, /const SRC_WHITE = \{ label: 'WHITE NOISE'/);
    // The engine's flanger mode, nothing else fixed: FDBK is a control here.
    assert.match(FL, /fixed: \[\{ paramId: P\.modMode, value: 1 \}\],/);
  });
  it('the display: the lab’s own drawing (FlangerFlow), on the M glass like the Chorus and the dynamics labs', () => {
    assert.match(FL, /anim: \(v, src\) => \(\{\s*kind: 'mod',\s*flavor: 'flanger',\s*rateHz: v\[P\.rateHz\],\s*depth: v\[P\.depth\],\s*centerMs: v\[P\.centerMs\],\s*mix: v\[P\.modMix\],\s*feedback: v\[P\.modFeedback\],\s*spectrum: src\?\.gen\.mode === GEN_MODES\.white \? 'white' : 'pink',/);
    assert.match(SCREEN, /\.\.\.\(config\.labId === 'flanger' \? \{ size: 'M' as const \} : \{\}\),/);
    assert.match(ANIM, /if \(model\.flavor === 'flanger'\) \{\s*return \(\s*<FlangerFlow\s*w=\{w\}\s*active=\{active\}\s*label=\{label\}\s*rateHz=\{model\.rateHz\}\s*depth=\{model\.depth\}\s*center=\{model\.centerMs\}\s*mix=\{model\.mix\}\s*feedback=\{model\.feedback\}\s*white=\{model\.spectrum === 'white'\}\s*\/>/);
    assert.doesNotMatch(ANIM, /<SpectrumFlow[^>]*mode="flanger"/, 'SpectrumFlow draws neither the Flanger nor the Phaser now (each has its own flow)');
    assert.doesNotMatch(FLOW, /\bh=\{h\}/, 'FlangerFlow lays itself out from the glass');
    assert.doesNotMatch(FL, /pollGr/, 'nothing measured on this page');
  });
  it('the page’s own lines that changed with the display (soundOffLine, the caption, the CHECK YOURSELF hints)', () => {
    assert.match(FL, /soundOffLine: 'Sound off\? OUT shows the dips you would hear: drag the CENTER slider and watch them spread apart or move closer together\.',/);
    assert.match(FL, /exploreCaption:\s*'Display: two frequency graphs\. IN is the noise going in; OUT is the noise coming out\. The dotted line on OUT is IN LEVEL, ' \+\s*'for comparison\. Each dip is a frequency the late copy cancels\. The dips are evenly spaced, and they squeeze together and ' \+\s*'stretch apart as the copy’s delay swings: that movement makes the jet sound, a whoosh like a passing jet plane\. The COPY DELAY graph shows the delay over the last 10 seconds\.',/);
    assert.match(FL, /2: 'FDBK feeds the copy back in, which adds energy rather than taking it away\. Compare OUT with the dotted IN LEVEL line\.',/);
    assert.match(FL, /wrongHint: 'Step FDBK from 0% to 70% METALLIC and watch the peaks between the notches on OUT rise above the dotted IN LEVEL line\.',/);
    assert.doesNotMatch(FL, /dotted input line/);
    // "the last 10 seconds" is the graph's span.
    assert.equal(C.FLANGER_GRAPH_SPAN_MS / 1000, 10);
  });
  it('the walk is registered for the Flanger lab', () => {
    assert.equal(fxWalkFor('flanger'), walk);
    assert.equal(walk.id, 'flanger.explore');
    assert.equal(walk.title, 'FLANGER LAB');
    assert.equal(walk.version, 2);
    assert.equal(walk.intro, FLANGER_SCREEN_GUIDES.explore.intro, 'the ⓘ guide keeps its own words');
  });
});

/** Every anchor this page has. */
function validAnchors(): Set<string> {
  const s = new Set<string>(['display', 'readouts', 'dock', 'lane', 'tray', 'play']);
  for (const p of PARAMS) if (!grouped(p)) s.add(`key:${p.name}`);
  for (const g of GROUPS) s.add(`key:${g.id}`);
  // Only CENTER has a slider: its lane.
  s.add('lane:center');
  s.add('key:src');
  for (const b of BEZEL) s.add(`bezel:${b}`);
  for (const g of FLANGER_SPOTS) s.add(g);
  return s;
}
/** …plus what a tap target may name: each options key's chips (the SWEEP tray's RATE and DEPTH rows), the source chips, GUIDE ME, the ⓘ. */
function tapAnchors(): Set<string> {
  const s = validAnchors();
  for (const p of PARAMS.filter((x) => x.name !== 'center')) s.add(`chip:${p.name}`);
  s.add('chip:src');
  s.add('guideMe');
  s.add('info');
  return s;
}

describe('1. content', () => {
  const valid = validAnchors();
  it('the Try steps are content.ts’s Flanger steps, word for word, each with a unique id', () => {
    const src = LAB_LESSONS.flanger.steps ?? [];
    assert.equal(src.length, 6);
    assert.equal(walk.steps.length, 6, 'stepsWith: one wiring entry per content step');
    walk.steps.forEach((s: Step, i: number) => {
      assert.equal(s.do, src[i].walkDo ?? src[i].do);
      assert.equal(s.notice, src[i].notice);
      assert.equal(s.why, src[i].why);
    });
    assert.deepEqual(walk.steps.map((s: Step) => s.id), STEP_IDS);
  });
  it('every control the opening cards promise has a step: CENTER, DEPTH, RATE, FDBK, MIX and the SOURCE', () => {
    const task = (id: string) => {
      const keep = new Set((step(id).keep ?? []).map((k) => JSON.stringify(k.rule)));
      return E.ruleLeaves(step(id).done as Rule).filter((r: Rule) => !keep.has(JSON.stringify(r))).flatMap((r: Rule) => E.ruleParams(r));
    };
    assert.ok(task('flanger.play').includes('source'));
    assert.ok(task('flanger.spacing').includes('center'));
    assert.ok(task('flanger.depth').includes('center') && task('flanger.depth').includes('depth'));
    assert.ok(task('flanger.wet').includes('fdbk') && task('flanger.wet').includes('mix'));
    assert.ok(task('flanger.feedback').includes('fdbk') && !task('flanger.feedback').includes('source'), 'PINK NOISE is a keep on step 5, not its task');
    assert.deepEqual(task('flanger.rate'), ['rate', 'rate'], 'step 6 asks for RATE only; FDBK and MIX are keeps');
  });
  it('every anchor, hide and introduce names a real key, readout or spot on this page', () => {
    for (const s of walk.steps) for (const a of [...asList(s.anchor), ...asList(s.noticeAnchor)]) assert.ok(valid.has(a), `${s.id}: ${a}`);
    for (const c of walk.tour) for (const a of [...asList(c.anchor), ...(c.introduces ?? []), ...(c.hide ?? [])]) assert.ok(valid.has(a), `${c.id}: ${a}`);
    for (const a of walk.introduces) assert.ok(valid.has(a), a);
    assert.ok(!valid.has('key:rate') && !valid.has('key:depth') && !valid.has('lane:fdbk'), 'RATE and DEPTH live in the SWEEP tray; no lane for a choice key');
  });
  it('every DO step has a done rule; every value equals a real chip value exactly, or sits in the slider’s range', () => {
    for (const s of walk.steps) {
      assert.ok(s.done, `${s.id}: a DO with no done rule`);
      for (const r of E.ruleLeaves(s.done as Rule)) {
        if ('state' in r) {
          assert.ok(['playing', 'source'].includes(r.state), `${s.id}: ${r.state}`);
          if (r.state === 'source') assert.equal(String(r.eq), 'pink', `${s.id}: source ${r.eq}`);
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
            assert.ok(v >= reach.min && v <= reach.max, `${s.id}: ${r.param} ${v} outside ${reach.min}–${reach.max}`);
          }
        }
      }
    }
  });
  it('CENTER: each target accepts exactly the slider values the words name (2.0 ms; 0.50 and 5.0 ms, the slider’s ends)', () => {
    const accepts = (r: Rule) => CENTER_GRID.filter((v) => E.leafHolds(r, { center: v }));
    const leaves = (id: string) => E.ruleLeaves(step(id).done as Rule).filter((r: Rule) => 'param' in r && r.param === 'center') as Rule[];
    assert.deepEqual(STEP_IDS.map((id) => leaves(id).map((l) => accepts(l))), [[[2]], [[0.5], [5]], [[2]], [], [], []]);
    // The slider's ends and its resting place, as the grid has them.
    assert.equal(CENTER_GRID[0], 0.5);
    assert.equal(CENTER_GRID[CENTER_GRID.length - 1], 5);
    assert.ok(CENTER_GRID.includes(2) && !CENTER_GRID.includes(1.9) && !CENTER_GRID.includes(2.1), 'the slider rests on 2.0 for 1.9 … 2.1');
    assert.ok(CENTER_GRID.includes(1.8) && CENTER_GRID.includes(2.2));
    // The caption the slider prints at each target (fmt2sig): the words' 0.50, 2.0 and 5.0 ms.
    assert.deepEqual([0.5, 2, 5].map((v) => `${fmt2sig(v)} ms`), ['0.50 ms', '2.0 ms', '5.0 ms']);
    // Step 2's "its lowest setting, 0.50 ms" and "its highest, 5.0 ms" are the slider's two ends.
    assert.match(step('flanger.spacing').do, /to its lowest setting, 0\.50 ms\. .* to its highest, 5\.0 ms\.$/);
  });
  it('CENTER’s − / + reach 2.0 ms exactly from either end and from close by (the lane formats its argument, laneStep walks the readout)', () => {
    assert.match(SCREEN, /format: \(pos\) => s\.format\(faderVal\(s, pos\)\),/);
    assert.match(SCREEN, /return s\.snap \? s\.snap\(v\) : v;/);
    const fmt = (pos: number) => `${fmt2sig(centerAt(pos))} ms`;
    for (const [start, dir] of [[5, -1], [0.5, 1], [1.8, 1], [2.2, -1], [3, -1], [1, 1]] as const) {
      let p = posOf(start);
      const stops: number[] = [];
      for (let i = 0; i < 200; i++) {
        p = posOf(centerAt(LS.laneStepValue(p, dir, fmt)));
        stops.push(centerAt(p));
        if (dir < 0 ? p <= 0 : p >= 1) break;
      }
      assert.ok(stops.includes(2), `from ${start} ms: no stop on 2.0: ${stops.join(' ')}`);
    }
  });
  it('no step waits on NEXT on a phone: every NOTICE is on the display (no needsSound)', () => {
    assert.deepEqual(walk.steps.filter((s) => s.needsSound).map((s) => s.id), []);
    assert.deepEqual((LAB_LESSONS.flanger.steps ?? []).filter((s: { needsSound?: boolean }) => s.needsSound).length, 0);
  });
});

/** Everything the walk can put on a card. */
const allTexts = (): { id: string; text: string }[] => [
  { id: 'walkIntro', text: `${walk.walkIntro!.learn} ${walk.walkIntro!.next}` },
  ...walk.tour.flatMap((c) => [
    { id: `tour.${c.id}`, text: c.line },
    ...(c.requires ?? []).map((r) => ({ id: `tour.${c.id}.restore`, text: r.restore })),
    ...(c.nextRequires ?? []).map((r) => ({ id: `tour.${c.id}.next`, text: r.restore })),
  ]),
  ...walk.steps.flatMap((s) => [
    { id: `${s.id}.do`, text: s.do },
    { id: `${s.id}.notice`, text: s.notice },
    { id: `${s.id}.why`, text: s.why },
    { id: `${s.id}.doneLine`, text: s.doneLine ?? '' },
    ...(s.keep ?? []).map((k, i) => ({ id: `${s.id}.keep${i}`, text: k.hint })),
    ...(s.requires ?? []).map((r, i) => ({ id: `${s.id}.restore${i}`, text: r.restore })),
  ]),
  { id: 'freePlay', text: walk.freePlay },
  { id: 'endNext', text: walk.endNext ?? '' },
];

describe('2. budgets and wording', () => {
  it('DO / NOTICE / WHY and every Tour line fit the budgets; the end card too', () => {
    for (const s of walk.steps) {
      assert.ok(s.do.length <= T.WALK_BUDGET.do, `${s.id} DO ${s.do.length}`);
      assert.ok(s.notice.length <= T.WALK_BUDGET.notice, `${s.id} NOTICE ${s.notice.length}`);
      assert.ok(s.why.length <= T.WALK_BUDGET.why, `${s.id} WHY ${s.why.length}`);
    }
    for (const c of walk.tour) assert.ok(c.line.length <= T.WALK_BUDGET.tourLine, `${c.id} ${c.line.length}`);
    assert.ok(walk.freePlay.length <= T.WALK_BUDGET.tourLine);
    assert.deepEqual(T.WALK_BUDGET, { do: 200, notice: 200, why: 240, tourLine: 200 });
  });
  it('house copy: no "N of total", no "your" for what is not met, no "recommend", American spelling, no fix-it "if it does not"', () => {
    const CONDITIONAL = /\bif (it|they|that|this|the \w+) (does|do|is|are|reads?|shows?)( not|n[’']t)\b|\bif not\b|\botherwise\b|\bunless\b/i;
    for (const t of allTexts()) {
      assert.doesNotMatch(t.text, /\b\d+ of \d+\b/, t.id);
      assert.doesNotMatch(t.text, /\brecommend/i, t.id);
      assert.doesNotMatch(t.text, /\bcolour|\bgrey\b|\bbehaviour|\bcentre\b|\bmetre\b|\bcancell/i, t.id);
      assert.doesNotMatch(t.text, CONDITIONAL, `${t.id}: ${t.text}`);
    }
    for (const t of allTexts().filter((x) => !/\.(do|notice|why)$/.test(x.id))) assert.doesNotMatch(t.text, /\byour\b/i, t.id);
  });
  it('every minus sign is the page’s (U+2212), never a hyphen before a number', () => {
    for (const t of allTexts()) assert.doesNotMatch(t.text, /(^|[\s(])-\d/, `${t.id}: ${t.text}`);
  });
  it('rule 58: plain words, never slang for what the flanger does; no arrows; whole sentences', () => {
    for (const t of allTexts()) {
      assert.doesNotMatch(t.text, /\bburst\b/i, t.id);
      // WARBLE is a chip's own name (5 Hz WARBLE), so it is not on this list.
      assert.doesNotMatch(t.text, /\b(hit|hits|tail|duck|ducks|clamp|clamps|slam|squash|squashes|chop|chops|kill|kills|crush|crushes|smash|brickwall|pump|pumps|seasick)\b/i, `${t.id}: ${t.text}`);
      assert.doesNotMatch(t.text, /[▸▶→←↑↓]/, t.id);
      if (t.text) assert.match(t.text.trim(), /[.!?]$/, `${t.id}: not a whole sentence: ${t.text}`);
    }
  });
  it('rule 74 (owner 2026-12-06: "what that means to the AUDIO!"): every line that says what is shown also says what is heard', () => {
    for (const t of allTexts()) {
      if (!/shown/.test(t.text)) continue;
      assert.match(t.text, /heard|sounds?|lower in volume|louder|quieter/, `${t.id}: a picture with no sound: ${t.text}`);
    }
    assert.match(tour('src').line, /Noise has every frequency, so the whole comb is heard and shown\.$/);
    assert.match(tour('depth').line, /On 90% the COPY DELAY line swings farthest, and the sweep sounds biggest\.$/);
    assert.match(step('flanger.rate').notice, /At RATE 0\.2 Hz JET, one swing takes 5 seconds: you hear a long whoosh\.$/);
  });
  it('rule 56: no location words for a part the card lights ("on the right", "at the top of the graph", "below"); a level against the dotted line is not a location', () => {
    const WHERE = /\b(on the (left|right)|at the (top|bottom)|above|below|underneath)\b/i;
    // "above / under / below it", "… IN LEVEL" and "… the dotted IN LEVEL line" compare a LEVEL with IN LEVEL (louder, quieter).
    // (rule 73, owner 2026-12-06: "it" is now spelled out as "IN LEVEL", still a level, not a location)
    const LEVEL = /\b(above|under|below) (it|IN LEVEL|the dotted IN LEVEL line)\b/gi;
    const clean = (t: string) => t.replace(/the play button at the top/g, '').replace(LEVEL, '');
    for (const c of walk.tour) assert.doesNotMatch(clean(c.line), WHERE, c.id);
    for (const s of walk.steps) for (const t of [s.do, s.notice]) assert.doesNotMatch(clean(t), WHERE, s.id);
  });
  it('the walk’s own lines never point at a LAB NOTES part (it sits under the card), nor at the old drawing (amber trace, octave scale, dotted input line)', () => {
    for (const t of allTexts()) assert.doesNotMatch(t.text, /LAB NOTES|DESIGNED RESPONSE|caption/i, t.id);
    for (const t of allTexts()) assert.doesNotMatch(t.text, /amber|\btrace\b|octave|dotted input|input line|spectrum|analy[sz]er/i, t.id);
  });
  it('RATCHET (rule 41): the walk lights the drawing’s own named spots, never glass fractions', () => {
    assert.equal(walk.glass, undefined, 'no glass boxes: they drift on other screen sizes');
    assert.deepEqual(FLANGER_SPOTS, ['flanger.wave', 'flanger.in', 'flanger.out', 'flanger.graph', 'flanger.dips']);
    const all = [...walk.tour.flatMap((c) => [...asList(c.anchor), ...(c.hide ?? [])]), ...walk.steps.flatMap((s) => [...asList(s.anchor), ...asList(s.noticeAnchor)])];
    for (const a of all) assert.doesNotMatch(a, /^glass:/, a);
    for (const a of all.filter((x) => /^flanger\./.test(x))) assert.ok(FLANGER_SPOTS.includes(a), `${a} is not registered`);
    // Each spot is a View the drawing measures (a ref on a real box).
    for (const r of ['waveRef', 'inRef', 'outRef', 'graphRef', 'dipsRef']) assert.match(FLOW, new RegExp(`<View ref=\\{${r}\\} collapsable=\\{false\\}`), r);
  });
});

describe('3. tour: one card per thing on screen, in screen order', () => {
  const controlOf = (a: string) => (a === 'play' ? 'play' : a.replace(/^(key|lane|chip):/, ''));
  const LABEL: Record<string, RegExp> = { center: /CENTER/, sweep: /SWEEP/, fdbk: /FDBK/, mix: /MIX/, src: /SOURCE/, play: /play button/, display: /display/i };
  const word = (a: string) => LABEL[a === 'display' ? 'display' : controlOf(a.replace(/^bezel:/, ''))] ?? /$^/;
  it('every dock key, every readout and the display is introduced, each by a card that names it', () => {
    const need = ['display', 'play', 'lane:center', 'key:center', 'key:sweep', 'key:fdbk', 'key:mix', 'key:src', ...BEZEL.map((b) => `bezel:${b}`)];
    assert.deepEqual([...walk.introduces].sort(), [...need].sort());
    for (const a of walk.introduces) {
      const ok = walk.tour.some((c) => (c.introduces ?? []).includes(a) && word(a).test(c.line));
      assert.ok(ok, `${a}: no card names it`);
    }
  });
  it('screen order: the two frequency graphs, their scales and lines, the COPY DELAY graph and its numbers, the readouts, then one card per dock control in dock order, then play', () => {
    assert.deepEqual(walk.tour.map((c) => c.id), TOUR_IDS);
    const cards = walk.tour.filter((c) => (c.introduces ?? []).some((a) => /^(key:|lane:|play$)/.test(a)));
    assert.deepEqual(cards.map((c) => controlOf((c.introduces ?? [])[0])), ['center', 'sweep', 'fdbk', 'mix', 'src', 'play']);
    for (const c of walk.tour) {
      assert.ok(!asList(c.anchor).includes('dock'), c.id);
      const controls = [...new Set((c.introduces ?? []).filter((a) => /^(key:|lane:|chip:|play$)/.test(a)).map(controlOf))];
      assert.ok(controls.length <= 1, `${c.id} introduces ${controls.length} controls`);
    }
  });
  it('RATCHET: CENTER’s key and slider are ONE card that pulses the slider; no two cards in a row ask for the same action', () => {
    const ce = walk.tour.filter((c) => (c.introduces ?? []).some((a) => controlOf(a) === 'center'));
    assert.equal(ce.length, 1);
    assert.deepEqual([...(ce[0].introduces ?? [])].sort(), ['key:center', 'lane:center']);
    assert.deepEqual(ce[0].tapTargets, ['lane:center']);
    assert.doesNotMatch(ce[0].line, /Tap CENTER/, 'CENTER is already on the slider');
    assert.match(SCREEN, /initialParam: faderParam \? String\(faderParam\.paramId\) : '',/);
    const action = (c: (typeof walk.tour)[number]) => [...new Set((c.tapTargets ?? []).map(controlOf))].sort().join('|');
    for (let i = 1; i < walk.tour.length; i++) {
      const a = action(walk.tour[i - 1]);
      // SWEEP: RATE then SWEEP: DEPTH are two rows of ONE tray (rule 64: each row's fact its own card).
      // The DEPTH card re-pulses SWEEP only while the tray is closed ("tap SWEEP if they are closed"); see below.
      if (walk.tour[i - 1].id === 'sweep' && walk.tour[i].id === 'depth') continue;
      if (a) assert.notEqual(action(walk.tour[i]), a, `${walk.tour[i - 1].id} → ${walk.tour[i].id}`);
    }
  });
  it('the DEPTH card asks for nothing new while the SWEEP tray the card before it opened is still open', () => {
    assert.deepEqual(tour('depth').tapTargets, ['key:sweep']);
    assert.match(tour('depth').line, /\(tap SWEEP if they are closed\)/);
    const pulse = (tray: string | null) => TT.pulseTargets(['key:sweep'], { walk, rule: undefined, keep: [], state: { ...START }, used: new Set<string>(), tray }, () => true);
    assert.deepEqual(pulse('sweep'), [], 'the tray is open: no pulse');
    assert.deepEqual(pulse(null), ['key:sweep'], 'the tray is closed: SWEEP pulses');
    assert.deepEqual(pulse('fdbk'), ['key:sweep'], 'another key’s tray is open: SWEEP pulses');
  });
  it('the connection: each control card lights its readout (where it has one) and the part of the display it changes', () => {
    const lit = (id: string) => asList(tour(id).anchor) as string[];
    assert.ok(lit('center').includes('bezel:center') && lit('center').includes('flanger.graph'), 'CENTER → CENTER and the COPY DELAY graph');
    assert.ok(lit('sweep').includes('bezel:sweep') && lit('sweep').includes('flanger.graph'), 'SWEEP (RATE) → SWEEP and the graph');
    assert.ok(lit('depth').includes('key:sweep') && lit('depth').includes('flanger.graph'), 'DEPTH → the SWEEP key and the graph');
    assert.ok(lit('fdbk').includes('bezel:fdbk') && lit('fdbk').includes('flanger.out'), 'FDBK → FDBK and OUT');
    assert.ok(lit('hollow').includes('bezel:fdbk') && lit('hollow').includes('flanger.out'), '−70% HOLLOW → FDBK and OUT');
    assert.ok(lit('mix').includes('flanger.out'), 'MIX → OUT (it has no readout)');
    assert.ok(lit('src').includes('flanger.in'), 'SOURCE → IN');
    assert.ok(lit('play').includes('flanger.in') && lit('play').includes('flanger.out'), 'PLAY → IN and OUT');
    assert.ok(lit('moves').includes('flanger.out') && lit('moves').includes('flanger.graph'), 'THE COMB MOVES → OUT and the delay that moves it');
    for (const s of walk.steps) assert.ok(asList(s.anchor).some((a) => /^flanger\./.test(a)), `${s.id}: no part of the display`);
  });
  it('RATCHET (rule 65): every control or part a line names is lit with it', () => {
    const NAMED: [RegExp, string[]][] = [
      [/\bCOPY DELAY\b/, ['flanger.graph']],
      [/\bblue numbers\b/, ['flanger.graph']],
      [/\bNOW\b/, ['flanger.graph']],
      [/\bDIPS EVERY\b|\bDIPS reads\b/, ['flanger.dips']],
      [/\bbold line\b/, ['flanger.out', 'flanger.wave']],
      [/\bdotted\b|\bIN LEVEL\b/, ['flanger.out', 'flanger.wave']],
      [/\bon OUT\b|\bOn OUT\b|\bbottom of the graph\b|\breach the bottom\b/, ['flanger.out', 'flanger.wave']],
      [/\bon IN\b|\bOn IN\b/, ['flanger.in', 'flanger.wave']],
    ];
    const bad: string[] = [];
    const check = (id: string, text: string, lit: string[]) => {
      for (const [re, any] of NAMED) if (re.test(text) && !any.some((a) => lit.includes(a))) bad.push(`${id}: names ${re} but lights ${lit.join(', ')}`);
    };
    for (const c of walk.tour.filter((x) => x.id !== 'readouts')) check(`tour.${c.id}`, c.line, asList(c.anchor) as string[]);
    for (const s of walk.steps) check(`${s.id}.notice`, s.notice, asList(s.noticeAnchor ?? s.anchor) as string[]);
    assert.deepEqual(bad, []);
    // The IN LEVEL card names the 0 dB mark on IN: IN is lit with OUT.
    assert.deepEqual(tour('inlevel').anchor, ['flanger.out', 'flanger.in']);
  });
  it('a NOTICE lights only the drawing, and a setting readout where it names one (nothing here is measured)', () => {
    for (const s of walk.steps) {
      const n = asList(s.noticeAnchor ?? s.anchor) as string[];
      assert.ok(n.some((a) => /^flanger\./.test(a)), `${s.id}: no part of the drawing`);
      assert.ok(n.every((a) => /^flanger\.(wave|in|out|graph|dips)$|^bezel:(center|sweep|fdbk)$/.test(a)), `${s.id}: ${n.join(', ')}`);
    }
  });
  it('touch lights: RATE and DEPTH light the SWEEP key; play and the source their own; every control lights the display', () => {
    assert.equal(TO.paramControl(walk, 'rate'), 'sweep');
    assert.equal(TO.paramControl(walk, 'depth'), 'sweep');
    assert.equal(TO.paramControl(walk, 'source'), 'src');
    assert.equal(TO.paramControl(walk, 'playing'), 'play');
    for (const c of ['lane:center', 'key:center', 'key:sweep', 'key:fdbk', 'key:mix', 'key:src', 'play']) {
      assert.ok(TO.watchSpots(walk, c).some((a: string) => /^flanger\./.test(a)), `${c}: no watch spot on the display`);
    }
    assert.deepEqual(TO.watchSpots(walk, 'key:sweep'), ['bezel:sweep', 'flanger.graph']);
  });
});

describe('3b. one thing at a time (rule 40), each new thing explained the first time it is seen (rule 62)', () => {
  const at = (id: string) => walk.tour.findIndex((c) => c.id === id);
  it('the frequency-graph cards light only the two graphs and hide the COPY DELAY graph, until the graph’s own card', () => {
    for (const id of ['display', 'scales']) assert.equal(tour(id).anchor, 'flanger.wave', id);
    for (const id of ['copy', 'dips', 'comb']) assert.equal(tour(id).anchor, 'flanger.out', id);
    for (const id of ['display', 'scales', 'copy', 'inlevel', 'dips', 'comb']) assert.deepEqual(tour(id).hide, ['flanger.graph'], id);
    assert.equal(tour('graph').anchor, 'flanger.graph');
    assert.equal(at('graph'), 6);
    for (const c of walk.tour.slice(6)) assert.equal(c.hide, undefined, `${c.id}: hides nothing`);
  });
  it('rule 55: the reference point before the change: the graphs, then their scales, then the copy, then IN LEVEL, then the dips read against it; the delay, its range, the spacing, then the movement', () => {
    for (const [a, b] of [['display', 'scales'], ['scales', 'copy'], ['copy', 'inlevel'], ['inlevel', 'dips'], ['dips', 'comb'], ['graph', 'range'], ['range', 'dipsevery'], ['dipsevery', 'moves']]) assert.ok(at(a) < at(b), `${a} before ${b}`);
    assert.equal(tour('display').line, 'On the display, noise (a steady hiss) goes IN, through the FLANGER, and OUT. IN and OUT are each a frequency graph: low (deep) frequencies at the left, high (bright) ones at the right.');
    assert.match(tour('graph').line, /how late the copy is, in ms, over the last 10 seconds\. Higher means later\./);
    // The dips card reads the bold line against IN LEVEL: the dotted line is named first.
    assert.ok(walk.tour.slice(0, at('dips')).some((c) => /\bIN LEVEL\b/.test(c.line)));
  });
  it('the SCALES card (rule 64, a new fact its own card): Hz and dB written out and explained; it needs PINK NOISE (0 dB is the loudness going in)', () => {
    assert.equal(tour('scales').line, '1k is 1000 Hz (hertz: vibrations each second). Height is how loud a frequency is: 0 dB (decibels) is the loudness going in, and −10 dB is quieter.');
    assert.equal(tour('scales').title, 'THE SCALES');
    assert.deepEqual(tour('scales').requires, [FLANGER_NEEDS.pink]);
    // The drawing marks 1k, 0 dB and −10 dB (FlangerFlow), and PINK NOISE draws IN flat on 0 dB: no tilt; WHITE NOISE is tilted, crossing 0 dB at 1 kHz.
    assert.match(FLOW, /marks\.push\(\{ x, t: `\$\{f \/ 1000\}k` \}\);/);
    assert.ok(FLOW.includes('"0 dB"'));
    assert.match(FLOW, /text=\{`−\$\{-FLANGER_DB_GRID\} dB`\}/);
    assert.equal(C.FLANGER_DB_GRID, -10);
    assert.match(COMB, /const tilt = white > 0\.5 \? 10 \* Math\.log10\(fm \/ 1000\) : 0;/);
    assert.ok(Math.abs(10 * Math.log10(4000 / 1000)) > 6, 'WHITE NOISE’s line is far off 0 dB at the edges');
  });
  it('rule 54: the cards say the sound AND the picture', () => {
    assert.match(tour('copy').line, /The bold line on OUT shows the original sound and the copy added together\./);
    assert.match(tour('dips').line, /At some frequencies the late copy is exactly opposite the original sound: one pushes as the other pulls\. There the two cancel, and the bold line on OUT dips\./);
    assert.match(tour('inlevel').line, /Where the bold line is under IN LEVEL, that frequency is now quieter\. Above IN LEVEL, it is louder\./);
    assert.match(tour('stereo').line, /the two delays swing at different moments\. So the two ears’ dips are mostly at different frequencies\./);
    assert.equal(tour('moves').line, 'As the delay swings, the dips move: a longer delay pulls them closer together, a shorter one spreads them apart. So the whole comb on OUT squeezes and stretches again and again, and the sound sweeps.');
  });
  it('each new thing is explained the first time it is seen: the copy, Hz and dB, IN LEVEL, the notch, the comb and a filter, the COPY DELAY graph, DIPS EVERY', () => {
    const firstWith = (re: RegExp) => walk.tour.find((c) => re.test(c.line))!;
    assert.equal(firstWith(/\bcopy\b/i).id, 'copy');
    assert.match(firstWith(/\bcopy\b/i).line, /^The flanger makes a copy of the sound and plays it a tiny bit late/);
    assert.equal(firstWith(/\bHz\b/).id, 'scales');
    assert.equal(firstWith(/\bdB\b/).id, 'scales');
    assert.equal(firstWith(/\bfrequency graph\b/).id, 'display');
    assert.equal(firstWith(/\bIN LEVEL\b/).id, 'inlevel');
    assert.match(firstWith(/\bIN LEVEL\b/).line, /^The dotted line on OUT is IN LEVEL: how loud the noise was going in, level with 0 dB on IN\./);
    assert.equal(firstWith(/\bdips?\b/).id, 'dips');
    assert.equal(firstWith(/\bnotch\b/).id, 'dips');
    assert.match(firstWith(/\bnotch\b/).line, /Engineers call each dip a notch\./);
    assert.equal(firstWith(/\bcomb\b/).id, 'comb');
    assert.match(firstWith(/\bcomb\b/).line, /like the teeth of a comb\. Engineers call this pattern a comb filter \(a filter makes some frequencies quieter\)\./);
    // The on-screen name COPY DELAY: first on the graph card, which says what it shows.
    assert.equal(firstWith(/\bCOPY DELAY\b/).id, 'graph');
    assert.match(firstWith(/\bCOPY DELAY\b/).line, /^The COPY DELAY graph shows how late the copy is/);
    assert.equal(firstWith(/\bDIPS EVERY\b/).id, 'dipsevery');
    assert.match(firstWith(/\bDIPS EVERY\b/).line, /^DIPS EVERY shows how far apart the dips are, in Hz: 1000 divided by the delay in ms\./);
  });
});

describe('4. tap targets: named, registered, in word order', () => {
  const ok = tapAnchors();
  const texts = (): { id: string; text: string; taps: string[] }[] => [
    { id: 'intro', text: `${walk.walkIntro!.learn} ${walk.walkIntro!.next}`, taps: walk.introTapTargets ?? [] },
    ...walk.tour.map((c) => ({ id: `tour.${c.id}`, text: c.line, taps: c.tapTargets ?? [] })),
    ...walk.steps.map((s) => ({ id: s.id, text: [...(s.keep ?? []).map((k) => k.hint), s.do].join(' '), taps: s.tapTargets ?? [] })),
    { id: 'free', text: `${walk.freePlay} ${ST.SCREEN_INTRO_WALK_NOTE}`, taps: walk.freeTapTargets ?? [] },
  ];
  /** The words a target goes by on screen. */
  const WORDS: Record<string, RegExp> = {
    center: /CENTER/, sweep: /SWEEP|RATE|DEPTH/, rate: /RATE/, depth: /DEPTH/, fdbk: /FDBK/, mix: /MIX/,
    src: /SOURCE|PINK NOISE|WHITE NOISE/, play: /play button|\bPlay\b/, guideMe: /GUIDE ME/, info: /ⓘ/,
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
  it('CENTER holds the slider lane from the start (the page’s only slider): a step pulses the slider itself, never CENTER’s key first', () => {
    for (const s of walk.steps) assert.ok(!(s.tapTargets ?? []).includes('key:center'), `${s.id}: key:center pulses instead of the CENTER slider`);
    for (const r of [...walk.steps.flatMap((s) => s.requires ?? []), ...walk.tour.flatMap((c) => c.requires ?? [])]) assert.ok(!(r.tap ?? []).includes('key:center'), `restore "${r.restore}": key:center`);
    for (const s of walk.steps) assert.equal(TT.laneHintFor(walk, { kind: 'do', at: 0, step: s, n: 1 } as Parameters<typeof TT.laneHintFor>[1], 'center', { ...START, center: 3 }), null, s.id);
  });
  it('the tour cards pulse their own key; the steps pulse key → chip → next key, the kept values first', () => {
    for (const c of walk.tour.filter((x) => ['center', 'sweep', 'fdbk', 'mix', 'src', 'play'].includes(x.id))) assert.deepEqual(c.tapTargets, (c.introduces ?? []).slice(0, 1), c.id);
    for (const c of walk.tour.filter((x) => !['center', 'sweep', 'depth', 'fdbk', 'mix', 'src', 'play'].includes(x.id))) assert.equal(c.tapTargets, undefined, c.id);
    assert.deepEqual(step('flanger.play').tapTargets, ['lane:center', 'key:sweep', 'chip:rate', 'chip:depth', 'key:fdbk', 'chip:fdbk', 'key:mix', 'chip:mix', 'key:src', 'chip:src', 'play']);
    assert.deepEqual(step('flanger.spacing').tapTargets, ['key:sweep', 'chip:depth', 'key:fdbk', 'chip:fdbk', 'key:mix', 'chip:mix', 'lane:center']);
    assert.deepEqual(step('flanger.depth').tapTargets, ['key:fdbk', 'chip:fdbk', 'key:mix', 'chip:mix', 'lane:center', 'key:sweep', 'chip:depth']);
    assert.deepEqual(step('flanger.wet').tapTargets, ['key:fdbk', 'chip:fdbk', 'key:mix', 'chip:mix']);
    assert.deepEqual(step('flanger.feedback').tapTargets, ['key:mix', 'chip:mix', 'key:src', 'chip:src', 'key:fdbk', 'chip:fdbk']);
    assert.deepEqual(step('flanger.rate').tapTargets, ['key:fdbk', 'chip:fdbk', 'key:mix', 'chip:mix', 'key:sweep', 'chip:rate']);
  });
  const now = (id: string, st: State, tray: string | null = null, blocked?: Record<string, string>) => {
    const s = step(id);
    return TT.pulseTargets(s.tapTargets!, { walk, rule: s.done, keep: (s.keep ?? []).map((k) => k.rule), state: { ...START, ...st }, used: new Set<string>(), tray, blocked }, () => true);
  };
  it('the pulse walks the DO one target at a time (RATE and DEPTH through the SWEEP tray); a blocked play button (the web) never pulses', () => {
    // Step 1 from the opening values: PINK NOISE is already picked, so play alone pulses.
    assert.deepEqual(now('flanger.play', {}), ['play']);
    assert.deepEqual(now('flanger.play', { source: 'white' }), ['key:src']);
    assert.deepEqual(now('flanger.play', { source: 'white' }, 'src'), ['chip:src']);
    assert.deepEqual(now('flanger.play', { center: 5 }), ['lane:center'], 'a moved CENTER pulses its slider first');
    assert.deepEqual(now('flanger.play', { rate: 1 }), ['key:sweep'], 'RATE lives in SWEEP: its key pulses');
    assert.deepEqual(now('flanger.play', { rate: 1 }, 'sweep'), ['chip:rate'], '…then the RATE row in the open tray');
    assert.deepEqual(now('flanger.play', { depth: 0.9 }, 'sweep'), ['chip:depth']);
    assert.deepEqual(now('flanger.play', { fdbk: 0 }), ['key:fdbk']);
    assert.deepEqual(now('flanger.play', { mix: 1 }), ['key:mix']);
    // Step 2 after step 1: the slider; with DEPTH moved, DEPTH first (its keep).
    assert.deepEqual(now('flanger.spacing', { playing: true }), ['lane:center']);
    assert.deepEqual(now('flanger.spacing', { depth: 0.9 }), ['key:sweep']);
    assert.deepEqual(now('flanger.spacing', { depth: 0.9 }, 'sweep'), ['chip:depth']);
    // Step 3 after step 2 (CENTER 5.0): the slider back to 2.0, then SWEEP and its DEPTH row.
    assert.deepEqual(now('flanger.depth', { center: 5 }), ['lane:center']);
    assert.deepEqual(now('flanger.depth', {}), ['key:sweep']);
    assert.deepEqual(now('flanger.depth', {}, 'sweep'), ['chip:depth']);
    assert.deepEqual(now('flanger.depth', { mix: 1, center: 5 }), ['key:mix'], 'a kept value first');
    // Step 4 after step 3 (DEPTH 90%): FDBK, then MIX.
    assert.deepEqual(now('flanger.wet', { depth: 0.9 }), ['key:fdbk']);
    assert.deepEqual(now('flanger.wet', { depth: 0.9 }, 'fdbk'), ['chip:fdbk']);
    assert.deepEqual(now('flanger.wet', { depth: 0.9, fdbk: 0 }), ['key:mix']);
    // Step 5 after step 4 (FDBK 0%): FDBK; with MIX or the source moved, that first (its keeps, in dock order).
    assert.deepEqual(now('flanger.feedback', { depth: 0.9, fdbk: 0 }), ['key:fdbk']);
    assert.deepEqual(now('flanger.feedback', { depth: 0.9, fdbk: 0 }, 'fdbk'), ['chip:fdbk']);
    assert.deepEqual(now('flanger.feedback', { depth: 0.9, fdbk: 0, mix: 1 }), ['key:mix']);
    assert.deepEqual(now('flanger.feedback', { depth: 0.9, fdbk: 0, source: 'white' }), ['key:src']);
    assert.deepEqual(now('flanger.feedback', { depth: 0.9, fdbk: 0, source: 'white' }, 'src'), ['chip:src']);
    // Step 6 after step 5 (FDBK 40%): SWEEP and its RATE row; with FDBK moved, FDBK first (its keep).
    assert.deepEqual(now('flanger.rate', { depth: 0.9 }), ['key:sweep']);
    assert.deepEqual(now('flanger.rate', { depth: 0.9 }, 'sweep'), ['chip:rate']);
    assert.deepEqual(now('flanger.rate', { depth: 0.9, fdbk: 0.7 }), ['key:fdbk']);
    assert.deepEqual(now('flanger.rate', { depth: 0.9, fdbk: 0.7 }, 'fdbk'), ['chip:fdbk']);
    assert.deepEqual(now('flanger.play', { center: 5 }, null, { playing: 'web' }), ['lane:center']);
    assert.deepEqual(now('flanger.play', {}, null, { playing: 'web' }), []);
  });
});

describe('5. the text is always true for what is on screen', () => {
  it('every step and card declares what its words need (an empty list = checked, needs nothing)', () => {
    for (const s of walk.steps) assert.ok(Array.isArray(s.requires), s.id);
    for (const c of walk.tour) assert.ok(Array.isArray(c.requires), c.id);
  });
  const kept = (s: Step) => (s.keep ?? []).map((k) => JSON.stringify(k.rule));
  const K = {
    center2: JSON.stringify({ param: 'center', near: 2, tol: 0.01 }),
    rateJet: JSON.stringify({ param: 'rate', eq: 0.2 }),
    depth50: JSON.stringify({ param: 'depth', eq: 0.5 }),
    fdbk40: JSON.stringify({ param: 'fdbk', eq: 0.4 }),
    mix50: JSON.stringify({ param: 'mix', eq: 0.5 }),
    pink: JSON.stringify({ state: 'source', eq: 'pink' }),
  };
  it('RATCHET (owner 2026-12-04): only step 1, whose DO says to press play, needs it; no step asks for it with a "First, …" line', () => {
    const hasPlaying = (s: Step) => E.ruleLeaves(F.stepRule(s) as Rule).some((r: Rule) => 'state' in r && r.state === 'playing');
    for (const s of walk.steps) assert.equal(hasPlaying(s), s.id === 'flanger.play', `${s.id}: play only where the DO asks for it`);
    for (const s of walk.steps) assert.ok(!(s.requires ?? []).some((r) => E.ruleParams(r.rule).includes('playing')), `${s.id}: no play requirement`);
    for (const s of walk.steps) assert.ok(!(s.keep ?? []).some((k) => /play button/.test(k.hint)), `${s.id}: no "First, tap the play button" line`);
  });
  it('the source: step 1 picks PINK NOISE itself (its DO); step 5 keeps it (its NOTICE is PINK NOISE’s); no other step depends on it', () => {
    const usesSource = (id: string) => E.ruleLeaves(F.stepRule(step(id)) as Rule).some((r: Rule) => 'state' in r && r.state === 'source');
    assert.deepEqual(STEP_IDS.filter(usesSource), ['flanger.play', 'flanger.feedback']);
    assert.ok(!kept(step('flanger.play')).includes(K.pink), 'step 1’s DO picks it: not a keep');
    assert.ok(kept(step('flanger.feedback')).includes(K.pink), 'step 5 keeps it');
  });
  it('each NOTICE’s numbers hold only at the other controls’ values: kept (asked for only while off) and part of the done rule', () => {
    // Step 1: its NOTICE ("dips far below", "slowly squeezes") holds at the five opening values.
    assert.deepEqual(kept(step('flanger.play')), [K.center2, K.rateJet, K.depth50, K.fdbk40, K.mix50]);
    // Step 2: 1404 to 3478 and 140 to 348 Hz hold on DEPTH 50%; the dips show at MIX 50% EVEN with FDBK 40%.
    assert.deepEqual(kept(step('flanger.spacing')), [K.depth50, K.fdbk40, K.mix50]);
    // Step 3: its ranges hold at CENTER 2.0 (asked for in its DO, so judged, not kept).
    assert.deepEqual(kept(step('flanger.depth')), [K.fdbk40, K.mix50]);
    assert.ok(JSON.stringify(step('flanger.depth').done).includes(K.center2));
    // Step 4 sets both FDBK and MIX itself.
    assert.equal(step('flanger.wet').keep, undefined);
    // Step 5: MIX 50% EVEN and PINK NOISE ("The dips no longer reach the bottom" is PINK NOISE’s).
    assert.deepEqual(kept(step('flanger.feedback')), [K.mix50, K.pink]);
    // Step 6: FDBK 40% and MIX 50% EVEN (the comb on OUT).
    assert.deepEqual(kept(step('flanger.rate')), [K.fdbk40, K.mix50]);
    for (const s of walk.steps) {
      const done = JSON.stringify(s.done);
      for (const k of kept(s)) assert.ok(done.includes(k), `${s.id}: ${k} is kept but not judged`);
    }
    for (const s of walk.steps) assert.deepEqual(s.requires, [], `${s.id}: its needs are keeps or its own DO`);
  });
  it('RATCHET: no step asks for a pick that is already set when the step before it ends (a seq is a change: each of its values follows a different one)', () => {
    let s: State = { ...START, playing: true };
    for (const id of STEP_IDS.slice(1)) {
      const st = step(id);
      const keep = new Set(kept(st));
      const done = st.done as Rule;
      const inSeq = new Set<string>();
      const visit = (r: Rule) => {
        if ('all' in r) r.all.forEach(visit);
        else if ('seq' in r) {
          r.seq.forEach((l: Rule) => inSeq.add(JSON.stringify(l)));
          for (let i = 1; i < r.seq.length; i++) assert.notDeepEqual(r.seq[i], r.seq[i - 1], `${id}: a seq that does not change`);
        }
      };
      visit(done);
      const task = E.ruleLeaves(done).filter((r: Rule) => 'param' in r && !keep.has(JSON.stringify(r))) as (Rule & { param: string })[];
      for (const leaf of task) {
        if (inSeq.has(JSON.stringify(leaf))) continue;
        assert.ok(!E.leafHolds(leaf, s), `${id}: asks for ${leaf.param} ${JSON.stringify(leaf)}, already set`);
      }
      for (const leaf of task) {
        const l = leaf as unknown as Record<string, number>;
        s = { ...s, [leaf.param]: l.eq ?? l.near ?? l.show };
      }
    }
    // Step 3 leaves DEPTH on 90% (small, then large); step 5 leaves FDBK on 40%.
    assert.deepEqual(s, { ...START, playing: true, center: 2, depth: 0.9, fdbk: 0.4, mix: 0.5, rate: 0.2 });
  });
  it('the Tour: the dip cards need the dips on screen (MIX 50% EVEN, FDBK off −70% HOLLOW); SCALES and IN LEVEL need PINK NOISE; FDBK needs MIX 50% EVEN; MIX needs FDBK off −70% HOLLOW; every other card needs nothing', () => {
    const v = (id: string) => ({ kind: 'tour', at: 2, card: tour(id), first: false }) as View;
    for (const c of walk.tour) assert.equal(RQ.viewRestore(v(c.id), START), null, `${c.id} at the opening values`);
    for (const id of DIPS_CARDS) {
      assert.deepEqual(tour(id).requires, [FLANGER_NEEDS.mixEven, FLANGER_NEEDS.fdbkNotHollow], id);
      assert.deepEqual(RQ.viewRestore(v(id), { ...START, mix: 1 })!.lines, [FLANGER_NEEDS.mixEven.restore], id);
      assert.deepEqual(RQ.viewRestore(v(id), { ...START, mix: 1 })!.tap, ['key:mix', 'chip:mix'], id);
      assert.deepEqual(RQ.viewRestore(v(id), { ...START, fdbk: -0.7 })!.lines, [FLANGER_NEEDS.fdbkNotHollow.restore], id);
      for (const fdbk of [0, 0.4, 0.7]) assert.equal(RQ.viewRestore(v(id), { ...START, fdbk }), null, `${id} at FDBK ${fdbk}`);
      assert.equal(RQ.viewRestore(v(id), { ...START, source: 'white' }), null, `${id}: the dips show on either source`);
    }
    for (const id of PINK_CARDS) {
      assert.deepEqual(tour(id).requires, [FLANGER_NEEDS.pink], id);
      assert.deepEqual(RQ.viewRestore(v(id), { ...START, source: 'white' })!.lines, [FLANGER_NEEDS.pink.restore], id);
      assert.deepEqual(RQ.viewRestore(v(id), { ...START, source: 'white' })!.tap, ['key:src', 'chip:src'], id);
    }
    assert.deepEqual(tour('fdbk').requires, [FLANGER_NEEDS.mixEven]);
    assert.deepEqual(RQ.viewRestore(v('fdbk'), { ...START, mix: 1 })!.lines, [FLANGER_NEEDS.mixEven.restore]);
    assert.deepEqual(tour('mix').requires, [FLANGER_NEEDS.fdbkNotHollow]);
    assert.deepEqual(RQ.viewRestore(v('mix'), { ...START, fdbk: -0.7 })!.lines, [FLANGER_NEEDS.fdbkNotHollow.restore]);
    assert.equal(RQ.viewRestore(v('mix'), { ...START, mix: 1 }), null, 'the MIX card is about MIX: either setting');
    for (const c of walk.tour.filter((x) => ![...DIPS_CARDS, ...PINK_CARDS, 'fdbk', 'mix'].includes(x.id))) assert.deepEqual(c.requires, [], c.id);
    for (const c of walk.tour) assert.equal(c.nextRequires, undefined, c.id);
    assert.equal(FLANGER_NEEDS.mixEven.restore, 'To see the dips, tap MIX if its settings are closed, and pick 50% EVEN.');
    assert.equal(FLANGER_NEEDS.fdbkNotHollow.restore, 'To see the dips, tap FDBK (FEEDBACK) if its settings are closed, and pick 40%.');
    assert.equal(FLANGER_NEEDS.pink.restore, 'To see a flat line on IN, tap SOURCE if its settings are closed, and pick PINK NOISE.');
  });
  it('the dip cards’ need is the drawing’s truth: at MIX 50% EVEN the dips are real for FDBK 0%, 40% and 70%, and almost gone at −70% HOLLOW; at MIX 100% with FDBK 0% there are none (so the STEREO card needs them too)', () => {
    for (const fb of [0, 0.4, 0.7]) assert.ok(dipDb(0.5, fb) < -13, `FDBK ${fb}`);
    const [a, b] = C.flangerExtremesDb(0.5, -0.7);
    assert.ok(Math.max(Math.abs(a), Math.abs(b)) < 2.5, `−70% HOLLOW: ${a} / ${b}`);
    assert.ok(C.flangerHasNoDips(1, 0));
  });
  it('the MIX card’s need is the drawing’s truth: "50% EVEN … the dips are deepest" holds with FDBK at 0% or above, and is false on −70% HOLLOW', () => {
    for (const fb of [0, 0.4, 0.7]) assert.ok(dipDb(0.5, fb) < dipDb(1, fb), `FDBK ${fb}: 50% EVEN ${dipDb(0.5, fb)} against 100% ${dipDb(1, fb)}`);
    assert.ok(dipDb(0.5, -0.7) > dipDb(1, -0.7), 'on −70% HOLLOW, 100% has the deeper dips: the card needs FDBK off it');
    assert.ok(Math.abs(dipDb(1, -0.7) + 4.61) < 0.01 && Math.abs(dipDb(0.5, -0.7) + 2.0) < 0.01);
  });
  it('the "First, …" lines: each kept value, in dock order; with all met, the DO alone; later steps say "Next, …" (owner 2026-12-04)', () => {
    assert.deepEqual(RQ.stepDoNow(step('flanger.play'), START).lead, []);
    // Step 1's DO picks the source itself, so the source never leads it; a moved value does.
    const one = RQ.stepDoNow(step('flanger.play'), { ...START, source: 'white', center: 5, rate: 1, depth: 0.9, fdbk: 0, mix: 1 });
    assert.deepEqual(one.lead, [
      'First, drag the CENTER slider to 2.0 ms.',
      'Then tap SWEEP if its settings are closed, and in the RATE row pick 0.2 Hz JET.',
      'Then tap SWEEP if its settings are closed, and in the DEPTH row pick 50%.',
      'Then tap FDBK if its settings are closed, and pick 40%.',
      'Then tap MIX if its settings are closed, and pick 50% EVEN.',
    ]);
    assert.equal(one.text, step('flanger.play').do);
    const two = RQ.stepDoNow(step('flanger.spacing'), { ...START, depth: 0.9 });
    assert.deepEqual(two.lead, ['First, tap SWEEP if its settings are closed, and in the DEPTH row pick 50%.']);
    assert.deepEqual(RQ.leadForStep(two.lead, 2), ['Next, tap SWEEP if its settings are closed, and in the DEPTH row pick 50%.']);
    const five = RQ.stepDoNow(step('flanger.feedback'), { ...START, fdbk: 0, mix: 1, source: 'white' });
    assert.deepEqual(five.lead, ['First, tap MIX if its settings are closed, and pick 50% EVEN.', 'Then tap SOURCE if its settings are closed, and pick PINK NOISE.']);
    assert.deepEqual(RQ.leadForStep(five.lead, 5)[0], 'Next, tap MIX if its settings are closed, and pick 50% EVEN.');
    assert.deepEqual(RQ.stepDoNow(step('flanger.feedback'), { ...START, fdbk: 0, source: 'white' }).lead, ['First, tap SOURCE if its settings are closed, and pick PINK NOISE.']);
    const six = RQ.stepDoNow(step('flanger.rate'), { ...START, fdbk: 0.7 });
    assert.deepEqual(six.lead, ['First, tap FDBK if its settings are closed, and pick 40%.']);
    assert.equal(RQ.leadForStep(one.lead, 1)[0].slice(0, 7), 'First, ');
    for (const s of walk.steps) for (const k of s.keep ?? []) assert.match(k.hint, /^First, /, `${s.id}: authored as "First, …" (the engine says "Next, …" after step 1)`);
    // Each "First, …" line is ONE instruction that says what to tap or drag.
    for (const s of walk.steps) for (const k of s.keep ?? []) {
      assert.equal(k.hint.split(/(?<=[.!?])\s+/).length, 1, `${s.id}: "${k.hint}" is not one instruction`);
      assert.match(k.hint, /\b(tap|drag|pick)\b/i, `${s.id}: "${k.hint}"`);
    }
    // A tap on a key whose settings are open closes them: every "tap KEY" line says "if its settings are closed"
    // (2026-12-04 readers' pass: every key, not only SWEEP), and SWEEP's names the row ("in the RATE row", never "under RATE").
    for (const s of walk.steps) for (const k of s.keep ?? []) if (/\bSWEEP\b/.test(k.hint)) assert.match(k.hint, /tap SWEEP if its settings are closed, and in the (RATE|DEPTH) row pick /, k.hint);
    for (const s of walk.steps) for (const k of s.keep ?? []) if (/\btap [A-Z]/.test(k.hint)) assert.match(k.hint, /\btap [A-Z]+( \([A-Z]+\))? if its settings are closed, and /, k.hint);
    for (const n of Object.values(FLANGER_NEEDS)) if (/\btap [A-Z]/.test(n.restore)) assert.match(n.restore, /\btap [A-Z]+( \([A-Z]+\))? if its settings are closed, and /, n.restore);
  });
  it('RATCHET: every step counts only with its requirements met (flow.ts stepRule)', () => {
    for (const s of walk.steps) {
      const rule = JSON.stringify(F.stepRule(s));
      for (const r of s.requires ?? []) assert.ok(rule.includes(JSON.stringify(r.rule)), `${s.id}: ${JSON.stringify(r.rule)}`);
    }
  });
  it('every restore control is a real anchor', () => {
    const ok = tapAnchors();
    for (const r of [...walk.steps.flatMap((s) => s.requires ?? []), ...walk.tour.flatMap((c) => [...(c.requires ?? []), ...(c.nextRequires ?? [])])]) for (const a of r.tap ?? []) assert.ok(ok.has(a), a);
  });
  it('step 5’s NOTICE ("The dips no longer reach the bottom.") is true on PINK NOISE at every CENTER and DEPTH, and needs the keep: on WHITE NOISE it is false', () => {
    for (const ctr of CENTERS) for (const d of DEPTHS) assert.ok(deepestDip(ctr, d, 0.5, 0.7, false) > C.FLANGER_DB_FLOOR, `PINK NOISE, ${ctr} ms, ${d}`);
    // Where step 3 leaves the lab (CENTER 2.0, DEPTH 90%), WHITE NOISE's lowest dip runs off the floor.
    const white = deepestDip(2, 0.9, 0.5, 0.7, true);
    assert.ok(white < C.FLANGER_DB_FLOOR, `WHITE NOISE: ${white}`);
    const done = JSON.stringify(step('flanger.feedback').done);
    assert.ok(done.includes(JSON.stringify(FLANGER_NEEDS.pink.rule)), 'the step counts only on PINK NOISE');
  });
});

describe('6. the whole walk, done as a student does it, from the start settings', () => {
  const items = F.walkItems(walk);
  const first = items.findIndex((it: { kind: string }) => it.kind === 'step');
  const at = (id: string) => items.findIndex((it: { kind: string; step?: { id: string } }) => it.kind === 'step' && it.step?.id === id);
  type V = { kind: string; n?: number };
  const runner = (id: string | null, s0: State) => {
    let s: State = { ...s0 };
    const r = F.createWalkRunner(walk, s, id ? at(id) : first);
    const go = (o: State) => {
      s = { ...s, ...o };
      r.setState(s);
    };
    return { r, go, n: () => (r.view() as V).n, kind: () => (r.view() as V).kind, state: () => s };
  };
  it('WAY 1: each step completes from where the one before leaves it, in order, then Free play', () => {
    const { go, n, kind } = runner(null, START);
    assert.equal(n(), 1);
    go({ playing: true });
    assert.equal(n(), 2, 'PINK NOISE at the opening values is the start: play alone does step 1');
    go({ playing: false });
    // 2 · CENTER down to 0.50 ms, then up to 5.0 ms
    go({ center: 0.5 });
    assert.equal(n(), 2, 'one end alone is not the task');
    go({ center: 5 });
    assert.equal(n(), 3);
    // 3 · CENTER back to 2.0, DEPTH 30%, then 90%
    go({ depth: 0.3 });
    go({ depth: 0.9 });
    assert.equal(n(), 3, 'not at CENTER 2.0: the ranges the NOTICE quotes are 2.0’s');
    go({ center: 2 });
    go({ depth: 0.3 });
    assert.equal(n(), 3);
    go({ depth: 0.9 });
    assert.equal(n(), 4);
    // 4 · FDBK 0%, MIX 100%, then 50% EVEN
    go({ mix: 1 });
    go({ mix: 0.5 });
    assert.equal(n(), 4, 'MIX counts only once FDBK reads 0%');
    go({ fdbk: 0 });
    go({ mix: 1 });
    assert.equal(n(), 4);
    go({ mix: 0.5 });
    assert.equal(n(), 5);
    // 5 · FDBK 70% METALLIC, then 40%
    go({ fdbk: 0.7 });
    assert.equal(n(), 5);
    go({ fdbk: 0.4 });
    assert.equal(n(), 6);
    // 6 · RATE 5 Hz WARBLE, then 0.2 Hz JET (FDBK is already 40%)
    go({ rate: 5 });
    assert.equal(n(), 6);
    go({ rate: 0.2 });
    assert.equal(kind(), 'free');
  });
  it('steps 2 to 6 complete with the sound STOPPED (rule 65: without the play button)', () => {
    const { go, n, kind } = runner('flanger.spacing', { ...START, playing: false });
    for (const o of [{ center: 0.5 }, { center: 5 }, { center: 2 }, { depth: 0.3 }, { depth: 0.9 }] as State[]) go(o);
    assert.equal(n(), 4);
    for (const o of [{ fdbk: 0 }, { mix: 1 }, { mix: 0.5 }, { fdbk: 0.7 }, { fdbk: 0.4 }, { rate: 5 }, { rate: 0.2 }] as State[]) go(o);
    assert.equal(kind(), 'free');
  });
  it('WAY 2: controls left wrong. Each step asks for what its NOTICE needs first, and does not count until it holds', () => {
    // Step 2 entered with DEPTH on 90%: 1404 to 3478 Hz is DEPTH 50%'s, so the slider's ends do not count yet.
    const two = runner('flanger.spacing', { ...START, depth: 0.9 });
    two.go({ center: 0.5 });
    two.go({ center: 5 });
    assert.equal(two.n(), 2);
    assert.deepEqual(RQ.stepDoNow(step('flanger.spacing'), two.state()).lead, ['First, tap SWEEP if its settings are closed, and in the DEPTH row pick 50%.']);
    two.go({ depth: 0.5 });
    two.go({ center: 0.5 });
    two.go({ center: 5 });
    assert.equal(two.n(), 3);
    // Step 3 entered with MIX on 100%: the DEPTH picks count only at 50% EVEN.
    const three = runner('flanger.depth', { ...START, center: 5, mix: 1 });
    three.go({ center: 2 });
    three.go({ depth: 0.3 });
    three.go({ depth: 0.9 });
    assert.equal(three.n(), 3);
    three.go({ mix: 0.5 });
    three.go({ depth: 0.3 });
    three.go({ depth: 0.9 });
    assert.equal(three.n(), 4);
    // Step 5 entered on WHITE NOISE: 70% then 40% does not count until PINK NOISE is back.
    const five = runner('flanger.feedback', { ...START, depth: 0.9, fdbk: 0, source: 'white' });
    five.go({ fdbk: 0.7 });
    five.go({ fdbk: 0.4 });
    assert.equal(five.n(), 5);
    assert.deepEqual(RQ.stepDoNow(step('flanger.feedback'), five.state()).lead, ['First, tap SOURCE if its settings are closed, and pick PINK NOISE.']);
    five.go({ source: 'pink' });
    five.go({ fdbk: 0.7 });
    five.go({ fdbk: 0.4 });
    assert.equal(five.n(), 6);
    // Step 6 entered with MIX on 100%, or FDBK on 70%: RATE 5 then 0.2 does not count until the keep holds.
    const six = runner('flanger.rate', { ...START, depth: 0.9, mix: 1 });
    six.go({ rate: 5 });
    six.go({ rate: 0.2 });
    assert.equal(six.n(), 6);
    six.go({ mix: 0.5 });
    six.go({ rate: 5 });
    six.go({ rate: 0.2 });
    assert.equal(six.kind(), 'free');
    const sixB = runner('flanger.rate', { ...START, depth: 0.9, fdbk: 0.7 });
    sixB.go({ rate: 5 });
    sixB.go({ rate: 0.2 });
    assert.equal(sixB.n(), 6);
    sixB.go({ fdbk: 0.4 });
    sixB.go({ rate: 5 });
    sixB.go({ rate: 0.2 });
    assert.equal(sixB.kind(), 'free');
  });
  it('WAY 2, step 5: whatever FDBK the step is entered on (0% from step 4, or 40% with step 4 skipped), 70% METALLIC then 40% as the DO says completes it', () => {
    for (const fdbk of [0, 0.4]) {
      const five = runner('flanger.feedback', { ...START, depth: 0.9, fdbk });
      five.go({ fdbk: 0.7 });
      assert.equal(five.n(), 5, `entered on FDBK ${fdbk * 100}%: 70% alone is half the task`);
      five.go({ fdbk: 0.4 });
      assert.equal(five.n(), 6, `entered on FDBK ${fdbk * 100}%: 70% METALLIC then 40% did not complete step 5`);
    }
  });
  it('step 2 (CENTER): the slider is judged when the finger lifts, then the 1 s beat', () => {
    let s: State = { ...START, playing: true };
    const r = F.createWalkRunner(walk, s, at('flanger.spacing'), { deferDone: true });
    const g = SG.createDoneGate(() => r);
    const feed = (o: State, dragging: boolean, t: number) => {
      s = { ...s, ...o };
      return g.change(s, dragging, t);
    };
    assert.equal(feed({ center: 0.5 }, true, 0), 'held');
    assert.equal(feed({}, false, 10), 'none', 'the first end alone is not the task');
    assert.equal(feed({ center: 5 }, true, 20), 'held', 'never mid-drag');
    assert.equal(feed({}, false, 30), 'done');
    assert.equal(g.tick(1029), false);
    assert.equal(g.tick(1030), true);
    assert.equal((r.view() as V).n, 3);
  });
  it('the web (play blocked): only step 1 has a blocked reason, so NEXT stands in there and nowhere else', () => {
    const blocked = { playing: 'The effect audio can’t play on the web.' };
    assert.deepEqual(walk.steps.filter((s) => RQ.stepBlockedReason(s, blocked)).map((s) => s.id), ['flanger.play']);
  });
  it('Show me: every step but the first (only the student presses play), each in the order of its words', () => {
    const setters = Object.fromEntries([...PARAMS.map((p) => p.name), 'source'].map((n) => [n, { set: () => {} }]));
    assert.deepEqual(walk.steps.filter((s) => s.done && E.ruleShowable(s.done, setters)).map((s) => s.id), STEP_IDS.slice(1));
    assert.deepEqual(E.showMePlan(step('flanger.spacing').done as Rule, START), [{ param: 'center', value: 0.5 }, { param: 'center', value: 5 }]);
    assert.deepEqual(E.showMePlan(step('flanger.depth').done as Rule, { ...START, center: 5 }), [{ param: 'center', value: 2 }, { param: 'depth', value: 0.3 }, { param: 'depth', value: 0.9 }]);
    assert.deepEqual(E.showMePlan(step('flanger.wet').done as Rule, { ...START, depth: 0.9 }), [{ param: 'fdbk', value: 0 }, { param: 'mix', value: 1 }, { param: 'mix', value: 0.5 }]);
    assert.deepEqual(E.showMePlan(step('flanger.feedback').done as Rule, { ...START, depth: 0.9, fdbk: 0 }), [{ param: 'fdbk', value: 0.7 }, { param: 'fdbk', value: 0.4 }]);
    assert.deepEqual(E.showMePlan(step('flanger.rate').done as Rule, { ...START, depth: 0.9 }), [{ param: 'rate', value: 5 }, { param: 'rate', value: 0.2 }]);
  });
  it('the guide ends by saying where to go next, by an on-screen name (owner 2026-12-04)', () => {
    assert.equal(walk.endNext, 'Next: the CHECK tab has four questions on what you learned.');
    const checks = code('src/features/lab/understandingChecks.ts');
    const fl = checks.slice(checks.indexOf('const FLANGER: readonly Q[]'), checks.indexOf('const PHASER: readonly Q[]'));
    assert.equal((fl.match(/^\s{4}id: '/gm) ?? []).length, 4);
    assert.equal(walk.freePlay, 'You’ve tried every control. Play freely.');
  });
});

describe('7. words: every instruction names what to tap, what opens, what to pick, exactly as drawn', () => {
  /** Every option label the Flanger page draws. */
  const LABELS = new Set<string>([...FL.matchAll(/\{ label: '([^']+)', value:/g)].map((m) => m[1]));
  for (const l of ['PINK NOISE', 'WHITE NOISE']) LABELS.add(l);
  /** Option-like words in an instruction (the slider's own values set aside). */
  const quoted = (t: string): string[] =>
    [...t.replace(/\b0\.50 to 5\.0 ms\b|\b0\.50 ms\b|\b5\.0 ms\b|\b2\.0 ms\b/g, '').matchAll(/[−-]70% HOLLOW|70% METALLIC|50% EVEN|\d+(?:\.\d+)? Hz(?: JET| WARBLE)?|\d+%|PINK NOISE|WHITE NOISE/g)].map((m) => m[0]);
  /** The tour cards that open a row of settings, and the chips of that row each must name. */
  const TRAYS: Record<string, string[]> = {
    sweep: ['0.1 Hz', '0.2 Hz JET', '1 Hz', '5 Hz WARBLE'],
    depth: ['30%', '50%', '90%'],
    fdbk: ['0%', '40%', '70% METALLIC', '−70% HOLLOW'],
    mix: ['50% EVEN', '100%'],
    src: ['PINK NOISE', 'WHITE NOISE'],
  };
  const texts = () => [
    ...walk.tour.filter((c) => c.tapTargets).map((c) => ({ id: `tour.${c.id}`, text: c.line })),
    ...walk.tour.flatMap((c) => (c.requires ?? []).map((r) => ({ id: `tour.${c.id}.restore`, text: r.restore }))),
    ...walk.steps.map((s) => ({ id: s.id, text: [...(s.keep ?? []).map((k) => k.hint), s.do].join(' ') })),
    ...walk.steps.flatMap((s) => (s.requires ?? []).map((r) => ({ id: `${s.id}.restore`, text: r.restore }))),
  ];
  it('RATCHET: a tour card that opens a row says so, and says what to pick, every chip of the key, on its own card', () => {
    const bad: string[] = [];
    for (const [id, chips] of Object.entries(TRAYS)) {
      const line = tour(id).line;
      // DEPTH is the second row of the SWEEP settings the card before it opened.
      if (id !== 'depth' && !/\b(A row|Two rows) of settings opens?\b/.test(line)) bad.push(`tour.${id}: does not say what opens`);
      if (!/\bPick\b/.test(line)) bad.push(`tour.${id}: does not say "Pick …"`);
      for (const chip of chips) if (!new RegExp(`(^|[\\s(,])${chip.replace(/[.]/g, '\\.')}(?=[\\s,.):]|$)`).test(line)) bad.push(`tour.${id}: never names ${chip}`);
    }
    assert.deepEqual(bad, []);
    assert.match(tour('sweep').line, /Pick 0\.1 Hz, 0\.2 Hz JET, 1 Hz or 5 Hz WARBLE\./);
    assert.match(tour('depth').line, /Pick 30%, 50% or 90%\./);
    assert.match(tour('fdbk').line, /Pick 0%, 40%, 70% METALLIC or −70% HOLLOW\./);
    assert.match(tour('mix').line, /Pick 50% EVEN \(equal amounts of both: the dips are deepest\) or 100% \(the copy alone\)\./);
    assert.match(tour('src').line, /Pick PINK NOISE \(a flat line on IN\) or WHITE NOISE \(brighter: its line rises to the right\)\./);
  });
  it('RATCHET: every option label quoted is drawn on the page, character for character (the minus in −70% is U+2212)', () => {
    for (const t of texts()) for (const q of quoted(t.text)) assert.ok(LABELS.has(q) || [...LABELS].some((l) => l.startsWith(`${q} `)), `${t.id}: "${q}" is not a label on the page`);
    for (const t of texts()) assert.doesNotMatch(t.text, /-70%/, `${t.id}: a hyphen, not the page's minus sign`);
    for (const l of ['0.1 Hz', '0.2 Hz JET', '1 Hz', '5 Hz WARBLE', '30%', '50%', '90%', '0%', '40%', '70% METALLIC', '−70% HOLLOW', '50% EVEN', '100%']) assert.ok(LABELS.has(l), l);
  });
  it('action → result: the instruction, then (its own sentence) what changes and where to look', () => {
    for (const c of walk.tour.filter((x) => ['center', 'sweep', 'depth', 'fdbk', 'mix', 'src'].includes(x.id))) {
      assert.ok(c.line.split(/(?<=\.)\s+/).length >= 2, `${c.id}: the result is its own sentence`);
    }
    assert.equal(tour('center').line, 'CENTER sets how late the copy is at the middle of its swing: 0.50 to 5.0 ms. Drag the CENTER slider, or tap − and +. A longer delay moves the COPY DELAY line higher and puts the dips closer together.');
    assert.match(tour('sweep').line, /At a higher RATE the graph’s swings are closer together\.$/);
    assert.match(tour('depth').line, /On 90% the COPY DELAY line swings farthest, and the sweep sounds biggest\.$/);
    assert.match(tour('fdbk').line, /FDBK sends the copy through the delay again\. On 40% and 70%, the tops between the dips get taller and narrower\.$/);
    assert.match(tour('mix').line, /the dips are deepest\) or 100% \(the copy alone\)\.$/);
    assert.match(tour('src').line, /Noise has every frequency, so the whole comb is heard and shown\.$/);
  });
  it('the effect described accurately: a copy a few ms late, added to the original; the dips are where the two cancel; never an echo', () => {
    assert.equal(walk.walkIntro!.learn, 'How a very short delay makes quiet dips in a sound, and how moving them sounds like a jet.');
    assert.equal(tour('copy').line, 'The flanger makes a copy of the sound and plays it a tiny bit late: a few ms (milliseconds: thousandths of a second). The bold line on OUT shows the original sound and the copy added together.');
    assert.equal(tour('stereo').line, 'This flanger is stereo: each ear gets its own copy, and the two delays swing at different moments. So the two ears’ dips are mostly at different frequencies. The display draws the left ear’s sound.');
    assert.equal(tour('hollow').line, '−70% HOLLOW flips the copy upside down each trip through the delay. On MIX 50% EVEN the bold line is almost flat: shallow dips sit where the tops were. On MIX 100%, tall tops sit where the dips were.');
    assert.equal(tour('hollow').title, 'FDBK: −70% HOLLOW');
    for (const t of allTexts()) assert.doesNotMatch(t.text, /comes back|\becho/i, `${t.id}: a flanger is not a delay that repeats`);
  });
  it('the −70% HOLLOW card follows the MIX card (it names both MIX settings), and the FDBK card names all four chips itself', () => {
    const at = (id: string) => walk.tour.findIndex((c) => c.id === id);
    assert.equal(at('hollow'), at('mix') + 1);
    assert.ok(at('fdbk') < at('mix'));
    assert.match(tour('hollow').line, /On MIX 50% EVEN .* On MIX 100%, /);
  });
  it('the PLAY card says the display is the MODEL: worked out from the settings, not measured, so it moves with the sound on or off', () => {
    assert.equal(tour('play').line, 'Tap the play button at the top to hear the flanger; tap it again to stop. The display is a model: it is worked out from the settings, not measured, so it moves with the sound on or off.');
    assert.match(FLOW, />MODEL, NOT MEASURED</);
    // The drawing runs while the page has focus, with the sound on or off.
    assert.match(SCREEN, /<AnimHero model=\{config\.anim!\(values, sources\[sourceIdx\]\)\} active=\{focused\}/);
  });
});

describe('8. the opening card, abbreviations, done lines', () => {
  const PARTS = /[▸▶ⓘ■]|\b(IN|OUT|CENTER|SWEEP|RATE|DEPTH|FDBK|MIX|SOURCE|PINK|WHITE|JET|WARBLE|METALLIC|HOLLOW|COPY|DIPS|GUIDE ME|LAB NOTES|DESIGNED RESPONSE)\b/;
  it('RATCHET: the opening card calms: learn ≤ 90 characters, two sentences, no control or screen-part names', () => {
    const { learn, next } = walk.walkIntro!;
    assert.ok(learn.length <= 90, `${learn.length}`);
    assert.equal(`${learn} ${next}`.split(/(?<=[.!?])\s+/).filter((x) => x.trim()).length, 2);
    assert.doesNotMatch(`${learn} ${next}`, PARTS);
    assert.doesNotMatch(`${learn} ${next}`, /\byour\b/i);
    assert.equal(next, 'You’ll set how the delay moves, and see each change as it happens.');
  });
  const map = walk.abbreviations ?? {};
  // "ms" counts wherever it stands ("a few ms (milliseconds: …)" on the copy card is its first use).
  const TOKEN: Record<string, RegExp> = { FDBK: /\bFDBK\b/, ms: /\bms\b/, Hz: /\bHz\b/, dB: /\bdB\b/ };
  const explained = (t: string, abbr: string) => t.includes(`(${map[abbr]})`) || t.includes(`(${map[abbr]}:`) || t.includes(`= ${map[abbr]}`);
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
  /** Lines that can show at any time (a restore line). */
  const restores = () => [
    ...walk.tour.flatMap((c) => (c.requires ?? []).map((r) => ({ id: `tour.${c.id}.restore`, text: r.restore }))),
    ...walk.steps.flatMap((s) => (s.requires ?? []).map((r) => ({ id: `${s.id}.restore`, text: r.restore }))),
  ];
  it('the map: FDBK (FEEDBACK), ms (milliseconds), Hz (hertz), dB (decibels)', () => {
    assert.deepEqual(map, { FDBK: 'FEEDBACK', ms: 'milliseconds', Hz: 'hertz', dB: 'decibels' });
  });
  it('RATCHET: the first card that uses each short form writes it out; a restore line, which can show at any time, writes out every short form it uses', () => {
    for (const abbr of Object.keys(map)) {
      const first = inOrder().find((t) => TOKEN[abbr].test(t.text));
      assert.ok(first, `${abbr} is in the map but never used`);
      assert.ok(explained(first.text, abbr), `${abbr} first appears on ${first.id} without (${map[abbr]})`);
    }
    for (const t of restores()) for (const abbr of Object.keys(map)) if (TOKEN[abbr].test(t.text)) assert.ok(explained(t.text, abbr), `${t.id}: ${abbr} not written out: ${t.text}`);
    assert.deepEqual(
      Object.keys(map).map((a) => inOrder().find((t) => TOKEN[a].test(t.text))!.id),
      ['tour.readouts', 'tour.copy', 'tour.scales', 'tour.scales'],
    );
  });
  it('RATCHET: every ALL-CAPS short word (2–5 letters) is a plain word or an on-screen label, or it is in the map', () => {
    // FLANGER: the stage's name; COPY DELAY, IN LEVEL, DIPS EVERY / DIPS NONE, NOW: the drawing's labels; EVEN, PINK, NOISE,
    // WHITE, JET: chip labels; CHECK: the tab; GUIDE ME STEP BY: the big button.
    const KNOWN = new Set(['IN', 'OUT', 'COPY', 'DELAY', 'LEVEL', 'DIPS', 'EVERY', 'NONE', 'NOW', 'CENTER', 'SWEEP', 'RATE', 'DEPTH', 'MIX', 'EVEN', 'PINK', 'NOISE', 'WHITE', 'JET', 'SOURCE', 'CHECK', 'GUIDE', 'ME', 'STEP', 'BY']);
    const unknown = new Set<string>();
    for (const t of [...inOrder(), ...restores(), { id: 'end', text: walk.endNext ?? '' }]) for (const m of t.text.matchAll(/\b[A-Z]{2,5}\b/g)) if (!KNOWN.has(m[0]) && !(m[0] in map)) unknown.add(m[0]);
    assert.deepEqual([...unknown], []);
    for (const l of ['COPY DELAY', 'IN LEVEL', 'DIPS EVERY', "'DIPS'", "'NONE'", 'NOW', 'DIPS = CANCELED HERE']) assert.ok(FLOW.includes(l), l);
    assert.match(ANIM, /case 'mod': return model\.flavor === 'chorus' \? 'CHORUS' : 'FLANGER';/);
  });
  it('RATCHET: every step says what the student did: ≤ 60 characters, "You …", the exact labels', () => {
    for (const s of walk.steps) {
      assert.ok(s.doneLine && s.doneLine.length <= SG.DONE_LINE_MAX, `${s.id}: ${s.doneLine?.length}`);
      assert.match(s.doneLine!, /^You /, s.id);
    }
    assert.ok(SG.DONE_LINE_MAX <= 60);
    assert.deepEqual(walk.steps.map((s) => s.doneLine), [
      'You picked PINK NOISE and pressed play.',
      'You moved CENTER from 0.50 ms to 5.0 ms.',
      'You picked DEPTH 30%, then 90%.',
      'You set MIX to 100%, then back to 50% EVEN.',
      'You picked FDBK 70% METALLIC, then 40%.',
      'You picked RATE 5 Hz WARBLE, then 0.2 Hz JET.',
    ]);
  });
  it('RATCHET (rule 34, owner 2026-11-30): age-13 words, no figurative verbs', () => {
    const FIGURATIVE = /\b(lifts?|packs?|tames?|colou?rs?|smears?|swallows?|carves?|rides?|crowds?)\b/i;
    const bad = [...inOrder(), ...restores()].filter((t) => FIGURATIVE.test(t.text)).map((t) => `${t.id}: "${t.text.match(FIGURATIVE)![0]}"`);
    assert.deepEqual(bad, []);
  });
});

describe('9. the lab’s CURRENT words, pinned: a content.ts change re-checks this wiring', () => {
  const src = LAB_LESSONS.flanger.steps ?? [];
  it('the six DOs as content.ts has them', () => {
    assert.deepEqual(src.map((s: { do: string }) => s.do), [
      'Tap SOURCE if its settings are closed, and pick PINK NOISE. Then tap the play button at the top to play it.',
      'Drag the CENTER slider to its lowest setting, 0.50 ms. Watch OUT and DIPS EVERY. Then drag the CENTER slider to its highest, 5.0 ms.',
      'Drag the CENTER slider back to 2.0 ms. Then tap SWEEP if its settings are closed, and in the DEPTH row pick 30%. Watch the COPY DELAY graph. Then pick 90%.',
      'Tap FDBK and pick 0% from its row of settings. Then tap MIX and pick 100%. Watch OUT. Then pick 50% EVEN.',
      'Tap FDBK and pick 70% METALLIC from its row of settings. Watch OUT. Then pick 40%.',
      'Tap SWEEP if its settings are closed, and in the RATE row pick 5 Hz WARBLE. Watch the COPY DELAY graph. Then pick 0.2 Hz JET.',
    ]);
  });
  it('the NOTICEs as content.ts has them', () => {
    assert.deepEqual(src.map((s: { notice: string }) => s.notice), [
      'On OUT, the bold line dips far below the dotted IN LEVEL line, at evenly spaced frequencies. The whole row of dips slowly squeezes together and stretches apart: you hear a slow whoosh.',
      'At CENTER 0.50 ms, only one to three wide dips fit on OUT, and DIPS EVERY reads 1404 to 3478 Hz. At CENTER 5.0 ms, the dips are close together, and DIPS EVERY reads 140 to 348 Hz.',
      'On DEPTH 30%, the delay swings from 1.49 to 2.51 ms: the comb and the sound change only a little. On DEPTH 90%, the delay swings from 0.47 to 3.53 ms: the comb moves far, and the jet sounds bigger.',
      'At MIX 100%, the bold line lies on the dotted IN LEVEL line: on headphones, nothing is canceled. At MIX 50% EVEN, the dips are back, and each dip reaches the bottom: those frequencies cancel fully.',
      'On FDBK 70% METALLIC, the tops between the dips rise above the dotted IN LEVEL line, narrow like spikes, and ring like metal. No dip reaches the bottom. On FDBK 40%, the tops are lower and wider.',
      'At RATE 5 Hz WARBLE, the COPY DELAY swings are close together, and the comb on OUT moves too fast to follow: you hear a wobble. At RATE 0.2 Hz JET, one swing takes 5 seconds: you hear a long whoosh.',
    ]);
  });
  it('the WHYs as content.ts has them', () => {
    assert.deepEqual(src.map((s: { why: string }) => s.why), [
      'Each dip is a frequency where the late copy is exactly opposite the original sound, so the two cancel. The copy’s delay keeps changing, so the dips keep moving. That slow whoosh is called the jet.',
      'In Hz, the dips are 1000 ÷ the delay in ms apart. A short delay spreads the dips far apart. A long delay puts the dips close together. CENTER sets the delay that the swing moves around.',
      'DEPTH sets how far the delay swings each way from CENTER. A wider swing moves every dip farther, so the jet sounds bigger. A small swing changes the sound only gently: the dips barely move.',
      'A dip is the copy canceling the original sound. At MIX 100% each ear gets only the copy, so nothing cancels. Use headphones to hear this. Phone speakers mix the two ears’ copies, and those copies cancel each other in places.',
      'FDBK (FEEDBACK) sends the copy around again and again. At the frequencies between the dips, each trip lines up with the one before and adds to it. Those frequencies build up, and the sound rings like struck metal.',
      'RATE sets how many times each second the delay swings. A slow swing moves the dips slowly through the sound, and you hear a long whoosh, called the jet. A fast swing makes a quick wobble, called a warble.',
    ]);
  });
  it('no step needs sound, none sends the learner to LAB NOTES', () => {
    for (const s of src as { needsSound?: boolean; do: string; notice: string; why: string }[]) {
      assert.equal(s.needsSound, undefined);
      assert.doesNotMatch(`${s.do} ${s.notice} ${s.why}`, /LAB NOTES|DESIGNED RESPONSE|caption/);
    }
  });
  it('the lesson rows that changed with the display: the display entry (two graphs to 4000 Hz, IN LEVEL, COPY DELAY, DIPS EVERY, what PINK and WHITE draw, stereo, the MODEL) and FDBK', () => {
    const rows = Object.fromEntries((LAB_LESSONS.flanger.controls ?? []).map((c: { key: string }) => [c.key, c])) as Record<string, { range?: string; definition: string; practical?: string }>;
    assert.deepEqual(Object.keys(rows), ['display', 'rate', 'depth', 'manual', 'feedback', 'mix', 'other_controls']);
    assert.equal(rows.display.definition, 'A model of the flanger at work. IN and OUT are frequency graphs: low frequencies at the left, high at the right, up to 4000 Hz, and height is how loud each frequency is. On OUT, the bold line is the noise coming out, and the dotted line is IN LEVEL: the level going in. Each dip is a frequency the late copy cancels. The dips are evenly spaced, and they squeeze together and stretch apart as the copy’s delay swings.');
    assert.equal(rows.display.practical, 'The COPY DELAY graph shows how late the copy is over the last 10 seconds. The two blue numbers are the shortest and the longest delay. DIPS EVERY shows how far apart the dips are over that swing: 1000 ÷ the delay in ms. Loudness here is counted in each octave (each doubling of frequency), so PINK NOISE draws flat and WHITE NOISE rises to the right. This flanger is stereo; the display draws the left ear’s sound. All of it is worked out from the settings, so it shows with the sound off. LAB NOTES draws the same comb as a curve under DESIGNED RESPONSE.');
    assert.equal(rows.feedback.definition, 'Feeds the delayed copy back into the delay. Positive values make the frequencies between the notches build up each time the copy goes around; −70% HOLLOW sounds hollow only at MIX 100%.');
    // "up to 4000 Hz" and "the last 10 seconds" are the drawing's own scale and span; WHITE NOISE rises 10·log10(f / 1 kHz) dB (3 dB per octave).
    assert.equal(C.FLANGER_F_MAX, 4000);
    assert.equal(C.FLANGER_GRAPH_SPAN_MS, 10000);
    assert.ok(Math.abs(10 * Math.log10(2) - 3.01) < 0.01);
    assert.equal(rows.manual.range, '0.50–5.0 ms · starts at 2.0 ms');
    assert.doesNotMatch(FLANGER_LESSON, /amber trace|dotted line is the input/);
  });
  it('COMMON MISTAKES 3 (the FDBK myth) is the model’s truth: positive FDBK makes the notches SHALLOWER at 50% EVEN', () => {
    assert.equal(LAB_LESSONS.flanger.commonMistakes[2], '“More feedback makes deeper notches.” At 50% EVEN it does the opposite: the notches get shallower, while the frequencies between them build up each time the copy goes around. Pushed far, that turns metallic and tires the ear.');
    assert.ok(dipDb(0.5, 0) < dipDb(0.5, 0.4) && dipDb(0.5, 0.4) < dipDb(0.5, 0.7), 'shallower');
    assert.ok(Math.max(...C.flangerExtremesDb(0.5, 0)) < Math.max(...C.flangerExtremesDb(0.5, 0.4)) && Math.max(...C.flangerExtremesDb(0.5, 0.4)) < Math.max(...C.flangerExtremesDb(0.5, 0.7)), 'the frequencies between build up');
  });
});

// RULE 59: the processor truth sheet. Every number the words quote, re-run from the lab's one model
// (flangerScope.ts), control by control; and the model held to the engine. The sheet itself is in
// Downloads/2026-12-04_FLANGER_GUIDE_EVERY_LINE_GRADED and the header of flangerWalk.ts.
describe('10. the truth sheet: what a flanger does, and every number the words quote', () => {
  /** The engine's flanger, |H(f)|, written out independently (Effects.hpp ModEffect, flanger). */
  const engineMag = (f: number, tauMs: number, mix: number, fb: number) => {
    const th = 2 * Math.PI * f * (tauMs / 1000);
    const zr = Math.cos(th);
    const zi = -Math.sin(th);
    // wet = z / (1 − fb·z)
    const dr = 1 - fb * zr;
    const di = -fb * zi;
    const den = dr * dr + di * di;
    const wr = (zr * dr + zi * di) / den;
    const wi = (zi * dr - zr * di) / den;
    return Math.hypot(1 - mix + mix * wr, mix * wi);
  };
  it('the model is the engine’s law: τ = CENTER + DEPTH·0.85·CENTER·sin(2π·RATE·t), clamped 0.05 to 50 ms; wet = x(t − τ) + FDBK·wet(t − τ); OUT = (1 − MIX)·x + MIX·wet', () => {
    const eng = code('modules/ape-dsp/ios/core/Effects.hpp');
    assert.match(eng, /const double sweepMs = \(mode == Flanger\) \? baseMs \* 0\.85 : 6\.0;/);
    assert.match(eng, /const double dMsL = fx::clampd\(baseMs \+ depth \* sweepMs \* sL, 0\.05, 50\.0\);/);
    assert.match(eng, /buf_\[w_\] = static_cast<float>\(L\[i\] \+ wetL \* fb\);/);
    assert.match(eng, /L\[i\] = static_cast<float>\(L\[i\] \* \(1\.0 - mix\) \+ wetL \* mix\);/);
    assert.match(eng, /lfo_ \+= rate \/ fs_;/);
    assert.equal(C.FLANGER_SWEEP, 0.85);
    assert.deepEqual([C.FLANGER_MIN_MS, C.FLANGER_MAX_MS], [0.05, 50]);
    for (const ctr of CENTERS) for (const d of DEPTHS) for (const ph of [0, 0.7, Math.PI / 2, 3, 4.71]) {
      assert.ok(Math.abs(C.flangerDelayMs(ctr, d, ph) - (ctr + d * 0.85 * ctr * Math.sin(ph))) < 1e-12);
    }
    for (const f of [0, 137, 500, 1234, 3999]) for (const tau of [0.12, 1.15, 2, 8.83]) for (const mix of MIXES) for (const fb of FDBKS) {
      assert.ok(Math.abs(C.flangerMag(f, tau, mix, fb) - engineMag(f, tau, mix, fb)) < 1e-9, `${f} Hz, ${tau} ms, ${mix}, ${fb}`);
    }
    // The engine never clamps a delay this lab reaches (0.12 … 8.83 ms).
    for (const ctr of CENTERS) for (const d of DEPTHS) for (const v of C.flangerDelayRangeMs(ctr, d)) assert.ok(v > C.FLANGER_MIN_MS && v < C.FLANGER_MAX_MS);
  });
  it('the dips: a copy τ late is exactly opposite at 0.5/τ, 1.5/τ, 2.5/τ …, so they are 1000 ÷ τ(ms) Hz apart, evenly spaced (a comb)', () => {
    for (const tau of [0.5, 1.15, 2, 2.85, 5]) {
      const sp = C.flangerDipSpacingHz(tau);
      assert.equal(sp, 1000 / tau);
      for (let k = 0; k < 3; k++) assert.ok(C.flangerMag((k + 0.5) * sp, tau, 0.5, 0) < 1e-9, `the dip at (${k} + 0.5) / τ`);
      for (let k = 0; k < 3; k++) assert.ok(Math.abs(C.flangerMag(k * sp, tau, 0.5, 0) - 1) < 1e-9, `the top at ${k} / τ`);
    }
    // The DIPS EVERY card: "At 2 ms that is 500 Hz."
    assert.equal(C.flangerDipSpacingHz(2), 500);
    assert.match(tour('dipsevery').line, new RegExp(`1000 divided by the delay in ms\\. At a 2 ms delay that is ${C.flangerDipSpacingHz(2)} Hz\\.`));
    // Step 2's WHY: "In Hz, the dips are 1000 ÷ the delay in ms apart."
    assert.match(step('flanger.spacing').why, /^In Hz, the dips are 1000 ÷ the delay in ms apart\./);
  });
  it('DIPS EVERY: "The longest delay gives the smaller number, the shortest delay the bigger one."', () => {
    assert.match(tour('dipsevery').line, /The longest delay gives the smaller number, the shortest delay the bigger one\.$/);
    for (const ctr of CENTERS) for (const d of DEPTHS) {
      const [lo, hi] = C.flangerDelayRangeMs(ctr, d);
      const m = C.flangerDipsText(ctr, d).match(/^(\d+) to (\d+) Hz$/)!;
      assert.deepEqual([Number(m[1]), Number(m[2])], [Math.round(1000 / hi), Math.round(1000 / lo)], `${ctr}, ${d}`);
      assert.ok(Number(m[1]) < Number(m[2]));
    }
  });
  it('the numbers table: COPY DELAY (shortest to longest) and DIPS EVERY (closest to farthest), every CENTER end and DEPTH', () => {
    assert.deepEqual(CENTERS.map((ctr) => DEPTHS.map((d) => `${C.flangerRangeText(ctr, d)} · ${C.flangerDipsText(ctr, d)}`)), [
      ['0.37 to 0.63 ms · 1594 to 2685 Hz', '0.29 to 0.71 ms · 1404 to 3478 Hz', '0.12 to 0.88 ms · 1133 to 8511 Hz'],
      ['1.49 to 2.51 ms · 398 to 671 Hz', '1.15 to 2.85 ms · 351 to 870 Hz', '0.47 to 3.53 ms · 283 to 2128 Hz'],
      ['3.73 to 6.28 ms · 159 to 268 Hz', '2.88 to 7.13 ms · 140 to 348 Hz', '1.18 to 8.83 ms · 113 to 851 Hz'],
    ]);
    // Two decimals rounded from hundredths of a microsecond: 2.875 prints 2.88 on every phone.
    assert.equal(C.flangerDelayRangeMs(5, 0.5)[0], 2.875);
    assert.equal(C.flangerRangeText(5, 0.5), '2.88 to 7.13 ms');
  });
  it('the ranges the words quote: 1.15 to 2.85 ms (the RANGE card: the opening values), 1.49 and 2.51, then 0.47 and 3.53 (step 3, at CENTER 2.0, small then large)', () => {
    assert.match(tour('range').line, new RegExp(`such as ${C.flangerRangeText(2, 0.5)}, are the shortest and the longest delay`));
    assert.equal(C.flangerRangeText(START.center as number, START.depth as number), '1.15 to 2.85 ms', 'the example is the page’s opening values');
    // rules 73/74 (owner 2026-12-06): each setting named in full ("On DEPTH 30%"), and each half says what is heard.
    assert.match(step('flanger.depth').notice, new RegExp(`^On DEPTH 30%, the delay swings from ${C.flangerRangeText(2, 0.3)}: the comb and the sound change only a little\\. On DEPTH 90%, the delay swings from ${C.flangerRangeText(2, 0.9)}: the comb moves far, and the jet sounds bigger\\.$`));
    assert.deepEqual([between(2, 0.3), between(2, 0.9)], ['1.49 and 2.51 ms', '0.47 and 3.53 ms']);
    assert.deepEqual([C.flangerRangeText(2, 0.3), C.flangerRangeText(2, 0.9)], ['1.49 to 2.51 ms', '0.47 to 3.53 ms']);
  });
  it('DIPS EVERY the words quote: 1404 to 3478 Hz at 0.50 ms, 140 to 348 Hz at 5.0 ms (step 2, DEPTH 50%); "only one to three wide dips" against "close together"', () => {
    assert.match(step('flanger.spacing').notice, new RegExp(`At CENTER 0\\.50 ms, only one to three wide dips fit on OUT, and DIPS EVERY reads ${C.flangerDipsText(0.5, 0.5)}\\. At CENTER 5\\.0 ms, the dips are close together, and DIPS EVERY reads ${C.flangerDipsText(5, 0.5)}\\.`));
    assert.deepEqual([C.flangerDipsText(0.5, 0.5), C.flangerDipsText(5, 0.5)], ['1404 to 3478 Hz', '140 to 348 Hz']);
    /** How many dips ((k + 0.5) / τ) fall inside the 0 … 4000 Hz graph for a copy τ late. */
    const count = (tau: number) => {
      let n = 0;
      for (let k = 0; ((k + 0.5) * 1000) / tau <= C.FLANGER_F_MAX; k++) n++;
      return n;
    };
    const [a5, b5] = C.flangerDelayRangeMs(0.5, 0.5);
    const [a50, b50] = C.flangerDelayRangeMs(5, 0.5);
    assert.deepEqual([count(a5), count(b5)], [1, 3], 'at 0.50 ms: one dip at the shortest delay, three at the longest');
    for (let i = 0; i <= 100; i++) {
      const n = count(a5 + ((b5 - a5) * i) / 100);
      assert.ok(n >= 1 && n <= 3, `at 0.50 ms the comb never holds ${n} dips`);
    }
    assert.deepEqual([count(a50), count(b50)], [12, 29], 'at 5.0 ms: twelve to twenty-nine, close together');
  });
  it('the tops and dips against IN LEVEL (dB): the table, and the brute-force extremes over one comb period', () => {
    const brute = (mix: number, fb: number) => {
      let lo = Infinity;
      let hi = -Infinity;
      for (let i = 0; i <= 4000; i++) {
        const v = 20 * Math.log10(Math.max(engineMag((500 * i) / 4000, 2, mix, fb), 1e-5));
        lo = Math.min(lo, v);
        hi = Math.max(hi, v);
      }
      return [hi, lo];
    };
    const r1 = (x: number) => Math.round(x * 10) / 10;
    const table = MIXES.map((mix) => FDBKS.map((fb) => C.flangerExtremesDb(mix, fb).map((v: number) => r1(Math.max(v, -99)))));
    assert.deepEqual(table, [
      [[0, -99], [2.5, -16.9], [6.7, -13.7], [-2, 1.3]],
      [[0, 0], [4.4, -2.9], [10.5, -4.6], [-4.6, 10.5]],
    ]);
    for (const mix of MIXES) for (const fb of FDBKS) {
      const [hi, lo] = brute(mix, fb);
      const [even, odd] = C.flangerExtremesDb(mix, fb);
      assert.ok(Math.abs(hi - Math.max(even, odd)) < 0.01 && Math.abs(Math.max(lo, -99) - Math.max(Math.min(even, odd), -99)) < 0.5, `${mix}, ${fb}`);
    }
  });
  it('the dB scale: +20 at the top, −20 at the floor, a grid line at −10; the tallest top any setting makes (+10.5 dB) stays clear of the top 6 dB', () => {
    assert.deepEqual([C.FLANGER_DB_TOP, C.FLANGER_DB_FLOOR, C.FLANGER_DB_GRID], [20, -20, -10]);
    let tallest = -Infinity;
    for (const mix of MIXES) for (const fb of FDBKS) tallest = Math.max(tallest, ...C.flangerExtremesDb(mix, fb));
    assert.ok(Math.abs(tallest - 10.46) < 0.01);
    assert.ok(tallest < C.FLANGER_DB_TOP - 6);
  });
  it('step 1 at the opening values: the dips go far below IN LEVEL (−16.9 dB); step 4: a full cancel at FDBK 0%, MIX 50% EVEN reaches the floor; MIX 100% with FDBK 0% lies right on IN LEVEL, DIPS NONE', () => {
    assert.ok(dipDb(0.5, 0.4) < -15);
    assert.match(step('flanger.play').notice, /the bold line dips far below the dotted IN LEVEL line, at evenly spaced frequencies/);
    assert.ok(dipDb(0.5, 0) < C.FLANGER_DB_FLOOR, 'each dip reaches the bottom of the graph');
    assert.deepEqual(C.flangerExtremesDb(1, 0).map((v: number) => Math.abs(v) < 1e-9), [true, true], 'right on IN LEVEL');
    assert.equal(C.flangerHasNoDips(1, 0), true);
    for (const [mix, fb] of [[0.5, 0], [1, 0.4], [1, -0.7], [0.5, -0.7]]) assert.equal(C.flangerHasNoDips(mix, fb), false, `${mix}, ${fb}`);
    assert.match(step('flanger.wet').notice, /^At MIX 100%, the bold line lies on the dotted IN LEVEL line: on headphones, nothing is canceled\. At MIX 50% EVEN, the dips are back, and each dip reaches the bottom: those frequencies cancel fully\.$/);
  });
  it('step 5 on PINK NOISE, MIX 50% EVEN: 70% METALLIC tops +6.7 dB "rise above the dotted IN LEVEL line" and get narrow; dips −13.7 dB "no longer reach the bottom"; 40% tops "lower and wider" (+2.5 dB)', () => {
    const [top7, dip7] = C.flangerExtremesDb(0.5, 0.7);
    assert.ok(top7 > 6.5 && top7 < 6.8, `${top7}`);
    assert.ok(dip7 > C.FLANGER_DB_FLOOR && dip7 < -13.5, `${dip7}`);
    const top4 = C.flangerExtremesDb(0.5, 0.4)[0];
    assert.ok(top4 > 0 && top4 < top7, `40%: ${top4} lower than 70%: ${top7}, still above IN LEVEL`);
    assert.ok(topWidth(0.7) < topWidth(0.4) && topWidth(0.4) < topWidth(0), `${topWidth(0)} → ${topWidth(0.4)} → ${topWidth(0.7)}`);
    assert.match(step('flanger.feedback').notice, /^On FDBK 70% METALLIC, the tops between the dips rise above the dotted IN LEVEL line, narrow like spikes, and ring like metal\. No dip reaches the bottom\. On FDBK 40%, the tops are lower and wider\.$/);
  });
  it('−70% HOLLOW (its own card): on MIX 50% EVEN almost flat, shallow dips (−2.0 dB) where the tops were; on MIX 100% tall tops (+10.5 dB) where the dips were', () => {
    // The tops at positive FDBK stand at k/τ, the dips at (k + 0.5)/τ.
    const tau = 2;
    const sp = C.flangerDipSpacingHz(tau);
    const at = (f: number, mix: number, fb: number) => 20 * Math.log10(C.flangerMag(f, tau, mix, fb));
    for (let k = 1; k < 4; k++) {
      assert.ok(at(k * sp, 0.5, 0.4) > 0, 'a top at k/τ on 40%');
      assert.ok(at((k - 0.5) * sp, 0.5, 0.4) < -16, 'a dip at (k − 0.5)/τ on 40%');
      const shallow = at(k * sp, 0.5, -0.7);
      assert.ok(shallow < 0 && shallow > -3, `on HOLLOW, MIX 50% EVEN: a shallow dip (${shallow}) where the top was`);
      assert.ok(at((k - 0.5) * sp, 0.5, -0.7) > 0 && at((k - 0.5) * sp, 0.5, -0.7) < 2, 'almost flat between');
      assert.ok(at((k - 0.5) * sp, 1, -0.7) > 10, 'on HOLLOW, MIX 100%: a tall top where the dip was');
    }
  });
  it('the FDBK card: on 40% and 70% the tops get taller (0 → +2.5 → +6.7 dB) and narrower; FDBK never deepens the dips at MIX 50% EVEN', () => {
    assert.deepEqual([0, 0.4, 0.7].map((fb) => Math.round(C.flangerExtremesDb(0.5, fb)[0] * 10) / 10), [0, 2.5, 6.7]);
    assert.ok(dipDb(0.5, 0.4) > dipDb(0.5, 0));
    assert.ok(dipDb(0.5, 0.7) > dipDb(0.5, 0.4));
  });
  it('RATE (step 6, the SWEEP card): one swing takes 1 ÷ RATE: 5 seconds at 0.2 Hz JET, so two fit across the 10 s graph; 1 / 2 / 10 / 50 swings', () => {
    assert.equal(1 / 0.2, 5);
    assert.equal(C.FLANGER_GRAPH_SPAN_MS / 1000 / (1 / 0.2), 2);
    // rule 74 (owner 2026-12-06): the NOTICE now says what is heard ("a long whoosh"); the two-swings arithmetic above still holds for the graph.
    assert.match(step('flanger.rate').notice, new RegExp(`At RATE 0\\.2 Hz JET, one swing takes ${1 / 0.2} seconds: you hear a long whoosh\\.$`));
    assert.deepEqual([0.1, 0.2, 1, 5].map((r) => (C.FLANGER_GRAPH_SPAN_MS / 1000) * r), [1, 2, 10, 50]);
    assert.match(tour('graph').line, new RegExp(`over the last ${C.FLANGER_GRAPH_SPAN_MS / 1000} seconds`));
    // At 5 Hz WARBLE each swing still has 10 recorded points (one every 20 ms).
    assert.equal(C.FLANGER_GRAPH_SAMPLES / ((C.FLANGER_GRAPH_SPAN_MS / 1000) * 5), 10);
    assert.equal(C.FLANGER_GRAPH_SPAN_MS / C.FLANGER_GRAPH_SAMPLES, 20);
  });
  it('the COPY DELAY graph: a 0 … 9 ms scale that holds every delay the lab reaches (0.12 … 8.83 ms), whatever the controls', () => {
    assert.deepEqual([C.FLANGER_GRAPH_MIN_MS, C.FLANGER_GRAPH_MAX_MS, C.FLANGER_GRAPH_DIV_MS], [0, 9, 2000]);
    let lo = Infinity;
    let hi = -Infinity;
    for (const ctr of CENTERS) for (const d of DEPTHS) {
      const [a, b] = C.flangerDelayRangeMs(ctr, d);
      lo = Math.min(lo, a);
      hi = Math.max(hi, b);
    }
    assert.ok(Math.abs(lo - 0.1175) < 1e-9 && Math.abs(hi - 8.825) < 1e-9, `${lo} … ${hi}`);
    assert.ok(lo > C.FLANGER_GRAPH_MIN_MS && hi < C.FLANGER_GRAPH_MAX_MS);
  });
  it('CENTER (its card, step 2) and THE COMB MOVES: a longer delay moves the COPY DELAY line higher and puts (pulls) the dips closer together; a shorter one spreads them apart', () => {
    const mid = (ctr: number) => C.flangerDelayMs(ctr, 0.5, 0);
    assert.ok(mid(0.5) < mid(2) && mid(2) < mid(5));
    assert.ok(C.flangerDipSpacingHz(mid(5)) < C.flangerDipSpacingHz(mid(2)) && C.flangerDipSpacingHz(mid(2)) < C.flangerDipSpacingHz(mid(0.5)));
    // Over one swing the spacing tracks the delay the other way, so the comb squeezes and stretches again and again.
    for (let i = 0; i < 36; i++) {
      const p0 = (i / 36) * 2 * Math.PI;
      const p1 = ((i + 1) / 36) * 2 * Math.PI;
      const d0 = C.flangerDelayMs(2, 0.5, p0);
      const d1 = C.flangerDelayMs(2, 0.5, p1);
      if (Math.abs(d1 - d0) > 1e-9) assert.equal(Math.sign(C.flangerDipSpacingHz(d1) - C.flangerDipSpacingHz(d0)), -Math.sign(d1 - d0));
    }
    // DEPTH (its card): on 90% the line swings farthest.
    const swing = (d: number) => C.flangerDelayRangeMs(2, d)[1] - C.flangerDelayRangeMs(2, d)[0];
    assert.ok(swing(0.9) > swing(0.5) && swing(0.5) > swing(0.3));
  });
  it('STEREO (the STEREO card, step 4’s WHY): each ear’s copy swings a quarter of a swing apart (the engine’s right LFO is lfo + 0.25); the two delays are equal only twice a swing ("mostly"); the display draws the left ear; mixing the two cancels in places', () => {
    const eng = code('modules/ape-dsp/ios/core/Effects.hpp');
    assert.match(eng, /const double sL = std::sin\(2\.0 \* fx::kPi \* lfo_\);\s*const double sR = std::sin\(2\.0 \* fx::kPi \* \(lfo_ \+ 0\.25\)\);/);
    assert.match(eng, /L\[i\] = static_cast<float>\(L\[i\] \* \(1\.0 - mix\) \+ wetL \* mix\);\s*R\[i\] = static_cast<float>\(R\[i\] \* \(1\.0 - mix\) \+ wetR \* mix\);/);
    // The display's delay is the LEFT law.
    assert.match(FLOW, /flangerDelayMs\(ctrG\.value, depthG\.value, lfo\.value\)/);
    const tauL = (ph: number) => C.flangerDelayMs(2, 0.5, ph);
    const tauR = (ph: number) => C.flangerDelayMs(2, 0.5, ph + Math.PI / 2);
    let same = 0;
    let crossings = 0;
    let prev = Math.sign(tauL(0) - tauR(0));
    for (let k = 1; k <= 3600; k++) {
      const ph = (k / 3600) * 2 * Math.PI;
      if (Math.abs(tauL(ph) - tauR(ph)) < 0.01) same++;
      const sgn = Math.sign(tauL(ph) - tauR(ph));
      if (sgn !== 0 && prev !== 0 && sgn !== prev) crossings++;
      if (sgn !== 0) prev = sgn;
    }
    assert.ok(same / 3600 < 0.01, `${same}`);
    assert.equal(crossings, 2, 'equal twice in each swing: "mostly at different frequencies"');
    assert.match(tour('stereo').line, /mostly at different frequencies/);
    // At MIX 100%, FDBK 0%, mixing the two ears adds x(t − τL) + x(t − τR): it cancels under 4 kHz most of the swing.
    let cancels = 0;
    for (let k = 0; k < 360; k++) {
      const ph = (k / 360) * 2 * Math.PI;
      const dt = Math.abs(tauL(ph) - tauR(ph)) / 1000;
      if (dt > 0 && 0.5 / dt < C.FLANGER_F_MAX) cancels++;
    }
    assert.ok(cancels / 360 > 0.5, `${cancels}`);
    assert.match(step('flanger.wet').why, /Phone speakers mix the two ears’ copies, and those copies cancel each other in places\.$/);
  });
});

describe('11. the display: one model draws the two frequency graphs, the COPY DELAY graph and its numbers', () => {
  it('the flanger draws in its own flow (FlangerFlow): the LFO at the TRUE rate, nothing slowed', () => {
    assert.match(FLOW, /const lfo = usePhaseClock\(active, rateHz\);/);
    assert.match(FLOW, /const clock = usePhaseClock\(active, 1\);/);
    assert.equal((FLOW.match(/usePhaseClock\(/g) ?? []).length, 2);
    assert.doesNotMatch(FLOW, /Math\.min\(rateHz|lfoVisHz|SLOWED/);
  });
  it('OUT is the engine’s |H(f)| at the delay of this instant, on a STRAIGHT 0 … 4000 Hz scale; IN and IN LEVEL are the source’s own line', () => {
    assert.match(COMB, /const fA = \(FLANGER_F_MAX \* c\) \/ cols;\s*const fB = \(FLANGER_F_MAX \* \(c \+ 1\)\) \/ cols;/);
    assert.match(COMB, /const a = flangerMag\(fA, tau, mix, fb\);/);
    assert.match(COMB, /const tilt = white > 0\.5 \? 10 \* Math\.log10\(fm \/ 1000\) : 0;/);
    // A dip is never lost between two columns: the exact tops and dips inside a column count.
    assert.match(COMB, /const kA = Math\.ceil\(\(2 \* fA \* tau\) \/ 1000\);\s*const kB = Math\.floor\(\(2 \* fB \* tau\) \/ 1000\);/);
    assert.match(COMB, /const even = Math\.abs\(1 - mix \+ mix \/ \(1 - fb\)\);\s*const odd = Math\.abs\(1 - mix - mix \/ \(1 \+ fb\)\);/);
    assert.match(read('src/screens/lab/flangerScope.ts'), /const even = Math\.abs\(1 - mix \+ mix \/ \(1 - fb\)\);\s*const odd = Math\.abs\(1 - mix - mix \/ \(1 \+ fb\)\);/);
    assert.match(FLOW, /const outArea = useDerivedValue\(\s*\(\) => flangerCombPath\(0, outX0, outX1, y0, yTop, yBot, pxPerDb, wh, flangerDelayMs\(ctrG\.value, depthG\.value, lfo\.value\), mixG\.value, fbG\.value\),/);
    assert.match(FLOW, /const refLine = useMemo\(\(\) => flangerCombPath\(2, outX0, outX1, y0, yTop, yBot, pxPerDb, wh, -1, 0, 0\)/);
    assert.match(FLOW, /const pxPerDb = \(yBot - yTop\) \/ \(FLANGER_DB_TOP - FLANGER_DB_FLOOR\);/);
    assert.match(FLOW, /<Path path=\{refLine\} color=\{DIM\} style="stroke" strokeWidth=\{1\} opacity=\{0\.75\}>\s*<DashPathEffect intervals=\{\[2, 3\]\} \/>/);
  });
  it('the COPY DELAY graph is RECORDED: a drawn stretch never changes when a control moves; NOW is the OUT graph’s delay', () => {
    assert.match(FLOW, /const hist = useSharedValue<number\[\]>\(\[\]\);/);
    assert.match(FLOW, /next\.push\(flangerDelayMs\(ctrG\.value, depthG\.value, lfo\.value - turn \* \(nowMs - t\)\)\);\s*next\.shift\(\);/);
    assert.match(FLOW, /const yNow = yOf\(flangerDelayMs\(ctrG\.value, depthG\.value, lfo\.value\)\);/);
    assert.match(FLOW, /const f = \(FLANGER_GRAPH_MAX_MS - tau\) \/ msSpan;/);
    assert.match(FLOW, /const msSpan = FLANGER_GRAPH_MAX_MS - FLANGER_GRAPH_MIN_MS;/);
  });
  it('the numbers beside the graph are the model’s: the range, DIPS EVERY, and DIPS NONE where there are none', () => {
    assert.match(FLOW, /const rangeText = flangerRangeText\(center, depth\);/);
    assert.match(FLOW, /const noDips = flangerHasNoDips\(mix, feedback\);/);
    assert.match(FLOW, /const dipsText = noDips \? 'NONE' : flangerDipsText\(center, depth\);/);
    assert.match(FLOW, /\{noDips \? 'DIPS' : 'DIPS EVERY'\}/);
    assert.match(FLOW, /\{rangeText\}/);
    assert.match(FLOW, /\{dipsText\}/);
    // "The two blue numbers": the range is drawn in the COPY DELAY line's blue.
    assert.match(FLOW, /color: BLUE \}\]\}>\s*\{rangeText\}/);
  });
  it('rule 39: every line, scale and graph is named on the drawing, every label at least 9 pt', () => {
    for (const l of ['COPY DELAY', 'IN LEVEL', 'DIPS = CANCELED HERE', 'MODEL, NOT MEASURED', 'NOW', '"Hz"', '"0 dB"']) assert.ok(FLOW.includes(l), l);
    assert.match(FLOW, /\{`\$\{FLANGER_GRAPH_SPAN_MS \/ 1000\} s AGO`\}/);
    assert.match(FLOW, /text=\{`−\$\{-FLANGER_DB_GRID\} dB`\}/);
    assert.match(FLOW, /\(tall \? \[8, 6, 4, 2\] : \[8, 4\]\)\.map\(\(ms\) => \(/);
    assert.match(FLOW, /\{`\$\{ms\} ms`\}/);
    assert.match(FLOW, /marks\.push\(\{ x, t: `\$\{f \/ 1000\}k` \}\);/);
    for (const m of FLOW.matchAll(/fontSize: ([0-9.]+) \* ts/g)) assert.ok(Number(m[1]) >= 9, `a ${m[1]} pt label`);
    for (const m of FLOW.matchAll(/<GlassText[^>]*\bsize=\{([0-9.]+)\}/g)) assert.ok(Number(m[1]) >= 9, `a ${m[1]} pt glass label`);
  });
});

describe('12. every action a step asks for shows a change (owner 2026-12-04: "always witness something changing")', () => {
  it('step 1: at the opening values the dips reach far under IN LEVEL and the comb swings 351 to 870 Hz', () => {
    assert.ok(dipDb(0.5, 0.4) < -16);
    assert.equal(C.flangerDipsText(2, 0.5), '351 to 870 Hz');
  });
  it('step 2, from the opening values (CENTER 2.0): 0.50 ms and then 5.0 ms each change DIPS EVERY', () => {
    assert.deepEqual([2, 0.5, 5].map((ctr) => C.flangerDipsText(ctr, 0.5)), ['351 to 870 Hz', '1404 to 3478 Hz', '140 to 348 Hz']);
  });
  it('step 3, from where step 2 leaves the lab (CENTER 5.0): 2.0 ms, then DEPTH 30% and 90% each move the COPY DELAY line; it leaves DEPTH on 90%', () => {
    assert.deepEqual([[5, 0.5], [2, 0.5], [2, 0.3], [2, 0.9]].map(([c, d]) => C.flangerRangeText(c, d)), ['2.88 to 7.13 ms', '1.15 to 2.85 ms', '1.49 to 2.51 ms', '0.47 to 3.53 ms']);
    const seq = E.ruleLeaves(step('flanger.depth').done as Rule).filter((r: Rule) => 'param' in r && r.param === 'depth') as { eq: number }[];
    assert.deepEqual(seq.map((r) => r.eq), [0.3, 0.9], 'small, then large');
  });
  it('step 4, from where step 3 leaves the lab (FDBK 40%): FDBK 0%, MIX 100%, then 50% EVEN: three different pictures', () => {
    const pic = (mix: number, fb: number) => `${C.flangerExtremesDb(mix, fb).map((v: number) => Math.round(Math.max(v, -99) * 10) / 10).join(' / ')} · ${C.flangerHasNoDips(mix, fb) ? 'NONE' : 'DIPS EVERY'}`;
    assert.deepEqual([pic(0.5, 0.4), pic(0.5, 0), pic(1, 0), pic(0.5, 0)], ['2.5 / -16.9 · DIPS EVERY', '0 / -99 · DIPS EVERY', '0 / 0 · NONE', '0 / -99 · DIPS EVERY']);
  });
  it('step 5, from where step 4 leaves the lab (FDBK 0%): 70% METALLIC raises the tops 0 → +6.7 dB and lifts the dips off the floor; 40% lowers the tops to +2.5 dB', () => {
    assert.deepEqual([0, 0.7, 0.4].map((fb) => C.flangerExtremesDb(0.5, fb).map((v: number) => Math.round(Math.max(v, -99) * 10) / 10)), [[0, -99], [6.7, -13.7], [2.5, -16.9]]);
  });
  it('step 6, from where step 5 leaves the lab (FDBK 40%, DEPTH 90%): 5 Hz WARBLE packs 50 swings into the graph, 0.2 Hz JET 2; each swing is 0.47 to 3.53 ms tall', () => {
    assert.deepEqual([0.2, 5, 0.2].map((r) => (C.FLANGER_GRAPH_SPAN_MS / 1000) * r), [2, 50, 2]);
    assert.equal(C.flangerRangeText(2, 0.9), '0.47 to 3.53 ms');
  });
});
