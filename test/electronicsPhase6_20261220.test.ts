/**
 * Electronics Workbench, Phase 6 (owner's go 2026-12-20, must-do D89; owner's answers E1, E23,
 * E2/E4–E22, review HOLDs 1–7, N16/N17, E16: docs/labs/electronics-workbench/DECISIONS.md).
 *
 * JS only, behind the lab's OWN hidden switch (src/screens/lab/electronicsBenchGate.ts), OFF:
 *   · an OPTIONAL members-only Training lab, first under Audio Electronics (E1);
 *   · route ElectronicsWorkbenchLab (MemberGated, guides on), deep link labs/electronics-workbench;
 *   · credit tr_electronics_bench, P12's key (E23), once every page is done (labDoneKey);
 *     no credential requires it (no requirement rows);
 *   · glossary popup on HOLD; exposure-checked like every *Lab route.
 * This process is the STORE state (`__DEV__` false, no preview switch): the row and the path entry are
 * ABSENT. A second process with EXPO_PUBLIC_ELECTRONICS_BENCH_PREVIEW=1 shows them.
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire, registerHooks } from 'node:module';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = join(import.meta.dirname, '..');
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
/** Source with comments stripped. */
const code = (p: string) => read(p).replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

registerHooks({
  resolve(spec, ctx, next) {
    if (spec.startsWith('.') && !/\.[cm]?[jt]sx?$|\.json$/.test(spec) && ctx.parentURL) {
      for (const ext of ['.ts', '.tsx']) {
        const c = new URL(spec + ext, ctx.parentURL);
        if (existsSync(fileURLToPath(c))) return { url: c.href, shortCircuit: true };
      }
    }
    return next(spec, ctx);
  },
});

// ── the STORE state: no dev flag, no preview switch ─────────────────────────
const g = globalThis as Record<string, unknown>;
g.__DEV__ = false;
delete process.env.EXPO_PUBLIC_ELECTRONICS_BENCH_PREVIEW;
g.require = createRequire(join(ROOT, 'src/screens/lab/labCatalog.ts'));

const GATE = await import('../src/screens/lab/electronicsBenchGate.ts');
const CAT = await import('../src/screens/lab/labCatalog.ts');
const PATH = await import('../src/screens/lab/learningPath.ts');
const KEYS = await import('../src/features/lab/trainingLabKeys.ts');
const KEYCAT = await import('../src/data/labKeyCatalog.ts');
const REQS = await import('../src/data/labRequirements.ts');
const UNITS = await import('../src/screens/lab/electronics/units.ts');
const TERMS = await import('../src/features/intro/labTermIntroData.ts');
const END = await import('../src/features/lab/labEndContent.ts');

const ROUTE = 'ElectronicsWorkbenchLab';
const NAME = 'Electronics Workbench';
const KEY = 'tr_electronics_bench';
const SCREEN = 'src/screens/lab/electronics/ElectronicsWorkbenchLabScreen.tsx';

type Shown = {
  visible: boolean;
  electronics: { name: string; route: string; member?: boolean; tileBlurb?: string }[];
  path: string[];
  gaps: { unplaced: string[]; absent: string[]; repeated: string[] };
  member: boolean;
  routeName: string | null;
};

/** The same reads in a second process with the preview switch on (the catalog is built once, at import). */
function readShown(): Shown {
  const script = `
    import { existsSync } from 'node:fs';
    import { createRequire, registerHooks } from 'node:module';
    import { fileURLToPath } from 'node:url';
    registerHooks({
      resolve(spec, ctx, next) {
        if (spec.startsWith('.') && !/\\.[cm]?[jt]sx?$|\\.json$/.test(spec) && ctx.parentURL) {
          for (const ext of ['.ts', '.tsx']) {
            const c = new URL(spec + ext, ctx.parentURL);
            if (existsSync(fileURLToPath(c))) return { url: c.href, shortCircuit: true };
          }
        }
        return next(spec, ctx);
      },
    });
    globalThis.__DEV__ = false;
    globalThis.require = createRequire(process.cwd() + '/src/screens/lab/labCatalog.ts');
    const CAT = await import('./src/screens/lab/labCatalog.ts');
    const PATH = await import('./src/screens/lab/learningPath.ts');
    const cat = CAT.LAB_CATEGORIES.find((c) => c.id === 'electronics');
    process.stdout.write(JSON.stringify({
      visible: CAT.electronicsBenchVisible(),
      electronics: CAT.categoryEntries(cat).map((l) => ({ name: l.name, route: l.route, member: l.member, tileBlurb: l.tileBlurb })),
      path: PATH.learningPathLeaves('training').map((l) => l.name),
      gaps: PATH.learningPathGaps('training'),
      member: CAT.isMemberOnlyLabRoute('${ROUTE}'),
      routeName: CAT.labRouteName('${ROUTE}') ?? null,
    }));
  `;
  const out = spawnSync(process.execPath, ['--input-type=module', '-e', script], {
    cwd: ROOT,
    env: { ...process.env, EXPO_PUBLIC_ELECTRONICS_BENCH_PREVIEW: '1', EXPO_PUBLIC_SAFETY_ELECTRICAL_PREVIEW: '' },
    encoding: 'utf8',
  });
  assert.equal(out.status, 0, out.stderr);
  return JSON.parse(out.stdout) as Shown;
}
const SHOWN = readShown();

describe('1. the hidden switch: its own file, its own variable, OFF', () => {
  it('ELECTRONICS_BENCH_PUBLIC is false, and the gate reads only it, __DEV__ and its own preview variable', () => {
    assert.equal(GATE.ELECTRONICS_BENCH_PUBLIC, false);
    const src = read('src/screens/lab/electronicsBenchGate.ts');
    assert.doesNotMatch(code('src/screens/lab/electronicsBenchGate.ts'), /^\s*import\s/m, 'no imports: any reader can load it');
    assert.match(src, /export function electronicsBenchVisible\(\): boolean \{\s*return \(\s*ELECTRONICS_BENCH_PUBLIC \|\|\s*\(typeof __DEV__ !== 'undefined' && __DEV__\) \|\|\s*process\.env\.EXPO_PUBLIC_ELECTRONICS_BENCH_PREVIEW === '1'\s*\);\s*\}/);
    assert.doesNotMatch(code('src/screens/lab/electronicsBenchGate.ts'), /SAFETY_ELECTRICAL|MIKING_PREVIEW/, 'no other preview variable can show it');
  });
  it('the store state: the switch is off, and dev or its own preview variable turns it on', () => {
    assert.equal(GATE.electronicsBenchVisible(), false);
    g.__DEV__ = true;
    assert.equal(GATE.electronicsBenchVisible(), true);
    g.__DEV__ = false;
    process.env.EXPO_PUBLIC_SAFETY_ELECTRICAL_PREVIEW = '1';
    assert.equal(GATE.electronicsBenchVisible(), false, 'the Safety & Electrical preview never shows this lab');
    delete process.env.EXPO_PUBLIC_SAFETY_ELECTRICAL_PREVIEW;
    process.env.EXPO_PUBLIC_ELECTRONICS_BENCH_PREVIEW = '1';
    assert.equal(GATE.electronicsBenchVisible(), true);
    delete process.env.EXPO_PUBLIC_ELECTRONICS_BENCH_PREVIEW;
  });
});

describe('2. the Labs menu and the learning path', () => {
  it('store state: no row, no path entry, and the Audio Electronics subject is exactly what it was', () => {
    const cat = CAT.LAB_CATEGORIES.find((c) => c.id === 'electronics')!;
    assert.deepEqual(CAT.categoryEntries(cat).map((l) => l.name), ['Vacuum Tube Fundamentals', 'Amplifier Principles Lab']);
    assert.equal(CAT.LAB_CATEGORIES.flatMap((c) => CAT.categoryEntries(c)).filter((l) => l.route === ROUTE).length, 0);
    assert.ok(!PATH.learningPathLeaves('training').some((l) => l.name === NAME));
    const gaps = PATH.learningPathGaps('training');
    assert.deepEqual(gaps.unplaced, []);
    assert.deepEqual(gaps.repeated, []);
  });
  it('preview state: one row, FIRST under Audio Electronics, members only, plain glass tile (E18)', () => {
    assert.equal(SHOWN.visible, true);
    assert.deepEqual(SHOWN.electronics.map((l) => l.name), [NAME, 'Vacuum Tube Fundamentals', 'Amplifier Principles Lab']);
    const row = SHOWN.electronics[0];
    assert.equal(row.route, ROUTE);
    assert.equal(row.member, true);
    assert.ok(row.tileBlurb && row.tileBlurb.length <= 60, 'a short tile line');
    assert.equal(SHOWN.member, true);
    assert.equal(SHOWN.routeName, NAME);
    assert.doesNotMatch(read('src/screens/lab/labTileArt.ts'), /'Electronics Workbench'/, 'no tile art until the owner supplies an image (E18)');
  });
  it('preview state: on the path once, first of stage 12 (before the tube and amplifier labs), no gaps', () => {
    const i = SHOWN.path.indexOf(NAME);
    assert.ok(i >= 0);
    assert.equal(SHOWN.path.filter((n) => n === NAME).length, 1);
    assert.equal(SHOWN.path[i + 1], 'Vacuum Tube Fundamentals');
    assert.deepEqual(SHOWN.gaps, { unplaced: [], absent: SHOWN.gaps.absent, repeated: [] });
    assert.ok(!SHOWN.gaps.absent.includes(NAME));
  });
  it('store state: the route is STILL members-only and named, so its deep link never opens it unlocked', () => {
    assert.equal(CAT.isMemberOnlyLabRoute(ROUTE), true);
    assert.equal(CAT.labRouteName(ROUTE), NAME);
  });
  it('the row is built only inside the switch (source)', () => {
    assert.match(code('src/screens/lab/labCatalog.ts'), /\.\.\.\(electronicsBenchVisible\(\)\s*\? \[\{ name: 'Electronics Workbench', [^\n]*route: 'ElectronicsWorkbenchLab' as const, member: true,[^\n]*\}\]\s*: \[\]\),/);
  });
});

describe('3. the route: members only, guides on, a deep link, exposure-checked, popup on HOLD', () => {
  it('gated in the navigator and typed', () => {
    const nav = read('src/navigation/RootNavigator.tsx');
    assert.ok(nav.includes(`${ROUTE}: lazyScreen(() => withMembershipPreview(require('../screens/lab/electronics/ElectronicsWorkbenchLabScreen').ElectronicsWorkbenchLabRoute)),`));
    assert.ok(nav.includes(`<Stack.Screen name="${ROUTE}" getComponent={MemberGated.${ROUTE}} />`));
    assert.match(read('src/navigation/types.ts'), new RegExp(`\\n  ${ROUTE}: undefined;`));
    assert.match(read('src/navigation/linking.ts'), new RegExp(`\\n      ${ROUTE}: 'labs/electronics-workbench',`));
  });
  it('the route mounts the lab with each lesson\'s guide ON; the harness keeps both previews', () => {
    assert.match(code(SCREEN), /export function ElectronicsWorkbenchLabRoute\(\) \{\s*return <ElectronicsWorkbenchLabScreen guidePreview \/>;\s*\}/);
    const prev = read('src/dev/webPreviews.tsx');
    assert.match(prev, /ElectronicsWorkbenchLab: ElectronicsWorkbenchLabScreen as ComponentType,/);
    assert.match(prev, /ElectronicsWorkbenchLabGuide: ElectronicsWorkbenchLabGuide as ComponentType,/);
  });
  it('exposure-checked like every *Lab route; the glossary popup is on HOLD, so nothing shows', () => {
    assert.match(read('src/features/audio/ExposureCheckin.tsx'), new RegExp(`'${ROUTE}'`));
    assert.equal(TERMS.LAB_TERM_ENTRIES[ROUTE]?.status, 'hold');
  });
});

describe('3b. the end screen: a recap, a next lab, and Game Audio names this lab only while it shows', () => {
  it('the lab has its recap and points at the tube lab, under the id its PagedLab passes', () => {
    assert.match(code(SCREEN), /export const ELECTRONICS_PAGED_ID = 'electronics-workbench';/);
    const c = END.labEndContentFor('electronics-workbench');
    assert.equal(c.recap?.length, 5);
    assert.equal(c.next?.route, 'TubeLab');
  });
  it('hidden: Game Audio points at the tube lab; shown: at the Electronics Workbench', () => {
    assert.equal(END.labEndContentFor('game-audio').next?.route, 'TubeLab');
    const hiddenRecap = END.labEndContentFor('game-audio').recap;
    process.env.EXPO_PUBLIC_ELECTRONICS_BENCH_PREVIEW = '1';
    try {
      assert.equal(END.labEndContentFor('game-audio').next?.route, ROUTE);
      assert.equal(END.labEndContentFor('game-audio').recap, hiddenRecap);
      assert.equal(END.labEndContentFor('connector-select', true).next?.route, 'ProAudioSafetyLab', 'the Safety answer is unchanged');
    } finally {
      delete process.env.EXPO_PUBLIC_ELECTRONICS_BENCH_PREVIEW;
    }
  });
});

describe('4. the credit: tr_electronics_bench once every page is done, required by nobody', () => {
  it('the Training key, its name, and the lab\'s own constant agree', () => {
    assert.deepEqual(KEYS.trainingLabByRoute(ROUTE), { route: ROUTE, key: KEY, completion: 'all-modules' });
    assert.equal(KEYS.trainingKeyFor(ROUTE), KEY);
    assert.equal(KEYS.TRAINING_LABS.filter((l) => l.key === KEY).length, 1);
    assert.equal(UNITS.ELECTRONICS_LAB_KEY, KEY);
    assert.deepEqual(KEYCAT.describeLabKey(KEY), { key: KEY, name: NAME, area: 'training', route: ROUTE });
    assert.ok(!KEYS.TRAINING_LABS.some((l) => l.key === 'tr_electronics_workbench'), 'the old working key is gone');
  });
  it('PagedLab reports it once every page is done', () => {
    assert.match(code(SCREEN), /labDoneKey=\{trainingKeyFor\('ElectronicsWorkbenchLab'\)\}/);
    assert.doesNotMatch(code(SCREEN), /optionalPage=/, 'every page counts');
  });
  it('no credential requires it (an optional lab, E1); a requirement row is a separate owner decision', () => {
    for (const [slug, reqs] of Object.entries(REQS.LAB_REQUIREMENTS_BY_SLUG)) {
      assert.ok(!(reqs as { key: string }[]).some((r) => r.key === KEY), `${slug} must not require ${KEY}`);
    }
  });
  it('the generated seed lists its labs row and says not to run it for this key', () => {
    const seed = read('docs/APE_LAB_CERT_REQUIREMENTS_SEED_2026_10_13.sql');
    assert.ok(seed.includes(`('${KEY}', '${NAME}', 'training')`));
    assert.match(seed, /2026-12-20 \[MD:D89\]: this file now also lists tr_electronics_bench .*\n.*Do NOT run this seed for it/);
  });
});
