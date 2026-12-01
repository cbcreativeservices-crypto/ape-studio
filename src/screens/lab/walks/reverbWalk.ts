/**
 * Every walk follows docs/walkthrough/CALLOUT_RULEBOOK.md
 *
 * REVERB · EXPLORE walkthrough (wave 1, owner go 2026-11-29). Built to the
 * builder guide (Downloads/2026-11-29_WALKTHROUGH_LESSONS_AND_BUILDER_GUIDE.md,
 * Part 2) on the approved Delay pilot (fxWalks.ts DELAY_WALK): the same
 * screen (FxLabScreen + the Rack Unit), the same order of cards, the same
 * kinds of rules. Pure data (no React): test/walkthroughReverb_20261129.test.ts
 * imports it.
 *
 * THE PAGE (fxLabConfigs.tsx reverbConfig, FxLabScreen fxWalkName):
 *   dock, in order — RT60 (the teaching slider, on the lane when the page
 *   opens) · PRE-DLY (0 / 20 / 60 ms) · DAMP (DARK 2k / NATURAL 5.5k /
 *   BRIGHT 12k) · MIX (35% / 70% / 100% WET) · SOURCE (CLICK 60 / BURST 1 kHz
 *   / PINK NOISE; with CLICK picked the key reads TEMPO 60 and the lane sets
 *   the clicks' tempo); walk names rt60 · predly · damp · mix · src;
 *   readouts — DECAY TIME (RT60) → `bezel:decaytimert60` (a narrow phone
 *   shows DECAY TIME alone), PRE-DLY → `bezel:predly`, MIX → `bezel:mix`.
 *   Page values in real units: rt60 in s (0.4–6, two significant figures),
 *   predly in ms, damp in Hz, mix 0–1, `tempo` = the CLICK's BPM (60 here).
 *
 * THE DISPLAY (fxAnim.tsx ReverbFlow, measured in the preview 2026-11-29 at
 * 375x667: glass [10,126,355,160], the flow scene [11,147,353,118]): the
 * scene is FLOW_H = 118 pt, centered in the 160 pt glass (y 0.13 → 0.87);
 * the green REVERB stage stands at STAGE_FRAC = 0.42 of the width.
 *   `in`    IN: the left edge to just before the stage (x 0 → 0.40).
 *   `out`   OUT: from just right of the green bar (x 0.44; OUT draws from
 *           0.45) to the right edge, the whole height — the gray dry click, the amber wash, the dashed
 *           guides 30 dB apart, the seconds ruler.
 *   `gap`   the start of OUT, where PRE-DLY shows: the GAP bracket (scene y
 *           19, from outX0 to outX0 + (PRE-DLY + 31 ms) ÷ msPerPx, about
 *           8 ms per pt: 4–11 pt wide) with its GAP label (measured x 179–209,
 *           y 158–172 at PRE-DLY 20 ms), the dry click under it, the wash's
 *           first rise and the ruler's first 100 ms ticks (base + 2…6, the
 *           labels at base + 5): x 0.44 → 0.57 (clear of the 0.5 s label),
 *           y 0.15 → 0.88.
 *
 * TOUR (owner 2026-11-29, as Delay): the display, the readouts, then ONE card
 * per control in dock order — RT60 (its key and its own slider are one
 * control: one card, pulsing the slider), PRE-DLY, DAMP, MIX, SOURCE — and
 * the header ▶. Each lights its control, its readout and the part of the
 * display it changes.
 *
 * THE STEPS are the lab's GUIDED STEPS (content.ts reverb), word for word;
 * this file adds only their wiring (stepsWith), by position.
 */
import { REVERB_SCREEN_GUIDES } from '../reverbScreenGuides';
import { controlCard, tourWith } from '../../../features/lab/walkthrough/defaultTour';
import type { Requirement, Walk } from '../../../features/lab/walkthrough/types';
import { stepsWith } from './stepsWith';

/**
 * What the words assume is on screen (walkthrough/requires.ts). While one is
 * not met, a step's NOTICE gives way to its restore line (and a step asks for
 * it first, as "First, …"); a Tour card adds the line under its own. Each line
 * can show at any time, so it writes out every short form it uses.
 * Checked in the preview (2026-11-29):
 *   click   — the GAP bracket and the single gray clicks are drawn only for
 *             CLICK; BURST draws a row of tone arches, PINK NOISE a steady
 *             band ("STEADY NOISE · TRY CLICK");
 *   tempo60 — "before the next click" and "within about 1 s" need one click
 *             a second (the sweep window is 1.5 beats at every tempo);
 *   dryOnOut — at MIX 100% WET there is no gray click on OUT at all;
 *   dampNotDark — at RT60 6.0 s, DARK 2k makes the wash fall about 30 dB
 *             before the next click: not "only a little";
 *   mix35   — at RT60 1.5 s with DARK 2k, MIX 35% leaves the wash about
 *             7 dB over the floor at 1 s ("nearly reaches the bottom"); at
 *             100% WET it is about 16 dB up, well clear of it.
 *             Step 3 needs it too: at 35% the wash starts just above the
 *             upper guide (about −26 dB), so 60 dB later it is near the floor.
 */
const NEEDS = {
  click: { rule: { state: 'source', eq: 'click' }, restore: 'To see each click and its wash, tap SOURCE and pick CLICK 60.', tap: ['key:src', 'chip:src'] },
  tempo60: { rule: { param: 'tempo', eq: 60 }, restore: 'Tap SOURCE, then drag the slider back to CLICK TEMPO 60 BPM (beats per minute): one click each second.', tap: ['lane:src'] },
  dryOnOut: { rule: { param: 'mix', lt: 1 }, restore: 'To see the gray click on OUT, tap MIX and pick 35% or 70%: at 100% WET only the wash is left.', tap: ['key:mix', 'chip:mix'] },
  dampNotDark: { rule: { param: 'damp', min: 5500 }, restore: 'DARK 2k makes the wash fall faster than this step describes: tap DAMP (DAMPING) and pick NATURAL 5.5k or BRIGHT 12k (k = 1,000 hertz).', tap: ['key:damp', 'chip:damp'] },
  mix35: { rule: { param: 'mix', eq: 0.35 }, restore: 'Tap MIX and pick 35%, the level this step describes.', tap: ['key:mix', 'chip:mix'] },
} satisfies Record<string, Requirement>;

/** The Tour's display lines assume the CLICK source: BURST and PINK NOISE
 *  draw no single clicks (and no GAP bracket). */
const CLICK_ON_GLASS: Requirement = {
  rule: { state: 'source', eq: 'click' },
  restore: 'This source draws no single clicks. Tap SOURCE and pick CLICK 60 to see each click and its wash.',
  tap: ['key:src', 'chip:src'],
};

export const REVERB_WALK: Walk | undefined = {
  id: 'reverb.explore',
  version: 1,
  title: 'REVERB LAB',
  intro: REVERB_SCREEN_GUIDES.explore.intro,
  // The opening card (rulebook 2): calm, no controls named.
  walkIntro: {
    learn: 'How a room’s reflections blend into one fading sound, and how to shape it.',
    next: 'You’ll shape the room yourself and see each change as it happens.',
  },
  // The end card's "run this guide again" line: the big button, then the header ⓘ.
  freeTapTargets: ['guideMe', 'info'],
  // Rule 27: written out the first time each appears.
  abbreviations: {
    RT60: 'DECAY TIME',
    'PRE-DLY': 'PRE-DELAY',
    DAMP: 'DAMPING',
    dB: 'decibels',
    s: 'seconds',
    ms: 'milliseconds',
    k: '1,000 hertz',
    kHz: '1,000 hertz',
    BPM: 'beats per minute',
  },
  tour: tourWith({
    display: {
      line: 'The display: the click enters at IN, passes the green REVERB stage and leaves at OUT. Watch the OUT side: each gray click is followed by the amber wash, thousands of reflections blended into one fade.',
      introduces: ['display'],
      requires: [CLICK_ON_GLASS],
    },
    readouts: {
      line: 'The readouts show DECAY TIME (RT60), PRE-DLY (PRE-DELAY) and MIX, the three settings that shape the wash. Long-press one for its lesson.',
      introduces: ['bezel:decaytimert60', 'bezel:predly', 'bezel:mix'],
      // About the readouts, true whatever the source: assumes nothing.
      requires: [],
    },
  }).concat([
    // ONE card for RT60 (Delay's "TIME twice" lesson): the key and its own
    // slider are one control, already on the slider when the page opens.
    {
      id: 'rt60',
      anchor: ['lane:rt60', 'key:rt60', 'bezel:decaytimert60', 'glass:out'],
      title: 'RT60',
      line: 'RT60 sets how long the wash takes to fall 60 dB (decibels). Drag the slider (or tap − / +) to set 0.40 to 6.0 s (seconds), and watch the slope on the OUT side get gentler or steeper.',
      introduces: ['lane:rt60', 'key:rt60'],
      tapTargets: ['lane:rt60'],
      requires: [CLICK_ON_GLASS],
    },
    controlCard('predly', 'key:predly', 'PRE-DLY', 'Tap PRE-DLY. A row of settings opens: pick 0 ms, 20 ms or 60 ms (milliseconds). That sets the wait before the wash starts, so you see the GAP bracket over OUT grow or shrink.', ['bezel:predly', 'glass:gap'], ['key:predly'], [CLICK_ON_GLASS]),
    controlCard('damp', 'key:damp', 'DAMP', 'Tap DAMP (DAMPING). A row of settings opens: pick DARK 2k, NATURAL 5.5k or BRIGHT 12k (k = 1,000 hertz). DARK fades the wash’s highs fastest, so you see the slope on the OUT side fall sooner.', ['glass:out'], ['key:damp'], [CLICK_ON_GLASS]),
    controlCard('mix', 'key:mix', 'MIX', 'Tap MIX. A row of settings opens: pick 35%, 70% or 100% WET. That sets how loud the wash is against the gray click on the OUT side.', ['bezel:mix', 'glass:out'], ['key:mix'], [CLICK_ON_GLASS]),
    controlCard('src', 'key:src', 'SOURCE', 'Tap SOURCE. A row of settings opens: pick CLICK 60, BURST 1 kHz (1,000 hertz) or PINK NOISE. Watch the sound enter on IN. With CLICK, the slider sets its tempo.', ['glass:in'], ['key:src'], []),
    controlCard('play', 'play', 'PLAY', 'Tap the play button at the top to play the source through the reverb; tap it again to stop it. The display moves either way, sound on or off.', ['glass:in', 'glass:out'], ['play'], []),
  ]),
  steps: stepsWith('reverb', [
    // 1. "Tap SOURCE and pick CLICK 60 … Then tap ▶ …" — the gray dry click on OUT needs MIX under 100% WET.
    {
      id: 'reverb.play',
      doneLine: 'You picked CLICK 60 and pressed play.',
      requires: [NEEDS.click, NEEDS.dryOnOut],
      tapTargets: ['key:src', 'chip:src', 'play'],
      anchor: ['key:src', 'play', 'glass:in'],
      noticeAnchor: 'glass:out',
      done: { all: [{ state: 'source', eq: 'click' }, { state: 'playing' }] },
    },
    // 2. "Slide RT60 down to 0.40 s, then up to 6.0 s." The ends a hair inside
    //    ±4 % (0.41 and 5.8): the slider snaps to two figures (0.40, 0.41 … 5.8, 5.9, 6.0);
    //    − / + step 0.43 → 0.40 and 5.2 → 6.0. Judged on release, one end then the other.
    {
      id: 'reverb.range',
      doneLine: 'You slid RT60 from 0.40 s to 6.0 s.',
      requires: [NEEDS.click, NEEDS.tempo60, NEEDS.dampNotDark],
      tapTargets: ['lane:rt60'],
      anchor: ['lane:rt60', 'bezel:decaytimert60', 'glass:out'],
      noticeAnchor: 'glass:out',
      done: { seq: [{ param: 'rt60', max: 0.41, show: 0.4 }, { param: 'rt60', min: 5.8, show: 6 }] },
    },
    // 3. "Drag the RT60 slider to 1.0 s." The NOTICE (60 dB, two guide gaps, by
    //    the 1 s mark) holds on CLICK at 60 BPM, NATURAL or BRIGHT, MIX 35%:
    //    checked at 0.96 s (the − / + step inside ±4 %). MIX 100% WET starts
    //    the wash ~9 dB higher, DARK 2k falls faster than RT60 says.
    {
      id: 'reverb.clock',
      doneLine: 'You set RT60 near 1.0 s: 60 dB down in about 1 s.',
      requires: [NEEDS.click, NEEDS.tempo60, NEEDS.dampNotDark, NEEDS.mix35],
      tapTargets: ['lane:rt60'],
      anchor: ['lane:rt60', 'bezel:decaytimert60', 'glass:out'],
      noticeAnchor: 'glass:out',
      done: { param: 'rt60', near: 1.0 },
    },
    // 4. "Open PRE-DLY and pick 60 ms, then 0 ms." (it opens at 20 ms).
    {
      id: 'reverb.predelay',
      doneLine: 'You set PRE-DLY to 60 ms, then 0 ms.',
      requires: [NEEDS.click],
      tapTargets: ['key:predly', 'chip:predly'],
      anchor: ['key:predly', 'bezel:predly', 'glass:gap'],
      noticeAnchor: 'glass:gap',
      done: { seq: [{ param: 'predly', eq: 60 }, { param: 'predly', eq: 0 }] },
    },
    // 5. "Bring RT60 back to about 1.5 s, open DAMP and pick DARK 2k." "About":
    //    1.4–1.6 s (± 0.1 s); − / + land on 1.5.
    {
      id: 'reverb.damping',
      doneLine: 'You set RT60 near 1.5 s and DAMP to DARK 2k.',
      requires: [NEEDS.click, NEEDS.tempo60, NEEDS.mix35],
      tapTargets: ['lane:rt60', 'key:damp', 'chip:damp'],
      anchor: ['lane:rt60', 'bezel:decaytimert60', 'key:damp', 'glass:out'],
      // The NOTICE compares OUT with the RT60 slider (still about 1.5 s): the
      // slider is never under the card; the readout strip is given up first
      // under a rolled-in NOTICE at 375x667 (checked on screen).
      noticeAnchor: ['glass:out', 'lane:rt60'],
      done: { all: [{ param: 'rt60', near: 1.5, tol: 0.1 }, { param: 'damp', eq: 2000 }] },
    },
    // 6. "Open MIX and pick 100% WET." Only the wash is left on OUT, whatever the source.
    {
      id: 'reverb.mix',
      doneLine: 'You set MIX to 100% WET: only the wash is left.',
      requires: [],
      tapTargets: ['key:mix', 'chip:mix'],
      anchor: ['key:mix', 'bezel:mix', 'glass:out'],
      noticeAnchor: 'glass:out',
      done: { param: 'mix', eq: 1 },
    },
  ]),
  freePlay: 'You’ve tried every control. Play freely.',
  glass: {
    out: { x: 0.44, y: 0.1, w: 0.56, h: 0.8 },
    in: { x: 0, y: 0.1, w: 0.4, h: 0.8 },
    gap: { x: 0.44, y: 0.15, w: 0.13, h: 0.73 },
  },
  paramControls: { source: 'src', playing: 'play', tempo: 'src' },
  labels: { rt60: 'RT60', predly: 'PRE-DLY', damp: 'DAMP', mix: 'MIX', src: 'SOURCE' },
  introduces: ['display', 'bezel:decaytimert60', 'bezel:predly', 'bezel:mix', 'lane:rt60', 'key:rt60', 'key:predly', 'key:damp', 'key:mix', 'key:src', 'play'],
};
