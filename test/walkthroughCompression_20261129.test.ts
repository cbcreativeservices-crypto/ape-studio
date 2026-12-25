/**
 * Guided walkthrough, WAVE 1 batch B: the COMPRESSION lab's EXPLORE walk
 * (src/screens/lab/walks/compressionWalk.ts), pinned to the builder guide
 * Part 2H, its batch-B addendum and docs/walkthrough/CALLOUT_RULEBOOK.md,
 * plus what is special to this lab:
 *   • GR is LIVE: every NOTICE quotes the GR readout, which measures only
 *     while the sound plays, so every step's done rule holds ▶ playing, steps 2–5 ask
 *     for ▶ first (a keep), and a stopped sound swaps the NOTICE for its
 *     restore line; on the web ▶ is blocked and every step offers NEXT;
 *   • the SPEED group key (`env`) holds ATTACK + RELEASE (chip:attack,
 *     chip:release) and has no readout of its own;
 *   • THRESH moves in whole dB, so the −30 / −20 / −40 targets are exact;
 *   • the numbers the NOTICEs quote need RATIO 4:1, RELEASE ≤ 120 ms and
 *     MAKEUP 0 dB on the CLICK (fxAnim's detector, re-run for this walk);
 *   • the lab's current words are pinned (section 9) so a content.ts change
 *     re-checks its wiring;
 *   • pre-review 2026-12-01 (rules 36–42, the EQ pattern): the display's parts
 *     are spots the drawing registers by name (comp.wave · comp.in · comp.out ·
 *     comp.gr, and comp.ladder beside it), never glass fractions; the GR graph
 *     has its own labeled strip and its own tour card, hidden on the display card;
 *   • owner review 2026-12-01 ("as ratio and speed are being adjusted below i
 *     see no change to the display above"): the compressor draws in its own
 *     flow (fxAnim CompFlow), the wave box ZOOMED IN on one click, the GR graph
 *     0–15 dB scrolling with NOW at the right; section 12 pins that every
 *     control's change is visible and is the engine's own number.
 */
// wording updated 2026-12-25, owner "Approve all"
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

const { COMPRESSION_WALK } = await import('../src/screens/lab/walks/compressionWalk.ts');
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

const walk = COMPRESSION_WALK!;
type Walk = NonNullable<typeof COMPRESSION_WALK>;
type Step = Walk['steps'][number];
type Rule = NonNullable<Step['done']>;
type View = Parameters<typeof RQ.viewRestore>[0];
const lower = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
const asList = <X,>(a: X | X[] | undefined): X[] => (a == null ? [] : Array.isArray(a) ? a : [a]);
const step = (id: string) => walk.steps.find((s) => s.id === id)!;
const tour = (id: string) => walk.tour.find((c) => c.id === id)!;

const CONFIGS = code('src/screens/lab/fxLabConfigs.tsx');
const ANIM = code('src/screens/lab/fxAnim.tsx');
const SCREEN = code('src/screens/lab/FxLabScreen.tsx');
/** The spots the compressor drawing registers by name (fxAnim CompFlow), and its GR ladder (FxLabScreen FxStage). */
const COMP_SPOTS = [
  ...[...ANIM.matchAll(/useGuideRegion\('(comp\.[a-z]+)', [a-z]+Ref\)/g)].map((m) => m[1]),
  ...[...SCREEN.matchAll(/useGuideRegion\(pollGr === 'comp' \? '(comp\.[a-z]+)' : null/g)].map((m) => m[1]),
];
const COMP = CONFIGS.slice(CONFIGS.indexOf('const compConfig: FxLabConfig = {'), CONFIGS.indexOf('export const CompressionLabScreen'));

/** The page's controls by walk name (FxLabScreen fxWalkName: short ?? label). */
const PARAMS = [...COMP.matchAll(/label: '([^']+)'(?:, short: '([^']+)')?, paramId: P\.(\w+)/g)].map((m) => ({ name: lower(m[2] ?? m[1]), id: m[3] }));
const GROUPS = [...COMP.matchAll(/id: '([a-z]+)', label: '[A-Z]+', paramIds: \[([^\]]+)\]/g)].map((m) => ({ id: m[1], members: m[2] }));
/** The bezel cells: the config's, plus the LIVE GR cell pollGr adds (FxLabScreen). */
const BEZEL = [...[...COMP.matchAll(/\{ k: '([A-Z]+)', paramId: P\.\w+/g)].map((m) => lower(m[1])), ...(/pollGr: 'comp'/.test(COMP) ? ['gr'] : [])];
const grouped = (p: { id: string }) => GROUPS.some((g) => g.members.includes(`P.${p.id}`));
/** What each control can reach, read from the source and pinned here. */
const REACH: Record<string, { min: number; max: number } | number[]> = {
  thresh: { min: -50, max: -10 },
  // RATIO and MAKEUP are sliders since owner 2026-12-02 ("add the sliders").
  ratio: { min: 1, max: 20 },
  attack: [0.5, 5, 50, 100],
  release: [30, 120, 500],
  makeup: { min: 0, max: 12 },
  // The CLICK's tempo on the SOURCE slider (fxClickTempo clickTempoRange(120): 60–240 BPM).
  tempo: { min: 60, max: 240 },
};
/** The values the page opens with. */
const START = { thresh: -40, ratio: 4, attack: 0.5, release: 30, makeup: 0, source: 'burst', playing: false, tempo: 120 } as Record<string, number | string | boolean>;

describe('0. the page, read from the source', () => {
  it('the Compression controls by name, the SPEED group, the readouts (GR live), the sources, the opening values', () => {
    assert.deepEqual(PARAMS.map((p) => p.name), ['thresh', 'ratio', 'attack', 'release', 'makeup']);
    assert.deepEqual(GROUPS.map((g) => g.id), ['env']);
    assert.equal(GROUPS[0].members.replace(/\s/g, ''), 'P.attackMs,P.releaseMs');
    assert.match(COMP, /id: 'env', label: 'SPEED'/);
    assert.deepEqual(BEZEL, ['thresh', 'ratio', 'gr']);
    assert.match(code('src/screens/lab/FxLabScreen.tsx'), /k: 'GR',\s*v: running \? grStore\.live\.get\(\) : config\.pollGr === 'comp' && grModelDb != null \? `\$\{grModelDb\.toFixed\(1\)\} dB` : '— dB',/, 'GR reads live only while running; stopped, the compressor shows its MODEL (owner 2026-12-03)');
    assert.match(COMP, /fader: \{ min: -50, max: -10, snap: Math\.round,/);
    assert.match(COMP, /choices: \[-50, -40, -30, -20, -10\]\.map/);
    assert.match(COMP, /\{ label: '2:1 GENTLE', value: 2,[^}]*\},\s*\{ label: '4:1 MEDIUM', value: 4,[^}]*\},\s*\{ label: '8:1 STRONG', value: 8,[^}]*\},\s*\{ label: '20:1 ALMOST A WALL', value: 20,/);
    assert.match(COMP, /\{ label: '0\.5 ms FAST', value: 0\.5,[^}]*\},\s*\{ label: '5 ms', value: 5,[^}]*\},\s*\{ label: '50 ms PUNCH', value: 50,[^}]*\},\s*\{ label: '100 ms', value: 100,/);
    assert.match(COMP, /\{ label: '30 ms', value: 30 \},\s*\{ label: '120 ms', value: 120 \},\s*\{ label: '500 ms', value: 500 \}/);
    assert.match(COMP, /\{ label: '0 dB', value: 0 \},\s*\{ label: '\+6 dB', value: 6 \}/);
    // Owner 2026-12-02 ("Yes, use BURST"): the BURST opens the lab.
    assert.match(COMP, /sources: \[SRC_BURST_1K, srcClick\(120\), srcSine\(440\), SRC_PINK\]/);
    for (const [k, v] of [['initial: -40,', 'thresh'], ['initial: 4,', 'ratio'], ['initial: 0.5,', 'attack'], ['initial: 30,', 'release'], ['initial: 0,', 'makeup']]) assert.ok(COMP.includes(k), `${v} default`);
  });
  it('the walk is registered for the Compression lab', () => {
    assert.equal(fxWalkFor('compression'), walk);
    assert.equal(walk.id, 'compression.explore');
    assert.equal(walk.title, 'COMPRESSION LAB');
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
  for (const g of COMP_SPOTS) s.add(g);
  for (const m of code('src/screens/lab/FxLabScreen.tsx').matchAll(/<WalkAnchor id="(well:[A-Za-z]+)"/g)) s.add(m[1]);
  return s;
}
/** …plus what a tap target may name: each options key's chips, the source chips, GUIDE ME, the ⓘ. */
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
  it('the Try steps are content.ts’s Compression steps, word for word, each with a unique id', () => {
    const src = LAB_LESSONS.compression.steps ?? [];
    // 2026-12-03 evening (owner: "Yes, add it"): a hands-on RELEASE step, right after the ATTACK step.
    assert.equal(walk.steps.length, 6);
    walk.steps.forEach((s: Step, i: number) => {
      assert.equal(s.do, src[i].walkDo ?? src[i].do);
      assert.equal(s.notice, src[i].notice);
      assert.equal(s.why, src[i].why);
    });
    const ids = walk.steps.map((s: Step) => s.id);
    assert.deepEqual(ids, ['compression.play', 'compression.attack', 'compression.release', 'compression.threshold', 'compression.ratio', 'compression.makeup']);
    assert.equal(new Set(ids).size, ids.length);
  });
  it('every anchor names a real key, readout or spot on this page', () => {
    for (const s of walk.steps) for (const a of [...asList(s.anchor), ...asList(s.noticeAnchor)]) assert.ok(valid.has(a), `${s.id}: ${a}`);
    for (const c of walk.tour) for (const a of [...asList(c.anchor), ...(c.introduces ?? []), ...(c.hide ?? [])]) assert.ok(valid.has(a), `${c.id}: ${a}`);
    for (const a of walk.introduces) assert.ok(valid.has(a), a);
  });
  it('every DO step has a done rule; every value equals a real chip value exactly, or sits in the fader’s range', () => {
    const rules = (s: Step) => [...E.ruleLeaves(s.done as Rule), ...(s.keep ?? []).flatMap((k) => E.ruleLeaves(k.rule)), ...(s.requires ?? []).flatMap((r) => E.ruleLeaves(r.rule))];
    for (const s of walk.steps) {
      assert.ok(s.done, `${s.id}: a DO with no done rule`);
      for (const r of rules(s)) {
        if ('state' in r) {
          assert.ok(['playing', 'source'].includes(r.state), `${s.id}: ${r.state}`);
          if (r.state === 'source') assert.ok(['burst', 'click', 'sine', 'pink'].includes(String(r.eq)), `${s.id}: source ${r.eq}`);
          continue;
        }
        assert.ok('param' in r, `${s.id}: unknown rule`);
        const reach = REACH[r.param];
        assert.ok(reach, `${s.id}: ${r.param} is not a control on this page`);
        if (Array.isArray(reach)) {
          if ('eq' in r) assert.ok(reach.includes(r.eq as number), `${s.id}: ${r.param} ${r.eq} is not a chip value`);
          else assert.ok('max' in r || 'min' in r, `${s.id}: ${r.param} is a choice key: eq, or a bound`);
        } else {
          for (const v of ['near', 'min', 'max', 'show', 'eq'].map((k) => (r as Record<string, unknown>)[k]).filter((v): v is number => typeof v === 'number')) {
            assert.ok(v >= reach.min && v <= reach.max, `${s.id}: ${r.param} ${v} outside ${reach.min}–${reach.max}`);
          }
        }
      }
    }
  });
  it('THRESH moves in whole dB: each target accepts exactly the one value the words name', () => {
    const grid = [...Array(41).keys()].map((i) => -50 + i);
    const accepts = (r: Rule) => grid.filter((v) => E.leafHolds(r, { thresh: v }));
    const threshLeaves = (id: string) => E.ruleLeaves(step(id).done as Rule).filter((r: Rule) => 'param' in r && r.param === 'thresh');
    assert.deepEqual(threshLeaves('compression.play').map(accepts), [[-40]]);
    assert.deepEqual(threshLeaves('compression.attack').map(accepts), [[-40]]);
    assert.deepEqual(threshLeaves('compression.threshold').map(accepts), [[-30], [-20]]);
    assert.deepEqual(threshLeaves('compression.ratio').map(accepts), [[-30]]);
  });
  it('no step waits on NEXT on a phone: every NOTICE is on the display or a readout', () => {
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
  it('the walk’s own lines never point at a LAB NOTES part (it sits under the card): only the display, a readout, a key or the slider', () => {
    for (const t of allTexts().filter((x) => !/\.(do|notice|why)$/.test(x.id))) assert.doesNotMatch(t.text, /LAB NOTES|DESIGNED RESPONSE|GAIN REDUCTION meter|caption/i, t.id);
    for (const s of walk.steps) for (const a of [...asList(s.anchor), ...asList(s.noticeAnchor)]) assert.doesNotMatch(a, /^well:/, s.id);
  });
  it('RATCHET (rule 41): the walk lights the drawing’s own named spots, never glass fractions', () => {
    assert.equal(walk.glass, undefined, 'no glass boxes: they drift on other screen sizes');
    assert.deepEqual(COMP_SPOTS, ['comp.wave', 'comp.in', 'comp.out', 'comp.gr', 'comp.ladder']);
    const all = [...walk.tour.flatMap((c) => [...asList(c.anchor), ...(c.hide ?? [])]), ...walk.steps.flatMap((s) => [...asList(s.anchor), ...asList(s.noticeAnchor)])];
    for (const a of all) assert.doesNotMatch(a, /^glass:/, a);
    for (const a of all.filter((x) => /^comp\./.test(x))) assert.ok(COMP_SPOTS.includes(a), `${a} is not registered`);
    // Each spot wraps the part it names (the compressor only: the gate and limiter register nothing).
    const dyn = ANIM.slice(ANIM.indexOf('function DynamicsFlow('), ANIM.indexOf('const DIST_TAB_N'));
    assert.match(dyn, /<View ref=\{waveRef\} collapsable=\{false\}>\s*<FlowScene/, 'comp.wave: the wave box');
    assert.match(dyn, /<View ref=\{grRef\} collapsable=\{false\} style=\{\{ width: w \* ts, height: grH \* ts/, 'comp.gr: the whole GR strip');
    assert.match(SCREEN, /<View ref=\{ladderRef\} collapsable=\{false\}[^>]*>\s*<GrLadder/, 'comp.ladder: the ladder');
  });
});

describe('3. tour: one card per thing on screen, in screen order', () => {
  const controlOf = (a: string) => (a === 'play' ? 'play' : a.replace(/^(key|lane|chip):/, ''));
  const LABEL: Record<string, RegExp> = { thresh: /THRESH/, ratio: /RATIO/, env: /SPEED/, makeup: /MAKEUP/, src: /SOURCE/, gr: /\bGR\b/, play: /play button/, display: /display/i };
  const word = (a: string) => LABEL[a === 'display' ? 'display' : controlOf(a.replace(/^bezel:/, ''))] ?? /$^/;
  it('every dock key, every readout and the display is introduced, each by a card that names it', () => {
    const need = ['display', 'play', 'lane:thresh', 'key:thresh', 'key:ratio', 'key:env', 'key:makeup', 'key:src', ...BEZEL.map((b) => `bezel:${b}`)];
    for (const n of need) assert.ok(walk.introduces.includes(n as never), `${n} is not introduced`);
    for (const a of walk.introduces) {
      const ok = walk.tour.some((c) => (c.introduces ?? []).includes(a) && word(a).test(c.line));
      assert.ok(ok, `${a}: no card names it`);
    }
  });
  it('one card per dock control, in dock order, then ▶; never one card for the whole dock', () => {
    const cards = walk.tour.filter((c) => (c.introduces ?? []).some((a) => /^(key:|lane:|play$)/.test(a)));
    assert.deepEqual(cards.map((c) => controlOf((c.introduces ?? [])[0])), ['thresh', 'ratio', 'env', 'makeup', 'src', 'play']);
    // 2026-12-03: 'peak' (the dotted ORIGINAL PEAK line) has its own card, before the GR graph it leads to.
    // 2026-12-03 evening: one fact per card. The note's three parts ('event'), the HARD KNEE ('knee', after RATIO,
    // which it needs) each have a card, so that no owner-worded card
    // had to be rewritten into fragments to make room for them.
    assert.deepEqual(walk.tour.map((c) => c.id), ['display', 'event', 'peak', 'gr', 'readouts', 'thresh', 'ratio', 'knee', 'env', 'makeup', 'src', 'play']);
    // 2026-12-04: no FULL GR card (owner: "this is not usual on compressors and should not get an explanation like
    // it matters ... it is only explaining the screen"); the line itself is gone from the drawing (section 19).
    assert.ok(!walk.tour.some((c) => /FULL GR/.test(c.line) || c.id === 'fullgr'));
    for (const c of walk.tour) assert.ok(!asList(c.anchor).includes('dock'), c.id);
  });
  it('RATCHET: THRESH’s key and slider are ONE card that pulses the slider; no two cards in a row ask for the same action', () => {
    const thresh = walk.tour.filter((c) => (c.introduces ?? []).some((a) => controlOf(a) === 'thresh'));
    assert.equal(thresh.length, 1);
    assert.deepEqual([...(thresh[0].introduces ?? [])].sort(), ['key:thresh', 'lane:thresh']);
    assert.deepEqual(thresh[0].tapTargets, ['lane:thresh']);
    assert.doesNotMatch(thresh[0].line, /Tap THRESH/, 'THRESH is already on the slider');
    const action = (c: (typeof walk.tour)[number]) => [...new Set((c.tapTargets ?? []).map(controlOf))].sort().join('|');
    for (let i = 1; i < walk.tour.length; i++) {
      const a = action(walk.tour[i - 1]);
      if (a) assert.notEqual(action(walk.tour[i]), a, `${walk.tour[i - 1].id} → ${walk.tour[i].id}`);
    }
  });
  it('the connection: each control card lights its readout (where it has one) and the part of the display it changes', () => {
    const lit = (id: string) => asList(tour(id).anchor);
    for (const [id, cell] of [['thresh', 'bezel:thresh'], ['ratio', 'bezel:ratio'], ['play', 'bezel:gr']]) assert.ok(lit(id).includes(cell as never), `${id} → ${cell}`);
    for (const id of ['thresh', 'ratio', 'env']) assert.ok(lit(id).includes('comp.gr' as never), `${id} → the GR graph`);
    // 2026-12-03: the whole wave box (was the IN half): THRESH's line runs across IN and OUT, and its result shows on OUT.
    assert.ok(lit('thresh').includes('comp.wave' as never), 'THRESH → its dashed line across IN and OUT, and the sound on OUT');
    assert.ok(lit('makeup').includes('comp.out' as never), 'MAKEUP → OUT');
    assert.ok(lit('src').includes('comp.in' as never), 'SOURCE → IN');
    assert.ok(lit('play').includes('comp.ladder' as never), 'PLAY → the live GR ladder');
    for (const s of walk.steps) assert.ok(asList(s.anchor).some((a) => /^comp\./.test(a) || a === 'display'), `${s.id}: no part of the display`);
    // Steps 1–2 read GR PEAK and the GR graph; steps 3–5 the live GR readout (and the graph's MODEL number).
    for (const id of ['compression.play', 'compression.attack']) assert.ok(asList(step(id).noticeAnchor).includes('comp.gr' as never), `${id}: its NOTICE reads GR PEAK: the GR graph is lit`);
    for (const id of ['compression.threshold', 'compression.ratio', 'compression.makeup']) assert.ok(asList(step(id).noticeAnchor).includes('comp.gr' as never), `${id}: the GR graph shows the same number as a MODEL`);
    for (const id of ['compression.threshold', 'compression.ratio', 'compression.makeup']) assert.ok(asList(step(id).noticeAnchor).includes('bezel:gr' as never), `${id}: its NOTICE reads GR: its readout is lit`);
  });
  it('the SPEED group: ATTACK and RELEASE changes light the SPEED key and the GR strip; ▶ and SOURCE their own', () => {
    assert.equal(TO.paramControl(walk, 'attack'), 'env');
    assert.equal(TO.paramControl(walk, 'release'), 'env');
    assert.equal(TO.paramControl(walk, 'source'), 'src');
    assert.equal(TO.paramControl(walk, 'tempo'), 'src');
    assert.equal(TO.paramControl(walk, 'playing'), 'play');
    assert.deepEqual(TO.touchSpots(walk, TO.paramControl(walk, 'attack')).sort(), ['comp.gr', 'comp.out', 'key:env']);
    for (const c of ['lane:thresh', 'key:thresh', 'key:ratio', 'key:env', 'key:makeup', 'key:src', 'play']) {
      assert.ok(TO.watchSpots(walk, c).some((a: string) => /^(comp\.|bezel:)/.test(a)), `${c}: no watch spot`);
    }
  });
});

describe('3b. one thing at a time (rule 40), as EQ', () => {
  it('the display card lights only the wave box and hides the GR graph; the GR graph gets its own card next; no other card hides anything', () => {
    assert.equal(tour('display').anchor, 'comp.wave');
    assert.deepEqual(tour('display').hide, ['comp.gr']);
    // Owner 2026-12-03 ("Things need to make as much sense the first time they are seen or introduced"): the dotted
    // ORIGINAL PEAK line, on screen from the first card, has its own card; the gap it shows on OUT leads to the GR graph.
    // The note's three parts, lit on IN, where the note is still as it was made. Nouns, never "drops" or "fades":
    // those read as the compressor acting on it (owner 2026-12-03 evening: "THIS READ WRING NOW").
    assert.equal(walk.tour[1].id, 'event');
    assert.equal(tour('event').anchor, 'comp.in');
    assert.deepEqual(tour('event').hide, ['comp.gr']);
    assert.equal(tour('event').line, 'Each sound event is one note. On IN, before the compressor, it has three parts: a short loud start first, then a quieter held part, shown smaller, then a fade at the end.');
    assert.doesNotMatch(tour('event').line, /drops|fades|starts loud/);
    // The gap is the loud start's (on the held part the gap to the line is 17 dB while GR is 9), and the card
    // compares IN with OUT, so the whole wave box is lit.
    assert.equal(walk.tour[2].id, 'peak');
    assert.equal(tour('peak').anchor, 'comp.wave');
    assert.deepEqual(tour('peak').hide, ['comp.gr']);
    assert.equal(tour('peak').line, 'The dotted ORIGINAL PEAK line shows how high the loud start reached on IN. On OUT the loud start is lower in volume, shown smaller. The gap between the two is how much quieter the loud start is heard.');
    assert.equal(walk.tour[3].id, 'gr');
    assert.deepEqual(tour('gr').anchor, ['comp.gr', 'comp.ladder']);
    // Owner 2026-12-02: the card names the gray bands the graph now dips under.
    // Owner 2026-12-03 ("it should be triggering on only once the threshold is surpassed"): the reference point (0 dB,
    // nothing turned down) and the trigger (over THRESH) come before the change (rule 55).
    // OWNER'S WORDING, LOCKED (test/ownerWording_compression_20261203): the reference point first, then "the more the
    // sound is turned down". The HARD KNEE has its own card after RATIO (owner: "Yes, add it").
    assert.equal(tour('gr').line, 'The GR (GAIN REDUCTION) graph and the GR meter start at 0 dB (decibels): nothing turned down. The deeper they dip, the more the sound is turned down. GR PEAK is the deepest dip.');
    // Owner 2026-12-05: "Har knee guide step should hide ratio - it is confusing that it is still available". The
    // RATIO card leaves its slider in the lane, so the HARD KNEE card covers the RATIO slider and key; nothing else.
    assert.deepEqual(tour('knee').hide, ['lane:ratio', 'key:ratio']);
    // …and a covered part takes no touches: a hidden RATIO slider cannot be dragged
    assert.match(read('src/features/lab/walkthrough/WalkthroughHost.tsx'), /<View key=\{`hide\$\{i\}`\} pointerEvents="auto" onStartShouldSetResponder=\{\(\) => true\} style=\{\[styles\.hidePane/);
    for (const c of walk.tour.slice(3)) if (c.id !== 'knee') assert.equal(c.hide, undefined, `${c.id}: hides nothing`);
    // The knee is about LEVEL, not time: true at every ATTACK setting. Never a "sharp start" (that reads as ATTACK).
    assert.equal(tour('knee').line, 'HARD KNEE means there is no in-between. Just under THRESH, the compressor aims to turn nothing down. Just over THRESH, it aims for the full RATIO.');
    assert.doesNotMatch(tour('knee').line, /sharp|at once|fast|slow/i);
    // …and it is the compressor's AIM, never a promise about every moment: ATTACK and RELEASE decide the moments.
    assert.match(tour('knee').line, /the compressor aims to turn nothing down\. Just over THRESH, it aims for the full RATIO\./);
    assert.doesNotMatch(tour('knee').line, /already gets|not turned down at all/);
    assert.ok(walk.tour.findIndex((c) => c.id === 'knee') > walk.tour.findIndex((c) => c.id === 'ratio'), 'the knee card needs RATIO');
    // No FULL GR card (owner 2026-12-04): the knee card leads straight into SPEED.
    assert.equal(walk.tour[walk.tour.findIndex((c) => c.id === 'knee') + 1].id, 'env');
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
    thresh: /THRESH/, ratio: /RATIO/, env: /SPEED|ATTACK|RELEASE/, attack: /ATTACK/, release: /RELEASE/, makeup: /MAKEUP/,
    src: /SOURCE|SOUND EVENT 1 kHz|CLICK 120|SINE 440 Hz|PINK NOISE/, play: /play button/, guideMe: /GUIDE ME/, info: /ⓘ/,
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
    for (const c of walk.tour.filter((x) => !['display', 'event', 'peak', 'gr', 'readouts', 'knee'].includes(x.id))) assert.deepEqual(c.tapTargets, (c.introduces ?? []).slice(0, 1), c.id);
    // The SOURCE comes from the step's requires (NEEDS.burst), asked for first; the host adds its taps (2026-12-05).
    assert.deepEqual(step('compression.play').tapTargets, ['lane:thresh', 'key:env', 'chip:attack', 'play']);
    assert.deepEqual(step('compression.attack').tapTargets, ['lane:thresh', 'key:env', 'chip:attack']);
    assert.deepEqual(step('compression.release').tapTargets, ['lane:thresh', 'key:env', 'chip:attack', 'chip:release']);
    // Steps 4 to 6 no longer ask for the play button (owner 2026-12-04, below).
    assert.deepEqual(step('compression.threshold').tapTargets, ['key:env', 'chip:attack', 'key:src', 'chip:src', 'lane:ratio', 'lane:thresh']);
    assert.deepEqual(step('compression.ratio').tapTargets, ['lane:thresh', 'lane:ratio']);
    assert.deepEqual(step('compression.makeup').tapTargets, ['lane:makeup']);
  });
  const now = (id: string, st: Record<string, unknown>, tray: string | null = null, blocked?: Record<string, string>) => {
    // As the host: the card's own asks (the step's requires, unmet) come first, with their rules kept.
    const s = step(id);
    const state = { ...START, ...st };
    const ask = RQ.stepDoNow(s, state as never);
    const list = [...new Set([...ask.tap, ...s.tapTargets!])];
    return TT.pulseTargets(list, { walk, rule: s.done, keep: [...(s.keep ?? []).map((k) => k.rule), ...ask.rules], state, used: new Set<string>(), tray, blocked }, () => true);
  };
  it('the pulse walks the DO one target at a time: SOURCE → its BURST chip → ▶; SPEED → its ATTACK row; the slider a step needs next', () => {
    // Step 1 from the start: BURST is already picked, so ▶ alone pulses.
    assert.deepEqual(now('compression.play', {}), ['play']);
    assert.deepEqual(now('compression.play', { source: 'sine' }), ['key:src']);
    assert.deepEqual(now('compression.play', { source: 'sine' }, 'src'), ['chip:src']);
    assert.deepEqual(now('compression.play', { attack: 50 }), ['key:env'], 'a changed ATTACK pulses SPEED first');
    assert.deepEqual(now('compression.play', { attack: 50 }, 'env'), ['chip:attack']);
    // Step 2 needs no sound: SPEED → its ATTACK row, stopped or not.
    assert.deepEqual(now('compression.attack', {}), ['key:env']);
    assert.deepEqual(now('compression.attack', {}, 'env'), ['chip:attack']);
    assert.deepEqual(now('compression.attack', { thresh: -35 }), ['lane:thresh'], 'THRESH back to −40 first');
    // The RATIO step after the THRESH step (THRESH at −20): THRESH back, then RATIO; stopped or playing alike.
    assert.deepEqual(now('compression.ratio', { source: 'sine', thresh: -20 }), ['lane:thresh']);
    assert.deepEqual(now('compression.ratio', { source: 'sine', thresh: -20, playing: true }), ['lane:thresh']);
    assert.deepEqual(now('compression.ratio', { source: 'sine', thresh: -30 }), ['lane:ratio']);
    // On the web ▶ is blocked: it never pulses.
    assert.deepEqual(now('compression.makeup', {}, null, { playing: 'web' }), ['lane:makeup']);
  });
});

describe('5. the text is always true for what is on screen', () => {
  it('every step and card declares what its words need (an empty list = checked, needs nothing)', () => {
    for (const s of walk.steps) assert.ok(Array.isArray(s.requires), s.id);
    for (const c of walk.tour) assert.ok(Array.isArray(c.requires), c.id);
  });
  /** A NOTICE that quotes the LIVE GR readout (not GR PEAK, not the drawn GR graph, not "With sound on, GR …"). */
  const quotesLiveGr = (n: string) => /\bGR\b(?! PEAK| graph)/.test(n.replace(/With sound on, GR[^.]*\./g, '').replace(/\bFULL GR\b|GR reaches/g, ''));
  it('RATCHET (owner 2026-12-04): the steps whose NOTICE quotes the GR readout complete with the sound STOPPED; only step 1, whose DO says to press play, needs ▶', () => {
    // "I did all steps in STEP 4 and there was no confirmation or a green text (success...) type message - same for
    // step 5, 6". They counted only while the sound played, because GR was measured only then. Since 2026-12-03 the
    // GR readout shows the MODEL value while stopped, the very numbers their NOTICEs quote, so they complete on
    // their settings alone: with the sound off, and on the web.
    const quote = walk.steps.filter((s) => quotesLiveGr(s.notice)).map((s) => s.id);
    assert.deepEqual(quote, ['compression.threshold', 'compression.ratio', 'compression.makeup']);
    const hasPlaying = (s: Step) => E.ruleLeaves(F.stepRule(s) as Rule).some((r: Rule) => 'state' in r && r.state === 'playing');
    for (const s of walk.steps) assert.equal(hasPlaying(s), s.id === 'compression.play', `${s.id}: ▶ only where the DO asks for it`);
    for (const s of walk.steps) assert.ok(!(s.requires ?? []).some((r) => E.ruleParams(r.rule).includes('playing')), `${s.id}: no ▶ requirement`);
    for (const s of walk.steps) assert.ok(!(s.keep ?? []).some((k) => /play button/.test(k.hint)), `${s.id}: no "First, tap the play button" line`);
    // …and the numbers those NOTICEs quote are the MODEL the stopped readout shows (compSineGr: 6.4, then 0.0; 4.2 / 6.4 / 7.4 / 8.1).
    assert.match(read('src/screens/lab/fxLabConfigs.tsx'), /On SOUND EVENT 1 kHz and SINE 440 Hz, GR shows the MODEL value\./);
  });
  it('RATCHET: the ▶ hint and the GR restore never both lead (the requirement is the done rule’s own, so it is not a precondition)', () => {
    for (const s of walk.steps) {
      const pre = RQ.preconditionsUnmet(s, { ...START, playing: false });
      assert.ok(!pre.some((r) => E.ruleParams(r.rule).includes('playing')), s.id);
    }
  });
  it('▶ in the done rule only where the DO or a live-GR NOTICE needs it (the host offers NEXT there when ▶ is blocked); step 2 completes without sound', () => {
    assert.deepEqual(walk.steps.filter((s) => E.ruleParams(s.done as Rule).includes('playing')).map((s) => s.id), ['compression.play']);
    // After NEXT on step 1 the NOTICE (GR PEAK, drawn) shows on the web: nothing about ▶ is judged.
    const v1 = { kind: 'do', at: 0, step: walk.steps[1], n: 2, notice: { step: walk.steps[0], n: 1, done: false } } as View;
    assert.equal(RQ.viewRestore(v1, START), null);
    // Stopped after the THRESH step: its NOTICE reads the MODEL on the GR readout, so it shows as it is (no "tap play" line).
    const v3 = { kind: 'do', at: 0, step: step('compression.ratio'), n: 5, notice: { step: step('compression.threshold'), n: 4, done: false } } as View;
    assert.equal(RQ.viewRestore(v3, { ...START, source: 'sine', thresh: -20 }), null);
  });
  it('step 1’s NOTICE numbers (GR PEAK 12.7 dB, back at 0 dB, drawn smaller on OUT) need THRESH −40 (back to it, owner 2026-12-05: "it sounds no different in volume" at −30), the BURST, RATIO 4:1, RELEASE 30 ms and MAKEUP 0 dB', () => {
    const need = (step('compression.play').requires ?? []).map((r) => JSON.stringify(r.rule)).sort();
    assert.deepEqual(need, [
      { param: 'makeup', near: 0, tol: 0.25 },
      { param: 'ratio', near: 4, tol: 0.25 },
      { param: 'release', eq: 30 },
      { param: 'thresh', eq: -40 },
      { state: 'source', eq: 'burst' },
    ].map((x) => JSON.stringify(x)).sort());
    // The start values: none of them leads.
    assert.deepEqual(RQ.stepDoNow(step('compression.play'), START).lead, []);
    // Changed in the tour: the preconditions lead (the source first: since 2026-12-05 the DO only plays), then the keeps.
    assert.deepEqual(RQ.stepDoNow(step('compression.play'), { ...START, release: 500, source: 'sine', attack: 50 }).lead, [
      'First, to see each sound event and how far it is turned down, tap SOURCE and pick SOUND EVENT 1 kHz (kilohertz).',
      'Then tap SPEED and, under RELEASE, pick 30 ms (milliseconds), the setting this step uses.',
      'Then tap SPEED and, under ATTACK, pick 0.5 ms FAST.',
    ]);
  });
  it('step 2’s NOTICE needs the BURST, RATIO 4:1 and MAKEUP 0 dB; THRESH −40 is a keep; no RELEASE requirement (the RELEASE step, next, changes it)', () => {
    const s2 = step('compression.attack');
    assert.deepEqual((s2.requires ?? []).map((r) => JSON.stringify(r.rule)).sort(), [
      { param: 'makeup', near: 0, tol: 0.25 },
      { param: 'ratio', near: 4, tol: 0.25 },
      { state: 'source', eq: 'burst' },
    ].map((x) => JSON.stringify(x)).sort());
    assert.deepEqual(s2.keep!.map((k) => k.rule), [{ param: 'thresh', eq: -40 }]);
    for (const k of s2.keep!) assert.ok(JSON.stringify(s2.done).includes(JSON.stringify(k.rule)), 'what a keep asks for, the step needs');
    assert.deepEqual(RQ.stepDoNow(s2, { ...START, source: 'sine' }).lead, ['First, to see each sound event and how far it is turned down, tap SOURCE and pick SOUND EVENT 1 kHz (kilohertz).']);
  });
  it('steps 3 and 4 quote the steady tone: SINE is part of step 3’s task and step 4’s precondition; step 4’s DO asks for THRESH −30 itself', () => {
    assert.ok(JSON.stringify(step('compression.threshold').done).includes('{"state":"source","eq":"sine"}'));
    const s4 = step('compression.ratio');
    assert.deepEqual(RQ.stepDoNow(s4, { ...START, source: 'click', thresh: -30, playing: true }).lead, ['First, tap SOURCE and pick SINE 440 Hz (hertz), the steady tone.']);
    assert.deepEqual(RQ.stepDoNow(s4, { ...START, source: 'sine', thresh: -20, playing: true }).lead, [], 'the DO says "Drag THRESH back down to −30 dB"');
    assert.match(s4.do, /^Drag THRESH back down to −30 dB\./);
  });
  it('RATCHET: a step’s `requires` never names a value the NEXT step’s card asks to change, except where the engine’s hand-off stops judging it', () => {
    for (let i = 0; i + 1 < walk.steps.length; i++) {
      for (const r of walk.steps[i].requires ?? []) {
        if (!RQ.nextTaskBreaks(r, walk.steps[i + 1])) continue;
        // The one exception: the RELEASE step's BURST (a requirement, not a keep, so Show me can do the step);
        // the step after it picks SINE.
        assert.deepEqual([walk.steps[i].id, r.rule], ['compression.release', { state: 'source', eq: 'burst' }], `${walk.steps[i].id}: ${JSON.stringify(r.rule)} vs ${walk.steps[i + 1].id}`);
        const v = { kind: 'do', at: 0, step: walk.steps[i + 1], n: i + 2, notice: { step: walk.steps[i], n: i + 1, done: true } } as View;
        assert.ok(!RQ.noticeRequires(v).includes(r), 'the rolled-in NOTICE is not judged on it');
      }
    }
  });
  it('the Tour: the display, GR graph, THRESH, RATIO and SPEED cards describe the BURST (SINE draws one steady GR, PINK NOISE a wandering one)', () => {
    for (const id of ['display', 'gr', 'thresh', 'ratio', 'env']) {
      const c = tour(id);
      assert.deepEqual((c.requires ?? []).map((r) => r.rule).filter((r) => !('param' in r && r.param === 'makeup')), [{ state: 'source', eq: 'burst' }], id); // + MAKEUP 0 on display/ratio (2026-12-08, test/compressionHintsMakeup_20261208)
      const r = RQ.viewRestore({ kind: 'tour', at: 1, card: c, first: false }, { ...START, source: 'sine' });
      assert.deepEqual(r?.lines, ['These words are about the SOUND EVENT. Tap SOURCE and pick SOUND EVENT 1 kHz (kilohertz) to see each sound event turned down.']);
      assert.equal(RQ.viewRestore({ kind: 'tour', at: 1, card: c, first: false }, START), null);
    }
    for (const id of ['readouts', 'makeup', 'src', 'play']) assert.deepEqual(tour(id).requires, [], id);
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
    let s: Record<string, number | string | boolean> = { ...START };
    const r = F.createWalkRunner(walk, s, first);
    const go = (o: Record<string, number | string | boolean>) => {
      s = { ...s, ...o };
      r.setState(s);
    };
    const n = () => (r.view() as V).n;
    assert.equal(n(), 1);
    go({ playing: true });
    assert.equal(n(), 2, 'SOUND EVENT 1 kHz, THRESH −40 and ATTACK 0.5 ms FAST are the start: ▶ alone does step 1');
    go({ attack: 0.5 });
    assert.equal(n(), 2, 'FAST before PUNCH is not the order');
    go({ attack: 50 });
    go({ attack: 0.5 });
    assert.equal(n(), 3);
    // 3 · RELEASE: 500 ms, then back to 30 ms (the order its DO asks; 30 is where the lab opens)
    go({ release: 120 });
    assert.equal(n(), 3, '120 ms is not the task');
    go({ release: 500 });
    assert.equal(n(), 3, '500 ms alone is half the task');
    go({ release: 30 });
    assert.equal(n(), 4);
    go({ attack: 5 });
    go({ source: 'sine' });
    go({ thresh: -30 });
    assert.equal(n(), 4);
    go({ thresh: -25 });
    go({ thresh: -20 });
    assert.equal(n(), 5);
    go({ thresh: -30 });
    go({ ratio: 2 });
    go({ ratio: 4 });
    go({ ratio: 8 });
    assert.equal(n(), 5);
    go({ ratio: 20 });
    assert.equal(n(), 6);
    go({ makeup: 6 });
    assert.equal((r.view() as V).kind, 'free');
  });
  it('steps 2 and 3 complete with the sound stopped (the note is drawn); so does the MAKEUP step (owner 2026-12-04)', () => {
    const at2 = items.findIndex((it: { kind: string; step?: { id: string } }) => it.kind === 'step' && it.step?.id === 'compression.attack');
    let s: Record<string, number | string | boolean> = { ...START, playing: false };
    const r = F.createWalkRunner(walk, s, at2);
    s = { ...s, attack: 50 };
    r.setState(s);
    s = { ...s, attack: 0.5 };
    r.setState(s);
    assert.equal((r.view() as V).n, 3, 'stopped: step 2 is done');
    s = { ...s, release: 500 };
    r.setState(s);
    s = { ...s, release: 30 };
    r.setState(s);
    assert.equal((r.view() as V).n, 4, 'stopped: step 3 (RELEASE) is done');
    const at5 = items.findIndex((it: { kind: string; step?: { id: string } }) => it.kind === 'step' && it.step?.id === 'compression.makeup');
    let t: Record<string, number | string | boolean> = { ...START, source: 'sine', thresh: -30, ratio: 20, playing: false };
    const r5 = F.createWalkRunner(walk, t, at5);
    t = { ...t, makeup: 6 };
    r5.setState(t);
    assert.equal((r5.view() as V).kind, 'free', 'stopped: MAKEUP at +6 dB completes the step and the guide');
  });
  it('step 4 (THRESH): the slider is judged when the finger lifts, then the 1 s beat', () => {
    const at3 = items.findIndex((it: { kind: string; step?: { id: string } }) => it.kind === 'step' && it.step?.id === 'compression.threshold');
    // Step 3's DO sets ATTACK 5 ms for the SINE (the lab opens at 0.5 ms FAST since 2026-12-03).
    let s: Record<string, number | string | boolean> = { ...START, playing: true, source: 'sine', attack: 5 };
    const r = F.createWalkRunner(walk, s, at3, { deferDone: true });
    const g = SG.createDoneGate(() => r);
    const feed = (o: Record<string, number>, dragging: boolean, t: number) => {
      s = { ...s, ...o };
      return g.change(s, dragging, t);
    };
    assert.equal(feed({ thresh: -30 }, true, 0), 'held');
    assert.equal(feed({}, false, 10), 'none', '−30 alone is not the task');
    assert.equal(feed({ thresh: -20 }, true, 20), 'held', 'never mid-drag');
    assert.equal(feed({}, false, 30), 'done');
    assert.equal(g.tick(1029), false);
    assert.equal(g.tick(1030), true);
    assert.equal((r.view() as V).n, 5);
  });
  it('Show me: every step but the first (only the student presses ▶)', () => {
    const setters = Object.fromEntries([...PARAMS.map((p) => p.name), 'source'].map((n) => [n, { set: () => {} }]));
    assert.deepEqual(walk.steps.filter((s) => s.done && E.ruleShowable(s.done, setters)).map((s) => s.id), ['compression.attack', 'compression.release', 'compression.threshold', 'compression.ratio', 'compression.makeup']);
    assert.deepEqual(E.showMePlan(step('compression.release').done as Rule, { ...START, attack: 50 }), [
      { param: 'attack', value: 0.5 },
      { param: 'release', value: 500 },
      { param: 'release', value: 30 },
    ]);
    assert.deepEqual(E.showMePlan(step('compression.attack').done as Rule, { ...START, thresh: -35 }), [
      { param: 'thresh', value: -40 },
      { param: 'attack', value: 50 },
      { param: 'attack', value: 0.5 },
    ]);
    assert.deepEqual(E.showMePlan(step('compression.ratio').done as Rule, { ...START, source: 'sine', thresh: -20 }), [
      { param: 'thresh', value: -30 },
      { param: 'ratio', value: 2 },
      { param: 'ratio', value: 4 },
      { param: 'ratio', value: 8 },
      { param: 'ratio', value: 20 },
    ]);
  });
});

describe('7. words: every instruction names what to tap, what opens, what to pick, exactly as drawn', () => {
  /** Every option label the Compression page draws. */
  const LABELS = new Set<string>([...COMP.matchAll(/\{ label: '([^']+)', value:/g)].map((m) => m[1]));
  for (const l of ['SOUND EVENT 1 kHz', 'CLICK 120', 'SINE 440 Hz', 'PINK NOISE']) LABELS.add(l);
  /** Option-like words in an instruction (THRESH values are the slider's, checked by range). */
  const quoted = (t: string): string[] =>
    [...t.matchAll(/20:1 ALMOST A WALL|\d+:1(?: GENTLE| MEDIUM| STRONG)?|0\.5 ms FAST|50 ms PUNCH|\b\d+ ms\b|\+6 dB|\b0 dB|SOUND EVENT 1 kHz|CLICK 120|SINE 440 Hz|PINK NOISE/g)].map((m) => m[0]);
  const texts = () => [
    ...walk.tour.map((c) => ({ id: `tour.${c.id}`, text: c.line, tray: ['env', 'src'].includes(c.id) })),
    ...walk.tour.flatMap((c) => (c.requires ?? []).map((r) => ({ id: `tour.${c.id}.restore`, text: r.restore, tray: false }))),
    ...walk.steps.map((s) => ({ id: s.id, text: [...(s.keep ?? []).map((k) => k.hint), s.do].join(' '), tray: false })),
    ...walk.steps.flatMap((s) => (s.requires ?? []).map((r) => ({ id: `${s.id}.restore`, text: r.restore, tray: false }))),
  ];
  it('RATCHET: a tour card that opens a row says so, and says what to pick, every chip of the key', () => {
    for (const t of texts().filter((x) => x.tray)) {
      assert.match(t.text, /\b(A row|Two rows) of settings opens?\b/, `${t.id}: does not say what opens`);
      // Age-13 pass (rule 34): "A row of settings opens. Pick …" is two sentences, so Pick may lead one.
      assert.match(t.text, /\b[Pp]ick\b/, `${t.id}: does not say what to pick`);
      assert.ok(quoted(t.text).length > 0, t.id);
    }
    assert.match(tour('ratio').line, /Drag the RATIO slider from 1:1 to 20:1\./);
    assert.match(tour('env').line, /Pick ATTACK 0\.5 ms FAST, 5 ms, 50 ms PUNCH or 100 ms \(milliseconds\)\. Pick RELEASE 30, 120 or 500 ms\. They set how fast the volume drops and returns \(GR graph\)\./);
    assert.match(tour('makeup').line, /At 0 dB \(decibels\) it adds nothing\. Drag the MAKEUP slider to \+12 dB\./);
    assert.match(tour('src').line, /Pick SOUND EVENT 1 kHz \(kilohertz\), CLICK 120, SINE 440 Hz \(hertz\) or PINK NOISE/);
  });
  it('RATCHET: every option label quoted is drawn on the page, character for character', () => {
    // A slider's end (RATIO 1:1) is printed on its lane, not as a chip.
    for (const t of texts()) for (const q of quoted(t.text)) assert.ok(LABELS.has(q) || [...LABELS].some((l) => l.startsWith(`${q} `)) || (q === '1:1' && /RATIO slider/.test(t.text)), `${t.id}: "${q}" is not a label on the page`);
  });
  it('RATCHET (addendum): ATTACK and RELEASE are reached through SPEED, and the walk’s own lines say so', () => {
    for (const t of [...walk.steps.flatMap((s) => (s.keep ?? []).map((k) => k.hint)), ...walk.steps.flatMap((s) => (s.requires ?? []).map((r) => r.restore))]) {
      if (/\b(ATTACK|RELEASE)\b/.test(t) && /\bpick\b/.test(t)) assert.match(t, /\b[Tt]ap SPEED and, under (ATTACK|RELEASE), pick/, t);
    }
  });
  it('action → result: the tap first, then (its own sentence) what changes and where to look', () => {
    for (const c of walk.tour.filter((x) => ['thresh', 'ratio', 'env', 'makeup', 'src'].includes(x.id))) {
      assert.match(c.line, c.id === 'thresh' ? /Drag the slider/ : c.id === 'ratio' || c.id === 'makeup' ? /Drag the (RATIO|MAKEUP) slider/ : /^Tap [A-Z]+\b/, c.id);
      assert.ok(c.line.split(/(?<=\.)\s+/).length >= 2, `${c.id}: the result is its own sentence`);
    }
    // Where to look: the part of the display the control changes, by its on-screen name.
    // The owner's reviewed THRESH card (2026-12-03 morning), whole sentences; FULL GR has its own card.
    assert.equal(tour('thresh').line, 'THRESH is the level where the compressor starts turning loud parts down. Drag the slider from −50 to −10 dB. The lower the dashed line, the more is turned down: the GR graph dips deeper.');
    // OWNER'S WORDING, LOCKED. The first card is the sentence the owner corrected on 2026-12-03 ("so it comes out
    // lower in volume, shown smaller in the display"). That afternoon it was rewritten to describe the note's shape
    // ("It starts loud, drops to a quieter held part, then fades") and his words were dropped; he caught it the same
    // evening ("I fixed this text before - it read correct"). This is an exact match on purpose: the line changes
    // only on a new instruction from the owner, quoted here. A new fact goes on another card.
    assert.equal(tour('display').line, 'On the display, each sound event goes IN, through COMP, and OUT. Over the dashed THRESH (THRESHOLD) line it is turned down: lower in volume, shown smaller on OUT.');
    assert.doesNotMatch(tour('display').line, /starts loud|held part|fades|one note/);
    assert.doesNotMatch(tour('display').line, /slow motion/i);
    // The owner's reviewed readouts card (2026-12-03 morning), whole sentences. MODEL is explained on the PLAY card.
    assert.equal(tour('readouts').line, 'The readouts show THRESH (THRESHOLD), RATIO and GR: the level where the compressor starts, how hard it turns the sound down, and how much it is turning it down now. Long-press one for its lesson.');
    // The PLAY card's MODEL sentence: owner 2026-12-25, "Approve all" (was "stopped, they show the MODEL.").
    assert.match(tour('play').line, /When it stops, they show MODEL: worked out from the settings\./);
    assert.match(tour('env').line, /GR graph/);
    // Rule 56 (owner 2026-12-03, "remove 'under OUT' it is visibly highlighted"): where to look is the highlight, not words.
    assert.ok([tour('makeup').anchor].flat().includes('comp.out' as never));
    assert.doesNotMatch(tour('gr').line, /under OUT|at the right/);
    assert.doesNotMatch(tour('play').line, /at the right/);
    // The RATIO card's last sentence: owner 2026-12-25, "Approve all" (was "At 20:1 the loud parts sound just over THRESH").
    assert.match(tour('ratio').line, /1:1 turns nothing down\. Drag the RATIO slider from 1:1 to 20:1\. At 20:1, loud parts come out just over THRESH, shown near its line\./, 'the GR graph the card before it places under OUT');
    assert.match(tour('src').line, /IN/);
  });
  it('the effect described accurately, true for every option: MAKEUP turns the sound up, not its GR; the strip goes deeper with RATIO only "over THRESH"', () => {
    // Rule 4D: a sound gets louder, its wave on the display gets bigger.
    assert.match(tour('makeup').line, /MAKEUP turns the sound up after the compressor\. At 0 dB \(decibels\) it adds nothing\. Drag the MAKEUP slider to \+12 dB\. The sound event comes out louder, shown bigger, but the GR graph stays the same\./);
    assert.doesNotMatch(tour('makeup').line, /past (its|the) dotted outline/, 'at 0.5 ms FAST the spike stays 4 dB under it even at +6 dB');
    assert.match(tour('ratio').line, /turns down what goes over THRESH/);
    // Rule 34: the dynamics words are said in everyday words the first time.
    assert.match(tour('thresh').line, /^THRESH is the level where the compressor starts turning loud parts down\./);
    assert.match(tour('ratio').line, /RATIO sets how hard the compressor turns down what goes over THRESH\./);
    assert.match(tour('env').line, /They set how fast the volume drops and returns \(GR graph\)\./);
  });
});

describe('8. the opening card, abbreviations, done lines', () => {
  const PARTS = /[▸▶ⓘ■]|\b(IN|OUT|THRESH|RATIO|SPEED|ATTACK|RELEASE|MAKEUP|SOURCE|GR|COMP|BURST|CLICK|SINE|PINK|GUIDE ME|LAB NOTES|DESIGNED RESPONSE)\b/;
  it('RATCHET: the opening card calms: learn ≤ 90 characters, two sentences, no control or screen-part names', () => {
    const { learn, next } = walk.walkIntro!;
    assert.ok(learn.length <= 90, `${learn.length}`);
    assert.equal(`${learn} ${next}`.split(/(?<=[.!?])\s+/).filter((x) => x.trim()).length, 2);
    assert.doesNotMatch(`${learn} ${next}`, PARTS);
    assert.doesNotMatch(`${learn} ${next}`, /\byour\b/i);
    assert.match(next, /^You’ll set the compressor yourself/);
  });
  const map = walk.abbreviations ?? {};
  const TOKEN: Record<string, RegExp> = { GR: /\bGR\b/, THRESH: /\bTHRESH\b/, dB: /\bdB\b/, dBFS: /\bdBFS\b/, ms: /\d\s?ms\b/, Hz: /\bHz\b/, kHz: /\bkHz\b/ };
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
  it('the map: GR, THRESH, dB, dBFS, ms, Hz, kHz', () => {
    assert.deepEqual(map, { GR: 'GAIN REDUCTION', THRESH: 'THRESHOLD', dB: 'decibels', dBFS: 'decibels relative to full scale', ms: 'milliseconds', Hz: 'hertz', kHz: 'kilohertz' });
  });
  it('RATCHET: the first card that uses each short form writes it out; a line that can show any time always does', () => {
    for (const abbr of Object.keys(map)) {
      const first = inOrder().find((t) => TOKEN[abbr].test(t.text));
      assert.ok(first || anyTime().some((t) => TOKEN[abbr].test(t.text)), `${abbr} is never used`);
      if (first) assert.ok(explained(first.text, abbr), `${abbr} first appears on ${first.id} without (${map[abbr]})`);
    }
    // GR, dB and dBFS on the cards the brief names: the display, THRESH, SOURCE.
    assert.equal(inOrder().find((t) => TOKEN.GR.test(t.text))!.id, 'tour.gr');
    assert.equal(inOrder().find((t) => TOKEN.dB.test(t.text))!.id, 'tour.gr');
    assert.equal(inOrder().find((t) => TOKEN.dBFS.test(t.text))!.id, 'tour.src');
    for (const t of anyTime()) for (const abbr of Object.keys(map)) if (TOKEN[abbr].test(t.text)) assert.ok(explained(t.text, abbr), `${t.id}: ${abbr} not written out`);
  });
  it('RATCHET: every ALL-CAPS short word (2–5 letters) is a plain word or an on-screen label, or it is in the map', () => {
    // NOW: the GR graph's right end, named on the drawing (owner review 2026-12-01).
    // HARD KNEE: the label on the GR graph (owner 2026-12-03, "Yes, add it").
    const KNOWN = new Set(['IN', 'OUT', 'COMP', 'RATIO', 'SPEED', 'FAST', 'PUNCH', 'BURST', 'CLICK', 'SINE', 'PINK', 'NOISE', 'WALL', 'GAIN', 'LAB', 'NOTES', 'GUIDE', 'ME', 'STEP', 'BY', 'PEAK', 'PLAY', 'NOW', 'MODEL', 'SOUND', 'EVENT', 'FULL', 'HARD', 'KNEE']);
    const unknown = new Set<string>();
    for (const t of [...inOrder(), ...anyTime()]) for (const m of t.text.matchAll(/\b[A-Z]{2,5}\b/g)) if (!KNOWN.has(m[0]) && !(m[0] in map)) unknown.add(m[0]);
    assert.deepEqual([...unknown], []);
  });
  it('RATCHET: every step says what the student did: ≤ 60 characters, "You …", the exact labels', () => {
    for (const s of walk.steps) {
      assert.ok(s.doneLine && s.doneLine.length <= SG.DONE_LINE_MAX, `${s.id}: ${s.doneLine?.length}`);
      assert.match(s.doneLine!, /^You /, s.id);
    }
    assert.deepEqual(walk.steps.map((s) => s.doneLine), [
      'You played the sound event.',
      'You picked ATTACK 50 ms PUNCH, then 0.5 ms FAST.',
      'You picked RELEASE 500 ms, then 30 ms.',
      'You moved THRESH from −30 dB up to −20 dB.',
      'You moved RATIO from 2:1 up to 20:1.',
      'You set MAKEUP to +6 dB.',
    ]);
  });
});

describe('9. the lab’s CURRENT words, pinned: a content.ts change re-checks this wiring (report section 2)', () => {
  const src = LAB_LESSONS.compression.steps ?? [];
  it('the six DOs as content.ts has them today', () => {
    assert.deepEqual(src.map((s: { do: string }) => s.do), [
      'Tap the play button at the top to play the sound event.',
      'Tap SPEED and, under ATTACK, pick 50 ms PUNCH, then 0.5 ms FAST.',
      // Owner 2026-12-03 evening ("Yes, add it"): the RELEASE step.
      'Tap SPEED and, under RELEASE, pick 500 ms. Watch one sound event go through. Then pick 30 ms.',
      // Owner 2026-12-02 ("add the sliders"): RATIO and MAKEUP are dragged.
      'Tap SPEED and, under ATTACK, pick 5 ms. Then set SOURCE to SINE 440 Hz, the RATIO slider to 4:1 and THRESH to −30 dB. Then drag THRESH up to −20 dB.',
      'Drag THRESH back down to −30 dB. Then drag the RATIO slider to 2:1, 4:1, 8:1, then 20:1, stopping at each one.',
      'Drag the MAKEUP slider up to +6 dB.',
    ]);
  });
  it('the NOTICEs as content.ts has them today', () => {
    assert.deepEqual(src.map((s: { notice: string }) => s.notice), [
      // Owner 2026-12-02 ("Yes, use BURST"): steps 1–2 read the 50 ms BURST (screenGuide_compression re-runs the numbers).
      // Owner 2026-12-02 ("Start RELEASE at 30 ms + burst shading"): the numbers at RELEASE 30.
      // Owner 2026-12-03 ("The attack should change the SLOPE of the GR AND NOT the amount of GR"; "Yes, 300 ms tone"):
      // one GR PEAK (15.0 dB = FULL GR at the start); step 2 reads the slope, in the order its DO asks (25 ms, then 0.5 ms).
      // Owner 2026-12-03 ("a real ADSR shape"; picked "Real ADSR, true GR"): the note's loud start reads 15.0 dB, its
      // held part about 9; at 50 ms PUNCH the loud start gets through and the held part after it is turned down
      // (owner: "that way the 50 ms PUNCH setting shows the transient pass above and then compress the signal after it").
      'GR PEAK reads 15.0 dB: the GR graph dips deepest at the loud start, so the loud start is turned down the most. On OUT, the whole sound event is heard lower in volume, shown smaller than on IN.',
      'At ATTACK 50 ms PUNCH, the loud start is shown tall on OUT: it sounds loud before compression begins. At ATTACK 0.5 ms FAST, the loud start is shown small on OUT: it is compressed almost immediately.',
      'At RELEASE 500 ms, the GR graph climbs back slowly: the compressor keeps turning the sound down for longer. So the held part is heard lower in volume than at RELEASE 30 ms, shown smaller on OUT.',
      'At THRESH −30 dB, GR stays at about 6 dB: the tone is heard about 6 dB quieter. At THRESH −20 dB, GR falls to 0.0: the tone is heard at full volume, not turned down.',
      'GR reads about 4, 6, 7, then 8 dB: at each higher RATIO the tone is heard a little quieter. GR never passes 10 dB, the amount the tone’s peaks go over THRESH.',
      'The sound comes out louder, shown bigger on OUT, but GR stays the same.',
    ]);
  });
  it('the WHYs as content.ts has them (age-13 pass, rule 34): ATTACK, RELEASE, THRESH, RATIO and MAKEUP in everyday words', () => {
    assert.deepEqual(src.map((s: { why: string }) => s.why), [
      'At RATIO 4:1, every 4 dB over THRESH comes out as 1 dB over. The loud start is 20 dB over and is turned down 15 dB. The held part is 12 dB over and is turned down 9 dB. Loud and quiet parts come out closer together.',
      'The ATTACK time begins when the sound goes over THRESH. It sets how fast the compressor turns the sound down. At ATTACK 50 ms, the loud start gets through before it is turned down. On a drum, that strong start is called punch.',
      'RELEASE sets how fast the compressor stops turning the sound down. At RELEASE 500 ms, the GR from the loud start is still there when the held part comes, so the held part is turned down more than the 9 dB it gets at RELEASE 30 ms.',
      'The tone’s loudest moments are near −20 dBFS. With THRESH at −20 dB, nothing goes over it, so the compressor turns nothing down.',
      'A higher RATIO turns down more of the part that goes over THRESH. But it can only turn down that part, so GR never passes 10 dB. At ATTACK 5 ms it stops near 8 dB, because the compressor reads the tone’s level a little under its peaks.',
      'MAKEUP turns the sound up after the compressor. It changes how loud you hear it, not how much is turned down.',
    ]);
  });
});

describe('10. the display, pre-review and owner review 2026-12-01 (rules 36–39)', () => {
  const dyn = ANIM.slice(ANIM.indexOf('function CompFlow('), ANIM.indexOf('const DIST_TAB_N'));
  it('the compressor draws in its own flow (CompFlow); the gate and limiter keep DynamicsFlow, untouched', () => {
    assert.match(ANIM, /if \(model\.mode === 'compressor'\) \{\s*return \(\s*<CompFlow/);
    const gl = ANIM.slice(ANIM.indexOf('function DynamicsFlow('), ANIM.indexOf('function CompFlow('));
    assert.doesNotMatch(gl, /useGuideRegion|COMP_|THR_LINE|NO COMPRESSION|ORIGINAL PEAK/, 'nothing of the compressor in the gate / limiter flow');
    assert.match(gl, /<WaveMidiGradient h=\{h\} y0=\{mid - fsHalf\} y1=\{mid \+ fsHalf\} \/>/, 'their OUT keeps the level gradient');
  });
  // Owner 2026-12-02: "use our color spectrum for level rather than solid colors ... applied always to all of
  // our step-by-step guide reviews of displays that are conveying level/dB" (rule 43). IN, OUT and the GR graph.
  it('rule 43: level in the level colors: IN, OUT and the GR graph; one center line; the threshold line is light', () => {
    assert.match(dyn, /<Path path=\{inPath\} style="stroke" strokeWidth=\{2\} opacity=\{0\.9\}>\s*<WaveMidiGradient h=\{hw\} y0=\{mid - A\} y1=\{mid \+ A\} \/>/);
    assert.match(dyn, /<FlowGlow path=\{outPath\} width=\{2\} gradH=\{hw\} gradY=\{\[mid - A, mid \+ A\]\} \/>/);
    assert.match(dyn, /<Path path=\{grPath\} opacity=\{0\.45\}>\s*<LinearGradient[^>]*colors=\{GR_BAR_STOPS/);
    assert.doesNotMatch(dyn, /<Path path=\{grPath\} color=\{AMBER\}/);
    assert.match(dyn, /<Path path=\{guidePath\} color=\{THR_LINE\}/);
    assert.match(dyn, /zeroY=\{mid\}/);
    assert.match(ANIM, /const THR_LINE = 'rgba\(226,230,238,\.8\)';/);
  });
  it('rule 39: every line, scale and graph is named on the drawing, every label at least 9 pt', () => {
    assert.match(dyn, /const thrText = `THRESH \$\{Math\.round\(thresholdDb\)\} dB`;/);
    // Owner 2026-12-03: "No Compression label is confusing": the line is the ORIGINAL PEAK.
    assert.match(dyn, /ORIGINAL PEAK/);
    assert.doesNotMatch(dyn, /NO COMPRESSION/);
    assert.match(dyn, />GR \(GAIN REDUCTION\)</);
    assert.match(dyn, />MODEL, NOT MEASURED</);
    // THE KNEE IS NAMED ON THE GRAPH (owner 2026-12-03: "we need to state wherever appropriate" which knee the display
    // shows; told the code is a hard knee everywhere; "Yes, add it"): a label on the GR graph, true to the model (no
    // GR until the level is over THRESH, then the full RATIO).
    assert.match(dyn, /<Text style=\{\[flowStyles\.stripDim, lbl\(6, 52, gut - 40, 'left'\)\]\}>HARD KNEE<\/Text>/);
    assert.match(ANIM, /return over > 0 \? over \* \(1 - 1 \/ ratio\) : 0;/);
    assert.doesNotMatch(dyn, /SOFT KNEE|SMOOTH KNEE/);
    assert.match(dyn, /`\$\{divMs\} ms \/ DIV`/);
    assert.match(dyn, />0 dB</);
    assert.match(dyn, /`−\$\{COMP_GR_MAX_DB\} dB`/);
    // Owner 2026-12-03: "written with the negative: -5dB -10dB -15dB": the minus sign and dB on every label.
    // The scale is the GR meter's own 0 to −30 dB (rule 60), a faint line every 5 dB; labeled every 5 dB on the tall
    // layout (owner 2026-12-03: "Yes, taller display"), every 10 dB on the compact one.
    assert.match(dyn, /\{\(tall \? \[5, 10, 15, 20, 25\] : \[10, 20\]\)\.map\(\(db\) => \(\s*<Text key=\{db\} style=\{\[flowStyles\.stripTxt, lbl\(gut - 40, COMP_GR_Y0 \+ db \* pxPerDb - 6, 38, 'right'\)\]\}>\{`−\$\{db\} dB`\}<\/Text>/);
    assert.match(dyn, /for \(let db = 5; db <= COMP_GR_MAX_DB; db \+= 5\) \{/);
    assert.doesNotMatch(dyn, />5<\/Text>|>10<\/Text>/);
    assert.match(dyn, />BAR = NOW</);
    // Owner 2026-12-03 ("EXPLAIN why you have put a threshold with dotted lines displaying on the output"; then
    // "Yes, do that"): the amber TARGET line on OUT read as a second threshold that followed the output. It is
    // gone; the dashed THRESH line is ONE line across IN and OUT at the same height.
    assert.doesNotMatch(dyn, /targetPath|targetText|TARGET \$/);
    assert.match(dyn, /const yOff = A \* compLevelFrac\(Math\.pow\(10, thrG\.value \/ 20\)\);\s*p\.moveTo\(inX0, mid - yOff\);\s*p\.lineTo\(outX1, mid - yOff\);\s*p\.moveTo\(inX0, mid \+ yOff\);\s*p\.lineTo\(outX1, mid \+ yOff\);/);
    for (const t of [...walk.tour.map((c) => c.line)]) assert.doesNotMatch(t, /TARGET/, t);
    // Owner 2026-12-02: the GR bar drops to the GR being written now, in the house level colors.
    assert.match(dyn, /if \(dNow > 0\.05\) \{\s*bar\.moveTo\(bx, COMP_GR_Y0\);\s*bar\.lineTo\(bx, COMP_GR_Y0 \+ dNow \* pxPerDb\);/);
    // Owner 2026-12-03: GR is coloured by the level the sound comes OUT at; 0 dB = the source peak's colour.
    assert.match(ANIM, /const GR_BAR_STOPS = Array\.from\(\{ length: 9 \}, \(_, k\) => \(\{ offset: k \/ 8, color: levelColor\(compGrLevelFrac\(\(k \/ 8\) \* COMP_GR_MAX_DB\)\) \}\)\);/);
    assert.match(dyn, /grCursor/, 'the NOW line sweeps left to right');
    assert.doesNotMatch(dyn, /s AGO/, 'no right-to-left scroll');
    // Owner 2026-12-01 ("Same time base"): IN, OUT and the GR graph share ONE sweep and ONE window.
    assert.match(dyn, /compSweepHalf\(p, inX0, inX1, hitNowMs\(clock\.value, g\), grWinMs,/);
    assert.match(dyn, /compSweepHalf\(p, outX0, outX1, hitNowMs\(clock\.value, g\), grWinMs,/);
    assert.match(dyn, /const fNow = compSweepFrac\(now, grWinMs\);[\s\S]*const bx = gx0 \+ fNow \* \(gx1 - gx0\);/, 'the GR graph and its NOW bar on the same sweep');
    // Owner 2026-12-02 ("Still close-up of one burst"): the BURST is a still 200 ms close-up; the click keeps whole beats.
    assert.match(dyn, /const burstWinMs = compBurstWinMs\(releaseMs\);\s*const grWinMs = burst \? burstWinMs : ping \? COMP_GR_BEATS \* periodMs : DYN_WINDOW_MS \* winScale;/);
    assert.doesNotMatch(dyn, /ZOOMED/, 'no zoomed view stacked over a 1 s graph');
    assert.match(dyn, /<Path path=\{waveCursor\} style="stroke"/, 'the same NOW bar through IN and OUT');
    // Owner 2026-12-02: OUT's bar is the level let through now (GR now + MAKEUP), IN's the source.
    assert.match(dyn, /const outLin = inLin \* Math\.pow\(10, \(mkG\.value - \(db > 0 \? db : 0\)\) \/ 20\);/);
    // Owner 2026-12-02 ("get rid of this blue dot"): the BURST's still close-up has no NOW bars.
    assert.match(dyn, /if \(burst \|\| ping\) return p(?:\.build\(\))?;/, 'no bars on the BURST, nor on the CLICK (owner 2026-12-04: it travels)');
    assert.doesNotMatch(dyn, /DEEPER THAN/, 'nothing can pass the floor: the scale holds the deepest GR (section 12)');
    for (const m of dyn.matchAll(/fontSize: ([\d.]+) \* ts/g)) assert.ok(Number(m[1]) >= 9, m[0]);
    for (const m of dyn.matchAll(/<GlassText [^>]*size=\{([\d.]+)\}/g)) assert.ok(Number(m[1]) >= 9, m[0]);
  });
  it('the display fits its glass in both layouts, and the GR ladder beside it is as tall as the display (FxLabScreen mirrors both heights)', () => {
    const n = (name: string) => Number(ANIM.match(new RegExp(`const ${name} = (\\d+);`))?.[1]);
    const flowH = n('COMP_WAVE_H') + n('COMP_GR_GAP') + n('COMP_GR_H');
    assert.match(ANIM, /export const COMP_FLOW_H = COMP_WAVE_H \+ COMP_GR_GAP \+ COMP_GR_H;/);
    assert.ok(flowH <= 158, `${flowH}: the S glass draws 158 units`);
    assert.equal(Number(SCREEN.match(/const FX_COMP_FLOW_H = (\d+);/)?.[1]), flowH);
    // THE TALL LAYOUT (owner 2026-12-03: "Yes, taller display"): Compression asks for the M glass (200, drawing 198
    // units); a short phone (window under 700) is dropped to S by the rack and keeps the compact layout.
    const tallH = n('COMP_WAVE_TALL_H') + n('COMP_GR_GAP') + n('COMP_GR_TALL_H');
    assert.match(ANIM, /export const COMP_FLOW_TALL_H = COMP_WAVE_TALL_H \+ COMP_GR_GAP \+ COMP_GR_TALL_H;/);
    assert.ok(tallH <= 198 && tallH > flowH, `${tallH}: the M glass draws 198 units`);
    assert.equal(Number(SCREEN.match(/const FX_COMP_FLOW_TALL_H = (\d+);/)?.[1]), tallH);
    assert.match(SCREEN, /size: animOnStage && config\.labId !== 'eq' && config\.pollGr !== 'comp' \? 'S' : 'M',/);
    assert.match(code('src/screens/lab/rack/RackUnit.tsx'), /const effSize = winH < 700 \? \(size === 'L' \? 'M' : 'S'\) : size;/);
    // the drawing is told its room and picks its layout by it; every height in it follows
    assert.match(SCREEN, /\{hasAnim \? <StageGlassUnitsH\.Provider value=\{gh\}>\{anim\}<\/StageGlassUnitsH\.Provider> :/);
    assert.match(dyn, /const glassH = useContext\(StageGlassUnitsH\);\s*const tall = glassH >= COMP_FLOW_TALL_H - 1;/);
    // A TALLER GLASS IS FILLED (owner 2026-12-03: "Yes, fill it"; a tablet or a desktop window): the two parts
    // grow in the tall layout's own proportion; at the M glass this is the tall layout itself.
    assert.match(dyn, /const fillH = tall \? Math\.max\(COMP_FLOW_TALL_H, Math\.floor\(glassH\)\) : COMP_FLOW_H;\s*const hw = tall \? Math\.round\(\(fillH - COMP_GR_GAP\) \* \(COMP_WAVE_TALL_H \/ \(COMP_WAVE_TALL_H \+ COMP_GR_TALL_H\)\)\) : COMP_WAVE_H;\s*const grH = tall \? fillH - COMP_GR_GAP - hw : COMP_GR_H;\s*const plotH = tall \? grH - \(COMP_GR_TALL_H - COMP_GR_PLOT_TALL_H\) : COMP_GR_PLOT_H;/);
    const layout = (glass: number) => {
      const W = n('COMP_WAVE_TALL_H'), G = n('COMP_GR_TALL_H'), P = n('COMP_GR_PLOT_TALL_H'), gap = n('COMP_GR_GAP');
      if (glass < tallH - 1) return { hw: n('COMP_WAVE_H'), grH: n('COMP_GR_H'), plotH: n('COMP_GR_PLOT_H'), total: flowH };
      const fill = Math.max(tallH, Math.floor(glass));
      const hw = Math.round((fill - gap) * (W / (W + G)));
      const grH = fill - gap - hw;
      return { hw, grH, plotH: grH - (G - P), total: hw + gap + grH };
    };
    assert.deepEqual(layout(158), { hw: 90, grH: 64, plotH: 45, total: 157 }, 'a short phone: the compact layout');
    assert.deepEqual(layout(198), { hw: 110, grH: 85, plotH: 66, total: 198 }, 'the M glass: the tall layout');
    for (const glass of [250, 320, 400, 512.5]) {
      const l = layout(glass);
      assert.equal(l.total, Math.floor(glass), `a ${glass}-unit glass is filled`);
      assert.ok(l.hw > 110 && l.grH > 85 && l.plotH > 66 && Math.abs(l.hw / l.grH - 110 / 85) < 0.03, JSON.stringify(l));
    }
    assert.match(dyn, /const pxPerDb = plotH \/ COMP_GR_MAX_DB;/);
    assert.equal(dyn.match(/COMP_GR_PLOT_H|COMP_GR_H\b|COMP_WAVE_H\b/g)?.length, 3, 'the compact heights appear once each, in the layout pick');
    // the labels every 5 dB have room: 11 units a step on the tall plot (9 pt text)
    assert.ok((n('COMP_GR_PLOT_TALL_H') / 30) * 5 >= 11);
    assert.match(SCREEN, /\(pollGr === 'comp' \? \(gh >= FX_COMP_FLOW_TALL_H - 1 \? Math\.max\(FX_COMP_FLOW_TALL_H, Math\.floor\(gh\)\) : FX_COMP_FLOW_H\) : FX_FLOW_PANEL_H\) - 20/);
  });
  it('rule 38: every SOURCE draws the GR graph, honestly: the CLICK’s kicks, the SINE’s steady GR from the engine’s detector, the NOISE’s wander', () => {
    assert.match(dyn, /if \(ping\) \{\s*const aAtk = 1 - Math\.exp\(-PING_DT \/ atk\);/);
    assert.match(dyn, /\} else if \(sigKind === 1\) \{\s*\s*for \(let c = 0; c < cols; c\+\+\) depth\[c\] = holdGrG\.value;/);
    assert.match(dyn, /compSineGrDb\(thresholdDb, ratio, attackMs, releaseMs\)/);
    assert.match(dyn, /dynNoiseGrDb\(thresholdDb, ratio, attackMs, releaseMs\)/);
    assert.match(dyn, /const grReadout = sigKind === 1 \? `GR \$\{steadyGrDb\.toFixed\(1\)\} dB` : `GR PEAK \$\{grPeakDb\.toFixed\(1\)\} dB`;/);
  });
  it('rule 37: every wave is centered on its line (each column is drawn from its loudest sample above to the same below; the outline is on both sides)', () => {
    assert.match(ANIM, /p\.moveTo\(x, mid - y\);\s*p\.lineTo\(x, mid \+ y\);/, 'each column symmetric about the center line');
    assert.match(dyn, /p\.moveTo\(outX0, mid - y\);\s*p\.lineTo\(outX1, mid - y\);\s*p\.moveTo\(outX0, mid \+ y\);/, 'NO COMPRESSION on both sides');
  });
});

describe('12. the owner’s review (2026-12-01): every control visibly and honestly changes the display', () => {
  // The engine walk fxAnim runs, lifted and run together (types stripped).
  const lift = (name: string): string => {
    const m = ANIM.match(new RegExp(`(?:export )?function ${name}\\([\\s\\S]*?\\n\\}\\n`));
    assert.ok(m, `${name} not found`);
    return m[0]
      .replace(/^export /, '')
      .replace(/\): (number|number\[\]) \{/, ') {')
      .replace(/: number(?=[,)])/g, '')
      .replace(/(const|let) (\w+): number\[\] =/g, '$1 $2 =');
  };
  const num = (name: string) => Number(ANIM.match(new RegExp(`const ${name} = (-?[\\d.]+);`))?.[1]);
  const tools = new Function(
    [
      `const DYN_PEAK_DB = ${num('DYN_PEAK_DB')}, PING_MS = ${num('PING_MS')}, PING_DT = 1000 / 48000, PING_N = ${num('PING_N')};`,
      'const PING_PEAK = Math.pow(10, DYN_PEAK_DB / 20);',
      lift('dynPingAbs'),
      lift('dynPingSigned'),
      lift('dynPingStep'),
      lift('dynGrDb'),
      lift('dynPingGrPeakDb'),
      lift('compClickGains'),
      'return { abs: dynPingAbs, signed: dynPingSigned, peak: dynPingGrPeakDb, gains: compClickGains };',
    ].join('\n'),
  )() as {
    abs: (u: number) => number;
    signed: (u: number) => number;
    peak: (thr: number, ratio: number, atk: number, rel: number, period: number) => number;
    gains: (thr: number, ratio: number, atk: number, rel: number, mk: number, period: number) => number[];
  };
  const DT = 1000 / 48000;
  /** OUT's zoomed click as drawn: every sample times its gain. */
  const out = (thr = -40, ratio = 4, atk = 5, rel = 120, mk = 0) => {
    const g = tools.gains(thr, ratio, atk, rel, mk, 500);
    return g.map((gj, j) => Math.abs(tools.signed(j * DT)) * gj);
  };
  /** The drawn click's loudest sample in [a, b) ms, as a share of the untouched one there. */
  const kept = (o: number[], a: number, b: number) => {
    let dry = 0, wet = 0;
    for (let j = Math.ceil(a / DT); j < Math.min(o.length, b / DT); j++) {
      dry = Math.max(dry, tools.abs(j * DT));
      wet = Math.max(wet, o[j]);
    }
    return wet / dry;
  };
  const db = (x: number) => 20 * Math.log10(x);
  /** Units on the GR graph per dB. */
  const PX_PER_DB = num('COMP_GR_PLOT_H') / num('COMP_GR_MAX_DB');

  it('the zoomed OUT is the engine’s own output: its loudest moment drops what the GR PEAK walk gives (opening 1.2 dB, FAST 10 dB, PUNCH 0)', () => {
    assert.ok(Math.abs(-db(Math.max(...out())) + db(0.1) - 1.2) < 0.3, `${db(Math.max(...out()))}`);
    assert.ok(Math.abs(-db(Math.max(...out(-40, 4, 0.5))) + db(0.1) - 10) < 0.5);
    assert.ok(Math.abs(db(Math.max(...out(-40, 4, 25))) - db(0.1)) < 0.3);
    // the GR the gains carry peaks where the readout says
    const g = tools.gains(-40, 4, 5, 120, 0, 500);
    assert.ok(Math.abs(-db(Math.min(...g)) - tools.peak(-40, 4, 5, 120, 500)) < 0.05);
  });
  it('RATIO: the GR graph dips deeper at every step (2:1 to 20:1 nearly doubles), and the end of the click on OUT gets smaller', () => {
    const depth = [2, 4, 8, 20].map((r) => tools.peak(-40, r, 5, 120, 500));
    // 2026-12-03: the scale is 0 to −30 dB (it holds the deepest GR, rule 60), 1.5 units a dB, so the CLICK's
    // small kicks step half as far as on the old 0–15 dB scale. The SOUND EVENT is the teaching source (section 17).
    for (let i = 1; i < depth.length; i++) assert.ok((depth[i] - depth[i - 1]) * PX_PER_DB > 0.7, `${depth}`);
    assert.ok((depth[3] - depth[0]) * PX_PER_DB > 4.5, 'GENTLE against ALMOST A WALL: about 5 units apart');
    const end = [2, 4, 8, 20].map((r) => kept(out(-40, r), 3, 5));
    for (let i = 1; i < end.length; i++) assert.ok(end[i] < end[i - 1], `${end}`);
    assert.ok(end[0] / end[3] > 1.25, `${end}`);
    // the start of the click is the same at every ratio (the clamp has not begun)
    for (const r of [2, 8, 20]) assert.ok(Math.abs(kept(out(-40, r), 0, 1.5) - 1) < 0.01);
  });
  it('ATTACK: how much of the click’s start gets through. FAST keeps only the first millisecond; 5 ms the first half; PUNCH and 100 ms all of it at −40 and at −50 (the engine; the 5 ms click is over before either has begun)', () => {
    const fast = out(-40, 4, 0.5), mid = out(-40, 4, 5), punch = out(-40, 4, 50), slow = out(-40, 4, 100);
    assert.ok(kept(fast, 0, 1) > 0.97 && kept(fast, 2, 5) < 0.35, `FAST ${kept(fast, 0, 1)} ${kept(fast, 2, 5)}`);
    assert.ok(kept(mid, 0, 2) > 0.99 && kept(mid, 3, 5) < 0.7, `5 ms ${kept(mid, 3, 5)}`);
    assert.ok(kept(punch, 0, 5) > 0.999 && kept(slow, 0, 5) > 0.999);
    const at50 = [0.5, 5, 50, 100].map((a) => tools.peak(-50, 4, a, 120, 500));
    for (let i = 1; i < 3; i++) assert.ok((at50[i - 1] - at50[i]) * PX_PER_DB > 4.5, `${at50}`);
    assert.ok(at50[2] < 0.05 && at50[3] < 0.05, `PUNCH (50 ms) and 100 ms leave the click whole: ${at50}`);
  });
  it('RELEASE: how fast the GR graph climbs back. The climb takes about 25, 95 and 490 ms, inside the 900 ms window, and 500 ms carries GR into the next click', () => {
    const climb = (rel: number) => {
      // ms from the kick until GR is under 0.5 dB, on the engine's grid
      const aA = 1 - Math.exp(-DT / 5), aR = 1 - Math.exp(-DT / rel);
      let env = 0;
      for (let h = 0; h < 12; h++) for (let i = 0; i < 24000; i++) { const x = tools.abs(i * DT); env += (x > env ? aA : aR) * (x - env); }
      for (let i = 0; i < 24000; i++) {
        const x = tools.abs(i * DT);
        env += (x > env ? aA : aR) * (x - env);
        const gr = env > 0.01 ? 0.75 * db(env / 0.01) : 0;
        if (i * DT > 5 && gr < 0.5) return i * DT;
      }
      return Infinity;
    };
    const t = [30, 120, 500].map(climb);
    assert.ok(t[0] < 40 && t[1] > 80 && t[1] < 110 && t[2] > 450 && t[2] < 500, `${t}`);
    assert.ok(t[2] < num('DYN_WINDOW_MS'), 'the slowest climb fits the graph');
    // carried over: the click starts already turned down at 500 ms, not at 120 ms
    assert.ok(-db(tools.gains(-40, 4, 5, 500, 0, 500)[96]) > 0.5 && -db(tools.gains(-40, 4, 5, 120, 0, 500)[96]) < 0.01);
  });
  it('THRESH and MAKEUP: a lower THRESH dips deeper (−50 13 dB, −40 5.5, −30 0); +6 dB draws the click twice as big and leaves GR alone', () => {
    assert.deepEqual([-50, -40, -30].map((t) => +tools.peak(t, 4, 5, 120, 500).toFixed(1)), [13, 5.5, 0]);
    const a = out(-40, 4, 5, 120, 0), b = out(-40, 4, 5, 120, 6);
    assert.ok(Math.abs(Math.max(...b) / Math.max(...a) - 2) < 0.01);
  });
  // Owner 2026-12-03: "why is the default more than -15db GR it does not show the complete ...": the starting 15.0 dB
  // lay on the old 0–15 dB floor. Rule 60: the scale is sized for the DEEPEST GR the controls can ask for, so no
  // setting runs off the bottom, and it is the range of the GR meter beside the display (one quantity, one scale).
  it('the 0–30 dB scale holds the deepest GR the controls can ask for (28.5 dB), the same range as the GR meter; the start sits at half height', () => {
    assert.equal(num('COMP_GR_MAX_DB'), 30);
    const thrMin = Number(COMP.match(/fader: \{ min: (-\d+), max: -10, snap: Math\.round/)?.[1]);
    const ratioMax = Number(COMP.match(/fader: \{\s*min: 1, max: (\d+), log: true/)?.[1]);
    assert.deepEqual([thrMin, ratioMax], [-50, 20]);
    const deepest = (-20 - thrMin) * (1 - 1 / ratioMax);
    assert.equal(deepest, 28.5);
    assert.ok(deepest <= num('COMP_GR_MAX_DB'));
    assert.match(SCREEN, /maxDb=\{pollGr === 'gate' \? 70 : 30\}/, 'the GR meter beside it: 0 to 30 dB too');
    assert.equal(15 / num('COMP_GR_MAX_DB'), 0.5, 'the starting FULL GR (15 dB) is clear of the floor');
    assert.ok(PX_PER_DB >= 1.5, 'at least 1.5 units a dB');
    for (const v of [tools.peak(-40, 4, 5, 120, 500), tools.peak(-40, 4, 0.5, 120, 500), tools.peak(-50, 4, 5, 120, 500)]) assert.ok(v <= 30, `${v}`);
  });
});

describe('11. the SINE’s GR: the engine’s detector on the real sine (compSineGr.ts), the NOTICEs’ numbers', () => {
  it('THRESH −30 dB, 4:1 reads about 6 dB at the opening RELEASE 30; RATIO 2:1 … 20:1 reads about 4, 6, 7, 8, never past 10; −20 dB reads 0.0', async () => {
    const { compSineGrDb } = await import('../src/screens/lab/compSineGr.ts');
    const at = (r: number) => compSineGrDb(-30, r, 5, 30);
    assert.equal(Math.round(at(4)), 6);
    assert.deepEqual([2, 4, 8, 20].map((r) => Math.round(at(r))), [4, 6, 7, 8]);
    for (const r of [2, 4, 8, 20]) assert.ok(at(r) < 10);
    assert.equal(compSineGrDb(-20, 4, 5, 120), 0);
    // The bezel's MODEL (sound off) is the same number.
    assert.match(COMP, /grModel: \(v, src\) =>\s*src\.steadyPeakDb != null\s*\? compSineGrDb\(/);
  });
});

// RULE 50 (owner 2026-12-03: "The threshold on the left disappeared!"; "the default should never make it hard to
// understand and see visually what is being described"; "default should always be optimal"). At true (linear)
// height THRESH −40 dB sat 1.4 units from the center line and merged into it. The wave box is drawn in dB: at the
// STARTING settings every line the first cards name stands clear of the center and of each other.
describe('12. rule 50: the starting view shows every line the cards name', () => {
  const num = (n: string) => Number(ANIM.match(new RegExp(`const ${n} = (-?[\\d.]+);`))?.[1]);
  const floor = num('COMP_FLOOR_DB');
  const top = num('COMP_TOP_DB');
  const A = (num('COMP_WAVE_H') - num('COMP_TOP_ROW') - num('COMP_BOT_ROW')) / 2;
  const h = (db: number) => (A * Math.min(1, Math.max(0, (db - floor) / (top - floor))));
  it('the box is drawn in dB, the scale named on it, and every height goes through compLevelFrac', () => {
    assert.match(ANIM, /function compLevelFrac\(lin: number\): number \{\s*'worklet';\s*if \(lin <= 0\) return 0;\s*const f = \(20 \* Math\.log10\(lin\) - COMP_FLOOR_DB\) \/ \(COMP_TOP_DB - COMP_FLOOR_DB\);/);
    assert.match(ANIM, /const yOff = A \* compLevelFrac\(Math\.pow\(10, thrG\.value \/ 20\)\);/);
    assert.equal((ANIM.match(/const y = A \* compLevelFrac\(a\);/g) ?? []).length, 2);
    assert.doesNotMatch(ANIM.slice(ANIM.indexOf('function CompFlow('), ANIM.indexOf('const DIST_TAB_N')), /\(A \* [a-zA-Z_]+\) \/ topLin/);
    assert.match(ANIM, />\s*HEIGHT = LEVEL IN dB\s*</);
  });
  it('at THRESH −40 dB, 4:1, ATTACK 5 ms: THRESH, the burst, OUT and NO COMPRESSION each stand clear', () => {
    const thr = h(-40), burst = h(-20), out = h(-20 - 12.7), maxOut = h(-20 + 12);
    assert.ok(thr > 0.3 * A, `THRESH ${thr.toFixed(1)} of ${A}`);
    assert.ok(burst - thr > 0.25 * A, 'the burst rises well over THRESH');
    assert.ok(out - thr > 0.1 * A && burst - out > 0.15 * A, 'OUT sits between THRESH and the uncompressed burst');
    assert.ok(maxOut <= A, '+12 dB MAKEUP still fits the box');
  });
});

// Owner 2026-12-03, three in a row on the GR meter and graph:
// "Vertical GR meter on far right does not show anything" (it showed only measured GR; the preview and a
// stopped lab measure nothing); "it should turn on once the signal hits the compressor ... NOT BEFORE";
// "loud (0 dB) should be the same color as original highest peak".
describe('13. the GR meter and the GR graph: shown at the start, in time, in the colour of the level that leaves', async () => {
  const { compBurstGrPeakDb, compGrLevelFrac, COMP_SCALE_FLOOR_DB, COMP_SCALE_TOP_DB } = await import('../src/screens/lab/compBurstGr.ts');
  const { levelColor } = await import('../src/features/tools/levelColor.ts');
  const SCREEN = code('src/screens/lab/FxLabScreen.tsx');
  const VIZ = code('src/features/lab/fxViz.tsx');
  it('stopped, the meter shows the MODEL: GR PEAK, the same number the lessons quote', () => {
    // Owner 2026-12-03 ("Real ADSR, true GR"): on the note a slow ATTACK does not reach FULL GR before the loud
    // start is over, so GR PEAK reads 15.0 / 14.8 / 9.0 / 9.0 dB (PUNCH 50 ms since owner 2026-12-05).
    assert.deepEqual([0.5, 5, 50, 100].map((a) => +compBurstGrPeakDb(-40, 4, a, 30).toFixed(1)), [15, 14.8, 9, 9]);
    assert.match(SCREEN, /model=\{!running && grModel != null\}/);
    assert.match(VIZ, /\{model \? <Text[^>]*>MODEL<\/Text> : null\}/);
    // The MODEL line fits inside the display (seen 2026-12-03 at 375 × 812: the GR head and MODEL were each cut
    // off by 7 pt): the column gives up one caption line, sound on or off, so the ladder never jumps.
    assert.match(SCREEN, /captionRoom=\{grModel != null\}/);
    assert.match(VIZ, /const CAPTION_H = 14;\s*const colH = \(height - \(captionRoom \? CAPTION_H : 0\)\) \* s;/);
    assert.match(VIZ, /\{captionRoom && !model \? <View style=\{\{ height: \(CAPTION_H - 3\) \* s \}\} \/> : null\}/);
  });
  it('the meter lights only while the burst plays through the compressor, from the drawing’s own clock', () => {
    assert.match(ANIM, /const t = compNowOut\(u, burstWinMs\);\s*return t < 0 \? 0 : burstGrAt\(burstProf\.value, t, t \+ 1\);/);
    assert.match(ANIM, /if \(grLive\) grLive\.value = v;/);
    assert.match(SCREEN, /liveDb=\{!running && grModel != null \? grLive : undefined\}/);
    assert.match(VIZ, /function LiveSeg\(/);
  });
  it('0 dB of GR is the burst peak’s own colour; deeper is cooler; the meter uses the same colours', () => {
    assert.equal(COMP_SCALE_FLOOR_DB, Number(ANIM.match(/const COMP_FLOOR_DB = (-?\d+);/)?.[1]));
    assert.equal(COMP_SCALE_TOP_DB, Number(ANIM.match(/const COMP_TOP_DB = (-?\d+);/)?.[1]));
    const peakFrac = (-20 - COMP_SCALE_FLOOR_DB) / (COMP_SCALE_TOP_DB - COMP_SCALE_FLOOR_DB);
    assert.equal(levelColor(compGrLevelFrac(0)), levelColor(peakFrac));
    assert.ok(compGrLevelFrac(15) < compGrLevelFrac(0));
    assert.match(SCREEN, /segColor=\{pollGr === 'comp' \? \(d: number\) => levelColor\(compGrLevelFrac\(d\)\) : undefined\}/);
  });
});

// Owner 2026-12-03: "color the outer dashed line on the post compressor out side to match always the color of the
// 0dB line in GR below". NO COMPRESSION (line and key) and the GR graph's 0 dB line share GR_ZERO_COLOR.
describe('15. the GR GRAPH card lights the GR meter too', () => {
  it('owner 2026-12-03: "this should also be showing the vertical GR meter on the far right"', () => {
    assert.deepEqual(walk.tour.find((c) => c.id === 'gr')!.anchor, ['comp.gr', 'comp.ladder']);
  });
});

describe('14. NO COMPRESSION on OUT matches the GR graph’s 0 dB line', () => {
  it('one colour, the source peak’s, on both lines and the key', () => {
    assert.match(ANIM, /const GR_ZERO_COLOR = GR_BAR_STOPS\[0\]\.color;/);
    assert.match(ANIM, /<Path path=\{dryOutPath\} color=\{GR_ZERO_COLOR\}/);
    assert.match(ANIM, /<SkLine p1=\{\{ x: gx0, y: COMP_GR_Y0 \}\} p2=\{\{ x: gx1, y: COMP_GR_Y0 \}\} color=\{GR_ZERO_COLOR\}/);
    assert.match(ANIM, /<LineSample ts=\{ts\} color=\{GR_ZERO_COLOR\} dash=\{3\} gap=\{2\} \/>/);
  });
});

// Rule 57 (owner 2026-12-03: "if the threshold is not set very low, the next ratio user slider adjustment makes no
// change ... Have user set previous setting to desired setting for next before allowing [NEXT]").
describe('16. NEXT waits for the setting the next card needs', async () => {
  const RQ2 = await import('../src/features/lab/walkthrough/requires.ts');
  const HOST = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
  it('THRESH holds NEXT until −40 dB or lower (the opening again, owner 2026-12-05); RATIO until 4:1 or higher', () => {
    assert.deepEqual(tour('thresh').nextRequires!.map((r) => r.rule), [{ param: 'thresh', max: -40 }]);
    assert.deepEqual(tour('ratio').nextRequires!.map((r) => r.rule), [{ param: 'ratio', min: 4 }]);
    assert.match(tour('thresh').nextRequires![0].restore, /^Before NEXT, drag THRESH back down to −40 dB or lower/);
  });
  it('the engine shows the ask, lights its control and locks NEXT while it is unmet', () => {
    const v = { kind: 'tour', card: tour('thresh') } as never;
    assert.ok(RQ2.noticeRequires(v).some((r: { rule: unknown }) => JSON.stringify(r.rule) === JSON.stringify({ param: 'thresh', max: -40 })));
    assert.match(HOST, /const tourNextLocked = view\?\.kind === 'tour' && unmetRequires\(view\.card\.nextRequires, state\)\.length > 0;/);
    assert.match(HOST, /onPress=\{nextLocked \? undefined : onNext\}\s*disabled=\{nextLocked\}/);
  });
});

// RULE 59 (owner 2026-12-03: "YOU MUST always check that adjusted settings are connected to display animations. And
// also that the logic of the processor must always be understood and be applied correctly in context to every
// readout. This session you have forgotten several times what compressors do and what they show."). What a
// compressor does, checked control by control against what OUT draws (compBurstOutPeakDb) and GR PEAK reads:
describe('17. every control moves the display the way a compressor does (rule 59)', async () => {
  const { compBurstGrPeakDb: gr, compBurstOutPeakDb: out } = await import('../src/screens/lab/compBurstGr.ts');
  const S = { thr: -40, ratio: 4, atk: 0.5, rel: 30 };
  it('the start: the sound event (−20 dBFS) goes 20 dB over THRESH and comes out turned down', () => {
    assert.ok(gr(S.thr, S.ratio, S.atk, S.rel) > 10);
    assert.ok(out(S.thr, S.ratio, S.atk, S.rel) < -20 - 10);
  });
  it('THRESH: lower = more turned down; at or above the peak (−20) nothing is', () => {
    assert.ok(gr(-50, 4, 0.5, 30) > gr(-40, 4, 0.5, 30) && gr(-40, 4, 0.5, 30) > gr(-30, 4, 0.5, 30));
    assert.ok(gr(-20, 4, 0.5, 30) < 1e-6 && gr(-10, 4, 0.5, 30) === 0);
    assert.ok(Math.abs(out(-20, 4, 0.5, 30) - -20) < 0.1, 'nothing over THRESH: OUT = the original peak');
  });
  it('RATIO: 1:1 turns nothing down; higher = more; at 20:1 OUT sits near THRESH, almost a wall', () => {
    assert.equal(gr(-40, 1, 0.5, 30), 0);
    const outs = [2, 4, 8, 20].map((r) => out(-40, r, 0.5, 30));
    for (let i = 1; i < outs.length; i++) assert.ok(outs[i] < outs[i - 1], `${outs}`);
    assert.ok(outs[3] - -40 < 5, `20:1 comes out ${outs[3].toFixed(1)} dBFS, within 5 dB of THRESH −40`);
    assert.ok(out(-40, 20, 0.5, 30) > -40, 'never pushed below THRESH: only the part over it is turned down');
  });
  // Owner 2026-12-03: "why does attack time change GR????? why are you not aware of this???"; "The attack should
  // change the SLOPE of the GR AND NOT the amount of GR. PLEASE!" Then, the same day: "the waveform traveling by
  // should have a real ADSR shape"; told that on a real ADSR a slow ATTACK reads a lower GR PEAK, picked "Real
  // ADSR, true GR". So: FULL GR is set by THRESH and RATIO alone; ATTACK is how fast the GR moves toward it; the
  // note's loud start is short, so a slower ATTACK gets less far before it is over.
  it('ATTACK: how FAST GR moves toward FULL GR (THRESH and RATIO set that line). The fastest reaches it; a slower one never passes it and lets more of the loud start through', async () => {
    const { compFullGrDb } = await import('../src/screens/lab/compBurstGr.ts');
    for (const [thr, ratio] of [[-40, 4], [-40, 20], [-50, 4], [-30, 2]]) {
      const full = compFullGrDb(thr, ratio);
      assert.ok(Math.abs(full - (-20 - thr) * (1 - 1 / ratio)) < 1e-9);
      assert.ok(Math.abs(gr(thr, ratio, 0.5, 30) - full) < 0.15, `${thr}/${ratio}:1 at 0.5 ms FAST: ${gr(thr, ratio, 0.5, 30)} vs ${full}`);
      const peaks = [0.5, 5, 50, 100].map((a) => gr(thr, ratio, a, 30));
      for (let i = 1; i < peaks.length; i++) assert.ok(peaks[i] < peaks[i - 1] && peaks[i] <= full, `${thr}/${ratio}:1: ${peaks}`);
    }
    assert.deepEqual([0.5, 5, 50, 100].map((a) => +gr(-40, 4, a, 30).toFixed(1)), [15, 14.8, 9, 9]);
    // a slower ATTACK lets more of the LOUD START through: OUT's loudest moment is louder, step by step
    const outs = [0.5, 5, 50, 100].map((a) => out(-40, 4, a, 30));
    // PUNCH 50 ms (owner 2026-12-05) lets nearly all of the loud start through, so 100 ms adds only about 1 dB more
    for (let i = 1; i < outs.length; i++) assert.ok(outs[i] > outs[i - 1] + (i < 3 ? 1.5 : 0.5), `${outs}`);
    assert.deepEqual(outs.map((o) => +o.toFixed(1)), [-34.9, -30.2, -22, -21]);
  });
  // Owner 2026-12-05: "a hold section only applied to the gate. Compressors only have attack and release. be sure the
  // visual follows correct equipment behavior". The compressor's GR has two moves only: ATTACK while it deepens,
  // RELEASE the moment the sound calls for less. A flat GR only ever comes from a steady sound (the note's held part),
  // never from a hold stage. The engine agrees: Effects.hpp counts hold only in gate mode, and the lab sends holdMs 0.
  it('a compressor has NO hold: the moment the sound calls for less GR, the GR graph starts back up (every setting)', () => {
    const src = read('src/screens/lab/fxAnim.tsx');
    const fn = src.slice(src.indexOf('function compBurstGrProfile('), src.indexOf('/** The GR the profile gives at time t'));
    // both copies of the model (the drawing's and the readouts') move the GR every ms by ATTACK or RELEASE only
    const js = read('src/screens/lab/compBurstGr.ts');
    const jsFn = js.slice(js.indexOf('function profile('), js.indexOf('/** GR PEAK (dB'));
    for (const [name, body] of [['fxAnim compBurstGrProfile', fn], ['compBurstGr profile', jsFn]]) {
      assert.doesNotMatch(body, /hold/i, `${name}: a compressor GR model has no hold`);
      assert.match(body, /g \+= \(target > g \? aAtk : aRel\) \* \(target - g\);/, `${name}: attack or release, nothing else`);
    }
    // the lab never sends the engine a hold for the compressor (Effects.hpp counts hold in gate mode only)
    assert.match(read('src/screens/lab/fxLabConfigs.tsx'), /holdMs: 0, \/\/ a compressor has no hold/);
    assert.match(read('modules/ape-dsp/ios/core/Effects.hpp'), /\} else \{  \/\/ Gate: open above threshold; hold; then close toward range\./);
  });
  it('RELEASE: how fast GR climbs back when the sound gets quieter. It changes neither FULL GR nor OUT’s loudest moment; a slow one keeps the held part turned down longer', async () => {
    const { compBurstHeldGrDb: held, compBurstGrBackMs: back } = await import('../src/screens/lab/compBurstGr.ts');
    for (const rel of [30, 120, 500]) {
      assert.ok(Math.abs(gr(-40, 4, 0.5, rel) - 15) < 0.05);
      assert.ok(Math.abs(out(-40, 4, 0.5, rel) - out(-40, 4, 0.5, 30)) < 1e-9);
    }
    // the held part (−28 dBFS, 12 dB over THRESH −40) calls for 9 dB: 30 ms gets there, 500 ms is still letting go
    assert.deepEqual([30, 120, 500].map((r) => +held(-40, 4, 0.5, r).toFixed(1)), [9, 9.1, 11.4]);
    // …and after the note the GR is back under 0.5 dB about 0.7, 0.9 and 2.1 s after it started
    assert.deepEqual([30, 120, 500].map((r) => Math.round(back(-40, 4, 0.5, r) / 100) / 10), [0.7, 0.9, 2.1]);
  });
  it('THE HELD PART: turned down less than the loud start (it goes less far over THRESH); with THRESH between the two, only the loud start is turned down', async () => {
    const { compBurstHeldGrDb: held, COMP_NOTE_PEAK_DB, COMP_NOTE_HELD_DB } = await import('../src/screens/lab/compBurstGr.ts');
    assert.equal(COMP_NOTE_PEAK_DB, -20);
    assert.equal(COMP_NOTE_HELD_DB, -28);
    assert.ok(Math.abs(held(-40, 4, 0.5, 30) - 9) < 0.05, 'the held part goes 12 dB over: 12 × (1 − 1/4) = 9 dB');
    assert.deepEqual([1, 2, 4, 8, 20].map((r) => +held(-40, r, 0.5, 30).toFixed(1)), [0, 6, 9, 10.5, 11.4]);
    assert.deepEqual([-50, -45, -40, -30, -25, -20].map((t) => +held(t, 4, 0.5, 30).toFixed(1)), [16.5, 12.8, 9, 1.5, 0, 0]);
    assert.ok(gr(-25, 4, 0.5, 30) > 3.5 && held(-25, 4, 0.5, 30) < 0.05, 'THRESH −25: the loud start is turned down, the held part is not');
  });
  it('MAKEUP: OUT louder by exactly MAKEUP; GR unchanged', () => {
    assert.ok(Math.abs(out(-40, 4, 0.5, 30, 6) - out(-40, 4, 0.5, 30) - 6) < 1e-9);
    assert.equal(gr(-40, 4, 0.5, 30), gr(-40, 4, 0.5, 30));
  });
  it('the display reads these same numbers: GR PEAK and the GR meter use compBurstGrPeakDb; OUT draws the GR profile of the same detector', () => {
    assert.match(COMP, /compBurstGrPeakDb\(v\[P\.thresholdDb\], v\[P\.ratio\], v\[P\.attackMs\], v\[P\.releaseMs\]\)/);
    // OUT draws each column at its LOUDEST moment (the level right then, less the GR right then, plus MAKEUP), so
    // the start a slow ATTACK lets through is drawn as tall as it comes out.
    assert.match(ANIM, /let v = burstEnv\(m \+ 0\.5\);\s*if \(prof !== null\) v \*= Math\.pow\(10, \(mkDb - prof\[m\]\) \/ 20\);\s*if \(v > a\) a = v;/);
    assert.match(ANIM, /compBurstGrProfile\(thrG\.value, ratG\.value, atkG\.value, relG\.value\)/);
  });
});

// Owner 2026-12-03 ("On long releases, the tail end still must be shown"; "show the length of .5 ms, 25 ms, 100 ms
// shorter ... going across the screen super long does not help"; rule 60): OUT's span follows RELEASE.
describe('18. one fixed time span: every RELEASE tail fits, and 30, 120 and 500 ms look different', async () => {
  // Owner 2026-12-03: "On long releases, the tail end still must be shown"; then "there is no visual difference between
  // the length of 120 ms and 500 ms RELEASE" (a span that followed RELEASE hid the difference; rule 60).
  const { compBurstGrPeakDb: _g } = await import('../src/screens/lab/compBurstGr.ts');
  // the span now lives in compBurstGr.ts (COMP_OUT_SPAN_MS), shared with the sound's cycle (owner 2026-12-05, one steady speed)
  const span = /const COMP_BURST_SPAN_MS = COMP_OUT_SPAN_MS;/.test(ANIM) ? Number(readFileSync('src/screens/lab/compBurstGr.ts', 'utf8').match(/export const COMP_OUT_SPAN_MS = (\d+);/)?.[1]) : NaN;
  it('the span is fixed and fits the 0.8 s note and its 500 ms RELEASE tail; the note is well under half of OUT', async () => {
    const { compBurstGrBackMs: back, COMP_NOTE_MS } = await import('../src/screens/lab/compBurstGr.ts');
    assert.match(ANIM, /function compBurstWinMs\(_releaseMs: number\): number \{\s*return COMP_BURST_SPAN_MS;/);
    // at the lab's own settings the slowest RELEASE is back under 0.5 dB inside the span
    assert.ok(back(-40, 4, 0.5, 500) < span, `${back(-40, 4, 0.5, 500)} ms in a ${span} ms span`);
    assert.ok(COMP_NOTE_MS / span < 0.4);
  });
  it('the GR tail ends at clearly different places for RELEASE 30, 120 and 500 ms', async () => {
    const { compBurstGrBackMs: back } = await import('../src/screens/lab/compBurstGr.ts');
    // where GR is back under 0.5 dB, as a share of OUT (about 0.28, 0.38 and 0.93)
    const ends = [30, 120, 500].map((r) => back(-40, 4, 0.5, r) / span);
    assert.ok(ends[1] - ends[0] > 0.08 && ends[2] - ends[1] > 0.3, ends.map((e) => e.toFixed(2)).join(' '));
    assert.ok(ends[2] < 1, 'the 500 ms tail ends inside OUT');
  });
  it('the scale, the divisions and the span label follow the span', () => {
    assert.match(ANIM, /const sPx = \(outX1 - outX0\) \/ burstWinMs;/);
    assert.match(ANIM, /const divMs = burst \? compBurstDivMs\(burstWinMs\) : COMP_GR_DIV_MS;/);
    assert.match(ANIM, /const grSpan = burst \? \(burstWinMs < 1000 \? `\$\{burstWinMs\} ms` :/);
  });
});

// Owner 2026-12-03: "why does attack time change GR?" → "Yes, do that": the FULL GR line on the GR graph is the depth
// THRESH and RATIO call for; ATTACK never moves it — ATTACK is how fast GR gets there (rule 59 truth sheet).
describe('19. the GR graph has no FULL GR line; ATTACK is a speed', () => {
  it('NO FULL GR LINE on the GR graph, and no card for it (owner 2026-12-04: RATIO moved "the threshold line"; "Remove the line")', () => {
    // It was a dashed line in THRESH's own color and dashes at the depth THRESH and RATIO call for: it read as a
    // threshold on the GR graph, and its card explained the screen as if it were a compressor concept.
    assert.doesNotMatch(ANIM, /fullGrPath|fullGrDb|fullGrY/);
    assert.doesNotMatch(code('src/screens/lab/fxAnim.tsx'), /FULL GR/);
    for (const f of ['src/screens/lab/walks/compressionWalk.ts', 'src/screens/lab/fxLabConfigs.tsx', 'src/screens/lab/compressionScreenGuides.ts']) assert.doesNotMatch(code(f), /FULL GR/, f);
    assert.doesNotMatch(JSON.stringify(LAB_LESSONS.compression), /FULL GR/);
    // What is left is a compressor's GR display: the 0 dB line, the dB scale, the dip.
    assert.match(ANIM, /<SkLine p1=\{\{ x: gx0, y: COMP_GR_Y0 \}\} p2=\{\{ x: gx1, y: COMP_GR_Y0 \}\} color=\{GR_ZERO_COLOR\}/);
  });
  it('the words say ATTACK begins once the sound is over THRESH and is a speed; at 50 ms PUNCH the loud start gets through', () => {
    // "most of it gets through" was false (the loud start lasts 40 ms, longer than the 25 ms ATTACK): it gets
    // through before it is FULLY turned down. The owner's words: "attack time BEGINS then".
    assert.equal(step('compression.attack').why, 'The ATTACK time begins when the sound goes over THRESH. It sets how fast the compressor turns the sound down. At ATTACK 50 ms, the loud start gets through before it is turned down. On a drum, that strong start is called punch.');
    assert.doesNotMatch(step('compression.attack').why, /most of it/);
    assert.equal(step('compression.attack').notice, 'At ATTACK 50 ms PUNCH, the loud start is shown tall on OUT: it sounds loud before compression begins. At ATTACK 0.5 ms FAST, the loud start is shown small on OUT: it is compressed almost immediately.');
    // the numbers of the old 50 ms burst are gone from every learner line
    for (const t of [...walk.tour.map((c) => c.line), ...(LAB_LESSONS.compression.steps ?? []).flatMap((s: { do: string; notice: string; why: string }) => [s.do, s.notice, s.why])]) assert.doesNotMatch(t, /14\.6|12\.7|8\.1/, t);
  });
});

// Owner 2026-12-03: "GR display should alwasy follow attack-{hold if any}- release settings. This will be the same for
// the gate, the limiter, etc..." (rulebook 63). The compressor has no HOLD. Its GR graph, GR meter and OUT are drawn
// from ONE profile (compBurstGrProfile); here that profile is held to the two settings, ms by ms.
describe('20. the GR display follows ATTACK and RELEASE (rule 63)', () => {
  const lift = (name: string): string => {
    const m = ANIM.match(new RegExp(`function ${name}\\([\\s\\S]*?\\n\\}\\n`));
    assert.ok(m, `${name} not found`);
    return m[0].replace(/\): (number|number\[\]) \{/, ') {').replace(/: number(?=[,)])/g, '').replace(/: number\[\](?=[,)])/g, '').replace(/(const|let) (\w+): number\[\] =/g, '$1 $2 =');
  };
  const M = new Function(
    [
      'const DYN_PEAK_DB = -20, BURST_ON_MS = 800, BURST_PERIOD_MS = 3000;',
      'const PING_PEAK = Math.pow(10, DYN_PEAK_DB / 20);',
      'const NOTE_FADE_IN_MS = 10, NOTE_STEP_MS = 15, NOTE_DROP_AT = 25, NOTE_HOLD_AT = 40, NOTE_FADE_AT = 500, NOTE_HELD_DB = -28, NOTE_DROP_STEP_DB = -8, NOTE_FADE_STEP_DB = -1.7;',
      ...['dynGrDb', 'noteStepped', 'burstEnv', 'compBurstGrProfile'].map(lift),
      'return { prof: compBurstGrProfile };',
    ].join('\n'),
  )() as { prof: (thr: number, ratio: number, atk: number, rel: number) => number[] };
  const SETTINGS: [number, number][] = [];
  for (const a of [0.5, 5, 50, 100]) for (const r of [30, 120, 500]) SETTINGS.push([a, r]);
  it('it never deepens faster than ATTACK allows, and never climbs back faster than RELEASE allows, at every SPEED setting', () => {
    for (const [atk, rel] of SETTINGS) {
      const p = M.prof(-40, 4, atk, rel);
      const aAtk = 1 - Math.exp(-1 / atk);
      const aRel = 1 - Math.exp(-1 / rel);
      for (let m = 1; m < p.length; m++) {
        const d = p[m] - p[m - 1];
        // toward FULL GR (15 dB) at most: one ATTACK step of what is left
        if (d > 0) assert.ok(d <= aAtk * (15 - p[m - 1]) + 1e-9, `ATTACK ${atk}: +${d.toFixed(3)} dB in 1 ms at ${m} ms`);
        // toward 0 dB at most: one RELEASE step of what is there
        else assert.ok(-d <= aRel * p[m - 1] + 1e-9, `RELEASE ${rel}: ${d.toFixed(3)} dB in 1 ms at ${m} ms`);
      }
    }
  });
  it('after the note fades under THRESH the climb back is the RELEASE setting itself: one RELEASE time later, 37% of the GR is left', () => {
    for (const [atk, rel] of SETTINGS) {
      const p = M.prof(-40, 4, atk, rel);
      const from = 620; // the fade crosses THRESH −40 dB about 606 ms in: nothing is called for after that
      assert.ok(Math.abs(p[from + rel] / p[from] - Math.exp(-1)) < 0.01, `ATTACK ${atk} / RELEASE ${rel}: ${(p[from + rel] / p[from]).toFixed(3)}`);
    }
  });
  it('the drop is the ATTACK setting: a faster ATTACK is at least as deep, ms for ms, through the loud start', () => {
    for (let m = 0; m < 25; m++) {
      const g = [0.5, 5, 50, 100].map((a) => M.prof(-40, 4, a, 30)[m]);
      for (let i = 1; i < g.length; i++) assert.ok(g[i] <= g[i - 1] + 1e-9, `${m} ms: ${g}`);
    }
    // a slow ATTACK is still deepening on the held part, long after the loud start
    const slow = M.prof(-40, 4, 100, 500);
    const peakAt = slow.indexOf(Math.max(...slow));
    assert.ok(peakAt > 100 && peakAt < 560, String(peakAt));
  });
  it('ONE profile draws the GR graph, the GR meter and OUT, so all three follow the same two settings', () => {
    assert.match(ANIM, /compBurstGrProfile\(thrG\.value, ratG\.value, atkG\.value, relG\.value\)/);
    assert.match(ANIM, /const d = burstGrAt\(prof, b0, b0 \+ cw \/ sPx\);/, 'the GR graph');
    assert.match(ANIM, /return t < 0 \? 0 : burstGrAt\(burstProf\.value, t, t \+ 1\);/, 'the GR meter');
    assert.match(ANIM, /compNoteStill\(p, outX0, outX1, sPx, A, mid, burstProf\.value, mkG\.value\);/, 'OUT');
    assert.match(read('docs/walkthrough/CALLOUT_RULEBOOK.md'), /63\. \*\*The GR display always follows the ATTACK, HOLD \(if any\) and RELEASE settings\.\*\*/);
  });
});

// Owner 2026-12-03: "that way the 50 ms PUNCH setting shows the transient pass above and then compress the signal
// after it .... that compression technique. Review all compressor common techniques so you remember what we are
// doing and displaying". The table is in the rulebook (rule 59); each row is held here to the lab's own numbers.
describe('21. the compressor techniques the display must be able to show', async () => {
  const { compBurstGrPeakDb: gr, compBurstOutPeakDb: outPk, compBurstHeldGrDb: held, compBurstGrBackMs: back, compFullGrDb, COMP_NOTE_PEAK_DB: PEAK, COMP_NOTE_HELD_DB: BODY } = await import('../src/screens/lab/compBurstGr.ts');
  /** The held part as it comes out (dBFS). */
  const outBody = (thr: number, r: number, a: number, rel: number, mk = 0) => BODY - held(thr, r, a, rel) + mk;
  it('the note is a transient and a body: the loud start 8 dB over the held part, both over THRESH −40 dB', () => {
    assert.equal(PEAK - BODY, 8);
    assert.ok(BODY > -40 && PEAK > -40);
  });
  it('PEAK CONTROL (0.5 ms FAST): the loud start is caught; OUT is nearly flat', () => {
    const pk = outPk(-40, 4, 0.5, 30);
    assert.ok(PEAK - pk > 14, `the loud start comes out ${(PEAK - pk).toFixed(1)} dB lower`);
    assert.ok(pk - outBody(-40, 4, 0.5, 30) < 3, 'the loud start stands under 3 dB over the held part (it went in 8 dB over)');
  });
  it('PUNCH (50 ms PUNCH): the loud start passes nearly whole and the held part after it is turned down; the gap between them grows', () => {
    const pk = outPk(-40, 4, 25, 30);
    assert.ok(PEAK - pk < 4, `the loud start loses only ${(PEAK - pk).toFixed(1)} dB`);
    assert.ok(Math.abs(held(-40, 4, 25, 30) - 9) < 0.1, 'the held part gets what its level calls for: 12 dB over at 4:1 = 9 dB');
    assert.ok(pk - outBody(-40, 4, 25, 30) > 13, 'the loud start stands over 13 dB above the held part (it went in 8 dB over)');
    // the loud start comes out about 11 dB louder than at FAST
    assert.equal(Math.round(pk - outPk(-40, 4, 0.5, 30)), 11);
  });
  it('MORE SUSTAIN (FAST, RELEASE 30, MAKEUP up): the held part ends up louder against the peak than it went in', () => {
    const mk = 12;
    const gapOut = outPk(-40, 4, 0.5, 30, mk) - outBody(-40, 4, 0.5, 30, mk);
    assert.ok(gapOut < (PEAK - BODY) / 3, `peak to held part: ${gapOut.toFixed(1)} dB out, 8 dB in`);
    assert.ok(outBody(-40, 4, 0.5, 30, mk) > BODY, 'with MAKEUP the held part comes out louder than it went in');
  });
  it('LIMITING (20:1, FAST): OUT sits just over THRESH, almost a wall', () => {
    assert.ok(outPk(-40, 20, 0.5, 30) - -40 < 1.5 && outPk(-40, 20, 0.5, 30) > -40);
    assert.ok(outBody(-40, 20, 0.5, 30) - -40 < 1 && outBody(-40, 20, 0.5, 30) > -40);
  });
  it('GENTLE LEVELLING (2:1, low THRESH): a little GR on the whole note', () => {
    assert.ok(Math.abs(gr(-40, 2, 0.5, 30) - 10) < 0.1 && Math.abs(held(-40, 2, 0.5, 30) - 6) < 0.1);
  });
  it('PEAKS ONLY (THRESH between the held part and the peak): only the loud start is turned down', () => {
    assert.ok(gr(-25, 4, 0.5, 30) > 3.5 && held(-25, 4, 0.5, 30) < 0.01, 'the walk’s THRESH card: at −25 dB only the loud start goes over it');
    assert.ok(gr(-22, 4, 0.5, 30) > 1 && held(-22, 4, 0.5, 30) < 0.01);
  });
  it('SLOW RELEASE (500 ms): the GR stays down after the loud start and long into the fade; 30 ms lets go at once', () => {
    assert.ok(held(-40, 4, 0.5, 500) - held(-40, 4, 0.5, 30) > 2);
    assert.ok(back(-40, 4, 0.5, 500) - back(-40, 4, 0.5, 30) > 1200);
  });
  it('SLOW ATTACK (100 ms): the loud start passes whole, and the held part comes out loud and sinks; the rulebook says the settings must look as different as they are', () => {
    assert.ok(PEAK - outPk(-40, 4, 100, 30) < 1.5, 'the loud start loses about 1 dB');
    assert.match(read('docs/walkthrough/CALLOUT_RULEBOOK.md'), /THE ATTACK SETTINGS MUST LOOK AS DIFFERENT AS THEY ARE: 100 ms is four times 25 ms/);
    assert.match(COMP, /label: '100 ms', value: 100, blurb: 'Slow: the loud start gets through, and the held part comes out loud at first\. Then it is turned down little by little, over about 0\.2 seconds\.'/);
  });
  it('LEVEL MATCHING (MAKEUP): OUT louder by exactly MAKEUP; GR unchanged', () => {
    assert.ok(Math.abs(outPk(-40, 4, 0.5, 30, 6) - outPk(-40, 4, 0.5, 30) - 6) < 1e-9);
    assert.ok(Math.abs(compFullGrDb(-40, 4) - 15) < 1e-9);
  });
  it('the table is in the rulebook, with the owner’s words', () => {
    const rb = read('docs/walkthrough/CALLOUT_RULEBOOK.md');
    assert.match(rb, /\*\*Compressor techniques the display must be able to show\*\*/);
    for (const t of ['PEAK CONTROL', 'PUNCH', 'MORE SUSTAIN', 'LIMITING', 'GENTLE LEVELLING', 'PEAKS ONLY', 'SLOW RELEASE', 'LEVEL MATCHING']) assert.ok(rb.includes(`- ${t}:`), t);
    assert.match(rb, /THE TRIGGER: nothing is turned down until the sound goes over THRESH/);
    assert.match(rb, /attack time BEGINS then, once the threshold is passed/);
  });
});
