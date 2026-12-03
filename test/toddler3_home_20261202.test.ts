/**
 * Toddler round 3 — the OWNER'S RULINGS for the home area (2026-12-02).
 * NOTES/OWNER_RULINGS_20261202.md, section "home".
 *
 *  R1 Help "How do I cancel?" opens Membership and billing for an account
 *     holder; a known guest keeps today's jump (the Paywall).
 *  R2 Delete account: the subscription warning shows while the membership
 *     read is still loading (not only after it fails).
 *  R3 `/tools/hzcounter` goes straight to the Frequency Counter.
 *  R4 The app's own "Reduce animations" switch also shortens screen slides.
 *  R5 The first switch from A–Z to CUSTOM keeps the on-screen order
 *     (My Custom List stays first).
 *  R6 "N of total" position/practice counters are exempt — no change here.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const store = new Map<string, string>();
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === '@react-native-async-storage/async-storage') {
      return { url: new URL('./_fake-async-storage.mjs', import.meta.url).href, shortCircuit: true };
    }
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier)) {
      const candidate = new URL(specifier + '.ts', context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});
(globalThis as Record<string, unknown>).__FAKE_ASYNC_STORAGE__ = store;

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

const help = await import('../src/features/help/helpContent.ts');
const deck = await import('../src/features/dashboard/deckOrderStore.ts');

// ── R1 ──────────────────────────────────────────────────────────────────────
test('R1 · "How do I cancel?" — an account holder gets Membership and billing; a known guest keeps the Paywall', () => {
  const entry = help.HELP_CATEGORIES.flatMap((c) => c.entries).find((e) => e.id === 'acct-cancel')!;
  assert.ok(entry);
  const account = help.helpJumpFor(entry, { knownGuest: false, exitFlow: true });
  assert.deepEqual(account, { label: 'Membership and billing', route: 'MembershipBilling' });
  // Guest: today's behaviour, unchanged.
  assert.equal(help.helpJumpFor(entry, { knownGuest: true, exitFlow: true })?.route, 'Paywall');
  // Exit flow rolled back: the page does not exist in Settings, keep the old jump.
  assert.equal(help.helpJumpFor(entry, { knownGuest: false, exitFlow: false })?.route, 'Paywall');
  // No other entry changes.
  for (const e of help.HELP_CATEGORIES.flatMap((c) => c.entries)) {
    if (e.id === 'acct-cancel') continue;
    assert.equal(help.helpJumpFor(e, { knownGuest: false, exitFlow: true }), e.jump, e.id);
  }
});

test('R1 · HelpScreen decides "known guest" the Settings way (tierKnown, no preview flag) and renders the resolved jump', () => {
  const s = read('src/screens/help/HelpScreen.tsx');
  assert.match(s, /const \{ entitlement, resolved, tierKnown \} = useEntitlement\(\);/);
  assert.match(s, /const knownGuest = guestWordingAllowed\(tierOf\(entitlement, resolved\), tierKnown\);/);
  assert.match(s, /jump=\{helpJumpFor\(e, \{ knownGuest, exitFlow \}\)\}/);
  // The Entry renders the passed jump, never entry.jump directly.
  assert.doesNotMatch(s, /entry\.jump[!.]/);
  assert.match(s, /onPress=\{\(\) => onJump\(jump\.route, jump\.params\)\}/);
});

// ── R2 ──────────────────────────────────────────────────────────────────────
test('R2 · Delete account warns for this phone’s store while the membership read is loading or failed', () => {
  const s = read('src/screens/exit/DeleteAccountFlowScreen.tsx');
  assert.match(
    s,
    /const billing: Provider\[\] = view\s*\? providersStillBilling\(view\)\s*: \[Platform\.OS === 'ios' \? 'apple' : 'google'\];/,
  );
  // The loading note still shows alongside it.
  assert.match(s, /membership\.state === 'loading' \? <Text style=\{ui\.note\}>Checking your membership…<\/Text>/);
});

// ── R3 ──────────────────────────────────────────────────────────────────────
test('R3 · /tools/hzcounter opens the Frequency Counter (the real router), neighbours unchanged', async () => {
  const LINKING = read('src/navigation/linking.ts');
  const { createRequire } = await import('node:module');
  const { pathToFileURL } = await import('node:url');
  const req = createRequire(new URL('../node_modules/@react-navigation/native/package.json', import.meta.url));
  const corePkg = req.resolve('@react-navigation/core/package.json');
  const { getStateFromPath } = await import(
    pathToFileURL(corePkg.replace(/package\.json$/, 'lib/module/getStateFromPath.js')).href
  );
  const start = LINKING.indexOf('config: {') + 'config: '.length;
  const body = LINKING.slice(start, LINKING.indexOf('\n};', start)).replace(/,\s*$/, '');
  const config = new Function(`return (${body});`)();
  const leaf = (path: string) => {
    const route = getStateFromPath(path, config)?.routes?.at(-1);
    return { name: route?.name, params: route?.params };
  };
  assert.equal(leaf('/tools/hzcounter').name, 'FrequencyCounter');
  assert.equal(leaf('/tools/frequency-counter').name, 'FrequencyCounter');
  assert.deepEqual(leaf('/tools/rta'), { name: 'ToolInfo', params: { toolKey: 'rta' } });
  assert.equal(leaf('/tools/multimeter').name, 'MultiMeter');
  // The link is still claimed by the filter.
  const { isAcceptedLink } = await import('../src/navigation/linkPaths.ts');
  assert.equal(isAcceptedLink('proaudio://tools/hzcounter'), true);
  // deepLinks.test's declaredPaths() also parses the `{ path, alias }` form
  // (checker 2026-12-02), so both paths stay in its sweep; pinned here too.
  assert.equal(isAcceptedLink('https://proaudiotrainingacademy.com/tools/frequency-counter'), true);
});

// ── R4 ──────────────────────────────────────────────────────────────────────
test('R4 · the navigators reduce motion for the phone setting OR the app’s Reduce animations switch, live', () => {
  const s = read('src/navigation/reduceMotionNav.ts');
  assert.match(s, /import \{ a11y, subscribeA11y \} from '\.\.\/features\/settings\/a11y';/);
  assert.match(s, /const appSwitch = useSyncExternalStore\(subscribeA11y, appReduceAnimations, appReduceAnimations\);/);
  assert.match(s, /return rm \|\| appSwitch;/);
  // All three navigators use the hook.
  for (const f of ['RootNavigator.tsx', 'StudyStack.tsx', 'AchievementsStack.tsx']) {
    assert.match(read(`src/navigation/${f}`), /useReduceMotionNav\(\)/, f);
  }
});

// ── R5 ──────────────────────────────────────────────────────────────────────
test('R5 · first switch to CUSTOM (nothing arranged) keeps the A–Z deck on screen, My Custom List first', () => {
  const members = [
    { id: 'flagged', name: 'My Custom List' },
    { id: 'c', name: 'Cables' },
    { id: 'a', name: 'Acoustics' },
    { id: 'z', name: 'Zones' },
  ];
  const alpha = deck.orderDeckIds(members, { mode: 'alpha', order: [], removed: [] }, 'flagged');
  const custom = deck.orderDeckIds(members, { mode: 'custom', order: [], removed: [] }, 'flagged');
  assert.deepEqual(alpha, ['flagged', 'a', 'c', 'z']);
  assert.deepEqual(custom, alpha);
  // An arranged order still wins over the pin.
  assert.deepEqual(
    deck.orderDeckIds(members, { mode: 'custom', order: ['z', 'flagged', 'a', 'c'], removed: [] }, 'flagged'),
    ['z', 'flagged', 'a', 'c'],
  );
  // Topics not yet placed fall in after the arranged ones, A–Z.
  assert.deepEqual(
    deck.orderDeckIds(members, { mode: 'custom', order: ['z'], removed: [] }, 'flagged'),
    ['z', 'flagged', 'a', 'c'],
  );
});
