/**
 * Guided walkthrough, WAVE 1 batch B: the STEREO IMAGING lab's EXPLORE walk
 * (src/screens/lab/walks/stereoWalk.ts), pinned to the builder guide Part 2H
 * and docs/walkthrough/CALLOUT_RULEBOOK.md, plus what is special to this lab:
 *   • the display draws L (amber) and R (blue): M/S (MID/SIDE), L (left) and
 *     R (right) are written out on first use (owner's brief 2026-11-30);
 *   • BASS is LOCKED (key grayed, readout "—") while MONO CHECK is ON or
 *     WIDTH is 0 %: a card that asks for BASS asks for those first;
 *   • the OUT traces' law (fxAnim StereoFlow) decides every "one line /
 *     pull apart / flat" claim: PAN, MONO CHECK and WIDTH requirements;
 *   • `source` reads 'pink' for both PINK NOISE · STEREO and · MONO, so the
 *     walk reads the page's `monoSource` and `srcHz` (engine fix 2026-11-30).
 * The test pins the lab's CURRENT words (content.ts stereo.steps).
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

const { STEREO_WALK } = await import('../src/screens/lab/walks/stereoWalk.ts');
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

const walk = STEREO_WALK!;
type Walk = typeof walk;
type Step = Walk['steps'][number];
type Rule = NonNullable<Step['done']>;
type State = Record<string, number | string | boolean>;
const lower = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
const asList = <X,>(a: X | X[] | undefined): X[] => (a == null ? [] : Array.isArray(a) ? a : [a]);
const step = (id: string) => walk.steps.find((s) => s.id === id)!;

const CONFIGS = code('src/screens/lab/fxLabConfigs.tsx');
const STEREO = CONFIGS.slice(CONFIGS.indexOf('const stereoConfig: FxLabConfig = {'), CONFIGS.indexOf('export const StereoLabScreen'));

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
/** The width fader snaps to 5 % (fxLabConfigs: Math.round(v / 5) * 5). */
const WIDTH_GRID = [...Array(41).keys()].map((i) => i * 5);
/** The defaults the page opens with (web preview: engine 10 sources, PINK NOISE · STEREO first). */
const START: State = { width: 100, pan: 0, bass: 0, monocheck: 0, source: 'pink', monoSource: false, srcHz: 0, playing: false, tempo: 0 };
const MONO: State = { source: 'pink', monoSource: true, srcHz: 0 };
const ST_PINK: State = { source: 'pink', monoSource: false, srcHz: 0 };
const ST_SINE: State = { source: 'sine', monoSource: false, srcHz: 440 };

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
    // BASS is ignored (LOCKED, "—") with MONO CHECK on or WIDTH 0 %.
    assert.match(STEREO, /paramId === P\.bassMonoHz && \(v\[P\.monoFold\] > 0\.5 \|\| v\[P\.widthPct\] === 0\)/);
  });
  it('the walk is registered for the Stereo lab', () => {
    assert.equal(fxWalkFor('stereo'), walk);
    assert.equal(walk.id, 'stereo.explore');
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

describe('1. content', () => {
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
  it('the lab’s CURRENT words (pinned: a content.ts change updates these with it)', () => {
    const src = LAB_LESSONS.stereo.steps ?? [];
    assert.deepEqual(
      src.map((s: { do: string }) => s.do),
      [
        'Tap the play button at the top to play. Then drag the WIDTH slider all the way down, to 0%.',
        'Slide WIDTH to 100%, then to 200%.',
        'WIDTH is already at 200%, as its readout shows. Tap MONO CHECK and pick ON.',
        'Tap MONO CHECK and pick OFF. Then tap PAN and pick L.',
        'Tap PAN and pick CENTER, then tap SOURCE and pick PINK NOISE · MONO. Then drag the WIDTH slider down.',
        'Tap SOURCE and pick PINK NOISE · STEREO. Then tap BASS and pick 120 Hz.',
      ],
    );
    // Coordinator-approved 2026-11-30: each NOTICE leads with what is visible
    // while the card is up (OUT, the note under IN); LAB NOTES only echoes it.
    assert.equal(src[0].notice, 'On the OUT side the two lines become one. DESIGNED RESPONSE in LAB NOTES shows the same. Its goniometer (a picture of L against R) draws a straight up-and-down line, and CORRELATION reads +1.00.');
    assert.equal(src[1].notice, 'On the OUT side the two lines pull apart and grow. DESIGNED RESPONSE in LAB NOTES shows the same. CORRELATION drops to +0.45, then −0.20, and the goniometer’s line spreads sideways.');
    assert.equal(src[5].notice, 'The BASS readout shows 120 Hz. The note under IN reads TONE 440 Hz: NO CHANGE, since the drawn tone is above 120 Hz. Below about 120 Hz, the noise is now the same on both sides.');
    for (const st of src) assert.doesNotMatch(st.do, /LAB NOTES/, 'a DO never sends the student under the card');
    for (const st of src.slice(0, 2)) assert.match(st.notice, /^On the OUT side /, 'the visible change comes first');
  });
  it('every anchor names a real key, readout or spot on this page', () => {
    for (const s of walk.steps) for (const a of [...asList(s.anchor), ...asList(s.noticeAnchor)]) assert.ok(valid.has(a), `${s.id}: ${a}`);
    for (const c of walk.tour) for (const a of [...asList(c.anchor), ...(c.introduces ?? [])]) assert.ok(valid.has(a), `${c.id}: ${a}`);
    for (const a of walk.introduces) assert.ok(valid.has(a), a);
  });
  it('every DO step has a done rule; every value equals a real chip value exactly, or lands on the WIDTH fader’s 5 % grid', () => {
    for (const s of walk.steps) {
      assert.ok(s.done, `${s.id}: a DO with no done rule`);
      for (const r of E.ruleLeaves(s.done as Rule)) {
        if ('state' in r) {
          assert.ok(['playing', 'source'].includes(r.state), `${s.id}: ${r.state}`);
          if (r.state === 'source') assert.ok(['pink', 'sine'].includes(String(r.eq)), `${s.id}: source ${r.eq}`);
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
          assert.ok(WIDTH_GRID.some((v) => E.leafHolds(r, { width: v })), `${s.id}: no WIDTH value can pass ${JSON.stringify(r)}`);
          for (const v of ['near', 'min', 'max', 'show'].map((k) => (r as Record<string, unknown>)[k]).filter((v): v is number => typeof v === 'number')) {
            assert.ok(v >= reach.min && v <= reach.max, `${s.id}: ${r.param} ${v} outside ${reach.min}–${reach.max}`);
          }
        }
      }
    }
  });
  it('WIDTH: "0%", "100%" and "200%" each accept exactly the one value the readout shows', () => {
    const accepts = (r: Rule) => WIDTH_GRID.filter((v) => E.leafHolds(r, { width: v }));
    const zero = E.ruleLeaves(step('stereo.mono').done as Rule).find((r: Rule) => 'param' in r && r.param === 'width') as Rule;
    assert.deepEqual(accepts(zero), [0]);
    const [hundred, twoHundred] = (step('stereo.widen').done as { seq: Rule[] }).seq;
    assert.deepEqual(accepts(hundred), [100]);
    assert.deepEqual(accepts(twoHundred), [200]);
    const at200 = E.ruleLeaves(step('stereo.fold').done as Rule).find((r: Rule) => 'param' in r && r.param === 'width') as Rule;
    assert.deepEqual(accepts(at200), [200]);
  });
  it('no step waits on NEXT: every NOTICE here is also drawn on the display or a readout', () => {
    for (const s of walk.steps) assert.equal(s.needsSound, undefined, s.id);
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
  it('the walk’s own lines never send the student to LAB NOTES (it sits under the card)', () => {
    for (const t of allTexts().filter((x) => !/\.(do|notice|why)$/.test(x.id))) {
      assert.doesNotMatch(t.text, /LAB NOTES|DESIGNED RESPONSE|goniometer|CORRELATION/i, t.id);
    }
    for (const s of walk.steps) for (const a of [...asList(s.anchor), ...asList(s.noticeAnchor)]) assert.doesNotMatch(a, /^well:/, s.id);
  });
  it('glass boxes sit inside the display (0–1); IN, OUT and the note are measured from StereoFlow / FlowScene', () => {
    for (const [k, b] of Object.entries(walk.glass ?? {}) as [string, { x: number; y: number; w: number; h: number }][]) {
      assert.ok(b.x >= 0 && b.y >= 0 && b.w > 0 && b.h > 0 && b.x + b.w <= 1.0001 && b.y + b.h <= 1.0001, k);
    }
    const anim = code('src/screens/lab/fxAnim.tsx');
    assert.match(anim, /const STAGE_FRAC = 0\.42;/);
    assert.match(anim, /const FLOW_H = 118;/);
    // The note sits bottom-left (FlowScene: left 8, bottom 3), under IN.
    assert.match(anim, /flowStyles\.note, \{ fontSize: 10 \* ts, left: 8 \* ts, bottom: 3 \* ts \}/);
    const sf = anim.slice(anim.indexOf('function StereoFlow('), anim.indexOf('function FlowBody('));
    assert.match(sf, /note=\{bassOn \? 'TONE 440 Hz: NO CHANGE' : stereoIn \? 'STEREO TEST TONE · L ≠ R' : flavor === 'phase' && srcIsNoise \? 'PART OF THE NOISE · L = R' : 'SAME TONE IN L AND R'\}/);
    const g = walk.glass!;
    assert.ok(g.in.x + g.in.w <= 0.42 && g.out.x >= 0.42, 'IN left of the stage, OUT right of it');
    assert.ok(g.note.x + g.note.w <= 0.42 && g.note.y >= 0.7, 'the note: bottom left, under IN');
  });
});

describe('3. tour: one card per thing on screen, in screen order', () => {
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
  it('one card per dock control, in dock order, then ▶; never one card for the whole dock', () => {
    const cards = walk.tour.filter((c) => (c.introduces ?? []).some((a) => /^(key:|lane:|play$)/.test(a)));
    assert.deepEqual(cards.map((c) => controlOf((c.introduces ?? [])[0])), ['width', 'pan', 'bass', 'monocheck', 'src', 'play']);
    assert.deepEqual(walk.tour.map((c) => c.id), ['display', 'readouts', 'width', 'pan', 'bass', 'monocheck', 'src', 'play']);
    for (const c of walk.tour) assert.ok(!asList(c.anchor).includes('dock'), c.id);
  });
  it('RATCHET: WIDTH’s key and slider are ONE card that pulses the slider; no two cards in a row ask for the same action', () => {
    const width = walk.tour.filter((c) => (c.introduces ?? []).some((a) => controlOf(a) === 'width'));
    assert.equal(width.length, 1);
    assert.deepEqual([...(width[0].introduces ?? [])].sort(), ['key:width', 'lane:width']);
    assert.deepEqual(width[0].tapTargets, ['lane:width']);
    assert.doesNotMatch(width[0].line, /Tap WIDTH/, 'WIDTH is already on the slider');
    const action = (c: (typeof walk.tour)[number]) => [...new Set((c.tapTargets ?? []).map(controlOf))].sort().join('|');
    for (let i = 1; i < walk.tour.length; i++) {
      const a = action(walk.tour[i - 1]);
      if (a) assert.notEqual(action(walk.tour[i]), a, `${walk.tour[i - 1].id} → ${walk.tour[i].id}`);
    }
  });
  it('the connection: each control card lights its readout and the part of the display it changes', () => {
    const lit = (id: string) => asList(walk.tour.find((c) => c.id === id)!.anchor);
    for (const [id, cell] of [['width', 'bezel:width'], ['pan', 'bezel:pan'], ['bass', 'bezel:bass'], ['monocheck', 'bezel:monocheck']]) assert.ok(lit(id).includes(cell as never), `${id} → ${cell}`);
    for (const id of ['width', 'pan', 'monocheck']) assert.ok(lit(id).includes('glass:out' as never), `${id} → OUT`);
    assert.ok(lit('bass').includes('glass:note' as never), 'BASS → the note under IN (TONE 440 Hz: NO CHANGE)');
    assert.ok(lit('src').includes('glass:in' as never) && lit('src').includes('glass:note' as never), 'SOURCE → IN and its note');
    for (const s of walk.steps) assert.ok(asList(s.anchor).some((a) => /^glass:/.test(a) || a === 'display'), `${s.id}: no part of the display`);
    for (const s of walk.steps) assert.ok(asList(s.noticeAnchor ?? s.anchor).some((a) => /^(glass:|bezel:|key:)/.test(a) || a === 'display'), `${s.id}: NOTICE points at nothing on screen`);
  });
  it('touch lights: ▶ and the source have keys of their own; every control has a watch spot', () => {
    assert.equal(TO.paramControl(walk, 'source'), 'src');
    assert.equal(TO.paramControl(walk, 'playing'), 'play');
    for (const c of ['lane:width', 'key:width', 'key:pan', 'key:bass', 'key:monocheck', 'key:src', 'play']) {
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
  it('the tour cards pulse their own key; the steps pulse key → chip → next key', () => {
    for (const c of walk.tour.filter((x) => x.id !== 'display' && x.id !== 'readouts')) assert.deepEqual(c.tapTargets, (c.introduces ?? []).slice(0, 1), c.id);
    assert.deepEqual(step('stereo.mono').tapTargets, ['play', 'lane:width']);
    assert.deepEqual(step('stereo.widen').tapTargets, ['lane:width']);
    assert.deepEqual(step('stereo.fold').tapTargets, ['lane:width', 'key:monocheck', 'chip:monocheck']);
    assert.deepEqual(step('stereo.pan').tapTargets, ['key:monocheck', 'chip:monocheck', 'key:pan', 'chip:pan']);
    assert.deepEqual(step('stereo.monosource').tapTargets, ['key:pan', 'chip:pan', 'key:src', 'chip:src', 'lane:width']);
    assert.deepEqual(step('stereo.bassmono').tapTargets, ['key:src', 'chip:src', 'key:bass', 'chip:bass']);
  });
  const now = (id: string, st: State, tray: string | null = null) => {
    const s = step(id);
    return TT.pulseTargets(s.tapTargets!, { walk, rule: s.done, keep: (s.keep ?? []).map((k) => k.rule), state: { ...START, ...st }, used: new Set<string>(), tray }, () => true);
  };
  it('the pulse walks the DO one target at a time', () => {
    // Step 3: WIDTH off 200 % pulses first (its keep), then MONO CHECK.
    assert.deepEqual(now('stereo.fold', { width: 150 }), ['lane:width']);
    assert.deepEqual(now('stereo.fold', { width: 200 }), ['key:monocheck']);
    assert.deepEqual(now('stereo.fold', { width: 200 }, 'monocheck'), ['chip:monocheck']);
    // Step 4: MONO CHECK off first, then PAN.
    assert.deepEqual(now('stereo.pan', { width: 200, monocheck: 1 }), ['key:monocheck']);
    assert.deepEqual(now('stereo.pan', { width: 200, monocheck: 0 }), ['key:pan']);
    // Step 6: SOURCE until PINK NOISE · STEREO, then BASS.
    assert.deepEqual(now('stereo.bassmono', { width: 150, pan: 0, ...MONO }), ['key:src'], 'on MONO: SOURCE first');
    assert.deepEqual(now('stereo.bassmono', { width: 150, pan: 0, ...ST_SINE }), ['key:src'], 'on the sine: SOURCE first');
    assert.deepEqual(now('stereo.bassmono', { width: 150, pan: 0, ...ST_PINK }), ['key:bass']);
  });
});

describe('5. the text is always true for what is on screen', () => {
  it('every step and Tour card declares what its words need (an empty list = checked, needs nothing)', () => {
    for (const s of walk.steps) assert.ok(Array.isArray(s.requires), s.id);
    for (const c of walk.tour) assert.ok(Array.isArray(c.requires), c.id);
  });
  /** The rules a card is judged on: its own done rule, requires and keeps. */
  const pinsOf = (rules: Rule[], param: string) => rules.flatMap((r) => E.ruleLeaves(r)).filter((r: Rule) => 'param' in r && r.param === param);
  const stepRules = (s: Step) => [...(s.done ? [s.done as Rule] : []), ...(s.requires ?? []).map((r) => r.rule), ...(s.keep ?? []).map((k) => k.rule)];
  it('RATCHET: "one line / pull apart" on the OUT side needs PAN on CENTER (at L or R one trace is flat), unless the step moves PAN itself', () => {
    for (const s of walk.steps) {
      if (!/one line|become one|pull apart/.test(s.notice)) continue;
      if (pinsOf([s.done as Rule], 'monocheck').some((r: Rule) => 'eq' in r && r.eq === 1)) continue; // the fold sums after the pan: one line at any PAN
      assert.ok(pinsOf(stepRules(s), 'pan').some((r: Rule) => 'eq' in r && r.eq === 0), `${s.id}: says nothing about PAN`);
    }
    const width = walk.tour.find((c) => c.id === 'width')!;
    assert.ok((width.requires ?? []).some((r) => JSON.stringify(r.rule) === JSON.stringify({ param: 'pan', eq: 0 })));
  });
  it('RATCHET: "pull apart / go flat / merge" needs MONO CHECK OFF (ON draws one line at every WIDTH and PAN)', () => {
    for (const id of ['width', 'pan']) {
      const c = walk.tour.find((x) => x.id === id)!;
      assert.ok((c.requires ?? []).some((r) => JSON.stringify(r.rule) === JSON.stringify({ param: 'monocheck', eq: 0 })), id);
    }
    assert.ok((step('stereo.widen').requires ?? []).some((r) => JSON.stringify(r.rule) === JSON.stringify({ param: 'monocheck', eq: 0 })));
    assert.ok(pinsOf([step('stereo.pan').done as Rule], 'monocheck').some((r: Rule) => 'eq' in r && r.eq === 0), 'step 4 turns it off itself');
  });
  it('RATCHET: anything that asks for BASS asks first for what unlocks it (MONO CHECK OFF and WIDTH above 0 %)', () => {
    const unlock = [JSON.stringify({ param: 'monocheck', eq: 0 }), JSON.stringify({ param: 'width', min: 5 })];
    const bass = walk.tour.find((c) => c.id === 'bass')!;
    assert.deepEqual((bass.requires ?? []).map((r) => JSON.stringify(r.rule)), unlock);
    assert.deepEqual((step('stereo.bassmono').requires ?? []).map((r) => JSON.stringify(r.rule)), unlock);
    for (const r of [...(bass.requires ?? []), ...(step('stereo.bassmono').requires ?? [])]) assert.match(r.restore, /^(Tap MONO CHECK and pick OFF|Drag the WIDTH slider above 0%)\. BASS is LOCKED (while MONO CHECK is ON|at WIDTH 0%), since no SIDE is left\.$/);
    // WIDTH 5 % is the first value above 0 on the fader's grid.
    assert.ok(E.leafHolds({ param: 'width', min: 5 }, { width: 5 }) && !E.leafHolds({ param: 'width', min: 5 }, { width: 0 }));
  });
  it('RATCHET: the note under IN is quoted only with BASS OFF (at 120 Hz it reads TONE 440 Hz: NO CHANGE)', () => {
    for (const c of walk.tour.filter((x) => /SAME TONE IN L AND R|STEREO TEST TONE/.test(x.line))) {
      assert.ok((c.requires ?? []).some((r) => JSON.stringify(r.rule) === JSON.stringify({ param: 'bass', eq: 0 })), c.id);
    }
    for (const s of walk.steps.filter((x) => /SAME TONE IN L AND R|STEREO TEST TONE/.test(x.notice))) {
      assert.ok((s.requires ?? []).some((r) => JSON.stringify(r.rule) === JSON.stringify({ param: 'bass', eq: 0 })), s.id);
    }
  });
  it('RATCHET: a line about the OUT traces moving (merge, pull apart, glide) needs a stereo source: on PINK NOISE · MONO they are one line at every WIDTH', () => {
    const stereo = JSON.stringify({ param: 'monoSource', eq: false });
    for (const id of ['width', 'monocheck']) assert.ok((walk.tour.find((c) => c.id === id)!.requires ?? []).some((r) => JSON.stringify(r.rule) === stereo), id);
    for (const id of ['stereo.widen', 'stereo.fold']) assert.ok((step(id).requires ?? []).some((r) => JSON.stringify(r.rule) === stereo), id);
    const lead = RQ.stepDoNow(step('stereo.widen'), { ...START, ...MONO, width: 0 });
    assert.deepEqual(lead.lead, ['First, tap SOURCE and pick PINK NOISE · STEREO. PINK NOISE · MONO has no SIDE, so WIDTH has nothing to widen.']);
    assert.deepEqual(lead.tap, ['key:src', 'chip:src']);
  });
  it('steps 5 and 6 tell PINK NOISE · MONO from PINK NOISE · STEREO (the Stereo HOLD, closed 2026-11-30)', () => {
    const leaves = (id: string) => E.ruleLeaves(step(id).done as Rule).map((r: Rule) => JSON.stringify(r));
    assert.ok(leaves('stereo.monosource').includes(JSON.stringify({ param: 'monoSource', eq: true })));
    assert.ok(leaves('stereo.bassmono').includes(JSON.stringify({ param: 'monoSource', eq: false })));
    assert.ok(leaves('stereo.bassmono').includes(JSON.stringify({ param: 'srcHz', eq: 0 })), 'PINK NOISE · STEREO, not the sine');
    for (const s of walk.steps) assert.ok(!E.ruleLeaves(s.done as Rule).some((r: Rule) => 'state' in r && r.state === 'source'), `${s.id}: "source" cannot tell the pinks apart`);
  });
  it('the display and readouts cards assume nothing (true for every source and setting)', () => {
    for (const id of ['display', 'readouts', 'play']) assert.deepEqual(walk.tour.find((c) => c.id === id)!.requires, [], id);
  });
  it('step 1 with PAN on L: the "First, …" lead; with PAN on CENTER, the DO alone', () => {
    const lead = RQ.stepDoNow(step('stereo.mono'), { ...START, pan: -1 });
    assert.deepEqual(lead.lead, ['First, tap PAN and pick CENTER. At L (left) or R (right) one side is turned off, and its line on the OUT side stays flat.']);
    assert.deepEqual(lead.tap, ['key:pan', 'chip:pan']);
    assert.deepEqual(RQ.stepDoNow(step('stereo.mono'), START).lead, []);
  });
  it('step 3 with WIDTH off 200 %: the keep line leads and the "already at 200%" sentence is left out; at 200 %, the whole DO', () => {
    const s3 = step('stereo.fold');
    const off = RQ.stepDoNow(s3, { ...START, width: 150 });
    assert.deepEqual(off.lead, ['First, drag the WIDTH slider all the way up, to 200%.']);
    assert.equal(off.text, 'Tap MONO CHECK and pick ON.');
    const on = RQ.stepDoNow(s3, { ...START, width: 200 });
    assert.deepEqual(on.lead, []);
    assert.equal(on.text, s3.do);
    assert.ok(s3.do.startsWith(s3.given!), 'the given sentence opens the DO');
    assert.ok(s3.keep!.every((k) => JSON.stringify(s3.done).includes(JSON.stringify(k.rule))), 'what the keep asks for, the step needs');
  });
  it('step 6 with MONO CHECK ON and WIDTH 0 %: both unlocks lead, in order', () => {
    const lead = RQ.stepDoNow(step('stereo.bassmono'), { ...START, monocheck: 1, width: 0 });
    assert.deepEqual(lead.lead, [
      'First, tap MONO CHECK and pick OFF. BASS is LOCKED while MONO CHECK is ON, since no SIDE is left.',
      'Then drag the WIDTH slider above 0%. BASS is LOCKED at WIDTH 0%, since no SIDE is left.',
    ]);
    assert.deepEqual(lead.tap, ['key:monocheck', 'chip:monocheck', 'lane:width']);
  });
  it('the hand-off: a NOTICE is not judged on a value the next task sets (step 2 → MONO CHECK ON, step 5 → BASS 120 Hz)', () => {
    const items = F.walkItems(walk);
    const view = (id: string) => {
      const at = items.findIndex((it: { kind: string; step?: { id: string } }) => it.kind === 'step' && it.step?.id === id);
      const next = (items[at + 1] as { step: Step }).step;
      return { kind: 'do', step: next, notice: { step: step(id), n: at } } as never;
    };
    assert.ok(!RQ.noticeRequires(view('stereo.widen')).some((r: { rule: Rule }) => JSON.stringify(r.rule).includes('monocheck')));
    assert.ok(!RQ.noticeRequires(view('stereo.monosource')).some((r: { rule: Rule }) => JSON.stringify(r.rule).includes('bass')));
    assert.ok(RQ.noticeRequires(view('stereo.widen')).some((r: { rule: Rule }) => JSON.stringify(r.rule).includes('pan')), 'PAN still judged');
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

describe('6. the whole walk, done as a student does it, from the start settings', () => {
  const items = F.walkItems(walk);
  const first = items.findIndex((it: { kind: string }) => it.kind === 'step');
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
    go({ playing: true });
    assert.equal(n(), 1, '▶ alone is half of step 1');
    go({ width: 0 });
    assert.equal(n(), 2);
    go({ width: 100 });
    assert.equal(n(), 2);
    go({ width: 200 });
    assert.equal(n(), 3);
    go({ monocheck: 1 });
    assert.equal(n(), 4);
    go({ monocheck: 0 });
    go({ pan: -1 });
    assert.equal(n(), 5);
    go({ pan: 0 });
    go({ width: 150 });
    assert.equal(n(), 5, 'WIDTH moved on PINK NOISE · STEREO does not count');
    go(MONO);
    assert.equal(n(), 5, 'not before WIDTH moves');
    go({ width: 145 });
    assert.equal(n(), 6, 'a WIDTH move made on PINK NOISE · MONO');
    go({ bass: 120 });
    assert.equal(n(), 6, 'still on PINK NOISE · MONO');
    go(ST_SINE);
    assert.equal(n(), 6, 'the sine is not PINK NOISE · STEREO');
    go(ST_PINK);
    assert.equal((r.view() as V).kind, 'free');
  });
  it('step 5: a WIDTH moved before PAN is back on CENTER does not count; one moved after it does', () => {
    const at5 = items.findIndex((it: { kind: string; step?: { id: string } }) => it.kind === 'step' && it.step?.id === 'stereo.monosource');
    let s: State = { ...START, ...MONO, width: 200, pan: -1 };
    const r = F.createWalkRunner(walk, s, at5);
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
  it('step 6 is not done while BASS is LOCKED (MONO CHECK ON)', () => {
    const at6 = items.findIndex((it: { kind: string; step?: { id: string } }) => it.kind === 'step' && it.step?.id === 'stereo.bassmono');
    let s: State = { ...START, monocheck: 1 };
    const r = F.createWalkRunner(walk, s, at6);
    s = { ...s, bass: 120 };
    r.setState(s);
    assert.equal((r.view() as V).n, 6);
    s = { ...s, monocheck: 0 };
    r.setState(s);
    assert.equal((r.view() as V).kind, 'free', 'unlocked: the BASS readout now shows 120 Hz');
  });
  it('step 2: the slider is judged on release, then the 1 s beat', () => {
    const at2 = items.findIndex((it: { kind: string; step?: { id: string } }) => it.kind === 'step' && it.step?.id === 'stereo.widen');
    let s: State = { ...START, width: 0 };
    const r = F.createWalkRunner(walk, s, at2, { deferDone: true });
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
  it('Show me: every step but ▶ can be shown, through the page’s own setters (monoSource and srcHz pick the source)', () => {
    const setters = Object.fromEntries([...PARAMS.map((p) => p.name), 'source', 'monoSource', 'srcHz'].map((n) => [n, { set: () => {} }]));
    const showable = walk.steps.filter((s) => s.done && E.ruleShowable(s.done, setters)).map((s) => s.id);
    assert.deepEqual(showable, ['stereo.widen', 'stereo.fold', 'stereo.pan', 'stereo.monosource', 'stereo.bassmono']);
    assert.deepEqual(E.showMePlan(step('stereo.bassmono').done as Rule, { ...START, ...MONO }), [
      { param: 'monoSource', value: false },
      { param: 'bass', value: 120 },
    ]);
    assert.deepEqual(E.showMePlan(step('stereo.bassmono').done as Rule, { ...START, ...ST_SINE }), [
      { param: 'srcHz', value: 0 },
      { param: 'bass', value: 120 },
    ]);
    assert.deepEqual(E.showMePlan(step('stereo.monosource').done as Rule, { ...START, width: 200, pan: -1 }), [
      { param: 'pan', value: 0 },
      { param: 'monoSource', value: true },
      { param: 'width', value: 195 },
      { param: 'width', value: 100 },
    ]);
    assert.deepEqual(E.showMePlan(step('stereo.widen').done as Rule, { ...START, width: 0 }), [
      { param: 'width', value: 100 },
      { param: 'width', value: 200 },
    ]);
  });
});

describe('7. words: every instruction names what to tap, what opens, what to pick, exactly as drawn', () => {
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
    assert.match(walk.tour.find((c) => c.id === 'pan')!.line, /Pick L, CENTER or R\./);
    assert.match(walk.tour.find((c) => c.id === 'bass')!.line, /Pick OFF or 120 Hz \(hertz\)\./);
    assert.match(walk.tour.find((c) => c.id === 'monocheck')!.line, /Pick OFF or ON\./);
    assert.match(walk.tour.find((c) => c.id === 'src')!.line, /Pick PINK NOISE · STEREO, SINE 440 Hz · STEREO or PINK NOISE · MONO\./);
  });
  it('RATCHET: every option label quoted is drawn on the page, character for character', () => {
    for (const t of texts()) for (const q of quoted(t.text)) assert.ok(LABELS.has(q), `${t.id}: "${q}" is not a label on the page`);
  });
  it('action → result: the tap first, then (its own sentence) what changes and where to look', () => {
    for (const c of walk.tour.filter((x) => ['width', 'pan', 'bass', 'monocheck', 'src'].includes(x.id))) {
      if (c.id === 'width') assert.match(c.line, /Drag the slider/);
      else assert.match(c.line, /^Tap [A-Z ]+\./, c.id);
      assert.ok(c.line.split(/(?<=\.)\s+/).length >= 2, `${c.id}: the result is its own sentence`);
      assert.match(c.line, /OUT|IN/, `${c.id}: says where to look`);
    }
  });
  it('each tour claim holds for EVERY option it names (checked against StereoFlow’s law)', () => {
    // PAN: L and R each flatten one trace (CENTER is named as the third option, not the flattener).
    assert.match(walk.tour.find((c) => c.id === 'pan')!.line, /L turns off the right side and R turns off the left\. So you see one line on the OUT side go flat/);
    // BASS: only 120 Hz changes the note; the line says so ("120 Hz makes … The note under IN then reads").
    assert.match(walk.tour.find((c) => c.id === 'bass')!.line, /120 Hz makes the deep sounds below it[^.]*\. The note under IN then reads TONE 440 Hz: NO CHANGE/);
    // MONO CHECK: only ON merges them.
    assert.match(walk.tour.find((c) => c.id === 'monocheck')!.line, /ON adds L and R into one/);
    // SOURCE: both stereo sources read STEREO TEST TONE · L ≠ R, MONO reads SAME TONE IN L AND R.
    assert.match(walk.tour.find((c) => c.id === 'src')!.line, /a stereo source reads STEREO TEST TONE · L ≠ R\. MONO reads SAME TONE IN L AND R/);
  });
});

describe('8. the opening card, abbreviations, done lines', () => {
  const PARTS = /[▸▶ⓘ■]|\b(IN|OUT|WIDTH|PAN|BASS|MONO CHECK|SOURCE|PINK|SINE|MID|SIDE|L|R|M\/S|GUIDE ME|LAB NOTES|DESIGNED RESPONSE|CORRELATION)\b/;
  it('RATCHET: the opening card calms: learn ≤ 90 characters, two sentences, no control or screen-part names', () => {
    const { learn, next } = walk.walkIntro!;
    assert.ok(learn.length <= 90, `${learn.length}`);
    assert.equal(`${learn} ${next}`.split(/(?<=[.!?])\s+/).filter((x) => x.trim()).length, 2);
    assert.doesNotMatch(`${learn} ${next}`, PARTS);
    assert.doesNotMatch(`${learn} ${next}`, /\byour\b/i);
    assert.match(next, /^You’ll set the width yourself/);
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
    // M/S, L and R first appear on THE DISPLAY card.
    for (const abbr of ['M/S', 'L', 'R']) assert.equal(inOrder().find((t) => TOKEN[abbr].test(t.text))!.id, 'tour.display', abbr);
    for (const t of anyTime()) for (const abbr of Object.keys(map)) if (TOKEN[abbr].test(t.text)) assert.ok(explained(t.text, abbr), `${t.id}: ${abbr} not written out`);
  });
  it('RATCHET: every ALL-CAPS short word (2–5 letters) is a plain word or an on-screen label, or it is in the map', () => {
    const KNOWN = new Set(['IN', 'OUT', 'WIDTH', 'PAN', 'BASS', 'MONO', 'CHECK', 'OFF', 'ON', 'SIDE', 'MID', 'PINK', 'NOISE', 'SINE', 'TONE', 'SAME', 'AND', 'NO', 'TEST', 'LAB', 'NOTES', 'GUIDE', 'ME', 'STEP', 'BY', 'SOURCE', 'CENTER', 'LEFT', 'RIGHT', 'LOCKED', 'STEREO']);
    const unknown = new Set<string>();
    for (const t of [...inOrder(), ...anyTime()]) for (const m of t.text.matchAll(/\b[A-Z]{2,5}\b/g)) if (!KNOWN.has(m[0]) && !(m[0] in map)) unknown.add(m[0]);
    assert.deepEqual([...unknown], []);
  });
  it('RATCHET: every step says what the student did: ≤ 60 characters, "You …", the exact labels', () => {
    for (const s of walk.steps) {
      assert.ok(s.doneLine && s.doneLine.length <= SG.DONE_LINE_MAX, `${s.id}: ${s.doneLine?.length}`);
      assert.match(s.doneLine!, /^You /, s.id);
    }
    assert.equal(step('stereo.bassmono').doneLine, 'You picked PINK NOISE · STEREO and BASS 120 Hz.');
  });
});
