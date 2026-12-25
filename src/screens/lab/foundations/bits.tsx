/**
 * Foundations of Sound — shared non-Skia building blocks (owner 2026-07-26).
 * These run on ANY installed client (no native dependency):
 *
 *  • CheckQuestion — the answer→reveal primitive designed into the course
 *    shell from day one (owner decision): tap an answer; wrong = red + hint,
 *    keep trying; correct = green + the reveal explanation. Never graded,
 *    never tracked (the course is freely open).
 *  • DragSlider — a minimal in-house horizontal slider (RN core has none).
 *  • LevelMeterBar — "LEVEL (dBFS · relative)" (owner ruling: this is the
 *    commanded output level, NOT acoustic SPL — "SPL" stays reserved for the
 *    real mic-based meter).
 *  • VizUnavailableCard — honest gate for pre-Skia clients (§1.7).
 *  • ConceptBadge — the standing "CONCEPTUAL MODEL — SLOWED FOR VISIBILITY"
 *    disclosure every animated panel carries.
 */
import { Fragment, useContext, useEffect, useRef, useState } from 'react';
import { LayoutAnimation, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../../../theme/tokens';
import { TRACER_CAPTION, TRACER_COLOR } from './tracer';
import { levelColor, rampColors } from '../../../features/tools/levelColor';
import { LinearGradient as GradientView } from 'expo-linear-gradient';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useScrollLock } from '../LabShell';
import { usePulseStyle } from '../../../features/lab/attentionPulse';
import { NO_INSETS, laneDragValue, laneRawAt, laneValueAt } from '../rack/laneEdgeGuard';
import { useEdgeGuard } from '../rack/useEdgeGuard';
import { createLaneFeed } from '../rack/laneFeed';
import { laneFingerAt, laneFingerDx, laneLandDx, type LaneFinger, type LaneLift } from '../rack/laneFinger';
import { addMiss, checkWrongText, seededOrder, showRevealAfterMisses } from './checkWords';
import { CheckCreditContext } from './CheckCredit';

export type CheckSpec = {
  question: string;
  options: string[];
  correctIdx: number;
  /** Shown after the correct answer — the actual teaching moment. */
  reveal: string;
  /** Shown after a wrong answer (gentle nudge, stays until solved). */
  wrongHint?: string;
  /** A reason per WRONG option, keyed by the AUTHORED option index (the card
   *  shuffles only what it shows). Wins over `wrongHint` for that option
   *  (lab fix round 2026-11-14, shared check card); see checkWords.ts. */
  why?: Record<number, string>;
};

export function CheckQuestion({ spec, onSolved }: { spec: CheckSpec; onSolved?: () => void }) {
  const [picked, setPicked] = useState<number | null>(null);
  const [solved, setSolved] = useState(false);
  // Distinct wrong options picked so far (checkWords.addMiss): after a second,
  // different miss the explanation shows under the reason.
  const [misses, setMisses] = useState<number[]>([]);
  // Collapsible (owner 2026-08-31): same expand/close triangle as the
  // WHAT'S HAPPENING sections, in the card's top-left. Starts open.
  const [open, setOpen] = useState(true);
  // SHUFFLE ON MOUNT (learning pass 2026-08-31). Authored specs had settled the
  // correct answer at index 1 in 10 of 11 Foundations checks — by Module 5 a
  // student can pass every check by picking the middle option, which trains
  // position, not the concept. The authored order stays authoritative; only the
  // presentation order is permuted, and correctness is checked by ORIGINAL
  // index so no spec ever needs re-authoring.
  // SEEDED, not Math.random (checker C3 O-2, 2026-11-14): a remount must
  // never reorder the options (checkWords.seededOrder).
  const [order] = useState<number[]>(() => seededOrder(spec.question, spec.options));
  // "Done = work done" (owner 2026-11-14): inside a CheckCreditScope the card
  // registers itself and reports a right answer, so its module counts once
  // every card on it is solved. Outside a scope: nothing changes.
  const credit = useContext(CheckCreditContext);
  useEffect(() => credit?.register(spec.question), [credit, spec.question]);
  // Synchronous guard (QA night 2026-09-01): same-frame repeat taps all saw
  // solved===false and fired onSolved once EACH — one Cable final-check
  // question credited "3 OF 10 SOLVED", and a counter jumping past its ===
  // gate could lock the lab out of completing forever.
  const solvedRef = useRef(false);
  const pick = (orig: number) => {
    if (solved || solvedRef.current) return;
    setPicked(orig);
    setMisses((m) => addMiss(m, orig, spec.correctIdx));
    if (orig === spec.correctIdx) {
      solvedRef.current = true;
      setSolved(true);
      onSolved?.(); // optional: lets a host aggregate a "passed" state (R6c)
      credit?.solved(spec.question);
    }
  };
  return (
    <View style={styles.checkCard}>
      <Pressable
        style={styles.checkHeadRow}
        onPress={() => {
          LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
          setOpen((o) => !o);
        }}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        accessibilityLabel={`Check yourself, ${open ? 'expanded' : 'collapsed'}`}
        hitSlop={{ top: 8, bottom: 8 }}
      >
        <Text style={styles.checkCaret}>{open ? '▾' : '▸'}</Text>
        <Text style={styles.checkEyebrow}>CHECK YOURSELF{solved ? '  ·  ✓' : ''}</Text>
      </Pressable>
      {!open ? null : (
        <>
      <Text style={styles.checkQuestion}>{spec.question}</Text>
      <View style={{ gap: 8 }}>
        {order.map((i) => {
          const opt = spec.options[i];
          const isPicked = picked === i;
          const good = solved && i === spec.correctIdx;
          const bad = isPicked && !solved && i !== spec.correctIdx;
          return (
            <Fragment key={i}>
            <Pressable
              style={[styles.checkOpt, good && styles.checkOptGood, bad && styles.checkOptBad]}
              onPress={() => pick(i)}
              accessibilityRole="button"
              accessibilityState={{ selected: isPicked }}
              aria-pressed={isPicked}
              accessibilityLabel={opt}
            >
              <Text
                style={[styles.checkOptText, good && styles.checkOptTextGood, bad && styles.checkOptTextBad]}
              >
                {opt}
              </Text>
            </Pressable>
            {/* SN-F6a-1 (owner 2026-11-15, "build waves 1 thru 3", D62, F6a SD-01):
                the wrong-answer words sit right under the option just tapped,
                not after the last option. Same words, same elements. */}
            {bad ? (
              <>
                <Text style={styles.checkHint}>{checkWrongText(spec, i)}</Text>
                {showRevealAfterMisses(misses) ? <Text style={styles.checkRevealAfterMiss}>{spec.reveal}</Text> : null}
              </>
            ) : null}
            </Fragment>
          );
        })}
      </View>
      {solved ? <Text style={styles.checkReveal}>✓ {spec.reveal}</Text> : null}
        </>
      )}
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────

/** Minimal horizontal drag slider: value 0..1; onChange fires at drag rate
 *  (callers throttle/map as needed).
 *
 *  DRAG vs SCROLL (owner 2026-07-30): once a finger is DOWN on the track the
 *  slider claims the responder at touch-start and refuses handoff, but inside a
 *  vertical ScrollView a near-vertical drag could still steal to scroll. So the
 *  slider disables the host scroll for the gesture's duration: it grabs the
 *  scroll-lock setter from context automatically when a LabShell / ScrollLock-
 *  Provider is above it (NO prop threading), and also accepts an explicit
 *  `onDragActive` for hosts that wire their own. Value/onChange math unchanged. */
/** Cap width. MUST equal `styles.sliderCap.width`, and the travel lane must be
 *  inset by half of it at each end, or the touch map stops being the inverse of
 *  the cap position — the felt bug is that putting a finger ON the cap moves it.
 *  Same contract as ParamLane and amp/kit.tsx's ControlSlider. */
const CAP_W = 24;
/** One delivery tick about a frame long — see the drag notes in DragSlider. */
const DRAG_TICK_MS = 16;
/** Travel (dp) under which a touch is a tap — ParamLane's TAP_SLOP. */
const TAP_SLOP = 5;

export function DragSlider({
  value,
  onChange,
  label,
  readout,
  onHelp,
  onDragActive,
  tint,
  levelTint,
}: {
  value: number; // 0..1
  onChange: (v: number) => void;
  label: string;
  readout?: string;
  /** When set, an ⓘ next to the label opens this control's help popup. */
  onHelp?: () => void;
  /** Fires true on drag start, false on release/terminate — for hosts that
   *  are NOT under a LabShell/ScrollLockProvider and wire their own lock. */
  onDragActive?: (active: boolean) => void;
  /** Accent colour for the fill / thumb / readout (defaults to amber). */
  tint?: string;
  /** LEVEL sliders (owner 2026-08-05): colour the moving fill/thumb by the MIDI
   *  amplitude ramp — blue at the low end → red at max. Overrides `tint`. */
  levelTint?: boolean;
}) {
  const accent = levelTint ? levelColor(value) : tint;
  // Every slider thumb breathes (owner 2026-09-05) so it reads as interactable.
  const pulseStyle = usePulseStyle();
  const [w, setW] = useState(0);
  const wRef = useRef(0);
  wRef.current = w;
  // Edge guard (2026-10-04, owner on a gesture-nav Pixel): a track that runs
  // close to a window edge insets its cap travel so the cap stays ≥ 40 dp
  // from the edge — out of the system back-gesture strip. Far from the
  // edges (most wells) the insets are zero and nothing changes.
  const { ref: trackRef, ins, insRef, measure } = useEdgeGuard({ capW: CAP_W, fallback: NO_INSETS });
  const innerW = Math.max(0, w - ins.l - ins.r);
  // The fill ends UNDER the cap, and the cap travels the inset lane — so it is
  // CAP_W/2 + value*(w - CAP_W), not value*w (w = the guarded travel span).
  const fillW: number | `${number}%` = innerW > 0 ? CAP_W / 2 + value * (innerW - CAP_W) : `${value * 100}%`;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  // Scroll-lock plumbing: context (auto) + explicit prop, kept in a ref so the
  // once-created PanResponder always calls the current setters.
  const ctxLock = useScrollLock();
  const lockRef = useRef({ ctx: ctxLock, prop: onDragActive });
  lockRef.current = { ctx: ctxLock, prop: onDragActive };
  // Held while a finger is down, so an UNMOUNT mid-drag (a second finger on
  // NEXT / a page jump) still releases the host's scroll lock — no release or
  // terminate ever fires for a slider that is gone, and the page stayed
  // frozen (bug pass 2 2026-09-30).
  const draggingRef = useRef(false);
  // The CAP follows the finger on the UI thread while it rides the track
  // (slider audit 2026-10-14 — the ParamLane recipe): drawn from the page's
  // `value`, it waited for the lab's re-render every tick and trailed the
  // finger on a heavy page. At rest it is the page's own value again, so a
  // stepped lab settles the cap on its step.
  const capV = useSharedValue(Math.max(0, Math.min(1, value)));
  const [rest, setRest] = useState(0);
  const setLock = (v: boolean) => {
    draggingRef.current = v;
    if (!v) setRest((n) => n + 1);
    lockRef.current.ctx?.(v);
    lockRef.current.prop?.(v);
  };
  useEffect(() => {
    if (!draggingRef.current) capV.value = Math.max(0, Math.min(1, value));
  }, [value, rest, capV]);
  const capStyle = useAnimatedStyle(() => ({ left: `${capV.value * 100}%` as `${number}%` }));
  useEffect(
    () => () => {
      if (!draggingRef.current) return;
      draggingRef.current = false;
      lockRef.current.ctx?.(false);
      lockRef.current.prop?.(false);
    },
    [],
  );

  // ANCHORED drag math (owner 2026-08-07 fix): the grant tap positions the
  // value once from locationX, then every move applies gestureState.dx to that
  // anchor. locationX becomes unreliable the moment the finger leaves the
  // track's bounds (it re-bases against whatever view is under the finger),
  // which made sliders "whip around" to the opposite end at the extremes —
  // dx never lies. Capture on start so the slider owns the touch immediately.
  const baseRef = useRef(0);
  // ⛔ "CONTROLS ARE SLOW TO RESPOND AND MOVE TOGETHER SOMETIMES" (owner,
  // TestFlight, Line Array Laboratory — its ARRAY tray is three of these).
  // Two causes, both already cured in the rack's ParamLane and copied here:
  //  • MOVE TOGETHER — PanResponder's `g.dx` is the travel of the CENTROID of
  //    every finger on the glass, and the slider that holds the responder gets
  //    every finger's moves. A thumb on a second slider while the first was
  //    held dragged the first. The slider now follows THE FINGER THAT GRABBED
  //    IT (laneFinger) and stays put once that finger lifts.
  //  • SLOW — every touch move went straight to the lab, which rebuilds its
  //    whole scene per move; the moves queued behind the renders and the cap
  //    caught up long after the finger stopped. Moves now keep only the newest
  //    value and hand it over at most once per tick (laneFeed); the grab and
  //    the release are delivered at once, so a tap lands where it touched and
  //    the resting value is exactly the finger's last.
  const fingerRef = useRef<LaneFinger>({ id: undefined, px: 0 });
  /** The grabbing finger's travel at the last move of this touch (null = no
   *  move yet) — what laneLandDx checks a lift point against. */
  const lastDxRef = useRef<number | null>(null);
  const feed = useRef(
    createLaneFeed({
      deliver: (v) => onChangeRef.current(v),
      // A timer, not a rAF (the motion ratchets read a cancelled rAF as a loop).
      schedule: (cb) => setTimeout(cb, DRAG_TICK_MS),
      cancel: (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
    }),
  ).current;
  // An unmount mid-drag (tray closed by a second finger) still delivers the
  // last value rather than dropping it on a dangling timer.
  // []-deps: unmount only (the G6 rule — `feed` is created once anyway).
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => () => feed.end(), []);
  /** Release OR cancel: land on the finger's last x when it travelled, hand
   *  over anything pending, free the scroll. Refs only — the PanResponder
   *  below is created once and keeps this first-render closure. */
  const finishGesture = (ne: LaneLift | undefined) => {
    const lift = laneLandDx(ne, fingerRef.current, lastDxRef.current, TAP_SLOP);
    if (lift != null && wRef.current > 0) {
      const v = laneDragValue(baseRef.current, lift, wRef.current, insRef.current, CAP_W);
      capV.value = v;
      feed.move(v);
    }
    lastDxRef.current = null;
    feed.end();
    setLock(false);
  };
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderGrant: (e) => {
        setLock(true);
        lastDxRef.current = null;
        fingerRef.current = laneFingerAt(e.nativeEvent);
        if (wRef.current > 0) {
          // Read the touch in the INSET lane the cap travels in, so the map is
          // the exact inverse of the cap position (same contract as
          // ParamLane and ControlSlider).
          const v = laneValueAt(e.nativeEvent.locationX, wRef.current, insRef.current, CAP_W);
          // Anchored UNCLAMPED (laneRawAt) so a grab at an end never leaves
          // the cap riding ahead of the finger.
          baseRef.current = laneRawAt(e.nativeEvent.locationX, wRef.current, insRef.current, CAP_W);
          capV.value = v;
          feed.grant(v);
        }
      },
      onPanResponderMove: (e, g) => {
        const dx = laneFingerDx(e.nativeEvent, fingerRef.current, g.dx);
        if (dx === 'lifted') return;
        lastDxRef.current = dx;
        if (wRef.current > 0) {
          const v = laneDragValue(baseRef.current, dx, wRef.current, insRef.current, CAP_W);
          capV.value = v;
          feed.move(v);
        }
      },
      // LAND WHERE THE FINGER LIFTED (emulator pass 2026-10-14): a fast
      // flick delivers few moves — logged on the emulator 2026-10-15, often
      // NONE: grant, then release, nothing between — and PanResponder does
      // not update `g` on release, so the slider settled on the last move.
      // The release event carries the lift point (ParamLane reads it in
      // onEnd). A plain tap (no travel) keeps the grant value.
      // ⛔ …BUT NOT BLINDLY (follow-up 2026-10-15): that lift point can be
      // STALE — the grab point itself — and landing on it snapped every
      // other flick straight back ("does nothing"). laneLandDx uses it only
      // where it carries the travel on; see laneFinger.ts.
      // A cancelled touch ends the same way (this slider refuses every
      // termination request, so a terminate is the platform cancelling it).
      onPanResponderRelease: (e) => finishGesture(e.nativeEvent),
      onPanResponderTerminate: (e) => finishGesture(e?.nativeEvent),
      onPanResponderTerminationRequest: () => false,
    }),
  ).current;

  return (
    <View style={{ gap: 4 }}>
      <View style={styles.sliderHead}>
        <View style={styles.sliderLabelRow}>
          <Text style={styles.sliderLabel}>{label}</Text>
          {onHelp ? (
            <Pressable onPress={onHelp} hitSlop={8} accessibilityRole="button" accessibilityLabel={`${label} — what it does`}>
              <Text style={styles.sliderInfo}>ⓘ</Text>
            </Pressable>
          ) : null}
        </View>
        {readout ? <Text style={[styles.sliderReadout, accent ? { color: accent } : null]}>{readout}</Text> : null}
      </View>
      <View
        ref={trackRef}
        style={styles.sliderTrackWrap}
        onLayout={(e) => {
          setW(Math.round(e.nativeEvent.layout.width));
          measure();
        }}
        {...pan.panHandlers}
        // This control had NO accessibility node whatsoever — no role, no
        // label, no value, no actions — and every child is pointerEvents="none",
        // so a screen reader found nothing focusable between the label and the
        // readout. It is the most-used continuous control in the labs after
        // ParamLane (27 call sites across 13 files), and 23 of those have no
        // stepper beside them either. Same shape as ParamLane's.
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={readout ? `${label}: ${readout}` : label}
        accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}
        // RNW 0.21 drops the accessibilityValue OBJECT; role=slider needs these.
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(value * 100)}
        aria-valuetext={readout ?? undefined}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => {
          const d = e.nativeEvent.actionName === 'increment' ? 0.05 : -0.05;
          onChangeRef.current(Math.max(0, Math.min(1, value + d)));
        }}
      >
        {/* pointerEvents 'none' on every child: RN reports locationX relative to
            the touched TARGET view, so a hittable child (esp. the thumb) would
            report thumb-local coords and snap the value toward 0. Making the
            children transparent keeps the wrap itself the touch target. */}
        {/* A recessed SLOT, and it stays empty behind the cap on an ordinary
            parameter — a fader's slot is a groove the cap slides in, not a
            gauge. Only a LEVEL slider fills it, with the amplitude ramp
            (owner standard 2026-09-05), which carries real information rather
            than restating the cap's position. Same rule as ParamLane. */}
        <View pointerEvents="none" style={[styles.sliderGuard, { left: ins.l, right: ins.r }]}>
        <View pointerEvents="none" style={styles.sliderTrack}>
          {levelTint ? (
            <GradientView
              pointerEvents="none"
              colors={rampColors(value)}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[styles.sliderFill, { width: fillW, opacity: 0.8 }]}
            />
          ) : null}
        </View>
        {/* The cap travels an INSET lane so it never loses half of itself at
            the ends, and the TINT and the PULSE ride its indicator LINE, never
            the body: flooding a cap with colour turns the one hardware element
            back into a coloured pill, and an opacity pulse on the body fades
            the metal itself. Both are owner rulings from 2026-09-11. */}
        <View pointerEvents="none" style={styles.sliderCapTravel}>
          <Animated.View style={[styles.sliderCap, capStyle]}>
            <Animated.View style={[styles.sliderCapLine, accent ? { backgroundColor: accent } : null, pulseStyle]} />
          </Animated.View>
        </View>
        </View>
      </View>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────

/** Output-level bar. Owner ruling 2026-07-26: labeled "LEVEL (dBFS · relative)"
 *  — the COMMANDED generator level, honest by construction; never "SPL". */
export function LevelMeterBar({ levelDb, minDb = -48, maxDb = -12 }: { levelDb: number; minDb?: number; maxDb?: number }) {
  const frac = Math.max(0, Math.min(1, (levelDb - minDb) / (maxDb - minDb)));
  return (
    <View style={{ gap: 3 }}>
      <View style={styles.sliderHead}>
        <Text style={styles.meterLabel}>LEVEL (dBFS · relative)</Text>
        {/* The NUMBER carries the ramp too (owner 2026-08-12): a level readout
            speaks the same blue→red language as the bar beside it. */}
        <Text style={[styles.sliderReadout, { color: levelColor(frac) }]}>{levelDb.toFixed(0)} dBFS</Text>
      </View>
      <View style={styles.meterTrack}>
        {/* A bar whose SIZE encodes level shows the ramp CLIMBING to its tip —
            never a solid block of one colour (owner 2026-08-16). */}
        <GradientView
          colors={rampColors(frac)}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.meterFill, { width: `${frac * 100}%` }]}
        />
      </View>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────

/** Honest card for clients built before the Skia dependency (§1.7): the text
 *  and audio still work; the animated model views need the new dev build. */
export function VizUnavailableCard() {
  return (
    <View style={styles.unavailCard}>
      {/* SH-37 (owner 2026-11-15, "build waves 1 thru 3", D62): no "update the app"
          line in learner text; say what still works, as the store lines elsewhere do. */}
      <Text style={styles.unavailTitle}>THE ANIMATED VIEW DOESN’T SHOW ON THIS DEVICE</Text>
      <Text style={styles.unavailBody}>
        The air-particle and speaker animations can’t be drawn in this version of the app. The lesson
        text and audio work fully; only the moving drawing is missing.
      </Text>
    </View>
  );
}

/** The standing disclosure on every animated model panel. */
export function ConceptBadge({ extra }: { extra?: string }) {
  // ONE PLAIN SENTENCE (owner's decision 3, 2026-11-14; checker K1): the
  // all-caps "CONCEPTUAL MODEL — SLOWED FOR VISIBILITY" line now reads as a
  // sentence-case note. The disclosure stays; only the wording changed.
  return (
    <Text style={styles.modelNote}>
      A picture of the idea, slowed down so you can see it: real air moves hundreds to thousands of times
      faster.{extra ? ` ${extra}` : ''}
    </Text>
  );
}

/** The same plain note look for a module's own disclosure sentence. */
export function PlainModelNote({ children }: { children: string }) {
  return <Text style={styles.modelNote}>{children}</Text>;
}

/**
 * The legend for the TRACER molecules (owner 2026-10-16), shown under the
 * first display that carries them: a dot in the tracer colour, then the plain
 * sentence. Text in the reading column (13 pt), so it never shrinks with the
 * stage. The copy is NEW and flagged for owner review in ./tracer.ts.
 */
export function TracerCaption({ text = TRACER_CAPTION }: { text?: string }) {
  return (
    <View style={styles.tracerRow} accessible accessibilityLabel={text}>
      <View style={styles.tracerDot} />
      <Text style={styles.tracerText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  // CheckQuestion — PURPLE container + eyebrow (owner 2026-08-05).
  checkCard: {
    gap: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(180,91,255,.5)',
    backgroundColor: '#140f1a',
    padding: 12,
  },
  checkEyebrow: { fontFamily: fonts.oswaldSemiBold, fontSize: 10, letterSpacing: 1.4, color: '#c98bff' },
  checkHeadRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  checkCaret: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, color: '#c98bff', width: 12, textAlign: 'center' },
  checkQuestion: { fontFamily: fonts.barlowMedium, fontSize: 14.5, lineHeight: 20, color: colors.textPrimary },
  checkOpt: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2c2c33',
    backgroundColor: '#131316',
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  checkOptGood: { borderColor: 'rgba(55,224,95,.7)', backgroundColor: '#0e130f' },
  checkOptBad: { borderColor: 'rgba(255,80,70,.7)', backgroundColor: '#161010' },
  checkOptText: { fontFamily: fonts.barlowMedium, fontSize: 13.5, lineHeight: 18, color: colors.textSecondary },
  checkOptTextGood: { color: '#37e05f' },
  checkOptTextBad: { color: '#ff6b5e' },
  checkReveal: { fontFamily: fonts.barlowMedium, fontSize: 13, lineHeight: 18, color: '#37e05f' },
  checkHint: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17, color: '#ff8d7a' },
  checkRevealAfterMiss: { fontFamily: fonts.barlowMedium, fontSize: 13, lineHeight: 18, color: colors.textSecondary },

  // DragSlider
  sliderHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  sliderLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sliderInfo: { fontFamily: fonts.barlowRegular, fontSize: 13, color: colors.amber },
  sliderLabel: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 1.2, color: colors.textSecondary },
  sliderReadout: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 0.5, color: colors.amber },
  /** 44, not 30: this is the touch target, and 30 was under the 44 pt minimum.
   *  It is also the faceplate now — panel, not card, with the caught light on
   *  the top edge that the console strip and the rack lane both use. */
  sliderTrackWrap: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.hairline,
    borderTopColor: '#3a3a42',
    backgroundColor: '#141418',
    overflow: 'hidden',
    justifyContent: 'center',
  },
  /** The edge-guarded span the slot and the cap travel live in. */
  sliderGuard: { position: 'absolute', top: 0, bottom: 0 },
  sliderTrack: {
    position: 'absolute',
    left: CAP_W / 2,
    right: CAP_W / 2,
    top: 20,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#0a0a0c',
    borderWidth: 1,
    borderColor: '#000',
    overflow: 'hidden',
  },
  sliderFill: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  /** Inset by half a cap at each end so the cap never clips. */
  sliderCapTravel: { position: 'absolute', left: CAP_W / 2, right: CAP_W / 2, top: 0, bottom: 0 },
  sliderCap: {
    position: 'absolute',
    width: CAP_W,
    top: 5,
    bottom: 5,
    marginLeft: -CAP_W / 2,
    borderRadius: 4,
    backgroundColor: '#26262c',
    borderWidth: 1,
    borderColor: '#3d3d46',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.6,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  sliderCapLine: { width: 2.5, height: 20, borderRadius: 1.25, backgroundColor: colors.amber },

  // LevelMeterBar
  meterLabel: { fontFamily: fonts.oswaldSemiBold, fontSize: 10.5, letterSpacing: 1.2, color: colors.textSecondary },
  meterTrack: { height: 10, borderRadius: 5, backgroundColor: '#1c1c22', overflow: 'hidden' },
  meterFill: { height: 10, opacity: 0.85 }, // colour comes from the ramp gradient, never a fixed fill

  // VizUnavailableCard
  unavailCard: {
    gap: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#26262c',
    backgroundColor: '#131316',
    padding: 14,
  },
  unavailTitle: { fontFamily: fonts.oswaldSemiBold, fontSize: 11.5, letterSpacing: 1.2, color: colors.textSecondary },
  unavailBody: { fontFamily: fonts.barlowRegular, fontSize: 13, lineHeight: 18, color: colors.textSub },

  badge: { fontFamily: fonts.oswaldSemiBold, fontSize: 9, letterSpacing: 1, lineHeight: 13, color: colors.textSub },
  modelNote: { fontFamily: fonts.barlowRegular, fontSize: 12, lineHeight: 16, color: colors.textSub },

  tracerRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  tracerDot: { width: 9, height: 9, borderRadius: 4.5, marginTop: 5, backgroundColor: TRACER_COLOR },
  tracerText: { flex: 1, fontFamily: fonts.barlowMedium, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
});
