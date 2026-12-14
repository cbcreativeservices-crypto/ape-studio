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
import { useState } from 'react';
import type { PageCtx } from '../../kit/PagedLab';
import { WalkthroughHost } from '../../../../features/lab/walkthrough/WalkthroughHost';
import { useWalkState } from '../../../../features/lab/walkthrough/useWalkState';
import type { WalkBinding, WalkSetters } from '../../../../features/lab/walkthrough/types';
import { LESSON_05 } from '../data/lesson05';
import { ProtectionFigure } from '../art/protection/scene';
import { CardLessonFrame, StackCards, useAnswers } from './DecisionCards';
import { L05_LAYOUT, cardWalkValue, lessonCards } from './cardWalk';
import { GROUNDING_WALKS } from './groundingGuides';

const L = LESSON_05;
const CARDS = lessonCards(L);
const WALK = GROUNDING_WALKS[5];
/** No setters: every verdict and match is the learner's own (no "Show me"). */
const NO_SETTERS: WalkSetters = {};

export function Lesson05Page({ ctx, walkHost = false }: { ctx: PageCtx; walkHost?: boolean }) {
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
