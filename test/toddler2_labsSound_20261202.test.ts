/**
 * Toddler bug-test pass 2, area labsSound (2026-12-02). Each fix is pinned
 * here: behaviour where the code is pure, the source line otherwise.
 * Sources are read with CRLF normalised (Windows checkouts).
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const LAB = 'src/screens/lab';

describe('Tuning lab', () => {
  it('ch1: the UPPER readout shows the SAME snapped value the note takes (F5 rule, carry-in a)', () => {
    const s = read(`${LAB}/tuning/chapters/ch1Intervals.tsx`);
    assert.match(s, /onChange: \(p\) => setFromLane\(snapToLandmark\(p \* 1200, 9\)\),/);
    assert.match(s, /format: \(p\) => `\$\{snapToLandmark\(p \* 1200, 9\)\.toFixed\(2\)\} ¢`,/);
    assert.match(s, /formatShort: \(p\) => `\$\{Math\.round\(snapToLandmark\(p \* 1200, 9\)\)\} ¢`,/);
    assert.doesNotMatch(s, /format: \(p\) => `\$\{\(p \* 1200\)/);
  });
});

describe('Share / print sheets go through lib/shareSheet', () => {
  it('cymatics galleryExport: PRINT, PDF, SVG file and SVG text (carry-in b)', () => {
    const s = read(`${LAB}/cymatics/galleryExport.ts`);
    assert.match(s, /import \{ openSystemSheet, shareText \} from '\.\.\/\.\.\/\.\.\/lib\/shareSheet';/);
    assert.doesNotMatch(s, /from 'react-native'/);
    assert.doesNotMatch(s, /Share\.share\(/);
    assert.match(s, /await openSystemSheet\(\(\) => pr\.printAsync\(\{ html, width: w, height: h \}\)\);/);
    assert.match(s, /await openSystemSheet\(\(\) => sh\.shareAsync\(uri\.startsWith\('file:\/\/'\)/);
    assert.match(s, /await openSystemSheet\(\(\) => sh\.shareAsync\(uri, \{ mimeType: 'image\/svg\+xml'/);
    assert.match(s, /await shareText\(\{ message: svg, title: dialogTitle \}, \{ dialogTitle, subject: `\$\{name\}\.svg` \}\);/);
    // every shareAsync / printAsync call is the argument of openSystemSheet
    const bare = s.split('\n').filter((l) => /\.(shareAsync|printAsync)\(/.test(l) && !/^\s*(\*|\/\/)/.test(l) && !/openSystemSheet\(\(\) => \w+\.(shareAsync|printAsync)\(/.test(l) && !/^\s*(shareAsync|printAsync)\(/.test(l));
    assert.deepEqual(bare, []);
  });
  it('harmoExport: the Harmonograph PRINT dialog', () => {
    const s = read(`${LAB}/harmoExport.ts`);
    assert.match(s, /import \{ openSystemSheet \} from '\.\.\/\.\.\/lib\/shareSheet';/);
    assert.match(s, /await openSystemSheet\(\(\) => pr\.printAsync\(\{ uri: asFileUri\(uri\) \}\)\);/);
  });
});

describe('Meter lab first-visit view', () => {
  for (const [file, key] of [['modMeterA.tsx', 'meter-loudness'], ['modMeterB.tsx', 'meter-waterfall']] as const) {
    it(`${key}: a locked preview gets the full view and records no visit (LabShell LS-3 rule)`, () => {
      const s = read(`${LAB}/meter/modules/${file}`);
      assert.match(s, /import \{ getLabPreview \} from '\.\.\/\.\.\/\.\.\/\.\.\/features\/lab\/labPreviewStore';/);
      assert.match(s, /const \[previewAtOpen\] = useState\(\(\) => getLabPreview\(\)\.active\);/);
      assert.ok(s.includes(`useFirstLabVisit('${key}', !previewAtOpen)`));
      assert.ok(!s.includes(`useFirstLabVisit('${key}', true)`));
    });
  }
});
