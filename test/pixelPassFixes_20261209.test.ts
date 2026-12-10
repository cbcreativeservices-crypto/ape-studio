/**
 * Pixel pass 2026-12-09 fixes (overnight run, [MD:D91]).
 *  B1: a lab's arrival ask (LabShell) asks for output ONLY — it starts no
 *      sound, so it never shows "We're updating our audio" (its PLAY played
 *      nothing and used the notice up before the learner's real ▶).
 *  B7: Android BACK with a rack tray (the SOURCE chooser) open during a guide
 *      closes the tray, not the whole guide.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const code = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');

describe('Pixel pass 2026-12-09', () => {
  it('B1: the gate offers an output-only ask without the audio notice', () => {
    const gate = code('src/features/audio/AudioOutputGate.tsx');
    assert.match(gate, /requestOutputOnly\?: \(\) => Promise<boolean>;/);
    assert.match(gate, /requestOutputOnly: \(\) => api\.requestAudioOutput\(\),/);
    // The ordinary ask still shows the notice before a sound starts.
    assert.match(gate, /return api\.requestAudioOutput\(\)\.then\(\(ok\) => \{\n\s*if \(!ok\) return false;\n\s*if \(!wasOff\) return askBeforeSoundStart\(\);/);
  });

  it('B1: LabShell’s arrival ask uses the output-only ask', () => {
    const shell = code('src/screens/lab/LabShell.tsx');
    assert.match(shell, /const requestAudioOutput = outputGate\.requestOutputOnly \?\? outputGate\.requestAudioOutput;/);
    assert.match(shell, /markSoundAsk\('auto'\);[^\n]*\n\s*void requestAudioOutput\(\);/);
  });

  it('B2: with output off, the notice waits for the gate cards and the HOLD touch to end', () => {
    const gate = code('src/features/audio/AudioOutputGate.tsx');
    assert.match(gate, /export const NOTICE_AFTER_GATE_MS = HOST_DISMISS_MS \+ 350;/);
    assert.match(gate, /const wasOff = !isAudioOutputEnabled\(\);/);
    assert.match(gate, /if \(!wasOff\) return askBeforeSoundStart\(\);/);
    assert.match(gate, /setTimeout\(r, NOTICE_AFTER_GATE_MS\)\)\.then\(\(\) => askBeforeSoundStart\(\)\)/);
  });

  it('B2: a full HOLD under a finger runs its action on release, never mid-touch', () => {
    const hold = code('src/components/HoldToActivate.tsx');
    assert.match(hold, /if \(!viaA11y && fingerDown\.current\) doneAwaitingLift\.current = true;\n\s*else onCompleteRef\.current\(\);/);
    const out = hold.slice(hold.indexOf('onPressOut={() => {'));
    assert.match(out, /fingerDown\.current = false;\n\s*if \(doneAwaitingLift\.current\) \{\n\s*doneAwaitingLift\.current = false;\n\s*onCompleteRef\.current\(\);/);
  });

  it('B7: BACK in a guide closes an open tray before it ends the guide', () => {
    const host = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
    const at = host.indexOf('useBackWhileFocused(running && !menu');
    assert.ok(at > 0);
    const body = host.slice(at, at + 500);
    const tray = body.indexOf('requestRackTrayClose(trayOpen)');
    const end = body.indexOf("end('skipped')");
    assert.ok(tray > 0 && end > tray, 'the tray closes first');
  });

  it('no debug logging left behind', () => {
    for (const p of ['src/features/audio/audioReplacement.ts', 'src/screens/lab/NoiseLabScreen.tsx']) {
      assert.doesNotMatch(code(p), /B2DBG/);
    }
  });
});
