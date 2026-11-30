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
 *                open below it.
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
import { GROUNDING_SCREEN_GUIDES_C } from '../groundingScreenGuidesC';
import { CardLessonFrame, PickCards, STOP_RED, useAnswers, type Answers } from './DecisionCards';
import { L09_LAYOUT, TOUR_TITLES_C, cardLessonWalk } from './cardWalk';

const L = LESSON_09;
const WALK = cardLessonWalk(L, L09_LAYOUT, TOUR_TITLES_C[9], GROUNDING_SCREEN_GUIDES_C.l09_routing?.intro);
/** No setters: every open and every answer is the learner's own (no "Show me"). */
const NO_SETTERS: WalkSetters = {};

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
  const cards = L.interaction.kind === 'cards' ? L.interaction.cards : [];
  const open = cards.find((c) => c.id === openId);
  const res = open ? modelFor(open, answers) : null;
  const w = open && res ? wordFor(open, res) : null;
  const risk: PlanRisk = open && w ? { title: shortName(open.id), word: w.word, color: w.color } : null;
  const hint = open ? `${shortName(open.id)}: answer its card to see the risk words.` : 'Tap a route letter to open its card.';

  const walkState = useWalkState({ card: openId });
  const walk: WalkBinding = { walk: WALK, state: walkState, setters: NO_SETTERS };

  return (
    <>
      <CardLessonFrame
        lesson={L}
        ctx={ctx}
        checksAnchor={L09_LAYOUT.checks}
        figure={<StagePlanFigure keyItems={L.figure.key} a11yLabel={L.figure.caption} openId={openId} onOpen={setOpenId} risk={risk} hint={hint} />}
      >
        <PickCards
          lesson={L}
          layout={L09_LAYOUT}
          openId={openId}
          onOpen={setOpenId}
          answers={answers}
          onPick={pick}
          listHead="ROUTES · TAP ONE"
          pickPrompt="Tap a route on the stage plan, or pick one from this list, to open its card."
          detailsHead="THE ROUTE"
          footer={(card) => <ModelFooter card={card} answers={answers} />}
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
      {res.reasons.map((r, i) => (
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
