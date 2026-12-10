/**
 * Pass 1b code audit 2026-12-09: three bugs, each fixed at its root.
 *  1. Headphones put on mid-sound: the route-settle restart could bring a
 *     tone back after ■ or after leaving the lab. It now goes ahead only while
 *     the same lab owns the output and no lab stop happened since the tone was
 *     last sampled sounding; "was sounding" is the latest sample only.
 *  2. Show me's SOURCE setter matched a different key than the walk state
 *     (SOUND EVENT = a sine-mode generator with walkKey 'burst').
 *  3. Queued Show me moves kept writing after the guide ended or under the
 *     student's own drag.
 */
import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  __resetLabOutputOwnerForTests,
  claimLabOutput,
  currentLabOutputOwner,
  labSoundStopCount,
  noteLabSoundStopped,
  registerLabSound,
} from '../src/features/audio/labOutputOwner.ts';

const code = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');

describe('1. the headphone restart never outlives a ■ or a closed lab', () => {
  beforeEach(() => __resetLabOutputOwnerForTests());

  it('labOutputOwner counts lab stops, and the test reset zeroes the count', () => {
    assert.equal(labSoundStopCount(), 0);
    noteLabSoundStopped();
    noteLabSoundStopped();
    assert.equal(labSoundStopCount(), 2);
    __resetLabOutputOwnerForTests();
    assert.equal(labSoundStopCount(), 0);
  });

  it('the gate\'s check (same owner, no stop since) answers as intended', () => {
    const stopRef = { current: () => {} };
    const off = registerLabSound('lab-A', stopRef);
    claimLabOutput('lab-A');
    // What the sampler captured while the tone sounded:
    const owner = currentLabOutputOwner();
    const stops = labSoundStopCount();
    const stillWanted = () => owner != null && currentLabOutputOwner() === owner && labSoundStopCount() === stops;
    assert.equal(stillWanted(), true);
    noteLabSoundStopped(); // ■
    assert.equal(stillWanted(), false);
    off();
  });

  it('leaving the lab (unregister) clears the owner, so the check fails', () => {
    const stopRef = { current: () => {} };
    const off = registerLabSound('lab-B', stopRef);
    claimLabOutput('lab-B');
    const owner = currentLabOutputOwner();
    off();
    assert.notEqual(currentLabOutputOwner(), owner);
  });

  it('AudioOutputGate samples owner + stop count, uses the last time it was heard (within HEADPHONE_SOUNDING_WINDOW_MS), and hands the check to the restart', () => {
    const g = code('src/features/audio/AudioOutputGate.tsx');
    assert.match(g, /import \{ currentLabOutputOwner, labSoundStopCount \} from '\.\/labOutputOwner';/);
    assert.match(g, /lastSounding = isAudioOutputEnabled\(\) && ApeDsp\.genStatus\(\)\?\.running === true;/);
    assert.match(g, /if \(lastSounding\) \{\s*lastSoundingAt = Date\.now\(\);\s*ownerAtSound = currentLabOutputOwner\(\);\s*stopsAtSound = labSoundStopCount\(\);/);
    assert.match(g, /const wasSounding = Date\.now\(\) - lastSoundingAt <= HEADPHONE_SOUNDING_WINDOW_MS;/);
    assert.doesNotMatch(g, /GEN_SAMPLE_MS \* 3/);
    assert.match(
      g,
      /const stillWanted = \(\) => owner != null && currentLabOutputOwner\(\) === owner && labSoundStopCount\(\) === stops;/,
    );
    assert.match(g, /restartGenOnHeadphones\(stillWanted\)/);
  });

  it('headphoneRestart checks the wish before the start and inside the fence', () => {
    const h = code('src/features/audio/headphoneRestart.ts');
    assert.match(h, /if \(!stillWanted\(\)\) return false;\s*const r = await startFenced\(/);
    assert.match(h, /isCurrent: \(\) => isAudioOutputEnabled\(\) && stillWanted\(\),/);
  });

  it('■ in the FX labs and every blur / close stop bump the count', () => {
    const fx = code('src/screens/lab/FxLabScreen.tsx');
    const stop = fx.slice(fx.indexOf('const stop = useCallback(() => {'));
    assert.match(stop.slice(0, 400), /noteLabSoundStopped\(\);[^\n]*\n\s*void ApeDsp\.genStop\(\);/);
    const hooks = code('src/features/audio/useStopOnBlur.ts');
    const blur = hooks.slice(hooks.indexOf('export function useStopOnBlur'), hooks.indexOf('export function useStopOnClose'));
    assert.match(blur, /noteLabSoundStopped\(\);[^\n]*\n\s*stopRef\.current\(\);/);
    const close = hooks.slice(hooks.indexOf('export function useStopOnClose'));
    assert.match(close, /noteLabSoundStopped\(\);[^\n]*\n\s*if \(mayStopOnClose\(idRef\.current\)\) stopRef\.current\(\);/);
  });
});

describe('2. Show me picks the source by the same key the walk state reads', () => {
  const fx = code('src/screens/lab/FxLabScreen.tsx');
  it('the walk state and the SOURCE setter both use walkKey ?? sourceKeyForGen', () => {
    assert.match(fx, /source: sources\[sourceIdx\]\.walkKey \?\? sourceKeyForGen\(sources\[sourceIdx\]\.gen\)/);
    assert.match(fx, /const walkKeyOf = \(s: \(typeof sources\)\[number\]\) => s\.walkKey \?\? sourceKeyForGen\(s\.gen\);/);
    assert.match(fx, /out\.source = \{\s*set: \(v\) => \{\s*const i = sources\.findIndex\(\(s\) => walkKeyOf\(s\) === v\);/);
    assert.doesNotMatch(fx, /sources\.findIndex\(\(s\) => sourceKeyForGen\(s\.gen\) === v\)/);
  });
  it('the SOUND EVENT sources really are sine-mode generators keyed "burst" (why the key matters)', () => {
    const cfg = code('src/screens/lab/fxLabConfigs.tsx');
    assert.equal((cfg.match(/walkKey: 'burst',/g) ?? []).length >= 3, true);
    const burst = cfg.slice(cfg.indexOf('const SRC_BURST_1K = {'));
    assert.match(burst.slice(0, 300), /gen: \{ mode: GEN_MODES\.sine,/);
  });
});

describe('3. queued Show me moves stop when the guide ends or the student drags', () => {
  const h = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
  it('end() clears running, and a running → false clears the queue', () => {
    const end = h.slice(h.indexOf('const end = useCallback('), h.indexOf('const endRef = useRef(end);'));
    assert.match(end, /setRunning\(false\);/);
    assert.match(h, /useEffect\(\(\) => \{\s*if \(!running\) clearShow\(\);\s*\}, \[running\]\);/);
  });
  it('the student\'s own drag on the lane clears the queue', () => {
    assert.match(h, /useEffect\(\(\) => \{\s*if \(dragging\) clearShow\(\);\s*\}, \[dragging\]\);/);
  });
});
