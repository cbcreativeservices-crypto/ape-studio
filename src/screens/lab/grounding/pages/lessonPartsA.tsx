/**
 * Page group A (Lessons 3, 4, 6) — the reading well's pieces, the SAME as the
 * approved Lesson 1 pilot's (pages/Lesson01Page.tsx: Section, GlossaryChips,
 * DetailToggle and its styles), kept in one place so the three pages of this
 * group read exactly alike. The pilot keeps its own copy of those (it is not
 * edited by this group).
 *
 *   • QUICK CHECKS are the lab's ONE copy (DecisionCards.QuickChecks; owner
 *     answer F4, 2026-12-15): scored by choice id; every picked choice shows
 *     its why; a wrong pick explains and never locks; once right, every why
 *     shows. This file only keeps the answers (useLessonChecks).
 *   • DONE = every quick check right AND the hands-on step done once (owner
 *     answers D1 + D5, 2026-12-15; handsOnGoal.ts): the page hands in
 *     `goalReached` and the one line that says what is still to do.
 *   • GLOSSARY chips: only the names the lesson lists.
 *   • MORE DETAIL blocks start closed.
 *   • WHAT THE DISPLAY SHOWS: the lesson's own state captions, live, with the
 *     state's alert (a ⚠ WARNING, or ⚠ STOP WORK for a stop-work state).
 */
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../../../../theme/tokens';
import { useGlossaryOpener } from '../../../../features/glossary/glossaryLink';
import type { PageCtx } from '../../kit/PagedLab';
import type { LessonDef, SimState } from '../labTypes';
import { QuickChecks, cardStyles } from './DecisionCards';

// The quick-check card lived in this file until owner answer F4 (2026-12-15). Two other labs import it from
// here (safety/pages/groupCParts, electronics/pages/lessonParts), so this path keeps working: it hands on the
// lab's one copy. Same props as before: { n, q, tried, onPick }.
export { CheckCard } from './DecisionCards';

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={partStyles.section}>
      <Text style={partStyles.sectionHead}>{title}</Text>
      {children}
    </View>
  );
}

/** What the display shows now: the lesson's state captions (and alerts). */
export function NowBox({ shown, fallback, alertHead = '⚠ WARNING', stop = false }: { shown: readonly SimState[]; fallback?: string; alertHead?: string; stop?: boolean }) {
  const alert = shown.some((s) => s.alert);
  return (
    <View style={[partStyles.now, alert && partStyles.nowAlert]} accessibilityLiveRegion="polite">
      <Text style={[partStyles.nowHead, alert && { color: '#ff6b5e' }]}>WHAT THE DISPLAY SHOWS</Text>
      {shown.length === 0 && fallback ? <Text style={partStyles.nowText}>{fallback}</Text> : null}
      {shown.map((s) => (
        <View key={s.id} style={partStyles.nowItem}>
          <Text style={partStyles.nowLabel}>{s.label}</Text>
          <Text style={partStyles.nowText}>{s.caption}</Text>
          {s.alert ? (
            <View style={[partStyles.alert, stop && partStyles.alertStop]}>
              <Text style={partStyles.alertHead}>{alertHead}</Text>
              <Text style={partStyles.alertText}>{s.alert}</Text>
            </View>
          ) : null}
        </View>
      ))}
    </View>
  );
}

/** The lesson's reading: purpose, points, the drawing's caption, the
 *  simulator's intro and its control list (pilot order). */
export function LessonReading({ L, intro, controls }: { L: LessonDef; intro: string; controls: readonly { id: string; label: string; range?: string; note?: string }[] }) {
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
      </Section>

      <Section title="TRY IT">
        <Text style={partStyles.p}>{intro}</Text>
        <View style={partStyles.controls}>
          {controls.map((c) => (
            <View key={c.id} style={partStyles.controlRow}>
              <Text style={partStyles.controlName}>{c.range ? `${c.label} · ${c.range}` : c.label}</Text>
              {c.note ? <Text style={partStyles.controlNote}>{c.note}</Text> : null}
            </View>
          ))}
        </View>
        <Text style={partStyles.dockHint}>Every control is in the dock at the bottom of the screen.</Text>
      </Section>
    </>
  );
}

/** The answers to a lesson's quick checks, and whether every one is right.
 *  Marks the page done (once) when they all are AND the page has once been in
 *  the state its guide asks for last (`goalReached`, owner answers D1 + D5). */
export function useLessonChecks(L: LessonDef, ctx: PageCtx, goalReached: boolean) {
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const allRight = L.checks.every((q) => (answers[q.id] ?? []).includes(q.correctId));
  useEffect(() => {
    if (allRight && goalReached && !ctx.isDone) ctx.markDone();
    // ctx.markDone is stable per page; isDone guards a second mark
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allRight, goalReached]);
  const pick = (qid: string, id: string) => setAnswers((a) => ({ ...a, [qid]: [...(a[qid] ?? []).filter((x) => x !== id), id] }));
  return { answers, allRight, pick };
}

/** QUICK CHECKS, the TAKEAWAY, the GLOSSARY chips and MORE DETAIL — the end
 *  of the reading, in the pilot's order. */
export function LessonEnd({
  L,
  anchor,
  answers,
  allRight,
  onPick,
  goalLeft,
}: {
  L: LessonDef;
  anchor: `${string}.${string}`;
  answers: Record<string, string[]>;
  allRight: boolean;
  onPick: (qid: string, id: string) => void;
  /** The hands-on step still to do, in the guide's own words (handsOnGoal.ts goalLine); null = nothing more. */
  goalLeft: string | null;
}) {
  return (
    <>
      {/* The one QUICK CHECKS of the lab (DecisionCards.QuickChecks; owner answer F4, 2026-12-15). */}
      <QuickChecks checks={L.checks} anchor={anchor} answers={answers} allRight={allRight} onPick={onPick} goalLeft={goalLeft} />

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

/** The lesson's glossary words: each opens the in-place glossary popup. Only
 *  the names the lesson lists (verified live names). */
export function GlossaryChips({ names }: { names: readonly string[] }) {
  const open = useGlossaryOpener();
  if (!names.length) return null;
  return (
    <View style={partStyles.section}>
      <Text style={partStyles.sectionHead}>GLOSSARY · TAP A WORD</Text>
      <View style={partStyles.chips}>
        {names.map((name) => (
          <Pressable
            key={name}
            onPress={open ? () => open(name) : undefined}
            disabled={!open}
            accessibilityRole="button"
            accessibilityLabel={`${name}: open its glossary card`}
            style={({ pressed }) => [partStyles.chip, pressed && partStyles.chipPressed]}
          >
            <Text style={partStyles.chipText}>{name}</Text>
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
    <View style={partStyles.detail}>
      <Pressable onPress={() => setOpen((o) => !o)} accessibilityRole="button" accessibilityState={{ expanded: open }} style={partStyles.detailHead}>
        <Text style={partStyles.detailMark}>{open ? '▾' : '▸'}</Text>
        <Text style={partStyles.detailTitle}>{title}</Text>
      </Pressable>
      {open ? body.map((b, i) => <Text key={i} style={partStyles.p}>{b}</Text>) : null}
    </View>
  );
}

export const partStyles = StyleSheet.create({
  // The quick-check looks, by their old names here. They ARE the one copy's (cardStyles), not a second set of
  // values: other labs read `partStyles.checks`, `partStyles.allRight` and `partStyles.tryAgain` from this file.
  checks: cardStyles.checks,
  check: cardStyles.check,
  checkRight: cardStyles.checkRight,
  checkNum: cardStyles.checkNum,
  checkPrompt: cardStyles.checkPrompt,
  choiceWrap: cardStyles.choiceWrap,
  choice: cardStyles.choice,
  choiceRight: cardStyles.choiceRight,
  choiceWrong: cardStyles.choiceWrong,
  choicePressed: cardStyles.choicePressed,
  choiceMark: cardStyles.choiceMark,
  choiceText: cardStyles.choiceText,
  why: cardStyles.why,
  whyRight: cardStyles.whyRight,
  whyWrong: cardStyles.whyWrong,
  tryAgain: cardStyles.tryAgain,
  allRight: cardStyles.allRight,
  well: { gap: 14, paddingBottom: 8 },
  now: { borderRadius: 10, borderWidth: 1, borderColor: 'rgba(111,168,255,0.5)', backgroundColor: 'rgba(111,168,255,0.07)', padding: 10, gap: 6 },
  nowAlert: { borderColor: 'rgba(255,107,94,0.6)', backgroundColor: 'rgba(255,107,94,0.06)' },
  nowHead: { color: '#9fd0ff', fontFamily: fonts.oswaldMedium, fontSize: 10.5, letterSpacing: 1.4 },
  nowItem: { gap: 3 },
  nowLabel: { color: colors.amber, fontFamily: fonts.oswaldMedium, fontSize: 12.5, letterSpacing: 0.6 },
  nowText: { color: colors.textPrimary, fontFamily: fonts.barlowMedium, fontSize: 14.5, lineHeight: 20 },
  alert: { marginTop: 4, borderRadius: 8, borderWidth: 1, borderColor: 'rgba(255,107,94,0.75)', backgroundColor: 'rgba(40,10,8,0.6)', padding: 9, gap: 3 },
  alertStop: { borderWidth: 2, borderColor: '#ff6b5e' },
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
