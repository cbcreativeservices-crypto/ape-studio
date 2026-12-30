/**
 * Owner 2026-12-30: "Skip only allows skip full guide, not just that task/step
 * <- fix". SKIP passes the card that is up; the ✕ leaves the guide, and asks.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const FAKE_AS =
  'data:text/javascript,' +
  encodeURIComponent(`
    const s = new Map();
    export default {
      async getItem(k) { return s.has(k) ? s.get(k) : null; },
      async setItem(k, v) { s.set(k, String(v)); },
      async removeItem(k) { s.delete(k); },
      async getAllKeys() { return [...s.keys()]; },
      async multiRemove(ks) { for (const k of ks) s.delete(k); },
    };`);
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === '@react-native-async-storage/async-storage') return { url: FAKE_AS, shortCircuit: true };
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier)) {
      const candidate = new URL(specifier + '.ts', context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
      const index = new URL(specifier + '/index.ts', context.parentURL);
      if (existsSync(fileURLToPath(index))) return { url: index.href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const code = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const F = await import('../src/features/lab/walkthrough/flow.ts');
const { fxWalkFor } = await import('../src/screens/lab/fxWalks.ts');
const host = code('src/features/lab/walkthrough/WalkthroughHost.tsx');

describe('SKIP passes one card', () => {
  it('a step: on to the next step, in every effects lab, to the end card', () => {
    for (const id of ['compression', 'gate', 'limiter', 'reverb', 'chorus', 'flanger', 'phaser', 'distortion', 'phase', 'stereo', 'eq']) {
      const walk = fxWalkFor(id);
      if (!walk) continue;
      const items = F.walkItems(walk);
      const first = items.findIndex((i) => i.kind === 'step');
      const r = F.createWalkRunner(walk, {}, first);
      for (let at = first + 1; at < items.length; at += 1) {
        r.skipStep();
        assert.equal(r.at(), at, `${id}: one card, never more`);
      }
      assert.equal(r.view().kind, 'free', id);
    }
  });
  it('the host: a step is skipped, a DONE card gives way to its next task, a tour card goes to the next one', () => {
    const fn = host.slice(host.indexOf('const skipCard = () => {'), host.indexOf('const body = ('));
    assert.match(fn, /if \(view\.kind === 'do'\) \{\s*if \(!r\.dropNotice\(\)\) r\.skipStep\(\);\s*\} else r\.next\(\);\s*bump\(\);/);
    assert.match(fn, /view\.kind === 'intro' \|\| view\.kind === 'free'\) \{\s*skip\(\);/, 'the opening card has no step to pass');
    assert.match(host, /onSkip=\{skip\}\s*onSkipCard=\{skipCard\}/);
  });
  it('SKIP and ✕ are two different buttons, and only ✕ leaves the guide', () => {
    assert.match(host, /<Pressable onPress=\{onSkipCard\}[^\n]*styles\.skipBtn[^\n]*'Skip this step'\}>/);
    assert.equal((host.match(/<Pressable onPress=\{onSkip\}[^\n]*styles\.closeX\}[^\n]*accessibilityLabel="Close the guide">/g) ?? []).length, 2, 'the full card and the short one');
    assert.doesNotMatch(host, /<Pressable onPress=\{onSkip\}[^\n]*styles\.skipBtn/);
  });
});

describe('after a skipped step the end card claims nothing untrue (owner 2026-12-30: "Leave the line out")', () => {
  const walk = fxWalkFor('compression')!;
  const items = F.walkItems(walk);
  const last = items.length - 2;
  const free = { thresh: -40, ratio: 4, attack: 0.5, release: 30, makeup: 0, source: 'burst', playing: false };
  it('done to the end: nothing skipped', () => {
    const r = F.createWalkRunner(walk, free, last);
    assert.equal(r.setState({ ...free, makeup: 6 }), true);
    assert.equal(r.view().kind, 'free');
    assert.equal(r.skippedAny(), false);
  });
  it('one skipped, the last one done: still skipped; back and done clears it', () => {
    const r = F.createWalkRunner(walk, free, last);
    r.skipStep();
    assert.equal(r.skippedAny(), true);
    r.back();
    assert.equal(r.setState({ ...free, makeup: 6 }), true);
    assert.equal(r.skippedAny(), false);
  });
  it('a step done, then passed again with SKIP after ‹ BACK, is not a skipped step; nor is one done and waiting for its card', () => {
    const r = F.createWalkRunner(walk, free, last);
    r.setState({ ...free, makeup: 6 });
    r.back();
    r.skipStep();
    assert.equal(r.skippedAny(), false);
    const p = F.createWalkRunner(walk, free, last, { deferDone: true });
    assert.equal(p.setState({ ...free, makeup: 6 }), true);
    p.skipStep();
    assert.equal(p.skippedAny(), false);
  });
  it('the card leaves out the line and the ALL TASKS DONE heading', () => {
    assert.match(host, /const allDoneProp = lastDone && !skippedAny;/);
    assert.match(host, /\{skippedAny \? null : <Text style=\{styles\.doText\}>\{freePlay\}<\/Text>\}/);
    assert.match(host, /skippedAny=\{runnerRef\.current\?\.skippedAny\(\) \?\? false\}/);
  });
});
