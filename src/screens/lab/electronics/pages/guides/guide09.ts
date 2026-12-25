/**
 * Electronics Workbench Lab: Lesson 9's guide, beyond the words in data/lesson09.ts (`tour`, `walkthrough`): where
 * its named spots are on the bench page, the finish (kit/guideFinish.ts) and the page's "explain this screen" guide.
 * Builder BENCH-C1 (TAG BENCHC1), 2026-12-14. Pure data: no React, the node tests import it.
 *
 * KEPT SETTINGS (each NOTICE reads a value an earlier step left; the kept rules join each step's done rule,
 * kit/guideFinish.ts withKeptRules):
 *   part_reversed      POWER OFF                       (PART is refused while POWER is ON)
 *   power_on           PART 16 V RIGHT WAY, CHARGE, TIME 0 ms   (step 1 leaves the refused part fitted; POWER is
 *                                                       locked until PART is back; NOTICE: 0 V and 500 µA at 0 ms)
 *   time_one_tau/five  CHARGE, POWER ON                (NOTICE: the charging numbers)
 *   mode_discharge     PART 16 V RIGHT WAY, TIME 500 ms (NOTICE: 33.69 mV at 500 ms)
 *   discharge_one_tau  PART 16 V RIGHT WAY, DISCHARGE  (NOTICE: 1.839 V and −183.9 µA)
 *   coupling_short     POWER ON                        (NOTICE: the small scope's CH2 at 2.5 V DC)
 *   power_off_discharge DISCHARGE, TIME 100 ms         (NOTICE: still 1.839 V with POWER OFF; FX3 CG-2-024. Last, so
 *                                                       it leaves no POWER OFF for coupling_short to undo: FX3 CG2-A-05.
 *                                                       The scope stays, flat: POWER leaves the view as it is)
 * A PART hint never needs "with POWER OFF": while POWER is ON the fitted part is always 16 V RIGHT WAY.
 * The small scope shows once COUPLING CAP is used and stays through POWER (benches/lesson09Model.ts settle09), so
 * SHORT then POWER ON still shows the scope the coupling NOTICE reads.
 *
 * TRY THIS numbers are model09's (test/electronicsBenchC1Pass2_20261214 pins each one).
 */
import type { GuideFinish } from '../../../kit/guideFinish';
import type { EwGuide } from '../ewWalk';

/** pages/electronicsGuides.ts EW_END_NEXT and EW_FREE_PLAY, word for word (the test pins the match); copied, not
 *  imported, to keep the import graph free of a cycle once the lead registers GUIDE_09. */
const END_NEXT = 'Next: the QUICK CHECKS have three questions on what you learned.';
const FREE_PLAY = 'You’ve done every guided step. Now try anything you like on this page.';

const K = {
  off: { rule: { param: 'power', eq: 'off' }, hint: 'First, tap POWER and pick OFF.' },
  on: { rule: { param: 'power', eq: 'on' }, hint: 'First, tap POWER and pick ON.' },
  right: { rule: { param: 'part', eq: 'v16_right' }, hint: 'First, tap PART and pick 16 V RIGHT WAY.' },
  rightPowerOff: { rule: { param: 'part', eq: 'v16_right' }, hint: 'First, with POWER OFF, tap PART and pick 16 V RIGHT WAY.' },
  charge: { rule: { param: 'mode', eq: 'charge' }, hint: 'First, tap MODE and pick CHARGE.' },
  discharge: { rule: { param: 'mode', eq: 'discharge' }, hint: 'First, tap MODE and pick DISCHARGE.' },
  t0: { rule: { param: 'time', eq: 0 }, hint: 'First, drag the TIME slider to 0 ms (milliseconds).' },
  t500: { rule: { param: 'time', eq: 500 }, hint: 'First, drag the TIME slider to 500 ms.' },
  t100: { rule: { param: 'time', eq: 100 }, hint: 'First, drag the TIME slider to 100 ms.' },
} as const;

const FINISH_09: GuideFinish = {
  walkIntro: {
    learn: 'How a capacitor charges and discharges through a resistor, and how fast it does.',
    next: 'You’ll try a part the wrong way around, then follow the voltage and current over time.',
  },
  abbreviations: {
    V: 'volt',
    kΩ: 'kilohm',
    µF: 'microfarad',
    VC: 'capacitor voltage',
    I: 'current',
    τ: 'time constant',
    DC: 'direct current',
    ms: 'milliseconds',
    µA: 'microamps',
    mV: 'millivolts',
  },
  endNext: END_NEXT,
  freePlay: FREE_PLAY,
  steps: {
    part_reversed: { doneLine: 'You picked 16 V REVERSED on PART.', keep: [K.off] },
    power_on: { doneLine: 'You set POWER to ON.', keep: [K.right, K.charge, K.t0] },
    time_one_tau: { doneLine: 'You set TIME to 100 ms.', keep: [K.rightPowerOff, K.charge, K.on] },
    time_five_tau: { doneLine: 'You set TIME to 500 ms.', keep: [K.rightPowerOff, K.charge, K.on] },
    mode_discharge: { doneLine: 'You picked DISCHARGE on MODE.', keep: [K.right, K.t500] },
    discharge_one_tau: { doneLine: 'You set TIME back to 100 ms.', keep: [K.right, K.discharge] },
    coupling_short: { doneLine: 'You picked SHORT on COUPLING CAP.', keep: [K.rightPowerOff, K.on] },
    // FX3 (CG-2-024): the lesson's point, power-off does not empty the capacitor, shown on the bench; the last step
    // (CG2-A-05), so no later step has to turn POWER back on
    // The NOTICE quotes VC 1.839 V, the 16 V RIGHT WAY part's figure (sweep test, R37, 2026-12-15). PART is locked with
    // POWER ON, so the hint says to change it with POWER OFF.
    power_off_discharge: { doneLine: 'You set POWER to OFF.', keep: [K.rightPowerOff, K.discharge, K.t100] },
  },
};

export const GUIDE_09: EwGuide = {
  num: 9,
  map: {
    dock: { power: 'keys', mode: 'keys', time: 'slider', part: 'keys', coupling: 'keys' },
    titles: {
      t_drawing: 'THE CHARGING CIRCUIT',
      t_key: 'THE KEY',
      t_readouts: 'VC, I, DC AND SIGNAL',
      t_part: 'PART AND COUPLING CAP',
    },
    taps: {
      t_part: ['ew.09.part', 'ew.09.coupling'],
      part_reversed: ['ew.09.part'],
      power_on: ['ew.09.power'],
      time_one_tau: ['ew.09.time'],
      time_five_tau: ['ew.09.time'],
      mode_discharge: ['ew.09.mode'],
      discharge_one_tau: ['ew.09.time'],
      coupling_short: ['ew.09.coupling'],
      power_off_discharge: ['ew.09.power'],
    },
  },
  finish: FINISH_09,
  screen: {
    intro: {
      learning: 'How a capacitor charges and discharges through a resistor: fast at first, then slower, with one time constant, τ = R × C, setting the pace.',
      start: 'Tap POWER and pick ON: at TIME 0 ms VC reads 0 V and I reads 500 µA. Then drag TIME to 100 ms: VC reads 3.161 V.',
    },
    seeing: [
      'The circuit: the 5 V supply, the CHARGE and DISCHARGE switch contacts, the 10 kΩ resistor and the 10 µF polarized capacitor.',
      'Below it, the graph from 0 to 500 ms: VC solid, as % of 5 V; I dashed, as % of 500 µA; the band τ; and a dot at TIME. Once you use COUPLING CAP, a small scope with CH1 and CH2 takes the graph’s place.',
      'The readouts: VC, I, and DC and SIGNAL at the next stage’s input.',
    ],
    control: [
      'POWER: OFF or ON. MODE: CHARGE or DISCHARGE. TIME: 0 to 500 ms after the switch moves.',
      'PART: 16 V RIGHT WAY, 16 V REVERSED or 4 V RIGHT WAY, changed only with POWER OFF. The bench refuses the last two.',
      'COUPLING CAP: GOOD, OPEN or SHORT. A fault goes in at any time; going back to GOOD needs POWER OFF.',
    ],
    changes: [
      'On CHARGE, VC rises fast at first, then more slowly, while I falls: the capacitor’s own voltage pushes back.',
      'Each time constant, 100 ms here, closes about 63 % of the gap that is left.',
      'On DISCHARGE, the current flows the other way, so I reads below 0.',
      'A shorted coupling capacitor lets the earlier stage’s 2.5 V DC through.',
    ],
    teaches: [
      'τ = R × C: 10 kΩ × 10 µF = 100 ms.',
      'After five time constants a capacitor is treated as settled.',
      'A polarized capacitor must go in the right way around, and its voltage rating must be above the circuit’s voltage.',
      'A coupling capacitor passes the signal and blocks DC.',
    ],
    tryThis: [
      'POWER ON, MODE CHARGE: at TIME 100 ms VC reads 3.161 V and I reads 183.9 µA; at 500 ms they read 4.966 V and 3.369 µA.',
      'MODE DISCHARGE, TIME 100 ms: VC reads 1.839 V and I reads −183.9 µA. The minus sign means the current flows in the opposite direction.',
      'POWER ON, COUPLING CAP SHORT: DC reads 2.5 V and SIGNAL 1 V. With OPEN, both read 0 V.',
    ],
  },
};
