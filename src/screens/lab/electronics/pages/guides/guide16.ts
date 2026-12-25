/**
 * Electronics Workbench lab, Lesson 16 "DC power supplies and ripple": the
 * guide beyond its words (ewWalk.ts EwGuide). The WORDS (tour lines, each
 * step's DO / NOTICE / WHY) stay in data/lesson16.ts; this file holds where
 * the named spots are, the finish (kit/guideFinish.ts) and the page's
 * "explain this screen" guide. Pure data, no React: the node tests import it.
 * Builder BENCH-D2, pass 2, 2026-12-14.
 *
 * A SIMULATOR page (pages/BenchLessonPage.tsx): the page reports the dock's
 * settings plus `state` (the first state id), `refused` and `picks`. Each
 * step's done rule is the lesson's own target; the settings the step's NOTICE
 * relies on (the lesson header's KEEP lines) are kept rules, so a step taken
 * with an earlier setting left wrong shows its "First, …" hint and never
 * counts (kit/guideFinish.ts withKeptRules). FAULT back to NONE is the repair,
 * refused while POWER is ON, so its hint says POWER OFF first.
 *
 * `endNext` and `freePlay` are the same words as pages/electronicsGuides.ts
 * EW_END_NEXT and EW_FREE_PLAY, written out here because that file imports
 * this one (an import back would be a cycle); the tests pin them equal.
 */
import type { ScreenGuide } from '../../../../../features/lab/screenGuide/types';
import type { GuideFinish } from '../../../kit/guideFinish';
import type { EwGuide, EwWalkMap } from '../ewWalk';

const MAP: EwWalkMap = {
  dock: { power: 'keys', view: 'keys', load: 'keys', line: 'keys', fault: 'keys', volts: 'keys' },
  titles: {
    t_drawing: 'THE DRAWING',
    t_readouts: 'THE SCOPE AND READOUTS',
    t_ripple_keys: 'LOAD, LINE AND FAULT',
    t_regulator: 'VIEW, VOLTS AND POWER',
  },
  taps: {
    t_ripple_keys: ['ew.16.load', 'ew.16.line', 'ew.16.fault'],
    t_regulator: ['ew.16.view', 'ew.16.volts', 'ew.16.power'],
    power_on: ['ew.16.power'],
    line_60: ['ew.16.line'],
    weak_cap: ['ew.16.fault'],
    view_spectrum: ['ew.16.view'],
    view_regulator: ['ew.16.view'],
    load_100: ['ew.16.load'],
    volts_6: ['ew.16.volts'],
  },
};

/**
 * The settings a step's NOTICE relies on (data/lesson16.ts KEEP lines), each with its "First, …" hint. The shell prints
 * the broken ones in the step's keep order, live, and the learner does them top to bottom, so EVERY hint carries the
 * actions it needs (review WK2-C-16-01, FX6 round 4): LINE and FAULT are locked in the REGULATOR view and VOLTS
 * outside it, so their hints pick the VIEW first; FAULT back to NONE is refused with POWER ON, so its hint turns POWER
 * OFF first. The keep lists order VIEW, then FAULT, then POWER ON, then the rest (test/electronicsReviewFX6 walks
 * every hint from every bench state).
 */
const K = {
  on: { rule: { param: 'power', eq: 'on' }, hint: 'First, tap POWER and pick ON.' },
  ripple: { rule: { param: 'view', eq: 'ripple' }, hint: 'First, tap VIEW and pick RIPPLE.' },
  regulator: { rule: { param: 'view', eq: 'regulator' }, hint: 'First, tap VIEW and pick REGULATOR.' },
  load10: { rule: { param: 'load', eq: '10_ma' }, hint: 'First, tap LOAD and pick 10 mA (milliamps).' },
  // LINE and VOLTS hints name the VIEW pick only where the step keeps no VIEW of its own: where it does, its VIEW hint
  // prints first, and the same pick twice in one list was asked twice (round 5, WK3-C-16-01).
  line50: { rule: { param: 'line', eq: '50_hz' }, hint: 'First, tap LINE and pick 50 Hz.' },
  line60: { rule: { param: 'line', eq: '60_hz' }, hint: 'First, tap LINE and pick 60 Hz.' },
  line60View: { rule: { param: 'line', eq: '60_hz' }, hint: 'First, tap VIEW and pick RIPPLE, then tap LINE and pick 60 Hz.' },
  faultNone: { rule: { param: 'fault', eq: 'none' }, hint: 'First, tap POWER and pick OFF (setting FAULT back to NONE needs POWER OFF), then tap FAULT and pick NONE.' },
  volts9: { rule: { param: 'volts', eq: '9_v' }, hint: 'First, tap VOLTS and pick 9 V.' },
  volts9View: { rule: { param: 'volts', eq: '9_v' }, hint: 'First, tap VIEW and pick REGULATOR, then tap VOLTS and pick 9 V.' },
} as const;

const FINISH: GuideFinish = {
  walkIntro: {
    learn: 'What sets a power supply’s ripple, and why a regulator turns spare voltage into heat.',
    next: 'You’ll read the ripple on a scope, switch in a worn capacitor, read the same rail as a spectrum, then load a regulator.',
  },
  abbreviations: {
    DC: 'direct current',
    µF: 'microfarads',
    mV: 'millivolts',
    Hz: 'hertz',
    V: 'volts',
    mA: 'milliamps',
    mW: 'milliwatts',
  },
  endNext: 'Next: the QUICK CHECKS have three questions on what you learned.',
  freePlay: 'You’ve done every guided step. Now try anything you like on this page.',
  steps: {
    // The hints print in this order and must be doable in it from ANY bench state, including the end of the guide
    // (rounds 3 and 4, WK-C-16-04, WK2-C-16-01): VIEW first, then FAULT (which turns POWER OFF), then POWER ON.
    power_on: { doneLine: 'You set POWER to ON.', keep: [K.ripple, K.faultNone, K.load10, K.line50] },
    // No POWER ON inside the FAULT hint (round 5, WK3-C-16-01): once POWER is OFF the shell adds its own POWER ON line
    // right after it, and the two asked for POWER ON twice in a row. One tap is asked once.
    line_60: { doneLine: 'You set LINE to 60 Hz.', keep: [K.ripple, K.faultNone, K.on, K.load10] },
    // After ‹ BACK FAULT may already read WEAK CAPACITOR (its key then locked while POWER is ON), and the step counts
    // as soon as its kept settings hold, with no tap on FAULT: the done line says what is so, not who set it
    // (round 5, WK3-C-16-02).
    weak_cap: { doneLine: 'You have FAULT set to WEAK CAPACITOR.', keep: [K.ripple, K.on, K.load10, K.line60] },
    view_spectrum: { doneLine: 'You set VIEW to SPECTRUM.', keep: [K.on, K.line60View] },
    view_regulator: { doneLine: 'You set VIEW to REGULATOR.', keep: [K.on, K.volts9View, K.load10] },
    load_100: { doneLine: 'You set LOAD to 100 mA.', keep: [K.regulator, K.on, K.volts9] },
    volts_6: { doneLine: 'You set VOLTS to 6 V.', keep: [K.regulator, K.on] },
  },
};

const SCREEN: ScreenGuide = {
  intro: {
    learning: 'How a reservoir capacitor smooths a rectified supply, what sets the ripple left on it, and why a regulator turns spare voltage into heat.',
    start: 'Tap POWER and pick ON, then watch the sawtooth on the scope and the P-P readout. Change LINE and LOAD and see how the ripple moves.',
  },
  seeing: [
    'RIPPLE view: RECT feeds the + rail, the reservoir capacitor C1 and the LOAD, with REF on the return. The scope probe CH1 touches the rail, and its CLIP is on the return.',
    'Under the drawing, the scope hides the steady DC and shows only the rail’s ripple. Its caption gives the ripple peak to peak and how often it repeats; its note gives what the short formula predicts.',
    'SPECTRUM view: the same rail by frequency. Frequency runs across and level runs up; each line above the noise floor (the uneven background line below the middle of the plot) is one frequency on the rail.',
    'REGULATOR view: the bench SUPPLY feeds REG, and REG feeds the LOAD. The rails show their volts, and with POWER ON the heat mark shows the heat REG makes.',
    'The readouts: P-P, FREQ and LOAD in RIPPLE; PEAKS, FREQ and LOAD in SPECTRUM, where PEAKS counts the lines and gives the level of the largest one, and FREQ gives its frequency; IN, OUT, HEAT and LOAD in REGULATOR. With POWER OFF, LOAD reads 0 mA with its setting under it.',
  ],
  control: [
    'POWER turns the supply on and off. VIEW switches between RIPPLE, SPECTRUM and REGULATOR.',
    'LOAD sets the current the load draws, 10 mA or 100 mA, in every view.',
    'In RIPPLE and SPECTRUM, LINE picks 50 Hz or 60 Hz wall power and FAULT puts in a worn capacitor. Taking it out again needs POWER OFF first.',
    'In REGULATOR, VOLTS sets the bench supply to 9 V or 6 V.',
  ],
  changes: [
    'With LOAD at 10 mA the ripple reads 95.31 mV at LINE 50 Hz and 79.76 mV at LINE 60 Hz: at 60 Hz the capacitor recharges more often, so the rail has less time to sag.',
    'More LOAD current or a smaller capacitor makes more ripple. LOAD at 100 mA reads 854.5 mV at LINE 50 Hz, where the short formula predicts 1 V. WEAK CAPACITOR feeding 100 mA reads 5.646 V, with the scope at 1 V per division.',
    'In SPECTRUM the largest line stands at 100 Hz or 120 Hz, with smaller lines at its multiples. A larger ripple stands taller.',
    'In REGULATOR, HEAT is the spare voltage times the LOAD current. At VOLTS 6 V the output falls below 5 V: dropout.',
  ],
  teaches: [
    'The short formula predicts ripple as load current ÷ (ripple frequency × capacitance). It assumes an instant refill, so the scope always reads less: a little less while the ripple is small, 95.31 mV against 100 mV, and far less once the ripple is large.',
    'A full-wave rectifier recharges twice in each wall-power cycle, so the ripple repeats at twice the LINE frequency.',
    'A linear regulator turns its spare voltage into heat, and it needs room above its output to keep the output steady.',
  ],
  tryThis: [
    'With POWER ON and LOAD at 10 mA, switch LINE between 50 Hz and 60 Hz and read P-P: 95.31 mV, then 79.76 mV, a little under the short formula’s 100 mV and 83.33 mV.',
    'With LINE at 60 Hz, set FAULT to WEAK CAPACITOR: P-P reads 722.4 mV, and the note says the short formula predicts 833.3 mV.',
    'Then pick SPECTRUM under VIEW: PEAKS gives LARGEST 183.7 mV, at 120 Hz, against 18.72 mV with FAULT at NONE.',
    'In REGULATOR with VOLTS at 9 V, switch LOAD from 10 mA to 100 mA: HEAT goes from 40 mW to 400 mW.',
    'Set VOLTS to 6 V with LOAD at 10 mA: OUT falls to 4 V and HEAT reads 20 mW.',
  ],
};

export const GUIDE_16: EwGuide = { num: 16, map: MAP, finish: FINISH, screen: SCREEN };
