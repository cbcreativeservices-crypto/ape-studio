/**
 * THE OWNER'S REVIEW OF THE COMPRESSION GUIDE, 2026-12-04: SEVEN RULINGS, PINNED.
 *
 * He walked the guide in the browser and sent seven points. Each is a rule for every lab's guide (rulebook 65):
 *   1. "ratio settings are moving the threshold line up and down in the GR reduction display" and, of the FULL GR
 *      card, "this is not usual on compressors and should not get an explanation like it matters ... it is only
 *      explaining the screen". His pick: "Remove the line". A drawing aid is never taught as a concept, and never
 *      drawn in the color and dashes of a real control's line.
 *   2. "there should be not static bars up top while moving bars (sound image) moves by on top of the static ones...
 *      this is confusing". The CLICK travels like the sound event; nothing stands still under a moving bar.
 *   3. "THERE CAN ONLY BE ONE FIRST TIME!! in the instructions".
 *   4. On a done card: "The text in the container is cutoff and does not scroll down to read it."
 *   5. "It asks to tap SPEED, but speed is not highlighted below - it is grayed out. If the instruction askes user to
 *      tap or change something at a step, that function must be availble and readily found - and not
 *      hidden/darkened out."
 *   6. "I did all steps in STEP 4 and there was no confirmation or a green text (success...) type message - same for
 *      step 5, 6".
 *   7. "there is no conclusion to the walk through stating it is complete and the user is being dropped off on the
 *      starting screen again."
 * Sections 5 (steps 4 to 6 complete stopped) and 19 (no FULL GR) of test/walkthroughCompression_20261129 hold the
 * lab's own half; this file holds the engine's and the drawing's.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier)) {
      const candidate = new URL(specifier + '.ts', context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const HOST = read('src/features/lab/walkthrough/WalkthroughHost.tsx');
const ANIM = read('src/screens/lab/fxAnim.tsx');
const BOOK = read('docs/walkthrough/CALLOUT_RULEBOOK.md');
const { COMPRESSION_WALK } = await import('../src/screens/lab/walks/compressionWalk.ts');
const { LAB_LESSONS } = await import('../src/features/lab/guidedLessons/content.ts');
const SG = await import('../src/features/lab/walkthrough/segue.ts');
const F = await import('../src/features/lab/walkthrough/flow.ts');
const RQ = await import('../src/features/lab/walkthrough/requires.ts');
const walk = COMPRESSION_WALK!;
const START = { thresh: -40, ratio: 4, attack: 0.5, release: 30, makeup: 0, source: 'burst', playing: false, tempo: 120 } as Record<string, number | string | boolean>;

describe('2. the CLICK travels: no static bars with a moving bar over them', () => {
  const comp = ANIM.slice(ANIM.indexOf('function CompFlow('), ANIM.indexOf('// A clean sine travels in'));
  it('IN and OUT draw the CLICK on a travelling tape, at the sound event’s own direction', () => {
    assert.match(ANIM, /function compClickTape\(p: SkPathT, x0: number, x1: number, seg0: number, now: number, msPerPx: number, pk: number, periodMs: number, A: number, mid: number\): void \{/);
    // the time at a path position is now minus its distance: the newest sound is at the left, it moves right
    assert.match(ANIM, /const t = now - \(seg0 \+ \(c \+ 0\.5\) \* cw\) \* msPerPx;/);
    assert.match(comp, /if \(ping\) \{\s*(?:\/\/[^\n]*\n\s*)*compClickTape\(p, inX0, inX1, 0, hitNowMs\(clock\.value, g\) \+ inLen \* grMsPerPx, grMsPerPx, PING_PEAK, periodMs, A, mid\);/);
    assert.match(comp, /if \(ping\) \{\s*(?:\/\/[^\n]*\n\s*)*compClickTape\(p, outX0, outX1, inLen, hitNowMs\(clock\.value, g\) \+ inLen \* grMsPerPx, grMsPerPx, outPk\.value, periodMs, A, mid\);/);
  });
  it('no NOW bar sweeps over it, on the wave box or the GR graph; only the steady sources keep one', () => {
    assert.match(comp, /if \(burst \|\| ping\) return p(?:\.build\(\))?;/);
    // (the SOUND EVENT has its own white NOW line since owner 2026-12-05, "NOW bar sweeps the note"; not the CLICK)
    assert.match(comp, /\{burst \? \(\s*<Text[^>]*>WHITE LINE = NOW<\/Text>\s*\) : ping \? null : \(\s*<>\s*<Text[^>]*>0 s<\/Text>\s*<Text[^>]*>BAR = NOW<\/Text>/);
    // the GR under OUT travels with the clicks: the graph ends at the time the sound at OUT's left edge went in
    assert.match(comp, /const nowAtComp = ping \? now - inLen \* grMsPerPx : now;/);
    assert.match(comp, /if \(ping\) \{[\s\S]{0,420}?const d = depth\[cols - 1 - c\];[\s\S]{0,260}?return \{ area: p(?:\.build\(\))?, bar(?:: bar\.build\(\))?, dbNow: depth\[cols - 1\] \};\s*\}/);
  });
  it('the lab says so: the CLICK travels, SINE and PINK NOISE have the NOW bar', () => {
    assert.match(read('src/screens/lab/fxLabConfigs.tsx'), /The CLICK travels through, left to right\. With SINE 440 Hz and PINK NOISE, a NOW bar sweeps across\. /);
  });
});

describe('3. only one "First": on a card, and in the whole guide', () => {
  // The second ruling, the same day, after the fix had covered one card only: "IN INSTRUCTIONS: first, first,
  // first. after the first 'first' all the next steps should be 'next'.... change those instruction cue
  // beginnings only".
  it('step 1 leads with "First"; steps 2 and 3, with THRESH still wrong, lead with "Next" and the same words after it', () => {
    const wrong = { ...START, thresh: -50 };
    const leadOf = (i: number) => RQ.cardAsks({ kind: 'do', at: i, step: walk.steps[i], n: i + 1 } as never, wrong).doNow?.lead ?? [];
    assert.deepEqual(leadOf(0), ['First, drag the THRESH slider to −40 dB.']);
    assert.deepEqual(leadOf(1), ['Next, drag the THRESH slider to −40 dB.']);
    assert.deepEqual(leadOf(2), ['Next, drag the THRESH slider to −40 dB.']);
  });
  it('only the cue word changes: the engine swaps "First, " for "Next, " and touches nothing else', () => {
    assert.deepEqual(RQ.leadForStep(['First, do A.', 'Then do B.'], 1), ['First, do A.', 'Then do B.']);
    assert.deepEqual(RQ.leadForStep(['First, do A.', 'Then do B.'], 4), ['Next, do A.', 'Then do B.']);
    assert.deepEqual(RQ.leadForStep(['Tap SOURCE.'], 4), ['Tap SOURCE.']);
  });
  // Owner 2026-12-05, three phone shots of STEP 1 rewriting itself ("First, drag the MAKEUP slider …", then
  // "First, drag the THRESH slider …", then "First, tap SPEED …"): "each step becomes 'first' ONLY THE VERY
  // FIRST instruction can be first. all of the following are NEXT".
  it('STEP 1 as the student works through it: "First" once, then "Next" as each ask is done', () => {
    const at0 = { ...START, makeup: 3.5, thresh: -49, attack: 100 };
    const lead = (s: typeof START) => RQ.cardAsks({ kind: 'do', at: 0, step: walk.steps[0], n: 1 } as never, s).doNow?.lead ?? [];
    const shown: string[][] = [];
    let first: string | null = null;
    let done = false;
    for (const s of [at0, { ...at0, makeup: 0 }, { ...at0, makeup: 0, thresh: -40 }]) {
      const raw = lead(s);
      if (first === null && !shown.length) first = raw[0] ?? null;
      else if (!done && (raw[0] ?? null) !== first) done = true;
      shown.push(RQ.leadAfterFirst(raw, done));
    }
    assert.match(shown[0][0], /^First, drag the MAKEUP slider back to 0 dB/);
    assert.equal(shown[1][0], 'Next, drag the THRESH slider to −40 dB.');
    assert.equal(shown[2][0], 'Next, tap SPEED and, under ATTACK, pick 0.5 ms FAST.');
    assert.equal(shown.flat().filter((l) => /\bFirst\b/.test(l)).length, 1, JSON.stringify(shown));
  });
  it('the host keeps that record per step: the line that led when the step opened is its one "First"', () => {
    assert.match(HOST, /const firstLeadRef = useRef<\{ key: string; first: string \| null; done: boolean \}>/);
    assert.match(HOST, /else if \(!firstLeadRef\.current\.done && leadNow !== firstLeadRef\.current\.first\) firstLeadRef\.current\.done = true;/);
    assert.match(HOST, /lead: leadAfterFirst\(rawDoNow\.lead, firstDone\)/);
    assert.deepEqual(RQ.leadAfterFirst(['First, do A.', 'Then do B.'], false), ['First, do A.', 'Then do B.']);
    assert.deepEqual(RQ.leadAfterFirst(['First, do B.'], true), ['Next, do B.']);
  });
  it('the slider hint has no "first" of its own', () => {
    assert.match(HOST, /laneHint: \(label: string\) => `Tap \$\{label\} to put it on the slider\.`,/);
    assert.doesNotMatch(HOST, /first to put it on the slider\.`/);
  });
  it('the slider a lead line asks for is put on the lane, so the hint is not needed there', () => {
    assert.match(HOST, /const leadLane =\s*view\?\.kind === 'do'\s*\? laneOf\(\[\s*\.\.\.\(doNow\?\.tap \?\? \[\]\),\s*\.\.\.keepNames\.filter\(\(n\) => \(view\.step\.tapTargets \?\? \[\]\)\.includes\(`lane:\$\{n\}` as AnchorId\)\)\.map\(\(n\) => `lane:\$\{n\}`\),\s*\]\)\s*: null;/);
    // …except while a done card is up: then the finished step's slider stays (C1, test/pixelGroupOneFixes_20261220).
    assert.match(HOST, /const laneWanted = doneCard\s*\? laneOf\([^;]*\)\s*: leadLane \?\? \(/);
  });
  it('every Compression step, from any wrong starting settings, leads with at most one "First"', () => {
    const wrong = { ...START, thresh: -50, ratio: 20, attack: 25, release: 500, makeup: 6, source: 'click' };
    for (const s of walk.steps) {
      const lead = RQ.stepDoNow(s, wrong).lead;
      assert.ok(lead.filter((l: string) => /\bfirst\b/i.test(l)).length <= 1, `${s.id}: ${JSON.stringify(lead)}`);
      for (const l of lead.slice(1)) assert.match(l, /^Then\b/, `${s.id}: ${l}`);
    }
    for (const s of walk.steps) assert.doesNotMatch(s.do, /\bfirst\b/i, s.id);
  });
});

describe('4. a NOTICE is never cut off', () => {
  it('the whole NOTICE is in the fixed part of the card; only the WHY folds', () => {
    assert.match(HOST, /<Text style=\{styles\.text\}>\{firstSentence\(noticeOf\.step\.notice\)\[0\]\}<\/Text>\s*\{firstSentence\(noticeOf\.step\.notice\)\[1\] \? <Text style=\{styles\.text\}>\{firstSentence\(noticeOf\.step\.notice\)\[1\]\}<\/Text> : null\}\s*<\/View>\s*\) : null\}\s*<\/View>\s*\);\s*const scrollInner = \(/);
    const scroll = HOST.slice(HOST.indexOf('const scrollInner = ('), HOST.indexOf('// BOTTOM (fixed)'));
    assert.doesNotMatch(scroll, /firstSentence/, 'no part of the NOTICE is in the scroll that folds');
    assert.match(scroll, /WALK_TEXT\.why/);
  });
  it('a folded WHY is hidden whole behind READ MORE, never shown as a line cut in half', () => {
    // "&& !squeezed" since the same evening (owner: "the full guided should always be available to read. make it
    // scroll if necessary."): a card with too little room folds nothing, its WHY scrolls with the rest
    // (test/walkthroughAlwaysReadable_20261204).
    assert.match(HOST, /const whyFolded = hasWhy && view\.kind !== 'intro' && folded && !expanded && !squeezed;/);
    assert.match(HOST, /style=\{\[styles\.bodyScroll, whyFolded \? styles\.bodyFolded : null\]\}/);
    assert.match(HOST, /bodyFolded: \{ height: 0, flexGrow: 0, flexShrink: 0 \},/);
  });
  it('while a finished step’s NOTICE (or the end card) is up, the open tray gives way, so the card has room for it', () => {
    assert.match(HOST, /const noticeUp = view\?\.kind === 'do' && view\.notice != null;/);
    assert.match(HOST, /const trayGivesWay = \(noticeUp && !nextRowOpen\) \|\| view\?\.kind === 'free';/);
  });
  it('NEXT TASK › stays while the NOTICE is up, and folds it away once the next task shows', () => {
    assert.match(HOST, /onDropNotice=\{\(\) => \{\s*if \(runnerRef\.current\?\.dropNotice\(\)\) bump\(\);\s*\}\}/);
    assert.match(HOST, /style=\{nextHidden \? styles\.revealNext : styles\.goNext\}/);
    assert.match(HOST, /goNext: \{ alignSelf: 'flex-end', minHeight: 30, justifyContent: 'center' \},/, 'in the flow under the words, never on top of a line');
  });
});

describe('5. every control a step names is lit', () => {
  it('on a DO card each key or slider its words name is cut out of the dim, done or not', () => {
    assert.match(HOST, /const namedNow =\s*L && placed && view\.kind === 'do' && !nextHeld\s*\? L\.taps\.filter\(\(t\) => \/\^\(key\|lane\):\/\.test\(t\.key\) && !\(cardBox && overlaps\(t\.rect, cardBox\)\)\)\s*: \[\];/);
  });
  it('every control a Compression DO names is one of its tap targets (so it is measured, and lit)', () => {
    const NAMES: [RegExp, string[]][] = [
      [/\bTHRESH\b/, ['lane:thresh', 'key:thresh']],
      [/\bRATIO\b/, ['lane:ratio', 'key:ratio']],
      [/\bSPEED\b/, ['key:env']],
      [/\bMAKEUP\b/, ['lane:makeup', 'key:makeup']],
      [/\bSOURCE\b/, ['key:src']],
    ];
    for (const s of walk.steps) {
      for (const [re, anchors] of NAMES) {
        if (!re.test(s.do)) continue;
        assert.ok(anchors.some((a) => (s.tapTargets ?? []).includes(a as never)), `${s.id}: its DO names ${re} but no tap target lights it`);
      }
    }
  });
});

describe('6. a step that is done says so, in green: steps 4 to 6 no longer wait for the play button', () => {
  const items = F.walkItems(walk);
  const at = (id: string) => items.findIndex((it: { kind: string; step?: { id: string } }) => it.kind === 'step' && it.step?.id === id);
  type V = { kind: string; n?: number; notice?: { done: boolean; n: number } };
  it('the THRESH step completes with the sound stopped', () => {
    let s = { ...START, playing: false };
    const r = F.createWalkRunner(walk, s, at('compression.threshold'));
    for (const o of [{ attack: 5 }, { source: 'sine' }, { thresh: -30 }, { thresh: -20 }]) {
      s = { ...s, ...o };
      r.setState(s);
    }
    const v = r.view() as V;
    assert.equal(v.n, 5);
    assert.deepEqual([v.notice?.n, v.notice?.done], [4, true], 'DONE, not passed: the card reads ✓ STEP 4 DONE');
  });
  it('the RATIO step and the MAKEUP step too, and then the guide is complete', () => {
    let s = { ...START, playing: false, attack: 5, source: 'sine', thresh: -20 };
    const r = F.createWalkRunner(walk, s, at('compression.ratio'));
    for (const o of [{ thresh: -30 }, { ratio: 2 }, { ratio: 4 }, { ratio: 8 }, { ratio: 20 }]) {
      s = { ...s, ...o };
      r.setState(s);
    }
    assert.deepEqual([(r.view() as V).n, (r.view() as V).notice?.done], [6, true]);
    s = { ...s, makeup: 6 };
    r.setState(s);
    const end = r.view() as V;
    assert.equal(end.kind, 'free');
    assert.equal(end.notice?.done, true, 'the end card reads ✓ ALL TASKS DONE');
  });
});

describe('7. the guide ends with a conclusion', () => {
  it('the end card says GUIDE COMPLETE, in green, and the Guide me list names its last item the same', () => {
    assert.equal(SG.SEGUE_TEXT.allDone, '✓ ALL TASKS DONE');
    assert.equal(SG.SEGUE_TEXT.freePlay, '✓ GUIDE COMPLETE');
    assert.match(HOST, /freePlay: '✓ GUIDE COMPLETE',/);
    assert.match(HOST, /<Text style=\{\[styles\.label, styles\.labelDone\]\}>\{SEGUE_TEXT\.freePlay\}<\/Text>/);
    assert.match(HOST, /labelDone: \{ color: colors\.green \},/);
    assert.equal(F.walkItemLabel({ kind: 'free' } as never), 'GUIDE COMPLETE');
  });
  it('it says where to go next, after the walk’s own closing line', () => {
    assert.match(HOST, /\{skippedAny \? null : <Text style=\{styles\.doText\}>\{freePlay\}<\/Text>\}\s*\{endNext \? <Text style=\{styles\.doText\}>\{endNext\}<\/Text> : null\}/);
    assert.equal(walk.freePlay, 'You’ve tried every control. Play freely.', 'the owner’s line stays');
    assert.equal(walk.endNext, 'Next: the CHECK tab has four questions on what you learned.');
    assert.equal((LAB_LESSONS.compression.steps ?? []).length, 6);
  });
  it('the end card is never squeezed by the button its last line mentions, nor by the slider', () => {
    assert.match(HOST, /!\(view\.kind === 'free' && t\.key === 'guideMe'\)/);
    assert.match(HOST, /blocks: view\.kind === 'free' && L\.blocks\.length > 1 \? \[L\.blocks\.reduce\(\(a, b\) => \(b\.y > a\.y \? b : a\)\)\] : L\.blocks,/);
  });
});

describe('the rule is written where the next builder reads it', () => {
  it('rulebook 65: the seven rulings', () => {
    assert.match(BOOK, /65\. \*\*What the owner's 2026-12-04 review of a finished guide ruled, for every lab\.\*\*/);
    for (const re of [/never taught as a concept/, /Nothing stands still under something that moves/, /ONE “First”|ONE "First"/, /never cut off/, /lit, never left under the dim/, /says so, in green/, /ends with a conclusion/]) assert.match(BOOK, re);
    assert.match(BOOK, /ONE "First" in the whole guide\./);
    assert.match(BOOK, /after the first 'first' all the next steps should be 'next'/);
  });
  it('rulebook 66 to 70: what the whole Compression guide taught (owner 2026-12-04: "learn from all change requests")', () => {
    assert.match(BOOK, /66\. \*\*Understand the owner's point before fixing it: reproduce what he saw\.\*\*/);
    assert.match(BOOK, /67\. \*\*Fix what was named, and only that\. Any other change needs evidence\.\*\*/);
    assert.match(BOOK, /68\. \*\*When something is removed or replaced, remove everything built for it\.\*\*/);
    assert.match(BOOK, /69\. \*\*Walk the guide the two ways a learner can\.\*\*/);
    assert.match(BOOK, /70\. \*\*The owner always knows where the work stands\.\*\*/);
    // Rule 68, applied to this rulebook: the removed FULL GR line is not described as a line that exists.
    assert.doesNotMatch(BOOK, /FULL GR, a line that ATTACK never moves/);
  });
});
