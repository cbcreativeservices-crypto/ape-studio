/**
 * Pro Audio Safety Lab — page group A: the card lessons 1, 3, 4, 5, 6 and 8
 * (owner build go 2026-12-01). One shared page, parametrized per lesson. A
 * reading / decision page (no live display, so no Rack Unit), built on the
 * Grounding lab's owner-approved card pattern (grounding/pages/DecisionCards):
 *
 *   WHY THIS MATTERS · KEY IDEAS · THE DRAWING (the figure with its KEY in the
 *   same frame) · TRY IT (every card on the page; a critical card carries the
 *   STOP-WORK DECISION banner and a wrong pick on it, or a dangerous choice,
 *   is explained in a STOP WORK box; a wrong answer explains and never locks)
 *   · QUICK CHECKS · TAKEAWAY · glossary chips (none when the lesson lists
 *   none) · MORE DETAIL (closed).
 *
 * The page marks itself done once every card AND every quick check is
 * answered correctly (the lab's rule: "its hands-on part and every quick
 * check"). PREV / NEXT always move: nothing here blocks the shell.
 *
 * LESSON 3, THE GUIDE STARTS FROM "AS FOUND" (owner answer B8, 2026-12-15):
 * the guide's NOTICE lines read the status tags ("The ROUTING tag still reads
 * UNVERIFIED"), which is only true if the cards are unanswered. So starting
 * the guide on Lesson 3 clears the cards' shown answers (`resetOnGuide`). A
 * card answered correctly BEFORE that still counts toward done (`everRight`):
 * starting a guide never costs the student finished work.
 *
 * Every word the learner reads comes from the lesson data; this file adds
 * only chrome. No sound, no motion. Progress: local only (credit is a later
 * phase). Card anchors follow safetyCardWalkA.ts; the stack of cards is the
 * smallest copy of Grounding's StackCards (its anchor helpers are fixed to
 * the 'ge.' prefix).
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../../../../theme/tokens';
import type { PageCtx } from '../../kit/PagedLab';
import { WalkAnchor } from '../../../../features/lab/walkthrough/WalkAnchor';
import { WalkthroughHost } from '../../../../features/lab/walkthrough/WalkthroughHost';
import { useWalkState } from '../../../../features/lab/walkthrough/useWalkState';
import { useWalkUp } from '../../../../features/lab/walkthrough/walkFocus';
import type { Walk, WalkBinding, WalkSetters } from '../../../../features/lab/walkthrough/types';
import { CardLessonFrame, DecisionCardView, isRight, type Answers } from '../../grounding/pages/DecisionCards';
import type { LessonDef } from '../../grounding/labTypes';
import type { DecisionCard, SafetyLessonDef } from '../labTypes';
import { SAFETY_LESSON_01 } from '../data/lesson01';
import { SAFETY_LESSON_03 } from '../data/lesson03';
import { SAFETY_LESSON_04 } from '../data/lesson04';
import { SAFETY_LESSON_05 } from '../data/lesson05';
import { SAFETY_LESSON_06 } from '../data/lesson06';
import { SAFETY_LESSON_08 } from '../data/lesson08';
import { SAFETY_SCREEN_GUIDES_A } from '../safetyScreenGuidesA';
import { RehearsalRoomFigure } from '../art/rehearsalRoom/scene';
import { MonitorPathFigure } from '../art/monitorPath/scene';
import { SPIKE_CARD, monitorRight } from '../art/monitorPath/geometry';
import { PpePanelsFigure } from '../art/ppePanels/scene';
import { panelsRight } from '../art/ppePanels/geometry';
import { LoadInFigure } from '../art/loadIn/scene';
import { VenuePlanFigure } from '../art/venuePlan/scene';
import { DockRouteFigure } from '../art/dockRoute/scene';
import {
  DETAILS_HEAD_SA, SA01_LAYOUT, SA03_LAYOUT, SA04_LAYOUT, SA05_LAYOUT, SA06_LAYOUT, SA08_LAYOUT,
  cardAnchor, cardWalkValue, choicesAnchor, lessonCards, type SafetyStackLayout,
} from './safetyCardWalkA';
import { SAFETY_WALKS } from './safetyGuides';

/** No setters: every card choice is the learner's own (no "Show me"). */
const NO_SETTERS: WalkSetters = {};

/** The safety lesson in the Grounding frame's shape (same fields; only the
 *  id union differs, and the frame never reads the id). */
const asCardLesson = (l: SafetyLessonDef): LessonDef => l as unknown as LessonDef;

/* ── every card on the page, with the safety anchors ─────────────────────── */

function SafetyStackCards({
  lesson,
  layout,
  answers,
  onPick,
  detailsHead,
}: {
  lesson: SafetyLessonDef;
  layout: SafetyStackLayout;
  answers: Answers;
  onPick: (cardId: string, choiceId: string) => void;
  detailsHead: string;
}) {
  const cards = lessonCards(lesson);
  const byId = useMemo(() => Object.fromEntries(cards.map((c) => [c.id, c])) as Record<string, DecisionCard>, [cards]);
  const firstId = cards[0]?.id;
  const firstCritical = cards.find((c) => c.critical)?.id;
  const allRight = cards.length > 0 && cards.every((c) => isRight(answers, c.id, c.correctId));
  return (
    <View style={styles.cards}>
      {layout.groups.map((g) => (
        <WalkAnchor key={g.anchor} id={g.anchor} style={styles.cards}>
          {g.heading ? <Text style={styles.groupHead}>{g.heading}</Text> : null}
          {g.cardIds.map((id) => {
            const card = byId[id];
            if (!card) return null;
            return (
              <DecisionCardView
                key={id}
                card={card}
                tried={answers[id] ?? []}
                onPick={(cid) => onPick(id, cid)}
                detailsHead={detailsHead}
                anchors={{
                  card: cardAnchor(layout.num, id),
                  choices: [choicesAnchor(layout.num, id), ...(id === firstId ? [layout.firstChoices] : [])],
                  stop: id === firstCritical ? layout.firstStop : undefined,
                }}
              />
            );
          })}
        </WalkAnchor>
      ))}
      {allRight ? <Text style={styles.allRight}>✓ Every card is answered correctly.</Text> : null}
    </View>
  );
}

/* ── the shared page ─────────────────────────────────────────────────────── */

function SafetyCardLessonPage({
  ctx,
  walkHost,
  lesson,
  layout,
  walk,
  figure,
  resetOnGuide = false,
}: {
  ctx: PageCtx;
  walkHost: boolean;
  lesson: SafetyLessonDef;
  layout: SafetyStackLayout;
  walk: Walk;
  /** `report` publishes one more value in the page's walk state (Lesson 6: the BEFORE / AFTER view).
   *  `lastCard` is the card the student answered last (Lesson 3: the FEEDBACK FAULT marker). */
  figure: (answers: Answers, report: (name: string, value: string) => void, lastCard: string | null) => ReactNode;
  /** Lesson 3 (B8): starting the guide clears the cards' shown answers, so its NOTICE lines are true. */
  resetOnGuide?: boolean;
}) {
  const L = lesson;
  const CARDS = lessonCards(L);
  // The answers behave exactly like the shared useAnswers (grounding/pages/DecisionCards: a pick moves to the
  // end of the card's tries); they are kept here so the guide's start can clear them (B8).
  const [answers, setAnswers] = useState<Answers>({});
  const pickAnswer = (qid: string, cid: string) => setAnswers((a) => ({ ...a, [qid]: [...(a[qid] ?? []).filter((x) => x !== cid), cid] }));
  /** The card answered last (null after a guide reset). */
  const [lastCard, setLastCard] = useState<string | null>(null);
  /** Cards answered correctly at least once on this visit: they keep counting toward done after a guide reset. */
  const [everRight, setEverRight] = useState<Readonly<Record<string, true>>>({});
  // EVERY PICK IS A CHANGE THE GUIDE SEES (audit pass 2, S2-001): the guide checks a step only after the page
  // reports a change, and a card already answered correctly reported none when it was picked again. A student
  // who answered a card during the Tour then met its step and could not finish it. `picks` counts the taps.
  const [picks, setPicks] = useState(0);
  const pick = (q: string, c: string) => {
    pickAnswer(q, c);
    setPicks((n) => n + 1);
    setLastCard(q);
    if (CARDS.some((k) => k.id === q && k.correctId === c)) setEverRight((r) => (r[q] ? r : { ...r, [q]: true }));
  };
  // B8: the guide has just come up on this page (false → true): show the cards unanswered.
  const walkUp = useWalkUp();
  const wasUp = useRef(false);
  useEffect(() => {
    if (resetOnGuide && walkHost && walkUp && !wasUp.current) {
      setAnswers((a) => (Object.keys(a).length ? {} : a));
      setLastCard(null);
    }
    wasUp.current = walkUp;
    // only the guide coming up matters here
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [walkUp]);
  const [reported, setReported] = useState<Record<string, string>>({});
  const report = (name: string, value: string) => setReported((r) => (r[name] === value ? r : { ...r, [name]: value }));
  const walkState = useWalkState({ ...Object.fromEntries(CARDS.map((c) => [c.id, cardWalkValue(c, answers[c.id])])), picks, ...reported });
  const binding: WalkBinding = { walk, state: walkState, setters: NO_SETTERS };

  // Done = every card right AND every quick check right. The frame reports
  // the checks through its markDone; the page marks once both are met.
  const [checksRight, setChecksRight] = useState(false);
  const cardsRight = CARDS.every((c) => isRight(answers, c.id, c.correctId) || everRight[c.id] === true);
  const frameCtx: PageCtx = { ...ctx, isDone: ctx.isDone || checksRight, markDone: () => setChecksRight(true) };
  useEffect(() => {
    if (checksRight && cardsRight && !ctx.isDone) ctx.markDone();
    // ctx.markDone is stable per page; isDone guards a second mark
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checksRight, cardsRight]);

  return (
    <>
      <CardLessonFrame lesson={asCardLesson(L)} ctx={frameCtx} checksAnchor={layout.checks} figure={figure(answers, report, lastCard)}>
        <SafetyStackCards lesson={L} layout={layout} answers={answers} onPick={pick} detailsHead={DETAILS_HEAD_SA[L.num] ?? 'WHAT YOU SEE'} />
        {checksRight && !cardsRight ? <Text style={styles.remaining}>The quick checks are done. Answer every card above correctly to finish the lesson.</Text> : null}
      </CardLessonFrame>
      {walkHost ? <WalkthroughHost binding={binding} /> : null}
    </>
  );
}

/* ── the six lessons ─────────────────────────────────────────────────────── */

const G = SAFETY_SCREEN_GUIDES_A;
const WALK_01 = SAFETY_WALKS[1];
const WALK_03 = SAFETY_WALKS[3];
const WALK_04 = SAFETY_WALKS[4];
const WALK_05 = SAFETY_WALKS[5];
const WALK_06 = SAFETY_WALKS[6];
const WALK_08 = SAFETY_WALKS[8];

type PageProps = { ctx: PageCtx; walkHost?: boolean };

export function SafetyLesson01Page({ ctx, walkHost = false }: PageProps) {
  const L = SAFETY_LESSON_01;
  return (
    <SafetyCardLessonPage
      ctx={ctx}
      walkHost={walkHost}
      lesson={L}
      layout={SA01_LAYOUT}
      walk={WALK_01}
      figure={() => <RehearsalRoomFigure keyItems={L.figure.key} a11yLabel={L.figure.caption} points={L.points} />}
    />
  );
}

export function SafetyLesson03Page({ ctx, walkHost = false }: PageProps) {
  const L = SAFETY_LESSON_03;
  return (
    <SafetyCardLessonPage
      ctx={ctx}
      walkHost={walkHost}
      lesson={L}
      layout={SA03_LAYOUT}
      walk={WALK_03}
      resetOnGuide
      figure={(answers, _report, lastCard) => {
        const cards = lessonCards(L);
        const right = monitorRight((id) => {
          const c = cards.find((x) => x.id === id);
          return !!c && isRight(answers, c.id, c.correctId);
        });
        return <MonitorPathFigure keyItems={L.figure.key} a11yLabel={L.figure.caption} right={right} faultLit={lastCard === SPIKE_CARD} />;
      }}
    />
  );
}

export function SafetyLesson04Page({ ctx, walkHost = false }: PageProps) {
  const L = SAFETY_LESSON_04;
  return (
    <SafetyCardLessonPage
      ctx={ctx}
      walkHost={walkHost}
      lesson={L}
      layout={SA04_LAYOUT}
      walk={WALK_04}
      figure={(answers) => {
        // a panel fills in only once its card is answered right (owner answer R7, 2026-12-20)
        const cards = lessonCards(L);
        const right = panelsRight((id) => {
          const c = cards.find((x) => x.id === id);
          return !!c && isRight(answers, c.id, c.correctId);
        });
        return <PpePanelsFigure keyItems={L.figure.key} a11yLabel={L.figure.caption} right={right} />;
      }}
    />
  );
}

const L05_TITLES: Readonly<Record<string, string>> = Object.fromEntries(lessonCards(SAFETY_LESSON_05).map((c) => [c.id, c.title]));

export function SafetyLesson05Page({ ctx, walkHost = false }: PageProps) {
  const L = SAFETY_LESSON_05;
  return (
    <SafetyCardLessonPage
      ctx={ctx}
      walkHost={walkHost}
      lesson={L}
      layout={SA05_LAYOUT}
      walk={WALK_05}
      figure={() => <LoadInFigure keyItems={L.figure.key} a11yLabel={L.figure.caption} cardTitles={L05_TITLES} />}
    />
  );
}

export function SafetyLesson06Page({ ctx, walkHost = false }: PageProps) {
  const L = SAFETY_LESSON_06;
  return (
    <SafetyCardLessonPage
      ctx={ctx}
      walkHost={walkHost}
      lesson={L}
      layout={SA06_LAYOUT}
      walk={WALK_06}
      figure={(_answers, report) => <VenuePlanFigure keyItems={L.figure.key} a11yLabel={L.figure.caption} onView={(v) => report('view', v)} />}
    />
  );
}

export function SafetyLesson08Page({ ctx, walkHost = false }: PageProps) {
  const L = SAFETY_LESSON_08;
  return (
    <SafetyCardLessonPage
      ctx={ctx}
      walkHost={walkHost}
      lesson={L}
      layout={SA08_LAYOUT}
      walk={WALK_08}
      figure={() => <DockRouteFigure keyItems={L.figure.key} a11yLabel={L.figure.caption} />}
    />
  );
}

const styles = StyleSheet.create({
  cards: { gap: 12 },
  groupHead: { color: colors.textMuted, fontFamily: fonts.oswaldMedium, fontSize: 11.5, letterSpacing: 1.4 },
  allRight: { color: colors.green, fontFamily: fonts.barlowSemiBold, fontSize: 14, lineHeight: 20 },
  remaining: { color: colors.amber, fontFamily: fonts.barlowMedium, fontSize: 13.5, lineHeight: 19 },
});
