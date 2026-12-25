/**
 * ProductionLabScreen — the home of EITHER production lab.
 *
 * One screen, two labs. Which one it is arrives in the route params, and
 * everything else — the title, the stage list, the exercises, what the export
 * is called — is read from `labs.ts`. A third lab would be a row in that file
 * and no new screen at all.
 *
 * Two states: no project yet (pick a project type and start one), or a project
 * open (its readiness, its stages, and the packet).
 *
 * The stage list shows the WHOLE process, including any stage not authored yet,
 * because a user should see the shape of the work rather than only the parts
 * that happen to be finished. An unauthored stage is plainly not open — with no
 * timeline and no promise attached, per the standing copy rule. Both labs are
 * fully authored as of 2026-09-17, so today that path draws nothing.
 */
import { Fragment, useCallback, useMemo, useRef, useState } from 'react';
import { BACK_HIT_SLOP } from '../../../components/backHitSlop';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BACK_GLYPH_MAX_SCALE, colors, fonts } from '../../../theme/tokens';
import { confirmDialog, notify } from '../../../lib/confirm';
import type { RootStackParamList } from '../../../navigation/types';
import { AccuracyNote } from '../../../components/AccuracyNote';
import { resolveLab } from '../../../features/production/schema';
import { nextOutstanding, projectLeftItems, readProject } from '../../../features/production/readiness';
import { buildPacketHtml } from '../../../features/production/packet';
import { createProjectStore, newProject, projectStore } from '../../../features/production/projectStore';
import type { Finding, PathwayId, ProductionProject } from '../../../features/production/types';
import { LAUNCH_PATHWAYS, PATHWAY_LABEL, mostRecentProject } from '../../../features/production/types';
import { authoredStage, labDef } from '../../../features/production/labs';
import { useLatchedPress } from '../../../lib/latch';
import { localDay } from '../../../lib/localDate';
import { ReadinessMeter, StageProgressRow, stageSignalLabel } from './ReadinessMeter';
import { AcceptConditionSheet } from './AcceptConditionSheet';
import { STATE_TINT } from './FieldRow';
import { isActivityProject } from '../../../features/production/activities';
import { productionProjectComplete } from '../../../features/production/complete';
import { reportTrainingComplete } from '../../../features/lab/trainingSignal';
import { trainingKeyFor } from '../../../features/lab/trainingLabKeys';
import { useTier } from '../../../features/commercial/useTier';
// Tablet (owner 2026-09-29): a page of rows/cards - capped at the card column
// and centred instead of stretching rows 990 pt wide. No-op on a phone.
import { cardColumn } from '../../../theme/readingColumn';
import { safeGoBack } from '../../../lib/safeGoBack';
// Screen Guide (owner 2026-10-31): the header ⓘ explains this screen — START A PROJECT, or the open project. A
// Production lab KEEPS its "practice" AccuracyNote (the planning-scope
// chip, owner rule 2026-10-31); the key sits after it.
import { ScreenGuideHintAnchor, ScreenGuideHost, ScreenGuideKey } from '../../../features/lab/screenGuide';
import { productionHomeGuide } from './productionScreenGuides';

type Nav = NativeStackNavigationProp<RootStackParamList>;
type R = RouteProp<RootStackParamList, 'ProductionLab'>;

/** The preview's line (the Stage Plot library's house sentence). */
export const PRODUCTION_PREVIEW_LINE = 'This is a preview. Your projects are kept only until you close the app. They are not saved.';

/** Small numbers read better as words in a heading. */
const NUMBER_WORD: Record<number, string> = { 4: 'FOUR', 5: 'FIVE', 6: 'SIX', 7: 'SEVEN', 8: 'EIGHT', 9: 'NINE' };

export function ProductionLabScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<Nav>();
  const { lab } = useRoute<R>().params;
  const def = labDef(lab);
  // A members-only preview keeps its projects for this app session only
  // (owner ruling 2026-12-02, H1; projectStore switches store) and says so.
  const preview = useTier() === 'preview';
  const [projects, setProjects] = useState<ProductionProject[] | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  /** The saved projects could not be READ (full run 2, 2026-10-01): never
   *  shown as "no projects" — that offered START A PROJECT over a list that
   *  is still stored, and the refused create blamed free space. */
  const [readFailed, setReadFailed] = useState(false);
  /** The blocker the user is choosing to accept rather than fix. */
  const [accepting, setAccepting] = useState<Finding | null>(null);

  const reload = useCallback(async () => {
    const list = await projectStore().tryLoad(lab);
    // Unreadable: keep what is on screen (nothing, on a first read) and say so.
    if (!list) {
      setReadFailed(true);
      return;
    }
    setReadFailed(false);
    // ── EXERCISES ARE NOT THE USER'S PLAN (2026-09-18, design review #5c) ────
    //
    // `ProductionActivityScreen` upserts the seeded exercise into the same
    // store, and `projectStore` unshifts it to index 0 — so after running one
    // exercise the lab home opened on "Repair the vague brief", showing that
    // exercise's readiness as though it were the user's own project.
    //
    // `isActivityProject` was written for exactly this and had ZERO callers.
    // Practice material is kept out of the list and out of the default open;
    // the exercises are still reachable from where they belong.
    const own = list.filter((p) => !isActivityProject(p));
    setProjects(own);
    // CREDIT AT ONCE (owner ruling 2026-10-14, #18): the last item finished
    // HERE (an accepted condition) completes the project on the home itself —
    // report it now, from the STORED copy just read, not on the next stage
    // visit or launch. Exercises never count; reporting is idempotent.
    if (own.some((p) => productionProjectComplete(lab, p))) reportTrainingComplete(trainingKeyFor(lab === 'preprod' ? 'PreProdLab' : 'PostProdLab'));
    // PICK UP WHERE YOU LEFT OFF (2026-10-04, design review #5): with nothing
    // chosen yet, open the project worked on most recently — not whichever
    // happened to be created last.
    setOpenId((cur) => (cur && own.some((p) => p.id === cur) ? cur : mostRecentProject(own)?.id ?? null));
  }, [lab]);

  // Re-read on focus: a stage screen writes through the store, so coming back
  // must show the new readiness rather than a stale snapshot.
  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const project = useMemo(() => projects?.find((p) => p.id === openId) ?? null, [projects, openId]);
  /** Local edit buffer for the name. Null = showing the stored name. */
  const [nameDraft, setNameDraft] = useState<string | null>(null);

  const commitName = useCallback(() => {
    const next = (nameDraft ?? '').trim();
    // An empty name is not a rename — it would leave an unidentifiable row in
    // the switcher and an untitled packet.
    if (!project || !next || next === project.name) {
      setNameDraft(null);
      return;
    }
    // The NAME only, on the stored copy (hunt 6, 2026-10-03): `upsert` of the
    // on-screen copy wrote its answers back too — stale after a failed
    // re-read on focus, so a rename erased what the stage screen had saved.
    void projectStore()
      .rename(lab, project.id, next)
      .then((ok) => {
        if (ok) {
          // Only drop the draft once the write has actually landed. Clearing
          // it first meant a failed save emptied the field the dialog was
          // about to tell the user to retype.
          setNameDraft(null);
          void reload();
        } else {
          notify(
            'Name not changed',
            'That new name could not be saved, so the project kept its current name. Nothing else was affected.',
          );
        }
      });
  }, [nameDraft, project, reload, lab]);

  const confirmDelete = useCallback(() => {
    if (!project) return;
    confirmDialog(
      'Delete this project?',
      `"${project.name}" and every answer in it will be removed from this device. This cannot be undone.`,
      'Delete',
      () => {
        void projectStore()
          .remove(lab, project.id)
          .then((ok) => {
            if (!ok) return notify('Not deleted', 'That project could not be removed. Try again.');
            setChoosingType(false);
            setOpenId(null);
            void reload();
          });
      },
      { destructive: true },
    );
  }, [project, lab, reload]);

  const { report, next } = useMemo(() => {
    if (!project) return { report: null, next: null };
    const authored = def.outline
      .map((o) => authoredStage(lab, o.stageId))
      .filter((s): s is NonNullable<typeof s> => Boolean(s));
    // Values are passed so `showWhen` can hide conditional fields — and,
    // crucially, so readiness counts the SAME set the user was asked. A
    // hidden field must never count as missing. The whole lab at once, so a
    // condition naming another stage resolves here exactly as on the stage.
    const resolved = resolveLab(authored, project.pathway, project.values);
    // A report that cannot be worked out is UNREAD, not zero (K2): the rows
    // then show "—" rather than a 0% that says the work is gone.
    try {
      const r = readProject(resolved, project);
      // NEXT OUTSTANDING (2026-10-04 review): the first item of the packet's
      // own WHAT'S LEFT — a blocker before a gap — so the two never disagree.
      return { report: r, next: nextOutstanding(projectLeftItems(resolved, r, project)) };
    } catch {
      return { report: null, next: null };
    }
  }, [project, def, lab]);

  // Duplicate (2026-10-04, design review #5): `projectStore.duplicate` was
  // reachable from no screen. One run at a time; the copy opens only once it
  // is on disk, and a refused write says so.
  //
  // Accepted conditions are NOT copied (owner ruling 4, 2026-10-04): an
  // acceptance is a named person's decision about one job. When the original
  // had any, the copy says so in one line, under its name.
  const [dupNote, setDupNote] = useState<{ id: string; text: string } | null>(null);
  const duplicate = useLatchedPress(async () => {
    if (!project) return;
    const hadConditions = project.acceptedConditions.length > 0;
    const copy = await projectStore().duplicate(lab, project.id);
    if (!copy) {
      notify('Not duplicated', 'A copy of this project could not be saved on this device. The original is unchanged — try again.');
      return;
    }
    setNameDraft(null);
    setChoosingType(false);
    await reload();
    setOpenId(copy.id);
    setDupNote(hadConditions ? { id: copy.id, text: 'Accepted conditions were not copied. In this project, fix each one or accept it again.' } : null);
  });

  /** Where this project was last worked on, if that stage still exists. */
  const resume = project?.lastStageId ? def.outline.find((o) => o.stageId === project.lastStageId) : undefined;

  /** In-flight guard (bug hunt 2026-09-29): a double tap on a START A
   *  PROJECT row ran start() twice before the first upsert resolved and
   *  created TWO projects. A ref, not state — the second tap arrives before
   *  React re-renders. */
  const startingRef = useRef(false);
  /** + NEW PROJECT is open (D41, bugs #18/#20): with a project already open,
   *  START A PROJECT is not on screen, and DUPLICATE keeps the type — so this
   *  is the only way to begin a project of ANOTHER type without deleting one. */
  const [choosingType, setChoosingType] = useState(false);
  const start = useCallback(
    async (pathway: PathwayId) => {
      if (startingRef.current) return;
      startingRef.current = true;
      try {
        // A storage READ that fails refuses the create below too — that is
        // not a full device, so it is not reported as one.
        if (!(await projectStore().tryLoad(lab))) {
          setReadFailed(true);
          notify('Could not create the project', 'Your saved projects could not be read on this device just now, so nothing was created. Try again.');
          return;
        }
        const p = newProject(lab, pathway, `${PATHWAY_LABEL[pathway]} ${def.newProjectNoun}`);
        // A new project that did not reach storage looks identical to one that
        // did, right up until the learner closes the app (2026-09-17).
        const ok = await projectStore().upsert(p);
        if (!ok) {
          notify(
            'Could not create the project',
            'This device could not save a new project. Free up some space and try again.',
          );
          return;
        }
        // A kept (failed) rename draft belongs to the project it was typed on.
        setNameDraft(null);
        setChoosingType(false);
        await reload();
        setOpenId(p.id);
      } finally {
        startingRef.current = false;
      }
    },
    [reload, lab, def],
  );

  /**
   * Record an accepted condition. The store refuses one without a name AND a
   * reason, so this cannot become a dismiss button even by accident.
   *
   * Resolves true only once the acceptance is on disk (bug hunt 2026-09-29).
   * A refused save used to close the sheet silently — and the sheet had
   * already wiped the typed name and reason — so the learner saw nothing
   * happen and had to retype. Now: say so, keep the sheet open, keep the text.
   */
  const acceptCondition = useCallback(
    async (acceptedBy: string, reason: string): Promise<boolean> => {
      if (!project || !accepting) return false;
      const saved = await projectStore().acceptCondition(lab, project.id, {
        ruleId: accepting.ruleId,
        acceptedBy,
        reason,
        at: Date.now(),
      });
      if (!saved) {
        notify(
          'Not recorded',
          'This device could not save the accepted condition. Your name and reason are still in the sheet — try again.',
        );
        return false;
      }
      setAccepting(null);
      await reload();
      return true;
    },
    [project, accepting, reload, lab],
  );

  // The packet (and its PDF share) has its own screen now (2026-10-04, design
  // review #5): ProductionPacketScreen renders the document in-app.

  /** The guide for what this screen is showing right now. */
  const guide = productionHomeGuide(lab, project !== null);

  /** The three project types — START A PROJECT and + NEW PROJECT both list
   *  them, and both create through the one guarded `start`. */
  const pathwayRows = LAUNCH_PATHWAYS.map((p) => (
    <Pressable
      key={p}
      style={styles.pathway}
      onPress={() => void start(p)}
      accessibilityRole="button"
      accessibilityLabel={`Start a ${PATHWAY_LABEL[p]} project`}
    >
      <Text style={styles.pathwayName}>{PATHWAY_LABEL[p]}</Text>
      <Text style={styles.pathwayGo}>›</Text>
    </Pressable>
  ));

  return (
    <View style={[styles.root, { paddingTop: insets.top + 8 }]}>
      {/* No Rack Unit here: regions off, every guide step sits low. Opening or
          closing a project swaps the screen's content, so it closes the guide. */}
      <ScreenGuideHost regions={false} resetKey={project ? 'project' : 'start'}>
      <ScreenGuideHintAnchor off={!guide}>
      <View style={styles.header}>
        <Pressable onPress={() => safeGoBack(navigation)} hitSlop={BACK_HIT_SLOP} accessibilityRole="button" accessibilityLabel="Back">
          <Text style={styles.back} maxFontSizeMultiplier={BACK_GLYPH_MAX_SCALE}>‹</Text>
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.kicker}>PRODUCTION WORKFLOW</Text>
          <Text style={styles.title}>{def.title}</Text>
        </View>
        <AccuracyNote variant="practice" compact />
        {guide ? <ScreenGuideKey title={def.title.toUpperCase()} guide={guide} /> : null}
      </View>
      </ScreenGuideHintAnchor>

      <ScrollView
        contentContainerStyle={[styles.body, cardColumn, { paddingBottom: insets.bottom + 34 }]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.blurb}>{def.blurb}</Text>
        {preview ? <Text style={styles.sectionIntro}>{PRODUCTION_PREVIEW_LINE}</Text> : null}

        {/* A re-read on focus that FAILED keeps the list on screen (hunt 6,
            2026-10-03) — and must say so: it is the copy from before the
            stage screen, so its readiness and its packet can be out of date. */}
        {readFailed && projects !== null ? (
          <Text style={styles.sectionIntro}>
            Your saved projects could not be re-read on this device just now, so what is shown here may be out of date. Leave the lab and open it again.
          </Text>
        ) : null}

        {projects === null ? (
          readFailed ? (
            <Text style={styles.sectionIntro}>
              Your saved projects could not be read on this device just now. Leave the lab and open it again.
            </Text>
          ) : null
        ) : projects.length === 0 || !project ? (
          <View style={styles.startBlock}>
            <Text style={styles.sectionTitle}>START A PROJECT</Text>
            <Text style={styles.sectionIntro}>
              The type of project you pick changes the questions, the documents and the problems you will hit. The process
              underneath stays the same.
            </Text>
            {pathwayRows}
          </View>
        ) : (
          <>
            {/* The chips switch projects; + NEW PROJECT, always last, opens the
                three types under them (D41, bugs #18/#20). */}
            <View style={styles.switcher}>
              {projects.length > 1
                ? projects.map((p) => (
                    <Pressable
                      key={p.id}
                      style={[styles.switchChip, p.id === openId && styles.switchChipOn]}
                      onPress={() => {
                        // A kept (failed) rename draft belongs to THIS project,
                        // never the next one (2026-09-30).
                        setNameDraft(null);
                        setChoosingType(false);
                        setOpenId(p.id);
                      }}
                      accessibilityRole="button"
                      accessibilityState={{ selected: p.id === openId }}
                    >
                      <Text style={[styles.switchText, p.id === openId && styles.switchTextOn]} numberOfLines={1}>
                        {p.name}
                      </Text>
                    </Pressable>
                  ))
                : null}
              <Pressable
                style={[styles.switchChip, choosingType && styles.switchChipOn]}
                onPress={() => setChoosingType((v) => !v)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="New project: choose a project type"
                accessibilityState={{ expanded: choosingType }}
              >
                <Text style={[styles.switchText, choosingType && styles.switchTextOn]}>+ NEW PROJECT</Text>
              </Pressable>
            </View>
            {choosingType ? (
              <View style={styles.startBlock}>
                <Text style={styles.sectionIntro}>
                  Pick a type for the new project. The type you pick changes the questions. This project stays saved:
                  once the new one starts, tap this project’s chip at the top to switch back.
                </Text>
                {pathwayRows}
              </View>
            ) : null}

            {/* ── THE USER OWNS THIS PLAN (2026-09-18, design review #5b) ────────
                The name was static Text, every project was born "Music
                recording project", and projectStore.remove / .duplicate were
                written and reachable from NO screen. A lab the user cannot
                name or tidy does not feel like their plan, which is the whole
                premise of these labs.

                Inline edit rather than a dialog: RN's Alert.prompt is
                iOS-ONLY, and lib/confirm has no text prompt — a rename that
                worked on one platform would be worse than none. */}
            <View style={styles.nameRow}>
              <TextInput
                style={styles.projectNameInput}
                value={nameDraft ?? project.name}
                onChangeText={setNameDraft}
                // Blur alone commits: DONE submits AND blurs, so both handlers
                // saved twice (two failure popups on a full disk). 2026-09-30.
                onBlur={commitName}
                returnKeyType="done"
                selectTextOnFocus
                accessibilityLabel="Project name — edit to rename"
              />
            </View>
            <View style={styles.ownRow}>
              <Text style={[styles.projectMeta, { flex: 1 }]}>{PATHWAY_LABEL[project.pathway]}</Text>
              <Pressable
                onPress={duplicate}
                hitSlop={8}
                style={styles.ownBtn}
                accessibilityRole="button"
                accessibilityLabel={`Duplicate the project ${project.name}`}
              >
                <Text style={styles.ownText}>DUPLICATE</Text>
              </Pressable>
              <Pressable
                onPress={confirmDelete}
                hitSlop={8}
                style={styles.deleteBtn}
                accessibilityRole="button"
                accessibilityLabel={`Delete the project ${project.name}`}
              >
                <Text style={styles.deleteText}>DELETE</Text>
              </Pressable>
            </View>
            {dupNote && dupNote.id === project.id ? <Text style={styles.sectionIntro}>{dupNote.text}</Text> : null}

            {/* PICK UP WHERE YOU LEFT OFF (2026-10-04, design review #5). The
                stage comes from the same write that saved the last answer, so
                it can never name a stage the answer did not reach. */}
            {resume && authoredStage(lab, resume.stageId) ? (
              <Pressable
                style={styles.resume}
                onPress={() =>
                  navigation.navigate('ProductionStage', { lab, projectId: project.id, stageId: resume.stageId })
                }
                accessibilityRole="button"
                accessibilityLabel={`Pick up where you left off: stage ${resume.num}, ${resume.title}`}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.resumeKicker}>PICK UP WHERE YOU LEFT OFF</Text>
                  <Text style={styles.resumeTitle}>{`Stage ${resume.num} · ${resume.title}`}</Text>
                  <Text style={styles.resumeNote}>{`You last answered a question here · project last changed ${localDay(project.updatedAt)}`}</Text>
                </View>
                <Text style={styles.pathwayGo}>›</Text>
              </Pressable>
            ) : null}

            {/* NEXT OUTSTANDING (2026-10-04 review): where the plan most needs
                you, beside where you were. Not offered while the projects
                could not be re-read — it would point at an old copy. */}
            {next && !readFailed ? (
              <Pressable
                style={styles.nextRow}
                onPress={() =>
                  navigation.navigate('ProductionStage', {
                    lab,
                    projectId: project.id,
                    stageId: next.stageId,
                    focus: next.item.fieldId ?? 'findings',
                  })
                }
                accessibilityRole="button"
                accessibilityLabel={`Next outstanding: ${next.item.text}. Stage ${next.num}, ${next.title}.`}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[styles.resumeKicker, next.item.kind === 'blocker' && { color: colors.red }]}>
                    {next.item.kind === 'blocker' ? 'NEXT OUTSTANDING · BLOCKER' : 'NEXT OUTSTANDING'}
                  </Text>
                  <Text style={styles.resumeTitle}>{next.item.text}</Text>
                  <Text style={styles.resumeNote}>{`Stage ${next.num} · ${next.title}`}</Text>
                </View>
                <Text style={styles.pathwayGo}>›</Text>
              </Pressable>
            ) : null}

            {report ? (
              <ReadinessMeter report={report} lab={lab} onAcceptBlocker={setAccepting} unreadable={readFailed} />
            ) : null}

            <Text style={styles.sectionTitle}>
              {`THE ${NUMBER_WORD[def.outline.length] ?? def.outline.length} STAGES`}
            </Text>
            {def.outline.map((o, i) => {
              const sr = report?.stages.find((s) => s.stageId === o.stageId);
              const open = Boolean(authoredStage(lab, o.stageId));
              // Post-Production groups its eight stages into the owner's three
              // chapters; Pre-Production has none and draws no headings.
              const chapter =
                def.chapters && o.chapter && def.outline[i - 1]?.chapter !== o.chapter
                  ? def.chapters.find((c) => c.num === o.chapter)
                  : undefined;
              return (
                <Fragment key={o.stageId}>
                  {chapter ? (
                    <Text style={styles.chapter}>
                      {`CHAPTER ${chapter.num} · ${chapter.title.toUpperCase()}`}
                    </Text>
                  ) : null}
                  <Pressable
                  style={[styles.stage, !open && styles.stageClosed]}
                  disabled={!open}
                  onPress={() =>
                    navigation.navigate('ProductionStage', { lab, projectId: project.id, stageId: o.stageId })
                  }
                  accessibilityRole="button"
                  accessibilityState={{ disabled: !open }}
                  accessibilityLabel={
                    open
                      ? `Stage ${o.num}, ${o.title}, ${stageSignalLabel(sr ?? null, readFailed)}`
                      : `Stage ${o.num}, ${o.title}, not open yet`
                  }
                >
                  {open ? (
                    // An open stage with no report could not be worked out:
                    // "—", never "Not open yet" and never 0% (K2).
                    <StageProgressRow stage={sr ?? null} num={o.num} title={o.title} unreadable={readFailed} />
                  ) : (
                    <View style={styles.closedRow}>
                      <View style={[styles.closedDot, { backgroundColor: STATE_TINT.missing }]} />
                      <Text style={styles.closedNum}>{o.num}</Text>
                      <Text style={styles.closedTitle}>{o.title}</Text>
                      <Text style={styles.closedNote}>Not open yet</Text>
                    </View>
                  )}
                  </Pressable>
                </Fragment>
              );
            })}

            {/* Exercises. Each one seeds a REAL project into a broken state and
                sends the user to the ordinary stage screen to repair it, so the
                practice happens on the same screens as the work.

                An activity declares the pathways it makes sense on (the stage 3
                scenario is a recorded live show and seeds live-only fields), so
                offering it on a podcast project would seed values into fields
                that are not there. Filtered here rather than hidden later. */}
            <Text style={styles.sectionTitle}>EXERCISES</Text>
            <Text style={styles.sectionIntro}>
              Each exercise gives you a job that has already gone wrong. You repair it, and the exercise checks your work decision by
              decision and tells you what is still outstanding.
            </Text>
            {def.stages
              .filter((s) => s.activity && (!s.activity.onlyFor || s.activity.onlyFor.includes(project.pathway)))
              .map((s, i) => (
              <Pressable
                key={s.activity!.activityId}
                style={styles.exercise}
                onPress={() =>
                  navigation.navigate('ProductionActivity', {
                    lab,
                    activityId: s.activity!.activityId,
                    pathway: project.pathway,
                  })
                }
                accessibilityRole="button"
                accessibilityLabel={`Exercise, ${s.activity!.title}, from stage ${s.num}`}
              >
                {/* Numbered in the list shown, with the stage it belongs to
                    named beside it: the stage number alone skipped (1, 2, 4, 5)
                    where a project type hides an exercise (novice audit G4,
                    2026-11-14). */}
                <Text style={styles.exerciseNum}>{i + 1}</Text>
                <Text style={styles.exerciseName}>
                  {s.activity!.title}
                  <Text style={styles.exerciseStage}>{` · stage ${s.num}`}</Text>
                </Text>
                <Text style={styles.exerciseGo}>›</Text>
              </Pressable>
              ))}

            <Text style={styles.sectionTitle}>{def.packetName.toUpperCase()}</Text>
            <Text style={styles.sectionIntro}>
              This document holds everything decided so far. It also shows the gaps, any accepted conditions
              and what is still left, stage by stage.
            </Text>
            <Pressable
              style={styles.packetBtn}
              onPress={() => navigation.navigate('ProductionPacket', { lab, projectId: project.id })}
              accessibilityRole="button"
              accessibilityLabel={`Open the ${def.packetName}`}
            >
              <Text style={styles.packetBtnText}>{`OPEN THE ${def.packetName.toUpperCase()}`}</Text>
            </Pressable>
          </>
        )}
      </ScrollView>

      <AcceptConditionSheet
        finding={accepting}
        onCancel={() => setAccepting(null)}
        onAccept={acceptCondition}
      />
      </ScreenGuideHost>
    </View>
  );
}

const styles = StyleSheet.create({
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

  body: { padding: 16, gap: 12 },
  blurb: { fontFamily: fonts.barlowRegular, fontSize: 13.5, lineHeight: 19, color: colors.textSub },

  startBlock: { gap: 9, marginTop: 6 },
  sectionTitle: {
    fontFamily: fonts.oswaldSemiBold,
    fontSize: 13,
    letterSpacing: 1.1,
    color: colors.amberLabel,
    marginTop: 12,
  },
  sectionIntro: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 18, color: colors.textSub },
  /** Chapter heading above the first stage of each of Post-Production's three. */
  chapter: {
    fontFamily: fonts.oswaldSemiBold,
    fontSize: 12,
    letterSpacing: 1,
    color: colors.textSub,
    marginTop: 10,
    marginBottom: 2,
  },
  pathway: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.hairline,
    borderRadius: 9,
    backgroundColor: '#121215',
    paddingVertical: 14,
    paddingHorizontal: 13,
  },
  pathwayName: { flex: 1, fontFamily: fonts.barlowSemiBold, fontSize: 14.5, color: colors.textPrimary },
  pathwayGo: { fontFamily: fonts.oswaldSemiBold, fontSize: 20, color: colors.amber },

  switcher: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  switchChip: {
    borderWidth: 1,
    borderColor: colors.hairline,
    borderRadius: 7,
    paddingVertical: 6,
    paddingHorizontal: 10,
    maxWidth: 210,
  },
  switchChipOn: { borderColor: colors.amber, backgroundColor: 'rgba(255,198,77,.12)' },
  switchText: { fontFamily: fonts.barlowMedium, fontSize: 12, color: colors.textSub },
  switchTextOn: { color: colors.amber },

  projectName: { fontFamily: fonts.oswaldSemiBold, fontSize: 17, color: colors.textPrimary, marginTop: 6 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6 },
  projectNameInput: {
    flex: 1,
    fontFamily: fonts.oswaldSemiBold,
    fontSize: 17,
    color: colors.textPrimary,
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: colors.hairlineDim,
    backgroundColor: '#121212',
    minHeight: 44,
  },
  deleteBtn: {
    paddingHorizontal: 12,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: '#4a2a2a',
    minHeight: 44,
    justifyContent: 'center',
  },
  deleteText: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 1, color: '#ff8a7a' },
  ownRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  ownBtn: {
    paddingHorizontal: 12,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: colors.hairline,
    minHeight: 44,
    justifyContent: 'center',
  },
  ownText: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 1, color: colors.textSecondary },
  resume: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,198,77,.45)',
    backgroundColor: 'rgba(255,198,77,.07)',
    borderRadius: 9,
    paddingVertical: 11,
    paddingHorizontal: 12,
    minHeight: 48,
  },
  nextRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: '#121215',
    borderRadius: 9,
    paddingVertical: 11,
    paddingHorizontal: 12,
    minHeight: 48,
  },
  resumeKicker: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 1, color: colors.amberLabel },
  resumeTitle: { fontFamily: fonts.barlowSemiBold, fontSize: 14.5, color: colors.textPrimary, marginTop: 2 },
  resumeNote: { fontFamily: fonts.barlowRegular, fontSize: 12, color: colors.textMuted, marginTop: 1 },
  projectMeta: { fontFamily: fonts.barlowRegular, fontSize: 12.5, color: colors.textMuted, marginBottom: 4 },

  stage: {
    borderWidth: 1,
    borderColor: colors.hairline,
    borderRadius: 9,
    backgroundColor: '#121215',
    paddingHorizontal: 12,
  },
  stageClosed: { opacity: 0.55, backgroundColor: '#0e0e11' },
  closedRow: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingVertical: 13 },
  closedDot: { width: 8, height: 8, borderRadius: 4 },
  closedNum: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, color: colors.textMuted, width: 15 },
  closedTitle: { flex: 1, fontFamily: fonts.barlowMedium, fontSize: 14, color: colors.textSub },
  closedNote: { fontFamily: fonts.barlowRegular, fontSize: 12, color: colors.textMutedDeep },

  packetBtn: {
    borderWidth: 1,
    borderColor: 'rgba(255,198,77,.5)',
    backgroundColor: 'rgba(255,198,77,.1)',
    borderRadius: 9,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 4,
  },
  packetBtnText: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 1.1, color: colors.amber },
  packetNote: { fontFamily: fonts.barlowRegular, fontSize: 12, lineHeight: 17, color: colors.textMuted },

  exercise: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: colors.hairline,
    borderRadius: 9,
    backgroundColor: '#121215',
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  exerciseNum: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, color: colors.textMuted, width: 15 },
  exerciseName: { flex: 1, fontFamily: fonts.barlowMedium, fontSize: 14, color: colors.textPrimary },
  exerciseStage: { fontFamily: fonts.barlowRegular, fontSize: 12, color: colors.textMuted },
  exerciseGo: { fontFamily: fonts.oswaldSemiBold, fontSize: 18, color: colors.amber },
});

/** Exported for tests: the packet HTML for a project, without touching native. */
export { buildPacketHtml, createProjectStore };
