/**
 * CalcLabScreen — the Audio Calculator Laboratory landing (owner spec
 * 2026-07-29). ONE unified lab: 25 launch workspaces grouped by section, the
 * Calculation Chain banner, and the post-launch tiers listed honestly as
 * IN DEVELOPMENT ("coming soon") — never presented as available.
 */
import { useCallback, useEffect, useState } from 'react';
import { ImageBackground, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useBackWhileFocused } from '../../../lib/useBackWhileFocused';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { colors, fonts } from '../../../theme/tokens';
import { cardColumn } from '../../../theme/readingColumn';
import { useIsTablet, useWideOnTablet } from '../../../theme/useIsTablet';
import { AccuracyNote } from '../../../components/AccuracyNote';
import { afterDialogCloses, confirmDialog, notify } from '../../../lib/confirm';
import type { RootStackParamList } from '../../../navigation/types';
import { COMING_SOON, SECTION_META, WORKSPACES } from './registry';
import { setChainValue, useChainValue } from './chainStore';
import { workflowStore } from './workflowStore';
import { pickRecentWorkflow } from './workflowCatalog';
import { useCalcSectionOpen } from './calcPrefs';
import type { Workflow } from './workflowModel';
import { useEntitlement } from '../../../features/commercial/EntitlementProvider';
import { useTier } from '../../../features/commercial/useTier';
import { CALC_WEEKLY_LIMIT } from '../../../features/lab/calcUsage';
import { GlassPanel, GlassTile } from '../../tools/GlassTile';
import { calcTileArt } from '../labTileArt';
import type { CalcSectionId } from './calcTypes';
import { safeGoBack } from '../../../lib/safeGoBack';
import { HomeOrBackKey } from '../../../components/nav/HomeOrBackKey';
import { ScreenCircleMenu, goHome } from '../../../components/nav/CircleMenu';
import { PlaceArt } from '../../../components/nav/CircleMenuPanel';
import { menuClearance } from '../../../components/nav/circleMenuPlaces';
// Screen Guide (2026-10-31): the header ⓘ "this screen, explained". The ✓
// VERIFIED chip stays (calculators keep AccuracyNote variant "calc").
import { ScreenGuideHintAnchor, ScreenGuideHost, ScreenGuideKey } from '../../../features/lab/screenGuide';
import { CALC_SCREEN_GUIDES } from './calcScreenGuides';
import { CALC_START_JOBS, CALC_START_TITLE, calcBrowseTitle, type CalcStartJob } from './startJobs';

/** Every calculator (each function = one calculator): the 166 the app quotes. */
const CALC_TOTAL = WORKSPACES.reduce((n, w) => n + w.functions.length, 0);

const BG_CALC = require('../../../../assets/lab-backgrounds/calc-lab.webp');

export function CalcLabScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const chain = useChainValue();
  // Warm the calculators' section open/closed preference while the learner is
  // still on the hub (perf hunt 2026-10-03): the first calculator they open
  // then paints its WHY / EXAMPLE / MISTAKES sections already in the state
  // they left them, instead of all-open and snapping shut a moment later.
  useCalcSectionOpen();
  // Tablet (owner 2026-09-29): three calculator plates a row in the centred
  // card column instead of two ~490 pt plates. Phones keep two.
  const tablet = useIsTablet();
  // Tablet (owner iPad report 2026-10-06): the plates take the iPad's width —
  // three a row, four once the window is landscape-wide. Phone: unchanged.
  const wide = useWideOnTablet();
  const { width: winW } = useWindowDimensions();
  const tabletTile = winW >= 1100 ? styles.tileFrameTabletWide : styles.tileFrameTablet;
  // The popup that holds those tiles is capped at 720 pt (popCardTablet) — the
  // same box in iPad portrait and landscape — so four 24 % tiles in it were
  // ~163 pt against portrait's ~218 pt and the names/taglines (2 lines) were
  // cut to "…" in landscape only (toddler pass 2, 2026-10-24). The popup
  // widens exactly when the tiles go four across.
  const popWide = winW >= 1100;
  const { isMember, resolved, tierKnown, tierReadFailed } = useEntitlement();

  // ALL workflows are ACADEMY-ONLY (owner 2026-08-13): running a guided
  // multi-step sequence, using templates, AND building your own. Individual
  // calculators stay open to everyone.
  // `!resolved` counts as allowed (entitlement roll-out 2026-09-11): the
  // provider boots at 'anonymous', so a member who opened a workflow before the
  // server read landed got the "Workflows are part of Academy membership" sell for the
  // membership they already hold.
  const workflowsAllowed = !resolved || isMember;
  // A signed-in learner whose membership read FAILED (no remembered tier)
  // reads 'guest' on the resolved-based tier (hunt 4, 2026-10-03): they were
  // sold the membership they may already hold. Still no workflow (the labs'
  // failed-read rule), but the honest words — never the upsell — as the
  // tools' SAVE gate says it (owner ruling 2026-10-03).
  const tier = useTier();
  const tierUnconfirmed = tier === 'guest' && !tierKnown;
  const gateWorkflow = (proceed: () => void) => {
    if (workflowsAllowed) return proceed();
    if (tierUnconfirmed) {
      notify(
        tierReadFailed ? 'Membership not confirmed' : 'One moment',
        tierReadFailed
          ? 'Couldn’t confirm your membership on this device. Check your connection and reopen the app.'
          : 'Still checking your account. Try again in a moment.',
      );
      return;
    }
    // confirmDialog, not Alert.alert: RN-web's Alert is a no-op, so this gate
    // was a silent tap on the web preview (B-018/B-062).
    // "with or without an account" (owner 2026-11-23: "in the calculator the
    // guest user does get an allowance per week of use"); workflows stay
    // Academy-only.
    confirmDialog(
      'Workflows are part of Academy membership',
      `Calculator workflows — running a guided multi-step sequence, using templates, or building your own — are part of Academy membership. Every individual calculator stays open: free use includes ${CALC_WEEKLY_LIMIT} calculations a week, with or without an account, and membership removes the limit.`,
      'See membership',
      afterDialogCloses(() => (navigation as any).navigate('Paywall')),
      { cancelText: 'Not now' },
    );
  };
  const onNewWorkflow = () => gateWorkflow(() => navigation.navigate('CalcWorkflowEdit', {}));
  // CA-04: a member runs the job's whole guided workflow; anyone else opens
  // its first calculator (calculators are open to everyone), never an upsell.
  // An unconfirmed tier gets the gate's honest "one moment" words.
  const runJob = (j: CalcStartJob) => {
    if (workflowsAllowed) navigation.navigate('CalcWorkflowRun', { id: j.templateId });
    else if (tierUnconfirmed) gateWorkflow(() => {});
    else navigation.navigate('CalcWorkspace', { id: j.firstWorkspaceId, fn: j.firstFnKey });
  };

  // Collapsible sections (owner 2026-08-09): workflows + description. The
  // calculator categories are a container grid + popup (owner 2026-09-30).
  const [wfOpen, setWfOpen] = useState(false); // default collapsed (owner 2026-08-09)
  // Folded by default since CA-04 (owner 2026-11-15: "build waves 1 thru 3"):
  // the start-here block above the tiles takes its room.
  const [descOpen, setDescOpen] = useState(false);
  // The category whose calculators are showing in the centred popup.
  const [openSec, setOpenSec] = useState<CalcSectionId | null>(null);
  const openMeta = openSec ? SECTION_META.find((m) => m.id === openSec) ?? null : null;
  const openItems = openSec ? WORKSPACES.filter((w) => w.section === openSec) : [];
  // Android BACK closes the popup before it leaves the lab — only while this
  // screen is focused (pattern hunt P13, 2026-10-02): the Paywall or a
  // workspace pushed over an open popup gets its own BACK.
  const closeSecOnBack = useCallback(() => {
    setOpenSec(null);
    return true;
  }, []);
  useBackWhileFocused(!!openSec, closeSecOnBack);

  // Most-recent saved workflow (owner spec 2026-08-06) — quick jump on the home.
  const [recent, setRecent] = useState<Workflow | null>(null);
  const loadRecent = useCallback(() => {
    void (async () => {
      const [ids, list] = await Promise.all([workflowStore.getRecents(), workflowStore.listWorkflows()]);
      // Templates count too (rulings fix 2026-12-02): the runner records them.
      setRecent(pickRecentWorkflow(ids, list));
    })();
  }, []);
  useEffect(() => {
    const unsub = navigation.addListener('focus', loadRecent);
    loadRecent();
    return unsub;
  }, [navigation, loadRecent]);

  return (
    <ImageBackground source={BG_CALC} style={[styles.root, { paddingTop: insets.top + 10 }]} imageStyle={styles.bgImage}
      // resizeMode as a PROP (owner 2026-09-29, tablet pass): react-native-web
      // ignores it inside imageStyle, so the art sat as a narrow strip on a
      // wide landscape iPad in the preview. The prop works on every platform.
      resizeMode="cover">
      <ScreenGuideHost regions={false}>
      <ScreenGuideHintAnchor>
      <View style={styles.header}>
        {/* HOME key when opened from Home (OPEN CALCULATORS), ‹ when deeper
            (owner rule 2026-10-14). */}
        {/* HOME, always (owner 2026-11-20): the house, back to Home. */}
        <HomeOrBackKey alwaysHome onPress={() => goHome(navigation)} backStyle={styles.back} />
        {/* Lab glyph before the title, not a button (owner 2026-08-01): since
            2026-11-20 the circle menu's calculator (it was a purple Σ). */}
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <PlaceArt place="calc" size={30} />
        </View>
        <View style={{ flex: 1 }}>
          {/* The purple Σ stays AFTER the title (owner 2026-11-20): the
              calculator icon leads, the lab's Σ brand follows. */}
          <Text style={styles.title}>
            AUDIO CALCULATOR LABORATORY
            <Text style={styles.titleSigma} accessibilityElementsHidden importantForAccessibility="no">{'  Σ'}</Text>
          </Text>
          <Text style={styles.subtitle}>Calculate · understand · chain results between tools</Text>
        </View>
        <AccuracyNote compact variant="calc" />
        {/* Symbol key (owner 2026-08-05): Greek letters + math/calculus symbols
            used across the calculators. Content authored separately. */}
        <Pressable
          style={styles.keyBtn}
          onPress={() => navigation.navigate('CalcSymbolsKey')}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Symbol key — Greek letters and math symbols"
        >
          <Text style={styles.keyBtnGlyph}>π</Text>
          <Text style={styles.keyBtnText}>KEY</Text>
        </Pressable>
        <ScreenGuideKey title="AUDIO CALCULATOR LABORATORY" guide={CALC_SCREEN_GUIDES.home} />
      </View>
      </ScreenGuideHintAnchor>
      <ScrollView contentContainerStyle={[styles.scroll, cardColumn, wide, { paddingBottom: menuClearance(insets.bottom) + 10 }]}>
        {/* START HERE (CA-04, owner 2026-11-15: "build waves 1 thru 3"): three
            jobs, each a built-in workflow, before the topic tiles. */}
        <View style={{ gap: 8 }}>
          <Text style={[styles.sectionTitle, { color: colors.green }]}>{CALC_START_TITLE}</Text>
          {CALC_START_JOBS.map((j) => (
            <Pressable
              key={j.templateId}
              style={[styles.jobBtn, styles.wfBtnGreen]}
              onPress={() => runJob(j)}
              accessibilityRole="button"
              accessibilityLabel={`${j.label}. ${j.steps}`}
            >
              <Text style={[styles.wfBtnText, { color: colors.green }]}>{`${j.label} ›`}</Text>
              <Text style={styles.jobSteps}>{j.steps}</Text>
            </Pressable>
          ))}
        </View>

        {/* CALCULATOR WORKFLOWS — moved to the TOP and collapsible (owner
            2026-08-09). templates + my workflows + new + recent. */}
        <View style={{ gap: 8 }}>
          <Pressable
            onPress={() => setWfOpen((o) => !o)}
            accessibilityRole="button"
            accessibilityState={{ expanded: wfOpen }}
            aria-expanded={wfOpen}
            accessibilityLabel="Calculator workflows section"
          >
            <Text style={[styles.sectionTitle, { color: colors.green }]}>{wfOpen ? '▾' : '▸'}  CUSTOM CALCULATOR WORKFLOWS</Text>
          </Pressable>
          {wfOpen ? (
            <>
              <Text style={[styles.caption, { color: colors.green }]}>
                Run several calculators as one guided sequence — build your own or start from a template.
              </Text>
              <View style={styles.wfRow}>
                <Pressable
                  style={[styles.wfBtn, styles.wfBtnGreen]}
                  onPress={onNewWorkflow}
                  accessibilityRole="button"
                  accessibilityLabel="New workflow"
                >
                  <Text style={[styles.wfBtnText, { color: colors.green }]}>＋ NEW WORKFLOW</Text>
                </Pressable>
                <Pressable
                  style={styles.wfBtn}
                  onPress={() => gateWorkflow(() => navigation.navigate('CalcWorkflows'))}
                  accessibilityRole="button"
                  accessibilityLabel="My workflows and templates"
                >
                  <Text style={styles.wfBtnText}>
                    <Text style={{ color: colors.green }}>MY WORKFLOWS</Text> & <Text style={{ color: colors.blue }}>TEMPLATES</Text> ›
                  </Text>
                </Pressable>
              </View>
              {/* Phase 4: saved projects + saved results. */}
              <View style={styles.wfRow}>
                <Pressable
                  style={styles.wfBtn}
                  onPress={() => navigation.navigate('CalcProjects')}
                  accessibilityRole="button"
                  accessibilityLabel="Saved projects"
                >
                  <Text style={styles.wfBtnText}>SAVED PROJECTS ›</Text>
                </Pressable>
                <Pressable
                  style={styles.wfBtn}
                  onPress={() => navigation.navigate('CalcResults')}
                  accessibilityRole="button"
                  accessibilityLabel="Saved results"
                >
                  <Text style={styles.wfBtnText}>SAVED RESULTS ›</Text>
                </Pressable>
              </View>
              {recent ? (
                <Pressable
                  style={styles.card}
                  onPress={() => gateWorkflow(() => navigation.navigate('CalcWorkflowRun', { id: recent.id }))}
                  accessibilityRole="button"
                  accessibilityLabel={`Run recent workflow ${recent.name}`}
                >
                  <Text style={styles.caption}>RECENT · TAP TO RUN</Text>
                  <Text style={styles.cardName}>{recent.name}</Text>
                </Pressable>
              ) : null}
            </>
          ) : null}
        </View>

        {/* The chain can be cleared (owner 2026-09-30); sign-out clears it too. */}
        {chain ? (
          <View style={styles.chainRow}>
            <Text style={[styles.chainBanner, { flex: 1 }]}>
              ⛓ CHAIN ACTIVE: {chain.label} from {chain.fromWorkspace} — open any calculator with a
              matching input and tap USE.
            </Text>
            <Pressable onPress={() => setChainValue(null)} hitSlop={8} accessibilityRole="button" accessibilityLabel="Clear the calculation chain">
              <Text style={styles.chainClear}>✕ CLEAR</Text>
            </Pressable>
          </View>
        ) : null}

        {/* Screen description — collapsible (owner 2026-08-09). */}
        <View style={{ gap: 6 }}>
          <Pressable
            onPress={() => setDescOpen((o) => !o)}
            accessibilityRole="button"
            accessibilityState={{ expanded: descOpen }}
            aria-expanded={descOpen}
            accessibilityLabel="About this lab"
          >
            <Text style={[styles.sectionTitle, { color: colors.blue }]}>{descOpen ? '▾' : '▸'}  ABOUT THIS LAB</Text>
          </Pressable>
          {descOpen ? (
            <Text style={styles.body}>
              Every calculator here shows the result AND the reasoning: the formula, the worked
              steps, why it matters on the job, and the classic mistakes. Results can be SENT into
              another calculator, from sensitivity to voltage, then gain, then headroom, like a real design chain.
            </Text>
          ) : null}
        </View>

        {/* THE TEN CATEGORIES as a 2-column grid of containers, five rows
            (owner 2026-09-30: "instead of 10 expandable bullet list points …
            2 column of 5 rows of containers"). A tap opens that category's
            calculators in a centred popup — popups, never pulldowns. */}
        <Text style={styles.sectionTitle}>{calcBrowseTitle(CALC_TOTAL)}</Text>
        <GlassPanel style={tablet ? undefined : styles.panelPhone}>
        <View style={styles.catGrid}>
          {SECTION_META.map((sec) => {
            // Counts CALCULATORS (each function = one calculator; all tiles total the
            // 166 the app and its ads quote; owner 2026-11-01), not calculator pages.
            const count = WORKSPACES.filter((w) => w.section === sec.id).reduce((n, w) => n + w.functions.length, 0);
            if (count === 0) return null;
            return (
              // The Audio Tools hub's glass hardware (owner 2026-09-30): black
              // recess, raised bevelled glass with the softbox reflection,
              // sinks + powers on when pressed.
              <GlassTile
                key={sec.id}
                style={styles.catFrame}
                glassStyle={[styles.catFace, tablet && styles.catFaceTablet]}
                backgroundImage={calcTileArt(sec.id)}
                onPress={() => setOpenSec(sec.id)}
                accessibilityLabel={`${sec.title}. ${sec.note} ${count} calculators. Opens the list.`}
              >
                <Text style={[styles.catTitle, tablet && styles.catTitleTablet]} numberOfLines={2}>{sec.title}</Text>
                <Text style={[styles.catNote, tablet && styles.catNoteTablet]} numberOfLines={4}>{sec.note}</Text>
                <Text style={[styles.catCount, tablet && styles.catCountTablet]}>{count} CALCULATORS ›</Text>
              </GlassTile>
            );
          })}
        </View>
        </GlassPanel>
        {COMING_SOON.map((group) => (
          <View key={group.title} style={{ gap: 6 }}>
            <Text style={styles.sectionTitle}>{group.title}</Text>
            <Text style={styles.caption}>
              On the roadmap — listed so you can see where the laboratory is headed. Not yet
              functional.
            </Text>
            <View style={styles.soonWrap}>
              {group.items.map((it) => (
                <View key={it} style={styles.soonChip}>
                  <Text style={styles.soonText}>{it}</Text>
                </View>
              ))}
            </View>
          </View>
        ))}
      </ScrollView>
      {/* The circle menu's MENU button (owner 2026-11-20: Audio Tools, Calculator
          Lab and Labs carry it too, on their landing screens only). Above the
          content, under the category popup; it lets every other touch through. */}
      <ScreenCircleMenu here="calc" />
      {/* The category popup is drawn IN the screen (owner 2026-09-30: it
          sat skewed off-screen). As a separate Modal it centred on the host
          window, which on the web preview is not the app's box; in-tree it
          centres on the calculator screen itself everywhere, and it never has
          to present over another Modal on iOS. Android BACK closes it first. */}
      {openMeta ? (
        <View style={[StyleSheet.absoluteFill, styles.popBackdrop]} accessibilityViewIsModal>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpenSec(null)} accessibilityRole="button" accessibilityLabel="Close" />
          {openMeta ? (
            <View style={[styles.popCard, tablet && styles.popCardTablet, tablet && popWide && styles.popCardTabletWide]}>
              <View style={styles.popHead}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.popTitle}>{openMeta.title}</Text>
                  <Text style={styles.caption}>{openMeta.note}</Text>
                </View>
                <Pressable onPress={() => setOpenSec(null)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Close">
                  <Text style={styles.popClose}>✕</Text>
                </Pressable>
              </View>
              <ScrollView>
                <GlassPanel style={styles.grid}>
                {openItems.map((w) => (
                  <GlassTile
                    key={w.id}
                    style={[styles.tileFrame, tablet && tabletTile]}
                    glassStyle={styles.tile}
                    onPress={() => {
                      setOpenSec(null);
                      navigation.navigate('CalcWorkspace', { id: w.id });
                    }}
                    accessibilityLabel={`${w.name} — ${w.tagline}`}
                  >
                    <Text style={styles.tileName} numberOfLines={2}>{w.name}</Text>
                    <Text style={styles.tileTag} numberOfLines={2}>{w.tagline}</Text>
                  </GlassTile>
                ))}
                </GlassPanel>
              </ScrollView>
            </View>
          ) : null}
        </View>
      ) : null}
      </ScreenGuideHost>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.screenBg },
  bgImage: { resizeMode: 'cover' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingBottom: 8 },
  back: { fontFamily: fonts.oswaldSemiBold, fontSize: 30, color: colors.textSub, marginTop: -4, paddingRight: 2 },
  sigma: { fontFamily: fonts.oswaldSemiBold, fontSize: 24, lineHeight: 28, color: colors.purple },
  title: { fontFamily: fonts.oswaldSemiBold, fontSize: 16, letterSpacing: 1.2, color: colors.textPrimary },
  titleSigma: { fontFamily: fonts.oswaldSemiBold, fontSize: 18, color: colors.purple },
  subtitle: { fontFamily: fonts.barlowRegular, fontSize: 12.5, color: colors.textSub, marginTop: 1 },
  scroll: { padding: 16, paddingBottom: 34, gap: 12 },
  body: { fontFamily: fonts.barlowRegular, fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  caption: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17, color: colors.textSub },
  sectionTitle: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 1.4, color: colors.amber, marginTop: 2 },
  card: { borderRadius: 10, borderWidth: 1, borderColor: '#26262c', backgroundColor: '#131316', padding: 12, gap: 3 },
  cardName: { fontFamily: fonts.oswaldMedium, fontSize: 15.5, letterSpacing: 0.5, color: colors.textPrimary },
  // The ten category containers: 2 columns × 5 rows (owner 2026-09-30).
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  // The recess (GlassTile supplies the rim, the black cut and the glass).
  catFrame: { width: '48.5%' },
  // Phones: a thinner panel margin so the two containers keep their room.
  panelPhone: { padding: 7 },
  catFace: { minHeight: 132, padding: 12, gap: 5, justifyContent: 'space-between', backgroundColor: '#101116' },
  catTitle: { fontFamily: fonts.oswaldSemiBold, fontSize: 15, letterSpacing: 1, color: colors.amber },
  catNote: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 16, color: '#d4d6da', flex: 1 },
  catCount: { fontFamily: fonts.oswaldSemiBold, fontSize: 11.5, letterSpacing: 1.1, color: colors.purple },
  // Tablet: the containers are ~370 pt wide, so the type grows with them.
  catFaceTablet: { minHeight: 150, padding: 16 },
  catTitleTablet: { fontSize: 19 },
  catNoteTablet: { fontSize: 15, lineHeight: 20 },
  catCountTablet: { fontSize: 13 },
  // The category popup (centred).
  popBackdrop: { zIndex: 50, elevation: 50, backgroundColor: 'rgba(0,0,0,0.65)', alignItems: 'center', justifyContent: 'center', padding: 16 },
  popCard: {
    width: '100%',
    maxWidth: 520,
    maxHeight: '86%',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(180,91,255,.6)',
    backgroundColor: '#121215',
    padding: 14,
    gap: 10,
  },
  popCardTablet: { maxWidth: 720 },
  // 720 × 32 / 24: four 24 % tiles as wide as three 32 % tiles in 720.
  popCardTabletWide: { maxWidth: 960 },
  popHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  popTitle: { fontFamily: fonts.oswaldSemiBold, fontSize: 17, letterSpacing: 1.2, color: colors.amber },
  popClose: { fontFamily: fonts.oswaldSemiBold, fontSize: 20, color: colors.textSub, paddingHorizontal: 4 },
  // Calculator tiles inside the popup.
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  // Graphite instrument plate: black keyline frame wrapping a machined face.
  tileFrameTablet: { width: '32%' },
  tileFrameTabletWide: { width: '24%' },
  tileFrame: { width: '48%' },
  tile: {
    paddingVertical: 12,
    paddingHorizontal: 12,
    gap: 3,
    backgroundColor: '#101116',
  },
  // The calculator's NAME wears the laboratory's purple (owner, TestFlight:
  // "no color contrast in the title here — it's all just white"); the
  // tagline under it stays grey, so name and description read apart.
  // #c4a2ff on the #101116 face ≈ 8.6 : 1.
  tileName: { fontFamily: fonts.oswaldMedium, fontSize: 15, letterSpacing: 0.3, color: colors.programPurple },
  tileTag: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 16, color: '#c7cace' },
  chainBanner: { fontFamily: fonts.barlowMedium, fontSize: 12.5, lineHeight: 17, color: '#5bff85' },
  chainRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  chainClear: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1, color: colors.textSub, paddingTop: 1 },
  soonWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  soonChip: { borderRadius: 7, borderWidth: 1, borderColor: '#232329', paddingHorizontal: 9, paddingVertical: 5, backgroundColor: '#101014' },
  soonText: { fontFamily: fonts.barlowMedium, fontSize: 11.5, color: '#5c5d66' },
  // Calculator Workflows section (owner spec 2026-08-06).
  wfRow: { flexDirection: 'row', gap: 8 },
  // Its own box, not wfBtn (whose flex: 1 is for the two-across rows): it
  // sizes to its two lines on every platform (CA-04 checker fix; on web the
  // old flex: 0 collapsed it to 26 px with the second line spilling out).
  jobBtn: {
    alignSelf: 'stretch',
    minHeight: 44,
    borderRadius: 10,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignItems: 'flex-start',
    justifyContent: 'center',
    gap: 2,
  },
  jobSteps: { fontFamily: fonts.barlowRegular, fontSize: 12, lineHeight: 16, color: colors.textSub },
  wfBtn: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#3a3a3a',
    backgroundColor: '#161616',
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wfBtnGreen: { borderColor: 'rgba(55,224,95,.6)', backgroundColor: '#0c2012' },
  wfBtnText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1, color: colors.textSecondary, textAlign: 'center' },
  // Symbol-key button (top-right).
  keyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(180,91,255,.6)',
    backgroundColor: '#181818',
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  // Purple to match the Σ lab brand and the per-formula π KEY (owner 2026-08-13).
  keyBtnGlyph: { fontFamily: fonts.oswaldSemiBold, fontSize: 16, color: colors.purple, marginTop: -1 },
  keyBtnText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.2, color: colors.purple },
});
