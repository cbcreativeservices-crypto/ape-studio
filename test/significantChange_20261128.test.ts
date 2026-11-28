/**
 * SIGNIFICANT CHANGE: a parent's OK for a new feature (Texas SB 2420 Sec.
 * 121.053; owner go 2026-11-28, "Go with all four"). Built into 1.0.1 so a
 * later OTA can gate a new feature for a Texas minor with no store build.
 *
 *   1. The list ships EMPTY: nothing is gated, and nothing native is asked.
 *   2. Mapping: Google's SignificantChangeStatus + approval date, Apple's
 *      RegulatoryFeature + PermissionKit answers → open | pending | declined
 *      | not_applicable. Adults, unknown age, errors, old binaries, web →
 *      not_applicable (the feature opens: today's behaviour).
 *   3. The gate: a listed feature with a minor + pending / declined stays
 *      closed; adult / unknown open; failures and timeouts open.
 *   4. GUARD: nothing about age or consent leaves the phone.
 *   5. Native pins (Swift and Kotlin are not compiled here).
 */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  CHANGE_ASK,
  CHANGE_ASK_AGAIN,
  CHANGE_DECLINED_ANDROID,
  CHANGE_DECLINED_IOS,
  CHANGE_DECLINED_TITLE,
  CHANGE_NOT_SENT,
  CHANGE_PENDING_ANDROID,
  CHANGE_PENDING_IOS,
  CHANGE_PENDING_TITLE,
  CHANGE_SENT,
  SIGNIFICANT_CHANGES,
  SIGNIFICANT_CHANGE_STATUS as S,
  decideSignificantChange,
  findSignificantChange,
  isChangeClosed,
  significantChangeWords,
  type SignificantChange,
} from '../src/features/age/significantChangeMap.ts';
import { createSignificantChangeGate } from '../src/features/age/significantChange.ts';
import type { StoreAgeBand } from '../src/features/age/storeAgeMap.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const code = (p: string) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const walk = (dir: string, re: RegExp, out: string[] = []): string[] => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, re, out);
    else if (re.test(name)) out.push(relative(ROOT, p).split(sep).join('/'));
  }
  return out;
};

const LAB: SignificantChange = {
  key: 'lab:grounding-safety',
  description: 'Adds the Grounding & Safety lab, a required lesson on electrical safety.',
  effectiveDate: '2027-01-15',
};
const ms = (iso: string) => Date.parse(iso);
const droid = (extra: Record<string, unknown>) => ({ platform: 'android', kind: 'result', accessStatus: 1, ageLower: 13, ageUpper: 15, ...extra });
const ios = (extra: Record<string, unknown>) => ({ platform: 'ios', kind: 'state', consentRequired: true, adultNotice: false, responses: [], ...extra });
const MINORS: StoreAgeBand[] = ['teen', 'child'];

/* ── 1. The list ships empty ──────────────────────────────────────────── */

describe('1.0.1 gates nothing: the list is empty', () => {
  it('SIGNIFICANT_CHANGES is empty, and every key is not listed', () => {
    assert.deepEqual([...SIGNIFICANT_CHANGES], []);
    for (const k of ['lab:grounding-safety', 'forum', '', 'anything']) assert.equal(findSignificantChange(k), null);
  });

  it('an unlisted key is not_applicable before the band or the native module is asked', async () => {
    let band = 0;
    let loads = 0;
    const g = createSignificantChangeGate({
      list: () => SIGNIFICANT_CHANGES,
      band: async () => {
        band++;
        return 'teen';
      },
      load: () => {
        loads++;
        return null;
      },
    });
    assert.equal(await g.gate('lab:grounding-safety'), 'not_applicable');
    assert.equal(await g.ask('lab:grounding-safety'), false);
    assert.equal(band, 0);
    assert.equal(loads, 0);
  });

  it('a malformed entry gates nothing', () => {
    const bad: SignificantChange[] = [
      { key: 'a', description: '  ', effectiveDate: '2027-01-15' },
      { key: 'b', description: 'x', effectiveDate: '15/01/2027' },
      { key: 'c', description: 'x', effectiveDate: '2027-13-45' },
    ];
    for (const k of ['a', 'b', 'c']) assert.equal(findSignificantChange(k, bad), null, k);
    assert.deepEqual(findSignificantChange(LAB.key, [LAB]), LAB);
  });
});

/* ── 2. Mapping ───────────────────────────────────────────────────────── */

describe('Google: SignificantChangeStatus + approval date', () => {
  it('a minor: APPROVED opens; PENDING / DECLINED close unless the approval date covers this change', () => {
    for (const band of MINORS) {
      const d = (x: Record<string, unknown>) => decideSignificantChange(LAB, band, droid(x)).gate;
      assert.equal(d({ changeStatus: S.APPROVED }), 'open');
      assert.equal(d({ changeStatus: S.APPROVED, changeApprovedAt: ms('2026-06-01') }), 'open');
      assert.equal(d({ changeStatus: S.PENDING }), 'pending');
      assert.equal(d({ changeStatus: S.DECLINED }), 'declined');
      // an approval effective before this change does not cover it
      assert.equal(d({ changeStatus: S.PENDING, changeApprovedAt: ms('2027-01-14T00:00:00Z') }), 'pending');
      assert.equal(d({ changeStatus: S.DECLINED, changeApprovedAt: ms('2026-12-01T00:00:00Z') }), 'declined');
      // one on or after it does (a later change is the one still waiting)
      assert.equal(d({ changeStatus: S.PENDING, changeApprovedAt: ms('2027-01-15T00:00:00Z') }), 'open');
      assert.equal(d({ changeStatus: S.DECLINED, changeApprovedAt: ms('2027-03-01T00:00:00Z') }), 'open');
      // a date stamp at a time-zone midnight still lands on its own day
      assert.equal(d({ changeStatus: S.PENDING, changeApprovedAt: ms('2027-01-15T08:00:00Z') }), 'open');
      assert.equal(d({ changeStatus: S.PENDING, changeApprovedAt: ms('2027-01-14T15:00:00Z') }), 'open');
      assert.equal(d({ changeStatus: S.PENDING, changeApprovedAt: ms('2027-01-14T08:00:00Z') }), 'pending');
      // no status: unsupervised, or no change reported in Play Console yet
      assert.equal(d({}), 'not_applicable');
      assert.equal(d({ changeStatus: S.UNSPECIFIED }), 'not_applicable');
      assert.equal(d({ changeStatus: 9 }), 'not_applicable');
      assert.equal(d({ changeStatus: '2' }), 'not_applicable');
      // Android never offers an in-app request
      assert.equal(decideSignificantChange(LAB, band, droid({ changeStatus: S.PENDING })).canAsk, false);
    }
  });

  it('anything but a SHARED result is not applicable', () => {
    for (const raw of [
      { platform: 'android', kind: 'result', accessStatus: 2, changeStatus: S.PENDING },
      { platform: 'android', kind: 'access', accessStatus: 3, changeStatus: S.PENDING },
      { platform: 'android', kind: 'ineligible' },
      { platform: 'android', kind: 'error', errorCode: -3 },
    ]) {
      assert.equal(decideSignificantChange(LAB, 'teen', raw).gate, 'not_applicable', JSON.stringify(raw));
    }
  });

  it('adults and an unknown age: not applicable, whatever Google says', () => {
    for (const band of ['adult', 'unknown'] as const) {
      for (const changeStatus of [S.PENDING, S.DECLINED, S.APPROVED]) {
        assert.equal(decideSignificantChange(LAB, band, droid({ changeStatus })).gate, 'not_applicable');
      }
    }
  });
});

describe('Apple: RegulatoryFeature + PermissionKit answers', () => {
  it('a minor who needs parental consent: no answer → pending (can ask), approval → open, denial → declined (can ask again)', () => {
    for (const band of MINORS) {
      assert.deepEqual(decideSignificantChange(LAB, band, ios({})), { gate: 'pending', canAsk: true, acknowledge: false });
      assert.deepEqual(
        decideSignificantChange(LAB, band, ios({ responses: [{ description: LAB.description, answer: 'approval' }] })),
        { gate: 'open', canAsk: false, acknowledge: false },
      );
      assert.deepEqual(
        decideSignificantChange(LAB, band, ios({ responses: [{ description: LAB.description, answer: 'denial' }] })),
        { gate: 'declined', canAsk: true, acknowledge: false },
      );
    }
  });

  it('only THIS change’s answer counts; the latest answer heard wins', () => {
    const other = { description: 'Adds video calls.', answer: 'approval' };
    assert.equal(decideSignificantChange(LAB, 'teen', ios({ responses: [other] })).gate, 'pending');
    assert.equal(
      decideSignificantChange(LAB, 'teen', ios({ responses: [{ description: LAB.description, answer: 'denial' }, { description: LAB.description, answer: 'approval' }] })).gate,
      'open',
    );
    assert.equal(decideSignificantChange(LAB, 'teen', ios({ responses: [null, 7, { description: LAB.description, answer: 'maybe' }] })).gate, 'pending');
    assert.equal(decideSignificantChange(LAB, 'teen', ios({ responses: 'nope' })).gate, 'pending');
  });

  it('no parental-consent feature, an older iOS, an error: not applicable', () => {
    assert.equal(decideSignificantChange(LAB, 'teen', ios({ consentRequired: false })).gate, 'not_applicable');
    assert.equal(decideSignificantChange(LAB, 'teen', ios({ consentRequired: 'true' })).gate, 'not_applicable');
    for (const raw of [
      { platform: 'ios', kind: 'unsupported' },
      { platform: 'ios', kind: 'error', error: 'notAvailable' },
      { platform: 'ios', kind: 'error', error: 'network' },
    ]) {
      assert.deepEqual(decideSignificantChange(LAB, 'teen', raw), { gate: 'not_applicable', canAsk: false, acknowledge: false });
    }
  });

  it('an adult: not applicable; Apple’s acknowledgement only when Apple lists the adult notice', () => {
    assert.deepEqual(decideSignificantChange(LAB, 'adult', ios({ adultNotice: true })), { gate: 'not_applicable', canAsk: false, acknowledge: true });
    assert.deepEqual(decideSignificantChange(LAB, 'adult', ios({ adultNotice: false })), { gate: 'not_applicable', canAsk: false, acknowledge: false });
    assert.deepEqual(decideSignificantChange(LAB, 'unknown', ios({ adultNotice: true })), { gate: 'not_applicable', canAsk: false, acknowledge: false });
    assert.equal(decideSignificantChange(LAB, 'unknown', ios({})).gate, 'not_applicable');
  });
});

describe('no answer at all', () => {
  it('an old binary, web, anything odd: not applicable', () => {
    for (const raw of [null, undefined, 0, '', {}, { platform: 'web', kind: 'state', consentRequired: true }]) {
      assert.equal(decideSignificantChange(LAB, 'teen', raw).gate, 'not_applicable', JSON.stringify(raw));
    }
    assert.equal(decideSignificantChange(null, 'teen', ios({})).gate, 'not_applicable');
  });
  it('only pending and declined keep a feature closed', () => {
    assert.equal(isChangeClosed('pending'), true);
    assert.equal(isChangeClosed('declined'), true);
    assert.equal(isChangeClosed('open'), false);
    assert.equal(isChangeClosed('not_applicable'), false);
  });
});

/* ── 3. The gate ──────────────────────────────────────────────────────── */

type Fake = {
  state: unknown | Error | 'hang';
  ask?: unknown;
  calls: { state: number; ask: string[]; ack: string[] };
};
function gateWith(band: StoreAgeBand, fake: Fake, opts: { list?: SignificantChange[]; load?: boolean; stateTimeoutMs?: number } = {}) {
  return createSignificantChangeGate({
    list: () => opts.list ?? [LAB],
    band: async () => band,
    load: () =>
      opts.load === false
        ? null
        : {
            significantChangeState: () => {
              fake.calls.state++;
              if (fake.state === 'hang') return new Promise(() => {});
              if (fake.state instanceof Error) return Promise.reject(fake.state);
              return Promise.resolve(fake.state);
            },
            askSignificantChange: async (d: string) => {
              fake.calls.ask.push(d);
              return fake.ask ?? { platform: 'ios', kind: 'sent' };
            },
            acknowledgeSignificantChange: async (d: string) => {
              fake.calls.ack.push(d);
              return { platform: 'ios', kind: 'acknowledged' };
            },
          },
    stateTimeoutMs: opts.stateTimeoutMs ?? 50,
    sheetTimeoutMs: 50,
  });
}
const fake = (state: Fake['state'], ask?: unknown): Fake => ({ state, ask, calls: { state: 0, ask: [], ack: [] } });

describe('the gate: a listed feature', () => {
  it('a minor waiting or turned down: closed; approved: open', async () => {
    for (const band of MINORS) {
      assert.equal(await gateWith(band, fake(droid({ changeStatus: S.PENDING }))).gate(LAB.key), 'pending');
      assert.equal(await gateWith(band, fake(droid({ changeStatus: S.DECLINED }))).gate(LAB.key), 'declined');
      assert.equal(await gateWith(band, fake(droid({ changeStatus: S.APPROVED }))).gate(LAB.key), 'open');
      assert.equal(await gateWith(band, fake(ios({}))).gate(LAB.key), 'pending');
    }
  });

  it('adult and unknown: open (not_applicable); unknown asks nothing native', async () => {
    const f = fake(droid({ changeStatus: S.PENDING }));
    assert.equal(await gateWith('adult', f).gate(LAB.key), 'not_applicable');
    const u = fake(ios({}));
    assert.equal(await gateWith('unknown', u).gate(LAB.key), 'not_applicable');
    assert.equal(u.calls.state, 0);
  });

  it('an old binary, a failing or stuck read: open (not_applicable)', async () => {
    assert.equal(await gateWith('teen', fake(ios({})), { load: false }).gate(LAB.key), 'not_applicable');
    assert.equal(await gateWith('teen', fake(new Error('boom'))).gate(LAB.key), 'not_applicable');
    assert.equal(await gateWith('teen', fake('hang'), { stateTimeoutMs: 10 }).gate(LAB.key), 'not_applicable');
    const g = createSignificantChangeGate({
      list: () => [LAB],
      band: async () => 'teen',
      load: () => {
        throw new Error('Cannot find native module');
      },
    });
    assert.equal(await g.gate(LAB.key), 'not_applicable');
  });

  it('read again on every ask: a parent’s yes opens it the next tap', async () => {
    const f = fake(ios({}));
    const g = gateWith('teen', f);
    assert.equal(await g.gate(LAB.key), 'pending');
    f.state = ios({ responses: [{ description: LAB.description, answer: 'approval' }] });
    assert.equal(await g.gate(LAB.key), 'open');
    assert.equal(f.calls.state, 2);
  });

  it('iOS: the request carries this change’s description; true only when Apple says sent', async () => {
    const f = fake(ios({}));
    assert.equal(await gateWith('teen', f).ask(LAB.key), true);
    assert.deepEqual(f.calls.ask, [LAB.description]);
    assert.equal(await gateWith('teen', fake(ios({}), { platform: 'ios', kind: 'error', error: 'other' })).ask(LAB.key), false);
    assert.equal(await gateWith('teen', fake(ios({}), { platform: 'android', kind: 'unsupported' })).ask(LAB.key), false);
    assert.equal(await gateWith('teen', fake(ios({})), { load: false }).ask(LAB.key), false);
  });

  it('iOS adult notice: Apple’s acknowledgement once per feature per session, then open', async () => {
    const f = fake(ios({ adultNotice: true }));
    const g = gateWith('adult', f);
    assert.equal(await g.gate(LAB.key), 'not_applicable');
    assert.equal(await g.gate(LAB.key), 'not_applicable');
    assert.deepEqual(f.calls.ack, [LAB.description]);
    g.reset();
    await g.gate(LAB.key);
    assert.equal(f.calls.ack.length, 2, 'the account wipe forgets it');
  });
});

/* ── The words (draft for the owner) ──────────────────────────────────── */

describe('the words: short, plain, kind; no legal terms', () => {
  it('pending and declined, per platform; open and not applicable show nothing', () => {
    const w = (gate: 'pending' | 'declined' | 'open' | 'not_applicable', canAsk: boolean) => significantChangeWords({ gate, canAsk, acknowledge: false });
    assert.deepEqual(w('pending', true), { title: CHANGE_PENDING_TITLE, text: CHANGE_PENDING_IOS, button: CHANGE_ASK });
    assert.deepEqual(w('pending', false), { title: CHANGE_PENDING_TITLE, text: CHANGE_PENDING_ANDROID, button: null });
    assert.deepEqual(w('declined', true), { title: CHANGE_DECLINED_TITLE, text: CHANGE_DECLINED_IOS, button: CHANGE_ASK_AGAIN });
    assert.deepEqual(w('declined', false), { title: CHANGE_DECLINED_TITLE, text: CHANGE_DECLINED_ANDROID, button: null });
    assert.equal(w('open', true), null);
    assert.equal(w('not_applicable', true), null);
  });
  it('every line is short, kind, and says what still works', () => {
    for (const t of [CHANGE_PENDING_IOS, CHANGE_PENDING_ANDROID, CHANGE_DECLINED_IOS, CHANGE_DECLINED_ANDROID]) {
      assert.ok(t.length < 260, t);
      assert.match(t, /Everything else in the app works as before\.$/);
      assert.doesNotMatch(t, /law|legal|Texas|SB 2420|statute|comply|compliance|consent|minor|significant/i);
    }
    for (const t of [CHANGE_SENT, CHANGE_NOT_SENT]) assert.doesNotMatch(t, /law|legal|consent|minor/i);
    assert.equal(CHANGE_ASK, CHANGE_ASK.toUpperCase());
  });
});

/* ── 4. GUARD: nothing leaves the phone ───────────────────────────────── */

describe('GUARD: age and consent are never sent, stored or logged', () => {
  const files = ['src/features/age/significantChangeMap.ts', 'src/features/age/significantChange.ts', 'src/features/age/significantChangeDialog.ts', 'modules/ape-age-signal/index.ts'];

  it('no network, no storage, no telemetry in the significant-change files', () => {
    const banned =
      /supabase|fetch\(|XMLHttpRequest|trackEvent|telemetry|aptabase|Sentry|captureException|addBreadcrumb|console\.|AsyncStorage|createLocalStore|SecureStore|SQLite|expo-file-system|localStorage/i;
    for (const f of files) assert.doesNotMatch(code(f), banned, f);
  });

  it('the native significant-change code stores, sends and logs nothing, and never reads the install id', () => {
    const banned = /URLSession|UserDefaults|Keychain|NSLog|print\(|os_log|Logger|HttpURLConnection|OkHttp|SharedPreferences|Log\.[dievw]\(|installId|FileOutputStream/;
    assert.doesNotMatch(code('modules/ape-age-signal/ios/ApeAgeSignalModule.swift'), banned);
    assert.doesNotMatch(code('modules/ape-age-signal/android/src/main/java/expo/modules/apeagesignal/ApeAgeSignalModule.kt'), banned);
  });

  it('outside src/features/age nothing reaches the gate’s internals or the native module', () => {
    for (const f of walk(join(ROOT, 'src'), /\.(tsx?)$/)) {
      if (f.startsWith('src/features/age/')) continue;
      const s = code(f);
      assert.doesNotMatch(s, /createSignificantChangeGate|decideSignificantChange|significantChangeState|askSignificantChange|acknowledgeSignificantChange/, f);
      assert.doesNotMatch(s, /ape-age-signal/, f);
    }
  });

  it('a gate read calls no network at all (fetch spied)', async () => {
    const real = globalThis.fetch;
    let fetched = 0;
    globalThis.fetch = (async () => {
      fetched++;
      throw new Error('no network');
    }) as typeof fetch;
    try {
      const f = fake(ios({}));
      const g = gateWith('teen', f);
      assert.equal(await g.gate(LAB.key), 'pending');
      assert.equal(await g.ask(LAB.key), true);
    } finally {
      globalThis.fetch = real;
    }
    assert.equal(fetched, 0);
  });

  it('the native module is required lazily; the wipe resets the session', () => {
    const s = code('src/features/age/significantChange.ts');
    assert.doesNotMatch(s, /^import[^;]*ape-age-signal/m);
    assert.match(s, /require\('\.\.\/\.\.\/\.\.\/modules\/ape-age-signal'\)/);
    assert.match(s, /^registerLocalStoreReset\(resetSignificantChangeSession\);/m);
    // nothing imports the gate at app start (no screen uses it in 1.0.1)
    for (const f of walk(join(ROOT, 'src'), /\.(tsx?)$/)) {
      if (f.startsWith('src/features/age/')) continue;
      assert.doesNotMatch(code(f), /^import[^;]*age\/significantChange/m, f);
    }
  });

  it('the dialog uses the house helpers: confirmDialog / notify, a latch, and the modal hand-off for Apple’s sheet', () => {
    const s = code('src/features/age/significantChangeDialog.ts');
    assert.match(s, /from '\.\.\/\.\.\/lib\/confirm'/);
    assert.match(s, /createInFlightLatch\(\)/);
    assert.match(s, /opensModalScreen: true/);
    assert.doesNotMatch(s, /Alert\.alert/);
  });
});

/* ── 5. Native pins ───────────────────────────────────────────────────── */

describe('native: the significant-change halves', () => {
  const MOD = 'modules/ape-age-signal';

  it('iOS: RegulatoryFeature (26.4), PermissionKit ask + responses (26.2), the acknowledgement (26.4), weak linked', () => {
    const swift = code(`${MOD}/ios/ApeAgeSignalModule.swift`);
    assert.match(swift, /#if canImport\(PermissionKit\)\s*import PermissionKit/);
    assert.match(swift, /AsyncFunction\("significantChangeState"\)/);
    assert.match(swift, /AsyncFunction\("askSignificantChange"\) \{ \(description: String, promise: Promise\) in/);
    assert.match(swift, /AsyncFunction\("acknowledgeSignificantChange"\) \{ \(description: String, promise: Promise\) in/);
    assert.match(swift, /if #available\(iOS 26\.4, \*\) \{\s*let features: Set<AgeRangeService\.RegulatoryFeature>/);
    assert.match(swift, /try await AgeRangeService\.shared\.requiredRegulatoryFeatures/);
    assert.match(swift, /features\.contains\(\.significantAppChangeRequiresParentalConsent\)/);
    assert.match(swift, /features\.contains\(\.significantAppChangeRequiresAdultNotification\)/);
    assert.match(swift, /AskCenter\.shared\.responses\(for: SignificantAppUpdateTopic\.self\)/);
    assert.match(swift, /PermissionQuestion<SignificantAppUpdateTopic>\(\s*significantAppUpdateTopic: SignificantAppUpdateTopic\(description: description\)\s*\)/);
    assert.match(swift, /try await AskCenter\.shared\.ask\(question, in: vc\)/);
    assert.match(swift, /try await AgeRangeService\.shared\.showSignificantUpdateAcknowledgment\(in: scene, updateDescription: description\)/);
    assert.match(swift, /case \.approval:[^\n]*"approval"/);
    assert.match(swift, /case \.denial:[^\n]*"denial"/);
    assert.doesNotMatch(swift, /askSignificantChangePermission|PermissionFlow|PermissionResult/, 'no iOS 27-only API in a 26.x SDK build');
    assert.match(read(`${MOD}/ios/ApeAgeSignal.podspec`), /s\.weak_frameworks = \['DeclaredAgeRange', 'PermissionKit'\]/);
  });

  it('Android: the change fields only for significantChangeState; no in-app request', () => {
    const kt = code(`${MOD}/android/src/main/java/expo/modules/apeagesignal/ApeAgeSignalModule.kt`);
    assert.match(kt, /AsyncFunction\("significantChangeState"\) \{ promise: Promise ->\s*start\(promise, true\)/);
    assert.match(kt, /r\.significantChangeStatus\(\)\?\.let \{ extra\["changeStatus"\] = it \}/);
    assert.match(kt, /r\.significantChangeApprovalDate\(\)\?\.let \{ extra\["changeApprovedAt"\] = it\.time\.toDouble\(\) \}/);
    assert.match(kt, /AsyncFunction\("askSignificantChange"\) \{ _: String, promise: Promise ->\s*promise\.resolve\(answer\("unsupported"\)\)/);
    assert.match(kt, /AsyncFunction\("acknowledgeSignificantChange"\) \{ _: String, promise: Promise ->\s*promise\.resolve\(answer\("unsupported"\)\)/);
  });

  it('both halves are moduleVersion 2; JS treats a missing function as an old binary', () => {
    assert.match(read(`${MOD}/ios/ApeAgeSignalModule.swift`), /Function\("moduleVersion"\) \{ \(\) -> Int in 2 \}/);
    assert.match(read(`${MOD}/android/src/main/java/expo/modules/apeagesignal/ApeAgeSignalModule.kt`), /Function\("moduleVersion"\) \{ 2 \}/);
    const idx = code(`${MOD}/index.ts`);
    for (const fn of ['significantChangeState', 'askSignificantChange', 'acknowledgeSignificantChange']) {
      assert.match(idx, new RegExp(`if \\(!native \\|\\| typeof native\\.${fn} !== 'function'\\) return null;`), fn);
    }
  });
});
