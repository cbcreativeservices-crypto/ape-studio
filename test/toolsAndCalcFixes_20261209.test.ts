/**
 * 2026-12-09 (owner asleep, approved): two fixes.
 *
 * 1. Tools hub busy ~1 s after BACK. When the hub woke after the slide back
 *    (b42c59a0, FOCUS, SETTLED), one React update rebuilt every tile display at
 *    once (1.0-1.2 s on the Pixel). Now the static strip artwork is memoised
 *    (the spectrogram strip alone is ~4,800 SVG elements) and each tile's live
 *    display re-wakes in its own macrotask, top tiles first (useTileWake).
 *    Leaving stays immediate; the first open is unchanged.
 * 2. Calculator intro over a black screen. The first-visit intro card came up
 *    inside the push, before the calculator had painted. CalcWorkspaceScreen
 *    now holds it (ScreenGuideHost `hold`) until transitionEnd (600 ms
 *    fallback), any closing popup's fade (rootModalHoldMs) and one runSoon.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const code = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const eng = code('src/screens/tools/hubPreviewEngine.ts');
const hub = code('src/screens/tools/ToolsHubScreen.tsx');
const wakeHook = eng.slice(eng.indexOf('export function useTileWake'), eng.indexOf('export function useHubPreviewEngine'));
const strip = hub.slice(hub.indexOf('function ToolStrip('), hub.indexOf('// Bead-blast GRIT'));

describe('Tools hub: waking after BACK is spread out, one tile at a time', () => {
  it('re-wake delay grows by one step per tile, top tile first', () => {
    // The pure helper, run from its own source (the module imports React Native).
    assert.match(eng, /export const HUB_TILE_WAKE_STEP_MS = 90;/);
    const body = eng.match(/export function hubTileWakeDelayMs\(index: number\): number \{([\s\S]*?)\n\}/)![1];
    const HUB_TILE_WAKE_STEP_MS = 90;
    const hubTileWakeDelayMs = new Function('HUB_TILE_WAKE_STEP_MS', 'index', body).bind(null, HUB_TILE_WAKE_STEP_MS) as (i: number) => number;
    assert.equal(HUB_TILE_WAKE_STEP_MS, 90);
    assert.equal(hubTileWakeDelayMs(0), 0);
    assert.equal(hubTileWakeDelayMs(1), 90);
    assert.equal(hubTileWakeDelayMs(7), 630);
    assert.equal(hubTileWakeDelayMs(-3), 0);
  });
  it('off is immediate, the first time on is immediate, only a re-wake waits', () => {
    assert.match(wakeHook, /if \(!on\) \{\s*setWoken\(false\);\s*return undefined;\s*\}/);
    assert.match(wakeHook, /if \(!hadOnRef\.current\) \{\s*hadOnRef\.current = true;\s*setWoken\(true\);/);
    assert.match(wakeHook, /setTimeout\(\(\) => setWoken\(true\), hubTileWakeDelayMs\(index\)\)/);
    assert.match(wakeHook, /return \(\) => clearTimeout\(t\);/);
    assert.match(wakeHook, /return on && \(woken \|\| !hadOnRef\.current\);/);
  });
  it('each tile strip mounts its live display through useTileWake', () => {
    assert.match(strip, /const live = useTileWake\(liveNow, index\);/);
    assert.match(strip, /\{live && Live \? <Live paused=\{!visible\} \/> : null\}/);
  });
  it('the still artwork is memoised, never re-built on a wake', () => {
    assert.match(hub, /const StaticStrip = memo\(function StaticStrip\(\{ tool \}: \{ tool: ToolKey \}\)/);
    assert.match(strip, /<StaticStrip tool=\{tool\} \/>/);
    assert.doesNotMatch(strip, /<Strip\b/);
  });
  it('leaving still stops the hub mic at once (stopForNavigation untouched)', () => {
    assert.match(eng, /const stopForNavigation = useCallback\(\(\) => \{\s*setNavLocked\(true\);\s*stop\(\);\s*\}, \[stop\]\);/);
  });
});

describe('Calculator: the intro card waits for the calculator to paint', () => {
  const hold = code('src/screens/lab/calc/calcIntroHold.ts');
  const ws = code('src/screens/lab/calc/CalcWorkspaceScreen.tsx');
  it('holds until transitionEnd (or the fallback), then any closing fade, then one runSoon', () => {
    assert.match(hold, /export const CALC_INTRO_PAINT_FALLBACK_MS = 600;/);
    assert.match(hold, /addListener\('transitionEnd', release\)/);
    assert.match(hold, /setTimeout\(release, CALC_INTRO_PAINT_FALLBACK_MS\)/);
    assert.match(hold, /const wait = rootModalHoldMs\(\);/);
    assert.match(hold, /runSoon\(\(\) => setHeld\(false\)\)/);
    assert.doesNotMatch(hold, /InteractionManager/);
  });
  it('cleans up every timer on unmount', () => {
    assert.match(hold, /done = true;\s*off\(\);\s*clearTimeout\(t\);\s*if \(fade\) clearTimeout\(fade\);\s*soon\?\.cancel\(\);/);
  });
  it('the calculator passes it as its ScreenGuideHost hold', () => {
    assert.match(ws, /const introHold = useCalcIntroHold\(navigation\);/);
    assert.match(ws, /<ScreenGuideHost resetKey=\{ws\.id\} hold=\{introHold\}>/);
  });
});
