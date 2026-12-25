/**
 * GalleryScreen — Cymatics Lab › PATTERN GALLERY & ART STUDIO (spec §4,
 * Phase 4). ONE route, four modes (owner decisions 1–3, 2026-09-17):
 *
 *   BROWSE   every pattern saved from the three studios — filter, favourite,
 *            select 2–4 to compare;
 *   OPEN     one pattern: the figure as line art on its object, its name and
 *            notes, the settings it came from, OPEN IN STUDIO (the exact
 *            configuration comes back), COLOUR, DUPLICATE, DELETE, EXPORT;
 *   ART      the same screen becomes the art board (GalleryArt, Rack Unit);
 *   COMPARE  2 or 4 on one canvas (GalleryCompare), with the data under it.
 *
 * Numeric state lives in ape:cymatics:patterns:v1 and is never touched by
 * colouring; artwork lives apart in ape:cymatics:artwork:v1 (patternStore).
 * Every figure here is drawn from the pattern's state through the studios'
 * own science chain (patternField) — nothing is stored as a picture.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { useFocusEffect, useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { BACK_GLYPH_MAX_SCALE, colors, fonts } from '../../../theme/tokens';
import { CARD_MAX_W, WIDE_MAX_W, cardColumn, wideColumn } from '../../../theme/readingColumn';
import { gridColumns, isTabletWindow } from '../../../theme/tablet';
import { GuidedLessonSheet, getLabLesson } from '../../../features/lab/guidedLessons';
import { ScreenGuideHintAnchor, ScreenGuideHost, ScreenGuideKey } from '../../../features/lab/screenGuide';
import { CYMATICS_GALLERY_GUIDES } from './cymaticsScreenGuides';
import { formatHz } from '../../../features/cymatics/music';
import { ART_N } from '../../../features/cymatics/figure';
import { patternGeometry, patternReadout, type PatternGeometry } from '../../../features/cymatics/patternField';
import { blankArtwork, patternStore, patternsUnreadable, usePatterns, type Artwork, type SavedPattern, type StudioId } from '../../../features/cymatics/patternStore';
import type { RootStackParamList } from '../../../navigation/types';
import { LabChip } from '../LabShell';
import { ExportPanel } from './ExportPanel';
import { GalleryArt } from './GalleryArt';
import { CompareCanvas, CompareTable, type CompareItem } from './GalleryCompare';
import { PatternFigure } from './PatternFigure';
import { confirmDialog, notify } from '../../../lib/confirm';
import { goToCymatics } from './goToCymatics';
import { safeGoBack } from '../../../lib/safeGoBack';
import { useLatchedPress } from '../../../lib/latch';

type Mode = 'browse' | 'open' | 'art' | 'compare';
type Filter = 'all' | StudioId | 'fav';
const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'plate', label: 'Plate' },
  { id: 'liquid', label: 'Dish' },
  { id: 'membrane', label: 'Drum' },
  { id: 'fav', label: '★ Favorites' },
];
const STUDIO_ROUTE: Record<StudioId, 'CymaticsPlateStudio' | 'CymaticsLiquidStudio' | 'CymaticsMembraneStudio'> = { plate: 'CymaticsPlateStudio', liquid: 'CymaticsLiquidStudio', membrane: 'CymaticsMembraneStudio' };
const STUDIO_TAG: Record<StudioId, string> = { plate: 'PLATE', liquid: 'DISH', membrane: 'DRUM' };
/** A failed READ of the pattern list (hunt 4): said in BROWSE and in OPEN. */
const PATTERNS_UNREADABLE = 'Your saved patterns could not be read from this device just now — they are not lost, and nothing is written over them. Leave the gallery and come back to try again.';
const ART_UNREADABLE = 'Your colorings could not be read from this device just now, so the thumbnails may show without them — they are not lost. Leave the gallery and come back to try again.';

// Geometry per (pattern, STATE) — the science chain runs once per distinct
// state; a rename or a note edit does not recompute the field.
//
// LEAST-RECENTLY-USED, and larger than any grid (perf hunt 2026-10-03): the
// cache evicted the OLDEST INSERTED entry at 80, and the grid asks for every
// card in the same order on every render — so with more than 80 saved
// patterns every lookup missed, and each filter tap, favourite or compare
// pick re-ran the science chain for the whole library (3–15 ms a pattern in
// Node, several times that on a phone). A hit now moves to the back; the cap
// covers a large library (a 96² field is ~37 kB).
export const GEOM_CACHE_MAX = 240;
const geomCache = new Map<string, PatternGeometry>();
function geometryFor(p: SavedPattern): PatternGeometry {
  const key = `${p.id}:${JSON.stringify(p.state)}`;
  let g = geomCache.get(key);
  if (g) {
    geomCache.delete(key);
    geomCache.set(key, g);
    return g;
  }
  g = patternGeometry(p.state, ART_N);
  if (geomCache.size >= GEOM_CACHE_MAX) geomCache.delete(geomCache.keys().next().value as string);
  geomCache.set(key, g);
  return g;
}

export function GalleryScreen() {
  const insets = useSafeAreaInsets();
  const { width: ww, height: wh } = useWindowDimensions();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'CymaticsGallery'>>();
  const { patterns, reload, upsert, remove, duplicate } = usePatterns();
  const [mode, setMode] = useState<Mode>(route.params?.id ? 'open' : 'browse');
  const [currentId, setCurrentId] = useState<string | null>(route.params?.id ?? null);
  const [filter, setFilter] = useState<Filter>('all');
  const [selecting, setSelecting] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [artworks, setArtworks] = useState<Record<string, Artwork>>({});
  const [artUnreadable, setArtUnreadable] = useState(false);
  const [lessonKey, setLessonKey] = useState<string | undefined>();
  const [lessonOpen, setLessonOpen] = useState(false);
  const help = (k?: string) => {
    setLessonKey(k);
    setLessonOpen(true);
  };

  // Artwork for every pattern, in one read (thumbnails show the colouring).
  // An artwork that has not changed keeps its OBJECT (perf hunt 2026-10-03):
  // every read parses fresh objects, and a new `artwork` prop defeats the
  // memoised PatternFigure — every coloured thumbnail re-laid its paths and
  // re-rendered its SVG on each arrival and each return to the gallery.
  // Newest read still wins: only the identity of an EQUAL row is kept.
  const loadArt = useCallback(async () => {
    const list = await patternStore().loadArtworks();
    // An UNREADABLE artwork list is not "no colourings" (hunt 12, K2): it
    // used to empty the map, so every thumbnail, the open preview and the
    // export went out uncoloured without a word. The map keeps what it held
    // and the gallery says the colourings could not be read.
    if (patternsUnreadable(list)) {
      setArtUnreadable(true);
      return;
    }
    setArtUnreadable(false);
    setArtworks((prev) => {
      let same = Object.keys(prev).length === list.length;
      const next: Record<string, Artwork> = {};
      for (const a of list) {
        const old = prev[a.patternId];
        if (old && (old === a || JSON.stringify(old) === JSON.stringify(a))) next[a.patternId] = old;
        else {
          next[a.patternId] = a;
          same = false;
        }
      }
      return same ? prev : next;
    });
  }, []);
  // ONE read on arrival (perf hunt 2026-10-03): the focus effect below also
  // runs on the first focus, so a separate mount effect read every artwork
  // twice and re-rendered the grid twice before the learner could tap.
  // Coming back from a studio (SAVE there, or OPEN IN STUDIO from here): the
  // list and the artwork map re-read, so a fresh save is on the grid at once.
  useFocusEffect(
    useCallback(() => {
      void reload();
      void loadArt();
    }, [reload, loadArt]),
  );
  // A studio's "Open the gallery ›" navigates here with the new pattern's id —
  // whether this screen is fresh or already in the stack.
  const paramId = route.params?.id;
  useEffect(() => {
    if (!paramId) return;
    setCurrentId(paramId);
    setMode('open');
    // Keyed on the params OBJECT (bug pass 2026-09-30): the studio's "Open the
    // gallery ›" pops back here, and pressing it again for the SAME pattern
    // (after browsing away) left the id unchanged, so the gallery stayed on
    // the grid. Every popTo brings a new object.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.params]);

  const current = useMemo(() => patterns?.find((p) => p.id === currentId) ?? null, [patterns, currentId]);
  const currentGeom = useMemo(() => (current ? geometryFor(current) : null), [current]);
  const currentArt = current ? (artworks[current.id] ?? null) : null;

  const visible = useMemo(() => {
    const list = patterns ?? [];
    if (filter === 'all') return list;
    if (filter === 'fav') return list.filter((p) => p.favourite);
    return list.filter((p) => p.state.studio === filter);
  }, [patterns, filter]);

  const open = (id: string) => {
    setCurrentId(id);
    setMode('open');
  };
  const back = () => {
    if (mode === 'art') setMode('open');
    else if (mode === 'open' || mode === 'compare') setMode('browse');
    else safeGoBack(navigation);
  };
  // Android hardware BACK walks the modes the same way (an open dock tray
  // registers later and closes itself first). Only while this screen is on
  // top: a studio pushed over the gallery keeps this listener alive, and it
  // used to swallow the first BACK there (bug hunt 2026-09-29).
  useEffect(() => {
    if (mode === 'browse') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!navigation.isFocused()) return false;
      back();
      return true;
    });
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);
  const toggleSelect = (id: string) =>
    setCompareIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : ids.length >= 4 ? ids : [...ids, id]));

  // Every edit here applies to the LATEST stored row, one edit at a time:
  // `current` / `p` are render-time snapshots, so a quick double tap on the
  // star flipped the same stale value twice, and a rename straight after a
  // favourite toggle wrote the old favourite back (bug hunt 2026-09-29).
  const editChain = useRef<Promise<unknown>>(Promise.resolve());
  const editLatest = (id: string, change: (row: SavedPattern) => SavedPattern | null) => {
    editChain.current = editChain.current
      .then(async () => {
        // UNREADABLE is said; MISSING stays silent (final round B,
        // 2026-10-02): getPattern rejects when the list cannot be read, so a
        // rename or notes edit is no longer dropped without a word. A missing
        // row can legitimately mean it was deleted.
        let row: SavedPattern | null;
        try {
          row = await patternStore().getPattern(id);
        } catch {
          notify('Not saved', 'The change could not be saved: your saved patterns could not be read on this device. Try again.');
          return;
        }
        const next = row ? change(row) : null;
        // A write the device refused is said, never silent (full-app run 2,
        // 2026-10-01): the name and notes fields are uncontrolled, so they
        // kept the typed text as if it were saved, and it was gone next visit.
        if (next && !(await upsert(next))) notify('Not saved', `The change to “${row?.name ?? 'this pattern'}” could not be saved on this device. Try again.`);
      })
      .catch(() => undefined);
  };
  // TYPED TEXT IS KEPT WHEN THE FIELD GOES AWAY (evening pass 1, 2026-10-02).
  // The two fields are uncontrolled and wrote only on onEndEditing, which a
  // field never delivers once it has unmounted: typing notes (multiline — no
  // return key closes it) and then tapping ‹ (outside the ScrollView, so the
  // keyboard stays up), "Colour ›" or "Duplicate" left OPEN mode with the
  // field still focused, and the text was dropped without a word. Every
  // keystroke is held here and written when the field leaves the screen.
  const drafts = useRef<{ id: string; name?: string; notes?: string } | null>(null);
  const draft = (id: string, field: 'name' | 'notes', text: string) => {
    if (drafts.current?.id !== id) drafts.current = { id };
    drafts.current[field] = text;
  };
  const flushDrafts = () => {
    const d = drafts.current;
    drafts.current = null;
    if (!d) return;
    if (d.name != null) {
      const n = d.name.trim();
      editLatest(d.id, (row) => (n && n !== row.name ? { ...row, name: n } : null));
    }
    if (d.notes != null) {
      const notes = d.notes;
      editLatest(d.id, (row) => (notes !== row.notes ? { ...row, notes } : null));
    }
  };
  const flushRef = useRef(flushDrafts);
  flushRef.current = flushDrafts;
  // Leaving OPEN mode, switching pattern, or leaving the screen.
  useEffect(() => {
    if (mode !== 'open' || !currentId) return;
    return () => flushRef.current();
  }, [mode, currentId]);
  const toggleFav = (p: SavedPattern) => editLatest(p.id, (row) => ({ ...row, favourite: !row.favourite }));
  // One copy per press: a same-frame double tap used to make two
  // (bug hunt 2026-09-29).
  const duplicating = useRef(false);
  const doDuplicate = () => {
    if (!current || duplicating.current) return;
    duplicating.current = true;
    // The copy carries what is TYPED (evening pass 2, 2026-10-02): the chip
    // keeps the keyboard up, so a name or note still being typed was only
    // flushed when the copy opened — onto the ORIGINAL — and the copy on
    // screen showed the old text, as if what was typed had gone. Written
    // first, and the copy waits for the edit chain.
    const id = current.id;
    flushDrafts();
    void editChain.current
      .then(() => duplicate(id))
      .then((copy) => {
        // A copy the device refused is said (evening pass 3, 2026-10-02):
        // DUPLICATE used to do nothing at all, without a word.
        if (copy) open(copy.id);
        else notify('Not copied', 'The copy could not be saved on this device. Try again.');
      })
      .finally(() => {
        duplicating.current = false;
      });
  };
  // COLOUR › opens the board on what the device HOLDS (evening pass 3,
  // 2026-10-02). The board starts from the gallery's artwork map, which was
  // read once on arrival: tapped before that read landed (or after it failed)
  // the board opened BLANK, and ‹ then COLOUR › fast reopened it on the
  // colouring from before the leave-flush wrote — either way the first stroke
  // saved over the pattern's real colouring. The pattern's artwork is read
  // fresh, after any save still writing; an unreadable one is said and the
  // board stays shut.
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const currentIdRef = useRef(currentId);
  currentIdRef.current = currentId;
  const openArt = useLatchedPress(async () => {
    if (!current) return;
    const id = current.id;
    let a: Artwork | null;
    try {
      a = await patternStore().loadArtwork(id);
    } catch {
      notify('Artwork not read', `The coloring saved for “${current.name}” could not be read on this device, so the art board did not open. Try again.`);
      return;
    }
    if (modeRef.current !== 'open' || currentIdRef.current !== id) return;
    setArtworks((m) => {
      const n = { ...m };
      if (a) n[id] = a;
      else delete n[id];
      return n;
    });
    setMode('art');
  });
  const doDelete = () => {
    if (!current) return;
    confirmDialog(
      'Delete this pattern?',
      `“${current.name}” and its artwork will be removed. This cannot be undone.`,
      'Delete',
      () => {
        void remove(current.id).then((ok) => {
          // A delete that did not reach the device leaves everything as it is
          // and says so (full-app run 1, 2026-10-01): it used to drop the
          // pattern's artwork from the grid and close it as if deleted, while
          // the reload put the row straight back.
          if (!ok) {
            notify('Not deleted', `“${current.name}” could not be removed from this device. Try again.`);
            return;
          }
          setArtworks((m) => {
            const n = { ...m };
            delete n[current.id];
            return n;
          });
          // A deleted pattern leaves the compare selection too: it kept
          // counting toward "COMPARE 2 ›", which then opened on one pattern
          // (bug pass 2026-09-30).
          setCompareIds((ids) => ids.filter((x) => x !== current.id));
          setCurrentId(null);
          setMode('browse');
        });
      },
      { destructive: true },
    );
  };
  const openInStudio = () => {
    if (!current) return;
    // Back to the studio already in the stack, not a second copy of it
    // (bug hunt 2026-09-29); `saved` still lands through its effect.
    goToCymatics(navigation, STUDIO_ROUTE[current.state.studio], { saved: current.id });
  };

  const compareItems: CompareItem[] = useMemo(
    () => compareIds.map((id) => patterns?.find((p) => p.id === id)).filter((p): p is SavedPattern => !!p).map((p) => ({ pattern: p, geometry: geometryFor(p), artwork: artworks[p.id] ?? null })),
    [compareIds, patterns, artworks],
  );

  const title = mode === 'art' ? 'ART STUDIO' : mode === 'compare' ? 'COMPARE' : mode === 'open' && current ? current.name.toUpperCase() : 'PATTERN GALLERY & ART STUDIO';
  const subtitle = mode === 'browse' ? 'Saved patterns from the three studios — reopen, color, compare, print.' : 'Cymatics Lab: Sound Made Visible';
  // Tablet (owner 2026-09-29, tablet pass): the gallery sits in the centred
  // card column and GAINS columns — two squares sized off a 1024 pt window
  // were 490 pt tiles (655 pt in landscape). The open pattern is also held
  // inside the window height so it never runs past the fold sideways. On a
  // portrait phone every number below equals the old one.
  //
  // ⛔ AND THE WHOLE iPAD (owner iPad report 2026-10-06: dead space either
  // side of a capped menu reads as "not designed for iPad"). A tablet takes
  // the wide column and up to six squares a row; a phone is unchanged.
  const tablet = isTabletWindow(ww, wh);
  const contentW = Math.min(ww, tablet ? WIDE_MAX_W : CARD_MAX_W) - 32;
  const cols = gridColumns(contentW, 200, 12, 2, tablet ? 6 : 4);
  const cardW = Math.floor((contentW - 12 * (cols - 1)) / cols);
  const previewW = Math.min(contentW, Math.max(240, wh - 320));

  return (
    <View style={[styles.root, { paddingTop: insets.top + 10 }]}>
      {/* Screen Guide (owner 2026-10-31): the overlay renders as this root's
          last child; a mode change closes an open guide. Regions only on the
          ART board (the one mode drawn on a Rack Unit). */}
      <ScreenGuideHost resetKey={mode} regions={mode === 'art'}>
      <ScreenGuideHintAnchor>
      <View style={styles.header}>
        <Pressable onPress={back} hitSlop={10} accessibilityRole="button" accessibilityLabel="Back">
          <Text style={styles.back} maxFontSizeMultiplier={BACK_GLYPH_MAX_SCALE}>‹</Text>
        </Pressable>
        <View style={{ flexShrink: 1, flexGrow: 1 }}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        </View>
        {/* The ⓘ explains THIS mode's screen. The gallery shows saved
            simulations — no live mic, no real-world measurement — so the
            accuracy chip gives way to the ⓘ (owner rule 2026-10-31). */}
        <ScreenGuideKey title={mode === 'art' ? 'ART STUDIO' : mode === 'compare' ? 'COMPARE' : 'PATTERN GALLERY'} guide={CYMATICS_GALLERY_GUIDES[mode]} />
      </View>
      </ScreenGuideHintAnchor>

      {mode === 'art' && current && currentGeom ? (
        <GalleryArt
          key={current.id}
          pattern={current}
          geometry={currentGeom}
          initial={currentArt ?? blankArtwork(current.id, ART_N)}
          onArtwork={(a) => setArtworks((m) => ({ ...m, [a.patternId]: a }))}
          onHelp={help}
        />
      ) : (
        <ScrollView contentContainerStyle={[styles.scroll, cardColumn, tablet && wideColumn, { paddingBottom: 32 + insets.bottom }]} keyboardShouldPersistTaps="handled">
          {mode === 'browse' ? (
            <>
              <View style={styles.chips}>
                {FILTERS.map((f) => (
                  <LabChip key={f.id} label={f.label} selected={filter === f.id} onPress={() => setFilter(f.id)} onLongPress={() => help('gallery')} />
                ))}
              </View>
              <View style={styles.rowBetween}>
                <LabChip
                  label={selecting ? `Selecting to compare · ${compareIds.length}/4` : 'Compare…'}
                  selected={selecting}
                  onPress={() => {
                    setSelecting((s) => !s);
                    if (selecting) setCompareIds([]);
                  }}
                  onLongPress={() => help('compare')}
                />
                {selecting ? (
                  <Pressable
                    hitSlop={4}
                    style={[styles.go, compareIds.length < 2 && styles.goOff]}
                    disabled={compareIds.length < 2}
                    onPress={() => setMode('compare')}
                    accessibilityRole="button"
                    accessibilityLabel={compareIds.length < 2 ? 'Pick at least two patterns to compare' : 'Compare the selected patterns'}
                  >
                    <Text style={styles.goText}>{compareIds.length < 2 ? 'PICK 2 – 4' : `COMPARE ${compareIds.length} ›`}</Text>
                  </Pressable>
                ) : null}
              </View>
              {patterns === null ? (
                <Text style={styles.caption}>Loading…</Text>
              ) : patternsUnreadable(patterns) ? (
                // A failed READ is not an empty library (hunt 4, 2026-10-03):
                // it said "NOTHING SAVED YET" over every saved pattern. The
                // list re-reads whenever the gallery comes back into focus.
                <Text style={styles.caption}>{PATTERNS_UNREADABLE}</Text>
              ) : patterns.length === 0 ? (
                <View style={styles.empty}>
                  <Text style={styles.emptyTitle}>NOTHING SAVED YET</Text>
                  <Text style={styles.body}>Every studio has a SAVE key in its header. Press it while a figure is on the plate, in the dish or on the drumhead — the exact experiment is saved here, ready to reopen, color, compare and print.</Text>
                  <View style={styles.chips}>
                    <LabChip label="Open the plate studio ›" selected={false} onPress={() => goToCymatics(navigation, 'CymaticsPlateStudio', {})} />
                    <LabChip label="The dish ›" selected={false} onPress={() => goToCymatics(navigation, 'CymaticsLiquidStudio', {})} />
                    <LabChip label="The drum ›" selected={false} onPress={() => goToCymatics(navigation, 'CymaticsMembraneStudio', {})} />
                  </View>
                </View>
              ) : visible.length === 0 ? (
                <Text style={styles.caption}>No patterns match this filter.</Text>
              ) : (
                <>
                {artUnreadable ? <Text style={styles.caption}>{ART_UNREADABLE}</Text> : null}
                <View style={styles.grid}>
                  {visible.map((p) => {
                    const g = geometryFor(p);
                    const sel = compareIds.includes(p.id);
                    return (
                      <Pressable
                        key={p.id}
                        style={[styles.card, { width: cardW }, selecting && sel && styles.cardSelected]}
                        onPress={() => (selecting ? toggleSelect(p.id) : open(p.id))}
                        onLongPress={() => toggleFav(p)}
                        accessibilityRole="button"
                        accessibilityLabel={`${p.name} — ${STUDIO_TAG[p.state.studio]}, ${formatHz(p.state.hz)}${p.favourite ? ', favorite' : ''}${selecting ? (sel ? ', selected' : ', tap to select') : ''}`}
                        // The ★ key is nested in this card, so on iOS it was
                        // unreachable to a screen reader; it rides here as a
                        // custom action (APE-STUDIO-W/R/S nested-element sweep).
                        accessibilityActions={[{ name: 'favourite', label: p.favourite ? 'Remove from favorites' : 'Add to favorites' }]}
                        onAccessibilityAction={(e) => {
                          if (e.nativeEvent.actionName === 'favourite') toggleFav(p);
                        }}
                      >
                        <View style={styles.thumb}>
                          <PatternFigure geometry={g} artwork={artworks[p.id] ?? null} width={cardW - 2} height={cardW - 2} pad={8} />
                        </View>
                        <View style={styles.cardRow}>
                          <Text style={styles.cardName} numberOfLines={1}>
                            {p.name}
                          </Text>
                          <Pressable onPress={() => toggleFav(p)} hitSlop={8} accessible={false} accessibilityRole="button" accessibilityLabel={p.favourite ? 'Remove from favorites' : 'Add to favorites'}>
                            <Text style={[styles.star, p.favourite && styles.starOn]}>★</Text>
                          </Pressable>
                        </View>
                        <Text style={styles.cardSub}>
                          {STUDIO_TAG[p.state.studio]} · {formatHz(p.state.hz)}
                          {selecting && sel ? ` · ${String.fromCharCode(65 + compareIds.indexOf(p.id))}` : ''}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                </>
              )}
              <Pressable style={styles.lessonRow} onPress={() => help('gallery')} accessibilityRole="button" accessibilityLabel="Open the guided lesson">
                <Text style={styles.lessonRowText}>ⓘ GUIDED LESSON — the gallery and the art studio</Text>
              </Pressable>
            </>
          ) : null}

          {mode === 'open' && current && currentGeom ? (
            <>
              <View style={styles.preview}>
                <PatternFigure geometry={currentGeom} artwork={currentArt} width={previewW} height={Math.round(previewW * Math.max(0.8, Math.min(1.2, currentGeom.aspect)))} />
                <Text style={styles.badge}>{/^(?:A )?SIMULATION/i.test(current.badge) ? current.badge : `SIMULATION · ${current.badge}`}</Text>
              </View>
              {artUnreadable && !currentArt ? <Text style={styles.caption}>{ART_UNREADABLE}</Text> : null}
              <View style={styles.chips}>
                <LabChip label="Open in studio ›" selected={false} onPress={openInStudio} onLongPress={() => help('save_pattern')} />
                <LabChip label="Color ›" selected={false} onPress={openArt} onLongPress={() => help('art_fill')} />
                <LabChip label="Duplicate" selected={false} onPress={doDuplicate} />
                <LabChip label={current.favourite ? '★ Favorited' : '★ Favorite'} selected={current.favourite} onPress={() => toggleFav(current)} />
                <LabChip label="Delete" selected={false} onPress={doDelete} />
              </View>
              <View style={styles.block}>
                <Text style={styles.label}>NAME</Text>
                <TextInput key={`n${current.id}`} defaultValue={current.name} onChangeText={(t) => draft(current.id, 'name', t)} onEndEditing={(e) => { draft(current.id, 'name', e.nativeEvent.text); flushDrafts(); }} style={styles.input} placeholder="Name this pattern" placeholderTextColor={colors.textMuted} maxLength={80} returnKeyType="done" />
                <Text style={styles.label}>NOTES</Text>
                <TextInput key={`t${current.id}`} defaultValue={current.notes} onChangeText={(t) => draft(current.id, 'notes', t)} onEndEditing={(e) => { draft(current.id, 'notes', e.nativeEvent.text); flushDrafts(); }} onBlur={() => undefined} style={[styles.input, styles.inputMulti]} placeholder="What you were testing, what you saw…" placeholderTextColor={colors.textMuted} multiline maxLength={600} />
              </View>
              <Readout pattern={current} />
              <ExportPanel subject={{ kind: 'pattern', pattern: current, geometry: currentGeom, artwork: currentArt }} onHelp={help} />
              <Pressable style={styles.lessonRow} onPress={() => help('gallery')} accessibilityRole="button" accessibilityLabel="Open the guided lesson">
                <Text style={styles.lessonRowText}>ⓘ GUIDED LESSON — long-press any control for its own entry</Text>
              </Pressable>
            </>
          ) : null}
          {/* OPEN with no pattern to show (hunt 5, 2026-10-03): a studio's
              "Open the gallery ›" lands here in OPEN mode, and while the list
              was loading, or when its READ FAILED, the screen was BLANK — the
              hunt-4 unreadable notice covered BROWSE only. */}
          {mode === 'open' && !current ? (
            <Text style={styles.caption}>{patterns === null ? 'Loading…' : patternsUnreadable(patterns) ? PATTERNS_UNREADABLE : 'This pattern is not in the gallery anymore. Tap ‹ to see every saved pattern.'}</Text>
          ) : null}

          {mode === 'compare' ? (
            compareItems.length < 2 ? (
              <Text style={styles.caption}>Pick two to four patterns in the gallery to compare them.</Text>
            ) : (
              <>
                <View style={styles.preview}>
                  <CompareCanvas items={compareItems} width={contentW - 20} />
                </View>
                <CompareTable items={compareItems} />
                <View style={styles.chips}>
                  <LabChip
                    label="Edit selection ‹"
                    selected={false}
                    onPress={() => {
                      setSelecting(true);
                      setMode('browse');
                    }}
                  />
                  <LabChip label="What am I looking at?" selected={false} onPress={() => help('compare')} />
                </View>
                <ExportPanel subject={{ kind: 'compare', items: compareItems }} onHelp={help} />
              </>
            )
          ) : null}
        </ScrollView>
      )}
      <GuidedLessonSheet visible={lessonOpen} lesson={getLabLesson('cymatics')} controlKey={lessonKey} onClose={() => setLessonOpen(false)} />
      </ScreenGuideHost>
    </View>
  );
}

function Readout({ pattern }: { pattern: SavedPattern }) {
  const ro = useMemo(() => patternReadout(pattern.state), [pattern]);
  return (
    <View style={styles.block}>
      <Text style={styles.label}>
        {ro.studioLabel} · {ro.note.label} {ro.note.centsLabel}
      </Text>
      {ro.rows.map((r) => (
        <View key={r.k} style={styles.tr}>
          <Text style={styles.th}>{r.k}</Text>
          <Text style={styles.td}>{r.v}</Text>
        </View>
      ))}
      <Text style={styles.caption}>The values above are the settings this figure was saved with. OPEN IN STUDIO brings back exactly these settings.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.screenBg },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingBottom: 8 },
  back: { fontFamily: fonts.oswaldSemiBold, fontSize: 30, color: colors.textSub, marginTop: -4, paddingRight: 2 },
  title: { fontFamily: fonts.oswaldSemiBold, fontSize: 16, letterSpacing: 1.2, color: colors.textPrimary },
  subtitle: { fontFamily: fonts.barlowRegular, fontSize: 12.5, color: colors.textSub, marginTop: 1 },
  scroll: { padding: 16, paddingTop: 8, paddingBottom: 32, gap: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' },
  go: { borderRadius: 8, borderWidth: 1.5, borderColor: 'rgba(55,224,95,.7)', backgroundColor: '#0d1a11', paddingHorizontal: 14, paddingVertical: 9, minHeight: 40, justifyContent: 'center' },
  goOff: { opacity: 0.4 },
  goText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.2, color: colors.green },
  caption: { fontFamily: fonts.barlowRegular, fontSize: 13.5, lineHeight: 19, color: colors.textSub },
  body: { fontFamily: fonts.barlowRegular, fontSize: 14.5, lineHeight: 21, color: colors.textSecondary },
  empty: { borderRadius: 12, borderWidth: 1, borderColor: '#232329', backgroundColor: '#101014', padding: 14, gap: 10 },
  emptyTitle: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 1.6, color: colors.amber },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  card: { borderRadius: 12, borderWidth: 1, borderColor: '#232329', backgroundColor: '#101014', overflow: 'hidden', paddingBottom: 8 },
  cardSelected: { borderColor: colors.green, borderWidth: 2 },
  thumb: { backgroundColor: '#0b0b10' },
  cardRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 10, paddingTop: 6, gap: 6 },
  cardName: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 0.6, color: colors.textPrimary, flexShrink: 1 },
  cardSub: { fontFamily: fonts.mono, fontSize: 12, color: colors.textSub, paddingHorizontal: 10 },
  star: { fontFamily: fonts.oswaldSemiBold, fontSize: 18, color: '#3a3a44' },
  starOn: { color: colors.amber },
  preview: { borderRadius: 12, borderWidth: 1, borderColor: '#2a2a32', backgroundColor: '#0b0b10', overflow: 'hidden', alignItems: 'center', paddingBottom: 6 },
  badge: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.2, color: 'rgba(255,255,255,0.55)', paddingHorizontal: 10 },
  block: { borderRadius: 10, borderWidth: 1, borderColor: '#232329', backgroundColor: '#101014', padding: 12, gap: 6 },
  label: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.4, color: colors.amber },
  input: { fontFamily: fonts.oswaldMedium, fontSize: 15, color: colors.textPrimary, borderWidth: 1, borderColor: '#2a2a32', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, minHeight: 44, backgroundColor: '#0b0b10' },
  inputMulti: { fontFamily: fonts.barlowRegular, fontSize: 14, lineHeight: 19, minHeight: 72, textAlignVertical: 'top' },
  tr: { flexDirection: 'row', gap: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#2a2a32', paddingVertical: 4 },
  th: { fontFamily: fonts.mono, fontSize: 12, color: colors.textSub, width: 96 },
  td: { fontFamily: fonts.barlowRegular, fontSize: 13, lineHeight: 18, color: colors.textSecondary, flex: 1 },
  lessonRow: { marginTop: 6, borderRadius: 10, borderWidth: 1, borderColor: '#232329', paddingVertical: 12, paddingHorizontal: 14 },
  lessonRowText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.2, color: colors.textSecondary },
});
