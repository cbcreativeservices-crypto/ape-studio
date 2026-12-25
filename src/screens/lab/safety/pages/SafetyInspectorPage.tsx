/**
 * Lesson 15 — Safety Inspector (Pro Audio Safety Lab, page 15; spec §10,
 * default S4). A reading / decision page (no live display, so no Rack Unit),
 * in the Grounding lab's card-lesson frame (CardLessonFrame):
 *
 *   THE DRAWING   the nine-step workflow and the object card with its status
 *                 tags and decisions (art/d_workflow), KEY in the same frame;
 *   TRY IT        the STATUS TAGS and DECISIONS legend; the three PRACTICE
 *                 CARDS (open one at a time); then THE SAFETY INSPECTOR: choose
 *                 one of the eight sites, read its brief, inspect it in GUIDED
 *                 practice (InspectorWorkbench), read the debrief;
 *   QUICK CHECKS  three.
 *
 * The lesson counts (ctx.markDone) once every practice card and every quick
 * check is answered correctly AND the two required guided inspections
 * (Recording Studio, Touring Load-In and Load-Out: units inspect_studio /
 * inspect_touring) have each been passed. A pass is recorded only through
 * recordInspectionPass, which only ever adds. The other six sites are open
 * practice. Nothing blocks paging; there is no timer and no sound.
 *
 * A passed required inspection is also kept by the lab screen
 * (useSafetySession: memory only, for this visit to the lab), so leaving the
 * lesson by PREV / NEXT / CONTENTS or a "Taught in Lesson N" link does not
 * lose it (audit S-C-002, 2026-12-14). Tapping the site that is already open
 * changes nothing (S-C-003): START THIS SITE AGAIN is the restart.
 *
 * WORK IN PROGRESS is kept the same way (owner answers F3 + B6, 2026-12-15;
 * useKeptState): the practice-card answers, the card and the site that are
 * open, the quick checks once every one is right, and the inspection in
 * progress (InspectorWorkbench `keepKey`). Another site, or START THIS SITE
 * AGAIN, drops the inspection; START OVER empties everything; nothing outlives
 * the lab screen. Kept work is never a pass and never credit.
 */
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../../../../theme/tokens';
import type { PageCtx } from '../../kit/PagedLab';
import { useBringLater } from '../../kit/bringIntoView';
import { WalkAnchor } from '../../../../features/lab/walkthrough/WalkAnchor';
import { WalkthroughHost } from '../../../../features/lab/walkthrough/WalkthroughHost';
import { useWalkState } from '../../../../features/lab/walkthrough/useWalkState';
import { useWalkUp } from '../../../../features/lab/walkthrough/walkFocus';
import type { WalkBinding, WalkSetters } from '../../../../features/lab/walkthrough/types';
import { CardLessonFrame, DecisionCardView, StopGlyph, cardStyles, isRight } from '../../grounding/pages/DecisionCards';
import type { LessonDef } from '../../grounding/labTypes';
import { SAFETY_LESSON_15 } from '../data/lesson15';
import { SAFETY_LESSONS, ENVIRONMENTS } from '../data/index';
import { REQUIRED_INSPECTIONS } from '../units';
import type { EnvironmentId } from '../labTypes';
import { WorkflowFigure } from '../art/d_workflow/scene';
import { SIM_WORDS, STATUS_WORDS, environmentById, inspectionUnit, recordInspectionPass } from '../engine/inspection';
import { InspectorBrief, InspectorWorkbench, type InspectorLessonLink } from './InspectorWorkbench';
import { SITE_CHOSEN, practiceEntryAnchor } from './InspectorWalk';
import { useSafetySession } from './safetySession';
import { useKeptState } from './useKeptWork';
import { SAFETY_WALKS } from './safetyGuides';

const L = SAFETY_LESSON_15;
/** The lesson frame is the Grounding lab's; the safety lesson has the same shape. */
const FRAME_LESSON = L as unknown as LessonDef;
const CARDS = L.interaction.kind === 'cards' ? L.interaction.cards : [];
export const INSPECTOR_WALK = SAFETY_WALKS[15];
/** No setters: every open, answer and site choice is the learner's own (no "Show me"). */
const NO_SETTERS: WalkSetters = {};

export const INSPECTOR_NUM = 15;

/** The names Lesson 15's work in progress is kept under for the visit (F3 + B6). */
export const L15_KEPT = {
  answers: 'l15/answers',
  card: 'l15/card',
  checks: 'l15/checks',
  site: 'l15/site',
  attempt: 'l15/attempt',
  inspection: 'l15/inspection',
} as const;
/** The three quick checks' own answers, kept for the visit under this name (F3; a name of its own beside
 *  L15_KEPT.checks, which keeps only "every check right"). */
export const L15_CHECK_ANSWERS = 'l15/checkAnswers';

/** The legend uses the SAME words the object list and the object sheet print (engine STATUS_WORDS / SIM_WORDS):
 *  one state had three names (pass-1 redo 2026-12-14, S-TXT3-021). */
export const STATUS_TAGS: readonly string[] = [STATUS_WORDS.unseen, STATUS_WORDS.inspected, STATUS_WORDS.recorded, SIM_WORDS.pending, SIM_WORDS.addressed];
export const DECISION_TAGS = ['Proceed', 'Correct', 'Hold', 'Emergency'] as const;

export function SafetyInspectorPage({ ctx, lessonPage, walkHost = false }: { ctx: PageCtx; lessonPage?: (num: number) => number | undefined; walkHost?: boolean }) {
  // Work in progress, kept for this visit to the lab (F3 + B6): leaving the lesson and coming back loses none of it.
  const [answers, setAnswers] = useKeptState<Record<string, string[]>>(L15_KEPT.answers, {});
  const pick = (qid: string, cid: string) => setAnswers((a) => ({ ...a, [qid]: [...(a[qid] ?? []).filter((x) => x !== cid), cid] }));
  const [openCard, setOpenCard] = useKeptState<string | undefined>(L15_KEPT.card, undefined);
  const [taps, setTaps] = useState(0);
  const [checksDone, setChecksDone] = useKeptState<boolean>(L15_KEPT.checks, ctx.isDone);
  // The three quick checks keep their marks for the visit as well (F3): only "every check right" was kept, so
  // after a "Taught in Lesson N" link and back the lesson still counted but the three cards came back unmarked.
  const [checkAnswers, setCheckAnswers] = useKeptState<Record<string, string[]>>(L15_CHECK_ANSWERS, {});
  const pickCheck = (qid: string, cid: string) => setCheckAnswers((a) => ({ ...a, [qid]: [...(a[qid] ?? []).filter((x) => x !== cid), cid] }));
  // A required inspection passed earlier in this visit comes back with the page (S-C-002).
  const session = useSafetySession();
  const [units, setUnits] = useState<Set<string>>(() => new Set([...(ctx.isDone ? REQUIRED_INSPECTIONS : []), ...(session?.units() ?? [])]));
  const [envId, setEnvId] = useKeptState<EnvironmentId | undefined>(L15_KEPT.site, undefined);
  const [attempt, setAttempt] = useKeptState<number>(L15_KEPT.attempt, 1);
  const bringLater = useBringLater();
  const walkUp = useWalkUp();
  const briefRef = useRef<View>(null);

  const cardsRight = ctx.isDone || (CARDS.length > 0 && CARDS.every((c) => isRight(answers, c.id, c.correctId)));
  const inspectionsDone = REQUIRED_INSPECTIONS.every((u) => units.has(u));
  useEffect(() => {
    if (cardsRight && checksDone && inspectionsDone && !ctx.isDone) ctx.markDone();
    // ctx.markDone is stable per page; isDone guards a second mark
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cardsRight, checksDone, inspectionsDone]);

  // The saved "done" can arrive after the page is drawn (a slow read): the
  // required sites and the checks then follow it (S-C-008).
  useEffect(() => {
    if (!ctx.isDone) return;
    setChecksDone(true);
    setUnits((u) => (REQUIRED_INSPECTIONS.every((x) => u.has(x)) ? u : new Set([...u, ...REQUIRED_INSPECTIONS])));
  }, [ctx.isDone]);

  /** The frame marks "every quick check right" here, not the whole page. */
  const frameCtx: PageCtx = { ...ctx, isDone: checksDone, markDone: () => setChecksDone(true) };

  const lessonLink: InspectorLessonLink = (id) => {
    const l = SAFETY_LESSONS.find((x) => x.id === id);
    if (!l) return undefined;
    const idx = lessonPage?.(l.num);
    return { label: `Taught in Lesson ${l.num}: ${l.title}`, go: idx !== undefined && ctx.goTo ? () => ctx.goTo?.(idx) : undefined };
  };

  const env = envId ? environmentById(envId) : undefined;
  const choose = (id: EnvironmentId) => {
    // Every tap on a site, or on a practice card, is a change the guide sees (audit pass 2, S2-002 / S2-013):
    // the site step could not finish once any site was open, nor an "Open …" step whose card was open already.
    setTaps((n) => n + 1);
    // The site already open stays as it is: its records are not wiped (S-C-003).
    if (id === envId) return;
    setEnvId(id);
    setAttempt((n) => n + 1);
    // another site is a fresh inspection: the one kept for the visit goes (F3 + B6)
    session?.drop(L15_KEPT.inspection);
    // The brief opens UNDER the list of six sites: on a phone that is below the screen, and the tap seemed to do
    // nothing but mark the row (Pixel 7 Pro, 2026-12-15). The page shows the brief; a brief already in the upper
    // part of the screen stays where it is. While a guide card is up the guide places the page (its card and
    // what it lights): asked for both, the page went down to the brief and straight back up to the card.
    if (!walkUp) bringLater(() => briefRef.current);
  };

  const walkState = useWalkState({ card: openCard, site: envId ? SITE_CHOSEN : undefined, taps });
  const walk: WalkBinding = { walk: INSPECTOR_WALK, state: walkState, setters: NO_SETTERS };
  const open = CARDS.find((c) => c.id === openCard);

  return (
    <>
      <CardLessonFrame
        lesson={FRAME_LESSON}
        ctx={frameCtx}
        checksAnchor="sa.15.checks"
        checkAnswers={[checkAnswers, pickCheck]}
        figure={<WorkflowFigure keyItems={L.figure.key} a11yLabel={L.figure.caption} />}
      >
        <View style={styles.legend}>
          <WalkAnchor id="sa.15.status" style={styles.legendBlock}>
            <Text style={cardStyles.groupHead}>STATUS TAGS</Text>
            <View style={styles.tags}>
              {STATUS_TAGS.map((t) => (
                <Text key={t} style={styles.tag}>
                  {t}
                </Text>
              ))}
            </View>
            <Text style={styles.small}>These are the tags a hazard moves through. An inspected hazard is not corrected yet. A pending hazard is controlled for now and waits for the qualified person.</Text>
          </WalkAnchor>
          <WalkAnchor id="sa.15.decision" style={styles.legendBlock}>
            <Text style={cardStyles.groupHead}>DECISIONS</Text>
            <View style={styles.tags}>
              {DECISION_TAGS.map((t) => (
                <Text key={t} style={styles.tag}>
                  {t}
                </Text>
              ))}
            </View>
            <Text style={styles.small}>Proceed means carry on with things as they are. Correct means have it fixed now, by the right person, then carry on. Hold stops that work until the hazard is controlled or confirmed. Emergency means protect people and get help now.</Text>
          </WalkAnchor>
        </View>

        <WalkAnchor id="sa.15.cards" style={cardStyles.list}>
          <Text style={cardStyles.groupHead}>PRACTICE CARDS · OPEN ONE</Text>
          {CARDS.map((c) => {
            const isOpen = c.id === openCard;
            const done = isRight(answers, c.id, c.correctId);
            return (
              <WalkAnchor key={c.id} id={practiceEntryAnchor(c.id)}>
              <Pressable
                onPress={() => {
                  setOpenCard(c.id);
                  setTaps((n) => n + 1);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: isOpen }}
                accessibilityLabel={`${c.title}${c.critical ? ', a stop-work decision' : ''}${done ? ', answered correctly' : ''}${isOpen ? ', open' : ''}`}
                style={({ pressed }) => [cardStyles.entry, isOpen && cardStyles.entryOpen, c.critical && cardStyles.entryCritical, pressed && cardStyles.choicePressed]}
              >
                <Text style={[cardStyles.entryMark, done && { color: colors.green }]}>{done ? '✓' : isOpen ? '▸' : '○'}</Text>
                <Text style={[cardStyles.entryText, isOpen && { color: colors.textPrimary }]}>{c.title}</Text>
                {c.critical ? <StopGlyph size={18} /> : null}
              </Pressable>
              </WalkAnchor>
            );
          })}
        </WalkAnchor>
        {open ? (
          <DecisionCardView key={open.id} card={open} tried={answers[open.id] ?? []} onPick={(cid) => pick(open.id, cid)} detailsHead="THE SITUATION" />
        ) : (
          <View style={cardStyles.empty}>
            <Text style={cardStyles.emptyText}>Open a practice card from the list to read the situation.</Text>
          </View>
        )}
        {cardsRight && !ctx.isDone ? <Text style={cardStyles.allRight}>✓ Every practice card is answered correctly.</Text> : null}

        <View style={styles.inspector}>
          <Text style={cardStyles.sectionHead}>THE SAFETY INSPECTOR</Text>
          <Text style={cardStyles.p}>
            This lesson counts once every practice card and quick check is right and you have passed guided inspections of the Recording Studio and of Touring Load-In and Load-Out. The other sites are open practice: inspect any of them as often as you like.
          </Text>
          <WalkAnchor id="sa.15.sites" style={cardStyles.list}>
            <Text style={cardStyles.groupHead}>CHOOSE A SITE</Text>
            {ENVIRONMENTS.map((e) => {
              const unit = inspectionUnit(e.id);
              const passed = !!unit && units.has(unit);
              const isOpen = e.id === envId;
              const tail = `${unit ? ' · required for this lesson' : ' · open practice'}${passed ? ' · passed' : ''}`;
              return (
                <Pressable
                  key={e.id}
                  onPress={() => choose(e.id)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isOpen }}
                  accessibilityLabel={`${e.title}${tail}${isOpen ? ', open' : ''}`}
                  style={({ pressed }) => [cardStyles.entry, isOpen && cardStyles.entryOpen, pressed && cardStyles.choicePressed]}
                >
                  <Text style={[cardStyles.entryMark, passed && { color: colors.green }]}>{passed ? '✓' : isOpen ? '▸' : '○'}</Text>
                  <View style={styles.siteBody}>
                    <Text style={[cardStyles.entryText, isOpen && { color: colors.textPrimary }]}>{e.title}</Text>
                    <Text style={[styles.siteTail, unit ? { color: '#9fd0ff' } : null]}>{tail.slice(3)}</Text>
                  </View>
                </Pressable>
              );
            })}
          </WalkAnchor>

          <View ref={briefRef} collapsable={false}>
          <WalkAnchor id="sa.15.brief">
            {env ? (
              <InspectorBrief env={env} />
            ) : (
              <View style={cardStyles.empty}>
                <Text style={cardStyles.emptyText}>Choose a site above to read its brief: your role, the task, the site rules and the resources you have.</Text>
              </View>
            )}
          </WalkAnchor>
          </View>

          {env ? (
            <InspectorWorkbench
              key={`${env.id}-${attempt}`}
              mode="guided"
              env={env}
              keepKey={L15_KEPT.inspection}
              anchors={{ scene: 'sa.15.scene', key: 'sa.15.scene_key', debrief: 'sa.15.debrief' }}
              lessonLink={lessonLink}
              onResult={(r) => {
                if (!r.passed) return;
                const unit = inspectionUnit(env.id);
                if (unit) session?.bank([unit]);
                setUnits((u) => recordInspectionPass(u, env.id, r).units);
              }}
              onStartAgain={() => {
                setAttempt((n) => n + 1);
                // the debrief the student was reading is gone: back to the brief and the fresh plan
                bringLater(() => briefRef.current, 'always');
                // a fresh inspection: the one kept for the visit goes (F3 + B6)
                session?.drop(L15_KEPT.inspection);
              }}
              startAgainLabel="START THIS SITE AGAIN"
            />
          ) : (
            <WalkAnchor id="sa.15.debrief">
              <View style={cardStyles.empty}>
                <Text style={cardStyles.emptyText}>The debrief appears here when you finish an inspection: what was addressed, anything missed and why, and a retry.</Text>
              </View>
            </WalkAnchor>
          )}
        </View>
      </CardLessonFrame>
      {walkHost ? <WalkthroughHost binding={walk} /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  legend: { gap: 10 },
  legendBlock: { gap: 6, borderRadius: 10, borderWidth: 1, borderColor: '#2c2c33', backgroundColor: '#0f0f12', padding: 10 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: { color: colors.textPrimary, fontFamily: fonts.oswaldMedium, fontSize: 12, letterSpacing: 0.6, borderRadius: 5, borderWidth: 1, borderColor: '#4a4e58', paddingHorizontal: 7, paddingVertical: 3 },
  small: { color: colors.textSecondary, fontFamily: fonts.barlowRegular, fontSize: 13.5, lineHeight: 19 },
  inspector: { gap: 12, marginTop: 6 },
  siteBody: { flex: 1, gap: 1 },
  siteTail: { color: colors.textMuted, fontFamily: fonts.barlowMedium, fontSize: 12.5, lineHeight: 17 },
});
