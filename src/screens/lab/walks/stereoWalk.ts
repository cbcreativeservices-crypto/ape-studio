/**
 * Every walk follows docs/walkthrough/CALLOUT_RULEBOOK.md
 *
 * STEREO IMAGING · EXPLORE walkthrough (wave 1 batch B, owner go 2026-11-29).
 * Built to the builder guide (Downloads/2026-11-29_WALKTHROUGH_LESSONS_AND_
 * BUILDER_GUIDE.md, Part 2, and its batch-B addendum) on the approved Reverb
 * and Flanger walks. The Try steps are the lab's own GUIDED STEPS (content.ts
 * stereo.steps), word for word; this file adds only their wiring.
 *
 * THE PAGE (fxLabConfigs.tsx stereoConfig, FxLabScreen fxWalkName):
 *   dock, in order — WIDTH (the teaching slider, on the lane when the page
 *   opens; 0–200 %, snaps to 5 %, home 100 %) · PAN (L −1 / CENTER 0 / R 1) ·
 *   BASS (the BASS-MONO key's short label: OFF 0 / 120 Hz) · MONO CHECK
 *   (OFF 0 / ON 1) · SOURCE (engine 10+, the web preview included:
 *   PINK NOISE · STEREO / SINE 440 Hz · STEREO / PINK NOISE · MONO);
 *   walk names width · pan · bass · monocheck · src;
 *   readouts — WIDTH → bezel:width, PAN → bezel:pan, BASS → bezel:bass,
 *   MONO CHECK → bezel:monocheck (a narrow phone shows MONO).
 *   BASS is LOCKED (key grayed, readout "—") while MONO CHECK is ON or WIDTH
 *   is 0 %: no SIDE is left (stereoConfig ignoredBy).
 *
 * THE DISPLAY (fxAnim.tsx StereoFlow inside FlowScene, flavor 'width'): the
 * scene is FLOW_H = 118 pt in the 160 pt glass (y 0.13 → 0.87); the green
 * M/S WIDTH stage stands at STAGE_FRAC = 0.42. IN draws two traces from
 * x 6 to stage − 10, OUT from stage + 10 to w − 6: L amber, R blue, the
 * legend "— L — R" bottom right. The note under IN (bottom left) reads
 * STEREO TEST TONE · L ≠ R (a stereo source), SAME TONE IN L AND R (PINK
 * NOISE · MONO) or, with BASS on 120 Hz, TONE 440 Hz: NO CHANGE (any source);
 * with BASS on, BASS-MONO 120 Hz is written at the bottom of OUT.
 *   `in`   x 0 → 0.40;   `out`  x 0.44 → 1.0 (both y 0.1 → 0.9);
 *   `note` the note line, measured in the preview (see `glass` below).
 * What the OUT traces do, from the drawing's own law (outL / outR):
 *   WIDTH 0 % → one line (with PAN CENTER; at L or R one trace is flat and
 *   the other is the MID lifted, so two lines); MONO CHECK ON → both on one
 *   line at every WIDTH and PAN; PAN L → R flat, L × √2 (whatever WIDTH,
 *   source or MONO CHECK OFF); PINK NOISE · MONO → L = R, one line at every
 *   WIDTH. BASS changes nothing drawn but the note and its tag.
 *
 * THE SOURCE (engine fix 2026-11-30, the Stereo HOLD closed): `source` reads
 * 'pink' for BOTH PINK NOISE · STEREO and PINK NOISE · MONO, so the walk reads
 * the page's own `monoSource` (true only on PINK NOISE · MONO, the one
 * monoCompare source) and `srcHz` (0 for noise, 440 for the sine). Both are
 * `param` rules, so "Show me" can pick them (FxLabScreen walk setters):
 *   PINK NOISE · MONO   = monoSource true;
 *   PINK NOISE · STEREO = monoSource false and srcHz 0;
 *   a stereo source     = monoSource false.
 */
import { STEREO_SCREEN_GUIDES } from '../stereoScreenGuides';
import { controlCard, tourWith } from '../../../features/lab/walkthrough/defaultTour';
import type { Requirement, Walk } from '../../../features/lab/walkthrough/types';
import { stepsWith } from './stepsWith';

/**
 * What the words assume is on screen (walkthrough/requires.ts). Each line can
 * show at any time, so it writes out every short form it uses.
 *   panCenter — "the traces become one line / pull apart": at PAN L or R one
 *               trace is flat whatever WIDTH does;
 *   monoOff   — with MONO CHECK ON both traces sit on one line at every
 *               WIDTH and PAN, and BASS is locked ("—");
 *   widthUp   — at WIDTH 0 % the traces are already one line: MONO CHECK has
 *               nothing to fold;
 *   bassMonoOff / bassWidthUp — the same two rules in BASS's words: with
 *               MONO CHECK ON or WIDTH 0 % no SIDE is left, the BASS key reads
 *               LOCKED and its readout "—" (checked on screen 2026-11-30);
 *   bassOff   — with BASS on 120 Hz the note under IN reads TONE 440 Hz:
 *               NO CHANGE for every source, not STEREO / SAME TONE;
 *   stereoSrc — on PINK NOISE · MONO, L = R going in: the OUT traces are one
 *               line at every WIDTH and nothing merges, pulls apart or glides.
 */
const NEEDS = {
  panCenter: {
    rule: { param: 'pan', eq: 0 },
    restore: 'Tap PAN and pick CENTER: at L (left) or R (right) one channel is muted, and its trace on the OUT side stays flat.',
    tap: ['key:pan', 'chip:pan'],
  },
  monoOff: {
    rule: { param: 'monocheck', eq: 0 },
    restore: 'MONO CHECK ON draws both traces as one line: tap MONO CHECK and pick OFF.',
    tap: ['key:monocheck', 'chip:monocheck'],
  },
  widthUp: {
    rule: { param: 'width', min: 5 },
    restore: 'At WIDTH 0% the two traces are already one line: drag the WIDTH slider above 0%.',
    tap: ['lane:width'],
  },
  bassMonoOff: {
    rule: { param: 'monocheck', eq: 0 },
    restore: 'BASS is LOCKED while MONO CHECK is ON, since no SIDE is left: tap MONO CHECK and pick OFF.',
    tap: ['key:monocheck', 'chip:monocheck'],
  },
  bassWidthUp: {
    rule: { param: 'width', min: 5 },
    restore: 'BASS is LOCKED at WIDTH 0%, since no SIDE is left: drag the WIDTH slider above 0%.',
    tap: ['lane:width'],
  },
  bassOff: {
    rule: { param: 'bass', eq: 0 },
    restore: 'With BASS on 120 Hz (hertz) the note under IN names the tone instead: tap BASS and pick OFF.',
    tap: ['key:bass', 'chip:bass'],
  },
  stereoSrc: {
    rule: { param: 'monoSource', eq: false },
    restore: 'PINK NOISE · MONO has no SIDE, so WIDTH has nothing to widen: tap SOURCE and pick PINK NOISE · STEREO.',
    tap: ['key:src', 'chip:src'],
  },
} satisfies Record<string, Requirement>;

export const STEREO_WALK: Walk | undefined = {
  id: 'stereo.explore',
  version: 1,
  title: 'STEREO IMAGING LAB',
  intro: STEREO_SCREEN_GUIDES.explore.intro,
  // The opening card (rulebook 2): calm, no controls or screen parts named.
  walkIntro: {
    learn: 'How a stereo sound splits into what both sides share and what differs.',
    next: 'You’ll set the width yourself and see each change as it happens.',
  },
  // The end card's "run this guide again" line: the big button, then the header ⓘ.
  freeTapTargets: ['guideMe', 'info'],
  // Rule 27 (and the owner's brief: "write out M/S (mid/side) and any other
  // abbreviation on first use"): written out the first time each appears.
  abbreviations: { 'M/S': 'MID/SIDE', L: 'left', R: 'right', Hz: 'hertz' },
  tour: tourWith({
    display: {
      line: 'The display: a test tone enters at IN, passes the green M/S (MID/SIDE) WIDTH stage and leaves at OUT. One trace per channel: amber is L (left), blue is R (right).',
      introduces: ['display'],
      // True for every source and setting: the legend and both traces are always drawn.
      requires: [],
    },
    readouts: {
      line: 'The readouts show WIDTH, PAN, BASS and MONO CHECK, the four settings that shape the stereo picture. Long-press one for its lesson.',
      introduces: ['bezel:width', 'bezel:pan', 'bezel:bass', 'bezel:monocheck'],
      requires: [],
    },
  }).concat([
    // ONE card for WIDTH: its key and its own slider are one control (rule 16),
    // already on the slider when the page opens.
    {
      id: 'width',
      anchor: ['lane:width', 'key:width', 'bezel:width', 'glass:out'],
      title: 'WIDTH',
      line: 'WIDTH turns the SIDE (what differs between L and R) up or down against the MID (what they share). Drag the slider (or tap − / +) from 0% to 200%: the traces on the OUT side merge or pull apart.',
      introduces: ['lane:width', 'key:width'],
      tapTargets: ['lane:width'],
      requires: [NEEDS.panCenter, NEEDS.monoOff, NEEDS.stereoSrc],
    },
    controlCard(
      'pan',
      'key:pan',
      'PAN',
      'Tap PAN. A row of settings opens: pick L, CENTER or R. L mutes the right channel and R the left, so you see one trace on the OUT side go flat while the other grows.',
      ['bezel:pan', 'glass:out'],
      ['key:pan'],
      [NEEDS.monoOff],
    ),
    controlCard(
      'bass',
      'key:bass',
      'BASS',
      'Tap BASS. A row of settings opens: pick OFF or 120 Hz (hertz). 120 Hz makes the lows below it mono. The drawn tone is 440 Hz, so at 120 Hz the note under IN reads TONE 440 Hz: NO CHANGE.',
      ['bezel:bass', 'glass:note'],
      ['key:bass'],
      [NEEDS.bassMonoOff, NEEDS.bassWidthUp],
    ),
    controlCard(
      'monocheck',
      'key:monocheck',
      'MONO CHECK',
      'Tap MONO CHECK. A row of settings opens: pick OFF or ON. ON adds L and R into one, the way a phone speaker hears the mix, so the two traces on the OUT side glide onto one line.',
      ['bezel:monocheck', 'glass:out'],
      ['key:monocheck'],
      [NEEDS.widthUp, NEEDS.stereoSrc],
    ),
    controlCard(
      'src',
      'key:src',
      'SOURCE',
      'Tap SOURCE. A row of settings opens: pick PINK NOISE · STEREO, SINE 440 Hz · STEREO or PINK NOISE · MONO. Under IN, a stereo source reads STEREO TEST TONE · L ≠ R; MONO reads SAME TONE IN L AND R.',
      ['glass:in', 'glass:note'],
      ['key:src'],
      [NEEDS.bassOff],
    ),
    controlCard('play', 'play', 'PLAY', 'Tap the play button at the top to play the source through the stereo stage; tap it again to stop it. The display moves either way, sound on or off.', ['glass:in', 'glass:out'], ['play'], []),
  ]),
  // The lab's six GUIDED STEPS (content.ts), wired by position.
  steps: stepsWith('stereo', [
    // 1 · "Tap the play button at the top to play. Then drag the WIDTH slider all the way
    // down, to 0%." WIDTH snaps to 5 %: ±2 takes only 0 %. "One line" needs PAN
    // CENTER (step 2 never moves PAN). (Coordinator-approved 2026-11-30: the DO
    // no longer sends the student to LAB NOTES, and the NOTICE leads with OUT.)
    {
      id: 'stereo.mono',
      doneLine: 'You pressed play and set WIDTH to 0%.',
      done: { all: [{ state: 'playing' }, { param: 'width', near: 0, tol: 2 }] },
      requires: [NEEDS.panCenter],
      tapTargets: ['play', 'lane:width'],
      anchor: ['play', 'lane:width', 'bezel:width', 'glass:out'],
      noticeAnchor: ['glass:out', 'bezel:width'],
    },
    // 2 · "Slide WIDTH to 100%, then to 200%." ±4 % of 100 takes only 100;
    // 200 is the end (198: only 200 under the 5 % snap). "The OUT traces pull
    // apart" needs PAN CENTER and MONO CHECK OFF (step 3 turns it ON: the
    // engine does not judge this NOTICE on it then, noticeRequires).
    {
      id: 'stereo.widen',
      doneLine: 'You slid WIDTH to 100%, then to 200%.',
      done: { seq: [{ param: 'width', near: 100 }, { param: 'width', min: 198, show: 200 }] },
      requires: [NEEDS.panCenter, NEEDS.monoOff, NEEDS.stereoSrc],
      tapTargets: ['lane:width'],
      anchor: ['lane:width', 'bezel:width', 'glass:out'],
      noticeAnchor: ['glass:out', 'bezel:width'],
    },
    // 3 · "WIDTH is already at 200%: see its readout. Tap MONO CHECK and pick
    // ON." WIDTH 200 % is a keep (asked only while it is off; the `given`
    // sentence is left out then) and part of the done rule. Glides onto one
    // line at any PAN (the fold sums after the pan in the drawing).
    {
      id: 'stereo.fold',
      doneLine: 'You turned MONO CHECK on at WIDTH 200%.',
      given: 'WIDTH is already at 200%: see its readout.',
      done: { all: [{ param: 'width', min: 198, show: 200 }, { param: 'monocheck', eq: 1 }] },
      keep: [{ rule: { param: 'width', min: 198, show: 200 }, hint: 'First, WIDTH needs to read 200%: drag the WIDTH slider all the way up.' }],
      requires: [NEEDS.stereoSrc],
      tapTargets: ['lane:width', 'key:monocheck', 'chip:monocheck'],
      // WIDTH lights (with its pulse) only while its keep hint shows.
      anchor: ['key:monocheck', 'bezel:monocheck', 'glass:out'],
      noticeAnchor: ['glass:out', 'bezel:monocheck'],
    },
    // 4 · "Tap MONO CHECK and pick OFF. Then tap PAN and pick L." True at every WIDTH
    // and source: R flat, L × √2.
    {
      id: 'stereo.pan',
      doneLine: 'You turned MONO CHECK off and set PAN to L.',
      done: { all: [{ param: 'monocheck', eq: 0 }, { param: 'pan', eq: -1 }] },
      requires: [],
      tapTargets: ['key:monocheck', 'chip:monocheck', 'key:pan', 'chip:pan'],
      anchor: ['key:monocheck', 'key:pan', 'bezel:pan', 'glass:out'],
      noticeAnchor: ['glass:out', 'bezel:pan'],
    },
    // 5 · "Tap PAN and pick CENTER, then tap SOURCE and pick PINK NOISE · MONO.
    // Then drag the WIDTH slider down." WIDTH comes from step 3's 200 %; the seq advances one rule per
    // change and only once PAN and SOURCE are right, so it takes a move made
    // AFTER them (two 5 % snaps down: 195 %, then 190 % or less; a
    // drag passes both). Never done by putting a precondition back (H2).
    // SAME TONE IN L AND R needs BASS OFF (step 6 sets 120 Hz: not judged then).
    // PINK NOISE · MONO is the one source with monoSource true (header).
    {
      id: 'stereo.monosource',
      doneLine: 'You picked PINK NOISE · MONO and moved WIDTH down.',
      done: { all: [{ param: 'pan', eq: 0 }, { param: 'monoSource', eq: true }, { seq: [{ param: 'width', max: 195, show: 195 }, { param: 'width', max: 190, show: 100 }] }] },
      requires: [NEEDS.bassOff],
      tapTargets: ['key:pan', 'chip:pan', 'key:src', 'chip:src', 'lane:width'],
      anchor: ['key:pan', 'key:src', 'lane:width', 'bezel:width', 'glass:note', 'glass:out'],
      noticeAnchor: ['glass:note', 'glass:out', 'bezel:width'],
    },
    // 6 · "Tap SOURCE and pick PINK NOISE · STEREO. Then tap BASS and pick
    // 120 Hz." The NOTICE quotes the note under IN (glass:note). The BASS
    // readout shows 120 Hz only while a SIDE is left: MONO CHECK OFF and WIDTH
    // above 0 % (otherwise it reads "—" and the key is LOCKED).
    // PINK NOISE · STEREO = monoSource false and srcHz 0 (noise, not the sine; header).
    {
      id: 'stereo.bassmono',
      doneLine: 'You picked PINK NOISE · STEREO and BASS 120 Hz.',
      done: { all: [{ param: 'monoSource', eq: false }, { param: 'srcHz', eq: 0 }, { param: 'bass', eq: 120 }] },
      requires: [NEEDS.bassMonoOff, NEEDS.bassWidthUp],
      tapTargets: ['key:src', 'chip:src', 'key:bass', 'chip:bass'],
      anchor: ['key:src', 'key:bass', 'bezel:bass', 'glass:note'],
      noticeAnchor: ['bezel:bass', 'glass:note'],
    },
  ]),
  freePlay: 'You’ve tried every control. Play freely.',
  glass: {
    out: { x: 0.44, y: 0.1, w: 0.56, h: 0.8 },
    in: { x: 0, y: 0.1, w: 0.4, h: 0.8 },
    // Measured 2026-11-30 at 375x667: glass [10,110,355,160], scene [11,131,353,118],
    // the note STEREO TEST TONE · L ≠ R at [19,231,97,15] (x 0.03–0.30, y 0.76–0.85).
    note: { x: 0, y: 0.73, w: 0.36, h: 0.15 },
  },
  // monoSource and srcHz tell the sources apart (header): both belong to SOURCE.
  paramControls: { source: 'src', monoSource: 'src', srcHz: 'src', playing: 'play' },
  labels: { width: 'WIDTH', pan: 'PAN', bass: 'BASS', monocheck: 'MONO CHECK', src: 'SOURCE' },
  introduces: ['display', 'bezel:width', 'bezel:pan', 'bezel:bass', 'bezel:monocheck', 'lane:width', 'key:width', 'key:pan', 'key:bass', 'key:monocheck', 'key:src', 'play'],
};
