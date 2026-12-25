/**
 * The final practical assessment (Pro Audio Safety Lab, page 18; spec §11,
 * defaults S5 and S6). A reading / decision page (no live display, so no Rack
 * Unit), on the Grounding capstone's pattern (pages/CapstonePage.tsx):
 *
 *   • the disclaimer first; how it counts (data/assessment ASSESSMENT_INTRO);
 *     where you stand on each gate;
 *   • PART 1 · THE DECISIONS: F01–F18 in their FIXED order with their choices
 *     in their fixed order, one answer each, changeable until you submit; no
 *     timer. SUBMIT names any decision still open; the result comes from
 *     engine/assessment (scored by choice id). A wrong critical decision
 *     STOPS the attempt: its reason and the lesson that teaches it (ctx.goTo);
 *     the learner retakes as a fresh attempt;
 *   • a NOT PASSED attempt shows only the student's own picks, each wrong one
 *     explained (the choice's own `why`) with its lesson. It never marks the
 *     right choice on an item and never prints the item's rationale, so a
 *     second attempt cannot be passed by copying the first result (owner
 *     answer B5, 2026-12-15). A PASSED attempt keeps the full result: the
 *     right choice marked on every item and the rationale for a miss;
 *   • WORK IN PROGRESS is kept for the visit (owner answers F3 + B6,
 *     2026-12-15; useKeptState): the Part 1 answers, a result being read and
 *     the final inspection in progress come back after a "Taught in Lesson N ›"
 *     link or any other page change. Memory only, never a pass. TAKE THE
 *     DECISIONS AGAIN and TRY A NEW FINAL INSPECTION start clean, START OVER
 *     empties everything, and nothing outlives the lab screen;
 *   • PART 2 · THE FINAL INSPECTION: one UNMARKED inspection of a vetted
 *     variant drawn by seed (INSPECT_VARIANTS): no hazard count, no markers,
 *     no feedback until it is finished. A retake draws a fresh variant;
 *   • each gate is recorded on its own through recordAssessmentPass (only
 *     ever adds); the page is done (ctx.markDone) once both are banked. A
 *     banked gate is also kept by the lab screen (useSafetySession: memory
 *     only, for this visit to the lab), so leaving the page by PREV / NEXT /
 *     CONTENTS or a "Taught in Lesson N" link does not lose it (audit
 *     S-C-001, 2026-12-14);
 *   • the disclaimer again after the result.
 *
 * Words come from data/assessment.ts, data/environments.ts and the lesson
 * titles; the page adds only chrome. Never called anything but an assessment.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../../../../theme/tokens';
import type { PageCtx } from '../../kit/PagedLab';
import { useBringLater } from '../../kit/bringIntoView';
import { Section, StopGlyph, STOP_RED, cardStyles } from '../../grounding/pages/DecisionCards';
import { ASSESSMENT, ASSESSMENT_DISCLAIMER, ASSESSMENT_INTRO } from '../data/assessment';
import { SAFETY_LESSONS } from '../data/index';
import type { AssessmentItem } from '../labTypes';
import { ASSESSMENT_UNIT, FINAL_INSPECTION_UNIT } from '../units';
import {
  ASSESSMENT_PASS_MIN_CORRECT,
  assessmentPassed,
  evaluateDecisions,
  finalInspectionFor,
  OWN_PICKS_LINE,
  rationaleShown,
  recordAssessmentPass,
  scoredTone,
  scoredVerdict,
  type DecisionsResult,
  type FinalInspection,
} from '../engine/assessment';
import { InspectorBrief, InspectorWorkbench, type InspectorLessonLink } from './InspectorWorkbench';
import { useSafetySession } from './safetySession';
import { useKeptState } from './useKeptWork';

export const ASSESSMENT_NUM = 18;

/** The names the final assessment's work in progress is kept under for the visit (F3 + B6). */
export const FINAL_KEPT = {
  answers: 'final/answers',
  result: 'final/result',
  attempt: 'final/attempt',
  site: 'final/site',
  siteAttempt: 'final/siteAttempt',
  inspection: 'final/inspection',
} as const;

const LESSON_BY_ID: Readonly<Record<string, { num: number; title: string }>> = Object.fromEntries(SAFETY_LESSONS.map((l) => [l.id, { num: l.num, title: l.title }]));

/** A fresh seed for each final inspection attempt (kept with the attempt so
 *  it can be reproduced). */
const newSeed = () => Math.floor(Date.now() % 2147483647) ^ Math.floor(Math.random() * 65536);

const BOTH_GATES = [ASSESSMENT_UNIT, FINAL_INSPECTION_UNIT] as const;

export function SafetyAssessmentPage({ ctx, lessonPage }: { ctx: PageCtx; lessonPage?: (num: number) => number | undefined }) {
  // Work in progress, kept for this visit to the lab (F3 + B6): the Part 1 answers and a result being read.
  const [answers, setAnswers] = useKeptState<Record<string, string>>(FINAL_KEPT.answers, {});
  const [result, setResult] = useKeptState<DecisionsResult | null>(FINAL_KEPT.result, null);
  const [missing, setMissing] = useState<string[]>([]);
  const [attempt, setAttempt] = useKeptState<number>(FINAL_KEPT.attempt, 1);
  // A gate passed earlier in this visit comes back with the page (S-C-001).
  const session = useSafetySession();
  const [units, setUnits] = useState<Set<string>>(() => new Set([...(ctx.isDone ? BOTH_GATES : []), ...(session?.units() ?? [])]));
  // The final inspection in progress is kept too: the same version of the site, with what was recorded (keepKey).
  const [fi, setFi] = useKeptState<FinalInspection | null>(FINAL_KEPT.site, null);
  const [fiAttempt, setFiAttempt] = useKeptState<number>(FINAL_KEPT.siteAttempt, 0);
  const bringLater = useBringLater();
  const finalRef = useRef<View>(null);
  const locked = !!result;

  useEffect(() => {
    if (assessmentPassed(units) && !ctx.isDone) ctx.markDone();
    // ctx.markDone is stable per page; isDone guards a second mark
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [units]);

  // The saved "done" can arrive after the page is drawn (a slow read): the two
  // gates then follow it, instead of staying on "not passed yet" (S-C-008).
  useEffect(() => {
    if (ctx.isDone) setUnits((u) => (assessmentPassed(u) ? u : new Set([...u, ...BOTH_GATES])));
  }, [ctx.isDone]);

  const lessonLink: InspectorLessonLink = (id) => {
    const l = LESSON_BY_ID[id];
    if (!l) return undefined;
    const idx = lessonPage?.(l.num);
    return { label: `Taught in Lesson ${l.num}: ${l.title}`, go: idx !== undefined && ctx.goTo ? () => ctx.goTo?.(idx) : undefined };
  };

  const choose = (itemId: string, choiceId: string) => {
    if (locked) return;
    setAnswers((a) => ({ ...a, [itemId]: choiceId }));
    setMissing((m) => m.filter((x) => x !== itemId));
  };

  const submit = () => {
    if (locked) return;
    const open = ASSESSMENT.filter((i) => !answers[i.id]).map((i) => i.id);
    if (open.length) {
      setMissing(open);
      return;
    }
    const r = evaluateDecisions(answers);
    setResult(r);
    setMissing([]);
    session?.bank(recordAssessmentPass(new Set(), { decisions: r }).added);
    setUnits((u) => recordAssessmentPass(u, { decisions: r }).units);
  };

  const retake = () => {
    setAnswers({});
    setResult(null);
    setMissing([]);
    setAttempt((n) => n + 1);
    const self = lessonPage?.(ASSESSMENT_NUM);
    if (self !== undefined && ctx.goTo) ctx.goTo(self); // back to the top of this page
  };

  const startFinal = () => {
    // a new attempt is a fresh version of a site: the inspection kept for the visit goes
    session?.drop(FINAL_KEPT.inspection);
    setFi((prev) => finalInspectionFor(newSeed(), prev?.variant.id));
    setFiAttempt((n) => n + 1);
  };

  const wrongItems = useMemo(() => (result ? ASSESSMENT.filter((i) => result.wrong.includes(i.id)) : []), [result]);
  const decisionsBanked = units.has(ASSESSMENT_UNIT);
  const inspectionBanked = units.has(FINAL_INSPECTION_UNIT);
  const overall = assessmentPassed(units);

  return (
    <View style={cardStyles.well}>
      <Disclaimer />

      <Section title="HOW IT COUNTS">
        <Text style={cardStyles.p}>{ASSESSMENT_INTRO.body}</Text>
      </Section>

      <Section title="WHERE YOU STAND">
        <Text style={[styles.stand, decisionsBanked && { color: colors.green }]}>{decisionsBanked ? '✓ Part 1, the decisions: passed.' : '○ Part 1, the decisions: not passed yet.'}</Text>
        <Text style={[styles.stand, inspectionBanked && { color: colors.green }]}>{inspectionBanked ? '✓ Part 2, the final inspection: passed.' : '○ Part 2, the final inspection: not passed yet.'}</Text>
        {overall ? (
          <View style={[styles.verdict, styles.verdictPass]}>
            <Text style={[styles.verdictHead, { color: colors.green }]}>FINAL ASSESSMENT PASSED</Text>
            <Text style={styles.verdictLine}>This records what you decided in simulated scenarios. It says nothing about any real site.</Text>
          </View>
        ) : null}
      </Section>

      <Section title={attempt > 1 ? `PART 1 · THE DECISIONS · ATTEMPT ${attempt}` : 'PART 1 · THE DECISIONS'}>
        {ASSESSMENT.map((item) => (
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
        <DecisionsResultBlock result={result} wrongItems={wrongItems} answers={answers} lessonLink={lessonLink} onRetake={retake} />
      )}

      <Section title={fiAttempt > 1 ? `PART 2 · THE FINAL INSPECTION · ATTEMPT ${fiAttempt}` : 'PART 2 · THE FINAL INSPECTION'}>
        <Text style={cardStyles.p}>
          You inspect one site without help: nothing is marked, there is no count of hazards, and nothing is scored until you finish. You must pass this part as well as the decisions. Each new attempt gives you a fresh version of a site.
        </Text>
        {fi ? (
          <View ref={finalRef} collapsable={false} style={styles.final}>
            <InspectorBrief env={fi.env} />
            <InspectorWorkbench
              key={`${fi.variant.id}-${fiAttempt}`}
              mode="assessment"
              env={fi.env}
              objectIds={fi.variant.objectIds}
              keepKey={FINAL_KEPT.inspection}
              anchors={{ scene: 'sa.18.scene', key: 'sa.18.key', debrief: 'sa.18.debrief' }}
              lessonLink={lessonLink}
              onResult={(r) => {
                session?.bank(recordAssessmentPass(new Set(), { inspection: r }).added);
                setUnits((u) => recordAssessmentPass(u, { inspection: r }).units);
              }}
              onStartAgain={() => {
                startFinal();
                // the debrief the student was reading is gone: back to the new site's brief
                bringLater(() => finalRef.current, 'always');
              }}
              startAgainLabel="TRY A NEW FINAL INSPECTION"
            />
          </View>
        ) : (
          <Pressable onPress={startFinal} accessibilityRole="button" accessibilityLabel="Start the final inspection" style={({ pressed }) => [styles.button, pressed && cardStyles.choicePressed]}>
            <Text style={styles.buttonText}>START THE FINAL INSPECTION</Text>
          </Pressable>
        )}
      </Section>

      <Disclaimer />
    </View>
  );
}

function Disclaimer() {
  return (
    <View style={styles.disclaimer}>
      <Text style={styles.disclaimerHead}>READ THIS BEFORE AND AFTER</Text>
      <Text style={styles.disclaimerText}>{ASSESSMENT_DISCLAIMER}</Text>
    </View>
  );
}

function ItemCard({ item, picked, onPick, result, flagged }: { item: AssessmentItem; picked: string | undefined; onPick: (id: string) => void; result: DecisionsResult | null; flagged: boolean }) {
  const scored = !!result;
  // B5: only a PASSED attempt marks the right choice on the items.
  const passed = !!result?.passed;
  const right = scored && picked === item.correctId;
  return (
    <View style={[cardStyles.card, item.critical && cardStyles.cardCritical, scored && right && cardStyles.cardRight, flagged && styles.flagged]}>
      <Text style={styles.itemHead}>{`${scored ? (right ? '✓ ' : '✕ ') : ''}${item.id}`}</Text>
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
          const isRightChoice = c.id === item.correctId;
          const tone = scored ? scoredTone({ passed, selected: sel, isRightChoice, stops: item.critical || !!c.dangerous }) : sel ? 'sel' : 'idle';
          const verdict = scored ? scoredVerdict({ passed, selected: sel, isRightChoice }) : '';
          return (
            <Pressable
              key={c.id}
              onPress={scored ? undefined : () => onPick(c.id)}
              disabled={scored}
              accessibilityRole="radio"
              accessibilityState={{ checked: sel, disabled: scored }}
              accessibilityLabel={`${verdict ? c.text.replace(/\.$/, '') : c.text}${verdict}`}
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
      {scored && !right ? <Text style={styles.seeBelow}>Not correct. Why, and the lesson that teaches it, are in the result below.</Text> : null}
    </View>
  );
}

function DecisionsResultBlock({
  result,
  wrongItems,
  answers,
  lessonLink,
  onRetake,
}: {
  result: DecisionsResult;
  wrongItems: readonly AssessmentItem[];
  answers: Readonly<Record<string, string>>;
  lessonLink: InspectorLessonLink;
  onRetake: () => void;
}) {
  const passed = result.passed;
  const stopped = result.wrongCritical.length > 0;
  return (
    <View style={styles.result} accessibilityLiveRegion="polite">
      <Text style={cardStyles.sectionHead}>YOUR RESULT · THE DECISIONS</Text>
      <View style={[styles.verdict, passed ? styles.verdictPass : stopped ? styles.verdictStop : styles.verdictNot]}>
        <View style={cardStyles.stopHeadRow}>
          {stopped ? <StopGlyph size={20} /> : null}
          <Text style={[styles.verdictHead, { color: passed ? colors.green : stopped ? STOP_RED : colors.orange }]}>{passed ? 'DECISIONS PASSED' : stopped ? 'STOPPED · A CRITICAL DECISION WAS MISSED' : 'NOT PASSED YET'}</Text>
        </View>
        {stopped ? <Text style={styles.verdictLine}>If you get a critical decision wrong, the attempt does not pass, whatever the rest of your score is. Read why below, review the lesson, then make the decisions again as a fresh attempt.</Text> : null}
        <Text style={styles.verdictLine}>{`Correct decisions: ${result.correct}. A pass needs at least ${ASSESSMENT_PASS_MIN_CORRECT}.`}</Text>
        <Text style={[styles.verdictLine, !result.criticalAllCorrect && { color: '#ffb3a8' }]}>
          {result.criticalAllCorrect ? 'Critical decisions: every one correct.' : `Critical decisions missed: ${result.wrongCritical.join(', ')}. A pass needs every one correct.`}
        </Text>
        {passed ? <Text style={styles.verdictLine}>Part 1 is passed. It stays passed for this visit to the lab, whatever happens on a later attempt.</Text> : <Text style={styles.verdictLine}>{OWN_PICKS_LINE}</Text>}
      </View>

      {wrongItems.length ? (
        <View style={styles.review}>
          <Text style={cardStyles.sectionHead}>TO REVIEW</Text>
          {[...wrongItems].sort((a, b) => Number(b.critical) - Number(a.critical)).map((item) => {
            const pick = item.choices.find((c) => c.id === answers[item.id]);
            const link = lessonLink(item.lessonRef);
            return (
              <View key={item.id} style={[styles.reviewItem, item.critical && styles.reviewCritical]}>
                <View style={cardStyles.stopHeadRow}>
                  {item.critical ? <StopGlyph size={16} /> : null}
                  <Text style={[styles.itemHead, item.critical && { color: STOP_RED }]}>{`${item.id}${item.critical ? ' · STOP-WORK' : ''}`}</Text>
                </View>
                <Text style={cardStyles.checkPrompt}>{item.prompt}</Text>
                {pick ? (
                  <Text style={styles.reviewLine}>
                    <Text style={styles.reviewLabel}>Your answer: </Text>
                    {pick.text}
                  </Text>
                ) : null}
                {pick ? <Text style={[styles.reviewLine, item.critical ? { color: '#ffd9d3' } : { color: '#ffd0a6' }]}>{pick.why}</Text> : null}
                {/* B5: the rationale says which choice is right, so only a passed attempt prints it. */}
                {rationaleShown(result) ? (
                  <Text style={styles.reviewLine}>
                    <Text style={styles.reviewLabel}>The reason: </Text>
                    {item.rationale}
                  </Text>
                ) : null}
                {link ? (
                  link.go ? (
                    <Pressable onPress={link.go} accessibilityRole="link" accessibilityLabel={link.label} style={({ pressed }) => [styles.link, pressed && cardStyles.choicePressed]}>
                      <Text style={styles.linkText}>{`${link.label} ›`}</Text>
                    </Pressable>
                  ) : (
                    <Text style={styles.reviewLabel}>{link.label}</Text>
                  )
                ) : null}
              </View>
            );
          })}
        </View>
      ) : null}

      <Pressable onPress={onRetake} accessibilityRole="button" accessibilityLabel="Make the decisions again" style={({ pressed }) => [styles.button, styles.buttonAlt, pressed && cardStyles.choicePressed]}>
        <Text style={[styles.buttonText, { color: colors.amber }]}>MAKE THE DECISIONS AGAIN</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  disclaimer: { borderRadius: 10, borderWidth: 1, borderColor: 'rgba(111,168,255,0.5)', backgroundColor: 'rgba(111,168,255,0.07)', padding: 11, gap: 5 },
  disclaimerHead: { color: '#9fd0ff', fontFamily: fonts.oswaldMedium, fontSize: 10.5, letterSpacing: 1.4 },
  disclaimerText: { color: colors.textPrimary, fontFamily: fonts.barlowMedium, fontSize: 14.5, lineHeight: 20 },
  stand: { color: colors.textSecondary, fontFamily: fonts.barlowSemiBold, fontSize: 14.5, lineHeight: 21 },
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
  verdictStop: { borderColor: 'rgba(255,107,94,0.85)', backgroundColor: '#160c0b' },
  verdictHead: { fontFamily: fonts.oswaldSemiBold, fontSize: 16.5, letterSpacing: 1.1, flexShrink: 1 },
  verdictLine: { color: colors.textPrimary, fontFamily: fonts.barlowMedium, fontSize: 14.5, lineHeight: 20 },
  review: { gap: 10 },
  reviewItem: { borderRadius: 10, borderWidth: 1, borderColor: 'rgba(255,138,30,0.55)', backgroundColor: '#100d0a', padding: 11, gap: 6 },
  reviewCritical: { borderColor: 'rgba(255,107,94,0.8)', borderWidth: 1.5, backgroundColor: '#160c0b' },
  reviewLine: { color: colors.textSecondary, fontFamily: fonts.barlowRegular, fontSize: 14, lineHeight: 20 },
  reviewLabel: { color: colors.textSub, fontFamily: fonts.barlowSemiBold, fontSize: 14, lineHeight: 20 },
  link: { minHeight: 44, justifyContent: 'center', borderRadius: 8, borderWidth: 1, borderColor: colors.cyanBright, paddingHorizontal: 10, paddingVertical: 8, backgroundColor: 'rgba(127,212,255,0.06)' },
  linkText: { color: colors.cyanBright, fontFamily: fonts.barlowSemiBold, fontSize: 14, lineHeight: 19 },
  final: { gap: 12 },
});
