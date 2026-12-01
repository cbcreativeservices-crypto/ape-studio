/**
 * Every walk follows docs/walkthrough/CALLOUT_RULEBOOK.md
 *
 * FLANGER · EXPLORE walkthrough (wave 1, owner go 2026-11-29). Built to the
 * builder guide (Downloads/2026-11-29_WALKTHROUGH_LESSONS_AND_BUILDER_GUIDE.md,
 * Part 2) and the rulebook. The Try steps are the lab's own GUIDED STEPS
 * (content.ts flanger.steps), word for word; this file adds only their wiring.
 *
 * Names (FxLabScreen fxWalkName: the dock label in lower case, letters and
 * digits only): CENTER DELAY (short CENTER) → center, the one fader, so the
 * lane is `lane:center`; RATE → rate and DEPTH → depth, both inside the SWEEP
 * group key → `key:sweep`, their chips `chip:rate` / `chip:depth`; FEEDBACK
 * (short FDBK) → fdbk; MIX → mix; SOURCE → src (values 'pink' / 'white').
 * Readouts (BezelReadouts cellName): CENTER → bezel:center, SWEEP (it shows
 * RATE) → bezel:sweep, FDBK → bezel:fdbk. MIX has no readout cell: its value
 * shows on the MIX key itself.
 *
 * Exact chip values (fxLabConfigs.tsx flangerConfig) every done rule uses:
 *   CENTER fader 0.5–5 ms, log, snap2sig (0.50 … 0.99, then 1.0 … 5.0);
 *   RATE 0.1 · 0.2 (0.2 Hz JET) · 1 · 5 (5 Hz WARBLE);
 *   DEPTH 0.3 · 0.5 · 0.9;
 *   FDBK 0 · 0.4 · 0.7 (70% METALLIC) · -0.7 (−70% HOLLOW);
 *   MIX 0.5 (50% EVEN) · 1.0 (100%).
 *
 * DISPLAY GEOMETRY (fxAnim.tsx SpectrumFlow inside FlowScene): the scene is
 * FLOW_H = 118 pt tall in the 160 pt 'S' glass; the green FLANGER stage stands
 * at STAGE_FRAC = 0.42 of the width. IN (the noise going in) runs from
 * inX0 = 8 to inX1 = stage − 18; OUT (DIPS = CANCELED HERE, the amber trace
 * over the dotted input line) from outX0 = stage + 14 to w − 8. So, as on
 * Delay, `glass:in` = x 0 → 0.40 and `glass:out` = x 0.43 → 1.0, over the
 * scene's height (≈ 0.12 → 0.88 of the glass).
 *
 * WHAT THE DISPLAY SHOWS (flangerScreenGuides.ts header, the engine's own law):
 * at MIX 50% EVEN the notches cut deep below the dotted line for FDBK 0%, 40%
 * and 70% METALLIC; at FDBK −70% HOLLOW with MIX 50% EVEN the trace is nearly
 * flat; at MIX 100% only ripples (FDBK 40%) or the hollow comb (FDBK −70%).
 * So every line that says "notches" needs MIX on 50% EVEN and FDBK not on
 * −70% HOLLOW (NOTCHES_SHOW below).
 */
import { FLANGER_SCREEN_GUIDES } from '../flangerScreenGuides';
import { controlCard, tourWith } from '../../../features/lab/walkthrough/defaultTour';
import type { Requirement, Walk } from '../../../features/lab/walkthrough/types';
import { stepsWith } from './stepsWith';

/** The deep notches on the OUT side need the dry sound at an even balance … */
const MIX_EVEN: Requirement = {
  rule: { param: 'mix', eq: 0.5 },
  restore: 'Tap MIX and pick 50% EVEN.',
  tap: ['key:mix', 'chip:mix'],
};
/** … and FDBK (FEEDBACK) off −70% HOLLOW, which at 50% EVEN draws a nearly flat trace. */
const FDBK_NOT_HOLLOW: Requirement = {
  rule: { param: 'fdbk', min: 0 },
  restore: 'Tap FDBK (FEEDBACK) and pick 0%, 40% or 70% METALLIC.',
  tap: ['key:fdbk', 'chip:fdbk'],
};
const NOTCHES_SHOW: Requirement[] = [MIX_EVEN, FDBK_NOT_HOLLOW];

export const FLANGER_WALK: Walk = {
  id: 'flanger.explore',
  version: 1,
  title: 'FLANGER LAB',
  intro: FLANGER_SCREEN_GUIDES.explore.intro,
  // The opening card: calm, no controls named (rule 2).
  walkIntro: {
    learn: 'How a very short delay makes quiet gaps in a sound, and how moving them sounds like a jet.',
    next: 'You’ll set the sweep yourself and see each change as it happens.',
  },
  // The end card's "run this guide again" line: the big button, then the header ⓘ.
  freeTapTargets: ['guideMe', 'info'],
  // Rule 27: written out the first time each appears.
  abbreviations: { FDBK: 'FEEDBACK', ms: 'milliseconds', Hz: 'hertz' },
  tour: tourWith({
    display: {
      line: 'The display: noise enters at IN, passes the green FLANGER stage and leaves at OUT. At OUT the amber line dips below the dotted input line. Each dip (a notch) is a frequency a late copy cancels.',
      introduces: ['display'],
      requires: NOTCHES_SHOW,
    },
    readouts: {
      line: 'The readouts show CENTER, SWEEP and FDBK (FEEDBACK). They give the delay time, how fast the notches move, and how much sound is sent back in. Long-press one for its lesson.',
      introduces: ['bezel:center', 'bezel:sweep', 'bezel:fdbk'],
      // About the readouts, true whatever the settings: assumes nothing.
      requires: [],
    },
  }).concat([
    // ONE card for CENTER: its key and its slider are one control to the
    // student (rule 16); CENTER is on the slider when the page opens.
    {
      id: 'center',
      anchor: ['lane:center', 'key:center', 'bezel:center', 'glass:out'],
      title: 'CENTER',
      line: 'CENTER sets the delay time in the middle of the sweep. Drag the slider (or tap − or +) from 0.50 to 5.0 ms (milliseconds). Watch the notches on the OUT side spread apart or move closer together.',
      introduces: ['lane:center', 'key:center'],
      tapTargets: ['lane:center'],
      requires: NOTCHES_SHOW,
    },
    controlCard(
      'sweep',
      'key:sweep',
      'SWEEP',
      'Tap SWEEP. Two rows of settings open. Pick RATE 0.1 Hz (hertz), 0.2 Hz JET, 1 Hz or 5 Hz WARBLE, and DEPTH 30%, 50% or 90%. RATE sets how fast the notches on the OUT side move. DEPTH sets how far.',
      ['bezel:sweep', 'glass:out'],
      ['key:sweep'],
      NOTCHES_SHOW,
    ),
    controlCard(
      'fdbk',
      'key:fdbk',
      'FDBK (FEEDBACK)',
      'Tap FDBK. A row of settings opens. Pick 0%, 40%, 70% METALLIC or −70% HOLLOW. FDBK sends the copy back in. At 70% METALLIC the peaks between the notches on the OUT side rise above the dotted line.',
      ['bezel:fdbk', 'glass:out'],
      ['key:fdbk'],
      [MIX_EVEN],
    ),
    controlCard(
      'mix',
      'key:mix',
      'MIX',
      'Tap MIX. A row of settings opens. Pick 50% EVEN or 100%. 50% EVEN mixes equal amounts of the original sound (the dry sound) and the copy. That makes the notches on the OUT side deep.',
      ['glass:out'],
      ['key:mix'],
      [FDBK_NOT_HOLLOW],
    ),
    controlCard(
      'src',
      'key:src',
      'SOURCE',
      'Tap SOURCE. A row of settings opens. Pick PINK NOISE or WHITE NOISE. Watch the noise at IN. PINK NOISE draws a flat line, and WHITE NOISE rises to the right.',
      ['glass:in'],
      ['key:src'],
      [],
    ),
    controlCard('play', 'play', 'PLAY', 'Tap the play button at the top to play the noise through the flanger, and tap it again to stop it. The display moves either way, sound on or off.', ['glass:in', 'glass:out'], ['play'], []),
  ]),
  // The lab's six GUIDED STEPS (content.ts), wired by position.
  steps: stepsWith('flanger', [
    // 1 · "Set SOURCE to PINK NOISE and tap ▶ at the start settings."
    {
      id: 'flanger.play',
      doneLine: 'You picked PINK NOISE and pressed play.',
      done: { all: [{ state: 'source', eq: 'pink' }, { state: 'playing' }] },
      requires: NOTCHES_SHOW,
      tapTargets: ['key:src', 'chip:src', 'play'],
      anchor: ['key:src', 'play', 'glass:in'],
      noticeAnchor: 'glass:out',
    },
    // 2 · "Drag CENTER down to 0.50 ms, then up to 5.0 ms." The caption rounds
    // 1 ÷ CENTER: only 0.50 ms reads 2000 Hz and only 5.0 ms reads 200 Hz
    // (snap2sig: 0.51 → 1961 Hz, 4.9 → 204 Hz), so the ends are exact.
    {
      id: 'flanger.spacing',
      doneLine: 'You moved CENTER from 0.50 ms to 5.0 ms.',
      done: { seq: [{ param: 'center', max: 0.505, show: 0.5 }, { param: 'center', min: 4.95, show: 5 }] },
      // The caption's "notches every … Hz" shows only below MIX 100%.
      requires: NOTCHES_SHOW,
      tapTargets: ['lane:center'],
      anchor: ['lane:center', 'bezel:center', 'glass:out'],
      noticeAnchor: ['bezel:center', 'glass:out', 'well:responseCaption'],
    },
    // 3 · "Set CENTER back to 2.0 ms and step FDBK from 0% to 70% METALLIC."
    // ±4 % of 2.0 ms takes only 2.0 (snap2sig: 1.9 and 2.1 lie outside).
    {
      id: 'flanger.feedback',
      doneLine: 'You moved FDBK from 0% to 70% METALLIC.',
      // MIX 50% EVEN is a `keep` (asked only while it is off) and part of the
      // done rule, never a `requires`: step 4 sets MIX to 100% while this
      // NOTICE is still on its card, and a requirement would ask it back.
      done: { all: [{ param: 'mix', eq: 0.5 }, { param: 'center', near: 2 }, { seq: [{ param: 'fdbk', eq: 0 }, { param: 'fdbk', eq: 0.7 }] }] },
      keep: [{ rule: { param: 'mix', eq: 0.5 }, hint: 'First, tap MIX and pick 50% EVEN.' }],
      requires: [],
      tapTargets: ['key:mix', 'chip:mix', 'lane:center', 'key:fdbk', 'chip:fdbk'],
      // MIX lights (with its pulse) only while its keep hint shows: the host
      // lights a kept value's control then; lit all the time it would point
      // at a key the DO does not name.
      anchor: ['lane:center', 'bezel:center', 'key:fdbk', 'bezel:fdbk', 'glass:out'],
      noticeAnchor: ['bezel:fdbk', 'glass:out'],
    },
    // 4 · "Set MIX to 100% with FDBK on 40%." Its own task is all its NOTICE
    // needs; step 5 moves FDBK on, so no requirement here either.
    {
      id: 'flanger.wet',
      doneLine: 'You set MIX to 100% and FDBK to 40%.',
      done: { all: [{ param: 'mix', eq: 1 }, { param: 'fdbk', eq: 0.4 }] },
      requires: [],
      tapTargets: ['key:mix', 'chip:mix', 'key:fdbk', 'chip:fdbk'],
      anchor: ['key:mix', 'key:fdbk', 'bezel:fdbk', 'glass:out'],
      noticeAnchor: 'glass:out',
    },
    // 5 · "Still at MIX 100%, set FDBK to −70% HOLLOW, then switch MIX to 50% EVEN."
    // MIX 100% counts only once FDBK reads −70% (the seq runs while the rule
    // beside it holds), then MIX 50% EVEN finishes it.
    {
      id: 'flanger.hollow',
      doneLine: 'You set FDBK to −70% HOLLOW, then MIX to 50% EVEN.',
      done: { all: [{ param: 'fdbk', eq: -0.7 }, { seq: [{ param: 'mix', eq: 1 }, { param: 'mix', eq: 0.5 }] }] },
      // Nothing beyond its own task: step 6 sets FDBK to 40% while this NOTICE
      // is still on its card, so a requirement on FDBK would ask it back.
      requires: [],
      tapTargets: ['key:fdbk', 'chip:fdbk', 'key:mix', 'chip:mix'],
      anchor: ['key:fdbk', 'bezel:fdbk', 'key:mix', 'glass:out'],
      noticeAnchor: 'glass:out',
    },
    // 6 · "Set FDBK to 40%, then switch RATE from 0.2 Hz JET to 5 Hz WARBLE."
    // RATE sits in the SWEEP tray (key:sweep → chip:rate).
    {
      id: 'flanger.rate',
      doneLine: 'You switched RATE from 0.2 Hz JET to 5 Hz WARBLE.',
      done: { all: [{ param: 'fdbk', eq: 0.4 }, { seq: [{ param: 'rate', eq: 0.2 }, { param: 'rate', eq: 5 }] }] },
      requires: [MIX_EVEN],
      tapTargets: ['key:fdbk', 'chip:fdbk', 'key:sweep', 'chip:rate'],
      anchor: ['key:fdbk', 'bezel:fdbk', 'key:sweep', 'bezel:sweep', 'glass:out'],
      noticeAnchor: ['bezel:sweep', 'glass:out'],
    },
  ]),
  freePlay: 'You’ve tried every control. Play freely.',
  glass: {
    out: { x: 0.43, y: 0.1, w: 0.57, h: 0.8 },
    in: { x: 0, y: 0.1, w: 0.4, h: 0.8 },
  },
  // RATE and DEPTH live in the SWEEP tray; ▶ and the source have keys of their own.
  paramControls: { rate: 'sweep', depth: 'sweep', source: 'src', playing: 'play' },
  labels: { center: 'CENTER', sweep: 'SWEEP', rate: 'RATE', depth: 'DEPTH', fdbk: 'FDBK', mix: 'MIX', src: 'SOURCE' },
  introduces: ['display', 'bezel:center', 'bezel:sweep', 'bezel:fdbk', 'lane:center', 'key:center', 'key:sweep', 'key:fdbk', 'key:mix', 'key:src', 'play'],
};
