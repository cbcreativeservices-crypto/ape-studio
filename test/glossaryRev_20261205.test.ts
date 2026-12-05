/**
 * Comp A 2026-12-05 (owner GO): 130 British names in `also_called` and 11,262
 * body sentences rewritten. One content revision drives every device copy:
 * the term list (corpusFetch CORPUS_CONTENT_REV), the saved definitions
 * (offlinePrefetch defs_rev, rechecked at once) and the notification term
 * batch (localSchedule TERM_BATCH_REV).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (file: string) => readFileSync(file, 'utf8').replace(/\r\n/g, '\n');

const rev = (file: string, name: string) => {
  const m = read(file).match(new RegExp(`export const ${name} = '([^']+)';`));
  assert.ok(m, `${file}: ${name}`);
  return m![1];
};

test('the corpus revision is raised for the 2026-12-05 server changes', () => {
  assert.equal(rev('src/features/glossary/corpusFetch.ts', 'CORPUS_CONTENT_REV'), '2026-12-05-british-names');
});

test('the notification term batch follows the same revision', () => {
  assert.equal(
    rev('src/features/notifications/localSchedule.ts', 'TERM_BATCH_REV'),
    rev('src/features/glossary/corpusFetch.ts', 'CORPUS_CONTENT_REV'),
  );
  const s = read('src/features/notifications/localSchedule.ts');
  assert.match(s, /cached\.rev === TERM_BATCH_REV && Date\.now\(\) - cached\.at < TERM_BATCH_TTL_MS/);
  assert.match(s, /JSON\.stringify\(\{ at: Date\.now\(\), rev: TERM_BATCH_REV, items \}\)/);
});
