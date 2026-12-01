/**
 * Every walk follows docs/walkthrough/CALLOUT_RULEBOOK.md
 *
 * LIMITER · EXPLORE walkthrough (wave 1 batch B, owner go 2026-11-29). Built
 * to the builder guide (Downloads/2026-11-29_WALKTHROUGH_LESSONS_AND_BUILDER_GUIDE.md,
 * Part 2) and its batch-B addendum, on the approved Delay pilot and the
 * approved Reverb / Flanger walks, beside the Gate and Compression walks (the
 * same DynamicsFlow display and GR ladder). The Try steps are the lab's own
 * GUIDED STEPS (content.ts limiter.steps), word for word; this file adds only
 * their wiring. Pure data (no React): test/walkthroughLimiter_20261129.test.ts
 * imports it.
 *
 * THE PAGE (fxLabConfigs.tsx limiterConfig, FxLabScreen fxWalkName):
 *   dock, in order — CEILING (the teaching slider, on the lane when the page
 *   opens: −45 … −15 dB, Math.round, so whole dB; − / + = 1 dB; opens at
 *   −25) · RLS (RELEASE: 30 ms / 120 ms / 500 ms, opens at 120) · SOURCE
 *   (CLICK 120 / SINE 440 Hz / PINK NOISE; the lab opens on CLICK 120; with
 *   CLICK picked the key reads TEMPO 120 and the lane sets the click's tempo,
 *   60–240 BPM); walk names ceiling · rls · src. Readouts: CEIL →
 *   `bezel:ceil`, RLS → `bezel:rls`, GR → `bezel:gr`. Page values in real
 *   units: ceiling in dB, rls in ms, `tempo` = the CLICK's BPM.
 *
 * GR (what every NOTICE reads) IS MEASURED LIVE while the sound plays: "— dB" while
 * stopped (FxLabScreen `running ? grDb : '— dB'`), and the GR ladder empty
 * (`running ? grDb : 0`). Unlike the Gate, the limiter has a grModel: with the
 * app's sound OFF on SINE 440 Hz the GR cell shows the designed value marked
 * MODEL (BezelItem.silent). The walk state cannot see the sound switch (no
 * `soundOff` in walkRaw), and with sound ON a stopped GR reads "— dB", so every
 * GR NOTICE needs ▶ (`playing`). Wiring, using the engine's G1 / G2:
 *   • step 1's DO says "tap ▶", so ▶ is part of its done rule;
 *   • steps 2–5 put ▶ in `requires` only: while stopped it LEADS the DO as a
 *     "First, tap ▶ …" line (requires.ts preconditionsUnmet), the step does
 *     not count until it holds (flow.ts stepRule), a ■ while the NOTICE is up
 *     swaps it for the restore line, and on the web, where ▶ is grayed, the
 *     card says why and shows NEXT (requires.ts stepBlockedReason reads done
 *     + requires). The done rules name only settable controls, so "Show me"
 *     (rule 21) works on steps 2–5.
 * No key here is a "not yet" key: limiterConfig has no ignoredBy, so the RLS
 * and SOURCE trays open with sound on or off.
 *
 * THE DISPLAY (fxAnim.tsx DynamicsFlow in FlowScene, mode 'limiter', the
 * stage label LIMIT; the same geometry as the Gate's, measured in the preview
 * at 375x667: glass [10,126,355,160]; the flow canvas [11,147,313,118] —
 * narrower than the glass, the GR ladder stands to its right): the scene is
 * FLOW_H = 118 pt (y 0.13 → 0.87 of the glass); stageX = 0.42 × 313.
 *   `in`   IN: the gray DRUM-HIT MODEL hit (CLICK) or the steady band
 *          (SINE "TONE · TRY CLICK", PINK "NOISE · TRY CLICK"): inX0 = 6 →
 *          inX1 = stageX − 16: x 0 → 0.33.
 *   `out`  OUT: the blue output over the dotted outline of the signal
 *          before the limiter, under the amber dashed CEILING lines (the
 *          guide path runs outX0 → outX1 at ±A·dynLin(ceiling)):
 *          outX0 = stageX + 10 → outX1 = w − 6: x 0.40 → 0.87.
 *   `gr`   the GR ladder (FxLabScreen GrLadder, 0 … 30 dB, hanging from 0):
 *          x 0.88 → 0.99, y 0.11 → 0.90.
 *
 * GR NUMBERS (the engine's law, Effects.hpp DynamicsEffect LimiterMode: a peak
 * detector, attack forced to 0.1 ms, GR = detector − ceiling; re-run sample by
 * sample for this walk on BOTH routes, headphones and the phone speaker's
 * 150 Hz high-pass; limiterScreenGuides.ts and its test pin the same law):
 *   SINE 440 at −20 dBFS: CEILING −35 → 14.7–15.0 ("about 15"); −45 →
 *   24.7–25.0 ("about 25"); −15 (anything from −20 up) → 0.0; at −45, RLS 30
 *   / 120 / 500 → 24.8 / 24.9 / 25.0 ("barely changes").
 *   CLICK at CEILING −45, at EVERY tempo the lane reaches (60–240 BPM):
 *   RLS 30 → a 24.4 dB flick, then 0.0 (75–95 % of 50 ms polls read 0.0);
 *   RLS 500 → never back to 0.0 (lowest 7.1 dB at 60 BPM, 15.8 at 120). At
 *   −35 and 60 BPM RLS 500 does reach 0.0, so step 5 needs exactly −45.
 *   CEILING snaps to whole dB, so −35, −45 and −15 are `near` ±0.5: one value.
 */
import { LIMITER_SCREEN_GUIDES } from '../limiterScreenGuides';
import { controlCard, tourWith } from '../../../features/lab/walkthrough/defaultTour';
import type { Requirement, Walk } from '../../../features/lab/walkthrough/types';
import { stepsWith } from './stepsWith';

/**
 * What the words assume is on screen (walkthrough/requires.ts). While one is
 * not met, a step's NOTICE gives way to its restore line; a precondition (a
 * requirement the step's DO does not set) leads the DO as "First, …" while
 * unmet. A restore line can show at any time, so it writes out every short
 * form it uses, and it reads well after "First, ".
 */
const NEEDS = {
  /** Steps 1–4 quote the steady tone's GR (the sum −20 − CEILING). */
  sine: {
    rule: { state: 'source', eq: 'sine' },
    restore: 'Tap SOURCE and pick SINE 440 Hz (hertz): these GR (GAIN REDUCTION) numbers are for the steady tone.',
    tap: ['key:src', 'chip:src'],
  },
  /** Step 5 watches GR recover between hits. */
  click: {
    rule: { state: 'source', eq: 'click' },
    restore: 'Tap SOURCE and pick CLICK 120: this step watches GR (GAIN REDUCTION) recover between hits.',
    tap: ['key:src', 'chip:src'],
  },
  /** GR is measured only while the sound plays ("— dB" stopped, with sound on). */
  playing: {
    rule: { state: 'playing' },
    restore: 'Tap the play button at the top to play: GR (GAIN REDUCTION) is measured only from the live sound.',
    tap: ['play'],
  },
  /** Step 1's "about 15 dB" holds at −35 only (−34 reads 14, −36 16). */
  ceil35: {
    rule: { param: 'ceiling', near: -35, tol: 0.5 },
    restore: 'Drag the CEILING slider back to −35 dB (decibels), the level this step describes.',
    tap: ['lane:ceiling'],
  },
  /** Steps 4–5: the tone 25 dB over; on the CLICK, RLS 500 never back to 0.0 (at −35 it can be). */
  ceil45: {
    rule: { param: 'ceiling', near: -45, tol: 0.5 },
    restore: 'Drag the CEILING slider back down to −45 dB (decibels), the level this step describes.',
    tap: ['lane:ceiling'],
  },
} satisfies Record<string, Requirement>;

/** The display and CEILING cards talk about hits: SINE draws a steady band
 *  ("TONE · TRY CLICK"), PINK NOISE a hiss ("NOISE · TRY CLICK"). */
const CLICK_ON_GLASS: Requirement = {
  rule: { state: 'source', eq: 'click' },
  restore: 'This source is steady, not single hits. Tap SOURCE and pick CLICK 120 to see each hit flatten at the ceiling.',
  tap: ['key:src', 'chip:src'],
};

export const LIMITER_WALK: Walk | undefined = {
  id: 'limiter.explore',
  version: 1,
  title: 'LIMITER LAB',
  intro: LIMITER_SCREEN_GUIDES.explore.intro,
  // The opening card (rulebook 2): calm, no controls named.
  walkIntro: {
    learn: 'How a limiter keeps peaks under a set level and lets the rest through untouched.',
    next: 'You’ll set the limit yourself and see each change as it happens.',
  },
  // The end card's "run this guide again" line: the big button, then the header ⓘ.
  freeTapTargets: ['guideMe', 'info'],
  // Rule 27: written out the first time each appears.
  abbreviations: {
    CEIL: 'CEILING',
    RLS: 'RELEASE',
    GR: 'GAIN REDUCTION',
    dB: 'decibels',
    dBFS: 'decibels relative to full scale',
    ms: 'milliseconds',
    Hz: 'hertz',
    BPM: 'beats per minute',
  },
  tour: tourWith({
    display: {
      line: 'The display: each hit enters at IN, passes the green LIMIT stage and leaves at OUT. There the amber dashed lines mark the ceiling, over a dotted outline of the hit before the limiter.',
      introduces: ['display'],
      requires: [CLICK_ON_GLASS],
    },
    readouts: {
      line: 'The readouts show CEIL (CEILING), RLS (RELEASE) and GR (GAIN REDUCTION): how far the limiter holds the level down right now, measured while the sound plays. Long-press one for its lesson.',
      introduces: ['bezel:ceil', 'bezel:rls', 'bezel:gr'],
      // About the readouts, true whatever the settings: assumes nothing.
      requires: [],
    },
  }).concat([
    // ONE card for CEILING (Delay's "TIME twice" lesson): the key and its own
    // slider are one control, already on the slider when the page opens.
    {
      id: 'ceiling',
      anchor: ['lane:ceiling', 'key:ceiling', 'bezel:ceil', 'glass:out'],
      title: 'CEILING',
      line: 'CEILING is the level the output must not pass. Drag the slider (or tap − / +) from −45 to −15 dB (decibels) and watch the OUT side: the lower the amber dashed lines sit, the more of each hit flattens.',
      introduces: ['lane:ceiling', 'key:ceiling'],
      tapTargets: ['lane:ceiling'],
      requires: [CLICK_ON_GLASS],
    },
    controlCard(
      'rls',
      'key:rls',
      'RLS (RELEASE)',
      'RLS (RELEASE) sets how fast the limiter lets go after a peak. Tap RLS. A row of settings opens: pick 30 ms, 120 ms or 500 ms (milliseconds). With the sound playing, watch GR fall back after each hit.',
      ['bezel:rls', 'bezel:gr', 'glass:gr'],
      ['key:rls'],
      // About the key and the live GR: true on every source.
      [],
    ),
    controlCard(
      'src',
      'key:src',
      'SOURCE',
      'Tap SOURCE. A row of settings opens: pick CLICK 120, SINE 440 Hz (hertz) or PINK NOISE. Each enters at IN peaking near −20 dBFS (decibels relative to full scale).',
      ['glass:in'],
      ['key:src'],
      [],
    ),
    controlCard(
      'play',
      'play',
      'PLAY',
      'Tap the play button at the top to play the source through the limiter; tap it again to stop. The display moves either way. GR is measured only while it plays; stopped, it reads — dB or MODEL.',
      ['bezel:gr', 'glass:gr'],
      ['play'],
      [],
    ),
  ]),
  steps: stepsWith('limiter', [
    // 1 · "Tap SOURCE and pick SINE 440 Hz from its row of settings. Tap ▶ at
    //     the top to play it. Then drag the CEILING slider to −35 dB." All
    //     three are the task (the done rule); the requires keep the NOTICE
    //     true if one is changed while it is up (the hand-off drops CEILING,
    //     which step 2 moves).
    {
      id: 'limiter.sum',
      doneLine: 'You played SINE 440 Hz with CEILING at −35 dB.',
      done: { all: [{ state: 'source', eq: 'sine' }, { state: 'playing' }, { param: 'ceiling', near: -35, tol: 0.5 }] },
      requires: [NEEDS.sine, NEEDS.playing, NEEDS.ceil35],
      tapTargets: ['key:src', 'chip:src', 'play', 'lane:ceiling'],
      anchor: ['key:src', 'play', 'lane:ceiling', 'bezel:ceil', 'glass:in', 'glass:out'],
      noticeAnchor: ['bezel:gr', 'glass:gr'],
    },
    // 2 · "Drag the CEILING slider all the way down, to −45 dB." (the fader's bottom; only −45 lies in ±0.5).
    //     SINE and ▶ are preconditions ("First, …" while unmet).
    {
      id: 'limiter.lower',
      doneLine: 'You lowered CEILING to −45 dB.',
      done: { param: 'ceiling', near: -45, tol: 0.5 },
      requires: [NEEDS.sine, NEEDS.playing],
      tapTargets: ['lane:ceiling'],
      anchor: ['lane:ceiling', 'bezel:ceil', 'glass:out'],
      noticeAnchor: ['bezel:gr', 'glass:gr'],
    },
    // 3 · "Drag the CEILING slider all the way up, to −15 dB." (the fader's top). GR 0.0 from −20 up;
    //     the WHY is about the tone, so SINE stays a requirement.
    {
      id: 'limiter.raise',
      doneLine: 'You raised CEILING to −15 dB.',
      done: { param: 'ceiling', near: -15, tol: 0.5 },
      requires: [NEEDS.sine, NEEDS.playing],
      tapTargets: ['lane:ceiling'],
      anchor: ['lane:ceiling', 'bezel:ceil', 'glass:out'],
      noticeAnchor: ['bezel:gr', 'glass:gr'],
    },
    // 4 · "Drag the CEILING slider back down to −45 dB. Then tap RLS and pick
    //     30 ms, 120 ms, then 500 ms." RLS opens at 120: the sequence
    //     30 → 120 → 500, in the DO's order,
    //     while CEILING sits at −45. Step 5 switches to CLICK, so the
    //     hand-off drops SINE from this NOTICE's requirements.
    {
      id: 'limiter.steady',
      doneLine: 'You stepped RLS through 30, 120 and 500 ms.',
      done: {
        all: [
          { param: 'ceiling', near: -45, tol: 0.5 },
          { seq: [{ param: 'rls', eq: 30 }, { param: 'rls', eq: 120 }, { param: 'rls', eq: 500 }] },
        ],
      },
      requires: [NEEDS.sine, NEEDS.playing, NEEDS.ceil45],
      tapTargets: ['lane:ceiling', 'key:rls', 'chip:rls'],
      anchor: ['lane:ceiling', 'bezel:ceil', 'key:rls', 'bezel:rls', 'bezel:gr', 'glass:gr'],
      noticeAnchor: ['bezel:gr', 'glass:gr'],
    },
    // 5 · "Keep CEILING at −45 dB. Tap SOURCE and pick CLICK 120, then tap RLS
    //     and pick 30 ms, then 500 ms." The NOTICE's order: RLS 30, then 500
    //     (step 4 leaves it at 500). "Keep CEILING …" is the `given`: shown
    //     only while CEILING reads −45; otherwise the keep hint leads and the
    //     DO starts at "Tap SOURCE …" (never "keep" a value not there).
    {
      id: 'limiter.hits',
      doneLine: 'You compared RLS 30 ms and 500 ms on CLICK 120.',
      given: 'Keep CEILING at −45 dB.',
      done: {
        all: [
          { state: 'source', eq: 'click' },
          { param: 'ceiling', near: -45, tol: 0.5 },
          { seq: [{ param: 'rls', eq: 30 }, { param: 'rls', eq: 500 }] },
        ],
      },
      keep: [{ rule: { param: 'ceiling', near: -45, tol: 0.5 }, hint: 'First, CEILING needs to read −45 dB: drag the CEILING slider to −45 dB.' }],
      requires: [NEEDS.click, NEEDS.playing, NEEDS.ceil45],
      tapTargets: ['lane:ceiling', 'key:src', 'chip:src', 'key:rls', 'chip:rls'],
      anchor: ['key:src', 'key:rls', 'bezel:rls', 'glass:in', 'bezel:gr', 'glass:gr'],
      noticeAnchor: ['bezel:gr', 'glass:gr'],
    },
  ]),
  freePlay: 'You’ve tried every control. Play freely.',
  glass: {
    in: { x: 0, y: 0.12, w: 0.33, h: 0.76 },
    out: { x: 0.4, y: 0.12, w: 0.47, h: 0.76 },
    gr: { x: 0.88, y: 0.11, w: 0.11, h: 0.79 },
  },
  paramControls: { source: 'src', playing: 'play', tempo: 'src' },
  labels: { ceiling: 'CEILING', rls: 'RLS', src: 'SOURCE' },
  introduces: ['display', 'bezel:ceil', 'bezel:rls', 'bezel:gr', 'lane:ceiling', 'key:ceiling', 'key:rls', 'key:src', 'play'],
};
