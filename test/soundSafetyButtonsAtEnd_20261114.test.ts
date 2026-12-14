/**
 * Sound Safety warning: the two buttons appear only once the end of the
 * warning has been reached (owner 2026-11-14, iPhone screenshot: "do not show
 * the I UNDERSTAND / KEEP SOUND OFF area until the user scrolls all the way
 * down to the bottom").
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

const src = readFileSync(new URL('../src/features/audio/SoundSafetyWarning.tsx', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

// The pure end test, copied by value from the component (no RN import in node).
const SLACK = Number(code.match(/export const END_SLACK_PX = (\d+);/)![1]);
const atEnd = (y: number, view: number, content: number) => y + view >= content - SLACK;

describe('Sound Safety: buttons only at the end of the warning', () => {
  it('the footer with both buttons is drawn only when showButtons is true; otherwise a scroll hint', () => {
    const footerAt = code.indexOf('{!showButtons ? (');
    assert.ok(footerAt > code.indexOf('</ScrollView>'), 'the switch sits below the scroll');
    const hintBranch = code.slice(footerAt, code.indexOf(') : (', footerAt));
    assert.match(hintBranch, /SCROLL_HINT/);
    assert.doesNotMatch(hintBranch, /onPress=\{accept\}|onPress=\{decline\}/, 'no button before the end');
    const btnBranch = code.slice(code.indexOf(') : (', footerAt));
    assert.match(btnBranch, /onPress=\{accept\}/);
    assert.match(btnBranch, /onPress=\{decline\}/);
  });
  it('reached = scrolled to the end, or the text fits without scrolling; sticky; reset per request; on at once for a screen reader', () => {
    assert.match(code, /const showButtons = reachedEnd \|\| readerOn;/);
    assert.match(code, /if \(atScrollEnd\(n\)\) \{\s*setReachedEnd\(true\);/);
    assert.match(code, /if \(reachedEnd\) return;/, 'never hidden again once shown');
    assert.match(code, /textH\.current <= boxH\.current \+ END_SLACK_PX\) setReachedEnd\(true\)/);
    assert.match(code, /useEffect\(\(\) => \{\s*setReachedEnd\(false\);\s*\}, \[openId\]\);/);
    assert.match(code, /AccessibilityInfo\.isScreenReaderEnabled\(\)/);
    assert.match(code, /onRequestClose=\{decline\}/, 'BACK still declines: the sheet never traps');
  });
  it('the end test: within the slack counts, short of it does not', () => {
    assert.equal(atEnd(1000, 500, 1500), true);
    assert.equal(atEnd(1000 - SLACK + 1, 500, 1500), true);
    assert.equal(atEnd(900, 500, 1500), false);
    assert.equal(atEnd(0, 500, 400), true, 'a warning that fits');
  });
  // Pixel walk 2026-12-13: scrolled to the last line, no buttons, only BACK
  // (an iPhone trap). The end is also checked when a drag or fling stops, and
  // when the last line is measured inside the box.
  it('the buttons cannot be missed: checked at drag/fling end and when the last line is in view', () => {
    assert.match(code, /onScrollEndDrag=\{onScroll\}/);
    assert.match(code, /onMomentumScrollEnd=\{onScroll\}/);
    assert.match(code, /lastLineBottom\.current = y \+ h;\s*checkEnd\(\);/, 'the footnote measures the last line');
    assert.match(code, /if \(lastLineShown\(scrollY\.current, boxH\.current, lastLineBottom\.current\)\) setReachedEnd\(true\);/);
    assert.match(code, /boxH\.current = e\.nativeEvent\.layout\.height;\s*checkFits\(\);\s*checkEnd\(\);/);
    // A reopened sheet starts at the top: the old scroll position never counts.
    assert.match(code, /const scrollMounted = useCallback\(\(node: ScrollView \| null\) => \{\s*scrollY\.current = 0;/);
    assert.match(code, /<ScrollView\s+ref=\{scrollMounted\}/);
    assert.match(code, /useEffect\(\(\) => \{\s*scrollY\.current = 0;\s*\}, \[openId\]\);/);
    const shown = (y: number, box: number, bottom: number) =>
      box > 0 && bottom > 0 && y + box >= bottom - SLACK;
    assert.match(code, /if \(boxH <= 0 \|\| lastLineBottom <= 0\) return false;\s*return scrollY \+ boxH >= lastLineBottom - END_SLACK_PX;/);
    assert.equal(shown(1000, 500, 1500), true);
    assert.equal(shown(800, 500, 1500), false);
    assert.equal(shown(0, 0, 1500), false, 'an unmeasured box never counts');
    assert.equal(shown(0, 500, 0), false, 'an unmeasured last line never counts');
  });
  it('the hint is plain and at least 9 pt', () => {
    assert.match(code, /export const SCROLL_HINT = 'Scroll to the end of the warning to continue ↓';/);
    assert.match(code, /scrollHint: \{[^}]*fontSize: 13/);
  });
});
