/**
 * Lesson 5 — Faults, protection and inspection (Grounding & Electrical
 * Fundamentals, Phase 4 group C). A reading / decision page (no live display,
 * so no Rack Unit):
 *
 *   THE DRAWING  the three protection devices and what each watches, a
 *                conceptual L / N / PE path with a leakage path, and the
 *                inspection points and verdicts (art/protection), with the
 *                lesson's KEY in the same frame.
 *   TRY IT       seven INSPECTION CARDS (KEEP / REMOVE / ESCALATE; five are
 *                stop-work decisions) and four MATCH THE PROTECTION cards,
 *                all on the page (stack layout).
 *   QUICK CHECKS three; the page marks itself done once every one is right.
 *
 * No repair steps, no trip numbers, no live testing (data/lesson05.ts). The
 * page adds only chrome. No sound. Progress: local only.
 */
import type { PageCtx } from '../../kit/PagedLab';
import { WalkthroughHost } from '../../../../features/lab/walkthrough/WalkthroughHost';
import { useWalkState } from '../../../../features/lab/walkthrough/useWalkState';
import type { WalkBinding, WalkSetters } from '../../../../features/lab/walkthrough/types';
import { LESSON_05 } from '../data/lesson05';
import { ProtectionFigure } from '../art/protection/scene';
import { GROUNDING_SCREEN_GUIDES_C } from '../groundingScreenGuidesC';
import { CardLessonFrame, StackCards, useAnswers } from './DecisionCards';
import { L05_LAYOUT, TOUR_TITLES_C, cardLessonWalk, cardWalkValue, lessonCards } from './cardWalk';

const L = LESSON_05;
const CARDS = lessonCards(L);
const WALK = cardLessonWalk(L, L05_LAYOUT, TOUR_TITLES_C[5], GROUNDING_SCREEN_GUIDES_C.l05_faults_protection?.intro);
/** No setters: every verdict and match is the learner's own (no "Show me"). */
const NO_SETTERS: WalkSetters = {};

export function Lesson05Page({ ctx, walkHost = false }: { ctx: PageCtx; walkHost?: boolean }) {
  const [answers, pick] = useAnswers();
  const walkState = useWalkState(Object.fromEntries(CARDS.map((c) => [c.id, cardWalkValue(c, answers[c.id])])));
  const walk: WalkBinding = { walk: WALK, state: walkState, setters: NO_SETTERS };
  return (
    <>
      <CardLessonFrame lesson={L} ctx={ctx} checksAnchor={L05_LAYOUT.checks} figure={<ProtectionFigure keyItems={L.figure.key} a11yLabel={L.figure.caption} />}>
        <StackCards
          lesson={L}
          layout={L05_LAYOUT}
          answers={answers}
          onPick={pick}
          detailsHead={(c) => (c.id.startsWith('l05_match_') ? 'THE FAULT' : 'WHAT YOU SEE')}
        />
      </CardLessonFrame>
      {walkHost ? <WalkthroughHost binding={walk} /> : null}
    </>
  );
}
