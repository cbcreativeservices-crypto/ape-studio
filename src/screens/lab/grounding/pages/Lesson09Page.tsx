/**
 * Lesson 9 — Cable routing for electrical performance (Grounding & Electrical
 * Fundamentals, Phase 4 group C). A reading / decision page: the top-down
 * stage plan is a DRAWING you tap, not a live display, so no Rack Unit.
 *
 *   THE DRAWING  the stage plan (art/stagePlan): four mic-line routes, each
 *                its own lane, the DI's balanced line, the feeder, the dimmer
 *                rack, the power tray and the coiled reel, with the lesson's
 *                KEY in the same frame. Tap a route letter (or the DI, the
 *                tray, the reel) to open its card; the RISK LABEL box says,
 *                in words, what the routing model gives once it is answered.
 *   TRY IT       the ROUTES list (the same cards, no drawing needed), one card
 *                open below it. A route opened on the PLAN opens right under
 *                the plan instead (audit G-C-011): one card, beside what
 *                opened it.
 *   QUICK CHECKS three; the page marks itself done once every one is right.
 *
 * Risk words come from engine/evaluateRouting (qualitative only: no dB, no
 * verdict on a system, no spacing distance; "no allowed route" escalates).
 */
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../../../../theme/tokens';
import type { PageCtx } from '../../kit/PagedLab';
import { WalkthroughHost } from '../../../../features/lab/walkthrough/WalkthroughHost';
import { useWalkState } from '../../../../features/lab/walkthrough/useWalkState';
import type { WalkBinding, WalkSetters } from '../../../../features/lab/walkthrough/types';
import { LESSON_09 } from '../data/lesson09';
import type { DecisionCard } from '../labTypes';
import { L09_BALANCE_OPTIONS, L09_ROUTES, RISK_LABEL, evaluateRouting, type RouteRisk, type RoutingResult } from '../engine/evaluateRouting';
import { StagePlanFigure, type PlanRisk } from '../art/stagePlan/scene';
import { ROUTES } from '../art/stagePlan/geometry';
import { CardLessonFrame, PickCards, PickedCard, STOP_RED, useAnswers, type Answers } from './DecisionCards';
import { L09_LAYOUT } from './cardWalk';
import { GROUNDING_WALKS } from './groundingGuides';

const L = LESSON_09;
const WALK = GROUNDING_WALKS[9];
/** No setters: every open and every answer is the learner's own (no "Show me"). */
const NO_SETTERS: WalkSetters = {};
/** The head over an open card's facts (the same under the plan and under the list): THE ROUTE for Routes A to D,
 *  THE SITUATION for the three cards that are not a route (audit pass 2, G2-015). */
export const detailsHeadFor = (cardId: string | undefined): string => (cardId && !ROUTES.some((r) => r.cardId === cardId) ? 'THE SITUATION' : 'THE ROUTE');
/** The RISK LABEL box's line while no card is open. Two lines in the box at 360 and 375 pt wide: it names every
 *  touch spot on the plan, the three that draw no letter included (audit pass 2, G2-037). */
export const PLAN_HINT = 'Tap a route letter, the DI, the power tray or the reel.';

const RISK_COLOR: Readonly<Record<RouteRisk, string>> = { lower: colors.green, moderate: colors.orange, higher: STOP_RED };
/** The name the RISK LABEL box gives each card. */
const SHORT: Readonly<Record<string, string>> = {
  l09_card_balance: 'THE GUITAR LINE',
  l09_card_no_route: 'THE POWER TRAY',
  l09_card_reel: 'THE POWER REEL',
};
const shortName = (cardId: string) => {
  const r = ROUTES.find((x) => x.cardId === cardId);
  return r ? `ROUTE ${r.letter}` : (SHORT[cardId] ?? '');
};

/** What the routing model gives for a card, once it has been answered: the
 *  route itself, or (the balance card) the option picked last / the right one. */
function modelFor(card: DecisionCard, answers: Answers): RoutingResult | null {
  const tried = answers[card.id];
  if (!tried?.length) return null;
  if (card.id === 'l09_card_balance') {
    const pick = tried.includes(card.correctId) ? card.correctId : tried[tried.length - 1];
    const opt = L09_BALANCE_OPTIONS[pick as keyof typeof L09_BALANCE_OPTIONS];
    return opt ? evaluateRouting(opt) : null;
  }
  const route = L09_ROUTES[card.id];
  return route ? evaluateRouting(route) : null;
}

function wordFor(card: DecisionCard, res: RoutingResult): { word: string; color: string } | null {
  if (res.result === 'refused') return null;
  if (res.result === 'escalate') return { word: 'ESCALATE: NO ALLOWED ROUTE', color: STOP_RED };
  // The reel card is about heat, not noise (the model's own note says so).
  if (card.id === 'l09_card_reel' && res.notes.length) return { word: 'A HEAT ISSUE, NOT NOISE', color: colors.orange };
  return { word: RISK_LABEL[res.risk], color: RISK_COLOR[res.risk] };
}

export function Lesson09Page({ ctx, walkHost = false }: { ctx: PageCtx; walkHost?: boolean }) {
  const [answers, pick] = useAnswers();
  const [openId, setOpenId] = useState<string | undefined>(undefined);
  // Where the open card was opened FROM, so it is drawn beside that (audit
  // G-C-011, 2026-12-14): a route tapped on the stage plan opens its card
  // right under the plan (the slot under the ROUTES list is a screen further
  // down and nothing scrolls to it); a route picked in the list opens under
  // the list, as before. One card, in one place.
  const [openedOn, setOpenedOn] = useState<'plan' | 'list'>('list');
  // Every open is a change the guide sees: a card that was already open reported none when tapped again, so its
  // "Open …" step could not finish (audit pass 2, S2-002). `opens` counts the taps.
  const [opens, setOpens] = useState(0);
  const openFromPlan = (id: string) => {
    setOpenedOn('plan');
    setOpenId(id);
    setOpens((n) => n + 1);
  };
  const openFromList = (id: string) => {
    setOpenedOn('list');
    setOpenId(id);
    setOpens((n) => n + 1);
  };
  const cards = L.interaction.kind === 'cards' ? L.interaction.cards : [];
  const open = cards.find((c) => c.id === openId);
  const res = open ? modelFor(open, answers) : null;
  const w = open && res ? wordFor(open, res) : null;
  const risk: PlanRisk = open && w ? { title: shortName(open.id), word: w.word, color: w.color } : null;
  const hint = open ? `${shortName(open.id)}: answer its card to see the risk words.` : PLAN_HINT;
  const underPlan = !!open && openedOn === 'plan';
  const footer = (card: DecisionCard) => <ModelFooter card={card} answers={answers} />;

  const walkState = useWalkState({ card: openId, opens });
  const walk: WalkBinding = { walk: WALK, state: walkState, setters: NO_SETTERS };

  return (
    <>
      <CardLessonFrame
        lesson={L}
        ctx={ctx}
        checksAnchor={L09_LAYOUT.checks}
        figure={
          <>
            <StagePlanFigure keyItems={L.figure.key} a11yLabel={L.figure.caption} openId={openId} onOpen={openFromPlan} risk={risk} hint={hint} />
            {open && underPlan ? <PickedCard card={open} layout={L09_LAYOUT} answers={answers} onPick={pick} detailsHead={detailsHeadFor(open.id)} footer={footer} /> : null}
          </>
        }
      >
        <PickCards
          lesson={L}
          layout={L09_LAYOUT}
          openId={openId}
          onOpen={openFromList}
          openElsewhere={underPlan}
          answers={answers}
          onPick={pick}
          listHead="ROUTES · TAP ONE"
          pickPrompt="Tap a route on the stage plan, or pick one from this list, to open its card."
          detailsHead={detailsHeadFor(openId)}
          footer={footer}
        />
      </CardLessonFrame>
      {walkHost ? <WalkthroughHost binding={walk} /> : null}
    </>
  );
}

/** Under an answered card: the routing model's words and reasons. */
function ModelFooter({ card, answers }: { card: DecisionCard; answers: Answers }) {
  const res = modelFor(card, answers);
  if (!res || res.result === 'refused') return null;
  const w = wordFor(card, res);
  return (
    <View style={styles.model} accessibilityLiveRegion="polite">
      <Text style={styles.modelHead}>WHAT THE ROUTING MODEL SAYS</Text>
      {w ? <Text style={[styles.modelWord, { color: w.color }]}>{w.word}</Text> : null}
      {/* The reel card is about heat: the preset's noise reasons are not about the reel, so only its heat note shows (audit pass 2, G2-016). */}
      {(card.id === 'l09_card_reel' ? [] : res.reasons).map((r, i) => (
        <Text key={`r${i}`} style={styles.modelLine}>
          • {r}
        </Text>
      ))}
      {res.notes.map((n, i) => (
        <Text key={`n${i}`} style={styles.modelLine}>
          • {n}
        </Text>
      ))}
      <Text style={styles.modelNote}>A simplified model in words: never a measurement or a decibel number.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  model: { borderRadius: 8, borderWidth: 1, borderColor: '#3a3220', backgroundColor: '#12100a', padding: 10, gap: 5 },
  modelHead: { color: colors.amberLabel, fontFamily: fonts.oswaldMedium, fontSize: 10.5, letterSpacing: 1.4 },
  modelWord: { fontFamily: fonts.oswaldSemiBold, fontSize: 15, letterSpacing: 0.8 },
  modelLine: { color: colors.textSecondary, fontFamily: fonts.barlowRegular, fontSize: 13.5, lineHeight: 19 },
  modelNote: { color: colors.textMuted, fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17 },
});
