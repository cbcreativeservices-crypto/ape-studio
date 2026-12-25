/**
 * STAGE 7 — Wall & Surface Installations (spec §31).
 *
 * Four short scenarios on ONE room elevation (rack, wall device, baseboard
 * raceway, doorway, an unfinished opening):
 *   S1 pick the raceway route to the wall device,
 *   S2 three wall penetrations in sequence — the UNKNOWN wall is the critical
 *      one: VERIFY BEFORE PENETRATING, never drill-first,
 *   S3 the active doorway in both time-frames (temporary event vs permanent),
 *   S4 the raw-edge fix at the unfinished opening.
 * An X-RAY toggle reveals the in-wall portions of routes (dashed→solid) — and
 * demonstrates that geometry alone can never reveal a fire rating.
 *
 * MOTION (owner 2026-08-24 — the scene used to be a slide deck):
 *   • the CHOSEN route installs itself along its path; rejected routes fade
 *     back to candidate ghosts,
 *   • X-RAY is a CROSS-DISSOLVE — the cavity washes in, studs arrive on a
 *     stagger, and every concealed run DRAWS through the wall solid while its
 *     dashed ghost fades out (the wall becomes transparent; nothing swaps),
 *   • wall markers ①②③ breathe on their OWN phases until answered, then
 *     spring home; the rated assembly's hatch breathes faintly while it is the
 *     live question (danger, quietly),
 *   • the threshold protector DROPS IN with mass and the pinched cable RELAXES
 *     out of its kink on a spring — the relief IS the lesson,
 *   • the bushing straightens the folded exit with a spring and the green ring
 *     settles in: before/after in one motion.
 * All primitive-prop animation (see motion.tsx's hard-won react-native-svg
 * rule) — nothing here animates a transform on an SVG node.
 *
 * Completion: all four scenarios answered correctly (wrong picks can be
 * corrected; they cost score) → onComplete({ safety, protection, routing }),
 * fired once. Accessibility: labeled ≥44dp buttons only (no drag, no
 * color-only state), verdicts announced, replay via `completed`; reduced
 * motion collapses every duration to 0 with identical end states. The SVG is a
 * training visualization: honest geometry, terminated runs, gentle bends on
 * everything correct.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { DashPath, shade, tint as lighten, SVG_A11Y } from '../svgArt';
import { BaseboardRaceway, DoorAssembly, FLOOR_Y, RackFront, RoughOpening, STUD_XS, StudBody, StudFrame, WallPlate, WallScale, WallSurface, thresholdPaths } from './wallsArt';
/** Type-only: the motion kit re-exports the hooks, not the SharedValue type. */
import type { SharedValue } from 'react-native-reanimated';
import { colors, fonts } from '../../../../theme/tokens';
import { OptionChip, lessonStyles } from '../../cable/lessons/bits';
import { CiSection, RuleFeedback, announceComplete, stableShuffle } from '../bits';
import { ExpandableFigure } from '../../kit/ExpandableFigure';
import { CI_WALL_TYPES } from '../data/scenarios';
import { clamp100 } from '../engine/score';
import {
  ACircle,
  AG,
  ALine,
  APath,
  ARect,
  Appear,
  CI_EASE,
  CI_MOTION,
  CI_SPRING,
  CI_SPRING_UI,
  Stagger,
  cancelAnimation,
  mapRange,
  useAnimatedProps,
  useCiMotion,
  useDrawIn,
  useSettle,
  useSharedValue,
  useTween,
  withDelay,
  withRepeat,
  withTiming,
} from '../motion';
import type { CiModuleProps } from '../registry';

/* ── scenario option data (rules referenced by id; specs stay in data) ──── */
type RouteId = 'a' | 'b' | 'c';

const S1_ROUTES: { id: RouteId; label: string; good: boolean; ruleId: string; short: string }[] = [
  {
    id: 'a',
    label: 'A — Baseboard raceway with fittings to the device',
    good: true,
    ruleId: 'wall-raceway-fill-transitions',
    short: 'The raceway has room for the cable, a fitting at every transition and a clean vertical run up to the wall plate. The cable is protected and easy to service.',
  },
  {
    id: 'b',
    label: 'B — Diagonal run straight across the open wall',
    good: false,
    ruleId: 'wall-raceway-fill-transitions',
    short: 'The cable runs exposed and diagonally across a finished wall. It has no pathway and no protection, and it is easy to damage.',
  },
  {
    id: 'c',
    label: 'C — Along the floor, through the doorway and around to the device',
    good: false,
    ruleId: 'wall-doorway',
    short: 'This route goes through the door gap. The door will pinch the cable every time it closes, and it will close thousands of times.',
  },
];

/** Correct-pick one-liners for the three wall types (wrong picks fall back to
 *  the rule's studentText). */
const WALL_GOOD_SHORT: Record<string, string> = {
  'w-ordinary': 'The drawings confirm this wall is not fire-rated. Fit a sleeve or bushing in the opening, then route the cable through.',
  'w-rated': 'Use the listed penetration/firestop system that matches THIS wall assembly. Never use generic caulk, and never leave the firestopping for later.',
  'w-unknown': 'Stop and VERIFY. Drilling is the one step you can never take back. If the wall assembly is unknown, do not drill.',
};

/** Replies to the wrong wall actions, keyed by the action's place in `actions`. */
const WALL_WRONG_SHORT: Record<string, Record<number, string>> = {
  'w-ordinary': {
    1: 'The drawings confirm that this wall is not fire-rated, so you do not need to stop work. The opening still needs care before the cable goes through.',
    2: 'A raw hole has rough edges that wear into the cable jacket with every small movement. The opening needs a smooth, finished edge first.',
  },
  'w-rated': {
    1: 'Fire caulk alone is not enough. A fire-rated wall needs a system that was tested and listed for this wall, this opening and these cables.',
    2: 'Never open a fire-rated wall and leave the sealing for later. Until the hole is properly firestopped, the wall cannot hold back a fire as it was built to.',
  },
  'w-unknown': {
    1: 'You cannot undo a drilled hole. If this turns out to be a fire-rated wall, you have already damaged its fire protection.',
    2: 'A guess is not a check. If you are wrong, you have made a hole in a wall that protects people from fire.',
  },
};

const S3_TEMP: { id: string; label: string; good: boolean; short: string }[] = [
  { id: 'protect', label: 'Cover the cable with a suitable threshold protector', good: true, short: 'A temporary job can use a different solution, but it needs the same standard of care. A suitable threshold protector keeps both the door and the cable working.' },
  { id: 'wedge', label: 'Wedge the door open for the event', good: false, short: 'Now the DOOR cannot close, and it may be a fire door. The cable problem has become a life-safety problem.' },
  { id: 'ride', label: 'Let the door close on it — it is only two days', good: false, short: 'A door can open and close thousands of times. Even two days of pinching does real damage, and workplace rules apply to temporary work too.' },
];

const S3_PERM: { id: string; label: string; good: boolean; short: string }[] = [
  { id: 'reroute', label: 'Reroute through a building pathway', good: true, short: 'Permanent runs belong in pathways. The doorway is no longer part of the route at all.' },
  { id: 'keep', label: 'Keep it through the doorway — it has been fine', good: false, short: 'Many intermittent faults start out as "fine so far." Never put a permanent run where a door can pinch it.' },
  { id: 'cord', label: 'Staple flexible cord around the frame as the permanent feed', good: false, short: 'Flexible cord is not permanent building wiring — permanent runs use approved wiring in a pathway.' },
];

const S4_OPTS: { id: string; label: string; good: boolean; short: string }[] = [
  { id: 'bushing', label: 'Install a bushing / grommet on the opening', good: true, short: 'The bushing or grommet covers the raw edge so it cannot cut the cable. It costs pennies now and can save you from pulling a new cable later.' },
  { id: 'tape', label: 'Wrap the edge in tape and move on', good: false, short: 'Tape slips, dries out and falls off. The raw edge is still there, wearing into the jacket with every small movement.' },
  { id: 'leave', label: 'Leave it — the jacket looks fine today', good: false, short: 'Edge damage builds up and often stays hidden until the cable fails. A cable that looks fine today can have an intermittent fault next year.' },
];

/* ── the room elevation (training visualization) ────────────────────────── */
const VB_W = 360;
const VB_H = 200;

/* ── scene-local motion helpers ─────────────────────────────────────────── */

/**
 * Breathing driver with its OWN phase — markers must never pulse in unison
 * (owner 2026-08-24). Silent when `run` is false and under reduced motion.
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

/**
 * Every animated node carries a CONSTANT rest pose (its mount value). React
 * skips unchanged props, so a re-render mid-animation can never re-commit a
 * static value over the in-flight native one.
 */
function useRest<T>(v: T): T {
  return useRef(v).current;
}

/** motion.tsx types useSettle's `spring` option as CI_SPRING's literal shape,
 *  so the snappier furniture spring needs one cast to get through. */
const SPRING_UI = CI_SPRING_UI as unknown as typeof CI_SPRING;

/** Group opacity that eases to its target — route emphasis, x-ray layers.
 *  <G opacity> is a plain prop, so this animates through the native path. */
function FadeGroup({ to, duration = CI_MOTION.base, children }: { to: number; duration?: number; children: ReactNode }) {
  const t = useTween(to, duration);
  const rest = useRest(to);
  const p = useAnimatedProps(() => ({ opacity: t.value }));
  return (
    <AG opacity={rest} animatedProps={p}>
      {children}
    </AG>
  );
}

/** A run that installs itself along its path. Mounted the moment its route is
 *  chosen, so the draw starts on the tap. */
function InstalledRun({
  d,
  len,
  color,
  width,
  delay = 0,
}: {
  d: string;
  len: number;
  color: string;
  width: number;
  delay?: number;
}) {
  const { progress } = useDrawIn(len, { run: true, delay });
  const body = shade(color, 0.25);
  const lay = { fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <G>
      <G transform={`translate(${width * 0.2} ${width * 0.35})`}>
        <DashPath pv={progress} len={len} d={d} stroke="rgba(0,0,0,0.5)" strokeWidth={width} {...lay} />
      </G>
      <DashPath pv={progress} len={len} d={d} stroke={shade(color, 0.65)} strokeWidth={width} {...lay} />
      <DashPath pv={progress} len={len} d={d} stroke={body} strokeWidth={width * 0.74} {...lay} />
      <G transform={`translate(${-width * 0.16} ${-width * 0.2})`}>
        <DashPath pv={progress} len={len} d={d} stroke={lighten(body, 0.5)} strokeWidth={width * 0.24} opacity={0.8} {...lay} />
      </G>
    </G>
  );
}

/**
 * The concealed (in-wall) portion of a run. Off x-ray it is a dashed ghost;
 * as the x-ray comes up the ghost fades while a SOLID copy draws itself
 * through the wall — one continuous cross-dissolve, reversible, and instant
 * under reduced motion (the tween duration collapses to 0).
 */
function ConcealedRun({ d, len, color, width, xr }: { d: string; len: number; color: string; width: number; xr: SharedValue<number> }) {
  const ghost = useAnimatedProps(() => ({ opacity: 0.75 * (1 - xr.value) }));
  const solid = useAnimatedProps(() => ({
    strokeDashoffset: len * (1 - mapRange(xr.value, 0.1, 0.95, 0, 1)),
    opacity: mapRange(xr.value, 0, 0.25, 0, 1),
  }));
  return (
    <>
      <APath d={d} stroke={color} strokeWidth={width} fill="none" strokeDasharray="3 4" opacity={0.75} animatedProps={ghost} />
      <APath
        d={d}
        stroke={color}
        strokeWidth={width + 1}
        fill="none"
        strokeLinecap="round"
        strokeDasharray={len}
        strokeDashoffset={len}
        opacity={0}
        animatedProps={solid}
      />
    </>
  );
}

/** One x-ray stud (38 mm at 16 in centres), arriving on its own beat off the
 *  shared x-ray driver. */
function Stud({ x, index, xr }: { x: number; index: number; xr: SharedValue<number> }) {
  const p = useAnimatedProps(() => ({ opacity: mapRange(xr.value, index * 0.03, index * 0.03 + 0.5, 0, 1) }));
  return (
    <AG opacity={0} animatedProps={p}>
      <StudBody x={x} />
    </AG>
  );
}

/** Wall marker ①②③ — breathes while unanswered, springs home when answered. */
function WallMarker({ x, y, index, pending, answered, tint }: { x: number; y: number; index: number; pending: boolean; answered: boolean; tint: string }) {
  const breath = useBreath({ run: pending, period: 1420 + (index % 3) * 200, delay: index * 260 });
  const k = useSettle(answered ? 1 : 0, { spring: SPRING_UI });
  const restRing = useRest(pending ? 0.5 : 0);
  const ring = useAnimatedProps(() => ({ r: 10 + 7 * breath.value, opacity: 0.5 * (1 - breath.value) }));
  const core = useAnimatedProps(() => ({ r: 10 + 1.4 * k.value }));
  return (
    <>
      <ACircle cx={x} cy={y} r={10} fill="none" stroke={tint} strokeWidth={1.4} opacity={restRing} animatedProps={ring} />
      <ACircle cx={x} cy={y} r={10} fill="#101014" stroke={tint} strokeWidth={1.6} animatedProps={core} />
      <SvgText x={x} y={y + 4} fill={tint} fontSize={11} fontFamily={fonts.oswaldSemiBold} textAnchor="middle">
        {String(index + 1)}
      </SvgText>
    </>
  );
}

/** The rated assembly breathes faintly while it is the live question. */
function RatedZone({ active }: { active: boolean }) {
  const breath = useBreath({ run: active, period: 2000 });
  const p = useAnimatedProps(() => ({ opacity: active ? 0.06 + 0.16 * breath.value : 0 }));
  return (
    <>
      <Rect x={232} y={54} width={30} height={104} fill="rgba(255,90,72,.05)" stroke="rgba(255,90,72,.35)" strokeWidth={1} strokeDasharray="4 4" />
      <ARect x={232} y={54} width={30} height={104} fill="#ff5a48" opacity={0} animatedProps={p} />
    </>
  );
}

/** The threshold protector (black ramps, yellow lid), dropped in with mass
 *  (CI_EASE.physical overshoots, so it presses into the floor a hair before
 *  settling). */
function Protector({ on }: { on: boolean }) {
  const m = useCiMotion();
  const t = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    cancelAnimation(t);
    if (m.reduce) {
      t.value = on ? 1 : 0;
      return;
    }
    t.value = withTiming(on ? 1 : 0, { duration: CI_MOTION.settle, easing: CI_EASE.physical });
    return () => cancelAnimation(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, m.reduce]);
  const rest = useRest(on ? 1 : 0);
  const body = useAnimatedProps(() => ({ d: thresholdPaths((1 - t.value) * 26).body, opacity: Math.min(1, t.value * 2.2) }));
  const lid = useAnimatedProps(() => ({ d: thresholdPaths((1 - t.value) * 26).lid, opacity: Math.min(1, t.value * 2.2) }));
  return (
    <>
      <APath d={thresholdPaths(0).body} fill="#1b1c20" stroke="#050506" strokeWidth={0.5} opacity={rest} animatedProps={body} />
      <APath d={thresholdPaths(0).lid} fill="#e3b73a" stroke="#6b5520" strokeWidth={0.4} opacity={rest} animatedProps={lid} />
    </>
  );
}

/**
 * The doorway crossing. Pinched (k=1) it is a hard, thin kink jammed at the
 * door edge; relieved (k=0) it is a broad gentle radius riding the protector
 * channel. One spring carries every control point AND the jacket thickness —
 * the cable visibly recovers.
 */
const DOOR_PINCH = [266, 280, 167, 285, 167, 290, 161.6, 294, 159.4, 297, 167, 314] as const;
const DOOR_RELIEF = [262, 272, 166.4, 278, 163.9, 290, 163.4, 302, 163.9, 308, 166.4, 316] as const;

const doorD = (k: number) => {
  'worklet';
  const v = (i: number) => (DOOR_RELIEF[i] + (DOOR_PINCH[i] - DOOR_RELIEF[i]) * k).toFixed(1);
  return `M${v(0)} 167 C${v(1)} ${v(2)} ${v(3)} ${v(4)} ${v(5)} ${v(6)} C${v(7)} ${v(8)} ${v(9)} ${v(10)} ${v(11)} 167`;
};

function DoorCrossing({ relieved, active }: { relieved: boolean; active: boolean }) {
  const k = useSettle(relieved ? 0 : 1, { spring: CI_SPRING });
  const breath = useBreath({ run: active && !relieved, period: 1250 });
  const rest = useRest(relieved ? 0 : 1);
  const edge = useAnimatedProps(() => ({ d: doorD(k.value), strokeWidth: 3.1 - k.value }));
  const run = useAnimatedProps(() => ({ d: doorD(k.value), strokeWidth: (3.1 - k.value) * 0.74 }));
  const sheen = useAnimatedProps(() => ({ d: doorD(k.value), strokeWidth: (3.1 - k.value) * 0.24 }));
  const stress = useAnimatedProps(() => ({ opacity: k.value * (0.55 + 0.45 * breath.value) }));
  return (
    <>
      <APath d={doorD(rest)} stroke={shade('#37d97b', 0.65)} strokeWidth={3.1 - rest} fill="none" strokeLinecap="round" animatedProps={edge} />
      <APath d={doorD(rest)} stroke={shade('#37d97b', 0.25)} strokeWidth={(3.1 - rest) * 0.74} fill="none" strokeLinecap="round" animatedProps={run} />
      <G transform="translate(-0.4 -0.5)">
        <APath d={doorD(rest)} stroke={lighten(shade('#37d97b', 0.25), 0.5)} strokeWidth={(3.1 - rest) * 0.24} fill="none" strokeLinecap="round" opacity={0.8} animatedProps={sheen} />
      </G>
      <APath d="M285 157.6 L290 153.6 L295 157.6" stroke="#ff5a48" strokeWidth={1.6} fill="none" opacity={rest} animatedProps={stress} />
    </>
  );
}

/**
 * The unfinished opening's exit. Kinked (k=1) the run folds hard over the raw
 * edge; bushed (k=0) it straightens into a gentle radius on a spring while the
 * green bushing ring settles in — the whole before/after in one motion.
 */
/** R7-CI-08: the bushed run's cover — an entrance fitting under the grommet
 *  (centre 151, 77, r 5.5), a 6.8-wide drop over the run (x 154, y 86–150)
 *  and a tee into the baseboard raceway's top (y 151). */
export const EDGE_DROP = { x: 150.6, w: 6.8, top: 84, bottom: 151 } as const;
const EDGE_KINK = [150.3, 77.2, 151, 78, 151, 79.6] as const;
const EDGE_BUSH = [152.6, 77.6, 154, 80.5, 154, 86] as const;

const edgeD = (k: number) => {
  'worklet';
  const v = (i: number) => (EDGE_BUSH[i] + (EDGE_KINK[i] - EDGE_BUSH[i]) * k).toFixed(1);
  return `M150 76 C${v(0)} ${v(1)} ${v(2)} ${v(3)} ${v(4)} ${v(5)} L${v(4)} 150`;
};

function EdgeExit({ bushed, active }: { bushed: boolean; active: boolean }) {
  const k = useSettle(bushed ? 0 : 1, { spring: CI_SPRING });
  const ring = useSettle(bushed ? 1 : 0, { spring: SPRING_UI });
  const breath = useBreath({ run: active && !bushed, period: 1350, delay: 120 });
  const rest = useRest(bushed ? 0 : 1);
  const edge = useAnimatedProps(() => ({ d: edgeD(k.value) }));
  const run = useAnimatedProps(() => ({ d: edgeD(k.value) }));
  const sheen = useAnimatedProps(() => ({ d: edgeD(k.value) }));
  const stress = useAnimatedProps(() => ({ opacity: k.value * (0.6 + 0.4 * breath.value) }));
  const bush = useAnimatedProps(() => ({ r: 5.5 * ring.value, opacity: Math.min(1, ring.value * 1.6) }));
  const bushHi = useAnimatedProps(() => ({ r: 5.5 * ring.value, opacity: 0.6 * Math.min(1, ring.value * 1.6) }));
  return (
    <>
      <APath d={edgeD(rest)} stroke={shade('#4fd0e0', 0.65)} strokeWidth={3} fill="none" strokeLinecap="round" animatedProps={edge} />
      <APath d={edgeD(rest)} stroke={shade('#4fd0e0', 0.25)} strokeWidth={2.2} fill="none" strokeLinecap="round" animatedProps={run} />
      <G transform="translate(-0.5 -0.3)">
        <APath d={edgeD(rest)} stroke={lighten(shade('#4fd0e0', 0.25), 0.5)} strokeWidth={0.7} fill="none" strokeLinecap="round" opacity={0.8} animatedProps={sheen} />
      </G>
      <APath d="M146 71 L151 77 L157 73" stroke="#ff5a48" strokeWidth={1.6} fill="none" opacity={rest} animatedProps={stress} />
      {/* R7-CI-08: fixed, the run does not hang exposed down the wall — it
          goes from the grommet into an entrance fitting and down a surface
          raceway drop (EDGE_DROP) into a tee on the baseboard raceway */}
      <G opacity={1 - rest}>
        <Rect x={EDGE_DROP.x} y={EDGE_DROP.top} width={EDGE_DROP.w} height={EDGE_DROP.bottom - EDGE_DROP.top} rx={0.8} fill="#d9d7d0" stroke="#8d8a80" strokeWidth={0.5} />
        <Line x1={EDGE_DROP.x + EDGE_DROP.w / 2} y1={EDGE_DROP.top + 1} x2={EDGE_DROP.x + EDGE_DROP.w / 2} y2={EDGE_DROP.bottom - 1} stroke="#b0ada4" strokeWidth={0.45} />
        <Rect x={EDGE_DROP.x - 1} y={EDGE_DROP.top - 1.5} width={EDGE_DROP.w + 2} height={4.5} rx={1} fill="#e4e2db" stroke="#8d8a80" strokeWidth={0.5} />
        <Rect x={EDGE_DROP.x - 1.6} y={EDGE_DROP.bottom - 3} width={EDGE_DROP.w + 3.2} height={6} rx={1} fill="#e4e2db" stroke="#8d8a80" strokeWidth={0.5} />
      </G>
      {/* the rubber grommet: black ring, lit rim */}
      <ACircle cx={151} cy={77} r={5.5 * (1 - rest)} fill="none" stroke="#141518" strokeWidth={2.6} opacity={1 - rest} animatedProps={bush} />
      <ACircle cx={151} cy={77} r={5.5 * (1 - rest)} fill="none" stroke={colors.green} strokeWidth={0.8} opacity={0.6 * (1 - rest)} animatedProps={bushHi} />
    </>
  );
}

/* ── the room elevation ─────────────────────────────────────────────────── */
export function RoomSvg({
  w,
  xray,
  routePick,
  wallIdx,
  wallsActive,
  protectorOn,
  bushed,
  doorActive,
  edgeActive,
}: {
  w: number;
  xray: boolean;
  routePick: RouteId | null;
  wallIdx: number;
  wallsActive: boolean;
  protectorOn: boolean;
  bushed: boolean;
  doorActive: boolean;
  edgeActive: boolean;
}) {
  const h = Math.round((w * VB_H) / VB_W);
  /** ONE driver for the whole x-ray cross-dissolve. */
  const xr = useTween(xray ? 1 : 0, CI_MOTION.reveal);
  const cavity = useAnimatedProps(() => ({ opacity: mapRange(xr.value, 0, 0.6, 0, 1) }));
  /** Rejected routes fade back to candidate ghosts — EXCEPT route C once the
   *  doorway scenario takes the stage: the pinch and its relief happen on that
   *  crossing, so it comes back up to be watched. */
  const emph = (id: RouteId) => {
    if (id === 'c' && (doorActive || protectorOn)) return 0.95;
    return routePick == null ? 0.8 : routePick === id ? 1 : 0.26;
  };
  const markerTint = (i: number) => (i < wallIdx ? colors.green : wallsActive && i === wallIdx ? colors.amber : '#55555e');
  return (
    <Svg {...SVG_A11Y}
      width={w}
      height={h}
      viewBox={`0 0 ${VB_W} ${VB_H}`}
      accessibilityLabel={`Room elevation: equipment rack at left, wall device mid-wall, unfinished opening above and to the left of it, doorway at right. Three candidate routes A, B, C and three numbered wall zones. X-ray ${xray ? 'on' : 'off'}.`}
    >
      <Rect x={2} y={6} width={356} height={186} rx={10} fill="#101014" />
      <WallSurface />

      {/* X-RAY: the wall becomes transparent — cavity wash, the framing, then
          studs on a stagger. Always mounted so this is a dissolve, never a
          slide swap. */}
      <ARect x={4} y={14} width={352} height={FLOOR_Y - 14} fill="#0d0e11" opacity={0} animatedProps={cavity} />
      <AG opacity={0} animatedProps={cavity}>
        <StudFrame />
      </AG>
      {STUD_XS.map((x, i) => (
        <Stud key={x} x={x} index={i} xr={xr} />
      ))}

      <RackFront />
      <WallPlate x={215} y={121} />
      {/* rated-wall zone (scenario 2, wall 2) + unknown zone (wall 3) */}
      <RatedZone active={wallsActive && wallIdx === 1} />
      <Rect x={328} y={54} width={26} height={104} fill="rgba(255,255,255,.02)" stroke="#3a3a44" strokeWidth={1} strokeDasharray="4 4" />
      <SvgText x={341} y={120} fill="#6f7378" fontSize={15} fontFamily={fonts.oswaldSemiBold} textAnchor="middle">
        ?
      </SvgText>

      <DoorAssembly />
      <RoughOpening />
      <ConcealedRun d="M138 70 L150 76" len={14} color="#4fd0e0" width={2.5} xr={xr} />
      <EdgeExit bushed={bushed} active={edgeActive} />

      {/* ROUTE A — baseboard raceway + fittings + in-wall riser to the plate */}
      <FadeGroup to={emph('a')}>
        <BaseboardRaceway tone="#4fd0e0" />
        {/* candidate ghost, then the install draws over it on the tap — seen
            through the raceway cover, which is where the cable actually is */}
        <Line x1={76} y1={157} x2={206} y2={157} stroke="#4fd0e0" strokeWidth={1.2} opacity={0.5} />
        {routePick === 'a' ? <InstalledRun d="M76 157 H206" len={130} color="#4fd0e0" width={2.4} /> : null}
        <Rect x={70} y={151} width={144} height={10} rx={1.2} fill="#d9d7d0" opacity={0.45} />
        {/* the riser is IN the wall — concealed until the x-ray comes up */}
        <ConcealedRun d="M215 146.5 L215 129.5" len={17} color="#4fd0e0" width={2} xr={xr} />
        <Circle cx={140} cy={157} r={9.5} fill="#101014" stroke="#4fd0e0" strokeWidth={1.4} />
        <SvgText x={140} y={161} fill="#4fd0e0" fontSize={10.5} fontFamily={fonts.oswaldSemiBold} textAnchor="middle">
          A
        </SvgText>
      </FadeGroup>

      {/* ROUTE B — diagonal surface run across the open wall */}
      <FadeGroup to={emph('b')}>
        <Path d="M70 64 Q140 88 206 112" stroke="#ffd35e" strokeWidth={1.2} fill="none" strokeLinecap="round" opacity={0.5} />
        {routePick === 'b' ? <InstalledRun d="M70 64 Q140 88 206 112" len={152} color="#ffd35e" width={3.2} /> : null}
        <Circle cx={128} cy={84} r={9.5} fill="#101014" stroke="#ffd35e" strokeWidth={1.4} />
        <SvgText x={128} y={88} fill="#ffd35e" fontSize={10.5} fontFamily={fonts.oswaldSemiBold} textAnchor="middle">
          B
        </SvgText>
      </FadeGroup>

      {/* ROUTE C — floor run through the doorway gap (continues off-room) */}
      <FadeGroup to={emph('c')}>
        <Path d="M70 167 H266" stroke="#37d97b" strokeWidth={1.2} fill="none" strokeLinecap="round" opacity={0.5} />
        {routePick === 'c' ? <InstalledRun d="M70 167 H266" len={196} color="#37d97b" width={3} /> : null}
        <DoorCrossing relieved={protectorOn} active={doorActive} />
        <Path d="M316 167 L344 167" stroke="#37d97b" strokeWidth={2.5} fill="none" strokeDasharray="4 4" />
        <Path d="M344 163 L352 167 L344 171 Z" fill="#37d97b" />
        <Circle cx={250} cy={167} r={9.5} fill="#101014" stroke="#37d97b" strokeWidth={1.4} />
        <SvgText x={250} y={171} fill="#37d97b" fontSize={10.5} fontFamily={fonts.oswaldSemiBold} textAnchor="middle">
          C
        </SvgText>
      </FadeGroup>

      {/* scenario 3: the protector drops in over the crossing */}
      <Protector on={protectorOn} />

      <WallScale />

      {/* scenario 2 wall markers ① ② ③ */}
      {[110, 247, 341].map((x, i) => (
        <WallMarker
          key={x}
          x={x}
          y={96}
          index={i}
          pending={wallsActive && i >= wallIdx}
          answered={i < wallIdx}
          tint={markerTint(i)}
        />
      ))}
    </Svg>
  );
}

/* ── the scene ──────────────────────────────────────────────────────────── */
export function WallsScene({ width, completed, onComplete, openSources }: CiModuleProps) {
  const [xray, setXray] = useState(false);
  const [routePick, setRoutePick] = useState<RouteId | null>(completed ? 'a' : null);
  const [s1Solved, setS1Solved] = useState(completed);
  const [wallIdx, setWallIdx] = useState(completed ? CI_WALL_TYPES.length : 0);
  const [wallPick, setWallPick] = useState<string | null>(null);
  const [tempPick, setTempPick] = useState<string | null>(completed ? 'protect' : null);
  const [permPick, setPermPick] = useState<string | null>(completed ? 'reroute' : null);
  const [edgePick, setEdgePick] = useState<string | null>(completed ? 'bushing' : null);
  const [fired, setFired] = useState(completed);
  const wrongs = useRef({ s1: 0, s2: 0, s3: 0, s4: 0 });

  const say = (t: string) => AccessibilityInfo.announceForAccessibility(t);

  const s2Done = wallIdx >= CI_WALL_TYPES.length;
  const tempOk = tempPick === 'protect';
  const permOk = permPick === 'reroute';
  const s3Done = tempOk && permOk;
  const s4Done = edgePick === 'bushing';
  const allDone = s1Solved && s2Done && s3Done && s4Done;

  useEffect(() => {
    if (fired || !allDone) return;
    setFired(true);
    announceComplete('Stage 7 complete.');
    onComplete({
      safety: clamp100(100 - 12 * (wrongs.current.s2 + wrongs.current.s3)),
      protection: clamp100(100 - 12 * (wrongs.current.s1 + wrongs.current.s4)),
      routing: clamp100(100 - 10 * (wrongs.current.s1 + wrongs.current.s2)),
    });
  }, [allDone, fired, onComplete]);

  /* S1 */
  const pickedRoute = routePick ? S1_ROUTES.find((r) => r.id === routePick) : undefined;
  const pickRoute = (r: (typeof S1_ROUTES)[number]) => {
    if (s1Solved) return;
    setRoutePick(r.id);
    if (r.good) setS1Solved(true);
    else wrongs.current.s1 += 1;
    say(`${r.good ? 'Correct.' : 'That is not the right route.'} ${r.short}`);
  };

  /* S2 */
  const wall = CI_WALL_TYPES[wallIdx];
  const wallRight = wall != null && wallPick === wall.correctAction;
  const pickWallAction = (action: string) => {
    if (!wall || wallRight) return;
    setWallPick(action);
    const right = action === wall.correctAction;
    if (!right) wrongs.current.s2 += 1;
    say(right ? `Correct. ${WALL_GOOD_SHORT[wall.id] ?? ''}` : 'That is not the right action for this wall.');
  };
  // Absolute, not functional (bug hunt 2026-09-29): `(i) => i + 1` let a
  // same-frame double tap on NEXT WALL advance twice and skip a wall unseen.
  const nextWall = () => {
    if (!wallRight) return;
    setWallIdx(wallIdx + 1);
    setWallPick(null);
  };

  /* S3 / S4 — shared pick handler over an option list */
  const pickFrom = (
    opts: { id: string; label: string; good: boolean; short: string }[],
    current: string | null,
    set: (id: string) => void,
    wrongKey: 's3' | 's4',
  ) => (id: string) => {
    const solved = opts.find((o) => o.id === current)?.good === true;
    if (solved) return;
    const o = opts.find((x) => x.id === id);
    if (!o) return;
    set(id);
    if (!o.good) wrongs.current[wrongKey] += 1;
    say(`${o.good ? 'Correct.' : 'Not quite.'} ${o.short}`);
  };
  const pickTemp = pickFrom(S3_TEMP, tempPick, setTempPick, 's3');
  const pickPerm = pickFrom(S3_PERM, permPick, setPermPick, 's3');
  const pickEdge = pickFrom(S4_OPTS, edgePick, setEdgePick, 's4');

  const tempOpt = S3_TEMP.find((o) => o.id === tempPick);
  const permOpt = S3_PERM.find((o) => o.id === permPick);
  const edgeOpt = S4_OPTS.find((o) => o.id === edgePick);

  const artW = Math.max(160, width);

  /* ── the controls that change the drawing — rendered on the page AND docked
     under the drawing in full screen (owner 2026-09-25: "the user must still be
     able to adjust and view their changes to controls"). State lives here; the
     elements are simply rendered twice. ──────────────────────────────────── */
  const xrayChip = (
    <View style={lessonStyles.chipWrap}>
      <OptionChip
        label={xray ? 'X-RAY WALL VIEW: ON' : 'X-RAY WALL VIEW: OFF'}
        active={xray}
        onPress={() => {
          setXray((v) => {
            say(v ? 'X-ray off.' : 'X-ray on. Studs and in-wall runs are visible — a fire rating still is not.');
            return !v;
          });
        }}
      />
    </View>
  );

  return (
    <View style={{ gap: 14 }}>
      {/* the one room, shared by all four scenarios */}
      <View style={{ gap: 8 }}>
        {xrayChip}
        <ExpandableFigure
          width={artW}
          aspect={VB_W / VB_H}
          title="ROOM"
          badge="Training drawing — real cable colors vary."
          render={(w) => (
            <RoomSvg
              w={w}
              xray={xray}
              routePick={routePick}
              wallIdx={wallIdx}
              wallsActive={s1Solved && !s2Done}
              protectorOn={tempOk}
              bushed={s4Done}
              doorActive={s2Done && !s3Done}
              edgeActive={s3Done && !s4Done}
            />
          )}
          controls={<View style={{ paddingHorizontal: 12 }}>{xrayChip}</View>}
        />
        <Text style={styles.legend}>
          Rack · route A (raceway) · route B (diagonal) · route C (doorway) · unfinished opening · wall zones ① ② ③
        </Text>
        {xray ? (
          <Appear>
            <Text style={styles.xrayNote}>
              X-ray shows what is inside the wall: studs and hidden cable runs. It cannot show a fire rating. The drawings can, and so can fire-wall markings above the ceiling. Remember
              that for scenario 2.
            </Text>
          </Appear>
        ) : null}
      </View>

      {/* S1 — SURFACE RACEWAY */}
      <CiSection title="1 · SURFACE RACEWAY — PICK THE ROUTE">
        <Text style={styles.lead}>
          A permanent cable must get from the rack to the wall device. A raceway is a channel fixed to the wall that holds
          cable. Three routes are drawn. Think about what each one does to the cable over its whole life, then pick one.
        </Text>
        <View style={{ gap: 7 }}>
          {S1_ROUTES.map((r, i) => (
            <Stagger key={r.id} index={i}>
              <OptionChip
                label={r.label}
                active={routePick === r.id}
                disabled={s1Solved && routePick !== r.id}
                onPress={() => pickRoute(r)}
              />
            </Stagger>
          ))}
        </View>
        {pickedRoute ? (
          <Appear key={pickedRoute.id}>
            <RuleFeedback
              ruleId={pickedRoute.ruleId}
              verdict={pickedRoute.good ? 'good' : 'bad'}
              short={pickedRoute.short}
              openSources={openSources}
            />
          </Appear>
        ) : null}
      </CiSection>

      {/* S2 — WALL PENETRATION (sequential wall types) */}
      {s1Solved ? (
        <Appear>
          <CiSection title="2 · WALL PENETRATION — WHAT KIND OF WALL IS THIS?">
            <Text style={styles.lead}>
              Now picture a new route that must pass through three different walls. Markers ① ② ③ stand for them. The right action depends on the ASSEMBLY, which means how the wall is built. Take one wall at a
              time.
            </Text>
            {CI_WALL_TYPES.slice(0, wallIdx).map((wSolved) => (
              <Text key={wSolved.id} style={styles.solvedLine}>
                ✓ {wSolved.label} — {wSolved.correctAction}
              </Text>
            ))}
            {wall ? (
              <View style={{ gap: 8 }}>
                <Text style={styles.wallLabel}>
                  WALL {wallIdx + 1}: {wall.label}
                </Text>
                <View style={{ gap: 7 }}>
                  {stableShuffle(wall.actions).map(({ item: a }, i) => (
                    <Stagger key={a} index={i}>
                      <OptionChip
                        label={a}
                        active={wallPick === a}
                        disabled={wallRight && wallPick !== a}
                        onPress={() => pickWallAction(a)}
                      />
                    </Stagger>
                  ))}
                </View>
                {wallPick != null ? (
                  <Appear key={wallPick}>
                    <RuleFeedback
                      ruleId={wall.ruleId}
                      verdict={wallRight ? 'good' : 'bad'}
                      short={wallRight ? WALL_GOOD_SHORT[wall.id] : WALL_WRONG_SHORT[wall.id]?.[wall.actions.indexOf(wallPick)]}
                      openSources={openSources}
                    />
                  </Appear>
                ) : null}
                {wallRight ? (
                  <Appear delay={CI_MOTION.quick}>
                    <OptionChip
                      label={wallIdx + 1 < CI_WALL_TYPES.length ? 'NEXT WALL ›' : 'ALL WALLS ANSWERED ✓'}
                      action
                      onPress={nextWall}
                    />
                  </Appear>
                ) : null}
              </View>
            ) : (
              <Text style={styles.doneLine}>
                ✓ All three answered. The unknown wall is the one that matters most: verify BEFORE penetrating, and never
                drill first.
              </Text>
            )}
          </CiSection>
        </Appear>
      ) : null}

      {/* S3 — DOORWAY, both time-frames */}
      {s2Done ? (
        <Appear>
          <CiSection title="3 · THE DOORWAY — TWO TIME FRAMES">
            <Text style={styles.lead}>
              A cable must get past a doorway that is in use. On route C, the door pinches the cable. The correct answer depends on how
              long the cable stays.
            </Text>
            <Text style={styles.qLabel}>TEMPORARY — a two-day event:</Text>
            <View style={{ gap: 7 }}>
              {stableShuffle(S3_TEMP).map(({ item: o }, i) => (
                <Stagger key={o.id} index={i}>
                  <OptionChip label={o.label} active={tempPick === o.id} disabled={tempOk && tempPick !== o.id} onPress={() => pickTemp(o.id)} />
                </Stagger>
              ))}
            </View>
            {tempOpt ? (
              <Appear key={tempOpt.id}>
                <RuleFeedback ruleId="wall-doorway" verdict={tempOpt.good ? 'good' : 'bad'} short={tempOpt.short} openSources={openSources} />
              </Appear>
            ) : null}
            <Text style={styles.qLabel}>PERMANENT — a system that stays:</Text>
            <View style={{ gap: 7 }}>
              {stableShuffle(S3_PERM).map(({ item: o }, i) => (
                <Stagger key={o.id} index={i}>
                  <OptionChip label={o.label} active={permPick === o.id} disabled={permOk && permPick !== o.id} onPress={() => pickPerm(o.id)} />
                </Stagger>
              ))}
            </View>
            {permOpt ? (
              <Appear key={permOpt.id}>
                <RuleFeedback ruleId="wall-doorway" verdict={permOpt.good ? 'good' : 'bad'} short={permOpt.short} openSources={openSources} />
              </Appear>
            ) : null}
          </CiSection>
        </Appear>
      ) : null}

      {/* S4 — SHARP EDGE at the unfinished opening */}
      {s3Done ? (
        <Appear>
          <CiSection title="4 · SHARP EDGE — THE UNFINISHED OPENING">
            <Text style={styles.lead}>
              A cable comes out of the unfinished opening near the wall device, folded hard over a raw edge. Pick the right fix and the drawing
              will change to show it.
            </Text>
            <View style={{ gap: 7 }}>
              {stableShuffle(S4_OPTS).map(({ item: o }, i) => (
                <Stagger key={o.id} index={i}>
                  <OptionChip label={o.label} active={edgePick === o.id} disabled={s4Done && edgePick !== o.id} onPress={() => pickEdge(o.id)} />
                </Stagger>
              ))}
            </View>
            {edgeOpt ? (
              <Appear key={edgeOpt.id}>
                <RuleFeedback ruleId="wall-bushings" verdict={edgeOpt.good ? 'good' : 'bad'} short={edgeOpt.short} openSources={openSources} />
              </Appear>
            ) : null}
          </CiSection>
        </Appear>
      ) : null}

      {fired ? (
        <Appear delay={CI_MOTION.quick}>
          <View style={styles.doneCard}>
            <Text style={styles.doneHead}>✓ STAGE 7 COMPLETE</Text>
            <Text style={styles.doneBody}>
              Route cable in a pathway, match your action to the wall assembly, keep cable where doors cannot pinch it and finish every edge.
              If a wall is unknown, always verify it before penetrating.
            </Text>
          </View>
        </Appear>
      ) : null}

      <Text style={styles.tintNote}>This is a training drawing. The colors here only show which route is which. Real cable and hardware colors vary.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  lead: { fontFamily: fonts.barlowRegular, fontSize: 13.5, lineHeight: 19, color: colors.textSecondary },
  legend: { fontFamily: fonts.barlowRegular, fontSize: 11.5, lineHeight: 15.5, color: colors.textSub },
  xrayNote: { fontFamily: fonts.barlowMedium, fontSize: 12.5, lineHeight: 17, color: '#7fd4e0' },
  wallLabel: { fontFamily: fonts.oswaldSemiBold, fontSize: 12.5, letterSpacing: 0.8, color: colors.textPrimary, lineHeight: 18 },
  qLabel: { fontFamily: fonts.oswaldSemiBold, fontSize: 11.5, letterSpacing: 1, color: colors.amberLabel, marginTop: 2 },
  solvedLine: { fontFamily: fonts.barlowMedium, fontSize: 12.5, lineHeight: 17, color: colors.green },
  doneLine: { fontFamily: fonts.barlowMedium, fontSize: 13, lineHeight: 18.5, color: colors.green },
  doneCard: { gap: 6, borderRadius: 10, borderWidth: 1, borderColor: 'rgba(55,224,95,.5)', backgroundColor: '#0c1a10', padding: 12 },
  doneHead: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 1.4, color: colors.green },
  doneBody: { fontFamily: fonts.barlowRegular, fontSize: 13, lineHeight: 18.5, color: colors.textSecondary },
  tintNote: { fontFamily: fonts.barlowItalic, fontSize: 11.5, lineHeight: 16, color: colors.textSub },
});
