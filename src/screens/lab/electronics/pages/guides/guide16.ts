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
    view_regulator: ['ew.16.view'],
    load_100: ['ew.16.load'],
    volts_6: ['ew.16.volts'],
  },
};

/** The settings a step's NOTICE relies on (data/lesson16.ts KEEP lines), each with its "First, …" hint. */
const K = {
  on: { rule: { param: 'power', eq: 'on' }, hint: 'First, tap POWER and pick ON.' },
  ripple: { rule: { param: 'view', eq: 'ripple' }, hint: 'First, tap VIEW and pick RIPPLE.' },
  regulator: { rule: { param: 'view', eq: 'regulator' }, hint: 'First, tap VIEW and pick REGULATOR.' },
  load10: { rule: { param: 'load', eq: '10_ma' }, hint: 'First, tap LOAD and pick 10 mA (milliamps).' },
  line50: { rule: { param: 'line', eq: '50_hz' }, hint: 'First, with VIEW on RIPPLE, tap LINE and pick 50 Hz.' },
  line60: { rule: { param: 'line', eq: '60_hz' }, hint: 'First, with VIEW on RIPPLE, tap LINE and pick 60 Hz.' },
  faultNone: { rule: { param: 'fault', eq: 'none' }, hint: 'First, with POWER OFF and VIEW on RIPPLE, tap FAULT and pick NONE.' },
  volts9: { rule: { param: 'volts', eq: '9_v' }, hint: 'First, with VIEW on REGULATOR, tap VOLTS and pick 9 V.' },
} as const;

const FINISH: GuideFinish = {
  walkIntro: {
    learn: 'What sets a power supply’s ripple, and why a regulator turns spare voltage into heat.',
    next: 'You’ll read the ripple on a scope, wear the capacitor down, then load a regulator.',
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
  freePlay: 'You’ve done every guided step. Try anything on this page freely.',
  steps: {
    power_on: { doneLine: 'You set POWER to ON.', keep: [K.ripple, K.load10, K.line50, K.faultNone] },
    line_60: { doneLine: 'You set LINE to 60 Hz.', keep: [K.on, K.ripple, K.load10, K.faultNone] },
    weak_cap: { doneLine: 'You set FAULT to WEAK CAPACITOR.', keep: [K.on, K.ripple, K.load10, K.line60] },
    view_regulator: { doneLine: 'You set VIEW to REGULATOR.', keep: [K.on, K.volts9, K.load10] },
    load_100: { doneLine: 'You set LOAD to 100 mA.', keep: [K.on, K.regulator, K.volts9] },
    volts_6: { doneLine: 'You set VOLTS to 6 V.', keep: [K.on, K.regulator] },
  },
};

const SCREEN: ScreenGuide = {
  intro: {
    learning: 'How a reservoir capacitor smooths a rectified supply, what sets the ripple left on it, and why a regulator turns spare voltage into heat.',
    start: 'Tap POWER and pick ON, then watch the sawtooth on the scope and the P-P readout. Change LINE and LOAD and see how the ripple moves.',
  },
  seeing: [
    'RIPPLE view: RECT feeds the + rail, the reservoir capacitor C1 and the LOAD, with REF on the return. The scope probe CH1 touches the rail and its CLIP the return.',
    'Under the drawing, the scope hides the steady DC and shows only the rail’s ripple. Its caption gives the ripple peak to peak and how often it repeats.',
    'REGULATOR view: the bench SUPPLY feeds REG, and REG feeds the LOAD. The rails show their volts, and with POWER ON the heat mark shows the heat REG makes.',
    'The readouts: P-P, FREQ and LOAD in RIPPLE; IN, OUT, HEAT and LOAD in REGULATOR.',
  ],
  control: [
    'POWER turns the supply on and off. VIEW switches between RIPPLE and REGULATOR.',
    'LOAD sets the current the load draws, 10 mA or 100 mA, in either view.',
    'In RIPPLE, LINE picks 50 Hz or 60 Hz wall power and FAULT puts in a worn capacitor. Taking it out again needs POWER OFF first.',
    'In REGULATOR, VOLTS sets the bench supply to 9 V or 6 V.',
  ],
  changes: [
    'With LOAD at 10 mA the ripple reads 100 mV at LINE 50 Hz and 83.33 mV at LINE 60 Hz: faster recharges leave less time to sag.',
    'More LOAD current or a smaller capacitor makes more ripple. A large figure is marked ROUGH, and WEAK CAPACITOR feeding 100 mA shows no number at all.',
    'In REGULATOR, HEAT is the spare voltage times the LOAD current. At VOLTS 6 V the output falls below 5 V: dropout.',
  ],
  teaches: [
    'Ripple is about load current ÷ (ripple frequency × capacitance).',
    'A full-wave rectifier recharges twice in each wall-power cycle, so the ripple repeats at twice the LINE frequency.',
    'A linear regulator turns its spare voltage into heat, and it needs room above its output to keep the output steady.',
  ],
  tryThis: [
    'With POWER ON and LOAD at 10 mA, switch LINE between 50 Hz and 60 Hz and read P-P: 100 mV, then 83.33 mV.',
    'With LINE at 60 Hz, set FAULT to WEAK CAPACITOR: P-P reads 833.3 mV, marked ROUGH.',
    'In REGULATOR with VOLTS at 9 V, switch LOAD from 10 mA to 100 mA: HEAT goes from 40 mW to 400 mW.',
    'Set VOLTS to 6 V with LOAD at 10 mA: OUT falls to 4 V and HEAT reads 20 mW.',
  ],
};

export const GUIDE_16: EwGuide = { num: 16, map: MAP, finish: FINISH, screen: SCREEN };
