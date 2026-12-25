/**
 * CymaticsHomeScreen — the Cymatics Lab's own home (spec §3 IA; Digital Lab
 * idiom). A LIVE hero — the illustrated plate with sand settling onto its
 * first figure — then a numbered three-step path, the eight modules, and the
 * studios below them under STUDIOS, FREE PLAY (owner 2026-11-15, D62 CY-01,
 * CY-02, CY-04: the words live in homePath.ts).
 */
import { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LabHeader } from '../kit/LabNavBar';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { colors, fonts } from '../../../theme/tokens';
import { GuidedLessonSheet, getLabLesson } from '../../../features/lab/guidedLessons';
import { ScreenGuideHost } from '../../../features/lab/screenGuide';
import { CYMATICS_END_GUIDE, CYMATICS_HOME_GUIDE } from './cymaticsScreenGuides';
import type { RootStackParamList } from '../../../navigation/types';
import { ModuleAccordionRow } from '../ModuleAccordionRow';
import { DEFAULT_PLATE, effectiveQ, plateModes, plateRefQ, readResonance, sampleField } from '../../../features/cymatics/plateModes';
import { CYMATICS_MODULES, PLANNED_AREAS, type CymaticsModuleId } from './modules/registry';
import { useCymaticsEnd } from './useCymaticsEnd';
import { requireVizPlate, skiaAvailable } from './skiaGate';
import { goToCymatics } from './goToCymatics';
import { useLabVisits, useLabVisitsUnreadable } from '../../../features/lab/labVisits';
import { LabEndLink, LabEndScreen } from '../kit/LabEndScreen';
// Tablet (owner 2026-09-29): a page of rows/cards - capped at the card column
// and centred instead of stretching rows 990 pt wide. No-op on a phone.
import { cardColumn } from '../../../theme/readingColumn';
import { useWideOnTablet } from '../../../theme/useIsTablet';
import { TabletGrid } from '../../../components/TabletGrid';
import { safeGoBack } from '../../../lib/safeGoBack';
import { LabUnderstandingBlock } from '../../../components/LabUnderstandingBlock';
import { EXPERIMENTS, experimentRoute } from '../../../features/cymatics/presets';
import { useDecorativeMotion } from '../../../features/settings/decorativeMotion';
import { HOME_HERO_NOTE, HOME_PATH, HOME_PATH_HEAD, HOME_STUDIOS, STUDIOS_HEADING, type HomeStudio } from './homePath';

const HERO_N = 48;

/** Each studio keeps its own color (it was four inline styles). */
const STUDIO_LOOK: Record<HomeStudio['route'], { box?: object; text?: object }> = {
  CymaticsPlateStudio: {},
  CymaticsLiquidStudio: { box: { borderColor: 'rgba(127,212,255,.7)', backgroundColor: '#0a1520' }, text: { color: '#7fd4ff' } },
  CymaticsMembraneStudio: { box: { borderColor: 'rgba(226,196,138,.7)', backgroundColor: '#17130b' }, text: { color: '#e2c48a' } },
  CymaticsGallery: { box: { borderColor: 'rgba(196,162,255,.7)', backgroundColor: '#120f1c' }, text: { color: colors.programPurple } },
};

function HeroPlate({ width }: { width: number }) {
  const viz = skiaAvailable ? requireVizPlate() : null;
  // RUN ONLY WHEN THE HOME IS ACTUALLY IN FRONT (design pass, 2026-09-17).
  //
  // `running` was a literal `true`, so this 2,200-particle physics simulation
  // kept stepping every frame while the learner was two screens deep in a
  // studio — which is where they spend most of their time in this lab. Every
  // module already does this (CymaticsModuleScreen passes `focused`); the home,
  // the heaviest surface of the lot, was the one that did not.
  //
  // It is also the lab's only Low-Light concern: this is the one thing in
  // cymatics that starts moving before the learner asks for anything.
  const focused = useIsFocused();
  // Decorative: it moves before the learner asks for anything, so it obeys
  // Reduce animations / Low-Light (owner ruling 2026-12-02, labsSound [LEAD]).
  const decorative = useDecorativeMotion();
  // The classic square aluminum plate parked on its second excitable mode.
  const spec = DEFAULT_PLATE;
  const { grid, strength, near } = useMemo(() => {
    const modes = plateModes(spec, 12);
    const Q = effectiveQ(spec.material, spec.damping);
    const ex = modes.filter((m) => m.drive > 0.05);
    const f = ex[1]?.hz ?? ex[0]?.hz ?? 300;
    // RESPONSE against the studio's fixed reference (plateRefQ; checker Y5); NEAR forms the figure.
    const r = readResonance(f, modes, Q, plateRefQ(spec.material));
    return { grid: sampleField(spec, modes, f, Q, HERO_N), strength: r.strength, near: r.near };
  }, [spec]);
  if (!viz) {
    return (
      <View style={[styles.heroFallback, { width, height: Math.round(width * 0.62) }]}>
        {/* No "update the app" line for a learner (owner 2026-11-15, D62 SH-37). */}
        <Text style={styles.heroFallbackText}>The live plate can’t be drawn on this device.</Text>
      </View>
    );
  }
  return (
    <viz.PlateView
      width={width}
      height={Math.round(width * 0.62)}
      spec={spec}
      grid={grid}
      N={HERO_N}
      strength={strength}
      near={near}
      amplitude={0.8}
      view="particles"
      running={focused && decorative}
      slowMo={false}
      particleCount={2200}
      particleSize={0.4}
      friction={0.4}
      resetToken={0}
      sectionY={0.5}
      dragTarget={null}
    />
  );
}

export function CymaticsHomeScreen() {
  const insets = useSafeAreaInsets();
  // Tablet (owner iPad report 2026-10-06): the module list takes the iPad's
  // width in two columns. Phone: unchanged (`wide` is null, TabletGrid a
  // Fragment).
  const wide = useWideOnTablet();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [lessonOpen, setLessonOpen] = useState(false);
  const [openId, setOpenId] = useState<CymaticsModuleId | null>(null);
  const [width, setWidth] = useState(0);
  // One screen per tap (bug pass 3 2026-09-30): the four studio buttons sit
  // stacked, and two tapped together each pushed a studio — two live studios
  // stacked, each with its own drive voice. A second open inside 600 ms of
  // the first is ignored (the Ear Lab / Start Here idiom).
  const lastOpenAt = useRef(0);
  const go = (name: string, params: object) => {
    const now = Date.now();
    if (now - lastOpenAt.current < 600) return;
    lastOpenAt.current = now;
    goToCymatics(navigation, name, params);
  };
  /**
   * WHAT'S LEFT (owner 2026-10-02, "favor consistency"): the Meter hub's
   * SEE WHAT'S LEFT link, the same way — it swaps LabEndScreen in for the
   * home. Same source as CymaticsModuleScreen's FINISH: modules VISITED,
   * shown in "progress" mode (this lab banks no per-module credit). The
   * hero plate unmounts while the end screen shows.
   */
  const [ending, setEnding] = useState(false);
  const visited = useLabVisits('cymatics');
  // The hub's rows carry no ticks; only WHAT'S LEFT shows progress — and
  // says so when the visits could not be read (owner 2026-10-03, "do 2").
  const visitsUnreadable = useLabVisitsUnreadable();
  // The check row + the check on the what's-left screen (useCymaticsEnd).
  const end = useCymaticsEnd(visited, visitsUnreadable);
  const open = (id: CymaticsModuleId) => {
    setEnding(false);
    go('CymaticsModule', { id });
  };
  // Step 3 of the path: experiment 1 in its studio, the same as module 8's
  // START THE SERIES (the studio's EXPERIMENT › carries on from there).
  const startSeries = () => {
    const r = experimentRoute(EXPERIMENTS[0]);
    go(r.route, r.params);
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + 10 }]}>
      {/* Screen Guide (owner 2026-10-31): the overlay renders as this root's
          last child. No Rack Unit on the home, so regions are off. */}
      <ScreenGuideHost regions={false} resetKey={ending ? 'end' : 'home'}>
      {/* The shared lab header (kit/LabNavBar): ‹ LEAVES THE LAB, the same in every lab.
          The ⓘ explains this home (or the what's-left screen). Cymatics is a
          CONCEPT lab — every pattern is a labelled simulation, no live mic and
          no real-world measurement — so the accuracy chip is not shown (owner
          rule 2026-10-31) and the ⓘ takes its spot. */}
      <LabHeader
        title="CYMATICS LAB: SOUND MADE VISIBLE"
        subtitle="Chladni plates, liquids, membranes, resonance, frequency and harmonic relationships."
        guide={ending ? CYMATICS_END_GUIDE : CYMATICS_HOME_GUIDE}
        guideTitle={ending ? 'WHAT’S LEFT' : undefined}
      />
      {ending ? (
        <LabEndScreen
          labId="cymatics"
          labTitle="Cymatics Lab: Sound Made Visible"
          units={end.units}
          cleared={end.cleared}
          unreadable={end.unreadable}
          mode="progress"
          completeTitle="ALL MODULES DONE"
          shownHereId={end.shownHereId}
          extra={end.extra}
          howItCounts={end.howItCounts}
          onJump={(id) => { if (id !== end.shownHereId) open(CYMATICS_MODULES.find((m) => m.id === id)?.id ?? CYMATICS_MODULES[0].id); }}
          onPracticeAgain={() => open(CYMATICS_MODULES[0].id)}
          onDone={() => safeGoBack(navigation)}
          bottomInset
        />
      ) : (
      <ScrollView contentContainerStyle={[styles.scroll, cardColumn, wide, { paddingBottom: 32 + insets.bottom }]}>
        <View style={styles.hero} onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}>
          {width > 0 ? <HeroPlate width={width} /> : null}
          {/* A plain one-line note, not an all-caps badge (owner 2026-11-15, D62 CY-04). */}
          <Text style={styles.heroNote}>{HOME_HERO_NOTE}</Text>
        </View>
        {/* ── ONE RECOMMENDED PATH, NUMBERED (owner 2026-11-15: "build waves 1
            thru 3", D62 CY-01 + CY-04, built once) ──────────────────────────
            The home used to offer four studio buttons ABOVE the eight
            modules, so a beginner opened an instrument before any framing,
            and the seventeen-experiment series hid inside module 8. Now the
            question and three numbered steps, each opening its own place;
            step 3 is START THE SERIES's own spot on the home. The START HERE
            row and the paragraph hook these replace are gone. */}
        <View style={styles.path}>
          <Text style={styles.pathHead}>{HOME_PATH_HEAD}</Text>
          {HOME_PATH.map((step, i) => (
            <Pressable
              key={step.label}
              style={styles.pathRow}
              onPress={() => ('series' in step.open ? startSeries() : open(step.open.module))}
              accessibilityRole="button"
              accessibilityLabel={`Step ${i + 1}: ${step.label}`}
            >
              <Text style={styles.pathNum}>{i + 1}</Text>
              <Text style={styles.pathLabel}>{step.label} ›</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.sectionTitle}>LEARN &amp; EXPERIMENT</Text>
        <TabletGrid minTile={360} maxCols={2} gap={8}>
        {CYMATICS_MODULES.map((m, i) => (
          <ModuleAccordionRow key={m.id} num={i + 1} name={m.title} blurb={m.blurb} expanded={openId === m.id} onToggle={() => setOpenId(openId === m.id ? null : m.id)} onOpen={() => open(m.id)} />
        ))}
        </TabletGrid>
        {/* Certificate credit (owner 2026-10-13): the check renders only once
            questions are authored for this lab (trainingLabKeys UNDERSTANDING_LAB_IDS). */}
        <LabUnderstandingBlock labId="cymatics" labTitle="Cymatics Lab" />
        <LabEndLink label="SEE WHAT’S LEFT ›" onPress={() => setEnding(true)} />

        {/* The studios: free play, BELOW the modules (D62 CY-01), each saying
            which modules it belongs to (D62 CY-02). One screen per tap: the
            600 ms guard in `go` still applies. */}
        <Text style={styles.sectionTitle}>{STUDIOS_HEADING}</Text>
        {HOME_STUDIOS.map((st) => (
          <Pressable key={st.route} style={[styles.studioBtn, STUDIO_LOOK[st.route].box]} onPress={() => go(st.route, {})} accessibilityRole="button" accessibilityLabel={st.a11y}>
            <Text style={[styles.studioBtnText, STUDIO_LOOK[st.route].text]}>{st.title}</Text>
            <Text style={styles.studioBtnSub}>{st.sub}</Text>
          </Pressable>
        ))}

        {PLANNED_AREAS.length > 0 ? <Text style={styles.sectionTitle}>PLANNED AREAS</Text> : null}
        {PLANNED_AREAS.map((p) => (
          <View key={p.title} style={styles.planned}>
            <Text style={styles.plannedTitle}>{p.title}</Text>
            <Text style={styles.plannedBlurb}>{p.blurb}</Text>
            <Text style={styles.plannedNote}>Planned area — not open yet.</Text>
          </View>
        ))}

        <Pressable style={styles.lessonRow} onPress={() => setLessonOpen(true)} accessibilityRole="button" accessibilityLabel="Open the guided lesson">
          <Text style={styles.lessonRowText}>ⓘ GUIDED LESSON — the whole lab explained in one place</Text>
        </Pressable>
      </ScrollView>
      )}
      <GuidedLessonSheet visible={lessonOpen} lesson={getLabLesson('cymatics')} onClose={() => setLessonOpen(false)} />
      </ScreenGuideHost>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.screenBg },
  scroll: { padding: 16, paddingTop: 8, paddingBottom: 32, gap: 12 },
  hero: { borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: '#2a2a32', backgroundColor: '#0b0b10' },
  // In flow UNDER the plate (art grading 2026-10-16), now one plain sentence.
  heroNote: { paddingHorizontal: 10, paddingVertical: 8, fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17, color: 'rgba(255,255,255,0.62)' },
  path: { borderRadius: 10, borderWidth: 1.5, borderColor: 'rgba(255,198,77,.7)', backgroundColor: 'rgba(255,198,77,.10)', paddingHorizontal: 12, paddingVertical: 8 },
  pathHead: { fontFamily: fonts.barlowMedium, fontSize: 15, lineHeight: 21, color: colors.textPrimary, paddingVertical: 4 },
  pathRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  pathNum: { width: 24, height: 24, borderRadius: 12, textAlign: 'center', lineHeight: 24, fontFamily: fonts.oswaldSemiBold, fontSize: 13, color: '#1a1409', backgroundColor: colors.amber, overflow: 'hidden' },
  pathLabel: { flex: 1, fontFamily: fonts.oswaldSemiBold, fontSize: 14, letterSpacing: 0.6, color: colors.amber },
  heroFallback: { alignItems: 'center', justifyContent: 'center' },
  heroFallbackText: { fontFamily: fonts.barlowRegular, fontSize: 13, color: colors.textSub },
  studioBtn: { borderRadius: 12, borderWidth: 1.5, borderColor: 'rgba(255,198,77,.75)', backgroundColor: '#1a1409', paddingVertical: 14, paddingHorizontal: 16, gap: 3 },
  studioBtnText: { fontFamily: fonts.oswaldSemiBold, fontSize: 15, letterSpacing: 1.2, color: colors.amber },
  studioBtnSub: { fontFamily: fonts.barlowRegular, fontSize: 12.5, color: colors.textSub },
  sectionTitle: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.6, color: colors.amber, marginTop: 8 },
  planned: { borderRadius: 10, borderWidth: 1, borderColor: '#1f1f26', backgroundColor: '#0e0e12', padding: 12, gap: 3, opacity: 0.55 },
  plannedTitle: { fontFamily: fonts.oswaldMedium, fontSize: 15, color: colors.textPrimary },
  plannedBlurb: { fontFamily: fonts.barlowRegular, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  plannedNote: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.2, color: colors.textSub, marginTop: 2 },
  lessonRow: { marginTop: 10, borderRadius: 10, borderWidth: 1, borderColor: '#232329', paddingVertical: 12, paddingHorizontal: 14 },
  lessonRowText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.2, color: colors.textSecondary },
});
