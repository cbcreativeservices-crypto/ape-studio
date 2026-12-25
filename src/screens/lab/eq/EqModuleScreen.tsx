/**
 * EqModuleScreen — routes one EQ Lab module id to its component (Digital Lab
 * host idiom). ScrollLockProvider wraps the ScrollView so DragSliders inside
 * modules win their horizontal drags over the vertical scroll (owner
 * 2026-07-30 drag-vs-scroll rule — the sliders grab the lock via context).
 * No GuidedLessonSheet yet — the 'eq' lesson belongs to the audible Equalizer
 * effect lab; this lab gets its own entry when the content registry grows one.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useIsFocused, useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../../theme/tokens';
import { AccuracyNote } from '../../../components/AccuracyNote';
import { ScreenGuideHost } from '../../../features/lab/screenGuide';
import { EQ_END_GUIDE, EQ_SCREEN_GUIDES } from './eqScreenGuides';
import type { RootStackParamList } from '../../../navigation/types';
import { ScrollLockProvider } from '../LabShell';
import { markLabVisit, useLabVisits, useLabVisitsUnreadable } from '../../../features/lab/labVisits';
import { LabEndScreen, useLabEndGuest } from '../kit/LabEndScreen';
import { useEntitlement } from '../../../features/commercial/EntitlementProvider';
import { LabHeader, LabNavBar, LabNavProvider, LabNextButton, useLabNav } from '../kit/LabNavBar';
import { GlossaryLinkProvider } from '../../../features/glossary/glossaryLink';
import { EQ_MODULES, type EqModuleComponentProps, type EqModuleId } from './modules/registry';
import { SeeingFrequencyModule } from './modules/SeeingFrequency';
import { WhyEqModule } from './modules/WhyEq';
import { CameraAnalogyModule } from './modules/CameraAnalogy';
import { ParametricControlsModule } from './modules/ParametricControls';
import { QBandwidthModule } from './modules/QBandwidth';
import { FilterShapesModule } from './modules/FilterShapes';
import { FilterSlopesModule } from './modules/FilterSlopes';
import { GraphicVsParametricModule } from './modules/GraphicVsParametric';
import { GraphicTruthModule } from './modules/GraphicTruth';
import { MultiBandModule } from './modules/MultiBand';
import { LiveSpectrumEqModule } from './modules/LiveSpectrumEq';
import { FindFrequencyModule } from './modules/FindFrequency';
import { MatchCurveModule } from './modules/MatchCurve';
import { FixSignalModule } from './modules/FixSignal';
import { EqChallengesModule } from './modules/EqChallenges';
// Tablet (owner 2026-09-29): a reading surface - capped at the reading column
// and centred instead of running 990 pt wide. No-op on a phone.
import { readingColumn } from '../../../theme/readingColumn';
import { safeGoBack } from '../../../lib/safeGoBack';
import { LabUnderstandingBlock } from '../../../components/LabUnderstandingBlock';
import { useLabClearedUnits, useLabCompletionUnreadable } from '../../../features/lab/labCompletion';
import { UNDERSTANDING_UNIT, understandingFor } from '../../../features/lab/understanding';
import { EQ_END_HOW_IT_COUNTS, eqEndCleared, eqEndUnits } from './eqEnd';

/** Rack-mode modules (APE_LAB_UX_PROPOSAL 2026-08-23) render the RackUnit
 *  frame THEMSELVES — pinned stage + dock with their own scroll well — so the
 *  host must give them the full height and NOT wrap them in a ScrollView. */
const RACK_MODULES = new Set<EqModuleId>([
  'liveEq',
  'spectrum',
  'parametric',
  'qband',
  'shapes',
  'slopes',
  'gvp',
  'graphic',
  'multiband',
  'findFreq',
  'matchCurve',
  'fixSignal',
  // camera joined the rack 2026-10-10 (owner rule: every lab control lives in
  // the bottom dock — its two panels are held to their shape in the L glass).
  'camera',
  // Kept classic (each carries a dated in-file note): whyEq (beginner chip
  // co-visibility), challenges (no continuous teaching parameter).
]);

/** The modules that read the LIVE phone microphone (useDspEngine) and draw
 *  real dBFS levels — the only EQ Lab screens that keep the accuracy chip
 *  (owner rule 2026-10-31: the chip stays on live-microphone tools). Every
 *  other module is a designed (analytic) response or a synthetic trainer
 *  spectrum, so the ⓘ takes the chip's spot there. */
const MIC_MODULES = new Set<EqModuleId>(['spectrum', 'liveEq']);

const COMPONENTS: Record<EqModuleId, (p: EqModuleComponentProps) => React.JSX.Element> = {
  spectrum: SeeingFrequencyModule,
  whyEq: WhyEqModule,
  camera: CameraAnalogyModule,
  parametric: ParametricControlsModule,
  qband: QBandwidthModule,
  shapes: FilterShapesModule,
  slopes: FilterSlopesModule,
  gvp: GraphicVsParametricModule,
  graphic: GraphicTruthModule,
  multiband: MultiBandModule,
  liveEq: LiveSpectrumEqModule,
  findFreq: FindFrequencyModule,
  matchCurve: MatchCurveModule,
  fixSignal: FixSignalModule,
  challenges: EqChallengesModule,
};

export function EqModuleScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const route = useRoute<RouteProp<RootStackParamList, 'EqModule'>>();
  const focused = useIsFocused();
  const meta = EQ_MODULES.find((m) => m.id === route.params.id) ?? EQ_MODULES[0];
  const Comp = COMPONENTS[meta.id];
  const [width, setWidth] = useState(0);
  // Modules lock the ScrollView during horizontal drags (DragSlider grabs the
  // lock from context — owner 2026-07-30 drag-vs-scroll rule).
  const [scrollLocked, setScrollLocked] = useState(false);
  // Module navigation is the SHARED strip (kit/LabNavBar, owner 2026-09-30).
  // The hook owns the 400 ms double-tap lock (bug hunt 2026-09-30: a double-tap
  // on NEXT at the second-last module used to skip the last one) and calls the
  // host's go / finish / unEnd; the host keeps the in-place param swap.
  const idx = EQ_MODULES.findIndex((m) => m.id === meta.id);
  const last = EQ_MODULES.length - 1;
  // THE LAST MODULE ENDS ON THE WHAT'S-LEFT SCREEN (owner 2026-09-29: "every
  // lab ends with a 'what's left' screen"). FINISH swaps LabEndScreen in for
  // the module: what is still to do (jump links), PRACTISE AGAIN from module 1
  // (clears nothing), DONE back to the lab home.
  const [ending, setEnding] = useState(false);
  // A drag's scroll lock is released by its own release/terminate — which
  // never arrives when the module unmounts mid-drag (a second finger on
  // NEXT / FINISH). Free it on every module or end-screen change, or the
  // next reading page cannot scroll (bug pass 2026-10-01).
  useEffect(() => setScrollLocked(false), [meta.id, ending]);
  const goToModule = (i: number) => {
    if (i < 0 || i > last) return;
    setEnding(false);
    (navigation as { setParams: (p: { id: EqModuleId }) => void }).setParams({ id: EQ_MODULES[i].id });
  };
  // This lab banks no credit and kept no record, so it remembers which
  // modules were DONE (labVisits — progress, never credit; since phase 3 a
  // module is marked when its own goal is met, see onDone below). Guests: this
  // session only (house guest rule, owner 2026-08-12).
  const guest = useLabEndGuest();
  const { resolved } = useEntitlement();
  const visited = useLabVisits('eq');
  // A failed read of the visits is said, never shown as all left (owner 2026-10-03, "do 2").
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
  // Wait for `resolved` (the Room Design rule): before it a guest reads as a
  // member, so a guest's first module was SAVED to the device (night pass 2,
  // 2026-10-01). The effect re-runs when the tier lands.
  //
  // WORK DONE (phase 3, owner's decision 1, 2026-11-14: "Done = work done"): a
  // module counts when its own goal or check is met — the module calls onDone —
  // never on opening. Modules already counted stay counted (credit is never
  // removed; labVisits is only added to).
  const [doneId, setDoneId] = useState<EqModuleId | null>(null);
  const onDone = useCallback(() => setDoneId(meta.id), [meta.id]);
  useEffect(() => {
    if (doneId && resolved) markLabVisit('eq', doneId, { persist: !guest });
  }, [doneId, resolved, guest]);
  const nav = useLabNav({
    units: EQ_MODULES.map((m) => ({ id: m.id, title: m.title, done: visited.has(m.id) })),
    index: idx,
    ending,
    go: goToModule,
    finish: () => setEnding(true),
    unEnd: () => setEnding(false),
    reset: { label: 'START OVER (PRACTICE)', run: () => goToModule(0) },
  });
  const endScreen = ending ? (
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
      onJump={(id) => { if (id !== UNDERSTANDING_UNIT) goToModule(EQ_MODULES.findIndex((m) => m.id === id)); }}
      onPracticeAgain={() => goToModule(0)}
      onDone={() => safeGoBack(navigation)}
      bottomInset
      extra={<LabUnderstandingBlock labId="eq" labTitle="EQ Lab" />}
    />
  ) : null;

  return (
    <LabNavProvider value={nav}>
    <View style={[styles.root, { paddingTop: insets.top + 10 }]}>
      {/* Screen Guide (owner 2026-10-31): the overlay renders as this root's
          last child, its steps placed away from the display / dock they
          explain — measured from the module's Rack Unit, so regions are on
          only for rack modules (the classic Why We Use EQ and EQ Challenges
          pages and the what's-left screen have none). A module change closes
          an open guide. */}
      <ScreenGuideHost resetKey={ending ? 'end' : meta.id} regions={RACK_MODULES.has(meta.id) && !ending}>
      {/* The shared header: ‹ LEAVES THE LAB (kit/LabNavBar). The ⓘ explains
          THIS module's screen (or the what's-left screen). The accuracy chip
          stays, beside the ⓘ, only on the live-microphone modules. */}
      <LabHeader
        title={meta.title.toUpperCase()}
        subtitle="EQ Lab"
        right={MIC_MODULES.has(meta.id) && !ending ? <AccuracyNote compact detail="This lab can use your phone’s UNCALIBRATED microphone. Compare its levels with each other, for learning; do not take them as true levels. For accurate levels use a calibrated SPL meter or measurement mic." /> : undefined}
        guide={ending ? EQ_END_GUIDE : EQ_SCREEN_GUIDES[meta.id]}
        guideTitle={ending ? 'WHAT’S LEFT' : undefined}
      />
      {/* Module nav appears once there's more than one live module. */}
      {EQ_MODULES.length > 1 && <LabNavBar nav={nav} />}
      <GlossaryLinkProvider>
        {endScreen ?? (
          <ScrollLockProvider value={setScrollLocked}>
            {RACK_MODULES.has(meta.id) ? (
              // Rack module: full height, no host ScrollView — the module's own
              // RackUnit pins stage + dock and owns the scroll well.
              <View style={styles.rackFill} onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width) - 26)}>
                {width > 0 ? <Comp width={width} focused={focused} onDone={onDone} /> : null}
              </View>
            ) : (
              <ScrollView
                contentContainerStyle={[styles.scroll, readingColumn, { paddingBottom: 30 + insets.bottom }]}
                keyboardShouldPersistTaps="handled"
                scrollEnabled={!scrollLocked}
              >
                <View onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width) - 26)}>
                  {width > 0 ? <Comp width={width} focused={focused} onDone={onDone} /> : null}
                </View>
                {/* The in-flow NEXT at the end of the reading (a rack well gets it from RackUnit). */}
                <LabNextButton />
              </ScrollView>
            )}
          </ScrollLockProvider>
        )}
      </GlossaryLinkProvider>
      </ScreenGuideHost>
    </View>
    </LabNavProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.screenBg },
  scroll: { padding: 16, paddingBottom: 30, gap: 12 },
  rackFill: { flex: 1 },
});
