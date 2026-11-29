/**
 * SpotTipHost — draws one spot tip (spotTip.ts) on a page with no Rack Unit:
 * the lab menus' BY CATEGORY / LEARNING PATH switch (owner 2026-11-29: "add
 * the walkthrough tip for the switch").
 *
 * The page mounts it as the LAST child of its root view (an overlay over the
 * whole screen, in the screen's own tree: never a native Modal, so the switch
 * under it still takes the tap):
 *
 *   {section ? <SpotTipHost tip={LAB_MENU_SWITCH_TIP} /> : null}
 *
 *   • Shows once per device (ape:intro:walkthroughs, createLocalStore), on the
 *     first visit that is clear: focused, no Low-Light / kill switch, no other
 *     popup up or already shown on this visit, no intro card or lab term owed,
 *     and the control on screen (spotTipMayPresent). Then it waits for the
 *     push to settle and checks Low-Light again.
 *   • Everything is dimmed but the control (the dim takes no touch). Its tap
 *     targets pulse with the house pulse, taking turns (steady outlines with
 *     motion off).
 *   • Moves on (done) on a tap on the control, or GOT IT; SKIP, ✕ and Android
 *     BACK close it (skipped). It never blocks navigation: the header and
 *     every other control stay live under the dim.
 *   • While it is up, every other first-open popup waits (setIntroCardOwed,
 *     setScreenIntroCardBusy), as for every intro card.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts } from '../../../theme/tokens';
import { devBypass } from '../../../config/devMode';
import { useBackWhileFocused } from '../../../lib/useBackWhileFocused';
import { runSoon } from '../../../lib/afterInteractions';
import { rootModalHoldMs, useModalHostOpen } from '../../../components/DimModal';
import { areOverlaysSuppressed, useOverlaysSuppressed } from '../../dev/popupSuppressStore';
import { useDecorativeMotion } from '../../settings/decorativeMotion';
import { useLowLight } from '../../settings/lowLight';
import { labTermSignalId, setIntroCardOwed, useLabTermIntroOwed } from '../../intro/screenIntros';
import { screenIntroBusyId, setScreenIntroCardBusy, useScreenIntroCardBusy } from '../screenGuide/screenIntroCardStore';
import { measureGuideRegion, measureView, type GuideRegionKey } from '../screenGuide/guideRegions';
import { ATTENTION_PULSE_MS } from '../attentionPulse';
import { CARD_GAP, clipRect, dimPanes, glassRect, overlaps, padRect, placeCard, TAP_PAD, type Rect } from './layout';
import { pulseTargets } from './tapTargets';
import { onAnchorTap } from './walkFocus';
import { markWalkAt, markWalkEnded, useWalkEntry } from './walkthroughStore';
import { SPOT_TIP_SETTLE_MS, SPOT_TIP_TEXT, spotTipMayPresent, spotTipOwed, type SpotTip } from './spotTip';
import { TapPulse } from './WalkthroughHost';

const DIM = 'rgba(0,0,0,0.62)';
const REMEASURE_MS = 350;

type Spot = { anchor: Rect; taps: { key: string; rect: Rect }[]; W: number; H: number };

export function SpotTipHost({ tip }: { tip: SpotTip }) {
  const bypass = devBypass('alwaysShowIntros');
  const entry = useWalkEntry(tip.id);
  const owed = spotTipOwed(entry, tip.version, bypass);
  const focused = useIsFocused();
  const suppressed = useOverlaysSuppressed();
  const modalUp = useModalHostOpen();
  const introBusyAny = useScreenIntroCardBusy();
  const labTermFirst = useLabTermIntroOwed();
  const [up, setUp] = useState(false);
  const [busyId] = useState(screenIntroBusyId);
  const [signalId] = useState(labTermSignalId);
  // Another surface's intro card: our own busy flag (while up) is not "another".
  const introBusy = introBusyAny && !up;

  // ONE POPUP PER VISIT: a popup that came on this visit (a dialog, the guest
  // reminder) keeps the tip owed until the next visit. A new focus is a new visit.
  const [popupThisVisit, setPopupThisVisit] = useState(false);
  useEffect(() => {
    if (!focused) setPopupThisVisit(false);
  }, [focused]);
  useEffect(() => {
    if (focused && modalUp && !up) setPopupThisVisit(true);
  }, [focused, modalUp, up]);

  // Is the control on screen? (The combined menu has no switch: never starts.)
  const rootRef = useRef<View>(null);
  const [spot, setSpot] = useState<Spot | null>(null);
  const [anchorShown, setAnchorShown] = useState(false);
  const shownChecking = owed === true && focused && !up;
  useEffect(() => {
    if (!shownChecking) return undefined;
    let live = true;
    const look = () =>
      void measureGuideRegion(tip.anchor as GuideRegionKey).then((r) => {
        if (live) setAnchorShown(!!r && r.y + r.h > 0);
      });
    const soon = runSoon(look);
    const t = setInterval(look, REMEASURE_MS);
    return () => {
      live = false;
      soon.cancel();
      clearInterval(t);
    };
  }, [shownChecking, tip.anchor]);

  const may = spotTipMayPresent({ owed, focused, suppressed, modalUp, popupThisVisit, introBusy, labTermFirst, anchorShown });
  useEffect(() => {
    if (!may || up) return undefined;
    // After the push, and after any popup's closing (rootModalHoldMs).
    const t = setTimeout(() => {
      // Re-checked at the moment it would show: Low-Light may have come on.
      if (areOverlaysSuppressed()) return;
      setUp(true);
      if (!bypass) void markWalkAt(tip.id, tip.version, 0);
    }, SPOT_TIP_SETTLE_MS + rootModalHoldMs());
    return () => clearTimeout(t);
  }, [may, up, bypass, tip.id, tip.version]);

  // While up: every other first-open popup waits.
  useLayoutEffect(() => {
    setIntroCardOwed(signalId, up);
    setScreenIntroCardBusy(busyId, up);
    return () => {
      setIntroCardOwed(signalId, false);
      setScreenIntroCardBusy(busyId, false);
    };
  }, [up, signalId, busyId]);

  const end = (how: 'done' | 'skipped') => {
    setUp(false);
    if (!bypass) void markWalkEnded(tip.id, tip.version, how);
  };
  const endRef = useRef(end);
  endRef.current = end;
  // A tap on the control itself: done (the switch does its own work).
  useEffect(() => {
    if (!up) return undefined;
    return onAnchorTap((id) => {
      if (id === tip.anchor) endRef.current('done');
    });
  }, [up, tip.anchor]);
  // Low-Light coming on, or the page losing focus, takes it down (it stays
  // marked seen: it was shown).
  useEffect(() => {
    if (up && (suppressed || !focused)) setUp(false);
  }, [up, suppressed, focused]);
  useBackWhileFocused(up, () => {
    end('skipped');
    return true;
  });

  // Where the control is while up (the page may scroll under the dim).
  useEffect(() => {
    if (!up) {
      setSpot(null);
      return undefined;
    }
    let live = true;
    const look = async () => {
      const [root, a] = await Promise.all([measureView(rootRef), measureGuideRegion(tip.anchor as GuideRegionKey)]);
      if (!live || !root) return;
      if (!a) {
        setSpot(null);
        return;
      }
      const anchor = { x: a.x - root.x, y: a.y - root.y, w: a.w, h: a.h };
      const taps = tip.tapTargets.flatMap((t) => {
        const box = t.startsWith('box:') ? tip.boxes?.[t.slice(4)] : undefined;
        const r = box ? glassRect(anchor, box) : t === tip.anchor ? anchor : null;
        const c = r ? clipRect(r, root.w, root.h) : null;
        return c ? [{ key: t, rect: padRect(c, box ? 2 : TAP_PAD) }] : [];
      });
      setSpot((prev) => (prev && JSON.stringify(prev) === JSON.stringify({ anchor, taps, W: root.w, H: root.h }) ? prev : { anchor, taps, W: root.w, H: root.h }));
    };
    const soon = runSoon(() => void look());
    const t = setInterval(() => void look(), REMEASURE_MS);
    return () => {
      live = false;
      soon.cancel();
      clearInterval(t);
    };
  }, [up, tip]);

  // The tap targets take turns, one pulse each (steady and together with
  // motion off), exactly as on a walk card the student reads.
  const motion = useDecorativeMotion();
  const lowLight = useLowLight();
  const [turn, setTurn] = useState(0);
  const turnsOn = motion && up && tip.tapTargets.length > 1;
  useEffect(() => {
    setTurn(0);
    if (!turnsOn) return undefined;
    const t = setInterval(() => setTurn((n) => n + 1), ATTENTION_PULSE_MS);
    return () => clearInterval(t);
  }, [turnsOn]);

  const insets = useSafeAreaInsets();
  const [cardH, setCardH] = useState(0);
  if (!up) return <View ref={rootRef} collapsable={false} pointerEvents="none" style={styles.overlay} />;

  const lit = spot ? padRect(spot.anchor) : null;
  const slot =
    spot && lit
      ? placeCard({
          W: spot.W,
          H: spot.H,
          topLimit: insets.top,
          bottomLimit: spot.H - insets.bottom,
          hard: [lit, ...spot.taps.map((t) => t.rect)],
          soft: [],
          primary: lit,
          cardH,
        })
      : null;
  const cardBox: Rect | null = spot && slot && cardH > 0 ? { x: 0, y: slot.top != null ? slot.top : spot.H - (slot.bottom ?? 0) - cardH, w: spot.W, h: cardH } : null;
  const tapNow = spot
    ? pulseTargets(
        tip.tapTargets,
        { walk: { id: tip.id, version: tip.version, title: tip.title, tour: [], steps: [], freePlay: '', introduces: [] }, state: {}, used: new Set(), tray: null },
        (a) => {
          const t = spot.taps.find((x) => x.key === a);
          return !!t && !(cardBox && overlaps(t.rect, cardBox));
        },
        turn,
        !motion,
      )
        .map((a) => spot.taps.find((x) => x.key === a))
        .filter((t): t is { key: string; rect: Rect } => t != null)
    : [];
  // Low-Light draws outlines, not more black; before the first measure, nothing.
  const panes = spot && lit && !lowLight ? dimPanes([lit], spot.W, spot.H) : [];

  return (
    <View ref={rootRef} collapsable={false} style={styles.overlay} pointerEvents="box-none">
      {panes.map((p, i) => (
        <View key={i} pointerEvents="none" style={[styles.pane, { left: p.x, top: p.y, width: p.w, height: p.h }]} />
      ))}
      {lit ? <View pointerEvents="none" style={[styles.spot, lowLight && styles.spotLow, { left: lit.x, top: lit.y, width: lit.w, height: lit.h }]} /> : null}
      {tapNow.map((t) => (
        <TapPulse key={t.key} rect={t.rect} lowLight={lowLight} />
      ))}
      {slot ? (
        <View pointerEvents="box-none" style={[styles.cardSlot, slot.top != null ? { top: slot.top } : null, slot.bottom != null ? { bottom: slot.bottom } : null]}>
          <View
            style={[styles.card, { maxHeight: slot.maxHeight }]}
            onLayout={(e) => setCardH(Math.round(e.nativeEvent.layout.height))}
          >
            <View style={styles.cardHead}>
              <Text style={styles.headText} accessibilityRole="header">
                {tip.title}
              </Text>
              <Pressable onPress={() => end('skipped')} hitSlop={6} style={styles.skipBtn} accessibilityRole="button" accessibilityLabel="Skip this tip">
                <Text style={styles.skipText}>{SPOT_TIP_TEXT.skip}</Text>
              </Pressable>
              <Pressable onPress={() => end('skipped')} hitSlop={10} style={styles.closeX} accessibilityRole="button" accessibilityLabel="Close">
                <Text style={styles.closeXText}>✕</Text>
              </Pressable>
            </View>
            <ScrollView style={styles.bodyScroll}>
              <Text style={styles.line}>{tip.line}</Text>
            </ScrollView>
            <Pressable onPress={() => end('done')} style={[styles.navBtn, styles.primary]} accessibilityRole="button" accessibilityLabel="Got it">
              <Text style={[styles.navText, styles.primaryText]}>{SPOT_TIP_TEXT.gotIt}</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 90, elevation: 90 },
  pane: { position: 'absolute', backgroundColor: DIM },
  spot: { position: 'absolute', borderWidth: 1.5, borderColor: 'rgba(255,198,77,.9)', borderRadius: 12 },
  spotLow: { borderWidth: 2 },
  cardSlot: { position: 'absolute', left: CARD_GAP, right: CARD_GAP, alignItems: 'center' },
  card: {
    width: '100%',
    maxWidth: 480,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,198,77,.6)',
    backgroundColor: '#101014',
    paddingHorizontal: 13,
    paddingTop: 9,
    paddingBottom: 9,
    gap: 7,
    overflow: 'hidden',
  },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headText: { flex: 1, fontFamily: fonts.oswaldSemiBold, fontSize: 12.5, letterSpacing: 1.1, color: colors.amber },
  skipBtn: { minHeight: 30, paddingHorizontal: 9, borderRadius: 8, borderWidth: 1, borderColor: '#2a2a31', alignItems: 'center', justifyContent: 'center' },
  skipText: { fontFamily: fonts.oswaldSemiBold, fontSize: 11.5, letterSpacing: 1.1, color: colors.textSecondary },
  closeX: { width: 30, height: 30, borderRadius: 15, borderWidth: 1, borderColor: '#2a2a31', alignItems: 'center', justifyContent: 'center' },
  closeXText: { fontFamily: fonts.barlowSemiBold, fontSize: 14, color: colors.textSecondary },
  bodyScroll: { flexGrow: 0, flexShrink: 1 },
  line: { fontFamily: fonts.barlowSemiBold, fontSize: 14, lineHeight: 19, color: colors.textPrimary },
  navBtn: { minHeight: 36, borderRadius: 8, borderWidth: 1, borderColor: '#2a2a31', alignItems: 'center', justifyContent: 'center' },
  primary: { borderColor: 'rgba(255,198,77,.5)', backgroundColor: 'rgba(255,198,77,.12)' },
  navText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.1, color: colors.textSecondary },
  primaryText: { color: colors.amber },
});
