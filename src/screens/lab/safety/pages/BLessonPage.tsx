/**
 * Pro Audio Safety Lab, page group B: ONE card-lesson page, parametrized
 * (Lessons 9 to 14). A reading / decision page, not a Rack Unit (no live
 * display): the Grounding lab's CardLessonFrame (WHY THIS MATTERS, KEY IDEAS,
 * THE DRAWING with its KEY, TRY IT, QUICK CHECKS, takeaway, glossary chips,
 * closed MORE DETAIL) around this lab's pick-mode cards (BCardParts.tsx).
 *
 * The page marks itself done once every card AND every quick check is
 * answered correctly (the lab's rule, as in group A's SafetyCardLessonPage:
 * "its hands-on part and every quick check"). Nothing is saved as credit
 * here: the credit wiring is a later phase. The walk gets NO setters, so
 * "Show me" never opens or answers a card: every safety decision is the
 * learner's own. PREV / NEXT / CONTENTS belong to the lab shell and always move.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, Text } from 'react-native';
import { colors, fonts } from '../../../../theme/tokens';
import type { PageCtx } from '../../kit/PagedLab';
import { WalkthroughHost } from '../../../../features/lab/walkthrough/WalkthroughHost';
import { useWalkState } from '../../../../features/lab/walkthrough/useWalkState';
import type { WalkBinding, WalkSetters } from '../../../../features/lab/walkthrough/types';
import { CardLessonFrame, isRight, useAnswers, type Answers } from '../../grounding/pages/DecisionCards';
import type { SafetyLessonDef } from '../labTypes';
import { BPickCards, BPickedCard, asCardLesson, type ClockRow } from './BCardParts';
import { lessonCards, type BLayout } from './bWalk';
import { SAFETY_WALKS } from './safetyGuides';

/** No setters: every open and every answer is the learner's own (no "Show me"). */
const NO_SETTERS: WalkSetters = {};

export type FigureState = { openId: string | undefined; onOpen: (cardId: string) => void; answers: Answers };

export type BLessonConfig = {
  lesson: SafetyLessonDef;
  layout: BLayout;
  listHead: string;
  pickPrompt: string;
  detailsHead: string;
  clock?: ClockRow;
  /** The lesson's drawing; it gets the lesson's own figure.key from the frame's caller. */
  figure: (s: FigureState) => ReactNode;
};

export function makeBLessonPage(cfg: BLessonConfig) {
  const L = cfg.lesson;
  const WALK = SAFETY_WALKS[L.num];
  const CARDS = lessonCards(L);
  return function BLessonPage({ ctx, walkHost = false }: { ctx: PageCtx; walkHost?: boolean }) {
    const [answers, pick] = useAnswers();
    const [openId, setOpenId] = useState<string | undefined>(undefined);
    // EVERY OPEN IS A CHANGE THE GUIDE SEES (audit pass 2, S2-002): a card that was already open reported no
    // change when it was tapped again, so its "Open …" step could not finish. `opens` counts the taps.
    const [opens, setOpens] = useState(0);
    const onOpen = (id: string) => {
      setOpenId(id);
      setOpens((n) => n + 1);
    };
    // Where the open card was opened FROM, so it is drawn beside that (pass-1 redo 2026-12-14, S-CODE-004;
    // Lessons 9 and 10): a scene or item tapped on the drawing opens its card right under the drawing (the
    // slot under the list is a whole list further down and nothing scrolls to it); a card opened from the
    // list, or by EARLIER / LATER, opens under the list, as before. One card, in one place.
    const [openedOn, setOpenedOn] = useState<'drawing' | 'list'>('list');
    const openFromDrawing = (id: string) => {
      setOpenedOn('drawing');
      onOpen(id);
    };
    const openFromList = (id: string) => {
      setOpenedOn('list');
      onOpen(id);
    };
    const open = CARDS.find((c) => c.id === openId);
    const underDrawing = !!open && openedOn === 'drawing';
    const walkState = useWalkState({ card: openId, opens });
    const walk: WalkBinding = { walk: WALK, state: walkState, setters: NO_SETTERS };

    // Done = every card right AND every quick check right (group A's rule).
    // The frame reports the checks through its markDone; the page marks once both are met.
    const [checksRight, setChecksRight] = useState(false);
    const cardsRight = CARDS.every((c) => isRight(answers, c.id, c.correctId));
    const frameCtx: PageCtx = { ...ctx, isDone: ctx.isDone || checksRight, markDone: () => setChecksRight(true) };
    useEffect(() => {
      if (checksRight && cardsRight && !ctx.isDone) ctx.markDone();
      // ctx.markDone is stable per page; isDone guards a second mark
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [checksRight, cardsRight]);

    const pickedUnderDrawing = open && underDrawing ? <BPickedCard key={open.id} layout={cfg.layout} card={open} answers={answers} onPick={pick} detailsHead={cfg.detailsHead} /> : null;
    return (
      <>
        {/* The card opened from the drawing goes under the drawing AND its caption (the frame's afterCaption slot): the caption stays with the picture. */}
        <CardLessonFrame lesson={asCardLesson(L)} ctx={frameCtx} checksAnchor={cfg.layout.checks} figure={cfg.figure({ openId, onOpen: openFromDrawing, answers })} afterCaption={pickedUnderDrawing}>
          <BPickCards
            lesson={L}
            layout={cfg.layout}
            openId={openId}
            onOpen={openFromList}
            openElsewhere={underDrawing}
            answers={answers}
            onPick={pick}
            listHead={cfg.listHead}
            pickPrompt={cfg.pickPrompt}
            detailsHead={cfg.detailsHead}
            clock={cfg.clock}
          />
          {checksRight && !cardsRight ? <Text style={styles.remaining}>The quick checks are done. Answer every card above correctly to finish the lesson.</Text> : null}
        </CardLessonFrame>
        {walkHost ? <WalkthroughHost binding={walk} /> : null}
      </>
    );
  };
}

const styles = StyleSheet.create({
  remaining: { color: colors.amber, fontFamily: fonts.barlowMedium, fontSize: 13.5, lineHeight: 19 },
});
