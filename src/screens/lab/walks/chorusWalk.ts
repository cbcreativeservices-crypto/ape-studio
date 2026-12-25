/**
 * Every walk follows docs/walkthrough/CALLOUT_RULEBOOK.md
 *
 * CHORUS · EXPLORE walkthrough, rebuilt 2026-12-04 to the standard the owner
 * signed off for the Compression lab that day, as the Gate and Limiter labs
 * were (builder guide START HERE rows 2 to 9: the truth sheet, the numbers
 * table, the display finished BEFORE the words, then the words; rulebook 43
 * to 71). The Try steps are the lab's own GUIDED STEPS (content.ts
 * chorus.steps), word for word; this file adds only their wiring. Pure data
 * (no React): test/walkthroughChorus_20261129.test.ts imports it.
 *
 * THE PAGE (fxLabConfigs.tsx chorusConfig, FxLabScreen fxWalkName):
 *   dock, in order: RATE (the teaching slider, on the lane when the page
 *   opens: 0.10 … 3.00 Hz in steps of 0.01, resting on 0.50 from 0.48 to
 *   0.52; opens at 0.50)
 *   · DEPTH (SUBTLE 0.2 / CLASSIC 0.5 / DEEP 1.0; opens on CLASSIC) · DELAY
 *   (the `VOICE DELAY` param, short label DELAY: 15 / 20 / 35 ms; opens at
 *   20) · MIX (30% 0.3 / 50% 0.5 / 100% = VIBRATO 1.0; opens at 50%) · SOURCE
 *   (SINE 440 Hz / PINK NOISE; opens on the SINE). Walk names rate · depth ·
 *   delay · mix · src; source 'sine' / 'pink'. Readouts: `bezel:rate`,
 *   `bezel:depth`, `bezel:mix` (no DELAY cell: the COPY DELAY graph shows it).
 *
 * THE TRUTH SHEET (rule 59; the full sheet is in the report
 * Downloads/2026-12-04_CHORUS_GUIDE_EVERY_LINE_GRADED; the model is
 * chorusScope.ts; test/walkthroughChorus re-runs every number):
 *   A chorus adds to the original sound a COPY that runs late. The copy's
 *   delay never rests: it swings up and down around DELAY, RATE times each
 *   second, by 6 ms × DEPTH each way (the engine's law, Effects.hpp ModEffect:
 *   τ = DELAY + DEPTH·6 ms·sin(2π·RATE·t)). OUT = (1 − MIX)·original +
 *   MIX·copy. Where the copy lines up with the original the two add; where
 *   they are opposite they cancel: the mix gets taller and shorter (beating).
 *   A delay that is changing bends the copy's pitch: higher while the delay
 *   gets shorter, lower while it gets longer. The most it bends grows with
 *   RATE × DEPTH and does not depend on DELAY. At MIX 100% only the copy is
 *   left: a pitch that goes up and down alone is vibrato.
 *   STEREO: the engine runs the right channel's swing a quarter of a swing
 *   ahead of the left's (sR = sin(2π·(lfo + 0.25))). The display draws the
 *   left channel. At MIX 100% each ear gets one copy (vibrato), but wherever
 *   the two channels mix (one speaker) the two copies beat: step 2 says so.
 *
 * THE NUMBERS TABLE (rule 45: every value looks different):
 *   DEPTH   swing each way: SUBTLE 1.2 ms · CLASSIC 3 ms · DEEP 6 ms
 *   range   DELAY 20: 18.8–21.2 / 17.0–23.0 / 14.0–26.0 ms
 *           DELAY 15: 13.8–16.2 / 12.0–18.0 /  9.0–21.0 ms
 *           DELAY 35: 33.8–36.2 / 32.0–38.0 / 29.0–41.0 ms
 *   PITCH BEND PEAK (whole cents; 100 cents = one semitone):
 *           RATE 0.50 Hz: SUBTLE 7 · CLASSIC 16 · DEEP 33
 *           RATE 3.00 Hz: CLASSIC 101 · DEEP 208
 *           (0.49 Hz reads 6 on SUBTLE and 32 on DEEP, 0.51 Hz reads 17 on
 *           CLASSIC and 34 on DEEP: the steps that quote 7, 16 or 33 hold
 *           RATE at 0.50, where the slider rests from 0.48 to 0.52.)
 *   COPY DELAY graph: the last 4 s, so 2 swings at 0.50 Hz and 12 at 3.00 Hz.
 *   The scope: 3 cycles of the 440 Hz tone (6.8 ms, 1 ms / DIV). The copy
 *           stays one crisp line while it moves under a fifth of a cycle
 *           between two frames (RATE × DEPTH up to about 0.72 at 60 frames a
 *           second: any DEPTH up to RATE 0.70 Hz); faster, the frame draws
 *           the positions it passed through, as several faint lines.
 *
 * WHAT THE STEPS NEED. Every NOTICE reads the DRAWING and the numbers beside
 * the COPY DELAY graph, which come from the settings alone: steps 2 to 6
 * complete with the sound off, on the web, and with Show me (rule 65). Step
 * 1's DO presses play, so its done rule has ▶; on the web ▶ is blocked and
 * the card shows NEXT. No step sends the learner to LAB NOTES.
 *
 * THE DISPLAY'S PARTS are spots the drawing registers by name (fxAnim ModFlow
 * `chorus.wave` · `chorus.in` · `chorus.out` · `chorus.graph` · `chorus.pitch`
 * · `chorus.note`), never shares of the glass (rule 41).
 */
import { CHORUS_SCREEN_GUIDES } from '../chorusScreenGuides';
import { controlCard, tourWith } from '../../../features/lab/walkthrough/defaultTour';
import type { Requirement, Walk } from '../../../features/lab/walkthrough/types';
import { stepsWith } from './stepsWith';

/**
 * What the words assume is on screen (walkthrough/requires.ts). While one is
 * not met, a NOTICE gives way to its restore line, and a step asks for it
 * first. A restore line can show at any time, so it writes out every short
 * form it uses.
 */
export const CHORUS_NEEDS = {
  /** The bold line gets taller and shorter only while the original sound is
   *  in the mix; at 100% = VIBRATO it follows the copy alone. */
  mixUnder100: {
    rule: { param: 'mix', lt: 1, show: 0.5 },
    restore: 'To see the bold line get taller and shorter, tap MIX if its settings are closed, and pick 50%.',
    tap: ['key:mix', 'chip:mix'],
  },
  /** Step 3's WHY speaks of "a steady tone like this one". */
  sine: {
    rule: { state: 'source', eq: 'sine' },
    restore: 'To see the steady tone, tap SOURCE if its settings are closed, and pick SINE 440 Hz (hertz).',
    tap: ['key:src', 'chip:src'],
  },
} satisfies Record<string, Requirement>;

/** "The copy slides back and forth" can be followed by eye while the copy is
 *  one crisp line: at any DEPTH up to RATE 0.70 Hz (the numbers table). */
const SLOW_ENOUGH: Requirement = {
  rule: { param: 'rate', max: 0.7, show: 0.5 },
  restore: 'To follow the copy by eye, drag the RATE slider to 0.50 Hz (hertz).',
  tap: ['lane:rate'],
};

/** The values a step's NOTICE counts on, asked for only while one is off (a
 *  `keep`), in dock order. RATE is held at exactly 0.50 Hz: the quoted cents
 *  hold only there (the numbers table). */
const KEEP = {
  rate050: {
    rule: { param: 'rate', near: 0.5, tol: 0.004 },
    hint: 'First, drag the RATE slider to 0.50 Hz.',
  },
  depthClassic: { rule: { param: 'depth', eq: 0.5 }, hint: 'First, tap DEPTH if its settings are closed, and pick CLASSIC.' },
  depthDeep: { rule: { param: 'depth', eq: 1 }, hint: 'First, tap DEPTH if its settings are closed, and pick DEEP.' },
  delay20: { rule: { param: 'delay', eq: 20 }, hint: 'First, tap DELAY if its settings are closed, and pick 20 ms.' },
  mix50: { rule: { param: 'mix', eq: 0.5 }, hint: 'First, tap MIX if its settings are closed, and pick 50%.' },
} as const;

export const CHORUS_WALK: Walk = {
  id: 'chorus.explore',
  version: 2,
  title: 'CHORUS LAB',
  intro: CHORUS_SCREEN_GUIDES.explore.intro,
  // The opening card (rule 2): calm, no controls or screen parts named.
  walkIntro: {
    learn: 'How chorus makes one sound seem like two players, and when it goes too far.',
    next: 'You’ll set how fast and how far the chorus moves, and see each change as it happens.',
  },
  // The end card's "run this guide again" line: the big button, then the header ⓘ.
  freeTapTargets: ['guideMe', 'info'],
  // Rule 27: written out the first time each appears.
  abbreviations: { Hz: 'hertz', ms: 'milliseconds' },
  tour: [
    ...tourWith({
      display: {
        line: 'On the display, the sound goes IN, through CHORUS, and OUT. The gray line is the original sound. The original sound is drawn again, fainter, on OUT, so you can compare it with the two new lines there.',
        introduces: ['display'],
        // True on either source and at every setting: assumes nothing.
        requires: [],
      },
    })
      .slice(0, 1)
      // Rule 40: only the scope is lit; the COPY DELAY graph is covered until
      // its own card explains it.
      .map((c) => ({ ...c, anchor: 'chorus.wave' as const, hide: ['chorus.graph' as const] })),
    {
      id: 'copy',
      anchor: 'chorus.out',
      hide: ['chorus.graph'],
      title: 'THE COPY',
      line: 'The blue line is the COPY: the original sound played a little late. The copy’s delay keeps changing, so the copy moves back and forth against the gray line: sometimes in step with it, sometimes not.',
      requires: [SLOW_ENOUGH],
    },
    {
      id: 'mixline',
      anchor: 'chorus.out',
      hide: ['chorus.graph'],
      title: 'THE MIX',
      line: 'The bold line is the MIX: the original and the copy added together. The MIX gets taller and louder when the copy lines up with the gray line, and shorter and quieter when the two are opposite.',
      requires: [CHORUS_NEEDS.mixUnder100, SLOW_ENOUGH],
    },
    // A new fact gets its own card (rule 64). The engine's chorus is stereo
    // (Effects.hpp ModEffect: the right channel's LFO is a quarter of a swing
    // ahead); the display draws the left channel's law.
    {
      id: 'stereo',
      anchor: 'chorus.out',
      hide: ['chorus.graph'],
      title: 'STEREO',
      line: 'This chorus is stereo: each ear gets its own copy, and the two copies swing at different moments. That difference between the two ears is what sounds wide. The display draws the left ear’s sound.',
      requires: [],
    },
    {
      id: 'graph',
      anchor: 'chorus.graph',
      title: 'THE COPY DELAY GRAPH',
      line: 'The COPY DELAY graph shows how late the copy is, in ms (milliseconds: thousandths of a second), over the last 4 seconds. Higher is later. IN and OUT show only 7 ms: too little to show the whole delay.',
      requires: [],
    },
    // A new fact gets its own card (rule 64): how to read the two numbers.
    {
      id: 'range',
      anchor: 'chorus.graph',
      title: 'SHORTEST AND LONGEST',
      line: 'The two blue numbers, such as 17.0 to 23.0 ms, are the shortest and the longest delay the copy gets. The copy’s delay swings from the shortest to the longest and back, again and again.',
      requires: [],
    },
    {
      id: 'pitch',
      anchor: ['chorus.pitch', 'chorus.graph'],
      title: 'PITCH BEND',
      line: 'A changing delay bends the copy’s pitch (how high or low it sounds). While the delay gets shorter, the copy sounds higher; while it gets longer, lower. PITCH BEND PEAK shows the largest bend.',
      requires: [],
    },
    {
      id: 'cents',
      anchor: 'chorus.pitch',
      title: 'CENTS',
      line: 'Pitch bend is measured in cents. 100 cents is one semitone: the step from one piano key to the next. Mixed with the original, a small bend sounds like a second player. A big bend sounds out of tune.',
      requires: [],
    },
    ...tourWith({
      readouts: {
        line: 'The readouts show RATE, DEPTH and MIX: how often the copy’s delay swings, how far it swings, and how much of the copy is in the mix. Long-press one for its lesson.',
        introduces: ['bezel:rate', 'bezel:depth', 'bezel:mix'],
        // About the readouts, true whatever the settings: assumes nothing.
        requires: [],
      },
    }).slice(1),
    // ONE card for RATE: the key and its own slider are one control (rule 16),
    // already on the slider when the page opens.
    {
      id: 'rate',
      anchor: ['lane:rate', 'key:rate', 'bezel:rate', 'chorus.graph'],
      title: 'RATE',
      line: 'RATE sets how many times a second the copy’s pitch goes up and down: 0.10 to 3.00 Hz (hertz). Drag the RATE slider, or tap − and +. At a higher RATE the COPY DELAY graph’s swings are closer together.',
      introduces: ['lane:rate', 'key:rate'],
      tapTargets: ['lane:rate'],
      requires: [],
    },
    controlCard(
      'depth',
      'key:depth',
      'DEPTH',
      'DEPTH sets how far the delay swings. Tap DEPTH. A row of settings opens. Pick SUBTLE, CLASSIC or DEEP: 1.2, 3 or 6 ms each way. DEEP bends the copy’s pitch most: the COPY DELAY line swings farthest.',
      ['bezel:depth', 'chorus.graph'],
      ['key:depth'],
      [],
    ),
    controlCard(
      'delay',
      'key:delay',
      'DELAY',
      'DELAY sets how late the copy is at the middle of its swing. Tap DELAY. A row of settings opens. Pick 15 ms, 20 ms or 35 ms. A longer DELAY raises the COPY DELAY line; the pitch bend sounds the same.',
      ['chorus.graph'],
      ['key:delay'],
      [],
    ),
    controlCard(
      'mix',
      'key:mix',
      'MIX',
      'MIX sets the balance of original and copy. Tap MIX. A row of settings opens. Pick 30%, 50% or 100% = VIBRATO: the copy alone, its pitch going up and down. At 100% the bold line follows the blue line.',
      ['bezel:mix', 'chorus.out'],
      ['key:mix'],
      [],
    ),
    controlCard(
      'src',
      'key:src',
      'SOURCE',
      'Tap SOURCE. A row of settings opens. Pick the sound sent IN: SINE 440 Hz (a pure, steady tone) or PINK NOISE (a steady hiss). With PINK NOISE the display draws only the 440 Hz part of what you hear.',
      ['chorus.in', 'chorus.note'],
      ['key:src'],
      [],
    ),
    controlCard(
      'play',
      'play',
      'PLAY',
      'Tap the play button at the top to hear the chorus; tap it again to stop. The display is worked out from the settings, so it moves with the sound on or off.',
      ['chorus.in', 'chorus.out'],
      ['play'],
      [],
    ),
  ],
  // One wiring entry per guided step, in content.ts order.
  steps: stepsWith('chorus', [
    // 1 · "Tap SOURCE and pick SINE 440 Hz from its row of settings. Then tap
    // the play button at the top to play it." The four opening values (the
    // tour may have moved them) are keeps: asked for only while one is off,
    // and part of the done rule. The NOTICE reads the drawing and the range
    // (the MODEL), so after NEXT on the web it still shows.
    {
      id: 'chorus.play',
      doneLine: 'You picked SINE 440 Hz and pressed play.',
      done: {
        all: [
          { state: 'source', eq: 'sine' },
          KEEP.rate050.rule,
          KEEP.depthClassic.rule,
          KEEP.delay20.rule,
          KEEP.mix50.rule,
          { state: 'playing' },
        ],
      },
      keep: [KEEP.rate050, KEEP.depthClassic, KEEP.delay20, KEEP.mix50],
      requires: [],
      tapTargets: ['lane:rate', 'key:depth', 'chip:depth', 'key:delay', 'chip:delay', 'key:mix', 'chip:mix', 'key:src', 'chip:src', 'play'],
      anchor: ['key:src', 'play', 'chorus.in'],
      noticeAnchor: ['chorus.wave', 'chorus.graph'],
    },
    // 2 · "Tap MIX and pick 100% = VIBRATO from its row of settings. Watch the
    // bold line on OUT. Then pick 50%." RATE 0.50 is a keep: the bold line's
    // height can be followed only while the copy is one crisp line.
    {
      id: 'chorus.vibrato',
      doneLine: 'You set MIX to 100% = VIBRATO, then back to 50%.',
      done: { all: [KEEP.rate050.rule, { seq: [{ param: 'mix', eq: 1 }, { param: 'mix', eq: 0.5 }] }] },
      keep: [KEEP.rate050],
      requires: [],
      tapTargets: ['lane:rate', 'key:mix', 'chip:mix'],
      anchor: ['key:mix', 'bezel:mix', 'chorus.out'],
      noticeAnchor: ['bezel:mix', 'chorus.out'],
    },
    // 3 · "Tap DELAY and pick 35 ms from its row of settings. Watch the COPY
    // DELAY graph. Then pick 15 ms." The ranges quoted (32.0–38.0, 12.0–18.0)
    // hold on CLASSIC, the 16 cents at RATE 0.50: both are keeps. The step
    // leaves DELAY at 15 ms; no later NOTICE quotes a range.
    {
      id: 'chorus.delay',
      doneLine: 'You picked DELAY 35 ms, then 15 ms.',
      done: {
        all: [KEEP.rate050.rule, KEEP.depthClassic.rule, { seq: [{ param: 'delay', eq: 35 }, { param: 'delay', eq: 15 }] }],
      },
      keep: [KEEP.rate050, KEEP.depthClassic],
      requires: [CHORUS_NEEDS.sine],
      tapTargets: ['lane:rate', 'key:depth', 'chip:depth', 'key:delay', 'chip:delay'],
      anchor: ['key:delay', 'chorus.graph'],
      noticeAnchor: ['chorus.graph'],
    },
    // 4 · "Tap DEPTH and pick SUBTLE from its row of settings. Watch the COPY
    // DELAY graph. Then pick DEEP." 7 and 33 cents hold at RATE 0.50 (a keep).
    // Step 3 leaves DEPTH on CLASSIC, so SUBTLE is a change the screen shows.
    {
      id: 'chorus.depth',
      doneLine: 'You picked DEPTH SUBTLE, then DEEP.',
      done: { all: [KEEP.rate050.rule, { seq: [{ param: 'depth', eq: 0.2 }, { param: 'depth', eq: 1 }] }] },
      keep: [KEEP.rate050],
      requires: [],
      tapTargets: ['lane:rate', 'key:depth', 'chip:depth'],
      anchor: ['key:depth', 'bezel:depth', 'chorus.graph'],
      noticeAnchor: ['chorus.graph'],
    },
    // 5 · "Drag the RATE slider all the way up, to 3.00 Hz." The
    // slider's end. 208 cents holds on DEEP (a keep; step 4 leaves it there).
    {
      id: 'chorus.fast',
      doneLine: 'You raised RATE to 3.00 Hz with DEPTH on DEEP.',
      done: { all: [KEEP.depthDeep.rule, { param: 'rate', min: 2.995, show: 3 }] },
      keep: [KEEP.depthDeep],
      requires: [],
      tapTargets: ['key:depth', 'chip:depth', 'lane:rate'],
      anchor: ['key:rate', 'lane:rate', 'bezel:rate', 'chorus.graph'],
      noticeAnchor: ['chorus.graph', 'chorus.out'],
    },
    // 6 · "Drag the RATE slider back down to 0.50 Hz. Then tap DEPTH and
    // pick CLASSIC." (The slider rests on 0.50 from 0.48 to 0.52.) Back to the
    // classic chorus: 16 cents. The done rule lists its parts in the DO's
    // order (Show me follows that order). The NOTICE's bold line needs the
    // original sound in the mix.
    {
      id: 'chorus.back',
      doneLine: 'You set RATE back to 0.50 Hz and DEPTH to CLASSIC.',
      done: { all: [{ param: 'rate', near: 0.5, tol: 0.004 }, { param: 'depth', eq: 0.5 }] },
      requires: [CHORUS_NEEDS.mixUnder100],
      tapTargets: ['lane:rate', 'key:depth', 'chip:depth'],
      anchor: ['key:rate', 'lane:rate', 'bezel:rate', 'key:depth', 'bezel:depth', 'chorus.graph'],
      noticeAnchor: ['chorus.pitch', 'chorus.out'],
    },
  ]),
  freePlay: 'You’ve tried every control. Play freely.',
  // Owner 2026-12-04 (Compression): the guide must not end by dropping the
  // learner on the starting screen; say where to go now, by an on-screen name.
  endNext: 'Next: the CHECK tab has four questions on what you learned.',
  paramControls: { source: 'src', playing: 'play' },
  labels: { rate: 'RATE', depth: 'DEPTH', delay: 'DELAY', mix: 'MIX', src: 'SOURCE' },
  introduces: ['display', 'bezel:rate', 'bezel:depth', 'bezel:mix', 'lane:rate', 'key:rate', 'key:depth', 'key:delay', 'key:mix', 'key:src', 'play'],
};
