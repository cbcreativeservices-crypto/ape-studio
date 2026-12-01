/**
 * Owner 2026-11-30 (on the EQ DISPLAY card): "the use of the arrows in the
 * text makes it harder, not easier to read. this was the case also in several
 * earlier already approved labs". Rulebook rule 33.
 *
 * RATCHET over EVERY registered walk (Delay and every lab fxWalkFor knows):
 * no string a student can read carries an arrow or a play/stop glyph. The
 * display parts are written as plain IN and OUT ("leaves at OUT", "on the OUT
 * side"); the header key is "the play button at the top"; stopping is "tap it
 * again to stop". Buttons the host draws (NEXT ›, ‹ BACK, ▾ READ MORE) are
 * controls, not text, and are not in a walk.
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

const { DELAY_WALK, fxWalkFor } = await import('../src/screens/lab/fxWalks.ts');
const { LAB_LESSONS } = await import('../src/features/lab/guidedLessons/content.ts');
type Walk = typeof DELAY_WALK;

const WALKS: Walk[] = [
  DELAY_WALK,
  ...Object.keys(LAB_LESSONS)
    .map((id) => fxWalkFor(id as never))
    .filter((w): w is Walk => w != null && w !== DELAY_WALK),
];

/** Every string anywhere in a walk, with its path. */
function strings(v: unknown, path: string, out: [string, string][]): [string, string][] {
  if (typeof v === 'string') out.push([path, v]);
  else if (Array.isArray(v)) v.forEach((x, i) => strings(x, `${path}[${i}]`, out));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) strings(x, `${path}.${k}`, out);
  return out;
}

const GLYPHS = /[▸▶►→←■]/;
/** `intro` is the lab's ⓘ screen guide (its own file, swept separately); the walk's card shows `walkIntro`. */
const SCREEN_GUIDE = /\.intro\./;

describe('rule 33: plain words, no arrows or play/stop glyphs in walk text (owner 2026-11-30)', () => {
  it('covers Delay and all 11 effect labs', () => {
    assert.ok(WALKS.length >= 12, `${WALKS.length} walks`);
  });
  it('RATCHET: no student-readable string in any walk carries ▸ ▶ ► → ← or ■', () => {
    const bad: string[] = [];
    for (const w of WALKS) for (const [p, s] of strings(w, w.id, [])) if (!SCREEN_GUIDE.test(p) && GLYPHS.test(s)) bad.push(`${p}: ${s.slice(0, 90)}`);
    assert.deepEqual(bad, []);
  });
  it('the display parts read IN and OUT, the header key "the play button at the top"', () => {
    const all = WALKS.flatMap((w) => strings(w, w.id, []).map(([, s]) => s)).join('\n');
    assert.match(all, /leaves at OUT/);
    assert.match(all, /the play button at the top/);
    assert.match(all, /tap it again to stop/);
  });
});
