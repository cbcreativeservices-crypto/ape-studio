/**
 * Guided walkthrough: the DISTORTION lab's EXPLORE walk
 * (src/screens/lab/walks/distortionWalk.ts), rebuilt 2026-12-04 (version 2) to
 * the standard the owner signed off for the Compression lab that day, on the
 * Phaser guide's plan (test/walkthroughPhaser_20261129.test.ts is the model: the
 * same sections, the same numbering), and pinned to
 * docs/walkthrough/CALLOUT_RULEBOOK.md. This file was rewritten on 2026-12-04
 * (the old one pinned the eight-card Tour, the glass boxes, and an OVERSAMPLING
 * step that was heard, not drawn, and waited on NEXT).
 *
 * What it locks:
 *   • the 16 Tour cards, in screen order, and the five guided steps (content.ts),
 *     word for word, with every house rule the Phaser test checks: the budgets,
 *     no "your" on the walk's own lines, tap words → tap targets, tray cards
 *     name every chip, rule 56 (no location words for a lit part), rule 34 (no
 *     figurative verbs), rule 65 (a named part is lit), short forms written out
 *     at first use, "First, …" keep hints, "if its settings are closed";
 *   • the display is the lab's own (fxAnim DistFlow, on the M glass): the wave
 *     (IN ▸ DRIVE stage ▸ OUT between the dashed red 0 dBFS lines, the dashed
 *     DRIVEN (before clip) wave), and under it the FREQUENCY GRAPH (100 Hz to
 *     20 kHz, +6 down to −60 dBFS) with the white NOTE, the amber HARMONICS and
 *     the purple ALIASES, and their counts; it lights by name (distortion.wave,
 *     .in, .out, .graph, .counts), never by glass fractions;
 *   • ONE model (distScope.ts) is the engine's law (Effects.hpp DistortionEffect):
 *     x·DRIVE → HARD / SOFT / TUBE shaper, OVERSAMPLING ON = 4× with two
 *     low-pass filters, a DC blocker, MIX with the clean input. Section 10 re-runs
 *     the engine sample by sample and checks the model against it;
 *   • OVERSAMPLING is now SEEN (the purple ALIASES lines on SINE 5 kHz): no step
 *     needs sound, none waits on NEXT (version 1's step 4 did);
 *   • `source` reads 'sine' for both sines, so the words that name a frequency
 *     judge `srcHz` (the generator frequency the page reports);
 *   • every NOTICE, WHY and Tour line that states a number is re-run against the
 *     model at EVERY setting its rules still allow (section 5b), and the walk
 *     header's NUMBERS (section 10).
 *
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

const { DISTORTION_WALK, DISTORTION_NEEDS } = await import('../src/screens/lab/walks/distortionWalk.ts');
const { fxWalkFor } = await import('../src/screens/lab/fxWalks.ts');
const { LAB_LESSONS } = await import('../src/features/lab/guidedLessons/content.ts');
const C = await import('../src/screens/lab/distScope.ts');
const E = await import('../src/features/lab/walkthrough/evaluate.ts');
const F = await import('../src/features/lab/walkthrough/flow.ts');
const T = await import('../src/features/lab/walkthrough/types.ts');
const RQ = await import('../src/features/lab/walkthrough/requires.ts');
const TT = await import('../src/features/lab/walkthrough/tapTargets.ts');
const TO = await import('../src/features/lab/walkthrough/touch.ts');
const SG = await import('../src/features/lab/walkthrough/segue.ts');
const ST = await import('../src/features/lab/screenGuide/types.ts');
const { DISTORTION_SCREEN_GUIDES } = await import('../src/screens/lab/distortionScreenGuides.ts');

const walk = DISTORTION_WALK!;
type Walk = NonNullable<typeof DISTORTION_WALK>;
type Step = Walk['steps'][number];
type Rule = NonNullable<Step['done']>;
type State = Record<string, number | string | boolean>;
type View = Parameters<typeof RQ.viewRestore>[0];
const lower = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
const asList = <X,>(a: X | X[] | undefined): X[] => (a == null ? [] : Array.isArray(a) ? a : [a]);
const step = (id: string) => walk.steps.find((s) => s.id === id)!;
const tour = (id: string) => walk.tour.find((c) => c.id === id)!;
const escRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const CONFIGS = code('src/screens/lab/fxLabConfigs.tsx');
const DIST = CONFIGS.slice(CONFIGS.indexOf('const distConfig: FxLabConfig = {'), CONFIGS.indexOf('export const DistortionLabScreen'));
const SCREEN = code('src/screens/lab/FxLabScreen.tsx');
const ANIM = code('src/screens/lab/fxAnim.tsx');
/** DistFlow and the helpers it draws with (distCycle, distOutCycle, distLinesPath). */
const DIST_ALL = ANIM.slice(ANIM.indexOf('const DIST_TAB_N = 96;'), ANIM.indexOf('const STEREO_WAVE_TALL_H'));
const FLOW = ANIM.slice(ANIM.indexOf('function DistFlow('), ANIM.indexOf('const STEREO_WAVE_TALL_H'));
const CONTENT = code('src/features/lab/guidedLessons/content.ts');
const DIST_LESSON = CONTENT.slice(CONTENT.indexOf('  distortion: {'), CONTENT.indexOf('  noise: {'));
const ENGINE = code('modules/ape-dsp/ios/core/Effects.hpp');
/** The spots the distortion drawing registers by name (fxAnim DistFlow). */
const DIST_SPOTS = [...FLOW.matchAll(/useGuideRegion\('(distortion\.[a-z]+)', [a-z]+Ref\)/g)].map((m) => m[1]);

/** The page's controls by walk name (FxLabScreen fxWalkName: short ?? label). */
const PARAMS = [...DIST.matchAll(/label: '([^']+)'(?:, short: '([^']+)')?, paramId: P\.(\w+)/g)].map((m) => ({ name: lower(m[2] ?? m[1]), id: m[3] }));
const BEZEL = [...DIST.matchAll(/\{ k: '([A-Z]+)', paramId: P\.\w+/g)].map((m) => lower(m[1]));
/** What each control can reach, read from the source and pinned here. */
const REACH: Record<string, { min: number; max: number } | number[]> = {
  drive: { min: 6, max: 36 },
  type: [0, 1, 2],
  oversampling: [1, 0],
  mix: [1, 0.5],
  srcHz: [220, 5000],
};
/** The values the page opens with. */
const START: State = { drive: 24, type: 0, oversampling: 1, mix: 1, source: 'sine', srcHz: 220, playing: false, tempo: 0 };
/** Every value the DRIVE slider can land on (snap: Math.round). */
const DRIVE_GRID = [...Array(31).keys()].map((i) => i + 6);
const STEP_IDS = ['distortion.gain', 'distortion.clip', 'distortion.lopsided', 'distortion.aliasing', 'distortion.parallel'];
const TOUR_IDS = ['display', 'zero', 'driven', 'colors', 'graph', 'height', 'note', 'harmonics', 'aliases', 'readouts', 'drive', 'type', 'oversampling', 'mix', 'src', 'noise', 'play'];
const TYPES = ['hard', 'soft', 'tube'] as const;
type DType = (typeof TYPES)[number];

// ── the model, as the display draws it ──────────────────────────────────────
/** The FREQUENCY GRAPH's lines for a page state (DistFlow: none on PINK NOISE). */
const partsAt = (s: State) =>
  s.source !== 'sine' || !((s.srcHz as number) > 0) ? [] : C.distPartsCached(s.srcHz as number, s.drive as number, TYPES[s.type as number], s.oversampling === 1, s.mix as number);
const harmonics = (s: State) => C.distHarmonicCount(partsAt(s));
const aliases = (s: State) => C.distAliasCount(partsAt(s));
const lineAt = (s: State, hz: number) => partsAt(s).find((p) => p.hz === hz);
/** fxViz distShape = Effects.hpp shape (both pinned in section 10). */
const shape = (x: number, t: DType) => (t === 'hard' ? (x > 1 ? 1 : x < -1 ? -1 : x) : t === 'soft' ? Math.tanh(x) : Math.tanh(x + 0.4) - Math.tanh(0.4));
/** fxAnim distOutCycle (pinned in section 11): one cycle of OUT, the shaped cycle less its mean, mixed with the clean sine. */
const outCycle = (t: DType, driveDb: number, mix: number, n = 96) => {
  const g = Math.pow(10, -20 / 20) * Math.pow(10, driveDb / 20);
  const o: number[] = [];
  for (let i = 0; i <= n; i++) o.push(shape(g * Math.sin((2 * Math.PI * i) / n), t));
  let mean = 0;
  for (let i = 0; i < n; i++) mean += o[i] / n;
  return o.map((y, i) => mix * (y - mean) + (1 - mix) * 0.1 * Math.sin((2 * Math.PI * i) / n));
};
const outAt = (s: State) => outCycle(TYPES[s.type as number], s.drive as number, s.mix as number);
/** Every state the page can be in: DRIVE × TYPE × OVERSAMPLING × MIX × SOURCE. */
const GRID: State[] = [];
for (const drive of DRIVE_GRID) for (const type of [0, 1, 2]) for (const oversampling of [1, 0]) for (const mix of [1, 0.5]) for (const [source, srcHz] of [['sine', 220], ['sine', 5000], ['pink', 0]] as const) {
  GRID.push({ drive, type, oversampling, mix, source, srcHz, playing: false, tempo: 0 });
}
/** Does a leaf hold? A `state: playing` leaf says nothing about the picture, so it is passed. */
const holds = (r: Rule, s: State) => {
  if ('state' in r) return r.state === 'playing' ? true : s[r.state] === r.eq;
  return E.leafHolds(r, s);
};
/** The states a set of rules still allows (a seq's leaves are left to the caller). */
const allowed = (rules: Rule[]) => {
  const leaves = rules.flatMap((r) => ('seq' in r ? [] : 'all' in r ? r.all.filter((x: Rule) => !('seq' in x)).flatMap((x: Rule) => E.ruleLeaves(x)) : [r]));
  return GRID.filter((s) => leaves.every((l) => holds(l, s)));
};
/** What a step's words may count on: its done rule, its requires, its keeps. */
const stepRules = (s: Step): Rule[] => [s.done as Rule, ...(s.requires ?? []).map((r) => r.rule), ...(s.keep ?? []).map((k) => k.rule)];
const cardRules = (id: string): Rule[] => (tour(id).requires ?? []).map((r) => r.rule);
const desc = (s: State) => `DRIVE ${s.drive}, TYPE ${TYPES[s.type as number]}, OS ${s.oversampling}, MIX ${s.mix}, ${s.source} ${s.srcHz}`;

describe('0. the page, read from the source', () => {
  it('the Distortion controls by name, its readouts, its sources, its opening values', () => {
    assert.deepEqual(PARAMS.map((p) => p.name), ['drive', 'type', 'oversampling', 'mix']);
    assert.deepEqual(BEZEL, ['type', 'drive', 'mix'], 'the readouts run TYPE · DRIVE · MIX; OVERSAMPLING has none');
    assert.match(DIST, /label: 'DRIVE', paramId: P\.driveDb, lessonKey: 'saturation',[\s\S]*?initial: 24,\s*fader: \{ min: 6, max: 36, snap: Math\.round, format: \(v\) => `\+\$\{Math\.round\(v\)\} dB` \},/);
    assert.match(DIST, /\{ label: 'HARD \(FLAT TOPS\)', value: 0 \},\s*\{ label: 'SOFT \(ROUNDED\)', value: 1 \},\s*\{ label: 'TUBE \(LOPSIDED\)', value: 2 \},\s*\],\s*initial: 0,/);
    assert.match(DIST, /\{ label: 'ON \(CLEAN\)', value: 1 \},\s*\{ label: 'OFF \(ALIASING\)', value: 0 \},\s*\],\s*initial: 1,/);
    assert.match(DIST, /\{ label: '100%', value: 1 \},\s*\{ label: '50% PARALLEL', value: 0\.5 \},\s*\],\s*initial: 1,/);
    assert.match(DIST, /sources: \[srcSine\(220\), SRC_SINE_5K, SRC_PINK\]/);
    assert.match(CONFIGS, /label: 'SINE 5 kHz',/);
    assert.match(CONFIGS, /const DIST_OS_HZ = 5000;/);
    assert.match(CONFIGS, /const srcSine = \(hz: number\) => \(\{ label: `SINE \$\{hz\} Hz`/);
    assert.match(CONFIGS, /const SOURCE_PEAK_DB = -20;/);
    assert.equal(C.DIST_SCOPE_IN_PEAK, Math.round(Math.pow(10, -20 / 20) * 1e12) / 1e12, 'the model’s sine is the page’s −20 dBFS');
  });
  it('the display: the lab’s own drawing (DistFlow) on the M glass, fed the note’s frequency and OVERSAMPLING', () => {
    assert.match(DIST, /anim: \(v, src\) => \(\{\s*kind: 'distortion',\s*type: v\[P\.distType\] === 0 \? 'hard' : v\[P\.distType\] === 1 \? 'soft' : 'tube',\s*driveDb: v\[P\.driveDb\],\s*mix: v\[P\.distMix\],\s*srcHz: src\?\.gen\.frequency \?\? 220,\s*oversampling: v\[P\.oversample\] > 0\.5,\s*srcIsNoise: isNoiseSrc\(src\),\s*\}\),/);
    assert.match(SCREEN, /\.\.\.\(config\.labId === 'distortion' \? \{ size: 'M' as const \} : \{\}\),/);
    assert.match(ANIM, /case 'distortion':\s*return <DistFlow w=\{w\} active=\{active\} label=\{label\} type=\{model\.type\} driveDb=\{model\.driveDb\} mix=\{model\.mix\} srcHz=\{model\.srcHz\} oversampling=\{model\.oversampling\} srcIsNoise=\{model\.srcIsNoise\} \/>;/);
    assert.match(ANIM, /\| \{ kind: 'distortion'; type: 'hard' \| 'soft' \| 'tube'; driveDb: number; mix: number; srcHz\?: number; oversampling\?: boolean; srcIsNoise\?: boolean \}/);
    assert.doesNotMatch(FLOW.slice(0, FLOW.indexOf('}) {')), /\bh[,:]/, 'DistFlow lays itself out from the glass: it no longer takes h');
    assert.match(ANIM, /case 'distortion': return 'DRIVE';/, 'the green stage is labeled DRIVE');
    assert.doesNotMatch(DIST, /pollGr/, 'nothing measured on this page');
  });
  it('the page’s own lines: the sound-off line (no step needs sound), the OVERSAMPLING caption (see and hear), MIX’s readout caption (plain words)', () => {
    assert.match(DIST, /\{ k: 'MIX', paramId: P\.distMix, caption: 'bent part' \}/);
    assert.doesNotMatch(DIST, /\bdirty\b/i, 'rule 58: "bent", never slang');
    assert.match(DIST, /soundOffLine: 'Sound off\? The display shows what you would hear: drag DRIVE and watch the tops flatten and the HARMONICS lines appear\. No step needs sound\.',/);
    assert.match(CONFIGS, /if \(src\.gen\.frequency !== DIST_OS_HZ\) return 'OVERSAMPLING barely shows on this source: choose SINE 5 kHz to see and hear it\.';/);
    // "barely shows" on SINE 220 Hz: no ALIASES line at any setting (section 10).
    for (const s of GRID.filter((x) => x.srcHz === 220)) assert.equal(aliases(s), 0, desc(s));
  });
  it('the walk is registered for the Distortion lab', () => {
    assert.equal(fxWalkFor('distortion'), walk);
    assert.equal(walk.id, 'distortion.explore');
    assert.equal(walk.title, 'DISTORTION LAB');
    assert.equal(walk.version, 2);
    assert.equal(walk.intro, DISTORTION_SCREEN_GUIDES.explore.intro, 'the ⓘ guide keeps its own words');
  });
  it('the two sines: `source` reads sine for both, so the words that name a frequency judge `srcHz` (SOURCE lights for it)', () => {
    assert.match(SCREEN, /case GEN_MODES\.sine: return 'sine';/);
    assert.match(SCREEN, /walkRaw\.srcHz = sources\[sourceIdx\]\.gen\.frequency \?\? 0;/);
    assert.match(SCREEN, /out\.srcHz = \{/);
    const hz = (id: string) => E.ruleLeaves(step(id).done as Rule).filter((r: Rule) => 'param' in r && r.param === 'srcHz').map((r: Rule) => (r as { eq: number }).eq);
    assert.deepEqual(STEP_IDS.map(hz), [[], [220], [220], [5000], [220]]);
    for (const s of walk.steps) assert.ok(!E.ruleLeaves(s.done as Rule).some((r: Rule) => 'state' in r && r.state === 'source'), `${s.id}: 'sine' cannot tell the two apart`);
    assert.equal(TO.paramControl(walk, 'srcHz'), 'src');
    assert.deepEqual(walk.paramControls, { source: 'src', srcHz: 'src', playing: 'play' });
  });
});

/** Every anchor this page has. */
function validAnchors(): Set<string> {
  const s = new Set<string>(['display', 'readouts', 'dock', 'lane', 'tray', 'play']);
  for (const p of PARAMS) s.add(`key:${p.name}`);
  // Only DRIVE has a slider: its lane.
  s.add('lane:drive');
  s.add('key:src');
  for (const b of BEZEL) s.add(`bezel:${b}`);
  for (const g of DIST_SPOTS) s.add(g);
  return s;
}
/** …plus what a tap target may name: each options key's chips, the source chips, GUIDE ME, the ⓘ. */
function tapAnchors(): Set<string> {
  const s = validAnchors();
  for (const p of PARAMS.filter((x) => x.name !== 'drive')) s.add(`chip:${p.name}`);
  s.add('chip:src');
  s.add('guideMe');
  s.add('info');
  return s;
}

describe('1. content', () => {
  const valid = validAnchors();
  it('the Try steps are content.ts’s Distortion steps, word for word, each with a unique id', () => {
    const src = LAB_LESSONS.distortion.steps ?? [];
    assert.equal(src.length, 5);
    assert.equal(walk.steps.length, 5, 'stepsWith: one wiring entry per content step');
    walk.steps.forEach((s: Step, i: number) => {
      assert.equal(s.do, src[i].walkDo ?? src[i].do);
      assert.equal(s.notice, src[i].notice);
      assert.equal(s.why, src[i].why);
    });
    assert.deepEqual(walk.steps.map((s: Step) => s.id), STEP_IDS);
  });
  it('every control the opening cards promise has a step: DRIVE (and ▶), TYPE, OVERSAMPLING with the SOURCE, MIX', () => {
    const task = (id: string) => {
      const keep = new Set((step(id).keep ?? []).map((k) => JSON.stringify(k.rule)));
      return E.ruleLeaves(step(id).done as Rule).filter((r: Rule) => !keep.has(JSON.stringify(r))).flatMap((r: Rule) => E.ruleParams(r));
    };
    assert.deepEqual(task('distortion.gain'), ['drive', 'playing']);
    assert.deepEqual(task('distortion.clip'), ['drive']);
    assert.deepEqual(task('distortion.lopsided'), ['drive', 'type', 'type']);
    assert.deepEqual(task('distortion.aliasing'), ['srcHz', 'oversampling', 'oversampling']);
    assert.deepEqual(task('distortion.parallel'), ['srcHz', 'mix']);
  });
  it('every anchor, hide and introduce names a real key, readout or spot on this page; no lane but DRIVE’s', () => {
    for (const s of walk.steps) for (const a of [...asList(s.anchor), ...asList(s.noticeAnchor)]) assert.ok(valid.has(a), `${s.id}: ${a}`);
    for (const c of walk.tour) for (const a of [...asList(c.anchor), ...(c.introduces ?? []), ...(c.hide ?? [])]) assert.ok(valid.has(a), `${c.id}: ${a}`);
    for (const a of walk.introduces) assert.ok(valid.has(a), a);
    const lanes = new Set(JSON.stringify(walk).match(/lane:[a-z]+/g));
    assert.deepEqual([...lanes], ['lane:drive'], 'only DRIVE has the slider');
  });
  it('every DO step has a done rule; every value equals a real chip value exactly, or a whole dB in the fader’s range', () => {
    for (const s of walk.steps) {
      assert.ok(s.done, `${s.id}: a DO with no done rule`);
      for (const r of E.ruleLeaves(s.done as Rule)) {
        if ('state' in r) {
          assert.equal(r.state, 'playing', `${s.id}: ${r.state}`);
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
          assert.ok(DRIVE_GRID.some((v) => E.leafHolds(r, { drive: v })), `${s.id}: no whole dB meets ${JSON.stringify(r)}`);
        }
      }
    }
  });
  it('DRIVE: +12, +36 and +24 each accept exactly the one whole-dB value the words quote (+36: "all the way up")', () => {
    const accepts = (id: string) => DRIVE_GRID.filter((v) => E.ruleLeaves(step(id).done as Rule).filter((r: Rule) => 'param' in r && r.param === 'drive').every((r: Rule) => E.leafHolds(r, { drive: v })));
    assert.deepEqual(STEP_IDS.map(accepts), [[12], [36], [24], [24], [24]]);
    assert.equal(DRIVE_GRID[DRIVE_GRID.length - 1], 36);
  });
  it('no step waits on NEXT on a phone: every NOTICE is on the display (no needsSound; version 1’s OVERSAMPLING step was)', () => {
    assert.deepEqual(walk.steps.filter((s) => s.needsSound).map((s) => s.id), []);
    assert.deepEqual((LAB_LESSONS.distortion.steps ?? []).filter((s: { needsSound?: boolean }) => s.needsSound).length, 0);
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
  ...Object.entries(DISTORTION_NEEDS).map(([k, n]) => ({ id: `needs.${k}`, text: (n as { restore: string }).restore })),
  { id: 'freePlay', text: walk.freePlay },
  { id: 'endNext', text: walk.endNext ?? '' },
];

describe('2. budgets and wording', () => {
  it('DO / NOTICE / WHY and every Tour line fit the budgets; the end card too', () => {
    const over: string[] = [];
    for (const s of walk.steps) {
      if (s.do.length > T.WALK_BUDGET.do) over.push(`${s.id} DO ${s.do.length}`);
      if (s.notice.length > T.WALK_BUDGET.notice) over.push(`${s.id} NOTICE ${s.notice.length}`);
      if (s.why.length > T.WALK_BUDGET.why) over.push(`${s.id} WHY ${s.why.length}`);
    }
    for (const c of walk.tour) if (c.line.length > T.WALK_BUDGET.tourLine) over.push(`tour.${c.id} ${c.line.length}`);
    assert.deepEqual(over, []);
    assert.ok(walk.freePlay.length <= T.WALK_BUDGET.tourLine);
    assert.ok((walk.endNext ?? '').length <= T.WALK_BUDGET.tourLine);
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
    // Rule 3: no "your …" for what the student has not met. "your settings" on the readouts card is the
    // house default line's own phrase (defaultTour.ts), said of the settings the card is showing.
    assert.match(read('src/features/lab/walkthrough/defaultTour.ts'), /the values of your settings\./);
    const MET = (id: string, t: string) => (id === 'tour.readouts' ? t.replace(/\bshow your settings\b/, '') : t);
    for (const t of allTexts().filter((x) => !/\.(do|notice|why)$/.test(x.id))) assert.doesNotMatch(MET(t.id, t.text), /\byour\b/i, t.id);
  });
  it('every minus sign is the page’s (U+2212), never a hyphen before a number', () => {
    for (const t of allTexts()) assert.doesNotMatch(t.text, /(^|[\s(])-\d/, `${t.id}: ${t.text}`);
  });
  it('rule 58: plain words, never slang for what distortion does; no arrows; whole sentences', () => {
    for (const t of allTexts()) {
      assert.doesNotMatch(t.text, /\bburst\b/i, t.id);
      assert.doesNotMatch(t.text, /\b(hit|hits|tail|duck|ducks|clamp|clamps|slam|squash|squashes|chop|chops|kill|kills|crush|crushes|smash|brickwall|pump|pumps|fizz|crunch|crunchy|fuzz|dirty)\b/i, `${t.id}: ${t.text}`);
      assert.doesNotMatch(t.text, /[▸▶→←↑↓]/, t.id);
      if (t.text) assert.match(t.text.trim(), /[.!?]$/, `${t.id}: not a whole sentence: ${t.text}`);
    }
  });
  it('the owner’s word rule (2026-12-01): "frequencies", never "tone" or "tones", in the walk and its five steps', () => {
    for (const t of allTexts()) assert.doesNotMatch(t.text, /\btones?\b/i, `${t.id}: ${t.text}`);
    for (const s of (LAB_LESSONS.distortion.steps ?? []) as { do: string; notice: string; why: string }[]) assert.doesNotMatch(`${s.do} ${s.notice} ${s.why}`, /\btones?\b/i);
  });
  it('rule 56: no location words for a part the card lights ("on the right", "at the top of the graph", "below"); the wave’s own top and bottom are its shape, not a location', () => {
    const WHERE = /\b(on the (left|right)|at the (top|bottom)|above|below|underneath)\b/i;
    // TYPE: "bent more on top than below" says how TUBE bends the wave's two halves (section 5b checks it).
    const SHAPE = /\bbent more on top than below\b/g;
    const clean = (t: string) => t.replace(/the play button at the top/g, '').replace(SHAPE, '');
    assert.match(tour('type').line, /\bbent more on top than below\b/);
    for (const c of walk.tour) assert.doesNotMatch(clean(c.line), WHERE, c.id);
    for (const s of walk.steps) for (const t of [s.do, s.notice]) assert.doesNotMatch(clean(t), WHERE, s.id);
  });
  it('the walk’s own lines never point at a LAB NOTES part (it sits under the card), nor say OVERSAMPLING is heard and not drawn', () => {
    for (const t of allTexts()) assert.doesNotMatch(t.text, /LAB NOTES|DESIGNED RESPONSE|caption|waveshape|transfer curve/i, t.id);
    // Version 1 said "The display doesn’t change" and "heard, not drawn": since 2026-12-04 the FREQUENCY GRAPH draws it.
    for (const t of allTexts()) assert.doesNotMatch(t.text, /display (doesn’t|does not|doesn't) change|heard, not drawn|OVERSAMPLING[^.]*not drawn|needs (your )?ears/i, t.id);
  });
  it('RATCHET (rule 41): the walk lights the drawing’s own named spots, never glass fractions', () => {
    assert.equal(walk.glass, undefined, 'no glass boxes: they drift on other screen sizes');
    assert.deepEqual(DIST_SPOTS, ['distortion.wave', 'distortion.in', 'distortion.out', 'distortion.graph', 'distortion.counts']);
    const all = [...walk.tour.flatMap((c) => [...asList(c.anchor), ...(c.hide ?? [])]), ...walk.steps.flatMap((s) => [...asList(s.anchor), ...asList(s.noticeAnchor)])];
    for (const a of all) assert.doesNotMatch(a, /^(glass|well):/, a);
    for (const a of all.filter((x) => /^distortion\./.test(x))) assert.ok(DIST_SPOTS.includes(a), `${a} is not registered`);
    // Each spot is a View the drawing measures (a ref on a real box).
    for (const r of ['waveRef', 'inRef', 'outRef', 'graphRef', 'countsRef']) assert.match(FLOW, new RegExp(`<View ref=\\{${r}\\} collapsable=\\{false\\}`), r);
    // The counts sit inside the FREQUENCY GRAPH's box: lighting the graph lights them too.
    const inGraph = FLOW.slice(FLOW.indexOf('<View ref={graphRef}'), FLOW.indexOf('<View ref={countsRef}'));
    assert.ok(inGraph.length > 0 && !inGraph.includes('</View>'), 'countsRef is a child of graphRef');
    // IN is left of the green stage, OUT right of it.
    assert.match(FLOW, /<View ref=\{inRef\} collapsable=\{false\} pointerEvents="none" style=\{\{ position: 'absolute', left: 0, top: 0, width: \(stageX - 8\) \* ts, height: hw \* ts \}\} \/>/);
    assert.match(FLOW, /<View ref=\{outRef\} collapsable=\{false\} pointerEvents="none" style=\{\{ position: 'absolute', left: \(stageX \+ 8\) \* ts, top: 0, width: \(w - stageX - 8\) \* ts, height: hw \* ts \}\} \/>/);
  });
});

describe('3. tour: one card per thing on screen, in screen order', () => {
  const controlOf = (a: string) => (a === 'play' ? 'play' : a.replace(/^(key|lane|chip):/, ''));
  const LABEL: Record<string, RegExp> = { drive: /DRIVE/, type: /TYPE/, oversampling: /OVERSAMPLING/, mix: /MIX/, src: /SOURCE/, play: /play button/, display: /display/i };
  const word = (a: string) => LABEL[a === 'display' ? 'display' : controlOf(a.replace(/^bezel:/, ''))] ?? /$^/;
  it('every dock key, every readout and the display is introduced, each by a card that names it', () => {
    const need = ['display', 'play', 'lane:drive', 'key:drive', 'key:type', 'key:oversampling', 'key:mix', 'key:src', ...BEZEL.map((b) => `bezel:${b}`)];
    assert.deepEqual([...walk.introduces].sort(), [...need].sort());
    for (const a of walk.introduces) {
      const ok = walk.tour.some((c) => (c.introduces ?? []).includes(a) && word(a).test(c.line));
      assert.ok(ok, `${a}: no card names it`);
    }
  });
  it('screen order: the wave, its lines and colors, the FREQUENCY GRAPH and its lines and counts, the readouts, then one card per dock control in dock order (PINK NOISE’s card right after SOURCE’s), then play', () => {
    assert.equal(walk.tour.findIndex((c) => c.id === 'noise'), walk.tour.findIndex((c) => c.id === 'src') + 1);
    assert.equal(tour('noise').title, 'PINK NOISE');
    assert.deepEqual(walk.tour.map((c) => c.id), TOUR_IDS);
    const cards = walk.tour.filter((c) => (c.introduces ?? []).some((a) => /^(key:|lane:|play$)/.test(a)));
    assert.deepEqual(cards.map((c) => controlOf((c.introduces ?? [])[0])), ['drive', 'type', 'oversampling', 'mix', 'src', 'play']);
    for (const c of walk.tour) {
      assert.ok(!asList(c.anchor).includes('dock'), c.id);
      const controls = [...new Set((c.introduces ?? []).filter((a) => /^(key:|lane:|chip:|play$)/.test(a)).map(controlOf))];
      assert.ok(controls.length <= 1, `${c.id} introduces ${controls.length} controls`);
    }
  });
  it('the readouts card names them in the bezel’s own order: TYPE, DRIVE, MIX', () => {
    const line = tour('readouts').line;
    assert.ok(line.indexOf('TYPE') < line.indexOf('DRIVE') && line.indexOf('DRIVE') < line.indexOf('MIX'));
    assert.deepEqual(tour('readouts').introduces, ['bezel:type', 'bezel:drive', 'bezel:mix']);
  });
  it('RATCHET: DRIVE’s key and slider are ONE card that pulses the slider; no two cards in a row ask for the same action', () => {
    const drive = walk.tour.filter((c) => (c.introduces ?? []).some((a) => controlOf(a) === 'drive'));
    assert.equal(drive.length, 1);
    assert.deepEqual([...(drive[0].introduces ?? [])].sort(), ['key:drive', 'lane:drive']);
    assert.deepEqual(drive[0].tapTargets, ['lane:drive']);
    assert.doesNotMatch(drive[0].line, /Tap DRIVE/, 'DRIVE is already on the slider');
    assert.match(SCREEN, /initialParam: faderParam \? String\(faderParam\.paramId\) : '',/);
    const action = (c: (typeof walk.tour)[number]) => [...new Set((c.tapTargets ?? []).map(controlOf))].sort().join('|');
    for (let i = 1; i < walk.tour.length; i++) {
      const a = action(walk.tour[i - 1]);
      if (a) assert.notEqual(action(walk.tour[i]), a, `${walk.tour[i - 1].id} → ${walk.tour[i].id}`);
    }
  });
  it('the connection: each control card lights its readout (where it has one) and the part of the display it changes', () => {
    const lit = (id: string) => asList(tour(id).anchor) as string[];
    assert.deepEqual(lit('drive'), ['lane:drive', 'key:drive', 'bezel:drive', 'distortion.out'], 'DRIVE → its slider, its readout and OUT');
    assert.deepEqual(lit('type'), ['key:type', 'bezel:type', 'distortion.out'], 'TYPE → TYPE and OUT');
    assert.deepEqual(lit('oversampling'), ['key:oversampling', 'distortion.counts'], 'OVERSAMPLING (no readout) → the counts (ALIASES)');
    assert.deepEqual(lit('mix'), ['key:mix', 'bezel:mix', 'distortion.out'], 'MIX → MIX and OUT');
    assert.deepEqual(lit('src'), ['key:src', 'distortion.in', 'distortion.graph'], 'SOURCE → IN (its note) and the graph (the NOTE line)');
    assert.deepEqual(lit('noise'), ['distortion.in', 'distortion.graph'], 'PINK NOISE → IN (NOISE · SINE DRAWN) and the graph (no lines)');
    assert.deepEqual(lit('play'), ['play', 'distortion.in', 'distortion.out'], 'PLAY → IN and OUT');
    for (const s of walk.steps) assert.ok(asList(s.anchor).some((a) => /^distortion\./.test(a)), `${s.id}: no part of the display`);
  });
  it('RATCHET (rule 65): every control or part a line names is lit with it', () => {
    const NAMED: [RegExp, string[]][] = [
      [/\bFREQUENCY GRAPH\b|\bamber\b|\bpurple\b|\bwhite (NOTE|line)\b|\bupright line\b|−40 dBFS line/, ['distortion.graph']],
      [/\b(NOTE|HARMONICS|ALIASES) (reads|falls|shows)\b|\bALIASES counts\b/, ['distortion.counts', 'distortion.graph']],
      [/\b(wave|wave is|wave goes) at OUT\b|\bAt OUT\b|\bacross OUT\b|\bdashed wave\b|\bcolored wave\b/, ['distortion.out', 'distortion.wave']],
      [/\bat IN\b|\bIN = /, ['distortion.in', 'distortion.wave']],
      [/\bred (0 dBFS )?lines?\b|\bred line\b/, ['distortion.wave', 'distortion.out']],
      [/\bgreen DRIVE stage\b|\bgreen stage\b/, ['distortion.wave', 'distortion.out']],
      [/\bNOISE · SINE DRAWN\b/, ['distortion.in', 'distortion.wave']],
    ];
    const bad: string[] = [];
    const check = (id: string, text: string, lit: string[]) => {
      for (const [re, any] of NAMED) if (re.test(text) && !any.some((a) => lit.includes(a))) bad.push(`${id}: names ${re} but lights ${lit.join(', ')}`);
    };
    // HOW LOUD names the red lines only as a yardstick ("as loud as a sine that touches the red lines");
    // the graph cards hide nothing, so the wave and its red lines stay on screen above it.
    const YARDSTICK = (id: string, t: string) => (id === 'height' ? t.replace(/\bas loud as a sine that touches the red lines\b/, '') : t);
    assert.equal(tour('height').hide, undefined);
    for (const c of walk.tour.filter((x) => x.id !== 'readouts')) check(`tour.${c.id}`, YARDSTICK(c.id, c.line), asList(c.anchor) as string[]);
    for (const s of walk.steps) check(`${s.id}.notice`, s.notice, asList(s.noticeAnchor ?? s.anchor) as string[]);
    assert.deepEqual(bad, []);
  });
  it('a NOTICE lights only the drawing, a setting readout, and a control only where the NOTICE reads its setting (rule 65; nothing here is measured)', () => {
    // OVERSAMPLING has no readout: its key, which shows the pick, stands in where the NOTICE reads "With OFF … With ON".
    const names = (s: { notice: string }, a: string) => a === 'key:oversampling' && /^With OFF, [\s\S]* With ON, /.test(s.notice);
    for (const s of walk.steps) {
      const n = asList(s.noticeAnchor ?? s.anchor) as string[];
      assert.ok(n.some((a) => /^distortion\./.test(a)), `${s.id}: no part of the drawing`);
      assert.ok(n.every((a) => /^distortion\.(wave|in|out|graph|counts)$|^bezel:(type|drive|mix)$/.test(a) || names(s, a)), `${s.id}: ${n.join(', ')}`);
    }
    assert.deepEqual(STEP_IDS.map((id) => step(id).noticeAnchor), [
      ['distortion.out', 'distortion.graph'],
      ['distortion.out', 'distortion.graph'],
      ['bezel:type', 'distortion.out', 'distortion.graph'],
      ['key:oversampling', 'distortion.graph'],
      ['distortion.out', 'distortion.graph'],
    ]);
  });
  it('touch lights: every control lights a watch spot on the display; ▶ and the source their own keys', () => {
    assert.equal(TO.paramControl(walk, 'source'), 'src');
    assert.equal(TO.paramControl(walk, 'playing'), 'play');
    assert.deepEqual(TO.touchSpots(walk, 'drive'), ['lane:drive', 'key:drive', 'bezel:drive', 'distortion.out']);
    for (const c of ['lane:drive', 'key:drive', 'key:type', 'key:oversampling', 'key:mix', 'key:src', 'play']) {
      assert.ok(TO.watchSpots(walk, c).some((a: string) => /^distortion\./.test(a)), `${c}: no watch spot on the display`);
    }
    assert.deepEqual(TO.watchSpots(walk, 'key:oversampling'), ['distortion.counts']);
    assert.deepEqual(TO.watchSpots(walk, 'key:src'), ['distortion.in', 'distortion.graph']);
  });
});

describe('3b. one thing at a time (rule 40), each new thing explained the first time it is seen (rule 62)', () => {
  const at = (id: string) => walk.tour.findIndex((c) => c.id === id);
  it('the wave cards light only the wave and hide the FREQUENCY GRAPH, until the graph’s own card', () => {
    for (const id of ['display', 'zero']) assert.equal(tour(id).anchor, 'distortion.wave', id);
    for (const id of ['driven', 'colors']) assert.equal(tour(id).anchor, 'distortion.out', id);
    for (const id of ['display', 'zero', 'driven', 'colors']) assert.deepEqual(tour(id).hide, ['distortion.graph'], id);
    assert.equal(tour('graph').anchor, 'distortion.graph');
    assert.equal(at('graph'), 4);
    for (const c of walk.tour.slice(4)) assert.equal(c.hide, undefined, `${c.id}: hides nothing`);
  });
  it('rule 55: the reference point before the change: the wave, the 0 dBFS lines, DRIVEN, the colors; the graph, its scale, the NOTE, then what the bend adds', () => {
    for (const [a, b] of [['display', 'zero'], ['zero', 'driven'], ['driven', 'colors'], ['colors', 'graph'], ['graph', 'height'], ['height', 'note'], ['note', 'harmonics'], ['harmonics', 'aliases'], ['aliases', 'readouts']]) assert.ok(at(a) < at(b), `${a} before ${b}`);
    assert.equal(tour('display').line, 'On the display, a sine (a smooth wave with one frequency, one steady pitch) enters at IN, goes through the green DRIVE stage and leaves at OUT. The stage can make the wave louder and bend its shape.');
    assert.equal(tour('zero').line, 'The dashed red lines mark 0 dBFS (decibels full scale): the loudest level digital audio can hold. Quieter levels are minus numbers, so the sine at IN, at −20 dBFS, is well inside the lines.');
    assert.equal(tour('zero').title, 'THE RED LINES');
  });
  it('rule 54: the cards say the sound AND the picture', () => {
    assert.equal(tour('driven').line, 'The faint dashed wave at OUT is DRIVEN (before clip): the sine after DRIVE made it louder, and so taller. Its tops pass the red lines: too loud to hold. To clip is to cut off the part past the lines.');
    assert.equal(tour('colors').line, 'The colored wave at OUT is the sound that comes out. Its color shows its level: blue near the middle line, where it is quiet, then green, yellow and orange, up to red at the 0 dBFS lines.');
    assert.equal(tour('graph').line, 'The FREQUENCY GRAPH draws each frequency at OUT, from 100 to 20,000 Hz (hertz), as an upright line: low (deep) at the left, high (bright) at the right. 1k is 1,000 Hz and 10k is 10,000 Hz.');
    assert.equal(tour('height').line, 'A taller line is a louder frequency. A line that reaches 0 dBFS is as loud as a sine that touches the red lines. −20, −40 and −60 dBFS are each quieter than that. Under −60 dBFS, no line is drawn.');
  });
  it('each new thing is explained the first time it is seen: sine, bend, 0 dBFS, DRIVEN, clip, the FREQUENCY GRAPH, NOTE (and hertz), HARMONICS, ALIASES, PINK NOISE', () => {
    const firstWith = (re: RegExp) => walk.tour.find((c) => re.test(c.line))!;
    assert.equal(firstWith(/\bsine\b/).id, 'display');
    assert.match(firstWith(/\bsine\b/).line, /a sine \(a smooth wave with one frequency, one steady pitch\)/);
    assert.equal(firstWith(/\bbend\b/).id, 'display');
    assert.match(firstWith(/\bbend\b/).line, /can make the wave louder and bend its shape\./);
    assert.equal(firstWith(/\bdBFS\b/).id, 'zero');
    assert.match(firstWith(/\bdBFS\b/).line, /Quieter levels are minus numbers/);
    assert.equal(firstWith(/\bDRIVEN\b/).id, 'driven');
    assert.equal(firstWith(/\bclip\b/).id, 'driven');
    assert.match(firstWith(/\bclip\b/).line, /To clip is to cut off the part past the lines\.$/);
    assert.equal(firstWith(/\bFREQUENCY GRAPH\b/).id, 'graph');
    assert.equal(firstWith(/\bNOTE\b/).id, 'note');
    assert.match(firstWith(/\bNOTE\b/).line, /^The white line is the NOTE: the frequency of the sine going in\. NOTE reads 220 Hz now: the pitch you hear, 220 vibrations a second\./);
    assert.equal(firstWith(/\bPINK NOISE\b/).id, 'src');
    assert.match(firstWith(/\bPINK NOISE\b/).line, /PINK NOISE \(a hiss\)/);
    assert.equal(firstWith(/\bHARMONICS\b/).id, 'harmonics');
    assert.match(firstWith(/\bHARMONICS\b/).line, /^The amber lines are HARMONICS: new frequencies the bend adds, at whole multiples of the note,/);
    assert.equal(firstWith(/\bALIASES\b/).id, 'aliases');
    assert.match(firstWith(/\bALIASES\b/).line, /^ALIASES counts purple lines: wrong frequencies that are not multiples of the note\./);
  });
});

describe('4. tap targets: named, registered, in word order', () => {
  const ok = tapAnchors();
  const texts = (): { id: string; text: string; taps: string[] }[] => [
    { id: 'intro', text: `${walk.walkIntro!.learn} ${walk.walkIntro!.next}`, taps: walk.introTapTargets ?? [] },
    ...walk.tour.map((c) => ({ id: `tour.${c.id}`, text: c.line, taps: c.tapTargets ?? [] })),
    ...walk.steps.map((s) => ({ id: s.id, text: [...(s.keep ?? []).map((k) => k.hint), s.do].join(' '), taps: s.tapTargets ?? [] })),
    ...walk.tour.flatMap((c) => (c.requires ?? []).map((r) => ({ id: `tour.${c.id}.restore`, text: r.restore, taps: (r.tap ?? []) as string[] }))),
    ...walk.steps.flatMap((s) => (s.requires ?? []).map((r) => ({ id: `${s.id}.restore`, text: r.restore, taps: (r.tap ?? []) as string[] }))),
    { id: 'free', text: `${walk.freePlay} ${ST.SCREEN_INTRO_WALK_NOTE}`, taps: walk.freeTapTargets ?? [] },
  ];
  /** The words a target goes by on screen. */
  const WORDS: Record<string, RegExp> = {
    drive: /DRIVE/, type: /TYPE|HARD \(FLAT TOPS\)|SOFT \(ROUNDED\)|TUBE \(LOPSIDED\)/, oversampling: /OVERSAMPLING|ON \(CLEAN\)|OFF \(ALIASING\)/, mix: /MIX|100%|50% PARALLEL/,
    src: /SOURCE|SINE 220 Hz|SINE 5 kHz|PINK NOISE/, play: /play button/, guideMe: /GUIDE ME/, info: /ⓘ/,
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
  it('DRIVE holds the slider lane from the start (the page’s only slider): a step pulses the slider itself, never DRIVE’s key first', () => {
    for (const s of walk.steps) assert.ok(!(s.tapTargets ?? []).includes('key:drive'), `${s.id}: key:drive pulses instead of the DRIVE slider`);
    for (const r of [...walk.steps.flatMap((s) => s.requires ?? []), ...walk.tour.flatMap((c) => c.requires ?? [])]) assert.ok(!(r.tap ?? []).includes('key:drive'), `restore "${r.restore}": key:drive`);
    for (const s of walk.steps) assert.equal(TT.laneHintFor(walk, { kind: 'do', at: 0, step: s, n: 1 } as Parameters<typeof TT.laneHintFor>[1], 'drive', { ...START, drive: 30 }), null, s.id);
  });
  it('the tour cards pulse their own key; the steps pulse key → chip → next key, the kept values first', () => {
    for (const c of walk.tour.filter((x) => ['drive', 'type', 'oversampling', 'mix', 'src', 'play'].includes(x.id))) assert.deepEqual(c.tapTargets, (c.introduces ?? []).slice(0, 1), c.id);
    for (const c of walk.tour.filter((x) => !['drive', 'type', 'oversampling', 'mix', 'src', 'play'].includes(x.id))) assert.equal(c.tapTargets, undefined, c.id);
    assert.deepEqual(step('distortion.gain').tapTargets, ['key:type', 'chip:type', 'key:mix', 'chip:mix', 'lane:drive', 'play']);
    assert.deepEqual(step('distortion.clip').tapTargets, ['key:type', 'chip:type', 'key:oversampling', 'chip:oversampling', 'key:mix', 'chip:mix', 'key:src', 'chip:src', 'lane:drive']);
    assert.deepEqual(step('distortion.lopsided').tapTargets, ['key:mix', 'chip:mix', 'key:src', 'chip:src', 'lane:drive', 'key:type', 'chip:type']);
    assert.deepEqual(step('distortion.aliasing').tapTargets, ['lane:drive', 'key:type', 'chip:type', 'key:mix', 'chip:mix', 'key:src', 'chip:src', 'key:oversampling', 'chip:oversampling']);
    assert.deepEqual(step('distortion.parallel').tapTargets, ['lane:drive', 'key:type', 'chip:type', 'key:src', 'chip:src', 'key:mix', 'chip:mix']);
  });
  const now = (id: string, st: State, tray: string | null = null, blocked?: Record<string, string>) => {
    const s = step(id);
    return TT.pulseTargets(s.tapTargets!, { walk, rule: s.done, keep: (s.keep ?? []).map((k) => k.rule), state: { ...START, ...st }, used: new Set<string>(), tray, blocked }, () => true);
  };
  it('the pulse walks the DO one target at a time, the kept values first; a blocked play button (the web) never pulses', () => {
    // Step 1 from the opening values: HARD is already there, so the slider pulses, then play.
    assert.deepEqual(now('distortion.gain', {}), ['lane:drive']);
    assert.deepEqual(now('distortion.gain', { type: 2 }), ['key:type']);
    assert.deepEqual(now('distortion.gain', { type: 2 }, 'type'), ['chip:type']);
    assert.deepEqual(now('distortion.gain', { mix: 0.5 }), ['key:mix']);
    assert.deepEqual(now('distortion.gain', { mix: 0.5 }, 'mix'), ['chip:mix']);
    assert.deepEqual(now('distortion.gain', { type: 2, mix: 0.5 }), ['key:type'], 'dock order: TYPE first');
    assert.deepEqual(now('distortion.gain', { drive: 12 }), ['play']);
    assert.deepEqual(now('distortion.gain', { drive: 12 }, null, { playing: 'web' }), []);
    // Step 2 after step 1 (DRIVE +12): the slider; a moved keep first, in dock order.
    assert.deepEqual(now('distortion.clip', { drive: 12 }), ['lane:drive']);
    assert.deepEqual(now('distortion.clip', { drive: 12, type: 1 }), ['key:type']);
    assert.deepEqual(now('distortion.clip', { drive: 12, oversampling: 0 }), ['key:oversampling']);
    assert.deepEqual(now('distortion.clip', { drive: 12, mix: 0.5 }), ['key:mix']);
    assert.deepEqual(now('distortion.clip', { drive: 12, srcHz: 5000 }), ['key:src']);
    assert.deepEqual(now('distortion.clip', { drive: 12, srcHz: 5000 }, 'src'), ['chip:src']);
    // Step 3 after step 2 (DRIVE +36): the slider to +24, then TYPE (its seq keeps the pulse until both picks are made).
    assert.deepEqual(now('distortion.lopsided', { drive: 36 }), ['lane:drive']);
    assert.deepEqual(now('distortion.lopsided', { drive: 24 }), ['key:type']);
    assert.deepEqual(now('distortion.lopsided', { drive: 24 }, 'type'), ['chip:type']);
    assert.deepEqual(now('distortion.lopsided', { drive: 36, mix: 0.5 }), ['key:mix']);
    assert.deepEqual(now('distortion.lopsided', { drive: 36, srcHz: 5000 }), ['key:src']);
    // Step 4 after step 3 (+24, HARD): SOURCE, then OVERSAMPLING once SINE 5 kHz is on; a moved keep first.
    assert.deepEqual(now('distortion.aliasing', {}), ['key:src']);
    assert.deepEqual(now('distortion.aliasing', {}, 'src'), ['chip:src']);
    assert.deepEqual(now('distortion.aliasing', { srcHz: 5000 }), ['key:oversampling']);
    assert.deepEqual(now('distortion.aliasing', { srcHz: 5000 }, 'oversampling'), ['chip:oversampling']);
    assert.deepEqual(now('distortion.aliasing', { drive: 30 }), ['lane:drive']);
    assert.deepEqual(now('distortion.aliasing', { type: 2 }), ['key:type']);
    assert.deepEqual(now('distortion.aliasing', { mix: 0.5 }), ['key:mix']);
    // Step 5 after step 4 (SINE 5 kHz): SOURCE, then MIX; DRIVE and TYPE (keeps) first while off.
    assert.deepEqual(now('distortion.parallel', { srcHz: 5000 }), ['key:src']);
    assert.deepEqual(now('distortion.parallel', {}), ['key:mix']);
    assert.deepEqual(now('distortion.parallel', {}, 'mix'), ['chip:mix']);
    assert.deepEqual(now('distortion.parallel', { drive: 30 }), ['lane:drive']);
    assert.deepEqual(now('distortion.parallel', { type: 2 }), ['key:type']);
  });
});

describe('5. the text is always true for what is on screen', () => {
  it('every step and card declares what its words need (an empty list = checked, needs nothing)', () => {
    for (const s of walk.steps) assert.ok(Array.isArray(s.requires), s.id);
    for (const c of walk.tour) assert.ok(Array.isArray(c.requires), c.id);
  });
  const kept = (s: Step) => (s.keep ?? []).map((k) => JSON.stringify(k.rule));
  const K = {
    drive24: JSON.stringify({ param: 'drive', near: 24 }),
    hard: JSON.stringify({ param: 'type', eq: 0 }),
    osOn: JSON.stringify({ param: 'oversampling', eq: 1 }),
    mix100: JSON.stringify({ param: 'mix', eq: 1 }),
    sine220: JSON.stringify({ param: 'srcHz', eq: 220 }),
  };
  it('RATCHET: only step 1, whose DO says to press play, needs it; no step asks for it with a "First, …" line', () => {
    const hasPlaying = (s: Step) => E.ruleLeaves(F.stepRule(s) as Rule).some((r: Rule) => 'state' in r && r.state === 'playing');
    for (const s of walk.steps) assert.equal(hasPlaying(s), s.id === 'distortion.gain', `${s.id}: play only where the DO asks for it`);
    for (const s of walk.steps) assert.ok(!(s.requires ?? []).some((r) => E.ruleParams(r.rule).includes('playing')), `${s.id}: no play requirement`);
    for (const s of walk.steps) assert.ok(!(s.keep ?? []).some((k) => /play button/.test(k.hint)), `${s.id}: no "First, tap the play button" line`);
  });
  it('each NOTICE’s numbers hold only at the other controls’ values: kept (asked for only while off), in dock order, and part of the done rule', () => {
    // Step 1: "one line" and "HARMONICS reads 0" are HARD's (SOFT draws 1 at +12 dB, TUBE 2);
    // "only to −8 dBFS" is OUT at MIX 100% (50%: about −12 dBFS).
    assert.deepEqual(kept(step('distortion.gain')), [K.hard, K.mix100]);
    // Step 2: "HARMONICS reads 30" is HARD, OVERSAMPLING ON (OFF: 34), MIX 100% (50%: 24) on SINE 220 Hz.
    assert.deepEqual(kept(step('distortion.clip')), [K.hard, K.osOn, K.mix100, K.sine220]);
    // Step 3: the bottom past its line needs MIX 100%; "440 Hz" needs SINE 220 Hz.
    assert.deepEqual(kept(step('distortion.lopsided')), [K.mix100, K.sine220]);
    // Step 4: "7" and "3" are DRIVE +24 dB, HARD, MIX 100%.
    assert.deepEqual(kept(step('distortion.aliasing')), [K.drive24, K.hard, K.mix100]);
    // Step 5: DRIVE +24 dB and HARD carried from steps 3 and 4.
    assert.deepEqual(kept(step('distortion.parallel')), [K.drive24, K.hard]);
    for (const s of walk.steps) {
      const done = JSON.stringify(s.done);
      for (const k of kept(s)) assert.ok(done.includes(k), `${s.id}: ${k} is kept but not judged`);
    }
    assert.deepEqual(walk.steps.map((s) => s.requires), [[DISTORTION_NEEDS.sine], [], [], [], []], 'step 1 needs a sine (its DO does not pick one); every other need is a keep or its own DO');
  });
  it('RATCHET: a step’s `requires` never names a value the NEXT step’s DO changes', () => {
    for (let i = 0; i + 1 < walk.steps.length; i++) {
      for (const r of walk.steps[i].requires ?? []) assert.equal(RQ.nextTaskBreaks(r, walk.steps[i + 1]), false, `${walk.steps[i].id} → ${walk.steps[i + 1].id}`);
    }
  });
  it('RATCHET: no step asks for a pick that is already set when the step before it ends (a seq is a change: each of its values follows a different one)', () => {
    let s: State = { ...START, drive: 12, playing: true };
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
    // Step 2 leaves DRIVE on +36; step 3 on +24 and HARD; step 4 SINE 5 kHz, OVERSAMPLING ON; step 5 SINE 220 Hz, MIX 50%.
    assert.deepEqual(s, { ...START, playing: true, drive: 24, type: 0, oversampling: 1, srcHz: 220, mix: 0.5 });
  });
  it('the Tour: the sine cards need a sine; the NOTE, HARMONICS, ALIASES and OVERSAMPLING cards SINE 220 Hz; DRIVEN, HARMONICS and TYPE a bent wave; the rest nothing', () => {
    assert.deepEqual(Object.keys(DISTORTION_NEEDS), ['sine', 'sine220', 'drive24'], 'no MIX need: no card counts on MIX');
    const need: Record<string, unknown[]> = {
      display: [DISTORTION_NEEDS.sine], zero: [DISTORTION_NEEDS.sine], driven: [DISTORTION_NEEDS.sine, DISTORTION_NEEDS.drive24], colors: [],
      graph: [DISTORTION_NEEDS.sine], height: [DISTORTION_NEEDS.sine], note: [DISTORTION_NEEDS.sine220],
      harmonics: [DISTORTION_NEEDS.sine220, DISTORTION_NEEDS.drive24], aliases: [DISTORTION_NEEDS.sine220],
      readouts: [], drive: [], type: [DISTORTION_NEEDS.drive24], oversampling: [DISTORTION_NEEDS.sine220], mix: [], src: [], noise: [], play: [],
    };
    for (const c of walk.tour) assert.deepEqual(c.requires, need[c.id], c.id);
    for (const c of walk.tour) assert.equal(c.nextRequires, undefined, c.id);
    const v = (id: string) => ({ kind: 'tour', at: 2, card: tour(id), first: false }) as View;
    for (const c of walk.tour) assert.equal(RQ.viewRestore(v(c.id), START), null, `${c.id} at the opening values`);
    const pink = { ...START, source: 'pink', srcHz: 0 };
    for (const id of ['display', 'zero', 'graph', 'height']) {
      assert.deepEqual(RQ.viewRestore(v(id), pink)!.lines, [DISTORTION_NEEDS.sine.restore], id);
      assert.deepEqual(RQ.viewRestore(v(id), pink)!.tap, ['key:src', 'chip:src'], id);
      assert.equal(RQ.viewRestore(v(id), { ...START, srcHz: 5000 }), null, `${id}: either sine`);
    }
    for (const id of ['note', 'aliases', 'oversampling']) assert.deepEqual(RQ.viewRestore(v(id), { ...START, srcHz: 5000 })!.lines, [DISTORTION_NEEDS.sine220.restore], id);
    assert.deepEqual(RQ.viewRestore(v('harmonics'), { ...START, srcHz: 5000, drive: 12 })!.lines, [DISTORTION_NEEDS.sine220.restore, DISTORTION_NEEDS.drive24.restore]);
    assert.deepEqual(RQ.viewRestore(v('type'), { ...START, drive: 12 })!.tap, ['lane:drive']);
    assert.deepEqual(RQ.viewRestore(v('driven'), { ...START, drive: 12 })!.lines, [DISTORTION_NEEDS.drive24.restore]);
    assert.deepEqual(RQ.viewRestore(v('driven'), pink)!.lines, [DISTORTION_NEEDS.sine.restore]);
    assert.equal(RQ.viewRestore(v('driven'), { ...START, mix: 0.5 }), null, 'the dashed DRIVEN wave is drawn before MIX');
    for (const id of ['readouts', 'noise', 'mix', 'colors']) assert.equal(RQ.viewRestore(v(id), { ...pink, mix: 0.5, drive: 6 }), null, `${id} needs nothing`);
    assert.equal(DISTORTION_NEEDS.sine.restore, 'To see the sine, tap SOURCE if its settings are closed, and pick SINE 220 Hz (hertz).');
    assert.equal(DISTORTION_NEEDS.sine220.restore, 'To see the note at 220 Hz (hertz), tap SOURCE if its settings are closed, and pick SINE 220 Hz.');
    assert.equal(DISTORTION_NEEDS.drive24.restore, 'To see the wave bent, drag the DRIVE slider to +24 dB (decibels) or more.');
  });
  it('the "First, …" lines: each kept value, in dock order; with all met, the DO alone; later steps say "Next, …" (owner 2026-12-04)', () => {
    assert.deepEqual(RQ.stepDoNow(step('distortion.gain'), START).lead, []);
    assert.deepEqual(RQ.stepDoNow(step('distortion.gain'), { ...START, type: 1 }).lead, ['First, tap TYPE if its settings are closed, and pick HARD (FLAT TOPS).']);
    assert.deepEqual(RQ.stepDoNow(step('distortion.gain'), { ...START, type: 1, mix: 0.5 }).lead, [
      'First, tap TYPE if its settings are closed, and pick HARD (FLAT TOPS).',
      'Then tap MIX if its settings are closed, and pick 100%.',
    ]);
    // Rule 31: never "set TYPE to HARD" while it is HARD: the DO itself does not name TYPE or MIX.
    assert.doesNotMatch(step('distortion.gain').do, /TYPE|HARD|MIX/);
    const two = RQ.stepDoNow(step('distortion.clip'), { ...START, drive: 12, type: 1, oversampling: 0, mix: 0.5, srcHz: 5000 });
    assert.deepEqual(two.lead, [
      'First, tap TYPE if its settings are closed, and pick HARD (FLAT TOPS).',
      'Then tap OVERSAMPLING if its settings are closed, and pick ON (CLEAN).',
      'Then tap MIX if its settings are closed, and pick 100%.',
      'Then tap SOURCE if its settings are closed, and pick SINE 220 Hz.',
    ]);
    assert.equal(two.text, step('distortion.clip').do);
    assert.deepEqual(RQ.leadForStep(two.lead, 2)[0], 'Next, tap TYPE if its settings are closed, and pick HARD (FLAT TOPS).');
    assert.deepEqual(RQ.stepDoNow(step('distortion.clip'), { ...START, drive: 12 }).lead, []);
    assert.deepEqual(RQ.stepDoNow(step('distortion.lopsided'), { ...START, drive: 36, mix: 0.5, srcHz: 5000 }).lead, ['First, tap MIX if its settings are closed, and pick 100%.', 'Then tap SOURCE if its settings are closed, and pick SINE 220 Hz.']);
    assert.deepEqual(RQ.stepDoNow(step('distortion.aliasing'), { ...START, drive: 36, type: 2, mix: 0.5 }).lead, [
      'First, drag the DRIVE slider to +24 dB.',
      'Then tap TYPE if its settings are closed, and pick HARD (FLAT TOPS).',
      'Then tap MIX if its settings are closed, and pick 100%.',
    ]);
    assert.deepEqual(RQ.stepDoNow(step('distortion.aliasing'), START).lead, []);
    assert.deepEqual(RQ.stepDoNow(step('distortion.parallel'), { ...START, drive: 30, type: 2 }).lead, ['First, drag the DRIVE slider to +24 dB.', 'Then tap TYPE if its settings are closed, and pick HARD (FLAT TOPS).']);
    assert.deepEqual(RQ.stepDoNow(step('distortion.parallel'), { ...START, srcHz: 5000 }).lead, [], 'step 5’s DO picks SINE 220 Hz itself');
    for (const id of ['distortion.aliasing', 'distortion.parallel']) assert.doesNotMatch(step(id).do, /\bKeep\b|HARD|DRIVE/, id);
    for (const s of walk.steps) for (const k of s.keep ?? []) assert.match(k.hint, /^First, /, `${s.id}: authored as "First, …" (the engine says "Next, …" after step 1)`);
    // Each "First, …" line is ONE instruction that says what to tap or drag.
    for (const s of walk.steps) for (const k of s.keep ?? []) {
      assert.equal(k.hint.split(/(?<=[.!?])\s+/).length, 1, `${s.id}: "${k.hint}" is not one instruction`);
      assert.match(k.hint, /\b(tap|drag|pick)\b/i, `${s.id}: "${k.hint}"`);
    }
  });
  it('RATCHET: a tap on a key whose settings are open closes them: every hint, restore and DO that taps a key says "if its settings are closed"', () => {
    const TAPS_KEY = /\b[Tt]ap (TYPE|OVERSAMPLING|MIX|SOURCE|DRIVE)\b/;
    const lines = [
      ...walk.steps.flatMap((s) => [{ id: `${s.id}.do`, text: s.do }, ...(s.keep ?? []).map((k, i) => ({ id: `${s.id}.keep${i}`, text: k.hint })), ...(s.requires ?? []).map((r, i) => ({ id: `${s.id}.restore${i}`, text: r.restore }))]),
      ...walk.tour.flatMap((c) => (c.requires ?? []).map((r) => ({ id: `tour.${c.id}.restore`, text: r.restore }))),
      ...Object.entries(DISTORTION_NEEDS).map(([k, n]) => ({ id: `needs.${k}`, text: (n as { restore: string }).restore })),
    ];
    let n = 0;
    for (const l of lines) {
      for (const m of l.text.matchAll(/\b[Tt]ap (TYPE|OVERSAMPLING|MIX|SOURCE|DRIVE)\b[^.]*/g)) {
        n++;
        assert.match(m[0], /^[Tt]ap [A-Z]+ if its settings are closed, and /, `${l.id}: "${m[0]}"`);
      }
    }
    assert.ok(n >= 15, `${n} key taps read`);
    assert.ok(lines.some((l) => TAPS_KEY.test(l.text)));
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
});

// Every claim, at every setting the rules still allow (owner 2026-12-04: "the text is always true for what is on screen").
describe('5b. every claim, swept over every setting its rules still allow', () => {
  const dbfs = (x: number) => 20 * Math.log10(x);
  const peak = (c: number[]) => Math.max(...c.map(Math.abs));
  it('step 1 (+12 dB): round, inside the red lines; DRIVE turns the sine up only to −8 dBFS; one line, the white NOTE; HARMONICS reads 0', () => {
    const states = allowed(stepRules(step('distortion.gain')));
    // Free: OVERSAMPLING and which sine.
    assert.equal(states.length, 4);
    for (const s of states) {
      const c = outAt(s);
      assert.ok(peak(c) < 1, `${desc(s)}: inside the lines`);
      assert.equal(Math.round(dbfs(peak(c))), -8, `${desc(s)}: OUT at −8 dBFS`);
      assert.deepEqual(partsAt(s).map((x) => x.kind), ['note'], `${desc(s)}: one line, the NOTE`);
      assert.equal(harmonics(s), 0, desc(s));
    }
    assert.match(step('distortion.gain').notice, /^At OUT the wave is round and inside the red 0 dBFS lines: DRIVE turns the sine up only to −8 dBFS\. The FREQUENCY GRAPH draws one line, the white NOTE, and HARMONICS reads 0: you hear the note alone\.$/);
    // Each keep is needed, and the WHY's "SOFT and TUBE start to bend it at a lower DRIVE": they already add harmonics at +12 dB;
    // at MIX 50% OUT is about −12 dBFS, not −8.
    assert.equal(harmonics({ ...START, drive: 12, type: 1 }), 1);
    assert.equal(harmonics({ ...START, drive: 12, type: 2 }), 2);
    assert.equal(Math.round(dbfs(peak(outCycle('hard', 12, 0.5)))), -12);
    assert.match(step('distortion.gain').why, /^On HARD \(FLAT TOPS\), a wave inside the red lines is only made louder: it keeps its shape, so no new frequencies \(harmonics\) are added\. SOFT \(ROUNDED\) and TUBE \(LOPSIDED\) start to bend it at a lower DRIVE\.$/);
  });
  it('step 2 (+36 dB): cut flat at the red lines (the flat parts red); amber lines beside the NOTE; HARMONICS reads 30; 660 and 1100 Hz among them', () => {
    const states = allowed(stepRules(step('distortion.clip')));
    assert.deepEqual(states.map(desc), ['DRIVE 36, TYPE hard, OS 1, MIX 1, sine 220']);
    const s = states[0];
    const c = outAt(s);
    const flat = c.filter((y) => Math.abs(y) >= 0.99999).length / c.length;
    assert.ok(flat > 0.8, `${flat}: most of each cycle on the lines`);
    assert.equal(harmonics(s), 30);
    for (const hz of [660, 1100]) assert.equal(lineAt(s, hz)?.kind, 'harmonic', `${hz} Hz`);
    assert.match(step('distortion.clip').notice, /HARMONICS reads 30: you hear new frequencies\.$/);
    // The WHY: the −20 dBFS sine reaches the lines (0 dBFS) at +20 dB, and passes them above it.
    assert.match(step('distortion.clip').why, /^The sine starts at −20 dBFS, so a DRIVE above \+20 dB pushes it past the red lines/);
    assert.ok(0.1 * Math.pow(10, 20 / 20) <= 1 && 0.1 * Math.pow(10, 21 / 20) > 1);
    assert.match(step('distortion.clip').why, /such as 660 Hz and 1100 Hz: three and five times 220 Hz\.$/);
    // Each keep is needed: OVERSAMPLING OFF 34, MIX 50% 24, SOFT 12, TUBE 21, SINE 5 kHz 1.
    assert.deepEqual([{ oversampling: 0 }, { mix: 0.5 }, { type: 1 }, { type: 2 }, { srcHz: 5000 }].map((o) => harmonics({ ...s, ...o })), [34, 24, 12, 21, 1]);
  });
  it('step 3 (+24 dB): on TUBE the top flattens under its line and the bottom reaches its line; a 440 Hz line beside the NOTE; on HARD top and bottom alike, and no 440 Hz line', () => {
    const states = allowed(stepRules(step('distortion.lopsided')));
    // Free: TYPE (the task) and OVERSAMPLING.
    assert.equal(states.length, 6);
    for (const os of [1, 0]) {
      const tube = { ...START, oversampling: os, type: 2 };
      const hard = { ...START, oversampling: os, type: 0 };
      const ct = outAt(tube);
      assert.ok(Math.max(...ct) < 0.8 && Math.max(...ct) > 0.75, `TUBE top ${Math.max(...ct)}: under its line`);
      assert.ok(Math.min(...ct) <= -1 && Math.min(...ct) > -1.05, `TUBE bottom ${Math.min(...ct)}: reaches its line`);
      assert.equal(lineAt(tube, 440)?.kind, 'harmonic', 'TUBE: a line at 440 Hz');
      assert.deepEqual(partsAt(tube).filter((p) => p.hz > 220 && p.hz < 440), [], 'TUBE: 440 Hz is the line next to the NOTE');
      // The WHY: even harmonics at two, four and six times the note.
      for (const hz of [440, 880, 1320]) assert.equal(lineAt(tube, hz)?.kind, 'harmonic', `TUBE: ${hz} Hz`);
      const ch = outAt(hard);
      assert.equal(Math.max(...ch), 1);
      assert.equal(Math.min(...ch), -1);
      assert.equal(lineAt(hard, 440), undefined, 'HARD: no 440 Hz line');
      assert.deepEqual(partsAt(hard).filter((p) => (p.hz / 220) % 2 === 0), [], 'HARD: only odd harmonics');
      for (const hz of [660, 1100, 1540]) assert.equal(lineAt(hard, hz)?.kind, 'harmonic', `HARD: ${hz} Hz (three, five and seven times the note)`);
    }
    assert.match(step('distortion.lopsided').notice, /^On TUBE the top goes flat under its red line; the bottom reaches its red line\. A 440 Hz amber line stands beside the white NOTE\. On HARD, top and bottom are cut the same, and the 440 Hz line is gone\.$/);
    assert.match(step('distortion.lopsided').why, /^An uneven bend adds even harmonics, at two, four and six times the note \(440, 880 and 1320 Hz\), beside odd ones\. HARD cuts top and bottom the same, so it makes only odd ones \(three, five, seven times\)\./);
    // The NOTICE shows after the task's last pick: HARD (rule 15).
    const last = (step('distortion.lopsided').done as { all: Rule[] }).all.find((r) => 'seq' in r) as { seq: Rule[] };
    assert.deepEqual(last.seq, [{ param: 'type', eq: 2 }, { param: 'type', eq: 0 }]);
    // Each keep is needed: MIX 50% keeps the bottom inside; SINE 5 kHz has no 440 Hz line.
    assert.ok(Math.min(...outCycle('tube', 24, 0.5)) > -1);
    assert.equal(lineAt({ ...START, type: 2, srcHz: 5000 }, 440), undefined);
  });
  it('step 4 (SINE 5 kHz, +24 dB, HARD, MIX 100%): OFF draws 7 ALIASES on both sides of the NOTE, the tallest past −40 dBFS; ON draws 3, every one under −40 dBFS', () => {
    const states = allowed(stepRules(step('distortion.aliasing')));
    assert.deepEqual(states.map(desc), ['DRIVE 24, TYPE hard, OS 1, MIX 1, sine 5000', 'DRIVE 24, TYPE hard, OS 0, MIX 1, sine 5000']);
    const off = { ...START, srcHz: 5000, oversampling: 0 };
    const on = { ...START, srcHz: 5000, oversampling: 1 };
    assert.equal(aliases(off), 7);
    const a = partsAt(off).filter((p) => p.kind === 'alias');
    assert.ok(a.some((p) => p.hz < 5000) && a.some((p) => p.hz > 5000), 'on both sides of the NOTE');
    assert.ok(C.distLoudestAliasDb(partsAt(off))! > -40);
    assert.equal(aliases(on), 3);
    assert.ok(C.distLoudestAliasDb(partsAt(on))! < -40);
    assert.ok(lineAt(on, 5000)?.kind === 'note' && lineAt(off, 5000)?.kind === 'note', 'the white NOTE');
    assert.match(step('distortion.aliasing').notice, /^With OFF, ALIASES reads 7: purple lines stand on both sides of the white NOTE, and the tallest passes the −40 dBFS line\. With ON, ALIASES reads 3, and every purple line ends under −40 dBFS\.$/);
    // The WHY: HARD makes odd harmonics only, 15, 25, 35 kHz…; the page holds up to half its sample rate (24 kHz).
    assert.equal(C.DIST_FS / 2, 24000);
    assert.ok(15000 < C.DIST_FS / 2 && 25000 > C.DIST_FS / 2);
    assert.deepEqual(partsAt(on).filter((p) => p.kind === 'harmonic').map((p) => p.hz), [15000]);
    assert.match(step('distortion.aliasing').why, /^A 5 kHz note’s harmonics are at 15, 25 and 35 kHz and higher\. Digital audio here holds nothing above about 24 kHz, so from 25 kHz up they come out at wrong frequencies instead \(aliasing\)\./);
    // Each keep is needed: at +30 dB OFF draws 6; on TUBE 2; at MIX 50% ON draws 2.
    assert.equal(aliases({ ...off, drive: 30 }), 6);
    assert.equal(aliases({ ...off, type: 2 }), 2);
    assert.equal(aliases({ ...on, mix: 0.5 }), 2);
  });
  it('step 5 (MIX 50% PARALLEL, +24 dB, HARD, SINE 220 Hz): the colored wave about half the lines; every line shorter; HARMONICS 15 → 10, five under −60 dBFS', () => {
    const states = allowed(stepRules(step('distortion.parallel')));
    assert.equal(states.length, 2, 'free: OVERSAMPLING');
    for (const s of states) {
      const pk = peak(outAt(s));
      assert.ok(Math.abs(pk - 0.55) < 0.005, `${desc(s)}: ${pk}`);
      const full = partsAt({ ...s, mix: 1 });
      const half = partsAt(s);
      assert.equal(C.distHarmonicCount(full), 15);
      assert.equal(C.distHarmonicCount(half), 10);
      for (const p of half) {
        const q = full.find((x) => x.hz === p.hz)!;
        assert.ok(q && q.db > p.db, `${p.hz} Hz shorter`);
        if (p.kind === 'harmonic') assert.ok(Math.abs(q.db - p.db - 20 * Math.log10(2)) < 1e-6, 'the same harmonic, only quieter (−6 dB)');
      }
      const gone = full.filter((p) => p.kind === 'harmonic' && !half.some((x) => x.hz === p.hz));
      assert.equal(gone.length, 5);
      for (const p of gone) assert.ok(p.db - 20 * Math.log10(2) <= C.DIST_DB_FLOOR, `${p.hz} Hz under −60 dBFS`);
    }
    assert.match(step('distortion.parallel').notice, /^The sound gets quieter: the colored wave drops to about half the height of the red lines\. Every line on the FREQUENCY GRAPH gets shorter\. HARMONICS falls from 15 to 10: five are too quiet to draw\.$/);
    // The WHY: the clean copy (0.1) is about 20 dB under the bent one (its peak, 1.0, on the lines).
    assert.equal(Math.round(dbfs(1 / 0.1)), 20);
    assert.match(step('distortion.parallel').why, /^Here the clean copy is about 20 dB quieter than the bent one/);
  });
  it('THE RED LINES card: the sine at IN is −20 dBFS, well inside them', () => {
    assert.equal(Math.round(dbfs(C.DIST_SCOPE_IN_PEAK)), -20);
  });
  it('THE DRIVEN card (a sine, DRIVE +24 dB or more): the dashed wave’s tops reach past the red lines', () => {
    for (const d of DRIVE_GRID.filter((x) => x >= 24)) assert.ok(0.1 * Math.pow(10, d / 20) > 1, `+${d} dB`);
    assert.match(FLOW, /const drivenPeak = DIST_IN_PEAK \* Math\.pow\(10, driveDb \/ 20\);/);
  });
  it('THE HOW LOUD card: a line at 0 dBFS is a sine whose peaks touch the red lines (at +20 dB HARD the unclipped sine peaks on them, and its line reads 0 dBFS)', () => {
    const touch = { ...START, drive: 20 };
    assert.ok(Math.abs(peak(outAt(touch)) - 1) < 1e-9, 'its peaks on the lines');
    assert.ok(Math.abs(C.distNoteDb(partsAt(touch))!) < 0.05, `its line at ${C.distNoteDb(partsAt(touch))} dBFS`);
    assert.doesNotMatch(tour('height').line, /0 dBFS is the loudest level/, 'a clipped note’s own line passes 0 dBFS (section 10)');
  });
  it('THE NOTE card: NOTE reads 220 Hz, and an unbent sine is one line', () => {
    for (const s of allowed(cardRules('note'))) assert.equal(C.distNoteText(s.srcHz as number), '220 Hz');
    for (const d of DRIVE_GRID.filter((x) => x <= 20)) assert.equal(partsAt({ ...START, drive: d }).length, 1, `HARD +${d} dB`);
  });
  it('THE HARMONICS card: 660 Hz and 1100 Hz are drawn at every setting it allows (SINE 220 Hz, DRIVE +24 dB or more)', () => {
    const states = allowed(cardRules('harmonics'));
    assert.equal(states.length, 13 * 3 * 2 * 2);
    for (const s of states) for (const hz of [660, 1100]) assert.equal(lineAt(s, hz)?.kind, 'harmonic', `${desc(s)}: ${hz} Hz`);
  });
  it('THE ALIASES and OVERSAMPLING cards: "ALIASES reads 0 now" and "On this 220 Hz sine, ALIASES reads 0 either way" at every setting they allow', () => {
    for (const id of ['aliases', 'oversampling']) {
      const states = allowed(cardRules(id));
      assert.equal(states.length, 31 * 3 * 2 * 2, id);
      for (const s of states) assert.equal(aliases(s), 0, `${id}: ${desc(s)}`);
    }
    assert.match(tour('aliases').line, /ALIASES reads 0 now: none is loud enough to draw\.$/);
    assert.match(tour('oversampling').line, /On this 220 Hz sine, ALIASES reads 0 either way\.$/);
  });
  it('THE OVERSAMPLING card’s "ON removes most of the too-high harmonics before they turn into ALIASES": on SINE 5 kHz, ON never draws more ALIASES than OFF, and its tallest is always lower', () => {
    let shows = 0;
    for (const s of GRID.filter((x) => x.srcHz === 5000 && x.oversampling === 0)) {
      const off = partsAt(s);
      const on = partsAt({ ...s, oversampling: 1 });
      if (C.distAliasCount(off) === 0) continue;
      shows++;
      assert.ok(C.distAliasCount(on) <= C.distAliasCount(off), desc(s));
      const lo = C.distLoudestAliasDb(on);
      assert.ok(lo === null || lo < C.distLoudestAliasDb(off)!, desc(s));
    }
    assert.ok(shows > 20, `${shows} settings show it`);
    assert.match(tour('oversampling').line, /ON removes most of the too-high harmonics before they turn into ALIASES\./);
  });
  it('THE MIX card (no needs): 50% PARALLEL makes the colored wave at OUT smaller at every DRIVE and TYPE, and the clean copy from IN is always the quieter one', () => {
    for (const t of TYPES) for (const d of DRIVE_GRID) {
      assert.ok(peak(outCycle(t, d, 0.5)) < peak(outCycle(t, d, 1)), `${t} +${d} dB`);
      assert.ok(peak(outCycle(t, d, 1)) > C.DIST_SCOPE_IN_PEAK, `${t} +${d} dB: the bent copy is louder than the −20 dBFS clean one`);
    }
  });
  it('THE TYPE card (DRIVE +24 dB or more): HARD cuts the tops flat; TUBE bends the top more than the bottom', () => {
    for (const d of DRIVE_GRID.filter((x) => x >= 24)) {
      const h = outCycle('hard', d, 1);
      assert.ok(h.filter((y) => Math.abs(y) >= 0.99999).length > h.length * 0.4, `HARD +${d}: flat tops`);
      // At MIX 50% the cut part still varies by under a tenth of the peak.
      const hm = outCycle('hard', d, 0.5);
      const pk = Math.max(...hm);
      const top = hm.filter((_, i) => Math.abs(h[i]) >= 0.99999 && h[i] > 0);
      assert.ok(pk - Math.min(...top) < 0.1 * pk, `HARD +${d}, MIX 50%`);
      for (const mix of [1, 0.5]) {
        const tb = outCycle('tube', d, mix);
        assert.ok(Math.max(...tb) < -Math.min(...tb), `TUBE +${d}, MIX ${mix}: the top flattened lower than the bottom`);
      }
    }
  });
  it('THE SOURCE and PINK NOISE cards: on a sine the white NOTE line stands at its frequency; PINK NOISE draws no lines, and the wave is labeled NOISE · SINE DRAWN', () => {
    for (const hz of [220, 5000]) for (const s of GRID.filter((x) => x.srcHz === hz)) assert.equal(lineAt(s, hz)?.kind, 'note', desc(s));
    for (const s of GRID.filter((x) => x.source === 'pink')) assert.deepEqual(partsAt(s), [], desc(s));
    assert.match(tour('src').line, /On a sine, the white NOTE line moves to its frequency, the pitch you hear\.$/);
    assert.equal(tour('noise').line, 'PINK NOISE has every frequency at once, so the FREQUENCY GRAPH draws no lines for it. The wave is still drawn as a sine, labeled NOISE · SINE DRAWN, so you can see the bend. You hear it in the hiss.');
    assert.match(FLOW, /note=\{srcIsNoise \? 'NOISE · SINE DRAWN' : 'IN = −20 dBFS sine'\}/);
  });
  it('THE DRIVE card: +12 dB takes the −20 dBFS sine to −8 dBFS', () => {
    assert.equal(-20 + 12, -8);
    assert.equal(Math.round(C.distNoteDb(partsAt({ ...START, drive: 12 }))!), -8);
    assert.match(tour('drive').line, /\+12 dB \w+ −20 dBFS to −8 dBFS\./);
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
    go({ drive: 12 });
    assert.equal(n(), 1, '▶ not pressed yet');
    go({ playing: true });
    assert.equal(n(), 2);
    go({ playing: false });
    // 2 · all the way up
    go({ drive: 35 });
    assert.equal(n(), 2, '+35 is not all the way');
    go({ drive: 36 });
    assert.equal(n(), 3);
    // 3 · +24, TUBE, then HARD
    go({ type: 2 });
    go({ type: 0 });
    assert.equal(n(), 3, 'TUBE → HARD at +36 dB does not count: DRIVE is not at +24');
    go({ drive: 24 });
    assert.equal(n(), 3);
    go({ type: 2 });
    assert.equal(n(), 3, 'TUBE alone is half the task');
    go({ type: 0 });
    assert.equal(n(), 4);
    // 4 · SINE 5 kHz, OFF, then ON
    go({ oversampling: 0 });
    go({ oversampling: 1 });
    assert.equal(n(), 4, 'still SINE 220 Hz: the task names SINE 5 kHz');
    go({ srcHz: 5000 });
    go({ oversampling: 0 });
    assert.equal(n(), 4);
    go({ oversampling: 1 });
    assert.equal(n(), 5, 'seen on the graph: no NEXT to wait on');
    // 5 · SINE 220 Hz, MIX 50% PARALLEL
    go({ mix: 0.5 });
    assert.equal(n(), 5, 'still SINE 5 kHz');
    go({ mix: 1 });
    go({ srcHz: 220 });
    go({ mix: 0.5 });
    assert.equal(kind(), 'free');
  });
  it('steps 2 to 5 complete with the sound STOPPED (rule 65: without the play button)', () => {
    const { go, n, kind } = runner('distortion.clip', { ...START, drive: 12, playing: false });
    for (const o of [{ drive: 36 }, { drive: 24 }, { type: 2 }, { type: 0 }] as State[]) go(o);
    assert.equal(n(), 4);
    for (const o of [{ srcHz: 5000 }, { oversampling: 0 }, { oversampling: 1 }, { srcHz: 220 }, { mix: 0.5 }] as State[]) go(o);
    assert.equal(kind(), 'free');
  });
  it('WAY 2: controls left wrong. Each step asks for what its NOTICE needs first, and does not count until it holds', () => {
    // Step 2 entered with OVERSAMPLING OFF: "HARMONICS reads 30" is ON's (OFF: 34).
    const two = runner('distortion.clip', { ...START, drive: 12, oversampling: 0 });
    two.go({ drive: 36 });
    assert.equal(two.n(), 2);
    assert.deepEqual(RQ.stepDoNow(step('distortion.clip'), two.state()).lead, ['First, tap OVERSAMPLING if its settings are closed, and pick ON (CLEAN).']);
    two.go({ oversampling: 1 });
    assert.equal(two.n(), 3);
    // Step 3 entered on SINE 5 kHz: there is no 440 Hz line to see.
    const three = runner('distortion.lopsided', { ...START, drive: 36, srcHz: 5000 });
    for (const o of [{ drive: 24 }, { type: 2 }, { type: 0 }] as State[]) three.go(o);
    assert.equal(three.n(), 3);
    three.go({ srcHz: 220 });
    for (const o of [{ type: 2 }, { type: 0 }] as State[]) three.go(o);
    assert.equal(three.n(), 4);
    // Step 4 entered at MIX 50%: ON draws 2 ALIASES there, not 3.
    const four = runner('distortion.aliasing', { ...START, mix: 0.5 });
    for (const o of [{ srcHz: 5000 }, { oversampling: 0 }, { oversampling: 1 }] as State[]) four.go(o);
    assert.equal(four.n(), 4);
    assert.deepEqual(RQ.stepDoNow(step('distortion.aliasing'), four.state()).lead, ['First, tap MIX if its settings are closed, and pick 100%.']);
    for (const o of [{ mix: 1 }, { oversampling: 0 }, { oversampling: 1 }] as State[]) four.go(o);
    assert.equal(four.n(), 5);
    // Step 5 entered at +30 dB: HARMONICS would not read 15, then 10.
    const five = runner('distortion.parallel', { ...START, drive: 30, srcHz: 5000 });
    for (const o of [{ srcHz: 220 }, { mix: 0.5 }] as State[]) five.go(o);
    assert.equal(five.n(), 5);
    five.go({ drive: 24 });
    assert.equal(five.kind(), 'free');
  });
  it('step 2 (DRIVE): the slider is judged when the finger lifts, then the 1 s beat', () => {
    let s: State = { ...START, drive: 12, playing: true };
    const r = F.createWalkRunner(walk, s, at('distortion.clip'), { deferDone: true });
    const g = SG.createDoneGate(() => r);
    const feed = (o: State, dragging: boolean, t: number) => {
      s = { ...s, ...o };
      return g.change(s, dragging, t);
    };
    assert.equal(feed({ drive: 36 }, true, 0), 'held', 'never mid-drag');
    assert.equal(feed({}, false, 10), 'done');
    assert.equal(g.tick(1009), false);
    assert.equal(g.tick(1010), true);
    assert.equal((r.view() as V).n, 3);
  });
  it('the web (play blocked): only step 1 has a blocked reason, so NEXT stands in there and nowhere else', () => {
    const blocked = { playing: 'The effect audio can’t play on the web.' };
    assert.deepEqual(walk.steps.filter((s) => RQ.stepBlockedReason(s, blocked)).map((s) => s.id), ['distortion.gain']);
  });
  it('Show me: every step but the first (only the student presses play), each in the order of its words, through the page’s own setters (srcHz picks the source)', () => {
    const setters = Object.fromEntries([...PARAMS.map((p) => p.name), 'source', 'srcHz'].map((n) => [n, { set: () => {} }]));
    assert.deepEqual(walk.steps.filter((s) => s.done && E.ruleShowable(s.done, setters)).map((s) => s.id), STEP_IDS.slice(1));
    assert.deepEqual(E.showMePlan(step('distortion.clip').done as Rule, { ...START, drive: 12 }), [{ param: 'drive', value: 36 }]);
    assert.deepEqual(E.showMePlan(step('distortion.lopsided').done as Rule, { ...START, drive: 36 }), [{ param: 'drive', value: 24 }, { param: 'type', value: 2 }, { param: 'type', value: 0 }]);
    assert.deepEqual(E.showMePlan(step('distortion.aliasing').done as Rule, START), [{ param: 'srcHz', value: 5000 }, { param: 'oversampling', value: 0 }, { param: 'oversampling', value: 1 }]);
    assert.deepEqual(E.showMePlan(step('distortion.parallel').done as Rule, { ...START, srcHz: 5000 }), [{ param: 'srcHz', value: 220 }, { param: 'mix', value: 0.5 }]);
  });
  it('the guide ends by saying where to go next, by an on-screen name: the CHECK tab really has four questions', () => {
    assert.equal(walk.endNext, 'Next: the CHECK tab has four questions on what you learned.');
    const checks = code('src/features/lab/understandingChecks.ts');
    const dist = checks.slice(checks.indexOf('const DISTORTION: readonly Q[]'), checks.indexOf('const PHASE: readonly Q[]'));
    assert.equal((dist.match(/^\s{4}id: '/gm) ?? []).length, 4);
    assert.match(checks, /^\s*distortion: DISTORTION,$/m);
    assert.equal(walk.freePlay, 'You’ve tried every control. Play freely.');
  });
});

describe('7. words: every instruction names what to tap, what opens, what to pick, exactly as drawn', () => {
  /** Every option label the Distortion page draws. */
  const LABELS = new Set<string>([...DIST.matchAll(/\{ label: '([^']+)', value:/g)].map((m) => m[1]));
  for (const l of ['SINE 220 Hz', 'SINE 5 kHz', 'PINK NOISE']) LABELS.add(l);
  /** Option-like words in an instruction. */
  const quoted = (t: string): string[] =>
    [...t.matchAll(/HARD \(FLAT TOPS\)|SOFT \(ROUNDED\)|TUBE \(LOPSIDED\)|ON \(CLEAN\)|OFF \(ALIASING\)|50% PARALLEL|\d+%|SINE \d+ k?Hz|PINK NOISE/g)].map((m) => m[0]);
  /** The tour cards that open a row of settings, and the chips of that row each must name. */
  const TRAYS: Record<string, string[]> = {
    type: ['HARD (FLAT TOPS)', 'SOFT (ROUNDED)', 'TUBE (LOPSIDED)'],
    oversampling: ['ON (CLEAN)', 'OFF (ALIASING)'],
    mix: ['100%', '50% PARALLEL'],
    src: ['SINE 220 Hz', 'SINE 5 kHz', 'PINK NOISE'],
  };
  const texts = () => [
    ...walk.tour.filter((c) => c.tapTargets).map((c) => ({ id: `tour.${c.id}`, text: c.line })),
    ...walk.tour.flatMap((c) => (c.requires ?? []).map((r) => ({ id: `tour.${c.id}.restore`, text: r.restore }))),
    ...walk.steps.map((s) => ({ id: s.id, text: [...(s.keep ?? []).map((k) => k.hint), s.do].join(' ') })),
    ...walk.steps.flatMap((s) => (s.requires ?? []).map((r) => ({ id: `${s.id}.restore`, text: r.restore }))),
  ];
  it('RATCHET: a tour card that opens a row says so, and says what to pick, every chip of the key, named exactly as drawn', () => {
    const bad: string[] = [];
    for (const [id, chips] of Object.entries(TRAYS)) {
      const line = tour(id).line;
      if (!/\bA row of settings opens\./.test(line)) bad.push(`tour.${id}: does not say "A row of settings opens."`);
      if (!/\bPick\b/.test(line)) bad.push(`tour.${id}: does not say "Pick …"`);
      for (const chip of chips) if (!new RegExp(`(^|[\\s(,])${escRe(chip)}(?=[\\s,.):]|$)`).test(line)) bad.push(`tour.${id}: never names ${chip}`);
      for (const chip of chips) assert.ok(LABELS.has(chip), `${chip} is drawn on the page`);
    }
    assert.deepEqual(bad, []);
    assert.match(tour('type').line, /^Tap TYPE\. A row of settings opens\. Pick HARD \(FLAT TOPS\), SOFT \(ROUNDED\) or TUBE \(LOPSIDED\)\./);
    assert.match(tour('oversampling').line, /^Tap OVERSAMPLING\. A row of settings opens\. Pick ON \(CLEAN\) or OFF \(ALIASING\)\./);
    assert.match(tour('mix').line, /^Tap MIX\. A row of settings opens\. Pick 100% or 50% PARALLEL\./);
    assert.match(tour('src').line, /^Tap SOURCE\. A row of settings opens\. Pick the sound going in: SINE 220 Hz, SINE 5 kHz \(5,000 hertz\) or PINK NOISE \(a hiss\)\./);
  });
  it('RATCHET: every option label quoted is drawn on the page, character for character', () => {
    for (const t of texts()) for (const q of quoted(t.text)) assert.ok(LABELS.has(q), `${t.id}: "${q}" is not a label on the page`);
    for (const l of ['HARD (FLAT TOPS)', 'SOFT (ROUNDED)', 'TUBE (LOPSIDED)', 'ON (CLEAN)', 'OFF (ALIASING)', '100%', '50% PARALLEL']) assert.ok(LABELS.has(l), l);
  });
  it('action → result: the instruction, then (its own sentence) what changes and where to look', () => {
    for (const c of walk.tour.filter((x) => ['drive', 'type', 'oversampling', 'mix', 'src'].includes(x.id))) {
      assert.ok(c.line.split(/(?<=\.)\s+/).length >= 2, `${c.id}: the result is its own sentence`);
    }
    assert.equal(tour('drive').line, 'DRIVE turns the sound up before the stage bends it, by +6 to +36 dB (decibels): +12 dB raises −20 dBFS to −8 dBFS. Drag the slider, or tap − or +. Each change travels from the stage across OUT.');
    assert.equal(tour('type').line, 'Tap TYPE. A row of settings opens. Pick HARD (FLAT TOPS), SOFT (ROUNDED) or TUBE (LOPSIDED). At OUT the wave is cut flat, rounded off or bent more on top than below, as in a tube amplifier.');
    assert.equal(tour('mix').line, 'Tap MIX. A row of settings opens. Pick 100% or 50% PARALLEL. PARALLEL plays two copies at once: half the bent sound and half the quiet, clean sound from IN. OUT gets quieter, shown smaller.');
    assert.equal(tour('src').line, 'Tap SOURCE. A row of settings opens. Pick the sound going in: SINE 220 Hz, SINE 5 kHz (5,000 hertz) or PINK NOISE (a hiss). On a sine, the white NOTE line moves to its frequency, the pitch you hear.');
  });
  it('the effect described accurately: the bend adds harmonics; OVERSAMPLING is SEEN on the graph; MIX blends the clean sound in, never "louder" or "more harmonics"', () => {
    assert.equal(walk.walkIntro!.learn, 'How bending a wave adds new frequencies (harmonics), and how the bend decides which.');
    // "half the bent sound and half the clean" is the 50% blend itself; never "about half" the height (that
    // holds only at high DRIVE), never "louder" or "more harmonics".
    assert.match(tour('mix').line, /half the bent sound and half the quiet, clean sound from IN./);
    assert.doesNotMatch(tour('mix').line, /about half|half the height|louder|more harmonics/);
    assert.match(tour('oversampling').line, /ALIASES/);
    assert.ok(asList(tour('oversampling').anchor).includes('distortion.counts'), 'the card lights the count it names');
    assert.match(tour('readouts').line, /^The readouts show your settings\. TYPE is the shape of the bend\. DRIVE is how much the sound is turned up before the bend\. MIX is how much of the bent sound you hear\. Long-press one for its lesson\.$/);
  });
  it('the PLAY card says the display is the MODEL: worked out from the settings, not measured, so it moves with the sound on or off', () => {
    assert.equal(tour('play').line, 'Tap the play button at the top to hear the distortion; tap it again to stop. The display is a model: it is worked out from the settings, not measured, so it moves with the sound on or off.');
    assert.match(FLOW, />MODEL, NOT MEASURED</);
    assert.match(SCREEN, /<AnimHero model=\{config\.anim!\(values, sources\[sourceIdx\]\)\} active=\{focused\}/);
  });
});

describe('8. the opening card, abbreviations, done lines', () => {
  const PARTS = /[▸▶ⓘ■]|\b(IN|OUT|DRIVE|DRIVEN|TYPE|OVERSAMPLING|MIX|SOURCE|HARD|SOFT|TUBE|SINE|PINK|PARALLEL|NOTE|HARMONICS|ALIASES|FREQUENCY GRAPH|GUIDE ME|LAB NOTES|DESIGNED RESPONSE)\b/;
  it('RATCHET: the opening card calms: learn ≤ 90 characters, two sentences, no control or screen-part names', () => {
    const { learn, next } = walk.walkIntro!;
    assert.ok(learn.length <= 90, `${learn.length}`);
    assert.equal(`${learn} ${next}`.split(/(?<=[.!?])\s+/).filter((x) => x.trim()).length, 2);
    assert.doesNotMatch(`${learn} ${next}`, PARTS);
    assert.doesNotMatch(`${learn} ${next}`, /\byour\b/i);
    assert.equal(next, 'You’ll bend the wave yourself and see each change as it happens.');
  });
  const map = walk.abbreviations ?? {};
  const TOKEN: Record<string, RegExp> = { dBFS: /\bdBFS\b/, dB: /\bdB\b/, Hz: /\bHz\b/, kHz: /\bkHz\b/ };
  /** Written out: "(decibels)", or for kHz the value in hertz, "(5,000 hertz)". */
  const explained = (t: string, abbr: string) => t.includes(`(${map[abbr]})`) || t.includes(`(${map[abbr]}:`) || t.includes(`= ${map[abbr]}`) || (abbr === 'kHz' && /\d kHz \(\d[\d,]* hertz\)/.test(t));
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
    ...Object.entries(DISTORTION_NEEDS).map(([k, n]) => ({ id: `needs.${k}`, text: (n as { restore: string }).restore })),
  ];
  it('the map: dBFS, dB, Hz, kHz', () => {
    assert.deepEqual(map, { dBFS: 'decibels full scale', dB: 'decibels', Hz: 'hertz', kHz: '1,000 hertz' });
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
      ['tour.zero', 'tour.drive', 'tour.graph', 'tour.src'],
    );
  });
  it('RATCHET: every ALL-CAPS short word (2–5 letters) is a plain word or an on-screen label, or it is in the map', () => {
    // GRAPH, NOTE: the drawing's labels; DRAWN: its PINK NOISE note; CHECK: the tab; GUIDE ME STEP BY: the big button.
    const KNOWN = new Set(['IN', 'OUT', 'DRIVE', 'TYPE', 'HARD', 'FLAT', 'TOPS', 'SOFT', 'TUBE', 'ON', 'OFF', 'CLEAN', 'MIX', 'SINE', 'PINK', 'NOISE', 'DRAWN', 'GRAPH', 'NOTE', 'CHECK', 'GUIDE', 'ME', 'STEP', 'BY']);
    const unknown = new Set<string>();
    for (const t of [...inOrder(), ...restores(), { id: 'end', text: walk.endNext ?? '' }]) for (const m of t.text.matchAll(/\b[A-Z]{2,5}\b/g)) if (!KNOWN.has(m[0]) && !(m[0] in map)) unknown.add(m[0]);
    assert.deepEqual([...unknown], []);
    for (const l of ['>FREQUENCY GRAPH<', "k: 'NOTE'", "k: 'HARMONICS'", "k: 'ALIASES'", "'NOISE · SINE DRAWN'", "'IN = −20 dBFS sine'", "label: 'DRIVEN (before clip)'", "label: '0 dBFS'"]) assert.ok(FLOW.includes(l), l);
  });
  it('RATCHET: every step says what the student did: ≤ 60 characters, "You …", the exact labels', () => {
    for (const s of walk.steps) {
      assert.ok(s.doneLine && s.doneLine.length <= SG.DONE_LINE_MAX, `${s.id}: ${s.doneLine?.length}`);
      assert.match(s.doneLine!, /^You /, s.id);
    }
    assert.ok(SG.DONE_LINE_MAX <= 60);
    assert.deepEqual(walk.steps.map((s) => s.doneLine), [
      'You set DRIVE to +12 dB on HARD and pressed play.',
      'You turned DRIVE up to +36 dB and clipped the sine.',
      'You switched TYPE to TUBE (LOPSIDED), then to HARD.',
      'You switched OVERSAMPLING to OFF, then back to ON.',
      'You set MIX to 50% PARALLEL at DRIVE +24 dB.',
    ]);
  });
  it('RATCHET (rule 34, owner 2026-11-30): age-13 words, no figurative verbs', () => {
    // The Phaser list. "color" as the drawing's own noun (THE COLORS card) is literal: only the verb ("colors the sound") is figurative.
    const FIGURATIVE = /\b(lifts?|packs?|tames?|smears?|swallows?|carves?|rides?|crowds?)\b|\bcolou?rs (the|a|an|it)\b/i;
    const bad = [...inOrder(), ...restores()].filter((t) => FIGURATIVE.test(t.text)).map((t) => `${t.id}: "${t.text.match(FIGURATIVE)![0]}"`);
    assert.deepEqual(bad, []);
  });
});

describe('9. the lab’s CURRENT words, pinned: a content.ts change re-checks this wiring', () => {
  const src = LAB_LESSONS.distortion.steps ?? [];
  it('the five DOs as content.ts has them', () => {
    assert.deepEqual(src.map((s: { do: string }) => s.do), [
      'Drag the DRIVE slider to +12 dB. Then tap the play button at the top to play.',
      'Drag the DRIVE slider all the way up, to +36 dB.',
      'Drag the DRIVE slider to +24 dB. Then tap TYPE if its settings are closed, and pick TUBE (LOPSIDED). Watch the display. Then pick HARD (FLAT TOPS).',
      'Tap SOURCE if its settings are closed, and pick SINE 5 kHz. Then tap OVERSAMPLING if its settings are closed, and pick OFF (ALIASING). Watch the FREQUENCY GRAPH. Then pick ON (CLEAN).',
      'Tap SOURCE if its settings are closed, and pick SINE 220 Hz. Then tap MIX if its settings are closed, and pick 50% PARALLEL.',
    ]);
  });
  it('the NOTICEs as content.ts has them', () => {
    assert.deepEqual(src.map((s: { notice: string }) => s.notice), [
      'At OUT the wave is round and inside the red 0 dBFS lines: DRIVE turns the sine up only to −8 dBFS. The FREQUENCY GRAPH draws one line, the white NOTE, and HARMONICS reads 0: you hear the note alone.',
      'At OUT the wave is cut flat at the red 0 dBFS lines, and the flat parts are red. On the FREQUENCY GRAPH, amber lines stand beside the white NOTE, and HARMONICS reads 30: you hear new frequencies.',
      'On TUBE the top goes flat under its red line; the bottom reaches its red line. A 440 Hz amber line stands beside the white NOTE. On HARD, top and bottom are cut the same, and the 440 Hz line is gone.',
      'With OFF, ALIASES reads 7: purple lines stand on both sides of the white NOTE, and the tallest passes the −40 dBFS line. With ON, ALIASES reads 3, and every purple line ends under −40 dBFS.',
      'The sound gets quieter: the colored wave drops to about half the height of the red lines. Every line on the FREQUENCY GRAPH gets shorter. HARMONICS falls from 15 to 10: five are too quiet to draw.',
    ]);
  });
  it('the WHYs as content.ts has them', () => {
    assert.deepEqual(src.map((s: { why: string }) => s.why), [
      'On HARD (FLAT TOPS), a wave inside the red lines is only made louder: it keeps its shape, so no new frequencies (harmonics) are added. SOFT (ROUNDED) and TUBE (LOPSIDED) start to bend it at a lower DRIVE.',
      'The sine starts at −20 dBFS, so a DRIVE above +20 dB pushes it past the red lines, and its top and bottom are cut off flat (clipping). The new shape contains new frequencies, such as 660 Hz and 1100 Hz: three and five times 220 Hz.',
      'An uneven bend adds even harmonics, at two, four and six times the note (440, 880 and 1320 Hz), beside odd ones. HARD cuts top and bottom the same, so it makes only odd ones (three, five, seven times). The uneven sound is often called warm.',
      'A 5 kHz note’s harmonics are at 15, 25 and 35 kHz and higher. Digital audio here holds nothing above about 24 kHz, so from 25 kHz up they come out at wrong frequencies instead (aliasing). OVERSAMPLING ON removes most of them first.',
      'Here the clean copy is about 20 dB quieter than the bent one, so 50% PARALLEL mostly turns the sound down: the same harmonics, only quieter. Parallel distortion is useful when the clean copy is loud enough to hear.',
    ]);
  });
  it('no step needs sound, none sends the learner to LAB NOTES', () => {
    for (const s of src as { needsSound?: boolean; do: string; notice: string; why: string }[]) {
      assert.equal(s.needsSound, undefined);
      assert.doesNotMatch(`${s.do} ${s.notice} ${s.why}`, /LAB NOTES|DESIGNED RESPONSE|caption/);
    }
  });
  it('the lesson rows that changed with the display: the display entry (the FREQUENCY GRAPH, its three colors) and OVERSAMPLING (seen on SINE 5 kHz)', () => {
    const rows = Object.fromEntries((LAB_LESSONS.distortion.controls ?? []).map((c: { key: string }) => [c.key, c])) as Record<string, { range?: string; definition: string; practical?: string }>;
    assert.equal(rows.display.definition, 'The sine enters at IN, goes through the green DRIVE stage and leaves at OUT as the bright wave; the faint dashed wave is DRIVEN (before clip). Wherever the stage bends the wave (cut flat on HARD, rounded on SOFT, lopsided on TUBE), new harmonics appear. Under the wave, the FREQUENCY GRAPH draws each frequency at OUT as an upright line: the white NOTE, the amber HARMONICS and the purple ALIASES.');
    assert.equal(rows.oversampling.practical, 'Keep it on when you distort high notes or bright sounds, where harmonics pass half the sample rate soonest. On SINE 5 kHz at DRIVE +24 dB or more, the FREQUENCY GRAPH shows it: ON (CLEAN) leaves fewer and shorter purple ALIASES lines, so fewer and quieter off-key tones are heard.');
    assert.doesNotMatch(DIST_LESSON, /The display doesn’t change with OVERSAMPLING/);
    assert.equal(rows.saturation.range, '+6 … +36 dB');
    // "On SINE 5 kHz at DRIVE +24 dB or more, … ON (CLEAN) leaves fewer and shorter purple ALIASES lines": at every TYPE and MIX.
    for (const s of GRID.filter((x) => x.srcHz === 5000 && x.oversampling === 0 && (x.drive as number) >= 24)) {
      const off = partsAt(s);
      const on = partsAt({ ...s, oversampling: 1 });
      assert.ok(C.distAliasCount(on) < C.distAliasCount(off), `${desc(s)}: fewer (${C.distAliasCount(on)} vs ${C.distAliasCount(off)})`);
      const lo = C.distLoudestAliasDb(on);
      assert.ok(lo === null || lo < C.distLoudestAliasDb(off)!, `${desc(s)}: shorter`);
    }
  });
});

// RULE 59: the processor truth sheet. Every number the words quote, re-run from the lab's one model
// (distScope.ts), control by control; and the model held to the engine. The sheet itself is in the
// header of distortionWalk.ts.
describe('10. the truth sheet: what distortion does, and every number the words quote', () => {
  /** Effects.hpp DistortionEffect at 48 kHz, one channel, written out independently: a −20 dBFS sine in. */
  function engine(hz: number, driveDb: number, t: DType, os: boolean, mix: number): number[] {
    const fs = 48000;
    const lp = () => {
      const w = (2 * Math.PI * fs * 0.45) / (fs * 4), c = Math.cos(w), al = Math.sin(w) / (2 * 0.707), a0 = 1 + al;
      return { b0: (1 - c) / 2 / a0, b1: (1 - c) / a0, b2: (1 - c) / 2 / a0, a1: (-2 * c) / a0, a2: (1 - al) / a0, z1: 0, z2: 0 };
    };
    const run = (b: ReturnType<typeof lp>, x: number) => {
      const y = b.b0 * x + b.z1;
      b.z1 = b.b1 * x - b.a1 * y + b.z2;
      b.z2 = b.b2 * x - b.a2 * y;
      return y;
    };
    const f1 = lp(), f2 = lp();
    const drive = Math.pow(10, driveDb / 20);
    const R1 = 1 - (2 * Math.PI * 10) / fs;
    let prev = 0, dcX = 0, dc = 0;
    const out: number[] = [];
    for (let i = 0; i < 48000 + 4800; i++) {
      const x = 0.1 * Math.sin((2 * Math.PI * hz * i) / fs);
      let y = 0;
      if (os) for (let k = 1; k <= 4; k++) y = run(f2, run(f1, shape((prev + ((x - prev) * k) / 4) * drive, t)));
      else y = shape(x * drive, t);
      prev = x;
      const h = y - dcX + R1 * dc;
      dcX = y;
      dc = h;
      if (i >= 48000) out.push(x * (1 - mix) + h * mix);
    }
    return out;
  }
  /** The level of one frequency in a signal, dBFS (4800 samples: whole cycles of 220 Hz and 5 kHz). */
  const levelDb = (sig: number[], f: number) => {
    let re = 0, im = 0;
    for (let i = 0; i < sig.length; i++) {
      const a = (2 * Math.PI * f * i) / 48000;
      re += sig[i] * Math.cos(a);
      im += sig[i] * Math.sin(a);
    }
    return 20 * Math.log10((2 * Math.hypot(re, im)) / sig.length);
  };
  it('the engine’s law: the three shapes, 4× OVERSAMPLING with two low-pass filters, the DC blocker, MIX with the clean input', () => {
    assert.match(ENGINE, /case Hard: return x > 1\.0 \? 1\.0 : \(x < -1\.0 \? -1\.0 : x\);/);
    assert.match(ENGINE, /case Soft: return std::tanh\(x\);/);
    assert.match(ENGINE, /case Tube: return std::tanh\(x \+ 0\.4\) - 0\.37994896225522488;/);
    assert.match(ENGINE, /up1_\[c\] = Biquad::lowpass\(fs_ \* 0\.45, 0\.707, fs_ \* 4\.0\);/);
    assert.match(ENGINE, /up2_\[c\] = Biquad::lowpass\(fs_ \* 0\.45, 0\.707, fs_ \* 4\.0\);/);
    assert.match(ENGINE, /for \(int k = 1; k <= 4; \+\+k\)[\s\S]*?const double xi = \(x0 \+ \(x1 - x0\) \* t\) \* drive;/);
    assert.match(ENGINE, /const double R1 = 1\.0 - 2\.0 \* fx::kPi \* 10\.0 \/ fs_;/);
    assert.match(ENGINE, /L\[i\] = static_cast<float>\(\(inL \* \(1\.0 - mix\) \+ hl \* mix\) \* trim\);/);
    // The model writes the same law.
    const scope = code('src/screens/lab/distScope.ts');
    assert.match(scope, /if \(type === 'hard'\) return x > 1 \? 1 : x < -1 \? -1 : x;/);
    assert.match(scope, /if \(type === 'soft'\) return Math\.tanh\(x\);/);
    assert.match(scope, /return Math\.tanh\(x \+ 0\.4\) - TANH_B;/);
    assert.match(scope, /const TANH_B = 0\.37994896225522488;/);
    assert.match(scope, /const up1 = lowpass\(fs \* 0\.45, 0\.707, fs \* 4\);/);
    assert.match(scope, /const r1 = 1 - \(2 \* Math\.PI \* 10\) \/ fs;/);
    assert.deepEqual([C.DIST_FS, C.DIST_SCOPE_IN_PEAK], [48000, 0.1]);
  });
  it('the model IS the engine: every line it draws matches the engine re-run sample by sample (within 0.05 dB)', () => {
    const cases: [number, number, DType, boolean, number][] = [
      [220, 24, 'hard', true, 1], [220, 36, 'hard', false, 0.5], [220, 24, 'tube', true, 1], [220, 30, 'soft', false, 1],
      [5000, 24, 'hard', false, 1], [5000, 24, 'hard', true, 1], [5000, 36, 'tube', false, 0.5],
    ];
    for (const [hz, d, t, os, mix] of cases) {
      const sig = engine(hz, d, t, os, mix);
      for (const p of C.distParts(hz, d, t, os, mix)) {
        if (p.db < -50) continue;
        const e = levelDb(sig, p.hz);
        assert.ok(Math.abs(e - p.db) < 0.05, `${hz} Hz ${t} +${d} OS ${os} MIX ${mix}: ${p.hz} Hz model ${p.db.toFixed(2)} engine ${e.toFixed(2)}`);
      }
    }
  });
  it('the graph’s scales: 100 Hz to 20 kHz, +6 down to −60 dBFS, lines at 0 / −20 / −40 / −60 dBFS, marks at 100 Hz, 1k, 10k; a part under −60 dBFS is not returned', () => {
    assert.deepEqual([C.DIST_F_MIN, C.DIST_F_MAX, C.DIST_DB_TOP, C.DIST_DB_FLOOR], [100, 20000, 6, -60]);
    assert.deepEqual([...C.DIST_DB_LINES], [0, -20, -40, -60]);
    assert.deepEqual(C.DIST_HZ_MARKS.map((m) => [...m]), [[100, '100'], [1000, '1k'], [10000, '10k']]);
    for (const s of GRID.filter((x) => x.source === 'sine' && x.drive % 6 === 0)) for (const p of partsAt(s)) assert.ok(p.db > C.DIST_DB_FLOOR && p.hz >= C.DIST_F_MIN && p.hz <= C.DIST_F_MAX);
    assert.match(tour('graph').line, /from 100 to 20,000 Hz \(hertz\)[\s\S]* 1k is 1,000 Hz and 10k is 10,000 Hz\.$/);
    assert.match(tour('height').line, /−20, −40 and −60 dBFS are each quieter than that\. Under −60 dBFS, no line is drawn\.$/);
  });
  it('NUMBERS: HARD, OVERSAMPLING ON, MIX 100%: HARMONICS 0 from +6 to +20 dB, 15 at +24, 30 at +36 (34 OFF, 24 at MIX 50%); the note at +12 dB is −8 dBFS', () => {
    for (const d of DRIVE_GRID.filter((x) => x <= 20)) assert.equal(harmonics({ ...START, drive: d }), 0, `+${d}`);
    assert.equal(harmonics({ ...START, drive: 21 }) > 0, true);
    assert.deepEqual([24, 36].map((d) => harmonics({ ...START, drive: d })), [15, 30]);
    assert.equal(harmonics({ ...START, drive: 36, oversampling: 0 }), 34);
    assert.equal(harmonics({ ...START, drive: 36, mix: 0.5 }), 24);
    assert.equal(Math.round(C.distNoteDb(partsAt({ ...START, drive: 12 }))!), -8);
  });
  it('NUMBERS: +24 dB HARD 660 / 1100 / 1540 Hz at −14 / −43 / −30 dBFS; +36 dB HARD 660 / 1100 Hz at −8 / −13 dBFS', () => {
    const r = (s: State, hz: number) => Math.round(lineAt(s, hz)!.db);
    assert.deepEqual([660, 1100, 1540].map((hz) => r(START, hz)), [-14, -43, -30]);
    assert.deepEqual([660, 1100].map((hz) => r({ ...START, drive: 36 }, hz)), [-8, -13]);
  });
  it('NUMBERS: +24 dB TUBE 6 harmonics, 440 / 660 / 880 Hz at −17 / −20 / −28 dBFS, the drawn top +0.78 and bottom −1.01; +24 dB SOFT 3 harmonics (660, 1100, 1540 Hz)', () => {
    const tube = { ...START, type: 2 };
    assert.equal(harmonics(tube), 6);
    assert.deepEqual([440, 660, 880].map((hz) => Math.round(lineAt(tube, hz)!.db)), [-17, -20, -28]);
    const c = outCycle('tube', 24, 1);
    assert.ok(Math.abs(Math.max(...c) - 0.78) < 0.005 && Math.abs(Math.min(...c) + 1.01) < 0.005, `${Math.max(...c)} / ${Math.min(...c)}`);
    const soft = { ...START, type: 1 };
    assert.deepEqual(partsAt(soft).filter((p) => p.kind === 'harmonic').map((p) => p.hz), [660, 1100, 1540]);
  });
  it('NUMBERS: SINE 5 kHz, HARD, +24 dB, MIX 100%: one harmonic (15 kHz); OFF ALIASES 3, 7, 9, 11, 13, 17, 19 kHz, the tallest 13 kHz −29.7, 7 kHz −38.6 dBFS; ON 3, 13, 17 kHz, the tallest −48.3 dBFS', () => {
    const off = partsAt({ ...START, srcHz: 5000, oversampling: 0 });
    const on = partsAt({ ...START, srcHz: 5000 });
    assert.deepEqual(off.filter((p) => p.kind === 'alias').map((p) => p.hz), [3000, 7000, 9000, 11000, 13000, 17000, 19000]);
    assert.deepEqual(on.filter((p) => p.kind === 'alias').map((p) => p.hz), [3000, 13000, 17000]);
    const r1 = (x: number) => Math.round(x * 10) / 10;
    assert.equal(r1(off.find((p) => p.hz === 13000)!.db), -29.7);
    assert.equal(r1(off.find((p) => p.hz === 7000)!.db), -38.6);
    assert.equal(r1(C.distLoudestAliasDb(off)!), -29.7);
    assert.equal(r1(C.distLoudestAliasDb(on)!), -48.3);
    assert.deepEqual(off.filter((p) => p.kind === 'harmonic').map((p) => p.hz), [15000]);
  });
  it('NUMBERS: a clipped note’s own line can pass 0 dBFS (+1.5 dBFS at +24 dB HARD), while the wave’s peaks stay on the lines', () => {
    assert.equal(Math.round(C.distNoteDb(partsAt(START))! * 10) / 10, 1.5);
    assert.equal(Math.max(...outAt(START)), 1);
    assert.equal(C.distNoteText(220), '220 Hz');
    assert.equal(C.distNoteText(5000), '5 kHz');
  });
  it('symmetric shapes (HARD, SOFT) draw only odd harmonics at every DRIVE; TUBE draws even ones once it bends', () => {
    for (const s of GRID.filter((x) => x.srcHz === 220 && x.type !== 2)) assert.deepEqual(partsAt(s).filter((p) => p.kind === 'harmonic' && (p.hz / 220) % 2 === 0), [], desc(s));
    for (const d of [12, 24, 36]) assert.ok(lineAt({ ...START, type: 2, drive: d }, 440), `TUBE +${d}: 440 Hz`);
  });
});

describe('11. the display: one model draws the wave and the FREQUENCY GRAPH', () => {
  it('the wave: the −20 dBFS sine × DRIVE, the shaped cycle less its mean, MIX with the clean sine; the 0 dBFS lines and the level colors at ±full scale', () => {
    assert.match(ANIM, /export const DIST_IN_PEAK = Math\.pow\(10, -20 \/ 20\);/);
    assert.match(DIST_ALL, /out\.push\(distShape\(DIST_IN_PEAK \* drive \* Math\.sin\(\(PI2 \* i\) \/ n\), type\)\);/);
    assert.match(DIST_ALL, /return out\.map\(\(y\) => y - mean\);/);
    assert.match(DIST_ALL, /export function distOutCycle\(type: 'hard' \| 'soft' \| 'tube', driveDb: number, mix: number, n = DIST_TAB_N\): number\[\] \{\s*return distCycle\(type, driveDb, n\)\.map\(\(y, i\) => mix \* y \+ \(1 - mix\) \* DIST_IN_PEAK \* Math\.sin\(\(PI2 \* i\) \/ n\)\);/);
    assert.match(FLOW, /const outTab = useMemo\(\(\) => distOutCycle\(type, driveDb, mix\), \[type, driveDb, mix\]\);/);
    assert.match(FLOW, /const cy = hw \/ 2;/);
    assert.match(FLOW, /const A = hw \/ 2 - DIST_CEIL_INSET;/);
    assert.match(FLOW, /p\.moveTo\(4, cy - A\);\s*p\.lineTo\(w - 4, cy - A\);\s*p\.moveTo\(4, cy \+ A\);\s*p\.lineTo\(w - 4, cy \+ A\);/);
    assert.match(FLOW, /<FlowGlow path=\{outPath\} width=\{2\} gradH=\{hw\} gradY=\{\[cy - A, cy \+ A\]\} \/>/);
    assert.match(FLOW, /const y = cy - A \* tabAt\(sg\[j\]\.tab, \(kc \* x - pc\) \/ PI2\);/);
    assert.match(FLOW, /const y = cy - A \* DIST_IN_PEAK \* Math\.sin\(kc \* x - pc\);/);
  });
  it('the DRIVE card’s "each change starts at the green stage and travels across OUT with the wave": a change opens a new stretch at the stage', () => {
    assert.match(FLOW, /const next = segs\.value\.concat\(\[\{ pc: carrier\.value, g: drivenPeak, tab: outTab \}\]\);/);
    assert.match(FLOW, /const left = pc - kc \* \(x - stageX\);\s*let j = sg\.length - 1;\s*while \(j > 0 && sg\[j\]\.pc > left\) j--;/);
  });
  it('the FREQUENCY GRAPH: the model’s lines at the page’s settings (OVERSAMPLING included), none on PINK NOISE; an octave scale and a dBFS scale', () => {
    assert.match(FLOW, /const noLines = srcIsNoise \|\| !\(srcHz > 0\);/);
    assert.match(FLOW, /const parts = useMemo\(\s*\(\) => \(noLines \? \[\] : distPartsCached\(srcHz, driveDb, type, oversampling, mix\)\),/);
    assert.match(FLOW, /const x = gx0 \+ \(gLen \* Math\.log\(q\.hz \/ DIST_F_MIN\)\) \/ lnF;/);
    assert.match(FLOW, /const y = COMP_GR_Y0 \+ \(DIST_DB_TOP - Math\.min\(q\.db, DIST_DB_TOP\)\) \* pxDb;/);
    assert.match(FLOW, /const pxDb = plotH \/ \(DIST_DB_TOP - DIST_DB_FLOOR\);/);
    assert.match(FLOW, />PINK NOISE HAS EVERY FREQUENCY</);
    assert.match(FLOW, />NO SEPARATE LINES TO DRAW</);
  });
  it('the three colors the words name: the white NOTE, the amber HARMONICS, the purple ALIASES; the counts are the model’s', () => {
    assert.match(DIST_ALL, /const DIST_NOTE = colors\.textPrimary;/);
    assert.match(DIST_ALL, /const DIST_ALIAS = colors\.purple;/);
    assert.match(read('src/theme/tokens.ts'), /textPrimary: '#f0f0f0',/);
    assert.match(read('src/theme/tokens.ts'), /purple: '#b45bff',/);
    assert.match(ANIM, /const AMBER = colors\.amber;/);
    assert.match(FLOW, /<Path path=\{harmCur\} color=\{AMBER\}/);
    assert.match(FLOW, /<Path path=\{aliasCur\} color=\{DIST_ALIAS\}/);
    assert.match(FLOW, /<Path path=\{noteCur\} color=\{DIST_NOTE\}/);
    assert.match(FLOW, /\{ k: 'NOTE', v: distNoteText\(srcHz\), color: DIST_NOTE \},/);
    assert.match(FLOW, /\{ k: 'HARMONICS', v: `\$\{distHarmonicCount\(parts\)\}`, color: AMBER \},/);
    assert.match(FLOW, /\{ k: 'ALIASES', v: `\$\{distAliasCount\(parts\)\}`, color: DIST_ALIAS \},/);
  });
  it('rule 39: every line, scale and graph is named on the drawing, every label at least 9 pt', () => {
    for (const l of ['>FREQUENCY GRAPH<', '>MODEL, NOT MEASURED<', "label: 'DRIVEN (before clip)'", "label: '0 dBFS'", "'IN = −20 dBFS sine'", "'NOISE · SINE DRAWN'"]) assert.ok(FLOW.includes(l), l);
    assert.match(FLOW, /\{`\$\{db === 0 \? '0' : `−\$\{-db\}`\} dBFS`\}/);
    assert.match(FLOW, /\{i === 0 \? `\$\{t\} Hz` : t\}/);
    for (const m of FLOW.matchAll(/fontSize: ([0-9.]+) \* ts/g)) assert.ok(Number(m[1]) >= 9, `a ${m[1]} pt label`);
    for (const m of FLOW.matchAll(/fitValue\(([0-9.]+) \* ts\)/g)) assert.ok(Number(m[1]) >= 9, `a ${m[1]} pt value`);
  });
});

describe('12. every action a step asks for shows a change (owner 2026-12-04: "always witness something changing")', () => {
  it('step 1, from the opening values: +12 dB takes HARMONICS from 15 to 0 and the wave off the lines', () => {
    assert.deepEqual([24, 12].map((d) => harmonics({ ...START, drive: d })), [15, 0]);
    assert.ok(Math.max(...outCycle('hard', 12, 1)) < 1);
  });
  it('step 2, from +12 dB: +36 dB takes HARMONICS from 0 to 30', () => {
    assert.deepEqual([12, 36].map((d) => harmonics({ ...START, drive: d })), [0, 30]);
  });
  it('step 3, from +36 dB: +24, TUBE, HARD: 30 → 15 → 6 (a 440 Hz line) → 15 (none)', () => {
    const pic = (o: State) => `${harmonics({ ...START, ...o })} · ${lineAt({ ...START, ...o }, 440) ? '440' : '-'}`;
    assert.deepEqual([{ drive: 36 }, { drive: 24 }, { type: 2 }, { type: 0 }].map(pic), ['30 · -', '15 · -', '6 · 440', '15 · -']);
  });
  it('step 4, from SINE 220 Hz: SINE 5 kHz, OFF, ON: ALIASES 0 → 3 → 7 → 3', () => {
    assert.deepEqual([{}, { srcHz: 5000 }, { srcHz: 5000, oversampling: 0 }, { srcHz: 5000, oversampling: 1 }].map((o) => aliases({ ...START, ...o })), [0, 3, 7, 3]);
  });
  it('step 5, from SINE 5 kHz: SINE 220 Hz, then MIX 50% PARALLEL: HARMONICS 1 → 15 → 10', () => {
    assert.deepEqual([{ srcHz: 5000 }, {}, { mix: 0.5 }].map((o) => harmonics({ ...START, ...o })), [1, 15, 10]);
  });
});
