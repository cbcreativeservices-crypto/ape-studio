/**
 * EarLabScreen — AUDIO FUNDAMENTALS & TRAINING LAB landing (owner 2026-08-01).
 *
 * Two top-level sections, each grouped into SUBJECT categories (owner
 * 2026-08-01): AUDIO FUNDAMENTALS (Sound, then Signal) and TRAINING LAB
 * (Equalization, Dynamics, Time Effects, … Calculators). Each subject shows a
 * header + its labs; a subject that IS one big lab environment (the Calculator
 * Lab) is a tappable header that opens its own drill-down. Planned labs show as
 * non-tappable, dimmed rows carrying the catalog's DEV_NOTE — which the owner
 * changed to "Coming Soon" on 2026-09-17, reversing the 2026-08-10 no-promise
 * rule. The wording lives ONLY in labCatalog.DEV_NOTE; the row and its
 * accessibility label both read from it, so it never has to be changed twice.
 * Fully data-driven from labCatalog.
 */
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { colors, fonts } from '../../theme/tokens';
import { AccuracyNote } from '../../components/AccuracyNote';
import { HomeOrBackKey } from '../../components/nav/HomeOrBackKey';
import type { RootStackParamList } from '../../navigation/types';
import { useEntitlement } from '../../features/commercial/EntitlementProvider';
import { useMemberGate } from '../../features/commercial/useTier';
import { MEMBERSHIP_NOT_CONFIRMED } from '../../features/commercial/tier';
import { notify } from '../../lib/confirm';
import { startLabPreview } from '../../features/lab/labPreviewStore';
import {
  categoryCountLabel,
  categoryEntries,
  DEV_NOTE,
  sectionCategories,
  type LabCategory,
  type LabLeaf,
  type LabSection,
} from './labCatalog';
// Tablet (owner 2026-09-29): a page of rows/cards - capped at the card column
// and centred instead of stretching rows 990 pt wide. No-op on a phone.
import { cardColumn, readingText } from '../../theme/readingColumn';
import { useIsTablet, useWideOnTablet } from '../../theme/useIsTablet';
import { GlassPanel, GlassTile } from '../tools/GlassTile';
import { labTileArt } from './labTileArt';
import { fitValue } from '../../theme/legibility';
import { safeGoBack } from '../../lib/safeGoBack';
// The ✓ on a finished lab's tile (lab fix round 1, 2026-11-14): READ-ONLY
// from the existing lab-credit store, the same "done" the old category
// screen's rows showed (LabCategoryScreen useLabDone). Nothing is written.
import { useLabDone, useLabKeysDone } from '../../features/lab/labCompletion';
import { trainingKeyFor } from '../../features/lab/trainingLabKeys';
// LEARNING PATH view (owner 2026-11-29: "yes start the build"; spec
// Downloads/2026-11-29_LAB_LEARNING_PATH_PROPOSAL.md, all HOLDs accepted).
import { learningPathLeaves, leafPathId, mikingFamilyOf, PATH_LINE, upNextIndex, VIEW_ANNOUNCEMENT } from './learningPath';
import { labMenuViewUnreadable, setLabMenuView, useLabMenuView, type LabMenuView } from '../../features/lab/labMenuView';
// REQUIRED / REQUIRED LESSONS marks for the learner's enrollments (owner
// 2026-11-29: "Yes, start the build"; spec
// Downloads/2026-11-29_REQUIRED_LABS_HIGHLIGHT_PROPOSAL.md, all 5 HOLDs
// accepted). Read-only; the rules live in requiredLabsCore.
import { useRequiredLabMarks, type RequiredMarks } from '../../features/lab/requiredLabs';
// The walkthrough engine's anchor (a plain registering View; owned by the
// walkthrough session, imported only).
import { WalkAnchor } from '../../features/lab/walkthrough/WalkAnchor';
import { SpotTipHost } from '../../features/lab/walkthrough/SpotTipHost';
import { LAB_MENU_SWITCH_TIP } from '../../features/lab/walkthrough/spotTip';

type Props = NativeStackScreenProps<RootStackParamList, 'EarLab'>;

const INTRO =
  'A professional audio curriculum in two parts: Audio Fundamentals — free to ' +
  'start, with the deeper labs unlocked by membership — and the members-only ' +
  'Advanced Training Labs. Choose a lab to hear it, see it, measure it, and take ' +
  'it apart.';
/**
 * Where a newcomer begins (beginner waves 2026-11-15, LM-04; owner: "build
 * waves 1 thru 3"). The opening text listed topics but never said which tile
 * to open first; the start line takes the topic list's place (a line in, a
 * line out), and the tiles below show the topics anyway.
 */
export const FUNDAMENTALS_START_LINE =
  'New to audio? Start with the first tile, Understanding Level & Amplitude, then Foundations of Sound.';
const FUNDAMENTALS_INTRO =
  `${FUNDAMENTALS_START_LINE} Both are free; the deeper Fundamentals labs open with Academy membership.`;
// MEMBER copy (owner 2026-09-29): no "free" / "unlocked by membership"
// marketing to people who already pay.
const INTRO_MEMBER =
  'A professional audio curriculum in two parts: Audio Fundamentals and the ' +
  'Advanced Training Labs. Choose a lab to hear it, see it, measure it, and take ' +
  'it apart.';
const FUNDAMENTALS_INTRO_MEMBER = FUNDAMENTALS_START_LINE;
const TRAINING_INTRO_MEMBER =
  'Your members-only workbench: interactive demonstrations, visualizations, ' +
  'controls and guided experiments across every audio discipline.';
/**
 * The required-labs lines under the intro (2026-11-29, spec sections 2–3).
 * The Fundamentals line says why every unfinished Fundamentals tile shows
 * REQUIRED (HOLD 1). The unknown line is the only thing shown when the
 * enrollments could not be checked: a failed read is never "nothing
 * required", so no wording here ever says that.
 */
export const REQUIRED_FUNDAMENTALS_LINE = 'Every Audio Fundamentals lab is required for your credentials.';
export const REQUIRED_UNKNOWN_LINE = "Couldn't check which labs your enrollments require.";
/** What a tile's mark reads: a whole lab, or some lessons of a many-lesson
 *  tile (HOLD 3). LeafTile's `required` prop, in both views: a marker only,
 *  never a lock, never an order. A PLANNED tile never carries one. */
type RequiredMark = 'whole' | 'lessons' | null;
const REQUIRED_PILL: Readonly<Record<'whole' | 'lessons', string>> = { whole: 'REQUIRED', lessons: 'REQUIRED LESSONS' };
const REQUIRED_SAID: Readonly<Record<'whole' | 'lessons', string>> = {
  whole: 'Required for your enrollment. ',
  lessons: 'Required lessons for your enrollment. ',
};
/** The REQUIRED / REQUIRED LESSONS pill. Blue, the Labs color (HOLD 2), in
 *  UP NEXT's outlined shape, so it reads apart from green START HERE / FREE /
 *  ✓ DONE and amber UP NEXT. */
function requiredPill(req: RequiredMark): ReactNode {
  return req ? <Text style={styles.requiredPill}>{REQUIRED_PILL[req]}</Text> : null;
}
/** The mark a tile carries (by its leafPathId, the path view's tile id). Pure. */
export function requiredMarkFor(marks: RequiredMarks, leaf: Pick<LabLeaf, 'name' | 'route' | 'params'>): RequiredMark {
  if (marks.kind !== 'set') return null;
  const id = leafPathId(leaf);
  if (!marks.required.has(id)) return null;
  return marks.lessons.has(id) ? 'lessons' : 'whole';
}
const TRAINING_INTRO_FREE =
  'Preview everything the Advanced Training Labs include with Academy membership. ' +
  'Browse the full catalog below — unlock any lab to launch it.';

export function EarLabScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  // `resolved` gate (entitlement roll-out 2026-09-11): the provider boots at
  // 'anonymous', so reading isMember alone first-painted the WHOLE Training Labs
  // section locked — grey rows, "Preview — included with Academy membership" —
  // at a paying member, and tapping a row in that window started the preview
  // overlay + upgrade sheet. Treat "not yet known" as a member until the server
  // read lands; the locks re-apply a beat later for anyone who isn't one.
  //
  // KNOWN, not merely resolved (tier sweep 2026-10-03): `resolved` also flips
  // on a FAILED read, and a member with no remembered tier then saw the whole
  // section locked and the free / preview copy. The locks and the free copy
  // now need a KNOWN non-member (useMemberGate 'locked').
  const { resolved } = useEntitlement();
  const gate = useMemberGate();
  const isMember = gate !== 'locked';
  const section = route.params?.section; // undefined = the full combined list
  // Accordion (owner 2026-08-07): every lab row loads COLLAPSED (name + reveal
  // triangle); at most ONE row is expanded at a time, and the expanded row
  // carries an explicit [OPEN] button — the triangle never opens the lab.
  const tablet = useIsTablet();
  // Tablet (owner iPad report 2026-10-06): the menu takes the iPad's width —
  // three tiles across, four once the window is landscape-wide. Phone: two.
  const wide = useWideOnTablet();
  const { width: winW } = useWindowDimensions();
  const tabletTile = winW >= 1100 ? styles.tileQuarter : styles.tileThird;

  // BY CATEGORY / LEARNING PATH (2026-11-29). BY CATEGORY by default (HOLD 1).
  // A tap is held for this visit in `visitView`. Audio Fundamentals keeps the
  // saved choice; it is saved only when the stored value could be READ — an
  // unreadable value is never written over (createLocalStore). Advanced
  // Training Labs ALWAYS opens on BY CATEGORY and never saves a tap (owner
  // 2026-12-01: "advanced labs should default to open on categories, not
  // learning path"; replaces HOLD 3's shared choice for this menu).
  // Single-section menus only: the combined list keeps its categories.
  const savedView = useLabMenuView();
  const [visitView, setVisitView] = useState<LabMenuView | null>(null);
  const remembersView = section === 'fundamentals';
  const view: LabMenuView = section ? (visitView ?? (remembersView ? savedView : 'category')) : 'category';
  const changeView = (next: LabMenuView) => {
    if (next === view) return;
    setVisitView(next);
    if (remembersView && !labMenuViewUnreadable()) void setLabMenuView(next);
    AccessibilityInfo.announceForAccessibility(VIEW_ANNOUNCEMENT[next]);
  };
  // The path's tiles: the SAME leaves the category view draws, in path order.
  const pathLeaves = useMemo(() => (section ? learningPathLeaves(section) : []), [section]);
  const pathKeys = useMemo(() => pathLeaves.map(tileDoneKey).filter(Boolean), [pathLeaves]);
  const pathDone = useLabKeysDone(pathKeys);
  // REQUIRED marks (2026-11-29): the same answer in both views and both menus.
  // 'unknown' (still loading, unreadable, or an enrollment without its slug)
  // marks nothing; only a real set marks tiles.
  const reqMarks = useRequiredLabMarks();
  const requiredOf = (leaf: LabLeaf) => requiredMarkFor(reqMarks, leaf);
  // The one line under the intro: the Fundamentals reason for an enrolled
  // learner, or the quiet unknown line when the check could not be made
  // (unreadable, or a certificate / program still missing its slug). Nothing
  // while the enrollments are still loading, and nothing when none is enrolled.
  const requiredLine =
    reqMarks.kind === 'set'
      ? section === 'fundamentals'
        ? REQUIRED_FUNDAMENTALS_LINE
        : null
      : reqMarks.kind === 'unknown' && reqMarks.reason !== 'loading'
        ? REQUIRED_UNKNOWN_LINE
        : null;

  // navigate is over-strict about the (route, params?) tuple across a union of
  // routes; go loose (the app-wide escape hatch) since routes/params come from
  // the typed labCatalog.
  const go = navigation.navigate as unknown as (route: string, params?: object) => void;
  // One lab per tap (bug pass 2026-09-30): each glass tile guards only ITSELF
  // for its 90 ms beat, so two different tiles tapped together each pushed a
  // lab — two labs stacked (and a second preview flag armed). A second open
  // inside 600 ms of the first is ignored, before anything is armed.
  const lastOpenAt = useRef(0);
  const claimOpen = () => {
    const now = Date.now();
    if (now - lastOpenAt.current < 600) return false;
    lastOpenAt.current = now;
    return true;
  };

  // Members-only labs. Free users still OPEN the real lab (live readouts /
  // animations / mic), but a preview flag makes the root overlay gray it out,
  // block interaction, and show the Academy upgrade sheet (owner 2026-08-02).
  // The whole Training Lab is members-only; in Audio Fundamentals the core labs
  // are free and the deeper ones carry `member: true` (owner 2026-08-23).
  const sectionLocked = (sec: LabSection) => sec === 'training' && !isMember;
  const leafLocked = (leaf: LabLeaf, sec: LabSection) =>
    (sec === 'training' || !!leaf.member) && !isMember;
  // Free-tier cue: mark the free-included Fundamentals labs green so a non-member
  // sees what they already get. Members get everything, so no green distinction.
  const freeIncluded = (leaf: LabLeaf, sec: LabSection) =>
    !isMember && sec === 'fundamentals' && !leaf.member && leaf.status !== 'development';

  // A members-only open while the tier is not KNOWN (tier sweep 2026-10-03):
  // no preview scrim / upgrade sheet (that sells a member their own
  // membership) and no live lab (nothing unlocks on a failed read) — the
  // honest words instead. Before the first read lands (`!resolved`) the old
  // member-favouring open stands.
  const unknownMemberOpen = (): boolean => {
    if (gate === 'unconfirmed') {
      notify('Membership not confirmed', MEMBERSHIP_NOT_CONFIRMED);
      return true;
    }
    if (gate === 'checking' && resolved) {
      notify('One moment', 'Still checking your account. Try again in a moment.');
      return true;
    }
    return false;
  };
  const memberOnlyLeaf = (leaf: LabLeaf, sec: LabSection) => sec === 'training' || !!leaf.member;

  const openLeaf = (leaf: LabLeaf, sec: LabSection) => {
    if (!leaf.route || !claimOpen()) return;
    if (memberOnlyLeaf(leaf, sec) && gate !== 'open' && unknownMemberOpen()) return;
    if (leafLocked(leaf, sec)) startLabPreview(leaf.route, leaf.name);
    go(leaf.route, leaf.params);
  };
  const openHub = (cat: LabCategory) => {
    if (cat.kind !== 'hub' || !claimOpen()) return;
    if (cat.section === 'training' && !cat.alwaysFree && gate !== 'open' && unknownMemberOpen()) return;
    // alwaysFree hubs (the Calculator Laboratory) never enter preview mode.
    if (sectionLocked(cat.section) && !cat.alwaysFree) startLabPreview(cat.route, cat.name);
    go(cat.route, cat.params);
  };

  const shownSections = section ? SECTIONS.filter((s) => s.key === section) : SECTIONS;
  const headerTitle =
    section === 'fundamentals'
      ? 'AUDIO FUNDAMENTALS'
      : section === 'training'
        ? 'ADVANCED TRAINING LABS'
        : 'AUDIO FUNDAMENTALS & ADVANCED TRAINING LABS';
  const headerSub =
    section === 'fundamentals'
      ? isMember
        ? 'The foundations of professional audio'
        : 'Free to start — more with membership'
      : section === 'training'
        ? isMember
          ? 'Members-only hands-on labs'
          : 'Preview — included with Academy membership'
        : "The Academy's hands-on labs";
  const intro =
    section === 'fundamentals'
      ? isMember
        ? FUNDAMENTALS_INTRO_MEMBER
        : FUNDAMENTALS_INTRO
      : section === 'training'
        ? isMember
          ? TRAINING_INTRO_MEMBER
          : TRAINING_INTRO_FREE
        : isMember
          ? INTRO_MEMBER
          : INTRO;

  return (
    <View style={[styles.root, { paddingTop: insets.top + 10 }]}>
      {/* Owner 2026-10-31: the screen shows ITS OWN title at the top, not a
          repeat of the app title and logo (the CompactBrandBar is gone). The
          way out leads the title row, top-left: HOME when back lands on
          Home, ‹ deeper in (HomeOrBackKey, owner rule 2026-10-14). */}

      {/* ⛔ THE BACK CHEVRON STAYS HERE, unlike on the tools hub where it was
          removed with the same change. The difference is real: the hub is
          entered from a Course Select card, so HOME is where back led anyway.
          This menu is entered from the Audio Learning fork (Fundamentals vs
          Training), so HOME would skip the screen the user actually came
          from and there would be no way back to the other section. */}
      <View style={styles.header}>
        <HomeOrBackKey onPress={() => safeGoBack(navigation)} backStyle={styles.back} />
        <View style={{ flexShrink: 1, flexGrow: 1 }}>
          {/* ADVANCED in amber on the Training menu (owner 2026-10-31). */}
          {section === 'training' ? (
            <Text style={styles.title}>
              <Text style={{ color: colors.amber }}>ADVANCED</Text> TRAINING LABS
            </Text>
          ) : (
            <Text style={styles.title}>{headerTitle}</Text>
          )}
          <Text style={styles.subtitle}>{headerSub}</Text>
        </View>
        {/* Standing rule: every lab steers the user to a dedicated CALIBRATED
            instrument for real measurement — this app teaches, and the phone's
            mic and audio path are uncalibrated. Added 2026-09-17 after a
            bug-hunt pass found this lab had no note at all. RIGHT of the title
            (owner 2026-10-31), not a row of its own under it — saves height. */}
        <AccuracyNote style={styles.accuracyNote} />
      </View>

      <ScrollView contentContainerStyle={[styles.scroll, cardColumn, wide]}>
        {/* The two-part switch (2026-11-29): under the title row, above the
            intro. Never a pulldown; no animation. */}
        {section ? <LabMenuViewSwitch view={view} onChange={changeView} /> : null}
        {/* Prose keeps the reading measure inside the wide menu (tablet only). */}
        <Text style={[styles.intro, wide && readingText]}>{intro}</Text>
        {gate === 'unconfirmed' ? <Text style={[styles.intro, wide && readingText]}>{MEMBERSHIP_NOT_CONFIRMED}</Text> : null}
        {requiredLine ? <Text style={[styles.requiredLine, wide && readingText]}>{requiredLine}</Text> : null}

        {section && view === 'path' ? (
          <PathTiles
            section={section}
            leaves={pathLeaves}
            done={pathDone}
            gateOpen={gate === 'open'}
            wide={!!wide}
            tileStyle={tablet ? tabletTile : styles.tileHalf}
            panelStyle={[styles.tileGrid, !tablet && styles.tilePanelPhone]}
            locked={(leaf) => leafLocked(leaf, section) && leaf.status !== 'development'}
            free={(leaf) => freeIncluded(leaf, section)}
            onOpen={(leaf) => openLeaf(leaf, section)}
            required={requiredOf}
          />
        ) : shownSections.map((sec) => {
          const secLocked = sectionLocked(sec.key);
          return (
            <View key={sec.key} style={styles.section}>
              {/* One section on screen (the Fundamentals or the Training menu):
                  the page title and its subtitle already say this — no repeat
                  of the name and "Free to start / Members only" (owner
                  2026-10-31: wasted height). The heading shows only when both
                  sections share the page. */}
              {shownSections.length > 1 ? (
                <View style={styles.sectionHead}>
                  <Text style={styles.sectionTitle}>{sec.title}</Text>
                  <Text style={styles.sectionNote}>{secLocked ? 'Members only · preview' : isMember ? '' : sec.note}</Text>
                </View>
              ) : null}
              {/* GLASS TILES (owner 2026-09-30: "convert the 2 lab menus … into
                  the panel tile animated button layout we are now using for the
                  audio tools and calculators … a subtitle now can be added. keep
                  the categories clear"). Each category keeps its heading; its
                  labs sit below as the hub's glass tiles on the hub panel —
                  name + subtitle + access tag, one tap opens (no accordion). */}
              {sectionCategories(sec.key).map((cat) => (
                <View key={cat.id} style={styles.catBlock}>
                  <CategoryLabel cat={cat} />
                  <GlassPanel style={[styles.tileGrid, !tablet && styles.tilePanelPhone]}>
                    {cat.kind === 'hub' ? (
                      // A hub subject is ONE lab environment (e.g. the Calculator
                      // Lab): one full-width tile opens its own drill-down.
                      <GlassTile
                        style={styles.tileFull}
                        glassStyle={styles.tileFace}
                        onPress={() => openHub(cat)}
                        accessibilityLabel={`${cat.name}, ${categoryCountLabel(cat)}${secLocked && !cat.alwaysFree ? ', Academy members only' : ''}`}
                      >
                        {/* The heading above already names it; the tile says what's inside. */}
                        <Text style={[styles.tileName, cat.accent === 'purple' && styles.catNamePurple]} numberOfLines={2}>
                          {categoryCountLabel(cat)} ›
                        </Text>
                        <Text style={styles.tileSub} numberOfLines={3}>{cat.hubBlurb}</Text>
                        {secLocked && !cat.alwaysFree ? <Text style={styles.tileTagLock}>🔒 MEMBERS</Text> : null}
                      </GlassTile>
                    ) : (
                      categoryEntries(cat).map((leaf) => (
                        <LeafTile
                          key={`${cat.id}:${leaf.name}`}
                          leaf={leaf}
                          style={tablet ? tabletTile : styles.tileHalf}
                          locked={leafLocked(leaf, sec.key) && leaf.status !== 'development'}
                          free={freeIncluded(leaf, sec.key)}
                          onPress={() => openLeaf(leaf, sec.key)}
                          required={requiredOf(leaf)}
                        />
                      ))
                    )}
                  </GlassPanel>
                </View>
              ))}
            </View>
          );
        })}
        {/* Bottom safe-area inset (emulator pass 2026-10-14): on Android's
            three-button bar the last card (Speech) ended under the bar. */}
        <View style={{ height: insets.bottom }} />
      </ScrollView>
      {/* The switch's walkthrough tip (owner 2026-11-29): last child, over the whole screen. */}
      {section ? <SpotTipHost tip={LAB_MENU_SWITCH_TIP} /> : null}
    </View>
  );
}

/** How many lines a lab tile's name and blurb may take at this window width
 *  (2026-11-14, C1 FAIL 2). 390 and wider: 2 and 3, as before. Pure. */
export function tileTextLines(winW: number): { name: number; blurb: number } {
  if (winW >= 390) return { name: 2, blurb: 3 };
  if (winW >= 360) return { name: 3, blurb: 4 };
  return { name: 4, blurb: 5 };
}

/** Lines a tile's NAME may take. The Grounding tile's name needs a third line
 *  on a 390 to 430 wide phone, where it was cut (owner answer N12,
 *  2026-12-20); every other tile keeps tileTextLines. Pure. */
export function tileNameLines(leaf: Pick<LabLeaf, 'route'>, winW: number): number {
  const { name } = tileTextLines(winW);
  return leaf.route === 'GroundingElectricalLab' ? Math.max(3, name) : name;
}

/** The credit key a tile's ✓ reads: the Fundamentals lab's own key, else
 *  the training lab's (by route); '' (never done) for anything else, such as
 *  a Miking family tile, which holds many lessons. Pure. */
export function tileDoneKey(leaf: Pick<LabLeaf, 'key' | 'route'>): string {
  return leaf.key ?? (leaf.route ? trainingKeyFor(leaf.route) : '');
}

/**
 * One lab tile (glass tiles, owner 2026-09-30). Lab fix round 1 (2026-11-14,
 * quick win 12 and section 7; owner: "Begin fixing all bugs found and do
 * obvious ... fixes as you suggested in the report"):
 *   • START HERE on the first Fundamentals lab — a marker, never a lock;
 *   • the tile's short blurb (LabLeaf.tileBlurb) where the full one was cut at
 *     three lines (34 of 65 at 390 wide); the full blurb is still read aloud;
 *   • a quiet ✓ DONE once the lab's credit is done (read-only).
 */
type PathMarks = { step: number; upNext: boolean; miking: boolean };

function LeafTile({
  leaf,
  style,
  locked,
  free,
  onPress,
  path,
  required,
}: {
  leaf: LabLeaf;
  style: StyleProp<ViewStyle>;
  locked: boolean;
  free: boolean;
  onPress: () => void;
  /** LEARNING PATH view only: step, UP NEXT, MIKING eyebrow (2026-11-29). */
  path?: PathMarks;
  required?: RequiredMark;
}) {
  const dev = leaf.status === 'development';
  const done = useLabDone(tileDoneKey(leaf)) && !dev;
  const req = dev ? null : (required ?? null);
  const reqPill = requiredPill(req);
  // NARROW PHONES (checker C1, FAIL 2: at 320 wide 9 names and 41 blurbs were
  // cut). The tile is narrower there, so it takes the lines it needs: a name
  // up to three, a blurb as tileTextLines says. Nothing changes at 390.
  const { width: winW } = useWindowDimensions();
  const lines = tileTextLines(winW);
  return (
    <GlassTile
      style={req ? [style, styles.tileRequired] : style}
      glassStyle={styles.tileFace}
      backgroundImage={labTileArt(leaf.name)}
      onPress={onPress}
      accessibilityLabel={`${path ? `Step ${path.step}. ` : ''}${leaf.startHere ? 'Start here. ' : ''}${path?.upNext ? 'Up next. ' : ''}${req ? REQUIRED_SAID[req] : ''}${path?.miking ? 'Miking, ' : ''}${leaf.name}${done ? ', done' : ''}. ${leaf.blurb}${leaf.countLine ? ` ${leaf.countLine}.` : ''}${locked ? ' Academy members only — opens the preview.' : ''}${free ? ' Included free.' : ''}`}
    >
      {path ? (
        <PathTopLine step={path.step} upNext={path.upNext} done={done && !locked} after={reqPill}>
          {leaf.startHere ? <Text style={styles.startHere}>START HERE</Text> : null}
        </PathTopLine>
      ) : (
        <>{leaf.startHere ? <Text style={styles.startHere}>START HERE</Text> : null}</>
      )}
      {/* The category view has no top line: REQUIRED sits at the tile's top,
          under START HERE where both apply. */}
      {path ? null : reqPill}
      {/* The Miking family tiles lose their "Miking Techniques" heading in
          the path, so each says what it is (HOLD 6). */}
      {path?.miking ? <Text style={styles.mikingEyebrow}>MIKING</Text> : null}
      <Text style={styles.tileName} numberOfLines={tileNameLines(leaf, winW)}>{leaf.name}</Text>
      <Text style={styles.tileSub} numberOfLines={lines.blurb}>{leaf.tileBlurb ?? leaf.blurb}</Text>
      {/* A count (the Miking family tiles' "17 Miking Lab
          Lessons"): never cut short — its words wrap,
          and it never shrinks under 9 pt. */}
      {leaf.countLine ? (
        <Text style={styles.tileCount} {...fitValue(12)} numberOfLines={2}>{leaf.countLine}</Text>
      ) : null}
      {dev ? (
        <Text style={styles.soon}>PLANNED</Text>
      ) : locked ? (
        <Text style={styles.tileTagLock}>🔒 MEMBERS</Text>
      ) : done ? (
        <Text style={styles.doneTag}>✓ DONE</Text>
      ) : free ? (
        <Text style={styles.freeTag}>FREE</Text>
      ) : null}
    </GlassTile>
  );
}

/**
 * A path tile's top line (2026-11-29): its step number, amber (green on dark
 * once the lab shows ✓ DONE), never under 9 pt (fitValue) and never "N of
 * total"; START HERE as before; UP NEXT as a small outlined pill. Markers
 * only: never a lock, never an order.
 */
function PathTopLine({ step, upNext, done, children, after }: { step: number; upNext: boolean; done: boolean; children?: ReactNode; after?: ReactNode }) {
  return (
    <View style={styles.pathTopLine}>
      <View style={[styles.stepBadge, done && styles.stepBadgeDone]}>
        <Text style={[styles.stepNum, done && styles.stepNumDone]} {...fitValue(13)}>{step}</Text>
      </View>
      {/* START HERE, exactly as the category view draws it */}
      {children}
      {upNext ? <Text style={styles.upNext}>UP NEXT</Text> : null}
      {/* REQUIRED / REQUIRED LESSONS (2026-11-29), beside the others */}
      {after}
    </View>
  );
}

/**
 * LEARNING PATH view (2026-11-29): no category headings, one line under the
 * intro, then the SAME glass tiles in the same grid, in path order. Locks,
 * FREE, ✓ DONE, START HERE and every open go through the category view's own
 * rules (passed in), so the two views can never disagree.
 */
function PathTiles({
  section,
  leaves,
  done,
  gateOpen,
  wide,
  tileStyle,
  panelStyle,
  locked,
  free,
  onOpen,
  required,
}: {
  section: LabSection;
  leaves: readonly LabLeaf[];
  done: ReadonlySet<string>;
  gateOpen: boolean;
  wide: boolean;
  tileStyle: StyleProp<ViewStyle>;
  panelStyle: StyleProp<ViewStyle>;
  locked: (leaf: LabLeaf) => boolean;
  free: (leaf: LabLeaf) => boolean;
  onOpen: (leaf: LabLeaf) => void;
  /** The REQUIRED mark for a tile (the category view's own rule, passed in). */
  required: (leaf: LabLeaf) => RequiredMark;
}) {
  // UP NEXT (HOLD 4): the first tile that can show ✓ (a credit key), is not
  // done, and is OPEN to this user: the member gate says 'open', or it is a
  // free Fundamentals lab. Never decided from `resolved` alone.
  const up = upNextIndex(
    section,
    leaves.map((leaf) => {
      const key = tileDoneKey(leaf);
      const dev = leaf.status === 'development';
      return {
        trackable: key !== '' && !dev,
        done: key !== '' && !dev && done.has(key),
        open: !dev && (gateOpen || (section === 'fundamentals' && !leaf.member)),
      };
    }),
  );
  return (
    <>
      <Text style={[styles.pathLine, wide && readingText]}>{PATH_LINE[section]}</Text>
      <GlassPanel style={panelStyle}>
        {leaves.map((leaf, i) => (
          <LeafTile
            key={`path:${leafPathId(leaf)}`}
            leaf={leaf}
            style={tileStyle}
            locked={locked(leaf)}
            free={free(leaf)}
            onPress={() => onOpen(leaf)}
            path={{ step: i + 1, upNext: i === up, miking: mikingFamilyOf(leaf) !== '' }}
            required={required(leaf)}
          />
        ))}
      </GlassPanel>
    </>
  );
}

/** The two-part switch's halves, in order (never a pulldown). */
const VIEW_CHOICES: readonly { view: LabMenuView; label: string; said: string }[] = [
  { view: 'category', label: 'BY CATEGORY', said: 'By category' },
  { view: 'path', label: 'LEARNING PATH', said: 'Learning path' },
];

/**
 * BY CATEGORY / LEARNING PATH (2026-11-29). Selected half filled amber with
 * dark text, the other outlined amber; each half a button with a selected
 * state, at least 44 pt tall; no animation. The guided walkthrough lights it
 * through the WalkAnchor 'labmenu.viewSwitch' (its walk definition and
 * callout belong to the walkthrough engine, not here); the testID / nativeID
 * stay for tests and tools.
 */
function LabMenuViewSwitch({ view, onChange }: { view: LabMenuView; onChange: (v: LabMenuView) => void }) {
  return (
    <WalkAnchor id="labmenu.viewSwitch">
      <View testID="lab-menu-view-switch" nativeID="lab-menu-view-switch" style={styles.viewSwitch}>
        {VIEW_CHOICES.map((c) => {
          const on = c.view === view;
          return (
            <Pressable
              key={c.view}
              testID={`lab-menu-view-${c.view}`}
              onPress={() => onChange(c.view)}
              accessibilityRole="button"
              accessibilityLabel={c.said}
              accessibilityState={{ selected: on }}
              style={({ pressed }) => [styles.viewHalf, on && styles.viewHalfOn, pressed && !on && styles.viewHalfPressed]}
            >
              <Text style={[styles.viewText, on && styles.viewTextOn]}>{c.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </WalkAnchor>
  );
}

const SECTIONS = [
  { key: 'fundamentals' as const, title: 'AUDIO FUNDAMENTALS', note: 'Free to start' },
  { key: 'training' as const, title: 'ADVANCED TRAINING LABS', note: 'Members only' },
];

/** The subject's description under its name (SH-44 = LM-03), or '' when its
 *  only tile already shows the same words (checker F9, 2026-11-15: Phase's
 *  line showed twice). Pure. */
export function subjectLine(cat: LabCategory): string {
  const tiles = categoryEntries(cat);
  const only = tiles.length === 1 ? tiles[0] : undefined;
  const same = (a?: string) => !!a && a.trim().toLowerCase() === cat.description.trim().toLowerCase();
  return only && same(only.tileBlurb ?? only.blurb) ? '' : cat.description;
}

/** Subject header (glyph + name + count). Tappable (a card, with a chevron) when
 *  the subject is a single hub lab; a plain label when it heads a list of labs. */
function CategoryLabel({ cat, onPress, locked }: { cat: LabCategory; onPress?: () => void; locked?: boolean }) {
  // Purple marks the Calculator Laboratory, matching the purple sigma the
  // glossary already uses to open it (owner 2026-09-17). TEXT AND ICON ONLY:
  // the owner asked for the title and the sigma in purple and everything else
  // left exactly as it was — the card frame, the count subtitle, the chevron
  // and the icon's circle all stay amber. Do not re-widen this.
  const purple = cat.accent === 'purple';
  const inner = (
    <>
      {/* Only the Calculator Laboratory's sigma survives (owner 2026-09-17):
          every other category carried a generic, unapproved emoji, so the
          badge renders only for an accented category. */}
      {purple ? (
        <View style={styles.iconBadgeSm}>
          <Text style={[styles.iconGlyphSm, styles.iconGlyphSmPurple]}>{cat.glyph}</Text>
        </View>
      ) : null}
      {/* SH-44 = LM-03 (2026-11-15; owner: "build waves 1 thru 3"): the
          subject's one-line description under its name, so "Signal" or
          "Modulation" is explained before its tiles. A line in, a line out:
          the count moved up beside the name. */}
      <View style={{ flex: 1 }}>
        <View style={styles.catNameRow}>
          <Text style={[styles.catName, purple && styles.catNamePurple]}>{cat.name}</Text>
          <Text style={styles.catCount}>{categoryCountLabel(cat)}</Text>
        </View>
        {subjectLine(cat) ? <Text style={styles.catDesc}>{subjectLine(cat)}</Text> : null}
      </View>
      {onPress ? <Text style={locked ? styles.lock : styles.rowChevron}>{locked ? '🔒' : '›'}</Text> : null}
    </>
  );
  return onPress ? (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${cat.name}, ${categoryCountLabel(cat)}${locked ? ', Academy members only' : ''}`}
      style={({ pressed }) => [styles.catLabel, styles.catCard, pressed && styles.rowPressed]}
    >
      {inner}
    </Pressable>
  ) : (
    <View style={styles.catLabel}>{inner}</View>
  );
}

/** One uniform lab row — an ACCORDION item (owner 2026-08-07): collapsed =
 *  name + reveal triangle only; expanded = blurb + an explicit [OPEN] button
 *  (never an arrow that could read as another triangle). Dev placeholders
 *  expand to show their note but carry SOON instead of OPEN. */
function LabRow({
  leaf,
  onOpen,
  inset,
  locked,
  freeIncluded,
  expanded,
  onToggle,
}: {
  leaf: LabLeaf;
  onOpen: () => void;
  inset?: boolean;
  locked?: boolean;
  /** Free-tier only: this lab is included free — green row + FREE tag so a
   *  non-member can see what they already get (owner 2026-08-23). Members see
   *  uniform rows (no free/paid distinction). */
  freeIncluded?: boolean;
  expanded: boolean;
  onToggle: () => void;
}) {
  const dev = leaf.status === 'development';
  const showLock = !!locked && !dev; // preview: readable + a small lock, never dimmed
  return (
      // Demoted from a button (QA night 2026-09-01): the row wrapped the
      // real OPEN button — invalid nesting on web, and the outer label
      // swallowed it from screen readers. Semantics live on the name text;
      // its tap bubbles to this wrapper (the ratified Enrollment pattern).
    <Pressable
      onPress={onToggle}
      accessible={false}
      style={({ pressed }) => [
        styles.row,
        !expanded && styles.rowTight,
        inset && styles.rowInset,
        dev && styles.rowDev,
        freeIncluded && styles.rowFree,
        pressed && styles.rowPressed,
      ]}
    >
      <Text style={[styles.rowCaret, freeIncluded && styles.rowCaretFree]}>{expanded ? '▾' : '▸'}</Text>
      <View style={{ flex: 1 }}>
        <Text
          style={[styles.rowName, dev && styles.rowNameDev]}
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          aria-expanded={expanded}
          accessibilityLabel={`${leaf.name}${dev ? `, ${DEV_NOTE}` : ''}${freeIncluded ? ', included free' : ''}, ${expanded ? 'expanded' : 'collapsed'}`}
        >
          {leaf.name}
        </Text>
        {expanded ? (
          <>
            <Text style={styles.rowBlurb}>{leaf.blurb}</Text>
            {dev ? <Text style={styles.devNote}>{DEV_NOTE}</Text> : null}
          </>
        ) : null}
      </View>
      {expanded ? (
        dev ? (
          <Text style={styles.soon}>PLANNED</Text>
        ) : (
          <Pressable
            onPress={onOpen}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={
              showLock ? `${leaf.name}, Academy members only — open the preview` : `Open ${leaf.name}`
            }
            style={({ pressed }) => [styles.openBtn, pressed && styles.rowPressed]}
          >
            <Text style={styles.openBtnText}>{showLock ? '🔒 OPEN' : 'OPEN'}</Text>
          </Pressable>
        )
      ) : dev ? (
        <Text style={styles.soon}>PLANNED</Text>
      ) : showLock ? (
        <Text style={styles.lock}>🔒</Text>
      ) : freeIncluded ? (
        <Text style={styles.freeTag}>FREE</Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.screenBg },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingBottom: 10 },
  back: { fontFamily: fonts.oswaldSemiBold, fontSize: 30, color: colors.textSub, marginTop: -4, paddingRight: 2 },
  title: { fontFamily: fonts.oswaldSemiBold, fontSize: 15.5, letterSpacing: 0.8, color: colors.textPrimary },
  subtitle: { fontFamily: fonts.barlowRegular, fontSize: 12.5, color: colors.textSub, marginTop: 1 },
  accuracyNote: { flexShrink: 0 },
  scroll: { padding: 16, paddingBottom: 28, gap: 16 },
  intro: { fontFamily: fonts.barlowRegular, fontSize: 14.5, lineHeight: 21, color: colors.textSecondary, marginBottom: 2 },

  // Top-level section (Audio Fundamentals / Training Lab).
  section: { gap: 8 },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    borderBottomWidth: 1.5,
    borderBottomColor: 'rgba(255,198,77,.35)',
    paddingBottom: 5,
    marginBottom: 2,
  },
  sectionTitle: { fontFamily: fonts.oswaldSemiBold, fontSize: 16, letterSpacing: 1.6, color: colors.amber },
  sectionNote: { fontFamily: fonts.oswaldSemiBold, fontSize: 10.5, letterSpacing: 1.2, color: colors.textSub },

  catBlock: { gap: 8, marginTop: 4 },
  // Glass tile grid (owner 2026-09-30) — two a row on phones, three on tablets.
  // Packed from the left (a 2-lab category on a 3-column tablet row must not
  // push its tiles to the two edges).
  tileGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-start', columnGap: 8, rowGap: 10 },
  tilePanelPhone: { padding: 7 },
  tileHalf: { width: '48.5%' },
  tileThird: { width: '32%' },
  tileQuarter: { width: '24%' },
  tileFull: { width: '100%' },
  tileFace: { minHeight: 118, padding: 12, gap: 5, backgroundColor: '#101116' },
  tileName: { fontFamily: fonts.oswaldSemiBold, fontSize: 15, letterSpacing: 0.4, color: colors.amber },
  tileSub: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 16, color: '#d4d6da', flexGrow: 1 },
  tileTagLock: { fontFamily: fonts.oswaldSemiBold, fontSize: 10.5, letterSpacing: 1.2, color: colors.textSub },
  tileCount: { fontFamily: fonts.oswaldMedium, fontSize: 12, letterSpacing: 0.6, color: colors.amberLabel },
  /** START HERE (2026-11-14): a small amber pill over the first lab's name. */
  startHere: {
    alignSelf: 'flex-start',
    fontFamily: fonts.oswaldSemiBold,
    fontSize: 10.5,
    letterSpacing: 1.2,
    color: '#0c0c0c',
    // GREEN (owner 2026-11-29: "color 'start here' green so it is more
    // noticeable"): the app's green token; dark text on it ≈ 11:1 contrast,
    // and Low-Light's wash dims it like every other static color.
    backgroundColor: colors.green,
    borderRadius: 4,
    overflow: 'hidden',
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  /** ✓ DONE (2026-11-14): quiet, no counts. */
  doneTag: { fontFamily: fonts.oswaldSemiBold, fontSize: 10.5, letterSpacing: 1.2, color: colors.green },

  // BY CATEGORY / LEARNING PATH (2026-11-29; mockup
  // Downloads/2026-11-29_LAB_LEARNING_PATH_MOCKUP.html).
  viewSwitch: { flexDirection: 'row', borderWidth: 1.5, borderColor: colors.amber, borderRadius: 10, overflow: 'hidden' },
  viewHalf: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8, paddingVertical: 6 },
  viewHalfOn: { backgroundColor: colors.amber },
  viewHalfPressed: { backgroundColor: '#1f1a0e' },
  viewText: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 1.2, color: colors.amber, textAlign: 'center' },
  viewTextOn: { color: '#0c0c0c' },
  /** The one line under the intro in path view. */
  pathLine: {
    fontFamily: fonts.barlowRegular,
    fontSize: 13,
    lineHeight: 18,
    color: colors.textSub,
    borderLeftWidth: 2,
    borderLeftColor: colors.amberLabel,
    paddingLeft: 8,
  },
  pathTopLine: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  /** The step number: amber, green on dark once done. */
  stepBadge: {
    minWidth: 22,
    minHeight: 22,
    borderRadius: 11,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.amber,
  },
  stepBadgeDone: { backgroundColor: '#163a20' },
  stepNum: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, color: '#0c0c0c' },
  stepNumDone: { color: colors.green },
  /** UP NEXT: START HERE's shape, outlined instead of filled. */
  upNext: {
    alignSelf: 'flex-start',
    fontFamily: fonts.oswaldSemiBold,
    fontSize: 10.5,
    letterSpacing: 1.2,
    color: colors.amber,
    borderWidth: 1,
    borderColor: colors.amber,
    borderRadius: 4,
    overflow: 'hidden',
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  /** REQUIRED / REQUIRED LESSONS (2026-11-29, HOLD 2): UP NEXT's shape, in
   *  the Labs blue. */
  requiredPill: {
    alignSelf: 'flex-start',
    fontFamily: fonts.oswaldSemiBold,
    fontSize: 10.5,
    letterSpacing: 1.2,
    color: colors.blue,
    borderWidth: 1,
    borderColor: colors.blue,
    borderRadius: 4,
    overflow: 'hidden',
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  /** The thin blue frame on a required tile: the GlassTile recess's own rim,
   *  recoloured on every side (its lit rim sets per-side colors). */
  tileRequired: {
    borderWidth: 1.5,
    borderColor: colors.blue,
    borderTopColor: colors.blue,
    borderLeftColor: colors.blue,
    borderRightColor: colors.blue,
    borderBottomColor: colors.blue,
  },
  /** The required-labs line under the intro: the path line, with a blue rule. */
  requiredLine: {
    fontFamily: fonts.barlowRegular,
    fontSize: 13,
    lineHeight: 18,
    color: colors.textSub,
    borderLeftWidth: 2,
    borderLeftColor: colors.blue,
    paddingLeft: 8,
  },
  /** MIKING over a Miking family tile's name (path view only). */
  mikingEyebrow: { fontFamily: fonts.oswaldSemiBold, fontSize: 10.5, letterSpacing: 1.4, color: colors.amberLabel },

  // Subject header (its labs are the tappable rows beneath).
  catLabel: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 2 },
  // A hub subject is a single tappable card that opens its own lab.
  catCard: {
    paddingTop: 0,
    minHeight: 56,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,198,77,.42)',
    backgroundColor: '#17140c',
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  /**
   * The sigma's slot. Owner 2026-09-17 removed the ring around it: the badge
   * was an amber circle from when every category carried an emoji, and a lone
   * purple sigma inside an amber ring read as two brands arguing.
   *
   * The 30×30 box stays, without border or fill, so the sigma keeps its gutter
   * and the category names below it stay on the same left edge.
   */
  iconBadgeSm: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconGlyphSm: { fontFamily: fonts.oswaldSemiBold, fontSize: 14, color: colors.amber },
  // Sigma reads better a shade larger than a 14pt emoji did.
  iconGlyphSmPurple: { color: colors.purple, fontSize: 16 },
  catNamePurple: { color: colors.purple },
  // Category names are AMBER and larger to read as titles (owner 2026-08-10) —
  // Sound, Signal, Equalization…
  catName: { fontFamily: fonts.oswaldSemiBold, fontSize: 17, letterSpacing: 1, color: colors.amber },
  catCount: { fontFamily: fonts.oswaldSemiBold, fontSize: 10, letterSpacing: 1, color: colors.amberLabel, marginTop: 1 },
  /** Name and count on one line (SH-44 / LM-03). */
  catNameRow: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 10 },
  /** The subject's one-line description (SH-44 / LM-03). */
  catDesc: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17, color: colors.textSub, marginTop: 1 },

  // Uniform lab rows — same size for every topic (hub or single lab).
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 64,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,198,77,.42)',
    backgroundColor: '#17140c',
    paddingVertical: 11,
    paddingHorizontal: 12,
  },
  rowInset: { marginLeft: 12 },
  rowTight: { minHeight: 48, paddingVertical: 9 },
  // Free-included lab (free tier only): green frame + tint so it reads as "yours."
  rowFree: { borderColor: 'rgba(55,224,95,.5)', backgroundColor: '#0f1712' },
  rowCaret: { fontFamily: fonts.oswaldSemiBold, fontSize: 14, color: colors.amber, width: 14, textAlign: 'center' },
  rowCaretFree: { color: colors.green },
  freeTag: { fontFamily: fonts.oswaldSemiBold, fontSize: 10.5, letterSpacing: 1.2, color: colors.green, paddingHorizontal: 4 },
  // Revealed OPEN button is GREEN (owner 2026-08-10) — the "go" affordance on
  // the one row that's open.
  openBtn: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(55,224,95,.6)',
    backgroundColor: '#0c1a10',
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  openBtnText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1, color: colors.green },
  rowPressed: { backgroundColor: '#1f1a0e' },
  rowDev: { borderColor: '#2a2a2e', backgroundColor: '#121214' },
  rowName: { fontFamily: fonts.oswaldSemiBold, fontSize: 14.5, letterSpacing: 0.4, color: colors.textPrimary },
  rowNameDev: { color: colors.textSub },
  rowBlurb: { fontFamily: fonts.barlowRegular, fontSize: 12, lineHeight: 16, color: colors.textSub, marginTop: 2 },
  devNote: { fontFamily: fonts.oswaldSemiBold, fontSize: 10, letterSpacing: 1, color: '#7a7c80', marginTop: 4 },
  soon: { fontFamily: fonts.oswaldSemiBold, fontSize: 10, letterSpacing: 1.2, color: '#7a7c80', paddingHorizontal: 4 },
  rowChevron: { fontFamily: fonts.oswaldSemiBold, fontSize: 20, color: colors.amber, paddingHorizontal: 4 },
  lock: { fontSize: 15, paddingHorizontal: 4 },
});
