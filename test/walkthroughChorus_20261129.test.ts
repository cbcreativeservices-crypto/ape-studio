/**
 * Guided walkthrough: the CHORUS lab's EXPLORE walk
 * (src/screens/lab/walks/chorusWalk.ts), rebuilt 2026-12-04 to the standard the
 * owner signed off for the Compression lab that day, as the Gate and Limiter
 * labs were (builder guide START HERE rows 2 to 9), and pinned to
 * docs/walkthrough/CALLOUT_RULEBOOK.md. The Limiter's test
 * (test/walkthroughLimiter_20261129.test.ts) is the model: the same sections,
 * the same numbering.
 *
 * What is special to this lab:
 *   • the display is the lab's own (fxAnim ModFlow): a standing scope (the
 *     original in gray, the COPY in blue, the MIX bold) and under it the COPY
 *     DELAY graph, a strip chart of the copy's delay over the last 4 s, with
 *     the delay's range and the PITCH BEND PEAK printed beside it;
 *   • ONE model (chorusScope.ts) is the engine's law (Effects.hpp ModEffect,
 *     chorus: τ = DELAY + DEPTH·6 ms·sin(2π·RATE·t)); nothing on the display
 *     is slowed any more (the old "LFO SLOWED" drawing is gone): at fast, deep
 *     settings the scope draws a trail of the copy's positions instead;
 *   • every NOTICE reads the drawing and the numbers beside the graph, which
 *     come from the settings alone, so steps 2 to 6 complete with the sound
 *     off; only step 1, whose DO says to press play, needs ▶;
 *   • RATE is the page's only slider and holds the lane from the start;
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

const { CHORUS_WALK, CHORUS_NEEDS } = await import('../src/screens/lab/walks/chorusWalk.ts');
const { fxWalkFor } = await import('../src/screens/lab/fxWalks.ts');
const { LAB_LESSONS } = await import('../src/features/lab/guidedLessons/content.ts');
const C = await import('../src/screens/lab/chorusScope.ts');
const E = await import('../src/features/lab/walkthrough/evaluate.ts');
const F = await import('../src/features/lab/walkthrough/flow.ts');
const T = await import('../src/features/lab/walkthrough/types.ts');
const RQ = await import('../src/features/lab/walkthrough/requires.ts');
const TT = await import('../src/features/lab/walkthrough/tapTargets.ts');
const TO = await import('../src/features/lab/walkthrough/touch.ts');
const SG = await import('../src/features/lab/walkthrough/segue.ts');
const ST = await import('../src/features/lab/screenGuide/types.ts');
const LS = await import('../src/screens/lab/rack/laneStep.ts');
const { CHORUS_SCREEN_GUIDES } = await import('../src/screens/lab/chorusScreenGuides.ts');

const walk = CHORUS_WALK!;
type Walk = NonNullable<typeof CHORUS_WALK>;
type Step = Walk['steps'][number];
type Rule = NonNullable<Step['done']>;
type State = Record<string, number | string | boolean>;
type View = Parameters<typeof RQ.viewRestore>[0];
const lower = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
const asList = <X,>(a: X | X[] | undefined): X[] => (a == null ? [] : Array.isArray(a) ? a : [a]);
const step = (id: string) => walk.steps.find((s) => s.id === id)!;
const tour = (id: string) => walk.tour.find((c) => c.id === id)!;

const CONFIGS = code('src/screens/lab/fxLabConfigs.tsx');
const CHO = CONFIGS.slice(CONFIGS.indexOf('const chorusConfig: FxLabConfig = {'), CONFIGS.indexOf('export const ChorusLabScreen'));
const SCREEN = code('src/screens/lab/FxLabScreen.tsx');
const ANIM = code('src/screens/lab/fxAnim.tsx');
// ModFlow ends where the Flanger's own drawing begins (2026-12-04: FlangerFlow follows it in fxAnim).
const FLOW = ANIM.slice(ANIM.indexOf('function ModFlow('), ANIM.indexOf('function flangerCombPath('));
const SCOPE = code('src/screens/lab/chorusScope.ts');
const CONTENT = code('src/features/lab/guidedLessons/content.ts');
const CHORUS_LESSON = CONTENT.slice(CONTENT.indexOf('  chorus: {'), CONTENT.indexOf('  flanger: {'));
/** The spots the chorus drawing registers by name (fxAnim ModFlow). */
const CHORUS_SPOTS = [...FLOW.matchAll(/useGuideRegion\('(chorus\.[a-z]+)', [a-z]+Ref\)/g)].map((m) => m[1]);

/** The page's controls by walk name (FxLabScreen fxWalkName: short ?? label). */
const PARAMS = [...CHO.matchAll(/label: '([^']+)'(?:, short: '([^']+)')?, paramId: P\.(\w+)/g)].map((m) => ({ name: lower(m[2] ?? m[1]), id: m[3] }));
const BEZEL = [...CHO.matchAll(/\{ k: '([A-Z]+)', paramId: P\.\w+/g)].map((m) => lower(m[1]));
/** What each control can reach, read from the source and pinned here. */
const REACH: Record<string, { min: number; max: number } | number[]> = {
  rate: { min: 0.1, max: 3 },
  depth: [0.2, 0.5, 1],
  delay: [15, 20, 35],
  mix: [0.3, 0.5, 1],
};
/** The values the page opens with. */
const START: State = { rate: 0.5, depth: 0.5, delay: 20, mix: 0.5, source: 'sine', playing: false, tempo: 0 };
/** The RATE fader: log 0.10 … 3.00 Hz, snapped to 0.01 Hz, and 0.48 … 0.52 rest on 0.50 (fxLabConfigs chorusConfig). */
const rateSnap = (v: number) => {
  const r = Math.round(v * 100) / 100;
  return Math.abs(r - 0.5) < 0.025 ? 0.5 : r;
};
const rateAt = (pos: number) => rateSnap(0.1 * Math.pow(30, Math.max(0, Math.min(1, pos))));
const posOf = (v: number) => Math.log(v / 0.1) / Math.log(30);
/** Every value the RATE slider can land on. */
const RATE_GRID = [...new Set([...Array(4001).keys()].map((i) => rateAt(i / 4000)))].sort((a, b) => a - b);
const STEP_IDS = ['chorus.play', 'chorus.vibrato', 'chorus.delay', 'chorus.depth', 'chorus.fast', 'chorus.back'];
const TOUR_IDS = ['display', 'copy', 'mixline', 'stereo', 'graph', 'range', 'pitch', 'cents', 'readouts', 'rate', 'depth', 'delay', 'mix', 'src', 'play'];
const DEPTHS = [0.2, 0.5, 1];
const DELAYS = [15, 20, 35];
/** The scope's one-crisp-line limit: thousandths of a cycle the copy may move between two frames (fxAnim CHORUS_TRAIL_FROM). */
const TRAIL_FROM = 200;
/** fxAnim ModFlow's own test, frame by frame at 60 frames a second: the most |Δτ| ms × Hz over the LFO. */
const frameSlide = (rate: number, depth: number, hz = 440) => {
  const step60 = (2 * Math.PI * rate) / 60;
  let worst = 0;
  for (let k = 0; k < 720; k++) {
    const ph = (k / 720) * 2 * Math.PI;
    worst = Math.max(worst, Math.abs(C.chorusDelayMs(20, depth, ph) - C.chorusDelayMs(20, depth, ph - step60)) * hz);
  }
  return worst;
};

describe('0. the page, read from the source', () => {
  it('the Chorus controls by name, their chips, opening values, readouts and sources', () => {
    assert.deepEqual(PARAMS.map((p) => p.name), ['rate', 'depth', 'delay', 'mix']);
    assert.deepEqual(BEZEL, ['rate', 'depth', 'mix'], 'no DELAY readout: the COPY DELAY graph shows it');
    assert.doesNotMatch(CHO, /groups:/, 'every control has its own dock key');
    // RATE: the teaching slider, 0.10 … 3.00 Hz, opening at 0.50; 0.48 … 0.52 rest on 0.50 (2026-12-04).
    assert.match(CHO, /initial: 0\.5,\s*fader: \{\s*min: 0\.1, max: 3, log: true,\s*snap: \(v\) => \{\s*const r = Math\.round\(v \* 100\) \/ 100;\s*return Math\.abs\(r - 0\.5\) < 0\.025 \? 0\.5 : r;\s*\},\s*format: \(v\) => `\$\{v\.toFixed\(2\)\} Hz`/);
    assert.deepEqual([0.48, 0.49, 0.5, 0.51, 0.52].map(rateSnap), [0.5, 0.5, 0.5, 0.5, 0.5]);
    assert.deepEqual([0.47, 0.53, 0.1, 3].map(rateSnap), [0.47, 0.53, 0.1, 3]);
    assert.match(CHO, /label: 'DEPTH', paramId: P\.depth, lessonKey: 'depth',[\s\S]*?\{ label: 'SUBTLE', value: 0\.2,[^}]*\},\s*\{ label: 'CLASSIC', value: 0\.5,[^}]*\},\s*\{ label: 'DEEP', value: 1\.0,[^}]*\},\s*\],\s*initial: 0\.5,/);
    assert.match(CHO, /label: 'VOICE DELAY', short: 'DELAY', paramId: P\.centerMs, lessonKey: 'delay',[\s\S]*?choices: \[15, 20, 35\]\.map\(\(ms\) => \(\{\s*label: `\$\{ms\} ms`, value: ms,[\s\S]*?\}\)\),\s*initial: 20,/);
    assert.match(CHO, /label: 'MIX', paramId: P\.modMix, lessonKey: 'mix',\s*choices: \[\s*\{ label: '30%', value: 0\.3 \},\s*\{ label: '50%', value: 0\.5 \},\s*\{ label: '100% = VIBRATO', value: 1\.0 \},\s*\],\s*initial: 0\.5,/);
    assert.match(CHO, /bezel: \[\s*\{ k: 'RATE', paramId: P\.rateHz,[^}]*\},\s*\{ k: 'DEPTH', paramId: P\.depth,[^}]*\},\s*\{ k: 'MIX', paramId: P\.modMix,[^}]*\},\s*\],/);
    assert.match(CHO, /sources: \[srcSine\(440\), SRC_PINK\]/);
    assert.match(CONFIGS, /const srcSine = \(hz: number\) => \(\{ label: `SINE \$\{hz\} Hz`/);
    assert.match(CONFIGS, /const SRC_PINK = \{ label: 'PINK NOISE'/);
    // Feedback fixed at 0: OUT is (1 − MIX)·original + MIX·copy.
    assert.match(CHO, /fixed: \[\s*\{ paramId: P\.modMode, value: 0 \},\s*\{ paramId: P\.modFeedback, value: 0 \},\s*\]/);
    // On PINK NOISE the drawing shows its 440 Hz part.
    assert.match(CONFIGS, /return \{ srcHz: 440, srcIsNoise: true \};/);
  });
  it('the display: the lab’s own drawing (ModFlow), on the M glass like the dynamics labs', () => {
    assert.match(CHO, /anim: \(v, src\) => \(\{\s*kind: 'mod',\s*flavor: 'chorus',\s*rateHz: v\[P\.rateHz\],\s*depth: v\[P\.depth\],\s*centerMs: v\[P\.centerMs\],\s*mix: v\[P\.modMix\],\s*feedback: 0,/);
    assert.match(SCREEN, /\.\.\.\(config\.labId === 'chorus' \? \{ size: 'M' as const \} : \{\}\),/);
    assert.match(ANIM, /<ModFlow\s*w=\{w\}\s*active=\{active\}/);
    assert.doesNotMatch(ANIM, /<ModFlow[^>]*\bh=\{/, 'ModFlow lays itself out from the glass: no h prop');
    assert.doesNotMatch(CHO, /pollGr/, 'nothing measured on this page');
  });
  it('the walk is registered for the Chorus lab', () => {
    assert.equal(fxWalkFor('chorus'), walk);
    assert.equal(walk.id, 'chorus.explore');
    assert.equal(walk.title, 'CHORUS LAB');
    assert.equal(walk.version, 2);
    assert.equal(walk.intro, CHORUS_SCREEN_GUIDES.explore.intro, 'the ⓘ guide keeps its own words');
  });
});

/** Every anchor this page has. */
function validAnchors(): Set<string> {
  const s = new Set<string>(['display', 'readouts', 'dock', 'lane', 'tray', 'play']);
  for (const p of PARAMS) s.add(`key:${p.name}`);
  // Only RATE has a slider: its lane.
  s.add('lane:rate');
  s.add('key:src');
  for (const b of BEZEL) s.add(`bezel:${b}`);
  for (const g of CHORUS_SPOTS) s.add(g);
  return s;
}
/** …plus what a tap target may name: each options key's chips, the source chips, GUIDE ME, the ⓘ. */
function tapAnchors(): Set<string> {
  const s = validAnchors();
  for (const p of PARAMS.filter((x) => x.name !== 'rate')) s.add(`chip:${p.name}`);
  s.add('chip:src');
  s.add('guideMe');
  s.add('info');
  return s;
}

describe('1. content', () => {
  const valid = validAnchors();
  it('the Try steps are content.ts’s Chorus steps, word for word, each with a unique id', () => {
    const src = LAB_LESSONS.chorus.steps ?? [];
    assert.equal(src.length, 6);
    assert.equal(walk.steps.length, 6, 'stepsWith: one wiring entry per content step');
    walk.steps.forEach((s: Step, i: number) => {
      assert.equal(s.do, src[i].walkDo ?? src[i].do);
      assert.equal(s.notice, src[i].notice);
      assert.equal(s.why, src[i].why);
    });
    assert.deepEqual(walk.steps.map((s: Step) => s.id), STEP_IDS);
  });
  it('every control the opening cards promise has a step: RATE, DEPTH, DELAY, MIX and the SOURCE', () => {
    const task = (id: string) => {
      const keep = new Set((step(id).keep ?? []).map((k) => JSON.stringify(k.rule)));
      return E.ruleLeaves(step(id).done as Rule).filter((r: Rule) => !keep.has(JSON.stringify(r))).flatMap((r: Rule) => E.ruleParams(r));
    };
    assert.ok(task('chorus.play').includes('source'));
    assert.ok(task('chorus.vibrato').includes('mix'));
    assert.ok(task('chorus.delay').includes('delay'));
    assert.ok(task('chorus.depth').includes('depth'));
    assert.ok(task('chorus.fast').includes('rate'));
    assert.ok(task('chorus.back').includes('rate') && task('chorus.back').includes('depth'));
  });
  it('every anchor, hide and introduce names a real key, readout or spot on this page', () => {
    for (const s of walk.steps) for (const a of [...asList(s.anchor), ...asList(s.noticeAnchor)]) assert.ok(valid.has(a), `${s.id}: ${a}`);
    for (const c of walk.tour) for (const a of [...asList(c.anchor), ...(c.introduces ?? []), ...(c.hide ?? [])]) assert.ok(valid.has(a), `${c.id}: ${a}`);
    for (const a of walk.introduces) assert.ok(valid.has(a), a);
    assert.ok(!valid.has('lane:depth') && !valid.has('bezel:delay'), 'no lane for a choice key, no DELAY readout');
  });
  it('every DO step has a done rule; every value equals a real chip value exactly, or sits in the slider’s range', () => {
    for (const s of walk.steps) {
      assert.ok(s.done, `${s.id}: a DO with no done rule`);
      for (const r of E.ruleLeaves(s.done as Rule)) {
        if ('state' in r) {
          assert.ok(['playing', 'source'].includes(r.state), `${s.id}: ${r.state}`);
          if (r.state === 'source') assert.equal(String(r.eq), 'sine', `${s.id}: source ${r.eq}`);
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
  it('RATE: each target accepts exactly the slider values the words name (0.50 Hz; 3.00 Hz, the slider’s end)', () => {
    const accepts = (r: Rule) => RATE_GRID.filter((v) => E.leafHolds(r, { rate: v }));
    const leaves = (id: string) => E.ruleLeaves(step(id).done as Rule).filter((r: Rule) => 'param' in r && r.param === 'rate') as Rule[];
    assert.deepEqual(STEP_IDS.map((id) => leaves(id).map((l) => accepts(l))), [[[0.5]], [[0.5]], [[0.5]], [[0.5]], [[3]], [[0.5]]]);
    // The band is near 0.50 Hz with tol 0.004: 0.496 … 0.504.
    assert.deepEqual(E.nearBand({ near: 0.5, tol: 0.004 }), [0.496, 0.504]);
  });
  it('no step waits on NEXT on a phone: every NOTICE is on the display (no needsSound)', () => {
    assert.deepEqual(walk.steps.filter((s) => s.needsSound).map((s) => s.id), []);
    assert.deepEqual((LAB_LESSONS.chorus.steps ?? []).filter((s: { needsSound?: boolean }) => s.needsSound).length, 0);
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
      assert.doesNotMatch(t.text, /\bcolour|\bgrey\b|\bbehaviour|\bcentre\b|\bmetre\b/i, t.id);
      assert.doesNotMatch(t.text, CONDITIONAL, `${t.id}: ${t.text}`);
    }
    for (const t of allTexts().filter((x) => !/\.(do|notice|why)$/.test(x.id))) assert.doesNotMatch(t.text, /\byour\b/i, t.id);
  });
  it('every minus sign is the page’s (U+2212), never a hyphen before a number', () => {
    for (const t of allTexts()) assert.doesNotMatch(t.text, /(^|[\s(])-\d/, `${t.id}: ${t.text}`);
  });
  it('rule 58: plain words, never slang for what the chorus does; no arrows; whole sentences', () => {
    for (const t of allTexts()) {
      assert.doesNotMatch(t.text, /\bburst\b/i, t.id);
      assert.doesNotMatch(t.text, /\b(hit|hits|tail|duck|ducks|clamp|clamps|slam|squash|squashes|chop|chops|kill|kills|crush|crushes|smash|brickwall|pump|pumps|seasick|warble|warbles)\b/i, `${t.id}: ${t.text}`);
      assert.doesNotMatch(t.text, /[▸▶→←↑↓]/, t.id);
      if (t.text) assert.match(t.text.trim(), /[.!?]$/, `${t.id}: not a whole sentence: ${t.text}`);
    }
  });
  it('rule 74 (owner 2026-12-06: "what that means to the AUDIO!"): every line that says what is shown also says what is heard', () => {
    for (const t of allTexts()) {
      if (!/shown/.test(t.text)) continue;
      assert.match(t.text, /heard|sounds?|lower in volume|louder|quieter/, `${t.id}: a picture with no sound: ${t.text}`);
    }
    assert.match(step('chorus.fast').notice, /PITCH BEND PEAK reads \d+ cents: the copy sounds far out of tune\. On OUT, the copy slides too fast to follow, shown as several faint lines\./);
  });
  it('rule 56: no location words for a part the card lights ("on the right", "at the top of the graph", "below")', () => {
    const WHERE = /\b(on the (left|right)|at the (top|bottom)|above|below|underneath)\b/i;
    for (const c of walk.tour) assert.doesNotMatch(c.line.replace(/the play button at the top/g, ''), WHERE, c.id);
    for (const s of walk.steps) for (const t of [s.do, s.notice]) assert.doesNotMatch(t.replace(/the play button at the top/g, ''), WHERE, s.id);
  });
  it('the walk’s own lines never point at a LAB NOTES part (it sits under the card)', () => {
    for (const t of allTexts()) assert.doesNotMatch(t.text, /LAB NOTES|DESIGNED RESPONSE|caption|notch/i, t.id);
  });
  it('nothing on the display is slowed any more: no "LFO SLOWED", no slowed LFO, anywhere the chorus speaks or draws', () => {
    for (const t of allTexts()) assert.doesNotMatch(t.text, /slowed|LFO/i, t.id);
    const sources: [string, string][] = [
      ['src/screens/lab/fxAnim.tsx', read('src/screens/lab/fxAnim.tsx')],
      ['src/screens/lab/chorusScope.ts', read('src/screens/lab/chorusScope.ts')],
      ['src/screens/lab/walks/chorusWalk.ts', code('src/screens/lab/walks/chorusWalk.ts')],
      ['src/screens/lab/chorusScreenGuides.ts', code('src/screens/lab/chorusScreenGuides.ts')],
      ['content.ts chorus block', CHORUS_LESSON],
    ];
    for (const [name, text] of sources) {
      assert.doesNotMatch(text, /chorusLfoVisHz|chorusLfoSlowed|chorusPeakSlideMsPerS|CHORUS_SLIP_CAP|lfoSlowed|lfoVisHz/, name);
      assert.doesNotMatch(text.replace(/the old "LFO SLOWED" note is gone|said LFO SLOWED, so RATE stopped showing|the old "LFO SLOWED" slowed/g, ''), /LFO SLOWED/, name);
    }
  });
  it('RATCHET (rule 41): the walk lights the drawing’s own named spots, never glass fractions', () => {
    assert.equal(walk.glass, undefined, 'no glass boxes: they drift on other screen sizes');
    assert.deepEqual(CHORUS_SPOTS, ['chorus.wave', 'chorus.in', 'chorus.out', 'chorus.graph', 'chorus.pitch', 'chorus.note']);
    const all = [...walk.tour.flatMap((c) => [...asList(c.anchor), ...(c.hide ?? [])]), ...walk.steps.flatMap((s) => [...asList(s.anchor), ...asList(s.noticeAnchor)])];
    for (const a of all) assert.doesNotMatch(a, /^glass:/, a);
    for (const a of all.filter((x) => /^chorus\./.test(x))) assert.ok(CHORUS_SPOTS.includes(a), `${a} is not registered`);
    // Each spot is a View the drawing measures (a ref on a real box).
    for (const r of ['waveRef', 'inRef', 'outRef', 'graphRef', 'pitchRef', 'noteRef']) assert.match(FLOW, new RegExp(`<View ref=\\{${r}\\} collapsable=\\{false\\}`), r);
  });
});

describe('3. tour: one card per thing on screen, in screen order', () => {
  const controlOf = (a: string) => (a === 'play' ? 'play' : a.replace(/^(key|lane|chip):/, ''));
  const LABEL: Record<string, RegExp> = { rate: /RATE/, depth: /DEPTH/, delay: /DELAY/, mix: /MIX/, src: /SOURCE/, play: /play button/, display: /display/i };
  const word = (a: string) => LABEL[a === 'display' ? 'display' : controlOf(a.replace(/^bezel:/, ''))] ?? /$^/;
  it('every dock key, every readout and the display is introduced, each by a card that names it', () => {
    const need = ['display', 'play', 'lane:rate', 'key:rate', 'key:depth', 'key:delay', 'key:mix', 'key:src', ...BEZEL.map((b) => `bezel:${b}`)];
    assert.deepEqual([...walk.introduces].sort(), [...need].sort());
    for (const a of walk.introduces) {
      const ok = walk.tour.some((c) => (c.introduces ?? []).includes(a) && word(a).test(c.line));
      assert.ok(ok, `${a}: no card names it`);
    }
  });
  it('screen order: the scope and its lines, the COPY DELAY graph and its numbers, the readouts, then one card per dock control in dock order, then play', () => {
    assert.deepEqual(walk.tour.map((c) => c.id), TOUR_IDS);
    const cards = walk.tour.filter((c) => (c.introduces ?? []).some((a) => /^(key:|lane:|play$)/.test(a)));
    assert.deepEqual(cards.map((c) => controlOf((c.introduces ?? [])[0])), ['rate', 'depth', 'delay', 'mix', 'src', 'play']);
    for (const c of walk.tour) {
      assert.ok(!asList(c.anchor).includes('dock'), c.id);
      const controls = [...new Set((c.introduces ?? []).filter((a) => /^(key:|lane:|chip:|play$)/.test(a)).map(controlOf))];
      assert.ok(controls.length <= 1, `${c.id} introduces ${controls.length} controls`);
    }
  });
  it('RATCHET: RATE’s key and slider are ONE card that pulses the slider; no two cards in a row ask for the same action', () => {
    const ra = walk.tour.filter((c) => (c.introduces ?? []).some((a) => controlOf(a) === 'rate'));
    assert.equal(ra.length, 1);
    assert.deepEqual([...(ra[0].introduces ?? [])].sort(), ['key:rate', 'lane:rate']);
    assert.deepEqual(ra[0].tapTargets, ['lane:rate']);
    assert.doesNotMatch(ra[0].line, /Tap RATE/, 'RATE is already on the slider');
    assert.match(SCREEN, /initialParam: faderParam \? String\(faderParam\.paramId\) : '',/);
    const action = (c: (typeof walk.tour)[number]) => [...new Set((c.tapTargets ?? []).map(controlOf))].sort().join('|');
    for (let i = 1; i < walk.tour.length; i++) {
      const a = action(walk.tour[i - 1]);
      if (a) assert.notEqual(action(walk.tour[i]), a, `${walk.tour[i - 1].id} → ${walk.tour[i].id}`);
    }
  });
  it('the connection: each control card lights its readout (where it has one) and the part of the display it changes', () => {
    const lit = (id: string) => asList(tour(id).anchor) as string[];
    assert.ok(lit('rate').includes('bezel:rate') && lit('rate').includes('chorus.graph'), 'RATE → RATE and the COPY DELAY graph');
    assert.ok(lit('depth').includes('bezel:depth') && lit('depth').includes('chorus.graph'), 'DEPTH → DEPTH and the graph');
    assert.ok(lit('delay').includes('chorus.graph'), 'DELAY → the graph (it has no readout)');
    assert.ok(lit('mix').includes('bezel:mix') && lit('mix').includes('chorus.out'), 'MIX → MIX and OUT');
    assert.ok(lit('src').includes('chorus.in') && lit('src').includes('chorus.note'), 'SOURCE → IN and the note');
    assert.ok(lit('play').includes('chorus.in') && lit('play').includes('chorus.out'), 'PLAY → IN and OUT');
    for (const s of walk.steps) assert.ok(asList(s.anchor).some((a) => /^chorus\./.test(a)), `${s.id}: no part of the display`);
  });
  it('RATCHET (rule 65): every control or part a line names is lit with it', () => {
    const NAMED: [RegExp, string[]][] = [
      [/\bCOPY DELAY\b/, ['chorus.graph']],
      [/\bblue numbers\b/, ['chorus.graph']],
      [/\bPITCH BEND PEAK\b/, ['chorus.pitch', 'chorus.graph']],
      [/\bbold line\b/, ['chorus.out', 'chorus.wave']],
      [/\bblue (line|copy)\b/, ['chorus.out', 'chorus.wave']],
      [/\bgray line\b/, ['chorus.wave', 'chorus.in', 'chorus.out']],
      [/\bon OUT\b|\bOn OUT\b/, ['chorus.out', 'chorus.wave']],
      [/\bits label\b|\bnote reads\b/, ['chorus.note']],
    ];
    const check = (id: string, text: string, lit: string[]) => {
      for (const [re, any] of NAMED) if (re.test(text)) assert.ok(any.some((a) => lit.includes(a)), `${id}: names ${re} but lights ${lit.join(', ')}`);
    };
    for (const c of walk.tour.filter((x) => x.id !== 'readouts')) check(`tour.${c.id}`, c.line, asList(c.anchor) as string[]);
    for (const s of walk.steps) check(`${s.id}.notice`, s.notice, asList(s.noticeAnchor ?? s.anchor) as string[]);
  });
  it('a NOTICE lights only the drawing, and a setting readout where it names one (nothing here is measured)', () => {
    for (const s of walk.steps) {
      const n = asList(s.noticeAnchor ?? s.anchor) as string[];
      assert.ok(n.some((a) => /^chorus\./.test(a)), `${s.id}: no part of the drawing`);
      assert.ok(n.every((a) => /^chorus\.(wave|in|out|graph|pitch|note)$|^bezel:(rate|depth|mix)$/.test(a)), `${s.id}: ${n.join(', ')}`);
    }
  });
  it('touch lights: play and the source light their own key and what they change; every control lights the display', () => {
    assert.equal(TO.paramControl(walk, 'source'), 'src');
    assert.equal(TO.paramControl(walk, 'playing'), 'play');
    for (const c of ['lane:rate', 'key:rate', 'key:depth', 'key:delay', 'key:mix', 'key:src', 'play']) {
      assert.ok(TO.watchSpots(walk, c).some((a: string) => /^chorus\./.test(a)), `${c}: no watch spot on the display`);
    }
    assert.deepEqual(TO.watchSpots(walk, 'key:depth'), ['bezel:depth', 'chorus.graph']);
  });
});

describe('3b. one thing at a time (rule 40), each new thing explained the first time it is seen (rule 62)', () => {
  it('the scope cards light only the scope and hide the COPY DELAY graph, until the graph’s own card', () => {
    assert.equal(tour('display').anchor, 'chorus.wave');
    assert.equal(tour('copy').anchor, 'chorus.out');
    assert.equal(tour('mixline').anchor, 'chorus.out');
    assert.equal(tour('stereo').anchor, 'chorus.out');
    for (const id of ['display', 'copy', 'mixline', 'stereo']) assert.deepEqual(tour(id).hide, ['chorus.graph'], id);
    assert.equal(tour('graph').anchor, 'chorus.graph');
    for (const c of walk.tour.slice(4)) assert.equal(c.hide, undefined, `${c.id}: hides nothing`);
  });
  it('rule 55: the reference point before the change: the original before the copy, the copy before the mix, the delay before its range, the bend before its unit', () => {
    const at = (id: string) => walk.tour.findIndex((c) => c.id === id);
    for (let i = 1; i < 8; i++) assert.ok(at(TOUR_IDS[i - 1]) < at(TOUR_IDS[i]));
    assert.match(tour('display').line, /The gray line is the original sound\. The original sound is drawn again, fainter, on OUT, so you can compare it with the two new lines there\./);
    assert.match(tour('graph').line, /in ms \(milliseconds: thousandths of a second\), over the last 4 seconds\. Higher is later\./);
  });
  it('rule 54: the cards say the sound AND the picture', () => {
    assert.match(tour('mixline').line, /The MIX gets taller and louder when the copy lines up with the gray line, and shorter and quieter when the two are opposite\./);
    assert.match(tour('pitch').line, /While the delay gets shorter, the copy sounds higher; while it gets longer, lower\./);
    assert.match(tour('cents').line, /Mixed with the original, a small bend sounds like a second player\. A big bend sounds out of tune\./);
    assert.match(tour('stereo').line, /the two copies swing at different moments\. That difference between the two ears is what sounds wide\./);
  });
  it('each new thing is explained the first time it is seen: the COPY, the MIX, cents and the semitone', () => {
    const firstWith = (re: RegExp) => walk.tour.find((c) => re.test(c.line))!;
    assert.match(firstWith(/\bCOPY\b/).line, /The blue line is the COPY: the original sound played a little late\./);
    assert.match(firstWith(/\bMIX\b/).line, /The bold line is the MIX:/);
    assert.match(firstWith(/\bcents\b/).line, /100 cents is one semitone: the step from one piano key to the next\./);
    assert.equal(firstWith(/\bcents\b/).id, 'cents');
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
    rate: /RATE/, depth: /DEPTH/, delay: /DELAY/, mix: /MIX/,
    src: /SOURCE|SINE 440 Hz|PINK NOISE/, play: /play button|\bPlay\b/, guideMe: /GUIDE ME/, info: /ⓘ/,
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
  it('RATE holds the slider lane from the start (the page’s only slider): a step pulses the slider itself, never RATE’s key first', () => {
    // RATE's key has no row of settings, so a pulse on it would stay until the value is right, and the
    // slider the words name ("drag the RATE slider") would never pulse. The Limiter and Gate do the same
    // with their slider (lane:ceiling, lane:thresh).
    for (const s of walk.steps) assert.ok(!(s.tapTargets ?? []).includes('key:rate'), `${s.id}: key:rate pulses instead of the RATE slider`);
    for (const r of [...walk.steps.flatMap((s) => s.requires ?? []), ...walk.tour.flatMap((c) => c.requires ?? [])]) assert.ok(!(r.tap ?? []).includes('key:rate'), `restore "${r.restore}": key:rate`);
    for (const s of walk.steps) assert.equal(TT.laneHintFor(walk, { kind: 'do', at: 0, step: s, n: 1 } as Parameters<typeof TT.laneHintFor>[1], 'rate', { ...START, rate: 1 }), null, s.id);
  });
  it('the tour cards pulse their own key; the steps pulse key → chip → next key, the kept values first', () => {
    for (const c of walk.tour.filter((x) => ['rate', 'depth', 'delay', 'mix', 'src', 'play'].includes(x.id))) assert.deepEqual(c.tapTargets, (c.introduces ?? []).slice(0, 1), c.id);
    for (const c of walk.tour.filter((x) => !['rate', 'depth', 'delay', 'mix', 'src', 'play'].includes(x.id))) assert.equal(c.tapTargets, undefined, c.id);
    assert.deepEqual(step('chorus.play').tapTargets, ['lane:rate', 'key:depth', 'chip:depth', 'key:delay', 'chip:delay', 'key:mix', 'chip:mix', 'key:src', 'chip:src', 'play']);
    assert.deepEqual(step('chorus.vibrato').tapTargets, ['lane:rate', 'key:mix', 'chip:mix']);
    assert.deepEqual(step('chorus.delay').tapTargets, ['lane:rate', 'key:depth', 'chip:depth', 'key:delay', 'chip:delay']);
    assert.deepEqual(step('chorus.depth').tapTargets, ['lane:rate', 'key:depth', 'chip:depth']);
    assert.deepEqual(step('chorus.fast').tapTargets, ['key:depth', 'chip:depth', 'lane:rate']);
    assert.deepEqual(step('chorus.back').tapTargets, ['lane:rate', 'key:depth', 'chip:depth']);
  });
  const now = (id: string, st: State, tray: string | null = null, blocked?: Record<string, string>) => {
    const s = step(id);
    return TT.pulseTargets(s.tapTargets!, { walk, rule: s.done, keep: (s.keep ?? []).map((k) => k.rule), state: { ...START, ...st }, used: new Set<string>(), tray, blocked }, () => true);
  };
  it('the pulse walks the DO one target at a time; a blocked play button (the web) never pulses', () => {
    // Step 1 from the start settings: SINE 440 Hz is already picked, so play alone pulses.
    assert.deepEqual(now('chorus.play', {}), ['play']);
    assert.deepEqual(now('chorus.play', { source: 'pink' }), ['key:src']);
    assert.deepEqual(now('chorus.play', { source: 'pink' }, 'src'), ['chip:src']);
    assert.deepEqual(now('chorus.play', { rate: 1 }), ['lane:rate'], 'a moved RATE pulses its slider first');
    assert.deepEqual(now('chorus.play', { depth: 1 }), ['key:depth']);
    assert.deepEqual(now('chorus.play', { depth: 1 }, 'depth'), ['chip:depth']);
    assert.deepEqual(now('chorus.play', { delay: 35 }), ['key:delay']);
    assert.deepEqual(now('chorus.play', { mix: 1 }), ['key:mix']);
    // Step 2 after step 1: MIX; with RATE moved, the slider first (its keep).
    assert.deepEqual(now('chorus.vibrato', {}), ['key:mix']);
    assert.deepEqual(now('chorus.vibrato', {}, 'mix'), ['chip:mix']);
    assert.deepEqual(now('chorus.vibrato', { rate: 1 }), ['lane:rate']);
    // Step 3 after step 2: DELAY and its row; DEPTH first while it is off CLASSIC.
    assert.deepEqual(now('chorus.delay', {}), ['key:delay']);
    assert.deepEqual(now('chorus.delay', {}, 'delay'), ['chip:delay']);
    assert.deepEqual(now('chorus.delay', { depth: 1 }), ['key:depth']);
    // Step 4 after step 3 (DELAY 15): DEPTH.
    assert.deepEqual(now('chorus.depth', { delay: 15 }), ['key:depth']);
    // Step 5 after step 4 (DEEP): the RATE slider; with DEPTH moved, DEPTH first (its keep).
    assert.deepEqual(now('chorus.fast', { delay: 15, depth: 1 }), ['lane:rate']);
    assert.deepEqual(now('chorus.fast', { delay: 15, depth: 0.5 }), ['key:depth']);
    // Step 6 after step 5 (DEEP, 3.00 Hz): the slider, then DEPTH.
    assert.deepEqual(now('chorus.back', { delay: 15, depth: 1, rate: 3 }), ['lane:rate']);
    assert.deepEqual(now('chorus.back', { delay: 15, depth: 1, rate: 0.5 }), ['key:depth']);
    assert.deepEqual(now('chorus.play', { rate: 1 }, null, { playing: 'web' }), ['lane:rate']);
    assert.deepEqual(now('chorus.play', {}, null, { playing: 'web' }), []);
  });
});

describe('5. the text is always true for what is on screen', () => {
  it('every step and card declares what its words need (an empty list = checked, needs nothing)', () => {
    for (const s of walk.steps) assert.ok(Array.isArray(s.requires), s.id);
    for (const c of walk.tour) assert.ok(Array.isArray(c.requires), c.id);
  });
  const has = (s: Step, rule: object) => (s.requires ?? []).some((r) => JSON.stringify(r.rule) === JSON.stringify(rule));
  const kept = (s: Step) => (s.keep ?? []).map((k) => JSON.stringify(k.rule));
  const K = {
    rate050: JSON.stringify({ param: 'rate', near: 0.5, tol: 0.004 }),
    classic: JSON.stringify({ param: 'depth', eq: 0.5 }),
    deep: JSON.stringify({ param: 'depth', eq: 1 }),
    delay20: JSON.stringify({ param: 'delay', eq: 20 }),
    mix50: JSON.stringify({ param: 'mix', eq: 0.5 }),
  };
  it('RATCHET (owner 2026-12-04): only step 1, whose DO says to press play, needs it; no step asks for it with a "First, …" line', () => {
    const hasPlaying = (s: Step) => E.ruleLeaves(F.stepRule(s) as Rule).some((r: Rule) => 'state' in r && r.state === 'playing');
    for (const s of walk.steps) assert.equal(hasPlaying(s), s.id === 'chorus.play', `${s.id}: play only where the DO asks for it`);
    for (const s of walk.steps) assert.ok(!(s.requires ?? []).some((r) => E.ruleParams(r.rule).includes('playing')), `${s.id}: no play requirement`);
    for (const s of walk.steps) assert.ok(!(s.keep ?? []).some((k) => /play button/.test(k.hint)), `${s.id}: no "First, tap the play button" line`);
  });
  it('step 1 picks the SINE itself; step 3’s WHY ("a steady tone like this one") needs it; no other step depends on the source', () => {
    assert.ok(E.ruleLeaves(step('chorus.play').done as Rule).some((r: Rule) => 'state' in r && r.state === 'source' && r.eq === 'sine'));
    assert.ok(has(step('chorus.delay'), { state: 'source', eq: 'sine' }));
    for (const id of ['chorus.vibrato', 'chorus.depth', 'chorus.fast', 'chorus.back']) {
      assert.ok(!E.ruleLeaves(F.stepRule(step(id)) as Rule).some((r: Rule) => 'state' in r && r.state === 'source'), id);
    }
    assert.match(step('chorus.delay').why, /On a steady tone like this one/);
  });
  it('each NOTICE’s numbers hold only at the other controls’ values: kept (asked for only while off) and part of the done rule', () => {
    // Step 1: 17.0 to 23.0 ms holds at DELAY 20 and CLASSIC; the copy is followed by eye at 0.50 Hz; the bold line moves at MIX 50%.
    assert.deepEqual(kept(step('chorus.play')), [K.rate050, K.classic, K.delay20, K.mix50]);
    // Step 2: the bold line's height can be followed while the copy is one crisp line.
    assert.deepEqual(kept(step('chorus.vibrato')), [K.rate050]);
    // Step 3: 32.0–38.0 and 12.0–18.0 hold on CLASSIC, 16 cents at 0.50 Hz.
    assert.deepEqual(kept(step('chorus.delay')), [K.rate050, K.classic]);
    // Step 4: 7 and 33 cents hold at 0.50 Hz.
    assert.deepEqual(kept(step('chorus.depth')), [K.rate050]);
    // Step 5: 208 cents holds on DEEP.
    assert.deepEqual(kept(step('chorus.fast')), [K.deep]);
    // Step 6 asks for both its values in its DO.
    assert.equal(step('chorus.back').keep, undefined);
    for (const s of walk.steps) {
      const done = JSON.stringify(s.done);
      for (const k of kept(s)) assert.ok(done.includes(k), `${s.id}: ${k} is kept but not judged`);
    }
    // Step 6's NOTICE ("the bold line gets taller and shorter") needs the original in the mix.
    assert.deepEqual(step('chorus.back').requires!.map((r) => r.rule), [CHORUS_NEEDS.mixUnder100.rule]);
  });
  it('RATCHET: no step asks for a pick that is already set when the step before it ends (from the opening values; step 1’s source is its own pick)', () => {
    let s: State = { ...START, playing: true };
    for (const id of STEP_IDS.slice(1)) {
      const st = step(id);
      const keep = new Set(kept(st));
      const task = E.ruleLeaves(st.done as Rule).filter((r: Rule) => 'param' in r && !keep.has(JSON.stringify(r))) as (Rule & { param: string })[];
      const seen = new Set<string>();
      for (const leaf of task) {
        if (seen.has(leaf.param)) continue;
        seen.add(leaf.param);
        assert.ok(!E.leafHolds(leaf, s), `${id}: asks for ${leaf.param} ${JSON.stringify(leaf)}, already set`);
      }
      for (const leaf of task) {
        const l = leaf as unknown as Record<string, number>;
        s = { ...s, [leaf.param]: l.eq ?? l.near ?? l.show };
      }
    }
    assert.deepEqual(s, { ...START, playing: true, rate: 0.5, depth: 0.5, delay: 15, mix: 0.5 });
  });
  it('RATCHET: a step’s `requires` never names a value the NEXT step’s card asks to change, unless the engine drops it in the hand-off', () => {
    for (let i = 0; i + 1 < walk.steps.length; i++) {
      const s = walk.steps[i];
      const nx = walk.steps[i + 1];
      for (const r of s.requires ?? []) {
        const breaks = RQ.nextTaskBreaks(r, nx);
        const view = { kind: 'do', at: 0, step: nx, n: i + 2, notice: { step: s, n: i + 1, done: true } } as View;
        if (breaks) assert.ok(!RQ.noticeRequires(view).includes(r), `${s.id}: ${r.restore}`);
      }
    }
  });
  it('the Tour: the COPY and MIX cards need a slow RATE (one crisp copy); the MIX card needs MIX under 100%; every other card needs nothing', () => {
    const v = (id: string) => ({ kind: 'tour', at: 2, card: tour(id), first: false }) as View;
    const slow = 'To follow the copy by eye, drag the RATE slider to 0.50 Hz (hertz).';
    for (const id of ['copy', 'mixline']) {
      for (const rate of [0.1, 0.5, 0.7]) assert.equal(RQ.viewRestore(v(id), { ...START, rate }), null, `${id} at ${rate} Hz`);
      for (const rate of [0.71, 1, 3]) {
        const r = RQ.viewRestore(v(id), { ...START, rate });
        assert.ok(r, `${id} at ${rate} Hz`);
        assert.deepEqual(r.lines, [slow], id);
      }
      // PINK NOISE draws its 440 Hz part the same way: the cards hold there too.
      assert.equal(RQ.viewRestore(v(id), { ...START, source: 'pink' }), null, id);
    }
    assert.equal(RQ.viewRestore(v('copy'), { ...START, mix: 1 }), null, 'the copy slides at any MIX');
    assert.deepEqual(RQ.viewRestore(v('mixline'), { ...START, mix: 1 })!.lines, [CHORUS_NEEDS.mixUnder100.restore]);
    assert.deepEqual(RQ.viewRestore(v('mixline'), { ...START, mix: 1 })!.tap, ['key:mix', 'chip:mix']);
    for (const c of walk.tour.filter((x) => !['copy', 'mixline'].includes(x.id))) assert.deepEqual(c.requires, [], c.id);
    for (const c of walk.tour) assert.equal(c.nextRequires, undefined, c.id);
  });
  it('the "First, …" lines: each kept value, in dock order; with all met, the DO alone; later steps say "Next, …" (owner 2026-12-04)', () => {
    assert.deepEqual(RQ.stepDoNow(step('chorus.play'), START).lead, []);
    // Step 1's DO picks the source itself, so the source never leads it; a moved value does.
    const one = RQ.stepDoNow(step('chorus.play'), { ...START, source: 'pink', rate: 1, depth: 1, delay: 35, mix: 1 });
    assert.deepEqual(one.lead, ['First, drag the RATE slider to 0.50 Hz.', 'Then tap DEPTH if its settings are closed, and pick CLASSIC.', 'Then tap DELAY if its settings are closed, and pick 20 ms.', 'Then tap MIX if its settings are closed, and pick 50%.']);
    assert.equal(one.text, step('chorus.play').do);
    const two = RQ.stepDoNow(step('chorus.vibrato'), { ...START, rate: 1 });
    assert.deepEqual(two.lead, ['First, drag the RATE slider to 0.50 Hz.']);
    assert.deepEqual(RQ.leadForStep(two.lead, 2), ['Next, drag the RATE slider to 0.50 Hz.']);
    const five = RQ.stepDoNow(step('chorus.fast'), { ...START, depth: 0.5 });
    assert.deepEqual(RQ.leadForStep(five.lead, 5), ['Next, tap DEPTH if its settings are closed, and pick DEEP.']);
    assert.equal(RQ.leadForStep(one.lead, 1)[0].slice(0, 7), 'First, ');
    for (const s of walk.steps) for (const k of s.keep ?? []) assert.match(k.hint, /^First, /, `${s.id}: authored as "First, …" (the engine says "Next, …" after step 1)`);
    // Step 3 on the wrong source: the SINE leads, its own controls pulse first.
    const three = RQ.stepDoNow(step('chorus.delay'), { ...START, source: 'pink' });
    assert.equal(three.lead.length, 1);
    assert.deepEqual(three.tap, ['key:src', 'chip:src']);
  });
  it('a step’s precondition leads its DO as ONE instruction: "First, …" is one sentence that says what to tap (as the Limiter’s "First, to see …, tap SOURCE and pick …")', () => {
    for (const s of walk.steps) {
      for (const r of s.requires ?? []) {
        const line = RQ.stepDoNow(s, { ...START, ...Object.fromEntries(E.ruleLeaves(r.rule).map((l: Rule) => ('state' in l ? [l.state, 'pink'] : [(l as { param: string }).param, 1]))) }).lead[0];
        assert.ok(line, `${s.id}: ${r.restore} never leads`);
        assert.equal(line.split(/(?<=[.!?])\s+/).length, 1, `${s.id}: "${line}" is not one instruction`);
        assert.match(line, /\b(tap|drag|pick)\b/i, `${s.id}: "${line}"`);
      }
    }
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
  it('the restore line replaces a NOTICE that is no longer true, then the NOTICE comes back', () => {
    // Step 6's NOTICE on the end card: MIX moved to 100% afterwards gets the restore line.
    const free = { kind: 'free' as const, at: 40, notice: { step: step('chorus.back'), n: 6, done: true } } as View;
    assert.equal(RQ.viewRestore(free, { ...START }), null);
    const r = RQ.viewRestore(free, { ...START, mix: 1 });
    assert.ok(r);
    assert.equal(r.where, 'notice');
    assert.deepEqual(r.lines, [CHORUS_NEEDS.mixUnder100.restore]);
    assert.deepEqual(r.tap, ['key:mix', 'chip:mix']);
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
    assert.equal(n(), 2, 'SINE 440 Hz at the opening values is the start: play alone does step 1');
    go({ playing: false });
    // 2 · MIX 100% = VIBRATO, then 50%
    go({ mix: 1 });
    assert.equal(n(), 2, '100% alone is not the task');
    go({ mix: 0.5 });
    assert.equal(n(), 3);
    // 3 · DELAY 35, then 15
    go({ delay: 35 });
    assert.equal(n(), 3);
    go({ delay: 15 });
    assert.equal(n(), 4);
    // 4 · DEPTH SUBTLE, then DEEP
    go({ depth: 0.2 });
    assert.equal(n(), 4);
    go({ depth: 1 });
    assert.equal(n(), 5);
    // 5 · RATE all the way up
    go({ rate: 2 });
    assert.equal(n(), 5, '2.00 Hz is not the end of the slider');
    go({ rate: 3 });
    assert.equal(n(), 6);
    // 6 · RATE back to 0.50 Hz, then CLASSIC
    go({ rate: 0.5 });
    assert.equal(n(), 6, 'RATE alone is not the task');
    go({ depth: 0.5 });
    assert.equal(kind(), 'free');
  });
  it('steps 2 to 6 complete with the sound STOPPED (rule 65: without the play button)', () => {
    const { go, n, kind } = runner('chorus.vibrato', { ...START, playing: false });
    for (const o of [{ mix: 1 }, { mix: 0.5 }, { delay: 35 }, { delay: 15 }, { depth: 0.2 }, { depth: 1 }] as State[]) go(o);
    assert.equal(n(), 5);
    for (const o of [{ rate: 3 }, { rate: 0.5 }, { depth: 0.5 }] as State[]) go(o);
    assert.equal(kind(), 'free');
  });
  it('WAY 2: controls left wrong. Each step asks for what its NOTICE needs first, and does not count until it holds', () => {
    // Step 2 entered with RATE moved: MIX 100% then 50% does not count at 1.00 Hz.
    const two = runner('chorus.vibrato', { ...START, rate: 1 });
    two.go({ mix: 1 });
    two.go({ mix: 0.5 });
    assert.equal(two.n(), 2, 'not done: at 1.00 Hz the copy is not one crisp line');
    assert.deepEqual(RQ.stepDoNow(step('chorus.vibrato'), two.state()).lead, ['First, drag the RATE slider to 0.50 Hz.']);
    two.go({ rate: 0.5 });
    two.go({ mix: 1 });
    two.go({ mix: 0.5 });
    assert.equal(two.n(), 3);
    // Step 3 entered on PINK NOISE: the DELAY steps count only on the SINE.
    const three = runner('chorus.delay', { ...START, source: 'pink' });
    three.go({ delay: 35 });
    three.go({ delay: 15 });
    assert.equal(three.n(), 3, 'not done: its WHY is about the steady tone');
    three.go({ source: 'sine' });
    three.go({ delay: 35 });
    three.go({ delay: 15 });
    assert.equal(three.n(), 4);
    // Step 5 entered with DEPTH on CLASSIC: 3.00 Hz alone is not enough (208 cents is DEEP's).
    const five = runner('chorus.fast', { ...START, depth: 0.5 });
    five.go({ rate: 3 });
    assert.equal(five.n(), 5);
    five.go({ depth: 1 });
    assert.equal(five.n(), 6);
    // Step 6 entered with MIX at 100%: the bold line keeps one height, so it does not count until MIX is under 100%.
    const six = runner('chorus.back', { ...START, depth: 1, rate: 3, mix: 1 });
    six.go({ rate: 0.5 });
    six.go({ depth: 0.5 });
    assert.equal(six.n(), 6);
    six.go({ mix: 0.5 });
    assert.equal(six.kind(), 'free');
  });
  it('step 5 (RATE): the slider is judged when the finger lifts, then the 1 s beat', () => {
    let s: State = { ...START, delay: 15, depth: 1 };
    const r = F.createWalkRunner(walk, s, at('chorus.fast'), { deferDone: true });
    const g = SG.createDoneGate(() => r);
    const feed = (o: State, dragging: boolean, t: number) => {
      s = { ...s, ...o };
      return g.change(s, dragging, t);
    };
    assert.equal(feed({ rate: 3 }, true, 0), 'held', 'never mid-drag');
    assert.equal(feed({}, false, 10), 'done');
    assert.equal(g.tick(1009), false);
    assert.equal(g.tick(1010), true);
    assert.equal((r.view() as V).n, 6);
  });
  it('the web (play blocked): only step 1 has a blocked reason, so NEXT stands in there and nowhere else', () => {
    const blocked = { playing: 'The effect audio can’t play on the web.' };
    assert.deepEqual(walk.steps.filter((s) => RQ.stepBlockedReason(s, blocked)).map((s) => s.id), ['chorus.play']);
  });
  it('Show me: every step but the first (only the student presses play), each in the order of its words', () => {
    const setters = Object.fromEntries([...PARAMS.map((p) => p.name), 'source'].map((n) => [n, { set: () => {} }]));
    assert.deepEqual(walk.steps.filter((s) => s.done && E.ruleShowable(s.done, setters)).map((s) => s.id), STEP_IDS.slice(1));
    assert.deepEqual(E.showMePlan(step('chorus.vibrato').done as Rule, START), [{ param: 'mix', value: 1 }, { param: 'mix', value: 0.5 }]);
    assert.deepEqual(E.showMePlan(step('chorus.delay').done as Rule, START), [{ param: 'delay', value: 35 }, { param: 'delay', value: 15 }]);
    assert.deepEqual(E.showMePlan(step('chorus.depth').done as Rule, { ...START, delay: 15 }), [{ param: 'depth', value: 0.2 }, { param: 'depth', value: 1 }]);
    assert.deepEqual(E.showMePlan(step('chorus.fast').done as Rule, { ...START, delay: 15, depth: 1 }), [{ param: 'rate', value: 3 }]);
    assert.deepEqual(E.showMePlan(step('chorus.back').done as Rule, { ...START, delay: 15, depth: 1, rate: 3 }), [{ param: 'rate', value: 0.5 }, { param: 'depth', value: 0.5 }]);
  });
  it('the guide ends by saying where to go next, by an on-screen name (owner 2026-12-04)', () => {
    assert.equal(walk.endNext, 'Next: the CHECK tab has four questions on what you learned.');
    const checks = code('src/features/lab/understandingChecks.ts');
    const cho = checks.slice(checks.indexOf('const CHORUS: readonly Q[]'), checks.indexOf('const FLANGER: readonly Q[]'));
    assert.equal((cho.match(/^\s{4}id: '/gm) ?? []).length, 4);
  });
});

describe('7. words: every instruction names what to tap, what opens, what to pick, exactly as drawn', () => {
  /** Every option label the Chorus page draws. */
  const LABELS = new Set<string>([...CHO.matchAll(/\{ label: '([^']+)', value:/g)].map((m) => m[1]));
  for (const l of ['15 ms', '20 ms', '35 ms', 'SINE 440 Hz', 'PINK NOISE']) LABELS.add(l);
  /** Option-like words in an instruction. */
  const quoted = (t: string): string[] => [...t.matchAll(/100% = VIBRATO|\b\d+%|\b(?:15|20|35) ms\b|SUBTLE|CLASSIC|DEEP|SINE \d+ Hz|PINK NOISE/g)].map((m) => m[0]);
  const texts = () => [
    ...walk.tour.map((c) => ({ id: `tour.${c.id}`, text: c.line, tray: ['depth', 'delay', 'mix', 'src'].includes(c.id) })),
    ...walk.tour.flatMap((c) => (c.requires ?? []).map((r) => ({ id: `tour.${c.id}.restore`, text: r.restore, tray: false }))),
    ...walk.steps.map((s) => ({ id: s.id, text: [...(s.keep ?? []).map((k) => k.hint), s.do].join(' '), tray: false })),
    ...walk.steps.flatMap((s) => (s.requires ?? []).map((r) => ({ id: `${s.id}.restore`, text: r.restore, tray: false }))),
  ];
  it('RATCHET: a tour card that opens a row says so, and says what to pick, every chip of the key', () => {
    for (const t of texts().filter((x) => x.tray)) {
      assert.match(t.text, /\bA row of settings opens\b/, `${t.id}: does not say what opens`);
      assert.match(t.text, /\bPick\b/, `${t.id}: does not say what to pick`);
    }
    assert.match(tour('depth').line, /Tap DEPTH\. A row of settings opens\. Pick SUBTLE, CLASSIC or DEEP: 1\.2, 3 or 6 ms each way\./);
    assert.match(tour('delay').line, /Tap DELAY\. A row of settings opens\. Pick 15 ms, 20 ms or 35 ms\./);
    assert.match(tour('mix').line, /Tap MIX\. A row of settings opens\. Pick 30%, 50% or 100% = VIBRATO: the copy alone, its pitch going up and down\./);
    assert.match(tour('src').line, /Tap SOURCE\. A row of settings opens\. Pick the sound sent IN: SINE 440 Hz \(a pure, steady tone\) or PINK NOISE \(a steady hiss\)\./);
  });
  it('RATCHET: every option label quoted is drawn on the page, character for character (a bare "100%" names the 100% = VIBRATO chip)', () => {
    for (const t of texts()) for (const q of quoted(t.text)) assert.ok(LABELS.has(q) || [...LABELS].some((l) => l.startsWith(`${q} `)), `${t.id}: "${q}" is not a label on the page`);
    for (const l of ['SUBTLE', 'CLASSIC', 'DEEP', '30%', '50%', '100% = VIBRATO', '15 ms', '20 ms', '35 ms']) assert.ok(LABELS.has(l), l);
  });
  it('action → result: the instruction, then (its own sentence) what changes and where to look', () => {
    for (const c of walk.tour.filter((x) => ['rate', 'depth', 'delay', 'mix', 'src'].includes(x.id))) {
      assert.ok(c.line.split(/(?<=\.)\s+/).length >= 2, `${c.id}: the result is its own sentence`);
    }
    assert.match(tour('rate').line, /^RATE sets how many times a second the copy’s pitch goes up and down: 0\.10 to 3\.00 Hz \(hertz\)\. Drag the RATE slider, or tap − and \+\. At a higher RATE the COPY DELAY graph’s swings are closer together\.$/);
    assert.match(tour('depth').line, /DEEP bends the copy’s pitch most: the COPY DELAY line swings farthest\.$/);
    assert.match(tour('delay').line, /A longer DELAY raises the COPY DELAY line; the pitch bend sounds the same\.$/);
    assert.match(tour('mix').line, /At 100% the bold line follows the blue line\.$/);
    assert.match(tour('src').line, /With PINK NOISE the display draws only the 440 Hz part of what you hear\.$/);
  });
  it('the effect described accurately: a copy that runs late, whose delay keeps swinging, which bends its pitch; never an echo', () => {
    assert.equal(walk.walkIntro!.learn, 'How chorus makes one sound seem like two players, and when it goes too far.');
    assert.equal(tour('display').line, 'On the display, the sound goes IN, through CHORUS, and OUT. The gray line is the original sound. The original sound is drawn again, fainter, on OUT, so you can compare it with the two new lines there.');
    assert.equal(tour('copy').line, 'The blue line is the COPY: the original sound played a little late. The copy’s delay keeps changing, so the copy moves back and forth against the gray line: sometimes in step with it, sometimes not.');
    assert.match(tour('pitch').line, /^A changing delay bends the copy’s pitch \(how high or low it sounds\)\./);
    assert.equal(tour('stereo').line, 'This chorus is stereo: each ear gets its own copy, and the two copies swing at different moments. That difference between the two ears is what sounds wide. The display draws the left ear’s sound.');
    for (const t of allTexts()) assert.doesNotMatch(t.text, /comes back|\becho/i, `${t.id}: a chorus is not a delay that repeats`);
  });
  it('the PLAY card says the display is the MODEL: worked out from the settings, so it moves with the sound on or off', () => {
    assert.equal(tour('play').line, 'Tap the play button at the top to hear the chorus; tap it again to stop. The display is worked out from the settings, so it moves with the sound on or off.');
    assert.match(FLOW, />MODEL, NOT MEASURED</);
    // The drawing runs while the page has focus, with the sound on or off.
    assert.match(SCREEN, /<AnimHero model=\{config\.anim!\(values, sources\[sourceIdx\]\)\} active=\{focused\}/);
  });
});

describe('8. the opening card, abbreviations, done lines', () => {
  const PARTS = /[▸▶ⓘ■]|\b(IN|OUT|RATE|DEPTH|DELAY|MIX|SOURCE|SINE|PINK NOISE|CLASSIC|SUBTLE|DEEP|VIBRATO|LFO|CHORUS|COPY|PITCH BEND|GUIDE ME|LAB NOTES|DESIGNED RESPONSE)\b/;
  it('RATCHET: the opening card calms: learn ≤ 90 characters, two sentences, no control or screen-part names', () => {
    const { learn, next } = walk.walkIntro!;
    assert.ok(learn.length <= 90, `${learn.length}`);
    assert.equal(`${learn} ${next}`.split(/(?<=[.!?])\s+/).filter((x) => x.trim()).length, 2);
    assert.doesNotMatch(`${learn} ${next}`, PARTS);
    assert.doesNotMatch(`${learn} ${next}`, /\byour\b/i);
    assert.match(next, /^You’ll set how fast and how far the chorus moves/);
  });
  const map = walk.abbreviations ?? {};
  // "ms" counts wherever it stands ("in ms (milliseconds)" on the graph card is its first use).
  const TOKEN: Record<string, RegExp> = { Hz: /\bHz\b/, ms: /\bms\b/ };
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
  it('the map: Hz, ms (no LFO: the walk never says it)', () => {
    assert.deepEqual(map, { Hz: 'hertz', ms: 'milliseconds' });
  });
  it('RATCHET: the first card that uses each short form writes it out; a restore line, which can show at any time, writes out every short form it uses', () => {
    for (const abbr of Object.keys(map)) {
      const first = inOrder().find((t) => TOKEN[abbr].test(t.text));
      assert.ok(first, `${abbr} is in the map but never used`);
      assert.ok(explained(first.text, abbr), `${abbr} first appears on ${first.id} without (${map[abbr]})`);
    }
    for (const t of restores()) for (const abbr of Object.keys(map)) if (TOKEN[abbr].test(t.text)) assert.ok(explained(t.text, abbr), `${t.id}: ${abbr} not written out: ${t.text}`);
  });
  it('RATCHET: every ALL-CAPS short word (2–5 letters) is a plain word or an on-screen label, or it is in the map', () => {
    // COPY, MIX: the drawing's key; COPY DELAY, PITCH BEND PEAK: the graph's labels; PART OF THE: the note's
    // "440 Hz PART OF THE NOISE"; CHECK: the tab; GUIDE ME STEP BY: the big button.
    const KNOWN = new Set(['IN', 'OUT', 'COPY', 'MIX', 'RATE', 'DEPTH', 'DELAY', 'DEEP', 'SINE', 'PINK', 'NOISE', 'PITCH', 'BEND', 'PEAK', 'PART', 'OF', 'THE', 'NEXT', 'CHECK', 'GUIDE', 'ME', 'STEP', 'BY']);
    const unknown = new Set<string>();
    for (const t of [...inOrder(), ...restores(), { id: 'end', text: walk.endNext ?? '' }]) for (const m of t.text.matchAll(/\b[A-Z]{2,5}\b/g)) if (!KNOWN.has(m[0]) && !(m[0] in map)) unknown.add(m[0]);
    assert.deepEqual([...unknown], []);
    for (const l of ['COPY', 'MIX', 'COPY DELAY', 'PITCH BEND PEAK', 'ORIGINAL']) assert.ok(FLOW.includes(l), l);
  });
  it('RATCHET: every step says what the student did: ≤ 60 characters, "You …", the exact labels', () => {
    for (const s of walk.steps) {
      assert.ok(s.doneLine && s.doneLine.length <= SG.DONE_LINE_MAX, `${s.id}: ${s.doneLine?.length}`);
      assert.match(s.doneLine!, /^You /, s.id);
    }
    assert.ok(SG.DONE_LINE_MAX <= 60);
    assert.deepEqual(walk.steps.map((s) => s.doneLine), [
      'You picked SINE 440 Hz and pressed play.',
      'You set MIX to 100% = VIBRATO, then back to 50%.',
      'You picked DELAY 35 ms, then 15 ms.',
      'You picked DEPTH SUBTLE, then DEEP.',
      'You raised RATE to 3.00 Hz with DEPTH on DEEP.',
      'You set RATE back to 0.50 Hz and DEPTH to CLASSIC.',
    ]);
  });
});

describe('9. the lab’s CURRENT words, pinned: a content.ts change re-checks this wiring', () => {
  const src = LAB_LESSONS.chorus.steps ?? [];
  it('the six DOs as content.ts has them', () => {
    assert.deepEqual(src.map((s: { do: string }) => s.do), [
      'Tap SOURCE and pick SINE 440 Hz from its row of settings. Then tap the play button at the top to play it.',
      'Tap MIX and pick 100% = VIBRATO from its row of settings. Watch the bold line on OUT. Then pick 50%.',
      'Tap DELAY and pick 35 ms from its row of settings. Watch the COPY DELAY graph. Then pick 15 ms.',
      'Tap DEPTH and pick SUBTLE from its row of settings. Watch the COPY DELAY graph. Then pick DEEP.',
      'Drag the RATE slider all the way up, to 3.00 Hz.',
      'Drag the RATE slider back down to 0.50 Hz. Then tap DEPTH if its settings are closed, and pick CLASSIC.',
    ]);
  });
  it('the NOTICEs as content.ts has them', () => {
    assert.deepEqual(src.map((s: { notice: string }) => s.notice), [
      'On OUT, the blue copy slides back and forth against the gray line, and the bold line gets taller and shorter: the sound gets louder and quieter. The COPY DELAY line swings between 17.0 and 23.0 ms.',
      'At MIX 100% = VIBRATO, the bold line follows the copy and keeps one height: on headphones, the loudness stays steady. At MIX 50%, the bold line gets taller and shorter: the sound swells and thins.',
      'At DELAY 35 ms, the line swings between 32.0 and 38.0 ms; at DELAY 15 ms, between 12.0 and 18.0 ms: lower, but still 3 ms each way. PITCH BEND PEAK stays at 16 cents: the tone sounds almost the same.',
      'On DEPTH SUBTLE, the line swings 1.2 ms each way and PITCH BEND PEAK reads 7 cents: a slight bend. On DEPTH DEEP, the line swings 6 ms each way and PITCH BEND PEAK reads 33 cents: a bend easy to hear.',
      'On the COPY DELAY graph, the swings are close together, and PITCH BEND PEAK reads 208 cents: the copy sounds far out of tune. On OUT, the copy slides too fast to follow, shown as several faint lines.',
      'PITCH BEND PEAK reads 16 cents: the copy sounds like a second player. On OUT, the copy slides slowly enough to follow, and the bold line gets taller and shorter: the sound swells and thins.',
    ]);
  });
  it('the WHYs as content.ts has them', () => {
    assert.deepEqual(src.map((s: { why: string }) => s.why), [
      'When the copy lines up with the original sound, the two add together and get louder. When the copy and the original sound are opposite, they cancel out. This rise and fall (beating) is the chorus shimmer.',
      'Beating needs two sounds. At MIX 100% = VIBRATO each ear gets only its own copy: one sound alone, with its pitch going up and down, called vibrato. Vibrato is heard best on headphones: one speaker mixes the two ears’ copies, and they beat.',
      'DELAY sets how late the copy is. DELAY does not change how far or how fast the delay swings, so the copy’s pitch bends the same at every DELAY setting. On a steady tone like this one, the three DELAY settings sound almost the same.',
      'DEPTH sets how far the delay swings. A wider swing in the same time means the delay changes faster, so the copy’s pitch bends more. On DEPTH DEEP, the blue copy on OUT slides farther past the gray line than on DEPTH SUBTLE.',
      'RATE sets how often the delay swings. The same swing in less time bends the pitch more. 208 cents is over two semitones: the copy goes far out of tune, up and down three times every second.',
      'RATE 0.50 Hz and DEPTH CLASSIC keep the pitch bend small. The copy then sounds like a second player next to the original sound: full and thick, not out of tune.',
    ]);
  });
  it('no step needs sound, none sends the learner to LAB NOTES', () => {
    for (const s of src as { needsSound?: boolean; do: string; notice: string; why: string }[]) {
      assert.equal(s.needsSound, undefined);
      assert.doesNotMatch(`${s.do} ${s.notice} ${s.why}`, /LAB NOTES|DESIGNED RESPONSE/);
    }
  });
  it('the lesson rows that changed with the display: the display entry names the COPY DELAY graph, its numbers, cents, and the MODEL', () => {
    const rows = Object.fromEntries((LAB_LESSONS.chorus.controls ?? []).map((c: { key: string }) => [c.key, c])) as Record<string, { range?: string; definition: string; practical?: string }>;
    assert.deepEqual(Object.keys(rows), ['display', 'rate', 'depth', 'delay', 'mix']);
    assert.match(rows.display.definition, /The gray line is the original sound\. The blue line is the COPY: it runs late, and it slides back and forth because its delay keeps changing\. The bold line is the MIX: the two added together\./);
    assert.match(rows.display.practical!, /^The COPY DELAY graph shows how late the copy is over the last 4 seconds\. The two blue numbers are the shortest and the longest delay\./);
    assert.match(rows.display.practical!, /The waves cover only 7 ms, far less than the copy’s delay, so read the delay on the graph, not on the waves\. This chorus is stereo; the display draws the left ear’s sound\./);
    assert.match(rows.display.practical!, /PITCH BEND PEAK shows the most the copy’s pitch is bent, in cents: 100 cents is one semitone/);
    assert.match(rows.display.practical!, /All of it is worked out from the settings, so it shows with the sound off\.$/);
    assert.equal(rows.rate.range, '0.10–3.00 Hz · starts at 0.50 Hz');
    assert.doesNotMatch(JSON.stringify(LAB_LESSONS.chorus), /LFO SLOWED|slowed/i);
  });
});

// RULE 59: the processor truth sheet. Every number the words quote, re-run from the lab's one model
// (chorusScope.ts), control by control; and the model held to the engine. The sheet itself is in
// Downloads/2026-12-04_CHORUS_GUIDE_EVERY_LINE_GRADED.
describe('10. the truth sheet: what a chorus does, and every number the words quote', () => {
  const rng = (ctr: number, d: number) => C.chorusRangeText(ctr, d);
  const cents = (rate: number, d: number) => C.chorusPitchText(rate, d);
  it('the model is the engine’s law: τ = DELAY + DEPTH·6 ms·sin(2π·RATE·t); OUT = (1 − MIX)·original + MIX·copy', () => {
    const eng = code('modules/ape-dsp/ios/core/Effects.hpp');
    assert.match(eng, /const double sweepMs = \(mode == Flanger\) \? baseMs \* 0\.85 : 6\.0;/);
    assert.match(eng, /const double dMsL = fx::clampd\(baseMs \+ depth \* sweepMs \* sL, 0\.05, 50\.0\);/);
    assert.match(eng, /lfo_ \+= rate \/ fs_;/);
    assert.equal(C.CHORUS_SWING_MS, 6);
    for (const ctr of DELAYS) for (const d of DEPTHS) for (const ph of [0, 0.7, Math.PI / 2, 3, 4.71]) {
      assert.ok(Math.abs(C.chorusDelayMs(ctr, d, ph) - (ctr + 6 * d * Math.sin(ph))) < 1e-12);
    }
    for (const t of [0, 0.4, 1.3, 4.1]) for (const tau of [17, 20, 23]) for (const mix of [0.3, 0.5, 1]) {
      assert.ok(Math.abs(C.scopeOut(t, 440, tau, mix, 0) - ((1 - mix) * C.scopeDry(t, 440) + mix * C.scopeCopy(t, 440, tau))) < 1e-12);
    }
    // The engine never clamps a delay this lab reaches (0.05 … 50 ms).
    for (const ctr of DELAYS) for (const d of DEPTHS) for (const v of C.chorusDelayRangeMs(ctr, d)) assert.ok(v > 0.05 && v < 50);
  });
  it('DEPTH: the swing each way is 1.2 / 3 / 6 ms (SUBTLE / CLASSIC / DEEP), as the DEPTH card and steps 3 and 4 say', () => {
    assert.deepEqual(DEPTHS.map((d) => Math.round(C.chorusSwingMs(d) * 1000) / 1000), [1.2, 3, 6]);
    assert.match(tour('depth').line, /1\.2, 3 or 6 ms each way/);
    assert.match(step('chorus.delay').notice, new RegExp(`still ${C.chorusSwingMs(0.5)} ms each way`));
    const each = (d: number) => String(Math.round(C.chorusSwingMs(d) * 1000) / 1000);
    assert.match(step('chorus.depth').notice, new RegExp(`swings ${each(0.2)} ms each way[\\s\\S]*swings ${each(1)} ms each way`));
  });
  it('the range, every DELAY and DEPTH: the numbers table', () => {
    assert.deepEqual(DELAYS.map((ctr) => DEPTHS.map((d) => rng(ctr, d))), [
      ['13.8 to 16.2 ms', '12.0 to 18.0 ms', '9.0 to 21.0 ms'],
      ['18.8 to 21.2 ms', '17.0 to 23.0 ms', '14.0 to 26.0 ms'],
      ['33.8 to 36.2 ms', '32.0 to 38.0 ms', '29.0 to 41.0 ms'],
    ]);
  });
  it('the ranges the words quote: 17.0 and 23.0 (step 1, the RANGE card), 32.0–38.0 and 12.0–18.0 (step 3), all at CLASSIC', () => {
    const between = (ctr: number, d: number) => {
      const [lo, hi] = C.chorusDelayRangeMs(ctr, d);
      return `between ${lo.toFixed(1)} and ${hi.toFixed(1)} ms`;
    };
    assert.match(step('chorus.play').notice, new RegExp(between(20, 0.5)));
    assert.equal(between(20, 0.5), 'between 17.0 and 23.0 ms');
    assert.match(tour('range').line, new RegExp(`such as ${rng(20, 0.5)}`), 'the example is the page’s opening values');
    assert.match(step('chorus.delay').notice, new RegExp(`At DELAY 35 ms, the line swings ${between(35, 0.5)}; at DELAY 15 ms, ${between(15, 0.5)}`));
  });
  it('PITCH BEND PEAK: 7 / 16 / 33 cents at 0.50 Hz, 101 / 208 at 3.00 Hz; the formula re-run from the delay’s slope', () => {
    assert.deepEqual(DEPTHS.map((d) => cents(0.5, d)), ['7 cents', '16 cents', '33 cents']);
    assert.deepEqual([cents(3, 0.5), cents(3, 1)], ['101 cents', '208 cents']);
    // Independently: the copy plays at (1 − dτ/dt) of its pitch; the most it bends, either way, over one LFO cycle.
    const direct = (rate: number, d: number) => {
      let most = 0;
      for (let k = 0; k < 4000; k++) {
        const slope = 2 * Math.PI * rate * (6 * d / 1000) * Math.cos((k / 4000) * 2 * Math.PI);
        most = Math.max(most, Math.abs(1200 * Math.log2(1 - slope)));
      }
      return most;
    };
    for (const rate of [0.1, 0.5, 1, 3]) for (const d of DEPTHS) assert.ok(Math.abs(direct(rate, d) - C.chorusPitchBendCents(rate, d)) < 0.01, `${rate} Hz, ${d}`);
    // "over two semitones": 208 > 200; "three times every second": RATE 3.00 Hz.
    assert.ok(C.chorusPitchBendCents(3, 1) > 200);
    assert.match(step('chorus.fast').why, /208 cents is over two semitones: the copy goes far out of tune, up and down three times every second\./);
  });
  it('the cents each step quotes: 16 (steps 3 and 6), 7 and 33 (step 4), 208 (step 5)', () => {
    assert.match(step('chorus.delay').notice, new RegExp(`PITCH BEND PEAK stays at ${cents(0.5, 0.5)}: the tone sounds almost the same\\.`));
    assert.match(step('chorus.depth').notice, new RegExp(`PITCH BEND PEAK reads ${cents(0.5, 0.2)}: [\\s\\S]*PITCH BEND PEAK reads ${cents(0.5, 1)}: `));
    assert.match(step('chorus.fast').notice, new RegExp(`PITCH BEND PEAK reads ${cents(3, 1)}: the copy sounds far out of tune\\.`));
    assert.match(step('chorus.back').notice, new RegExp(`^PITCH BEND PEAK reads ${cents(0.5, 0.5)}: the copy sounds like a second player\\.`));
  });
  it('DELAY does not change the cents (step 3: "stays at 16 cents"): the bend depends on RATE and DEPTH alone', () => {
    assert.equal(C.chorusPitchBendCents.length, 2);
    assert.equal(C.chorusPitchText.length, 2);
    assert.match(FLOW, /const pitchText = chorusPitchText\(rateHz, depth\);/);
    // And it is the slope that bends, not the delay: the same swing at any DELAY has the same slope.
    for (const d of DEPTHS) {
      const slope = (ctr: number) => (C.chorusDelayMs(ctr, d, 1e-6) - C.chorusDelayMs(ctr, d, 0)) / 1e-6;
      assert.ok(Math.abs(slope(15) - slope(35)) < 1e-6);
    }
  });
  it('why RATE is held at exactly 0.50 Hz: 0.49 and 0.51 Hz would print other cents, and the KEEP band admits only the 0.50 step', () => {
    assert.notEqual(cents(0.49, 0.2), cents(0.5, 0.2));
    assert.notEqual(cents(0.49, 1), cents(0.5, 1));
    assert.notEqual(cents(0.51, 0.5), cents(0.5, 0.5));
    assert.deepEqual([cents(0.49, 0.2), cents(0.49, 1), cents(0.51, 0.5)], ['6 cents', '32 cents', '17 cents']);
    const [lo, hi] = E.nearBand({ near: 0.5, tol: 0.004 });
    assert.deepEqual(RATE_GRID.filter((v) => v >= lo && v <= hi), [0.5]);
    assert.ok(!RATE_GRID.includes(0.49) && !RATE_GRID.includes(0.51), 'the slider rests on 0.50 for 0.48 … 0.52');
  });
  it('RATE’s − / + reach 0.50 Hz exactly from either end and from close by (the lane formats its argument, laneStep walks the readout)', () => {
    assert.match(SCREEN, /format: \(pos\) => s\.format\(faderVal\(s, pos\)\),/);
    assert.match(SCREEN, /return s\.snap \? s\.snap\(v\) : v;/);
    const fmt = (pos: number) => `${rateAt(pos).toFixed(2)} Hz`;
    for (const [start, dir] of [[3, -1], [0.1, 1], [0.98, -1], [0.47, 1], [0.53, -1], [0.6, -1], [0.4, 1]] as const) {
      let p = posOf(start);
      const stops: number[] = [];
      for (let i = 0; i < 120; i++) {
        p = posOf(rateAt(LS.laneStepValue(p, dir, fmt)));
        stops.push(rateAt(p));
        if (dir < 0 ? p <= 0 : p >= 1) break;
      }
      assert.ok(stops.includes(0.5), `from ${start} Hz: no stop on 0.50: ${stops.join(' ')}`);
    }
  });
  it('SLOW_ENOUGH (the COPY and MIX cards, 0.70 Hz): the copy stays one crisp line at every DEPTH up to 0.70 Hz; past it on DEEP it does not', () => {
    const slow = tour('copy').requires![0];
    assert.deepEqual(slow.rule, { param: 'rate', max: 0.7, show: 0.5 });
    assert.ok(C.chorusSlideCyclesPerFrame(0.7, 1, 440) < TRAIL_FROM / 1000);
    assert.ok(C.chorusSlideCyclesPerFrame(0.8, 1, 440) > TRAIL_FROM / 1000);
    for (const r of RATE_GRID.filter((v) => v <= 0.7)) for (const d of DEPTHS) {
      assert.ok(C.chorusSlideCyclesPerFrame(r, d, 440) < TRAIL_FROM / 1000, `${r} Hz, ${d}`);
      assert.ok(frameSlide(r, d) < TRAIL_FROM, `${r} Hz, ${d}: the drawing's own frame test`);
    }
    assert.ok(frameSlide(0.8, 1) > TRAIL_FROM);
    // The threshold is the drawing's: one crisp line below CHORUS_TRAIL_FROM thousandths of a cycle.
    assert.match(ANIM, /const CHORUS_TRAIL_FROM = 200;/);
  });
  it('the steps’ "follow" and "too fast" are the drawing’s: one line at 0.50 Hz (steps 1, 2, 6); a trail at 3.00 Hz on DEEP (step 5)', () => {
    for (const d of DEPTHS) assert.ok(frameSlide(0.5, d) < TRAIL_FROM, `0.50 Hz, ${d}`);
    assert.ok(frameSlide(3, 1) > TRAIL_FROM, '3.00 Hz on DEEP: several faint lines');
    assert.ok(C.chorusSlideCyclesPerFrame(3, 1, 440) > TRAIL_FROM / 1000);
  });
  it('the COPY DELAY graph: a 5 … 45 ms scale that holds every delay the lab reaches (9 … 41 ms), whatever the controls', () => {
    assert.deepEqual([C.CHORUS_GRAPH_MIN_MS, C.CHORUS_GRAPH_MAX_MS], [5, 45]);
    let lo = Infinity;
    let hi = -Infinity;
    for (const ctr of DELAYS) for (const d of DEPTHS) {
      const [a, b] = C.chorusDelayRangeMs(ctr, d);
      lo = Math.min(lo, a);
      hi = Math.max(hi, b);
    }
    assert.deepEqual([lo, hi], [9, 41]);
    assert.ok(lo > C.CHORUS_GRAPH_MIN_MS && hi < C.CHORUS_GRAPH_MAX_MS);
  });
  it('the last 4 s: 2 swings at 0.50 Hz and 12 at 3.00 Hz; at 3.00 Hz each swing still has ≥ 16 recorded samples', () => {
    assert.deepEqual([C.CHORUS_GRAPH_SPAN_MS, C.CHORUS_GRAPH_DIV_MS, C.CHORUS_GRAPH_SAMPLES], [4000, 1000, 200]);
    assert.equal((C.CHORUS_GRAPH_SPAN_MS / 1000) * 0.5, 2);
    assert.equal((C.CHORUS_GRAPH_SPAN_MS / 1000) * 3, 12);
    assert.match(tour('graph').line, new RegExp(`over the last ${C.CHORUS_GRAPH_SPAN_MS / 1000} seconds`));
    assert.ok(C.CHORUS_GRAPH_SAMPLES / ((C.CHORUS_GRAPH_SPAN_MS / 1000) * 3) >= 16);
  });
  it('the scope: 3 cycles of the 440 Hz tone (6.8 ms), 1 ms a division; "IN and OUT show only 7 ms", less than any delay the copy gets (9 ms and up)', () => {
    assert.equal(C.SCOPE_CYCLES, 3);
    assert.ok(Math.abs(C.scopeWindowMs(440) - 6.818) < 0.001);
    assert.equal(C.SCOPE_DIV_MS, 1);
    assert.equal(Math.round(C.scopeWindowMs(440)), 7);
    assert.match(tour('graph').line, new RegExp(`IN and OUT show only ${Math.round(C.scopeWindowMs(440))} ms: too little to show the whole delay\\.`));
    for (const ctr of DELAYS) for (const d of DEPTHS) assert.ok(C.chorusDelayRangeMs(ctr, d)[0] > C.scopeWindowMs(440));
  });
  it('STEREO (the STEREO card, step 2’s WHY): each ear’s copy swings a quarter of a swing apart (the engine’s right LFO is lfo + 0.25); the display draws the left ear', () => {
    const eng = code('modules/ape-dsp/ios/core/Effects.hpp');
    assert.match(eng, /const double sL = std::sin\(2\.0 \* fx::kPi \* lfo_\);\s*const double sR = std::sin\(2\.0 \* fx::kPi \* \(lfo_ \+ 0\.25\)\);/);
    assert.match(eng, /L\[i\] = static_cast<float>\(L\[i\] \* \(1\.0 - mix\) \+ wetL \* mix\);\s*R\[i\] = static_cast<float>\(R\[i\] \* \(1\.0 - mix\) \+ wetR \* mix\);/);
    // The display's delay is the LEFT law: τ = DELAY + DEPTH·6 ms·sin(LFO).
    assert.ok(Math.abs(C.chorusDelayMs(20, 0.5, Math.PI / 2) - 23) < 1e-12);
    // "the two copies swing at different moments": the ears' delays agree only twice a cycle.
    const tauL = (ph: number) => C.chorusDelayMs(20, 0.5, ph);
    const tauR = (ph: number) => C.chorusDelayMs(20, 0.5, ph + Math.PI / 2);
    let same = 0;
    for (let k = 0; k < 3600; k++) if (Math.abs(tauL((k / 3600) * 2 * Math.PI) - tauR((k / 3600) * 2 * Math.PI)) < 0.01) same++;
    assert.ok(same / 3600 < 0.01, `${same}`);
    // Step 2's WHY: at MIX 100% one speaker adds the two ears' copies, and they beat (the sum's height swings through 0 at CLASSIC).
    let lo = Infinity;
    let hi = 0;
    for (let k = 0; k < 720; k++) {
      const ph = (k / 720) * 2 * Math.PI;
      const h = 2 * Math.abs(Math.cos((Math.PI * 440 * (tauL(ph) - tauR(ph))) / 1000));
      lo = Math.min(lo, h);
      hi = Math.max(hi, h);
    }
    assert.ok(lo < 0.05 && hi > 1.95, `${lo} … ${hi}`);
    assert.match(step('chorus.vibrato').why, /At MIX 100% = VIBRATO each ear gets only its own copy/);
  });
});

describe('11. the display: one model draws the scope, the COPY DELAY graph and its numbers', () => {
  it('the chorus draws in its own flow (ModFlow): the LFO at the TRUE rate, nothing slowed', () => {
    assert.match(FLOW, /const lfo = usePhaseClock\(active, rateHz\);/);
    assert.match(FLOW, /const clock = usePhaseClock\(active, 1\);/);
    assert.equal((FLOW.match(/usePhaseClock\(/g) ?? []).length, 2);
    assert.doesNotMatch(FLOW, /Math\.min\(rateHz|CHORUS_SLIP_CAP|lfoVisHz|lfoSlowed|SLOWED/);
  });
  it('the scope: the copy and OUT at the engine’s delay of this instant; a trail of CHORUS_TRAIL positions past CHORUS_TRAIL_FROM', () => {
    assert.match(ANIM, /const CHORUS_TRAIL = 6;/);
    assert.match(ANIM, /const CHORUS_TRAIL_FROM = 200;/);
    assert.equal((FLOW.match(/const trail = Math\.abs\(tauNow - tauWas\) \* srcHz < CHORUS_TRAIL_FROM \? 1 : CHORUS_TRAIL;/g) ?? []).length, 2, 'the copy and OUT alike');
    assert.match(FLOW, /const lfoStep = \(2 \* Math\.PI \* rateHz\) \/ 60;/);
    assert.match(FLOW, /scopeCopy\(\(x - x0\) \* msPerPx, srcHz, tau\)/);
    assert.match(FLOW, /scopeOut\(\(x - x0\) \* msPerPx, srcHz, tau, mixV, fbV\)/);
  });
  it('the COPY DELAY graph is RECORDED: a drawn stretch never changes when a control moves; NOW is the scope’s delay', () => {
    assert.match(FLOW, /const hist = useSharedValue<number\[\]>\(\[\]\);/);
    assert.match(FLOW, /next\.push\(chorusDelayMs\(ctrG\.value, depthG\.value, lfo\.value - turn \* \(nowMs - t\)\)\);\s*next\.shift\(\);/);
    assert.match(FLOW, /const yNow = yOf\(chorusDelayMs\(ctrG\.value, depthG\.value, lfo\.value\)\);/);
    assert.match(FLOW, /const f = \(CHORUS_GRAPH_MAX_MS - tau\) \/ msSpan;/);
    assert.match(FLOW, /const msSpan = CHORUS_GRAPH_MAX_MS - CHORUS_GRAPH_MIN_MS;/);
  });
  it('the numbers beside the graph are the model’s: the range and the PITCH BEND PEAK', () => {
    assert.match(FLOW, /const rangeText = chorusRangeText\(center, depth\);/);
    assert.match(FLOW, /const pitchText = chorusPitchText\(rateHz, depth\);/);
    assert.match(FLOW, /\{rangeText\}/);
    assert.match(FLOW, /\{pitchText\}/);
  });
  it('rule 39: every line, scale and graph is named on the drawing, every label at least 9 pt', () => {
    for (const l of ['ORIGINAL', 'COPY', 'MIX', 'COPY DELAY', 'PITCH BEND PEAK', 'MODEL, NOT MEASURED', 'NOW']) assert.ok(FLOW.includes(l), l);
    assert.match(FLOW, /\{`\$\{CHORUS_GRAPH_SPAN_MS \/ 1000\} s AGO`\}/);
    assert.match(FLOW, /\{`\$\{SCOPE_DIV_MS\} ms \/ DIV`\}/);
    assert.match(FLOW, /\{`\$\{ms\} ms`\}/);
    assert.match(FLOW, /const note = srcIsNoise \? `\$\{srcHz\} Hz PART OF THE NOISE` : `SCOPE · \$\{srcHz\} Hz TONE`;/);
    for (const m of FLOW.matchAll(/fontSize: ([0-9.]+) \* ts/g)) assert.ok(Number(m[1]) >= 9, `a ${m[1]} pt label`);
  });
});

describe('12. every action a step asks for shows a change (owner 2026-12-04: "always witness something changing")', () => {
  /** The tallest OUT reaches over one cycle of the tone, at one delay. */
  const outPeak = (tau: number, mix: number) => {
    let m = 0;
    for (let k = 0; k < 200; k++) m = Math.max(m, Math.abs(C.scopeOut((k / 200) * (1000 / 440), 440, tau, mix, 0)));
    return m;
  };
  /** How much the bold line's height changes across the swing (CLASSIC, DELAY 20). */
  const heightSwing = (mix: number) => {
    const hs = [...Array(61).keys()].map((i) => outPeak(17 + (6 * i) / 60, mix));
    return Math.max(...hs) - Math.min(...hs);
  };
  it('step 1: at the opening values the bold line gets taller and shorter, the line swings 17.0 to 23.0 ms', () => {
    assert.ok(heightSwing(0.5) > 0.9, `${heightSwing(0.5)}`);
    assert.equal(C.chorusRangeText(20, 0.5), '17.0 to 23.0 ms');
  });
  it('step 2: MIX 50% → 100% = VIBRATO: the bold line stops changing height; back to 50%: it moves again', () => {
    assert.ok(heightSwing(1) < 1e-3, 'one height at 100% (to the sampling)');
    assert.ok(heightSwing(0.5) > 0.9);
  });
  it('step 3, from where step 2 leaves the lab (DELAY 20): 35 ms and then 15 ms each move the line on the graph', () => {
    assert.deepEqual([20, 35, 15].map((ctr) => C.chorusRangeText(ctr, 0.5)), ['17.0 to 23.0 ms', '32.0 to 38.0 ms', '12.0 to 18.0 ms']);
  });
  it('step 4, from where step 3 leaves the lab (CLASSIC, DELAY 15): SUBTLE and then DEEP each change the swing and the cents', () => {
    assert.deepEqual([0.5, 0.2, 1].map((d) => C.chorusRangeText(15, d)), ['12.0 to 18.0 ms', '13.8 to 16.2 ms', '9.0 to 21.0 ms']);
    assert.deepEqual([0.5, 0.2, 1].map((d) => C.chorusPitchText(0.5, d)), ['16 cents', '7 cents', '33 cents']);
  });
  it('step 5, from where step 4 leaves the lab (DEEP, 0.50 Hz): 3.00 Hz packs the waves (2 → 12 in 4 s) and the cents 33 → 208', () => {
    assert.deepEqual([C.chorusPitchText(0.5, 1), C.chorusPitchText(3, 1)], ['33 cents', '208 cents']);
    assert.deepEqual([0.5, 3].map((r) => (C.CHORUS_GRAPH_SPAN_MS / 1000) * r), [2, 12]);
  });
  it('step 6, from where step 5 leaves the lab (DEEP, 3.00 Hz): 0.50 Hz then CLASSIC: 208 → 33 → 16 cents', () => {
    assert.deepEqual([C.chorusPitchText(3, 1), C.chorusPitchText(0.5, 1), C.chorusPitchText(0.5, 0.5)], ['208 cents', '33 cents', '16 cents']);
    assert.equal(step('chorus.back').do, 'Drag the RATE slider back down to 0.50 Hz. Then tap DEPTH if its settings are closed, and pick CLASSIC.');
  });
});
