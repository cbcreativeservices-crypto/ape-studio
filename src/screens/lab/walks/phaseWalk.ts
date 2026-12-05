/**
 * Every walk follows docs/walkthrough/CALLOUT_RULEBOOK.md
 *
 * PHASE · EXPLORE walkthrough, version 2 (2026-12-05; its words went past
 * two independent readers, a beginner and an audio engineer): brought to the
 * standard the owner signed off for Compression on 2026-12-04, on the
 * Distortion walk's plan (the display finished BEFORE the words: builder
 * guide, START HERE). Version 1 was wave 1 batch B of 2026-11-29. Pure data
 * (no React): test/walkthroughPhase_20261129.test.ts imports it.
 *
 * THE PAGE (fxLabConfigs.tsx phaseConfig, FxLabScreen fxWalkName):
 *   dock, in order — DELAY R (the teaching slider, on the lane when the page
 *   opens: 0–10 ms, snapped to 0.1 ms, − / + step 0.1 ms, double-tap = 0 ms)
 *   · FLIP R (NORMAL / FLIPPED Ø) · LISTEN (STEREO / MONO (L+R)) · SOURCE
 *   (SINE 440 Hz / PINK NOISE); walk names delayr · flipr · listen · src;
 *   source values 'sine' / 'pink'. Readouts (BezelReadouts cellName), in
 *   bezel order: FLIP R → bezel:flipr, DELAY R → bezel:delayr, LISTEN →
 *   bezel:listen. Page values in real units: delayr in ms, flipr 0 / 1,
 *   listen 0 / 1. The page opens on SINE 440 Hz, NORMAL, 0 ms, STEREO.
 *
 * POLARITY IS NOT PHASE (the lab's own law, phaseScreenGuides.ts header):
 * FLIP R multiplies R by −1, every frequency at once; DELAY R makes R late,
 * which turns each frequency by its own angle (2π·f·τ). No card says a flip
 * delays or shifts, or that a delay flips.
 *
 * THE DISPLAY (fxAnim.tsx PhaseFlow, the tall M glass; model = phaseScope.ts,
 * the engine's own law, modules/ape-dsp Effects.hpp StereoEffect):
 *   on top, the wave box: the SOURCE as it is (SINE 440 Hz, or PINK NOISE as
 *   sixteen sines a third of an octave apart) enters at IN, the same in L and
 *   R (its note reads SAME TONE IN L AND R or SAME NOISE IN L AND R); only R
 *   passes the green FLIP · DELAY stage; at OUT, L is amber and R is blue
 *   (matching channels draw as one line with a blue core). In MONO (L+R)
 *   both draw their sum, (L + R) / 2, and the key reads L+R ADDED. With R
 *   flipped, no delay and MONO (L+R), the line is flat and reads SILENCE: THE
 *   TWO SIDES ERASED EACH OTHER.
 *   Under it, the frequency graph, titled IN MONO (L+R): HOW MUCH OF EACH
 *   FREQUENCY IS KEPT: 0 Hz to 4 kHz on a straight scale (marks 0, 1k, 2k,
 *   3k, 4k Hz), 0% to 100%. It is drawn in STEREO too: what adding L and R
 *   WOULD leave. With SINE 440 Hz a white dot rides the line at 440 Hz (its
 *   mark under the graph reads 440) and the reading beside the title says
 *   "440 Hz: N% KEPT"; with PINK NOISE the area under the line is filled.
 *   Regions: phase.wave · phase.in · phase.out · phase.graph · phase.tone
 *   (the dot's column) · phase.reading.
 *
 * NUMBERS the words count on (phaseScope.ts; the test re-runs every one):
 *   0 ms NORMAL: 100% at every frequency. 0 ms FLIPPED Ø: 0% at every one.
 *   1.1 ms NORMAL: 440 Hz is 5% left (|cos(π·440·0.0011)| = 0.050); gaps at
 *   455, 1364, 2273 and 3182 Hz, 909 Hz apart, so the dot sits in the first.
 *   1.1 ms FLIPPED Ø: 440 Hz is 100% left (0.9987); gaps at 0, 909, 1818,
 *   2727 and 3636 Hz, where NORMAL's tops were.
 *   2 ms: gaps 500 Hz apart (8 on the graph); 10 ms: 100 Hz apart (40).
 *   PINK NOISE in MONO (L+R) at 1.1 ms: the drawn sum never equals IN on
 *   either FLIP R (each of its sixteen sines is left at its own share); at
 *   0 ms NORMAL it equals IN exactly.
 *
 * THE STEPS are the lab's GUIDED STEPS (content.ts phase), word for word;
 * this file adds only their wiring (stepsWith), by position. No step needs
 * sound: each NOTICE reads the display (version 1's last two were heard).
 */
import { PHASE_SCREEN_GUIDES } from '../phaseScreenGuides';
import { controlCard, tourWith } from '../../../features/lab/walkthrough/defaultTour';
import type { DoneRule, Requirement, Walk } from '../../../features/lab/walkthrough/types';
import { stepsWith } from './stepsWith';

/**
 * What the words assume is on screen (walkthrough/requires.ts). While one is
 * not met, a card gives way to its restore line. A restore line can show at
 * any time, so it writes out every short form it uses. A tap on a key whose
 * settings are already open closes them, so each says "if its settings are
 * closed".
 */
export const PHASE_NEEDS = {
  /** L and R drawn apart at OUT: in MONO (L+R) both traces are their sum. */
  apart: {
    rule: { param: 'listen', eq: 0 },
    restore: 'To see both L (left) and R (right) at OUT, tap LISTEN if its settings are closed, and pick STEREO.',
    tap: ['key:listen', 'chip:listen'],
  },
  /** The dot at 440 Hz and its reading: PINK NOISE draws neither. */
  sine: {
    rule: { state: 'source', eq: 'sine' },
    restore: 'To see the dot at 440 Hz (hertz), tap SOURCE if its settings are closed, and pick SINE 440 Hz.',
    tap: ['key:src', 'chip:src'],
  },
  /** "The noise at OUT", "the graph is filled in": PINK NOISE. */
  pink: {
    rule: { state: 'source', eq: 'pink' },
    restore: 'To see the noise, tap SOURCE if its settings are closed, and pick PINK NOISE.',
    tap: ['key:src', 'chip:src'],
  },
  /** "At OUT the noise changes shape": the sum is drawn in MONO (L+R). */
  mono: {
    rule: { param: 'listen', eq: 1 },
    restore: 'To see L (left) and R (right) added at OUT, tap LISTEN if its settings are closed, and pick MONO (L+R).',
    tap: ['key:listen', 'chip:listen'],
  },
  /** "A delay makes gaps": at 0 ms the graph's line is flat. From 2 ms the
   *  gaps are 500 Hz apart or closer: eight or more on the graph. */
  delayed: {
    rule: { param: 'delayr', min: 2, show: 2 },
    restore: 'To see the gaps, drag the DELAY R slider to 2 ms (milliseconds) or more.',
    tap: ['lane:delayr'],
  },
} satisfies Record<string, Requirement>;

/** Values an earlier step set that a later DO relies on (shown only while unmet). */
const R_NORMAL: DoneRule = { param: 'flipr', eq: 0 };
const R_FLIPPED: DoneRule = { param: 'flipr', eq: 1 };
const IN_MONO: DoneRule = { param: 'listen', eq: 1 };
const IN_STEREO: DoneRule = { param: 'listen', eq: 0 };
/** 0 ms: the fader snaps to 0.1 ms and double-tap lands on 0 exactly. */
const NO_DELAY: DoneRule = { param: 'delayr', max: 0, show: 0 };
/** 1.1 ms: ±4 % (±0.044 ms) on a 0.1 ms grid accepts only 1.1, the value the
 *  NOTICE's 5% and 100% are worked out for. */
const DELAY_11: DoneRule = { param: 'delayr', near: 1.1 };
const KEEP = {
  stereo: { rule: IN_STEREO, hint: 'First, tap LISTEN if its settings are closed, and pick STEREO.' },
  normal: { rule: R_NORMAL, hint: 'First, tap FLIP R if its settings are closed, and pick NORMAL.' },
  noDelay: { rule: NO_DELAY, hint: 'First, double-tap the DELAY R slider to set 0 ms.' },
  mono: { rule: IN_MONO, hint: 'First, tap LISTEN if its settings are closed, and pick MONO (L+R).' },
  delay11: { rule: DELAY_11, hint: 'First, drag the DELAY R slider, or tap − or +, until DELAY R reads 1.1 ms.' },
  sine: { rule: { state: 'source', eq: 'sine' } as DoneRule, hint: 'First, tap SOURCE if its settings are closed, and pick SINE 440 Hz.' },
};

export const PHASE_WALK: Walk | undefined = {
  id: 'phase.explore',
  version: 2,
  title: 'PHASE LAB',
  intro: PHASE_SCREEN_GUIDES.explore.intro,
  // The opening card (rulebook 2): calm, no controls or screen parts named.
  walkIntro: {
    learn: 'Why flipping a sound upside down is not the same as delaying it, and what cancels out.',
    next: 'You’ll flip and delay one side of a stereo sound yourself and see each change as it happens.',
  },
  // The end card's "run this guide again" line: the big button, then the header ⓘ.
  freeTapTargets: ['guideMe', 'info'],
  // Rule 27: written out the first time each appears.
  abbreviations: { L: 'left', R: 'right', ms: 'milliseconds', Hz: 'hertz' },
  tour: [
    ...tourWith({
      display: {
        line: 'The display shows a stereo sound. It has two channels, L (left) and R (right). The same sound enters both at IN. Only R goes through the green FLIP · DELAY stage. Both channels leave at OUT.',
        introduces: ['display'],
        // True on every setting and on either source.
        requires: [],
      },
    })
      .slice(0, 1)
      // Rule 40: only the waves are lit; the graph is covered until its own
      // card explains it.
      .map((c) => ({ ...c, anchor: 'phase.wave' as const, hide: ['phase.graph' as const] })),
    // A new fact gets its own card (rule 64): the two lines, by color.
    {
      id: 'lr',
      anchor: 'phase.out',
      hide: ['phase.graph'],
      title: 'L AND R',
      line: 'At OUT, L is the amber line and R is the blue line. Each line is the sound’s wave, rising and falling. When they match, they draw as one line, amber with blue inside. A change to R pulls them apart.',
      // "pulls the blue line away": in MONO (L+R) both lines are the sum.
      requires: [PHASE_NEEDS.apart],
    },
    {
      id: 'graph',
      anchor: 'phase.graph',
      title: 'THE GRAPH',
      line: 'The graph shows what happens when L and R are added into one. That is called MONO (L+R). A single speaker plays a stereo sound that way. Adding can cancel parts of the sound. The graph shows which.',
      requires: [],
    },
    {
      id: 'scale',
      anchor: 'phase.graph',
      title: 'HOW TO READ IT',
      line: 'A frequency is how fast a sound vibrates, in Hz (hertz). Low, deep ones start at 0 Hz. High, bright ones go up to 4k (4,000 Hz). The line shows how much of each is kept. 100% is all of it. 0% is none.',
      requires: [],
    },
    {
      id: 'tone',
      anchor: ['phase.tone', 'phase.reading'],
      title: 'THE DOT',
      line: 'The sound going in, the SOURCE, is SINE 440 Hz. It is a smooth wave with one frequency, 440 Hz. The white dot marks it on the graph. The reading that starts with 440 Hz says how much of it is kept.',
      requires: [PHASE_NEEDS.sine],
    },
    ...tourWith({
      readouts: {
        line: 'The readouts show FLIP R, DELAY R and LISTEN. They tell you if R is flipped upside down, how late R arrives, and if L and R are added into one. Long-press one for its lesson.',
        introduces: ['bezel:flipr', 'bezel:delayr', 'bezel:listen'],
        // About the readouts, true whatever the settings: assumes nothing.
        requires: [],
      },
    }).slice(1),
    // ONE card for DELAY R (Delay's "TIME twice" lesson): the key and its own
    // slider are one control, already on the slider when the page opens.
    {
      id: 'delayr',
      anchor: ['lane:delayr', 'key:delayr', 'bezel:delayr', 'phase.out'],
      title: 'DELAY R',
      line: 'DELAY R makes R arrive later than L, by 0 to 10 ms (milliseconds). A millisecond is a thousandth of a second. Drag the slider, or tap − or +. At OUT, the blue R slides sideways, away from the amber L.',
      introduces: ['lane:delayr', 'key:delayr'],
      tapTargets: ['lane:delayr'],
      requires: [PHASE_NEEDS.apart],
    },
    // A new fact gets its own card (rule 64): what a delay does to the graph.
    {
      id: 'gaps',
      anchor: 'phase.graph',
      title: 'THE GAPS',
      line: 'A delay makes gaps in the graph. At a gap the line dips to 0%. That frequency is gone when L and R are added. The gaps are evenly spaced, like a comb’s teeth. A longer delay puts them closer together.',
      requires: [PHASE_NEEDS.delayed],
    },
    controlCard(
      'flipr',
      'key:flipr',
      'FLIP R',
      'Tap FLIP R. A row of settings opens. Pick NORMAL or FLIPPED Ø. FLIPPED Ø turns R upside down, so its wave goes down where it went up. This is a polarity flip. At OUT, only the blue R flips over.',
      ['bezel:flipr', 'phase.out'],
      ['key:flipr'],
      [PHASE_NEEDS.apart],
    ),
    controlCard(
      'listen',
      'key:listen',
      'LISTEN',
      'Tap LISTEN. A row of settings opens. Pick STEREO or MONO (L+R). MONO (L+R) adds L and R into one, as a single speaker plays them. OUT then draws one line, named L+R ADDED.',
      ['bezel:listen', 'phase.out'],
      ['key:listen'],
      [],
    ),
    controlCard(
      'src',
      'key:src',
      'SOURCE',
      'Tap SOURCE. A row of settings opens. Pick SINE 440 Hz or PINK NOISE (a steady hiss). The sound at IN changes to the one you pick, the same in L and R.',
      ['phase.in'],
      ['key:src'],
      [],
    ),
    // A new fact gets its own card (rule 64): what PINK NOISE does to the two
    // drawings. "The dot is gone" is only seen on PINK NOISE (the SOURCE card
    // lets the learner leave SINE on), so it asks for it.
    {
      id: 'noise',
      anchor: ['phase.in', 'phase.graph'],
      title: 'PINK NOISE',
      line: 'PINK NOISE has every frequency at once. The graph fills in under its line, and the dot is gone, since noise has no single frequency. The waves at IN and OUT turn jagged. They are many waves added up.',
      requires: [PHASE_NEEDS.pink],
    },
    controlCard(
      'play',
      'play',
      'PLAY',
      'Tap the play button at the top to hear the sound, and tap it again to stop. The display is a model. It is worked out from the settings, not measured, so it moves with the sound on or off.',
      ['phase.in', 'phase.out'],
      ['play'],
      [],
    ),
  ],
  // One wiring entry per guided step, in content.ts order. No step needs
  // sound: each NOTICE reads the display (the MODEL), playing or stopped.
  steps: stepsWith('phase', [
    // 1 · "Tap SOURCE if its settings are closed, and pick SINE 440 Hz. Then
    // tap the play button at the top to play it." The NOTICE (the amber L and
    // the blue R as one line at OUT, the graph flat at 100%) needs LISTEN on
    // STEREO (the tour's LISTEN card invites MONO, where OUT draws the sum,
    // named L+R ADDED: seen on the walk of 2026-12-05), FLIP R on NORMAL and
    // DELAY R at 0 ms: kept (asked only while off, "First, …") and part of
    // the done rule; step 2 switches LISTEN and flips R and step 3 delays it,
    // so none can be a requirement.
    {
      id: 'phase.play',
      doneLine: 'You picked SINE 440 Hz and pressed play.',
      done: { all: [{ state: 'source', eq: 'sine' }, { state: 'playing' }, IN_STEREO, R_NORMAL, NO_DELAY] },
      keep: [KEEP.stereo, KEEP.normal, KEEP.noDelay],
      // The source is the DO's own pick; the rest is kept.
      requires: [],
      tapTargets: ['key:listen', 'chip:listen', 'key:flipr', 'chip:flipr', 'lane:delayr', 'key:src', 'chip:src', 'play'],
      anchor: ['key:src', 'play', 'phase.in', 'phase.out'],
      noticeAnchor: ['phase.out', 'phase.graph'],
    },
    // 2 · "Tap FLIP R if its settings are closed, and pick FLIPPED Ø. Watch
    // what the graph does. Then tap LISTEN and pick MONO (L+R)." The flat line (and its
    // SILENCE label) needs DELAY R at 0 ms: kept, since step 3 sets 1.1 ms. A
    // plain `all`, not a seq: a seq advances one rule per change, so flipping
    // R while LISTEN already reads MONO would wait for a further change; the
    // NOTICE describes the end state either way.
    {
      id: 'phase.flip',
      doneLine: 'You flipped R and switched LISTEN to MONO (L+R).',
      done: { all: [NO_DELAY, R_FLIPPED, IN_MONO] },
      keep: [KEEP.noDelay],
      requires: [],
      tapTargets: ['lane:delayr', 'key:flipr', 'chip:flipr', 'key:listen', 'chip:listen'],
      anchor: ['key:flipr', 'bezel:flipr', 'key:listen', 'bezel:listen', 'phase.out', 'phase.graph'],
      noticeAnchor: ['phase.out', 'phase.graph'],
    },
    // 3 · "Tap FLIP R if its settings are closed, and pick NORMAL. Then drag
    // the DELAY R slider, or tap − or +, until DELAY R reads 1.1 ms." MONO
    // (L+R) is kept. The dot, "440 Hz: 5% KEPT" and the nearly flat line need
    // SINE 440 Hz (step 4
    // keeps it): the line is |cos(π·440·τ)| = 5% high.
    {
      id: 'phase.delay',
      doneLine: 'You set FLIP R to NORMAL and DELAY R to 1.1 ms.',
      done: { all: [IN_MONO, R_NORMAL, DELAY_11] },
      keep: [KEEP.mono],
      requires: [PHASE_NEEDS.sine],
      tapTargets: ['key:listen', 'chip:listen', 'key:flipr', 'chip:flipr', 'lane:delayr'],
      anchor: ['key:flipr', 'bezel:flipr', 'lane:delayr', 'bezel:delayr', 'phase.out', 'phase.graph'],
      noticeAnchor: ['phase.out', 'phase.tone', 'phase.reading'],
    },
    // 4 · "Tap FLIP R if its settings are closed, and pick FLIPPED Ø."
    // Everything else stays where step 3 left it: kept (step 5 changes the
    // source and switches FLIP R).
    {
      id: 'phase.undo',
      doneLine: 'You flipped R with the 1.1 ms delay still on.',
      done: { all: [IN_MONO, DELAY_11, { state: 'source', eq: 'sine' }, R_FLIPPED] },
      keep: [KEEP.mono, KEEP.delay11, KEEP.sine],
      requires: [],
      tapTargets: ['key:listen', 'chip:listen', 'lane:delayr', 'key:src', 'chip:src', 'key:flipr', 'chip:flipr'],
      anchor: ['key:flipr', 'bezel:flipr', 'phase.out', 'phase.graph'],
      noticeAnchor: ['phase.out', 'phase.graph', 'phase.reading'],
    },
    // 5 · "Tap SOURCE if its settings are closed, and pick PINK NOISE. Then
    // tap FLIP R and pick NORMAL, then FLIPPED Ø." It starts FLIPPED from
    // step 4: NORMAL, then FLIPPED Ø, counted only on PINK NOISE in MONO at
    // 1.1 ms. Seen on the graph and on OUT, so no sound is needed (version 1
    // was a NEEDS SOUND step).
    {
      id: 'phase.noise',
      doneLine: 'You picked PINK NOISE and switched FLIP R both ways.',
      done: { all: [IN_MONO, DELAY_11, { state: 'source', eq: 'pink' }, { seq: [R_NORMAL, R_FLIPPED] }] },
      keep: [KEEP.mono, KEEP.delay11],
      // Step 6 changes neither the source nor LISTEN: both stay judged.
      requires: [PHASE_NEEDS.pink, PHASE_NEEDS.mono],
      tapTargets: ['key:listen', 'chip:listen', 'lane:delayr', 'key:src', 'chip:src', 'key:flipr', 'chip:flipr'],
      anchor: ['key:src', 'phase.in', 'key:flipr', 'bezel:flipr', 'phase.out', 'phase.graph'],
      noticeAnchor: ['phase.out', 'phase.graph'],
    },
    // 6 · "Tap FLIP R if its settings are closed, and pick NORMAL. Then
    // double-tap the DELAY R slider to set it back to 0 ms."
    {
      id: 'phase.clear',
      doneLine: 'You set FLIP R to NORMAL and DELAY R to 0 ms.',
      done: { all: [R_NORMAL, NO_DELAY] },
      requires: [PHASE_NEEDS.pink, PHASE_NEEDS.mono],
      tapTargets: ['key:flipr', 'chip:flipr', 'lane:delayr'],
      anchor: ['key:flipr', 'bezel:flipr', 'lane:delayr', 'bezel:delayr', 'phase.out', 'phase.graph'],
      noticeAnchor: ['phase.in', 'phase.out', 'phase.graph'],
    },
  ]),
  freePlay: 'You’ve tried every control. Play freely.',
  endNext: 'Next: the CHECK tab has four questions on what you learned.',
  // ▶ and the source have keys of their own.
  paramControls: { source: 'src', playing: 'play' },
  labels: { delayr: 'DELAY R', flipr: 'FLIP R', listen: 'LISTEN', src: 'SOURCE' },
  introduces: ['display', 'bezel:flipr', 'bezel:delayr', 'bezel:listen', 'lane:delayr', 'key:delayr', 'key:flipr', 'key:listen', 'key:src', 'play'],
};
