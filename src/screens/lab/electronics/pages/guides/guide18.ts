/**
 * Electronics Workbench lab, Lesson 18 "Soldering and connector workmanship":
 * the guide beyond its words (ewWalk.ts EwGuide). The WORDS (tour lines, each
 * step's DO / NOTICE / WHY) stay in data/lesson18.ts; this file holds where
 * the named spots are, the finish (kit/guideFinish.ts) and the page's
 * "explain this screen" guide. Pure data, no React: the node tests import it.
 *
 * A CARDS page (pages/CardsLessonPage.tsx): no dock controls, no bezel. The
 * page reports `{ <card id>: cardWalkValue, picks }`: a card's right answer
 * once it is picked, else its last pick. Each step's done rule is the
 * lesson's own target (the card's right answer); no step keeps or needs a
 * setting, because every NOTICE describes its own card's drawing, true in any
 * state. The walk gets no setters, so "Show me" never picks an answer.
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
    t_setup: 'STOP-WORK DECISION',
  },
  // Each step's SPOT (its anchor, data/lesson18.ts) is its card WITH the drawing just above it (`<card id>_block`), so
  // the drawing the DO names is part of the step. The TAP TARGET stays the card (the house check: a DO that says
  // "pick" lists one). Seen 2026-12-15 (WK5-18): the spot is taller than a phone screen, and the guide engine keeps a
  // tap target whole and uncovered, so it shows the card and leaves the drawing above the screen. Showing the spot's
  // top first is a rule for the shared engine (src/features/lab/walkthrough/), asked of the session that owns it.
  taps: {
    judge_good: ['ew.18.e18_card_good'],
    find_bridge: ['ew.18.e18_card_bridge'],
    find_little: ['ew.18.e18_card_little'],
    find_ball: ['ew.18.e18_card_ball'],
    find_lifted: ['ew.18.e18_card_lifted'],
    set_up_bench: ['ew.18.e18_card_setup'],
    map_xlr: ['ew.18.e18_card_connectors'],
    test_cable: ['ew.18.e18_card_test'],
  },
};

const FINISH: GuideFinish = {
  walkIntro: {
    learn: 'What a good solder joint looks like, its common faults, and how a meter check confirms it.',
    next: 'You’ll judge drawn joints and connectors and see the reason behind each answer.',
  },
  abbreviations: { TS: 'tip and sleeve' },
  endNext: 'Next: the QUICK CHECKS have three questions on what you learned.',
  freePlay: 'You’ve done every guided step. Now try anything you like on this page.',
  steps: {
    judge_good: { doneLine: 'You picked the signs of a good joint.' },
    find_bridge: { doneLine: 'You found the solder bridge.' },
    find_little: { doneLine: 'You found too little solder on the joint.' },
    find_ball: { doneLine: 'You found the pad the solder never reached.' },
    find_lifted: { doneLine: 'You stopped work on the lifted pad.' },
    set_up_bench: { doneLine: 'You stopped to set up the bench first.' },
    map_xlr: { doneLine: 'You wired by the molded pin numbers.' },
    test_cable: { doneLine: 'You redid the joint with the stray strand.' },
  },
};

const SCREEN: ScreenGuide = {
  intro: {
    learning: 'What a good solder joint looks like, what the common faults look like, and how a meter check confirms what your eyes suggest.',
    start: 'Look at THE DRAWING and its KEY. Then in TRY IT, look at the drawing above the first card, “Joint on a resistor lead”, and pick what you would do.',
  },
  seeing: [
    'THE DRAWING: a joint cut through the middle (PAD, LEAD, SOLDER, TRACK, PART), the IRON IN STAND with the EXTRACTOR, the REAR of an XLR connector and an opened TS plug.',
    'The KEY explains the words the drawings share; a card’s own text explains anything else in its drawing.',
    'In TRY IT, each of the eight cards has its own drawing directly above it: a joint, a chip’s row of pads, the bench before work, the connectors, or a meter test.',
    'The card “Before the first joint” is marked STOP-WORK DECISION.',
  ],
  control: [
    'Each card: tap one of its answers. Its reason appears, and a wrong pick can be changed.',
    'The drawings are still pictures: nothing on this page heats, solders or measures.',
    'Below the cards: three QUICK CHECKS, then TAKEAWAY and MORE DETAIL.',
  ],
  changes: [
    'A right pick puts ✓ before the card’s title; a wrong pick explains what would go wrong and never locks the card.',
    'Each drawing shows one clear fault or none. A real joint can have several faults at once.',
    'When every card is right, “Every card is answered correctly.” shows under the cards.',
  ],
  teaches: [
    'In a good joint, the solder has flowed onto both the pad and the lead. Lead-free solder can look dull and still be sound.',
    'How a joint looks is a clue; a meter check, with the work unplugged from everything, confirms it.',
    'Read XLR pin numbers where they are molded on the connector: seen from the REAR, the pin layout is a mirror image of a FRONT chart.',
    'Fume extraction, eye protection and the iron stand come before the first joint. This page gives you knowledge. Using a real iron also takes practice, with training and supervision.',
  ],
  tryThis: [
    'Compare the four joint drawings: where has the solder reached the PAD, and where is the PAD bare?',
    'On “Wiring an XLR and a TS plug”, find pin 1 in the REAR drawing and in the one marked CHART: FRONT. The pin is on opposite sides in the two drawings.',
    'On “Testing the finished cable”, follow the stray STRAND from cup 2 to cup 3, then follow each probe’s lead to its jack on the METER.',
  ],
};

export const GUIDE_18: EwGuide = { num: 18, map: MAP, finish: FINISH, screen: SCREEN };
