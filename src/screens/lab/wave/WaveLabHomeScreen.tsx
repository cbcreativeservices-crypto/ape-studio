/**
 * WaveLabHomeScreen — Wave Physics Laboratory landing (v4 §9): the 15 modules
 * (each a preset of the engine), then the Room Builder LAST — it combines every
 * concept the other modules isolate (owner 2026-08-01).
 */
import { useState } from 'react';
import { useLabClearedUnits, useLabCompletionUnreadable } from '../../../features/lab/labCompletion';
import { ProgressUnreadableNote } from '../kit/ProgressUnreadableNote';
import { GuestStartReminder } from '../../../features/lab/GuestStartReminder';
import { LabHeader } from '../kit/LabNavBar';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { colors, fonts } from '../../../theme/tokens';
import { ScreenGuideHintAnchor, ScreenGuideHost, ScreenGuideKey } from '../../../features/lab/screenGuide';
import { WAVE_HOME_GUIDE, WAVE_SCREEN_GUIDES } from './waveScreenGuides';
import { goalCounts, moduleGoalDetail } from '../foundations/endRows';
import type { RootStackParamList } from '../../../navigation/types';
import { GuidedLessonSheet, getLabLesson } from '../../../features/lab/guidedLessons';
import { ModuleAccordionRow } from '../ModuleAccordionRow';
import { WAVE_GROUPS, WAVE_MODULES, WAVE_PLAIN } from './modules/registry';
import { LabEndLink, LabEndScreen } from '../kit/LabEndScreen';
// Tablet (owner 2026-09-29): a page of rows/cards - capped at the card column
// and centred instead of stretching rows 990 pt wide. No-op on a phone.
import { cardColumn } from '../../../theme/readingColumn';
import { useWideOnTablet } from '../../../theme/useIsTablet';
import { TabletGrid } from '../../../components/TabletGrid';
import { safeGoBack } from '../../../lib/safeGoBack';

export function WaveLabHomeScreen() {
  const insets = useSafeAreaInsets();
  // Tablet (owner iPad report 2026-10-06): the module list takes the iPad's
  // width in two columns. Phone: unchanged (`wide` is null, TabletGrid a
  // Fragment).
  const wide = useWideOnTablet();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [lessonOpen, setLessonOpen] = useState(false);
  const builder = WAVE_MODULES.find((m) => m.id === 'builder');
  // Accordion: every module collapsed by default, only one open at a time.
  const [openId, setOpenId] = useState<string | null>(null);
  const clearedUnits = useLabClearedUnits('af_wave_physics');
  const unreadable = useLabCompletionUnreadable();
  /**
   * WHAT'S LEFT (owner 2026-10-02, "favor consistency"): the Meter hub's
   * SEE WHAT'S LEFT link, the same way — it swaps LabEndScreen in for the
   * list (modules not yet credited, a jump to each, PRACTISE AGAIN from
   * Module 1, which clears nothing, and DONE).
   */
  const [ending, setEnding] = useState(false);
  const open = (id: (typeof WAVE_MODULES)[number]['id']) => {
    setEnding(false);
    navigation.navigate('WaveModule', { id });
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + 10 }]}>
      {/* No Rack Unit here: the guide's steps sit low over the list. */}
      <ScreenGuideHost regions={false} resetKey={ending ? 'end' : 'list'}>
      {/* The shared lab header (kit/LabNavBar): ‹ LEAVES THE LAB, the same in every lab. */}
      {/* The header ⓘ explains this menu (Screen Guide pilot, owner
          2026-10-31). A CONCEPT lab: no accuracy chip (owner decision 2). */}
      <ScreenGuideHintAnchor>
        <LabHeader
          title="WAVE PHYSICS LABORATORY"
          subtitle="One room model · sixteen modules"
          right={<ScreenGuideKey title="WAVE PHYSICS LABORATORY" guide={WAVE_HOME_GUIDE} />}
        />
      </ScreenGuideHintAnchor>
      {ending ? (
        <LabEndScreen
          labTitle="Wave Physics Laboratory"
          labId="af_wave_physics"
          units={WAVE_MODULES.map((m) => ({ id: m.id, label: m.title, detail: moduleGoalDetail('check', WAVE_SCREEN_GUIDES[m.id]?.intro?.learning) }))}
          howItCounts={goalCounts()}
          cleared={clearedUnits}
          unreadable={unreadable}
          mode="credit"
          onJump={(id) => open(WAVE_MODULES.find((m) => m.id === id)?.id ?? WAVE_MODULES[0].id)}
          onPracticeAgain={() => open(WAVE_MODULES[0].id)}
          onDone={() => safeGoBack(navigation)}
          bottomInset
        />
      ) : (
      <ScrollView contentContainerStyle={[styles.scroll, cardColumn, wide, { paddingBottom: 34 + insets.bottom }]}>
        {/* Before a guest begins (owner 2026-10-04): once per lab per session
            (the modules share it), inline in Low-Light, nothing for others. */}
        <GuestStartReminder activity="lab:af_wave_physics" />
        {/* Guided Lessons at the very top, before the module list (owner 2026-08-05). */}
        <Pressable
          style={styles.lessonBtnTop}
          onPress={() => setLessonOpen(true)}
          accessibilityRole="button"
          accessibilityLabel="Open the guided lesson"
        >
          <Text style={styles.lessonText}>ⓘ GUIDED LESSON</Text>
        </Pressable>
        {/* One short line for the old three (WA-06: a line in, a line out). */}
        <Text style={styles.body}>
          Sound in rooms and outdoors, in four parts. The Room Builder at the end brings the main ideas together.
        </Text>
        {/* UNREADABLE is not "not started" (owner 2026-10-03, "do 2"; D51):
            no ✓ on a row is a stand-in when the banked units could not be
            read — said here, before the rows. Every module stays open. */}
        {unreadable ? <ProgressUnreadableNote /> : null}
        {/* Four plain groups, each row with a few plain words (owner
            2026-11-15, "build waves 1 thru 3", D62 item WA-06), in place of
            one "MODULES 1–15" list. Module numbers and order are unchanged. */}
        {WAVE_GROUPS.map((g) => (
          <View key={g.title} style={{ gap: 8 }}>
            <Text style={styles.sectionTitle}>{g.title}</Text>
            <TabletGrid minTile={360} maxCols={2} gap={8}>
            {g.ids.map((id) => {
              const m = WAVE_MODULES.find((x) => x.id === id)!;
              return (
                <ModuleAccordionRow
                  key={m.id}
                  num={m.num}
                  name={m.title}
                  subtitle={WAVE_PLAIN[m.id]}
                  blurb={m.blurb}
                  expanded={openId === m.id}
                  done={clearedUnits.has(m.id)}
                  onToggle={() => setOpenId((cur) => (cur === m.id ? null : m.id))}
                  onOpen={() => navigation.navigate('WaveModule', { id: m.id })}
                />
              );
            })}
            </TabletGrid>
          </View>
        ))}
        {builder && (
          <>
            <Text style={styles.sectionTitle}>PUT IT ALL TOGETHER · MODULE 16</Text>
            <ModuleAccordionRow
              num={builder.num}
              name={builder.title}
              subtitle={WAVE_PLAIN[builder.id]}
              blurb={builder.blurb}
              expanded={openId === builder.id}
              done={clearedUnits.has(builder.id)}
              onToggle={() => setOpenId((cur) => (cur === builder.id ? null : builder.id))}
              onOpen={() => navigation.navigate('WaveModule', { id: builder.id })}
            />
          </>
        )}
        <LabEndLink label="SEE WHAT’S LEFT ›" onPress={() => setEnding(true)} />
      </ScrollView>
      )}
      <GuidedLessonSheet visible={lessonOpen} lesson={getLabLesson('wave')} onClose={() => setLessonOpen(false)} />
      </ScreenGuideHost>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.screenBg },
  scroll: { padding: 16, paddingBottom: 34, gap: 10 },
  body: { fontFamily: fonts.barlowRegular, fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  caption: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17, color: colors.textSub },
  sectionTitle: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 1.4, color: colors.amber, marginTop: 6 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 10, borderWidth: 1, borderColor: '#26262c', backgroundColor: '#131316', padding: 12 },
  builderCard: { borderColor: '#3a3320', backgroundColor: '#17150f' },
  cardTag: { fontFamily: fonts.oswaldSemiBold, fontSize: 16, color: colors.amber, width: 26, textAlign: 'center' },
  cardName: { fontFamily: fonts.oswaldMedium, fontSize: 15.5, letterSpacing: 0.5, color: colors.textPrimary },
  futureNote: { fontFamily: fonts.barlowMedium, fontSize: 12.5, lineHeight: 17, color: colors.textSub, borderRadius: 8, borderWidth: 1, borderColor: '#26262c', backgroundColor: '#101014', padding: 10 },
  lessonBtnTop: { alignSelf: 'flex-start', borderRadius: 8, borderWidth: 1, borderColor: 'rgba(255,198,77,.5)', paddingHorizontal: 14, paddingVertical: 9, backgroundColor: '#17150f' },
  lessonText: { fontFamily: fonts.oswaldSemiBold, fontSize: 11.5, letterSpacing: 0.9, color: colors.amber },
});
