/**
 * Pro Audio Safety Lab, page group B: Lessons 9 to 14, each a card lesson
 * (BLessonPage.tsx) with its own drawing (art/b_*). Every drawing gets the
 * lesson's own figure.key, so the KEY inside the frame is the lesson's.
 *
 *   9  ScenesFigure: six scene cards; tap a scene to open its card; hazard
 *      cues show after a choice.
 *   10 ItemsFigure: eleven numbered items; tap one to open its card; its
 *      response tag shows after a choice. The contact card is stop-first.
 *   11 ErgoFigure: the workstation and the shift timeline; the display, the
 *      controller, the break / swap slots and the driver line follow the
 *      learner's answers (B9, 2026-12-15: each studio card draws its fix).
 *   12 FestivalFigure: the site plan, the fictional weather and the day's
 *      timeline, in array order; EARLIER / LATER step the day (nothing is
 *      timed). The heat-stroke and thunder cards are stop-first.
 *   13 ConversationFigure: the open request in a speech box and the loop.
 *   14 TheaterMapFigure: the Juniper Street Theater map with its KEY; the
 *      list has two sections, FIND IT BEFORE WORK, then the emergencies.
 */
import { SAFETY_LESSON_09 } from '../data/lesson09';
import { SAFETY_LESSON_10 } from '../data/lesson10';
import { SAFETY_LESSON_11 } from '../data/lesson11';
import { SAFETY_LESSON_12 } from '../data/lesson12';
import { SAFETY_LESSON_13 } from '../data/lesson13';
import { SAFETY_LESSON_14 } from '../data/lesson14';
import { ScenesFigure } from '../art/b_scenes/scene';
import { ItemsFigure } from '../art/b_items/scene';
import { ErgoFigure } from '../art/b_ergo/scene';
import { FestivalFigure } from '../art/b_festival/scene';
import { halfOf, THUNDER_AGAIN_CARD, timeOf } from '../art/b_festival/geometry';
import { ConversationFigure } from '../art/b_conversation/scene';
import { TheaterMapFigure } from '../art/b_theater/scene';
import { isRight } from '../../grounding/pages/DecisionCards';
import { makeBLessonPage } from './BLessonPage';
import { B09_LAYOUT, B10_LAYOUT, B11_LAYOUT, B12_LAYOUT, B13_LAYOUT, B14_LAYOUT, lessonCards } from './bWalk';

const right = (answers: Parameters<typeof isRight>[0], id: string) => {
  const c = [...lessonCards(SAFETY_LESSON_11)].find((x) => x.id === id);
  return !!c && isRight(answers, c.id, c.correctId);
};

/** Is this card of a Group B lesson answered right? (The drawing shows a cue, a tag or a reading only then.) */
const rightIn = (lesson: Parameters<typeof lessonCards>[0], answers: Parameters<typeof isRight>[0], id: string) => {
  const c = [...lessonCards(lesson)].find((x) => x.id === id);
  return !!c && isRight(answers, c.id, c.correctId);
};

export const SafetyLesson09Page = makeBLessonPage({
  lesson: SAFETY_LESSON_09,
  layout: B09_LAYOUT,
  listHead: 'SCENES AND THE TASK CARD · OPEN ONE',
  pickPrompt: 'Tap a scene on the drawing, or open a card from this list, to read the situation.',
  detailsHead: 'THE SCENE',
  figure: ({ openId, onOpen, answers }) => (
    <ScenesFigure keyItems={SAFETY_LESSON_09.figure.key} a11yLabel={SAFETY_LESSON_09.figure.caption} answers={answers} openId={openId} onOpen={onOpen} isRight={(id) => rightIn(SAFETY_LESSON_09, answers, id)} />
  ),
});

export const SafetyLesson10Page = makeBLessonPage({
  lesson: SAFETY_LESSON_10,
  layout: B10_LAYOUT,
  listHead: 'THE ITEMS · OPEN ONE',
  pickPrompt: 'Tap an item on the drawing, or open one from this list, to choose its response.',
  detailsHead: 'WHAT YOU SEE',
  figure: ({ openId, onOpen, answers }) => (
    <ItemsFigure keyItems={SAFETY_LESSON_10.figure.key} a11yLabel={SAFETY_LESSON_10.figure.caption} answers={answers} openId={openId} onOpen={onOpen} isRight={(id) => rightIn(SAFETY_LESSON_10, answers, id)} />
  ),
});

export const SafetyLesson11Page = makeBLessonPage({
  lesson: SAFETY_LESSON_11,
  layout: B11_LAYOUT,
  listHead: 'STUDIO AND SHIFT CARDS · OPEN ONE',
  pickPrompt: 'Open a card from this list to read the situation.',
  detailsHead: 'THE SITUATION',
  figure: ({ answers }) => (
    <ErgoFigure
      keyItems={SAFETY_LESSON_11.figure.key}
      a11yLabel={SAFETY_LESSON_11.figure.caption}
      shiftFixed={right(answers, 's11_card_shift')}
      driverFixed={right(answers, 's11_card_driver')}
      displayFixed={right(answers, 's11_card_display')}
      reachFixed={right(answers, 's11_card_reach')}
    />
  ),
});

export const SafetyLesson12Page = makeBLessonPage({
  lesson: SAFETY_LESSON_12,
  layout: B12_LAYOUT,
  listHead: 'THE DAY · STEP THROUGH',
  pickPrompt: 'Tap LATER to start the day, or open any step from this list.',
  detailsHead: 'WHAT IS HAPPENING',
  clock: { label: (c) => `${timeOf(c.title)} ${halfOf(c.title)}` },
  figure: ({ openId, answers }) => (
    <FestivalFigure keyItems={SAFETY_LESSON_12.figure.key} a11yLabel={SAFETY_LESSON_12.figure.caption} cards={lessonCards(SAFETY_LESSON_12)} openId={openId} thunderAgainRight={rightIn(SAFETY_LESSON_12, answers, THUNDER_AGAIN_CARD)} />
  ),
});

export const SafetyLesson13Page = makeBLessonPage({
  lesson: SAFETY_LESSON_13,
  layout: B13_LAYOUT,
  listHead: 'REQUESTS · OPEN ONE',
  pickPrompt: 'Open a request from this list to see it here and on the drawing.',
  detailsHead: 'THE REQUEST',
  figure: ({ openId }) => (
    <ConversationFigure
      keyItems={SAFETY_LESSON_13.figure.key}
      a11yLabel={SAFETY_LESSON_13.figure.caption}
      openId={openId}
      critical={!!lessonCards(SAFETY_LESSON_13).find((c) => c.id === openId)?.critical}
    />
  ),
});

export const SafetyLesson14Page = makeBLessonPage({
  lesson: SAFETY_LESSON_14,
  layout: B14_LAYOUT,
  listHead: 'FIND IT, THEN RESPOND · OPEN ONE',
  pickPrompt: 'Open a card from this list. Start with FIND IT BEFORE WORK.',
  detailsHead: 'THE SITUATION',
  figure: () => <TheaterMapFigure keyItems={SAFETY_LESSON_14.figure.key} a11yLabel={SAFETY_LESSON_14.figure.caption} />,
});
