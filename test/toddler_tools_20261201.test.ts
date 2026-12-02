/**
 * Toddler pass 1 — area 8 (Tools hub + live tools), 2026-12-01 night.
 * Each block pins one fix. Source reads normalise CRLF (Windows checkouts).
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');

describe('idle is not starting — every live tool offers a way forward (Spectrogram 2026-09-11 rule)', () => {
  it('Waveform: "Starting…" only while starting; idle reads not-running + START', () => {
    const src = read('src/screens/tools/WaveformScreen.tsx');
    assert.doesNotMatch(src, /\(state === 'idle' \|\| state === 'starting'\) \? \(\s*<Text style=\{styles\.intro\}>Starting the oscilloscope/);
    assert.match(src, /\{!micPaused && state === 'starting' \? \(\s*<Text style=\{styles\.intro\}>Starting the oscilloscope…<\/Text>/);
    assert.match(src, /\{!micPaused && state === 'idle' \? \([\s\S]{0,200}The oscilloscope is not running\.[\s\S]{0,200}label="START"[^>]*onPress=\{onStart\}/);
  });

  it('RT60: the not-running branch shows START when idle, "Starting…" otherwise', () => {
    const src = read('src/screens/tools/Rt60Screen.tsx');
    assert.match(
      src,
      /\{state === 'idle' \? \(\s*<>\s*<Text style=\{styles\.intro\}>The RT60 capture is not running\.<\/Text>\s*<GlassButton label="START"[^>]*onPress=\{onStart\} \/>/,
    );
    assert.match(src, /\) : \(\s*<Text style=\{styles\.intro\}>Starting the RT60 capture…<\/Text>\s*\)\}/);
  });

  it('Frequency Counter (Sound/Tuner): idle returns a START, not "Starting…"', () => {
    const src = read('src/screens/tools/FrequencyCounterScreen.tsx');
    const at = src.indexOf("if (state !== 'running' && !micPaused) {");
    assert.ok(at > 0);
    const block = src.slice(at, at + 900);
    assert.match(block, /if \(state === 'idle'\) \{[\s\S]*is not running\.[\s\S]*<GlassButton label="START"[^>]*onPress=\{onStart\} \/>/);
    assert.ok(block.indexOf("if (state === 'idle')") < block.indexOf('Starting the {kind'));
  });

  it('RTA: the intro line claims "Starting…" only while starting (the dock CAPTURE key is the control)', () => {
    const src = read('src/screens/tools/RtaScreen.tsx');
    assert.doesNotMatch(src, /\(state === 'idle' \|\| state === 'starting'\) && \(\s*<Text style=\{styles\.intro\}>Starting the analyzer/);
    assert.match(src, /\{!micPaused && state === 'starting' && \(\s*<Text style=\{styles\.intro\}>Starting the analyzer…<\/Text>/);
    assert.match(src, /\{!micPaused && state === 'idle' && \(\s*<Text style=\{styles\.intro\}>The analyzer is not running\.<\/Text>/);
    // …and the dock key really is the way forward from idle.
    assert.match(src, /\{ kind: 'toggle', id: 'mic', label: 'CAPTURE', value: state === 'running', onToggle: state === 'running' \? onStop : onStart \}/);
  });

  it('SPL digital view: idle offers START METER (the SPL HOME already did)', () => {
    const src = read('src/screens/tools/SplMeterScreen.tsx');
    assert.doesNotMatch(src, /\(state === 'idle' \|\| state === 'starting'\) && \(\s*<Text style=\{styles\.intro\}>Starting the meter/);
    assert.match(src, /\{!micPaused && state === 'starting' && \(\s*<Text style=\{styles\.intro\}>Starting the meter…<\/Text>/);
    assert.match(src, /\{!micPaused && state === 'idle' && \(\s*<>\s*<Text style=\{styles\.intro\}>The meter is not running\.<\/Text>\s*<GlassButton label="START METER" tint="gold" onPress=\{startMeter\} \/>/);
  });

  it('no live tool still pairs idle with a "Starting…" claim', () => {
    for (const f of ['WaveformScreen', 'RtaScreen', 'Rt60Screen', 'FrequencyCounterScreen', 'SplMeterScreen', 'SpectrogramScreen']) {
      const src = read(`src/screens/tools/${f}.tsx`);
      assert.doesNotMatch(src, /\(state === 'idle' \|\| state === 'starting'\)[^\n]*\n\s*<Text style=\{styles\.intro\}>Starting/, f);
    }
  });
});

describe('Light Pulse: the camera closes behind a pushed screen', () => {
  it('useOpticalCounter is driven by armed AND focused', () => {
    const src = read('src/screens/tools/FrequencyCounterScreen.tsx');
    const fn = src.slice(src.indexOf('function LightPulseMode('), src.indexOf('function FrozenWhileCovered('));
    assert.match(fn, /const focused = useIsFocused\(\);\s*const \{ state, reading, lastError \} = useOpticalCounter\(armed && focused\);/);
    assert.doesNotMatch(fn, /useOpticalCounter\(armed\);/);
  });
});

describe('MultiMeter: MEASUREMENT SNAPSHOT is greyed while nothing is live', () => {
  it('disabled on the same captureLive verdict openSnapshot answers to', () => {
    const src = read('src/screens/tools/MultiMeterScreen.tsx');
    const at = src.indexOf('onPress={openSnapshot}');
    assert.ok(at > 0);
    const btn = src.slice(at - 200, at + 300);
    assert.match(btn, /disabled=\{!captureLive\}/);
    assert.match(btn, /accessibilityState=\{\{ disabled: !captureLive \}\}/);
    assert.match(btn, /!captureLive && !justSaved && styles\.snapBtnDisabled/);
    assert.match(src, /snapBtnDisabled: \{ opacity: 0\.4 \}/);
    assert.match(src, /const captureLive = meter != null;/);
  });
});

describe('Tools hub: a refused mic that is later allowed recovers on return', () => {
  const src = read('src/screens/tools/hubPreviewEngine.ts');
  const at = src.indexOf("if (!(isFocused && appActive && (state === 'denied' || state === 'error'))) return undefined;"); // P2: 'error' shares it
  const body = src.slice(at, src.indexOf('const stopForNavigation', at));

  it('retries from denied only on focus / foreground, never on its own state change', () => {
    assert.ok(at > 0);
    assert.match(body, /\}, \[isFocused, appActive\]\);/);
  });

  it('starts only after a SILENT permission read says granted (never a prompt, never a blind start)', () => {
    assert.match(body, /const startIfGranted = \(granted: boolean\) => \{\s*if \(alive && granted\) t = setTimeout\(\(\) => \{ if \(alive\) void start\(\); \}, 400\);\s*\};/);
    // the deferred start is cancelled when focus/foreground changes again
    assert.match(body, /return \(\) => \{\s*alive = false;\s*if \(t\) clearTimeout\(t\);\s*\};/);
    assert.match(body, /PermissionsAndroid\.check\(PermissionsAndroid\.PERMISSIONS\.RECORD_AUDIO\)\s*\.then\(startIfGranted\)/);
    assert.match(body, /require\('expo-audio'\)[\s\S]*getRecordingPermissionsAsync\?\.\(\)\s*\.then\(\(p\) => startIfGranted\(!!p\?\.granted\)\)/);
    assert.doesNotMatch(body, /PermissionsAndroid\.request|requestRecordingPermissionsAsync/);
    // the only start() call sites in the block are behind startIfGranted
    assert.equal((body.match(/void start\(\)/g) ?? []).length, 1);
  });

  it('the idle auto-start still never fires from denied', () => {
    assert.match(src, /if \(!\(isFocused && appActive && state === 'idle' && !navLocked\)\) return undefined;/);
  });
});
