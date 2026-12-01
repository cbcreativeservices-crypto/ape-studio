/**
 * Guided walkthrough — WAVE 1: the CHORUS lab's EXPLORE walk
 * (src/screens/lab/walks/chorusWalk.ts), pinned to the builder guide's Part 2H
 * and docs/walkthrough/CALLOUT_RULEBOOK.md (rules cited inline).
 *
 *   0. the page, read from the source (fxLabConfigs.tsx chorusConfig);
 *   1. content: the Try steps are content.ts's, word for word; anchors are
 *      real; every done value is a real chip value or inside the fader;
 *   2. budgets and wording; the effect described accurately (rule 26);
 *   3. one Tour card per dock control, in dock order; RATE's key and slider
 *      are ONE card; no two cards in a row ask the same thing (rule 16);
 *   4. control → readout → display connection (rules 5–7);
 *   5. tap targets in word order, real anchors; the pulse order (rule 20);
 *   6. the card never covers a control, tap target or the lane at 375x667
 *      and 375x812 (measured in the preview, 2026-11-29) (rule 10);
 *   7. NOTICE requirements, preconditions first, keep only while needed
 *      (rules 15, 29, 31);
 *   8. done lines, the opening card, abbreviations (rules 2, 19, 27).
 *
 * The Chorus steps' content.ts wording was brought to rules 3, 12, 13 and 15
 * on 2026-11-29 (WAVE1_CHORUS_REPORT.md §2, coordinator-approved); section 9 pins it.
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

const { CHORUS_WALK, CHORUS_NEEDS } = await import('../src/screens/lab/walks/chorusWalk.ts');
const { fxWalkFor } = await import('../src/screens/lab/fxWalks.ts');
const { LAB_LESSONS } = await import('../src/features/lab/guidedLessons/content.ts');
const E = await import('../src/features/lab/walkthrough/evaluate.ts');
const F = await import('../src/features/lab/walkthrough/flow.ts');
const T = await import('../src/features/lab/walkthrough/types.ts');
const RQ = await import('../src/features/lab/walkthrough/requires.ts');
const TT = await import('../src/features/lab/walkthrough/tapTargets.ts');
const TO = await import('../src/features/lab/walkthrough/touch.ts');
const SG = await import('../src/features/lab/walkthrough/segue.ts');
const LY = await import('../src/features/lab/walkthrough/layout.ts');
const SP = await import('../src/features/lab/walkthrough/spots.ts');
const ST = await import('../src/features/lab/screenGuide/types.ts');
const { CHORUS_SCREEN_GUIDES } = await import('../src/screens/lab/chorusScreenGuides.ts');

type Walk = NonNullable<typeof CHORUS_WALK>;
type Step = Walk['steps'][number];
type Rule = NonNullable<Step['done']>;
const walk = CHORUS_WALK as Walk;
const lower = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
const asList = <X,>(a: X | X[] | undefined): X[] => (a == null ? [] : Array.isArray(a) ? a : [a]);
const step = (id: string) => walk.steps.find((s) => s.id === id)!;

const CONFIGS = code('src/screens/lab/fxLabConfigs.tsx');
const CHORUS = CONFIGS.slice(CONFIGS.indexOf('const chorusConfig: FxLabConfig = {'), CONFIGS.indexOf('export const ChorusLabScreen'));

/** The page's controls by walk name (FxLabScreen fxWalkName: short ?? label). */
const PARAMS = [...CHORUS.matchAll(/label: '([^']+)'(?:, short: '([^']+)')?, paramId: P\.(\w+)/g)].map((m) => ({ name: lower(m[2] ?? m[1]), id: m[3] }));
const BEZEL = [...CHORUS.matchAll(/\{ k: '([A-Z]+)', paramId: P\.\w+/g)].map((m) => lower(m[1]));
/** What each control can reach, read from the source and pinned in section 0. */
const REACH: Record<string, { min: number; max: number } | number[]> = {
  rate: { min: 0.1, max: 3 },
  depth: [0.2, 0.5, 1.0],
  delay: [15, 20, 35],
  mix: [0.3, 0.5, 1.0],
};
/** Every option label the page draws (chips and SOURCE), exactly. */
const CHIP_LABELS = ['SUBTLE', 'CLASSIC', 'DEEP', '15 ms', '20 ms', '35 ms', '30%', '50%', '100% = VIBRATO', 'SINE 440 Hz', 'PINK NOISE'];
/** The default page state (chorusConfig `initial`, the first source). */
const START = { playing: false, source: 'sine', tempo: 0, rate: 0.5, depth: 0.5, delay: 20, mix: 0.5 };

describe('0. the page, read from the source', () => {
  it('the Chorus controls by name, their readouts, their values, its sources', () => {
    assert.deepEqual(PARAMS.map((p) => p.name), ['rate', 'depth', 'delay', 'mix']);
    assert.deepEqual(BEZEL, ['rate', 'depth', 'mix'], 'no DELAY readout: DELAY lights OUT and its own key');
    assert.doesNotMatch(CHORUS, /groups:/, 'no group keys: every control has its own dock key');
    assert.match(CHORUS, /label: 'VOICE DELAY', short: 'DELAY', paramId: P\.centerMs/, 'the key and its tray read DELAY');
    assert.match(CHORUS, /fader: \{\s*min: 0\.1, max: 3, log: true/);
    assert.match(CHORUS, /\{ label: 'SUBTLE', value: 0\.2,[^}]*\},\s*\{ label: 'CLASSIC', value: 0\.5,[^}]*\},\s*\{ label: 'DEEP', value: 1\.0,/);
    assert.match(CHORUS, /choices: \[15, 20, 35\]\.map\(\(ms\) => \(\{\s*label: `\$\{ms\} ms`, value: ms,/);
    assert.match(CHORUS, /\{ label: '30%', value: 0\.3 \},\s*\{ label: '50%', value: 0\.5 \},\s*\{ label: '100% = VIBRATO', value: 1\.0 \}/);
    assert.match(CHORUS, /sources: \[srcSine\(440\), SRC_PINK\]/);
    assert.match(CONFIGS, /const srcSine = \(hz: number\) => \(\{ label: `SINE \$\{hz\} Hz`/);
    assert.match(CONFIGS, /const SRC_PINK = \{ label: 'PINK NOISE'/);
    // The start values the steps' words assume.
    assert.match(CHORUS, /label: 'RATE'[\s\S]*?initial: 0\.5,/);
    assert.match(CHORUS, /label: 'DEPTH'[\s\S]*?initial: 0\.5,/);
    assert.match(CHORUS, /label: 'VOICE DELAY'[\s\S]*?initial: 20,/);
    assert.match(CHORUS, /label: 'MIX'[\s\S]*?initial: 0\.5,/);
  });
  it('the walk is registered for the Chorus lab', () => {
    assert.ok(CHORUS_WALK, 'the walk is defined');
    assert.equal(fxWalkFor('chorus'), CHORUS_WALK);
    assert.equal(walk.id, 'chorus.explore');
    assert.equal(walk.title, 'CHORUS LAB');
  });
});

/** Every anchor this page registers (Rack Unit spots, keys, lanes, readouts, glass boxes, well spots, tray chips). */
function validAnchors(): Set<string> {
  const s = new Set<string>(['display', 'readouts', 'dock', 'lane', 'tray', 'play', 'guideMe', 'info']);
  for (const p of PARAMS) {
    s.add(`key:${p.name}`);
    s.add(`chip:${p.name}`);
  }
  // Only RATE has a fader: its lane.
  s.add('lane:rate');
  s.add('key:src');
  s.add('chip:src');
  for (const b of BEZEL) s.add(`bezel:${b}`);
  for (const g of Object.keys(walk.glass ?? {})) s.add(`glass:${g}`);
  const screen = code('src/screens/lab/FxLabScreen.tsx');
  for (const m of screen.matchAll(/<WalkAnchor id="(well:[A-Za-z]+)"/g)) s.add(m[1]);
  return s;
}

describe('1. content', () => {
  const valid = validAnchors();
  it('the Try steps are content.ts’s Chorus steps, word for word, each with a stable unique id', () => {
    const src = LAB_LESSONS.chorus.steps ?? [];
    assert.equal(walk.steps.length, src.length);
    walk.steps.forEach((s: Step, i: number) => {
      assert.equal(s.do, src[i].walkDo ?? src[i].do);
      assert.equal(s.notice, src[i].notice);
      assert.equal(s.why, src[i].why);
      assert.equal(!!s.needsSound, !!src[i].needsSound);
    });
    assert.deepEqual(walk.steps.map((s: Step) => s.id), ['chorus.play', 'chorus.vibrato', 'chorus.rate', 'chorus.seasick', 'chorus.notches']);
  });
  it('every anchor names a real key, readout or spot on this page', () => {
    for (const s of walk.steps) for (const a of [...asList(s.anchor), ...asList(s.noticeAnchor)]) assert.ok(valid.has(a), `${s.id}: ${a}`);
    for (const c of walk.tour) for (const a of [...asList(c.anchor), ...(c.introduces ?? [])]) assert.ok(valid.has(a), `${c.id}: ${a}`);
    for (const a of walk.introduces) assert.ok(valid.has(a), a);
    assert.ok(!valid.has('lane:depth') && !valid.has('bezel:delay'), 'no lane for a choice key, no DELAY readout');
  });
  it('every DO step has a done rule; every target can really be reached (exact on chips, inside the fader)', () => {
    for (const s of walk.steps) {
      assert.ok(s.done, `${s.id}: a DO with no done rule`);
      for (const r of E.ruleLeaves(s.done as Rule)) {
        if ('state' in r) {
          assert.ok(['playing', 'source'].includes(r.state), `${s.id}: ${r.state}`);
          if (r.state === 'source') assert.equal(r.eq, 'sine');
          continue;
        }
        assert.ok('param' in r, `${s.id}: unknown rule`);
        const reach = REACH[r.param];
        assert.ok(reach, `${s.id}: ${r.param} is not a control on this page`);
        const vals = ['eq', 'near', 'min', 'show'].map((k) => (r as Record<string, unknown>)[k]).filter((v): v is number => typeof v === 'number');
        for (const v of vals) {
          if (Array.isArray(reach)) assert.ok(reach.includes(v), `${s.id}: ${r.param} ${v} is not a choice`);
          else assert.ok(v >= reach.min && v <= reach.max, `${s.id}: ${r.param} ${v} outside ${reach.min}–${reach.max}`);
        }
        if ('near' in r) assert.ok(!Array.isArray(reach), `${s.id}: "near" is for a slider; a choice key is exact (rule 18)`);
      }
    }
  });
  it('step 3 "From 0.87 Hz": RATE ≥ 0.87 with DEPTH on CLASSIC is past the LFO SLOWED cap (chorusScope), so the NOTICE is true at done', async () => {
    const CS = await import('../src/screens/lab/chorusScope.ts');
    const leaf = E.ruleLeaves(step('chorus.rate').done as Rule).find((r: Rule) => 'param' in r && r.param === 'rate') as { min: number };
    assert.equal(leaf.min, 0.87);
    assert.equal(CS.chorusLfoSlowed(0.87, 0.5, 440), true);
    assert.equal(CS.chorusLfoSlowed(0.86, 0.5, 440), false, '0.87 is the first 0.01 Hz step that shows it');
    // On PINK NOISE the drawn part is 440 Hz too, so the mark is the same.
    assert.match(CONFIGS, /return \{ srcHz: 440, srcIsNoise: true \};/);
  });
  it('step 5 "about 0.50 Hz" is the normal ± 4 %, and RATE’s − / + reach it from either end (the lane formats its argument, laneStep walks the readout)', async () => {
    const LS = await import('../src/screens/lab/rack/laneStep.ts');
    assert.match(code('src/screens/lab/FxLabScreen.tsx'), /format: \(pos\) => s\.format\(faderVal\(s, pos\)\),/);
    const leaf = E.ruleLeaves(step('chorus.notches').done as Rule).find((r: Rule) => 'param' in r && r.param === 'rate') as { near: number; tol?: number; tolPct?: number };
    assert.equal(leaf.near, 0.5);
    assert.equal(leaf.tol, undefined, 'no special band');
    assert.equal(leaf.tolPct, undefined);
    const [lo, hi] = E.nearBand(leaf);
    // The RATE fader: log 0.10–3.00 Hz, snapped to 0.01 Hz, its readout "0.50 Hz".
    const val = (pos: number) => Math.round(0.1 * Math.pow(30, pos) * 100) / 100;
    const posOf = (v: number) => Math.log(v / 0.1) / Math.log(30);
    const fmt = (pos: number) => `${val(pos).toFixed(2)} Hz`;
    for (const [start, dir] of [[3, -1], [0.1, 1], [0.98, -1]] as const) {
      let p = posOf(start);
      const stops: number[] = [];
      for (let i = 0; i < 80; i++) {
        p = posOf(val(LS.laneStepValue(p, dir, fmt)));
        stops.push(val(p));
        if (dir < 0 ? p <= 0 : p >= 1) break;
      }
      assert.ok(stops.some((v) => v >= lo - 1e-9 && v <= hi + 1e-9), `from ${start} Hz: no stop in ${lo}–${hi}: ${stops.join(' ')}`);
    }
  });
  it('step 5: OUT draws the same at DELAY 15, 20 and 35 ms (the LFO swing covers more than a whole 440 Hz cycle), so the NOTICE says so instead of inventing a change', async () => {
    const CS = await import('../src/screens/lab/chorusScope.ts');
    // The copy's delay swings ± 6 ms × DEPTH; at 440 Hz one cycle is 2.27 ms.
    assert.equal(CS.CHORUS_SWING_MS, 6);
    for (const depth of [0.2, 0.5, 1.0]) assert.ok(2 * CS.CHORUS_SWING_MS * depth > 1000 / 440, `DEPTH ${depth}: the swing covers a whole cycle`);
    assert.match(step('chorus.notches').notice, /^The DELAY key reads 15, 20, then 35 ms, yet OUT looks the same/);
    assert.deepEqual(asList(step('chorus.notches').noticeAnchor), ['key:delay', 'glass:out']);
  });
  it('NEEDS SOUND steps wait on NEXT; the others roll on by themselves', () => {
    walk.steps.forEach((s: Step) => {
      const r = F.createWalkRunner(walk, { ...START }, F.walkItems(walk).findIndex((it: { kind: string; step?: { id: string } }) => it.kind === 'step' && it.step?.id === s.id));
      r.next();
      assert.equal(r.view().kind === 'listen', !!s.needsSound, s.id);
    });
    assert.deepEqual(walk.steps.filter((s: Step) => s.needsSound).map((s: Step) => s.id), ['chorus.rate', 'chorus.seasick']);
  });
});

describe('2. budgets and wording', () => {
  it('Tour lines ≤ 200 (WALK_BUDGET.tourLine); DO / NOTICE / WHY within budget; doneLine ≤ 60', () => {
    for (const c of walk.tour) assert.ok(c.line.length <= T.WALK_BUDGET.tourLine, `${c.id} ${c.line.length}`);
    for (const s of walk.steps) {
      assert.ok(s.do.length <= T.WALK_BUDGET.do, `${s.id} DO`);
      assert.ok(s.notice.length <= T.WALK_BUDGET.notice, `${s.id} NOTICE`);
      assert.ok(s.why.length <= T.WALK_BUDGET.why, `${s.id} WHY`);
      assert.ok(s.doneLine && s.doneLine.length <= SG.DONE_LINE_MAX, `${s.id} doneLine`);
      assert.match(s.doneLine!, /^You /, `${s.id}: the student's own words`);
    }
    assert.ok(walk.freePlay.length <= T.WALK_BUDGET.tourLine);
  });
  /** Every line the walk itself writes (not the content.ts steps, pinned in the report). */
  const ownTexts = (): { id: string; text: string }[] => [
    { id: 'walkIntro', text: `${walk.walkIntro!.learn} ${walk.walkIntro!.next}` },
    ...walk.tour.flatMap((c) => [{ id: `tour.${c.id}`, text: c.line }, ...(c.requires ?? []).map((r) => ({ id: `tour.${c.id}.restore`, text: r.restore }))]),
    ...walk.steps.flatMap((s) => [
      { id: `${s.id}.doneLine`, text: s.doneLine ?? '' },
      ...(s.keep ?? []).map((k, i) => ({ id: `${s.id}.keep${i}`, text: k.hint })),
      ...(s.requires ?? []).map((r, i) => ({ id: `${s.id}.restore${i}`, text: r.restore })),
    ]),
    { id: 'freePlay', text: walk.freePlay },
  ];
  it('house copy: no "N of total", American spelling, "suggest" not "recommend", no "your …" (rule 3)', () => {
    for (const t of ownTexts()) {
      assert.doesNotMatch(t.text, /\b\d+ of \d+\b/, t.id);
      assert.doesNotMatch(t.text, /\bcolour|\bgrey\b|\bbehaviour|\bcentre|\bmetre\b/i, t.id);
      assert.doesNotMatch(t.text, /\brecommend/i, t.id);
      assert.doesNotMatch(t.text, /\byour\b/i, `${t.id}: "${t.text}"`);
    }
  });
  it('the effect described accurately (rule 26): a copy whose delay time keeps wobbling, which bends its pitch a little', () => {
    const tour = (id: string) => walk.tour.find((c) => c.id === id)!.line;
    assert.match(tour('display'), /a blue copy runs a little late, and the bold line is the two mixed/);
    assert.match(tour('rate'), /wobbles the copy’s delay time/);
    assert.match(tour('depth'), /how far the delay time swings/);
    assert.match(tour('depth'), /its pitch bends more/);
    assert.match(tour('mix'), /At 100% only the copy is left/);
    // Never the Delay lab's "comes back" idea, never "echo".
    for (const t of ownTexts()) assert.doesNotMatch(t.text, /comes back|\becho/i, t.id);
  });
  it('glass boxes sit inside the display (0–1); the note box is the bottom-left scope note', () => {
    for (const [k, b] of Object.entries(walk.glass ?? {}) as [string, { x: number; y: number; w: number; h: number }][]) {
      assert.ok(b.x >= 0 && b.y >= 0 && b.w > 0 && b.h > 0 && b.x + b.w <= 1.0001 && b.y + b.h <= 1.0001, k);
    }
    assert.deepEqual(Object.keys(walk.glass ?? {}).sort(), ['in', 'note', 'out']);
    // fxAnim FlowScene: the note at left 8, bottom 3; the stage at 0.42.
    const anim = code('src/screens/lab/fxAnim.tsx');
    assert.match(anim, /const STAGE_FRAC = 0\.42;/);
    assert.match(anim, /\{ fontSize: 10 \* ts, left: 8 \* ts, bottom: 3 \* ts \}/);
    assert.match(anim, /const note = lfoSlowed \? `\$\{srcHz\} Hz · LFO SLOWED` : srcIsNoise \? `\$\{srcHz\} Hz PART OF THE NOISE` : `SCOPE · \$\{srcHz\} Hz TONE`;/);
  });
});

describe('3. one card per control, in dock order (rule 16)', () => {
  const controlOf = (a: string) => (a === 'play' ? 'play' : a.replace(/^(key|lane|chip):/, ''));
  const LABEL: Record<string, string> = { rate: 'RATE', depth: 'DEPTH', delay: 'DELAY', mix: 'MIX', src: 'SOURCE' };
  const word = (a: string) => (a === 'display' ? /display/i : a === 'play' ? /play button/ : new RegExp(LABEL[a.slice(a.indexOf(':') + 1)] ?? a.slice(a.indexOf(':') + 1)));
  it('every dock key, every readout, the RATE slider, ▶ and the display are introduced, each by a card that names it', () => {
    const need = ['display', 'play', 'lane:rate', ...BEZEL.map((b) => `bezel:${b}`), 'key:src', ...PARAMS.map((p) => `key:${p.name}`)];
    assert.deepEqual([...walk.introduces].sort(), [...need].sort());
    for (const a of walk.introduces) {
      const byTour = walk.tour.some((c) => (c.introduces ?? []).includes(a) && word(a).test(c.line));
      assert.ok(byTour, `${a}: no card names it`);
    }
  });
  it('the Tour: the display, the readouts, then RATE, DEPTH, DELAY, MIX, SOURCE and ▶, one each', () => {
    assert.deepEqual(walk.tour.map((c) => c.id), ['display', 'readouts', 'rate', 'depth', 'delay', 'mix', 'src', 'play']);
    const cards = walk.tour.filter((c) => (c.introduces ?? []).some((a) => /^(key:|lane:|play$)/.test(a)));
    assert.deepEqual(cards.map((c) => controlOf((c.introduces ?? [])[0])), ['rate', 'depth', 'delay', 'mix', 'src', 'play']);
    for (const c of walk.tour) {
      assert.ok(!asList(c.anchor).includes('dock'), `${c.id}: one card for the whole dock`);
      const controls = [...new Set((c.introduces ?? []).filter((a) => /^(key:|lane:|chip:|play$)/.test(a)).map(controlOf))];
      assert.ok(controls.length <= 1, `${c.id} introduces ${controls.length} controls`);
    }
  });
  it('RATCHET: RATE’s key and slider are ONE card that pulses the slider; no two cards in a row ask for the same action', () => {
    const rate = walk.tour.filter((c) => (c.introduces ?? []).some((a) => controlOf(a) === 'rate'));
    assert.equal(rate.length, 1);
    assert.deepEqual([...(rate[0].introduces ?? [])].sort(), ['key:rate', 'lane:rate']);
    assert.deepEqual(rate[0].tapTargets, ['lane:rate']);
    assert.doesNotMatch(rate[0].line, /Tap RATE/, 'RATE is already on the slider when the page opens');
    assert.match(code('src/screens/lab/FxLabScreen.tsx'), /initialParam: faderParam \? String\(faderParam\.paramId\) : '',/);
    const action = (c: (typeof walk.tour)[number]) => [...new Set((c.tapTargets ?? []).map(controlOf))].sort().join('|');
    for (let i = 1; i < walk.tour.length; i++) {
      const a = action(walk.tour[i - 1]);
      if (a) assert.notEqual(action(walk.tour[i]), a, `${walk.tour[i - 1].id} → ${walk.tour[i].id}`);
    }
    // The Try steps: no two in a row with the same whole task.
    for (let i = 1; i < walk.steps.length; i++) assert.notDeepEqual(walk.steps[i].done, walk.steps[i - 1].done);
  });
});

describe('4. control → readout → display (rules 5–7)', () => {
  const isControl = (a: string) => /^(key:|lane:|chip:)/.test(a) || a === 'play';
  const isWatch = (a: string) => /^(glass:|bezel:)/.test(a) || a === 'display' || a === 'readouts';
  it('every card or step that points at a control lights a readout or the part of the display that changes', () => {
    for (const c of walk.tour) if (asList(c.anchor).some(isControl)) assert.ok(asList(c.anchor).some(isWatch), `tour ${c.id}`);
    for (const s of walk.steps) if (asList(s.anchor).some(isControl)) assert.ok(asList(s.anchor).some((x) => /^glass:/.test(x) || x === 'display'), `${s.id}`);
  });
  it('each control card lights its own readout where it has one, and OUT; SOURCE lights IN and the note', () => {
    const anchorOf = (id: string) => asList(walk.tour.find((c) => c.id === id)!.anchor);
    for (const [id, cell] of [['rate', 'bezel:rate'], ['depth', 'bezel:depth'], ['mix', 'bezel:mix']]) {
      assert.ok(anchorOf(id).includes(cell as never), `${id} → ${cell}`);
      assert.ok(anchorOf(id).includes('glass:out' as never), `${id} → OUT`);
    }
    assert.ok(anchorOf('delay').includes('glass:out' as never), 'DELAY → OUT (it has no readout)');
    assert.deepEqual(anchorOf('src').slice(1), ['glass:in', 'glass:note']);
  });
  it('every NOTICE points at something on screen: the display, a readout or a key', () => {
    for (const s of walk.steps) {
      const n = asList(s.noticeAnchor ?? s.anchor);
      assert.ok(n.some((x) => isWatch(x) || /^key:/.test(x)), `${s.id}: ${n.join(', ')}`);
    }
    assert.deepEqual(asList(step('chorus.rate').noticeAnchor), ['glass:out', 'glass:note'], 'the LFO SLOWED note is lit');
  });
  it('touch lights: every dock control (and ▶) has watch spots; DEPTH → its readout and OUT', () => {
    for (const n of ['rate', 'depth', 'delay', 'mix', 'src', 'play']) assert.ok(TO.watchSpots(walk, n).length > 0, n);
    assert.deepEqual(TO.watchSpots(walk, 'key:depth'), ['bezel:depth', 'glass:out']);
    assert.equal(TO.paramControl(walk, 'source'), 'src');
    assert.equal(TO.paramControl(walk, 'playing'), 'play');
  });
});

describe('5. tap targets (rule 20)', () => {
  const valid = validAnchors();
  const texts = (): { id: string; text: string; taps: string[] }[] => [
    { id: 'intro', text: `${walk.walkIntro!.learn} ${walk.walkIntro!.next}`, taps: walk.introTapTargets ?? [] },
    ...walk.tour.map((c) => ({ id: `tour.${c.id}`, text: c.line, taps: c.tapTargets ?? [] })),
    ...walk.steps.map((s) => ({ id: s.id, text: s.do, taps: s.tapTargets ?? [] })),
    { id: 'free', text: `${walk.freePlay} ${ST.SCREEN_INTRO_WALK_NOTE}`, taps: walk.freeTapTargets ?? [] },
  ];
  it('RATCHET: every text that says tap / press / open / pick / switch / slide / drag declares tap targets, each a real anchor', () => {
    for (const t of texts()) {
      if (TT.TAP_WORDS.test(t.text)) assert.ok(t.taps.length > 0, `${t.id}: "${t.text}" has no tapTargets`);
      for (const a of t.taps) assert.ok(valid.has(a), `${t.id}: ${a} is not a registered anchor`);
    }
    for (const r of [...walk.steps.flatMap((s) => s.requires ?? []), ...walk.tour.flatMap((c) => c.requires ?? [])]) for (const a of r.tap ?? []) assert.ok(valid.has(a), a);
  });
  it('each tap target names a control the words mention, in the order the words name them', () => {
    const LABEL: Record<string, string> = { rate: 'RATE', depth: 'DEPTH', delay: 'DELAY', mix: 'MIX', src: 'SOURCE', play: 'play button', guideMe: 'GUIDE ME', info: 'ⓘ' };
    for (const t of texts()) {
      let at = -1;
      for (const a of t.taps) {
        const name = TT.tapName(a);
        const pos = t.text.indexOf(LABEL[name] ?? '\u0000');
        const slider = a.startsWith('lane:') && /\bthe slider\b/.test(t.text);
        assert.ok(pos >= 0 || slider, `${t.id}: ${a} is not named`);
        if (!a.startsWith('chip:')) {
          assert.ok(pos >= at || slider, `${t.id}: ${a} out of word order`);
          at = Math.max(at, pos);
        }
      }
    }
  });
  it('the lists, as pinned', () => {
    assert.equal(walk.introTapTargets, undefined, 'the calm opening card names no control');
    assert.deepEqual(walk.freeTapTargets, ['guideMe', 'info']);
    for (const c of walk.tour.filter((x) => x.id !== 'display' && x.id !== 'readouts')) assert.deepEqual(c.tapTargets, (c.introduces ?? []).slice(0, 1), c.id);
    assert.deepEqual(step('chorus.play').tapTargets, ['key:src', 'chip:src', 'play']);
    assert.deepEqual(step('chorus.vibrato').tapTargets, ['key:mix', 'chip:mix']);
    assert.deepEqual(step('chorus.rate').tapTargets, ['key:depth', 'chip:depth', 'lane:rate']);
    assert.deepEqual(step('chorus.seasick').tapTargets, ['key:depth', 'chip:depth', 'lane:rate']);
    assert.deepEqual(step('chorus.notches').tapTargets, ['lane:rate', 'key:delay', 'chip:delay']);
  });
  const now = (id: string, st: Record<string, unknown>, tray: string | null = null, blocked?: Record<string, string>) => {
    const s = step(id);
    return TT.pulseTargets(s.tapTargets!, { walk, rule: s.done, keep: (s.keep ?? []).map((k) => k.rule), state: { ...START, ...st }, used: new Set<string>(), tray, blocked }, () => true);
  };
  it('a DO step pulses one target at a time, in order; one already set is skipped', () => {
    assert.deepEqual(now('chorus.play', { source: 'pink' }), ['key:src']);
    assert.deepEqual(now('chorus.play', { source: 'pink' }, 'src'), ['chip:src'], 'its tray open: the pick inside it');
    assert.deepEqual(now('chorus.play', { source: 'sine' }), ['play']);
    assert.deepEqual(now('chorus.play', { source: 'sine' }, null, { playing: 'grayed' }), [], '▶ grayed on the web: nothing pulses, the card says why');
    // Step 3: DEPTH only while it is not on CLASSIC; then the RATE slider.
    assert.deepEqual(now('chorus.rate', { depth: 1 }), ['key:depth']);
    assert.deepEqual(now('chorus.rate', { depth: 0.5 }), ['lane:rate']);
    // Step 4: DEPTH → DEEP, then RATE to the top.
    assert.deepEqual(now('chorus.seasick', { depth: 0.5, rate: 1 }), ['key:depth']);
    assert.deepEqual(now('chorus.seasick', { depth: 1, rate: 1 }), ['lane:rate']);
    // Step 5: RATE back to 0.50 Hz first, then DELAY.
    assert.deepEqual(now('chorus.notches', { rate: 3 }), ['lane:rate']);
    assert.deepEqual(now('chorus.notches', { rate: 0.5 }), ['key:delay']);
    assert.deepEqual(now('chorus.notches', { rate: 0.5 }, 'delay'), ['chip:delay']);
  });
});

describe('6. the card never covers a control, a tap target or the lane (rule 10)', () => {
  type R4 = [number, number, number, number];
  type Rect = { x: number; y: number; w: number; h: number };
  const R = ([x, y, w, h]: R4): Rect => ({ x, y, w, h });
  /**
   * The Chorus EXPLORE page as measured in the preview (2026-11-29, tab
   * #labpreview/ChorusLab at 375x667, getBoundingClientRect of each labeled
   * element): the rack is the Delay rack (same glass, bezel, lane and dock);
   * the well starts lower (the model note and the "Sound off?" line), so
   * GUIDE ME is at y 499. At 812 the well is 145 pt taller.
   */
  const at = (dy: number): Record<string, R4> => ({
    tabs: [0, 59, 375, 41],
    display: [11, 111, 353, 158],
    readouts: [11, 270, 353, 43],
    well: [0, 425, 375, 117 + dy],
    stageToggle: [10, 383, 355, 34],
    play: [323, 12, 38, 38],
    info: [274, 17, 31, 27],
    guideMe: [12, 499, 351, 59],
    lane: [8, 550 + dy, 359, 48],
    dock: [0, 542 + dy, 375, 125],
    'key:rate': [8, 605 + dy, 67, 53],
    'key:depth': [81, 605 + dy, 67, 53],
    'key:delay': [154, 605 + dy, 67, 53],
    'key:mix': [227, 605 + dy, 67, 53],
    'key:src': [300, 605 + dy, 67, 53],
    'bezel:rate': [11, 270, 106, 43],
    'bezel:depth': [117, 270, 107, 43],
    'bezel:mix': [223, 270, 107, 43],
    'well:designedResponse': [25, 856, 325, 340],
    'well:responseCaption': [25, 1094, 325, 102],
  });
  const SIZES: { name: string; W: number; H: number; geo: Record<string, R4>; tray?: { key: string; tray: R4; chips: Record<string, R4> } }[] = [
    { name: '375x667', W: 375, H: 667, geo: at(0) },
    { name: '375x812', W: 375, H: 812, geo: at(145) },
    // The MIX tray open (measured: the tray at y 440, its row of chips at y 481).
    { name: '375x667, MIX tray open', W: 375, H: 667, geo: at(0), tray: { key: 'mix', tray: [8, 440, 359, 96], chips: { 'chip:mix': [19, 481, 337, 44] } } },
    // The DELAY tray open (measured: two rows, its blurb under the chips; the tray at y 368).
    { name: '375x667, DELAY tray open', W: 375, H: 667, geo: at(0), tray: { key: 'delay', tray: [8, 368, 359, 168], chips: { 'chip:delay': [19, 409, 337, 44] } } },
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
    // A NOTICE rolls in above the next DO only after a step that is not NEEDS SOUND
    // (a listening step's NOTICE waits on NEXT and is gone when the next DO shows: flow.ts).
    ...steps.slice(1).flatMap((s, i) => (steps[i].needsSound ? [] : [{ id: `${s.id} (NOTICE of ${steps[i].id} rolled in)`, view: { kind: 'do' as const, at: 40 + i, step: s, n: i + 2, notice: { step: steps[i], n: i + 1, done: true } }, cardH: 260 }])),
  ];
  function place(size: (typeof SIZES)[number], v: (typeof views)[number]) {
    const geo: Record<string, Rect | undefined> = Object.fromEntries(Object.entries(size.geo).map(([k, r]) => [k, R(r)]));
    if (size.tray) {
      geo.tray = R(size.tray.tray);
      for (const [k, r] of Object.entries(size.tray.chips)) geo[k] = R(r);
    }
    const trayOpen = size.tray?.key ?? null;
    const lane = 'rate';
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
      return m ? [{ rect: LY.padRect(m), hard: r.hard, key: r.key }] : [];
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
    return { card, slot, lit, taps, blocks, minH, readoutsNeeded: roomClear < minH, displayNeeded: roomOverReadouts < minH };
  }
  /** Known exceptions by size (none since the 2026-11-29 step 5 rewording; the
   *  DELAY tray is two rows tall, its chips then the picked chip's blurb). */
  const KNOWN: Record<string, string[]> = {};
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
      assert.deepEqual(bad, KNOWN[size.name] ?? []);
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
});

describe('7. the words are true for the screen (rules 15, 29, 31)', () => {
  const need = (id: string) => (step(id).requires ?? []).map((r) => JSON.stringify(r.rule)).sort();
  const MIX = JSON.stringify({ param: 'mix', lt: 1 });
  it('each NOTICE declares what it needs, checked word by word', () => {
    assert.deepEqual(need('chorus.play'), [MIX], 'the bold line swells and thins only with the dry sound in');
    assert.deepEqual(need('chorus.vibrato'), [], 'MIX is the task itself');
    assert.deepEqual(need('chorus.rate'), [JSON.stringify({ param: 'depth', eq: 0.5 })], '"From 0.87 Hz" holds at CLASSIC');
    assert.deepEqual(need('chorus.seasick'), [JSON.stringify({ state: 'source', eq: 'sine' })], 'a pitch wobble is clearest on the tone');
    assert.deepEqual(need('chorus.notches'), [MIX], 'the caption names notches only below 100%');
    for (const s of walk.steps) assert.ok(Array.isArray(s.requires), s.id);
    // The display card says the bold line swells: it needs the dry sound in too.
    assert.deepEqual((walk.tour.find((c) => c.id === 'display')!.requires ?? []).map((r) => JSON.stringify(r.rule)), [MIX]);
    assert.match(CHORUS, /heroCaption: \(v\) =>\s*v\[P\.modMix\] >= 1\s*\? '100% wet removes the dry voice/);
  });
  it('RATCHET: every step counts only with its requirements met (flow.ts stepRule)', () => {
    for (const s of walk.steps) {
      const rule = JSON.stringify(F.stepRule(s));
      for (const r of s.requires ?? []) assert.ok(rule.includes(JSON.stringify(r.rule)), `${s.id}: ${JSON.stringify(r.rule)} not in its rule`);
      // A keep rule is part of the done rule too (flow.ts counts `done` + `requires` only).
      for (const k of s.keep ?? []) assert.ok(JSON.stringify(s.done).includes(JSON.stringify(k.rule)), `${s.id}: keep ${JSON.stringify(k.rule)} not in done`);
    }
  });
  it('an unmet precondition leads the DO as "First, …", its control pulsing first (rule 29)', () => {
    const s1 = RQ.stepDoNow(step('chorus.play'), { ...START, mix: 1 });
    assert.deepEqual(s1.lead, ['First, set MIX back to 30% or 50%: at 100% = VIBRATO only the copy is left, with nothing to swell against.']);
    assert.deepEqual(s1.tap, ['key:mix', 'chip:mix']);
    assert.deepEqual(RQ.stepDoNow(step('chorus.play'), START).lead, []);
    const s4 = RQ.stepDoNow(step('chorus.seasick'), { ...START, source: 'pink' });
    assert.deepEqual(s4.lead, ['First, set SOURCE back to SINE 440 Hz (hertz): the pitch wobble is clearest on a steady tone.']);
    const s5 = RQ.stepDoNow(step('chorus.notches'), { ...START, mix: 1, rate: 3 });
    assert.equal(s5.lead.length, 1);
    assert.equal(s5.text, step('chorus.notches').do);
    // Step 1's SOURCE and step 3's DEPTH are the task (or a keep), never a "First, set …" restore line.
    assert.deepEqual(RQ.stepDoNow(step('chorus.play'), { ...START, source: 'pink' }).lead, []);
  });
  it('step 3 asks for DEPTH only while it is not on CLASSIC (a keep), never as an "if it does not" line (rule 31)', () => {
    const s3 = step('chorus.rate');
    assert.deepEqual(RQ.stepDoNow(s3, START).lead, []);
    assert.deepEqual(RQ.stepDoNow(s3, { ...START, depth: 1 }).lead, ['First, DEPTH needs to read CLASSIC: tap DEPTH and pick CLASSIC.']);
    assert.equal(s3.given, undefined, 'no "already" sentence');
  });
  it('the restore line replaces a NOTICE that is no longer true, then the NOTICE comes back', () => {
    // Step 1's NOTICE rolled in above step 2: step 2's task IS MIX 100%, so the
    // hand-off (requires.ts noticeRequires) never asks to undo it.
    const rolled = { kind: 'do' as const, at: 20, step: step('chorus.vibrato'), n: 2, notice: { step: step('chorus.play'), n: 1, done: true } };
    assert.equal(RQ.viewRestore(rolled, START), null);
    assert.equal(RQ.viewRestore(rolled, { ...START, mix: 1 }), null, 'the next task owns MIX');
    // Step 5's NOTICE on the end card: MIX moved to 100% afterwards gets the restore line.
    const free = { kind: 'free' as const, at: 40, notice: { step: step('chorus.notches'), n: 5, done: true } };
    assert.equal(RQ.viewRestore(free, { ...START, delay: 35 }), null);
    const r = RQ.viewRestore(free, { ...START, delay: 35, mix: 1 });
    assert.ok(r);
    assert.equal(r.where, 'notice');
    assert.deepEqual(r.lines, [CHORUS_NEEDS.mixUnder100.restore]);
    assert.deepEqual(r.tap, ['key:mix', 'chip:mix']);
    const listen = { kind: 'listen' as const, at: 30, step: step('chorus.rate'), n: 3, done: true };
    assert.equal(RQ.viewRestore(listen, { ...START, rate: 1 }), null);
    assert.deepEqual(RQ.viewRestore(listen, { ...START, rate: 1, depth: 1 })!.lines, [CHORUS_NEEDS.depthClassic.restore]);
    // The display card keeps its line and adds what is showing instead at 100%.
    const display = walk.tour.find((c) => c.id === 'display')!;
    assert.match(RQ.viewRestore({ kind: 'tour', at: 1, card: display, first: false }, { ...START, mix: 1 })!.lines[0], /only the copy is left, so the bold line holds still/);
    assert.equal(RQ.viewRestore({ kind: 'tour', at: 1, card: display, first: false }, { ...START, source: 'pink' }), null, 'PINK NOISE still draws its 440 Hz part');
  });
  it('the done rules play out: a seq means then; a step done before its precondition holds does not count', () => {
    // Step 2: 100% then 50%.
    const at2 = F.walkItems(walk).findIndex((it: { kind: string; step?: { id: string } }) => it.kind === 'step' && it.step?.id === 'chorus.vibrato');
    const r2 = F.createWalkRunner(walk, { ...START }, at2);
    assert.equal(r2.setState({ ...START, mix: 0.3 }), false);
    assert.equal(r2.setState({ ...START, mix: 1 }), false);
    assert.equal(r2.setState({ ...START, mix: 0.5 }), true);
    // Step 5: RATE near 0.50 Hz, then DELAY 15 → 20 → 35, with MIX under 100%.
    const at5 = F.walkItems(walk).findIndex((it: { kind: string; step?: { id: string } }) => it.kind === 'step' && it.step?.id === 'chorus.notches');
    const r5 = F.createWalkRunner(walk, { ...START, rate: 3 }, at5);
    assert.equal(r5.setState({ ...START, rate: 3, delay: 15 }), false, 'RATE first');
    assert.equal(r5.setState({ ...START, rate: 0.5, delay: 15 }), false);
    assert.equal(r5.setState({ ...START, rate: 0.5, delay: 20 }), false);
    assert.equal(r5.setState({ ...START, rate: 0.5, delay: 35, mix: 1 }), false, 'not while MIX is at 100%');
    assert.equal(r5.setState({ ...START, rate: 0.5, delay: 35 }), true);
    // Step 3: RATE past 0.87 counts only on CLASSIC.
    const at3 = F.walkItems(walk).findIndex((it: { kind: string; step?: { id: string } }) => it.kind === 'step' && it.step?.id === 'chorus.rate');
    const r3 = F.createWalkRunner(walk, { ...START, depth: 1 }, at3);
    assert.equal(r3.setState({ ...START, depth: 1, rate: 1 }), false);
    assert.equal(r3.setState({ ...START, depth: 0.5, rate: 1 }), true);
  });
  it('no card text carries a conditional fix-it line or an unchecked "already"', () => {
    const CONDITIONAL = /\bif (it|they|that|this|the \w+) (does|do|is|are|reads?|shows?)( not|n[’']t)\b|\bif not\b|\botherwise\b|\bunless\b/i;
    for (const s of walk.steps) {
      for (const t of [s.do, ...(s.keep ?? []).map((k) => k.hint), ...(s.requires ?? []).map((r) => r.restore)]) assert.doesNotMatch(t, CONDITIONAL, s.id);
      assert.doesNotMatch(s.do, /\balready\b/, s.id);
    }
  });
});

describe('8. the opening card, done lines, abbreviations (rules 2, 19, 27)', () => {
  it('the calm opening card: learn ≤ 90 characters, two sentences at most, no control or screen-part names', () => {
    const PARTS = /[▸▶ⓘ■]|\b(IN|OUT|RATE|DEPTH|DELAY|MIX|SOURCE|SINE|PINK NOISE|CLASSIC|SUBTLE|DEEP|VIBRATO|LFO|CHORUS|GUIDE ME|LAB NOTES|DESIGNED RESPONSE)\b/;
    const { learn, next } = walk.walkIntro!;
    assert.ok(learn.length <= 90, `${learn.length}`);
    assert.equal(`${learn} ${next}`.split(/(?<=[.!?])\s+/).filter((x) => x.trim()).length, 2);
    assert.doesNotMatch(`${learn} ${next}`, PARTS);
    assert.equal(learn, 'How chorus makes one sound seem like two players, and when it goes too far.');
    assert.equal(next, 'You’ll set the wobble yourself and see each change as it happens.');
    assert.equal(walk.intro, CHORUS_SCREEN_GUIDES.explore.intro, 'the ⓘ guide keeps its own words');
  });
  it('each done line names what the student did', () => {
    assert.deepEqual(walk.steps.map((s: Step) => s.doneLine), [
      'You picked SINE 440 Hz and pressed play.',
      'You set MIX to 100% = VIBRATO, then back to 50%.',
      'You took RATE past 0.87 Hz with DEPTH on CLASSIC.',
      'You set DEPTH to DEEP and RATE to 3.00 Hz.',
      'You stepped DELAY from 15 to 20 to 35 ms.',
    ]);
  });
  const map = walk.abbreviations ?? {};
  const TOKEN: Record<string, RegExp> = { LFO: /\bLFO\b/, Hz: /\bHz\b/, ms: /\d\s?ms\b/ };
  const explained = (t: string, abbr: string) => t.includes(`(${map[abbr]})`);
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
    ...walk.tour.flatMap((c) => (c.requires ?? []).map((r) => ({ id: `tour.${c.id}.restore`, text: r.restore }))),
    ...walk.steps.flatMap((s) => (s.requires ?? []).map((r) => ({ id: `${s.id}.restore`, text: r.restore }))),
  ];
  it('the map: LFO (low-frequency oscillator), Hz (hertz), ms (milliseconds)', () => {
    assert.deepEqual(map, { LFO: 'low-frequency oscillator', Hz: 'hertz', ms: 'milliseconds' });
  });
  it('RATCHET: walking the cards in order, the first that uses each short form writes it out; a restore line always does', () => {
    for (const abbr of Object.keys(map)) {
      const first = inOrder().find((t) => TOKEN[abbr].test(t.text));
      assert.ok(first, `${abbr} is never used`);
      assert.ok(explained(first.text, abbr), `${abbr} first appears on ${first.id} without (${map[abbr]})`);
    }
    for (const t of anyTime()) for (const abbr of Object.keys(map)) if (TOKEN[abbr].test(t.text)) assert.ok(explained(t.text, abbr), `${t.id}: ${abbr} not written out`);
    assert.match(walk.tour.find((c) => c.id === 'rate')!.line, /LFO \(low-frequency oscillator\)/);
  });
  it('RATCHET: every ALL-CAPS short word (2–5 letters) is a plain word, an on-screen label, or in the map', () => {
    const KNOWN = new Set(['RATE', 'DEPTH', 'DELAY', 'MIX', 'SINE', 'PINK', 'NOISE', 'DEEP', 'IN', 'OUT', 'LAB', 'NOTES', 'GUIDE', 'ME', 'STEP', 'BY', 'PLAY']);
    const unknown = new Set<string>();
    for (const t of [...inOrder(), ...anyTime()]) for (const m of t.text.matchAll(/\b[A-Z]{2,5}\b/g)) if (!KNOWN.has(m[0]) && !(m[0] in map)) unknown.add(m[0]);
    assert.deepEqual([...unknown], []);
  });
});

describe('9. every option label quoted is drawn on the page, exactly (rule 13)', () => {
  const quoted = (t: string): string[] => [...t.matchAll(/100% = VIBRATO|\d+%|\d+ ms|SUBTLE|CLASSIC|DEEP|SINE 440 Hz|PINK NOISE/g)].map((m) => m[0]);
  it('the Tour cards that open a row of settings say so, say what to pick, and quote real labels', () => {
    for (const c of walk.tour.filter((x) => ['depth', 'delay', 'mix', 'src'].includes(x.id))) {
      assert.match(c.line, /^Tap [A-Z]+\. A row of settings opens: pick /, c.id);
      assert.ok(c.line.split(/(?<=\.)\s+/).length >= 2, `${c.id}: the result is its own sentence`);
      assert.match(c.line, /OUT|IN/, `${c.id}: says where to look`);
      // A bare "100%" names the 100% = VIBRATO chip by its value ("At 100% only the copy is left").
      for (const q of quoted(c.line)) assert.ok(CHIP_LABELS.some((l) => l === q || l.startsWith(`${q} `)), `${c.id}: "${q}"`);
    }
    assert.match(walk.tour.find((c) => c.id === 'depth')!.line, /pick SUBTLE, CLASSIC or DEEP/);
    assert.match(walk.tour.find((c) => c.id === 'delay')!.line, /pick 15 ms, 20 ms or 35 ms/);
    assert.match(walk.tour.find((c) => c.id === 'mix')!.line, /pick 30%, 50% or 100% = VIBRATO/);
    assert.match(walk.tour.find((c) => c.id === 'src')!.line, /pick SINE 440 Hz or PINK NOISE/);
  });
  it('every label a step, keep hint or restore line quotes is drawn on the page', () => {
    for (const s of walk.steps) for (const t of [s.do, ...(s.keep ?? []).map((k) => k.hint), ...(s.requires ?? []).map((r) => r.restore)]) for (const q of quoted(t)) {
      if (/^\d+%$/.test(q) && !['30%', '50%'].includes(q)) continue; // "100% = VIBRATO" is matched whole
      assert.ok(CHIP_LABELS.includes(q) || /^\d+ ms$/.test(q), `${s.id}: "${q}"`);
    }
  });
  it('every step DO that opens a row of settings says "Tap X … pick …"; no unchecked state claims; no "your" in the steps (rules 3, 12, 13, 15; applied 2026-11-29)', () => {
    for (const s of walk.steps) {
      if (!(s.tapTargets ?? []).some((a) => a.startsWith('chip:'))) continue;
      // A keep hint is part of the instruction: it leads the DO while needed (step 3's DEPTH).
      assert.match([...(s.keep ?? []).map((k) => k.hint), s.do].join(' '), /\b[Tt]ap [A-Z]+\b[^.]*\bpick\b/, `${s.id}: "${s.do}"`);
    }
    assert.doesNotMatch(step('chorus.play').do, /at the start settings/, 'an unchecked state claim');
    assert.doesNotMatch(step('chorus.rate').do, /from 0\.50 Hz/, 'RATE may have moved in the tour');
    assert.match(step('chorus.rate').do, /past 0\.87 Hz/, 'the words name what the done rule needs');
    assert.doesNotMatch(step('chorus.notches').do, /open LAB NOTES/, 'the walk cannot light or open LAB NOTES');
    // Step 5's NOTICE points at what is visible with the card up; the caption is only its second sentence (batch rule).
    assert.equal(step('chorus.notches').notice, 'The DELAY key reads 15, 20, then 35 ms, yet OUT looks the same: the copy keeps sliding and the bold line keeps swelling. The caption under DESIGNED RESPONSE reads notches every 67, 50, then 29 Hz.');
    for (const st of walk.steps) {
      const first = st.notice.split(/(?<=\.)\s+/)[0];
      assert.doesNotMatch(first, /LAB NOTES|DESIGNED RESPONSE|caption/, `${st.id}: the NOTICE's first sentence points under the card`);
      for (const a of asList(st.noticeAnchor)) assert.doesNotMatch(a, /^well:/, `${st.id}: a LAB NOTES spot as the thing to watch`);
    }
    for (const s of walk.steps) for (const t of [s.do, s.notice, s.why]) assert.doesNotMatch(t, /\byour (gray|sound|dry)\b/, `${s.id}: "your" (rule 3)`);
    assert.deepEqual(walk.steps.map((s: Step) => s.do), [
      'Tap SOURCE and pick SINE 440 Hz from its row of settings. Then tap the play button at the top to play it.',
      'Tap MIX and pick 100% = VIBRATO from its row of settings, then pick 50%.',
      'With DEPTH on CLASSIC, drag the RATE slider up, past 0.87 Hz.',
      'Tap DEPTH and pick DEEP from its row of settings. Then drag the RATE slider all the way up, to 3.00 Hz.',
      'Drag the RATE slider back to about 0.50 Hz. Then tap DELAY and pick 15 ms, then 20 ms, then 35 ms.',
    ]);
  });
});
