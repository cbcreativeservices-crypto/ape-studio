/**
 * Owner 2026-12-01: "sliders should already be out and visible when the
 * corresponding button/call out for it is open. It should not require an
 * extra click to open up the slider." The walk host asks for the slider a
 * card or step centres on (its first 'lane:<name>' anchor); the rack binds it.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const code = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const LR = await import('../src/features/lab/walkthrough/laneRequest.ts');

test('laneOf picks the first lane anchor; requestLane reaches every listener once', () => {
  assert.equal(LR.laneOf(['key:gain', 'lane:gain', 'lane:q']), 'gain');
  assert.equal(LR.laneOf(['key:type', 'eq.graph']), null);
  const got: string[] = [];
  const off = LR.onLaneRequest((n: string) => got.push(n));
  LR.requestLane('q');
  off();
  LR.requestLane('gain');
  assert.deepEqual(got, ['q']);
});

test('wired: the host asks per card, the rack binds the fader with that walk anchor (after the finger lifts)', () => {
  const host = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
  assert.match(host, /: laneWanted;\s*if \(lane\) requestLane\(lane\);/);
  assert.match(host, /view\?\.kind === 'tour' \? laneOf\(list\(view\.card\.anchor\)\)/);
  const rack = code('src/screens/lab/rack/RackUnit.tsx');
  assert.match(rack, /const f = faders\.find\(\(x\) => x\.anchor === name\);/);
  assert.match(rack, /if \(laneActive\) pendingAutoBind\.current = f\.id;\s*else setBoundId\(f\.id\);/);
});
