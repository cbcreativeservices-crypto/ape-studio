/**
 * Electronics Workbench lab — the reading well's pieces, the SAME as the
 * Grounding lab's (grounding/pages/lessonPartsA: Section, NowBox, CheckCard,
 * GlossaryChips, DetailToggle and their styles, imported, never copied), put
 * together for this lab's lesson shape:
 *
 *   WHAT THE DISPLAY SHOWS   the lesson's own state captions, live
 *   YOUR TASK                the hands-on work, ticked as it is done
 *   WHY THIS MATTERS · KEY IDEAS · THE DRAWING · TRY IT (the controls)
 *   QUICK CHECKS             three, scored by choice id, never locked
 *   TAKEAWAY · GLOSSARY · MORE DETAIL (closed)
 *
 * A lesson counts once its task is done AND every quick check is answered
 * correctly (default E10, PAUSED for the owner's review [MD:D89]).
 */
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../../../../theme/tokens';
import { WalkAnchor } from '../../../../features/lab/walkthrough/WalkAnchor';
import type { PageCtx } from '../../kit/PagedLab';
import { CheckCard, DetailToggle, GlossaryChips, Section, partStyles } from '../../grounding/pages/lessonPartsA';
import type { ElectronicsLessonDef, QuickCheck, TaskItem } from '../labTypes';
import { useEwMemory } from './pageMemory';

export { NowBox, Section, partStyles } from '../../grounding/pages/lessonPartsA';

/** The display's honesty note: ONE plain sentence, short enough for the rack's two lines on a 360 dp phone. The
 *  rack cuts a note after two lines, and every lesson's own MODEL line is longer than that: on 2026-12-15 the
 *  browser showed "ideal parts. The source holds exactly 5 V, …" cut mid-claim on every bench page. The lesson's
 *  MODEL line, which says what this bench assumes, is printed whole under THE DRAWING (ModelLine). */
export const MODEL_NOTE = 'A simplified teaching model: real parts and instruments read a little differently.';

/** The lesson's (or case's) own MODEL line, whole, as the cards lessons print it. */
export function ModelLine({ model }: { model: string }) {
  return <Text style={styles.model}>{model}</Text>;
}

/** `ew.NN.<name>`: this lab's walkthrough anchor for a part of lesson `num`. */
export const ewAnchor = (num: number, name: string) => `ew.${String(num).padStart(2, '0')}.${name}` as `${string}.${string}`;

/** Which task lines are done, given every state the display has shown. */
export function taskDone(task: readonly TaskItem[] | undefined, seen: ReadonlySet<string>): boolean[] {
  return (task ?? []).map((t) => t.proof.length > 0 && t.proof.every((id) => seen.has(id)));
}

/** YOUR TASK: each line ticks once the display has shown what it asks for. */
export function TaskBox({ num, task, done }: { num: number; task: readonly TaskItem[]; done: readonly boolean[] }) {
  if (!task.length) return null;
  const all = done.every(Boolean);
  return (
    <WalkAnchor id={ewAnchor(num, 'task')} style={[styles.task, all && styles.taskAll]}>
      <Text style={styles.taskHead}>YOUR TASK</Text>
      {task.map((t, i) => (
        <View key={t.id} style={styles.taskRow} accessible accessibilityLabel={`${done[i] ? 'Done' : 'Not done yet'}: ${t.text}`}>
          <Text style={[styles.taskMark, done[i] && { color: colors.green }]}>{done[i] ? '✓' : '○'}</Text>
          <Text style={[styles.taskText, done[i] && styles.taskTextDone]}>{t.text}</Text>
        </View>
      ))}
      {all ? <Text style={partStyles.allRight}>✓ The task is done.</Text> : null}
    </WalkAnchor>
  );
}

/** The lesson's reading. `controls` = the dock's controls as the lesson data words them (a cards lesson has none). */
export function Reading({ L, intro, controls }: { L: ElectronicsLessonDef; intro: string; controls?: readonly { id: string; label: string; range?: string; note?: string }[] }) {
  return (
    <>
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

      <Section title="THE DRAWING">
        <Text style={partStyles.p}>{L.figure.caption}</Text>
        <ModelLine model={L.model} />
      </Section>

      <Section title="TRY IT">
        <Text style={partStyles.p}>{intro}</Text>
        {controls?.length ? (
          <>
            <View style={partStyles.controls}>
              {controls.map((c) => (
                <View key={c.id} style={partStyles.controlRow}>
                  <Text style={partStyles.controlName}>{c.range ? `${c.label} · ${c.range}` : c.label}</Text>
                  {c.note ? <Text style={partStyles.controlNote}>{c.note}</Text> : null}
                </View>
              ))}
            </View>
            <Text style={partStyles.dockHint}>Every control is in the dock at the bottom of the screen.</Text>
          </>
        ) : null}
      </Section>
    </>
  );
}

/** The quick-check answers, and whether every one is right. Marks the page done (once) when they all are AND the
 *  lesson's hands-on work (`workDone`) is done. */
/** The quick checks' answers, remembered under the page's memory scope (HOLD 9, 2026-12-16: a page you come back to is as
 *  you left it). */
export function useChecks(checks: readonly QuickCheck[], ctx: PageCtx, workDone: boolean, scope = '') {
  const [answers, setAnswers] = useEwMemory<Record<string, string[]>>(scope, 'checks', {});
  const allRight = checks.every((q) => (answers[q.id] ?? []).includes(q.correctId));
  const finished = allRight && workDone;
  useEffect(() => {
    if (finished && !ctx.isDone) ctx.markDone();
    // ctx.markDone is stable per page; isDone guards a second mark
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished]);
  const pick = (qid: string, id: string) => setAnswers((a) => ({ ...a, [qid]: [...(a[qid] ?? []).filter((x) => x !== id), id] }));
  return { answers, allRight, pick };
}

/** QUICK CHECKS, the TAKEAWAY, the GLOSSARY chips and MORE DETAIL. */
export function End({
  L,
  answers,
  allRight,
  workDone,
  workName = 'task',
  onPick,
}: {
  L: ElectronicsLessonDef;
  answers: Record<string, string[]>;
  allRight: boolean;
  /** Whether the hands-on work is done (the note under the checks says what is still open). */
  workDone: boolean;
  /** What the hands-on work is called on this page: "task", "cards" or "jobs". */
  workName?: 'task' | 'cards' | 'jobs';
  onPick: (qid: string, id: string) => void;
}) {
  return (
    <>
      <WalkAnchor id={ewAnchor(L.num, 'checks')} style={partStyles.checks}>
        <Text style={partStyles.sectionHead}>QUICK CHECKS</Text>
        {L.checks.map((q, i) => (
          <CheckCard key={q.id} n={i + 1} q={q} tried={answers[q.id] ?? []} onPick={(id) => onPick(q.id, id)} />
        ))}
        {allRight ? <Text style={partStyles.allRight}>✓ Every quick check is answered correctly.</Text> : null}
        {allRight && !workDone ? <Text style={styles.stillOpen}>{workName === 'cards' ? 'The lesson counts as complete once every card above is answered correctly too.' : workName === 'jobs' ? 'The lesson counts as complete once every job above is passed too.' : 'The lesson counts as complete once YOUR TASK above is done too.'}</Text> : null}
      </WalkAnchor>

      <View style={partStyles.takeaway}>
        <Text style={partStyles.takeHead}>TAKEAWAY</Text>
        <Text style={partStyles.takeText}>{L.takeaway}</Text>
      </View>

      <GlossaryChips names={L.glossary} />

      {L.details?.length ? (
        <Section title="MORE DETAIL">
          {L.details.map((d) => (
            <DetailToggle key={d.title} title={d.title} body={d.body} />
          ))}
        </Section>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  model: { color: colors.textSub, fontFamily: fonts.barlowRegular, fontSize: 13.5, lineHeight: 19 },
  task: { borderRadius: 10, borderWidth: 1, borderColor: 'rgba(240,180,60,0.5)', backgroundColor: 'rgba(240,180,60,0.06)', padding: 10, gap: 7 },
  taskAll: { borderColor: 'rgba(55,224,95,0.55)', backgroundColor: 'rgba(55,224,95,0.05)' },
  taskHead: { color: colors.amber, fontFamily: fonts.oswaldMedium, fontSize: 10.5, letterSpacing: 1.4 },
  taskRow: { flexDirection: 'row', gap: 9, alignItems: 'flex-start' },
  taskMark: { color: colors.textMuted, fontFamily: fonts.oswaldSemiBold, fontSize: 14, lineHeight: 20, width: 14, textAlign: 'center' },
  taskText: { flex: 1, color: colors.textPrimary, fontFamily: fonts.barlowMedium, fontSize: 14.5, lineHeight: 20 },
  taskTextDone: { color: colors.textSecondary },
  stillOpen: { color: colors.orange, fontFamily: fonts.barlowMedium, fontSize: 13.5, lineHeight: 19 },
});
