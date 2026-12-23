/**
 * The capstone — Setup and Diagnosis (Grounding & Electrical Fundamentals,
 * Phase 4 group C; spec §16, owner decisions D5, D10, D13). A reading /
 * decision page (no live display, so no Rack Unit):
 *
 *   • the disclaimer first; how it counts; the three productions (name,
 *     setting, ratings);
 *   • the fifteen decisions in their FIXED order with their choices in their
 *     fixed order (D13: no shuffling), one answer each, changeable until you
 *     submit; no timer;
 *   • SUBMIT → the result from engine/evaluateCapstone (scored by choice id):
 *     how many are correct, whether every stop-work decision is, and for each
 *     wrong decision your answer's reason, the rationale and a link to the
 *     lesson that teaches it (ctx.goTo, when that lesson's page is built);
 *   • a pass (the engine's) marks the page done (ctx.markDone, recorded
 *     through recordCapstonePass); a later attempt never removes it (D14);
 *   • TAKE IT AGAIN any time, as often as you like; the disclaimer again;
 *   • the answers, the result and the attempt number are KEPT FOR THE VISIT
 *     (owner answers F3 + B6, 2026-12-15): following a "Taught in Lesson N ›"
 *     link and coming back finds them as they were, until the student leaves
 *     the lab or uses START OVER. Memory only (capstoneVisit.ts): nothing is
 *     stored and nothing is credited by it.
 *
 * Words come from data/capstone.ts and the lesson titles; the page adds only
 * chrome. It is always "the capstone" — never anything else. A pass never
 * vouches for a real setup: the disclaimer says so before and after.
 */
import { useContext, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { NavigationRouteContext } from '@react-navigation/native';
import { colors, fonts } from '../../../../theme/tokens';
import type { PageCtx } from '../../kit/PagedLab';
import { CAPSTONE, CAPSTONE_DISCLAIMER, CAPSTONE_INTRO } from '../data/capstone';
import { GROUNDING_LESSONS } from '../data/index';
import type { CapstoneItem, LessonId, Production } from '../labTypes';
import { CAPSTONE_PASS_MIN_CORRECT, evaluateCapstone, recordCapstonePass, type CapstoneResult } from '../engine/evaluateCapstone';
import { CAPSTONE_UNIT } from '../units';
import { Section, StopGlyph, STOP_RED, cardStyles } from './DecisionCards';
import { NO_ROUTE_VISIT, keepCapstoneWork, keptCapstoneWork } from './capstoneVisit';

const PRODUCTIONS: readonly Production[] = ['studio', 'portable_pa', 'installed_av'];
const CRITICAL_COUNT = CAPSTONE.filter((i) => i.critical).length;
const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen'];
const word = (n: number) => NUMBER_WORDS[n] ?? String(n);
const LESSON_BY_ID: Readonly<Record<string, { num: number; title: string }>> = Object.fromEntries(GROUNDING_LESSONS.map((l) => [l.id, { num: l.num, title: l.title }]));

/** The capstone's own lesson number in the lab's page order. */
export const CAPSTONE_NUM = 13;

export function CapstonePage({ ctx, lessonPage }: { ctx: PageCtx; lessonPage?: (num: number) => number | undefined }) {
  // KEPT FOR THE VISIT (owner answers F3 + B6, 2026-12-15). The visit is the lab screen on the stack (its route
  // key): the work of this visit is picked up when the page opens again, and kept on every change. Leaving the
  // lab or START OVER drops it (capstoneVisit.ts). Memory only: no storage, no credit.
  const visit = useContext(NavigationRouteContext)?.key ?? NO_ROUTE_VISIT;
  const [start] = useState(() => keptCapstoneWork(visit, (i) => !!ctx.isPageDone?.(i)));
  const [answers, setAnswers] = useState<Record<string, string>>(start?.answers ?? {});
  const [result, setResult] = useState<CapstoneResult | null>(start?.result ?? null);
  const [missing, setMissing] = useState<string[]>(start?.missing ?? []);
  const [attempt, setAttempt] = useState(start?.attempt ?? 1);
  const locked = !!result;
  useEffect(() => {
    // The pages that count as done now: one of them no longer counting means a START OVER came between.
    const last = lessonPage?.(CAPSTONE_NUM) ?? -1;
    const done: number[] = [];
    for (let i = 0; i <= last; i++) if (ctx.isPageDone?.(i)) done.push(i);
    keepCapstoneWork(visit, { answers, result, missing, attempt }, done);
    // ctx and lessonPage are read at the moment the work changes; they are not what is kept
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visit, answers, result, missing, attempt]);

  const choose = (itemId: string, choiceId: string) => {
    if (locked) return;
    setAnswers((a) => ({ ...a, [itemId]: choiceId }));
    setMissing((m) => m.filter((x) => x !== itemId));
  };

  const submit = () => {
    if (locked) return;
    const open = CAPSTONE.filter((i) => !answers[i.id]).map((i) => i.id);
    if (open.length) {
      setMissing(open);
      return;
    }
    const r = evaluateCapstone(answers);
    setResult(r);
    setMissing([]);
    // Recorded only ever as an ADD: a pass marks the page; nothing removes it.
    const rec = recordCapstonePass(new Set(ctx.isDone ? [CAPSTONE_UNIT] : []), r);
    if (rec.added && !ctx.isDone) ctx.markDone();
  };

  const retake = () => {
    setAnswers({});
    setResult(null);
    setMissing([]);
    setAttempt((n) => n + 1);
    const self = lessonPage?.(CAPSTONE_NUM);
    if (self !== undefined && ctx.goTo) ctx.goTo(self); // back to the top of this page
  };

  const wrongItems = useMemo(() => (result ? CAPSTONE.filter((i) => result.wrong.includes(i.id)) : []), [result]);

  return (
    <View style={cardStyles.well}>
      <Disclaimer />

      <Section title="HOW IT COUNTS">
        <Text style={cardStyles.p}>
          {`${cap(word(CAPSTONE.length))} decisions across three productions. You pass with at least ${CAPSTONE_PASS_MIN_CORRECT} correct and every stop-work decision correct (all ${word(CRITICAL_COUNT)} of them), on the same attempt.`}
        </Text>
        <Text style={cardStyles.p}>There is no timer. Take it again any time, as often as you like; a pass stays yours.</Text>
        {ctx.isDone ? <Text style={cardStyles.allRight}>✓ You have passed the capstone on this device.</Text> : null}
      </Section>

      <Section title="THE THREE PRODUCTIONS">
        {PRODUCTIONS.map((p) => {
          const pr = CAPSTONE_INTRO.productions[p];
          return (
            <View key={p} style={styles.production}>
              <Text style={styles.prodName}>{pr.name}</Text>
              <Text style={cardStyles.p}>{pr.setting}</Text>
              <Text style={cardStyles.detailsHead}>RATINGS AND DETAILS</Text>
              {pr.ratings.map((r, i) => (
                <View key={i} style={cardStyles.point}>
                  <Text style={cardStyles.bullet}>•</Text>
                  <Text style={[cardStyles.detailLine, cardStyles.pointText]}>{r}</Text>
                </View>
              ))}
            </View>
          );
        })}
      </Section>

      <Section title={attempt > 1 ? `THE DECISIONS · ATTEMPT ${attempt}` : 'THE DECISIONS'}>
        {CAPSTONE.map((item) => (
          <ItemCard key={`${attempt}-${item.id}`} item={item} picked={answers[item.id]} onPick={(cid) => choose(item.id, cid)} result={result} flagged={missing.includes(item.id)} />
        ))}
      </Section>

      {!result ? (
        <View style={styles.submitWrap}>
          {missing.length ? (
            <Text style={styles.missing} accessibilityLiveRegion="polite">
              {`Answer every decision before you submit. Still open: ${missing.join(', ')}.`}
            </Text>
          ) : null}
          <Pressable onPress={submit} accessibilityRole="button" accessibilityLabel="Submit my decisions" style={({ pressed }) => [styles.button, pressed && cardStyles.choicePressed]}>
            <Text style={styles.buttonText}>SUBMIT MY DECISIONS</Text>
          </Pressable>
        </View>
      ) : (
        <ResultBlock result={result} wrongItems={wrongItems} answers={answers} ctx={ctx} lessonPage={lessonPage} onRetake={retake} />
      )}
    </View>
  );
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function Disclaimer() {
  return (
    <View style={styles.disclaimer}>
      <Text style={styles.disclaimerHead}>BEFORE YOU START · AND AFTER</Text>
      <Text style={styles.disclaimerText}>{CAPSTONE_DISCLAIMER}</Text>
    </View>
  );
}

function ItemCard({ item, picked, onPick, result, flagged }: { item: CapstoneItem; picked: string | undefined; onPick: (id: string) => void; result: CapstoneResult | null; flagged: boolean }) {
  const scored = !!result;
  const right = scored && picked === item.correctId;
  const prod = CAPSTONE_INTRO.productions[item.production].name;
  return (
    <View style={[cardStyles.card, item.critical && cardStyles.cardCritical, scored && right && cardStyles.cardRight, flagged && styles.flagged]}>
      <Text style={styles.itemHead}>{`${scored ? (right ? '✓ ' : '✕ ') : ''}${item.id} · ${prod}`}</Text>
      {item.critical ? (
        <View style={cardStyles.banner}>
          <View style={cardStyles.stopHeadRow}>
            <StopGlyph size={18} />
            <Text style={cardStyles.bannerHead}>STOP-WORK DECISION</Text>
          </View>
        </View>
      ) : null}
      <View style={cardStyles.details}>
        <Text style={cardStyles.detailsHead}>THE SITUATION</Text>
        <Text style={cardStyles.detailLine}>{item.situation}</Text>
      </View>
      <Text style={cardStyles.checkPrompt}>{item.prompt}</Text>
      <View style={cardStyles.choices} accessibilityRole="radiogroup">
        {item.choices.map((c) => {
          const sel = picked === c.id;
          const isRight = c.id === item.correctId;
          const tone = scored ? (isRight ? 'right' : sel ? (item.critical || c.dangerous ? 'stop' : 'wrong') : 'idle') : sel ? 'sel' : 'idle';
          return (
            <Pressable
              key={c.id}
              onPress={scored ? undefined : () => onPick(c.id)}
              disabled={scored}
              accessibilityRole="radio"
              accessibilityState={{ checked: sel, disabled: scored }}
              accessibilityLabel={`${c.text}${scored ? (isRight ? '. The correct decision.' : sel ? `. Your answer, not correct.${item.critical || c.dangerous ? ' Stop work: a safety failure.' : ''}` : '') : ''}`}
              style={({ pressed }) => [
                cardStyles.choice,
                tone === 'sel' && styles.choiceSel,
                tone === 'right' && cardStyles.choiceRight,
                tone === 'wrong' && cardStyles.choiceWrong,
                tone === 'stop' && cardStyles.choiceStop,
                pressed && !scored && cardStyles.choicePressed,
              ]}
            >
              <Text style={[cardStyles.choiceMark, tone === 'sel' && { color: colors.cyanBright }, tone === 'right' && { color: colors.green }, tone === 'wrong' && { color: colors.orange }, tone === 'stop' && { color: STOP_RED }]}>
                {tone === 'right' ? '✓' : tone === 'wrong' || tone === 'stop' ? '✕' : sel ? '●' : '○'}
              </Text>
              <Text style={cardStyles.choiceText}>{c.text}</Text>
            </Pressable>
          );
        })}
      </View>
      {scored && right ? <Text style={[cardStyles.why, cardStyles.whyRight, { paddingLeft: 0 }]}>{item.rationale}</Text> : null}
      {scored && !right ? <Text style={styles.seeBelow}>Not correct. The reason and the lesson that teaches it are in the result below.</Text> : null}
    </View>
  );
}

function ResultBlock({
  result,
  wrongItems,
  answers,
  ctx,
  lessonPage,
  onRetake,
}: {
  result: CapstoneResult;
  wrongItems: readonly CapstoneItem[];
  answers: Readonly<Record<string, string>>;
  ctx: PageCtx;
  lessonPage?: (num: number) => number | undefined;
  onRetake: () => void;
}) {
  const passed = result.passed;
  return (
    <View style={styles.result} accessibilityLiveRegion="polite">
      <Text style={cardStyles.sectionHead}>YOUR RESULT</Text>
      <View style={[styles.verdict, passed ? styles.verdictPass : styles.verdictNot]}>
        <Text style={[styles.verdictHead, { color: passed ? colors.green : colors.orange }]}>{passed ? 'CAPSTONE PASSED' : ctx.isDone ? 'THIS ATTEMPT: NOT PASSED' : 'NOT PASSED YET'}</Text>
        <Text style={styles.verdictLine}>{`Correct decisions: ${result.correct}. A pass needs at least ${CAPSTONE_PASS_MIN_CORRECT}.`}</Text>
        <Text style={[styles.verdictLine, !result.criticalAllCorrect && { color: '#ffb3a8' }]}>
          {result.criticalAllCorrect ? 'Stop-work decisions: every one correct.' : `Stop-work decisions missed: ${result.wrongCritical.join(', ')}. A pass needs every one.`}
        </Text>
        {passed ? <Text style={styles.verdictLine}>This records that you made these decisions in the practice productions. It says nothing about any real system.</Text> : null}
      </View>

      {wrongItems.length ? (
        <View style={styles.review}>
          <Text style={cardStyles.sectionHead}>TO REVIEW</Text>
          {wrongItems.map((item) => {
            const pick = item.choices.find((c) => c.id === answers[item.id]);
            const lesson = LESSON_BY_ID[item.lessonRef as LessonId];
            const idx = lesson ? lessonPage?.(lesson.num) : undefined;
            const go = idx !== undefined && ctx.goTo ? () => ctx.goTo?.(idx) : undefined;
            // A stop-work item, or an answer the item marks dangerous on any item, is reviewed in red with the
            // stop symbol (audit pass 2, G2-010: only the question card read the flag). The words STOP-WORK go
            // only on the items that count as stop-work decisions, so the review never lists one more than
            // HOW IT COUNTS and the verdict line above it (audit pass 2 again, G2-C-002).
            const stop = item.critical || !!pick?.dangerous;
            return (
              <View key={item.id} style={[styles.reviewItem, stop && styles.reviewCritical]}>
                <View style={cardStyles.stopHeadRow}>
                  {stop ? <StopGlyph size={16} /> : null}
                  <Text style={[styles.itemHead, stop && { color: STOP_RED }]}>{`${item.id} · ${CAPSTONE_INTRO.productions[item.production].name}${item.critical ? ' · STOP-WORK' : ''}`}</Text>
                </View>
                <Text style={cardStyles.checkPrompt}>{item.prompt}</Text>
                {pick ? (
                  <Text style={styles.reviewLine}>
                    <Text style={styles.reviewLabel}>Your answer: </Text>
                    {/* Choices carry no final full stop (owner, 2026-12-23); the review line reads as a sentence. */}
                    {/[.!?][”"’']?$/.test(pick.text) ? pick.text : `${pick.text}.`}
                  </Text>
                ) : null}
                {pick ? <Text style={[styles.reviewLine, stop ? { color: '#ffd9d3' } : { color: '#ffd0a6' }]}>{pick.why}</Text> : null}
                <Text style={styles.reviewLine}>
                  <Text style={styles.reviewLabel}>The reason: </Text>
                  {item.rationale}
                </Text>
                {lesson ? (
                  go ? (
                    <Pressable onPress={go} accessibilityRole="link" accessibilityLabel={`Go to Lesson ${lesson.num}, ${lesson.title}`} style={({ pressed }) => [styles.link, pressed && cardStyles.choicePressed]}>
                      <Text style={styles.linkText}>{`Taught in Lesson ${lesson.num}: ${lesson.title} ›`}</Text>
                    </Pressable>
                  ) : (
                    <Text style={styles.reviewLabel}>{`Taught in Lesson ${lesson.num}: ${lesson.title}`}</Text>
                  )
                ) : null}
              </View>
            );
          })}
        </View>
      ) : null}

      <Disclaimer />

      <Pressable onPress={onRetake} accessibilityRole="button" accessibilityLabel="Take the capstone again" style={({ pressed }) => [styles.button, styles.buttonAlt, pressed && cardStyles.choicePressed]}>
        <Text style={[styles.buttonText, { color: colors.amber }]}>TAKE IT AGAIN</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  disclaimer: { borderRadius: 10, borderWidth: 1, borderColor: 'rgba(111,168,255,0.5)', backgroundColor: 'rgba(111,168,255,0.07)', padding: 11, gap: 5 },
  disclaimerHead: { color: '#9fd0ff', fontFamily: fonts.oswaldMedium, fontSize: 10.5, letterSpacing: 1.4 },
  disclaimerText: { color: colors.textPrimary, fontFamily: fonts.barlowMedium, fontSize: 14.5, lineHeight: 20 },
  production: { borderRadius: 10, borderWidth: 1, borderColor: '#2c2c33', backgroundColor: '#0f0f12', padding: 11, gap: 6 },
  prodName: { color: colors.amber, fontFamily: fonts.oswaldMedium, fontSize: 15, letterSpacing: 0.6 },
  itemHead: { color: colors.textMuted, fontFamily: fonts.oswaldMedium, fontSize: 12, letterSpacing: 1.2 },
  flagged: { borderColor: colors.orange, borderStyle: 'dashed' },
  choiceSel: { borderColor: colors.cyanBright, backgroundColor: 'rgba(127,212,255,0.08)' },
  seeBelow: { color: '#ffd0a6', fontFamily: fonts.barlowMedium, fontSize: 13.5, lineHeight: 19 },
  submitWrap: { gap: 8 },
  missing: { color: colors.orange, fontFamily: fonts.barlowSemiBold, fontSize: 14, lineHeight: 20 },
  button: { minHeight: 48, borderRadius: 10, backgroundColor: colors.amber, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 },
  buttonAlt: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: colors.amber },
  buttonText: { color: '#1b1c20', fontFamily: fonts.oswaldSemiBold, fontSize: 15, letterSpacing: 1.2 },
  result: { gap: 12 },
  verdict: { borderRadius: 10, borderWidth: 1.5, padding: 12, gap: 5 },
  verdictPass: { borderColor: 'rgba(55,224,95,0.65)', backgroundColor: '#0f2416' },
  verdictNot: { borderColor: 'rgba(255,138,30,0.7)', backgroundColor: 'rgba(255,138,30,0.07)' },
  verdictHead: { fontFamily: fonts.oswaldSemiBold, fontSize: 17, letterSpacing: 1.2 },
  verdictLine: { color: colors.textPrimary, fontFamily: fonts.barlowMedium, fontSize: 14.5, lineHeight: 20 },
  review: { gap: 10 },
  reviewItem: { borderRadius: 10, borderWidth: 1, borderColor: 'rgba(255,138,30,0.55)', backgroundColor: '#100d0a', padding: 11, gap: 6 },
  reviewCritical: { borderColor: 'rgba(255,107,94,0.8)', borderWidth: 1.5, backgroundColor: '#160c0b' },
  reviewLine: { color: colors.textSecondary, fontFamily: fonts.barlowRegular, fontSize: 14, lineHeight: 20 },
  reviewLabel: { color: colors.textSub, fontFamily: fonts.barlowSemiBold, fontSize: 14, lineHeight: 20 },
  link: { minHeight: 44, justifyContent: 'center', borderRadius: 8, borderWidth: 1, borderColor: colors.cyanBright, paddingHorizontal: 10, paddingVertical: 8, backgroundColor: 'rgba(127,212,255,0.06)' },
  linkText: { color: colors.cyanBright, fontFamily: fonts.barlowSemiBold, fontSize: 14, lineHeight: 19 },
});
