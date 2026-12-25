/**
 * Guided walkthrough: the PHASER lab's EXPLORE walk
 * (src/screens/lab/walks/phaserWalk.ts), rebuilt 2026-12-04 to the standard the
 * owner signed off for the Compression lab that day, on the Flanger guide of the
 * same day (builder guide START HERE rows 2 to 9), and pinned to
 * docs/walkthrough/CALLOUT_RULEBOOK.md. The Flanger test
 * (test/walkthroughFlanger_20261129.test.ts) is the model: the same sections,
 * the same numbering. This file was rewritten on 2026-12-04 (the old one pinned
 * the five-step guide, the glass boxes and the SpectrumFlow drawing).
 *
 * What it locks:
 *   • the 17 Tour cards, in screen order, and the six guided steps (content.ts),
 *     word for word, with every house rule the Flanger test checks: the
 *     budgets, no "your" on the walk's own lines, tap words → tap targets, tray
 *     cards name every chip, rule 56 (no location words for a lit part), rule
 *     34 (no figurative verbs), rule 65 (a named part is lit), short forms
 *     written out at first use, "First, …" keep hints;
 *   • the display is the lab's own (fxAnim PhaserFlow): IN and OUT on an OCTAVE
 *     scale, 20 Hz to 20 kHz (marks 100, 1k, 10k and "Hz"), 0 dB and −10 dB on
 *     IN, the dotted IN LEVEL line on OUT under the title DIPS = CANCELED HERE
 *     (FL-04 applies to both labs), and under them the SWEEP graph (where the
 *     middle of the dips is over the last 10 s, NOW at its right edge) with the
 *     SWEEP range and the DIPS count beside it;
 *   • ONE model (phaserScope.ts) is the engine's law (Effects.hpp ModEffect,
 *     phaser): N first-order all-pass stages at one corner
 *     fc = CENTER·2^(2·DEPTH·sin(2π·RATE·t)), the row's previous output fed
 *     back × RES, OUT = ½·original + ½·row (MIX is fixed at 50%);
 *   • the SWEEP key holds RATE and DEPTH (SWEEP) (walk name `depthsweep`); the
 *     RATE row grays at STATIC (SH-64); the soundOffLine is the owner's PS-03;
 *   • CENTER is the page's only slider, whole hertz, resting on 1000 Hz from
 *     950 to 1050;
 *   • the six steps are simulated in order through their done rules, from the
 *     opening values and with controls left wrong;
 *   • section 10 re-runs the truth sheet: every number the words quote.
 * wording updated 2026-12-24, text audit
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

const { PHASER_WALK, PHASER_NEEDS } = await import('../src/screens/lab/walks/phaserWalk.ts');
const { fxWalkFor } = await import('../src/screens/lab/fxWalks.ts');
const { LAB_LESSONS } = await import('../src/features/lab/guidedLessons/content.ts');
const C = await import('../src/screens/lab/phaserScope.ts');
const E = await import('../src/features/lab/walkthrough/evaluate.ts');
const F = await import('../src/features/lab/walkthrough/flow.ts');
const T = await import('../src/features/lab/walkthrough/types.ts');
const RQ = await import('../src/features/lab/walkthrough/requires.ts');
const TT = await import('../src/features/lab/walkthrough/tapTargets.ts');
const TO = await import('../src/features/lab/walkthrough/touch.ts');
const SG = await import('../src/features/lab/walkthrough/segue.ts');
const ST = await import('../src/features/lab/screenGuide/types.ts');
const LS = await import('../src/screens/lab/rack/laneStep.ts');
const { PHASER_SCREEN_GUIDES } = await import('../src/screens/lab/phaserScreenGuides.ts');

const walk = PHASER_WALK!;
type Walk = NonNullable<typeof PHASER_WALK>;
type Step = Walk['steps'][number];
type Rule = NonNullable<Step['done']>;
type State = Record<string, number | string | boolean>;
type View = Parameters<typeof RQ.viewRestore>[0];
const lower = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
const asList = <X,>(a: X | X[] | undefined): X[] => (a == null ? [] : Array.isArray(a) ? a : [a]);
const step = (id: string) => walk.steps.find((s) => s.id === id)!;
const tour = (id: string) => walk.tour.find((c) => c.id === id)!;

const CONFIGS = code('src/screens/lab/fxLabConfigs.tsx');
const PH = CONFIGS.slice(CONFIGS.indexOf('const phaserConfig: FxLabConfig = {'), CONFIGS.indexOf('export const PhaserLabScreen'));
const SCREEN = code('src/screens/lab/FxLabScreen.tsx');
const ANIM = code('src/screens/lab/fxAnim.tsx');
const FLOW = ANIM.slice(ANIM.indexOf('function PhaserFlow('), ANIM.indexOf('function DynamicsFlow('));
const DIPS = ANIM.slice(ANIM.indexOf('function phaserDipsPath('), ANIM.indexOf('function PhaserFlow('));
const CONTENT = code('src/features/lab/guidedLessons/content.ts');
const PHASER_LESSON = CONTENT.slice(CONTENT.indexOf('  phaser: {'), CONTENT.indexOf('  distortion: {'));
/** The spots the phaser drawing registers by name (fxAnim PhaserFlow). */
const PHASER_SPOTS = [...FLOW.matchAll(/useGuideRegion\('(phaser\.[a-z]+)', [a-z]+Ref\)/g)].map((m) => m[1]);

/** The page's controls by walk name (FxLabScreen fxWalkName: short ?? label). */
const PARAMS = [...PH.matchAll(/label: '([^']+)'(?:, short: '([^']+)')?, paramId: P\.(\w+)/g)].map((m) => ({ name: lower(m[2] ?? m[1]), id: m[3] }));
const GROUPS = [...PH.matchAll(/id: '([a-z]+)', label: '[A-Z]+', paramIds: \[([^\]]+)\]/g)].map((m) => ({ id: m[1], members: m[2] }));
const BEZEL = [...PH.matchAll(/\{ k: '([A-Z]+)', paramId: P\.\w+/g)].map((m) => lower(m[1]));
const grouped = (p: { id: string }) => GROUPS.some((g) => g.members.includes(`P.${p.id}`));
/** What each control can reach, read from the source and pinned here. */
const REACH: Record<string, { min: number; max: number } | number[]> = {
  center: { min: 400, max: 2000 },
  stages: [2, 4, 6, 8],
  rate: [0.1, 0.3, 1, 3],
  depthsweep: [0, 0.5, 1],
  res: [0, 0.3, 0.6],
};
/** The values the page opens with. */
const START: State = { center: 1000, stages: 4, rate: 0.3, depthsweep: 0.5, res: 0.3, source: 'pink', playing: false, tempo: 0 };
/** The CENTER fader: log 400 … 2000 Hz, whole hertz, and 950 … 1050 rest on 1000 (fxLabConfigs phaserConfig). */
const centerSnap = (v: number) => (v >= 950 && v <= 1050 ? 1000 : Math.round(v));
const centerAt = (pos: number) => centerSnap(400 * Math.pow(5, Math.max(0, Math.min(1, pos))));
const posOf = (v: number) => Math.log(v / 400) / Math.log(5);
/** Every value the CENTER slider can land on. */
const CENTER_GRID = [...new Set([...Array(16001).keys()].map((i) => centerAt(i / 16000)))].sort((a, b) => a - b);
const range = (a: number, b: number) => [...Array(b - a + 1).keys()].map((i) => a + i);
const STEP_IDS = ['phaser.play', 'phaser.center', 'phaser.stages', 'phaser.res', 'phaser.depth', 'phaser.rate'];
const TOUR_IDS = ['display', 'scales', 'copy', 'inlevel', 'dips', 'graph', 'range', 'dipscount', 'moves', 'readouts', 'center', 'stages', 'sweep', 'rate', 'res', 'src', 'play'];
/** The Tour cards that read the moving dips (they need DEPTH (SWEEP) off STATIC). */
const SWEEP_CARDS = ['graph', 'range', 'moves', 'rate'];
/** The Tour cards that read IN against 0 dB (PINK NOISE's flat line). */
const PINK_CARDS = ['scales', 'inlevel'];
const CENTERS = [400, 1000, 2000];
const STAGES = [2, 4, 6, 8];
const RESES = [0, 0.3, 0.6];
/** Every corner the sweep can reach: CENTER 400 … 2000 Hz, two octaves each way at 100%. */
const CORNERS = [100, 141, 200, 283, 400, 566, 800, 1000, 1414, 2000, 2828, 4000, 5657, 8000];
/** The level OUT draws at f, dB against IN LEVEL (white: the WHITE NOISE tilt PhaserFlow adds). */
const outDb = (f: number, fc: number, n: number, fb: number, white = false) =>
  20 * Math.log10(Math.max(C.phaserMag(f, fc, n, fb), 1e-6)) + (white ? 10 * Math.log10(f / 1000) : 0);
/** The dips OUT draws: the local lows under −6 dB between 20 Hz and 20 kHz, Hz. */
const dipsOnGraph = (fc: number, n: number, fb: number) => {
  const N = 8000;
  const f = (i: number) => C.PHASER_F_MIN * Math.pow(C.PHASER_F_MAX / C.PHASER_F_MIN, i / N);
  const out: number[] = [];
  let prev = outDb(f(0), fc, n, fb);
  let cur = outDb(f(1), fc, n, fb);
  for (let i = 2; i <= N; i++) {
    const nx = outDb(f(i), fc, n, fb);
    if (cur < prev && cur <= nx && cur < -6) out.push(f(i - 1));
    prev = cur;
    cur = nx;
  }
  return out;
};
/** The lowest level OUT reaches, dB against IN LEVEL (with the WHITE NOISE tilt where asked). */
const deepest = (fc: number, n: number, fb: number, white = false) => {
  let lo = Infinity;
  for (let i = 0; i <= 20000; i++) lo = Math.min(lo, outDb(C.PHASER_F_MIN * Math.pow(1000, i / 20000), fc, n, fb, white));
  return lo;
};
/** How far apart two dips are on the octave scale, octaves. */
const gapOct = (fc: number, fb: number) => {
  const d = dipsOnGraph(fc, 4, fb);
  return Math.log2(d[1] / d[0]);
};

describe('0. the page, read from the source', () => {
  it('the Phaser controls by name, the SWEEP group, its chips, opening values, readouts and sources; no MIX key', () => {
    assert.deepEqual(PARAMS.map((p) => p.name), ['center', 'stages', 'rate', 'depthsweep', 'res']);
    assert.deepEqual(GROUPS.map((g) => g.id), ['sweep']);
    assert.equal(GROUPS[0].members.replace(/\s/g, ''), 'P.rateHz,P.depth');
    assert.deepEqual(BEZEL, ['stages', 'center', 'res'], 'the readouts run STAGES · CENTER · RES; SWEEP has none');
    // CENTER: the teaching slider, 400 … 2000 Hz, opening at 1000; 950 … 1050 rest on 1000 (2026-12-04).
    assert.match(PH, /label: 'CENTER', paramId: P\.centerHz, lessonKey: 'center',[\s\S]*?initial: 1000,\s*fader: \{ min: 400, max: 2000, log: true, snap: \(v\) => \(v >= 950 && v <= 1050 \? 1000 : Math\.round\(v\)\), format: \(v\) => `\$\{Math\.round\(v\)\} Hz` \},/);
    assert.deepEqual([950, 999, 1000, 1001, 1050].map(centerSnap), [1000, 1000, 1000, 1000, 1000]);
    assert.deepEqual([400, 949.4, 1050.6, 2000].map(centerSnap), [400, 949, 1051, 2000]);
    assert.match(PH, /label: 'STAGES', paramId: P\.stages, lessonKey: 'stages',\s*choices: \[2, 4, 6, 8\]\.map\(\(s\) => \(\{ label: `\$\{s\}`, value: s \}\)\),\s*initial: 4,/);
    assert.match(PH, /label: 'RATE', paramId: P\.rateHz, lessonKey: 'rate',\s*choices: \[\s*\{ label: '0\.1 Hz', value: 0\.1 \},\s*\{ label: '0\.3 Hz', value: 0\.3 \},\s*\{ label: '1 Hz', value: 1 \},\s*\{ label: '3 Hz', value: 3 \},\s*\],\s*initial: 0\.3,/);
    assert.match(PH, /label: 'DEPTH \(SWEEP\)', paramId: P\.depth, lessonKey: 'depth',\s*choices: \[\s*\{ label: 'STATIC', value: 0 \},\s*\{ label: '50%', value: 0\.5 \},\s*\{ label: '100%', value: 1\.0 \},\s*\],\s*initial: 0\.5,/);
    assert.match(PH, /label: 'RESONANCE', short: 'RES', paramId: P\.modFeedback, lessonKey: 'feedback',\s*choices: \[\s*\{ label: '0%', value: 0 \},\s*\{ label: '30%', value: 0\.3 \},\s*\{ label: '60%', value: 0\.6 \},\s*\],\s*initial: 0\.3,/);
    assert.match(PH, /bezel: \[\s*\{ k: 'STAGES', paramId: P\.stages,[^}]*\},\s*\{ k: 'CENTER', paramId: P\.centerHz,[^}]*\},\s*\{ k: 'RES', paramId: P\.modFeedback,[^}]*\},\s*\],/);
    assert.match(PH, /sources: \[SRC_PINK, SRC_WHITE\]/);
    assert.match(CONFIGS, /const SRC_PINK = \{ label: 'PINK NOISE'/);
    assert.match(CONFIGS, /const SRC_WHITE = \{ label: 'WHITE NOISE'/);
    // The engine's phaser mode, and MIX fixed at 50%: there is no MIX key, so the dips show at every setting.
    assert.match(PH, /fixed: \[\s*\{ paramId: P\.modMode, value: 2 \},\s*\{ paramId: P\.modMix, value: 0\.5 \},\s*\],/);
    assert.equal(C.PHASER_MIX, 0.5);
  });
  it('SH-64 (owner 2026-11-15): at DEPTH (SWEEP) STATIC the RATE row grays with its reason', () => {
    assert.match(PH, /ignoredBy: \(paramId, v\) => \(paramId === P\.rateHz && v\[P\.depth\] <= 0 \? 'nothing moves at STATIC' : undefined\),/);
  });
  it('the display: the lab’s own drawing (PhaserFlow), on the M glass like the Flanger', () => {
    assert.match(PH, /anim: \(v, src\) => \(\{\s*kind: 'phaser',\s*rateHz: v\[P\.rateHz\],\s*depth: v\[P\.depth\],\s*centerHz: v\[P\.centerHz\],\s*stages: v\[P\.stages\],\s*feedback: v\[P\.modFeedback\],\s*spectrum: src\?\.gen\.mode === GEN_MODES\.white \? 'white' : 'pink',/);
    assert.match(SCREEN, /\.\.\.\(config\.labId === 'phaser' \? \{ size: 'M' as const \} : \{\}\),/);
    assert.match(ANIM, /case 'phaser':\s*return \(\s*<PhaserFlow\s*w=\{w\}\s*active=\{active\}\s*label=\{label\}\s*rateHz=\{model\.rateHz\}\s*depth=\{model\.depth\}\s*center=\{model\.centerHz\}\s*feedback=\{model\.feedback\}\s*stages=\{model\.stages\}\s*white=\{model\.spectrum === 'white'\}\s*\/>/);
    assert.doesNotMatch(ANIM, /<SpectrumFlow[^>]*mode="phaser"/, 'the phaser no longer draws in SpectrumFlow');
    assert.match(ANIM, /case 'phaser': return 'PHASER';/);
    assert.doesNotMatch(FLOW, /\bh=\{h\}/, 'PhaserFlow lays itself out from the glass');
    assert.doesNotMatch(PH, /pollGr/, 'nothing measured on this page');
  });
  it('the page’s own lines: PS-03 soundOffLine unchanged (owner 2026-11-15), the caption rewritten for the display', () => {
    assert.match(PH, /soundOffLine: 'Sound off\? OUT shows the dips you would hear: set DEPTH \(SWEEP\) to STATIC, then step STAGES and count them\.',/);
    assert.match(PH, /exploreCaption:\s*'Display: two frequency graphs\. IN is the noise going in; OUT is the noise coming out\. The dotted line on OUT is IN LEVEL, ' \+\s*'for comparison\. Each dip is a frequency the phaser’s shifted copy cancels\. There are only a few dips, one for every two stages, ' \+\s*'and they all move together: that movement is the sound of a phaser\. The SWEEP graph shows the frequency the dips are grouped around, over the last 10 seconds\.',/);
    assert.doesNotMatch(PH, /spectrum going in|UNEVEN notches \(≈/);
    // "the last 10 seconds" is the graph's span.
    assert.equal(C.PHASER_GRAPH_SPAN_MS / 1000, 10);
  });
  it('the walk is registered for the Phaser lab', () => {
    assert.equal(fxWalkFor('phaser'), walk);
    assert.equal(walk.id, 'phaser.explore');
    assert.equal(walk.title, 'PHASER LAB');
    assert.equal(walk.version, 2);
    assert.equal(walk.intro, PHASER_SCREEN_GUIDES.explore.intro, 'the ⓘ guide keeps its own words');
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
  for (const g of PHASER_SPOTS) s.add(g);
  return s;
}
/** …plus what a tap target may name: each options key's chips (the SWEEP tray's RATE and DEPTH (SWEEP) rows), the source chips, GUIDE ME, the ⓘ. */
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
  it('the Try steps are content.ts’s Phaser steps, word for word, each with a unique id', () => {
    const src = LAB_LESSONS.phaser.steps ?? [];
    assert.equal(src.length, 6);
    assert.equal(walk.steps.length, 6, 'stepsWith: one wiring entry per content step');
    walk.steps.forEach((s: Step, i: number) => {
      assert.equal(s.do, src[i].walkDo ?? src[i].do);
      assert.equal(s.notice, src[i].notice);
      assert.equal(s.why, src[i].why);
    });
    assert.deepEqual(walk.steps.map((s: Step) => s.id), STEP_IDS);
  });
  it('every control the opening cards promise has a step: CENTER, STAGES, RES, DEPTH (SWEEP), RATE and the SOURCE', () => {
    const task = (id: string) => {
      const keep = new Set((step(id).keep ?? []).map((k) => JSON.stringify(k.rule)));
      return E.ruleLeaves(step(id).done as Rule).filter((r: Rule) => !keep.has(JSON.stringify(r))).flatMap((r: Rule) => E.ruleParams(r));
    };
    assert.ok(task('phaser.play').includes('source'));
    assert.ok(task('phaser.center').includes('center') && task('phaser.center').includes('depthsweep'));
    assert.deepEqual(task('phaser.stages'), ['stages', 'stages', 'stages', 'stages']);
    assert.ok(task('phaser.res').includes('stages') && task('phaser.res').includes('res'));
    assert.ok(task('phaser.depth').includes('center') && task('phaser.depth').includes('depthsweep'));
    assert.deepEqual(task('phaser.rate'), ['rate', 'rate'], 'step 6 asks for RATE only; DEPTH (SWEEP) off STATIC is a keep');
  });
  it('every anchor, hide and introduce names a real key, readout or spot on this page', () => {
    for (const s of walk.steps) for (const a of [...asList(s.anchor), ...asList(s.noticeAnchor)]) assert.ok(valid.has(a), `${s.id}: ${a}`);
    for (const c of walk.tour) for (const a of [...asList(c.anchor), ...(c.introduces ?? []), ...(c.hide ?? [])]) assert.ok(valid.has(a), `${c.id}: ${a}`);
    for (const a of walk.introduces) assert.ok(valid.has(a), a);
    assert.ok(!valid.has('key:rate') && !valid.has('key:depthsweep') && !valid.has('lane:stages'), 'RATE and DEPTH (SWEEP) live in the SWEEP tray; no lane for a choice key');
  });
  it('every DO step has a done rule; every value equals a real chip value exactly (one named range: step 6’s "off STATIC"), or sits in the slider’s range', () => {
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
          // Exact on a choice key (H4). The one range: step 6's keep, the dips
          // moving (DEPTH (SWEEP) 50% or 100%), which is exactly two chips.
          if ('min' in r) {
            assert.equal(s.id, 'phaser.rate');
            assert.deepEqual(reach.filter((v) => E.leafHolds(r, { [r.param]: v })), [0.5, 1]);
            continue;
          }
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
  it('CENTER: 1000 Hz exactly (the slider rests there from 950 to 1050); the ends 400 and 2000 Hz with a hair inside each (≤ 404, ≥ 1980) so a finger reaches them', () => {
    const accepts = (r: Rule) => CENTER_GRID.filter((v) => E.leafHolds(r, { center: v }));
    const leaves = (id: string) => E.ruleLeaves(step(id).done as Rule).filter((r: Rule) => 'param' in r && r.param === 'center') as Rule[];
    assert.deepEqual(STEP_IDS.map((id) => leaves(id).map((l) => accepts(l))), [[[1000]], [range(1980, 2000), range(400, 404)], [], [range(400, 404)], [[1000]], []]);
    // The slider's ends and its resting place, as the grid has them.
    assert.equal(CENTER_GRID[0], 400);
    assert.equal(CENTER_GRID[CENTER_GRID.length - 1], 2000);
    // The snap acts before the rounding, so 949.5 … 949.99 still print 950 and 1050.01 … 1050.49 print 1050: nothing in between but 1000.
    assert.deepEqual(CENTER_GRID.filter((v) => v > 950 && v < 1050), [1000], 'the slider rests on 1000 for 950 … 1050');
    assert.ok(CENTER_GRID.includes(949) && CENTER_GRID.includes(1051));
    // Step 2's "its highest setting, 2000 Hz" and "its lowest, 400 Hz" are the slider's two ends.
    assert.match(step('phaser.center').do, /to its highest setting, 2000 Hz\. Watch OUT\. Then drag the CENTER slider to its lowest, 400 Hz\.$/);
  });
  it('CENTER’s − / + reach 1000 Hz exactly from either side, and both ends (the lane formats its argument, laneStep walks the readout)', () => {
    assert.match(SCREEN, /format: \(pos\) => s\.format\(faderVal\(s, pos\)\),/);
    assert.match(SCREEN, /return s\.snap \? s\.snap\(v\) : v;/);
    const fmt = (pos: number) => `${Math.round(centerAt(pos))} Hz`;
    const walkFrom = (start: number, dir: -1 | 1) => {
      let p = posOf(start);
      const stops: number[] = [];
      for (let i = 0; i < 200; i++) {
        p = posOf(centerAt(LS.laneStepValue(p, dir, fmt)));
        stops.push(centerAt(p));
        if (dir < 0 ? p <= 0 : p >= 1) break;
      }
      return stops;
    };
    for (const [start, dir] of [[2000, -1], [400, 1], [900, 1], [1100, -1], [1500, -1], [700, 1]] as const) {
      const stops = walkFrom(start, dir);
      assert.ok(stops.includes(1000), `from ${start} Hz: no stop on 1000: ${stops.join(' ')}`);
    }
    assert.ok(walkFrom(1000, 1).some((v) => v >= 1980), '+ from 1000 reaches the top');
    assert.ok(walkFrom(2000, -1).some((v) => v <= 404), '− from 2000 reaches the bottom');
  });
  it('no step waits on NEXT on a phone: every NOTICE is on the display (no needsSound)', () => {
    assert.deepEqual(walk.steps.filter((s) => s.needsSound).map((s) => s.id), []);
    assert.deepEqual((LAB_LESSONS.phaser.steps ?? []).filter((s: { needsSound?: boolean }) => s.needsSound).length, 0);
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
    // Every line over its budget, listed at once (not only the first).
    const over: string[] = [];
    for (const s of walk.steps) {
      if (s.do.length > T.WALK_BUDGET.do) over.push(`${s.id} DO ${s.do.length}`);
      if (s.notice.length > T.WALK_BUDGET.notice) over.push(`${s.id} NOTICE ${s.notice.length}`);
      if (s.why.length > T.WALK_BUDGET.why) over.push(`${s.id} WHY ${s.why.length}`);
    }
    for (const c of walk.tour) if (c.line.length > T.WALK_BUDGET.tourLine) over.push(`tour.${c.id} ${c.line.length}`);
    assert.deepEqual(over, []);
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
  it('rule 58: plain words, never slang for what the phaser does; no arrows; whole sentences', () => {
    for (const t of allTexts()) {
      assert.doesNotMatch(t.text, /\bburst\b/i, t.id);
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
    assert.match(tour('src').line, /Noise has every frequency, so every dip is heard and shown\.$/);
    assert.match(tour('sweep').line, /On 100% the SWEEP line and the sound sweep farthest\.$/);
  });
  it('rule 56: no location words for a part the card lights ("on the right", "at the top of the graph", "below"); a level against the dotted IN LEVEL line is not a location', () => {
    const WHERE = /\b(on the (left|right)|at the (top|bottom)|above|below|underneath)\b/i;
    // "above / under / below it", "… the (dotted IN LEVEL) line" and "… IN LEVEL" compare a LEVEL with IN LEVEL (louder, quieter).
    const LEVEL = /\b(above|under|below) (it|the dotted IN LEVEL line|the line|IN LEVEL)\b/gi;
    const clean = (t: string) => t.replace(/the play button at the top/g, '').replace(LEVEL, '');
    for (const c of walk.tour) assert.doesNotMatch(clean(c.line), WHERE, c.id);
    for (const s of walk.steps) for (const t of [s.do, s.notice]) assert.doesNotMatch(clean(t), WHERE, s.id);
    // The one "the line" the exemption covers is the dotted IN LEVEL line named earlier in the same NOTICE.
    assert.match(step('phaser.res').notice, /touches the dotted IN LEVEL line, .* that top is clearly above the line,/);
  });
  it('the walk’s own lines never point at a LAB NOTES part (it sits under the card), nor at the old drawing (amber trace, dotted input line, spectrum analyzer)', () => {
    for (const t of allTexts()) assert.doesNotMatch(t.text, /LAB NOTES|DESIGNED RESPONSE|caption/i, t.id);
    for (const t of allTexts()) assert.doesNotMatch(t.text, /amber|\btrace\b|dotted input|input line|spectrum|analy[sz]er/i, t.id);
  });
  it('RATCHET (rule 41): the walk lights the drawing’s own named spots, never glass fractions', () => {
    assert.equal(walk.glass, undefined, 'no glass boxes: they drift on other screen sizes');
    assert.deepEqual(PHASER_SPOTS, ['phaser.wave', 'phaser.in', 'phaser.out', 'phaser.graph', 'phaser.dips']);
    const all = [...walk.tour.flatMap((c) => [...asList(c.anchor), ...(c.hide ?? [])]), ...walk.steps.flatMap((s) => [...asList(s.anchor), ...asList(s.noticeAnchor)])];
    for (const a of all) assert.doesNotMatch(a, /^(glass|well):/, a);
    for (const a of all.filter((x) => /^phaser\./.test(x))) assert.ok(PHASER_SPOTS.includes(a), `${a} is not registered`);
    // Each spot is a View the drawing measures (a ref on a real box).
    for (const r of ['waveRef', 'inRef', 'outRef', 'graphRef', 'dipsRef']) assert.match(FLOW, new RegExp(`<View ref=\\{${r}\\} collapsable=\\{false\\}`), r);
  });
});

describe('3. tour: one card per thing on screen, in screen order', () => {
  const controlOf = (a: string) => (a === 'play' ? 'play' : a.replace(/^(key|lane|chip):/, ''));
  const LABEL: Record<string, RegExp> = { center: /CENTER/, stages: /STAGES/, sweep: /SWEEP/, res: /\bRES\b/, src: /SOURCE/, play: /play button/, display: /display/i };
  const word = (a: string) => LABEL[a === 'display' ? 'display' : controlOf(a.replace(/^bezel:/, ''))] ?? /$^/;
  it('every dock key, every readout and the display is introduced, each by a card that names it', () => {
    const need = ['display', 'play', 'lane:center', 'key:center', 'key:stages', 'key:sweep', 'key:res', 'key:src', ...BEZEL.map((b) => `bezel:${b}`)];
    assert.deepEqual([...walk.introduces].sort(), [...need].sort());
    for (const a of walk.introduces) {
      const ok = walk.tour.some((c) => (c.introduces ?? []).includes(a) && word(a).test(c.line));
      assert.ok(ok, `${a}: no card names it`);
    }
  });
  it('screen order: the two frequency graphs, their scales and lines, the SWEEP graph and its numbers, the readouts, then one card per dock control in dock order, then play', () => {
    assert.deepEqual(walk.tour.map((c) => c.id), TOUR_IDS);
    const cards = walk.tour.filter((c) => (c.introduces ?? []).some((a) => /^(key:|lane:|play$)/.test(a)));
    assert.deepEqual(cards.map((c) => controlOf((c.introduces ?? [])[0])), ['center', 'stages', 'sweep', 'res', 'src', 'play']);
    for (const c of walk.tour) {
      assert.ok(!asList(c.anchor).includes('dock'), c.id);
      const controls = [...new Set((c.introduces ?? []).filter((a) => /^(key:|lane:|chip:|play$)/.test(a)).map(controlOf))];
      assert.ok(controls.length <= 1, `${c.id} introduces ${controls.length} controls`);
    }
  });
  it('the readouts card names them in the bezel’s own order: STAGES, CENTER, RES', () => {
    const line = tour('readouts').line;
    assert.ok(line.indexOf('STAGES') < line.indexOf('CENTER') && line.indexOf('CENTER') < line.indexOf('RES'));
    assert.deepEqual(tour('readouts').introduces, ['bezel:stages', 'bezel:center', 'bezel:res']);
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
      // SWEEP: DEPTH then SWEEP: RATE are two rows of ONE tray (rule 64: each row's fact its own card).
      // The RATE card re-pulses SWEEP only while the tray is closed ("tap SWEEP if they are closed"); see below.
      if (walk.tour[i - 1].id === 'sweep' && walk.tour[i].id === 'rate') continue;
      if (a) assert.notEqual(action(walk.tour[i]), a, `${walk.tour[i - 1].id} → ${walk.tour[i].id}`);
    }
  });
  it('the RATE card asks for nothing new while the SWEEP tray the card before it opened is still open', () => {
    assert.deepEqual(tour('rate').tapTargets, ['key:sweep']);
    assert.match(tour('rate').line, /\(tap SWEEP if they are closed\)/);
    const pulse = (tray: string | null) => TT.pulseTargets(['key:sweep'], { walk, rule: undefined, keep: [], state: { ...START }, used: new Set<string>(), tray }, () => true);
    assert.deepEqual(pulse('sweep'), [], 'the tray is open: no pulse');
    assert.deepEqual(pulse(null), ['key:sweep'], 'the tray is closed: SWEEP pulses');
    assert.deepEqual(pulse('res'), ['key:sweep'], 'another key’s tray is open: SWEEP pulses');
  });
  it('the connection: each control card lights its readout (where it has one) and the part of the display it changes', () => {
    const lit = (id: string) => asList(tour(id).anchor) as string[];
    assert.ok(lit('center').includes('bezel:center') && lit('center').includes('phaser.graph') && lit('center').includes('phaser.out'), 'CENTER → CENTER, the SWEEP graph and OUT');
    assert.ok(lit('stages').includes('bezel:stages') && lit('stages').includes('phaser.out') && lit('stages').includes('phaser.dips'), 'STAGES → STAGES, OUT and DIPS');
    assert.ok(lit('sweep').includes('key:sweep') && lit('sweep').includes('phaser.graph'), 'SWEEP (DEPTH) → SWEEP and the graph');
    assert.ok(lit('rate').includes('key:sweep') && lit('rate').includes('phaser.graph'), 'RATE → the SWEEP key and the graph');
    assert.ok(lit('res').includes('bezel:res') && lit('res').includes('phaser.out'), 'RES → RES and OUT');
    assert.ok(lit('src').includes('phaser.in'), 'SOURCE → IN');
    assert.ok(lit('play').includes('phaser.in') && lit('play').includes('phaser.out'), 'PLAY → IN and OUT');
    assert.ok(lit('moves').includes('phaser.out') && lit('moves').includes('phaser.graph'), 'THE DIPS MOVE → OUT and the graph that moves them');
    assert.ok(lit('dipscount').includes('phaser.dips') && lit('dipscount').includes('phaser.out'), 'DIPS → the count and OUT');
    for (const s of walk.steps) assert.ok(asList(s.anchor).some((a) => /^phaser\./.test(a)), `${s.id}: no part of the display`);
  });
  it('RATCHET (rule 65): every control or part a line names is lit with it', () => {
    const NAMED: [RegExp, string[]][] = [
      [/\bSWEEP (graph|line)\b|\bthe graph’s\b|\bacross the graph\b/, ['phaser.graph']],
      [/\bblue numbers\b/, ['phaser.graph']],
      [/\bNOW\b/, ['phaser.graph']],
      [/\bDIPS\b/, ['phaser.dips']],
      [/\bbold line\b/, ['phaser.out', 'phaser.wave']],
      [/\bdotted\b|\bIN LEVEL\b/, ['phaser.out', 'phaser.wave']],
      [/\bon OUT\b|\bOn OUT\b|\bOUT shows\b|\bbottom of the graph\b|\breach the bottom\b/, ['phaser.out', 'phaser.wave']],
      [/\bon IN\b|\bOn IN\b/, ['phaser.in', 'phaser.wave']],
    ];
    const bad: string[] = [];
    const check = (id: string, text: string, lit: string[]) => {
      for (const [re, any] of NAMED) if (re.test(text) && !any.some((a) => lit.includes(a))) bad.push(`${id}: names ${re} but lights ${lit.join(', ')}`);
    };
    for (const c of walk.tour.filter((x) => x.id !== 'readouts')) check(`tour.${c.id}`, c.line, asList(c.anchor) as string[]);
    for (const s of walk.steps) check(`${s.id}.notice`, s.notice, asList(s.noticeAnchor ?? s.anchor) as string[]);
    assert.deepEqual(bad, []);
    // The IN LEVEL card names the 0 dB mark on IN: IN is lit with OUT.
    assert.deepEqual(tour('inlevel').anchor, ['phaser.out', 'phaser.in']);
  });
  it('a NOTICE lights only the drawing, a setting readout, and a control only where the NOTICE names it (rule 65; nothing here is measured)', () => {
    // 2026-12-04 (readers' pass): step 2's NOTICE says "the dips move only when you drag CENTER", so it lights
    // the CENTER slider and its readout with OUT, and no longer the SWEEP graph it stopped naming.
    const names = (s: { notice: string }, a: string) => a === 'lane:center' && /\bdrag CENTER\b/.test(s.notice);
    for (const s of walk.steps) {
      const n = asList(s.noticeAnchor ?? s.anchor) as string[];
      assert.ok(n.some((a) => /^phaser\./.test(a)), `${s.id}: no part of the drawing`);
      assert.ok(n.every((a) => /^phaser\.(wave|in|out|graph|dips)$|^bezel:(stages|center|res)$/.test(a) || names(s, a)), `${s.id}: ${n.join(', ')}`);
    }
    assert.deepEqual(step('phaser.center').noticeAnchor, ['lane:center', 'bezel:center', 'phaser.out']);
    assert.doesNotMatch(step('phaser.center').notice, /\bSWEEP\b/);
  });
  it('touch lights: RATE and DEPTH (SWEEP) light the SWEEP key; play and the source their own; every control lights the display', () => {
    assert.equal(TO.paramControl(walk, 'rate'), 'sweep');
    assert.equal(TO.paramControl(walk, 'depthsweep'), 'sweep');
    assert.equal(TO.paramControl(walk, 'source'), 'src');
    assert.equal(TO.paramControl(walk, 'playing'), 'play');
    for (const c of ['lane:center', 'key:center', 'key:stages', 'key:sweep', 'key:res', 'key:src', 'play']) {
      assert.ok(TO.watchSpots(walk, c).some((a: string) => /^phaser\./.test(a)), `${c}: no watch spot on the display`);
    }
    assert.deepEqual(TO.watchSpots(walk, 'key:sweep'), ['phaser.graph']);
    assert.deepEqual(TO.watchSpots(walk, 'key:stages'), ['bezel:stages', 'phaser.out', 'phaser.dips']);
  });
});

describe('3b. one thing at a time (rule 40), each new thing explained the first time it is seen (rule 62)', () => {
  const at = (id: string) => walk.tour.findIndex((c) => c.id === id);
  it('the frequency-graph cards light only the two graphs and hide the SWEEP graph, until the graph’s own card', () => {
    for (const id of ['display', 'scales']) assert.equal(tour(id).anchor, 'phaser.wave', id);
    for (const id of ['copy', 'dips']) assert.equal(tour(id).anchor, 'phaser.out', id);
    for (const id of ['display', 'scales', 'copy', 'inlevel', 'dips']) assert.deepEqual(tour(id).hide, ['phaser.graph'], id);
    assert.equal(tour('graph').anchor, 'phaser.graph');
    assert.equal(at('graph'), 5);
    for (const c of walk.tour.slice(5)) assert.equal(c.hide, undefined, `${c.id}: hides nothing`);
  });
  it('rule 55: the reference point before the change: the graphs, their scales, the copy, IN LEVEL, then the dips read against it; the graph, its range, the count, then the movement', () => {
    for (const [a, b] of [['display', 'scales'], ['scales', 'copy'], ['copy', 'inlevel'], ['inlevel', 'dips'], ['dips', 'graph'], ['graph', 'range'], ['range', 'dipscount'], ['dipscount', 'moves']]) assert.ok(at(a) < at(b), `${a} before ${b}`);
    assert.equal(tour('display').line, 'On the display, noise (a steady hiss) goes IN, through the PHASER, and OUT. IN and OUT are each a frequency graph: low (deep) frequencies at the left, high (bright) ones at the right.');
    assert.match(tour('graph').line, /the frequency the dips are grouped around, in Hz, from 10 s AGO \(10 seconds ago\) to NOW\. Higher on the graph means a higher frequency\./);
    // The dips card reads the bold line against IN LEVEL: the dotted line is named first.
    assert.ok(walk.tour.slice(0, at('dips')).some((c) => /\bIN LEVEL\b/.test(c.line)));
  });
  it('the SCALES card (rule 64, a new fact its own card): the marks, Hz and dB written out and explained; it needs PINK NOISE (0 dB is the loudness going in)', () => {
    assert.equal(tour('scales').line, 'The frequency marks are 100, 1k (1000) and 10k (10,000) Hz (hertz: vibrations each second). Height is how loud a frequency is: 0 dB (decibels) is the loudness going in, and −10 dB is quieter.');
    assert.equal(tour('scales').title, 'THE SCALES');
    assert.deepEqual(tour('scales').requires, [PHASER_NEEDS.pink]);
    // The drawing marks 100, 1k and 10k with "Hz" after the first mark, 0 dB and −10 dB (PhaserFlow);
    // PINK NOISE draws IN flat on 0 dB; WHITE NOISE is tilted, crossing 0 dB at 1 kHz.
    assert.match(FLOW, /\[100, '100'\],\s*\[1000, '1k'\],\s*\[10000, '10k'\],/);
    assert.match(FLOW, /\.filter\(\(m\) => m\.t === '100'\)[\s\S]*?text="Hz"/);
    assert.ok(FLOW.includes('text="0 dB"'));
    assert.match(FLOW, /text=\{`−\$\{-PHASER_DB_GRID\} dB`\}/);
    assert.equal(C.PHASER_DB_GRID, -10);
    assert.match(DIPS, /const tilt = white > 0\.5 \? 10 \* Math\.log10\(fm \/ 1000\) : 0;/);
    assert.ok(Math.abs(10 * Math.log10(20000 / 1000)) > 6, 'WHITE NOISE’s line is far off 0 dB at the edges');
  });
  it('rule 54: the cards say the sound AND the picture', () => {
    assert.match(tour('copy').line, /The bold line on OUT is the original sound plus that copy\./);
    assert.match(tour('dips').line, /At a few frequencies the shifted copy is exactly opposite the original sound: one pushes as the other pulls\. There the two cancel, and the bold line on OUT dips\./);
    assert.match(tour('inlevel').line, /Where the bold line is under IN LEVEL, that frequency is now quieter\. Above IN LEVEL, it is louder\./);
    assert.equal(tour('moves').line, 'As the SWEEP line goes up, all the dips on OUT move together toward the high frequencies, and you hear the sound sweep up. As the SWEEP line comes down, the dips and the sound sweep down.');
  });
  it('each new thing is explained the first time it is seen: the copy and its stages, Hz and dB, IN LEVEL, the notch, the SWEEP graph, DIPS', () => {
    const firstWith = (re: RegExp) => walk.tour.find((c) => re.test(c.line))!;
    assert.equal(firstWith(/\bcopy\b/i).id, 'copy');
    assert.match(firstWith(/\bcopy\b/i).line, /^A copy of the sound goes through the phaser’s row of stages\. Each stage shifts the copy’s waves by a different amount at each frequency\./);
    assert.equal(firstWith(/\bstages?\b/i).id, 'copy');
    assert.equal(firstWith(/\bHz\b/).id, 'scales');
    assert.equal(firstWith(/\bdB\b/).id, 'scales');
    assert.equal(firstWith(/\bfrequency graph\b/).id, 'display');
    assert.equal(firstWith(/\bIN LEVEL\b/).id, 'inlevel');
    assert.match(firstWith(/\bIN LEVEL\b/).line, /^The dotted line on OUT is IN LEVEL: how loud the noise was going in, level with 0 dB on IN\./);
    assert.equal(firstWith(/\bdips?\b/).id, 'dips');
    assert.equal(firstWith(/\bnotch\b/).id, 'dips');
    assert.match(firstWith(/\bnotch\b/).line, /Engineers call each dip a notch\.$/);
    // The on-screen name SWEEP: first on the graph card, which says what it shows.
    assert.equal(firstWith(/\bSWEEP\b/).id, 'graph');
    assert.match(firstWith(/\bSWEEP\b/).line, /^The SWEEP graph shows the frequency the dips are grouped around/);
    assert.equal(firstWith(/\bDIPS\b/).id, 'dipscount');
    assert.match(firstWith(/\bDIPS\b/).line, /^DIPS shows how many dips OUT has\./);
  });
});

describe('4. tap targets: named, registered, in word order', () => {
  const ok = tapAnchors();
  const texts = (): { id: string; text: string; taps: string[] }[] => [
    { id: 'intro', text: `${walk.walkIntro!.learn} ${walk.walkIntro!.next}`, taps: walk.introTapTargets ?? [] },
    ...walk.tour.map((c) => ({ id: `tour.${c.id}`, text: c.line, taps: c.tapTargets ?? [] })),
    ...walk.steps.map((s) => ({ id: s.id, text: [...(s.keep ?? []).map((k) => k.hint), s.do].join(' '), taps: s.tapTargets ?? [] })),
    ...walk.tour.flatMap((c) => (c.requires ?? []).map((r) => ({ id: `tour.${c.id}.restore`, text: r.restore, taps: (r.tap ?? []) as string[] }))),
    { id: 'free', text: `${walk.freePlay} ${ST.SCREEN_INTRO_WALK_NOTE}`, taps: walk.freeTapTargets ?? [] },
  ];
  /** The words a target goes by on screen. */
  const WORDS: Record<string, RegExp> = {
    center: /CENTER/, stages: /STAGES|\b[2468]\b/, sweep: /SWEEP|RATE|DEPTH/, rate: /RATE/, depthsweep: /DEPTH/, res: /\bRES\b|\d+%/,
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
    for (const s of walk.steps) assert.equal(TT.laneHintFor(walk, { kind: 'do', at: 0, step: s, n: 1 } as Parameters<typeof TT.laneHintFor>[1], 'center', { ...START, center: 1500 }), null, s.id);
  });
  it('the tour cards pulse their own key; the steps pulse key → chip → next key, the kept values first', () => {
    for (const c of walk.tour.filter((x) => ['center', 'stages', 'sweep', 'res', 'src', 'play'].includes(x.id))) assert.deepEqual(c.tapTargets, (c.introduces ?? []).slice(0, 1), c.id);
    for (const c of walk.tour.filter((x) => !['center', 'stages', 'sweep', 'rate', 'res', 'src', 'play'].includes(x.id))) assert.equal(c.tapTargets, undefined, c.id);
    assert.deepEqual(step('phaser.play').tapTargets, ['lane:center', 'key:stages', 'chip:stages', 'key:sweep', 'chip:depthsweep', 'chip:rate', 'key:res', 'chip:res', 'key:src', 'chip:src', 'play']);
    assert.deepEqual(step('phaser.center').tapTargets, ['key:stages', 'chip:stages', 'key:res', 'chip:res', 'key:sweep', 'chip:depthsweep', 'lane:center']);
    assert.deepEqual(step('phaser.stages').tapTargets, ['key:sweep', 'chip:depthsweep', 'key:stages', 'chip:stages']);
    assert.deepEqual(step('phaser.res').tapTargets, ['lane:center', 'key:src', 'chip:src', 'key:stages', 'chip:stages', 'key:res', 'chip:res']);
    assert.deepEqual(step('phaser.depth').tapTargets, ['lane:center', 'key:sweep', 'chip:depthsweep']);
    assert.deepEqual(step('phaser.rate').tapTargets, ['key:sweep', 'chip:depthsweep', 'chip:rate']);
  });
  const now = (id: string, st: State, tray: string | null = null, blocked?: Record<string, string>) => {
    const s = step(id);
    return TT.pulseTargets(s.tapTargets!, { walk, rule: s.done, keep: (s.keep ?? []).map((k) => k.rule), state: { ...START, ...st }, used: new Set<string>(), tray, blocked }, () => true);
  };
  it('the pulse walks the DO one target at a time (RATE and DEPTH (SWEEP) through the SWEEP tray); a blocked play button (the web) never pulses', () => {
    // Step 1 from the opening values: PINK NOISE is already picked, so play alone pulses.
    assert.deepEqual(now('phaser.play', {}), ['play']);
    assert.deepEqual(now('phaser.play', { source: 'white' }), ['key:src']);
    assert.deepEqual(now('phaser.play', { source: 'white' }, 'src'), ['chip:src']);
    assert.deepEqual(now('phaser.play', { center: 2000 }), ['lane:center'], 'a moved CENTER pulses its slider first');
    assert.deepEqual(now('phaser.play', { stages: 8 }), ['key:stages']);
    assert.deepEqual(now('phaser.play', { stages: 8 }, 'stages'), ['chip:stages']);
    assert.deepEqual(now('phaser.play', { rate: 3 }), ['key:sweep'], 'RATE lives in SWEEP: its key pulses');
    assert.deepEqual(now('phaser.play', { rate: 3 }, 'sweep'), ['chip:rate'], '…then the RATE row in the open tray');
    assert.deepEqual(now('phaser.play', { depthsweep: 0 }, 'sweep'), ['chip:depthsweep']);
    assert.deepEqual(now('phaser.play', { res: 0 }), ['key:res']);
    // Step 2 after step 1: SWEEP and its DEPTH (SWEEP) row, then the slider; a moved STAGES or RES first (its keep).
    assert.deepEqual(now('phaser.center', {}), ['key:sweep']);
    assert.deepEqual(now('phaser.center', {}, 'sweep'), ['chip:depthsweep']);
    assert.deepEqual(now('phaser.center', { depthsweep: 0 }), ['lane:center']);
    assert.deepEqual(now('phaser.center', { depthsweep: 0, stages: 8 }), ['key:stages']);
    assert.deepEqual(now('phaser.center', { depthsweep: 0, res: 0.6 }), ['key:res']);
    // Step 3 after step 2 (STATIC, CENTER 400): STAGES; with the dips moving, STATIC first (its keep).
    assert.deepEqual(now('phaser.stages', { depthsweep: 0, center: 400 }), ['key:stages']);
    assert.deepEqual(now('phaser.stages', { depthsweep: 0, center: 400 }, 'stages'), ['chip:stages']);
    assert.deepEqual(now('phaser.stages', { depthsweep: 0.5, center: 400 }), ['key:sweep']);
    assert.deepEqual(now('phaser.stages', { depthsweep: 0.5, center: 400 }, 'sweep'), ['chip:depthsweep']);
    // Step 4 after step 3 (STAGES 8): STAGES, then RES; with CENTER moved off its lowest, the slider first (its keep).
    assert.deepEqual(now('phaser.res', { depthsweep: 0, center: 400, stages: 8 }), ['key:stages']);
    assert.deepEqual(now('phaser.res', { depthsweep: 0, center: 400, stages: 8 }, 'stages'), ['chip:stages']);
    assert.deepEqual(now('phaser.res', { depthsweep: 0, center: 400, stages: 4 }), ['key:res']);
    assert.deepEqual(now('phaser.res', { depthsweep: 0, center: 1000, stages: 8 }), ['lane:center']);
    // Step 5 after step 4 (CENTER 400, STATIC): the slider to 1000 Hz, then SWEEP and its DEPTH (SWEEP) row.
    assert.deepEqual(now('phaser.depth', { depthsweep: 0, center: 400, res: 0.6 }), ['lane:center']);
    assert.deepEqual(now('phaser.depth', { depthsweep: 0, center: 1000, res: 0.6 }), ['key:sweep']);
    assert.deepEqual(now('phaser.depth', { depthsweep: 0, center: 1000, res: 0.6 }, 'sweep'), ['chip:depthsweep']);
    // Step 6 after step 5 (DEPTH (SWEEP) 100%): SWEEP and its RATE row; at STATIC, the DEPTH (SWEEP) row first (its keep).
    assert.deepEqual(now('phaser.rate', { depthsweep: 1, res: 0.6 }), ['key:sweep']);
    assert.deepEqual(now('phaser.rate', { depthsweep: 1, res: 0.6 }, 'sweep'), ['chip:rate']);
    assert.deepEqual(now('phaser.rate', { depthsweep: 0, res: 0.6 }, 'sweep'), ['chip:depthsweep']);
    assert.deepEqual(now('phaser.play', { center: 2000 }, null, { playing: 'web' }), ['lane:center']);
    assert.deepEqual(now('phaser.play', {}, null, { playing: 'web' }), []);
  });
});

describe('5. the text is always true for what is on screen', () => {
  it('every step and card declares what its words need (an empty list = checked, needs nothing)', () => {
    for (const s of walk.steps) assert.ok(Array.isArray(s.requires), s.id);
    for (const c of walk.tour) assert.ok(Array.isArray(c.requires), c.id);
  });
  const kept = (s: Step) => (s.keep ?? []).map((k) => JSON.stringify(k.rule));
  const K = {
    center1000: JSON.stringify({ param: 'center', near: 1000, tol: 0.5 }),
    center400: JSON.stringify({ param: 'center', max: 404, show: 400 }),
    stages4: JSON.stringify({ param: 'stages', eq: 4 }),
    rate03: JSON.stringify({ param: 'rate', eq: 0.3 }),
    depth50: JSON.stringify({ param: 'depthsweep', eq: 0.5 }),
    still: JSON.stringify({ param: 'depthsweep', eq: 0 }),
    sweeping: JSON.stringify({ param: 'depthsweep', min: 0.5, show: 1 }),
    res30: JSON.stringify({ param: 'res', eq: 0.3 }),
    pink: JSON.stringify({ state: 'source', eq: 'pink' }),
  };
  it('RATCHET (owner 2026-12-04): only step 1, whose DO says to press play, needs it; no step asks for it with a "First, …" line', () => {
    const hasPlaying = (s: Step) => E.ruleLeaves(F.stepRule(s) as Rule).some((r: Rule) => 'state' in r && r.state === 'playing');
    for (const s of walk.steps) assert.equal(hasPlaying(s), s.id === 'phaser.play', `${s.id}: play only where the DO asks for it`);
    for (const s of walk.steps) assert.ok(!(s.requires ?? []).some((r) => E.ruleParams(r.rule).includes('playing')), `${s.id}: no play requirement`);
    for (const s of walk.steps) assert.ok(!(s.keep ?? []).some((k) => /play button/.test(k.hint)), `${s.id}: no "First, tap the play button" line`);
  });
  it('the source: step 1 picks PINK NOISE itself (its DO), so it is not a keep there', () => {
    const usesSource = (id: string) => E.ruleLeaves(F.stepRule(step(id)) as Rule).some((r: Rule) => 'state' in r && r.state === 'source');
    assert.ok(usesSource('phaser.play'));
    assert.ok(!kept(step('phaser.play')).includes(K.pink), 'step 1’s DO picks it: not a keep');
  });
  it('each NOTICE’s numbers hold only at the other controls’ values: kept (asked for only while off) and part of the done rule', () => {
    // Step 1: its NOTICE ("two dips far below", "slowly move") holds at the five opening values.
    // 2026-12-04 (readers' pass): DEPTH (SWEEP) before RATE, since the RATE row is gray on STATIC.
    assert.deepEqual(kept(step('phaser.play')), [K.center1000, K.stages4, K.depth50, K.rate03, K.res30]);
    // Step 2: "the two dips" is STAGES 4; "about 0.4 times and 2.5 times CENTER" is RES 30%'s.
    assert.deepEqual(kept(step('phaser.center')), [K.stages4, K.res30]);
    // Step 3: counting needs the dips held still (PS-03).
    assert.deepEqual(kept(step('phaser.stages')), [K.still]);
    // Step 4: "the dips no longer reach the bottom" holds at the low end of CENTER, where step 2 leaves it.
    assert.deepEqual(kept(step('phaser.res')).slice(0, 1), [K.center400]);
    // Step 5: its ranges hold at CENTER 1000 (asked for in its DO, so judged, not kept).
    assert.deepEqual(step('phaser.depth').keep, [{ rule: { param: 'center', max: 1000.5, show: 1000 }, hint: 'First, drag the CENTER slider back down to 1000 Hz.' }], 'asked only once CENTER has gone past 1000 Hz (P-C)');
    assert.ok(JSON.stringify(step('phaser.depth').done).includes(K.center1000));
    // Step 6: the swings show only off STATIC (step 5 leaves 100%).
    assert.deepEqual(kept(step('phaser.rate')), [K.sweeping]);
    for (const s of walk.steps) {
      const done = JSON.stringify(s.done);
      // Step 5's "not past 1000 Hz" is judged by its exactly-1000 rule.
      for (const k of kept(s)) assert.ok(done.includes(k) || (s.id === 'phaser.depth' && done.includes(K.center1000)), `${s.id}: ${k} is kept but not judged`);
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
          // The first value of a seq changes the picture too.
          const first = r.seq[0] as Rule & { param?: string };
          if ('param' in first) assert.ok(!E.leafHolds(first, s), `${id}: its first pick ${JSON.stringify(first)} is already set`);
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
    // Step 2 leaves CENTER on 400 and STATIC; step 3 STAGES on 8, step 4 on 4 with RES 60%; step 5 CENTER 1000, DEPTH (SWEEP) 100%.
    assert.deepEqual(s, { ...START, playing: true, center: 1000, stages: 4, depthsweep: 1, res: 0.6, rate: 0.3 });
  });
  it('the Tour: the SWEEP-graph and movement cards need the dips moving (DEPTH (SWEEP) off STATIC); SCALES and IN LEVEL need PINK NOISE; every other card needs nothing', () => {
    const v = (id: string) => ({ kind: 'tour', at: 2, card: tour(id), first: false }) as View;
    for (const c of walk.tour) assert.equal(RQ.viewRestore(v(c.id), START), null, `${c.id} at the opening values`);
    for (const id of SWEEP_CARDS) {
      assert.deepEqual(tour(id).requires, [PHASER_NEEDS.sweeping], id);
      assert.deepEqual(RQ.viewRestore(v(id), { ...START, depthsweep: 0 })!.lines, [PHASER_NEEDS.sweeping.restore], id);
      assert.deepEqual(RQ.viewRestore(v(id), { ...START, depthsweep: 0 })!.tap, ['key:sweep', 'chip:depthsweep'], id);
      assert.equal(RQ.viewRestore(v(id), { ...START, depthsweep: 1 }), null, `${id} at 100%`);
      assert.equal(RQ.viewRestore(v(id), { ...START, source: 'white' }), null, `${id}: the sweep shows on either source`);
    }
    for (const id of PINK_CARDS) {
      assert.deepEqual(tour(id).requires, [PHASER_NEEDS.pink], id);
      assert.deepEqual(RQ.viewRestore(v(id), { ...START, source: 'white' })!.lines, [PHASER_NEEDS.pink.restore], id);
      assert.deepEqual(RQ.viewRestore(v(id), { ...START, source: 'white' })!.tap, ['key:src', 'chip:src'], id);
    }
    for (const c of walk.tour.filter((x) => ![...SWEEP_CARDS, ...PINK_CARDS].includes(x.id))) assert.deepEqual(c.requires, [], c.id);
    for (const c of walk.tour) assert.equal(c.nextRequires, undefined, c.id);
    assert.equal(PHASER_NEEDS.sweeping.restore, 'To see the dips move, tap SWEEP if its settings are closed, and in the DEPTH (SWEEP) row pick 50%.');
    assert.equal(PHASER_NEEDS.pink.restore, 'To see a flat line on IN, tap SOURCE if its settings are closed, and pick PINK NOISE.');
  });
  it('the sweep need is the drawing’s truth: at STATIC the SWEEP line is level and the range is one number; at 50% and 100% it swings', () => {
    assert.ok(C.phaserIsStill(0) && !C.phaserIsStill(0.5) && !C.phaserIsStill(1));
    for (const ctr of CENTERS) {
      assert.equal(C.phaserRangeText(ctr, 0), `${ctr} Hz`);
      assert.match(C.phaserRangeText(ctr, 0.5), /^\d+ to \d+ Hz$/);
      const [a, b] = C.phaserCornerRangeHz(ctr, 0);
      assert.equal(a, b);
    }
  });
  it('the cards that need nothing are true at every setting: every STAGES value draws N ÷ 2 dips (MIX is fixed at 50%), and RES 30% and 60% raise the line beside them above IN LEVEL', () => {
    for (const fb of RESES) for (const n of STAGES) for (const fc of CORNERS.filter((x) => x >= 101)) {
      assert.equal(dipsOnGraph(fc, n, fb).length, n / 2, `RES ${fb}, ${n} stages, corner ${fc} Hz`);
    }
    for (const fb of [0.3, 0.6]) for (const n of STAGES) for (const fc of CORNERS) assert.ok(C.phaserExtremesDb(fc, n, fb)[0] > 1, `RES ${fb}, ${n} stages, ${fc} Hz`);
    for (const n of STAGES) for (const fc of CORNERS) assert.ok(Math.abs(C.phaserExtremesDb(fc, n, 0)[0]) < 0.05, 'RES 0%: the tops touch IN LEVEL');
  });
  it('the one edge: with 8 stages at the very bottom of a 100% swing from CENTER 400 (corner 100 Hz), the lowest dip sits a hair past the 20 Hz edge, and OUT starts at its bottom there', () => {
    const lowest = C.phaserDipsHz(100, 8)[0];
    assert.ok(lowest > 19.85 && lowest < 20, `${lowest}`);
    for (const fb of RESES) assert.ok(outDb(20, 100, 8, fb) < -10, `RES ${fb}: the line at the 20 Hz edge`);
    // From a corner of 101 Hz up, every dip DIPS counts is on the graph.
    assert.ok(C.phaserDipsHz(101, 8)[0] >= C.PHASER_F_MIN);
    assert.ok(Math.max(...C.phaserDipsHz(8000, 8)) < C.PHASER_F_MAX);
  });
  it('step 2: "the same distance apart" holds on STATIC from CENTER 400 Hz to 2000 Hz (RES 30%)', () => {
    const gaps = [400, 500, 707, 1000, 1414, 2000].map((fc) => gapOct(fc, 0.3));
    assert.ok(Math.max(...gaps) - Math.min(...gaps) < 0.05, gaps.join(' '));
  });
  it('THE DIPS MOVE says nothing about the gaps between the dips: with the sweep running they shrink by a fifth at the high end (CENTER 2000 Hz, DEPTH 100%)', () => {
    // 2026-12-04: the card said "keep the same distance", then "stay nearly the same". Neither is true wherever the
    // card can show (2.57 down to 1.98 octaves at CENTER 2000 Hz, DEPTH 100%, RES 30%), so the sentence was removed.
    assert.doesNotMatch(tour('moves').line, /same|gap|distance|apart/i);
    const bad: string[] = [];
    for (const fb of RESES) for (const ctr of CENTERS) for (const d of [0.5, 1]) {
      const [lo, hi] = C.phaserCornerRangeHz(ctr, d);
      const gaps = [0, 0.25, 0.5, 0.75, 1].map((u) => gapOct(lo * Math.pow(hi / lo, u), fb));
      const spread = Math.max(...gaps) - Math.min(...gaps);
      if (spread > 0.25) bad.push(`CENTER ${ctr}, DEPTH ${d * 100}%, RES ${fb * 100}%: ${gaps.map((g) => g.toFixed(2)).join(' / ')} octaves`);
    }
    assert.ok(bad.length > 0, 'the gaps do change at some setting the card can show; if they no longer do, the sentence may come back');
  });
  it('the "First, …" lines: each kept value, in dock order; with all met, the DO alone; later steps say "Next, …" (owner 2026-12-04)', () => {
    assert.deepEqual(RQ.stepDoNow(step('phaser.play'), START).lead, []);
    // Step 1's DO picks the source itself, so the source never leads it; a moved value does.
    const one = RQ.stepDoNow(step('phaser.play'), { ...START, source: 'white', center: 2000, stages: 8, rate: 3, depthsweep: 0, res: 0 });
    assert.deepEqual(one.lead, [
      'First, drag the CENTER slider to 1000 Hz.',
      'Then tap STAGES if its settings are closed, and pick 4.',
      'Then tap SWEEP if its settings are closed, and in the DEPTH (SWEEP) row pick 50%.',
      'Then tap SWEEP if its settings are closed, and in the RATE row pick 0.3 Hz.',
      'Then tap RES if its settings are closed, and pick 30%.',
    ]);
    assert.equal(one.text, step('phaser.play').do);
    const two = RQ.stepDoNow(step('phaser.center'), { ...START, stages: 8, res: 0.6 });
    assert.deepEqual(two.lead, ['First, tap STAGES if its settings are closed, and pick 4.', 'Then tap RES if its settings are closed, and pick 30%.']);
    assert.deepEqual(RQ.leadForStep(two.lead, 2)[0], 'Next, tap STAGES if its settings are closed, and pick 4.');
    assert.deepEqual(RQ.stepDoNow(step('phaser.stages'), { ...START, depthsweep: 0.5 }).lead, ['First, tap SWEEP if its settings are closed, and in the DEPTH (SWEEP) row pick STATIC.']);
    assert.deepEqual(RQ.stepDoNow(step('phaser.res'), { ...START, center: 1000, stages: 8 }).lead, ['First, drag the CENTER slider to its lowest setting, 400 Hz.']);
    assert.deepEqual(RQ.stepDoNow(step('phaser.depth'), { ...START, center: 400 }).lead, [], 'step 5’s DO asks for CENTER itself');
    assert.deepEqual(RQ.stepDoNow(step('phaser.rate'), { ...START, depthsweep: 0 }).lead, ['First, tap SWEEP if its settings are closed, and in the DEPTH (SWEEP) row pick 100%.']);
    assert.equal(RQ.leadForStep(one.lead, 1)[0].slice(0, 7), 'First, ');
    for (const s of walk.steps) for (const k of s.keep ?? []) assert.match(k.hint, /^First, /, `${s.id}: authored as "First, …" (the engine says "Next, …" after step 1)`);
    // Each "First, …" line is ONE instruction that says what to tap or drag.
    for (const s of walk.steps) for (const k of s.keep ?? []) {
      assert.equal(k.hint.split(/(?<=[.!?])\s+/).length, 1, `${s.id}: "${k.hint}" is not one instruction`);
      assert.match(k.hint, /\b(tap|drag|pick)\b/i, `${s.id}: "${k.hint}"`);
    }
    // A tap on a key whose settings are open closes them, and a row stays open after a pick: every "tap KEY" line
    // says "if its settings are closed" (2026-12-04 readers' pass: every key, not only SWEEP); SWEEP's names the
    // row by its name ("in the RATE row"), never by where it sits ("under RATE").
    for (const s of walk.steps) for (const k of s.keep ?? []) if (/\bSWEEP\b/.test(k.hint)) assert.match(k.hint, /tap SWEEP if its settings are closed, and in the (RATE|DEPTH \(SWEEP\)) row pick /, k.hint);
    for (const s of walk.steps) for (const k of s.keep ?? []) if (/\btap [A-Z]/.test(k.hint)) assert.match(k.hint, /\btap [A-Z]+ if its settings are closed, and /, k.hint);
    for (const n of Object.values(PHASER_NEEDS)) assert.match(n.restore, /\btap [A-Z]+ if its settings are closed, and /, n.restore);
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
  it('step 4’s NOTICE ("the dips no longer reach the bottom") is true on PINK NOISE at CENTER 400 … 404 Hz, and needs a PINK NOISE keep: on WHITE NOISE the low dip runs off the floor', () => {
    for (const ctr of [400, 402, 404]) assert.ok(deepest(ctr, 4, 0.6) > C.PHASER_DB_FLOOR, `PINK NOISE, ${ctr} Hz: ${deepest(ctr, 4, 0.6)}`);
    const white = deepest(400, 4, 0.6, true);
    assert.ok(white < C.PHASER_DB_FLOOR, `WHITE NOISE: ${white}`);
    const done = JSON.stringify(step('phaser.res').done);
    assert.ok(done.includes(JSON.stringify(PHASER_NEEDS.pink.rule)), 'step 4 must count only on PINK NOISE (a keep, as the Flanger’s step 5 has)');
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
    // 2 · STATIC, then CENTER up to 2000 Hz, then down to 400 Hz
    go({ center: 2000 });
    go({ center: 400 });
    assert.equal(n(), 2, 'the drag before STATIC does not count');
    go({ depthsweep: 0 });
    go({ center: 2000 });
    assert.equal(n(), 2, 'one end alone is not the task');
    go({ center: 400 });
    assert.equal(n(), 3);
    // 3 · STAGES 2, 4, 6, 8
    for (const v of [2, 4, 6]) go({ stages: v });
    assert.equal(n(), 3);
    go({ stages: 8 });
    assert.equal(n(), 4);
    // 4 · STAGES 4, RES 0%, then 60%
    go({ res: 0 });
    go({ res: 0.6 });
    assert.equal(n(), 4, 'STAGES is still 8: the RES picks count only on 4');
    go({ stages: 4 });
    go({ res: 0 });
    assert.equal(n(), 4);
    go({ res: 0.6 });
    assert.equal(n(), 5);
    // 5 · CENTER 1000 Hz, DEPTH (SWEEP) 50%, then 100%
    go({ depthsweep: 0.5 });
    go({ depthsweep: 1 });
    assert.equal(n(), 5, 'CENTER is still 400 Hz: the ranges the NOTICE quotes are 1000 Hz’s');
    go({ depthsweep: 0 });
    go({ center: 1000 });
    go({ depthsweep: 0.5 });
    assert.equal(n(), 5);
    go({ depthsweep: 1 });
    assert.equal(n(), 6);
    // 6 · RATE 3 Hz, then 0.3 Hz (DEPTH (SWEEP) is already 100%)
    go({ rate: 3 });
    assert.equal(n(), 6);
    go({ rate: 0.3 });
    assert.equal(kind(), 'free');
  });
  it('steps 2 to 6 complete with the sound STOPPED (rule 65: without the play button)', () => {
    const { go, n, kind } = runner('phaser.center', { ...START, playing: false });
    for (const o of [{ depthsweep: 0 }, { center: 2000 }, { center: 400 }, { stages: 2 }, { stages: 4 }, { stages: 6 }, { stages: 8 }] as State[]) go(o);
    assert.equal(n(), 4);
    for (const o of [{ stages: 4 }, { res: 0 }, { res: 0.6 }, { center: 1000 }, { depthsweep: 0.5 }, { depthsweep: 1 }, { rate: 3 }, { rate: 0.3 }] as State[]) go(o);
    assert.equal(kind(), 'free');
  });
  it('WAY 2: controls left wrong. Each step asks for what its NOTICE needs first, and does not count until it holds', () => {
    // Step 2 entered with STAGES on 8: "the two dips" is STAGES 4, so the drag does not count yet.
    const two = runner('phaser.center', { ...START, stages: 8 });
    for (const o of [{ depthsweep: 0 }, { center: 2000 }, { center: 400 }] as State[]) two.go(o);
    assert.equal(two.n(), 2);
    assert.deepEqual(RQ.stepDoNow(step('phaser.center'), two.state()).lead, ['First, tap STAGES if its settings are closed, and pick 4.']);
    for (const o of [{ stages: 4 }, { center: 2000 }, { center: 400 }] as State[]) two.go(o);
    assert.equal(two.n(), 3);
    // Step 3 entered with the dips moving: the STAGES picks count only at STATIC.
    const three = runner('phaser.stages', { ...START, center: 400 });
    for (const v of [2, 4, 6, 8]) three.go({ stages: v });
    assert.equal(three.n(), 3);
    three.go({ depthsweep: 0 });
    for (const v of [2, 4, 6, 8]) three.go({ stages: v });
    assert.equal(three.n(), 4);
    // Step 4 entered with CENTER on 1000 Hz: the RES picks count only at its lowest.
    const four = runner('phaser.res', { ...START, depthsweep: 0, center: 1000, stages: 8 });
    for (const o of [{ stages: 4 }, { res: 0 }, { res: 0.6 }] as State[]) four.go(o);
    assert.equal(four.n(), 4);
    assert.deepEqual(RQ.stepDoNow(step('phaser.res'), four.state()).lead, ['First, drag the CENTER slider to its lowest setting, 400 Hz.']);
    for (const o of [{ center: 400 }, { res: 0 }, { res: 0.6 }] as State[]) four.go(o);
    assert.equal(four.n(), 5);
    // Step 6 entered at STATIC: RATE 3 then 0.3 does not count until the dips move.
    const six = runner('phaser.rate', { ...START, depthsweep: 0 });
    six.go({ rate: 3 });
    six.go({ rate: 0.3 });
    assert.equal(six.n(), 6, 'the RATE tries at STATIC (grayed, SH-64) did not count');
    six.go({ depthsweep: 1 });
    six.go({ rate: 3 });
    six.go({ rate: 0.3 });
    assert.equal(six.kind(), 'free');
  });
  it('step 2 (CENTER): the slider is judged when the finger lifts, then the 1 s beat', () => {
    let s: State = { ...START, depthsweep: 0, playing: true };
    const r = F.createWalkRunner(walk, s, at('phaser.center'), { deferDone: true });
    const g = SG.createDoneGate(() => r);
    const feed = (o: State, dragging: boolean, t: number) => {
      s = { ...s, ...o };
      return g.change(s, dragging, t);
    };
    assert.equal(feed({ center: 2000 }, true, 0), 'held');
    assert.equal(feed({}, false, 10), 'none', 'the first end alone is not the task');
    assert.equal(feed({ center: 400 }, true, 20), 'held', 'never mid-drag');
    assert.equal(feed({}, false, 30), 'done');
    assert.equal(g.tick(1029), false);
    assert.equal(g.tick(1030), true);
    assert.equal((r.view() as V).n, 3);
  });
  it('the web (play blocked): only step 1 has a blocked reason, so NEXT stands in there and nowhere else', () => {
    const blocked = { playing: 'The effect audio can’t play on the web.' };
    assert.deepEqual(walk.steps.filter((s) => RQ.stepBlockedReason(s, blocked)).map((s) => s.id), ['phaser.play']);
  });
  it('Show me: every step but the first (only the student presses play), each in the order of its words', () => {
    const setters = Object.fromEntries([...PARAMS.map((p) => p.name), 'source'].map((n) => [n, { set: () => {} }]));
    assert.deepEqual(walk.steps.filter((s) => s.done && E.ruleShowable(s.done, setters)).map((s) => s.id), STEP_IDS.slice(1));
    assert.deepEqual(E.showMePlan(step('phaser.center').done as Rule, START), [{ param: 'depthsweep', value: 0 }, { param: 'center', value: 2000 }, { param: 'center', value: 400 }]);
    assert.deepEqual(E.showMePlan(step('phaser.stages').done as Rule, { ...START, depthsweep: 0, center: 400 }), [2, 4, 6, 8].map((value) => ({ param: 'stages', value })));
    assert.deepEqual(E.showMePlan(step('phaser.res').done as Rule, { ...START, depthsweep: 0, center: 400, stages: 8 }), [{ param: 'stages', value: 4 }, { param: 'res', value: 0 }, { param: 'res', value: 0.6 }]);
    assert.deepEqual(E.showMePlan(step('phaser.depth').done as Rule, { ...START, depthsweep: 0, center: 400, res: 0.6 }), [{ param: 'center', value: 1000 }, { param: 'depthsweep', value: 0.5 }, { param: 'depthsweep', value: 1 }]);
    assert.deepEqual(E.showMePlan(step('phaser.rate').done as Rule, { ...START, depthsweep: 1, res: 0.6 }), [{ param: 'rate', value: 3 }, { param: 'rate', value: 0.3 }]);
  });
  it('the guide ends by saying where to go next, by an on-screen name (owner 2026-12-04)', () => {
    assert.equal(walk.endNext, 'Next: the CHECK tab has four questions on what you learned.');
    const checks = code('src/features/lab/understandingChecks.ts');
    const ph = checks.slice(checks.indexOf('const PHASER: readonly Q[]'), checks.indexOf('const DISTORTION: readonly Q[]'));
    assert.equal((ph.match(/^\s{4}id: '/gm) ?? []).length, 4);
    assert.equal(walk.freePlay, 'You’ve tried every control. Play freely.');
  });
});

describe('7. words: every instruction names what to tap, what opens, what to pick, exactly as drawn', () => {
  /** Every option label the Phaser page draws. */
  const LABELS = new Set<string>([...PH.matchAll(/\{ label: '([^']+)', value:/g)].map((m) => m[1]));
  for (const n of [2, 4, 6, 8]) LABELS.add(String(n));
  for (const l of ['PINK NOISE', 'WHITE NOISE']) LABELS.add(l);
  /** Option-like words in an instruction (the slider's own values set aside). */
  const quoted = (t: string): string[] =>
    [...t.replace(/\b400 to 2000 Hz\b|\b400 Hz\b|\b1000 Hz\b|\b2000 Hz\b/g, '').matchAll(/STATIC|\d+(?:\.\d+)? Hz|\d+%|PINK NOISE|WHITE NOISE/g)].map((m) => m[0]);
  /** The tour cards that open a row of settings, and the chips of that row each must name. */
  const TRAYS: Record<string, string[]> = {
    stages: ['2', '4', '6', '8'],
    sweep: ['STATIC', '50%', '100%'],
    rate: ['0.1 Hz', '0.3 Hz', '1 Hz', '3 Hz'],
    res: ['0%', '30%', '60%'],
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
      // RATE is the second row of the SWEEP settings the card before it opened.
      if (id !== 'rate' && !/\b(A row|Two rows) of settings opens?\b/.test(line)) bad.push(`tour.${id}: does not say what opens`);
      if (!/\bPick\b/.test(line)) bad.push(`tour.${id}: does not say "Pick …"`);
      for (const chip of chips) if (!new RegExp(`(^|[\\s(,])${chip.replace(/[.]/g, '\\.')}(?=[\\s,.):]|$)`).test(line)) bad.push(`tour.${id}: never names ${chip}`);
    }
    assert.deepEqual(bad, []);
    assert.match(tour('stages').line, /Pick 2, 4, 6 or 8\./);
    assert.match(tour('sweep').line, /Pick STATIC \(the dips stand still\), 50% or 100%\./);
    assert.match(tour('rate').line, /Pick 0\.1 Hz, 0\.3 Hz, 1 Hz or 3 Hz\./);
    assert.match(tour('res').line, /Pick 0%, 30% or 60%\./);
    assert.match(tour('src').line, /Pick PINK NOISE \(a flat line on IN\) or WHITE NOISE \(brighter: its line rises to the right\)\./);
  });
  it('RATCHET: every option label quoted is drawn on the page, character for character', () => {
    for (const t of texts()) for (const q of quoted(t.text)) assert.ok(LABELS.has(q), `${t.id}: "${q}" is not a label on the page`);
    for (const l of ['0.1 Hz', '0.3 Hz', '1 Hz', '3 Hz', 'STATIC', '50%', '100%', '0%', '30%', '60%', '2', '4', '6', '8']) assert.ok(LABELS.has(l), l);
  });
  it('RATCHET (addendum): a DO, keep or restore line that picks RATE or DEPTH (SWEEP) says to tap the SWEEP key first', () => {
    for (const s of walk.steps) if (/\b(RATE|DEPTH)\b/.test(s.do) && /\bpick\b/.test(s.do)) assert.match(s.do, /[Tt]ap SWEEP if its settings are closed, and in the (RATE|DEPTH \(SWEEP\)) row pick/, s.id);
    for (const r of [...walk.tour.flatMap((c) => c.requires ?? []), ...walk.steps.flatMap((s) => s.requires ?? [])]) if (/\b(RATE|DEPTH)\b/.test(r.restore)) assert.match(r.restore, /tap SWEEP if its settings are closed, and in the (RATE|DEPTH \(SWEEP\)) row pick /, r.restore);
  });
  it('action → result: the instruction, then (its own sentence) what changes and where to look', () => {
    for (const c of walk.tour.filter((x) => ['center', 'stages', 'sweep', 'rate', 'res', 'src'].includes(x.id))) {
      assert.ok(c.line.split(/(?<=\.)\s+/).length >= 2, `${c.id}: the result is its own sentence`);
    }
    assert.equal(tour('center').line, 'CENTER sets the frequency at the middle of the swing: 400 to 2000 Hz. Drag the CENTER slider, or tap − and +. A higher CENTER moves the SWEEP line higher and all the dips toward the high frequencies.');
    assert.equal(tour('stages').line, 'Tap STAGES. A row of settings opens. Pick 2, 4, 6 or 8. Every two stages make one dip, so OUT shows 1, 2, 3 or 4 dips, and DIPS reads the same number. More dips cancel more of the sound.');
    assert.match(tour('sweep').line, /On 100% the SWEEP line and the sound sweep farthest\.$/);
    assert.match(tour('rate').line, /At a higher RATE the line’s swings are closer together\.$/);
    assert.match(tour('res').line, /RES sends part of the copy back into the stages: the bold line rises above IN LEVEL beside the dips, and the dips get shallower\.$/);
    assert.match(tour('src').line, /Noise has every frequency, so every dip is heard and shown\.$/);
  });
  it('the effect described accurately: a copy shifted by a row of stages, added to the original; the dips are where the two cancel; never a delay or an echo', () => {
    assert.equal(walk.walkIntro!.learn, 'How a phaser makes a few quiet dips in a sound, and what you hear when they move.');
    assert.equal(tour('copy').line, 'A copy of the sound goes through the phaser’s row of stages. Each stage shifts the copy’s waves by a different amount at each frequency. The bold line on OUT is the original sound plus that copy.');
    assert.equal(tour('dipscount').line, 'DIPS shows how many dips OUT has. A phaser makes only a few: one for every two stages in its row.');
    for (const t of allTexts()) assert.doesNotMatch(t.text, /comes back|\becho|\bdelay(ed|s)?\b/i, `${t.id}: a phaser is not a delay`);
  });
  it('the PLAY card says the display is the MODEL: worked out from the settings, not measured, so it moves with the sound on or off', () => {
    assert.equal(tour('play').line, 'Tap the play button at the top to hear the phaser; tap it again to stop. The display is a model: it is worked out from the settings, not measured, so it moves with the sound on or off.');
    assert.match(FLOW, />MODEL, NOT MEASURED</);
    // The drawing runs while the page has focus, with the sound on or off.
    assert.match(SCREEN, /<AnimHero model=\{config\.anim!\(values, sources\[sourceIdx\]\)\} active=\{focused\}/);
  });
});

describe('8. the opening card, abbreviations, done lines', () => {
  const PARTS = /[▸▶ⓘ■]|\b(IN|OUT|CENTER|STAGES|SWEEP|RATE|DEPTH|RES|RESONANCE|SOURCE|PINK|WHITE|STATIC|DIPS|GUIDE ME|LAB NOTES|DESIGNED RESPONSE)\b/;
  it('RATCHET: the opening card calms: learn ≤ 90 characters, two sentences, no control or screen-part names', () => {
    const { learn, next } = walk.walkIntro!;
    assert.ok(learn.length <= 90, `${learn.length}`);
    assert.equal(`${learn} ${next}`.split(/(?<=[.!?])\s+/).filter((x) => x.trim()).length, 2);
    assert.doesNotMatch(`${learn} ${next}`, PARTS);
    assert.doesNotMatch(`${learn} ${next}`, /\byour\b/i);
    assert.equal(next, 'You’ll change the settings yourself, and see each change as it happens.');
  });
  const map = walk.abbreviations ?? {};
  const TOKEN: Record<string, RegExp> = { RES: /\bRES\b/, Hz: /\bHz\b/, dB: /\bdB\b/ };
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
  it('the map: RES (RESONANCE), Hz (hertz), dB (decibels)', () => {
    assert.deepEqual(map, { RES: 'RESONANCE', Hz: 'hertz', dB: 'decibels' });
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
      ['tour.readouts', 'tour.scales', 'tour.scales'],
    );
    // The RES card, the first that is about RES, writes it out again by its full name on the key.
    assert.match(tour('res').line, /^Tap RES \(RESONANCE\)\. /);
  });
  it('RATCHET: every ALL-CAPS short word (2–5 letters) is a plain word or an on-screen label, or it is in the map', () => {
    // SWEEP, DIPS, NOW, AGO (10 s AGO), IN LEVEL: the drawing's labels; RATE, DEPTH: the SWEEP rows; PINK, WHITE, NOISE: chip labels;
    // CHECK: the tab; GUIDE ME STEP BY: the big button.
    const KNOWN = new Set(['IN', 'OUT', 'LEVEL', 'DIPS', 'NOW', 'AGO', 'SWEEP', 'RATE', 'DEPTH', 'PINK', 'NOISE', 'WHITE', 'CHECK', 'GUIDE', 'ME', 'STEP', 'BY']);
    const unknown = new Set<string>();
    for (const t of [...inOrder(), ...restores(), { id: 'end', text: walk.endNext ?? '' }]) for (const m of t.text.matchAll(/\b[A-Z]{2,5}\b/g)) if (!KNOWN.has(m[0]) && !(m[0] in map)) unknown.add(m[0]);
    assert.deepEqual([...unknown], []);
    for (const l of ['>SWEEP<', 'IN LEVEL', '>DIPS<', '>NOW<', ' s AGO`', 'DIPS = CANCELED HERE']) assert.ok(FLOW.includes(l), l);
    assert.equal(C.PHASER_GRAPH_SPAN_MS / 1000, 10, 'the graph card quotes "10 s AGO"');
  });
  it('RATCHET: every step says what the student did: ≤ 60 characters, "You …", the exact labels', () => {
    for (const s of walk.steps) {
      assert.ok(s.doneLine && s.doneLine.length <= SG.DONE_LINE_MAX, `${s.id}: ${s.doneLine?.length}`);
      assert.match(s.doneLine!, /^You /, s.id);
    }
    assert.ok(SG.DONE_LINE_MAX <= 60);
    assert.deepEqual(walk.steps.map((s) => s.doneLine), [
      'You picked PINK NOISE and pressed play.',
      'You moved CENTER from 2000 Hz to 400 Hz.',
      'You picked STAGES 2, 4, 6 and 8 in turn.',
      'You picked RES 0%, then 60%.',
      'You picked DEPTH (SWEEP) 50%, then 100%.',
      'You picked RATE 3 Hz, then 0.3 Hz.',
    ]);
  });
  it('RATCHET (rule 34, owner 2026-11-30): age-13 words, no figurative verbs', () => {
    const FIGURATIVE = /\b(lifts?|packs?|tames?|colou?rs?|smears?|swallows?|carves?|rides?|crowds?)\b/i;
    const bad = [...inOrder(), ...restores()].filter((t) => FIGURATIVE.test(t.text)).map((t) => `${t.id}: "${t.text.match(FIGURATIVE)![0]}"`);
    assert.deepEqual(bad, []);
  });
});

describe('9. the lab’s CURRENT words, pinned: a content.ts change re-checks this wiring', () => {
  const src = LAB_LESSONS.phaser.steps ?? [];
  it('the six DOs as content.ts has them', () => {
    assert.deepEqual(src.map((s: { do: string }) => s.do), [
      'Tap SOURCE if its settings are closed, and pick PINK NOISE. Then tap the play button at the top to play it.',
      'Tap SWEEP if its settings are closed, and in the DEPTH (SWEEP) row pick STATIC. Drag the CENTER slider to its highest setting, 2000 Hz. Watch OUT. Then drag the CENTER slider to its lowest, 400 Hz.',
      'Tap STAGES and pick 2. Count the dips on OUT. Then pick 4, 6 and 8.',
      'Tap STAGES if its settings are closed, and pick 4. Then tap RES and pick 0%. Watch OUT. Then pick 60%.',
      'Drag the CENTER slider to 1000 Hz. Then tap SWEEP if its settings are closed, and in the DEPTH (SWEEP) row pick 50%. Watch the SWEEP graph. Then pick 100%.',
      'Tap SWEEP if its settings are closed, and in the RATE row pick 3 Hz. Watch the SWEEP graph. Then pick 0.3 Hz.',
    ]);
  });
  it('the NOTICEs as content.ts has them', () => {
    assert.deepEqual(src.map((s: { notice: string }) => s.notice), [
      'On OUT, the bold line has two dips far below the dotted IN LEVEL line. The two dips slowly move toward the low frequencies and back toward the high ones, together, and the sound sweeps down and up.',
      'On STATIC, the dips move only when you drag CENTER. At CENTER 2000 Hz, the two dips sit toward the high frequencies. At CENTER 400 Hz, the dips sit toward the low frequencies, the same distance apart.',
      'At STAGES 2, OUT shows 1 dip; at STAGES 4, 6 and 8, OUT shows 2, 3 and 4 dips. DIPS reads the same number you count on OUT. Every two stages add one more dip and cancel one more frequency.',
      'On RES 0%, the top (the peak) between the two dips touches the dotted IN LEVEL line, and both dips reach the bottom. On RES 60%, that top is clearly above the line, and neither dip reaches the bottom.',
      'On DEPTH (SWEEP) 50%, SWEEP reads 500 to 2000 Hz. On DEPTH (SWEEP) 100%, SWEEP reads 250 to 4000 Hz: the SWEEP line swings higher and lower, the dips on OUT move farther, and the sound sweeps wider.',
      'At RATE 3 Hz, the swings on the SWEEP graph are close together, and the dips on OUT move too fast to follow: the sound wavers quickly. At RATE 0.3 Hz, one slow swing takes a little over 3 seconds.',
    ]);
  });
  it('the WHYs as content.ts has them', () => {
    assert.deepEqual(src.map((s: { why: string }) => s.why), [
      'Each dip is a frequency where the shifted copy is exactly opposite the original sound, so the two cancel. The phaser keeps moving the dips, and that steady movement is the sound a phaser is known for.',
      'All the stages are set to the CENTER frequency. With 4 stages, the dips always sit at about 0.4 times and 2.5 times CENTER, one on each side of it. So moving CENTER moves the whole group of dips.',
      'Each stage shifts the copy’s waves by a different amount at each frequency. Every two stages add enough shift for the copy to be exactly opposite the original sound at one more frequency, so one more frequency cancels.',
      'RES (RESONANCE) sends part of the copy back into the stages. Beside the dips, the returned sound adds to the sound coming in, so the line rises. At the dips the returned sound is opposite, so the copy gets weaker and cancels less.',
      'DEPTH (SWEEP) sets how far the dips travel from CENTER. On DEPTH (SWEEP) 50% the SWEEP line goes down to half of CENTER and up to double it. On DEPTH (SWEEP) 100% the SWEEP line goes down to a quarter and up to four times CENTER.',
      'RATE sets how many times each second the dips swing down and up: 3 Hz is three swings a second, and 0.3 Hz is one swing in a little over 3 seconds. Slow swings move the dips smoothly. Fast swings make the sound waver quickly.',
    ]);
  });
  it('readers’ pass (2026-12-04): a row is named by its name, never by where it sits; the words describe, never "swirl"; a key tap allows for open settings', async () => {
    const { FLANGER_WALK, FLANGER_NEEDS } = await import('../src/screens/lab/walks/flangerWalk.ts');
    const { CHORUS_WALK, CHORUS_NEEDS } = await import('../src/screens/lab/walks/chorusWalk.ts');
    // No Phaser, Flanger or Chorus step DO, keep hint or restore line says "under RATE" or "under DEPTH".
    const lines: { id: string; text: string }[] = [];
    for (const [lab, w, needs] of [['phaser', walk, PHASER_NEEDS], ['flanger', FLANGER_WALK!, FLANGER_NEEDS], ['chorus', CHORUS_WALK, CHORUS_NEEDS]] as const) {
      for (const s of w.steps) {
        lines.push({ id: `${s.id}.do`, text: s.do });
        for (const [i, k] of (s.keep ?? []).entries()) lines.push({ id: `${s.id}.keep${i}`, text: k.hint });
        for (const [i, r] of (s.requires ?? []).entries()) lines.push({ id: `${s.id}.restore${i}`, text: r.restore });
      }
      for (const c of w.tour) for (const r of [...(c.requires ?? []), ...(c.nextRequires ?? [])]) lines.push({ id: `${lab}.tour.${c.id}.restore`, text: r.restore });
      for (const [k, n] of Object.entries(needs)) lines.push({ id: `${lab}.needs.${k}`, text: (n as { restore: string }).restore });
    }
    assert.ok(lines.length > 40, `${lines.length} lines read`);
    assert.deepEqual(lines.filter((l) => /\bunder (RATE|DEPTH)\b/.test(l.text)).map((l) => l.id), []);
    // No Phaser tour line or step line says swirl, whoosh, wobble or ring (describe what is seen and heard).
    const words = [...walk.tour.map((c) => ({ id: `tour.${c.id}`, text: c.line })), ...walk.steps.flatMap((s) => [s.do, s.notice, s.why].map((text, i) => ({ id: `${s.id}.${['do', 'notice', 'why'][i]}`, text })))];
    assert.deepEqual(words.filter((t) => /\b(swirl\w*|whoosh\w*|wobbl\w*|rings?|ringing)\b/i.test(t.text)).map((t) => t.id), []);
    assert.doesNotMatch(`${walk.walkIntro!.learn} ${walk.walkIntro!.next}`, /\bswirl/i);
    // Steps 4 and 6 tap a key the step before may have left open.
    for (const id of ['phaser.res', 'phaser.rate']) assert.match(step(id).do, /if its settings are closed/, id);
  });
  it('no step needs sound, none sends the learner to LAB NOTES', () => {
    for (const s of src as { needsSound?: boolean; do: string; notice: string; why: string }[]) {
      assert.equal(s.needsSound, undefined);
      assert.doesNotMatch(`${s.do} ${s.notice} ${s.why}`, /LAB NOTES|DESIGNED RESPONSE|caption/);
    }
  });
  it('the lesson rows that changed with the display: the display entry (two graphs, 20 Hz to 20,000 Hz, IN LEVEL, the SWEEP graph, DIPS, what PINK and WHITE draw) and DEPTH (SWEEP)', () => {
    const rows = Object.fromEntries((LAB_LESSONS.phaser.controls ?? []).map((c: { key: string }) => [c.key, c])) as Record<string, { range?: string; definition: string; practical?: string }>;
    assert.equal(rows.display.definition, 'A model of the phaser at work. IN and OUT are frequency graphs: low frequencies at the left, high at the right, from 20 Hz to 20,000 Hz, and height is how loud each frequency is. On OUT, the bold line is the noise coming out, and the dotted line is IN LEVEL: the level going in. Each dip is a frequency the shifted copy cancels. There are only a few dips, not evenly spaced in Hz, and they all move together.');
    assert.equal(rows.display.practical, 'The SWEEP graph shows the frequency the dips are grouped around, over the last 10 seconds. The blue SWEEP numbers are the lowest and the highest frequency it reaches. DIPS counts the dips: one for every two stages. On these graphs each octave (each doubling of frequency) has the same width, and loudness is counted in each octave, so PINK NOISE draws flat and WHITE NOISE rises to the right. Below the dotted line is quieter than the sound going in; above it is louder.');
    assert.equal(rows.depth.practical, 'Less depth changes the sound only a little; full depth gives the classic dramatic sweep. Try STATIC first to find positions you like, then add movement.');
    assert.equal(rows.center.range, '400–2000 Hz · starts at 1000 Hz');
    // "from 20 Hz to 20,000 Hz" and "the last 10 seconds" are the drawing's own scale and span.
    assert.deepEqual([C.PHASER_F_MIN, C.PHASER_F_MAX, C.PHASER_GRAPH_SPAN_MS], [20, 20000, 10000]);
    assert.doesNotMatch(PHASER_LESSON, /amber dips|dotted line as your input|spectrum analyzer/);
  });
});

// RULE 59: the processor truth sheet. Every number the words quote, re-run from the lab's one model
// (phaserScope.ts), control by control; and the model held to the engine. The sheet itself is in the
// header of phaserWalk.ts.
describe('10. the truth sheet: what a phaser does, and every number the words quote', () => {
  /** The engine's phaser, |H(f)|, written out independently (Effects.hpp ModEffect, phaser): N first-order
   *  all-passes H1 = (a + z⁻¹)/(1 + a·z⁻¹), a = (t − 1)/(t + 1), t = tan(π·fc/fs); row = Hⁿ·(x + fb·z⁻¹·row). */
  const engineMag = (f: number, fc: number, n: number, fb: number) => {
    const fs = 48000;
    const t = Math.tan((Math.PI * fc) / fs);
    const a = (t - 1) / (t + 1);
    const w = (2 * Math.PI * f) / fs;
    const zr = Math.cos(w);
    const zi = -Math.sin(w);
    const nr = a + zr;
    const ni = zi;
    const dr = 1 + a * zr;
    const di = a * zi;
    const dd = dr * dr + di * di;
    const hr = (nr * dr + ni * di) / dd;
    const hi = (ni * dr - nr * di) / dd;
    let Ar = 1;
    let Ai = 0;
    for (let k = 0; k < n; k++) {
      const r = Ar * hr - Ai * hi;
      Ai = Ar * hi + Ai * hr;
      Ar = r;
    }
    const Br = Ar * zr - Ai * zi;
    const Bi = Ar * zi + Ai * zr;
    const er = 1 - fb * Br;
    const ei = -fb * Bi;
    const ee = er * er + ei * ei;
    const yr = (Ar * er + Ai * ei) / ee;
    const yi = (Ai * er - Ar * ei) / ee;
    return Math.hypot(0.5 + 0.5 * yr, 0.5 * yi);
  };
  /** LAB NOTES' curve (fxLabConfigs.tsx phaserResDb), pinned to the source below. */
  function phaserResDb(fc: number, stages: number, fb: number, f: number): number {
    const fs = 48000;
    const phi = -2 * stages * Math.atan(Math.tan((Math.PI * Math.min(f, 23000)) / fs) / Math.tan((Math.PI * fc) / fs));
    const wv = (2 * Math.PI * f) / fs;
    const ar = Math.cos(phi), ai = Math.sin(phi);
    const dr = 1 - fb * Math.cos(phi - wv), di = -fb * Math.sin(phi - wv);
    const den = Math.max(dr * dr + di * di, 1e-12);
    const yr = (ar * dr + ai * di) / den, yi = (ai * dr - ar * di) / den;
    const hr = 0.5 + 0.5 * yr, hi = 0.5 * yi;
    return 10 * Math.log10(Math.max(hr * hr + hi * hi, 1e-12));
  }
  it('the model is the engine’s law: one corner CENTER·2^(2·DEPTH·sin), clamped 40 Hz … 0.45·fs; N all-passes; the row’s previous output fed back × RES; OUT = ½·original + ½·row', () => {
    const eng = code('modules/ape-dsp/ios/core/Effects.hpp');
    assert.match(eng, /const double fc = fx::clampd\(c0 \* std::pow\(2\.0, 2\.0 \* depth \* sweep\), 40\.0, fs_ \* 0\.45\);/);
    assert.match(eng, /const double a = \(t - 1\.0\) \/ \(t \+ 1\.0\);/);
    assert.match(eng, /double xl = L\[i\] \+ fbL_ \* fb, xr = R\[i\] \+ fbR_ \* fb;/);
    assert.match(eng, /fbL_ = xl; fbR_ = xr;\s*L\[i\] = static_cast<float>\(L\[i\] \* \(1\.0 - mix\) \+ xl \* mix\);/);
    assert.equal(C.PHASER_SWEEP_OCT, 2);
    assert.deepEqual([C.PHASER_MIN_HZ, C.PHASER_MAX_HZ, C.PHASER_FS], [40, 21600, 48000]);
    for (const ctr of CENTERS) for (const d of [0, 0.5, 1]) for (const ph of [0, 0.7, Math.PI / 2, 3, 4.71]) {
      assert.ok(Math.abs(C.phaserCornerHz(ctr, d, ph) - ctr * Math.pow(2, 2 * d * Math.sin(ph))) < 1e-9);
    }
    for (const f of [20, 137, 500, 1234, 5000, 15000]) for (const fc of CORNERS) for (const n of STAGES) for (const fb of RESES) {
      assert.ok(Math.abs(C.phaserMag(f, fc, n, fb) - engineMag(f, fc, n, fb)) < 1e-9, `${f} Hz, ${fc} Hz, ${n}, ${fb}`);
    }
  });
  it('ONE swing for both ears: the engine tunes the left and right rows to the same corner (this phaser is not stereo)', () => {
    const eng = code('modules/ape-dsp/ios/core/Effects.hpp');
    const ph = eng.slice(eng.indexOf('if (mode == Phaser) {'), eng.indexOf('return;', eng.indexOf('if (mode == Phaser) {')));
    assert.equal((ph.match(/std::sin\(/g) ?? []).length, 1, 'one LFO');
    assert.match(ph, /const double yl = a \* xl \+ apX_\[0\]\[s\] - a \* apY_\[0\]\[s\];/);
    assert.match(ph, /const double yr = a \* xr \+ apX_\[1\]\[s\] - a \* apY_\[1\]\[s\];/);
  });
  it('LAB NOTES draws the same law (fxLabConfigs phaserResDb)', () => {
    const src = CONFIGS.slice(CONFIGS.indexOf('function phaserResDb('), CONFIGS.indexOf('const phaserConfig'));
    const mine = phaserResDb.toString();
    for (const line of [
      'const phi = -2 * stages * Math.atan(Math.tan((Math.PI * Math.min(f, 23000)) / fs) / Math.tan((Math.PI * fc) / fs));',
      'const dr = 1 - fb * Math.cos(phi - wv), di = -fb * Math.sin(phi - wv);',
      'const hr = 0.5 + 0.5 * yr, hi = 0.5 * yi;',
    ]) {
      assert.ok(src.includes(line), `config: ${line}`);
      assert.ok(mine.includes(line), `test: ${line}`);
    }
    for (const f of [50, 400, 2500, 9000]) for (const fc of [400, 1000, 2000]) for (const n of STAGES) for (const fb of RESES) {
      // A full cancel is "−∞" in both: LAB NOTES stops at −120 dB.
      assert.ok(Math.abs(phaserResDb(fc, n, fb, f) - Math.max(-120, 20 * Math.log10(C.phaserMag(f, fc, n, fb)))) < 1e-6, `${f} Hz, ${fc} Hz, ${n}, ${fb}`);
    }
  });
  it('the dips: N stages make N ÷ 2 dips (1, 2, 3, 4 for 2, 4, 6, 8), where the row turns the copy an odd number of half cycles; each is a full cancel at RES 0%', () => {
    assert.deepEqual(STAGES.map((n) => C.phaserDipCount(n)), [1, 2, 3, 4]);
    for (const n of STAGES) for (const fc of CENTERS) {
      const d = C.phaserDipsHz(fc, n);
      assert.equal(d.length, n / 2);
      for (const f of d) assert.ok(C.phaserMag(f, fc, n, 0) < 1e-6, `${n} stages, ${fc} Hz: ${f}`);
      const brute = dipsOnGraph(fc, n, 0);
      assert.equal(brute.length, n / 2);
      for (let k = 0; k < d.length; k++) assert.ok(Math.abs(Math.log2(brute[k] / d[k])) < 0.005, `${n}, ${fc}: ${brute[k]} / ${d[k]}`);
    }
  });
  it('the dips as multiples of the corner (RES 0%, CENTER 1000): 2 stages 1×; 4: 0.41× and 2.4×; 6: 0.27×, 1×, 3.7×; 8: 0.20×, 0.67×, 1.5×, 4.9× (the walk’s NUMBERS)', () => {
    const r = (n: number) => C.phaserDipsHz(1000, n).map((f: number) => Number((f / 1000).toPrecision(2)));
    assert.deepEqual(STAGES.map(r), [[1], [0.41, 2.4], [0.27, 1, 3.7], [0.2, 0.67, 1.5, 4.9]]);
  });
  it('step 2’s WHY: "with 4 stages, the dips always sit at about 0.4 times and 2.5 times CENTER, one on each side of it" at RES 30% (its keep), every CENTER the slider reaches', () => {
    assert.match(step('phaser.center').why, /With 4 stages, the dips always sit at about 0\.4 times and 2\.5 times CENTER, one on each side of it\./);
    for (const ctr of [400, 700, 1000, 1400, 2000]) {
      const [a, b] = dipsOnGraph(ctr, 4, 0.3).map((f) => f / ctr);
      assert.ok(a > 0.4 && a < 0.44, `${ctr}: ${a}`);
      assert.ok(b > 2.4 && b < 2.6, `${ctr}: ${b}`);
    }
  });
  it('the middle of the dips is the corner (the SWEEP graph card, the RANGE card): on the octave scale the dips sit evenly around it', () => {
    for (const n of [4, 6, 8]) for (const fc of [100, 250, 500, 1000, 2000]) {
      const d = C.phaserDipsHz(fc, n);
      const mid = Math.exp(d.reduce((s: number, f: number) => s + Math.log(f), 0) / d.length);
      assert.ok(Math.abs(Math.log2(mid / fc)) < 0.05, `${n} stages, ${fc} Hz: ${mid}`);
    }
  });
  it('step 2’s NOTICE at STATIC (RES 30%, 4 stages): at 2000 Hz both dips sit higher than at 400 Hz, the same distance apart on the octave scale', () => {
    const hi = dipsOnGraph(2000, 4, 0.3);
    const lo = dipsOnGraph(400, 4, 0.3);
    assert.ok(hi[0] > lo[0] && hi[1] > lo[1]);
    assert.ok(Math.abs(gapOct(2000, 0.3) - gapOct(400, 0.3)) < 0.05, `${gapOct(2000, 0.3)} / ${gapOct(400, 0.3)}`);
  });
  it('RES at CENTER 400, 4 stages (step 4): 0% → the top on IN LEVEL (0 dB), both dips full cancels; 30% → +1.7 dB; 60% → +4.9 dB ("clearly above the line"), dips off the floor', () => {
    const r1 = (x: number) => Math.round(x * 10) / 10;
    assert.ok(Math.abs(C.phaserExtremesDb(400, 4, 0)[0]) < 0.05);
    assert.ok(deepest(400, 4, 0) < C.PHASER_DB_FLOOR - 20);
    for (const f of C.phaserDipsHz(400, 4)) assert.ok(outDb(f, 400, 4, 0) < C.PHASER_DB_FLOOR, 'both dips reach the bottom');
    assert.deepEqual([0.3, 0.6].map((fb) => C.phaserExtremesDb(400, 4, fb).map(r1)), [[1.7, -18.8], [4.9, -14.5]]);
    assert.equal(Math.round(C.phaserExtremesDb(400, 4, 0.6)[0]), 5);
    assert.ok(deepest(400, 4, 0.6) > C.PHASER_DB_FLOOR, '"the dips no longer reach the bottom"');
    assert.match(step('phaser.res').notice, /On RES 60%, that top is clearly above the line, and neither dip reaches the bottom\.$/);
  });
  it('the dB scale: +20 at the top, −20 at the floor, a grid line at −10; the tallest top any setting makes (+4.9 dB) stays clear of the top 6 dB', () => {
    assert.deepEqual([C.PHASER_DB_TOP, C.PHASER_DB_FLOOR, C.PHASER_DB_GRID], [20, -20, -10]);
    let tallest = -Infinity;
    for (const n of STAGES) for (const fb of RESES) for (const fc of CORNERS) tallest = Math.max(tallest, C.phaserExtremesDb(fc, n, fb)[0]);
    assert.ok(tallest > 4.8 && tallest < 4.9, `${tallest}`);
    assert.ok(tallest < C.PHASER_DB_TOP - 6);
  });
  it('step 1 at the opening values: the two dips go far below IN LEVEL (−18.8 dB)', () => {
    assert.equal(C.phaserDipCount(START.stages as number), 2);
    assert.ok(deepest(1000, 4, 0.3) < -15);
    assert.match(step('phaser.play').notice, /^On OUT, the bold line has two dips far below the dotted IN LEVEL line\./);
  });
  it('DEPTH (SWEEP) (step 5, the RANGE card): at CENTER 1000, 50% reaches 500 to 2000 Hz, 100% 250 to 4000 Hz; STATIC stays on 1000 Hz', () => {
    assert.deepEqual([0, 0.5, 1].map((d) => C.phaserRangeText(1000, d)), ['1000 Hz', '500 to 2000 Hz', '250 to 4000 Hz']);
    assert.match(step('phaser.depth').notice, new RegExp(`^On DEPTH \\(SWEEP\\) 50%, SWEEP reads ${C.phaserRangeText(1000, 0.5)}\\. On DEPTH \\(SWEEP\\) 100%, SWEEP reads ${C.phaserRangeText(1000, 1)}: `));
    assert.match(tour('range').line, new RegExp(`such as ${C.phaserRangeText(START.center as number, START.depthsweep as number)}, are the lowest and the highest`));
    // Step 5's WHY: half and double, a quarter and four times.
    assert.deepEqual(C.phaserCornerRangeHz(1000, 0.5), [500, 2000]);
    assert.deepEqual(C.phaserCornerRangeHz(1000, 1), [250, 4000]);
    // The walk's NUMBERS: CENTER 400 at 100% is 100 to 1600 Hz; 2000 at 100% is 500 to 8000 Hz.
    assert.deepEqual([C.phaserRangeText(400, 1), C.phaserRangeText(2000, 1)], ['100 to 1600 Hz', '500 to 8000 Hz']);
  });
  it('the SWEEP graph: an 80 Hz … 10 kHz octave scale that holds every corner the lab reaches (100 … 8000 Hz)', () => {
    assert.deepEqual([C.PHASER_GRAPH_MIN_HZ, C.PHASER_GRAPH_MAX_HZ], [80, 10000]);
    assert.deepEqual([...C.PHASER_GRAPH_LINES_HZ], [8000, 2000, 500, 125]);
    const [lo] = C.phaserCornerRangeHz(400, 1);
    const [, hi] = C.phaserCornerRangeHz(2000, 1);
    assert.deepEqual([lo, hi], [100, 8000]);
    assert.ok(lo > C.PHASER_GRAPH_MIN_HZ && hi < C.PHASER_GRAPH_MAX_HZ);
  });
  it('RATE (step 6, the RATE card): one swing takes 1 ÷ RATE: a little over 3 seconds at 0.3 Hz, so three fit across the 10 s graph; 1 / 3 / 10 / 30 swings', () => {
    assert.ok(1 / 0.3 > 3 && 1 / 0.3 < 3.5);
    assert.ok(Math.abs((C.PHASER_GRAPH_SPAN_MS / 1000) * 0.3 - 3) < 1e-9);
    // rule 73 (owner 2026-12-06): the setting is named in full ("At RATE 0.3 Hz"); the three-swings arithmetic above still holds for the graph.
    assert.match(step('phaser.rate').notice, /At RATE 0\.3 Hz, one slow swing takes a little over 3 seconds\.$/);
    assert.deepEqual([0.1, 0.3, 1, 3].map((r) => Math.round((C.PHASER_GRAPH_SPAN_MS / 1000) * r)), [1, 3, 10, 30]);
    assert.match(tour('graph').line, new RegExp(`from ${C.PHASER_GRAPH_SPAN_MS / 1000} s AGO [(]${C.PHASER_GRAPH_SPAN_MS / 1000} seconds ago[)] to NOW`));
    // At 3 Hz each swing still has more than 16 recorded points (one every 20 ms).
    assert.ok(C.PHASER_GRAPH_SAMPLES / ((C.PHASER_GRAPH_SPAN_MS / 1000) * 3) > 16);
    assert.equal(C.PHASER_GRAPH_SPAN_MS / C.PHASER_GRAPH_SAMPLES, 20);
  });
  it('CENTER (its card, step 2): a higher CENTER moves the SWEEP line higher and every dip toward the high frequencies; DEPTH (its card): on 100% the line swings farthest', () => {
    for (const n of STAGES) {
      const a = C.phaserDipsHz(400, n);
      const b = C.phaserDipsHz(1000, n);
      const c = C.phaserDipsHz(2000, n);
      for (let k = 0; k < a.length; k++) assert.ok(a[k] < b[k] && b[k] < c[k]);
    }
    const swing = (d: number) => Math.log2(C.phaserCornerRangeHz(1000, d)[1] / C.phaserCornerRangeHz(1000, d)[0]);
    assert.ok(swing(1) > swing(0.5) && swing(0.5) > swing(0));
  });
});

describe('11. the display: one model draws the two frequency graphs, the SWEEP graph and its numbers', () => {
  it('the phaser draws in its own flow (PhaserFlow): the LFO at the TRUE rate, nothing slowed', () => {
    assert.match(FLOW, /const lfo = usePhaseClock\(active, rateHz\);/);
    assert.match(FLOW, /const clock = usePhaseClock\(active, 1\);/);
    assert.equal((FLOW.match(/usePhaseClock\(/g) ?? []).length, 2);
    assert.doesNotMatch(FLOW, /Math\.min\(rateHz|lfoVisHz|SLOWED/);
  });
  it('the frequency graphs share the Flanger’s bottom row (FREQ_BOT_ROW, taller than the Compression display’s)', () => {
    assert.match(ANIM, /const FREQ_BOT_ROW = 20;/);
    assert.match(FLOW, /const yBot = hw - FREQ_BOT_ROW;/);
    assert.doesNotMatch(FLOW, /COMP_BOT_ROW/);
  });
  it('OUT is the engine’s |H(f)| at the corner of this instant, on an OCTAVE 20 Hz … 20 kHz scale; IN and IN LEVEL are the source’s own line', () => {
    assert.match(DIPS, /const lr = Math\.log\(PHASER_F_MAX \/ PHASER_F_MIN\);/);
    assert.match(DIPS, /const fA = PHASER_F_MIN \* Math\.exp\(\(lr \* c\) \/ cols\);\s*const fB = PHASER_F_MIN \* Math\.exp\(\(lr \* \(c \+ 1\)\) \/ cols\);/);
    assert.match(DIPS, /const m = phaserMag\(fA \* Math\.pow\(fB \/ fA, s \/ 4\), fc, stages, fb, PHASER_MIX\);/);
    // A dip is never lost between two columns: at RES 0% each full cancel's exact frequency counts.
    assert.match(DIPS, /exact\.push\(\(PHASER_FS \/ Math\.PI\) \* Math\.atan\(tc \* Math\.tan\(\(\(2 \* k - 1\) \* Math\.PI\) \/ \(2 \* stages\)\)\)\);/);
    assert.match(read('src/screens/lab/phaserScope.ts'), /const f = \(PHASER_FS \/ Math\.PI\) \* Math\.atan\(tc \* Math\.tan\(\(\(2 \* k - 1\) \* Math\.PI\) \/ \(2 \* stages\)\)\);/);
    assert.match(FLOW, /const outArea = useDerivedValue\(\s*\(\) => phaserDipsPath\(0, outX0, outX1, y0, yTop, yBot, pxPerDb, wh, phaserCornerHz\(ctrG\.value, depthG\.value, lfo\.value\), stages, fbG\.value\),/);
    assert.match(FLOW, /const refLine = useMemo\(\(\) => phaserDipsPath\(2, outX0, outX1, y0, yTop, yBot, pxPerDb, wh, -1, 0, 0\)/);
    assert.match(FLOW, /const pxPerDb = \(yBot - yTop\) \/ \(PHASER_DB_TOP - PHASER_DB_FLOOR\);/);
    assert.match(FLOW, /<Path path=\{refLine\} color=\{DIM\} style="stroke" strokeWidth=\{1\} opacity=\{0\.75\}>\s*<DashPathEffect intervals=\{\[2, 3\]\} \/>/);
  });
  it('the SWEEP graph is RECORDED: a drawn stretch never changes when a control moves; NOW is the OUT graph’s corner', () => {
    assert.match(FLOW, /const hist = useSharedValue<number\[\]>\(\[\]\);/);
    assert.match(FLOW, /next\.push\(phaserCornerHz\(ctrG\.value, depthG\.value, lfo\.value - turn \* \(nowMs - t\)\)\);\s*next\.shift\(\);/);
    assert.match(FLOW, /const yNow = yOf\(phaserCornerHz\(ctrG\.value, depthG\.value, lfo\.value\)\);/);
    assert.match(FLOW, /const lnSpan = Math\.log\(PHASER_GRAPH_MAX_HZ \/ PHASER_GRAPH_MIN_HZ\);/);
  });
  it('the numbers beside the graph are the model’s: the SWEEP range (blue) and the DIPS count', () => {
    assert.match(FLOW, /const rangeText = phaserRangeText\(center, depth\);/);
    assert.match(FLOW, /const dipsText = `\$\{phaserDipCount\(stages\)\}`;/);
    assert.match(FLOW, /color: BLUE \}\]\}>\s*\{rangeText\}/);
    assert.match(FLOW, /\{dipsText\}/);
  });
  it('rule 39: every line, scale and graph is named on the drawing, every label at least 9 pt; the OUT title is DIPS = CANCELED HERE (FL-04, as the Flanger’s)', () => {
    for (const l of ['>SWEEP<', 'IN LEVEL', 'text="DIPS = CANCELED HERE"', 'MODEL, NOT MEASURED', '>NOW<', '>DIPS<', 'text="Hz"', 'text="0 dB"']) assert.ok(FLOW.includes(l), l);
    assert.ok(ANIM.slice(ANIM.indexOf('function FlangerFlow('), ANIM.indexOf('function PhaserFlow(')).includes('DIPS = CANCELED HERE'), 'the Flanger keeps the same title');
    assert.match(FLOW, /\{`\$\{PHASER_GRAPH_SPAN_MS \/ 1000\} s AGO`\}/);
    assert.match(FLOW, /text=\{`−\$\{-PHASER_DB_GRID\} dB`\}/);
    assert.match(FLOW, /\{`\$\{hz\} Hz`\}/);
    for (const m of FLOW.matchAll(/fontSize: ([0-9.]+) \* ts/g)) assert.ok(Number(m[1]) >= 9, `a ${m[1]} pt label`);
    for (const m of FLOW.matchAll(/<GlassText[^>]*\bsize=\{([0-9.]+)\}/g)) assert.ok(Number(m[1]) >= 9, `a ${m[1]} pt glass label`);
  });
});

describe('12. every action a step asks for shows a change (owner 2026-12-04: "always witness something changing")', () => {
  it('step 1: at the opening values two dips sit far under IN LEVEL and the middle of them swings 500 to 2000 Hz', () => {
    assert.ok(deepest(1000, 4, 0.3) < -18);
    assert.equal(C.phaserRangeText(1000, 0.5), '500 to 2000 Hz');
  });
  it('step 2, from the opening values: STATIC stills the range (500 to 2000 → 1000 Hz); 2000 Hz and then 400 Hz each move both dips', () => {
    assert.deepEqual([[1000, 0.5], [1000, 0], [2000, 0], [400, 0]].map(([c, d]) => C.phaserRangeText(c, d)), ['500 to 2000 Hz', '1000 Hz', '2000 Hz', '400 Hz']);
    const [a, b, c] = [1000, 2000, 400].map((fc) => C.phaserDipsHz(fc, 4).map(Math.round));
    assert.ok(b[0] > a[0] && c[0] < a[0] && b[1] > a[1] && c[1] < a[1], `${a} → ${b} → ${c}`);
  });
  it('step 3, from where step 2 leaves the lab (STAGES 4): 2, 4, 6, 8 each change the count (2 → 1 → 2 → 3 → 4)', () => {
    assert.deepEqual([4, 2, 4, 6, 8].map((n) => C.phaserDipCount(n)), [2, 1, 2, 3, 4]);
  });
  it('step 4, from where step 3 leaves the lab (STAGES 8): 4, then RES 0% and 60%: three different pictures', () => {
    const pic = (n: number, fb: number) => `${C.phaserDipCount(n)} · ${Math.round(C.phaserExtremesDb(400, n, fb)[0] * 10) / 10}`;
    assert.deepEqual([pic(8, 0.3), pic(4, 0.3), pic(4, 0), pic(4, 0.6)], ['4 · 1.7', '2 · 1.7', '2 · 0', '2 · 4.9']);
  });
  it('step 5, from where step 4 leaves the lab (CENTER 400, STATIC): 1000 Hz, then 50% and 100% each change the range', () => {
    assert.deepEqual([[400, 0], [1000, 0], [1000, 0.5], [1000, 1]].map(([c, d]) => C.phaserRangeText(c, d)), ['400 Hz', '1000 Hz', '500 to 2000 Hz', '250 to 4000 Hz']);
  });
  it('step 6, from where step 5 leaves the lab (DEPTH (SWEEP) 100%, RATE 0.3 Hz): 3 Hz puts 30 swings on the graph, 0.3 Hz 3; each swing is 250 to 4000 Hz tall', () => {
    assert.deepEqual([0.3, 3, 0.3].map((r) => Math.round((C.PHASER_GRAPH_SPAN_MS / 1000) * r)), [3, 30, 3]);
    assert.equal(C.phaserRangeText(1000, 1), '250 to 4000 Hz');
  });
});
