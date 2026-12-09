/**
 * Code audit 2026-12-08 (correctness): four bugs, each fixed at its root.
 *  1. A purchase after the paywall's TRY AGAIN had no purchase listener.
 *  2. A quiz submitted offline whose device save failed could not be resubmitted.
 *  3. A guide card froze in "the beat" when its timer fired a few ms early.
 *  4. A calculator week that starts in the future never expired.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const code = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');

describe('1. TRY AGAIN on the paywall registers the purchase listeners', () => {
  const p = code('src/features/commercial/purchase.ts');
  it('one shared afterConnect registers the listeners and loads the products', () => {
    const body = p.slice(p.indexOf('function afterConnect('), p.indexOf('export function detachPaywallHandlers'));
    assert.match(body, /if \(listeners\.length === 0\) \{/);
    assert.match(body, /iap\.purchaseUpdatedListener\(/);
    assert.match(body, /connected = true;\s*void loadStoreProducts\(\);/);
  });
  it('both the first connect and the retry call it', () => {
    const init = p.slice(p.indexOf('export async function initPurchases'), p.indexOf('function afterConnect('));
    assert.match(init, /afterConnect\(iap\);\s*return true;/);
    const retry = p.slice(p.indexOf('export async function retryStoreConnection'));
    assert.match(retry.slice(0, retry.indexOf('\n}')), /iap\.initConnection\(\), 'iap\/initConnection', 15000\);\s*afterConnect\(iap\);\s*return true;/);
  });
});

describe('2. A quiz whose offline save failed keeps retrying with its finish time', () => {
  const q = code('src/screens/quiz/QuizScreen.tsx');
  it('the finish time is kept and a 15 s loop resubmits with it', () => {
    assert.match(q, /const finishMs = submittedAtMs \?\? Date\.now\(\);/);
    assert.match(q, /retryFinishMsRef\.current = finishMs;\s*setRetryFinishMs\(finishMs\);/);
    assert.match(q, /void doSubmitRef\.current\(retryFinishMs\);\s*\}, 15000\);/);
  });
  it('the learner is told once, and never asked to tap a Submit the screen does not have', () => {
    assert.match(q, /if \(!already\) \{\s*notify\(\s*'Could not save your answers'/);
    assert.ok(!q.includes('Stay on this screen and try again once you are back online'));
  });
  it('the loop stops on success, on a queued save and on a server refusal', () => {
    assert.ok((q.match(/setRetryFinishMs\(null\)/g) ?? []).length >= 3);
  });
});

describe('3. An early beat timer re-arms instead of freezing the card', () => {
  const h = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
  it('endBeat waits out what is left of the beat', () => {
    const body = h.slice(h.indexOf('const endBeat = useCallback('), h.indexOf('endBeatRef.current = endBeat;'));
    assert.match(body, /const due = gateRef\.current\?\.due\(\);\s*if \(due != null && Date\.now\(\) < due\) \{\s*beatTimer\.current = setTimeout\(\(\) => endBeatRef\.current\(\), due - Date\.now\(\) \+ 1\);\s*return;\s*\}/);
    assert.ok(body.indexOf('return;') < body.indexOf('setBeat(null);'), 'the green check stays until the beat is really over');
  });
});

describe('4. The calculator week ends after 7 days, or at once if it starts in the future', () => {
  // calcUsage.ts imports the app's Supabase client, so the rule is read from
  // its source and run here as written.
  const c = code('src/features/lab/calcUsage.ts');
  const m = c.match(/export function windowOver\(windowStart: number, now: number\): boolean \{\s*return ([^;]+);/);
  it('the rule is one helper', () => assert.ok(m, 'windowOver'));
  const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
  const windowOver = new Function('windowStart', 'now', 'WEEK_MS', `return ${m![1]};`) as (a: number, b: number, w: number) => boolean;
  const now = Date.UTC(2026, 11, 8);
  it('a window inside the week holds', () => assert.equal(windowOver(now - WEEK_MS + 1, now, WEEK_MS), false));
  it('a week-old window is over', () => assert.equal(windowOver(now - WEEK_MS, now, WEEK_MS), true));
  it('a window from a clock that ran ahead is over', () => assert.equal(windowOver(now + 60_000, now, WEEK_MS), true));
  it('both readers use it', () => {
    assert.equal((c.match(/if \(!cur \|\| windowOver\(cur\.windowStart, now\)\) \{/g) ?? []).length, 2);
  });
});

describe('5. (toddler run) A guest on the Forum tab is not told the forum failed to load', () => {
  const f = code('src/screens/directory/forum/forumBits.tsx');
  it('the failure heading shows only to someone whose read really failed', () => {
    assert.match(f, /\{guest \? null : <Text style=\{st\.faceHead\}>This could not be loaded<\/Text>\}/);
    assert.match(f, /<Text style=\{st\.faceText\}>\{guest \? FORUM_SIGN_IN_TO_SEE : error\}<\/Text>/);
  });
});
