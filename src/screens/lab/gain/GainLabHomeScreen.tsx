/**
 * GainLabHomeScreen — the Gain Staging Lab's OWN home (owner spec 2026-08-07):
 * a hands-on signal-flow lab, not meter theory. The core skill: set each stage
 * so the signal stays healthy as it moves through the chain — without
 * overloading one stage or starving the next. Mirrors the EQ Lab home.
 */
import { useState } from 'react';
import { SoundOnReminder } from '../../../features/lab/SoundOnReminder';
import { useLabClearedUnits, useLabCompletionUnreadable } from '../../../features/lab/labCompletion';
import { ProgressUnreadableNote } from '../kit/ProgressUnreadableNote';
import { LabHeader } from '../kit/LabNavBar';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { colors, fonts } from '../../../theme/tokens';
import { AccuracyNote } from '../../../components/AccuracyNote';
import type { RootStackParamList } from '../../../navigation/types';
import { ModuleAccordionRow } from '../ModuleAccordionRow';
import { GAIN_MODULES, GAIN_SECTION_META, type GainModuleId } from './modules/registry';
import { LabEndLink, LabEndScreen } from '../kit/LabEndScreen';
import { GAIN_HOW_IT_COUNTS, GAIN_LEFT } from './modules/registry';
import { ScreenGuideHost } from '../../../features/lab/screenGuide';
import { GAIN_END_GUIDE, GAIN_HOME_GUIDE } from './gainScreenGuides';
// Tablet (owner 2026-09-29): a page of rows/cards - capped at the card column
// and centred instead of stretching rows 990 pt wide. No-op on a phone.
import { cardColumn } from '../../../theme/readingColumn';
import { useWideOnTablet } from '../../../theme/useIsTablet';
import { TabletGrid } from '../../../components/TabletGrid';
import { safeGoBack } from '../../../lib/safeGoBack';

const PATH = ['SOURCE', 'PREAMP', 'PROCESSING', 'FADER', 'OUTPUT'];

export function GainLabHomeScreen() {
  const insets = useSafeAreaInsets();
  // Tablet (owner iPad report 2026-10-06): the module list takes the iPad's
  // width in two columns. Phone: unchanged (`wide` is null, TabletGrid a
  // Fragment).
  const wide = useWideOnTablet();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  /**
   * WHAT'S LEFT (owner 2026-10-02, "favor consistency"): the Meter hub's
   * SEE WHAT'S LEFT link, the same way — it swaps LabEndScreen in for the
   * list (modules not yet credited, a jump to each, PRACTISE AGAIN from
   * Module 1, which clears nothing, and DONE).
   */
  const [ending, setEnding] = useState(false);
  const open = (id: GainModuleId) => {
    setEnding(false);
    navigation.navigate('GainModule', { id });
  };
  // Accordion: every module collapsed by default, only one open at a time.
  const [openId, setOpenId] = useState<GainModuleId | null>(null);
  const clearedUnits = useLabClearedUnits('af_gain_staging');
  const unreadable = useLabCompletionUnreadable();

  return (
    <View style={[styles.root, { paddingTop: insets.top + 10 }]}>
      {/* Screen Guide (2026-10-31): the overlay renders as this root's last
          child. No Rack Unit on the menu, so regions are off. */}
      <ScreenGuideHost regions={false} resetKey={ending ? 'end' : 'list'}>
      {/* The shared lab header (kit/LabNavBar): ‹ LEAVES THE LAB, the same in every lab.
          The header ⓘ explains this screen (the what's-left view has its own
          guide). The accuracy chip STAYS, with the ⓘ beside it: gain/level
          readouts are one of the owner's own named examples of a lab that
          keeps the chip (owner rule 2026-10-31) — mirrors Room Design. */}
      <LabHeader
        title="GAIN STAGING LAB"
        subtitle="Keep the signal healthy at every stage of the chain."
        right={<AccuracyNote compact />}
        guide={ending ? GAIN_END_GUIDE : GAIN_HOME_GUIDE}
        guideTitle={ending ? 'GAIN STAGING LAB — WHAT’S LEFT' : undefined}
      />
      {ending ? (
        <LabEndScreen
          // The recap and next-lab card (labEndContent.ts, S4).
          labId="af_gain_staging"
          labTitle="Gain Staging Lab"
          units={GAIN_MODULES.map((m) => ({ id: m.id, label: m.title, detail: GAIN_LEFT[m.id] }))}
          // Phase 2 end screen (2026-11-14): the rule every row shares, said once.
          howItCounts={GAIN_HOW_IT_COUNTS}
          cleared={clearedUnits}
          unreadable={unreadable}
          mode="credit"
          onJump={(id) => open(GAIN_MODULES.find((m) => m.id === id)?.id ?? GAIN_MODULES[0].id)}
          onPracticeAgain={() => open(GAIN_MODULES[0].id)}
          onDone={() => safeGoBack(navigation)}
          bottomInset
        />
      ) : (
      <ScrollView contentContainerStyle={[styles.scroll, cardColumn, wide, { paddingBottom: 34 + insets.bottom }]}>
        <View style={styles.pathRow}>
          {PATH.map((p, i) => (
            <View key={p} style={styles.pathStep}>
              <Text style={styles.pathText}>{p}</Text>
              {i < PATH.length - 1 ? <Text style={styles.pathArrow}>›</Text> : null}
            </View>
          ))}
        </View>
        {/* GN-04 (owner 2026-11-15: "build waves 1 thru 3", D62): a picture a beginner can feel, in
            place of the textbook paragraph about operating levels and headroom. */}
        <Text style={styles.body}>
          Sound travels through several boxes before it reaches a speaker. Each box needs the right
          amount of signal: too little and you hear hiss, too much and the sound crunches.
        </Text>

        {/* UNREADABLE is not "not started" (owner 2026-10-03, "do 2"; D51):
            no ✓ on a row is a stand-in when the banked units could not be
            read — said here, before the rows. Every module stays open. */}
        {unreadable ? <ProgressUnreadableNote /> : null}
        {GAIN_SECTION_META.map((sec) => {
          const mods = GAIN_MODULES.filter((m) => m.section === sec.id);
          if (!mods.length) return null;
          return (
            <View key={sec.id} style={{ gap: 8 }}>
              <Text style={styles.sectionTitle}>{sec.title}</Text>
              <Text style={styles.caption}>{sec.note}</Text>
              <TabletGrid minTile={360} maxCols={2} gap={8}>
              {mods.map((m) => (
                <ModuleAccordionRow
                  key={m.id}
                  name={m.title}
                  blurb={m.blurb}
                  expanded={openId === m.id}
                  done={clearedUnits.has(m.id)}
                  onToggle={() => setOpenId((cur) => (cur === m.id ? null : m.id))}
                  onOpen={() => open(m.id)}
                />
              ))}
              </TabletGrid>
            </View>
          );
        })}
        <LabEndLink label="SEE WHAT’S LEFT ›" onPress={() => setEnding(true)} />

        <Text style={styles.sectionTitle}>RELATED</Text>
        <View style={styles.toolWrap}>
          <ToolChip label="LEVELS & DECIBELS CALC" onPress={() => navigation.navigate('CalcWorkspace', { id: 'level' })} />
          <ToolChip label="SIGNAL CHAIN BUILDER" onPress={() => navigation.navigate('SignalChainLab')} />
          <ToolChip label="SPL METER" onPress={() => navigation.navigate('SplMeter')} />
        </View>
        <Text style={styles.caption}>
          The exact numbers — dBu, dBV, dBFS and nominal levels — live in the LEVELS &amp; DECIBELS
          calculator above, and 0 VU gets its own module in the Visual Audio Analysis lab. This lab teaches the
          principle first: a healthy level with enough headroom at every stage.
        </Text>
      </ScrollView>
      )}
      </ScreenGuideHost>
      <SoundOnReminder introKey="soundReminderGain" />
    </View>
  );
}

function ToolChip({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" hitSlop={{ top: 8, bottom: 8 }} style={styles.toolChip} onPress={onPress}>
      <Text style={styles.toolText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.screenBg },
  scroll: { padding: 16, paddingBottom: 34, gap: 12 },
  body: { fontFamily: fonts.barlowRegular, fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  caption: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17, color: colors.textSub },
  sectionTitle: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 1.4, color: colors.amber, marginTop: 6 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 10, borderWidth: 1, borderColor: '#26262c', backgroundColor: '#131316', padding: 12 },
  cardTag: { fontFamily: fonts.oswaldSemiBold, fontSize: 14, color: colors.amber, width: 20, textAlign: 'center' },
  cardName: { fontFamily: fonts.oswaldMedium, fontSize: 15.5, letterSpacing: 0.5, color: colors.textPrimary },
  toolWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  toolChip: { borderRadius: 8, borderWidth: 1, borderColor: '#2c2c33', paddingHorizontal: 11, paddingVertical: 8, backgroundColor: '#17171c' },
  toolText: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 0.9, color: colors.textSecondary },
  pathRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4 },
  pathStep: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  pathText: { fontFamily: fonts.oswaldSemiBold, fontSize: 10.5, letterSpacing: 1, color: colors.textSecondary },
  pathArrow: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, color: colors.amber },
});
