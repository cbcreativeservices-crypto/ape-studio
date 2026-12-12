/**
 * Rulings fix round, area "shared" (owner rulings 2026-12-02,
 * NOTES/OWNER_RULINGS_20261202.md › shared):
 *  R1 Signal Generator hearing warning: only OK starts the tone; Cancel,
 *     scrim and BACK start nothing (levelHearingWarning.ts).
 *  R2 copy.ts calcFreeAllowance is built from CALC_WEEKLY_LIMIT (held in copy.ts,
 *     pinned equal to calcUsage.ts; no new start-graph module).
 *  R3 The Profile AUDIO OUTPUT · ON hint only names auto-mutes that happen.
 *  R4 (lead) A dialog with an empty body draws no body (AppDialog + web fallback).
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CALC_WEEKLY_LIMIT, COPY } from '../src/lib/copy.ts';
import {
  audioOnHint,
  muteOnLeaveEnabled,
  setMuteOnLeave,
  subscribeMuteOnLeave,
} from '../src/features/audio/leaveAppMute.ts';

const ROOT = join(import.meta.dirname, '..');
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');

describe('R1 — only OK on the hearing warning starts the sound', () => {
  const src = read('src/features/audio/levelHearingWarning.ts');
  it('uses a two-button confirm: OK runs onProceed, cancel runs onCancel only', () => {
    assert.match(src, /import \{ confirmDialog \} from '\.\.\/\.\.\/lib\/confirm';/);
    assert.doesNotMatch(src, /\bnotify\(/);
    assert.match(
      src,
      /export function playWithHearingWarning\(onProceed: \(\) => void, onCancel\?: \(\) => void\): void \{\s*confirmDialog\(LEVEL_HEARING_WARNING_TITLE, LEVEL_HEARING_WARNING_BODY, 'OK', onProceed, \{\s*cancelText: 'Cancel',\s*onCancel,\s*\}\);/,
    );
  });
  it('confirmDialog sends the scrim and BACK to onCancel, never to yes', () => {
    const dlg = read('src/components/AppDialog.tsx');
    assert.match(dlg, /style=\{styles\.scrim\} onPress=\{\(\) => resolve\('cancel'\)\}/);
  });
  it('Signal Generator clears its start latch on Cancel, so START is never left dead', () => {
    // Cross-area (tools): SignalGenScreen must pass an onCancel that clears
    // startPendingRef. Before the ruling every dismissal ran onStart, whose
    // finally cleared it; now a Cancel would leave the latch set for good.
    const sg = read('src/screens/tools/SignalGenScreen.tsx');
    assert.match(
      sg,
      /playWithHearingWarning\(\s*\(\) => void onStart\(\),\s*\(\) => \{\s*startPendingRef\.current = false;\s*\},?\s*\)/,
    );
  });
});

describe('R2 — the calculator allowance sentence follows CALC_WEEKLY_LIMIT', () => {
  it('copy.ts builds the sentence from the shared constant', () => {
    const copy = read('src/lib/copy.ts');
    assert.match(copy, /^export const CALC_WEEKLY_LIMIT = \d+;$/m);
    assert.match(copy, /calcFreeAllowance: `Free use also includes \$\{CALC_WEEKLY_LIMIT\} calculations a week\.`/);
    assert.equal(COPY.calcFreeAllowance, `Free use also includes ${CALC_WEEKLY_LIMIT} calculations a week.`);
  });
  it('the leaf constant equals the counting code in calcUsage.ts', () => {
    const usage = read('src/features/lab/calcUsage.ts');
    const m = usage.match(/export const CALC_WEEKLY_LIMIT = (\d+);/);
    assert.ok(m, 'calcUsage.ts still declares its counting limit');
    assert.equal(Number(m[1]), CALC_WEEKLY_LIMIT);
  });
  it('copy.ts stays import-free (it is read by node tests and is in the start graph)', () => {
    assert.doesNotMatch(read('src/lib/copy.ts'), /^import /m);
  });
});

describe('R3 — the AUDIO OUTPUT · ON hint is true for every setting', () => {
  it('names leaving the app only when that setting is on, and idle only when not bypassed', () => {
    assert.equal(
      audioOnHint({ muteOnLeaveOn: true, idleBypass: false, idleMin: 20 }),
      'Shake to mute · mutes itself after 20 min untouched, when you leave the app, or when the app restarts',
    );
    assert.equal(
      audioOnHint({ muteOnLeaveOn: false, idleBypass: false, idleMin: 20 }),
      'Shake to mute · mutes itself after 20 min untouched or when the app restarts',
    );
    assert.equal(
      // The keep-on box also keeps output on when leaving (owner 2026-12-11).
      audioOnHint({ muteOnLeaveOn: true, idleBypass: true, idleMin: 20 }),
      'Shake to mute · mutes itself when the app restarts',
    );
    assert.equal(
      audioOnHint({ muteOnLeaveOn: false, idleBypass: true, idleMin: 20 }),
      'Shake to mute · mutes itself when the app restarts',
    );
  });
  it('the row reads the setting live and no longer says "or on reopen"', () => {
    const row = read('src/features/audio/AudioOutputRow.tsx');
    assert.doesNotMatch(row, /on reopen/);
    assert.match(row, /useSyncExternalStore\(subscribeMuteOnLeave, muteOnLeaveEnabled, muteOnLeaveEnabled\)/);
    assert.match(row, /audioOnHint\(\{ muteOnLeaveOn, idleBypass: isIdleBypass\(\), idleMin: IDLE_MIN \}\)/);
  });
  it('setMuteOnLeave tells subscribers about a real change only', () => {
    const before = muteOnLeaveEnabled();
    let calls = 0;
    const off = subscribeMuteOnLeave(() => {
      calls += 1;
    });
    try {
      setMuteOnLeave(before);
      assert.equal(calls, 0);
      setMuteOnLeave(!before);
      assert.equal(calls, 1);
      assert.equal(muteOnLeaveEnabled(), !before);
    } finally {
      off();
      setMuteOnLeave(before);
    }
  });
});

describe('R4 — an empty dialog body draws nothing', () => {
  it('AppDialog renders the body Text only when there is text', () => {
    const dlg = read('src/components/AppDialog.tsx');
    assert.match(dlg, /\{req\.body \? <Text style=\{styles\.body\}>\{req\.body\}<\/Text> : null\}/);
    assert.doesNotMatch(dlg, /^\s*<Text style=\{styles\.body\}>\{req\.body\}<\/Text>/m);
  });
  it('the web fallbacks show the title alone when the body is empty', () => {
    const c = read('src/lib/confirm.ts');
    assert.match(c, /window\.confirm\(body \? `\$\{title\}\\n\\n\$\{body\}` : title\)/);
    assert.match(c, /window\.alert\(body \? `\$\{title\}\\n\\n\$\{body\}` : title\)/);
    assert.doesNotMatch(c, /window\.(confirm|alert)\(`\$\{title\}\\n\\n\$\{body\}`\)/);
  });
});
