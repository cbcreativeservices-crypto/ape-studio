/**
 * Electronics Workbench lab, Lesson 18: the drawings for the cards page
 * (pages/CardsLessonPage.tsx through pages/registry.tsx CARD_FIGURES).
 *   figure()        the lesson's reference drawing with its KEY
 *   cardFigure(id)  the drawing shown directly above that card (all eight
 *                   cards have one; an unknown id draws nothing)
 */
import type { CardFigures } from '../../pages/registry';
import { LESSON_18 } from '../../data/lesson18';
import { CARD_SPECS } from './geometry';
import { CardDrawing, SolderFigure } from './scene';

export const LESSON_18_FIGURES: CardFigures = {
  figure: () => <SolderFigure keyItems={LESSON_18.figure.key} a11yLabel={LESSON_18.figure.caption} />,
  cardFigure: (cardId: string) => (cardId in CARD_SPECS ? <CardDrawing cardId={cardId} /> : null),
};
