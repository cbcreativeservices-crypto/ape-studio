/**
 * Electronics Workbench Lab: Lesson 11's guide, beyond the words in data/lesson11.ts (`tour`, `walkthrough`): where
 * its named spots are on the bench page, the finish (kit/guideFinish.ts) and the page's "explain this screen" guide.
 * Builder BENCH-C2 (TAG BENCHC2), 2026-12-14. Pure data: no React, the node tests import it.
 *
 * THE PAGE (pages/BenchLessonPage.tsx, benches/lesson11.tsx): the dock is TYPE · FREQ (a slider) · R · C · LOAD ·
 * VIEW, no POWER and no locks. It reports `{ type, freq, r, c, load, view, state, refused, picks }`; `freq` is the
 * slider's value after settle11 (the stop at the cutoff lands on 1592 exactly, the ends on 20 and 20000).
 *
 * KEPT SETTINGS: every NOTICE quotes numbers that hold only for R 1 kΩ, C 100 nF, and (all but the last step)
 * LOAD OPEN, so every step keeps those; a broken keep shows its "First, …" line, and the kept rules join each step's
 * done rule (kit/guideFinish.ts withKeptRules). Beyond them:
 *   freq_cutoff     TYPE HIGH-PASS (NOTICE: +45.0°, "on this HIGH-PASS")
 *   type_low_pass   FREQ at the 1.592 kHz stop (NOTICE: "At 1.592 kHz")
 *   view_waves      TYPE LOW-PASS, FREQ at the stop (NOTICE: 0.7071 and −45.0°)
 *   freq_20k        TYPE LOW-PASS
 *   freq_20         TYPE LOW-PASS
 *   load_10k        TYPE LOW-PASS, FREQ 20 Hz (NOTICE: LEVEL −0.83 dB is the pass band, read at 20 Hz), and VIEW
 *                   CIRCUIT (FX4, CG-3-004: the NOTICE says RL now sits across OUT, so the load is seen going in)
 * VIEW is kept nowhere else: LEVEL, PHASE and CUTOFF read the same in both views.
 *
 * TRY THIS numbers are model11's (test/electronicsBenchC2Pass2_20261214 pins each one).
 */
import type { GuideFinish } from '../../../kit/guideFinish';
import type { EwGuide } from '../ewWalk';

/** pages/electronicsGuides.ts EW_END_NEXT and EW_FREE_PLAY, word for word (the test pins the match). Copied, not
 *  imported: electronicsGuides.ts imports this file once the lead registers GUIDE_11, and an import back would be a
 *  cycle that leaves both strings undefined while this module runs. */
const END_NEXT = 'Next: the QUICK CHECKS have three questions on what you learned.';
const FREE_PLAY = 'You’ve done every guided step. Now try anything you like on this page.';

const K = {
  hp: { rule: { param: 'type', eq: 'high_pass' }, hint: 'First, tap TYPE and pick HIGH-PASS.' },
  lp: { rule: { param: 'type', eq: 'low_pass' }, hint: 'First, tap TYPE and pick LOW-PASS.' },
  stop: { rule: { param: 'freq', eq: 1592 }, hint: 'First, drag the FREQ slider to its stop at 1.592 kHz.' },
  f20: { rule: { param: 'freq', eq: 20 }, hint: 'First, drag the FREQ slider to 20 Hz.' },
  r1k: { rule: { param: 'r', eq: 'r1k' }, hint: 'First, tap R and pick 1 kΩ.' },
  c100n: { rule: { param: 'c', eq: 'c100n' }, hint: 'First, tap C and pick 100 nF.' },
  open: { rule: { param: 'load', eq: 'open' }, hint: 'First, tap LOAD and pick OPEN.' },
  circuit: { rule: { param: 'view', eq: 'circuit' }, hint: 'First, tap VIEW and pick CIRCUIT.' },
} as const;

const FINISH_11: GuideFinish = {
  walkIntro: {
    learn: 'How one resistor and one capacitor make a filter, and what sets its cutoff frequency.',
    next: 'You’ll sweep the frequency, change which part the output is taken across, and add a load.',
  },
  abbreviations: {
    dB: 'decibel',
    Hz: 'hertz',
    kHz: 'kilohertz',
    R: 'resistor',
    C: 'capacitor',
    RL: 'load resistor',
    REF: 'reference',
    CH1: 'channel',
    CH2: 'channel',
    kΩ: 'kilohm',
    nF: 'nanofarad',
    Ω: 'ohm',
  },
  endNext: END_NEXT,
  freePlay: FREE_PLAY,
  steps: {
    freq_cutoff: { doneLine: 'You set FREQ to its stop at 1.592 kHz.', keep: [K.hp, K.r1k, K.c100n, K.open] },
    type_low_pass: { doneLine: 'You set TYPE to LOW-PASS.', keep: [K.stop, K.r1k, K.c100n, K.open] },
    view_waves: { doneLine: 'You set VIEW to WAVES.', keep: [K.lp, K.stop, K.r1k, K.c100n, K.open] },
    freq_20k: { doneLine: 'You set FREQ to 20 kHz.', keep: [K.lp, K.r1k, K.c100n, K.open] },
    freq_20: { doneLine: 'You set FREQ to 20 Hz.', keep: [K.lp, K.r1k, K.c100n, K.open] },
    load_10k: { doneLine: 'You set LOAD to 10 kΩ.', keep: [K.lp, K.f20, K.r1k, K.c100n, K.circuit] },
  },
};

export const GUIDE_11: EwGuide = {
  num: 11,
  map: {
    dock: { type: 'keys', freq: 'slider', r: 'keys', c: 'keys', load: 'keys', view: 'keys' },
    titles: {
      t_drawing: 'THE FILTER AND ITS GRAPH',
      t_key: 'THE KEY',
      t_readouts: 'CUTOFF, LEVEL AND PHASE',
      t_parts: 'R AND C',
    },
    taps: {
      t_parts: ['ew.11.r', 'ew.11.c'],
      freq_cutoff: ['ew.11.freq'],
      type_low_pass: ['ew.11.type'],
      view_waves: ['ew.11.view'],
      freq_20k: ['ew.11.freq'],
      freq_20: ['ew.11.freq'],
      load_10k: ['ew.11.load'],
    },
  },
  finish: FINISH_11,
  screen: {
    intro: {
      learning: 'How one resistor and one capacitor make a low-pass or a high-pass filter, what sets the cutoff, and how a load changes the response.',
      start: 'Drag FREQ to its stop at 1.592 kHz: LEVEL reads −3.01 dB and PHASE +45.0°. Then tap TYPE and pick LOW-PASS, and tap VIEW and pick WAVES to see both waves.',
    },
    seeing: [
      'VIEW CIRCUIT: the test signal, R and C in series, the OUT point and REF, plus the load RL when LOAD is 10 kΩ.',
      'VIEW WAVES: a scope in place of the circuit, with CH1 IN and CH2 OUT at FREQ.',
      'Under either view, the graph: the output level in dB from 20 Hz to 20 kHz, a dot at FREQ and a dashed line 3.01 dB below the pass-band level.',
      'The readouts: CUTOFF, LEVEL (the output against the input) and PHASE (how far the output’s wave runs ahead or behind).',
    ],
    control: [
      'TYPE: LOW-PASS takes the output across the capacitor, HIGH-PASS across the resistor.',
      'FREQ: 20 Hz to 20 kHz on a log scale, with a stop at the cutoff.',
      'R and C: 1 kΩ or 10 kΩ, 10 nF or 100 nF. LOAD: OPEN, or 10 kΩ across the output, like the input of the next device.',
      'VIEW: CIRCUIT or WAVES over the graph. It changes no reading.',
    ],
    changes: [
      'Moving FREQ moves the dot along the curve, and LEVEL and PHASE follow it.',
      'TYPE turns the curve around: the low-pass falls above the cutoff, the high-pass below it.',
      'R × C sets the cutoff: a bigger product moves it lower.',
      'LOAD 10 kΩ moves the cutoff up and, on LOW-PASS, lowers the pass-band level.',
    ],
    teaches: [
      'At the cutoff the output is 0.7071 of the input, 3.01 dB down, with a 45° phase shift.',
      'Far past the cutoff, on the side the filter holds back, the level falls about 6 dB per octave.',
      'Whatever a filter feeds becomes part of the filter.',
    ],
    tryThis: [
      'LOW-PASS at 20 kHz: LEVEL reads −22.01 dB. At 10 kHz it reads −16.07 dB.',
      'R 10 kΩ with C 10 nF: CUTOFF reads 1.592 kHz, the same as R 1 kΩ with C 100 nF.',
      'LOW-PASS with LOAD 10 kΩ: CUTOFF reads 1.751 kHz, and at 20 Hz LEVEL reads −0.83 dB.',
    ],
  },
};
