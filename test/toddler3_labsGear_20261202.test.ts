/**
 * Rulings round (owner 2026-12-02) — area labsGear. One pin per ruling.
 *  1. Production preview save: session only, with a line saying so (H1, D57).
 *  2. Room Design LOAD asks first (H2), as drafted; "Save your current design first" is owner 2026-12-25, "Approve all".
 *  3. Connector Select end screen: "Bust all 9 myths" (matches the page pill).
 */
// wording updated 2026-12-25, owner "Approve all"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';

// Extensionless relative imports resolve to .ts (as test/labsAHunt13_20261004).
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && !/\.[cm]?[jt]s$/.test(specifier)) {
      const candidate = new URL(specifier + '.ts', context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('R1 · production preview: writes stay in the session, the device is never written', async () => {
  const store = await import('../src/features/production/projectStore.ts');
  const preview = await import('../src/features/lab/labPreviewStore.ts');
  const device = store.memoryStore();
  // A project the learner already has on the device (a lapsed member).
  const real = store.createProjectStore(device);
  const mine = store.newProject('preprod', 'live_event' as never, 'My gig');
  assert.equal(await real.upsert(mine), true);
  const before = await device.getItem(store.PROJECT_KEYS.preprod);

  const overlay = store.createProjectStore(store.sessionOverlayStore(device), { sessionOnly: true });
  // Reads fall through: the stored project is still shown.
  assert.deepEqual((await overlay.load('preprod')).map((p) => p.id), [mine.id]);
  // Create, edit, delete in the preview: all kept for the session…
  const p = store.newProject('preprod', 'live_event' as never, 'Preview job');
  assert.equal(await overlay.upsert(p), true);
  assert.ok(await overlay.rename('preprod', p.id, 'Renamed'));
  assert.equal(await overlay.remove('preprod', mine.id), true);
  assert.deepEqual((await overlay.load('preprod')).map((x) => x.name), ['Renamed']);
  // …and the device is untouched.
  assert.equal(await device.getItem(store.PROJECT_KEYS.preprod), before);
  assert.deepEqual((await real.load('preprod')).map((x) => x.id), [mine.id]);

  // The app's store switches on the preview flag (same read sessionCarry uses).
  preview.startLabPreview('ProductionLab', 'Pre-Production');
  const a = store.projectStore();
  preview.endLabPreview();
  const b = store.projectStore();
  assert.notEqual(a, b);
  preview.startLabPreview('ProductionLab', 'Pre-Production');
  assert.equal(store.projectStore(), a, 'one session overlay for every preview until the app closes');
  preview.endLabPreview();
});

test('R1 · production preview: the lab home says the work is kept for this session only', () => {
  const src = read('src/screens/lab/production/ProductionLabScreen.tsx');
  assert.ok(src.includes("export const PRODUCTION_PREVIEW_LINE = 'This is a preview. Your projects are kept only until you close the app. They are not saved.';"));
  assert.match(src, /const preview = useTier\(\) === 'preview';/);
  assert.match(src, /\{preview \? <Text style=\{styles\.sectionIntro\}>\{PRODUCTION_PREVIEW_LINE\}<\/Text> : null\}/);
  const st = read('src/features/production/projectStore.ts');
  assert.match(st, /if \(getLabPreview\(\)\.active\) \{\n\s+if \(!previewStore \|\| previewEpoch !== sessionCarryEpoch\(\)\) \{\n\s+previewStore = createProjectStore\(sessionOverlayStore\(device\(\)\), \{ sessionOnly: true \}\);/);
});

test('R1 · checker: guest work carried into an account always lands on the DEVICE, even mid-preview', () => {
  const st = read('src/features/production/projectStore.ts');
  assert.ok(st.includes('registerSessionCarry<HeldProjects>(CARRY_KEY, (held) => deviceProjectStore().carryIn(held));'));
  assert.ok(!st.includes('(held) => projectStore().carryIn(held)'), 'the carry never goes through the preview switch');
  const fn = st.slice(st.indexOf('function deviceProjectStore'), st.indexOf('// The ledger'));
  assert.ok(fn.length > 0 && !fn.includes('getLabPreview'), 'the device store never consults the preview flag');
});

test("R1 · checker: a change of account starts a fresh preview overlay (no one sees the last person's copy)", async () => {
  const store = await import('../src/features/production/projectStore.ts');
  const preview = await import('../src/features/lab/labPreviewStore.ts');
  const carry = await import('../src/features/lab/sessionCarry.ts');
  carry.__resetSessionCarryForTests();
  carry.noteSessionIdentity('user-a');
  preview.startLabPreview('ProductionLab', 'Pre-Production');
  const a = store.projectStore();
  assert.equal(store.projectStore(), a, "stable within one person's session");
  carry.noteSessionIdentity('user-b'); // a change of account drops held work and bumps the epoch
  assert.notEqual(store.projectStore(), a, "user B never reads user A's preview overlay");
  preview.endLabPreview();
  carry.__resetSessionCarryForTests();
});

test('R2 · Room Design LOAD asks before replacing the design on screen', () => {
  const src = read('src/screens/lab/roomdesign/modules/modReview.tsx');
  assert.ok(
    src.includes(
      '<TrayButton label="LOAD" tint="dim" onPress={() => confirmDialog(\'Load saved design?\', `Replace the design on screen with "${d.name}". Save your current design first if you want to keep it.`, \'LOAD\', () => loadSaved(d.id))} />',
    ),
  );
  assert.ok(!src.includes('onPress={() => loadSaved(d.id)}'), 'no one-tap LOAD left');
});

test('R3 · Connector Select end screen says "bust", like the page pill', () => {
  const src = read('src/screens/lab/connectorselect/ConnectorSelectLabScreen.tsx');
  assert.ok(src.includes("14: 'Still to do: bust all 9 myths.',"));
  assert.ok(!/settle all 9 myths/i.test(src));
  assert.ok(read('src/screens/lab/connectorselect/pagesD.tsx').includes("label: 'Bust all 9 myths'"));
});

test('Shared hearing warning (Cancel = no tone): Foundations counts a play only on OK', () => {
  const pg = read('src/screens/lab/foundations/FoundationsPlaygroundScreen.tsx');
  assert.match(pg, /playWithHearingWarning\(\(\) => \{\n\s+setEverPlayed\(true\);\n\s+void start\(\);\n\s+\}\);/);
  assert.equal(pg.match(/setEverPlayed\(true\)/g)?.length, 1, 'no "played" before the warning is answered');
  // The course keeps no latch or state before the warning: PLAY's onPlay runs on OK only.
  const course = read('src/screens/lab/foundations/FoundationsCourseScreen.tsx');
  assert.match(course, /if \(opts\?\.drivesLevel\) \{\n(?:\s*\/\/[^\n]*\n)*\s+playWithHearingWarning\(onPlay\);\n\s+return;\n\s+\}/);
});
