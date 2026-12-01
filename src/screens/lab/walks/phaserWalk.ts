/**
 * Every walk follows docs/walkthrough/CALLOUT_RULEBOOK.md
 *
 * PHASER · EXPLORE walkthrough (wave 1 batch B, owner go 2026-11-29). Built
 * to the builder guide (Downloads/2026-11-29_WALKTHROUGH_LESSONS_AND_BUILDER_GUIDE.md,
 * Part 2), its batch-B addendum and the rulebook, on the approved Reverb and
 * Flanger walks. The Try steps are the lab's own GUIDED STEPS (content.ts
 * phaser.steps), word for word; this file adds only their wiring.
 *
 * THE PAGE (fxLabConfigs.tsx phaserConfig, FxLabScreen fxWalkName):
 *   dock, in order — CENTER (the one fader, 400–2000 Hz, log, whole hertz;
 *   on the slider when the page opens) · STAGES (2 / 4 / 6 / 8) · SWEEP (the
 *   group key holding RATE 0.1 / 0.3 / 1 / 3 Hz and DEPTH (SWEEP) STATIC /
 *   50% / 100%) · RES (RESONANCE: 0% / 30% / 60%) · SOURCE (PINK NOISE /
 *   WHITE NOISE). There is no MIX key: the config fixes MIX at 50%.
 *   Walk names: center · stages · rate and depthsweep (chips `chip:rate`,
 *   `chip:depthsweep` in the SWEEP tray, key `key:sweep`) · res · src.
 *   Readouts (the bezel, in screen order): STAGES → bezel:stages, CENTER →
 *   bezel:center, RES → bezel:res. SWEEP has no readout cell.
 *   Defaults: CENTER 1000 Hz, STAGES 4, RATE 0.3 Hz, DEPTH 50%, RES 30%,
 *   PINK NOISE. At DEPTH STATIC the RATE row grays ("nothing moves at
 *   STATIC") but its chips still answer a tap.
 *
 * THE DISPLAY (fxAnim.tsx SpectrumFlow, mode 'phaser' — the Flanger's
 * drawing, measured the same way): the scene is FLOW_H = 118 pt in the
 * 160 pt glass; the green PHASER stage stands at STAGE_FRAC = 0.42 of the
 * width. IN (the noise going in) runs from inX0 = 8 to inX1 = stage − 18;
 * OUT (titled SPECTRUM (dB): the amber trace over the dotted input line)
 * from outX0 = stage + 14 to w − 8. So `glass:in` = x 0 → 0.40 and
 * `glass:out` = x 0.43 → 1.0, over the scene's height (≈ 0.12 → 0.88).
 *
 * WHAT THE DISPLAY SHOWS (the engine's own law, recomputed for this walk
 * with fxLabConfigs phaserResDb, dips = minima below −6 dB, 20 Hz–20 kHz):
 *   • STAGES 2 / 4 / 6 / 8 → 1 / 2 / 3 / 4 dips at every CENTER 400–2000 Hz,
 *     at STATIC and across the 50% sweep (500–2000 Hz at CENTER 1000), for
 *     every RES. (At 100% with CENTER 400 the 8-stage low dip can slip
 *     under 20 Hz: the tour says "every two stages add one dip", never a
 *     count for every setting.)
 *   • 4 stages at RES 30%: the dips sit at ≈ 0.42× and 2.5× CENTER (418 Hz
 *     and 2.5 kHz at 1000 Hz; 845 Hz and 5.1 kHz at 2000 Hz): one either side
 *     of CENTER, the same distance apart on OUT's octave scale.
 *   • The peaks between the dips: RES 0% → 0 dB (on the dotted line),
 *     30% → +1.7 dB, 60% → +4.9 dB; the dips get SHALLOWER (−60 → −19 →
 *     −15 dB; the drawing's floor is about −24 dB, so at 0% they touch it).
 *   • DEPTH: the corner swings ×/÷ 2^(2·DEPTH): one octave each way at 50%,
 *     two at 100%, none at STATIC.
 *
 * TOUR (as Flanger): the display, the readouts, then ONE card per control in
 * dock order — CENTER (its key and its own slider are one control: one card,
 * pulsing the slider), STAGES, SWEEP, RES, SOURCE — and the header ▶. Each
 * lights its control, its readout and OUT (SOURCE: IN).
 */
import { PHASER_SCREEN_GUIDES } from '../phaserScreenGuides';
import { controlCard, tourWith } from '../../../features/lab/walkthrough/defaultTour';
import type { Requirement, Walk } from '../../../features/lab/walkthrough/types';
import { stepsWith } from './stepsWith';

/**
 * What the lab's words assume is on screen (walkthrough/requires.ts). Each
 * line can show at any time, so it writes out every short form it uses.
 *   sweeping — "sweeping" needs DEPTH (SWEEP) off STATIC;
 *   twoDips  — "two dips" is STAGES 4 (2 → one dip, 6 → three, 8 → four);
 *   pink     — "IN is flat" is PINK NOISE (WHITE NOISE rises to the right);
 *   still    — counting the dips (step 3) needs them held still (the lab's
 *              own rule PS-03: a moving dip is counted twice or missed).
 * (Step 5's NOTICE, "one octave up and down … two octaves", is true at every
 * CENTER: the corner swings ×/÷ 2^(2·DEPTH) and the dips move with it.)
 */
const NEEDS = {
  sweeping: {
    rule: { param: 'depthsweep', min: 0.5 },
    restore: 'To see the dips sweep, tap SWEEP and, under DEPTH (SWEEP), pick 50% or 100%: STATIC holds them still.',
    tap: ['key:sweep', 'chip:depthsweep'],
  },
  twoDips: {
    rule: { param: 'stages', eq: 4 },
    restore: 'To see the two dips, tap STAGES and pick 4.',
    tap: ['key:stages', 'chip:stages'],
  },
  pink: {
    rule: { state: 'source', eq: 'pink' },
    restore: 'To see IN flat, tap SOURCE and pick PINK NOISE.',
    tap: ['key:src', 'chip:src'],
  },
  still: {
    rule: { param: 'depthsweep', eq: 0 },
    restore: 'To count the dips, tap SWEEP and, under DEPTH (SWEEP), pick STATIC so they hold still.',
    tap: ['key:sweep', 'chip:depthsweep'],
  },
} satisfies Record<string, Requirement>;

export const PHASER_WALK: Walk | undefined = {
  id: 'phaser.explore',
  version: 1,
  title: 'PHASER LAB',
  intro: PHASER_SCREEN_GUIDES.explore.intro,
  // The opening card (rule 2): calm, no controls named.
  walkIntro: {
    learn: 'How shifting phase, not time, cuts a few dips in a sound, and how they sweep.',
    next: 'You’ll set the sweep yourself and see each change as it happens.',
  },
  // The end card's "run this guide again" line: the big button, then the header ⓘ.
  freeTapTargets: ['guideMe', 'info'],
  // Rule 27: written out the first time each appears.
  abbreviations: { dB: 'decibels', RES: 'RESONANCE', Hz: 'hertz', LFO: 'low-frequency oscillator' },
  tour: tourWith({
    display: {
      line: 'The display: the noise enters at IN, passes the green PHASER stage and leaves at OUT. On the OUT side the amber trace dips below the dotted input line where the shifted sound cancels the dry sound.',
      introduces: ['display'],
      // True at every setting: every STAGES value draws at least one dip,
      // and MIX is fixed at 50% (the lab has no MIX key).
      requires: [],
    },
    readouts: {
      line: 'The readouts show STAGES, CENTER and RES (RESONANCE): two stages per dip, where the dips sit, and how much is fed back. Long-press one for its lesson.',
      introduces: ['bezel:stages', 'bezel:center', 'bezel:res'],
      requires: [],
    },
  }).concat([
    // ONE card for CENTER (Delay's "TIME twice" lesson): the key and its own
    // slider are one control, on the slider when the page opens.
    {
      id: 'center',
      anchor: ['lane:center', 'key:center', 'bezel:center', 'glass:out'],
      title: 'CENTER',
      line: 'CENTER sets where the dips sit. Drag the slider (or tap − / +) from 400 to 2000 Hz (hertz), and watch the dips on the OUT side slide down or up together.',
      introduces: ['lane:center', 'key:center'],
      tapTargets: ['lane:center'],
      requires: [],
    },
    controlCard(
      'stages',
      'key:stages',
      'STAGES',
      'Tap STAGES. A row of settings opens: pick 2, 4, 6 or 8. Every two stages add one dip, so you see more dips on the OUT side as you go up.',
      ['bezel:stages', 'glass:out'],
      ['key:stages'],
      [],
    ),
    controlCard(
      'sweep',
      'key:sweep',
      'SWEEP',
      'Tap SWEEP. Two rows of settings open: pick RATE 0.1, 0.3, 1 or 3 Hz, and DEPTH (SWEEP) STATIC, 50% or 100%. The LFO (low-frequency oscillator) moves the dips at OUT: RATE how fast, DEPTH how far.',
      ['glass:out'],
      ['key:sweep'],
      [],
    ),
    controlCard(
      'res',
      'key:res',
      'RES (RESONANCE)',
      'Tap RES. A row of settings opens: pick 0%, 30% or 60%. RES feeds the output back in: at 0% the peaks between the dips on the OUT side sit on the dotted line, at 60% about 5 dB (decibels) above it.',
      ['bezel:res', 'glass:out'],
      ['key:res'],
      [],
    ),
    controlCard(
      'src',
      'key:src',
      'SOURCE',
      'Tap SOURCE. A row of settings opens: pick PINK NOISE or WHITE NOISE. Watch the noise enter on IN: PINK NOISE draws flat, WHITE NOISE rises to the right.',
      ['glass:in'],
      ['key:src'],
      [],
    ),
    controlCard('play', 'play', 'PLAY', 'Tap the play button at the top to play the noise through the phaser; tap it again to stop it. The display moves either way, sound on or off.', ['glass:in', 'glass:out'], ['play'], []),
  ]),
  // The lab's five GUIDED STEPS (content.ts), wired by position.
  steps: stepsWith('phaser', [
    // 1 · "Tap SOURCE and pick PINK NOISE … Then tap ▶ …" NOTICE: IN flat (PINK
    // NOISE, in the task), two dips (STAGES 4), sweeping (DEPTH off STATIC).
    // Step 2 sets DEPTH to STATIC: the engine stops judging that one while
    // this NOTICE rides on step 2's card (noticeRequires).
    {
      id: 'phaser.play',
      doneLine: 'You picked PINK NOISE and pressed play.',
      done: { all: [{ state: 'source', eq: 'pink' }, { state: 'playing' }] },
      requires: [NEEDS.pink, NEEDS.twoDips, NEEDS.sweeping],
      tapTargets: ['key:src', 'chip:src', 'play'],
      anchor: ['key:src', 'play', 'glass:in'],
      noticeAnchor: ['glass:in', 'glass:out'],
    },
    // 2 · "Tap STAGES and pick 4. Tap SWEEP and, under DEPTH (SWEEP), pick
    // STATIC. Tap RES and pick 30%. Then drag CENTER from 400 Hz to 2000 Hz." The drag counts
    // only once the three settings hold (the seq runs while the rules beside
    // it hold), so "then" means then. The ends: the fader lands on whole
    // hertz (Math.round), so 400 and 2000 are exact; a hair inside (≤ 404,
    // ≥ 1980) lets a finger reach them.
    {
      id: 'phaser.center',
      doneLine: 'You took CENTER from 400 Hz to 2000 Hz.',
      done: {
        all: [
          { param: 'stages', eq: 4 },
          { param: 'depthsweep', eq: 0 },
          { param: 'res', eq: 0.3 },
          { seq: [{ param: 'center', max: 404, show: 400 }, { param: 'center', min: 1980, show: 2000 }] },
        ],
      },
      // Its own task is all its NOTICE needs (STAGES 4, STATIC, RES 30%).
      requires: [],
      tapTargets: ['key:stages', 'chip:stages', 'key:sweep', 'chip:depthsweep', 'key:res', 'chip:res', 'lane:center'],
      anchor: ['key:stages', 'key:sweep', 'key:res', 'lane:center', 'bezel:center', 'glass:out'],
      noticeAnchor: ['bezel:center', 'glass:out'],
    },
    // 3 · "Tap STAGES and pick 2, then 4, 6 and 8." The dips must hold still to be
    // counted (STATIC, set by step 2): a requirement, so it leads as
    // "First, …" while unmet. Step 4 leaves DEPTH alone, so it stays judged
    // while this NOTICE rides on step 4's card.
    {
      id: 'phaser.stages',
      doneLine: 'You stepped STAGES through 2, 4, 6 and 8.',
      done: { seq: [{ param: 'stages', eq: 2 }, { param: 'stages', eq: 4 }, { param: 'stages', eq: 6 }, { param: 'stages', eq: 8 }] },
      requires: [NEEDS.still],
      tapTargets: ['key:stages', 'chip:stages'],
      anchor: ['key:stages', 'bezel:stages', 'glass:out'],
      // Never the DESIGNED RESPONSE caption (under the card): OUT's dips and the readout.
      noticeAnchor: ['bezel:stages', 'glass:out'],
    },
    // 4 · "Tap STAGES and pick 4. Then tap RES and pick 0%, then 30%, then 60%." RES opens at 30%
    // (step 2 set it): the seq starts at 0%.
    {
      id: 'phaser.res',
      doneLine: 'You stepped RES from 0% to 30% to 60%.',
      done: { all: [{ param: 'stages', eq: 4 }, { seq: [{ param: 'res', eq: 0 }, { param: 'res', eq: 0.3 }, { param: 'res', eq: 0.6 }] }] },
      requires: [],
      tapTargets: ['key:stages', 'chip:stages', 'key:res', 'chip:res'],
      anchor: ['key:stages', 'key:res', 'bezel:res', 'glass:out'],
      noticeAnchor: ['bezel:res', 'glass:out'],
    },
    // 5 · "Drag CENTER to 1000 Hz. Then tap SWEEP and, under DEPTH (SWEEP), pick
    // 50%, then 100%; under RATE, pick 0.1, 0.3, 1 and 3 Hz in turn." CENTER first (a plain rule: the rest counts only while it
    // holds), then DEPTH 50% → 100%, and every RATE in chip order while the
    // dips sweep (DEPTH off STATIC: at STATIC the RATE row grays, nothing moves).
    {
      id: 'phaser.sweep',
      doneLine: 'You set DEPTH to 50%, then 100%, and tried each RATE.',
      done: {
        all: [
          { param: 'center', near: 1000 },
          // `show: 0.5`: Show me can set it (50% is the DO's first pick).
          { param: 'depthsweep', min: 0.5, show: 0.5 },
          { seq: [{ param: 'depthsweep', eq: 0.5 }, { param: 'depthsweep', eq: 1 }] },
          { seq: [{ param: 'rate', eq: 0.1 }, { param: 'rate', eq: 0.3 }, { param: 'rate', eq: 1 }, { param: 'rate', eq: 3 }] },
        ],
      },
      // "One octave up and down … two octaves" holds at every CENTER, and its
      // own task sets DEPTH: the NOTICE needs nothing more.
      requires: [],
      tapTargets: ['lane:center', 'key:sweep', 'chip:depthsweep', 'chip:rate'],
      anchor: ['lane:center', 'bezel:center', 'key:sweep', 'glass:out'],
      noticeAnchor: 'glass:out',
    },
  ]),
  freePlay: 'You’ve tried every control. Play freely.',
  glass: {
    out: { x: 0.43, y: 0.1, w: 0.57, h: 0.8 },
    in: { x: 0, y: 0.1, w: 0.4, h: 0.8 },
  },
  // RATE and DEPTH (SWEEP) live in the SWEEP tray; ▶ and the source have keys of their own.
  paramControls: { rate: 'sweep', depthsweep: 'sweep', source: 'src', playing: 'play' },
  labels: { center: 'CENTER', stages: 'STAGES', sweep: 'SWEEP', rate: 'RATE', depthsweep: 'DEPTH (SWEEP)', res: 'RES', src: 'SOURCE' },
  introduces: ['display', 'bezel:stages', 'bezel:center', 'bezel:res', 'lane:center', 'key:center', 'key:stages', 'key:sweep', 'key:res', 'key:src', 'play'],
};
