/**
 * Electronics Workbench Lab: Lesson 4's guide, beyond the words in data/lesson04.ts (`tour`, `walkthrough`): where
 * its named spots are on the bench page, the finish (kit/guideFinish.ts) and the page's "explain this screen" guide.
 * Builder BENCH-A (TAG BENCHA), 2026-12-14. Pure data: no React, the node tests import it.
 *
 * THE PAGE (pages/BenchLessonPage.tsx, benches/lesson04.tsx): the dock is CIRCUIT · LOAD · POT · POWER. CIRCUIT,
 * LOAD and POWER are keys; POT is a slider (its lane). It reports `{ circuit, load, pot, power, state, refused,
 * picks }`. CIRCUIT and LOAD change the circuit, so the page locks them while POWER is ON; LOAD is also locked
 * with SERIES and PARALLEL (no OUT) and POT unless CIRCUIT is POT.
 *
 * KEPT SETTINGS (the lesson header's KEEP lines; each hint names what unlocks the control first):
 *   power_on_divider   CIRCUIT DIVIDER, LOAD NONE
 *   add_load           CIRCUIT DIVIDER
 *   power_on_loaded    CIRCUIT DIVIDER, LOAD 1 kΩ
 *   power_on_parallel  CIRCUIT PARALLEL
 *   power_on_pot       CIRCUIT POT, LOAD NONE, POT 50 %
 *   pot_25             CIRCUIT POT, LOAD NONE, POWER ON
 * The POT steps (power_off_3, pick_pot, power_on_pot, pot_25) are CG-1-023, ruled 2026-12-15.
 *
 * TRY THIS numbers are model04's (test/electronicsBenchAPass2_20261214 pins each one).
 */
import type { Requirement } from '../../../../../features/lab/walkthrough/types';
import type { GuideFinish } from '../../../kit/guideFinish';
import type { EwGuide } from '../ewWalk';

/** pages/electronicsGuides.ts EW_END_NEXT and EW_FREE_PLAY, word for word (the test pins the match). Copied, not
 *  imported (an import back would be a cycle once the lead registers GUIDE_04). */
const END_NEXT = 'Next: the QUICK CHECKS have three questions on what you learned.';
const FREE_PLAY = 'You’ve done every guided step. Now try anything you like on this page.';

/** Lesson 4 pick_pot: the NOTICE reads the wiper at 50 %, and POT accepts changes only once CIRCUIT is POT. */
const POT_HALF: Requirement = {
  rule: { param: 'pot', eq: 50 },
  restore: 'To see the wiper at 50 %, drag the POT slider to 50 %.',
  tap: ['lane:pot'],
};

const K = {
  off: { rule: { param: 'power', eq: 'off' }, hint: 'First, tap POWER and pick OFF.' },
  divider: { rule: { param: 'circuit', eq: 'divider' }, hint: 'First, with POWER OFF, tap CIRCUIT and pick DIVIDER.' },
  parallel: { rule: { param: 'circuit', eq: 'parallel' }, hint: 'First, with POWER OFF, tap CIRCUIT and pick PARALLEL.' },
  none: { rule: { param: 'load', eq: 'none' }, hint: 'First, with POWER OFF, tap LOAD and pick NONE.' },
  r1k: { rule: { param: 'load', eq: 'r_1k' }, hint: 'First, with POWER OFF, tap LOAD and pick 1 kΩ.' },
  pot: { rule: { param: 'circuit', eq: 'pot' }, hint: 'First, with POWER OFF, tap CIRCUIT and pick POT.' },
  half: { rule: { param: 'pot', eq: 50 }, hint: 'First, drag the POT slider to 50 %.' },
  on: { rule: { param: 'power', eq: 'on' }, hint: 'First, tap POWER and pick ON.' },
} as const;

const FINISH_04: GuideFinish = {
  walkIntro: {
    learn: 'How current and voltage divide in series and parallel, and how a load changes a divider.',
    next: 'You’ll power a divider, connect a load to its output, try two resistors in parallel, then move a potentiometer’s wiper.',
  },
  abbreviations: {
    V: 'volt',
    kΩ: 'kilohm',
    REF: 'reference',
    mA: 'milliamp',
    Ω: 'ohm',
  },
  endNext: END_NEXT,
  freePlay: FREE_PLAY,
  steps: {
    power_on_divider: { doneLine: 'You turned POWER ON with the divider.', keep: [K.divider, K.none] },
    power_off_1: { doneLine: 'You turned POWER OFF.' },
    add_load: { doneLine: 'You connected the 1 kΩ load.', keep: [K.off, K.divider] },
    power_on_loaded: { doneLine: 'You turned POWER ON with the load connected.', keep: [K.divider, K.r1k] },
    power_off_2: { doneLine: 'You turned POWER OFF.' },
    pick_parallel: { doneLine: 'You picked the parallel circuit.', keep: [K.off] },
    power_on_parallel: { doneLine: 'You turned POWER ON with the parallel pair.', keep: [K.parallel] },
    power_off_3: { doneLine: 'You turned POWER OFF.' },
    // The NOTICE says the wiper is at 50 %. POT is locked until CIRCUIT is POT, so 50 % is asked for after the DO
    // (a requirement, not a kept setting) (sweep test, R37, 2026-12-15).
    pick_pot: { doneLine: 'You picked the potentiometer circuit.', keep: [K.off], requires: [POT_HALF] },
    power_on_pot: { doneLine: 'You turned POWER ON with the potentiometer.', keep: [K.pot, K.none, K.half] },
    pot_25: { doneLine: 'You set POT to 25 %.', keep: [K.pot, K.none, K.on] },
  },
};

export const GUIDE_04: EwGuide = {
  num: 4,
  map: {
    dock: { circuit: 'keys', load: 'keys', pot: 'slider', power: 'keys' },
    titles: {
      t_drawing: 'THE CIRCUIT',
      t_key: 'THE KEY',
      t_circuit_load: 'CIRCUIT AND LOAD',
      t_pot: 'POT',
      t_readouts: 'I, OUT AND V',
    },
    taps: {
      t_circuit_load: ['ew.04.circuit', 'ew.04.load'],
      // WK-A-4-01: the POT card lights CIRCUIT, where POT is picked; the POT lane is locked until then, so the card
      // no longer points at it (the shared host would add "Tap POT to put it on the slider" to a lane card).
      t_pot: ['ew.04.circuit'],
      power_on_divider: ['ew.04.power'],
      power_off_1: ['ew.04.power'],
      add_load: ['ew.04.load'],
      power_on_loaded: ['ew.04.power'],
      power_off_2: ['ew.04.power'],
      pick_parallel: ['ew.04.circuit'],
      power_on_parallel: ['ew.04.power'],
      power_off_3: ['ew.04.power'],
      pick_pot: ['ew.04.circuit'],
      power_on_pot: ['ew.04.power'],
      pot_25: ['ew.04.pot'],
    },
  },
  finish: FINISH_04,
  screen: {
    intro: {
      learning: 'How current and voltage divide in series and in parallel, how a divider sets OUT, and why a load pulls OUT down.',
      start: 'POWER starts OFF with the DIVIDER and LOAD NONE. Tap POWER and pick ON: I reads 5 mA and OUT reads 5 V, half the 10 V source.',
    },
    seeing: [
      'The schematic of the circuit you picked: the 10 V source V1 on the left, its + terminal at the top, and the 1 kΩ resistors.',
      'PARALLEL draws R1 on the left and R2 on the right, to match the readouts I LEFT and I RIGHT.',
      'DIVIDER and POT show OUT on the right. With a load and POWER ON, a LOAD NONE note beside OUT shows what OUT reads with no load.',
      'With POWER ON, arrows show each current with its value.',
    ],
    control: [
      'CIRCUIT: SERIES, PARALLEL, DIVIDER or POT. It changes the circuit, so it needs POWER OFF.',
      'LOAD: NONE or 1 kΩ from OUT to 0 V REF, with DIVIDER or POT and POWER OFF.',
      'POT: the wiper from 0 % to 100 % in 5 % steps, with CIRCUIT on POT, at either POWER setting.',
      'POWER: OFF or ON for the 10 V source.',
    ],
    changes: [
      'SERIES and DIVIDER: one path, so one current, and the two voltages add up to 10 V.',
      'PARALLEL: each resistor has the full 10 V across it, and the branch currents add up to the source current.',
      'A load across the lower resistor lowers the resistance there, so OUT falls.',
    ],
    teaches: [
      'In series, the same current flows through every part.',
      'In parallel, every part has the same voltage across it.',
      'A divider’s OUT depends on what is connected to it.',
    ],
    tryThis: [
      'DIVIDER with LOAD 1 kΩ and POWER ON: OUT reads 3.333 V and I reads 6.667 mA.',
      'PARALLEL with POWER ON: I reads 20 mA, and I LEFT and I RIGHT each read 10 mA.',
      'POT with LOAD 1 kΩ and POWER ON: OUT reads 3.333 V at POT 50 % and 1.818 V at POT 25 %.',
    ],
  },
};
