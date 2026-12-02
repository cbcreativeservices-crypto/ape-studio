/**
 * Toddler run 2 (2026-12-02), area glossary — pins for the pass-2 fixes.
 *
 * 1. Retry on the load-error card refreshes the offline counts (the footer
 *    stayed hidden after a successful Retry until the screen was re-entered).
 * 2. The background save (offlinePrefetch) writes the same content-version and
 *    shown-total marks as the screen's own fresh download — without them the
 *    next Glossary open took its copy for an old one and downloaded the whole
 *    term list (~1.5 MB) again. The marks live in corpusFetch so both share one
 *    constant.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

describe('toddler2 glossary: Retry refreshes the offline footer', () => {
  const src = read('src/screens/glossary/GlossaryScreen.tsx');
  const i = src.indexOf('const reloadCorpus = useCallback(');
  // Bounded at reloadCorpus's OWN deps line (the first `}, [` after it): a later
  // hook with the same deps must not lend this body its refreshOfflineStats()
  // call (checker P2: the old slice passed against the unfixed screen).
  const body = src.slice(i, src.indexOf('\n  }, [', i) + 40);

  it('a successful Retry calls refreshOfflineStats after setEntries', () => {
    assert.ok(i > 0, 'reloadCorpus exists');
    const set = body.indexOf('setEntries(all);');
    const refresh = body.indexOf('refreshOfflineStats();');
    assert.ok(set > 0 && refresh > set, `${set} ${refresh}`);
    assert.match(body, /\}, \[table, refreshOfflineStats\]\);/);
  });

  it('is declared after refreshOfflineStats (no use before its const)', () => {
    assert.ok(src.indexOf('const refreshOfflineStats = useCallback(') < i);
  });
});

describe('toddler2 glossary: the background save marks its term list current', () => {
  const fetchSrc = read('src/features/glossary/corpusFetch.ts');
  const pre = read('src/features/glossary/offlinePrefetch.ts');
  const screen = read('src/screens/glossary/GlossaryScreen.tsx');

  it('the marks are defined once, in corpusFetch, and the screen imports them', () => {
    assert.match(fetchSrc, /export const CORPUS_CONTENT_REV = '/);
    assert.match(fetchSrc, /export const corpusRevKey = /);
    assert.match(fetchSrc, /export const corpusShownKey = /);
    assert.match(fetchSrc, /export async function readShownTotal\(\)/);
    assert.doesNotMatch(screen, /const CORPUS_CONTENT_REV =/);
    assert.doesNotMatch(screen, /async function readShownTotal\(/);
    assert.match(screen, /import \{[^}]*CORPUS_CONTENT_REV[^}]*readShownTotal[^}]*\} from '\.\.\/\.\.\/features\/glossary\/corpusFetch';/);
  });

  it('offlinePrefetch writes both marks right after saving a fresh term list', () => {
    const save = pre.indexOf('await saveTerms(table, terms);');
    const rev = pre.indexOf('await setMeta(corpusRevKey(table), CORPUS_CONTENT_REV);');
    const shown = pre.indexOf('if (shown != null) await setMeta(corpusShownKey(table), String(shown));');
    assert.ok(save > 0 && rev > save && shown > rev, `${save} ${rev} ${shown}`);
    assert.match(pre, /const \[terms, shown\] = await Promise\.all\(\[fetchCorpusTerms\(table\), readShownTotal\(\)\]\);/);
  });
});
