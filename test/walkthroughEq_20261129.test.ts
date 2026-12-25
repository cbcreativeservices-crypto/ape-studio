/**
 * Guided walkthrough — WAVE 1 batch B, the EQUALIZER lab's EXPLORE walk
 * (src/screens/lab/walks/eqWalk.ts), pinned to the builder guide's Part 2H,
 * its batch-B addendum and docs/walkthrough/CALLOUT_RULEBOOK.md, on the
 * approved Reverb and Flanger walks.
 *
 *   0. the page, read from the source (fxLabConfigs eqConfig): the controls,
 *      their walk names, the readouts, every value each can reach;
 *   1. content: the Try steps are content.ts's EQ steps word for word; every
 *      anchor is real; every done value is a real chip value or inside the
 *      slider; the settings a DO names are its done targets;
 *   2. budgets and wording; the display spots the drawing registers itself
 *      (eq.wave, eq.in, eq.out, eq.graph, eq.center: no glass fractions);
 *   3. H7 / rule 16: one card per control in dock order, each slider key and
 *      its slider ONE card (FREQ, GAIN, Q), no two cards in a row asking the
 *      same thing;
 *   4. rule 6: control → readout → the part of the display it changes;
 *   5. rule 27: every short form written out where it first appears
 *      (Q = quality factor, the band's width; dB = decibels);
 *   6. rule 20: tap targets, in the words' order, real anchors; the pulse order;
 *   7. rule 13: every quoted setting is a label drawn on the page, exactly
 *      (the GAIN slider prints a minus sign, "−6 dB"; Q prints "Q 8.0 NARROW");
 *   8. rules 15 / 29 / 31: what each NOTICE needs, asked first as "First, …";
 *   9. rule 19: the done lines;
 *  10. the whole walk, run start to end as a newcomer would, with the slider
 *      judged on release (rule 28), the sequences in order and the listening
 *      steps waiting on NEXT;
 *  11. rule 10: the card never covers what it points at, at 375x667 and
 *      375x812 (the page measured in the preview, 2026-11-30);
 *  12. the owner-approved content.ts rewrites (2026-11-30, and the rule-35 /
 *      slider rework of 2026-12-01), pinned so the words and the wiring
 *      change together;
 *  13. the opening card calms (rule 2);
 *  14. the builder checklist of 2026-12-05 on the approved guide: the Hz card,
 *      step 5's cutoff near 1 kHz, and the numbers in the walk's header re-run
 *      from the drawing's own math (the TYPE card and the graph are in 11).
 *
 * wording updated 2026-12-24, text audit
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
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

const { EQ_WALK } = await import('../src/screens/lab/walks/eqWalk.ts');
const { fxWalkFor } = await import('../src/screens/lab/fxWalks.ts');
const { LAB_LESSONS } = await import('../src/features/lab/guidedLessons/content.ts');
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
const LST = await import('../src/screens/lab/rack/laneStep.ts');

assert.ok(EQ_WALK, 'the EQ walk is defined');
const walk = EQ_WALK!;
type Walk = NonNullable<typeof EQ_WALK>;
type Step = Walk['steps'][number];
type Rule = NonNullable<Step['done']>;
const lower = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
const asList = <X,>(a: X | X[] | undefined): X[] => (a == null ? [] : Array.isArray(a) ? a : [a]);
const step = (id: string) => walk.steps.find((s) => s.id === id)!;

const CONFIGS = code('src/screens/lab/fxLabConfigs.tsx');
const EQ = CONFIGS.slice(CONFIGS.indexOf('const eqConfig: FxLabConfig = {'), CONFIGS.indexOf('export const EqLabScreen'));

/** EQ_BAND_TYPES (modules/ape-dsp/index.ts). */
const TYPE = { peak: 1, lowShelf: 2, highShelf: 3, lowPass: 4, highPass: 5 } as const;
/** The page's values as a newcomer finds them (the config's `initial`s, PINK NOISE). */
const START = { playing: false, source: 'pink', tempo: 0, freq: 1000, type: TYPE.peak, gain: 6, q: 1.4 };
/** What each control can reach, read from the source (section 0 pins it). */
const REACH: Record<string, { min: number; max: number } | number[]> = {
  freq: { min: 100, max: 8000 },
  type: [1, 2, 3, 4, 5],
  gain: { min: -12, max: 12 },
  q: { min: 0.7, max: 8 },
};
/** The sliders (owner 2026-12-01: GAIN and Q got their own). */
const SLIDERS = ['freq', 'gain', 'q'];
/** What the GAIN and Q sliders print (fxLabConfigs eqConfig format; section 0 pins it). */
const gainSays = (v: number) => `${v > 0 ? '+' : ''}${String(Number.isInteger(v) ? v : v.toFixed(1)).replace('-', '−')} dB`;
const qWord = (v: number) => (v < 1.4 ? 'WIDE' : v < 4 ? 'MEDIUM' : 'NARROW');
const qSays = (v: number) => `Q ${v.toFixed(1)} ${qWord(v)}`;
/** The spots the EQ drawing registers by name (fxAnim EqFlow useGuideRegion). */
const ANIM = code('src/screens/lab/fxAnim.tsx');
const EQ_SPOTS = [...ANIM.matchAll(/useGuideRegion\('(eq\.[a-z]+)'/g)].map((m) => m[1]);
/** The dock, in order, by walk name. */
const DOCK = ['freq', 'type', 'gain', 'q', 'src'];
const BEZEL = ['type', 'freq', 'gain', 'q'];
const SOURCES = ['pink', 'sine', 'white'];

describe('0. the page, read from the source', () => {
  it('the EQ controls by walk name, the dock, the readouts (FxLabScreen fxWalkName, BezelReadouts cellName)', () => {
    const params = [...EQ.matchAll(/label: '([^']+)'(?:, short: '([^']+)')?, paramId: EQ_/g)].map((m) => lower(m[2] ?? m[1]));
    assert.deepEqual(params, ['freq', 'type', 'gain', 'q']);
    assert.doesNotMatch(EQ, /dockGroups/, 'no group keys: every control is its own key');
    // Owner 2026-12-01: GAIN and Q got their own sliders. FREQ, GAIN and Q share
    // one lane (the key picks which); FREQ, the first, holds it as the page opens.
    assert.equal((EQ.match(/fader: \{/g) ?? []).length, 3, 'FREQ, GAIN and Q are sliders');
    assert.match(code('src/screens/lab/FxLabScreen.tsx'), /const faderParam = config\.params\.find\(\(p\) => p\.fader\);/);
    assert.match(EQ, /\{ k: 'TYPE', paramId: EQ_TYPE[^}]*\},\s*\{ k: 'FREQ', paramId: EQ_FREQ[^}]*\},\s*\{ k: 'GAIN', paramId: EQ_GAIN[^}]*\},\s*\{ k: 'Q', paramId: EQ_Q/);
    assert.match(code('src/screens/lab/rack/BezelReadouts.tsx'), /const cellName = it\.k\.toLowerCase\(\)\.replace\(\/\[\^a-z0-9\]\+\/g, ''\);/);
  });
  it('every value a control reaches, as the walk relies on it', () => {
    assert.match(EQ, /fader: \{\s*min: 100, max: 8000, log: true, snap: Math\.round,/);
    assert.match(EQ, /initial: 1000,/);
    assert.match(EQ, /\{ label: 'PEAK \(BELL\)', value: EQ_BAND_TYPES\.peak,[\s\S]*\{ label: 'LOW SHELF', value: EQ_BAND_TYPES\.lowShelf,[\s\S]*\{ label: 'HIGH SHELF', value: EQ_BAND_TYPES\.highShelf,[\s\S]*\{ label: 'HIGH-PASS', value: EQ_BAND_TYPES\.highPass,[\s\S]*\{ label: 'LOW-PASS', value: EQ_BAND_TYPES\.lowPass,[\s\S]*initial: EQ_BAND_TYPES\.peak,/);
    assert.match(EQ, /initial: 6,\s*fader: \{\s*min: -12, max: 12, snap: \(v\) => Math\.round\(v \* 2\) \/ 2,\s*format: \(v\) => `\$\{v > 0 \? '\+' : ''\}\$\{minusSign\(Number\.isInteger\(v\) \? v : v\.toFixed\(1\)\)\} dB`,/);
    assert.match(EQ, /initial: 1\.4,\s*fader: \{\s*min: 0\.7, max: 8, log: true, snap: \(v\) => Math\.round\(v \* 10\) \/ 10,\s*format: \(v\) => `Q \$\{v\.toFixed\(1\)\} \$\{eqQWord\(v\)\}`,/);
    // D75: the Q readout shows its number beside its word.
    assert.match(CONFIGS, /return q < 1\.4 \? 'WIDE' : q < 4 \? 'MEDIUM' : 'NARROW';/);
    assert.deepEqual([gainSays(-6), gainSays(6), gainSays(0.5), qSays(8), qSays(0.7), qSays(1.4)], ['−6 dB', '+6 dB', '+0.5 dB', 'Q 8.0 NARROW', 'Q 0.7 WIDE', 'Q 1.4 MEDIUM']);
    assert.match(EQ, /sources: \[SRC_PINK, srcSine\(440\), SRC_WHITE\],/);
    const dsp = read('modules/ape-dsp/index.ts');
    assert.match(dsp, /export const EQ_BAND_TYPES = \{\s*off: 0,\s*peak: 1,\s*lowShelf: 2,\s*highShelf: 3,\s*lowPass: 4,\s*highPass: 5,/);
  });
  it('a pass filter LOCKS GAIN (and the high-pass Q): such a key opens no row of settings', () => {
    assert.match(EQ, /if \(id === EQ_GAIN && pass\) return 'a pass filter has no gain/);
    assert.match(EQ, /if \(id === EQ_Q && v\[EQ_TYPE\] === EQ_BAND_TYPES\.highPass\) return/);
    const rack = code('src/screens/lab/rack/RackUnit.tsx');
    assert.match(rack, /if \(p\.kind === 'options' && p\.locked\) \{[\s\S]*?value=\{p\.lockedValue \?\? 'LOCKED'\}[\s\S]*?onPress=\{\(\) => setLockedNoteId/);
    // GAIN and Q are sliders: a LOCKED slider key reads LOCKED and never takes the lane.
    assert.match(rack, /const faders = useMemo\(\(\) => params\.filter\(\(p\): p is Extract<DockParam, \{ kind: 'fader' \}> => p\.kind === 'fader' && !p\.locked\), \[params\]\);/);
    assert.match(code('src/screens/lab/FxLabScreen.tsx'), /kind: 'fader',\s*id: String\(p\.paramId\),[\s\S]*?locked: ignored\(p\.paramId\) \?\? quiet\(p\.paramId\)\?\.why,/);
  });
  it('the walk is the EQ lab’s (registered in fxWalks.ts)', () => {
    assert.equal(fxWalkFor('eq'), walk);
    assert.equal(walk.id, 'eq.explore');
    assert.equal(walk.title, 'EQUALIZER LAB');
  });
});

/** Every anchor the EQ page registers. */
function validAnchors(): Set<string> {
  const s = new Set<string>(['display', 'readouts', 'dock', 'lane', 'tray', 'play']);
  for (const k of DOCK) {
    s.add(`key:${k}`);
    s.add(`lane:${k}`);
  }
  for (const b of BEZEL) s.add(`bezel:${b}`);
  // The display's own spots, registered by the drawing (no glass fractions).
  for (const g of EQ_SPOTS) s.add(g);
  const screen = code('src/screens/lab/FxLabScreen.tsx');
  for (const m of screen.matchAll(/<WalkAnchor id="(well:[A-Za-z]+)"/g)) s.add(m[1]);
  return s;
}
/** …plus what a tap target may name: each options tray's choices, the big button, the ⓘ. */
function tapAnchors(): Set<string> {
  const s = validAnchors();
  // Rows of settings: TYPE and SOURCE only (GAIN and Q are sliders now).
  for (const k of ['type', 'src']) s.add(`chip:${k}`);
  s.add('guideMe');
  s.add('info');
  return s;
}

describe('1. content (Part 2D)', () => {
  const src = LAB_LESSONS.eq.steps ?? [];
  it('the Try steps are content.ts’s EQ steps, word for word, each with its own id', () => {
    assert.equal(walk.steps.length, src.length);
    assert.equal(walk.steps.length, 5);
    walk.steps.forEach((s: Step, i: number) => {
      assert.equal(s.do, src[i].walkDo ?? src[i].do);
      assert.equal(s.notice, src[i].notice);
      assert.equal(s.why, src[i].why);
      assert.equal(!!s.needsSound, !!src[i].needsSound, s.id);
    });
    const ids = walk.steps.map((s: Step) => s.id);
    assert.deepEqual(ids, ['eq.narrow', 'eq.listen', 'eq.sweep', 'eq.boostcut', 'eq.highpass']);
    assert.equal(new Set(ids).size, ids.length);
  });
  it('every anchor names a real key, readout or spot on this page', () => {
    const ok = validAnchors();
    for (const s of walk.steps) for (const a of [...asList(s.anchor), ...asList(s.noticeAnchor)]) assert.ok(ok.has(a), `${s.id}: ${a}`);
    for (const c of walk.tour) for (const a of [...asList(c.anchor), ...(c.introduces ?? [])]) assert.ok(ok.has(a), `${c.id}: ${a}`);
    for (const a of walk.introduces) assert.ok(ok.has(a), a);
  });
  it('every DO step has a done rule; every target is a real choice or inside its slider; "near" only on a slider', () => {
    const rules = [...walk.steps.flatMap((s) => [F.stepRule(s) as Rule, ...(s.keep ?? []).map((k) => k.rule)])];
    for (const s of walk.steps) assert.ok(s.done, `${s.id}: a DO with no done rule`);
    for (const rule of rules) {
      for (const r of E.ruleLeaves(rule)) {
        if ('state' in r) {
          assert.ok(['playing', 'source'].includes(r.state), r.state);
          if (r.state === 'source') assert.ok(SOURCES.includes(String(r.eq)), String(r.eq));
          continue;
        }
        assert.ok('param' in r, 'unknown rule');
        const reach = REACH[r.param];
        assert.ok(reach, `${r.param} is not a control on this page`);
        const vals = (['eq', 'near', 'min', 'max', 'show'] as const).map((k) => (r as Record<string, unknown>)[k]).filter((v): v is number => typeof v === 'number');
        for (const v of vals) {
          if (Array.isArray(reach)) {
            if ('eq' in r || ('show' in r && (r as { show?: number }).show === v)) assert.ok(reach.includes(v), `${r.param} ${v} is not a choice`);
            else assert.ok(v >= Math.min(...reach) && v <= Math.max(...reach), `${r.param} ${v} outside the choices`);
          } else assert.ok(v >= reach.min && v <= reach.max, `${r.param} ${v} outside ${reach.min}–${reach.max}`);
        }
        if ('near' in r) assert.ok(SLIDERS.includes(r.param), '"near" is for a slider; a choice key is exact (rule 18)');
      }
    }
  });
  it('the slider ends are reachable a hair inside ±4 % (hold − / + lands on 100 Hz and 8,000 Hz; a drag to the end clamps there)', () => {
    const seq = E.ruleLeaves(step('eq.sweep').done as Rule).filter((r: Rule) => 'param' in r && r.param === 'freq');
    assert.deepEqual(seq, [{ param: 'freq', max: 104, show: 100 }, { param: 'freq', min: 7700, show: 8000 }]);
    assert.ok(104 <= 100 * 1.04 + 1e-9 && 7700 >= 8000 * 0.96 - 1e-9, 'inside the house ±4 %');
  });
  it('the Q and GAIN targets: the house ±4 %, landed on by a drag, the − / + keys or a hold (laneStep)', () => {
    const q = (id: string) => E.ruleLeaves(step(id).done as Rule).filter((r: Rule) => 'param' in r && r.param === 'q');
    const NARROW = { param: 'q', min: 7.7, show: 8 };
    const WIDE = { param: 'q', max: 0.72, show: 0.7 };
    assert.deepEqual(q('eq.narrow'), [NARROW]);
    assert.deepEqual(q('eq.listen'), [NARROW, WIDE]);
    // Q snaps to 0.1: 7.7 is the lowest step inside 8 − 4 %; no step sits between 0.7 and 0.73.
    assert.ok(7.7 >= 8 * 0.96 - 1e-9 && 7.6 < 8 * 0.96, 'Q 7.7 to 8.0 count at the top');
    assert.ok(0.72 <= 0.7 * 1.04 + 1e-9 && 0.8 > 0.72, 'only Q 0.7 counts at the bottom');
    // GAIN snaps to 0.5 dB: ±4 % of 6 dB is exactly the +6 dB and −6 dB the readout prints.
    const g = E.ruleLeaves(step('eq.boostcut').done as Rule) as { param: string; near: number }[];
    assert.deepEqual(g, [{ param: 'gain', near: 6 }, { param: 'gain', near: -6 }]);
    for (const leaf of g) {
      const [lo, hi] = E.nearBand(leaf);
      const hits = Array.from({ length: 49 }, (_, i) => -12 + i * 0.5).filter((v) => v >= lo - 1e-9 && v <= hi + 1e-9);
      assert.deepEqual(hits, [leaf.near], `GAIN ${leaf.near}: one 0.5 dB step counts, the one the readout prints`);
    }
    // The lane's − / + step to the next value the readout shows (laneStep): tapping
    // from where each step starts lands ON every target, never past it.
    assert.match(code('src/screens/lab/FxLabScreen.tsx'), /format: \(pos\) => s\.format\(faderVal\(s, pos\)\),/);
    const val = (s: { min: number; max: number; log?: boolean; snap: (v: number) => number }, p: number) => s.snap(s.log ? s.min * Math.pow(s.max / s.min, p) : s.min + (s.max - s.min) * p);
    const pos = (s: { min: number; max: number; log?: boolean }, v: number) => (s.log ? Math.log(v / s.min) / Math.log(s.max / s.min) : (v - s.min) / (s.max - s.min));
    const GAIN = { min: -12, max: 12, snap: (v: number) => Math.round(v * 2) / 2, say: gainSays };
    const Q = { min: 0.7, max: 8, log: true, snap: (v: number) => Math.round(v * 10) / 10, say: qSays };
    const taps = (s: typeof GAIN | typeof Q, from: number, dir: -1 | 1, n: number) => {
      const seen: number[] = [];
      let v = from;
      for (let i = 0; i < n; i++) {
        v = val(s, LST.laneStepValue(pos(s, v), dir, (p: number) => s.say(val(s, p))));
        seen.push(v);
      }
      return seen;
    };
    assert.ok(taps(GAIN, 6, -1, 24).includes(-6), 'GAIN − from +6 dB passes through −6 dB');
    assert.ok(taps(GAIN, -6, 1, 24).includes(6), 'GAIN + from −6 dB passes through +6 dB');
    assert.ok(taps(Q, 1.4, 1, 80).includes(8), 'Q + from 1.4 reaches 8.0');
    assert.ok(taps(Q, 8, -1, 80).includes(0.7), 'Q − from 8.0 reaches 0.7');
  });
  it('the settings a DO names are its done targets (Q 8.0 NARROW, PINK NOISE, Q 0.7 WIDE, +6 dB and −6 dB, HIGH-PASS)', () => {
    const targets = (s: Step) => E.ruleLeaves(s.done as Rule).flatMap((r: Rule) => (['eq', 'near', 'show'] as const).map((k) => (r as Record<string, unknown>)[k]));
    const has = (id: string, v: unknown) => targets(step(id)).some((t: unknown) => t === v);
    assert.ok(has('eq.narrow', 8) && has('eq.narrow', TYPE.peak));
    assert.ok(has('eq.listen', 'pink') && has('eq.listen', 8) && has('eq.listen', 0.7));
    assert.ok(has('eq.sweep', 100) && has('eq.sweep', 8000));
    assert.ok(has('eq.boostcut', 6) && has('eq.boostcut', -6));
    assert.ok(has('eq.highpass', TYPE.highPass));
  });
  it('the listening steps (2, 3, 4) wait on NEXT; the others count on what the student does (rule 18)', () => {
    assert.deepEqual(walk.steps.map((s) => !!s.needsSound), [false, true, true, true, false]);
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
    const all = [walk.walkIntro!.learn, walk.walkIntro!.next, ...walk.tour.map((c) => c.line), walk.freePlay, ...walk.steps.flatMap((s) => [s.doneLine ?? '', ...(s.requires ?? []).map((r) => r.restore), ...(s.keep ?? []).map((k) => k.hint)]), ...walk.tour.flatMap((c) => (c.requires ?? []).map((r) => r.restore))];
    for (const t of all) {
      assert.doesNotMatch(t, /\b\d+\s+of\s+\d+\b/, t);
      assert.doesNotMatch(t, /\byour\b/i, t);
      assert.doesNotMatch(t, /\bcolour|\bgrey\b|\bcentre|\bbehaviour|\bmetre\b/i, t);
      assert.doesNotMatch(t, /\brecommend/i, t);
      assert.doesNotMatch(t, /\badjust\b|\bplay with\b/i, t);
    }
  });
  it('RATCHET: the display spots are the drawing’s own (no glass fractions, which broke on wide screens): wave, IN and OUT either side of the green EQ bar, the graph, the column round the center-frequency dot', () => {
    assert.equal(walk.glass, undefined, 'no glass boxes: the drawing says where its parts are');
    assert.deepEqual(EQ_SPOTS, ['eq.wave', 'eq.in', 'eq.out', 'eq.graph', 'eq.center']);
    for (const a of [...walk.tour.flatMap((c) => [...asList(c.anchor), ...(c.hide ?? [])]), ...walk.steps.flatMap((s) => [...asList(s.anchor), ...asList(s.noticeAnchor)])]) {
      assert.ok(!a.startsWith('glass:'), a);
      if (/^eq\./.test(a)) assert.ok(EQ_SPOTS.includes(a), a);
    }
    // Each spot is a View laid over its own part (fxAnim EqFlow), in the drawing's
    // own units times the stage text scale, so it follows the drawing at any size.
    const eq = ANIM.slice(ANIM.indexOf('function EqFlow('));
    assert.match(eq, /<View ref=\{waveRef\} collapsable=\{false\}>\s*<FlowScene w=\{w\} h=\{hw\} label=\{label\}>/, 'eq.wave: the wave box');
    assert.match(eq, /<View ref=\{inRef\}[^>]*style=\{\{ position: 'absolute', left: 0, top: 0, width: \(stageX - 8\) \* ts, height: hw \* ts \}\}/, 'eq.in: left of the bar');
    assert.match(eq, /<View ref=\{outRef\}[^>]*style=\{\{ position: 'absolute', left: \(stageX \+ 8\) \* ts, top: 0, width: \(w - stageX - 8\) \* ts, height: hw \* ts \}\}/, 'eq.out: right of the bar');
    assert.match(eq, /<View ref=\{graphRef\} collapsable=\{false\} style=\{\{ width: w \* ts, height: sh \* ts/, 'eq.graph: the whole strip');
    assert.match(eq, /<View ref=\{centerRef\}[^>]*style=\{\{ position: 'absolute', left: \(dotX - 11\) \* ts, top: EQ_PT \* ts, width: 22 \* ts, height: \(pb - EQ_PT\) \* ts \}\}/, 'eq.center: round the dot');
    // The dot is the band's center frequency (its cutoff on a pass filter).
    assert.match(eq, /const centerHz = bands\.length === 1 \? bands\[0\]\.freq : EQ_TONE_HZ;/);
    assert.match(eq, /const dotX = eqCurveX\(centerHz, x0, x1\);/);
    // A free-form dotted id resolves to its own measured region (spots.ts).
    assert.deepEqual(SP.resolveAnchor('eq.graph', 'freq', undefined), { key: 'eq.graph', region: 'eq.graph', hard: false });
    const fx = read('src/screens/lab/fxAnim.tsx');
    assert.match(fx, /const FLOW_H = 118;/);
    assert.match(fx, /const STAGE_FRAC = 0\.42;/);
    assert.match(fx, /const EQ_TONE_HZ = 1000;/);
    assert.match(fx, /const EQ_STRIP_H = 92;\s*const EQ_STRIP_GAP = 3;/);
    assert.match(fx, /const EQ_GUT = 58;\s*const EQ_PT = 17;\s*const EQ_PB = 60;/);
    assert.match(fx, /const x0 = EQ_GUT;\s*const x1 = w - 12;/);
  });
});

describe('3. H7 and rule 16: one card per control, in dock order, never the same action twice in a row', () => {
  /** The on-screen word a card must name for an anchor. */
  const word = (a: string) => {
    if (a === 'display') return /display/i;
    if (a === 'play') return /play button/;
    const name = a.slice(a.indexOf(':') + 1);
    const label = ({ freq: 'FREQ', type: 'TYPE', gain: 'GAIN', q: 'Q', src: 'SOURCE' } as Record<string, string>)[name];
    return new RegExp(`\\b${label ?? name}\\b`);
  };
  const controlOf = (a: string) => (a === 'play' ? 'play' : a.replace(/^(key|lane|chip):/, ''));
  it('every dock key, every readout and the display is on the introduces list', () => {
    const need = ['display', 'play', ...SLIDERS.map((k) => `lane:${k}`), ...BEZEL.map((b) => `bezel:${b}`), ...DOCK.map((k) => `key:${k}`)];
    for (const n of need) assert.ok(walk.introduces.includes(n as never), `${n} is not introduced`);
  });
  it('each introduced item gets its own callout: a Tour card that NAMES it', () => {
    for (const a of walk.introduces) assert.ok(walk.tour.some((c) => (c.introduces ?? []).includes(a) && word(a).test(c.line)), `${a}: no card names it`);
  });
  it('the Tour: the display, the FREQUENCY GRAPH, its Hz numbers (2026-12-05), the readouts, then one card per control in dock order, then ▶ — never one card for the whole dock', () => {
    assert.deepEqual(walk.tour.map((c) => c.id), ['display', 'graph', 'hz', 'readouts', 'freq', 'type', 'gain', 'q', 'src', 'play']);
    const cards = walk.tour.filter((c) => (c.introduces ?? []).some((a) => /^(key:|lane:|play$)/.test(a)));
    assert.deepEqual(cards.map((c) => controlOf((c.introduces ?? [])[0])), [...DOCK, 'play']);
    for (const c of walk.tour) {
      assert.ok(!asList(c.anchor).includes('dock'), `${c.id}: one card for the whole dock`);
      const controls = [...new Set((c.introduces ?? []).filter((a) => /^(key:|lane:|chip:|play$)/.test(a)).map(controlOf))];
      assert.ok(controls.length <= 1, `${c.id} introduces ${controls.length} controls`);
    }
  });
  it('RATCHET: each slider key and its slider (FREQ, GAIN, Q) are ONE card that pulses the slider; no two cards in a row ask for the same action', () => {
    for (const k of SLIDERS) {
      const cards = walk.tour.filter((c) => (c.introduces ?? []).some((a) => controlOf(a) === k));
      assert.equal(cards.length, 1, `one ${k} card`);
      assert.deepEqual([...(cards[0].introduces ?? [])].sort(), [`key:${k}`, `lane:${k}`]);
      assert.deepEqual(cards[0].tapTargets, [`lane:${k}`]);
      // FREQ is on the lane as the page opens. For GAIN and Q the card itself adds
      // "Tap GAIN first to put it on the slider." while the lane holds another
      // slider (tapTargets laneHintFor), so the line never says that tap twice.
      assert.doesNotMatch(cards[0].line, /\bTap (FREQ|GAIN|Q)\b/, `${k}: the tap is the engine's lane hint, said only while needed`);
      assert.match(cards[0].line, new RegExp(`Drag the (${k === 'freq' ? '' : `${k.toUpperCase()} `})slider`), k);
      const view = { kind: 'tour' as const, at: 1, card: cards[0], first: false };
      assert.equal(TT.laneHintFor(walk, view, 'freq', START), k === 'freq' ? null : k, `${k}: the lane hint while FREQ holds the lane`);
      assert.equal(TT.laneHintFor(walk, view, k, START), null, `${k}: no hint once it is on the slider`);
    }
    const action = (taps: string[] | undefined) => [...new Set((taps ?? []).map(controlOf))].sort().join('|');
    for (let i = 1; i < walk.tour.length; i++) {
      const a = action(walk.tour[i - 1].tapTargets);
      if (a) assert.notEqual(action(walk.tour[i].tapTargets), a, `${walk.tour[i - 1].id} → ${walk.tour[i].id}`);
    }
    for (let i = 1; i < walk.steps.length; i++) assert.notDeepEqual(walk.steps[i].done, walk.steps[i - 1].done, walk.steps[i].id);
  });
});

describe('4. rule 6: the control, its readout and the part of the display it changes', () => {
  const isControl = (a: string) => /^(key:|lane:|chip:)/.test(a) || a === 'play';
  const isWatch = (a: string) => /^(eq\.|bezel:)/.test(a) || a === 'display' || a === 'readouts';
  it('every Tour card on a control lights a watch spot; every step on a control lights a part of the display', () => {
    for (const c of walk.tour) if (asList(c.anchor).some(isControl)) assert.ok(asList(c.anchor).some(isWatch), `tour ${c.id}`);
    for (const s of walk.steps) if (asList(s.anchor).some(isControl)) assert.ok(asList(s.anchor).some((x) => /^eq\./.test(x) || x === 'display'), s.id);
  });
  it('each control card lights its control, its readout and the FREQUENCY GRAPH; SOURCE lights IN; the display card the wave alone, the graph hidden', () => {
    const anchorsOf = (id: string) => asList(walk.tour.find((c) => c.id === id)!.anchor);
    assert.deepEqual(anchorsOf('freq'), ['lane:freq', 'key:freq', 'bezel:freq', 'eq.graph']);
    assert.deepEqual(anchorsOf('type'), ['key:type', 'bezel:type', 'eq.graph']);
    assert.deepEqual(anchorsOf('gain'), ['lane:gain', 'key:gain', 'bezel:gain', 'eq.graph']);
    assert.deepEqual(anchorsOf('q'), ['lane:q', 'key:q', 'bezel:q', 'eq.graph']);
    assert.deepEqual(anchorsOf('src'), ['key:src', 'eq.in']);
    assert.deepEqual(anchorsOf('play'), ['play', 'eq.in', 'eq.out']);
    assert.deepEqual(anchorsOf('graph'), ['eq.graph']);
    const display = walk.tour.find((c) => c.id === 'display')!;
    assert.equal(display.anchor, 'eq.wave');
    assert.deepEqual(display.hide, ['eq.graph']);
    for (const c of walk.tour.slice(1)) assert.equal(c.hide, undefined, `${c.id}: hides nothing`);
  });
  it('a touch on any control lights its watch spots (touch.ts)', () => {
    assert.deepEqual(TO.watchSpots(walk, 'freq'), ['bezel:freq', 'eq.graph']);
    assert.deepEqual(TO.watchSpots(walk, 'gain'), ['bezel:gain', 'eq.graph']);
    assert.deepEqual(TO.watchSpots(walk, 'q'), ['bezel:q', 'eq.graph']);
    assert.deepEqual(TO.watchSpots(walk, TO.paramControl(walk, 'source')), ['eq.in']);
    for (const k of [...DOCK, 'play']) assert.ok(TO.watchSpots(walk, k).length > 0, k);
  });
  it('every NOTICE points at something on screen: the display, a readout or a key — never LAB NOTES (addendum)', () => {
    for (const s of walk.steps) {
      const n = asList(s.noticeAnchor ?? s.anchor);
      assert.ok(n.some((x) => isWatch(x) || /^key:/.test(x)), `${s.id}: ${n.join(', ')}`);
      assert.ok(!n.some((x) => x.startsWith('well:')) && !asList(s.anchor).some((x) => x.startsWith('well:')), `${s.id}: lights LAB NOTES, which sits under the card`);
    }
  });
  it('each NOTICE lights what it names: the thin band round the dot (1), the graph (2 to 5), the OUT wave (3), the LOCKED keys (5)', () => {
    assert.deepEqual(step('eq.narrow').noticeAnchor, ['eq.center', 'lane:q']);
    assert.deepEqual(step('eq.listen').noticeAnchor, ['eq.graph', 'lane:q']);
    assert.deepEqual(step('eq.sweep').noticeAnchor, ['eq.graph', 'eq.out']);
    assert.deepEqual(step('eq.boostcut').noticeAnchor, ['eq.graph', 'lane:gain']);
    assert.deepEqual(step('eq.highpass').noticeAnchor, ['eq.graph', 'key:gain', 'key:q']);
  });
});

describe('5. rule 27: every short form is written out the first time it appears', () => {
  const map = walk.abbreviations ?? {};
  const TOKEN: Record<string, RegExp> = {
    EQ: /\bEQ\b/,
    Hz: /\bHz\b/,
    // "1k", "1.0k" — and "20 kHz", where the walk first writes "(k = 1,000 hertz)".
    k: /\d(?:\.\d)?k\b|\d kHz\b/,
    kHz: /\bkHz\b/,
    FREQ: /\bFREQ\b/,
    Q: /\bQ\b/,
    dB: /\bdB\b/,
  };
  /** "Q (quality factor, …)", "FREQUENCY (FREQ)", "(k = 1,000 hertz)" for k and kHz. */
  const explained = (t: string, abbr: string) => t.includes(`(${map[abbr]})`) || t.includes(`${map[abbr]} (${abbr})`) || t.includes(`${abbr} = ${map[abbr]}`) || ((abbr === 'k' || abbr === 'kHz') && t.includes('(k = 1,000 hertz)'));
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
  it('the map (Q and dB as the owner asked: "Q (quality factor, the band’s width)", "dB (decibels)")', () => {
    assert.deepEqual(map, { EQ: 'EQUALIZER', Hz: 'hertz', k: '1,000 hertz', kHz: '1,000 hertz', FREQ: 'FREQUENCY', Q: 'quality factor, the band’s width', dB: 'decibels' });
    for (const a of Object.keys(map)) assert.ok(TOKEN[a], a);
  });
  it('RATCHET: in the order a student meets them, the first card using each short form writes it out; a line that can show any time always does', () => {
    for (const abbr of Object.keys(map)) {
      const first = inOrder().find((t) => TOKEN[abbr].test(t.text));
      if (first) assert.ok(explained(first.text, abbr), `${abbr} first appears on ${first.id} without (${map[abbr]})`);
    }
    for (const t of anyTime()) for (const abbr of Object.keys(map)) if (TOKEN[abbr].test(t.text)) assert.ok(explained(t.text, abbr), `${t.id}: ${abbr} not written out`);
  });
  it('Q and dB are written out on their first card: the readouts card and the GAIN card', () => {
    assert.match(walk.tour.find((c) => c.id === 'readouts')!.line, /Q \(quality factor, the band’s width\)/);
    assert.equal(inOrder().find((t) => TOKEN.Q.test(t.text))!.id, 'tour.readouts');
    assert.equal(inOrder().find((t) => TOKEN.dB.test(t.text))!.id, 'tour.gain');
    assert.match(walk.tour.find((c) => c.id === 'gain')!.line, /\+12 dB \(decibels\)/);
  });
  it('RATCHET (rule 34, owner 2026-11-30): age-13 words, no figurative verbs, no colon or semicolon chains in the walk’s own lines', () => {
    const FIGURATIVE = /\b(lifts?|packs?|tames?|colou?rs?|smears?|swallows?|carves?|rides?|crowds?)\b/i;
    for (const t of [...inOrder(), ...anyTime()]) assert.doesNotMatch(t.text, FIGURATIVE, `${t.id}: ${t.text}`);
    // "The display:" is a label; any other colon or semicolon joins two clauses.
    const own = [walk.walkIntro!.learn, walk.walkIntro!.next, ...walk.tour.map((c) => c.line.replace(/^The display: /, '')), walk.freePlay, ...walk.steps.flatMap((s) => [s.doneLine ?? '', ...(s.keep ?? []).map((k) => k.hint), ...(s.requires ?? []).map((r) => r.restore)])];
    for (const t of own) assert.doesNotMatch(t, /[:;]/, t);
    // Boost and cut are said in everyday words first, the term in brackets after (owner's EQ finding).
    const first = (re: RegExp) => inOrder().find((t) => re.test(t.text));
    assert.match(first(/\bboost/)!.text, /[Tt]urned up \(a boost\)/);
    assert.match(first(/\bcut\b/)!.text, /[Tt]urned down \(a cut\)/);
  });
  it('RATCHET: every ALL-CAPS short word in the words is a plain word, an on-screen label, or in the map', () => {
    const KNOWN = new Set(['TYPE', 'GAIN', 'SOURCE', 'PEAK', 'BELL', 'LOW', 'HIGH', 'SHELF', 'PASS', 'WIDE', 'MEDIUM', 'NARROW', 'PINK', 'NOISE', 'WHITE', 'SINE', 'IN', 'OUT', 'EQUALIZER', 'FREQUENCY', 'GRAPH', 'NO', 'CHANGE', 'LAB', 'NOTES', 'DESIGNED', 'RESPONSE', 'GUIDE', 'ME', 'STEP', 'BY', 'EXPLORE', 'LOCKED', 'MIDS']);
    const unknown = new Set<string>();
    for (const t of [...inOrder(), ...anyTime()]) for (const m of t.text.matchAll(/\b[A-Z][A-Z0-9]{1,7}\b/g)) if (!KNOWN.has(m[0]) && !(m[0] in map)) unknown.add(m[0]);
    assert.deepEqual([...unknown], []);
  });
  it('RATCHET (rule 35, owner 2026-12-01): band, frequencies, center frequency; "tone" only for the test tone; the line graph is the FREQUENCY GRAPH', () => {
    const all = [...inOrder(), ...anyTime()];
    for (const t of all) {
      // "tone" only as "test tone" (a real single-frequency signal).
      for (const m of t.text.matchAll(/\b(\w+\s+)?tones?\b/gi)) assert.match(m[0], /^test tone$/i, `${t.id}: "${m[0]}" (say band or frequencies)`);
      // "EQ CURVE" in capitals was the strip's old name; "its EQ curve" (a filter shape, TYPE) is right.
      assert.doesNotMatch(t.text, /EQ CURVE/, `${t.id}: the line graph is the FREQUENCY GRAPH`);
      assert.doesNotMatch(t.text, /along the|the curve\b/i, `${t.id}: the line graph is the FREQUENCY GRAPH`);
      assert.doesNotMatch(t.text, /where the band sits|where it sits/i, `${t.id}: FREQ sets the center frequency`);
    }
    const card = (id: string) => walk.tour.find((c) => c.id === id)!.line;
    assert.match(card('freq'), /^FREQ sets the center frequency, the middle of the band\. The band is the group of frequencies the EQ changes\./);
    assert.match(card('graph'), /FREQUENCY GRAPH shows how much each frequency is turned up or down, low at the left, high at the right\. On the NO CHANGE line, nothing changes\. The dot is the center frequency, the band’s middle\./);
    // "EQ curves" are the filter shapes TYPE picks.
    assert.match(card('type'), /That picks the band’s shape, its EQ curve\./);
    // The drawing says the same words.
    assert.match(ANIM, /const EQ_STRIP_TITLE = 'FREQUENCY GRAPH: how much each frequency is turned up or down';/);
    assert.match(ANIM, /\{isPass \? 'cutoff frequency' : 'center frequency'\}/);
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
    for (const c of walk.tour.filter((x) => !['display', 'graph', 'hz', 'readouts'].includes(x.id))) assert.deepEqual(c.tapTargets, (c.introduces ?? []).slice(0, 1), c.id);
    // GAIN and Q are sliders: their targets are their lanes (the key pulses until it holds the lane).
    assert.deepEqual(step('eq.narrow').tapTargets, ['key:type', 'chip:type', 'lane:q']);
    // Steps 2 and 3: TYPE and GAIN first, pulsing only while their keep hint shows (done otherwise).
    assert.deepEqual(step('eq.listen').tapTargets, ['key:type', 'chip:type', 'lane:gain', 'key:src', 'chip:src', 'play', 'lane:q']);
    assert.deepEqual(step('eq.sweep').tapTargets, ['key:type', 'chip:type', 'lane:gain', 'play', 'lane:freq']);
    assert.deepEqual(step('eq.boostcut').tapTargets, ['lane:gain']);
    for (const s of walk.steps) for (const a of s.tapTargets ?? []) assert.ok(!/^chip:(gain|q)$/.test(a), `${s.id}: GAIN and Q have no row of settings`);
    // Step 5: FREQ first, pulsing only while its keep hint shows (step 3 left it at 8 kHz).
    assert.deepEqual(step('eq.highpass').tapTargets, ['lane:freq', 'key:type', 'chip:type']);
    // Word order: each target's label appears in the DO in the same order.
    const LABEL: Record<string, RegExp> = { freq: /\bFREQ\b/, type: /\bTYPE\b/, gain: /\bGAIN\b/, q: /\bQ\b/, src: /\bSOURCE\b/, play: /play button|playing/ };
    for (const s of walk.steps) {
      // A kept value's control (TYPE, GAIN on steps 2–3) is named by its keep hint, not the DO.
      const kept = new Set((s.keep ?? []).flatMap((k) => E.ruleParams(k.rule)));
      const pos = (s.tapTargets ?? []).filter((a) => !a.startsWith('chip:') && !kept.has(TT.tapName(a))).map((a) => s.do.search(LABEL[TT.tapName(a)]));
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
    // Step 1 opens on PEAK (BELL): straight to the Q slider.
    assert.deepEqual(now('eq.narrow', {}), ['lane:q']);
    assert.deepEqual(now('eq.narrow', { type: TYPE.lowShelf }), ['key:type'], 'TYPE off PEAK (BELL): TYPE first');
    // Step 2 opens on PINK NOISE: straight to ▶ (grayed on the web: Q next), then Q.
    assert.deepEqual(now('eq.listen', { q: 8 }), ['play']);
    assert.deepEqual(now('eq.listen', { q: 8 }, null, { playing: 'grayed' }), ['lane:q']);
    assert.deepEqual(now('eq.listen', { q: 8, source: 'white' }), ['key:src']);
    assert.deepEqual(now('eq.listen', { q: 8, source: 'white' }, 'src'), ['chip:src']);
    // Step 3: playing, then the slider.
    assert.deepEqual(now('eq.sweep', { playing: true, q: 0.7 }), ['lane:freq']);
    assert.deepEqual(now('eq.sweep', { playing: true, q: 0.7, gain: -6 }), ['lane:gain'], 'a cut: GAIN first (its keep hint leads)');
    assert.deepEqual(now('eq.listen', { q: 8, type: TYPE.highPass }), ['key:type'], 'off the bell: TYPE first');
    // Step 4: the GAIN slider.
    assert.deepEqual(now('eq.boostcut', {}), ['lane:gain']);
    // A slider the lane does not hold: its KEY lights and pulses (spots.ts), and
    // the card adds "Tap GAIN first to put it on the slider." (laneHintFor).
    assert.deepEqual(SP.resolveAnchor('lane:gain', 'freq', undefined), { key: 'lane:gain', region: 'key:gain', hard: true, keyName: 'gain' });
    assert.deepEqual(SP.resolveAnchor('lane:gain', 'gain', undefined), { key: 'lane:gain', region: 'lane', hard: true });
    const doView = (id: string) => ({ kind: 'do' as const, at: 20, step: step(id), n: 1 });
    assert.equal(TT.laneHintFor(walk, doView('eq.narrow'), 'freq', START), 'q');
    assert.equal(TT.laneHintFor(walk, doView('eq.narrow'), 'q', START), null);
    assert.equal(TT.laneHintFor(walk, doView('eq.sweep'), 'q', { ...START, playing: true, q: 0.7 }), 'freq');
    assert.equal(TT.laneHintFor(walk, doView('eq.boostcut'), 'freq', START), 'gain');
    assert.equal(TT.laneHintFor(walk, doView('eq.boostcut'), 'gain', START), null);
    // Step 5: TYPE, then HIGH-PASS; with FREQ left at the top, the FREQ slider first.
    assert.deepEqual(now('eq.highpass', {}), ['key:type']);
    assert.deepEqual(now('eq.highpass', { freq: 8000 }), ['lane:freq'], 'its keep hint leads');
    assert.deepEqual(now('eq.highpass', {}, 'type'), ['chip:type']);
  });
});

describe('7. rule 13: every setting an instruction quotes is drawn on the page, exactly', () => {
  /** Every label the EQ page draws: the TYPE and SOURCE rows of settings, and what
   *  the GAIN and Q sliders print at each of their steps (their choices are not drawn). */
  const labels = (): Set<string> => {
    const out = new Set<string>(['PINK NOISE', 'SINE 440 Hz', 'WHITE NOISE']);
    for (let i = 0; i <= 48; i++) out.add(gainSays(-12 + i * 0.5));
    for (let i = 7; i <= 80; i++) out.add(qSays(i / 10));
    // TYPE's row only: GAIN's and Q's old chip labels stay in the config but are not drawn.
    for (const m of EQ.slice(EQ.indexOf("label: 'FILTER TYPE'"), EQ.indexOf("label: 'GAIN'")).matchAll(/\{ label: '([^']+)', value:/g)) out.add(m[1]);
    assert.match(CONFIGS, /const srcSine = \(hz: number\) => \(\{ label: `SINE \$\{hz\} Hz`/);
    assert.match(CONFIGS, /const SRC_PINK = \{ label: 'PINK NOISE'/);
    assert.match(CONFIGS, /const SRC_WHITE = \{ label: 'WHITE NOISE'/);
    return out;
  };
  // A Q setting is quoted as the slider prints it ("Q 8.0 NARROW"); a bare
  // "8 NARROW" or "0.7 WIDE" would be the old chips, no longer drawn.
  const quoted = (t: string): string[] => [...t.matchAll(/[-+−]?\d+(?:\.\d)? dB\b|PEAK \(BELL\)|LOW SHELF|HIGH SHELF|HIGH-PASS|LOW-PASS|(?:Q )?\d(?:\.\d)? (?:WIDE|MEDIUM|NARROW)|PINK NOISE|WHITE NOISE|SINE \d+ Hz/g)].map((m) => m[0]);
  const texts = () => [
    ...walk.tour.map((c) => ({ id: `tour.${c.id}`, text: c.line, tray: ['type', 'src'].includes(c.id) })),
    // The DOs (content.ts, owner-approved 2026-11-30): their quoted settings too, character for character.
    ...walk.steps.map((s) => ({ id: s.id, text: s.do, tray: false })),
    ...walk.steps.map((s) => ({ id: `${s.id}.notice`, text: s.notice, tray: false })),
    ...walk.steps.flatMap((s) => (s.requires ?? []).map((r) => ({ id: `${s.id}.restore`, text: r.restore, tray: (r.tap ?? []).some((a) => a.startsWith('chip:')) }))),
    // A keep hint on a row of settings (TYPE) says tap and pick; one on a slider (GAIN) says drag.
    ...walk.steps.flatMap((s) => (s.keep ?? []).map((k, i) => ({ id: `${s.id}.keep${i + 1}`, text: k.hint, tray: E.ruleParams(k.rule).some((p: string) => p === 'type' || p === 'source') }))),
    ...walk.tour.flatMap((c) => (c.requires ?? []).map((r) => ({ id: `tour.${c.id}.restore`, text: r.restore, tray: (r.tap ?? []).some((a) => a.startsWith('chip:')) }))),
  ];
  it('RATCHET: a card that opens a row of settings says so and what to pick; a restore line on a tray says "tap … and pick"', () => {
    for (const t of texts()) {
      if (!t.tray) continue;
      if (t.id.startsWith('tour.') && !t.id.endsWith('.restore')) assert.match(t.text, /\brow of settings opens\b/, `${t.id}: does not say what opens`);
      if (t.id.endsWith('.restore')) assert.match(t.text, /\b[Tt]ap [A-Z-]+(?: \([A-Z ]+\))? and pick\b/, `${t.id}: does not say what to tap and pick`);
      // Age-13 pass (rule 34, 2026-11-30): "A row of settings opens. Pick …" is its own sentence.
      assert.match(t.text, /\b[Pp]ick\b/, `${t.id}: does not say what to pick`);
      assert.ok(quoted(t.text).length > 0, `${t.id}: names no setting`);
    }
  });
  it('RATCHET: every quoted label is drawn on the page, exactly (the GAIN slider prints "−6 dB" with a minus sign, Q prints "Q 8.0 NARROW")', () => {
    const ok = labels();
    assert.ok(ok.has('PEAK (BELL)') && ok.has('Q 8.0 NARROW') && ok.has('Q 0.7 WIDE') && ok.has('HIGH-PASS') && ok.has('−6 dB') && ok.has('+12 dB'));
    // A NOTICE states facts ("12 dB lower each time …"); only its Q settings are quoted labels.
    for (const t of texts()) for (const q of quoted(t.text)) if (!t.id.endsWith('.notice') || q.startsWith('Q ')) assert.ok(ok.has(q), `${t.id}: "${q}" is not a label on the page`);
    assert.match(walk.tour.find((c) => c.id === 'gain')!.line, /Drag the GAIN slider from −12 dB to \+12 dB \(decibels\)\./);
    assert.match(walk.tour.find((c) => c.id === 'q')!.line, /Drag the Q slider from Q 0\.7 WIDE to Q 8\.0 NARROW\./);
  });
  it('RATCHET (owner 2026-12-01): GAIN and Q are sliders: no line asks to pick a GAIN or Q value from a row of settings', () => {
    for (const t of texts()) {
      assert.doesNotMatch(t.text, /\b(?:tap|Tap) (?:GAIN|Q) and pick\b|\bpick [-+]?\d+ dB\b|\bpick (?:Q )?\d(?:\.\d)? (?:WIDE|NARROW)\b|switch Q between/, `${t.id}: ${t.text}`);
    }
  });
  it('action → result: the action first, then (its own sentence) what changes and where to look', () => {
    for (const c of walk.tour.filter((x) => DOCK.includes(x.id))) {
      assert.match(c.line, SLIDERS.includes(c.id) ? /Drag the (?:[A-Z]+ )?slider/ : /^Tap [A-Z]+\b/, `${c.id}: says the action`);
      assert.ok(c.line.split(/(?<=\.)\s+/).length >= 2, `${c.id}: the result is its own sentence`);
      assert.match(c.line, c.id === 'src' ? /display/ : c.id === 'freq' ? /on the graph/ : /FREQUENCY GRAPH/, `${c.id}: says where to look`);
    }
  });
  it('the SOURCE card says what is true here: the display draws the SOURCE you pick (owner 2026-12-01)', () => {
    assert.match(walk.tour.find((c) => c.id === 'src')!.line, /That is what you hear and what the display draws/);
    assert.match(EQ, /anim: \(v, src\) => \(\{ kind: 'eq', bands: \[eqBandOf\(v\)\], src: fxSrcOf\(src\) \}\),/);
  });
});

describe('8. rules 15, 29, 31: the words are always true for what is on screen', () => {
  const J = (r: unknown) => JSON.stringify(r);
  const need = (id: string) => (step(id).requires ?? []).map((r) => J(r.rule)).sort();
  const BELL = J({ param: 'type', eq: TYPE.peak });
  const BOOST = J({ param: 'gain', min: 6 });
  it('what each NOTICE needs, checked on the display (2026-12-01)', () => {
    // The dot is the center frequency wherever FREQ sits (fxAnim), so "the band
    // around the center frequency dot gets thin" needs only a boost: no FREQ.
    assert.deepEqual(need('eq.narrow'), [BOOST], '"the band around the dot gets thin … turned up": a boost');
    assert.deepEqual(need('eq.listen'), [BELL, BOOST].sort(), '"a thin ringing sound … a broad change": a boosted bell');
    assert.deepEqual(need('eq.sweep'), [BELL, BOOST].sort(), '"the boost move", the band moves, OUT biggest at 1 kHz');
    assert.deepEqual(need('eq.boostcut'), [BELL], '"the band turns from a bump up into a dip down"');
    assert.deepEqual(need('eq.highpass'), [], 'its own task is all the NOTICE needs');
  });
  it('the boost requirement names the GAIN slider and a value it prints (+6 dB, a 0.5 dB step)', () => {
    const r = step('eq.narrow').requires![0];
    assert.equal(r.restore, 'Tap GAIN and drag its slider up to +6 dB (decibels) or more.');
    assert.deepEqual(r.tap, ['lane:gain']);
  });
  it('Tour cards: GAIN asks for a bell or a shelf (a pass filter locks it), Q for the bell; the others assume nothing', () => {
    const reqs = (id: string) => (walk.tour.find((c) => c.id === id)!.requires ?? []).map((r) => J(r.rule));
    assert.deepEqual(reqs('gain'), [J({ param: 'type', min: TYPE.peak, max: TYPE.highShelf })]);
    assert.deepEqual(reqs('q'), [BELL]);
    for (const id of ['display', 'graph', 'hz', 'readouts', 'freq', 'type', 'src', 'play']) assert.deepEqual(reqs(id), [], id);
    const gain = walk.tour.find((c) => c.id === 'gain')!;
    for (const type of [TYPE.highPass, TYPE.lowPass]) {
      const r = RQ.viewRestore({ kind: 'tour', at: 7, card: gain, first: false }, { ...START, type });
      assert.ok(r, String(type));
      assert.deepEqual(r.lines, ['HIGH-PASS and LOW-PASS have no gain, so GAIN reads LOCKED. Tap TYPE and pick PEAK (BELL), LOW SHELF or HIGH SHELF to use GAIN.']);
      assert.deepEqual(r.tap, ['key:type', 'chip:type']);
    }
    for (const type of [TYPE.peak, TYPE.lowShelf, TYPE.highShelf]) assert.equal(RQ.viewRestore({ kind: 'tour', at: 7, card: gain, first: false }, { ...START, type }), null);
  });
  it('RATCHET: an unmet precondition leads the DO as "First, …" (then "Then, …"), with its control pulsing; a value the DO sets is the task, never a precondition', () => {
    const s1 = RQ.stepDoNow(step('eq.narrow'), { ...START, gain: 0, freq: 1250 });
    assert.deepEqual(s1.lead, ['First, tap GAIN and drag its slider up to +6 dB (decibels) or more.']);
    assert.equal(s1.text, step('eq.narrow').do);
    assert.deepEqual(s1.tap, ['lane:gain']);
    // Steps 2 and 3 ask for the boosted bell through `keep` (it is in their done rule, so it gates their sequence).
    assert.deepEqual(RQ.stepDoNow(step('eq.listen'), { ...START, q: 8, type: TYPE.highShelf }).lead, ['First, tap TYPE and pick PEAK (BELL).']);
    assert.deepEqual(RQ.stepDoNow(step('eq.sweep'), { ...START, q: 0.7, gain: -6 }).lead, ['First, tap GAIN and drag its slider up to +6 dB (decibels) or more.']);
    assert.deepEqual(RQ.stepDoNow(step('eq.sweep'), { ...START, q: 0.7, gain: 0, type: TYPE.lowPass }).lead, [
      'First, tap TYPE and pick PEAK (BELL).',
      // Engine L4 (2026-11-30, coordinator's go): no comma between "Then" and an instruction verb.
      'Then tap GAIN and drag its slider up to +6 dB (decibels) or more.',
    ]);
    assert.deepEqual(RQ.stepDoNow(step('eq.boostcut'), { ...START, type: TYPE.lowPass }).lead, ['First, tap TYPE and pick PEAK (BELL).']);
    assert.deepEqual(RQ.stepDoNow(step('eq.boostcut'), { ...START, gain: 12 }).lead, [], 'GAIN is the task of step 4');
    for (const s of walk.steps) assert.deepEqual(RQ.stepDoNow(s, START).lead, [], `${s.id}: nothing to ask on the page as it opens`);
  });
  it('RATCHET: no fix-it line that may already be met: no "if it does not", no given / walkDo; keep only where the done rule holds it', () => {
    for (const s of walk.steps) {
      assert.doesNotMatch(s.do, /\bif it (does|is) not\b|\balready\b/i, s.id);
      assert.equal(s.given, undefined, s.id);
      assert.equal(s.walkDo, undefined, `${s.id}: no conditional clause to drop (rule 31)`);
      for (const k of s.keep ?? []) {
        assert.ok(JSON.stringify(s.done).includes(JSON.stringify(k.rule)), `${s.id}: a keep the done rule does not hold`);
        assert.match(k.hint, /^First, /, s.id);
      }
    }
    assert.deepEqual(walk.steps.filter((s) => s.keep).map((s) => s.id), ['eq.narrow', 'eq.listen', 'eq.sweep', 'eq.highpass']);
    assert.deepEqual(RQ.stepDoNow(step('eq.narrow'), { ...START, type: TYPE.lowShelf }).lead, ['First, tap TYPE and pick PEAK (BELL).']);
  });
  it('RATCHET: a listening step’s sequence moves only while the boosted bell holds (the rules sit inside the done rule’s own `all`)', () => {
    for (const id of ['eq.listen', 'eq.sweep']) {
      const d = step(id).done as { all: Rule[] };
      assert.ok('all' in d, id);
      const plain = d.all.filter((r) => !('seq' in r)).map((r) => JSON.stringify(r));
      for (const r of [BELL, BOOST]) assert.ok(plain.includes(r), `${id}: ${r}`);
    }
  });
  it('RATCHET: every step counts only with what its NOTICE needs (flow.ts stepRule)', () => {
    for (const s of walk.steps) {
      const rule = JSON.stringify(F.stepRule(s));
      for (const r of s.requires ?? []) assert.ok(rule.includes(JSON.stringify(r.rule)), `${s.id}: ${JSON.stringify(r.rule)}`);
    }
  });
  it('the hand-off: no rolled-in NOTICE flips to "set it back" while the next task is done (engine gap B)', () => {
    // Step 1 (needs GAIN +6 dB) → step 2 changes Q only; step 5 is last.
    const v = { kind: 'do', at: 0, step: step('eq.listen'), n: 2, notice: { step: step('eq.narrow'), n: 1, done: true } } as Parameters<typeof RQ.viewRestore>[0];
    assert.equal(RQ.viewRestore(v, { ...START, q: 0.7, playing: true }), null);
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
  it('opening → ten Tour cards → five steps (each counted on release, in order; 2–4 wait on NEXT) → free play', () => {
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
    assert.deepEqual(tour, ['display', 'graph', 'hz', 'readouts', 'freq', 'type', 'gain', 'q', 'src', 'play']);
    // 1. PEAK (BELL) is on; the Q slider up to Q 8.0 NARROW (judged on release).
    assert.deepEqual([view().kind, view().n], ['do', 1]);
    assert.equal(feed({ q: 4 }), 'none');
    assert.equal(feed({ q: 7.6 }), 'none', 'outside the house ±4 %');
    assert.equal(feed({ q: 7.8 }, true), 'held', 'mid-drag: never judged');
    assert.equal(feed({ q: 8 }), 'done');
    assert.equal(beat(), true);
    // 2. ▶ on PINK NOISE, then the Q slider from Q 8.0 NARROW down to Q 0.7 WIDE; a listening step: NEXT.
    assert.deepEqual([view().kind, view().n, view().notice?.n], ['do', 2, 1]);
    assert.equal(feed({ q: 0.7 }), 'none', 'not before ▶');
    assert.equal(feed({ q: 8 }), 'none');
    assert.equal(feed({ playing: true }), 'none');
    assert.equal(feed({ q: 0.8 }), 'none', 'Q 0.8 is not the bottom');
    assert.equal(feed({ q: 0.7 }), 'done');
    beat();
    assert.deepEqual([view().kind, view().n], ['listen', 2]);
    r.next();
    // 3. Still playing: FREQ to the bottom, release, then the top, release.
    assert.deepEqual([view().kind, view().n], ['do', 3]);
    assert.equal(feed({ freq: 8000 }), 'none', 'the top before the bottom does not count');
    assert.equal(feed({ freq: 100 }, true), 'held', 'mid-drag: never judged');
    assert.equal(feed({}), 'none', 'released at the bottom: half way');
    assert.equal(feed({ freq: 8000 }, true), 'held');
    assert.equal(feed({}), 'done', 'released at the top: done');
    assert.equal(view().n, 3, 'the beat: the change stays in view');
    beat();
    assert.equal(view().kind, 'listen');
    r.next();
    // 4. GAIN +6 dB (where it stands), then the slider down to −6 dB.
    assert.deepEqual([view().kind, view().n], ['do', 4]);
    assert.equal(feed({ gain: -5.5 }), 'none', 'the readout says −5.5 dB, not −6 dB');
    assert.equal(feed({ gain: -6 }), 'done');
    beat();
    assert.equal(view().kind, 'listen');
    r.next();
    // 5. FREQ back to about 1 kHz (step 3 left it at 8 kHz), then TYPE to HIGH-PASS.
    assert.deepEqual([view().kind, view().n], ['do', 5]);
    assert.equal(feed({ type: TYPE.lowPass }), 'none');
    assert.equal(feed({ type: TYPE.highPass }), 'none', 'HIGH-PASS with the cutoff still at 8 kHz: the drawn OUT is a flat line');
    assert.equal(feed({ type: TYPE.peak }), 'none');
    assert.equal(feed({ freq: 1000 }, true), 'held', 'mid-drag: never judged');
    assert.equal(feed({}), 'none', 'FREQ alone is not the task');
    assert.equal(feed({ type: TYPE.highPass }), 'done');
    beat();
    assert.equal(view().kind, 'free');
    assert.equal(view().notice?.n, 5);
  });
  it('step 3 does not count on a cut, off the bell, or with the sound off; it counts once they are put back', () => {
    const at = 1 + walk.tour.length + 2;
    let s: Record<string, unknown> = { ...START, q: 0.7, playing: true, gain: -6 };
    const r = F.createWalkRunner(walk, s, at);
    assert.equal((r.view() as V).n, 3);
    const set = (o: Record<string, unknown>) => r.setState((s = { ...s, ...o }));
    assert.equal(set({ freq: 100 }), false);
    assert.equal(set({ freq: 8000 }), false, 'a cut: "the boost travel" would not be true');
    assert.equal(set({ gain: 6, type: TYPE.lowShelf }), false);
    assert.equal(set({ type: TYPE.peak }), false);
    assert.equal(set({ freq: 100 }), false);
    assert.equal(set({ playing: false, freq: 8000 }), false, 'the sound off');
    assert.equal(set({ playing: true, freq: 100 }), false);
    assert.equal(set({ freq: 8000 }), true);
  });
});

describe('11. rule 10: the card never covers what it points at (375x667 and 375x812, measured 2026-12-01)', () => {
  type R4 = [number, number, number, number];
  type Rect = { x: number; y: number; w: number; h: number };
  const R = ([x, y, w, h]: R4): Rect => ({ x, y, w, h });
  /**
   * The EQ EXPLORE page as measured in the preview on 2026-12-01 (own tab, the
   * DOM boxes by aria-label; FREQ on the slider; the M glass with the labeled
   * FREQUENCY GRAPH). A one-line subtitle: the tabs end at 100, the glass
   * [10,110,355,160] (the flow drawing [11,107,353,166] inside it), the
   * readouts [10,270,355,44], the display toggle 357–391, the well 391–542.
   * The drawing's own spots (fxAnim EqFlow, two Skia canvases measured):
   * the wave box [11,107,353,71], the graph strip [11,181,353,92]; IN is the
   * wave left of stageX − 8 (0.42 × 353 − 8 = 140 wide), OUT from stageX + 8
   * (x 167, 197 wide); the center column 22 wide round the dot (1 kHz as the
   * page opens: eqCurveX(1000, 58, 341) = 218 of the scene), plot rows 17 to 60.
   * At 812 the lane, dock and keys sit 145 pt lower and the well is 145 pt
   * taller (measured). The TYPE tray as measured: [8,357,359,179], its chips
   * from 398 ([19,398,337,96]).
   */
  const at = (dy: number): Record<string, R4> => ({
    tabs: [0, 59, 375, 41],
    display: [10, 110, 355, 160],
    readouts: [10, 270, 355, 44],
    well: [0, 391, 375, 151 + dy],
    play: [323, 12, 38, 38],
    info: [274, 17, 31, 27],
    guideMe: [12, 473, 351, 59],
    'eq.wave': [11, 107, 353, 71],
    'eq.in': [11, 107, 140, 71],
    'eq.out': [167, 107, 197, 71],
    'eq.graph': [11, 181, 353, 92],
    'eq.center': [218, 198, 22, 43],
    lane: [8, 550 + dy, 359, 48],
    dock: [0, 542 + dy, 375, 125],
    'key:freq': [8, 605 + dy, 67, 53],
    'key:type': [81, 605 + dy, 67, 53],
    'key:gain': [154, 605 + dy, 67, 53],
    'key:q': [227, 605 + dy, 67, 53],
    'key:src': [300, 605 + dy, 67, 53],
    'bezel:type': [11, 270, 79, 44],
    'bezel:freq': [90, 270, 80, 44],
    'bezel:gain': [170, 270, 80, 44],
    'bezel:q': [250, 270, 80, 44],
  });
  const SIZES: { name: string; W: number; H: number; geo: Record<string, R4>; tray?: { key: string; tray: R4; chips: Record<string, R4> } }[] = [
    { name: '375x667', W: 375, H: 667, geo: at(0) },
    { name: '375x812', W: 375, H: 812, geo: at(145) },
    // GAIN and Q are sliders now (no tray): the tray a student may leave open is TYPE's.
    { name: '375x667, TYPE tray open', W: 375, H: 667, geo: at(0), tray: { key: 'type', tray: [8, 357, 359, 179], chips: { 'chip:type': [19, 398, 337, 96] } } },
  ];
  /**
   * 375x812 as measured in the preview on 2026-12-05 (own tab, the DOM boxes by
   * aria-label), TYPE's row of settings open on the TYPE Tour card. The page has
   * grown since 2026-12-01: the display is [11,111,353,198] (the wave canvas
   * [11,127,353,71], the graph canvas [11,201,353,92]), the readouts sit at 310,
   * GUIDE ME at 513. The lane, dock and keys are where at(145) has them. The row
   * of settings: [8,453,359,228], its keys from 574 ([19,574,337,96]). The card
   * itself measured [8,305,359,136]: under the graph (which ends at 293), its
   * words scrolling.
   */
  const GEO_1205: Record<string, R4> = {
    ...at(145),
    display: [11, 111, 353, 198],
    readouts: [10, 310, 355, 44],
    well: [0, 431, 375, 256],
    guideMe: [12, 513, 351, 59],
    'eq.wave': [11, 127, 353, 71],
    'eq.in': [11, 127, 140, 71],
    'eq.out': [167, 127, 197, 71],
    'eq.graph': [11, 201, 353, 92],
    'eq.center': [218, 218, 22, 43],
    'bezel:type': [11, 310, 79, 43],
    'bezel:freq': [90, 310, 80, 43],
    'bezel:gain': [170, 310, 80, 43],
    'bezel:q': [250, 310, 80, 43],
  };
  const TRAY_1205 = { name: '375x812, TYPE tray open (measured 2026-12-05)', W: 375, H: 812, geo: GEO_1205, tray: { key: 'type', tray: [8, 453, 359, 228] as R4, chips: { 'chip:type': [19, 574, 337, 96] as R4 } } };
  SIZES.push(TRAY_1205);
  it('the drawing’s spots in this geometry are where fxAnim puts them (wave above the graph; IN and OUT either side of the green bar; the column on the 1 kHz dot)', () => {
    const g = at(0);
    const stageX = 0.42 * 353;
    assert.equal(g['eq.in'][2], Math.round(stageX - 8));
    assert.equal(g['eq.out'][0], Math.round(11 + stageX + 8));
    assert.ok(g['eq.wave'][1] + g['eq.wave'][3] <= g['eq.graph'][1], 'the wave box sits above the graph');
    const EC = { x: (f: number) => 58 + (Math.log10(f / 20) / Math.log10(1000)) * (341 - 58) };
    assert.ok(Math.abs(g['eq.center'][0] + 11 - (11 + EC.x(1000))) < 1.5, 'the column is centred on the 1 kHz dot');
  });
  const steps = walk.steps;
  const LINE = LY.CHARS_PER_LINE;
  const ln = (t: string) => Math.max(1, Math.ceil(t.length / LINE));
  const fixedOf = (v: Parameters<typeof SP.viewAnchors>[0]): number => {
    let h = 16 + 30;
    if (v.kind === 'intro') return h + 6 + 36 + 60;
    if (v.kind === 'tour') return h + 6 + ln(v.card.line) * 19 + 6 + 36;
    if (v.kind === 'listen') return h + 6 + ln(v.step.doneLine ?? '') * 19 + 6 + 15 + ln(LY.firstSentence(v.step.notice)[0]) * 18 + 6 + 36;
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
    // A NOTICE rolls in above the next DO only after a step that is not a listening one.
    ...steps.slice(1).flatMap((s, i) => (steps[i].needsSound ? [] : [{ id: `${s.id} (NOTICE of ${steps[i].id} rolled in)`, view: { kind: 'do' as const, at: 40 + i, step: s, n: i + 2, notice: { step: steps[i], n: i + 1, done: true } }, cardH: 260 }])),
    ...steps.filter((s) => s.needsSound).map((s) => ({ id: `${s.id} (listening)`, view: { kind: 'listen' as const, at: 60, step: s, n: steps.indexOf(s) + 1, done: true }, cardH: 200 })),
  ];
  /** The slider a view names (its lane), or FREQ, which holds the lane as the page opens. */
  const ownLane = (v: (typeof views)[number]) => SP.viewAnchors(v.view).find((a) => a.startsWith('lane:'))?.slice(5) ?? 'freq';
  function place(size: (typeof SIZES)[number], v: (typeof views)[number], lane = 'freq') {
    const geo: Record<string, Rect | undefined> = Object.fromEntries(Object.entries(size.geo).map(([k, r]) => [k, R(r)]));
    if (size.tray) {
      geo.tray = R(size.tray.tray);
      for (const [k, r] of Object.entries(size.tray.chips)) geo[k] = R(r);
    }
    const trayOpen = size.tray?.key ?? null;
    const rectOf = (r: { region: string; box?: Rect }): Rect | null => {
      const m = geo[r.region];
      if (!m) return null;
      const g = r.box ? LY.glassRect(m, r.box) : m;
      if (r.region.startsWith('well:') || r.region === 'guideMe') return LY.clipRect({ x: g.x, y: Math.max(g.y, geo.well!.y), w: g.w, h: Math.min(g.y + g.h, geo.well!.y + geo.well!.h) - Math.max(g.y, geo.well!.y) }, size.W, size.H);
      return g;
    };
    const resolved = SP.viewAnchors(v.view).map((a) => SP.resolveAnchor(a, lane, walk.glass)).filter((r): r is NonNullable<typeof r> => r != null);
    const tapList = TT.viewTapTargets(walk, v.view);
    if (trayOpen && (resolved.some((r) => r.keyName === trayOpen) || TT.trayNamed(walk, trayOpen, tapList))) resolved.push({ key: 'tray', region: 'tray', hard: true });
    const lit = resolved.flatMap((r) => {
      const m = rectOf(r);
      return m && m.h > 0 ? [{ rect: LY.padRect(m), hard: r.hard, key: r.key }] : [];
    });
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
    const named = TT.trayNamed(walk, trayOpen, [...SP.viewAnchors(v.view), ...tapList]);
    const avoid = trayOpen && !lit.some((l) => l.key === 'tray') ? LY.padRect(geo.tray!) : null;
    const k = LY.cardKeepOut({ lit: readOnly ? [] : lit, taps: taps.map((t) => t.rect), blocks, watch: readOnly ? [] : watch, avoid, rolling, noticeKeys, trayNamed: named });
    // The host's own line (WalkthroughHost placeCard minH): a Tour card that sets
    // shrinkBeforeDisplay has no fixed floor while its own row of settings is open.
    const shrinks = v.view.kind === 'tour' && v.view.card.shrinkBeforeDisplay === true && named;
    const minH = shrinks ? 0 : fixedOf(v.view);
    const cardH = Math.max(v.cardH, minH);
    const base = { W: size.W, H: size.H, topLimit: geo.tabs!.y + geo.tabs!.h, bottomLimit: size.H, hard: k.hard, may: k.may, primary: readOnly ? null : (lit[0]?.rect ?? null), cardH, minH };
    const slot = LY.placeCard({ ...base, soft: k.soft, readouts: k.readouts });
    const roomClear = LY.placeCard({ ...base, hard: [...k.hard, ...k.soft, ...k.readouts], soft: [], readouts: [], may: [] }).maxHeight;
    const roomOverReadouts = LY.placeCard({ ...base, hard: [...k.hard, ...k.soft], soft: [], readouts: [], may: [] }).maxHeight;
    const h = Math.min(cardH, slot.maxHeight);
    const card: Rect = { x: 0, y: slot.top != null ? slot.top : size.H - (slot.bottom ?? 0) - h, w: size.W, h };
    return { card, slot, lit, taps, blocks, minH, readoutsNeeded: roomClear < Math.max(LY.CARD_SHRINK_H, minH), displayNeeded: roomOverReadouts < (shrinks ? LY.CARD_SHRINK_H : minH) };
  }
  for (const size of SIZES) {
    it(`RATCHET ${size.name}: every card and step clears the lane + dock, every tap target and every focus spot`, () => {
      const bad: string[] = [];
      // Each view twice: the lane still on FREQ (the slider's key lights), and on the view's own slider.
      for (const [v, lane] of views.flatMap((x) => [...new Set(['freq', ownLane(x)])].map((l) => [x, l] as const))) {
        const { card, slot, lit, taps, blocks, minH, readoutsNeeded, displayNeeded } = place(size, v, lane);
        // At least the card's fixed part. With a tray left open (TYPE, from step 5 or a
        // restore) at least the shrink height; the words then scroll above its foot (engine R4).
        // HOLD (reported 2026-12-01, engine/geometry, not the words): with a 179 pt tray
        // open (TYPE or SOURCE, both measured [8,357,359,179]), step 2's card with step 1's
        // NOTICE rolled in sits between that NOTICE's spot (the dot column, kept clear while
        // it rolls in) and the tray: 92 pt, 4 under CARD_SHRINK_H, its words scrolling. It
        // may never get smaller than that.
        const knownShort = size.tray && v.id === 'eq.listen (NOTICE of eq.narrow rolled in)' ? 92 : null;
        const floor = knownShort ?? (size.tray ? LY.CARD_SHRINK_H : Math.max(LY.CARD_SHRINK_H, minH));
        if (slot.maxHeight < floor) bad.push(`${v.id}: only ${slot.maxHeight} pt of room for ${minH}`);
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
  it('RATCHET (2026-12-05, seen at 375x812): with its row of settings open, the TYPE card leaves the whole FREQUENCY GRAPH in view and scrolls instead', () => {
    const v = views.find((x) => x.id === 'tour.type')!;
    assert.equal(v.view.kind === 'tour' && v.view.card.shrinkBeforeDisplay, true);
    const graph = LY.padRect(R(GEO_1205['eq.graph']));
    const { card, slot, taps, blocks } = place(TRAY_1205, v);
    assert.ok(!LY.overlaps(card, graph), `the card [${card.y} to ${card.y + card.h}] is on the graph [${graph.y} to ${graph.y + graph.h}]`);
    assert.ok(!LY.overlaps(card, LY.padRect(R(GEO_1205['eq.wave']))), 'nor on the wave');
    assert.ok(slot.maxHeight >= LY.CARD_SHRINK_H, `${slot.maxHeight} pt: the title, one line and BACK / NEXT`);
    assert.ok(!LY.overlaps(card, LY.padRect(R(TRAY_1205.tray.tray))), 'nor on its own row of settings');
    for (const t of taps) assert.ok(!LY.overlaps(card, t.rect), t.key);
    for (const b of blocks) assert.ok(!LY.overlaps(card, b));
    // What the student saw before: the same card with its fixed floor sat on the graph.
    const plain = { ...v, view: { ...v.view, card: { ...(v.view as { card: object }).card, shrinkBeforeDisplay: undefined } } } as typeof v;
    assert.ok(LY.overlaps(place(TRAY_1205, plain).card, graph), 'without the opt-in the card covers part of the graph');
    // With no row of settings open, the card is whole (nothing scrolls).
    const closed = place({ ...TRAY_1205, tray: undefined }, v);
    assert.ok(closed.slot.maxHeight >= closed.minH && closed.minH > LY.CARD_SHRINK_H);
    assert.ok(!LY.overlaps(closed.card, graph));
  });
  it('RATCHET: shrinkBeforeDisplay is opt-in, and only the EQ TYPE card sets it', () => {
    assert.deepEqual(walk.tour.filter((c) => c.shrinkBeforeDisplay).map((c) => c.id), ['type']);
    const dir = join(ROOT, 'src/screens/lab/walks');
    const users = readdirSync(dir).filter((f) => /shrinkBeforeDisplay: true/.test(code(`src/screens/lab/walks/${f}`)));
    assert.deepEqual(users, ['eqWalk.ts']);
  });
  it('RATCHET (ready): no dim over anything a card lights or names; no walkDim on its keys', () => {
    const shrink = (r: Rect): Rect => ({ x: r.x + 1, y: r.y + 1, w: r.w - 2, h: r.h - 2 });
    for (const size of SIZES) {
      const bad: string[] = [];
      for (const v of views) {
        const { lit, taps } = place(size, v);
        const panes = LY.dimPanes([...lit.map((l) => l.rect), ...taps.map((t) => t.rect)], size.W, size.H);
        for (const spot of [...lit, ...taps]) if (panes.some((p) => LY.overlaps(p, shrink(spot.rect)))) bad.push(`${size.name} ${v.id}: a dim pane over ${spot.key}`);
        const resolved = SP.viewAnchors(v.view).map((a) => SP.resolveAnchor(a, 'freq', walk.glass)).filter((r): r is NonNullable<typeof r> => r != null);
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

describe('12. the owner-approved rewrites (2026-11-30; rule 35 and the GAIN / Q sliders, 2026-12-01): words and wiring agree', () => {
  it('step 1: the Q slider all the way up; the NOTICE on the band round the center-frequency dot and the Q slider, never LAB NOTES', () => {
    const s1 = step('eq.narrow');
    assert.equal(s1.do, 'Drag the Q slider all the way up, to Q 8.0 NARROW.');
    assert.equal(s1.notice, 'The band around the dot gets thin. On the FREQUENCY GRAPH, only the frequencies close to the center frequency are turned up, so only they sound louder.');
    assert.deepEqual(s1.noticeAnchor, ['eq.center', 'lane:q']);
    for (const s of walk.steps) assert.doesNotMatch(`${s.do} ${s.notice} ${s.doneLine}`, /LAB NOTES|DESIGNED RESPONSE|caption/, `${s.id}: names LAB NOTES, which sits under the card`);
  });
  it('step 2: the Delay step-1 pattern (SOURCE, its pick, the play button at the top, then the Q slider from 8.0 down to 0.7)', () => {
    assert.equal(step('eq.listen').do, 'Tap SOURCE and pick PINK NOISE from its row of settings. Then tap the play button at the top. Then drag the Q slider from Q 8.0 NARROW down to Q 0.7 WIDE.');
    assert.equal(step('eq.listen').notice, 'At Q 8.0 NARROW you hear a thin ringing sound. At Q 0.7 WIDE you hear a broad change in the sound.');
  });
  it('step 3: the band and its dot move; the test tone moves with them (owner 2026-12-01)', () => {
    assert.equal(step('eq.sweep').notice, 'You hear the boost move from low to high. On the FREQUENCY GRAPH the band and its dot move with FREQ.');
    assert.equal(step('eq.sweep').why, 'FREQ sets the center frequency, the middle of the band. Frequencies far from the band hardly change.');
    // True to the drawing: OUT is the gain at the 1 kHz test tone; the dot rides at FREQ.
    assert.match(ANIM, /Math\.min\(Math\.pow\(10, eqResponseDb\(bands, pt\.f\) \/ 20\), 4\)/);
    assert.match(ANIM, /const dotY = eqCurveY\(centerDb, mid, halfH, EQ_STRIP_RANGE_DB\);/);
  });
  it('step 4: the GAIN slider, its readout exactly as printed ("−6 dB", the minus sign every guide uses, E-A)', () => {
    assert.equal(step('eq.boostcut').do, 'Drag the GAIN slider to +6 dB, then to −6 dB. Leave FREQ where it is.');
    assert.doesNotMatch(step('eq.boostcut').do, /-\d/);
  });
  it('step 5 (C1): pick HIGH-PASS; the NOTICE true to the new drawing (the line left of the dot drops off the bottom) and GAIN and Q reading LOCKED', () => {
    const s5 = step('eq.highpass');
    assert.equal(s5.do, 'Tap TYPE and pick HIGH-PASS from its row of settings.');
    assert.equal(s5.notice, 'GAIN and Q now read LOCKED. This HIGH-PASS has no gain and a fixed Q. On the FREQUENCY GRAPH, the line left of the dot drops off the bottom, 12 dB lower each time the frequency halves (an octave).');
    assert.deepEqual(s5.done, { all: [{ param: 'freq', min: 700, max: 1400, show: 1000 }, { param: 'type', eq: TYPE.highPass }] });
    assert.deepEqual(s5.noticeAnchor, ['eq.graph', 'key:gain', 'key:q']);
    // HIGH-PASS locks both (ignoredBy), and its line runs off the graph's floor (fxAnim, owner 2026-12-01).
    assert.match(EQ, /if \(id === EQ_GAIN && pass\) return/);
    assert.match(EQ, /if \(id === EQ_Q && v\[EQ_TYPE\] === EQ_BAND_TYPES\.highPass\) return/);
    assert.match(ANIM, /if \(pen\) lineB?\.lineTo\(pt\.x, pb\);/);
  });
});

describe('13. the opening card calms (rule 2)', () => {
  const PARTS = /[▸▶ⓘ■]|\b(IN|OUT|FREQ|TYPE|GAIN|Q|SOURCE|EQ|EQ CURVE|PEAK|BELL|GUIDE ME|LAB NOTES|DESIGNED RESPONSE)\b/;
  it('learn ≤ 90 characters, two sentences in all, no control or screen-part names, no "your"', () => {
    const { learn, next } = walk.walkIntro!;
    assert.ok(learn.length <= 90, `${learn.length}`);
    assert.equal(`${learn} ${next}`.split(/(?<=[.!?])\s+/).filter((x) => x.trim()).length, 2);
    assert.doesNotMatch(`${learn} ${next}`, PARTS);
    assert.doesNotMatch(`${learn} ${next}`, /\byour\b/i);
    assert.equal(learn, 'How an equalizer turns one part of a sound up or down, and how wide that change is.');
    assert.equal(next, 'You’ll try it yourself and see each change as it happens.');
  });
  it('the display card says what the drawing shows, true at every setting: three model test tones, one per lane (owner 2026-11-30: one summed wave did not look real), a tone turned up is louder and its wave bigger, one turned down smaller (owner 2026-12-01: a sound gets louder, never taller) (age-13 words, owner 2026-11-30)', () => {
    const display = walk.tour.find((c) => c.id === 'display')!;
    assert.match(display.line, /the sound goes IN, through the green EQ \(EQUALIZER\), and OUT/);
    // Rule 74 (owner 2026-12-06): the picture says what is heard: louder and bigger, quieter and smaller.
    assert.match(display.line, /Frequencies turned up \(a boost\) sound louder, shown bigger on OUT\. Turned down \(a cut\), they sound quieter, shown smaller\./);
    // Rule 34: everyday words first, the term in brackets after; never "lifts" or a bare "cuts".
    assert.doesNotMatch(display.line, /\blifts?\b|\bcuts\b/);
    // RATCHET (rule 34): "lift" never comes back anywhere the student reads.
    const words = [walk.walkIntro!.learn, walk.walkIntro!.next, ...walk.tour.map((c) => c.line), walk.freePlay, ...walk.steps.flatMap((s) => [s.do, s.notice, s.why, s.doneLine ?? '', ...(s.keep ?? []).map((k) => k.hint), ...(s.requires ?? []).map((r) => r.restore)])];
    for (const t of words) assert.doesNotMatch(t, /\blift(s|ed|ing)?\b/i, t);
  });
});

describe('14. the builder checklist of 2026-12-05 on the approved guide: only what it found', () => {
  const VIZ = code('src/features/lab/fxViz.tsx');
  it('rule 62: the graph prints Hz, 20 to 20k and MIDS, so a card of its own says what they are, right after the graph card (which is untouched)', () => {
    const i = walk.tour.findIndex((c) => c.id === 'hz');
    assert.equal(walk.tour[i - 1].id, 'graph');
    const hz = walk.tour[i];
    assert.equal(hz.title, 'THE FREQUENCY NUMBERS');
    assert.equal(hz.line, 'The numbers under the graph are frequencies in Hz (hertz). The k means thousand, so 1k is one thousand (1,000 hertz). Low numbers are bass, high numbers are treble, and MIDS are in between.');
    assert.ok(hz.line.length <= 200);
    assert.equal(hz.anchor, 'eq.graph');
    assert.equal(hz.introduces, undefined);
    // What the card names is printed on the graph, as written.
    assert.match(ANIM, /lbl\(2, pb \+ 3, EQ_GUT - 20, 'right'\)\]\}>Hz<\/Text>/);
    assert.match(ANIM, /\[20, '20'\]/);
    assert.match(ANIM, /\[20000, '20k'\]/);
    assert.match(ANIM, />MIDS<\/Text>/);
    assert.match(ANIM, />LOW PITCH \(BASS\)<\/Text>/);
    assert.match(ANIM, />HIGH PITCH \(TREBLE\)<\/Text>/);
  });
  it('step 5 asks for FREQ near 1 kHz first, only when it is not there; then HIGH-PASS counts', () => {
    const s5 = step('eq.highpass');
    assert.equal(s5.requires, undefined, 'the NOTICE is true at any FREQ: nothing is asked again after the step');
    assert.deepEqual(RQ.stepDoNow(s5, START).lead, [], 'FREQ at 1 kHz as the page opens: no extra line');
    const lead = RQ.stepDoNow(s5, { ...START, freq: 8000 }).lead;
    assert.deepEqual(lead, ['First, tap FREQ and drag its slider to about 1 kHz.']);
    // One "First" in the whole guide (owner 2026-12-04): on step 5 the card says "Next, ".
    assert.deepEqual(RQ.leadForStep(lead, 5), ['Next, tap FREQ and drag its slider to about 1 kHz.']);
    const done = (o: Record<string, unknown>) => E.createDoneCheck(s5.done as Rule).update({ ...START, ...o } as never);
    for (const freq of [700, 1000, 1400]) assert.equal(done({ freq, type: TYPE.highPass }), true, String(freq));
    for (const freq of [100, 650, 1500, 8000]) assert.equal(done({ freq, type: TYPE.highPass }), false, String(freq));
    assert.equal(done({ freq: 1000, type: TYPE.lowPass }), false);
    // Step 3 ends at the top of the FREQ slider, so the line shows for a student who did the steps in order.
    assert.ok(JSON.stringify(step('eq.sweep').done).includes('"min":7700'));
  });
  it('the walk header’s NUMBERS, re-run from the drawing’s own math (rule 59)', () => {
    // The drawing: 40 whole-cycle parts of 125 Hz, pink = 1 / sqrt(n), each times the band's gain at its own frequency.
    assert.match(ANIM, /const EQ_NOISE_F0 = 125;/);
    assert.match(ANIM, /const EQ_NOISE_PARTIALS = 40;/);
    assert.match(ANIM, /out\.push\(\{ f: n \* EQ_NOISE_F0, k: \(PI2 \* n \* 2\) \/ w, a: pink \? 1 \/ Math\.sqrt\(n\) : 0\.45, ph \}\);/);
    // The high-pass the graph and the wave both use (fxViz), 12 dB each octave.
    assert.match(VIZ, /const r4 = Math\.pow\(r, 4\);\s*return 10 \* Math\.log10\(Math\.max\(r4 \/ \(1 \+ r4\), 1e-12\)\);/);
    const hpDb = (f0: number, f: number) => 10 * Math.log10(Math.max(Math.pow(f / f0, 4) / (1 + Math.pow(f / f0, 4)), 1e-12));
    assert.equal(hpDb(1000, 1000).toFixed(1), '-3.0');
    assert.equal(hpDb(1000, 500).toFixed(1), '-12.3');
    assert.equal(hpDb(1000, 250).toFixed(1), '-24.1');
    // OUT against IN by power (rms), PINK NOISE through HIGH-PASS.
    const rms = (f0: number | null) => Math.sqrt(Array.from({ length: 40 }, (_, k) => k + 1).reduce((sum, n) => sum + Math.pow((1 / Math.sqrt(n)) * (f0 == null ? 1 : Math.pow(10, hpDb(f0, n * 125) / 20)), 2) / 2, 0));
    const ratio = (f0: number) => (rms(f0) / rms(null)).toFixed(2);
    assert.deepEqual([100, 1000, 2000, 4000, 8000].map(ratio), ['0.96', '0.62', '0.47', '0.27', '0.09']);
    // Inside step 5's range the wave on OUT is clearly smaller and clearly still there.
    for (const f0 of [700, 1000, 1400]) assert.ok(Number(ratio(f0)) > 0.5 && Number(ratio(f0)) < 0.75, `${f0}: ${ratio(f0)}`);
    // At the top of the slider it is all but gone: why step 5 no longer leaves FREQ there.
    assert.ok(Number(ratio(8000)) < 0.1);
    const HEAD = read('src/screens/lab/walks/eqWalk.ts');
    assert.match(HEAD, /re-runs\): 0\.96, 0\.62, 0\.47, 0\.27, 0\.09\./);
    assert.match(HEAD, /3 dB down at the dot, 12\.3 dB down an octave/);
  });
});

// Rule 74 (owner 2026-12-06: "what that means to the AUDIO!"), as test/ownerWording_compression_20261203.test.ts has it:
// every Tour line and step NOTICE that says what the picture does also says, in the same line, what is heard.
describe('rule 74: every picture line also says what is heard', () => {
  const PICTURE = /\bshown\b|\bwave on OUT\b|\brise above\b|\bwider or thinner\b|\bgets thin\b|\bbump up\b|\bdot moves\b|\bchange shape\b|\bdrops off the bottom\b/;
  const HEARD = /\bheard\b|\bhear\b|\bsounds?\b|\blouder\b|\bquieter\b/;
  /** HOLD (budget, 2026-12-06): the sound does not fit these lines' 200 characters; the owner picks words or a second card.
   *  This list may only shrink. */
  const HOLD = ['tour.freq', 'tour.type', 'eq.highpass.notice'];
  it('Tour lines and NOTICEs (the HOLD list may only shrink)', () => {
    const lines = [...walk.tour.map((c) => ({ id: `tour.${c.id}`, text: c.line })), ...walk.steps.map((s) => ({ id: `${s.id}.notice`, text: s.notice }))];
    const bad = lines.filter((t) => PICTURE.test(t.text) && !HEARD.test(t.text)).map((t) => t.id);
    for (const id of bad) assert.ok(HOLD.includes(id), `${id}: a picture with no sound`);
  });
});
