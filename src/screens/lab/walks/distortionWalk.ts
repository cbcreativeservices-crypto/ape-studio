/**
 * Every walk follows docs/walkthrough/CALLOUT_RULEBOOK.md
 *
 * DISTORTION · EXPLORE walkthrough, version 2 (2026-12-04): brought to the
 * standard the owner signed off for Compression on 2026-12-04, on the Phaser
 * walk's plan (the display finished BEFORE the words: builder guide, START
 * HERE). Version 1 was wave 1 of 2026-11-29. Pure data (no React):
 * test/walkthroughDistortion_20261129.test.ts imports it.
 *
 * THE PAGE (fxLabConfigs.tsx distConfig, FxLabScreen fxWalkName):
 *   dock, in order — DRIVE (the teaching slider, on the lane when the page
 *   opens; +6 … +36 dB, snapped to whole dB) · TYPE (HARD (FLAT TOPS) 0 /
 *   SOFT (ROUNDED) 1 / TUBE (LOPSIDED) 2) · OVERSAMPLING (ON (CLEAN) 1 /
 *   OFF (ALIASING) 0) · MIX (100% 1 / 50% PARALLEL 0.5) · SOURCE (SINE 220 Hz
 *   / SINE 5 kHz / PINK NOISE; no CLICK, so SOURCE never takes the slider);
 *   walk names drive · type · oversampling · mix · src;
 *   readouts — TYPE → `bezel:type`, DRIVE → `bezel:drive`, MIX → `bezel:mix`.
 *   Opens at DRIVE +24 dB, HARD, OVERSAMPLING ON, MIX 100%, SINE 220 Hz.
 *
 * THE DISPLAY (fxAnim.tsx DistFlow, the tall M glass; model = distScope.ts,
 * the engine's own law, modules/ape-dsp/ios/core/Effects.hpp):
 *   on top, the wave: IN (the −20 dBFS sine, dim) ▸ the green DRIVE stage ▸
 *   OUT (the faint dashed "DRIVEN (before clip)" wave and the shaped wave,
 *   coloured by level), between the two dashed red 0 dBFS lines. A change of
 *   a setting enters at the stage and travels across OUT with the wave
 *   (owner 2026-11-22). The note under IN reads "IN = −20 dBFS sine", or
 *   "NOISE · SINE DRAWN" on PINK NOISE.
 *   Under it, the FREQUENCY GRAPH (100 Hz to 20 kHz, +6 down to −60 dBFS,
 *   lines at 0 / −20 / −40 / −60 dBFS and marks at 100 Hz, 1k, 10k): one
 *   upright line for each frequency of the sound at OUT that reaches
 *   −60 dBFS: the white NOTE, the amber HARMONICS (whole multiples of the
 *   note) and the purple ALIASES (everything else); beside it NOTE (the
 *   note's frequency), HARMONICS and ALIASES (how many lines of each are
 *   drawn) and MODEL, NOT MEASURED. On PINK NOISE it draws no lines and says
 *   so. Regions: distortion.wave · distortion.in · distortion.out ·
 *   distortion.graph · distortion.counts.
 *
 * NUMBERS the words count on (scratch run of distScope.ts, 2026-12-04; the
 * test re-runs every one):
 *   SINE 220 Hz never draws an alias (each folded line is under −60 dBFS).
 *   HARD, OVERSAMPLING ON, MIX 100%: HARMONICS 0 from +6 to +20 dB (the
 *   −20 dBFS sine × DRIVE reaches 0 dBFS at +20), 15 at +24 dB, 30 at +36 dB
 *   (34 with OVERSAMPLING OFF; 24 at MIX 50%). At +12 dB the note is −8 dBFS.
 *   +24 dB HARD: 660 Hz −14, 1100 Hz −43, 1540 Hz −30 dBFS. +36 dB HARD:
 *   660 Hz −8, 1100 Hz −13 dBFS.
 *   +24 dB TUBE: 6 harmonics (440, 660, 880, 1100, 1320 and 1760 Hz; 440 Hz
 *   −17, 660 Hz −20, 880 Hz −28 dBFS; no line at 1540 Hz, which is HARD’s); its
 *   DC-blocked wave flattens its top at about +0.78 and its bottom edges
 *   just past the lower line (−1.01). HARD draws no line at 440 Hz.
 *   +24 dB SOFT: 3 harmonics (660, 1100, 1540 Hz).
 *   +24 dB HARD, MIX 50% PARALLEL: 0.5 × shaped + 0.5 × the −20 dBFS input,
 *   so the wave peaks at 0.55 of the lines; every harmonic is 6 dB lower and
 *   HARMONICS reads 10 (OVERSAMPLING ON or OFF): five fall under −60 dBFS.
 *   SINE 5 kHz, HARD, +24 dB, MIX 100%: one harmonic (15 kHz). OVERSAMPLING
 *   OFF: ALIASES 7 (3, 7, 9, 11, 13, 17 and 19 kHz), the tallest 13 kHz at
 *   −29.7 dBFS and 7 kHz at −38.6 dBFS. ON: ALIASES 3 (3, 13 and 17 kHz), the
 *   tallest −48.3 dBFS. A clipped note's own line can pass 0 dBFS (+1.5 dBFS
 *   at +24 dB HARD): the wave's peaks stay at the lines, so no card reads
 *   the NOTE line's height.
 *
 * THE SOURCE'S PITCH: `source` reads 'sine' for both SINE 220 Hz and SINE
 * 5 kHz, so the words that name a frequency judge `srcHz` (FxLabScreen
 * walkRaw.srcHz, the generator frequency; 0 on PINK NOISE). Its Show me
 * setter picks the matching source; paramControls maps it to SOURCE.
 */
import { DISTORTION_SCREEN_GUIDES } from '../distortionScreenGuides';
import { controlCard, tourWith } from '../../../features/lab/walkthrough/defaultTour';
import type { Requirement, Walk } from '../../../features/lab/walkthrough/types';
import { stepsWith } from './stepsWith';

/**
 * What the words assume is on screen (walkthrough/requires.ts). While one is
 * not met, a card gives way to its restore line. A restore line can show at
 * any time, so it writes out every short form it uses. A tap on a key whose
 * settings are already open closes them, so each says "if its settings are
 * closed".
 */
export const DISTORTION_NEEDS = {
  /** "A sine enters", "IN = −20 dBFS sine", the lines of the FREQUENCY GRAPH:
   *  on PINK NOISE the wave is labeled NOISE · SINE DRAWN and no line is drawn. */
  sine: {
    rule: { state: 'source', eq: 'sine' },
    restore: 'To see the sine, tap SOURCE if its settings are closed, and pick SINE 220 Hz (hertz).',
    tap: ['key:src', 'chip:src'],
  },
  /** "NOTE reads 220 Hz", "660 Hz (3 × 220)", "ALIASES reads 0". */
  sine220: {
    rule: { param: 'srcHz', eq: 220 },
    restore: 'To see the note at 220 Hz (hertz), tap SOURCE if its settings are closed, and pick SINE 220 Hz.',
    tap: ['key:src', 'chip:src'],
  },
  /** The amber lines, and TYPE's three shapes, show once the wave is pushed
   *  past the lines: below +21 dB, HARD (FLAT TOPS) bends nothing. */
  drive24: {
    rule: { param: 'drive', min: 24 },
    restore: 'To see the wave bent, drag the DRIVE slider to +24 dB (decibels) or more.',
    tap: ['lane:drive'],
  },
} satisfies Record<string, Requirement>;

/** The values a step's NOTICE counts on, asked for only while one is off (a
 *  `keep`), in dock order. DRIVE snaps to whole dB, so ±4 % takes +24 alone. */
const KEEP = {
  drive24: { rule: { param: 'drive', near: 24 }, hint: 'First, drag the DRIVE slider to +24 dB.' },
  hard: { rule: { param: 'type', eq: 0 }, hint: 'First, tap TYPE if its settings are closed, and pick HARD (FLAT TOPS).' },
  osOn: { rule: { param: 'oversampling', eq: 1 }, hint: 'First, tap OVERSAMPLING if its settings are closed, and pick ON (CLEAN).' },
  mix100: { rule: { param: 'mix', eq: 1 }, hint: 'First, tap MIX if its settings are closed, and pick 100%.' },
  sine220: { rule: { param: 'srcHz', eq: 220 }, hint: 'First, tap SOURCE if its settings are closed, and pick SINE 220 Hz.' },
} as const;

export const DISTORTION_WALK: Walk | undefined = {
  id: 'distortion.explore',
  version: 2,
  title: 'DISTORTION LAB',
  intro: DISTORTION_SCREEN_GUIDES.explore.intro,
  // The opening card (rule 2): calm, no controls or screen parts named.
  walkIntro: {
    learn: 'How bending a wave adds new frequencies (harmonics), and how the bend decides which.',
    next: 'You’ll bend the wave yourself and see each change as it happens.',
  },
  // The end card's "run this guide again" line: the big button, then the header ⓘ.
  freeTapTargets: ['guideMe', 'info'],
  // Rule 27: written out the first time each appears.
  abbreviations: {
    dBFS: 'decibels full scale',
    dB: 'decibels',
    Hz: 'hertz',
    kHz: '1,000 hertz',
  },
  tour: [
    ...tourWith({
      display: {
        line: 'On the display, a sine (a smooth wave with one frequency, one steady pitch) enters at IN, goes through the green DRIVE stage and leaves at OUT. The stage can make the wave louder and bend its shape.',
        introduces: ['display'],
        requires: [DISTORTION_NEEDS.sine],
      },
    })
      .slice(0, 1)
      // Rule 40: only the wave is lit; the FREQUENCY GRAPH is covered until
      // its own card explains it.
      .map((c) => ({ ...c, anchor: 'distortion.wave' as const, hide: ['distortion.graph' as const] })),
    // A new fact gets its own card (rule 64). The reference point before any
    // change (rule 55): the loudest level, and how far under it the sine is.
    {
      id: 'zero',
      anchor: 'distortion.wave',
      hide: ['distortion.graph'],
      title: 'THE RED LINES',
      line: 'The dashed red lines mark 0 dBFS (decibels full scale): the loudest level digital audio can hold. Quieter levels are minus numbers, so the sine at IN, at −20 dBFS, is well inside the lines.',
      requires: [DISTORTION_NEEDS.sine],
    },
    // The dashed wave, by its name on the drawing.
    {
      id: 'driven',
      anchor: 'distortion.out',
      hide: ['distortion.graph'],
      title: 'DRIVEN',
      line: 'The faint dashed wave at OUT is DRIVEN (before clip): the sine after DRIVE made it louder, and so taller. Its tops pass the red lines: too loud to hold. To clip is to cut off the part past the lines.',
      // "Its tops reach past the red lines": DRIVE past +20 dB. "The sine": not PINK NOISE.
      requires: [DISTORTION_NEEDS.sine, DISTORTION_NEEDS.drive24],
    },
    {
      id: 'colors',
      anchor: 'distortion.out',
      hide: ['distortion.graph'],
      title: 'THE COLORS',
      line: 'The colored wave at OUT is the sound that comes out. Its color shows its level: blue near the middle line, where it is quiet, then green, yellow and orange, up to red at the 0 dBFS lines.',
      requires: [],
    },
    {
      id: 'graph',
      anchor: 'distortion.graph',
      title: 'THE FREQUENCY GRAPH',
      line: 'The FREQUENCY GRAPH draws each frequency at OUT, from 100 to 20,000 Hz (hertz), as an upright line: low (deep) at the left, high (bright) at the right. 1k is 1,000 Hz and 10k is 10,000 Hz.',
      requires: [DISTORTION_NEEDS.sine],
    },
    {
      id: 'height',
      anchor: 'distortion.graph',
      title: 'HOW LOUD',
      // A clipped note's own line can pass 0 dBFS (+1.5 dBFS at +24 dB HARD), so the
      // card says what 0 dBFS on this scale IS, not that nothing passes it.
      line: 'A taller line is a louder frequency. A line that reaches 0 dBFS is as loud as a sine that touches the red lines. −20, −40 and −60 dBFS are each quieter than that. Under −60 dBFS, no line is drawn.',
      requires: [DISTORTION_NEEDS.sine],
    },
    {
      id: 'note',
      anchor: ['distortion.counts', 'distortion.graph'],
      title: 'NOTE',
      line: 'The white line is the NOTE: the frequency of the sine going in. NOTE reads 220 Hz now: the pitch you hear, 220 vibrations a second. A sine that is not bent has that one frequency and no other.',
      requires: [DISTORTION_NEEDS.sine220],
    },
    {
      id: 'harmonics',
      anchor: ['distortion.counts', 'distortion.graph'],
      title: 'HARMONICS',
      line: 'The amber lines are HARMONICS: new frequencies the bend adds, at whole multiples of the note, such as 660 Hz (3 times 220) and 1100 Hz (5 times 220). HARMONICS shows how many are drawn.',
      requires: [DISTORTION_NEEDS.sine220, DISTORTION_NEEDS.drive24],
    },
    {
      id: 'aliases',
      anchor: ['distortion.counts', 'distortion.graph'],
      title: 'ALIASES',
      line: 'ALIASES counts purple lines: wrong frequencies that are not multiples of the note. They appear when a harmonic is too high for digital audio to hold. ALIASES reads 0 now: none is loud enough to draw.',
      requires: [DISTORTION_NEEDS.sine220],
    },
    ...tourWith({
      readouts: {
        line: 'The readouts show your settings. TYPE is the shape of the bend. DRIVE is how much the sound is turned up before the bend. MIX is how much of the bent sound you hear. Long-press one for its lesson.',
        introduces: ['bezel:type', 'bezel:drive', 'bezel:mix'],
        // About the readouts, true whatever the settings: assumes nothing.
        requires: [],
      },
    }).slice(1),
    // ONE card for DRIVE: the key and its own slider are one control (rule
    // 16), already on the slider when the page opens.
    {
      id: 'drive',
      anchor: ['lane:drive', 'key:drive', 'bezel:drive', 'distortion.out'],
      title: 'DRIVE',
      line: 'DRIVE turns the sound up before the stage bends it, by +6 to +36 dB (decibels): +12 dB raises −20 dBFS to −8 dBFS. Drag the slider, or tap − or +. Each change travels from the stage across OUT.',
      introduces: ['lane:drive', 'key:drive'],
      tapTargets: ['lane:drive'],
      requires: [],
    },
    controlCard(
      'type',
      'key:type',
      'TYPE',
      'Tap TYPE. A row of settings opens. Pick HARD (FLAT TOPS), SOFT (ROUNDED) or TUBE (LOPSIDED). At OUT the wave is cut flat, rounded off or bent more on top than below, as in a tube amplifier.',
      ['bezel:type', 'distortion.out'],
      ['key:type'],
      [DISTORTION_NEEDS.drive24],
    ),
    controlCard(
      'oversampling',
      'key:oversampling',
      'OVERSAMPLING',
      'Tap OVERSAMPLING. A row of settings opens. Pick ON (CLEAN) or OFF (ALIASING). ON removes most of the too-high harmonics before they turn into ALIASES. On this 220 Hz sine, ALIASES reads 0 either way.',
      ['distortion.counts'],
      ['key:oversampling'],
      // "On this 220 Hz sine, ALIASES reads 0 either way": SINE 220 Hz draws no alias at any setting.
      [DISTORTION_NEEDS.sine220],
    ),
    controlCard(
      'mix',
      'key:mix',
      'MIX',
      'Tap MIX. A row of settings opens. Pick 100% or 50% PARALLEL. PARALLEL plays two copies at once: half the bent sound and half the quiet, clean sound from IN. OUT gets quieter, shown smaller.',
      ['bezel:mix', 'distortion.out'],
      ['key:mix'],
      [],
    ),
    controlCard(
      'src',
      'key:src',
      'SOURCE',
      'Tap SOURCE. A row of settings opens. Pick the sound going in: SINE 220 Hz, SINE 5 kHz (5,000 hertz) or PINK NOISE (a hiss). On a sine, the white NOTE line moves to its frequency, the pitch you hear.',
      ['distortion.in', 'distortion.graph'],
      ['key:src'],
      [],
    ),
    // A new fact gets its own card (rule 64): what PINK NOISE does to the two
    // drawings. True whatever the source is now, so it assumes nothing.
    {
      id: 'noise',
      anchor: ['distortion.in', 'distortion.graph'],
      title: 'PINK NOISE',
      line: 'PINK NOISE has every frequency at once, so the FREQUENCY GRAPH draws no lines for it. The wave is still drawn as a sine, labeled NOISE · SINE DRAWN, so you can see the bend. You hear it in the hiss.',
      requires: [],
    },
    controlCard(
      'play',
      'play',
      'PLAY',
      'Tap the play button at the top to hear the distortion; tap it again to stop. The display is a model: it is worked out from the settings, not measured, so it moves with the sound on or off.',
      ['distortion.in', 'distortion.out'],
      ['play'],
      [],
    ),
  ],
  // One wiring entry per guided step, in content.ts order. No step needs
  // sound: each NOTICE reads the display (the MODEL), playing or stopped.
  steps: stepsWith('distortion', [
    // 1 · "Drag the DRIVE slider to +12 dB. Then tap the play button at the
    // top to play." The slider snaps to whole dB, so ±4 % of 12 takes only
    // +12. "One line" and "HARMONICS reads 0" are HARD's (SOFT draws 1 at
    // +12 dB, TUBE 2): a keep. "Only to −8 dBFS" is what OUT shows at MIX
    // 100% (50%: −12.1 dBFS): a keep too.
    {
      id: 'distortion.gain',
      doneLine: 'You set DRIVE to +12 dB on HARD and pressed play.',
      done: { all: [KEEP.hard.rule, KEEP.mix100.rule, { param: 'drive', near: 12 }, { state: 'playing' }] },
      keep: [KEEP.hard, KEEP.mix100],
      requires: [DISTORTION_NEEDS.sine],
      tapTargets: ['key:type', 'chip:type', 'key:mix', 'chip:mix', 'lane:drive', 'play'],
      // TYPE lights (with its pulse) only while its keep line shows.
      anchor: ['lane:drive', 'bezel:drive', 'play', 'distortion.out'],
      noticeAnchor: ['distortion.out', 'distortion.graph'],
    },
    // 2 · "Drag the DRIVE slider all the way up, to +36 dB." All the way up:
    // +36 only (min a hair under the end). "HARMONICS reads 30" is HARD,
    // OVERSAMPLING ON (OFF: 34), MIX 100% (50%: 24) on SINE 220 Hz: keeps.
    {
      id: 'distortion.clip',
      doneLine: 'You turned DRIVE up to +36 dB and clipped the sine.',
      done: { all: [KEEP.hard.rule, KEEP.osOn.rule, KEEP.mix100.rule, KEEP.sine220.rule, { param: 'drive', min: 35.5, show: 36 }] },
      keep: [KEEP.hard, KEEP.osOn, KEEP.mix100, KEEP.sine220],
      requires: [],
      tapTargets: ['key:type', 'chip:type', 'key:oversampling', 'chip:oversampling', 'key:mix', 'chip:mix', 'key:src', 'chip:src', 'lane:drive'],
      anchor: ['lane:drive', 'bezel:drive', 'distortion.out'],
      noticeAnchor: ['distortion.out', 'distortion.graph'],
    },
    // 3 · "Drag the DRIVE slider to +24 dB. Then tap TYPE if its settings
    // are closed, and pick TUBE (LOPSIDED). Watch the display. Then pick
    // HARD (FLAT TOPS)." +24 exactly; TUBE then HARD, while DRIVE holds. The
    // bottom passing the line needs MIX 100%; "440 Hz" needs SINE 220 Hz.
    {
      id: 'distortion.lopsided',
      doneLine: 'You switched TYPE to TUBE (LOPSIDED), then to HARD.',
      done: { all: [KEEP.mix100.rule, KEEP.sine220.rule, { param: 'drive', near: 24 }, { seq: [{ param: 'type', eq: 2 }, { param: 'type', eq: 0 }] }] },
      keep: [KEEP.mix100, KEEP.sine220],
      requires: [],
      tapTargets: ['key:mix', 'chip:mix', 'key:src', 'chip:src', 'lane:drive', 'key:type', 'chip:type'],
      anchor: ['lane:drive', 'bezel:drive', 'key:type', 'bezel:type', 'distortion.out'],
      noticeAnchor: ['bezel:type', 'distortion.out', 'distortion.graph'],
    },
    // 4 · "Tap SOURCE if its settings are closed, and pick SINE 5 kHz. Then
    // tap OVERSAMPLING if its settings are closed, and pick OFF (ALIASING).
    // Watch the FREQUENCY GRAPH. Then pick ON (CLEAN)." It opens ON: OFF,
    // then back ON. "7" and "3" are DRIVE +24 dB, HARD, MIX 100%: keeps. Seen
    // on the graph, so no sound is needed (version 1 was a NEEDS SOUND step).
    {
      id: 'distortion.aliasing',
      doneLine: 'You switched OVERSAMPLING to OFF, then back to ON.',
      done: {
        all: [
          KEEP.drive24.rule,
          KEEP.hard.rule,
          KEEP.mix100.rule,
          { param: 'srcHz', eq: 5000 },
          { seq: [{ param: 'oversampling', eq: 0 }, { param: 'oversampling', eq: 1 }] },
        ],
      },
      keep: [KEEP.drive24, KEEP.hard, KEEP.mix100],
      requires: [],
      tapTargets: ['lane:drive', 'key:type', 'chip:type', 'key:mix', 'chip:mix', 'key:src', 'chip:src', 'key:oversampling', 'chip:oversampling'],
      anchor: ['key:src', 'key:oversampling', 'distortion.graph'],
      noticeAnchor: ['key:oversampling', 'distortion.graph'],
    },
    // 5 · "Tap SOURCE if its settings are closed, and pick SINE 220 Hz. Then
    // tap MIX if its settings are closed, and pick 50% PARALLEL." DRIVE +24 dB
    // and HARD (steps 3 and 4) are keeps. 0.5 × 1.0 + 0.5 × 0.1 = 0.55 of the
    // lines; HARMONICS 15, then 10, with OVERSAMPLING ON or OFF.
    {
      id: 'distortion.parallel',
      doneLine: 'You set MIX to 50% PARALLEL at DRIVE +24 dB.',
      done: { all: [KEEP.drive24.rule, KEEP.hard.rule, KEEP.sine220.rule, { param: 'mix', eq: 0.5 }] },
      keep: [KEEP.drive24, KEEP.hard],
      requires: [],
      tapTargets: ['lane:drive', 'key:type', 'chip:type', 'key:src', 'chip:src', 'key:mix', 'chip:mix'],
      anchor: ['key:src', 'key:mix', 'bezel:mix', 'distortion.out'],
      noticeAnchor: ['distortion.out', 'distortion.graph'],
    },
  ]),
  freePlay: 'You’ve tried every control. Play freely.',
  endNext: 'Next: the CHECK tab has four questions on what you learned.',
  paramControls: { source: 'src', srcHz: 'src', playing: 'play' },
  labels: { drive: 'DRIVE', type: 'TYPE', oversampling: 'OVERSAMPLING', mix: 'MIX', src: 'SOURCE' },
  introduces: ['display', 'bezel:type', 'bezel:drive', 'bezel:mix', 'lane:drive', 'key:drive', 'key:type', 'key:oversampling', 'key:mix', 'key:src', 'play'],
};
