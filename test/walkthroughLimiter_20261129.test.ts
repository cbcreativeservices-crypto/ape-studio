/**
 * Guided walkthrough: the LIMITER lab's EXPLORE walk
 * (src/screens/lab/walks/limiterWalk.ts), rebuilt 2026-12-04 to the standard the
 * owner signed off for the Compression lab that day, as the Gate lab was
 * (builder guide START HERE rows 2 to 9), and pinned to
 * docs/walkthrough/CALLOUT_RULEBOOK.md. The Gate's test
 * (test/walkthroughGate_20261129.test.ts) is the model: the same sections, the
 * same numbering.
 *
 * What is special to this lab:
 *   • the display is the lab's own (fxAnim LimitFlow): each SOUND EVENT (a note
 *     with a loud start, then a quieter held part, then a fade) travels IN →
 *     LIMIT → OUT, over a GR graph that rests at 0 dB and DIPS when a sound
 *     over the CEILING reaches LIMIT;
 *   • ONE model (limiterEventGr.ts) draws the GR graph, the GR meter, GR PEAK
 *     and the sound on OUT, and gives the stopped GR readout its MODEL value;
 *     that model is the engine's own law (Effects.hpp DynamicsEffect
 *     LimiterMode), and section 10 holds it to a sample-by-sample run of it;
 *   • every NOTICE reads the drawing and GR PEAK, so steps 2 to 6 complete
 *     with the sound off; only step 1, whose DO says to press play, needs ▶;
 *   • with CLICK picked the slider lane sets the click's tempo, so a step that
 *     needs CEILING while CLICK is picked asks to tap CEILING first;
 *   • section 10 re-runs the truth sheet: every number the words quote.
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

const { LIMITER_WALK } = await import('../src/screens/lab/walks/limiterWalk.ts');
const { fxWalkFor } = await import('../src/screens/lab/fxWalks.ts');
const { LAB_LESSONS } = await import('../src/features/lab/guidedLessons/content.ts');
const L = await import('../src/screens/lab/limiterEventGr.ts');
const G = await import('../src/screens/lab/gateEventGr.ts');
const E = await import('../src/features/lab/walkthrough/evaluate.ts');
const F = await import('../src/features/lab/walkthrough/flow.ts');
const T = await import('../src/features/lab/walkthrough/types.ts');
const RQ = await import('../src/features/lab/walkthrough/requires.ts');
const TT = await import('../src/features/lab/walkthrough/tapTargets.ts');
const TO = await import('../src/features/lab/walkthrough/touch.ts');
const SG = await import('../src/features/lab/walkthrough/segue.ts');
const ST = await import('../src/features/lab/screenGuide/types.ts');
const CT = await import('../src/screens/lab/fxClickTempo.ts');

const walk = LIMITER_WALK!;
type Walk = NonNullable<typeof LIMITER_WALK>;
type Step = Walk['steps'][number];
type Rule = NonNullable<Step['done']>;
type State = Record<string, number | string | boolean>;
type View = Parameters<typeof RQ.viewRestore>[0];
const lower = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
const asList = <X,>(a: X | X[] | undefined): X[] => (a == null ? [] : Array.isArray(a) ? a : [a]);
const step = (id: string) => walk.steps.find((s) => s.id === id)!;
const tour = (id: string) => walk.tour.find((c) => c.id === id)!;

const CONFIGS = code('src/screens/lab/fxLabConfigs.tsx');
const LIM = CONFIGS.slice(CONFIGS.indexOf('const limiterConfig: FxLabConfig = {'), CONFIGS.indexOf('export const LimiterLabScreen'));
const SCREEN = code('src/screens/lab/FxLabScreen.tsx');
const ANIM = code('src/screens/lab/fxAnim.tsx');
const FLOW = ANIM.slice(ANIM.indexOf('function LimitFlow('), ANIM.indexOf('export function FxAnimHero('));
/** The spots the limiter drawing registers by name (fxAnim LimitFlow), and its GR meter (FxLabScreen FxStage). */
const LIMIT_SPOTS = [
  ...[...FLOW.matchAll(/useGuideRegion\('(limit\.[a-z]+)', [a-z]+Ref\)/g)].map((m) => m[1]),
  ...[...SCREEN.matchAll(/useGuideRegion\(pollGr === 'limiter' \? '(limit\.[a-z]+)' : null/g)].map((m) => m[1]),
];

/** The page's controls by walk name (FxLabScreen fxWalkName: short ?? label). */
const PARAMS = [...LIM.matchAll(/label: '([^']+)'(?:, short: '([^']+)')?, paramId: P\.(\w+)/g)].map((m) => ({ name: lower(m[2] ?? m[1]), id: m[3] }));
const BEZEL = [...[...LIM.matchAll(/\{ k: '([A-Z]+)', paramId: P\.\w+/g)].map((m) => lower(m[1])), 'gr'];
/** What each control can reach, read from the source and pinned here. */
const REACH: Record<string, { min: number; max: number } | number[]> = {
  ceiling: { min: -45, max: -15 },
  rls: [30, 120, 500],
};
/** The values the page opens with (tempo: the CLICK's own 120 BPM). */
const START: State = { ceiling: -25, rls: 30, source: 'burst', playing: false, tempo: 120 };
/** Every whole dB the CEILING slider can land on (snap: Math.round). */
const CEIL_GRID = [...Array(31).keys()].map((i) => -45 + i);
const STEP_IDS = ['limiter.play', 'limiter.lower', 'limiter.raise', 'limiter.release', 'limiter.clicks', 'limiter.lookahead'];
const TOUR_IDS = ['display', 'event', 'over', 'gr', 'rest', 'peak', 'readouts', 'ceiling', 'rls', 'src', 'play'];
/** The CLICK's tempos the lane reaches (half to twice its 120 BPM). */
const TEMPOS = [60, 120, 240];
const r1 = (x: number) => Math.round(x * 10) / 10;
const dbOf = (lin: number) => 20 * Math.log10(lin);

describe('0. the page, read from the source', () => {
  it('the Limiter controls by name, their chips, opening values, readouts and sources', () => {
    assert.deepEqual(PARAMS.map((p) => p.name), ['ceiling', 'rls']);
    assert.deepEqual(BEZEL, ['ceil', 'rls', 'gr']);
    assert.match(LIM, /label: 'CEILING', paramId: P\.ceilingDb, lessonKey: 'ceiling',\s*choices: \[\s*\{ label: '−15 dB', value: -15 \},\s*\{ label: '−25 dB', value: -25 \},\s*\{ label: '−35 dB', value: -35 \},\s*\{ label: '−45 dB SQUASH', value: -45 \},\s*\],\s*initial: -25,/);
    assert.match(LIM, /initial: -25,\s*fader: \{ min: -45, max: -15, snap: Math\.round,/);
    // RLS 30 / 120 / 500 ms, opening at 30 (2026-12-04: the first picture shows the loud start turned down and the rest untouched).
    assert.match(LIM, /label: 'RELEASE', short: 'RLS', paramId: P\.releaseMs, lessonKey: 'release',\s*choices: \[\s*\{ label: '30 ms', value: 30 \},\s*\{ label: '120 ms', value: 120 \},\s*\{ label: '500 ms', value: 500 \},\s*\],\s*initial: 30,/);
    assert.match(LIM, /bezel: \[\s*\{ k: 'CEIL', paramId: P\.ceilingDb,[^}]*\},\s*\{ k: 'RLS', paramId: P\.releaseMs,[^}]*\},\s*\],/);
    // The SOUND EVENT first: the source that shows both controls.
    assert.match(LIM, /sources: \[SRC_LIMIT_EVENT, \{ \.\.\.srcClick\(120\), blurb: LIMIT_CLICK_BLURB \}, \{ \.\.\.srcSine\(440\), blurb: LIMIT_SINE_BLURB \}, \{ \.\.\.SRC_PINK, blurb: LIMIT_PINK_BLURB \}\]/);
    // the CLICK, the SINE and the PINK NOISE are described in the limiter's own words, not the shared lines' (echoes, tails, "a tone change")
    assert.match(CONFIGS, /const LIMIT_CLICK_BLURB = 'A 5 ms click with silence after it: one short peak and nothing else\. It is good for watching GR climb back between clicks\.';/);
    assert.match(CONFIGS, /const LIMIT_SINE_BLURB = 'A steady tone at one level, −20 dBFS\. GR stays at the amount the tone is over the ceiling\.';/);
    assert.match(CONFIGS, /const LIMIT_PINK_BLURB = 'A hiss whose level keeps moving a little under −20 dBFS\. GR moves with it\.';/);
    assert.match(CONFIGS, /const SRC_LIMIT_EVENT = \{\s*label: 'SOUND EVENT 1 kHz',[\s\S]*?paceMs: 3000,[\s\S]*?walkKey: 'burst',/);
    assert.match(CONFIGS, /const srcClick = \(bpm: number\) => \(\{ label: `CLICK \$\{bpm\}`/);
    assert.match(CONFIGS, /const srcSine = \(hz: number\) => \(\{ label: `SINE \$\{hz\} Hz`[^\n]*steadyPeakDb: SOURCE_PEAK_DB \}\);/);
    assert.match(CONFIGS, /const SOURCE_PEAK_DB = -20;/);
    assert.match(CONFIGS, /const SRC_PINK = \{ label: 'PINK NOISE'/);
    assert.match(LIM, /pollGr: 'limiter',/);
    // The CLICK's lane: half to twice its 120 BPM.
    assert.deepEqual(CT.clickTempoRange(120), { min: 60, max: 240 });
  });
  it('no key is locked "with sound": RLS and SOURCE open their rows with the sound off', () => {
    assert.doesNotMatch(LIM, /ignoredBy|with sound|clickTempoMax/);
  });
  it('stopped, the GR readout and the GR meter show the MODEL: the display’s own GR PEAK, on every source', () => {
    assert.match(SCREEN, /\.\.\.\(!running && config\.pollGr === 'limiter' && grModelDb != null \? \{ v: `\$\{grModelDb\.toFixed\(1\)\} dB`, sub: 'MODEL' \} : \{\}\),/);
    // The display asks for the same glass as the compressor's and the gate's (the tall layout fits).
    assert.match(SCREEN, /\.\.\.\(config\.pollGr === 'limiter' \? \{ size: 'M' as const \} : \{\}\),/);
    assert.match(SCREEN, /grModel=\{config\.pollGr === 'comp' \|\| config\.pollGr === 'gate' \|\| config\.pollGr === 'limiter' \? grModelDb : undefined\}/);
    assert.match(LIM, /grModel: \(v, src\) =>\s*src\.walkKey === 'burst'\s*\? limitEventGrPeakDb\(v\[P\.ceilingDb\], v\[P\.releaseMs\]\)/);
    assert.match(LIM, /: src\.gen\.mode === GEN_MODES\.click\s*\? limitClickGrPeakDb\(v\[P\.ceilingDb\], v\[P\.releaseMs\], clickPeriodMs\(src\.gen\.clickBpm\)\)/);
    assert.match(LIM, /: limitNoiseGrPeakDb\(v\[P\.ceilingDb\], v\[P\.releaseMs\]\),/);
  });
  it('the walk is registered for the Limiter lab', () => {
    assert.equal(fxWalkFor('limiter'), walk);
    assert.equal(walk.id, 'limiter.explore');
    assert.equal(walk.title, 'LIMITER LAB');
    assert.equal(walk.version, 2);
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
  for (const g of LIMIT_SPOTS) s.add(g);
  return s;
}
/** …plus what a tap target may name: each options key's chips, the source chips, GUIDE ME, the ⓘ. */
function tapAnchors(): Set<string> {
  const s = validAnchors();
  for (const p of PARAMS) s.add(`chip:${p.name}`);
  s.add('chip:src');
  s.add('guideMe');
  s.add('info');
  return s;
}

describe('1. content', () => {
  const valid = validAnchors();
  it('the Try steps are content.ts’s Limiter steps, word for word, each with a unique id', () => {
    const src = LAB_LESSONS.limiter.steps ?? [];
    assert.equal(src.length, 6);
    assert.equal(walk.steps.length, 6);
    walk.steps.forEach((s: Step, i: number) => {
      assert.equal(s.do, src[i].walkDo ?? src[i].do);
      assert.equal(s.notice, src[i].notice);
      assert.equal(s.why, src[i].why);
    });
    assert.deepEqual(walk.steps.map((s: Step) => s.id), STEP_IDS);
  });
  it('every control the opening cards promise has a step: CEILING, RLS, and the SOURCE for the clicks', () => {
    const asked = (id: string) => E.ruleParams(step(id).done as Rule);
    for (const id of ['limiter.lower', 'limiter.raise', 'limiter.release', 'limiter.clicks']) assert.ok(asked(id).includes('ceiling'), id);
    for (const id of ['limiter.release', 'limiter.clicks', 'limiter.lookahead']) assert.ok(asked(id).includes('rls'), id);
    // Step 1's SOURCE is asked for first by its requires (NEEDS.event), not in its done rule (2026-12-05, as Gate).
    assert.ok(step('limiter.play').requires!.some((r) => JSON.stringify(r.rule) === JSON.stringify({ state: 'source', eq: 'burst' })) && asked('limiter.clicks').includes('source'));
  });
  it('every anchor names a real key, readout or spot on this page', () => {
    for (const s of walk.steps) for (const a of [...asList(s.anchor), ...asList(s.noticeAnchor)]) assert.ok(valid.has(a), `${s.id}: ${a}`);
    for (const c of walk.tour) for (const a of [...asList(c.anchor), ...(c.introduces ?? []), ...(c.hide ?? [])]) assert.ok(valid.has(a), `${c.id}: ${a}`);
    for (const a of walk.introduces) assert.ok(valid.has(a), a);
  });
  it('every DO step has a done rule; every value equals a real chip value exactly, or sits in the slider’s range', () => {
    for (const s of walk.steps) {
      assert.ok(s.done, `${s.id}: a DO with no done rule`);
      for (const r of E.ruleLeaves(s.done as Rule)) {
        if ('state' in r) {
          assert.ok(['playing', 'source'].includes(r.state), `${s.id}: ${r.state}`);
          if (r.state === 'source') assert.ok(['burst', 'click'].includes(String(r.eq)), `${s.id}: source ${r.eq}`);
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
  it('CEILING moves in whole dB: each target accepts exactly the one value the words name', () => {
    const accepts = (r: Rule) => CEIL_GRID.filter((v) => E.leafHolds(r, { ceiling: v }));
    const leaves = (id: string) => E.ruleLeaves(step(id).done as Rule).filter((r: Rule) => 'param' in r && r.param === 'ceiling') as Rule[];
    for (const id of STEP_IDS) assert.equal(leaves(id).length, 1, `${id}: one CEILING value`);
    assert.deepEqual(STEP_IDS.map((id) => accepts(leaves(id)[0])), [[-25], [-45], [-15], [-30], [-45], [-45]]);
  });
  it('no step waits on NEXT on a phone: every NOTICE is on the display', () => {
    assert.deepEqual(walk.steps.filter((s) => s.needsSound).map((s) => s.id), []);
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
  it('rule 58: "sound event", never "burst"; plain words, never slang for what the limiter does; no arrows; whole sentences', () => {
    for (const t of allTexts()) {
      assert.doesNotMatch(t.text, /\bburst\b/i, t.id);
      assert.doesNotMatch(t.text, /\b(hit|hits|tail|duck|ducks|clamp|clamps|slam|squash|squashes|chop|chops|kill|kills|crush|crushes|smash|brickwall|pump|pumps)\b/i, `${t.id}: ${t.text}`);
      assert.doesNotMatch(t.text, /[▸▶→←↑↓]/, t.id);
      if (t.text) assert.match(t.text.trim(), /[.!?]$/, `${t.id}: not a whole sentence: ${t.text}`);
    }
  });
  it('rule 56: no location words for a part the card lights ("on the right", "at the top of the graph", "below")', () => {
    for (const c of walk.tour) assert.doesNotMatch(c.line.replace(/the play button at the top/g, ''), /\b(on the (left|right)|at the (top|bottom)|above|below|underneath)\b/i, c.id);
  });
  it('the walk’s own lines never point at a LAB NOTES part (it sits under the card)', () => {
    for (const t of allTexts()) assert.doesNotMatch(t.text, /LAB NOTES|DESIGNED RESPONSE|TRANSFER CURVE|transfer curve|caption/i, t.id);
  });
  it('RATCHET (rule 41): the walk lights the drawing’s own named spots, never glass fractions', () => {
    assert.equal(walk.glass, undefined, 'no glass boxes: they drift on other screen sizes');
    assert.deepEqual(LIMIT_SPOTS, ['limit.wave', 'limit.in', 'limit.out', 'limit.gr', 'limit.ladder']);
    const all = [...walk.tour.flatMap((c) => [...asList(c.anchor), ...(c.hide ?? [])]), ...walk.steps.flatMap((s) => [...asList(s.anchor), ...asList(s.noticeAnchor)])];
    for (const a of all) assert.doesNotMatch(a, /^glass:/, a);
    for (const a of all.filter((x) => /^limit\./.test(x))) assert.ok(LIMIT_SPOTS.includes(a), `${a} is not registered`);
    assert.match(SCREEN, /<View ref=\{ladderRef\} collapsable=\{false\}[^>]*>\s*<GrLadder/, 'limit.ladder: the GR meter');
  });
});

describe('3. tour: one card per thing on screen, in screen order', () => {
  const controlOf = (a: string) => (a === 'play' ? 'play' : a.replace(/^(key|lane|chip):/, ''));
  const LABEL: Record<string, RegExp> = { ceiling: /CEILING/, ceil: /\bCEIL\b/, rls: /RLS/, gr: /GR/, src: /SOURCE/, play: /play button/, display: /display/i };
  const word = (a: string) => LABEL[a === 'display' ? 'display' : controlOf(a.replace(/^bezel:/, ''))] ?? /$^/;
  it('every dock key, every readout and the display is introduced, each by a card that names it', () => {
    const need = ['display', 'play', 'lane:ceiling', 'key:ceiling', 'key:rls', 'key:src', ...BEZEL.map((b) => `bezel:${b}`)];
    assert.deepEqual([...walk.introduces].sort(), [...need].sort());
    for (const a of walk.introduces) {
      const ok = walk.tour.some((c) => (c.introduces ?? []).includes(a) && word(a).test(c.line));
      assert.ok(ok, `${a}: no card names it`);
    }
  });
  it('screen order: the display and its parts, the GR graph, the readouts, then one card per dock control in dock order, then play', () => {
    assert.deepEqual(walk.tour.map((c) => c.id), TOUR_IDS);
    const cards = walk.tour.filter((c) => (c.introduces ?? []).some((a) => /^(key:|lane:|play$)/.test(a)));
    assert.deepEqual(cards.map((c) => controlOf((c.introduces ?? [])[0])), ['ceiling', 'rls', 'src', 'play']);
    for (const c of walk.tour) assert.ok(!asList(c.anchor).includes('dock'), c.id);
  });
  it('RATCHET: CEILING’s key and slider are ONE card that pulses the slider; no two cards in a row ask for the same action', () => {
    const ce = walk.tour.filter((c) => (c.introduces ?? []).some((a) => controlOf(a) === 'ceiling'));
    assert.equal(ce.length, 1);
    assert.deepEqual([...(ce[0].introduces ?? [])].sort(), ['key:ceiling', 'lane:ceiling']);
    assert.deepEqual(ce[0].tapTargets, ['lane:ceiling']);
    assert.doesNotMatch(ce[0].line, /Tap CEILING/, 'CEILING is already on the slider');
    const action = (c: (typeof walk.tour)[number]) => [...new Set((c.tapTargets ?? []).map(controlOf))].sort().join('|');
    for (let i = 1; i < walk.tour.length; i++) {
      const a = action(walk.tour[i - 1]);
      if (a) assert.notEqual(action(walk.tour[i]), a, `${walk.tour[i - 1].id} → ${walk.tour[i].id}`);
    }
  });
  it('the connection: each control card lights its readout (where it has one) and the part of the display it changes', () => {
    const lit = (id: string) => asList(tour(id).anchor) as string[];
    assert.ok(lit('ceiling').includes('bezel:ceil') && lit('ceiling').includes('limit.wave') && lit('ceiling').includes('limit.gr'), 'CEILING → CEIL, the dashed line and the GR graph');
    assert.ok(lit('rls').includes('bezel:rls') && lit('rls').includes('limit.gr') && lit('rls').includes('limit.out'), 'RLS → RLS, the GR graph and OUT');
    assert.ok(lit('src').includes('limit.in'), 'SOURCE → IN');
    assert.ok(lit('play').includes('bezel:gr') && lit('play').includes('limit.ladder'), 'PLAY → the GR readout and the GR meter it names');
    for (const s of walk.steps) assert.ok(asList(s.anchor).some((a) => /^limit\./.test(a)), `${s.id}: no part of the display`);
  });
  it('RATCHET (rule 65): every control or part a line names is lit with it', () => {
    const NAMED: [RegExp, string[]][] = [
      [/\bGR graph\b/, ['limit.gr']],
      [/\bGR meter\b/, ['limit.ladder']],
      [/\bGR PEAK\b/, ['limit.gr']],
      [/\bon OUT\b|\bOn OUT\b/, ['limit.out', 'limit.wave']],
      [/\bon IN\b/, ['limit.in', 'limit.wave']],
      [/\bdashed\b/, ['limit.wave', 'limit.in', 'limit.out']],
    ];
    const check = (id: string, text: string, lit: string[]) => {
      for (const [re, any] of NAMED) if (re.test(text)) assert.ok(any.some((a) => lit.includes(a)), `${id}: names ${re} but lights ${lit.join(', ')}`);
    };
    for (const c of walk.tour.filter((x) => x.id !== 'readouts')) check(`tour.${c.id}`, c.line, asList(c.anchor) as string[]);
    for (const s of walk.steps) check(`${s.id}.notice`, s.notice, asList(s.noticeAnchor ?? s.anchor) as string[]);
  });
  it('a NOTICE that compares OUT with IN lights both (the whole wave box)', () => {
    for (const s of walk.steps.filter((x) => /\bon IN\b|than on IN\b/.test(x.notice))) {
      assert.ok((asList(s.noticeAnchor ?? s.anchor) as string[]).includes('limit.wave'), s.id);
    }
  });
  it('a NOTICE lights only the drawing (GR PEAK and the GR graph are the MODEL; the GR readout is measured while it plays)', () => {
    for (const s of walk.steps) {
      const n = asList(s.noticeAnchor ?? s.anchor) as string[];
      assert.ok(n.length > 0 && n.every((a) => /^limit\.(out|gr|wave|in)$/.test(a)), `${s.id}: ${n.join(', ')}`);
      assert.doesNotMatch(s.notice, /\bGR\b(?! PEAK| graph)/, `${s.id}: quotes the measured GR readout`);
    }
  });
  it('touch lights: play and the source light their own key and what they change', () => {
    assert.equal(TO.paramControl(walk, 'source'), 'src');
    assert.equal(TO.paramControl(walk, 'playing'), 'play');
    assert.equal(TO.paramControl(walk, 'tempo'), 'src');
    for (const c of ['lane:ceiling', 'key:ceiling', 'key:rls', 'key:src', 'play']) {
      assert.ok(TO.watchSpots(walk, c).some((a: string) => /^(limit\.|bezel:)/.test(a)), `${c}: no watch spot`);
    }
  });
});

describe('3b. one thing at a time (rule 40), each new thing explained the first time it is seen (rule 62)', () => {
  it('the display card lights only the wave box and hides the GR graph, until the GR graph’s own card', () => {
    assert.equal(tour('display').anchor, 'limit.wave');
    assert.equal(tour('event').anchor, 'limit.in');
    assert.equal(tour('over').anchor, 'limit.wave');
    for (const id of ['display', 'event', 'over']) assert.deepEqual(tour(id).hide, ['limit.gr'], id);
    assert.deepEqual(tour('gr').anchor, ['limit.gr', 'limit.ladder']);
    for (const c of walk.tour.slice(3)) assert.equal(c.hide, undefined, `${c.id}: hides nothing`);
  });
  it('rule 55: the reference point before the change: OVER and UNDER the line before the GR graph; 0 dB = untouched before "deeper"', () => {
    const at = (id: string) => walk.tour.findIndex((c) => c.id === id);
    assert.ok(at('event') < at('over') && at('over') < at('gr') && at('gr') < at('rest') && at('rest') < at('peak'));
    assert.match(tour('gr').line, /At 0 dB \(decibels\) nothing is turned down\. The deeper they dip, the more is turned down\./);
    // The limiter's graph rests at 0 dB and dips (the gate's rests down): said in so many words.
    assert.match(tour('rest').line, /^Between sound events no sound is over the dashed CEILING line, so nothing is turned down: the GR graph and the GR meter stay at 0 dB\. When the loud start is turned down, both dip, then climb back\.$/);
    // The readout prints the amount (5.0) while the scale says −5: one card ties the two.
    assert.equal(tour('peak').line, 'GR PEAK shows the most a sound event is turned down. It reads 5.0 dB when the GR graph dips to −5 dB: the sound is turned down by 5 dB.');
  });
  it('rule 54: the cards say the sound AND the picture ("loud start, shown tall"; "quieter held part, shown smaller")', () => {
    assert.match(tour('event').line, /a short loud start, shown tall, then a quieter held part, shown smaller, then a fade/);
    assert.match(tour('over').line, /on OUT it reaches only to the line/);
    assert.match(tour('over').line, /it is heard untouched, as tall as on IN/);
    assert.match(step('limiter.play').notice, /it is 5 dB lower in volume, shown smaller than on IN/);
  });
  it('the loud start is explained the first time it is seen: what a peak is', () => {
    assert.match(tour('event').line, /The loud start is a peak: a short moment that is louder than the rest\./);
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
    ceiling: /CEILING/, rls: /RLS/,
    src: /SOURCE|SOUND EVENT 1 kHz|CLICK 120|SINE 440 Hz|PINK NOISE/, play: /play button|\bPlay\b/, guideMe: /GUIDE ME/, info: /ⓘ/,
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
  it('the tour cards pulse their own key; the steps pulse key → chip → next key, the kept values first', () => {
    for (const c of walk.tour.filter((x) => ['ceiling', 'rls', 'src', 'play'].includes(x.id))) assert.deepEqual(c.tapTargets, (c.introduces ?? []).slice(0, 1), c.id);
    // The SOURCE comes from the step's requires (NEEDS.event), asked for first; the host adds its taps (2026-12-05).
    assert.deepEqual(step('limiter.play').tapTargets, ['lane:ceiling', 'key:rls', 'chip:rls', 'play']);
    assert.deepEqual(step('limiter.lower').tapTargets, ['key:rls', 'chip:rls', 'lane:ceiling']);
    assert.deepEqual(step('limiter.raise').tapTargets, ['lane:ceiling']);
    assert.deepEqual(step('limiter.release').tapTargets, ['lane:ceiling', 'key:rls', 'chip:rls']);
    assert.deepEqual(step('limiter.clicks').tapTargets, ['lane:ceiling', 'key:src', 'chip:src', 'key:rls', 'chip:rls']);
    // Step 6: CLICK is picked, so the lane holds the click's tempo: CEILING's key puts its slider back.
    assert.deepEqual(step('limiter.lookahead').tapTargets, ['key:ceiling', 'lane:ceiling', 'key:rls', 'chip:rls']);
  });
  const now = (id: string, st: State, tray: string | null = null, blocked?: Record<string, string>) => {
    // As the host: the card's own asks (the step's requires, unmet) come first, with their rules kept.
    const s = step(id);
    const state = { ...START, ...st };
    const ask = RQ.stepDoNow(s, state);
    const list = [...new Set([...ask.tap, ...s.tapTargets!])];
    return TT.pulseTargets(list, { walk, rule: s.done, keep: [...(s.keep ?? []).map((k) => k.rule), ...ask.rules], state, used: new Set<string>(), tray, blocked }, () => true);
  };
  it('the pulse walks the DO one target at a time; a blocked play button (the web) never pulses', () => {
    // Step 1 from the start settings: the SOUND EVENT is already picked, so play alone pulses.
    assert.deepEqual(now('limiter.play', {}), ['play']);
    assert.deepEqual(now('limiter.play', { source: 'pink' }), ['key:src']);
    assert.deepEqual(now('limiter.play', { source: 'pink' }, 'src'), ['chip:src']);
    assert.deepEqual(now('limiter.play', { ceiling: -40 }), ['lane:ceiling'], 'a moved CEILING pulses first');
    assert.deepEqual(now('limiter.play', { rls: 500 }), ['key:rls']);
    assert.deepEqual(now('limiter.play', { rls: 500 }, 'rls'), ['chip:rls']);
    // Step 2 with RLS left at 500: RLS first (its keep), then the slider.
    assert.deepEqual(now('limiter.lower', { rls: 500 }), ['key:rls']);
    assert.deepEqual(now('limiter.lower', {}), ['lane:ceiling']);
    // Step 4 after step 3 (CEILING at −15): the slider, then RLS and its row.
    assert.deepEqual(now('limiter.release', { ceiling: -15 }), ['lane:ceiling']);
    assert.deepEqual(now('limiter.release', { ceiling: -30 }), ['key:rls']);
    assert.deepEqual(now('limiter.release', { ceiling: -30 }, 'rls'), ['chip:rls']);
    // Step 5 after step 4 (CEILING −30, RLS 30), in the order of its words: CEILING, SOURCE, then RLS.
    assert.deepEqual(now('limiter.clicks', { ceiling: -30 }), ['lane:ceiling']);
    assert.deepEqual(now('limiter.clicks', { ceiling: -45 }), ['key:src']);
    assert.deepEqual(now('limiter.clicks', { ceiling: -45 }, 'src'), ['chip:src']);
    assert.deepEqual(now('limiter.clicks', { ceiling: -45, source: 'click' }), ['key:rls']);
    // Step 6 after step 5 (CLICK, −45, RLS 500): RLS alone; with CEILING moved, CEILING's key, then its slider.
    assert.deepEqual(now('limiter.lookahead', { ceiling: -45, source: 'click', rls: 500 }), ['key:rls']);
    assert.deepEqual(now('limiter.lookahead', { ceiling: -40, source: 'click', rls: 500 }), ['key:ceiling']);
    assert.deepEqual(now('limiter.lookahead', { ceiling: -40, source: 'click', rls: 500 }, 'ceiling'), ['lane:ceiling']);
    assert.deepEqual(now('limiter.play', { ceiling: -40 }, null, { playing: 'web' }), ['lane:ceiling']);
    assert.deepEqual(now('limiter.play', {}, null, { playing: 'web' }), []);
  });
  it('with CLICK picked the lane holds the tempo: a step that still needs CEILING says to tap CEILING first (laneHintFor)', () => {
    const v = (id: string) => ({ kind: 'do', at: 0, step: step(id), n: STEP_IDS.indexOf(id) + 1 }) as Parameters<typeof TT.laneHintFor>[1];
    assert.equal(TT.laneHintFor(walk, v('limiter.clicks'), 'src', { ...START, source: 'click', ceiling: -30 }), 'ceiling');
    assert.equal(TT.laneHintFor(walk, v('limiter.lookahead'), 'src', { ...START, source: 'click', ceiling: -40, rls: 500 }), 'ceiling');
    assert.equal(TT.laneHintFor(walk, v('limiter.lookahead'), 'src', { ...START, source: 'click', ceiling: -45, rls: 500 }), null, 'CEILING already right: no hint');
    // Step 1 with CLICK left picked by the tour and CEILING moved: its "drag the CEILING slider" line gets the hint too.
    assert.equal(TT.laneHintFor(walk, v('limiter.play'), 'src', { ...START, source: 'click', ceiling: -40 }), 'ceiling');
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
    ceil25: JSON.stringify({ param: 'ceiling', near: -25, tol: 0.5 }),
    ceil45: JSON.stringify({ param: 'ceiling', near: -45, tol: 0.5 }),
    rls30: JSON.stringify({ param: 'rls', eq: 30 }),
  };
  it('RATCHET (owner 2026-12-04): only step 1, whose DO says to press play, needs it; no step asks for it with a "First, …" line', () => {
    const hasPlaying = (s: Step) => E.ruleLeaves(F.stepRule(s) as Rule).some((r: Rule) => 'state' in r && r.state === 'playing');
    for (const s of walk.steps) assert.equal(hasPlaying(s), s.id === 'limiter.play', `${s.id}: play only where the DO asks for it`);
    for (const s of walk.steps) assert.ok(!(s.requires ?? []).some((r) => E.ruleParams(r.rule).includes('playing')), `${s.id}: no play requirement`);
    for (const s of walk.steps) assert.ok(!(s.keep ?? []).some((k) => /play button/.test(k.hint)), `${s.id}: no "First, tap the play button" line`);
  });
  it('steps 1 to 4 read the SOUND EVENT (its loud start, its held part, its GR PEAK); step 5 picks CLICK itself; step 6 reads the clicks', () => {
    for (const id of STEP_IDS.slice(0, 4)) assert.ok(has(step(id), { state: 'source', eq: 'burst' }), id);
    assert.deepEqual(step('limiter.clicks').requires, []);
    assert.ok(E.ruleLeaves(step('limiter.clicks').done as Rule).some((r: Rule) => 'state' in r && r.state === 'source' && r.eq === 'click'));
    assert.ok(has(step('limiter.lookahead'), { state: 'source', eq: 'click' }));
    // No step uses the SINE or the PINK NOISE (their GR never shows RLS: the truth sheet, section 10).
    for (const s of walk.steps) assert.ok(!E.ruleLeaves(F.stepRule(s) as Rule).some((r: Rule) => 'state' in r && r.state === 'source' && ['sine', 'pink'].includes(String(r.eq))), s.id);
  });
  it('each NOTICE’s numbers hold only at the other controls’ opening values: kept (asked for only while off) and part of the done rule', () => {
    assert.deepEqual(kept(step('limiter.play')), [K.ceil25, K.rls30]);
    // Step 2: at RLS 500 the held part would come out far under the line (GR left over from the loud start).
    assert.deepEqual(kept(step('limiter.lower')), [K.rls30]);
    // Step 3: GR PEAK 0.0 at every RLS; steps 4 and 5 ask for every value they need in their DO.
    for (const id of ['limiter.raise', 'limiter.release', 'limiter.clicks']) assert.equal(step(id).keep, undefined, id);
    // Step 6: "5 dB over" holds at CEILING −45.
    assert.deepEqual(kept(step('limiter.lookahead')), [K.ceil45]);
    for (const s of walk.steps) {
      const done = JSON.stringify(s.done);
      for (const k of kept(s)) assert.ok(done.includes(k), `${s.id}: ${k} is kept but not judged`);
    }
  });
  it('each step leaves the controls where the next one starts: step 4 ends on RLS 30 (step 5’s first half), step 5 on 500 (step 6 changes it)', () => {
    const lastOf = (id: string, p: string) => (E.ruleLeaves(step(id).done as Rule).filter((r: Rule) => 'param' in r && r.param === p).pop() as { eq?: number }).eq;
    assert.equal(lastOf('limiter.release', 'rls'), 30);
    const firstOf = (id: string, p: string) => (E.ruleLeaves(step(id).done as Rule).find((r: Rule) => 'param' in r && r.param === p) as { eq?: number }).eq;
    assert.equal(firstOf('limiter.clicks', 'rls'), 30);
    assert.equal(lastOf('limiter.clicks', 'rls'), 500);
    assert.equal(lastOf('limiter.lookahead', 'rls'), 30);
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
  it('the Tour on another source: the cards about the SOUND EVENT show their restore line; the GR graph, GR PEAK, readouts, SOURCE and PLAY cards need nothing', () => {
    const line = 'These words are about the SOUND EVENT. Tap SOURCE and pick SOUND EVENT 1 kHz (kilohertz).';
    for (const id of ['display', 'event', 'over', 'rest', 'ceiling', 'rls']) {
      assert.equal(RQ.viewRestore({ kind: 'tour', at: 1, card: tour(id), first: false } as View, START), null, id);
      const r = RQ.viewRestore({ kind: 'tour', at: 1, card: tour(id), first: false } as View, { ...START, source: 'pink' });
      assert.ok(r, id);
      assert.equal(r.lines[0], line, id);
      assert.deepEqual(r.tap.slice(0, 2), ['key:src', 'chip:src'], id);
    }
    for (const id of ['gr', 'peak', 'readouts', 'src', 'play']) assert.deepEqual(tour(id).requires, [], id);
  });
  it('the OVER AND UNDER card holds only with CEILING between the loud start and the held part, and RLS fast; REST needs the CEILING too', () => {
    const v = (id: string) => ({ kind: 'tour', at: 2, card: tour(id), first: false }) as View;
    for (const c of [-21, -25, -31]) assert.equal(RQ.viewRestore(v('over'), { ...START, ceiling: c }), null, `CEILING ${c}`);
    for (const c of [-20, -32, -45]) {
      const r = RQ.viewRestore(v('over'), { ...START, ceiling: c });
      assert.ok(r, `CEILING ${c}`);
      assert.deepEqual(r.lines, ['These words are about a CEILING under the loud start and over the held part. Drag the CEILING slider to −25 dB (decibels).']);
      assert.deepEqual(r.tap, ['lane:ceiling']);
    }
    for (const rls of [120, 500]) {
      const r = RQ.viewRestore(v('over'), { ...START, rls });
      assert.ok(r, `RLS ${rls}`);
      assert.deepEqual(r.lines, ['These words are about a fast RLS (RELEASE). Tap RLS and pick 30 ms (milliseconds).']);
    }
    assert.ok(RQ.viewRestore(v('rest'), { ...START, ceiling: -15 }), 'REST: nothing dips at −15 dB');
  });
  it('the "First, …" lines: the source, then each kept value, in dock order; with all met, the DO alone; later steps say "Next, …" (owner 2026-12-04)', () => {
    assert.deepEqual(RQ.stepDoNow(step('limiter.play'), START).lead, []);
    // Step 1 only plays (2026-12-05, as Gate): a wrong source leads, then the moved values.
    const one = RQ.stepDoNow(step('limiter.play'), { ...START, source: 'pink', ceiling: -40, rls: 500 });
    assert.deepEqual(one.lead, ['First, to see the loud start and the held part, tap SOURCE and pick SOUND EVENT 1 kHz (kilohertz).', 'Then drag the CEILING slider to −25 dB.', 'Then tap RLS and pick 30 ms.']);
    assert.deepEqual(RQ.stepDoNow(step('limiter.play'), { ...START, source: 'click' }).tap, ['key:src', 'chip:src']);
    // On a later step the wrong source leads, then the kept values.
    const two = RQ.stepDoNow(step('limiter.lower'), { ...START, source: 'pink', rls: 500 });
    assert.deepEqual(two.lead, ['First, to see the loud start and the held part, tap SOURCE and pick SOUND EVENT 1 kHz (kilohertz).', 'Then tap RLS and pick 30 ms.']);
    assert.deepEqual(two.tap, ['key:src', 'chip:src']);
    // Step 6 on the wrong source: CLICK first, then CEILING (CLICK holds the lane, so CEILING's key first).
    const six = RQ.stepDoNow(step('limiter.lookahead'), { ...START, source: 'burst', ceiling: -40, rls: 500 });
    assert.deepEqual(six.lead, ['First, to see single clicks, tap SOURCE and pick CLICK 120.', 'Then tap CEILING and drag its slider to −45 dB.']);
    const sixK = RQ.stepDoNow(step('limiter.lookahead'), { ...START, source: 'click', ceiling: -40, rls: 500 });
    assert.deepEqual(sixK.lead, ['First, tap CEILING and drag its slider to −45 dB.']);
    assert.equal(sixK.text, step('limiter.lookahead').do);
    // ONE "First" in the whole guide: the same line on step 6 opens with "Next, ".
    assert.deepEqual(RQ.leadForStep(sixK.lead, 6), ['Next, tap CEILING and drag its slider to −45 dB.']);
    assert.equal(RQ.leadForStep(one.lead, 1)[0].slice(0, 7), 'First, ');
    for (const s of walk.steps) for (const k of s.keep ?? []) assert.match(k.hint, /^First, /, `${s.id}: authored as "First, …" (the engine says "Next, …" after step 1)`);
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
  it('rule 57: the CEILING card holds NEXT until CEILING is back at −25 dB, where the RLS card’s "climbs back" shows', () => {
    assert.deepEqual(tour('ceiling').nextRequires!.map((r) => r.rule), [{ param: 'ceiling', near: -25, tol: 0.5 }]);
    assert.equal(tour('ceiling').nextRequires![0].restore, 'Before NEXT, drag the CEILING slider back to −25 dB, so only the loud start is over the dashed CEILING line.');
    for (const c of walk.tour.filter((x) => x.id !== 'ceiling')) assert.equal(c.nextRequires, undefined, c.id);
    const v = { kind: 'tour', card: tour('ceiling') } as never;
    assert.ok(RQ.noticeRequires(v).some((r: { rule: unknown }) => JSON.stringify(r.rule) === JSON.stringify({ param: 'ceiling', near: -25, tol: 0.5 })));
  });
});

describe('6. the whole walk, done as a student does it, from the start settings', () => {
  const items = F.walkItems(walk);
  const first = items.findIndex((it: { kind: string }) => it.kind === 'step');
  const at = (id: string) => items.findIndex((it: { kind: string; step?: { id: string } }) => it.kind === 'step' && it.step?.id === id);
  type V = { kind: string; n?: number };
  it('WAY 1: each step completes from where the one before leaves it, in order, then Free play', () => {
    let s: State = { ...START };
    const r = F.createWalkRunner(walk, s, first);
    const go = (o: State) => {
      s = { ...s, ...o };
      r.setState(s);
    };
    const n = () => (r.view() as V).n;
    assert.equal(n(), 1);
    go({ playing: true });
    assert.equal(n(), 2, 'SOUND EVENT 1 kHz at the opening values is the start: play alone does step 1');
    go({ playing: false });
    // 2 · CEILING all the way down
    go({ ceiling: -40 });
    assert.equal(n(), 2, '−40 dB is not the end of the slider');
    go({ ceiling: -45 });
    assert.equal(n(), 3);
    // 3 · CEILING all the way up
    go({ ceiling: -20 });
    assert.equal(n(), 3, '−20 dB is not the end of the slider');
    go({ ceiling: -15 });
    assert.equal(n(), 4);
    // 4 · CEILING −30, then RLS 500, then 30
    go({ rls: 500 });
    go({ rls: 30 });
    assert.equal(n(), 4, 'RLS does not count while CEILING is still at −15');
    go({ ceiling: -30 });
    assert.equal(n(), 4, 'CEILING −30 alone is not the task');
    go({ rls: 120 });
    assert.equal(n(), 4, '120 ms is not the task');
    go({ rls: 500 });
    go({ rls: 30 });
    assert.equal(n(), 5);
    // 5 · CEILING −45, CLICK 120, then RLS 500 (RLS 30 already stands: the first half)
    go({ ceiling: -45 });
    assert.equal(n(), 5);
    go({ source: 'click' });
    assert.equal(n(), 5, 'the clicks at 30 ms are on screen, then 500 ms completes it');
    go({ rls: 500 });
    assert.equal(n(), 6);
    // 6 · RLS 30
    go({ rls: 120 });
    assert.equal(n(), 6, '120 ms is not the task');
    go({ rls: 30 });
    assert.equal((r.view() as V).kind, 'free');
  });
  it('steps 2 to 6 complete with the sound STOPPED (rule 65: without the play button)', () => {
    let s: State = { ...START, playing: false };
    const r = F.createWalkRunner(walk, s, at('limiter.lower'));
    const go = (o: State) => {
      s = { ...s, ...o };
      r.setState(s);
    };
    for (const o of [{ ceiling: -45 }, { ceiling: -15 }, { ceiling: -30 }, { rls: 500 }, { rls: 30 }] as State[]) go(o);
    assert.equal((r.view() as V).n, 5);
    for (const o of [{ ceiling: -45 }, { source: 'click' }, { rls: 500 }] as State[]) go(o);
    assert.equal((r.view() as V).n, 6);
    go({ rls: 30 });
    assert.equal((r.view() as V).kind, 'free');
  });
  it('WAY 2: controls left wrong. Each step asks for what its NOTICE needs first, and does not count until it holds', () => {
    // Step 2 (CEILING −45) entered with RLS at 500: −45 alone is not enough.
    let s: State = { ...START, rls: 500 };
    const r = F.createWalkRunner(walk, s, at('limiter.lower'));
    const go = (o: State) => {
      s = { ...s, ...o };
      r.setState(s);
    };
    go({ ceiling: -45 });
    assert.equal((r.view() as V).n, 2, 'not done: the held part would come out far under the line');
    assert.deepEqual(RQ.stepDoNow(step('limiter.lower'), s).lead, ['First, tap RLS and pick 30 ms.']);
    go({ rls: 30 });
    assert.equal((r.view() as V).n, 3);
    // Step 6 entered with CEILING moved: RLS 30 alone is not enough.
    let s6: State = { ...START, source: 'click', ceiling: -40, rls: 500 };
    const r6 = F.createWalkRunner(walk, s6, at('limiter.lookahead'));
    const go6 = (o: State) => {
      s6 = { ...s6, ...o };
      r6.setState(s6);
    };
    go6({ rls: 30 });
    assert.equal((r6.view() as V).n, 6, 'not done: "5 dB over" is about CEILING −45');
    go6({ ceiling: -45 });
    assert.equal((r6.view() as V).kind, 'free');
    // …and on the wrong source a step asks for the SOUND EVENT first.
    assert.equal(RQ.stepDoNow(step('limiter.release'), { ...START, source: 'click' }).lead[0], 'First, to see the loud start and the held part, tap SOURCE and pick SOUND EVENT 1 kHz (kilohertz).');
  });
  it('step 2 (CEILING): the slider is judged when the finger lifts, then the 1 s beat', () => {
    let s: State = { ...START };
    const r = F.createWalkRunner(walk, s, at('limiter.lower'), { deferDone: true });
    const g = SG.createDoneGate(() => r);
    const feed = (o: State, dragging: boolean, t: number) => {
      s = { ...s, ...o };
      return g.change(s, dragging, t);
    };
    assert.equal(feed({ ceiling: -45 }, true, 0), 'held', 'never mid-drag');
    assert.equal(feed({}, false, 10), 'done');
    assert.equal(g.tick(1009), false);
    assert.equal(g.tick(1010), true);
    assert.equal((r.view() as V).n, 3);
  });
  it('the web (play blocked): only step 1 has a blocked reason, so NEXT stands in there and nowhere else', () => {
    const blocked = { playing: 'The effect audio can’t play on the web.' };
    assert.deepEqual(walk.steps.filter((s) => RQ.stepBlockedReason(s, blocked)).map((s) => s.id), ['limiter.play']);
  });
  it('Show me: every step but the first (only the student presses play), each in the order of its words', () => {
    const setters = Object.fromEntries([...PARAMS.map((p) => p.name), 'source'].map((n) => [n, { set: () => {} }]));
    assert.deepEqual(walk.steps.filter((s) => s.done && E.ruleShowable(s.done, setters)).map((s) => s.id), STEP_IDS.slice(1));
    assert.deepEqual(E.showMePlan(step('limiter.lower').done as Rule, START), [{ param: 'ceiling', value: -45 }]);
    assert.deepEqual(E.showMePlan(step('limiter.raise').done as Rule, { ...START, ceiling: -45 }), [{ param: 'ceiling', value: -15 }]);
    assert.deepEqual(E.showMePlan(step('limiter.release').done as Rule, { ...START, ceiling: -15 }), [
      { param: 'ceiling', value: -30 },
      { param: 'rls', value: 500 },
      { param: 'rls', value: 30 },
    ]);
    // Step 5: CEILING first (with CLICK picked the lane holds the tempo), then CLICK, then RLS 500.
    const five = E.showMePlan(step('limiter.clicks').done as Rule, { ...START, ceiling: -30 }).filter((p: { param: string; value: unknown }) => !(p.param === 'rls' && p.value === 30));
    assert.deepEqual(five, [
      { param: 'ceiling', value: -45 },
      { param: 'source', value: 'click' },
      { param: 'rls', value: 500 },
    ]);
    assert.deepEqual(E.showMePlan(step('limiter.lookahead').done as Rule, { ...START, source: 'click', ceiling: -45, rls: 500 }), [{ param: 'rls', value: 30 }]);
  });
  it('the guide ends by saying where to go next, by an on-screen name (owner 2026-12-04)', () => {
    assert.equal(walk.endNext, 'Next: the CHECK tab has four questions on what you learned.');
    const checks = code('src/features/lab/understandingChecks.ts');
    const lim = checks.slice(checks.indexOf('const LIMITER'), checks.indexOf('const DEESSER'));
    assert.equal((lim.match(/^\s{4}id: '/gm) ?? []).length, 4);
  });
});

describe('7. words: every instruction names what to tap, what opens, what to pick, exactly as drawn', () => {
  /** Every option label the Limiter page draws. */
  const LABELS = new Set<string>([...LIM.matchAll(/\{ label: '([^']+)', value:/g)].map((m) => m[1]));
  for (const l of ['SOUND EVENT 1 kHz', 'CLICK 120', 'SINE 440 Hz', 'PINK NOISE']) LABELS.add(l);
  /** Option-like words in an instruction. */
  const quoted = (t: string): string[] => [...t.matchAll(/−\d+ dB SQUASH|SOUND EVENT \d+ kHz|CLICK \d+|SINE \d+ Hz|PINK NOISE/g)].map((m) => m[0]);
  const texts = () => [
    ...walk.tour.map((c) => ({ id: `tour.${c.id}`, text: c.line, tray: ['rls', 'src'].includes(c.id) })),
    ...walk.tour.flatMap((c) => (c.requires ?? []).map((r) => ({ id: `tour.${c.id}.restore`, text: r.restore, tray: false }))),
    ...walk.steps.map((s) => ({ id: s.id, text: [...(s.keep ?? []).map((k) => k.hint), s.do].join(' '), tray: false })),
    ...walk.steps.flatMap((s) => (s.requires ?? []).map((r) => ({ id: `${s.id}.restore`, text: r.restore, tray: false }))),
  ];
  it('RATCHET: a tour card that opens a row says so, and says what to pick, every chip of the key', () => {
    for (const t of texts().filter((x) => x.tray)) {
      assert.match(t.text, /\bA row of settings opens\b/, `${t.id}: does not say what opens`);
      assert.match(t.text, /\bPick\b/, `${t.id}: does not say what to pick`);
    }
    assert.match(tour('rls').line, /Tap RLS\. A row of settings opens\. Pick 30 ms, 120 ms or 500 ms \(milliseconds\)\./);
    assert.match(tour('src').line, /Tap SOURCE\. A row of settings opens\. Pick the sound sent IN: SOUND EVENT 1 kHz \(kilohertz\), CLICK 120, SINE 440 Hz \(hertz\) or PINK NOISE\./);
  });
  it('RATCHET: every option label quoted is drawn on the page, character for character', () => {
    for (const t of texts()) for (const q of quoted(t.text)) assert.ok(LABELS.has(q), `${t.id}: "${q}" is not a label on the page`);
    for (const l of ['30 ms', '120 ms', '500 ms', '−15 dB', '−25 dB', '−35 dB', '−45 dB SQUASH']) assert.ok(LABELS.has(l), l);
  });
  it('action → result: the instruction, then (its own sentence) what changes and where to look', () => {
    for (const c of walk.tour.filter((x) => ['ceiling', 'rls', 'src'].includes(x.id))) {
      assert.ok(c.line.split(/(?<=\.)\s+/).length >= 2, `${c.id}: the result is its own sentence`);
    }
    assert.match(tour('ceiling').line, /Drag the slider: it goes from −45 to −15 dB\. A lower CEILING turns more of the note down\. A CEILING over the whole note turns nothing down\./);
    assert.match(tour('rls').line, /At RLS 500 ms the GR graph climbs back slowly\./);
    assert.match(tour('src').line, /Each peaks near −20 dBFS \(decibels relative to full scale\)\./);
  });
  it('the effect described accurately: a limiter turns DOWN what is OVER CEILING, down to it, and lets what is under it through untouched', () => {
    assert.equal(walk.walkIntro!.learn, 'How a limiter keeps the loudest moments under a set level and leaves the rest alone.');
    assert.match(tour('display').line, /The dashed line is the CEILING\. Sound over the line is turned down to it\. Sound under the line gets through untouched\./);
    assert.match(tour('ceiling').line, /^CEILING is the level the limiter holds the sound down to\./);
    assert.match(tour('rls').line, /^RLS sets how fast the limiter stops turning the sound down after a peak\./);
    for (const t of allTexts()) assert.doesNotMatch(t.text, /\b(removes?|deletes?|erases?|mutes?|silences)\b/i, `${t.id}: a limiter turns sound down`);
    // No opening card speaks of lookahead: the last step shows it and names it.
    for (const c of walk.tour) assert.doesNotMatch(c.line, /look ?ahead|looks? ahead/i, c.id);
    assert.match(step('limiter.lookahead').why, /This limiter needs 0\.1 ms to react and cannot look ahead/); // 0.1 ms = LIMIT_ATTACK_MS, the engine's own (reader 2026-12-04: lookahead alone is not the cause)
    assert.equal(L.LIMIT_ATTACK_MS, 0.1);
    assert.match(step('limiter.lookahead').why, /Limiters that must stop every peak use lookahead: they hold the sound back a moment, so they see each peak coming\.$/);
  });
  it('the PLAY card says what is measured and what is the MODEL', () => {
    assert.equal(tour('play').line, 'Tap the play button at the top to hear the limiter; tap it again to stop. While the sound plays, the GR readout and GR meter measure it. When it stops, they show MODEL: worked out from the settings.');
    assert.match(FLOW, />MODEL, NOT MEASURED</);
  });
});

describe('8. the opening card, abbreviations, done lines', () => {
  const PARTS = /[▸▶ⓘ■]|\b(IN|OUT|LIMIT|CEILING|CEIL|RLS|GR|SOURCE|CLICK|SINE|PINK|SQUASH|GUIDE ME|LAB NOTES)\b/;
  it('RATCHET: the opening card calms: learn ≤ 90 characters, two sentences, no control or screen-part names', () => {
    const { learn, next } = walk.walkIntro!;
    assert.ok(learn.length <= 90, `${learn.length}`);
    assert.equal(`${learn} ${next}`.split(/(?<=[.!?])\s+/).filter((x) => x.trim()).length, 2);
    assert.doesNotMatch(`${learn} ${next}`, PARTS);
    assert.doesNotMatch(`${learn} ${next}`, /\byour\b/i);
    assert.match(next, /^You’ll set the limit yourself/);
  });
  const map = walk.abbreviations ?? {};
  const TOKEN: Record<string, RegExp> = { CEIL: /\bCEIL\b/, GR: /\bGR\b/, RLS: /\bRLS\b/, dB: /\bdB\b/, dBFS: /\bdBFS\b/, ms: /\d\s?ms\b/, kHz: /\bkHz\b/, Hz: /\bHz\b/ };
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
  /** Lines that can show at any time (a restore line), and the CEILING card's NEXT line. */
  const restores = () => [
    ...walk.tour.flatMap((c) => (c.requires ?? []).map((r) => ({ id: `tour.${c.id}.restore`, text: r.restore }))),
    ...walk.steps.flatMap((s) => (s.requires ?? []).map((r) => ({ id: `${s.id}.restore`, text: r.restore }))),
  ];
  const anyTime = () => [...restores(), ...walk.tour.flatMap((c) => (c.nextRequires ?? []).map((r) => ({ id: `tour.${c.id}.next`, text: r.restore })))];
  it('the map: CEIL, RLS, GR, dB, dBFS, ms, kHz, Hz', () => {
    assert.deepEqual(map, { CEIL: 'CEILING', RLS: 'RELEASE', GR: 'GAIN REDUCTION', dB: 'decibels', dBFS: 'decibels relative to full scale', ms: 'milliseconds', kHz: 'kilohertz', Hz: 'hertz' });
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
    const KNOWN = new Set(['IN', 'OUT', 'LIMIT', 'CLICK', 'SINE', 'PINK', 'NOISE', 'SOUND', 'EVENT', 'PEAK', 'MODEL', 'NEXT', 'CHECK', 'GUIDE', 'ME', 'STEP', 'BY', 'AND', 'GAIN']);
    const unknown = new Set<string>();
    for (const t of [...inOrder(), ...anyTime(), { id: 'end', text: walk.endNext ?? '' }]) for (const m of t.text.matchAll(/\b[A-Z]{2,5}\b/g)) if (!KNOWN.has(m[0]) && !(m[0] in map)) unknown.add(m[0]);
    assert.deepEqual([...unknown], []);
  });
  it('RATCHET: every step says what the student did: ≤ 60 characters, "You …", the exact labels', () => {
    for (const s of walk.steps) {
      assert.ok(s.doneLine && s.doneLine.length <= SG.DONE_LINE_MAX, `${s.id}: ${s.doneLine?.length}`);
      assert.match(s.doneLine!, /^You /, s.id);
    }
    assert.deepEqual(walk.steps.map((s) => s.doneLine), [
      'You played the sound event.',
      'You lowered CEILING to −45 dB.',
      'You raised CEILING to −15 dB.',
      'You picked RLS 500 ms, then 30 ms.',
      'You compared RLS 30 ms and 500 ms on CLICK 120.',
      'You picked RLS 30 ms and compared the clicks with CEILING.',
    ]);
  });
});

describe('9. the lab’s CURRENT words, pinned: a content.ts change re-checks this wiring', () => {
  const src = LAB_LESSONS.limiter.steps ?? [];
  it('the six DOs as content.ts has them', () => {
    assert.deepEqual(src.map((s: { do: string }) => s.do), [
      'Tap the play button at the top to play the sound event.',
      'Drag the CEILING slider all the way down, to −45 dB.',
      'Drag the CEILING slider all the way up, to −15 dB.',
      'Drag the CEILING slider to −30 dB. Tap RLS and pick 500 ms. Watch one sound event go through. Then pick 30 ms.',
      'Drag the CEILING slider all the way down, to −45 dB. Tap SOURCE and pick CLICK 120. Tap RLS and watch the GR graph at 30 ms. Then pick 500 ms.',
      'Tap RLS and pick 30 ms. Then compare each click on OUT with the dashed CEILING line.',
    ]);
  });
  it('the NOTICEs as content.ts has them', () => {
    assert.deepEqual(src.map((s: { notice: string }) => s.notice), [
      'On OUT, the loud start reaches only to the dashed CEILING line: it is 5 dB lower in volume, shown smaller than on IN, and GR PEAK reads 5.0 dB. The held part is heard untouched, as tall as on IN.',
      'On OUT, the whole note reaches only to the dashed CEILING line: the loud start and the held part sound equally loud, shown at the same height, with a short dip between them. GR PEAK reads 25.0 dB.',
      'On OUT, the sound event is heard untouched, as tall as on IN. The GR graph stays at 0 dB, and GR PEAK reads 0.0 dB: nothing is turned down.',
      'At RLS 500 ms, the GR graph climbs back slowly: the held part comes out lower in volume than on IN, shown smaller. At RLS 30 ms, the graph climbs back fast: the held part is heard nearly untouched.',
      'At RLS 30 ms, each click is turned down, and the GR graph is back at 0 dB before the next one. At RLS 500 ms, the GR graph never gets back to 0 dB, so later clicks sound quieter than at RLS 30 ms.',
      'On OUT, each click comes out a little over the dashed CEILING line: it is heard about 5 dB louder than CEILING −45 dB. The limiter turns each click down, but not all the way to CEILING.',
    ]);
  });
  it('the WHYs as content.ts has them', () => {
    assert.deepEqual(src.map((s: { why: string }) => s.why), [
      'The loud start is at −20 dBFS, 5 dB over the −25 dB CEILING, so the limiter turns it down by 5 dB: the GR graph dips to −5 dB. The held part is under CEILING, so it gets through untouched.',
      'At CEILING −45 dB the held part is over CEILING too, so the limiter turns it down as well. Loud and quiet parts come out at the same level: heavy limiting takes away the difference between them.',
      'The whole sound event is under CEILING now, so the limiter turns nothing down. A limiter that shows no GR is not broken: no sound is loud enough to need it.',
      'RLS sets how fast the limiter stops turning the sound down after a peak. The held part is under CEILING, but at RLS 500 ms it is still turned down, because the limiter lets go so slowly. A slow RLS makes the sound after each peak quieter.',
      'A slow RLS keeps the limiter turning the sound down long after a peak has passed. When peaks come close together, GR never gets back to 0 dB, so each click comes out a little quieter on OUT than at RLS 30 ms.',
      'A click rises very fast. This limiter needs 0.1 ms to react and cannot look ahead, so the start of each click gets through. Limiters that must stop every peak use lookahead: they hold the sound back a moment, so they see each peak coming.',
    ]);
  });
  it('the lesson rows that changed with the display: RLS’s values, the SOUND EVENT, GR as MODEL when stopped, the click over the line', () => {
    const rows = Object.fromEntries((LAB_LESSONS.limiter.controls ?? []).map((c: { key: string }) => [c.key, c])) as Record<string, { range?: string; definition: string; practical?: string }>;
    assert.equal(rows.release.range, 'This lab 30, 120, 500 ms · starts at 30 · many limiters 1 ms–1 s');
    assert.match(rows.ceiling.range!, /^This lab −45 … −15 dB/);
    assert.match(rows.display.definition, /each sound event is one note: a short loud start, a quieter held part, then a fade/);
    assert.match(rows.display.practical!, /Between sound events it rests at 0 dB\. The graph is worked out from the settings, so it shows with the sound off\./);
    assert.match(rows.display.practical!, /On CLICK, each click comes out a little louder than CEILING, shown a little over the CEILING line, because this limiter cannot look ahead\./);
    assert.match(rows.gain_reduction.definition, /While the sound is stopped, the GR readout and the GR meter show MODEL/);
    assert.equal(rows.gain_reduction.range, '0 to −30 dB on the graph · the GR meter and GR PEAK read the amount: 0 to 30 dB');
    const all = JSON.stringify(LAB_LESSONS.limiter);
    assert.doesNotMatch(all, /DRUM-HIT|dotted outline|amber dashed lines|— dB while stopped|starts at 120/);
  });
});

// ── The engine's own law, sample by sample (Effects.hpp DynamicsEffect, LimiterMode) ──
// A peak detector on |x|: toward a rise with a one-pole at 0.1 ms (forced in LimiterMode), toward a fall with a
// one-pole at RLS; GR = max(0, 20·log10(env) − CEILING). The generator's SOUND EVENT is a 1 kHz sine shaped by
// limitEventAmp (the level writes of limitEventSchedule).
const FS = 48000;
const onePole = (ms: number) => 1 - Math.exp(-1 / (0.001 * Math.max(ms, 0.01) * FS));
/** The engine on the SOUND EVENT: the deepest GR in each ms of the second 3 s period. */
function engineEventGr(ceil: number, rls: number): number[] {
  const aA = onePole(0.1);
  const aR = onePole(rls);
  let env = 0;
  const out: number[] = [];
  for (let pass = 0; pass < 2; pass++) {
    for (let m = 0; m < L.LIMIT_EVENT_PERIOD_MS; m++) {
      let deep = 0;
      for (let k = 0; k < 48; k++) {
        const t = m + k / 48;
        const x = Math.abs(L.limitEventAmp(t) * Math.sin(2 * Math.PI * t));
        env += (x > env ? aA : aR) * (x - env);
        const over = 20 * Math.log10(env + 1e-9) - ceil;
        if (over > deep) deep = over;
      }
      if (pass === 1) out.push(deep);
    }
  }
  return out;
}
/** The engine on the CLICK (5 ms, Hann-shaped 1 kHz, −20 dBFS peak), one beat of the settled train:
 *  the deepest GR, the shallowest GR, and the click's loudest moment on OUT (dBFS). */
function engineClick(ceil: number, rls: number, bpm: number): { peak: number; low: number; outDb: number } {
  const aA = onePole(0.1);
  const aR = onePole(rls);
  const n = Math.round((60 / bpm) * FS);
  const pk = 10 ** (L.LIMIT_EVENT_PEAK_DB / 20);
  let env = 0;
  let peak = 0, low = Infinity, out = 0;
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < n; i++) {
      const t = i / FS;
      const x = t < 0.005 ? pk * 0.5 * (1 - Math.cos((2 * Math.PI * t) / 0.005)) * Math.sin(2 * Math.PI * 1000 * t) : 0;
      env += (Math.abs(x) > env ? aA : aR) * (Math.abs(x) - env);
      const gr = Math.max(0, 20 * Math.log10(env + 1e-9) - ceil);
      if (pass === 2) {
        peak = Math.max(peak, gr);
        low = Math.min(low, gr);
        out = Math.max(out, Math.abs(x) * 10 ** (-gr / 20));
      }
    }
  }
  return { peak, low, outDb: dbOf(out) };
}

// RULE 59: the processor truth sheet. Every number the words quote, re-run from the lab's one model
// (limiterEventGr.ts), control by control; and the model held to the engine. The sheet itself is in
// Downloads/2026-12-04_LIMITER_GUIDE_EVERY_LINE_GRADED.
describe('10. the truth sheet: what a limiter does, and every number the words quote', () => {
  const peak = (c: number, rls = 30) => r1(L.limitEventGrPeakDb(c, rls));
  const grAt = (c: number, rls: number, ms: number) => L.limitEventGrAtMs(c, rls, ms);
  const outDb = (c: number, rls: number, ms: number) => L.limitEventOutDb(c, rls, ms);
  it('the SOUND EVENT: a loud start rising in 10 ms to −20 dBFS, dropping at 25 ms, a held part at −32 dBFS from 40 to 500 ms, a fade, silent from 800 ms; one every 3 s', () => {
    assert.deepEqual([L.LIMIT_EVENT_PEAK_DB, L.LIMIT_EVENT_HELD_DB], [-20, -32]);
    assert.deepEqual([L.LIMIT_EVENT_RISE_MS, L.LIMIT_EVENT_DROP_AT, L.LIMIT_EVENT_HELD_AT, L.LIMIT_EVENT_FADE_AT, L.LIMIT_EVENT_MS, L.LIMIT_EVENT_PERIOD_MS], [10, 25, 40, 500, 800, 3000]);
    assert.deepEqual([L.LIMIT_EVENT_STEP_MS, L.LIMIT_EVENT_FADE_STEP_DB, L.LIMIT_ATTACK_MS, L.LIMIT_GR_MAX_DB], [15, -1.7, 0.1, 30]);
    const pkLin = 10 ** (-20 / 20);
    assert.equal(L.limitEventAmp(-1), 0);
    assert.equal(L.limitEventAmp(0), 0);
    assert.ok(Math.abs(L.limitEventAmp(5) - pkLin / 2) < 1e-12, 'half way up at 5 ms');
    for (const u of [10, 15, 24.9]) assert.ok(Math.abs(L.limitEventLevelDb(u) + 20) < 1e-9, `the peak at ${u} ms`);
    for (const u of [40, 200, 499.9]) assert.ok(Math.abs(L.limitEventLevelDb(u) + 32) < 1e-9, `the held part at ${u} ms`);
    assert.ok(L.limitEventLevelDb(30) < -20 && L.limitEventLevelDb(30) > -32, 'the drop, between');
    assert.equal(L.limitEventAmp(800), 0);
    assert.equal(L.limitEventAmp(1500), 0);
    for (let u = 10; u < 800; u += 0.5) assert.ok(L.limitEventAmp(u + 0.5) <= L.limitEventAmp(u) + 1e-15, `never louder again after the peak (${u} ms)`);
    // The sound the phone plays is this same shape (the config's pace schedule is the model's).
    const sch = L.limitEventSchedule();
    assert.equal(sch.startDb, 0);
    assert.equal(sch.offMs, 800);
    assert.deepEqual(sch.steps.slice(0, 2), [[25, -12], [500, -13.7]]);
    assert.deepEqual(sch.steps[sch.steps.length - 1], [785, -46]);
    assert.equal(sch.steps.length, 21);
    for (let i = 1; i < sch.steps.length; i++) {
      assert.ok(sch.steps[i][1] < sch.steps[i - 1][1], `falling at ${sch.steps[i][0]} ms`);
      if (i >= 2) assert.equal(sch.steps[i][0] - sch.steps[i - 1][0], 15, `15 ms apart at ${sch.steps[i][0]} ms`);
    }
    // Each write is the level the shape reaches 15 ms after it (relative to the −20 dBFS peak).
    for (const [t, db] of sch.steps) if (t + 15 < 800) assert.ok(Math.abs(L.limitEventLevelDb(t + 15) - (db - 20)) < 0.01, `the write at ${t} ms`);
    assert.match(CONFIGS, /const LIMIT_EVENT_ENV = limitEventSchedule\(\);/);
    assert.match(CONFIGS, /levelDb: LIMIT_EVENT_PEAK_DB \+ LIMIT_EVENT_ENV\.startDb \}/);
    assert.match(CONFIGS, /paceOnMs: LIMIT_EVENT_ENV\.offMs,\s*paceEnv: LIMIT_EVENT_ENV,/);
  });
  it('the model is the engine’s law: up at once (ATTACK fixed at 0.1 ms), down at RLS in level (63% of the way after one RLS time), GR = how far over CEILING', () => {
    const eng = code('modules/ape-dsp/ios/core/Effects.hpp');
    assert.match(eng, /fx::onePole\(mode_ == LimiterMode \? 0\.1 : attackMs_\.load\(\), fs_\)/);
    assert.match(eng, /if \(x > env_\) env_ \+= aA \* \(x - env_\);\s*else env_ \+= aR \* \(x - env_\);/);
    assert.match(eng, /\} else if \(mode_ == LimiterMode\) \{\s*const double over = envDb - ceiling;\s*const double gr = over > 0\.0 \? over : 0\.0;/);
    assert.match(LIM, /attackMs: 0\.1,/);
    // One ms of the sensor: a louder sound is followed at once; a quieter one at RLS, never faster.
    const aRel = 1 - Math.exp(-1 / 100);
    assert.equal(L.limitSensorStep(0.05, 0.1, aRel), 0.1);
    assert.ok(Math.abs(L.limitSensorStep(0.1, 0, aRel) - 0.1 * (1 - aRel)) < 1e-15);
    for (const x of [0, 0.01, 0.03, 0.06, 0.09]) assert.ok(L.limitSensorStep(0.1, x, aRel) >= 0.1 * (1 - aRel) - 1e-15 && L.limitSensorStep(0.1, x, aRel) >= x, `x ${x}`);
    // After one RLS time with nothing playing: 63% of the way down in level, 8.7 dB.
    let env = 0.1;
    for (let m = 0; m < 100; m++) env = L.limitSensorStep(env, 0, aRel);
    assert.ok(Math.abs(env / 0.1 - Math.exp(-1)) < 1e-9);
    assert.ok(Math.abs(L.limitGrOf(0.1, -25) - 5) < 1e-9 && L.limitGrOf(0.1, -15) === 0 && L.limitGrOf(0, -45) === 0);
    // At rest: 0 dB before each event.
    for (const c of [-45, -30, -25]) for (const rls of [30, 120, 500]) assert.equal(grAt(c, rls, -1), 0, `${c} / ${rls}: at rest before the event`);
  });
  it('the model against the engine, sample by sample (48 kHz): within 0.6 dB at every ms from 3 ms on, within 2 dB before', (t) => {
    let worst = 0;
    for (const c of [-15, -20, -21, -25, -30, -35, -45]) {
      for (const rls of [30, 120, 500]) {
        const e = engineEventGr(c, rls);
        const p = L.limitEventGrProfile(c, rls);
        assert.equal(p.length, e.length);
        for (let m = 0; m < e.length; m++) {
          const d = Math.abs(e[m] - p[m]);
          if (m >= 3 && d > worst) worst = d;
          assert.ok(d <= (m < 3 ? 2 : 0.6), `CEILING ${c}, RLS ${rls}, ${m} ms: model ${p[m].toFixed(2)}, engine ${e[m].toFixed(2)}`);
        }
        // GR PEAK as the engine reads it, within 0.15 dB.
        assert.ok(Math.abs(Math.max(...e.slice(0, 800)) - L.limitEventGrPeakDb(c, rls)) < 0.15, `CEILING ${c}, RLS ${rls}: GR PEAK`);
      }
    }
    t.diagnostic(`worst difference from 3 ms on: ${worst.toFixed(2)} dB`);
  });
  it('GR never climbs back faster than RLS allows: no ms of the profile is more than one RLS step (8.7 dB ÷ RLS ms) shallower than the one before', () => {
    const LOG_E = 20 * Math.log10(Math.E);
    for (let c = -45; c <= -15; c++) {
      for (const rls of [30, 120, 500]) {
        const p = L.limitEventGrProfile(c, rls);
        const fall = LOG_E / rls;
        for (let m = 0; m + 1 < p.length; m++) assert.ok(p[m] - p[m + 1] <= fall + 1e-9, `CEILING ${c}, RLS ${rls}, ${m} ms: ${(p[m] - p[m + 1]).toFixed(3)} dB in 1 ms`);
      }
    }
    // …and it does climb back at RLS: after the loud start, between the loud start and the held part.
    for (let c = -31; c <= -21; c++) assert.ok(L.limitEventGrBackMs(c, 500) > L.limitEventGrBackMs(c, 120) && L.limitEventGrBackMs(c, 120) > L.limitEventGrBackMs(c, 30), `CEILING ${c}`);
  });
  it('CEILING (steps 1 to 3, the CEILING card): GR PEAK = −20 − CEILING from −21 to −45, 0.0 from −20 to −15, at every RLS', () => {
    for (let c = -45; c <= -15; c++) for (const rls of [30, 120, 500]) assert.equal(peak(c, rls), c <= -21 ? -20 - c : 0, `CEILING ${c}, RLS ${rls}`);
    assert.deepEqual([-25, -45, -15].map((c) => peak(c)), [5, 25, 0], 'steps 1, 2, 3');
  });
  it('the three zones: −15 … −20 nothing over; −21 … −31 only the loud start; −32 … −45 the held part too (the whole note at CEILING)', () => {
    // Nothing over: OUT is IN, the GR graph flat at 0 dB.
    for (let c = -20; c <= -15; c++) for (const rls of [30, 120, 500]) assert.equal(Math.max(...L.limitEventGrProfile(c, rls)), 0, `CEILING ${c}, RLS ${rls}`);
    // Only the loud start (RLS 30, the step's value): it stops at the line; the held part comes out as it went in.
    for (let c = -31; c <= -21; c++) {
      assert.ok(Math.abs(outDb(c, 30, 20) - c) < 0.3, `CEILING ${c}: the loud start at ${outDb(c, 30, 20).toFixed(2)} dBFS`);
      for (const ms of [100, 200, 450]) assert.ok(grAt(c, 30, ms) < 0.05, `CEILING ${c}: the held part untouched at ${ms} ms`);
      assert.ok(L.limitEventGrBackMs(c, 30) < 100, `CEILING ${c}: back at 0 dB ${L.limitEventGrBackMs(c, 30)} ms in`);
    }
    // The held part too: the loud start and the held part both come out at CEILING (within 0.3 dB).
    for (let c = -45; c <= -32; c++) {
      assert.ok(Math.abs(outDb(c, 30, 20) - c) < 0.3, `CEILING ${c}: the loud start at ${outDb(c, 30, 20).toFixed(2)} dBFS`);
      for (const ms of [100, 200, 450]) assert.ok(Math.abs(outDb(c, 30, ms) - c) < 0.3, `CEILING ${c}: the held part at ${outDb(c, 30, ms).toFixed(2)} dBFS, ${ms} ms`);
    }
    // Step 2's numbers at −45: the loud start 25 dB down, the held part 13 dB down, both out at −45 dBFS.
    assert.equal(r1(grAt(-45, 30, 200)), 13);
    assert.ok(Math.abs(outDb(-45, 30, 20) + 45) < 0.3 && Math.abs(outDb(-45, 30, 200) + 45) < 0.3);
    // Step 1's numbers at −25: the loud start out at −25 dBFS, the held part untouched from 50 ms.
    for (let ms = 50; ms < 800; ms++) assert.ok(grAt(-25, 30, ms) < 0.5, `${ms} ms`);
  });
  it('RLS at CEILING −25 (the RLS card): GR back under 0.5 dB 49 / 108 / 357 ms after the event starts', () => {
    const back = [30, 120, 500].map((r) => L.limitEventGrBackMs(-25, r));
    [49, 108, 357].forEach((want, i) => assert.ok(Math.abs(back[i] - want) <= 2, `RLS ${[30, 120, 500][i]}: ${back[i]} ms`));
  });
  it('RLS at CEILING −30 (step 4): 76 / 217 / 714 ms; at 500 ms the held part is 9.0 dB down at 100 ms, 6.2 at 300, 3.8 at 495; at 30 ms untouched from 76 ms', () => {
    const back = [30, 120, 500].map((r) => L.limitEventGrBackMs(-30, r));
    [76, 217, 714].forEach((want, i) => assert.ok(Math.abs(back[i] - want) <= 2, `RLS ${[30, 120, 500][i]}: ${back[i]} ms`));
    for (const [ms, want] of [[100, 9.0], [300, 6.2], [495, 3.8]] as const) assert.ok(Math.abs(grAt(-30, 500, ms) - want) <= 0.1, `${ms} ms: ${grAt(-30, 500, ms).toFixed(2)} dB`);
    for (let ms = 76; ms < 800; ms++) assert.ok(grAt(-30, 30, ms) < 0.5, `RLS 30, ${ms} ms`);
    // "shown smaller than on IN": at 300 ms the held part sits a clear step lower in the wave box.
    assert.ok(L.limitLevelFrac(10 ** (-32 / 20)) - L.limitLevelFrac(10 ** (outDb(-30, 500, 300) / 20)) > 0.1);
    assert.equal(peak(-30, 500), 10);
  });
  it('the CLICK at CEILING −45 (steps 5 and 6): GR PEAK 24.4 at 60 / 120 / 240 BPM; RLS 30 back to 0.0 between clicks; RLS 500 never (7.1 / 15.8 / 20.1)', () => {
    const P = (bpm: number) => 60000 / bpm;
    for (const bpm of TEMPOS) for (const rls of [30, 120, 500]) assert.ok(Math.abs(L.limitClickGrPeakDb(-45, rls, P(bpm)) - 24.4) < 0.05, `${bpm} BPM, RLS ${rls}`);
    for (const bpm of TEMPOS) assert.equal(r1(L.limitClickGrLowDb(-45, 30, P(bpm))), 0, `${bpm} BPM, RLS 30`);
    [7.1, 15.8, 20.1].forEach((want, i) => assert.ok(Math.abs(L.limitClickGrLowDb(-45, 500, P(TEMPOS[i])) - want) <= 0.1, `${TEMPOS[i]} BPM, RLS 500: ${L.limitClickGrLowDb(-45, 500, P(TEMPOS[i])).toFixed(2)}`));
    // At every tempo the lane reaches (whole BPM): RLS 30 back to 0.0, RLS 500 never under 7 dB.
    const { min, max } = CT.clickTempoRange(120);
    for (let bpm = min; bpm <= max; bpm++) {
      assert.ok(L.limitClickGrLowDb(-45, 30, P(bpm)) < 0.05, `${bpm} BPM, RLS 30`);
      assert.ok(L.limitClickGrLowDb(-45, 500, P(bpm)) > 7, `${bpm} BPM, RLS 500`);
    }
    // Why step 5 needs −45: at −35, 60 BPM, RLS 500 the GR does get back to 0.0.
    assert.equal(r1(L.limitClickGrLowDb(-35, 500, P(60))), 0);
  });
  it('NO LOOKAHEAD (step 6): each click comes out at −40.0 dBFS at RLS 30, 5 dB over a −45 dB CEILING; at RLS 500 and 120 BPM at −43.0', () => {
    const outPk = (c: number, rls: number, bpm: number) => dbOf(L.limitClickOutPeak(L.limitClickGrProfile(c, rls, 60000 / bpm)));
    for (const bpm of TEMPOS) assert.ok(Math.abs(outPk(-45, 30, bpm) + 40) <= 0.1, `${bpm} BPM: ${outPk(-45, 30, bpm).toFixed(2)} dBFS`);
    assert.ok(Math.abs(outPk(-45, 500, 120) + 43) <= 0.1, `${outPk(-45, 500, 120).toFixed(2)} dBFS`);
    // Over the line at every RLS and every tempo the lane reaches: "a little over", never down to CEILING.
    const { min, max } = CT.clickTempoRange(120);
    for (let bpm = min; bpm <= max; bpm += 5) for (const rls of [30, 120, 500]) assert.ok(outPk(-45, rls, bpm) > -45 + 1, `${bpm} BPM, RLS ${rls}`);
  });
  it('the CLICK model against the engine, sample by sample: GR PEAK, the lowest GR and the click on OUT within 0.2 dB', () => {
    for (const bpm of TEMPOS) {
      for (const rls of [30, 500]) {
        for (const c of [-45, -35]) {
          const e = engineClick(c, rls, bpm);
          const P = 60000 / bpm;
          assert.ok(Math.abs(e.peak - L.limitClickGrPeakDb(c, rls, P)) < 0.2, `${bpm}/${rls}/${c}: peak engine ${e.peak.toFixed(2)}`);
          assert.ok(Math.abs(e.low - L.limitClickGrLowDb(c, rls, P)) < 0.2, `${bpm}/${rls}/${c}: low engine ${e.low.toFixed(2)}`);
          assert.ok(Math.abs(e.outDb - dbOf(L.limitClickOutPeak(L.limitClickGrProfile(c, rls, P)))) < 0.2, `${bpm}/${rls}/${c}: out engine ${e.outDb.toFixed(2)}`);
        }
      }
    }
  });
  it('SINE 440 Hz: GR = −20 − CEILING and never moves, so RLS shows nothing on it; no step uses it', () => {
    for (let c = -45; c <= -15; c++) assert.equal(L.limitSteadyGrDb(c), Math.max(0, -20 - c));
    assert.equal(L.LIMIT_EVENT_PEAK_DB, -20, 'the SINE’s −20 dBFS (SOURCE_PEAK_DB)');
  });
  it('PINK NOISE: GR PEAK = −20 − CEILING (25.0 at −45, 5.0 at −25, 0.0 at −20); the same noise as the Gate lab draws', () => {
    for (const rls of [30, 500]) assert.deepEqual([-45, -25, -20].map((c) => r1(L.limitNoiseGrPeakDb(c, rls))), [25, 5, 0], `RLS ${rls}`);
    for (const c of [-40, -33, -22, -18]) assert.ok(Math.abs(L.limitNoiseGrPeakDb(c, 120) - Math.max(0, -20 - c)) < 0.05, `CEILING ${c}`);
    // The same shape; the Gate's sits 9 dB lower, where the engine's gate senses the phone's pink noise (Gate four
    // checks, 2026-12-05).
    for (let t = 0; t < 200_000; t += 37.3) assert.ok(Math.abs(L.limitNoiseLevelDb(t) - (G.gateNoiseLevelDb(t) + (-20 - G.GATE_NOISE_TOP_DB))) < 1e-9, `${t} ms`);
  });
});

describe('11. the display: one model draws the GR graph, the GR meter, GR PEAK and OUT', () => {
  it('the limiter draws in its own flow (LimitFlow), after every other lab’s drawing', () => {
    assert.match(ANIM, /if \(model\.mode === 'limiter'\) \{\s*return \(\s*<LimitFlow/);
    assert.ok(ANIM.indexOf('function LimitFlow(') > ANIM.indexOf('function GateFlow(') && ANIM.indexOf('function LimitFlow(') < ANIM.indexOf('export function FxAnimHero('));
    assert.match(LIM, /mode: 'limiter',/);
  });
  it('one model on every source: the SOUND EVENT, the CLICK, the steady tone and the noise, for OUT and the GR graph alike', () => {
    assert.match(FLOW, /const evProf = useDerivedValue\(\(\) => \(event \? limitEventGrProfile\(ceilG\.value, rlsG\.value, tapeMs\) : \[0\]\)/);
    assert.match(FLOW, /const clickProf = useDerivedValue\(\(\) => \(click \? limitClickGrProfile\(ceilG\.value, rlsG\.value, periodMs\) : \[0, 0\]\)/);
    assert.match(FLOW, /return limitNoiseGrRun\(ceilG\.value, rlsG\.value, /);
    // OUT
    assert.match(FLOW, /limitEventTape\(p, inX0, inX1, 0, limitTripFront\(u, pathPx, sPx\), sPx, A, mid, null\);/);
    assert.match(FLOW, /limitEventTape\(p, outX0, outX1, inLen, limitTripFront\(u, pathPx, sPx\), sPx, A, mid, evProf\.value\);/);
    assert.match(FLOW, /limitClickTape\(p, outX0, outX1, inLen, now, msPerPx, limitClickOutPeak\(clickProf\.value\), periodMs, A, mid\);/);
    assert.match(FLOW, /limitSteadyTape\(p, outX0, outX1, LIMIT_PEAK_LIN \* Math\.pow\(10, -limitSteadyGrDb\(ceilG\.value\) \/ 20\), A, mid\);/);
    assert.match(FLOW, /limitNoiseTape\(p, outX0, outX1, inLen, now, msPerPx, A, mid, noiseRun\.value\);/);
    // The GR graph
    const gr = FLOW.slice(FLOW.indexOf('const grPath'), FLOW.indexOf('const grAtLimit'));
    for (const re of [/const prof = evProf\.value;/, /const prof = clickProf\.value;/, /const d = limitSteadyGrDb\(ceilG\.value\);/, /const run = noiseRun\.value;/]) assert.match(gr, re);
    // The GR meter beside it: the GR at LIMIT, from the same profiles, written from the drawing.
    const live = FLOW.slice(FLOW.indexOf('const grAtLimit'), FLOW.indexOf('const grGrid'));
    for (const re of [/limitGrAt\(evProf\.value,/, /const prof = clickProf\.value;/, /if \(steady\) return limitSteadyGrDb\(ceilG\.value\);/, /const run = noiseRun\.value;/]) assert.match(live, re);
    assert.match(live, /if \(grLive\) grLive\.value = v;/);
    assert.match(SCREEN, /liveDb=\{!running && grModel != null \? grLive : undefined\}/);
  });
  it('GR PEAK on the drawing is the same number as the stopped GR readout and the GR meter’s MODEL (the same functions feed limiterConfig.grModel)', () => {
    assert.match(FLOW, /event\s*\? limitEventGrPeakDb\(ceilingDb, releaseMs\)\s*: click\s*\? limitClickGrPeakDb\(ceilingDb, releaseMs, periodMs\)\s*: steady\s*\? limitSteadyGrDb\(ceilingDb\)\s*: limitNoiseGrPeakDb\(ceilingDb, releaseMs\),/);
    assert.match(FLOW, /const grReadout = `GR PEAK \$\{grPeakDb\.toFixed\(1\)\} dB`;/);
    // The config's MODEL: the same four functions, source for source.
    assert.match(LIM, /\? limitEventGrPeakDb\(v\[P\.ceilingDb\], v\[P\.releaseMs\]\)/);
    assert.match(LIM, /\? limitClickGrPeakDb\(v\[P\.ceilingDb\], v\[P\.releaseMs\], clickPeriodMs\(src\.gen\.clickBpm\)\)/);
    assert.match(LIM, /\? limitSteadyGrDb\(v\[P\.ceilingDb\]\)/, 'the steady tone’s MODEL is the drawing’s own limitSteadyGrDb, not a second sum');
    assert.match(LIM, /: limitNoiseGrPeakDb\(v\[P\.ceilingDb\], v\[P\.releaseMs\]\),/);
  });
  it('ONE dashed CEILING line across IN and OUT, at one level; no dotted "before" outline', () => {
    assert.match(FLOW, /const yOff = A \* limitLevelFrac\(Math\.pow\(10, ceilG\.value \/ 20\)\);\s*p\.moveTo\(inX0, mid - yOff\);\s*p\.lineTo\(outX1, mid - yOff\);\s*p\.moveTo\(inX0, mid \+ yOff\);\s*p\.lineTo\(outX1, mid \+ yOff\);/);
    assert.equal((FLOW.match(/<DashPathEffect/g) ?? []).length, 1, 'one dashed line: the CEILING');
    assert.match(FLOW, /<Path path=\{guidePath\} color=\{THR_LINE\} style="stroke" strokeWidth=\{1\}>\s*<DashPathEffect intervals=\{\[4, 3\]\} \/>/);
    assert.doesNotMatch(FLOW, /dotted|ghost|beforePath|preLimit/i);
  });
  it('the wave box is drawn in dB: every CEILING the slider reaches stands clear of the center line and the edge; the loud start, −25 and the held part are three heights', () => {
    assert.deepEqual([L.LIMIT_SCALE_FLOOR_DB, L.LIMIT_SCALE_TOP_DB], [-56, -12]);
    const frac = (db: number) => L.limitLevelFrac(10 ** (db / 20));
    for (let c = -45; c <= -15; c++) assert.ok(frac(c) > 0.2 && frac(c) < 0.95, `CEILING ${c}: ${frac(c).toFixed(2)}`);
    assert.ok(frac(-20) - frac(-25) > 0.1 && frac(-25) - frac(-32) > 0.1);
  });
  it('rule 39: every line, scale and graph is named on the drawing, every label at least 9 pt', () => {
    for (const l of ['GR (GAIN REDUCTION)', 'MODEL, NOT MEASURED', '0 dB = UNTOUCHED', 'HEIGHT = LEVEL IN dB']) assert.ok(FLOW.includes(l), l);
    assert.match(FLOW, /const ceilText = `CEILING −\$\{Math\.abs\(Math\.round\(ceilingDb\)\)\} dB`;/);
    assert.match(FLOW, /'0\.8 s SOUND EVENT'/);
    for (const m of FLOW.matchAll(/fontSize: ([0-9.]+) \* ts/g)) assert.ok(Number(m[1]) >= 9, `a ${m[1]} pt label`);
  });
  it('the GR meter beside it: the limiter’s scale (0 to 30 dB), level colors, as tall as the display, lit with the GR graph’s card', () => {
    assert.match(SCREEN, /maxDb=\{pollGr === 'gate' \? 70 : 30\}/);
    assert.equal(L.LIMIT_GR_MAX_DB, 30);
    assert.match(SCREEN, /\{\.\.\.\(pollGr === 'limiter'\s*\? \{\s*segColor: \(d: number\) => levelColor\(limitGrLevelFrac\(d\)\),\s*height: Math\.max\(60, Math\.min\(gh - 26, \(gh >= FX_COMP_FLOW_TALL_H - 1 \? Math\.max\(FX_COMP_FLOW_TALL_H, Math\.floor\(gh\)\) : FX_COMP_FLOW_H\) - 20\)\),/);
    assert.match(SCREEN, /useGuideRegion\(pollGr === 'limiter' \? 'limit\.ladder' : null, ladderRef\);/);
    assert.deepEqual(tour('gr').anchor, ['limit.gr', 'limit.ladder']);
    // 0 dB of GR is the loud start's own color; deeper cools toward blue (rule 53).
    assert.ok(L.limitGrLevelFrac(0) > L.limitGrLevelFrac(10) && L.limitGrLevelFrac(10) > L.limitGrLevelFrac(25));
  });
});

describe('12. every action a step asks for shows a change (owner 2026-12-04: "always witness something changing")', () => {
  const ev = (c: number, rls: number) => ({
    peak: r1(L.limitEventGrPeakDb(c, rls)),
    held200: r1(L.limitEventGrAtMs(c, rls, 200)),
    held300: r1(L.limitEventGrAtMs(c, rls, 300)),
  });
  const ck = (c: number, rls: number, bpm = 120) => ({
    peak: r1(L.limitClickGrPeakDb(c, rls, 60000 / bpm)),
    low: r1(L.limitClickGrLowDb(c, rls, 60000 / bpm)),
    outDb: r1(dbOf(L.limitClickOutPeak(L.limitClickGrProfile(c, rls, 60000 / bpm)))),
  });
  it('steps 2 to 4 (SOUND EVENT): each value the DO names reads or draws differently from the one before it', () => {
    // 2 · CEILING −25 → −45: GR PEAK 5.0 → 25.0; the held part 0 → 13 dB down
    assert.deepEqual([ev(-25, 30).peak, ev(-45, 30).peak], [5, 25]);
    assert.deepEqual([ev(-25, 30).held200, ev(-45, 30).held200], [0, 13]);
    // 3 · −45 → −15: GR PEAK 25.0 → 0.0, the GR graph flat
    assert.deepEqual([ev(-45, 30).peak, ev(-15, 30).peak], [25, 0]);
    // 4 · CEILING −15 → −30: GR PEAK 0.0 → 10.0; RLS 30 → 500: the held part at 300 ms 0 → 6.2 dB down; back to 30: 0
    assert.deepEqual([ev(-15, 30).peak, ev(-30, 30).peak], [0, 10]);
    assert.deepEqual([ev(-30, 30).held300, ev(-30, 500).held300, ev(-30, 30).held300], [0, 6.2, 0]);
  });
  it('step 5, from where step 4 leaves the lab (CEILING −30, RLS 30): three actions, three changes', () => {
    // CEILING −30 → −45 (still on the SOUND EVENT): GR PEAK 10.0 → 25.0
    assert.deepEqual([ev(-30, 30).peak, ev(-45, 30).peak], [10, 25]);
    // CLICK 120: the display changes from the event to single clicks (GR PEAK 25.0 → 24.4; back to 0 dB between clicks)
    assert.deepEqual([ck(-45, 30).peak, ck(-45, 30).low], [24.4, 0]);
    // RLS 30 → 500: the lowest GR between clicks 0.0 → 15.8
    assert.deepEqual([ck(-45, 30).low, ck(-45, 500).low], [0, 15.8]);
    // The words ask for them in that order, and for nothing that is already set.
    assert.equal(step('limiter.clicks').do, 'Drag the CEILING slider all the way down, to −45 dB. Tap SOURCE and pick CLICK 120. Tap RLS and watch the GR graph at 30 ms. Then pick 500 ms.');
    assert.doesNotMatch(step('limiter.clicks').do, /pick 30 ms/);
  });
  it('step 6, from where step 5 leaves the lab (CLICK, −45, RLS 500): RLS 30 makes each click come out taller, −43.0 → −40.0 dBFS, both over −45', () => {
    assert.deepEqual([ck(-45, 500).outDb, ck(-45, 30).outDb], [-43, -40]);
    for (const o of [ck(-45, 500).outDb, ck(-45, 30).outDb]) assert.ok(o > -45);
    assert.equal(step('limiter.lookahead').do, 'Tap RLS and pick 30 ms. Then compare each click on OUT with the dashed CEILING line.');
  });
});
