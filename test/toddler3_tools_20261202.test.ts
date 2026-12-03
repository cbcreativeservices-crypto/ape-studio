/**
 * Rulings round 2026-12-02 — area "tools" (OWNER_RULINGS_20261202.md, tools).
 * R1 Tone/Noise Generator info shows speaker/output limits, not mic limits.
 * R2 Signal Generator LEARN "warnings you will see" = the screen's warnings.
 * R3 A saved SPL log with no timeline: no chart, SHARE goes as text.
 * R4 RT60 armed panel prints the peak (the quantity the bar draws).
 * R5 Spectrogram SAVE while FROZEN stores the frozen picture's flags.
 * R6 Tools hub member block says "Checking your account…" while checking (D52).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');

/** The string literals of `const NAME = [ ... ];` / `export const NAME = [ ... ];`. */
function stringArray(src: string, name: string): string[] {
  const m = src.match(new RegExp(`const ${name} = \\[([\\s\\S]*?)\\n\\];`));
  assert.ok(m, `${name} array not found`);
  return [...m![1].matchAll(/^\s*'((?:[^'\\]|\\.)*)',\s*$/gm)].map((x) => x[1]);
}

test('R1: signal-source info page shows SPEAKER & OUTPUT LIMITS, measuring tools keep mic limits', () => {
  const info = read('src/screens/tools/ToolInfoScreen.tsx');
  assert.match(info, /tool\.signalSource \? 'SPEAKER & OUTPUT LIMITS' : 'PHONE-MICROPHONE LIMITS'/);
  assert.match(info, /<Bullets items=\{tool\.signalSource \? OUTPUT_LIMITS : MIC_LIMITS\} \/>/);
  // No unconditional mic-limits heading left.
  assert.doesNotMatch(info, /<Text style=\{styles\.sectionHead\}>PHONE-MICROPHONE LIMITS<\/Text>/);

  const data = read('src/screens/tools/toolsData.ts');
  const out = stringArray(data, 'OUTPUT_LIMITS');
  assert.equal(out.length, 6);
  const all = out.join(' ');
  // Speaker / output facts, no microphone talk, no arrows.
  assert.doesNotMatch(all, /microphone|\bmic\b/i);
  assert.doesNotMatch(all, /→|->|⇒/);
  // 150 Hz must match the real protective filter corner.
  const safety = read('src/features/audio/speakerSafety.ts');
  assert.match(safety, /export const SPEAKER_HPF_HZ = 150;/);
  assert.match(all, /below about 150 Hz/);
  // Jargon explained where used (dBFS named as the digital level).
  assert.match(all, /\(dBFS\) is the digital level inside the phone/);
  // The SPEAKER HPF status row is __DEV__-only, so the copy must not point at it.
  assert.doesNotMatch(all, /SPEAKER HPF/);
  // Checker 2026-12-02: the native HPF is bypassed on EVERY non-speaker output,
  // Bluetooth included; and earbuds are not claimed to fade at 15 kHz.
  assert.match(all, /Through headphones, a cable or Bluetooth it does not/);
  assert.doesNotMatch(all, /earbuds fade/);
});

test('R2: LEARN "warnings you will see" are word for word the generator screen warnings, same order', () => {
  const screen = stringArray(read('src/screens/tools/SignalGenScreen.tsx'), 'WARNINGS');
  assert.equal(screen.length, 5);
  const learn = read('src/features/tools/learn/signalgen.ts');
  const block = learn.slice(learn.indexOf('  warnings: ['), learn.indexOf('  glossaryTerms:'));
  const texts = [...block.matchAll(/text: '((?:[^'\\]|\\.)*)',/g)].map((x) => x[1]);
  assert.deepEqual(texts, screen);
  // The stale lines are gone.
  assert.doesNotMatch(learn, /'High frequencies can damage hearing\.'/);
  assert.doesNotMatch(learn, /Never connect directly to power amplifiers/);
});

test('R3: an SPL log with no usable timeline has no preview (so SHARE sends text)', async () => {
  const src = read('src/features/tools/measure/previews/MeasurementPreview.tsx');
  assert.match(src, /\(p\.kind === 'spl_log' && splLogHasTimeline\(p\)\) \|\|/);
  assert.match(src, /case 'spl_log':\n\s*\/\/[^\n]*\n\s*if \(!splLogHasTimeline\(p\)\) return null;/);
  // The library's share path sends text whenever hasPreview is false.
  const lib = read('src/screens/tools/MeasurementLibraryScreen.tsx');
  assert.match(lib, /if \(!hasPreview\(m\) \|\| !shareImage\.isAvailable\(\)\) \{\n\s*void shareMeasurements\(\[m\]\);/);
  // Behaviour of the predicate (pure logic, re-stated from the source).
  const fnSrc = src.match(/export function splLogHasTimeline\(p: SplLogPayload\): boolean \{([\s\S]*?)\n\}/)![1];
  // eslint-disable-next-line no-new-func
  const f = new Function('p', fnSrc) as (p: { timeline: unknown }) => boolean;
  assert.equal(f({ timeline: [] }), false);
  assert.equal(f({ timeline: [NaN, Infinity] }), false);
  assert.equal(f({ timeline: undefined }), false);
  assert.equal(f({ timeline: [NaN, 71.2] }), true);
});

test('R4: RT60 armed panel prints the peak level the bar draws', () => {
  const src = read('src/screens/tools/Rt60Screen.tsx');
  assert.match(src, /peak level \{meter\.peakDb\.toFixed\(1\)\} dBFS · uncalibrated approximate/);
  assert.doesNotMatch(src, /input level \{meter\.zFastDb/);
  assert.match(src, /const levelPct = meter \? Math\.max\(0, Math\.min\(100, \(\(meter\.peakDb \+ 60\) \/ 60\) \* 100\)\) : 0;/);
});

test('R5: Spectrogram FREEZE copies the shown flags; SAVE while frozen stores them', () => {
  const src = read('src/screens/tools/SpectrogramScreen.tsx');
  assert.match(src, /frozenFlagsRef\.current = wasFrozen \? null : \[\.\.\.liveFlagsRef\.current\];/);
  assert.match(src, /liveFlagsRef\.current = liveFlags;/);
  assert.match(
    src,
    /const flags =\n\s*frozenRef\.current && frozenFlagsRef\.current\n\s*\? \[\.\.\.frozenFlagsRef\.current\]\n\s*: meterFlags\(frames\.meter\);/,
  );
  // The refs are declared before toggleFreeze uses them.
  assert.ok(src.indexOf('const frozenFlagsRef') < src.indexOf('const toggleFreeze'));
  // quality + warning_flags both come from that one `flags`.
  assert.match(src, /quality_state: evaluateQuality\(flags\),\n\s*warning_flags: flags,/);
});

test('R6: Tools hub member block shows "Checking your account…" while the gate is checking', () => {
  const src = read('src/screens/tools/ToolsHubScreen.tsx');
  assert.match(src, /\{gate === 'checking' \? <Text style=\{styles\.lockedNote\}>Checking your account…<\/Text> : null\}/);
  // The rows themselves still wait for a known answer.
  assert.match(src, /\{\(gate === 'open' \|\| gate === 'locked'\) && \(/);
});
