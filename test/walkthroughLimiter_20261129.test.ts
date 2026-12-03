/**
 * Guided walkthrough, WAVE 1 batch B: the LIMITER lab's EXPLORE walk
 * (src/screens/lab/walks/limiterWalk.ts), pinned to the builder guide Part 2H
 * and docs/walkthrough/CALLOUT_RULEBOOK.md, plus what is special to this lab:
 *   • GR, what every NOTICE reads, is MEASURED LIVE while the sound plays ("— dB"
 *     stopped with sound on; the ladder empty). Step 1's DO says "tap ▶", so ▶
 *     is in its done rule; steps 2–5 carry ▶ in `requires` only, so it leads
 *     the DO as "First, tap ▶ …" while stopped, the step counts only with it,
 *     the web's grayed ▶ still gives a reason and NEXT (stepBlockedReason reads
 *     done + requires), and "Show me" works (the done rules are all settable);
 *   • unlike the Gate, the limiter has a grModel (MODEL on SINE with sound
 *     off) and no "not yet" keys (no ignoredBy): RLS and SOURCE open any time;
 *   • CEILING snaps to whole dB, so −35 / −45 / −15 are exact;
 *   • steps 1–4 are the steady tone's numbers, step 5 the CLICK's — re-run
 *     here sample by sample on both routes and at every tempo the lane reaches.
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
const lower = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
const asList = <X,>(a: X | X[] | undefined): X[] => (a == null ? [] : Array.isArray(a) ? a : [a]);
const step = (id: string) => walk.steps.find((s) => s.id === id)!;
const tour = (id: string) => walk.tour.find((c) => c.id === id)!;
const hasPlaying = (r: Rule | undefined) => !!r && E.ruleLeaves(r).some((l: Rule) => 'state' in l && l.state === 'playing');

const CONFIGS = code('src/screens/lab/fxLabConfigs.tsx');
const LIM = CONFIGS.slice(CONFIGS.indexOf('const limiterConfig: FxLabConfig = {'), CONFIGS.indexOf('export const LimiterLabScreen'));
const SCREEN = code('src/screens/lab/FxLabScreen.tsx');

/** The page's controls by walk name (FxLabScreen fxWalkName: short ?? label). */
const PARAMS = [...LIM.matchAll(/label: '([^']+)'(?:, short: '([^']+)')?, paramId: P\.(\w+)/g)].map((m) => ({ name: lower(m[2] ?? m[1]), id: m[3] }));
const BEZEL = [...[...LIM.matchAll(/\{ k: '([A-Z]+)', paramId: P\.\w+/g)].map((m) => lower(m[1])), 'gr'];
/** What each control can reach, read from the source and pinned here. */
const REACH: Record<string, { min: number; max: number } | number[]> = {
  ceiling: { min: -45, max: -15 },
  rls: [30, 120, 500],
};
/** The defaults the page opens with (tempo: the CLICK's own 120 BPM). */
const START: State = { ceiling: -25, rls: 120, source: 'click', playing: false, tempo: 120 };
/** Every whole dB the CEILING fader can land on (snap: Math.round). */
const CEIL_GRID = [...Array(31).keys()].map((i) => -45 + i);
const IDS = ['limiter.sum', 'limiter.lower', 'limiter.raise', 'limiter.steady', 'limiter.hits'];
const WEB = { playing: 'On the web the effect audio can’t play, so ▶ is grayed here. The display still moves.' };

describe('0. the page, read from the source', () => {
  it('the Limiter controls by name, their chips, defaults, readouts and sources', () => {
    assert.deepEqual(PARAMS.map((p) => p.name), ['ceiling', 'rls']);
    assert.deepEqual(BEZEL, ['ceil', 'rls', 'gr']);
    assert.match(LIM, /\{ label: '−15 dB', value: -15 \},\s*\{ label: '−25 dB', value: -25 \},\s*\{ label: '−35 dB', value: -35 \},\s*\{ label: '−45 dB SQUASH', value: -45 \},\s*\],\s*initial: -25,/);
    assert.match(LIM, /fader: \{ min: -45, max: -15, snap: Math\.round,/);
    assert.match(LIM, /label: 'RELEASE', short: 'RLS'[\s\S]*?\{ label: '30 ms', value: 30 \},\s*\{ label: '120 ms', value: 120 \},\s*\{ label: '500 ms', value: 500 \},\s*\],\s*initial: 120,/);
    assert.match(LIM, /sources: \[srcClick\(120\), srcSine\(440\), SRC_PINK\]/);
    assert.match(CONFIGS, /const srcClick = \(bpm: number\) => \(\{ label: `CLICK \$\{bpm\}`/);
    assert.match(CONFIGS, /const srcSine = \(hz: number\) => \(\{ label: `SINE \$\{hz\} Hz`/);
    assert.match(CONFIGS, /const SRC_PINK = \{ label: 'PINK NOISE'/);
    assert.match(LIM, /pollGr: 'limiter',/);
    assert.doesNotMatch(LIM, /clickTempoMax/);
    // The CLICK's lane: half to twice its 120 BPM.
    assert.deepEqual(CT.clickTempoRange(120), { min: 60, max: 240 });
  });
  it('GR is measured live ("— dB" and an empty ladder while stopped); a MODEL value on a steady tone with sound off', () => {
    assert.match(SCREEN, /v: running \? `\$\{grDb\.toFixed\(1\)\} dB` : config\.pollGr === 'comp' && grModelDb != null \? `\$\{grModelDb\.toFixed\(1\)\} dB` : '— dB',/);
    assert.match(SCREEN, /grDb=\{running \? grDb : \(grModel \?\? 0\)\}/);
    assert.match(LIM, /grModel: \(v, src\) => \(src\.steadyPeakDb != null \? Math\.max\(0, src\.steadyPeakDb - v\[P\.ceilingDb\]\) : undefined\)/);
    assert.match(SCREEN, /silent: \{ v: `\$\{grModelDb\.toFixed\(1\)\} dB`, sub: 'MODEL' \}/);
  });
  it('no "not yet" keys here: the limiter has no ignoredBy, so the RLS and SOURCE rows open with sound on or off', () => {
    assert.doesNotMatch(LIM, /ignoredBy/);
  });
  it('the walk is registered for the Limiter lab', () => {
    assert.equal(fxWalkFor('limiter'), walk);
    assert.equal(walk.id, 'limiter.explore');
    assert.equal(walk.title, 'LIMITER LAB');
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
  for (const g of Object.keys(walk.glass ?? {})) s.add(`glass:${g}`);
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
    assert.equal(walk.steps.length, 5);
    walk.steps.forEach((s: Step, i: number) => {
      assert.equal(s.do, src[i].walkDo ?? src[i].do);
      assert.equal(s.notice, src[i].notice);
      assert.equal(s.why, src[i].why);
    });
    const ids = walk.steps.map((s: Step) => s.id);
    assert.deepEqual(ids, IDS);
    assert.equal(new Set(ids).size, ids.length);
  });
  it('the lab’s words (coordinator-approved 2026-11-30, rules 13 and 15: what to tap, what opens, the exact labels)', () => {
    assert.equal(step('limiter.sum').do, 'Tap SOURCE and pick SINE 440 Hz from its row of settings. Tap the play button at the top to play it. Then drag the CEILING slider to −35 dB.');
    assert.equal(step('limiter.lower').do, 'Drag the CEILING slider all the way down, to −45 dB.');
    assert.equal(step('limiter.raise').do, 'Drag the CEILING slider all the way up, to −15 dB.');
    assert.equal(step('limiter.steady').do, 'Drag the CEILING slider back down to −45 dB. Then tap RLS and pick 30 ms, 120 ms, then 500 ms.');
    assert.equal(step('limiter.hits').do, 'Keep CEILING at −45 dB. Tap SOURCE and pick CLICK 120, then tap RLS and pick 30 ms, then 500 ms.');
    // A DO that says "Keep …" carries it as `given`, shown only while true.
    assert.equal(step('limiter.hits').given, 'Keep CEILING at −45 dB.');
    assert.ok(step('limiter.hits').do.startsWith(step('limiter.hits').given!));
    assert.equal(step('limiter.sum').notice, 'GR stays at about 15 dB.');
    assert.equal(step('limiter.lower').notice, 'GR rises to about 25 dB.');
    assert.equal(step('limiter.raise').notice, 'GR reads 0.0.');
    assert.equal(step('limiter.steady').notice, 'GR barely changes on the steady tone.');
    assert.equal(step('limiter.hits').notice, 'At 30 ms, GR jumps up and drops back fast. At 500 ms it falls back so slowly that it never reaches 0.0 before the next hit.');
    // Age-13 pass (rule 34): the WHYs in everyday words.
    assert.deepEqual(walk.steps.map((s: Step) => s.why), [
      'The tone’s loudest point is −20 dBFS. That is 15 dB over the ceiling, so the limiter turns it down by that much.',
      'The ceiling is now 10 dB lower. So the tone’s peak sits 10 dB further over it, and GR grows by 10 dB.',
      'The tone’s loudest point is now under the ceiling, so it gets through untouched. With nothing over the ceiling, the limiter has nothing to do.',
      'RLS is how fast the limiter lets go after a peak. A steady tone stays at the same level, so the limiter never gets a moment to let go.',
      'A slow RLS keeps the sound turned down between hits. That is how heavy limiting makes the hits stand out less.',
    ]);
    // The RLS sequences follow the order the DO names them.
    const rlsSeq = (id: string) => (E.ruleLeaves(step(id).done as Rule) as { param?: string; eq?: number }[]).filter((r) => r.param === 'rls').map((r) => r.eq);
    assert.deepEqual(rlsSeq('limiter.steady'), [30, 120, 500]);
    assert.deepEqual(rlsSeq('limiter.hits'), [30, 500]);
  });
  it('every anchor names a real key, readout or spot on this page', () => {
    for (const s of walk.steps) for (const a of [...asList(s.anchor), ...asList(s.noticeAnchor)]) assert.ok(valid.has(a), `${s.id}: ${a}`);
    for (const c of walk.tour) for (const a of [...asList(c.anchor), ...(c.introduces ?? [])]) assert.ok(valid.has(a), `${c.id}: ${a}`);
    for (const a of walk.introduces) assert.ok(valid.has(a), a);
  });
  it('every DO step has a done rule; every value equals a real chip value exactly, or sits in the fader’s range', () => {
    const leaves = (s: Step) => [...E.ruleLeaves(s.done as Rule), ...(s.requires ?? []).flatMap((r) => E.ruleLeaves(r.rule)), ...(s.keep ?? []).flatMap((k) => E.ruleLeaves(k.rule))];
    for (const s of walk.steps) {
      assert.ok(s.done, `${s.id}: a DO with no done rule`);
      for (const r of leaves(s)) {
        if ('state' in r) {
          assert.ok(['playing', 'source'].includes(r.state), `${s.id}: ${r.state}`);
          if (r.state === 'source') assert.ok(['click', 'sine', 'pink'].includes(String(r.eq)), `${s.id}: source ${r.eq}`);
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
  it('CEILING: −35, −45 and −15 dB each accept exactly that one whole dB the fader lands on', () => {
    const accepts = (r: Rule) => CEIL_GRID.filter((v) => E.leafHolds(r, { ceiling: v }));
    const leaf = (id: string) => E.ruleLeaves(step(id).done as Rule).find((r: Rule) => 'param' in r && r.param === 'ceiling') as Rule;
    assert.deepEqual(accepts(leaf('limiter.sum')), [-35]);
    assert.deepEqual(accepts(leaf('limiter.lower')), [-45]);
    assert.deepEqual(accepts(leaf('limiter.raise')), [-15]);
    for (const id of ['limiter.steady', 'limiter.hits']) assert.deepEqual(accepts(leaf(id)), [-45], id);
  });
  it('no step waits on NEXT: every NOTICE is read on GR', () => {
    assert.deepEqual(walk.steps.filter((s) => s.needsSound).map((s) => s.id), []);
  });
});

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
  it('every minus sign is the page’s (U+2212), never a hyphen before a number', () => {
    for (const t of allTexts()) assert.doesNotMatch(t.text, /(^|[\s(])-\d/, `${t.id}: ${t.text}`);
  });
  it('glass boxes sit inside the display (0–1), measured from DynamicsFlow and the GR ladder beside it', () => {
    for (const [k, b] of Object.entries(walk.glass ?? {}) as [string, { x: number; y: number; w: number; h: number }][]) {
      assert.ok(b.x >= 0 && b.y >= 0 && b.w > 0 && b.h > 0 && b.x + b.w <= 1.0001 && b.y + b.h <= 1.0001, k);
    }
    assert.deepEqual(Object.keys(walk.glass!).sort(), ['gr', 'in', 'out']);
    const anim = code('src/screens/lab/fxAnim.tsx');
    const dyn = anim.slice(anim.indexOf('function DynamicsFlow('), anim.indexOf('function DynamicsFlow(') + 4000);
    assert.match(dyn, /const inX1 = stageX - 16;/);
    assert.match(dyn, /const outX0 = stageX \+ 10;/);
    assert.match(anim, /const STAGE_FRAC = 0\.42;/);
    // The ceiling's dashed guide runs over OUT (limiter), not IN.
    assert.match(anim, /const x0 = mode === 'limiter' \? outX0 : inX0;/);
    assert.match(anim, /model\.mode === 'compressor' \? 'COMP' : model\.mode === 'gate' \? 'GATE' : 'LIMIT'/);
    const g = walk.glass!;
    assert.ok(g.in.x + g.in.w <= 0.42 * (313 / 355) && g.out.x >= 0.42 * (313 / 355), 'IN left of the LIMIT bar, OUT right of it');
    assert.ok(g.out.x + g.out.w <= g.gr.x, 'OUT ends before the GR ladder');
    assert.match(SCREEN, /<GrLadder/);
  });
});

describe('3. tour: one card per thing on screen, in screen order', () => {
  const controlOf = (a: string) => (a === 'play' ? 'play' : a.replace(/^(key|lane|chip):/, ''));
  const LABEL: Record<string, RegExp> = { ceiling: /CEILING/, ceil: /CEIL\b/, rls: /RLS/, gr: /GR/, src: /SOURCE/, play: /play button/, display: /display/i };
  const word = (a: string) => LABEL[a === 'display' ? 'display' : controlOf(a.replace(/^bezel:/, ''))] ?? /$^/;
  it('every dock key, every readout and the display is introduced, each by a card that names it', () => {
    const need = ['display', 'play', 'lane:ceiling', 'key:ceiling', 'key:rls', 'key:src', ...BEZEL.map((b) => `bezel:${b}`)];
    assert.deepEqual([...walk.introduces].sort(), [...need].sort());
    for (const a of walk.introduces) {
      const ok = walk.tour.some((c) => (c.introduces ?? []).includes(a) && word(a).test(c.line));
      assert.ok(ok, `${a}: no card names it`);
    }
  });
  it('one card per dock control, in dock order, then ▶; never one card for the whole dock', () => {
    const cards = walk.tour.filter((c) => (c.introduces ?? []).some((a) => /^(key:|lane:|play$)/.test(a)));
    assert.deepEqual(cards.map((c) => controlOf((c.introduces ?? [])[0])), ['ceiling', 'rls', 'src', 'play']);
    assert.deepEqual(walk.tour.map((c) => c.id), ['display', 'readouts', 'ceiling', 'rls', 'src', 'play']);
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
  it('the connection: each control card lights its readout and the part of the display it changes', () => {
    const lit = (id: string) => asList(tour(id).anchor);
    assert.ok(lit('ceiling').includes('bezel:ceil' as never) && lit('ceiling').includes('glass:out' as never), 'CEILING → CEIL and the dashed lines on the OUT side');
    assert.ok(lit('rls').includes('bezel:rls' as never));
    for (const id of ['rls', 'play']) assert.ok(lit(id).includes('bezel:gr' as never) && lit(id).includes('glass:gr' as never), `${id} → GR and its ladder`);
    assert.ok(lit('src').includes('glass:in' as never), 'SOURCE → IN');
    for (const s of walk.steps) assert.ok(asList(s.anchor).some((a) => /^glass:/.test(a) || a === 'display'), `${s.id}: no part of the display`);
  });
  it('RATCHET: a NOTICE about GR lights GR and its ladder, and only what is visible while the card is up', () => {
    for (const s of walk.steps) {
      const n = asList(s.noticeAnchor ?? s.anchor);
      assert.ok(!n.some((a) => a.startsWith('well:')), `${s.id}: a LAB NOTES part sits under the card`);
      if (/\bGR\b/.test(s.notice)) assert.deepEqual([...n].sort(), ['bezel:gr', 'glass:gr'], s.id);
    }
    // No NOTICE or DO points at LAB NOTES (DESIGNED RESPONSE, a caption, a chart).
    for (const s of walk.steps) assert.doesNotMatch(`${s.do} ${s.notice}`, /DESIGNED RESPONSE|LAB NOTES|curve|caption/i, s.id);
  });
  it('touch lights: ▶ and the source light their own key and what they change', () => {
    assert.equal(TO.paramControl(walk, 'source'), 'src');
    assert.equal(TO.paramControl(walk, 'playing'), 'play');
    assert.equal(TO.paramControl(walk, 'tempo'), 'src');
    for (const c of ['lane:ceiling', 'key:ceiling', 'key:rls', 'key:src', 'play']) {
      assert.ok(TO.watchSpots(walk, c).some((a: string) => /^(glass:|bezel:)/.test(a)), `${c}: no watch spot`);
    }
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
    src: /SOURCE|CLICK 120|SINE 440 Hz|PINK NOISE/, play: /play button|\bPlay\b/, guideMe: /GUIDE ME/, info: /ⓘ/,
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
  it('the tour cards pulse their own key; the steps pulse in word order (▶ joins only as a precondition on steps 2–5)', () => {
    for (const c of walk.tour.filter((x) => x.id !== 'display' && x.id !== 'readouts')) assert.deepEqual(c.tapTargets, (c.introduces ?? []).slice(0, 1), c.id);
    assert.deepEqual(step('limiter.sum').tapTargets, ['key:src', 'chip:src', 'play', 'lane:ceiling']);
    assert.deepEqual(step('limiter.lower').tapTargets, ['lane:ceiling']);
    assert.deepEqual(step('limiter.raise').tapTargets, ['lane:ceiling']);
    assert.deepEqual(step('limiter.steady').tapTargets, ['lane:ceiling', 'key:rls', 'chip:rls']);
    assert.deepEqual(step('limiter.hits').tapTargets, ['lane:ceiling', 'key:src', 'chip:src', 'key:rls', 'chip:rls']);
  });
  /** What the card pulses now (the host: cardTapTargets, the done rule, keeps + the asks' rules). */
  const now = (id: string, st: State, tray: string | null = null, blocked?: Record<string, string>) => {
    const s = step(id);
    const state = { ...START, ...st };
    const view = { kind: 'do', at: 0, step: s, n: IDS.indexOf(id) + 1 } as Parameters<typeof TT.cardTapTargets>[1];
    const { restore, doNow } = RQ.cardAsks(view, state, blocked);
    const keep = [...(s.keep ?? []).map((k) => k.rule), ...(restore?.rules ?? []), ...(doNow?.rules ?? [])];
    return TT.pulseTargets(TT.cardTapTargets(walk, view, state, blocked), { walk, rule: s.done, keep, state, used: new Set<string>(), tray, blocked }, () => true);
  };
  it('the pulse walks the card one target at a time: a broken precondition first, then the words’ own', () => {
    // Step 1 from the opening settings (CLICK, stopped, −25): SOURCE → its chip → ▶ → the slider.
    assert.deepEqual(now('limiter.sum', {}), ['key:src']);
    assert.deepEqual(now('limiter.sum', {}, 'src'), ['chip:src']);
    assert.deepEqual(now('limiter.sum', { source: 'sine' }), ['play']);
    assert.deepEqual(now('limiter.sum', { source: 'sine', playing: true }), ['lane:ceiling']);
    // Step 2 stopped: ▶ first (the precondition), then the slider.
    assert.deepEqual(now('limiter.lower', { source: 'sine', ceiling: -35 }), ['play']);
    assert.deepEqual(now('limiter.lower', { source: 'sine', ceiling: -35, playing: true }), ['lane:ceiling']);
    // On PINK NOISE: SOURCE first.
    assert.deepEqual(now('limiter.raise', { source: 'pink', playing: true, ceiling: -45 }), ['key:src']);
    // Step 4: the slider, then RLS, then its chip.
    assert.deepEqual(now('limiter.steady', { source: 'sine', playing: true, ceiling: -15 }), ['lane:ceiling']);
    assert.deepEqual(now('limiter.steady', { source: 'sine', playing: true, ceiling: -45 }), ['key:rls']);
    assert.deepEqual(now('limiter.steady', { source: 'sine', playing: true, ceiling: -45 }, 'rls'), ['chip:rls']);
    // The web: a grayed ▶ never pulses.
    assert.deepEqual(now('limiter.lower', { source: 'sine', ceiling: -35 }, null, WEB), ['lane:ceiling']);
    assert.deepEqual(now('limiter.hits', { source: 'sine', ceiling: -45, rls: 500 }, null, WEB), ['key:src']);
    assert.deepEqual(now('limiter.hits', { source: 'sine', ceiling: -40, rls: 500 }, null, WEB), ['lane:ceiling'], 'CEILING off: its keep leads');
  });
});

describe('5. the text is always true for what is on screen', () => {
  it('every step and card declares what its NOTICE / line needs (an empty list = checked, needs nothing)', () => {
    for (const s of walk.steps) assert.ok(Array.isArray(s.requires), s.id);
    for (const c of walk.tour) assert.ok(Array.isArray(c.requires), c.id);
  });
  const has = (s: Step, rule: object) => (s.requires ?? []).some((r) => JSON.stringify(r.rule) === JSON.stringify(rule));
  it('RATCHET: every NOTICE that reads GR needs ▶ and its source; ▶ is the task on step 1 only, a precondition after', () => {
    for (const s of walk.steps) {
      if (!/\bGR\b/.test(s.notice)) continue;
      assert.ok(has(s, { state: 'playing' }), `${s.id}: GR reads "— dB" while stopped`);
      assert.ok(has(s, { state: 'source', eq: 'sine' }) || has(s, { state: 'source', eq: 'click' }), `${s.id}: the GR numbers are one source's`);
      assert.ok(hasPlaying(F.stepRule(s)), `${s.id}: the step counts only while the sound plays`);
    }
    assert.equal(walk.steps.filter((s) => /\bGR\b/.test(s.notice)).length, 5);
    assert.ok(hasPlaying(step('limiter.sum').done), 'step 1’s DO says "tap ▶"');
    for (const id of IDS.slice(1)) assert.ok(!hasPlaying(step(id).done), `${id}: ▶ in requires only (Show me stays)`);
  });
  it('the GR numbers’ conditions: steps 1–4 on SINE 440 Hz, step 5 on the CLICK; −35, then −45 for steps 4–5', () => {
    for (const id of IDS.slice(0, 4)) assert.ok(has(step(id), { state: 'source', eq: 'sine' }), id);
    assert.ok(has(step('limiter.hits'), { state: 'source', eq: 'click' }));
    assert.ok(has(step('limiter.sum'), { param: 'ceiling', near: -35, tol: 0.5 }));
    for (const id of ['limiter.steady', 'limiter.hits']) assert.ok(has(step(id), { param: 'ceiling', near: -45, tol: 0.5 }), id);
  });
  it('RATCHET: a step’s `requires` never names a value the NEXT step’s DO changes, unless the engine drops it in the hand-off', () => {
    for (let i = 0; i + 1 < walk.steps.length; i++) {
      const s = walk.steps[i];
      const nx = walk.steps[i + 1];
      for (const r of s.requires ?? []) {
        const breaks = RQ.nextTaskBreaks(r, nx);
        const view = { kind: 'do', at: 0, step: nx, n: i + 2, notice: { step: s, n: i + 1, done: true } } as Parameters<typeof RQ.noticeRequires>[0];
        if (breaks) assert.ok(!RQ.noticeRequires(view).includes(r), `${s.id}: ${r.restore}`);
      }
    }
    // Step 4 → 5: SINE is dropped from step 4's NOTICE while step 5 picks CLICK.
    const view = { kind: 'do', at: 0, step: step('limiter.hits'), n: 5, notice: { step: step('limiter.steady'), n: 4, done: true } } as Parameters<typeof RQ.noticeRequires>[0];
    assert.ok(!RQ.noticeRequires(view).some((r) => JSON.stringify(r.rule) === '{"state":"source","eq":"sine"}'));
  });
  it('THE DISPLAY and CEILING cards on SINE: their restore line; the readouts card needs nothing', () => {
    for (const id of ['display', 'ceiling']) {
      const card = tour(id);
      assert.equal(RQ.viewRestore({ kind: 'tour', at: 1, card, first: false }, START), null, id);
      const r = RQ.viewRestore({ kind: 'tour', at: 1, card, first: false }, { ...START, source: 'sine' });
      assert.ok(r, id);
      assert.deepEqual(r.lines, ['This source is steady, not single hits. Tap SOURCE and pick CLICK 120 to see the top of each hit stop at the ceiling.']);
      assert.deepEqual(r.tap, ['key:src', 'chip:src']);
    }
    assert.equal(RQ.viewRestore({ kind: 'tour', at: 2, card: tour('readouts'), first: false }, { ...START, source: 'pink' }), null);
  });
  it('the "First, …" lines, in order: SINE, then ▶, then a kept value; with all met, the DO alone', () => {
    const lower2 = RQ.stepDoNow(step('limiter.lower'), { ...START, ceiling: -35 });
    assert.deepEqual(lower2.lead, [
      'First, tap SOURCE and pick SINE 440 Hz (hertz). These GR (GAIN REDUCTION) numbers are for the steady tone.',
      'Then tap the play button at the top to play. GR (GAIN REDUCTION) is measured only while the sound plays.',
    ]);
    assert.deepEqual(lower2.tap, ['key:src', 'chip:src', 'play']);
    assert.deepEqual(RQ.stepDoNow(step('limiter.lower'), { ...START, source: 'sine', playing: true }).lead, []);
    // Step 5: ▶ (a precondition), then CEILING −45 (a keep); CLICK is the task itself.
    const hits = RQ.stepDoNow(step('limiter.hits'), { ...START, source: 'sine', ceiling: -40, rls: 500 });
    assert.deepEqual(hits.lead, ['First, tap the play button at the top to play. GR (GAIN REDUCTION) is measured only while the sound plays.', 'Then drag the CEILING slider to −45 dB.']);
    // CEILING off: "Keep CEILING …" is left out (never "keep" a value not there).
    assert.equal(hits.text, 'Tap SOURCE and pick CLICK 120, then tap RLS and pick 30 ms, then 500 ms.');
    const held = RQ.stepDoNow(step('limiter.hits'), { ...START, source: 'sine', ceiling: -45, rls: 500, playing: true });
    assert.deepEqual(held.lead, []);
    assert.equal(held.text, step('limiter.hits').do);
    // Step 1: nothing leads — every value it needs is its own task.
    assert.deepEqual(RQ.stepDoNow(step('limiter.sum'), START).lead, []);
    // The web: the grayed ▶ is never asked for (the blocked line says why, once).
    assert.deepEqual(RQ.stepDoNow(step('limiter.lower'), { ...START, source: 'sine' }, { blocked: WEB }).lead, []);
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

describe('6. the whole walk, done as a student does it', () => {
  const items = F.walkItems(walk);
  const first = items.findIndex((it: { kind: string }) => it.kind === 'step');
  const at = (id: string) => items.findIndex((it: { kind: string; step?: { id: string } }) => it.kind === 'step' && it.step?.id === id);
  type V = { kind: string; n?: number };
  it('each step completes from where the one before leaves it, in order, then Free play', () => {
    let s: State = { ...START };
    const r = F.createWalkRunner(walk, s, first);
    const go = (o: State) => {
      s = { ...s, ...o };
      r.setState(s);
    };
    const n = () => (r.view() as V).n;
    assert.equal(n(), 1);
    go({ source: 'sine' });
    go({ playing: true });
    assert.equal(n(), 1, 'CEILING still at −25');
    go({ ceiling: -35 });
    assert.equal(n(), 2);
    go({ ceiling: -45 });
    assert.equal(n(), 3);
    go({ ceiling: -15 });
    assert.equal(n(), 4);
    go({ rls: 500 });
    go({ rls: 30 });
    go({ rls: 120 });
    go({ rls: 500 });
    assert.equal(n(), 4, 'RLS stepped before CEILING came back to −45');
    go({ ceiling: -45 });
    go({ rls: 30 });
    go({ rls: 120 });
    go({ rls: 500 });
    assert.equal(n(), 5);
    go({ rls: 30 });
    go({ rls: 500 });
    assert.equal(n(), 5, 'still on SINE');
    go({ source: 'click' });
    go({ rls: 30 });
    go({ rls: 500 });
    assert.equal((r.view() as V).kind, 'free');
  });
  it('stopped, nothing counts: ▶ holds every step, though only step 1 asks for it as its task', () => {
    for (const id of IDS.slice(1)) {
      const st = step(id);
      let s: State = { ...START, source: id === 'limiter.hits' ? 'sine' : 'sine', ceiling: -35, rls: 120 };
      const r = F.createWalkRunner(walk, s, at(id));
      const n0 = (r.view() as V).n;
      for (const [k, v] of (function* moves(rule: Rule): Generator<[string, number | string | boolean]> {
        if ('all' in rule) {
          for (const x of rule.all) if (!('seq' in x)) yield* moves(x);
          for (const x of rule.all) if ('seq' in x) yield* moves(x);
        } else if ('seq' in rule) for (const x of rule.seq) yield* moves(x);
        else if ('param' in rule) yield [rule.param, 'eq' in rule ? rule.eq : 'near' in rule ? rule.near : 0];
        else if ('state' in rule) yield [rule.state, rule.eq ?? true];
      })(st.done as Rule)) {
        s = { ...s, [k]: v };
        r.setState(s);
      }
      assert.equal((r.view() as V).n, n0, `${id}: done while stopped`);
      s = { ...s, playing: true };
      r.setState(s);
      // A sequence never advanced while ▶ was off (engine H2): it is done again, now playing.
      if (JSON.stringify(st.done).includes('"seq"')) {
        for (const leaf of E.ruleLeaves(st.done as Rule) as { param?: string; eq?: number }[]) {
          if (leaf.param === 'rls') {
            s = { ...s, rls: leaf.eq! };
            r.setState(s);
          }
        }
      }
      assert.notEqual((r.view() as V).n, n0, `${id}: ▶ completes it`);
    }
  });
  it('step 2: the slider is judged on release, then the 1 s beat', () => {
    let s: State = { ...START, source: 'sine', playing: true, ceiling: -35 };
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
  it('the web (▶ grayed): every step has a blocked reason (done + requires), so NEXT stands in; no Tour card does', () => {
    for (const s of walk.steps) assert.equal(RQ.stepBlockedReason(s, WEB), WEB.playing, s.id);
  });
  it('Show me: on steps 2–5 (their done rules are all settable, the CLICK pick included through the page’s source setter); never on step 1, whose task is ▶', () => {
    const setters = Object.fromEntries([...PARAMS.map((p) => p.name), 'source'].map((n) => [n, { set: () => {} }]));
    assert.deepEqual(walk.steps.filter((s) => s.done && E.ruleShowable(s.done, setters)).map((s) => s.id), IDS.slice(1));
  });
});

describe('7. words: every instruction names what to tap, what opens, what to pick, exactly as drawn', () => {
  /** Every option label the Limiter page draws. */
  const LABELS = new Set<string>([...LIM.matchAll(/\{ label: '([^']+)', value:/g)].map((m) => m[1]));
  LABELS.add('CLICK 120');
  LABELS.add('SINE 440 Hz');
  LABELS.add('PINK NOISE');
  /** Option-like words in an instruction. */
  const quoted = (t: string): string[] => [...t.matchAll(/−45 dB SQUASH|CLICK \d+|SINE \d+ Hz|PINK NOISE|\b\d+ ms\b/g)].map((m) => m[0]);
  const texts = () => [
    ...walk.tour.map((c) => ({ id: `tour.${c.id}`, text: c.line, tray: ['rls', 'src'].includes(c.id) })),
    ...walk.tour.flatMap((c) => (c.requires ?? []).map((r) => ({ id: `tour.${c.id}.restore`, text: r.restore, tray: false }))),
    ...walk.steps.map((s) => ({ id: s.id, text: [...(s.keep ?? []).map((k) => k.hint), s.do].join(' '), tray: false })),
    ...walk.steps.flatMap((s) => (s.requires ?? []).map((r) => ({ id: `${s.id}.restore`, text: r.restore, tray: false }))),
  ];
  it('RATCHET: a tour card that opens a row says so, and says what to pick — every chip', () => {
    for (const t of texts().filter((x) => x.tray)) {
      assert.match(t.text, /\bA row of settings opens\b/, `${t.id}: does not say what opens`);
      // Age-13 pass (rule 34): "A row of settings opens. Pick …" is two sentences, so Pick may lead one.
      assert.match(t.text, /\b[Pp]ick\b/, `${t.id}: does not say what to pick`);
    }
    assert.match(tour('rls').line, /Pick 30 ms, 120 ms or 500 ms/);
    assert.match(tour('src').line, /Pick CLICK 120, SINE 440 Hz \(hertz\) or PINK NOISE/);
  });
  it('RATCHET: every option label quoted is drawn on the page, character for character', () => {
    // "30, 120 and 500 ms" (step 4) names the RLS values in one list.
    for (const t of texts()) for (const q of quoted(t.text)) assert.ok(LABELS.has(q), `${t.id}: "${q}" is not a label on the page`);
    for (const l of ['30 ms', '120 ms', '500 ms', '−45 dB SQUASH']) assert.ok(LABELS.has(l), l);
  });
  it('action → result: the instruction, then what changes and where to look', () => {
    for (const c of walk.tour.filter((x) => ['ceiling', 'rls', 'src'].includes(x.id))) {
      assert.ok(c.line.split(/(?<=[.:])\s+/).length >= 2, `${c.id}: the result is its own clause`);
      assert.match(c.line, /OUT|IN|\bGR\b/, `${c.id}: says where to look`);
    }
    assert.match(tour('ceiling').line, /Drag the slider/);
  });
  it('the effect described accurately: a limiter caps peaks at the ceiling; under it, the sound passes', () => {
    assert.match(walk.walkIntro!.learn, /keeps the loudest moments under a set level and leaves the rest alone/);
    assert.match(tour('ceiling').line, /the level the output must not pass/);
    assert.match(tour('display').line, /amber dashed lines mark the ceiling\. A dotted outline shows the hit before the limiter\./);
    assert.match(tour('readouts').line, /GR is how far the limiter turns the sound down right now, while the sound plays\./);
    assert.match(tour('rls').line, /how fast the limiter lets go after a peak/);
    // Stopped, the GR cell reads "— dB", or on SINE with sound off a MODEL value (seen on the web preview): the card says both.
    assert.match(tour('play').line, /GR is measured only while it plays\. Stopped, it reads — dB or MODEL\./);
  });
});

describe('8. the opening card, abbreviations, done lines', () => {
  const PARTS = /[▸▶ⓘ■]|\b(IN|OUT|CEILING|CEIL|RLS|GR|SOURCE|CLICK|SINE|PINK|SQUASH|GUIDE ME|LAB NOTES)\b/;
  it('RATCHET: the opening card calms: learn ≤ 90 characters, two sentences, no control or screen-part names', () => {
    const { learn, next } = walk.walkIntro!;
    assert.ok(learn.length <= 90, `${learn.length}`);
    assert.equal(`${learn} ${next}`.split(/(?<=[.!?])\s+/).filter((x) => x.trim()).length, 2);
    assert.doesNotMatch(`${learn} ${next}`, PARTS);
    assert.doesNotMatch(`${learn} ${next}`, /\byour\b/i);
    assert.match(next, /^You’ll set the limit yourself/);
  });
  const map = walk.abbreviations ?? {};
  const TOKEN: Record<string, RegExp> = {
    CEIL: /\bCEIL\b/, RLS: /\bRLS\b/, GR: /\bGR\b/, dB: /\bdB\b/, dBFS: /\bdBFS\b/, ms: /\d\s?ms\b/, Hz: /\bHz\b/, BPM: /\bBPM\b/,
  };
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
  it('the map', () => {
    assert.deepEqual(map, {
      CEIL: 'CEILING',
      RLS: 'RELEASE',
      GR: 'GAIN REDUCTION',
      dB: 'decibels',
      dBFS: 'decibels relative to full scale',
      ms: 'milliseconds',
      Hz: 'hertz',
      BPM: 'beats per minute',
    });
  });
  it('RATCHET: the first card that uses each short form writes it out; a line that can show any time does too', () => {
    for (const abbr of Object.keys(map)) {
      const first = inOrder().find((t) => TOKEN[abbr].test(t.text));
      if (first) assert.ok(explained(first.text, abbr), `${abbr} first appears on ${first.id} without (${map[abbr]})`);
    }
    for (const t of anyTime()) for (const abbr of Object.keys(map)) if (TOKEN[abbr].test(t.text)) assert.ok(explained(t.text, abbr), `${t.id}: ${abbr} not written out`);
  });
  it('RATCHET: every ALL-CAPS short word (2–5 letters) is a plain word or an on-screen label, or it is in the map', () => {
    const KNOWN = new Set(['IN', 'OUT', 'LIMIT', 'MODEL', 'CLICK', 'SINE', 'PINK', 'NOISE', 'LAB', 'NOTES', 'GUIDE', 'ME', 'STEP', 'BY', 'TEMPO', 'GAIN']);
    const unknown = new Set<string>();
    for (const t of [...inOrder(), ...anyTime()]) for (const m of t.text.matchAll(/\b[A-Z]{2,5}\b/g)) if (!KNOWN.has(m[0]) && !(m[0] in map)) unknown.add(m[0]);
    assert.deepEqual([...unknown], []);
  });
  it('RATCHET: every step says what the student did: ≤ 60 characters, "You …", the exact labels', () => {
    for (const s of walk.steps) {
      assert.ok(s.doneLine && s.doneLine.length <= SG.DONE_LINE_MAX, `${s.id}: ${s.doneLine?.length}`);
      assert.match(s.doneLine!, /^You /, s.id);
    }
    assert.equal(step('limiter.steady').doneLine, 'You tried RLS at 30, 120 and 500 ms.');
  });
});

// ── Sample-level re-run of the engine (Effects.hpp DynamicsEffect LimiterMode) ──
// The same law test/screenGuide_limiter_20261031.test.ts pins against the
// engine source: a peak detector, attack forced to 0.1 ms, GR = env dB − ceiling.
const FS = 48000;
const onePole = (ms: number) => 1 - Math.exp(-1 / (0.001 * Math.max(ms, 0.01) * FS));
const highpass = (f0: number) => {
  const w = 2 * Math.PI * f0, K = 2 * FS, K2 = K * K, A1 = w / Math.SQRT1_2, A0 = w * w, a0 = K2 + A1 * K + A0;
  const c = { b0: K2 / a0, b1: (-2 * K2) / a0, b2: K2 / a0, a1: (2 * A0 - 2 * K2) / a0, a2: (K2 - A1 * K + A0) / a0 };
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return (x: number) => { const y = c.b0 * x + c.b1 * x1 + c.b2 * x2 - c.a1 * y1 - c.a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
};
const grOf = (src: (i: number) => number, ceil: number, rel: number, speaker: boolean) => {
  const hp = speaker ? highpass(150) : (x: number) => x;
  let env = 0;
  const aA = onePole(0.1), aR = onePole(rel);
  let mn = Infinity, mx = -Infinity;
  const polls: number[] = [];
  for (let i = 0; i < FS * 5; i++) {
    const ax = Math.abs(hp(src(i)));
    env += (ax > env ? aA : aR) * (ax - env);
    const gr = Math.max(0, 20 * Math.log10(env + 1e-9) - ceil);
    if (i >= FS * 2) { mn = Math.min(mn, gr); mx = Math.max(mx, gr); if (i % (FS * 0.05) === 0) polls.push(gr); }
  }
  return { mn, mx, zeroShare: polls.filter((p) => p < 0.05).length / polls.length };
};
const sine = (i: number) => 0.1 * Math.sin((2 * Math.PI * 440 * i) / FS);
const click = (bpm: number) => (i: number) => {
  const t = (i / FS) % (60 / bpm);
  return t < 0.005 ? 0.1 * 0.5 * (1 - Math.cos((2 * Math.PI * t) / 0.005)) * Math.sin(2 * Math.PI * 1000 * t) : 0;
};

describe('9. every NOTICE number holds where the walk requires it (both routes)', () => {
  it('the inputs: −20 dBFS sources and the engine’s 0.1 ms limiter attack', () => {
    assert.match(SCREEN, /const GEN_LEVEL_DB = -20;/);
    assert.match(code('modules/ape-dsp/ios/core/Effects.hpp'), /fx::onePole\(mode_ == LimiterMode \? 0\.1 : attackMs_\.load\(\), fs_\)/);
  });
  for (const speaker of [false, true]) {
    const route = speaker ? 'phone speaker' : 'headphones';
    it(`steps 1–4 on SINE 440 Hz (${route}): −35 about 15, −45 about 25, −15 0.0; at −45 RLS barely changes GR`, () => {
      const g35 = grOf(sine, -35, 120, speaker);
      assert.equal(Math.round(g35.mn), 15);
      assert.equal(Math.round(g35.mx), 15);
      const g45 = grOf(sine, -45, 120, speaker);
      assert.equal(Math.round(g45.mn), 25);
      assert.equal(+grOf(sine, -15, 120, speaker).mx.toFixed(1), 0);
      const byRls = [30, 120, 500].map((r) => grOf(sine, -45, r, speaker));
      assert.ok(Math.max(...byRls.map((g) => g.mx)) - Math.min(...byRls.map((g) => g.mn)) < 0.5, 'barely changes');
    });
    it(`step 5 on the CLICK at −45 dB (${route}), at every tempo the lane reaches: RLS 30 flicks and is gone, RLS 500 never reaches 0.0`, () => {
      const { min, max } = CT.clickTempoRange(120);
      for (const bpm of [min, 90, 120, 180, max]) {
        const fast = grOf(click(bpm), -45, 30, speaker);
        assert.ok(fast.mx > 20 && fast.zeroShare > 0.7, `${bpm} BPM RLS 30: peak ${fast.mx.toFixed(1)}, 0.0 share ${fast.zeroShare.toFixed(2)}`);
        const slow = grOf(click(bpm), -45, 500, speaker);
        assert.ok(slow.mn > 5, `${bpm} BPM RLS 500: low ${slow.mn.toFixed(1)}`);
      }
      // Why step 5 needs exactly −45: at −35 and the slowest tempo, RLS 500 does reach 0.0.
      assert.ok(grOf(click(min), -35, 500, speaker).mn < 0.05);
    });
  }
});
