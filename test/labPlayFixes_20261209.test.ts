/**
 * Overnight fixes 2026-12-09 (the 12-08 toddler run on the Pixel, open items):
 *
 *  1. "The first ▶ in a lab is sometimes ignored" and
 *  2. "PLAY on the audio notice needs two taps" — one cause. The first sound
 *     in a listed lab waits for the "We’re updating our audio" notice, whose
 *     Modal takes a moment to appear. A learner who saw no answer pressed ▶
 *     again; audioReplacement.ts REFUSED that press ("a notice is already
 *     up"), and the lab's newer press superseded the first (FxLabScreen's
 *     genRef), so PLAY then closed the notice with nothing left to start.
 *     A press made while the notice is up now JOINS it: PLAY lets every
 *     waiting press go on (the lab keeps the newest), a close settles all.
 *  3. "Signal Chain redraws the whole screen 20× a second while sound plays":
 *     the GR poll wrote root state. The readings now live in chainGrStore.ts
 *     and only the GR LEDs and GR lines in chainRack.tsx subscribe (the
 *     Compression lab's grStore fix, 2026-12-08).
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { registerHooks } from 'node:module';

const root = join(import.meta.dirname, '..');
const read = (p: string) => readFileSync(join(root, p), 'utf8').replace(/\r\n/g, '\n');

// audioReplacement imports the server client, navigation and the dialog: stub them
// (the same stubs as test/audioReplacementNotice_20261028).
type Dlg = { onConfirm?: () => void; onCancel?: () => void; onDropped?: () => void };
const g = globalThis as Record<string, unknown>;
g.__LPF_ROUTE__ = null as null | { name: string };
g.__LPF_DIALOGS__ = [] as Dlg[];
const STUBS: Record<string, string> = {
  'lib/supabase': `export const supabase = { rpc: async () => ({ data: null, error: { message: 'missing' } }) };`,
  'navigation/navigationRef': `export const navigationRef = { isReady: () => true, getCurrentRoute: () => globalThis.__LPF_ROUTE__ };`,
  'components/AppDialog': `export function showAppDialog(r) { globalThis.__LPF_DIALOGS__.push(r); }`,
};
registerHooks({
  resolve(spec, ctx, next) {
    for (const [k, src] of Object.entries(STUBS)) if (spec.endsWith(k)) return { url: 'data:text/javascript,' + encodeURIComponent(src), shortCircuit: true };
    if (spec.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(spec)) return next(spec + '.ts', ctx);
    return next(spec, ctx);
  },
});

const ar = await import('../src/features/audio/audioReplacement.ts');
const sf = await import('../src/features/audio/startFenced.ts');
const store = await import('../src/features/audio/audioOutputStore.ts');
const dialogs = () => g.__LPF_DIALOGS__ as Dlg[];
const fresh = (route = 'CompressionLab') => {
  ar.resetAudioReplacementNotice();
  dialogs().length = 0;
  g.__LPF_ROUTE__ = { name: route };
};
const tick = () => new Promise((r) => setTimeout(r, 0));

describe('1 + 2 · a second ▶ while the audio notice is on its way joins it', () => {
  it('two presses, one notice; PLAY answers both "go"', async () => {
    fresh();
    const first = ar.noticeGate();
    const second = ar.noticeGate();
    assert.equal(dialogs().length, 1, 'one notice, not two');
    dialogs()[0].onConfirm!();
    assert.equal(await first, true);
    assert.equal(await second, true, 'the second press is no longer refused');
    assert.equal(await ar.noticeGate(), true, 'acknowledged: the next press plays at once');
    assert.equal(dialogs().length, 1);
  });

  it('a close without PLAY settles every waiting press "no sound", and the next press asks again', async () => {
    fresh('NoiseLab');
    const a = ar.noticeGate();
    const b = ar.noticeGate();
    dialogs()[0].onCancel!();
    assert.equal(await a, false);
    assert.equal(await b, false);
    const c = ar.noticeGate();
    assert.equal(dialogs().length, 2, 'asks again');
    dialogs()[1].onConfirm!();
    assert.equal(await c, true);
  });

  it('a notice dropped unanswered (clearAppDialogs) settles all of them "no sound"', async () => {
    fresh();
    const a = ar.noticeGate();
    const b = ar.noticeGate();
    dialogs()[0].onDropped!();
    assert.deepEqual([await a, await b], [false, false]);
  });

  it('a reset while presses wait (account wipe) settles them, none left awaiting forever', async () => {
    fresh();
    const a = ar.noticeGate();
    ar.resetAudioReplacementNotice();
    assert.equal(await a, false);
  });

  it('the lab path (FxLab: ask, then a generation check): ▶ ▶ PLAY sounds — once, for the newest press', async () => {
    fresh();
    let genRef = 0;
    const sounded: number[] = [];
    // FxLabScreen.start in miniature: gate (→ notice), then the gen check.
    const start = async () => {
      const gen = ++genRef;
      const ok = await store.askBeforeSoundStart();
      if (!ok || gen !== genRef) return;
      sounded.push(gen);
    };
    store.setBeforeSoundStart(ar.noticeGate);
    try {
      const p1 = start();
      const p2 = start(); // "the first ▶ did nothing", so the learner pressed again
      dialogs()[0].onConfirm!();
      await Promise.all([p1, p2]);
      assert.deepEqual(sounded, [2], 'PLAY starts the sound; no third ▶ needed');
    } finally {
      store.setBeforeSoundStart(null);
    }
  });

  it('through startFenced: ▶ ▶ PLAY → the newest start sounds, the older one stands down as superseded', async () => {
    fresh();
    ar.installAudioReplacementNotice();
    store.setIdleBypass(true); // no idle timer left running in the test
    store.enableAudioOutput();
    let gen = 0;
    const voice: string[] = [];
    const run = () => {
      const mine = ++gen;
      return sf.startFenced({
        start: () => {
          voice.push(`start ${mine}`);
        },
        stop: (_v, why) => {
          voice.push(`stop ${mine} ${why}`);
        },
        isCurrent: () => mine === gen,
      });
    };
    try {
      const a = run();
      const b = run();
      await tick();
      assert.deepEqual(voice, [], 'nothing sounds before PLAY');
      dialogs()[0].onConfirm!();
      const [ra, rb] = await Promise.all([a, b]);
      assert.deepEqual(rb, { status: 'started', value: undefined });
      assert.deepEqual(ra, { status: 'blocked', why: 'superseded' });
    } finally {
      store.disableAudioOutput();
      store.setIdleBypass(false);
      store.setBeforeSoundStart(null);
    }
  });

  it('source: a press while the notice is up is queued, never declined', () => {
    const s = read('src/features/audio/audioReplacement.ts');
    const fn = s.slice(s.indexOf('export function runAfterNotice'), s.indexOf('export function noticeGate'));
    assert.match(fn, /waiters\.push\(\{ start, declined \}\);\n\s*if \(showing\) return;/);
    assert.doesNotMatch(fn, /if \(showing\) \{\s*declined\?\.\(\);/);
    assert.match(fn, /onConfirm: \(\) => \{\s*acknowledged\.add\(area\);\s*answerWaiters\(true\);/);
    assert.match(fn, /onCancel: \(\) => answerWaiters\(false\)/);
    assert.match(fn, /onDropped: \(\) => answerWaiters\(false\)/);
  });
});

describe('3 · Signal Chain: a GR reading re-renders only the GR readouts', async () => {
  const { createChainGrStore, CHAIN_GR_ZERO, CHAIN_GR_EPS_DB } = await import('../src/screens/lab/chainGrStore.ts');

  it('the store notifies on a displayable move, skips an invisible one, and a stop always lands', () => {
    const s = createChainGrStore();
    let n = 0;
    s.subscribe(() => n++);
    s.set({ comp: 3, gate: 0, limiter: 0 });
    assert.equal(n, 1);
    s.set({ comp: 3 + CHAIN_GR_EPS_DB / 2, gate: 0, limiter: 0 });
    assert.equal(n, 1, 'under 0.05 dB: no re-render');
    assert.equal(s.get().comp, 3);
    s.set({ comp: 3, gate: 0, limiter: 1.2 });
    assert.equal(n, 2);
    s.set(CHAIN_GR_ZERO);
    assert.equal(n, 3);
    assert.deepEqual(s.get(), { comp: 0, gate: 0, limiter: 0 });
    s.set({ comp: 0, gate: 0, limiter: 0 });
    assert.equal(n, 3, 'already zero');
    s.set({ comp: Number.NaN, gate: 0, limiter: 0 });
    assert.equal(n, 3, 'a non-number reading is read as 0');
  });

  const screen = read('src/screens/lab/SignalChainLabScreen.tsx');
  const rack = read('src/screens/lab/chainRack.tsx');

  it('the screen keeps no GR state: the poll writes the store', () => {
    assert.doesNotMatch(screen, /useState\(\{ comp: 0, gate: 0, limiter: 0 \}\)/);
    assert.doesNotMatch(screen, /setGr\(/);
    assert.match(screen, /const \[grStore\] = useState\(createChainGrStore\);/);
    assert.match(screen, /if \(g\) grStore\.set\(g\);/);
    assert.match(screen, /grStore\.set\(CHAIN_GR_ZERO\);/);
    assert.match(screen, /grStore=\{grStore\}/);
  });

  it('only the GR LED row and the GR line subscribe (useSyncExternalStore through useChainGr)', () => {
    assert.match(read('src/screens/lab/chainGrStore.ts'), /useSyncExternalStore\(store\.subscribe, get, get\)/);
    assert.equal((rack.match(/useChainGr\(/g) ?? []).length, 2);
    assert.match(rack, /function GrLedRow\([\s\S]*?const grDb = useChainGr\(store, grKey\);/);
    assert.match(rack, /function GrLine\([\s\S]*?const grv = useChainGr\(store, grKey\);/);
    // ChainRack and UnitPanel themselves take the store, never a reading.
    assert.doesNotMatch(rack, /gr: \{ comp: number; gate: number; limiter: number \}/);
    assert.doesNotMatch(rack, /grDb=\{/);
  });
});
