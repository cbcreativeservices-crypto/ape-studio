/**
 * STAGE 8 — Ceiling & Overhead Installations (spec §32).
 *
 * One suspended-ceiling CUTAWAY (structural deck + joists, hanger wires, grid
 * + tiles, ductwork, sprinkler main with heads, conduit, a light fixture, a
 * cable tray section, J-hooks) with the owner-spec visibility toggle:
 * ABOVE CEILING · AS FOUND (the section with the previous contractor's work)
 * vs FINISHED VIEW — the SAME section, same scale and framing, after the work
 * is done right (owner 2026-09-28: a true before/after of one space; the old
 * finished view framed the ceiling from another viewpoint). Default ABOVE for
 * the exercises.
 *
 * EXERCISE 1 — FIND THE PROBLEMS: the 8 CI_CEILING_DEFECTS drawn at their
 * data positions as visibly-wrong details; tappable ≥44dp markers plus the
 * accessible SUSPECT LIST alternative. 6 of 8 required to continue.
 * EXERCISE 2 — INSTALL THE ROUTE: the SpecCard ritual (the SYSTEM's criteria
 * are supplied — never folklore), then pathway choice → J-hook placement on a
 * 12-unit span to the supplied spec → confirm.
 *
 * MOTION (owner 2026-08-24 — this scene used to be two static slides):
 *   • the FINISHED ↔ ABOVE toggle is a CROSS-DISSOLVE over one section: the
 *     building, the other trades and the grid never move; the corrected work
 *     fades out as the as-found work fades up in depth order (existing cable
 *     → the install → the markers). It reverses cleanly.
 *   • unfound defects breathe on INDIVIDUAL phases; a found one stops, springs
 *     into its found state, and the counter ticks up.
 *   • the money moment: every hook placed or pulled RE-SETTLES the run's sag on
 *     a spring, span by span. Sag grows with the SQUARE of the unsupported
 *     span (the actual physics, and the actual lesson), the over-long span
 *     glows and breathes, and when the spacing meets the supplied spec the run
 *     settles into a clean catenary chain.
 *   • confirming installs the bundle along itself — tray lead-in, then the
 *     supported run, ending at the bushed sleeve.
 * Primitive-prop animation only (see motion.tsx's hard-won react-native-svg
 * rule): the sag morphs by animating the path's `d`, groups fade via <G
 * opacity>.
 *
 * Completion: both exercises → onComplete({ safety, routing, protection,
 * serviceability }), fired once. A11y: labeled buttons, announced verdicts,
 * replay via `completed`; reduced motion collapses every duration to 0 with
 * identical end states. Training visualization — honest geometry only.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { JacketPath, shade, tint as lighten } from '../svgArt';
import { CeilingDefects, CorrectedExisting, GREEN_LANE_DY, GREEN_TRAY_Y, GridAndTiles, JHookDrop, OtherTrades, PlenumStructure, TRAY, WallSleeve } from './ceilingArt';
/** Type-only: the motion kit re-exports the hooks, not the SharedValue type. */
import type { SharedValue } from 'react-native-reanimated';
import { colors, fonts } from '../../../../theme/tokens';
import { OptionChip, lessonStyles } from '../../cable/lessons/bits';
import { CiSection, FindProgress, RuleFeedback, SpecCard, announceComplete } from '../bits';
import { mistakeById } from '../data/mistakes';
import { ExpandableFigure } from '../../kit/ExpandableFigure';
import { CI_CEILING_DEFECTS, CI_CEILING_INSTALL_STEPS, CI_SUPPORT_SPACING_SPEC } from '../data/scenarios';
import { clamp100 } from '../engine/score';
import {
  ACircle,
  AG,
  ALine,
  APath,
  Appear,
  CI_EASE,
  CI_MOTION,
  CI_SPRING,
  CI_SPRING_UI,
  Stagger,
  cancelAnimation,
  useAnimatedProps,
  useCiMotion,
  useCountUp,
  useDrawIn,
  useSettle,
  useSharedValue,
  useTween,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
} from '../motion';
import type { CiModuleProps } from '../registry';
import { CollapsibleSection } from '../../LabShell';

/** This scene's own teaching colors (CI-01): folded under the drawing, which
 *  carries the OWN COLORS tag so the change from the lab's key is flagged
 *  where the colors are seen. */
export const CEILING_COLOR_KEY =
  'Teaching colors, this scene only: gray / blue / orange = other tenants’ bundle · cyan + green = the previous contractor’s runs · violet = your bundle · red = sprinkler. Rings = details to inspect. These colors differ from the cable-type key.';
/** The tag drawn on the above-ceiling view (CI-01). */
export const CEILING_OWN_COLORS_TAG = 'THIS SCENE’S OWN COLORS · KEY BELOW';

const VB_W = 360;
const VB_H = 220;
const FIND_REQUIRED = 6;

/* Exercise 2 span: tray end → far-wall sleeve = 12 grid units. */
const SPAN_X0 = 178;
const SPAN_UNITS = 12;
const UNIT_PX = 13;
const SPEC_MAX_GAP = 4; // from CI_SUPPORT_SPACING_SPEC — "supports every 4 units"
const HOOK_SLOTS = Array.from({ length: SPAN_UNITS - 1 }, (_, i) => i + 1); // U1..U11

/* ── the sag model ──────────────────────────────────────────────────────── */
/** Height of the supported run (level, as a real ceiling run is). */
const RUN_Y = 129.6;
/** Sag is sampled at fixed x positions so the path morphs with a CONSTANT
 *  command count — the only way a spring can carry it. */
const SAMPLES = 21;
const RUN_XS = Array.from({ length: SAMPLES }, (_, i) => SPAN_X0 + (i / (SAMPLES - 1)) * SPAN_UNITS * UNIT_PX);
/** Dip grows with the SQUARE of the span (real cable physics): a 4-unit span
 *  barely dips, a 12-unit unsupported span bottoms out at the cap. */
const SAG_K = 0.3;
/** The supplied spec's sag limit (½ span unit), drawn under the run. */
const SAG_LIMIT = UNIT_PX / 2;
const SAG_MAX = 20;
/** Where the run enters the far wall through the bushed sleeve. */
const SLEEVE_X = 342;
const SLEEVE_Y = 126;
/** Over-estimated path length for the install draw (over-estimate is safe). */
const RUN_LEN = 230;
const LEAD_LEN = 260;

const PATH_OPTS: { id: string; label: string; good: boolean; short: string }[] = [
  {
    id: 'tray',
    label: 'Use the tray for its length, then J-hooks to the wall sleeve',
    good: true,
    short: 'The bundle rides in the tray as far as the tray goes, then purpose-built hooks carry it the rest of the way. The building structure supports the whole run.',
  },
  {
    id: 'tiles',
    label: 'Lay the bundle across the ceiling tiles',
    good: false,
    short: 'Tiles are a ceiling finish, not a support. Where the electrical code is adopted, this is a violation (confirm with the AHJ, the official who approves the work). The audio pair lying across the tiles in Exercise 1 is the same mistake.',
  },
  {
    id: 'duct',
    label: 'Tie it along the supply duct — it heads the right way',
    good: false,
    short: 'The duct is another trade\'s system, never a cable support — and every duct service call now starts by cutting your bundle free.',
  },
];

/** Sampled sag profile for a support set — honest catenary per span, never a
 *  magic straight line. Supports are the tray end (U0), the wall (U12) and
 *  every placed hook. */
function sagProfile(units: number[]): number[] {
  const sup = [0, ...units.slice().sort((a, b) => a - b), SPAN_UNITS];
  const ys: number[] = [];
  for (let i = 0; i < SAMPLES; i++) {
    const u = (i / (SAMPLES - 1)) * SPAN_UNITS;
    let a = 0;
    let b = SPAN_UNITS;
    for (let j = 1; j < sup.length; j++) {
      if (u <= sup[j] + 1e-6) {
        a = sup[j - 1];
        b = sup[j];
        break;
      }
    }
    const span = Math.max(1e-6, b - a);
    const s = (u - a) / span;
    ys.push(RUN_Y + 4 * Math.min(SAG_MAX, SAG_K * span * span) * s * (1 - s));
  }
  return ys;
}

/** The widest unsupported span, in units, with its unit bounds. */
function widestSpan(units: number[]) {
  const sup = [0, ...units.slice().sort((a, b) => a - b), SPAN_UNITS];
  let gap = 0;
  let a = 0;
  let b = SPAN_UNITS;
  for (let i = 1; i < sup.length; i++) {
    if (sup[i] - sup[i - 1] > gap) {
      gap = sup[i] - sup[i - 1];
      a = sup[i - 1];
      b = sup[i];
    }
  }
  return { gap, a, b };
}

/** Path string for a profile — used for the constant rest pose. */
function profileD(ys: number[]): string {
  let d = '';
  for (let i = 0; i < ys.length; i++) d += `${i === 0 ? 'M' : 'L'}${RUN_XS[i].toFixed(1)} ${ys[i].toFixed(1)} `;
  return `${d}L${SLEEVE_X} ${SLEEVE_Y}`;
}

/* ── scene-local motion helpers ─────────────────────────────────────────── */

/** Constant rest pose: React skips unchanged props, so a re-render mid-flight
 *  can never re-commit a static value over the native animated one. */
function useRest<T>(v: T): T {
  return useRef(v).current;
}

/** motion.tsx types useSettle's `spring` option as CI_SPRING's literal shape,
 *  so the snappier furniture spring needs one cast to get through. */
const SPRING_UI = CI_SPRING_UI as unknown as typeof CI_SPRING;

/** 0..1 ramp inside a window — the depth-order and stagger workhorse. */
const ramp = (v: number, a: number, b: number) => {
  'worklet';
  return Math.max(0, Math.min(1, (v - a) / (b - a)));
};

/**
 * Breathing driver with its OWN phase — eight defect markers must never pulse
 * in unison (owner 2026-08-24). Silent when `run` is false / reduced motion.
 */
function useBreath({ run, period = 1500, delay = 0 }: { run: boolean; period?: number; delay?: number }) {
  const m = useCiMotion();
  const t = useSharedValue(0);
  useEffect(() => {
    cancelAnimation(t);
    if (!run || !m.loops) {
      t.value = 0;
      return;
    }
    t.value = 0;
    t.value = withDelay(delay, withRepeat(withTiming(1, { duration: period, easing: CI_EASE.inOut }), -1, true));
    return () => cancelAnimation(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run, period, delay, m.loops]);
  return t;
}

/** One depth plane of the cutaway, fading up inside its own window of the
 *  reveal. Deck first, then services, then cable — the ceiling opening. */
function Layer({ t, from, to, above, children }: { t: SharedValue<number>; from: number; to: number; above: boolean; children: ReactNode }) {
  const rest = useRest(above ? 1 : 0);
  const p = useAnimatedProps(() => ({ opacity: ramp(t.value, from, to) }));
  return (
    <AG opacity={rest} animatedProps={p}>
      {children}
    </AG>
  );
}

/** The FINISHED plane: fully present at rv 0 (finished), gone by the time the
 *  as-found work has faded up — the two cross-dissolve over one section. */
function FinishedLayer({ t, above, children }: { t: SharedValue<number>; above: boolean; children: ReactNode }) {
  const rest = useRest(above ? 0 : 1);
  const p = useAnimatedProps(() => ({ opacity: 1 - ramp(t.value, 0.08, 0.5) }));
  return (
    <AG opacity={rest} animatedProps={p}>
      {children}
    </AG>
  );
}

/** A run that installs itself along its path (mounted when it's time) —
 *  a shaded jacket, never a flat stroke. */
function InstalledRun({ d, len, color, width, delay = 0 }: { d: string; len: number; color: string; width: number; delay?: number }) {
  const { progress } = useDrawIn(len, { run: true, delay });
  return <JacketPath d={d} color={color} width={width} pv={progress} len={len} />;
}

/** A defect marker: breathes on its own phase until found, then springs into
 *  its found state and stops. */
function DefectMarker({ cx, cy, index, found, run, quiet }: { cx: number; cy: number; index: number; found: boolean; run: boolean; quiet: boolean }) {
  const breath = useBreath({ run: run && !found, period: 1320 + (index % 4) * 170, delay: index * 185 });
  const k = useSettle(found ? 1 : 0, { spring: SPRING_UI });
  const restRing = useRest(run && !found ? 0.5 : 0);
  const restTick = useRest(found ? 1 : 0);
  const ring = useAnimatedProps(() => ({ r: 11 + 8 * breath.value, opacity: 0.5 * (1 - breath.value) }));
  const core = useAnimatedProps(() => ({ r: 11 + 1.8 * k.value }));
  const tick = useAnimatedProps(() => ({ opacity: k.value }));
  return (
    <G opacity={quiet ? 0.35 : 1}>
      <ACircle cx={cx} cy={cy} r={11} fill="none" stroke="#6f7378" strokeWidth={1.6} opacity={restRing} animatedProps={ring} />
      <ACircle
        cx={cx}
        cy={cy}
        r={11}
        fill="none"
        stroke={found ? colors.green : '#6f7378'}
        strokeWidth={found ? 2 : 1.3}
        strokeDasharray={found ? undefined : '3 4'}
        animatedProps={core}
      />
      <AG opacity={restTick} animatedProps={tick}>
        {/* the tick sits on a badge at the ring's shoulder — never over the
            evidence the ring encloses */}
        <Circle cx={cx + 9.5} cy={cy - 9.5} r={5.2} fill="#0f1a12" stroke={colors.green} strokeWidth={1.1} />
        <SvgText x={cx + 9.5} y={cy - 6.2} fill={colors.green} fontSize={9.6} fontFamily={fonts.oswaldSemiBold} textAnchor="middle">
          ✓
        </SvgText>
      </AG>
    </G>
  );
}

/** A unit tick on the span — arrives on a stagger, lengthens when its hook
 *  goes in. */
function Tick({ x, index, on }: { x: number; index: number; on: boolean }) {
  const m = useCiMotion();
  const t = useSharedValue(m.reduce ? 1 : 0);
  const k = useSettle(on ? 1 : 0, { spring: SPRING_UI });
  useEffect(() => {
    cancelAnimation(t);
    if (m.reduce) {
      t.value = 1;
      return;
    }
    t.value = 0;
    t.value = withDelay(index * 26, withTiming(1, { duration: CI_MOTION.quick, easing: CI_EASE.out }));
    return () => cancelAnimation(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, m.reduce]);
  const p = useAnimatedProps(() => ({ opacity: t.value, y2: 144 + 4 * k.value, strokeWidth: 1.2 + 0.9 * k.value }));
  const n = useAnimatedProps(() => ({ opacity: t.value }));
  return (
    <>
      <ALine x1={x} y1={138} x2={x} y2={144} stroke={on ? colors.amber : '#8d9199'} strokeWidth={1.2} opacity={0} animatedProps={p} />
      <AG opacity={0} animatedProps={n}>
        <SvgText x={x} y={157.4} fill={on ? colors.amber : '#b9bdc6'} fontSize={9.6} fontFamily={fonts.oswaldSemiBold} textAnchor="middle">
          {String(index + 1)}
        </SvgText>
      </AG>
    </>
  );
}

/** J-hook geometry for the learner's run: saddle radius, saddle bottom (the
 *  run's underside), top of the back arm where the rod lands. */
const HOOK_W = 4.5;
const HOOK_SADDLE = 131;
const HOOK_ARM_TOP = HOOK_SADDLE - HOOK_W - 7;

/** A placed hook's rod, drawn in the layer BEHIND the other trades — it hangs
 *  from the deck and passes behind the main, the conduit and the bundle. */
function PlacedHookRod({ x }: { x: number }) {
  return (
    <>
      <Rect x={x - HOOK_W - 2.4} y={14} width={4.8} height={1.4} fill="#9aa0a8" />
      <Line x1={x - HOOK_W} y1={15} x2={x - HOOK_W} y2={HOOK_ARM_TOP} stroke="#9aa0a8" strokeWidth={0.8} />
    </>
  );
}

/** A placed J-hook — hung from its rod, the J drops the last few units and
 *  settles under the cable. */
function PlacedHook({ x }: { x: number }) {
  const m = useCiMotion();
  const k = useSharedValue(m.reduce ? 1 : 0);
  useEffect(() => {
    cancelAnimation(k);
    if (m.reduce) {
      k.value = 1;
      return;
    }
    k.value = withSpring(1, CI_SPRING_UI);
    return () => cancelAnimation(k);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m.reduce]);
  const hookD = (dy: number) => {
    'worklet';
    // the formed J: the rod lands on the tall back arm, the saddle bottom sits
    // under the cable (run centre 129.6 + half its jacket), a short front lip
    const top = HOOK_ARM_TOP - dy;
    const s = HOOK_SADDLE - HOOK_W - dy;
    return `M${x - HOOK_W} ${top.toFixed(1)} V${s.toFixed(1)} A${HOOK_W} ${HOOK_W} 0 0 0 ${x + HOOK_W} ${s.toFixed(1)} V${(s - 2.6).toFixed(1)}`;
  };
  const p = useAnimatedProps(() => ({ d: hookD((1 - k.value) * 9), opacity: Math.min(1, k.value * 1.8) }));
  const q = useAnimatedProps(() => ({ d: hookD((1 - k.value) * 9), opacity: Math.min(1, k.value * 1.8) }));
  return (
    <>
      <APath d={hookD(0)} stroke="#2c2f34" strokeWidth={2.6} fill="none" strokeLinecap="round" opacity={0} animatedProps={p} />
      <APath d={hookD(0)} stroke="#c3c8cf" strokeWidth={1.6} fill="none" strokeLinecap="round" opacity={0} animatedProps={q} />
    </>
  );
}

/**
 * THE RUN. Its shape is the interpolation between the sag profile it had and
 * the sag profile the current supports demand, carried by a SPRING — so every
 * hook placed or pulled makes the cable re-settle with real overshoot.
 */
function SagRun({
  fromArr,
  toArr,
  k,
  restD,
  tint,
  width,
  fadeTo,
  draw,
  drawDelay,
}: {
  fromArr: SharedValue<number[]>;
  toArr: SharedValue<number[]>;
  k: SharedValue<number>;
  restD: string;
  tint: string;
  width: number;
  fadeTo: number;
  draw?: boolean;
  drawDelay?: number;
}) {
  const fade = useTween(fadeTo, CI_MOTION.base);
  const { progress } = useDrawIn(RUN_LEN, { run: !!draw, delay: drawDelay ?? 0 });
  const restFade = useRest(fadeTo);
  /** one worklet builds the run; each tonal layer calls it with its offset */
  const runD = (dx: number, dy: number) => {
    'worklet';
    const f = fromArr.value;
    const t = toArr.value;
    let d = '';
    for (let i = 0; i < t.length; i++) {
      d += `${i === 0 ? 'M' : 'L'}${(RUN_XS[i] + dx).toFixed(1)} ${(f[i] + (t[i] - f[i]) * k.value + dy).toFixed(1)} `;
    }
    return `${d}L${SLEEVE_X + dx} ${SLEEVE_Y + dy}`;
  };
  const mk = (dx: number, dy: number) => {
    'worklet';
    return { d: runD(dx, dy), opacity: fade.value, strokeDashoffset: draw ? RUN_LEN * (1 - progress.value) : 0 };
  };
  const pShadow = useAnimatedProps(() => mk(width * 0.2, width * 0.36));
  const pEdge = useAnimatedProps(() => mk(0, 0));
  const pBody = useAnimatedProps(() => mk(0, 0));
  const pSheen = useAnimatedProps(() => mk(-width * 0.16, -width * 0.2));
  const common = {
    fill: 'none',
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    strokeDasharray: draw ? RUN_LEN : undefined,
    strokeDashoffset: draw ? RUN_LEN : 0,
    opacity: restFade,
  };
  const body = shade(tint, 0.22);
  return (
    <>
      <APath d={restD} stroke="rgba(0,0,0,0.5)" strokeWidth={width} {...common} animatedProps={pShadow} />
      <APath d={restD} stroke={shade(tint, 0.66)} strokeWidth={width} {...common} animatedProps={pEdge} />
      <APath d={restD} stroke={body} strokeWidth={width * 0.74} {...common} animatedProps={pBody} />
      <APath d={restD} stroke={lighten(body, 0.5)} strokeWidth={width * 0.24} {...common} animatedProps={pSheen} />
    </>
  );
}

/** The over-long span glows and breathes under the strained stretch of cable —
 *  it rides the same interpolated profile, so it never lags the sag. */
function StrainMark({
  fromArr,
  toArr,
  k,
  i0,
  i1,
  run,
}: {
  fromArr: SharedValue<number[]>;
  toArr: SharedValue<number[]>;
  k: SharedValue<number>;
  i0: number;
  i1: number;
  run: boolean;
}) {
  const breath = useBreath({ run, period: 1150 });
  const fade = useTween(run ? 1 : 0, CI_MOTION.base);
  const p = useAnimatedProps(() => {
    const f = fromArr.value;
    const t = toArr.value;
    let d = '';
    for (let i = i0; i <= i1 && i < t.length; i++) {
      d += `${i === i0 ? 'M' : 'L'}${RUN_XS[i].toFixed(1)} ${(f[i] + (t[i] - f[i]) * k.value).toFixed(1)} `;
    }
    return { d, opacity: fade.value * (0.12 + 0.2 * breath.value) };
  });
  return <APath d="" stroke="#ff5a48" strokeWidth={5.4} fill="none" strokeLinecap="round" opacity={0} animatedProps={p} />;
}

/** The bushed sleeve: the ring settles green and one landing pulse expands
 *  away when the route is confirmed. */
function SleeveRing({ on }: { on: boolean }) {
  const m = useCiMotion();
  const k = useSettle(on ? 1 : 0, { spring: SPRING_UI });
  const land = useSharedValue(0);
  const restLand = useRest(0);
  useEffect(() => {
    cancelAnimation(land);
    if (!on || m.reduce) {
      land.value = 0;
      return;
    }
    land.value = 0;
    land.value = withDelay(CI_MOTION.draw, withTiming(1, { duration: CI_MOTION.reveal, easing: CI_EASE.out }));
    return () => cancelAnimation(land);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, m.reduce]);
  const ring = useAnimatedProps(() => ({ r: 5 + 0.9 * k.value }));
  const pulse = useAnimatedProps(() => ({ r: 5 + 11 * land.value, opacity: 0.6 * (1 - land.value) }));
  return (
    <>
      <ACircle cx={331} cy={SLEEVE_Y} r={5} fill="none" stroke={on ? colors.green : '#6f7378'} strokeWidth={1.8} animatedProps={ring} />
      <ACircle cx={331} cy={SLEEVE_Y} r={5} fill="none" stroke={colors.green} strokeWidth={1.4} opacity={restLand} animatedProps={pulse} />
    </>
  );
}

/* The FINISHED view never shows the answer to Exercise 2 (cognitive review
 * 2026-09-28: it used to draw a worked example with hooks at U4 / U8 — the
 * exact answer — before the learner had placed a hook). Until the route is
 * confirmed the new run is a dashed placeholder with no pathway and no hook
 * positions; once confirmed, the finished view shows THEIR run on THEIR
 * hooks. */

/** FINISHED VIEW, depth 1: the new run's hook rods, hung from the deck behind
 *  the other trades (same place the placed-hook rods hang). The wall-end
 *  support (U12) is given in the brief, so it shows either way. */
function FinishedRods({ hookUnits }: { hookUnits: number[] }) {
  return (
    <>
      {hookUnits.map((u) => (
        <PlacedHookRod key={u} x={SPAN_X0 + u * UNIT_PX} />
      ))}
      <PlacedHookRod x={SPAN_X0 + SPAN_UNITS * UNIT_PX - 4} />
    </>
  );
}

/** FINISHED VIEW before Exercise 2 is confirmed: where the new run (and the
 *  green pair that will share its supports) goes, as a dashed outline — no
 *  pathway, no hook positions. */
/** Service loops, each in its own cable's lane and part of that cable's own
 *  path (owner 2026-10-10): the cable runs in, makes one flat loop lying in
 *  the tray, and runs on. The violet loop sits where the green is not yet in
 *  the tray; the green's sits clear of the violet's. */
const trayLoop = (x: number, y: number, len: number, h: number) =>
  `H${x} C${x} ${y - h} ${x + len} ${y - h} ${x + len} ${y} C${x + len} ${y + h} ${x} ${y + h} ${x} ${y} `;
/** The violet run's lead-in along the tray, its loop near the tray's start. */
const VIOLET_LEAD_D = `M0 ${RUN_Y} ${trayLoop(20, RUN_Y, 24, 2.6)}H${SPAN_X0}`;
/** The green pair in the finished view: along the tray in its own lane,
 *  its loop lying in the tray, on to x. */
const GREEN_TRAY_D = (x: number) => `M0 ${GREEN_TRAY_Y} ${trayLoop(92, GREEN_TRAY_Y, 22, 1.5)}H${x}`;

function FinishedPlaceholder() {
  const x0 = SPAN_X0 - 2;
  const x1 = SLEEVE_X - 12;
  return (
    <G>
      <WallSleeve />
      {/* the green pair's service loop, moved off the duct into the tray
          (cd-8) — its run beyond the tray end waits for your supports */}
      <JacketPath d={GREEN_TRAY_D(x0)} color="#37d97b" width={2.4} />
      <Rect x={x0} y={RUN_Y - 7} width={x1 - x0} height={18} rx={4} fill="rgba(199,125,255,0.07)" stroke="#c77dff" strokeWidth={1} strokeDasharray="4 3" />
      <SvgText x={(x0 + x1) / 2} y={RUN_Y + 5.4} fill="#d9b8ff" fontSize={9.6} fontFamily={fonts.oswaldSemiBold} textAnchor="middle" letterSpacing={0.4}>
        YOUR RUN · EXERCISE 2
      </SvgText>
    </G>
  );
}

/** FINISHED VIEW, depth 5: the supported run in place — the violet bundle
 *  (tray lead-in with its service loop, then its own J-hooks at the spec
 *  spacing, into the bushed sleeve) and the green pair that used to sag off
 *  the tray end (cd-3), now sharing those hooks, its service loop moved off
 *  the duct into the tray where a lifted tile reaches it (cd-8). */
function FinishedRun({ hookUnits }: { hookUnits: number[] }) {
  const ys = sagProfile(hookUnits);
  const runD = profileD(ys);
  // the green pair rides the same hooks one lane above the violet run
  let greenD = `${GREEN_TRAY_D(TRAY.x1)} `;
  for (let i = 1; i < ys.length; i++) greenD += `L${RUN_XS[i].toFixed(1)} ${(ys[i] - GREEN_LANE_DY).toFixed(1)} `;
  greenD += `L${SLEEVE_X} ${SLEEVE_Y - GREEN_LANE_DY}`;
  const green = '#37d97b';
  const violet = '#c77dff';
  return (
    <>
      <WallSleeve />
      <JacketPath d={greenD} color={green} width={2.4} />
      <JacketPath d={VIOLET_LEAD_D} color={violet} width={2.6} />
      <JacketPath d={runD} color={violet} width={2.6} />
      {hookUnits.map((u) => (
        <JHookDrop key={u} x={SPAN_X0 + u * UNIT_PX} cradleY={HOOK_SADDLE} w={HOOK_W} back={7} top={HOOK_ARM_TOP} />
      ))}
      <JHookDrop x={SPAN_X0 + SPAN_UNITS * UNIT_PX} cradleY={HOOK_SADDLE} w={HOOK_W} back={7} top={HOOK_ARM_TOP} />
    </>
  );
}

/* ── the cutaway (ABOVE CEILING view) ───────────────────────────────────── */
function AboveSvg({
  w,
  above,
  rv,
  found,
  hooks,
  showTicks,
  confirmed,
  fromArr,
  toArr,
  settleK,
  restD,
  strain,
  pulseDefects,
  runTint,
  quietDefects,
  ghost,
}: {
  w: number;
  above: boolean;
  rv: SharedValue<number>;
  found: Set<string>;
  hooks: Set<number>;
  showTicks: boolean;
  confirmed: boolean;
  fromArr: SharedValue<number[]>;
  toArr: SharedValue<number[]>;
  settleK: SharedValue<number>;
  restD: string;
  strain: { on: boolean; i0: number; i1: number };
  pulseDefects: boolean;
  runTint: string;
  quietDefects: boolean;
  ghost: 'tiles' | 'duct' | null;
}) {
  const h = Math.round((w * VB_H) / VB_W);
  const hookUnits = [...hooks].sort((a, b) => a - b);
  const hookXs = hookUnits.map((u) => SPAN_X0 + u * UNIT_PX);
  /** FINISHED shows the learner's own hooks once they have installed the
   *  run; until then no hooks at all (see FinishedPlaceholder). */
  const finishedHooks = confirmed ? hookUnits : [];
  return (
    <Svg
      width={w}
      height={h}
      viewBox={`0 0 ${VB_W} ${VB_H}`}
      accessibilityLabel={
        above
          ? 'Above-ceiling section, as found: structural deck and beams on top, hanger wires, duct, sprinkler main with heads, conduit, cable tray, J-hooks, light fixture, and the grid with tiles at the bottom. Eight suspect details are marked.'
          : confirmed
            ? 'The same section, finished: every run on right-sized J-hooks from structure, clear of the sprinkler main, the duct and the light fixture; the audio pairs in the shared hook route; service loops lying in the tray; both wall entries sleeved and bushed; your new run on your hooks into the bushed sleeve.'
            : 'The same section, finished: every existing run on right-sized J-hooks from structure, clear of the sprinkler main, the duct and the light fixture; the audio pairs in the shared hook route; the wall entry sleeved and bushed. A dashed outline marks where your new run goes — you install it in Exercise 2.'
      }
    >
      {/* the base plate never fades — the cross-dissolve always has a floor */}
      <Rect x={0} y={0} width={VB_W} height={VB_H} rx={10} fill="#131318" />

      {/* ── depth 1: structure — the SAME in both views (one space, before
             and after) ─────────────────────────────────────────────────── */}
      <PlenumStructure />
      {/* the learner's hook rods hang from the deck BEHIND the other trades */}
      <Layer t={rv} from={0.55} to={1} above={above}>
        {hookXs.map((x) => (
          <PlacedHookRod key={`r${x}`} x={x} />
        ))}
        {showTicks || confirmed ? <PlacedHookRod x={SPAN_X0 + SPAN_UNITS * UNIT_PX - 4} /> : null}
      </Layer>
      <FinishedLayer t={rv} above={above}>
        {confirmed ? <FinishedRods hookUnits={finishedHooks} /> : null}
      </FinishedLayer>

      {/* ── depth 2: the other trades' systems (unchanged by our work) ──── */}
      <OtherTrades />

      {/* ── depth 3: the grid + tiles, seen edge-on ────────────────────── */}
      <GridAndTiles />

      {/* ── FINISHED: the corrected installation, in the same space ─────── */}
      <FinishedLayer t={rv} above={above}>
        <CorrectedExisting />
        {confirmed ? <FinishedRun hookUnits={finishedHooks} /> : <FinishedPlaceholder />}
      </FinishedLayer>

      {/* ── depth 4: the previous contractor's wrongs (Exercise 1) ─────── */}
      <Layer t={rv} from={0.42} to={0.9} above={above}>
        {/* once the learner is installing, the old contractor's work steps
            back so their own run is unmistakable */}
        <G opacity={quietDefects ? 0.3 : 1}>
          <CeilingDefects />
        </G>
      </Layer>

      {/* ── depth 5: the learner's install ─────────────────────────────── */}
      <Layer t={rv} from={0.55} to={1} above={above}>
        {/* far-wall sleeve (the intended, bushed entry) */}
        {/* its label steps aside while the span's unit numbers are up */}
        <WallSleeve label={!showTicks} />
        <SleeveRing on={confirmed} />

        {/* a wrong pathway choice is drawn too — honestly, and struck out */}
        {ghost === 'tiles' ? (
          <G>
            <Path d={`M${SPAN_X0} 130.5 C182 150 186 161.4 198 161.4 H330`} stroke="#c77dff" strokeWidth={2.4} strokeDasharray="5 3" fill="none" />
            <Path d="M254 150 l12 12 M266 150 l-12 12" stroke="#ff5a48" strokeWidth={2} strokeLinecap="round" />
          </G>
        ) : null}
        {ghost === 'duct' ? (
          <G>
            <Path d={`M${SPAN_X0} 130.5 C160 116 134 76.2 118 76.2 H14`} stroke="#c77dff" strokeWidth={2.4} strokeDasharray="5 3" fill="none" />
            <Path d="M58 64 l12 12 M70 64 l-12 12" stroke="#ff5a48" strokeWidth={2} strokeLinecap="round" />
          </G>
        ) : null}

        {/* unit tick marks (numbered) + the spec's sag limit while placing supports */}
        {showTicks ? (
          <Line x1={SPAN_X0} y1={RUN_Y + SAG_LIMIT} x2={SPAN_X0 + SPAN_UNITS * UNIT_PX} y2={RUN_Y + SAG_LIMIT} stroke="#ff8a6b" strokeWidth={0.8} strokeDasharray="3 2.4" opacity={0.8} />
        ) : null}
        {showTicks
          ? HOOK_SLOTS.map((u, i) => <Tick key={u} x={SPAN_X0 + u * UNIT_PX} index={i} on={hooks.has(u)} />)
          : null}
        {/* the support at the wall end (U12) is already in */}
        {showTicks || confirmed ? <JHookDrop x={SPAN_X0 + SPAN_UNITS * UNIT_PX} cradleY={HOOK_SADDLE} w={HOOK_W} back={7} top={HOOK_ARM_TOP} /> : null}

        {/* placed J-hooks — each drops in and settles */}
        {hookXs.map((x) => (
          <PlacedHook key={x} x={x} />
        ))}

        {/* the strained stretch, then the run itself */}
        <StrainMark fromArr={fromArr} toArr={toArr} k={settleK} i0={strain.i0} i1={strain.i1} run={strain.on} />
        {/* the run in progress: it exists the moment a pathway is chosen, and
            re-settles on every hook until the spec is met */}
        <SagRun
          fromArr={fromArr}
          toArr={toArr}
          k={settleK}
          restD={restD}
          tint={runTint}
          width={2.6}
          fadeTo={showTicks ? 1 : 0}
        />
        {/* confirmed: the bundle installs itself, tray lead-in first */}
        {confirmed ? (
          <>
            {/* the bundle arrives in the tray, with a dressed service loop
                left lying in it where a lifted tile reaches it */}
            <InstalledRun d={VIOLET_LEAD_D} len={LEAD_LEN} color="#c77dff" width={2.6} />
            <SagRun
              fromArr={fromArr}
              toArr={toArr}
              k={settleK}
              restD={restD}
              tint="#c77dff"
              width={2.6}
              fadeTo={1}
              draw
              drawDelay={CI_MOTION.base}
            />
          </>
        ) : null}
      </Layer>

      {/* ── Exercise 1 markers at the data positions ───────────────────── */}
      <Layer t={rv} from={0.6} to={1} above={above}>
        {CI_CEILING_DEFECTS.map((d, i) => (
          <DefectMarker
            key={d.id}
            cx={(d.x / 100) * VB_W}
            cy={(d.y / 100) * VB_H}
            index={i}
            found={found.has(d.id)}
            run={pulseDefects}
            quiet={showTicks || confirmed}
          />
        ))}
      </Layer>
    </Svg>
  );
}

/* ── the scene ──────────────────────────────────────────────────────────── */
export function CeilingScene({ width, completed, onComplete, openSources }: CiModuleProps) {
  const allIds = CI_CEILING_DEFECTS.map((d) => d.id);
  const [view, setView] = useState<'above' | 'finished'>('above');
  const [found, setFound] = useState<Set<string>>(() => new Set(completed ? allIds : []));
  const [lastFind, setLastFind] = useState<string | null>(null);
  const [listOpen, setListOpen] = useState(false);
  const [ex1Done, setEx1Done] = useState(completed);
  const [pathPick, setPathPick] = useState<string | null>(completed ? 'tray' : null);
  const [hooks, setHooks] = useState<Set<number>>(() => new Set(completed ? [4, 8] : []));
  const [spacing, setSpacing] = useState<{ ok: boolean; maxGap: number; extra: boolean } | null>(
    completed ? { ok: true, maxGap: SPEC_MAX_GAP, extra: false } : null,
  );
  const [confirmed, setConfirmed] = useState(completed);
  const [fired, setFired] = useState(completed);
  const wrongs = useRef({ path: 0, spacing: 0 });
  /** Failing hook layouts already charged (bug hunt 2026-09-29): pressing
   *  CHECK SPACING again on the SAME failing layout took another −8 each
   *  time. One penalty per distinct layout. */
  const failedLayouts = useRef(new Set<string>());

  const m = useCiMotion();
  const say = (t: string) => AccessibilityInfo.announceForAccessibility(t);

  const pathSolved = pathPick === 'tray';
  const pathOpt = PATH_OPTS.find((o) => o.id === pathPick);
  const allDone = ex1Done && pathSolved && spacing?.ok === true && confirmed;

  /* ── the reveal driver: 0 = finished room, 1 = above the ceiling ─────── */
  const above = view === 'above';
  const rv = useTween(above ? 1 : 0, 720);

  /* ── the sag: a spring carries the run from the profile it had to the
       profile the current supports demand (the money moment) ───────────── */
  const hookUnits = [...hooks].sort((a, b) => a - b);
  const hookKey = hookUnits.join(',');
  const initialProfile = useRef(sagProfile(hookUnits)).current;
  const fromArr = useSharedValue<number[]>(initialProfile);
  const toArr = useSharedValue<number[]>(initialProfile);
  const settleK = useSharedValue(1);
  const restD = useRef(profileD(initialProfile)).current;

  useEffect(() => {
    const units = hookKey.length ? hookKey.split(',').map(Number) : [];
    const next = sagProfile(units);
    const f = fromArr.value;
    const t = toArr.value;
    const kk = settleK.value;
    // start from wherever the cable actually IS, so fast taps stay continuous
    fromArr.value = t.map((v, i) => f[i] + (v - f[i]) * kk);
    toArr.value = next;
    if (m.reduce) {
      settleK.value = 1;
      return;
    }
    settleK.value = 0;
    settleK.value = withSpring(1, CI_SPRING);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hookKey, m.reduce]);

  const widest = widestSpan(hookUnits);
  const strain = {
    on: pathSolved && !confirmed && widest.gap > SPEC_MAX_GAP,
    i0: Math.round((widest.a / SPAN_UNITS) * (SAMPLES - 1)),
    i1: Math.round((widest.b / SPAN_UNITS) * (SAMPLES - 1)),
  };

  useEffect(() => {
    if (fired || !allDone) return;
    setFired(true);
    announceComplete('Stage 8 complete.');
    onComplete({
      safety: clamp100(60 + found.size * 5),
      routing: clamp100(100 - 12 * wrongs.current.path - 8 * wrongs.current.spacing),
      protection: clamp100(100 - 6 * wrongs.current.path - 8 * wrongs.current.spacing),
      serviceability: clamp100(70 + (found.has('cd-8') ? 15 : 0) + 15),
    });
  }, [allDone, fired, found, onComplete]);

  /* Exercise 1 */
  const find = (id: string) => {
    if (found.has(id)) return;
    const defect = CI_CEILING_DEFECTS.find((d) => d.id === id);
    const mis = defect ? mistakeById(defect.mistakeId) : undefined;
    setFound((s) => new Set(s).add(id));
    setLastFind(id);
    if (mis) say(`Found. ${mis.shortFeedback}`);
  };
  const lastDefect = lastFind ? CI_CEILING_DEFECTS.find((d) => d.id === lastFind) : undefined;
  const lastMistake = lastDefect ? mistakeById(lastDefect.mistakeId) : undefined;
  const foundShown = useCountUp(found.size, CI_MOTION.base);

  /* Exercise 2 */
  const pickPath = (o: (typeof PATH_OPTS)[number]) => {
    if (pathSolved) return;
    setPathPick(o.id);
    if (!o.good) wrongs.current.path += 1;
    say(`${o.good ? 'Correct pathway.' : 'Not a pathway.'} ${o.short}`);
  };
  const toggleHook = (u: number) => {
    if (confirmed) return;
    setSpacing(null);
    setHooks((s) => {
      const n = new Set(s);
      if (n.has(u)) n.delete(u);
      else n.add(u);
      return n;
    });
  };
  const checkSpacing = () => {
    const maxGap = widestSpan([...hooks]).gap;
    const ok = maxGap <= SPEC_MAX_GAP;
    const extra = ok && hooks.size > Math.ceil(SPAN_UNITS / SPEC_MAX_GAP) - 1;
    setSpacing({ ok, maxGap, extra });
    if (!ok && !failedLayouts.current.has(hookKey)) {
      failedLayouts.current.add(hookKey);
      wrongs.current.spacing += 1;
    }
    say(ok ? 'Spacing meets the supplied specification.' : `Widest span is ${maxGap} units — the supplied spec calls for a support at least every ${SPEC_MAX_GAP} units.`);
  };
  const confirmRoute = () => {
    if (confirmed || spacing?.ok !== true) return;
    setConfirmed(true);
    say('Route confirmed. The bundle runs through the tray, with a service loop, then on its own hooks with the sag inside the spec, clear of the other systems, into the bushed sleeve.');
  };

  const steps = CI_CEILING_INSTALL_STEPS;
  const stepDone = [pathSolved, spacing?.ok === true, confirmed, confirmed, confirmed];
  const currentStep = stepDone.findIndex((d) => !d);

  const artW = Math.max(160, width);
  const viewToggle = (
      <View style={lessonStyles.chipWrap}>
        <OptionChip
          label="ABOVE CEILING · AS FOUND"
          active={above}
          onPress={() => {
            setView('above');
            say('Above the ceiling, as found.');
          }}
        />
        <OptionChip
          label="FINISHED VIEW"
          active={!above}
          onPress={() => {
            setView('finished');
            say(confirmed ? 'Finished view. The same section with every violation corrected and your run on your hooks.' : 'Finished view. The same section with every violation corrected; a dashed outline marks where your run goes.');
          }}
        />
        {/* The scene's colors are not the lab's cable-type key: flagged right
            at the drawing's top edge, beside the view chips (CI-01, owner
            2026-11-15: "build waves 1 thru 3"). Checker fix: it used to sit on
            the drawing and covered its STEEL BEAMS / CONCRETE labels. */}
        {above ? (
          <View style={styles.ownColorsTag}>
            <Text style={styles.ownColorsText}>{CEILING_OWN_COLORS_TAG}</Text>
          </View>
        ) : null}
      </View>
  );

  return (
    <View style={{ gap: 14 }}>
      {/* view toggle — the owner-spec visibility feature */}
      {viewToggle}

      <ExpandableFigure
        width={artW}
        aspect={VB_W / VB_H}
        title="CEILING"
        render={(fw) => {
          const fh = Math.round((fw * VB_H) / VB_W);
          return (
            <View style={{ width: fw, height: fh }}>
              {/* the cutaway is always mounted — the toggle is a reveal, not a swap */}
              <AboveSvg
                w={fw}
                above={above}
                rv={rv}
                found={found}
                hooks={hooks}
                showTicks={pathSolved && !confirmed}
                confirmed={confirmed}
                fromArr={fromArr}
                toArr={toArr}
                settleK={settleK}
                restD={restD}
                strain={strain}
                pulseDefects={above && !fired}
                runTint="#c77dff"
                quietDefects={ex1Done && (pathSolved || confirmed)}
                ghost={pathOpt && !pathOpt.good ? (pathOpt.id as 'tiles' | 'duct') : null}
              />
              {/* ≥44dp tap overlays for the defect markers */}
              {above
                ? CI_CEILING_DEFECTS.map((d, i) => {
                    const isFound = found.has(d.id);
                    return (
                      <Pressable
                        key={d.id}
                        onPress={() => find(d.id)}
                        disabled={isFound}
                        accessibilityRole="button"
                        accessibilityState={{ disabled: isFound }}
                        aria-disabled={isFound}
                        accessibilityLabel={isFound ? `Found: ${d.label}` : `Suspect detail ${i + 1} of ${CI_CEILING_DEFECTS.length}`}
                        style={{
                          position: 'absolute',
                          left: (d.x / 100) * fw - 22,
                          top: (d.y / 100) * fh - 22,
                          width: 44,
                          height: 44,
                          borderRadius: 22,
                        }}
                      />
                    );
                  })
                : null}
            </View>
          );
        }}
        // Exercise 2's hook step docks ITS controls in FULL SCREEN (QA 2026-09-26:
        // full screen still showed Exercise 1's find count, so hooks could not
        // be placed there).
        controls={
          ex1Done && pathSolved ? (
            <View style={{ gap: 6 }}>
              <View style={lessonStyles.chipWrap}>
                {HOOK_SLOTS.map((u) => (
                  <OptionChip key={u} label={`U${u}`} active={hooks.has(u)} disabled={confirmed} onPress={() => toggleHook(u)} />
                ))}
              </View>
              {!confirmed ? <OptionChip label={`CHECK SPACING (${hooks.size} placed)`} action onPress={checkSpacing} /> : null}
              {/* step 3 docked too (bug hunt 2026-09-29): without it the learner
                  had to leave full screen to finish the exercise. */}
              {spacing?.ok && !confirmed ? <OptionChip label="CONFIRM THE ROUTE ✓" action onPress={confirmRoute} /> : null}
            </View>
          ) : (
            <View style={{ gap: 6 }}>
              <FindProgress found={foundShown} required={FIND_REQUIRED} total={CI_CEILING_DEFECTS.length} />
              {viewToggle}
            </View>
          )
        }
      />
      {/* CI-01 (owner 2026-11-15: "build waves 1 thru 3"): this scene's own
          colors fold under the drawing, and the drawing itself says they are
          not the lab's cable-type key (the OWN COLORS tag). */}
      {above ? (
        <CollapsibleSection title="COLOR KEY · THIS SCENE’S OWN COLORS" startOpen={false}>
          <Text style={styles.legend}>{CEILING_COLOR_KEY}</Text>
        </CollapsibleSection>
      ) : null}
      {above ? null : (
      <Text style={styles.legend}>
        {confirmed
            ? 'FINISHED — the same section done right, with your run on your hooks. From the room below, both versions look identical — which is why inspectors lift tiles.'
            : 'FINISHED — the same section done right; the dashed outline is where your run goes in Exercise 2. From the room below, both versions look identical — which is why inspectors lift tiles.'}
      </Text>
      )}

      {/* EXERCISE 1 — FIND THE PROBLEMS */}
      <CiSection title="EXERCISE 1 · FIND THE PROBLEMS">
        <Text style={styles.lead}>
          A previous contractor was up here. Eight details are wrong — tap the marked areas (or use the suspect list).
        </Text>
        <FindProgress found={foundShown} required={FIND_REQUIRED} total={CI_CEILING_DEFECTS.length} />
        {lastDefect && lastMistake ? (
          <Appear key={lastDefect.id}>
            <View style={{ gap: 6 }}>
              <Text style={styles.foundLine}>FOUND — {lastDefect.label}</Text>
              <RuleFeedback ruleId={lastMistake.ruleId} verdict="bad" short={lastMistake.shortFeedback} openSources={openSources} />
            </View>
          </Appear>
        ) : null}
        <OptionChip
          label={listOpen ? '▾ SUSPECT LIST (INSTEAD OF TAPPING THE DRAWING)' : '▸ SUSPECT LIST (INSTEAD OF TAPPING THE DRAWING)'}
          active={listOpen}
          onPress={() => setListOpen((o) => !o)}
        />
        {listOpen ? (
          <View style={{ gap: 6 }}>
            {CI_CEILING_DEFECTS.map((d, i) => {
              const isFound = found.has(d.id);
              return (
                <Stagger key={d.id} index={i}>
                  <Pressable
                    onPress={() => find(d.id)}
                    disabled={isFound}
                    accessibilityRole="button"
                    accessibilityState={{ disabled: isFound }}
                    aria-disabled={isFound}
                    accessibilityLabel={`${d.label}${isFound ? ', found' : ''}`}
                    style={[styles.suspectRow, isFound && styles.suspectRowFound]}
                  >
                    <Text style={[styles.suspectText, isFound && { color: colors.green }]}>
                      {isFound ? '✓ ' : '□ '}
                      {d.label}
                    </Text>
                  </Pressable>
                </Stagger>
              );
            })}
          </View>
        ) : null}
        {!ex1Done ? (
          <OptionChip
            label={found.size >= FIND_REQUIRED ? 'CONTINUE TO THE INSTALL ›' : `FIND ${FIND_REQUIRED - found.size} MORE TO CONTINUE`}
            action
            disabled={found.size < FIND_REQUIRED}
            onPress={() => {
              setEx1Done(true);
              say('Exercise two: install the route.');
            }}
          />
        ) : null}
      </CiSection>

      {/* EXERCISE 2 — INSTALL THE ROUTE */}
      {ex1Done ? (
        <Appear>
          <CiSection title="EXERCISE 2 · INSTALL THE ROUTE">
            <Text style={styles.lead}>
              Now do it right: a new bundle from the equipment room to the far wall. At every step, follow
              the support system’s own spec below, never a rule of thumb:
            </Text>
            <SpecCard text={CI_SUPPORT_SPACING_SPEC} />
            <View style={{ gap: 4 }}>
              {steps.map((s, i) => (
                <Stagger key={s} index={i}>
                  <Text style={[styles.stepLine, stepDone[i] && { color: colors.green }, i === currentStep && { color: colors.amber }]}>
                    {stepDone[i] ? '✓' : i === currentStep ? '▸' : '·'} {s}
                  </Text>
                </Stagger>
              ))}
            </View>

            {/* step 1 — pathway */}
            <Text style={styles.qLabel}>1 · PICK THE PATHWAY / SUPPORT:</Text>
            <View style={{ gap: 7 }}>
              {PATH_OPTS.map((o, i) => (
                <Stagger key={o.id} index={i}>
                  <OptionChip label={o.label} active={pathPick === o.id} disabled={pathSolved && pathPick !== o.id} onPress={() => pickPath(o)} />
                </Stagger>
              ))}
            </View>
            {pathOpt ? (
              <Appear key={pathOpt.id}>
                <RuleFeedback ruleId="ceil-independent-support" verdict={pathOpt.good ? 'good' : 'bad'} short={pathOpt.short} openSources={openSources} />
              </Appear>
            ) : null}

            {/* step 2 — supports to the supplied spec */}
            {pathSolved ? (
              <Appear>
                <View style={{ gap: 8 }}>
                  <Text style={styles.qLabel}>2 · PLACE J-HOOKS ON THE 12-UNIT SPAN:</Text>
                  <Text style={styles.hint}>
                    Tap unit positions (numbered under the run) to place hooks — watch the run re-settle. The tray end
                    (U0) and the hook at the wall (U12) are already in. The dashed red line is the spec’s ½-unit sag limit.
                  </Text>
                  <View style={lessonStyles.chipWrap}>
                    {HOOK_SLOTS.map((u) => (
                      <OptionChip key={u} label={`U${u}`} active={hooks.has(u)} disabled={confirmed} onPress={() => toggleHook(u)} />
                    ))}
                  </View>
                  {!confirmed ? <OptionChip label={`CHECK SPACING (${hooks.size} placed)`} action onPress={checkSpacing} /> : null}
                  {spacing ? (
                    <Appear key={spacing.ok ? 'ok' : `no-${spacing.maxGap}`}>
                      <RuleFeedback
                        ruleId="ceil-span-sag"
                        verdict={spacing.ok ? 'good' : 'bad'}
                        short={
                          spacing.ok
                            ? `Every span is ${SPEC_MAX_GAP} units or less — the run meets the supplied system spec.`
                            : `Widest span is ${spacing.maxGap} units — the supplied spec calls for a support at least every ${SPEC_MAX_GAP} units. Real cable would sag past the limit there.`
                        }
                        openSources={openSources}
                      />
                    </Appear>
                  ) : null}
                  {spacing?.extra ? (
                    <Text style={styles.hint}>That is more hooks than the spec needs. The run still meets the spec, but every extra hook costs money and takes up space.</Text>
                  ) : null}
                </View>
              </Appear>
            ) : null}

            {/* step 3 — confirm: the bundle installs itself */}
            {spacing?.ok && !confirmed ? (
              <Appear delay={CI_MOTION.quick}>
                <OptionChip label="CONFIRM THE ROUTE ✓" action onPress={confirmRoute} />
              </Appear>
            ) : null}
            {confirmed ? (
              <Appear delay={CI_MOTION.settle}>
                <RuleFeedback
                  ruleId="ceil-maintain-access"
                  verdict="good"
                  short="The bundle hangs on its own hooks from the building structure, spaced so the sag stays inside the supplied spec. It stays clear of the sprinkler, the duct and the light. A neat service loop is left in the tray, and the bundle enters the wall through the bushed sleeve (firestopped with the listed system if that wall is rated — verify). Every tile still lifts, and the next technician can reach all of it."
                  openSources={openSources}
                />
              </Appear>
            ) : null}
          </CiSection>
        </Appear>
      ) : null}

      {fired ? (
        <Appear delay={CI_MOTION.quick}>
          <View style={styles.doneCard}>
            <Text style={styles.doneHead}>✓ STAGE 8 COMPLETE</Text>
            <Text style={styles.doneBody}>
              You found {found.size === CI_CEILING_DEFECTS.length ? 'every violation' : `${found.size} violations (${CI_CEILING_DEFECTS.length - found.size} missed)`}, then installed the route the professional
              way, on its own supports hung from the building structure and spaced to the supplied spec. Switch to FINISHED VIEW
              to see it. Work like this sits out of sight above a clean ceiling.
            </Text>
          </View>
        </Appear>
      ) : null}

      <Text style={styles.tintNote}>
        Training visualization — colors identify systems and classes here (sprinkler red, existing runs cyan/green, your
        bundle violet); actual field colors vary, and cables are drawn thicker than they really are so you can see them. Everything else is drawn to scale
        (see the 1 m bar). If a ceiling cavity is a return-air plenum (a space the building’s air flows back through), cable run in it must be listed for that space (or run in a raceway the code allows
        there, such as metal conduit) where the code is adopted — confirm with the plans and the AHJ (the official who approves the work).
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  lead: { fontFamily: fonts.barlowRegular, fontSize: 13.5, lineHeight: 19, color: colors.textSecondary },
  legend: { fontFamily: fonts.barlowRegular, fontSize: 11.5, lineHeight: 15.5, color: colors.textSub },
  ownColorsTag: { alignSelf: 'center', borderRadius: 4, borderWidth: 1, borderColor: 'rgba(255,198,77,.45)', paddingHorizontal: 6, paddingVertical: 3 },
  ownColorsText: { fontFamily: fonts.oswaldSemiBold, fontSize: 9, letterSpacing: 0.8, color: colors.amber },
  foundLine: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 0.8, color: colors.textPrimary },
  suspectRow: {
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#26262c',
    backgroundColor: '#131316',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  suspectRowFound: { borderColor: 'rgba(55,224,95,.4)' },
  suspectText: { fontFamily: fonts.barlowMedium, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  qLabel: { fontFamily: fonts.oswaldSemiBold, fontSize: 11.5, letterSpacing: 1, color: colors.amberLabel, marginTop: 2 },
  hint: { fontFamily: fonts.barlowItalic, fontSize: 12, lineHeight: 16.5, color: colors.textSub },
  stepLine: { fontFamily: fonts.barlowMedium, fontSize: 12.5, lineHeight: 18, color: colors.textSub },
  doneCard: { gap: 6, borderRadius: 10, borderWidth: 1, borderColor: 'rgba(55,224,95,.5)', backgroundColor: '#0c1a10', padding: 12 },
  doneHead: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 1.4, color: colors.green },
  doneBody: { fontFamily: fonts.barlowRegular, fontSize: 13, lineHeight: 18.5, color: colors.textSecondary },
  tintNote: { fontFamily: fonts.barlowItalic, fontSize: 11.5, lineHeight: 16, color: colors.textSub },
});
