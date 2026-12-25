/**
 * DockTray — the tools' value-button→popup idiom re-anchored as the Rack
 * Unit's drawer. The one deliberate, documented divergence from the tools
 * popup, and it is the load-bearing one:
 *
 *   TOOLS POPUPS CONFIGURE — pick and close.
 *   LAB TRAYS EXPERIMENT — a sticky tray applies the pick and STAYS OPEN,
 *   because A/B-ing FOAM → BRICK → CURTAIN while RT60 moves on the bezel IS
 *   the lesson.
 *
 * The card uses the tools' popup tokens (#141418 face, #2b2b33 border, r14 —
 * SplMeter popupCard) and rises from the bottom of the faceplate; the backdrop
 * dims everything BELOW the stage (well + dock) but the GLASS/BEZEL stay
 * bright and live — that is the load-bearing rule. De-modalized in-tree
 * overlay (never a native Modal — the 2026-08-19 iOS lesson); Android back
 * closes the tray first (BackHandler, registered only while open).
 */
import { useContext, useEffect, useRef, useState } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { NavigationContext } from '@react-navigation/native';
import * as Haptics from 'expo-haptics';
import { colors, fonts } from '../../../theme/tokens';
import { hapticsEnabled } from '../../../features/settings/store';
import type { DockParam } from './rackTypes';
import { trayReleaseIsTap } from './trayTap';
import { TRAY_HELP_SLOP, TRAY_STICKY_NOTE, TRAY_STICKY_NOTE_SHORT, TRAY_TITLE_FS, trayTitleFit } from './dockFit';
// Guided walkthrough (2026-11-29): the open card registers as 'tray' so a walk
// can light it with the key it explains (register-only, leaf module).
import { useGuideRegion } from '../../../features/lab/screenGuide/guideRegions';

/** In-tray option chip — LabChip's semantics (selected state, 📷 photoHint,
 *  long-press lesson) in the tools' PopupOpt skin. Own component (not LabChip)
 *  so the rack kit never imports LabShell (import-cycle kill). */
// TAP vs SCROLL (emulator pass 2026-10-14): a swipe that starts on a chip
// scrolls the tray and never picks the chip — see trayTap.ts.
function TrayChip({
  label,
  selected,
  onPress,
  onLongPress,
  photoHint,
  lastScrollAt,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  onLongPress?: () => void;
  photoHint?: boolean;
  /** The tray's last scroll time (ms), shared by every chip — see TRAY_TAP_SLOP. */
  lastScrollAt: { current: number };
}) {
  const downRef = useRef<{ x: number; y: number; at: number } | null>(null);
  return (
    <Pressable
      style={({ pressed }) => [styles.opt, selected && styles.optSel, pressed && styles.optPressed]}
      onPressIn={(e) => {
        downRef.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY, at: Date.now() };
      }}
      onPress={(e) => {
        const down = downRef.current;
        downRef.current = null;
        if (!trayReleaseIsTap(down, { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY }, lastScrollAt.current)) return;
        // Selecting an option is the main verb in a tray — it should be felt
        // as well as seen (the dock keys got the same treatment).
        if (hapticsEnabled()) void Haptics.selectionAsync().catch(() => {});
        onPress();
      }}
      onLongPress={onLongPress}
      delayLongPress={350}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      aria-pressed={selected}
      accessibilityLabel={
        photoHint ? `${label} — long-press to see a photo` : onLongPress ? `${label} — long-press for its guided lesson` : label
      }
    >
      <Text style={[styles.optText, selected && styles.optTextSel]}>
        {label}
        {photoHint ? <Text style={styles.optPhotoHint}> 📷</Text> : null}
      </Text>
    </Pressable>
  );
}

export function DockTray({
  param,
  onClose,
  onHelp,
  bottomInset = 0,
  dim = true,
  onCardLayout,
  maxHeight,
  active = true,
  passThrough = false,
}: {
  /** The open options/group param (null = tray closed, renders nothing). */
  param: Extract<DockParam, { kind: 'options' | 'group' }> | null;
  onClose: () => void;
  /** Long-press lesson router (helpKey → GuidedLessonSheet). */
  onHelp?: (helpKey?: string) => void;
  /** Bottom safe-area (the overlay layer is positioned to the border box, so
   *  the parent's padding does not apply here). */
  bottomInset?: number;
  /** Wash the area behind the card. Off inside FULL SCREEN (2026-09-25):
   *  there the drawing IS the area behind the card, and the learner opened
   *  the tray to A/B while watching it — a veil would defeat the purpose.
   *  The backdrop still closes the tray on a tap. */
  dim?: boolean;
  /** Reports the card's height, so a host can lift its controls above it
   *  (full screen, owner 2026-09-26). */
  onCardLayout?: (h: number) => void;
  /** Card height cap in dp. Inline the tray layer is exactly the room
   *  between the stage and the live dock (owner 2026-09-27), so the host
   *  passes that room and the card may use all of it; unset = 86%. */
  maxHeight?: number;
  /** False while the host rack is hidden (LabShell's LEARN / CHECK tabs keep
   *  it mounted under `display: 'none'`). The tray stays open for the hop
   *  back but gives up Android back — bug hunt 2026-09-29: back silently
   *  closed an invisible tray instead of leaving the screen. */
  active?: boolean;
  /** ADDITIVE (lab fix round 1, 2026-11-14, row 8): no backdrop at all. The
   *  area around the card stays readable and live (the inline rack: the
   *  well); the HOST closes the tray on a tap there. Default: the backdrop,
   *  as before (full screen keeps its clear, tap-to-close one). */
  passThrough?: boolean;
}) {
  const open = param != null;
  const cardRef = useRef<View>(null);
  // Only the OPEN INLINE tray registers (`passThrough` = the inline rack's;
  // the full-screen copy may stay mounted unseen, and a walk pauses there).
  useGuideRegion(open && passThrough ? 'tray' : null, cardRef);
  // An options tray's choices are a walkthrough spot of their own
  // (`chip:<anchor>`, 2026-11-29 tap targets): "pick 50%" pulses them.
  const choicesRef = useRef<View>(null);
  useGuideRegion(passThrough && param?.kind === 'options' ? `chip:${param.anchor ?? param.id}` : null, choicesRef);
  // Latest onClose by ref: the host passes a fresh closure every render, and
  // re-registering on each one kept moving this listener to the top of the
  // BACK stack (over an open CONTENTS list registered after it).
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  // Only while the lab is the FOCUSED screen (bug pass 2026-10-01): an open
  // tray ate Android BACK meant for Help (?) or a paywall pushed on top — a
  // native-stack screen, not a Modal — closing the hidden tray instead.
  const navCtx = useContext(NavigationContext);
  useEffect(() => {
    if (!open || !active) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (navCtx && !navCtx.isFocused()) return false;
      onCloseRef.current();
      return true;
    });
    return () => sub.remove();
  }, [open, active, navCtx]);

  // "more ↓" cue (owner 2026-09-27, SE pass): on a 667 pt phone a two-row
  // tray (ENV: attack + release) is taller than the room above the live dock,
  // and a clipped row read as "that's all there is". Same cue as flashcards.
  const [viewH, setViewH] = useState(0);
  const [contentH, setContentH] = useState(0);
  const [scrollY, setScrollY] = useState(0);
  const trayId = param?.id;
  /** When the tray last scrolled (TRAY_TAP_SLOP): a chip released after it
   *  is a scroll's end, not a pick. */
  const lastScrollAt = useRef(0);
  /** Where the list stood at its last scroll event (dp). */
  const lastOffsetY = useRef(0);
  /** A STRAY TAP NEVER RESETS WORK (row 8; G5c: "a tap meant for SHOW A
   *  HINT landed on the open GRID tray ... and reset the fault"). The in-tray
   *  ⟲ reset arms on the first tap and runs only on a second one within
   *  RESET_ARM_MS; the key says so meanwhile. */
  const [resetArmed, setResetArmed] = useState(false);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (resetTimer.current) clearTimeout(resetTimer.current);
  }, []);
  /** HEIGHT STAYS PUT WHILE OPEN (emulator pass 2026-10-14): toggling a
   *  chip swapped in a longer or shorter blurb, the card grew or shrank, the
   *  list flipped between its two orders (blurb above / below the chips) —
   *  and the next chip moved under the finger. For as long as THIS tray is
   *  open, the card never shrinks (minHeight = the tallest it has been) and
   *  once it has overflowed it keeps the overflow order and the "more" line.
   *  A different tray (or a re-open) starts fresh. */
  const [tallestH, setTallestH] = useState(0);
  const [overflowLatched, setOverflowLatched] = useState(false);
  useEffect(() => {
    setScrollY(0);
    lastOffsetY.current = 0;
    setTallestH(0);
    setOverflowLatched(false);
  }, [trayId]);
  // A different tray (or a re-open) is never left armed.
  useEffect(() => {
    setResetArmed(false);
  }, [trayId]);
  /** The sticky title's room and its natural widths (dockFit trayTitleFit). */
  const [titleW, setTitleW] = useState(0);
  const [titleFullW, setTitleFullW] = useState(0);
  const [titleShortW, setTitleShortW] = useState(0);
  const [titleBareW, setTitleBareW] = useState(0);
  const overflowsNow = contentH - viewH > 4;
  useEffect(() => {
    if (overflowsNow && param) setOverflowLatched(true);
  }, [overflowsNow, param]);

  if (!param) return null;
  const titleFit = trayTitleFit(titleW, titleFullW, titleShortW, titleBareW);
  const blurbSel = param.kind === 'options' ? param.options.find((o) => o.id === param.selectedId) : undefined;
  const blurbNode = blurbSel?.blurb ? (
    <View style={styles.blurbBox}>
      <Text style={styles.blurbName}>{blurbSel.label}</Text>
      <Text style={styles.blurbText}>{blurbSel.blurb}</Text>
    </View>
  ) : null;
  const overflows = overflowsNow || overflowLatched;
  const moreBelow = overflowsNow && scrollY + viewH < contentH - 4;
  const sticky = param.kind === 'group' || param.sticky === true;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {/* Backdrop dims the WELL only (this overlay lives inside the well wrap —
          the stage above and dock below stay bright and live). None at all
          for a pass-through tray (row 8): its host closes it on a tap. */}
      {passThrough ? null : (
        <Pressable
          style={[styles.backdrop, !dim && styles.backdropClear]}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close the tray"
        />
      )}
      <View
        ref={cardRef}
        collapsable={false}
        style={[
          styles.card,
          passThrough && styles.cardLift,
          { bottom: 6 + bottomInset },
          maxHeight != null && maxHeight > 0 && { maxHeight },
          tallestH > 0 && { minHeight: maxHeight != null && maxHeight > 0 ? Math.min(tallestH, maxHeight) : tallestH },
        ]}
        onLayout={(e) => {
          const h = Math.round(e.nativeEvent.layout.height);
          if (h > tallestH) setTallestH(h);
          onCardLayout?.(h);
        }}
      >
        <View style={styles.head}>
          {/* The title's natural widths with the long note, the short one and
              none, measured off screen (invisible, never read aloud), so the
              note gives way before the title is cut (dockFit trayTitleFit). */}
          {sticky ? (
            <View style={styles.measureBox} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
              <View style={styles.measureRow}>
                <Text style={styles.measureTitle} onLayout={(e) => setTitleFullW(e.nativeEvent.layout.width)}>
                  {param.label}
                  <Text style={styles.stickyNote}>{TRAY_STICKY_NOTE}</Text>
                </Text>
              </View>
              <View style={styles.measureRow}>
                <Text style={styles.measureTitle} onLayout={(e) => setTitleShortW(e.nativeEvent.layout.width)}>
                  {param.label}
                  <Text style={styles.stickyNote}>{TRAY_STICKY_NOTE_SHORT}</Text>
                </Text>
              </View>
              <View style={styles.measureRow}>
                <Text style={styles.measureTitle} onLayout={(e) => setTitleBareW(e.nativeEvent.layout.width)}>
                  {param.label}
                </Text>
              </View>
            </View>
          ) : null}
          <Text
            style={[styles.title, titleFit.fs !== TRAY_TITLE_FS ? { fontSize: titleFit.fs, letterSpacing: (1.4 * titleFit.fs) / TRAY_TITLE_FS } : null]}
            numberOfLines={titleFit.wrap ? 2 : 1}
            onLayout={(e) => setTitleW(e.nativeEvent.layout.width)}
          >
            {param.label}
            {sticky && titleFit.note !== 'none' ? (
              <Text style={styles.stickyNote}>{titleFit.note === 'short' ? TRAY_STICKY_NOTE_SHORT : TRAY_STICKY_NOTE}</Text>
            ) : null}
          </Text>
          {/* A VISIBLE ⓘ (phase 3, owner's decision 3): the control's lesson
              was long-press only ("hidden long-press help", report pattern).
              The same lesson the long-press opens; RackUnit's `help` leaves
              full screen first. */}
          {param.helpKey && onHelp ? (
            <Pressable
              onPress={() => onHelp(param.helpKey)}
              // A 44 pt tap area round the 23 x 18 glyph, nothing drawn moves
              // (SN-6, 2026-11-15): the button's own box grows by padding and
              // gives the same back in negative margin, so the glyph and the
              // row stay where they were. A real box, not hitSlop, which
              // react-native-web ignores. None to the right (the ✕'s own slop
              // fills that gap), never down into the first choice (dockFit
              // TRAY_HELP_SLOP).
              style={[styles.helpKey, helpKeyArea]}
              accessibilityRole="button"
              accessibilityLabel={`What ${param.label} does`}
            >
              <Text style={styles.helpGlyph}>ⓘ</Text>
            </Pressable>
          ) : null}
          <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel="Close">
            <Text style={styles.close}>✕</Text>
          </Pressable>
        </View>
        {/* Takes the slack while the card is held at its tallest (above), so
            the chips keep their place against the card's anchored bottom. */}
        {/* CHIPS FIRST, THEN THE SLACK (Pixel walk 2026-12-13, C3): once the tray has overflowed the chips lead
            the list, so the slack goes UNDER them. Above them, picking SINE (no text of its own) dropped every
            chip down the card and left an empty band over them. */}
        {overflows ? null : <View style={styles.slack} />}
        <View style={styles.bodyWrap}>
        <ScrollView
          key={param.id}
          bounces={false}
          style={styles.body}
          contentContainerStyle={styles.bodyContent}
          onLayout={(e) => setViewH(e.nativeEvent.layout.height)}
          onContentSizeChange={(_w, h) => setContentH(h)}
          onScroll={(e) => {
            // Only a list that MOVED is a scroll (Pixel walk 2026-12-14, G-D): a pick swaps the text and lays the
            // list out again, and an event with the same offset must not swallow the next tap.
            const y = e.nativeEvent.contentOffset.y;
            if (Math.abs(y - lastOffsetY.current) >= 1) lastScrollAt.current = Date.now();
            lastOffsetY.current = y;
            setScrollY(y);
          }}
          onScrollBeginDrag={() => {
            lastScrollAt.current = Date.now();
          }}
          scrollEventThrottle={32}
          keyboardShouldPersistTaps="handled"
        >
          {/* WHAT-AM-I-CHANGING readout (owner 2026-08-28): the open tray
              COVERS the lab's teaching prose, so the tray itself explains the
              selected option — tap CLASSROOM and read what a classroom does to
              the picture above, no scrolling, no memory of the lesson needed.
              Sticky trays apply on tap, so this updates live while A/B-ing.
              Rendered only when the selected option carries a blurb — trays of
              self-evident values (frequencies, on/off) are unchanged. */}
          {/* …except when the tray is too short for both (SE, 2026-09-27):
              then the CHOICES come first — they are the controls — and the
              readout follows them. The total height is the same either way,
              so the order cannot flip-flop. */}
          {overflows ? null : blurbNode}
          {param.kind === 'options' ? (
            <View ref={choicesRef} collapsable={false} style={styles.grid}>
              {param.options.map((o) => (
                <TrayChip
                  key={o.id}
                  label={o.label}
                  selected={param.selectedId === o.id}
                  photoHint={o.photoHint}
                  lastScrollAt={lastScrollAt}
                  onPress={() => {
                    param.onSelect(o.id);
                    if (!sticky) onClose();
                  }}
                  onLongPress={o.onLongPress ?? (param.helpKey ? () => onHelp?.(param.helpKey) : undefined)}
                />
              ))}
            </View>
          ) : (
            param.render()
          )}
          {overflows ? blurbNode : null}
          {param.kind === 'options' && param.onReset ? (
            <Pressable
              style={[styles.resetBtn, resetArmed && styles.resetBtnArmed]}
              onPress={() => {
                if (resetTimer.current) clearTimeout(resetTimer.current);
                if (!resetArmed) {
                  setResetArmed(true);
                  resetTimer.current = setTimeout(() => setResetArmed(false), RESET_ARM_MS);
                  return;
                }
                setResetArmed(false);
                param.onReset?.onPress();
              }}
              accessibilityRole="button"
              accessibilityLabel={resetArmed ? `Tap again to confirm: ${param.onReset.label.toLowerCase()}` : param.onReset.label}
            >
              <Text style={[styles.resetText, resetArmed && styles.resetTextArmed]}>{resetArmed ? RESET_ARMED_TEXT : `⟲ ${param.onReset.label}`}</Text>
            </Pressable>
          ) : null}
        </ScrollView>
        </View>
        {overflows ? <View style={styles.slack} /> : null}
        {/* Its own line under the list, never over a chip (an overlaid cue
            covered SINE 440 Hz on the SE). The line stays while the list
            overflows — only the text goes at the end — so reaching the end
            does not resize the scroller under the finger. */}
        {overflows ? (
          <Text style={styles.moreText} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {moreBelow ? 'more ↓' : ' '}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

/** How long an armed in-tray reset waits for its second tap. */
export const RESET_ARM_MS = 3000;
export const RESET_ARMED_TEXT = 'TAP AGAIN TO CONFIRM';

/** SN-6: the ⓘ's 44 pt box (dockFit TRAY_HELP_SLOP), added on top of
 *  styles.helpKey's 4 px sides; every px of padding is given back as margin. */
const helpKeyArea = {
  paddingLeft: 4 + TRAY_HELP_SLOP.left,
  marginLeft: -TRAY_HELP_SLOP.left,
  paddingRight: 4 + TRAY_HELP_SLOP.right,
  marginRight: -TRAY_HELP_SLOP.right,
  paddingTop: TRAY_HELP_SLOP.top,
  marginTop: -TRAY_HELP_SLOP.top,
  paddingBottom: TRAY_HELP_SLOP.bottom,
  marginBottom: -TRAY_HELP_SLOP.bottom,
} as const;

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.72)', // the tools popup backdrop token
  },
  backdropClear: { backgroundColor: 'transparent' },
  card: {
    position: 'absolute',
    left: 8,
    right: 8,
    maxHeight: '86%',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#2b2b33',
    backgroundColor: '#141418',
    // 10 / 8 (was 12 / 10 — emulator pass 2026-10-14): a few more dp of
    // chips in the same room on a short phone, without rising any further
    // over the stage than RackUnit's TRAY_MIN rule already does.
    padding: 10,
    gap: 8,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: {
    flex: 1,
    fontFamily: fonts.oswaldSemiBold,
    fontSize: 12,
    letterSpacing: 1.4,
    color: colors.textPrimary,
  },
  stickyNote: { fontSize: 12, letterSpacing: 0.3, color: colors.textSub },
  /** A zero-size, clipped, invisible box for the title measures (DockButton's). */
  measureBox: { position: 'absolute', left: 0, top: 0, width: 0, height: 0, overflow: 'hidden', opacity: 0 },
  measureRow: { position: 'absolute', left: 0, top: 0, width: 2000, flexDirection: 'row', alignItems: 'flex-start' },
  /** `title`'s type at its natural width (no flex: the web reads flex 0 as a
   *  zero basis and the measure collapsed to one word). */
  measureTitle: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.4, color: colors.textPrimary },
  close: { fontFamily: fonts.oswaldSemiBold, fontSize: 15, color: colors.textSub, paddingHorizontal: 4 },
  helpKey: { paddingHorizontal: 4 },
  helpGlyph: { fontFamily: fonts.barlowSemiBold, fontSize: 15, color: colors.amber },
  bodyWrap: { flexShrink: 1, minHeight: 0 },
  slack: { flexGrow: 1, flexShrink: 0, marginTop: -8 },
  body: { flexGrow: 0 },
  moreText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 0.8, color: '#9aa0a8', textAlign: 'center', marginTop: -4 },
  bodyContent: { gap: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  // TrayChip — PopupOpt tokens (SplMeter popup) at the MIN_FONT 12 floor.
  opt: {
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#33333c',
    backgroundColor: '#1a1a1f',
    paddingVertical: 10,
    paddingHorizontal: 12,
    minHeight: 44, // rapid A/B tapping is the tray's job — full-size targets
    justifyContent: 'center',
  },
  optPressed: { backgroundColor: '#23232a', borderColor: '#3a3a44' },
  optSel: { borderColor: 'rgba(255,198,77,.7)', backgroundColor: '#1c1608' },
  optText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 0.7, color: colors.textSecondary },
  optTextSel: { color: colors.amber },
  optPhotoHint: { fontSize: 12 },
  resetBtn: {
    alignSelf: 'center',
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#3a3a44',
    backgroundColor: '#17171c',
    paddingVertical: 9,
    paddingHorizontal: 18,
  },
  resetText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1, color: colors.textSecondary },
  resetBtnArmed: { borderColor: 'rgba(255,198,77,.7)', backgroundColor: '#1c1608' },
  resetTextArmed: { color: colors.amber },
  /** A pass-through card has no wash behind it: a shadow lifts it off the page. */
  cardLift: {
    borderColor: '#3a3a44',
    shadowColor: '#000',
    shadowOpacity: 0.75,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: -2 },
    elevation: 10,
  },
  // What-am-I-changing readout — quiet panel above the chips, amber-named.
  // minHeight ≈ two body lines so the card doesn't jump height while A/B-ing
  // between short and long blurbs.
  blurbBox: {
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#26262e',
    borderLeftWidth: 2,
    borderLeftColor: 'rgba(255,198,77,.55)',
    backgroundColor: '#0f0f13',
    paddingVertical: 8,
    paddingHorizontal: 11,
    gap: 2,
    minHeight: 58,
  },
  blurbName: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 1.1, color: colors.amber },
  blurbText: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17, color: colors.textSecondary },
});
