/**
 * A page part inside a Rack Unit's reading well is lit only where the well's window shows it (2026-12-15).
 *
 * Seen by the Electronics Workbench walk WK6-B (finding 20-02) at 375 x 812, on Lesson 20 steps 1 and 11: the
 * well had been scrolled 96 to 140 pt before the pick, the DIAGNOSIS / HAZARD CHECK ring was measured where the
 * card IS (behind the display), and the DONE card, which keeps every lit spot clear, was squeezed to 148..303
 * with its NOTICE cut after one line and NEXT TASK under SCROLL FOR MORE. A `well:` part was always clipped to
 * the window; a page part with a dotted id (`ew.20.record`, `ge.10.symptom`) was not. Now the Rack Unit marks
 * its well (wellAnchors.ts InRackWell), a WalkAnchor inside it notes its id, and the walk host clips both kinds
 * the same way. Seen after the fix: Lesson 20 step 1's DONE card 8..352 (room 344 for a fixed part of 325),
 * whole; Grounding Lesson 10's WRITTEN SYMPTOM tour card unchanged (the symptom lit where it shows).
 *
 * Nothing scrolls, folds or moves: whether the guide may scroll the well to a NOTICE's part (finding 20-01) is
 * an owner question (his 2026-11-29 rule: lit "as the student left it"), not part of this change.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
/** Source with comments stripped: a name in a comment proves nothing. */
const code = (p: string) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');

const W = await import('../src/features/lab/walkthrough/wellAnchors.ts');

describe('wellAnchors: which parts live in the reading well', () => {
  it('a `well:` part always counts; a page part counts only while it is mounted inside a well', () => {
    assert.equal(W.inRackWell('well:notes'), true);
    assert.equal(W.inRackWell('ew.20.record'), false);
    const off = W.noteWellAnchor('ew.20.record');
    assert.equal(W.inRackWell('ew.20.record'), true);
    off();
    assert.equal(W.inRackWell('ew.20.record'), false);
  });

  it('the same id mounted twice (a page changing) stays noted until both are gone', () => {
    const a = W.noteWellAnchor('ge.10.symptom');
    const b = W.noteWellAnchor('ge.10.symptom');
    a();
    assert.equal(W.inRackWell('ge.10.symptom'), true);
    b();
    assert.equal(W.inRackWell('ge.10.symptom'), false);
  });
});

describe('the rack marks its well, the anchor notes itself, the host clips both kinds', () => {
  it('RackUnit wraps the well’s children in InRackWell', () => {
    const rack = code('src/screens/lab/rack/RackUnit.tsx');
    assert.match(rack, /<InRackWell\.Provider value>(?:\s*\{\})*\s*\{soundOffText \?[\s\S]*?\{typeof children === 'function' \? children\([\s\S]*?<\/InRackWell\.Provider>\s*<\/ScrollView>/);
  });

  it('WalkAnchor notes its id while inside a well', () => {
    const a = code('src/features/lab/walkthrough/WalkAnchor.tsx');
    assert.match(a, /const wellPart = useContext\(InRackWell\)/);
    assert.match(a, /useEffect\(\(\) => \(wellPart \? noteWellAnchor\(id\) : undefined\), \[id, wellPart\]\)/);
  });

  it('both clip sites of the host (lit spots and tap targets) use inRackWell, never the `well:` prefix alone', () => {
    const host = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
    assert.match(host, /\(r\.region === 'guideMe' \|\| inRackWell\(r\.region\)\) && wellR/);
    assert.match(host, /if \(inRackWell\(r\.region\) && wellR\)/);
    assert.doesNotMatch(host, /r\.region\.startsWith\('well:'\)\s*\)?\s*&&\s*wellR/);
    assert.doesNotMatch(host, /__walkDbg/);
  });
});
