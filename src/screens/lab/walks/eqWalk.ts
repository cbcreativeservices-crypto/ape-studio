/**
 * Every walk follows docs/walkthrough/CALLOUT_RULEBOOK.md
 *
 * EQ · EXPLORE walkthrough (wave 1 batch B, owner go 2026-11-29). Built to the
 * builder guide (Downloads/2026-11-29_WALKTHROUGH_LESSONS_AND_BUILDER_GUIDE.md,
 * Part 2) and its batch-B addendum, on the approved Reverb and Flanger walks:
 * the same screen (FxLabScreen + the Rack Unit), the same order of cards, the
 * same kinds of rules. Pure data (no React): test/walkthroughEq_20261129.test.ts
 * imports it.
 *
 * THE PAGE (fxLabConfigs.tsx eqConfig, FxLabScreen fxWalkName):
 *   dock, in order — FREQ (the teaching slider, the page's only fader, so the
 *   lane always holds it; 100 Hz – 8 kHz, log, snapped to whole hertz) · TYPE
 *   (PEAK (BELL) 1 / LOW SHELF 2 / HIGH SHELF 3 / HIGH-PASS 5 / LOW-PASS 4) ·
 *   GAIN (-12 dB … +12 dB, ASCII hyphen on the chips) · Q (0.7 WIDE / 1.4 / 4 /
 *   8 NARROW) · SOURCE (PINK NOISE 'pink' / SINE 440 Hz 'sine' / WHITE NOISE
 *   'white'); walk names freq · type · gain · q · src. No group keys.
 *   Readouts — TYPE · FREQ · GAIN · Q → bezel:type · bezel:freq · bezel:gain ·
 *   bezel:q. On HIGH-PASS, GAIN and Q read LOCKED (ignoredBy); on LOW-PASS,
 *   GAIN does. A locked key opens no row of settings: a tap prints its reason
 *   under the keys.
 *   Page values in real units: freq in Hz, type the EQ_BAND_TYPES number,
 *   gain in dB, q the Q number. The page opens on PEAK (BELL), 1000 Hz,
 *   +6 dB, Q 1.4, PINK NOISE.
 *
 * THE DISPLAY (fxAnim.tsx EqFlow): unlike the time-based labs, the drawing is a
 * MODEL that ignores SOURCE — one steady 1 kHz test tone (owner pick A, 2026-12-01)
 * goes IN, through the green EQ stage (STAGE_FRAC 0.42), and comes OUT
 * re-weighted by the band's gain at each tone. FLOW_H = 118 is split: the wave
 * box (118 − 44 − 3 = 71 pt) on top, then the EQ CURVE strip (EQ_STRIP_H 44)
 * under it: 20 Hz → 20 kHz across (x0 = 8, x1 = w − 8, log), 0 dB on its middle
 * line, ±18 dB to its edges; three dots at the tones (eqCurveX: 150 Hz at
 * u 0.292, 1 kHz at 0.566, 6 kHz at 0.826 of x0 → x1), and a dashed amber line
 * at FREQ for a bell or a shelf (eqBandMarkHz). Glass boxes as shares of the
 * 160 pt glass (the scene centred: y 0.13 → 0.87), measured in the preview at
 * 375x667 (see the test, section 2):
 *   `in`     IN: the wave left of the stage (x 0 → 0.40), the wave box only;
 *   `out`    OUT: the wave right of the stage (x 0.44 → 1.0), the wave box;
 *   `curve`  the EQ CURVE strip, the whole width;
 *   `dot1k`  a column of the strip round the test tone's dot.
 *
 * TOUR (as Reverb and Flanger): the display, the EQ CURVE (a part of the
 * display the student sees as its own strip, so its own card), the readouts,
 * then ONE card per control in dock order — FREQ (its key and the slider are
 * one control), TYPE, GAIN, Q, SOURCE — and the header ▶. Each lights its
 * control, its readout and the part of the display it changes.
 *
 * THE STEPS are the lab's GUIDED STEPS (content.ts eq), word for word; this
 * file adds only their wiring (stepsWith), by position.
 */
import { EQUALIZER_SCREEN_GUIDES } from '../eq/equalizerScreenGuides';
import { controlCard, tourWith } from '../../../features/lab/walkthrough/defaultTour';
import type { Requirement, Walk } from '../../../features/lab/walkthrough/types';
import { stepsWith } from './stepsWith';

/** EQ_BAND_TYPES (modules/ape-dsp): the TYPE values the page reports. */
const PEAK = 1;
const HIGH_SHELF = 3;
const HIGH_PASS = 5;

/**
 * What the words assume is on screen (walkthrough/requires.ts). Each line can
 * show at any time, so it writes out every short form it uses.
 *   bell    — "the bell" is drawn only on PEAK (BELL): a shelf is a step, a
 *             pass filter a slope;
 *   boost   — "the boost", "a thin ring", the dots rising as the bell passes:
 *             GAIN +6 dB or +12 dB (at 0 dB the curve is flat; a cut dips);
 *   freq1k  — step 1's NOTICE: "the bell around the 1k dot". The FREQ readout
 *             says 1.0k from 950 to 1049 Hz; the requirement is the house ±4 %
 *             (960–1040 Hz), a drag the readout confirms (the − / + keys jump
 *             2–25 % a tap, so an exact value is not asked for).
 *             (Owner-approved rewrite 2026-11-30: the NOTICE used to quote the
 *             caption under DESIGNED RESPONSE in LAB NOTES, under the card.)
 */
const NEEDS = {
  bell: { rule: { param: 'type', eq: PEAK }, restore: 'Tap TYPE and pick PEAK (BELL).', tap: ['key:type', 'chip:type'] },
  boost: { rule: { param: 'gain', min: 6 }, restore: 'Tap GAIN and pick +6 dB or +12 dB (decibels).', tap: ['key:gain', 'chip:gain'] },
  freq1k: { rule: { param: 'freq', near: 1000 }, restore: 'Drag the slider until the FREQ (FREQUENCY) readout says 1.0k (k = 1,000 hertz).', tap: ['lane:freq'] },
} satisfies Record<string, Requirement>;

/**
 * Steps 2 and 3 (listening steps) need the boosted bell step 1 left. Each is
 * part of the done rule, so the Q / FREQ sequence moves on only while it holds
 * (an `all` inside the done rule gates its own `seq`; stepRule's outer `all`
 * would not: evaluate.ts updates a nested `all` with the outer gate), and asked
 * as a `keep` hint ("First, …") only while it is off, with its key pulsing.
 * The same rules stay as `requires`, so the NOTICE on its listening card asks
 * for them back after a stray change.
 */
const KEEP_BELL = { rule: { param: 'type', eq: PEAK }, hint: 'First, tap TYPE and pick PEAK (BELL).' };
const KEEP_BOOST = { rule: { param: 'gain', min: 6 }, hint: 'First, tap GAIN and pick +6 dB or +12 dB (decibels).' };

/** GAIN opens a row of settings only on a bell or a shelf: a pass filter locks it. */
const GAIN_OPENS: Requirement = {
  rule: { param: 'type', min: PEAK, max: HIGH_SHELF },
  restore: 'HIGH-PASS and LOW-PASS have no gain, so GAIN reads LOCKED. Tap TYPE and pick PEAK (BELL), LOW SHELF or HIGH SHELF to use it.',
  tap: ['key:type', 'chip:type'],
};

export const EQ_WALK: Walk | undefined = {
  id: 'eq.explore',
  version: 1,
  title: 'EQUALIZER LAB',
  intro: EQUALIZER_SCREEN_GUIDES.explore.intro,
  // The opening card (rulebook 2): calm, no controls named.
  walkIntro: {
    learn: 'How an equalizer turns one part of a sound up or down, and how wide that change is.',
    next: 'You’ll try it yourself and see each change as it happens.',
  },
  // The end card's "run this guide again" line: the big button, then the header ⓘ.
  freeTapTargets: ['guideMe', 'info'],
  // Rule 27: written out the first time each appears.
  abbreviations: {
    EQ: 'EQUALIZER',
    Hz: 'hertz',
    k: '1,000 hertz',
    kHz: '1,000 hertz',
    FREQ: 'FREQUENCY',
    Q: 'quality factor, the band’s width',
    dB: 'decibels',
  },
  tour: [
    ...tourWith({
      display: {
        line: 'The display: a steady 1 kHz (1,000 hertz) test tone enters at IN and passes the green EQ (EQUALIZER) stage to OUT. Turned up (a boost), it is louder and its wave bigger. Turned down (a cut), smaller.',
        introduces: ['display'],
        // A model: the same test wave whatever SOURCE plays, and the line is
        // true at every setting (at 0 dB nothing is turned up or down).
        requires: [],
      },
    })
      .slice(0, 1)
      // Owner 2026-12-01: "hide the eq curve when explaining the 1kHz tone
      // call out". Only the wave box is lit; the EQ CURVE strip is covered
      // until its own card (next) explains it.
      .map((c) => ({ ...c, anchor: 'glass:wave' as const, hide: ['glass:curve' as const] })),
    {
      id: 'curve',
      anchor: 'glass:curve',
      title: 'THE EQ CURVE',
      line: 'The EQ CURVE runs from 20 Hz (hertz) at the left to 20 kHz (k = 1,000 hertz) at the right. Its line shows how much each tone is turned up or down. Its dot is the test tone, at 1 kHz.',
      requires: [],
    },
    ...tourWith({
      readouts: {
        line: 'The readouts show TYPE, FREQ (FREQUENCY), GAIN and Q (quality factor, the band’s width). They give the band’s shape, where it sits, how much and how wide. Long-press one for its lesson.',
        introduces: ['bezel:type', 'bezel:freq', 'bezel:gain', 'bezel:q'],
        // About the readouts, true whatever the settings: assumes nothing.
        requires: [],
      },
    }).slice(1),
    // ONE card for FREQ: its key and the slider are one control to the
    // student (rule 16); FREQ is the page's only fader, on the lane from the start.
    {
      id: 'freq',
      anchor: ['lane:freq', 'key:freq', 'bezel:freq', 'glass:curve'],
      title: 'FREQ',
      line: 'FREQ sets where the band sits. The band is the group of tones the EQ changes. Drag the slider (or tap − or +) from 100 Hz to 8 kHz. Watch the band move along the EQ CURVE.',
      introduces: ['lane:freq', 'key:freq'],
      tapTargets: ['lane:freq'],
      requires: [],
    },
    controlCard(
      'type',
      'key:type',
      'TYPE',
      'Tap TYPE. A row of settings opens. Pick PEAK (BELL), LOW SHELF, HIGH SHELF, HIGH-PASS or LOW-PASS. That sets the band’s shape. Watch the line on the EQ CURVE change shape.',
      ['bezel:type', 'glass:curve'],
      ['key:type'],
      [],
    ),
    controlCard(
      'gain',
      'key:gain',
      'GAIN',
      'Tap GAIN. A row of settings opens. Pick -12 dB, -6 dB, 0 dB, +6 dB or +12 dB (decibels). A plus value turns the band up, and a minus value turns it down. Watch the EQ CURVE rise or dip.',
      ['bezel:gain', 'glass:curve'],
      ['key:gain'],
      [GAIN_OPENS],
    ),
    controlCard(
      'q',
      'key:q',
      'Q',
      'Tap Q. A row of settings opens. Pick 0.7 WIDE, 1.4, 4 or 8 NARROW. That sets how wide the band is. Watch the bell on the EQ CURVE get wider or thinner.',
      ['bezel:q', 'glass:curve'],
      ['key:q'],
      [NEEDS.bell],
    ),
    controlCard(
      'src',
      'key:src',
      'SOURCE',
      'Tap SOURCE. A row of settings opens. Pick PINK NOISE, SINE 440 Hz or WHITE NOISE. That is what you hear. The display keeps drawing its own 1 kHz test tone.',
      ['glass:in'],
      ['key:src'],
      [],
    ),
    controlCard('play', 'play', 'PLAY', 'Tap the play button at the top to play the sound through the EQ, and tap it again to stop it. The display moves either way, sound on or off.', ['glass:in', 'glass:out'], ['play'], []),
  ],
  // The lab's five GUIDED STEPS (content.ts eq), wired by position.
  steps: stepsWith('eq', [
    // 1 · "Tap Q and pick 8 NARROW from its row of settings." The NOTICE ("the
    // bell around the 1k dot turns thin") needs a boost and FREQ near 1k: asked
    // first ("First, …") when the Tour left them elsewhere. TYPE PEAK (BELL) is
    // a keep (asked only while off, its key pulsing) inside the done rule.
    {
      id: 'eq.narrow',
      doneLine: 'You set Q to 8 NARROW, for a thin bell.',
      done: { all: [KEEP_BELL.rule, { param: 'q', eq: 8 }] },
      keep: [KEEP_BELL],
      requires: [NEEDS.boost, NEEDS.freq1k],
      tapTargets: ['key:type', 'chip:type', 'key:q', 'chip:q'],
      anchor: ['key:type', 'bezel:type', 'key:q', 'bezel:q', 'glass:curve'],
      // The Q KEY, not the readout: at 375x667 the rolled-in card sits over the
      // readout strip (checked on screen 2026-11-30); the dock is never covered.
      noticeAnchor: ['glass:curve', 'key:q'],
    },
    // 2 · "Tap SOURCE and pick PINK NOISE … Then tap the play button at the top, and tap Q to
    // switch between 8 NARROW and 0.7 WIDE." A listening step (NEXT). Q leaves 8 NARROW for 0.7 WIDE while
    // PINK NOISE plays. "A thin ringing tone … a broad change in the sound" is a boosted
    // bell (KEEP_BELL, KEEP_BOOST). ▶ is in the done rule, so on the web (▶
    // grayed) the card says why and shows NEXT.
    {
      id: 'eq.listen',
      doneLine: 'You played PINK NOISE and switched Q to 0.7 WIDE.',
      done: { all: [{ state: 'source', eq: 'pink' }, { state: 'playing' }, KEEP_BELL.rule, KEEP_BOOST.rule, { seq: [{ param: 'q', eq: 8 }, { param: 'q', eq: 0.7 }] }] },
      keep: [KEEP_BELL, KEEP_BOOST],
      requires: [NEEDS.bell, NEEDS.boost],
      // TYPE and GAIN pulse (and light) only while their keep hint shows.
      tapTargets: ['key:type', 'chip:type', 'key:gain', 'chip:gain', 'key:src', 'chip:src', 'play', 'key:q', 'chip:q'],
      anchor: ['key:src', 'play', 'key:q', 'bezel:q', 'glass:curve'],
      noticeAnchor: ['glass:curve', 'bezel:q'],
    },
    // 3 · "Keep it playing and drag the FREQ slider from the bottom to the top." The ends a hair
    // inside ±4 % (104 Hz, 7,700 Hz); hold − / + lands on 100 Hz / 8,000 Hz.
    // Judged on release, the bottom first.
    {
      id: 'eq.sweep',
      doneLine: 'You moved FREQ from 100 Hz to 8 kHz.',
      done: { all: [{ state: 'playing' }, KEEP_BELL.rule, KEEP_BOOST.rule, { seq: [{ param: 'freq', max: 104, show: 100 }, { param: 'freq', min: 7700, show: 8000 }] }] },
      keep: [KEEP_BELL, KEEP_BOOST],
      requires: [NEEDS.bell, NEEDS.boost],
      tapTargets: ['key:type', 'chip:type', 'key:gain', 'chip:gain', 'play', 'lane:freq'],
      anchor: ['lane:freq', 'bezel:freq', 'glass:curve'],
      noticeAnchor: ['glass:dot1k', 'glass:out'],
    },
    // 4 · "Tap GAIN and pick +6 dB, then -6 dB. Leave FREQ where it is." GAIN opens at +6 dB,
    // so the sequence starts there and ends on -6 dB. "The bell turns from a bump up into a dip" needs PEAK.
    {
      id: 'eq.boostcut',
      doneLine: 'You compared GAIN at +6 dB and -6 dB.',
      done: { seq: [{ param: 'gain', eq: 6 }, { param: 'gain', eq: -6 }] },
      requires: [NEEDS.bell],
      tapTargets: ['key:gain', 'chip:gain'],
      anchor: ['key:gain', 'bezel:gain', 'glass:curve'],
      noticeAnchor: ['glass:curve', 'bezel:gain'],
    },
    // 5 · "Tap TYPE and pick HIGH-PASS from its row of settings." (owner-approved
    // C1, 2026-11-30). The NOTICE's "GAIN and Q now read LOCKED" is the
    // high-pass itself (ignoredBy), so its own task is all it needs.
    {
      id: 'eq.highpass',
      doneLine: 'You picked HIGH-PASS. GAIN and Q are now locked.',
      done: { param: 'type', eq: HIGH_PASS },
      requires: [],
      tapTargets: ['key:type', 'chip:type'],
      anchor: ['key:type', 'bezel:type', 'glass:curve'],
      noticeAnchor: ['glass:curve', 'key:gain', 'key:q'],
    },
  ]),
  freePlay: 'You’ve tried every control. Play freely.',
  glass: {
    // Measured 2026-12-01 at 375x812 on the M glass (the labeled strip): the
    // display is [11,115,353,194]; wave canvas y 127 h 71; strip y 201 h 92;
    // the strip's plot runs y 17-60 and x 58 to w-12 (fxAnim EQ_GUT, EQ_PT, EQ_PB).
    wave: { x: 0, y: 0.062, w: 1, h: 0.366 },
    in: { x: 0, y: 0.062, w: 0.4, h: 0.366 },
    out: { x: 0.44, y: 0.062, w: 0.56, h: 0.366 },
    curve: { x: 0, y: 0.443, w: 1, h: 0.474 },
    dot1k: { x: 0.588, y: 0.531, w: 0.06, h: 0.222 },
  },
  paramControls: { source: 'src', playing: 'play' },
  labels: { freq: 'FREQ', type: 'TYPE', gain: 'GAIN', q: 'Q', src: 'SOURCE' },
  introduces: ['display', 'bezel:type', 'bezel:freq', 'bezel:gain', 'bezel:q', 'lane:freq', 'key:freq', 'key:type', 'key:gain', 'key:q', 'key:src', 'play'],
};
