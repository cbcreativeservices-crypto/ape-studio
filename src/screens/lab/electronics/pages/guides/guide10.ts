/**
 * Electronics Workbench Lab: Lesson 10's guide, beyond the words in data/lesson10.ts (`tour`, `walkthrough`): where
 * its named spots are on the bench page, the finish (kit/guideFinish.ts) and the page's "explain this screen" guide.
 * Builder BENCH-C1 (TAG BENCHC1), 2026-12-14. Pure data: no React, the node tests import it.
 *
 * KEPT SETTINGS (each NOTICE reads a value an earlier step left; the kept rules join each step's done rule,
 * kit/guideFinish.ts withKeptRules):
 *   power_on              INDUCTOR, SOURCE AC, FREQ 1 kHz        (NOTICE: 62.83 Ω and 15.92 mA at 1 kHz)
 *   freq_100              INDUCTOR, SOURCE AC, POWER ON          (NOTICE: 6.283 Ω and 159.2 mA)
 *   part_transformer      POWER OFF (PART is refused while POWER is ON; NOTICE: "POWER is OFF"); REQUIRES LOAD
 *                         600 Ω (NOTICE: a 600 Ω load on the secondary; LOAD opens only once TRANSFORMER is in)
 *   power_on_transformer  TRANSFORMER, LOAD 600 Ω, SOURCE AC     (NOTICE: the 600 Ω numbers)
 *   source_dc             TRANSFORMER, POWER ON                  (NOTICE: SEC 0 V after the pulse, the limit)
 * SOURCE comes before FREQ in a list: FREQ is locked on STEADY DC. PART and LOAD hints say "with POWER OFF": both
 * are refused while POWER is ON.
 *
 * TRY THIS numbers are model10's (test/electronicsBenchC1Pass2_20261214 pins each one).
 */
import type { Requirement } from '../../../../../features/lab/walkthrough/types';
import type { GuideFinish } from '../../../kit/guideFinish';
import type { EwGuide } from '../ewWalk';

/** pages/electronicsGuides.ts EW_END_NEXT and EW_FREE_PLAY, word for word (the test pins the match); copied, not
 *  imported, to keep the import graph free of a cycle once the lead registers GUIDE_10. */
const END_NEXT = 'Next: the QUICK CHECKS have three questions on what you learned.';
const FREE_PLAY = 'You’ve done every guided step. Now try anything you like on this page.';

const K = {
  off: { rule: { param: 'power', eq: 'off' }, hint: 'First, tap POWER and pick OFF.' },
  on: { rule: { param: 'power', eq: 'on' }, hint: 'First, tap POWER and pick ON.' },
  inductor: { rule: { param: 'part', eq: 'inductor' }, hint: 'First, with POWER OFF, tap PART and pick INDUCTOR.' },
  transformer: { rule: { param: 'part', eq: 'transformer' }, hint: 'First, with POWER OFF, tap PART and pick TRANSFORMER.' },
  ac: { rule: { param: 'source', eq: 'ac' }, hint: 'First, tap SOURCE and pick AC.' },
  khz1: { rule: { param: 'freq', eq: 'khz1' }, hint: 'First, tap FREQ and pick 1 kHz (kilohertz).' },
  r600: { rule: { param: 'load', eq: 'r600' }, hint: 'First, with POWER OFF, tap LOAD and pick 600 Ω.' },
} as const;

/** The part_transformer NOTICE names the 600 Ω load: LOAD opens only once TRANSFORMER is in, so it is a requirement
 *  (shown after the DO), not a kept setting (asked for before it). */
const LOAD_600: Requirement = {
  rule: { param: 'load', eq: 'r600' },
  restore: 'To see the 600 Ω (ohms) load, tap LOAD and pick 600 Ω.',
  tap: ['key:load'],
};

const FINISH_10: GuideFinish = {
  walkIntro: {
    learn: 'How a coil opposes a changing current, and how a transformer trades voltage for current.',
    next: 'You’ll change the frequency, swap in a transformer, then try a steady supply.',
  },
  abbreviations: {
    V: 'volt',
    AC: 'alternating current',
    mH: 'millihenry',
    PRI: 'primary',
    SEC: 'secondary',
    RL: 'load resistance',
    RMS: 'root mean square',
    'Z IN': 'input impedance',
    Ω: 'ohms',
    DC: 'direct current',
    kHz: 'kilohertz',
    I: 'current',
    mA: 'milliamps',
    Hz: 'hertz',
    µA: 'microamps',
    mV: 'millivolts',
    kΩ: 'kilohms',
    µW: 'microwatts',
  },
  endNext: END_NEXT,
  freePlay: FREE_PLAY,
  steps: {
    power_on: { doneLine: 'You set POWER to ON.', keep: [K.inductor, K.ac, K.khz1] },
    freq_100: { doneLine: 'You set FREQ to 100 Hz.', keep: [K.inductor, K.ac, K.on] },
    part_transformer: { doneLine: 'You picked TRANSFORMER on PART.', keep: [K.off], requires: [LOAD_600] },
    power_on_transformer: { doneLine: 'You set POWER to ON.', keep: [K.transformer, K.r600, K.ac] },
    source_dc: { doneLine: 'You picked STEADY DC on SOURCE.', keep: [K.transformer, K.on] },
  },
};

export const GUIDE_10: EwGuide = {
  num: 10,
  map: {
    dock: { power: 'keys', part: 'keys', freq: 'keys', source: 'keys', load: 'keys' },
    titles: {
      t_drawing: 'THE CIRCUIT',
      t_key: 'THE KEY',
      t_readouts: 'THE READOUTS',
      t_load: 'LOAD AND SOURCE',
    },
    taps: {
      t_load: ['ew.10.load', 'ew.10.source'],
      power_on: ['ew.10.power'],
      freq_100: ['ew.10.freq'],
      part_transformer: ['ew.10.part'],
      power_on_transformer: ['ew.10.power'],
      source_dc: ['ew.10.source'],
    },
  },
  finish: FINISH_10,
  screen: {
    intro: {
      learning: 'How an inductor’s opposition grows with frequency, and how a 2 to 1 transformer halves the voltage, doubles the current and passes no steady DC.',
      start: 'Tap POWER and pick ON: at 1 kHz REACTANCE reads 62.83 Ω and I reads 15.92 mA. Then tap FREQ and pick 100 Hz.',
    },
    seeing: [
      'The circuit: the 1 V source, AC or STEADY DC, feeding the 10 mH inductor or the 2:1 transformer with its load RL.',
      'The transformer’s two sides share no wire; REF marks the primary side’s 0 V. With TRANSFORMER, a small scope shows the secondary voltage over time.',
      'The readouts: REACTANCE and I for the inductor; PRI, SEC and Z IN for the transformer.',
    ],
    control: [
      'POWER: OFF or ON. PART: INDUCTOR or TRANSFORMER, changed only with POWER OFF.',
      'FREQ: 100 Hz or 1 kHz, for SOURCE AC only. SOURCE: AC or STEADY DC.',
      'LOAD: OPEN or 600 Ω on the secondary, with PART TRANSFORMER and POWER OFF.',
    ],
    changes: [
      'A coil opposes change: REACTANCE grows with frequency, so I falls as FREQ rises.',
      'A 2:1 transformer halves the voltage and doubles the current; power in equals power out.',
      'On STEADY DC the current stops changing after switch-on, so SEC reads 0 V. The source’s current limit holds the primary current, and this ideal bench shows no reading for PRI.',
    ],
    teaches: [
      'An inductor’s reactance is 2π × frequency × inductance.',
      'A transformer joins its two sides only through the changing magnetic field in its core.',
      'The load seen from the primary is the turns ratio squared times the load: 4 × 600 Ω = 2.4 kΩ.',
    ],
    tryThis: [
      'PART INDUCTOR, POWER ON: at 1 kHz REACTANCE reads 62.83 Ω and I reads 15.92 mA; at 100 Hz they read 6.283 Ω and 159.2 mA.',
      'PART TRANSFORMER, POWER ON, LOAD 600 Ω: PRI reads 1 V and 416.7 µA, SEC reads 500 mV and 833.3 µA, and Z IN reads 2.4 kΩ.',
      'With LOAD OPEN, SEC still reads 500 mV but no current flows, and Z IN shows no reading.',
    ],
  },
};
