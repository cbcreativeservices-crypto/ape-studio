/**
 * eqBits — shared EQ Lab interactives (owner spec 2026-08-07): the vertical
 * graphic-EQ fader and the multi-band board.
 *
 * Gesture rules (owner 2026-08-07 fix round 2 — "it just wants to scroll"):
 *  - the fader CAPTURES the touch immediately and locks the host vertical
 *    ScrollView (via the ScrollLock context), so a vertical drag always moves
 *    the fader, never the screen;
 *  - drag math is ANCHORED: the grant tap sets the value from locationY once,
 *    then moves apply gestureState.dy to that anchor — locationY re-bases when
 *    the finger leaves the track, which caused the whip-to-the-other-end jump;
 *  - EXCEPT on a board that scrolls sideways (>12 bands), where `relative`
 *    anchors to the CURRENT value instead and the grant writes nothing: the
 *    finger has to land on a fader to scroll at all, so jump-to-tap there
 *    silently scrubbed the band you pushed off from (2026-09-12);
 *  - a clearly HORIZONTAL gesture hands the touch off (termination allowed) so
 *    the 1/3-octave board still scrolls sideways.
 * `onActive` reports which fader is being dragged for live readouts.
 */
import { useRef, useState, type ReactNode } from 'react';
import { PanResponder, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { colors, fonts } from '../../../../theme/tokens';
import { useScrollLock } from '../../LabShell';
import { usePulseStyle } from '../../../../features/lab/attentionPulse';
import { useStageTextScale } from '../../rack/stageAspect';
import { laneFingerAtY, laneFingerDy, type LaneFingerY } from '../../rack/laneFinger';

const TRACK_H = 108;
/** Fader column width at 1× (the board's per-band pitch). */
const FADER_W = 30;
/** The board block on a stage at 1×: track + gap + fader label (GraphicTruth
 *  and GraphicVsParametric reserve this under the curve). */
export const BOARD_BLOCK_H = 126;

/** One vertical fader: value 0..1 (bottom→top). */
export function VerticalFader({
  value,
  onChange,
  onActive,
  label,
  tint,
  relative,
  unity,
  scale = 1,
}: {
  value: number;
  onChange: (v: number) => void;
  /** Fires true when this fader starts moving, false on release. */
  onActive?: (active: boolean) => void;
  label: string;
  /** Drawing scale (FULL SCREEN parity pass 2026-09-26): 1 on the glass, the
   *  stage's text scale when enlarged. The track, cap, slot, ticks and label
   *  all grow by it — the drag math reads the scaled track through a ref, so
   *  a finger still maps 1:1 onto the fader it is touching. */
  scale?: number;
  /** Colour for the thumb/fill when set (else neutral / amber-when-nonzero). */
  tint?: string;
  /** No jump-to-tap: the drag starts from the CURRENT value. Set on boards that
   *  scroll sideways, where the finger must land on a fader to scroll at all —
   *  jump-to-tap there snapped the band you pushed off from to wherever your
   *  finger happened to sit, silently losing its gain on the way past. */
  relative?: boolean;
  /**
   * Position of UNITY on this fader, 0..1 from the bottom — draws a heavier
   * tick and a `U` beside it (owner 2026-09-20, Gain Lab).
   *
   * ⛔ Supply it ONLY where 0 dB really is a landmark. On a gain stage that
   * runs −20…+40 dB, unity sits at 1/3 of the travel, NOT the middle — which
   * is exactly why the existing centre tick is hidden whenever this is set.
   * Two landmarks on one scale, one of them wrong, is worse than none:
   * "bring it back to unity" is an instruction people are actually given.
   */
  unity?: number;
}) {
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const onActiveRef = useRef(onActive);
  onActiveRef.current = onActive;
  const ctxLock = useScrollLock();
  const lockRef = useRef(ctxLock);
  lockRef.current = ctxLock;
  const baseRef = useRef(0);
  // The PanResponder is built once, so relative-mode and the live value have
  // to reach it through refs.
  const relativeRef = useRef(relative);
  relativeRef.current = relative;
  const valueRef = useRef(value);
  valueRef.current = value;
  const trackH = TRACK_H * scale;
  const trackHRef = useRef(trackH);
  trackHRef.current = trackH;

  const done = (grabbed: boolean) => {
    lockRef.current?.(false);
    if (grabbed) onActiveRef.current?.(false);
  };

  // The finger that grabbed this fader (TestFlight triage 2026-10-08): `g.dy`
  // is the centroid of every finger on the glass, so a thumb on the next band
  // dragged the band already held — the two moved together.
  const fingerRef = useRef<LaneFingerY>({ id: undefined, py: 0 });
  const pan = useRef(
    PanResponder.create({
      // Claim immediately — the host ScrollView must never steal a fader touch.
      onStartShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => true,
      onPanResponderGrant: (e) => {
        lockRef.current?.(true);
        onActiveRef.current?.(true);
        fingerRef.current = laneFingerAtY(e.nativeEvent);
        if (relativeRef.current) {
          baseRef.current = valueRef.current;
          return;
        }
        const v = 1 - Math.max(0, Math.min(1, e.nativeEvent.locationY / trackHRef.current));
        baseRef.current = v;
        onChangeRef.current(v);
      },
      onPanResponderMove: (e, g) => {
        const dy = laneFingerDy(e.nativeEvent, fingerRef.current, g.dy);
        if (dy === 'lifted') return;
        onChangeRef.current(Math.max(0, Math.min(1, baseRef.current - dy / trackHRef.current)));
      },
      onPanResponderRelease: () => done(true),
      onPanResponderTerminate: () => done(true),
      // Hand off ONLY clearly horizontal gestures (the board's sideways scroll);
      // vertical stays ours no matter what.
      onPanResponderTerminationRequest: (_e, g) => Math.abs(g.dx) > Math.abs(g.dy) + 6,
    }),
  ).current;

  const thumbTint = tint ?? (value !== 0.5 ? colors.amber : undefined);
  // The thumb breathes (owner 2026-09-05) so the fader reads as interactable.
  const pulseStyle = usePulseStyle();
  const k = scale;
  return (
    <View style={[styles.faderWrap, { width: FADER_W * k, gap: 4 * k }]}>
      <View
        style={[styles.track, { width: FADER_W * k, height: trackH }]}
        {...pan.panHandlers}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label ? (label.endsWith('k') ? `${label.slice(0, -1)} kilohertz band` : `${label} hertz band`) : 'Level'}
        accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}
        // RNW 0.21 drops the accessibilityValue OBJECT, and aria-valuenow is
        // required on role=slider — so the numeric bounds ride alongside it.
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(value * 100)}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => {
          // 1/48 of travel is exactly the 0.5 dB quantum GraphicBoard rounds
          // to at the default +/-12 dB range.
          const d = e.nativeEvent.actionName === 'increment' ? 1 / 48 : -1 / 48;
          onChangeRef.current(Math.max(0, Math.min(1, value + d)));
        }}
      >
        <View pointerEvents="none" style={[styles.trackLine, { width: 6 * k, borderRadius: 3 * k }]} />
        {unity == null ? (
          <View pointerEvents="none" style={[styles.centerTick, { top: trackH / 2 - k, height: 2 * k }]} />
        ) : (
          <View pointerEvents="none" style={[styles.unityTick, { top: (1 - unity) * trackH - 1.5 * k, height: 3 * k }]}>
            <Text style={[styles.unityMark, { right: -9 * k, fontSize: 9 * k, lineHeight: 10 * k }]}>U</Text>
          </View>
        )}
        {/* The cap stays BRUSHED METAL and the tint moves to its indicator
            line (gear skin 2026-09-11). Flooding the whole cap with amber —
            which is what it used to do — turned the one hardware-looking
            element back into a coloured pill, and lost the reading a real cap
            gives you: the line is what you line up against the scale. */}
        {/* The PULSE rides the indicator LINE, not the cap. It animates
            OPACITY, and the 2026-09-05 "every thumb breathes" standard was set
            against the OLD light cap (#8f96a3). The gear reskin made the cap
            #26262c on #0c0c0f glass, so at the dim end of the breath the cap
            fell to roughly 1.1:1 contrast — a flat board, which is the state
            you arrive in, periodically had no visible caps at all. ParamLane
            already pulses its cap line only; this brings the third fader into
            the same vocabulary. */}
        <View
          pointerEvents="none"
          style={[styles.thumb, { top: (1 - value) * trackH - 6.5 * k, width: 26 * k, height: 14 * k, borderRadius: 3 * k }]}
        >
          <Animated.View
            style={[
              styles.thumbLine,
              { marginTop: 4.5 * k, width: 16 * k, height: 2 * k },
              thumbTint ? { backgroundColor: thumbTint } : null,
              pulseStyle,
            ]}
          />
        </View>
      </View>
      <Text style={[styles.faderLabel, { fontSize: 9 * k }]}>{label}</Text>
    </View>
  );
}

/** A graphic-EQ board over fixed centers. Gains in dB (±range). Boards wider
 *  than 12 bands scroll horizontally (the spec's 1/3-octave presentation).
 *  On a stage the whole board — faders, caps, labels, pitch — grows with the
 *  FULL SCREEN zoom (owner 2026-09-26: "everything zooms"); the drag keeps
 *  working because each fader maps the finger through its own scaled track. */
export function GraphicBoard({
  centers,
  gains,
  onGain,
  onActiveIndex,
  tintFor,
  range = 12,
}: {
  centers: readonly number[];
  gains: number[];
  onGain: (i: number, db: number) => void;
  /** Index of the fader currently being dragged, or null on release. */
  onActiveIndex?: (i: number | null) => void;
  /** Optional per-band thumb colour. */
  tintFor?: (i: number) => string | undefined;
  range?: number;
}) {
  const ts = useStageTextScale();
  const faders = centers.map((c, i) => (
    <VerticalFader
      key={c}
      scale={ts}
      label={c >= 1000 ? `${c / 1000}k` : `${c}`}
      value={(gains[i] + range) / (2 * range)}
      onChange={(v) => onGain(i, Math.round((v * 2 * range - range) * 2) / 2)}
      onActive={(a) => onActiveIndex?.(a ? i : null)}
      tint={tintFor?.(i)}
      relative={centers.length > 12}
    />
  ));
  if (centers.length > 12) {
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator
        directionalLockEnabled
        contentContainerStyle={[styles.boardScroll, { gap: 6 * ts, paddingRight: 8 * ts }]}
      >
        {faders}
      </ScrollView>
    );
  }
  return <View style={styles.boardRow}>{faders}</View>;
}

/** The two-part stage GraphicTruth and GraphicVsParametric share: the response
 *  curve over the fader board. The board block, the padding and the gap all
 *  scale with the stage's text scale so the curve keeps its share of the glass
 *  at every zoom and nothing stays phone-sized on a doubled picture. */
export function CurveOverBoard({
  w,
  h,
  graph,
  board,
}: {
  w: number;
  h: number;
  /** The curve, given its pixel width and total height (plot + label strip). */
  graph: (gw: number, totalH: number) => ReactNode;
  board: ReactNode;
}) {
  const ts = useStageTextScale();
  const padX = 8 * ts;
  const curveTotalH = Math.max(74 * ts, h - BOARD_BLOCK_H * ts - 12 * ts);
  return (
    <View style={{ width: w, height: h, paddingHorizontal: padX, paddingTop: 6 * ts, gap: 4 * ts }}>
      {graph(w - 2 * padX, curveTotalH)}
      {board}
    </View>
  );
}

/** Small labeled action button (RESET · BYPASS · presets). */
export function MiniBtn({ label, active, onPress }: { label: string; active?: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={active != null ? { selected: active } : undefined}
      aria-pressed={active ?? undefined}
      style={[styles.miniBtn, active && styles.miniBtnActive]}
    >
      <Text style={[styles.miniBtnText, active && styles.miniBtnTextActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // GEAR SKIN (owner design pass 2026-09-11) — a graphic EQ's band faders are
  // the single most recognisable control on the instrument, and these were a
  // grey pill on a grey line. Same geometry and the same proven gesture; only
  // the material changed, so nothing about the drag or the a11y moves.
  faderWrap: { alignItems: 'center', gap: 4, width: 30 },
  track: { width: 30, height: TRACK_H, alignItems: 'center' },
  // A recessed slot, not a line: dark groove, black edge, so the cap reads as
  // sitting IN the panel rather than on top of a rule.
  trackLine: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 6,
    borderRadius: 3,
    backgroundColor: '#0a0a0c',
    borderWidth: 1,
    borderColor: '#000',
  },
  // Unity, printed the width of the slot's surround — on a graphic EQ this is
  // the 0 dB line every band is judged against, so it earns the amber.
  centerTick: { position: 'absolute', top: TRACK_H / 2 - 1, left: 1, right: 1, height: 2, backgroundColor: 'rgba(217,159,31,0.5)' },
  /* Unity: heavier and brighter than the centre tick, because it is a place
     you are told to return to rather than a midpoint you pass through. */
  unityTick: {
    position: 'absolute',
    left: 1,
    right: 1,
    height: 3,
    backgroundColor: 'rgba(217,159,31,0.85)',
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  unityMark: {
    position: 'absolute',
    right: -9,
    fontFamily: fonts.oswaldSemiBold,
    fontSize: 9,
    lineHeight: 10,
    letterSpacing: 0.4,
    color: 'rgba(217,159,31,0.95)',
  },
  // A brushed cap with a centre indicator line, matching the console strip and
  // the dock lane — one fader vocabulary across the whole app.
  thumb: {
    position: 'absolute',
    width: 26,
    height: 14,
    borderRadius: 3,
    backgroundColor: '#26262c',
    borderWidth: 1,
    borderColor: '#3d3d46',
    shadowColor: '#000',
    shadowOpacity: 0.6,
    shadowRadius: 2.5,
    shadowOffset: { width: 0, height: 1.5 },
    elevation: 3,
  },
  /** The cap's indicator line — what you read against the scale. Neutral grey
   *  at unity, the band's tint once it is boosting or cutting. */
  /** marginTop is 4.5, not 5.5: the line's centre sits at borderWidth(1) +
   *  marginTop + height/2 from the cap's top edge, and the cap's top is
   *  `(1-value)*TRACK_H - 6.5`. At 5.5 the line reported a value 1 px below
   *  the one it was on — visible at unity, where it missed the amber tick it
   *  exists to be read against, and it overhung the groove at full cut. */
  thumbLine: { alignSelf: 'center', marginTop: 4.5, width: 16, height: 2, borderRadius: 1, backgroundColor: '#6e7480' },
  faderLabel: { fontFamily: fonts.mono, fontSize: 9, color: colors.textSub },
  boardRow: { flexDirection: 'row', justifyContent: 'space-between' },
  boardScroll: { gap: 6, paddingRight: 8 },
  miniBtn: { borderRadius: 8, borderWidth: 1, borderColor: '#2c2c33', paddingHorizontal: 11, paddingVertical: 8, backgroundColor: '#17171c' },
  miniBtnActive: { borderColor: 'rgba(255,198,77,.55)', backgroundColor: '#1d1708' },
  miniBtnText: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 0.9, color: colors.textSecondary },
  miniBtnTextActive: { color: colors.amber },
});
