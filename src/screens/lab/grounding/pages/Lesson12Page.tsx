/**
 * Lesson 12 — Safe operation and escalation (Grounding & Electrical
 * Fundamentals, Phase 4 group C). A reading / decision page (no live display,
 * so no Rack Unit):
 *
 *   THE DRAWING  the job timeline (Before, During, Shutdown), the emergency
 *                card and the six-part report card (art/jobTimeline), with
 *                the lesson's KEY in the same frame. No person is drawn (D10).
 *   TRY IT       the JOB AND SCENARIO CARDS list (setup to shutdown, then the
 *                rehearsal, studio, venue and outdoor scenarios, the
 *                emergency and the report) and one card open below it. Six
 *                are stop-work decisions.
 *   QUICK CHECKS three; the page marks itself done once every one is right.
 *
 * The practice report asks for nothing and saves nothing personal: it is a
 * card choice, like the others.
 */
import { useState } from 'react';
import type { PageCtx } from '../../kit/PagedLab';
import { WalkthroughHost } from '../../../../features/lab/walkthrough/WalkthroughHost';
import { useWalkState } from '../../../../features/lab/walkthrough/useWalkState';
import type { WalkBinding, WalkSetters } from '../../../../features/lab/walkthrough/types';
import { LESSON_12 } from '../data/lesson12';
import { JobTimelineFigure } from '../art/jobTimeline/scene';
import { GROUNDING_SCREEN_GUIDES_C } from '../groundingScreenGuidesC';
import { CardLessonFrame, PickCards, useAnswers } from './DecisionCards';
import { L12_LAYOUT, TOUR_TITLES_C, cardLessonWalk } from './cardWalk';

const L = LESSON_12;
const WALK = cardLessonWalk(L, L12_LAYOUT, TOUR_TITLES_C[12], GROUNDING_SCREEN_GUIDES_C.l12_safe_operation?.intro);
/** No setters: every open and every answer is the learner's own (no "Show me"). */
const NO_SETTERS: WalkSetters = {};

export function Lesson12Page({ ctx, walkHost = false }: { ctx: PageCtx; walkHost?: boolean }) {
  const [answers, pick] = useAnswers();
  const [openId, setOpenId] = useState<string | undefined>(undefined);
  const walkState = useWalkState({ card: openId });
  const walk: WalkBinding = { walk: WALK, state: walkState, setters: NO_SETTERS };
  return (
    <>
      <CardLessonFrame lesson={L} ctx={ctx} checksAnchor={L12_LAYOUT.checks} figure={<JobTimelineFigure keyItems={L.figure.key} a11yLabel={L.figure.caption} />}>
        <PickCards
          lesson={L}
          layout={L12_LAYOUT}
          openId={openId}
          onOpen={setOpenId}
          answers={answers}
          onPick={pick}
          listHead="JOB AND SCENARIO CARDS · OPEN ONE"
          pickPrompt="Open a card from the list to read the situation."
          detailsHead="THE SITUATION"
        />
      </CardLessonFrame>
      {walkHost ? <WalkthroughHost binding={walk} /> : null}
    </>
  );
}
