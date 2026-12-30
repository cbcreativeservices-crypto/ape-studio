/**
 * Guided walkthrough — ENGINE GAPS found by the wave-1 builders (2026-11-29).
 * Every one is a GENERAL rule for every walk (docs/walkthrough/CALLOUT_RULEBOOK.md),
 * never a one-lab patch, and each is pinned here over EVERY registered walk
 * (fxWalkFor for every lab, plus DELAY_WALK):
 *
 *   A. Flanger: the step card sat over the open MIX tray whose 50% EVEN chip
 *      its own "First, …" line asked for (rules 10, 12, 29). Every tap target
 *      the card names — its words', its preconditions', its restores' — is
 *      HARD keep-out; an open tray the card names (its key, or a chip in it)
 *      is HARD, never the give-up-first tier; and a card is never placed from
 *      the last card's layout.
 *   B. Flanger: a NOTICE rolled in above the next step's DO kept judging its
 *      `requires`, so doing the very next task flipped it to "set it back"
 *      (rule 15). A rolled-in NOTICE is never judged on a value the next step's
 *      card asks the student to set.
 *   R1. Reverb: a Tour card about the slider said "Drag the slider" while the
 *      slider held TEMPO: it now says "Tap RT60 first to put it on the slider."
 *   R2. Reverb: the end card sat on the OUT side while its NOTICE said "Only the wash
 *      is left on OUT": a free card carrying a NOTICE keeps its spots clear.
 *   R3. Reverb: the display card landed square on the display with a tray
 *      open: when a SOFT spot must be given up, the card covers the least of it.
 *   R4. Reverb / Flanger: "Skip this step ›" / "Show me" / NEXT › cut off at a
 *      squeezed card's foot: the foot's controls never give way; the words scroll.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const FAKE_AS =
  'data:text/javascript,' +
  encodeURIComponent(`
    const s = new Map();
    export default {
      async getItem(k) { return s.has(k) ? s.get(k) : null; },
      async setItem(k, v) { s.set(k, String(v)); },
      async removeItem(k) { s.delete(k); },
      async getAllKeys() { return [...s.keys()]; },
      async multiRemove(ks) { for (const k of ks) s.delete(k); },
    };`);
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === '@react-native-async-storage/async-storage') return { url: FAKE_AS, shortCircuit: true };
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier)) {
      const candidate = new URL(specifier + '.ts', context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
      const index = new URL(specifier + '/index.ts', context.parentURL);
      if (existsSync(fileURLToPath(index))) return { url: index.href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const code = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

const RQ = await import('../src/features/lab/walkthrough/requires.ts');
const TT = await import('../src/features/lab/walkthrough/tapTargets.ts');
const LY = await import('../src/features/lab/walkthrough/layout.ts');
const SP = await import('../src/features/lab/walkthrough/spots.ts');
const E = await import('../src/features/lab/walkthrough/evaluate.ts');
const TO = await import('../src/features/lab/walkthrough/touch.ts');
const { DELAY_WALK, fxWalkFor } = await import('../src/screens/lab/fxWalks.ts');
const { LAB_LESSONS } = await import('../src/features/lab/guidedLessons/content.ts');

type Walk = typeof DELAY_WALK;
type Step = Walk['steps'][number];
type Rule = NonNullable<Step['done']>;
type View = Parameters<typeof RQ.viewRestore>[0];
type State = Record<string, number | string | boolean | undefined>;
type Rect = { x: number; y: number; w: number; h: number };

/** EVERY registered walk: Delay, and every lab fxWalkFor knows. */
const WALKS: Walk[] = [
  DELAY_WALK,
  ...Object.keys(LAB_LESSONS)
    .map((id) => fxWalkFor(id as never))
    .filter((w): w is Walk => w != null && w !== DELAY_WALK),
];

/** A value that makes a leaf hold, as the page would report it. */
function leafValue(l: Rule): [string, number | string | boolean] | null {
  if ('param' in l) {
    if ('eq' in l) return [l.param, l.eq];
    if ('near' in l) return [l.param, l.near];
    if ('lt' in l) return [l.param, l.show ?? l.lt - Math.max(1e-3, Math.abs(l.lt) * 0.01)];
    const r = l as { min?: number; max?: number; show?: number };
    return [l.param, r.show ?? r.min ?? r.max ?? 0];
  }
  if ('state' in l) return [l.state, l.eq === undefined ? true : l.eq];
  if ('tray' in l) return ['tray', l.tray];
  return null;
}
/** The moves that make a rule hold, in order (an `all`'s plain rules, then its `seq`s in turn). */
function movesOf(rule: Rule | undefined): [string, number | string | boolean][] {
  if (!rule) return [];
  if ('all' in rule) return [...rule.all.filter((r) => !('seq' in r)).flatMap(movesOf), ...rule.all.filter((r) => 'seq' in r).flatMap(movesOf)];
  if ('seq' in rule) return rule.seq.flatMap(movesOf);
  const v = leafValue(rule);
  return v ? [v] : [];
}
const apply = (s: State, mv: [string, number | string | boolean][]) => {
  const o = { ...s };
  for (const [k, v] of mv) o[k] = v;
  return o;
};

/**
 * THE HAND-OFF CHECK: for every step followed by another (not a NEEDS SOUND
 * step, whose NOTICE is never rolled in), finish the step with its NOTICE's
 * requirements met, then do the next step's task move by move (its "First, …"
 * preconditions, its keep values, its done rule). A NOTICE requirement that
 * held and is broken BY ONE OF THOSE MOVES is a contradiction: the NOTICE
 * would ask the student to undo the task in front of them.
 */
function handoffContradictions(walk: Walk, judged: (v: View, s: State) => { restore: string; rule: Rule }[]): string[] {
  const out: string[] = [];
  const steps = walk.steps;
  for (let i = 0; i + 1 < steps.length; i++) {
    const prev = steps[i];
    const next = steps[i + 1];
    if (prev.needsSound || !prev.done) continue;
    let s: State = apply({}, movesOf(prev.done));
    for (const r of prev.requires ?? []) s = apply(s, movesOf(r.rule));
    const view = { kind: 'do', at: 0, step: next, n: i + 2, notice: { step: prev, n: i + 1, done: true } } as View;
    const metBefore = new Set((prev.requires ?? []).filter((r) => E.ruleLeaves(r.rule).every((l) => E.leafHolds(l, s))).map((r) => r.restore));
    const moves = [...(next.requires ?? []).flatMap((r) => movesOf(r.rule)), ...(next.keep ?? []).flatMap((k) => movesOf(k.rule)), ...movesOf(next.done)];
    const moved = new Set<string>();
    for (const mv of moves) {
      s = apply(s, [mv]);
      moved.add(mv[0]);
      for (const u of judged(view, s)) {
        if (!metBefore.has(u.restore)) continue;
        const ps = E.ruleParams(u.rule).filter((p) => moved.has(p));
        if (ps.length) out.push(`${walk.id} · NOTICE of ${prev.id} flips to "${u.restore}" while ${next.id} sets ${ps.join(', ')}`);
      }
    }
  }
  return [...new Set(out)];
}

/** The engine: what the card judges now (requires.ts noticeRequires). */
const engineJudge = (v: View, s: State) => RQ.unmetRequires(RQ.noticeRequires(v), s);
/** The old behaviour, kept only to prove the check catches the bad case. */
const naiveJudge = (v: View, s: State) => (v.kind === 'do' && v.notice ? RQ.unmetRequires(v.notice.step.requires, s) : []);

/** The Flanger builder's first wiring (gap B): step 1 needs MIX 50% for its NOTICE; step 2 sets MIX to 100%. */
const BAD: Walk = {
  id: 'bad.handoff',
  version: 1,
  title: 'BAD',
  tour: [],
  freePlay: '',
  introduces: [],
  steps: [
    {
      id: 'bad.feedback',
      do: 'Take FDBK from 0% to 70%.',
      notice: 'The peaks rise.',
      why: 'w',
      done: { seq: [{ param: 'fdbk', eq: 0 }, { param: 'fdbk', eq: 0.7 }] },
      requires: [{ rule: { param: 'mix', eq: 0.5 }, restore: 'Set MIX back to 50% EVEN.', tap: ['key:mix', 'chip:mix'] }],
    },
    { id: 'bad.wet', do: 'Set MIX to 100% and FDBK to 40%.', notice: 'Ripples.', why: 'w', done: { all: [{ param: 'mix', eq: 1 }, { param: 'fdbk', eq: 0.4 }] }, requires: [] },
  ],
};

describe('B. a NOTICE in the hand-off is never contradicted by the very next task (rule 15)', () => {
  it('the walks under test: Delay and every wave-1 walk registered', () => {
    assert.ok(WALKS.includes(DELAY_WALK));
    assert.ok(WALKS.length >= 2, WALKS.map((w) => w.id).join(', '));
  });
  it('the check FAILS on the bad case without the engine rule (so it can catch one)', () => {
    const found = handoffContradictions(BAD, naiveJudge);
    assert.equal(found.length, 1, found.join('\n'));
    assert.match(found[0], /NOTICE of bad\.feedback flips to "Set MIX back to 50% EVEN\." while bad\.wet sets mix/);
  });
  it('the engine handles the bad case: the NOTICE is not judged on MIX while step 2 sets it', () => {
    assert.deepEqual(handoffContradictions(BAD, engineJudge), []);
    const v = { kind: 'do', at: 0, step: BAD.steps[1], n: 2, notice: { step: BAD.steps[0], n: 1, done: true } } as View;
    assert.equal(RQ.viewRestore(v, { fdbk: 0.7, mix: 1 }), null, 'MIX 100% is the task: no "set it back"');
    // On its own card (a NEEDS SOUND listen, a free card) the NOTICE is still judged.
    const free = { kind: 'free', at: 9, notice: { step: BAD.steps[0], n: 1, done: true } } as View;
    assert.ok(RQ.viewRestore(free, { fdbk: 0.7, mix: 1 }), 'no next task: the restore line shows');
  });
  it('a requirement the next task does NOT ask about is still judged (the restore stays for a stray change)', () => {
    const step1 = { ...BAD.steps[0], requires: [...(BAD.steps[0].requires ?? []), { rule: { state: 'source', eq: 'pink' }, restore: 'Set SOURCE to PINK NOISE.' }] } as Step;
    const v = { kind: 'do', at: 0, step: BAD.steps[1], n: 2, notice: { step: step1, n: 1, done: true } } as View;
    const r = RQ.viewRestore(v, { fdbk: 0.7, mix: 1, source: 'white' });
    assert.deepEqual(r?.lines, ['Set SOURCE to PINK NOISE.']);
  });
  for (const walk of WALKS) {
    it(`RATCHET ${walk.id}: no step's NOTICE is contradicted by the step after it`, () => {
      assert.deepEqual(handoffContradictions(walk, engineJudge), []);
    });
  }
  it('wired: the host judges the rolled-in NOTICE (its restore, its hold, its announcement) through noticeRequires', () => {
    const host = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
    const req = code('src/features/lab/walkthrough/requires.ts');
    assert.match(req, /const unmet = unmetRequires\(noticeRequires\(v\), state\)\.filter\(\(r\) => !blockedBy\(r\.rule, blocked\)\);/);
    assert.match(host, /const held = ns \? unmetRequires\(noticeRequires\(v\), state\)\.length > 0 : false;/);
    assert.match(host, /const unmet = v \? unmetRequires\(noticeRequires\(v\), stateRef\.current\) : \[\];/);
    assert.doesNotMatch(host, /unmetRequires\(ns\.requires|unmetRequires\(n\.step\.requires/);
  });
});

// ── A. placement: a synthetic Rack Unit at 375 × 667, the same for every FX lab ──

/**
 * The Rack Unit as measured on the Flanger and Delay EXPLORE pages at
 * 375 × 667 (2026-11-29, own tab): tabs to 100, the glass 110–270, the
 * readouts 270–314, the lane 550–598, the dock 542–667, a tray open from 368
 * to 540 with its chip row at 410–457. Keys sit in dock order.
 */
function rackGeometry(walk: Walk, tray: string | null): Record<string, Rect> {
  const keys = walk.introduces.filter((a) => a.startsWith('key:'));
  const bezels = walk.introduces.filter((a) => a.startsWith('bezel:'));
  const g: Record<string, Rect> = {
    tabs: { x: 0, y: 59, w: 375, h: 41 },
    display: { x: 10, y: 110, w: 355, h: 160 },
    readouts: { x: 10, y: 270, w: 355, h: 44 },
    well: { x: 0, y: 391, w: 375, h: 151 },
    play: { x: 323, y: 12, w: 38, h: 38 },
    info: { x: 274, y: 17, w: 31, h: 27 },
    guideMe: { x: 12, y: 470, w: 351, h: 59 },
    lane: { x: 8, y: 550, w: 359, h: 48 },
    dock: { x: 0, y: 542, w: 375, h: 125 },
  };
  const kw = Math.floor(359 / Math.max(1, keys.length));
  keys.forEach((k, i) => (g[k] = { x: 8 + i * kw, y: 605, w: kw - 6, h: 53 }));
  const bw = Math.floor(330 / Math.max(1, bezels.length));
  bezels.forEach((b, i) => (g[b] = { x: 11 + i * bw, y: 270, w: bw, h: 43 }));
  if (tray) {
    g.tray = { x: 8, y: 368, w: 359, h: 172 };
    g[`chip:${tray}`] = { x: 19, y: 410, w: 337, h: 47 };
    // A chip named by its param (chip:rate inside SWEEP) shows in its key's tray.
    for (const [p, c] of Object.entries(walk.paramControls ?? {})) if (c === tray) g[`chip:${p}`] = { x: 19, y: 410, w: 337, h: 47 };
  }
  return g;
}

/** The card's fixed height as it draws at 375 wide (the pilot's measure, plus the "First, …" lines). */
function fixedOf(v: View, s: State): number {
  const ln = (t: string) => Math.max(1, Math.ceil(t.length / LY.CHARS_PER_LINE));
  let h = 16 + 30;
  if (v.kind === 'tour') return h + 6 + ln(v.card.line) * 19 + 6 + 36;
  if (v.kind === 'free') return h + 6 + 19 * 3 + 6 + 36 + (v.notice ? 6 + 15 + ln(LY.firstSentence(v.notice.step.notice)[0]) * 18 : 0);
  if (v.kind === 'do') {
    if (v.notice) h += 6 + ln(v.notice.step.doneLine ?? '') * 19 + 6 + 15 + ln(LY.firstSentence(v.notice.step.notice)[0]) * 18 + 6 + 25;
    const now = RQ.stepDoNow(v.step, s);
    for (const l of now.lead) h += 6 + ln(l) * 19;
    h += 6 + ln(now.text) * 19;
  }
  return h;
}

/** Place one card the way the host does (WalkthroughHost measure + cardKeepOut + placeCard). */
function placeLike(walk: Walk, v: View, s: State, tray: string | null) {
  const W = 375;
  const H = 667;
  const geo = rackGeometry(walk, tray);
  const lane = walk.introduces.find((a) => a.startsWith('lane:'))?.slice(5) ?? null;
  const rectOf = (r: { region: string; box?: Rect }): Rect | null => {
    const m = geo[r.region];
    if (!m) return null;
    return r.box ? LY.glassRect(m, r.box) : m;
  };
  const { restore, doNow } = RQ.cardAsks(v, s);
  const anchors = [...new Set([...SP.viewAnchors(v), ...(restore?.tap ?? []), ...(doNow?.tap ?? [])])];
  const tapList = TT.cardTapTargets(walk, v, s);
  const resolved = anchors.map((a) => SP.resolveAnchor(a, lane, walk.glass)).filter((r): r is NonNullable<typeof r> => r != null);
  const keepKeys = v.kind === 'do' ? (v.step.keep ?? []).filter((k) => !E.ruleLeaves(k.rule).every((l) => E.leafHolds(l, s))).flatMap((k) => E.ruleParams(k.rule).map((p) => `key:${TO.paramControl(walk, p)}`)) : [];
  const own = TT.ownTray(walk, v, tray, [...tapList, ...keepKeys], s);
  if (tray && own) resolved.push({ key: 'tray', region: 'tray', hard: true });
  const lit = resolved.flatMap((r) => {
    const m = rectOf(r);
    return m ? [{ rect: LY.padRect(m), hard: r.hard, key: r.key }] : [];
  });
  const taps = tapList.flatMap((a) => {
    const r = SP.resolveAnchor(a, lane, walk.glass);
    const m = r ? rectOf(r) : null;
    return m ? [{ key: a, rect: LY.padRect(m, LY.TAP_PAD) }] : [];
  });
  const blocks = [geo.dock, geo.lane].map((r) => LY.padRect(r));
  const readOnly = v.kind === 'intro' || (v.kind === 'free' && !v.notice) || !lit.length;
  const rolling = (v.kind === 'do' || v.kind === 'free') && v.notice != null;
  const noticeKeys = new Set<string>(rolling && (v.kind === 'do' || v.kind === 'free') && v.notice ? SP.list(v.notice.step.noticeAnchor ?? v.notice.step.anchor) : []);
  const avoid = tray && !lit.some((l) => l.key === 'tray') ? LY.padRect(geo.tray) : null;
  const named = own;
  const k = LY.cardKeepOut({ lit: readOnly ? [] : lit, taps: taps.map((t) => t.rect), blocks, watch: [], avoid, rolling, noticeKeys, trayNamed: named });
  const minH = fixedOf(v, s);
  const slot = LY.placeCard({ W, H, topLimit: 100, bottomLimit: H, hard: k.hard, soft: k.soft, may: k.may, readouts: k.readouts, primary: readOnly ? null : (lit[0]?.rect ?? null), cardH: minH, minH });
  const h = Math.min(minH, slot.maxHeight);
  const card: Rect = { x: 0, y: slot.top != null ? slot.top : H - (slot.bottom ?? 0) - h, w: W, h };
  return { card, k, taps, named, geo, lit, noticeKeys };
}

/** The tray a requirement's controls open (its first key, or its chip's key). */
function trayOf(walk: Walk, taps: readonly string[]): string | null {
  for (const a of taps) {
    if (a.startsWith('key:')) return a.slice(4);
    if (a.startsWith('chip:')) return walk.paramControls?.[a.slice(5)] ?? a.slice(5);
  }
  return null;
}

/** A state where every rule of the walk's steps reads its first value: then break one requirement. */
function breakValue(l: Rule): [string, number | string | boolean] | null {
  if ('param' in l) {
    if ('eq' in l) return [l.param, typeof l.eq === 'number' ? l.eq + 0.123 : `${l.eq}-not`];
    // Far outside its band, whatever the band (near 0 with tol 2 included).
    if ('near' in l) return [l.param, l.near + Math.max(10, Math.abs(l.near), (l.tol ?? 0) * 3)];
    if ('lt' in l) return [l.param, l.lt + 1];
    const r = l as { min?: number; max?: number };
    return [l.param, r.min != null ? r.min - 1 : (r.max ?? 0) + 1];
  }
  if ('state' in l) return [l.state, l.eq === undefined ? false : `${l.eq}-not`];
  return null;
}

describe('A. the card never covers a tap target or the tray it names — preconditions and restores included (rules 10, 12, 29)', () => {
  it('cardTapTargets: a broken precondition puts its controls first; the words follow', () => {
    for (const walk of WALKS) {
      for (const step of walk.steps) {
        for (const r of step.requires ?? []) {
          if (!r.tap?.length) continue;
          const own = new Set(step.done ? E.ruleParams(step.done) : []);
          if (E.ruleParams(r.rule).some((p) => own.has(p))) continue; // the task itself, not a precondition
          let s: State = {};
          for (const q of step.requires ?? []) s = apply(s, movesOf(q.rule));
          const bv = breakValue(E.ruleLeaves(r.rule)[0]);
          if (!bv) continue;
          s = apply(s, [bv]);
          const v = { kind: 'do', at: 0, step, n: 1 } as View;
          const list = TT.cardTapTargets(walk, v, s);
          for (const a of r.tap) assert.ok(list.includes(a), `${walk.id} ${step.id}: ${a} (precondition) is a tap target`);
          assert.deepEqual(list.slice(0, r.tap.length), [...new Set(r.tap)].slice(0, r.tap.length), `${walk.id} ${step.id}: the precondition pulses first`);
        }
      }
    }
  });
  it('trayNamed: the tray of a named key, or of a named chip (directly or through paramControls)', () => {
    const w = { ...DELAY_WALK, paramControls: { rate: 'sweep', pingpong: 'color' } } as Walk;
    assert.equal(TT.trayNamed(w, 'mix', ['key:mix']), true);
    assert.equal(TT.trayNamed(w, 'mix', ['chip:mix']), true);
    assert.equal(TT.trayNamed(w, 'sweep', ['chip:rate']), true, 'RATE lives in the SWEEP tray');
    assert.equal(TT.trayNamed(w, 'color', ['chip:pingpong']), true);
    assert.equal(TT.trayNamed(w, 'fdbk', ['key:mix', 'chip:mix', 'play', 'lane:fdbk']), false, 'the slider is not the tray');
    assert.equal(TT.trayNamed(w, null, ['key:mix']), false);
  });
  it('cardKeepOut: a tray the card names is HARD; another key’s tray stays in the give-up-first tier', () => {
    const tray = { x: 8, y: 368, w: 359, h: 172 };
    const base = { lit: [], taps: [], blocks: [], watch: [], avoid: tray, rolling: false, noticeKeys: new Set<string>() };
    const named = LY.cardKeepOut({ ...base, trayNamed: true });
    assert.deepEqual(named.hard, [tray]);
    assert.deepEqual(named.may, []);
    const other = LY.cardKeepOut(base);
    assert.deepEqual(other.hard, []);
    assert.deepEqual(other.may, [tray]);
  });
  it('the Flanger case, as data: MIX broken on step 1 with the MIX tray open — the card keeps off the tray and its 50% EVEN chip', () => {
    const flanger = WALKS.find((w) => w.id === 'flanger.explore');
    if (!flanger) return; // not registered on this branch
    const step = flanger.steps[0];
    const s: State = { mix: 1, fdbk: -0.7, center: 2, rate: 0.2, depth: 0.5, source: 'pink', playing: false };
    const v = { kind: 'do', at: 9, step, n: 1 } as View;
    const { card, taps, named, geo } = placeLike(flanger, v, s, 'mix');
    assert.equal(named, true, 'the "First, …" line names the MIX tray');
    assert.ok(!LY.overlaps(card, geo.tray), `card ${JSON.stringify(card)} over the MIX tray`);
    const chip = taps.find((t) => t.key === 'chip:mix');
    assert.ok(chip, 'the 50% EVEN chip is a tap target');
    assert.ok(!LY.overlaps(card, chip.rect));
  });
  for (const walk of WALKS) {
    it(`RATCHET ${walk.id}: every step, every precondition broken with its tray open — the card is never over a tap target, the named tray, the lane or the dock`, () => {
      const bad: string[] = [];
      walk.steps.forEach((step, i) => {
        const cases: { s: State; tray: string | null; why: string }[] = [];
        let ok: State = {};
        for (const q of [...(step.requires ?? []), ...(step.keep ?? [])]) ok = apply(ok, movesOf(q.rule));
        cases.push({ s: ok, tray: null, why: 'all met' });
        for (const r of [...(step.requires ?? []), ...(step.keep ?? []).map((k) => ({ rule: k.rule, tap: step.tapTargets }))]) {
          const bv = breakValue(E.ruleLeaves(r.rule)[0]);
          if (!bv) continue;
          const tray = trayOf(walk, r.tap ?? []);
          cases.push({ s: apply(ok, [bv]), tray, why: `${bv[0]} broken, ${tray ?? 'no'} tray open` });
        }
        const views: View[] = [{ kind: 'do', at: i, step, n: i + 1 } as View];
        if (i > 0 && !walk.steps[i - 1].needsSound) views.push({ kind: 'do', at: i, step, n: i + 1, notice: { step: walk.steps[i - 1], n: i, done: true } } as View);
        for (const v of views) {
          for (const c of cases) {
            const { card, k, taps, named, geo } = placeLike(walk, v, c.s, c.tray);
            const tag = `${step.id}${v.kind === 'do' && v.notice ? ' (NOTICE rolled in)' : ''}, ${c.why}`;
            for (const t of taps) if (LY.overlaps(card, t.rect)) bad.push(`${tag}: over tap target ${t.key}`);
            // Named, judged independently of the engine: a tap target that is its key or a chip in it.
            // The card works in a tray it names as a tap target, lights as its own DO control, or asks for in a broken keep.
            const keepKeys = (step.keep ?? []).filter((k) => !E.ruleLeaves(k.rule).every((l) => E.leafHolds(l, c.s))).flatMap((k) => E.ruleParams(k.rule).map((p) => `key:${TO.paramControl(walk, p)}`));
            // …less a control named only for a keep that already holds (Phase builder P1).
            const keepOnlyHeld = (a: string) => {
              const doneP = new Set(E.ruleParams(step.done ?? ({ all: [] } as Rule)).map((p) => TO.paramControl(walk, p)));
              const c0 = a.startsWith('chip:') ? TO.paramControl(walk, a.slice(5)) : TT.tapName(a);
              const keeps = (step.keep ?? []).filter((k) => E.ruleParams(k.rule).some((p) => TO.paramControl(walk, p) === c0 || p === a.slice(5)));
              return !doneP.has(c0) && !(a.startsWith('chip:') && E.ruleParams(step.done ?? ({ all: [] } as Rule)).includes(a.slice(5))) && keeps.length > 0 && keeps.every((k) => E.ruleLeaves(k.rule).every((l) => E.leafHolds(l, c.s)));
            };
            const asked = [...TT.cardTapTargets(walk, v, c.s), ...SP.list(step.anchor)].filter((a) => !keepOnlyHeld(a)).concat(keepKeys);
            const names = c.tray != null && asked.some((a) => (a.startsWith('key:') || a.startsWith('chip:')) && trayOf(walk, [a]) === c.tray);
            if (names !== named) bad.push(`${tag}: trayNamed says ${named}, the card's tap targets say ${names}`);
            if (c.tray && names && LY.overlaps(card, geo.tray)) bad.push(`${tag}: over the ${c.tray} tray it names`);
            for (const b of [geo.lane, geo.dock]) if (LY.overlaps(card, LY.padRect(b, -LY.SPOT_PAD))) bad.push(`${tag}: over the lane / dock`);
            void k;
          }
        }
      });
      assert.deepEqual(bad, []);
    });
  }
  it('wired: the host lists the tap targets through cardTapTargets, makes a named tray HARD, and never places a card from another card’s layout', () => {
    const host = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
    assert.match(host, /const tapKey = view \? cardTapTargets\(walk, view, state, blocked\)\.join\('\|'\) : '';/);
    // 2026-12-04: …except while a finished step's NOTICE, or the end card, is up (the tray gives way).
    assert.match(host, /const trayOwn = view && !trayGivesWay \? ownTray\(walk, view, trayOpen, \[\.\.\.tapList, \.\.\.keepNames\.map/);
    assert.match(host, /if \(trayOpen && !trayGivesWay && \(trayOwn \|\| out\.some\(\(r\) => r\.touch && r\.keyName === trayOpen\)\)\) out\.push\(\{ key: 'tray', region: 'tray', hard: true \}\);/);
    assert.match(host, /trayNamed: trayOwn,/);
    assert.match(host, /taps: L\.taps\.filter\(\(t\) => !\(noticeUp && !nextRowOpen && t\.key\.startsWith\('chip:'\)\) && !\(view\.kind === 'free' && t\.key === 'guideMe'\)\)\.map\(\(t\) => t\.rect\),/, 'every measured tap target goes to the HARD tier (less the two a NOTICE or the end card may cover)');
    // A layout carries the card it was measured for; until then the card is laid out unseen.
    assert.match(host, /forKey: cardKey \};/);
    assert.match(host, /if \(a\.forKey !== b\.forKey\) return false;/);
    assert.match(host, /const placed = L != null && L\.forKey === cardKey;/);
    assert.match(host, /pointerEvents=\{placed \? 'box-none' : 'none'\}/);
    assert.match(host, /placed \? null : styles\.unplaced\]/);
    assert.match(host, /unplaced: \{ opacity: 0 \},/);
  });
});

describe('R1. a Tour card about the slider says how to get the slider back (rule 15)', () => {
  it('Delay: the TIME card while the slider holds TEMPO says "Tap TIME first"; with TIME on it, nothing', () => {
    const card = DELAY_WALK.tour.find((c) => SP.list(c.anchor).some((a) => a.startsWith('lane:')))!;
    const v = { kind: 'tour', at: 3, card, first: false } as View;
    assert.equal(TT.laneHintFor(DELAY_WALK, v, 'tempo', {}), 'time');
    assert.equal(TT.laneHintFor(DELAY_WALK, v, 'time', {}), null);
  });
  for (const walk of WALKS) {
    it(`RATCHET ${walk.id}: every Tour card that lights or pulses a lane names its key while the slider holds another control`, () => {
      for (const [i, card] of walk.tour.entries()) {
        const lanes = [...SP.list(card.anchor), ...(card.tapTargets ?? [])].filter((a) => a.startsWith('lane:')).map((a) => a.slice(5));
        const v = { kind: 'tour', at: i + 1, card, first: false } as View;
        if (!lanes.length) {
          assert.equal(TT.laneHintFor(walk, v, 'zzz-other', {}), null, card.id);
          continue;
        }
        assert.equal(TT.laneHintFor(walk, v, 'zzz-other', {}), lanes[0], card.id);
        assert.equal(TT.laneHintFor(walk, v, lanes[0], {}), lanes.find((n) => n !== lanes[0]) ?? null, card.id);
      }
    });
  }
  it('wired: the host takes its lane hint from laneHintFor (DO and Tour alike)', () => {
    const host = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
    assert.match(host, /const laneHint = laneHintFor\(walk, view, lane, state\);/);
    // 2026-12-04: not while the next task's own words are still hidden (the hand-off).
    assert.match(host, /laneHint && !\(view\.kind === 'do' && view\.notice != null && !nextTaskLit\(\{ flipAt: flipAtRef\.current, now: Date\.now\(\), touchedNext \}\)\)\s*\? WALK_TEXT\.laneHint\(label\(laneHint\)\)\s*: null,/);
  });
});

describe('R2. the end card carrying a NOTICE keeps that NOTICE’s spots clear (rule 10)', () => {
  it('viewAnchors: free play with a NOTICE lights (for placement) what the NOTICE names; plain free play nothing', () => {
    const last = DELAY_WALK.steps[DELAY_WALK.steps.length - 1];
    const v = { kind: 'free', at: 20, notice: { step: last, n: 6, done: true } } as View;
    assert.deepEqual(SP.viewAnchors(v), SP.list(last.noticeAnchor ?? last.anchor));
    assert.deepEqual(SP.viewAnchors({ kind: 'free', at: 20 } as View), []);
  });
  for (const walk of WALKS) {
    it(`RATCHET ${walk.id}: the end card after the last step never covers that NOTICE's display part`, () => {
      const last = walk.steps[walk.steps.length - 1];
      if (last.needsSound) return; // its NOTICE was read on its own card
      let s: State = apply({}, movesOf(last.done));
      for (const r of last.requires ?? []) s = apply(s, movesOf(r.rule));
      const v = { kind: 'free', at: 99, notice: { step: last, n: walk.steps.length, done: true } } as View;
      const { card, lit, noticeKeys } = placeLike(walk, v, s, null);
      for (const l of lit) {
        if (!noticeKeys.has(l.key) || l.key.startsWith('well:') || l.key.startsWith('bezel:') || l.key === 'readouts') continue;
        assert.ok(!LY.overlaps(card, l.rect), `the end card over ${l.key}`);
      }
    });
  }
  it('wired: the host treats a free card with a NOTICE like a rolled-in DO card', () => {
    const host = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
    assert.match(host, /const rolling = \(\(view\.kind === 'do' \|\| view\.kind === 'free'\) && view\.notice != null\) \|\| view\.kind === 'listen';/);
    assert.match(host, /const readOnly = view\.kind === 'intro' \|\| \(view\.kind === 'free' && !view\.notice\) \|\| !placeLit\.length;/);
    assert.match(host, /const dimmed = view\.kind !== 'free';/, 'free play is still never dimmed');
  });
});

describe('R3. when a part of the display must be given up, the card covers the least of it (rule 10)', () => {
  it('the display card with a sticky tray open: it slides to the band’s edge away from the display', () => {
    const display = { x: 10, y: 110, w: 355, h: 160 };
    const readouts = { x: 10, y: 270, w: 355, h: 44 };
    const tray = { x: 8, y: 368, w: 359, h: 172 };
    const dock = { x: 0, y: 542, w: 375, h: 125 };
    const slot = LY.placeCard({ W: 375, H: 667, topLimit: 100, bottomLimit: 667, hard: [tray, dock], soft: [display], readouts: [readouts], primary: display, cardH: 200, minH: 200 });
    const top = slot.top!;
    const card = { x: 0, y: top, w: 375, h: 200 };
    assert.ok(!LY.overlaps(card, tray) && !LY.overlaps(card, dock), JSON.stringify(slot));
    // Every other top in the free band covers at least as much of the display.
    const cov = (t: number) => Math.max(0, Math.min(t + 200, display.y + display.h) - Math.max(t, display.y));
    for (let t = 108; t + 200 <= tray.y - LY.CARD_GAP; t += 4) assert.ok(cov(top) <= cov(t) + 0.5, `top ${top} covers ${cov(top)}; ${t} covers ${cov(t)}`);
    assert.ok(cov(top) < display.h, 'not square on the display');
  });
  it('leastCover prefers a band that holds the whole card, then the least covered', () => {
    const r = LY.leastCover(
      [
        [100, 360],
        [400, 430],
      ],
      { need: 200, scrollFloor: 160, shrinkFloor: 96, soft: [{ x: 0, y: 110, w: 375, h: 160 }], readouts: [], may: [], primary: null },
    );
    assert.equal(r.top, 160);
    assert.equal(r.maxHeight, 200);
  });
});

describe('R4. a squeezed card never clips its foot: Skip this step › / Show me / NEXT › stay whole (rules 14, 21)', () => {
  it('wired: the foot is its own group outside every scroll; when the room is under the fixed part, the words scroll above it', () => {
    const host = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
    // 2026-12-04: "tight" is the measure; "sqHeld" is only a net against a flicker (test/walkthroughAlwaysReadable_20261204, 4b).
    assert.match(host, /const tight = !compact && maxHeight != null && fixedH > 0 && maxHeight < fixedH - 1;/);
    assert.match(host, /const squeezed = tight \|\| sqHeld;/);
    assert.match(host, /<ScrollView ref=\{squeezeRef\} style=\{styles\.squeezeScroll\}[^>]*>\s*\{topEl\}\s*\{hasScroll && !whyFolded \? scrollInner : null\}\s*\{wordsEl\}\s*<\/ScrollView>/);
    assert.match(host, /\)\}\s*\{ctlEl\}\s*<\/View>\s*\);\s*\}/, 'the foot comes last, outside both layouts');
    const ctl = host.slice(host.indexOf('const ctlEl = ('), host.indexOf('return (', host.indexOf('const ctlEl = (')));
    assert.match(ctl, /WALK_TEXT\.skipStep/);
    assert.match(ctl, /WALK_TEXT\.showMe/);
    assert.match(ctl, /WALK_TEXT\.next/);
    assert.match(host, /squeezeScroll: \{ flexShrink: 1, flexGrow: 0 \},/);
    assert.match(host, /group: \{ gap: 6, flexShrink: 0 \},/, 'the foot never shrinks');
    // The foot's height counts in the fixed part placement asks room for.
    assert.match(host, /\(ctlH > 0 \? ctlH \+ CARD_GAP_IN : 0\)/);
    // Until 2026-12-04 READ MORE stayed on a squeezed card (rule 32). The owner that day: "the full guided should
    // always be available to read. make it scroll if necessary." Now every word of a squeezed card is in its one
    // scroll, so the button has nothing more to show and is not drawn there.
    assert.doesNotMatch(host, /if \(squeezed && hasScroll\) setFolded\(true\);/);
    assert.match(host, /const moreBtn = hasScroll && onToggleMore != null && \(expanded \|\| \(\(overflows \|\| folded\) && !squeezed\)\);/);
  });
});

// ── E1 (Phaser builder 2026-11-29): a value a `seq` has passed counts done for the pulse ──

const F = await import('../src/features/lab/walkthrough/flow.ts');

/** The control a tap target belongs to. */
const targetControl = (walk: Walk, a: string) => (a.startsWith('chip:') ? TO.paramControl(walk, a.slice(5)) : TT.tapName(a));

describe('E1. the pulse moves on once a seq has passed a control’s values (rule 20)', () => {
  it('DoneCheck.passed: a seq’s leaves in order, as the student passes them; an all collects its seqs', () => {
    const a = { param: 'd', eq: 0.5 } as Rule;
    const b = { param: 'd', eq: 1 } as Rule;
    const c = E.createDoneCheck({ all: [{ param: 'x', eq: 1 }, { seq: [a, b] }] } as Rule);
    c.prime({ x: 1, d: 0 });
    assert.deepEqual(c.passed(), []);
    c.update({ x: 1, d: 0.5 });
    assert.deepEqual(c.passed(), [a]);
    assert.equal(c.passed()[0], a, 'the same leaf object as in the rule');
    c.update({ x: 1, d: 1 });
    assert.deepEqual(c.passed(), [a, b]);
  });
  it('the runner exposes its step’s progress; tapTargetDone counts a passed seq leaf done', () => {
    const step: Step = { id: 's.x', do: 'Tap D and pick 50%, then 100%. Then tap R.', notice: 'n', why: 'w', done: { seq: [{ param: 'd', eq: 0.5 }, { param: 'd', eq: 1 }, { param: 'r', eq: 3 }] }, tapTargets: ['chip:d', 'chip:r'] };
    const w = { ...BAD, id: 'seq.walk', steps: [step] } as Walk;
    const r = F.createWalkRunner(w, { d: 0, r: 0 });
    r.setState({ d: 0.5, r: 0 });
    r.setState({ d: 1, r: 0 });
    const ctx = { walk: w, rule: step.done, state: { d: 1, r: 0 }, used: new Set<string>(), tray: null, passed: new Set(r.passed()) };
    assert.equal(TT.tapTargetDone('chip:d', ctx), true);
    assert.deepEqual(TT.pulseTargets(step.tapTargets!, ctx, () => true), ['chip:r']);
    assert.equal(TT.tapTargetDone('chip:d', { ...ctx, passed: undefined }), false, 'without progress a seq never holds both ends');
  });
  for (const walk of WALKS) {
    const seqSteps = walk.steps.filter((s) => s.done && JSON.stringify(s.done).includes('"seq"') && s.tapTargets?.length);
    if (!seqSteps.length) continue;
    it(`RATCHET ${walk.id}: on every step with a seq, a control whose values are all passed never keeps the pulse`, () => {
      const bad: string[] = [];
      for (const step of seqSteps) {
        const rule = F.stepRule(step)!;
        let s: State = {};
        for (const q of [...(step.requires ?? []), ...(step.keep ?? [])]) s = apply(s, movesOf(q.rule));
        // Start every value the task moves away from its first target.
        for (const l of E.ruleLeaves(step.done!)) {
          const bv = breakValue(l);
          if (bv && !(bv[0] in s)) s[bv[0]] = bv[1];
        }
        const check = E.createDoneCheck(rule);
        check.prime(s as never);
        const moves = movesOf(step.done);
        for (let m = 0; m < moves.length; m++) {
          s = apply(s, [moves[m]]);
          const done = check.update(s as never);
          if (done) break;
          // Controls with no move left from here on: their target must not pulse.
          const left = new Set(moves.slice(m + 1).map(([p]) => TO.paramControl(walk, p)));
          const finished = new Set(moves.slice(0, m + 1).map(([p]) => TO.paramControl(walk, p)).filter((c) => !left.has(c)));
          const trayFor = (c: string) => c;
          const next = moves[m + 1] ? TO.paramControl(walk, moves[m + 1][0]) : null;
          const ctx = { walk, rule: step.done, keep: (step.keep ?? []).map((k) => k.rule), state: s as never, used: new Set<string>(), tray: next ? trayFor(next) : null, passed: new Set(check.passed()) };
          const now = TT.pulseTargets(step.tapTargets!, ctx, () => true);
          // A chip names its own value (chip:rate inside SWEEP): judged by that value.
          const leftP = new Set(moves.slice(m + 1).map(([p]) => p));
          const doneP = new Set(moves.slice(0, m + 1).map(([p]) => p).filter((p) => !leftP.has(p)));
          for (const a of now) {
            const over = a.startsWith('chip:') && doneP.has(a.slice(5)) ? true : finished.has(targetControl(walk, a));
            if (over) bad.push(`${step.id}: after ${moves[m][0]} = ${moves[m][1]}, ${a} still pulses`);
          }
        }
      }
      assert.deepEqual(bad, []);
    });
  }
  it('wired: the host hands the runner’s progress to the pulse, and redraws when it moves', () => {
    const host = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
    assert.match(host, /passed: new Set\(runnerRef\.current\?\.passed\(\) \?\? \[\]\),/);
    assert.match(host, /if \(r\.passed\(\)\.length !== passedBefore\) bump\(\);/);
  });
});

// ── H2 (EQ builder 2026-11-29): a seq inside a done `all` waits for the step's requires ──

describe('H2. a sequence never advances while a requirement is broken (rule 29)', () => {
  it('Delay step 4: FDBK 25% then 75% on PINK NOISE does not count, and putting CLICK back does not complete it', () => {
    const step = DELAY_WALK.steps.find((s) => s.id === 'delay.feedback')!;
    const c = E.createDoneCheck(F.stepRule(step)!);
    const base = { time: 500, mix: 0.5, fdbk: 0, source: 'pink', tempo: 120, playing: false, pingpong: 0 };
    c.prime(base);
    assert.equal(c.update({ ...base, fdbk: 0.25 }), false);
    assert.equal(c.update({ ...base, fdbk: 0.75 }), false);
    assert.equal(c.update({ ...base, fdbk: 0.75, source: 'click' }), false, 'restoring CLICK must not finish it at once');
    assert.equal(c.update({ ...base, fdbk: 0.25, source: 'click' }), false);
    assert.equal(c.update({ ...base, fdbk: 0.75, source: 'click' }), true, 'done in order, with CLICK');
  });
  for (const walk of WALKS) {
    const steps = walk.steps.filter((s) => s.done && (s.requires ?? []).length && JSON.stringify(s.done).includes('"seq"'));
    if (!steps.length) continue;
    it(`RATCHET ${walk.id}: with a requirement broken, the step's sequence neither advances nor completes when it is put back`, () => {
      const bad: string[] = [];
      for (const step of steps) {
        for (const r of step.requires ?? []) {
          const own = new Set(E.ruleParams(step.done!));
          if (E.ruleParams(r.rule).some((p) => own.has(p))) continue; // the task itself
          const bv = breakValue(E.ruleLeaves(r.rule)[0]);
          if (!bv) continue;
          let ok: State = {};
          for (const q of [...(step.requires ?? []), ...(step.keep ?? [])]) ok = apply(ok, movesOf(q.rule));
          for (const l of E.ruleLeaves(step.done!)) {
            const b = breakValue(l);
            if (b && !(b[0] in ok)) ok[b[0]] = b[1];
          }
          const c = E.createDoneCheck(F.stepRule(step)!);
          let s: State = apply(ok, [bv]);
          c.prime(s as never);
          for (const mv of movesOf(step.done)) {
            s = apply(s, [mv]);
            if (c.update(s as never)) bad.push(`${step.id}: done while "${r.restore}" is broken`);
          }
          if (c.passed().length) bad.push(`${step.id}: its sequence moved while "${r.restore}" was broken`);
          s = apply(s, movesOf(r.rule));
          if (c.update(s as never)) bad.push(`${step.id}: finished the moment "${r.restore}" was put back`);
        }
      }
      assert.deepEqual(bad, []);
    });
  }
});

// ── E2 (Phaser builder 2026-11-30): a resumed walk owns the visit, like a first one ──

const WS = await import('../src/features/lab/walkthrough/walkthroughStore.ts');

describe('E2. Sound Safety never on arrival when the guide owns the visit (rule 1)', () => {
  it('walkOwnsVisit: a first visit and the one resume own it; finished, skipped, already resumed and a failed read do not; loading waits', () => {
    assert.equal(WS.walkOwnsVisit(undefined, 1), true, 'never run: the first visit');
    assert.equal(WS.walkOwnsVisit({ v: 1, s: 'partial', at: 9 }, 1), true, 'left halfway: the one resume');
    assert.equal(WS.walkOwnsVisit({ v: 1, s: 'partial', at: 9, resumed: true }, 1), false, 'resumed once already');
    assert.equal(WS.walkOwnsVisit({ v: 1, s: 'done', at: 0 }, 1), false);
    assert.equal(WS.walkOwnsVisit({ v: 1, s: 'skipped', at: 0 }, 1), false);
    assert.equal(WS.walkOwnsVisit({ v: 1, s: 'done', at: 0 }, 2), true, 'a raised version runs again');
    assert.equal(WS.walkOwnsVisit('unreadable', 1), false);
    assert.equal(WS.walkOwnsVisit('loading', 1), 'loading');
    // The same answer the walk's own auto-start gives (one source of truth).
    for (const e of [undefined, { v: 1, s: 'partial' as const, at: 3 }, { v: 1, s: 'partial' as const, at: 3, resumed: true }, { v: 1, s: 'done' as const, at: 0 }]) {
      assert.equal(WS.walkOwnsVisit(e, 1), WS.autoStartFrom(e, 1) != null);
    }
  });
  it('wired: LabShell makes no arrival ask while the walk owns the visit (it waits while the store loads), on LEARN and EXPLORE alike', () => {
    const shell = code('src/screens/lab/LabShell.tsx');
    assert.match(shell, /const walkEntryNow = useWalkEntry\(walk\?\.walk\.id \?\? ''\);/);
    assert.match(shell, /const walkHold = walk && rack \? walkOwnsVisit\(walkEntryNow, walk\.walk\.version\) : false;/);
    assert.match(shell, /if \(walkHold === true\) \{\s*entryAskedRef\.current = true;[^\n]*\n\s*return undefined;\s*\}\s*if \(walkHold === 'loading'\) return undefined;/);
    assert.match(shell, /\}, \[labTermFirst, walkHold\]\);/);
    // The ask is still the only arrival ask (once per visit), after the hold.
    const i = shell.indexOf("if (walkHold === true)");
    assert.ok(i > 0 && i < shell.indexOf("markSoundAsk('auto')"));
  });
});

// ── G1–G4, H1, H3 (Gate and EQ builders 2026-11-30) ──

describe('G1. ▶ may sit in `requires`: the step still says why on the web, and keeps Show me (rule 21)', () => {
  const step: Step = {
    id: 'g.thresh',
    do: 'Tap ▶, then drag THRESH to −50 dB.',
    notice: 'n',
    why: 'w',
    done: { param: 'thresh', near: -50, tol: 1 },
    requires: [{ rule: { state: 'playing' }, restore: 'Tap the play button at the top to play it.', tap: ['play'] }],
  };
  const blocked = { playing: 'On the web the effect audio can’t play, so ▶ is grayed here.' };
  it('stepBlockedReason reads done AND requires; Show me reads only the done rule', () => {
    assert.equal(RQ.stepBlockedReason(step, blocked), blocked.playing);
    assert.equal(RQ.stepBlockedReason(step, undefined), null);
    assert.equal(RQ.stepBlockedReason({ ...step, requires: [] }, blocked), null);
    assert.equal(E.ruleShowable(step.done!, { thresh: {} }), true, 'Show me sets THRESH');
  });
  it('wired: the host blocks on either, shows NEXT and the reason once', () => {
    const host = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
    assert.match(host, /const blockedNow = stepBlocked \?\? \(view\.kind === 'do' \? stepBlockedReason\(view\.step, blocked\) : null\);/);
    assert.match(host, /blockedNow \? \(restHolds \? `\$\{blockedNow\} \$\{WALK_TEXT\.nextHint\}` : blockedNow\) : null,/);
    assert.match(host, /const showNext = view\.kind === 'do' \? \(blockedNow != null && restHolds\) \|\| reader \|\| !view\.step\.done : true;/);
    assert.match(host, /const canShow = view\.kind === 'do' && step\?\.done != null && ruleShowable\(step\.done, setters\);/);
  });
});

describe('G2. one card asks for each thing once (rule 13)', () => {
  it('a precondition the rolled-in NOTICE already asks for is not asked again; a blocked ▶ is asked by its blocked line only', () => {
    const need = { rule: { param: 'rls', eq: 20 } as Rule, restore: 'Tap RLS and pick 20 ms CHATTER.', tap: ['key:rls', 'chip:rls'] as Step['tapTargets'] };
    const play = { rule: { state: 'playing' } as Rule, restore: 'Tap the play button at the top to play it.', tap: ['play'] as Step['tapTargets'] };
    const prev: Step = { id: 'g.a', do: 'a', notice: 'n', why: 'w', done: { param: 'x', eq: 1 }, requires: [need, play] };
    const next: Step = { id: 'g.b', do: 'Drag THRESH.', notice: 'n', why: 'w', done: { param: 'thresh', eq: -50 }, requires: [need, play], keep: [{ rule: need.rule, hint: 'First, RLS needs to read 20 ms CHATTER.' }] };
    const v = { kind: 'do', at: 0, step: next, n: 2, notice: { step: prev, n: 1, done: true } } as View;
    const s = { x: 1, rls: 500, playing: false, thresh: 0 };
    const { restore, doNow } = RQ.cardAsks(v, s, { playing: 'grayed' });
    assert.deepEqual(restore?.lines, ['Tap RLS and pick 20 ms CHATTER.'], 'the NOTICE asks for RLS; ▶ is left to the blocked line');
    assert.deepEqual(doNow?.lead, [], 'the DO does not ask for RLS (or ▶) a second time');
    // On a phone, with no NOTICE above: the DO asks for both, once each.
    const alone = RQ.cardAsks({ kind: 'do', at: 0, step: next, n: 2 } as View, s);
    // Step 2 of a guide: the cue is "Next", never a second "First" (owner 2026-12-04; rulebook 65c).
    assert.deepEqual(alone.doNow?.lead, ['Next, tap RLS and pick 20 ms CHATTER.', `Then${RQ.THEN_COMMA_BEFORE_VERB ? ',' : ''} tap the play button at the top to play it.`]);
    const asFirst = RQ.cardAsks({ kind: 'do', at: 0, step: next, n: 1 } as View, s);
    assert.equal(asFirst.doNow?.lead[0], 'First, tap RLS and pick 20 ms CHATTER.', 'on step 1 the same line opens with First');
  });
  for (const walk of WALKS) {
    it(`RATCHET ${walk.id}: no card asks for the same thing twice, whatever is broken (web and phone)`, () => {
      const bad: string[] = [];
      walk.steps.forEach((step, i) => {
        if (i === 0 || walk.steps[i - 1].needsSound) return;
        const prev = walk.steps[i - 1];
        const v = { kind: 'do', at: i, step, n: i + 1, notice: { step: prev, n: i, done: true } } as View;
        const rules = [...(prev.requires ?? []), ...(step.requires ?? []), ...(step.keep ?? [])].map((r) => r.rule);
        let ok: State = {};
        for (const r of rules) ok = apply(ok, movesOf(r));
        for (const r of rules) {
          const bv = breakValue(E.ruleLeaves(r)[0]);
          if (!bv) continue;
          for (const blocked of [undefined, { playing: 'grayed' }]) {
            const s = apply(ok, [bv]);
            const { restore, doNow } = RQ.cardAsks(v, s, blocked);
            const keepAsked = (step.keep ?? []).filter((k) => doNow?.lead.includes(k.hint) || doNow?.lead.includes(`Then ${k.hint.slice(7)}`) || doNow?.lead.includes(`Next, ${k.hint.slice(7)}`)).map((k) => k.rule);
            const asks = [...(restore?.where === 'notice' ? restore.rules : []), ...(doNow?.rules ?? []), ...keepAsked].map((x) => JSON.stringify(x));
            const dup = asks.filter((a, j) => asks.indexOf(a) !== j);
            if (dup.length) bad.push(`${step.id} (${bv[0]} broken${blocked ? ', web' : ''}): asked twice ${dup.join(', ')}`);
            if (blocked && asks.some((a) => a.includes('"playing"'))) bad.push(`${step.id}: asks for ▶ on the web beside its blocked line`);
          }
        }
      });
      assert.deepEqual(bad, []);
    });
    // ONE "FIRST" IN THE WHOLE GUIDE (owner 2026-12-04: "IN INSTRUCTIONS: first, first, first. after the first
    // 'first' all the next steps should be 'next'"; rulebook 65c). Whatever is left wrong, a later step's card
    // never opens with "First": its cue is "Next". Step 1 keeps "First".
    it(`RATCHET ${walk.id}: only step 1 may say "First"; every later step's lead line says "Next"`, () => {
      const bad: string[] = [];
      walk.steps.forEach((step, i) => {
        const rules = [...(step.requires ?? []), ...(step.keep ?? [])].map((r) => r.rule);
        let ok: State = {};
        for (const r of rules) ok = apply(ok, movesOf(r));
        for (const r of rules) {
          const bv = breakValue(E.ruleLeaves(r)[0]);
          if (!bv) continue;
          const lead = RQ.cardAsks({ kind: 'do', at: i, step, n: i + 1 } as View, apply(ok, [bv])).doNow?.lead ?? [];
          lead.forEach((l, j) => {
            if (/\bfirst\b/i.test(l) && (i > 0 || j > 0)) bad.push(`${step.id} (${bv[0]} broken): ${l}`);
          });
          if (i > 0 && lead.length && !/^(Next, |Then\b)/.test(lead[0]) && /^First\b/.test(RQ.stepDoNow(step, apply(ok, [bv])).lead[0] ?? '')) bad.push(`${step.id}: ${lead[0]}`);
        }
      });
      assert.deepEqual(bad, []);
    });
  }
});

describe('G3 + H1. locked keys: the walk sees them, counts a tap on one, and a named one looks live (rule 8)', () => {
  it('a tap on a LOCKED key bumps event:lockedtap:<name>; the host merges it into the state a step reads', () => {
    const WF = code('src/features/lab/walkthrough/walkFocus.ts');
    assert.match(WF, /const k = `event:lockedtap:\$\{name\}`;\s*lockedTaps\.set\(\{ \.\.\.cur, \[k\]: \(cur\[k\] \?\? 0\) \+ 1 \}\);/);
    const host = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
    assert.match(host, /const state = useMemo\(\(\) => \(Object\.keys\(lockedTaps\)\.length \? \{ \.\.\.pageState, \.\.\.lockedTaps \} : pageState\), \[pageState, lockedTaps\]\);/);
    const dock = code('src/screens/lab/rack/DockButton.tsx');
    assert.match(dock, /if \(dim\) noteLockedTap\(anchorId\);/);
    // An event rule counts from when the step began.
    const c = E.createDoneCheck({ event: 'lockedtap:gain' } as Rule);
    c.prime({ 'event:lockedtap:gain': 2 });
    assert.equal(c.update({ 'event:lockedtap:gain': 2 }), false);
    assert.equal(c.update({ 'event:lockedtap:gain': 3 }), true);
  });
  it('the page reports the sound switch and each key’s LOCKED state (FxLabScreen walk binding)', () => {
    const fx = code('src/screens/lab/FxLabScreen.tsx');
    assert.match(fx, /walkRaw\.soundOff = soundOff;/);
    assert.match(fx, /walkRaw\[`locked:\$\{fxWalkName\(p\)\}`\] = !!\(ignored\(p\.paramId\) \?\? quiet\(p\.paramId\)\?\.why\);/);
  });
  it('a LOCKED key the card names is drawn at full strength; unnamed it keeps its LOCKED dim', () => {
    const dock = code('src/screens/lab/rack/DockButton.tsx');
    assert.match(dock, /const walkNamed = walkNames\(useWalkFocus\(\), anchorId\);/);
    assert.match(dock, /dim && !walkNamed && \{ opacity: 0\.45 \},/);
    const WF = code('src/features/lab/walkthrough/walkFocus.ts');
    assert.match(WF, /return !!name && f\.active && f\.keys\.has\(name\);/);
  });
});

describe('G4. a walk survives its host remounting within the same lab visit', () => {
  it('wired: a host unmounting mid-walk hands the walk to the next host of the same visit, which carries on at the same card', () => {
    const host = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
    assert.match(host, /if \(r && visit != null && r\.view\(\)\.kind !== 'free'\) setWalkHandoff\(\{ walkId: walkIdRef\.current, session: visit, at: r\.at\(\) \}\);\s*endRef\.current\('left'\);/);
    assert.match(host, /const \[handoffAt\] = useState\(\(\) => takeWalkHandoff\(walk\.id, session\)\);/);
    // A new visit has a new session (LabShell's walkSession = the screen's route key), so it takes nothing.
    const shell = code('src/screens/lab/LabShell.tsx');
    assert.match(shell, /const routeKey = useContext\(NavigationRouteContext\)\?\.key;/);
    assert.match(shell, /const walkSession = routeKey \? `route:\$\{routeKey\}` : mountSession;/);
  });
  it('LOST SPOT (owner 2026-12-05, "having to agree to turn on sound lost my spot in the guide"): the lab itself remounting on the same screen keeps the step', () => {
    // The hand-over is keyed by the screen (route key), never by one mount of the lab: a remounted
    // LabShell on the same screen carries on at the same step; leaving the screen is a new key.
    const shell = code('src/screens/lab/LabShell.tsx');
    assert.doesNotMatch(shell, /const \[walkSession\] = useState/);
    assert.match(shell, /import \{ NavigationRouteContext, useNavigation \} from '@react-navigation\/native';/);
    const WF = code('src/features/lab/walkthrough/walkFocus.ts');
    assert.match(WF, /if \(!h \|\| h\.walkId !== walkId \|\| h\.session !== session\) return null;/);
  });
});

describe('H3. a tray the card does not work in is given up before the NOTICE or the end card shrinks (rules 10, 14)', () => {
  const step: Step = { id: 'h.freq', do: 'Drag FREQ.', notice: 'n', why: 'w', done: { param: 'freq', eq: 100 }, anchor: ['lane:freq', 'glass:curve'], tapTargets: ['lane:freq'] };
  const prev: Step = { id: 'h.q', do: 'Tap Q and pick 8.', notice: 'n', why: 'w', done: { param: 'q', eq: 8 }, anchor: ['key:q', 'glass:curve'], noticeAnchor: ['key:q', 'glass:curve'], tapTargets: ['key:q', 'chip:q'] };
  const w = { ...BAD, id: 'h.walk', steps: [prev, step] } as Walk;
  it('ownTray: the tray of a control the card asks for is its own; one only its NOTICE or the end card names is not', () => {
    const doQ = { kind: 'do', at: 0, step: prev, n: 1 } as View;
    assert.equal(TT.ownTray(w, doQ, 'q', TT.viewTapTargets(w, doQ)), true);
    const rolled = { kind: 'do', at: 1, step, n: 2, notice: { step: prev, n: 1, done: true } } as View;
    assert.equal(TT.ownTray(w, rolled, 'q', TT.viewTapTargets(w, rolled)), false, 'the Q tray left open after step 1');
    const end = { kind: 'free', at: 2, notice: { step, n: 2, done: true } } as View;
    assert.equal(TT.ownTray(w, end, 'q', ['guideMe', 'info']), false);
  });
  it('placement: the rolled-in NOTICE card covers the left-open tray rather than shrinking below its fixed part, and never the curve', () => {
    const tray = { x: 8, y: 368, w: 359, h: 172 };
    const dock = { x: 0, y: 542, w: 375, h: 125 };
    const curve = { x: 10, y: 110, w: 355, h: 160 };
    const k = LY.cardKeepOut({ lit: [{ rect: curve, hard: false, key: 'glass:curve' }], taps: [], blocks: [dock], watch: [], avoid: tray, rolling: true, noticeKeys: new Set(['glass:curve']), trayNamed: false });
    const slot = LY.placeCard({ W: 375, H: 667, topLimit: 100, bottomLimit: 667, hard: k.hard, soft: k.soft, may: k.may, readouts: k.readouts, primary: curve, cardH: 260, minH: 230 });
    assert.ok(slot.maxHeight >= 230, `room ${slot.maxHeight} for a 230 pt fixed part`);
    assert.ok(!LY.overlaps({ x: 0, y: slot.top ?? 0, w: 375, h: Math.min(260, slot.maxHeight) }, curve), 'never over the curve its NOTICE names');
  });
  it('wired: the end card and a rolled-in NOTICE make a tray HARD only through ownTray', () => {
    const tt = code('src/features/lab/walkthrough/tapTargets.ts');
    assert.match(tt, /const own = v\.kind === 'tour' \? list\(v\.card\.anchor\) : v\.kind === 'do' \? list\(v\.step\.anchor\) : \[\];/);
  });
});

describe('srcHz (Distortion builder 2026-11-30): a step can tell SINE 220 Hz from SINE 5 kHz', () => {
  it('wired: the page reports the source generator frequency (0 when none) and Show me can pick it', () => {
    const fx = code('src/screens/lab/FxLabScreen.tsx');
    assert.match(fx, /walkRaw\.srcHz = sources\[sourceIdx\]\.gen\.frequency \?\? 0;/);
    assert.match(fx, /out\.srcHz = \{\s*set: \(v\) => \{/);
    // The same kind of source first (SINE → SINE), then any source at that frequency.
    assert.match(fx, /let i = sources\.findIndex\(\(s\) => hit\(s\) && sourceKeyForGen\(s\.gen\) === kind\);\s*if \(i < 0\) i = sources\.findIndex\(hit\);\s*if \(i >= 0\) pickSourceRef\.current\(i\);/);
  });
  it('a rule on srcHz is an ordinary exact param rule, and Show me plans it', () => {
    const rule = { all: [{ state: 'source', eq: 'sine' }, { param: 'srcHz', eq: 5000 }] } as Rule;
    const c = E.createDoneCheck(rule);
    c.prime({ source: 'sine', srcHz: 220 });
    assert.equal(c.update({ source: 'sine', srcHz: 220 }), false);
    assert.equal(c.update({ source: 'sine', srcHz: 5000 }), true);
    assert.deepEqual(E.showMePlan({ param: 'srcHz', eq: 5000 } as Rule, { srcHz: 220 }), [{ param: 'srcHz', value: 5000 }]);
    assert.equal(E.ruleShowable({ param: 'srcHz', eq: 5000 } as Rule, { srcHz: {} }), true);
  });
});

describe('monoSource (Stereo builder 2026-11-30): a step can tell PINK NOISE · MONO from PINK NOISE · STEREO', () => {
  it('wired: the page reports monoSource and Show me picks the MONO or STEREO version of the same kind', () => {
    const fx = code('src/screens/lab/FxLabScreen.tsx');
    assert.match(fx, /walkRaw\.monoSource = sources\[sourceIdx\]\.monoCompare === true;/);
    assert.match(fx, /out\.monoSource = \{\s*set: \(v\) => \{\s*if \(typeof v !== 'boolean'\) return;/);
    assert.match(fx, /const hit = \(s: \(typeof sources\)\[number\]\) => \(s\.monoCompare === true\) === v;/);
  });
  it('a { param: monoSource, eq } rule holds on the boolean and Show me can set it', () => {
    const r = { param: 'monoSource', eq: true } as Rule;
    assert.equal(E.leafHolds(r, { monoSource: true }), true);
    assert.equal(E.leafHolds(r, { monoSource: false }), false);
    assert.equal(E.ruleShowable(r, { monoSource: {} }), true);
    assert.deepEqual(E.showMePlan(r, { monoSource: false }), [{ param: 'monoSource', value: true }]);
  });
});

// ── Limiter builder 2026-11-30 (L1–L6), with the Distortion builder's data points ──

describe('L1 + L6. a squeezed card keeps the next task (and the end card’s words) whole; the head and NOTICE scroll first (rule 14)', () => {
  it('wired: two squeeze levels — words and foot fixed while the scroll keeps a usable window; all words scroll only below that', () => {
    const host = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
    assert.match(host, /const keepWords = squeezed && maxHeight != null && maxHeight - \(CARD_PAD \+ CARD_BORDER \+ botH \+ \(ctlH > 0 \? ctlH \+ CARD_GAP_IN : 0\) \+ 2 \* CARD_GAP_IN\) >= SQUEEZE_WINDOW;/);
    assert.match(host, /\) : squeezed && keepWords \? \(\s*<>\s*<ScrollView ref=\{squeezeRef\}[^>]*>\s*\{topEl\}\s*\{hasScroll && !whyFolded \? scrollInner : null\}\s*<\/ScrollView>\s*\{moreCue\}\s*\{wordsEl\}\s*<\/>/);
    // The next task's DO and the end card's lines live in wordsEl, never in topEl.
    const words = host.slice(host.indexOf('const wordsEl = ('), host.indexOf('const ctlEl = ('));
    assert.match(words, /<Text style=\{styles\.doText\}>\{doNow\?\.text \?\? view\.step\.do\}<\/Text>/);
    assert.match(words, /<Text style=\{styles\.note\}>\{SCREEN_INTRO_WALK_NOTE\}<\/Text>/);
    // The card's border counts in the fixed height (the 2 pt that cut the end card's last line).
    // "botNeed" since 2026-12-04: the words under the scroll, with READ MORE's row whenever it is owed
    // (test/walkthroughAlwaysReadable_20261204, 4b).
    assert.match(host, /Math\.round\(CARD_PAD \+ CARD_BORDER \+ topH \+ botNeed/);
  });
});

describe('L2. a passed step never rolls in a NOTICE the screen contradicts (rule 15)', () => {
  const step: Step = {
    id: 'l.ceiling',
    do: 'Tap ▶. Drag CEILING to −45 dB.',
    notice: 'GR rises to about 25 dB.',
    why: 'w',
    done: { all: [{ state: 'playing' }, { param: 'ceiling', near: -45, tol: 0.5 }] },
  };
  const blocked = { playing: 'grayed' };
  it('stepUnblockedHolds: the rule at its end, ▶ skipped on the web; a seq judged at its last value', () => {
    assert.equal(RQ.stepUnblockedHolds(step, { ceiling: -35, playing: false }, blocked), false, 'CEILING not moved: no NEXT yet');
    assert.equal(RQ.stepUnblockedHolds(step, { ceiling: -45, playing: false }, blocked), true, 'only ▶ is left, and it cannot be done here');
    assert.equal(RQ.stepUnblockedHolds(step, { ceiling: -45, playing: false }, undefined), false, 'on a phone ▶ counts');
    assert.equal(RQ.stepUnblockedHolds({ ...step, done: undefined }, {}, blocked), true, 'a NEXT step');
    const seq = { ...step, done: { seq: [{ param: 'd', eq: 0 }, { param: 'd', eq: 0.7 }] } } as Step;
    assert.equal(RQ.stepUnblockedHolds(seq, { d: 0.7 }, blocked), true);
    assert.equal(RQ.stepUnblockedHolds(seq, { d: 0 }, blocked), false);
  });
  it('wired: a blocked step offers NEXT only once the rest holds; any other NEXT on an unmet DO passes without its NOTICE', () => {
    const host = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
    assert.match(host, /const restHolds = view\.kind !== 'do' \|\| stepUnblockedHolds\(view\.step, state, blocked\);/);
    assert.match(host, /if \(view\.kind === 'do' && !restHolds\) runnerRef\.current\?\.skipStep\(\);\s*else runnerRef\.current\?\.next\(\);/);
  });
  for (const walk of WALKS) {
    it(`RATCHET ${walk.id}: on the web, from every step’s start, NEXT never appears before the rest of the step holds`, () => {
      const bad: string[] = [];
      for (const step of walk.steps) {
        if (!step.done || !RQ.stepBlockedReason(step, blocked)) continue;
        let s: State = {};
        for (const q of step.requires ?? []) s = apply(s, movesOf(q.rule));
        // The task not started: every value its done rule moves reads something else.
        for (const l of E.ruleLeaves(step.done)) {
          const b = breakValue(l);
          if (b && b[0] !== 'playing') s[b[0]] = b[1];
        }
        if (RQ.stepUnblockedHolds(step, s, blocked)) bad.push(`${step.id}: NEXT before the task`);
        for (const q of step.requires ?? []) s = apply(s, movesOf(q.rule));
        s = apply(s, movesOf(step.done).filter(([k]) => k !== 'playing'));
        if (!RQ.stepUnblockedHolds(step, s, blocked)) bad.push(`${step.id}: no NEXT after doing all it can`);
      }
      assert.deepEqual(bad, []);
    });
  }
});

describe('L3. Show me can pick a source (rule 21)', () => {
  it('a picked state with a setter is showable and planned first; ▶ never', () => {
    const rule = { all: [{ state: 'source', eq: 'click' }, { param: 'ceiling', eq: -45 }] } as Rule;
    assert.equal(E.ruleShowable(rule, { source: {}, ceiling: {} }), true);
    assert.equal(E.ruleShowable(rule, { ceiling: {} }), false, 'no source setter: no Show me');
    assert.deepEqual(E.showMePlan(rule, { source: 'pink', ceiling: 0 }), [
      { param: 'source', value: 'click' },
      { param: 'ceiling', value: -45 },
    ]);
    assert.equal(E.ruleShowable({ all: [{ state: 'playing' }, { param: 'ceiling', eq: -45 }] } as Rule, { playing: {}, ceiling: {} }), false);
  });
});

describe('L4 (HELD behind THEN_COMMA_BEFORE_VERB). "First, …" then "Then …"', () => {
  it('with the switch off a restore that opens with a verb reads "Then tap …"; a lead-in clause always keeps its comma', () => {
    const a = { rule: { param: 'a', eq: 1 } as Rule, restore: 'Set A to 1.' };
    const b = { rule: { state: 'playing' } as Rule, restore: 'Tap the play button at the top to play it.' };
    const c = { rule: { param: 'c', eq: 1 } as Rule, restore: 'To see the dips, set C to 1.' };
    const st: Step = { id: 'l4', do: 'Drag X.', notice: 'n', why: 'w', done: { param: 'x', eq: 1 }, requires: [a, b, c] };
    const c0 = RQ.THEN_COMMA_BEFORE_VERB ? ',' : '';
    assert.deepEqual(RQ.stepDoNow(st, {}).lead, ['First, set A to 1.', `Then${c0} tap the play button at the top to play it.`, 'Then, to see the dips, set C to 1.']);
  });
});

describe('L5. the card names the CLICK chip as it is drawn (its live tempo)', () => {
  it('liveWords: CLICK <n> follows the page tempo; no tempo, no change', () => {
    assert.equal(RQ.liveWords('Tap SOURCE and pick CLICK 120.', { tempo: 95 }), 'Tap SOURCE and pick CLICK 95.');
    assert.equal(RQ.liveWords('Tap SOURCE and pick CLICK 120.', { tempo: 120 }), 'Tap SOURCE and pick CLICK 120.');
    assert.equal(RQ.liveWords('Tap SOURCE and pick CLICK 120.', { tempo: 0 }), 'Tap SOURCE and pick CLICK 120.');
    assert.equal(RQ.liveWords('A CLICKS 12 note.', { tempo: 95 }), 'A CLICKS 12 note.', 'only the chip name');
  });
  it('cardAsks applies it to every ask (restore lines, "First, …" lines, the DO)', () => {
    const need = { rule: { state: 'source', eq: 'click' } as Rule, restore: 'Set SOURCE back to CLICK 120.' };
    const st: Step = { id: 'l5', do: 'Pick CLICK 120, then drag X.', notice: 'n', why: 'w', done: { param: 'x', eq: 1 }, requires: [need] };
    const { doNow } = RQ.cardAsks({ kind: 'do', at: 0, step: st, n: 1 } as View, { source: 'pink', tempo: 95 });
    assert.deepEqual(doNow?.lead, ['First, set SOURCE back to CLICK 95.']);
    assert.equal(doNow?.text, 'Pick CLICK 95, then drag X.');
  });
});

describe('P1. a kept value already right does not hold its tray (Phase builder 2026-11-30)', () => {
  const step: Step = {
    id: 'p.delay',
    do: 'Drag DELAY R to 1.1 ms.',
    notice: 'n',
    why: 'w',
    done: { param: 'delayr', eq: 1.1 },
    keep: [{ rule: { param: 'flipr', eq: 0 }, hint: 'First, FLIP R needs to read OFF: tap FLIP R and pick OFF.' }],
    tapTargets: ['key:flipr', 'chip:flipr', 'lane:delayr'],
    anchor: ['key:flipr', 'lane:delayr'],
  };
  const w = { ...BAD, id: 'p.walk', steps: [step] } as Walk;
  const v = { kind: 'do', at: 0, step, n: 1 } as View;
  it('the FLIP R tray is the card’s own only while its keep is broken', () => {
    assert.equal(TT.ownTray(w, v, 'flipr', step.tapTargets!, { flipr: 1, delayr: 0 }), true, 'keep broken: its hint asks for FLIP R');
    assert.equal(TT.ownTray(w, v, 'flipr', step.tapTargets!, { flipr: 0, delayr: 0 }), false, 'keep holds: a left-open tray is given up first');
    assert.equal(TT.ownTray(w, v, 'flipr', step.tapTargets!), true, 'no state given: as before');
  });
  it('wired: the host passes the state', () => {
    assert.match(code('src/features/lab/walkthrough/WalkthroughHost.tsx'), /ownTray\(walk, view, trayOpen, \[\.\.\.tapList, \.\.\.keepNames\.map\(\(n\) => `key:\$\{n\}` as AnchorId\)\], state\)/);
  });
});

describe('P2. a sequence advances ONE rule per change: "A then B" means B after A (decision, Phase builder 2026-11-30)', () => {
  it('a B that already held before A is done does not complete the step on the change that sets A; the next change to B does', () => {
    // Chaining through every following rule that holds would let a B set
    // BEFORE A count as "then": the order the step teaches would be lost.
    // Every sequence in the registered walks moves ONE control through its
    // values, where the next value can never already hold, so nothing waits.
    const c = E.createDoneCheck({ seq: [{ param: 'a', eq: 1 }, { param: 'b', eq: 1 }] } as Rule);
    c.prime({ a: 0, b: 1 });
    assert.equal(c.update({ a: 1, b: 1 }), false, 'A done; B was already there before it');
    assert.equal(c.update({ a: 1, b: 0 }), false);
    assert.equal(c.update({ a: 1, b: 1 }), true, 'B set after A');
  });
  for (const walk of WALKS) {
    it(`RATCHET ${walk.id}: every seq moves one control, so its next value never already holds`, () => {
      const bad: string[] = [];
      const visit = (r: Rule, id: string) => {
        if ('all' in r) r.all.forEach((x) => visit(x, id));
        if ('seq' in r) {
          const ps = new Set(r.seq.flatMap((x) => E.ruleParams(x)));
          if (ps.size > 1) bad.push(`${id}: a seq over ${[...ps].join(', ')}`);
        }
      };
      for (const s of walk.steps) if (s.done) visit(s.done, s.id);
      assert.deepEqual(bad, []);
    });
  }
});

// ── BACK on every card (owner 2026-12-06: "create a way to go backwards in guide steps. I cannot go backwards and I want to") ──
describe('BACK: the student can go back from any card, steps too', () => {
  const card = { id: 'c', title: 'C', line: 'l' } as unknown as Walk['tour'][number];
  const s1: Step = { id: 'b.one', do: 'Tap D and pick 1.', notice: 'n1', why: 'w1', done: { param: 'd', eq: 1 } };
  const s2: Step = { id: 'b.two', do: 'Tap R and pick 1.', notice: 'n2', why: 'w2', done: { param: 'r', eq: 1 }, needsSound: true } as Step;
  const w = { ...BAD, id: 'back.walk', intro: undefined, tour: [card], steps: [s1, s2] } as unknown as Walk;
  it('a step’s DO goes back to the step before, from its DO; step 1 goes back to the last tour card', () => {
    const r = F.createWalkRunner(w, { d: 0, r: 0 }, 1);
    assert.equal(r.view().kind, 'do');
    r.setState({ d: 1, r: 0 });
    const v = r.view();
    assert.ok(v.kind === 'do' && v.n === 2 && v.notice?.n === 1, 'step 1 done: NOTICE rolled over step 2');
    r.back();
    const b = r.view();
    assert.ok(b.kind === 'do' && b.n === 1 && !b.notice, 'BACK: step 1 again, from its DO');
    r.setState({ d: 0, r: 0 });
    r.setState({ d: 1, r: 0 });
    assert.equal((r.view() as { n?: number }).n, 2, 'step 1 can be done again');
    r.back();
    r.back();
    assert.equal(r.view().kind, 'tour', 'step 1 goes back to the last tour card');
    r.back();
    assert.equal(r.view().kind, 'tour', 'the first card: BACK does nothing');
  });
  it('a NEEDS SOUND NOTICE goes back to its own DO; the end card goes back to the last step', () => {
    const r = F.createWalkRunner(w, { d: 1, r: 0 }, 2);
    r.setState({ d: 1, r: 1 });
    assert.equal(r.view().kind, 'listen');
    r.back();
    const v = r.view();
    assert.ok(v.kind === 'do' && v.n === 2, 'its own DO again');
    r.setState({ d: 1, r: 0 });
    r.setState({ d: 1, r: 1 });
    r.next();
    assert.equal(r.view().kind, 'free');
    r.back();
    const e = r.view();
    assert.ok(e.kind === 'do' && e.n === 2, 'the end card goes back to the last step');
  });
  it('the card shows ‹ BACK on steps and on the end card, and BACK alone never brings NEXT onto a DO', () => {
    const src = readFileSync(fileURLToPath(new URL('../src/features/lab/walkthrough/WalkthroughHost.tsx', import.meta.url)), 'utf8');
    assert.match(src, /const canBack = view\.kind === 'tour' \|\| \(\(view\.kind === 'do' \|\| view\.kind === 'listen' \|\| view\.kind === 'free'\) && view\.at > 0\);/);
    assert.match(src, /\{canBack \? \(\s*<Pressable onPress=\{onBack\} style=\{\[styles\.navBtn, fwd \? null : styles\.backAlone\]\}/);
    assert.match(src, /\{!fwd \? null : view\.kind === 'free' \?/);
  });
});
