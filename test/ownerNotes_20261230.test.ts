// Owner's clipboard notes, 2026-12-30.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { swipeStep } from '../src/screens/awards/swipeStep.ts';
const rd = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

describe('stepping through certificates and programs without closing', () => {
  const s = rd('src/screens/awards/CredentialDetailModal.tsx');
  it('PREVIOUS / NEXT, and a swipe that steps only on release', () => {
    assert.match(s, /‹ PREVIOUS/);
    assert.match(s, /NEXT ›/);
    assert.match(s, /onTouchCancel: \(e: GestureResponderEvent\) => finish\(e, true\)/);
    assert.match(s, /onTouchEnd: \(e: GestureResponderEvent\) => finish\(e, false\)/);
  });
  it('a real thumb slants: the vertical scroll takes the touch early, and the swipe still counts', () => {
    assert.equal(swipeStep(-200, 0, false), 1);
    assert.equal(swipeStep(200, 60, false), -1);
    assert.equal(swipeStep(-22, 9, true), 1, 'taken by the scroll view after 9 dp of slant');
    assert.equal(swipeStep(14, -9, true), -1);
    assert.equal(swipeStep(-4, 9, true), 0, 'reading: heads down first');
    assert.equal(swipeStep(9, 9, true), 0);
    assert.equal(swipeStep(-27, 10, false), 0, 'small drift');
    assert.equal(swipeStep(-60, 200, false), 0);
  });
  it('a step slides like our other swipes: the page moves only when `slot` changes', () => {
    assert.match(s, /setSlot\(\(n\) => n \+ dir\);\s*onStep\(dir\);/);
    const slide = rd('src/screens/awards/StepSlide.tsx');
    assert.match(slide, /toValue: -slot \* width,\s*duration: STEP_SLIDE_MS/);
    assert.match(slide, /useReduceMotionNav\(\)/);
    assert.doesNotMatch(slide, /onTouch|PanResponder|ScrollView/);
  });
  it('nothing follows the finger (owner 2026-09-30)', () => {
    assert.doesNotMatch(s.slice(s.indexOf('import ')), /PanResponder\.create|detailSwipe'|pagingEnabled|translateX/);
  });
  it('both ways in hand over the neighbors', () => {
    for (const f of ['src/screens/awards/AwardsScreen.tsx', 'src/screens/courses/StudyAreaExplore.tsx']) assert.match(rd(f), /prev=\{[\s\S]*?next=\{[\s\S]*?onStep=\{/);
  });
});

describe('the two keys to find first are lit', () => {
  it('ADVANCED TUNER and DIGITAL', () => {
    assert.match(rd('src/screens/tools/FrequencyCounterScreen.tsx'), /label=\{'ADVANCED\\nTUNER'\}[\s\S]{0,120}\n\s+lit\n/);
    assert.match(rd('src/screens/tools/SplMeterScreen.tsx'), /<GlassButton lit label="DIGITAL ›"/);
  });
});

describe('SPL Meter SLOW', () => {
  const s = rd('src/screens/tools/SplMeterScreen.tsx');
  it('prints the engine’s 1-second average once a second; needle and LED stay live', () => {
    assert.match(s, /const SLOW_REFRESH_MS = 1000;/);
    assert.match(s, /setSlowDb\(selectedLevelDb\(m, w, 'slow'\)\)/);
    assert.match(s, /if \(response === 'slow'\) return Number\.isFinite\(slowDb\) \? slowDb : null;/);
    assert.match(s, /const lvl = r === 'avg5' \? avg5Ref\.current : selectedLevelDb\(m, w, r\);/);
    assert.match(rd('modules/ape-dsp/ios/core/EngineHub.hpp'), /aSlow_\.configure\(1\.0, fs\);/);
  });
});

describe('SOURCE is the first key, far left ("You always start with your sound source")', () => {
  it('every effect lab: put in front, and the lane still opens on the lab’s own fader', () => {
    const s = rd('src/screens/lab/FxLabScreen.tsx');
    assert.equal((s.match(/dockParams\.unshift\(\{\s*kind: '(fader|options)',\s*id: 'src'/g) ?? []).length, 2);
    assert.match(s, /initialParam: faderParam \? String\(faderParam\.paramId\) : ''/);
  });
  it('the other labs that choose a sound', () => {
    const first = (p: string, re: RegExp) => assert.match(rd(p), re, p);
    first('src/screens/lab/foundations/FoundationsPlaygroundScreen.tsx', /params: DockParam\[\] = \[\s*\{\s*kind: 'group',\s*id: 'source'/);
    first('src/screens/lab/BinauralLabScreen.tsx', /params: \[\s*\{\s*kind: 'group',\s*id: 'src'/);
    first('src/screens/lab/SignalChainLabScreen.tsx', /params: \[\s*\{\s*kind: 'options',\s*id: 'source'/);
    first('src/screens/lab/miking/pages/PTwoMic.tsx', /params: DockParam\[\] = \[\s*\{\s*kind: 'options',\s*id: 'source'/);
    first('src/screens/lab/mastering/modules/mod6Loudness.tsx', /params: \[\s*flipFader\(\{ id: 'sig'/);
    assert.equal((rd('src/screens/lab/meter/modules/modMeterA.tsx').match(/params: DockParam\[\] = \[\n\s*signalParam\(/g) ?? []).length, 4);
  });
});

describe('the certificate name: check it first, then it locks', () => {
  it('the exam page shows the name, and speaks of a lock only when the server has one', () => {
    const s = rd('src/screens/exam/ExamBriefing.tsx');
    assert.match(s, /THE NAME ON YOUR CERTIFICATE/);
    assert.match(s, /\{lock === 'open' && name \? 'When you earn your first certificate, this name locks\./);
  });
  it('a failed question never reads as locked, and a late edit puts the saved name back', () => {
    assert.match(rd('src/features/profile/api.ts'), /return !error && \(data === 'open' \|\| data === 'locked'\) \? data : null;/);
    assert.match(rd('src/screens/profile/ProfileScreen.tsx'), /onRegistryNameLocked\(\(\) => \{\s*setNameLocked\(true\);\s*void fetchMyRegistryName\(\)/);
  });
});

describe('the sound reminder', () => {
  it('the owner’s wording, once in each of three labs', () => {
    const intros = rd('src/features/intro/screenIntros.ts');
    assert.match(intros, /title: 'First lesson in audio',\n\s+body: 'Never assume a system is ready, or that its sound is off\. Check the levels and mutes first\.'/);
    for (const [f, k] of [['SignalChainLabScreen.tsx', 'Chain'], ['gain/GainLabHomeScreen.tsx', 'Gain'], ['soundsystems/SoundSystemsLabScreen.tsx', 'Systems']]) {
      assert.match(rd(`src/screens/lab/${f}`), new RegExp(`<SoundOnReminder introKey="soundReminder${k}" />`));
    }
  });
});

describe('a dock key keeps its ▸ after a shrunk label on a phone ("MONO CHECK…", Pixel, 2026-12-30)', () => {
  it('the phone keeps more room; the web and a label that already fits are as before', async () => {
    const { dockLabelFit, dockLabelFitFor, LABEL_FIT_MARGIN_PX } = await import('../src/screens/lab/rack/dockFit.ts');
    const long = [12, 82, 64, 70.5, 81, 5.5] as const;
    const usual = dockLabelFit(...long, LABEL_FIT_MARGIN_PX);
    const phone = dockLabelFitFor(false, ...long);
    assert.deepEqual(dockLabelFitFor(true, ...long), usual);
    assert.ok(phone.fs < usual.fs && phone.fs >= 9, `${phone.fs} < ${usual.fs}`);
    assert.equal(dockLabelFitFor(false, 12, 50, 64, 40, 50, 3).fs, 12);
  });
  it('a label only the usual rule can hold is still held', async () => {
    const { dockLabelFitFor } = await import('../src/screens/lab/rack/dockFit.ts');
    for (let avail = 40; avail < 80; avail += 0.5) {
      const web = dockLabelFitFor(true, 12, 82, avail, 70.5, 81, 5.5);
      const phone = dockLabelFitFor(false, 12, 82, avail, 70.5, 81, 5.5);
      assert.ok(web.fs === 12 ? phone.fs === 12 : phone.fs < 12, `${avail}`);
    }
  });
});

describe('the reminder never shares the screen with the Sound Safety warning (Pixel, 2026-12-30)', () => {
  it('a hold lasts until its own ask is over', async () => {
    const { holdForArrivalAsk, isArrivalAskPending } = await import('../src/features/audio/arrivalAsk.ts');
    const a = holdForArrivalAsk();
    const b = holdForArrivalAsk();
    a();
    a();
    assert.equal(isArrivalAskPending(), true);
    b();
    assert.equal(isArrivalAskPending(), false);
  });
  it('the lab holds from arrival to the ask, and the reminder waits for it', () => {
    const shell = rd('src/screens/lab/LabShell.tsx');
    assert.match(shell, /arrivalOver\.current = holdForArrivalAsk\(\);\s*return \(\) => arrivalOver\.current\(\);/);
    assert.match(shell, /void requestAudioOutput\(\);\s*arrivalOver\.current\(\);/);
    assert.match(shell, /if \(walkHold === true\) arrivalOver\.current\(\);/);
    const rem = rd('src/features/lab/SoundOnReminder.tsx');
    assert.match(rem, /!isArrivalAskPending\(\)/);
    assert.match(rem, /if \(clear && clearRef\.current\) setUp\(true\);/);
  });
});
