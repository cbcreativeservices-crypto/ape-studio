/**
 * ProductionStageScreen — ONE screen that draws ANY stage of EITHER production lab.
 *
 * Every stage, every pathway, every field goes through here. That is the whole
 * point of the schema: adding Stage 4 is a content file, not a screen (plan
 * §2.1). If this file ever grows a `if (stageId === ...)`, the design has been
 * broken and should be fixed here rather than worked around.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BACK_HIT_SLOP } from '../../../components/backHitSlop';
import { AccessibilityInfo, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BACK_GLYPH_MAX_SCALE, colors, fonts } from '../../../theme/tokens';
import type { RootStackParamList } from '../../../navigation/types';
import { AccuracyNote } from '../../../components/AccuracyNote';
import { hiddenNoteText, labHiddenKeys, resolveLab, resolveStage } from '../../../features/production/schema';
import type { NoticeDef, ResolvedField } from '../../../features/production/schema';
import { StageSignalBadge } from './ReadinessMeter';
import { readStage } from '../../../features/production/readiness';
import { projectStore } from '../../../features/production/projectStore';
import type { ProductionProject, FieldValue } from '../../../features/production/types';
import { isAnswered, valueKey } from '../../../features/production/types';
import { authoredStage, labDef } from '../../../features/production/labs';
import { FieldRow, STATE_TINT } from './FieldRow';
import { safeGoBack } from '../../../lib/safeGoBack';
import { productionProjectComplete } from '../../../features/production/complete';
import { trainingKeyFor } from '../../../features/lab/trainingLabKeys';
import { reportTrainingComplete } from '../../../features/lab/trainingSignal';
// Screen Guide (owner 2026-10-31): the header ⓘ explains this stage. A
// Production lab KEEPS its "practice" AccuracyNote (the planning-scope
// chip, owner rule 2026-10-31); the key sits after it.
import { ScreenGuideHintAnchor, ScreenGuideHost, ScreenGuideKey } from '../../../features/lab/screenGuide';
import { productionStageGuide } from './productionScreenGuides';
import { stageBriefLine } from './stageBriefLine';

type Nav = NativeStackNavigationProp<RootStackParamList>;
type R = RouteProp<RootStackParamList, 'ProductionStage'>;

/**
 * The failed-write message says what happened and what to do, never a guessed
 * cause (novice audit G4, 2026-11-14): it used to say "free up some space",
 * and a write is also refused when the stored list cannot be read or the
 * project is no longer there, with plenty of space free.
 */
const SAVE_FAILED_BANNER =
  '⚠ THIS DEVICE COULD NOT SAVE YOUR LAST ANSWER. The answer you see here is not saved. Enter it again before you rely on this project or export the packet; if it keeps happening, close the app and open it again.';
const SAVE_FAILED_SPOKEN =
  'This device could not save your last answer. The answer you see is not saved. Enter it again. If this keeps happening, close the app and open it again.';

export function ProductionStageScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<Nav>();
  const { lab, projectId, stageId, focus } = useRoute<R>().params;

  const [project, setProject] = useState<ProductionProject | null>(null);
  /** The project AS STORED — set only from a read or a write's result, never
   *  from the optimistic edit (owner ruling 2026-10-14, #18: an answer that
   *  failed to save must not count toward credit). */
  const [storedProject, setStoredProject] = useState<ProductionProject | null>(null);
  /**
   * ⛔ 'STILL LOADING' AND 'NOT ON THIS PHONE' ARE NOT THE SAME THING.
   *
   * `project` starts null and `projectStore().get()` also RESOLVES null for
   * a project this device does not hold — and production projects are
   * device-local. So the screen could not tell the two apart and sat on
   * "Opening the project…" forever: no error, no way back, nothing to tap.
   * A production-stage deep link opened on any other phone landed exactly
   * there. Nothing threw, so no boundary caught it.
   */
  // 'unreadable' (full run 2, 2026-10-01): storage could not be READ. get()
  // resolved null for that too, so a read failure told the learner the
  // project was not on this phone and to start a new one.
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'missing' | 'unreadable'>('loading');

  useEffect(() => {
    let alive = true;
    setLoadState('loading');
    void projectStore()
      .tryLoad(lab)
      .then((all) => {
        if (!alive) return;
        if (!all) {
          setLoadState('unreadable');
          return;
        }
        const p = all.find((x) => x.id === projectId) ?? null;
        setProject(p);
        setStoredProject(p);
        setLoadState(p ? 'ready' : 'missing');
      })
      .catch(() => {
        // A failed read is not an empty project. Say so rather than spinning.
        if (alive) setLoadState('missing');
      });
    return () => {
      alive = false;
    };
  }, [lab, projectId]);

  // CERTIFICATE CREDIT (owner 2026-10-13): Pre/Post-Production count once
  // ONE project has every stage complete (production/complete). Checked on
  // every change to the project this screen edits. Preview earns nothing; a
  // guest's report is held for the sign-in hand-off (labCompletion).
  useEffect(() => {
    // The STORED copy only: an optimistic answer whose write failed never
    // counts (owner ruling 2026-10-14, #18). An exercise project never counts
    // either (productionProjectComplete refuses it).
    if (storedProject && productionProjectComplete(lab, storedProject)) reportTrainingComplete(trainingKeyFor(lab === 'preprod' ? 'PreProdLab' : 'PostProdLab'));
  }, [lab, storedProject]);

  const authored = authoredStage(lab, stageId);
  // The WHOLE lab resolves together (2026-10-04): a condition can name a field
  // in another stage ("only if mixing is in scope"), and a rule here can read
  // another stage — neither may see an answer the user was not asked for.
  const { stage, hidden } = useMemo(() => {
    if (!authored || !project) return { stage: null, hidden: new Set<string>() };
    const all = labDef(lab)?.stages ?? [authored];
    // `project.values` in the deps: answering the controlling field must
    // reveal or hide its dependants immediately, not on the next mount.
    const resolved = resolveLab(all, project.pathway, project.values);
    return {
      stage: resolved.find((s) => s.stageId === authored.stageId) ?? resolveStage(authored, project.pathway, project.values),
      hidden: labHiddenKeys(resolved),
    };
  }, [authored, project, lab]);
  // A report that cannot be worked out is UNREAD, not zero (K2).
  const report = useMemo(() => {
    if (!stage || !project) return null;
    try {
      return readStage(stage, project, Date.now(), hidden);
    } catch {
      return null;
    }
  }, [stage, project, hidden]);
  /** So the summary at the top can jump to the list at the bottom. */
  const scrollRef = useRef<ScrollView>(null);

  /**
   * TAKE ME THERE (2026-10-04, owner ruling 2). WHAT'S LEFT opens a stage at
   * its open item: `focus` is that question's fieldId, or 'findings'. The
   * position comes from layout — a section's y in the scroll content plus the
   * question's y in its section — and the jump happens ONCE per arrival, as
   * soon as both are known. Not animated (no motion the learner did not ask
   * for); the question is marked with an amber edge so it is easy to find.
   */
  const sectionY = useRef(new Map<string, number>());
  const fieldY = useRef(new Map<string, { sectionId: string; y: number }>());
  const findingsY = useRef<number | null>(null);
  const focusedFor = useRef<string | null>(null);
  const arrival = `${stageId}|${focus ?? ''}`;
  const tryFocus = useCallback(() => {
    if (!focus || focusedFor.current === arrival) return;
    let y: number | undefined;
    if (focus === 'findings') y = findingsY.current ?? undefined;
    else {
      const f = fieldY.current.get(focus);
      const s = f ? sectionY.current.get(f.sectionId) : undefined;
      if (f && s !== undefined) y = s + f.y;
    }
    if (y === undefined) return;
    focusedFor.current = arrival;
    scrollRef.current?.scrollTo({ y: Math.max(0, y - 12), animated: false });
  }, [focus, arrival]);

  const blockerCount =report ? report.findings.filter((f) => f.severity === 'blocker').length : 0;

  /**
   * A write that did not land, said out loud.
   *
   * ── WHY THIS EXISTS (2026-09-17, bug-hunt pass 3) ───────────────────
   *
   * `projectStore().mutate()` returns null when the write fails, and every call
   * site here discarded it — while `setValue` had ALREADY updated the screen
   * optimistically. So on a full disk the answer looked saved, the readiness
   * meter went green off state that never reached storage, and the exported
   * packet was computed from it. Nothing in the file surfaced an error at all.
   *
   * This is the flagship paid feature and the artefact is a document somebody
   * hands to a client. A plan that silently loses a field is the one failure the
   * whole readiness engine exists to prevent, so it is now impossible for a
   * failed write to stay quiet.
   */
  const [saveFailed, setSaveFailed] = useState(false);

  /**
   * ── THE DATA-LOSS WARNING WAS SILENT ON iOS (2026-09-18, pass 5 · W7) ──────
   *
   * The banner below carries `accessibilityLiveRegion`, which is an ANDROID
   * attribute and a no-op on iOS. So a VoiceOver user whose device could not
   * write their answer got nothing at all — they kept typing into a plan that
   * was not being saved, and would only find out when the packet came out
   * wrong. Of everything in this screen this is the one message that must not
   * be missable.
   *
   * iOS-only, because on Android the live region already speaks it.
   */
  useEffect(() => {
    if (!saveFailed || Platform.OS !== 'ios') return;
    AccessibilityInfo.announceForAccessibility(
      SAVE_FAILED_SPOKEN,
    );
  }, [saveFailed]);

  /**
   * Write sequence (bug hunt 2026-09-29). Every keystroke / chip tap is its own
   * write, and each resolves with the store's snapshot AS OF THAT WRITE. Typing
   * "ab" quickly meant the "a" snapshot landed after the optimistic "ab" and
   * rolled the field back (and a fast second chip tap un-lit the first until
   * its own save came home). Only the LATEST write may replace the optimistic
   * state; earlier ones are superseded by definition.
   */
  const writeSeqRef = useRef(0);
  /** Writes still out (the focus re-read below never lands over one). */
  const pendingWritesRef = useRef(0);

  /**
   * RE-READ ON RETURN (toddler pass 2026-10-13). The packet's "what's left"
   * rows open this stage as a SECOND screen on top of the packet; answers
   * given there were missing here on BACK, and the next edit here (a table
   * row, a chip, more typing) wrote the whole field from this screen's older
   * copy — erasing them. A later focus re-reads the stored project, unless
   * one of this screen's own writes is still out.
   */
  useEffect(() => {
    // Only a focus that follows a BLUR is a return (the mount's own read is
    // the effect above, whether or not the first focus event reaches here).
    let left = false;
    const offBlur = navigation.addListener('blur', () => {
      left = true;
    });
    const offFocus = navigation.addListener('focus', () => {
      if (!left) return;
      left = false;
      if (pendingWritesRef.current > 0) return;
      const seq = writeSeqRef.current;
      void projectStore()
        .tryLoad(lab)
        .then((all) => {
          if (!all || pendingWritesRef.current > 0 || seq !== writeSeqRef.current) return;
          const p = all.find((x) => x.id === projectId);
          if (p) {
            setProject(p);
            setStoredProject(p);
          }
        })
        .catch(() => {});
    });
    return () => {
      offBlur();
      offFocus();
    };
  }, [navigation, lab, projectId]);

  const setValue = useCallback(
    async (fieldId: string, v: FieldValue) => {
      if (!project) return;
      const my = ++writeSeqRef.current;
      // Optimistic: the field must feel immediate, and the store is the record.
      setProject((cur) => (cur ? { ...cur, values: { ...cur.values, [valueKey(stageId, fieldId)]: v } } : cur));
      pendingWritesRef.current++;
      const saved = await projectStore().setValue(lab, project.id, stageId, fieldId, v).finally(() => {
        pendingWritesRef.current--;
      });
      if (saved) setStoredProject(saved);
      if (saved) {
        if (my !== writeSeqRef.current) return; // a newer write is in flight
        setProject(saved);
        setSaveFailed(false);
      } else {
        setSaveFailed(true);
      }
    },
    [project, stageId, lab],
  );

  const setNa = useCallback(
    async (fieldId: string, reason: string) => {
      if (!project) return;
      const my = ++writeSeqRef.current;
      pendingWritesRef.current++;
      const saved = await projectStore().setNa(lab, project.id, stageId, fieldId, reason).finally(() => {
        pendingWritesRef.current--;
      });
      if (saved) setStoredProject(saved);
      if (saved) {
        if (my !== writeSeqRef.current) return; // a newer write is in flight
        setProject(saved);
        setSaveFailed(false);
      } else {
        setSaveFailed(true);
      }
    },
    [project, stageId, lab],
  );

  /** This stage's guide; none for a stage this lab does not have. */
  const guide = productionStageGuide(lab, stageId);

  /** The learner's own fold choice per section (phase 3; checker K2): once
   *  they tap, their choice wins over the automatic opening. */
  const [foldChoice, setFoldChoice] = useState<Readonly<Record<string, boolean>>>({});
  /** One question row — drawn only once the project and stage are read. */
  const renderField = (field: ResolvedField, sectionId: string) => {
    if (!project || !stage || !report) return null;
    const key = valueKey(stage.stageId, field.fieldId);
    const fieldState = report.fields.find((f) => f.fieldId === field.fieldId)?.state ?? 'missing';
    return (
      <View
        key={field.fieldId}
        style={field.fieldId === focus ? styles.focused : undefined}
        onLayout={(e) => {
          fieldY.current.set(field.fieldId, { sectionId, y: e.nativeEvent.layout.y });
          if (field.fieldId === focus) tryFocus();
        }}
      >
        <FieldRow
          field={field}
          value={project.values[key]}
          naReason={project.na[key]}
          state={fieldState}
          onChange={(v) => void setValue(field.fieldId, v)}
          onSetNa={(reason) => void setNa(field.fieldId, reason)}
        />
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      // The KAV IS the screen root at y = 0 (no navigator header), so its
      // offset is 0 — insets.top + 8 left the form's last ~60 pt under the
      // iOS keyboard (bug hunt 2026-09-30).
      keyboardVerticalOffset={0}
    >
      {/* No Rack Unit: regions off, every guide step sits low. */}
      <ScreenGuideHost regions={false} resetKey={stageId}>
      <ScreenGuideHintAnchor off={!guide}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Pressable onPress={() => safeGoBack(navigation)} hitSlop={BACK_HIT_SLOP} accessibilityRole="button" accessibilityLabel="Back">
          <Text style={styles.back} maxFontSizeMultiplier={BACK_GLYPH_MAX_SCALE}>‹</Text>
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.kicker}>
            {`${(labDef(lab)?.title ?? 'Production').replace(/^Audio /, '').toUpperCase()}`}
            {stage ? ` · STAGE ${stage.num}` : ''}
          </Text>
          <Text style={styles.title} numberOfLines={1}>
            {stage?.title ?? 'Stage'}
          </Text>
        </View>
        {/* The stage's own number and state (2026-10-04, design review #4);
            "—" until the project is read, and if it cannot be. */}
        <StageSignalBadge stage={report} />
        <AccuracyNote variant="practice" compact />
        {guide && authored ? <ScreenGuideKey title={authored.title.toUpperCase()} guide={guide} /> : null}
      </View>
      </ScreenGuideHintAnchor>

      {/* A FAILED WRITE IS NEVER SILENT (2026-09-17). The field updates
          optimistically so typing feels immediate, which means the only thing
          standing between a full disk and a plan that quietly lost an answer is
          this banner. It stays until a later write succeeds. */}
      {saveFailed ? (
        <View style={styles.saveFailed} accessibilityRole="alert" accessibilityLiveRegion="assertive">
          <Text style={styles.saveFailedText}>
            {SAVE_FAILED_BANNER}
          </Text>
        </View>
      ) : null}

      {!project || !stage || !report ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>
            {project
              ? authored
                ? 'This stage could not be loaded from your saved answers just now. Your answers are unchanged — go back and open it again.'
                : 'This stage is not available. Go back and open another stage.'
              : loadState === 'unreadable'
                ? 'This project could not be read on this device just now. Go back and open it again.'
              : loadState === 'missing'
                ? 'This project could not be found on this device. Production projects are saved on the device that created them. If you made it on another device, open it there. If you made it on this one, go back to the lab home and open it from there, or start a new one.'
                : 'Opening the project…'}
          </Text>
        </View>
      ) : (
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + 40 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.intro}>{stage.intro}</Text>
          {/* PO-01 (owner 2026-11-15: "build waves 1 thru 3", D62): Stages 3 and
              7 of Post-Production show the Stage 1 values they are checked
              against, read-only, in one line. */}
          {(() => {
            const line = stageBriefLine(lab, stage.stageId, project.values);
            return line ? <Text style={styles.briefLine}>{line}</Text> : null;
          })()}

          <View style={styles.why}>
            <Text style={styles.whyHead}>WHY THIS MATTERS</Text>
            <Text style={styles.whyText}>{stage.whyItMatters}</Text>
          </View>

          {/* PP-02 / PO-02 (owner 2026-11-15: "build waves 1 thru 3", D62):
              the stage's LEGAL boxes no longer stack before the first
              question: they fold into one line that opens them in place.
              SAFETY and QUALIFIED PERSONNEL notices (hearing exposure, noise,
              power, rigging) stay OPEN where they were: hearing and safety
              text is out of this round (checker follow-up, 2026-11-15).
              Section notices stay beside the questions they are about. */}
          {stage.notices.length > 0 ? <StageNotices notices={stage.notices} /> : null}

          <View style={styles.progressRow}>
            <View style={[styles.dot, { backgroundColor: STATE_TINT[report.state] }]} />
            <Text style={styles.progressText}>
              {`${report.answeredRequired} required decision${report.answeredRequired === 1 ? '' : 's'} made · ${report.answeredAll} question${report.answeredAll === 1 ? '' : 's'} answered`}
            </Text>
          </View>

          {/* ── THE PAYOFF, WHERE IT CAN BE SEEN (owner ruling 2026-09-18) ────
              The findings list is what this whole engine is FOR — it is the
              thing that tells a planner what is still wrong — and it sat at the
              bottom of fourteen phone screens of form, so most people never
              reached it. This is a summary at the top that says how many there
              are and how bad, and jumps to the detail.

              The full list stays at the bottom rather than moving: read in
              place, each finding sits near the fields it is about, and a wall
              of problems above an empty form is discouraging rather than
              useful. */}
          {report.findings.length > 0 ? (
            <Pressable
              onPress={() => scrollRef.current?.scrollToEnd({ animated: true })}
              style={[styles.findingsJump, blockerCount > 0 && styles.findingsJumpBlocker]}
              accessibilityRole="button"
              accessibilityLabel={
                blockerCount > 0
                  ? `${blockerCount} blocker${blockerCount === 1 ? '' : 's'} and ${report.findings.length - blockerCount} other finding${report.findings.length - blockerCount === 1 ? '' : 's'}. Jump to the list.`
                  : `${report.findings.length} finding${report.findings.length === 1 ? '' : 's'}. Jump to the list.`
              }
            >
              <Text
                style={[styles.findingsJumpText, blockerCount > 0 && styles.findingsJumpTextBlocker]}
              >
                {blockerCount > 0
                  ? `⚠ ${blockerCount} blocker${blockerCount === 1 ? '' : 's'}`
                  : `${report.findings.length} thing${report.findings.length === 1 ? '' : 's'} to look at`}
                {blockerCount > 0 && report.findings.length > blockerCount
                  ? ` · ${report.findings.length - blockerCount} more`
                  : ''}
              </Text>
              <Text style={styles.findingsJumpArrow}>SEE THEM ↓</Text>
            </Pressable>
          ) : null}

          {stage.sections.map((section) => (
            <View
              key={section.sectionId}
              style={styles.section}
              onLayout={(e) => {
                sectionY.current.set(section.sectionId, e.nativeEvent.layout.y);
                tryFocus();
              }}
            >
              <Text style={styles.sectionTitle}>{section.title}</Text>
              {section.intro ? <Text style={styles.sectionIntro}>{section.intro}</Text> : null}
              {section.notices.map((n, i) => (
                <Notice key={`${section.sectionId}-${i}`} notice={n} />
              ))}
              {/* Said, not silent (2026-10-04): a question that vanished
                  must not look like a question that was lost — and the note
                  names the question and the answer that hid it (owner
                  ruling 2026-10-04), so the decision is the lesson. */}
              {section.hiddenCount ? (
                section.hiddenBecause ? (
                  section.hiddenBecause.map((r, i) => (
                    <Text key={`h${i}`} style={styles.hiddenNote}>
                      {hiddenNoteText(r)}
                    </Text>
                  ))
                ) : (
                  <Text style={styles.hiddenNote}>
                    {section.hiddenCount === 1
                      ? 'One question here is hidden because an earlier answer means it does not apply. If that answer changes, it comes back with anything you wrote in it.'
                      : `${section.hiddenCount} questions here are hidden because an earlier answer means they do not apply. If that answer changes, they come back with anything you wrote in them.`}
                  </Text>
                )
              ) : null}
              {(() => {
                /* REQUIRED FIRST, THE REST FOLDED (phase 3, owner's decision 5,
                   2026-11-14: "long pages: beginner core first … fold the depth";
                   G4: stage 1 put 33 questions in one scroll). Each section
                   shows its required questions, then folds its optional ones
                   under one key. Nothing is removed. A fold is open from the
                   start when one of its questions is already answered or
                   marked not applicable, or when WHAT'S LEFT sent the learner
                   to it (`focus`). */
                const required = section.fields.filter((f) => f.required);
                const optional = section.fields.filter((f) => !f.required);
                const touched = (fieldId: string) => {
                  const k = valueKey(stage.stageId, fieldId);
                  return isAnswered(project.values[k]) || !!project.na[k]?.trim();
                };
                const autoOpen = optional.some((f) => f.fieldId === focus || touched(f.fieldId));
                const moreOpen = foldChoice[section.sectionId] ?? autoOpen;
                const rows = [...required, ...(moreOpen ? optional : [])];
                return (
                  <>
                    {rows.map((field) => renderField(field, section.sectionId))}
                    {optional.length > 0 ? (
                      <Pressable
                        onPress={() => setFoldChoice((c) => ({ ...c, [section.sectionId]: !moreOpen }))}
                        style={styles.moreKey}
                        accessibilityRole="button"
                        accessibilityState={{ expanded: moreOpen }}
                        accessibilityLabel={moreOpen ? `Fold the optional questions in ${section.title}` : `Show ${optional.length} more optional question${optional.length === 1 ? '' : 's'} in ${section.title}`}
                      >
                        <Text style={styles.moreKeyText}>
                          {moreOpen ? 'FOLD THE OPTIONAL QUESTIONS ▴' : `${optional.length} MORE QUESTION${optional.length === 1 ? '' : 'S'} · OPTIONAL · GO DEEPER ▾`}
                        </Text>
                      </Pressable>
                    ) : null}
                  </>
                );
              })()}
            </View>
          ))}

          {report.findings.length > 0 ? (
            <View
              style={styles.findings}
              onLayout={(e) => {
                findingsY.current = e.nativeEvent.layout.y;
                if (focus === 'findings') tryFocus();
              }}
            >
              {/* SH-71 (owner 2026-11-15: "build waves 1 thru 3", D62): gaps are
                  asked, Stage Plot style ("… Is that intended?"), so the list
                  is headed as questions, not as what is missing. */}
              <Text style={styles.findingsHead}>{lab === 'postprod' ? 'OPEN QUESTIONS IN THIS PROJECT' : 'OPEN QUESTIONS IN THIS PLAN'}</Text>
              {report.findings.map((f) => (
                <View
                  key={f.ruleId}
                  style={[styles.finding, f.severity === 'blocker' && styles.findingBlocker]}
                >
                  <Text style={[styles.findingTitle, f.severity === 'blocker' && styles.findingTitleBlocker]}>
                    {f.title}
                  </Text>
                  <Text style={styles.findingDetail}>{f.detail}</Text>
                  {f.fixHint ? <Text style={styles.findingHint}>{f.fixHint}</Text> : null}
                </View>
              ))}
            </View>
          ) : null}

          {/* Never a dead end (2026-10-04): the packet screen carries the
              whole plan's WHAT'S LEFT, stage by stage, with a way into each. */}
          <Pressable
            style={styles.leftLink}
            // `pop: true` (toddler P1 2026-12-01): a stage opened FROM the
            // packet's what's-left rows goes BACK to that packet (it re-reads
            // on focus). React Navigation 7's navigate pushed another packet,
            // and packet → stage → packet → stage… grew without end.
            onPress={() => navigation.navigate('ProductionPacket', { lab, projectId: project.id }, { pop: true })}
            accessibilityRole="button"
            accessibilityLabel={`See what is left in the whole ${lab === 'postprod' ? 'project' : 'plan'}, and the ${labDef(lab)?.packetName ?? 'packet'}`}
          >
            <Text style={styles.leftLinkText}>{`${lab === 'postprod' ? "WHAT'S LEFT IN THE WHOLE PROJECT" : "WHAT'S LEFT IN THE WHOLE PLAN"} · ${(labDef(lab)?.packetName ?? 'packet').toUpperCase()} ›`}</Text>
          </Pressable>
        </ScrollView>
      )}
      </ScreenGuideHost>
    </KeyboardAvoidingView>
  );
}

const noticeTint = (kind: NoticeDef['kind']) => (kind === 'qualified' ? colors.red : kind === 'safety' ? colors.orange : colors.textSub);
const noticeHead = (kind: NoticeDef['kind']) => (kind === 'qualified' ? 'QUALIFIED PERSONNEL' : kind === 'safety' ? 'SAFETY' : 'LEGAL');
/** Most serious first: the line's color is the first kind's. */
const NOTICE_ORDER: readonly NoticeDef['kind'][] = ['qualified', 'safety', 'legal'];

/** The one line for a stage's notices: "SAFETY · LEGAL · NOTES FOR THIS STAGE ▾". Pure. */
export function stageNoticesLine(notices: readonly NoticeDef[], open: boolean): string {
  const kinds = NOTICE_ORDER.filter((k) => notices.some((n) => n.kind === k)).map(noticeHead);
  return `${kinds.join(' · ')} · ${notices.length === 1 ? 'A NOTE' : 'NOTES'} FOR THIS STAGE ${open ? '▴' : '▾'}`;
}

/** Only a LEGAL notice may fold. A SAFETY or QUALIFIED PERSONNEL notice
 *  (hearing exposure, noise, power, rigging) is always shown open. Pure. */
export function noticeFolds(kind: NoticeDef['kind']): boolean {
  return kind === 'legal';
}

function StageNotices({ notices: all }: { notices: readonly NoticeDef[] }) {
  const [open, setOpen] = useState(false);
  const notices = all.filter((n) => noticeFolds(n.kind));
  const shown = all.filter((n) => !noticeFolds(n.kind));
  const first = NOTICE_ORDER.find((k) => notices.some((n) => n.kind === k)) ?? 'legal';
  const tint = noticeTint(first);
  return (
    <View style={{ gap: 8 }}>
      {shown.map((n, i) => <Notice key={`stage-open-${i}`} notice={n} />)}
      {notices.length > 0 ? (
      <Pressable
        onPress={() => setOpen((o) => !o)}
        style={[styles.notice, styles.noticeLine, { borderLeftColor: tint }]}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        accessibilityLabel={`${notices.length === 1 ? 'A note' : `${notices.length} notes`} for this stage: ${NOTICE_ORDER.filter((k) => notices.some((n) => n.kind === k)).map((k) => noticeHead(k).toLowerCase()).join(', ')}. ${open ? 'Fold' : 'Open'} ${notices.length === 1 ? 'it' : 'them'}`}
      >
        <Text style={[styles.noticeHead, styles.noticeLineText, { color: tint }]}>{stageNoticesLine(notices, open)}</Text>
      </Pressable>
      ) : null}
      {open ? notices.map((n, i) => <Notice key={`stage-${i}`} notice={n} />) : null}
    </View>
  );
}

function Notice({ notice }: { notice: NoticeDef }) {
  const tint = noticeTint(notice.kind);
  const head = noticeHead(notice.kind);
  return (
    <View style={[styles.notice, { borderLeftColor: tint }]}>
      <Text style={[styles.noticeHead, { color: tint }]}>{head}</Text>
      <Text style={styles.noticeText}>{notice.text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  /** Loud on purpose: the screen has already shown the answer as accepted. */
  saveFailed: {
    marginHorizontal: 14,
    marginTop: 8,
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ff6b5e',
    backgroundColor: 'rgba(255,107,94,0.10)',
  },
  saveFailedText: { color: '#ff9a90', fontFamily: fonts.barlowMedium, fontSize: 12, lineHeight: 17 },
  root: { flex: 1, backgroundColor: colors.screenBg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairlineDim,
  },
  back: { fontFamily: fonts.oswaldSemiBold, fontSize: 30, color: colors.amber, marginTop: -4 },
  kicker: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.1, color: colors.textMuted },
  title: { fontFamily: fonts.oswaldSemiBold, fontSize: 19, color: colors.textPrimary },

  body: { padding: 16, gap: 14 },
  intro: { fontFamily: fonts.barlowRegular, fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  why: { borderLeftWidth: 3, borderLeftColor: colors.hairlineAlt, paddingLeft: 11, paddingVertical: 2 },
  whyHead: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1, color: colors.textMuted, marginBottom: 3 },
  whyText: { fontFamily: fonts.barlowRegular, fontSize: 13, lineHeight: 19, color: colors.textSub },

  notice: {
    borderLeftWidth: 3,
    backgroundColor: '#111114',
    borderRadius: 6,
    paddingVertical: 9,
    paddingHorizontal: 11,
  },
  noticeHead: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 0.9, marginBottom: 3 },
  noticeText: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 18, color: colors.textSub },
  noticeLine: { minHeight: 44, justifyContent: 'center' },
  briefLine: { fontFamily: fonts.barlowMedium, fontSize: 12.5, lineHeight: 18, color: colors.textSub },
  noticeLineText: { marginBottom: 0 },

  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  progressText: { fontFamily: fonts.barlowMedium, fontSize: 12.5, color: colors.textSub },

  section: { marginTop: 8 },
  sectionTitle: {
    fontFamily: fonts.oswaldSemiBold,
    fontSize: 15,
    letterSpacing: 0.5,
    color: colors.amber,
    marginBottom: 4,
  },
  sectionIntro: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 18, color: colors.textSub, marginBottom: 12 },

  findings: { marginTop: 6, gap: 9 },
  findingsJump: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#3a3a3a',
    backgroundColor: '#17181a',
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginTop: 8,
  },
  findingsJumpBlocker: { borderColor: '#ff6b5e', backgroundColor: 'rgba(255,107,94,0.09)' },
  findingsJumpText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12.5, letterSpacing: 0.6, color: colors.textSecondary },
  findingsJumpTextBlocker: { color: '#ff9a90' },
  findingsJumpArrow: { fontFamily: fonts.oswaldMedium, fontSize: 11, letterSpacing: 1, color: colors.textMuted },
  findingsHead: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1, color: colors.textMuted },
  finding: {
    borderLeftWidth: 3,
    borderLeftColor: colors.amber,
    backgroundColor: '#111114',
    borderRadius: 6,
    padding: 11,
  },
  findingBlocker: { borderLeftColor: colors.red },
  findingTitle: { fontFamily: fonts.barlowSemiBold, fontSize: 13.5, color: colors.textPrimary, marginBottom: 3 },
  findingTitleBlocker: { color: colors.red },
  findingDetail: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 18, color: colors.textSub },
  findingHint: { fontFamily: fonts.barlowMedium, fontSize: 12.5, lineHeight: 18, color: colors.textSecondary, marginTop: 5 },

  /** The question WHAT'S LEFT sent the learner to. */
  focused: { borderLeftWidth: 2, borderLeftColor: colors.amber, paddingLeft: 9 },
  moreKey: { minHeight: 44, justifyContent: 'center', borderTopWidth: 1, borderTopColor: colors.hairline, marginTop: 4 },
  moreKeyText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1, color: colors.amber },
  hiddenNote: { fontFamily: fonts.barlowItalic, fontSize: 12, lineHeight: 17, color: colors.textMuted, marginBottom: 10 },
  leftLink: {
    marginTop: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,198,77,.45)',
    borderRadius: 9,
    minHeight: 48,
    paddingVertical: 12,
    paddingHorizontal: 12,
    justifyContent: 'center',
  },
  leftLinkText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12.5, letterSpacing: 0.8, color: colors.amber },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30 },
  emptyText: { fontFamily: fonts.barlowRegular, fontSize: 14, color: colors.textSub, textAlign: 'center' },
});
