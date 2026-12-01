/**
 * Guided walkthrough, WAVE 1: the FLANGER lab's EXPLORE walk
 * (src/screens/lab/walks/flangerWalk.ts), pinned to the builder guide Part 2H
 * and docs/walkthrough/CALLOUT_RULEBOOK.md, plus what is special to this lab:
 *   • the SWEEP group key holds RATE + DEPTH (paramControls → sweep; the SWEEP
 *     readout shows RATE);
 *   • FDBK has a negative chip (−70% HOLLOW, value -0.7, a real minus sign);
 *   • the CENTER fader snaps to two significant figures, so the "ends" in a
 *     done rule land only on the values whose caption the NOTICE quotes;
 *   • a step's `requires` stays checked while its NOTICE rides on the next
 *     step's card, so it must never name a value the next step changes.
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

const { FLANGER_WALK } = await import('../src/screens/lab/walks/flangerWalk.ts');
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
const { snap2sig } = await import('../src/features/lab/sliderMaps.ts');

const walk = FLANGER_WALK;
type Walk = typeof walk;
type Step = Walk['steps'][number];
type Rule = NonNullable<Step['done']>;
const lower = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
const asList = <X,>(a: X | X[] | undefined): X[] => (a == null ? [] : Array.isArray(a) ? a : [a]);
const step = (id: string) => walk.steps.find((s) => s.id === id)!;

const CONFIGS = code('src/screens/lab/fxLabConfigs.tsx');
const FLANGER = CONFIGS.slice(CONFIGS.indexOf('const flangerConfig: FxLabConfig = {'), CONFIGS.indexOf('export const FlangerLabScreen'));

/** The page's controls by walk name (FxLabScreen fxWalkName: short ?? label). */
const PARAMS = [...FLANGER.matchAll(/label: '([^']+)'(?:, short: '([^']+)')?, paramId: P\.(\w+)/g)].map((m) => ({ name: lower(m[2] ?? m[1]), id: m[3] }));
const GROUPS = [...FLANGER.matchAll(/id: '([a-z]+)', label: '[A-Z]+', paramIds: \[([^\]]+)\]/g)].map((m) => ({ id: m[1], members: m[2] }));
const BEZEL = [...FLANGER.matchAll(/\{ k: '([A-Z]+)', paramId: P\.\w+/g)].map((m) => lower(m[1]));
const grouped = (p: { id: string }) => GROUPS.some((g) => g.members.includes(`P.${p.id}`));
/** What each control can reach, read from the source and pinned here. */
const REACH: Record<string, { min: number; max: number } | number[]> = {
  center: { min: 0.5, max: 5 },
  rate: [0.1, 0.2, 1, 5],
  depth: [0.3, 0.5, 0.9],
  fdbk: [0, 0.4, 0.7, -0.7],
  mix: [0.5, 1.0],
};
/** The defaults the page opens with. */
const START = { center: 2, rate: 0.2, depth: 0.5, fdbk: 0.4, mix: 0.5, source: 'pink', playing: false, tempo: 0 };

describe('0. the page, read from the source', () => {
  it('the Flanger controls by name, the SWEEP group, its readouts, its sources', () => {
    assert.deepEqual(PARAMS.map((p) => p.name), ['center', 'rate', 'depth', 'fdbk', 'mix']);
    assert.deepEqual(GROUPS.map((g) => g.id), ['sweep']);
    assert.equal(GROUPS[0].members.replace(/\s/g, ''), 'P.rateHz,P.depth');
    assert.deepEqual(BEZEL, ['center', 'sweep', 'fdbk']);
    assert.match(FLANGER, /fader: \{ min: 0\.5, max: 5, log: true, snap: snap2sig,/);
    assert.match(FLANGER, /\{ label: '0\.1 Hz', value: 0\.1 \},\s*\{ label: '0\.2 Hz JET', value: 0\.2 \},\s*\{ label: '1 Hz', value: 1 \},\s*\{ label: '5 Hz WARBLE', value: 5 \}/);
    assert.match(FLANGER, /\{ label: '30%', value: 0\.3 \},\s*\{ label: '50%', value: 0\.5 \},\s*\{ label: '90%', value: 0\.9 \}/);
    assert.match(FLANGER, /\{ label: '0%', value: 0 \},\s*\{ label: '40%', value: 0\.4 \},\s*\{ label: '70% METALLIC', value: 0\.7 \},\s*\{ label: '−70% HOLLOW', value: -0\.7 \}/);
    assert.match(FLANGER, /\{ label: '50% EVEN', value: 0\.5,[^}]*\},\s*\{ label: '100%', value: 1\.0,/);
    assert.match(FLANGER, /sources: \[SRC_PINK, SRC_WHITE\]/);
    for (const [k, v] of [['initial: 2,', 'center'], ['initial: 0.2,', 'rate'], ['initial: 0.4,', 'fdbk']]) assert.ok(FLANGER.includes(k), `${v} default`);
  });
  it('the walk is registered for the Flanger lab', () => {
    assert.equal(fxWalkFor('flanger'), walk);
    assert.equal(walk.id, 'flanger.explore');
    assert.equal(walk.title, 'FLANGER LAB');
  });
});

/** Every anchor this page has. */
function validAnchors(): Set<string> {
  const s = new Set<string>(['display', 'readouts', 'dock', 'lane', 'tray', 'play']);
  for (const p of PARAMS) {
    if (grouped(p)) s.add(`chip:${p.name}`);
    else {
      s.add(`key:${p.name}`);
      s.add(`lane:${p.name}`);
    }
  }
  for (const g of GROUPS) s.add(`key:${g.id}`);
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
  for (const p of PARAMS) if (!grouped(p)) s.add(`chip:${p.name}`);
  s.add('chip:src');
  s.add('guideMe');
  s.add('info');
  return s;
}

describe('1. content', () => {
  const valid = validAnchors();
  it('the Try steps are content.ts’s Flanger steps, word for word, each with a unique id', () => {
    const src = LAB_LESSONS.flanger.steps ?? [];
    assert.equal(walk.steps.length, 6);
    walk.steps.forEach((s: Step, i: number) => {
      assert.equal(s.do, src[i].walkDo ?? src[i].do);
      assert.equal(s.notice, src[i].notice);
      assert.equal(s.why, src[i].why);
    });
    const ids = walk.steps.map((s: Step) => s.id);
    assert.deepEqual(ids, ['flanger.play', 'flanger.spacing', 'flanger.feedback', 'flanger.wet', 'flanger.hollow', 'flanger.rate']);
    assert.equal(new Set(ids).size, ids.length);
  });
  it('every anchor names a real key, readout or spot on this page', () => {
    for (const s of walk.steps) for (const a of [...asList(s.anchor), ...asList(s.noticeAnchor)]) assert.ok(valid.has(a), `${s.id}: ${a}`);
    for (const c of walk.tour) for (const a of [...asList(c.anchor), ...(c.introduces ?? [])]) assert.ok(valid.has(a), `${c.id}: ${a}`);
    for (const a of walk.introduces) assert.ok(valid.has(a), a);
  });
  it('every DO step has a done rule; every value equals a real chip value exactly, or sits in the fader’s range', () => {
    for (const s of walk.steps) {
      assert.ok(s.done, `${s.id}: a DO with no done rule`);
      for (const r of E.ruleLeaves(s.done as Rule)) {
        if ('state' in r) {
          assert.ok(['playing', 'source'].includes(r.state), `${s.id}: ${r.state}`);
          if (r.state === 'source') assert.ok(['pink', 'white'].includes(String(r.eq)), `${s.id}: source ${r.eq}`);
          continue;
        }
        assert.ok('param' in r, `${s.id}: unknown rule`);
        const reach = REACH[r.param];
        assert.ok(reach, `${s.id}: ${r.param} is not a control on this page`);
        if (Array.isArray(reach)) {
          assert.ok('eq' in r || 'lt' in r, `${s.id}: ${r.param} is a choice key: exact (eq) only (H4)`);
          if ('eq' in r) assert.ok(reach.includes(r.eq as number), `${s.id}: ${r.param} ${r.eq} is not a chip value`);
        } else {
          for (const v of ['near', 'min', 'max', 'show'].map((k) => (r as Record<string, unknown>)[k]).filter((v): v is number => typeof v === 'number')) {
            assert.ok(v >= reach.min - 0.01 && v <= reach.max + 0.01, `${s.id}: ${r.param} ${v} outside ${reach.min}–${reach.max}`);
          }
        }
      }
    }
    // FDBK's negative chip is -0.7, never -0.75 or 0.7 by mistake.
    assert.ok(JSON.stringify(step('flanger.hollow').done).includes('{"param":"fdbk","eq":-0.7}'));
  });
  it('CENTER: each end and the "back to 2.0 ms" accept exactly the one fader value whose caption the NOTICE quotes', () => {
    // Every value the fader can land on (snap2sig: 0.50 … 0.99, 1.0 … 5.0).
    const grid = [...new Set([...Array(4501).keys()].map((i) => snap2sig(0.5 + i * 0.001)))];
    const accepts = (r: Rule) => grid.filter((v) => E.leafHolds(r, { center: v }));
    const [down, up] = (step('flanger.spacing').done as { seq: Rule[] }).seq;
    assert.deepEqual(accepts(down), [0.5]);
    assert.deepEqual(accepts(up), [5]);
    assert.equal(Math.round(1 / (0.5 / 1000)), 2000, 'the caption at 0.50 ms: notches every 2000 Hz');
    assert.equal(Math.round(1 / (5 / 1000)), 200, 'the caption at 5.0 ms: notches every 200 Hz');
    const back = E.ruleLeaves(step('flanger.feedback').done as Rule).find((r: Rule) => 'param' in r && r.param === 'center') as Rule;
    assert.deepEqual(accepts(back), [2]);
  });
  it('no step waits on NEXT: every NOTICE here is also drawn on the display', () => {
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
    // The walk's own lines (not the lab's steps) never say "your".
    for (const t of allTexts().filter((x) => !/\.(do|notice|why)$/.test(x.id))) assert.doesNotMatch(t.text, /\byour\b/i, t.id);
  });
  it('glass boxes sit inside the display (0–1); OUT and IN are measured from SpectrumFlow', () => {
    for (const [k, b] of Object.entries(walk.glass ?? {}) as [string, { x: number; y: number; w: number; h: number }][]) {
      assert.ok(b.x >= 0 && b.y >= 0 && b.w > 0 && b.h > 0 && b.x + b.w <= 1.0001 && b.y + b.h <= 1.0001, k);
    }
    const anim = code('src/screens/lab/fxAnim.tsx');
    const spec = anim.slice(anim.indexOf('function SpectrumFlow('), anim.indexOf('function SpectrumFlow(') + 2000);
    assert.match(spec, /const inX1 = stageX - 18;/);
    assert.match(spec, /const outX0 = stageX \+ 14;/);
    assert.match(anim, /const STAGE_FRAC = 0\.42;/);
    assert.ok(walk.glass!.in.x + walk.glass!.in.w <= 0.42 && walk.glass!.out.x >= 0.42, 'IN left of the stage, OUT right of it');
  });
});

describe('3. tour: one card per thing on screen, in screen order', () => {
  const controlOf = (a: string) => (a === 'play' ? 'play' : a.replace(/^(key|lane|chip):/, ''));
  const LABEL: Record<string, RegExp> = { center: /CENTER/, sweep: /SWEEP/, fdbk: /FDBK/, mix: /MIX/, src: /SOURCE/, play: /play button/, display: /display/i };
  const word = (a: string) => LABEL[a === 'display' ? 'display' : controlOf(a.replace(/^bezel:/, ''))] ?? /$^/;
  it('every dock key, every readout and the display is introduced, each by a card that names it', () => {
    const need = ['display', 'play', 'lane:center', 'key:center', 'key:sweep', 'key:fdbk', 'key:mix', 'key:src', ...BEZEL.map((b) => `bezel:${b}`)];
    for (const n of need) assert.ok(walk.introduces.includes(n as never), `${n} is not introduced`);
    for (const a of walk.introduces) {
      const ok = walk.tour.some((c) => (c.introduces ?? []).includes(a) && word(a).test(c.line));
      assert.ok(ok, `${a}: no card names it`);
    }
  });
  it('one card per dock control, in dock order, then ▶; never one card for the whole dock', () => {
    const cards = walk.tour.filter((c) => (c.introduces ?? []).some((a) => /^(key:|lane:|play$)/.test(a)));
    assert.deepEqual(cards.map((c) => controlOf((c.introduces ?? [])[0])), ['center', 'sweep', 'fdbk', 'mix', 'src', 'play']);
    assert.deepEqual(walk.tour.map((c) => c.id), ['display', 'readouts', 'center', 'sweep', 'fdbk', 'mix', 'src', 'play']);
    for (const c of walk.tour) assert.ok(!asList(c.anchor).includes('dock'), c.id);
  });
  it('RATCHET: CENTER’s key and slider are ONE card that pulses the slider; no two cards in a row ask for the same action', () => {
    const center = walk.tour.filter((c) => (c.introduces ?? []).some((a) => controlOf(a) === 'center'));
    assert.equal(center.length, 1);
    assert.deepEqual([...(center[0].introduces ?? [])].sort(), ['key:center', 'lane:center']);
    assert.deepEqual(center[0].tapTargets, ['lane:center']);
    assert.doesNotMatch(center[0].line, /Tap CENTER/, 'CENTER is already on the slider');
    const action = (c: (typeof walk.tour)[number]) => [...new Set((c.tapTargets ?? []).map(controlOf))].sort().join('|');
    for (let i = 1; i < walk.tour.length; i++) {
      const a = action(walk.tour[i - 1]);
      if (a) assert.notEqual(action(walk.tour[i]), a, `${walk.tour[i - 1].id} → ${walk.tour[i].id}`);
    }
  });
  it('the connection: each control card lights its readout (where it has one) and the part of the display it changes', () => {
    const lit = (id: string) => asList(walk.tour.find((c) => c.id === id)!.anchor);
    for (const [id, cell] of [['center', 'bezel:center'], ['sweep', 'bezel:sweep'], ['fdbk', 'bezel:fdbk']]) assert.ok(lit(id).includes(cell as never), `${id} → ${cell}`);
    for (const id of ['center', 'sweep', 'fdbk', 'mix']) assert.ok(lit(id).includes('glass:out' as never), `${id} → OUT`);
    assert.ok(lit('src').includes('glass:in' as never), 'SOURCE → IN');
    for (const s of walk.steps) assert.ok(asList(s.anchor).some((a) => /^glass:/.test(a) || a === 'display'), `${s.id}: no part of the display`);
    for (const s of walk.steps) assert.ok(asList(s.noticeAnchor ?? s.anchor).some((a) => /^(glass:|bezel:|key:)/.test(a) || a === 'display'), `${s.id}: NOTICE points at nothing on screen`);
  });
  it('the SWEEP group: RATE and DEPTH changes light the SWEEP key, its readout and OUT; ▶ and SOURCE their own', () => {
    assert.equal(TO.paramControl(walk, 'rate'), 'sweep');
    assert.equal(TO.paramControl(walk, 'depth'), 'sweep');
    assert.equal(TO.paramControl(walk, 'source'), 'src');
    assert.equal(TO.paramControl(walk, 'playing'), 'play');
    assert.deepEqual(TO.touchSpots(walk, TO.paramControl(walk, 'rate')).sort(), ['bezel:sweep', 'glass:out', 'key:sweep']);
    for (const c of ['lane:center', 'key:center', 'key:sweep', 'key:fdbk', 'key:mix', 'key:src', 'play']) {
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
    center: /CENTER/, sweep: /SWEEP|RATE|DEPTH/, rate: /RATE/, depth: /DEPTH/, fdbk: /FDBK/, mix: /MIX/,
    src: /SOURCE|PINK NOISE|WHITE NOISE/, play: /play button/, guideMe: /GUIDE ME/, info: /ⓘ/,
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
    assert.deepEqual(step('flanger.play').tapTargets, ['key:src', 'chip:src', 'play']);
    assert.deepEqual(step('flanger.spacing').tapTargets, ['lane:center']);
    assert.deepEqual(step('flanger.feedback').tapTargets, ['key:mix', 'chip:mix', 'lane:center', 'key:fdbk', 'chip:fdbk']);
    assert.deepEqual(step('flanger.wet').tapTargets, ['key:mix', 'chip:mix', 'key:fdbk', 'chip:fdbk']);
    assert.deepEqual(step('flanger.hollow').tapTargets, ['key:fdbk', 'chip:fdbk', 'key:mix', 'chip:mix']);
    assert.deepEqual(step('flanger.rate').tapTargets, ['key:fdbk', 'chip:fdbk', 'key:sweep', 'chip:rate']);
  });
  const now = (id: string, st: Record<string, unknown>, tray: string | null = null) => {
    const s = step(id);
    return TT.pulseTargets(s.tapTargets!, { walk, rule: s.done, keep: (s.keep ?? []).map((k) => k.rule), state: { ...START, ...st }, used: new Set<string>(), tray }, () => true);
  };
  it('the pulse walks the DO one target at a time (step 6 through the SWEEP tray to its RATE row)', () => {
    assert.deepEqual(now('flanger.rate', { fdbk: -0.7 }), ['key:fdbk']);
    assert.deepEqual(now('flanger.rate', { fdbk: -0.7 }, 'fdbk'), ['chip:fdbk']);
    assert.deepEqual(now('flanger.rate', { fdbk: 0.4 }), ['key:sweep'], 'RATE lives in SWEEP: its key pulses');
    assert.deepEqual(now('flanger.rate', { fdbk: 0.4 }, 'sweep'), ['chip:rate'], '…then the RATE row in the open tray');
    // Step 3: a MIX that is off pulses first (its keep), then CENTER, then FDBK.
    assert.deepEqual(now('flanger.feedback', { mix: 1, center: 5 }), ['key:mix']);
    assert.deepEqual(now('flanger.feedback', { center: 5 }), ['lane:center']);
    assert.deepEqual(now('flanger.feedback', { center: 2 }), ['key:fdbk']);
    // Step 5: FDBK first, then MIX (its seq never "holds" both ends, so it pulses until done).
    assert.deepEqual(now('flanger.hollow', { mix: 1, fdbk: 0.4 }), ['key:fdbk']);
    assert.deepEqual(now('flanger.hollow', { mix: 1, fdbk: -0.7 }), ['key:mix']);
  });
});

describe('5. the text is always true for what is on screen', () => {
  it('every step declares what its NOTICE needs (an empty list = checked, needs nothing)', () => {
    for (const s of walk.steps) assert.ok(Array.isArray(s.requires), s.id);
    for (const c of walk.tour) assert.ok(Array.isArray(c.requires), c.id);
  });
  /** Does a rule set (the step's own done + requires) pin this param to this test? */
  const pins = (s: Step, param: string, ok: (v: number) => boolean) =>
    [...E.ruleLeaves(s.done as Rule), ...(s.requires ?? []).flatMap((r) => E.ruleLeaves(r.rule))].some(
      (r: Rule) => 'param' in r && r.param === param && (('eq' in r && ok(r.eq as number)) || ('min' in r && r.min != null && ok(r.min))),
    );
  it('RATCHET: a NOTICE about notches, peaks or the trace counts only where they show: MIX on 50% EVEN unless the step sets MIX itself, and FDBK not on −70% HOLLOW unless the step sets it', () => {
    for (const s of walk.steps) {
      // "amber line" is the trace in the age-13 words (rule 34, 2026-11-30).
      if (!/\bnotch|\bpeaks?\b|\btrace\b|\bamber line\b|\bripples?\b|\bcomb\b/.test(s.notice)) continue;
      assert.ok(pins(s, 'mix', () => true), `${s.id}: says nothing about MIX`);
      assert.ok(pins(s, 'fdbk', () => true) || pins(s, 'mix', () => true), `${s.id}: says nothing about FDBK`);
    }
    // Step 1 and 2: both, as preconditions (neither step sets them).
    for (const id of ['flanger.play', 'flanger.spacing']) {
      const need = (step(id).requires ?? []).map((r) => JSON.stringify(r.rule)).sort();
      assert.deepEqual(need, [JSON.stringify({ param: 'fdbk', min: 0 }), JSON.stringify({ param: 'mix', eq: 0.5 })], id);
    }
    // Step 3: MIX 50% EVEN is part of its done rule and asked for by a keep.
    assert.ok(pins(step('flanger.feedback'), 'mix', (v) => v === 0.5));
    assert.deepEqual(step('flanger.feedback').keep!.map((k) => k.rule), [{ param: 'mix', eq: 0.5 }]);
  });
  it('RATCHET (found on screen 2026-11-29): a step’s `requires` never names a value the NEXT step’s DO changes (its NOTICE is still on that card and would ask for it back)', () => {
    for (let i = 0; i + 1 < walk.steps.length; i++) {
      const own = new Set((walk.steps[i].requires ?? []).flatMap((r) => E.ruleParams(r.rule)));
      const next = E.ruleParams(walk.steps[i + 1].done as Rule);
      for (const p of next) {
        if (!own.has(p)) continue;
        // Allowed only when the next step's DO keeps it inside what this NOTICE needs.
        const req = (walk.steps[i].requires ?? []).filter((r) => E.ruleParams(r.rule).includes(p));
        const nextLeaves = E.ruleLeaves(walk.steps[i + 1].done as Rule).filter((r: Rule) => 'param' in r && r.param === p);
        for (const l of nextLeaves) {
          const v = ('eq' in l ? l.eq : 'near' in l ? l.near : 'min' in l ? l.min : undefined) as number | undefined;
          assert.ok(v != null && req.every((r) => E.leafHolds(r.rule, { ...START, [p]: v })), `${walk.steps[i].id} requires ${p}, which ${walk.steps[i + 1].id} sets to ${v}`);
        }
      }
    }
  });
  it('THE DISPLAY card and step 1, with MIX on 100%: the restore line, then the "First, …" lead', () => {
    const display = walk.tour.find((c) => c.id === 'display')!;
    assert.equal(RQ.viewRestore({ kind: 'tour', at: 1, card: display, first: false }, START), null);
    const r = RQ.viewRestore({ kind: 'tour', at: 1, card: display, first: false }, { ...START, mix: 1 });
    assert.ok(r);
    assert.deepEqual(r.lines, ['Tap MIX and pick 50% EVEN.']);
    assert.deepEqual(r.tap, ['key:mix', 'chip:mix']);
    const lead = RQ.stepDoNow(step('flanger.play'), { ...START, mix: 1, fdbk: -0.7 });
    assert.deepEqual(lead.lead, [
      'First, tap MIX and pick 50% EVEN.',
      'Then tap FDBK (FEEDBACK) and pick 0%, 40% or 70% METALLIC.',
    ]);
    assert.deepEqual(RQ.stepDoNow(step('flanger.play'), START).lead, []);
    assert.deepEqual(RQ.viewRestore({ kind: 'tour', at: 2, card: walk.tour.find((c) => c.id === 'readouts')!, first: false }, { ...START, mix: 1 }), null, 'the readouts card needs nothing');
  });
  it('step 3 with MIX on 100%: the keep line leads; with MIX right, the DO alone', () => {
    const s3 = step('flanger.feedback');
    assert.deepEqual(RQ.stepDoNow(s3, { ...START, mix: 1 }).lead, ['First, tap MIX and pick 50% EVEN.']);
    assert.deepEqual(RQ.stepDoNow(s3, START).lead, []);
    assert.ok(s3.keep!.every((k) => JSON.stringify(s3.done).includes(JSON.stringify(k.rule))), 'what the keep asks for, the step needs');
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
  type V = { kind: string; n?: number; notice?: { n: number } };
  it('each step completes from where the one before leaves it, in order, then Free play', () => {
    let s: Record<string, number | string | boolean> = { ...START };
    const r = F.createWalkRunner(walk, s, first);
    const go = (o: Record<string, number | string | boolean>) => {
      s = { ...s, ...o };
      r.setState(s);
    };
    const n = () => (r.view() as V).n;
    assert.equal(n(), 1);
    go({ playing: true });
    assert.equal(n(), 2, 'PINK NOISE is the start source: ▶ alone does step 1');
    go({ center: 0.5 });
    assert.equal(n(), 2);
    go({ center: 5 });
    assert.equal(n(), 3);
    go({ center: 2 });
    go({ fdbk: 0 });
    assert.equal(n(), 3);
    go({ fdbk: 0.7 });
    assert.equal(n(), 4);
    go({ mix: 1 });
    go({ fdbk: 0.4 });
    assert.equal(n(), 5);
    go({ fdbk: -0.7 });
    assert.equal(n(), 5, 'MIX is still 100%: half the task');
    go({ mix: 0.5 });
    assert.equal(n(), 6);
    go({ fdbk: 0.4 });
    go({ rate: 5 });
    assert.equal((r.view() as V).kind, 'free');
  });
  it('step 5 needs MIX 100% first, with FDBK on −70%: MIX 50% EVEN alone does not count', () => {
    const at5 = items.findIndex((it: { kind: string; step?: { id: string } }) => it.kind === 'step' && it.step?.id === 'flanger.hollow');
    let s: Record<string, number | string | boolean> = { ...START, mix: 0.5, fdbk: 0.4 };
    const r = F.createWalkRunner(walk, s, at5);
    s = { ...s, fdbk: -0.7 };
    r.setState(s);
    s = { ...s, mix: 0.5, center: 2.1 };
    r.setState(s);
    assert.equal((r.view() as V).n, 5);
    s = { ...s, mix: 1 };
    r.setState(s);
    s = { ...s, mix: 0.5 };
    r.setState(s);
    assert.equal((r.view() as V).n, 6, 'then 100% → 50% EVEN: done');
  });
  it('step 2: the slider is judged on release, then the 1 s beat', () => {
    const at2 = items.findIndex((it: { kind: string; step?: { id: string } }) => it.kind === 'step' && it.step?.id === 'flanger.spacing');
    let s: Record<string, number | string | boolean> = { ...START };
    const r = F.createWalkRunner(walk, s, at2, { deferDone: true });
    const g = SG.createDoneGate(() => r);
    const feed = (o: Record<string, number>, dragging: boolean, t: number) => {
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
  it('Show me: every step but ▶ can be shown, through the page’s own setters', () => {
    const setters = Object.fromEntries([...PARAMS.map((p) => p.name), 'source'].map((n) => [n, { set: () => {} }]));
    const showable = walk.steps.filter((s) => s.done && E.ruleShowable(s.done, setters)).map((s) => s.id);
    assert.deepEqual(showable, ['flanger.spacing', 'flanger.feedback', 'flanger.wet', 'flanger.hollow', 'flanger.rate']);
    assert.deepEqual(E.showMePlan(step('flanger.spacing').done as Rule, START), [
      { param: 'center', value: 0.5 },
      { param: 'center', value: 5 },
    ]);
    assert.deepEqual(E.showMePlan(step('flanger.hollow').done as Rule, { ...START, mix: 1 }), [
      { param: 'fdbk', value: -0.7 },
      { param: 'mix', value: 1 },
      { param: 'mix', value: 0.5 },
    ]);
  });
});

describe('7. words: every instruction names what to tap, what opens, what to pick, exactly as drawn', () => {
  /** Every option label the Flanger page draws. */
  const LABELS = new Set<string>([...FLANGER.matchAll(/\{ label: '([^']+)', value:/g)].map((m) => m[1]));
  const cfg = code('src/screens/lab/fxLabConfigs.tsx');
  assert.match(cfg, /const SRC_PINK = \{ label: 'PINK NOISE'/);
  assert.match(cfg, /const SRC_WHITE = \{ label: 'WHITE NOISE'/);
  LABELS.add('PINK NOISE');
  LABELS.add('WHITE NOISE');
  /** Option-like words in an instruction. */
  const quoted = (t: string): string[] =>
    [...t.replace(/\b0\.50 to 5\.0 ms\b|\b0\.50 ms\b|\b5\.0 ms\b|\b2\.0 ms\b/g, '').matchAll(/[−-]70% HOLLOW|70% METALLIC|50% EVEN|\d+(?:\.\d+)? Hz(?: JET| WARBLE)?|\d+%|PINK NOISE|WHITE NOISE/g)].map((m) => m[0]);
  const texts = () => [
    ...walk.tour.map((c) => ({ id: `tour.${c.id}`, text: c.line, tray: ['sweep', 'fdbk', 'mix', 'src'].includes(c.id) })),
    ...walk.tour.flatMap((c) => (c.requires ?? []).map((r) => ({ id: `tour.${c.id}.restore`, text: r.restore, tray: false }))),
    ...walk.steps.map((s) => ({ id: s.id, text: [...(s.keep ?? []).map((k) => k.hint), s.do].join(' '), tray: false })),
    ...walk.steps.flatMap((s) => (s.requires ?? []).map((r) => ({ id: `${s.id}.restore`, text: r.restore, tray: false }))),
  ];
  it('RATCHET: a tour card that opens a row says so, and says what to pick', () => {
    for (const t of texts().filter((x) => x.tray)) {
      assert.match(t.text, /\b(A row|Two rows) of settings opens?\b/, `${t.id}: does not say what opens`);
      // Age-13 pass (rule 34): "A row of settings opens. Pick …" is its own sentence.
      assert.match(t.text, /\b[Pp]ick\b/, `${t.id}: does not say what to pick`);
      assert.ok(quoted(t.text).length > 0, t.id);
    }
    // Every chip of each key, never a compressed range.
    assert.match(walk.tour.find((c) => c.id === 'fdbk')!.line, /Pick 0%, 40%, 70% METALLIC or −70% HOLLOW/);
    assert.match(walk.tour.find((c) => c.id === 'sweep')!.line, /RATE 0\.1 Hz \(hertz\), 0\.2 Hz JET, 1 Hz or 5 Hz WARBLE, and DEPTH 30%, 50% or 90%/);
    assert.match(walk.tour.find((c) => c.id === 'mix')!.line, /Pick 50% EVEN or 100%/);
    assert.match(walk.tour.find((c) => c.id === 'src')!.line, /Pick PINK NOISE or WHITE NOISE/);
  });
  it('RATCHET: every option label quoted is drawn on the page, character for character (the minus in −70% is U+2212)', () => {
    for (const t of texts()) for (const q of quoted(t.text)) assert.ok(LABELS.has(q) || /^\d+%$/.test(q) && [...LABELS].some((l) => l.startsWith(q)) || /^\d+(\.\d+)? Hz$/.test(q) && [...LABELS].some((l) => l.startsWith(q)), `${t.id}: "${q}" is not a label on the page`);
    for (const t of texts()) assert.doesNotMatch(t.text, /-70%/, `${t.id}: a hyphen, not the page's minus sign`);
  });
  it('action → result: the tap first, then (its own sentence) what changes and where to look', () => {
    for (const c of walk.tour.filter((x) => ['center', 'sweep', 'fdbk', 'mix', 'src'].includes(x.id))) {
      assert.match(c.line, c.id === 'center' ? /Drag the slider/ : /^Tap [A-Z]+\b/, c.id);
      assert.ok(c.line.split(/(?<=\.)\s+/).length >= 2, `${c.id}: the result is its own sentence`);
      assert.match(c.line, /OUT|IN/, `${c.id}: says where to look`);
    }
  });
  it('the effect described accurately: FDBK raises the peaks only at 70% METALLIC (−70% HOLLOW draws flat at 50% EVEN)', () => {
    const fdbk = walk.tour.find((c) => c.id === 'fdbk')!.line;
    assert.match(fdbk, /At 70% METALLIC the peaks between the notches on the OUT side rise/);
    assert.doesNotMatch(fdbk, /\bMore FDBK\b/);
  });
});

describe('8. the opening card, abbreviations, done lines', () => {
  const PARTS = /[▸▶ⓘ■]|\b(IN|OUT|CENTER|SWEEP|RATE|DEPTH|FDBK|MIX|SOURCE|PINK|WHITE|JET|WARBLE|METALLIC|HOLLOW|GUIDE ME|LAB NOTES|DESIGNED RESPONSE)\b/;
  it('RATCHET: the opening card calms: learn ≤ 90 characters, two sentences, no control or screen-part names', () => {
    const { learn, next } = walk.walkIntro!;
    assert.ok(learn.length <= 90, `${learn.length}`);
    assert.equal(`${learn} ${next}`.split(/(?<=[.!?])\s+/).filter((x) => x.trim()).length, 2);
    assert.doesNotMatch(`${learn} ${next}`, PARTS);
    assert.doesNotMatch(`${learn} ${next}`, /\byour\b/i);
    assert.match(next, /^You’ll set the sweep yourself/);
  });
  const map = walk.abbreviations ?? {};
  const TOKEN: Record<string, RegExp> = { FDBK: /\bFDBK\b/, ms: /\d\s?ms\b/, Hz: /\bHz\b/ };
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
  it('the map: FDBK (FEEDBACK), ms (milliseconds), Hz (hertz)', () => {
    assert.deepEqual(map, { FDBK: 'FEEDBACK', ms: 'milliseconds', Hz: 'hertz' });
  });
  it('RATCHET: the first card that uses each short form writes it out; a line that can show any time always does', () => {
    for (const abbr of Object.keys(map)) {
      const first = inOrder().find((t) => TOKEN[abbr].test(t.text));
      if (first) assert.ok(explained(first.text, abbr), `${abbr} first appears on ${first.id} without (${map[abbr]})`);
    }
    for (const t of anyTime()) for (const abbr of Object.keys(map)) if (TOKEN[abbr].test(t.text)) assert.ok(explained(t.text, abbr), `${t.id}: ${abbr} not written out`);
  });
  it('RATCHET: every ALL-CAPS short word (2–5 letters) is a plain word or an on-screen label, or it is in the map', () => {
    const KNOWN = new Set(['IN', 'OUT', 'CENTER', 'SWEEP', 'RATE', 'DEPTH', 'MIX', 'EVEN', 'PINK', 'NOISE', 'WHITE', 'JET', 'SOURCE', 'LAB', 'NOTES', 'GUIDE', 'ME', 'STEP', 'BY']);
    const unknown = new Set<string>();
    for (const t of [...inOrder(), ...anyTime()]) for (const m of t.text.matchAll(/\b[A-Z]{2,5}\b/g)) if (!KNOWN.has(m[0]) && !(m[0] in map)) unknown.add(m[0]);
    assert.deepEqual([...unknown], []);
  });
  it('RATCHET: every step says what the student did: ≤ 60 characters, "You …", the exact labels', () => {
    for (const s of walk.steps) {
      assert.ok(s.doneLine && s.doneLine.length <= SG.DONE_LINE_MAX, `${s.id}: ${s.doneLine?.length}`);
      assert.match(s.doneLine!, /^You /, s.id);
    }
    assert.equal(step('flanger.hollow').doneLine, 'You set FDBK to −70% HOLLOW, then MIX to 50% EVEN.');
  });
  it('RATCHET (rule 34, owner 2026-11-30): age-13 words, no figurative verbs, no colon or semicolon chains in the walk’s own lines', () => {
    const FIGURATIVE = /\b(lifts?|packs?|tames?|colou?rs?|smears?|swallows?|carves?|rides?|crowds?)\b/i;
    for (const t of [...inOrder(), ...anyTime()]) assert.doesNotMatch(t.text, FIGURATIVE, `${t.id}: ${t.text}`);
    // "The display:" is a label; any other colon or semicolon joins two clauses.
    const own = [walk.walkIntro!.learn, walk.walkIntro!.next, ...walk.tour.map((c) => c.line.replace(/^The display: /, '')), walk.freePlay, ...walk.steps.flatMap((s) => [s.doneLine ?? '', ...(s.keep ?? []).map((k) => k.hint), ...(s.requires ?? []).map((r) => r.restore)])];
    for (const t of own) assert.doesNotMatch(t, /[:;]/, t);
  });
});
