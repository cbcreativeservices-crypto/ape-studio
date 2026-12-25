/**
 * EarTrainingLabScreen — the Ear Training Lab landing (spec §3): the module
 * list in the lab hub-home accordion style, with level/accuracy chips read
 * from ape:ear:v1. Modules land in waves; only what is built is listed.
 * All strings NEW COPY — owner review.
 */
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { colors, fonts } from '../../../theme/tokens';
import type { RootStackParamList } from '../../../navigation/types';
import { ModuleAccordionRow } from '../ModuleAccordionRow';
import { EAR_MODULES } from '../../../features/ear/modules/registry';
// Screen Guide (owner 2026-10-31): the ⓘ "this screen, explained" key. A
// CONCEPT lab under the chip rule (no live mic, no real-world measurement —
// every clip is rendered by the app), so AccuracyNote gave its spot to the ⓘ;
// the playback honesty it carried lives in EAR_HOME_GUIDE.teaches.
import { ScreenGuideHost } from '../../../features/lab/screenGuide';
import { EAR_END_GUIDE, EAR_HOME_GUIDE } from './earTrainingScreenGuides';
import {
  isEarProgressUnreadable, loadEarProgress, recentAccuracy, setEarSaveBlocked, type EarProgressState,
} from '../../../features/ear/earProgress';
import { ProgressUnreadableNote } from '../kit/ProgressUnreadableNote';
import { LabEndLink, LabEndScreen, useLabEndGuest } from '../kit/LabEndScreen';
import { LabHeader } from '../kit/LabNavBar';
import { safeGoBack } from '../../../lib/safeGoBack';
import { useBackWhileFocused } from '../../../lib/useBackWhileFocused';
import { earCreditedIds, earEndUnits, earModuleCredited, earModuleTried } from './earLabEnd';
import { useEntitlement } from '../../../features/commercial/EntitlementProvider';
// Tablet (owner 2026-09-29): a page of rows/cards - capped at the card column
// and centred instead of stretching rows 990 pt wide. No-op on a phone.
import { cardColumn } from '../../../theme/readingColumn';
import { useWideOnTablet } from '../../../theme/useIsTablet';
import { TabletGrid } from '../../../components/TabletGrid';
import { EAR_HUB_GROUPS, EAR_HUB_OPENING, EAR_START_ID, EAR_START_MARK, modulesInGroup } from './earHubGroups';

export function EarTrainingLabScreen() {
  const insets = useSafeAreaInsets();
  // Tablet (owner iPad report 2026-10-06): the module list takes the iPad's
  // width in two columns. Phone: unchanged (`wide` is null, TabletGrid a
  // Fragment).
  const wide = useWideOnTablet();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [openId, setOpenId] = useState<string | null>(null);
  const [progress, setProgress] = useState<EarProgressState | null>(null);
  // HOUSE GUEST RULE (bug hunt 2026-09-30 pass 2): a signed-out guest's
  // ladder is neither restored nor written (see earProgress).
  setEarSaveBlocked(useLabEndGuest());

  // ⛔ WAIT FOR `resolved` (bug pass 3, 2026-09-30; the kit/PagedLab fix):
  // before the tier is known the save-block flag reads false, so a signed-out
  // device's first read restored the previous account's ladders.
  const { resolved } = useEntitlement();
  useFocusEffect(
    useCallback(() => {
      if (!resolved) return;
      let alive = true;
      void loadEarProgress().then((s) => {
        if (alive) setProgress(s);
      });
      return () => {
        alive = false;
      };
    }, [resolved]),
  );

  const unreadable = !!progress && isEarProgressUnreadable(progress);
  /**
   * WHAT'S LEFT (emulator pass 2026-10-14; owner hard rule: every lab ends
   * with a "what's left" screen). The FINISH link at the foot of the list
   * swaps the shared LabEndScreen in for the list (the Cymatics / Meter hub
   * idiom). It uses the lab's EXISTING credit rule only (earLabEnd: mastered
   * ≥ REQUIRED_EAR_LEVEL); a module merely tried reads as practice.
   */
  const [ending, setEnding] = useState(false);
  // Android BACK on the end screen returns to the module list.
  const closeEnd = useCallback(() => {
    setEnding(false);
    return true;
  }, []);
  useBackWhileFocused(ending, closeEnd);
  const openModule = (id: string) => {
    setEnding(false);
    navigation.navigate('EarModule', { id: id as (typeof EAR_MODULES)[number]['id'] });
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + 10 }]}>
      <ScreenGuideHost regions={false} resetKey={ending ? 'end' : 'list'}>
      {/* The shared lab header (kit/LabNavBar, 2026-09-30): ‹ leaves the lab.
          The hub IS the menu — no strip here. */}
      <LabHeader
        title="EAR TRAINING LAB"
        subtitle="Hear a change · then see it measured"
        guide={ending ? EAR_END_GUIDE : EAR_HOME_GUIDE}
        guideTitle={ending ? 'WHAT’S LEFT' : undefined}
      />
      {ending ? (
        <LabEndScreen
          labId="ear-training"
          labTitle="Ear Training Lab"
          // UNREADABLE is not "not tried" (D51): no per-row state is claimed.
          units={unreadable || !progress ? EAR_MODULES.map((m) => ({ id: m.id, label: m.title })) : earEndUnits(EAR_MODULES, progress?.modules)}
          cleared={unreadable ? new Set<string>() : earCreditedIds(EAR_MODULES, progress?.modules)}
          unreadable={unreadable}
          mode="credit"
          noun="module"
          onJump={openModule}
          onPracticeAgain={() => openModule(EAR_MODULES[0].id)}
          onDone={() => safeGoBack(navigation)}
          bottomInset
        />
      ) : (
      <ScrollView contentContainerStyle={[styles.scroll, cardColumn, wide, { paddingBottom: insets.bottom + 24 }]}>
        {/* A plain picture and where to begin, not the analyzer paragraph
            (owner 2026-11-15: "build waves 1 thru 3", D62 ET-04). */}
        <Text style={styles.body}>{EAR_HUB_OPENING}</Text>
        <Text style={styles.noteLine}>
          🎧 We suggest headphones throughout. Each module says when you really need them.
        </Text>
        {/* Four labeled groups instead of one flat MODULES list, a START HERE
            mark on module 1, every module still open (D62 ET-02). */}
        {/* UNREADABLE is not "not started" (owner 2026-10-03, "do 2"): a
            ladder handed out because storage could not be read shows no
            levels, no accuracy and no ✓ — said here, before the rows. The
            modules stay open to practice. */}
        {unreadable ? <ProgressUnreadableNote /> : null}
        {EAR_HUB_GROUPS.map((g) => (
        <View key={g.title} style={styles.group}>
        <Text style={styles.sectionTitle}>{g.title}</Text>
        <TabletGrid minTile={360} maxCols={2} gap={8}>
        {modulesInGroup(EAR_MODULES, g.families).map((m) => {
          const p = unreadable ? undefined : progress?.modules[m.id];
          const acc = p ? recentAccuracy(p) : null;
          // Progress marks (emulator pass 2026-10-14): ✓ = the module already
          // counts (the lab's existing rule, earLabEnd); a tried module shows
          // its level + recent accuracy as practice.
          const stat = p && earModuleTried(p)
            ? `L${Math.min(p.level, m.levels)}${acc != null ? ` · ${Math.round(acc * 100)}%` : ''}${earModuleCredited(p) ? '' : ' · tried'}`
            : null;
          // START HERE rides on module 1 until it has been tried (ET-02).
          const start = m.id === EAR_START_ID && !stat ? `   ·  ${EAR_START_MARK}` : '';
          return (
            <ModuleAccordionRow
              key={m.id}
              num={m.num}
              name={stat ? `${m.title}   ·  ${stat}` : `${m.title}${start}`}
              blurb={`${m.blurb}\n${m.phones === 'required' ? '🎧 Headphones REQUIRED. ' : m.phones === 'recommended' ? '🎧 Headphones suggested. ' : ''}${m.playbackNote}`}
              expanded={openId === m.id}
              done={earModuleCredited(p)}
              onToggle={() => setOpenId(openId === m.id ? null : m.id)}
              onOpen={() => navigation.navigate('EarModule', { id: m.id })}
            />
          );
        })}
        </TabletGrid>
        </View>
        ))}
        <Text style={styles.coming}>
          All fourteen modules are open to you. If a sound uses an emulated processor or background music made by the
          app, the text tells you.
        </Text>
        {/* Only once the ladder has been read (toddler P1 2026-12-01): opened while loading, every
            credited module was listed as still to do. */}
        {progress ? <LabEndLink onPress={() => setEnding(true)} /> : null}
      </ScrollView>
      )}
      </ScreenGuideHost>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.screenBg },
  // header / back / title / subtitle now live in kit/LabNavBar's LabHeader.
  scroll: { paddingHorizontal: 16, gap: 10 },
  body: { color: colors.textSub, fontFamily: fonts.barlowRegular, fontSize: 13.5, lineHeight: 19 },
  noteLine: { color: colors.textMuted, fontFamily: fonts.barlowRegular, fontSize: 12.5 },
  sectionTitle: { color: colors.amberLabel, fontFamily: fonts.oswaldMedium, fontSize: 12, letterSpacing: 2, marginTop: 8 },
  group: { gap: 10 },
  coming: { color: colors.textMuted, fontFamily: fonts.barlowRegular, fontSize: 12, lineHeight: 17, marginTop: 8 },
});
