/**
 * Electronics Workbench lab, Lesson 1: the lesson's drawing for the cards
 * page (pages/CardsLessonPage.tsx through pages/registry.tsx CARD_FIGURES).
 * One drawing of the bench with its KEY; the lesson's cards have no drawings
 * of their own, so `cardFigure` is left out.
 */
import type { CardFigures } from '../../pages/registry';
import { LESSON_01 } from '../../data/lesson01';
import { BenchFigure } from './scene';

export const LESSON_01_FIGURES: CardFigures = {
  figure: () => <BenchFigure keyItems={LESSON_01.figure.key} a11yLabel={LESSON_01.figure.caption} />,
};
