/**
 * FINAL STAGE — Professional Installation Inspection (spec §21) + the
 * randomized knowledge check (§41) and mastery hand-off.
 *
 * One combined facility (stage · floor · wall/door · rack · ceiling/tray ·
 * equipment room) seeded with a RANDOM DRAW of 15–18 defects from the 25-item
 * pool, so repeat attempts differ. The inspector's flow per defect:
 *   FIND (tap the marker, or use the accessible SUSPECT LIST)
 *   → CLASSIFY (the 8-category inspector toolbar)
 *   → CORRECT (choose the right correction among plausible decoys)
 * Scoring runs through engine/score.inspectionDimScores — critical safety and
 * fire findings carry the heaviest weight (spec §22).
 *
 * Pass: find + process ≥80% of the drawn defects → 'inspect_pass' unit; the
 * knowledge check (10 scenario-judgment questions drawn from the 15-item
 * bank) → 'final_check' unit; both + this stage's unit = lab complete.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { CheckQuestion } from '../../foundations/bits';
import { markLabUnit } from '../../../../features/lab/labCompletion';
import { colors, fonts } from '../../../../theme/tokens';
import { CiSection, FindProgress, RuleFeedback, announceComplete } from '../bits';
import { pathLen } from '../pathLen';
import { ExpandableFigure } from '../../kit/ExpandableFigure';
import { CeilingCut, ConcreteCut, DuctSide, JacketPath, LadderTraySide } from '../svgArt';
import {
  ACircle,
  AG,
  ALine,
  APath,
  Animated,
  Appear,
  CI_EASE,
  CI_MOTION,
  CI_SPRING,
  CI_SPRING_UI,
  Stagger,
  cancelAnimation,
  useAnimatedProps,
  useAnimatedStyle,
  useCiMotion,
  useCountUp,
  useDrawIn,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
} from '../motion';
import { CI_CATEGORY_META, mistakeById, type CiMistakeCategory } from '../data/mistakes';
import { CI_CLASS_TINTS } from '../data/cableTypes';
import { CI_DEFECT_ART, CI_DEFECT_ART_ASPECT } from '../data/defectArt';
import { LabPhoto } from '../../kit/LabPhoto';
import { CI_INSPECTION_DRAW, CI_INSPECTION_POOL, CI_QUIZ_BANK, CI_QUIZ_DRAW, type CiInspectionDefect } from '../data/scenarios';
import { inspectionDimScores, type CiDimScores } from '../engine/score';
import { CI_FINAL_CHECK_UNIT, CI_INSPECT_PASS_UNIT, type CiModuleProps } from '../registry';
import { splitTapRects } from '../tapRects';

const LAB_KEY = 'af_cable_install' as const;

/** Mistake category → score dimension. */
const CAT_DIM = {
  safety: 'safety',
  support: 'routing',
  routing: 'routing',
  mechanical: 'protection',
  signal: 'signal',
  fire: 'safety',
  labeling: 'documentation',
  serviceability: 'serviceability',
} as const;

/** Deterministic per-attempt rng (xorshift over a mount-time seed). */
function makeRng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 1_000_000) / 1_000_000;
  };
}

function drawAttempt(seed: number): CiInspectionDefect[] {
  const r = makeRng(seed);
  const count = CI_INSPECTION_DRAW.min + Math.floor(r() * (CI_INSPECTION_DRAW.max - CI_INSPECTION_DRAW.min + 1));
  const pool = [...CI_INSPECTION_POOL];
  // Fisher–Yates with the seeded rng.
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

const ZONE_NAMES = ['STAGE', 'FLOOR', 'WALL / DOOR', 'RACK', 'CEILING / TRAY', 'EQUIP ROOM'] as const;

type DefectState = {
  found: boolean;
  category?: CiMistakeCategory;
  categorizedRight?: boolean;
  corrected?: boolean;
};

/* ── motion helpers (WhyScene idiom — primitive props only) ─────────────── */
/** Spring a scalar to its target (the kit's useSettle is typed to its own
 *  default spring config, so a marker that needs the snappier UI spring
 *  drives its own). */
function useSpringTo(target: number, snappy: boolean, reduce: boolean) {
  const v = useSharedValue(target);
  useEffect(() => {
    if (reduce) {
      v.value = target;
      return;
    }
    v.value = withSpring(target, snappy ? CI_SPRING_UI : CI_SPRING);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, snappy, reduce]);
  return v;
}

/** Opacity entrance for a zone of static furniture inside the SVG. */
function ZoneIn({ children, delay, reduce }: { children: ReactNode; delay: number; reduce: boolean }) {
  const t = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    cancelAnimation(t);
    if (reduce) {
      t.value = 1;
      return;
    }
    t.value = 0;
    t.value = withDelay(delay, withTiming(1, { duration: CI_MOTION.base, easing: CI_EASE.out }));
    return () => cancelAnimation(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [delay, reduce]);
  const p = useAnimatedProps(() => ({ opacity: t.value }));
  return (
    <AG opacity={reduce ? 1 : 0} animatedProps={p}>
      {children}
    </AG>
  );
}

/** A representative run that installs itself as the scene assembles — a
 *  shaded jacket, never a flat stroke. */
/** R7-CI-01: the reveal length is never shorter than the MEASURED path (a
 *  hand-typed len shorter than its path left the run stopping short of its
 *  plug, in mid-air): `len` is only a floor. */
function RunIn({ d, len: typed, color, delay, run }: { d: string; len: number; color: string; delay: number; run: boolean }) {
  const len = useMemo(() => Math.max(typed, pathLen(d)), [typed, d]);
  const { progress } = useDrawIn(len, { run, delay });
  return <JacketPath d={d} color={color} width={2.4} pv={progress} len={len} />;
}

/** An unfound marker's ring and fill (SH-49): bright enough to find on the dark drawing. */
export const MARKER_OPEN_TINT = '#ff7a66';
export const MARKER_OPEN_FILL = 'rgba(255,106,90,0.32)';

/** A defect marker's whole life: it arrives, it BREATHES until it is found
 *  (each on its own phase, so the scene never pulses in lockstep), it springs
 *  when opened, and it settles green with a drawn check once corrected. */
function DefectMarker({
  cx,
  cy,
  n,
  found,
  corrected,
  delay,
  phase,
  reduce,
  loops,
}: {
  cx: number;
  cy: number;
  n: number;
  found: boolean;
  corrected: boolean;
  delay: number;
  phase: number;
  reduce: boolean;
  loops: boolean;
}) {
  // arrival
  const t = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    cancelAnimation(t);
    if (reduce) {
      t.value = 1;
      return;
    }
    t.value = 0;
    t.value = withDelay(delay, withTiming(1, { duration: CI_MOTION.base, easing: CI_EASE.out }));
    return () => cancelAnimation(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [delay, reduce]);
  // breathing ring — only while the finding is still unfound
  const b = useSharedValue(0);
  const breathing = !found && loops;
  useEffect(() => {
    cancelAnimation(b);
    if (!breathing) {
      b.value = 0;
      return;
    }
    b.value = withDelay(delay + phase, withRepeat(withTiming(1, { duration: 1700, easing: CI_EASE.inOut }), -1, true));
    return () => cancelAnimation(b);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [breathing, delay, phase]);

  const targetR = corrected ? 10.5 : found ? 11.5 : 10;
  const r = useSpringTo(targetR, found, reduce);
  const check = useDrawIn(14, { run: corrected, duration: reduce ? 0 : 260 });

  const body = useAnimatedProps(() => ({ r: r.value * (0.4 + 0.6 * t.value), opacity: t.value }));
  const ring = useAnimatedProps(() => ({ r: (r.value + 3) * (1 + 0.5 * b.value), opacity: breathing ? 0.5 * (1 - b.value) * t.value : 0 }));
  const label = useAnimatedProps(() => ({ opacity: corrected ? 0 : t.value }));

  // SH-49: an unfound marker reads as a bright ring on the dark drawing
  // (it was a dull #8a4a44 ring that beginners read as a grey dot).
  const tint = corrected ? colors.green : found ? colors.amber : MARKER_OPEN_TINT;
  const fill = corrected ? 'rgba(55,224,95,0.25)' : found ? 'rgba(255,198,77,0.3)' : MARKER_OPEN_FILL;
  return (
    <>
      <ACircle cx={cx} cy={cy} r={0} fill="none" stroke={tint} strokeWidth={1.4} opacity={0} animatedProps={ring} />
      <ACircle cx={cx} cy={cy} r={reduce ? targetR : 0} fill={fill} stroke={tint} strokeWidth={1.6} opacity={reduce ? 1 : 0} animatedProps={body} />
      {corrected ? (
        <APath
          d={`M${cx - 4} ${cy} l3 3.4 l5.4 -7`}
          stroke={colors.green}
          strokeWidth={1.8}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={check.dashArray}
          strokeDashoffset={check.restOffset}
          animatedProps={check.animatedProps}
        />
      ) : (
        <AG opacity={reduce ? 1 : 0} animatedProps={label}>
          <SvgText x={cx} y={cy + 3.8} textAnchor="middle" fontFamily={fonts.oswaldSemiBold} fontSize={10.5} fill="#e8e8ea">
            {n}
          </SvgText>
        </AG>
      )}
    </>
  );
}

/** The weighted reveal — the capstone's verdicts land slower than a card. */
function Reveal({ children, delay = 0, style }: { children: ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) {
  const m = useCiMotion();
  const t = useSharedValue(m.reduce ? 1 : 0);
  useEffect(() => {
    cancelAnimation(t);
    if (m.reduce) {
      t.value = 1;
      return;
    }
    t.value = 0;
    t.value = withDelay(m.d(delay), withTiming(1, { duration: CI_MOTION.reveal, easing: CI_EASE.out }));
    return () => cancelAnimation(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [delay, m.reduce]);
  const s = useAnimatedStyle(() => ({
    opacity: t.value,
    transform: [{ translateY: (1 - t.value) * 16 }, { scale: 0.975 + 0.025 * t.value }],
  }));
  return <Animated.View style={[style, s]}>{children}</Animated.View>;
}

/** The sign-off: one green sweep travels the facility, then it is done. */
function SignOffSweep({ run, reduce }: { run: boolean; reduce: boolean }) {
  const t = useSharedValue(0);
  useEffect(() => {
    cancelAnimation(t);
    if (!run || reduce) {
      t.value = 0;
      return;
    }
    t.value = 0;
    t.value = withTiming(1, { duration: 900, easing: CI_EASE.inOut });
    return () => cancelAnimation(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run, reduce]);
  const p = useAnimatedProps(() => ({
    x1: t.value * 380 - 10,
    x2: t.value * 380 - 10,
    opacity: Math.max(0, Math.min(1, Math.min(t.value * 8, (1 - t.value) * 4))),
  }));
  if (!run || reduce) return null;
  return <ALine x1={-10} y1={0} x2={-10} y2={240} stroke={colors.green} strokeWidth={3} opacity={0} animatedProps={p} />;
}

/** The find counter ticks to its value in its own leaf, so the facility does
 *  not re-render on every animation frame. */
function FindCounter({ found, required, total }: { found: number; required: number; total: number }) {
  const shown = useCountUp(found);
  return <FindProgress found={shown} required={required} total={total} />;
}

/** ins-11's AC cord: out of the receptacle plug (229.2, 216.6), tight
 *  against the mic run's inside (x 220.4 beside 218, y 180.4 under 178 —
 *  2.4 apart, each 2.4 wide: touching), through the wall to the rack. */
/** ins-11's wall receptacle at this section's true scale, ≈ 2.2 × 4 units
 *  (R5-CI-03; it was drawn 7.4 × 14), and the plug seated in its lower face,
 *  its body running out to the cord's start (229.2, 216.6). */
export const OUTLET = { x: 229.8, y: 213.8, w: 2.2, h: 4 } as const;
export const OUTLET_PLUG = { x: 229.2, y: 215.4, w: 2.4, h: 2.4 } as const;
/** R7-CI-02: the sleeve through the rated wall (x 254–259) round the mic run
 *  (y 178) and the AC cord (y 180.4), each 2.4 wide; its label sits on clear
 *  wall-side space above the runs, ≥ 9 pt at the 328-pt inline width. */
export const WALL_SLEEVE = { x: 251.6, y: 175.2, w: 9.8, h: 7.6, labelX: 249, labelY: 170, labelU: 10.5 } as const;
const AC_BUNDLE_D = 'M229.2 216.6 C223.4 216.6 220.4 214 220.4 209 V187 C220.4 183 223 180.4 228 180.4 H276';

/** The combined facility — every environment of the lab in one honest
 *  section view (training visualization; defect markers number the finds). */
export function FacilityScene({
  w,
  defects,
  states,
  onTap,
  passed,
}: {
  w: number;
  defects: CiInspectionDefect[];
  states: Record<string, DefectState>;
  onTap: (id: string) => void;
  passed: boolean;
}) {
  const m = useCiMotion();
  const h = Math.round((w * 240) / 360);
  const [assembled, setAssembled] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setAssembled(true), 90);
    return () => clearTimeout(id);
  }, []);
  return (
    <View>
      <Svg width={w} height={h} viewBox="0 0 360 240" accessibilityLabel="Facility inspection scene — use the findings list below to pick a finding without tapping the drawing">
        <Rect x={0} y={0} width={360} height={240} rx={10} fill="#101014" />
        {/* the facility assembles zone by zone, then the runs install
            themselves, then the findings arrive */}
        <ZoneIn delay={0} reduce={m.reduce}>
          {/* structure: the deck above, the slab below */}
          <ConcreteCut x={0} y={2} w={360} h={7} />
          <ConcreteCut x={0} y={228} w={360} h={8} />
          {/* ladder tray across the ceiling space on its rods */}
          {/* the tray runs on past the cut edge (x 0): the network run comes
              from beyond the section in it, never out of mid-air (R3-CI-06) */}
          <LadderTraySide x0={0} x1={244} y={26} m={60} rodTo={9} rodEvery={1.2} />
          {/* red sprinkler main with its pendant heads */}
          <Rect x={20} y={32.6} width={230} height={2.8} fill="#b8352a" stroke="#4a130d" strokeWidth={0.3} />
          <Rect x={20} y={32.8} width={230} height={0.7} fill="#ff8a78" opacity={0.6} />
          {[70, 150, 230].map((x) => (
            <G key={x}>
              <Rect x={x - 0.7} y={35.4} width={1.4} height={25} fill="#b8352a" />
              <Rect x={x - 1.6} y={60.2} width={3.2} height={1.4} fill="#c9a13c" />
              <Line x1={x - 2.6} y1={65} x2={x + 2.6} y2={65} stroke="#c9a13c" strokeWidth={0.8} strokeLinecap="round" />
              <Path d={`M${x - 1} 61.6 L${x - 1.8} 65 M${x + 1} 61.6 L${x + 1.8} 65`} stroke="#c9a13c" strokeWidth={0.5} />
            </G>
          ))}
          {/* supply duct on straps */}
          <DuctSide x0={120} x1={250} y={40} h={14} m={60} hangTo={9} />
          {/* the suspended ceiling on its grid */}
          <CeilingCut x0={0} x1={252} y={63} m={60} />
        </ZoneIn>
        <ZoneIn delay={90} reduce={m.reduce}>
          {/* equipment room: a rated wall (marked), its door, the rack */}
          <Rect x={254} y={9} width={5} height={219} fill="#241416" />
          <Rect x={254} y={9} width={1} height={219} fill="#d7d4cc" />
          <Rect x={258} y={9} width={1} height={219} fill="#d7d4cc" />
          <Path d="M259 100 l-5 7 M259 130 l-5 7 M259 160 l-5 7" stroke="#ff5a48" strokeWidth={1} opacity={0.7} />
          {/* room names sit where no pooled finding lands (scenarios.ts x/y %):
              the equipment room at x 84-94 / y 30-66, the stage at y >= 70 */}
          <SvgText x={306} y={223} textAnchor="middle" fontFamily={fonts.oswaldSemiBold} fontSize={10.5} letterSpacing={1} fill="#6d717a">
            EQUIP ROOM
          </SvgText>
          <Rect x={276} y={84} width={62} height={128} rx={1.4} fill="#23252a" stroke="#0a0a0c" strokeWidth={0.7} />
          <Rect x={279} y={87} width={56} height={122} fill="#0c0c0f" />
          {[94, 112, 130, 148, 166, 184].map((y, i) => (
            <G key={y}>
              <Rect x={281} y={y} width={52} height={13} rx={0.8} fill="#2b2d33" stroke="#101114" strokeWidth={0.4} />
              <Rect x={284} y={y + 3} width={18} height={2} fill="#1a1b1f" />
              <Circle cx={329} cy={y + 3.6} r={0.9} fill={i % 2 ? '#37d97b' : '#ffc64d'} />
            </G>
          ))}
          {/* door opening in the wall, leaf ajar */}
          <Rect x={253} y={192} width={7} height={36} fill="#0b0b0d" />
          <Line x1={259} y1={192} x2={268} y2={226} stroke="#8c8f96" strokeWidth={1.2} />
        </ZoneIn>
        <ZoneIn delay={175} reduce={m.reduce}>
          {/* stage (left): a riser with its skirt and the stage box on it */}
          <Rect x={8} y={202} width={104} height={26} fill="#2b241c" stroke="#0d0b09" strokeWidth={0.6} />
          <Rect x={8} y={202} width={104} height={1.6} fill="#6b5a44" />
          <Path d={[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => `M${14 + i * 10} 205 v21`).join('')} stroke="#1c1712" strokeWidth={0.5} />
          <Rect x={18} y={190} width={18} height={12} rx={1.2} fill="#26282d" stroke="#0a0a0c" strokeWidth={0.6} />
          {[0, 1, 2].map((i) => (
            <Circle key={i} cx={22.6 + i * 4.6} cy={196} r={1.4} fill="#050506" stroke="#8d9199" strokeWidth={0.3} />
          ))}
          <SvgText x={92} y={222} textAnchor="middle" fontFamily={fonts.oswaldSemiBold} fontSize={10.5} letterSpacing={1} fill="#8d7a60">
            STAGE
          </SvgText>
        </ZoneIn>
        <ZoneIn delay={250} reduce={m.reduce}>
          {/* audience floor + the aisle (a cable ramp where the run crosses):
              the ramp's body here, its lid drawn over the run below. Past
              the ramp's end (x 172–210) the run lies bare on the walkway:
              finding ins-4 sits there (R4-CI-01) */}
          <Rect x={128} y={223} width={44} height={5} rx={1} fill="#1b1c20" />
        </ZoneIn>
        {/* representative runs (honest, terminating) — they install themselves */}
        {/* R3-CI-06 (2026-10-21): the analog run lies on the stage deck, drops
            down the riser front to the floor and crosses the aisle THROUGH
            the cable ramp (it used to float at y 210, over the ramp) */}
        <RunIn d="M36 196 C42 196 44 200.4 50 200.4 H107 C111 200.4 113.6 203 113.6 207 V222 C113.6 225 116 226.4 120 226.4 H150" len={170} color={CI_CLASS_TINTS.analog} delay={300} run={assembled} />
        {/* B-CI-04: the analog run carries on through the wall (above the
            door, like the network run) and lands on the rack's side */}
        <RunIn d="M150 226.4 H210 C216 226.4 218 223 218 218 V186 C218 181 222 178 228 178 H276" len={160} color={CI_CLASS_TINTS.analog} delay={340} run={assembled} />
        {/* R4-CI-05 (2026-10-21): the AC cord of finding ins-11 — plugged
            into a wall receptacle beside the run, then tied tight against the
            mic line up the wall and on through it to the rack (touching, one
            bundle: the fault the finding names, drawn where its marker sits) */}
        <ZoneIn delay={250} reduce={m.reduce}>
          {/* R5-CI-03: a duplex receptacle at TRUE scale (it was drawn
              7.4 × 14 — about 0.4 × 0.8 m): plate OUTLET.w × OUTLET.h, the
              upper face empty, the cord's plug seated in the lower face —
              its body overhanging the plate's left edge toward the cord,
              which leaves it at (229.2, 216.6) */}
          <Rect x={OUTLET.x} y={OUTLET.y} width={OUTLET.w} height={OUTLET.h} rx={0.3} fill="#c9c4b8" stroke="#4a4740" strokeWidth={0.2} />
          <Rect x={OUTLET.x + 0.5} y={OUTLET.y + 0.55} width={1.2} height={0.9} rx={0.2} fill="#b3ad9f" />
          <Rect x={OUTLET.x + 0.75} y={OUTLET.y + 0.75} width={0.16} height={0.5} fill="#2a2926" />
          <Rect x={OUTLET.x + 1.29} y={OUTLET.y + 0.75} width={0.16} height={0.5} fill="#2a2926" />
          <Rect x={OUTLET_PLUG.x} y={OUTLET_PLUG.y} width={OUTLET_PLUG.w} height={OUTLET_PLUG.h} rx={0.4} fill="#1b1c20" stroke="#55585f" strokeWidth={0.2} />
        </ZoneIn>
        {/* R7-CI-02: where the AC cord and the mic run pass the RATED wall
            they go through a metal sleeve, sealed with firestop at both
            faces and named on the wall side (WALL_SLEEVE) */}
        <ZoneIn delay={250} reduce={m.reduce}>
          <Rect x={WALL_SLEEVE.x} y={WALL_SLEEVE.y} width={WALL_SLEEVE.w} height={WALL_SLEEVE.h} rx={0.6} fill="#5b5f67" stroke="#c9ccd2" strokeWidth={0.5} />
        </ZoneIn>
        <RunIn d={AC_BUNDLE_D} len={110} color={CI_CLASS_TINTS.power} delay={360} run={assembled} />
        <ZoneIn delay={420} reduce={m.reduce}>
          <Rect x={WALL_SLEEVE.x - 0.4} y={WALL_SLEEVE.y - 0.4} width={1.6} height={WALL_SLEEVE.h + 0.8} rx={0.4} fill="#d2452f" />
          <Rect x={WALL_SLEEVE.x + WALL_SLEEVE.w - 1.2} y={WALL_SLEEVE.y - 0.4} width={1.6} height={WALL_SLEEVE.h + 0.8} rx={0.4} fill="#d2452f" />
          <Line x1={WALL_SLEEVE.labelX + 1} y1={WALL_SLEEVE.labelY + 1.5} x2={WALL_SLEEVE.x + 0.4} y2={WALL_SLEEVE.y + 0.6} stroke="#8d9199" strokeWidth={0.6} />
          <SvgText x={WALL_SLEEVE.labelX} y={WALL_SLEEVE.labelY} textAnchor="end" fontFamily={fonts.oswaldSemiBold} fontSize={WALL_SLEEVE.labelU} letterSpacing={0.6} fill="#b9bdc6">
            FIRESTOPPED SLEEVE
          </SvgText>
        </ZoneIn>
        <ZoneIn delay={250} reduce={m.reduce}>
          {/* the ramp's lid, over the run in its channel */}
          <Rect x={132} y={223.4} width={36} height={1.8} rx={0.6} fill="#e3b73a" />
        </ZoneIn>
        <RunIn d="M0 25 H236 C250 25 252 40 252 60" len={260} color={CI_CLASS_TINTS.network} delay={280} run={assembled} />
        <RunIn d="M252 60 v40 l24 4" len={70} color={CI_CLASS_TINTS.network} delay={380} run={assembled} />
        <RunIn d="M352 228 v-140 l-14 -4" len={160} color={CI_CLASS_TINTS.power} delay={360} run={assembled} />
        {/* defect markers */}
        {defects.map((d, i) => {
          const st = states[d.id];
          return (
            <DefectMarker
              key={d.id}
              cx={(d.x / 100) * 360}
              cy={(d.y / 100) * 240}
              n={i + 1}
              found={!!st?.found}
              corrected={!!st?.corrected}
              delay={430 + Math.min(i, 8) * 28}
              phase={(i % 5) * 320}
              reduce={m.reduce}
              loops={m.loops}
            />
          );
        })}
        <SignOffSweep run={passed} reduce={m.reduce} />
      </Svg>
      {/* tap overlays (44 pt; SH-49, owner 2026-11-15: "build waves 1 thru 3"):
          two close markers used to share overlapping squares, and the one
          drawn last took both taps. splitTapRects cuts neighbours at their
          midline, so every marker can be hit. */}
      {splitTapRects(defects.map((d) => ({ x: (d.x / 100) * w, y: (d.y / 100) * h }))).map((r, i) => {
        const d = defects[i];
        return (
          <Pressable
            key={d.id}
            onPress={() => onTap(d.id)}
            style={{ position: 'absolute', left: r.left, top: r.top, width: r.width, height: r.height }}
            accessibilityRole="button"
            accessibilityLabel={`Finding ${i + 1}${states[d.id]?.found ? ', opened' : ''}`}
          />
        );
      })}
    </View>
  );
}

export function InspectScene({ width, completed, onComplete, onDims, openSources, clearedUnits }: CiModuleProps) {
  const seedRef = useRef(Date.now());
  const [attemptSeed, setAttemptSeed] = useState(seedRef.current);
  const defects = useMemo(() => drawAttempt(attemptSeed), [attemptSeed]);
  const [states, setStates] = useState<Record<string, DefectState>>({});
  // Visible wrong-correction feedback (design pass 2026-08-31): a miss used to
  // fire ONLY an accessibility announcement — for sighted users the tap was
  // completely dead. NEW COPY — owner review.
  const [missNote, setMissNote] = useState<string | null>(null);
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => setMissNote(null), [active]);
  const [listOpen, setListOpen] = useState(false);
  // Resume (learning pass 2026-08-31): quitting mid-quiz used to restart the
  // whole 17-defect walk even though inspect_pass was already recorded.
  const [phase, setPhase] = useState<'inspect' | 'quiz' | 'done'>(
    completed ? 'done' : clearedUnits?.has(CI_INSPECT_PASS_UNIT) ? 'quiz' : 'inspect',
  );
  const [passDims, setPassDims] = useState<CiDimScores>({});
  const quizSolvedRef = useRef(0);
  const [quizSolved, setQuizSolved] = useState(0);
  const firedRef = useRef(completed);

  const quiz = useMemo(() => {
    const r = makeRng(attemptSeed + 7);
    const bank = [...CI_QUIZ_BANK];
    for (let i = bank.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [bank[i], bank[j]] = [bank[j], bank[i]];
    }
    return bank.slice(0, CI_QUIZ_DRAW);
  }, [attemptSeed]);

  const processedCount = defects.filter((d) => states[d.id]?.corrected).length;
  const required = Math.ceil(defects.length * 0.8);
  const activeDefect = active ? defects.find((d) => d.id === active) : null;
  const activeMistake = activeDefect ? mistakeById(activeDefect.mistakeId)! : null;
  const activeState = active ? states[active] : undefined;
  // The finding as the inspector actually sees it (absent until delivered).
  const activeArt = activeMistake ? CI_DEFECT_ART[activeMistake.id] : undefined;

  const openDefect = (id: string) => {
    setActive(id);
    setStates((s) => ({ ...s, [id]: { ...(s[id] ?? { found: false }), found: true } }));
  };

  const classify = (cat: CiMistakeCategory) => {
    if (!active || !activeMistake) return;
    const right = cat === activeMistake.category;
    setStates((s) => ({ ...s, [active]: { ...(s[active] ?? { found: true }), found: true, category: cat, categorizedRight: right } }));
    AccessibilityInfo.announceForAccessibility(right ? `Classified: ${CI_CATEGORY_META[cat].label}. Correct.` : `Recorded as ${CI_CATEGORY_META[cat].label} — the inspector's log says ${CI_CATEGORY_META[activeMistake.category].label}.`);
  };

  const corrections = useMemo(() => {
    if (!activeDefect || !activeMistake) return [];
    const r = makeRng(attemptSeed + activeDefect.x * 31 + activeDefect.y * 7);
    const others = CI_INSPECTION_POOL.filter((p) => p.mistakeId !== activeDefect.mistakeId);
    const decoys: string[] = [];
    while (decoys.length < 2 && others.length) {
      const pick = mistakeById(others[Math.floor(r() * others.length)].mistakeId)!.correction;
      if (pick !== activeMistake.correction && !decoys.includes(pick)) decoys.push(pick);
    }
    const opts = [activeMistake.correction, ...decoys];
    // seeded scramble
    for (let i = opts.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [opts[i], opts[j]] = [opts[j], opts[i]];
    }
    return opts;
  }, [activeDefect, activeMistake, attemptSeed]);

  const correct = (text: string) => {
    if (!active || !activeMistake) return;
    const right = text === activeMistake.correction;
    if (!right) {
      setMissNote('✕ That correction doesn\u2019t fix this finding. Read the note above the choices and try again.');
      AccessibilityInfo.announceForAccessibility('That correction doesn\'t fix this finding. Read the note above the choices and try again.');
      return;
    }
    setMissNote(null);
    setStates((s) => ({ ...s, [active]: { ...(s[active] ?? { found: true }), found: true, corrected: true } }));
    AccessibilityInfo.announceForAccessibility('Correction recorded.');
  };

  const finishInspection = () => {
    const results = defects.map((d) => {
      const st = states[d.id];
      const m = mistakeById(d.mistakeId)!;
      return {
        dim: CAT_DIM[m.category],
        severity: m.severity,
        found: !!st?.corrected,
        categorizedRight: !!st?.categorizedRight,
      };
    });
    const dims = inspectionDimScores(results);
    setPassDims(dims);
    // H-2b (2026-09-18): report the inspection's scores NOW, not only at
    // onComplete. `passDims` is component state, so leaving the lab between
    // the inspection and the knowledge check used to discard it entirely and
    // the capstone scored nothing. NOT idempotent (bug hunt 2026-09-29):
    // mergeDims AVERAGES into the running profile, so merging the same dims a
    // second time at onComplete pulled every dimension further toward this
    // pass. onQuizSolved therefore completes WITHOUT dims when onDims is wired.
    onDims?.(dims);
    markLabUnit(LAB_KEY, CI_INSPECT_PASS_UNIT);
    announceComplete('Inspection passed. Knowledge check unlocked.');
    setPhase('quiz');
  };

  const onQuizSolved = () => {
    quizSolvedRef.current += 1;
    setQuizSolved(quizSolvedRef.current);
    if (quizSolvedRef.current < quiz.length) return;
    // Credit fires once; the phase flip does not (bug hunt 2026-09-29): after
    // NEW INSPECTION ATTEMPT ↻ firedRef stays true, and with setPhase inside
    // the guard the retry sat on KNOWLEDGE CHECK 5 / 5 forever.
    if (!firedRef.current) {
      firedRef.current = true;
      markLabUnit(LAB_KEY, CI_FINAL_CHECK_UNIT);
      announceComplete('Knowledge check complete. Lab complete.');
      // The dims already went in through onDims at sign-off (see above).
      onComplete(onDims ? undefined : passDims);
    }
    setPhase('done');
  };

  /* Docked under the drawing in full screen (owner 2026-09-25): the progress
     counter and the finding a tapped marker just opened. Classifying and
     correcting stay on the page, where the photograph of the defect lives. */
  const inspectDock = (
    <View style={{ gap: 8, paddingHorizontal: 12 }}>
      <FindCounter found={processedCount} required={required} total={defects.length} />
      {activeDefect ? (
        <View style={{ gap: 2 }}>
          <Text style={styles.workHead}>
            FINDING {defects.indexOf(activeDefect) + 1} · {ZONE_NAMES[activeDefect.zone]}
          </Text>
          <Text style={styles.workLabel} numberOfLines={2}>{activeDefect.label}</Text>
        </View>
      ) : null}
    </View>
  );

  return (
    <View style={{ gap: 14 }}>
      {phase === 'inspect' ? (
        <>
          <CiSection title={`WALK THE FACILITY — ${defects.length} FINDINGS TO CORRECT`}>
            <Text style={styles.lead}>
              Tap a numbered marker (or open the FINDINGS LIST), classify what kind of problem it is, then choose the
              correction. You pass when {required} of the {defects.length} findings are corrected. Each attempt gives you a different set.
            </Text>
            {width > 40 ? (
              <ExpandableFigure
                width={width}
                aspect={360 / 240}
                title="FACILITY WALK"
                badge="Training visualization — numbered markers are the findings; tap one to open it."
                render={(w) => <FacilityScene w={w} defects={defects} states={states} onTap={openDefect} passed={processedCount >= required} />}
                controls={inspectDock}
              />
            ) : null}
            <FindCounter found={processedCount} required={required} total={defects.length} />
            <Pressable onPress={() => setListOpen((o) => !o)} accessibilityRole="button" accessibilityState={{ expanded: listOpen }} aria-expanded={listOpen} accessibilityLabel="Findings list. Use it instead of tapping the drawing.">
              <Text style={styles.listToggle}>{listOpen ? '▾ FINDINGS LIST' : '▸ FINDINGS LIST (instead of tapping the drawing)'}</Text>
            </Pressable>
            {listOpen
              ? defects.map((d, i) => {
                  const st = states[d.id];
                  return (
                    <Stagger key={d.id} index={Math.min(i, 6)}>
                      <Pressable
                        style={[styles.listRow, st?.corrected && styles.listRowDone]}
                        onPress={() => openDefect(d.id)}
                        accessibilityRole="button"
                        accessibilityLabel={`Finding ${i + 1}, ${ZONE_NAMES[d.zone]}: ${d.label}${st?.corrected ? '. Corrected.' : ''}`}
                      >
                        <Text style={[styles.listText, st?.corrected && { color: colors.green }]}>
                          {st?.corrected ? '✓' : `${i + 1}.`} [{ZONE_NAMES[d.zone]}] {d.label}
                        </Text>
                      </Pressable>
                    </Stagger>
                  );
                })
              : null}
          </CiSection>

          {activeDefect && activeMistake ? (
            <Appear key={activeDefect.id} style={styles.workCard}>
              <Text style={styles.workHead}>
                FINDING {defects.indexOf(activeDefect) + 1} · {ZONE_NAMES[activeDefect.zone]}
              </Text>
              <Text style={styles.workLabel}>{activeDefect.label}</Text>
              {/* REVEAL (owner 2026-09-25): the marker on the drawing is a
                  number; opening it reveals the photograph of the defect as
                  found. It stays up through CLASSIFY and CORRECT so the
                  learner judges the real thing, not the label. */}
              {activeArt ? (
                <LabPhoto
                  source={activeArt}
                  aspect={CI_DEFECT_ART_ASPECT}
                  label={`${activeMistake.name}: ${activeDefect.label}`}
                  caption="AS FOUND ON THE WALK"
                />
              ) : null}
              {!activeState?.category ? (
                <>
                  <Text style={styles.workStep}>1 · CLASSIFY — what kind of problem is this?</Text>
                  <View style={styles.catGrid}>
                    {(Object.keys(CI_CATEGORY_META) as CiMistakeCategory[]).map((c, ci) => (
                      <Stagger key={c} index={ci} from={6}>
                        <Pressable
                          style={styles.catBtn}
                          onPress={() => classify(c)}
                          accessibilityRole="button"
                          accessibilityLabel={CI_CATEGORY_META[c].label}
                        >
                          <Text style={styles.catText}>
                            {CI_CATEGORY_META[c].icon} {CI_CATEGORY_META[c].label}
                          </Text>
                        </Pressable>
                      </Stagger>
                    ))}
                  </View>
                </>
              ) : !activeState.corrected ? (
                <>
                  <Text style={[styles.workVerdict, { color: activeState.categorizedRight ? colors.green : colors.amberLabel }]}>
                    {activeState.categorizedRight
                      ? `✓ ${CI_CATEGORY_META[activeMistake.category].label}`
                      : `Logged under ${CI_CATEGORY_META[activeMistake.category].label} (you said ${activeState.category ? CI_CATEGORY_META[activeState.category].label : ''})`}
                    {'  ·  '}
                    {activeMistake.shortFeedback}
                  </Text>
                  <Text style={styles.workStep}>2 · CORRECT — what fixes it?</Text>
                  <View style={{ gap: 8 }}>
                    {corrections.map((c, cx) => (
                      <Stagger key={c} index={cx} from={6}>
                        <Pressable style={styles.corrBtn} onPress={() => correct(c)} accessibilityRole="button" accessibilityLabel={c}>
                          <Text style={styles.corrText}>{c}</Text>
                        </Pressable>
                      </Stagger>
                    ))}
                    {missNote ? <Text style={styles.missNote}>{missNote}</Text> : null}
                  </View>
                </>
              ) : (
                <Appear>
                  <RuleFeedback ruleId={activeMistake.ruleId} verdict="good" short={`Corrected — ${activeMistake.correction}`} openSources={openSources} />
                </Appear>
              )}
            </Appear>
          ) : null}

          {processedCount >= required ? (
            <Reveal delay={CI_MOTION.quick}>
              <Pressable style={styles.passBtn} onPress={finishInspection} accessibilityRole="button" accessibilityLabel="Sign off the inspection">
                <Text style={styles.passText}>SIGN OFF THE INSPECTION ✓</Text>
              </Pressable>
            </Reveal>
          ) : null}
        </>
      ) : null}

      {phase === 'quiz' ? (
        <Appear>
        <CiSection title={`KNOWLEDGE CHECK — ${quizSolved} / ${quiz.length}`}>
          <Text style={styles.lead}>
            Each question asks you to judge a real job situation. The wrong options are mistakes technicians really make. Solve all {quiz.length} to
            complete the lab.
          </Text>
          {quiz.map((q, qi) => (
            <Stagger key={q.id} index={Math.min(qi, 5)}>
              <CheckQuestion spec={q} onSolved={onQuizSolved} />
            </Stagger>
          ))}
        </CiSection>
        </Appear>
      ) : null}

      {phase === 'done' ? (
        <Reveal style={styles.doneCard}>
          <Text style={styles.doneHead}>FINAL INSPECTION COMPLETE</Text>
          <Text style={styles.lead}>
            Inspection signed off and knowledge check passed. Press NEXT for your knowledge profile and the field check, or start another inspection below
            with a different set of defects.
          </Text>
          <Pressable
            style={styles.retryBtn}
            onPress={() => {
              seedRef.current = Date.now();
              setAttemptSeed(seedRef.current);
              setStates({});
              setActive(null);
              setPhase('inspect');
              quizSolvedRef.current = 0;
              setQuizSolved(0);
            }}
            accessibilityRole="button"
            accessibilityLabel="New inspection attempt with a different set of defects"
          >
            <Text style={styles.retryText}>NEW INSPECTION ATTEMPT ↻</Text>
          </Pressable>
        </Reveal>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  lead: { fontFamily: fonts.barlowRegular, fontSize: 13.5, lineHeight: 19, color: colors.textSecondary },
  listToggle: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1, color: colors.amber },
  listRow: { borderRadius: 8, borderWidth: 1, borderColor: '#26262c', backgroundColor: '#131316', paddingVertical: 10, paddingHorizontal: 11 },
  listRowDone: { borderColor: 'rgba(55,224,95,.35)' },
  listText: { fontFamily: fonts.barlowMedium, fontSize: 12.5, lineHeight: 17, color: colors.textSecondary },
  workCard: { gap: 9, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,198,77,.5)', backgroundColor: '#151310', padding: 13 },
  workHead: { fontFamily: fonts.oswaldSemiBold, fontSize: 10.5, letterSpacing: 1.5, color: colors.amberLabel },
  workLabel: { fontFamily: fonts.barlowMedium, fontSize: 14.5, lineHeight: 20, color: colors.textPrimary },
  workStep: { fontFamily: fonts.oswaldSemiBold, fontSize: 11.5, letterSpacing: 1.2, color: colors.amber },
  workVerdict: { fontFamily: fonts.barlowMedium, fontSize: 12.5, lineHeight: 18 },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catBtn: { borderRadius: 8, borderWidth: 1, borderColor: '#33333c', backgroundColor: '#1a1a1f', paddingVertical: 10, paddingHorizontal: 11, minHeight: 44, justifyContent: 'center' },
  catText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 0.6, color: colors.textSecondary },
  corrBtn: { borderRadius: 8, borderWidth: 1, borderColor: '#2c2c33', backgroundColor: '#131316', paddingVertical: 11, paddingHorizontal: 12, minHeight: 44, justifyContent: 'center' },
  corrText: { fontFamily: fonts.barlowMedium, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  missNote: { fontFamily: fonts.barlowMedium, fontSize: 12.5, color: '#ff9b8f' },
  passBtn: { alignItems: 'center', borderRadius: 10, backgroundColor: colors.green, paddingVertical: 13 },
  passText: { fontFamily: fonts.oswaldSemiBold, fontSize: 13.5, letterSpacing: 1.2, color: '#0a1a0f' },
  doneCard: { gap: 10, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(55,224,95,.4)', backgroundColor: '#0d1a11', padding: 14 },
  doneHead: { fontFamily: fonts.oswaldSemiBold, fontSize: 14, letterSpacing: 1.4, color: colors.green },
  retryBtn: { alignSelf: 'flex-start', borderRadius: 8, borderWidth: 1, borderColor: '#2c2c33', backgroundColor: '#17171c', paddingHorizontal: 14, paddingVertical: 9 },
  retryText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1, color: colors.amber },
});
