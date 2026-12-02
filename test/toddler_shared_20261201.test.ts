/**
 * Toddler pass 1, area #12 "shared" (2026-12-01 night): the house helpers
 * every screen leans on, tested the way screens use them (double calls,
 * throws on the safety path, failed reads, re-entrancy). One describe per
 * fixed bug; log: side-session notes TODDLER_P1_shared.md.
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join, relative, sep } from 'node:path';
import ts from 'typescript';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

// audioReplacement.ts's server client, navigation and dialog are stubbed (the
// same stubs as test/audioReplacementNotice_20261028), only for that module.
const g = globalThis as Record<string, unknown>;
g.__TS_ROUTE__ = null;
g.__TS_DIALOGS__ = [];
const AR_STUBS: Record<string, string> = {
  'lib/supabase': `export const supabase = { rpc: async () => ({ data: null, error: { message: 'missing' } }) };`,
  'navigation/navigationRef': `export const navigationRef = { isReady: () => true, getCurrentRoute: () => globalThis.__TS_ROUTE__ };`,
  'components/AppDialog': `export function showAppDialog(r) { globalThis.__TS_DIALOGS__.push(r); }`,
};
// createLocalStore on a fake AsyncStorage whose reads can THROW, and a fake
// React whose useSyncExternalStore hands the test its (subscribe, snapshot)
// pair — so "would React re-render?" is asked exactly as React asks it.
g.__TS_AS__ = new Map<string, string>();
g.__TS_FAIL_READS__ = false;
g.__TS_USES__ = [];
const LS_STUBS: Record<string, string> = {
  '@react-native-async-storage/async-storage': `const s = globalThis.__TS_AS__; export default {
    async getItem(k) { if (globalThis.__TS_FAIL_READS__) throw new Error('read failed'); return s.has(k) ? s.get(k) : null; },
    async setItem(k, v) { s.set(k, v); }, async removeItem(k) { s.delete(k); } };`,
  react: `export function useSyncExternalStore(sub, get) { globalThis.__TS_USES__.push({ sub, get }); return get(); }`,
};
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (context.parentURL?.endsWith('/features/storage/localStore.ts') && specifier in LS_STUBS) {
      return { url: 'data:text/javascript,' + encodeURIComponent(LS_STUBS[specifier]), shortCircuit: true };
    }
    if (context.parentURL?.endsWith('/features/audio/audioReplacement.ts')) {
      for (const [k, src] of Object.entries(AR_STUBS)) {
        if (specifier.endsWith(k)) return { url: 'data:text/javascript,' + encodeURIComponent(src), shortCircuit: true };
      }
    }
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier)) {
      for (const ext of ['.ts', '.tsx', '/index.ts', '/index.tsx']) {
        const candidate = new URL(specifier + ext, context.parentURL);
        if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
      }
    }
    return nextResolve(specifier, context);
  },
});

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (rel: string) => readFileSync(ROOT + rel, 'utf8').replace(/\r\n/g, '\n');

const store = await import('../src/features/audio/audioOutputStore.ts');

describe('audioOutputStore: one listener that throws cannot deafen the others (shake-to-mute path)', () => {
  it('a throwing stop() in one screen still lets every other listener hear the mute, and the mute itself does not throw', () => {
    store.enableAudioOutput();
    const heard: string[] = [];
    const offA = store.subscribeAudioOutput(() => {
      heard.push('a');
      throw new Error('sync native throw in a screen stop()');
    });
    const offB = store.subscribeAudioOutput(() => heard.push('b'));
    try {
      assert.doesNotThrow(() => store.disableAudioOutput());
      assert.deepEqual(heard, ['a', 'b'], 'the second transport unwound too');
      assert.equal(store.isAudioOutputEnabled(), false);
      heard.length = 0;
      assert.doesNotThrow(() => store.signalSoundStopped(), 'stopAllSound (leave-app, mute OFF) path');
      assert.deepEqual(heard, ['a', 'b']);
    } finally {
      offA();
      offB();
    }
  });

  it('a listener that unsubscribes its neighbour mid-emit does not make it miss this mute', () => {
    const heard: string[] = [];
    let offB: () => void = () => {};
    const offA = store.subscribeAudioOutput(() => {
      heard.push('a');
      offB();
    });
    offB = store.subscribeAudioOutput(() => heard.push('b'));
    try {
      store.signalSoundStopped();
      assert.deepEqual(heard, ['a', 'b']);
    } finally {
      offA();
    }
  });
});

// panicMute imports the native module, so its half is pinned by source: the
// gate locks in a `finally`, and the emit above no longer throws out of it.
it('panicMuteAudio still locks the gate in a finally (the emit above runs inside it)', () => {
  assert.match(read('src/features/audio/panicMute.ts'), /finally \{\n\s*disableAudioOutput\(\);/);
});

// ── Ratchets that missed a new idiom (toddler P1 2026-12-01) ─────────────────
// Three house-helper guards matched one spelling only:
//   • rnResearch A3 (SQLite open on first use) checks a FIXED list of four
//     files — a fifth store opening at import passed;
//   • noRawAlert matches the text `Alert.alert(` — `Alert.prompt(`, an
//     aliased import (`Alert as A` → `A.alert(`) or `const { alert } = Alert`
//     passed;
//   • supabaseFetchBounded's one-client rule matches `createClient(` — an
//     aliased import or `new SupabaseClient(` passed.
// These read the syntax tree, so comments never count and spellings do not
// matter. They hold the WHOLE of src/ (no allowlist beyond the helper itself).

const SRC_DIR = join(ROOT, 'src');
function srcFiles(dir = SRC_DIR, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) srcFiles(p, out);
    else if (/\.(ts|tsx)$/.test(name) && !name.endsWith('.d.ts')) out.push(p);
  }
  return out;
}
const relSrc = (p: string) => relative(SRC_DIR, p).split(sep).join('/');
function parse(p: string): ts.SourceFile {
  return ts.createSourceFile(p, readFileSync(p, 'utf8'), ts.ScriptTarget.Latest, true, p.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
}
function walkNodes(n: ts.Node, fn: (n: ts.Node) => void): void {
  fn(n);
  n.forEachChild((c) => walkNodes(c, fn));
}
const FILES = srcFiles();

/** True when `n` runs at import: no function, method, accessor or class
 *  member body between it and the file. */
function atModuleScope(n: ts.Node): boolean {
  for (let p = n.parent; p; p = p.parent) {
    if (ts.isFunctionLike(p) || ts.isClassStaticBlockDeclaration(p) || ts.isPropertyDeclaration(p)) return false;
  }
  return true;
}

describe('ratchet: no SQLite database opened at module scope, in ANY file', () => {
  it('finds the known lazy openers (guards against a broken scan)', () => {
    const openers = FILES.filter((p) => /openDatabase(Sync|Async)?\s*\(/.test(readFileSync(p, 'utf8'))).map(relSrc);
    assert.ok(openers.length >= 4, `expected the known SQLite stores, saw ${openers.join(', ')}`);
  });
  it('every openDatabase / openDatabaseSync / openDatabaseAsync call sits inside a function', () => {
    const bad: string[] = [];
    for (const p of FILES) {
      if (!/openDatabase/.test(readFileSync(p, 'utf8'))) continue;
      const sf = parse(p);
      walkNodes(sf, (n) => {
        if (!ts.isCallExpression(n)) return;
        const callee = n.expression;
        const name = ts.isPropertyAccessExpression(callee) ? callee.name.text : ts.isIdentifier(callee) ? callee.text : '';
        if (/^openDatabase(Sync|Async)?$/.test(name) && atModuleScope(n)) {
          bad.push(`${relSrc(p)}:${sf.getLineAndCharacterOfPosition(n.getStart()).line + 1}`);
        }
      });
    }
    assert.deepEqual(bad, [], 'open on first use (AGENTS.md: never open a SQLite database at module scope)');
  });
  it('the scope test itself: a top-level open is caught, one inside a function is not', () => {
    const sf = ts.createSourceFile(
      'x.ts',
      'const a = SQLite.openDatabaseSync("x");\nfunction f() { return SQLite.openDatabaseSync("y"); }\nconst g = () => SQLite.openDatabaseAsync("z");',
      ts.ScriptTarget.Latest,
      true,
    );
    const seen: boolean[] = [];
    walkNodes(sf, (n) => {
      if (ts.isCallExpression(n)) seen.push(atModuleScope(n));
    });
    assert.deepEqual(seen, [true, false, false]);
  });
});

/** Local names bound to `Alert` from react-native in this file. */
function alertNames(sf: ts.SourceFile): Set<string> {
  const names = new Set<string>();
  for (const st of sf.statements) {
    if (!ts.isImportDeclaration(st) || !ts.isStringLiteral(st.moduleSpecifier) || st.moduleSpecifier.text !== 'react-native') continue;
    const b = st.importClause?.namedBindings;
    if (b && ts.isNamedImports(b)) {
      for (const el of b.elements) if ((el.propertyName ?? el.name).text === 'Alert') names.add(el.name.text);
    }
  }
  return names;
}
function rawAlertUses(sf: ts.SourceFile): number[] {
  const names = alertNames(sf);
  const lines: number[] = [];
  const at = (n: ts.Node) => lines.push(sf.getLineAndCharacterOfPosition(n.getStart()).line + 1);
  walkNodes(sf, (n) => {
    // RNAlert.alert / Alert.prompt / ReactNative.Alert.alert
    if (ts.isPropertyAccessExpression(n) && /^(alert|prompt)$/.test(n.name.text)) {
      const o = n.expression;
      if ((ts.isIdentifier(o) && names.has(o.text)) || (ts.isPropertyAccessExpression(o) && o.name.text === 'Alert')) at(n);
    }
    // Alert['alert']
    if (ts.isElementAccessExpression(n) && ts.isIdentifier(n.expression) && names.has(n.expression.text)) at(n);
    // const { alert } = Alert
    if (ts.isVariableDeclaration(n) && n.initializer && ts.isIdentifier(n.initializer) && names.has(n.initializer.text) && ts.isObjectBindingPattern(n.name)) at(n);
  });
  return lines;
}

describe('ratchet: no platform Alert outside lib/confirm.ts, however it is spelled', () => {
  it('no Alert.alert / Alert.prompt / aliased or destructured Alert anywhere else in src/', () => {
    const bad: string[] = [];
    for (const p of FILES) {
      const rel = relSrc(p);
      if (rel === 'lib/confirm.ts') continue;
      if (!/\bAlert\b/.test(readFileSync(p, 'utf8'))) continue;
      for (const line of rawAlertUses(parse(p))) bad.push(`${rel}:${line}`);
    }
    assert.deepEqual(bad, [], 'use confirmDialog / notify (src/lib/confirm.ts): the platform Alert is a no-op on web and off-style on device');
  });
  it('the scan itself catches every spelling and ignores comments', () => {
    const src = [
      "import { Alert as RNAlert, Text } from 'react-native';",
      "// Alert.alert('in a comment') is not code",
      "RNAlert.alert('a');",
      "RNAlert.prompt('b');",
      "RNAlert['alert']('c');",
      'const { alert } = RNAlert;',
    ].join('\n');
    const sf = ts.createSourceFile('x.tsx', src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    assert.deepEqual(rawAlertUses(sf), [3, 4, 5, 6]);
  });
  it('confirm.ts still holds its load-bearing fallback (the one allowed use)', () => {
    assert.ok(rawAlertUses(parse(join(SRC_DIR, 'lib', 'confirm.ts'))).length > 0);
  });
});

describe('ratchet: one Supabase client — no other file takes a VALUE from @supabase/*', () => {
  it('only lib/supabase.ts imports a value from @supabase/* (type-only imports are fine)', () => {
    const bad: string[] = [];
    for (const p of FILES) {
      const rel = relSrc(p);
      if (rel === 'lib/supabase.ts') continue;
      if (!/@supabase\//.test(readFileSync(p, 'utf8'))) continue;
      if (supabaseValueImports(parse(p)) > 0) bad.push(rel);
    }
    assert.deepEqual(bad, [], 'a second client would bypass the bounded fetch (src/lib/supabase.ts)');
  });
  it('the scan itself catches planted value imports and lets type-only ones through', () => {
    const mk = (src: string) => supabaseValueImports(ts.createSourceFile('x.ts', src, ts.ScriptTarget.Latest, true));
    assert.equal(
      mk(
        [
          "import type { SupabaseClient } from '@supabase/supabase-js';",
          "import { type Session } from '@supabase/supabase-js';",
          "// import { createClient } from '@supabase/supabase-js'",
        ].join('\n'),
      ),
      0,
    );
    assert.equal(mk("import { createClient as mk } from '@supabase/supabase-js';"), 1);
    assert.equal(mk("import * as S from '@supabase/supabase-js';"), 1);
    assert.equal(mk("const m = require('@supabase/supabase-js');"), 1);
    assert.equal(mk("const m = await import('@supabase/supabase-js');"), 1);
  });
});
function supabaseValueImports(sf: ts.SourceFile): number {
  let n = 0;
  for (const st of sf.statements) {
    if (!ts.isImportDeclaration(st) || !ts.isStringLiteral(st.moduleSpecifier) || !st.moduleSpecifier.text.startsWith('@supabase/')) continue;
    const clause = st.importClause;
    if (!clause || clause.isTypeOnly) continue;
    const b = clause.namedBindings;
    const values = b && ts.isNamedImports(b) ? b.elements.filter((el) => !el.isTypeOnly) : [];
    if (clause.name || (b && ts.isNamespaceImport(b)) || values.length > 0) n++;
  }
  walkNodes(sf, (node) => {
    if (!ts.isCallExpression(node)) return;
    const isDynImport = node.expression.kind === ts.SyntaxKind.ImportKeyword;
    const isRequire = ts.isIdentifier(node.expression) && node.expression.text === 'require';
    const a = node.arguments[0];
    if ((isDynImport || isRequire) && a && ts.isStringLiteral(a) && a.text.startsWith('@supabase/')) n++;
  });
  return n;
}

// ── A dialog dropped unanswered tells its owner (toddler P1 2026-12-01) ──────
// clearAppDialogs (session expired / forced sign-out) drops the open dialog and
// the queue WITHOUT running their handlers — on purpose. The audio-update
// notice (audioReplacement.ts) kept a module `showing` flag and an awaiting
// start until its answer: dropped, the flag stayed true, so every later ▶ in a
// listed lab was refused for the rest of the session and the start that asked
// never settled. Requests now carry `onDropped` (bookkeeping only).

/** AppDialog.tsx, transpiled, with its React / RN / DimModal imports stubbed. */
async function loadAppDialog() {
  const src = readFileSync(join(ROOT, 'src/components/AppDialog.tsx'), 'utf8');
  const js = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const stubs: Record<string, string> = {
    react: 'export const useEffect=()=>{}, useRef=(v)=>({current:v}), useState=(v)=>[v,()=>{}], useSyncExternalStore=()=>null;',
    'react/jsx-runtime': 'export const jsx=()=>null, jsxs=()=>null, Fragment=null;',
    '@react-navigation/native': 'export const useIsFocused=()=>true;',
    'react-native': 'export const Pressable=null, Text=null, View=null, StyleSheet={create:(s)=>s};',
    './DimModal': 'export const Modal=null, rootModalHoldMs=()=>0, setHostedOverlay=()=>{}, useModalHostOpen=()=>false, usePublisherModalOpen=()=>false;',
    '../theme/tokens': 'export const colors={}, fonts={};',
  };
  const wired = js.replace(/from\s+['"]([^'"]+)['"]/g, (m, spec: string) => {
    assert.ok(spec in stubs, `AppDialog.tsx imports ${spec}: add a stub`);
    return `from ${JSON.stringify('data:text/javascript,' + encodeURIComponent(stubs[spec]))}`;
  });
  return (await import('data:text/javascript,' + encodeURIComponent(wired))) as {
    showAppDialog: (r: Record<string, unknown>) => void;
    clearAppDialogs: () => void;
  };
}

describe('AppDialog.clearAppDialogs: dropped requests hear onDropped, never an answer', () => {
  it('the open dialog and every queued one get onDropped; none gets onConfirm / onCancel', async () => {
    const d = await loadAppDialog();
    const heard: string[] = [];
    const req = (id: string) => ({
      title: id,
      body: id,
      confirmText: 'OK',
      onConfirm: () => heard.push(`${id}:confirm`),
      onCancel: () => heard.push(`${id}:cancel`),
      onDropped: () => heard.push(`${id}:dropped`),
    });
    d.showAppDialog(req('A'));
    d.showAppDialog(req('B')); // queued behind A
    d.showAppDialog({ title: 'C', body: 'C' }); // no onDropped: fine
    d.clearAppDialogs();
    assert.deepEqual(heard, ['A:dropped', 'B:dropped']);
    heard.length = 0;
    d.clearAppDialogs();
    assert.deepEqual(heard, [], 'a second clear finds nothing to drop');
  });
});

describe('audioReplacement: a notice dropped by clearAppDialogs does not strand every later ▶', () => {
  it('the waiting start settles "no sound", and the next press asks again', async () => {
    const ar = await import('../src/features/audio/audioReplacement.ts');
    const dialogs = g.__TS_DIALOGS__ as { onDropped?: () => void; onConfirm?: () => void }[];
    ar.resetAudioReplacementNotice();
    dialogs.length = 0;
    g.__TS_ROUTE__ = { name: 'MasteringLab' }; // a listed lab that still owes recordings
    const first = ar.noticeGate();
    assert.equal(dialogs.length, 1, 'the notice is up');
    // The session expires while it is up: the dialog layer drops it unanswered.
    dialogs[0].onDropped?.();
    assert.equal(await first, false, 'the start that asked settles: nothing sounds');
    // The next press asks again (it used to be refused silently: `showing` stuck).
    const second = ar.noticeGate();
    assert.equal(dialogs.length, 2, 'a fresh notice, not a silent refusal');
    dialogs[1].onConfirm?.();
    assert.equal(await second, true);
    ar.resetAudioReplacementNotice();
  });
});

// ── localStore.useReadState: a FAILED read re-renders (toddler P1 2026-12-01) ─
// A failed read changes neither `use()`'s snapshot nor `useHydrated()`, so a
// screen that read `isUnreadable()` beside them never re-rendered and sat on
// "loading" (Stage Plot's library face, Cymatics ticks). useReadState is the
// three faces as one subscribed value.
describe('createLocalStore.useReadState: loading → unreadable → read, each one a new snapshot', () => {
  it('a failed read moves the snapshot to "unreadable" (React re-renders); a later good read to "read"', async () => {
    const { createLocalStore } = await import('../src/features/storage/localStore.ts');
    const AS = g.__TS_AS__ as Map<string, string>;
    AS.set('ape:test:toddler', JSON.stringify(['kept']));
    g.__TS_FAIL_READS__ = true;
    const s = createLocalStore<string[]>({ key: 'ape:test:toddler', empty: () => [], parse: (p) => (Array.isArray(p) ? p : []) });
    const uses = g.__TS_USES__ as { sub: (l: () => void) => () => void; get: () => unknown }[];
    uses.length = 0;
    assert.equal(s.useReadState(), 'loading');
    const { sub, get } = uses[0];
    let renders = 0;
    let last = get();
    const off = sub(() => {
      const now = get();
      if (!Object.is(now, last)) renders++;
      last = now;
    });
    const settle = async () => {
      for (let i = 0; i < 20; i++) await Promise.resolve();
      await new Promise((r) => setTimeout(r, 0));
    };
    await settle();
    assert.equal(get(), 'unreadable');
    assert.equal(renders, 1, 'React sees the failed read');
    // `useHydrated()` alone would not have: its snapshot is still false.
    assert.equal(s.isHydrated(), false);
    g.__TS_FAIL_READS__ = false;
    await s.hydrate();
    assert.equal(get(), 'read');
    assert.equal(renders, 2);
    assert.deepEqual(s.get(), ['kept'], 'the stored copy was never written over');
    off();
  });
});

// ── Share / save sheets never trip the leave-the-app mute (lead, 2026-12-01) ─
// Owner 2026-10-09: a sheet the app opened is not leaving the app. Only the
// calculator's image share marked it (expectSystemSheet); ~14 plain-text
// Share.share sites did not, so on Android sharing panic-muted audio. And the
// calc idiom (end the mark in `finally`) cannot serve Share.share: Android's
// resolves as soon as the chooser is LAUNCHED, before the background.
describe('lib/systemSheet.holdThroughSystemSheet: the mark lasts until the app is back', () => {
  async function harness(isAndroid: boolean) {
    const { holdThroughSystemSheet } = await import('../src/lib/systemSheet.ts');
    const lm = await import('../src/features/audio/leaveAppMute.ts');
    let appCb: ((s: string) => void) | null = null;
    let removed = 0;
    const timers: (() => void)[] = [];
    const deps = {
      expect: lm.expectSystemSheet,
      onAppState: (cb: (s: string) => void) => {
        appCb = cb;
        return { remove: () => void removed++ };
      },
      isAndroid,
      setTimer: (fn: () => void) => timers.push(fn),
      clearTimer: () => {},
    };
    return { holdThroughSystemSheet, lm, deps, app: (s: string) => appCb?.(s), removed: () => removed, fireCap: () => timers.forEach((t) => t()) };
  }

  it('Android Share.share (resolves at launch): marked through the background, cleared on return', async () => {
    const h = await harness(true);
    await h.holdThroughSystemSheet(() => Promise.resolve({ action: 'sharedAction' }), h.deps);
    assert.ok(h.lm.systemSheetMsLeft() > 0, 'still marked after resolve: the chooser has not backgrounded us yet');
    h.app('background');
    assert.ok(h.lm.systemSheetMsLeft() > 0, 'the background the gate sees is ours');
    h.app('active');
    assert.equal(h.lm.systemSheetMsLeft(), 0, 'back in the app: the normal leave rule applies again');
    assert.equal(h.removed(), 1, 'the AppState listener is removed');
  });

  it('a sheet that never backgrounds the app is unmarked by the cap', async () => {
    const h = await harness(true);
    await h.holdThroughSystemSheet(() => Promise.resolve(1), h.deps);
    assert.ok(h.lm.systemSheetMsLeft() > 0);
    h.fireCap();
    assert.equal(h.lm.systemSheetMsLeft(), 0);
  });

  it('iOS (in-process sheet, resolves on dismiss): unmarked on resolve', async () => {
    const h = await harness(false);
    await h.holdThroughSystemSheet(() => Promise.resolve(1), h.deps);
    assert.equal(h.lm.systemSheetMsLeft(), 0);
  });

  it('a rejected or throwing open (no sheet) unmarks at once and passes the error on', async () => {
    const h = await harness(true);
    await assert.rejects(h.holdThroughSystemSheet(() => Promise.reject(new Error('no sheet')), h.deps), /no sheet/);
    assert.equal(h.lm.systemSheetMsLeft(), 0);
    await assert.rejects(
      h.holdThroughSystemSheet(() => {
        throw new Error('sync');
      }, h.deps),
      /sync/,
    );
    assert.equal(h.lm.systemSheetMsLeft(), 0);
  });

  it('shareSheet.ts wires it to AppState + expectSystemSheet, and shareText is Share.share through it', () => {
    const s = read('src/lib/shareSheet.ts');
    assert.match(s, /expect: expectSystemSheet/);
    assert.match(s, /AppState\.addEventListener\('change', cb\)/);
    assert.match(s, /isAndroid: Platform\.OS === 'android'/);
    assert.match(s, /openSystemSheet\(\(\) => Share\.share\(content, options\)\)/);
  });
});

/** Raw `Share.share(` / `<x>.shareAsync(` calls per file (syntax tree). */
function rawSheetCalls(): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const p of FILES) {
    const rel = relSrc(p);
    if (rel === 'lib/shareSheet.ts') continue;
    const text = readFileSync(p, 'utf8');
    if (!/Share\.share|shareAsync/.test(text)) continue;
    const calls = sheetCallsIn(parse(p));
    if (calls.length) out[rel] = calls;
  }
  return out;
}
function sheetCallsIn(sf: ts.SourceFile): string[] {
  const out: string[] = [];
  walkNodes(sf, (n) => {
    if (!ts.isCallExpression(n) || !ts.isPropertyAccessExpression(n.expression)) return;
    const name = n.expression.name.text;
    const obj = n.expression.expression;
    const isShare = name === 'share' && ts.isIdentifier(obj) && obj.text === 'Share';
    if (isShare || name === 'shareAsync') out.push(`${name}:${sf.getLineAndCharacterOfPosition(n.getStart()).line + 1}`);
  });
  return out;
}

/** Reviewed 2026-12-01 — raw sheet opens NOT yet through lib/shareSheet
 *  (openSystemSheet / shareText). Count per file. MAY ONLY SHRINK: migrate a
 *  site and lower/remove its entry (pass 2 migrates the other areas). */
const RAW_SHEET_ALLOW: Record<string, number> = {
  'features/credentials/shareCredential.ts': 1,
  'features/credentials/certificatePdf.ts': 1,
  'features/production/packet.ts': 1,
  'features/stageplot/spExport.ts': 1,
  'screens/instructor/InstructorStudentsScreen.tsx': 1,
  'screens/lab/calc/CalcResultsScreen.tsx': 1,
  'screens/lab/calc/CalcWorkflowRunScreen.tsx': 1,
  'screens/lab/calc/CalcWorkspaceScreen.tsx': 1,
  // shareAsync already marked by hand (expectSystemSheet + finally: fine for
  // expo-sharing, which resolves on return); its iOS Share.share is in-process.
  'screens/lab/calc/shareImage.ts': 2,
  'screens/lab/cymatics/galleryExport.ts': 3,
  'screens/lab/gameaudio/pages/p22Capstone.tsx': 1,
  'screens/profile/InstructorCodeRow.tsx': 1,
  'screens/profile/PublicPageRow.tsx': 1,
  'screens/tools/ExposureMonitorScreen.tsx': 1,
  'screens/tools/MeasurementLibraryScreen.tsx': 1,
};

describe('ratchet: share / save sheets open through lib/shareSheet (allowlist only shrinks)', () => {
  const found = rawSheetCalls();
  it('no NEW raw Share.share / shareAsync in src/', () => {
    const fresh = Object.entries(found)
      .filter(([f, calls]) => calls.length > (RAW_SHEET_ALLOW[f] ?? 0))
      .map(([f, calls]) => `${f}: ${calls.join(', ')}`);
    assert.deepEqual(fresh, [], 'use shareText / openSystemSheet (src/lib/shareSheet.ts): a raw sheet trips the leave-the-app mute on Android');
  });
  it('every allowlist entry is still live at its count (migrated → lower it)', () => {
    const stale = Object.entries(RAW_SHEET_ALLOW)
      .filter(([f, n]) => (found[f]?.length ?? 0) !== n)
      .map(([f, n]) => `${f}: listed ${n}, found ${found[f]?.length ?? 0}`);
    assert.deepEqual(stale, []);
  });
  it('the scan itself catches a planted raw sheet and ignores comments', () => {
    const sf = ts.createSourceFile(
      'x.ts',
      ["// Share.share({ message }) in a comment", "Share.share({ message: 'a' });", 'await Sharing.shareAsync(uri);'].join('\n'),
      ts.ScriptTarget.Latest,
      true,
    );
    assert.deepEqual(sheetCallsIn(sf), ['share:2', 'shareAsync:3']);
  });
  it('ShareTermSheet (this area) is migrated', () => {
    assert.equal(found['components/ShareTermSheet.tsx'], undefined);
    assert.match(read('src/components/ShareTermSheet.tsx'), /shareTextSheet\(\{ message \}\)/);
  });
});
