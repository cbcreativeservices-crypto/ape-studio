/**
 * digital/vizChain — Skia visuals for Module 5 (Analog→Digital Conversion)
 * and Module 6 (Digital Processing & Formats) of the Digital Audio Sampling
 * & Conversion Lab.
 *
 * ONLY loaded via digital/skiaGate.requireVizChain() (inline require), so
 * pre-Skia clients never evaluate this file. Styled per
 * docs/APE_VISUAL_STANDARDS_2026_07_29.md: abstract data stays geometric but
 * dressed (gradient plates, glow strokes, never hairline-on-black); per-frame
 * work lives in worklet useDerivedValue on the shared phase clocks; static
 * geometry is memoized. HONESTY (§1.7): every view here is an ILLUSTRATIVE
 * MODEL — level axes are compressed for visibility where noted, the float
 * diagram is deliberately simplified (not IEEE-754 field widths), and the
 * host module badges all of it.
 *
 * CHARTER (owner): analog clipping and digital full-scale clipping are drawn
 * as SEPARATE events at separate points; sample-and-hold is presented as a
 * CONVERTER operation (never as the DAC's output waveform); the float views
 * never imply that floating point can restore information clipped before or
 * during conversion.
 */
import { useEffect, useMemo } from 'react';
import { Pressable, Text as RNText, View } from 'react-native';
import {
  BlurMask,
  Canvas,
  DashPathEffect,
  Group,
  LinearGradient,
  Path,
  RoundedRect,
  Skia,
  vec,
} from '@shopify/react-native-skia';
import {
  Easing,
  useDerivedValue,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { fonts } from '../../../theme/tokens';
import { rampColors } from '../../../features/tools/levelColor';
import { useStageTextScale } from '../rack/stageAspect';
import { SText } from '../stageScale';
import {
  CHAIN_SAMPLE_DT,
  CHAIN_SPAN,
  GAIN_NOISE_STEPS,
  GAIN_SPAN,
  HEADROOM_SPAN,
  SH_DT,
  SH_RELEASE,
  SH_SPAN,
  chainAmped,
  chainRaw,
  chainSmooth,
  chainSnap,
  gainAnalog,
  gainNoise,
  gainSignal,
  headroomAt,
  heldSegments,
  rigidTrace,
  sampleInstants,
  shCode,
  thetaAtU,
} from './timeBase';
export { usePhaseClock, useVizClock } from '../foundations/viz';

const BG = '#0c0c0f';
const GRID = '#3a3b46';
const GHOST = '#2e2f38';
const LINE = '#d7dbe2';
const AMBER = '#ffc64d';
const BLUE = '#6fa8ff';
const GREEN = '#5bff85';
const RED = '#ff6b5e';
const PLATE_HI = '#24252d';
const PLATE_LO = '#141419';
const AXIS_TEXT = '#9a9ca8';

/** Full-scale amplitude ramp for the LEVEL METERS in this file, ordered TOP
 *  (full scale, red) → BOTTOM (silence, blue). The gradient axis is mapped to
 *  the whole meter TRACK, not to the fill, so a given height always paints the
 *  same colour and the tip colour is the true level colour.
 *
 *  NOTE the trace colours above (AMBER/GREEN/BLUE) are signal IDENTITY — which
 *  stage or which path you are looking at (HELD vs CODE OUT, FLOAT vs FIXED) —
 *  not amplitude, so the amplitude standard does not govern them. It governs
 *  anything whose SIZE encodes a level. */
const METER_RAMP = rampColors(1, 8).slice().reverse();

type SkPathT = ReturnType<typeof Skia.Path.Make>;

function withAlpha(hex: string, a: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${a})`;
}

/** Glow + core stroke pair — the house treatment for abstract curves. */
function GlowStroke({
  path,
  color,
  width = 2.2,
  opacity = 1,
}: {
  path: SkPathT | SharedValue<SkPathT>;
  color: string;
  width?: number;
  opacity?: number;
}) {
  return (
    <>
      <Path path={path} color={color} style="stroke" strokeWidth={width * 2.6} opacity={0.2 * opacity}>
        <BlurMask blur={width * 2.1} style="normal" />
      </Path>
      <Path path={path} color={color} style="stroke" strokeWidth={width} opacity={opacity} strokeJoin="round" strokeCap="round" />
    </>
  );
}

/** Deterministic 0..1 hash — worklet-safe (used for bit patterns / noise). */
function hash01(n: number): number {
  'worklet';
  const s = Math.sin(n * 12.9898) * 43758.5453;
  return s - Math.floor(s);
}
function fract(x: number): number {
  'worklet';
  return x - Math.floor(x);
}

// ═════════════════════════════════════════════════════════════════════════════
// MODULE 5 · 1 — THE ADC CHAIN (hero)
// ═════════════════════════════════════════════════════════════════════════════

export type AdcBlockKey =
  | 'mic'
  | 'preamp'
  | 'filter'
  | 'sh'
  | 'quant'
  | 'encoder'
  | 'pcm'
  | 'conv'
  | 'data';

type WaveKind = 'raw' | 'amped' | 'smooth' | 'held' | 'snap' | 'bits' | 'stream';
type StageMeta = { key: AdcBlockKey; label: string; wave: WaveKind; color: string };

/** Full 7-block chain (STANDARD / X-RAY). */
const FULL_STAGES: StageMeta[] = [
  { key: 'mic', label: 'MIC', wave: 'raw', color: BLUE },
  { key: 'preamp', label: 'PREAMP', wave: 'amped', color: BLUE },
  { key: 'filter', label: 'AA FILT', wave: 'smooth', color: BLUE },
  { key: 'sh', label: 'S & H', wave: 'held', color: AMBER },
  { key: 'quant', label: 'QUANT', wave: 'snap', color: AMBER },
  { key: 'encoder', label: 'ENCODE', wave: 'bits', color: GREEN },
  { key: 'pcm', label: 'PCM', wave: 'stream', color: GREEN },
];
/** 5-block SIMPLIFIED chain. The preamp stays in it (DG-01, wiring
 *  2026-10-20): mic → preamp → … exactly as in the full chain. */
const SIMPLE_STAGES: StageMeta[] = [
  { key: 'mic', label: 'MIC', wave: 'raw', color: BLUE },
  { key: 'preamp', label: 'PREAMP', wave: 'amped', color: BLUE },
  { key: 'filter', label: 'FILTER', wave: 'smooth', color: BLUE },
  { key: 'conv', label: 'CONVERTER', wave: 'held', color: AMBER },
  { key: 'data', label: 'DATA', wave: 'stream', color: GREEN },
];

type TileLay = StageMeta & { x: number; w: number };

/** Line-art glyphs for the chain tiles — the lab's icon language. All paths
 *  in local coords (roughly −18..18 both axes); rendered inside a per-tile
 *  scaled Group so strokes scale with the tile. */
function buildGlyph(key: AdcBlockKey): { line: SkPathT; accent: SkPathT; fill: SkPathT } {
  const line = Skia.Path.Make();
  const accent = Skia.PathBuilder.Make();
  const fill = Skia.Path.Make();
  const cells = (xs: number[], bits: number[], y: number, sz: number) => {
    xs.forEach((x, i) => {
      const r = Skia.XYWHRect(x, y, sz, sz);
      if (bits[i]) fill.addRect(r);
      else line.addRect(r);
    });
  };
  switch (key) {
    case 'mic': {
      // Handheld capsule glyph: round grille + hatch, tapered body at 45°.
      line.addCircle(-5, -8, 7.2);
      line.moveTo(-10.9, -11);
      line.lineTo(0.9, -11);
      line.moveTo(-12, -6.4);
      line.lineTo(2, -6.4);
      line.moveTo(-0.6, -2.9);
      line.lineTo(8.4, 6.4);
      line.lineTo(4.4, 10.4);
      line.lineTo(-4.9, 1.4);
      line.moveTo(8.4, 6.4);
      line.quadTo(10.4, 9.4, 6.4, 12);
      line.lineTo(4.4, 10.4);
      // Incoming sound arcs.
      accent.addArc({ x: -21, y: -13, width: 8, height: 10 }, 120, 120);
      accent.addArc({ x: -25, y: -16, width: 12, height: 16 }, 120, 120);
      break;
    }
    case 'preamp': {
      // Amplifier triangle with leads and a variable-gain arrow.
      line.moveTo(-10, -10);
      line.lineTo(-10, 10);
      line.lineTo(12, 0);
      line.close();
      line.moveTo(-16, 0);
      line.lineTo(-10, 0);
      line.moveTo(12, 0);
      line.lineTo(17, 0);
      accent.moveTo(-6, 9);
      accent.lineTo(7, -8);
      accent.moveTo(7, -8);
      accent.lineTo(2.8, -7.4);
      accent.moveTo(7, -8);
      accent.lineTo(6.4, -3.8);
      break;
    }
    case 'filter': {
      // Low-pass response glyph: axes, flat passband, rolloff, cutoff dashes.
      line.moveTo(-13, -9);
      line.lineTo(-13, 10);
      line.lineTo(14, 10);
      accent.moveTo(-13, -4);
      accent.lineTo(0, -4);
      accent.cubicTo(5, -4, 5.5, 8, 10.5, 8);
      accent.moveTo(2, -8);
      accent.lineTo(2, -5);
      accent.moveTo(2, -2);
      accent.lineTo(2, 1);
      accent.moveTo(2, 4);
      accent.lineTo(2, 7);
      break;
    }
    case 'sh': {
      // Switch + hold capacitor to ground — the classic S&H cell.
      line.moveTo(-16, 2);
      line.lineTo(-8, 2);
      line.moveTo(6, 2);
      line.lineTo(16, 2);
      line.moveTo(10, 2);
      line.lineTo(10, 6.2);
      line.moveTo(6.4, 6.8);
      line.lineTo(13.6, 6.8);
      line.moveTo(6.4, 9.6);
      line.lineTo(13.6, 9.6);
      line.moveTo(10, 9.6);
      line.lineTo(10, 12);
      line.moveTo(7.6, 12.6);
      line.lineTo(12.4, 12.6);
      line.moveTo(8.8, 14.4);
      line.lineTo(11.2, 14.4);
      accent.moveTo(-8, 2);
      accent.lineTo(3.6, -6);
      fill.addCircle(-8, 2, 1.7);
      fill.addCircle(6, 2, 1.7);
      break;
    }
    case 'quant': {
      // Level rungs + a value dot snapping to the nearest rung.
      for (const y of [-10, -5, 0, 5, 10]) {
        line.moveTo(-12, y);
        line.lineTo(12, y);
      }
      fill.addCircle(-2, 1.8, 2.2);
      accent.moveTo(-2, 1.8);
      accent.lineTo(-2, 4.4);
      accent.moveTo(-2, 4.4);
      accent.lineTo(-3.6, 2.9);
      accent.moveTo(-2, 4.4);
      accent.lineTo(-0.4, 2.9);
      accent.moveTo(-12, 5);
      accent.lineTo(12, 5);
      break;
    }
    case 'encoder': {
      // Bit cells (1 = filled, 0 = hollow) over a word-frame bracket.
      cells([-14, -4, 6], [1, 0, 1], -8, 8);
      line.moveTo(-15, 4);
      line.lineTo(-15, 7.5);
      line.lineTo(15, 7.5);
      line.lineTo(15, 4);
      break;
    }
    case 'pcm':
    case 'data': {
      // A little bit stream flowing out.
      cells([-16.5, -9.5, -2.5, 4.5], [1, 0, 1, 1], -3, 6);
      accent.moveTo(12, 0);
      accent.lineTo(17.5, 0);
      accent.moveTo(17.5, 0);
      accent.lineTo(14.5, -2.4);
      accent.moveTo(17.5, 0);
      accent.lineTo(14.5, 2.4);
      break;
    }
    case 'conv': {
      // Simplified converter: measure → staircase of numbers.
      line.moveTo(-15, 7);
      line.lineTo(-8, 7);
      line.lineTo(-8, 0);
      line.lineTo(-1, 0);
      line.lineTo(-1, -7);
      line.lineTo(6, -7);
      line.lineTo(6, -2);
      line.lineTo(13, -2);
      fill.addCircle(-8, 7, 1.7);
      fill.addCircle(-1, 0, 1.7);
      fill.addCircle(6, -7, 1.7);
      break;
    }
  }
  return { line, accent: accent.build(), fill };
}

/**
 * AdcChainView — the Module 5 hero: MIC → PREAMP → AA FILTER → S&H →
 * QUANTIZER → ENCODER → PCM as illustrated tiles on a signal path, with an
 * energy pulse riding the path and, above each tile, the same stretch of
 * signal as that stage leaves it (one time base: it travels, never reshapes). Tiles are tappable (amber ring = selected); X-RAY adds the S&H
 * hold windows, the quantizer's level rungs and the encoder's binary framing
 * drawn along the path.
 */
export function AdcChainView({
  phase,
  width,
  mode,
  selected,
  onSelect,
  onHelp,
}: {
  phase: SharedValue<number>;
  width: number;
  mode: 'simple' | 'standard' | 'xray';
  selected: AdcBlockKey | null;
  onSelect: (k: AdcBlockKey) => void;
  /** Long-press on any block opens the chain's guide (help key). */
  onHelp?: () => void;
}) {
  const w = width;
  const PAD = 8;
  const stripMid = 26;
  const stripAmp = 15;
  const tileY = 50;
  const tileH = 48;
  const labelY = tileY + tileH + 3;
  const xrayY = tileY + tileH + 20;
  const h = mode === 'xray' ? xrayY + 52 : labelY + 18;
  const pathY = tileY + tileH / 2;
  const sw = Math.max(1, w / 380);

  const stages = mode === 'simple' ? SIMPLE_STAGES : FULL_STAGES;

  const tiles = useMemo<TileLay[]>(() => {
    const n = stages.length;
    const gap = mode === 'simple' ? 14 : 7;
    const tw = (w - 2 * PAD - gap * (n - 1)) / n;
    return stages.map((s, i) => ({ ...s, x: PAD + i * (tw + gap), w: tw }));
  }, [stages, w, mode]);

  const glyphs = useMemo(() => tiles.map((t) => buildGlyph(t.key)), [tiles]);

  /** Connector segments between tiles (the signal path). */
  const connectors = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    p.moveTo(2, pathY);
    p.lineTo(tiles[0].x, pathY);
    for (let i = 0; i < tiles.length - 1; i++) {
      p.moveTo(tiles[i].x + tiles[i].w, pathY);
      p.lineTo(tiles[i + 1].x, pathY);
    }
    p.moveTo(tiles[tiles.length - 1].x + tiles[tiles.length - 1].w, pathY);
    p.lineTo(w - 2, pathY);
    return p.build();
  }, [tiles, w, pathY]);

  // ── The per-stage waveform strip (per-frame worklets on the phase clock) ───
  // ONE signal on ONE time base (timeBase.ts): every tile shows the same
  // window of signal time, newest at the right, so a stretch keeps its shape
  // as it travels left (owner 2026-11-22: "Once a wave form has happend, it
  // should not become some other waveform later in time"). It used to add a
  // second partial at phase × 1.6, and to hold samples at FIXED glass
  // positions while the wave slid under them, so the shapes kept changing.
  const buildStrip = (kinds: WaveKind[]) => {
    // eslint-disable-next-line react-hooks/rules-of-hooks -- called a fixed 3× per render
    return useDerivedValue(() => {
      const ph = phase.value;
      const p = Skia.PathBuilder.Make();
      for (const t of tiles) {
        if (!kinds.includes(t.wave)) continue;
        const x0 = t.x + 2;
        const sw2 = t.w - 4;
        if (t.wave === 'stream') {
          // handled by the fill strip below (cells); draw the carrier line
          p.moveTo(x0, stripMid);
          p.lineTo(x0 + sw2, stripMid);
        } else if (t.wave === 'held' || t.wave === 'snap' || t.wave === 'bits') {
          // Held values on the fixed sample grid (bits: one cell per word),
          // drawn as a staircase that travels with the wave.
          const kind = t.wave;
          const segs = heldSegments(
            ph,
            CHAIN_SPAN,
            1,
            kind === 'bits' ? CHAIN_SPAN / 6 : CHAIN_SAMPLE_DT,
            (k, th) => (kind === 'bits' ? (hash01(k * 7.3 + 1.1) > 0.5 ? 0.62 : -0.62) : kind === 'snap' ? chainSnap(chainSmooth(th)) : chainSmooth(th)),
            0,
          );
          let prevY = stripMid;
          for (let i = 0; i < segs.length; i += 4) {
            const xa = x0 + segs[i] * sw2;
            const xb = x0 + segs[i + 1] * sw2;
            const y = stripMid - segs[i + 2] * stripAmp;
            if (i === 0) p.moveTo(xa, y);
            else {
              p.lineTo(xa, prevY);
              p.lineTo(xa, y);
            }
            p.lineTo(xb, y);
            prevY = y;
          }
        } else {
          const kind = t.wave;
          const pts = rigidTrace(ph, CHAIN_SPAN, 1, CHAIN_SPAN / 22, (_j, th) =>
            kind === 'raw' ? chainRaw(th) : kind === 'amped' ? chainAmped(th) : chainSmooth(th),
          );
          for (let i = 0; i < pts.length; i += 2) {
            const x = x0 + pts[i] * sw2;
            const y = stripMid - pts[i + 1] * stripAmp;
            if (i === 0) p.moveTo(x, y);
            else p.lineTo(x, y);
          }
        }
      }
      return p.build();
    }, [tiles, phase]);
  };
  const waveBlue = buildStrip(['raw', 'amped', 'smooth']);
  const waveAmber = buildStrip(['held', 'snap']);
  const waveGreen = buildStrip(['bits', 'stream']);

  /** Scrolling PCM cells (filled 1-bits) above the stream stage(s). */
  const streamFill = useDerivedValue(() => {
    const ph = phase.value;
    const p = Skia.PathBuilder.Make();
    const scroll = ph * 7;
    for (const t of tiles) {
      if (t.wave !== 'stream') continue;
      const x0 = t.x + 2;
      const sw2 = t.w - 4;
      const pitch = 9;
      const n = Math.floor(sw2 / pitch) + 1;
      for (let i = 0; i <= n; i++) {
        const x = x0 + i * pitch - (scroll % pitch);
        const gi = i + Math.floor(scroll / pitch);
        if (x < x0 || x + 6 > x0 + sw2) continue;
        if (hash01(gi * 3.7) > 0.45) p.addRect(Skia.XYWHRect(x, stripMid - 3, 6, 6));
        else p.addRect(Skia.XYWHRect(x + 1.2, stripMid - 1.8, 3.6, 3.6));
      }
    }
    return p.build();
  }, [tiles, phase]);

  /** The energy pulse traveling left→right along the path. */
  const pulse = useDerivedValue(() => {
    const t = fract(phase.value / (2 * Math.PI));
    const x = PAD + t * (w - 2 * PAD);
    const p = Skia.PathBuilder.Make();
    p.addCircle(x, pathY, 3.4 * sw);
    p.moveTo(Math.max(PAD, x - 16 * sw), pathY);
    p.lineTo(x, pathY);
    return p.build();
  }, [phase, w, pathY, sw]);

  // ── X-RAY annotations (static per layout) ──────────────────────────────────
  const xray = useMemo(() => {
    if (mode !== 'xray') return null;
    const ticks = Skia.PathBuilder.Make();
    const holds = Skia.PathBuilder.Make();
    const rungs = Skia.PathBuilder.Make();
    const frames = Skia.PathBuilder.Make();
    const framesFill = Skia.PathBuilder.Make();
    const sh = tiles.find((t) => t.key === 'sh');
    const q = tiles.find((t) => t.key === 'quant');
    const enc = tiles.find((t) => t.key === 'encoder');
    const pcm = tiles.find((t) => t.key === 'pcm');
    let shCx = 0;
    let qCx = 0;
    let frCx = 0;
    if (sh) {
      // Hold windows: sample ticks, each holding the level until the next.
      shCx = sh.x + sh.w / 2;
      const span = Math.min(sh.w * 1.7, 86);
      const x0 = Math.max(PAD, shCx - span / 2);
      const T = span / 5;
      for (let i = 0; i < 5; i++) {
        const x = x0 + i * T;
        ticks.moveTo(x, xrayY);
        ticks.lineTo(x, xrayY + 26);
        holds.addRect(Skia.XYWHRect(x + 1, xrayY + 5 + (i % 2) * 8, T * 0.82, 9));
      }
    }
    if (q) {
      // The quantizer's level rungs.
      qCx = q.x + q.w / 2;
      const span = Math.min(q.w * 1.5, 74);
      const x0 = qCx - span / 2;
      for (let i = 0; i < 5; i++) {
        rungs.moveTo(x0, xrayY + 3 + i * 5.6);
        rungs.lineTo(x0 + span, xrayY + 3 + i * 5.6);
      }
      rungs.moveTo(x0 - 3, xrayY + 3);
      rungs.lineTo(x0 - 3, xrayY + 3 + 4 * 5.6);
    }
    if (enc && pcm) {
      // Binary framing along the path: bracketed 8-bit words.
      const x0 = enc.x + 2;
      const x1 = pcm.x + pcm.w - 2;
      frCx = (x0 + x1) / 2;
      const cell = Math.min(5.5, (x1 - x0 - 10) / 17);
      let x = x0;
      for (let f = 0; f < 2; f++) {
        frames.moveTo(x, xrayY + 2);
        frames.lineTo(x, xrayY + 20);
        for (let b = 0; b < 8; b++) {
          const bx = x + 2 + b * cell;
          if (hash01(f * 8 + b + 2.2) > 0.5) framesFill.addRect(Skia.XYWHRect(bx, xrayY + 6, cell - 1.4, cell - 1.4));
          else frames.addRect(Skia.XYWHRect(bx, xrayY + 6, cell - 1.4, cell - 1.4));
        }
        x += 2 + 8 * cell + 2;
      }
      frames.moveTo(x, xrayY + 2);
      frames.lineTo(x, xrayY + 20);
    }
    return { ticks: ticks.build(), holds: holds.build(), rungs: rungs.build(), frames: frames.build(), framesFill: framesFill.build(), shCx, qCx, frCx };
  }, [mode, tiles, xrayY]);

  const tileCy = tileY + tileH / 2;

  return (
    <View style={{ width: w, height: h }}>
      <Canvas style={{ position: 'absolute', width: w, height: h, backgroundColor: BG }}>
        {/* Signal path + traveling energy pulse */}
        <Path path={connectors} color={GRID} style="stroke" strokeWidth={1.6 * sw} />
        {/* The signal's form at each stage, riding above the path */}
        <GlowStroke path={waveBlue} color={BLUE} width={1.7 * sw} />
        <GlowStroke path={waveAmber} color={AMBER} width={1.7 * sw} />
        <Path path={waveGreen} color={withAlpha(GREEN, 0.55)} style="stroke" strokeWidth={1.2 * sw} />
        <Path path={streamFill} color={GREEN} opacity={0.9} />
        {/* Tiles */}
        {tiles.map((t, i) => {
          const sel = selected === t.key;
          const gs = Math.min(t.w, 46) / 46;
          return (
            <Group key={t.key}>
              <RoundedRect x={t.x} y={tileY} width={t.w} height={tileH} r={7}>
                <LinearGradient start={vec(t.x, tileY)} end={vec(t.x + t.w * 0.4, tileY + tileH)} colors={[PLATE_HI, PLATE_LO]} />
              </RoundedRect>
              <RoundedRect x={t.x} y={tileY} width={t.w} height={tileH} r={7} style="stroke" strokeWidth={1} color={sel ? withAlpha(AMBER, 0.9) : GRID} />
              {sel ? (
                <RoundedRect x={t.x} y={tileY} width={t.w} height={tileH} r={7} style="stroke" strokeWidth={2.4 * sw} color={AMBER} opacity={0.5}>
                  <BlurMask blur={5} style="normal" />
                </RoundedRect>
              ) : null}
              <Group transform={[{ translateX: t.x + t.w / 2 }, { translateY: tileCy }, { scale: gs }]}>
                <Path path={glyphs[i].line} color={LINE} style="stroke" strokeWidth={1.7} strokeCap="round" strokeJoin="round" />
                <Path path={glyphs[i].accent} color={t.color} style="stroke" strokeWidth={1.7} strokeCap="round" strokeJoin="round" />
                <Path path={glyphs[i].fill} color={t.color} />
              </Group>
            </Group>
          );
        })}
        {/* Pulse drawn last so it glides over tile edges */}
        <Path path={pulse} color={AMBER} style="stroke" strokeWidth={2.6 * sw} opacity={0.35}>
          <BlurMask blur={6} style="normal" />
        </Path>
        <Path path={pulse} color={AMBER} style="stroke" strokeWidth={1.4 * sw} strokeCap="round" />
        {/* X-RAY annotations */}
        {xray ? (
          <>
            <Path path={xray.ticks} color={withAlpha(AMBER, 0.8)} style="stroke" strokeWidth={1} />
            <Path path={xray.holds} color={withAlpha(AMBER, 0.22)} />
            <Path path={xray.rungs} color={withAlpha(AMBER, 0.7)} style="stroke" strokeWidth={1} />
            <Path path={xray.frames} color={withAlpha(GREEN, 0.7)} style="stroke" strokeWidth={1} />
            <Path path={xray.framesFill} color={withAlpha(GREEN, 0.85)} />
          </>
        ) : null}
      </Canvas>
      {/* Tile labels + tap targets */}
      {tiles.map((t) => (
        <RNText
          key={`l${t.key}`}
          style={{
            position: 'absolute',
            left: t.x - 4,
            width: t.w + 8,
            top: labelY,
            textAlign: 'center',
            fontFamily: fonts.barlowCondensedSemiBold,
            fontSize: 9,
            letterSpacing: 0.4,
            color: selected === t.key ? AMBER : AXIS_TEXT,
          }}
        >
          {t.label}
        </RNText>
      ))}
      {xray ? (
        <>
          {/* ≥ 9 pt (bug pass 2 2026-09-30). S&H and QUANT centres sit one
              tile (~47 pt) apart at 390 wide, so the two labels lean 6 pt
              away from each other to clear at 9 pt. */}
          <RNText style={{ position: 'absolute', left: xray.shCx - 46, width: 80, top: xrayY + 30, textAlign: 'center', fontFamily: fonts.barlowCondensedSemiBold, fontSize: 9, color: withAlpha(AMBER, 0.75) }}>
            HOLD WINDOWS
          </RNText>
          <RNText style={{ position: 'absolute', left: xray.qCx - 34, width: 80, top: xrayY + 30, textAlign: 'center', fontFamily: fonts.barlowCondensedSemiBold, fontSize: 9, color: withAlpha(AMBER, 0.75) }}>
            LEVEL RUNGS
          </RNText>
          <RNText style={{ position: 'absolute', left: xray.frCx - 40, width: 80, top: xrayY + 30, textAlign: 'center', fontFamily: fonts.barlowCondensedSemiBold, fontSize: 9, color: withAlpha(GREEN, 0.75) }}>
            8-BIT FRAMES
          </RNText>
        </>
      ) : null}
      {tiles.map((t) => (
        <Pressable
          key={`p${t.key}`}
          style={{ position: 'absolute', left: t.x, top: tileY - 6, width: t.w, height: tileH + 24 }}
          onPress={() => onSelect(t.key)}
          onLongPress={onHelp}
          accessibilityRole="button"
          accessibilityState={{ selected: selected === t.key }}
          aria-pressed={selected === t.key}
          accessibilityLabel={`${t.label} block`}
        />
      ))}
    </View>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// MODULE 5 · 2 — SAMPLE-AND-HOLD demo strip
// ═════════════════════════════════════════════════════════════════════════════

/**
 * SampleHoldView — input sine (blue), the switch closing at clock ticks, the
 * held flat segments while the quantizer decides (amber), and the released
 * code (green, quantized, appearing a beat later). A CONVERTER operation —
 * the caption in the host module states this is NOT the DAC's output.
 */
export function SampleHoldView({
  phase,
  width,
  height = 158,
}: {
  phase: SharedValue<number>;
  width: number;
  height?: number;
}) {
  const w = width;
  const h = height;
  const PL = 10;
  const PR = 10;
  const top = 30;
  const bot = h - 24;
  const mid = (top + bot) / 2;
  const amp = (bot - top) / 2 - 6;
  const plotW = w - PL - PR;
  const sw = Math.max(1, w / 380);

  // ONE time base (timeBase.ts, owner 2026-11-22: "Once a wave form has
  // happend, it should not become some other waveform later in time"): the
  // newest signal enters at the RIGHT edge and travels left. The clock ticks
  // are moments in signal time (θ_k = k·SH_DT), so they travel with the wave;
  // each held step and each released code belongs to ITS tick. They used to
  // sit at fixed glass positions and jump to a newly measured sine on every
  // tick, so a step already drawn changed value.
  const frame = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    p.moveTo(PL, mid);
    p.lineTo(PL + plotW, mid);
    return p.build();
  }, [mid, plotW]);

  /** The sample clock's ticks (one per sample instant), travelling with the wave. */
  const grid = useDerivedValue(() => {
    const ticks = sampleInstants(phase.value, SH_SPAN, 1, SH_DT);
    const p = Skia.PathBuilder.Make();
    for (let i = 0; i < ticks.length; i += 3) {
      const x = PL + ticks[i] * plotW;
      p.moveTo(x, bot);
      p.lineTo(x, bot + 5);
      p.moveTo(x, top);
      p.lineTo(x, bot);
    }
    return p.build();
  }, [phase, plotW, top, bot]);

  /** Input: the continuous analog sine, scrolling on the phase clock. */
  const inputPath = useDerivedValue(() => {
    const ph = phase.value;
    const p = Skia.PathBuilder.Make();
    const N = 90;
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const y = mid - Math.sin(thetaAtU(u, ph, SH_SPAN, 1)) * amp;
      if (i === 0) p.moveTo(PL + u * plotW, y);
      else p.lineTo(PL + u * plotW, y);
    }
    return p.build();
  }, [phase, plotW, mid, amp]);

  /** Held: each tick's voltage, frozen until the next tick (staircase). */
  const heldPath = useDerivedValue(() => {
    const segs = heldSegments(phase.value, SH_SPAN, 1, SH_DT, (_k, th) => Math.sin(th), 0);
    const p = Skia.PathBuilder.Make();
    let prevY = mid;
    for (let i = 0; i < segs.length; i += 4) {
      const xa = PL + segs[i] * plotW;
      const y = mid - segs[i + 2] * amp;
      if (i === 0) p.moveTo(xa, y);
      else {
        p.lineTo(xa, prevY);
        p.lineTo(xa, y);
      }
      p.lineTo(PL + segs[i + 1] * plotW, y);
      prevY = y;
    }
    return p.build();
  }, [phase, plotW, mid, amp]);

  /** Code out: that tick's held value rounded to 8 levels, released 0.3 tick later. */
  const codePath = useDerivedValue(() => {
    const segs = heldSegments(phase.value, SH_SPAN, 1, SH_DT, (_k, th) => shCode(Math.sin(th)), SH_RELEASE);
    const p = Skia.PathBuilder.Make();
    for (let i = 0; i < segs.length; i += 4) {
      const y = mid - segs[i + 2] * amp;
      p.moveTo(PL + segs[i] * plotW, y);
      p.lineTo(PL + segs[i + 1] * plotW, y);
    }
    return p.build();
  }, [phase, plotW, mid, amp]);

  /** The switch: closed for an instant as each tick reaches "now" (the right edge). */
  const switchPath = useDerivedValue(() => {
    const ph = phase.value;
    const local = fract(ph / SH_DT);
    const closed = local < 0.18;
    const p = Skia.PathBuilder.Make();
    const x0 = PL + 6;
    const y0 = 14;
    p.moveTo(x0 - 6, y0);
    p.lineTo(x0, y0);
    const ang = closed ? 0 : -0.62;
    p.moveTo(x0, y0);
    p.lineTo(x0 + 13 * Math.cos(ang), y0 + 13 * Math.sin(ang));
    p.moveTo(x0 + 13, y0);
    p.lineTo(x0 + 19, y0);
    p.addCircle(x0, y0, 1.6);
    p.addCircle(x0 + 13, y0, 1.6);
    return p.build();
  }, [phase]);

  return (
    <View style={{ width: w, height: h }}>
      <Canvas style={{ position: 'absolute', width: w, height: h, backgroundColor: BG }}>
        <Path path={grid} color={GHOST} style="stroke" strokeWidth={1} />
        <Path path={frame} color={GHOST} style="stroke" strokeWidth={1} />
        <GlowStroke path={inputPath} color={BLUE} width={1.8 * sw} />
        <GlowStroke path={heldPath} color={AMBER} width={2 * sw} />
        <Path path={codePath} color={GREEN} style="stroke" strokeWidth={1.6 * sw} strokeCap="round" />
        <Path path={switchPath} color={AMBER} style="stroke" strokeWidth={1.5 * sw} strokeCap="round" />
      </Canvas>
      <RNText style={{ position: 'absolute', left: PL + 32, top: 8, fontFamily: fonts.barlowCondensedSemiBold, fontSize: 9, letterSpacing: 0.6, color: AMBER }}>
        SWITCH (closes at each clock tick)
      </RNText>
      <RNText style={{ position: 'absolute', right: PR, top: 8, fontFamily: fonts.barlowCondensedSemiBold, fontSize: 9, color: BLUE }}>
        INPUT <RNText style={{ color: AMBER }}> · HELD</RNText>
        <RNText style={{ color: GREEN }}> · CODE OUT</RNText>
      </RNText>
      <RNText style={{ position: 'absolute', left: PL, top: h - 15, fontFamily: fonts.mono, fontSize: 9, color: AXIS_TEXT }}>
        sample clock →
      </RNText>
    </View>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// MODULE 5 · 3 — GAIN STAGING into the converter (the star)
// ═════════════════════════════════════════════════════════════════════════════

/** Shared drawn-model constants (the host module mirrors these numbers for
 *  its readouts — keep in sync). */
export const GAIN_MODEL = {
  driveMin: -54,
  driveMax: 12,
  /** Analog stage rail: +3 dB above digital full scale in this drawn model. */
  railDb: 3,
  noiseDb: -60,
  /** Analog rounding becomes audible/visible above this drive. */
  analogClipDb: 0.5,
  /** The soft-clipped analog wave reaches digital full scale here. */
  digitalOverDb: 1.9,
} as const;

/**
 * GainStagingView — one input-level drive through TWO SEPARATE limits: the
 * analog stage (rounded tanh saturation at the preamp rail) and digital full
 * scale (hard flat-top at 0 dBFS). Amplitude axis is compressed (pow 0.42)
 * so the noise floor stays visible — the host badges that.
 */
export function GainStagingView({
  phase,
  width,
  height = 190,
  driveDb,
}: {
  phase: SharedValue<number>;
  width: number;
  height?: number;
  /** Pre-conversion peak level the slider commands, dB re full scale. */
  driveDb: number;
}) {
  // FULL SCREEN (D35): laid out at the glass size and painted through a
  // scaled Group — wave, rails, meters, lamps and zone strip zoom as one
  // picture; the overlay labels (SText) grow with it. 1 on the glass.
  const ts = useStageTextScale();
  const w = width / ts;
  const h = height / ts;
  const PL = 8;
  const meterW = 14;
  const meterGap = 10;
  const plotR = w - (meterW * 2 + meterGap + 26);
  const plotW = plotR - PL;
  // A KEY ROW above the plot names the three reference lines (art grading
  // 2026-10-16: "0 dBFS", "analog rail" and "noise floor" were printed ON
  // their dashed lines / in the wave's path — the rail sits only ~3 dB above
  // full scale, so no stretch of either line is free for a label).
  const top = 22;
  const bot = h - 48;
  const keyY = 8;
  const keyX1 = PL;
  const keyX2 = PL + 131;
  const keyX3 = PL + 218;
  const mid = (top + bot) / 2;
  const half = (bot - top) / 2;
  const rail = Math.pow(10, GAIN_MODEL.railDb / 20);
  const sw = Math.max(1, w / 380);

  const yOfLin = (v: number) => {
    'worklet';
    const m = Math.min(Math.abs(v), rail * 1.03) / rail;
    return mid - Math.sign(v) * Math.pow(m, 0.42) * half;
  };
  const fsY = mid - Math.pow(1 / rail, 0.42) * half;
  const fsY2 = mid + Math.pow(1 / rail, 0.42) * half;

  const frame = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    p.moveTo(PL, top);
    p.lineTo(PL, bot);
    p.lineTo(plotR, bot);
    p.lineTo(plotR, top);
    p.moveTo(PL, mid);
    p.lineTo(plotR, mid);
    return p.build();
  }, [top, bot, mid, plotR]);

  const fsLines = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    p.moveTo(PL, fsY);
    p.lineTo(plotR, fsY);
    p.moveTo(PL, fsY2);
    p.lineTo(plotR, fsY2);
    return p.build();
  }, [fsY, fsY2, plotR]);

  const keyMarks = useMemo(() => {
    const fs = Skia.PathBuilder.Make();
    fs.moveTo(keyX1, keyY);
    fs.lineTo(keyX1 + 13, keyY);
    const rl = Skia.PathBuilder.Make();
    rl.moveTo(keyX2, keyY);
    rl.lineTo(keyX2 + 13, keyY);
    const nz = Skia.PathBuilder.Make();
    for (let i = 0; i <= 6; i++) {
      const x = keyX3 + i * 2.2;
      const y = keyY + (i % 2 === 0 ? -2 : 2) * (i === 3 ? 0.5 : 1);
      if (i === 0) nz.moveTo(x, y);
      else nz.lineTo(x, y);
    }
    return { fs: fs.build(), rl: rl.build(), nz: nz.build() };
  }, [keyX1, keyX2, keyX3]);

  const railLines = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    p.moveTo(PL, mid - half);
    p.lineTo(plotR, mid - half);
    p.moveTo(PL, mid + half);
    p.lineTo(plotR, mid + half);
    return p.build();
  }, [mid, half, plotR]);

  // ONE program signal on ONE time base (timeBase.ts): gainSignal(θ), newest
  // at the right edge, travelling left; every vertex sits on a fixed grid of
  // signal time, so a stretch keeps its shape until it leaves the glass
  // (owner 2026-11-22: "Once a wave form has happend, it should not become
  // some other waveform later in time"). It used to add a partial riding
  // phase × 1.5 against one riding phase, and re-seed the noise every third
  // of a radian, so the drawn shape kept changing. INPUT re-processes the
  // whole window (what this stage does to this signal). The signal's true
  // peak is 1, so PEAK and the DIG / ANLG meters are the drawn wave's peak.
  const GRID_DT = GAIN_SPAN / 120;

  /** Recorded (post analog-saturation, post digital clamp) waveform. */
  const wavePath = useDerivedValue(() => {
    const g = Math.pow(10, driveDb / 20);
    const pts = rigidTrace(phase.value, GAIN_SPAN, 1, GRID_DT, (_j, th) => Math.max(-1, Math.min(1, gainAnalog(gainSignal(th), g, rail))));
    const p = Skia.PathBuilder.Make();
    for (let i = 0; i < pts.length; i += 2) {
      const x = PL + pts[i] * plotW;
      const y = yOfLin(pts[i + 1]);
      if (i === 0) p.moveTo(x, y);
      else p.lineTo(x, y);
    }
    return p.build();
  }, [phase, driveDb, plotW, mid, half]);

  /** Ghost of the un-clipped signal — what the flattened peaks used to be. */
  const ghostPath = useDerivedValue(() => {
    const g = Math.pow(10, driveDb / 20);
    const p = Skia.PathBuilder.Make();
    if (driveDb <= GAIN_MODEL.analogClipDb) return p.build();
    const pts = rigidTrace(phase.value, GAIN_SPAN, 1, GRID_DT, (_j, th) => Math.max(-rail * 1.03, Math.min(rail * 1.03, g * gainSignal(th))));
    for (let i = 0; i < pts.length; i += 2) {
      const x = PL + pts[i] * plotW;
      const y = yOfLin(pts[i + 1]);
      if (i === 0) p.moveTo(x, y);
      else p.lineTo(x, y);
    }
    return p.build();
  }, [phase, driveDb, plotW, mid, half]);

  /** Red overlay on the digitally flattened segments (same vertices as the wave). */
  const clipPath = useDerivedValue(() => {
    const g = Math.pow(10, driveDb / 20);
    const pts = rigidTrace(phase.value, GAIN_SPAN, 1, GRID_DT, (_j, th) => gainAnalog(gainSignal(th), g, rail));
    const p = Skia.PathBuilder.Make();
    let inSeg = false;
    for (let i = 0; i < pts.length; i += 2) {
      const ya = pts[i + 1];
      const x = PL + pts[i] * plotW;
      if (Math.abs(ya) >= 0.998) {
        const y = yOfLin(Math.sign(ya));
        if (!inSeg) {
          p.moveTo(x, y);
          inSeg = true;
        } else p.lineTo(x, y);
      } else inSeg = false;
    }
    return p.build();
  }, [phase, driveDb, plotW, mid, half]);

  /** Analog noise floor — drawn (exaggerated) fuzz band around zero; each
   *  grid point keeps its own value as it travels (never re-seeded). */
  const noisePath = useDerivedValue(() => {
    const pts = rigidTrace(phase.value, GAIN_SPAN, 1, GAIN_SPAN / GAIN_NOISE_STEPS, (j) => gainNoise(j));
    const p = Skia.PathBuilder.Make();
    for (let i = 0; i < pts.length; i += 2) {
      const x = PL + pts[i] * plotW;
      const y = mid + pts[i + 1] * 5;
      if (i === 0) p.moveTo(x, y);
      else p.lineTo(x, y);
    }
    return p.build();
  }, [phase, plotW, mid]);

  // ── Meters (static per drive — prop-driven) ───────────────────────────────
  const g = Math.pow(10, driveDb / 20);
  const analogOut = rail * Math.tanh(g / rail);
  const analogClip = driveDb > GAIN_MODEL.analogClipDb;
  const digitalOver = analogOut >= 0.999;
  const recPeakDb = 20 * Math.log10(Math.max(1e-4, Math.min(1, analogOut)));
  const mTop = top + 12;
  const mBot = bot;
  const mH = mBot - mTop;
  const aFrac = Math.max(0.02, Math.min(1, (driveDb + 60) / (60 + GAIN_MODEL.railDb + 3)));
  const dFrac = Math.max(0.02, Math.min(1, (recPeakDb + 60) / 60));
  const mAx = plotR + 14;
  const mDx = mAx + meterW + meterGap;

  const zoneY = h - 34;
  const dbToX = (db: number) => PL + ((db - GAIN_MODEL.driveMin) / (GAIN_MODEL.driveMax - GAIN_MODEL.driveMin)) * (w - PL - 8);
  const zones = useMemo(
    () => [
      { x0: dbToX(-54), x1: dbToX(-18), c: BLUE, label: 'TOO LOW' },
      { x0: dbToX(-18), x1: dbToX(-10), c: GREEN, label: 'RIGHT' },
      { x0: dbToX(-10), x1: dbToX(12), c: RED, label: 'TOO HIGH' },
    ],
    [w],
  );
  const markerX = dbToX(driveDb);

  return (
    <View style={{ width, height }}>
      <Canvas style={{ position: 'absolute', width, height, backgroundColor: BG }}>
        <Group transform={[{ scale: ts }]}>
        <Path path={frame} color={GHOST} style="stroke" strokeWidth={1} />
        {/* Analog rail (the preamp's own limit) — OUTSIDE digital full scale */}
        <Path path={railLines} color={withAlpha(RED, 0.4)} style="stroke" strokeWidth={1}>
          <DashPathEffect intervals={[2, 4]} />
        </Path>
        {/* Digital full scale */}
        <Path path={fsLines} color={withAlpha(RED, 0.85)} style="stroke" strokeWidth={1.1}>
          <DashPathEffect intervals={[5, 4]} />
        </Path>
        {/* Key row: one sample of each reference line, named beside it. */}
        <Path path={keyMarks.fs} color={withAlpha(RED, 0.85)} style="stroke" strokeWidth={1.1}>
          <DashPathEffect intervals={[5, 3]} />
        </Path>
        <Path path={keyMarks.rl} color={withAlpha(RED, 0.55)} style="stroke" strokeWidth={1}>
          <DashPathEffect intervals={[2, 3]} />
        </Path>
        <Path path={keyMarks.nz} color={LINE} style="stroke" strokeWidth={1} opacity={0.6} />
        {/* Noise floor fuzz */}
        <Path path={noisePath} color={LINE} style="stroke" strokeWidth={1} opacity={0.28}>
          <BlurMask blur={1.5} style="normal" />
        </Path>
        {/* Ghost: what the clipped peaks would have been */}
        <Path path={ghostPath} color={LINE} style="stroke" strokeWidth={1} opacity={0.22}>
          <DashPathEffect intervals={[3, 3]} />
        </Path>
        {/* The recorded wave */}
        <GlowStroke path={wavePath} color={AMBER} width={2 * sw} />
        {/* Flattened tops in red */}
        <Path path={clipPath} color={RED} style="stroke" strokeWidth={3 * sw} strokeCap="round" opacity={0.95} />
        {/* Meters */}
        <RoundedRect x={mAx} y={mTop} width={meterW} height={mH} r={3} color="#17171c" />
        <RoundedRect x={mAx} y={mTop + mH * (1 - aFrac)} width={meterW} height={mH * aFrac} r={3}>
          <LinearGradient start={vec(0, mTop)} end={vec(0, mBot)} colors={METER_RAMP} />
        </RoundedRect>
        <RoundedRect x={mDx} y={mTop} width={meterW} height={mH} r={3} color="#17171c" />
        <RoundedRect x={mDx} y={mTop + mH * (1 - dFrac)} width={meterW} height={mH * dFrac} r={3}>
          <LinearGradient start={vec(0, mTop)} end={vec(0, mBot)} colors={METER_RAMP} />
        </RoundedRect>
        {/* OVER lamps */}
        {analogClip ? (
          <RoundedRect x={mAx} y={mTop - 8} width={meterW} height={5} r={2.5} color={RED}>
            <BlurMask blur={3} style="solid" />
          </RoundedRect>
        ) : (
          <RoundedRect x={mAx} y={mTop - 8} width={meterW} height={5} r={2.5} color="#26262c" />
        )}
        {digitalOver ? (
          <RoundedRect x={mDx} y={mTop - 8} width={meterW} height={5} r={2.5} color={RED}>
            <BlurMask blur={3} style="solid" />
          </RoundedRect>
        ) : (
          <RoundedRect x={mDx} y={mTop - 8} width={meterW} height={5} r={2.5} color="#26262c" />
        )}
        {/* Zone strip */}
        {zones.map((z) => (
          <RoundedRect key={z.label} x={z.x0} y={zoneY} width={z.x1 - z.x0 - 1.5} height={8} r={2} color={withAlpha(z.c, 0.3)} />
        ))}
        <RoundedRect x={Math.min(Math.max(markerX - 1.5, PL), w - 11)} y={zoneY - 3} width={3} height={14} r={1.5} color={LINE} />
        </Group>
      </Canvas>
      <SText style={{ position: 'absolute', left: keyX1 + 17, top: keyY - 7, fontFamily: fonts.mono, fontSize: 9, color: withAlpha(RED, 0.9) }}>
        0 dBFS (full scale)
      </SText>
      <SText style={{ position: 'absolute', left: keyX2 + 17, top: keyY - 7, fontFamily: fonts.mono, fontSize: 9, color: withAlpha(RED, 0.7) }}>
        analog rail
      </SText>
      <SText style={{ position: 'absolute', left: keyX3 + 17, top: keyY - 7, fontFamily: fonts.mono, fontSize: 9, color: AXIS_TEXT }}>
        noise floor
      </SText>
      <SText style={{ position: 'absolute', left: mAx - 6, width: meterW + 12, top: mBot + 2, textAlign: 'center', fontFamily: fonts.barlowCondensedSemiBold, fontSize: 9, color: AXIS_TEXT }}>
        ANLG
      </SText>
      <SText style={{ position: 'absolute', left: mDx - 6, width: meterW + 12, top: mBot + 2, textAlign: 'center', fontFamily: fonts.barlowCondensedSemiBold, fontSize: 9, color: AXIS_TEXT }}>
        DIG
      </SText>
      {zones.map((z) => (
        <SText
          key={z.label}
          style={{
            position: 'absolute',
            left: (z.x0 + z.x1) / 2 - 34,
            width: 68,
            top: zoneY + 12,
            textAlign: 'center',
            fontFamily: fonts.barlowCondensedSemiBold,
            fontSize: 9,
            letterSpacing: 0.5,
            color: withAlpha(z.c, 0.95),
          }}
        >
          {z.label}
        </SText>
      ))}
    </View>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// MODULE 6 · 1 — INT vs FLOAT number-line strip
// ═════════════════════════════════════════════════════════════════════════════

/**
 * IntFloatRangeView — fixed-point formats end hard at full scale; float's
 * usable range dwarfs the whole strip (dB-scaled, deliberately truncated —
 * the host badges it). The amber band is where audio actually lives.
 */
export function IntFloatRangeView({ width, height = 148 }: { width: number; height?: number }) {
  const w = width;
  const h = height;
  const PL = 74;
  const PR = 26;
  const plotW = w - PL - PR;
  const DB_MIN = -200;
  const DB_MAX = 200;
  const xOf = (db: number) => PL + ((db - DB_MIN) / (DB_MAX - DB_MIN)) * plotW;
  const rows = useMemo(
    () => [
      { label: '16-BIT INT', lo: -96, hi: 0, c: BLUE, note: '96 dB' },
      { label: '24-BIT INT', lo: -144, hi: 0, c: BLUE, note: '144 dB' },
      { label: '32-BIT INT', lo: -192, hi: 0, c: BLUE, note: '192 dB' },
      { label: '32-BIT FLOAT', lo: DB_MIN - 20, hi: DB_MAX + 20, c: GREEN, note: '±770 dB' },
    ],
    [],
  );
  const rowY = (i: number) => 14 + i * 26;
  const axisY = rowY(4) + 4;

  const staticPaths = useMemo(() => {
    const ticks = Skia.PathBuilder.Make();
    for (const db of [-200, -150, -100, -50, 0, 50, 100, 150, 200]) {
      ticks.moveTo(xOf(db), axisY);
      ticks.lineTo(xOf(db), axisY + 4);
    }
    const arrows = Skia.PathBuilder.Make();
    const y = rowY(3) + 5;
    arrows.moveTo(PL - 8, y);
    arrows.lineTo(PL - 2, y - 4);
    arrows.moveTo(PL - 8, y);
    arrows.lineTo(PL - 2, y + 4);
    arrows.moveTo(w - PR + 8, y);
    arrows.lineTo(w - PR + 2, y - 4);
    arrows.moveTo(w - PR + 8, y);
    arrows.lineTo(w - PR + 2, y + 4);
    return { ticks: ticks.build(), arrows: arrows.build() };
  }, [w, axisY]);

  return (
    <View style={{ width: w, height: h }}>
      <Canvas style={{ position: 'absolute', width: w, height: h, backgroundColor: BG }}>
        {/* The audio window: where real program material lives */}
        <RoundedRect x={xOf(-60)} y={6} width={xOf(0) - xOf(-60)} height={axisY - 8} r={4} color={withAlpha(AMBER, 0.1)} />
        {/* Full-scale ceiling — the hard wall for every INT format */}
        <RoundedRect x={xOf(0) - 0.75} y={6} width={1.5} height={axisY - 8} r={0.75} color={withAlpha(RED, 0.8)} />
        {rows.map((r, i) => {
          const x0 = Math.max(PL - 6, xOf(r.lo));
          const x1 = Math.min(w - PR + 6, xOf(r.hi));
          return (
            <Group key={r.label}>
              <RoundedRect x={x0} y={rowY(i)} width={x1 - x0} height={10} r={5}>
                <LinearGradient start={vec(x0, 0)} end={vec(x1, 0)} colors={[withAlpha(r.c, 0.16), withAlpha(r.c, 0.6)]} />
              </RoundedRect>
              <RoundedRect x={x0} y={rowY(i)} width={x1 - x0} height={10} r={5} style="stroke" strokeWidth={1} color={withAlpha(r.c, 0.7)} />
              {r.hi === 0 ? <RoundedRect x={xOf(0) - 1.5} y={rowY(i) - 2} width={3} height={14} r={1.5} color={RED} /> : null}
            </Group>
          );
        })}
        <Path path={staticPaths.ticks} color={GRID} style="stroke" strokeWidth={1} />
        <Path path={staticPaths.arrows} color={GREEN} style="stroke" strokeWidth={1.4} strokeCap="round" />
      </Canvas>
      {rows.map((r, i) => (
        <RNText key={r.label} style={{ position: 'absolute', left: 4, width: PL - 10, top: rowY(i), textAlign: 'left', fontFamily: fonts.barlowCondensedSemiBold, fontSize: 9, letterSpacing: 0.3, color: r.c === GREEN ? GREEN : '#9fb6dd' }}>
          {r.label}
        </RNText>
      ))}
      {[-200, -100, 0, 100, 200].map((db) => (
        <RNText key={db} style={{ position: 'absolute', left: xOf(db) - 20, width: 40, top: axisY + 6, textAlign: 'center', fontFamily: fonts.mono, fontSize: 9, color: AXIS_TEXT }}>
          {db > 0 ? `+${db}` : `${db}`}
        </RNText>
      ))}
      <RNText style={{ position: 'absolute', left: xOf(-30) - 44, width: 88, top: 8, textAlign: 'center', fontFamily: fonts.barlowCondensedSemiBold, fontSize: 9, color: withAlpha(AMBER, 0.85) }}>
        AUDIO WINDOW
      </RNText>
      <RNText style={{ position: 'absolute', left: xOf(0) - 2, top: axisY - 12, fontFamily: fonts.mono, fontSize: 9, color: withAlpha(RED, 0.9) }}>
        0 dBFS
      </RNText>
      <RNText style={{ position: 'absolute', right: 2, top: rowY(3), fontFamily: fonts.mono, fontSize: 9, color: GREEN }}>
        …
      </RNText>
    </View>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// MODULE 6 · 2 — FLOAT VISUALIZER (sign · exponent · mantissa, simplified)
// ═════════════════════════════════════════════════════════════════════════════

/** Conceptual decomposition used by FloatView (decimal decades, NOT IEEE-754
 *  binary fields — the host badges "SIMPLIFIED"). */
export function floatFields(value01: number): { sign: 1 | -1; exp: number; mant: number; value: number } {
  const signed = (value01 - 0.5) * 2;
  const sign: 1 | -1 = signed < 0 ? -1 : 1;
  const mag01 = Math.min(1, Math.abs(signed));
  const mag = Math.pow(10, -3 + mag01 * 3.6); // 0.001 .. ~4.0
  const exp = Math.max(-3, Math.min(0, Math.floor(Math.log10(mag))));
  const mant = mag / Math.pow(10, exp);
  return { sign, exp, mant, value: sign * mag };
}

export function FloatView({ width, value01, height = 128 }: { width: number; value01: number; height?: number }) {
  const w = width;
  const h = height;
  const f = floatFields(value01);
  const boxY = 26;
  const boxH = 46;
  const signW = 42;
  const expX = signW + 18;
  const expW = Math.max(84, (w - expX - 10) * 0.38);
  const mantX = expX + expW + 10;
  const mantW = w - mantX - 10;
  const notchW = (expW - 16) / 4;
  const activeNotch = f.exp + 3; // -3..0 → 0..3
  const mantFrac = (f.mant - 1) / 9;

  return (
    <View style={{ width: w, height: h }}>
      <Canvas style={{ position: 'absolute', width: w, height: h, backgroundColor: BG }}>
        {/* SIGN box */}
        <RoundedRect x={8} y={boxY} width={signW} height={boxH} r={7}>
          <LinearGradient start={vec(8, boxY)} end={vec(8, boxY + boxH)} colors={[PLATE_HI, PLATE_LO]} />
        </RoundedRect>
        <RoundedRect x={8} y={boxY} width={signW} height={boxH} r={7} style="stroke" strokeWidth={1.2} color={f.sign < 0 ? withAlpha(RED, 0.8) : withAlpha(GREEN, 0.8)} />
        {/* EXPONENT box + decade notches */}
        <RoundedRect x={expX} y={boxY} width={expW} height={boxH} r={7}>
          <LinearGradient start={vec(expX, boxY)} end={vec(expX, boxY + boxH)} colors={[PLATE_HI, PLATE_LO]} />
        </RoundedRect>
        <RoundedRect x={expX} y={boxY} width={expW} height={boxH} r={7} style="stroke" strokeWidth={1.2} color={withAlpha(BLUE, 0.7)} />
        {[0, 1, 2, 3].map((i) => (
          <Group key={i}>
            {i === activeNotch ? (
              <RoundedRect x={expX + 8 + i * notchW} y={boxY + 8} width={notchW - 5} height={14} r={3} color={BLUE} opacity={0.5}>
                <BlurMask blur={4} style="normal" />
              </RoundedRect>
            ) : null}
            <RoundedRect x={expX + 8 + i * notchW} y={boxY + 8} width={notchW - 5} height={14} r={3} color={i === activeNotch ? BLUE : '#1b1b21'} />
          </Group>
        ))}
        {/* MANTISSA box + sliding fill */}
        <RoundedRect x={mantX} y={boxY} width={mantW} height={boxH} r={7}>
          <LinearGradient start={vec(mantX, boxY)} end={vec(mantX, boxY + boxH)} colors={[PLATE_HI, PLATE_LO]} />
        </RoundedRect>
        <RoundedRect x={mantX} y={boxY} width={mantW} height={boxH} r={7} style="stroke" strokeWidth={1.2} color={withAlpha(AMBER, 0.7)} />
        <RoundedRect x={mantX + 8} y={boxY + 10} width={mantW - 16} height={10} r={5} color="#1b1b21" />
        <RoundedRect x={mantX + 8} y={boxY + 10} width={Math.max(4, (mantW - 16) * mantFrac)} height={10} r={5}>
          <LinearGradient start={vec(mantX + 8, 0)} end={vec(mantX + mantW - 8, 0)} colors={[withAlpha(AMBER, 0.35), AMBER]} />
        </RoundedRect>
      </Canvas>
      <RNText style={{ position: 'absolute', left: 8, top: 12, fontFamily: fonts.barlowCondensedSemiBold, fontSize: 9, letterSpacing: 0.6, color: AXIS_TEXT }}>SIGN</RNText>
      <RNText style={{ position: 'absolute', left: expX, top: 12, fontFamily: fonts.barlowCondensedSemiBold, fontSize: 9, letterSpacing: 0.6, color: AXIS_TEXT }}>EXPONENT (decade)</RNText>
      <RNText style={{ position: 'absolute', left: mantX, top: 12, fontFamily: fonts.barlowCondensedSemiBold, fontSize: 9, letterSpacing: 0.6, color: AXIS_TEXT }}>MANTISSA (slides 1→10)</RNText>
      <RNText style={{ position: 'absolute', left: 8, width: signW, top: boxY + 10, textAlign: 'center', fontFamily: fonts.mono, fontSize: 22, color: f.sign < 0 ? RED : GREEN }}>
        {f.sign < 0 ? '−' : '+'}
      </RNText>
      {[0, 1, 2, 3].map((i) => (
        <RNText key={i} style={{ position: 'absolute', left: expX + 8 + i * notchW - 3, width: notchW, top: boxY + 26, textAlign: 'center', fontFamily: fonts.mono, fontSize: 9, color: i === activeNotch ? BLUE : AXIS_TEXT }}>
          {`10${['⁻³', '⁻²', '⁻¹', '⁰'][i]}`}
        </RNText>
      ))}
      <RNText style={{ position: 'absolute', left: mantX + 8, top: boxY + 26, fontFamily: fonts.mono, fontSize: 11, color: AMBER }}>
        {f.mant.toFixed(2)}
      </RNText>
      <RNText style={{ position: 'absolute', left: 8, top: boxY + boxH + 10, fontFamily: fonts.mono, fontSize: 12.5, color: LINE }}>
        {`value = ${f.sign < 0 ? '−' : '+'}${f.mant.toFixed(2)} × 10^${f.exp}  =  ${f.value >= 0 ? '+' : ''}${f.value.toFixed(4)}`}
      </RNText>
    </View>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// MODULE 6 · 3 — GAIN ABOVE ZERO (the star)
// ═════════════════════════════════════════════════════════════════════════════

/**
 * FloatHeadroomView — the same over-zero bus drawn through two fates, side
 * by side: the FLOAT INTERNAL PATH keeps the waveform intact above the 0 dBFS
 * line (trim −gain restores it perfectly — animated), while the FIXED-POINT
 * RENDER flat-tops at full scale, and trimming afterwards only yields a
 * quieter CLIPPED wave. Float never restores what was clipped before it.
 */
export function FloatHeadroomView({
  phase,
  width,
  height = 208,
  gainDb,
  trim,
}: {
  phase: SharedValue<number>;
  width: number;
  height?: number;
  /** Push applied to the −6 dBFS mix (0..12 → bus peaks −6..+6 dBFS). */
  gainDb: number;
  /** When true, a −gain trim is applied downstream (animated). */
  trim: boolean;
}) {
  // FULL SCREEN (D35): glass-size layout painted through a scaled Group; the
  // pane plates, waves, flats and meters zoom as one picture with the labels.
  const ts = useStageTextScale();
  const w = width / ts;
  const h = height / ts;
  const paneW = (w - 24) / 2;
  const x0 = 8;
  const x1 = 16 + paneW;
  const top = 22;
  const plotH = 118;
  const bot = top + plotH;
  const mid = (top + bot) / 2;
  const half = plotH / 2 - 2;
  const DISP = 2.25; // linear display ceiling (supports +6 dBFS peaks)
  const fsOff = (1 / DISP) * half;
  const meterY = bot + 14;
  const meterH = 10;
  const sw = Math.max(1, w / 380);

  const trimSv = useSharedValue(trim ? 1 : 0);
  useEffect(() => {
    trimSv.value = withTiming(trim ? 1 : 0, { duration: 750, easing: Easing.inOut(Easing.cubic) });
  }, [trim, trimSv]);

  // ONE bus signal on ONE time base (timeBase.ts) for BOTH panes: the same
  // signal time sits at the same u in each, so the fixed pane's flat tops are
  // exactly where the float pane's peaks cross full scale, and a stretch keeps
  // its shape as it travels left (owner 2026-11-22: "Once a wave form has
  // happend, it should not become some other waveform later in time"). It
  // used to add a partial riding phase × 1.4 against one riding phase. GAIN
  // and TRIM re-process the whole window. The signal's true peak is 1, so the
  // bus peak is −6 dBFS + GAIN, as FLOAT BUS reads.
  const GRID_DT = HEADROOM_SPAN / 74;

  /** Float bus: intact wave (gain, then animated trim — restores perfectly). */
  const floatPath = useDerivedValue(() => {
    const gLin = Math.pow(10, gainDb / 20);
    const tLin = Math.pow(10, (-gainDb * trimSv.value) / 20);
    const pts = rigidTrace(phase.value, HEADROOM_SPAN, 1, GRID_DT, (_j, th) => headroomAt(th, gLin, tLin).float);
    const p = Skia.PathBuilder.Make();
    for (let i = 0; i < pts.length; i += 2) {
      const x = x0 + pts[i] * paneW;
      const y = mid - (pts[i + 1] / DISP) * half;
      if (i === 0) p.moveTo(x, y);
      else p.lineTo(x, y);
    }
    return p.build();
  }, [phase, gainDb, trimSv, paneW, mid, half]);

  /** Fixed render: clamped at full scale FIRST, then trimmed — still flat. */
  const fixedPath = useDerivedValue(() => {
    const gLin = Math.pow(10, gainDb / 20);
    const tLin = Math.pow(10, (-gainDb * trimSv.value) / 20);
    const pts = rigidTrace(phase.value, HEADROOM_SPAN, 1, GRID_DT, (_j, th) => headroomAt(th, gLin, tLin).fixed);
    const p = Skia.PathBuilder.Make();
    for (let i = 0; i < pts.length; i += 2) {
      const x = x1 + pts[i] * paneW;
      const y = mid - (pts[i + 1] / DISP) * half;
      if (i === 0) p.moveTo(x, y);
      else p.lineTo(x, y);
    }
    return p.build();
  }, [phase, gainDb, trimSv, paneW, mid, half]);

  /** The fixed pane's flattened segments, highlighted red (persist post-trim). */
  const fixedClip = useDerivedValue(() => {
    const gLin = Math.pow(10, gainDb / 20);
    const tLin = Math.pow(10, (-gainDb * trimSv.value) / 20);
    // The untrimmed bus value at each vertex: over full scale = flattened.
    const pts = rigidTrace(phase.value, HEADROOM_SPAN, 1, GRID_DT, (_j, th) => headroomAt(th, gLin, 1).float);
    const p = Skia.PathBuilder.Make();
    let inSeg = false;
    for (let i = 0; i < pts.length; i += 2) {
      const raw = pts[i + 1];
      const x = x1 + pts[i] * paneW;
      if (Math.abs(raw) > 1) {
        const y = mid - ((Math.sign(raw) * tLin) / DISP) * half;
        if (!inSeg) {
          p.moveTo(x, y);
          inSeg = true;
        } else p.lineTo(x, y);
      } else inSeg = false;
    }
    return p.build();
  }, [phase, gainDb, trimSv, paneW, mid, half]);

  /** Meter fills (animate through the trim). */
  const meterDb = (db: number) => Math.max(0.02, Math.min(1, (db + 24) / 33));
  const floatMeter = useDerivedValue(() => {
    const db = -6 + gainDb * (1 - trimSv.value);
    const p = Skia.PathBuilder.Make();
    p.addRRect(Skia.RRectXY(Skia.XYWHRect(x0, meterY, paneW * Math.max(0.02, Math.min(1, (db + 24) / 33)), meterH), 3, 3));
    return p.build();
  }, [gainDb, trimSv, paneW, meterY]);
  const fixedMeter = useDerivedValue(() => {
    const db = Math.min(0, -6 + gainDb) - gainDb * trimSv.value;
    const p = Skia.PathBuilder.Make();
    p.addRRect(Skia.RRectXY(Skia.XYWHRect(x1, meterY, paneW * Math.max(0.02, Math.min(1, (db + 24) / 33)), meterH), 3, 3));
    return p.build();
  }, [gainDb, trimSv, paneW, meterY]);

  const statics = useMemo(() => {
    const fs = Skia.PathBuilder.Make();
    for (const px of [x0, x1]) {
      fs.moveTo(px, mid - fsOff);
      fs.lineTo(px + paneW, mid - fsOff);
      fs.moveTo(px, mid + fsOff);
      fs.lineTo(px + paneW, mid + fsOff);
    }
    const zeroMarks = Skia.PathBuilder.Make();
    for (const px of [x0, x1]) {
      const zx = px + paneW * meterDb(0);
      zeroMarks.moveTo(zx, meterY - 3);
      zeroMarks.lineTo(zx, meterY + meterH + 3);
    }
    // Clip region for the "over full scale" amber highlight (float pane).
    const overClip = Skia.PathBuilder.Make();
    overClip.addRect(Skia.XYWHRect(x0, top, paneW, mid - fsOff - top));
    overClip.addRect(Skia.XYWHRect(x0, mid + fsOff, paneW, bot - (mid + fsOff)));
    return { fs: fs.build(), zeroMarks: zeroMarks.build(), overClip: overClip.build() };
  }, [x0, x1, paneW, mid, fsOff, top, bot, meterY]);

  const busDb = -6 + gainDb;
  const floatOver = busDb > 0.01 && !trim;

  return (
    <View style={{ width, height }}>
      <Canvas style={{ position: 'absolute', width, height, backgroundColor: BG }}>
        <Group transform={[{ scale: ts }]}>
        {/* Pane plates */}
        {[x0, x1].map((px) => (
          <RoundedRect key={px} x={px - 3} y={top - 4} width={paneW + 6} height={plotH + 8} r={7} style="stroke" strokeWidth={1} color={GHOST} />
        ))}
        {/* 0 dBFS lines */}
        <Path path={statics.fs} color={withAlpha(RED, 0.8)} style="stroke" strokeWidth={1.1}>
          <DashPathEffect intervals={[5, 4]} />
        </Path>
        {/* FLOAT pane: intact wave (blue → green as the trim restores it) */}
        <GlowStroke path={floatPath} color={trim ? GREEN : BLUE} width={1.9 * sw} />
        {/* Over-zero portion highlighted amber (clipped region of the display) */}
        <Group clip={statics.overClip}>
          <Path path={floatPath} color={AMBER} style="stroke" strokeWidth={2.4 * sw} strokeCap="round" />
        </Group>
        {/* FIXED pane: flat-topped wave + red flats */}
        <GlowStroke path={fixedPath} color={AMBER} width={1.9 * sw} />
        <Path path={fixedClip} color={RED} style="stroke" strokeWidth={3 * sw} strokeCap="round" />
        {/* Meters */}
        {[x0, x1].map((px) => (
          <RoundedRect key={`m${px}`} x={px} y={meterY} width={paneW} height={meterH} r={3} color="#17171c" />
        ))}
        {/* Amplitude ramp across each meter's full track (blue at silence →
            red at full scale), so the fill's tip is the true level colour.
            METER_RAMP is ordered loud→quiet, so run the axis right→left. */}
        <Path path={floatMeter} opacity={0.9}>
          <LinearGradient start={vec(x0 + paneW, 0)} end={vec(x0, 0)} colors={METER_RAMP} />
        </Path>
        <Path path={fixedMeter} opacity={0.9}>
          <LinearGradient start={vec(x1 + paneW, 0)} end={vec(x1, 0)} colors={METER_RAMP} />
        </Path>
        <Path path={statics.zeroMarks} color={withAlpha(RED, 0.85)} style="stroke" strokeWidth={1.2} />
        </Group>
      </Canvas>
      <SText style={{ position: 'absolute', left: x0, width: paneW, top: 6, fontFamily: fonts.barlowCondensedSemiBold, fontSize: 9.5, letterSpacing: 0.6, color: trim ? GREEN : BLUE }}>
        FLOAT INTERNAL PATH
      </SText>
      <SText style={{ position: 'absolute', left: x1, width: paneW, top: 6, fontFamily: fonts.barlowCondensedSemiBold, fontSize: 9.5, letterSpacing: 0.6, color: AXIS_TEXT }}>
        FIXED-POINT RENDER (24-BIT)
      </SText>
      {/* In the FIXED pane, above its line: nothing there ever rises past full
          scale (it flat-tops), so the label never sits on the wave — in the
          float pane the over-zero crests ran through it (art grading 2026-10-16). */}
      <SText style={{ position: 'absolute', left: x1 + paneW - 44, width: 40, textAlign: 'right', top: mid - fsOff - 14, fontFamily: fonts.mono, fontSize: 9, color: withAlpha(RED, 0.85) }}>
        0 dBFS
      </SText>
      <SText style={{ position: 'absolute', left: x0, width: paneW, top: meterY + meterH + 4, fontFamily: fonts.mono, fontSize: 9, color: floatOver ? AMBER : GREEN }}>
        {trim ? `restored: ${(-6).toFixed(1)} dBFS — intact` : `bus peak: ${busDb >= 0 ? '+' : ''}${busDb.toFixed(1)} dBFS`}
      </SText>
      <SText style={{ position: 'absolute', left: x1, width: paneW, top: meterY + meterH + 4, fontFamily: fonts.mono, fontSize: 9, color: busDb > 0.01 ? RED : GREEN }}>
        {busDb > 0.01 ? (trim ? 'quieter — still clipped' : 'flat-topped at 0.0 dBFS') : `peak: ${busDb.toFixed(1)} dBFS`}
      </SText>
    </View>
  );
}
