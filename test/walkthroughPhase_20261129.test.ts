/**
 * Guided walkthrough, WAVE 1 batch B: the PHASE lab's EXPLORE walk
 * (src/screens/lab/walks/phaseWalk.ts), pinned to the builder guide Part 2H,
 * docs/walkthrough/CALLOUT_RULEBOOK.md and the batch B addendum, plus what is
 * special to this lab:
 *   • a two-signal display: L (amber) and R (blue). In STEREO they are drawn
 *     apart; in MONO (L+R) BOTH traces draw their sum, so they are always one
 *     line there. A card that says what R does against L needs STEREO;
 *   • POLARITY IS NOT PHASE: FLIP R turns R upside down (every frequency at
 *     once); DELAY R makes R late. No card may say a flip delays or shifts
 *     phase, or that a delay flips;
 *   • the display draws ONE tone (440 Hz; with PINK NOISE the 440 Hz part of
 *     the noise), and the DELAY R fader snaps to 0.1 ms, so 1.1 ms is the only
 *     value the −0.99 / +0.99 NOTICEs hold for;
 *   • the lab's NOTICEs (content.ts) still quote CORRELATION and the scope in
 *     LAB NOTES, which sit under the card: this file pins those CURRENT words;
 *     the report proposes the new ones (and the test edits that go with them).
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

const { PHASE_WALK } = await import('../src/screens/lab/walks/phaseWalk.ts');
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

const walk = PHASE_WALK!;
type Walk = typeof walk;
type Step = Walk['steps'][number];
type Rule = NonNullable<Step['done']>;
const lower = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
const asList = <X,>(a: X | X[] | undefined): X[] => (a == null ? [] : Array.isArray(a) ? a : [a]);
const step = (id: string) => walk.steps.find((s) => s.id === id)!;

const CONFIGS = code('src/screens/lab/fxLabConfigs.tsx');
const PHASE = CONFIGS.slice(CONFIGS.indexOf('const phaseConfig: FxLabConfig = {'), CONFIGS.indexOf('export const PhaseLabScreen'));

/** The page's controls by walk name (FxLabScreen fxWalkName: short ?? label). */
const PARAMS = [...PHASE.matchAll(/label: '([^']+)', short: '([^']+)', paramId: (\w+(?:\.\w+)?)/g)].map((m) => ({ name: lower(m[2]), id: m[3] }));
const BEZEL = [...PHASE.matchAll(/\{ k: '([A-Z ]+)', paramId: [\w.]+/g)].map((m) => lower(m[1]));
/** What each control can reach, read from the source and pinned here. */
const REACH: Record<string, { min: number; max: number } | number[]> = {
  delayr: { min: 0, max: 10 },
  flipr: [0, 1],
  listen: [0, 1],
};
/** Every value the DELAY R fader can land on (snap: round to 0.1 ms). */
const GRID = [...Array(101).keys()].map((i) => Math.round(i) / 10);
/** The defaults the page opens with. */
const START = { delayr: 0, flipr: 0, listen: 0, source: 'sine', playing: false, tempo: 0 };

describe('0. the page, read from the source', () => {
  it('the Phase controls by name, its readouts, its sources', () => {
    assert.deepEqual(PARAMS.map((p) => p.name), ['delayr', 'flipr', 'listen']);
    assert.deepEqual(BEZEL, ['flipr', 'delayr', 'listen']);
    assert.match(PHASE, /fader: \{ min: 0, max: 10, snap: \(v\) => Math\.round\(v \* 10\) \/ 10, format: \(v\) => `\$\{v\} ms`, home: 0, steps: 100 \}/);
    assert.match(PHASE, /\{ label: 'NORMAL', value: 0 \},\s*\{ label: 'FLIPPED Ø', value: 1,/);
    assert.match(PHASE, /\{ label: 'STEREO', value: 0 \},\s*\{ label: 'MONO \(L\+R\)', value: 1,/);
    assert.match(PHASE, /sources: \[srcSine\(440\), SRC_PINK\]/);
    assert.equal((PHASE.match(/initial: 0,/g) ?? []).length, 3, 'DELAY R 0 ms, FLIP R NORMAL, LISTEN STEREO');
    assert.match(PHASE, /toneHz=\{440\}/, 'the scope is the 440 Hz model whatever the source');
  });
  it('the walk is registered for the Phase lab', () => {
    assert.equal(fxWalkFor('phase'), walk);
    assert.equal(walk.id, 'phase.explore');
    assert.equal(walk.title, 'PHASE LAB');
  });
  it('the display law the cards rely on (fxAnim StereoFlow): one 440 Hz tone, MONO draws both traces on their sum, the SILENCE label only at 0 ms', () => {
    const anim = code('src/screens/lab/fxAnim.tsx');
    const flow = anim.slice(anim.indexOf('function StereoFlow('), anim.indexOf('function FlowBody('));
    assert.match(anim, /const STEREO_TONE_HZ = 440;/);
    assert.match(anim, /const STAGE_FRAC = 0\.42;/);
    assert.match(anim, /case 'stereo': return model\.flavor === 'phase' \? 'FLIP · DELAY'/);
    assert.match(flow, /const mono = \(lp \+ rp\) \/ 2;/);
    assert.match(flow, /lp \* \(1 - pg\) \+ mono \* pg/);
    assert.match(flow, /rp \* \(1 - pg\) \+ mono \* pg/);
    assert.match(flow, /const cancelled = flavor === 'phase' && invertR && monoFold && delayRms === 0;/);
    assert.match(flow, /text="SILENCE: THE TWO SIDES ERASED EACH OTHER"/);
    assert.match(flow, /flavor === 'phase' && srcIsNoise \? 'PART OF THE NOISE · L = R' : 'SAME TONE IN L AND R'/);
    assert.match(flow, /\{ label: 'L', color: AMBER \}, \{ label: 'R', color: BLUE \}/);
    // IN and OUT spans (the glass boxes): x = 6 → stage − 10, stage + 10 → w − 6.
    assert.match(flow, /const x = 6 \+ \(\(stageX - 16\) \* i\) \/ N;/);
    assert.match(flow, /const x = stageX \+ 10 \+ \(\(w - 6 - \(stageX \+ 10\)\) \* i\) \/ N;/);
  });
});

/** The StereoFlow law (fxAnim.tsx), width 100 %, pan 0: L and R at one x. */
function drawn(o: { flipr: number; delayr: number; listen: number }, phase: number) {
  const l = Math.sin(phase);
  const r = (o.flipr ? -1 : 1) * Math.sin(phase - 2 * Math.PI * 440 * o.delayr * 0.001);
  const mono = (l + r) / 2;
  return o.listen ? { L: mono, R: mono } : { L: l, R: r };
}
const peak = (o: { flipr: number; delayr: number; listen: number }, ch: 'L' | 'R') => Math.max(...[...Array(360).keys()].map((d) => Math.abs(drawn(o, (d * Math.PI) / 180)[ch])));
const same = (o: { flipr: number; delayr: number; listen: number }) => [...Array(360).keys()].every((d) => Math.abs(drawn(o, (d * Math.PI) / 180).L - drawn(o, (d * Math.PI) / 180).R) < 1e-9);

describe('1. every Tour claim, checked against every option (addendum: Flanger’s FDBK card)', () => {
  const ALL = GRID.flatMap((delayr) => [0, 1].flatMap((flipr) => [0, 1].map((listen) => ({ delayr, flipr, listen }))));
  it('THE DISPLAY "when they match, they draw as one line": on every setting, matching channels are one line', () => {
    for (const o of ALL) if (o.flipr === 0 && o.delayr === 0) assert.ok(same(o), JSON.stringify(o));
  });
  it('LISTEN "MONO (L+R) … OUT draws their sum as one line": on every DELAY R and FLIP R', () => {
    for (const o of ALL.filter((x) => x.listen === 1)) assert.ok(same(o), JSON.stringify(o));
  });
  it('FLIP R "the blue R on the OUT side flips over against the amber L": true in STEREO at every delay; in MONO nothing flips (hence APART)', () => {
    for (const delayr of GRID) {
      const n = { delayr, flipr: 0, listen: 0 };
      const f = { delayr, flipr: 1, listen: 0 };
      for (let d = 0; d < 360; d += 7) assert.ok(Math.abs(drawn(f, d).R + drawn(n, d).R) < 1e-9);
      for (let d = 0; d < 360; d += 7) assert.ok(Math.abs(drawn(f, d).L - drawn(n, d).L) < 1e-9, 'L never changes');
    }
    assert.ok(same({ delayr: 0, flipr: 1, listen: 1 }), 'in MONO both draw one (flat) line');
    const card = walk.tour.find((c) => c.id === 'flipr')!;
    assert.deepEqual((card.requires ?? []).map((r) => r.rule), [{ param: 'listen', eq: 0 }]);
  });
  it('DELAY R "the blue R … slide along against the amber L": in STEREO R moves and L stays; in MONO they do not part (hence APART)', () => {
    for (const delayr of GRID.filter((v) => v > 0 && Math.abs(((v * 0.44) % 1) - 0) > 0.02 && Math.abs(((v * 0.44) % 1) - 1) > 0.02)) {
      assert.ok(!same({ delayr, flipr: 0, listen: 0 }), `${delayr} ms: R parts from L`);
      assert.ok(same({ delayr, flipr: 0, listen: 1 }), `${delayr} ms in MONO: one line`);
    }
    const card = walk.tour.find((c) => c.id === 'delayr')!;
    assert.deepEqual((card.requires ?? []).map((r) => r.rule), [{ param: 'listen', eq: 0 }]);
  });
  it('the step NOTICE values on the display: 0 ms FLIPPED in MONO is flat, 1.1 ms NORMAL ≈ 5 %, 1.1 ms FLIPPED ≈ full', () => {
    assert.ok(peak({ delayr: 0, flipr: 1, listen: 1 }, 'L') < 1e-9);
    assert.ok(Math.abs(peak({ delayr: 1.1, flipr: 0, listen: 1 }, 'L') - 0.05) < 0.01);
    assert.ok(peak({ delayr: 1.1, flipr: 1, listen: 1 }, 'L') > 0.99);
    assert.ok(peak({ delayr: 0, flipr: 0, listen: 1 }, 'L') > 0.99, 'step 6: full again');
  });
  it('the CORRELATION in LAB NOTES (cos 2π·440·τ, negated when flipped) at the values the done rules land on; the NOTICEs point at OUT instead (addendum)', () => {
    const corr = (flipr: number, ms: number) => (flipr ? -1 : 1) * Math.cos(2 * Math.PI * 440 * ms * 0.001);
    const fmt = (v: number) => (v < 0 ? '−' : '+') + Math.abs(v).toFixed(2);
    assert.equal(fmt(corr(0, 0)), '+1.00');
    assert.equal(fmt(corr(1, 0)), '−1.00');
    assert.equal(fmt(corr(0, 1.1)), '−0.99');
    assert.equal(fmt(corr(1, 1.1)), '+0.99');
    for (const id of ['phase.play', 'phase.flip', 'phase.delay', 'phase.undo']) assert.match(step(id).notice, /OUT/, id);
    // Step 2 quotes the drawing's own label, character for character (section 0 pins it in fxAnim).
    assert.ok(step('phase.flip').notice.includes('SILENCE: THE TWO SIDES ERASED EACH OTHER'));
    // Step 5: on PINK NOISE the drawing is the 440 Hz part, which a flip DOES bring back — the NOTICE says the display can't show the comb.
    assert.ok(peak({ delayr: 1.1, flipr: 1, listen: 1 }, 'L') > 0.99 && peak({ delayr: 1.1, flipr: 0, listen: 1 }, 'L') < 0.06);
    assert.match(step('phase.noise').notice, /draws only the 440 Hz part of the noise, so it can’t show the comb/);
  });
  it('POLARITY IS NOT PHASE: FLIP R is "upside down", DELAY R is "later"; no line mixes them up', () => {
    const line = (id: string) => walk.tour.find((c) => c.id === id)!.line;
    assert.match(line('flipr'), /upside down/);
    assert.doesNotMatch(line('flipr'), /\b(delay|later|late|phase|shift)/i);
    assert.match(line('delayr'), /arrive later/);
    assert.doesNotMatch(line('delayr'), /\b(flip|upside|polarity|invert)/i);
    for (const c of walk.tour) assert.doesNotMatch(c.line, /\bflip\w* (shifts?|delays?)\b|\bdelay\w* (flips?|inverts?)\b/i, c.id);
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
  s.add('chip:flipr');
  s.add('chip:listen');
  s.add('chip:src');
  s.add('guideMe');
  s.add('info');
  return s;
}

describe('2. content', () => {
  const valid = validAnchors();
  it('the Try steps are content.ts’s Phase steps, word for word, each with a unique id', () => {
    const src = LAB_LESSONS.phase.steps ?? [];
    assert.equal(walk.steps.length, 6);
    walk.steps.forEach((s: Step, i: number) => {
      assert.equal(s.do, src[i].walkDo ?? src[i].do);
      assert.equal(s.notice, src[i].notice);
      assert.equal(s.why, src[i].why);
    });
    const ids = walk.steps.map((s: Step) => s.id);
    assert.deepEqual(ids, ['phase.play', 'phase.flip', 'phase.delay', 'phase.undo', 'phase.noise', 'phase.clear']);
    assert.equal(new Set(ids).size, ids.length);
  });
  it('the lab’s words as approved (coordinator 2026-11-30): every NOTICE points at what is visible while the card is up, or is heard (NEEDS SOUND)', () => {
    const s = LAB_LESSONS.phase.steps ?? [];
    assert.equal(s[0].do, 'Tap SOURCE and pick SINE 440 Hz from its row of settings. Then tap the play button at the top to play it.');
    assert.equal(s[0].notice, 'On the OUT side the amber L and the blue R draw as one line: the two channels match exactly.');
    assert.equal(s[1].notice, 'OUT goes flat and reads SILENCE: THE TWO SIDES ERASED EACH OTHER. In MONO you hear nothing at all.');
    assert.equal(s[1].why, 'Multiplying by −1 makes each value in R the mirror of the matching value in L, so L + R is zero at every moment.');
    assert.equal(s[2].notice, 'The trace on the OUT side shrinks to a nearly flat line, and the tone nearly vanishes.');
    assert.equal(s[3].notice, 'The trace on the OUT side grows back to nearly full height, and the tone is back.');
    assert.equal(s[4].do, 'Keep MONO (L+R) and DELAY R at 1.1 ms. Tap SOURCE and pick PINK NOISE, then tap FLIP R and switch it back and forth.');
    assert.equal(s[4].notice, 'The noise sounds hollow and combed either way: the notches move but stay. The display draws only the 440 Hz part of the noise, so it can’t show the comb.');
    assert.equal(s[5].do, 'Set FLIP R to NORMAL and double-tap the DELAY R slider to return to 0 ms.');
    assert.equal(s[5].notice, 'The comb clears and the noise sounds full again. On the OUT side the trace is back to full height.');
    // RATCHET (addendum): no NOTICE or DO points at a LAB NOTES part, which sits under the card.
    for (const x of s) for (const t of [x.do, x.notice]) assert.doesNotMatch(t, /LAB NOTES|DESIGNED RESPONSE|CORRELATION|\bscope\b/, t);
    // "lane" is not a word on screen: the slider is.
    for (const x of s) assert.doesNotMatch(x.do, /\blane\b/, x.do);
  });
  it('every anchor names a real key, readout or spot on this page; no NOTICE anchors a LAB NOTES part (addendum)', () => {
    for (const s of walk.steps) for (const a of [...asList(s.anchor), ...asList(s.noticeAnchor)]) assert.ok(valid.has(a), `${s.id}: ${a}`);
    for (const c of walk.tour) for (const a of [...asList(c.anchor), ...(c.introduces ?? [])]) assert.ok(valid.has(a), `${c.id}: ${a}`);
    for (const a of walk.introduces) assert.ok(valid.has(a), a);
    for (const s of walk.steps) for (const a of [...asList(s.anchor), ...asList(s.noticeAnchor)]) assert.doesNotMatch(a, /^well:/, `${s.id}: ${a} sits under the card`);
  });
  it('every DO step has a done rule; every value equals a real chip value exactly, or sits on the fader’s grid', () => {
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
        }
      }
    }
  });
  it('DELAY R: "1.1 ms" accepts exactly 1.1 on the fader’s 0.1 ms grid, "0 ms" exactly 0', () => {
    const accepts = (r: Rule) => GRID.filter((v) => E.leafHolds(r, { delayr: v }));
    const leaf = (id: string, pick: (r: Rule) => boolean) => E.ruleLeaves(step(id).done as Rule).find((r: Rule) => 'param' in r && r.param === 'delayr' && pick(r)) as Rule;
    for (const id of ['phase.delay', 'phase.undo', 'phase.noise']) assert.deepEqual(accepts(leaf(id, () => true)), [1.1], id);
    for (const id of ['phase.play', 'phase.flip', 'phase.clear']) assert.deepEqual(accepts(leaf(id, () => true)), [0], id);
    // − / + step exactly 0.1 ms: 1.1 ms is 11 taps from 0.
    assert.equal(Math.round(11 * 0.1 * 10) / 10, 1.1);
  });
  it('NEXT waits only where a NOTICE is heard, not seen: steps 5 and 6 (the comb); steps 1–4 are drawn on the OUT side', () => {
    assert.deepEqual(walk.steps.filter((s) => s.needsSound).map((s) => s.id), ['phase.noise', 'phase.clear']);
    for (const s of walk.steps.filter((x) => x.needsSound)) assert.match(s.notice, /\bsounds?\b/, s.id);
  });
});

describe('3. budgets and wording', () => {
  it('DO / NOTICE / WHY and every Tour line fit the budgets; the end card too', () => {
    for (const s of walk.steps) {
      assert.ok(s.do.length <= T.WALK_BUDGET.do, `${s.id} DO ${s.do.length}`);
      assert.ok(s.notice.length <= T.WALK_BUDGET.notice, `${s.id} NOTICE ${s.notice.length}`);
      assert.ok(s.why.length <= T.WALK_BUDGET.why, `${s.id} WHY ${s.why.length}`);
    }
    for (const c of walk.tour) assert.ok(c.line.length <= T.WALK_BUDGET.tourLine, `${c.id} ${c.line.length}`);
    for (const c of walk.tour) for (const r of c.requires ?? []) assert.ok(r.restore.length <= T.WALK_BUDGET.tourLine, `${c.id} restore`);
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
  it('"At the start settings" is never said (addendum); the walk’s own lines never point at LAB NOTES', () => {
    for (const t of allTexts()) assert.doesNotMatch(t.text, /start settings/i, t.id);
    for (const t of allTexts().filter((x) => !/\.(do|notice|why)$/.test(x.id))) assert.doesNotMatch(t.text, /LAB NOTES|DESIGNED RESPONSE|CORRELATION|\bscope\b/, t.id);
  });
  it('glass boxes sit inside the display (0–1); IN left of the stage, OUT right of it', () => {
    for (const [k, b] of Object.entries(walk.glass ?? {}) as [string, { x: number; y: number; w: number; h: number }][]) {
      assert.ok(b.x >= 0 && b.y >= 0 && b.w > 0 && b.h > 0 && b.x + b.w <= 1.0001 && b.y + b.h <= 1.0001, k);
    }
    assert.ok(walk.glass!.in.x + walk.glass!.in.w <= 0.42 && walk.glass!.out.x >= 0.42, 'IN left of the stage, OUT right of it');
    assert.deepEqual(Object.keys(walk.glass!).sort(), ['in', 'out']);
  });
});

describe('4. tour: one card per thing on screen, in screen order', () => {
  const controlOf = (a: string) => (a === 'play' ? 'play' : a.replace(/^(key|lane|chip):/, ''));
  const LABEL: Record<string, RegExp> = { delayr: /DELAY R/, flipr: /FLIP R/, listen: /LISTEN/, src: /SOURCE/, play: /play button/, display: /display/i };
  const word = (a: string) => LABEL[a === 'display' ? 'display' : controlOf(a.replace(/^bezel:/, ''))] ?? /$^/;
  it('every dock key, every readout and the display is introduced, each by a card that names it', () => {
    const need = ['display', 'play', 'lane:delayr', 'key:delayr', 'key:flipr', 'key:listen', 'key:src', ...BEZEL.map((b) => `bezel:${b}`)];
    for (const n of need) assert.ok(walk.introduces.includes(n as never), `${n} is not introduced`);
    for (const a of walk.introduces) {
      const ok = walk.tour.some((c) => (c.introduces ?? []).includes(a) && word(a).test(c.line));
      assert.ok(ok, `${a}: no card names it`);
    }
  });
  it('one card per dock control, in dock order, then ▶; never one card for the whole dock', () => {
    const cards = walk.tour.filter((c) => (c.introduces ?? []).some((a) => /^(key:|lane:|play$)/.test(a)));
    assert.deepEqual(cards.map((c) => controlOf((c.introduces ?? [])[0])), ['delayr', 'flipr', 'listen', 'src', 'play']);
    assert.deepEqual(walk.tour.map((c) => c.id), ['display', 'readouts', 'delayr', 'flipr', 'listen', 'src', 'play']);
    for (const c of walk.tour) assert.ok(!asList(c.anchor).includes('dock'), c.id);
  });
  it('the readouts card names them in bezel order: FLIP R, DELAY R, LISTEN', () => {
    const r = walk.tour.find((c) => c.id === 'readouts')!;
    assert.ok(r.line.indexOf('FLIP R') < r.line.indexOf('DELAY R') && r.line.indexOf('DELAY R') < r.line.indexOf('LISTEN'));
    assert.deepEqual(r.introduces, ['bezel:flipr', 'bezel:delayr', 'bezel:listen']);
    assert.match(r.line, /Long-press one for its lesson\.$/);
  });
  it('RATCHET: DELAY R’s key and slider are ONE card that pulses the slider; no two cards in a row ask for the same action', () => {
    const d = walk.tour.filter((c) => (c.introduces ?? []).some((a) => controlOf(a) === 'delayr'));
    assert.equal(d.length, 1);
    assert.deepEqual([...(d[0].introduces ?? [])].sort(), ['key:delayr', 'lane:delayr']);
    assert.deepEqual(d[0].tapTargets, ['lane:delayr']);
    assert.doesNotMatch(d[0].line, /Tap DELAY R/, 'DELAY R is already on the slider');
    const action = (c: (typeof walk.tour)[number]) => [...new Set((c.tapTargets ?? []).map(controlOf))].sort().join('|');
    for (let i = 1; i < walk.tour.length; i++) {
      const a = action(walk.tour[i - 1]);
      if (a) assert.notEqual(action(walk.tour[i]), a, `${walk.tour[i - 1].id} → ${walk.tour[i].id}`);
    }
  });
  it('the connection: each control card lights its readout and the part of the display it changes', () => {
    const lit = (id: string) => asList(walk.tour.find((c) => c.id === id)!.anchor);
    for (const [id, cell] of [['delayr', 'bezel:delayr'], ['flipr', 'bezel:flipr'], ['listen', 'bezel:listen']]) assert.ok(lit(id).includes(cell as never), `${id} → ${cell}`);
    for (const id of ['delayr', 'flipr', 'listen']) assert.ok(lit(id).includes('glass:out' as never), `${id} → OUT`);
    assert.ok(lit('src').includes('glass:in' as never), 'SOURCE → IN');
    for (const s of walk.steps) assert.ok(asList(s.anchor).some((a) => /^glass:/.test(a)), `${s.id}: no part of the display`);
    for (const s of walk.steps) assert.ok(asList(s.noticeAnchor ?? s.anchor).some((a) => /^(glass:|bezel:|key:)/.test(a)), `${s.id}: NOTICE points at nothing on screen`);
  });
  it('touch lights: SOURCE and ▶ have keys of their own; each control has a watch spot', () => {
    assert.equal(TO.paramControl(walk, 'source'), 'src');
    assert.equal(TO.paramControl(walk, 'playing'), 'play');
    assert.equal(TO.paramControl(walk, 'flipr'), 'flipr');
    for (const c of ['lane:delayr', 'key:delayr', 'key:flipr', 'key:listen', 'key:src', 'play']) {
      assert.ok(TO.watchSpots(walk, c).some((a: string) => /^(glass:|bezel:)/.test(a)), `${c}: no watch spot`);
    }
  });
});

describe('5. tap targets: named, registered, in word order', () => {
  const ok = tapAnchors();
  const texts = (): { id: string; text: string; taps: string[] }[] => [
    { id: 'intro', text: `${walk.walkIntro!.learn} ${walk.walkIntro!.next}`, taps: walk.introTapTargets ?? [] },
    ...walk.tour.map((c) => ({ id: `tour.${c.id}`, text: c.line, taps: c.tapTargets ?? [] })),
    ...walk.steps.map((s) => ({ id: s.id, text: [...(s.keep ?? []).map((k) => k.hint), s.do].join(' '), taps: s.tapTargets ?? [] })),
    { id: 'free', text: `${walk.freePlay} ${ST.SCREEN_INTRO_WALK_NOTE}`, taps: walk.freeTapTargets ?? [] },
  ];
  /** The words a target goes by on screen. */
  const WORDS: Record<string, RegExp> = {
    delayr: /DELAY R/, flipr: /FLIP R|NORMAL|FLIPPED Ø/, listen: /LISTEN|STEREO|MONO \(L\+R\)/,
    src: /SOURCE|SINE 440 Hz|PINK NOISE/, play: /play button/, guideMe: /GUIDE ME/, info: /ⓘ/,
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
  it('the tour cards pulse their own key; the steps pulse the kept values first, then key → chip → next key', () => {
    for (const c of walk.tour.filter((x) => x.id !== 'display' && x.id !== 'readouts')) assert.deepEqual(c.tapTargets, (c.introduces ?? []).slice(0, 1), c.id);
    assert.deepEqual(step('phase.play').tapTargets, ['key:flipr', 'chip:flipr', 'lane:delayr', 'key:src', 'chip:src', 'play']);
    assert.deepEqual(step('phase.flip').tapTargets, ['lane:delayr', 'key:flipr', 'chip:flipr', 'key:listen', 'chip:listen']);
    assert.deepEqual(step('phase.delay').tapTargets, ['key:listen', 'chip:listen', 'key:flipr', 'chip:flipr', 'lane:delayr']);
    assert.deepEqual(step('phase.undo').tapTargets, ['key:listen', 'chip:listen', 'lane:delayr', 'key:src', 'chip:src', 'key:flipr', 'chip:flipr']);
    assert.deepEqual(step('phase.noise').tapTargets, ['key:listen', 'chip:listen', 'lane:delayr', 'key:src', 'chip:src', 'key:flipr', 'chip:flipr']);
    assert.deepEqual(step('phase.clear').tapTargets, ['key:flipr', 'chip:flipr', 'lane:delayr']);
  });
  const now = (id: string, st: Record<string, unknown>, tray: string | null = null) => {
    const s = step(id);
    return TT.pulseTargets(s.tapTargets!, { walk, rule: s.done, keep: (s.keep ?? []).map((k) => k.rule), state: { ...START, ...st }, used: new Set<string>(), tray }, () => true);
  };
  it('the pulse walks the DO one target at a time; a kept value is pulsed only while it is off', () => {
    // Step 1 from the start: FLIP R and DELAY R are right, so SOURCE is already right too: ▶.
    assert.deepEqual(now('phase.play', {}), ['play']);
    assert.deepEqual(now('phase.play', { source: 'pink' }), ['key:src']);
    assert.deepEqual(now('phase.play', { source: 'pink' }, 'src'), ['chip:src']);
    assert.deepEqual(now('phase.play', { flipr: 1 }), ['key:flipr']);
    assert.deepEqual(now('phase.play', { delayr: 2 }), ['lane:delayr']);
    // Step 2: FLIP R, then LISTEN.
    assert.deepEqual(now('phase.flip', {}), ['key:flipr']);
    assert.deepEqual(now('phase.flip', { flipr: 1 }), ['key:listen']);
    assert.deepEqual(now('phase.flip', { flipr: 1 }, 'listen'), ['chip:listen']);
    // Step 3 (MONO kept): FLIP R back, then the slider.
    assert.deepEqual(now('phase.delay', { flipr: 1, listen: 1 }), ['key:flipr']);
    assert.deepEqual(now('phase.delay', { listen: 1 }), ['lane:delayr']);
    assert.deepEqual(now('phase.delay', { flipr: 1, listen: 0 }), ['key:listen'], 'MONO lost: its keep pulses first');
    // Step 5: PINK NOISE, then FLIP R.
    assert.deepEqual(now('phase.noise', { flipr: 1, listen: 1, delayr: 1.1 }), ['key:src']);
    assert.deepEqual(now('phase.noise', { flipr: 1, listen: 1, delayr: 1.1, source: 'pink' }), ['key:flipr']);
  });
});

describe('6. the text is always true for what is on screen', () => {
  it('every step and card declares what its NOTICE / line needs (an empty list = checked, needs nothing)', () => {
    for (const s of walk.steps) assert.ok(Array.isArray(s.requires), s.id);
    for (const c of walk.tour) assert.ok(Array.isArray(c.requires), c.id);
  });
  it('what each NOTICE needs is pinned: the done rule or a requirement holds it', () => {
    const pins = (s: Step, f: (r: Rule) => boolean) => [...E.ruleLeaves(s.done as Rule), ...(s.requires ?? []).flatMap((r) => E.ruleLeaves(r.rule))].some(f);
    const is = (param: string, v: number | string) => (r: Rule) => ('param' in r && r.param === param && 'eq' in r && r.eq === v) || ('state' in r && r.state === param && r.eq === v);
    const delay = (v: number) => (r: Rule) => 'param' in r && r.param === 'delayr' && E.leafHolds(r, { delayr: v }) && !E.leafHolds(r, { delayr: v + 0.1 });
    // 1: one line, +1.00 → NORMAL, 0 ms.
    assert.ok(pins(step('phase.play'), is('flipr', 0)) && pins(step('phase.play'), delay(0)));
    // 2: −1.00, flat, silence → FLIPPED, MONO, 0 ms.
    assert.ok(pins(step('phase.flip'), is('flipr', 1)) && pins(step('phase.flip'), is('listen', 1)) && pins(step('phase.flip'), delay(0)));
    // 3: −0.99, the tone nearly vanishes → NORMAL, MONO, 1.1 ms, SINE.
    for (const f of [is('flipr', 0), is('listen', 1), delay(1.1), is('source', 'sine')]) assert.ok(pins(step('phase.delay'), f));
    // 4: +0.99, the tone is back → FLIPPED, MONO, 1.1 ms, SINE.
    for (const f of [is('flipr', 1), is('listen', 1), delay(1.1), is('source', 'sine')]) assert.ok(pins(step('phase.undo'), f));
    // 5: hollow either way → PINK, MONO, 1.1 ms.
    for (const f of [is('source', 'pink'), is('listen', 1), delay(1.1)]) assert.ok(pins(step('phase.noise'), f));
    // 6: the comb clears → NORMAL, 0 ms, still PINK in MONO.
    for (const f of [is('flipr', 0), delay(0), is('source', 'pink'), is('listen', 1)]) assert.ok(pins(step('phase.clear'), f));
  });
  it('RATCHET (addendum): a step’s `requires` never names a value the NEXT step’s card asks to change — that is a `keep`', () => {
    for (let i = 0; i + 1 < walk.steps.length; i++) {
      for (const r of walk.steps[i].requires ?? []) assert.equal(RQ.nextTaskBreaks(r, walk.steps[i + 1]), false, `${walk.steps[i].id}: ${JSON.stringify(r.rule)}`);
    }
  });
  it('every keep is part of its step’s done rule (the engine counts only done + requires)', () => {
    for (const s of walk.steps) for (const k of s.keep ?? []) assert.ok(JSON.stringify(s.done).includes(JSON.stringify(k.rule)), `${s.id}: ${k.hint}`);
  });
  it('the FLIP R and DELAY R cards in MONO: the restore line (STEREO) is added; THE DISPLAY and LISTEN need nothing', () => {
    const card = (id: string) => walk.tour.find((c) => c.id === id)!;
    for (const id of ['delayr', 'flipr']) {
      assert.equal(RQ.viewRestore({ kind: 'tour', at: 3, card: card(id), first: false }, START), null);
      const r = RQ.viewRestore({ kind: 'tour', at: 3, card: card(id), first: false }, { ...START, listen: 1 });
      assert.ok(r, id);
      assert.deepEqual(r.lines, ['To see L (left) and R (right) apart on the OUT side, tap LISTEN and pick STEREO: MONO (L+R) draws their sum as one line.']);
      assert.deepEqual(r.tap, ['key:listen', 'chip:listen']);
    }
    for (const id of ['display', 'readouts', 'listen', 'src', 'play']) assert.equal(RQ.viewRestore({ kind: 'tour', at: 1, card: card(id), first: false }, { ...START, listen: 1, flipr: 1, delayr: 4.4, source: 'pink' }), null, id);
  });
  it('step 1 after a tour that moved things: the "First, …" lines lead, in order; from the start, the DO alone', () => {
    assert.deepEqual(RQ.stepDoNow(step('phase.play'), START).lead, []);
    assert.deepEqual(RQ.stepDoNow(step('phase.play'), { ...START, flipr: 1, delayr: 2.3 }).lead, [
      'First, FLIP R needs to read NORMAL: tap FLIP R and pick NORMAL.',
      'Then DELAY R needs to read 0 ms: double-tap the DELAY R slider.',
    ]);
  });
  it('step 3 with LISTEN on STEREO, step 3 on PINK NOISE, step 5 on SINE: the right line leads', () => {
    assert.deepEqual(RQ.stepDoNow(step('phase.delay'), { ...START, flipr: 1 }).lead, ['First, LISTEN needs to read MONO (L+R): tap LISTEN and pick MONO (L+R).']);
    assert.deepEqual(RQ.stepDoNow(step('phase.delay'), { ...START, listen: 1, source: 'pink' }).lead, ['First, this step is about the tone: tap SOURCE and pick SINE 440 Hz (hertz).']);
    assert.deepEqual(RQ.stepDoNow(step('phase.noise'), { ...START, listen: 1, delayr: 1.1, flipr: 1 }).lead, [], 'PINK NOISE is the task itself, not a precondition');
    assert.deepEqual(RQ.stepDoNow(step('phase.undo'), { ...START, listen: 1, delayr: 1.1, source: 'pink' }).lead, ['First, SOURCE needs to read SINE 440 Hz: tap SOURCE and pick SINE 440 Hz.']);
  });
  it('step 5’s NOTICE on its NEEDS SOUND card: switching LISTEN to STEREO or the source to SINE swaps it for its restore', () => {
    const v = { kind: 'listen' as const, at: 0, step: step('phase.noise'), n: 5, done: true };
    const base = { ...START, source: 'pink', listen: 1, delayr: 1.1, flipr: 1 };
    assert.equal(RQ.viewRestore(v, base), null);
    assert.deepEqual(RQ.viewRestore(v, { ...base, listen: 0 })!.lines, ['To hear the comb, L (left) and R (right) must be added: tap LISTEN and pick MONO (L+R).']);
    assert.deepEqual(RQ.viewRestore(v, { ...base, source: 'sine' })!.lines, ['This step is about the noise: tap SOURCE and pick PINK NOISE.']);
    // Step 6's task (FLIP R NORMAL, 0 ms) never flips it either.
    assert.equal(RQ.viewRestore(v, { ...base, flipr: 0, delayr: 0 }), null);
    // Step 6's own NOTICE, heard too, keeps the same two requirements.
    const v6 = { kind: 'listen' as const, at: 0, step: step('phase.clear'), n: 6, done: true };
    assert.equal(RQ.viewRestore(v6, { ...base, flipr: 0, delayr: 0 }), null);
    assert.deepEqual(RQ.viewRestore(v6, { ...base, flipr: 0, delayr: 0, listen: 0 })!.lines, ['To hear the comb, L (left) and R (right) must be added: tap LISTEN and pick MONO (L+R).']);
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

describe('7. the whole walk, done as a student does it, from the start settings', () => {
  const items = F.walkItems(walk);
  const first = items.findIndex((it: { kind: string }) => it.kind === 'step');
  type V = { kind: string; n?: number; notice?: { n: number; step: { id: string } } };
  const at = (id: string) => items.findIndex((it: { kind: string; step?: { id: string } }) => it.kind === 'step' && it.step?.id === id);
  it('each step completes from where the one before leaves it, in order, then Free play with step 6’s NOTICE', () => {
    let s: Record<string, number | string | boolean> = { ...START };
    const r = F.createWalkRunner(walk, s, first);
    const go = (o: Record<string, number | string | boolean>) => {
      s = { ...s, ...o };
      r.setState(s);
    };
    const n = () => (r.view() as V).n;
    assert.equal(n(), 1);
    go({ playing: true });
    assert.equal(n(), 2, 'SINE 440 Hz, NORMAL and 0 ms are the start: ▶ alone does step 1');
    go({ flipr: 1 });
    assert.equal(n(), 2);
    go({ listen: 1 });
    assert.equal(n(), 3);
    go({ flipr: 0 });
    go({ delayr: 1 });
    assert.equal(n(), 3, '1.0 ms is not 1.1 ms');
    go({ delayr: 1.1 });
    assert.equal(n(), 4);
    go({ flipr: 1 });
    assert.equal(n(), 5);
    go({ flipr: 0 });
    go({ flipr: 1 });
    assert.equal(n(), 5, 'switching FLIP R on SINE does not count');
    go({ source: 'pink' });
    go({ flipr: 0 });
    assert.equal(n(), 5, 'one way is half the task');
    go({ flipr: 1 });
    // NEEDS SOUND: step 5's NOTICE waits on NEXT (the comb is heard, not drawn).
    assert.equal((r.view() as V).kind, 'listen');
    assert.equal(n(), 5);
    go({ flipr: 0 });
    assert.equal((r.view() as V).kind, 'listen', 'a change while listening is not step 6');
    r.next();
    assert.equal((r.view() as V).kind, 'do');
    assert.equal(n(), 6);
    go({ flipr: 1 });
    go({ flipr: 0 });
    assert.equal(n(), 6);
    go({ delayr: 0 });
    assert.equal((r.view() as V).kind, 'listen', 'step 6 is heard too');
    assert.equal(n(), 6);
    r.next();
    const v = r.view() as V;
    assert.equal(v.kind, 'free');
    assert.equal(v.notice, undefined, 'its NOTICE was read on the listen card');
  });
  it('step 2 in either order: MONO first, then the flip, also counts at once', () => {
    let s: Record<string, number | string | boolean> = { ...START, playing: true, listen: 1 };
    const r = F.createWalkRunner(walk, s, at('phase.flip'));
    s = { ...s, flipr: 1 };
    r.setState(s);
    assert.equal((r.view() as V).n, 3);
  });
  it('step 2 with DELAY R off 0 ms: the flat line is not there, so it does not count until DELAY R is back', () => {
    let s: Record<string, number | string | boolean> = { ...START, playing: true, delayr: 0.5 };
    const r = F.createWalkRunner(walk, s, at('phase.flip'));
    s = { ...s, flipr: 1, listen: 1 };
    r.setState(s);
    assert.equal((r.view() as V).n, 2);
    s = { ...s, delayr: 0 };
    r.setState(s);
    assert.equal((r.view() as V).n, 3);
  });
  it('step 3: the slider is judged on release, then the 1 s beat', () => {
    let s: Record<string, number | string | boolean> = { ...START, listen: 1, flipr: 0 };
    const r = F.createWalkRunner(walk, s, at('phase.delay'), { deferDone: true });
    const g = SG.createDoneGate(() => r);
    const feed = (o: Record<string, number>, dragging: boolean, t: number) => {
      s = { ...s, ...o };
      return g.change(s, dragging, t);
    };
    assert.equal(feed({ delayr: 1.1 }, true, 0), 'held', 'never mid-drag');
    assert.equal(feed({}, false, 10), 'done');
    assert.equal(g.tick(1009), false);
    assert.equal(g.tick(1010), true);
    assert.equal((r.view() as V).n, 4);
  });
  it('Show me: every step but ▶ (step 1) can be shown, source picks included', () => {
    const setters = Object.fromEntries([...PARAMS.map((p) => p.name), 'source'].map((n) => [n, { set: () => {} }]));
    const showable = walk.steps.filter((s) => s.done && E.ruleShowable(s.done, setters)).map((s) => s.id);
    // A source pick has a setter (evaluate.ts ruleShowable, Limiter builder 2026-11-30); ▶ never.
    assert.deepEqual(showable, ['phase.flip', 'phase.delay', 'phase.undo', 'phase.noise', 'phase.clear']);
    assert.deepEqual(E.showMePlan(step('phase.delay').done as Rule, { ...START, listen: 1, flipr: 1 }), [
      { param: 'flipr', value: 0 },
      { param: 'delayr', value: 1.1 },
    ]);
    assert.deepEqual(E.showMePlan(step('phase.clear').done as Rule, { ...START, flipr: 1, delayr: 1.1 }), [
      { param: 'flipr', value: 0 },
      { param: 'delayr', value: 0 },
    ]);
  });
});

describe('8. words: every instruction names what to tap, what opens, what to pick, exactly as drawn', () => {
  /** Every option label the Phase page draws. */
  const LABELS = new Set<string>([...PHASE.matchAll(/\{ label: '([^']+)', value:/g)].map((m) => m[1]));
  LABELS.add('SINE 440 Hz');
  LABELS.add('PINK NOISE');
  const cfg = code('src/screens/lab/fxLabConfigs.tsx');
  assert.match(cfg, /const SRC_PINK = \{ label: 'PINK NOISE'/);
  assert.match(cfg, /const srcSine = \(hz: number\) => \(\{ label: `SINE \$\{hz\} Hz`/);
  /** Option-like words in an instruction. */
  const quoted = (t: string): string[] => [...t.matchAll(/FLIPPED Ø|NORMAL|STEREO|MONO \(L\+R\)|SINE \d+ Hz|PINK NOISE/g)].map((m) => m[0]);
  const texts = () => [
    ...walk.tour.map((c) => ({ id: `tour.${c.id}`, text: c.line, tray: ['flipr', 'listen', 'src'].includes(c.id) })),
    ...walk.tour.flatMap((c) => (c.requires ?? []).map((r) => ({ id: `tour.${c.id}.restore`, text: r.restore, tray: false }))),
    ...walk.steps.map((s) => ({ id: s.id, text: [...(s.keep ?? []).map((k) => k.hint), s.do].join(' '), tray: false })),
    ...walk.steps.flatMap((s) => (s.requires ?? []).map((r) => ({ id: `${s.id}.restore`, text: r.restore, tray: false }))),
  ];
  it('RATCHET: a tour card that opens a row says so, says what to pick, and names every chip', () => {
    for (const t of texts().filter((x) => x.tray)) {
      assert.match(t.text, /\bA row of settings opens\b/, `${t.id}: does not say what opens`);
      assert.match(t.text, /\bpick\b/, `${t.id}: does not say what to pick`);
      assert.ok(quoted(t.text).length > 0, t.id);
    }
    assert.match(walk.tour.find((c) => c.id === 'flipr')!.line, /pick NORMAL or FLIPPED Ø \(Ø means flipped upside down\)/);
    assert.match(walk.tour.find((c) => c.id === 'listen')!.line, /pick STEREO or MONO \(L\+R\)/);
    assert.match(walk.tour.find((c) => c.id === 'src')!.line, /pick SINE 440 Hz \(hertz\) or PINK NOISE/);
    // The note it points at is the drawing's own words (fxAnim StereoFlow, pinned in section 0).
    assert.match(walk.tour.find((c) => c.id === 'src')!.line, /the 440 Hz part of the noise, PART OF THE NOISE · L = R\.$/);
  });
  it('RATCHET: every option label quoted is drawn on the page, character for character', () => {
    for (const t of texts()) for (const q of quoted(t.text)) assert.ok(LABELS.has(q), `${t.id}: "${q}" is not a label on the page`);
  });
  it('action → result: the tap first, then (its own sentence) what changes and where to look', () => {
    for (const c of walk.tour.filter((x) => ['delayr', 'flipr', 'listen', 'src'].includes(x.id))) {
      assert.match(c.line, c.id === 'delayr' ? /Drag the slider/ : /^Tap [A-Z ]+\./, c.id);
      assert.ok(c.line.split(/(?<=\.)\s+/).length >= 2, `${c.id}: the result is its own sentence`);
      assert.match(c.line, /OUT|IN/, `${c.id}: says where to look`);
    }
  });
  it('the DO names a control inside no group key (this lab has none): every tray is one key', () => {
    assert.doesNotMatch(PHASE, /groups:/);
  });
});

describe('9. the opening card, abbreviations, done lines', () => {
  const PARTS = /[▸▶ⓘ■Ø]|\b(IN|OUT|DELAY R|FLIP R|LISTEN|SOURCE|SINE|PINK|STEREO|MONO|NORMAL|FLIPPED|GUIDE ME|LAB NOTES|DESIGNED RESPONSE|CORRELATION)\b/;
  it('RATCHET: the opening card calms: learn ≤ 90 characters, two sentences, no control or screen-part names', () => {
    const { learn, next } = walk.walkIntro!;
    assert.ok(learn.length <= 90, `${learn.length}`);
    assert.equal(`${learn} ${next}`.split(/(?<=[.!?])\s+/).filter((x) => x.trim()).length, 2);
    assert.doesNotMatch(`${learn} ${next}`, PARTS);
    assert.doesNotMatch(`${learn} ${next}`, /\byour\b/i);
    assert.match(next, /^You’ll flip and delay one side yourself/);
  });
  const map = walk.abbreviations ?? {};
  const TOKEN: Record<string, RegExp> = { L: /\bL\b/, R: /\bR\b/, ms: /\d\s?ms\b/, Hz: /\bHz\b/ };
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
  it('the map: L (left), R (right), ms (milliseconds), Hz (hertz)', () => {
    assert.deepEqual(map, { L: 'left', R: 'right', ms: 'milliseconds', Hz: 'hertz' });
  });
  it('RATCHET: the first card that uses each short form writes it out; a line that can show any time always does', () => {
    for (const abbr of Object.keys(map)) {
      const first = inOrder().find((t) => TOKEN[abbr].test(t.text));
      if (first) assert.ok(explained(first.text, abbr), `${abbr} first appears on ${first.id} without (${map[abbr]})`);
    }
    for (const t of anyTime()) for (const abbr of Object.keys(map)) if (TOKEN[abbr].test(t.text)) assert.ok(explained(t.text, abbr), `${t.id}: ${abbr} not written out`);
  });
  it('RATCHET: every ALL-CAPS short word (2–5 letters) is a plain word or an on-screen label, or it is in the map', () => {
    const KNOWN = new Set(['IN', 'OUT', 'DELAY', 'FLIP', 'MONO', 'SINE', 'PINK', 'NOISE', 'PART', 'OF', 'THE', 'TWO', 'SIDES', 'EACH', 'OTHER', 'LAB', 'NOTES', 'ANTI', 'PHASE', 'GUIDE', 'ME', 'STEP', 'BY']);
    const unknown = new Set<string>();
    for (const t of [...inOrder(), ...anyTime()]) for (const m of t.text.matchAll(/\b[A-Z]{2,5}\b/g)) if (!KNOWN.has(m[0]) && !(m[0] in map)) unknown.add(m[0]);
    assert.deepEqual([...unknown], []);
  });
  it('RATCHET: every step says what the student did: ≤ 60 characters, "You …", the exact labels', () => {
    for (const s of walk.steps) {
      assert.ok(s.doneLine && s.doneLine.length <= SG.DONE_LINE_MAX, `${s.id}: ${s.doneLine?.length}`);
      assert.match(s.doneLine!, /^You /, s.id);
    }
    assert.equal(step('phase.play').doneLine, 'You picked SINE 440 Hz and pressed play.');
    assert.equal(step('phase.delay').doneLine, 'You set FLIP R to NORMAL and DELAY R to 1.1 ms.');
  });
});
