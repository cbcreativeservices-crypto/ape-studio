/**
 * Owner 2026-12-11 (text review 13-52, "Yes, do both"): safety sign-offs,
 * consent for a minor and missing rights are blockers that must be FIXED. A
 * recorded acceptance never clears them, and the accept sheet says so.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

const READINESS = read('src/features/production/readiness.ts');
const MUST_FIX_RULES = new Set(
  [...(/MUST_FIX_RULES[^=]*= new Set\(\[([\s\S]*?)\]\)/.exec(READINESS)?.[1] ?? '').matchAll(/'([^']+)'/g)].map((m) => m[1]),
);

describe('must-fix production blockers', () => {
  it('names the safety, consent and rights rules, and only those', () => {
    assert.deepEqual([...MUST_FIX_RULES].sort(), [
      'build-rights-unresolved',
      'people-minor-no-consent',
      'people-power-no-electrician',
      'people-rigging-no-rigger',
      'readiness-hazard-uncontrolled',
      'readiness-power-not-signed',
      'readiness-rigging-not-signed',
      'readiness-rights-missing',
    ]);
    assert.match(READINESS, /return !MUST_FIX_RULES\.has\(f\.ruleId\);/);
  });
  it('every must-fix rule exists as a blocker in the lab data', () => {
    const data = ['preprod/stage3', 'preprod/stage6', 'postprod/stage5']
      .map((s) => read(`src/features/production/${s}.data.ts`)).join('\n');
    for (const id of MUST_FIX_RULES) assert.match(data, new RegExp(`ruleId: "${id}"`), id);
  });
  it('an acceptance cannot clear a must-fix blocker', () => {
    assert.match(READINESS, /function isAccepted[\s\S]*?if \(!canAcceptBlocker\(f\)\) return false;/);
  });
  it('the sheet refuses must-fix blockers and warns on the others', () => {
    const sheet = read('src/screens/lab/production/AcceptConditionSheet.tsx');
    assert.match(sheet, /const ready = !mustFix &&/);
    assert.match(sheet, /This one cannot be accepted\./);
    assert.match(sheet, /must be fixed, not accepted here\./);
  });
});
