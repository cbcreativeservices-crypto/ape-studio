/**
 * Grounding & Electrical lab, page group B (Lessons 7, 8, 10) — the reading
 * pieces every group-B page draws in its Rack Unit well. They are the
 * approved Lesson 1 pilot's own pieces (pages/Lesson01Page.tsx: Section,
 * GlossaryChips, DetailToggle and the "what the display shows" box), copied
 * here unchanged in look and behavior because the pilot keeps them local to
 * its page: one look across the lab.
 *
 *   QUICK CHECKS  — the lab's ONE copy (DecisionCards.QuickChecks; owner
 *                   answer F4, 2026-12-15): scored by choice id; every picked
 *                   choice shows its why; a wrong pick explains and the
 *                   question stays open (never locks); once right, every
 *                   choice's why shows. LessonEnd only keeps the answers.
 *   GlossaryChips — only the names the lesson lists (verified live names).
 *   DetailToggle  — MORE DETAIL starts closed.
 *   LessonReading — WHY THIS MATTERS, KEY IDEAS, THE DRAWING.
 *   LessonEnd     — QUICK CHECKS (their WalkAnchor), TAKEAWAY, GLOSSARY, MORE
 *                   DETAIL; it calls ctx.markDone() once every check is right
 *                   AND the hands-on step has been done once (owner answers
 *                   D1 + D5, 2026-12-15; handsOnGoal.ts): the page hands in
 *                   `goalReached` and the one line that says what is still
 *                   to do.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../../../../theme/tokens';
import type { PageCtx } from '../../kit/PagedLab';
import { useGlossaryOpener } from '../../../../features/glossary/glossaryLink';
import type { LessonDef, SimState } from '../labTypes';
import { QuickChecks } from './DecisionCards';

// The quick-check card used to be exported from this file too; the name still is (it hands on the lab's one copy).
export { CheckCard } from './DecisionCards';

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionHead}>{title}</Text>
      {children}
    </View>
  );
}

/** WHAT THE DISPLAY SHOWS: the lesson's own words for the state on the
 *  glass, announced politely when it changes. */
export function NowBox({ shown, extra, alert = false }: { shown: readonly SimState[]; extra?: ReactNode; alert?: boolean }) {
  return (
    <View style={[styles.now, alert && styles.nowAlert]} accessibilityLiveRegion="polite">
      <Text style={[styles.nowHead, alert && { color: '#ff6b5e' }]}>WHAT THE DISPLAY SHOWS</Text>
      {shown.map((s) => (
        <View key={s.id} style={styles.nowItem}>
          <Text style={styles.nowLabel}>{s.label}</Text>
          <Text style={styles.nowText}>{s.caption}</Text>
          {s.alert ? (
            <View style={styles.alert}>
              <Text style={styles.alertHead}>⚠ WARNING</Text>
              <Text style={styles.alertText}>{s.alert}</Text>
            </View>
          ) : null}
        </View>
      ))}
      {extra}
    </View>
  );
}

/** The opening reading: purpose, points, the drawing's caption. */
export function LessonReading({ lesson }: { lesson: LessonDef }) {
  return (
    <>
      <Section title="WHY THIS MATTERS">
        <Text style={styles.p}>{lesson.purpose}</Text>
      </Section>
      <Section title="KEY IDEAS">
        {lesson.points.map((p, i) => (
          <View key={i} style={styles.point}>
            <Text style={styles.bullet}>•</Text>
            <Text style={[styles.p, styles.pointText]}>{p}</Text>
          </View>
        ))}
      </Section>
      <Section title="THE DRAWING">
        <Text style={styles.p}>{lesson.figure.caption}</Text>
      </Section>
    </>
  );
}

/** TRY IT: the interaction's intro and a row per control (label · range, note). */
export function TryIt({ intro, rows }: { intro: string; rows: readonly { name: string; note?: string }[] }) {
  return (
    <Section title="TRY IT">
      <Text style={styles.p}>{intro}</Text>
      <View style={styles.controls}>
        {rows.map((c) => (
          <View key={c.name} style={styles.controlRow}>
            <Text style={styles.controlName}>{c.name}</Text>
            {c.note ? <Text style={styles.controlNote}>{c.note}</Text> : null}
          </View>
        ))}
      </View>
      <Text style={styles.dockHint}>Every control is in the dock at the bottom of the screen.</Text>
    </Section>
  );
}

/** QUICK CHECKS → TAKEAWAY → GLOSSARY → MORE DETAIL. Marks the page done once
 *  every check is answered correctly (scored by choice id) AND the page has
 *  once been in the state its guide asks for last (`goalReached`, owner
 *  answers D1 + D5). `goalLeft`: that step in the guide's own words while it
 *  is still to do (handsOnGoal.ts goalLine); null = nothing more. */
export function LessonEnd({
  lesson,
  ctx,
  checksAnchor,
  goalReached,
  goalLeft,
}: {
  lesson: LessonDef;
  ctx: PageCtx;
  checksAnchor: `${string}.${string}`;
  goalReached: boolean;
  goalLeft: string | null;
}) {
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const allRight = lesson.checks.every((q) => (answers[q.id] ?? []).includes(q.correctId));
  useEffect(() => {
    if (allRight && goalReached && !ctx.isDone) ctx.markDone();
    // ctx.markDone is stable per page; isDone guards a second mark
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allRight, goalReached]);
  return (
    <>
      {/* The one QUICK CHECKS of the lab (DecisionCards.QuickChecks; owner answer F4, 2026-12-15). */}
      <QuickChecks
        checks={lesson.checks}
        anchor={checksAnchor}
        answers={answers}
        allRight={allRight}
        onPick={(qid, id) => setAnswers((a) => ({ ...a, [qid]: [...(a[qid] ?? []).filter((x) => x !== id), id] }))}
        goalLeft={goalLeft}
      />

      <View style={styles.takeaway}>
        <Text style={styles.takeHead}>TAKEAWAY</Text>
        <Text style={styles.takeText}>{lesson.takeaway}</Text>
      </View>

      <GlossaryChips names={lesson.glossary} />

      {lesson.details?.length ? (
        <Section title="MORE DETAIL">
          {lesson.details.map((d) => (
            <DetailToggle key={d.title} title={d.title} body={d.body} />
          ))}
        </Section>
      ) : null}
    </>
  );
}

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
export function DetailToggle({ title, body }: { title: string; body: string[] }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.detail}>
      <Pressable onPress={() => setOpen((o) => !o)} accessibilityRole="button" accessibilityState={{ expanded: open }} style={styles.detailHead}>
        <Text style={styles.detailMark}>{open ? '▾' : '▸'}</Text>
        <Text style={styles.detailTitle}>{title}</Text>
      </Pressable>
      {open ? body.map((b, i) => <Text key={i} style={styles.p}>{b}</Text>) : null}
    </View>
  );
}

export const partStyles = StyleSheet.create({
  well: { gap: 14, paddingBottom: 8 },
  p: { color: colors.textSecondary, fontFamily: fonts.barlowRegular, fontSize: 14.5, lineHeight: 21 },
  small: { color: colors.textSub, fontFamily: fonts.barlowRegular, fontSize: 13.5, lineHeight: 19 },
  listHead: { color: '#9fd0ff', fontFamily: fonts.oswaldMedium, fontSize: 10.5, letterSpacing: 1.4, marginTop: 4 },
  listItem: { color: colors.textPrimary, fontFamily: fonts.barlowMedium, fontSize: 14, lineHeight: 20 },
});

const styles = StyleSheet.create({
  now: { borderRadius: 10, borderWidth: 1, borderColor: 'rgba(111,168,255,0.5)', backgroundColor: 'rgba(111,168,255,0.07)', padding: 10, gap: 6 },
  nowAlert: { borderColor: 'rgba(255,107,94,0.6)', backgroundColor: 'rgba(255,107,94,0.06)' },
  nowHead: { color: '#9fd0ff', fontFamily: fonts.oswaldMedium, fontSize: 10.5, letterSpacing: 1.4 },
  nowItem: { gap: 3 },
  nowLabel: { color: colors.amber, fontFamily: fonts.oswaldMedium, fontSize: 12.5, letterSpacing: 0.6 },
  nowText: { color: colors.textPrimary, fontFamily: fonts.barlowMedium, fontSize: 14.5, lineHeight: 20 },
  alert: { marginTop: 4, borderRadius: 8, borderWidth: 1, borderColor: 'rgba(255,107,94,0.75)', backgroundColor: 'rgba(40,10,8,0.6)', padding: 9, gap: 3 },
  alertHead: { color: '#ff6b5e', fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 1.2 },
  alertText: { color: colors.textPrimary, fontFamily: fonts.barlowSemiBold, fontSize: 14, lineHeight: 20 },
  section: { gap: 8 },
  sectionHead: { color: colors.amberLabel, fontFamily: fonts.oswaldMedium, fontSize: 12, letterSpacing: 1.6 },
  p: { color: colors.textSecondary, fontFamily: fonts.barlowRegular, fontSize: 14.5, lineHeight: 21 },
  point: { flexDirection: 'row', gap: 8 },
  bullet: { color: colors.amber, fontFamily: fonts.barlowSemiBold, fontSize: 14.5, lineHeight: 21 },
  pointText: { flex: 1 },
  controls: { gap: 6 },
  controlRow: { borderLeftWidth: 2, borderLeftColor: colors.amber, paddingLeft: 9, gap: 1 },
  controlName: { color: colors.textPrimary, fontFamily: fonts.oswaldMedium, fontSize: 12.5, letterSpacing: 0.8 },
  controlNote: { color: colors.textSub, fontFamily: fonts.barlowRegular, fontSize: 13.5, lineHeight: 19 },
  dockHint: { color: colors.textMuted, fontFamily: fonts.barlowRegular, fontSize: 13, lineHeight: 18 },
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
});
