/**
 * Owner 2026-12-30, Compression guide on the Pixel (D1 of the phone checklist):
 *   1. step 2 asked for THRESH -40 dB, the finger let go at -39, and no pick
 *      under SPEED could ever finish the step: a slider let go close to the
 *      asked value now lands on it (sliderLanding.ts);
 *   2. on "STEP 1 DONE", NEXT TASK "Tap SPEED", the row opened under the card:
 *      opening the next task's own row now folds the NOTICE away.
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
const { sliderLanding, LAND_WITHIN } = await import('../src/features/lab/walkthrough/sliderLanding.ts');
const F = await import('../src/features/lab/walkthrough/flow.ts');
const { fxWalkFor } = await import('../src/screens/lab/fxWalks.ts');

const lin = (lo: number, hi: number) => (v: number) => (v - lo) / (hi - lo);
const log = (lo: number, hi: number) => (v: number) => Math.log(v / lo) / Math.log(hi / lo);
const noop = () => {};
const COMP = { thresh: { set: noop, pos: lin(-50, -10) }, ratio: { set: noop, pos: log(1, 20) }, makeup: { set: noop, pos: lin(0, 12) } };
const OPEN = { thresh: -40, ratio: 4, attack: 0.5, release: 30, makeup: 0, source: 'burst', playing: false, tempo: 120 };
const walk = fxWalkFor('compression')!;
const itemOf = (id: string) => F.walkItems(walk).findIndex((i) => i.kind === 'step' && i.step.id === id);
const land = (r: ReturnType<typeof F.createWalkRunner>, state: Record<string, number | string | boolean>, lane: string) =>
  sliderLanding({ walk, view: r.view(), state, lane, passed: r.passed(), setters: COMP });

describe('a slider let go close to the asked value lands on it', () => {
  it("the owner's step 2: -39 lands on -40, and then 50 ms and 0.5 ms finish the step", () => {
    const stuck = { ...OPEN, thresh: -39 };
    const r = F.createWalkRunner(walk, stuck, itemOf('compression.attack'));
    // Before: at -39 the picks never count.
    assert.equal(r.setState({ ...stuck, attack: 50 }), false);
    assert.equal(r.setState(stuck), false);
    assert.deepEqual(land(r, stuck, 'thresh'), { param: 'thresh', value: -40 });
    assert.equal(r.setState(OPEN), false);
    assert.equal(r.setState({ ...OPEN, attack: 50 }), false);
    assert.equal(r.setState(OPEN), true);
  });
  it('two dB off lands, three does not; a value already right and another slider are left alone', () => {
    const r = F.createWalkRunner(walk, OPEN, itemOf('compression.attack'));
    assert.equal(land(r, { ...OPEN, thresh: -42 }, 'thresh')?.value, -40);
    assert.equal(land(r, { ...OPEN, thresh: -38 }, 'thresh')?.value, -40);
    assert.equal(land(r, { ...OPEN, thresh: -37 }, 'thresh'), null);
    assert.equal(land(r, OPEN, 'thresh'), null);
    assert.equal(land(r, { ...OPEN, thresh: -39 }, 'makeup'), null);
    assert.equal(sliderLanding({ walk, view: r.view(), state: { ...OPEN, thresh: -39 }, lane: null, passed: [], setters: COMP }), null);
  });
  it('in a sequence only the value asked for next pulls: -30 first, then -20', () => {
    const s = { ...OPEN, source: 'sine', attack: 5, thresh: -25 };
    const r = F.createWalkRunner(walk, s, itemOf('compression.threshold'));
    assert.equal(land(r, { ...s, thresh: -21 }, 'thresh'), null, '-20 is not asked yet');
    assert.equal(land(r, { ...s, thresh: -29 }, 'thresh')?.value, -30);
    r.setState({ ...s, thresh: -30 });
    assert.equal(land(r, { ...s, thresh: -29 }, 'thresh'), null, '-30 is behind');
    assert.equal(land(r, { ...s, thresh: -21 }, 'thresh')?.value, -20);
  });
  it('free play and a page whose slider has no position never move by themselves', () => {
    const free = F.createWalkRunner(walk, OPEN, F.walkItems(walk).length - 1);
    assert.equal(land(free, { ...OPEN, thresh: -39 }, 'thresh'), null);
    const r = F.createWalkRunner(walk, OPEN, itemOf('compression.attack'));
    assert.equal(sliderLanding({ walk, view: r.view(), state: { ...OPEN, thresh: -39 }, lane: 'thresh', passed: [], setters: { thresh: { set: noop } } }), null);
  });
  it('the reach stays small (5 % of the travel)', () => assert.equal(LAND_WITHIN, 0.05));
  it('every lab that hands its guide a slider says where a value sits on it', () => {
    for (const p of [
      'src/screens/lab/FxLabScreen.tsx',
      'src/screens/lab/electronics/pages/BenchLessonPage.tsx',
      'src/screens/lab/electronics/pages/CasePage.tsx',
      'src/screens/lab/grounding/pages/Lesson01Page.tsx',
      'src/screens/lab/grounding/pages/Lesson06Page.tsx',
      'src/screens/lab/safety/pages/SafetyLesson02Page.tsx',
      'src/screens/lab/safety/pages/SafetyLesson07Page.tsx',
    ]) {
      // A `steps` control's values are names, not numbers: its few stops need no help.
      for (const l of code(p).split('\n').filter((x) => /set: .*slider: /.test(x) && !x.includes("'steps'"))) assert.match(l, /pos: \(/, `${p}: ${l.trim()}`);
    }
  });
  it('the host lands it after the finger lifts, never mid-drag or in the beat', () => {
    const host = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
    assert.match(host, /const lifted = wasDragging\.current && !dragging;/);
    assert.match(host, /if \(!r \|\| draggingRef\.current \|\| r\.pending\(\)\) return;/);
  });
});

describe("opening the next task's own row starts that task", () => {
  const host = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
  it('only a row opened while the NOTICE is up, and only one the next task names', () => {
    assert.match(host, /const opened = trayOpen !== lastRow\.current \? trayOpen : null;/);
    assert.match(host, /noticeUp && trayOpen != null && ownTray\(walk, view, trayOpen,/);
    assert.match(host, /const nextRowOpen = nextRow != null && openedRow === nextRow;/);
  });
  it('a row already open under the card: a tap on its key brings it out, never closes it', async () => {
    const W = await import('../src/features/lab/walkthrough/walkFocus.ts');
    let shown = 0;
    W.setRowUnderCard({ name: 'env', show: () => { shown += 1; } });
    assert.equal(W.showRowUnderCard('src'), false, 'another key works as always');
    assert.equal(W.showRowUnderCard('env'), true);
    assert.equal(shown, 1);
    W.setRowUnderCard(null);
    assert.equal(W.showRowUnderCard('env'), false, 'with no card, a second tap closes the row as always');
    const rack = code('src/screens/lab/rack/RackUnit.tsx');
    assert.equal(rack.split('if (openTrayId === p.id && showRowUnderCard(p.anchor ?? p.id)) return;').length - 1, 2, 'both kinds of key that open a row');
  });
  it('folds the NOTICE, unless it is waiting for its restore', () => {
    assert.match(host, /if \(!noticeHeldRef\.current && runnerRef\.current\?\.dropNotice\(\)\) bump\(\);/);
  });
});
