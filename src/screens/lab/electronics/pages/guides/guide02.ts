/**
 * Electronics Workbench Lab: Lesson 2's guide, beyond the words in data/lesson02.ts (`tour`, `walkthrough`): where
 * its named spots are on the bench page, the finish (kit/guideFinish.ts) and the page's "explain this screen" guide.
 * Builder BENCH-A (TAG BENCHA), 2026-12-14. Pure data: no React, the node tests import it.
 *
 * THE PAGE (pages/BenchLessonPage.tsx, benches/lesson02.tsx): the dock is VIEW · WIRING · SWITCH · POWER, all keys.
 * It reports `{ view, wiring, switch, power, state, refused, picks }`. WIRING changes the circuit, so the page
 * locks it while POWER is ON; VIEW and SWITCH work with POWER ON.
 *
 * KEPT SETTINGS (the lesson header's KEEP lines; each hint names what unlocks the control first):
 *   view_board        WIRING WRONG ROW
 *   pick_broken_rail  VIEW BREADBOARD (also pick_no_return, pick_correct)
 *   power_on_open     WIRING CORRECT LOOP, SWITCH OPEN
 *   close_switch      WIRING CORRECT LOOP, POWER ON
 *   view_schematic    WIRING CORRECT LOOP, SWITCH CLOSED, POWER ON
 *
 * TRY THIS numbers are model02's (test/electronicsBenchAPass2_20261214 pins each one).
 */
import type { GuideFinish } from '../../../kit/guideFinish';
import type { EwGuide } from '../ewWalk';

/** pages/electronicsGuides.ts EW_END_NEXT and EW_FREE_PLAY, word for word (the test pins the match). Copied, not
 *  imported: electronicsGuides.ts imports this file once the lead registers GUIDE_02, and an import back would be a
 *  cycle that leaves both strings undefined while this module runs. */
const END_NEXT = 'Next: the QUICK CHECKS have three questions on what you learned.';
const FREE_PLAY = 'You’ve done every guided step. Now try anything you like on this page.';

const K = {
  off: { rule: { param: 'power', eq: 'off' }, hint: 'First, tap POWER and pick OFF.' },
  wrongRow: { rule: { param: 'wiring', eq: 'wrong_row' }, hint: 'First, with POWER OFF, tap WIRING and pick WRONG ROW.' },
  correct: { rule: { param: 'wiring', eq: 'correct_loop' }, hint: 'First, with POWER OFF, tap WIRING and pick CORRECT LOOP.' },
  board: { rule: { param: 'view', eq: 'breadboard' }, hint: 'First, tap VIEW and pick BREADBOARD.' },
  open: { rule: { param: 'switch', eq: 'open' }, hint: 'First, tap SWITCH and pick OPEN.' },
  closed: { rule: { param: 'switch', eq: 'closed' }, hint: 'First, tap SWITCH and pick CLOSED.' },
  on: { rule: { param: 'power', eq: 'on' }, hint: 'First, tap POWER and pick ON.' },
} as const;

const FINISH_02: GuideFinish = {
  walkIntro: {
    learn: 'How a schematic matches a breadboard, and why current needs a complete loop.',
    next: 'You’ll find three wiring faults on the board, then close the loop and watch current flow.',
  },
  abbreviations: {
    V: 'volt',
    REF: 'reference',
    mA: 'milliamp',
    mW: 'milliwatt',
    kΩ: 'kilohm',
    I: 'current',
    P: 'power',
  },
  endNext: END_NEXT,
  freePlay: FREE_PLAY,
  steps: {
    view_board: { doneLine: 'You switched the drawing to the breadboard.', keep: [K.wrongRow] },
    pick_broken_rail: { doneLine: 'You picked the BROKEN RAIL fault.', keep: [K.off, K.board] },
    pick_no_return: { doneLine: 'You picked the NO RETURN fault.', keep: [K.off, K.board] },
    pick_correct: { doneLine: 'You picked the CORRECT LOOP wiring.', keep: [K.off, K.board] },
    power_on_open: { doneLine: 'You turned POWER ON with the switch open.', keep: [K.correct, K.open] },
    close_switch: { doneLine: 'You closed the switch.', keep: [K.correct, K.on] },
    view_schematic: { doneLine: 'You switched the drawing back to the schematic.', keep: [K.correct, K.closed, K.on] },
  },
};

export const GUIDE_02: EwGuide = {
  num: 2,
  map: {
    dock: { view: 'keys', wiring: 'keys', switch: 'keys', power: 'keys' },
    titles: {
      t_drawing: 'TWO VIEWS',
      t_key: 'THE KEY',
      t_wiring: 'WIRING',
      t_switch_power: 'SWITCH AND POWER',
      t_readouts: 'I, P, V AND LOOP',
    },
    taps: {
      t_drawing: ['ew.02.view'],
      t_key: ['ew.02.switch'],
      t_wiring: ['ew.02.wiring'],
      t_switch_power: ['ew.02.switch', 'ew.02.power'],
      t_readouts: ['ew.02.switch'],
      view_board: ['ew.02.view'],
      pick_broken_rail: ['ew.02.wiring'],
      pick_no_return: ['ew.02.wiring'],
      pick_correct: ['ew.02.wiring'],
      power_on_open: ['ew.02.power'],
      close_switch: ['ew.02.switch'],
      view_schematic: ['ew.02.view'],
    },
  },
  finish: FINISH_02,
  screen: {
    intro: {
      learning: 'How the nodes of a schematic match the rows and rails of a breadboard, and why current flows only around a complete loop.',
      start: 'POWER starts OFF with WIRING on WRONG ROW. Tap VIEW and pick BREADBOARD: the red cross and its words show where the loop is open.',
    },
    seeing: [
      'SCHEMATIC, the circuit as designed: the 5 V source V1, the switch S1 and the 1 kΩ resistor R1 in one loop, with nodes A and B and REF.',
      'BREADBOARD, the board as built: the source sits to its left, and each jumper wire has its own path.',
      'Where the board’s loop is open: a red cross and its words, or a dashed line for a missing wire.',
      'The readouts: I, P, the voltages V RESISTOR and V SWITCH, and the LOOP line.',
    ],
    control: [
      'VIEW: SCHEMATIC or BREADBOARD, at either POWER setting.',
      'WIRING: CORRECT LOOP, WRONG ROW, BROKEN RAIL or NO RETURN. WIRING changes the circuit, so it needs POWER OFF.',
      'SWITCH: OPEN or CLOSED, with POWER ON or OFF.',
      'POWER: OFF or ON for the 5 V source.',
    ],
    changes: [
      'A wiring fault opens the loop on the board: I reads 0 mA and the LOOP line names the open point. The schematic still shows the design.',
      'CORRECT LOOP with the switch open and POWER ON: the whole 5 V sits across the open switch.',
      'With the switch closed, current flows, and arrows show it going around the loop.',
    ],
    teaches: [
      'A node is all the points that are joined together, such as one row of five holes, one half of a split rail or one wire.',
      'A rail split in the middle is two nodes, not one.',
      'Current flows only around a complete loop, out of the source’s + terminal and back into its − terminal.',
    ],
    tryThis: [
      'Pick CORRECT LOOP, close the switch and turn POWER ON: I reads 5 mA, P reads 25 mW, V RESISTOR reads 5 V and V SWITCH reads 0 V.',
      'Now tap SWITCH and pick OPEN: I reads 0 mA and V SWITCH reads 5 V.',
      'With POWER OFF and VIEW on BREADBOARD, pick each fault: the LOOP line reads ROWS 4 AND 5, − RAIL SPLIT or NO RETURN.',
    ],
  },
};
