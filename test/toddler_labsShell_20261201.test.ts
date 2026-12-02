/**
 * Toddler bug-test pass 1, area labsShell (2026-12-01 night). Each block pins
 * one fix; see the side-session log TODDLER_P1_labsShell.md.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');

describe('LS-1 HeaderPlayButton: a press with no touch events is never latched', () => {
  const s = read('src/screens/lab/LabShell.tsx');
  const a = s.indexOf('export function HeaderPlayButton(');
  const body = s.slice(a, s.indexOf('export function HeaderTextButton(', a));
  it('press() latches only while a touch is live', () => {
    assert.match(body, /const press = \(via: string\) => \{\n\s*if \(firedRef\.current\) return;\n\s*if \(touchLiveRef\.current\) firedRef\.current = true;/);
  });
  it('a touch marks itself live; a cancel ends it', () => {
    assert.match(body, /firedRef\.current = false;\n\s*touchLiveRef\.current = true;/);
    assert.match(body, /onTouchCancel=\{\(\) => \{\n\s*touchLiveRef\.current = false;/);
  });
  it('after the Pressable fired, the backup window re-opens the latch', () => {
    assert.match(body, /if \(firedRef\.current\) \{\n\s*firedRef\.current = false;\n\s*touchLiveRef\.current = false;\n\s*return;\n\s*\}/);
    assert.doesNotMatch(body, /if \(firedRef\.current\) return;\n\s*if \(disabled\)/);
  });
});

describe('LS-2 LabCategoryScreen (labs/:id deep link): a finished training lab shows its ✓', () => {
  const s = read('src/screens/lab/LabCategoryScreen.tsx');
  it('reads the tr_ key by route, as the lab menu tiles do', () => {
    assert.match(s, /import \{ trainingKeyFor \} from '\.\.\/\.\.\/features\/lab\/trainingLabKeys';/);
    assert.match(s, /useLabDone\(leaf\.key \?\? \(leaf\.route \? trainingKeyFor\(leaf\.route\) : ''\)\) && !dev/);
  });
});

describe('LS-3 LabShell: a locked preview never takes the first visit (the display is the bait)', () => {
  const s = read('src/screens/lab/LabShell.tsx');
  it('reads the preview once at mount and disables the LEARN-first turn for it', () => {
    assert.match(s, /import \{ getLabPreview \} from '\.\.\/\.\.\/features\/lab\/labPreviewStore';/);
    assert.match(s, /const \[previewAtOpen\] = useState\(\(\) => getLabPreview\(\)\.active\);\n\s*const firstVisit = useFirstLabVisit\(labId, !!rack && !previewAtOpen\);/);
  });
});
