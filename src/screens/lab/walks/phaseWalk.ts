/**
 * Every walk follows docs/walkthrough/CALLOUT_RULEBOOK.md
 *
 * PHASE · EXPLORE walkthrough (wave 1 batch B, owner go 2026-11-29). Built to
 * the builder guide (Downloads/2026-11-29_WALKTHROUGH_LESSONS_AND_BUILDER_GUIDE.md,
 * Part 2), the rulebook and the batch B addendum, on the approved Reverb and
 * Flanger walks. Pure data (no React): test/walkthroughPhase_20261129.test.ts
 * imports it.
 *
 * THE PAGE (fxLabConfigs.tsx phaseConfig, FxLabScreen fxWalkName):
 *   dock, in order — DELAY R (the teaching slider, on the lane when the page
 *   opens: 0–10 ms, snapped to 0.1 ms, − / + step 0.1 ms, double-tap = 0 ms)
 *   · FLIP R (NORMAL / FLIPPED Ø) · LISTEN (STEREO / MONO (L+R)) · SOURCE
 *   (SINE 440 Hz / PINK NOISE); walk names delayr · flipr · listen · src;
 *   source values 'sine' / 'pink'. Readouts (BezelReadouts cellName), in
 *   bezel order: FLIP R → bezel:flipr, DELAY R → bezel:delayr, LISTEN →
 *   bezel:listen. Page values in real units: delayr in ms, flipr 0 / 1,
 *   listen 0 / 1. The page opens on SINE 440 Hz, NORMAL, 0 ms, STEREO.
 *
 * POLARITY IS NOT PHASE (the lab's own law, phaseScreenGuides.ts header):
 * FLIP R multiplies R by −1, every frequency at once; DELAY R makes R late,
 * which turns each frequency by its own angle (2π·f·τ). The display draws
 * ONE tone, 440 Hz (fxAnim StereoFlow STEREO_TONE_HZ; with PINK NOISE "the
 * 440 Hz part of the noise", its note reads PART OF THE NOISE · L = R), so on
 * the drawing 1.1 ms (174° of that one tone) looks almost like a flip. The
 * cards therefore say what each control does in words true at every
 * frequency, and say what the display draws for the one tone.
 *
 * THE DISPLAY (fxAnim.tsx StereoFlow inside FlowScene): the scene is FLOW_H =
 * 118 pt in the 160 pt glass (y 0.13 → 0.87); the green FLIP · DELAY stage
 * stands at STAGE_FRAC = 0.42 of the width. IN (the gray L line with a faint
 * blue R on it) runs x = 6 → stage − 10; OUT (amber L, blue R, a thin blue
 * R line on top, so matching channels draw as one line with a blue core)
 * from stage + 10 → w − 6. The note (SAME TONE IN L AND R) sits bottom-left
 * on the IN side, the — L / — R key bottom-right on the OUT side. So
 * `glass:in` = x 0 → 0.40 and `glass:out` = x 0.44 → 1.0.
 *
 * WHAT OUT SHOWS, by setting (the worklet's own law, checked on every
 * option): STEREO draws L and R apart (R turned over by FLIPPED Ø, slid along
 * by DELAY R); MONO (L+R) draws BOTH traces on their sum, (L+R)/2, so they
 * are always one line there: full height at 0 ms NORMAL, flat at 0 ms
 * FLIPPED Ø (with SILENCE: THE TWO SIDES ERASED EACH OTHER and no L / R key),
 * |cos(π·440·τ)| ≈ 5 % at 1.1 ms NORMAL, about full at 1.1 ms FLIPPED Ø.
 * So the FLIP R and DELAY R Tour cards, which say what R does against L on
 * OUT, need STEREO (APART below).
 *
 * THE STEPS are the lab's GUIDED STEPS (content.ts phase), word for word;
 * this file adds only their wiring (stepsWith), by position.
 */
import { PHASE_SCREEN_GUIDES } from '../phaseScreenGuides';
import { controlCard, tourWith } from '../../../features/lab/walkthrough/defaultTour';
import type { DoneRule, Requirement, Walk } from '../../../features/lab/walkthrough/types';
import { stepsWith } from './stepsWith';

/** L and R drawn apart on the OUT side: in MONO (L+R) both traces are their sum. */
const APART: Requirement = {
  rule: { param: 'listen', eq: 0 },
  restore: 'To see L (left) and R (right) apart on the OUT side, tap LISTEN and pick STEREO: MONO (L+R) draws their sum as one line.',
  tap: ['key:listen', 'chip:listen'],
};
/** "The tone": SINE 440 Hz (PINK NOISE has no tone to vanish or come back). */
const SINE: Requirement = {
  rule: { state: 'source', eq: 'sine' },
  restore: 'This step is about the tone: tap SOURCE and pick SINE 440 Hz (hertz).',
  tap: ['key:src', 'chip:src'],
};
/** "The noise sounds hollow / full": PINK NOISE. */
const PINK: Requirement = {
  rule: { state: 'source', eq: 'pink' },
  restore: 'This step is about the noise: tap SOURCE and pick PINK NOISE.',
  tap: ['key:src', 'chip:src'],
};
/** The comb is a MONO effect: L and R must be added. */
const MONO: Requirement = {
  rule: { param: 'listen', eq: 1 },
  restore: 'To hear the comb, L (left) and R (right) must be added: tap LISTEN and pick MONO (L+R).',
  tap: ['key:listen', 'chip:listen'],
};

/** Values an earlier step set that a later DO relies on (shown only while unmet). */
const R_NORMAL: DoneRule = { param: 'flipr', eq: 0 };
const R_FLIPPED: DoneRule = { param: 'flipr', eq: 1 };
const IN_MONO: DoneRule = { param: 'listen', eq: 1 };
/** 0 ms: the fader snaps to 0.1 ms and double-tap lands on 0 exactly. */
const NO_DELAY: DoneRule = { param: 'delayr', max: 0, show: 0 };
/** 1.1 ms: ±4 % (±0.044 ms) on a 0.1 ms grid accepts only 1.1, the value the
 *  NOTICE's −0.99 / +0.99 are worked out for. */
const DELAY_11: DoneRule = { param: 'delayr', near: 1.1 };
const KEEP = {
  normal: { rule: R_NORMAL, hint: 'First, FLIP R needs to read NORMAL: tap FLIP R and pick NORMAL.' },
  noDelay: { rule: NO_DELAY, hint: 'First, DELAY R needs to read 0 ms: double-tap the DELAY R slider.' },
  mono: { rule: IN_MONO, hint: 'First, LISTEN needs to read MONO (L+R): tap LISTEN and pick MONO (L+R).' },
  delay11: { rule: DELAY_11, hint: 'First, DELAY R needs to read 1.1 ms: drag the DELAY R slider, or tap − / +, to 1.1 ms.' },
  sine: { rule: { state: 'source', eq: 'sine' } as DoneRule, hint: 'First, SOURCE needs to read SINE 440 Hz: tap SOURCE and pick SINE 440 Hz.' },
};

export const PHASE_WALK: Walk | undefined = {
  id: 'phase.explore',
  version: 1,
  title: 'PHASE LAB',
  intro: PHASE_SCREEN_GUIDES.explore.intro,
  // The opening card (rulebook 2): calm, no controls or screen parts named.
  walkIntro: {
    learn: 'Why flipping a sound upside down is not the same as delaying it, and what cancels.',
    next: 'You’ll flip and delay one side yourself and see each change as it happens.',
  },
  // The end card's "run this guide again" line: the big button, then the header ⓘ.
  freeTapTargets: ['guideMe', 'info'],
  // Rule 27: written out the first time each appears.
  abbreviations: { L: 'left', R: 'right', ms: 'milliseconds', Hz: 'hertz' },
  tour: tourWith({
    display: {
      line: 'The display: the same tone enters L (left) and R (right) at IN, and only R passes the green FLIP · DELAY stage. On the OUT side, L is amber and R is blue; when they match, they draw as one line.',
      introduces: ['display'],
      // True on every setting: in MONO (L+R) both traces draw their sum.
      requires: [],
    },
    readouts: {
      line: 'The readouts show FLIP R, DELAY R and LISTEN: whether R is upside down, how late R arrives, and whether L and R are added into one. Long-press one for its lesson.',
      introduces: ['bezel:flipr', 'bezel:delayr', 'bezel:listen'],
      // About the readouts, true whatever the settings: assumes nothing.
      requires: [],
    },
  }).concat([
    // ONE card for DELAY R (Delay's "TIME twice" lesson): the key and its own
    // slider are one control, already on the slider when the page opens.
    {
      id: 'delayr',
      anchor: ['lane:delayr', 'key:delayr', 'bezel:delayr', 'glass:out'],
      title: 'DELAY R',
      line: 'DELAY R makes R arrive later than L. Drag the slider (or tap − / +) from 0 to 10 ms (milliseconds), and watch the blue R on the OUT side slide along against the amber L.',
      introduces: ['lane:delayr', 'key:delayr'],
      tapTargets: ['lane:delayr'],
      requires: [APART],
    },
    controlCard(
      'flipr',
      'key:flipr',
      'FLIP R',
      'Tap FLIP R. A row of settings opens: pick NORMAL or FLIPPED Ø (Ø means flipped upside down). FLIPPED Ø turns R upside down, so the blue R on the OUT side flips over against the amber L.',
      ['bezel:flipr', 'glass:out'],
      ['key:flipr'],
      [APART],
    ),
    controlCard(
      'listen',
      'key:listen',
      'LISTEN',
      'Tap LISTEN. A row of settings opens: pick STEREO or MONO (L+R). MONO (L+R) adds L and R into one, as a single speaker plays them, so OUT draws their sum as one line.',
      ['bezel:listen', 'glass:out'],
      ['key:listen'],
      [],
    ),
    controlCard(
      'src',
      'key:src',
      'SOURCE',
      'Tap SOURCE. A row of settings opens: pick SINE 440 Hz (hertz) or PINK NOISE. Watch IN: with PINK NOISE the display draws the 440 Hz part of the noise, PART OF THE NOISE · L = R.',
      ['glass:in'],
      ['key:src'],
      [],
    ),
    controlCard('play', 'play', 'PLAY', 'Tap the play button at the top to play the sound; tap it again to stop it. The display moves either way, sound on or off.', ['glass:in', 'glass:out'], ['play'], []),
  ]),
  steps: stepsWith('phase', [
    // 1 · "Tap SOURCE and pick SINE 440 Hz … Then tap ▶ …" (Delay step-1
    // pattern, 2026-11-30). The one-line NOTICE needs FLIP R on NORMAL and
    // DELAY R at 0 ms: kept (asked only while off, "First, …") and part of the
    // done rule; step 2 flips R and step 3 delays it, so neither can be a
    // requirement of this NOTICE.
    {
      id: 'phase.play',
      doneLine: 'You picked SINE 440 Hz and pressed play.',
      done: { all: [{ state: 'source', eq: 'sine' }, { state: 'playing' }, R_NORMAL, NO_DELAY] },
      keep: [KEEP.normal, KEEP.noDelay],
      // "the amber L and the blue R draw as one line": true on any source and in either LISTEN.
      requires: [],
      tapTargets: ['key:flipr', 'chip:flipr', 'lane:delayr', 'key:src', 'chip:src', 'play'],
      anchor: ['key:src', 'play', 'glass:in', 'glass:out'],
      noticeAnchor: 'glass:out',
    },
    // 2 · "Set FLIP R to FLIPPED Ø, then set LISTEN to MONO (L+R)." The flat
    // line (and its SILENCE label) needs DELAY R at 0 ms: kept, since step 3
    // sets 1.1 ms. A plain `all`, not a seq: a seq advances one rule per
    // change, so flipping R while LISTEN already reads MONO would wait for a
    // further change; the NOTICE describes the end state either way.
    {
      id: 'phase.flip',
      doneLine: 'You flipped R and switched LISTEN to MONO (L+R).',
      done: { all: [NO_DELAY, R_FLIPPED, IN_MONO] },
      keep: [KEEP.noDelay],
      requires: [],
      tapTargets: ['lane:delayr', 'key:flipr', 'chip:flipr', 'key:listen', 'chip:listen'],
      anchor: ['key:flipr', 'bezel:flipr', 'key:listen', 'bezel:listen', 'glass:out'],
      noticeAnchor: 'glass:out',
    },
    // 3 · "Set FLIP R back to NORMAL, keep MONO (L+R), and set DELAY R to
    // 1.1 ms." "The trace … nearly flat … the tone nearly vanishes" needs SINE
    // 440 Hz (step 4 keeps it); the trace is |cos(π·440·τ)| ≈ 5 % high.
    {
      id: 'phase.delay',
      doneLine: 'You set FLIP R to NORMAL and DELAY R to 1.1 ms.',
      done: { all: [IN_MONO, R_NORMAL, DELAY_11] },
      keep: [KEEP.mono],
      requires: [SINE],
      tapTargets: ['key:listen', 'chip:listen', 'key:flipr', 'chip:flipr', 'lane:delayr'],
      anchor: ['key:flipr', 'bezel:flipr', 'lane:delayr', 'bezel:delayr', 'glass:out'],
      noticeAnchor: 'glass:out',
    },
    // 4 · "Now set FLIP R to FLIPPED Ø." Everything else stays where step 3
    // left it: kept (step 5 changes the source and switches FLIP R).
    {
      id: 'phase.undo',
      doneLine: 'You flipped R with the 1.1 ms delay still on.',
      done: { all: [IN_MONO, DELAY_11, { state: 'source', eq: 'sine' }, R_FLIPPED] },
      keep: [KEEP.mono, KEEP.delay11, KEEP.sine],
      requires: [],
      tapTargets: ['key:listen', 'chip:listen', 'lane:delayr', 'key:src', 'chip:src', 'key:flipr', 'chip:flipr'],
      anchor: ['key:flipr', 'bezel:flipr', 'glass:out'],
      noticeAnchor: 'glass:out',
    },
    // 5 · "Keep MONO (L+R) and DELAY R at 1.1 ms. Tap SOURCE and pick PINK
    // NOISE, then tap FLIP R and switch it back and forth." Back and forth =
    // NORMAL, then FLIPPED Ø (it starts FLIPPED from step 4), counted only on
    // PINK NOISE in MONO at 1.1 ms. A NEEDS SOUND step (content.ts): its NOTICE
    // waits on NEXT, with its requirements judged while it shows.
    {
      id: 'phase.noise',
      doneLine: 'You picked PINK NOISE and switched FLIP R both ways.',
      done: { all: [IN_MONO, DELAY_11, { state: 'source', eq: 'pink' }, { seq: [R_NORMAL, R_FLIPPED] }] },
      keep: [KEEP.mono, KEEP.delay11],
      // Step 6 changes neither the source nor LISTEN: both stay judged.
      requires: [PINK, MONO],
      tapTargets: ['key:listen', 'chip:listen', 'lane:delayr', 'key:src', 'chip:src', 'key:flipr', 'chip:flipr'],
      anchor: ['key:src', 'glass:in', 'key:flipr', 'bezel:flipr', 'glass:out'],
      noticeAnchor: 'glass:out',
    },
    // 6 · "Set FLIP R to NORMAL and double-tap the DELAY R slider to return to
    // 0 ms." NEEDS SOUND too: its NOTICE waits on NEXT, then the end card.
    {
      id: 'phase.clear',
      doneLine: 'You set FLIP R to NORMAL and DELAY R to 0 ms.',
      done: { all: [R_NORMAL, NO_DELAY] },
      requires: [PINK, MONO],
      tapTargets: ['key:flipr', 'chip:flipr', 'lane:delayr'],
      anchor: ['key:flipr', 'bezel:flipr', 'lane:delayr', 'bezel:delayr', 'glass:out'],
      noticeAnchor: 'glass:out',
    },
  ]),
  freePlay: 'You’ve tried every control. Play freely.',
  glass: {
    in: { x: 0, y: 0.1, w: 0.4, h: 0.8 },
    out: { x: 0.44, y: 0.1, w: 0.56, h: 0.8 },
  },
  // ▶ and the source have keys of their own.
  paramControls: { source: 'src', playing: 'play' },
  labels: { delayr: 'DELAY R', flipr: 'FLIP R', listen: 'LISTEN', src: 'SOURCE' },
  introduces: ['display', 'bezel:flipr', 'bezel:delayr', 'bezel:listen', 'lane:delayr', 'key:delayr', 'key:flipr', 'key:listen', 'key:src', 'play'],
};
