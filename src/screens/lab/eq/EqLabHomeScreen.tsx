/**
 * EqLabHomeScreen — the EQ Lab's OWN home (owner spec 2026-08-07,
 * docs/APE_EQ_LAB_SPEC_2026_08_07.md): much more than an EQ simulator — see,
 * hear, manipulate, and diagnose frequency content. Four visible sections
 * (LEARN / EXPLORE / TRAIN / CHALLENGE); built modules open, planned modules
 * are listed honestly as IN DEVELOPMENT. Mirrors DigitalLabHomeScreen.
 */
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LabHeader } from '../kit/LabNavBar';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { colors, fonts } from '../../../theme/tokens';
import { ScreenGuideHost } from '../../../features/lab/screenGuide';
import { EQ_END_GUIDE, EQ_HOME_GUIDE } from './eqScreenGuides';
import type { RootStackParamList } from '../../../navigation/types';
import { ModuleAccordionRow } from '../ModuleAccordionRow';
import { EQ_MODULES, EQ_SECTION_META, type EqModuleId } from './modules/registry';
import { useLabVisits, useLabVisitsUnreadable } from '../../../features/lab/labVisits';
import { LabEndLink, LabEndScreen } from '../kit/LabEndScreen';
// Tablet (owner 2026-09-29): a page of rows/cards - capped at the card column
// and centred instead of stretching rows 990 pt wide. No-op on a phone.
import { cardColumn } from '../../../theme/readingColumn';
import { useWideOnTablet } from '../../../theme/useIsTablet';
import { TabletGrid } from '../../../components/TabletGrid';
import { safeGoBack } from '../../../lib/safeGoBack';
import { LabUnderstandingBlock } from '../../../components/LabUnderstandingBlock';
import { useLabClearedUnits, useLabCompletionUnreadable } from '../../../features/lab/labCompletion';
import { UNDERSTANDING_UNIT, understandingFor } from '../../../features/lab/understanding';
import { EQ_END_HOW_IT_COUNTS, eqEndCleared, eqEndUnits } from './eqEnd';

/** The lab's educational progression, banner-style (Digital Lab idiom). */
const PATH = ['SEE', 'MANIPULATE', 'HEAR', 'IDENTIFY', 'CORRECT'];

export function EqLabHomeScreen() {
  const insets = useSafeAreaInsets();
  // Tablet (owner iPad report 2026-10-06): the module list takes the iPad's
  // width in two columns. Phone: unchanged (`wide` is null, TabletGrid a
  // Fragment).
  const wide = useWideOnTablet();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  /**
   * WHAT'S LEFT (owner 2026-10-02, "favor consistency"): the Meter hub's
   * SEE WHAT'S LEFT link, the same way — it swaps LabEndScreen in for the
   * list. Same source as EqModuleScreen's FINISH: modules VISITED, shown in
   * "progress" mode (this lab banks no per-module credit).
   */
  const [ending, setEnding] = useState(false);
  const visited = useLabVisits('eq');
  // The hub's rows carry no ticks; only WHAT'S LEFT shows progress — and
  // says so when the visits could not be read (owner 2026-10-03, "do 2").
  const visitsUnreadable = useLabVisitsUnreadable();
  // THE CHECK IS A UNIT (D41 J2, owner 2026-11-01): the understanding check
  // completes this lab for certificates, so WHAT'S LEFT lists it last and LAB
  // COMPLETE never shows above an unpassed check (eqEnd). Banked record,
  // never cleared by a practice run.
  const bankedUnits = useLabClearedUnits('eq');
  const completionUnreadable = useLabCompletionUnreadable();
  const hasCheck = !!understandingFor('eq');
  const endUnits = useMemo(() => eqEndUnits(EQ_MODULES, hasCheck), [hasCheck]);
  const endCleared = useMemo(() => eqEndCleared(visited, bankedUnits), [visited, bankedUnits]);
  // Either record unread = the end screen's note, never "all left" (D51).
  const progressUnreadable = visitsUnreadable || (hasCheck && completionUnreadable);
  const open = (id: EqModuleId) => {
    setEnding(false);
    navigation.navigate('EqModule', { id });
  };
  // Accordion: every module collapsed by default, only one open at a time.
  const [openId, setOpenId] = useState<EqModuleId | null>(null);

  return (
    <View style={[styles.root, { paddingTop: insets.top + 10 }]}>
      {/* Screen Guide (owner 2026-10-31): the overlay renders as this root's
          last child. No Rack Unit on the menu, so regions are off. */}
      <ScreenGuideHost regions={false} resetKey={ending ? 'end' : 'list'}>
      {/* The shared lab header (kit/LabNavBar): ‹ LEAVES THE LAB, the same in every lab.
          The ⓘ explains this menu (or the what's-left screen). The menu shows
          no measurement, so the accuracy chip is not shown here (owner rule
          2026-10-31); it stays on the two modules that read the live phone
          microphone (Seeing Frequency, Live Spectrum + EQ — EqModuleScreen),
          and the home guide says which modules use the mic. */}
      <LabHeader
        title="EQ LAB"
        subtitle="See, hear, manipulate, and diagnose frequency content."
        guide={ending ? EQ_END_GUIDE : EQ_HOME_GUIDE}
        guideTitle={ending ? 'WHAT’S LEFT' : undefined}
      />
      {ending ? (
        <LabEndScreen
          labTitle="EQ Lab"
          units={endUnits}
          cleared={endCleared}
          unreadable={progressUnreadable}
          mode="progress"
          howItCounts={EQ_END_HOW_IT_COUNTS}
          // Recap + next lab from labEndContent (S2/S4): the EQ Lab's own entry
          // ('eq' is the Equalizer's), wired by S4 on the coordinator's word.
          labId="eq-lab"
          // The CHECK row stays here: the check is drawn on this screen (extra).
          onJump={(id) => { if (id !== UNDERSTANDING_UNIT) open(EQ_MODULES.find((m) => m.id === id)?.id ?? EQ_MODULES[0].id); }}
          onPracticeAgain={() => open(EQ_MODULES[0].id)}
          onDone={() => safeGoBack(navigation)}
          bottomInset
          extra={<LabUnderstandingBlock labId="eq" labTitle="EQ Lab" />}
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
        {/* EQL-05 (owner 2026-11-15: "build waves 1 thru 3", D62): the top line says
            where to start and what to do first, in the space of the old one. */}
        <Text style={styles.body}>
          Start at module 1 and take the modules in order; each one is short. New to EQ? Try the
          one-band Equalizer lab first (EQUALIZER EFFECT LAB, under RELATED TOOLS).
        </Text>

        {EQ_SECTION_META.map((sec) => {
          const live = EQ_MODULES.filter((m) => m.section === sec.id);
          if (!live.length) return null;
          return (
            <View key={sec.id} style={{ gap: 8 }}>
              <Text style={styles.sectionTitle}>{sec.title}</Text>
              <Text style={styles.caption}>{sec.note}</Text>
              <TabletGrid minTile={360} maxCols={2} gap={8}>
              {live.map((m) => (
                <ModuleAccordionRow
                  key={m.id}
                  num={EQ_MODULES.indexOf(m) + 1}
                  name={m.title}
                  blurb={m.blurb}
                  expanded={openId === m.id}
                  onToggle={() => setOpenId((cur) => (cur === m.id ? null : m.id))}
                  onOpen={() => open(m.id)}
                />
              ))}
              </TabletGrid>
            </View>
          );
        })}
        {/* Certificate credit (owner 2026-10-13): the check renders only once
            questions are authored for this lab (trainingLabKeys UNDERSTANDING_LAB_IDS). */}
        <LabUnderstandingBlock labId="eq" labTitle="EQ Lab" />
        <LabEndLink label="SEE WHAT’S LEFT ›" onPress={() => setEnding(true)} />

        <Text style={styles.sectionTitle}>RELATED TOOLS</Text>
        <View style={styles.toolWrap}>
          <ToolChip label="SPECTRUM ANALYZER / RTA" onPress={() => navigation.navigate('Rta')} />
          <ToolChip label="EQUALIZER EFFECT LAB" onPress={() => navigation.navigate('EqLab')} />
          <ToolChip label="Q & BANDWIDTH CALC" onPress={() => navigation.navigate('CalcWorkspace', { id: 'qbw' })} />
        </View>
        <Text style={styles.caption}>
          The full RTA tool, the audible Equalizer effect lab, and the Q ↔︎ bandwidth calculator
          are separate from this lab. Terms in the lessons link to the glossary.
        </Text>
      </ScrollView>
      )}
      </ScreenGuideHost>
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
  cardDev: { opacity: 0.55 },
  devHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  devName: { fontSize: 14 },
  devBadge: { fontFamily: fonts.oswaldSemiBold, fontSize: 10, letterSpacing: 1, color: colors.textSub, borderWidth: 1, borderColor: '#3a3a42', borderRadius: 4, paddingHorizontal: 5, paddingVertical: 1 },
  devCaption: { fontSize: 11.5 },
  toolWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  toolChip: { borderRadius: 8, borderWidth: 1, borderColor: '#2c2c33', paddingHorizontal: 11, paddingVertical: 8, backgroundColor: '#17171c' },
  toolText: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 0.9, color: colors.textSecondary },
  pathRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4 },
  pathStep: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  pathText: { fontFamily: fonts.oswaldSemiBold, fontSize: 10.5, letterSpacing: 1, color: colors.textSecondary },
  pathArrow: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, color: colors.amber },
});
