/**
 * THE "BLACK BOXES" (owner 2026-12-08, Compression guide; his choices after the explanation):
 *  - Step 4, MAKEUP "nearly black": an unused key was dimmed twice (the dock's own fade AND the guide's grey
 *    layer). Now ONCE: while the guide draws its grey layer (everywhere but Low-Light) the dock adds none.
 *  - Step 6, an empty SOURCE box: the row of settings left open from step 4 stood over the step, its choices
 *    under the guide card. Now a step that never names an open row closes it once, as the step starts.
 * (The HARD KNEE card's black RATIO is the owner's own 2026-12-05 ruling, TourCard.hide; unchanged.)
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

const WF = await import('../src/features/lab/walkthrough/walkFocus.ts');
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const host = read('src/features/lab/walkthrough/WalkthroughHost.tsx');
const rack = read('src/screens/lab/rack/RackUnit.tsx');

describe('an unused key is dimmed once', () => {
  it('under the grey layer the dock adds no fade; without it (Low-Light) the dock fade is the only one', () => {
    WF.setWalkFocus(true, ['thresh'], true);
    assert.equal(WF.walkDims(WF.getWalkFocus(), 'makeup'), false);
    WF.setWalkFocus(true, ['thresh'], false);
    assert.equal(WF.walkDims(WF.getWalkFocus(), 'makeup'), true);
    assert.equal(WF.walkDims(WF.getWalkFocus(), 'thresh'), false, 'a lit key keeps its normal look');
    WF.setWalkFocus(false);
    assert.equal(WF.walkDims(WF.getWalkFocus(), 'makeup'), false, 'no walk, no fade');
  });

  it('the host says the dock is veiled whenever it is not Low-Light', () => {
    assert.match(host, /setWalkFocus\(true, focusKeys\(resolved, \[\.\.\.anchors, \.\.\.tapList\]\), !lowLight\);/);
  });
});

describe('a step closes a row of settings it never names', () => {
  it('the close request reaches the rack, by name', () => {
    const got: string[] = [];
    const off = WF.onRackTrayCloseRequest((n: string) => got.push(n));
    WF.requestRackTrayClose('source');
    off();
    WF.requestRackTrayClose('speed');
    assert.deepEqual(got, ['source']);
  });

  it('the rack closes only the tray still open under that name', () => {
    assert.match(rack, /onRackTrayCloseRequest\(\(name\) => \{\n\s*if \(name === openAnchorRef\.current\) trayCloser\.current\(\);/);
    assert.match(rack, /trayCloser\.current = closeTray;/);
  });

  it('the host asks once per step, at its start, only for a tray the step does not own', () => {
    const at = host.indexOf('A STEP SHOWS ONLY WHAT IT USES');
    assert.ok(at > 0);
    const body = host.slice(at, at + 1200);
    assert.match(body, /view\.kind !== 'do' && view\.kind !== 'listen'/);
    assert.match(body, /if \(trayCheckedFor\.current === key\) return;/);
    // Ownership without `state`: a step's keep counts even when it already holds.
    assert.match(body, /!ownTray\(walk, view, trayOpen, \[\.\.\.tapList, \.\.\.keepNames\.map\(\(n\) => `key:\$\{n\}` as AnchorId\)\]\)\) requestRackTrayClose\(trayOpen\)/);
    assert.match(body, /\}, \[shown, view\?\.kind, view\?\.at\]\);/);
  });
});
