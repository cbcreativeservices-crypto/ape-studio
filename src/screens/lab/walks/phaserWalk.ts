/**
 * Every walk follows docs/walkthrough/CALLOUT_RULEBOOK.md
 *
 * PHASER · EXPLORE guide, version 2 (2026-12-04): rebuilt to the standard the
 * owner signed off for Compression that day, on the Flanger guide of the same
 * day (walks/flangerWalk.ts). The display was finished first (fxAnim.tsx
 * PhaserFlow, phaserScope.ts); the words were written to it.
 *
 * TRUTH SHEET (the engine's own law: modules/ape-dsp Effects.hpp ModEffect,
 * phaser; recomputed by phaserScope.ts, which the tests re-run)
 *   The sound is copied. The copy goes through a row of N all-pass stages
 *   (STAGES: 2, 4, 6 or 8), all tuned to one frequency, the corner. A stage
 *   passes every frequency at full level and only turns its phase: from 0 at
 *   the low end to half a cycle at the high end, a quarter cycle at the
 *   corner. (That is also a delay, a different one at each frequency: 3 ms at
 *   100 Hz through 4 stages tuned to 400 Hz. The words never say "no delay";
 *   they say each frequency is shifted by a different amount.) The row's output is added to the original sound in equal amounts
 *   (the lab fixes MIX at 50%; there is no MIX key).
 *   Where the row turns the copy an odd number of half cycles, the copy is
 *   opposite the original and the two cancel: a dip. N stages do that at
 *   N ÷ 2 frequencies, so every two stages make one dip.
 *   The corner swings: corner = CENTER × 2^(2 × DEPTH × sin), so 50% reaches
 *   half and double CENTER, 100% a quarter and four times, STATIC stands
 *   still. RATE is how many swings a second. ONE swing for both ears: this
 *   phaser is not stereo (the chorus and the flanger are).
 *   RES feeds the row's own output (one sample late) back into the row.
 *   Between and beside the dips the fed-back sound lines up and builds; at
 *   the dips it works against itself, so the dips get shallower.
 *
 * NUMBERS (each is on the display or follows from it)
 *   Dips with RES 0%, as multiples of the corner: 2 stages 1×; 4 stages
 *   0.41× and 2.4×; 6 stages 0.27×, 1×, 3.7×; 8 stages 0.20×, 0.67×, 1.5×,
 *   4.9×. The corner is the middle of the group on the octave scale.
 *   SWEEP readout at CENTER 1000 Hz: STATIC "1000 Hz"; 50% "500 to 2000 Hz";
 *   100% "250 to 4000 Hz". At CENTER 400: 100% is 100 to 1600 Hz; at 2000:
 *   500 to 8000 Hz (the graph's scale, 80 Hz to 10 kHz, holds them all).
 *   RES at CENTER 400, 4 stages: 0% → the top between the dips on the dotted
 *   line (0 dB), both dips full cancels (off the −20 dB floor); 30% → top
 *   +1.7 dB, dips −18.8 dB; 60% → top +4.9 dB, dips −14.5 dB. At CENTER
 *   2000 Hz the upper dip stays near the floor even on 60% (−18.6 dB: the
 *   one-sample delay in the feedback loop), so step 4 keeps CENTER at 400 Hz,
 *   where step 2 leaves it.
 *   RATE on the 10-second graph: 0.1 Hz one swing, 0.3 Hz three, 1 Hz ten,
 *   3 Hz thirty.
 *
 * THE PAGE (fxLabConfigs.tsx phaserConfig): dock, in order: CENTER (the one
 * slider, 400–2000 Hz, whole hertz, resting on 1000 Hz from 950 to 1050) ·
 * STAGES (2 / 4 / 6 / 8) · SWEEP (one key, two rows: RATE 0.1 / 0.3 / 1 /
 * 3 Hz and DEPTH (SWEEP) STATIC / 50% / 100%) · RES (RESONANCE: 0% / 30% /
 * 60%) · SOURCE (PINK NOISE / WHITE NOISE). Walk names: center · stages ·
 * rate and depthsweep (chips `chip:rate`, `chip:depthsweep`, key `key:sweep`)
 * · res · src. Readouts: bezel:stages, bezel:center, bezel:res.
 * Opening values: CENTER 1000 Hz, STAGES 4, RATE 0.3 Hz, DEPTH 50%, RES 30%,
 * PINK NOISE. At STATIC the RATE row grays but its chips still answer.
 *
 * THE DISPLAY (fxAnim.tsx PhaserFlow): IN and OUT are frequency graphs on an
 * octave scale, 20 Hz to 20 kHz (marks 100, 1k, 10k), level +20 to −20 dB
 * (0 dB and −10 dB marked on IN); on OUT the bold line over the dotted IN
 * LEVEL line, titled DIPS = CANCELED HERE. Under them the SWEEP graph: where
 * the corner is (the frequency the dips are grouped around: their middle on
 * the octave scale within 0.1 octave up to a 2 kHz corner, up to half an octave
 * above it at 8 kHz with 8 stages) from 10 s AGO to NOW;
 * beside it the blue SWEEP range and the amber DIPS count. Regions:
 * phaser.wave (both graphs) · phaser.in · phaser.out · phaser.graph ·
 * phaser.dips.
 */
import { PHASER_SCREEN_GUIDES } from '../phaserScreenGuides';
import { controlCard, tourWith } from '../../../features/lab/walkthrough/defaultTour';
import type { Requirement, Walk } from '../../../features/lab/walkthrough/types';
import { stepsWith } from './stepsWith';

/**
 * What the words assume is on screen (walkthrough/requires.ts). While one is
 * not met, a card gives way to its restore line. A restore line can show at
 * any time, so it writes out every short form it uses.
 */
export const PHASER_NEEDS = {
  /** "The line swings", "the dips move": DEPTH (SWEEP) off STATIC. */
  sweeping: {
    rule: { param: 'depthsweep', min: 0.5, show: 0.5 },
    restore: 'To see the dips move, tap SWEEP if its settings are closed, and in the DEPTH (SWEEP) row pick 50%.',
    tap: ['key:sweep', 'chip:depthsweep'],
  },
  /** "Level with 0 dB on IN" is PINK NOISE's flat line; WHITE NOISE rises to the right. */
  pink: {
    rule: { state: 'source', eq: 'pink' },
    restore: 'To see a flat line on IN, tap SOURCE if its settings are closed, and pick PINK NOISE.',
    tap: ['key:src', 'chip:src'],
  },
} satisfies Record<string, Requirement>;

/** The values a step's NOTICE counts on, asked for only while one is off (a
 *  `keep`), in dock order. CENTER rests on 1000 Hz from 950 to 1050. A tap on
 *  a key whose settings are already open closes them, and a row of settings
 *  stays open after a pick, so every hint says "if its settings are closed".
 *  A row is named by its name ("in the RATE row"), never by where it sits. */
const KEEP = {
  center1000: { rule: { param: 'center', near: 1000, tol: 0.5 }, hint: 'First, drag the CENTER slider to 1000 Hz.' },
  centerNotPast: { rule: { param: 'center', max: 1000.5, show: 1000 }, hint: 'First, drag the CENTER slider back down to 1000 Hz.' },
  // Step 4's "the dips no longer reach the bottom" holds at the low end of
  // CENTER, where step 2 leaves the slider (see NUMBERS above).
  center400: { rule: { param: 'center', max: 404, show: 400 }, hint: 'First, drag the CENTER slider to its lowest setting, 400 Hz.' },
  stages4: { rule: { param: 'stages', eq: 4 }, hint: 'First, tap STAGES if its settings are closed, and pick 4.' },
  rate03: { rule: { param: 'rate', eq: 0.3 }, hint: 'First, tap SWEEP if its settings are closed, and in the RATE row pick 0.3 Hz.' },
  depth50: { rule: { param: 'depthsweep', eq: 0.5 }, hint: 'First, tap SWEEP if its settings are closed, and in the DEPTH (SWEEP) row pick 50%.' },
  // Counting needs the dips held still (the lab's own rule PS-03).
  still: { rule: { param: 'depthsweep', eq: 0 }, hint: 'First, tap SWEEP if its settings are closed, and in the DEPTH (SWEEP) row pick STATIC.' },
  // Step 6 watches the swings: DEPTH off STATIC (step 5 leaves 100%).
  sweeping: { rule: { param: 'depthsweep', min: 0.5, show: 1 }, hint: 'First, tap SWEEP if its settings are closed, and in the DEPTH (SWEEP) row pick 100%.' },
  res30: { rule: { param: 'res', eq: 0.3 }, hint: 'First, tap RES if its settings are closed, and pick 30%.' },
  // Step 4: on WHITE NOISE the low dip still runs off the bottom at RES 60% (−22.4 dB; the bottom is −20 dB).
  pink: { rule: { state: 'source', eq: 'pink' }, hint: 'First, tap SOURCE if its settings are closed, and pick PINK NOISE.' },
} as const;

export const PHASER_WALK: Walk | undefined = {
  id: 'phaser.explore',
  version: 2,
  title: 'PHASER LAB',
  intro: PHASER_SCREEN_GUIDES.explore.intro,
  // The opening card (rule 2): calm, no controls or screen parts named.
  walkIntro: {
    learn: 'How a phaser makes a few frequencies of a sound quieter, and what moving them does.',
    next: 'You’ll change the settings yourself, and see each change as it happens.',
  },
  // The end card's "run this guide again" line: the big button, then the header ⓘ.
  freeTapTargets: ['guideMe', 'info'],
  // Rule 27: written out the first time each appears.
  abbreviations: { RES: 'RESONANCE', Hz: 'hertz', dB: 'decibels' },
  tour: [
    ...tourWith({
      display: {
        line: 'On the display, noise (a steady hiss) goes IN, through the PHASER and OUT. IN and OUT are each a frequency graph: low (deep) frequencies at the left, high (bright) ones at the right.',
        introduces: ['display'],
        // True on either source and at every setting: assumes nothing.
        requires: [],
      },
    })
      .slice(0, 1)
      // Rule 40: only the two frequency graphs are lit; the SWEEP graph is
      // covered until its own card explains it.
      .map((c) => ({ ...c, anchor: 'phaser.wave' as const, hide: ['phaser.graph' as const] })),
    // A new fact gets its own card (rule 64): the two scales, each with the
    // unit written out and explained (rule 62: clear at first sight).
    {
      id: 'scales',
      anchor: 'phaser.wave',
      hide: ['phaser.graph'],
      title: 'THE SCALES',
      line: 'The frequency marks are 100, 1k (1000) and 10k (10,000) Hz (hertz: vibrations each second). Height is how loud a frequency is: 0 dB (decibels) is the loudness going in, and −10 dB is quieter.',
      // "0 dB is the loudness going in" is PINK NOISE's flat line; WHITE NOISE crosses 0 dB.
      requires: [PHASER_NEEDS.pink],
    },
    {
      id: 'copy',
      anchor: 'phaser.out',
      hide: ['phaser.graph'],
      title: 'THE COPY',
      line: 'A copy of the sound goes through the phaser’s row of stages. Each stage shifts the copy’s waves by a different amount at each frequency. The bold line on OUT is the original sound plus that copy.',
      requires: [],
    },
    // The dotted line, by its name on the drawing, before the dips are read
    // against it.
    {
      id: 'inlevel',
      // It names the 0 dB mark on IN, so IN is lit too (rule 65).
      anchor: ['phaser.out', 'phaser.in'],
      hide: ['phaser.graph'],
      title: 'IN LEVEL',
      line: 'The dotted line on OUT is IN LEVEL: how loud the noise was going in, level with 0 dB on IN. Where the bold line is under IN LEVEL, the phaser made that frequency quieter. Above IN LEVEL, louder.',
      requires: [PHASER_NEEDS.pink],
    },
    // True at every setting: every STAGES value makes at least one dip, and
    // the lab fixes MIX at 50%.
    {
      id: 'dips',
      anchor: 'phaser.out',
      hide: ['phaser.graph'],
      title: 'THE DIPS',
      line: 'At a few frequencies the shifted copy is exactly opposite the original sound: one pushes as the other pulls. There the two cancel, and the bold line on OUT dips. Engineers call each dip a notch.',
      requires: [],
    },
    {
      id: 'graph',
      anchor: 'phaser.graph',
      title: 'THE SWEEP GRAPH',
      line: 'The SWEEP graph shows the frequency the dips are grouped around, in Hz, from 10 s AGO (10 seconds ago) to NOW. Higher on the graph means a higher frequency. The line swings up and down.',
      requires: [PHASER_NEEDS.sweeping],
    },
    {
      id: 'range',
      anchor: 'phaser.graph',
      title: 'LOWEST AND HIGHEST',
      line: 'The blue SWEEP numbers, such as 500 to 2000 Hz, are the lowest and the highest frequency the SWEEP line reaches. The line turns around at those two values. On STATIC there is one number.',
      requires: [PHASER_NEEDS.sweeping],
    },
    {
      id: 'dipscount',
      anchor: ['phaser.dips', 'phaser.out'],
      title: 'DIPS',
      line: 'DIPS shows how many dips OUT has. A phaser makes only a few: one for every two stages in its row.',
      requires: [],
    },
    // A new fact gets its own card (rule 64): the movement, after the graph
    // that measures it.
    {
      id: 'moves',
      anchor: ['phaser.out', 'phaser.graph'],
      title: 'THE DIPS MOVE',
      line: 'As the SWEEP line goes up, all the dips on OUT move together toward the high frequencies, and you hear the sound sweep up. As the SWEEP line comes down, the dips and the sound sweep down.',
      requires: [PHASER_NEEDS.sweeping],
    },
    ...tourWith({
      readouts: {
        line: 'The readouts show STAGES, CENTER and RES (RESONANCE): how many stages are in the row, the frequency at the middle of the swing, and how much of the copy is sent back in. Long-press one for its lesson.',
        introduces: ['bezel:stages', 'bezel:center', 'bezel:res'],
        // About the readouts, true whatever the settings: assumes nothing.
        requires: [],
      },
    }).slice(1),
    // ONE card for CENTER: the key and its own slider are one control (rule
    // 16), already on the slider when the page opens.
    {
      id: 'center',
      anchor: ['lane:center', 'key:center', 'bezel:center', 'phaser.graph', 'phaser.out'],
      title: 'CENTER',
      line: 'CENTER sets the frequency at the middle of the swing: 400 to 2000 Hz. Drag the CENTER slider, or tap − and +. A higher CENTER moves the SWEEP line higher and all the dips toward the high frequencies.',
      introduces: ['lane:center', 'key:center'],
      tapTargets: ['lane:center'],
      requires: [],
    },
    controlCard(
      'stages',
      'key:stages',
      'STAGES',
      'Tap STAGES. A row of settings opens. Pick 2, 4, 6 or 8. Every two stages make one dip, so OUT shows 1, 2, 3 or 4 dips, and DIPS reads the same number. More dips cancel more of the sound.',
      ['bezel:stages', 'phaser.out', 'phaser.dips'],
      ['key:stages'],
      [],
    ),
    // SWEEP is one key with two rows. Each row's fact has its own card (rule
    // 64). DEPTH first: the RATE card's words need the dips moving.
    controlCard(
      'sweep',
      'key:sweep',
      'SWEEP: DEPTH',
      'Tap SWEEP. Two rows of settings open. The DEPTH (SWEEP) row sets how far the dips swing. Pick STATIC (the dips stand still), 50% or 100%. On 100% the SWEEP line and the sound sweep farthest.',
      ['phaser.graph'],
      ['key:sweep'],
      [],
    ),
    {
      id: 'rate',
      anchor: ['key:sweep', 'phaser.graph'],
      title: 'SWEEP: RATE',
      line: 'RATE, also in the SWEEP settings (tap SWEEP if they are closed), sets how many times a second the dips swing. Pick 0.1 Hz, 0.3 Hz, 1 Hz or 3 Hz. At a higher RATE the line’s swings are closer together.',
      tapTargets: ['key:sweep'],
      requires: [PHASER_NEEDS.sweeping],
    },
    controlCard(
      'res',
      'key:res',
      'RES (RESONANCE)',
      'Tap RES (RESONANCE). A row of settings opens. Pick 0%, 30% or 60%. RES sends part of the copy back into the stages: the bold line rises above IN LEVEL beside the dips, and the dips get shallower.',
      ['bezel:res', 'phaser.out'],
      ['key:res'],
      [],
    ),
    controlCard(
      'src',
      'key:src',
      'SOURCE',
      'Tap SOURCE. A row of settings opens. Pick PINK NOISE (a flat line on IN) or WHITE NOISE (brighter: its line rises to the right). Noise has every frequency, so every dip is heard and shown.',
      ['phaser.in'],
      ['key:src'],
      [],
    ),
    controlCard(
      'play',
      'play',
      'PLAY',
      'Tap the play button at the top to hear the phaser; tap it again to stop. The display is a model: it is worked out from the settings, not measured, so it moves with the sound on or off.',
      ['phaser.in', 'phaser.out'],
      ['play'],
      [],
    ),
  ],
  // One wiring entry per guided step, in content.ts order.
  steps: stepsWith('phaser', [
    // 1 · "Tap SOURCE if its settings are closed, and pick PINK NOISE. Then tap
    // the play button at the top to play it." The tour's SOURCE card leaves
    // the SOURCE settings open. The five opening values (the tour may have
    // moved them) are keeps: asked for only while one is off, and part of the
    // done rule. The NOTICE reads the drawing (the MODEL), so after NEXT on
    // the web it still shows.
    {
      id: 'phaser.play',
      doneLine: 'You picked PINK NOISE and pressed play.',
      done: {
        all: [
          { state: 'source', eq: 'pink' },
          KEEP.center1000.rule,
          KEEP.stages4.rule,
          KEEP.depth50.rule,
          KEEP.rate03.rule,
          KEEP.res30.rule,
          { state: 'playing' },
        ],
      },
      keep: [KEEP.center1000, KEEP.stages4, KEEP.depth50, KEEP.rate03, KEEP.res30],
      requires: [],
      tapTargets: ['lane:center', 'key:stages', 'chip:stages', 'key:sweep', 'chip:depthsweep', 'chip:rate', 'key:res', 'chip:res', 'key:src', 'chip:src', 'play'],
      anchor: ['key:src', 'play', 'phaser.in'],
      noticeAnchor: ['phaser.out'],
    },
    // 2 · "Tap SWEEP if its settings are closed, and in the DEPTH (SWEEP) row
    // pick STATIC. Drag the CENTER slider to its highest setting, 2000 Hz.
    // Watch OUT. Then drag it to its lowest, 400 Hz." The drag counts only once STATIC holds (the seq runs
    // while the rules beside it hold). The slider lands on whole hertz; a
    // hair inside each end (≥ 1980, ≤ 404) lets a finger reach it. Highest
    // first: the step leaves CENTER at 400 Hz, where steps 3 and 4 read best.
    // "Two dips" is STAGES 4; "0.4 and 2.5 times" is RES 30%: both keeps.
    {
      id: 'phaser.center',
      doneLine: 'You moved CENTER from 2000 Hz to 400 Hz.',
      done: {
        all: [
          KEEP.stages4.rule,
          KEEP.res30.rule,
          { param: 'depthsweep', eq: 0 },
          { seq: [{ param: 'center', min: 1980, show: 2000 }, { param: 'center', max: 404, show: 400 }] },
        ],
      },
      keep: [KEEP.stages4, KEEP.res30],
      requires: [],
      tapTargets: ['key:stages', 'chip:stages', 'key:res', 'chip:res', 'key:sweep', 'chip:depthsweep', 'lane:center'],
      anchor: ['key:sweep', 'lane:center', 'bezel:center', 'phaser.out', 'phaser.graph'],
      noticeAnchor: ['lane:center', 'bezel:center', 'phaser.out'],
    },
    // 3 · "Tap STAGES and pick 2. Count the dips on OUT. Then pick 4, 6 and 8."
    // The dips must hold still to be counted (STATIC, set by step 2): a keep.
    // Step 2 leaves STAGES on 4, so the first pick (2) changes the picture.
    {
      id: 'phaser.stages',
      doneLine: 'You picked STAGES 2, 4, 6 and 8 in turn.',
      done: { all: [KEEP.still.rule, { seq: [{ param: 'stages', eq: 2 }, { param: 'stages', eq: 4 }, { param: 'stages', eq: 6 }, { param: 'stages', eq: 8 }] }] },
      keep: [KEEP.still],
      requires: [],
      tapTargets: ['key:sweep', 'chip:depthsweep', 'key:stages', 'chip:stages'],
      anchor: ['key:stages', 'bezel:stages', 'phaser.out', 'phaser.dips'],
      noticeAnchor: ['bezel:stages', 'phaser.out', 'phaser.dips'],
    },
    // 4 · "Tap STAGES if its settings are closed, and pick 4. Then tap RES and
    // pick 0%. Watch OUT. Then pick 60%." Step 3 leaves STAGES on 8 and its row
    // of settings open (a second tap on STAGES would close it). The two RES picks count only once
    // STAGES reads 4. CENTER at its lowest (where step 2 left it) and PINK NOISE
    // are keeps.
    {
      id: 'phaser.res',
      doneLine: 'You picked RES 0%, then 60%.',
      done: { all: [KEEP.center400.rule, KEEP.pink.rule, { param: 'stages', eq: 4 }, { seq: [{ param: 'res', eq: 0 }, { param: 'res', eq: 0.6 }] }] },
      keep: [KEEP.center400, KEEP.pink],
      requires: [],
      tapTargets: ['lane:center', 'key:src', 'chip:src', 'key:stages', 'chip:stages', 'key:res', 'chip:res'],
      anchor: ['key:stages', 'key:res', 'bezel:res', 'phaser.out'],
      noticeAnchor: ['bezel:res', 'phaser.out'],
    },
    // 5 · "Drag the CENTER slider to 1000 Hz. Then tap SWEEP if its settings
    // are closed, and in the DEPTH (SWEEP) row pick 50%. Watch the SWEEP graph.
    // Then pick 100%." The ranges
    // quoted (500 to 2000, 250 to 4000) hold at CENTER 1000, where the slider
    // rests from 950 to 1050. Small first, then large: the step leaves DEPTH
    // on 100%, so the fast swings of step 6 are tall enough to read.
    {
      id: 'phaser.depth',
      doneLine: 'You picked DEPTH (SWEEP) 50%, then 100%.',
      // PAST 1000 Hz (Pixel walk 2026-12-15, P-C: quick + taps went on to 1058 Hz and the step waited with no
      // hint): the card says how to come back, in place of its first sentence (`given`). Step 4 leaves CENTER at
      // 400 Hz, where this rule holds, so a student on the way up reads the DO as written.
      given: 'Drag the CENTER slider to 1000 Hz.',
      done: { all: [KEEP.center1000.rule, { seq: [{ param: 'depthsweep', eq: 0.5 }, { param: 'depthsweep', eq: 1 }] }] },
      keep: [KEEP.centerNotPast],
      requires: [],
      tapTargets: ['lane:center', 'key:sweep', 'chip:depthsweep'],
      anchor: ['lane:center', 'bezel:center', 'key:sweep', 'phaser.graph'],
      noticeAnchor: ['phaser.graph', 'phaser.out'],
    },
    // 6 · "Tap SWEEP if its settings are closed, and in the RATE row pick 3 Hz.
    // Watch the SWEEP graph. Then pick 0.3 Hz." Step 5 leaves the SWEEP settings
    // open. RATE sits in the SWEEP settings (key:sweep → chip:rate).
    // The swings show only off STATIC: a keep (step 5 leaves 100%).
    {
      id: 'phaser.rate',
      doneLine: 'You picked RATE 3 Hz, then 0.3 Hz.',
      done: { all: [KEEP.sweeping.rule, { seq: [{ param: 'rate', eq: 3 }, { param: 'rate', eq: 0.3 }] }] },
      keep: [KEEP.sweeping],
      requires: [],
      tapTargets: ['key:sweep', 'chip:depthsweep', 'chip:rate'],
      anchor: ['key:sweep', 'phaser.graph'],
      noticeAnchor: ['phaser.graph', 'phaser.out'],
    },
  ]),
  freePlay: 'You’ve tried every control. Play freely.',
  // Owner 2026-12-04 (Compression): the guide must not end by dropping the
  // learner on the starting screen; say where to go now, by an on-screen name.
  endNext: 'Next: the CHECK tab has four questions on what you learned.',
  // RATE and DEPTH (SWEEP) live in the SWEEP settings; ▶ and the source have keys of their own.
  paramControls: { rate: 'sweep', depthsweep: 'sweep', source: 'src', playing: 'play' },
  labels: { center: 'CENTER', stages: 'STAGES', sweep: 'SWEEP', rate: 'RATE', depthsweep: 'DEPTH (SWEEP)', res: 'RES', src: 'SOURCE' },
  introduces: ['display', 'bezel:stages', 'bezel:center', 'bezel:res', 'lane:center', 'key:center', 'key:stages', 'key:sweep', 'key:res', 'key:src', 'play'],
};
