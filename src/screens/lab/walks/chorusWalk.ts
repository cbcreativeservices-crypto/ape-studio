/**
 * Every walk follows docs/walkthrough/CALLOUT_RULEBOOK.md
 *
 * CHORUS · EXPLORE walkthrough (wave 1, owner go 2026-11-29). Built to the
 * builder guide (Downloads/2026-11-29_WALKTHROUGH_LESSONS_AND_BUILDER_GUIDE.md,
 * Part 2) on the Delay pattern (fxWalks.ts DELAY_WALK).
 *
 * THE PAGE (fxLabConfigs.tsx chorusConfig, FxLabScreen fxWalkName): the dock
 * is RATE (the teaching slider, 0.10–3.00 Hz, starts at 0.50 Hz) · DEPTH
 * (SUBTLE 0.2 · CLASSIC 0.5 · DEEP 1.0) · DELAY (the `VOICE DELAY` param,
 * short label DELAY on the key and its tray: 15 · 20 · 35 ms) · MIX (30% 0.3 ·
 * 50% 0.5 · 100% = VIBRATO 1.0) · SOURCE (SINE 440 Hz · PINK NOISE). The bezel
 * shows RATE, DEPTH and MIX (no DELAY cell). Walk names: rate, depth, delay,
 * mix; the source reports 'sine' / 'pink' (sourceKeyForGen).
 *
 * THE DISPLAY (fxAnim.tsx ModFlow inside FlowScene): the same flow geometry as
 * Delay — FLOW_H = 118 pt centered in the 160 pt glass (≈ 0.13 → 0.87 of its
 * height), the green CHORUS stage at STAGE_FRAC = 0.42 of the width. IN
 * draws the gray tone from x = 6 to stageX − 10; OUT draws, from stageX +
 * 10 to w − 6, the dry tone again (faint gray), the copy (blue) and the mix,
 * what you hear (the bold glowing line). So `glass:in` = x 0 → 0.40 and
 * `glass:out` = x 0.43 → 1.0. The scope note (SCOPE · 440 Hz TONE, 440 Hz PART
 * OF THE NOISE, or 440 Hz · LFO SLOWED) sits bottom-left in 10 pt text (left
 * 8, bottom 3 of the scene): measured at 375 wide, y 232 → 245 of the glass's
 * 110 → 270 and x 19 → 101 of its 10 → 365, so `glass:note` = x 0 → 0.42,
 * y 0.72 → 0.88 (room for the longer LFO SLOWED wording).
 *
 * TOUR (owner 2026-11-29): the display, the readouts, then ONE card per
 * control in dock order — RATE (key and slider are one control), DEPTH,
 * DELAY, MIX, SOURCE — and the header ▶. Each lights its control, its readout
 * where it has one, and the part of the display it changes.
 *
 * The Try steps are the lab's GUIDED STEPS (content.ts), word for word; this
 * file adds only their wiring (stepsWith).
 */
import { CHORUS_SCREEN_GUIDES } from '../chorusScreenGuides';
import { controlCard, tourWith } from '../../../features/lab/walkthrough/defaultTour';
import type { Requirement, Walk } from '../../../features/lab/walkthrough/types';
import { stepsWith } from './stepsWith';

/**
 * What the chorus NOTICEs assume is on screen (walkthrough/requires.ts).
 *
 * `mixUnder100`: the bold line swells and thins only while the dry sound is
 * in the mix; at 100% = VIBRATO it follows the copy alone, and the caption
 * under DESIGNED RESPONSE talks about vibrato instead of notches
 * (chorusConfig.heroCaption).
 */
export const CHORUS_NEEDS = {
  mixUnder100: {
    rule: { param: 'mix', lt: 1 },
    restore: 'Set MIX back to 30% or 50%: at 100% = VIBRATO only the copy is left, with nothing to swell against.',
    tap: ['key:mix', 'chip:mix'],
  },
  /** The "From 0.87 Hz" mark (the LFO SLOWED note) holds for DEPTH on
   *  CLASSIC: 45 / (2π·440·0.006·0.5·2π) = 0.864 Hz (chorusLfoSlowed). */
  depthClassic: {
    rule: { param: 'depth', eq: 0.5 },
    restore: 'The 0.87 Hz (hertz) mark is for DEPTH on CLASSIC. Tap DEPTH and pick CLASSIC.',
    tap: ['key:depth', 'chip:depth'],
  },
  /** A pitch wobble is clearest on the steady tone (the lab's own pro tip:
   *  on the noise you hear a shifting color instead). */
  sine: {
    rule: { state: 'source', eq: 'sine' },
    restore: 'Set SOURCE back to SINE 440 Hz (hertz): the pitch wobble is clearest on a steady tone.',
    tap: ['key:src', 'chip:src'],
  },
} satisfies Record<string, Requirement>;

/** The display's lines describe the bold line swelling: MIX must leave the dry sound in. */
const SWELL_ON_GLASS: Requirement = {
  rule: { param: 'mix', lt: 1 },
  restore: 'At MIX 100% = VIBRATO only the copy is left, so the bold line holds still. Set MIX to 30% or 50% to see it swell.',
  tap: ['key:mix', 'chip:mix'],
};

export const CHORUS_WALK: Walk = {
  id: 'chorus.explore',
  version: 1,
  title: 'CHORUS LAB',
  intro: CHORUS_SCREEN_GUIDES.explore.intro,
  // The opening card (rule 2): calm, no controls or screen parts named.
  walkIntro: {
    learn: 'How chorus makes one sound seem like two players, and when it goes too far.',
    next: 'You’ll set the wobble yourself and see each change as it happens.',
  },
  // The end card's "run this guide again" line: the big button, then the header ⓘ.
  freeTapTargets: ['guideMe', 'info'],
  // Rule 27: written out the first time each appears.
  abbreviations: { LFO: 'low-frequency oscillator', Hz: 'hertz', ms: 'milliseconds' },
  tour: tourWith({
    display: {
      line: 'The display: the sound enters at IN in gray and passes the green CHORUS stage. At OUT, a blue copy runs a little late, and the bold line is the two mixed. Watch it swell and thin.',
      introduces: ['display'],
      requires: [SWELL_ON_GLASS],
    },
    readouts: {
      line: 'The readouts show RATE, DEPTH and MIX: how fast the copy wobbles, how far, and how loud it is against the dry sound. Long-press one for its lesson.',
      introduces: ['bezel:rate', 'bezel:depth', 'bezel:mix'],
      requires: [],
    },
  }).concat([
    // ONE card for RATE: the key and its slider are one control (rule 16);
    // RATE is on the slider when the page opens.
    {
      id: 'rate',
      anchor: ['lane:rate', 'key:rate', 'bezel:rate', 'glass:out'],
      title: 'RATE',
      line: 'RATE sets how fast an LFO (low-frequency oscillator) wobbles the copy’s delay time. Drag the slider (or tap − / +) from 0.10 to 3.00 Hz (hertz) and watch the blue copy on the OUT side.',
      introduces: ['lane:rate', 'key:rate'],
      tapTargets: ['lane:rate'],
      requires: [],
    },
    controlCard('depth', 'key:depth', 'DEPTH', 'Tap DEPTH. A row of settings opens: pick SUBTLE, CLASSIC or DEEP. That sets how far the delay time swings, so the blue copy slides farther on the OUT side and its pitch bends more.', ['bezel:depth', 'glass:out'], ['key:depth'], []),
    controlCard('delay', 'key:delay', 'DELAY', 'Tap DELAY. A row of settings opens: pick 15 ms, 20 ms or 35 ms (milliseconds). That sets how far behind the dry sound the copy runs, so the blue copy shifts on the OUT side.', ['glass:out'], ['key:delay'], []),
    controlCard('mix', 'key:mix', 'MIX', 'Tap MIX. A row of settings opens: pick 30%, 50% or 100% = VIBRATO. That sets how loud the copy is. At 100% only the copy is left, so the bold line on the OUT side stops swelling.', ['bezel:mix', 'glass:out'], ['key:mix'], []),
    controlCard('src', 'key:src', 'SOURCE', 'Tap SOURCE. A row of settings opens: pick SINE 440 Hz or PINK NOISE. Watch the sound enter on IN. With PINK NOISE the display draws one 440 Hz part of it.', ['glass:in', 'glass:note'], ['key:src'], []),
    controlCard('play', 'play', 'PLAY', 'Tap the play button at the top to play the source through the chorus; tap it again to stop it. The display moves either way, sound on or off.', ['glass:in', 'glass:out'], ['play'], []),
  ]),
  // One wiring entry per guided step, in content.ts order.
  steps: stepsWith('chorus', [
    {
      // "Tap SOURCE and pick SINE 440 Hz … Then tap ▶ …": the bold line swells only with the dry sound in.
      id: 'chorus.play',
      doneLine: 'You picked SINE 440 Hz and pressed play.',
      requires: [CHORUS_NEEDS.mixUnder100],
      tapTargets: ['key:src', 'chip:src', 'play'],
      anchor: ['key:src', 'play', 'glass:in', 'glass:out'],
      noticeAnchor: 'glass:out',
      done: { all: [{ state: 'source', eq: 'sine' }, { state: 'playing' }] },
    },
    {
      // "Tap MIX and pick 100% = VIBRATO …, then pick 50%."
      id: 'chorus.vibrato',
      doneLine: 'You set MIX to 100% = VIBRATO, then back to 50%.',
      requires: [],
      tapTargets: ['key:mix', 'chip:mix'],
      anchor: ['key:mix', 'bezel:mix', 'glass:out'],
      noticeAnchor: ['bezel:mix', 'glass:out'],
      done: { seq: [{ param: 'mix', eq: 1 }, { param: 'mix', eq: 0.5 }] },
    },
    {
      // "With DEPTH on CLASSIC, drag the RATE slider up, past 0.87 Hz." The NOTICE's
      // "From 0.87 Hz" mark holds at CLASSIC, so RATE ≥ 0.87 keeps it true
      // (the note then reads 440 Hz · LFO SLOWED). DEPTH is asked for only
      // while it is not on CLASSIC (rule 31).
      id: 'chorus.rate',
      doneLine: 'You took RATE past 0.87 Hz with DEPTH on CLASSIC.',
      keep: [{ rule: { param: 'depth', eq: 0.5 }, hint: 'First, DEPTH needs to read CLASSIC: tap DEPTH and pick CLASSIC.' }],
      requires: [CHORUS_NEEDS.depthClassic],
      tapTargets: ['key:depth', 'chip:depth', 'lane:rate'],
      anchor: ['lane:rate', 'bezel:rate', 'bezel:depth', 'glass:out', 'glass:note'],
      noticeAnchor: ['glass:out', 'glass:note'],
      done: { all: [{ param: 'depth', eq: 0.5 }, { param: 'rate', min: 0.87, show: 1 }] },
    },
    {
      // "Tap DEPTH and pick DEEP … Then drag the RATE slider all the way up, to 3.00 Hz."
      id: 'chorus.seasick',
      doneLine: 'You set DEPTH to DEEP and RATE to 3.00 Hz.',
      requires: [CHORUS_NEEDS.sine],
      tapTargets: ['key:depth', 'chip:depth', 'lane:rate'],
      anchor: ['key:depth', 'bezel:depth', 'lane:rate', 'bezel:rate', 'glass:out'],
      noticeAnchor: ['glass:out', 'bezel:rate', 'bezel:depth'],
      done: { all: [{ param: 'depth', eq: 1 }, { param: 'rate', near: 3 }] },
    },
    {
      // "Drag the RATE slider back to about 0.50 Hz. Then tap DELAY and pick 15 ms, then 20 ms, then 35 ms."
      // The caption reads notches only while the dry sound is in (MIX under 100%).
      // "About 0.50 Hz" is the normal ± 4 % (0.48–0.52): RATE's − / + step to
      // the next value the readout shows (FxLabScreen lane format, fixed
      // 2026-11-29), so coming down from 3.00 Hz they stop at 0.51 and 0.48.
      id: 'chorus.notches',
      doneLine: 'You stepped DELAY from 15 to 20 to 35 ms.',
      requires: [CHORUS_NEEDS.mixUnder100],
      tapTargets: ['lane:rate', 'key:delay', 'chip:delay'],
      anchor: ['lane:rate', 'bezel:rate', 'key:delay', 'glass:out'],
      // The NOTICE points at what is visible with the card up (batch rule: never a
      // LAB NOTES part): the DELAY key's value, and OUT, which looks the same at
      // 15, 20 and 35 ms — the LFO swings the copy ±6·DEPTH ms, more than a whole
      // 440 Hz cycle, so every center draws the same sliding copy (chorusScope).
      noticeAnchor: ['key:delay', 'glass:out'],
      done: { all: [{ param: 'rate', near: 0.5 }, { seq: [{ param: 'delay', eq: 15 }, { param: 'delay', eq: 20 }, { param: 'delay', eq: 35 }] }] },
    },
  ]),
  freePlay: 'You’ve tried every control. Play freely.',
  glass: {
    out: { x: 0.43, y: 0.1, w: 0.57, h: 0.8 },
    in: { x: 0, y: 0.1, w: 0.4, h: 0.8 },
    note: { x: 0, y: 0.72, w: 0.42, h: 0.16 },
  },
  paramControls: { source: 'src', playing: 'play' },
  labels: { rate: 'RATE', depth: 'DEPTH', delay: 'DELAY', mix: 'MIX', src: 'SOURCE' },
  introduces: ['display', 'bezel:rate', 'bezel:depth', 'bezel:mix', 'lane:rate', 'key:rate', 'key:depth', 'key:delay', 'key:mix', 'key:src', 'play'],
};
