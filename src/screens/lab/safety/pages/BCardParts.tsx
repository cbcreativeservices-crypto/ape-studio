/**
 * Pro Audio Safety Lab, page group B (Lessons 9 to 14): the card pieces.
 *
 * REUSED from the Grounding lab's owner-approved card pattern
 * (grounding/pages/DecisionCards.tsx): CardLessonFrame (purpose, key ideas,
 * THE DRAWING with its KEY, TRY IT, QUICK CHECKS, takeaway, glossary chips,
 * closed MORE DETAIL; the page marks itself done once every quick check is
 * right), StopGlyph, useAnswers, isRight and the card styles.
 *
 * COPIED (the smallest part, with one change each), because the Grounding
 * pieces are tied to that lab:
 *   • BChoiceList / BDecisionCard: DecisionCards' ChoiceList and
 *     DecisionCardView. Same scoring and stop-work styling; the closed-choices
 *     note on a stop-first card is worded for these lessons (the Grounding one
 *     says "Troubleshooting stays closed", which fits only its fault tree).
 *   • BPickCards: DecisionCards' PickCards with the Safety lab's 'sa.' anchors
 *     (bWalk.ts), list sections (Lesson 14), an anchor on the open card's
 *     choices, several stop-first cards, and an optional clock row (Lesson 12:
 *     EARLIER / LATER step through the day in order; nothing is timed).
 *
 * Scoring is by choice id. Every choice picked shows its "why"; once the right
 * one is picked every "why" shows; a wrong pick never locks the card. A
 * critical card carries the STOP-WORK DECISION banner; a wrong pick on it, or
 * a choice marked `dangerous`, is explained in a STOP WORK box (never a choice
 * marked `cautious`: a reply that does not give in is a poor reply, not a
 * safety failure). On a stop-first
 * card the other choices stay closed until the stop choice is picked; the page
 * itself (PREV, NEXT, CONTENTS) always moves.
 */
import { type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, fonts } from '../../../../theme/tokens';
import { WalkAnchor } from '../../../../features/lab/walkthrough/WalkAnchor';
import { StopGlyph, cardStyles, isRight, type Answers } from '../../grounding/pages/DecisionCards';
import { whyInStopBox } from '../../grounding/pages/stopBoxText';
import type { LessonDef } from '../../grounding/labTypes';
import type { Choice, DecisionCard, SafetyLessonDef } from '../labTypes';
import { entryAnchor, lessonCards, type BLayout } from './bWalk';

const styles = cardStyles;
type AnchorName = `${string}.${string}`;

/**
 * The Grounding frame takes the Grounding lesson shape. A Safety lesson has
 * the same fields (labTypes.ts re-uses every one of them) except its id
 * union, which the frame never reads: one typed cast, in one place.
 */
export const asCardLesson = (l: SafetyLessonDef): LessonDef => l as unknown as LessonDef;

/** Shown under a stop-first card's closed choices. */
export const STOP_FIRST_NOTE = 'The other choices stay closed until you pick the stop-work response.';

/* ── choices (copied from DecisionCards' ChoiceList; one note changed) ───── */

function BChoiceList({
  choices,
  correctId,
  tried,
  onPick,
  critical = false,
  stopFirst = false,
}: {
  choices: readonly Choice[];
  correctId: string;
  tried: readonly string[];
  onPick: (id: string) => void;
  critical?: boolean;
  stopFirst?: boolean;
}) {
  const right = tried.includes(correctId);
  const last = tried[tried.length - 1];
  return (
    <View style={styles.choices}>
      {choices.map((c) => {
        const picked = tried.includes(c.id);
        const isRightChoice = c.id === correctId;
        const closed = stopFirst && !right && !isRightChoice;
        const showWhy = picked || right;
        // A choice the lesson marks `cautious` (it does not give in, or is more careful than the right answer) is
        // never a stop-work failure: an ordinary "Not quite." (Grounding's rule, G2-007; pass-1 redo S-TXT2-002).
        const stop = !isRightChoice && !c.cautious && (critical || !!c.dangerous);
        const tone = picked ? (isRightChoice ? 'right' : stop ? 'stop' : 'wrong') : 'idle';
        return (
          <View key={c.id} style={styles.choiceWrap}>
            <Pressable
              onPress={closed ? undefined : () => onPick(c.id)}
              disabled={closed}
              accessibilityRole="button"
              accessibilityState={{ selected: last === c.id, disabled: closed }}
              accessibilityLabel={`${c.text}${closed ? '. Closed until you pick the stop-work response.' : picked ? (isRightChoice ? '. Correct.' : stop ? '. Stop work: a safety failure.' : '. Not quite.') : ''}`}
              style={({ pressed }) => [
                styles.choice,
                tone === 'right' && styles.choiceRight,
                tone === 'wrong' && styles.choiceWrong,
                tone === 'stop' && styles.choiceStop,
                closed && styles.choiceClosed,
                pressed && !closed && styles.choicePressed,
              ]}
            >
              <Text style={[styles.choiceMark, tone === 'right' && { color: colors.green }, tone === 'wrong' && { color: colors.orange }, tone === 'stop' && { color: '#ff6b5e' }]}>
                {tone === 'right' ? '✓' : tone === 'wrong' || tone === 'stop' ? '✕' : closed ? '–' : '○'}
              </Text>
              <Text style={[styles.choiceText, closed && { color: colors.textMuted }]}>{c.text}</Text>
            </Pressable>
            {showWhy ? (
              stop && picked ? (
                <View style={styles.stopBox} accessibilityLiveRegion={last === c.id ? 'polite' : 'none'}>
                  <View style={styles.stopHeadRow}>
                    <StopGlyph size={15} />
                    <Text style={styles.stopHead}>STOP WORK</Text>
                  </View>
                  <Text style={styles.stopText}>{whyInStopBox(c.why)}</Text>
                </View>
              ) : (
                <Text style={[styles.why, isRightChoice ? styles.whyRight : picked ? styles.whyWrong : null]} accessibilityLiveRegion={last === c.id ? 'polite' : 'none'}>
                  {isRightChoice ? (/^Right\b/.test(c.why) ? '' : 'Correct. ') : picked ? 'Not quite. ' : ''}
                  {c.why}
                </Text>
              )
            ) : null}
          </View>
        );
      })}
      {stopFirst && !right ? <Text style={styles.closedNote}>{STOP_FIRST_NOTE}</Text> : null}
      {!right && last ? <Text style={styles.tryAgain}>Try another answer.</Text> : null}
    </View>
  );
}

/** Wrap in one WalkAnchor per name (nested), or in a plain View. */
function Anchored({ ids, style, children }: { ids?: readonly (AnchorName | undefined)[]; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const list = (ids ?? []).filter((x): x is AnchorName => !!x);
  if (!list.length) return <View style={style}>{children}</View>;
  return (
    <>
      {list.reduceRight<ReactNode>(
        (inner, id, i) => (
          <WalkAnchor key={id} id={id} style={i === 0 ? style : undefined}>
            {inner}
          </WalkAnchor>
        ),
        children,
      )}
    </>
  );
}

/* ── one decision card (copied from DecisionCardView; choices anchor added) ── */

function BDecisionCard({
  card,
  tried,
  onPick,
  detailsHead,
  stopFirst,
  anchors,
}: {
  card: DecisionCard;
  tried: readonly string[];
  onPick: (id: string) => void;
  detailsHead: string;
  stopFirst: boolean;
  anchors: { details?: AnchorName; choices?: AnchorName; stop?: AnchorName };
}) {
  const right = tried.includes(card.correctId);
  const critical = !!card.critical;
  return (
    <View style={[styles.card, critical && styles.cardCritical, right && styles.cardRight]}>
      {critical ? (
        <Anchored ids={[anchors.stop]} style={styles.banner}>
          <View style={styles.stopHeadRow}>
            <StopGlyph size={18} />
            <Text style={styles.bannerHead}>STOP-WORK DECISION</Text>
          </View>
          <Text style={styles.bannerText}>A wrong answer here is a safety failure.</Text>
        </Anchored>
      ) : null}
      <Text style={styles.cardTitle}>{right ? `✓ ${card.title}` : card.title}</Text>
      <Anchored ids={[anchors.details]} style={styles.details}>
        <Text style={styles.detailsHead}>{detailsHead}</Text>
        {card.details.map((d, i) => (
          <Text key={i} style={styles.detailLine}>
            {d}
          </Text>
        ))}
      </Anchored>
      <Anchored ids={[anchors.choices]}>
        <BChoiceList choices={card.choices} correctId={card.correctId} tried={tried} onPick={onPick} critical={critical} stopFirst={stopFirst} />
      </Anchored>
    </View>
  );
}

/**
 * The open card of a lesson, with the layout's anchors. BPickCards draws it
 * under its list. The page draws it right under THE DRAWING instead (and
 * passes `openElsewhere` to BPickCards) when the card was opened by a tap on
 * the drawing: the slot under the list is a whole list further down and
 * nothing scrolls to it (pass-1 redo 2026-12-14, S-CODE-004; the Grounding
 * lab's Lesson 9 pattern, G-C-011). One card, one place: the anchors exist once.
 */
export function BPickedCard({
  layout,
  card,
  answers,
  onPick,
  detailsHead,
}: {
  layout: BLayout;
  card: DecisionCard;
  answers: Answers;
  onPick: (cardId: string, choiceId: string) => void;
  detailsHead: string;
}) {
  const stopOpen = !!(layout.stop && card.critical);
  return (
    <BDecisionCard
      card={card}
      tried={answers[card.id] ?? []}
      onPick={(cid) => onPick(card.id, cid)}
      detailsHead={detailsHead}
      stopFirst={!!layout.stopFirst?.includes(card.id)}
      anchors={{ details: layout.details, choices: layout.choices, stop: stopOpen ? layout.stop!.anchor : undefined }}
    />
  );
}

/** The line in the slot under the list while the open card is drawn under the drawing. */
export const openUnderDrawingLine = (title: string): string => `“${title}” is open under the drawing.`;

/* ── pick mode: a list (maybe in sections), one card open below it ───────── */

/** Lesson 12's clock row: the open step's time and EARLIER / LATER. */
export type ClockRow = { label: (card: DecisionCard) => string };

export function BPickCards({
  lesson,
  layout,
  openId,
  onOpen,
  answers,
  onPick,
  listHead,
  pickPrompt,
  detailsHead,
  clock,
  openElsewhere = false,
}: {
  lesson: SafetyLessonDef;
  layout: BLayout;
  /** The page draws the open card itself (BPickedCard, under the drawing), so
   *  the slot under the list says where it is. Default: the card opens here. */
  openElsewhere?: boolean;
  openId: string | undefined;
  onOpen: (cardId: string) => void;
  answers: Answers;
  onPick: (cardId: string, choiceId: string) => void;
  listHead: string;
  /** The line in the open slot while no card is open. */
  pickPrompt: string;
  detailsHead: string;
  clock?: ClockRow;
}) {
  const cards = lessonCards(lesson);
  const byId = Object.fromEntries(cards.map((c) => [c.id, c]));
  const open = openId ? byId[openId] : undefined;
  const allRight = cards.length > 0 && cards.every((c) => isRight(answers, c.id, c.correctId));
  const stopOpen = !!(layout.stop && open?.critical);
  const sections = layout.sections ?? [{ anchor: undefined, heading: listHead, cardIds: cards.map((c) => c.id) }];

  const entry = (c: DecisionCard) => {
    const isOpen = c.id === openId;
    const done = isRight(answers, c.id, c.correctId);
    const stopHere = !!layout.stop && layout.stop.cardId === c.id && !stopOpen;
    return (
      <WalkAnchor key={c.id} id={entryAnchor(layout.num, c.id)}>
        <Pressable
          onPress={() => onOpen(c.id)}
          accessibilityRole="button"
          accessibilityState={{ selected: isOpen }}
          accessibilityLabel={`${c.title}${c.critical ? ', a stop-work decision' : ''}${done ? ', answered correctly' : ''}${isOpen ? ', open' : ''}`}
          style={({ pressed }) => [styles.entry, isOpen && styles.entryOpen, c.critical && styles.entryCritical, pressed && styles.choicePressed]}
        >
          <Text style={[styles.entryMark, done && { color: colors.green }]}>{done ? '✓' : isOpen ? '▸' : '○'}</Text>
          <Text style={[styles.entryText, isOpen && { color: colors.textPrimary }]}>{c.title}</Text>
          {c.critical ? (
            stopHere ? (
              <WalkAnchor id={layout.stop!.anchor}>
                <StopGlyph size={18} />
              </WalkAnchor>
            ) : (
              <StopGlyph size={18} />
            )
          ) : null}
        </Pressable>
      </WalkAnchor>
    );
  };

  const idx = open ? cards.findIndex((c) => c.id === open.id) : -1;
  const prev = idx > 0 ? cards[idx - 1] : undefined;
  const next = idx < 0 ? cards[0] : cards[idx + 1];

  return (
    <View style={styles.cards}>
      <WalkAnchor id={layout.list} style={styles.list}>
        {layout.sections ? <Text style={styles.groupHead}>{listHead}</Text> : null}
        {sections.map((s, i) =>
          s.anchor ? (
            <WalkAnchor key={s.anchor} id={s.anchor} style={styles.list}>
              <Text style={local.sectionHead}>{s.heading}</Text>
              {s.cardIds.map((id) => (byId[id] ? entry(byId[id]) : null))}
            </WalkAnchor>
          ) : (
            <View key={i} style={styles.list}>
              <Text style={styles.groupHead}>{s.heading}</Text>
              {s.cardIds.map((id) => (byId[id] ? entry(byId[id]) : null))}
            </View>
          ),
        )}
        {clock ? (
          <View style={local.clock}>
            <ClockKey word="◂ EARLIER" a11y={prev ? `Earlier: ${prev.title}` : 'Earlier: this is the first step of the day'} onPress={prev ? () => onOpen(prev.id) : undefined} />
            <Text style={local.clockNow} accessibilityLiveRegion="polite">
              {open ? clock.label(open) : 'Not started'}
            </Text>
            <ClockKey word="LATER ▸" a11y={next ? `Later: ${next.title}` : 'Later: this is the last step of the day'} onPress={next ? () => onOpen(next.id) : undefined} />
          </View>
        ) : null}
      </WalkAnchor>

      {open && openElsewhere ? (
        // The open card is drawn by the page, under the drawing that opened it. Its anchors went with it.
        <View style={styles.empty}>
          <Text style={styles.emptyText}>{openUnderDrawingLine(open.title)}</Text>
        </View>
      ) : open ? (
        <BPickedCard key={open.id} layout={layout} card={open} answers={answers} onPick={onPick} detailsHead={detailsHead} />
      ) : (
        <Anchored ids={[layout.details, layout.choices]} style={styles.empty}>
          <Text style={styles.emptyText}>{pickPrompt}</Text>
        </Anchored>
      )}
      {allRight ? <Text style={styles.allRight}>✓ Every card is answered correctly.</Text> : null}
    </View>
  );
}

function ClockKey({ word, a11y, onPress }: { word: string; a11y: string; onPress?: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      accessibilityState={{ disabled: !onPress }}
      style={({ pressed }) => [local.clockKey, !onPress && local.clockKeyOff, pressed && styles.choicePressed]}
    >
      <Text style={[local.clockKeyText, !onPress && { color: colors.textMuted }]}>{word}</Text>
    </Pressable>
  );
}

const local = StyleSheet.create({
  sectionHead: { color: colors.textMuted, fontFamily: fonts.oswaldMedium, fontSize: 11.5, letterSpacing: 1.4, marginTop: 4 },
  clock: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  clockNow: { flex: 1, textAlign: 'center', color: colors.amber, fontFamily: fonts.oswaldMedium, fontSize: 14, letterSpacing: 0.6 },
  clockKey: { minHeight: 44, minWidth: 92, borderRadius: 9, borderWidth: 1, borderColor: colors.amber, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  clockKeyOff: { borderColor: '#34343c' },
  clockKeyText: { color: colors.amber, fontFamily: fonts.oswaldMedium, fontSize: 13, letterSpacing: 0.8 },
});
