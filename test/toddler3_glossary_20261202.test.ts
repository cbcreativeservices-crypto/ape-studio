/**
 * Rulings round (2026-12-02), area glossary — pins for the owner's rulings on
 * the toddler-run HOLDs.
 *
 * G1 [OWNER] (a): closing the topic list with NOTHING picked (✕ on the
 *    view-only list a non-member sees, or Android BACK) goes back to the
 *    filter that was showing before Topic was tapped — not the whole list
 *    headed "· Topic" with the Topic chip lit. A topic already chosen stays.
 * G2 [LEAD]: the weekly lock card says "all N" from the limit the server
 *    reported when the lock went up; the app's constant only when not known.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

describe('G1: Topic list closed with nothing picked returns to the previous filter', () => {
  const src = read('src/screens/glossary/GlossaryScreen.tsx');

  it('the Topic chip remembers the filter it replaces (not when already on Topic)', () => {
    const i = src.indexOf("label={(filter === 'topic' && selTopic) || filter === 'equations' ? 'Topic ✓' : 'Topic'}");
    assert.ok(i > 0, 'Topic chip found');
    const press = src.slice(i, src.indexOf('/>', i));
    const remember = press.indexOf("if (filter !== 'topic') preTopicFilterRef.current = filter;");
    const set = press.indexOf("setFilter('topic');");
    assert.ok(remember > 0 && set > remember, `remember ${remember} before setFilter ${set}`);
  });

  it('closeTopicPicker restores the previous filter only when no topic is chosen', () => {
    const i = src.indexOf('const closeTopicPicker = useCallback(');
    assert.ok(i > 0, 'closeTopicPicker exists');
    const body = src.slice(i, src.indexOf('\n  }, [selTopicId]);', i) + 20);
    assert.match(body, /setTopicPickerOpen\(false\);/);
    assert.match(body, /if \(selTopicId == null\) \{/);
    // Never lands back on a selection-less 'topic'.
    assert.match(body, /setFilter\(prev === 'topic' \? 'all' : prev\);/);
  });

  it('the view-only ✕ and Android BACK both close through closeTopicPicker', () => {
    const x = src.indexOf('accessibilityLabel="Close topic list"');
    assert.ok(x > 0);
    const xPress = src.slice(src.lastIndexOf('<Pressable', x), x);
    assert.match(xPress, /onPress=\{closeTopicPicker\}/);
    const b = src.indexOf('overlayBackRef.current = () => {');
    const back = src.slice(b, src.indexOf('return false;', b));
    assert.match(back, /if \(filter === 'topic' && topicPickerOpen\) \{\n\s+closeTopicPicker\(\);/);
  });

  it('closeTopicPicker is declared after selTopicId and before the BACK handler uses it', () => {
    const sel = src.indexOf('const [selTopicId, setSelTopicId]');
    const decl = src.indexOf('const closeTopicPicker = useCallback(');
    const use = src.indexOf('overlayBackRef.current = () => {');
    assert.ok(sel > 0 && decl > sel && use > decl, `${sel} ${decl} ${use}`);
  });
});

describe('G2: lock card "all N" uses the server-reported limit when known', () => {
  const lock = read('src/features/glossary/GlossaryLockView.tsx');
  const screen = read('src/screens/glossary/GlossaryScreen.tsx');

  it('the body text reads the limit through lockCardLimit, not the constant', () => {
    assert.match(lock, /You’ve used all \{lockCardLimit\(limit\)\} of your free/);
    assert.doesNotMatch(lock, /You’ve used all \{GLOSSARY_WEEKLY_LIMIT\}/);
  });

  it('lockCardLimit: a real positive whole number wins; anything else falls back', () => {
    const i = lock.indexOf('export function lockCardLimit(');
    assert.ok(i > 0);
    const ret = /return (.+);\n\}/.exec(lock.slice(i))![1];
    // Evaluate the same expression with the constant stubbed at 14.
    const f = new Function('limit', 'GLOSSARY_WEEKLY_LIMIT', `return ${ret};`) as (l: unknown, c: number) => number;
    assert.equal(f(20, 14), 20);
    assert.equal(f(14, 14), 14);
    assert.equal(f(null, 14), 14);
    assert.equal(f(undefined, 14), 14);
    assert.equal(f(0, 14), 14);
    assert.equal(f(-3, 14), 14);
    assert.equal(f(7.5, 14), 14);
    assert.equal(f(Number.NaN, 14), 14);
  });

  it('every place that raises the lock records the meter-reported limit, and the card gets it', () => {
    const raises = screen.split('setLocked(true);').length - 1;
    const records = screen.split('setLockLimit(').length - 1;
    assert.equal(raises, 3, 'three lock sites');
    assert.equal(records, 3, 'each lock site records the limit');
    assert.match(screen, /setLockLimit\(u\.limit\);\n\s+setLocked\(true\);/);
    assert.match(screen, /setLockLimit\(st\.unavailable \? null : st\.limit\);\n\s+setLocked\(true\);/);
    assert.match(screen, /setLockLimit\(st\.limit\);\n\s+setLocked\(true\);/);
    assert.match(screen, /resetAt=\{resetAt\}\n\s+limit=\{lockLimit\}/);
  });
});
