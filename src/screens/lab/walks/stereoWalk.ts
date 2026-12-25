/**
 * Every walk follows docs/walkthrough/CALLOUT_RULEBOOK.md
 *
 * STEREO IMAGING · EXPLORE walkthrough, version 2 (2026-12-05), to the standard
 * the owner signed off for Compression on 2026-12-04 (builder guide START HERE:
 * the display finished before the words). Version 1 (2026-11-29) pointed at a
 * display that drew one 440 Hz tone whatever the SOURCE and showed nothing for
 * BASS but a line of words; two of its steps sent the learner to LAB NOTES.
 *
 * THE PAGE (fxLabConfigs.tsx stereoConfig, FxLabScreen fxWalkName):
 *   dock, in order: WIDTH (the teaching slider, on the lane when the page
 *   opens; 0 to 200%, snaps to 5%, home 100%) · PAN (L −1 / CENTER 0 / R 1) ·
 *   BASS (OFF 0 / 120 Hz) · MONO CHECK (OFF 0 / ON 1) · SOURCE (PINK NOISE ·
 *   STEREO, the one the page opens on / SINE 440 Hz · STEREO / PINK NOISE ·
 *   MONO); walk names width · pan · bass · monocheck · src;
 *   readouts: bezel:width, bezel:pan, bezel:bass, bezel:monocheck.
 *   BASS is LOCKED (key grayed, readout "—") while MONO CHECK is ON or WIDTH
 *   is 0%: no SIDE is left (stereoConfig ignoredBy).
 *
 * THE DISPLAY (fxAnim.tsx StereoFlow, model stereoScope.ts; the M glass):
 *   THE WAVES: IN draws L (amber) and R (blue) of the picked SOURCE; OUT draws
 *   them after the green M/S WIDTH stage in the engine's order (the SIDE
 *   through BASS, × WIDTH, MONO CHECK, PAN last). The note under IN reads
 *   STEREO: L AND R DIFFER or MONO: SAME NOISE IN L AND R.
 *   THE GRAPH under them, THE SIDE AFTER THE GREEN STAGE, AT EACH FREQUENCY:
 *   20 Hz to 20k, 0% to 200%, a dashed line at 100%. Its line is GREEN, the
 *   color of the stage (amber is L). WIDTH moves its line;
 *   BASS on 120 Hz bends it down at the low end; MONO CHECK ON, WIDTH 0% and
 *   PINK NOISE · MONO lay it on 0% with the reason written on it (NO SIDE: …).
 *   PAN does not move it. With the sine a white dot rides it at 440 Hz and the
 *   reading "440 Hz: SIDE N%" shows; with PINK NOISE · STEREO the area under
 *   it is filled.
 *   Regions: stereo.wave · stereo.in · stereo.out · stereo.graph · stereo.tone
 *   (the dot's column) · stereo.reading · stereo.low (the graph's low end).
 *
 * THE SOURCE: `source` reads 'pink' for both noises, so the walk reads the
 * page's own `monoSource` (true only on PINK NOISE · MONO) and `srcHz` (0 for
 * a noise, 440 for the sine). Both are `param` rules "Show me" can pick.
 *
 * THE STEPS are the lab's GUIDED STEPS (content.ts stereo), word for word;
 * this file adds only their wiring (stepsWith), by position. No step needs
 * sound: each NOTICE reads the display.
 */
import { STEREO_SCREEN_GUIDES } from '../stereoScreenGuides';
import { controlCard, tourWith } from '../../../features/lab/walkthrough/defaultTour';
import type { DoneRule, Requirement, Walk } from '../../../features/lab/walkthrough/types';
import { stepsWith } from './stepsWith';

const PINK_STEREO: DoneRule = { all: [{ param: 'monoSource', eq: false }, { param: 'srcHz', eq: 0 }] };
const PAN_CENTER: DoneRule = { param: 'pan', eq: 0 };
const MONO_OFF: DoneRule = { param: 'monocheck', eq: 0 };
/** 200%: the end of the slider (198: only 200 under the 5% snap). */
const WIDTH_200: DoneRule = { param: 'width', min: 198, show: 200 };
const WIDTH_100_UP: DoneRule = { param: 'width', min: 100, show: 100 };

/**
 * What the words assume is on screen (walkthrough/requires.ts). While one is
 * not met, a card gives way to its restore line. A restore line can show at
 * any time, so it writes out every short form it uses. A tap on a key whose
 * settings are already open closes them, so each says "if its settings are
 * closed".
 */
export const STEREO_NEEDS = {
  /** "The two lines become one / pull apart": at PAN L or R one line is flat. */
  panCenter: {
    rule: PAN_CENTER,
    restore: 'Tap PAN if its settings are closed, and pick CENTER. At PAN L (left) or R (right) one channel is turned off, and its line at OUT stays flat.',
    tap: ['key:pan', 'chip:pan'],
  },
  /** With MONO CHECK ON both lines are the MID at every WIDTH. */
  monoOff: {
    rule: MONO_OFF,
    restore: 'Tap MONO CHECK if its settings are closed, and pick OFF. ON draws L (left) and R (right) as one line: the sound turns mono.',
    tap: ['key:monocheck', 'chip:monocheck'],
  },
  /** At WIDTH 0% the two lines are already one: MONO CHECK has nothing to add. */
  widthUp: {
    rule: { param: 'width', min: 5 },
    restore: 'Drag the WIDTH slider above 0%. At WIDTH 0% the two lines at OUT are already one: the sound is mono.',
    tap: ['lane:width'],
  },
  /** The same two rules in BASS's words: its key reads LOCKED and its readout "—". */
  bassMonoOff: {
    rule: MONO_OFF,
    restore: 'Tap MONO CHECK if its settings are closed, and pick OFF. BASS is LOCKED while MONO CHECK is ON, since no SIDE is left.',
    tap: ['key:monocheck', 'chip:monocheck'],
  },
  bassWidthUp: {
    rule: { param: 'width', min: 5 },
    restore: 'Drag the WIDTH slider above 0%. BASS is LOCKED at WIDTH 0%, since no SIDE is left.',
    tap: ['lane:width'],
  },
  /** "At 100% they come out as they went in", "the line rises to the dashed
   *  line": BASS bends the line. A LOCKED BASS key (WIDTH 0% or MONO CHECK ON)
   *  does not open, so the line says how to unlock it; step 1 asks for BASS
   *  OFF too, before its own WIDTH 0% locks the key. */
  bassOff: {
    rule: { param: 'bass', eq: 0 },
    restore: 'Tap BASS if its settings are closed, and pick OFF. At BASS 120 Hz (hertz) the graph’s line bends: the deep sounds turn mono. While BASS reads LOCKED, drag the WIDTH slider above 0% to unlock it.',
    tap: ['key:bass', 'chip:bass', 'lane:width'],
  },
  /** PINK NOISE · MONO has no SIDE: nothing joins, pulls apart or bends. */
  stereoSrc: {
    rule: { param: 'monoSource', eq: false },
    restore: 'Tap SOURCE if its settings are closed, and pick PINK NOISE · STEREO. PINK NOISE · MONO has no SIDE, so WIDTH has nothing to widen.',
    tap: ['key:src', 'chip:src'],
  },
  /** The same rules in THE FILLED AREA's words: the fill needs a SIDE to stand on. */
  fillMonoOff: {
    rule: MONO_OFF,
    restore: 'Tap MONO CHECK if its settings are closed, and pick OFF. ON adds L (left) and R (right) into one, so no SIDE is left to fill in.',
    tap: ['key:monocheck', 'chip:monocheck'],
  },
  fillWidthUp: {
    rule: { param: 'width', min: 5 },
    restore: 'Drag the WIDTH slider above 0%. At WIDTH 0% no SIDE is left, so the sound is mono and the graph has nothing to fill in.',
    tap: ['lane:width'],
  },
  /** BASS on the noise: the sine has no deep sound, and with the 120 Hz
   *  filter its two lines at OUT change height (the filter shifts the SIDE's
   *  timing at 440 Hz) while the graph's reading stays near 100%. */
  bassNoise: {
    rule: PINK_STEREO,
    restore: 'Tap SOURCE if its settings are closed, and pick PINK NOISE · STEREO. BASS works on the deep sounds, and this noise has them.',
    tap: ['key:src', 'chip:src'],
  },
  /** PINK NOISE · MONO in MONO CHECK's words. */
  monoStereoSrc: {
    rule: { param: 'monoSource', eq: false },
    restore: 'Tap SOURCE if its settings are closed, and pick PINK NOISE · STEREO. PINK NOISE · MONO has no SIDE, so its two lines are already one: the noise is mono.',
    tap: ['key:src', 'chip:src'],
  },
  /** "The waves are jagged", "the graph is filled in": PINK NOISE · STEREO. */
  pinkStereo: {
    rule: PINK_STEREO,
    restore: 'To see the noise in stereo, tap SOURCE if its settings are closed, and pick PINK NOISE · STEREO.',
    tap: ['key:src', 'chip:src'],
  },
  /** The dot at 440 Hz and its reading: SINE 440 Hz · STEREO. */
  sine: {
    rule: { all: [{ param: 'monoSource', eq: false }, { param: 'srcHz', eq: 440 }] },
    restore: 'To see the dot at 440 Hz (hertz), tap SOURCE if its settings are closed, and pick SINE 440 Hz · STEREO.',
    tap: ['key:src', 'chip:src'],
  },
} satisfies Record<string, Requirement>;

/** Values a step needs that the NEXT step changes: kept (asked only while
 *  off, "First, …") and part of the done rule, never a requirement. */
const KEEP = {
  monoOff: { rule: MONO_OFF, hint: 'First, tap MONO CHECK if its settings are closed, and pick OFF.' },
  panCenter: { rule: PAN_CENTER, hint: 'First, tap PAN if its settings are closed, and pick CENTER.' },
  width200: { rule: WIDTH_200, hint: 'First, drag the WIDTH slider all the way to 200%.' },
  width100: { rule: WIDTH_100_UP, hint: 'First, drag the WIDTH slider to 100% or more.' },
};

export const STEREO_WALK: Walk | undefined = {
  id: 'stereo.explore',
  version: 2,
  title: 'STEREO IMAGING LAB',
  intro: STEREO_SCREEN_GUIDES.explore.intro,
  // The opening card (rulebook 2): calm, no controls or screen parts named.
  walkIntro: {
    learn: 'Stereo is sound for two speakers, with a part both share and a part where they differ.',
    next: 'You’ll set the width yourself and see each change as it happens.',
  },
  // The end card's "run this guide again" line: the big button, then the header ⓘ.
  freeTapTargets: ['guideMe', 'info'],
  // Rule 27: written out the first time each appears.
  abbreviations: { 'M/S': 'MID/SIDE', L: 'left', R: 'right', Hz: 'hertz' },
  tour: [
    ...tourWith({
      display: {
        line: 'The display shows a stereo sound. It has two channels, one for each speaker, L (left) and R (right). Both enter at IN, go through the green M/S (MID/SIDE) WIDTH stage and leave at OUT.',
        introduces: ['display'],
        // True on every setting and on every source.
        requires: [],
      },
    })
      .slice(0, 1)
      // Rule 40: only the waves are lit; the graph is covered until its own
      // card explains it.
      .map((c) => ({ ...c, anchor: 'stereo.wave' as const, hide: ['stereo.graph' as const] })),
    // A new fact gets its own card (rule 64): the two lines, by color. The
    // page opens on PINK NOISE · STEREO, so the jagged waves are named here,
    // the first time they are seen (rule 62).
    {
      id: 'lr',
      // Only IN: at OUT the lines can be one or flat on other settings.
      anchor: 'stereo.in',
      hide: ['stereo.graph'],
      title: 'L AND R',
      line: 'L is drawn in amber and R in blue. Each is a wave, rising and falling. They are jagged since this sound is a noise, a steady hiss. L and R are partly alike, so the lines are close only in places.',
      requires: [STEREO_NEEDS.pinkStereo],
    },
    {
      id: 'midside',
      anchor: 'stereo.wave',
      hide: ['stereo.graph'],
      title: 'MID AND SIDE',
      line: 'A stereo sound can be split into two parts. The MID is what L and R share. The SIDE is where they differ. The green stage changes only the SIDE. Then it turns the MID and SIDE back into L and R.',
      requires: [],
    },
    {
      id: 'graph',
      anchor: 'stereo.graph',
      title: 'THE GRAPH',
      line: 'The graph’s green line shows the SIDE as it leaves the green stage. The dashed line is 100%, as much as came in. At 0% there is none, so the stage sends L and R the same sound. 200% is twice as much.',
      requires: [],
    },
    {
      id: 'scale',
      anchor: 'stereo.graph',
      title: 'HOW TO READ IT',
      line: 'A frequency is how fast a sound vibrates, in Hz (hertz), the number of times each second. The graph runs from low, deep sounds at 20 Hz to high, bright ones at 20k (20,000 Hz).',
      requires: [],
    },
    {
      id: 'noise',
      anchor: ['stereo.graph', 'stereo.wave'],
      title: 'THE FILLED AREA',
      line: 'A noise, like PINK NOISE, has every frequency at once, from low to high. So it has SIDE at every frequency, and the graph is filled in under its line. The waves are jagged for the same reason.',
      // The fill needs a SIDE to stand on: gone at WIDTH 0% and in MONO CHECK.
      requires: [STEREO_NEEDS.pinkStereo, STEREO_NEEDS.fillMonoOff, STEREO_NEEDS.fillWidthUp],
    },
    ...tourWith({
      readouts: {
        line: 'The readouts show WIDTH, PAN, BASS and MONO CHECK. These four settings change how the sound spreads between left and right. Long-press one for its lesson.',
        introduces: ['bezel:width', 'bezel:pan', 'bezel:bass', 'bezel:monocheck'],
        // About the readouts, true whatever the settings: assumes nothing.
        requires: [],
      },
    }).slice(1),
    // ONE card for WIDTH: its key and its own slider are one control (rule 16),
    // already on the slider when the page opens.
    {
      id: 'width',
      anchor: ['lane:width', 'key:width', 'bezel:width', 'stereo.out', 'stereo.graph'],
      title: 'WIDTH',
      line: 'WIDTH turns the SIDE up or down. The MID stays the same. Drag the slider from 0% to 200%. More SIDE sounds wider, pulls the lines at OUT apart and raises the graph’s line. Less SIDE does the reverse.',
      introduces: ['lane:width', 'key:width'],
      tapTargets: ['lane:width'],
      requires: [STEREO_NEEDS.panCenter, STEREO_NEEDS.monoOff, STEREO_NEEDS.stereoSrc],
    },
    // True at every WIDTH, source and MONO CHECK: the engine adds L and R
    // before PAN, so one line still goes flat.
    controlCard('pan', 'key:pan', 'PAN', 'Tap PAN. A row of settings opens. Pick L, CENTER or R. L turns the right channel off, and R the left. At OUT, one line goes flat and one grows. The graph stays the same: it shows the SIDE before PAN.', ['bezel:pan', 'stereo.out', 'stereo.graph'], ['key:pan'], []),
    controlCard('bass', 'key:bass', 'BASS', 'Tap BASS. A row of settings opens. Pick OFF or 120 Hz (hertz). 120 Hz takes the SIDE out of the bass, the deep sounds, so they turn mono. The graph’s line bends down toward 20 Hz.', ['bezel:bass', 'stereo.low'], ['key:bass'], [STEREO_NEEDS.bassMonoOff, STEREO_NEEDS.bassWidthUp, STEREO_NEEDS.bassNoise]),
    controlCard('monocheck', 'key:monocheck', 'MONO CHECK', 'Tap MONO CHECK. A row of settings opens. Pick OFF or ON. ON adds L and R into one, called mono, as a single phone speaker does. At OUT, the two lines become one. On the graph, the line drops to 0%.', ['bezel:monocheck', 'stereo.out', 'stereo.graph'], ['key:monocheck'], [STEREO_NEEDS.widthUp, STEREO_NEEDS.monoStereoSrc, STEREO_NEEDS.panCenter]),
    controlCard('src', 'key:src', 'SOURCE', 'Tap SOURCE. A row of settings opens. Pick PINK NOISE · STEREO, SINE 440 Hz · STEREO or PINK NOISE · MONO. IN shows the one you pick. PINK NOISE · MONO is the same in L and R, so it has no SIDE.', ['stereo.in'], ['key:src'], []),
    // A new fact gets its own card (rule 64): what the sine adds to the graph.
    {
      id: 'tone',
      anchor: ['stereo.in', 'stereo.tone', 'stereo.reading'],
      title: 'THE DOT',
      line: 'SINE 440 Hz · STEREO is a smooth wave with one frequency. R is the same wave as L, a little later. Only the white dot on the graph shows this sound. The reading that starts with 440 Hz gives its SIDE.',
      requires: [STEREO_NEEDS.sine],
    },
    controlCard('play', 'play', 'PLAY', 'Tap the play button at the top to hear the sound, and tap it again to stop. The display is a model. It is worked out from the settings, not measured, so it moves with the sound on or off.', ['stereo.in', 'stereo.out'], ['play'], []),
  ],
  // One wiring entry per guided step, in content.ts order.
  steps: stepsWith('stereo', [
    // 1 · play, WIDTH 0%, on either stereo source (the tour leaves the sine
    // on; a step that picks the source owns the open SOURCE settings and its
    // card then sits on the graph while WIDTH is dragged). "One line" needs
    // PAN CENTER; "NO SIDE: WIDTH IS AT 0%" needs MONO CHECK OFF and a stereo
    // source (each writes its own words). Step 2 moves only WIDTH, so all
    // three are requirements. BASS OFF is asked here too: step 2 needs it, and
    // this step's WIDTH 0% locks the BASS key.
    // The source is NOT in the done rule (2026-12-05, second walk on screen):
    // the engine never asks first for a value a step's own done rule names
    // (requires.ts preconditionsUnmet), so with PINK NOISE · MONO left on the
    // card asked for nothing and the step could not be finished. As a
    // requirement only, it leads the card ("First, tap SOURCE …").
    {
      id: 'stereo.mono',
      doneLine: 'You pressed play and set WIDTH to 0%.',
      done: { all: [{ state: 'playing' }, { param: 'width', near: 0, tol: 2 }] },
      requires: [STEREO_NEEDS.panCenter, STEREO_NEEDS.monoOff, STEREO_NEEDS.stereoSrc, STEREO_NEEDS.bassOff],
      tapTargets: ['play', 'lane:width'],
      anchor: ['play', 'lane:width', 'bezel:width', 'stereo.out', 'stereo.graph'],
      noticeAnchor: ['stereo.out', 'stereo.graph'],
    },
    // 2 · WIDTH to 100%, then 200%. ±4% of 100 takes only 100. "At 100% they
    // match the lines at IN" needs PAN CENTER, BASS OFF and a stereo source.
    // MONO CHECK OFF is kept: step 3 turns it ON.
    {
      id: 'stereo.widen',
      doneLine: 'You dragged WIDTH to 100%, then to 200%.',
      done: { all: [MONO_OFF, { seq: [{ param: 'width', near: 100 }, WIDTH_200] }] },
      keep: [KEEP.monoOff],
      requires: [STEREO_NEEDS.panCenter, STEREO_NEEDS.bassOff, STEREO_NEEDS.stereoSrc],
      tapTargets: ['key:monocheck', 'chip:monocheck', 'lane:width'],
      anchor: ['lane:width', 'bezel:width', 'stereo.in', 'stereo.out', 'stereo.graph'],
      noticeAnchor: ['stereo.in', 'stereo.out', 'stereo.graph'],
    },
    // 3 · MONO CHECK ON at WIDTH 200%. WIDTH 200% and PAN CENTER are kept
    // (step 4 changes PAN); the `given` sentence shows only while both hold.
    {
      id: 'stereo.fold',
      doneLine: 'You turned MONO CHECK on at WIDTH 200%.',
      given: 'WIDTH is already at 200%, as its readout shows.',
      done: { all: [WIDTH_200, PAN_CENTER, { param: 'monocheck', eq: 1 }] },
      keep: [KEEP.width200, KEEP.panCenter],
      requires: [STEREO_NEEDS.monoStereoSrc],
      tapTargets: ['lane:width', 'key:pan', 'chip:pan', 'key:monocheck', 'chip:monocheck'],
      // WIDTH lights (with its pulse) only while its keep hint shows.
      anchor: ['key:monocheck', 'bezel:monocheck', 'stereo.out', 'stereo.graph'],
      noticeAnchor: ['stereo.out', 'stereo.graph'],
    },
    // 4 · MONO CHECK OFF, PAN L. True at every WIDTH and source: R flat, L × √2.
    {
      id: 'stereo.pan',
      doneLine: 'You turned MONO CHECK off and set PAN to L.',
      done: { all: [MONO_OFF, { param: 'pan', eq: -1 }] },
      requires: [],
      tapTargets: ['key:monocheck', 'chip:monocheck', 'key:pan', 'chip:pan'],
      anchor: ['key:monocheck', 'key:pan', 'bezel:pan', 'stereo.out', 'stereo.graph'],
      noticeAnchor: ['stereo.out', 'stereo.graph', 'bezel:pan'],
    },
    // 5 · PAN CENTER, PINK NOISE · MONO, WIDTH down. WIDTH comes from step 3's
    // 200%; the seq advances one rule per change and only once PAN and SOURCE
    // are right. Its first rule (any WIDTH) passes on the change that makes
    // them right; the second takes ONE move down after it (a 5% snap, a drag,
    // or holding − to 0% in one jump). It was ≤ 195 then ≤ 190: holding −
    // jumped 200% to 0% in one change, passed only the first, and at 0% − then
    // changes nothing, so the step could never finish (Pixel 2026-12-15, owner
    // "Yes, fix both"). The source's own words come first on the graph, so
    // MONO CHECK does not matter here.
    {
      id: 'stereo.monosource',
      doneLine: 'You picked PINK NOISE · MONO and moved WIDTH.',
      done: { all: [PAN_CENTER, { param: 'monoSource', eq: true }, { seq: [{ param: 'width', max: 200, show: 200 }, { param: 'width', max: 195, show: 100 }] }] },
      requires: [],
      tapTargets: ['key:pan', 'chip:pan', 'key:src', 'chip:src', 'lane:width'],
      anchor: ['key:pan', 'key:src', 'lane:width', 'bezel:width', 'stereo.in', 'stereo.out', 'stereo.graph'],
      noticeAnchor: ['stereo.in', 'stereo.out', 'stereo.graph'],
    },
    // 6 · PINK NOISE · STEREO, BASS 120 Hz. BASS is LOCKED while MONO CHECK
    // is ON or WIDTH is 0%; from 100% up the bend is plain to see, so WIDTH
    // 100% or more is kept (step 5 leaves it wherever the drag ended).
    // BASS goes OFF, then 120 Hz (a seq): a student who left BASS on 120 Hz
    // would finish the step without seeing the line bend.
    {
      id: 'stereo.bassmono',
      doneLine: 'You picked PINK NOISE · STEREO and BASS 120 Hz.',
      done: { all: [PINK_STEREO, WIDTH_100_UP, { seq: [{ param: 'bass', eq: 0 }, { param: 'bass', eq: 120 }] }] },
      keep: [KEEP.width100],
      requires: [STEREO_NEEDS.bassMonoOff, STEREO_NEEDS.panCenter],
      tapTargets: ['lane:width', 'key:src', 'chip:src', 'key:bass', 'chip:bass'],
      anchor: ['key:src', 'key:bass', 'bezel:bass', 'stereo.out', 'stereo.low'],
      noticeAnchor: ['stereo.low', 'stereo.out', 'bezel:bass'],
    },
  ]),
  freePlay: 'You’ve tried every control. Play freely.',
  endNext: 'Next: the CHECK tab has four questions on what you learned.',
  // monoSource and srcHz tell the sources apart (header): both belong to SOURCE.
  paramControls: { source: 'src', monoSource: 'src', srcHz: 'src', playing: 'play' },
  labels: { width: 'WIDTH', pan: 'PAN', bass: 'BASS', monocheck: 'MONO CHECK', src: 'SOURCE' },
  introduces: ['display', 'bezel:width', 'bezel:pan', 'bezel:bass', 'bezel:monocheck', 'lane:width', 'key:width', 'key:pan', 'key:bass', 'key:monocheck', 'key:src', 'play'],
};
