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
 * REWORKED 2026-12-01 (owner, on the EQ walk): rule 35's words (band,
 * frequencies, center frequency; "tone" only for the 1 kHz test tone; the line
 * graph is the FREQUENCY GRAPH; "EQ curves" are the filter shapes), and GAIN
 * and Q are SLIDERS now, each with its own lane.
 *
 * THE PAGE (fxLabConfigs.tsx eqConfig, FxLabScreen fxWalkName):
 *   dock, in order — FREQ (slider, 100 Hz – 8 kHz, log, whole hertz; on the
 *   lane when the page opens) · TYPE (PEAK (BELL) 1 / LOW SHELF 2 / HIGH SHELF
 *   3 / HIGH-PASS 5 / LOW-PASS 4, a row of settings) · GAIN (slider, −12 dB to
 *   +12 dB in 0.5 dB steps, readout "+6 dB", "−6 dB") · Q (slider, 0.7 to
 *   8, log, 0.1 steps, readout "Q 8.0 NARROW": WIDE / MEDIUM / NARROW, D75) ·
 *   SOURCE (PINK NOISE 'pink' / SINE 440 Hz 'sine' / WHITE NOISE 'white'); walk
 *   names freq · type · gain · q · src. A slider key puts ITS slider on the one
 *   lane above the keys (lane:<name>; until then the <name> key lights, and the
 *   card adds "Tap GAIN first to put it on the slider.", tapTargets laneHintFor).
 *   The lane's − / + keys step to the next value the readout shows (laneStep):
 *   0.5 dB on GAIN, 0.1 on Q; HOLD jumps to an end.
 *   Readouts — TYPE · FREQ · GAIN · Q → bezel:type · bezel:freq · bezel:gain ·
 *   bezel:q. On HIGH-PASS, GAIN and Q read LOCKED (ignoredBy); on LOW-PASS,
 *   GAIN does. A locked slider key never takes the lane; a tap prints its reason.
 *   Page values in real units. The page opens on PEAK (BELL), 1000 Hz, +6 dB,
 *   Q 1.4, PINK NOISE.
 *
 * THE DISPLAY (fxAnim.tsx EqFlow): a MODEL of the chosen SOURCE (owner
 * 2026-12-01: "with different source the top display signal does not
 * reflect"). On top the source goes IN, through the green EQ stage, and comes
 * OUT: a SINE as that sine times the band’s gain at its frequency; PINK or
 * WHITE NOISE as 40 whole-cycle parts, 125 Hz to 5 kHz, each times the band’s
 * gain at its own frequency. Under it, the FREQUENCY GRAPH (20 Hz to 20 kHz,
 * LOUDER / NO CHANGE / QUIETER, ±12 dB); its DOT is the band’s CENTER FREQUENCY
 * ("cutoff frequency" on a pass filter), and a pass filter’s line runs down
 * off the graph’s floor.
 *
 * NUMBERS (rule 59; re-run in test/walkthroughEq_20261129.test.ts from the
 * drawing’s own math). The noise parts stop at 5 kHz, so OUT is honest for
 * PINK NOISE while the band sits at 2 kHz or lower, and under-drawn above:
 *   HIGH-PASS, OUT against IN, the height of the drawn wave: 0.96 at 100 Hz,
 *   0.73 at 1 kHz (0.79 … 0.71 over 700 Hz … 1.4 kHz), 0.57 at 2 kHz, 0.30 at
 *   4 kHz, 0.10 at 8 kHz (a flat line; real pink noise keeps about 0.4 there).
 *   The same by power (rms, which no phase changes; this is what the test
 *   re-runs): 0.96, 0.62, 0.47, 0.27, 0.09.
 *   HIGH-PASS on the graph: 3 dB down at the dot, 12.3 dB down an octave
 *   below it, 24.1 dB down two octaves below: off the −12 dB floor from one
 *   octave under the dot.
 * So step 5 picks HIGH-PASS with FREQ near 1 kHz (2026-12-05): the cutoff
 * sits mid-graph, the line right of the dot is level and the line left of it
 * runs off the bottom, and OUT keeps its fast swings. Before, step 3 left
 * FREQ at 8 kHz, and the guide ended on a flat OUT.
 * The drawing REGISTERS its own spots by name (spots.ts free-form dotted ids),
 * so they stay right at every screen size:
 *   'eq.wave'   the whole IN to OUT wave box;
 *   'eq.in'     the wave left of the green EQ stage;
 *   'eq.out'    the wave right of it;
 *   'eq.graph'  the whole FREQUENCY GRAPH strip;
 *   'eq.center' a column of the graph around the center-frequency dot (it
 *               moves with FREQ).
 *
 * TOUR (as Reverb and Flanger): the display (the wave only, the graph HIDDEN,
 * owner 2026-12-01), the FREQUENCY GRAPH, its Hz numbers (rule 62: Hz, k and
 * MIDS are on the graph one card before FREQ spells them out; 2026-12-05), the
 * readouts, then ONE card per
 * control in dock order — FREQ, TYPE, GAIN, Q (each slider key and its slider
 * are one control), SOURCE — and the header play button.
 *
 * THE STEPS are the lab's GUIDED STEPS (content.ts eq), word for word; this
 * file adds only their wiring (stepsWith), by position, and the lines that ask
 * for a setting a step needs ("First, …").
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
 * Slider targets (rule 18, the house ±4 %). GAIN moves in 0.5 dB steps, so
 * ±4 % of 6 dB lands on exactly +6 dB or −6 dB, the value the readout prints
 * (the − / + keys step 0.5 dB a tap). Q moves in 0.1 steps: Q 8.0 is the top
 * (hold + lands there), and 7.7 is the lowest 0.1 step inside 8 − 4 %; Q 0.7
 * is the bottom (hold − lands there); 0.72 sits inside 0.7 + 4 %, with no step between.
 */
const Q_NARROW = { param: 'q', min: 7.7, show: 8 } as const;
const Q_WIDE = { param: 'q', max: 0.72, show: 0.7 } as const;

/**
 * What the words assume is on screen (walkthrough/requires.ts). Each line can
 * show at any time, so it writes out every short form it uses.
 *   bell  — "the band ... turns from a bump up into a dip" is a PEAK (BELL):
 *           a shelf is a step, a pass filter a slope;
 *   boost — "the band around the dot gets thin", "the boost moves": GAIN at
 *           +6 dB or more (at 0 dB the line is flat; a cut dips).
 */
const NEEDS = {
  bell: { rule: { param: 'type', eq: PEAK }, restore: 'Tap TYPE and pick PEAK (BELL).', tap: ['key:type', 'chip:type'] },
  boost: { rule: { param: 'gain', min: 6 }, restore: 'Tap GAIN and drag its slider up to +6 dB (decibels) or more.', tap: ['lane:gain'] },
} satisfies Record<string, Requirement>;

/**
 * Steps 1 to 3 need the boosted bell. Each is part of the done rule, so a
 * sequence moves on only while it holds (an `all` inside the done rule gates
 * its own `seq`; evaluate.ts), and asked as a `keep` hint ("First, …") only
 * while it is off, with its control pulsing. The same rules stay as
 * `requires`, so the NOTICE asks for them back after a stray change.
 */
const KEEP_BELL = { rule: { param: 'type', eq: PEAK }, hint: 'First, tap TYPE and pick PEAK (BELL).' };
const KEEP_BOOST = { rule: { param: 'gain', min: 6 }, hint: 'First, tap GAIN and drag its slider up to +6 dB (decibels) or more.' };
/** Step 5: FREQ near 1 kHz (700 Hz to 1.4 kHz, half an octave either side)
 *  before HIGH-PASS is picked: the cutoff sits mid-graph, where the drawing of
 *  OUT is honest (the header’s NUMBERS). Step 3 ends with FREQ at the top, so
 *  this line shows for every student who did it. A keep, not a requirement:
 *  the NOTICE is true at any FREQ, so nothing is asked again after the step. */
const KEEP_MID = { rule: { param: 'freq', min: 700, max: 1400, show: 1000 }, hint: 'First, tap FREQ and drag its slider to about 1 kHz.' };

/** GAIN works only on a bell or a shelf: a pass filter locks it. */
const GAIN_OPENS: Requirement = {
  rule: { param: 'type', min: PEAK, max: HIGH_SHELF },
  restore: 'HIGH-PASS and LOW-PASS have no gain, so GAIN reads LOCKED. Tap TYPE and pick PEAK (BELL), LOW SHELF or HIGH SHELF to use GAIN.',
  tap: ['key:type', 'chip:type'],
};

export const EQ_WALK: Walk | undefined = {
  id: 'eq.explore',
  version: 2,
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
        line: 'On the display, the sound goes IN, through the green EQ (EQUALIZER), and OUT. Frequencies turned up (a boost) sound louder, shown bigger on OUT. Turned down (a cut), they sound quieter, shown smaller.',
        introduces: ['display'],
        // A model of whichever SOURCE is picked; the line is true at every
        // setting (at 0 dB nothing is turned up or down).
        requires: [],
      },
    })
      .slice(0, 1)
      // Owner 2026-12-01: "hide the eq curve when explaining the 1kHz tone
      // call out". Only the wave box is lit; the FREQUENCY GRAPH is covered
      // until its own card (next) explains it.
      .map((c) => ({ ...c, anchor: 'eq.wave' as const, hide: ['eq.graph' as const] })),
    {
      id: 'graph',
      anchor: 'eq.graph',
      title: 'THE FREQUENCY GRAPH',
      line: 'The FREQUENCY GRAPH shows how much each frequency is turned up or down, low at the left, high at the right. On the NO CHANGE line, nothing changes. The dot is the center frequency, the band’s middle.',
      requires: [],
    },
    // Rule 62 (2026-12-05): the graph prints Hz, 20 … 20k and MIDS one card
    // before FREQ spells out hertz and k. A new fact, so a card of its own; the
    // graph card above is the owner’s, untouched.
    {
      id: 'hz',
      anchor: 'eq.graph',
      title: 'THE FREQUENCY NUMBERS',
      line: 'The numbers under the graph are frequencies in Hz (hertz). The k means thousand, so 1k is one thousand (1,000 hertz). Low numbers are bass, high numbers are treble, and MIDS are in between.',
      requires: [],
    },
    ...tourWith({
      readouts: {
        line: 'The readouts show TYPE, FREQ (FREQUENCY), GAIN and Q (quality factor, the band’s width). They give the band’s shape, its center frequency, how much it is turned up or down, and how wide it is.',
        introduces: ['bezel:type', 'bezel:freq', 'bezel:gain', 'bezel:q'],
        // About the readouts, true whatever the settings: assumes nothing.
        requires: [],
      },
    }).slice(1),
    // ONE card for each slider: its key and its slider are one control to the
    // student (rule 16). FREQ is on the lane when the page opens.
    {
      id: 'freq',
      anchor: ['lane:freq', 'key:freq', 'bezel:freq', 'eq.graph'],
      title: 'FREQ',
      line: 'FREQ sets the center frequency, the middle of the band. The band is the group of frequencies the EQ changes. Drag the slider from 100 Hz to 8 kHz (1 kHz = 1,000 hertz). The dot moves on the graph.',
      introduces: ['lane:freq', 'key:freq'],
      tapTargets: ['lane:freq'],
      requires: [],
    },
    // TYPE's row of settings is the tallest on the page (two rows of keys and a
    // description). Open, it left the card no room under the FREQUENCY GRAPH at
    // phone size, and the card sat on the graph's lower half, where a pass
    // filter's line falls (seen 2026-12-05 at 375 x 812). The graph comes first:
    // the card shrinks and scrolls instead (shrinkBeforeDisplay).
    {
      ...controlCard(
        'type',
        'key:type',
        'TYPE',
        'Tap TYPE. A row of settings opens. Pick PEAK (BELL), LOW SHELF, HIGH SHELF, HIGH-PASS or LOW-PASS. That picks the band’s shape, its EQ curve. Watch the line on the FREQUENCY GRAPH change shape.',
        ['bezel:type', 'eq.graph'],
        ['key:type'],
        [],
      ),
      shrinkBeforeDisplay: true as const,
    },
    // GAIN and Q: while the lane holds another slider, the card adds "Tap GAIN
    // first to put it on the slider." (tapTargets laneHintFor), so the line
    // itself starts at the drag and never says the tap twice.
    {
      id: 'gain',
      anchor: ['lane:gain', 'key:gain', 'bezel:gain', 'eq.graph'],
      title: 'GAIN',
      line: 'GAIN sets how much louder or quieter the band sounds. Drag the GAIN slider from −12 dB to +12 dB (decibels). Watch the band rise above NO CHANGE or dip below it on the FREQUENCY GRAPH.',
      introduces: ['lane:gain', 'key:gain'],
      tapTargets: ['lane:gain'],
      requires: [GAIN_OPENS],
    },
    {
      id: 'q',
      anchor: ['lane:q', 'key:q', 'bezel:q', 'eq.graph'],
      title: 'Q',
      line: 'Q sets how wide the band is. Drag the Q slider from Q 0.7 WIDE to Q 8.0 NARROW. Watch the band around the dot get wider or thinner on the FREQUENCY GRAPH. At WIDE, more frequencies sound different.',
      introduces: ['lane:q', 'key:q'],
      tapTargets: ['lane:q'],
      requires: [NEEDS.bell],
    },
    controlCard(
      'src',
      'key:src',
      'SOURCE',
      'Tap SOURCE. A row of settings opens. Pick PINK NOISE, SINE 440 Hz or WHITE NOISE. That is what you hear and what the display draws.',
      ['eq.in'],
      ['key:src'],
      [],
    ),
    controlCard('play', 'play', 'PLAY', 'Tap the play button at the top to play the sound through the EQ, and tap it again to stop the sound. The display moves either way, sound on or off.', ['eq.in', 'eq.out'], ['play'], []),
  ],
  // The lab's five GUIDED STEPS (content.ts eq), wired by position.
  steps: stepsWith('eq', [
    // 1 · "Drag the Q slider all the way up, to Q 8.0 NARROW." The NOTICE (the
    // band around the dot gets thin, the frequencies near it turned up) needs a
    // boost, asked first ("First, …") when the Tour left GAIN lower. TYPE PEAK
    // (BELL) is a keep inside the done rule. The dot is the center frequency
    // wherever FREQ sits, so FREQ is not asked for.
    {
      id: 'eq.narrow',
      doneLine: 'You set Q to 8.0 NARROW, for a thin band.',
      done: { all: [KEEP_BELL.rule, Q_NARROW] },
      keep: [KEEP_BELL],
      requires: [NEEDS.boost],
      tapTargets: ['key:type', 'chip:type', 'lane:q'],
      anchor: ['key:type', 'bezel:type', 'lane:q', 'bezel:q', 'eq.graph'],
      // The thin band around the dot, and the Q slider (never under the card;
      // the readout strip is given up first at 375x667).
      noticeAnchor: ['eq.center', 'lane:q'],
    },
    // 2 · "Tap SOURCE … PINK NOISE … the play button at the top. Then drag the Q
    // slider from Q 8.0 NARROW down to Q 0.7 WIDE." A listening step (NEXT).
    // Q 8 (step 1 leaves it there), then Q 0.7, while PINK NOISE plays a
    // boosted bell (KEEP_BELL, KEEP_BOOST). ▶ is in the done rule, so on the
    // web (▶ grayed) the card says why and shows NEXT.
    {
      id: 'eq.listen',
      doneLine: 'You played PINK NOISE and dragged Q to 0.7 WIDE.',
      done: { all: [{ state: 'source', eq: 'pink' }, { state: 'playing' }, KEEP_BELL.rule, KEEP_BOOST.rule, { seq: [Q_NARROW, Q_WIDE] }] },
      keep: [KEEP_BELL, KEEP_BOOST],
      requires: [NEEDS.bell, NEEDS.boost],
      // TYPE and GAIN pulse (and light) only while their keep hint shows.
      tapTargets: ['key:type', 'chip:type', 'lane:gain', 'key:src', 'chip:src', 'play', 'lane:q'],
      anchor: ['key:src', 'play', 'lane:q', 'bezel:q', 'eq.center'],
      noticeAnchor: ['eq.graph', 'lane:q'],
    },
    // 3 · "Keep it playing and drag the FREQ slider from 100 Hz all the way up to 8 kHz."
    // The ends a hair inside ±4 % (104 Hz, 7,700 Hz); hold − / + lands on
    // 100 Hz / 8,000 Hz. Judged on release, the bottom first. The lane holds Q
    // after step 2: the card adds "Tap FREQ first to put it on the slider."
    {
      id: 'eq.sweep',
      doneLine: 'You moved FREQ from 100 Hz to 8 kHz.',
      done: { all: [{ state: 'playing' }, KEEP_BELL.rule, KEEP_BOOST.rule, { seq: [{ param: 'freq', max: 104, show: 100 }, { param: 'freq', min: 7700, show: 8000 }] }] },
      keep: [KEEP_BELL, KEEP_BOOST],
      requires: [NEEDS.bell, NEEDS.boost],
      tapTargets: ['key:type', 'chip:type', 'lane:gain', 'play', 'lane:freq'],
      anchor: ['lane:freq', 'bezel:freq', 'eq.graph'],
      // "The band and its dot move" on the graph; "the wave on OUT is biggest".
      noticeAnchor: ['eq.graph', 'eq.out'],
    },
    // 4 · "Drag the GAIN slider to +6 dB, then to −6 dB. Leave FREQ where it
    // is." GAIN opens at +6 dB, so the sequence usually starts there and ends
    // on −6 dB. "The band turns from a bump up into a dip" needs PEAK (BELL).
    {
      id: 'eq.boostcut',
      doneLine: 'You compared GAIN at +6 dB and −6 dB.',
      done: { seq: [{ param: 'gain', near: 6 }, { param: 'gain', near: -6 }] },
      requires: [NEEDS.bell],
      tapTargets: ['lane:gain'],
      anchor: ['lane:gain', 'bezel:gain', 'eq.graph'],
      noticeAnchor: ['eq.graph', 'lane:gain'],
    },
    // 5 · "Tap TYPE and pick HIGH-PASS from its row of settings." The NOTICE’s
    // "GAIN and Q now read LOCKED" and "the line left of the dot drops off the
    // bottom" are the high-pass itself (ignoredBy; EqFlow runs a pass filter’s
    // line off the floor). FREQ is asked to about 1 kHz first (KEEP_MID, part of
    // the done rule): step 3 leaves it at 8 kHz, where the cutoff hugs the
    // graph’s right edge and the drawn OUT is a flat line (header NUMBERS). FREQ
    // lights and pulses only while that line shows.
    {
      id: 'eq.highpass',
      doneLine: 'You picked HIGH-PASS. GAIN and Q are now locked.',
      done: { all: [KEEP_MID.rule, { param: 'type', eq: HIGH_PASS }] },
      keep: [KEEP_MID],
      tapTargets: ['lane:freq', 'key:type', 'chip:type'],
      anchor: ['key:type', 'bezel:type', 'eq.graph'],
      noticeAnchor: ['eq.graph', 'key:gain', 'key:q'],
    },
  ]),
  freePlay: 'You’ve tried every control. Play freely.',
  // As every other effects-lab guide ends (Pixel walk 2026-12-15, E-C). FIVE here: this lab has one question more.
  endNext: 'Next: the CHECK tab has five questions on what you learned.',
  paramControls: { source: 'src', playing: 'play' },
  labels: { freq: 'FREQ', type: 'TYPE', gain: 'GAIN', q: 'Q', src: 'SOURCE' },
  introduces: ['display', 'bezel:type', 'bezel:freq', 'bezel:gain', 'bezel:q', 'lane:freq', 'key:freq', 'key:type', 'lane:gain', 'key:gain', 'lane:q', 'key:q', 'key:src', 'play'],
};
