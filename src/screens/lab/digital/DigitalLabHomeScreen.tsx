/**
 * DigitalLabHomeScreen — the Digital Audio Sampling & Conversion Lab's OWN
 * home (owner spec 2026-07-29: a standalone laboratory, not an Ear-Lab
 * lesson). Layout per spec: animated signal path → eight module cards →
 * secondary tools → learning section.
 */
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLabClearedUnits, useLabCompletionUnreadable } from '../../../features/lab/labCompletion';
import { ProgressUnreadableNote } from '../kit/ProgressUnreadableNote';
import { LabHeader } from '../kit/LabNavBar';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { colors, fonts } from '../../../theme/tokens';
import { ScreenGuideHost } from '../../../features/lab/screenGuide';
import { DIGITAL_END_GUIDE, DIGITAL_HOME_GUIDE } from './digitalScreenGuides';
import type { RootStackParamList } from '../../../navigation/types';
import { useState } from 'react';
import { GuidedLessonSheet, getLabLesson } from '../../../features/lab/guidedLessons';
import { ModuleAccordionRow } from '../ModuleAccordionRow';
import { DIGITAL_MODULES, digitalLeftDetail, type DigitalModuleId } from './modules/registry';
import { LabEndLink, LabEndScreen } from '../kit/LabEndScreen';
// Tablet (owner 2026-09-29): a page of rows/cards - capped at the card column
// and centred instead of stretching rows 990 pt wide. No-op on a phone.
import { cardColumn } from '../../../theme/readingColumn';
import { useWideOnTablet } from '../../../theme/useIsTablet';
import { TabletGrid } from '../../../components/TabletGrid';
import { safeGoBack } from '../../../lib/safeGoBack';
import { CollapsibleSection } from '../LabShell';

// DG-R2-01 (wiring round 2): the reconstructed voltage is not sound yet — an
// amplifier and a loudspeaker turn it back into air.
const PATH = ['SOUND', 'ANALOG', 'SAMPLES', 'NUMBERS', 'PROCESSING', 'RECONSTRUCTION', 'AMPLIFIER', 'LOUDSPEAKER', 'SOUND'];

/** The static signal-path labels — the lab's chain in one row. */
/** The home's first line (DG-04): the plain picture before any term. It keeps the wiring
 *  order of the arrow chain it replaced (DG-01 2026-10-20: mic then preamp; DG-R2-01: the
 *  path ends in an amplifier and a loudspeaker), in plain words. */
export const DIGITAL_HOME_LEAD =
  'Your voice is moving air. A microphone and its preamp turn it into electricity, a converter turns that into numbers, and on the way out a converter, an amplifier and a loudspeaker turn the numbers back into air. The eight short modules below follow that path, one step at a time.';

function SignalPathBanner() {
  return (
    <View style={styles.pathRow}>
      {PATH.map((p, i) => (
        <View key={`${p}${i}`} style={styles.pathStep}>
          <Text style={styles.pathText}>{p}</Text>
          {i < PATH.length - 1 ? <Text style={styles.pathArrow}>›</Text> : null}
        </View>
      ))}
    </View>
  );
}

export function DigitalLabHomeScreen() {
  const insets = useSafeAreaInsets();
  // Tablet (owner iPad report 2026-10-06): the module list takes the iPad's
  // width in two columns. Phone: unchanged (`wide` is null, TabletGrid a
  // Fragment).
  const wide = useWideOnTablet();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [lessonOpen, setLessonOpen] = useState(false);
  /**
   * WHAT'S LEFT (owner 2026-10-02, "favor consistency"): the Meter hub's
   * SEE WHAT'S LEFT link, the same way — it swaps LabEndScreen in for the
   * list (modules not yet credited, a jump to each, PRACTISE AGAIN from
   * Module 1, which clears nothing, and DONE).
   */
  const [ending, setEnding] = useState(false);
  const open = (id: DigitalModuleId) => {
    setEnding(false);
    navigation.navigate('DigitalModule', { id });
  };
  // Accordion: every module collapsed by default, only one open at a time.
  const [openId, setOpenId] = useState<DigitalModuleId | null>(null);
  const clearedUnits = useLabClearedUnits('af_digital_audio');
  const unreadable = useLabCompletionUnreadable();
  // START opens the first module not yet done (Module 1 on a first visit, or when progress could not
  // be read: an unreadable list is never taken as "all done").
  const startIdx = unreadable ? 0 : Math.max(0, DIGITAL_MODULES.findIndex((m) => !clearedUnits.has(m.id)));
  const startModule = DIGITAL_MODULES[startIdx];
  const startNum = startIdx + 1;
  const startLabel = !unreadable && clearedUnits.size > 0 ? 'CONTINUE' : 'START';

  return (
    <View style={[styles.root, { paddingTop: insets.top + 10 }]}>
      {/* Screen Guide (owner 2026-10-31): the overlay renders as this root's
          last child. No Rack Unit on the menu, so regions are off. */}
      <ScreenGuideHost regions={false} resetKey={ending ? 'end' : 'list'}>
      {/* The shared lab header (kit/LabNavBar): ‹ LEAVES THE LAB, the same in every lab.
          The ⓘ explains this menu (or the what's-left screen). Digital Audio
          is a CONCEPT lab — exact sampling/quantization math and disclosed
          illustrative models, no live mic and no real-world measurement — so
          the accuracy chip is not shown (owner decision 2, 2026-10-31).
          Module 5's PEAK / SNR / HEADROOM are a disclosed model of an
          imaginary converter, not a measurement of the learner's gear; the
          home guide says which numbers are exact math and which are models. */}
      <LabHeader
        title="DIGITAL AUDIO SAMPLING & CONVERSION LAB"
        subtitle="Explore how analog sound becomes digital data — and how digital data becomes sound again."
        guide={ending ? DIGITAL_END_GUIDE : DIGITAL_HOME_GUIDE}
        guideTitle={ending ? 'WHAT’S LEFT' : undefined}
      />
      {ending ? (
        <LabEndScreen
          // The recap and next-lab card (labEndContent.ts, S4).
          labId="af_digital_audio"
          labTitle="Digital Audio Sampling & Conversion Lab"
          units={DIGITAL_MODULES.map((m) => ({ id: m.id, label: m.title, detail: digitalLeftDetail(m.id) }))}
          // Phase 2 end screen (2026-11-14): the rule every row shares, said once.
          howItCounts="A module counts once every CHECK YOURSELF on it is answered right. Once a module counts, opening it again or practicing never undoes that."
          cleared={clearedUnits}
          unreadable={unreadable}
          mode="credit"
          onJump={(id) => open(DIGITAL_MODULES.find((m) => m.id === id)?.id ?? DIGITAL_MODULES[0].id)}
          onPracticeAgain={() => open(DIGITAL_MODULES[0].id)}
          onDone={() => safeGoBack(navigation)}
          bottomInset
        />
      ) : (
      <ScrollView contentContainerStyle={[styles.scroll, cardColumn, wide, { paddingBottom: 34 + insets.bottom }]}>
        <SignalPathBanner />
        {/* DG-04 (owner 2026-11-15: "build waves 1 thru 3", D62): the home opens on the plain picture
            (it replaces the 13-arrow paragraph), one big START, then the eight short modules; the
            shortcut chips fold away at the foot. */}
        <Text style={styles.body}>{DIGITAL_HOME_LEAD}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${startLabel}: opens Module ${startNum}, ${startModule.title}`}
          style={styles.startBtn}
          onPress={() => open(startModule.id)}
        >
          <Text style={styles.startText}>{startLabel} ›</Text>
          <Text style={styles.startSub}>MODULE {startNum} · {startModule.title.toUpperCase()}</Text>
        </Pressable>
        <Text style={styles.sectionTitle}>THE EIGHT MODULES</Text>
        {/* UNREADABLE is not "not started" (owner 2026-10-03, "do 2"; D51):
            no ✓ on a row is a stand-in when the banked units could not be
            read — said here, before the rows. Every module stays open. */}
        {unreadable ? <ProgressUnreadableNote /> : null}
        <TabletGrid minTile={360} maxCols={2} gap={8}>
        {DIGITAL_MODULES.map((m, i) => (
          <ModuleAccordionRow
            key={m.id}
            num={i + 1}
            name={m.title}
            blurb={m.blurb}
            expanded={openId === m.id}
            done={clearedUnits.has(m.id)}
            onToggle={() => setOpenId((cur) => (cur === m.id ? null : m.id))}
            onOpen={() => open(m.id)}
          />
        ))}
        </TabletGrid>
        <LabEndLink label="SEE WHAT’S LEFT ›" onPress={() => setEnding(true)} />
        <CollapsibleSection title="SHORTCUTS · TOOLS AND REVIEW" startOpen={false}>
        <Text style={styles.sectionTitle}>SECONDARY TOOLS</Text>
        <View style={styles.toolWrap}>
          <ToolChip label="DATA-RATE CALCULATOR" onPress={() => navigation.navigate('CalcWorkspace', { id: 'filesize' })} />
          <ToolChip label="BUFFER LATENCY CALC" onPress={() => navigation.navigate('CalcWorkspace', { id: 'latency' })} />
          <ToolChip label="FFT RESOLUTION CALC" onPress={() => navigation.navigate('CalcWorkspace', { id: 'fft' })} />
          <ToolChip label="SAMPLE INSPECTOR" onPress={() => open('binary')} />
          <ToolChip label="ALIASING EXPLORER" onPress={() => open('sampling')} />
          <ToolChip label="DITHER COMPARATOR" onPress={() => open('quant')} />
          <ToolChip label="TRUE-PEAK EXPLORER" onPress={() => open('dac')} />
          <ToolChip label="CLOCK & JITTER" onPress={() => open('errors')} />
        </View>
        <Text style={styles.sectionTitle}>LEARNING</Text>
        <View style={styles.toolWrap}>
          <ToolChip label="ⓘ GUIDED LESSON" onPress={() => setLessonOpen(true)} />
          <ToolChip label="MYTH vs REALITY" onPress={() => open('errors')} />
          <ToolChip label="KNOWLEDGE CHECKS" onPress={() => open('errors')} />
        </View>
        <Text style={styles.caption}>
          Every module has its own checks. The MYTH vs REALITY panel in Module 8 corrects common myths, such as the idea that digital audio is made of stair steps. It is NOT.
        </Text>
        </CollapsibleSection>
      </ScrollView>
      )}
      <GuidedLessonSheet visible={lessonOpen} lesson={getLabLesson('digital')} onClose={() => setLessonOpen(false)} />
      </ScreenGuideHost>
    </View>
  );
}

function ToolChip({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" style={styles.toolChip} onPress={onPress}>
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
  cardTag: { fontFamily: fonts.oswaldSemiBold, fontSize: 18, color: colors.amber, width: 24, textAlign: 'center' },
  cardName: { fontFamily: fonts.oswaldMedium, fontSize: 15.5, letterSpacing: 0.5, color: colors.textPrimary },
  toolWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  startBtn: { borderRadius: 10, borderWidth: 1, borderColor: 'rgba(255,198,77,.6)', backgroundColor: '#1d1708', paddingVertical: 12, paddingHorizontal: 14, alignItems: 'center', gap: 2, minHeight: 56, justifyContent: 'center' },
  startText: { fontFamily: fonts.oswaldSemiBold, fontSize: 18, letterSpacing: 1.6, color: colors.amber },
  startSub: { fontFamily: fonts.oswaldSemiBold, fontSize: 10.5, letterSpacing: 0.9, color: colors.textSecondary, textAlign: 'center' },
  // 44pt tall (design pass 2026-08-31 — the chips measured 34pt, under the
  // house touch standard).
  toolChip: { borderRadius: 8, borderWidth: 1, borderColor: '#2c2c33', paddingHorizontal: 11, paddingVertical: 13, backgroundColor: '#17171c' },
  toolText: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 0.9, color: colors.textSecondary },
  pathRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4 },
  pathStep: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  pathText: { fontFamily: fonts.oswaldSemiBold, fontSize: 10.5, letterSpacing: 1, color: colors.textSecondary },
  pathArrow: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, color: colors.amber },
});
