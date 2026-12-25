/**
 * Electronics Workbench Lab: Lesson 8's guide, beyond the words in data/lesson08.ts (`tour`, `walkthrough`): where
 * its named spots are on the bench page, the finish (kit/guideFinish.ts) and the page's "explain this screen" guide.
 * Builder BENCH-C1 (TAG BENCHC1), 2026-12-14. Pure data: no React, the node tests import it.
 *
 * KEPT SETTINGS (each NOTICE reads a value an earlier step left; the kept rules join each step's done rule,
 * kit/guideFinish.ts withKeptRules):
 *   wiper_half   WITH POT, SOURCE LOW, LOAD OPEN, TAPER LINEAR, FAULT NONE   (NOTICE: 500 mV, half the source)
 *   taper_log    WITH POT, WIPER 50 %, SOURCE LOW, LOAD OPEN, FAULT NONE     (NOTICE: about one tenth at 50 %)
 *   fault_dirty  WITH POT                                                    (FAULT is locked in DIRECT)
 *   dirty_spot   WITH POT, FAULT DIRTY WIPER                                 (NOTICE: no reading at 47 %, a dirty spot)
 *   view_direct  SOURCE LOW, LOAD OPEN                                       (NOTICE: 0 Ω, LOAD OPEN, 1 V)
 *   source_10k   DIRECT, LOAD OPEN                                           (NOTICE: still 1 V with LOAD OPEN)
 *   load_10k     DIRECT, SOURCE 10 kΩ                                        (NOTICE: 500 mV, matching)
 *   load_100k    DIRECT, SOURCE 10 kΩ                                        (NOTICE: 909.1 mV, bridging)
 * VIEW comes first in a list: TAPER and FAULT are locked in DIRECT.
 *
 * TRY THIS numbers are model08's (test/electronicsBenchC1Pass2_20261214 pins each one).
 */
import type { GuideFinish } from '../../../kit/guideFinish';
import type { EwGuide } from '../ewWalk';

/** pages/electronicsGuides.ts EW_END_NEXT and EW_FREE_PLAY, word for word (the test pins the match). Copied, not
 *  imported: electronicsGuides.ts imports this file once the lead registers GUIDE_08, and an import back would be a
 *  cycle that leaves both strings undefined while this module runs. */
const END_NEXT = 'Next: the QUICK CHECKS have three questions on what you learned.';
const FREE_PLAY = 'You’ve done every guided step. Now try anything you like on this page.';

const K = {
  pot: { rule: { param: 'view', eq: 'pot' }, hint: 'First, tap VIEW and pick WITH POT.' },
  direct: { rule: { param: 'view', eq: 'direct' }, hint: 'First, tap VIEW and pick DIRECT.' },
  low: { rule: { param: 'source', eq: 'low' }, hint: 'First, tap SOURCE and pick LOW.' },
  src10k: { rule: { param: 'source', eq: 'r10k' }, hint: 'First, tap SOURCE and pick 10 kΩ.' },
  open: { rule: { param: 'load', eq: 'open' }, hint: 'First, tap LOAD and pick OPEN.' },
  linear: { rule: { param: 'taper', eq: 'linear' }, hint: 'First, tap TAPER and pick LINEAR.' },
  none: { rule: { param: 'fault', eq: 'none' }, hint: 'First, tap FAULT and pick NONE.' },
  half: { rule: { param: 'wiper', eq: 50 }, hint: 'First, drag the WIPER slider to 50 %.' },
  dirty: { rule: { param: 'fault', eq: 'dirty_wiper' }, hint: 'First, tap FAULT and pick DIRTY WIPER.' },
  log: { rule: { param: 'taper', eq: 'log' }, hint: 'First, tap TAPER and pick LOG.' },
} as const;

const FINISH_08: GuideFinish = {
  walkIntro: {
    learn: 'How a volume control divides a voltage, and how a load changes what arrives.',
    next: 'You’ll turn the knob, try a fault, then wire the source straight to the load.',
  },
  abbreviations: {
    V: 'volt',
    dB: 'decibels',
    RMS: 'root mean square',
    RS: 'source resistance',
    RL: 'load resistance',
    kΩ: 'kilohms',
    mV: 'millivolts',
    Ω: 'ohms',
  },
  endNext: END_NEXT,
  freePlay: FREE_PLAY,
  steps: {
    wiper_half: { doneLine: 'You set WIPER to 50 %.', keep: [K.pot, K.low, K.open, K.linear, K.none] },
    taper_log: { doneLine: 'You picked LOG on TAPER.', keep: [K.pot, K.half, K.low, K.open, K.none] },
    // The NOTICE quotes OUT 100 mV at WIPER 50 % on the LOG track, so those settings are kept (WK6-A-8-01, 2026-12-15).
    fault_dirty: { doneLine: 'You picked DIRTY WIPER on FAULT.', keep: [K.pot, K.half, K.log, K.low, K.open] },
    // FX3 (EX-C-002): WIPER 47 % is inside a dirty spot (45.5 to 49.5 %), so the learner SEES the dropout
    dirty_spot: { doneLine: 'You set WIPER to 47 %.', keep: [K.pot, K.dirty] },
    view_direct: { doneLine: 'You picked DIRECT on VIEW.', keep: [K.low, K.open] },
    source_10k: { doneLine: 'You set SOURCE to 10 kΩ.', keep: [K.direct, K.open] },
    load_10k: { doneLine: 'You set LOAD to 10 kΩ.', keep: [K.direct, K.src10k] },
    load_100k: { doneLine: 'You set LOAD to 100 kΩ.', keep: [K.direct, K.src10k] },
  },
};

export const GUIDE_08: EwGuide = {
  num: 8,
  map: {
    dock: { view: 'keys', source: 'keys', load: 'keys', wiper: 'slider', taper: 'keys', fault: 'keys' },
    titles: {
      t_drawing: 'THE CIRCUIT AND THE TAPER GRAPH',
      t_key: 'THE KEY',
      t_readouts: 'OUT, RATIO AND LEVEL',
      t_pot_keys: 'WIPER, TAPER AND FAULT',
      t_circuit_keys: 'VIEW, SOURCE AND LOAD',
    },
    taps: {
      t_pot_keys: ['ew.08.wiper', 'ew.08.taper', 'ew.08.fault'],
      t_circuit_keys: ['ew.08.view', 'ew.08.source', 'ew.08.load'],
      wiper_half: ['ew.08.wiper'],
      taper_log: ['ew.08.taper'],
      fault_dirty: ['ew.08.fault'],
      dirty_spot: ['ew.08.wiper'],
      view_direct: ['ew.08.view'],
      source_10k: ['ew.08.source'],
      load_10k: ['ew.08.load'],
      load_100k: ['ew.08.load'],
    },
  },
  finish: FINISH_08,
  screen: {
    intro: {
      learning: 'How a potentiometer divides a voltage, why LINEAR and LOG tapers give different voltages at the same setting, and how a source’s own resistance and its load set what arrives.',
      start: 'Drag WIPER to 50 %: OUT reads 500 mV, half the 1 V source. Then tap TAPER and pick LOG: OUT drops to 100 mV.',
    },
    seeing: [
      'The circuit: the 1 V source with its own resistance RS, the potentiometer with its wiper arrow, the load RL and the OUT point.',
      'WITH POT, the taper graph below: LINEAR solid, LOG dashed, a dot at WIPER, and shaded bands where a dirty wiper loses contact.',
      'The readouts: OUT, RATIO and LEVEL. A wire with a gap means the wiper has lost contact.',
    ],
    control: [
      'VIEW: WITH POT, or DIRECT, the source wired straight to the load.',
      'SOURCE: the source’s own resistance, LOW (0 Ω) or 10 kΩ. LOAD: OPEN, 10 kΩ or 100 kΩ.',
      'WIPER: 0 to 100 % of the turn. TAPER: LINEAR or LOG. FAULT: NONE, OPEN WIPER or DIRTY WIPER.',
      'WIPER, TAPER and FAULT work only WITH POT; in DIRECT they are locked.',
    ],
    changes: [
      'The wiper splits the track into two parts that form a voltage divider. The higher you set WIPER, the more of the 1 V reaches OUT.',
      'On LOG, half the turn gives only a tenth of the voltage; on LINEAR, half.',
      'A load draws current through the source’s own resistance and the track, so OUT falls.',
      'OPEN WIPER with no load gives no reading; with a load fitted, OUT reads 0 V.',
    ],
    teaches: [
      'A potentiometer is a voltage divider that turns.',
      'A log taper spreads loudness more evenly across the knob, because our hearing judges loudness by ratios.',
      'Bridging, a load many times the source resistance, keeps nearly all the voltage. Matching, a load equal to the source resistance, loses half.',
    ],
    tryThis: [
      'WITH POT, LOAD OPEN, WIPER 50 %: OUT reads 500 mV. Set LOAD to 10 kΩ: OUT falls to 400 mV, because the load is now in parallel with the lower half of the track.',
      'DIRECT with SOURCE 10 kΩ: LOAD 10 kΩ reads 500 mV, LEVEL −6.02 dB; LOAD 100 kΩ reads 909.1 mV, LEVEL −0.83 dB.',
      'FAULT DIRTY WIPER on TAPER LINEAR: at WIPER 47 % OUT shows no reading; at 50 % it reads 500 mV again.',
    ],
  },
};
