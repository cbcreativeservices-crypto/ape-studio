/**
 * Rulings fix, area labsShell (owner rulings 2026-12-02 on the toddler HOLDs;
 * NOTES OWNER_RULINGS_20261202.md "labsShell").
 *
 *   R1  Damaged lab-progress data [OWNER (a)]: labCompletion moves onto the
 *       safe store (createLocalStore). A damaged `ape:labProgress` blob is set
 *       aside under `ape:labProgress:damaged` and the record starts fresh; a
 *       failed read is never written over; the stored shape is unchanged.
 *   R2  REQUIRED marks while the done record is unreadable / not back
 *       [OWNER]: no tile is marked and the menu shows its "couldn't check"
 *       line (withDoneRecord in requiredLabsCore; the hook feeds it).
 *   R3  New phone, AUDIO FUNDAMENTALS CREDIT banner [LEAD]: the app has no
 *       local rule for "Fundamentals complete" (the server decides by its
 *       labs table, promote-only), so nothing is derived on the phone; the
 *       banner still shows only the server's answer. Comp A brief in the log.
 *   R4  labMenuView.ts comment no longer says the choice is shared.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
/** Source with comments stripped. */
const code = (p: string) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

type Kv = { map: Map<string, string>; failGet: boolean; sets: string[] };
const kv: Kv = { map: new Map(), failGet: false, sets: [] };
(globalThis as unknown as { __t3lsKv: Kv }).__t3lsKv = kv;
(globalThis as unknown as { __DEV__: boolean }).__DEV__ = false;

const STUBS: Record<string, string> = {
  'async-storage': `const kv = globalThis.__t3lsKv; export default {
    getItem: async (k) => { if (kv.failGet) throw new Error('read failed'); return kv.map.has(k) ? kv.map.get(k) : null; },
    setItem: async (k, v) => { kv.sets.push(k); kv.map.set(k, String(v)); },
    removeItem: async (k) => { kv.map.delete(k); },
    multiGet: async (ks) => ks.map((k) => [k, kv.map.has(k) ? kv.map.get(k) : null]),
    multiSet: async (rows) => { for (const [k, v] of rows) kv.map.set(k, v); },
    multiRemove: async (ks) => { for (const k of ks) kv.map.delete(k); },
    getAllKeys: async () => [...kv.map.keys()],
  };`,
  supabase: `export const supabase = {
    auth: { async getSession() { return { data: { session: null } }; } },
    rpc: async () => ({ data: null, error: { message: 'stub' } }),
    from: () => ({ select: async () => ({ data: null, error: { message: 'stub' } }) }),
  };`,
  sync: `export const emitStudyProgress = () => {};`,
  reviewPrompt: `export const noteHighValueEvent = async () => {};`,
};
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === '@react-native-async-storage/async-storage') return { url: 't3ls-stub:async-storage', shortCircuit: true };
    if (/\/lib\/supabase$/.test(specifier)) return { url: 't3ls-stub:supabase', shortCircuit: true };
    if (/\/study\/sync$/.test(specifier)) return { url: 't3ls-stub:sync', shortCircuit: true };
    if (/\/review\/reviewPrompt$/.test(specifier)) return { url: 't3ls-stub:reviewPrompt', shortCircuit: true };
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$|\.json$/.test(specifier) && context.parentURL) {
      for (const ext of ['.ts', '.tsx', '/index.ts']) {
        const candidate = new URL(specifier + ext, context.parentURL);
        if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
      }
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url.startsWith('t3ls-stub:')) return { format: 'module', shortCircuit: true, source: STUBS[url.slice('t3ls-stub:'.length)] };
    return nextLoad(url, context);
  },
});

const settle = async () => {
  for (let i = 0; i < 6; i++) await new Promise((r) => setTimeout(r, 0));
};

const KEY = 'ape:labProgress';
const DAMAGED = 'ape:labProgress:damaged';
type LC = typeof import('../src/features/lab/labCompletion.ts');
let fresh = 0;
/** A fresh labCompletion module (a fresh store) on the storage as it is now. */
async function load(): Promise<LC> {
  fresh++;
  const m = (await import(`../src/features/lab/labCompletion.ts?t3ls=${fresh}` as string)) as LC;
  await m.hydrateLabCompletion();
  await settle();
  return m;
}

describe('R1 — damaged lab progress is set aside, never written over (owner (a))', () => {
  it('a blob that is not JSON is copied to :damaged; the record starts fresh and the next unit writes', async () => {
    kv.map.clear();
    kv.map.set(KEY, '{"units":{"af_patchbay":["p1"');
    const lc = await load();
    assert.equal(kv.map.get(DAMAGED), '{"units":{"af_patchbay":["p1"', 'the damaged copy was not set aside');
    assert.equal(lc.isLabCompletionUnreadable(), false, 'a damaged copy is not an unreadable one');
    assert.equal(lc.hasLabUnit('af_patchbay', 'p1'), false);
    lc.markLabUnit('af_amplitude', 'reviewed');
    await settle();
    assert.deepEqual(JSON.parse(kv.map.get(KEY)!), { units: { af_amplitude: ['reviewed'] }, sent: [], af: false });
    assert.equal(kv.map.get(DAMAGED), '{"units":{"af_patchbay":["p1"', 'the set-aside copy is kept');
  });

  it('JSON that is not a record (null, a number, a list) is damaged too', async () => {
    for (const raw of ['null', '7', '["af_cables"]']) {
      kv.map.clear();
      kv.map.set(KEY, raw);
      await load();
      assert.equal(kv.map.get(DAMAGED), raw, raw);
    }
  });

  it('a good blob still loads in the same shape; bad fields inside it are dropped', async () => {
    kv.map.clear();
    kv.map.set(KEY, JSON.stringify({ units: { af_patchbay: ['p1', 2, 'p2'], junk: 'x' }, sent: ['af_cables', null], af: true }));
    const lc = await load();
    assert.equal(kv.map.has(DAMAGED), false);
    assert.equal(lc.hasLabUnit('af_patchbay', 'p1'), true);
    assert.equal(lc.hasLabUnit('af_patchbay', 'p2'), true);
    assert.equal(lc.isLabCreditSent('af_cables'), true);
    assert.equal(lc.audioFundamentalsComplete(), true);
    const v = lc.parseLabRecord({ units: { a: ['x'] }, sent: ['k'], af: true });
    assert.equal(lc.serializeLabRecord(v), JSON.stringify({ units: { a: ['x'] }, sent: ['k'], af: true }));
  });

  it('a FAILED read is unreadable: nothing is written; the unit waits and is applied on the next good read', async () => {
    kv.map.clear();
    kv.map.set(KEY, JSON.stringify({ units: { af_patchbay: ['p1'] }, sent: [], af: false }));
    kv.failGet = true;
    const lc = await load();
    assert.equal(lc.isLabCompletionUnreadable(), true);
    kv.sets.length = 0;
    lc.markLabUnit('af_patchbay', 'p2');
    await settle();
    assert.equal(kv.sets.includes(KEY), false, 'written over a copy that could not be read');
    assert.equal(lc.hasLabUnit('af_patchbay', 'p2'), true, 'the screen still shows the unit');
    kv.failGet = false;
    await lc.hydrateLabCompletion();
    await settle();
    assert.equal(lc.isLabCompletionUnreadable(), false);
    assert.deepEqual([...JSON.parse(kv.map.get(KEY)!).units.af_patchbay].sort(), ['p1', 'p2']);
    assert.equal(kv.map.has(DAMAGED), false, 'a failed read is not damage');
  });

  it('the account wipe drops the record (the store reset reaches it)', async () => {
    kv.map.clear();
    kv.map.set(KEY, JSON.stringify({ units: { af_amplitude: ['reviewed'] }, sent: ['af_amplitude'], af: true }));
    const lc = await load();
    assert.equal(lc.isLabDone('af_amplitude'), true);
    kv.map.delete(KEY); // the ape:* sweep runs first
    lc.resetLocal();
    await settle();
    assert.equal(lc.isLabDone('af_amplitude'), false);
    assert.equal(lc.audioFundamentalsComplete(), false);
  });

  it('a FAILED sweep: the store reads the key again after the wipe, and the departing copy still never becomes the next account\'s (checker 2026-12-02)', async () => {
    kv.map.clear();
    kv.map.set(KEY, JSON.stringify({ units: { af_amplitude: ['reviewed'] }, sent: ['af_cables'], af: true }));
    const lc = await load();
    assert.equal(lc.isLabDone('af_cables'), true);
    lc.resetLocal(); // the sweep's removal failed: the key is still there
    await settle();
    assert.equal(lc.isLabDone('af_cables'), false, 'the departing account\'s credit leaked into the next');
    assert.equal(lc.hasLabUnit('af_amplitude', 'reviewed'), false, 'the departing account\'s units leaked (retryUnsent would send them)');
    assert.equal(lc.audioFundamentalsComplete(), false);
    assert.deepEqual(JSON.parse(kv.map.get(KEY)!), { units: {}, sent: [], af: false }, 'the departing copy is replaced');
    lc.markLabUnit('af_patchbay', 'p1'); // the next account's own work still lands
    await settle();
    assert.equal(lc.hasLabUnit('af_patchbay', 'p1'), true);
  });

  it('source: on createLocalStore, no hand-rolled storage left; the lists that track hand-rolled writers shrank', () => {
    const s = code('src/features/lab/labCompletion.ts');
    assert.match(s, /import \{ createLocalStore \} from '\.\.\/storage\/localStore';/);
    assert.match(s, /const store = createLocalStore<LabRecord>\(\{\s*key: STORAGE_KEY,\s*empty: emptyRecord,\s*parse: parseLabRecord,\s*serialize: serializeLabRecord,\s*onReset: onAccountWipe,\s*\}\);/);
    assert.doesNotMatch(s, /AsyncStorage|JSON\.parse/);
    assert.doesNotMatch(read('test/failedSaveNotice_20261003.test.ts'), /'features\/lab\/labCompletion\.ts'/);
    assert.doesNotMatch(read('test/failedSaveNoticeLegacy_20261003.test.ts'), /'features\/lab\/labCompletion\.ts'/);
  });
});

const CORE = await import('../src/features/lab/requiredLabsCore.ts');

describe('R2 — REQUIRED marks wait for a done record that can be trusted (owner: show the "couldn\'t check" line)', () => {
  const marked = { kind: 'set' as const, required: new Set(['tile-a']), lessons: new Set<string>() };
  const cleared = { kind: 'set' as const, required: new Set<string>(), lessons: new Set<string>() };
  const ok = { deviceUnreadable: false, serverRead: 'read' as const };

  it('device record unreadable, or the server read failed → unknown/unreadable (the line shows, no tile marked)', () => {
    assert.deepEqual(CORE.withDoneRecord(marked, { ...ok, deviceUnreadable: true }), { kind: 'unknown', reason: 'unreadable' });
    assert.deepEqual(CORE.withDoneRecord(marked, { ...ok, serverRead: 'failed' }), { kind: 'unknown', reason: 'unreadable' });
    assert.deepEqual(CORE.withDoneRecord(marked, { deviceUnreadable: true, serverRead: 'pending' }), { kind: 'unknown', reason: 'unreadable' });
  });

  it('the server read still out → unknown/loading (no tile marked, nothing said)', () => {
    assert.deepEqual(CORE.withDoneRecord(marked, { ...ok, serverRead: 'pending' }), { kind: 'unknown', reason: 'loading' });
  });

  it('a trusted record, a known guest, or nothing left to mark → unchanged', () => {
    assert.equal(CORE.withDoneRecord(marked, ok), marked);
    assert.equal(CORE.withDoneRecord(marked, { ...ok, serverRead: 'none' }), marked);
    assert.equal(CORE.withDoneRecord(cleared, { deviceUnreadable: true, serverRead: 'failed' }), cleared, 'done here is done: the record only grows');
    const none = { kind: 'none' as const };
    assert.equal(CORE.withDoneRecord(none, { deviceUnreadable: true, serverRead: 'failed' }), none);
  });

  it('the hook feeds it both reads; the menu shows the unknown line for every unknown that is not loading', () => {
    const h = code('src/features/lab/requiredLabs.ts');
    assert.match(h, /const deviceUnreadable = useLabCompletionUnreadable\(\);/);
    assert.match(h, /const serverRead = useLabServerCreditRead\(\);/);
    assert.match(h, /withDoneRecord\(requiredLabMarks\(\{ readState, bundles, isDone: \(k\) => done\.has\(k\) \}\), \{ deviceUnreadable, serverRead \}\)/);
    assert.match(h, /\[readState, bundles, done, deviceUnreadable, serverRead\]/);
    const menu = code('src/screens/lab/EarLabScreen.tsx');
    assert.match(menu, /reqMarks\.kind === 'unknown' && reqMarks\.reason !== 'loading'\s*\? REQUIRED_UNKNOWN_LINE/);
    assert.match(read('src/screens/lab/EarLabScreen.tsx'), /export const REQUIRED_UNKNOWN_LINE = "Couldn't check which labs your enrollments require\.";/);
  });
});

describe('R3 — the credit banner shows only the server\'s answer (no rule on the phone to derive it from)', () => {
  it('afComplete comes from the server only (mark_lab_complete or the saved credit row); the lab-record read adds `sent` only', () => {
    const s = code('src/features/lab/labCompletion.ts');
    // Updated 2026-12-02 (Comp A's answer): the saved credit row now restores
    // the banner on a new phone, pinned in test/compaReply_20261202.
    const pull = s.slice(s.indexOf('async function pullServerLabCredit'), s.indexOf('let afRestoredGen'));
    assert.ok(pull.length > 100);
    assert.doesNotMatch(pull, /\baf\b\s*:/, 'the lab-record pull must not decide the credit');
    assert.match(s, /audio_fundamentals_complete/);
    assert.match(read('src/features/lab/FundamentalsCreditBanner.tsx'), /const earned = useAudioFundamentalsComplete\(\);[\s\S]{0,400}?if \(!earned\) return null;/);
  });
});

describe('R4 — labMenuView comment matches the owner 2026-12-01 ruling', () => {
  it('no "ONE choice shared"; says Advanced always opens BY CATEGORY and never saves', () => {
    const s = read('src/features/lab/labMenuView.ts');
    assert.doesNotMatch(s, /ONE choice shared/);
    assert.match(s, /The saved choice belongs to Audio Fundamentals only/);
    assert.match(s, /Advanced Training Labs ALWAYS\s*\*\s*opens on BY CATEGORY and never saves a tap/);
  });
});
