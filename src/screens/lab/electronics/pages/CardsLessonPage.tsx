/**
 * Electronics Workbench lab — the page of a CARDS lesson (Lesson 1, the
 * bench, and Lesson 18, soldering). A reading / decision page with no live
 * display, so no Rack Unit (the Grounding lab's card lessons are built the
 * same way):
 *
 *   THE DRAWING   first, as the display leads a bench lesson: the lesson's
 *                 drawing with its KEY in the same frame, the caption, and
 *                 the one MODEL line
 *   WHY THIS MATTERS · KEY IDEAS
 *   TRY IT       every decision card on the page; a stop-work card carries
 *                 its banner; a wrong pick explains and never locks
 *   QUICK CHECKS · TAKEAWAY · GLOSSARY · MORE DETAIL (closed)
 *
 * The cards themselves are the Grounding lab's (DecisionCardView, imported,
 * never copied). The lesson counts once every card AND every quick check is
 * answered correctly (default E10, PAUSED for the owner's review [MD:D89]).
 *
 * Anchors the page registers (the lesson's tour and steps name them):
 *   ew.NN.drawing · ew.NN.key (both inside the drawing the lesson passes in)
 *   ew.NN.cards (the block of cards) · ew.NN.<card id> (each card)
 *   ew.NN.checks
 * Every card choice is the learner's own: the walk gets NO setters, so
 * "Show me" never picks an answer.
 */
import { useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../../../../theme/tokens';
import type { PageCtx } from '../../kit/PagedLab';
import { WalkAnchor } from '../../../../features/lab/walkthrough/WalkAnchor';
import { WalkthroughHost } from '../../../../features/lab/walkthrough/WalkthroughHost';
import { useWalkState } from '../../../../features/lab/walkthrough/useWalkState';
import type { Walk, WalkBinding, WalkSetters } from '../../../../features/lab/walkthrough/types';
import { DecisionCardView, isRight } from '../../grounding/pages/DecisionCards';
import { lessonScope, useEwMemory } from './pageMemory';
import type { DecisionCard, ElectronicsLessonDef } from '../labTypes';
import { End, Section, ewAnchor, partStyles, useChecks } from './lessonParts';

const NO_SETTERS: WalkSetters = {};

/** What the walk reads for a card: its right answer once that is picked, else the last pick ('' = untouched). */
export function cardWalkValue(card: DecisionCard, tried: readonly string[] | undefined): string {
  const t = tried ?? [];
  return t.includes(card.correctId) ? card.correctId : (t[t.length - 1] ?? '');
}

/** Every anchor a cards lesson's page registers, for the content test. `drawn`: the cards that have a drawing of
 *  their own above them (Lesson 18's eight); each of those also registers `<card id>_block`, the drawing and the
 *  card as one spot. */
export function cardsPageAnchors(L: ElectronicsLessonDef, drawn: readonly string[] = []): Set<string> {
  const cards = L.interaction.kind === 'cards' ? L.interaction.cards : [];
  return new Set<string>([
    ewAnchor(L.num, 'drawing'),
    ewAnchor(L.num, 'key'),
    ewAnchor(L.num, 'cards'),
    ewAnchor(L.num, 'checks'),
    ...cards.map((c) => ewAnchor(L.num, c.id)),
    ...cards.filter((c) => drawn.includes(c.id)).map((c) => ewAnchor(L.num, `${c.id}_block`)),
  ]);
}

export function CardsLessonPage({
  L,
  ctx,
  figure,
  cardFigure,
  walk,
  walkHost = false,
}: {
  L: ElectronicsLessonDef;
  ctx: PageCtx;
  /** The lesson's drawing with its KEY; it registers `ew.NN.drawing` and `ew.NN.key` itself. */
  figure: ReactNode;
  /** A card's own drawing (Lesson 18: the joint the card asks about), shown directly above that card. Its symbols
   *  are the ones the lesson's KEY names. Null = the card has no drawing of its own. */
  cardFigure?: (cardId: string) => ReactNode;
  walk?: Walk;
  walkHost?: boolean;
}) {
  const cards = useMemo(() => (L.interaction.kind === 'cards' ? L.interaction.cards : []), [L]);
  // The cards' answers are as the learner left them (HOLD 9, owner 2026-12-16); the same picks as the shared useAnswers.
  const scope = lessonScope(L.num);
  const [answers, setAnswers] = useEwMemory<Record<string, string[]>>(scope, 'cards', {});
  const pickAnswer = (qid: string, cid: string) => setAnswers((a) => ({ ...a, [qid]: [...(a[qid] ?? []).filter((x) => x !== cid), cid] }));
  // Every pick is a change the guide sees, also a pick of the answer that is already chosen.
  const [picks, setPicks] = useState(0);
  const pickCard = (cardId: string, choiceId: string) => {
    pickAnswer(cardId, choiceId);
    setPicks((n) => n + 1);
  };
  const cardsRight = cards.length > 0 && cards.every((c) => isRight(answers, c.id, c.correctId));
  const checks = useChecks(L.checks, ctx, cardsRight, scope);

  const walkState = useWalkState({ ...Object.fromEntries(cards.map((c) => [c.id, cardWalkValue(c, answers[c.id])])), picks });
  const binding: WalkBinding | null = walk ? { walk, state: walkState, setters: NO_SETTERS } : null;

  return (
    <>
      <View style={partStyles.well}>
        {/* The picture leads, as the display does on a bench lesson: a beginner sees the bench (or the joints)
            before reading about it. The words that explain it follow (review finding CG-1-001, 2026-12-15). */}
        <Section title="THE DRAWING">
          {figure}
          <Text style={partStyles.p}>{L.figure.caption}</Text>
          <Text style={styles.model}>{L.model}</Text>
        </Section>

        <Section title="WHY THIS MATTERS">
          <Text style={partStyles.p}>{L.purpose}</Text>
        </Section>

        <Section title="KEY IDEAS">
          {L.points.map((p, i) => (
            <View key={i} style={partStyles.point}>
              <Text style={partStyles.bullet}>•</Text>
              <Text style={[partStyles.p, partStyles.pointText]}>{p}</Text>
            </View>
          ))}
        </Section>

        <Section title="TRY IT">
          {L.interaction.intro ? <Text style={partStyles.p}>{L.interaction.intro}</Text> : null}
          <WalkAnchor id={ewAnchor(L.num, 'cards')} style={styles.cards}>
            {cards.map((card) => {
              const drawing = cardFigure?.(card.id);
              const view = <DecisionCardView key={card.id} card={card} tried={answers[card.id] ?? []} onPick={(cid) => pickCard(card.id, cid)} anchors={{ card: ewAnchor(L.num, card.id) }} />;
              // The drawing sits directly above the card that asks about it, as one block, and the block is one walk
              // spot (`<card id>_block`): a guide step that says "look at the drawing just above the card" rings the
              // drawing with the card, so the guide card is never placed over the drawing it names (WK5-18, 2026-12-15).
              return drawing ? (
                <WalkAnchor key={card.id} id={ewAnchor(L.num, `${card.id}_block`)} style={styles.cardBlock}>
                  {drawing}
                  {view}
                </WalkAnchor>
              ) : (
                view
              );
            })}
            {cardsRight ? <Text style={partStyles.allRight}>✓ Every card is answered correctly.</Text> : null}
          </WalkAnchor>
        </Section>

        <End L={L} answers={checks.answers} allRight={checks.allRight} workDone={cardsRight} workName="cards" onPick={checks.pick} />
      </View>
      {walkHost && binding ? <WalkthroughHost binding={binding} /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  cards: { gap: 12 },
  cardBlock: { gap: 6 },
  model: { color: colors.textSub, fontFamily: fonts.barlowRegular, fontSize: 13.5, lineHeight: 19 },
});
