/**
 * DockButton — one channel-strip key in the Rack Unit dock. SplMeter's
 * ctrlBarBtn anatomy (flex:1, r10, #26262c border, #131316 face, label over
 * mono amber value — SplMeterScreen ctrlBar, owner standard 2026-08-18) with
 * fonts raised to the app floor: Oswald 12 label / mono 14 value (the tools'
 * 9.5 is legacy, not precedent — judge-panel ruling).
 *
 * Two verbs, visually distinct (judge-panel coherence rule):
 *   ▪  fader param — tap BINDS the shared lane
 *   ▸  options/group param — tap OPENS a tray
 * Toggles render as ON/OFF keys; actions as plain keys. Long-press = the
 * param's guided lesson (v4 §5), wired via RackUnit. `plain` is neither verb:
 * a label and its value with nothing to press (a chooser with one choice).
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type LayoutChangeEvent, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { fitValue } from '../../../theme/legibility';
import { DOCK_KEY_PAD, LABEL_FIT_MARGIN_PX, dockKeyNeed, dockLabelFit, dockStripFit, dockValueFitSize } from './dockFit';
import * as Haptics from 'expo-haptics';
import { colors, fonts } from '../../../theme/tokens';
import { hapticsEnabled } from '../../../features/settings/store';
// Guided walkthrough (2026-11-29): each key registers itself as `key:<name>`
// (register-only, nothing runs unless a walk asks) and tells the walk it was
// used (H9's idle clock). Both leaf modules.
import { useGuideRegion } from '../../../features/lab/screenGuide/guideRegions';
import { noteLockedTap, noteWalkUse, useWalkFocus, walkNames } from '../../../features/lab/walkthrough/walkFocus';

/** What DockStrip hands each key: its width when the keys are not equal, and
 *  where to report the least width its words need. `padX` (ADDITIVE,
 *  2026-11-13): the key's side padding when a narrow dock tightened its chrome
 *  to stay on one row (dockFit DOCK_TIGHT_STEPS); unset = the authored 4. */
export type DockKeyFit = { keyW?: number; onNeed: (px: number) => void; padX?: number };

/** The row of keys. Equal keys wherever every word fits; see dockStripFit. */
export function DockStrip({
  ids,
  style,
  children,
}: {
  /** The keys actually drawn, in order. */
  ids: string[];
  style?: StyleProp<ViewStyle>;
  children: (fitFor: (id: string) => DockKeyFit) => ReactNode;
}) {
  const [stripW, setStripW] = useState(0);
  const [needs, setNeeds] = useState<Readonly<Record<string, number>>>({});
  const note = useCallback((id: string, px: number) => {
    setNeeds((cur) => (cur[id] === px ? cur : { ...cur, [id]: px }));
  }, []);
  const order = ids.join('|');
  const row = useMemo(() => dockStripFit(order.split('|').map((id) => needs[id] ?? 0), stripW), [order, needs, stripW]);
  return (
    <View style={[style, row && { gap: row.gap, flexWrap: row.wrap ? 'wrap' : 'nowrap' }]} onLayout={(e: LayoutChangeEvent) => setStripW(e.nativeEvent.layout.width)}>
      {children((id) => ({
        keyW: row?.widths[ids.indexOf(id)],
        onNeed: (px) => note(id, px),
        ...(row && row.padX !== DOCK_KEY_PAD ? { padX: row.padX } : null),
      }))}
    </View>
  );
}

export function DockButton({
  label,
  value,
  glyph,
  selected,
  variant = 'value',
  led,
  labelLines = 1,
  frameTint,
  onPress,
  onLongPress,
  a11y,
  dim,
  plain,
  fit,
  valueSpan,
  anchorId,
  walkDim,
  disabled,
}: {
  label: string;
  /** Current value (mono amber). Key-variant buttons pass ''. */
  value: string;
  /** '▪' bind-lane · '▸' open-tray · undefined for key-variant buttons. */
  glyph?: '▪' | '▸';
  selected?: boolean;
  /** 'value' = the value-button (fader/tray keys). 'key' = the DISTINCT flat
   *  skin for toggles/actions — amber-selected stays reserved for bound/open
   *  (the two-verb rule; judge-panel coherence ruling). */
  variant?: 'value' | 'key';
  /** Key-variant toggles: LED dot state (green = on). */
  led?: boolean;
  /** Key-variant label line budget. 1 (default) ellipsizes; 2 lets a longer
   *  name wrap. Two 12 px lines plus the 8 px padding come to ~45 px, which
   *  still clears the 48 px minHeight, so a wrapped key does NOT make the dock
   *  taller or fall out of step with the keys beside it. */
  labelLines?: 1 | 2;
  /** Identity-colour frame (owner 2026-08-23): a fader key whose param has an
   *  identity tint (e.g. the Harmonograph's per-arm colours) wears it on the
   *  border. Bound/open stays amber — the two-verb rule outranks identity. */
  frameTint?: string;
  onPress: () => void;
  onLongPress?: () => void;
  /** Full accessibility sentence, e.g. "ROOM WIDTH: 8.4 m. Tap to adjust." */
  a11y: string;
  /** A LOCKED control (rackTypes fader `locked`): drawn dimmed. */
  dim?: boolean;
  /** Nothing to press: the words and no more (dockFit isLabelOnly). */
  plain?: boolean;
  /** This key's place in the row (DockStrip). */
  fit?: DockKeyFit;
  /** ADDITIVE (frame round 2, 2026-11-13): the widest value this key can
   *  show (a chooser-fader's value over its whole lane, RackUnit). The key
   *  asks for room for THAT, not for today's value, so it does not widen
   *  under a drag ("SPEED 40%" → "SPEED 100%" moved every key sideways). */
  valueSpan?: string;
  /** ADDITIVE (guided walkthrough, 2026-11-29): the walkthrough's name for
   *  this key — it registers as `key:<anchorId>` so a walk can light it.
   *  Omitted = not registered. */
  anchorId?: string;
  /** ADDITIVE (guided walkthrough): a walk card is up and this key is not the
   *  one it explains. A LOOK only, separate from `dim` (locked): the key
   *  still works exactly as before (owner ruling "dimmed, not hidden"). */
  walkDim?: boolean;
  /** ADDITIVE (toddler P2 2026-12-02): an action that cannot run now. Drawn
   *  dimmed, a tap does nothing (no haptic, no flash), and it is announced
   *  as disabled. Unset = live, exactly as before. */
  disabled?: boolean;
}) {
  const keyRef = useRef<View>(null);
  useGuideRegion(anchorId ? `key:${anchorId}` : null, keyRef);
  const isKey = variant === 'key';
  // Toggles and actions share the flat KEY skin; only a toggle carries an LED.
  // A toggle already acknowledges itself by flipping that LED, so the flash is
  // reserved for actions, whose only effect happens elsewhere on screen.
  const isAction = isKey && led == null;

  /**
   * ACTION CONFIRMATION (owner 2026-08-30: "replay button stays gray — no
   * action / animation / haptic or anything - thats bad design").
   *
   * Dock buttons had NO pressed state and NO haptic, so every key in every lab
   * looked identical before, during and after a tap. That is worst for an
   * ACTION: a toggle at least flips its LED, but REPLAY's only effect is
   * out on the glass, so the key itself has to acknowledge the press. It
   * flashes amber for a moment — long enough to see, short enough not to be
   * mistaken for a selected state.
   */
  /** The walk card on screen names this key (rule 8: a named control looks live, G3). */
  const walkNamed = walkNames(useWalkFocus(), anchorId);
  const [fired, setFired] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handlePress = useCallback(() => {
    if (disabled) return;
    if (hapticsEnabled()) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    noteWalkUse(anchorId);
    // A LOCKED key changes nothing, so the walk counts the tap itself (H1).
    if (dim) noteLockedTap(anchorId);
    if (isAction) {
      setFired(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setFired(false), 220);
    }
    onPress();
  }, [isAction, onPress, dim, anchorId, disabled]);

  /**
   * SHRINK TO FIT, NEVER "…" (owner 2026-10-19: "shrink cut-off dock words
   * at 320 px to fit (9 pt minimum) in the shared dock"). At 320 wide a key's
   * label or value ended in "…" ("STOPP…", "PLATTE…"). Each line's natural
   * width is measured off screen at its authored size, against the key's
   * inner width; a line that fits today is drawn exactly as before (no change
   * at 390), one that does not is drawn at the largest size that fits, never
   * under 9 pt (dockFit). Only a line that cannot fit even at 9 pt keeps the
   * old behaviour. The verb glyph stays at 12 (it is load-bearing).
   * Measured, not guessed: the user's system font size is in the measure.
   */
  const [btnW, setBtnW] = useState(0);
  const [labelW, setLabelW] = useState(0);
  const [spacedW, setSpacedW] = useState(0);
  const [spacedGlyphW, setSpacedGlyphW] = useState(0);
  const [valueW, setValueW] = useState(0);
  const [valueH, setValueH] = useState(0);
  const [spanW, setSpanW] = useState(0);
  // Inner width: the 1 px border and 4 px padding each side (less on a narrow
  // dock that tightened its chrome: DockKeyFit.padX); a key's LED dot (8) and
  // its gap (6) sit beside its label.
  const padX = fit?.padX ?? DOCK_KEY_PAD;
  const inner = btnW > 0 ? btnW - 2 - 2 * padX - (isKey && led != null ? 14 : 0) : 0;
  const fitsLabel = !isKey || labelLines === 1;
  const hasGlyph = !isKey && !!glyph;
  const { fs: labelFs, tight, tracked } = fitsLabel
    ? dockLabelFit(LABEL_FS, labelW, inner, hasGlyph ? spacedW : 0, hasGlyph ? spacedGlyphW : 0, (label.length + 1) * LABEL_SPACING, LABEL_FIT_MARGIN_PX)
    : { fs: LABEL_FS, tight: false, tracked: true };
  // On the web a value keeps VALUE_FIT_MARGIN_PX inside the key, as authored
  // or shrunk (frame round 2: "FACE 9…", "UNRE…" fitted by the half-pixel
  // measures); on a phone, whose widths are fractional, the rule as before.
  const valueFs = (value ? dockValueFitSize(VALUE_FS, valueW, inner, WEB) : VALUE_FS) ?? VALUE_FS;
  // A shrunk label keeps its tracking in proportion; a shrunk value keeps its
  // line height, so the key (and the dock) never changes height.
  const labelSize = labelFs !== LABEL_FS ? { fontSize: labelFs, letterSpacing: tracked ? (LABEL_SPACING * labelFs) / LABEL_FS : 0 } : null;
  /**
   * TWO LINES, NEVER "…" (lab fix round 1, 2026-11-14, section 3 row 8; owner:
   * "Begin fixing all bugs found and do obvious ... fixes as you suggested in
   * the report"): "POSITI…", "SIDE…" on six-key Miking docks (G8). Two parts:
   *   • a value key's label is not drawn until its fit is MEASURED (the key
   *     and the label's natural width), so the authored-size first frame
   *     never shows a cut word while the drawing and the strip settle;
   *   • a label that no size down to 9 pt can hold on one line (the strip
   *     already gave its key all the room it can) wraps to two lines at 9 pt
   *     instead of ending in "…". The key grows only in that case.
   */
  const labelMeasured = isKey || (btnW > 0 && labelW > 0);
  const labelWraps = fitsLabel && !isKey && inner > 0 && labelW > 0 && labelFs === LABEL_FS && !tight && labelW > inner + 0.5 && /\s/.test(label.trim());
  const wrapSize = labelWraps ? { fontSize: MIN_LABEL_WRAP_FS, lineHeight: MIN_LABEL_WRAP_FS + 2, letterSpacing: 0, textAlign: 'center' as const } : null;
  const valueSize = valueFs !== VALUE_FS ? { fontSize: valueFs, ...(valueH > 0 ? { lineHeight: valueH } : null) } : null;

  // The least width that holds these words (dockKeyNeed). A fader's value is
  // left out: it changes under the drag, and the keys must not shift with it.
  // A key with a `valueSpan` asks for its widest value instead (never less
  // than today's), which holds still under the drag just the same.
  // Always at the authored padding: the strip takes a tightened row's padding
  // off itself (dockTightRow), so the need never moves with it.
  const need = dockKeyNeed({
    chrome: 2 + 2 * DOCK_KEY_PAD + (isKey && led != null ? 14 : 0),
    labelBase: LABEL_FS,
    label: labelW,
    spaced: hasGlyph ? spacedW : 0,
    spacedGlyph: hasGlyph ? spacedGlyphW : 0,
    trackPx: (label.length + 1) * LABEL_SPACING,
    lines: fitsLabel ? 1 : 2,
    valueBase: VALUE_FS,
    web: WEB,
    // A '▪' key with a `valueSpan` is a locked fader showing its own still
    // "not yet" words (RackUnit, SN-1 checker follow-up 2026-11-15): nothing
    // drags, so it asks for room for them like any value key.
    value: glyph === '▪' && !valueSpan ? 0 : valueSpan ? Math.max(valueW, spanW) : valueW,
  });
  const onNeed = fit?.onNeed;
  useEffect(() => {
    if (need > 0) onNeed?.(need);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [need]);
  const sized = fit?.keyW != null ? (padX !== DOCK_KEY_PAD ? { width: fit.keyW, paddingHorizontal: padX } : { width: fit.keyW }) : styles.even;
  const onBtnLayout = (e: LayoutChangeEvent) => setBtnW(e.nativeEvent.layout.width);

  const face = (
    <>
      {/* The off-screen measures (invisible, never read aloud). */}
      <Measure>
        {/* the line as drawn today */}
        <MeasureLine style={styles.label} onWidth={setLabelW}>
          {label}
          {hasGlyph ? <Text style={styles.glyph}> {glyph}</Text> : null}
        </MeasureLine>
        {hasGlyph ? (
          <>
            <MeasureLine style={styles.label} onWidth={setSpacedW}>
              {`${label} `}
            </MeasureLine>
            <MeasureLine style={styles.label} onWidth={setSpacedGlyphW}>
              {`${label} `}
              <Text style={styles.glyph}>{glyph}</Text>
            </MeasureLine>
          </>
        ) : null}
        {!isKey && value ? (
          <MeasureLine style={styles.value} onWidth={setValueW} onHeight={setValueH}>
            {value}
          </MeasureLine>
        ) : null}
        {!isKey && value && valueSpan ? (
          <MeasureLine style={styles.value} onWidth={setSpanW}>
            {valueSpan}
          </MeasureLine>
        ) : null}
      </Measure>
      {isKey ? (
        <View style={styles.keyRow}>
          {led != null ? <View style={[styles.ledDot, led && styles.ledDotOn]} /> : null}
          <Text
            style={[styles.label, labelSize, styles.keyLabel, fired && styles.labelSel]}
            numberOfLines={labelLines}
          >
            {label}
          </Text>
        </View>
      ) : (
        <>
          <Text style={[styles.label, labelSize, wrapSize, selected && styles.labelSel, selected && frameTint ? { color: frameTint } : null, !labelMeasured && styles.unmeasured]} numberOfLines={labelWraps ? 2 : 1}>
            {tight ? `${label} ` : label}
            {glyph ? (
              <Text style={[styles.glyph, selected && styles.labelSel, selected && frameTint ? { color: frameTint } : null]}>
                {tight ? glyph : ` ${glyph}`}
              </Text>
            ) : null}
          </Text>
          {value ? (
            <Text style={[styles.value, valueSize, selected && frameTint ? { color: frameTint } : null]} {...fitValue(valueFs)}>
              {value}
            </Text>
          ) : null}
        </>
      )}
    </>
  );

  if (plain) {
    return (
      <View ref={keyRef} collapsable={false} style={[styles.btn, styles.plain, sized, walkDim && styles.walkDim]} accessible accessibilityRole="text" accessibilityLabel={a11y} onLayout={onBtnLayout}>
        {face}
      </View>
    );
  }

  return (
    <Pressable
      style={({ pressed }) => [
        styles.btn,
        sized,
        isKey && styles.key,
        // frameTint applies to KEY buttons as well (a green REPLAY border) —
        // it used to be value-buttons only.
        !selected && frameTint ? { borderColor: frameTint + (isKey ? 'aa' : '88') } : null,
        !isKey && selected && styles.btnSel,
        // A param with an IDENTITY colour (OSC 1 cyan, OSC 2 purple, an EQ
        // band…) shows its bound/open state in THAT colour, not amber — the
        // key must match the lane and the readout it drives (owner 2026-09-05:
        // "the OSC 1 button container should match the blue"). Untinted params
        // keep the amber selected skin.
        !isKey && selected && frameTint ? { borderColor: frameTint + 'b3', backgroundColor: frameTint + '1f' } : null,
        // Every key now answers the finger.
        pressed && styles.btnPressed,
        fired && styles.btnFired,
        // A LOCKED key the walk card names looks live and ready (rule 8, G3):
        // its face still reads LOCKED and a tap still prints why.
        dim && !walkNamed && { opacity: 0.45 },
        // The walkthrough's look: never `dim`, never locked; it still fires.
        walkDim && !dim && styles.walkDim,
        disabled && { opacity: 0.45 },
      ]}
      ref={keyRef}
      collapsable={false}
      onPress={handlePress}
      onLongPress={onLongPress}
      delayLongPress={350}
      disabled={!!disabled}
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected || !!led, disabled: !!disabled }}
      aria-disabled={!!disabled}
      aria-pressed={!!selected || !!led}
      accessibilityLabel={a11y}
      onLayout={onBtnLayout}
    >
      {face}
    </Pressable>
  );
}

/** The web's whole-pixel measures need the value margins (dockFit, frame round
 *  2); on a phone the value fits exactly as before. */
const WEB = Platform.OS === 'web';

/** The authored sizes (styles.label / styles.value) and the label's spacing. */
const LABEL_FS = 12;
const LABEL_SPACING = 0.5;
const VALUE_FS = 14;
/** A label that wraps (row 8) is drawn at the 9 pt floor. */
const MIN_LABEL_WRAP_FS = 9;

/** A zero-size, clipped, invisible box: what is inside is laid out but never
 *  seen, touched or read aloud. */
function Measure({ children }: { children: ReactNode }) {
  return (
    <View style={styles.measureBox} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
      {children}
    </View>
  );
}

/** One line at its authored size and natural (unwrapped) width. */
function MeasureLine({ style, onWidth, onHeight, children }: { style: StyleProp<TextStyle>; onWidth: (w: number) => void; onHeight?: (h: number) => void; children: ReactNode }) {
  return (
    <View style={styles.measureRow}>
      <Text
        style={style}
        onLayout={(e: LayoutChangeEvent) => {
          onWidth(e.nativeEvent.layout.width);
          onHeight?.(e.nativeEvent.layout.height);
        }}
      >
        {children}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  measureBox: { position: 'absolute', left: 0, top: 0, width: 0, height: 0, overflow: 'hidden', opacity: 0 },
  measureRow: { position: 'absolute', left: 0, top: 0, width: 1000, flexDirection: 'row', alignItems: 'flex-start' },
  even: { flex: 1 },
  btn: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#26262c',
    backgroundColor: '#131316',
    paddingVertical: 8,
    paddingHorizontal: 4,
    alignItems: 'center',
    gap: 2,
    minHeight: 48,
    justifyContent: 'center',
  },
  /** A label, not a key: same words in the same place, no key face. */
  plain: { backgroundColor: 'transparent', borderColor: 'transparent' },
  // Selected = bound/open — the PopupOpt selected treatment, so labs and tools
  // light up identically.
  btnSel: { borderColor: 'rgba(255,198,77,.7)', backgroundColor: '#1c1608' },
  /** Not the key a walk card explains (guided walkthrough): a softer look
   *  than LOCKED's 0.45, so the face stays readable under the walk's dim. */
  walkDim: { opacity: 0.7 },
  /** Held down — a small, immediate lift so the key never feels dead. */
  btnPressed: { backgroundColor: '#23232a', borderColor: '#3a3a44' },
  /** An action just ran — a brief amber acknowledgement. */
  btnFired: { borderColor: 'rgba(255,198,77,.85)', backgroundColor: '#241a06' },
  // Toggles/actions: the flat KEY skin — no value slot, no amber-selected.
  key: { backgroundColor: '#17171c', borderColor: '#2c2c33' },
  // maxWidth: a long label stays inside its key instead of printing over the
  // next one (it pushed the page 13 px sideways at 375 on Overheads).
  keyRow: { flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: '100%' },
  /** In the key ROW the label must be allowed to shrink before it can wrap —
   *  without flexShrink a row child measures at its full single-line width and
   *  numberOfLines={2} never gets the chance to break it. */
  keyLabel: { flexShrink: 1, textAlign: 'center' },
  ledDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#33333c' },
  ledDotOn: { backgroundColor: colors.green },
  label: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 0.5, color: colors.textSub },
  labelSel: { color: colors.amber },
  /** Not measured yet: laid out (so it can be measured) but not shown. */
  unmeasured: { opacity: 0 },
  // The verb glyph is load-bearing (▪ binds, ▸ opens) — MIN_FONT 12, never 9.
  glyph: { fontSize: 12, color: colors.textSub },
  value: { fontFamily: fonts.mono, fontSize: 14, color: colors.amber },
});
