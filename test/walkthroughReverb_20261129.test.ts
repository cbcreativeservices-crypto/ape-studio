/**
 * Guided walkthrough — WAVE 1, the REVERB lab's EXPLORE walk
 * (src/screens/lab/walks/reverbWalk.ts), pinned to the builder guide's Part 2H
 * and docs/walkthrough/CALLOUT_RULEBOOK.md, on the approved Delay pilot.
 *
 *   0. the page, read from the source (fxLabConfigs reverbConfig): the
 *      controls, their walk names, the readouts, every value each can reach;
 *   1. content: the Try steps are content.ts's Reverb steps word for word;
 *      every anchor is real; every done value is a real chip value or inside
 *      the slider; the numbers a DO names are its done targets;
 *   2. budgets and wording; the glass boxes as measured on the display;
 *   3. H7 / rule 16: one card per control in dock order, the RT60 key and its
 *      slider ONE card, no two cards in a row asking the same thing;
 *   4. rule 6: control → readout → the part of the display it changes;
 *   5. rule 27: every short form written out where it first appears;
 *   6. rule 20: tap targets, in the words' order, real anchors; the pulse order;
 *   7. rule 13: every quoted setting is a label drawn on the page, exactly;
 *   8. rules 15 / 29 / 31: what each NOTICE needs, asked first as "First, …";
 *   9. rule 19: the done lines;
 *  10. the whole walk, run start to end as a newcomer would, with the slider
 *      judged on release (rule 28) and the sequences in order;
 *  11. rule 10: the card never covers what it points at, at 375x667 and
 *      375x812 (the page measured in the preview, 2026-11-29);
 *  12. the HOLDs the report lists, pinned so a content change re-checks them.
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
/** Source with comments stripped — a name in a comment proves nothing. */
const code = (p: string) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');

const { REVERB_WALK } = await import('../src/screens/lab/walks/reverbWalk.ts');
const { fxWalkFor } = await import('../src/screens/lab/fxWalks.ts');
const { LAB_LESSONS } = await import('../src/features/lab/guidedLessons/content.ts');
const { PLAIN_TERMS } = await import('../src/features/lab/plainTerms.ts');
const E = await import('../src/features/lab/walkthrough/evaluate.ts');
const F = await import('../src/features/lab/walkthrough/flow.ts');
const T = await import('../src/features/lab/walkthrough/types.ts');
const RQ = await import('../src/features/lab/walkthrough/requires.ts');
const TT = await import('../src/features/lab/walkthrough/tapTargets.ts');
const SP = await import('../src/features/lab/walkthrough/spots.ts');
const LY = await import('../src/features/lab/walkthrough/layout.ts');
const TO = await import('../src/features/lab/walkthrough/touch.ts');
const SG = await import('../src/features/lab/walkthrough/segue.ts');
const ST = await import('../src/features/lab/screenGuide/types.ts');

assert.ok(REVERB_WALK, 'the Reverb walk is defined');
const walk = REVERB_WALK!;
type Walk = NonNullable<typeof REVERB_WALK>;
type Step = Walk['steps'][number];
type Rule = NonNullable<Step['done']>;
const lower = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
const asList = <X,>(a: X | X[] | undefined): X[] => (a == null ? [] : Array.isArray(a) ? a : [a]);
const step = (id: string) => walk.steps.find((s) => s.id === id)!;

const CONFIGS = code('src/screens/lab/fxLabConfigs.tsx');
const REVERB = CONFIGS.slice(CONFIGS.indexOf('const reverbConfig: FxLabConfig = {'), CONFIGS.indexOf('export const ReverbLabScreen'));

/** The page's values as a newcomer finds them (the config's `initial`s, CLICK 60). */
const START = { playing: false, source: 'click', tempo: 60, rt60: 1.5, predly: 20, damp: 5500, mix: 0.35 };
/** What each control can reach, read from the source (section 0 pins it). */
const REACH: Record<string, { min: number; max: number } | number[]> = {
  rt60: { min: 0.4, max: 6 },
  predly: [0, 20, 60],
  damp: [2000, 5500, 12000],
  mix: [0.35, 0.7, 1.0],
  tempo: { min: 30, max: 120 },
};
/** The dock, in order, by walk name. */
const DOCK = ['rt60', 'predly', 'damp', 'mix', 'src'];
const BEZEL = ['decaytimert60', 'predly', 'mix'];

describe('0. the page, read from the source', () => {
  it('the Reverb controls by walk name, the dock, the readouts (FxLabScreen fxWalkName, BezelReadouts cellName)', () => {
    const params = [...REVERB.matchAll(/label: [^,]+, short: '([^']+)', paramId: P\.(\w+)/g)].map((m) => lower(m[1]));
    const mixOnly = /label: 'MIX', paramId: P\.reverbMix/.test(REVERB);
    assert.deepEqual([...params, ...(mixOnly ? ['mix'] : [])], ['rt60', 'predly', 'damp', 'mix']);
    assert.doesNotMatch(REVERB, /dockGroups/, 'no group keys: every control is its own key');
    // The readouts: DECAY TIME (RT60) (the shared plain words), PRE-DLY, MIX.
    assert.match(REVERB, /\{ k: `\$\{REVERB_RT60_WORDS\} \(\$\{PLAIN_TERMS\.rt60\.term\}\)`, kNarrow: REVERB_RT60_WORDS, paramId: P\.rt60 \}/);
    assert.match(REVERB, /\{ k: 'PRE-DLY', paramId: P\.preDelayMs/);
    assert.match(REVERB, /\{ k: 'MIX', paramId: P\.reverbMix/);
    assert.equal(lower(`${PLAIN_TERMS.rt60.short.toUpperCase()} (${PLAIN_TERMS.rt60.term})`), BEZEL[0]);
    assert.match(code('src/screens/lab/rack/BezelReadouts.tsx'), /const cellName = it\.k\.toLowerCase\(\)\.replace\(\/\[\^a-z0-9\]\+\/g, ''\);/);
  });
  it('every value a control reaches, as the walk relies on it', () => {
    assert.match(REVERB, /fader: \{ min: 0\.4, max: 6, log: true, snap: snap2sig/);
    assert.match(REVERB, /initial: 1\.5,/);
    assert.match(REVERB, /choices: \[0, 20, 60\]\.map\(\(ms\) => \(\{ label: `\$\{ms\} ms`, value: ms \}\)\),\s*initial: 20,/);
    assert.match(REVERB, /\{ label: 'DARK 2k', value: 2000,[\s\S]*\{ label: 'NATURAL 5\.5k', value: 5500,[\s\S]*\{ label: 'BRIGHT 12k', value: 12000,[\s\S]*initial: 5500,/);
    assert.match(REVERB, /\{ label: '35%', value: 0\.35 \},\s*\{ label: '70%', value: 0\.7 \},\s*\{ label: '100% WET', value: 1\.0, blurb: SEND_RETURN_WET \},\s*\],\s*initial: 0\.35,/);
    assert.match(REVERB, /sources: \[srcClick\(60\), \{ label: 'BURST 1 kHz', short: 'BURST', gen: \{ mode: GEN_MODES\.burst, frequency: 1000 \} \}, SRC_PINK\]/);
  });
  it('the walk is the Reverb lab’s (registered in fxWalks.ts)', () => {
    assert.equal(fxWalkFor('reverb'), walk);
    assert.equal(walk.id, 'reverb.explore');
    assert.equal(walk.title, 'REVERB LAB');
  });
});

/** Every anchor the Reverb page registers. */
function validAnchors(): Set<string> {
  const s = new Set<string>(['display', 'readouts', 'dock', 'lane', 'tray', 'play']);
  for (const k of DOCK) {
    s.add(`key:${k}`);
    s.add(`lane:${k}`);
  }
  for (const b of BEZEL) s.add(`bezel:${b}`);
  for (const g of Object.keys(walk.glass ?? {})) s.add(`glass:${g}`);
  const screen = code('src/screens/lab/FxLabScreen.tsx');
  for (const m of screen.matchAll(/<WalkAnchor id="(well:[A-Za-z]+)"/g)) s.add(m[1]);
  return s;
}
/** …plus what a tap target may name: each options tray's choices, the big button, the ⓘ. */
function tapAnchors(): Set<string> {
  const s = validAnchors();
  for (const k of ['predly', 'damp', 'mix', 'src']) s.add(`chip:${k}`);
  s.add('guideMe');
  s.add('info');
  return s;
}

describe('1. content (Part 2D)', () => {
  const src = LAB_LESSONS.reverb.steps ?? [];
  it('the Try steps are content.ts’s Reverb steps, word for word, each with its own id', () => {
    assert.equal(walk.steps.length, src.length);
    assert.equal(walk.steps.length, 6);
    walk.steps.forEach((s: Step, i: number) => {
      assert.equal(s.do, src[i].walkDo ?? src[i].do);
      assert.equal(s.notice, src[i].notice);
      assert.equal(s.why, src[i].why);
    });
    const ids = walk.steps.map((s: Step) => s.id);
    assert.deepEqual(ids, ['reverb.play', 'reverb.range', 'reverb.clock', 'reverb.predelay', 'reverb.damping', 'reverb.mix']);
    assert.equal(new Set(ids).size, ids.length);
  });
  it('every anchor names a real key, readout or spot on this page', () => {
    const ok = validAnchors();
    for (const s of walk.steps) for (const a of [...asList(s.anchor), ...asList(s.noticeAnchor)]) assert.ok(ok.has(a), `${s.id}: ${a}`);
    for (const c of walk.tour) for (const a of [...asList(c.anchor), ...(c.introduces ?? [])]) assert.ok(ok.has(a), `${c.id}: ${a}`);
    for (const a of walk.introduces) assert.ok(ok.has(a), a);
  });
  it('every DO step has a done rule; every target is a real chip value or inside the slider; "near" only on the slider', () => {
    for (const s of walk.steps) {
      assert.ok(s.done, `${s.id}: a DO with no done rule`);
      for (const r of E.ruleLeaves(F.stepRule(s) as Rule)) {
        if ('state' in r) {
          assert.ok(['playing', 'source'].includes(r.state), `${s.id}: ${r.state}`);
          if (r.state === 'source') assert.equal(r.eq, 'click');
          continue;
        }
        assert.ok('param' in r, `${s.id}: unknown rule`);
        const reach = REACH[r.param];
        assert.ok(reach, `${s.id}: ${r.param} is not a control on this page`);
        const vals = (['eq', 'near', 'min', 'max', 'show'] as const).map((k) => (r as Record<string, unknown>)[k]).filter((v): v is number => typeof v === 'number');
        for (const v of vals) {
          if (Array.isArray(reach)) {
            if ('eq' in r || ('show' in r && (r as { show?: number }).show === v)) assert.ok(reach.includes(v), `${s.id}: ${r.param} ${v} is not a choice`);
            else assert.ok(v >= Math.min(...reach) && v <= Math.max(...reach), `${s.id}: ${r.param} ${v} outside the choices`);
          } else assert.ok(v >= reach.min && v <= reach.max, `${s.id}: ${r.param} ${v} outside ${reach.min}–${reach.max}`);
        }
        if ('near' in r) assert.equal(r.param, 'rt60', `${s.id}: "near" is for the slider; a choice key is exact (rule 18)`);
        if ('lt' in r && Array.isArray(reach)) assert.ok(reach.some((v) => v < r.lt), `${s.id}: nothing under ${r.lt}`);
        if ('min' in r && r.min != null && 'max' in r && r.max != null) assert.ok(r.min <= r.max);
      }
    }
  });
  it('the slider ends are reachable a hair inside ±4 % (the slider snaps to two figures; − / + step 0.43 → 0.40 and 5.2 → 6.0)', () => {
    const seq = (step('reverb.range').done as { seq: { param: string; min?: number; max?: number; show?: number }[] }).seq;
    assert.deepEqual(seq, [{ param: 'rt60', max: 0.41, show: 0.4 }, { param: 'rt60', min: 5.8, show: 6 }]);
    assert.ok(0.41 <= 0.4 * 1.04 + 1e-9 && 5.8 >= 6 * 0.96 - 1e-9, 'inside the house ±4 %');
    // "about 1.5 s": 1.4–1.6, so the snapped 1.4, 1.5 and 1.6 all count; − / + land on 1.5.
    const near = E.ruleLeaves(step('reverb.damping').done as Rule).find((r: Rule) => 'near' in r) as { near: number; tol: number };
    assert.deepEqual(E.nearBand(near).map((x: number) => Math.round(x * 100) / 100), [1.4, 1.6]);
  });
  it('the numbers and settings a DO names are its done targets (0.40 s, 6.0 s, 60 ms, 0 ms, 1.5 s, DARK 2k, 100% WET, CLICK 60)', () => {
    const targets = (s: Step) => E.ruleLeaves(s.done as Rule).flatMap((r: Rule) => (['eq', 'near', 'show'] as const).map((k) => (r as Record<string, unknown>)[k]));
    const has = (s: Step, v: unknown) => targets(s).some((t: unknown) => t === v);
    for (const s of walk.steps) {
      for (const m of s.do.matchAll(/(\d+(?:\.\d+)?) s\b/g)) assert.ok(has(s, Number(m[1])), `${s.id}: ${m[0]} is not a done target`);
      for (const m of s.do.matchAll(/(\d+) ms\b/g)) assert.ok(has(s, Number(m[1])), `${s.id}: ${m[0]} is not a done target`);
    }
    assert.ok(has(step('reverb.damping'), 2000));
    assert.ok(has(step('reverb.mix'), 1));
    assert.ok(has(step('reverb.play'), 'click'));
  });
  it('no Reverb step waits on NEXT: every NOTICE is something on the display (rule 18)', () => {
    for (const s of walk.steps) assert.ok(!s.needsSound, s.id);
  });
});

describe('2. budgets and wording', () => {
  it('Tour lines and the end line fit WALK_BUDGET; the steps fit theirs', () => {
    for (const c of walk.tour) assert.ok(c.line.length <= T.WALK_BUDGET.tourLine, `${c.id} ${c.line.length}`);
    assert.ok(walk.freePlay.length <= T.WALK_BUDGET.tourLine);
    for (const s of walk.steps) {
      assert.ok(s.do.length <= T.WALK_BUDGET.do, s.id);
      assert.ok(s.notice.length <= T.WALK_BUDGET.notice, s.id);
      assert.ok(s.why.length <= T.WALK_BUDGET.why, s.id);
    }
  });
  it('house copy: no "N of total", no "your …", American spelling, "suggest" never "recommend", no "adjust" / "play with"', () => {
    const all = [walk.walkIntro!.learn, walk.walkIntro!.next, ...walk.tour.map((c) => c.line), walk.freePlay, ...walk.steps.flatMap((s) => [s.doneLine ?? '', ...(s.requires ?? []).map((r) => r.restore)]), ...walk.tour.flatMap((c) => (c.requires ?? []).map((r) => r.restore))];
    for (const t of all) {
      assert.doesNotMatch(t, /\b\d+\s+of\s+\d+\b/, t);
      assert.doesNotMatch(t, /\byour\b/i, t);
      assert.doesNotMatch(t, /\bcolour|\bgrey\b|\bcentre|\bbehaviour|\bmetre\b/i, t);
      assert.doesNotMatch(t, /\brecommend/i, t);
      assert.doesNotMatch(t, /\badjust\b|\bplay with\b/i, t);
    }
  });
  it('glass boxes: inside the display, OUT clear of the green REVERB bar, the GAP box inside OUT and clear of the 0.5 s label', () => {
    const g = walk.glass!;
    for (const [k, b] of Object.entries(g) as [string, { x: number; y: number; w: number; h: number }][]) {
      assert.ok(b.x >= 0 && b.y >= 0 && b.w > 0 && b.h > 0 && b.x + b.w <= 1.0001 && b.y + b.h <= 1.0001, k);
    }
    // Measured 2026-11-29 at 375x667: glass [10,126,355,160]; the scene 353 wide, the
    // bar's body at STAGE_FRAC 0.42 ± 6 pt → its right edge at x ≈ 0.437 of the glass;
    // the "0.5 s" label from x 215 → 0.577; the GAP label at PRE-DLY 60 ms ends near 0.57.
    assert.ok(g.out.x >= 0.437 && g.out.x <= 0.45, 'OUT starts just right of the bar');
    assert.ok(g.in.x + g.in.w <= 0.42 - 6 / 353, 'IN stops before the bar');
    assert.ok(g.gap.x >= g.out.x && g.gap.x + g.gap.w <= 0.577, 'GAP box clear of the 0.5 s label');
    assert.ok(g.gap.y <= 0.2 && g.gap.y + g.gap.h >= 0.86, 'GAP box: the bracket (y 0.20–0.29) down to the ruler (0.75–0.86)');
    const fx = read('src/screens/lab/fxAnim.tsx');
    assert.match(fx, /const FLOW_H = 118;/);
    assert.match(fx, /const STAGE_FRAC = 0\.42;/);
    assert.match(fx, /const gapY = top - 5;/);
    assert.match(fx, /const x1 = outX0 \+ \(preG\.value \+ 31\) \/ msPerPx;/);
  });
});

describe('3. H7 and rule 16: one card per control, in dock order, never the same action twice in a row', () => {
  /** The on-screen word a card must name for an anchor. */
  const word = (a: string) => {
    if (a === 'display') return /display/i;
    if (a === 'play') return /play button/;
    const name = a.slice(a.indexOf(':') + 1);
    const label = ({ rt60: 'RT60', predly: 'PRE-DLY', damp: 'DAMP', mix: 'MIX', src: 'SOURCE', decaytimert60: 'DECAY TIME \\(RT60\\)' } as Record<string, string>)[name];
    return new RegExp(label ?? name);
  };
  const controlOf = (a: string) => (a === 'play' ? 'play' : a.replace(/^(key|lane|chip):/, ''));
  it('every dock key, every readout and the display is on the introduces list', () => {
    const need = ['display', 'play', 'lane:rt60', ...BEZEL.map((b) => `bezel:${b}`), ...DOCK.map((k) => `key:${k}`)];
    for (const n of need) assert.ok(walk.introduces.includes(n as never), `${n} is not introduced`);
  });
  it('each introduced item gets its own callout: a Tour card that NAMES it', () => {
    for (const a of walk.introduces) assert.ok(walk.tour.some((c) => (c.introduces ?? []).includes(a) && word(a).test(c.line)), `${a}: no card names it`);
  });
  it('the Tour: the display, the readouts, then one card per control in dock order, then ▶ — never one card for the whole dock', () => {
    assert.deepEqual(walk.tour.map((c) => c.id), ['display', 'readouts', 'rt60', 'predly', 'damp', 'mix', 'src', 'play']);
    const cards = walk.tour.filter((c) => (c.introduces ?? []).some((a) => /^(key:|lane:|play$)/.test(a)));
    assert.deepEqual(cards.map((c) => controlOf((c.introduces ?? [])[0])), [...DOCK, 'play']);
    for (const c of walk.tour) {
      assert.ok(!asList(c.anchor).includes('dock'), `${c.id}: one card for the whole dock`);
      const controls = [...new Set((c.introduces ?? []).filter((a) => /^(key:|lane:|chip:|play$)/.test(a)).map(controlOf))];
      assert.ok(controls.length <= 1, `${c.id} introduces ${controls.length} controls`);
    }
  });
  it('RATCHET: the RT60 key and its slider are ONE card that pulses the slider; no two cards in a row ask for the same action', () => {
    const rt = walk.tour.filter((c) => (c.introduces ?? []).some((a) => controlOf(a) === 'rt60'));
    assert.equal(rt.length, 1, 'one RT60 card');
    assert.deepEqual([...(rt[0].introduces ?? [])].sort(), ['key:rt60', 'lane:rt60']);
    assert.deepEqual(rt[0].tapTargets, ['lane:rt60']);
    assert.doesNotMatch(rt[0].line, /Tap RT60/, 'RT60 is already on the slider when the page opens');
    const action = (taps: string[] | undefined) => [...new Set((taps ?? []).map(controlOf))].sort().join('|');
    for (let i = 1; i < walk.tour.length; i++) {
      const a = action(walk.tour[i - 1].tapTargets);
      if (a) assert.notEqual(action(walk.tour[i].tapTargets), a, `${walk.tour[i - 1].id} → ${walk.tour[i].id}`);
    }
    // Steps: no two in a row with the same done rule (the same thing to do).
    for (let i = 1; i < walk.steps.length; i++) assert.notDeepEqual(walk.steps[i].done, walk.steps[i - 1].done, walk.steps[i].id);
  });
});

describe('4. rule 6: the control, its readout and the part of the display it changes', () => {
  const isControl = (a: string) => /^(key:|lane:|chip:)/.test(a) || a === 'play';
  const isWatch = (a: string) => /^(glass:|bezel:)/.test(a) || a === 'display' || a === 'readouts';
  it('every Tour card on a control lights a watch spot; every step on a control lights a part of the display', () => {
    for (const c of walk.tour) if (asList(c.anchor).some(isControl)) assert.ok(asList(c.anchor).some(isWatch), `tour ${c.id}`);
    for (const s of walk.steps) if (asList(s.anchor).some(isControl)) assert.ok(asList(s.anchor).some((x) => /^glass:/.test(x) || x === 'display'), s.id);
  });
  it('each control card lights its own readout and display part: RT60 → DECAY TIME + OUT, PRE-DLY → PRE-DLY + the GAP, MIX → MIX + OUT, DAMP → OUT, SOURCE → IN', () => {
    const anchorsOf = (id: string) => asList(walk.tour.find((c) => c.id === id)!.anchor);
    assert.deepEqual(anchorsOf('rt60'), ['lane:rt60', 'key:rt60', 'bezel:decaytimert60', 'glass:out']);
    assert.deepEqual(anchorsOf('predly'), ['key:predly', 'bezel:predly', 'glass:gap']);
    assert.deepEqual(anchorsOf('damp'), ['key:damp', 'glass:out']);
    assert.deepEqual(anchorsOf('mix'), ['key:mix', 'bezel:mix', 'glass:out']);
    assert.deepEqual(anchorsOf('src'), ['key:src', 'glass:in']);
  });
  it('a touch on any control lights its watch spots (touch.ts): PRE-DLY → the GAP, SOURCE (and its tempo) → IN', () => {
    assert.deepEqual(TO.watchSpots(walk, 'predly'), ['bezel:predly', 'glass:gap']);
    assert.deepEqual(TO.watchSpots(walk, TO.paramControl(walk, 'tempo')), ['glass:in']);
    assert.deepEqual(TO.watchSpots(walk, 'rt60'), ['bezel:decaytimert60', 'glass:out']);
    for (const k of [...DOCK, 'play']) assert.ok(TO.watchSpots(walk, k).length > 0, k);
  });
  it('every NOTICE points at something on screen: the display, a readout or a key — never only LAB NOTES', () => {
    for (const s of walk.steps) {
      const n = asList(s.noticeAnchor ?? s.anchor);
      assert.ok(n.some((x) => isWatch(x) || /^key:/.test(x)), `${s.id}: ${n.join(', ')}`);
    }
  });
});

describe('5. rule 27: every short form is written out the first time it appears', () => {
  const map = walk.abbreviations ?? {};
  const TOKEN: Record<string, RegExp> = {
    RT60: /\bRT60\b/,
    'PRE-DLY': /PRE-DLY/,
    DAMP: /\bDAMP\b/,
    dB: /\bdB\b/,
    s: /\d s\b/,
    ms: /\d ms\b/,
    k: /\d(?:\.\d)?k\b/,
    kHz: /\bkHz\b/,
    BPM: /\bBPM\b/,
  };
  /** "RT60 (DECAY TIME)", "DECAY TIME (RT60)", "(k = 1,000 hertz)". */
  const explained = (t: string, abbr: string) => t.includes(`(${map[abbr]})`) || t.includes(`${map[abbr]} (${abbr})`) || t.includes(`${abbr} = ${map[abbr]}`);
  const inOrder = (): { id: string; text: string }[] => [
    { id: 'opening', text: `${walk.walkIntro!.learn} ${walk.walkIntro!.next}` },
    ...walk.tour.map((c) => ({ id: `tour.${c.id}`, text: c.line })),
    ...walk.steps.flatMap((s) => [
      { id: `${s.id}.do`, text: s.do },
      ...(s.keep ?? []).map((k, i) => ({ id: `${s.id}.keep${i + 1}`, text: k.hint })),
      { id: `${s.id}.done`, text: s.doneLine ?? '' },
      { id: `${s.id}.notice`, text: s.notice },
      { id: `${s.id}.why`, text: s.why },
    ]),
    { id: 'free', text: `${walk.freePlay} ${ST.SCREEN_INTRO_WALK_NOTE}` },
  ];
  const anyTime = (): { id: string; text: string }[] => [
    ...walk.tour.flatMap((c) => (c.requires ?? []).map((r) => ({ id: `tour.${c.id}.restore`, text: r.restore }))),
    ...walk.steps.flatMap((s) => (s.requires ?? []).map((r) => ({ id: `${s.id}.restore`, text: r.restore }))),
  ];
  it('the map', () => {
    assert.deepEqual(map, { RT60: 'DECAY TIME', 'PRE-DLY': 'PRE-DELAY', DAMP: 'DAMPING', dB: 'decibels', s: 'seconds', ms: 'milliseconds', k: '1,000 hertz', kHz: '1,000 hertz', BPM: 'beats per minute' });
    for (const a of Object.keys(map)) assert.ok(TOKEN[a], a);
  });
  it('RATCHET: in the order a student meets them, the first card using each short form writes it out; a line that can show any time always does', () => {
    for (const abbr of Object.keys(map)) {
      const first = inOrder().find((t) => TOKEN[abbr].test(t.text));
      if (first) assert.ok(explained(first.text, abbr), `${abbr} first appears on ${first.id} without (${map[abbr]})`);
    }
    for (const t of anyTime()) for (const abbr of Object.keys(map)) if (TOKEN[abbr].test(t.text)) assert.ok(explained(t.text, abbr), `${t.id}: ${abbr} not written out`);
  });
  it('RATCHET: every ALL-CAPS short word in the words is a plain word, an on-screen label, or in the map', () => {
    const KNOWN = new Set(['MIX', 'CLICK', 'PINK', 'NOISE', 'WET', 'DARK', 'IN', 'OUT', 'GAP', 'LAB', 'NOTES', 'GUIDE', 'ME', 'STEP', 'BY', 'TIME', 'DECAY', 'BURST', 'TEMPO', 'BRIGHT', 'NATURAL', 'DELAY', 'PRE', 'DLY', 'REVERB', 'SOURCE', 'DESIGNED', 'RESPONSE', 'DAMPING', 'HF', 'EXPLORE']);
    const unknown = new Set<string>();
    for (const t of [...inOrder(), ...anyTime()]) for (const m of t.text.matchAll(/\b[A-Z][A-Z0-9]{1,7}\b/g)) if (!KNOWN.has(m[0]) && !(m[0] in map)) unknown.add(m[0]);
    assert.deepEqual([...unknown], []);
  });
});

describe('6. rule 20: tap targets', () => {
  const texts = (): { id: string; text: string; taps: string[] }[] => [
    { id: 'intro', text: `${walk.walkIntro!.learn} ${walk.walkIntro!.next}`, taps: walk.introTapTargets ?? [] },
    ...walk.tour.map((c) => ({ id: `tour.${c.id}`, text: c.line, taps: c.tapTargets ?? [] })),
    ...walk.steps.map((s) => ({ id: s.id, text: s.do, taps: s.tapTargets ?? [] })),
    { id: 'free', text: `${walk.freePlay} ${ST.SCREEN_INTRO_WALK_NOTE}`, taps: walk.freeTapTargets ?? [] },
  ];
  it('RATCHET: every card or step whose words say tap / press / open / pick / slide / drag declares a tap target, and each is a registered anchor', () => {
    const ok = tapAnchors();
    for (const t of texts()) {
      if (TT.TAP_WORDS.test(t.text)) assert.ok(t.taps.length > 0, `${t.id}: "${t.text}" has no tapTargets`);
      for (const a of t.taps) assert.ok(ok.has(a), `${t.id}: ${a}`);
    }
    for (const r of [...walk.steps.flatMap((s) => s.requires ?? []), ...walk.tour.flatMap((c) => c.requires ?? [])]) for (const a of r.tap ?? []) assert.ok(ok.has(a), a);
  });
  it('filled in the order the words name them', () => {
    assert.equal(walk.introTapTargets, undefined, 'the calm opening card names no control');
    assert.deepEqual(walk.freeTapTargets, ['guideMe', 'info']);
    for (const c of walk.tour.filter((x) => x.id !== 'display' && x.id !== 'readouts')) assert.deepEqual(c.tapTargets, (c.introduces ?? []).slice(0, 1), c.id);
    assert.deepEqual(step('reverb.play').tapTargets, ['key:src', 'chip:src', 'play']);
    assert.deepEqual(step('reverb.range').tapTargets, ['lane:rt60']);
    assert.deepEqual(step('reverb.clock').tapTargets, ['lane:rt60']);
    assert.deepEqual(step('reverb.predelay').tapTargets, ['key:predly', 'chip:predly']);
    assert.deepEqual(step('reverb.damping').tapTargets, ['lane:rt60', 'key:damp', 'chip:damp']);
    assert.deepEqual(step('reverb.mix').tapTargets, ['key:mix', 'chip:mix']);
    // Word order: each target's label appears in the DO in the same order.
    const LABEL: Record<string, string> = { rt60: 'RT60', predly: 'PRE-DLY', damp: 'DAMP', mix: 'MIX', src: 'SOURCE', play: 'play button' };
    for (const s of walk.steps) {
      const pos = (s.tapTargets ?? []).filter((a) => !a.startsWith('chip:')).map((a) => s.do.indexOf(LABEL[TT.tapName(a)]));
      assert.ok(pos.every((p) => p >= 0), `${s.id}: a target its words do not name`);
      assert.deepEqual(pos, [...pos].sort((a, b) => a - b), `${s.id}: targets out of word order`);
    }
  });
  const ctxFor = (id: string, st: Record<string, unknown>, tray: string | null = null, blocked?: Record<string, string>) => {
    const s = step(id);
    return { walk, rule: s.done, keep: (s.keep ?? []).map((k) => k.rule), state: { ...START, ...st }, used: new Set<string>(), tray, blocked };
  };
  const now = (id: string, st: Record<string, unknown>, tray: string | null = null, blocked?: Record<string, string>) => TT.pulseTargets(step(id).tapTargets!, ctxFor(id, st, tray, blocked), () => true);
  it('a DO step pulses one target at a time, in order; one already set is skipped', () => {
    // Step 1 opens on CLICK 60 already: straight to ▶ (grayed on the web: nothing pulses, the card says why).
    assert.deepEqual(now('reverb.play', {}), ['play']);
    assert.deepEqual(now('reverb.play', { source: 'pink' }), ['key:src']);
    assert.deepEqual(now('reverb.play', { source: 'pink' }, 'src'), ['chip:src']);
    assert.deepEqual(now('reverb.play', {}, null, { playing: 'grayed' }), []);
    // Step 4: PRE-DLY, then its 60 ms and 0 ms inside the open tray.
    assert.deepEqual(now('reverb.predelay', {}), ['key:predly']);
    assert.deepEqual(now('reverb.predelay', {}, 'predly'), ['chip:predly']);
    // Step 5: the slider to about 1.5 s, then DAMP, then DARK 2k.
    assert.deepEqual(now('reverb.damping', { rt60: 6 }), ['lane:rt60']);
    assert.deepEqual(now('reverb.damping', { rt60: 1.5 }), ['key:damp']);
    assert.deepEqual(now('reverb.damping', { rt60: 1.5 }, 'damp'), ['chip:damp']);
    assert.deepEqual(now('reverb.damping', { rt60: 1.5, damp: 2000 }, 'damp'), []);
    // Step 6: MIX, then 100% WET.
    assert.deepEqual(now('reverb.mix', {}), ['key:mix']);
    assert.deepEqual(now('reverb.mix', {}, 'mix'), ['chip:mix']);
  });
});

describe('7. rule 13: every setting an instruction quotes is drawn on the page, exactly', () => {
  /** Every label the Reverb page draws on its trays (RT60 is a slider: its choices are not drawn). */
  const labels = (): Set<string> => {
    const out = new Set<string>(['0 ms', '20 ms', '60 ms', 'CLICK 60', 'PINK NOISE']);
    for (const m of REVERB.slice(REVERB.indexOf("label: 'HF DAMPING'")).matchAll(/\{ label: '([^']+)', value:/g)) out.add(m[1]);
    out.add('BURST 1 kHz');
    assert.match(CONFIGS, /const srcClick = \(bpm: number\) => \(\{ label: `CLICK \$\{bpm\}`/);
    assert.match(CONFIGS, /const SRC_PINK = \{ label: 'PINK NOISE'/);
    return out;
  };
  const quoted = (t: string): string[] => [...t.matchAll(/\d+% WET|\d+%|\d+ ms|DARK 2k|NATURAL 5\.5k|BRIGHT 12k|CLICK \d+|PINK NOISE|BURST 1 kHz/g)].map((m) => m[0]);
  const texts = () => [
    ...walk.tour.map((c) => ({ id: `tour.${c.id}`, text: c.line, tray: ['predly', 'damp', 'mix', 'src'].includes(c.id) })),
    ...walk.steps.map((s) => ({ id: s.id, text: s.do, tray: (s.tapTargets ?? []).some((a) => a.startsWith('chip:')) })),
    ...walk.steps.flatMap((s) => (s.requires ?? []).map((r) => ({ id: `${s.id}.restore`, text: r.restore, tray: (r.tap ?? []).some((a) => a.startsWith('chip:')) }))),
  ];
  it('RATCHET: a card that opens a row of settings says so and what to pick; a restore line on a tray says "tap … and pick"', () => {
    for (const t of texts()) {
      if (!t.tray) continue;
      if (t.id.startsWith('tour.')) assert.match(t.text, /\brow of settings opens\b/, `${t.id}: does not say what opens`);
      if (t.id.endsWith('.restore')) assert.match(t.text, /\b[Tt]ap [A-Z-]+(?: \([A-Z ]+\))? and pick\b/, `${t.id}: does not say what to tap and pick`);
      if (!t.id.endsWith('.restore')) assert.match(t.text, /\bpick\b/, `${t.id}: does not say what to pick`);
      assert.ok(quoted(t.text).length > 0, `${t.id}: names no setting`);
    }
  });
  it('RATCHET: every quoted label is drawn on the page, exactly', () => {
    const ok = labels();
    assert.ok(ok.has('NATURAL 5.5k') && ok.has('100% WET') && ok.has('35%'));
    for (const t of texts()) for (const q of quoted(t.text)) if (!/^\d+ ms$/.test(q) || t.tray) assert.ok(ok.has(q), `${t.id}: "${q}" is not a label on the page`);
  });
  it('action → result: the tap first, then (its own sentence) what changes and where to look', () => {
    for (const c of walk.tour.filter((x) => DOCK.includes(x.id))) {
      assert.match(c.line, c.id === 'rt60' ? /Drag the slider/ : /^Tap [A-Z-]+\b/, `${c.id}: says the action`);
      assert.ok(c.line.split(/(?<=\.)\s+/).length >= 2, `${c.id}: the result is its own sentence`);
      assert.match(c.line, /OUT|IN/, `${c.id}: says where to look`);
    }
  });
});

describe('8. rules 15, 29, 31: the words are always true for what is on screen', () => {
  const CLICK = JSON.stringify({ state: 'source', eq: 'click' });
  const need = (id: string) => (step(id).requires ?? []).map((r) => JSON.stringify(r.rule)).sort();
  it('RATCHET: every NOTICE and Tour line that names a click declares it needs CLICK', () => {
    const texts = [
      ...walk.steps.map((s) => ({ id: s.id, text: s.notice, reqs: s.requires })),
      ...walk.tour.map((c) => ({ id: `tour.${c.id}`, text: c.line, reqs: c.requires })),
    ];
    for (const t of texts) {
      assert.ok(Array.isArray(t.reqs), `${t.id}: declares nothing`);
      if (/\b(click|clicks|echo)\b/.test(t.text) && t.id !== 'tour.src' && t.id !== 'tour.play') assert.ok((t.reqs ?? []).some((r) => JSON.stringify(r.rule) === CLICK), `${t.id}: names a click but does not need CLICK`);
    }
  });
  it('what each NOTICE needs, checked on the display (2026-11-29)', () => {
    assert.deepEqual(need('reverb.play'), [CLICK, JSON.stringify({ param: 'mix', lt: 1 })].sort(), 'the gray dry click is gone from OUT at 100% WET');
    assert.deepEqual(need('reverb.range'), [CLICK, JSON.stringify({ param: 'tempo', eq: 60 }), JSON.stringify({ param: 'damp', min: 5500 })].sort(), 'the next click a second later; DARK 2k makes 6.0 s fall ~30 dB');
    assert.deepEqual(need('reverb.clock'), [CLICK, JSON.stringify({ param: 'tempo', eq: 60 }), JSON.stringify({ param: 'damp', min: 5500 }), JSON.stringify({ param: 'mix', eq: 0.35 })].sort(), 'from just above the upper guide (MIX 35%) to near the floor by the 1 s mark, at the RT60 rate (not DARK)');
    assert.deepEqual(need('reverb.predelay'), [CLICK], 'the GAP bracket is drawn only for CLICK');
    assert.deepEqual(need('reverb.damping'), [CLICK, JSON.stringify({ param: 'tempo', eq: 60 }), JSON.stringify({ param: 'mix', eq: 0.35 })].sort(), 'at 100% WET the wash stays ~16 dB up at 1 s');
    assert.deepEqual(need('reverb.mix'), [], 'only the wash is left at 100% WET, whatever the source');
    assert.equal(walk.paramControls?.tempo, 'src', 'the click tempo lives on the SOURCE key');
    assert.match(code('src/screens/lab/FxLabScreen.tsx'), /source: sourceKeyForGen\(sources\[sourceIdx\]\.gen\), tempo: labClickBpm \?\? 0 \};/);
  });
  it('a Tour card on the display keeps its line and adds the restore line on BURST or PINK NOISE; the readouts card needs nothing', () => {
    const display = walk.tour.find((c) => c.id === 'display')!;
    for (const source of ['burst', 'pink']) {
      const r = RQ.viewRestore({ kind: 'tour', at: 1, card: display, first: false }, { ...START, source });
      assert.ok(r, source);
      assert.equal(r.where, 'tour');
      assert.deepEqual(r.lines, ['This source draws no single clicks. Tap SOURCE and pick CLICK 60 to see each click and its wash.']);
      assert.deepEqual(r.tap, ['key:src', 'chip:src']);
    }
    assert.equal(RQ.viewRestore({ kind: 'tour', at: 1, card: display, first: false }, START), null);
    const readouts = walk.tour.find((c) => c.id === 'readouts')!;
    assert.equal(RQ.viewRestore({ kind: 'tour', at: 2, card: readouts, first: false }, { ...START, source: 'pink' }), null);
  });
  it('RATCHET: an unmet precondition leads the DO as "First, …" (then "Then, …"), with its control pulsing; a value the DO sets is the task, never a precondition', () => {
    assert.deepEqual(RQ.stepDoNow(step('reverb.play'), { ...START, mix: 1 }).lead, ['First, to see the gray click on OUT, tap MIX and pick 35% or 70%: at 100% WET only the wash is left.']);
    assert.deepEqual(RQ.stepDoNow(step('reverb.play'), { ...START, source: 'pink' }).lead, [], 'SOURCE is the task of step 1');
    const s2 = RQ.stepDoNow(step('reverb.range'), { ...START, damp: 2000, tempo: 90 });
    assert.deepEqual(s2.lead, [
      'First, tap SOURCE, then drag the slider back to CLICK TEMPO 60 BPM (beats per minute): one click each second.',
      'Then, DARK 2k makes the wash fall faster than this step describes: tap DAMP (DAMPING) and pick NATURAL 5.5k or BRIGHT 12k (k = 1,000 hertz).',
    ]);
    assert.equal(s2.text, step('reverb.range').do);
    assert.deepEqual(s2.tap, ['lane:src', 'key:damp', 'chip:damp']);
    assert.deepEqual(RQ.stepDoNow(step('reverb.damping'), { ...START, mix: 1 }).lead, ['First, tap MIX and pick 35%, the level this step describes.']);
    assert.deepEqual(RQ.stepDoNow(step('reverb.damping'), { ...START, damp: 12000 }).lead, [], 'DAMP is the task of step 5');
    assert.deepEqual(RQ.stepDoNow(step('reverb.predelay'), { ...START, source: 'burst' }).lead, ['First, to see each click and its wash, tap SOURCE and pick CLICK 60.']);
    for (const s of walk.steps) assert.deepEqual(RQ.stepDoNow(s, START).lead, [], `${s.id}: nothing to ask on the page as it opens`);
  });
  it('RATCHET: no fix-it line that may already be met: no "if it does not", no "already", no keep / given needed', () => {
    for (const s of walk.steps) {
      assert.doesNotMatch(s.do, /\bif it (does|is) not\b|\balready\b/i, s.id);
      assert.equal(s.keep, undefined, s.id);
      assert.equal(s.given, undefined, s.id);
      assert.equal(s.walkDo, undefined, `${s.id}: no conditional clause to drop (rule 31)`);
    }
  });
  it('RATCHET: every step counts only with what its NOTICE needs (flow.ts stepRule)', () => {
    for (const s of walk.steps) {
      const rule = JSON.stringify(F.stepRule(s));
      for (const r of s.requires ?? []) assert.ok(rule.includes(JSON.stringify(r.rule)), `${s.id}: ${JSON.stringify(r.rule)}`);
    }
  });
});

describe('9. rule 19: done lines', () => {
  it('RATCHET: every step says what the student did: ≤ 60 characters, "You …", no "N of total"', () => {
    for (const s of walk.steps) {
      assert.ok(s.doneLine, `${s.id}: no doneLine`);
      assert.ok(s.doneLine.length <= SG.DONE_LINE_MAX, `${s.id}: ${s.doneLine.length}`);
      assert.match(s.doneLine, /^You /, s.id);
      assert.doesNotMatch(s.doneLine, /\b\d+ of \d+\b/, s.id);
    }
  });
});

describe('10. the whole walk, start to end, as a newcomer meets it', () => {
  type V = { kind: string; n?: number; card?: { id: string }; notice?: { n: number; done: boolean } };
  it('opening → eight Tour cards → six steps (each counted on release, in order) → free play', () => {
    let s: Record<string, unknown> = { ...START };
    const r = F.createWalkRunner(walk, s, 0, { deferDone: true });
    const g = SG.createDoneGate(() => r);
    let t = 0;
    const view = () => r.view() as V;
    const feed = (o: Record<string, unknown>, dragging = false) => {
      s = { ...s, ...o };
      t += 10;
      return g.change(s, dragging, t);
    };
    const beat = () => {
      t += SG.DONE_BEAT_MS;
      return g.tick(t);
    };
    assert.equal(view().kind, 'intro');
    r.next();
    const tour: string[] = [];
    while (view().kind === 'tour') {
      tour.push(view().card!.id);
      r.next();
    }
    assert.deepEqual(tour, ['display', 'readouts', 'rt60', 'predly', 'damp', 'mix', 'src', 'play']);
    // 1. CLICK 60 is on; ▶ plays.
    assert.deepEqual([view().kind, view().n], ['do', 1]);
    assert.equal(feed({ playing: true }), 'done');
    assert.equal(beat(), true);
    // 2. Up first does not count; down to the end, release, then up to the end.
    assert.equal(view().n, 2);
    assert.equal(feed({ rt60: 6 }), 'none', 'the top before the bottom does not count');
    assert.equal(feed({ rt60: 0.4 }, true), 'held', 'mid-drag: never judged');
    assert.equal(feed({}), 'none', 'released at the bottom: half way');
    assert.equal(feed({ rt60: 6 }, true), 'held');
    assert.equal(feed({}), 'done', 'released at the top: done');
    assert.equal(view().n, 2, 'the beat: the change stays in view');
    assert.equal(beat(), true);
    // 3. The slider to 1.0 s (the − / + step 0.96 is inside ±4 %), judged on release.
    assert.deepEqual([view().n, view().notice?.n], [3, 2]);
    assert.equal(feed({ rt60: 2 }), 'none', 'a slide that stops elsewhere does not count');
    assert.equal(feed({ rt60: 0.96 }, true), 'held');
    assert.equal(feed({}), 'done');
    beat();
    // 4. PRE-DLY 60 ms, then 0 ms (it opens at 20 ms).
    assert.equal(view().n, 4);
    assert.equal(feed({ predly: 0 }), 'none', '0 ms before 60 ms does not count');
    assert.equal(feed({ predly: 60 }), 'none');
    assert.equal(feed({ predly: 0 }), 'done');
    beat();
    // 5. RT60 near 1.5 s and DARK 2k — with MIX at 35% (asked first when not).
    assert.equal(view().n, 5);
    assert.equal(feed({ mix: 1 }), 'none');
    assert.equal(feed({ rt60: 1.6, damp: 2000 }), 'none', 'not while MIX is off what the NOTICE describes');
    assert.equal(feed({ mix: 0.35 }), 'done');
    beat();
    // 6. MIX 100% WET.
    assert.equal(view().n, 6);
    assert.equal(feed({ mix: 1 }), 'done');
    beat();
    assert.equal(view().kind, 'free');
    assert.equal(view().notice?.n, 6);
  });
  it('step 2 does not count while DAMP is DARK 2k, nor off the 60 BPM click; it counts once they are put back', () => {
    const tourLen = walk.tour.length + 1;
    let s: Record<string, unknown> = { ...START, damp: 2000 };
    const r = F.createWalkRunner(walk, s, tourLen + 1);
    const set = (o: Record<string, unknown>) => r.setState((s = { ...s, ...o }));
    assert.equal(set({ rt60: 0.4 }), false);
    assert.equal(set({ rt60: 6 }), false, 'DARK 2k: the NOTICE would not be true');
    assert.equal(set({ damp: 5500 }), false, 'the sequence restarts with its conditions met');
    assert.equal(set({ rt60: 0.4 }), false);
    assert.equal(set({ tempo: 90 }), false);
    assert.equal(set({ tempo: 60, rt60: 6 }), true);
  });
});

describe('11. rule 10: the card never covers what it points at (375x667 and 375x812, measured 2026-11-29)', () => {
  type R4 = [number, number, number, number];
  type Rect = { x: number; y: number; w: number; h: number };
  const R = ([x, y, w, h]: R4): Rect => ({ x, y, w, h });
  /**
   * The Reverb EXPLORE page as measured in the preview (my own tab, the DOM
   * boxes of each registered spot; RT60 on the slider). Its two-line subtitle
   * puts the tabs, display, readouts and the big button 16 pt lower than
   * Delay's; the well is 16 pt shorter. At 812 the well is 145 pt taller and
   * the lane, dock and keys 145 pt lower (measured). `trayPredly`: PRE-DLY's
   * tray open, as measured.
   */
  const at = (dy: number): Record<string, R4> => ({
    tabs: [0, 73, 375, 41],
    display: [10, 126, 355, 160],
    readouts: [10, 286, 355, 44],
    well: [0, 407, 375, 135 + dy],
    stageToggle: [10, 373, 355, 34],
    play: [323, 20, 38, 38],
    info: [274, 25, 31, 27],
    guideMe: [12, 471, 351, 59],
    lane: [8, 550 + dy, 359, 48],
    dock: [0, 542 + dy, 375, 125],
    'key:rt60': [8, 605 + dy, 67, 53],
    'key:predly': [81, 605 + dy, 67, 53],
    'key:damp': [154, 605 + dy, 67, 53],
    'key:mix': [227, 605 + dy, 67, 53],
    'key:src': [300, 605 + dy, 67, 53],
    'bezel:decaytimert60': [11, 286, 106, 43],
    'bezel:predly': [117, 286, 107, 43],
    'bezel:mix': [223, 286, 107, 43],
    'well:designedResponse': [25, 845, 325, 258],
    'well:responseCaption': [25, 1069, 325, 34],
  });
  const SIZES: { name: string; W: number; H: number; geo: Record<string, R4>; tray?: { key: string; tray: R4; chips: Record<string, R4> } }[] = [
    { name: '375x667', W: 375, H: 667, geo: at(0) },
    { name: '375x812', W: 375, H: 812, geo: at(145) },
    { name: '375x667, PRE-DLY tray open', W: 375, H: 667, geo: at(0), tray: { key: 'predly', tray: [8, 440, 359, 96], chips: { 'chip:predly': [19, 481, 337, 44] } } },
  ];
  const steps = walk.steps;
  const LINE = LY.CHARS_PER_LINE;
  const ln = (t: string) => Math.max(1, Math.ceil(t.length / LINE));
  const fixedOf = (v: Parameters<typeof SP.viewAnchors>[0]): number => {
    let h = 16 + 30;
    if (v.kind === 'intro') return h + 6 + 36 + 60;
    if (v.kind === 'tour') return h + 6 + ln(v.card.line) * 19 + 6 + 36;
    if (v.kind === 'do') {
      if (v.notice) h += 6 + ln(v.notice.step.doneLine ?? '') * 19 + 6 + 15 + ln(LY.firstSentence(v.notice.step.notice)[0]) * 18 + 6 + 25;
      h += 6 + ln(v.step.do) * 19;
    }
    return h;
  };
  const views: { id: string; view: Parameters<typeof SP.viewAnchors>[0]; cardH: number }[] = [
    { id: 'intro', view: { kind: 'intro', at: 0 }, cardH: 330 },
    ...walk.tour.map((card, i) => ({ id: `tour.${card.id}`, view: { kind: 'tour' as const, at: i + 1, card, first: i === 0 }, cardH: 150 })),
    ...steps.map((s, i) => ({ id: s.id, view: { kind: 'do' as const, at: 20 + i, step: s, n: i + 1 }, cardH: 130 })),
    ...steps.slice(1).map((s, i) => ({ id: `${s.id} (NOTICE of ${steps[i].id} rolled in)`, view: { kind: 'do' as const, at: 40 + i, step: s, n: i + 2, notice: { step: steps[i], n: i + 1, done: true } }, cardH: 260 })),
  ];
  function place(size: (typeof SIZES)[number], v: (typeof views)[number]) {
    const geo: Record<string, Rect | undefined> = Object.fromEntries(Object.entries(size.geo).map(([k, r]) => [k, R(r)]));
    if (size.tray) {
      geo.tray = R(size.tray.tray);
      for (const [k, r] of Object.entries(size.tray.chips)) geo[k] = R(r);
    }
    const trayOpen = size.tray?.key ?? null;
    const lane = 'rt60';
    const rectOf = (r: { region: string; box?: Rect }): Rect | null => {
      const m = geo[r.region];
      if (!m) return null;
      const g = r.box ? LY.glassRect(m, r.box) : m;
      if (r.region.startsWith('well:') || r.region === 'guideMe') return LY.clipRect({ x: g.x, y: Math.max(g.y, geo.well!.y), w: g.w, h: Math.min(g.y + g.h, geo.well!.y + geo.well!.h) - Math.max(g.y, geo.well!.y) }, size.W, size.H);
      return g;
    };
    const resolved = SP.viewAnchors(v.view).map((a) => SP.resolveAnchor(a, lane, walk.glass)).filter((r): r is NonNullable<typeof r> => r != null);
    if (trayOpen && resolved.some((r) => r.keyName === trayOpen)) resolved.push({ key: 'tray', region: 'tray', hard: true });
    const lit = resolved.flatMap((r) => {
      const m = rectOf(r);
      return m && m.h > 0 ? [{ rect: LY.padRect(m), hard: r.hard, key: r.key }] : [];
    });
    const tapList = TT.viewTapTargets(walk, v.view);
    const taps = tapList.flatMap((a) => {
      const r = SP.resolveAnchor(a, lane, walk.glass);
      const m = r ? rectOf(r) : null;
      return m ? [{ key: a, rect: LY.padRect(m, LY.TAP_PAD) }] : [];
    });
    const names = new Set<string>([...resolved.filter((r) => r.keyName).map((r) => r.keyName!), ...tapList.map((a) => TO.controlName(a)).filter((n): n is string => n != null)]);
    const own = new Set(resolved.map((r) => r.key));
    const watch = [...new Set([...names].flatMap((n) => TO.watchSpots(walk, n)))]
      .filter((a) => !own.has(a))
      .flatMap((a) => {
        const r = SP.resolveAnchor(a, lane, walk.glass);
        const m = r ? rectOf(r) : null;
        return m ? [LY.padRect(m, LY.TAP_PAD)] : [];
      });
    const blocks = [geo.dock!, geo.lane!].map((r) => LY.padRect(r));
    const readOnly = v.view.kind === 'intro' || !lit.length;
    const rolling = v.view.kind === 'do' && v.view.notice != null;
    const noticeKeys = new Set<string>(rolling && v.view.kind === 'do' && v.view.notice ? asList(v.view.notice.step.noticeAnchor ?? v.view.notice.step.anchor) : []);
    const avoid = trayOpen && !lit.some((l) => l.key === 'tray') ? LY.padRect(geo.tray!) : null;
    const k = LY.cardKeepOut({ lit: readOnly ? [] : lit, taps: taps.map((t) => t.rect), blocks, watch: readOnly ? [] : watch, avoid, rolling, noticeKeys });
    const minH = fixedOf(v.view);
    const cardH = Math.max(v.cardH, minH);
    const base = { W: size.W, H: size.H, topLimit: geo.tabs!.y + geo.tabs!.h, bottomLimit: size.H, hard: k.hard, may: k.may, primary: readOnly ? null : (lit[0]?.rect ?? null), cardH, minH };
    const slot = LY.placeCard({ ...base, soft: k.soft, readouts: k.readouts });
    const roomClear = LY.placeCard({ ...base, hard: [...k.hard, ...k.soft, ...k.readouts], soft: [], readouts: [], may: [] }).maxHeight;
    const roomOverReadouts = LY.placeCard({ ...base, hard: [...k.hard, ...k.soft], soft: [], readouts: [], may: [] }).maxHeight;
    const h = Math.min(cardH, slot.maxHeight);
    const card: Rect = { x: 0, y: slot.top != null ? slot.top : size.H - (slot.bottom ?? 0) - h, w: size.W, h };
    // The engine gives up the readouts (layout.ts tier 2d) when no band beside
    // them holds the card at its shrink height or its fixed part, whichever is
    // more: step 4 with the PRE-DLY tray open at 375x667 (82 pt between the
    // readouts and the tray, under CARD_SHRINK_H 96) — the report lists it.
    return { card, slot, lit, taps, blocks, minH, readoutsNeeded: roomClear < Math.max(LY.CARD_SHRINK_H, minH), displayNeeded: roomOverReadouts < minH };
  }
  for (const size of SIZES) {
    it(`RATCHET ${size.name}: every card and step clears the lane + dock, every tap target and every focus spot`, () => {
      const bad: string[] = [];
      for (const v of views) {
        const { card, slot, lit, taps, blocks, readoutsNeeded, displayNeeded } = place(size, v);
        if (slot.maxHeight < 100) bad.push(`${v.id}: only ${slot.maxHeight} pt of room`);
        for (const b of blocks) if (LY.overlaps(card, b)) bad.push(`${v.id}: over the lane / dock`);
        for (const t of taps) if (LY.overlaps(card, t.rect)) bad.push(`${v.id}: over tap target ${t.key}`);
        for (const l of lit) {
          if (l.key.startsWith('well:') || !LY.overlaps(card, l.rect)) continue;
          if ((l.key === 'readouts' || l.key.startsWith('bezel:')) && readoutsNeeded) continue;
          if (size.tray && displayNeeded && !l.hard) continue;
          bad.push(`${v.id}: over focus spot ${l.key}`);
        }
      }
      assert.deepEqual(bad, []);
    });
  }
  it('RATCHET (nothing truncated): at 375x667 every card and step gets room for its whole instruction and its NOTICE’s first sentence', () => {
    const bad: string[] = [];
    for (const v of views) {
      const { slot, minH } = place(SIZES[0], v);
      if (slot.maxHeight < minH) bad.push(`${v.id}: ${slot.maxHeight} pt for ${minH} pt of words`);
    }
    assert.deepEqual(bad, []);
  });
  it('RATCHET (ready): no dim over anything a card lights or names; no walkDim on its keys', () => {
    const shrink = (r: Rect): Rect => ({ x: r.x + 1, y: r.y + 1, w: r.w - 2, h: r.h - 2 });
    for (const size of SIZES) {
      const bad: string[] = [];
      for (const v of views) {
        const { lit, taps } = place(size, v);
        const panes = LY.dimPanes([...lit.map((l) => l.rect), ...taps.map((t) => t.rect)], size.W, size.H);
        for (const spot of [...lit, ...taps]) if (panes.some((p) => LY.overlaps(p, shrink(spot.rect)))) bad.push(`${size.name} ${v.id}: a dim pane over ${spot.key}`);
        const resolved = SP.viewAnchors(v.view).map((a) => SP.resolveAnchor(a, 'rt60', walk.glass)).filter((r): r is NonNullable<typeof r> => r != null);
        const named = [...SP.viewAnchors(v.view), ...TT.viewTapTargets(walk, v.view)];
        const keys = SP.focusKeys(resolved, named);
        for (const a of named) {
          const m = /^(key|lane):(.+)$/.exec(a);
          if (m && !keys.includes(m[2])) bad.push(`${size.name} ${v.id}: ${m[2]} would be walkDim`);
        }
      }
      assert.deepEqual(bad, []);
    }
  });
});

describe('12. the coordinator-approved rewrites (2026-11-29, report section 2 A–C): words and wiring agree', () => {
  it('step 3 is its own task on the display: drag RT60 to 1.0 s and read 60 dB within about 1 s (no DESIGNED RESPONSE under the card, no repeat of step 2)', () => {
    const s3 = step('reverb.clock');
    assert.equal(s3.do, 'Drag the RT60 slider to 1.0 s.');
    assert.equal(s3.notice, 'On OUT the wash falls from just above the upper dashed guide almost to the bottom within about 1 s: two 30 dB gaps, 60 dB in 1.0 s.');
    assert.deepEqual(s3.done, { param: 'rt60', near: 1.0 });
    assert.deepEqual(E.nearBand(s3.done as { near: number }).map((x: number) => Math.round(x * 100) / 100), [0.96, 1.04], 'the − / + step at 0.96 counts');
    assert.equal(s3.noticeAnchor, 'glass:out');
    for (const s of walk.steps) assert.ok(!asList(s.anchor).some((a) => a.startsWith('well:')) && !/DESIGNED RESPONSE/.test(`${s.do} ${s.notice} ${s.doneLine}`), `${s.id}: names LAB NOTES' chart, which sits under the card`);
  });
  it('step 5’s NOTICE compares OUT with the RT60 slider, both on screen and both lit (the readout strip sits under a rolled-in card at 375x667)', () => {
    const s5 = step('reverb.damping');
    assert.equal(s5.notice, 'The wash nearly reaches the bottom within about 1 s, while the RT60 slider still reads about 1.5 s.');
    assert.deepEqual(s5.noticeAnchor, ['glass:out', 'lane:rt60']);
  });
  it('step 1 is spelled out: what to tap, what to pick, then ▶ (rule 13)', () => {
    assert.equal(step('reverb.play').do, 'Tap SOURCE and pick CLICK 60 from its row of settings. Then tap the play button at the top to play it.');
  });
});

describe('13. the opening card calms (rule 2)', () => {
  const PARTS = /[▸▶ⓘ■]|\b(IN|OUT|RT60|PRE-DLY|DAMP|MIX|SOURCE|CLICK|GAP|DECAY TIME|GUIDE ME|LAB NOTES|DESIGNED RESPONSE)\b/;
  it('learn ≤ 90 characters, two sentences in all, no control or screen-part names, no "your"', () => {
    const { learn, next } = walk.walkIntro!;
    assert.ok(learn.length <= 90, `${learn.length}`);
    assert.equal(`${learn} ${next}`.split(/(?<=[.!?])\s+/).filter((x) => x.trim()).length, 2);
    assert.doesNotMatch(`${learn} ${next}`, PARTS);
    assert.doesNotMatch(`${learn} ${next}`, /\byour\b/i);
    assert.equal(learn, 'How a room’s reflections blend into one fading sound, and how to shape it.');
    assert.equal(next, 'You’ll shape the room yourself and see each change as it happens.');
  });
  it('the display card says what the drawing shows with the default source, accurately: a wash that fades, made of many reflections (rule 26)', () => {
    const display = walk.tour.find((c) => c.id === 'display')!;
    assert.match(display.line, /Watch the OUT side: each gray click is followed by the amber wash, thousands of reflections blended into one fade\./);
    assert.doesNotMatch(display.line, /comes back|echoes? of/);
  });
});
