/**
 * MixingGuidesHubScreen — route `MixingGuides` (owner 2026-10-07: "a written
 * reference … 50 different music styles … for mixing engineers to understand
 * and mix/balance/successfully make their audience get what they expect").
 *
 * The 50 styles in the owner's index order (ranked by listening reach — the
 * index has no families), on the same animated two-column push-button grid
 * as the Labs menu and the Miking family hubs (GlassTile / GlassPanel: two
 * across on a phone; on a tablet the menu takes the width — three across,
 * four once the window is landscape-wide, as EarLabScreen does). A quick
 * filter narrows the grid by style name, mix priority or origin.
 *
 * Each tile: number, style, its "mix priority #1" line and ✓ READ. The count
 * line reads "n read" (no total; ✓ ALL READ when done) — lab-local progress (readProgress.ts). A failed
 * progress read says so (D51) and every guide still opens. Members-only
 * gating is the navigator's (MemberGated + withMembershipPreview).
 */
import { memo, useCallback, useDeferredValue, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions, type GestureResponderEvent, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent, type StyleProp, type ViewStyle } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts } from '../../../theme/tokens';
import { cardColumn, readingText } from '../../../theme/readingColumn';
import { useIsTablet, useWideOnTablet } from '../../../theme/useIsTablet';
import { fitValue } from '../../../theme/legibility';
import type { RootStackParamList } from '../../../navigation/types';
import { GlassPanel, GlassTile } from '../../tools/GlassTile';
import { LabHeader } from '../kit/LabNavBar';
import { ProNoteButton } from '../../../features/lab/ProNote';
import { ProgressLoadingNote, ProgressUnreadableNote } from '../kit/ProgressUnreadableNote';
import { MIXING_GUIDE_INDEX, type MixingGuideEntry } from './data/index';
import { STARTING_POINTS_LINE } from './data/types';
import { filterGuides, readCountLine } from './guideSearch';
import { useGuidesHydrated, useGuidesRead, useGuidesUnreadable } from './readProgress';
import { GuideWorldMap, ShowMapButton } from './GuideWorldMap';
import { WORLD_ASPECT } from './data/worldMap';
// Screen Guide (owner 2026-10-31): the hub's "this screen, explained".
import { ScreenGuideHost } from '../../../features/lab/screenGuide';
import { MIXING_GUIDES_HUB_GUIDE } from './mixingGuidesScreenGuides';

const TOUCH = Platform.OS !== 'web';
export function MixingGuidesHubScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const tablet = useIsTablet();
  const wide = useWideOnTablet();
  const { width: winW, height: winH } = useWindowDimensions();
  const tabletTile = winW >= 1100 ? styles.tileQuarter : styles.tileThird;
  const [query, setQuery] = useState('');
  // The field echoes at once; the grid follows at low priority (deferred).
  const deferredQuery = useDeferredValue(query);
  const shown = useMemo(() => filterGuides(MIXING_GUIDE_INDEX, deferredQuery), [deferredQuery]);
  // Hunt 2026-10-07 (timing): the 50 tiles stay MOUNTED and a filtered-out
  // tile is only hidden — a keystroke used to unmount/remount the animated
  // tiles (181 ms for the first letter, 167 ms to clear on desktop dev).
  const shownIds = useMemo(() => new Set(shown.map((g) => g.id)), [shown]);
  const openGuide = useCallback((id: string) => navigation.navigate('MixingGuide', { id }), [navigation]);
  const progress = useGuidesRead();
  const hydrated = useGuidesHydrated();
  const unreadable = useGuidesUnreadable();
  const read = useMemo(() => new Set(progress.read), [progress.read]);
  const readCount = MIXING_GUIDE_INDEX.filter((g) => read.has(g.id)).length;
  const total = MIXING_GUIDE_INDEX.length;

  // ── The world map (owner 2026-10-07/08): pinned above the list.
  //  - PRESS / SWIPE: only the card the finger is pressing is lit, held for
  //    the whole drag; lifting the finger clears the map.
  //  - TAP: opens the guide at once (owner 2026-10-23: "opening needs to be
  //    more straight forward" — the 1 s map flash before opening is gone).
  //  - HOVER (web / iPad pointer) lights the card under the pointer.
  const [activeId, setActiveId] = useState<string | null>(null);
  const [mapHidden, setMapHidden] = useState(false);
  const mapW = Math.round(Math.min(winW - 32, 560, winH * 0.26 * WORLD_ASPECT));
  const activeTitle = activeId ? MIXING_GUIDE_INDEX.find((g) => g.id === activeId)?.title ?? null : null;
  const tileBox = useRef(new Map<string, { x: number; y: number; w: number; h: number }>()).current;
  const grid = useRef({ x: 0, y: 0 });
  const scrollBox = useRef<View>(null);
  const scrollWin = useRef({ x: 0, y: 0 });
  const scrollY = useRef(0);
  // Coming back to the list: no country is lit until a finger is on a card.
  useFocusEffect(useCallback(() => {
    setActiveId(null);
  }, []));
  // One tap can reach selectGuide twice — from the list's own tap detector
  // and from the card's press — so a repeat for the same card within 450 ms is
  // the same tap, not a second one (owner 2026-10-08: "clicking … is being
  // ignored sometimes").
  const lastSelect = useRef({ id: '', t: 0 });
  const selectGuide = useCallback((id: string) => {
    const now = Date.now();
    if (lastSelect.current.id === id && now - lastSelect.current.t < 450) return;
    lastSelect.current = { id, t: now };
    openGuide(id);
  }, [openGuide]);
  const hideMap = useCallback(() => setMapHidden(true), []);
  const onTileLayout = useCallback((id: string, e: LayoutChangeEvent) => {
    const { x, y, width, height } = e.nativeEvent.layout;
    tileBox.set(id, { x, y, w: width, h: height });
  }, [tileBox]);
  const onTileHoverOut = useCallback(() => setActiveId(null), []);
  const onTilePoint = useCallback((id: string) => setActiveId(id), []);
  const measureScroll = useCallback(() => {
    scrollBox.current?.measureInWindow((x, y) => { scrollWin.current = { x, y }; });
  }, []);
  // The card under a point on screen (in the list's own coordinates).
  const tileAt = useCallback((pageX: number, pageY: number) => {
    const cx = pageX - scrollWin.current.x - grid.current.x;
    const cy = pageY - scrollWin.current.y + scrollY.current - grid.current.y;
    return MIXING_GUIDE_INDEX.find((g) => {
      const b = tileBox.get(g.id);
      return shownIds.has(g.id) && b && b.h > 0 && cx >= b.x && cx <= b.x + b.w && cy >= b.y && cy <= b.y + b.h;
    });
  }, [shownIds, tileBox]);
  // Owner 2026-10-08: ONLY the card the finger is pressing is lit. The card it
  // LANDS on stays selected while the finger is down, even as the list scrolls
  // under it (it used to follow whichever card slid under the finger); lifting
  // the finger clears the map (touch end, or the end of a drag — not touch
  // CANCEL, which Android sends when the scroll takes the gesture over). Read on touch-down, not press-in: a quick swipe
  // never fires press-in.
  // TAPS THAT GOT LOST: a finger that moves a few pixels during a tap makes the
  // list take the gesture as a scroll, which cancels the card's press — the tap
  // was ignored. The list now recognises a tap itself (lands and lifts on the
  // same card, moved < 10 px, under 700 ms) and opens that card.
  const down = useRef<{ x: number; y: number; t: number; id: string | null } | null>(null);
  // A TAP THAT STOPS A FLING IS NOT A TAP ON A CARD (toddler P1 2026-12-01):
  // a finger laid on the list while it was still gliding only stops it (a
  // card's own press never fires then), but the tap detector above opened
  // whichever guide was under the finger — read from a scroll offset up to
  // 100 ms old, so sometimes a neighbour. Such a touch now opens nothing.
  const flinging = useRef(false);
  const onFinger = useCallback((e: GestureResponderEvent) => {
    const { pageX, pageY } = e.nativeEvent;
    const hit = tileAt(pageX, pageY);
    const stopsFling = flinging.current;
    down.current = { x: pageX, y: pageY, t: Date.now(), id: hit && !stopsFling ? hit.id : null };
    if (mapHidden) return;
    setActiveId(hit ? hit.id : null);
  }, [mapHidden, tileAt]);
  const onFingerEnd = useCallback((e: GestureResponderEvent) => {
    const d = down.current;
    down.current = null;
    // The glide is over once a finger has stopped it (a momentum end can go
    // missing on Android: never leave the flag set past this touch).
    flinging.current = false;
    if (d && d.id) {
      const { pageX, pageY } = e.nativeEvent;
      const still = Math.abs(pageX - d.x) < 10 && Math.abs(pageY - d.y) < 10 && Date.now() - d.t < 700;
      if (still) { selectGuide(d.id); return; }
    }
    onFingerUp();
  }, [selectGuide]); // eslint-disable-line react-hooks/exhaustive-deps
  const onFingerUp = useCallback(() => setActiveId(null), []);
  // A new drag ends any glide too: iOS sends no momentum end when a finger
  // stops the glide and then drags, and a slow release starts no new one, so
  // the flag would swallow the next real tap (checker P1 2026-12-01).
  const onDragStart = useCallback(() => {
    flinging.current = false;
    measureScroll();
  }, [measureScroll]);
  const onFlingStart = useCallback(() => {
    flinging.current = true;
  }, []);
  const onFlingEnd = useCallback(() => {
    flinging.current = false;
  }, []);
  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollY.current = e.nativeEvent.contentOffset.y;
  }, []);
  return (
    <View style={[styles.root, { paddingTop: insets.top + 10 }]}>
      {/* Screen Guide host (no Rack Unit: bottom-card steps). ACCURACY CHIP
          RULE (owner 2026-10-31): the menu shows no measurement, so it has
          no chip; the ⓘ is the header's only key. */}
      <ScreenGuideHost regions={false} resetKey="hub">
      <LabHeader title="MIXING GUIDES" subtitle={`${total} music styles — what the audience expects, and where to start the mix`} guide={MIXING_GUIDES_HUB_GUIDE} />
      {mapHidden ? (
        <ShowMapButton onShow={() => setMapHidden(false)} />
      ) : (
        <GuideWorldMap activeId={activeId} activeTitle={activeTitle} width={mapW} touch={TOUCH} onHide={hideMap} />
      )}
      <View ref={scrollBox} style={styles.scrollBox} onLayout={measureScroll}>
      <ScrollView
        onTouchStart={onFinger}
        onTouchEnd={onFingerEnd}
        onScroll={onScroll}
        scrollEventThrottle={100}
        onScrollBeginDrag={onDragStart}
        onScrollEndDrag={onFingerUp}
        onMomentumScrollBegin={onFlingStart}
        onMomentumScrollEnd={onFlingEnd}
        contentContainerStyle={[styles.scroll, cardColumn, wide, { paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {/* MG-06 (owner 2026-11-15: "build waves 1 thru 3", D62): the top
            line now says where a total beginner starts. The section list it
            used to spell out is shorter, so the line is no longer. */}
        <Text style={[styles.intro, wide && readingText]}>
          One guide per style: what its audience listens for, then the mix, section by section, from balance to reference recordings. New to mixing? Open Pop first: every guide has the same layout.
        </Text>
        <Text style={[styles.note, wide && readingText]}>{STARTING_POINTS_LINE}</Text>
        {/* The Mixing-family note (owner 2026-10-07): a small link on the first page. */}
        <ProNoteButton />

        <View style={[styles.searchWrap, wide && readingText]}>
          <Text style={styles.searchIcon} accessible={false}>⌕</Text>
          <TextInput
            style={styles.search}
            value={query}
            onChangeText={setQuery}
            placeholder="Find a style — salsa, metal, k-pop…"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            accessibilityLabel="Find a style"
          />
          {query ? (
            <Pressable onPress={() => setQuery('')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Clear the search">
              <Text style={styles.clear}>✕</Text>
            </Pressable>
          ) : null}
        </View>

        <View style={styles.countRow}>
          {unreadable ? (
            <ProgressUnreadableNote style={{ flex: 1 }} />
          ) : !hydrated ? (
            <ProgressLoadingNote />
          ) : (
            <Text style={[styles.count, readCount === total && { color: colors.green }]} {...fitValue(13)}>
              {readCountLine(readCount, total)}
            </Text>
          )}
          {query ? <Text style={styles.matches} {...fitValue(12)}>{`${shown.length} match${shown.length === 1 ? '' : 'es'}`}</Text> : null}
        </View>

        {shown.length === 0 ? (
          <Text style={styles.empty}>No style matches “{deferredQuery}”. Try a shorter word, or clear the search to see all {total}.</Text>
        ) : null}
        <View onLayout={(e) => { grid.current = { x: e.nativeEvent.layout.x, y: e.nativeEvent.layout.y }; }}>
        <GlassPanel style={[styles.tileGrid, !tablet && styles.tilePanelPhone, shown.length === 0 && styles.tileHidden]}>
            {MIXING_GUIDE_INDEX.map((g) => (
              <HubTile key={g.id} g={g} done={read.has(g.id)} hidden={!shownIds.has(g.id)} tileStyle={tablet ? tabletTile : styles.tileHalf} onOpen={selectGuide} onPoint={onTilePoint} onHoverOut={onTileHoverOut} onTileLayout={onTileLayout} />
            ))}
          </GlassPanel>
        </View>
      </ScrollView>
      </View>
      </ScreenGuideHost>
      {/* BM-04 (owner 2026-11-15: "build waves 1 thru 3", D62): "Knowing When
          to Bring In a Pro" no longer opens by itself on arrival; the small
          link under the intro lines opens it. */}
    </View>
  );
}

/** One tile, memoised: a keystroke or a ✓ elsewhere re-renders only the
 *  tiles whose props changed. A filtered-out tile is hidden, not unmounted. */
const HubTile = memo(function HubTile({
  g,
  done,
  hidden,
  tileStyle,
  onOpen,
  onPoint,
  onHoverOut,
  onTileLayout,
}: {
  g: MixingGuideEntry;
  done: boolean;
  hidden: boolean;
  tileStyle: StyleProp<ViewStyle>;
  onOpen: (id: string) => void;
  /** The map lights this style (hover, or a finger landing on the tile). */
  onPoint: (id: string) => void;
  onHoverOut: () => void;
  onTileLayout: (id: string, e: LayoutChangeEvent) => void;
}) {
  return (
    <GlassTile
      style={hidden ? [tileStyle, styles.tileHidden] : tileStyle}
      glassStyle={styles.tileFace}
      onPress={() => onOpen(g.id)}
      onTouchStart={() => onPoint(g.id)}
      onHoverIn={() => onPoint(g.id)}
      onHoverOut={onHoverOut}
      onLayout={(e) => onTileLayout(g.id, e)}
      accessibilityLabel={`${g.num}. ${g.title}. Mix priority: ${g.line}.${done ? ' Read.' : ''}`}
    >
      <Text style={styles.tileNum} {...fitValue(11)}>{String(g.num).padStart(2, '0')}</Text>
      <Text style={styles.tileName}>{g.title}</Text>
      <Text style={styles.tileSub} numberOfLines={4}>{g.line}</Text>
      {done ? <Text style={styles.tileRead} {...fitValue(11)}>✓ READ</Text> : null}
    </GlassTile>
  );
});

const styles = StyleSheet.create({
  tileHidden: { display: 'none' },
  root: { flex: 1, backgroundColor: colors.screenBg },
  scrollBox: { flex: 1 },
  scroll: { paddingHorizontal: 16, paddingTop: 6, gap: 12 },
  intro: { color: colors.textSecondary, fontFamily: fonts.barlowRegular, fontSize: 14.5, lineHeight: 21 },
  note: { color: colors.textSub, fontFamily: fonts.barlowRegular, fontSize: 13, lineHeight: 18 },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: '#3a3d4a',
    backgroundColor: '#17181d',
    paddingHorizontal: 12,
  },
  searchIcon: { fontFamily: fonts.oswaldSemiBold, fontSize: 17, color: colors.textSub },
  search: { flex: 1, fontFamily: fonts.barlowMedium, fontSize: 15, color: colors.textPrimary, paddingVertical: 10 },
  clear: { fontFamily: fonts.oswaldSemiBold, fontSize: 15, color: colors.textSub },
  countRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, minHeight: 20 },
  count: { fontFamily: fonts.oswaldMedium, fontSize: 13, letterSpacing: 0.8, color: colors.amberLabel },
  matches: { fontFamily: fonts.oswaldMedium, fontSize: 12, letterSpacing: 0.6, color: colors.textSub },
  empty: { color: colors.textSecondary, fontFamily: fonts.barlowRegular, fontSize: 14, lineHeight: 20 },
  // The Labs menu's tile grid (EarLabScreen): the panel, its thinner phone
  // margin, the tile widths and the tile face.
  tileGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-start', columnGap: 8, rowGap: 10 },
  tilePanelPhone: { padding: 7 },
  tileHalf: { width: '48.5%' },
  // Hunt 2026-10-07 R2: 32% / 24% left a ~35 px empty strip on the right of
  // the iPad grid (left margin 12). Sized to close it and still fit at 768.
  tileThird: { width: '32.4%' },
  tileQuarter: { width: '24.2%' },
  tileFace: { minHeight: 118, padding: 12, gap: 4, backgroundColor: '#101116' },
  tileNum: { fontFamily: fonts.mono, fontSize: 11, color: colors.textSub },
  tileName: { fontFamily: fonts.oswaldSemiBold, fontSize: 15, letterSpacing: 0.4, color: colors.amber },
  tileSub: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 16, color: '#d4d6da', flexGrow: 1 },
  tileRead: { fontFamily: fonts.oswaldMedium, fontSize: 11, letterSpacing: 1, color: colors.green },
});
