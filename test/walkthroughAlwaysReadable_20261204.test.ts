/**
 * THE WHOLE GUIDE CAN ALWAYS BE READ (owner 2026-12-04, after the Gate guide was walked at 375 x 667).
 *
 * His words: "the full guided should always be available to read.  make it scroll if necessary."
 *
 * What was seen on a short phone (375 x 667) before this: a step's DONE card showed one line of its NOTICE in a
 * slit with READ MORE under it; step 5's green DONE line was half hidden; the end card's GUIDE COMPLETE block was
 * cut at the card's edge. At 375 x 812 the same cards were whole.
 *
 * The rule, for every lab's guide (rulebook 32, its last sentences):
 *   1. A card with too little room for its fixed words hides nothing and cuts nothing: the head, the DONE line, the
 *      NOTICE and the WHY scroll in ONE window.
 *   2. That window is never a slit. While it would be under 150 pt, the next task's words join the scroll, so the
 *      window gets the card's whole height above the foot.
 *   3. A "SCROLL FOR MORE" line of its own, under the scroll, says there is more (phones hide the scroll bar).
 *      It is words, not a button: the guide never scrolls for the student (walkthroughDelayPilot, section 8).
 *      At the end its words go; its line stays, so the scroll does not resize under the finger.
 *   4. No READ MORE on such a card: every word is already in the scroll. The layout is held for the card, so the
 *      button's room cannot make the card flip between two layouts.
 *   5. The foot (Skip this step, Show me, NEXT, DONE) still never scrolls and never gives way.
 *   6. A card that has room is unchanged: a WHY that does not fit there is hidden whole behind READ MORE.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const HOST = read('src/features/lab/walkthrough/WalkthroughHost.tsx');

describe('a guide card with too little room scrolls every word (owner 2026-12-04)', () => {
  it('1. nothing folds on a squeezed card: the WHY is in the one scroll', () => {
    assert.match(HOST, /const whyFolded = hasWhy && view\.kind !== 'intro' && folded && !expanded && !squeezed;/);
    // both squeezed layouts put the top (head, DONE, NOTICE) and the WHY in the squeeze scroll
    const layouts = HOST.slice(HOST.indexOf('{squeezed && keepWords ? ('), HOST.indexOf('{ctlEl}', HOST.indexOf('{squeezed && keepWords ? (')));
    assert.equal(layouts.split('<ScrollView ref={squeezeRef}').length - 1, 2, 'two squeezed layouts, each one scroll');
    assert.equal(layouts.split('{hasScroll && !whyFolded ? scrollInner : null}').length - 1, 2);
  });

  it('2. the reading window is never a slit: under 150 pt the next task joins the scroll', () => {
    assert.match(HOST, /const SQUEEZE_WINDOW = 150;/);
    assert.match(HOST, /const keepWords = squeezed && maxHeight != null && maxHeight - \([^;]+\) >= SQUEEZE_WINDOW;/);
    const all = HOST.slice(HOST.indexOf(') : squeezed ? ('), HOST.indexOf(') : (', HOST.indexOf(') : squeezed ? (') + 10));
    assert.match(all, /\{topEl\}\s*\{hasScroll && !whyFolded \? scrollInner : null\}\s*\{wordsEl\}\s*<\/ScrollView>\s*\{moreCue\}/);
  });

  it('3. SCROLL FOR MORE: a line of its own under the scroll, words and not a button, its room stays at the end', () => {
    assert.match(HOST, /moreBelow: '▾ SCROLL FOR MORE',/);
    assert.match(HOST, /const sqOverflows = squeezed && sqViewH > 0 && sqContentH > sqViewH \+ 2;/);
    assert.match(HOST, /const sqMoreBelow = sqOverflows && sqContentH - \(sqY \+ sqViewH\) > 8;/);
    const cue = HOST.slice(HOST.indexOf('const moreCue = '), HOST.indexOf('return (', HOST.indexOf('const moreCue = ')));
    assert.match(cue, /const moreCue = sqOverflows \? \(/, 'the line is there for as long as the words overflow');
    assert.match(cue, /\{sqMoreBelow \? WALK_TEXT\.moreBelow : ' '\}/, 'at the end only its words go');
    assert.doesNotMatch(cue, /Pressable|onPress/, 'not a button');
    assert.doesNotMatch(HOST, /scrollTo\b/, 'the guide never scrolls for the student');
    // 11.5 pt: over the 9 pt floor for lab text
    assert.match(HOST, /moreBelowText: \{[^}]*fontSize: 11\.5/);
    assert.match(HOST, /moreBelow: \{[^}]*minHeight: 22[^}]*flexShrink: 0/);
    // it is measured from the scroll itself
    assert.match(HOST, /onLayout=\{onSqLayout\} onContentSizeChange=\{onSqSize\} onScroll=\{onSqScroll\}/);
  });

  it('3b. a new card starts at its top: its scroll is a new one', () => {
    assert.match(HOST, /const sqKey = `sq:\$\{view\.kind\}:\$\{view\.at\}`;/);
    assert.equal(HOST.split('style={styles.squeezeScroll} key={sqKey}').length - 1, 2);
    assert.match(HOST, /useEffect\(\(\) => \{\s*setSqY\(0\);\s*\}, \[view\.at, view\.kind\]\);/);
  });

  it('4. no READ MORE on a card that scrolls, and the layout is held for the card', () => {
    assert.match(HOST, /const moreBtn = hasScroll && onToggleMore != null && \(expanded \|\| \(\(overflows \|\| folded\) && !squeezed\)\);/);
    assert.match(HOST, /const tight = !compact && maxHeight != null && fixedH > 0 && maxHeight < fixedH - 1;/);
    assert.match(HOST, /useEffect\(\(\) => \{\s*setSqHeld\(false\);\s*\}, \[view\.at, view\.kind, expanded\]\);/);
    assert.match(HOST, /useEffect\(\(\) => \{\s*if \(tight\) setSqHeld\(true\);\s*\}, \[tight, view\.at, view\.kind, expanded\]\);/);
    assert.match(HOST, /const squeezed = tight \|\| sqHeld;/);
    // the reset comes before the hold, so a card that is tight from its first frame stays held
    assert.ok(HOST.indexOf('setSqHeld(false);') < HOST.indexOf('if (tight) setSqHeld(true);'));
    assert.doesNotMatch(HOST, /if \(squeezed && hasScroll\) setFolded\(true\);/);
  });

  it('5. the foot is outside both scrolls and comes last', () => {
    assert.match(HOST, /\)\}\s*\{ctlEl\}\s*<\/View>\s*\);\s*\}/);
    assert.match(HOST, /squeezeScroll: \{ flexShrink: 1, flexGrow: 0 \},/);
    assert.match(HOST, /squeezeBody: \{ gap: 6, paddingRight: 8 \},/, 'the words keep clear of the scroll bar');
  });

  it('6. a card that has room is unchanged: READ MORE opens a WHY that does not fit', () => {
    assert.match(HOST, /more: '▾ READ MORE',\n\s*less: '▴ SHOW LESS',/);
    assert.match(HOST, /style=\{\[styles\.bodyScroll, whyFolded \? styles\.bodyFolded : null\]\}/);
    assert.match(HOST, /if \(overflows\) setFolded\(true\);/);
  });

  it('the rulebook carries the rule with his words', () => {
    const rb = read('docs/walkthrough/CALLOUT_RULEBOOK.md');
    assert.match(rb, /32\. \*\*READ MORE opens the card\.\*\*[^\n]*nothing is hidden and nothing is cut[^\n]*SCROLL FOR MORE[^\n]*the full guided should always be available to read\. make it scroll if necessary\./);
  });
});
