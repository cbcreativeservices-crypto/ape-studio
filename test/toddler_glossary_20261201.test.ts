/**
 * Toddler bug-test PASS 1, area glossary (2026-12-01 night). One pin per fix.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const SRC = read('src/screens/glossary/GlossaryScreen.tsx');

describe('toddler P1 glossary 2026-12-01', () => {
  it('the non-member offline offer counts every searchable name and says "this device"', () => {
    // The offer to a non-member used the CARD count (offlineStats.terms) while
    // every other total counts headwords + "Also called" (owner 2026-11-27), and
    // its "this\n phone" was split over two lines, so the 2026-11-21 sweep missed it.
    const at = SRC.indexOf('Academy members can save all');
    assert.ok(at > 0);
    const line = SRC.slice(at, at + 200);
    assert.match(line, /Math\.max\(searchableTotal, offlineStats\.terms\)/);
    assert.doesNotMatch(line, /phone/);
    assert.match(line, /terms to this\s+device/);
  });

  it('no learner-facing "this phone" remains in the Glossary screen, across a line break too', () => {
    // Comments are allowed; strip them before looking.
    const code = SRC.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    assert.doesNotMatch(code, /this\s+phone/i);
  });

  it('the corpus pages over a UNIQUE order (term, then id), so no card can fall between two pages', () => {
    const f = read('src/features/glossary/corpusFetch.ts');
    const at = f.indexOf("select('id, term, achievement_id, also_called')");
    const chain = f.slice(at, f.indexOf('.range(from, from + PAGE - 1)', at));
    assert.match(chain, /\.order\('term'\)[\s\S]*\.order\('id'\)/);
  });

  it('the card popup definition carries the calculator Σ like the list row, guarded against the tap-to-go-back body', () => {
    const at = SRC.indexOf('style={styles.cardPopupDef}');
    assert.ok(at > 0);
    const popup = SRC.slice(at, at + 700);
    assert.match(popup, /onOpenCalc=\{popupOpenCalc\}/);
    // The popup's TermDetails uses the same guarded opener.
    const details = SRC.slice(at, SRC.indexOf('Couldn’t load details — tap to retry', at));
    assert.match(details, /onOpenCalc=\{popupOpenCalc\}/);
    // …which marks the tap like a term link does, and clears itself.
    const fn = SRC.slice(SRC.indexOf('const popupOpenCalc = useCallback('), SRC.indexOf('const popupOpenCalc = useCallback(') + 400);
    assert.match(fn, /suppressBack\.current = true;/);
    assert.match(fn, /suppressBack\.current = false;/);
    assert.match(fn, /onOpenCalc\(workspaceId\)/);
  });
});
