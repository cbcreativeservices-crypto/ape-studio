/**
 * Pass-1 redo (2026-12-14), the lead's own fixes, found by using the two labs
 * at 375 x 812 the way a student would.
 *
 *  1. Safety Inspector: a part that opens away from the finger is brought into
 *     view (a plan tap opened the sheet a screen and a half down; RETRY MISSED
 *     ITEMS and START AGAIN left the page at its end).
 *  2. Drawing words that ran into a mark are clear of it (Lesson 11 DISPLAY
 *     and the reach edge; Lesson 12 the wind row and the threshold pointer).
 *  3. A spoken control label carries one full stop, not two.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BRING_MARGIN, BRING_VISIBLE_SHARE, bringDelta } from '../src/screens/lab/kit/bringDelta.ts';

const src = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');

describe('bringDelta: how far the page scrolls to show a part', () => {
  const top = 100;
  const h = 600;
  it('a part far below the frame is brought to just under its top', () => {
    assert.equal(bringDelta(top, h, 1500, 'ifHidden'), 1500 - top - BRING_MARGIN);
  });
  it('a part above the frame is brought back down (a negative scroll)', () => {
    assert.equal(bringDelta(top, h, -300, 'ifHidden'), -300 - top - BRING_MARGIN);
  });
  it('ifHidden leaves the page alone when the part already starts in the upper part of the frame', () => {
    assert.equal(bringDelta(top, h, top, 'ifHidden'), 0);
    assert.equal(bringDelta(top, h, top + h * BRING_VISIBLE_SHARE, 'ifHidden'), 0);
    assert.notEqual(bringDelta(top, h, top + h * BRING_VISIBLE_SHARE + 2, 'ifHidden'), 0);
  });
  it('always moves the part to the top even when it is on screen, and never by less than a point', () => {
    assert.equal(bringDelta(top, h, top + 200, 'always'), 200 - BRING_MARGIN);
    assert.equal(bringDelta(top, h, top + BRING_MARGIN + 0.4, 'always'), 0);
  });
});

describe('the Safety Inspector asks the page to show what a tap opened', () => {
  const wb = src('src/screens/lab/safety/pages/InspectorWorkbench.tsx');
  it('opening an object shows its sheet; finishing shows the debrief; a retry shows the reopened sheet', () => {
    assert.match(wb, /const open = \(id: string\) => \{[\s\S]*?bringLater\(\(\) => sheetRef\.current\);\n  \};/);
    assert.match(wb, /onResult\(r\);\n    bringLater\(\(\) => debriefRef\.current, 'always'\);/);
    assert.match(wb, /setOpenId\(result\.missed\[0\]\);\n    bringLater\(\(\) => sheetRef\.current, 'always'\);/);
    assert.match(wb, /<View ref=\{sheetRef\} collapsable=\{false\}>\n\s*<InspectorSheet/);
    assert.match(wb, /<View ref=\{debriefRef\} collapsable=\{false\}>\n\s*<Anchored id=\{anchors\.debrief\}>/);
  });
  it('nothing is brought into view when the workbench mounts (the page never moves without a tap)', () => {
    // Pass 2 again (X2-007): the old pattern could never match a real effect. Three calls, each in a tap handler.
    assert.equal((wb.match(/bringLater\(/g) ?? []).length, 3, 'open, finish, retry: three calls and no other');
    assert.doesNotMatch(wb, /use(?:Layout)?Effect\(\s*\(\)\s*=>\s*\{[^}]*bringLater/);
    assert.doesNotMatch(src('src/screens/lab/kit/bringIntoView.ts'), /useLayoutEffect/);
  });
  it('START AGAIN returns to the brief on both pages', () => {
    assert.match(src('src/screens/lab/safety/pages/SafetyInspectorPage.tsx'), /setAttempt\(\(n\) => n \+ 1\);[\s\S]{0,160}bringLater\(\(\) => briefRef\.current, 'always'\);/);
    assert.match(src('src/screens/lab/safety/pages/SafetyAssessmentPage.tsx'), /startFinal\(\);[\s\S]{0,160}bringLater\(\(\) => finalRef\.current, 'always'\);/);
  });
  it('the paged shell provides the scroller and marks the scroll as its own', () => {
    const shell = src('src/screens/lab/kit/PagedLab.tsx');
    assert.match(shell, /<BringIntoViewProvider value=\{bringIntoView\}>/);
    assert.match(shell, /const go = \(y: number\) => \{\n\s*ownScrollUntilRef\.current = Date\.now\(\) \+ OWN_SCROLL_MS;\n\s*scrollRef\.current\?\.scrollTo\(\{ y: Math\.max\(0, y\), animated: !reduceMotionRef\.current \}\);/);
  });
});

describe('drawing words clear of the marks beside them', () => {
  it('Lesson 11: DISPLAY ends before the reach area’s edge at its own height', () => {
    // the geometry files import without extensions, so their numbers are read from the source
    const g = src('src/screens/lab/safety/art/b_ergo/geometry.ts');
    const reach = /export const REACH = \{ cx: ([\d.]+), cy: ([\d.]+), r: ([\d.]+) \}/.exec(g);
    const d = /\{ x: ([\d.]+), y: ([\d.]+), text: 'DISPLAY', fs: 9, color: SCREEN_BLUE, align: 'right', w: 50 \}/.exec(g);
    assert.ok(reach && d, 'REACH and a right-aligned DISPLAY label are in the geometry');
    const [cx, cy, r] = reach.slice(1).map(Number);
    const [x, y] = d.slice(1).map(Number);
    const edge = cx + Math.sqrt(r * r - (y + 5 - cy) ** 2);
    assert.ok(x < edge - 2, `DISPLAY ends at ${x}, the edge is at ${edge.toFixed(1)}`);
  });
  it('Lesson 12: the wind row’s words start above the threshold pointer (6.5 above the bar) by more than their own height', () => {
    const g = src('src/screens/lab/safety/art/b_festival/geometry.ts');
    const dy = Number(/export const WIND_WORD_DY = ([\d.]+);/.exec(g)?.[1]);
    assert.ok(dy - 6.5 >= 10, `the words start ${dy} above the bar`);
    assert.equal((g.match(/WIND\.y - WIND_WORD_DY/g) ?? []).length, 2);
    assert.doesNotMatch(g, /WIND\.y - 13/);
    assert.match(src('src/screens/lab/safety/art/b_festival/scene.tsx'), /WIND\.y - 6\.5/);
  });
  it('Lesson 13: WHO on the badge band is the readable ink, not the muted one', () => {
    assert.match(src('src/screens/lab/safety/art/b_conversation/geometry.ts'), /text: 'WHO', fs: 9, color: INK\.text,/);
  });
});

describe('spoken labels', () => {
  it('an inspector control’s label has one full stop before its kind', () => {
    assert.match(src('src/screens/lab/safety/pages/InspectorWorkbench.tsx'), /accessibilityLabel=\{sub \? `\$\{label\.replace\(\/\\\.\$\/, ''\)\}\. \$\{sub\}` : label\}/);
  });
});

describe('site plan words clear of the lines beside them', () => {
  const g = src('src/screens/lab/safety/art/d_scene/geometry.ts');
  it('Outdoor Festival: STAGE is under the stage (its bottom edge is at 156), not on the roof frame', () => {
    assert.match(g, /x: 160, y: 96, w: 92, h: 60, fill: '#1d1a14', stroke: '#cfb46a', key: 0, obj: 'roofstage'/);
    assert.match(g, /lab\(166, 159, 'STAGE'\)/);
  });
  it('Touring: DOCK is inside the building, left of the dock edge (x 290), above the walking lane (y 190)', () => {
    assert.match(g, /x: 150, y: 190, w: 136, h: 22, fill: '#141a14', stroke: '#5bff85', dash: true, key: 1, obj: 'lane'/);
    assert.match(g, /lab\(260, 152, 'DOCK', 26\)/);
  });
});

describe('the independent checker’s two small finds', () => {
  it('CHK-3: a control that ends in a quoted full stop loses that stop before "(pending qualified confirmation)."', async () => {
    const { fitLine } = await import('../src/screens/lab/safety/engine/inspection.ts');
    assert.equal(fitLine({ text: 'Take the cord out of service and tag it “Do not use.”', needsAuthorized: true }), 'Take the cord out of service and tag it “Do not use” (pending qualified confirmation).');
    assert.equal(fitLine({ text: 'Hold work below.', needsAuthorized: true }), 'Hold work below (pending qualified confirmation).');
    assert.equal(fitLine({ text: 'Hold work below.' }), 'Hold work below.');
  });
  it('CHK-2: a stop during the audio-mode wait ends the LISTEN press before the clip wait', () => {
    assert.match(src('src/screens/lab/grounding/audio/humPlayer.ts'), /await settleMode\(\);\n[^\n]*\n\s*if \(!current\(\)\) throw new Error\('superseded'\);\n[^\n]*\n\s*const clip = await clipWait\.wait\(/);
  });
});
