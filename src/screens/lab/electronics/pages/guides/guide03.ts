/**
 * Electronics Workbench Lab: Lesson 3's guide, beyond the words in data/lesson03.ts (`tour`, `walkthrough`): where
 * its named spots are on the bench page, the finish (kit/guideFinish.ts) and the page's "explain this screen" guide.
 * Builder BENCH-A (TAG BENCHA), 2026-12-14. Pure data: no React, the node tests import it.
 *
 * THE PAGE (pages/BenchLessonPage.tsx, benches/lesson03.tsx): the dock is LOAD · PART · LIMIT · VIEW · POWER, all
 * keys. It reports `{ load, part, limit, view, power, state, refused, picks }`. LOAD and PART change the circuit,
 * so the page locks them while POWER is ON; LIMIT and VIEW work with POWER ON. The supply's face (its CV and CC
 * lamps, the LIMIT knob) is drawn in both views, so every step's NOTICE is on screen whichever VIEW is picked.
 *
 * KEPT SETTINGS (the lesson header's KEEP lines; each hint names what unlocks the control first):
 *   view_bands     LOAD 1 kΩ
 *   power_on_1k    LOAD 1 kΩ, PART ¼ W
 *   power_on_100   LOAD 100 Ω, PART ¼ W, LIMIT OFF, VIEW CIRCUIT (the step's point is R1 drawn hot)
 *   limit_20       LOAD 100 Ω, POWER ON
 *
 * TRY THIS numbers are model03's (test/electronicsBenchAPass2_20261214 pins each one).
 */
import type { GuideFinish } from '../../../kit/guideFinish';
import type { EwGuide } from '../ewWalk';

/** pages/electronicsGuides.ts EW_END_NEXT and EW_FREE_PLAY, word for word (the test pins the match). Copied, not
 *  imported (an import back would be a cycle once the lead registers GUIDE_03). */
const END_NEXT = 'Next: the QUICK CHECKS have three questions on what you learned.';
const FREE_PLAY = 'You’ve done every guided step. Now try anything you like on this page.';

const K = {
  r1k: { rule: { param: 'load', eq: 'r_1k' }, hint: 'First, with POWER OFF, tap LOAD and pick 1 kΩ.' },
  r100: { rule: { param: 'load', eq: 'r_100' }, hint: 'First, with POWER OFF, tap LOAD and pick 100 Ω.' },
  quarter: { rule: { param: 'part', eq: 'quarter_w' }, hint: 'First, with POWER OFF, tap PART and pick ¼ W.' },
  limitOff: { rule: { param: 'limit', eq: 'off' }, hint: 'First, tap LIMIT and pick OFF.' },
  circuit: { rule: { param: 'view', eq: 'circuit' }, hint: 'First, tap VIEW and pick CIRCUIT.' },
  on: { rule: { param: 'power', eq: 'on' }, hint: 'First, tap POWER and pick ON.' },
  off: { rule: { param: 'power', eq: 'off' }, hint: 'First, tap POWER and pick OFF.' },
} as const;

const FINISH_03: GuideFinish = {
  walkIntro: {
    learn: 'How current, power and a part’s rating fit together, and what a current limit does.',
    next: 'You’ll read a resistor’s color bands, then push a small part past its rating and set a limit.',
  },
  abbreviations: {
    V: 'volt',
    CV: 'constant voltage',
    CC: 'constant current',
    Ω: 'ohm',
    kΩ: 'kilohm',
    W: 'watt',
    mA: 'milliamp',
    mW: 'milliwatt',
    I: 'current',
    P: 'power',
  },
  endNext: END_NEXT,
  freePlay: FREE_PLAY,
  steps: {
    view_bands: { doneLine: 'You switched the drawing to the color bands.', keep: [K.r1k] },
    // The NOTICE names R1 as 1 kΩ with POWER OFF (no current arrows): both kept (sweep test, R37, 2026-12-15).
    view_circuit: { doneLine: 'You switched the drawing back to the circuit.', keep: [K.off, K.r1k] },
    power_on_1k: { doneLine: 'You turned POWER ON with the 1 kΩ load.', keep: [K.r1k, K.quarter] },
    power_off_1: { doneLine: 'You turned POWER OFF.' },
    // POWER OFF is kept: the NOTICE quotes 0 mA and 0 W, and LOAD is locked with POWER ON (WK6-A-3-01, 2026-12-15).
    load_100: { doneLine: 'You picked the 100 Ω load.', keep: [K.off] },
    power_on_100: { doneLine: 'You turned POWER ON with the 100 Ω load.', keep: [K.r100, K.quarter, K.limitOff, K.circuit] },
    limit_20: { doneLine: 'You set LIMIT to 20 mA.', keep: [K.r100, K.on] },
  },
};

export const GUIDE_03: EwGuide = {
  num: 3,
  map: {
    dock: { load: 'keys', part: 'keys', limit: 'keys', view: 'keys', power: 'keys' },
    titles: {
      t_drawing: 'THE SUPPLY AND THE PART',
      t_key: 'THE KEY',
      t_load_part: 'LOAD AND PART',
      t_limit: 'LIMIT',
      t_readouts: 'MODE, V, I, P AND RATING',
    },
    taps: {
      t_load_part: ['ew.03.load', 'ew.03.part'],
      view_bands: ['ew.03.view'],
      view_circuit: ['ew.03.view'],
      power_on_1k: ['ew.03.power'],
      power_off_1: ['ew.03.power'],
      load_100: ['ew.03.load'],
      power_on_100: ['ew.03.power'],
      limit_20: ['ew.03.limit'],
    },
  },
  finish: FINISH_03,
  screen: {
    intro: {
      learning: 'How Ohm’s law gives the current and the power in a resistor, why a part must stay inside its rating, and what a supply’s current limit does.',
      start: 'POWER starts OFF with the 1 kΩ load on a ¼ W part. Tap POWER and pick ON: the supply shows CV, I reads 12 mA and P reads 144 mW.',
    },
    seeing: [
      'Along the top, the supply’s face: SET 12 V, the CV and CC lamps, the LIMIT knob, the output posts and OUTPUT.',
      'CIRCUIT: the bench supply wired to the resistor R1, labeled with its value and its rating, with arrows while current flows.',
      'COLOR BANDS: the same resistor close up, in its real proportions, with each band named in words.',
      'The readouts: MODE, V, I, P and RATING.',
    ],
    control: [
      'LOAD: 100 Ω or 1 kΩ. PART: ¼ W or 2 W. Both change the circuit, so they need POWER OFF.',
      'LIMIT: OFF or 20 mA, with POWER ON or OFF.',
      'VIEW: CIRCUIT or COLOR BANDS.',
      'POWER: OFF or ON for the supply’s output.',
    ],
    changes: [
      'The 100 Ω load draws ten times the current of the 1 kΩ load.',
      'Over the rating, RATING reads OVER and the resistor is drawn hot.',
      'With LIMIT at 20 mA and the 100 Ω load, the supply changes to CC and its output falls.',
    ],
    teaches: [
      'Current I = V ÷ R, and power P = V × I.',
      'A power rating is a limit to stay under, never a target.',
      'Tolerance is how far a real part may sit from its marked value.',
    ],
    tryThis: [
      'LOAD 100 Ω, PART ¼ W, POWER ON: I reads 120 mA, P reads 1.44 W, and RATING reads OVER.',
      'Change PART to 2 W with POWER OFF, then POWER ON: P still reads 1.44 W, and RATING reads INSIDE.',
      'With the 100 Ω load and POWER ON, tap LIMIT and pick 20 mA: MODE reads CC, V reads 2 V and P reads 40 mW.',
    ],
  },
};
