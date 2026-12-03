/**
 * Guided walkthrough, WAVE 1 batch B: the GATE lab's EXPLORE walk
 * (src/screens/lab/walks/gateWalk.ts), pinned to the builder guide Part 2H
 * and docs/walkthrough/CALLOUT_RULEBOOK.md, plus what is special to this lab:
 *   • GR, what five of the six NOTICEs read, is MEASURED LIVE: "— dB" and an
 *     empty ladder while stopped. Every GR step needs ▶ in its done rule (so
 *     the web's grayed ▶ gives NEXT), asks for it with a "First, …" keep while
 *     stopped, and declares it in `requires` (a ■ swaps the NOTICE for its
 *     restore line);
 *   • with sound off on the CLICK, RANGE / HOLD / RLS are "not yet" keys that
 *     open no tray (gateConfig ignoredBy): their Tour cards say "While ▶
 *     plays, tap …", never a bare "Tap RANGE. A row of settings opens";
 *   • THRESH snaps to whole dB, so −35 / −20 / −50 are exact;
 *   • the steps' GR numbers hold only on the CLICK.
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
const lower = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
const asList = <X,>(a: X | X[] | undefined): X[] => (a == null ? [] : Array.isArray(a) ? a : [a]);
const step = (id: string) => walk.steps.find((s) => s.id === id)!;
const tour = (id: string) => walk.tour.find((c) => c.id === id)!;

const CONFIGS = code('src/screens/lab/fxLabConfigs.tsx');
const GATE = CONFIGS.slice(CONFIGS.indexOf('const gateConfig: FxLabConfig = {'), CONFIGS.indexOf('export const GateLabScreen'));
const SCREEN = code('src/screens/lab/FxLabScreen.tsx');

/** The page's controls by walk name (FxLabScreen fxWalkName: short ?? label). */
const PARAMS = [...GATE.matchAll(/label: '([^']+)'(?:, short: '([^']+)')?, paramId: P\.(\w+)/g)].map((m) => ({ name: lower(m[2] ?? m[1]), id: m[3] }));
const BEZEL = [...[...GATE.matchAll(/\{ k: '([A-Z]+)', paramId: P\.\w+/g)].map((m) => lower(m[1])), 'gr'];
/** What each control can reach, read from the source and pinned here. */
const REACH: Record<string, { min: number; max: number } | number[]> = {
  thresh: { min: -50, max: -20 },
  range: [-20, -40, -70],
  hold: [0, 10, 100],
  rls: [20, 100, 500],
};
/** The defaults the page opens with (tempo: the CLICK's own 90 BPM). */
const START: State = { thresh: -35, range: -40, hold: 10, rls: 100, source: 'click', playing: false, tempo: 90 };
/** Every whole dB the THRESH fader can land on (snap: Math.round). */
const THRESH_GRID = [...Array(31).keys()].map((i) => -50 + i);
const GR_STEPS = ['gate.open', 'gate.shut', 'gate.range', 'gate.hold', 'gate.slow'];

describe('0. the page, read from the source', () => {
  it('the Gate controls by name, their chips, defaults, readouts and sources', () => {
    assert.deepEqual(PARAMS.map((p) => p.name), ['thresh', 'range', 'hold', 'rls']);
    assert.deepEqual(BEZEL, ['thresh', 'range', 'gr']);
    assert.match(GATE, /choices: \[-50, -35, -20\]\.map/);
    assert.match(GATE, /initial: -35,\s*fader: \{ min: -50, max: -20, snap: Math\.round,/);
    assert.match(GATE, /\{ label: '−20 dB GENTLE', value: -20,[^}]*\},\s*\{ label: '−40 dB', value: -40,[^}]*\},\s*\{ label: '−70 dB SILENCE', value: -70,/);
    assert.match(GATE, /choices: \[0, 10, 100\]\.map\(\(ms\) => \(\{ label: `\$\{ms\} ms`, value: ms \}\)\),\s*initial: 10,/);
    assert.match(GATE, /\{ label: '20 ms CHATTER', value: 20 \},\s*\{ label: '100 ms', value: 100 \},\s*\{ label: '500 ms', value: 500 \},\s*\],\s*initial: 100,/);
    assert.match(GATE, /initial: -40,/);
    assert.match(GATE, /sources: \[srcClick\(90\), SRC_PINK\]/);
    assert.match(CONFIGS, /const srcClick = \(bpm: number\) => \(\{ label: `CLICK \$\{bpm\}`/);
    assert.match(CONFIGS, /const SRC_PINK = \{ label: 'PINK NOISE'/);
    assert.match(GATE, /pollGr: 'gate',/);
    assert.match(GATE, /clickTempoMax: \{\s*bpm: 105,/);
  });
  it('GR is measured live: "— dB" on the readout and an empty ladder while stopped; the gate has no model GR', () => {
    assert.match(SCREEN, /v: running \? `\$\{grDb\.toFixed\(1\)\} dB` : config\.pollGr === 'comp' && grModelDb != null \? `\$\{grModelDb\.toFixed\(1\)\} dB` : '— dB',/);
    assert.match(SCREEN, /grDb=\{running \? grDb : \(grModel \?\? 0\)\}/);
    assert.doesNotMatch(GATE, /grModel/);
  });
  it('with sound off on the CLICK, RANGE / HOLD / RLS are "not yet" keys (their Tour cards rest on this)', () => {
    assert.match(GATE, /ctx\.soundOff &&\s*ctx\.source\?\.gen\.mode === GEN_MODES\.click &&\s*\(paramId === P\.rangeDb \|\| paramId === P\.holdMs \|\| paramId === P\.releaseMs\)\s*\? \{ why: GATE_QUIET_WHY\(paramId\), value: 'with sound' \}/);
    // ▶ turns sound on (and a mute stops the transport), so while it plays the trays open.
    assert.match(SCREEN, /const ok = await requestAudioOutput\(\);/);
    assert.match(SCREEN, /useStopOnAudioMute\(setRunning\);/);
  });
  it('the walk is registered for the Gate lab', () => {
    assert.equal(fxWalkFor('gate'), walk);
    assert.equal(walk.id, 'gate.explore');
    assert.equal(walk.title, 'GATE LAB');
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
  it('the Try steps are content.ts’s Gate steps, word for word, each with a unique id', () => {
    const src = LAB_LESSONS.gate.steps ?? [];
    assert.equal(walk.steps.length, 6);
    walk.steps.forEach((s: Step, i: number) => {
      assert.equal(s.do, src[i].walkDo ?? src[i].do);
      assert.equal(s.notice, src[i].notice);
      assert.equal(s.why, src[i].why);
    });
    const ids = walk.steps.map((s: Step) => s.id);
    assert.deepEqual(ids, ['gate.open', 'gate.shut', 'gate.range', 'gate.hold', 'gate.slow', 'gate.chatter']);
    assert.equal(new Set(ids).size, ids.length);
  });
  it('the lab’s words (coordinator-approved 2026-11-30, rule 13: what to tap, what opens, the exact labels)', () => {
    assert.equal(step('gate.open').do, 'Tap SOURCE and pick CLICK 90 from its row of settings. Then tap the play button at the top to play it.');
    assert.equal(step('gate.shut').do, 'Drag the THRESH slider all the way up, to −20 dB.');
    assert.equal(step('gate.range').do, 'Drag the THRESH slider all the way down, to −50 dB. Tap RLS and pick 20 ms CHATTER. Then tap RANGE and pick −20 dB GENTLE, −40 dB, then −70 dB SILENCE.');
    assert.equal(step('gate.hold').do, 'Keep THRESH at −50 dB and RLS at 20 ms CHATTER. Tap HOLD and pick 0 ms, then 100 ms.');
    assert.equal(step('gate.slow').do, 'Keep THRESH at −50 dB. Tap RLS and pick 500 ms.');
    assert.equal(step('gate.chatter').do, 'Tap SOURCE and pick PINK NOISE. Tap RLS and pick 20 ms CHATTER. Then drag the THRESH slider slowly up toward −20 dB.');
    // The DO names RANGE's chips in the order the done rule (and the NOTICE) needs.
    assert.deepEqual((E.ruleLeaves(step('gate.range').done as Rule) as { param?: string; eq?: number }[]).filter((r) => r.param === 'range').map((r) => r.eq), [-20, -40, -70]);
    // A DO that says "Keep …" carries it as `given`, shown only while true.
    for (const id of ['gate.hold', 'gate.slow']) assert.ok(step(id).given && step(id).do.startsWith(step(id).given!), id);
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
          if (r.state === 'source') assert.ok(['click', 'pink'].includes(String(r.eq)), `${s.id}: source ${r.eq}`);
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
  it('THRESH: −35, −20 and −50 dB each accept exactly that one whole dB the fader lands on', () => {
    const accepts = (r: Rule) => THRESH_GRID.filter((v) => E.leafHolds(r, { thresh: v }));
    const leaf = (id: string) => E.ruleLeaves(step(id).done as Rule).find((r: Rule) => 'param' in r && r.param === 'thresh') as Rule;
    assert.deepEqual(accepts(leaf('gate.open')), [-35]);
    assert.deepEqual(accepts(leaf('gate.shut')), [-20]);
    for (const id of ['gate.range', 'gate.hold', 'gate.slow']) assert.deepEqual(accepts(leaf(id)), [-50], id);
    // Step 6: "toward the noise's level", up from step 5's −50 dB.
    assert.deepEqual(accepts(leaf('gate.chatter')), THRESH_GRID.filter((v) => v >= -30));
  });
  it('only step 6 (heard, on PINK NOISE) waits on NEXT; the others are read on GR', () => {
    assert.deepEqual(walk.steps.filter((s) => s.needsSound).map((s) => s.id), ['gate.chatter']);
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
    // The flow canvas is narrower than the glass (the ladder stands to its
    // right, measured 313 of 355 pt at 375 wide): IN ends and OUT starts
    // left of the 0.42 a full-width scene would put the stage at.
    const g = walk.glass!;
    assert.ok(g.in.x + g.in.w <= 0.42 * (313 / 355) && g.out.x >= 0.42 * (313 / 355), 'IN left of the GATE bar, OUT right of it');
    assert.ok(g.out.x + g.out.w <= g.gr.x, 'OUT ends before the GR ladder');
    assert.match(SCREEN, /<GrLadder/);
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
  it('one card per dock control, in dock order, then ▶; never one card for the whole dock', () => {
    const cards = walk.tour.filter((c) => (c.introduces ?? []).some((a) => /^(key:|lane:|play$)/.test(a)));
    assert.deepEqual(cards.map((c) => controlOf((c.introduces ?? [])[0])), ['thresh', 'range', 'hold', 'rls', 'src', 'play']);
    assert.deepEqual(walk.tour.map((c) => c.id), ['display', 'readouts', 'thresh', 'range', 'hold', 'rls', 'src', 'play']);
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
  it('the connection: each control card lights its readout and the part of the display it changes', () => {
    const lit = (id: string) => asList(tour(id).anchor);
    assert.ok(lit('thresh').includes('bezel:thresh' as never) && lit('thresh').includes('glass:in' as never) && lit('thresh').includes('glass:out' as never));
    assert.ok(lit('range').includes('bezel:range' as never));
    for (const id of ['range', 'hold', 'rls', 'play']) assert.ok(lit(id).includes('bezel:gr' as never) && lit(id).includes('glass:gr' as never), `${id} → GR and its ladder`);
    for (const id of ['hold', 'rls']) assert.ok(lit(id).includes('glass:out' as never), `${id} → the tail on the OUT side`);
    assert.ok(lit('src').includes('glass:in' as never), 'SOURCE → IN');
    for (const s of walk.steps) assert.ok(asList(s.anchor).some((a) => /^glass:/.test(a) || a === 'display'), `${s.id}: no part of the display`);
  });
  it('RATCHET: a NOTICE about GR lights GR and its ladder, and only what is visible while the card is up', () => {
    for (const s of walk.steps) {
      const n = asList(s.noticeAnchor ?? s.anchor);
      assert.ok(n.some((a) => /^(glass:|bezel:|key:)/.test(a) || a === 'display'), `${s.id}: NOTICE points at nothing on screen`);
      assert.ok(!n.some((a) => a.startsWith('well:')), `${s.id}: a LAB NOTES part sits under the card`);
      if (/\bGR\b/.test(s.notice)) assert.deepEqual([...n].sort(), ['bezel:gr', 'glass:gr'], s.id);
    }
  });
  it('touch lights: ▶ and the source light their own key and what they change', () => {
    assert.equal(TO.paramControl(walk, 'source'), 'src');
    assert.equal(TO.paramControl(walk, 'playing'), 'play');
    assert.equal(TO.paramControl(walk, 'tempo'), 'src');
    for (const c of ['lane:thresh', 'key:thresh', 'key:range', 'key:hold', 'key:rls', 'key:src', 'play']) {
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
    thresh: /THRESH/, range: /RANGE/, hold: /HOLD/, rls: /RLS/,
    src: /SOURCE|CLICK 90|PINK NOISE/, play: /play button|\bPlay\b/, guideMe: /GUIDE ME/, info: /ⓘ/,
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
  it('the tour cards pulse their own key; the steps pulse ▶ first (while stopped), then key → chip → next key', () => {
    for (const c of walk.tour.filter((x) => x.id !== 'display' && x.id !== 'readouts')) assert.deepEqual(c.tapTargets, (c.introduces ?? []).slice(0, 1), c.id);
    assert.deepEqual(step('gate.open').tapTargets, ['lane:thresh', 'key:src', 'chip:src', 'play']);
    assert.deepEqual(step('gate.shut').tapTargets, ['play', 'lane:thresh']);
    assert.deepEqual(step('gate.range').tapTargets, ['play', 'lane:thresh', 'key:rls', 'chip:rls', 'key:range', 'chip:range']);
    assert.deepEqual(step('gate.hold').tapTargets, ['play', 'lane:thresh', 'key:rls', 'chip:rls', 'key:hold', 'chip:hold']);
    assert.deepEqual(step('gate.slow').tapTargets, ['play', 'lane:thresh', 'key:rls', 'chip:rls']);
    assert.deepEqual(step('gate.chatter').tapTargets, ['play', 'key:src', 'chip:src', 'key:rls', 'chip:rls', 'lane:thresh']);
  });
  const now = (id: string, st: State, tray: string | null = null, blocked?: Record<string, string>) => {
    const s = step(id);
    return TT.pulseTargets(s.tapTargets!, { walk, rule: s.done, keep: (s.keep ?? []).map((k) => k.rule), state: { ...START, ...st }, used: new Set<string>(), tray, blocked }, () => true);
  };
  it('the pulse walks the DO one target at a time; a grayed ▶ (the web) never pulses', () => {
    // Step 3: ▶, then THRESH, then RLS (its tray, its chip), then RANGE.
    assert.deepEqual(now('gate.range', {}), ['play']);
    assert.deepEqual(now('gate.range', { playing: true }), ['lane:thresh']);
    assert.deepEqual(now('gate.range', { playing: true, thresh: -50 }), ['key:rls']);
    assert.deepEqual(now('gate.range', { playing: true, thresh: -50 }, 'rls'), ['chip:rls']);
    assert.deepEqual(now('gate.range', { playing: true, thresh: -50, rls: 20 }), ['key:range']);
    assert.deepEqual(now('gate.range', { playing: true, thresh: -50, rls: 20 }, 'range'), ['chip:range']);
    assert.deepEqual(now('gate.range', { thresh: -50 }, null, { playing: 'grayed' }), ['key:rls'], 'web: ▶ is skipped');
    // Step 1 from the start settings: ▶ (THRESH, CLICK already right).
    assert.deepEqual(now('gate.open', {}), ['play']);
    assert.deepEqual(now('gate.open', { source: 'pink' }), ['key:src']);
    assert.deepEqual(now('gate.open', { thresh: -40 }), ['lane:thresh']);
  });
});

describe('5. the text is always true for what is on screen', () => {
  it('every step and card declares what its NOTICE / line needs (an empty list = checked, needs nothing)', () => {
    for (const s of walk.steps) assert.ok(Array.isArray(s.requires), s.id);
    for (const c of walk.tour) assert.ok(Array.isArray(c.requires), c.id);
  });
  const has = (s: Step, rule: object) => (s.requires ?? []).some((r) => JSON.stringify(r.rule) === JSON.stringify(rule));
  it('RATCHET: every NOTICE that reads GR needs ▶ and the CLICK, ▶ is part of its done rule, and a "First, tap ▶" keep asks for it', () => {
    for (const s of walk.steps) {
      if (!/\bGR\b/.test(s.notice)) continue;
      assert.ok(GR_STEPS.includes(s.id), `${s.id} reads GR`);
      assert.ok(has(s, { state: 'playing' }), `${s.id}: GR reads "— dB" while stopped`);
      assert.ok(has(s, { state: 'source', eq: 'click' }), `${s.id}: the GR numbers are the CLICK's`);
      assert.ok(E.ruleLeaves(s.done as Rule).some((r: Rule) => 'state' in r && r.state === 'playing'), `${s.id}: ▶ in the done rule (the web's grayed ▶ gives NEXT)`);
    }
    for (const id of GR_STEPS.slice(1)) assert.ok((step(id).keep ?? []).some((k) => JSON.stringify(k.rule) === '{"state":"playing"}' && /^First, tap the play button/.test(k.hint)), id);
    assert.equal(GR_STEPS.filter((id) => /\bGR\b/.test(step(id).notice)).length, 5);
  });
  it('the GR numbers’ conditions: step 1 at −35 dB with a release that closes; steps 3–4 at −50 dB and 20 ms CHATTER; step 5 at −50 dB', () => {
    assert.ok(has(step('gate.open'), { param: 'thresh', near: -35, tol: 0.5 }));
    assert.ok(has(step('gate.open'), { param: 'rls', max: 100 }));
    for (const id of ['gate.range', 'gate.hold']) {
      assert.ok(has(step(id), { param: 'thresh', near: -50, tol: 0.5 }), id);
      assert.ok(has(step(id), { param: 'rls', eq: 20 }), id);
    }
    assert.ok(has(step('gate.slow'), { param: 'thresh', near: -50, tol: 0.5 }));
    assert.ok(!has(step('gate.slow'), { param: 'rls', eq: 20 }), 'step 5 sets RLS itself');
    assert.deepEqual(step('gate.chatter').requires, [], 'heard, not drawn');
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
  });
  it('THE DISPLAY card on PINK NOISE: its restore line; the readouts card needs nothing', () => {
    const display = tour('display');
    assert.equal(RQ.viewRestore({ kind: 'tour', at: 1, card: display, first: false }, START), null);
    const r = RQ.viewRestore({ kind: 'tour', at: 1, card: display, first: false }, { ...START, source: 'pink' });
    assert.ok(r);
    assert.deepEqual(r.lines, ['This source is a steady noise, not single hits. Tap SOURCE and pick CLICK 90 to see each hit and what the gate turns down.']);
    assert.deepEqual(r.tap, ['key:src', 'chip:src']);
    assert.equal(RQ.viewRestore({ kind: 'tour', at: 2, card: tour('readouts'), first: false }, { ...START, source: 'pink' }), null);
  });
  it('RANGE / HOLD / RLS Tour cards: the row opens "While the sound plays" (sound off on the CLICK, their keys open none)', () => {
    for (const id of ['range', 'hold', 'rls']) {
      const line = tour(id).line;
      // Age-13 pass (rule 34): "and" in place of the colon; the condition still leads the tap.
      assert.match(line, new RegExp(`While the sound plays, tap ${tour(id).title.split(' ')[0]} and a row of settings opens\\.`), id);
      assert.doesNotMatch(line, /^Tap /, `${id}: never a bare "Tap … A row opens"`);
    }
  });
  it('the "First, …" lines, in order: the CLICK, then ▶, then a kept value; with all met, the DO alone', () => {
    const shut = RQ.stepDoNow(step('gate.shut'), { ...START, source: 'pink', thresh: -35 });
    assert.deepEqual(shut.lead, ['First, tap SOURCE and pick CLICK 90. These GR (GAIN REDUCTION) readings are for the click.', 'Then tap the play button at the top to play.']);
    assert.deepEqual(shut.tap, ['key:src', 'chip:src']);
    assert.deepEqual(RQ.stepDoNow(step('gate.shut'), { ...START, playing: true }).lead, []);
    // Step 4: the "Keep …" sentence only while it is true.
    const hold = RQ.stepDoNow(step('gate.hold'), { ...START, playing: true, thresh: -50 });
    assert.deepEqual(hold.lead, ['First, tap RLS and pick 20 ms CHATTER.']);
    assert.equal(hold.text, 'Tap HOLD and pick 0 ms, then 100 ms.');
    // Step 5: THRESH off → its keep leads and "Keep THRESH …" is left out.
    const slow = RQ.stepDoNow(step('gate.slow'), { ...START, playing: true, thresh: -40 });
    assert.deepEqual(slow.lead, ['First, drag the THRESH slider to −50 dB.']);
    assert.equal(slow.text, 'Tap RLS and pick 500 ms.');
    const held = RQ.stepDoNow(step('gate.hold'), { ...START, playing: true, thresh: -50, rls: 20 });
    assert.deepEqual(held.lead, []);
    assert.equal(held.text, step('gate.hold').do);
    // Step 1: RLS at 500 ms is asked back first (sound on, its tray opens).
    assert.deepEqual(RQ.stepDoNow(step('gate.open'), { ...START, rls: 500 }).lead, ['First, tap RLS (RELEASE) and pick 20 ms CHATTER or 100 ms (milliseconds). This step watches the gate close between hits.']);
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
  it('each step completes from where the one before leaves it, in order, then the heard step, then Free play', () => {
    let s: State = { ...START };
    const r = F.createWalkRunner(walk, s, first);
    const go = (o: State) => {
      s = { ...s, ...o };
      r.setState(s);
    };
    const n = () => (r.view() as V).n;
    assert.equal(n(), 1);
    go({ playing: true });
    assert.equal(n(), 2, 'CLICK 90 at −35 dB is the start: ▶ alone does step 1');
    go({ thresh: -20 });
    assert.equal(n(), 3);
    go({ thresh: -50 });
    go({ rls: 20 });
    go({ range: -70 });
    assert.equal(n(), 3, '−70 first is not the order the NOTICE reads');
    go({ range: -20 });
    go({ range: -40 });
    assert.equal(n(), 3);
    go({ range: -70 });
    assert.equal(n(), 4);
    go({ hold: 100 });
    assert.equal(n(), 4, '100 before 0 is not the compare');
    go({ hold: 0 });
    go({ hold: 100 });
    assert.equal(n(), 5);
    go({ rls: 500 });
    assert.equal(n(), 6);
    go({ source: 'pink' });
    go({ rls: 20 });
    go({ thresh: -31 });
    assert.equal(n(), 6, 'not yet toward the noise');
    go({ thresh: -26 });
    assert.equal((r.view() as V).kind, 'listen', 'heard: NOTICE + WHY with NEXT');
    r.next();
    assert.equal((r.view() as V).kind, 'free');
  });
  it('stopped, nothing counts: ■ holds every GR step', () => {
    const at2 = items.findIndex((it: { kind: string; step?: { id: string } }) => it.kind === 'step' && it.step?.id === 'gate.shut');
    let s: State = { ...START };
    const r = F.createWalkRunner(walk, s, at2);
    s = { ...s, thresh: -20 };
    r.setState(s);
    assert.equal((r.view() as V).n, 2);
    s = { ...s, playing: true };
    r.setState(s);
    assert.equal((r.view() as V).n, 3);
  });
  it('step 2: the slider is judged on release, then the 1 s beat', () => {
    const at2 = items.findIndex((it: { kind: string; step?: { id: string } }) => it.kind === 'step' && it.step?.id === 'gate.shut');
    let s: State = { ...START, playing: true };
    const r = F.createWalkRunner(walk, s, at2, { deferDone: true });
    const g = SG.createDoneGate(() => r);
    const feed = (o: State, dragging: boolean, t: number) => {
      s = { ...s, ...o };
      return g.change(s, dragging, t);
    };
    assert.equal(feed({ thresh: -20 }, true, 0), 'held', 'never mid-drag');
    assert.equal(feed({}, false, 10), 'done');
    assert.equal(g.tick(1009), false);
    assert.equal(g.tick(1010), true);
    assert.equal((r.view() as V).n, 3);
  });
  it('the web (▶ grayed): every step but none of the tour has a blocked reason, so NEXT stands in', () => {
    for (const s of walk.steps) assert.ok(E.ruleLeaves(s.done as Rule).some((r: Rule) => 'state' in r && r.state === 'playing'), s.id);
  });
  it('Show me: none here (each step needs ▶, which Show me never presses — engine gap, see the report)', () => {
    const setters = Object.fromEntries([...PARAMS.map((p) => p.name), 'source'].map((n) => [n, { set: () => {} }]));
    assert.deepEqual(walk.steps.filter((s) => s.done && E.ruleShowable(s.done, setters)).map((s) => s.id), []);
  });
});

describe('7. words: every instruction names what to tap, what opens, what to pick, exactly as drawn', () => {
  /** Every option label the Gate page draws. */
  const LABELS = new Set<string>([...GATE.matchAll(/\{ label: '([^']+)', value:/g)].map((m) => m[1]));
  for (const t of [-50, -35, -20]) LABELS.add(`−${Math.abs(t)} dB`);
  for (const ms of [0, 10, 100]) LABELS.add(`${ms} ms`);
  LABELS.add('CLICK 90');
  LABELS.add('PINK NOISE');
  /** Option-like words in an instruction. */
  const quoted = (t: string): string[] =>
    [...t.matchAll(/−20 dB GENTLE|−70 dB SILENCE|20 ms CHATTER|CLICK 90|PINK NOISE/g)].map((m) => m[0]);
  const texts = () => [
    ...walk.tour.map((c) => ({ id: `tour.${c.id}`, text: c.line, tray: ['range', 'hold', 'rls', 'src'].includes(c.id) })),
    ...walk.tour.flatMap((c) => (c.requires ?? []).map((r) => ({ id: `tour.${c.id}.restore`, text: r.restore, tray: false }))),
    ...walk.steps.map((s) => ({ id: s.id, text: [...(s.keep ?? []).map((k) => k.hint), s.do].join(' '), tray: false })),
    ...walk.steps.flatMap((s) => (s.requires ?? []).map((r) => ({ id: `${s.id}.restore`, text: r.restore, tray: false }))),
  ];
  it('RATCHET: a tour card that opens a row says so, and says what to pick — every chip, never a compressed range', () => {
    for (const t of texts().filter((x) => x.tray)) {
      assert.match(t.text, /\bA row of settings opens\b|\ba row of settings opens\b/, `${t.id}: does not say what opens`);
      assert.match(t.text, /\b[Pp]ick\b/, `${t.id}: does not say what to pick`);
    }
    assert.match(tour('range').line, /Pick −20 dB GENTLE, −40 dB or −70 dB SILENCE/);
    assert.match(tour('hold').line, /Pick 0 ms, 10 ms or 100 ms/);
    assert.match(tour('rls').line, /Pick 20 ms CHATTER, 100 ms or 500 ms/);
    assert.match(tour('src').line, /Pick CLICK 90 or PINK NOISE/);
  });
  it('RATCHET: every option label quoted is drawn on the page, character for character', () => {
    for (const t of texts()) for (const q of quoted(t.text)) assert.ok(LABELS.has(q), `${t.id}: "${q}" is not a label on the page`);
    for (const l of ['−20 dB GENTLE', '−40 dB', '−70 dB SILENCE', '20 ms CHATTER', '100 ms', '500 ms']) assert.ok(LABELS.has(l), l);
  });
  it('action → result: the instruction, then (its own sentence) what changes and where to look', () => {
    for (const c of walk.tour.filter((x) => ['thresh', 'range', 'hold', 'rls', 'src'].includes(x.id))) {
      assert.ok(c.line.split(/(?<=\.)\s+/).length >= 2, `${c.id}: the result is its own sentence`);
      assert.match(c.line, /OUT|IN|\bGR\b/, `${c.id}: says where to look`);
    }
    assert.match(tour('thresh').line, /Drag the slider/);
  });
  it('the effect described accurately: a gate turns down what falls below THRESH; above it, the sound passes', () => {
    assert.match(walk.walkIntro!.learn, /turns quiet sound down and lets loud sound through/);
    assert.match(tour('thresh').line, /the level a hit must rise above to open the gate/);
    assert.match(tour('display').line, /a dotted outline shows the hit untouched/);
    // Rule 34: the gate's words said in everyday words the first time.
    assert.match(tour('range').line, /^RANGE sets how far down the gate turns the sound when it closes\./);
    assert.match(tour('hold').line, /^HOLD sets how long the gate waits before it starts to close\./);
    assert.match(tour('rls').line, /^RLS \(RELEASE\) sets how fast the gate closes once HOLD runs out\./);
    assert.match(tour('readouts').line, /GR is how far the gate turns the sound down right now\./);
  });
});

describe('8. the opening card, abbreviations, done lines', () => {
  const PARTS = /[▸▶ⓘ■]|\b(IN|OUT|THRESH|RANGE|HOLD|RLS|GR|SOURCE|CLICK|PINK|GENTLE|SILENCE|CHATTER|GUIDE ME|LAB NOTES)\b/;
  it('RATCHET: the opening card calms: learn ≤ 90 characters, two sentences, no control or screen-part names', () => {
    const { learn, next } = walk.walkIntro!;
    assert.ok(learn.length <= 90, `${learn.length}`);
    assert.equal(`${learn} ${next}`.split(/(?<=[.!?])\s+/).filter((x) => x.trim()).length, 2);
    assert.doesNotMatch(`${learn} ${next}`, PARTS);
    assert.doesNotMatch(`${learn} ${next}`, /\byour\b/i);
    assert.match(next, /^You’ll set the gate yourself/);
  });
  const map = walk.abbreviations ?? {};
  const TOKEN: Record<string, RegExp> = { THRESH: /\bTHRESH\b/, GR: /\bGR\b/, RLS: /\bRLS\b/, dB: /\bdB\b/, ms: /\d\s?ms\b/, BPM: /\bBPM\b/ };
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
    assert.deepEqual(map, { THRESH: 'THRESHOLD', GR: 'GAIN REDUCTION', RLS: 'RELEASE', dB: 'decibels', ms: 'milliseconds', BPM: 'beats per minute' });
  });
  it('RATCHET: the first card that uses each short form writes it out; a line that can show any time does too', () => {
    for (const abbr of Object.keys(map)) {
      const first = inOrder().find((t) => TOKEN[abbr].test(t.text));
      if (first) assert.ok(explained(first.text, abbr), `${abbr} first appears on ${first.id} without (${map[abbr]})`);
    }
    for (const t of anyTime()) for (const abbr of Object.keys(map)) if (TOKEN[abbr].test(t.text)) assert.ok(explained(t.text, abbr), `${t.id}: ${abbr} not written out`);
  });
  it('RATCHET: every ALL-CAPS short word (2–5 letters) is a plain word or an on-screen label, or it is in the map', () => {
    const KNOWN = new Set(['IN', 'OUT', 'GATE', 'RANGE', 'HOLD', 'MIX', 'CLICK', 'PINK', 'NOISE', 'SOURCE', 'LAB', 'NOTES', 'GUIDE', 'ME', 'STEP', 'BY', 'TEMPO', 'GAIN']);
    const unknown = new Set<string>();
    for (const t of [...inOrder(), ...anyTime()]) for (const m of t.text.matchAll(/\b[A-Z]{2,5}\b/g)) if (!KNOWN.has(m[0]) && !(m[0] in map)) unknown.add(m[0]);
    assert.deepEqual([...unknown], []);
  });
  it('RATCHET: every step says what the student did: ≤ 60 characters, "You …", the exact labels', () => {
    for (const s of walk.steps) {
      assert.ok(s.doneLine && s.doneLine.length <= SG.DONE_LINE_MAX, `${s.id}: ${s.doneLine?.length}`);
      assert.match(s.doneLine!, /^You /, s.id);
    }
    assert.equal(step('gate.range').doneLine, 'You tried RANGE at −20, −40 and −70 dB.');
  });
});

describe('9. the lab’s CURRENT words, pinned (age-13 pass, rule 34): a content.ts change re-checks this wiring', () => {
  const src = LAB_LESSONS.gate.steps ?? [];
  it('the NOTICEs as content.ts has them', () => {
    assert.deepEqual(src.map((s: { notice: string }) => s.notice), [
      'GR drops to 0.0 as each hit opens the gate. Between hits it goes back up.',
      'GR stays at the RANGE amount the whole time. The short click never opens the gate.',
      'Between hits GR reaches 20.0, 40.0, then 70.0 dB.',
      'At 100 ms, GR stays at 0.0 for a moment after each hit. Then it starts to go up.',
      'GR stays at 0.0 the whole time.',
      'Listen for the noise jumping louder and quieter as the gate opens and shuts quickly. This is called chatter. Then try HOLD 100 ms or a slower RLS.',
    ]);
  });
  it('the WHYs as content.ts has them', () => {
    assert.deepEqual(src.map((s: { why: string }) => s.why), [
      'Sound above THRESH opens the gate and gets through untouched. Once it falls below THRESH, the gate turns it down.',
      'The gate measures this short click as quieter than −20 dB. So to the gate it is all quiet sound.',
      'RANGE sets how far the gate turns the sound down when it closes. The number is how many dB quieter it makes it.',
      'The gate waits for the HOLD time before it starts to close. So a sound that is fading away can’t shut it too soon.',
      'With a slow RLS, the level the gate measures also falls slowly. So it never drops below −50 dB before the next hit.',
      'The noise level keeps moving just above and below THRESH. With a fast RLS, the gate opens and shuts on every small change.',
    ]);
  });
});
