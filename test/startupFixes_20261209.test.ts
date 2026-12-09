/**
 * Startup fixes (owner-approved 2026-12-09) — receipts.
 *
 *  1. LAZY DASHBOARD + SIGN-IN. The app-start module graph is capped at 260
 *     (test/perfStartTrim_20261004) and sat at exactly 260. StudyStack imported
 *     the Dashboard and RootNavigator imported the sign-in screen (Auth) at the
 *     top of the file, so both screens and everything they reach were evaluated
 *     before the first frame — though neither is ever the first frame (Splash
 *     paints first; the app opens on the Home tab). Both now register through
 *     `getComponent` + `lazyScreen`, the navigators' existing pattern.
 *     Start graph: 260 → 203 modules (eagerGraph walk below).
 *  2. BARE `/topics`. linking.ts declared only `/topics/:topicSlug`, so a bare
 *     `/topics` (claimed by linkPaths) matched no screen and left the user on
 *     Home with no message. `:topicSlug?` makes it open the Study Dashboard.
 *  3. WARM SPLASH. The 2.5 s intro hold ran on every Splash mount. A true cold
 *     start keeps it exactly; once Splash has handed off in this JS process
 *     (process still alive, or an in-app return to Splash) the hold is short.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const code = (p: string) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const slash = (p: string) => p.split('\\').join('/');

// ── the eagerGraph walk (same rules as perfStartTrim_20261004) ─────────────
const EXTS = ['.tsx', '.ts', '.js', '.jsx', '.json'];
function resolveFile(fromAbs: string, spec: string): string | null {
  const base = resolve(dirname(fromAbs), spec);
  if (existsSync(base) && statSync(base).isFile()) return base;
  for (const e of EXTS) if (existsSync(base + e)) return base + e;
  for (const e of EXTS) if (existsSync(join(base, 'index' + e))) return join(base, 'index' + e);
  return null;
}
function eagerClosure(entry: string): Set<string> {
  const seen = new Set<string>();
  const walk = (abs: string) => {
    if (seen.has(abs)) return;
    seen.add(abs);
    if (abs.endsWith('.json')) return;
    const src = readFileSync(abs, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    for (const m of src.matchAll(/^\s*(?:import|export)\s+(?!type\b)(?:[\s\S]*?\sfrom\s+)?['"]([^'"]+)['"]/gm)) {
      if (!m[1].startsWith('.')) continue;
      const r = resolveFile(abs, m[1]);
      if (r) walk(r);
    }
  };
  walk(join(ROOT, entry));
  return new Set([...seen].map((a) => slash(relative(ROOT, a))));
}

const DASH = 'src/screens/dashboard/DashboardScreen.tsx';
const AUTH = 'src/screens/auth/AuthScreen.tsx';

describe('1. the Dashboard and the sign-in screen load on first visit, not at app start', () => {
  const start = eagerClosure('App.tsx');

  it('neither screen is in the app-start graph', () => {
    assert.equal(start.has(DASH), false, 'DashboardScreen is evaluated at start');
    assert.equal(start.has(AUTH), false, 'AuthScreen is evaluated at start');
  });

  it('the start graph has real headroom under the 260 cap (260 before, 203 after)', () => {
    assert.ok(start.size <= 220, `start graph is ${start.size} modules`);
  });

  it('StudyStack registers the Dashboard through the cached lazy loader', () => {
    const s = code('src/navigation/StudyStack.tsx');
    assert.doesNotMatch(s, /^import [^;]*DashboardScreen/m);
    assert.match(s, /^\s{2}Dashboard: lazyScreen\(\(\) => require\('\.\.\/screens\/dashboard\/DashboardScreen'\)\.DashboardScreen\),$/m);
    assert.match(s, /<Stack\.Screen name="Dashboard" getComponent=\{Lazy\.Dashboard\} \/>/);
    assert.match(s, /initialRouteName="Dashboard"/, 'the Dashboard is still the Study tab root');
  });

  it('RootNavigator registers Auth through the cached lazy loader, with its fade kept', () => {
    const s = code('src/navigation/RootNavigator.tsx');
    assert.doesNotMatch(s, /^import [^;]*AuthScreen/m);
    assert.match(s, /^\s{2}Auth: lazyScreen\(\(\) => require\('\.\.\/screens\/auth\/AuthScreen'\)\.AuthScreen\),$/m);
    assert.match(s, /<Stack\.Screen name="Auth" getComponent=\{Lazy\.Auth\} options=\{NAV_FADE\} \/>/);
  });

  it('both lazy requires name a real export', () => {
    assert.match(read(DASH), /export function DashboardScreen\b/);
    assert.match(read(AUTH), /export function AuthScreen\b/);
  });
});

describe('2. a bare `/topics` link opens the Study Dashboard', () => {
  const LINKING = read('src/navigation/linking.ts');

  it('the route declares an optional topic slug, still absolute', () => {
    assert.match(LINKING, /Dashboard: \{ path: 'topics\/:topicSlug\?', exact: true \}/);
  });

  it('the real router: `/topics` → Main › Study › Dashboard; `/topics/<slug>` unchanged', async () => {
    const { createRequire } = await import('node:module');
    const req = createRequire(new URL('../node_modules/@react-navigation/native/package.json', import.meta.url));
    const corePkg = req.resolve('@react-navigation/core/package.json');
    const { getStateFromPath } = await import(
      pathToFileURL(corePkg.replace(/package\.json$/, 'lib/module/getStateFromPath.js')).href
    );
    const at = LINKING.indexOf('config: {') + 'config: '.length;
    const body = LINKING.slice(at, LINKING.indexOf('\n};', at)).replace(/,\s*$/, '');
    const config = new Function(`return (${body});`)();
    const leaf = (path: string) => {
      let route = getStateFromPath(path, config)?.routes?.at(-1);
      const names: string[] = [];
      while (route) {
        names.push(route.name);
        if (!route.state) break;
        route = route.state.routes[route.state.index ?? route.state.routes.length - 1];
      }
      return { names, params: route?.params };
    };
    const bare = leaf('/topics');
    assert.deepEqual(bare.names, ['Main', 'Study', 'Dashboard']);
    assert.equal(bare.params?.topicSlug, undefined, 'no topic is fronted');
    const slug = leaf('/topics/microphones');
    assert.deepEqual(slug.names, ['Main', 'Study', 'Dashboard']);
    assert.deepEqual(slug.params, { topicSlug: 'microphones' });
    assert.deepEqual(leaf('/get').names, ['Main']);
  });

  it('bare `/topics` is still claimed by the link filter; deeper paths are not', async () => {
    const { isClaimedPath } = await import('../src/navigation/linkPaths.ts');
    assert.equal(isClaimedPath('topics'), true);
    assert.equal(isClaimedPath('topics/microphones'), true);
    assert.equal(isClaimedPath('topics/one/two'), false);
  });
});

describe('3. the splash keeps the owner’s intro on a cold start and is short when warm', () => {
  it('cold = 2.5 s, warm is short; only a finished hand-off makes the next mount warm', async () => {
    const m = await import('../src/navigation/splashRoute.ts');
    assert.equal(m.SPLASH_HOLD_COLD_MS, 2500);
    assert.ok(m.SPLASH_HOLD_WARM_MS > 0 && m.SPLASH_HOLD_WARM_MS <= 600, `warm hold ${m.SPLASH_HOLD_WARM_MS}`);
    assert.equal(m.splashHoldMs(), 2500, 'a fresh process is a cold start');
    assert.equal(m.splashHoldMs(), 2500, 'asking does not change it');
    m.markSplashHandedOff();
    assert.equal(m.splashHoldMs(), m.SPLASH_HOLD_WARM_MS);
  });

  it('Splash reads the hold once per mount, waits on it, and marks the hand-off after the reset', () => {
    const s = code('src/screens/SplashScreen.tsx');
    assert.match(s, /import \{ markSplashHandedOff, splashBase, splashHoldMs \} from '\.\.\/navigation\/splashRoute';/);
    assert.match(s, /const holdMs = splashHoldMs\(\);/);
    assert.match(s, /\}, holdMs\);/);
    assert.doesNotMatch(s, /\}, 2500\);/);
    const reset = s.indexOf('navigation.reset({\n        index: above.length,');
    const mark = s.indexOf('markSplashHandedOff();');
    assert.ok(reset > 0 && mark > reset, 'marked only once the hand-off has happened');
    // The hand-off still waits for the session read and the launch checks.
    assert.match(s, /let read = await sessionSafe;/);
    assert.match(s, /softDeadline\(\(\) => launchVerdict, 'proceed' as LaunchVerdict/);
  });

  it('the splash artwork and text are untouched', () => {
    const s = read('src/screens/SplashScreen.tsx');
    assert.match(s, /<BrandLogo size=\{225\} \/>/);
    for (const t of ['PRO AUDIO', 'TRAINING ACADEMY', 'The whole craft of audio in your pocket']) assert.ok(s.includes(t), t);
    assert.match(s, /duration: 1200, useNativeDriver: true/);
    assert.match(s, /duration: 1600, useNativeDriver: true/);
  });

  it('no raw guest check was added to start-time state (guest ratchet)', () => {
    assert.doesNotMatch(code('src/navigation/splashRoute.ts'), /'anonymous'/);
  });
});
