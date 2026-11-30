/**
 * Lesson 11 — Systematic electrical and audio troubleshooting (Grounding &
 * Electrical Fundamentals, Phase 4 group C). A reading / decision page (no
 * live display, so no Rack Unit):
 *
 *   THE DRAWING  the fault tree (art/faultTree): the hazard check first, the
 *                stop-work path, the evidence card, the one-variable test and
 *                verify and document, with the lesson's KEY in the same frame.
 *   TRY IT       the CASES list and one case open below it. In the shock case
 *                (a stop-work decision) every diagnostic choice stays closed
 *                until the stop choice is picked; the page itself — PREV,
 *                NEXT, CONTENTS — always moves (plan §3 row 2).
 *   QUICK CHECKS three; the page marks itself done once every one is right.
 *
 * Case panels are text: no person is drawn touching gear (D10). Scoring is by
 * choice id; speed never scores.
 */
import { useState } from 'react';
import type { PageCtx } from '../../kit/PagedLab';
import { WalkthroughHost } from '../../../../features/lab/walkthrough/WalkthroughHost';
import { useWalkState } from '../../../../features/lab/walkthrough/useWalkState';
import type { WalkBinding, WalkSetters } from '../../../../features/lab/walkthrough/types';
import { LESSON_11 } from '../data/lesson11';
import { FaultTreeFigure } from '../art/faultTree/scene';
import { GROUNDING_SCREEN_GUIDES_C } from '../groundingScreenGuidesC';
import { CardLessonFrame, PickCards, useAnswers } from './DecisionCards';
import { L11_LAYOUT, L11_STOP_FIRST_CARD, TOUR_TITLES_C, cardLessonWalk } from './cardWalk';

const L = LESSON_11;
const WALK = cardLessonWalk(L, L11_LAYOUT, TOUR_TITLES_C[11], GROUNDING_SCREEN_GUIDES_C.l11_troubleshooting?.intro);
/** No setters: every open and every answer is the learner's own (no "Show me"). */
const NO_SETTERS: WalkSetters = {};

export function Lesson11Page({ ctx, walkHost = false }: { ctx: PageCtx; walkHost?: boolean }) {
  const [answers, pick] = useAnswers();
  const [openId, setOpenId] = useState<string | undefined>(undefined);
  const walkState = useWalkState({ card: openId });
  const walk: WalkBinding = { walk: WALK, state: walkState, setters: NO_SETTERS };
  return (
    <>
      <CardLessonFrame lesson={L} ctx={ctx} checksAnchor={L11_LAYOUT.checks} figure={<FaultTreeFigure keyItems={L.figure.key} a11yLabel={L.figure.caption} />}>
        <PickCards
          lesson={L}
          layout={L11_LAYOUT}
          openId={openId}
          onOpen={setOpenId}
          answers={answers}
          onPick={pick}
          listHead="CASES · OPEN ONE"
          pickPrompt="Open a case from the list to read its evidence."
          detailsHead="EVIDENCE"
          stopFirstId={L11_STOP_FIRST_CARD}
        />
      </CardLessonFrame>
      {walkHost ? <WalkthroughHost binding={walk} /> : null}
    </>
  );
}
