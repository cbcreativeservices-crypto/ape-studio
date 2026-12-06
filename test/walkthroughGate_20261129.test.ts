/**
 * Guided walkthrough: the GATE lab's EXPLORE walk
 * (src/screens/lab/walks/gateWalk.ts), rebuilt 2026-12-04 to the standard the
 * owner signed off for the Compression lab that day (builder guide START HERE
 * rows 2 to 9), and pinned to docs/walkthrough/CALLOUT_RULEBOOK.md.
 *
 * What is special to this lab:
 *   • the display is the lab's own (fxAnim GateFlow): each SOUND EVENT (a note,
 *     then a quiet part) travels IN → GATE → OUT, over a GR graph that rests
 *     DOWN (gate closed) and goes UP to 0 dB when a note opens the gate;
 *   • ONE model (gateEventGr.ts) draws the GR graph, the GR meter, GR PEAK and
 *     the sound on OUT, and gives the stopped GR readout its MODEL value;
 *   • every NOTICE reads the drawing and GR PEAK, so steps 2 to 6 complete
 *     with the sound off; only step 1, whose DO says to press play, needs ▶;
 *   • section 10 re-runs the truth sheet: every number the words quote.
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

const { GATE_WALK } = await import('../src/screens/lab/walks/gateWalk.ts');
const { fxWalkFor } = await import('../src/screens/lab/fxWalks.ts');
const { LAB_LESSONS } = await import('../src/features/lab/guidedLessons/content.ts');
const G = await import('../src/screens/lab/gateEventGr.ts');
const E = await import('../src/features/lab/walkthrough/evaluate.ts');
const F = await import('../src/features/lab/walkthrough/flow.ts');
const T = await import('../src/features/lab/walkthrough/types.ts');
const RQ = await import('../src/features/lab/walkthrough/requires.ts');
const TT = await import('../src/features/lab/walkthrough/tapTargets.ts');
const TO = await import('../src/features/lab/walkthrough/touch.ts');
const SG = await import('../src/features/lab/walkthrough/segue.ts');
const ST = await import('../src/features/lab/screenGuide/types.ts');

const walk = GATE_WALK!;
type Walk = NonNullable<typeof GATE_WALK>;
type Step = Walk['steps'][number];
type Rule = NonNullable<Step['done']>;
type State = Record<string, number | string | boolean>;
type View = Parameters<typeof RQ.viewRestore>[0];
const lower = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
const asList = <X,>(a: X | X[] | undefined): X[] => (a == null ? [] : Array.isArray(a) ? a : [a]);
const step = (id: string) => walk.steps.find((s) => s.id === id)!;
const tour = (id: string) => walk.tour.find((c) => c.id === id)!;

const CONFIGS = code('src/screens/lab/fxLabConfigs.tsx');
const GATE = CONFIGS.slice(CONFIGS.indexOf('const gateConfig: FxLabConfig = {'), CONFIGS.indexOf('export const GateLabScreen'));
const SCREEN = code('src/screens/lab/FxLabScreen.tsx');
const ANIM = code('src/screens/lab/fxAnim.tsx');
const FLOW = ANIM.slice(ANIM.indexOf('function GateFlow('), ANIM.indexOf('export function FxAnimHero('));
/** The spots the gate drawing registers by name (fxAnim GateFlow), and its GR meter (FxLabScreen FxStage). */
const GATE_SPOTS = [
  ...[...FLOW.matchAll(/useGuideRegion\('(gate\.[a-z]+)', [a-z]+Ref\)/g)].map((m) => m[1]),
  ...[...SCREEN.matchAll(/useGuideRegion\(pollGr === 'gate' \? '(gate\.[a-z]+)' : null/g)].map((m) => m[1]),
];

/** The page's controls by walk name (FxLabScreen fxWalkName: short ?? label). */
const PARAMS = [...GATE.matchAll(/label: '([^']+)'(?:, short: '([^']+)')?, paramId: P\.(\w+)/g)].map((m) => ({ name: lower(m[2] ?? m[1]), id: m[3] }));
const BEZEL = [...[...GATE.matchAll(/\{ k: '([A-Z]+)', paramId: P\.\w+/g)].map((m) => lower(m[1])), 'gr'];
/** What each control can reach, read from the source and pinned here. */
const REACH: Record<string, { min: number; max: number } | number[]> = {
  thresh: { min: -50, max: -20 },
  range: [-20, -40, -70],
  hold: [0, 100, 300],
  rls: [20, 100, 500],
};
/** The values the page opens with (tempo: the CLICK's own 90 BPM). */
const START: State = { thresh: -35, range: -40, hold: 0, rls: 100, source: 'burst', playing: false, tempo: 90 };
/** Every whole dB the THRESH slider can land on (snap: Math.round). */
const THRESH_GRID = [...Array(31).keys()].map((i) => -50 + i);
const STEP_IDS = ['gate.play', 'gate.threshold', 'gate.range', 'gate.hold', 'gate.release', 'gate.chatter'];
const TOUR_IDS = ['display', 'event', 'open', 'gr', 'rest', 'peak', 'readouts', 'thresh', 'range', 'hold', 'rls', 'src', 'play'];
/** A gate's OPEN is a state, not a tap: these never call for a tap target. */
const gateWords = (t: string) => t.replace(/\bopens? the gate\b|\bthe gate (is )?opens?\b/gi, '');

describe('0. the page, read from the source', () => {
  it('the Gate controls by name, their chips, opening values, readouts and sources', () => {
    assert.deepEqual(PARAMS.map((p) => p.name), ['thresh', 'range', 'hold', 'rls']);
    assert.deepEqual(BEZEL, ['thresh', 'range', 'gr']);
    assert.match(GATE, /choices: \[-50, -35, -20\]\.map/);
    assert.match(GATE, /initial: -35,\s*fader: \{ min: -50, max: -20, snap: Math\.round,/);
    assert.match(GATE, /\{ label: '−20 dB GENTLE', value: -20,[^}]*\},\s*\{ label: '−40 dB', value: -40,[^}]*\},\s*\{ label: '−70 dB SILENCE', value: -70,/);
    assert.match(GATE, /initial: -40,/);
    // HOLD 0 / 100 / 300 ms, opening at 0 (2026-12-04: every value must look different, rule 45).
    assert.match(GATE, /choices: \[0, 100, 300\]\.map\(\(ms\) => \(\{ label: `\$\{ms\} ms`, value: ms \}\)\),\s*initial: 0,/);
    assert.match(GATE, /\{ label: '20 ms FAST', value: 20 \},\s*\{ label: '100 ms', value: 100 \},\s*\{ label: '500 ms', value: 500 \},\s*\],\s*initial: 100,/);
    // The SOUND EVENT first: the source that shows every control.
    assert.match(GATE, /sources: \[SRC_GATE_EVENT, \{ \.\.\.srcClick\(90\), blurb: GATE_CLICK_BLURB \}, \{ \.\.\.SRC_PINK, blurb: GATE_PINK_BLURB \}\]/);
    // the CLICK and the PINK NOISE are described in the gate's own words, not the shared lines' (echoes, tails, "a tone change")
    assert.match(CONFIGS, /const GATE_CLICK_BLURB = 'A 5 ms click with silence after it, so nothing quiet follows for the gate to turn down\.';/);
    assert.match(CONFIGS, /const GATE_PINK_BLURB = 'A hiss near −30 dB whose level keeps moving, so the gate can open and close over and over\.';/);
    assert.match(CONFIGS, /const SRC_GATE_EVENT = \{\s*label: 'SOUND EVENT 1 kHz',[\s\S]*?paceMs: 3000,[\s\S]*?walkKey: 'burst',/);
    assert.match(CONFIGS, /const srcClick = \(bpm: number\) => \(\{ label: `CLICK \$\{bpm\}`/);
    assert.match(CONFIGS, /const SRC_PINK = \{ label: 'PINK NOISE'/);
    assert.match(GATE, /pollGr: 'gate',/);
  });
  it('no key is locked "with sound" any more: RANGE, HOLD and RLS open their rows with the sound off', () => {
    assert.doesNotMatch(GATE, /ignoredBy|GATE_QUIET_WHY|with sound|clickTempoMax/);
  });
  it('stopped, the GR readout and the GR meter show the MODEL: the display’s own GR PEAK, on every source', () => {
    assert.match(SCREEN, /\.\.\.\(!running && config\.pollGr === 'gate' && grModelDb != null \? \{ v: `\$\{grModelDb\.toFixed\(1\)\} dB`, sub: 'MODEL' \} : \{\}\),/);
    // The display asks for the same glass as the compressor's (the tall layout fits).
    assert.match(SCREEN, /\.\.\.\(config\.pollGr === 'gate' \? \{ size: 'M' as const \} : \{\}\),/);
    assert.match(SCREEN, /grModel=\{config\.pollGr === 'comp' \|\| config\.pollGr === 'gate' \|\| config\.pollGr === 'limiter' \? grModelDb : undefined\}/);
    assert.match(GATE, /grModel: \(v, src\) =>\s*src\.walkKey === 'burst'\s*\? gateEventGrPeakDb\(v\[P\.thresholdDb\], v\[P\.rangeDb\], v\[P\.holdMs\], v\[P\.releaseMs\]\)/);
    assert.match(GATE, /gateClickGrPeakDb\(v\[P\.thresholdDb\], v\[P\.rangeDb\], v\[P\.holdMs\], v\[P\.releaseMs\], clickPeriodMs\(src\.gen\.clickBpm\)\)/);
    assert.match(GATE, /gateNoiseStats\(v\[P\.thresholdDb\], v\[P\.rangeDb\], v\[P\.holdMs\], v\[P\.releaseMs\]\)\.deepestDb/);
  });
  it('the walk is registered for the Gate lab', () => {
    assert.equal(fxWalkFor('gate'), walk);
    assert.equal(walk.id, 'gate.explore');
    assert.equal(walk.title, 'GATE LAB');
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
  for (const g of GATE_SPOTS) s.add(g);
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
  it('the Try steps are content.ts’s Gate steps, word for word, each with a unique id', () => {
    const src = LAB_LESSONS.gate.steps ?? [];
    assert.equal(walk.steps.length, 6);
    walk.steps.forEach((s: Step, i: number) => {
      assert.equal(s.do, src[i].walkDo ?? src[i].do);
      assert.equal(s.notice, src[i].notice);
      assert.equal(s.why, src[i].why);
    });
    assert.deepEqual(walk.steps.map((s: Step) => s.id), STEP_IDS);
  });
  it('every control the opening cards promise has a step: THRESH, RANGE, HOLD, RLS, and the SOURCE for chatter', () => {
    const asked = (id: string) => E.ruleParams(step(id).done as Rule);
    assert.ok(asked('gate.threshold').includes('thresh'));
    assert.ok(asked('gate.range').includes('range'));
    assert.ok(asked('gate.hold').includes('hold'));
    assert.ok(asked('gate.release').includes('rls'));
    // Step 6 asks for PINK NOISE first (its `requires`), then THRESH, RLS and HOLD (four checks 2026-12-05).
    assert.ok(asked('gate.chatter').includes('hold') && step('gate.chatter').requires!.some((q: { rule: Rule }) => JSON.stringify(q.rule) === JSON.stringify({ state: 'source', eq: 'pink' })));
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
          if (r.state === 'source') assert.ok(['burst', 'pink'].includes(String(r.eq)), `${s.id}: source ${r.eq}`);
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
  it('THRESH moves in whole dB: each target accepts exactly the values the words and the truth sheet allow', () => {
    const accepts = (r: Rule) => THRESH_GRID.filter((v) => E.leafHolds(r, { thresh: v }));
    const leaves = (id: string) => E.ruleLeaves(step(id).done as Rule).filter((r: Rule) => 'param' in r && r.param === 'thresh') as Rule[];
    assert.deepEqual(accepts(leaves('gate.play')[0]), [-35]);
    // Step 2: TOO HIGH is any THRESH only the loud start goes over (−28 … −22; the DO says −25), then the slider's low end.
    assert.deepEqual(leaves('gate.threshold').map(accepts), [[-28, -27, -26, -25, -24, -23, -22], [-50]]);
    for (const id of ['gate.range', 'gate.hold', 'gate.release']) assert.deepEqual(accepts(leaves(id)[0]), [-35], id);
    // Step 6: chatter shows where the drawing's noise keeps crossing THRESH (−32 … −29 dBFS, where the engine
    // senses the phone's pink noise: four checks 2026-12-05).
    assert.deepEqual(accepts(leaves('gate.chatter')[0]), [-31, -30]);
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
  it('rule 58: "sound event", never "burst"; plain words, never slang for what the gate does; no arrows; whole sentences', () => {
    for (const t of allTexts()) {
      assert.doesNotMatch(t.text, /\bburst\b/i, t.id);
      assert.doesNotMatch(t.text, /\b(hit|hits|tail|duck|ducks|clamp|slam|squash|chop|chops|kill|kills)\b/i, `${t.id}: ${t.text}`);
      assert.doesNotMatch(t.text, /[▸▶→←↑↓]/, t.id);
      if (t.text) assert.match(t.text.trim(), /[.!?]$/, `${t.id}: not a whole sentence: ${t.text}`);
    }
  });
  it('rule 56: no location words for a part the card lights ("on the right", "at the top of the graph", "below")', () => {
    for (const c of walk.tour) assert.doesNotMatch(c.line.replace(/the play button at the top/g, ''), /\b(on the (left|right)|at the (top|bottom)|above|below|underneath)\b/i, c.id);
  });
  it('the walk’s own lines never point at a LAB NOTES part (it sits under the card)', () => {
    for (const t of allTexts()) assert.doesNotMatch(t.text, /LAB NOTES|DESIGNED RESPONSE|GATE ATTENUATION|caption/i, t.id);
  });
  it('RATCHET (rule 41): the walk lights the drawing’s own named spots, never glass fractions', () => {
    assert.equal(walk.glass, undefined, 'no glass boxes: they drift on other screen sizes');
    assert.deepEqual(GATE_SPOTS, ['gate.wave', 'gate.in', 'gate.out', 'gate.gr', 'gate.ladder']);
    const all = [...walk.tour.flatMap((c) => [...asList(c.anchor), ...(c.hide ?? [])]), ...walk.steps.flatMap((s) => [...asList(s.anchor), ...asList(s.noticeAnchor)])];
    for (const a of all) assert.doesNotMatch(a, /^glass:/, a);
    for (const a of all.filter((x) => /^gate\./.test(x))) assert.ok(GATE_SPOTS.includes(a), `${a} is not registered`);
    assert.match(SCREEN, /<View ref=\{ladderRef\} collapsable=\{false\}[^>]*>\s*<GrLadder/, 'gate.ladder: the GR meter');
  });
});

describe('3. tour: one card per thing on screen, in screen order', () => {
  const controlOf = (a: string) => (a === 'play' ? 'play' : a.replace(/^(key|lane|chip):/, ''));
  const LABEL: Record<string, RegExp> = { thresh: /THRESH/, range: /RANGE/, hold: /HOLD/, rls: /RLS/, gr: /GR/, src: /SOURCE/, play: /play button/, display: /display/i };
  const word = (a: string) => LABEL[a === 'display' ? 'display' : controlOf(a.replace(/^bezel:/, ''))] ?? /$^/;
  it('every dock key, every readout and the display is introduced, each by a card that names it', () => {
    const need = ['display', 'play', 'lane:thresh', 'key:thresh', 'key:range', 'key:hold', 'key:rls', 'key:src', ...BEZEL.map((b) => `bezel:${b}`)];
    assert.deepEqual([...walk.introduces].sort(), [...need].sort());
    for (const a of walk.introduces) {
      const ok = walk.tour.some((c) => (c.introduces ?? []).includes(a) && word(a).test(c.line));
      assert.ok(ok, `${a}: no card names it`);
    }
  });
  it('screen order: the display and its parts, the GR graph, the readouts, then one card per dock control in dock order, then play', () => {
    assert.deepEqual(walk.tour.map((c) => c.id), TOUR_IDS);
    const cards = walk.tour.filter((c) => (c.introduces ?? []).some((a) => /^(key:|lane:|play$)/.test(a)));
    assert.deepEqual(cards.map((c) => controlOf((c.introduces ?? [])[0])), ['thresh', 'range', 'hold', 'rls', 'src', 'play']);
    for (const c of walk.tour) assert.ok(!asList(c.anchor).includes('dock'), c.id);
  });
  it('RATCHET: THRESH’s key and slider are ONE card that pulses the slider; no two cards in a row ask for the same action', () => {
    const th = walk.tour.filter((c) => (c.introduces ?? []).some((a) => controlOf(a) === 'thresh'));
    assert.equal(th.length, 1);
    assert.deepEqual([...(th[0].introduces ?? [])].sort(), ['key:thresh', 'lane:thresh']);
    assert.deepEqual(th[0].tapTargets, ['lane:thresh']);
    assert.doesNotMatch(th[0].line, /Tap THRESH/, 'THRESH is already on the slider');
    const action = (c: (typeof walk.tour)[number]) => [...new Set((c.tapTargets ?? []).map(controlOf))].sort().join('|');
    for (let i = 1; i < walk.tour.length; i++) {
      const a = action(walk.tour[i - 1]);
      if (a) assert.notEqual(action(walk.tour[i]), a, `${walk.tour[i - 1].id} → ${walk.tour[i].id}`);
    }
  });
  it('the connection: each control card lights its readout (where it has one) and the part of the display it changes', () => {
    const lit = (id: string) => asList(tour(id).anchor) as string[];
    assert.ok(lit('thresh').includes('bezel:thresh') && lit('thresh').includes('gate.wave') && lit('thresh').includes('gate.gr'));
    assert.ok(lit('range').includes('bezel:range'));
    for (const id of ['range', 'hold', 'rls']) assert.ok(lit(id).includes('gate.gr') && lit(id).includes('gate.out'), `${id} → the GR graph and OUT`);
    assert.ok(lit('src').includes('gate.in'), 'SOURCE → IN');
    assert.ok(lit('play').includes('bezel:gr') && lit('play').includes('gate.ladder'), 'PLAY → the GR readout and the GR meter it names');
    for (const s of walk.steps) assert.ok(asList(s.anchor).some((a) => /^gate\./.test(a)), `${s.id}: no part of the display`);
  });
  it('RATCHET (rule 65): every control or part a line names is lit with it', () => {
    const NAMED: [RegExp, string[]][] = [
      [/\bGR graph\b/, ['gate.gr']],
      [/\bGR meter\b/, ['gate.ladder']],
      [/\bGR PEAK\b/, ['gate.gr']],
      [/\bon OUT\b/, ['gate.out', 'gate.wave']],
      [/\bon IN\b/, ['gate.in', 'gate.wave']],
    ];
    const check = (id: string, text: string, lit: string[]) => {
      for (const [re, any] of NAMED) if (re.test(text)) assert.ok(any.some((a) => lit.includes(a)), `${id}: names ${re} but lights ${lit.join(', ')}`);
    };
    for (const c of walk.tour.filter((x) => x.id !== 'readouts')) check(`tour.${c.id}`, c.line, asList(c.anchor) as string[]);
    for (const s of walk.steps) check(`${s.id}.notice`, s.notice, asList(s.noticeAnchor ?? s.anchor) as string[]);
  });
  it('a NOTICE lights only the drawing (GR PEAK and the GR graph are the MODEL; the GR readout is measured while it plays)', () => {
    for (const s of walk.steps) {
      const n = asList(s.noticeAnchor ?? s.anchor) as string[];
      assert.ok(n.length > 0 && n.every((a) => /^gate\.(out|gr|wave)$/.test(a)), `${s.id}: ${n.join(', ')}`);
      assert.doesNotMatch(s.notice, /\bGR\b(?! PEAK| graph)/, `${s.id}: quotes the measured GR readout`);
    }
  });
  it('touch lights: play and the source light their own key and what they change', () => {
    assert.equal(TO.paramControl(walk, 'source'), 'src');
    assert.equal(TO.paramControl(walk, 'playing'), 'play');
    assert.equal(TO.paramControl(walk, 'tempo'), 'src');
    for (const c of ['lane:thresh', 'key:thresh', 'key:range', 'key:hold', 'key:rls', 'key:src', 'play']) {
      assert.ok(TO.watchSpots(walk, c).some((a: string) => /^(gate\.|bezel:)/.test(a)), `${c}: no watch spot`);
    }
  });
});

describe('3b. one thing at a time (rule 40), each new thing explained the first time it is seen (rule 62)', () => {
  it('the display card lights only the wave box and hides the GR graph, until the GR graph’s own card', () => {
    assert.equal(tour('display').anchor, 'gate.wave');
    assert.equal(tour('event').anchor, 'gate.in');
    assert.equal(tour('open').anchor, 'gate.wave');
    for (const id of ['display', 'event', 'open']) assert.deepEqual(tour(id).hide, ['gate.gr'], id);
    assert.deepEqual(tour('gr').anchor, ['gate.gr', 'gate.ladder']);
    for (const c of walk.tour.slice(3)) assert.equal(c.hide, undefined, `${c.id}: hides nothing`);
  });
  it('rule 55: the reference point before the change: OPEN and CLOSED before the GR graph; 0 dB = open before "deeper"', () => {
    const at = (id: string) => walk.tour.findIndex((c) => c.id === id);
    assert.ok(at('event') < at('open') && at('open') < at('gr') && at('gr') < at('rest') && at('rest') < at('peak'));
    assert.match(tour('gr').line, /At 0 dB \(decibels\) the gate is open: nothing is turned down\. The deeper they go, the more is turned down\./);
    // The gate's graph rests DOWN, the opposite of the compressor's: said in so many words.
    assert.match(tour('rest').line, /^Between sound events the gate is closed, so the GR graph and the GR meter stay down: sound is turned down\./);
    // The readout prints the amount (40.0) while the scale says −40: one card ties the two.
    assert.equal(tour('peak').line, 'GR PEAK shows the most a sound event is turned down. It reads 40.0 dB when the GR graph goes down to −40 dB: the sound is turned down by 40 dB.');
  });
  it('rule 54: the cards say the sound AND the picture ("lower in volume, shown smaller"; "loud, shown tall")', () => {
    assert.match(tour('event').line, /a note, loud and shown tall/);
    assert.match(tour('event').line, /a quiet part, shown smaller/);
    assert.match(tour('open').line, /lower in volume, shown smaller/);
  });
  it('the quiet part is explained the first time it is seen: what it stands for', () => {
    assert.match(tour('event').line, /It stands for the hum or room noise left after a note\./);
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
    thresh: /THRESH/, range: /RANGE/, hold: /HOLD/, rls: /RLS/,
    src: /SOURCE|SOUND EVENT 1 kHz|CLICK 90|PINK NOISE/, play: /play button|\bPlay\b/, guideMe: /GUIDE ME/, info: /ⓘ/,
  };
  it('RATCHET: every text that says tap / pick / open / switch / slide / drag declares tap targets; each is a registered anchor', () => {
    for (const t of texts()) {
      if (TT.TAP_WORDS.test(gateWords(t.text))) assert.ok(t.taps.length > 0, `${t.id}: no tapTargets`);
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
    for (const c of walk.tour.filter((x) => ['thresh', 'range', 'hold', 'rls', 'src', 'play'].includes(x.id))) assert.deepEqual(c.tapTargets, (c.introduces ?? []).slice(0, 1), c.id);
    // The SOURCE comes from the step's requires (NEEDS.event), asked for first; the host adds its taps (2026-12-05).
    assert.deepEqual(step('gate.play').tapTargets, ['lane:thresh', 'key:range', 'chip:range', 'key:hold', 'chip:hold', 'key:rls', 'chip:rls', 'play']);
    assert.deepEqual(step('gate.threshold').tapTargets, ['key:range', 'chip:range', 'key:hold', 'chip:hold', 'key:rls', 'chip:rls', 'lane:thresh']);
    assert.deepEqual(step('gate.range').tapTargets, ['key:hold', 'chip:hold', 'key:rls', 'chip:rls', 'lane:thresh', 'key:range', 'chip:range']);
    assert.deepEqual(step('gate.hold').tapTargets, ['lane:thresh', 'key:range', 'chip:range', 'key:rls', 'chip:rls', 'key:hold', 'chip:hold']);
    assert.deepEqual(step('gate.release').tapTargets, ['lane:thresh', 'key:range', 'chip:range', 'key:hold', 'chip:hold', 'key:rls', 'chip:rls']);
    // The SOURCE comes from the step's requires (NEEDS.pink), asked for first; the host adds its taps (2026-12-05).
    assert.deepEqual(step('gate.chatter').tapTargets, ['lane:thresh', 'key:rls', 'chip:rls', 'key:hold', 'chip:hold']);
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
    assert.deepEqual(now('gate.play', {}), ['play']);
    assert.deepEqual(now('gate.play', { source: 'pink' }), ['key:src']);
    assert.deepEqual(now('gate.play', { source: 'pink' }, 'src'), ['chip:src']);
    assert.deepEqual(now('gate.play', { thresh: -40 }), ['lane:thresh'], 'a moved THRESH pulses first');
    assert.deepEqual(now('gate.play', { hold: 300 }), ['key:hold']);
    // Step 3 after step 2 (THRESH at −50): THRESH, then RANGE and its row.
    assert.deepEqual(now('gate.range', { thresh: -50 }), ['lane:thresh']);
    assert.deepEqual(now('gate.range', {}), ['key:range']);
    assert.deepEqual(now('gate.range', {}, 'range'), ['chip:range']);
    // Step 6, in the order of its words: SOURCE, then THRESH, then RLS, then HOLD, sound stopped or not.
    assert.deepEqual(now('gate.chatter', { rls: 500 }), ['key:src']);
    assert.deepEqual(now('gate.chatter', { rls: 500, source: 'pink' }), ['lane:thresh']);
    assert.deepEqual(now('gate.chatter', { rls: 500, source: 'pink', thresh: -30 }), ['key:rls']);
    assert.deepEqual(now('gate.chatter', { rls: 20, source: 'pink', thresh: -30 }), ['key:hold']);
    assert.deepEqual(now('gate.play', { thresh: -40 }, null, { playing: 'web' }), ['lane:thresh']);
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
    thresh35: JSON.stringify({ param: 'thresh', near: -35, tol: 0.5 }),
    range40: JSON.stringify({ param: 'range', eq: -40 }),
    hold0: JSON.stringify({ param: 'hold', eq: 0 }),
    rls100: JSON.stringify({ param: 'rls', eq: 100 }),
  };
  it('RATCHET (owner 2026-12-04): only step 1, whose DO says to press play, needs it; no step asks for it with a "First, …" line', () => {
    const hasPlaying = (s: Step) => E.ruleLeaves(F.stepRule(s) as Rule).some((r: Rule) => 'state' in r && r.state === 'playing');
    for (const s of walk.steps) assert.equal(hasPlaying(s), s.id === 'gate.play', `${s.id}: play only where the DO asks for it`);
    for (const s of walk.steps) assert.ok(!(s.requires ?? []).some((r) => E.ruleParams(r.rule).includes('playing')), `${s.id}: no play requirement`);
    for (const s of walk.steps) assert.ok(!(s.keep ?? []).some((k) => /play button/.test(k.hint)), `${s.id}: no "First, tap the play button" line`);
  });
  it('steps 1 to 5 read the SOUND EVENT (its note, its quiet part, its GR PEAK); step 6 picks its own source', () => {
    for (const id of STEP_IDS.slice(0, 5)) assert.ok(has(step(id), { state: 'source', eq: 'burst' }), id);
    // Step 6 asks for PINK NOISE first, as steps 1 to 5 ask for the SOUND EVENT: a source in the done rule is never
    // asked for first (requires.ts), and step 6's DO must stay short (four checks 2026-12-05).
    assert.deepEqual(step('gate.chatter').requires!.map((q: { rule: Rule }) => q.rule), [{ state: 'source', eq: 'pink' }]);
    for (const s of walk.steps) assert.ok(!E.ruleLeaves(s.done as Rule).some((r: Rule) => 'state' in r && r.state === 'source'), s.id);
  });
  it('each NOTICE’s numbers hold only at the other controls’ opening values: kept (asked for only while off) and part of the done rule', () => {
    assert.deepEqual(kept(step('gate.play')), [K.thresh35, K.range40, K.hold0, K.rls100]);
    assert.deepEqual(kept(step('gate.threshold')), [K.range40, K.hold0, K.rls100]);
    // Step 3's DO asks for THRESH −35 itself (step 2 leaves it at −50).
    assert.deepEqual(kept(step('gate.range')), [K.hold0, K.rls100]);
    assert.deepEqual(kept(step('gate.hold')), [K.thresh35, K.range40, K.rls100]);
    assert.deepEqual(kept(step('gate.release')), [K.thresh35, K.range40, K.hold0]);
    assert.equal(step('gate.chatter').keep, undefined);
    for (const s of walk.steps) {
      const done = JSON.stringify(s.done);
      for (const k of kept(s)) assert.ok(done.includes(k), `${s.id}: ${k} is kept but not judged`);
    }
  });
  it('each step leaves the controls where the next one starts: RANGE ends on −40, HOLD on 0', () => {
    const lastOf = (id: string, p: string) => (E.ruleLeaves(step(id).done as Rule).filter((r: Rule) => 'param' in r && r.param === p).pop() as { eq?: number }).eq;
    assert.equal(lastOf('gate.range', 'range'), -40);
    assert.equal(lastOf('gate.hold', 'hold'), 0);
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
    const line = 'This card is about the SOUND EVENT. Tap SOURCE and pick SOUND EVENT 1 kHz (kilohertz) to see its note and its quiet part.';
    for (const id of ['display', 'event', 'open', 'rest', 'thresh', 'range', 'hold', 'rls']) {
      assert.equal(RQ.viewRestore({ kind: 'tour', at: 1, card: tour(id), first: false } as View, START), null, id);
      const r = RQ.viewRestore({ kind: 'tour', at: 1, card: tour(id), first: false } as View, { ...START, source: 'pink' });
      assert.ok(r, id);
      assert.equal(r.lines[0], line, id);
      assert.deepEqual(r.tap.slice(0, 2), ['key:src', 'chip:src'], id);
    }
    for (const id of ['gr', 'peak', 'readouts', 'src', 'play']) assert.deepEqual(tour(id).requires, [], id);
  });
  it('the "First, …" lines: the source, then each kept value, in dock order; with all met, the DO alone; later steps say "Next, …" (owner 2026-12-04)', () => {
    assert.deepEqual(RQ.stepDoNow(step('gate.play'), START).lead, []);
    // Step 1's DO is the play button alone (four checks 2026-12-05: picking the SOUND EVENT, already picked on a
    // fresh lab, changed nothing). A source left elsewhere leads it, then the moved values.
    const one = RQ.stepDoNow(step('gate.play'), { ...START, source: 'click', thresh: -40, rls: 500 });
    assert.deepEqual(one.lead, [
      'First, to see the note and the quiet part after it, tap SOURCE and pick SOUND EVENT 1 kHz (kilohertz).',
      'Then drag the THRESH slider to −35 dB.',
      'Then tap RLS and pick 100 ms.',
    ]);
    assert.deepEqual(RQ.stepDoNow(step('gate.play'), { ...START, source: 'click' }).tap, ['key:src', 'chip:src']);
    // Step 6 asks for PINK NOISE first ("Next, " on screen: a later step), so its DO is short enough for its card
    // to sit under the GR graph while the SOURCE row is open.
    assert.deepEqual(RQ.stepDoNow(step('gate.chatter'), { ...START, rls: 500 }).lead, ['First, tap SOURCE and pick PINK NOISE.']);
    assert.ok(step('gate.chatter').do.length <= 118, `${step('gate.chatter').do.length}`);
    // On a later step the wrong source leads, then the kept values.
    const two = RQ.stepDoNow(step('gate.threshold'), { ...START, source: 'click', rls: 500 });
    assert.deepEqual(two.lead, [
      'First, to see the note and the quiet part after it, tap SOURCE and pick SOUND EVENT 1 kHz (kilohertz).',
      'Then tap RLS and pick 100 ms.',
    ]);
    assert.deepEqual(two.tap, ['key:src', 'chip:src']);
    const hold = RQ.stepDoNow(step('gate.hold'), { ...START, range: -70 });
    assert.deepEqual(hold.lead, ['First, tap RANGE and pick −40 dB.']);
    assert.equal(hold.text, step('gate.hold').do);
    // ONE "First" in the whole guide: the same line on step 4 opens with "Next, ".
    assert.deepEqual(RQ.leadForStep(hold.lead, 4), ['Next, tap RANGE and pick −40 dB.']);
    assert.deepEqual(RQ.leadForStep(one.lead, 1)[0].slice(0, 7), 'First, ');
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
  it('rule 57: the THRESH card holds NEXT until THRESH is back at −35 dB, where RANGE, HOLD and RLS show on the quiet part', () => {
    assert.deepEqual(tour('thresh').nextRequires!.map((r) => r.rule), [{ param: 'thresh', near: -35, tol: 0.5 }]);
    assert.equal(tour('thresh').nextRequires![0].restore, 'Before NEXT, drag THRESH back to −35 dB, so the note opens the gate and the quiet part is turned down.');
    for (const c of walk.tour.filter((x) => x.id !== 'thresh')) assert.equal(c.nextRequires, undefined, c.id);
    const v = { kind: 'tour', card: tour('thresh') } as never;
    assert.ok(RQ.noticeRequires(v).some((r: { rule: unknown }) => JSON.stringify(r.rule) === JSON.stringify({ param: 'thresh', near: -35, tol: 0.5 })));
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
    // 2 · THRESH up to −25, then all the way down to −50
    go({ thresh: -50 });
    assert.equal(n(), 2, '−50 first is not the order');
    go({ thresh: -25 });
    go({ thresh: -50 });
    assert.equal(n(), 3);
    // 3 · THRESH back to −35, then RANGE −20, −70, −40
    go({ range: -20 });
    assert.equal(n(), 3, 'RANGE does not count while THRESH is still at −50');
    go({ range: -40 });
    go({ thresh: -35 });
    go({ range: -70 });
    assert.equal(n(), 3, '−70 first is not the order');
    go({ range: -20 });
    go({ range: -70 });
    go({ range: -40 });
    assert.equal(n(), 4);
    // 4 · HOLD 300, then 0
    go({ hold: 100 });
    assert.equal(n(), 4, '100 ms is not the task');
    go({ hold: 300 });
    go({ hold: 0 });
    assert.equal(n(), 5);
    // 5 · RLS 20, then 500
    go({ rls: 500 });
    assert.equal(n(), 5, '500 ms before 20 ms is half the task');
    go({ rls: 20 });
    go({ rls: 500 });
    assert.equal(n(), 6);
    // 6 · PINK NOISE, THRESH −30, RLS 20, HOLD 0 (where it stands) then 300
    go({ source: 'pink' });
    go({ thresh: -29 });
    go({ rls: 20 });
    go({ hold: 300 });
    assert.equal(n(), 6, 'THRESH −29 dB is over the noise: no chatter to see');
    go({ hold: 0 });
    go({ thresh: -30 });
    assert.equal(n(), 6, 'HOLD 0 ms is seen first');
    go({ hold: 100 });
    assert.equal(n(), 6, '100 ms is not the task: the noise can still close the gate there');
    go({ hold: 0 });
    go({ hold: 300 });
    assert.equal((r.view() as V).kind, 'free');
  });
  it('steps 2 to 6 complete with the sound STOPPED (rule 65: without the play button)', () => {
    let s: State = { ...START, playing: false };
    const r = F.createWalkRunner(walk, s, at('gate.threshold'));
    const go = (o: State) => {
      s = { ...s, ...o };
      r.setState(s);
    };
    for (const o of [{ thresh: -25 }, { thresh: -50 }, { thresh: -35 }, { range: -20 }, { range: -70 }, { range: -40 }, { hold: 300 }, { hold: 0 }, { rls: 20 }, { rls: 500 }] as State[]) go(o);
    assert.equal((r.view() as V).n, 6);
    for (const o of [{ source: 'pink' }, { rls: 20 }, { thresh: -30 }, { hold: 300 }] as State[]) go(o);
    assert.equal((r.view() as V).kind, 'free');
  });
  it('WAY 2: controls left wrong. Each step asks for what its NOTICE needs first, and does not count until it holds', () => {
    // Step 4 (HOLD) entered with RANGE at −70 and RLS at 500: HOLD 300 → 0 alone is not enough.
    let s: State = { ...START, range: -70, rls: 500 };
    const r = F.createWalkRunner(walk, s, at('gate.hold'));
    const go = (o: State) => {
      s = { ...s, ...o };
      r.setState(s);
    };
    go({ hold: 300 });
    go({ hold: 0 });
    assert.equal((r.view() as V).n, 4, 'not done: GR PEAK would not read what the NOTICE says');
    assert.deepEqual(RQ.stepDoNow(step('gate.hold'), s).lead, ['First, tap RANGE and pick −40 dB.', 'Then tap RLS and pick 100 ms.']);
    go({ range: -40 });
    go({ rls: 100 });
    go({ hold: 300 });
    go({ hold: 0 });
    assert.equal((r.view() as V).n, 5);
    // …and on the wrong source the step asks for the SOUND EVENT first.
    assert.equal(RQ.stepDoNow(step('gate.release'), { ...START, source: 'pink' }).lead[0], 'First, to see the note and the quiet part after it, tap SOURCE and pick SOUND EVENT 1 kHz (kilohertz).');
  });
  it('step 2 (THRESH): the slider is judged when the finger lifts, then the 1 s beat', () => {
    let s: State = { ...START };
    const r = F.createWalkRunner(walk, s, at('gate.threshold'), { deferDone: true });
    const g = SG.createDoneGate(() => r);
    const feed = (o: State, dragging: boolean, t: number) => {
      s = { ...s, ...o };
      return g.change(s, dragging, t);
    };
    assert.equal(feed({ thresh: -25 }, true, 0), 'held');
    assert.equal(feed({}, false, 10), 'none', '−25 alone is half the task');
    assert.equal(feed({ thresh: -50 }, true, 20), 'held', 'never mid-drag');
    assert.equal(feed({}, false, 30), 'done');
    assert.equal(g.tick(1029), false);
    assert.equal(g.tick(1030), true);
    assert.equal((r.view() as V).n, 3);
  });
  it('the web (play blocked): only step 1 has a blocked reason, so NEXT stands in there and nowhere else', () => {
    const blocked = { playing: 'The effect audio can’t play on the web.' };
    assert.deepEqual(walk.steps.filter((s) => RQ.stepBlockedReason(s, blocked)).map((s) => s.id), ['gate.play']);
  });
  it('Show me: every step but the first (only the student presses play)', () => {
    const setters = Object.fromEntries([...PARAMS.map((p) => p.name), 'source'].map((n) => [n, { set: () => {} }]));
    assert.deepEqual(walk.steps.filter((s) => s.done && E.ruleShowable(s.done, setters)).map((s) => s.id), STEP_IDS.slice(1));
    assert.deepEqual(E.showMePlan(step('gate.threshold').done as Rule, START), [
      { param: 'thresh', value: -25 },
      { param: 'thresh', value: -50 },
    ]);
    assert.deepEqual(E.showMePlan(step('gate.range').done as Rule, { ...START, thresh: -50 }), [
      { param: 'thresh', value: -35 },
      { param: 'range', value: -20 },
      { param: 'range', value: -70 },
      { param: 'range', value: -40 },
    ]);
    // Show me plays what the step asks for first, then its task (WalkthroughHost showMe, 2026-12-05).
    const six = step('gate.chatter');
    const sixRule = { all: [...(six.requires ?? []).map((q: { rule: Rule }) => q.rule), six.done] } as Rule;
    assert.deepEqual(E.showMePlan(sixRule, { ...START, rls: 500 }), [
      { param: 'source', value: 'pink' },
      { param: 'thresh', value: -30 },
      { param: 'rls', value: 20 },
      { param: 'hold', value: 0 },
      { param: 'hold', value: 300 },
    ]);
  });
  it('the guide ends by saying where to go next, by an on-screen name (owner 2026-12-04)', () => {
    assert.equal(walk.endNext, 'Next: the CHECK tab has four questions on what you learned.');
    const checks = code('src/features/lab/understandingChecks.ts');
    const gate = checks.slice(checks.indexOf('const GATE'), checks.indexOf('const LIMITER'));
    assert.equal((gate.match(/^\s{4}id: '/gm) ?? []).length, 4);
  });
});

describe('7. words: every instruction names what to tap, what opens, what to pick, exactly as drawn', () => {
  /** Every option label the Gate page draws. */
  const LABELS = new Set<string>([...GATE.matchAll(/\{ label: '([^']+)', value:/g)].map((m) => m[1]));
  for (const t of [-50, -35, -20]) LABELS.add(`−${Math.abs(t)} dB`);
  for (const ms of [0, 100, 300]) LABELS.add(`${ms} ms`);
  for (const l of ['SOUND EVENT 1 kHz', 'CLICK 90', 'PINK NOISE']) LABELS.add(l);
  /** Option-like words in an instruction. */
  const quoted = (t: string): string[] => [...t.matchAll(/−20 dB GENTLE|−70 dB SILENCE|20 ms FAST|SOUND EVENT 1 kHz|CLICK 90|PINK NOISE/g)].map((m) => m[0]);
  const texts = () => [
    ...walk.tour.map((c) => ({ id: `tour.${c.id}`, text: c.line, tray: ['range', 'hold', 'rls', 'src'].includes(c.id) })),
    ...walk.tour.flatMap((c) => (c.requires ?? []).map((r) => ({ id: `tour.${c.id}.restore`, text: r.restore, tray: false }))),
    ...walk.steps.map((s) => ({ id: s.id, text: [...(s.keep ?? []).map((k) => k.hint), s.do].join(' '), tray: false })),
    ...walk.steps.flatMap((s) => (s.requires ?? []).map((r) => ({ id: `${s.id}.restore`, text: r.restore, tray: false }))),
  ];
  it('RATCHET: a tour card that opens a row says so, and says what to pick, every chip of the key', () => {
    for (const t of texts().filter((x) => x.tray)) {
      assert.match(t.text, /\bA row of settings opens\b/, `${t.id}: does not say what opens`);
      assert.match(t.text, /\bPick\b/, `${t.id}: does not say what to pick`);
    }
    assert.match(tour('range').line, /Tap RANGE\. A row of settings opens\. Pick −20 dB GENTLE, −40 dB or −70 dB SILENCE\./);
    assert.match(tour('hold').line, /Tap HOLD\. A row of settings opens\. Pick 0, 100 or 300 ms \(milliseconds\)\./);
    assert.match(tour('rls').line, /Tap RLS\. A row of settings opens\. Pick 20 ms FAST, 100 ms or 500 ms\./);
    assert.match(tour('src').line, /Tap SOURCE\. A row of settings opens\. Pick SOUND EVENT 1 kHz \(kilohertz\), CLICK 90 or PINK NOISE\./);
  });
  it('RATCHET: every option label quoted is drawn on the page, character for character', () => {
    for (const t of texts()) for (const q of quoted(t.text)) assert.ok(LABELS.has(q), `${t.id}: "${q}" is not a label on the page`);
    for (const l of ['−20 dB GENTLE', '−40 dB', '−70 dB SILENCE', '20 ms FAST', '100 ms', '500 ms', '0 ms', '300 ms']) assert.ok(LABELS.has(l), l);
  });
  it('action → result: the instruction, then (its own sentence) what changes and where to look', () => {
    for (const c of walk.tour.filter((x) => ['thresh', 'range', 'hold', 'rls', 'src'].includes(x.id))) {
      assert.ok(c.line.split(/(?<=\.)\s+/).length >= 2, `${c.id}: the result is its own sentence`);
    }
    assert.match(tour('thresh').line, /Drag the slider: it goes from −50 to −20 dB\. If THRESH is too low, the quiet part also gets through\. If it is too high, the note is cut off\./);
    assert.match(tour('range').line, /The deeper the GR graph, the quieter the quiet part sounds\./);
    assert.match(tour('hold').line, /A longer HOLD keeps the GR graph at 0 dB for longer\./);
    assert.match(tour('rls').line, /At RLS 20 ms FAST the GR graph drops fast: the sound is cut off quickly\./);
  });
  it('the effect described accurately: a gate lets through what is OVER THRESH and turns DOWN (never "removes") what is under it', () => {
    assert.equal(walk.walkIntro!.learn, 'How a gate lets the loud parts through and turns the quiet parts down.');
    assert.match(tour('display').line, /Sound over the dashed THRESH \(THRESHOLD\) line opens the gate and gets through\. Sound under the line is turned down\./);
    assert.match(tour('thresh').line, /^THRESH is the level a sound must go over to open the gate\./);
    assert.match(tour('range').line, /^RANGE sets how far the closed gate turns the sound down\./);
    assert.match(tour('hold').line, /^HOLD sets how long the gate stays open after the sound falls under THRESH\./);
    assert.match(tour('rls').line, /^RLS \(RELEASE\) sets how fast the gate closes after HOLD\./);
    for (const t of allTexts()) assert.doesNotMatch(t.text, /\b(removes?|deletes?|erases?|mutes?|silences)\b/i, `${t.id}: a gate turns sound down`);
    // The RLS key reads 20 ms FAST (owner's pick, 2026-12-04): no opening card uses the word chatter;
    // the last step shows it and names it.
    for (const c of walk.tour) assert.doesNotMatch(c.line, /chatter/i, c.id);
    assert.equal(tour('rls').line, 'RLS (RELEASE) sets how fast the gate closes after HOLD. Tap RLS. A row of settings opens. Pick 20 ms FAST, 100 ms or 500 ms. At RLS 20 ms FAST the GR graph drops fast: the sound is cut off quickly.');
    // 'This is chatter.' (not 'This is called chatter.') since 2026-12-04: with 'keeps the graph at 0 dB' the
    // longer line wrapped to a third line at 375 pt wide and the end card no longer fitted at 375 x 812.
    assert.match(step('gate.chatter').notice, /That is chatter\. HOLD 300 ms keeps the graph at 0 dB\.$/);
  });
  it('the PLAY card says what is measured and what is the MODEL', () => {
    assert.equal(tour('play').line, 'Tap the play button at the top to hear the gate. Tap it again to stop. While it plays, the GR readout and GR meter measure the gate. When it stops, they show MODEL: worked out from the settings.');
    assert.match(FLOW, />MODEL, NOT MEASURED</);
  });
});

describe('8. the opening card, abbreviations, done lines', () => {
  const PARTS = /[▸▶ⓘ■]|\b(IN|OUT|THRESH|RANGE|HOLD|RLS|GR|SOURCE|CLICK|PINK|GENTLE|SILENCE|FAST|GUIDE ME|LAB NOTES)\b/;
  it('RATCHET: the opening card calms: learn ≤ 90 characters, two sentences, no control or screen-part names', () => {
    const { learn, next } = walk.walkIntro!;
    assert.ok(learn.length <= 90, `${learn.length}`);
    assert.equal(`${learn} ${next}`.split(/(?<=[.!?])\s+/).filter((x) => x.trim()).length, 2);
    assert.doesNotMatch(`${learn} ${next}`, PARTS);
    assert.doesNotMatch(`${learn} ${next}`, /\byour\b/i);
    assert.match(next, /^You’ll set the gate yourself/);
  });
  const map = walk.abbreviations ?? {};
  const TOKEN: Record<string, RegExp> = { THRESH: /\bTHRESH\b/, GR: /\bGR\b/, RLS: /\bRLS\b/, dB: /\bdB\b/, ms: /\d\s?ms\b/, kHz: /\bkHz\b/ };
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
  const anyTime = () => [
    ...walk.tour.flatMap((c) => [...(c.requires ?? []), ...(c.nextRequires ?? [])].map((r) => ({ id: `tour.${c.id}.restore`, text: r.restore }))),
    ...walk.steps.flatMap((s) => (s.requires ?? []).map((r) => ({ id: `${s.id}.restore`, text: r.restore }))),
  ];
  it('the map: THRESH, GR, RLS, dB, ms, kHz (dBFS left the learner text 2026-12-05)', () => {
    assert.deepEqual(map, { THRESH: 'THRESHOLD', GR: 'GAIN REDUCTION', RLS: 'RELEASE', dB: 'decibels', ms: 'milliseconds', kHz: 'kilohertz' });
  });
  it('RATCHET: the first card that uses each short form writes it out; a restore line about the source, which can show at any time, does too', () => {
    for (const abbr of Object.keys(map)) {
      const first = inOrder().find((t) => TOKEN[abbr].test(t.text));
      assert.ok(first, `${abbr} is in the map but never used`);
      assert.ok(explained(first.text, abbr), `${abbr} first appears on ${first.id} without (${map[abbr]})`);
    }
    for (const t of anyTime().filter((x) => /SOUND EVENT 1 kHz/.test(x.text))) assert.ok(explained(t.text, 'kHz'), `${t.id}: kHz not written out`);
  });
  it('RATCHET: every ALL-CAPS short word (2–5 letters) is a plain word or an on-screen label, or it is in the map', () => {
    const KNOWN = new Set(['IN', 'OUT', 'GATE', 'RANGE', 'HOLD', 'CLICK', 'PINK', 'NOISE', 'SOUND', 'EVENT', 'PEAK', 'MODEL', 'NEXT', 'SOURCE', 'FAST', 'CHECK', 'GUIDE', 'ME', 'STEP', 'BY', 'AND', 'OPEN', 'GAIN']);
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
      'You moved THRESH to −25 dB, then to −50 dB.',
      'You tried RANGE at −20, −70 and −40 dB.',
      'You picked HOLD 300 ms, then 0 ms.',
      'You picked RLS 20 ms FAST, then 500 ms.',
      'You saw chatter, then stopped it with HOLD 300 ms.',
    ]);
  });
});

describe('9. the lab’s CURRENT words, pinned: a content.ts change re-checks this wiring', () => {
  const src = LAB_LESSONS.gate.steps ?? [];
  it('the six DOs as content.ts has them', () => {
    assert.deepEqual(src.map((s: { do: string }) => s.do), [
      'Tap the play button at the top to play the sound event.',
      'Drag the THRESH slider up to −25 dB. Watch one sound event. Then drag the slider down to −50 dB.',
      'Drag THRESH back to −35 dB. Tap RANGE and pick −20 dB GENTLE, −70 dB SILENCE, then −40 dB.',
      'Tap HOLD and pick 300 ms. Watch one sound event go through. Then pick 0 ms.',
      'Tap RLS and pick 20 ms FAST. Watch one sound event go through. Then pick 500 ms.',
      'Drag the THRESH slider to −30 dB. Tap RLS and pick 20 ms FAST. Watch the GR graph. Then tap HOLD and pick 300 ms.',
    ]);
  });
  it('the NOTICEs as content.ts has them', () => {
    assert.deepEqual(src.map((s: { notice: string }) => s.notice), [
      'On OUT, the note is heard untouched, as tall as on IN, and the quiet part after it comes out lower in volume, shown much smaller. GR PEAK reads 40.0 dB: the quiet part is turned down by up to 40 dB.',
      'At THRESH −25 dB, only the loud start gets through: the rest of the note is turned down, shown smaller. At THRESH −50 dB, the GR graph stays at 0 dB: nothing is turned down, and GR PEAK reads 0.0 dB.',
      'At −20 dB GENTLE, the quiet part is turned down by 20 dB, shown smaller than on IN: GR PEAK reads 20.0 dB. At −70 dB SILENCE, it is gone from OUT: GR PEAK reads 70.0 dB. The note is as tall as on IN.',
      'At HOLD 300 ms, the GR graph stays at 0 dB into the quiet part: its start gets through, as tall as on IN. At HOLD 0 ms, the GR graph goes down before the quiet part: it is turned down from its start.',
      'At RLS 20 ms FAST, the GR graph drops fast: on OUT the end of the note is cut off sharply. At RLS 500 ms, the GR graph goes down slowly: the quiet part fades away on OUT, and GR PEAK reads 32.5 dB.',
      'At RLS 20 ms, the GR graph jumps up and down: the gate keeps opening and closing. That is chatter. HOLD 300 ms keeps the graph at 0 dB.',
    ]);
  });
  it('the WHYs as content.ts has them', () => {
    assert.deepEqual(src.map((s: { why: string }) => s.why), [
      'The note is over THRESH, so it opens the gate and gets through untouched. The quiet part is under THRESH, so the gate closes and turns it down by the RANGE amount, 40 dB.',
      'At THRESH −25 dB, only the loud start is over THRESH, so the gate closes on the rest of the note. At THRESH −50 dB, the quiet part is over THRESH too, so the gate stays open. A good THRESH is under all of the note and over the quiet part.',
      'RANGE sets how far the closed gate turns the sound down. It changes only what is under THRESH. The note is over THRESH, so the open gate lets it through the same at every RANGE.',
      'HOLD keeps the gate open for a set time after the sound falls under THRESH. This stops the gate from closing in the middle of a sound that gets quieter for a moment.',
      'RLS sets how fast the gate closes. A fast RLS cuts the sound off sharply. A slow RLS lets the sound fade: at RLS 500 ms the gate is not fully closed when the sound event ends, so GR PEAK reads less than the RANGE amount, 40 dB.',
      'The level of the noise keeps moving just over and just under THRESH. A fast RLS with no HOLD lets the gate close on every small dip, which leaves gaps in the sound on OUT. A HOLD longer than the dips keeps the gate open through them.',
    ]);
  });
  it('the lesson rows that changed with the display: HOLD’s values, the fixed attack, GR as MODEL when stopped', () => {
    const rows = Object.fromEntries((LAB_LESSONS.gate.controls ?? []).map((c: { key: string }) => [c.key, c])) as Record<string, { range?: string; definition: string; practical?: string }>;
    assert.equal(rows.hold.range, '0, 100, 300 ms · starts at 0 · many gates 0–500 ms');
    assert.match(rows.attack.definition, /this gate opens within about 4 ms/);
    assert.match(rows.gain_reduction.definition, /While the sound is stopped, the GR readout and the GR meter show MODEL/);
    assert.match(rows.gain_reduction.practical!, /measure the real sound, and can read differently from the graph\. The difference is biggest at RLS 500 ms\./);
    assert.match(rows.release.definition, /about two thirds of the way closed after one RLS time/);
    assert.match(rows.display.definition, /a note with a short loud start, then a quiet part that stands for the hum or room noise left after a note/);
    const all = JSON.stringify(LAB_LESSONS.gate);
    assert.doesNotMatch(all, /DRUM-HIT|dotted outline|CLICK 90 lasts|— dB while stopped|0, 10, 100 ms/);
  });
});

// RULE 59: the processor truth sheet. Every number the words quote, re-run from the lab's one model
// (gateEventGr.ts), control by control. The sheet itself, checked by an independent audio engineer on
// 2026-12-04, is in Downloads/2026-12-04_GATE_GUIDE_EVERY_LINE_GRADED.
describe('10. the truth sheet: what a gate does, and every number the words quote', () => {
  const r1 = (x: number) => Math.round(x * 10) / 10;
  const peak = (thr: number, range = -40, hold = 0, rls = 100) => r1(G.gateEventGrPeakDb(thr, range, hold, rls));
  const closeAt = (thr: number, range = -40, hold = 0, rls = 100) => G.gateEventCloseStartMs(thr, range, hold, rls);
  const outDb = (ms: number, thr: number, range = -40, hold = 0, rls = 100) => G.gateEventOutDb(thr, range, hold, rls, ms);
  it('the SOUND EVENT: a note peaking at −20 dBFS and held at −28 dBFS, a fade, then a quiet part at −45 dBFS; 1.3 s, one every 3 s', () => {
    assert.deepEqual([G.GATE_EVENT_PEAK_DB, G.GATE_EVENT_HELD_DB, G.GATE_EVENT_QUIET_DB], [-20, -28, -45]);
    assert.deepEqual([G.GATE_EVENT_RISE_MS, G.GATE_EVENT_DROP_AT, G.GATE_EVENT_HELD_AT, G.GATE_EVENT_FADE_AT, G.GATE_EVENT_QUIET_AT, G.GATE_EVENT_MS, G.GATE_EVENT_PERIOD_MS], [10, 25, 40, 400, 550, 1300, 3000]);
    assert.ok(Math.abs(G.gateEventLevelDb(20.5) + 20) < 0.01, 'the peak');
    assert.ok(Math.abs(G.gateEventLevelDb(200.5) + 28) < 0.01, 'the held part');
    assert.ok(Math.abs(G.gateEventLevelDb(800.5) + 45) < 0.01, 'the quiet part');
    // The sound the phone plays is this same shape (the config's pace schedule is the model's).
    const sch = G.gateEventSchedule();
    assert.equal(sch.offMs, 1300);
    assert.deepEqual(sch.steps[0], [25, -8]);
    assert.deepEqual(sch.steps[sch.steps.length - 1], [535, -25]);
    assert.match(CONFIGS, /const GATE_EVENT_ENV = gateEventSchedule\(\);/);
    assert.match(CONFIGS, /paceOnMs: GATE_EVENT_ENV\.offMs,\s*paceEnv: GATE_EVENT_ENV,/);
  });
  it('the model: closed at rest; opens at ATTACK (1 ms: open in about 4 ms); open while over THRESH and for HOLD after; then closes toward RANGE at RLS (63% after one RLS time)', () => {
    assert.equal(G.GATE_ATTACK_MS, 1);
    const gr = (ms: number) => G.gateEventGrAtMs(-35, -40, 0, 100, ms);
    assert.ok(gr(2999) > 39, `closed before the next event (${gr(2999)})`);
    // The note goes over −35 dB about 2 ms into its 10 ms rise; from there: 14.7 dB after 1 ms, under 1 dB after 4.
    const over = [...Array(20).keys()].find((m) => G.gateEventLevelDb(m + 0.5) > -35)!;
    assert.equal(over, 2);
    assert.ok(Math.abs(gr(over) - 14.7) < 0.1 && gr(over + 3) < 1, `opening: ${gr(over).toFixed(1)} dB after 1 ms, ${gr(over + 3).toFixed(1)} after 4`);
    assert.ok(gr(200) < 0.05 && gr(400) < 0.05, 'open on the note');
    const c = closeAt(-35);
    assert.equal(c, 462);
    assert.ok(Math.abs(gr(c + 100) - 40 * (1 - Math.exp(-1))) < 1, `one RLS time after the close starts: ${gr(c + 100).toFixed(1)} dB (63% of 40 is 25.3)`);
    // The engine the phone runs is written to the same ATTACK.
    assert.match(GATE, /fixed: \[\{ paramId: P\.attackMs, value: 1 \}\],/);
  });
  it('THRESH (step 2, the THRESH card): −50 … −46 too low, −45 … −29 right, −28 … −21 too high, −20 never opens', () => {
    for (const t of [-50, -48, -46]) assert.equal(peak(t), 0, `THRESH ${t}: the quiet part gets through, GR PEAK 0.0`);
    for (const t of [-44, -40, -35, -30, -29]) assert.equal(peak(t), 40, `THRESH ${t}: GR PEAK 40.0`);
    // The step's own values: at −25 only the loud start is over THRESH: the rest of the note is turned down.
    assert.ok(closeAt(-25) < 45, `at −25 dB the gate starts to close ${closeAt(-25)} ms in`);
    assert.ok(outDb(200, -25) < -28 - 25, `the held part at 200 ms comes out at ${outDb(200, -25).toFixed(1)} dBFS`);
    assert.ok(Math.abs(outDb(20, -25) + 20) < 0.5, 'the loud start gets through');
    for (const t of [-28, -22]) assert.ok(closeAt(t) < 45 && outDb(200, t) < -50, `THRESH ${t} (the step accepts −28 … −22)`);
    // At −50 the whole event gets through.
    assert.ok(Math.abs(outDb(800, -50) + 45) < 0.1, 'the quiet part untouched at −50');
    // −20: nothing is over THRESH (the peak is exactly −20 dBFS).
    assert.ok(Math.abs(outDb(200, -20) + 68) < 0.5 && peak(-20) === 40);
    // At the start (−35): the note untouched, the quiet part down 40 dB.
    assert.ok(Math.abs(outDb(200, -35) + 28) < 0.1 && Math.abs(outDb(1200, -35) + 85) < 0.5);
  });
  it('RANGE (step 3): GR PEAK 20.0 / 40.0 / 70.0; the quiet part comes out at −65 / −85 / −115 dBFS; the note the same every time', () => {
    assert.deepEqual([-20, -40, -70].map((r) => peak(-35, r)), [20, 40, 70]);
    assert.deepEqual([-20, -40, -70].map((r) => Math.round(outDb(1290, -35, r))), [-65, -85, -115]);
    for (const r of [-20, -40, -70]) assert.ok(Math.abs(outDb(200, -35, r) + 28) < 0.1 && closeAt(-35, r) === 462, `RANGE ${r} does not change the note or when the gate starts to close`);
    // "comes out lower in volume, shown smaller" at −20; "gone from OUT" at −70: under the drawing's −90 dBFS floor.
    assert.ok(G.gateLevelFrac(10 ** (-65 / 20)) > 0.25 && G.gateLevelFrac(10 ** (-115 / 20)) === 0);
    // Why the step keeps RLS 100 and HOLD 0: at RLS 500 GR PEAK would not read the RANGE amount.
    assert.ok(peak(-35, -20, 0, 500) < 19 && peak(-35, -70, 0, 500) < 69);
  });
  it('HOLD (step 4): the gate starts to close 462 / 562 / 762 ms in; at 300 ms the start of the quiet part gets through untouched', () => {
    assert.deepEqual([0, 100, 300].map((h) => closeAt(-35, -40, h)), [462, 562, 762]);
    assert.ok(Math.abs(outDb(700, -35, -40, 300) + 45) < 0.1, 'at 700 ms, HOLD 300: the quiet part as it went in');
    assert.ok(outDb(700, -35, -40, 0) < -75, 'at 700 ms, HOLD 0: turned down');
    for (const h of [0, 100, 300]) assert.ok(peak(-35, -40, h) > 39.5, `HOLD ${h}: still closes while the event sounds`);
  });
  it('RLS (step 5): 20 ms closes in under 0.1 s, 100 ms in about 0.4 s, 500 ms never while the event sounds: GR PEAK 32.5', () => {
    const closed = (rls: number) => G.gateEventClosedMs(-35, -40, 0, rls);
    assert.ok(closed(20) - 462 < 100, `RLS 20: within 1 dB of closed ${closed(20) - 462} ms after the close starts`);
    assert.ok(closed(100) - 462 > 300 && closed(100) - 462 < 420, `RLS 100: ${closed(100) - 462} ms`);
    assert.equal(peak(-35, -40, 0, 500), 32.5);
    assert.equal(peak(-35, -40, 0, 20), 40);
    // "the end of the note is cut short" at 20 ms: the fade's last steps come out far lower than at 100 ms.
    assert.ok(outDb(540, -35, -40, 0, 20) < outDb(540, -35, -40, 0, 100) - 15);
  });
  it('PINK NOISE (step 6): chatter at THRESH −31 or −30 dB with RLS 20 ms and HOLD 0 ms; HOLD 300 ms stops it, however long the student looks', (t) => {
    const st = (thr: number, hold: number, rls = 20) => G.gateNoiseStats(thr, -40, hold, rls);
    for (const thr of [-31, -30]) {
      assert.ok(st(thr, 0).closes > 50 && st(thr, 0).deepestDb > 25, `THRESH ${thr}: ${st(thr, 0).closes} closes, as deep as ${st(thr, 0).deepestDb.toFixed(1)} dB`);
      assert.deepEqual([st(thr, 300).closes, r1(st(thr, 300).deepestDb)], [0, 0], `THRESH ${thr}, HOLD 300: the graph stays at 0 dB`);
    }
    // "The graph stays at 0 dB" must hold on a LONG watch, at any time on the drawing's wall clock: ten minutes of
    // the noise from four starting times. HOLD 300 ms never lets the gate start to close. HOLD 100 ms does, about
    // once every 20 s at THRESH −30 dB (−21 before the noise moved down 9 dB; found 2026-12-04, re-running the numbers), so the step does not use it.
    const long = (thr: number, hold: number, t0: number) => {
      const run = G.gateNoiseGrRun(thr, -40, hold, 20, t0 + 600_000, 600_000, 1);
      let closes = 0, shut = false, deepest = 0;
      for (const g of run) {
        if (g > deepest) deepest = g;
        if (!shut && g > 3) { shut = true; closes++; } else if (shut && g < 1) shut = false;
      }
      return { closes, deepest: r1(deepest) };
    };
    for (const t0 of [0, 60_000, 3_600_000, 36_000_000]) {
      for (const thr of [-31, -30]) assert.deepEqual(long(thr, 300, t0), { closes: 0, deepest: 0 }, `THRESH ${thr}, HOLD 300, from ${t0} ms`);
      const h100 = long(-30, 100, t0);
      t.diagnostic(`from ${t0} ms: THRESH −30, HOLD 100 → ${h100.closes} closes in ten minutes, as deep as ${h100.deepest.toFixed(1)} dB`);
      assert.ok(h100.closes >= 10, 'HOLD 100 ms does not hold the gate open through every dip');
    }
    // why: the longest the noise stays at or under −30 dB (ten minutes of it) is over 100 ms and far under 300 ms
    let longest = 0, cur = 0;
    for (let ms = 0; ms < 600_000; ms++) {
      if (G.gateNoiseLevelDb(ms) > -30) cur = 0;
      else if (++cur > longest) longest = cur;
    }
    assert.ok(longest > 100 && longest < 200, `${longest} ms`);
    assert.equal(st(-30, 0).closes, 87);
    assert.equal(st(-32, 0).closes, 0, 'at −32 dB or lower the noise is always over THRESH');
    assert.ok(st(-29, 0).deepestDb > 39, 'at −29 dB the gate never opens');
    // A slow RLS hides chatter, it does not stop it (the lesson's COMMON MISTAKES).
    assert.ok(st(-30, 0, 500).closes > 0 && st(-30, 0, 500).deepestDb < 8);
  });
  it('the PHONE: its own pink noise through the engine’s own gate chatters at THRESH −30 dB (RLS 20 ms, HOLD 0 ms), and HOLD 300 ms stops it; at the old −21 dB it never opened (four checks 2026-12-05)', () => {
    // A copy of modules/ape-dsp/ios/core/Generator.hpp (xorshift32 white, Kellet pink() × 0.11, the lab's −20 dB
    // level) and of Effects.hpp DynamicsEffect gate mode (peak sensor: 1 ms up, RLS down; HOLD; gain toward RANGE).
    const eng = read('modules/ape-dsp/ios/core/Effects.hpp');
    assert.match(eng, /if \(envDb > thr\) \{\s*holdLeft_ = holdSamples;\s*gGate_ \+= aA \* \(1\.0 - gGate_\);/);
    assert.match(read('modules/ape-dsp/ios/core/Generator.hpp'), /return p \* 0\.11;/);
    const fs = 48000, N = fs * 6;
    let x = 2463534242 >>> 0;
    const white = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 2147483648 - 1; };
    let p0 = 0, p1 = 0, p2 = 0, p3 = 0, p4 = 0, p5 = 0, p6 = 0;
    const sig = new Float64Array(N);
    for (let i = 0; i < N; i++) {
      const w = white();
      p0 = 0.99886 * p0 + w * 0.0555179; p1 = 0.99332 * p1 + w * 0.0750759; p2 = 0.969 * p2 + w * 0.153852;
      p3 = 0.8665 * p3 + w * 0.3104856; p4 = 0.55 * p4 + w * 0.5329522; p5 = -0.7616 * p5 - w * 0.016898;
      const pk = p0 + p1 + p2 + p3 + p4 + p5 + p6 + w * 0.5362; p6 = w * 0.115926;
      sig[i] = pk * 0.11 * 0.1;
    }
    const onePole = (ms: number) => 1 - Math.exp(-1 / (ms * 0.001 * fs));
    const gate = (thr: number, hold: number, rls: number) => {
      const aA = onePole(1), aR = onePole(rls), hs = Math.floor(hold * 0.001 * fs), fl = Math.pow(10, -40 / 20);
      let env = 0, g = 1, hl = 0, closes = 0, open = true, deepest = 0;
      for (let i = 0; i < N; i++) {
        const a = Math.abs(sig[i]);
        env += (a > env ? aA : aR) * (a - env);
        if (20 * Math.log10(env + 1e-9) > thr) { hl = hs; g += aA * (1 - g); } else if (hl > 0) hl--; else g += aR * (fl - g);
        if (i < fs) continue;
        const gr = -20 * Math.log10(g + 1e-9);
        if (open && gr > 6) { closes++; open = false; } else if (!open && gr < 1) open = true;
        if (gr > deepest) deepest = gr;
      }
      return { closes, deepest };
    };
    const chat = gate(-30, 0, 20);
    assert.ok(chat.closes > 20 && chat.deepest > 35, `THRESH −30, HOLD 0, RLS 20: ${chat.closes} closes, ${chat.deepest.toFixed(1)} dB`);
    assert.equal(gate(-30, 300, 20).closes, 0, 'HOLD 300 ms keeps the gate open');
    assert.ok(gate(-30, 0, 500).deepest < 3, 'RLS 500 ms: no chatter on the phone');
    assert.ok(gate(-21, 0, 20).deepest > 39 && gate(-21, 0, 20).closes <= 1, 'THRESH −21: the gate stays shut');
    // The drawing's noise sits where that sensor reads it.
    assert.equal(G.GATE_NOISE_TOP_DB, -29);
  });
  it('the CLICK: sensed about 4.6 dB under its peak, so at THRESH −24 dB or higher it never opens the gate; no step uses it', () => {
    const p = G.gateClickGrProfile(-35, -40, 0, 100, 60000 / 90);
    assert.ok(Math.abs(20 * Math.log10(G.gateClickSensedPeak(p)) + 24.6) < 0.2);
    assert.ok(G.gateClickGrPeakDb(-24, -40, 0, 100, 60000 / 90) > 39.5);
    // GR PEAK on the CLICK is how much quieter the click comes out: it answers to THRESH (owner's check 2026-12-04).
    const pk = (thr: number) => G.gateClickGrPeakDb(thr, -40, 0, 100, 60000 / 90);
    assert.ok(Math.abs(pk(-50) - 5.0) < 0.15 && Math.abs(pk(-35) - 9.5) < 0.15 && Math.abs(pk(-25) - 26.9) < 0.15, `${pk(-50)} ${pk(-35)} ${pk(-25)}`);
    for (let t = -49; t <= -20; t++) assert.ok(pk(t) >= pk(t - 1) - 1e-9, `THRESH ${t}: a higher THRESH never lets more of the click through`);
    assert.ok(new Set(Array.from({ length: 27 }, (_, i) => pk(-50 + i).toFixed(1))).size >= 20, 'nearly every dB of THRESH under −24 reads differently');
    for (const s of walk.steps) assert.ok(!E.ruleLeaves(F.stepRule(s) as Rule).some((r: Rule) => 'state' in r && r.state === 'source' && r.eq === 'click'), s.id);
  });
});

describe('11. the display: one model draws the GR graph, the GR meter, GR PEAK and OUT', () => {
  it('the gate draws in its own flow (GateFlow); the compressor and limiter drawings are not touched by it', () => {
    assert.match(ANIM, /if \(model\.mode === 'gate'\) \{\s*return \(\s*<GateFlow/);
    // It stands AFTER every other lab's drawing (between FlowBody and FxAnimHero), so no other lab's test
    // slice of this file (ModFlow, DynamicsFlow or CompFlow up to the next flow, and so on) holds any of it.
    assert.ok(ANIM.indexOf('function GateFlow(') > ANIM.indexOf('function FlowBody(') && ANIM.indexOf('function GateFlow(') < ANIM.indexOf('export function FxAnimHero('));
  });
  it('GR PEAK on the drawing is the same number as the stopped GR readout and the GR meter’s MODEL', () => {
    assert.match(FLOW, /\? gateEventGrPeakDb\(thresholdDb, rangeDb, holdMs, releaseMs\)/);
    assert.match(FLOW, /const grReadout = `GR PEAK \$\{grPeakDb\.toFixed\(1\)\} dB`;/);
    assert.match(FLOW, /gateEventGrProfile\(thrG\.value, rngG\.value, holdG\.value, rlsG\.value, tapeMs\)/);
    // OUT is drawn with the same profile the GR graph shows.
    assert.match(FLOW, /gateEventTape\(p, outX0, outX1, inLen, gateTripFront\(u, pathPx, sPx\), sPx, A, mid, evProf\.value\);/);
    assert.match(FLOW, /gateEventTape\(p, inX0, inX1, 0, gateTripFront\(u, pathPx, sPx\), sPx, A, mid, null\);/);
  });
  it('rule 39: every line, scale and graph is named on the drawing, every label at least 9 pt', () => {
    for (const l of ['GR (GAIN REDUCTION)', 'MODEL, NOT MEASURED', '0 dB = GATE OPEN', 'HEIGHT = LEVEL IN dB']) assert.ok(FLOW.includes(l), l);
    assert.match(FLOW, /const thrText = `THRESH −\$\{Math\.abs\(Math\.round\(thresholdDb\)\)\} dB`;/);
    assert.match(FLOW, /'1\.3 s SOUND EVENT'/);
    for (const m of FLOW.matchAll(/fontSize: ([0-9.]+) \* ts/g)) assert.ok(Number(m[1]) >= 9, `a ${m[1]} pt label`);
  });
  it('the GR meter beside it: the gate’s scale (0 to 70 dB), level colors, as tall as the display, lit with the GR graph’s card', () => {
    assert.match(SCREEN, /maxDb=\{pollGr === 'gate' \? 70 : 30\}/);
    assert.match(SCREEN, /\{\.\.\.\(pollGr === 'gate'\s*\? \{\s*segColor: \(d: number\) => levelColor\(gateGrLevelFrac\(d\)\),\s*height: Math\.max\(60, Math\.min\(gh - 26, \(gh >= FX_COMP_FLOW_TALL_H - 1 \? Math\.max\(FX_COMP_FLOW_TALL_H, Math\.floor\(gh\)\) : FX_COMP_FLOW_H\) - 20\)\),/);
    assert.equal(G.GATE_GR_MAX_DB, 70);
    assert.deepEqual(tour('gr').anchor, ['gate.gr', 'gate.ladder']);
  });
});

describe('12. every action a step asks for shows a change (owner 2026-12-04: "always witness something changing")', () => {
  const ev = (thr: number, range: number, hold: number, rls: number) => ({
    peak: G.gateEventGrPeakDb(thr, range, hold, rls),
    at200: G.gateEventGrAtMs(thr, range, hold, rls, 200),
    closeStart: G.gateEventCloseStartMs(thr, range, hold, rls),
    closed: G.gateEventClosedMs(thr, range, hold, rls),
  });
  it('steps 2 to 5 (SOUND EVENT): each value the DO names reads or draws differently from the one before it', () => {
    // 2 · THRESH −35 → −25 → −50
    assert.ok(ev(-25, -40, 0, 100).at200 - ev(-35, -40, 0, 100).at200 > 30, 'at −25 dB the held part is turned down');
    assert.ok(ev(-25, -40, 0, 100).peak - ev(-50, -40, 0, 100).peak > 39, 'at −50 dB GR PEAK falls to 0.0');
    // 3 · THRESH −50 → −35, then RANGE −20, −70, −40
    assert.ok(ev(-35, -40, 0, 100).peak - ev(-50, -40, 0, 100).peak > 39);
    assert.deepEqual([-20, -70, -40].map((r) => ev(-35, r, 0, 100).peak.toFixed(1)), ['20.0', '70.0', '40.0']);
    // 4 · HOLD 0 → 300 → 0: the flat 0 dB stretch is 300 ms longer
    assert.equal(ev(-35, -40, 300, 100).closeStart - ev(-35, -40, 0, 100).closeStart, 300);
    // 5 · RLS 100 → 20 → 500: closed 295 ms sooner, then not closed at all while the event sounds
    assert.ok(ev(-35, -40, 0, 100).closed - ev(-35, -40, 0, 20).closed > 250);
    assert.equal(ev(-35, -40, 0, 500).peak.toFixed(1), '32.5');
  });
  it('step 6 (PINK NOISE), from where step 5 leaves the lab (HOLD 0 ms, RLS 500 ms): four actions, four changes', () => {
    const d = (thr: number, hold: number, rls: number) => G.gateNoiseStats(thr, -40, hold, rls).deepestDb;
    // PINK NOISE at THRESH −35: the gate is open on the whole noise (the sound on the display changes from the event to the noise)
    assert.equal(d(-35, 0, 500), 0);
    // Drag THRESH to −30: the GR graph starts to ripple
    assert.ok(d(-30, 0, 500) > 3 && d(-30, 0, 500) < 8, `${d(-30, 0, 500)}`);
    // Pick RLS 20 ms FAST: the ripple becomes chatter
    assert.ok(d(-30, 0, 20) > 35, `${d(-30, 0, 20)}`);
    // Pick HOLD 300 ms: flat at 0 dB
    assert.ok(d(-30, 300, 20) < 0.05);
    // The words ask for them in that order, and for nothing that is already set.
    assert.equal(step('gate.chatter').do, 'Drag the THRESH slider to −30 dB. Tap RLS and pick 20 ms FAST. Watch the GR graph. Then tap HOLD and pick 300 ms.');
    assert.doesNotMatch(step('gate.chatter').do, /pick 0 ms/);
  });
});
