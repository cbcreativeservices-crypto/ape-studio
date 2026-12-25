/**
 * Electronics Workbench Lab: Lesson 14's guide, beyond the words in data/lesson14.ts (`tour`, `walkthrough`): where
 * its named spots are on the bench page, the finish (kit/guideFinish.ts) and the page's "explain this screen" guide.
 * Builder BENCH-D1 (TAG BENCHD1), 2026-12-14. Pure data: no React, the node tests import it.
 *
 * THE PAGE (pages/BenchLessonPage.tsx): the dock is POWER · CIRCUIT · RF · INPUT · FEEDBACK, all keys. It reports to
 * the guide `{ ...settings, state, refused, picks }`. CIRCUIT and RF change the circuit, so the page locks them while
 * POWER is ON; FEEDBACK is locked while POWER is ON with FEEDBACK OPEN (putting it back is a repair). A hint for one
 * of them says "with POWER OFF".
 *
 * KEPT SETTINGS (the lesson header's KEEP list; the kept rules join each step's done rule, kit/guideFinish.ts
 * withKeptRules):
 *   power_on            NON-INVERTING, RF 10 kΩ, INPUT 500 mV, FEEDBACK CONNECTED   (NOTICE: 1 V peak, gain 2)
 *   power_off           none                                                        (NOTICE: flat at 0 V)
 *   circuit_inverting   POWER OFF                                                   (CIRCUIT is a circuit change)
 *   rf_20k              POWER OFF, INVERTING                                        (NOTICE: gain −2)
 *   power_on_inverting  INVERTING, RF 20 kΩ, INPUT 500 mV, FEEDBACK CONNECTED       (NOTICE: 1 V peak, upside down)
 *   input_3v            POWER ON, INVERTING, RF 20 kΩ, FEEDBACK CONNECTED           (NOTICE: asks 6 V, flat at ±4 V)
 *   feedback_open       POWER ON, INVERTING                                         (NOTICE: ±4 V, flips at 0 V)
 *   FX5 (EX-D-006, CG-3-024): five steps take the learner to SINGLE SUPPLY, which point 5 and quick check 3 test:
 *   power_off_repair    none                                                        (NOTICE: flat at 0 V)
 *   feedback_connected  POWER OFF                                                   (a repair: POWER OFF)
 *   input_500           POWER OFF, FEEDBACK CONNECTED                               (NOTICE: IN PK 0 V while off)
 *   circuit_single      POWER OFF, FEEDBACK CONNECTED, INPUT 500 mV                 (NOTICE: MID 2.5 V, C and RB)
 *   power_on_single     SINGLE SUPPLY, RF 20 kΩ, INPUT 500 mV, FEEDBACK CONNECTED   (NOTICE: 1 V to 4 V, gain 3)
 *
 * TRY THIS numbers are model14's (test/electronicsBenchD1Pass2_20261214 pins each one).
 */
import type { GuideFinish } from '../../../kit/guideFinish';
import type { EwGuide } from '../ewWalk';

/** pages/electronicsGuides.ts EW_END_NEXT and EW_FREE_PLAY, word for word (the test pins the match). Copied, not
 *  imported: electronicsGuides.ts imports this file once the lead registers GUIDE_14, and an import back would be a
 *  cycle that leaves both strings undefined while this module runs. */
const END_NEXT = 'Next: the QUICK CHECKS have three questions on what you learned.';
const FREE_PLAY = 'You’ve done every guided step. Now try anything you like on this page.';

const K = {
  on: { rule: { param: 'power', eq: 'on' }, hint: 'First, tap POWER and pick ON.' },
  off: { rule: { param: 'power', eq: 'off' }, hint: 'First, tap POWER and pick OFF.' },
  nonInv: { rule: { param: 'circuit', eq: 'non_inverting' }, hint: 'First, with POWER OFF, tap CIRCUIT and pick NON-INVERTING.' },
  inv: { rule: { param: 'circuit', eq: 'inverting' }, hint: 'First, with POWER OFF, tap CIRCUIT and pick INVERTING.' },
  rf10: { rule: { param: 'rf', eq: '10k' }, hint: 'First, with POWER OFF, tap RF and pick 10 kΩ.' },
  rf20: { rule: { param: 'rf', eq: '20k' }, hint: 'First, with POWER OFF, tap RF and pick 20 kΩ.' },
  in500: { rule: { param: 'input', eq: '500_mv' }, hint: 'First, tap INPUT and pick 500 mV.' },
  fbOk: { rule: { param: 'feedback', eq: 'connected' }, hint: 'First, with POWER OFF, tap FEEDBACK and pick CONNECTED.' },
  single: { rule: { param: 'circuit', eq: 'single_supply' }, hint: 'First, with POWER OFF, tap CIRCUIT and pick SINGLE SUPPLY.' },
} as const;

const FINISH_14: GuideFinish = {
  walkIntro: {
    learn: 'How feedback sets an amplifier’s gain, and why the output flattens at its limits.',
    next: 'You’ll change the circuit and the gain, push the output into clipping, break the feedback, and run the amplifier from one supply.',
  },
  abbreviations: {
    V: 'volts',
    kΩ: 'kilohms',
    mV: 'millivolts',
    'op-amp': 'operational amplifier',
  },
  endNext: END_NEXT,
  freePlay: FREE_PLAY,
  steps: {
    power_on: { doneLine: 'You set POWER to ON.', keep: [K.nonInv, K.rf10, K.in500, K.fbOk] },
    power_off: { doneLine: 'You set POWER to OFF.' },
    circuit_inverting: { doneLine: 'You set CIRCUIT to INVERTING.', keep: [K.off] },
    rf_20k: { doneLine: 'You set RF to 20 kΩ.', keep: [K.off, K.inv] },
    power_on_inverting: { doneLine: 'You set POWER to ON with the inverting circuit.', keep: [K.inv, K.rf20, K.in500, K.fbOk] },
    input_3v: { doneLine: 'You set INPUT to 3 V.', keep: [K.inv, K.rf20, K.fbOk, K.on] },
    feedback_open: { doneLine: 'You set FEEDBACK to OPEN.', keep: [K.inv, K.on] },
    power_off_repair: { doneLine: 'You set POWER to OFF.' },
    feedback_connected: { doneLine: 'You set FEEDBACK to CONNECTED.', keep: [K.off] },
    input_500: { doneLine: 'You set INPUT to 500 mV.', keep: [K.off, K.fbOk] },
    circuit_single: { doneLine: 'You set CIRCUIT to SINGLE SUPPLY.', keep: [K.off, K.fbOk, K.in500] },
    power_on_single: { doneLine: 'You set POWER to ON with the single-supply circuit.', keep: [K.single, K.rf20, K.in500, K.fbOk] },
  },
};

export const GUIDE_14: EwGuide = {
  num: 14,
  map: {
    dock: { power: 'keys', circuit: 'keys', rf: 'keys', input: 'keys', feedback: 'keys' },
    titles: {
      t_drawing: 'THE OP-AMP AND ITS FEEDBACK',
      t_readouts: 'THE SCOPE AND THE READOUTS',
      t_circuit: 'CIRCUIT AND RF',
      t_input: 'INPUT, FEEDBACK AND POWER',
    },
    taps: {
      t_circuit: ['ew.14.circuit', 'ew.14.rf'],
      t_input: ['ew.14.power'],
      power_on: ['ew.14.power'],
      power_off: ['ew.14.power'],
      circuit_inverting: ['ew.14.circuit'],
      rf_20k: ['ew.14.rf'],
      power_on_inverting: ['ew.14.power'],
      input_3v: ['ew.14.input'],
      feedback_open: ['ew.14.feedback'],
      power_off_repair: ['ew.14.power'],
      feedback_connected: ['ew.14.feedback'],
      input_500: ['ew.14.input'],
      circuit_single: ['ew.14.circuit'],
      power_on_single: ['ew.14.power'],
    },
  },
  finish: FINISH_14,
  screen: {
    intro: {
      learning: 'How feedback and two resistors set an op-amp’s gain, why the output flattens at its limits, and how one op-amp runs from a single supply.',
      start: 'Tap POWER and pick ON: 500 mV peak in gives 1 V peak out, a gain of 2. Next, tap INPUT and pick 3 V, and watch the output run flat at 4 V.',
    },
    seeing: [
      'The schematic: the op-amp triangle with its + and − inputs and its rails, RF from the output back to the − input, and R1, 10 kΩ, at the − input. IN feeds the circuit; OUT is its output.',
      'Under it, the scope: CH1 IN, CH2 ASKS (dashed: the output the gain asks for) and CH3 OUT (the output this model gives). Where OUT covers ASKS, the output gives everything the gain asks for.',
      'When the bench refuses SINGLE SUPPLY with INPUT 3 V, a graph takes the scope’s place. It shows how far the input would swing around 2.5 V, compared with the 0 V and 5 V rails.',
      'The readouts show IN PK, GAIN, ASKS PK and OUT PK: the peaks, and the gain the resistors set.',
      'In SINGLE SUPPLY the rails are +5 V and 0 V. C and RB hold the + input at MID 2.5 V, and the scope’s center line is MID 2.5 V. Every voltage is still measured from the 0 V rail.',
    ],
    control: [
      'POWER: OFF or ON.',
      'CIRCUIT: NON-INVERTING, INVERTING or SINGLE SUPPLY. RF: 10 kΩ, 20 kΩ or 30 kΩ. Both change the circuit, so they work only with POWER OFF.',
      'INPUT: 500 mV or 3 V peak from the signal generator. It works with POWER on.',
      'FEEDBACK: CONNECTED or OPEN. OPEN is a fault you can add at any time. Setting it back to CONNECTED is a repair, so it needs POWER OFF.',
    ],
    changes: [
      'NON-INVERTING: the gain is 1 + RF ÷ 10 kΩ, so RF 10 kΩ gives 2, 20 kΩ gives 3 and 30 kΩ gives 4.',
      'INVERTING: the gain is −(RF ÷ 10 kΩ), and the output is upside down.',
      'When the gain asks for more than 4 V, the output runs flat at +4 V and −4 V: clipping. You hear that as distortion.',
      'FEEDBACK OPEN: the output sits at a limit and flips each time the input crosses the reference.',
    ],
    teaches: [
      'Negative feedback lets two resistors set the gain, and holds the two inputs close together.',
      'Whatever the gain asks for, the output stops at its limits.',
      'One supply works when the signal rides on a reference halfway up the rail.',
    ],
    tryThis: [
      'INVERTING, RF 20 kΩ, INPUT 500 mV: OUT PK reads 1 V, upside down.',
      'NON-INVERTING, RF 30 kΩ, INPUT 3 V: ASKS PK reads 12 V, and the output runs flat at 4 V and −4 V.',
      'SINGLE SUPPLY, RF 20 kΩ: the output swings from 1 V to 4 V around MID 2.5 V.',
    ],
  },
};
