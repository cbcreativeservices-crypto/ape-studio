/**
 * The Pixel walk's first group of findings (2026-12-13..15, owner 2026-12-20: "Fix the first group").
 *
 *   L-A  every lab: after KEEP SOUND OFF a lab's arrival still raised "Audio output is off … PROCEED / CLOSE".
 *        The once-per-session rule (soundSafetyDecision) was read only by the Sound Safety sheet; a learner who
 *        had accepted the sheet went straight to the gate's own popup. The gate now runs the same rule first, and
 *        CLOSE / CANCEL / BACK on its own cards is KEEP SOUND OFF all the same.
 *   C1   Compression: at "STEP 5 DONE" the slider was already on MAKEUP, so more "+" taps finished step 6 unseen.
 *        While a done card is up the slider stays on the finished step's control.
 *   G-C  Gate step 5: NEXT TASK › sat in the scroll, under "SCROLL FOR MORE". It is in the card's foot now,
 *        beside a lone ‹ BACK (S-B: the foot is no taller than before).
 *   D-A / Ph-A  Distortion and Phase step 2: the NOTICE was cut mid-sentence on a squeezed card (rule 65). On a
 *        card with a NOTICE the NOTICE stays whole and fixed; the next task's words and the WHY scroll.
 *   P-B / L-D  Phaser step 3 covered the lit DIPS readout; Limiter's end card covered the GR graph. Placement's
 *        floor for a NOTICE card is the room that keeps its NOTICE whole, so it sits beside what it talks about.
 *        Limiter's last NOTICE ("turns each click down") lights the GR graph.
 */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { describe, it } from 'node:test';

const { laneForDone } = await import('../src/features/lab/walkthrough/laneRequest.ts');
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const GATE = read('src/features/audio/AudioOutputGate.tsx');
const HOST = read('src/features/lab/walkthrough/WalkthroughHost.tsx');
const ACK = read('src/features/audio/soundSafetyAck.ts');
const LIMITER = read('src/screens/lab/walks/limiterWalk.ts');

describe('L-A: an arrival ask stays quiet after a decline, on every gate card', () => {
  it('the rule itself: an auto ask after a decline is refused; a tap for sound still asks', () => {
    assert.match(ACK, /export const SOUND_SAFETY_ASK_AFTER_DECLINE: readonly SoundAskKind\[\] = \['play', 'deliberate'\];/);
    assert.match(ACK, /if \(!soundSafetyMayAsk\(i\.kind, i\.declined, i\.allowed\)\) return 'refuse';/);
    assert.match(ACK, /if \(i\.kind === 'auto' && \(i\.workUnderway \|\| i\.cardOwed\)\) return 'drop';/);
  });
  it('the gate runs it before "Audio output is off" when the sheet is already accepted', () => {
    const req = GATE.slice(GATE.indexOf('requestAudioOutput: () =>'), GATE.indexOf("setPhase(isAcknowledged() ? 'explain' : 'safety');"));
    assert.match(req, /if \(isAcknowledged\(\)\) \{\s*const quiet = soundSafetyDecision\(\{\s*kind: pendingSoundAskKind\(\),\s*declined: isSoundSafetyDeclinedThisSession\(\),/);
    assert.match(req, /if \(quiet !== 'show'\) \{\s*clearSoundAsk\(\);\s*resolve\(false\);\s*return;\s*\}/);
    // after the join branch (a second tap joins the open ask) and before a new ask opens
    assert.ok(req.indexOf('if (resolver.current) {') < req.indexOf('const quiet = soundSafetyDecision('));
    assert.ok(req.indexOf('const quiet = soundSafetyDecision(') < req.indexOf('resolver.current = resolve;'));
  });
  it('CLOSE / CANCEL / BACK on the gate cards is KEEP SOUND OFF for the session', () => {
    assert.match(GATE, /const keepOff = \(\) => \{\s*noteSoundSafetyDeclined\(\);\s*settle\(false\);\s*\};/);
    // the explain, one-time and HOLD cards: scrim, buttons and the Modal's BACK
    assert.equal(GATE.split('onPress={() => keepOff()}').length - 1, 5);
    assert.equal(GATE.split('onRequestClose={() => keepOff()}').length - 1, 3);
    // the Sound Safety sheet keeps its own decline (a 'drop' is not a decline), and a failed write is not one
    assert.equal(GATE.split('onDecline={() => settle(false)}').length - 1, 2);
    assert.match(GATE, /const onHostedBack = \(\) => \{\s*keepOff\(\);/);
  });
});

describe('C1: the slider stays on the finished step while its done card is up', () => {
  it('a done card asks for its own step\'s slider (or none), never the next step\'s', () => {
    assert.match(HOST, /const doneCard = view && \(view\.kind === 'do' \|\| view\.kind === 'free'\) && view\.notice\?\.done \? view\.notice\.step : null;/);
    assert.match(HOST, /const laneWanted = doneCard\s*\? laneOf\(\[\.\.\.\(restore\?\.tap \?\? \[\]\), \.\.\.list\(doneCard\.anchor\), \.\.\.\(doneCard\.tapTargets \?\? \[\]\)\]\)\s*: leadLane/);
    assert.match(HOST, /: laneWanted;\s*if \(lane\) requestLane\(lane\);/);
  });
  it('G1-4: a step with two sliders keeps the one moved last; a restore line still brings its own', () => {
    const ratioStep = ['lane:thresh', 'bezel:thresh', 'lane:ratio', 'comp.gr'];
    assert.equal(laneForDone([], ratioStep, 'ratio'), null);
    assert.equal(laneForDone([], ratioStep, 'thresh'), null);
    // not one of its own (or no rack lane): the finished step's first, as before
    assert.equal(laneForDone([], ratioStep, 'makeup'), 'thresh');
    assert.equal(laneForDone([], ratioStep, null), 'thresh');
    assert.equal(laneForDone(['lane:thresh'], ratioStep, 'ratio'), 'thresh');
    assert.equal(laneForDone([], ['comp.gr'], 'ratio'), null);
    // read as the card comes up, never a dependency: a slider the student picks afterwards is not taken away
    assert.match(HOST, /laneForDone\(restore\?\.tap \?\? \[\], \[\.\.\.list\(doneCard\.anchor\), \.\.\.\(doneCard\.tapTargets \?\? \[\]\)\], getRackLane\(\)\)/);
    assert.match(HOST, /\}, \[cardKey, laneWanted\]\);/);
  });
});

describe('G-C + S-B: NEXT TASK › is in the foot, never in a scroll', () => {
  it('the words block no longer holds the button; the foot does, beside a lone BACK', () => {
    const words = HOST.slice(HOST.indexOf('const wordsEl = ('), HOST.indexOf('const nextTaskBtn ='));
    assert.doesNotMatch(words, /onDropNotice|onRevealNext/);
    const foot = HOST.slice(HOST.indexOf('const ctlEl = ('), HOST.indexOf('const moreCue = '));
    assert.match(foot, /\{nextTaskBtn && !taskInRow \? nextTaskBtn : null\}/);
    assert.match(foot, /\{taskInRow \? <View style=\{styles\.navTask\}>\{nextTaskBtn\}<\/View> : null\}/);
    assert.match(HOST, /const taskInRow = nextTaskBtn != null && nav && !fwd;/);
    assert.match(HOST, /revealNext: \{ minHeight: 34, justifyContent: 'center' \},/);
    assert.doesNotMatch(HOST, /revealNext: \{[^}]*position: 'absolute'/);
  });
});

describe('D-A / Ph-A / P-B / L-D: a NOTICE card keeps its NOTICE whole and sits beside what it names', () => {
  it('noticeWhole: head, DONE and NOTICE fixed; the next task and the WHY scroll; the foot fixed', () => {
    assert.match(HOST, /const noticeWhole = squeezed && maxHeight != null && noticeWholeMin > 0 && maxHeight >= noticeWholeMin;/);
    assert.match(
      HOST,
      /\{noticeWhole \? \(\s*<>\s*\{topEl\}\s*<ScrollView ref=\{squeezeRef\}[^>]*>\s*\{wordsEl\}\s*\{hasScroll && !whyFolded \? scrollInner : null\}\s*<\/ScrollView>\s*\{moreCue\}\s*<\/>\s*\) : squeezed && keepWords \? \(/,
    );
    // the NOTICE is in topEl (fixed), never in wordsEl
    const top = HOST.slice(HOST.indexOf('const topEl = ('), HOST.indexOf('const scrollInner = ('));
    assert.match(top, /firstSentence\(noticeOf\.step\.notice\)\[0\]/);
    assert.match(top, /firstSentence\(noticeOf\.step\.notice\)\[1\]/);
  });
  it('placement\'s floor for a NOTICE card is the room that keeps the NOTICE whole', () => {
    assert.match(HOST, /const placeFloor = noticeWholeMin > 0 \? Math\.min\(fixedH, noticeWholeMin\) : fixedH;/);
    assert.match(HOST, /if \(natural > 0\) onHeight\(natural, placeFloor, compact\);/);
    assert.match(HOST, /const NOTICE_WHOLE_WINDOW = 56;/);
  });
  it('Limiter\'s last NOTICE lights the GR graph with OUT', () => {
    const last = LIMITER.slice(LIMITER.indexOf("id: 'limiter.lookahead'"));
    assert.match(last.slice(0, last.indexOf('    },')), /noticeAnchor: \['limit\.out', 'limit\.gr'\],/);
  });
});

describe('N16 (owner 2026-12-20, "Yes, those labs only"): Grounding, Safety and Electronics keep the 11-29 card rule', () => {
  it('the effects labs\' rule is off unless a page asks for it, and off gives the old floor and layout', () => {
    assert.match(HOST, /session,\n  noticeBeside = false,\n\}: \{/);
    assert.match(HOST, /onToggleMore,\n  noticeBeside = false,\n\}: \{/);
    assert.match(HOST, /noticeBeside=\{noticeBeside\}/);
    // noticeWholeMin 0 → noticeWhole false and placeFloor = fixedH
    assert.match(HOST, /const noticeWholeMin =\n    noticeBeside && !compact && /);
  });
  it('only LabShell (the effects labs) turns it on', () => {
    const walk = (dir: string): string[] =>
      readdirSync(new URL(`../${dir}/`, import.meta.url), { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? walk(`${dir}/${e.name}`) : e.name.endsWith('.tsx') ? [`${dir}/${e.name}`] : [],
      );
    const hosts = walk('src/screens').filter((p) => /<WalkthroughHost\b/.test(read(p)));
    assert.deepEqual(hosts.filter((p) => /<WalkthroughHost\b[^>]*noticeBeside/.test(read(p))), ['src/screens/lab/LabShell.tsx']);
    for (const lab of ['grounding', 'safety', 'electronics']) assert.ok(hosts.some((p) => p.startsWith(`src/screens/lab/${lab}/`)), lab);
  });
});
