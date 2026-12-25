/**
 * ProductionActivityScreen — runs ONE interactive exercise, in either lab.
 *
 * The design decision that matters: an activity does NOT get its own editor.
 * It seeds a real project into a deliberately broken state and sends the user
 * into the ordinary stage screen to repair it. So the learner does the real
 * task on the real screens, with every rule and the whole readiness meter live,
 * rather than practising on a simulator that behaves differently.
 *
 * This screen is therefore a brief, a live checklist and a debrief. It holds no
 * copy of the engine's judgement — `checkActivity` decides, and it reports each
 * criterion separately so somebody who has done three of four things sees the
 * one that is left. Showing WHICH one is outstanding is the difference between
 * teaching and marking.
 */
import { useCallback, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BACK_GLYPH_MAX_SCALE, colors, fonts } from '../../../theme/tokens';
import { confirmDialog, notify } from '../../../lib/confirm';
import type { RootStackParamList } from '../../../navigation/types';
import { AccuracyNote } from '../../../components/AccuracyNote';
import { checkActivity, seedActivityProject, type ActivityResult } from '../../../features/production/activities';
import { projectStore } from '../../../features/production/projectStore';
import type { ProductionProject } from '../../../features/production/types';
import { exerciseSettingLine } from './exerciseSetting';
import { labDef, stageForActivity } from '../../../features/production/labs';
import { hiddenKeys } from '../../../features/production/schema';
import { safeGoBack } from '../../../lib/safeGoBack';
// Screen Guide (owner 2026-10-31): the header ⓘ explains this exercise. A
// Production lab KEEPS its "practice" AccuracyNote (the planning-scope
// chip, owner rule 2026-10-31); the key sits after it.
import { ScreenGuideHintAnchor, ScreenGuideHost, ScreenGuideKey, type ScreenGuide } from '../../../features/lab/screenGuide';
import { productionActivityGuide } from './productionScreenGuides';

type Nav = NativeStackNavigationProp<RootStackParamList>;
type R = RouteProp<RootStackParamList, 'ProductionActivity'>;

export function ProductionActivityScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<Nav>();
  const { lab, activityId, pathway } = useRoute<R>().params;

  const [project, setProject] = useState<ProductionProject | null>(null);
  const projectRef = useRef(project);
  projectRef.current = project;
  const [debriefOpen, setDebriefOpen] = useState(false);

  const stage = useMemo(
    () => stageForActivity(lab, activityId),
    [lab, activityId],
  );
  const activity = stage?.activity;

  /**
   * Resume the exercise if it is already under way, otherwise seed it.
   * Keyed on scenarioId so a learner who leaves mid-repair comes back to their
   * own work rather than a fresh broken copy.
   */
  const load = useCallback(async () => {
    if (!activity) return;
    // A storage READ that fails (full run 2, 2026-10-01) is not "no exercise
    // yet": seeding then was refused and blamed free space. An attempt on
    // screen stays; otherwise say what actually happened.
    const all = await projectStore().tryLoad(lab);
    if (!all) {
      if (!projectRef.current) {
        notify('Could not open the exercise', 'Your saved work could not be read on this device just now. Nothing was changed — open the exercise again.');
      }
      return;
    }
    const existing = all.find((p) => p.scenarioId === activityId);
    if (existing) {
      setProject(existing);
      return;
    }
    const seeded = seedActivityProject(lab, pathway, activity);
    // A failed seed means the exercise cannot record anything the learner does.
    // Showing it anyway would waste their work silently, which is the whole
    // failure class this lab keeps producing.
    const ok = await projectStore().upsert(seeded);
    if (!ok) {
      notify(
        'Could not start the exercise',
        'This device could not create the practice project. Free up some space and open the exercise again.',
      );
      return;
    }
    setProject(seeded);
  }, [activity, activityId, pathway, lab]);

  // Re-read on focus: the repair happens on the stage screen, so coming back
  // must re-run the check rather than show a stale verdict.
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  // A field hidden by an earlier answer is not evaluated (2026-10-04): the
  // check must not pass on an answer the learner can no longer see.
  const result: ActivityResult | null = useMemo(
    () =>
      project
        ? checkActivity(activityId, project, hiddenKeys(labDef(lab)?.stages ?? [], project.pathway, project.values))
        : null,
    [activityId, project, lab],
  );

  const restart = useCallback(async () => {
    if (!activity || !project) return;
    // SEED FIRST, THEN REPLACE IN PLACE (2026-09-17, corrected by pass 6).
    //
    // This used to `remove()` then `upsert()`, so a failure in between left the
    // learner with no project at all — a delete that succeeded and a create that
    // did not. Dropping the remove closes that window, but my first attempt
    // claimed "the ids match" and they do NOT: `seedActivityProject` calls
    // `newProjectId()`, so every restart `unshift`ed a NEW row and the old one
    // survived forever. The lab screen lists every project with no filter, so
    // restarts piled up identically-named chips, the list has no cap, and
    // `projectStore.remove` had no callers left to clean them up.
    //
    // Reusing the id makes `upsert` genuinely replace in place, which is what
    // the comment always claimed.
    const seeded = { ...seedActivityProject(lab, pathway, activity), id: project.id };
    const ok = await projectStore().upsert(seeded);
    if (!ok) {
      notify(
        'Could not restart the exercise',
        'This device could not save the reset. Check your storage and try again — your current attempt is untouched.',
      );
      return;
    }
    setProject(seeded);
    setDebriefOpen(false);
  }, [activity, project, pathway, lab]);

  if (!activity || !stage) {
    return (
      <View style={[styles.root, { paddingTop: insets.top + 8 }]}>
        <Header onBack={() => safeGoBack(navigation)} title="Exercise" />
        <View style={styles.empty}>
          <Text style={styles.emptyText}>This exercise can’t be found. Go back and choose another exercise.</Text>
        </View>
      </View>
    );
  }

  const done = result?.passed === true;
  const guide = productionActivityGuide(lab, activityId);

  return (
    <View style={[styles.root, { paddingTop: insets.top + 8 }]}>
      {/* No Rack Unit: regions off, every guide step sits low. */}
      <ScreenGuideHost regions={false} resetKey={activityId}>
      <Header onBack={() => safeGoBack(navigation)} title={activity.title} kicker={`STAGE ${stage.num} · EXERCISE`} guide={guide} />

      <ScrollView
        contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + 34 }]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.prompt}>{activity.prompt}</Text>
        {/* The RESUMED attempt's pathway, not the route's (2026-09-30): an
            exercise started from a Podcast project and reopened from a Music
            one resumes the Podcast work, and must say so. */}
        {/* PO-03 (owner 2026-11-15: "build waves 1 thru 3", D62): the same
            line names the exercise's own setting when the scenario was written
            for another project type ("This exercise uses a podcast episode."). */}
        <Text style={styles.pathway}>{exerciseSettingLine(activityId, project?.pathway ?? pathway)}</Text>

        <Pressable
          style={styles.openBtn}
          onPress={() =>
            project && navigation.navigate('ProductionStage', { lab, projectId: project.id, stageId: stage.stageId })
          }
          accessibilityRole="button"
          accessibilityLabel={`Open ${stage.title} and work on the exercise`}
        >
          <Text style={styles.openBtnText}>{done ? 'REVIEW YOUR WORK' : lab === 'postprod' ? 'OPEN THE PROJECT AND FIX IT' : 'OPEN THE PLAN AND FIX IT'}</Text>
        </Pressable>
        <Text style={styles.openHint}>
          You work on the real stage screen, and it checks your answers as you go. Come back here to see how you are doing.
        </Text>

        {result ? (
          <>
            <Text style={styles.sectionTitle}>
              {done
                ? 'SOLVED'
                : `${result.unmet.length} STILL TO DO`}
            </Text>

            {result.met.map((c) => (
              <View key={c.id} style={styles.row}>
                <Text style={styles.tickDone}>✓</Text>
                <Text style={styles.rowTextDone}>{c.label}</Text>
              </View>
            ))}
            {result.unmet.map((c) => (
              <View key={c.id} style={styles.row}>
                <Text style={styles.tickTodo}>○</Text>
                <Text style={styles.rowText}>{c.label}</Text>
              </View>
            ))}
          </>
        ) : null}

        {/* ── THE DEBRIEF IS NOT A PRIZE (owner ruling 2026-09-18) ──────────
            "We need to allow the user to learn without completing."

            This was inside `{done ? ... : null}`, so the writing that explains
            what the exercise was actually teaching — the best writing in the
            lab — was shown only to people who had already worked it out. The
            learner it was written for could not reach it.

            It is now always available, and the framing changes with the state:
            somebody who has solved it gets "what that was really teaching";
            somebody still working gets an explicit warning that it gives the
            reasoning away, so reading it is their choice and not an accident.
            Nothing is hidden and nothing is spoiled by surprise. */}
        {debriefOpen ? (
          <View style={styles.debrief}>
            <Text style={styles.debriefHead}>
              {done ? 'WHAT THIS EXERCISE TEACHES' : 'THE REASONING BEHIND THIS EXERCISE'}
            </Text>
            <Text style={styles.debriefText}>{activity.debrief}</Text>
          </View>
        ) : (
          <>
            <Pressable
              style={styles.debriefBtn}
              onPress={() => setDebriefOpen(true)}
              accessibilityRole="button"
              accessibilityLabel={
                done
                  ? 'Read the debrief'
                  : 'Read the reasoning. This explains the answer before you have finished.'
              }
            >
              <Text style={styles.debriefBtnText}>
                {done ? 'READ THE DEBRIEF' : 'READ THE REASONING'}
              </Text>
            </Pressable>
            {!done ? (
              <Text style={styles.debriefWarn}>
                This gives the answer away. It explains what the exercise tests and what needs fixing. Read
                it whenever you want: you can still finish the exercise.
              </Text>
            ) : null}
          </>
        )}

        <Pressable
          style={styles.restart}
          // One stray tap under the debrief replaced the whole repair (and a
          // SOLVED result) with the broken seed — confirm first (2026-09-30).
          onPress={() =>
            confirmDialog(
              'Start this exercise again?',
              'Your repairs so far will be replaced by the original broken version. You can redo the exercise as often as you like.',
              'Start again',
              () => void restart(),
              { destructive: true },
            )
          }
          accessibilityRole="button"
          accessibilityLabel="Start this exercise again from the beginning"
        >
          <Text style={styles.restartText}>START AGAIN</Text>
        </Pressable>
      </ScrollView>
      </ScreenGuideHost>
    </View>
  );
}

function Header({ onBack, title, kicker, guide }: { onBack: () => void; title: string; kicker?: string; guide?: ScreenGuide }) {
  return (
    <ScreenGuideHintAnchor off={!guide}>
    <View style={styles.header}>
      <Pressable onPress={onBack} hitSlop={10} accessibilityRole="button" accessibilityLabel="Back">
        <Text style={styles.back} maxFontSizeMultiplier={BACK_GLYPH_MAX_SCALE}>‹</Text>
      </Pressable>
      <View style={{ flex: 1 }}>
        {kicker ? <Text style={styles.kicker}>{kicker}</Text> : null}
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
      </View>
      <AccuracyNote variant="practice" compact />
      {guide ? <ScreenGuideKey title={title.toUpperCase()} guide={guide} /> : null}
    </View>
    </ScreenGuideHintAnchor>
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
  prompt: { fontFamily: fonts.barlowRegular, fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  pathway: { fontFamily: fonts.barlowRegular, fontSize: 12.5, color: colors.textMuted },

  openBtn: {
    borderWidth: 1,
    borderColor: 'rgba(255,198,77,.5)',
    backgroundColor: 'rgba(255,198,77,.1)',
    borderRadius: 9,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 4,
  },
  openBtnText: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 1.1, color: colors.amber },
  openHint: { fontFamily: fonts.barlowRegular, fontSize: 12, lineHeight: 17, color: colors.textMuted },

  sectionTitle: {
    fontFamily: fonts.oswaldSemiBold,
    fontSize: 13,
    letterSpacing: 1.1,
    color: colors.amberLabel,
    marginTop: 10,
  },
  row: { flexDirection: 'row', gap: 9, alignItems: 'flex-start' },
  tickDone: { fontFamily: fonts.barlowSemiBold, fontSize: 14, color: colors.green, width: 14 },
  tickTodo: { fontFamily: fonts.barlowRegular, fontSize: 14, color: colors.textMuted, width: 14 },
  rowText: { flex: 1, fontFamily: fonts.barlowRegular, fontSize: 13.5, lineHeight: 19, color: colors.textSecondary },
  rowTextDone: { flex: 1, fontFamily: fonts.barlowRegular, fontSize: 13.5, lineHeight: 19, color: colors.textMuted },

  debriefBtn: {
    borderWidth: 1,
    borderColor: colors.hairline,
    borderRadius: 9,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  debriefBtnText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12.5, letterSpacing: 1, color: colors.textSub },
  debriefWarn: { color: colors.textMuted, fontFamily: fonts.barlowRegular, fontSize: 11.5, lineHeight: 16, marginTop: 6 },
  debrief: {
    borderLeftWidth: 3,
    borderLeftColor: colors.green,
    backgroundColor: '#111114',
    borderRadius: 6,
    padding: 12,
    marginTop: 8,
  },
  debriefHead: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 0.9, color: colors.green, marginBottom: 5 },
  debriefText: { fontFamily: fonts.barlowRegular, fontSize: 13, lineHeight: 19, color: colors.textSecondary },

  restart: { alignItems: 'center', paddingVertical: 14, marginTop: 4 },
  restartText: { fontFamily: fonts.barlowMedium, fontSize: 12.5, color: colors.textMuted },

  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30 },
  emptyText: { fontFamily: fonts.barlowRegular, fontSize: 14, color: colors.textSub, textAlign: 'center' },
});
