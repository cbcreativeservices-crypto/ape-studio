/**
 * Owner 2026-12-08 ("Yes, fix BACK delay"): BACK from any Audio Tool took
 * 1.3-1.7 s before the screen moved. Measured on the Pixel with a JS probe:
 * the hub's focus flip landed in the SAME React update as the slide back, and
 * every tile's display rebuilt there (720-780 ms), so the slide waited.
 * Now the hub wakes when the slide has finished (transitionEnd, 500 ms
 * fallback): BACK starts in 0.03-0.38 s on the same phone.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const code = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const eng = code('src/screens/tools/hubPreviewEngine.ts');
const hook = eng.slice(eng.indexOf('export function useHubPreviewEngine'));

describe('Tools hub: BACK from a tool is not held up by the hub waking', () => {
  it('the hub reads a SETTLED focus, not useIsFocused() straight', () => {
    assert.match(hook, /const focusedNow = useIsFocused\(\);\s*const \[isFocused, setSettledFocus\] = useState\(focusedNow\);/);
    assert.equal((hook.match(/= useIsFocused\(\)/g) ?? []).length, 1, 'one raw read, inside the settle');
  });
  it('coming back, it wakes on transitionEnd or after the fallback', () => {
    assert.match(hook, /addListener\('transitionEnd', wake\)/);
    assert.match(hook, /setTimeout\(wake, HUB_WAKE_FALLBACK_MS\)/);
    assert.match(eng, /export const HUB_WAKE_FALLBACK_MS = 500;/);
  });
  it('leaving is never deferred (a pushed tool owns the mic at once)', () => {
    assert.match(hook, /if \(!focusedNow\) \{\s*setSettledFocus\(false\);\s*return undefined;\s*\}/);
  });
  it('a late wake after leaving again does nothing', () => {
    assert.match(hook, /return \(\) => \{\s*done = true;\s*off\(\);\s*clearTimeout\(t\);\s*\};/);
  });
});
