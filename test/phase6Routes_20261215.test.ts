/**
 * Phase 6, step 1 (owner's go 2026-12-15, must-do D89): Grounding & Electrical
 * Fundamentals and Professional Audio Safety each get a typed, registered,
 * deep-linked route, so the dev build on a phone can open them.
 *
 * Step 1 was the route ONLY, and this file then also pinned "no Labs-menu
 * row, no credit key, no learning-path row yet". Steps 2 to 11 landed the same
 * day (fixer P6): those three pins are TURNED AROUND below, and the full pins
 * of the menu, the hidden-until-approved switch, the credit and the seeds are
 * in test/answers1215_P6_20261215.test.ts.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');

const TYPES = read('src/navigation/types.ts');
const NAV = read('src/navigation/RootNavigator.tsx');
const LINKING = read('src/navigation/linking.ts');

const LABS = [
  {
    route: 'GroundingElectricalLab',
    path: 'labs/grounding-electrical',
    file: 'src/screens/lab/grounding/GroundingElectricalLabScreen.tsx',
    requirePath: '../screens/lab/grounding/GroundingElectricalLabScreen',
    routeComponent: 'GroundingElectricalLabRoute',
    screen: 'GroundingElectricalLabScreen',
    key: 'af_grounding_electrical',
  },
  {
    route: 'ProAudioSafetyLab',
    path: 'labs/pro-audio-safety',
    file: 'src/screens/lab/safety/SafetyLabScreen.tsx',
    requirePath: '../screens/lab/safety/SafetyLabScreen',
    routeComponent: 'ProAudioSafetyLabRoute',
    screen: 'SafetyLabScreen',
    key: 'af_pro_audio_safety',
  },
] as const;

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

/** The body of one `const <name> = { … };` registry in RootNavigator. */
function registry(name: string): string {
  const start = NAV.indexOf(`const ${name} = {`);
  assert.ok(start >= 0, `registry ${name} exists`);
  const end = NAV.indexOf('\n} as const;', start);
  assert.ok(end > start, `registry ${name} closes`);
  return NAV.slice(start, end);
}

describe('Phase 6 step 1: both labs have a route', () => {
  for (const lab of LABS) {
    it(`${lab.route} is typed with no params`, () => {
      assert.match(TYPES, new RegExp(`\\n  ${lab.route}: undefined;\\n`));
    });

    it(`${lab.route} is registered once, Lazy (free), never MemberGated or Gated, and without the iPhone swipe-back (it has drag controls)`, () => {
      const stack = new RegExp(`<Stack\\.Screen name="${lab.route}" getComponent=\\{Lazy\\.${lab.route}\\} />`, 'g');
      assert.equal((NAV.match(stack) ?? []).length, 1, 'one Stack.Screen, from Lazy, no options={swipe}');
      assert.equal((NAV.match(new RegExp(`name="${lab.route}"`, 'g')) ?? []).length, 1, 'no second Stack.Screen');
      assert.match(
        registry('Lazy'),
        new RegExp(`\\n  ${lab.route}: lazyScreen\\(\\(\\) => withMembershipPreview\\(require\\('${esc(lab.requirePath)}'\\)\\.${lab.routeComponent}\\)\\),`),
      );
      assert.doesNotMatch(registry('MemberGated'), new RegExp(`\\b${lab.route}\\b`));
      assert.doesNotMatch(registry('Gated'), new RegExp(`\\b${lab.route}\\b`));
    });

    it(`${lab.route} is deep-linked at ${lab.path}, before the labs/:id catch-all`, () => {
      const at = LINKING.indexOf(`${lab.route}: '${lab.path}',`);
      const catchAll = LINKING.indexOf("LabCategory: 'labs/:id'");
      assert.ok(at >= 0, 'the link exists');
      assert.ok(catchAll >= 0, 'the catch-all exists');
      assert.ok(at < catchAll, 'a later labs/:id would swallow the link');
      assert.equal(LINKING.split(`'${lab.path}'`).length - 1, 1, 'the path is used once');
    });

    it(`${lab.routeComponent} renders the lab with each page's guide on, and adds nothing else`, () => {
      const S = read(lab.file);
      assert.match(S, new RegExp(`export function ${lab.routeComponent}\\(\\) \\{\\n  return <${lab.screen} guidePreview />;\\n\\}`));
      // The lab screen itself still defaults to the plain pages (the dev harness's plain alias);
      // the real app only ever mounts the route component, so its guides are always on.
      assert.match(S, new RegExp(`export function ${lab.screen}\\(\\{ guidePreview = false \\}`));
    });
  }
});

describe('Phase 6 steps 2 to 7 landed (the three "not yet" pins of step 1, turned around 2026-12-15)', () => {
  const CATALOG = read('src/screens/lab/labCatalog.ts');
  const COMPLETION = read('src/features/lab/labCompletion.ts');
  const PATH = read('src/screens/lab/learningPath.ts');
  const MENU_NAME: Record<string, string> = { GroundingElectricalLab: 'Grounding & Electrical Fundamentals', ProAudioSafetyLab: 'Pro Audio Safety Lab' };
  const UNITS: Record<string, string> = { GroundingElectricalLab: 'GROUNDING_CREDIT_UNITS', ProAudioSafetyLab: 'SAFETY_CREDIT_UNITS' };
  for (const lab of LABS) {
    it(`${lab.route}: ONE Labs-menu row, with its credit key, inside the hidden-until-approved switch`, () => {
      const row = new RegExp(`\\{ name: '${esc(MENU_NAME[lab.route])}', blurb: '[^']+', route: '${lab.route}' as const, key: '${lab.key}' \\}`, 'g');
      assert.equal((CATALOG.match(row) ?? []).length, 1);
      const gate = CATALOG.indexOf('...(safetyElectricalVisible()');
      const at = CATALOG.search(row);
      const close = CATALOG.indexOf('\n    : []),', gate);
      assert.ok(gate > 0 && at > gate && close > at, 'the row is inside the switch, so a store build has no row');
    });
    it(`${lab.route}: a credit key with a static unit list`, () => {
      assert.match(COMPLETION, new RegExp(`\\n  \\| '${lab.key}'`));
      assert.match(COMPLETION, new RegExp(`\\n  ${lab.key}: ${UNITS[lab.route]},\\n`));
      assert.match(COMPLETION, /from '\.\.\/\.\.\/screens\/lab\/(grounding|safety)\/units';/);
    });
    it(`${lab.route}: a place on the learning path, by its menu name`, () => {
      assert.match(PATH, new RegExp(`\\n  lab\\('${esc(MENU_NAME[lab.route])}'\\), // only while safetyElectricalVisible\\(\\)\\n`));
    });
  }
});
