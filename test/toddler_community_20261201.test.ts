/**
 * Toddler run 2026-12-01, pass 1, area "community". One block per bug; the
 * write-up is in the run's notes (TODDLER_P1_community.md).
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
/** Source with comments blanked, so a comment can never satisfy a check. */
const code = (p: string) =>
  read(p)
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:'"])\/\/[^\n]*/g, (m, pre) => pre + ' '.repeat(m.length - pre.length));

describe('T1-01: the member sheet closes its composer and report box with it', () => {
  const F = 'src/screens/directory/AudioCommunityDirectoryScreen.tsx';
  it('the no-member reset also closes the contact composer and the report box', () => {
    const src = code(F);
    const reset = /if \(!token\) \{([\s\S]*?)return;\s*\}/.exec(src);
    assert.ok(reset, 'the reset branch is there');
    assert.match(reset[1], /setContactOpen\(false\)/);
    assert.match(reset[1], /setReportOpen\(false\)/);
  });
});

describe('T1-02: a linked lab is posted only from the form that shows LINK A LAB', () => {
  const F = 'src/screens/directory/forum/ForumAskScreen.tsx';
  it('the lab picker shows on the question form only', () => {
    assert.match(code(F), /!edit && !labThread && form === 'question' \? \(\s*<View>\s*<FieldLabel>LINK A LAB/);
  });
  it('submitPost sends labKey only for the question form', () => {
    const src = code(F);
    assert.match(src, /labKey: lab && form === 'question' \? labKeyOf\(lab\) : null/);
    assert.doesNotMatch(src, /labKey: lab \? labKeyOf\(lab\) : null/);
  });
});

describe('T1-03: a stalled session read never erases the standing notice', () => {
  const F = 'src/features/moderation/api.ts';
  it('readMyStanding answers "could not ask" when the session read stalled', () => {
    const src = code(F);
    const fn = src.slice(src.indexOf('export async function readMyStanding'));
    assert.match(fn, /safeSessionResult\(supabase\.auth\.getSession\(\), 'fetchMyStanding'\)/);
    assert.match(fn, /if \(timedOut\) return \{ ok: false \};/);
    assert.ok(fn.indexOf('if (timedOut) return { ok: false };') < fn.indexOf('standing: null'), 'unknown is decided before "no standing"');
    assert.doesNotMatch(src, /hasSafeSession/);
  });
});

describe('T1-04: a failed forum search can be tried again without retyping', () => {
  const F = 'src/screens/directory/forum/ForumHomeView.tsx';
  it('the search re-runs on retry, and its failed face offers RETRY', () => {
    const src = code(F);
    const hook = src.slice(src.indexOf('function useSearch'), src.indexOf('function SearchResults'));
    assert.match(hook, /\}, \[query, attempt\]\);/);
    assert.match(hook, /const retry = useCallback\(\(\) => setAttempt\(\(n\) => n \+ 1\), \[\]\);/);
    const face = src.slice(src.indexOf("if (hits.face === 'unreadable')"));
    assert.match(face.slice(0, 400), /<RetryOrSignIn message=\{hits\.error\} onRetry=\{hits\.retry\} \/>/);
    // Checker: a KNOWN guest shown SIGN IN reads sign-in words, not the error (UI-3-04).
    assert.match(face.slice(0, 400), /text=\{guest \? FORUM_SIGN_IN_TO_SEE : \(hits\.error \?\? ''\)\}/);
    const results = src.slice(src.indexOf('function SearchResults'));
    assert.ok(results.indexOf('useGuestWording()') < results.indexOf("if (hits.face === 'loading'"), 'hook before any early return');
  });
});
