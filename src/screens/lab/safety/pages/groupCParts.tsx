/**
 * Pro Audio Safety Lab, page group C (Lessons 2 and 7) — the reading well's
 * pieces. The Grounding lab's approved pieces (grounding/pages/lessonPartsA:
 * Section, CheckCard, GlossaryChips, DetailToggle and their styles) are
 * reused as they are; this file only types the lesson-level pieces for the
 * safety lesson shape (SafetyLessonDef) and adds the per-state alert head
 * (HOLD / STOP / WARNING) the safety pages need.
 *
 *   • QUICK CHECKS are scored by choice id; every picked choice shows its why;
 *     a wrong pick explains and never locks; once all are right the page marks
 *     itself done (ctx.markDone, once).
 *   • GLOSSARY chips: only the names the lesson lists (none = no section).
 *   • MORE DETAIL blocks start closed.
 */
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { WalkAnchor } from '../../../../features/lab/walkthrough/WalkAnchor';
import type { PageCtx } from '../../kit/PagedLab';
import { CheckCard, DetailToggle, GlossaryChips, Section, partStyles } from '../../grounding/pages/lessonPartsA';
import type { SafetyLessonDef, SimState } from '../labTypes';

export { Section, partStyles };

/** What the display shows now: the lesson's own state captions, each with its
 *  alert under the head the page gives it (⚠ HOLD, ⚠ STOP, ⚠ WARNING). */
export function NowBoxC({ shown, fallback, headOf, stopIds = [] }: { shown: readonly SimState[]; fallback?: string; headOf: (s: SimState) => string; stopIds?: readonly string[] }) {
  const alert = shown.some((s) => s.alert);
  return (
    <View style={[partStyles.now, alert && partStyles.nowAlert]} accessibilityLiveRegion="polite">
      <Text style={[partStyles.nowHead, alert && { color: '#ff6b5e' }]}>WHAT THE DISPLAY SHOWS</Text>
      {shown.length === 0 && fallback ? <Text style={partStyles.nowText}>{fallback}</Text> : null}
      {shown.map((s) => (
        <View key={s.id} style={partStyles.nowItem}>
          <Text style={partStyles.nowLabel}>{s.label}</Text>
          {s.caption ? <Text style={partStyles.nowText}>{s.caption}</Text> : null}
          {s.alert ? (
            <View style={[partStyles.alert, stopIds.includes(s.id) && partStyles.alertStop]}>
              <Text style={partStyles.alertHead}>{headOf(s)}</Text>
              <Text style={partStyles.alertText}>{s.alert}</Text>
            </View>
          ) : null}
        </View>
      ))}
    </View>
  );
}

/** The lesson's reading: purpose, points, the drawing's caption, the
 *  simulator's intro and its control list (the Grounding pilot's order). */
export function SafetyReading({ L, intro, controls }: { L: SafetyLessonDef; intro: string; controls: readonly { id: string; label: string; range?: string; note?: string }[] }) {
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
 *  Marks the page done (once) when they all are. */
export function useSafetyChecks(L: SafetyLessonDef, ctx: PageCtx) {
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const allRight = L.checks.every((q) => (answers[q.id] ?? []).includes(q.correctId));
  useEffect(() => {
    if (allRight && !ctx.isDone) ctx.markDone();
    // ctx.markDone is stable per page; isDone guards a second mark
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allRight]);
  const pick = (qid: string, id: string) => setAnswers((a) => ({ ...a, [qid]: [...(a[qid] ?? []).filter((x) => x !== id), id] }));
  return { answers, allRight, pick };
}

/** QUICK CHECKS, the TAKEAWAY, the GLOSSARY chips and MORE DETAIL. */
export function SafetyLessonEnd({ L, anchor, answers, allRight, onPick }: { L: SafetyLessonDef; anchor: `${string}.${string}`; answers: Record<string, string[]>; allRight: boolean; onPick: (qid: string, id: string) => void }) {
  return (
    <>
      <WalkAnchor id={anchor} style={partStyles.checks}>
        <Text style={partStyles.sectionHead}>QUICK CHECKS</Text>
        {L.checks.map((q, i) => (
          <CheckCard key={q.id} n={i + 1} q={q} tried={answers[q.id] ?? []} onPick={(id) => onPick(q.id, id)} />
        ))}
        {allRight ? <Text style={partStyles.allRight}>✓ Every quick check is answered correctly.</Text> : null}
      </WalkAnchor>

      <View style={partStyles.takeaway}>
        <Text style={partStyles.takeHead}>TAKEAWAY</Text>
        <Text style={partStyles.takeText}>{L.takeaway}</Text>
      </View>

      {L.glossary.length ? <GlossaryChips names={L.glossary} /> : null}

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
