/**
 * The ONE-TIME "professionals take sound seriously" card before the first
 * "Enable audio output" hold (owner 2026-12-05, Compression lab on the Pixel:
 * "a 1st x only (1x only) pop up … have the user read, then acknowledge with
 * an 'I understand' button").
 *
 * Pinned here:
 *  1. The flag: shown only when READ as not seen; I UNDERSTAND writes it and
 *     it never shows again; a failed or stalled read skips the card (never
 *     blocks sound, never loops) and writes nothing.
 *  2. It survives both wipes (an `ape:intro:*` key) and "Reset onboarding
 *     hints" brings it back.
 *  3. The gate: PROCEED → the card (when owed) → I UNDERSTAND → the hold; the
 *     card is a root Modal AND a hosted body, one button, no raw Alert.
 *  4. The words: one button reading I UNDERSTAND, no brand names, no "free".
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
import { beforeEach, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const code = (p: string) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

// ── a fake AsyncStorage (reads can fail or stall) ─────────────────────────
const g = globalThis as Record<string, unknown>;
const AS = new Map<string, string>();
g.__AOP_AS__ = AS;
g.__AOP_MODE__ = 'ok';
const FAKE_AS =
  'data:text/javascript,' +
  encodeURIComponent(`
    const s = globalThis.__AOP_AS__;
    export default {
      async getItem(k) {
        const m = globalThis.__AOP_MODE__;
        if (m === 'fail') throw new Error('read failed');
        if (m === 'stall') return new Promise(() => {});
        return s.has(k) ? s.get(k) : null;
      },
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

const A = await import('../src/features/audio/audioOnPurposeIntro.ts');
const intros = await import('../src/features/intro/screenIntros.ts');
const { resetRegisteredLocalStores: resetAllLocalStores } = await import('../src/features/storage/localStoreRegistry.ts');
const { keepsThroughWipe } = await import('../src/features/account/clearLocalAccountData.ts').catch(() => ({
  keepsThroughWipe: null as null | ((k: string, o?: { total?: boolean }) => boolean),
}));

const fresh = () => {
  g.__AOP_MODE__ = 'ok';
  AS.clear();
  resetAllLocalStores();
};

describe('1. the flag', () => {
  beforeEach(fresh);

  it('pure: only a flag READ as not seen owes the card', () => {
    assert.equal(A.audioOnPurposeOwedOf('read', false), true);
    assert.equal(A.audioOnPurposeOwedOf('read', true), false);
    assert.equal(A.audioOnPurposeOwedOf('loading', false), false);
    assert.equal(A.audioOnPurposeOwedOf('unreadable', false), false);
  });

  it('first time: owed; after I UNDERSTAND: never again (written to the device)', async () => {
    assert.equal(await A.isAudioOnPurposeOwed(), true);
    assert.equal(await A.markAudioOnPurposeSeen(), true);
    assert.equal(AS.get(A.AUDIO_ON_PURPOSE_KEY), 'true');
    assert.equal(await A.isAudioOnPurposeOwed(), false);
    // a new launch (memory dropped) reads it back
    resetAllLocalStores();
    assert.equal(await A.isAudioOnPurposeOwed(), false);
  });

  it('a FAILED read skips the card and writes nothing', async () => {
    g.__AOP_MODE__ = 'fail';
    assert.equal(await A.isAudioOnPurposeOwed(), false);
    assert.equal(AS.has(A.AUDIO_ON_PURPOSE_KEY), false);
  });

  it('a STALLED read skips the card after the wait (sound is never blocked)', async () => {
    g.__AOP_MODE__ = 'stall';
    const t0 = Date.now();
    assert.equal(await A.isAudioOnPurposeOwed(30), false);
    assert.ok(Date.now() - t0 < 1000);
  });

  it('a damaged blob is set aside and the card is owed again', async () => {
    AS.set(A.AUDIO_ON_PURPOSE_KEY, '"yes"');
    assert.equal(await A.isAudioOnPurposeOwed(), true);
    assert.equal(AS.get(`${A.AUDIO_ON_PURPOSE_KEY}:damaged`), '"yes"');
  });
});

describe('2. device-level, like every intro flag', () => {
  beforeEach(fresh);

  it('is an ape:intro:* key', () => {
    assert.ok(A.AUDIO_ON_PURPOSE_KEY.startsWith(intros.INTRO_STORAGE_PREFIX));
  });

  it('survives the account wipe and the guest wipe', () => {
    if (!keepsThroughWipe) {
      // the module could not load here; the rule is read from source instead
      assert.match(code('src/features/account/clearLocalAccountData.ts'), /k\.startsWith\('ape:intro:'\)/);
      return;
    }
    assert.equal(keepsThroughWipe(A.AUDIO_ON_PURPOSE_KEY), true);
    assert.equal(keepsThroughWipe(A.AUDIO_ON_PURPOSE_KEY, { total: true }), true);
  });

  it('"Reset onboarding hints" brings it back without a relaunch', async () => {
    await A.markAudioOnPurposeSeen();
    assert.equal(await A.isAudioOnPurposeOwed(), false);
    await intros.resetScreenIntros();
    assert.equal(AS.has(A.AUDIO_ON_PURPOSE_KEY), false);
    assert.equal(await A.isAudioOnPurposeOwed(), true);
  });

  it('uses the house store (createLocalStore), not hand-rolled AsyncStorage', () => {
    const src = code('src/features/audio/audioOnPurposeIntro.ts');
    assert.match(src, /createLocalStore<boolean>\(/);
    assert.doesNotMatch(src, /async-storage/);
  });
});

describe('3. the gate', () => {
  const gate = code('src/features/audio/AudioOutputGate.tsx');

  it('PROCEED goes through toHold, which shows the card only when owed', () => {
    assert.match(gate, /onPress=\{toHold\}/);
    assert.match(gate, /setPhase\(owed \? 'onPurpose' : 'hold'\)/);
    // a failed check still reaches the hold
    assert.match(gate, /\(\) => \{\s*if \(requestGen\.current === gen\) setPhase\('hold'\);/);
  });

  it('the check is fenced: a CLOSE meanwhile wins', () => {
    assert.match(gate, /const toHold = \(\) => \{\s*const gen = requestGen\.current;/);
    assert.match(gate, /if \(requestGen\.current !== gen\) return;\s*setPhase\(owed/);
  });

  it('I UNDERSTAND marks it seen and opens the hold', () => {
    assert.match(gate, /const understandOnPurpose = \(\) => \{\s*void onPurposeModule\(\)\.markAudioOnPurposeSeen\(\);\s*setPhase\('hold'\);/);
    assert.match(gate, /onPress=\{understandOnPurpose\}/);
  });

  it('the module is loaded lazily (app-start graph cap), never imported at the top', () => {
    assert.match(gate, /require\('\.\/audioOnPurposeIntro'\) as OnPurposeModule/);
    assert.doesNotMatch(gate, /from '\.\/audioOnPurposeIntro'/);
  });

  it('a root Modal while nothing else is open, hosted inside one otherwise', () => {
    assert.match(gate, /visible=\{phase === 'onPurpose' && rootShown\}/);
    assert.match(gate, /phase === 'onPurpose'\s*\?\s*onPurposeBody/);
  });

  it('every path to the hold from PROCEED passes the check (no direct setPhase(\'hold\') on PROCEED)', () => {
    const explain = gate.slice(gate.indexOf('const explainBody'), gate.indexOf('const onPurposeBody'));
    assert.doesNotMatch(explain, /setPhase\('hold'\)/);
  });

  it('no raw Alert', () => {
    assert.doesNotMatch(gate, /Alert\.alert/);
  });
});

describe('4. the words', () => {
  const all = A.audioOnPurposeFullText();

  it('one button, I UNDERSTAND', () => {
    assert.equal(A.AUDIO_ON_PURPOSE_BUTTON, 'I UNDERSTAND');
    const card = code('src/features/audio/AudioOutputGate.tsx');
    const body = card.slice(card.indexOf('const onPurposeBody'), card.indexOf('const holdBody'));
    assert.equal((body.match(/style=\{styles\.btn\}/g) ?? []).length, 1);
    assert.equal((body.match(/styles\.btnSecondary\b/g) ?? []).length, 0);
  });

  it('says what the owner asked: professionals, safe and set, shows and sessions, cost, on purpose', () => {
    for (const w of [/professionals/i, /safe and set/, /live show/, /recording session/, /money/, /purposefully/]) {
      assert.match(all, w);
    }
  });

  it("OWNER'S WORDING (2026-12-05, locked): the card ends with his sentence, word for word", () => {
    const last = A.AUDIO_ON_PURPOSE_PARAGRAPHS[A.AUDIO_ON_PURPOSE_PARAGRAPHS.length - 1];
    assert.ok(last.endsWith('Sound always starts off, and you turn it on yourself purposefully every time.'), last);
  });

  it('no upsell, no arrows, no brand words', () => {
    assert.doesNotMatch(all, /\bfree\b|upgrade|→|->/i);
  });
});
