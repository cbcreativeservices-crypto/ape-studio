/**
 * Guided walkthrough: the REVERB lab's EXPLORE walk
 * (src/screens/lab/walks/reverbWalk.ts), rebuilt 2026-12-04 (version 2) to
 * the standard the owner signed off for the Compression lab that day, on the
 * Distortion guide's plan (test/walkthroughDistortion_20261129.test.ts is the
 * model: the same sections, the same numbering), and pinned to
 * docs/walkthrough/CALLOUT_RULEBOOK.md. This file was rewritten on 2026-12-04
 * (the old one pinned the eight-card Tour, the `glass:` boxes measured at
 * 375x667, the amber wash and the GAP bracket's "one 100 ms tick").
 *
 * What it locks:
 *   • the 16 Tour cards, in screen order, and the six guided steps (content.ts),
 *     word for word, with every house rule the Distortion test checks: the
 *     budgets, no "your" on the walk's own lines, tap words → tap targets, tray
 *     cards name every chip, rule 56 (no location words for a lit part), rule 34
 *     (no figurative verbs), rule 65 (a named part is lit), short forms written
 *     out at first use, "First, …" keep hints, "if its settings are closed";
 *   • the display is the lab's own (fxAnim ReverbFlow, on the M glass): the
 *     sweep (IN ▸ REVERB stage ▸ OUT, a dB view with lines labeled 0 dB, −30 dB
 *     and −60 dB in a left gutter, the wash in the level colors) and under it
 *     THE GAP, ENLARGED (the first 200 ms, PRE-DLY / REFLECTION 31 ms / GAP); it
 *     lights by name (reverb.wave, .in, .out, .gap, .counts), never by glass
 *     fractions;
 *   • ONE model draws it: revCol (the engine mirrored, Effects.hpp ReverbEffect).
 *     The test LIFTS revCol, hashW, onePoleGain and revSweepMs out of fxAnim.tsx
 *     and runs them as plain JS (the way test/screenGuide_reverb_20261031 does),
 *     so a change to the drawing re-checks the words; the constants it reads
 *     beside them are pinned to the source text;
 *   • every NOTICE and Tour line that states a number or a place on the drawing
 *     is re-run against that model at EVERY setting its rules still allow
 *     (section 5b), and the walk header's NUMBERS (section 10).
 *
 * How a crossing is read (section 5b, 10): revCol draws the wash 0 to 1.6 dB
 * under its smooth line (a per-column shimmer, `jit`), so the edge the eye
 * follows is the smooth line less 0.8 dB (the shimmer's mean). A time the words
 * tie to a ruler mark ("about the 0.5 s mark", "one tick past the 0.5 s mark")
 * must fall within HALF A TICK (±50 ms) of that mark: nearer it than any other
 * 100 ms tick. Each claim is checked on CLICK at the BPM its rules allow (the
 * slider has every BPM 30–120; the sweep is sampled every 10 BPM where a claim
 * is free of tempo).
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

const { REVERB_WALK, REVERB_NEEDS } = await import('../src/screens/lab/walks/reverbWalk.ts');
const { fxWalkFor } = await import('../src/screens/lab/fxWalks.ts');
const { LAB_LESSONS } = await import('../src/features/lab/guidedLessons/content.ts');
const { PLAIN_TERMS } = await import('../src/features/lab/plainTerms.ts');
const { REVERB_SCREEN_GUIDES } = await import('../src/screens/lab/reverbScreenGuides.ts');
const { LOUDNESS_STOPS, MIDLINE_BLUE } = await import('../src/features/tools/levelColor.ts');
const { snap2sig, fmt2sig } = await import('../src/features/lab/sliderMaps.ts');
const CT = await import('../src/screens/lab/fxClickTempo.ts');
const E = await import('../src/features/lab/walkthrough/evaluate.ts');
const F = await import('../src/features/lab/walkthrough/flow.ts');
const T = await import('../src/features/lab/walkthrough/types.ts');
const RQ = await import('../src/features/lab/walkthrough/requires.ts');
const TT = await import('../src/features/lab/walkthrough/tapTargets.ts');
const TO = await import('../src/features/lab/walkthrough/touch.ts');
const SG = await import('../src/features/lab/walkthrough/segue.ts');
const ST = await import('../src/features/lab/screenGuide/types.ts');

assert.ok(REVERB_WALK, 'the Reverb walk is defined');
const walk = REVERB_WALK!;
type Walk = NonNullable<typeof REVERB_WALK>;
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
const REVERB = CONFIGS.slice(CONFIGS.indexOf('const reverbConfig: FxLabConfig = {'), CONFIGS.indexOf('export const ReverbLabScreen'));
const SCREEN = code('src/screens/lab/FxLabScreen.tsx');
const ANIM_RAW = read('src/screens/lab/fxAnim.tsx');
const ANIM = code('src/screens/lab/fxAnim.tsx');
/** revCol, revOutPath, revSweepMs, the GAP constants, RevLevelGradient and ReverbFlow. */
const REV_ALL = ANIM.slice(ANIM.indexOf('const REV_WIN_MS = 1500;'), ANIM.indexOf('const SPEC_F0'));
const FLOW = ANIM.slice(ANIM.indexOf('function ReverbFlow('), ANIM.indexOf('const SPEC_F0'));
const CONTENT = code('src/features/lab/guidedLessons/content.ts');
const REV_LESSON = CONTENT.slice(CONTENT.indexOf('  reverb: {'), CONTENT.indexOf('  chorus: {'));
const WALK_SRC = read('src/screens/lab/walks/reverbWalk.ts');
/** The spots the reverb drawing registers by name (fxAnim ReverbFlow). */
const REV_SPOTS = [...FLOW.matchAll(/useGuideRegion\('(reverb\.[a-z]+)', [a-z]+Ref\)/g)].map((m) => m[1]);

/** The page's controls by walk name (FxLabScreen fxWalkName: short ?? label). */
const PARAMS = [...REVERB.matchAll(/label: (?:'([^']+)'|`[^`]+`)(?:, short: '([^']+)')?, paramId: P\.(\w+)/g)].map((m) => ({ name: lower(m[2] ?? m[1]), id: m[3] }));
/** The readouts (BezelReadouts cellName: the label, lower case, letters and digits). */
const BEZEL = ['decaytimert60', 'predly', 'mix'];
/** What each control can reach, read from the source and pinned here. */
const REACH: Record<string, { min: number; max: number } | number[]> = {
  rt60: { min: 0.4, max: 6 },
  predly: [0, 20, 60],
  damp: [2000, 5500, 12000],
  mix: [0.35, 0.7, 1],
  tempo: { min: 30, max: 120 },
};
/** The values the page opens with (the config's `initial`s, CLICK 60). */
const START: State = { playing: false, source: 'click', tempo: 60, rt60: 1.5, predly: 20, damp: 5500, mix: 0.35 };
/** Every value the RT60 slider can land on (log fader 0.4 … 6, snap2sig: two figures). */
const RT_GRID = [...new Set(Array.from({ length: 20001 }, (_, i) => snap2sig(0.4 * Math.pow(15, i / 20000))))].sort((a, b) => a - b);
/** The click tempos sampled (the slider has every BPM from 30 to 120). */
const TEMPOS = [30, 40, 50, 60, 70, 80, 90, 100, 110, 120];
const SOURCES = ['click', 'burst', 'pink'] as const;
const STEP_IDS = ['reverb.play', 'reverb.range', 'reverb.clock', 'reverb.predelay', 'reverb.damping', 'reverb.mix'];
const TOUR_IDS = ['display', 'levels', 'colors', 'ruler', 'sweep', 'gap', 'enlarged', 'counts', 'first', 'readouts', 'rt60', 'predly', 'damp', 'mix', 'src', 'others', 'play'];

// ── the model, as the display draws it (fxAnim, lifted and run) ─────────────
function lift(name: string): string {
  const m = ANIM_RAW.match(new RegExp(`(?:export )?function ${name}\\([\\s\\S]*?\\n\\}\\n`));
  assert.ok(m, `fxAnim.${name} not found`);
  return m[0].replace(/^export /, '').replace(/\): SkPathT \{/, ') {').replace(/:\s*number\[\]/g, '').replace(/:\s*number/g, '');
}
const PI2 = Math.PI * 2;
/** The port's constants: section 10 holds each to the source text. */
const WIN_MS = 1500;
const RANGE_DB = 90;
const LOOP_S = 0.0448;
const GAP_WIN_MS = 200;
const FIRST_MS = 31;
const DB_LINES = [0, 30, 60];
const GUTTER = 40;
/** revCol draws the wash 0 … SHIMMER dB under its smooth line. */
const SHIMMER = 1.6;
/** THE GAP, ENLARGED's four first arrivals (ms after PRE-DLY) and their length. */
const TAPS_MS = [31.2, 39.4, 49.6, 59.0];
const PING_MS = 5;
/** …and how long after the fourth one the space before the dense wash lasts (dense from 72 ms). */
const AFTER_MS = 8;
// eslint-disable-next-line @typescript-eslint/no-implied-eval
const M = new Function('PI2', 'REV_WIN_MS', 'REV_TAPS_MS', 'REV_PING_MS', 'REV_AFTER_MS', `${lift('hashW')}\n${lift('onePoleGain')}\n${lift('revCol')}\n${lift('revColFine')}\n${lift('revSweepMs')}\nreturn { hashW, onePoleGain, revCol, revColFine, revSweepMs };`)(PI2, WIN_MS, TAPS_MS, PING_MS, AFTER_MS) as {
  hashW: (n: number) => number;
  onePoleGain: (fc: number, f: number) => number;
  revCol: (tMid: number, colMs: number, sk: number, P: number, pre: number, decDbS: number, mix: number) => number[];
  revColFine: (tMid: number, colMs: number, sk: number, P: number, pre: number, decDbS: number, mix: number) => number[];
  revSweepMs: (sk: number, P: number) => number;
};
/** ReverbFlow's decG: dB a second the tail falls at the source's pitch (a click or the SOUND EVENT: 1 kHz). */
const dec = (rt60: number, damp: number) => 60 / Math.max(rt60, 0.05) + (-20 * Math.log10(M.onePoleGain(damp, 1000))) / LOOP_S;
type Set1 = { rt60: number; predly: number; damp: number; mix: number; tempo: number; source?: string };
const skOf = (s: Set1) => (s.source === 'burst' ? 1 : s.source === 'pink' ? 2 : 0);
/** ReverbFlow's P: the CLICK's period at its live tempo (floor 100 ms); 250 ms for the SOUND EVENT. */
const periodOf = (s: Set1) => (skOf(s) === 1 ? 250 : Math.max(100, CT.clickPeriodMs(s.tempo)));
/** revCol's [dry, wet] at t ms after a click (or a sound event), 1 ms columns, the train running for 50 periods. */
const colAt = (t: number, s: Set1, colMs = 1) => M.revCol(50 * periodOf(s) + t, colMs, skOf(s), periodOf(s), s.predly, dec(s.rt60, s.damp), s.mix);
/** The wash's smooth line, dB re the click (the shimmer added back: revCol's `jit` for that column). */
const smooth = (t: number, s: Set1) => {
  const T0 = 50 * periodOf(s) + t;
  const jit = skOf(s) === 2 ? 0 : SHIMMER * M.hashW(Math.floor(T0) * 1.37 + 5.3);
  return colAt(t, s)[1] + jit;
};
/** The edge the eye follows: the smooth line less the shimmer's mean. */
const drawn = (t: number, s: Set1) => smooth(t, s) - SHIMMER / 2;
/** When the wash starts after its click: PRE-DLY + the 31 ms REFLECTION. */
const onset = (s: Set1) => s.predly + FIRST_MS;
/** First time (ms after the click) the drawn wash is at or under `lvl`, before the next click's wash starts. */
const crossing = (lvl: number, s: Set1): number | null => {
  for (let t = onset(s) + 31; t < periodOf(s) + onset(s); t += 0.25) if (drawn(t, s) <= lvl) return t;
  return null;
};
/** The wash's loudest point (its first 31 ms hold; a sound event's 81 ms), smooth. */
const peakOf = (s: Set1) => {
  if (skOf(s) === 2) return -5 + 20 * Math.log10(s.mix);
  const hold = skOf(s) === 1 ? 81 : 31;
  let mx = -999;
  for (let t = onset(s) + 0.5; t < onset(s) + hold; t += 2) mx = Math.max(mx, smooth(t, s));
  return mx;
};
/** The gray dry click on OUT, dB re the click going in (null: none). */
const dryOf = (mix: number) => {
  const v = M.revCol(50000, 1, 0, 1000, 20, 60, mix)[0];
  return v <= -199 ? null : v;
};
// ── the level colors (RevLevelGradient: 0 dBFS = 20 dB above the click, red; −60 dBFS = 40 dB under it, blue) ──
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const NAMED_COLORS: Record<string, string> = { '#ff5f4e': 'red', '#e6902f': 'orange', '#e8c341': 'yellow', '#3fae52': 'green', [MIDLINE_BLUE]: 'blue' };
const posOf = (lvl: number) => Math.max(0, Math.min(1, (20 - lvl) / 60));
const colorAt = (pos: number) => {
  const st = LOUDNESS_STOPS;
  let i = 0;
  while (i < st.length - 2 && pos > st[i + 1].pos) i++;
  const a = st[i], b = st[i + 1];
  const k = b.pos === a.pos ? 0 : Math.max(0, Math.min(1, (pos - a.pos) / (b.pos - a.pos)));
  return rgb(a.color).map((v, j) => v + (rgb(b.color)[j] - v) * k);
};
/** The named color nearest the wash's color at this level. */
const colorName = (lvl: number) => {
  const c = colorAt(posOf(lvl));
  let best = '', d = Infinity;
  for (const [h, n] of Object.entries(NAMED_COLORS)) {
    const e = Math.hypot(...rgb(h).map((v, j) => v - c[j]));
    if (e < d) [best, d] = [n, e];
  }
  return best;
};

/** Every state the page can be in (CLICK sampled every 10 BPM). */
const GRID: State[] = [];
for (const rt60 of RT_GRID) for (const predly of [0, 20, 60]) for (const damp of [2000, 5500, 12000]) for (const mix of [0.35, 0.7, 1]) for (const source of SOURCES) for (const tempo of TEMPOS) {
  GRID.push({ rt60, predly, damp, mix, source, tempo, playing: false });
}
const asSet = (s: State): Set1 => ({ rt60: s.rt60 as number, predly: s.predly as number, damp: s.damp as number, mix: s.mix as number, tempo: s.tempo as number, source: s.source as string });
/** Does a leaf hold? A `state: playing` leaf says nothing about the picture, so it is passed. */
const holds = (r: Rule, s: State) => {
  if ('state' in r) return r.state === 'playing' ? true : s[r.state] === r.eq;
  return E.leafHolds(r, s);
};
/** The states a set of rules still allows (a seq's leaves are left to the caller). */
const allowed = (rules: Rule[], from: State[] = GRID) => {
  const leaves = rules.flatMap((r) => ('seq' in r ? [] : 'all' in r ? r.all.filter((x: Rule) => !('seq' in x)).flatMap((x: Rule) => E.ruleLeaves(x)) : [r]));
  return from.filter((s) => leaves.every((l) => holds(l, s)));
};
/** What a step's words may count on: its done rule, its requires, its keeps. */
const stepRules = (s: Step): Rule[] => [s.done as Rule, ...(s.requires ?? []).map((r) => r.rule), ...(s.keep ?? []).map((k) => k.rule)];
const cardRules = (id: string): Rule[] => (tour(id).requires ?? []).map((r) => r.rule);
const desc = (s: State | Set1) => `RT60 ${s.rt60}, PRE-DLY ${s.predly}, DAMP ${s.damp}, MIX ${s.mix}, ${s.source ?? 'click'} ${s.tempo} BPM`;
/** "within half a tick of the mark": ±50 ms. */
const nearMark = (t: number | null, markMs: number) => t != null && Math.abs(t - markMs) <= 50;

describe('0. the page, read from the source', () => {
  it('the Reverb controls by walk name, the readouts, every value each can reach, the sources, the opening values', () => {
    assert.deepEqual(PARAMS.map((p) => p.name), ['rt60', 'predly', 'damp', 'mix']);
    assert.doesNotMatch(REVERB, /dockGroups/, 'no group keys: every control is its own key');
    assert.match(REVERB, /\{ k: `\$\{REVERB_RT60_WORDS\} \(\$\{PLAIN_TERMS\.rt60\.term\}\)`, kNarrow: REVERB_RT60_WORDS, paramId: P\.rt60 \}/);
    assert.match(REVERB, /\{ k: 'PRE-DLY', paramId: P\.preDelayMs/);
    assert.match(REVERB, /\{ k: 'MIX', paramId: P\.reverbMix/);
    assert.equal(lower(`${PLAIN_TERMS.rt60.short.toUpperCase()} (${PLAIN_TERMS.rt60.term})`), BEZEL[0]);
    assert.match(code('src/screens/lab/rack/BezelReadouts.tsx'), /const cellName = it\.k\.toLowerCase\(\)\.replace\(\/\[\^a-z0-9\]\+\/g, ''\);/);
    assert.match(REVERB, /fader: \{ min: 0\.4, max: 6, log: true, snap: snap2sig, format: \(v\) => `\$\{fmt2sig\(v\)\} s` \}/);
    assert.match(REVERB, /initial: 1\.5,/);
    assert.match(REVERB, /choices: \[0, 20, 60\]\.map\(\(ms\) => \(\{ label: `\$\{ms\} ms`, value: ms \}\)\),\s*initial: 20,/);
    assert.match(REVERB, /\{ label: 'DARK 2k', value: 2000,[\s\S]*\{ label: 'NATURAL 5\.5k', value: 5500,[\s\S]*\{ label: 'BRIGHT 12k', value: 12000,[\s\S]*initial: 5500,/);
    assert.match(REVERB, /\{ label: '35%', value: 0\.35 \},\s*\{ label: '70%', value: 0\.7 \},\s*\{ label: '100% WET', value: 1\.0, blurb: SEND_RETURN_WET \},\s*\],\s*initial: 0\.35,/);
    assert.match(REVERB, /sources: \[srcClick\(60\), \{ label: 'SOUND EVENT 1 kHz', short: 'EVENT', gen: \{ mode: GEN_MODES\.burst, frequency: 1000 \} \}, SRC_PINK\]/);
    assert.match(CONFIGS, /const srcClick = \(bpm: number\) => \(\{ label: `CLICK \$\{bpm\}`/);
    // The CLICK's tempo slider (SOURCE's lane while CLICK is picked): 30 … 120 BPM for the lab's CLICK 60.
    assert.deepEqual(CT.clickTempoRange(60), { min: 30, max: 120 });
    assert.match(SCREEN, /const range = clickTempoRange\(clickPreset, config\.clickTempoMax\?\.bpm\);/);
    assert.match(SCREEN, /tempo: labClickBpm \?\? 0 \};/);
    // The RT60 values the slider lands on: 0.40 … 0.99 by 0.01, then 1.0 … 6.0 by 0.1.
    assert.equal(RT_GRID.length, 60 + 51);
    assert.deepEqual([RT_GRID[0], RT_GRID[59], RT_GRID[60], RT_GRID[RT_GRID.length - 1]], [0.4, 0.99, 1, 6]);
  });
  it('the display: the lab’s own drawing (ReverbFlow) on the M glass, laid out from the glass (no h)', () => {
    assert.match(REVERB, /anim: \(v, src\) => \(\{\s*kind: 'reverb',\s*rt60: v\[P\.rt60\],\s*preDelayMs: v\[P\.preDelayMs\],\s*mix: v\[P\.reverbMix\],\s*dampHz: v\[P\.reverbDampHz\],\s*src: fxSrcOf\(src\),\s*\}\),/);
    assert.match(SCREEN, /\.\.\.\(config\.labId === 'reverb' \? \{ size: 'M' as const \} : \{\}\),/);
    assert.match(ANIM, /case 'reverb':\s*return \(\s*<ReverbFlow\s*w=\{w\}\s*active=\{active\}\s*label=\{label\}\s*rt60=\{model\.rt60\}\s*preDelayMs=\{model\.preDelayMs\}\s*mix=\{model\.mix\}\s*dampHz=\{model\.dampHz\}\s*src=\{model\.src\}\s*clickAnchor=\{clickAnchor\}\s*\/>/);
    assert.doesNotMatch(FLOW.slice(0, FLOW.indexOf('}) {')), /\bh[,:?]/, 'ReverbFlow lays itself out from the glass: it no longer takes h');
    assert.match(FLOW, /const glassH = useContext\(StageGlassUnitsH\);/);
    assert.match(ANIM, /case 'reverb': return 'REVERB';/, 'the green stage is labeled REVERB');
    assert.doesNotMatch(REVERB, /pollGr/, 'nothing measured on this page');
  });
  it('the page’s own lines: the sound-off line names what the display draws', () => {
    assert.match(REVERB, /soundOffLine: 'Sound off\? The display draws each click and the fading wash you would hear: drag RT60 and watch the tail stretch\.',/);
  });
  it('the walk is registered for the Reverb lab, version 2', () => {
    assert.equal(fxWalkFor('reverb'), walk);
    assert.equal(walk.id, 'reverb.explore');
    assert.equal(walk.title, 'REVERB LAB');
    assert.equal(walk.version, 2);
    assert.equal(walk.intro, REVERB_SCREEN_GUIDES.explore.intro, 'the ⓘ guide keeps its own words');
  });
  it('the CLICK’s tempo lives on the SOURCE key; ▶ and the source are their own controls', () => {
    assert.deepEqual(walk.paramControls, { source: 'src', playing: 'play', tempo: 'src' });
    assert.equal(TO.paramControl(walk, 'tempo'), 'src');
    assert.deepEqual(walk.labels, { rt60: 'RT60', predly: 'PRE-DLY', damp: 'DAMP', mix: 'MIX', src: 'SOURCE' });
  });
});

/** Every anchor this page has. */
function validAnchors(): Set<string> {
  const s = new Set<string>(['display', 'readouts', 'dock', 'lane', 'tray', 'play']);
  for (const p of PARAMS) s.add(`key:${p.name}`);
  // Two sliders: RT60's, and the CLICK's tempo on SOURCE's lane.
  s.add('lane:rt60');
  s.add('lane:src');
  s.add('key:src');
  for (const b of BEZEL) s.add(`bezel:${b}`);
  for (const g of REV_SPOTS) s.add(g);
  return s;
}
/** …plus what a tap target may name: each options key's chips, the source chips, GUIDE ME, the ⓘ. */
function tapAnchors(): Set<string> {
  const s = validAnchors();
  for (const n of ['predly', 'damp', 'mix', 'src']) s.add(`chip:${n}`);
  s.add('guideMe');
  s.add('info');
  return s;
}

describe('1. content', () => {
  const valid = validAnchors();
  it('the Try steps are content.ts’s Reverb steps, word for word, each with a unique id', () => {
    const src = LAB_LESSONS.reverb.steps ?? [];
    assert.equal(src.length, 6);
    assert.equal(walk.steps.length, 6, 'stepsWith: one wiring entry per content step');
    walk.steps.forEach((s: Step, i: number) => {
      assert.equal(s.do, src[i].walkDo ?? src[i].do);
      assert.equal(s.notice, src[i].notice);
      assert.equal(s.why, src[i].why);
    });
    assert.deepEqual(walk.steps.map((s: Step) => s.id), STEP_IDS);
  });
  it('every control the Tour introduces has a step: SOURCE and ▶, RT60 (three times), PRE-DLY, DAMP, MIX', () => {
    const task = (id: string) => {
      const keep = new Set((step(id).keep ?? []).map((k) => JSON.stringify(k.rule)));
      return E.ruleLeaves(step(id).done as Rule).filter((r: Rule) => !keep.has(JSON.stringify(r))).flatMap((r: Rule) => E.ruleParams(r));
    };
    assert.deepEqual(task('reverb.play'), ['source', 'playing']);
    assert.deepEqual(task('reverb.range'), ['rt60', 'rt60']);
    assert.deepEqual(task('reverb.clock'), ['rt60']);
    assert.deepEqual(task('reverb.predelay'), ['predly', 'predly']);
    assert.deepEqual(task('reverb.damping'), ['rt60', 'damp', 'damp']);
    assert.deepEqual(task('reverb.mix'), ['mix', 'mix']);
  });
  it('every anchor, hide and introduce names a real key, readout or spot on this page; the only lanes are RT60’s and the CLICK tempo’s', () => {
    for (const s of walk.steps) for (const a of [...asList(s.anchor), ...asList(s.noticeAnchor)]) assert.ok(valid.has(a), `${s.id}: ${a}`);
    for (const c of walk.tour) for (const a of [...asList(c.anchor), ...(c.introduces ?? []), ...(c.hide ?? [])]) assert.ok(valid.has(a), `${c.id}: ${a}`);
    for (const a of walk.introduces) assert.ok(valid.has(a), a);
    const lanes = new Set(JSON.stringify({ walk, REVERB_NEEDS }).match(/lane:[a-z0-9]+/g));
    assert.deepEqual([...lanes].sort(), ['lane:rt60', 'lane:src']);
  });
  it('every DO step has a done rule; a task on a choice key is exact (eq); a kept range holds for a real chip, the one its hint names', () => {
    for (const s of walk.steps) {
      assert.ok(s.done, `${s.id}: a DO with no done rule`);
      const keep = new Set((s.keep ?? []).map((k) => JSON.stringify(k.rule)));
      for (const r of E.ruleLeaves(s.done as Rule)) {
        if ('state' in r) {
          assert.ok(r.state === 'playing' || (r.state === 'source' && r.eq === 'click'), `${s.id}: ${r.state}`);
          continue;
        }
        assert.ok('param' in r, `${s.id}: unknown rule`);
        const reach = REACH[r.param];
        assert.ok(reach, `${s.id}: ${r.param} is not a control on this page`);
        if (Array.isArray(reach)) {
          if (keep.has(JSON.stringify(r)) && !('eq' in r)) {
            assert.ok(reach.some((v) => E.leafHolds(r, { [r.param]: v })), `${s.id}: no chip meets ${JSON.stringify(r)}`);
            continue;
          }
          assert.ok('eq' in r, `${s.id}: ${r.param} is a choice key: exact (eq) only (H4)`);
          assert.ok(reach.includes(r.eq as number), `${s.id}: ${r.param} ${r.eq} is not a chip value`);
        } else {
          for (const v of ['eq', 'near', 'min', 'max', 'show'].map((k) => (r as Record<string, unknown>)[k]).filter((v): v is number => typeof v === 'number')) {
            assert.ok(v >= reach.min && v <= reach.max, `${s.id}: ${r.param} ${v} outside ${reach.min}–${reach.max}`);
          }
          if (r.param === 'rt60') assert.ok(RT_GRID.some((v) => E.leafHolds(r, { rt60: v })), `${s.id}: no slider value meets ${JSON.stringify(r)}`);
        }
        if ('near' in r) assert.equal(r.param, 'rt60', `${s.id}: "near" is for the slider; a choice key is exact`);
      }
    }
    // The keeps on a choice key, and the chip their hints name: 0 ms or 20 ms (≤ 20), NATURAL 5.5k (≥ 5500), 35% (< 100% WET).
    assert.equal(WALK_SRC.match(/preLow: \{ rule: \{ param: 'predly', max: 20 \}, hint: 'First, tap PRE-DLY if its settings are closed, and pick 0 ms or 20 ms\.' \}/)?.length, 1);
    assert.equal(WALK_SRC.match(/notDark: \{ rule: \{ param: 'damp', min: 5500 \}, hint: 'First, tap DAMP if its settings are closed, and pick NATURAL 5\.5k\.' \}/)?.length, 1);
    assert.equal(WALK_SRC.match(/dry: \{ rule: \{ param: 'mix', lt: 1 \}, hint: 'First, tap MIX if its settings are closed, and pick 35%\.' \}/)?.length, 1);
  });
  it('RT60: each slider target accepts exactly the slider values the words quote (the slider snaps to two figures)', () => {
    const accepts = (r: Rule) => RT_GRID.filter((v) => E.leafHolds(r, { rt60: v }));
    const seq = (step('reverb.range').done as { all: Rule[] }).all.find((r) => 'seq' in r) as { seq: Rule[] };
    assert.deepEqual(seq.seq, [{ param: 'rt60', max: 0.41, show: 0.4 }, { param: 'rt60', min: 5.8, show: 6 }]);
    assert.deepEqual(accepts(seq.seq[0]), [0.4, 0.41], '"down to 0.40 s": the end, or the − / + step just above it');
    assert.deepEqual(accepts(seq.seq[1]), [5.8, 5.9, 6], '"up to 6.0 s"');
    const near = (id: string) => E.ruleLeaves(step(id).done as Rule).find((r: Rule) => 'param' in r && r.param === 'rt60' && 'near' in r) as Rule;
    assert.deepEqual(accepts(near('reverb.clock')), [0.96, 0.97, 0.98, 0.99, 1], '"1.0 s": ±4 %');
    assert.deepEqual(accepts(near('reverb.damping')), [1.4, 1.5, 1.6], '"about 1.5 s": ± 0.1 s');
  });
  it('the numbers and settings a DO names are its done targets (0.40 s, 6.0 s, 1.0 s, 1.5 s, 60 ms, 0 ms, NATURAL 5.5k, DARK 2k, 35%, 100% WET, CLICK 60)', () => {
    const targets = (s: Step) => E.ruleLeaves(s.done as Rule).flatMap((r: Rule) => (['eq', 'near', 'show'] as const).map((k) => (r as Record<string, unknown>)[k]));
    const has = (s: Step, v: unknown) => targets(s).some((t: unknown) => t === v);
    for (const s of walk.steps) {
      for (const m of s.do.matchAll(/(\d+(?:\.\d+)?) s\b/g)) assert.ok(has(s, Number(m[1])), `${s.id}: ${m[0]} is not a done target`);
      for (const m of s.do.matchAll(/(\d+) ms\b/g)) assert.ok(has(s, Number(m[1])), `${s.id}: ${m[0]} is not a done target`);
    }
    assert.ok(has(step('reverb.damping'), 12000) && has(step('reverb.damping'), 2000));
    assert.ok(has(step('reverb.mix'), 0.7) && has(step('reverb.mix'), 1));
    assert.ok(has(step('reverb.play'), 'click'));
  });
  it('no step waits on NEXT on a phone: every NOTICE is on the display (no needsSound)', () => {
    assert.deepEqual(walk.steps.filter((s) => s.needsSound).map((s) => s.id), []);
    assert.equal((LAB_LESSONS.reverb.steps ?? []).filter((s: { needsSound?: boolean }) => s.needsSound).length, 0);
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
  ...Object.entries(REVERB_NEEDS).map(([k, n]) => ({ id: `needs.${k}`, text: (n as { restore: string }).restore })),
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
    for (const t of allTexts().filter((x) => /\.(keep\d|restore\d?)$|^needs\./.test(x.id))) if (t.text.length > T.WALK_BUDGET.tourLine) over.push(`${t.id} ${t.text.length}`);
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
      assert.doesNotMatch(t.text, /\badjust\b|\bplay with\b/i, t.id);
      assert.doesNotMatch(t.text, CONDITIONAL, `${t.id}: ${t.text}`);
    }
    // Rule 3: "your settings" on the readouts card is the house default line's own phrase (defaultTour.ts).
    assert.match(read('src/features/lab/walkthrough/defaultTour.ts'), /the values of your settings\./);
    const MET = (id: string, t: string) => (id === 'tour.readouts' ? t.replace(/\bshow your settings\b/, '') : t);
    for (const t of allTexts().filter((x) => !/\.(do|notice|why)$/.test(x.id))) assert.doesNotMatch(MET(t.id, t.text), /\byour\b/i, t.id);
  });
  it('every minus sign is the page’s (U+2212), never a hyphen before a number', () => {
    for (const t of allTexts()) assert.doesNotMatch(t.text, /(^|[\s(])-\d/, `${t.id}: ${t.text}`);
  });
  it('rule 58: plain words, never slang; "sound event", never "burst"; no arrows; whole sentences; "tail" only after the WHY that names it', () => {
    for (const t of allTexts()) {
      assert.doesNotMatch(t.text, /\bbursts?\b/i, t.id);
      assert.doesNotMatch(t.text, /\b(hit|hits|duck|ducks|clamp|clamps|slam|squash|squashes|chop|chops|kill|kills|crush|crushes|smash|brickwall|pump|pumps|fizz|crunch|crunchy|fuzz|dirty|tank|verb)\b/i, `${t.id}: ${t.text}`);
      assert.doesNotMatch(t.text, /[▸▶→←↑↓]/, t.id);
      if (t.text) assert.match(t.text.trim(), /[.!?]$/, `${t.id}: not a whole sentence: ${t.text}`);
    }
    // "tail": the reverb word, said first where it is written out ("after the sound (its tail)").
    const firstTail = allTexts().find((t) => /\btail\b/.test(t.text))!;
    assert.equal(firstTail.id, 'reverb.range.why');
    assert.match(firstTail.text, /after the sound \(its tail\)/);
  });
  it('the owner’s word rule (2026-12-01): "frequencies", never "tone" or "tones"', () => {
    for (const t of allTexts()) assert.doesNotMatch(t.text, /\btones?\b/i, `${t.id}: ${t.text}`);
  });
  it('rule 56: no location words for a part the card lights; a level line read as a level ("above the −60 dB line") and the moving line’s own sides are not locations', () => {
    const WHERE = /\b(on the (left|right)|at the (top|bottom)|above|below|underneath)\b/i;
    const clean = (t: string) => t.replace(/the play button at the top/g, '').replace(/\bstill above the −60 dB line\b/g, '');
    assert.match(step('reverb.range').notice, /\bstill above the −60 dB line\b/);
    for (const c of walk.tour) assert.doesNotMatch(clean(c.line), WHERE, c.id);
    for (const s of walk.steps) for (const t of [s.do, s.notice]) assert.doesNotMatch(clean(t), WHERE, s.id);
  });
  it('the walk’s own lines never point at a LAB NOTES part (it sits under the card), and never say "amber wash", "guide", "dashed guides" or "GAP bracket over OUT"', () => {
    for (const t of allTexts()) assert.doesNotMatch(t.text, /LAB NOTES|DESIGNED RESPONSE|caption/i, t.id);
    // 2026-12-04, Reverb guide version 2: the wash is drawn in the level colors, and the lines are labeled 0 / −30 / −60 dB.
    for (const t of allTexts()) assert.doesNotMatch(t.text, /amber wash|\bguides?\b|GAP bracket over OUT|30 dB apart|third of a tick/i, t.id);
  });
  it('RATCHET (rule 41): the walk lights the drawing’s own named spots, never glass fractions', () => {
    assert.equal(walk.glass, undefined, 'no glass boxes: they drift on other screen sizes');
    assert.deepEqual(REV_SPOTS, ['reverb.wave', 'reverb.in', 'reverb.out', 'reverb.gap', 'reverb.counts']);
    const all = [...walk.tour.flatMap((c) => [...asList(c.anchor), ...(c.hide ?? [])]), ...walk.steps.flatMap((s) => [...asList(s.anchor), ...asList(s.noticeAnchor)])];
    for (const a of all) assert.doesNotMatch(a, /^(glass|well):/, a);
    for (const a of all.filter((x) => /^reverb\./.test(x))) assert.ok(REV_SPOTS.includes(a), `${a} is not registered`);
    for (const r of ['waveRef', 'inRef', 'outRef', 'gapRef', 'countsRef']) assert.match(FLOW, new RegExp(`<View ref=\\{${r}\\} collapsable=\\{false\\}`), r);
    // The three numbers sit inside THE GAP, ENLARGED's box: lighting the panel lights them too.
    const inGap = FLOW.slice(FLOW.indexOf('<View ref={gapRef}'), FLOW.indexOf('<View ref={countsRef}'));
    assert.ok(inGap.length > 0 && !inGap.includes('</View>'), 'countsRef is a child of gapRef');
    // IN is left of the green stage, OUT right of it, both the sweep's height.
    assert.match(FLOW, /<View ref=\{inRef\} collapsable=\{false\} pointerEvents="none" style=\{\{ position: 'absolute', left: 0, top: 0, width: \(stageX - 8\) \* ts, height: hw \* ts \}\} \/>/);
    assert.match(FLOW, /<View ref=\{outRef\} collapsable=\{false\} pointerEvents="none" style=\{\{ position: 'absolute', left: \(stageX \+ 8\) \* ts, top: 0, width: \(w - stageX - 8\) \* ts, height: hw \* ts \}\} \/>/);
  });
});

describe('3. tour: one card per thing on screen, in screen order', () => {
  const controlOf = (a: string) => (a === 'play' ? 'play' : a.replace(/^(key|lane|chip):/, ''));
  // The display card names the drawing by its parts: IN, the REVERB stage, OUT.
  const LABEL: Record<string, RegExp> = { rt60: /RT60/, predly: /PRE-DLY/, damp: /DAMP/, mix: /MIX/, src: /SOURCE/, play: /play button/, display: /\bat IN\b[\s\S]*\bREVERB stage\b[\s\S]*\bat OUT\b/, decaytimert60: /DECAY TIME \(RT60\)/ };
  const word = (a: string) => LABEL[a === 'display' ? 'display' : controlOf(a.replace(/^bezel:/, ''))] ?? /$^/;
  it('every dock key, every readout and the display is introduced, each by a card that names it', () => {
    const need = ['display', 'play', 'lane:rt60', 'key:rt60', 'key:predly', 'key:damp', 'key:mix', 'key:src', ...BEZEL.map((b) => `bezel:${b}`)];
    assert.deepEqual([...walk.introduces].sort(), [...need].sort());
    for (const a of walk.introduces) {
      const ok = walk.tour.some((c) => (c.introduces ?? []).includes(a) && word(a).test(c.line));
      assert.ok(ok, `${a}: no card names it`);
    }
  });
  it('screen order: the sweep, its lines, colors, ruler, moving line and GAP; THE GAP, ENLARGED, its numbers and its first reflections; the readouts; one card per dock control in dock order (THE OTHER SOURCES right after SOURCE); then play', () => {
    assert.deepEqual(walk.tour.map((c) => c.id), TOUR_IDS);
    assert.equal(walk.tour.findIndex((c) => c.id === 'others'), walk.tour.findIndex((c) => c.id === 'src') + 1);
    assert.equal(tour('others').title, 'THE OTHER SOURCES');
    const cards = walk.tour.filter((c) => (c.introduces ?? []).some((a) => /^(key:|lane:|play$)/.test(a)));
    assert.deepEqual(cards.map((c) => controlOf((c.introduces ?? [])[0])), ['rt60', 'predly', 'damp', 'mix', 'src', 'play']);
    for (const c of walk.tour) {
      assert.ok(!asList(c.anchor).includes('dock'), c.id);
      const controls = [...new Set((c.introduces ?? []).filter((a) => /^(key:|lane:|chip:|play$)/.test(a)).map(controlOf))];
      assert.ok(controls.length <= 1, `${c.id} introduces ${controls.length} controls`);
    }
  });
  it('the readouts card names them in the bezel’s own order: DECAY TIME (RT60), PRE-DLY, MIX', () => {
    const line = tour('readouts').line;
    assert.ok(line.indexOf('DECAY TIME (RT60)') < line.indexOf('PRE-DLY') && line.indexOf('PRE-DLY') < line.indexOf('MIX'));
    assert.deepEqual(tour('readouts').introduces, ['bezel:decaytimert60', 'bezel:predly', 'bezel:mix']);
    assert.equal(tour('readouts').anchor, 'readouts');
  });
  it('RATCHET: RT60’s key and slider are ONE card that pulses the slider; no two cards in a row ask for the same action', () => {
    const rt = walk.tour.filter((c) => (c.introduces ?? []).some((a) => controlOf(a) === 'rt60'));
    assert.equal(rt.length, 1);
    assert.deepEqual([...(rt[0].introduces ?? [])].sort(), ['key:rt60', 'lane:rt60']);
    assert.deepEqual(rt[0].tapTargets, ['lane:rt60']);
    assert.doesNotMatch(rt[0].line, /Tap RT60/, 'RT60 is already on the slider when the page opens');
    assert.match(SCREEN, /initialParam: faderParam \? String\(faderParam\.paramId\) : '',/);
    const action = (c: (typeof walk.tour)[number]) => [...new Set((c.tapTargets ?? []).map(controlOf))].sort().join('|');
    for (let i = 1; i < walk.tour.length; i++) {
      const a = action(walk.tour[i - 1]);
      if (a) assert.notEqual(action(walk.tour[i]), a, `${walk.tour[i - 1].id} → ${walk.tour[i].id}`);
    }
    for (let i = 1; i < walk.steps.length; i++) assert.notDeepEqual(walk.steps[i].done, walk.steps[i - 1].done, walk.steps[i].id);
  });
  it('the connection: each control card lights its readout (where it has one) and the part of the display it changes', () => {
    const lit = (id: string) => asList(tour(id).anchor) as string[];
    assert.deepEqual(lit('rt60'), ['lane:rt60', 'key:rt60', 'bezel:decaytimert60', 'reverb.out'], 'RT60 → its slider, DECAY TIME and OUT');
    assert.deepEqual(lit('predly'), ['key:predly', 'bezel:predly', 'reverb.gap'], 'PRE-DLY → PRE-DLY and THE GAP, ENLARGED');
    assert.deepEqual(lit('damp'), ['key:damp', 'reverb.out'], 'DAMP (no readout) → OUT');
    assert.deepEqual(lit('mix'), ['key:mix', 'bezel:mix', 'reverb.out'], 'MIX → MIX and OUT');
    assert.deepEqual(lit('src'), ['key:src', 'reverb.in'], 'SOURCE → IN');
    assert.deepEqual(lit('others'), ['reverb.in', 'reverb.gap'], 'THE OTHER SOURCES → IN and THE GAP, ENLARGED (its words)');
    assert.deepEqual(lit('play'), ['play', 'reverb.in', 'reverb.out'], 'PLAY → IN and OUT');
    for (const s of walk.steps) assert.ok(asList(s.anchor).some((a) => /^reverb\./.test(a)), `${s.id}: no part of the display`);
  });
  it('RATCHET (rule 65): every control or part a line names is lit with it', () => {
    const NAMED: [RegExp, string[]][] = [
      [/\bTHE GAP, ENLARGED\b|\bamber bar\b|\bgray bar\b|\bPICK THE CLICK SOURCE TO SEE IT\b/, ['reverb.gap']],
      [/\bGAP reads\b|\bREFLECTION\b|\bGAP number\b|\bGAP shows\b|\bGAP is the two\b/, ['reverb.counts', 'reverb.gap']],
      [/\bon OUT\b|\bof OUT\b|\balong OUT\b|\bacross OUT\b|\bfrom OUT\b/, ['reverb.out', 'reverb.wave']],
      [/\bat IN\b/, ['reverb.in', 'reverb.wave']],
      [/\bdashed lines\b|\b(0 dB|−30 dB|−60 dB) lines?\b/, ['reverb.out', 'reverb.wave']],
      [/\bgreen REVERB stage\b/, ['reverb.wave']],
      [/\bwhite bracket\b|\bruler\b/, ['reverb.out', 'reverb.wave', 'reverb.gap']],
      [/\bupright line\b/, ['reverb.out', 'reverb.wave']],
      [/\bfour (separate reflections|narrow blocks)\b/, ['reverb.gap']],
      [/\bDECAY TIME\b/, ['bezel:decaytimert60', 'readouts']],
      [/\bRT60 still reads\b/, ['lane:rt60', 'bezel:decaytimert60']],
    ];
    const bad: string[] = [];
    const check = (id: string, text: string, lit: string[]) => {
      for (const [re, any] of NAMED) if (re.test(text) && !any.some((a) => lit.includes(a))) bad.push(`${id}: names ${re} but lights ${lit.join(', ')}`);
    };
    for (const c of walk.tour) check(`tour.${c.id}`, c.line, asList(c.anchor) as string[]);
    for (const s of walk.steps) check(`${s.id}.notice`, s.notice, asList(s.noticeAnchor ?? s.anchor) as string[]);
    assert.deepEqual(bad, []);
  });
  it('a NOTICE lights only the drawing and a setting readout or slider (rule 65; nothing here is measured)', () => {
    for (const s of walk.steps) {
      const n = asList(s.noticeAnchor ?? s.anchor) as string[];
      assert.ok(n.some((a) => /^reverb\./.test(a)), `${s.id}: no part of the drawing`);
      assert.ok(n.every((a) => /^reverb\.(wave|in|out|gap|counts)$|^bezel:(decaytimert60|predly|mix)$|^lane:rt60$/.test(a)), `${s.id}: ${n.join(', ')}`);
    }
    // Step 5 compares OUT with the RT60 slider ("RT60 still reads about 1.5 s"): the slider, never under the card.
    assert.deepEqual(STEP_IDS.map((id) => step(id).noticeAnchor), [
      'reverb.out',
      'reverb.out',
      'reverb.out',
      ['reverb.counts', 'reverb.gap'],
      ['reverb.out', 'lane:rt60'],
      ['bezel:mix', 'reverb.out'],
    ]);
  });
  it('touch lights: every control lights a watch spot on the display; ▶, the source and its tempo their own keys', () => {
    assert.equal(TO.paramControl(walk, 'source'), 'src');
    assert.equal(TO.paramControl(walk, 'playing'), 'play');
    assert.deepEqual(TO.touchSpots(walk, 'rt60'), ['lane:rt60', 'key:rt60', 'bezel:decaytimert60', 'reverb.out']);
    for (const c of ['lane:rt60', 'key:rt60', 'key:predly', 'key:damp', 'key:mix', 'key:src', 'lane:src', 'play']) {
      assert.ok(TO.watchSpots(walk, c).some((a: string) => /^reverb\./.test(a)), `${c}: no watch spot on the display`);
    }
    assert.deepEqual(TO.watchSpots(walk, 'key:predly'), ['bezel:predly', 'reverb.gap']);
    assert.deepEqual(TO.watchSpots(walk, 'key:src'), ['reverb.in']);
    assert.deepEqual(TO.watchSpots(walk, TO.paramControl(walk, 'tempo')), ['reverb.in']);
  });
});

describe('3b. one thing at a time (rule 40), each new thing explained the first time it is seen (rule 62)', () => {
  const at = (id: string) => walk.tour.findIndex((c) => c.id === id);
  it('the sweep cards light only the sweep and cover THE GAP, ENLARGED, until the GAP card names it (rule 65)', () => {
    for (const id of ['display', 'levels']) assert.equal(tour(id).anchor, 'reverb.wave', id);
    for (const id of ['colors', 'ruler', 'sweep']) assert.equal(tour(id).anchor, 'reverb.out', id);
    for (const id of ['display', 'levels', 'colors', 'ruler', 'sweep']) assert.deepEqual(tour(id).hide, ['reverb.gap'], id);
    // The GAP card names THE GAP, ENLARGED, so it lights the lower panel with OUT, and shows it from there on.
    assert.deepEqual(tour('gap').anchor, ['reverb.out', 'reverb.gap']);
    assert.equal(at('gap'), 5);
    for (const c of walk.tour.slice(5)) assert.equal(c.hide, undefined, `${c.id}: hides nothing`);
    assert.equal(tour('enlarged').anchor, 'reverb.gap');
    for (const c of walk.tour.slice(0, 5)) assert.doesNotMatch(c.line, /THE GAP, ENLARGED/, `${c.id}: names a covered part`);
  });
  it('rule 55: the reference point before the change: the sweep, its 0 dB, the colors, the seconds, the moving line, the GAP; then the GAP enlarged, its three numbers and its first reflections', () => {
    for (const [a, b] of [['display', 'levels'], ['levels', 'colors'], ['colors', 'ruler'], ['ruler', 'sweep'], ['sweep', 'gap'], ['gap', 'enlarged'], ['enlarged', 'counts'], ['counts', 'first'], ['first', 'readouts']]) assert.ok(at(a) < at(b), `${a} before ${b}`);
    assert.equal(tour('display').line, 'A click (a short sound) enters at IN, goes through the green REVERB stage and exits at OUT. After a gray click comes its wash, the reverb: many reflections (sound bounced off walls) heard as one fade.');
    assert.equal(tour('levels').line, 'The dashed lines mark level in dB (decibels). 0 dB is the level of the click going in. −30 dB and −60 dB are quieter. The higher the wash stands on OUT, the louder the reverb is at that moment.');
    assert.equal(tour('levels').title, 'THE LEVEL LINES');
  });
  it('rule 54: the cards say the sound AND the picture', () => {
    assert.equal(tour('colors').line, 'The color of the wash shows its level, as its height does: green where it is loudest, then blue as it gets quieter.');
    assert.equal(tour('ruler').line, 'The ruler along OUT counts the time since the click: a tick every 100 ms (milliseconds, thousandths of a second), with marks at 0.5 s and 1 s (seconds). OUT is drawn again at each click.');
    assert.equal(tour('sweep').line, 'The upright line that moves across OUT is the present moment. To its left is the wash of the newest click. To its right, dimmer, is the wash of the click before, still fading.');
    assert.equal(tour('gap').line, 'The white bracket labeled GAP marks the wait between a click and the start of its wash: during the GAP, no reverb is heard yet. The GAP is a short time, so THE GAP, ENLARGED draws it larger.');
    assert.equal(tour('enlarged').line, 'THE GAP, ENLARGED draws the first 200 ms after a click, stretched wide. Its ticks are 10 ms apart, with marks at 50, 100 and 150 ms. The wash jumps up where the white bracket ends: the reverb starts.');
    assert.equal(tour('counts').line, 'PRE-DLY (PRE-DELAY), the amber bar, is a wait you set. REFLECTION, the gray bar, is the 31 ms the first reflection takes to come back. GAP is the two added together: at PRE-DLY 20 ms, 20 + 31 = 51 ms.');
    // A new fact, its own card (rule 64): the four first arrivals THE GAP, ENLARGED draws one by one.
    assert.equal(tour('first').title, 'THE FIRST REFLECTIONS');
    assert.deepEqual(tour('first').anchor, 'reverb.gap');
    assert.equal(tour('first').line, 'The wash begins with four separate reflections, drawn as four narrow blocks. After them, the reflections come so close together that they are drawn, and heard, as one sound.');
  });
  it('each new thing is explained the first time it is seen: click, wash, dB, the colors, the seconds, the moving line, GAP, THE GAP, ENLARGED, REFLECTION, RT60, PINK NOISE', () => {
    const firstWith = (re: RegExp) => walk.tour.find((c) => re.test(c.line))!;
    assert.equal(firstWith(/\bclick\b/).id, 'display');
    assert.match(firstWith(/\bclick\b/).line, /^A click \(a short sound\)/);
    assert.equal(firstWith(/\bwash\b/).id, 'display');
    assert.match(firstWith(/\bwash\b/).line, /its wash, the reverb: many reflections \(sound bounced off walls\) heard as one fade\.$/);
    assert.equal(firstWith(/\bdB\b/).id, 'levels');
    assert.equal(firstWith(/\bcolor\b/).id, 'colors');
    assert.equal(firstWith(/\bruler\b/).id, 'ruler');
    assert.equal(firstWith(/\bupright line\b/).id, 'sweep');
    assert.equal(firstWith(/\bGAP\b/).id, 'gap');
    // Rule 74 (owner 2026-12-06): the GAP card also says what is heard during the GAP.
    assert.match(firstWith(/\bGAP\b/).line, /marks the wait between a click and the start of its wash: during the GAP, no reverb is heard yet\./);
    assert.equal(firstWith(/\bREFLECTION\b/).id, 'counts');
    assert.match(firstWith(/\bREFLECTION\b/).line, /REFLECTION, the gray bar, is the 31 ms the first reflection takes to come back\./);
    assert.equal(firstWith(/\bRT60\b/).id, 'readouts');
    assert.match(tour('rt60').line, /^RT60 is the time the wash takes to get 60 dB quieter\./);
    assert.equal(firstWith(/\bPINK NOISE\b/).id, 'src');
    assert.match(firstWith(/\bPINK NOISE\b/).line, /PINK NOISE \(a steady hiss\)/);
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
    ...Object.entries(REVERB_NEEDS).map(([k, n]) => ({ id: `needs.${k}`, text: n.restore, taps: [...(n.tap ?? [])] as string[] })),
    { id: 'free', text: `${walk.freePlay} ${ST.SCREEN_INTRO_WALK_NOTE}`, taps: walk.freeTapTargets ?? [] },
  ];
  /** The words a target goes by on screen. */
  const WORDS: Record<string, RegExp> = {
    'key:rt60': /RT60/, 'lane:rt60': /RT60 slider|the slider/,
    'key:predly': /PRE-DLY/, 'chip:predly': /\b(0|20|60) ms\b/,
    'key:damp': /DAMP/, 'chip:damp': /DARK 2k|NATURAL 5\.5k|BRIGHT 12k/,
    'key:mix': /MIX/, 'chip:mix': /\b35%|\b70%|100% WET/,
    'key:src': /SOURCE/, 'chip:src': /CLICK 60|SOUND EVENT 1 kHz|PINK NOISE/, 'lane:src': /CLICK TEMPO/,
    play: /play button/, guideMe: /GUIDE ME/, info: /ⓘ/,
  };
  it('RATCHET: every text that says tap / pick / open / switch / slide / drag declares tap targets; each is a registered anchor', () => {
    for (const t of texts()) {
      // THE OTHER SOURCES quotes the panel's own words (PICK THE CLICK SOURCE TO SEE IT): a label, not an instruction.
      if (TT.TAP_WORDS.test(t.text.replace(/PICK THE CLICK SOURCE TO SEE IT/g, ''))) assert.ok(t.taps.length > 0, `${t.id}: no tapTargets`);
      for (const a of t.taps) assert.ok(ok.has(a), `${t.id}: ${a} is not a registered anchor`);
    }
    assert.equal(walk.introTapTargets, undefined, 'the calm opening card names no control');
    assert.deepEqual(walk.freeTapTargets, ['guideMe', 'info']);
  });
  it('RATCHET: every tap target is a control the words name, in the order they name them', () => {
    for (const t of texts()) {
      let at = 0;
      for (const a of t.taps) {
        const re = WORDS[a];
        assert.ok(re, `${t.id}: ${a} has no word`);
        const m = re.exec(t.text.slice(at));
        assert.ok(m, `${t.id}: ${a} is not named (after position ${at})`);
        at += m.index;
      }
    }
  });
  it('RT60 holds the slider lane from the start: a step pulses the slider itself, never RT60’s key; the CLICK tempo is asked on SOURCE’s key, then its lane', () => {
    for (const s of walk.steps) assert.ok(!(s.tapTargets ?? []).includes('key:rt60'), `${s.id}: key:rt60 pulses instead of the RT60 slider`);
    for (const r of [...walk.steps.flatMap((s) => s.requires ?? []), ...walk.tour.flatMap((c) => c.requires ?? [])]) assert.ok(!(r.tap ?? []).includes('key:rt60'), `restore "${r.restore}": key:rt60`);
    assert.deepEqual(REVERB_NEEDS.tempo60.tap, ['key:src', 'lane:src']);
    for (const s of walk.steps.filter((x) => (x.tapTargets ?? []).includes('lane:src'))) {
      const t = s.tapTargets!;
      assert.ok(t.indexOf('key:src') < t.indexOf('lane:src'), `${s.id}: SOURCE’s key before its lane`);
    }
  });
  it('the tour cards pulse their own key; the steps pulse the kept values first, then key → chip (or the slider)', () => {
    for (const c of walk.tour.filter((x) => ['rt60', 'predly', 'damp', 'mix', 'src', 'play'].includes(x.id))) assert.deepEqual(c.tapTargets, (c.introduces ?? []).slice(0, 1), c.id);
    for (const c of walk.tour.filter((x) => !['rt60', 'predly', 'damp', 'mix', 'src', 'play'].includes(x.id))) assert.equal(c.tapTargets, undefined, c.id);
    assert.deepEqual(step('reverb.play').tapTargets, ['key:mix', 'chip:mix', 'key:src', 'chip:src', 'play']);
    assert.deepEqual(step('reverb.range').tapTargets, ['key:damp', 'chip:damp', 'key:mix', 'chip:mix', 'key:src', 'chip:src', 'lane:src', 'lane:rt60']);
    assert.deepEqual(step('reverb.clock').tapTargets, ['key:predly', 'chip:predly', 'key:damp', 'chip:damp', 'key:mix', 'chip:mix', 'key:src', 'chip:src', 'lane:src', 'lane:rt60']);
    assert.deepEqual(step('reverb.predelay').tapTargets, ['key:src', 'chip:src', 'key:predly', 'chip:predly']);
    assert.deepEqual(step('reverb.damping').tapTargets, ['key:predly', 'chip:predly', 'key:mix', 'chip:mix', 'key:src', 'chip:src', 'lane:src', 'lane:rt60', 'key:damp', 'chip:damp']);
    assert.deepEqual(step('reverb.mix').tapTargets, ['key:src', 'chip:src', 'key:mix', 'chip:mix']);
  });
  const now = (id: string, st: State, tray: string | null = null, blocked?: Record<string, string>) => {
    const s = step(id);
    return TT.pulseTargets(s.tapTargets!, { walk, rule: s.done, keep: (s.keep ?? []).map((k) => k.rule), state: { ...START, ...st }, used: new Set<string>(), tray, blocked }, () => true);
  };
  it('the pulse walks the DO one target at a time, the kept values first; a blocked play button (the web) never pulses', () => {
    // Step 1 from the opening values: CLICK 60 and MIX 35% are there, so play.
    assert.deepEqual(now('reverb.play', {}), ['play']);
    assert.deepEqual(now('reverb.play', { mix: 1 }), ['key:mix']);
    assert.deepEqual(now('reverb.play', { mix: 1 }, 'mix'), ['chip:mix']);
    assert.deepEqual(now('reverb.play', { source: 'pink' }), ['key:src']);
    assert.deepEqual(now('reverb.play', { source: 'pink' }, 'src'), ['chip:src']);
    assert.deepEqual(now('reverb.play', {}, null, { playing: 'web' }), []);
    // Step 2 after step 1: the slider; a moved keep first, in dock order.
    assert.deepEqual(now('reverb.range', { playing: true }), ['lane:rt60']);
    assert.deepEqual(now('reverb.range', { damp: 2000 }), ['key:damp']);
    assert.deepEqual(now('reverb.range', { damp: 2000 }, 'damp'), ['chip:damp']);
    assert.deepEqual(now('reverb.range', { damp: 2000, mix: 0.7 }), ['key:damp'], 'dock order: DAMP first');
    assert.deepEqual(now('reverb.range', { mix: 0.7 }), ['key:mix']);
    assert.deepEqual(now('reverb.range', { source: 'pink' }), ['key:src']);
    assert.deepEqual(now('reverb.range', { tempo: 90 }), ['key:src'], 'the tempo is on SOURCE’s key');
    // Step 4: SOURCE (kept) first, then PRE-DLY, then its 60 ms and 0 ms inside the open row.
    assert.deepEqual(now('reverb.predelay', {}), ['key:predly']);
    assert.deepEqual(now('reverb.predelay', {}, 'predly'), ['chip:predly']);
    assert.deepEqual(now('reverb.predelay', { source: 'burst' }), ['key:src']);
    // Step 3: PRE-DLY 0 or 20 ms first (kept), then the rest.
    assert.deepEqual(now('reverb.clock', { rt60: 6, predly: 60 }), ['key:predly']);
    assert.deepEqual(now('reverb.clock', { rt60: 6, predly: 60 }, 'predly'), ['chip:predly']);
    assert.deepEqual(now('reverb.clock', { rt60: 6, predly: 0 }), ['lane:rt60']);
    // Step 5: PRE-DLY, MIX and SOURCE (kept) first, then the slider to about 1.5 s, then DAMP, then DARK 2k.
    assert.deepEqual(now('reverb.damping', { rt60: 1, predly: 60 }), ['key:predly']);
    assert.deepEqual(now('reverb.damping', { rt60: 1 }), ['lane:rt60']);
    assert.deepEqual(now('reverb.damping', { rt60: 1, mix: 1 }), ['key:mix']);
    assert.deepEqual(now('reverb.damping', { rt60: 1.5 }), ['key:damp']);
    assert.deepEqual(now('reverb.damping', { rt60: 1.5 }, 'damp'), ['chip:damp']);
    // Step 6: MIX, then its chips.
    assert.deepEqual(now('reverb.mix', {}), ['key:mix']);
    assert.deepEqual(now('reverb.mix', {}, 'mix'), ['chip:mix']);
    assert.deepEqual(now('reverb.mix', { source: 'pink' }), ['key:src']);
  });
  it('with SOURCE’s row open and only the tempo off, the next target is the tempo slider (lane:src), not a CLICK 60 chip that is already picked', () => {
    // Re-tapping the chosen source sends nothing (FxLabScreen pickSource): a pulse on it would lead nowhere.
    assert.match(SCREEN, /if \(i === sourceIdx\) return;/);
    // 2026-12-04, Reverb guide version 2: the CLICK's tempo is a lane value, never a chip's (tapTargets.ts leafIsFor).
    assert.deepEqual(walk.laneParams, ['tempo']);
    assert.match(code('src/features/lab/walkthrough/tapTargets.ts'), /if \(a\.startsWith\('chip:'\)\) \{\s*if \(walk\.laneParams\?\.includes\(n\)\) return false;\s*return n === name \|\| paramControl\(walk, n\) === name;\s*\}/);
    // No other walk sets it, so every other lab pulses its chips as before (Compression, Gate and Limiter among them).
    for (const w of ['chorus', 'compression', 'distortion', 'eq', 'flanger', 'gate', 'limiter', 'phase', 'phaser', 'stereo']) {
      assert.doesNotMatch(code(`src/screens/lab/walks/${w}Walk.ts`), /laneParams/, `${w}Walk`);
    }
    // A chip still pulses for its own control's chip rules: SOURCE's row open on PINK NOISE pulses the CLICK 60 chip.
    assert.deepEqual(now('reverb.range', { source: 'pink' }, 'src'), ['chip:src']);
    assert.deepEqual(now('reverb.range', { tempo: 90 }, 'src'), ['lane:src']);
    assert.deepEqual(now('reverb.damping', { rt60: 1.5, tempo: 90 }, 'src'), ['lane:src']);
  });
});

describe('5. the text is always true for what is on screen', () => {
  it('every step and card declares what its words need (an empty list = checked, needs nothing)', () => {
    for (const s of walk.steps) assert.ok(Array.isArray(s.requires), s.id);
    for (const c of walk.tour) assert.ok(Array.isArray(c.requires), c.id);
  });
  const kept = (s: Step) => (s.keep ?? []).map((k) => JSON.stringify(k.rule));
  const K = {
    preLow: JSON.stringify({ param: 'predly', max: 20 }),
    notDark: JSON.stringify({ param: 'damp', min: 5500 }),
    mix35: JSON.stringify({ param: 'mix', eq: 0.35 }),
    dry: JSON.stringify({ param: 'mix', lt: 1 }),
    click: JSON.stringify({ state: 'source', eq: 'click' }),
    tempo60: JSON.stringify({ param: 'tempo', eq: 60 }),
  };
  it('RATCHET: only step 1, whose DO says to press play, needs it; no step asks for it with a "First, …" line', () => {
    const hasPlaying = (s: Step) => E.ruleLeaves(F.stepRule(s) as Rule).some((r: Rule) => 'state' in r && r.state === 'playing');
    for (const s of walk.steps) assert.equal(hasPlaying(s), s.id === 'reverb.play', `${s.id}: play only where the DO asks for it`);
    for (const s of walk.steps) assert.ok(!(s.requires ?? []).some((r) => E.ruleParams(r.rule).includes('playing')), `${s.id}: no play requirement`);
    for (const s of walk.steps) assert.ok(!(s.keep ?? []).some((k) => /play button/.test(k.hint)), `${s.id}: no "First, tap the play button" line`);
  });
  it('each NOTICE holds only at the other controls’ values: kept (asked for only while off), in dock order, and part of the done rule', () => {
    // Step 1: the gray click on OUT needs MIX under 100% WET.
    assert.deepEqual(kept(step('reverb.play')), [K.dry]);
    // Steps 2 and 3: where the wash meets a line is read at NATURAL or BRIGHT, MIX 35%, one click a second;
    // step 3 names a ruler mark, so PRE-DLY 0 or 20 ms too (60 ms moves every crossing 60 ms later).
    assert.deepEqual(kept(step('reverb.range')), [K.notDark, K.mix35, K.click, K.tempo60]);
    assert.deepEqual(kept(step('reverb.clock')), [K.preLow, K.notDark, K.mix35, K.click, K.tempo60]);
    // Step 4: GAP is drawn for clicks.
    assert.deepEqual(kept(step('reverb.predelay')), [K.click]);
    // Step 5: DAMP is its task; it names ruler marks, so PRE-DLY 0 or 20 ms.
    assert.deepEqual(kept(step('reverb.damping')), [K.preLow, K.mix35, K.click, K.tempo60]);
    // Step 6: the gray click is drawn for clicks.
    assert.deepEqual(kept(step('reverb.mix')), [K.click]);
    for (const s of walk.steps) {
      const done = JSON.stringify(s.done);
      for (const k of kept(s)) assert.ok(done.includes(k), `${s.id}: ${k} is kept but not judged`);
    }
    assert.deepEqual(walk.steps.map((s) => s.requires), [[], [], [], [], [], []], 'every need is a keep or the step’s own DO');
  });
  it('RATCHET: every NOTICE and Tour line that describes a click on the display needs CLICK (a keep, a requirement or its own DO)', () => {
    const CLICK = JSON.stringify({ state: 'source', eq: 'click' });
    // SOURCE's card says what the control does; THE OTHER SOURCES says what the panel draws for them: true on every source.
    const ABOUT_THE_CONTROL = new Set(['tour.src', 'tour.others']);
    const bad: string[] = [];
    for (const c of walk.tour) {
      if (!RQ.DESCRIBES_MARKS.test(c.line) || ABOUT_THE_CONTROL.has(`tour.${c.id}`)) continue;
      if (!(c.requires ?? []).some((r) => JSON.stringify(r.rule) === CLICK)) bad.push(`tour.${c.id}`);
    }
    for (const s of walk.steps) if (RQ.DESCRIBES_MARKS.test(s.notice) && !JSON.stringify(F.stepRule(s)).includes(CLICK)) bad.push(s.id);
    assert.deepEqual(bad, []);
  });
  it('RATCHET: a step’s `requires` never names a value the NEXT step’s DO changes', () => {
    for (let i = 0; i + 1 < walk.steps.length; i++) {
      for (const r of walk.steps[i].requires ?? []) assert.equal(RQ.nextTaskBreaks(r, walk.steps[i + 1]), false, `${walk.steps[i].id} → ${walk.steps[i + 1].id}`);
    }
  });
  it('RATCHET (rule 31): no step asks for a pick that is already set when the step before it ends (a seq is a change: each of its values follows a different one)', () => {
    let s: State = { ...START, playing: true };
    const bad: string[] = [];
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
          if ('param' in first && E.leafHolds(first, s)) bad.push(`${id}: its first pick ${JSON.stringify(first)} is already set`);
        }
      };
      visit(done);
      const task = E.ruleLeaves(done).filter((r: Rule) => 'param' in r && !keep.has(JSON.stringify(r))) as (Rule & { param: string })[];
      for (const leaf of task) if (!inSeq.has(JSON.stringify(leaf)) && E.leafHolds(leaf, s)) bad.push(`${id}: asks for ${leaf.param} ${JSON.stringify(leaf)}, already set`);
      for (const leaf of task) {
        const l = leaf as unknown as Record<string, number>;
        s = { ...s, [leaf.param]: l.eq ?? l.near ?? l.show };
      }
    }
    // Step 2 leaves RT60 on 6.0 s; step 3 on 1.0 s; step 4 PRE-DLY 0 ms; step 5 RT60 1.5 s and DARK 2k; step 6 MIX 100% WET.
    assert.deepEqual(s, { ...START, playing: true, rt60: 1.5, predly: 0, damp: 2000, mix: 1 });
    assert.deepEqual(bad, []);
  });
  it('the Tour: the click cards need CLICK; THE SECONDS one click a second; THE THREE NUMBERS PRE-DLY 20 ms; the rest nothing', () => {
    assert.deepEqual(Object.keys(REVERB_NEEDS), ['click', 'tempo60', 'dry', 'pre20']);
    const N = REVERB_NEEDS;
    const need: Record<string, unknown[]> = {
      display: [N.click, N.dry], levels: [N.click], colors: [N.click], ruler: [N.click, N.tempo60], sweep: [N.click], gap: [N.click], enlarged: [N.click], counts: [N.click, N.pre20], first: [N.click],
      readouts: [], rt60: [N.click], predly: [N.click], damp: [N.click], mix: [N.click], src: [], others: [], play: [],
    };
    for (const c of walk.tour) assert.deepEqual(c.requires, need[c.id], c.id);
    for (const c of walk.tour) assert.equal(c.nextRequires, undefined, c.id);
    const v = (id: string) => ({ kind: 'tour', at: 2, card: tour(id), first: false }) as View;
    for (const c of walk.tour) assert.equal(RQ.viewRestore(v(c.id), START), null, `${c.id} at the opening values`);
    for (const source of ['pink', 'burst']) for (const id of ['display', 'levels', 'colors', 'ruler', 'sweep', 'gap', 'enlarged', 'counts', 'first', 'rt60', 'predly', 'damp', 'mix']) {
      const r = RQ.viewRestore(v(id), { ...START, source })!;
      assert.equal(r.lines[0], N.click.restore, `${id} on ${source}`);
      assert.deepEqual(r.tap.slice(0, 2), ['key:src', 'chip:src'], id);
    }
    assert.deepEqual(RQ.viewRestore(v('ruler'), { ...START, tempo: 90 })!.lines, [N.tempo60.restore]);
    assert.deepEqual(RQ.viewRestore(v('ruler'), { ...START, tempo: 90 })!.tap, ['key:src', 'lane:src']);
    assert.deepEqual(RQ.viewRestore(v('counts'), { ...START, predly: 60 })!.lines, [N.pre20.restore]);
    assert.deepEqual(RQ.viewRestore(v('display'), { ...START, mix: 1 })!.lines, [N.dry.restore]);
    assert.deepEqual(RQ.viewRestore(v('display'), { ...START, mix: 1 })!.tap, ['key:mix', 'chip:mix']);
    assert.equal(N.dry.restore, 'To see the gray click on OUT, tap MIX if its settings are closed, and pick 35% or 70%.');
    for (const id of ['readouts', 'src', 'others', 'play']) assert.equal(RQ.viewRestore(v(id), { ...START, source: 'pink', mix: 1, rt60: 6, predly: 0, tempo: 90 }), null, `${id} needs nothing`);
    assert.equal(N.click.restore, 'To see each click and its wash, tap SOURCE if its settings are closed, and pick CLICK 60.');
    assert.equal(N.tempo60.restore, 'To have one click a second, tap SOURCE if its settings are closed, then drag the slider to CLICK TEMPO 60 BPM (beats per minute).');
    assert.equal(N.pre20.restore, 'To see these numbers, tap PRE-DLY (PRE-DELAY) if its settings are closed, and pick 20 ms (milliseconds).');
  });
  it('the "First, …" lines: each kept value, in dock order; with all met, the DO alone; later steps say "Next, …" (owner 2026-12-04)', () => {
    for (const s of walk.steps) assert.deepEqual(RQ.stepDoNow(s, START).lead, [], `${s.id}: nothing to ask on the page as it opens`);
    assert.deepEqual(RQ.stepDoNow(step('reverb.play'), { ...START, mix: 1 }).lead, ['First, tap MIX if its settings are closed, and pick 35%.']);
    assert.deepEqual(RQ.stepDoNow(step('reverb.play'), { ...START, source: 'pink' }).lead, [], 'SOURCE is the task of step 1');
    const two = RQ.stepDoNow(step('reverb.range'), { ...START, damp: 2000, mix: 0.7, source: 'pink', tempo: 90 });
    assert.deepEqual(two.lead, [
      'First, tap DAMP if its settings are closed, and pick NATURAL 5.5k.',
      'Then tap MIX if its settings are closed, and pick 35%.',
      'Then tap SOURCE if its settings are closed, and pick CLICK 60.',
      'Then tap SOURCE if its settings are closed, then drag the slider to CLICK TEMPO 60 BPM (beats per minute).',
    ]);
    assert.equal(two.text, step('reverb.range').do);
    assert.deepEqual(RQ.leadForStep(two.lead, 2)[0], 'Next, tap DAMP if its settings are closed, and pick NATURAL 5.5k.');
    assert.deepEqual(RQ.stepDoNow(step('reverb.clock'), { ...START, rt60: 6, tempo: 90 }).lead, ['First, tap SOURCE if its settings are closed, then drag the slider to CLICK TEMPO 60 BPM (beats per minute).']);
    assert.deepEqual(RQ.stepDoNow(step('reverb.clock'), { ...START, rt60: 6, predly: 60 }).lead, ['First, tap PRE-DLY if its settings are closed, and pick 0 ms or 20 ms.']);
    assert.deepEqual(RQ.stepDoNow(step('reverb.damping'), { ...START, predly: 60 }).lead, ['First, tap PRE-DLY if its settings are closed, and pick 0 ms or 20 ms.']);
    assert.deepEqual(RQ.stepDoNow(step('reverb.predelay'), { ...START, source: 'burst' }).lead, ['First, tap SOURCE if its settings are closed, and pick CLICK 60.']);
    assert.deepEqual(RQ.stepDoNow(step('reverb.damping'), { ...START, mix: 1 }).lead, ['First, tap MIX if its settings are closed, and pick 35%.']);
    assert.deepEqual(RQ.stepDoNow(step('reverb.damping'), { ...START, damp: 12000 }).lead, [], 'DAMP is the task of step 5');
    assert.deepEqual(RQ.stepDoNow(step('reverb.mix'), { ...START, source: 'pink' }).lead, ['First, tap SOURCE if its settings are closed, and pick CLICK 60.']);
    assert.deepEqual(RQ.stepDoNow(step('reverb.mix'), { ...START, mix: 0.7 }).lead, [], 'MIX is the task of step 6');
    // Rule 31: never "set MIX to 35%" while it is 35%: step 1's DO does not name MIX.
    assert.doesNotMatch(step('reverb.play').do, /MIX|35%/);
    for (const s of walk.steps) for (const k of s.keep ?? []) assert.match(k.hint, /^First, /, `${s.id}: authored as "First, …" (the engine says "Next, …" after step 1)`);
    // Each "First, …" line is ONE instruction that says what to tap or drag.
    for (const s of walk.steps) for (const k of s.keep ?? []) {
      assert.equal(k.hint.split(/(?<=[.!?])\s+/).length, 1, `${s.id}: "${k.hint}" is not one instruction`);
      assert.match(k.hint, /\b(tap|drag|pick)\b/i, `${s.id}: "${k.hint}"`);
    }
  });
  it('RATCHET: a tap on a key whose settings are open closes them: every hint, restore and DO that taps a key says "if its settings are closed"', () => {
    const lines = [
      ...walk.steps.flatMap((s) => [{ id: `${s.id}.do`, text: s.do }, ...(s.keep ?? []).map((k, i) => ({ id: `${s.id}.keep${i}`, text: k.hint })), ...(s.requires ?? []).map((r, i) => ({ id: `${s.id}.restore${i}`, text: r.restore }))]),
      ...walk.tour.flatMap((c) => (c.requires ?? []).map((r) => ({ id: `tour.${c.id}.restore`, text: r.restore }))),
      ...Object.entries(REVERB_NEEDS).map(([k, n]) => ({ id: `needs.${k}`, text: n.restore })),
    ];
    let n = 0;
    for (const l of lines) {
      for (const m of l.text.matchAll(/\b[Tt]ap (RT60|PRE-DLY|DAMP|MIX|SOURCE)\b[^.]*\.?/g)) {
        n++;
        assert.match(m[0], /^[Tt]ap [A-Z0-9-]+(?: \([A-Z -]+\))? if its settings are closed(\.$|, (and|then) )/, `${l.id}: "${m[0]}"`);
      }
    }
    assert.ok(n >= 25, `${n} key taps read`);
  });
  it('RATCHET: every step counts only with its requirements met (flow.ts stepRule)', () => {
    for (const s of walk.steps) {
      const rule = JSON.stringify(F.stepRule(s));
      for (const r of s.requires ?? []) assert.ok(rule.includes(JSON.stringify(r.rule)), `${s.id}: ${JSON.stringify(r.rule)}`);
    }
  });
  it('every restore control is a real anchor', () => {
    const ok = tapAnchors();
    for (const r of [...walk.steps.flatMap((s) => s.requires ?? []), ...walk.tour.flatMap((c) => [...(c.requires ?? []), ...(c.nextRequires ?? [])]), ...Object.values(REVERB_NEEDS)]) for (const a of r.tap ?? []) assert.ok(ok.has(a), a);
  });
});

// Every claim, at every setting the rules still allow (owner 2026-12-04: "the text is always true for what is on screen").
describe('5b. every claim, swept over every setting its rules still allow', () => {
  it('step 1 (CLICK 60, ▶, MIX under 100% WET): the gray click first; after the GAP the wash jumps up between the 0 dB and −30 dB lines, then falls in a straight line', () => {
    const states = allowed(stepRules(step('reverb.play')));
    // Free: RT60, PRE-DLY, DAMP, MIX 35% or 70%, the tempo.
    assert.equal(states.length, RT_GRID.length * 3 * 3 * 2 * TEMPOS.length);
    const bad: string[] = [];
    let leastJump = Infinity;
    for (const st of states) {
      const s = asSet(st);
      const dry = dryOf(s.mix);
      if (dry == null || dry <= -RANGE_DB) bad.push(`${desc(s)}: no gray click`);
      // The wash starts PRE-DLY + 31 ms after the click: silent before, up at once after.
      // "jumps up": at least 6 dB (a fifteenth of OUT's height) over the earlier clicks' wash still drawn.
      const jump = peakOf(s) - smooth(onset(s) - 0.5, s);
      leastJump = Math.min(leastJump, jump);
      if (!(jump >= 6)) bad.push(`${desc(s)}: jumps only ${jump.toFixed(1)} dB at the GAP`);
      const pk = peakOf(s);
      if (!(pk < 0 && pk > -30)) bad.push(`${desc(s)}: the wash jumps up to ${pk.toFixed(1)} dB`);
      // A straight line in dB: from the end of the first reflections to the next click's wash (or the floor).
      const t1 = onset(s) + 40;
      let t3 = periodOf(s) + onset(s) - 2;
      while (t3 > t1 + 20 && smooth(t3, s) <= -RANGE_DB + 1) t3 -= 5;
      if (t3 - t1 >= 40) {
        const mid = smooth((t1 + t3) / 2, s) - (smooth(t1, s) + smooth(t3, s)) / 2;
        if (Math.abs(mid) > SHIMMER) bad.push(`${desc(s)}: bends by ${mid.toFixed(2)} dB`);
      }
    }
    assert.deepEqual(bad.slice(0, 10), [], `${bad.length} settings`);
    // Rule 74 (owner 2026-12-06): "the reverb starts, then fades" is the jump and the fall checked above, heard.
    assert.match(step('reverb.play').notice, /^On OUT, the gray click comes first\. After the GAP, the wash jumps up between the 0 dB and −30 dB lines, then falls in a straight line, turning from green toward blue: the reverb starts, then fades\.$/);
  });
  it('step 1: "turning from green toward blue": green where the wash starts, and bluer (at least 6 dB lower) by the time the next click’s wash starts, at every allowed setting; blue at the opening settings', () => {
    const bad: string[] = [];
    for (const st of allowed(stepRules(step('reverb.play')))) {
      const s = asSet(st);
      if (colorName(peakOf(s)) !== 'green') bad.push(`${desc(s)}: starts ${colorName(peakOf(s))}`);
      const end = drawn(periodOf(s) + onset(s) - 1, s);
      // Lower is bluer: the gradient runs green → blue as the level falls (posOf grows).
      if (!(end <= peakOf(s) - 6 && posOf(end) > posOf(peakOf(s)))) bad.push(`${desc(s)}: only ${(peakOf(s) - end).toFixed(1)} dB lower when the next wash starts`);
    }
    assert.deepEqual(bad.slice(0, 8), [], `${bad.length} settings, e.g. above`);
    // At the opening settings (RT60 1.5 s, PRE-DLY 20 ms, NATURAL 5.5k, MIX 35%, CLICK 60) it reaches blue.
    const open = asSet(START);
    assert.equal(colorName(drawn(periodOf(open) + onset(open) - 1, open)), 'blue');
  });
  it('step 2 (RT60 0.40 s, then 6.0 s; NATURAL or BRIGHT, MIX 35%, CLICK 60): at 0.40 s the wash reaches the bottom near the 0.5 s mark (±50 ms); at 6.0 s it is still above the −60 dB line at the 1 s mark, where the next click comes', () => {
    const states = allowed(stepRules(step('reverb.range')));
    // Free: PRE-DLY, NATURAL or BRIGHT, and RT60 (the seq: its leaves below).
    assert.equal(states.length, RT_GRID.length * 3 * 2);
    const bad: string[] = [];
    for (const st of states.filter((x) => x.rt60 === 0.4 || x.rt60 === 0.41)) {
      const s = asSet(st);
      const t = crossing(-RANGE_DB, s);
      if (!nearMark(t, 500)) bad.push(`${desc(s)}: the bottom at ${t} ms`);
    }
    for (const st of states.filter((x) => (x.rt60 as number) >= 5.8)) {
      const s = asSet(st);
      const lvl = drawn(periodOf(s) - 1, s);
      if (!(lvl > -60)) bad.push(`${desc(s)}: ${lvl.toFixed(1)} dB at the next click`);
      // "each new wash starts on top of the last one": the old wash is still drawn under the new one.
      if (!(drawn(periodOf(s) + onset(s) - 1, s) > -RANGE_DB + 10)) bad.push(`${desc(s)}: the old wash is gone`);
    }
    assert.deepEqual(bad, []);
    // Rules 73 + 74 (owner 2026-12-06): RT60 named on both values; "the reverb is gone" is the floor reached above,
    // "the reverbs pile up" is the old wash still drawn under the new one (checked above).
    assert.match(step('reverb.range').notice, /^At RT60 0\.40 s, the wash reaches the bottom of OUT near the 0\.5 s mark: the reverb is gone\. At RT60 6\.0 s, the wash is still above the −60 dB line when the next click comes: the reverbs pile up\.$/);
    // "when the next click comes": one click a second puts the next click on the 1 s mark.
    assert.equal(CT.clickPeriodMs(60), 1000);
    // The 0.5 s mark is drawn at one click a second (section 11 pins the ruler).
    assert.equal(CT.rulerStepMs(500, CT.clickWindowScale(60, 60)), 500);
  });
  it('step 3 (RT60 1.0 s, ±4 %; PRE-DLY 0 or 20 ms, NATURAL or BRIGHT, MIX 35%, CLICK 60): the −30 dB line soon after the wash starts (under one 100 ms tick); the −60 dB line about half a second later (±50 ms), one tick past the 0.5 s mark (0.6 s ± 50 ms)', () => {
    const states = allowed(stepRules(step('reverb.clock')));
    assert.deepEqual([...new Set(states.map((s) => s.rt60))], [0.96, 0.97, 0.98, 0.99, 1]);
    assert.equal(states.length, 5 * 2 * 2, 'free: PRE-DLY 0 or 20 ms, NATURAL or BRIGHT');
    assert.deepEqual([...new Set(states.map((s) => s.predly))], [0, 20]);
    const bad: string[] = [];
    for (const st of states) {
      const s = asSet(st);
      const a = crossing(-30, s)!;
      const b = crossing(-60, s)!;
      if (!(a - onset(s) < 100)) bad.push(`${desc(s)}: −30 dB ${(a - onset(s)).toFixed(0)} ms after the wash starts`);
      if (!(Math.abs(b - a - 500) <= 50)) bad.push(`${desc(s)}: −30 → −60 dB in ${(b - a).toFixed(0)} ms`);
      if (!nearMark(b, 600)) bad.push(`${desc(s)}: −60 dB at ${b} ms`);
    }
    assert.deepEqual(bad, []);
    // Rule 74 (owner 2026-12-06): the arithmetic now says it is the reverb that fades.
    assert.match(step('reverb.clock').notice, /^The wash meets the −30 dB line soon after it starts\. It meets the −60 dB line about half a second later, one tick past the 0\.5 s mark: the reverb fades 30 dB in half a second, so 60 dB in 1\.0 s\.$/);
    assert.equal((30 / 0.5) * 1.0, 60);
  });
  it('step 4 (CLICK): GAP reads 91 ms at 60 ms and 31 ms at 0 ms; the wash in THE GAP, ENLARGED starts 60 ms sooner', () => {
    for (const st of allowed(stepRules(step('reverb.predelay'))).filter((x) => x.tempo === 60 && x.damp === 5500 && x.mix === 0.35)) {
      const s = asSet(st);
      assert.equal(`${Math.round(s.predly) + FIRST_MS} ms`, { 0: '31 ms', 20: '51 ms', 60: '91 ms' }[s.predly]);
      // The wash starts at the GAP's end, at every setting: silent just before, drawn just after.
      assert.ok(colAt(onset(s) - 0.5, s)[1] < colAt(onset(s) + 0.5, s)[1] - 10, desc(s));
    }
    assert.match(FLOW, /\{ k: 'GAP', v: `\$\{Math\.round\(preDelayMs\) \+ REV_FIRST_MS\} ms`, color: colors\.textPrimary \},/);
    // Rules 73 + 74 (owner 2026-12-06): PRE-DLY named on both values; "starts 31 ms after the click" is the onset checked above.
    assert.match(step('reverb.predelay').notice, /^At PRE-DLY 60 ms, GAP reads 91 ms: the 60 ms you set plus 31 ms for the first reflection \(REFLECTION\)\. At PRE-DLY 0 ms, GAP reads 31 ms: the wash \(the reverb you hear\) starts 31 ms after the click\.$/);
    // The enlarged view holds both: 91 ms is inside its 200 ms.
    assert.ok(60 + FIRST_MS < GAP_WIN_MS);
  });
  it('step 5 (RT60 about 1.5 s; PRE-DLY 0 or 20 ms, MIX 35%, CLICK 60): BRIGHT 12k meets the −60 dB line a tick or two before the 1 s mark (0.75 … 0.95 s); DARK 2k sooner, one tick past the 0.5 s mark (0.6 s ± 50 ms); the RT60 slider reads about 1.5 s', () => {
    const states = allowed(stepRules(step('reverb.damping')));
    assert.deepEqual([...new Set(states.map((s) => s.rt60))], [1.4, 1.5, 1.6]);
    assert.deepEqual([...new Set(states.map((s) => s.predly))], [0, 20]);
    const bad: string[] = [];
    const bright: number[] = [];
    for (const st of states.filter((x) => x.damp === 12000 || x.damp === 2000)) {
      const s = asSet(st);
      const t = crossing(-60, s)!;
      // "a tick or two before the 1 s mark": 0.75 … 0.95 s (the ticks stand at 0.8 and 0.9 s).
      if (s.damp === 12000) bright.push(t);
      if (s.damp === 12000 && !(t >= 750 && t <= 950)) bad.push(`${desc(s)}: BRIGHT at ${t} ms`);
      if (s.damp === 2000 && !nearMark(t, 600)) bad.push(`${desc(s)}: DARK at ${t} ms`);
      if (s.damp === 2000 && !(t < crossing(-60, { ...s, damp: 12000 })!)) bad.push(`${desc(s)}: DARK is not sooner`);
      if (!['1.4', '1.5', '1.6'].includes(fmt2sig(s.rt60))) bad.push(`${desc(s)}: RT60 reads ${fmt2sig(s.rt60)}`);
    }
    assert.deepEqual(bad, []);
    assert.equal(bright.length, 3 * 2);
    // The drawn edge at PRE-DLY 0 / 20 ms: RT60 1.4 s 0.82 / 0.84 s, 1.5 s 0.88 / 0.90 s, 1.6 s 0.93 / 0.95 s
    // (the smooth line, section 10: about 0.02 s later). The words were "just before the 1 s mark"; RT60 1.4 s gives 0.82 s, so they are "a tick or two before" (2026-12-04).
    assert.ok(Math.min(...bright) >= 750 && Math.max(...bright) <= 950, `BRIGHT ${Math.min(...bright)} … ${Math.max(...bright)} ms`);
    // Rules 73 + 74 (owner 2026-12-06): DAMP named on both values; "the reverb dies sooner" is DARK's earlier
    // crossing checked above. "A tick or two before" stays: RT60 1.4 s crosses at 0.82 s, so "just before" is untrue.
    assert.match(step('reverb.damping').notice, /^At DAMP BRIGHT 12k, the wash meets the −60 dB line a tick or two before the 1 s mark\. At DAMP DARK 2k, it meets that line a tick past the 0\.5 s mark: the reverb dies sooner\. RT60 is still about 1\.5 s\.$/);
  });
  it('step 6 (CLICK): at 70% the wash stands taller than at 35% and the gray click is shorter; at 100% WET the gray click is gone from OUT, at every RT60, PRE-DLY, DAMP and tempo', () => {
    assert.equal(dryOf(1), null);
    assert.ok(dryOf(0.35)! > dryOf(0.7)! && dryOf(0.7)! > -RANGE_DB, `gray click ${dryOf(0.35)} → ${dryOf(0.7)} dB`);
    for (const st of allowed(stepRules(step('reverb.mix'))).filter((x) => x.mix === 0.7)) {
      const s = asSet(st);
      assert.ok(peakOf(s) > peakOf({ ...s, mix: 0.35 }) + 5, desc(s));
      assert.ok(peakOf({ ...s, mix: 1 }) > peakOf(s), desc(s));
    }
    // Rules 73 + 74 (owner 2026-12-06): MIX named on every value; louder / quieter / only the reverb are the levels checked above.
    assert.match(step('reverb.mix').notice, /^At MIX 70%, the wash stands taller than at MIX 35% and the gray click is shorter: the reverb is louder, the click quieter\. At MIX 100% WET, the gray click is gone from OUT: only the reverb is heard\.$/);
    // "taller than at 35%": the walk's step 5 leaves MIX on 35%.
    assert.ok(step('reverb.damping').keep!.some((k) => JSON.stringify(k.rule) === JSON.stringify({ param: 'mix', eq: 0.35 })));
  });
  it('THE DISPLAY card (CLICK): "after each gray click on OUT comes its wash" at every setting it allows', () => {
    const bad: string[] = [];
    for (const st of allowed(cardRules('display')).filter((x) => x.rt60 === 1.5 && x.predly === 20 && x.damp === 5500 && x.tempo === 60)) {
      if (dryOf(st.mix as number) == null) bad.push(`MIX ${st.mix}: no gray click on OUT`);
    }
    assert.deepEqual(bad, []);
  });
  it('THE LEVEL LINES card: 0 dB is the level of the click going in (IN is drawn at MIX 0), the lines are 0, −30 and −60 dB, and higher on OUT is louder', () => {
    assert.match(FLOW, /const v = revCol\(now - \(xm - stageX\) \* msPerPx, colMs, sk, P, 0, 60, 0\);/);
    assert.equal(M.revCol(50000, 1, 0, 1000, 0, 60, 0)[0], 0);
    assert.match(FLOW, /const hgt = Math\.max\(0, Math\.min\(1, \(v\[0\] \+ REV_RANGE_DB\) \/ REV_RANGE_DB\)\) \* \(base - top\);/);
    assert.match(REV_ALL, /const hgt = Math\.max\(0, Math\.min\(1, \(db \+ REV_RANGE_DB\) \/ REV_RANGE_DB\)\) \* \(base - top\);/);
  });
  it('THE COLORS card (no needs): the wash is green where it is loudest at every source, MIX, RT60, PRE-DLY, DAMP and tempo; blue as it gets quieter', () => {
    const bad: string[] = [];
    const seen = new Set<string>();
    for (const st of allowed(cardRules('colors'))) {
      const s = asSet(st);
      // The drawing of a sound event or noise does not depend on the click's tempo.
      const k = `${s.source} ${s.rt60} ${s.predly} ${s.damp} ${s.mix} ${s.source === 'click' ? s.tempo : ''}`;
      if (seen.has(k)) continue;
      seen.add(k);
      const pk = peakOf(s);
      if (colorName(pk) !== 'green') bad.push(`${desc(s)}: loudest ${pk.toFixed(1)} dB is ${colorName(pk)}`);
    }
    assert.deepEqual(bad.slice(0, 8), [], `${bad.length} settings, e.g. above`);
    // Quieter: from −40 dB under the click (−60 dBFS) down, the wash is the blue of the quiet end.
    for (const l of [-40, -60, -90]) assert.equal(colorName(l), 'blue', `${l} dB`);
    assert.equal(LOUDNESS_STOPS[LOUDNESS_STOPS.length - 1].color, MIDLINE_BLUE);
  });
  it('THE SECONDS card (CLICK 60): a tick every 100 ms, marks at 0.5 s and 1 s; OUT is drawn again at each click', () => {
    const labelMs = Math.max(500, CT.rulerStepMs(500, CT.clickWindowScale(60, 60)));
    const marks: string[] = [];
    for (let ms = 100; ms < WIN_MS; ms += 100) if (Math.abs(ms / labelMs - Math.round(ms / labelMs)) < 1e-6) marks.push(CT.fmtSeconds(ms));
    assert.deepEqual(marks, ['0.5 s', '1 s']);
    assert.equal(M.revSweepMs(0, CT.clickPeriodMs(60)), 1000, 'the sweep starts again at every click');
    for (const bpm of [30, 90, 120]) assert.equal(M.revSweepMs(0, CT.clickPeriodMs(bpm)), CT.clickPeriodMs(bpm));
  });
  it('THE THREE NUMBERS card (PRE-DLY 20 ms): GAP is 20 + 31 = 51 ms; the amber bar is PRE-DLY, the gray bar the 31 ms REFLECTION', () => {
    assert.equal(20 + FIRST_MS, 51);
    assert.match(FLOW, /\{ k: 'PRE-DLY', v: `\$\{Math\.round\(preDelayMs\)\} ms`, color: AMBER \},\s*\{ k: 'REFLECTION', v: `\$\{REV_FIRST_MS\} ms`, color: DIM \},/);
    assert.match(FLOW, /<Path path=\{gFirstBar\} color=\{DIM\} style="stroke" strokeWidth=\{3\} \/>\s*<Path path=\{gPreBar\} color=\{AMBER\} style="stroke" strokeWidth=\{3\} \/>/);
    // The 31 ms is the engine's shortest line (Effects.hpp kBase[0] = 1499 samples at 48 kHz).
    assert.match(code('modules/ape-dsp/ios/core/Effects.hpp'), /static constexpr double kBase\[4\] = \{1499\.0, 1889\.0, 2381\.0, 2833\.0\};/);
    assert.equal(Math.round(1499 / 48), FIRST_MS);
  });
  it('THE RT60 card: 0.40 to 6.0 s; a shorter time makes the wash fall more steeply, at every DAMP', () => {
    assert.deepEqual([fmt2sig(RT_GRID[0]), fmt2sig(RT_GRID[RT_GRID.length - 1])], ['0.40', '6.0']);
    for (const d of [2000, 5500, 12000]) for (let i = 1; i < RT_GRID.length; i++) assert.ok(dec(RT_GRID[i - 1], d) > dec(RT_GRID[i], d));
  });
  it('THE DAMP card: DARK makes the wash fall fastest, BRIGHT slowest, at every RT60', () => {
    for (const rt of RT_GRID) assert.ok(dec(rt, 2000) > dec(rt, 5500) && dec(rt, 5500) > dec(rt, 12000), `${rt}`);
  });
  it('THE MIX card (CLICK): with more MIX the wash is taller and the gray click shorter (none at 100% WET), at every setting it allows', () => {
    const d = [0.35, 0.7, 1].map(dryOf);
    assert.ok(d[0]! > d[1]! && d[2] === null);
    for (const st of allowed(cardRules('mix')).filter((x) => x.mix === 0.35 && (x.tempo === 30 || x.tempo === 60 || x.tempo === 120))) {
      const s = asSet(st);
      const p = [0.35, 0.7, 1].map((mix) => peakOf({ ...s, mix }));
      assert.ok(p[0] < p[1] && p[1] < p[2], `${desc(s)}: ${p.map((x) => x.toFixed(1))}`);
    }
  });
  it('THE PRE-DLY card: 0, 20 and 60 ms give three different amber bars and GAP numbers', () => {
    assert.deepEqual([0, 20, 60].map((p) => p + FIRST_MS), [31, 51, 91]);
    assert.match(FLOW, /p\.lineTo\(gx0 \+ preG\.value \/ gMsPerPx, gBarY\);/);
  });
  // revColFine (2026-12-04): THE GAP, ENLARGED draws a click's four first arrivals one by one.
  const COL = 0.25;
  const fineAt = (t: number, s: Set1, sk = skOf(s)) => M.revColFine(50 * periodOf(s) + s.predly + t, COL, sk, periodOf(s), s.predly, dec(s.rt60, s.damp), s.mix);
  const coarseAt = (t: number, s: Set1, sk = skOf(s)) => M.revCol(50 * periodOf(s) + s.predly + t, COL, sk, periodOf(s), s.predly, dec(s.rt60, s.damp), s.mix);
  /** A sample of every click setting: RT60 at its ends and on the way, every chip, the tempo's ends and 60. */
  const FINE_GRID: Set1[] = [];
  for (const rt60 of [0.4, 1, 1.5, 3, 6]) for (const predly of [0, 20, 60]) for (const damp of [2000, 5500, 12000]) for (const mix of [0.35, 0.7, 1]) for (const tempo of [30, 60, 120]) FINE_GRID.push({ rt60, predly, damp, mix, tempo });
  it('revColFine: the four arrival times are the engine’s four lines (Effects.hpp kBase, samples at 48 kHz), each a copy of the 5 ms click', () => {
    assert.match(ANIM, /const REV_TAPS_MS = \[31\.2, 39\.4, 49\.6, 59\.0\];/);
    assert.match(ANIM, /const REV_PING_MS = 5;/);
    const kBase = code('modules/ape-dsp/ios/core/Effects.hpp').match(/static constexpr double kBase\[4\] = \{([^}]+)\};/)![1].split(',').map(Number);
    assert.deepEqual(kBase.map((n) => Math.round((n / 48) * 10) / 10), TAPS_MS);
    // The first arrival is where the GAP ends (31 ms after PRE-DLY): within a quarter of a millisecond.
    assert.ok(Math.abs(TAPS_MS[0] - FIRST_MS) < 0.25);
    // Only THE GAP, ENLARGED passes `fine`: its five paths, never the sweep's.
    assert.equal((FLOW.match(/gx0, gx1, gMsPerPx, gTop, gBase, 1\)/g) ?? []).length, 5);
    assert.equal((FLOW.match(/outX0, outX1, msPerPx, top, base\)/g) ?? []).length, 5);
    assert.match(REV_ALL, /const v = fine \? revColFine\(T, colMs, sk, P, pre, dec, mix\) : revCol\(T, colMs, sk, P, pre, dec, mix\);/);
  });
  it('revColFine is revCol outside 31 … 72 ms after PRE-DLY (the dense wash from 72 ms), and for the SOUND EVENT and PINK NOISE everywhere', () => {
    assert.match(ANIM, /const REV_AFTER_MS = 8;/);
    assert.match(REV_ALL, /if \(tau < 31 \|\| tau >= REV_TAPS_MS\[3\] \+ REV_PING_MS \+ REV_AFTER_MS\) return v;/);
    assert.equal(TAPS_MS[3] + PING_MS + AFTER_MS, 72);
    const bad: string[] = [];
    for (const s of FINE_GRID) {
      for (const t of [-20, 0, 10, 30.5, 72.2, 80, 120, 199]) if (JSON.stringify(fineAt(t, s)) !== JSON.stringify(coarseAt(t, s))) bad.push(`${desc(s)} at ${t} ms`);
      for (const sk of [1, 2]) for (let t = 0; t < 200; t += 3.7) if (JSON.stringify(fineAt(t, s, sk)) !== JSON.stringify(coarseAt(t, s, sk))) bad.push(`${desc(s)} sk ${sk} at ${t} ms`);
    }
    assert.deepEqual(bad.slice(0, 5), [], `${bad.length} columns`);
  });
  it('revColFine, inside each 5 ms arrival: revCol’s first-arrival level (its 31 ms hold, read 45 ms in), within the 1.6 dB shimmer; the gray click is revCol’s', () => {
    const bad: string[] = [];
    for (const s of FINE_GRID) {
      const hold = smooth(s.predly + 45, s);
      for (const tap of TAPS_MS) for (let t = tap + 0.25; t < tap + PING_MS - 0.25; t += 0.5) {
        const v = fineAt(t, s);
        if (!(v[1] <= hold + 1e-9 && v[1] >= hold - SHIMMER - 1e-9)) bad.push(`${desc(s)} at ${t} ms: ${v[1].toFixed(2)} vs ${hold.toFixed(2)}`);
        if (v[0] !== coarseAt(t, s)[0]) bad.push(`${desc(s)} at ${t} ms: the dry part differs`);
      }
    }
    assert.deepEqual(bad.slice(0, 5), [], `${bad.length} columns`);
  });
  it('revColFine, between two arrivals: only the earlier clicks’ wash (revCol 30 ms in, faded since), far lower than the arrivals (at least 6 dB, a fifteenth of the panel, at every click setting)', () => {
    const bad: string[] = [];
    let least = Infinity;
    for (const s of FINE_GRID) {
      let ping = Infinity;
      for (const tap of TAPS_MS) for (let t = tap + 0.5; t < tap + PING_MS - 0.5; t += 0.25) ping = Math.min(ping, fineAt(t, s)[1]);
      // The three spaces between, and the one after the fourth (64 … 72 ms) that sets it apart.
      for (const [a, b] of [[TAPS_MS[0] + PING_MS + COL, TAPS_MS[1] - COL], [TAPS_MS[1] + PING_MS + COL, TAPS_MS[2] - COL], [TAPS_MS[2] + PING_MS + COL, TAPS_MS[3] - COL], [TAPS_MS[3] + PING_MS + COL, TAPS_MS[3] + PING_MS + AFTER_MS - COL]]) {
        for (let t = a; t < b; t += 0.25) {
          const v = fineAt(t, s)[1];
          const want = coarseAt(30, s)[1] - (dec(s.rt60, s.damp) * (t - 30)) / 1000;
          if (Math.abs(v - want) > 1e-9) bad.push(`${desc(s)} at ${t} ms: ${v} ≠ ${want}`);
          least = Math.min(least, ping - v);
        }
      }
    }
    assert.deepEqual(bad.slice(0, 5), [], `${bad.length} columns`);
    assert.ok(least >= 6, `the least step from an arrival down to a space between: ${least.toFixed(1)} dB`);
  });
  it('THE FIRST REFLECTIONS card (CLICK): four separate blocks in THE GAP, ENLARGED, then one sound (no space) to the end of its 200 ms', () => {
    const bad: string[] = [];
    for (const s of FINE_GRID) {
      const hold = smooth(s.predly + 45, s);
      // Runs of columns within 6 dB of the arrivals, from the GAP's end to the dense wash (72 ms).
      let runs = 0;
      let inRun = false;
      for (let t = FIRST_MS; t < TAPS_MS[3] + PING_MS + AFTER_MS - COL; t += COL) {
        const on = fineAt(t, s)[1] > hold - 6;
        if (on && !inRun) runs++;
        inRun = on;
      }
      if (runs !== 4) bad.push(`${desc(s)}: ${runs} blocks`);
      // After them, one sound: no space in the wash to the end of the panel (or to the floor).
      for (let t = TAPS_MS[3] + PING_MS + AFTER_MS + 1; t < GAP_WIN_MS - s.predly; t += 1) {
        const v = fineAt(t, s)[1];
        if (v <= -RANGE_DB) break;
        if (v < fineAt(t - 1, s)[1] - 6) bad.push(`${desc(s)}: a space at ${t} ms`);
      }
    }
    assert.deepEqual(bad.slice(0, 5), [], `${bad.length} settings`);
  });
  it('THE GAP, ENLARGED card: the new wash jumps up where the white bracket ends (PRE-DLY + 31 ms), at every click setting', () => {
    const bad: string[] = [];
    for (const s of FINE_GRID) {
      const at = fineAt(TAPS_MS[0] + 1, s)[1];
      const just = fineAt(FIRST_MS - 0.5, s)[1];
      if (!(at > just + 6)) bad.push(`${desc(s)}: ${just.toFixed(1)} → ${at.toFixed(1)} dB`);
    }
    assert.deepEqual(bad.slice(0, 5), [], `${bad.length} settings`);
  });
});

describe('6. the whole walk, done as a student does it, from the start settings', () => {
  const items = F.walkItems(walk);
  const first = items.findIndex((it: { kind: string }) => it.kind === 'step');
  const at = (id: string) => items.findIndex((it: { kind: string; step?: { id: string } }) => it.kind === 'step' && it.step?.id === id);
  type V = { kind: string; n?: number; card?: { id: string } };
  const runner = (id: string | null, s0: State) => {
    let s: State = { ...s0 };
    const r = F.createWalkRunner(walk, s, id ? at(id) : first);
    const go = (o: State) => {
      s = { ...s, ...o };
      r.setState(s);
    };
    return { r, go, n: () => (r.view() as V).n, kind: () => (r.view() as V).kind, state: () => s };
  };
  it('the opening card, then the 16 Tour cards in order', () => {
    const r = F.createWalkRunner(walk, { ...START }, 0);
    assert.equal((r.view() as V).kind, 'intro');
    r.next();
    const seen: string[] = [];
    while ((r.view() as V).kind === 'tour') {
      seen.push((r.view() as V).card!.id);
      r.next();
    }
    assert.deepEqual(seen, TOUR_IDS);
    assert.deepEqual([(r.view() as V).kind, (r.view() as V).n], ['do', 1]);
  });
  it('WAY 1: each step completes from where the one before leaves it, in order, then Free play', () => {
    const { go, n, kind } = runner(null, START);
    assert.equal(n(), 1);
    go({ playing: true });
    assert.equal(n(), 2);
    // 2 · up first does not count; down, then up
    go({ rt60: 6 });
    assert.equal(n(), 2, 'the top before the bottom does not count');
    go({ rt60: 0.4 });
    assert.equal(n(), 2);
    go({ rt60: 6 });
    assert.equal(n(), 3);
    // 3 · 1.0 s (the − / + step 0.96 counts too)
    go({ rt60: 2 });
    assert.equal(n(), 3);
    go({ rt60: 1 });
    assert.equal(n(), 4);
    // 4 · PRE-DLY 60 ms, then 0 ms
    go({ predly: 0 });
    assert.equal(n(), 4, '0 ms before 60 ms does not count');
    go({ predly: 60 });
    go({ predly: 0 });
    assert.equal(n(), 5);
    // 5 · about 1.5 s, BRIGHT, then DARK
    go({ damp: 2000 });
    assert.equal(n(), 5, 'DARK at 1.0 s does not count');
    go({ damp: 12000 });
    go({ rt60: 1.5 });
    go({ damp: 2000 });
    assert.equal(n(), 6);
    // 6 · 70%, then 100% WET
    go({ mix: 1 });
    assert.equal(n(), 6, '100% WET before 70% does not count');
    go({ mix: 0.7 });
    go({ mix: 1 });
    assert.equal(kind(), 'free');
  });
  it('steps 2 to 6 complete with the sound STOPPED (rule 65: without the play button)', () => {
    const { go, n, kind } = runner('reverb.range', { ...START, playing: false });
    for (const o of [{ rt60: 0.4 }, { rt60: 6 }, { rt60: 1 }] as State[]) go(o);
    assert.equal(n(), 4);
    for (const o of [{ predly: 60 }, { predly: 0 }, { rt60: 1.5 }, { damp: 12000 }, { damp: 2000 }, { mix: 0.7 }, { mix: 1 }] as State[]) go(o);
    assert.equal(kind(), 'free');
  });
  it('WAY 2: controls left wrong. Each step asks for what its NOTICE needs first, and does not count until it holds', () => {
    // Step 2 entered on DARK 2k at 90 BPM: the NOTICE would not be true.
    const two = runner('reverb.range', { ...START, damp: 2000, tempo: 90 });
    two.go({ rt60: 0.4 });
    two.go({ rt60: 6 });
    assert.equal(two.n(), 2);
    assert.deepEqual(RQ.leadForStep(RQ.stepDoNow(step('reverb.range'), two.state()).lead, 2), [
      'Next, tap DAMP if its settings are closed, and pick NATURAL 5.5k.',
      'Then tap SOURCE if its settings are closed, then drag the slider to CLICK TEMPO 60 BPM (beats per minute).',
    ]);
    two.go({ damp: 5500, tempo: 60 });
    for (const o of [{ rt60: 0.4 }, { rt60: 6 }] as State[]) two.go(o);
    assert.equal(two.n(), 3);
    // Step 3 entered at MIX 70%: the lines are met later.
    const three = runner('reverb.clock', { ...START, rt60: 6, mix: 0.7 });
    three.go({ rt60: 1 });
    assert.equal(three.n(), 3);
    three.go({ mix: 0.35 });
    assert.equal(three.n(), 4);
    // Step 4 entered on SOUND EVENT 1 kHz: THE GAP, ENLARGED draws only words.
    const four = runner('reverb.predelay', { ...START, source: 'burst' });
    for (const o of [{ predly: 60 }, { predly: 0 }] as State[]) four.go(o);
    assert.equal(four.n(), 4);
    four.go({ source: 'click' });
    for (const o of [{ predly: 60 }, { predly: 0 }] as State[]) four.go(o);
    assert.equal(four.n(), 5);
    // Step 5 entered at 100% WET: the wash meets the lines later.
    const five = runner('reverb.damping', { ...START, rt60: 1, mix: 1 });
    for (const o of [{ rt60: 1.5 }, { damp: 2000 }] as State[]) five.go(o);
    assert.equal(five.n(), 5);
    five.go({ mix: 0.35 });
    for (const o of [{ damp: 12000 }, { damp: 2000 }] as State[]) five.go(o);
    assert.equal(five.n(), 6);
    // Step 6 entered on PINK NOISE: no gray click to lose.
    const six = runner('reverb.mix', { ...START, source: 'pink' });
    six.go({ mix: 1 });
    assert.equal(six.n(), 6);
    for (const o of [{ source: 'click' }, { mix: 0.7 }, { mix: 1 }] as State[]) six.go(o);
    assert.equal(six.kind(), 'free');
  });
  it('step 3 (RT60): the slider is judged when the finger lifts, then the 1 s beat', () => {
    let s: State = { ...START, rt60: 6, playing: true };
    const r = F.createWalkRunner(walk, s, at('reverb.clock'), { deferDone: true });
    const g = SG.createDoneGate(() => r);
    const feed = (o: State, dragging: boolean, t: number) => {
      s = { ...s, ...o };
      return g.change(s, dragging, t);
    };
    assert.equal(feed({ rt60: 1 }, true, 0), 'held', 'never mid-drag');
    assert.equal(feed({}, false, 10), 'done');
    assert.equal(g.tick(1009), false);
    assert.equal(g.tick(1010), true);
    assert.equal((r.view() as V).n, 4);
  });
  it('the web (play blocked): only step 1 has a blocked reason, so NEXT stands in there and nowhere else', () => {
    const blocked = { playing: 'The effect audio can’t play on the web.' };
    assert.deepEqual(walk.steps.filter((s) => RQ.stepBlockedReason(s, blocked)).map((s) => s.id), ['reverb.play']);
  });
  it('Show me: the steps the page’s setters can do whole (PRE-DLY, MIX); the RT60 steps keep the CLICK tempo, which has no setter, so the student does those', () => {
    const setters = Object.fromEntries([...PARAMS.map((p) => p.name), 'source', 'monoSource', 'srcHz'].map((n) => [n, { set: () => {} }]));
    assert.doesNotMatch(SCREEN, /out\.tempo = \{/);
    assert.deepEqual(walk.steps.filter((s) => s.done && E.ruleShowable(s.done, setters)).map((s) => s.id), ['reverb.predelay', 'reverb.mix']);
    assert.deepEqual(E.showMePlan(step('reverb.predelay').done as Rule, START), [{ param: 'predly', value: 60 }, { param: 'predly', value: 0 }]);
    assert.deepEqual(E.showMePlan(step('reverb.mix').done as Rule, { ...START, source: 'pink' }), [{ param: 'source', value: 'click' }, { param: 'mix', value: 0.7 }, { param: 'mix', value: 1 }]);
  });
  it('the guide ends by saying where to go next, by an on-screen name: the CHECK tab really has four questions', () => {
    assert.equal(walk.endNext, 'Next: the CHECK tab has four questions on what you learned.');
    const checks = code('src/features/lab/understandingChecks.ts');
    const rev = checks.slice(checks.indexOf('const REVERB: readonly Q[]'), checks.indexOf('const CHORUS: readonly Q[]'));
    assert.equal((rev.match(/^\s{4}id: '/gm) ?? []).length, 4);
    assert.match(checks, /^\s*reverb: REVERB,$/m);
    assert.equal(walk.freePlay, 'You’ve tried every control. Play freely.');
  });
});

describe('7. words: every instruction names what to tap, what opens, what to pick, exactly as drawn', () => {
  /** Every option label the Reverb page draws. */
  const LABELS = new Set<string>([...REVERB.matchAll(/\{ label: '([^']+)', value:/g)].map((m) => m[1]));
  for (const l of ['0 ms', '20 ms', '60 ms', 'CLICK 60', 'SOUND EVENT 1 kHz', 'PINK NOISE']) LABELS.add(l);
  /** Option-like words in an instruction. */
  const quoted = (t: string): string[] => [...t.matchAll(/\d+% WET|\d+%|\b\d+ ms\b|DARK 2k|NATURAL 5\.5k|BRIGHT 12k|CLICK \d+\b|PINK NOISE|SOUND EVENT 1 kHz/g)].map((m) => m[0]);
  /** The tour cards that open a row of settings, and the chips of that row each must name. */
  const TRAYS: Record<string, string[]> = {
    predly: ['0 ms', '20 ms', '60 ms'],
    damp: ['DARK 2k', 'NATURAL 5.5k', 'BRIGHT 12k'],
    mix: ['35%', '70%', '100% WET'],
    src: ['CLICK 60', 'SOUND EVENT 1 kHz', 'PINK NOISE'],
  };
  const texts = () => [
    ...walk.tour.filter((c) => c.tapTargets).map((c) => ({ id: `tour.${c.id}`, text: c.line })),
    ...walk.tour.flatMap((c) => (c.requires ?? []).map((r) => ({ id: `tour.${c.id}.restore`, text: r.restore }))),
    ...walk.steps.map((s) => ({ id: s.id, text: [...(s.keep ?? []).map((k) => k.hint), s.do].join(' ') })),
    ...walk.steps.flatMap((s) => (s.requires ?? []).map((r) => ({ id: `${s.id}.restore`, text: r.restore }))),
    ...Object.entries(REVERB_NEEDS).map(([k, n]) => ({ id: `needs.${k}`, text: n.restore })),
  ];
  it('RATCHET: a tour card that opens a row says so, and says what to pick, every chip of the key, named exactly as drawn', () => {
    const bad: string[] = [];
    for (const [id, chips] of Object.entries(TRAYS)) {
      const line = tour(id).line;
      if (!/\bA row of settings opens\./.test(line)) bad.push(`tour.${id}: does not say "A row of settings opens."`);
      if (!/\bPick\b/.test(line)) bad.push(`tour.${id}: does not say "Pick …"`);
      for (const chip of chips) if (!new RegExp(`(^|[\\s(,:])${escRe(chip)}(?=[\\s,.):]|$)`).test(line)) bad.push(`tour.${id}: never names ${chip}`);
      for (const chip of chips) assert.ok(LABELS.has(chip), `${chip} is drawn on the page`);
    }
    assert.deepEqual(bad, []);
    assert.match(tour('predly').line, /^Tap PRE-DLY\. A row of settings opens\. Pick 0 ms, 20 ms or 60 ms\./);
    assert.match(tour('damp').line, /^Tap DAMP \(DAMPING\)\. A row of settings opens\. Pick DARK 2k, NATURAL 5\.5k or BRIGHT 12k \(k = 1,000 hertz\)\./);
    assert.match(tour('mix').line, /^Tap MIX\. A row of settings opens\. Pick 35%, 70% or 100% WET \(reverb only\)\./);
    assert.match(tour('src').line, /^Tap SOURCE\. A row of settings opens\. Pick the sound going in: CLICK 60, SOUND EVENT 1 kHz \(1,000 hertz\) or PINK NOISE \(a steady hiss\)\./);
  });
  it('RATCHET: every option label quoted is drawn on the page, character for character', () => {
    for (const t of texts()) for (const q of quoted(t.text)) assert.ok(LABELS.has(q), `${t.id}: "${q}" is not a label on the page`);
    for (const l of ['DARK 2k', 'NATURAL 5.5k', 'BRIGHT 12k', '35%', '70%', '100% WET']) assert.ok(LABELS.has(l), l);
    // "CLICK TEMPO 60 BPM": what the lane and the screen reader say while CLICK is picked.
    assert.equal(CT.clickTempoReadout(60), 'CLICK TEMPO 60 BPM');
  });
  it('action → result: the instruction, then (its own sentence) what changes and where to look', () => {
    for (const c of walk.tour.filter((x) => ['rt60', 'predly', 'damp', 'mix', 'src'].includes(x.id))) {
      assert.ok(c.line.split(/(?<=\.)\s+/).length >= 2, `${c.id}: the result is its own sentence`);
    }
    assert.equal(tour('rt60').line, 'RT60 is the time the wash takes to get 60 dB quieter. Drag the slider, or tap − or +, to set 0.40 to 6.0 s. A shorter time makes the wash on OUT fall more steeply: the reverb dies away sooner.');
    assert.equal(tour('predly').line, 'Tap PRE-DLY. A row of settings opens. Pick 0 ms, 20 ms or 60 ms. PRE-DLY adds a wait before the reverb is heard. In THE GAP, ENLARGED, the amber bar gets longer or shorter and GAP shows the new total.');
    assert.equal(tour('damp').line, 'Tap DAMP (DAMPING). A row of settings opens. Pick DARK 2k, NATURAL 5.5k or BRIGHT 12k (k = 1,000 hertz). DARK makes high sounds, like this click, fade fastest, so the reverb dies away soonest.');
    assert.equal(tour('mix').line, 'Tap MIX. A row of settings opens. Pick 35%, 70% or 100% WET (reverb only). More MIX turns the reverb up and the original sound down: the wash on OUT is taller and the gray click is shorter.');
    assert.equal(tour('src').line, 'Tap SOURCE. A row of settings opens. Pick the sound going in: CLICK 60, SOUND EVENT 1 kHz (1,000 hertz) or PINK NOISE (a steady hiss). With CLICK, the slider sets how many clicks play each minute.');
    assert.equal(tour('others').line, 'THE GAP, ENLARGED is drawn for clicks only. With SOUND EVENT 1 kHz or PINK NOISE, THE GAP, ENLARGED reads PICK THE CLICK SOURCE TO SEE IT.');
  });
  it('the effect described accurately: many reflections heard as one fade; RT60 a time, not an amount', () => {
    assert.equal(walk.walkIntro!.learn, 'How sound bouncing around a room turns into one fading sound, and how to change it.');
    assert.match(tour('display').line, /its wash, the reverb: many reflections \(sound bounced off walls\) heard as one fade\./);
    assert.doesNotMatch(tour('display').line, /comes back|echoes? of/);
    assert.match(step('reverb.clock').why, /^RT60 is a time\./);
    assert.equal(tour('readouts').line, 'The readouts show your settings: DECAY TIME (RT60), PRE-DLY and MIX. Long-press one for its lesson.');
  });
  it('the PLAY card says the display is the MODEL: worked out from the settings, not measured, so it moves with the sound on or off', () => {
    assert.equal(tour('play').line, 'Tap the play button at the top to hear the reverb; tap it again to stop. The display is a model: it is worked out from the settings, not measured, so it moves with the sound on or off.');
    assert.match(SCREEN, /const ANIM_BADGE = 'TEACHING MODEL · DRAWN FROM THE SAME MATH AS THE AUDIO · NOT A MEASUREMENT';/);
    assert.match(SCREEN, /<AnimHero model=\{config\.anim!\(values, sources\[sourceIdx\]\)\} active=\{focused\}/);
  });
});

describe('8. the opening card, abbreviations, done lines', () => {
  const PARTS = /[▸▶ⓘ■]|\b(IN|OUT|RT60|PRE-DLY|DAMP|MIX|SOURCE|CLICK|GAP|REFLECTION|DECAY TIME|GUIDE ME|LAB NOTES|DESIGNED RESPONSE)\b/;
  it('RATCHET: the opening card calms: learn ≤ 90 characters, two sentences, no control or screen-part names', () => {
    const { learn, next } = walk.walkIntro!;
    assert.ok(learn.length <= 90, `${learn.length}`);
    assert.equal(`${learn} ${next}`.split(/(?<=[.!?])\s+/).filter((x) => x.trim()).length, 2);
    assert.doesNotMatch(`${learn} ${next}`, PARTS);
    assert.doesNotMatch(`${learn} ${next}`, /\byour\b/i);
    assert.equal(next, 'You’ll set the room’s sound yourself and see each change as it happens.');
  });
  const map = walk.abbreviations ?? {};
  const TOKEN: Record<string, RegExp> = {
    RT60: /\bRT60\b/, 'PRE-DLY': /PRE-DLY/, DAMP: /\bDAMP\b/, dB: /\bdB\b/, s: /\d s\b/, ms: /\d ms\b/, k: /\d(?:\.\d)?k\b/, kHz: /\bkHz\b/, BPM: /\bBPM\b/,
  };
  /** Written out: "(decibels)", "(milliseconds, …)", "DECAY TIME (RT60)", "(k = 1,000 hertz)". */
  const explained = (t: string, abbr: string) =>
    [`(${map[abbr]})`, `(${map[abbr]}:`, `(${map[abbr]},`, `${map[abbr]} (${abbr})`, `${abbr} = ${map[abbr]}`].some((x) => t.includes(x));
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
    ...Object.entries(REVERB_NEEDS).map(([k, n]) => ({ id: `needs.${k}`, text: n.restore })),
  ];
  it('the map', () => {
    assert.deepEqual(map, { RT60: 'DECAY TIME', 'PRE-DLY': 'PRE-DELAY', DAMP: 'DAMPING', dB: 'decibels', s: 'seconds', ms: 'milliseconds', k: '1,000 hertz', kHz: '1,000 hertz', BPM: 'beats per minute' });
    for (const a of Object.keys(map)) assert.ok(TOKEN[a], a);
  });
  it('RATCHET: the first card that uses each short form writes it out; a restore line, which can show at any time, writes out every short form it uses', () => {
    const bad: string[] = [];
    for (const abbr of Object.keys(map)) {
      const first = inOrder().find((t) => TOKEN[abbr].test(t.text));
      assert.ok(first, `${abbr} is in the map but never used`);
      if (!explained(first.text, abbr)) bad.push(`${abbr} first appears on ${first.id} without (${map[abbr]}): ${first.text}`);
    }
    for (const t of restores()) for (const abbr of Object.keys(map)) if (TOKEN[abbr].test(t.text) && !explained(t.text, abbr)) bad.push(`${t.id}: ${abbr} not written out: ${t.text}`);
    assert.deepEqual(bad, []);
    assert.deepEqual(
      Object.keys(map).map((a) => inOrder().find((t) => TOKEN[a].test(t.text))!.id),
      ['tour.readouts', 'tour.counts', 'tour.damp', 'tour.levels', 'tour.ruler', 'tour.ruler', 'tour.damp', 'tour.src', 'reverb.range.keep4'],
    );
  });
  it('RATCHET: every ALL-CAPS word is a plain word or an on-screen label, or it is in the map', () => {
    // On the drawing: IN, OUT, REVERB, GAP, THE GAP, ENLARGED, REFLECTION, PICK THE CLICK SOURCE TO SEE IT; on the keys and
    // chips: RT60, PRE-DLY, DAMP, MIX, SOURCE, CLICK, SOUND EVENT, PINK NOISE, DARK, NATURAL, BRIGHT, WET, TEMPO; the readout
    // DECAY TIME; the map's PRE-DELAY and DAMPING; CHECK: the tab; GUIDE ME STEP BY: the big button.
    const KNOWN = new Set(['IN', 'OUT', 'REVERB', 'GAP', 'THE', 'ENLARGED', 'REFLECTION', 'PICK', 'CLICK', 'SOURCE', 'TO', 'SEE', 'IT', 'MIX', 'DAMP', 'PRE', 'DLY', 'DELAY', 'DAMPING', 'SOUND', 'EVENT', 'PINK', 'NOISE', 'DARK', 'NATURAL', 'BRIGHT', 'WET', 'TEMPO', 'DECAY', 'TIME', 'CHECK', 'GUIDE', 'ME', 'STEP', 'BY', 'EXPLORE']);
    const unknown = new Set<string>();
    for (const t of [...inOrder(), ...restores(), { id: 'end', text: walk.endNext ?? '' }]) for (const m of t.text.matchAll(/\b[A-Z][A-Z0-9]{1,11}\b/g)) if (!KNOWN.has(m[0]) && !(m[0] in map)) unknown.add(m[0]);
    assert.deepEqual([...unknown], []);
    for (const l of ['>THE GAP, ENLARGED<', "k: 'REFLECTION'", "k: 'GAP'", "k: 'PRE-DLY'", '>THE GAP IS DRAWN FOR CLICKS<', '>PICK THE CLICK SOURCE TO SEE IT<', 'text="GAP"']) assert.ok(FLOW.includes(l), l);
  });
  it('RATCHET: every step says what the student did: ≤ 60 characters, "You …", the exact labels', () => {
    for (const s of walk.steps) {
      assert.ok(s.doneLine && s.doneLine.length <= SG.DONE_LINE_MAX, `${s.id}: ${s.doneLine?.length}`);
      assert.match(s.doneLine!, /^You /, s.id);
    }
    assert.ok(SG.DONE_LINE_MAX <= 60);
    assert.deepEqual(walk.steps.map((s) => s.doneLine), [
      'You picked CLICK 60 and pressed play.',
      'You slid RT60 from 0.40 s to 6.0 s.',
      'You set RT60 near 1.0 s. The wash falls 60 dB in 1 s.',
      'You set PRE-DLY to 60 ms, then 0 ms.',
      'You set RT60 near 1.5 s and DAMP to DARK 2k.',
      'You set MIX to 70%, then to 100% WET.',
    ]);
  });
  it('RATCHET (rule 34, owner 2026-11-30): age-13 words, no figurative verbs', () => {
    const FIGURATIVE = /\b(lifts?|packs?|tames?|smears?|swallows?|carves?|rides?|crowds?|blooms?|glues?|sinks?)\b|\bcolou?rs (the|a|an|it)\b/i;
    const bad = [...inOrder(), ...restores()].filter((t) => FIGURATIVE.test(t.text)).map((t) => `${t.id}: "${t.text.match(FIGURATIVE)![0]}"`);
    assert.deepEqual(bad, []);
  });
});

describe('9. the lab’s CURRENT words, pinned: a content.ts change re-checks this wiring', () => {
  const src = LAB_LESSONS.reverb.steps ?? [];
  it('the six DOs as content.ts has them', () => {
    assert.deepEqual(src.map((s: { do: string }) => s.do), [
      'Tap SOURCE if its settings are closed, and pick CLICK 60. Then tap the play button at the top to play it.',
      'Drag the RT60 slider down to 0.40 s, then up to 6.0 s.',
      'Drag the RT60 slider to 1.0 s.',
      'Tap PRE-DLY if its settings are closed. Pick 60 ms, then 0 ms.',
      'Drag the RT60 slider to about 1.5 s. Tap DAMP if its settings are closed. Pick BRIGHT 12k and see where the wash meets the −60 dB line. Then pick DARK 2k.',
      'Tap MIX if its settings are closed. Pick 70%, then 100% WET.',
    ]);
  });
  it('the NOTICEs as content.ts has them', () => {
    assert.deepEqual(src.map((s: { notice: string }) => s.notice), [
      'On OUT, the gray click comes first. After the GAP, the wash jumps up between the 0 dB and −30 dB lines, then falls in a straight line, turning from green toward blue: the reverb starts, then fades.',
      'At RT60 0.40 s, the wash reaches the bottom of OUT near the 0.5 s mark: the reverb is gone. At RT60 6.0 s, the wash is still above the −60 dB line when the next click comes: the reverbs pile up.',
      'The wash meets the −30 dB line soon after it starts. It meets the −60 dB line about half a second later, one tick past the 0.5 s mark: the reverb fades 30 dB in half a second, so 60 dB in 1.0 s.',
      'At PRE-DLY 60 ms, GAP reads 91 ms: the 60 ms you set plus 31 ms for the first reflection (REFLECTION). At PRE-DLY 0 ms, GAP reads 31 ms: the wash (the reverb you hear) starts 31 ms after the click.',
      'At DAMP BRIGHT 12k, the wash meets the −60 dB line a tick or two before the 1 s mark. At DAMP DARK 2k, it meets that line a tick past the 0.5 s mark: the reverb dies sooner. RT60 is still about 1.5 s.',
      'At MIX 70%, the wash stands taller than at MIX 35% and the gray click is shorter: the reverb is louder, the click quieter. At MIX 100% WET, the gray click is gone from OUT: only the reverb is heard.',
    ]);
  });
  it('the WHYs as content.ts has them (step 3 gained its last sentence in version 2)', () => {
    assert.deepEqual(src.map((s: { why: string }) => s.why), [
      'Reverb is one smooth sound that fades away. It is not a row of separate repeats like a delay.',
      'RT60 sets how long the reverb lasts after the sound (its tail). A long tail runs into whatever comes next.',
      'RT60 is a time. It is how long the sound takes to get 60 dB quieter. The wash starts below 0 dB, so count the 60 dB from where the wash starts, not from the 0 dB line.',
      'Pre-delay moves when the wash starts, not how long or loud it is.',
      'Damping makes the high sounds fade sooner than RT60 says. In a real room, curtains and seats take in high sounds the same way.',
      'MIX sets how loud the reverb is compared with the original sound. More reverb makes the sound seem farther away.',
    ]);
  });
  it('2026-12-04, Reverb guide version 2: the lesson rows that changed with the display (the display entry, proTips[0]), and no "amber wash" anywhere a learner reads', () => {
    const rows = Object.fromEntries((LAB_LESSONS.reverb.controls ?? []).map((c: { key: string }) => [c.key, c])) as Record<string, { definition: string }>;
    assert.equal(rows.display.definition, 'On OUT, the gray dry click comes first, then the wash, colored by its level, falls as a straight slope in decibels. The dashed lines mark 0, −30 and −60 dB. The wash falls 60 dB in the RT60 time, or sooner, since DAMP speeds it up. THE GAP, ENLARGED draws the first 200 ms after the click larger.');
    assert.equal(LAB_LESSONS.reverb.proTips[0], 'With SOURCE on CLICK 60, switch PRE-DLY between 60 ms and 0 ms. At 60 ms the wash jumps up well after the gray click; at 0 ms it jumps up almost with the click. Read GAP in THE GAP, ENLARGED: on a voice, that gap separates the words from the wash.');
    const learner = [REV_LESSON, JSON.stringify(REVERB_SCREEN_GUIDES), REVERB.slice(REVERB.indexOf('exploreCaption:'), REVERB.indexOf('sources:'))].join('\n');
    assert.doesNotMatch(learner, /amber wash|\(amber\)|dashed guides|guide gaps|two guide|GAP bracket over OUT|30 dB apart/i);
    // The amber that stays is PRE-DLY's own bar in THE GAP, ENLARGED (the walk's THE THREE NUMBERS card).
    assert.match(tour('counts').line, /the amber bar/);
  });
  it('2026-12-04, Reverb guide version 2: the ⓘ guide, the caption and the CHECK reasons say the new display', () => {
    const ex = REVERB_SCREEN_GUIDES.explore;
    assert.equal(ex.intro.start, `Drag ${'RT60 (decay time)'} down to a small room, then up toward a big hall, and watch the wash on OUT last longer. Then tap ▶ with SOURCE on CLICK 60 and drag RT60 again to hear the room grow.`.replace('RT60 (decay time)', ex.intro.start.slice(5, ex.intro.start.indexOf(' down to'))));
    assert.match(ex.intro.start, /watch the wash on OUT last longer\./);
    assert.equal(ex.seeing[1], 'OUT shows the click, then the wash (reverb), colored by level, falling in a straight line. Lines mark 0, −30 and −60 dB. THE GAP, ENLARGED is the first 200 ms.');
    assert.equal(ex.changes[0], 'RT60 is how long the wash takes to fall 60 dB. A longer RT60 means a gentler slope, so tails overlap.');
    assert.equal(ex.changes[1], 'PRE-DELAY holds the wash back after the dry click, on top of the 31 ms the first reflection takes (shown as REFLECTION).');
    assert.equal(ex.tryThis[1], 'Open PRE-DLY and pick 60 ms: in THE GAP, ENLARGED, GAP reads 91 ms (60 ms plus the reverb’s 31 ms) and the wash starts just before the 100 ms mark. At 0 ms, GAP reads 31 ms.');
    assert.equal(REVERB_SCREEN_GUIDES.check.tryThis[0], 'Before you start: two questions offer controls as answers. Try each of those controls on EXPLORE with SOURCE on CLICK 60, and watch the gray click and the wash on OUT.');
    // "twice the space between two dB lines": the lines are 30 dB apart, so 60 dB is two spaces.
    assert.deepEqual(DB_LINES.slice(1).map((d, i) => d - DB_LINES[i]), [30, 30]);
    assert.match(REVERB, /'Display: level in decibels \(dashed lines at 0, −30 and −60 dB\), so a decay is a straight slope\. Each click \(gray\) passes through REVERB; after the ' \+\s*'GAP \(the pre-delay plus 31 ms, drawn larger in THE GAP, ENLARGED\) the reverb arrives, colored by its level\. It falls 60 dB within the RT60 time: HF DAMPING takes away more of the highs each time the sound goes around ' \+\s*'the reverb, so this 1 kHz click fades fastest with DARK\./);
    const checks = code('src/features/lab/understandingChecks.ts');
    assert.match(checks, /'Brighter and more live, like a tiled bathroom': 'Damping takes highs away from the tail\. Compare HF DAMPING at DARK 2k and BRIGHT 12k and watch how soon the wash falls\.',/);
    assert.match(checks, /'Closer to the listener, as if the source moved in': 'Distance is mostly MIX: less reverb against the dry sound brings a source forward\. Damping changes how bright the tail sounds\.',/);
    assert.doesNotMatch(checks, /tail’s color/);
    assert.match(checks, /explanation: 'RT60 is a TIME: how long the reverb takes to fall 60 dB from where it starts\. MIX sets how loud the reverb is, and PRE-DELAY sets when it starts\.',/);
  });
  it('the ⓘ guide’s TRY THIS 2 is the display’s: GAP reads 91 / 31 ms, and at 60 ms the wash starts just before the 100 ms mark', () => {
    const s60 = { rt60: 1.5, predly: 60, damp: 5500, mix: 0.35, tempo: 60 };
    assert.ok(onset(s60) < 100 && onset(s60) > 85, `${onset(s60)} ms`);
    assert.ok(colAt(onset(s60) - 0.5, s60)[1] < colAt(onset(s60) + 0.5, s60)[1] - 10);
  });
});

// RULE 59: the processor truth sheet. Every number the walk header's NUMBERS section quotes, re-run from the
// display's own model (revCol, lifted out of fxAnim), and the model's constants held to the source text.
describe('10. the truth sheet: the model, and every number the words quote', () => {
  it('the port’s constants are the source’s: the window, the floor, the loop, the GAP view, the first reflection, the lines, the gutter, the shimmer', () => {
    assert.match(ANIM, /const REV_WIN_MS = 1500;/);
    assert.match(ANIM, /const REV_RANGE_DB = 90;/);
    assert.match(ANIM, /const REV_LOOP_S = 0\.0448;/);
    assert.match(ANIM, /const REV_GAP_WIN_MS = 200;/);
    assert.match(ANIM, /const REV_FIRST_MS = 31;/);
    assert.match(ANIM, /const REV_DB_LINES = \[0, 30, 60\];/);
    assert.match(ANIM, /const REV_DB_GUTTER = 40;/);
    assert.deepEqual([WIN_MS, RANGE_DB, LOOP_S, GAP_WIN_MS, FIRST_MS, DB_LINES, GUTTER], [1500, 90, 0.0448, 200, 31, [0, 30, 60], 40]);
    assert.match(REV_ALL, /const jit = 1\.6 \* hashW\(q \* 1\.37 \+ 5\.3\);/);
    assert.match(REV_ALL, /const wet = sum > 0 \? 10 \* Math\.log10\(sum\) \+ lmix - \(sk === 2 \? 0 : jit\) : -200;/);
    assert.match(REV_ALL, /sum = Math\.pow\(10, \(-5 - 1\.6 \* hashW\(q \* 2\.11 \+ 1\.7\)\) \/ 10\);/);
    assert.equal(SHIMMER, 1.6);
    assert.match(FLOW, /const decG = useGlide\(60 \/ Math\.max\(rt60, 0\.05\) \+ \(-20 \* Math\.log10\(onePoleGain\(dampHz, srcHz\)\)\) \/ REV_LOOP_S\);/);
    assert.match(FLOW, /const srcHz = src\.kind === 'burst' \? src\.hz : 1000;/);
    assert.match(FLOW, /const P = src\.kind === 'click' \? Math\.max\(100, src\.periodMs\) : 250;/);
    assert.match(FLOW, /const sk = src\.kind === 'click' \? 0 : src\.kind === 'burst' \? 1 : 2;/);
    assert.match(FLOW, /const wetArea = useDerivedValue\(\(\) => revOutPath\(0, hitNowMs\(clock\.value, grid\.value\), sk, grid\.value\[0\], revSweepMs\(sk, grid\.value\[0\]\), preG\.value, decG\.value, mixG\.value, outX0, outX1, msPerPx, top, base\)/);
  });
  it('the model’s law (revCol): silent until PRE-DLY + 31 ms, a 31 ms hold at −12 dB, then from −17 dB a straight fall; 20·log10(MIX) on the wash, 20·log10(1 − MIX) on the gray click (none at 100% WET)', () => {
    assert.match(REV_ALL, /if \(tau < 31\) continue;\s*if \(tau < 62 \+ lead\) L = -12;\s*else L = -17 - \(decDbS \* \(tau - 60 - lead\)\) \/ 1000;/);
    assert.match(REV_ALL, /const lmix = 20 \* Math\.log10\(Math\.max\(mix, 1e-4\)\);/);
    assert.match(REV_ALL, /const ldry = mix >= 0\.999 \? -200 : 20 \* Math\.log10\(1 - mix\);/);
    const s = { rt60: 1.5, predly: 20, damp: 5500, mix: 1, tempo: 30 };
    // Before 51 ms only the clicks before it (2 s back at 30 BPM): under the floor of the drawing.
    assert.ok(colAt(50, s)[1] < -RANGE_DB, 'nothing drawn before 51 ms');
    assert.ok(colAt(50, { ...s, tempo: 30, rt60: 0.4 })[1] <= -200, 'silent');
    assert.ok(Math.abs(smooth(60, s) - -12) < 0.05, 'the hold');
    const slope = (smooth(400, s) - smooth(200, s)) / 0.2;
    assert.ok(Math.abs(slope + dec(1.5, 5500)) < 0.1, `falls ${-slope} dB/s`);
  });
  /** The NUMBERS the walk header states, beside what the model gives (rounded as the header writes them). */
  const r1 = (x: number) => Math.round(x * 10) / 10;
  const r2 = (x: number) => Math.round(x * 100) / 100;
  const base = { predly: 20, damp: 5500, mix: 0.35, tempo: 60 };
  /** The smooth line's crossing (the header reads the line itself), in seconds. */
  const sCross = (lvl: number, s: Set1) => {
    for (let t = onset(s) + 31; t < periodOf(s) + onset(s); t += 0.25) if (smooth(t, s) <= lvl) return t / 1000;
    return NaN;
  };
  const lines: [string, string | number, string | number][] = [];
  const claim = (what: string, header: string | number, model: string | number) => lines.push([what, header, model]);
  claim('NATURAL 5.5k damping, dB/s', 3.0, r1(dec(1, 5500) - 60));
  claim('BRIGHT 12k damping, dB/s', 0.55, r2(dec(1, 12000) - 60));
  claim('DARK 2k damping, dB/s', 21.5, r1(dec(1, 2000) - 60));
  claim('20·log10(35%)', -9.1, r1(20 * Math.log10(0.35)));
  claim('20·log10(70%)', -3.1, r1(20 * Math.log10(0.7)));
  claim('20·log10(100%)', 0, r1(20 * Math.log10(1)));
  claim('gray click at 35%', -3.7, r1(dryOf(0.35)!));
  claim('gray click at 70%', -10.5, r1(dryOf(0.7)!));
  claim('gray click at 100% WET', 'none', dryOf(1) == null ? 'none' : String(dryOf(1)));
  claim('RT60 0.40 s: the floor, s after the click', 0.5, r2(sCross(-RANGE_DB, { ...base, rt60: 0.4 })));
  claim('RT60 6.0 s: dB a second', 13, Math.round(dec(6, 5500)));
  claim('RT60 6.0 s: dB when the next click comes (about: ±0.5)', -38, Math.abs(smooth(999, { ...base, rt60: 6 }) - -38) <= 0.5 ? -38 : r1(smooth(999, { ...base, rt60: 6 })));
  claim('RT60 1.0 s: −30 dB line, s', 0.14, r2(sCross(-30, { ...base, rt60: 1 })));
  claim('RT60 1.0 s: −60 dB line, s', 0.62, r2(sCross(-60, { ...base, rt60: 1 })));
  claim('RT60 1.0 s: 30 dB in, s', 0.48, r2(sCross(-60, { ...base, rt60: 1 }) - sCross(-30, { ...base, rt60: 1 })));
  claim('RT60 0.96 … 1.0 s, PRE-DLY 0 or 20 ms: −60 dB from, s', 0.58, r2(sCross(-60, { ...base, predly: 0, rt60: 0.96 })));
  claim('RT60 0.96 … 1.0 s, PRE-DLY 0 or 20 ms: −60 dB to, s', 0.62, r2(sCross(-60, { ...base, predly: 20, rt60: 1 })));
  claim('RT60 0.96 … 1.0 s: all the slider gives inside ±4 %', '0.96 0.97 0.98 0.99 1', RT_GRID.filter((v) => Math.abs(v - 1) <= 0.04 + 1e-9).join(' '));
  claim('RT60 1.5 s: −60 dB line, s', 0.87, r2(sCross(-60, { ...base, rt60: 1.5 })));
  claim('RT60 1.4 … 1.6 s: from, s', 0.82, r2(sCross(-60, { ...base, rt60: 1.4 })));
  claim('RT60 1.4 … 1.6 s: to, s', 0.92, r2(sCross(-60, { ...base, rt60: 1.6 })));
  claim('RT60 1.5 s BRIGHT 12k: −60 dB line, s', 0.92, r2(sCross(-60, { ...base, damp: 12000, rt60: 1.5 })));
  claim('RT60 1.4 … 1.6 s BRIGHT 12k: from, s', 0.86, r2(sCross(-60, { ...base, damp: 12000, rt60: 1.4 })));
  claim('RT60 1.4 … 1.6 s BRIGHT 12k: to, s', 0.97, r2(sCross(-60, { ...base, damp: 12000, rt60: 1.6 })));
  claim('RT60 1.5 s DARK 2k: −60 dB line, s', 0.63, r2(sCross(-60, { ...base, damp: 2000, rt60: 1.5 })));
  claim('RT60 1.4 … 1.6 s DARK 2k: from, s', 0.61, r2(sCross(-60, { ...base, damp: 2000, rt60: 1.4 })));
  claim('RT60 1.4 … 1.6 s DARK 2k: to, s', 0.65, r2(sCross(-60, { ...base, damp: 2000, rt60: 1.6 })));
  claim('GAP at PRE-DLY 0 / 20 / 60 ms', '31 / 51 / 91', [0, 20, 60].map((p) => p + FIRST_MS).join(' / '));
  it('NUMBERS: the header’s text is the one these are read from', () => {
    const head = WALK_SRC.slice(WALK_SRC.indexOf(' * NUMBERS the words count on'), WALK_SRC.indexOf(' */\nimport'));
    for (const frag of ['NATURAL 5.5k ≈ 3.0,', 'BRIGHT 12k ≈ 0.55, DARK 2k ≈ 21.5 dB/s', '35% −9.1 dB, 70% −3.1 dB, 100% WET 0 dB', '35% −3.7 dB, 70% −10.5 dB, 100% WET none', 'the floor (−90 dB) 0.50 s after the click', 'it falls about 13 dB a second: about −38 dB when the next', 'RT60 1.0 s — it meets the −30 dB line at 0.14 s and the −60 dB line at 0.62 s: 30 dB in 0.48 s', '(0.96 … 1.0 s, all the slider gives inside ±4 %: −60 dB at 0.58 … 0.62 s with PRE-DLY 0 or 20 ms)', 'RT60 1.5 s — it meets the −60 dB line at 0.87 s (1.4 … 1.6 s: 0.82 … 0.92 s); with BRIGHT 12k at 0.92 s (0.86 … 0.97 s); with DARK 2k at 0.63 s (0.61 … 0.65 s)', 'GAP: PRE-DLY 0 ms → 31 ms, 20 ms → 51 ms, 60 ms → 91 ms']) {
      assert.ok(head.replace(/\n \*\s+/g, ' ').includes(frag.replace(/\n \*\s+/g, ' ')), `the header no longer says "${frag}"`);
    }
  });
  it('NUMBERS: every figure the walk header states is the model’s, at the precision the header writes it', () => {
    const wrong = lines.filter(([, h, m]) => h !== m).map(([w, h, m]) => `${w}: the header says ${h}, the model gives ${m}`);
    assert.deepEqual(wrong, []);
  });
});

describe('11. the display: one model draws the sweep and THE GAP, ENLARGED', () => {
  it('the level lines: 0, −30 and −60 dB, dashed, each labeled in a gutter of its own at the left (nothing that moves passes behind the words)', () => {
    assert.match(FLOW, /const inX0 = REV_DB_GUTTER;/);
    assert.match(FLOW, /for \(const d of REV_DB_LINES\) \{\s*const y = top \+ d \* pxPerDb;/);
    assert.match(FLOW, /<GlassText key=\{d\} x=\{4\} y=\{top \+ d \* pxPerDb - 6\} text=\{d === 0 \? '0 dB' : `−\$\{d\} dB`\} align="left" w=\{REV_DB_GUTTER - 4\} color=\{colors\.textPrimary\} size=\{9\} \/>/);
    assert.match(FLOW, /<Path path=\{ruler\.g\} color=\{DIM\} style="stroke" strokeWidth=\{0\.8\} opacity=\{0\.7\}>\s*<DashPathEffect intervals=\{\[3, 3\]\} \/>/);
    assert.match(FLOW, /const pxPerDb = \(base - top\) \/ REV_RANGE_DB;/);
  });
  it('the wash in the level colors (rule 43): RevLevelGradient over LOUDNESS_STOPS, red at 0 dBFS (20 dB over the click), blue from −60 dBFS; never amber', () => {
    assert.match(REV_ALL, /function RevLevelGradient\(\{ top, pxPerDb \}: \{ top: number; pxPerDb: number \}\) \{\s*return \(\s*<LinearGradient\s*start=\{vec\(0, top - 20 \* pxPerDb\)\}\s*end=\{vec\(0, top \+ 40 \* pxPerDb\)\}\s*colors=\{LOUDNESS_STOPS\.map\(\(st\) => st\.color\)\}\s*positions=\{LOUDNESS_STOPS\.map\(\(st\) => st\.pos\)\}/);
    assert.equal((FLOW.match(/<RevLevelGradient /g) ?? []).length, 6, 'the wash, its old trace and its edge, on the sweep and in THE GAP, ENLARGED');
    assert.doesNotMatch(FLOW, /<Path path=\{(wetArea|wetOld|wetTop|gWetArea|gWetOld|gWetTop)\}[^>]*color=/);
    // The click is −20 dBFS (the source's peak), so 0 dB on the drawing is 20 dB under red.
    assert.equal(posOf(20), 0);
    assert.equal(posOf(-40), 1);
    assert.deepEqual(LOUDNESS_STOPS.map((s) => NAMED_COLORS[s.color]), ['red', 'orange', 'yellow', 'green', 'green', 'blue']);
  });
  it('the sweep: the gray click, its GAP bracket (PRE-DLY + 31 ms), the seconds ruler, the moving line and the old trace dimmer', () => {
    assert.match(FLOW, /const x1 = outX0 \+ \(preG\.value \+ 31\) \/ msPerPx;/);
    assert.match(FLOW, /\{sk === 0 \? <GlassText x=\{outX0 \+ \(preDelayMs \+ 31\) \/ msPerPx \+ 3\} y=\{gapY - 8\} text="GAP"/);
    assert.match(FLOW, /const labelMs = Math\.max\(500, rulerStepMs\(500, winScale\)\);\s*const tickMs = 100;/);
    assert.match(FLOW, /<Path path=\{wetOld\} style="stroke" strokeWidth=\{1\.2\} opacity=\{0\.45\}>/);
    assert.match(FLOW, /<Path path=\{head\} color=\{colors\.textPrimary\} style="stroke" strokeWidth=\{1\} opacity=\{0\.35\} \/>/);
    assert.match(FLOW, /<Path path=\{dryOut\} color=\{DIM\} style="stroke" strokeWidth=\{2\} strokeCap="round" opacity=\{0\.9\} \/>/);
  });
  it('THE GAP, ENLARGED: the first 200 ms of the same sweep, a tick every 10 ms, marks at 50, 100 and 150 ms; the bars and the white bracket end where the wash starts; words on the other sources', () => {
    assert.match(FLOW, /const gMsPerPx = REV_GAP_WIN_MS \/ gLen;/);
    assert.match(FLOW, /for \(let ms = 0; ms < REV_GAP_WIN_MS; ms \+= 10\) \{/);
    assert.match(FLOW, /\{\[50, 100, 150\]\.map\(\(ms\) => \(/);
    assert.match(FLOW, /\{`\$\{ms\} ms`\}/);
    assert.match(FLOW, /p\.lineTo\(gx0 \+ \(preG\.value \+ REV_FIRST_MS\) \/ gMsPerPx, gBarY\);/);
    assert.match(FLOW, /const x1 = gx0 \+ \(preG\.value \+ REV_FIRST_MS\) \/ gMsPerPx;/);
    assert.match(FLOW, /const gWetArea = useDerivedValue\(\(\) => revOutPath\(0, hitNowMs\(clock\.value, grid\.value\), sk, grid\.value\[0\], revSweepMs\(sk, grid\.value\[0\]\), preG\.value, decG\.value, mixG\.value, gx0, gx1, gMsPerPx, gTop, gBase, 1\)/);
    assert.match(FLOW, /\{sk === 0 \? null : \(\s*<>\s*<Text[^>]*>THE GAP IS DRAWN FOR CLICKS<\/Text>\s*<Text[^>]*>PICK THE CLICK SOURCE TO SEE IT<\/Text>/);
    assert.match(FLOW, />THE GAP, ENLARGED<\/Text>/);
    // The wash in revCol starts at tau = 31 ms after PRE-DLY: where the bracket ends.
    assert.match(REV_ALL, /if \(tau < 31\) continue;/);
  });
  it('rule 39: every label at least 9 pt', () => {
    for (const m of FLOW.matchAll(/fontSize: ([0-9.]+) \* ts/g)) assert.ok(Number(m[1]) >= 9, `a ${m[1]} pt label`);
    for (const m of FLOW.matchAll(/fitValue\(([0-9.]+) \* ts\)/g)) assert.ok(Number(m[1]) >= 9, `a ${m[1]} pt value`);
    for (const m of FLOW.matchAll(/size=\{([0-9.]+)\}/g)) assert.ok(Number(m[1]) >= 9, `a ${m[1]} pt glass label`);
  });
});

describe('12. every action a step asks for shows a change (owner 2026-12-04: "always witness something changing")', () => {
  const s0 = { rt60: 1.5, predly: 20, damp: 5500, mix: 0.35, tempo: 60 };
  it('step 1, from SOUND EVENT 1 kHz or PINK NOISE: CLICK 60 draws THE GAP, ENLARGED instead of its words', () => {
    assert.match(FLOW, /\{sk === 0 \? \(\s*<>\s*<Path path=\{gWetArea\}/);
  });
  it('step 2, from 1.5 s: 0.40 s brings the wash to the bottom inside the sweep; 6.0 s keeps it above −60 dB to the next click', () => {
    assert.equal(crossing(-RANGE_DB, s0), null);
    assert.ok(crossing(-RANGE_DB, { ...s0, rt60: 0.4 })! < 600);
    assert.ok(drawn(999, { ...s0, rt60: 6 }) > -60 && drawn(999, s0) < -60);
  });
  it('step 3, from 6.0 s: 1.0 s brings the −60 dB line in from past the next click to about 0.6 s', () => {
    assert.equal(crossing(-60, { ...s0, rt60: 6 }), null);
    assert.ok(nearMark(crossing(-60, { ...s0, rt60: 1 }), 600));
  });
  it('step 4, from 20 ms: 60 ms, then 0 ms: GAP 51 → 91 → 31 ms', () => {
    assert.deepEqual([20, 60, 0].map((p) => p + FIRST_MS), [51, 91, 31]);
  });
  it('step 5, from 1.0 s: about 1.5 s moves the −60 dB line later; DARK 2k brings it in by more than 0.2 s', () => {
    const s = { ...s0, predly: 0 };
    assert.ok(crossing(-60, { ...s, rt60: 1.5 })! > crossing(-60, { ...s, rt60: 1 })! + 150);
    assert.ok(crossing(-60, { ...s, rt60: 1.5 })! - crossing(-60, { ...s, rt60: 1.5, damp: 2000 })! > 200);
  });
  it('step 6, from 35%: 70% raises the wash by 6 dB and shortens the gray click by 7 dB; 100% WET takes the gray click away', () => {
    assert.equal(Math.round(peakOf({ ...s0, mix: 0.7 }) - peakOf(s0)), 6);
    assert.equal(Math.round(dryOf(0.35)! - dryOf(0.7)!), 7);
    assert.ok(dryOf(1) == null);
  });
});

// Rule 74 (owner 2026-12-06: "what that means to the AUDIO!"), as test/ownerWording_compression_20261203.test.ts has it:
// every Tour line and step NOTICE that says what the picture does also says, in the same line, what is heard.
describe('rule 74: every picture line also says what is heard', () => {
  const PICTURE = /\bshown\b|\bjumps up\b|\bfalls? (?:in a straight line|more steeply)\b|\bmeets the\b|\breaches the bottom\b|\bstands taller\b|\bgone from OUT\b|\bbar gets longer\b/;
  // The wash is drawn; "the reverb" is the sound itself (the display card: "its wash, the reverb").
  const HEARD = /\bheard\b|\bhear\b|\bsounds?\b|\blouder\b|\bquieter\b|\bloudest\b|\bfades?\b|\bdies\b|\bthe reverb (?:starts|is gone)\b|\breverbs pile up\b/;
  it('Tour lines and NOTICEs', () => {
    const lines = [...walk.tour.map((c) => ({ id: `tour.${c.id}`, text: c.line })), ...walk.steps.map((s) => ({ id: `${s.id}.notice`, text: s.notice }))];
    const bad = lines.filter((t) => PICTURE.test(t.text) && !HEARD.test(t.text)).map((t) => `${t.id}: ${t.text}`);
    assert.deepEqual(bad, []);
    // The lines this rule changed (2026-12-06) keep their sound.
    assert.match(tour('gap').line, /during the GAP, no reverb is heard yet/);
    assert.match(tour('enlarged').line, /where the white bracket ends: the reverb starts\./);
    assert.match(step('reverb.play').notice, /: the reverb starts, then fades\.$/);
  });
});
