/**
 * Electronics Workbench lab, Lesson 1 "Meet the electronics workbench": the
 * guide beyond its words (ewWalk.ts EwGuide). The WORDS (tour lines, each
 * step's DO / NOTICE / WHY) stay in data/lesson01.ts; this file holds where
 * the named spots are, the finish (kit/guideFinish.ts) and the page's
 * "explain this screen" guide. Pure data, no React: the node tests import it.
 *
 * A CARDS page (pages/CardsLessonPage.tsx): no dock controls, no bezel. The
 * page reports `{ <card id>: cardWalkValue, picks }`: a card's right answer
 * once it is picked, else its last pick. Each step's done rule is the
 * lesson's own target (the card's right answer); no step keeps or needs a
 * setting, because every NOTICE describes its own card, true in any state.
 * The walk gets no setters, so "Show me" never picks an answer.
 *
 * `endNext` and `freePlay` are the same words as pages/electronicsGuides.ts
 * EW_END_NEXT and EW_FREE_PLAY, written out here because that file imports
 * this one (an import back would be a cycle); the tests pin them equal.
 */
import type { ScreenGuide } from '../../../../../features/lab/screenGuide/types';
import type { GuideFinish } from '../../../kit/guideFinish';
import type { EwGuide, EwWalkMap } from '../ewWalk';

const MAP: EwWalkMap = {
  dock: {},
  titles: {
    t_drawing: 'THE DRAWING',
    t_key: 'KEY',
    t_cards: 'TRY IT',
    t_stop: 'STOP-WORK DECISION',
  },
  taps: {
    pick_supply: ['ew.01.e01_card_power_source'],
    pick_signal: ['ew.01.e01_card_see_signal'],
    pick_routine: ['ew.01.e01_card_routine'],
    pick_part_swap: ['ew.01.e01_card_part_swap'],
    pick_solder: ['ew.01.e01_card_solder_bench'],
    pick_stored_charge: ['ew.01.e01_card_stored_charge'],
    pick_exposed_supply: ['ew.01.e01_card_exposed_supply'],
    pick_fault_returns: ['ew.01.e01_card_fault_returns'],
    pick_tube_amp: ['ew.01.e01_card_tube_amp'],
  },
};

const FINISH: GuideFinish = {
  walkIntro: {
    learn: 'What each instrument on an electronics bench is for, and when the work must stop.',
    next: 'You’ll answer decision cards and see the reason behind each answer.',
  },
  endNext: 'Next: the QUICK CHECKS have three questions on what you learned.',
  freePlay: 'You’ve done every guided step. Now try anything you like on this page.',
  steps: {
    pick_supply: { doneLine: 'You picked the current-limited bench supply.' },
    pick_signal: { doneLine: 'You picked the oscilloscope to see the wave.' },
    pick_routine: { doneLine: 'You picked the full bench routine.' },
    pick_part_swap: { doneLine: 'You chose to turn the supply off before changing the part.' },
    pick_solder: { doneLine: 'You set up the extractor and moved the food.' },
    pick_stored_charge: { doneLine: 'You treated the capacitor as charged.' },
    pick_exposed_supply: { doneLine: 'You stopped and reported the exposed power supply.' },
    pick_fault_returns: { doneLine: 'You stopped after the second blown fuse.' },
    pick_tube_amp: { doneLine: 'You kept the chassis closed and reported the crackle.' },
  },
};

const SCREEN: ScreenGuide = {
  intro: {
    learning: 'What each instrument on an electronics bench is for, why every job follows one routine, and why some jobs stop and go to a qualified technician.',
    start: 'Look over THE DRAWING and its KEY. Then in TRY IT, answer the first card, “Power for a new circuit”: pick an answer and its reason appears.',
  },
  seeing: [
    'THE DRAWING: a typical electronics bench with no one at it. The KEY under it names each item: four instruments, the soldering area and the static-control mat.',
    'The bench supply has a LIMIT knob and two output posts, red + and black −.',
    'TRY IT holds nine decision cards. Four of them are marked STOP-WORK DECISION.',
  ],
  control: [
    'Each card: tap one of its answers. Its reason appears, and a wrong pick can be changed.',
    'Below the cards: three QUICK CHECKS, then TAKEAWAY and MORE DETAIL.',
    'Nothing on this page powers or changes a circuit: the drawing is a still picture.',
  ],
  changes: [
    'A right pick puts ✓ before the card’s title, and its reason says why it fits.',
    'A wrong pick explains what would go wrong and never locks the card: pick again.',
    'On a STOP-WORK DECISION card, a wrong pick shows STOP WORK and explains the danger.',
    'When every card is right, “Every card is answered correctly.” shows under the cards.',
  ],
  teaches: [
    'Which instrument does which job: the supply powers a circuit, the meter and the scope measure it, and the generator feeds it a test signal.',
    'The bench routine: predict before power-on, change parts only with the supply off, and check every fix with a new measurement.',
    'Wall power, tube amplifiers and stored charge are work for a qualified technician: on this bench the answer is to stop and report.',
    'A fault that comes back after a repair, such as a second blown fuse, means stop: the unit stays off until a qualified technician finds the cause.',
  ],
  tryThis: [
    'On “Power for a new circuit”, pick the multimeter first and read why it cannot power a circuit. Then pick the bench supply.',
    'On “See the shape of a signal”, pick the multimeter and then the oscilloscope, and compare the two reasons.',
    'On “Before you solder”, pick the answer that opens a window and leaves the extractor off, and read why a window is not enough.',
  ],
};

export const GUIDE_01: EwGuide = { num: 1, map: MAP, finish: FINISH, screen: SCREEN };
