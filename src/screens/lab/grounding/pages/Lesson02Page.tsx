/**
 * Lesson 2 — Power sources, connectors and ratings (Grounding & Electrical
 * Fundamentals, Phase 4 group C). A reading / decision page (no live display,
 * so no Rack Unit):
 *
 *   THE DRAWING  generic connector faces (NEMA 5-15, IEC C13 / C14, a locking
 *                connector), the Class II mark and a DC supply rating label,
 *                with the lesson's KEY in the same frame (art/connectors).
 *   TRY IT       the eight matching cards, all on the page (stack layout):
 *                read every line of both labels, then decide. Two are
 *                stop-work decisions (the 120 V-only amplifier at 230 V, the
 *                missing ground pin).
 *   QUICK CHECKS three; the page marks itself done once every one is right.
 *
 * Every word the learner reads comes from data/lesson02.ts; the page adds
 * only chrome. No sound. Progress: local only (Phase 6 wires credit).
 */
import { useState } from 'react';
import type { PageCtx } from '../../kit/PagedLab';
import { WalkthroughHost } from '../../../../features/lab/walkthrough/WalkthroughHost';
import { useWalkState } from '../../../../features/lab/walkthrough/useWalkState';
import type { WalkBinding, WalkSetters } from '../../../../features/lab/walkthrough/types';
import { LESSON_02 } from '../data/lesson02';
import { ConnectorsFigure } from '../art/connectors/scene';
import { CardLessonFrame, StackCards, useAnswers } from './DecisionCards';
import { L02_LAYOUT, cardWalkValue, lessonCards } from './cardWalk';
import { GROUNDING_WALKS } from './groundingGuides';

const L = LESSON_02;
const CARDS = lessonCards(L);
const WALK = GROUNDING_WALKS[2];
/** No setters: every card choice is the learner's own (no "Show me"). */
const NO_SETTERS: WalkSetters = {};

export function Lesson02Page({ ctx, walkHost = false }: { ctx: PageCtx; walkHost?: boolean }) {
  const [answers, pickAnswer] = useAnswers();
  // Every pick is a change the guide sees: a card already answered reported none when picked again, so its
  // guide step could not finish (audit pass 2, S2-001). `picks` counts the taps.
  const [picks, setPicks] = useState(0);
  const pick = (q: string, c: string) => {
    pickAnswer(q, c);
    setPicks((n) => n + 1);
  };
  const walkState = useWalkState({ ...Object.fromEntries(CARDS.map((c) => [c.id, cardWalkValue(c, answers[c.id])])), picks });
  const walk: WalkBinding = { walk: WALK, state: walkState, setters: NO_SETTERS };
  return (
    <>
      <CardLessonFrame lesson={L} ctx={ctx} checksAnchor={L02_LAYOUT.checks} figure={<ConnectorsFigure keyItems={L.figure.key} a11yLabel={L.figure.caption} />}>
        <StackCards lesson={L} layout={L02_LAYOUT} answers={answers} onPick={pick} detailsHead={() => 'READ EVERY LINE'} />
      </CardLessonFrame>
      {walkHost ? <WalkthroughHost binding={walk} /> : null}
    </>
  );
}
