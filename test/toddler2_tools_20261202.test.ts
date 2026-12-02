/**
 * Toddler run PASS 2 — area 8 tools (2026-12-02). Pins for the pass-2 fixes.
 * Source-reading test: line endings normalised (Windows checkouts are CRLF).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('share-sheet migration: the two tools share sites open through lib/shareSheet', () => {
  for (const p of ['src/screens/tools/ExposureMonitorScreen.tsx', 'src/screens/tools/MeasurementLibraryScreen.tsx']) {
    const src = read(p);
    assert.doesNotMatch(src, /Share\.share\(/, `${p} still calls Share.share`);
    assert.match(src, /import \{ shareText \} from '\.\.\/\.\.\/lib\/shareSheet';/, `${p} must import shareText`);
    assert.match(src, /shareText\(\{/, `${p} must share through shareText`);
  }
});

test('F2: no tools comment still calls the colour wheel / full screen member-gated', () => {
  for (const p of ['src/screens/tools/RtaScreen.tsx', 'src/screens/tools/WaveformScreen.tsx', 'src/screens/tools/FrequencyCounterScreen.tsx']) {
    assert.doesNotMatch(read(p), /member-gated/i, p);
  }
  assert.doesNotMatch(read('src/screens/tools/WaveformScreen.tsx'), /non-members get the membership popup/);
});

test('useToolAutoStart: a background resume never starts the mic behind a pushed screen', () => {
  const src = read('src/features/tools/engine/useDspEngine.ts');
  assert.match(src, /const focusedRef = useRef\(focused\);\n\s*focusedRef\.current = focused;/);
  assert.match(
    src,
    /s === 'active' && releasedForBg\.current\) \{\n\s*releasedForBg\.current = false;[\s\S]*?if \(!focusedRef\.current\) \{\n\s*resumeOnFocus\.current = true;\n\s*return;\n\s*\}\n\s*startRef\.current\(\);/,
  );
});

test('MultiMeter: a background resume never starts the mic behind a pushed screen', () => {
  const src = read('src/screens/tools/MultiMeterScreen.tsx');
  assert.match(
    src,
    /s === 'active' && releasedForBgRef\.current\) \{\n\s*releasedForBgRef\.current = false;[\s\S]*?if \(!isFocusedRef\.current\) \{\n\s*resumeOnFocusRef\.current = true;\n\s*return;\n\s*\}\n\s*onStartRef\.current\(\);/,
  );
  // …and it resumes once the screen is in front again.
  assert.match(src, /if \(isFocused && resumeOnFocusRef\.current\) \{\n\s*resumeOnFocusRef\.current = false;\n\s*onStartRef\.current\(\);/);
});

test('ToolInfo: the /tools/hzcounter deep link has an OPEN TOOL into the Frequency Counter', () => {
  const src = read('src/screens/tools/ToolInfoScreen.tsx');
  const map = src.match(/const OPEN_TOOL_ROUTE[^{]*\{([\s\S]*?)\};/);
  assert.ok(map, 'OPEN_TOOL_ROUTE not found');
  assert.match(map![1], /hzcounter: 'FrequencyCounter'/);
  // Every key the deep-link filter sends to ToolInfo has an OPEN TOOL route.
  const links = read('src/navigation/linkPaths.ts');
  const keys = JSON.parse(links.match(/TOOL_INFO_KEYS = (\[[^\]]*\])/)![1].replace(/'/g, '"')) as string[];
  for (const k of keys) assert.match(map![1], new RegExp(`\\b${k}: '`), `ToolInfo('${k}') has no OPEN TOOL`);
});

test('Tools hub: an engine stuck on error retries once per return, through the SILENT permission read (never a prompt)', () => {
  const src = read('src/screens/tools/hubPreviewEngine.ts');
  const at = src.indexOf("if (!(isFocused && appActive && (state === 'denied' || state === 'error'))) return undefined;");
  assert.ok(at > 0, 'error must share the denied silent re-check');
  const body = src.slice(at, src.indexOf('}, [isFocused, appActive]);', at) + 30);
  assert.match(body, /\}, \[isFocused, appActive\]\);/); // not [state] — a fresh error never loops
  assert.match(body, /PermissionsAndroid\.check\(/);
  assert.doesNotMatch(body, /PermissionsAndroid\.request|requestRecordingPermissionsAsync/);
  // checker 2026-12-02: no separate blind-start effect for 'error'
  assert.doesNotMatch(src, /state === 'error'\)\) return undefined;\s*const t = setTimeout\(\(\) => void start\(\)/);
  assert.equal((src.match(/void start\(\)/g) ?? []).length, 1);
});

test('RTA: the dock SAVE key is disabled on the same verdict onSaveTrace refuses (carry-in X1)', () => {
  const src = read('src/screens/tools/RtaScreen.tsx');
  assert.match(read('src/screens/lab/rack/rackTypes.ts'), /disabled\?: boolean;/);
  const key = src.slice(src.indexOf("id: 'save',"), src.indexOf("id: 'save',") + 700);
  assert.match(key, /disabled: !\(state === 'running' && frameIsLive\(frames\.meter\) && frames\.bands != null && frames\.bands\.centers\.length > 0\)/);
  // …the same guard the handler returns on.
  assert.match(src, /if \(state !== 'running' \|\| !frameIsLive\(frames\.meter\) \|\| bands == null \|\| bands\.centers\.length === 0\) return;/);
});
