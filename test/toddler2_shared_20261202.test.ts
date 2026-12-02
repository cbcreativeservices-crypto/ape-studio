/**
 * Toddler pass 2, area #12 "shared" (2026-12-02): fixes and tightened
 * ratchets. Log: side-session notes TODDLER_P2_shared.md.
 *
 *  1. authStorage (native): sign-out never leaves a readable token (FO1).
 *  2. useRecordedPlayback: ■ cancels a render even in the ▶ frame (FO4).
 *  3. useShake: never slows the global accelerometer under the shake-mute (FO2).
 *  4. SQLite ratchet v2: an IIFE, a static class member/block, or an aliased
 *     import opening at import time is caught (pass-1 scan missed all three).
 *  5. Sheet ratchet v2: an aliased `Share as S`, `RN.Share.share`, a bare
 *     named `shareAsync` import and a raw print sheet (expo-print printAsync)
 *     are caught; a call inside `openSystemSheet(() => …)` counts as migrated.
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import ts from 'typescript';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (rel: string) => readFileSync(join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n');

// ── 1. authStorage.native ────────────────────────────────────────────────
// Before: removeItem's keychain delete throwing fell back to removing ONLY the
// AsyncStorage copy, so the next launch read the keychain and was signed in
// again; and a plaintext AsyncStorage copy (from a failed keychain write) was
// never removed (the account wipe never sweeps `sb-*` keys).

type Fail = { get?: boolean; del?: boolean; delHeadOnce?: boolean; set?: boolean };
function loadAuthStorage(fail: Fail) {
  const keychain = new Map<string, string>();
  const plain = new Map<string, string>();
  let headDeleteFailedOnce = false;
  const secure = {
    async getItemAsync(k: string) {
      if (fail.get) throw new Error('keychain read');
      return keychain.has(k) ? keychain.get(k)! : null;
    },
    async setItemAsync(k: string, v: string) {
      if (fail.set) throw new Error('keychain write');
      keychain.set(k, v);
    },
    async deleteItemAsync(k: string) {
      if (fail.del) throw new Error('keychain delete');
      if (fail.delHeadOnce && !k.includes('.') && !headDeleteFailedOnce) {
        headDeleteFailedOnce = true;
        throw new Error('keychain delete (once)');
      }
      keychain.delete(k);
    },
  };
  const asyncStorage = {
    async getItem(k: string) {
      return plain.has(k) ? plain.get(k)! : null;
    },
    async setItem(k: string, v: string) {
      plain.set(k, v);
    },
    async removeItem(k: string) {
      plain.delete(k);
    },
  };
  const src = readFileSync(join(ROOT, 'src/lib/authStorage.native.ts'), 'utf8');
  const js = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText;
  const mod = { exports: {} as Record<string, unknown> };
  const req = (spec: string) => {
    if (spec === 'expo-secure-store') return secure;
    if (spec === '@react-native-async-storage/async-storage') return { __esModule: true, default: asyncStorage };
    throw new Error(`authStorage.native imports ${spec}: add a stub`);
  };
  new Function('require', 'module', 'exports', js)(req, mod, mod.exports);
  const authStorage = mod.exports.authStorage as {
    getItem: (k: string) => Promise<string | null>;
    setItem: (k: string, v: string) => Promise<void>;
    removeItem: (k: string) => Promise<void>;
  };
  return { authStorage, keychain, plain, fail, secure };
}
/** What auth-js makes of a stored value (helpers.getItemAsync). */
function sessionOf(v: string | null): unknown {
  if (!v) return null;
  try {
    return JSON.parse(v);
  } catch {
    return null;
  }
}
const KEY = 'sb-x-auth-token';
const TOKEN = JSON.stringify({ access_token: 'a', refresh_token: 'r', pad: 'x'.repeat(4000) }); // chunked

describe('authStorage.native: sign-out never leaves a token that reads back (FO1)', () => {
  it('a healthy keychain: set, read, remove — nothing left anywhere', async () => {
    const h = loadAuthStorage({});
    await h.authStorage.setItem(KEY, TOKEN);
    assert.equal(await h.authStorage.getItem(KEY), TOKEN);
    await h.authStorage.removeItem(KEY);
    assert.equal(await h.authStorage.getItem(KEY), null);
    assert.equal(h.keychain.size, 0);
    assert.equal(h.plain.size, 0);
  });

  it('the chunk/head delete throws once: the head is retried, the next launch is signed out', async () => {
    const h = loadAuthStorage({});
    await h.authStorage.setItem(KEY, TOKEN);
    h.fail.delHeadOnce = true;
    await h.authStorage.removeItem(KEY);
    assert.equal(sessionOf(await h.authStorage.getItem(KEY)), null);
  });

  it('every keychain delete throws: the head is overwritten so it reads as "no session"', async () => {
    const h = loadAuthStorage({});
    await h.authStorage.setItem(KEY, TOKEN);
    h.fail.del = true;
    await h.authStorage.removeItem(KEY);
    assert.equal(sessionOf(await h.authStorage.getItem(KEY)), null);
  });

  it('a plaintext copy from a failed keychain write goes at sign-out', async () => {
    const h = loadAuthStorage({ set: true });
    await h.authStorage.setItem(KEY, TOKEN);
    assert.equal(h.plain.get(KEY), TOKEN, 'fallback write, as before');
    h.fail.set = false;
    await h.authStorage.removeItem(KEY);
    assert.equal(h.plain.has(KEY), false, 'the wipe never sweeps sb-*: removeItem must');
  });

  it('keychain fully broken: the AsyncStorage copy still goes, THEN removeItem rejects (signOut must not claim success)', async () => {
    const h = loadAuthStorage({});
    h.plain.set(KEY, TOKEN);
    h.fail.get = true;
    h.fail.del = true;
    h.fail.set = true;
    await assert.rejects(h.authStorage.removeItem(KEY));
    assert.equal(h.plain.has(KEY), false);
    assert.equal(await h.authStorage.getItem(KEY), null, 'getItem falls back to the cleared AsyncStorage');
  });
  it('deletes throw but the overwrite lands: resolves (the token no longer reads back)', async () => {
    const h = loadAuthStorage({});
    await h.authStorage.setItem(KEY, TOKEN);
    h.fail.del = true;
    await assert.doesNotReject(h.authStorage.removeItem(KEY));
  });
});

// ── 2. useRecordedPlayback: ■ in the ▶ frame ──────────────────────────────
describe('useRecordedPlayback.stop cancels the render without reading `pending` state (FO4)', () => {
  const src = read('src/features/audio/useRecordedPlayback.ts');
  const stop = src.slice(src.indexOf('const stop = useCallback('), src.indexOf('useStopWhenSilenced(active'));
  it('bumps the render counter unconditionally, with no state dependency', () => {
    assert.match(stop, /\n\s*seqRef\.current\+\+;/);
    assert.doesNotMatch(stop, /if \(pending\)/);
    assert.match(stop, /\}, \[\]\);/);
  });
  it('the counter still fences the render (renderAndPlay checks it after every await)', () => {
    assert.match(src, /const current = \(\) => aliveRef\.current && my === seqRef\.current;/);
  });
});

// ── 3. useShake: the accelerometer rate is global ─────────────────────────
describe('useShake never sets a slower accelerometer rate than the shake-mute (FO2)', () => {
  const rate = (rel: string) => [...read(rel).matchAll(/setUpdateInterval\((\d+)\)/g)].map((m) => Number(m[1]));
  it('every useShake rate is at least as fast as ShakeToMute', () => {
    const mute = rate('src/features/audio/ShakeToMute.tsx');
    const shake = rate('src/lib/useShake.ts');
    assert.equal(mute.length, 1);
    assert.ok(shake.length >= 1);
    for (const r of shake) assert.ok(r <= mute[0], `useShake ${r} ms is slower than the shake-mute's ${mute[0]} ms`);
  });
});

// ── shared scan plumbing ──────────────────────────────────────────────────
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
const sfOf = (name: string, text: string) =>
  ts.createSourceFile(name, text, ts.ScriptTarget.Latest, true, name.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
function walk(n: ts.Node, fn: (n: ts.Node) => void): void {
  fn(n);
  n.forEachChild((c) => walk(c, fn));
}
const FILES = srcFiles();
const lineOf = (sf: ts.SourceFile, n: ts.Node) => sf.getLineAndCharacterOfPosition(n.getStart()).line + 1;
const skipParens = (n: ts.Node): ts.Node => {
  let p = n.parent;
  while (p && ts.isParenthesizedExpression(p)) p = p.parent;
  return p;
};
/** `(() => …)()` / `(async function () {…})()` / `void (async () => …)()`. */
function isIife(fn: ts.Node): boolean {
  if (!ts.isArrowFunction(fn) && !ts.isFunctionExpression(fn)) return false;
  let callee: ts.Node = fn;
  while (callee.parent && ts.isParenthesizedExpression(callee.parent)) callee = callee.parent;
  const call = callee.parent;
  return !!call && (ts.isCallExpression(call) || ts.isNewExpression(call)) && call.expression === callee;
}
const isStatic = (n: ts.Node) =>
  ts.canHaveModifiers(n) && !!ts.getModifiers(n)?.some((m) => m.kind === ts.SyntaxKind.StaticKeyword);
/** True when `n` RUNS when the module is imported: every function between it
 *  and the file is an IIFE, and class members on the way are static (a static
 *  field initializer or static block runs when the class is defined). */
function runsAtImport(n: ts.Node): boolean {
  for (let p = n.parent; p; p = p.parent) {
    if (ts.isClassStaticBlockDeclaration(p)) continue;
    if (ts.isPropertyDeclaration(p)) {
      if (isStatic(p)) continue;
      return false;
    }
    if (ts.isFunctionLike(p)) {
      if (isIife(p)) continue;
      return false;
    }
  }
  return true;
}

// ── 4. SQLite ratchet v2 ──────────────────────────────────────────────────
const OPEN_RX = /^openDatabase(Sync|Async)?$/;
/** Local names bound to an openDatabase* function (aliased imports and
 *  destructuring), plus the canonical names. */
function openerNames(sf: ts.SourceFile): Set<string> {
  const names = new Set(['openDatabase', 'openDatabaseSync', 'openDatabaseAsync']);
  walk(sf, (n) => {
    if (ts.isImportSpecifier(n) && OPEN_RX.test((n.propertyName ?? n.name).text)) names.add(n.name.text);
    if (ts.isBindingElement(n) && ts.isIdentifier(n.name)) {
      const prop = n.propertyName && ts.isIdentifier(n.propertyName) ? n.propertyName.text : n.name.text;
      if (OPEN_RX.test(prop)) names.add(n.name.text);
    }
  });
  return names;
}
function moduleScopeOpens(sf: ts.SourceFile): number[] {
  const names = openerNames(sf);
  const out: number[] = [];
  walk(sf, (n) => {
    if (!ts.isCallExpression(n)) return;
    const c = n.expression;
    const hit =
      (ts.isIdentifier(c) && names.has(c.text)) ||
      (ts.isPropertyAccessExpression(c) && OPEN_RX.test(c.name.text)) ||
      (ts.isElementAccessExpression(c) && ts.isStringLiteralLike(c.argumentExpression) && OPEN_RX.test(c.argumentExpression.text));
    if (hit && runsAtImport(n)) out.push(lineOf(sf, n));
  });
  return out;
}

describe('ratchet v2: no SQLite database opened at import — IIFE, static member and alias spellings too', () => {
  it('the whole of src/ is clean', () => {
    const bad: string[] = [];
    for (const p of FILES) {
      const text = readFileSync(p, 'utf8');
      if (!/openDatabase|expo-sqlite/.test(text)) continue;
      for (const line of moduleScopeOpens(sfOf(p, text))) bad.push(`${relSrc(p)}:${line}`);
    }
    assert.deepEqual(bad, [], 'open on first use (AGENTS.md: never open a SQLite database at module scope)');
  });
  it('still sees the known lazy openers (guards against a broken scan)', () => {
    const n = FILES.filter((p) => /openDatabase(Sync|Async)?\s*\(/.test(readFileSync(p, 'utf8'))).length;
    assert.ok(n >= 4, `expected the known SQLite stores, saw ${n}`);
  });
  it('self-test: each planted offender is caught; each lazy open is not', () => {
    const planted = [
      'const a = SQLite.openDatabaseSync("a");', // 1 plain
      'const b = (() => SQLite.openDatabaseSync("b"))();', // 2 IIFE
      'void (async () => { await SQLite.openDatabaseAsync("c"); })();', // 3 async IIFE
      'class C { static db = SQLite.openDatabaseSync("d"); }', // 4 static field
      'class D { static { SQLite.openDatabaseSync("e"); } }', // 5 static block
      "import { openDatabaseSync as o } from 'expo-sqlite'; const f = o('f');", // 6 aliased import
      'const { openDatabaseSync: q } = SQLite; const g = q("g");', // 7 destructured alias
      'const h = SQLite["openDatabaseSync"]("h");', // 8 element access
      'const i = (function () { return SQLite.openDatabaseSync("i"); })();', // 9 function IIFE
    ].join('\n');
    assert.deepEqual(moduleScopeOpens(sfOf('x.ts', planted)), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
    const lazy = [
      'function a() { return SQLite.openDatabaseSync("a"); }',
      'const b = () => SQLite.openDatabaseAsync("b");',
      'class C { db = SQLite.openDatabaseSync("c"); m() { return SQLite.openDatabaseSync("m"); } static s() { return SQLite.openDatabaseSync("s"); } }',
      "import { openDatabaseSync as o } from 'expo-sqlite'; let h; export function get() { return (h ??= o('x')); }",
      'export const open = (() => () => SQLite.openDatabaseSync("later"))();',
      '// const z = SQLite.openDatabaseSync("comment");',
    ].join('\n');
    assert.deepEqual(moduleScopeOpens(sfOf('y.ts', lazy)), []);
  });
});

// ── 5. Sheet ratchet v2 ───────────────────────────────────────────────────
type SheetOpen = { kind: 'share' | 'shareAsync' | 'printAsync'; line: number; alias: boolean; wrapped: boolean };
/** Inside a function passed as the first argument of `openSystemSheet(…)`. */
function isWrapped(n: ts.Node): boolean {
  for (let p = n.parent; p; p = p.parent) {
    if ((ts.isArrowFunction(p) || ts.isFunctionExpression(p)) && p.parent && ts.isCallExpression(p.parent)) {
      const call = p.parent;
      if (call.arguments[0] === p && ts.isIdentifier(call.expression) && call.expression.text === 'openSystemSheet') return true;
    }
  }
  return false;
}
/** Every system-sheet open in a file, with how it is spelled. `alias` = a
 *  spelling the pass-1 scan (identifier `Share` + `.share(`, or `.shareAsync(`)
 *  does not see. */
function sheetOpens(sf: ts.SourceFile): SheetOpen[] {
  const shareObjs = new Set<string>(); // locals bound to react-native's Share
  const rnNamespaces = new Set<string>(); // import * as RN from 'react-native'
  const shareFns = new Set<string>(); // const { share } = Share
  const bare = new Map<string, 'shareAsync' | 'printAsync'>(); // named imports / destructured fns
  const isRn = (s: ts.Node | undefined) => !!s && ts.isStringLiteralLike(s) && s.text === 'react-native';
  walk(sf, (n) => {
    if (ts.isImportDeclaration(n) && n.importClause) {
      const nb = n.importClause.namedBindings;
      if (nb && ts.isNamespaceImport(nb) && isRn(n.moduleSpecifier)) rnNamespaces.add(nb.name.text);
      if (nb && ts.isNamedImports(nb)) {
        for (const el of nb.elements) {
          const imported = (el.propertyName ?? el.name).text;
          if (isRn(n.moduleSpecifier) && imported === 'Share') shareObjs.add(el.name.text);
          if (imported === 'shareAsync' || imported === 'printAsync') bare.set(el.name.text, imported);
        }
      }
    }
    if (ts.isBindingElement(n) && ts.isIdentifier(n.name)) {
      const prop = n.propertyName && ts.isIdentifier(n.propertyName) ? n.propertyName.text : n.name.text;
      const pattern = n.parent;
      const init = ts.isVariableDeclaration(pattern.parent) ? pattern.parent.initializer : undefined;
      if (prop === 'Share') shareObjs.add(n.name.text);
      if (prop === 'share' && init && ts.isIdentifier(init) && (init.text === 'Share' || shareObjs.has(init.text))) shareFns.add(n.name.text);
      if (prop === 'shareAsync' || prop === 'printAsync') bare.set(n.name.text, prop);
    }
  });
  const out: SheetOpen[] = [];
  walk(sf, (n) => {
    if (!ts.isCallExpression(n)) return;
    const c = n.expression;
    let kind: SheetOpen['kind'] | null = null;
    let alias = false;
    if (ts.isPropertyAccessExpression(c) || ts.isElementAccessExpression(c)) {
      const name = ts.isPropertyAccessExpression(c)
        ? c.name.text
        : ts.isStringLiteralLike(c.argumentExpression)
          ? c.argumentExpression.text
          : '';
      const obj = c.expression;
      if (name === 'share') {
        if (ts.isIdentifier(obj) && obj.text === 'Share') {
          kind = 'share';
          alias = ts.isElementAccessExpression(c);
        } else if (ts.isIdentifier(obj) && shareObjs.has(obj.text)) {
          kind = 'share';
          alias = true;
        } else if (ts.isPropertyAccessExpression(obj) && obj.name.text === 'Share' && ts.isIdentifier(obj.expression) && rnNamespaces.has(obj.expression.text)) {
          kind = 'share';
          alias = true;
        }
      } else if (name === 'shareAsync' || name === 'printAsync') {
        kind = name;
        alias = ts.isElementAccessExpression(c) || name === 'printAsync';
      }
    } else if (ts.isIdentifier(c)) {
      if (shareFns.has(c.text)) {
        kind = 'share';
        alias = true;
      } else if (bare.has(c.text)) {
        kind = bare.get(c.text)!;
        alias = true;
      }
    }
    if (kind) out.push({ kind, line: lineOf(sf, n), alias, wrapped: isWrapped(n) });
  });
  return out;
}
function allSheetOpens(): Record<string, SheetOpen[]> {
  const out: Record<string, SheetOpen[]> = {};
  for (const p of FILES) {
    const rel = relSrc(p);
    if (rel === 'lib/shareSheet.ts') continue;
    const text = readFileSync(p, 'utf8');
    if (!/share|print/i.test(text)) continue;
    const opens = sheetOpens(sfOf(p, text));
    if (opens.length) out[rel] = opens;
  }
  return out;
}

/** Reviewed 2026-12-02 — raw PRINT sheets (expo-print printAsync) not yet
 *  inside openSystemSheet. Android's print dialog is another activity, so it
 *  trips the leave-the-app mute exactly like a share sheet. MAY ONLY SHRINK:
 *  wrap the call (`openSystemSheet(() => pr.printAsync(…))`) and lower/remove
 *  the entry. The share/shareAsync allowlist stays RAW_SHEET_ALLOW in
 *  test/toddler_shared_20261201 (the lead shrinks it). */
// spExport, galleryExport and harmoExport were wrapped by their areas during
// pass 2 (2026-12-02), so the list starts — and must stay — empty.
const RAW_PRINT_ALLOW: Record<string, number> = {};

describe('ratchet v2: system sheets — alias spellings and print sheets', () => {
  const found = allSheetOpens();
  it('no raw share sheet spelled so the pass-1 scan cannot see it (aliased Share, RN.Share, bare shareAsync…)', () => {
    const bad = Object.entries(found).flatMap(([f, opens]) =>
      opens.filter((o) => o.alias && o.kind !== 'printAsync' && !o.wrapped).map((o) => `${f}:${o.line} ${o.kind}`),
    );
    assert.deepEqual(bad, [], 'use shareText / openSystemSheet (src/lib/shareSheet.ts)');
  });
  it('no NEW raw print sheet (allowlist only shrinks)', () => {
    const fresh = Object.entries(found)
      .map(([f, opens]) => [f, opens.filter((o) => o.kind === 'printAsync' && !o.wrapped)] as const)
      .filter(([f, raw]) => raw.length > (RAW_PRINT_ALLOW[f] ?? 0))
      .map(([f, raw]) => `${f}: ${raw.map((o) => o.line).join(', ')}`);
    assert.deepEqual(fresh, [], 'wrap it: openSystemSheet(() => pr.printAsync(…))');
  });
  it('every print allowlist entry is still live at its count (wrapped → lower it)', () => {
    const stale = Object.entries(RAW_PRINT_ALLOW)
      .map(([f, n]) => [f, n, (found[f] ?? []).filter((o) => o.kind === 'printAsync' && !o.wrapped).length] as const)
      .filter(([, n, live]) => live !== n)
      .map(([f, n, live]) => `${f}: listed ${n}, found ${live}`);
    assert.deepEqual(stale, []);
  });
  it('self-test: every spelling is seen, and openSystemSheet(() => …) counts as wrapped', () => {
    const planted = [
      "import { Share as S } from 'react-native';", // 1
      "import * as RN from 'react-native';", // 2
      "import { shareAsync as sa } from 'expo-sharing';", // 3
      "import { printAsync } from 'expo-print';", // 4
      "S.share({ message: 'a' });", // 5 aliased
      "RN.Share.share({ message: 'b' });", // 6 namespace
      'sa(uri);', // 7 bare named import
      'printAsync({ html });', // 8 bare print
      'const { share } = S; share({ message: "c" });', // 9 destructured
      "Share['share']({ message: 'd' });", // 10 element access
      'pr.printAsync({ uri });', // 11 print via a module object
      'await openSystemSheet(() => sh.shareAsync(uri));', // 12 wrapped
      "Share.share({ message: 'e' });", // 13 the plain spelling (pass-1 scan sees it)
      '// S.share({ message: "comment" });', // 14 comment: never counts
    ].join('\n');
    const got = sheetOpens(sfOf('x.ts', planted)).map((o) => `${o.line}:${o.kind}:${o.alias ? 'alias' : 'plain'}:${o.wrapped ? 'wrapped' : 'raw'}`);
    assert.deepEqual(got, [
      '5:share:alias:raw',
      '6:share:alias:raw',
      '7:shareAsync:alias:raw',
      '8:printAsync:alias:raw',
      '9:share:alias:raw',
      '10:share:alias:raw',
      '11:printAsync:alias:raw',
      '12:shareAsync:plain:wrapped',
      '13:share:plain:raw',
    ]);
  });
});
