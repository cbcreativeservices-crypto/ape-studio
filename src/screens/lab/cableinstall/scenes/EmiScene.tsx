/**
 * STAGE 10 — Power, Signal & Interference (spec §33). NO folklore.
 *
 * (a) THE CONCEPT FIELD — a cross-section with a movable signal cable
 * (DragSlider DISTANCE + accessible CLOSER/FARTHER steps + balanced toggle)
 * near a selectable noisy neighbor (AC feeder, transformer, motor, dimmer
 * rack, network cable). The glow is labeled a CONCEPTUAL VISUALIZATION —
 * never measured values, never fake dB numbers: the exposure indicator is a
 * qualitative LOW / MODERATE / HIGH derived from source + distance +
 * balancing. The real levers (level, balancing, shielding, current, distance,
 * geometry, grounding) are taught explicitly via the rule library
 * ('emi-no-universal-distance', 'emi-balanced-helps').
 *
 * (b) THE CROSSING — power route × signal route: the four CI_EMI_CHOICES as
 * preview cards; each pick reveals its rule verdict, and "cross near
 * perpendicular" is explicitly classified as engineering/professional
 * practice, not a universal code clause.
 *
 * Completion: field explored (distance moved + balance toggled) AND a sound
 * crossing choice made → onComplete({ signal, routing }), once.
 *
 * ── MOTION (owner 2026-08-24) ──────────────────────────────────────────────
 * The field is LIVE: the conceptual coupling region breathes slowly — the one
 * sanctioned perpetual loop in this lab, and it is labeled conceptual in the
 * drawing itself. Everything else rests. The signal cable chases the slider on
 * a spring; the exposure band cross-fades LOW→MODERATE→HIGH instead of
 * snapping; the field riding on the cable ramps with distance (opacity +
 * weight, never a number). Flipping to balanced SPLITS the single conductor
 * into a pair on a spring and the exposure re-settles with it. Each crossing
 * preview animates on selection: the parallel run couples along its whole
 * shared length; the perpendicular crossing gets one pulse that dies at once.
 * Primitive props only — group movement rides a MovingLayer, per motion.tsx.
 *
 * Accessibility: chips/cards are labeled buttons ≥44dp; the slider has
 * button-step equivalents; exposure changes are announced; verdicts are
 * glyph + words + color, never color alone. Reduced motion collapses every
 * duration to 0 and stops the breathing — identical end state.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, G, Line, Path, RadialGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';
import type { SharedValue } from 'react-native-reanimated';
import { colors, fonts } from '../../../../theme/tokens';
import { OptionChip } from '../../cable/lessons/bits';
import { DragSlider } from '../../foundations/bits';
import { CiSection, RuleFeedback, announceComplete } from '../bits';
import { ExpandableFigure } from '../../kit/ExpandableFigure';
import { Callout, JacketPath, shade, useUid, SVG_A11Y } from '../svgArt';
import { CableSection } from './knowArt';
import { CI_CLASS_TINTS } from '../data/cableTypes';
import { CI_EMI_CHOICES } from '../data/scenarios';
import {
  ACircle,
  AG,
  ALine,
  Animated,
  Appear,
  CI_EASE,
  CI_MOTION,
  MovingLayer,
  Stagger,
  cancelAnimation,
  useAnimatedProps,
  useAnimatedStyle,
  useCiMotion,
  useDerivedValue,
  usePulse,
  useSharedValue,
  useTween,
  withDelay,
  withSpring,
  withTiming,
} from '../motion';
import type { CiModuleProps } from '../registry';

/* ── the neighbors (qualitative noisiness only — no numbers anywhere) ───── */
type EmiSource = { id: string; label: string; noise: number; tint: string; role: string };

const EMI_SOURCES: EmiSource[] = [
  { id: 'feeder', label: 'AC FEEDER', noise: 0.8, tint: '#ff5a48', role: 'High-current supply run' },
  { id: 'xfmr', label: 'TRANSFORMER', noise: 0.85, tint: '#ff5a48', role: 'Stray magnetic field at the core' },
  { id: 'motor', label: 'MOTOR', noise: 0.8, tint: '#ff5a48', role: 'Electrical noise across a wide range of frequencies' },
  { id: 'dimmer', label: 'DIMMER RACK', noise: 1, tint: '#ff5a48', role: 'Dims lights by chopping up the AC wave, which makes a lot of electrical noise' },
  { id: 'network', label: 'NETWORK CABLE', noise: 0.3, tint: CI_CLASS_TINTS.network, role: 'Low-level balanced data — a quiet neighbor' },
];

/* ── the seven real levers (rule 'emi-no-universal-distance') ───────────── */
const EMI_LEVERS: { name: string; blurb: string }[] = [
  { name: 'LEVEL', blurb: 'How strong the noise source is — and how small your signal is.' },
  { name: 'BALANCING', blurb: 'Balanced interconnects reject noise that couples EQUALLY onto both conductors.' },
  { name: 'SHIELDING', blurb: 'A correctly terminated shield blocks ELECTRIC-field pickup. Low-frequency MAGNETIC hum (feeders, transformers) passes through it: twisting and distance reduce that.' },
  { name: 'CURRENT', blurb: 'More current in the neighbor, more magnetic field around it.' },
  { name: 'DISTANCE', blurb: 'Exposure falls fast as separation grows.' },
  { name: 'GEOMETRY', blurb: 'Long side-by-side runs pick up a lot of noise. Crossings near a right angle pick up very little.' },
  { name: 'GROUNDING', blurb: 'How gear is bonded (its metal parts joined together electrically) and how shields are connected affect how much noise you hear.' },
];

type ExposureBand = { word: 'LOW' | 'MODERATE' | 'HIGH'; tint: string };

/** Qualitative coupling weight — drives ARTWORK ONLY. Never displayed. */
function couplingFor(src: EmiSource, dist: number, balanced: boolean) {
  const raw = src.noise * (1 - 0.85 * dist);
  return balanced ? raw * 0.4 : raw;
}

function exposureFor(src: EmiSource, dist: number, balanced: boolean): ExposureBand {
  const coupled = couplingFor(src, dist, balanced);
  if (coupled < 0.22) return { word: 'LOW', tint: colors.green };
  if (coupled < 0.5) return { word: 'MODERATE', tint: colors.amber };
  return { word: 'HIGH', tint: '#ff9b8f' };
}

const BAND_TINTS = [colors.green, colors.amber, '#ff9b8f'] as const;
const bandIndex = (w: ExposureBand['word']) => (w === 'LOW' ? 0 : w === 'MODERATE' ? 1 : 2);

const distWord = (d: number) => (d < 0.33 ? 'CLOSE' : d < 0.66 ? 'MID' : 'FAR');

/* ── motion helpers local to this scene ─────────────────────────────────── */
/**
 * A value that CHASES its target on a spring — for direct manipulation, where
 * `useSettle`'s heavier spring would lag behind the finger.
 * (Written locally because useSettle's `spring` param is typed to one config.)
 */
function useChase(target: number, damping = 18, stiffness = 220, mass = 0.6) {
  const m = useCiMotion();
  const v = useSharedValue(target);
  useEffect(() => {
    if (m.reduce) {
      v.value = target;
      return;
    }
    v.value = withSpring(target, { damping, stiffness, mass });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, damping, stiffness, mass, m.reduce]);
  return v;
}

/**
 * A one-shot 0→1 that restarts whenever `nonce` changes, and sits at its END
 * STATE (1) before anything is selected. Nothing here loops.
 */
function useShot(nonce: number, duration: number, delay = 0) {
  const m = useCiMotion();
  const p = useSharedValue(1);
  useEffect(() => {
    cancelAnimation(p);
    if (nonce === 0 || m.reduce) {
      p.value = 1;
      return;
    }
    p.value = 0;
    p.value = withDelay(delay, withTiming(1, { duration, easing: CI_EASE.out }));
    return () => cancelAnimation(p);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nonce, duration, delay, m.reduce]);
  return p;
}

/**
 * A FINITE run of marching-dash cycles — sustained coupling that still comes to
 * rest, landing exactly on a period boundary so the dash never snaps.
 */
function useCycles(nonce: number, cycles: number, period: number) {
  const m = useCiMotion();
  const c = useSharedValue(cycles);
  useEffect(() => {
    cancelAnimation(c);
    if (nonce === 0 || m.reduce || !m.loops) {
      // rest / reduced motion → sit on the END state: flow stopped, ticks lit
      c.value = cycles;
      return;
    }
    c.value = 0;
    c.value = withTiming(cycles, { duration: period * cycles, easing: CI_EASE.linear });
    return () => cancelAnimation(c);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nonce, cycles, period, m.reduce, m.loops]);
  return c;
}

/** Fades a swapped-in SVG group (keyed by the caller) rather than cutting. */
function IconFade({ children }: { children: ReactNode }) {
  const m = useCiMotion();
  const t = useSharedValue(m.reduce ? 1 : 0);
  useEffect(() => {
    cancelAnimation(t);
    if (m.reduce) {
      t.value = 1;
      return;
    }
    t.value = 0;
    t.value = withTiming(1, { duration: CI_MOTION.base, easing: CI_EASE.out });
    return () => cancelAnimation(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m.reduce]);
  const animatedProps = useAnimatedProps(() => ({ opacity: t.value }));
  return (
    <AG opacity={m.reduce ? 1 : 0} animatedProps={animatedProps}>
      {children}
    </AG>
  );
}

/**
 * The exposure readout re-asserts itself when the band changes — it lifts from
 * dim to full rather than blinking, so the live value is never unreadable
 * mid-drag. (Keyed by the caller on the word itself.)
 */
function BandWord({ word, tint }: { word: string; tint: string }) {
  const m = useCiMotion();
  const t = useSharedValue(m.reduce ? 1 : 0);
  useEffect(() => {
    cancelAnimation(t);
    if (m.reduce) {
      t.value = 1;
      return;
    }
    t.value = 0;
    t.value = withTiming(1, { duration: CI_MOTION.base, easing: CI_EASE.out });
    return () => cancelAnimation(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m.reduce]);
  const style = useAnimatedStyle(() => ({ opacity: 0.45 + 0.55 * t.value }));
  return (
    <Animated.View style={style}>
      <Text style={[s.exposureWord, { color: tint }]}>{word}</Text>
    </Animated.View>
  );
}

/* ── the concept-field cross-section ────────────────────────────────────── */
/** The cable rides at this x when DISTANCE is 0; the layer translates from here. */
const SIG_X0 = 132;
const SIG_SPAN = 196;

function FieldArt({ w, src, dist, balanced, band }: { w: number; src: EmiSource; dist: number; balanced: boolean; band: ExposureBand }) {
  const h = Math.round(w * (150 / 360));
  const scale = w / 360;
  const sig = CI_CLASS_TINTS.analog;

  /* the cable chases the slider; the layer carries the whole cross-section */
  const cxV = useChase(SIG_X0 + dist * SIG_SPAN);
  const txPx = useDerivedValue(() => (cxV.value - SIG_X0) * scale);
  const tyPx = useSharedValue(0);

  /* the field is LIVE — the one sanctioned loop, and labeled conceptual */
  const { t: breath } = usePulse({ period: 3200 });
  const glowR = useChase(34 + src.noise * 54, 15, 140, 0.9);

  /* what actually reaches the cable — artwork weight only, never a number */
  const intensity = useChase(couplingFor(src, dist, balanced), 16, 150, 0.8);
  /* LOW → MODERATE → HIGH cross-fade (monotonic: never flashes a wrong band) */
  const bandT = useTween(bandIndex(band.word), CI_MOTION.base);
  /* the conductors re-form on a spring when the interconnect flips */
  const split = useChase(balanced ? 4 : 0, 14, 160, 0.9);

  const glowProps = useAnimatedProps(() => ({
    r: glowR.value * (1 + 0.06 * breath.value),
    opacity: 0.86 + 0.14 * breath.value,
  }));
  const glowRingProps = useAnimatedProps(() => ({
    r: glowR.value * (1 + 0.06 * breath.value),
    opacity: 0.42 + 0.22 * breath.value,
  }));
  const guideProps = useAnimatedProps(() => ({ x2: cxV.value - 21 }));

  const sheathProps = useAnimatedProps(() => ({
    r: 23.5 + 3.5 * intensity.value,
    opacity: 0.1 + 0.6 * intensity.value,
    strokeWidth: 1.2 + 3.6 * intensity.value,
  }));
  const lowProps = useAnimatedProps(() => ({ opacity: Math.max(0, 1 - Math.abs(bandT.value - 0)) }));
  const modProps = useAnimatedProps(() => ({ opacity: Math.max(0, 1 - Math.abs(bandT.value - 1)) }));
  const highProps = useAnimatedProps(() => ({ opacity: Math.max(0, 1 - Math.abs(bandT.value - 2)) }));

  const condA = useAnimatedProps(() => ({ cx: SIG_X0 - split.value, r: 2.6 - 0.05 * split.value }));
  const condB = useAnimatedProps(() => ({ cx: SIG_X0 + split.value, r: 2.6 - 0.05 * split.value }));
  /* the conductors' insulation rides the same spring */
  const insA = useAnimatedProps(() => ({ cx: SIG_X0 - split.value, r: 4.2 - 0.1 * split.value }));
  const insB = useAnimatedProps(() => ({ cx: SIG_X0 + split.value, r: 4.2 - 0.1 * split.value }));
  const uid = useUid();

  return (
    <View style={{ width: w, height: h }}>
      <Svg {...SVG_A11Y}
        width={w}
        height={h}
        viewBox="0 0 360 150"
        accessibilityLabel={`Cross-section, conceptual visualization: ${src.label} at left with a conceptual coupling-risk field, signal cable at ${distWord(dist)} spacing, ${balanced ? 'balanced' : 'unbalanced'} interconnect. Exposure ${band.word}. Not measured values.`}
      >
        <Defs>
          <RadialGradient id={`${uid}g`} cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor={src.tint} stopOpacity={0.4} />
            <Stop offset="55%" stopColor={src.tint} stopOpacity={0.16} />
            <Stop offset="100%" stopColor={src.tint} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x={0} y={0} width={360} height={150} rx={10} fill="#0c0c10" />
        {/* conceptual coupling-risk field — breathing, because it is live */}
        <ACircle cx={64} cy={70} r={34 + src.noise * 54} fill={`url(#${uid}g)`} animatedProps={glowProps} />
        <ACircle
          cx={64}
          cy={70}
          r={34 + src.noise * 54}
          fill="none"
          stroke={src.tint}
          strokeWidth={0.8}
          strokeDasharray="3,5"
          opacity={0.55}
          animatedProps={glowRingProps}
        />
        {/* the source */}
        <IconFade key={src.id}>
          <SourceIcon id={src.id} tint={src.tint} />
        </IconFade>
        {/* the source's ROLE line moved out of the drawing into the caption
            below it (legibility pass 2026-09-25: it printed at 6.5 units) */}
        <Callout x={64} y={127} text={src.label} size={10.5} color="#b9bdc6" bg={null} />
        {/* distance guide — stretches with the cable */}
        <ALine
          x1={80}
          y1={70}
          x2={SIG_X0 + dist * SIG_SPAN - 21}
          y2={70}
          stroke="#6f7378"
          strokeWidth={1}
          strokeDasharray="4,4"
          animatedProps={guideProps}
        />
        {/* honesty label — required, in the drawing itself */}
        <Callout x={180} y={146} text="CONCEPTUAL VISUALIZATION — NOT MEASURED VALUES" size={10} color="#8d9199" bg={null} />
      </Svg>

      {/* the cable itself moves as a GROUP — the only bulletproof way (motion.tsx) */}
      <View
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <MovingLayer x={txPx} y={tyPx}>
          <Svg accessibilityElementsHidden importantForAccessibility="no-hide-descendants" width={w} height={h} viewBox="0 0 360 150">
            {/* how much field is riding on the cable right now */}
            <ACircle
              cx={SIG_X0}
              cy={70}
              r={23.5}
              fill="none"
              stroke={src.tint}
              strokeWidth={1.2}
              strokeDasharray="2,4"
              opacity={0.1}
              animatedProps={sheathProps}
            />
            {/* exposure band — three rings cross-fading, never a snap */}
            <ACircle cx={SIG_X0} cy={70} r={19} fill="none" stroke={BAND_TINTS[0]} strokeWidth={2.4} opacity={0} animatedProps={lowProps} />
            <ACircle cx={SIG_X0} cy={70} r={19} fill="none" stroke={BAND_TINTS[1]} strokeWidth={2.4} opacity={0} animatedProps={modProps} />
            <ACircle cx={SIG_X0} cy={70} r={19} fill="none" stroke={BAND_TINTS[2]} strokeWidth={2.4} opacity={0} animatedProps={highProps} />
            {/* a cut cable: jacket wall, braided shield, the conductor(s) */}
            <Circle cx={SIG_X0 + 0.8} cy={71.4} r={13.4} fill="rgba(0,0,0,0.5)" />
            <Circle cx={SIG_X0} cy={70} r={13} fill={shade(sig, 0.4)} stroke={shade(sig, 0.72)} strokeWidth={0.8} />
            <Circle cx={SIG_X0} cy={70} r={12.2} fill="none" stroke={sig} strokeWidth={0.7} opacity={0.5} />
            <Circle cx={SIG_X0} cy={70} r={9.6} fill="#0b0b0d" />
            <Circle cx={SIG_X0} cy={70} r={8.8} fill="none" stroke="#c9824a" strokeWidth={1.6} strokeDasharray="0.9 0.7" />
            {/* one conductor splits into a balanced pair, and merges back */}
            <ACircle cx={SIG_X0} cy={70} r={4.2} fill="#e9e9e4" stroke="#5a5d64" strokeWidth={0.4} animatedProps={insA} />
            <ACircle cx={SIG_X0} cy={70} r={4.2} fill="#c83b32" stroke="#5a5d64" strokeWidth={0.4} animatedProps={insB} />
            <ACircle cx={SIG_X0} cy={70} r={2.6} fill="#d38a50" animatedProps={condA} />
            <ACircle cx={SIG_X0} cy={70} r={2.6} fill="#d38a50" animatedProps={condB} />
            <Callout x={SIG_X0} y={103} text="SIGNAL CABLE" size={10.5} color="#b9bdc6" bg={null} />
            <Callout x={SIG_X0} y={114} text={balanced ? 'BALANCED' : 'UNBALANCED'} size={10} color="#8d9199" bg={null} />
            <Callout x={SIG_X0} y={125} text="+ SHIELD" size={10} color="#8d9199" bg={null} />
          </Svg>
        </MovingLayer>
      </View>
    </View>
  );
}

function SourceIcon({ id, tint }: { id: string; tint: string }) {
  if (id === 'xfmr') {
    // a power transformer from the side: laminated E-I core, two copper coils
    return (
      <G>
        <Rect x={44} y={52} width={40} height={36} rx={1.2} fill="#3a3c42" stroke="#101114" strokeWidth={0.6} />
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
          <Line key={i} x1={44.5} y1={54 + i * 3.2} x2={83.5} y2={54 + i * 3.2} stroke="#2a2c31" strokeWidth={0.5} />
        ))}
        <Rect x={50} y={58} width={11} height={24} rx={2} fill="#b8733e" stroke="#5a3016" strokeWidth={0.5} />
        <Rect x={67} y={58} width={11} height={24} rx={2} fill="#b8733e" stroke="#5a3016" strokeWidth={0.5} />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <G key={`w${i}`}>
            <Line x1={50.5} y1={60 + i * 2.8} x2={60.5} y2={60 + i * 2.8} stroke="#7a4420" strokeWidth={0.5} />
            <Line x1={67.5} y1={60 + i * 2.8} x2={77.5} y2={60 + i * 2.8} stroke="#7a4420" strokeWidth={0.5} />
          </G>
        ))}
        <Rect x={44} y={50} width={40} height={3} fill="#50545b" />
        <Rect x={44} y={87} width={40} height={3} fill="#50545b" />
        <Circle cx={64} cy={70} r={1} fill={tint} opacity={0.01} />
      </G>
    );
  }
  if (id === 'motor') {
    // an induction motor end-on: finned frame, shaft, terminal box
    return (
      <G>
        {Array.from({ length: 16 }, (_, i) => {
          const a = (i / 16) * Math.PI * 2;
          return <Line key={i} x1={62 + Math.cos(a) * 14} y1={70 + Math.sin(a) * 14} x2={62 + Math.cos(a) * 17} y2={70 + Math.sin(a) * 17} stroke="#6d7179" strokeWidth={1.6} />;
        })}
        <Circle cx={62} cy={70} r={14.5} fill="#34363c" stroke="#101114" strokeWidth={0.6} />
        <Circle cx={62} cy={70} r={9} fill="#26282d" stroke="#50545b" strokeWidth={0.6} />
        <Circle cx={62} cy={70} r={3} fill="#9ba1a8" stroke="#3a3d43" strokeWidth={0.5} />
        <Rect x={55} y={50} width={14} height={7} rx={1} fill="#3a3c42" stroke="#101114" strokeWidth={0.5} />
        <Rect x={58} y={86} width={8} height={4} fill="#26282d" />
      </G>
    );
  }
  if (id === 'dimmer') {
    // a dimmer rack front: module faces with breakers and status LEDs
    return (
      <G>
        <Rect x={44} y={44} width={40} height={52} rx={1.2} fill="#26282d" stroke="#101114" strokeWidth={0.6} />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <G key={i}>
            <Rect x={46} y={46 + i * 8.2} width={36} height={7.2} rx={0.6} fill="#34363c" stroke="#1b1c20" strokeWidth={0.4} />
            <Rect x={48} y={48 + i * 8.2} width={5} height={3.4} rx={0.4} fill="#101114" />
            <Rect x={55} y={48 + i * 8.2} width={5} height={3.4} rx={0.4} fill="#101114" />
            <Circle cx={78} cy={49.6 + i * 8.2} r={0.9} fill={i % 2 ? '#37d97b' : '#ffc64d'} />
          </G>
        ))}
      </G>
    );
  }
  if (id === 'network') {
    return <CableSection cls="network" tint={CI_CLASS_TINTS.network} cx={64} cy={70} R={12} fine={false} />;
  }
  // AC feeder: a 3-conductor + ground feeder cable, cut
  return <CableSection cls="power" tint="#ff5a48" cx={64} cy={70} R={15} fine={false} />;
}

/* ── crossing-geometry previews ─────────────────────────────────────────── */
/**
 * Each preview teaches its geometry THROUGH motion when it is selected:
 *   parallel-close  coupling accumulates along the whole shared length, and
 *                   the run keeps flowing after the ticks have lit
 *   separated       the same direction — but the coupling barely arrives
 *   perpendicular   one crossing pulse, dead on the next beat
 *   other-pathway   the signal simply installs somewhere else
 * All of it comes to rest; nothing here loops.
 */
/** One coupling tick between two parallel runs — lights in its turn. */
function CouplingTick({ x, i, cyc }: { x: number; i: number; cyc: SharedValue<number> }) {
  const animatedProps = useAnimatedProps(() => ({
    opacity: Math.max(0, Math.min(1, cyc.value * 1.5 - i * 0.22)) * 0.85,
  }));
  return <ALine x1={x} y1={20.5} x2={x} y2={26.5} stroke="#ff9b8f" strokeWidth={1.6} opacity={0.85} animatedProps={animatedProps} />;
}

/** The same tick across a wide separation: it flickers, then all but vanishes. */
function FarTick({ x, i, shot }: { x: number; i: number; shot: SharedValue<number> }) {
  const animatedProps = useAnimatedProps(() => {
    const d = shot.value - 0.45 - i * 0.08;
    return { opacity: 0.12 + 0.3 * Math.exp(-((d * d) / 0.02)) };
  });
  return <ALine x1={x} y1={23} x2={x} y2={49} stroke="#ff9b8f" strokeWidth={1.4} opacity={0.12} animatedProps={animatedProps} />;
}

/** Envelope for the finite coupling flow: rises, sustains, dies at rest. */
function flowEnvelope(v: number) {
  'worklet';
  return Math.max(0, Math.min(1, Math.min(v * 3, (4 - v) * 1.6)));
}

function CrossPreview({ kind, w, nonce }: { kind: string; w: number; nonce: number }) {
  const h = 64;
  const pow = '#ff5a48';
  const sig = CI_CLASS_TINTS.analog;

  const shot = useShot(nonce, kind === 'perpendicular' ? 360 : 520, kind === 'other-pathway' ? 160 : 0);
  const cyc = useCycles(nonce, 4, 640);

  /* parallel: a finite marching flow on BOTH runs = sustained coupling */
  const flowPow = useAnimatedProps(() => ({ strokeDashoffset: -16 * cyc.value, opacity: flowEnvelope(cyc.value) * 0.9 }));
  const flowSig = useAnimatedProps(() => ({ strokeDashoffset: -16 * cyc.value, opacity: flowEnvelope(cyc.value) * 0.9 }));

  /* the drawn signal run (all kinds but the parallel one) */
  const sepDraw = useAnimatedProps(() => ({ strokeDashoffset: 104 * (1 - shot.value) }));
  const perpDraw = useAnimatedProps(() => ({ strokeDashoffset: 52 * (1 - shot.value) }));
  const trayDraw = useAnimatedProps(() => ({ strokeDashoffset: 96 * (1 - shot.value) }));
  const trayPop = useAnimatedProps(() => ({ opacity: 0.6 + 0.4 * Math.min(1, shot.value * 2) }));
  /* perpendicular: ONE pulse at the crossing, dead immediately after */
  const crossPulse = useAnimatedProps(() => {
    const d = shot.value - 0.3;
    const g = shot.value >= 1 ? 0 : Math.exp(-((d * d) / 0.004));
    return { r: 2.5 + 8 * g, opacity: 0.85 * g };
  });
  const sepArrows = useAnimatedProps(() => ({ opacity: 0.35 + 0.65 * Math.min(1, shot.value * 1.4) }));

  return (
    <Svg accessibilityElementsHidden importantForAccessibility="no-hide-descendants" width={w} height={h} viewBox="0 0 120 64">
      <Rect x={0} y={0} width={120} height={64} rx={7} fill="#0f1013" />
      <JacketPath d="M8 20 H112" color={pow} width={3.4} />
      {kind === 'parallel-close' ? (
        <G>
          <JacketPath d="M8 27 H112" color={sig} width={2.6} />
          {[16, 34, 52, 70, 88, 106].map((x, i) => (
            <CouplingTick key={x} x={x} i={i} cyc={cyc} />
          ))}
          <ALine x1={8} y1={20} x2={112} y2={20} stroke="#ffd0c8" strokeWidth={3.2} strokeDasharray="6,10" opacity={0} animatedProps={flowPow} />
          <ALine x1={8} y1={27} x2={112} y2={27} stroke="#9be8f2" strokeWidth={2.6} strokeDasharray="6,10" opacity={0} animatedProps={flowSig} />
        </G>
      ) : kind === 'separated' ? (
        <G>
          <ALine
            x1={8}
            y1={52}
            x2={112}
            y2={52}
            stroke={sig}
            strokeWidth={2.6}
            strokeDasharray={104}
            strokeDashoffset={0}
            animatedProps={sepDraw}
          />
          <FarTick x={36} i={0} shot={shot} />
          <FarTick x={84} i={1} shot={shot} />
          <AG opacity={1} animatedProps={sepArrows}>
            <Line x1={60} y1={25} x2={60} y2={47} stroke="#6f7378" strokeWidth={1} />
            <Path d="M57 28 l3 -4 l3 4" fill="none" stroke="#6f7378" strokeWidth={1} />
            <Path d="M57 44 l3 4 l3 -4" fill="none" stroke="#6f7378" strokeWidth={1} />
          </AG>
        </G>
      ) : kind === 'perpendicular' ? (
        <G>
          <ALine
            x1={60}
            y1={6}
            x2={60}
            y2={58}
            stroke={sig}
            strokeWidth={2.6}
            strokeDasharray={52}
            strokeDashoffset={0}
            animatedProps={perpDraw}
          />
          <ACircle cx={60} cy={20} r={2.5} fill="none" stroke="#ffd0c8" strokeWidth={1.6} opacity={0} animatedProps={crossPulse} />
        </G>
      ) : (
        <G>
          <AG opacity={1} animatedProps={trayPop}>
            {/* its own pathway: a ladder tray, side-on */}
            <Rect x={8} y={52} width={104} height={4} fill="#9ba1a8" stroke="#3a3d43" strokeWidth={0.4} />
            <Rect x={8} y={40} width={104} height={1.6} fill="#6d737b" />
            {[14, 26, 38, 50, 62, 74, 86, 98, 110].map((x) => (
              <Line key={x} x1={x} y1={41.6} x2={x - 1.4} y2={52} stroke="#5d636b" strokeWidth={0.8} />
            ))}
          </AG>
          <ALine
            x1={12}
            y1={48}
            x2={108}
            y2={48}
            stroke={sig}
            strokeWidth={2.6}
            strokeDasharray={96}
            strokeDashoffset={0}
            animatedProps={trayDraw}
          />
        </G>
      )}
    </Svg>
  );
}

/* ── the scene ──────────────────────────────────────────────────────────── */
export function EmiScene({ width, completed, onComplete, openSources }: CiModuleProps) {
  const [srcId, setSrcId] = useState('feeder');
  const [dist, setDist] = useState(0.5);
  const [balanced, setBalanced] = useState(false);
  const [moved, setMoved] = useState(false);
  const [toggled, setToggled] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [lastPick, setLastPick] = useState<string | null>(null);
  const [nonces, setNonces] = useState<Record<string, number>>({});
  const firedRef = useRef(completed);
  const mountedRef = useRef(false);

  const src = EMI_SOURCES.find((x) => x.id === srcId) ?? EMI_SOURCES[0];
  const band = exposureFor(src, dist, balanced);
  const artW = Math.max(160, width);

  // Announce band changes (skip the mount announcement).
  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    AccessibilityInfo.announceForAccessibility(`Exposure ${band.word.toLowerCase()}.`);
  }, [band.word]);

  const onDist = (v: number) => {
    setDist(v);
    if (Math.abs(v - 0.5) > 0.05) setMoved(true);
  };
  const stepDist = (delta: number) => {
    // Only credit "MOVE DISTANCE" when the value ACTUALLY changed and left the
    // start point (fix 2026-08-28): this set `moved` unconditionally, so
    // tapping ◂ CLOSER while already clamped at 0 ticked off the completion
    // criterion without moving anything. Matches the stricter rule in onDist.
    setDist((d) => {
      const next = Math.max(0, Math.min(1, d + delta));
      if (next !== d && Math.abs(next - 0.5) > 0.05) setMoved(true);
      return next;
    });
  };
  const setBal = (v: boolean) => {
    if (v !== balanced) setToggled(true);
    setBalanced(v);
  };

  /* crossing */
  const wrongCount = useMemo(
    () => picked.filter((id) => CI_EMI_CHOICES.find((c) => c.id === id)?.ok === false).length,
    [picked],
  );
  const answeredOk = useMemo(() => picked.some((id) => CI_EMI_CHOICES.find((c) => c.id === id)?.ok === true), [picked]);
  const lastChoice = lastPick ? CI_EMI_CHOICES.find((c) => c.id === lastPick) ?? null : null;

  const pickCrossing = (id: string) => {
    const c = CI_EMI_CHOICES.find((x) => x.id === id);
    if (!c) return;
    setLastPick(id);
    setPicked((p) => (p.includes(id) ? p : [...p, id]));
    setNonces((n) => ({ ...n, [id]: (n[id] ?? 0) + 1 }));
    AccessibilityInfo.announceForAccessibility(`${c.ok ? 'Good choice' : 'Poor geometry'}. ${c.note}`);
  };

  /* completion */
  const explored = moved && toggled;
  const allDone = explored && answeredOk;
  useEffect(() => {
    if (!allDone || firedRef.current) return;
    firedRef.current = true;
    const signal = Math.max(55, 100 - 15 * wrongCount);
    const routing = Math.max(60, 100 - 12 * wrongCount);
    announceComplete('Stage 10 complete.');
    onComplete({ signal, routing });
  }, [allDone, wrongCount, onComplete]);

  const cardW = Math.max(120, Math.floor((width - 8) / 2));

  /* ── the controls that change the drawing — rendered on the page AND docked
     under the drawing in full screen (owner 2026-09-25: "the user must still be
     able to adjust and view their changes to controls"). State lives here; the
     elements are simply rendered twice. ──────────────────────────────────── */
  const srcChips = (
    <View style={s.chipWrap}>
      {EMI_SOURCES.map((x) => (
        <OptionChip key={x.id} label={x.label} active={srcId === x.id} onPress={() => setSrcId(x.id)} />
      ))}
    </View>
  );
  const exposureRow = (
    <View style={s.exposureRow} accessibilityLiveRegion="polite" accessibilityLabel={`Exposure ${band.word}. ${src.label}, ${balanced ? 'balanced' : 'unbalanced'}, ${distWord(dist)} spacing.`}>
      <Text style={s.exposureLabel}>EXPOSURE</Text>
      <BandWord key={band.word} word={band.word} tint={band.tint} />
      <Text style={s.exposureCtx} numberOfLines={1}>
        {`${src.label} · ${balanced ? 'BALANCED' : 'UNBALANCED'} · ${distWord(dist)}`}
      </Text>
    </View>
  );
  const distanceSlider = <DragSlider value={dist} onChange={onDist} label="DISTANCE" readout={distWord(dist)} />;
  const stepChips = (
    <View style={s.chipWrap}>
      <OptionChip label="◂ CLOSER" action onPress={() => stepDist(-0.25)} />
      <OptionChip label="FARTHER ▸" action onPress={() => stepDist(0.25)} />
      <View style={{ width: 10 }} />
      <OptionChip label="BALANCED PAIR" active={balanced} onPress={() => setBal(true)} />
      <OptionChip label="UNBALANCED" active={!balanced} onPress={() => setBal(false)} />
    </View>
  );
  // The live readout (EXPOSURE + its context) rides at the TOP of the dock
  // so the learner reads the number while enlarged (parity pass 2026-09-26).
  const fieldDock = (
    <View style={{ gap: 8, paddingHorizontal: 12 }}>
      {exposureRow}
      {srcChips}
      {distanceSlider}
      {stepChips}
    </View>
  );

  return (
    <View style={{ gap: 16 }}>
      {completed ? <Text style={s.replayNote}>✓ You have already completed this stage. Replay it any time.</Text> : null}

      {/* (a) THE CONCEPT FIELD */}
      <CiSection title="THE CONCEPT FIELD — MOVE THE SIGNAL CABLE">
        <Text style={s.lead}>
          One signal cable near one noisy neighbor. Pick the neighbor, slide the cable, and switch the connection between
          balanced and unbalanced. Exposure is given in words, not numbers, because noise coupling (noise crossing into a nearby cable) depends on several things, not on distance alone.
        </Text>
        {srcChips}
        <ExpandableFigure
          width={artW}
          aspect={360 / 150}
          title="CONCEPT FIELD"
          badge="Conceptual visualization — not measured values; training colors."
          render={(w) => <FieldArt w={w} src={src} dist={dist} balanced={balanced} band={band} />}
          controls={fieldDock}
        />
        <Text style={s.caption}>
          {`${src.label} — ${src.role}. `}
          The glow shows where noise is more likely to get into the signal cable. It is a teaching picture, not a measurement, and no single separation distance
          is right for every job. Training colors — field cable colors vary.
        </Text>
        {exposureRow}
        {distanceSlider}
        {stepChips}
        <View style={s.leverCard}>
          <Text style={s.leverHead}>WHAT CHANGES HOW MUCH NOISE GETS IN</Text>
          {EMI_LEVERS.map((l, i) => (
            <Stagger key={l.name} index={i} from={6} style={s.leverRow}>
              <Text style={s.leverName}>{l.name}</Text>
              <Text style={s.leverBlurb}>{l.blurb}</Text>
            </Stagger>
          ))}
        </View>
        <RuleFeedback ruleId="emi-no-universal-distance" verdict="info" openSources={openSources} />
        <RuleFeedback ruleId="emi-balanced-helps" verdict="info" openSources={openSources} />
      </CiSection>

      {/* (b) THE CROSSING */}
      <CiSection title="THE CROSSING — POWER ROUTE MEETS SIGNAL ROUTE">
        <Text style={s.lead}>
          The signal route has to get past the feeder route. Here are four ways to lay it out. Tap the one you would choose. You can try more than one, and the verdict for each appears below.
        </Text>
        <View style={s.grid}>
          {CI_EMI_CHOICES.map((c, i) => {
            const wasPicked = picked.includes(c.id);
            const isLast = lastPick === c.id;
            return (
              <Stagger key={c.id} index={i}>
                <Pressable
                  style={[s.crossCard, { width: cardW }, isLast && s.crossCardLast]}
                  onPress={() => pickCrossing(c.id)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isLast }}
                  aria-pressed={isLast}
                  accessibilityLabel={`${c.label}${wasPicked ? (c.ok ? '. Judged: good choice.' : '. Judged: poor geometry.') : ''}`}
                >
                  <CrossPreview kind={c.id} w={cardW - 22} nonce={nonces[c.id] ?? 0} />
                  <Text style={s.crossLabel}>
                    {wasPicked ? (
                      <Text style={{ color: c.ok ? colors.green : '#ff9b8f' }}>{c.ok ? '✓ ' : '✕ '}</Text>
                    ) : null}
                    {c.label}
                  </Text>
                </Pressable>
              </Stagger>
            );
          })}
        </View>
        {lastChoice ? (
          <Appear key={`${lastChoice.id}-${nonces[lastChoice.id] ?? 0}`}>
            <RuleFeedback
              ruleId={lastChoice.ruleId}
              verdict={lastChoice.ok ? 'good' : 'bad'}
              short={lastChoice.note}
              openSources={openSources}
            />
          </Appear>
        ) : null}
        {picked.length > 0 ? (
          <Appear delay={140}>
            <View style={s.keyCard}>
              <Text style={s.keyHead}>PRACTICE, NOT A CODE CLAUSE</Text>
              <Text style={s.keyBody}>
                “Cross near perpendicular” (close to a right angle) is good engineering practice. It keeps the length where the two cables run close together as short as possible. It becomes a
                requirement only when a standard, the project or a manufacturer sets separation rules for the job. When
                those rules exist, follow them.
              </Text>
            </View>
          </Appear>
        ) : null}
      </CiSection>

      <Text style={[s.checkLine, allDone && { color: colors.green }]} accessibilityLiveRegion="polite">
        {`${moved ? '✓' : '○'} CHANGE DISTANCE   ${toggled ? '✓' : '○'} FLIP BALANCED/UNBALANCED   ${answeredOk ? '✓' : '○'} SOLVE THE CROSSING`}
      </Text>
    </View>
  );
}

const s = StyleSheet.create({
  lead: { fontFamily: fonts.barlowRegular, fontSize: 13.5, lineHeight: 19, color: colors.textSecondary },
  caption: { fontFamily: fonts.barlowItalic, fontSize: 11.5, lineHeight: 16, color: colors.textSub },
  replayNote: { fontFamily: fonts.barlowMedium, fontSize: 12.5, color: colors.green },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 7 },
  exposureRow: { flexDirection: 'row', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' },
  exposureLabel: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 1.4, color: colors.textSecondary },
  exposureWord: { fontFamily: fonts.oswaldSemiBold, fontSize: 17, letterSpacing: 1.2 },
  exposureCtx: { flexShrink: 1, fontFamily: fonts.mono, fontSize: 10.5, color: colors.textSub },
  leverCard: { gap: 7, borderRadius: 11, borderWidth: 1, borderColor: '#26262c', backgroundColor: '#131316', padding: 12 },
  leverHead: { fontFamily: fonts.oswaldSemiBold, fontSize: 11.5, letterSpacing: 1.4, color: colors.amber },
  leverRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 9 },
  leverName: { width: 88, fontFamily: fonts.oswaldSemiBold, fontSize: 10.5, letterSpacing: 0.8, color: colors.textSecondary, marginTop: 1 },
  leverBlurb: { flex: 1, fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17.5, color: colors.textSub },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  crossCard: {
    gap: 7,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: '#26262c',
    backgroundColor: '#131316',
    padding: 10,
    minHeight: 108,
  },
  crossCardLast: { borderColor: 'rgba(255,198,77,.6)' },
  crossLabel: { fontFamily: fonts.barlowMedium, fontSize: 12, lineHeight: 16.5, color: colors.textSecondary },
  keyCard: { gap: 5, borderRadius: 10, borderLeftWidth: 3, borderLeftColor: colors.amber, backgroundColor: '#151310', padding: 12 },
  keyHead: { fontFamily: fonts.oswaldSemiBold, fontSize: 12.5, letterSpacing: 1.5, color: colors.amber },
  keyBody: { fontFamily: fonts.barlowRegular, fontSize: 13, lineHeight: 19, color: colors.textSecondary },
  checkLine: { fontFamily: fonts.oswaldMedium, fontSize: 11.5, letterSpacing: 0.6, color: colors.amberLabel },
});
