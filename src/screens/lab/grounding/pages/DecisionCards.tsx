/**
 * Grounding & Electrical Fundamentals — the CARD LESSONS' shared pieces
 * (Phase 4 group C: Lessons 2, 5, 9, 11, 12 and the capstone). Reading /
 * decision pages, not Rack Units: none of them has a live display (house rule:
 * only a page with a live display uses the Rack Unit). Matches the approved
 * Lesson 1 pilot (pages/Lesson01Page.tsx): the same section heads, check
 * cards, takeaway, glossary chips and closed MORE DETAIL.
 *
 *   CardLessonFrame  purpose, key ideas, THE DRAWING (the figure with its KEY,
 *                    inside one frame), TRY IT (the lesson's cards), QUICK
 *                    CHECKS, takeaway, glossary words, MORE DETAIL (closed).
 *                    Marks the page done once every quick check is answered
 *                    correctly (the lab's rule for a card lesson). A page that
 *                    keeps its work for the visit hands the answers in
 *                    (`checkAnswers`, Safety Lesson 15); without it the frame
 *                    keeps its own, exactly as before.
 *   QuickChecks      the QUICK CHECKS of EVERY lesson: the one copy (owner
 *                    answer F4, 2026-12-15). Lesson 1, groups A and B and the
 *                    card lessons all draw it; nobody keeps a copy of its own.
 *                    `goalLeft`: the one line a simulator lesson shows under
 *                    the checks while its hands-on step is still to do (owner
 *                    answers D1 + D5; handsOnGoal.ts, useGoalReached.ts).
 *   FigureCanvas     a Skia drawing in design units, scaled to the column;
 *                    its words are React Native Text laid over it (≥ 9 pt);
 *                    its KEY (exactly the lesson's figure.key) sits inside the
 *                    same frame.
 *   DecisionCardView one decision card. Scored by choice id; every choice
 *                    picked shows its "why"; once the right one is picked
 *                    every "why" shows; a wrong pick never locks the card.
 *                    A critical card carries the stop-work banner; a wrong
 *                    pick on it, or a choice marked `dangerous`, is explained
 *                    in a stop-work box. `stopFirst`: the other choices stay
 *                    closed until the right (stop) choice is picked.
 *   StackCards / PickCards  the two ways a lesson lays its cards out, with the
 *                    walk anchors its layout names (cardWalk.ts).
 *
 * No "Show me" anywhere here: the pages hand the walk no setters, so every
 * card choice and every open is the learner's own. Words the learner reads
 * come from the lesson data; this file adds only chrome (section heads,
 * button words).
 */
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import { Canvas, Group } from '@shopify/react-native-skia';
import Svg, { Circle as SCircle, Line as SLine, Path as SPath, Polygon, Rect as SRect } from 'react-native-svg';
import { colors, fonts } from '../../../../theme/tokens';
import { useGlossaryOpener } from '../../../../features/glossary/glossaryLink';
import { WalkAnchor } from '../../../../features/lab/walkthrough/WalkAnchor';
import type { PageCtx } from '../../kit/PagedLab';
import type { Choice, DecisionCard, LessonDef, QuickCheck } from '../labTypes';
import type { FigLabel, KeySwatch } from '../art/figureKey/types';
import { SWATCH_W, swatchColumn } from '../art/figureKey/swatchColumn';

export type { FigLabel };
import { cardAnchor, choicesAnchor, entryAnchor, type PickLayout, type StackLayout } from './cardWalk';
import { whyInStopBox } from './stopBoxText';

type AnchorName = `${string}.${string}`;
const MIN_PT = 9;
export const STOP_RED = '#ff6b5e';

/* ── answers ─────────────────────────────────────────────────────────────── */

/** Tried answer ids per question / card, in the order they were picked. */
export type Answers = Readonly<Record<string, readonly string[]>>;

export function useAnswers(): [Answers, (qid: string, cid: string) => void] {
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const pick = (qid: string, cid: string) => setAnswers((a) => ({ ...a, [qid]: [...(a[qid] ?? []).filter((x) => x !== cid), cid] }));
  return [answers, pick];
}

export const isRight = (answers: Answers, id: string, correctId: string) => (answers[id] ?? []).includes(correctId);

/* ── the frame of a card lesson ──────────────────────────────────────────── */

export function CardLessonFrame({
  lesson,
  ctx,
  checksAnchor,
  figure,
  afterCaption,
  checkAnswers,
  children,
}: {
  lesson: LessonDef;
  ctx: PageCtx;
  checksAnchor: AnchorName;
  figure: ReactNode;
  /** The quick-check answers and their pick, when the PAGE keeps them (Safety Lesson 15 keeps its work for the
   *  visit, owner answers F3 + B6: the three checks come back marked after a lesson link and back). Left out,
   *  the frame keeps its own answers, as it always has. */
  checkAnswers?: readonly [Answers, (qid: string, cid: string) => void];
  /** Drawn in THE DRAWING after the caption, so the caption stays directly under the drawing it describes
   *  (Lesson 9: the card of a route opened on the stage plan; pass-1 redo 2026-12-14, G-CODE-005). */
  afterCaption?: ReactNode;
  children: ReactNode;
}) {
  const L = lesson;
  const own = useAnswers();
  const [answers, pick] = checkAnswers ?? own;
  const allRight = L.checks.every((q) => (answers[q.id] ?? []).includes(q.correctId));
  useEffect(() => {
    if (allRight && !ctx.isDone) ctx.markDone();
    // ctx.markDone is stable per page; isDone guards a second mark
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allRight]);

  return (
    <View style={styles.well}>
      <Section title="WHY THIS MATTERS">
        <Text style={styles.p}>{L.purpose}</Text>
      </Section>

      <Section title="KEY IDEAS">
        {L.points.map((p, i) => (
          <View key={i} style={styles.point}>
            <Text style={styles.bullet}>•</Text>
            <Text style={[styles.p, styles.pointText]}>{p}</Text>
          </View>
        ))}
      </Section>

      <Section title="THE DRAWING">
        {figure}
        <Text style={styles.p}>{L.figure.caption}</Text>
        {afterCaption}
      </Section>

      <Section title="TRY IT">
        {L.interaction.intro ? <Text style={styles.p}>{L.interaction.intro}</Text> : null}
        {children}
      </Section>

      <QuickChecks checks={L.checks} anchor={checksAnchor} answers={answers} allRight={allRight} onPick={pick} />

      <View style={styles.takeaway}>
        <Text style={styles.takeHead}>TAKEAWAY</Text>
        <Text style={styles.takeText}>{L.takeaway}</Text>
      </View>

      <GlossaryChips names={L.glossary} />

      {L.details?.length ? (
        <Section title="MORE DETAIL">
          {L.details.map((d) => (
            <DetailToggle key={d.title} title={d.title} body={d.body} />
          ))}
        </Section>
      ) : null}
    </View>
  );
}

export function Section({ title, children, style }: { title: string; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.section, style]}>
      <Text style={styles.sectionHead}>{title}</Text>
      {children}
    </View>
  );
}

/* ── choices (checks and cards share them) ───────────────────────────────── */

function ChoiceList({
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
  /** The other choices stay closed until the right (stop) choice is picked. */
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
        // A choice the lesson marks `cautious` (more careful than the right answer) is never a stop-work failure.
        const stop = !isRightChoice && !c.cautious && (critical || !!c.dangerous);
        const tone = picked ? (isRightChoice ? 'right' : stop ? 'stop' : 'wrong') : 'idle';
        return (
          <View key={c.id} style={styles.choiceWrap}>
            <Pressable
              onPress={closed ? undefined : () => onPick(c.id)}
              disabled={closed}
              accessibilityRole="button"
              accessibilityState={{ selected: last === c.id, disabled: closed }}
              // The choice's own full stop is dropped before the label's ending, so a screen reader never reads ".." (Lesson 1's copy did this; the other copies did not).
              accessibilityLabel={`${c.text.replace(/\.$/, '')}${closed ? '. Closed until you choose to stop and escalate.' : picked ? (isRightChoice ? '. Correct.' : stop ? '. Stop work: a safety failure.' : '. Not quite.') : ''}`}
              style={({ pressed }) => [
                styles.choice,
                tone === 'right' && styles.choiceRight,
                tone === 'wrong' && styles.choiceWrong,
                tone === 'stop' && styles.choiceStop,
                closed && styles.choiceClosed,
                pressed && !closed && styles.choicePressed,
              ]}
            >
              <Text style={[styles.choiceMark, tone === 'right' && { color: colors.green }, tone === 'wrong' && { color: colors.orange }, tone === 'stop' && { color: STOP_RED }]}>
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
                  {/* the data's own "Right." already says it: never "Correct. Right." */}
                  {isRightChoice ? (/^Right\b/.test(c.why) ? '' : 'Correct. ') : picked ? 'Not quite. ' : ''}
                  {c.why}
                </Text>
              )
            ) : null}
          </View>
        );
      })}
      {stopFirst && !right ? <Text style={styles.closedNote}>Troubleshooting stays closed until you choose to stop and escalate.</Text> : null}
      {!right && last ? <Text style={styles.tryAgain}>Try another answer.</Text> : null}
    </View>
  );
}

/* ── quick checks: THE ONE COPY (owner answer F4, 2026-12-15) ─────────────
 * Lesson 1 (Lesson01Page), group A (lessonPartsA), group B (groupBParts) and
 * the card lessons (CardLessonFrame above) all draw their QUICK CHECKS with
 * this. There were four copies, and they had drifted: two bugs came from that
 * (audit pass 2: G2-006, "Correct. Right."; G2-008, a dangerous answer shown
 * as an ordinary "Not quite."). Both fixes live in ChoiceList above, once. The
 * page owns the answers (it marks itself done from them) and hands them in. */

/** QUICK CHECKS: the section head, one CheckCard per question, and the line
 *  that says every one is right. `anchor` is the lesson's own walk anchor. */
export function QuickChecks({
  checks,
  anchor,
  answers,
  allRight,
  onPick,
  goalLeft,
}: {
  checks: readonly QuickCheck[];
  anchor: AnchorName;
  answers: Answers;
  allRight: boolean;
  onPick: (qid: string, cid: string) => void;
  /** A simulator lesson's hands-on step still to do, in the guide's own words (handsOnGoal.ts goalLine);
   *  null or left out = nothing more. Shown once every check is right. */
  goalLeft?: string | null;
}) {
  return (
    <WalkAnchor id={anchor} style={styles.checks}>
      <Text style={styles.sectionHead}>QUICK CHECKS</Text>
      {checks.map((q, i) => (
        <CheckCard key={q.id} n={i + 1} q={q} tried={answers[q.id] ?? []} onPick={(id) => onPick(q.id, id)} />
      ))}
      {allRight ? <Text style={styles.allRight}>✓ Every quick check is answered correctly.</Text> : null}
      {allRight && goalLeft ? <Text style={styles.goalLeft}>{goalLeft}</Text> : null}
    </WalkAnchor>
  );
}

/** One quick check. Choices are scored by id. Every choice picked shows its
 *  "why"; a wrong pick explains and the question stays open (never locks);
 *  once the right one is picked, every choice's "why" shows.
 *  EXPORTED: the Safety lab (safety/pages/groupCParts) and the Electronics
 *  Workbench (electronics/pages/lessonParts) draw their own QUICK CHECKS
 *  section around this card, importing it through lessonPartsA. */
export function CheckCard({ n, q, tried, onPick }: { n: number; q: QuickCheck; tried: readonly string[]; onPick: (id: string) => void }) {
  const right = tried.includes(q.correctId);
  return (
    <View style={[styles.check, right && styles.checkRight]}>
      <Text style={styles.checkNum}>{right ? `✓ CHECK ${n}` : `CHECK ${n}`}</Text>
      <Text style={styles.checkPrompt}>{q.prompt}</Text>
      <ChoiceList choices={q.choices} correctId={q.correctId} tried={tried} onPick={onPick} />
    </View>
  );
}

/* ── one decision card ───────────────────────────────────────────────────── */

export type CardAnchors = {
  card?: AnchorName;
  details?: AnchorName;
  choices?: readonly AnchorName[];
  stop?: AnchorName;
};

/** Wrap in one WalkAnchor per name (nested), or not at all. */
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

export function DecisionCardView({
  card,
  tried,
  onPick,
  anchors,
  detailsHead = 'WHAT YOU KNOW',
  stopFirst = false,
  footer,
}: {
  card: DecisionCard;
  tried: readonly string[];
  onPick: (id: string) => void;
  anchors?: CardAnchors;
  detailsHead?: string;
  stopFirst?: boolean;
  /** Shown under the choices once the card is answered (e.g. the routing
   *  engine's risk words). */
  footer?: ReactNode;
}) {
  const right = tried.includes(card.correctId);
  const critical = !!card.critical;
  return (
    <Anchored ids={[anchors?.card]} style={[styles.card, critical && styles.cardCritical, right && styles.cardRight]}>
      {critical ? (
        <Anchored ids={[anchors?.stop]} style={styles.banner}>
          <View style={styles.stopHeadRow}>
            <StopGlyph size={18} />
            <Text style={styles.bannerHead}>STOP-WORK DECISION</Text>
          </View>
          <Text style={styles.bannerText}>A wrong answer here is a safety failure.</Text>
        </Anchored>
      ) : null}
      <Text style={styles.cardTitle}>{right ? `✓ ${card.title}` : card.title}</Text>
      <Anchored ids={[anchors?.details]} style={styles.details}>
        <Text style={styles.detailsHead}>{detailsHead}</Text>
        {card.details.map((d, i) => (
          <Text key={i} style={styles.detailLine}>
            {d}
          </Text>
        ))}
      </Anchored>
      <Anchored ids={anchors?.choices}>
        <ChoiceList choices={card.choices} correctId={card.correctId} tried={tried} onPick={onPick} critical={critical} stopFirst={stopFirst} />
      </Anchored>
      {tried.length && footer ? footer : null}
    </Anchored>
  );
}

/* ── stack mode: every card on the page (L2, L5) ─────────────────────────── */

export function StackCards({
  lesson,
  layout,
  answers,
  onPick,
  detailsHead,
}: {
  lesson: LessonDef;
  layout: StackLayout;
  answers: Answers;
  onPick: (cardId: string, choiceId: string) => void;
  detailsHead?: (card: DecisionCard) => string;
}) {
  const cards = lesson.interaction.kind === 'cards' ? lesson.interaction.cards : [];
  const byId = useMemo(() => Object.fromEntries(cards.map((c) => [c.id, c])), [cards]);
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
            const first = id === firstId;
            return (
              <DecisionCardView
                key={id}
                card={card}
                tried={answers[id] ?? []}
                onPick={(cid) => onPick(id, cid)}
                detailsHead={detailsHead?.(card)}
                anchors={{
                  card: cardAnchor(layout.num, id),
                  details: first ? layout.firstDetails : undefined,
                  choices: [choicesAnchor(layout.num, id), ...(first && layout.firstChoices ? [layout.firstChoices] : [])],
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

/* ── pick mode: a list, one card open below it (L9, L11, L12) ────────────── */

export function PickCards({
  lesson,
  layout,
  openId,
  onOpen,
  answers,
  onPick,
  listHead,
  pickPrompt,
  detailsHead,
  stopFirstId,
  footer,
  entryLabel,
  openElsewhere = false,
  elsewherePrompt,
}: {
  lesson: LessonDef;
  layout: PickLayout;
  /** The page draws the open card itself (PickedCard), so the slot under the
   *  list keeps its prompt. Default: the card opens under the list. */
  openElsewhere?: boolean;
  /** The line in the slot under the list while the page draws the open card somewhere else: it says where the
   *  card is. Without it the slot repeated "open a card" beside a list that marked one open (G-CODE-005). */
  elsewherePrompt?: string;
  openId: string | undefined;
  onOpen: (cardId: string) => void;
  answers: Answers;
  onPick: (cardId: string, choiceId: string) => void;
  listHead: string;
  /** The line in the open slot while no card is open. */
  pickPrompt: string;
  detailsHead?: string;
  /** The card whose other choices stay closed until its stop choice. */
  stopFirstId?: string;
  footer?: (card: DecisionCard) => ReactNode;
  /** The list button's words (default: the card title). */
  entryLabel?: (card: DecisionCard) => string;
}) {
  const cards = lesson.interaction.kind === 'cards' ? lesson.interaction.cards : [];
  const open = cards.find((c) => c.id === openId);
  const allRight = cards.length > 0 && cards.every((c) => isRight(answers, c.id, c.correctId));
  const pinOf = (id: string) => layout.pinned?.find((p) => p.cardId === id)?.anchor;
  const stopOpen = !!(layout.stop && open?.critical);
  return (
    <View style={styles.cards}>
      <WalkAnchor id={layout.list} style={styles.list}>
        <Text style={styles.groupHead}>{listHead}</Text>
        {cards.map((c) => {
          const isOpen = c.id === openId;
          const done = isRight(answers, c.id, c.correctId);
          const stopHere = !!layout.stop && layout.stop.cardId === c.id && !stopOpen;
          const pin = !isOpen ? pinOf(c.id) : undefined;
          return (
            <Anchored key={c.id} ids={[entryAnchor(layout.num, c.id), pin]}>
              <Pressable
                onPress={() => onOpen(c.id)}
                accessibilityRole="button"
                accessibilityState={{ selected: isOpen }}
                accessibilityLabel={`${entryLabel?.(c) ?? c.title}${c.critical ? ', a stop-work decision' : ''}${done ? ', answered correctly' : ''}${isOpen ? ', open' : ''}`}
                style={({ pressed }) => [styles.entry, isOpen && styles.entryOpen, c.critical && styles.entryCritical, pressed && styles.choicePressed]}
              >
                <Text style={[styles.entryMark, done && { color: colors.green }]}>{done ? '✓' : isOpen ? '▸' : '○'}</Text>
                <Text style={[styles.entryText, isOpen && { color: colors.textPrimary }]}>{entryLabel?.(c) ?? c.title}</Text>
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
            </Anchored>
          );
        })}
      </WalkAnchor>

      {open && openElsewhere ? (
        // The open card is drawn by the page, beside what opened it (Lesson 9:
        // under the stage plan). Its anchors went with it, so this is plain.
        <View style={styles.empty}>
          <Text style={styles.emptyText}>{elsewherePrompt ?? pickPrompt}</Text>
        </View>
      ) : open ? (
        <PickedCard card={open} layout={layout} answers={answers} onPick={onPick} detailsHead={detailsHead} stopFirstId={stopFirstId} footer={footer} />
      ) : (
        <Anchored ids={[layout.slot]}>
          <Anchored ids={[layout.details]} style={styles.empty}>
            <Text style={styles.emptyText}>{pickPrompt}</Text>
          </Anchored>
        </Anchored>
      )}
      {allRight ? <Text style={styles.allRight}>✓ Every card is answered correctly.</Text> : null}
    </View>
  );
}

/**
 * The open card of a pick lesson, with the lesson's slot anchors. PickCards
 * draws it under its list. A page may draw it somewhere else instead (and
 * pass `openElsewhere` to PickCards): Lesson 9 draws it right under the stage
 * plan when a route was opened THERE, because the slot under the list is a
 * screen further down and nothing scrolls to it (audit G-C-011, 2026-12-14).
 * One card, one place: the anchors exist once.
 */
export function PickedCard({
  card,
  layout,
  answers,
  onPick,
  detailsHead,
  stopFirstId,
  footer,
}: {
  card: DecisionCard;
  layout: PickLayout;
  answers: Answers;
  onPick: (cardId: string, choiceId: string) => void;
  detailsHead?: string;
  stopFirstId?: string;
  footer?: (card: DecisionCard) => ReactNode;
}) {
  const pin = layout.pinned?.find((p) => p.cardId === card.id)?.anchor;
  const stopOpen = !!(layout.stop && card.critical);
  return (
    <Anchored ids={[layout.slot, pin]}>
      <DecisionCardView
        key={card.id}
        card={card}
        tried={answers[card.id] ?? []}
        onPick={(cid) => onPick(card.id, cid)}
        detailsHead={detailsHead}
        stopFirst={card.id === stopFirstId}
        footer={footer?.(card)}
        anchors={{ details: layout.details, stop: stopOpen ? layout.stop!.anchor : undefined }}
      />
    </Anchored>
  );
}

/* ── the drawing ─────────────────────────────────────────────────────────── */

const FACE = { label: fonts.oswaldMedium, body: fonts.barlowMedium, bold: fonts.barlowSemiBold, mono: fonts.mono } as const;

/** Text size on screen: the design size × the scale, never under 9 pt. */
export const figFont = (fs: number, k: number) => Math.max(MIN_PT, fs * k);
/** How much larger than the scaled design size the words are drawn (1 unless
 *  the 9 pt floor raised them). A label's box is widened by this much. */
export const figLabelGrow = (fs: number, k: number) => (fs > 0 && k > 0 ? figFont(fs, k) / (fs * k) : 1);

export function FigLabels({ labels, k }: { labels: readonly FigLabel[]; k: number }) {
  return (
    <>
      {labels.map((l, i) => {
        const fs = figFont(l.fs ?? 10, k);
        // The words never go under 9 pt, so on a narrow phone they are larger
        // than the scaled design size. The box grows by the same factor, so a
        // label keeps the line breaks it was designed with (audit G-C-010:
        // a 9 pt label in a box scaled to 0.947 wrapped onto a second line).
        const w = (l.w ?? 120) * k * figLabelGrow(l.fs ?? 10, k);
        const align = l.align ?? 'left';
        const left = align === 'left' ? l.x * k : align === 'center' ? l.x * k - w / 2 : l.x * k - w;
        return (
          <Text allowFontScaling={false}
            key={i}
            pointerEvents="none"
            style={{
              position: 'absolute',
              left,
              top: l.y * k,
              width: w,
              textAlign: align,
              color: l.color ?? colors.textSecondary,
              fontFamily: FACE[l.face ?? 'label'],
              fontSize: fs,
              lineHeight: fs * 1.22,
              letterSpacing: l.face === 'label' || !l.face ? 0.4 : 0,
            }}
          >
            {l.text}
          </Text>
        );
      })}
    </>
  );
}

/**
 * A drawing in design units (`box`), scaled to the column width (k ≤ 1.6),
 * with its words over it and its KEY inside the same frame. `draw` returns
 * Skia elements in design units; `overlay(k)` returns React Native elements
 * placed in screen points (labels, touch spots).
 */
export function FigureCanvas({
  box,
  figureAnchor,
  keyAnchor,
  keyItems,
  swatches,
  a11yLabel,
  draw,
  overlay,
}: {
  box: { w: number; h: number };
  figureAnchor: AnchorName;
  keyAnchor: AnchorName;
  keyItems: readonly string[];
  swatches: readonly KeySwatch[];
  a11yLabel: string;
  draw: () => ReactNode;
  overlay?: (k: number) => ReactNode;
}) {
  const [w, setW] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => {
    const nw = Math.round(e.nativeEvent.layout.width);
    if (nw > 0 && Math.abs(nw - w) > 1) setW(nw);
  };
  const k = w > 0 ? Math.min(1.6, w / box.w) : 0;
  const h = box.h * k;
  return (
    <View style={styles.figure}>
      <WalkAnchor id={figureAnchor}>
        <View onLayout={onLayout} style={{ width: '100%' }}>
          {k > 0 ? (
            <View style={{ width: box.w * k, height: h, alignSelf: 'center' }}>
              <View accessible accessibilityRole="image" accessibilityLabel={a11yLabel} style={StyleSheet.absoluteFill}>
                <Canvas style={{ width: box.w * k, height: h }}>
                  <Group transform={[{ scale: k }]}>{draw()}</Group>
                </Canvas>
              </View>
              {overlay ? overlay(k) : null}
            </View>
          ) : null}
        </View>
      </WalkAnchor>
      <WalkAnchor id={keyAnchor}>
        <KeyPanel items={keyItems} swatches={swatches} />
      </WalkAnchor>
    </View>
  );
}

/** The KEY: every line of the lesson's figure.key, in order, with its swatch. */
export function KeyPanel({ items, swatches }: { items: readonly string[]; swatches: readonly KeySwatch[] }) {
  // A word swatch is never cut: the column is as wide as this key's widest word (art/figureKey/swatchColumn.ts).
  const col = swatchColumn(swatches);
  const wide = col > SWATCH_W ? { width: col } : null;
  return (
    <View style={styles.key} accessible accessibilityRole="text" accessibilityLabel={`Key: ${items.join('; ')}.`}>
      <Text style={styles.keyHead}>KEY</Text>
      {items.map((t, i) => (
        <View key={i} style={styles.keyRow}>
          <View style={[styles.swatchBox, wide]}>{swatches[i] ? <Swatch s={swatches[i]} /> : null}</View>
          <Text style={styles.keyText}>{t}</Text>
        </View>
      ))}
    </View>
  );
}

/** One key swatch (a static icon, 44 × 20). */
function Swatch({ s }: { s: KeySwatch }) {
  switch (s.kind) {
    case 'line':
      return (
        <Svg width={44} height={20} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {s.double ? (
            <>
              <SLine x1={4} y1={7.5} x2={40} y2={7.5} stroke={s.color} strokeWidth={2} />
              <SLine x1={4} y1={12.5} x2={40} y2={12.5} stroke={s.color} strokeWidth={2} />
            </>
          ) : (
            <>
              {s.under ? <SLine x1={4} y1={10} x2={40} y2={10} stroke={s.under} strokeWidth={(s.width ?? 3) + 1} strokeLinecap="round" /> : null}
              <SLine x1={4} y1={10} x2={40} y2={10} stroke={s.color} strokeWidth={s.width ?? 3} strokeDasharray={s.dash ? '5 3.5' : undefined} strokeLinecap="round" />
            </>
          )}
        </Svg>
      );
    case 'dots': {
      const n = s.n ?? 1;
      return (
        <Svg width={44} height={20} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {Array.from({ length: n }, (_, i) => (
            <SCircle
              key={i}
              cx={22 + (i - (n - 1) / 2) * 13}
              cy={10}
              r={n === 1 ? 7 : 4.6}
              fill={s.fill ? s.color : 'none'}
              stroke={s.fill ? '#0b0c0f' : s.color}
              strokeWidth={s.fill ? 1 : 1.6}
            />
          ))}
        </Svg>
      );
    }
    case 'box':
      return (
        <View style={[styles.swBox, { backgroundColor: s.fill, borderColor: s.stroke }]}>
          {s.text ? <Text allowFontScaling={false} style={[styles.swBoxText, { color: s.textColor ?? colors.textPrimary }]}>{s.text}</Text> : null}
        </View>
      );
    case 'letter':
      return (
        <View style={[styles.swLetter, { borderColor: s.color }]}>
          <Text allowFontScaling={false} style={[styles.swLetterText, { color: s.color }]}>{s.text}</Text>
        </View>
      );
    case 'chip':
      return (
        <View style={[styles.swChip, { borderColor: s.color }]}>
          <Text allowFontScaling={false} style={[styles.swChipText, { color: s.color }]}>{s.text}</Text>
        </View>
      );
    case 'stop':
      return <StopGlyph size={18} />;
    case 'arrow':
      return (
        <Svg width={44} height={20} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <SLine x1={5} y1={10} x2={33} y2={10} stroke={s.color} strokeWidth={2.4} />
          <Polygon points="40,10 31,5 31,15" fill={s.color} />
        </Svg>
      );
    case 'class2':
      return (
        <Svg width={44} height={20} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <SRect x={13} y={1} width={18} height={18} fill="none" stroke={colors.textPrimary} strokeWidth={1.6} />
          <SRect x={17.5} y={5.5} width={9} height={9} fill="none" stroke={colors.textPrimary} strokeWidth={1.6} />
        </Svg>
      );
    case 'polarity':
      return (
        <Svg width={44} height={20} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <SLine x1={4} y1={10} x2={14} y2={10} stroke={colors.textPrimary} strokeWidth={1.4} />
          <SPath d="M27 4.6 A6.4 6.4 0 1 0 27 15.4" fill="none" stroke={colors.textPrimary} strokeWidth={1.6} />
          <SCircle cx={22} cy={10} r={2.2} fill={colors.textPrimary} />
          <SLine x1={22} y1={10} x2={34} y2={10} stroke={colors.textPrimary} strokeWidth={1.4} />
          <SLine x1={37} y1={10} x2={42} y2={10} stroke={colors.amber} strokeWidth={1.4} />
          <SLine x1={39.5} y1={7.5} x2={39.5} y2={12.5} stroke={colors.amber} strokeWidth={1.4} />
          <SLine x1={0.5} y1={10} x2={3.5} y2={10} stroke="#9fd0ff" strokeWidth={1.4} />
        </Svg>
      );
    case 'reel':
      return (
        <Svg width={44} height={20} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <SCircle cx={22} cy={10} r={8.5} fill="none" stroke="#c9ccd2" strokeWidth={1.6} />
          <SCircle cx={22} cy={10} r={5.5} fill="none" stroke="#c9ccd2" strokeWidth={1.4} />
          <SCircle cx={22} cy={10} r={2.4} fill="#c9ccd2" />
        </Svg>
      );
    case 'tick':
      return (
        <Svg width={44} height={20} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <SRect x={15} y={3} width={14} height={14} rx={2} fill="none" stroke={colors.amber} strokeWidth={1.6} />
          <SPath d="M18 10 L21 13.5 L27 6" fill="none" stroke={colors.amber} strokeWidth={1.8} />
        </Svg>
      );
    case 'breaker':
      return (
        <Svg width={44} height={20} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <SRect x={15} y={1} width={14} height={18} rx={2} fill="#c9cbd0" stroke="#8a8d94" strokeWidth={1} />
          <SRect x={19.5} y={5} width={5} height={8} rx={1} fill="#2a2c31" />
        </Svg>
      );
    case 'spike':
      return (
        <Svg width={44} height={20} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <SPath d="M3 12 Q8 8 12 12 T21 12 L23 1.5 L25 12 Q30 16 34 12 T41 12" fill="none" stroke="#ffc64d" strokeWidth={1.6} />
        </Svg>
      );
    case 'trio':
      return (
        <View style={styles.swTrio}>
          {s.colors.map((c, i) => (
            <View key={i} style={[styles.swTrioCell, { borderColor: c, backgroundColor: `${c}33` }]} />
          ))}
        </View>
      );
    default:
      return null;
  }
}

/** The stop-work symbol: a red octagon with a white bar (a static icon). */
export function StopGlyph({ size = 18 }: { size?: number }) {
  const r = size / 2;
  const pts = Array.from({ length: 8 }, (_, i) => {
    const a = Math.PI / 8 + (i * Math.PI) / 4;
    return `${(r + r * Math.cos(a)).toFixed(2)},${(r + r * Math.sin(a)).toFixed(2)}`;
  }).join(' ');
  return (
    <Svg width={size} height={size} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Polygon points={pts} fill="#d8362a" stroke="#ffd0c8" strokeWidth={1} />
      <SRect x={size * 0.24} y={size * 0.43} width={size * 0.52} height={size * 0.14} fill="#ffffff" />
    </Svg>
  );
}

/* ── glossary and details ────────────────────────────────────────────────── */

/** The lesson's glossary words: each opens the in-place glossary popup. Only
 *  the names the lesson lists (verified live names). */
export function GlossaryChips({ names }: { names: readonly string[] }) {
  const open = useGlossaryOpener();
  if (!names.length) return null;
  return (
    <View style={styles.section}>
      <Text style={styles.sectionHead}>GLOSSARY · TAP A WORD</Text>
      <View style={styles.chips}>
        {names.map((name) => (
          <Pressable
            key={name}
            onPress={open ? () => open(name) : undefined}
            disabled={!open}
            accessibilityRole="button"
            accessibilityLabel={`${name}: open its glossary card`}
            style={({ pressed }) => [styles.chip, pressed && styles.chipPressed]}
          >
            <Text style={styles.chipText}>{name}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

/** A "More detail" block: closed until the learner opens it. */
export function DetailToggle({ title, body }: { title: string; body: readonly string[] }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.detail}>
      <Pressable onPress={() => setOpen((o) => !o)} accessibilityRole="button" accessibilityState={{ expanded: open }} style={styles.detailHead}>
        <Text style={styles.detailMark}>{open ? '▾' : '▸'}</Text>
        <Text style={styles.detailTitle}>{title}</Text>
      </Pressable>
      {open
        ? body.map((b, i) => (
            <Text key={i} style={styles.p}>
              {b}
            </Text>
          ))
        : null}
    </View>
  );
}

/* ── styles (Lesson 1's, plus the card pieces) ───────────────────────────── */

export const cardStyles = StyleSheet.create({
  well: { gap: 14, paddingBottom: 8 },
  section: { gap: 8 },
  sectionHead: { color: colors.amberLabel, fontFamily: fonts.oswaldMedium, fontSize: 12, letterSpacing: 1.6 },
  p: { color: colors.textSecondary, fontFamily: fonts.barlowRegular, fontSize: 14.5, lineHeight: 21 },
  point: { flexDirection: 'row', gap: 8 },
  bullet: { color: colors.amber, fontFamily: fonts.barlowSemiBold, fontSize: 14.5, lineHeight: 21 },
  pointText: { flex: 1 },
  checks: { gap: 10 },
  check: { borderRadius: 12, borderWidth: 1, borderColor: '#2c2c33', backgroundColor: '#0f0f12', padding: 12, gap: 8 },
  checkRight: { borderColor: 'rgba(55,224,95,0.55)' },
  checkNum: { color: colors.textMuted, fontFamily: fonts.oswaldMedium, fontSize: 11, letterSpacing: 1.4 },
  checkPrompt: { color: colors.textPrimary, fontFamily: fonts.barlowSemiBold, fontSize: 15, lineHeight: 21 },
  choices: { gap: 8 },
  choiceWrap: { gap: 5 },
  choice: { flexDirection: 'row', gap: 9, alignItems: 'flex-start', borderRadius: 9, borderWidth: 1, borderColor: '#34343c', backgroundColor: '#121216', paddingHorizontal: 10, paddingVertical: 10, minHeight: 44 },
  choiceRight: { borderColor: colors.green, backgroundColor: '#0f2416' },
  choiceWrong: { borderColor: 'rgba(255,138,30,0.7)', backgroundColor: 'rgba(255,138,30,0.07)' },
  choiceStop: { borderColor: 'rgba(255,107,94,0.9)', backgroundColor: 'rgba(60,12,8,0.55)' },
  choiceClosed: { opacity: 0.5, borderStyle: 'dashed' },
  choicePressed: { opacity: 0.75 },
  choiceMark: { color: colors.textMuted, fontFamily: fonts.oswaldSemiBold, fontSize: 14, lineHeight: 20, width: 14, textAlign: 'center' },
  choiceText: { flex: 1, color: colors.textSecondary, fontFamily: fonts.barlowMedium, fontSize: 14.5, lineHeight: 20 },
  why: { color: colors.textSub, fontFamily: fonts.barlowRegular, fontSize: 13.5, lineHeight: 19, paddingLeft: 33, paddingRight: 4 },
  whyRight: { color: '#bdf5cb' },
  whyWrong: { color: '#ffd0a6' },
  stopBox: { marginLeft: 23, borderRadius: 8, borderWidth: 1, borderColor: 'rgba(255,107,94,0.75)', backgroundColor: 'rgba(40,10,8,0.6)', padding: 9, gap: 4 },
  stopHeadRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  stopHead: { color: STOP_RED, fontFamily: fonts.oswaldSemiBold, fontSize: 11.5, letterSpacing: 1.2 },
  stopText: { color: colors.textPrimary, fontFamily: fonts.barlowSemiBold, fontSize: 14, lineHeight: 20 },
  closedNote: { color: '#ffb3a8', fontFamily: fonts.barlowMedium, fontSize: 13, lineHeight: 18 },
  tryAgain: { color: colors.orange, fontFamily: fonts.barlowMedium, fontSize: 13, lineHeight: 18 },
  allRight: { color: colors.green, fontFamily: fonts.barlowSemiBold, fontSize: 14, lineHeight: 20 },
  // the hands-on step still to do: the same ink and size as the Safety lab's line (safety/pages/groupCParts goalLeft)
  goalLeft: { color: colors.amber, fontFamily: fonts.barlowMedium, fontSize: 13.5, lineHeight: 19 },
  takeaway: { borderLeftWidth: 3, borderLeftColor: colors.amber, paddingLeft: 11, paddingVertical: 2, gap: 4 },
  takeHead: { color: colors.amber, fontFamily: fonts.oswaldMedium, fontSize: 12, letterSpacing: 1.6 },
  takeText: { color: colors.textPrimary, fontFamily: fonts.barlowSemiBold, fontSize: 15, lineHeight: 22 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderRadius: 14, borderWidth: 1, borderColor: '#34343c', paddingHorizontal: 12, paddingVertical: 6, minHeight: 44, justifyContent: 'center' },
  chipPressed: { borderColor: colors.cyanBright, backgroundColor: 'rgba(127,212,255,0.08)' },
  chipText: { color: '#9fbede', fontFamily: fonts.barlowMedium, fontSize: 14 },
  detail: { borderRadius: 10, borderWidth: 1, borderColor: '#26262c', backgroundColor: '#0d0d10', paddingHorizontal: 10, paddingVertical: 4, gap: 8 },
  detailHead: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 },
  detailMark: { color: colors.amber, fontFamily: fonts.oswaldMedium, fontSize: 14, width: 14 },
  detailTitle: { flex: 1, color: colors.textPrimary, fontFamily: fonts.oswaldMedium, fontSize: 13.5, letterSpacing: 0.6 },
  // cards
  cards: { gap: 12 },
  groupHead: { color: colors.textMuted, fontFamily: fonts.oswaldMedium, fontSize: 11.5, letterSpacing: 1.4 },
  card: { borderRadius: 12, borderWidth: 1, borderColor: '#2c2c33', backgroundColor: '#0f0f12', padding: 12, gap: 10 },
  cardCritical: { borderColor: 'rgba(255,107,94,0.6)', borderWidth: 1.5, backgroundColor: '#130d0d' },
  cardRight: { borderColor: 'rgba(55,224,95,0.55)' },
  banner: { borderRadius: 8, borderWidth: 1, borderColor: 'rgba(255,107,94,0.7)', backgroundColor: 'rgba(40,10,8,0.6)', padding: 9, gap: 4 },
  bannerHead: { color: STOP_RED, fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.3 },
  bannerText: { color: '#ffd9d3', fontFamily: fonts.barlowMedium, fontSize: 13.5, lineHeight: 19 },
  cardTitle: { color: colors.textPrimary, fontFamily: fonts.oswaldMedium, fontSize: 15.5, letterSpacing: 0.5 },
  details: { borderRadius: 8, borderWidth: 1, borderColor: '#2a2f38', backgroundColor: '#0b0e13', padding: 10, gap: 6 },
  detailsHead: { color: '#9fd0ff', fontFamily: fonts.oswaldMedium, fontSize: 10.5, letterSpacing: 1.4 },
  detailLine: { color: colors.textPrimary, fontFamily: fonts.barlowMedium, fontSize: 14.5, lineHeight: 20 },
  list: { gap: 7 },
  entry: { flexDirection: 'row', alignItems: 'center', gap: 9, borderRadius: 9, borderWidth: 1, borderColor: '#34343c', backgroundColor: '#121216', paddingHorizontal: 10, paddingVertical: 9, minHeight: 44 },
  entryOpen: { borderColor: colors.amber, backgroundColor: '#1a160c' },
  entryCritical: { borderLeftWidth: 3, borderLeftColor: STOP_RED },
  entryMark: { color: colors.textMuted, fontFamily: fonts.oswaldSemiBold, fontSize: 14, width: 14, textAlign: 'center' },
  entryText: { flex: 1, color: colors.textSecondary, fontFamily: fonts.barlowSemiBold, fontSize: 14.5, lineHeight: 20 },
  empty: { borderRadius: 10, borderWidth: 1, borderStyle: 'dashed', borderColor: '#34343c', padding: 14 },
  emptyText: { color: colors.textSub, fontFamily: fonts.barlowMedium, fontSize: 14, lineHeight: 20 },
  // figure
  figure: { borderRadius: 12, borderWidth: 1, borderColor: '#26262d', backgroundColor: '#0a0b0e', overflow: 'hidden' },
  key: { borderTopWidth: 1, borderTopColor: '#26262d', backgroundColor: '#0d0e12', paddingHorizontal: 10, paddingTop: 7, paddingBottom: 9, gap: 4 },
  keyHead: { color: colors.amber, fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 1.4 },
  keyRow: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 22 },
  swatchBox: { width: 44, height: 20, alignItems: 'center', justifyContent: 'center' },
  keyText: { flex: 1, color: '#d9dbe0', fontFamily: fonts.barlowMedium, fontSize: 13, lineHeight: 17 },
  swBox: { minWidth: 36, height: 18, borderRadius: 3, borderWidth: 1.2, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 },
  swBoxText: { fontFamily: fonts.oswaldMedium, fontSize: 9, lineHeight: 12, letterSpacing: 0.3 },
  swLetter: { minWidth: 26, height: 18, borderRadius: 9, borderWidth: 1.4, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  swLetterText: { fontFamily: fonts.oswaldSemiBold, fontSize: 10.5, lineHeight: 13 },
  swTrio: { flexDirection: 'row', gap: 3 },
  swTrioCell: { width: 11, height: 14, borderRadius: 2, borderWidth: 1.4 },
  swChip: { height: 18, borderRadius: 4, borderWidth: 1.2, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },
  swChipText: { fontFamily: fonts.oswaldSemiBold, fontSize: 9, lineHeight: 12, letterSpacing: 0.3 },
});
const styles = cardStyles;
