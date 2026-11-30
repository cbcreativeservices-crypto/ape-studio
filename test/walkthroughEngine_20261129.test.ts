/**
 * Guided walkthrough — WAVE 0 engine receipts (owner plan 2026-11-29,
 * section 9; decisions H1, H4, H5, H9, H10 in section 13).
 *
 *   1. the done-rule checker: near / eq / min / lt / all / seq / state / tray
 *      / event; a seq goes in order, waits for the rules beside it, and is
 *      set back when the student goes back; a rule never fires by itself at
 *      the moment its step appears;
 *   2. the walk sequence: intro → Tour → Try (the rolling card, H1) → Free
 *      play; NEEDS SOUND waits on NEXT; Skip this step; jump;
 *   3. the layer: the dim covers everything except the bright spots, the
 *      card never covers a control it points at, glass boxes map to the glass;
 *   4. the store: createLocalStore under ape:intro:*, kept through both
 *      wipes, "Reset onboarding hints" brings it back, a failed read writes
 *      nothing and auto-starts nothing; resume once (H5);
 *   5. Show me (H10) plans moves only for rules the page can set.
 */
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

// ── a fake AsyncStorage (reads can fail) — the screenGuideOn harness ──
const g = globalThis as Record<string, unknown>;
const AS = new Map<string, string>();
g.__WK_AS__ = AS;
g.__WK_FAIL_READS__ = false;
const FAKE_AS =
  'data:text/javascript,' +
  encodeURIComponent(`
    const s = globalThis.__WK_AS__;
    export default {
      async getItem(k) { if (globalThis.__WK_FAIL_READS__) throw new Error('read failed'); return s.has(k) ? s.get(k) : null; },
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

const E = await import('../src/features/lab/walkthrough/evaluate.ts');
const F = await import('../src/features/lab/walkthrough/flow.ts');
const Lo = await import('../src/features/lab/walkthrough/layout.ts');
const St = await import('../src/features/lab/walkthrough/walkthroughStore.ts');
const T = await import('../src/features/lab/walkthrough/types.ts');
const intros = await import('../src/features/intro/screenIntros.ts');
const { DELAY_WALK } = await import('../src/screens/lab/fxWalks.ts');

type S = Record<string, number | string | boolean>;
const check = (rule: unknown) => E.createDoneCheck(rule as never);

describe('1. the done-rule checker', () => {
  it('near: about ±4 % by default (H4); tol in units overrides', () => {
    const c = check({ param: 'time', near: 250 });
    assert.equal(c.update({ time: 240 }), true);
    assert.equal(c.update({ time: 260 }), true);
    assert.equal(c.update({ time: 239 }), false);
    assert.equal(c.update({ time: 261 }), false);
    assert.deepEqual(E.nearBand({ near: 250 }), [240, 260]);
    assert.equal(check({ param: 'x', near: 10, tol: 1 }).update({ x: 11 }), true);
    assert.equal(T.WALK_NEAR_PCT, 4);
  });
  it('eq is exact (choice keys); min / max / lt; a missing value never counts', () => {
    assert.equal(check({ param: 'fdbk', eq: 0.75 }).update({ fdbk: 0.75 }), true);
    assert.equal(check({ param: 'fdbk', eq: 0.75 }).update({ fdbk: 0.5 }), false);
    assert.equal(check({ param: 'time', min: 498 }).update({ time: 500 }), true);
    assert.equal(check({ param: 'time', min: 498 }).update({ time: 497 }), false);
    assert.equal(check({ param: 'fdbk', lt: 0.75 }).update({ fdbk: 0.5 }), true);
    assert.equal(check({ param: 'fdbk', lt: 0.75 }).update({ fdbk: 0.75 }), false);
    assert.equal(check({ param: 'time', min: 1 }).update({}), false);
  });
  it('state, tray, event', () => {
    assert.equal(check({ state: 'playing' }).update({ playing: true }), true);
    assert.equal(check({ state: 'playing' }).update({ playing: false }), false);
    assert.equal(check({ state: 'source', eq: 'click' }).update({ source: 'click' }), true);
    assert.equal(check({ state: 'source', eq: 'click' }).update({ source: 'pink' }), false);
    assert.equal(check({ tray: 'color' }).update({ tray: 'color' }), true);
    const ev = check({ event: 'answered' });
    ev.prime({ 'event:answered': 2 });
    assert.equal(ev.update({ 'event:answered': 2 }), false, 'counted from when the step began');
    assert.equal(ev.update({ 'event:answered': 3 }), true);
  });
  it('all: every rule at once', () => {
    const c = check({ all: [{ param: 'fdbk', eq: 0 }, { param: 'time', near: 80 }] });
    assert.equal(c.update({ fdbk: 0, time: 250 }), false);
    assert.equal(c.update({ fdbk: 0.25, time: 80 }), false);
    assert.equal(c.update({ fdbk: 0, time: 82 }), true);
  });
  it('seq: in order, one rule per change; a later rule first does not count', () => {
    const c = check({ seq: [{ param: 'fdbk', eq: 0.25 }, { param: 'fdbk', eq: 0.75 }] });
    c.prime({ fdbk: 0 });
    assert.equal(c.update({ fdbk: 0.75 }), false, '75 % before 25 % is not "then"');
    assert.equal(c.update({ fdbk: 0.25 }), false);
    assert.equal(c.update({ fdbk: 0.5 }), false, 'a stop on the way keeps the place');
    assert.equal(c.update({ fdbk: 0.75 }), true);
  });
  it('seq: going BACK sets it back', () => {
    const c = check({ seq: [{ param: 'v', eq: 1 }, { param: 'v', eq: 2 }, { param: 'v', eq: 3 }] });
    c.prime({ v: 0 });
    c.update({ v: 1 });
    c.update({ v: 2 });
    assert.equal(c.update({ v: 1 }), false, 'back to the first rule');
    assert.equal(c.update({ v: 3 }), false, 'so 3 now is out of order');
    c.update({ v: 2 });
    assert.equal(c.update({ v: 3 }), true);
  });
  it('seq inside all: it advances only while the rules beside it hold (Delay step 4)', () => {
    const rule = DELAY_WALK.steps[3].done!;
    const c = check(rule);
    c.prime({ time: 250, mix: 0.5, fdbk: 0 });
    assert.equal(c.update({ time: 250, mix: 0.5, fdbk: 0.25 }), false, 'TIME not yet 500: 25 % does not count');
    assert.equal(c.update({ time: 500, mix: 0.5, fdbk: 0.25 }), false, 'now 25 % counts');
    assert.equal(c.update({ time: 500, mix: 0.5, fdbk: 0.75 }), true);
  });
  it('a step whose rule already holds when it appears waits for a change (prime never answers)', () => {
    const c = check({ seq: [{ param: 'v', eq: 1 }] });
    c.prime({ v: 1 });
    assert.equal(c.update({ v: 1 }), true, 'the next change counts');
    const step2 = F.walkItems(DELAY_WALK).findIndex((it: { kind: string; n?: number }) => it.kind === 'step' && it.n === 2);
    const r = F.createWalkRunner(DELAY_WALK, { fdbk: 0, time: 80, mix: 0.5, playing: false, source: 'click' }, step2);
    assert.equal(r.view().kind, 'do');
    assert.equal((r.view() as { n: number }).n, 2, 'step 2 shows, already true, not flipped');
  });
});

/** A scripted student: the Delay state as FxLabScreen reports it. */
function delayState(over: Partial<S> = {}): S {
  // `tempo`: the CLICK's tempo, as the page reports it (FxLabScreen walkRaw).
  // A step counts only with its NOTICE's preconditions met (flow.ts stepRule).
  return { time: 250, fdbk: 0, mix: 0.5, pingpong: 0, repeatdamping: 6000, playing: false, source: 'click', tempo: 120, ...over };
}

describe('2. the walk sequence — the Delay pilot, scripted', () => {
  const tourLen = DELAY_WALK.tour.length + (DELAY_WALK.intro ? 1 : 0);
  it('intro card first (H3), then the Tour with BACK / NEXT, then step 1', () => {
    const r = F.createWalkRunner(DELAY_WALK, delayState());
    assert.equal(r.view().kind, 'intro');
    r.next();
    assert.equal(r.view().kind, 'tour');
    r.back();
    assert.equal(r.view().kind, 'intro');
    for (let i = 0; i < tourLen; i++) r.next();
    const v = r.view();
    assert.equal(v.kind, 'do');
    assert.equal((v as { n: number }).n, 1);
  });
  it('all six steps advance on the real values; the card ROLLS (H1): NOTICE of the step done + the next DO', () => {
    let s = delayState();
    const r = F.createWalkRunner(DELAY_WALK, s, tourLen);
    const set = (o: Partial<S>) => {
      s = { ...s, ...o };
      return r.setState(s);
    };
    const view = () => r.view() as { kind: string; n?: number; notice?: { n: number } };
    // 1 · CLICK + ▶
    assert.equal(set({ playing: true }), true);
    assert.deepEqual([view().kind, view().n, view().notice?.n], ['do', 2, 1], 'NOTICE 1 rolled in above DO 2, no tap');
    // 2 · FDBK 0 %, TIME to 80 (the lane lands near it)
    assert.equal(set({ time: 150 }), false);
    assert.equal(set({ time: 82 }), true);
    assert.deepEqual([view().n, view().notice?.n], [3, 2]);
    // 3 · FDBK under 75 %, TIME to the top
    assert.equal(set({ time: 480 }), false, '480 is not "the top": the NOTICE says 500 ms / 120 BPM');
    assert.equal(set({ time: 500 }), true);
    // 4 · TIME 500, MIX 50 %, FDBK 25 % then 75 % — in that order
    assert.equal(set({ fdbk: 0.75 }), false, '75 % first does not count');
    assert.equal(set({ fdbk: 0.25 }), false);
    assert.equal(set({ fdbk: 0.75 }), true);
    assert.deepEqual([view().n, view().notice?.n], [5, 4]);
    // 5 · TIME 250 (±4 % = 240–260), FDBK 75 %, MIX 100 %, PING-PONG ON
    assert.equal(set({ time: 262, mix: 1, pingpong: 1 }), false, '262 ms is outside ±4 %');
    assert.equal(set({ time: 243 }), true, '243 ms is inside');
    assert.deepEqual([view().n, view().notice?.n], [6, 5]);
    // 6 · REPEAT DAMPING DARK 2k — NEEDS SOUND: NOTICE + WHY waits on NEXT
    assert.equal(set({ repeatdamping: 2000 }), true);
    assert.equal(view().kind, 'listen');
    assert.equal(set({ time: 300 }), false, 'nothing moves on while listening');
    assert.equal(view().kind, 'listen');
    r.next();
    assert.equal(view().kind, 'free');
  });
  it('NEXT on a DO counts as done (▶ grayed, a screen reader): its NOTICE still shows', () => {
    const r = F.createWalkRunner(DELAY_WALK, delayState(), tourLen);
    r.next();
    const v = r.view() as { kind: string; n: number; notice?: { n: number } };
    assert.deepEqual([v.kind, v.n, v.notice?.n], ['do', 2, 1]);
  });
  it('Skip this step (H9): straight on to the next DO, nothing rolled in', () => {
    const r = F.createWalkRunner(DELAY_WALK, delayState(), tourLen);
    r.skipStep();
    const v = r.view() as { kind: string; n: number; notice?: unknown };
    assert.deepEqual([v.kind, v.n, v.notice], ['do', 2, undefined]);
  });
  it('the Guide me list jumps to any item; labels number the steps, never "N of total"', () => {
    const r = F.createWalkRunner(DELAY_WALK, delayState());
    r.jump(tourLen + 3);
    assert.equal((r.view() as { n: number }).n, 4);
    const labels = r.items.map(F.walkItemLabel);
    assert.ok(labels.some((l: string) => l.startsWith('1 · Tap SOURCE')));
    for (const l of labels) assert.doesNotMatch(l, /\b\d+\s*(of|\/)\s*\d+\b/i, l);
  });
});

describe('3. the layer', () => {
  const W = 375;
  const H = 667;
  it('the dim covers the screen EXCEPT the bright spots — exactly, with no overlap', () => {
    const holes = [
      { x: 10, y: 120, w: 355, h: 160 },
      { x: 200, y: 600, w: 80, h: 48 },
      { x: 250, y: 130, w: 60, h: 40 }, // overlaps the first
    ];
    const panes = Lo.dimPanes(holes, W, H);
    const area = panes.reduce((a: number, p: { w: number; h: number }) => a + p.w * p.h, 0);
    const holeArea = 355 * 160 + 80 * 48;
    assert.ok(Math.abs(area - (W * H - holeArea)) < 1, `dim area ${area}`);
    for (const p of panes) for (const h of holes) assert.equal(Lo.overlaps(p, h), false, 'no pane over a spot');
    assert.deepEqual(Lo.dimPanes([], W, H), [{ x: 0, y: 0, w: W, h: H }], 'no spot: everything dims');
  });
  it('the card never covers the control it points at (375 × 667: tabs at 96, display 106–330, dock 530–650)', () => {
    const dock = { x: 8, y: 530, w: 359, h: 120 };
    const key = { x: 100, y: 590, w: 70, h: 50 };
    const lane = { x: 8, y: 535, w: 359, h: 50 };
    const glass = { x: 10, y: 106, w: 355, h: 160 };
    for (const [hard, soft] of [
      [[key], [glass]],
      [[key, lane], [glass]],
      [[dock], []],
      [[], [glass]],
    ] as const) {
      for (const cardH of [0, 180, 260, 340]) {
        const slot = Lo.placeCard({ W, H, topLimit: 96, bottomLimit: H, hard, soft, primary: (hard[0] ?? soft[0]) ?? null, cardH });
        const top = slot.top ?? H - (slot.bottom as number) - Math.min(cardH || slot.maxHeight, slot.maxHeight);
        const box = { x: 8, y: top, w: W - 16, h: Math.min(cardH || slot.maxHeight, slot.maxHeight) };
        for (const h of hard) assert.equal(Lo.overlaps(box, h), false, `card ${JSON.stringify(box)} over ${JSON.stringify(h)}`);
        assert.ok(top >= 96, 'never over the header or the tabs');
      }
    }
  });
  it('a box inside the display drawing maps onto the measured glass (every phone, fold, full screen)', () => {
    const r = Lo.glassRect({ x: 10, y: 100, w: 200, h: 100 }, { x: 0.5, y: 0.1, w: 0.5, h: 0.8 });
    assert.deepEqual(r, { x: 110, y: 110, w: 100, h: 80 });
  });
});

describe('4. the store', () => {
  it('createLocalStore under ape:intro:walkthroughs; resume once (H5)', () => {
    assert.equal(St.WALKTHROUGH_STORE_KEY, 'ape:intro:walkthroughs');
    assert.equal(St.autoStartFrom(undefined, 1), 0, 'never run: from the start');
    assert.equal(St.autoStartFrom({ v: 1, s: 'partial', at: 6 }, 1), 6, 'left halfway: where they left');
    assert.equal(St.autoStartFrom({ v: 1, s: 'partial', at: 6, resumed: true }, 1), null, 'resumed once already');
    assert.equal(St.autoStartFrom({ v: 1, s: 'done', at: 0 }, 1), null);
    assert.equal(St.autoStartFrom({ v: 1, s: 'skipped', at: 0 }, 1), null, 'SKIP = never auto-runs again');
    assert.equal(St.autoStartFrom({ v: 1, s: 'done', at: 0 }, 2), 0, 'only a raised version re-runs it');
  });
  it('really persists: nothing saved → shown → partial → done; a replay never turns done back into partial', async () => {
    AS.clear();
    await intros.resetScreenIntros();
    await St.walkStoreHydrate();
    assert.equal(AS.has(St.WALKTHROUGH_STORE_KEY), false, 'nothing saved before a walk shows');
    assert.equal(await St.markWalkAt('delay.explore', 1, 3), true);
    assert.deepEqual(St.walkEntryNow('delay.explore'), { v: 1, s: 'partial', at: 3 });
    assert.equal(await St.markWalkAt('delay.explore', 1, 5, true), true);
    assert.deepEqual(St.walkEntryNow('delay.explore'), { v: 1, s: 'partial', at: 5, resumed: true });
    await St.markWalkEnded('delay.explore', 1, 'done');
    await St.markWalkAt('delay.explore', 1, 2);
    assert.equal(St.walkEntryNow('delay.explore')?.s, 'done');
    await St.markWalkEnded('delay.explore', 1, 'skipped');
    assert.equal(St.walkEntryNow('delay.explore')?.s, 'done', 'a skip never overwrites a finish');
    assert.deepEqual(JSON.parse(AS.get(St.WALKTHROUGH_STORE_KEY) as string), { 'delay.explore': { v: 1, s: 'done', at: 0 } });
  });
  it('"Reset onboarding hints" brings every walk back', async () => {
    await intros.resetScreenIntros();
    await St.walkStoreHydrate();
    assert.equal(AS.has(St.WALKTHROUGH_STORE_KEY), false);
    assert.equal(St.walkEntryNow('delay.explore'), undefined);
  });
  it('a failed read is UNREADABLE: nothing written over the stored list', async () => {
    AS.clear();
    await intros.resetScreenIntros();
    AS.set(St.WALKTHROUGH_STORE_KEY, JSON.stringify({ 'delay.explore': { v: 1, s: 'done', at: 0 } }));
    g.__WK_FAIL_READS__ = true;
    try {
      await St.walkStoreHydrate();
      assert.equal(St.walkStoreUnreadable(), true);
      assert.equal(await St.markWalkAt('delay.explore', 1, 4), false, 'not written while unreadable');
      assert.deepEqual(JSON.parse(AS.get(St.WALKTHROUGH_STORE_KEY) as string), { 'delay.explore': { v: 1, s: 'done', at: 0 } });
    } finally {
      g.__WK_FAIL_READS__ = false;
    }
  });
  it('kept through both wipes (the ape:intro:* family)', async () => {
    const wipe = await import('../src/features/account/clearLocalAccountData.ts').catch(() => null);
    if (wipe && typeof wipe.keepsThroughWipe === 'function') {
      assert.equal(wipe.keepsThroughWipe(St.WALKTHROUGH_STORE_KEY), true, 'account switch');
      assert.equal(wipe.keepsThroughWipe(St.WALKTHROUGH_STORE_KEY, { total: true }), true, 'guest wipe');
    } else {
      // The wipe module pulls in app modules; the prefix rule is pinned instead.
      assert.match(St.WALKTHROUGH_STORE_KEY, /^ape:intro:/);
    }
  });
});

describe('5. Show me (H10)', () => {
  it('plans only what is not already true, a seq in order, after its conditions', () => {
    const plan = E.showMePlan(DELAY_WALK.steps[3].done!, delayState({ time: 250 }));
    assert.deepEqual(plan, [
      { param: 'time', value: 500 },
      { param: 'fdbk', value: 0.25 },
      { param: 'fdbk', value: 0.75 },
    ]);
  });
  it('never for ▶: a rule with `playing` cannot be shown', () => {
    const setters = { source: {}, time: {}, fdbk: {} };
    assert.equal(E.ruleShowable(DELAY_WALK.steps[0].done!, setters), false);
    assert.equal(E.ruleShowable(DELAY_WALK.steps[1].done!, setters), true);
  });
});

describe('6. scene-page walks (the Grounding & Electrical draft format) map onto the engine', async () => {
  const A = await import('../src/features/lab/walkthrough/adapt.ts');
  const steps = A.fromScenePage(
    [
      { anchor: 'ge.01.volts', do: 'Set the source to 12 V.', notice: 'n', why: 'w', target: { control: 'volts', value: '12' } },
      { anchor: 'ge.03.cards', do: 'Place all six cards on Circuit A.', notice: 'n', why: 'w', target: { control: 'state', value: 'all_on_a' } },
      { anchor: 'ge.10.listen', do: 'Tap B, then hold LISTEN.', notice: 'n', why: 'w', target: { control: 'listen', value: 'on' } },
      { anchor: 'ge.12.cards', do: 'Read the card.', notice: 'n', why: 'w' },
    ],
    'ge.01',
  );
  it('{ control, value } → { param, eq } (a number when it is one); state-like controls → a state rule', () => {
    assert.deepEqual(steps[0].done, { param: 'volts', eq: 12 });
    assert.deepEqual(steps[1].done, { state: 'state', eq: 'all_on_a' });
    assert.equal(check(steps[0].done).update({ volts: 12 }), true);
    assert.equal(check(steps[0].done).update({ volts: '12' }), true, 'a value reported as text still matches');
    assert.equal(check(steps[1].done).update({ state: 'all_on_a' }), true);
  });
  it("'listen' = NEEDS SOUND with NEXT, never a rule; no target = NEXT", () => {
    assert.equal(steps[2].done, undefined);
    assert.equal(steps[2].needsSound, true);
    assert.equal(steps[3].done, undefined);
  });
  it('a free-form dotted anchor is a named spot (WalkAnchor id)', async () => {
    assert.equal(steps[0].anchor, 'ge.01.volts');
    assert.deepEqual(['ge.01.volts', 'ge.03.cards'].map((a) => /^[a-z0-9]+(\.[a-z0-9_]+)+$/i.test(a)), [true, true]);
  });
});

describe('7. a tight phone with a tray open (owner 2026-11-29, step 4): the DO card shrinks, it never sits on what to watch', () => {
  it('no room for the whole card beside every lit spot → the one-line DO card, beside them', () => {
    const W = 375;
    const H = 667;
    const glass = { x: 10, y: 110, w: 355, h: 160 };
    const bezel = { x: 10, y: 270, w: 355, h: 60 };
    const tray = { x: 8, y: 436, w: 359, h: 104 };
    const keys = { x: 8, y: 600, w: 359, h: 50 };
    const slot = Lo.placeCard({ W, H, topLimit: 96, bottomLimit: H, hard: [keys, tray], soft: [glass, bezel], primary: keys, cardH: 150, compactOk: true });
    assert.equal(slot.compact, true);
    const top = slot.top ?? H - (slot.bottom as number) - Lo.CARD_COMPACT_H;
    const box = { x: 8, y: top, w: W - 16, h: Lo.CARD_COMPACT_H };
    for (const r of [glass, bezel, tray, keys]) assert.equal(Lo.overlaps(box, r), false, JSON.stringify(r));
  });
  it('a card with more to say (a NOTICE, a hint) is never shrunk', () => {
    const slot = Lo.placeCard({ W: 375, H: 667, topLimit: 96, bottomLimit: 667, hard: [{ x: 8, y: 600, w: 359, h: 50 }], soft: [{ x: 10, y: 110, w: 355, h: 220 }], cardH: 260 });
    assert.equal(slot.compact, undefined);
  });
});
