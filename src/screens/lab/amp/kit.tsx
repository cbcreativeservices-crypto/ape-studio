/**
 * Amp lab shared kit — the reusable presentation pieces every module uses
 * (build spec Part 4 §2): cards, sliders, learn-more expanders, formula and
 * misconception cards, fault banner, knowledge-check card.
 *
 * COLOR LANGUAGE (one meaning per color, everywhere in this lab; never the
 * only channel — line style / labels / icons back every state):
 *   input signal  cyan  · labels, legends, diagram arrows
 *   output signal green · labels, legends, diagram arrows
 *   + device path gold  · solid
 *   − device path purple· dashed
 *   supply energy amber · dotted arrows
 *   fault/unsafe  red   · banner + text label
 * The signal TRACES themselves and every LEVEL slider follow the app-wide
 * amplitude colour standard (owner 2026-09-05): MIDI-0 blue at silence →
 * green → yellow → orange → red at the rail (`features/tools/levelColor`).
 */
import { Children, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, LayoutChangeEvent, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '../../../theme/tokens';
import { levelColor, rampColors } from '../../../features/tools/levelColor';
import { usePulseStyle } from '../../../features/lab/attentionPulse';
import { NO_INSETS, laneValueAt } from '../rack/laneEdgeGuard';
import { useEdgeGuard } from '../rack/useEdgeGuard';
import { createLaneFeed } from '../rack/laneFeed';
import { laneFingerAt, laneFingerDx, laneLandDx, type LaneFinger, type LaneLift } from '../rack/laneFinger';
import { useScrollLock } from '../scrollLock';
import type { AmpCheck, Misconception } from '../../../features/amp/ampContent';
import { FAULT_COPY } from '../../../features/amp/ampContent';
import { hashSeed, shuffledIndices, type FaultId } from '../../../features/amp/ampModel';
import { AMP_CHECK_WHY } from '../../../features/amp/ampCheckWhy';

/** A wrong pick's own reason (AMP_CHECK_WHY), else a pointer back to the lab. */
export function ampWrongLine(id: string, option: number | null): string {
  return (option != null && AMP_CHECK_WHY[id]?.[option]) || 'Look back at what the module showed you, then try another answer.';
}

export const AMP_COLORS = {
  input: colors.cyan,
  output: colors.green,
  pos: colors.gold,
  neg: colors.purple,
  supply: colors.amber,
  fault: colors.red,
  recovered: colors.greenBright,
} as const;

/* ── text + layout primitives ───────────────────────────────────────────── */

/**
 * Authored font size for every label in a 360-unit module drawing (legibility
 * pass, owner 2026-09-25: 9 pt minimum on a phone). The drawings render at
 * 332 px on a 390-wide phone and 317 px on a 375-wide one (measured
 * 2026-09-26), a 0.88 scale — 10.5 units lands at 9.2 pt on the narrower
 * phone. The old 8.5 landed at 7.8 pt.
 */
export const DIAGRAM_FONT = 10.5;

/** One or two centred lines of SVG text — a box label that no longer has to
 *  squeeze "DRIVER/OUTPUT" onto one line at a size a phone can show. `y` is
 *  the baseline of the middle of the label; `lineH` the line pitch. */
export function BoxLabel({
  x, y, lines, fill, size = DIAGRAM_FONT, family = fonts.oswaldMedium, lineH = 12,
}: {
  x: number; y: number; lines: string[]; fill: string; size?: number; family?: string; lineH?: number;
}) {
  const off = (lines.length - 1) / 2;
  return (
    <>
      {lines.map((l, i) => (
        <SvgText key={i} x={x} y={y + (i - off) * lineH} fontSize={size} fill={fill} textAnchor="middle" fontFamily={family}>
          {l}
        </SvgText>
      ))}
    </>
  );
}

/** A figure's controls as they dock under it in FULL SCREEN (the page draws
 *  them in its own column; here they get the screen's side margin). The same
 *  elements the page shows — state lives in the page. */
export function FigureDock({ children }: { children: ReactNode }) {
  return <View style={styles.figureDock}>{children}</View>;
}

/** Controls two abreast for a dock with many of them (the final challenge's
 *  seven): stacked, they left the enlarged drawing smaller than the page's.
 *  The page still draws the same elements in one column. */
export function ControlGrid({ children }: { children: ReactNode }) {
  return (
    <View style={styles.controlGrid}>
      {Children.map(children, (c, i) => (c != null && c !== false ? <View key={i} style={styles.controlCell}>{c}</View> : null))}
    </View>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <Text style={styles.sectionTitle}>{children}</Text>;
}

export function Body({ children }: { children: ReactNode }) {
  return <Text style={styles.body}>{children}</Text>;
}

export function Card({ children, tone }: { children: ReactNode; tone?: 'plain' | 'accent' }) {
  return <View style={[styles.card, tone === 'accent' && styles.cardAccent]}>{children}</View>;
}

/** Small caps badge for honesty labels: CONCEPTUAL / THEORETICAL / RELATIVE. */
export function HonestyBadge({ label }: { label: string }) {
  return <Text style={styles.honesty}>{label.toUpperCase()}</Text>;
}

export function LearnMore({ title = 'LEARN MORE', children }: { title?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.learnMore}>
      <Pressable
        onPress={() => setOpen(!open)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        style={styles.learnMoreHead}
      >
        <Text style={styles.learnMoreTitle}>{open ? '▾' : '▸'} {title}</Text>
      </Pressable>
      {open ? <View style={{ gap: 8, paddingBottom: 8 }}>{children}</View> : null}
    </View>
  );
}

export function FormulaCard({ title, lines, note }: { title: string; lines: string[]; note?: string }) {
  return (
    <Card>
      <Text style={styles.formulaTitle}>{title}</Text>
      {lines.map((l) => (
        <Text key={l} style={styles.formula}>{l}</Text>
      ))}
      {note ? <Text style={styles.formulaNote}>{note}</Text> : null}
    </Card>
  );
}

export function TakeawayCard({ children }: { children: ReactNode }) {
  return (
    <View style={styles.takeaway}>
      <Text style={styles.takeawayLabel}>TAKEAWAY</Text>
      <Text style={styles.takeawayText}>{children}</Text>
    </View>
  );
}

export function MisconceptionCard({ m }: { m: Misconception }) {
  const [open, setOpen] = useState(false);
  return (
    <Pressable
      onPress={() => setOpen(!open)}
      style={styles.miscon}
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      aria-expanded={open}
      accessibilityLabel={`Misconception: ${m.statement} ${m.correction}${open ? ` ${m.detail}` : ''}`}
    >
      <Text style={styles.misconVerdict}>{m.verdict === 'false' ? 'MYTH' : 'IT DEPENDS'}</Text>
      <Text style={styles.misconStatement}>“{m.statement}”</Text>
      <Text style={styles.misconCorrection}>{m.correction}</Text>
      {open ? <Text style={styles.misconDetail}>{m.detail}</Text> : <Text style={styles.misconMore}>tap for the full story ▸</Text>}
    </Pressable>
  );
}

/* ── fault banner (Part 3 §7: cause, action, check) ─────────────────────── */

export function FaultBanner({ primary, secondary }: { primary: FaultId | null; secondary?: FaultId[] }) {
  /**
   * ── role="alert" IS NOT AN ANNOUNCEMENT (2026-09-18, pass 5 · W17) ────────
   *
   * The children here are <Text>, so the copy has always been readable by
   * swipe. What was missing is the part that makes it an ALERT: nothing was
   * ever spoken when a fault appeared. A learner working the amp by ear got no
   * notice that the rig had faulted — they would find out by eventually
   * swiping into a banner that had been there for a while.
   *
   * The announcement carries the cause and the action, which is what the
   * banner is for. Keyed on `primary` so a change of fault re-announces and a
   * re-render does not.
   */
  useEffect(() => {
    if (!primary) return;
    const f = FAULT_COPY[primary];
    AccessibilityInfo.announceForAccessibility(`${f.title}. ${f.detected} ${f.action}`);
  }, [primary]);
  if (!primary) return null;
  const c = FAULT_COPY[primary];
  return (
    <View style={styles.fault} accessibilityRole="alert">
      <Text style={styles.faultTitle}>⚠ {c.title}</Text>
      <Text style={styles.faultLine}>{c.detected} {c.action}</Text>
      <Text style={styles.faultCheck}>What to do: {c.check}</Text>
      {secondary && secondary.length ? (
        <Text style={styles.faultSecondary}>
          Also present: {secondary.map((f) => FAULT_COPY[f].title.toLowerCase()).join(' · ')}
        </Text>
      ) : null}
    </View>
  );
}

/* ── slider (≥44pt target, accessible, tap + drag) ──────────────────────── */

/** Cap width. MUST equal `styles.sliderCap.width`, and the travel lane must be
 *  inset by half of it at each end, or the touch map stops being the inverse of
 *  the cap position. */
const CAP_W = 24;
/** One delivery tick about a frame long (laneFeed; same as DragSlider). */
const DRAG_TICK_MS = 16;

export function ControlSlider({
  label, value, min, max, step = 0.01, unit = '', onChange, format, disabled, level,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (v: number) => void;
  format?: (v: number) => string;
  disabled?: boolean;
  /** This slider sets a LEVEL (input level, drive, gain-staging level…): the
   *  fill climbs the amplitude ramp from silence-blue to the level's colour and
   *  the thumb takes that colour, so the control speaks the same colour language
   *  as the traces it drives (owner standard 2026-09-05). Leave off for bias,
   *  turns, rail voltage, ratios and other non-level parameters. */
  level?: boolean;
}) {
  // Every slider thumb breathes (5 s: 2.5 s brighter, 2.5 s dimmer) so the
  // control reads as interactable — owner 2026-09-05.
  const pulseStyle = usePulseStyle(!disabled);
  const wRef = useRef(1);
  // The gesture reads the width through a ref (no re-render mid-drag); the
  // FILL has to be laid out from it, so it needs a rendered value too. 0 means
  // "not measured yet" and falls back to the old percentage for one frame.
  const [trackW, setTrackW] = useState(0);
  // Edge guard (2026-10-04, owner on a gesture-nav Pixel): a track that runs
  // close to a window edge insets its cap travel so the cap stays ≥ 40 dp
  // from the edge — out of the system back-gesture strip (laneEdgeGuard.ts).
  // Far from the edges the insets are zero and nothing changes.
  const { ref: trackRef, ins, insRef, measure } = useEdgeGuard({ capW: CAP_W, fallback: NO_INSETS });
  // The value the slider last reported (or was given) — read by the drag so a
  // frame that stays on the same step is dropped.
  const valueRef = useRef(value);
  valueRef.current = value;
  const set = useCallback(
    (x: number, always = false) => {
      // Read the touch in the SAME inset lane the cap travels in. The cap's
      // centre sits at `frac*(W - CAP_W) + CAP_W/2`, so mapping a raw `x/W`
      // is not its inverse: the two agree only at dead centre and diverge to
      // CAP_W/2 at each end (3.75% of range on a 320pt track). The felt bug
      // was that PUTTING A FINGER ON THE CAP moved it — up to 1.5 dB on the
      // de-esser's threshold — and that the cap ran ahead of the finger
      // through a drag, crossing under it at the midpoint. Introduced with
      // the inset travel lane in the 2026-09-11 gear pass, which took the
      // rack lane's look without its geometry contract; ParamLane.tsx has
      // always done this correctly.
      const frac = laneValueAt(x, wRef.current, insRef.current, CAP_W);
      const raw = min + frac * (max - min);
      const snapped = Math.round(raw / step) * step;
      const next = Math.min(max, Math.max(min, snapped));
      // A drag frame that lands on the SAME step is not a change (perf hunt
      // 2026-10-03): callers' onChange builds a fresh state object and marks
      // the page touched, so every finger twitch inside one step re-rendered
      // the whole lab page. The touch-down (grant) always reports.
      if (!always && next === valueRef.current) return;
      valueRef.current = next;
      onChange(next);
    },
    [min, max, step, onChange, insRef],
  );
  // The PanResponder is created ONCE; its handlers must read the CURRENT
  // `set`/`disabled` through refs — the first render's closure would otherwise
  // drive every later drag with a stale onChange/min/max/step (callers pass
  // inline arrows that close over their own state) and a stale disabled flag.
  const setRef = useRef(set);
  setRef.current = set;
  const disabledRef = useRef(!!disabled);
  disabledRef.current = !!disabled;
  // SLIDER AUDIT 2026-10-14 — the DragSlider / ParamLane recipe, which this
  // slider had never taken:
  //  • ANCHORED: every move read `locationX`, which re-bases against whatever
  //    is under the pointer once it leaves the track (react-native-web), so
  //    the cap could whip to the far end. The grab's x plus THE GRABBING
  //    FINGER's travel (laneFinger) is the finger's x in track space — the
  //    same map, never re-based, and a second finger never moves it.
  //  • FED: moves keep the newest x and reach the lab at most once a tick
  //    (laneFeed); the grab and the release land at once.
  //  • SCROLL LOCK: the host page's scroll is held for the drag (and released
  //    if the slider unmounts mid-drag), so a slightly diagonal drag rides
  //    the slider instead of scrolling the page out from under it.
  const fingerRef = useRef<LaneFinger>({ id: undefined, px: 0 });
  const grabXRef = useRef(0);
  /** The finger's travel at the last move (null = none yet) — laneLandDx. */
  const lastDxRef = useRef<number | null>(null);
  const ctxLock = useScrollLock();
  const ctxLockRef = useRef(ctxLock);
  ctxLockRef.current = ctxLock;
  const heldRef = useRef(false);
  const lockRef = useRef((v: boolean) => {
    if (heldRef.current === v) return;
    heldRef.current = v;
    ctxLockRef.current?.(v);
  });
  const feed = useRef(
    createLaneFeed({
      deliver: (x) => setRef.current(x),
      // A timer, not a rAF (the motion ratchets read a cancelled rAF as a loop).
      schedule: (cb) => setTimeout(cb, DRAG_TICK_MS),
      cancel: (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
    }),
  ).current;
  // []-deps: unmount only (the G6 rule — `feed` and `lockRef` are created once).
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => () => {
    feed.end();
    lockRef.current(false);
  }, []);
  /** Release OR cancel (refs only — the PanResponder keeps this closure). */
  const finishGesture = (ne: LaneLift | undefined) => {
    const lift = laneLandDx(ne, fingerRef.current, lastDxRef.current, 5);
    if (lift != null) feed.move(grabXRef.current + lift);
    lastDxRef.current = null;
    feed.end();
    lockRef.current(false);
  };
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => !disabledRef.current,
      onMoveShouldSetPanResponder: (_e, g) => !disabledRef.current && Math.abs(g.dx) > Math.abs(g.dy),
      // Once a horizontal drag is ours, the parent ScrollView must not take it back.
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        lockRef.current(true);
        fingerRef.current = laneFingerAt(e.nativeEvent);
        grabXRef.current = e.nativeEvent.locationX;
        lastDxRef.current = null;
        feed.end(); // nothing of an earlier drag is left to land late
        setRef.current(e.nativeEvent.locationX, true);
      },
      onPanResponderMove: (e, g) => {
        const dx = laneFingerDx(e.nativeEvent, fingerRef.current, g.dx);
        if (dx === 'lifted') return;
        lastDxRef.current = dx;
        feed.move(grabXRef.current + dx);
      },
      // Land where the finger LIFTED (emulator pass 2026-10-14, as DragSlider):
      // PanResponder gives no release move, so a fast flick stopped short.
      // ⛔ Not blindly (2026-10-15): the lift point can be STALE — the grab
      // point — and landing on it snapped every other flick back; laneLandDx
      // uses it only where it carries the travel on. A cancelled touch ends
      // the same way.
      onPanResponderRelease: (e) => finishGesture(e.nativeEvent),
      onPanResponderTerminate: (e) => finishGesture(e?.nativeEvent),
    }),
  ).current;
  const frac = (value - min) / (max - min || 1);
  const shown = format ? format(value) : `${Math.round(value * 100) / 100}${unit}`;
  // The fill ends under the CAP, and the cap travels the INSET lane — so it is
  // `CAP_W/2 + frac*(W - CAP_W)`, not `frac*W`. Spanning the full track put the
  // fill tip up to 12 pt from the cap at the ends (dead-on only at centre),
  // the same miscalibration the rack lane's tick stops had: an indicator
  // measured against the wrong lane.
  const innerW = trackW - ins.l - ins.r;
  const fillW: number | `${number}%` =
    trackW > 0 ? ins.l + CAP_W / 2 + frac * Math.max(0, innerW - CAP_W) : `${frac * 100}%`;
  return (
    <View style={[styles.sliderWrap, disabled && { opacity: 0.4 }]}>
      <View style={styles.sliderHead}>
        <Text style={styles.sliderLabel}>{label}</Text>
        <Text style={styles.sliderValue}>{shown}</Text>
      </View>
      <View
        ref={trackRef}
        {...pan.panHandlers}
        onLayout={(e: LayoutChangeEvent) => {
          const w = Math.max(1, e.nativeEvent.layout.width);
          wRef.current = w;
          setTrackW((prev) => (prev === w ? prev : w));
          measure();
        }}
        style={styles.sliderTrack}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{ text: shown }}
        // RNW 0.21 drops the accessibilityValue object. aria-valuenow is REQUIRED
        // on role=slider, so the numeric bounds ride alongside the formatted text.
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={shown}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        // A disabled slider is dimmed and ignores touch, but said nothing to a
        // screen reader and still moved on an increment action. No caller
        // passes `disabled` today; this keeps the first one that does honest.
        accessibilityState={{ disabled: !!disabled }}
        aria-disabled={!!disabled}
        onAccessibilityAction={(e) => {
          if (disabled) return;
          // SNAP to the same grid the drag uses. Unsnapped, a tenth-of-range
          // step walked straight off it: on the transformer-turns slider
          // (min 100, max 1000, step 50) the a11y step is 90, so incrementing
          // from 300 landed on 390 — a value a drag can never produce — and
          // repeated steps walked 390, 480, 570, permanently off the 50-turn
          // grid the lesson's ratio formula is built on.
          const d = (max - min) / 10;
          const raw = value + (e.nativeEvent.actionName === 'increment' ? d : -d);
          const snapped = Math.round(raw / step) * step;
          onChange(Math.min(max, Math.max(min, snapped)));
        }}
      >
        {/* The fill must end under the CAP, and the cap travels the INSET lane
            — so the fill spans `CAP_W/2 + frac*(W - CAP_W)`, not `frac*W`.
            Spanning the full track put the fill tip up to 12 pt away from the
            cap at the ends (dead-on only at centre), which is the same
            miscalibration the rack lane's tick stops had: an indicator
            measured against the wrong lane. Unrounded for the same reason the
            cap is — 101 stops quantised the ramp tip while the cap moved
            smoothly. */}
        {level ? (
          <LinearGradient
            colors={rampColors(frac)}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.sliderFill, { width: fillW, opacity: 0.55 }]}
          />
        ) : (
          <View style={[styles.sliderFill, { width: fillW }]} />
        )}
        {/* A brushed CAP with a coloured indicator line, not a bare coloured
            bar (gear design pass 2026-09-11). This one component is the
            continuous control in the whole amp lab, the de-esser, the envelope
            lab and the patchbay pages, so the fader vocabulary the mixing
            console and the rack dock speak reaches all of them from here.
            The LEVEL ramp keeps its colour — it moves to the line, which is
            what you read against the scale. */}
        {/* The cap travels inside an INSET lane, not the full width. A 24 pt
            cap positioned at 0% / 100% of a clipped track loses half of itself
            at each end — the old 5 pt bar never showed the problem. A real cap
            travels within its slot and stays whole. */}
        <View pointerEvents="none" style={[styles.sliderCapTravel, { left: CAP_W / 2 + ins.l, right: CAP_W / 2 + ins.r }]}>
          {/* Unrounded percent: `Math.round(frac*100)` pinned the cap to 101
              stops, so a control with more steps than that (the de-esser's
              detector frequency, the envelope's attack/decay/release/hold)
              moved its readout without moving its cap. */}
          <View style={[styles.sliderCap, { left: `${frac * 100}%` }]}>
            {/* The PULSE rides the indicator LINE, not the cap body. It is an
                opacity animation, so on the body it faded the brushed metal
                and its border to 42% twice a cycle and the track showed
                through the "metal" — the same mistake as flooding a cap with
                tint, which the owner ruled against on 2026-09-11. */}
            <Animated.View
              style={[styles.sliderCapLine, { backgroundColor: level ? levelColor(frac) : colors.green }, pulseStyle]}
            />
          </View>
        </View>
      </View>
    </View>
  );
}

/* ── segmented choice row (class selector, view toggles) ────────────────── */

export function SegRow<T extends string | number>({
  options, value, onChange, label,
}: {
  options: { key: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label?: string;
}) {
  return (
    <View style={{ gap: 4 }}>
      {label ? <Text style={styles.sliderLabel}>{label}</Text> : null}
      <View style={styles.segRow} accessibilityRole="tablist">
        {options.map((o) => (
          <Pressable
            key={o.key}
            onPress={() => onChange(o.key)}
            style={[styles.segBtn, value === o.key && styles.segBtnOn]}
            accessibilityRole="tab"
            accessibilityState={{ selected: value === o.key }}
            aria-selected={value === o.key}
          >
            <Text style={[styles.segText, value === o.key && styles.segTextOn]}>{o.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

/* ── knowledge check (instructional: explain, allow retry) ──────────────── */

/**
 * Options are dealt in a presentation order (stable for this mount) and
 * judged by AUTHORED index. Only the FIRST pick is reported to `onAnswered`
 * (that is the mastery record); later picks are the learner applying the
 * explanation — which is why a wrong pick shows the explanation but does NOT
 * light up the correct option (it used to, then asked you to "pick again").
 */
export function CheckCard({
  check, onAnswered,
}: {
  check: AmpCheck;
  onAnswered?: (correct: boolean) => void;
}) {
  const mountSeed = useRef(Math.floor(Math.random() * 0x7fffffff)).current;
  const order = useMemo(
    () => (check.keepOrder ? check.options.map((_, i) => i) : shuffledIndices(check.options.length, hashSeed(check.id) ^ mountSeed)),
    [check.id, check.keepOrder, check.options.length, mountSeed],
  );
  const [picked, setPicked] = useState<number | null>(null); // authored index
  const [attempts, setAttempts] = useState(0);
  // Distinct wrong options tried (phase 2 check card, 2026-11-14): the first
  // miss shows THAT option's reason (AMP_CHECK_WHY), never the explanation,
  // which names the answer; from the second different miss the explanation
  // shows too.
  const [missed, setMissed] = useState<ReadonlySet<number>>(new Set());
  const reported = useRef(false);
  const answered = picked != null;
  const correct = picked === check.correct;
  return (
    <Card tone="accent">
      <Text style={styles.checkQ}>{check.q}</Text>
      <View style={{ gap: 6 }}>
        {order.map((i) => {
          const o = check.options[i];
          const isRight = answered && correct && i === check.correct;
          const isWrongPick = answered && picked === i && !correct;
          return (
            <Pressable
              key={i}
              disabled={answered && correct}
              onPress={() => {
                const ok = i === check.correct;
                setPicked(i);
                setAttempts((a) => a + 1);
                if (!ok) setMissed((m) => (m.has(i) ? m : new Set([...m, i])));
                if (!reported.current) {
                  reported.current = true;
                  onAnswered?.(ok);
                }
                AccessibilityInfo.announceForAccessibility?.(ok ? 'Correct.' : `Not quite. ${ampWrongLine(check.id, i)}`);
              }}
              style={[styles.checkOpt, isRight && styles.checkRight, isWrongPick && styles.checkWrong]}
              accessibilityRole="button"
              accessibilityState={{ disabled: answered && correct, selected: picked === i }}
              aria-disabled={answered && correct}
              aria-pressed={picked === i}
              accessibilityLabel={o}
            >
              <Text style={[styles.checkOptText, isRight && { color: colors.green }, isWrongPick && { color: colors.red }]}>
                {o}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {answered ? (
        <Text style={[styles.checkExplain, { color: correct ? colors.green : colors.gold }]}>
          {correct
            ? `✓ ${check.explain}${attempts > 1 ? ' (You got it on a later try. The summary records your first pick.)' : ''}`
            : `✗ Not quite — try another. ${ampWrongLine(check.id, picked)}${missed.size >= 2 ? ` ${check.explain}` : ''}`}
        </Text>
      ) : null}
    </Card>
  );
}

/* ── styles ─────────────────────────────────────────────────────────────── */

const styles = StyleSheet.create({
  sectionTitle: { color: colors.amberLabel, fontFamily: fonts.oswaldMedium, fontSize: 12, letterSpacing: 2, marginTop: 12 },
  body: { color: colors.textSub, fontFamily: fonts.barlowRegular, fontSize: 13.5, lineHeight: 19 },
  card: { borderRadius: 12, borderWidth: 1, borderColor: colors.hairline, backgroundColor: '#131315', padding: 12, gap: 6 },
  cardAccent: { borderColor: colors.steelBorder, backgroundColor: '#121216' },
  figureDock: { paddingHorizontal: 12, gap: 8 },
  controlGrid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 6 },
  controlCell: { flexBasis: '46%', flexGrow: 1 },
  // Honesty labels CARRY MEANING (illustrative / relative / conceptual) — they
  // sit at the chrome floor's top, not below it.
  honesty: { color: colors.textMuted, fontFamily: fonts.oswaldMedium, fontSize: 10.5, letterSpacing: 1.5 },
  learnMore: { borderRadius: 10, borderWidth: 1, borderColor: colors.hairlineDim, paddingHorizontal: 10, paddingVertical: 2, gap: 4, backgroundColor: '#101013' },
  learnMoreHead: { minHeight: 44, justifyContent: 'center' }, // 44pt target
  learnMoreTitle: { color: colors.cyanBright, fontFamily: fonts.oswaldMedium, fontSize: 12, letterSpacing: 1.5 },
  formulaTitle: { color: colors.textPrimary, fontFamily: fonts.oswaldMedium, fontSize: 13 },
  formula: { color: colors.cyanBright, fontFamily: fonts.barlowMedium, fontSize: 14.5, lineHeight: 21 },
  formulaNote: { color: colors.textMuted, fontFamily: fonts.barlowRegular, fontSize: 12, lineHeight: 16 },
  takeaway: { borderRadius: 12, borderWidth: 1, borderColor: colors.green, backgroundColor: '#0f2416', padding: 14, gap: 4, marginTop: 8 },
  takeawayLabel: { color: colors.green, fontFamily: fonts.oswaldMedium, fontSize: 11, letterSpacing: 2 },
  takeawayText: { color: colors.textPrimary, fontFamily: fonts.barlowMedium, fontSize: 14.5, lineHeight: 20 },
  miscon: { borderRadius: 12, borderWidth: 1, borderColor: colors.steelBorder, backgroundColor: '#15121a', padding: 12, gap: 5 },
  misconVerdict: { color: colors.purple, fontFamily: fonts.oswaldMedium, fontSize: 10.5, letterSpacing: 2 },
  misconStatement: { color: colors.textPrimary, fontFamily: fonts.barlowMediumItalic, fontSize: 14 },
  misconCorrection: { color: colors.textSecondary, fontFamily: fonts.barlowRegular, fontSize: 13, lineHeight: 18 },
  misconDetail: { color: colors.textSub, fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17 },
  misconMore: { color: colors.textMuted, fontFamily: fonts.barlowRegular, fontSize: 11 },
  fault: { borderRadius: 12, borderWidth: 1.5, borderColor: colors.red, backgroundColor: '#241012', padding: 12, gap: 4 },
  faultTitle: { color: colors.red, fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 1 },
  faultLine: { color: colors.textPrimary, fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17 },
  faultCheck: { color: colors.textSub, fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17 },
  faultSecondary: { color: colors.textMuted, fontFamily: fonts.barlowRegular, fontSize: 11.5 },
  sliderWrap: { gap: 6, minHeight: 56 },
  sliderHead: { flexDirection: 'row', justifyContent: 'space-between' },
  sliderLabel: { color: colors.textSecondary, fontFamily: fonts.barlowMedium, fontSize: 13 },
  sliderValue: { color: colors.cyanBright, fontFamily: fonts.oswaldMedium, fontSize: 13 },
  sliderTrack: {
    height: 44, borderRadius: 10, backgroundColor: '#141418', borderWidth: 1, borderColor: colors.hairline,
    // Caught light along the top edge — the difference between a panel and a
    // card, and the same cue the console strip and the rack lane use.
    borderTopColor: '#3a3a42',
    justifyContent: 'center', overflow: 'hidden',
  },
  sliderFill: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: '#1d2b22' },
  /** The cap: brushed body standing proud of the panel, with the value line
   *  inside it. Geometry deliberately matches the rack dock lane so a student
   *  meets ONE fader across the whole app. */
  /** Inset by half a cap at each end so the cap never clips. */
  sliderCapTravel: { position: 'absolute', left: 12, right: 12, top: 0, bottom: 0 },
  sliderCap: {
    position: 'absolute',
    width: 24,
    top: 5,
    bottom: 5,
    marginLeft: -12,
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
  sliderCapLine: { width: 2.5, height: 20, borderRadius: 1.25 },
  segRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  segBtn: {
    minHeight: 44, minWidth: 52, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: colors.hairline,
    alignItems: 'center', justifyContent: 'center', backgroundColor: '#131315',
  },
  segBtnOn: { borderColor: colors.green, backgroundColor: '#12241a' },
  segText: { color: colors.textSecondary, fontFamily: fonts.barlowMedium, fontSize: 13 },
  segTextOn: { color: colors.green },
  checkQ: { color: colors.textPrimary, fontFamily: fonts.barlowMedium, fontSize: 14, lineHeight: 19 },
  checkOpt: {
    minHeight: 44, borderRadius: 10, borderWidth: 1, borderColor: colors.hairline, justifyContent: 'center',
    paddingHorizontal: 10, paddingVertical: 8, backgroundColor: '#101013',
  },
  checkRight: { borderColor: colors.green, backgroundColor: '#0f2416' },
  checkWrong: { borderColor: colors.red, backgroundColor: '#241012' },
  checkOptText: { color: colors.textSecondary, fontFamily: fonts.barlowRegular, fontSize: 13.5 },
  checkExplain: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17 },
});
