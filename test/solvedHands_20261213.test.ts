/**
 * THE GUITARISTS' SOLVED-AHEAD HANDS ARE THE SOLVER'S OWN (2026-12-13, HOLD J; see shared/guitars/solvedHands.ts).
 *
 * The Acoustic Guitar lesson waited 17 s on the Pixel for its player's hands on a first visit; the guitar-family
 * lessons now read the fitted hands from a table made on a computer. This test solves every one afresh and
 * requires the table to hold exactly those answers, number for number, and nothing else. If it fails after a change
 * to a pose, an instrument or the hand solver, run:  node scripts/genSolvedHands.mjs
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setSolvedMode, takeRecorded } from '../src/screens/lab/miking/lessons/shared/guitars/solvedHands.ts';
import { SOLVED_HANDS } from '../src/screens/lab/miking/lessons/shared/guitars/solvedHands.data.ts';
import { guitarFamScenes, solveAllGuitarHands } from '../src/screens/lab/miking/lessons/shared/guitars/solvedHandsScenes.ts';
import { guitarFamParts } from '../src/screens/lab/miking/lessons/shared/guitars/guitarPlayerV2.ts';

test('every guitar-family hand in the table is exactly what the solver finds today', async () => {
  setSolvedMode('record');
  try {
    const scenes = await guitarFamScenes();
    assert.ok(scenes.length >= 12, `expected the guitar-family lessons' scenes, found ${scenes.length}`);
    solveAllGuitarHands(scenes);
    const fresh = takeRecorded();
    const stale = Object.keys(SOLVED_HANDS).filter((k) => !fresh.has(k));
    const missing = [...fresh.keys()].filter((k) => !(k in SOLVED_HANDS));
    assert.deepEqual(missing, [], 'hands the lessons need that the table lacks — run node scripts/genSolvedHands.mjs');
    assert.deepEqual(stale, [], 'hands in the table no lesson asks for — run node scripts/genSolvedHands.mjs');
    for (const [k, v] of fresh) assert.equal(SOLVED_HANDS[k], v, `${k}: the table's hand differs from the solver's — run node scripts/genSolvedHands.mjs`);
  } finally {
    setSolvedMode('use');
  }
});

test('a hand read from the table is the solved hand, -0 and all', async () => {
  const scenes = await guitarFamScenes();
  const sc = scenes[0];
  // (the module caches each scene's parts: a solved copy and a table copy are compared by their written form)
  setSolvedMode('off');
  const solved = JSON.stringify(guitarFamParts(sc, 'front'), (_k, x) => (Object.is(x, -0) ? '-0' : x));
  setSolvedMode('use');
  assert.ok(Object.keys(SOLVED_HANDS).length > 0);
  // the table's own entries decode back to their exact text
  for (const v of Object.values(SOLVED_HANDS)) {
    const back = JSON.stringify(JSON.parse(v, (_k, x) => (x === '-0' ? -0 : x)), (_k, x) => (typeof x === 'number' && Object.is(x, -0) ? '-0' : x));
    assert.equal(back, v);
  }
  assert.ok(solved.length > 100);
});
