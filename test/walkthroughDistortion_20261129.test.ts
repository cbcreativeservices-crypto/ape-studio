/**
 * Guided walkthrough, WAVE 1: the DISTORTION lab's EXPLORE walk
 * (src/screens/lab/walks/distortionWalk.ts), pinned to the builder guide Part 2H
 * and docs/walkthrough/CALLOUT_RULEBOOK.md, plus what is special to this lab:
 *   • DRIVE is the teaching slider, snapped to whole dB (+6 … +36), so ±4 %
 *     of +12 and +24 takes exactly one value;
 *   • OVERSAMPLING is heard, never drawn: its step waits on NEXT and needs ▶;
 *   • the wave reaches the 0 dBFS lines only at MIX 100%, and HARD cuts
 *     nothing below +20 dB (the −20 dBFS sine × DRIVE), so the words that say
 *     so declare it;
 *   • the effect described accurately: clipping flattens the wave's peaks and
 *     adds harmonics; MIX 50% PARALLEL blends the undriven input back in;
 *   • `source` reads 'sine' for both sine sources, so steps 4 and 5 judge
 *     `srcHz` (the generator frequency the page reports).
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

const { DISTORTION_WALK } = await import('../src/screens/lab/walks/distortionWalk.ts');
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

const walk = DISTORTION_WALK!;
type Walk = typeof walk;
type Step = Walk['steps'][number];
type Rule = NonNullable<Step['done']>;
const lower = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
const asList = <X,>(a: X | X[] | undefined): X[] => (a == null ? [] : Array.isArray(a) ? a : [a]);
const step = (id: string) => walk.steps.find((s) => s.id === id)!;

const CONFIGS = code('src/screens/lab/fxLabConfigs.tsx');
const DIST = CONFIGS.slice(CONFIGS.indexOf('const distConfig: FxLabConfig = {'), CONFIGS.indexOf('export const DistortionLabScreen'));

/** The page's controls by walk name (FxLabScreen fxWalkName: short ?? label). */
const PARAMS = [...DIST.matchAll(/label: '([^']+)'(?:, short: '([^']+)')?, paramId: P\.(\w+)/g)].map((m) => ({ name: lower(m[2] ?? m[1]), id: m[3] }));
const BEZEL = [...DIST.matchAll(/\{ k: '([A-Z]+)', paramId: P\.\w+/g)].map((m) => lower(m[1]));
/** What each control can reach, read from the source and pinned here. */
const REACH: Record<string, { min: number; max: number; whole?: boolean } | number[]> = {
  drive: { min: 6, max: 36, whole: true },
  type: [0, 1, 2],
  oversampling: [1, 0],
  mix: [1, 0.5],
  srcHz: [220, 5000],
};
/** The defaults the page opens with. */
const START = { drive: 24, type: 0, oversampling: 1, mix: 1, source: 'sine', srcHz: 220, playing: false, tempo: 0 };
/** Every value the DRIVE slider can land on (snap: Math.round). */
const DRIVE_GRID = [...Array(31).keys()].map((i) => i + 6);

describe('0. the page, read from the source', () => {
  it('the Distortion controls by name, its readouts, its sources, its defaults', () => {
    assert.deepEqual(PARAMS.map((p) => p.name), ['drive', 'type', 'oversampling', 'mix']);
    assert.deepEqual(BEZEL, ['type', 'drive', 'mix']);
    assert.match(DIST, /initial: 24,\s*fader: \{ min: 6, max: 36, snap: Math\.round,/);
    assert.match(DIST, /\{ label: 'HARD \(FLAT TOPS\)', value: 0 \},\s*\{ label: 'SOFT \(ROUNDED\)', value: 1 \},\s*\{ label: 'TUBE \(LOPSIDED\)', value: 2 \},\s*\],\s*initial: 0,/);
    assert.match(DIST, /\{ label: 'ON \(CLEAN\)', value: 1 \},\s*\{ label: 'OFF \(ALIASING\)', value: 0 \},\s*\],\s*initial: 1,/);
    assert.match(DIST, /\{ label: '100%', value: 1 \},\s*\{ label: '50% PARALLEL', value: 0\.5 \},\s*\],\s*initial: 1,/);
    assert.match(DIST, /sources: \[srcSine\(220\), SRC_SINE_5K, SRC_PINK\]/);
    assert.match(CONFIGS, /label: 'SINE 5 kHz',/);
    assert.match(CONFIGS, /const srcSine = \(hz: number\) => \(\{ label: `SINE \$\{hz\} Hz`/);
    assert.match(CONFIGS, /const SOURCE_PEAK_DB = -20;/);
  });
  it('the walk is registered for the Distortion lab', () => {
    assert.equal(fxWalkFor('distortion'), walk);
    assert.equal(walk.id, 'distortion.explore');
    assert.equal(walk.title, 'DISTORTION LAB');
  });
  it('the two sines: `source` reads sine for both, so steps 4 and 5 judge `srcHz`, the pitch the page reports (SOURCE lights for it)', () => {
    const fx = code('src/screens/lab/FxLabScreen.tsx');
    assert.match(fx, /case GEN_MODES\.sine: return 'sine';/);
    assert.match(fx, /walkRaw\.srcHz = sources\[sourceIdx\]\.gen\.frequency \?\? 0;/);
    assert.match(fx, /out\.srcHz = \{/);
    const hz = (id: string) => E.ruleLeaves(step(id).done as Rule).filter((r: Rule) => 'param' in r && r.param === 'srcHz').map((r: Rule) => (r as { eq: number }).eq);
    assert.deepEqual(hz('distortion.aliasing'), [5000]);
    assert.deepEqual(hz('distortion.parallel'), [220]);
    for (const s of walk.steps) assert.ok(!E.ruleLeaves(s.done as Rule).some((r: Rule) => 'state' in r && r.state === 'source'), `${s.id}: 'sine' cannot tell the two apart`);
    assert.equal(TO.paramControl(walk, 'srcHz'), 'src');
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
  it('the Try steps are content.ts’s Distortion steps, word for word, each with a unique id', () => {
    const src = LAB_LESSONS.distortion.steps ?? [];
    assert.equal(walk.steps.length, 5);
    walk.steps.forEach((s: Step, i: number) => {
      assert.equal(s.do, src[i].walkDo ?? src[i].do);
      assert.equal(s.notice, src[i].notice);
      assert.equal(s.why, src[i].why);
    });
    const ids = walk.steps.map((s: Step) => s.id);
    assert.deepEqual(ids, ['distortion.gain', 'distortion.clip', 'distortion.lopsided', 'distortion.aliasing', 'distortion.parallel']);
    assert.equal(new Set(ids).size, ids.length);
  });
  it('every anchor names a real key, readout or spot on this page; no lane but DRIVE’s', () => {
    for (const s of walk.steps) for (const a of [...asList(s.anchor), ...asList(s.noticeAnchor)]) assert.ok(valid.has(a), `${s.id}: ${a}`);
    for (const c of walk.tour) for (const a of [...asList(c.anchor), ...(c.introduces ?? [])]) assert.ok(valid.has(a), `${c.id}: ${a}`);
    for (const a of walk.introduces) assert.ok(valid.has(a), a);
    const lanes = new Set(JSON.stringify(walk).match(/lane:[a-z]+/g));
    assert.deepEqual([...lanes], ['lane:drive'], 'only DRIVE has the slider');
  });
  it('every DO step has a done rule; every value equals a real chip value exactly, or a whole dB in the fader’s range', () => {
    for (const s of walk.steps) {
      assert.ok(s.done, `${s.id}: a DO with no done rule`);
      for (const r of E.ruleLeaves(s.done as Rule)) {
        if ('state' in r) {
          assert.ok(['playing', 'source'].includes(r.state), `${s.id}: ${r.state}`);
          if (r.state === 'source') assert.ok(['sine', 'pink'].includes(String(r.eq)), `${s.id}: source ${r.eq}`);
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
            assert.ok(v >= reach.min - 0.01 && v <= reach.max + 0.01, `${s.id}: ${r.param} ${v} outside ${reach.min}–${reach.max}`);
          }
          assert.ok(DRIVE_GRID.some((v) => E.leafHolds(r, { drive: v })), `${s.id}: no whole dB meets ${JSON.stringify(r)}`);
        }
      }
    }
  });
  it('DRIVE: +12, +36 and +24 each accept exactly the one whole-dB value the words quote', () => {
    const accepts = (id: string) => DRIVE_GRID.filter((v) => E.ruleLeaves(step(id).done as Rule).filter((r: Rule) => 'param' in r && r.param === 'drive').every((r: Rule) => E.leafHolds(r, { drive: v })));
    assert.deepEqual(accepts('distortion.gain'), [12]);
    assert.deepEqual(accepts('distortion.clip'), [36]);
    assert.deepEqual(accepts('distortion.lopsided'), [24]);
    assert.deepEqual(accepts('distortion.parallel'), [24]);
  });
  it('only the OVERSAMPLING step waits on NEXT: it is heard, not drawn', () => {
    for (const s of walk.steps) assert.equal(s.needsSound, s.id === 'distortion.aliasing' ? true : undefined, s.id);
    assert.match(step('distortion.aliasing').notice, /The display doesn’t change\./);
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
  it('glass boxes sit inside the display (0–1); IN and OUT are measured from DistFlow', () => {
    for (const [k, b] of Object.entries(walk.glass ?? {}) as [string, { x: number; y: number; w: number; h: number }][]) {
      assert.ok(b.x >= 0 && b.y >= 0 && b.w > 0 && b.h > 0 && b.x + b.w <= 1.0001 && b.y + b.h <= 1.0001, k);
    }
    const anim = code('src/screens/lab/fxAnim.tsx');
    const dist = anim.slice(anim.indexOf('function DistFlow('), anim.indexOf('function DistFlow(') + 4500);
    assert.match(dist, /const x = 6 \+ \(\(stageX - 16\) \* i\) \/ N;/, 'IN runs from 6 to stageX − 10');
    assert.match(dist, /const x = stageX \+ 10 \+ \(\(w - 6 - \(stageX \+ 10\)\) \* i\) \/ N;/, 'OUT runs from stageX + 10 to w − 6');
    assert.match(anim, /const STAGE_FRAC = 0\.42;/);
    assert.match(anim, /case 'distortion': return 'DRIVE';/, 'the green stage is labeled DRIVE');
    assert.ok(walk.glass!.in.x + walk.glass!.in.w <= 0.42 && walk.glass!.out.x >= 0.42, 'IN left of the stage, OUT right of it');
  });
});

describe('3. tour: one card per thing on screen, in screen order', () => {
  const controlOf = (a: string) => (a === 'play' ? 'play' : a.replace(/^(key|lane|chip):/, ''));
  const LABEL: Record<string, RegExp> = { drive: /DRIVE/, type: /TYPE/, oversampling: /OVERSAMPLING/, mix: /MIX/, src: /SOURCE/, play: /play button/, display: /display/i };
  const word = (a: string) => LABEL[a === 'display' ? 'display' : controlOf(a.replace(/^bezel:/, ''))] ?? /$^/;
  it('every dock key, every readout and the display is introduced, each by a card that names it', () => {
    const need = ['display', 'play', 'lane:drive', 'key:drive', 'key:type', 'key:oversampling', 'key:mix', 'key:src', ...BEZEL.map((b) => `bezel:${b}`)];
    for (const n of need) assert.ok(walk.introduces.includes(n as never), `${n} is not introduced`);
    for (const a of walk.introduces) {
      const ok = walk.tour.some((c) => (c.introduces ?? []).includes(a) && word(a).test(c.line));
      assert.ok(ok, `${a}: no card names it`);
    }
  });
  it('one card per dock control, in dock order, then ▶; never one card for the whole dock', () => {
    const cards = walk.tour.filter((c) => (c.introduces ?? []).some((a) => /^(key:|lane:|play$)/.test(a)));
    assert.deepEqual(cards.map((c) => controlOf((c.introduces ?? [])[0])), ['drive', 'type', 'oversampling', 'mix', 'src', 'play']);
    assert.deepEqual(walk.tour.map((c) => c.id), ['display', 'readouts', 'drive', 'type', 'oversampling', 'mix', 'src', 'play']);
    for (const c of walk.tour) assert.ok(!asList(c.anchor).includes('dock'), c.id);
  });
  it('RATCHET: DRIVE’s key and slider are ONE card that pulses the slider; no two cards in a row ask for the same action', () => {
    const drive = walk.tour.filter((c) => (c.introduces ?? []).some((a) => controlOf(a) === 'drive'));
    assert.equal(drive.length, 1);
    assert.deepEqual([...(drive[0].introduces ?? [])].sort(), ['key:drive', 'lane:drive']);
    assert.deepEqual(drive[0].tapTargets, ['lane:drive']);
    assert.doesNotMatch(drive[0].line, /Tap DRIVE/, 'DRIVE is already on the slider');
    const action = (c: (typeof walk.tour)[number]) => [...new Set((c.tapTargets ?? []).map(controlOf))].sort().join('|');
    for (let i = 1; i < walk.tour.length; i++) {
      const a = action(walk.tour[i - 1]);
      if (a) assert.notEqual(action(walk.tour[i]), a, `${walk.tour[i - 1].id} → ${walk.tour[i].id}`);
    }
  });
  it('the connection: each control card lights its readout (where it has one) and the part of the display it changes', () => {
    const lit = (id: string) => asList(walk.tour.find((c) => c.id === id)!.anchor);
    for (const [id, cell] of [['drive', 'bezel:drive'], ['type', 'bezel:type'], ['mix', 'bezel:mix']]) assert.ok(lit(id).includes(cell as never), `${id} → ${cell}`);
    for (const id of ['drive', 'type', 'oversampling', 'mix']) assert.ok(lit(id).includes('glass:out' as never), `${id} → OUT`);
    assert.ok(lit('src').includes('glass:in' as never), 'SOURCE → IN');
    for (const s of walk.steps) assert.ok(asList(s.anchor).some((a) => /^glass:/.test(a) || a === 'display'), `${s.id}: no part of the display`);
    for (const s of walk.steps) assert.ok(asList(s.noticeAnchor ?? s.anchor).some((a) => /^(glass:|bezel:|key:)/.test(a) || a === 'display'), `${s.id}: NOTICE points at nothing on screen`);
  });
  it('touch lights: every control lights a watch spot; ▶ and the source their own keys', () => {
    assert.equal(TO.paramControl(walk, 'source'), 'src');
    assert.equal(TO.paramControl(walk, 'playing'), 'play');
    assert.deepEqual(TO.touchSpots(walk, 'drive').sort(), ['bezel:drive', 'glass:out', 'key:drive', 'lane:drive']);
    for (const c of ['lane:drive', 'key:drive', 'key:type', 'key:oversampling', 'key:mix', 'key:src', 'play']) {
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
    drive: /DRIVE/, type: /TYPE|HARD \(FLAT TOPS\)/, oversampling: /OVERSAMPLING/, mix: /MIX/,
    src: /SOURCE/, play: /play button/, guideMe: /GUIDE ME/, info: /ⓘ/,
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
    assert.deepEqual(step('distortion.gain').tapTargets, ['key:type', 'chip:type', 'lane:drive', 'play']);
    assert.deepEqual(step('distortion.clip').tapTargets, ['key:type', 'chip:type', 'lane:drive']);
    assert.deepEqual(step('distortion.lopsided').tapTargets, ['lane:drive', 'key:type', 'chip:type']);
    assert.deepEqual(step('distortion.aliasing').tapTargets, ['key:type', 'chip:type', 'key:src', 'chip:src', 'key:oversampling', 'chip:oversampling']);
    assert.deepEqual(step('distortion.parallel').tapTargets, ['key:type', 'chip:type', 'lane:drive', 'key:src', 'chip:src', 'key:mix', 'chip:mix']);
  });
  const now = (id: string, st: Record<string, unknown>, tray: string | null = null) => {
    const s = step(id);
    return TT.pulseTargets(s.tapTargets!, { walk, rule: s.done, keep: (s.keep ?? []).map((k) => k.rule), state: { ...START, ...st }, used: new Set<string>(), tray }, () => true);
  };
  it('the pulse walks the DO one target at a time, skipping what is already right', () => {
    // Step 1 from the start: HARD is already there, so DRIVE pulses first.
    assert.deepEqual(now('distortion.gain', {}), ['lane:drive']);
    assert.deepEqual(now('distortion.gain', { type: 2 }), ['key:type']);
    assert.deepEqual(now('distortion.gain', { type: 2 }, 'type'), ['chip:type']);
    assert.deepEqual(now('distortion.gain', { drive: 12 }), ['play']);
    // Step 2: TYPE (its keep) only while it is off HARD.
    assert.deepEqual(now('distortion.clip', { drive: 12, type: 1 }), ['key:type']);
    assert.deepEqual(now('distortion.clip', { drive: 12 }), ['lane:drive']);
    // Step 3: DRIVE to +24 first, then TYPE (its seq keeps the pulse until both ends are passed).
    assert.deepEqual(now('distortion.lopsided', { drive: 36 }), ['lane:drive']);
    assert.deepEqual(now('distortion.lopsided', { drive: 24 }), ['key:type']);
    // Step 4: HARD is right, so SOURCE pulses, then OVERSAMPLING once SINE 5 kHz is on.
    assert.deepEqual(now('distortion.aliasing', {}), ['key:src']);
    assert.deepEqual(now('distortion.aliasing', {}, 'src'), ['chip:src']);
    assert.deepEqual(now('distortion.aliasing', { srcHz: 5000 }), ['key:oversampling']);
    // Step 5 after step 4 (SINE 5 kHz): SOURCE, then MIX; TYPE and DRIVE (keeps) only while off.
    assert.deepEqual(now('distortion.parallel', { srcHz: 5000 }), ['key:src']);
    assert.deepEqual(now('distortion.parallel', {}), ['key:mix']);
    assert.deepEqual(now('distortion.parallel', { drive: 30 }), ['lane:drive']);
  });
});

describe('5. the text is always true for what is on screen', () => {
  it('every step declares what its NOTICE needs (an empty list = checked, needs nothing)', () => {
    for (const s of walk.steps) assert.ok(Array.isArray(s.requires), s.id);
    for (const c of walk.tour) assert.ok(Array.isArray(c.requires), c.id);
  });
  /** Does the step (done + requires + keep) pin this param to a value `ok` accepts? */
  const pins = (s: Step, param: string, ok: (v: number) => boolean) =>
    [...E.ruleLeaves(s.done as Rule), ...(s.requires ?? []).flatMap((r) => E.ruleLeaves(r.rule)), ...(s.keep ?? []).flatMap((k) => E.ruleLeaves(k.rule))].some(
      (r: Rule) => 'param' in r && r.param === param && (('eq' in r && ok(r.eq as number)) || ('min' in r && r.min != null && ok(r.min)) || ('near' in r && ok(r.near))),
    );
  it('RATCHET: a NOTICE that says the wave reaches the 0 dBFS lines counts only at MIX 100% (50% PARALLEL keeps it at about half their height)', () => {
    for (const s of walk.steps) {
      if (!/\bflat on the 0 dBFS lines\b|\bpast the 0 dBFS line\b/.test(s.notice)) continue;
      assert.ok(pins(s, 'mix', (v) => v === 1), `${s.id}: says nothing about MIX`);
    }
    assert.ok(pins(step('distortion.clip'), 'type', (v) => v === 0), 'cut flat: HARD (FLAT TOPS)');
    assert.ok(pins(step('distortion.clip'), 'drive', (v) => v > 20), 'cut flat: past +20 dB');
  });
  it('the model behind the words: HARD cuts nothing at +12 dB and sits on the lines at +36; 50% PARALLEL halves it at +24', () => {
    const peak = (db: number) => Math.pow(10, (-20 + db) / 20);
    assert.ok(peak(12) < 1 && Math.round(20 * Math.log10(peak(12))) === -8, '+12 dB: −8 dBFS, under the ceiling');
    assert.ok(peak(20) <= 1.0000001 && peak(21) > 1, 'HARD starts to cut past +20 dB');
    // At +36 dB the sine sits on the ceiling wherever |sin| > 1/6.31: about 90 % of each cycle.
    const onCeil = [...Array(3600).keys()].filter((i) => Math.abs(Math.sin((i / 3600) * 2 * Math.PI)) * peak(36) >= 1).length / 3600;
    assert.ok(onCeil > 0.85 && onCeil < 0.95, `${onCeil}`);
    assert.ok(Math.abs(0.5 * 1 + 0.5 * 0.1 - 0.55) < 1e-9, '0.55 of the lines at +24 dB, 50% PARALLEL');
    // MIX 50% always makes the wave smaller: the shaped peak is over 0.1 at every DRIVE.
    for (const db of DRIVE_GRID) assert.ok(0.5 * Math.min(1, peak(db)) + 0.05 < Math.min(1, peak(db)), `${db} dB`);
  });
  it('RATCHET: a step’s `requires` never names a value the NEXT step’s DO changes (TYPE HARD rides as a keep)', () => {
    for (let i = 0; i + 1 < walk.steps.length; i++) {
      for (const r of walk.steps[i].requires ?? []) assert.equal(RQ.nextTaskBreaks(r, walk.steps[i + 1]), false, `${walk.steps[i].id} → ${walk.steps[i + 1].id}`);
    }
    assert.deepEqual(step('distortion.clip').keep!.map((k) => k.rule), [{ param: 'type', eq: 0 }]);
    assert.deepEqual(step('distortion.aliasing').keep!.map((k) => k.rule), [{ param: 'type', eq: 0 }]);
    assert.deepEqual(step('distortion.gain').keep!.map((k) => k.rule), [{ param: 'type', eq: 0 }]);
    assert.deepEqual(step('distortion.parallel').keep!.map((k) => k.rule), [{ param: 'type', eq: 0 }, { param: 'drive', near: 24 }]);
  });
  it('step 1 on SOFT and step 5 at +30 dB on TUBE: the keep lines lead; all right, the DO alone (rule 31: never "set TYPE to HARD" while it is HARD)', () => {
    assert.deepEqual(RQ.stepDoNow(step('distortion.gain'), { ...START, type: 1 }).lead, ['First, TYPE needs to read HARD (FLAT TOPS): tap TYPE and pick HARD (FLAT TOPS).']);
    assert.deepEqual(RQ.stepDoNow(step('distortion.gain'), START).lead, []);
    assert.doesNotMatch(step('distortion.gain').do, /TYPE|HARD/);
    assert.deepEqual(RQ.stepDoNow(step('distortion.parallel'), { ...START, type: 2, drive: 30 }).lead, [
      'First, TYPE needs to read HARD (FLAT TOPS): tap TYPE and pick HARD (FLAT TOPS).',
      'Then DRIVE needs to read +24 dB: drag the DRIVE slider to +24 dB.',
    ]);
    assert.deepEqual(RQ.stepDoNow(step('distortion.parallel'), START).lead, []);
    for (const id of ['distortion.aliasing', 'distortion.parallel']) assert.doesNotMatch(step(id).do, /\bKeep\b|HARD|DRIVE/, id);
  });
  it('step 3’s NOTICE says what is on screen when it shows (HARD, the task’s last pick) and what TUBE did (rule 15)', () => {
    assert.match(step('distortion.lopsided').notice, /^On TUBE the top flattened lower than the bottom, which edged just past the 0 dBFS line\. On HARD, top and bottom are cut flat alike\.$/);
    const last = (step('distortion.lopsided').done as { all: Rule[] }).all.find((r) => 'seq' in r) as { seq: Rule[] };
    assert.deepEqual(last.seq[last.seq.length - 1], { param: 'type', eq: 0 });
  });
  it('THE DISPLAY card on PINK NOISE: the restore line names the sine; the TYPE card at +12 dB asks for +24 dB', () => {
    const display = walk.tour.find((c) => c.id === 'display')!;
    assert.equal(RQ.viewRestore({ kind: 'tour', at: 1, card: display, first: false }, START), null);
    const r = RQ.viewRestore({ kind: 'tour', at: 1, card: display, first: false }, { ...START, source: 'pink' });
    assert.ok(r);
    assert.deepEqual(r.tap, ['key:src', 'chip:src']);
    assert.match(r.lines[0], /pick SINE 220 Hz \(hertz\)/);
    const type = walk.tour.find((c) => c.id === 'type')!;
    assert.equal(RQ.viewRestore({ kind: 'tour', at: 4, card: type, first: false }, START), null);
    assert.deepEqual(RQ.viewRestore({ kind: 'tour', at: 4, card: type, first: false }, { ...START, drive: 12 })!.tap, ['lane:drive']);
    assert.equal(RQ.viewRestore({ kind: 'tour', at: 2, card: walk.tour.find((c) => c.id === 'readouts')!, first: false }, { ...START, source: 'pink', mix: 0.5 }), null, 'the readouts card needs nothing');
  });
  it('step 2 with TYPE on SOFT and MIX on 50%: "First, …" leads with MIX, then the TYPE keep; all right, the DO alone', () => {
    const s2 = step('distortion.clip');
    assert.deepEqual(RQ.stepDoNow(s2, { ...START, type: 1, mix: 0.5 }).lead, [
      'First, to see the wave reach the red 0 dBFS (decibels full scale) lines, tap MIX and pick 100%: 50% PARALLEL keeps it smaller.',
      'Then TYPE needs to read HARD (FLAT TOPS): tap TYPE and pick HARD (FLAT TOPS).',
    ]);
    assert.deepEqual(RQ.stepDoNow(s2, START).lead, []);
  });
  it('step 4 stopped: "First, … tap ▶" leads; playing, the DO alone', () => {
    const s4 = step('distortion.aliasing');
    assert.deepEqual(RQ.stepDoNow(s4, START).lead, ['First, to hear it, tap the play button at the top to play.']);
    assert.deepEqual(RQ.stepDoNow(s4, { ...START, playing: true }).lead, []);
  });
  it('RATCHET: every step counts only with its requirements met (flow.ts stepRule)', () => {
    for (const s of walk.steps) {
      const rule = JSON.stringify(F.stepRule(s));
      for (const r of s.requires ?? []) assert.ok(rule.includes(JSON.stringify(r.rule)), `${s.id}: ${JSON.stringify(r.rule)}`);
      for (const k of s.keep ?? []) assert.ok(JSON.stringify(s.done).includes(JSON.stringify(k.rule)), `${s.id}: what the keep asks for, the step needs`);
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
    const view = () => r.view() as V;
    assert.equal(view().n, 1);
    go({ drive: 12 });
    assert.equal(view().n, 1, '▶ not pressed yet');
    go({ playing: true });
    assert.equal(view().n, 2);
    go({ drive: 35 });
    assert.equal(view().n, 2, '+35 is not all the way');
    go({ drive: 36 });
    assert.equal(view().n, 3);
    go({ type: 2 });
    go({ type: 0 });
    assert.equal(view().n, 3, 'TUBE → HARD at +36 dB does not count: DRIVE is not at +24');
    go({ drive: 24 });
    assert.equal(view().n, 3);
    go({ type: 2 });
    assert.equal(view().n, 3, 'TUBE alone is half the task');
    go({ type: 0 });
    assert.equal(view().n, 4);
    go({ oversampling: 0 });
    go({ oversampling: 1 });
    assert.equal(view().n, 4, 'still SINE 220 Hz: the task names SINE 5 kHz');
    go({ srcHz: 5000 });
    go({ oversampling: 0 });
    go({ oversampling: 1 });
    assert.equal(view().kind, 'listen', 'the OVERSAMPLING step waits on NEXT');
    r.next();
    assert.equal(view().n, 5);
    go({ mix: 0.5 });
    assert.equal(view().n, 5, 'still SINE 5 kHz');
    go({ mix: 1 });
    go({ srcHz: 220 });
    go({ mix: 0.5 });
    assert.equal(view().kind, 'free');
  });
  it('step 4 does not count while ▶ is off, and putting ▶ on does not finish it by itself', () => {
    const at4 = items.findIndex((it: { kind: string; step?: { id: string } }) => it.kind === 'step' && it.step?.id === 'distortion.aliasing');
    let s: Record<string, number | string | boolean> = { ...START, srcHz: 5000 };
    const r = F.createWalkRunner(walk, s, at4);
    const go = (o: Record<string, number | string | boolean>) => {
      s = { ...s, ...o };
      r.setState(s);
    };
    go({ oversampling: 0 });
    go({ oversampling: 1 });
    go({ playing: true });
    assert.equal((r.view() as V).kind, 'do');
    go({ oversampling: 0 });
    go({ oversampling: 1 });
    assert.equal((r.view() as V).kind, 'listen');
  });
  it('step 2: the slider is judged on release, then the 1 s beat', () => {
    const at2 = items.findIndex((it: { kind: string; step?: { id: string } }) => it.kind === 'step' && it.step?.id === 'distortion.clip');
    let s: Record<string, number | string | boolean> = { ...START, drive: 12 };
    const r = F.createWalkRunner(walk, s, at2, { deferDone: true });
    const g = SG.createDoneGate(() => r);
    const feed = (o: Record<string, number>, dragging: boolean, t: number) => {
      s = { ...s, ...o };
      return g.change(s, dragging, t);
    };
    assert.equal(feed({ drive: 36 }, true, 0), 'held', 'never mid-drag');
    assert.equal(feed({}, false, 10), 'done');
    assert.equal(g.tick(1009), false);
    assert.equal(g.tick(1010), true);
    assert.equal((r.view() as V).n, 3);
  });
  it('Show me: every step but the one with ▶ can be shown, through the page’s own setters (srcHz picks the source)', () => {
    const setters = Object.fromEntries([...PARAMS.map((p) => p.name), 'source', 'srcHz'].map((n) => [n, { set: () => {} }]));
    const showable = walk.steps.filter((s) => s.done && E.ruleShowable(s.done, setters)).map((s) => s.id);
    assert.deepEqual(showable, ['distortion.clip', 'distortion.lopsided', 'distortion.aliasing', 'distortion.parallel']);
    assert.deepEqual(E.showMePlan(step('distortion.aliasing').done as Rule, START), [
      { param: 'srcHz', value: 5000 },
      { param: 'oversampling', value: 0 },
      { param: 'oversampling', value: 1 },
    ]);
    assert.deepEqual(E.showMePlan(step('distortion.lopsided').done as Rule, { ...START, drive: 36 }), [
      { param: 'drive', value: 24 },
      { param: 'type', value: 2 },
      { param: 'type', value: 0 },
    ]);
  });
});

describe('7. words: every instruction names what to tap, what opens, what to pick, exactly as drawn', () => {
  /** Every option label the Distortion page draws. */
  const LABELS = new Set<string>([...DIST.matchAll(/\{ label: '([^']+)', value:/g)].map((m) => m[1]));
  for (const l of ['SINE 220 Hz', 'SINE 5 kHz', 'PINK NOISE']) LABELS.add(l);
  /** Option-like words in an instruction. */
  const quoted = (t: string): string[] =>
    [...t.matchAll(/HARD \(FLAT TOPS\)|SOFT \(ROUNDED\)|TUBE \(LOPSIDED\)|ON \(CLEAN\)|OFF \(ALIASING\)|50% PARALLEL|\d+%|SINE \d+ k?Hz|PINK NOISE/g)].map((m) => m[0]);
  const texts = () => [
    ...walk.tour.map((c) => ({ id: `tour.${c.id}`, text: c.line, tray: ['type', 'oversampling', 'mix', 'src'].includes(c.id) })),
    ...walk.tour.flatMap((c) => (c.requires ?? []).map((r) => ({ id: `tour.${c.id}.restore`, text: r.restore, tray: false }))),
    ...walk.steps.map((s) => ({ id: s.id, text: [...(s.keep ?? []).map((k) => k.hint), s.do].join(' '), tray: false })),
    ...walk.steps.flatMap((s) => (s.requires ?? []).map((r) => ({ id: `${s.id}.restore`, text: r.restore, tray: false }))),
  ];
  it('RATCHET: a tour card that opens a row says so, and lists every chip of its key', () => {
    for (const t of texts().filter((x) => x.tray)) {
      assert.match(t.text, /\bA row of settings opens\b/, `${t.id}: does not say what opens`);
      assert.match(t.text, /\bpick\b/, `${t.id}: does not say what to pick`);
      assert.ok(quoted(t.text).length > 0, t.id);
    }
    const line = (id: string) => walk.tour.find((c) => c.id === id)!.line;
    assert.match(line('type'), /pick HARD \(FLAT TOPS\), SOFT \(ROUNDED\) or TUBE \(LOPSIDED\)/);
    assert.match(line('oversampling'), /pick ON \(CLEAN\) or OFF \(ALIASING\)/);
    assert.match(line('mix'), /pick 100% or 50% PARALLEL/);
    assert.match(line('src'), /pick SINE 220 Hz \(hertz\), SINE 5 kHz or PINK NOISE/);
  });
  it('RATCHET: every option label quoted is drawn on the page, character for character', () => {
    for (const t of texts()) for (const q of quoted(t.text)) assert.ok(LABELS.has(q), `${t.id}: "${q}" is not a label on the page`);
  });
  it('action → result: the tap first, then (its own sentence) what changes and where to look', () => {
    for (const c of walk.tour.filter((x) => ['drive', 'type', 'oversampling', 'mix', 'src'].includes(x.id))) {
      assert.match(c.line, c.id === 'drive' ? /Drag the slider/ : /^Tap [A-Z]+\b/, c.id);
      assert.ok(c.line.split(/(?<=\.)\s+/).length >= 2, `${c.id}: the result is its own sentence`);
      assert.match(c.line, /OUT|IN|display/, `${c.id}: says where to look`);
    }
  });
  it('the effect described accurately: clipping flattens the peaks and adds harmonics; OVERSAMPLING is heard, not drawn; MIX blends the clean sound in', () => {
    const line = (id: string) => walk.tour.find((c) => c.id === id)!.line;
    assert.match(line('display'), /on the OUT side flattens at the red 0 dBFS[^.]*lines, clipping adds harmonics/);
    assert.match(line('oversampling'), /The display does not change/);
    assert.match(line('mix'), /blends the clean, undriven sound back in/);
    // Never "about half" on the MIX card: that holds only at high DRIVE (+12 dB: about 60 %).
    assert.doesNotMatch(line('mix'), /half/);
    // Never "louder" or "more harmonics" for MIX (it acts after the shaper).
    assert.doesNotMatch(line('mix'), /louder|more harmonics/);
  });
  it('no line points at a LAB NOTES part as the thing to watch (addendum): the NOTICEs point at OUT', () => {
    const all = [
      walk.walkIntro!.learn, walk.walkIntro!.next, walk.freePlay,
      ...walk.tour.flatMap((c) => [c.line, ...(c.requires ?? []).map((r) => r.restore)]),
      ...walk.steps.flatMap((s) => [s.do, s.notice, s.doneLine ?? '', ...(s.keep ?? []).map((k) => k.hint), ...(s.requires ?? []).map((r) => r.restore)]),
    ];
    for (const t of all) assert.doesNotMatch(t, /LAB NOTES|DESIGNED RESPONSE|caption/i, t);
    assert.match(step('distortion.gain').notice, /^On the OUT side the wave stays round, well under the red 0 dBFS lines/);
  });
});

describe('8. the opening card, abbreviations, done lines', () => {
  const PARTS = /[▸▶ⓘ■]|\b(IN|OUT|DRIVE|TYPE|OVERSAMPLING|MIX|SOURCE|HARD|SOFT|TUBE|SINE|PINK|PARALLEL|GUIDE ME|LAB NOTES|DESIGNED RESPONSE)\b/;
  it('RATCHET: the opening card calms: learn ≤ 90 characters, two sentences, no control or screen-part names', () => {
    const { learn, next } = walk.walkIntro!;
    assert.ok(learn.length <= 90, `${learn.length}`);
    assert.equal(`${learn} ${next}`.split(/(?<=[.!?])\s+/).filter((x) => x.trim()).length, 2);
    assert.doesNotMatch(`${learn} ${next}`, PARTS);
    assert.doesNotMatch(`${learn} ${next}`, /\byour\b/i);
    assert.match(next, /^You’ll bend the wave yourself/);
  });
  const map = walk.abbreviations ?? {};
  const TOKEN: Record<string, RegExp> = { dBFS: /\bdBFS\b/, dB: /\bdB\b/, Hz: /\bHz\b/, kHz: /\bkHz\b/ };
  /** Written out: "(decibels)", or for kHz the value in hertz, "(5,000 hertz)". */
  const explained = (t: string, abbr: string) => t.includes(`(${map[abbr]})`) || t.includes(`= ${map[abbr]}`) || (abbr === 'kHz' && /\d kHz \(\d[\d,]* hertz\)/.test(t));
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
  it('the map: dBFS, dB, Hz, kHz', () => {
    assert.deepEqual(map, { dBFS: 'decibels full scale', dB: 'decibels', Hz: 'hertz', kHz: '1,000 hertz' });
  });
  it('RATCHET: the first card that uses each short form writes it out; a line that can show any time always does', () => {
    for (const abbr of Object.keys(map)) {
      const first = inOrder().find((t) => TOKEN[abbr].test(t.text));
      assert.ok(first, `${abbr} is never used`);
      assert.ok(explained(first.text, abbr), `${abbr} first appears on ${first.id} without (${map[abbr]})`);
    }
    for (const t of anyTime()) for (const abbr of Object.keys(map)) if (TOKEN[abbr].test(t.text)) assert.ok(explained(t.text, abbr), `${t.id}: ${abbr} not written out`);
  });
  it('RATCHET: every ALL-CAPS short word (2–5 letters) is a plain word or an on-screen label, or it is in the map', () => {
    const KNOWN = new Set(['IN', 'OUT', 'DRIVE', 'TYPE', 'HARD', 'FLAT', 'TOPS', 'SOFT', 'TUBE', 'ON', 'OFF', 'CLEAN', 'MIX', 'SINE', 'PINK', 'NOISE', 'DRAWN', 'LAB', 'NOTES', 'GUIDE', 'ME', 'STEP', 'BY']);
    const unknown = new Set<string>();
    for (const t of [...inOrder(), ...anyTime()]) for (const m of t.text.matchAll(/\b[A-Z]{2,5}\b/g)) if (!KNOWN.has(m[0]) && !(m[0] in map)) unknown.add(m[0]);
    assert.deepEqual([...unknown], []);
  });
  it('RATCHET: every step says what the student did: ≤ 60 characters, "You …", the exact labels', () => {
    for (const s of walk.steps) {
      assert.ok(s.doneLine && s.doneLine.length <= SG.DONE_LINE_MAX, `${s.id}: ${s.doneLine?.length}`);
      assert.match(s.doneLine!, /^You /, s.id);
    }
    assert.equal(step('distortion.clip').doneLine, 'You raised DRIVE to +36 dB: the tops are cut flat.');
  });
});
