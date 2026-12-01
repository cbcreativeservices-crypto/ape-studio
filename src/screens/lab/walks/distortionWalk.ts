/**
 * Every walk follows docs/walkthrough/CALLOUT_RULEBOOK.md
 *
 * DISTORTION · EXPLORE walkthrough (wave 1, owner go 2026-11-29). Built to the
 * builder guide (Downloads/2026-11-29_WALKTHROUGH_LESSONS_AND_BUILDER_GUIDE.md,
 * Part 2) on the approved Reverb and Flanger walks. Pure data (no React):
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
 *   OVERSAMPLING has no readout and the display does not draw it.
 *   Opens at DRIVE +24 dB, HARD, OVERSAMPLING ON, MIX 100%, SINE 220 Hz.
 *
 * THE DISPLAY (fxAnim.tsx DistFlow inside FlowScene): the scene is FLOW_H =
 * 118 pt tall in the glass; the green DRIVE stage stands at STAGE_FRAC = 0.42
 * of the width. IN (the −20 dBFS sine, dim) runs from x 6 to stageX − 10;
 * OUT (the driven wave, faint dashed "DRIVEN (before clip)", and the shaped
 * wave coloured by level) from stageX + 10 to w − 6. The red dashed 0 dBFS
 * lines run the whole width at h/2 ± (h/2 − 22). The note at the bottom-left
 * ("IN = −20 dBFS sine", or "NOISE · SINE DRAWN" on PINK NOISE) sits under
 * IN; the legend ("— DRIVEN (before clip)  — 0 dBFS") at the bottom-right
 * sits under OUT. So `glass:in` = x 0 → 0.40, `glass:out` = x 0.44 → 1.0,
 * over the scene's height (≈ 0.12 → 0.88 of the glass).
 *
 * WHAT THE DISPLAY SHOWS, checked against every option (fxViz distShape,
 * distortionScreenGuides.ts header):
 *   HARD cuts only past +20 dB (the −20 dBFS sine × DRIVE reaches 0 dBFS
 *   there); SOFT and TUBE bend faintly below about +12 dB (fxDistCaption.ts);
 *   TUBE's DC-blocked wave flattens its top at about +0.78 and its bottom
 *   edges just past the lower line (−1.01) at +24 dB; MIX 50% PARALLEL blends
 *   in the UN-driven −20 dBFS input, 0.5 × shaped + 0.05, so the wave is
 *   always smaller (about half the lines' height at +24 dB HARD); PINK NOISE
 *   still draws the sine. The drawing never takes the source's pitch or
 *   OVERSAMPLING.
 *
 * THE SOURCE'S PITCH: `source` reads 'sine' for both SINE 220 Hz and SINE
 * 5 kHz, so steps 4 and 5 judge `srcHz` (FxLabScreen walkRaw.srcHz, the
 * generator frequency; 0 on PINK NOISE), which tells them apart. Its Show me
 * setter picks the matching source; paramControls maps it to SOURCE.
 */
import { DISTORTION_SCREEN_GUIDES } from '../distortionScreenGuides';
import { controlCard, tourWith } from '../../../features/lab/walkthrough/defaultTour';
import type { Requirement, Walk } from '../../../features/lab/walkthrough/types';
import { stepsWith } from './stepsWith';

/**
 * What the words assume is on screen (walkthrough/requires.ts). Each line can
 * show at any time, so it writes out every short form it uses.
 *   sine   — the display card says a sine enters: on PINK NOISE the drawing
 *            is still a sine, labeled NOISE · SINE DRAWN;
 *   mix100 — "flat on the 0 dBFS lines" and "edges just past the 0 dBFS line"
 *            need MIX 100%: at 50% PARALLEL the wave sits at about half the
 *            lines' height;
 *   drive24 — the TYPE card's three shapes show only once the wave is pushed
 *            past the lines: below +20 dB HARD cuts nothing;
 *   playing — the OVERSAMPLING step is heard, not seen.
 */
const NEEDS = {
  sine: { rule: { state: 'source', eq: 'sine' }, restore: 'On PINK NOISE the display still draws a sine (NOISE · SINE DRAWN). Tap SOURCE and pick SINE 220 Hz (hertz) to see the sine you hear.', tap: ['key:src', 'chip:src'] },
  mix100: { rule: { param: 'mix', eq: 1 }, restore: 'To see the wave reach the red 0 dBFS (decibels full scale) lines, tap MIX and pick 100%: 50% PARALLEL keeps it smaller.', tap: ['key:mix', 'chip:mix'] },
  drive24: { rule: { param: 'drive', min: 24 }, restore: 'To see each shape, drag the DRIVE slider to +24 dB (decibels) or more: below +20 dB HARD (FLAT TOPS) has nothing to cut.', tap: ['lane:drive'] },
  playing: { rule: { state: 'playing' }, restore: 'To hear it, tap the play button at the top to play.', tap: ['play'] },
} satisfies Record<string, Requirement>;

/** TYPE back on HARD (FLAT TOPS), asked only while it is not (rule 31). */
const HARD_FIRST = { rule: { param: 'type', eq: 0 }, hint: 'First, TYPE needs to read HARD (FLAT TOPS): tap TYPE and pick HARD (FLAT TOPS).' } as const;
/** DRIVE back on +24 dB (step 5), asked only while it is not: whole dB, so
 *  ±4 % takes +24 alone. */
const DRIVE24_FIRST = { rule: { param: 'drive', near: 24 }, hint: 'First, DRIVE needs to read +24 dB: drag the DRIVE slider to +24 dB.' } as const;

export const DISTORTION_WALK: Walk | undefined = {
  id: 'distortion.explore',
  version: 1,
  title: 'DISTORTION LAB',
  intro: DISTORTION_SCREEN_GUIDES.explore.intro,
  // The opening card (rulebook 2): calm, no controls named.
  walkIntro: {
    learn: 'How bending a wave’s shape adds new tones (harmonics), and how the bend decides which.',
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
  tour: tourWith({
    display: {
      line: 'The display: the sine enters at IN, passes the green DRIVE stage and leaves at OUT. Where the wave on the OUT side flattens at the red 0 dBFS (decibels full scale) lines, clipping adds harmonics.',
      introduces: ['display'],
      requires: [NEEDS.sine],
    },
    readouts: {
      line: 'The readouts show TYPE, DRIVE and MIX: the shape of the bend, how hard the sound is pushed, and how much of the bent sound you hear. Long-press one for its lesson.',
      introduces: ['bezel:type', 'bezel:drive', 'bezel:mix'],
      // About the readouts, true whatever the settings: assumes nothing.
      requires: [],
    },
  }).concat([
    // ONE card for DRIVE (Delay's "TIME twice" lesson): the key and its own
    // slider are one control, already on the slider when the page opens.
    {
      id: 'drive',
      anchor: ['lane:drive', 'key:drive', 'bezel:drive', 'glass:out'],
      title: 'DRIVE',
      line: 'DRIVE sets how hard the sound is pushed into the DRIVE stage. Drag the slider (or tap − / +) from +6 to +36 dB (decibels), and watch the dashed DRIVEN wave on the OUT side grow past the red lines.',
      introduces: ['lane:drive', 'key:drive'],
      tapTargets: ['lane:drive'],
      requires: [],
    },
    controlCard(
      'type',
      'key:type',
      'TYPE',
      'Tap TYPE. A row of settings opens: pick HARD (FLAT TOPS), SOFT (ROUNDED) or TUBE (LOPSIDED). That picks the shape of the bend, so you see the tops at OUT cut flat, rounded off, or bent unevenly.',
      ['bezel:type', 'glass:out'],
      ['key:type'],
      [NEEDS.drive24],
    ),
    controlCard(
      'oversampling',
      'key:oversampling',
      'OVERSAMPLING',
      'Tap OVERSAMPLING. A row of settings opens: pick ON (CLEAN) or OFF (ALIASING). The display does not change: you hear it on SINE 5 kHz (5,000 hertz), where OFF adds off-key tones.',
      ['glass:out'],
      ['key:oversampling'],
      [],
    ),
    controlCard(
      'mix',
      'key:mix',
      'MIX',
      'Tap MIX. A row of settings opens: pick 100% or 50% PARALLEL. 50% PARALLEL blends the clean, undriven sound back in with the bent one, so the wave on the OUT side gets smaller.',
      ['bezel:mix', 'glass:out'],
      ['key:mix'],
      [],
    ),
    controlCard(
      'src',
      'key:src',
      'SOURCE',
      'Tap SOURCE. A row of settings opens: pick SINE 220 Hz (hertz), SINE 5 kHz or PINK NOISE. Watch IN: the display always draws a sine, and on PINK NOISE it says NOISE · SINE DRAWN.',
      ['glass:in'],
      ['key:src'],
      [],
    ),
    controlCard('play', 'play', 'PLAY', 'Tap the play button at the top to play the source through the distortion; tap it again to stop it. The display moves either way, sound on or off.', ['glass:in', 'glass:out'], ['play'], []),
  ]),
  steps: stepsWith('distortion', [
    // 1. "Drag the DRIVE slider down to +12 dB. Then tap the play button at the top to
    //    play." The slider snaps to whole dB, so ±4 % of 12 takes only +12.
    //    HARD is the opening TYPE: asked for (a keep) only while it is off.
    //    Round, under the lines, at either MIX (50% PARALLEL: 0.25 of full scale).
    {
      id: 'distortion.gain',
      doneLine: 'You set DRIVE to +12 dB on HARD and pressed play.',
      done: { all: [{ param: 'type', eq: 0 }, { param: 'drive', near: 12 }, { state: 'playing' }] },
      keep: [HARD_FIRST],
      requires: [],
      tapTargets: ['key:type', 'chip:type', 'lane:drive', 'play'],
      // TYPE lights (with its pulse) only while its keep line shows.
      anchor: ['lane:drive', 'bezel:drive', 'play', 'glass:out'],
      noticeAnchor: 'glass:out',
    },
    // 2. "Drag the DRIVE slider all the way up, to +36 dB." All the way up: +36 only (min a hair under
    //    the end). Flat on the lines needs HARD (a keep: step 3 changes TYPE)
    //    and MIX 100%.
    {
      id: 'distortion.clip',
      doneLine: 'You raised DRIVE to +36 dB: the tops are cut flat.',
      done: { all: [{ param: 'type', eq: 0 }, { param: 'drive', min: 35.5, show: 36 }] },
      keep: [HARD_FIRST],
      requires: [NEEDS.mix100],
      tapTargets: ['key:type', 'chip:type', 'lane:drive'],
      anchor: ['lane:drive', 'bezel:drive', 'glass:out'],
      noticeAnchor: 'glass:out',
    },
    // 3. "Drag the DRIVE slider to +24 dB. Then tap TYPE and pick TUBE
    //    (LOPSIDED), then HARD (FLAT TOPS), and compare." +24 exactly (whole dB, ±4 %);
    //    TUBE then HARD, while DRIVE holds. The lopsided bottom passing the
    //    line needs MIX 100%.
    {
      id: 'distortion.lopsided',
      doneLine: 'You switched TYPE to TUBE (LOPSIDED), then to HARD.',
      done: { all: [{ param: 'drive', near: 24 }, { seq: [{ param: 'type', eq: 2 }, { param: 'type', eq: 0 }] }] },
      requires: [NEEDS.mix100],
      tapTargets: ['lane:drive', 'key:type', 'chip:type'],
      anchor: ['lane:drive', 'bezel:drive', 'key:type', 'bezel:type', 'glass:out'],
      noticeAnchor: ['bezel:type', 'glass:out'],
    },
    // 4. "Tap SOURCE and pick SINE 5 kHz. Then tap OVERSAMPLING and pick OFF
    //    (ALIASING), then ON (CLEAN)." It opens ON: OFF, then back ON. HARD is
    //    a keep. A NEEDS SOUND step: ▶ is its precondition.
    {
      id: 'distortion.aliasing',
      doneLine: 'You switched OVERSAMPLING to OFF, then back to ON.',
      done: { all: [{ param: 'type', eq: 0 }, { param: 'srcHz', eq: 5000 }, { seq: [{ param: 'oversampling', eq: 0 }, { param: 'oversampling', eq: 1 }] }] },
      keep: [HARD_FIRST],
      requires: [NEEDS.playing],
      tapTargets: ['key:type', 'chip:type', 'key:src', 'chip:src', 'key:oversampling', 'chip:oversampling'],
      anchor: ['key:src', 'key:oversampling', 'glass:in'],
      noticeAnchor: ['key:oversampling', 'glass:out'],
    },
    // 5. "Tap SOURCE and pick SINE 220 Hz. Then tap MIX and pick 50%
    //    PARALLEL." HARD and +24 dB (steps 3–4) are keeps, asked only while
    //    off. 0.5 × 1.0 + 0.5 × 0.1 = 0.55 of the lines at +24 dB HARD.
    {
      id: 'distortion.parallel',
      doneLine: 'You set MIX to 50% PARALLEL at DRIVE +24 dB.',
      done: { all: [{ param: 'type', eq: 0 }, { param: 'drive', near: 24 }, { param: 'srcHz', eq: 220 }, { param: 'mix', eq: 0.5 }] },
      keep: [HARD_FIRST, DRIVE24_FIRST],
      requires: [],
      tapTargets: ['key:type', 'chip:type', 'lane:drive', 'key:src', 'chip:src', 'key:mix', 'chip:mix'],
      anchor: ['key:src', 'key:mix', 'bezel:mix', 'glass:out'],
      noticeAnchor: 'glass:out',
    },
  ]),
  freePlay: 'You’ve tried every control. Play freely.',
  glass: {
    out: { x: 0.44, y: 0.1, w: 0.56, h: 0.8 },
    in: { x: 0, y: 0.1, w: 0.4, h: 0.8 },
  },
  paramControls: { source: 'src', srcHz: 'src', playing: 'play' },
  labels: { drive: 'DRIVE', type: 'TYPE', oversampling: 'OVERSAMPLING', mix: 'MIX', src: 'SOURCE' },
  introduces: ['display', 'bezel:type', 'bezel:drive', 'bezel:mix', 'lane:drive', 'key:drive', 'key:type', 'key:oversampling', 'key:mix', 'key:src', 'play'],
};
