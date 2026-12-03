/**
 * fxViz — the shared TEACHING VISUALS for the effect labs (v4 MASTER Pillar B).
 *
 * Success target (owner 2026-07-26): each lab's hero visual conveys THE concept.
 * One visual grammar everywhere so students transfer skills between labs:
 *   • AMBER   = the processed/designed result (what the effect does)
 *   • DIM     = the reference (flat / dry / before)
 *   • Dashed  = a limit/threshold (ceiling, threshold, RT60 marker)
 *
 * HONESTY (§1.7): every curve is computed from the SAME parameters (and the
 * same formulas) that drive the native DSP — badged "DESIGNED RESPONSE —
 * ANALYTIC" by the screens. The GR meters are the one LIVE element: they read
 * the real measured gain reduction from the engine (fxGrStatus), never a
 * simulated needle.
 */
import { Fragment, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '../../theme/tokens';
import { ECHO_SPAN_MS, RESPONSE_SAMPLES, bandwidthOctFromQ, fmt2sig, responseSampleFreqs } from './sliderMaps';

const FS = 48000; // display-eval sample rate (matches the engine default)
const PI = Math.PI;

// ─────────────────────────────────────────────── JS mirrors of the DSP math ──
type Coeffs = { b0: number; b1: number; b2: number; a1: number; a2: number };

/** |H(e^jω)| in dB for one biquad. */
function biquadMagDb(c: Coeffs, f: number, fs = FS): number {
  const w = (2 * PI * f) / fs;
  const cos1 = Math.cos(w), sin1 = Math.sin(w);
  const cos2 = Math.cos(2 * w), sin2 = Math.sin(2 * w);
  const nr = c.b0 + c.b1 * cos1 + c.b2 * cos2;
  const ni = -(c.b1 * sin1 + c.b2 * sin2);
  const dr = 1 + c.a1 * cos1 + c.a2 * cos2;
  const di = -(c.a1 * sin1 + c.a2 * sin2);
  const mag2 = (nr * nr + ni * ni) / Math.max(dr * dr + di * di, 1e-24);
  return 10 * Math.log10(Math.max(mag2, 1e-12));
}

// RBJ designs — EXACT mirrors of Biquad.hpp (keep in lockstep).
export function rbjPeaking(f0: number, q: number, gainDb: number, fs = FS): Coeffs {
  const A = Math.pow(10, gainDb / 40);
  const w = (2 * PI * f0) / fs, cw = Math.cos(w), sw = Math.sin(w);
  const alpha = sw / (2 * q);
  const a0 = 1 + alpha / A;
  return {
    b0: (1 + alpha * A) / a0, b1: (-2 * cw) / a0, b2: (1 - alpha * A) / a0,
    a1: (-2 * cw) / a0, a2: (1 - alpha / A) / a0,
  };
}
export function rbjLowShelf(f0: number, q: number, gainDb: number, fs = FS): Coeffs {
  const A = Math.pow(10, gainDb / 40);
  const w = (2 * PI * f0) / fs, cw = Math.cos(w), sw = Math.sin(w);
  const alpha = sw / (2 * q);
  const tsa = 2 * Math.sqrt(A) * alpha;
  const a0 = A + 1 + (A - 1) * cw + tsa;
  return {
    b0: (A * (A + 1 - (A - 1) * cw + tsa)) / a0,
    b1: (2 * A * (A - 1 - (A + 1) * cw)) / a0,
    b2: (A * (A + 1 - (A - 1) * cw - tsa)) / a0,
    a1: (-2 * (A - 1 + (A + 1) * cw)) / a0,
    a2: (A + 1 + (A - 1) * cw - tsa) / a0,
  };
}
export function rbjHighShelf(f0: number, q: number, gainDb: number, fs = FS): Coeffs {
  const A = Math.pow(10, gainDb / 40);
  const w = (2 * PI * f0) / fs, cw = Math.cos(w), sw = Math.sin(w);
  const alpha = sw / (2 * q);
  const tsa = 2 * Math.sqrt(A) * alpha;
  const a0 = A + 1 - (A - 1) * cw + tsa;
  return {
    b0: (A * (A + 1 + (A - 1) * cw + tsa)) / a0,
    b1: (-2 * A * (A - 1 + (A + 1) * cw)) / a0,
    b2: (A * (A + 1 + (A - 1) * cw - tsa)) / a0,
    a1: (2 * (A - 1 - (A + 1) * cw)) / a0,
    a2: (A + 1 - (A - 1) * cw - tsa) / a0,
  };
}
export function rbjLowPass(f0: number, q: number, fs = FS): Coeffs {
  const w = (2 * PI * f0) / fs, cw = Math.cos(w), sw = Math.sin(w);
  const alpha = sw / (2 * q);
  const a0 = 1 + alpha;
  return {
    b0: (1 - cw) / 2 / a0, b1: (1 - cw) / a0, b2: (1 - cw) / 2 / a0,
    a1: (-2 * cw) / a0, a2: (1 - alpha) / a0,
  };
}
/** Butterworth HP via the analog prototype (mirror of Biquad::highpass). */
export function butterworthHighPassDb(f0: number, f: number): number {
  const r = f / f0;
  const r4 = Math.pow(r, 4);
  return 10 * Math.log10(Math.max(r4 / (1 + r4), 1e-12));
}

export type EqBandSpec = {
  type: 'off' | 'peak' | 'lowShelf' | 'highShelf' | 'lowPass' | 'highPass';
  freq: number;
  q: number;
  gainDb: number;
};

/** Total EQ magnitude (dB) at f for a set of bands — the displayed EQ curve. */
export function eqResponseDb(bands: EqBandSpec[], f: number): number {
  let db = 0;
  for (const b of bands) {
    switch (b.type) {
      case 'peak': db += biquadMagDb(rbjPeaking(b.freq, b.q, b.gainDb), f); break;
      case 'lowShelf': db += biquadMagDb(rbjLowShelf(b.freq, b.q, b.gainDb), f); break;
      case 'highShelf': db += biquadMagDb(rbjHighShelf(b.freq, b.q, b.gainDb), f); break;
      case 'lowPass': db += biquadMagDb(rbjLowPass(b.freq, b.q), f); break;
      case 'highPass': db += butterworthHighPassDb(b.freq, f); break;
      default: break;
    }
  }
  return db;
}

/** Comb response (dB) of dry+delayed mix with feedback — flanger/chorus/delay.
 *  H = (1−mix) + mix·e^(−jωτ)/(1 − fb·e^(−jωτ)). */
export function combResponseDb(delayMs: number, mix: number, feedback: number, f: number): number {
  const w = 2 * PI * f * (delayMs / 1000);
  const er = Math.cos(w), ei = -Math.sin(w);
  // wet = e^{-jwτ} / (1 − fb·e^{-jwτ})
  const dr = 1 - feedback * er, di = -feedback * ei;
  const den = Math.max(dr * dr + di * di, 1e-12);
  const wr = (er * dr + ei * di) / den;
  const wi = (ei * dr - er * di) / den;
  const hr = 1 - mix + mix * wr;
  const hi = mix * wi;
  return 10 * Math.log10(Math.max(hr * hr + hi * hi, 1e-12));
}

/** Phaser response (dB): N first-order all-passes (corner fc) mixed with dry.
 *  Per-stage phase φ = −2·atan(f/fc) (analog form — matches the DSP design). */
export function phaserResponseDb(fc: number, stages: number, mix: number, f: number): number {
  const phi = -2 * stages * Math.atan(f / fc);
  const hr = 1 - mix + mix * Math.cos(phi);
  const hi = mix * Math.sin(phi);
  return 10 * Math.log10(Math.max(hr * hr + hi * hi, 1e-12));
}

// JS mirrors of the distortion shapers (Effects.hpp — keep in lockstep).
export function distShape(x: number, type: 'hard' | 'soft' | 'tube'): number {
  switch (type) {
    case 'hard': return x > 1 ? 1 : x < -1 ? -1 : x;
    case 'soft': return Math.tanh(x);
    case 'tube': return Math.tanh(x + 0.4) - Math.tanh(0.4);
  }
}

// ────────────────────────────────────────────────────── shared chart chrome ──
// Visual standards 2026-07-29, rule 2: abstract data stays geometric but gets
// STYLED — glow strokes, gradient underfills, weight hierarchy. Never
// hairline-on-black. Palette is the shared lab grammar.
const W = 320;
const W_CARD = W; // DecayCurveGraph's default box (it shadows W with its own width)
const AMBER = colors.amber; // processed / designed result
const AMBER_HI = '#ffd35e'; // hot end of the amber ramp (glow tips, cores)
const AMBER_LO = '#f09e1a'; // deep end of the amber ramp
const RED = '#ff6b5e'; // problem (anti-phase / cancellation)
const DIM = '#9a9ca8'; // reference (flat / dry / before)
const GRID = '#333846'; // graticule lines
const AXIS = '#5a6376'; // zero/base reference line — brighter than GRID
const FRAME = '#262b36'; // plot-frame hairline
const BG = '#0c0c0f'; // plot panel fill (sits inside the labs' dark panels)

function logX(f: number, fLo: number, fHi: number, padL: number, padR: number): number {
  const t = (Math.log10(f) - Math.log10(fLo)) / (Math.log10(fHi) - Math.log10(fLo));
  return padL + t * (W - padL - padR);
}

/** Frequency ticks used by every log-axis chart (consistent grammar). */
const FREQ_TICKS = [50, 200, 1000, 5000, 20000];
const fmtF = (f: number) => (f >= 1000 ? `${f / 1000}k` : `${f}`);
const MONO = fonts.mono; // axis tick / readout label face

// ── ResponseCurveGraph geometry (pixel units, legibility pass 2026-09-26) ──
// The graph used to be a 320-unit viewBox in a 100%-wide SVG ("meet"): at
// any width ≥ 320 it drew at exactly 1:1, so its 8-unit tick labels were 8 px
// on the glass AND 8 px in FULL SCREEN — the picture never grew. It now draws
// at the pixel width it is given: the 320-unit x-geometry scaled by
// `width ÷ 320` (so hosts that share the axis — MultiBand's node overlay, the
// Camera Analogy's room scene — stay pixel-aligned by scaling the same way),
// heights in pixels, and the labels ≥ 9 pt that grow with the width.
export const RESPONSE_GRAPH_REF_W = W;
export const RESPONSE_GRAPH_PAD = 8;
/** Label floor — the owner's 9 pt minimum on every lab display. */
const TICK_FONT = 9;
const RCG_PAD_B = 14; // axis strip height at 1× (scales with the text)
/** Horizontal scale: how much wider than the 320-unit reference the graph is drawn. */
export const responseGraphScale = (width: number): number => Math.max(0.5, width / W);
/** Text scale: never below 1 — a narrow graph keeps 9 pt labels, a wide one grows them. */
export const responseGraphTextScale = (width: number): number => Math.max(1, responseGraphScale(width));
/** Height of the frequency-label strip under the plot at this width. */
export const responseGraphPadB = (width: number): number => Math.round(RCG_PAD_B * responseGraphTextScale(width));
/** Pixel x of frequency `f` on a graph drawn `width` wide. */
export const responseGraphX = (f: number, width: number): number =>
  responseGraphScale(width) * logX(Math.max(1, f), 20, 20000, RESPONSE_GRAPH_PAD, RESPONSE_GRAPH_PAD);
/** Inverse of responseGraphX (clamped to the 20 Hz–20 kHz axis). */
export const responseGraphF = (xPx: number, width: number): number => {
  const x = xPx / responseGraphScale(width);
  const t = (x - RESPONSE_GRAPH_PAD) / (W - 2 * RESPONSE_GRAPH_PAD);
  return Math.max(20, Math.min(20000, 20 * Math.pow(10, t * 3)));
};
/** Pixel y of `db` on a plot `plotH` tall (mirrors the graph's own yAt). */
export const responseGraphY = (db: number, plotH: number, dbRange: number): number =>
  plotH / 2 - (Math.max(-dbRange, Math.min(dbRange, db)) / dbRange) * (plotH / 2 - 8);
/** Inverse of responseGraphY. */
export const responseGraphDb = (yPx: number, plotH: number, dbRange: number): number =>
  Math.max(-dbRange, Math.min(dbRange, ((plotH / 2 - yPx) / (plotH / 2 - 8)) * dbRange));

/** Rounded plot panel + hairline frame — shared chrome under every graph. */
function PlotFrame({ w, h, s = 1 }: { w: number; h: number; s?: number }) {
  // `s` = the drawing scale (FULL SCREEN parity pass 2026-09-26): the corner
  // radius and the hairline grow with the picture like everything else.
  return (
    <>
      <Rect x={0} y={0} width={w} height={h} rx={8 * s} fill={BG} />
      <Rect x={0.5 * s} y={0.5 * s} width={w - s} height={h - s} rx={7.5 * s} stroke={FRAME} strokeWidth={1 * s} fill="none" />
    </>
  );
}

/** SVG take on the house GlowStroke: wide translucent halo + crisp core. */
function GlowPath({ d, color = AMBER, width = 2.2 }: { d: string; color?: string; width?: number }) {
  return (
    <>
      <Path d={d} stroke={color} strokeWidth={width * 3.2} strokeOpacity={0.2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Path d={d} stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </>
  );
}

// ───────────────────────────────────────────────── ResponseCurveGraph ──
export type ResponseCurve = {
  /** dB at frequency f. */
  at: (f: number) => number;
  emphasis: 'main' | 'ref' | 'ghost'; // amber · dim solid · dim ghost
  label?: string;
  /** Per-curve colour override (owner 2026-08-07). Multi-band displays give
   *  EVERY band its own MIDI level colour, so one loud band can no longer
   *  dictate the colour of the whole plot. Omitted ⇒ the emphasis default. */
  color?: string;
  /** The curve repeats every `periodHz` in LINEAR frequency (a comb: 1/delay).
   *  On a log axis its notches crowd closer than a pixel, and point sampling
   *  then aliases into random-height spikes (the chorus graph, grading
   *  2026-10-16). With this set, every pixel column draws the TRUE min..max
   *  the curve covers inside it — a single line where the notches resolve, a
   *  solid band where they are denser than the screen. */
  periodHz?: number;
};

/** Column-exact min/max outline of a periodic curve (see ResponseCurve.periodHz):
 *  `d` is the closed band (top L→R, bottom R→L), `top` the upper edge alone. */
function periodicBandPath(
  at: (f: number) => number,
  periodHz: number,
  x0: number,
  x1: number,
  fAtX: (x: number) => number,
  yAt: (db: number) => number,
): { d: string; top: string } {
  // One whole period, finely: what any column spanning ≥ a period contains.
  let pMin = Infinity;
  let pMax = -Infinity;
  for (let k = 0; k < 256; k++) {
    const v = at(periodHz * (1 + (k + 0.5) / 256));
    if (v < pMin) pMin = v;
    if (v > pMax) pMax = v;
  }
  const tops: string[] = [];
  const bots: string[] = [];
  for (let x = x0; x < x1; x += 1) {
    const fa = fAtX(x);
    const fb = fAtX(Math.min(x + 1, x1));
    let lo = Infinity;
    let hi = -Infinity;
    if (fb - fa >= periodHz) {
      lo = pMin;
      hi = pMax;
    } else {
      const n = Math.min(128, Math.max(2, Math.ceil((48 * (fb - fa)) / periodHz) + 1));
      for (let k = 0; k <= n; k++) {
        const v = at(fa + ((fb - fa) * k) / n);
        if (v < lo) lo = v;
        if (v > hi) hi = v;
      }
    }
    const xm = Math.min(x + 0.5, x1).toFixed(1);
    tops.push(`${xm} ${yAt(hi).toFixed(1)}`);
    bots.push(`${xm} ${yAt(lo).toFixed(1)}`);
  }
  const top = `M${tops.join(' L')}`;
  return { d: `${top} L${bots.reverse().join(' L')} Z`, top };
}

/** Log-frequency magnitude chart (20 Hz–20 kHz), ±`dbRange` dB. The workhorse:
 *  EQ curves, comb sweeps, phaser notches, filter shapes. */
export function ResponseCurveGraph({
  curves,
  dbRange = 18,
  height = 150,
  totalHeight,
  width,
  mainColor,
  samples = RESPONSE_SAMPLES,
  focusHz,
  band,
}: {
  curves: ResponseCurve[];
  dbRange?: number;
  /** PLOT height in px (the frequency-label strip is added under it). */
  height?: number;
  /** Alternatively the WHOLE graph's height — plot + label strip — for a host
   *  that hands the graph a box to fill (a rack glass, an ExpandableFigure).
   *  Wins over `height` when given. */
  totalHeight?: number;
  /** Pixel width to draw at. Omitted ⇒ measured from the parent (one layout
   *  pass; the graph reserves its height and paints on the next frame). Pass
   *  it when you know it — a rack stage's `w` — so nothing waits. */
  width?: number;
  /** Overrides the amber of the MAIN trace + its underfill (EQ Lab MIDI level
   *  colouring, owner 2026-08-07). Omitted ⇒ the house amber. */
  mainColor?: string;
  /** Points along the log axis (default 384, was 96 — a narrow notch fell
   *  between samples). A comb with notches every few hundred Hz needs more
   *  or its notches alias away. */
  samples?: number;
  /** Exact frequencies to sample as well (band centres), so a notch or a
   *  narrow bell draws its full depth at every FREQ (slider pass 2026-10-14). */
  focusHz?: readonly number[];
  /** The edited band's marker (slider pass 2026-10-14): a vertical line at
   *  `f` and, with `q`, its −3 dB bandwidth shaded — so FREQ and Q visibly
   *  move something even at 0 dB gain (the start state). */
  band?: { f: number; q?: number; color?: string };
}) {
  const [measured, setMeasured] = useState(0);
  const gw = width ?? measured;
  const s = responseGraphScale(gw || W); // x-geometry scale
  const ts = responseGraphTextScale(gw || W); // label scale (≥ 1)
  const padB = responseGraphPadB(gw || W);
  const H = totalHeight != null ? Math.max(40, totalHeight - padB) : height;
  const padL = RESPONSE_GRAPH_PAD * s;
  const padR = RESPONSE_GRAPH_PAD * s;
  const xAt = (f: number) => s * logX(f, 20, 20000, RESPONSE_GRAPH_PAD, RESPONSE_GRAPH_PAD);
  const yAt = (db: number) => responseGraphY(db, H, dbRange);
  const paths = useMemo(
    () =>
      curves.map((c) => {
        if (c.periodHz && c.periodHz > 0 && gw > 0) {
          const band = periodicBandPath(c.at, c.periodHz, padL, gw - padR, (x) => responseGraphF(x, gw), yAt);
          const fill = c.emphasis === 'main' ? `${band.top} L${(gw - padR).toFixed(1)} ${H - 1} L${padL.toFixed(1)} ${H - 1}Z` : '';
          return { d: band.d, fill, band: true };
        }
        const freqs = responseSampleFreqs(samples, focusHz); // 20 → 20k log (+ band centres)
        let d = '';
        for (let i = 0; i < freqs.length; i++) {
          const f = freqs[i];
          const x = xAt(f);
          d += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${yAt(c.at(f)).toFixed(1)}`;
        }
        // Underfill for the main trace: close the curve down to the plot floor.
        const fill = c.emphasis === 'main' ? `${d}L${(gw - padR).toFixed(1)} ${H - 1} L${padL.toFixed(1)} ${H - 1}Z` : '';
        return { d, fill, band: false };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [curves, dbRange, H, gw, samples, focusHz?.join(',')],
  );
  if (!gw) {
    // Reserve the box, measure once, paint on the next frame.
    return <View style={{ width: '100%', height: H + padB }} onLayout={(e) => setMeasured(Math.round(e.nativeEvent.layout.width))} />;
  }
  const fs = TICK_FONT * ts;
  // Keep an edge label ("20k" under the last tick) inside the graph: a mono
  // glyph is ~0.62 em wide, so clamp the label centre by its own half-width.
  const labelX = (f: number) => {
    const half = 0.62 * fs * fmtF(f).length * 0.5 + 1;
    return Math.min(Math.max(xAt(f), half), gw - half);
  };
  return (
    <View style={width == null ? { width: '100%' } : undefined} onLayout={width == null ? (e) => setMeasured(Math.round(e.nativeEvent.layout.width)) : undefined}>
    <Svg accessibilityElementsHidden importantForAccessibility="no-hide-descendants" width={gw} height={H + padB} viewBox={`0 0 ${gw} ${H + padB}`}>
      <Defs>
        <LinearGradient id="fxRcgFill" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={AMBER} stopOpacity={0.3} />
          <Stop offset="1" stopColor={AMBER} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      {/* Chrome scales with `ts` too (parity pass 2026-09-26): grid, axis,
          tick marks and corners are 2×/3× in FULL SCREEN, not phone-sized
          hairlines on a doubled plot. */}
      <PlotFrame w={gw} h={H} s={ts} />
      {FREQ_TICKS.map((f) => (
        <Line key={`g${f}`} x1={xAt(f)} y1={4 * ts} x2={xAt(f)} y2={H - 4 * ts} stroke={GRID} strokeWidth={0.75 * ts} />
      ))}
      {[dbRange / 2, -dbRange / 2].map((db) => (
        <Line key={db} x1={padL} y1={yAt(db)} x2={gw - padR} y2={yAt(db)} stroke={GRID} strokeWidth={0.6 * ts} />
      ))}
      {curves.map((c, i) =>
        c.emphasis === 'main' && paths[i].fill ? (
          mainColor ? (
            <Path key={`f${i}`} d={paths[i].fill} fill={mainColor} fillOpacity={0.16} />
          ) : (
            <Path key={`f${i}`} d={paths[i].fill} fill="url(#fxRcgFill)" />
          )
        ) : null,
      )}
      {band && band.f >= 20 && band.f <= 20000 ? (() => {
        // The edited band: −3 dB bandwidth shaded (f·2^(±bw/2)), centre line dashed.
        const bc = band.color ?? AMBER;
        const half = band.q != null ? bandwidthOctFromQ(band.q) / 2 : 0;
        const x0 = xAt(Math.max(20, band.f / Math.pow(2, half)));
        const x1 = xAt(Math.min(20000, band.f * Math.pow(2, half)));
        const xc = xAt(band.f);
        return (
          <>
            {half > 0 ? <Rect x={x0} y={4 * ts} width={Math.max(1, x1 - x0)} height={H - 8 * ts} fill={bc} fillOpacity={0.1} /> : null}
            <Line x1={xc} y1={4 * ts} x2={xc} y2={H - 4 * ts} stroke={bc} strokeWidth={1.2 * ts} strokeOpacity={0.75} strokeDasharray={`${4 * ts} ${3 * ts}`} />
          </>
        );
      })() : null}
      {/* 0 dB reference — deliberately brighter than the rest of the graticule */}
      <Line x1={padL} y1={H / 2} x2={gw - padR} y2={H / 2} stroke={AXIS} strokeWidth={1.1 * ts} />
      {curves.map((c, i) =>
        c.emphasis === 'main' ? null : (
          <Path
            key={i}
            d={paths[i].d}
            stroke={c.color ?? DIM}
            // A colour-carrying curve is a real reading, not chrome — draw it
            // solid and legible rather than dim/dashed.
            strokeWidth={(c.color ? 1.6 : c.emphasis === 'ref' ? 1.2 : 1) * ts}
            strokeOpacity={c.color ? 0.95 : c.emphasis === 'ref' ? 0.9 : 0.7}
            strokeDasharray={!c.color && c.emphasis === 'ghost' ? `${4 * ts} ${3 * ts}` : undefined}
            fill="none"
          />
        ),
      )}
      {curves.map((c, i) =>
        c.emphasis === 'main' ? (
          <Fragment key={`m${i}`}>
            {/* A periodic band is SOLID where its notches outrun the pixels. */}
            {paths[i].band ? <Path d={paths[i].d} fill={c.color ?? mainColor ?? AMBER} fillOpacity={0.6} /> : null}
            <GlowPath d={paths[i].d} color={c.color ?? mainColor} width={2.2 * ts} />
          </Fragment>
        ) : null,
      )}
      {FREQ_TICKS.map((f) => (
        <Line key={`t${f}`} x1={xAt(f)} y1={H - 4 * ts} x2={xAt(f)} y2={H} stroke={DIM} strokeWidth={1 * ts} strokeOpacity={0.55} />
      ))}
      {FREQ_TICKS.map((f) => (
        <SvgText key={f} x={labelX(f)} y={H + 11 * ts} fill={colors.textSub} fontSize={fs} fontFamily={MONO} textAnchor="middle">
          {fmtF(f)}
        </SvgText>
      ))}
    </Svg>
    </View>
  );
}

// ───────────────────────────────────────────────── TransferCurveGraph ──
/** Dynamics transfer curve: input dB → output dB (−60..0 both axes), with the
 *  unity line dim behind. Mode shapes: compressor knee, gate floor, limiter
 *  ceiling — the ONE picture that explains all three dynamics processors. */
export function TransferCurveGraph({
  mode,
  thresholdDb,
  ratio = 4,
  rangeDb = -40,
  ceilingDb = -12,
  makeupDb = 0,
  sourcePeakDb,
}: {
  mode: 'compressor' | 'gate' | 'limiter';
  thresholdDb: number;
  ratio?: number;
  rangeDb?: number;
  ceilingDb?: number;
  makeupDb?: number;
  /** The lab source's peak level. When given, the curve marks WHERE that
   *  source lands on the law and what the law does to it (owner 2026-09-12:
   *  "designed response should be set for the most valuable visual for the
   *  user to learn"). Without it the curve is a correct but abstract shape —
   *  it never tells a beginner whether THEIR signal is over the threshold,
   *  which is the one question this lab asks them. */
  sourcePeakDb?: number;
}) {
  const H = 170;
  const pad = 22;
  const xAt = (dbIn: number) => pad + ((dbIn + 60) / 60) * (W - pad - 8);
  const yAt = (dbOut: number) => 8 + (1 - (dbOut + 60) / 60) * (H - 8 - pad);
  const outAt = (dbIn: number): number => {
    if (mode === 'compressor') {
      const over = dbIn - thresholdDb;
      return (over > 0 ? thresholdDb + over / ratio : dbIn) + makeupDb;
    }
    if (mode === 'limiter') return Math.min(dbIn, ceilingDb);
    // gate: below threshold the output drops by the range (floor); hard curve
    return dbIn < thresholdDb ? Math.max(dbIn + rangeDb, -90) : dbIn;
  };
  // The curve is CLIPPED at the plot floor, never flattened onto it (grading
  // fix 2026-10-16): a gate's closed region runs out = in + range, parallel to
  // unity and mostly BELOW −60 — drawn clamped it read as a flat floor line,
  // a different law. The threshold itself is sampled exactly so the cliff is
  // vertical. `fillD` (the underfill) may stay clamped: it has no height there.
  const { path, fillD } = useMemo(() => {
    const ins: number[] = [];
    for (let i = 0; i <= 96; i++) ins.push(-60 + (i / 96) * 60);
    if (thresholdDb > -60 && thresholdDb < 0) ins.push(thresholdDb - 1e-3, thresholdDb);
    ins.sort((a, b) => a - b);
    let d = '';
    let f = '';
    let down = false;
    let prevIn = ins[0];
    let prevOut = outAt(ins[0]);
    for (let i = 0; i < ins.length; i++) {
      const dbIn = ins[i];
      const out = outAt(dbIn);
      f += `${i === 0 ? 'M' : 'L'}${xAt(dbIn).toFixed(1)} ${yAt(Math.max(out, -60)).toFixed(1)}`;
      if (out >= -60) {
        if (!down) {
          // Re-entering through the floor: start exactly where the law crosses −60.
          const x0 = i === 0 || prevOut >= -60 ? xAt(dbIn) : xAt(prevIn + ((dbIn - prevIn) * (-60 - prevOut)) / (out - prevOut));
          d += `M${x0.toFixed(1)} ${yAt(i === 0 ? out : -60).toFixed(1)}`;
          if (i !== 0) d += `L${xAt(dbIn).toFixed(1)} ${yAt(out).toFixed(1)}`;
          down = true;
        } else {
          d += `L${xAt(dbIn).toFixed(1)} ${yAt(out).toFixed(1)}`;
        }
      } else if (down) {
        const xc = xAt(prevIn + ((dbIn - prevIn) * (-60 - prevOut)) / (out - prevOut));
        d += `L${xc.toFixed(1)} ${yAt(-60).toFixed(1)}`;
        down = false;
      }
      prevIn = dbIn;
      prevOut = out;
    }
    return { path: d, fillD: f };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, thresholdDb, ratio, rangeDb, ceilingDb, makeupDb]);
  /** Gate only: the closed side's law runs below the plot — say where. */
  const offPlot = mode === 'gate' && outAt(-60) < -60;
  const markerDb = mode === 'limiter' ? ceilingDb : thresholdDb;
  const plotB = H - pad + 8; // plot panel bottom
  // Soft shading over the zone where the processor actually acts.
  const zoneX0 = mode === 'gate' ? xAt(-60) : xAt(markerDb);
  const zoneX1 = mode === 'gate' ? xAt(markerDb) : xAt(0);
  return (
    <Svg accessibilityElementsHidden importantForAccessibility="no-hide-descendants" width="100%" height={H} viewBox={`0 0 ${W} ${H}`}>
      <Defs>
        <LinearGradient id="fxTcgFill" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={AMBER} stopOpacity={0.26} />
          <Stop offset="1" stopColor={AMBER} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <PlotFrame w={W} h={plotB} />
      {[-40, -20].map((db) => (
        <Line key={`vx${db}`} x1={xAt(db)} y1={4} x2={xAt(db)} y2={plotB - 4} stroke={GRID} strokeWidth={0.75} />
      ))}
      {[-40, -20].map((db) => (
        <Line key={`hz${db}`} x1={pad} y1={yAt(db)} x2={W - 8} y2={yAt(db)} stroke={GRID} strokeWidth={0.75} />
      ))}
      <Rect x={Math.min(zoneX0, zoneX1)} y={4} width={Math.max(Math.abs(zoneX1 - zoneX0), 0)} height={plotB - 8} fill={AMBER} opacity={0.05} />
      {/* unity (no processing) reference — dim ghost */}
      <Path d={`M${xAt(-60)} ${yAt(-60)} L${xAt(0)} ${yAt(0)}`} stroke={DIM} strokeWidth={1.1} strokeOpacity={0.85} strokeDasharray="5 4" fill="none" />
      {/* threshold / ceiling marker (dashed = limit) */}
      <Line x1={xAt(markerDb)} y1={8} x2={xAt(markerDb)} y2={H - pad + 4} stroke="rgba(255,198,77,.4)" strokeWidth={1} strokeDasharray="4 3" />
      {/* gradient underfill, then the glowing transfer curve */}
      <Path d={`${fillD}L${xAt(0).toFixed(1)} ${plotB - 2} L${xAt(-60).toFixed(1)} ${plotB - 2}Z`} fill="url(#fxTcgFill)" />
      <GlowPath d={path} />
      {offPlot ? (
        xAt(thresholdDb) - xAt(-60) >= 96 ? (
          <SvgText x={xAt(-60) + 4} y={plotB - 7} fill={AMBER} fontSize={9} fontFamily={MONO}>
            {`↓ OUT = IN − ${Math.abs(rangeDb)} dB`}
          </SvgText>
        ) : (
          <SvgText x={xAt(thresholdDb) + 5} y={plotB - 7} fill={AMBER} fontSize={9} fontFamily={MONO}>
            {`◂ OUT = IN − ${Math.abs(rangeDb)} dB, below`}
          </SvgText>
        )
      ) : null}
      {[-60, -40, -20, 0].map((db) => (
        <SvgText key={db} x={xAt(db)} y={H - pad + 16} fill={colors.textSub} fontSize={9} fontFamily={MONO} textAnchor="middle">
          {db}
        </SvgText>
      ))}
      {[-40, -20, 0].map((db) => (
        <SvgText key={`y${db}`} x={4} y={yAt(db) + 3} fill={colors.textSub} fontSize={9} fontFamily={MONO}>
          {db}
        </SvgText>
      ))}
      {/* Axis names clear of the tick numbers (grading 2026-10-16: "IN dB" ran
          into the 0 tick and "OUT" sat on the y "0", reading "IN dB0"/"ØUT"). */}
      <SvgText x={xAt(-10)} y={H - pad + 16} fill={colors.textSub} fontSize={9} fontFamily={MONO} textAnchor="middle">
        IN dB
      </SvgText>
      <SvgText x={pad + 4} y={16} fill={colors.textSub} fontSize={9} fontFamily={MONO}>
        OUT dB
      </SvgText>
      {/* THE OPERATING POINT — where the lab's own source meets the law.
          A hollow dim dot on the unity ghost (what the signal WOULD be
          untouched), a solid amber dot on the curve (what it becomes), and
          the signed difference between them. Riding THRESHOLD or RATIO now
          visibly moves this, which is what makes the panel teach rather than
          merely be correct. Labelled NET, not GR: it includes makeup gain, so
          it can never silently disagree with the live GR meter beside it. */}
      {sourcePeakDb != null
        ? (() => {
            const sIn = Math.max(-60, Math.min(0, sourcePeakDb));
            const sOut = Math.max(-60, Math.min(0, outAt(sIn)));
            const net = sOut - sIn;
            const x = xAt(sIn);
            const yU = yAt(sIn);
            const yO = yAt(sOut);
            const acting = Math.abs(net) >= 0.1;
            // Keep the label inside the plot when the source sits at an edge.
            const anchor = x > W - 70 ? 'end' : 'start';
            const lx = anchor === 'end' ? x - 6 : x + 6;
            return (
              <>
                <Line x1={x} y1={4} x2={x} y2={plotB - 4} stroke={colors.textSub} strokeWidth={0.9} strokeOpacity={0.5} strokeDasharray="2 3" />
                <SvgText x={lx} y={plotB - 6} fill={colors.textSub} fontSize={9} fontFamily={MONO} textAnchor={anchor}>
                  SOURCE
                </SvgText>
                {acting ? <Line x1={x} y1={yU} x2={x} y2={yO} stroke={AMBER} strokeWidth={1.4} strokeOpacity={0.75} /> : null}
                <Circle cx={x} cy={yU} r={3} fill="none" stroke={DIM} strokeWidth={1.2} />
                <Circle cx={x} cy={yO} r={3.6} fill={AMBER} />
                {acting ? (
                  // BELOW the operating point (grading 2026-10-16: at mid-height
                  // it sat on the limiter's flat shelf). Right of the source the
                  // curve only rises or runs flat, so under it is clear.
                  <SvgText
                    x={lx}
                    y={anchor === 'end' ? (yU + yO) / 2 + 3 : yO + 16}
                    fill={AMBER}
                    fontSize={9}
                    fontFamily={MONO}
                    textAnchor={anchor}
                  >
                    {`${net > 0 ? '+' : '−'}${Math.abs(net).toFixed(1)} dB NET`}
                  </SvgText>
                ) : null}
              </>
            );
          })()
        : null}
    </Svg>
  );
}

// ───────────────────────────────────────────────────── WaveshapeGraph ──
/** Distortion: a sine period through the shaper — input (dim) vs shaped output
 *  (amber). Drive is applied like the DSP (x·drive into the shaper). */
export function WaveshapeGraph({
  type,
  driveDb,
  mix = 1,
}: {
  type: 'hard' | 'soft' | 'tube';
  driveDb: number;
  /** 0..1 wet blend — the drawn output is the MIXED result, matching the DSP
   *  and the animated flow (bug-class fix 2026-08-28: at 50% PARALLEL the
   *  static hero stayed fully clipped while the animation blended). */
  mix?: number;
}) {
  const H = 120;
  const drive = Math.pow(10, driveDb / 20);
  // TRUE LEVEL (lab-art round 3, 2026-10-16: the old graph normalised the
  // shaped wave to its own peak, so a hard-clipped square stood TALLER than
  // the input — as if clipping raised the peak). One scale for everything:
  // the dashed bounds are the ±0 dBFS ceiling, the input is the lab's real
  // −20 dBFS sine, the thin dashed ghost is input × drive BEFORE the shaper
  // (cut at the frame), and the output is what the DSP makes of it: shaped,
  // DC-blocked (tube), mixed with the dry like processStereo.
  const { inPath, drivenPath, outPath } = useMemo(() => {
    const N = 160;
    const aIn = Math.pow(10, -20 / 20); // fxLabConfigs SOURCE_PEAK_DB
    const A = H / 2 - 8;
    const lim = H / 2 - 2;
    let a = '', d = '', b = '';
    const outs: number[] = [];
    for (let i = 0; i <= N; i++) outs.push(distShape(aIn * drive * Math.sin((2 * PI * i) / N), type));
    let mean = 0;
    for (let i = 0; i < N; i++) mean += outs[i] / N;
    const mixV = Math.max(0, Math.min(1, mix));
    for (let i = 0; i <= N; i++) {
      const px = (i / N) * W;
      const xin = aIn * Math.sin((2 * PI * i) / N);
      const blended = mixV * (outs[i] - mean) + (1 - mixV) * xin;
      const dv = Math.max(-lim, Math.min(lim, xin * drive * A));
      a += `${i === 0 ? 'M' : 'L'}${px.toFixed(1)} ${(H / 2 - xin * A).toFixed(1)}`;
      d += `${i === 0 ? 'M' : 'L'}${px.toFixed(1)} ${(H / 2 - dv).toFixed(1)}`;
      b += `${i === 0 ? 'M' : 'L'}${px.toFixed(1)} ${(H / 2 - blended * A).toFixed(1)}`;
    }
    return { inPath: a, drivenPath: d, outPath: b };
  }, [type, drive, mix]);
  const yTop = H / 2 - (H / 2 - 8); // +1.0 full scale
  const yBot = H / 2 + (H / 2 - 8); // −1.0 full scale
  return (
    <Svg accessibilityElementsHidden importantForAccessibility="no-hide-descendants" width="100%" height={H} viewBox={`0 0 ${W} ${H}`}>
      <Defs>
        {/* mirrored so the fill glows toward both peaks, fading at the zero line */}
        <LinearGradient id="fxWsFill" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={AMBER} stopOpacity={0.28} />
          <Stop offset="0.5" stopColor={AMBER} stopOpacity={0.03} />
          <Stop offset="1" stopColor={AMBER} stopOpacity={0.28} />
        </LinearGradient>
      </Defs>
      <PlotFrame w={W} h={H} />
      {/* ±0 dBFS ceiling (dashed = the limit the shaper cannot pass) */}
      <Line x1={4} y1={yTop} x2={W - 4} y2={yTop} stroke="rgba(255,198,77,.28)" strokeWidth={1} strokeDasharray="4 3" />
      <Line x1={4} y1={yBot} x2={W - 4} y2={yBot} stroke="rgba(255,198,77,.28)" strokeWidth={1} strokeDasharray="4 3" />
      <Line x1={0} y1={H / 2} x2={W} y2={H / 2} stroke={AXIS} strokeWidth={1.1} />
      {/* shaped output: gradient fill against the zero line, under the glow trace */}
      <Path d={`${outPath}Z`} fill="url(#fxWsFill)" />
      {/* driven wave before the shaper (input × drive) — thin dashed ghost */}
      <Path d={drivenPath} stroke={DIM} strokeWidth={0.9} strokeOpacity={0.55} strokeDasharray="3 3" fill="none" />
      {/* input sine at its true −20 dBFS — solid dim reference */}
      <Path d={inPath} stroke={DIM} strokeWidth={1.3} strokeOpacity={0.9} fill="none" />
      <GlowPath d={outPath} width={2} />
    </Svg>
  );
}

// ──────────────────────────────────────────────────── EchoTimelineGraph ──
/** Delay: the repeats as stems on a time axis — spacing = delay time, decay =
 *  feedback, alternating sides when ping-pong. The echo pattern at a glance. */
export function EchoTimelineGraph({
  timeMs,
  feedback,
  mix,
  pingpong,
}: {
  timeMs: number;
  feedback: number;
  mix: number;
  pingpong: boolean;
}) {
  const H = 120;
  // A FIXED window (slider pass 2026-10-14): a window that followed TIME kept
  // the spacing constant for every TIME ≥ 77 ms — the lane did nothing visible.
  const spanMs = ECHO_SPAN_MS;
  const xAt = (ms: number) => 10 + (ms / spanMs) * (W - 20);
  const taps = useMemo(() => {
    const out: { ms: number; amp: number; side: 'L' | 'R' | 'C' }[] = [];
    let amp = mix;
    for (let n = 1; n <= 12 && amp > 0.02 && n * timeMs <= spanMs; n++) {
      out.push({ ms: n * timeMs, amp, side: pingpong ? (n % 2 === 1 ? 'L' : 'R') : 'C' });
      amp *= feedback;
    }
    return out;
  }, [timeMs, feedback, mix, pingpong]);
  const baseY = H - 12;
  const stemH = H - 30;
  // Continuous feedback-decay envelope through the tap peaks (rendering only —
  // same law the taps follow: amp(n·τ) = mix·fb^(n−1)).
  const envPath = useMemo(() => {
    if (taps.length === 0 || feedback <= 0.001) return '';
    const N = 48;
    let d = '';
    for (let i = 0; i <= N; i++) {
      const ms = timeMs + (i / N) * (spanMs - timeMs);
      const amp = Math.min(mix * Math.pow(feedback, ms / timeMs - 1), 1);
      d += `${i === 0 ? 'M' : 'L'}${xAt(ms).toFixed(1)} ${(baseY - amp * stemH).toFixed(1)}`;
    }
    return d;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taps, timeMs, feedback, mix, spanMs]);
  return (
    <Svg accessibilityElementsHidden importantForAccessibility="no-hide-descendants" width="100%" height={H + 14} viewBox={`0 0 ${W} ${H + 14}`}>
      <Defs>
        <LinearGradient id="fxEchoBar" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={AMBER_HI} stopOpacity={1} />
          <Stop offset="1" stopColor={AMBER_LO} stopOpacity={0.55} />
        </LinearGradient>
        <LinearGradient id="fxEchoEnv" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={DIM} stopOpacity={0.14} />
          <Stop offset="1" stopColor={DIM} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <PlotFrame w={W} h={H} />
      {/* decay envelope — dim gradient curve behind the stems */}
      {envPath ? (
        <>
          <Path d={`${envPath}L${xAt(spanMs).toFixed(1)} ${baseY} L${xAt(timeMs).toFixed(1)} ${baseY}Z`} fill="url(#fxEchoEnv)" />
          <Path d={envPath} stroke={DIM} strokeWidth={1.1} strokeOpacity={0.6} fill="none" />
        </>
      ) : null}
      <Line x1={4} y1={baseY} x2={W - 4} y2={baseY} stroke={AXIS} strokeWidth={1.1} />
      {/* ms axis ticks */}
      {[0.25, 0.5, 0.75].map((t) => (
        <Line key={t} x1={xAt(t * spanMs)} y1={baseY} x2={xAt(t * spanMs)} y2={baseY + 4} stroke={DIM} strokeWidth={1} strokeOpacity={0.55} />
      ))}
      <SvgText x={xAt(0.5 * spanMs)} y={H + 10} fill={colors.textSub} fontSize={9} fontFamily={MONO} textAnchor="middle">
        {`${Math.round(spanMs / 2)}`}
      </SvgText>
      {/* dry hit — the dim reference */}
      <Rect x={xAt(0) - 2} y={baseY - stemH} width={4} height={stemH} rx={2} fill={DIM} opacity={0.9} />
      {/* repeats: rounded gradient stems with glow tips */}
      {taps.map((t, i) => (
        <Rect key={i} x={xAt(t.ms) - 2} y={baseY - t.amp * stemH} width={4} height={Math.max(t.amp * stemH, 2)} rx={2} fill="url(#fxEchoBar)" />
      ))}
      {taps.map((t, i) => (
        <Circle key={`g${i}`} cx={xAt(t.ms)} cy={baseY - t.amp * stemH} r={5} fill={AMBER} opacity={0.16} />
      ))}
      {taps.map((t, i) => (
        <Circle key={`c${i}`} cx={xAt(t.ms)} cy={baseY - t.amp * stemH} r={2.2} fill={AMBER_HI} opacity={0.95} />
      ))}
      {taps.map((t, i) =>
        pingpong ? (
          <SvgText key={`s${i}`} x={xAt(t.ms)} y={H - 2} fill={colors.textSub} fontSize={9} fontFamily={MONO} textAnchor="middle">
            {t.side}
          </SvgText>
        ) : null,
      )}
      <SvgText x={xAt(0)} y={H + 10} fill={colors.textSub} fontSize={9} fontFamily={MONO} textAnchor="middle">
        dry
      </SvgText>
      <SvgText x={W - 8} y={H + 10} fill={colors.textSub} fontSize={9} fontFamily={MONO} textAnchor="end">
        {`${Math.round(spanMs)} ms`}
      </SvgText>
    </Svg>
  );
}

// ────────────────────────────────────────────────────── DecayCurveGraph ──
/** The Reverb lab's fixed decay window, in seconds (D41 fix 2026-11-01): the
 *  RT60 fader's top (6 s) plus the 60 ms pre-delay and the slope's 15 % run
 *  past −60 dB (6.96 s) fit inside it. Same reason as the Delay graph's fixed
 *  ECHO_SPAN_MS: a window of 1.25 × RT60 kept the slope and the marker at the
 *  same place for every RT60 from 0.48 s to 6 s — the fader moved nothing. */
export const DECAY_SPAN_S = 7.5;

/** Reverb: level vs time — pre-delay gap, then the straight −60 dB/RT60 slope
 *  on a dB axis (why RT60 is a TIME: where the line crosses −60). */
export function DecayCurveGraph({
  rt60,
  preDelayMs,
  refRt60,
  spanS: fixedSpanS,
  width,
  height,
  textScale = 1,
  playhead,
}: {
  rt60: number;
  preDelayMs: number;
  /** Optional dim comparison slope (e.g. the previous setting). */
  refRt60?: number;
  /** A FIXED time window in seconds (the Reverb lab: DECAY_SPAN_S), so the
   *  slope and its marker move with RT60. Omitted = the window follows RT60
   *  (max(1.25 × RT60, 1.25 × refRt60, 0.6 s) — the Wave Physics stages,
   *  which compare against `refRt60`). */
  spanS?: number;
  /** Real px box — for a lab stage (Reverb, 2026-09-26). Omitted = the
   *  320×150 card graphic scaled to the parent width. */
  width?: number;
  height?: number;
  /** Stage text scale (FULL SCREEN) — labels stay ≥ 9 pt and grow. */
  textScale?: number;
  /** The room's pulse clock (0→1 per pulse): a playhead rides the amber
   *  decay line from the moment the balls are released, reaching the end of
   *  the time axis as they finish fading (owner 2026-09-26: "the pressure
   *  ball release should be timed with the RT line trace"). Stage use only
   *  (needs `width`). */
  playhead?: SharedValue<number> | null;
}) {
  const W = width ?? W_CARD;
  const H = height ?? 150;
  const fs = 9 * textScale;
  const padL = 26 * textScale, padB = 14 * textScale;
  const spanS = fixedSpanS ?? Math.max(rt60 * 1.25, refRt60 ? refRt60 * 1.25 : 0, 0.6);
  const xAt = (s: number) => padL + (s / spanS) * (W - padL - 8);
  const yAt = (db: number) => 8 + (-db / 70) * (H - 8 - padB);
  const slope = (r: number) => {
    const pre = preDelayMs / 1000;
    return `M${xAt(0)} ${yAt(0)} L${xAt(pre)} ${yAt(0)} L${xAt(pre + r)} ${yAt(-60)} L${xAt(Math.min(pre + r * 1.15, spanS))} ${yAt(-69)}`;
  };
  const plotB = H - padB;
  const rtX = xAt(preDelayMs / 1000 + rt60);
  const mainD = slope(rt60);
  const endX = xAt(Math.min(preDelayMs / 1000 + rt60 * 1.15, spanS));
  const tickStep = spanS > 4 ? 2 : spanS > 1.5 ? 1 : 0.5;
  const tTicks: number[] = [];
  for (let t = tickStep; t < spanS; t += tickStep) tTicks.push(t);
  const graph = (
    <Svg accessibilityElementsHidden importantForAccessibility="no-hide-descendants" width={width ?? '100%'} height={H} viewBox={`0 0 ${W} ${H}`}>
      <Defs>
        <LinearGradient id="fxDecayFill" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={AMBER} stopOpacity={0.28} />
          <Stop offset="1" stopColor={AMBER} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <PlotFrame w={W} h={plotB} />
      {[-20, -40].map((db) => (
        <Line key={db} x1={padL} y1={yAt(db)} x2={W - 8} y2={yAt(db)} stroke={GRID} strokeWidth={0.75} />
      ))}
      {/* time axis ticks */}
      {tTicks.map((t) => (
        <Line key={`t${t}`} x1={xAt(t)} y1={plotB - 4} x2={xAt(t)} y2={plotB} stroke={DIM} strokeWidth={1} strokeOpacity={0.55} />
      ))}
      {tTicks.map((t) =>
        Math.abs(xAt(t) - rtX) > 32 * textScale ? (
          <SvgText key={`tl${t}`} x={xAt(t)} y={H - 2} fill={colors.textSub} fontSize={fs} fontFamily={MONO} textAnchor="middle">
            {`${t}s`}
          </SvgText>
        ) : null,
      )}
      {/* −60 dB floor (dashed = limit) */}
      <Line x1={padL} y1={yAt(-60)} x2={W - 8} y2={yAt(-60)} stroke="rgba(255,198,77,.4)" strokeWidth={1} strokeDasharray="4 3" />
      {/* gradient underfill beneath the decay slope */}
      <Path d={`${mainD}L${endX.toFixed(1)} ${plotB - 1} L${xAt(0).toFixed(1)} ${plotB - 1}Z`} fill="url(#fxDecayFill)" />
      {refRt60 ? <Path d={slope(refRt60)} stroke={DIM} strokeWidth={1.2} strokeOpacity={0.85} fill="none" /> : null}
      <GlowPath d={mainD} />
      {/* RT60 marker: where the amber line hits −60 */}
      <Circle cx={rtX} cy={yAt(-60)} r={5.5} fill={AMBER} opacity={0.18} />
      <Circle cx={rtX} cy={yAt(-60)} r={2.4} fill={AMBER_HI} />
      <Line x1={rtX} y1={yAt(-60) - 6} x2={rtX} y2={yAt(-60) + 6} stroke={AMBER} strokeWidth={2} strokeOpacity={0.9} />
      {[0, -20, -40, -60].map((db) => (
        <SvgText key={db} x={2} y={yAt(db) + 3} fill={colors.textSub} fontSize={fs} fontFamily={MONO}>
          {db}
        </SvgText>
      ))}
      <SvgText x={rtX} y={H - 2} fill={AMBER} fontSize={fs} fontFamily={MONO} textAnchor="middle">
        {`RT60 ${fmt2sig(rt60)} s`}
      </SvgText>
    </Svg>
  );
  if (!playhead || width == null) return graph;
  return (
    <View style={{ width, height: H }}>
      {graph}
      <DecayPlayhead
        clock={playhead}
        geo={{ padL, spanS, W, H, padB, pre: preDelayMs / 1000, rt: rt60 }}
        scale={textScale}
      />
    </View>
  );
}

/** Playhead on the decay graph: a hairline at the current time and a dot on
 *  the amber line. The pulse cycle's fade ends at ~99 % of the cycle, so the
 *  time axis is swept over that span — release = 0 s, balls gone = the end. */
function DecayPlayhead({
  clock,
  geo,
  scale,
}: {
  clock: SharedValue<number>;
  geo: { padL: number; spanS: number; W: number; H: number; padB: number; pre: number; rt: number };
  scale: number;
}) {
  const { padL, spanS, W, H, padB, pre, rt } = geo;
  const plotH = H - 8 - padB;
  const line = useAnimatedStyle(() => {
    const u = Math.min(1, clock.value / 0.99);
    const x = padL + u * (W - padL - 8);
    return { transform: [{ translateX: x }] };
  }, [padL, W]);
  const dot = useAnimatedStyle(() => {
    const u = Math.min(1, clock.value / 0.99);
    const s = u * spanS;
    let db = 0;
    if (s > pre) db = s < pre + rt ? (-60 * (s - pre)) / rt : Math.max(-69, -60 - (9 * (s - pre - rt)) / (0.15 * rt));
    const x = padL + u * (W - padL - 8);
    const y = 8 + (-db / 70) * plotH;
    return { transform: [{ translateX: x - 4 * scale }, { translateY: y - 4 * scale }] };
  }, [padL, W, spanS, pre, rt, plotH, scale]);
  return (
    <>
      <Animated.View
        pointerEvents="none"
        style={[{ position: 'absolute', left: 0, top: 6, width: 1.5 * scale, height: H - padB - 6, backgroundColor: 'rgba(255,217,160,0.55)' }, line]}
      />
      <Animated.View
        pointerEvents="none"
        style={[{ position: 'absolute', left: 0, top: 0, width: 8 * scale, height: 8 * scale, borderRadius: 4 * scale, backgroundColor: '#ffd9a0' }, dot]}
      />
    </>
  );
}

// ──────────────────────────────────────────────────────── LissajousGraph ──
/** The width lab's model input: a stereo test tone whose R lags L by this
 *  much (≈63°, correlation cos 1.1 = +0.45). The flow display (fxAnim
 *  StereoFlow) and the Lissajous draw the SAME input. */
export const STEREO_TEST_LR_RAD = 1.1;
/** Stereo/Phase: the L-vs-R (XY) figure for a sine under the current stereo
 *  params — vertical line = mono (+1), horizontal-leaning = anti-phase (−1),
 *  ellipse/ball = decorrelated. Correlation is computed from the same signal. */
export function LissajousGraph({
  widthPct,
  invertR,
  delayRms,
  toneHz = 440,
  inputLrRad = 0,
}: {
  widthPct: number;
  invertR: boolean;
  delayRms: number;
  toneHz?: number;
  /** The test input's own L/R phase difference (radians). The width lab's
   *  model input is a STEREO tone (R lags L by STEREO_TEST_LR_RAD), the same
   *  one its flow display draws — with L = R the SIDE is zero and WIDTH could
   *  not move the trace at all (art grading 2026-10-16: the scope sat on a
   *  vertical line at +1.00 at every width while the flow showed L ≠ R). */
  inputLrRad?: number;
}) {
  const SIZE = 170;
  const { path, corr } = useMemo(() => {
    const N = 720;
    const phi = 2 * PI * toneHz * (delayRms / 1000) + inputLrRad;
    const width = widthPct / 100;
    let d = '';
    let sLL = 0, sRR = 0, sLR = 0;
    for (let i = 0; i <= N; i++) {
      const th = (2 * PI * i) / N;
      let l = Math.sin(th);
      let r = Math.sin(th - phi) * (invertR ? -1 : 1);
      const m = 0.5 * (l + r), s = 0.5 * (l - r) * width;
      l = m + s;
      r = m - s;
      sLL += l * l; sRR += r * r; sLR += l * r;
      // Rotate 45° so mono = vertical (the correlation-meter convention), with
      // a left-only signal leaning up-LEFT as on a real goniometer.
      const px = SIZE / 2 + ((r - l) / 2) * (SIZE / 2 - 12);
      const py = SIZE / 2 - ((l + r) / 2) * (SIZE / 2 - 12);
      d += `${i === 0 ? 'M' : 'L'}${px.toFixed(1)} ${py.toFixed(1)}`;
    }
    const c = sLR / Math.max(Math.sqrt(sLL * sRR), 1e-9);
    return { path: d, corr: c };
  }, [widthPct, invertR, delayRms, toneHz, inputLrRad]);
  const R = SIZE / 2 - 12;
  // The correlation meter's needle position (−1 … +1 across the bar).
  const corrFrac = Math.min(Math.max((corr + 1) / 2, 0), 1);
  return (
    <View style={lissaStyles.row}>
      <Svg accessibilityElementsHidden importantForAccessibility="no-hide-descendants" width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
        <PlotFrame w={SIZE} h={SIZE} />
        {/* circular scope graticule */}
        <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke={GRID} strokeWidth={1} fill="none" />
        <Circle cx={SIZE / 2} cy={SIZE / 2} r={R / 2} stroke={GRID} strokeWidth={0.75} fill="none" />
        <Line x1={SIZE / 2} y1={6} x2={SIZE / 2} y2={SIZE - 6} stroke={GRID} strokeWidth={1} />
        <Line x1={6} y1={SIZE / 2} x2={SIZE - 6} y2={SIZE / 2} stroke={GRID} strokeWidth={1} />
        {/* The L and R axes of a goniometer, 45° off the M/S cross (a real
            phase scope's graticule): a signal in L alone lies along L. */}
        <Line x1={SIZE / 2 - R * 0.707} y1={SIZE / 2 - R * 0.707} x2={SIZE / 2 + R * 0.707} y2={SIZE / 2 + R * 0.707} stroke={GRID} strokeWidth={0.75} strokeDasharray="3 3" />
        <Line x1={SIZE / 2 + R * 0.707} y1={SIZE / 2 - R * 0.707} x2={SIZE / 2 - R * 0.707} y2={SIZE / 2 + R * 0.707} stroke={GRID} strokeWidth={0.75} strokeDasharray="3 3" />
        <SvgText x={SIZE / 2 + 5} y={17} fill={colors.textSub} fontSize={10} fontFamily={fonts.oswaldSemiBold}>M</SvgText>
        <SvgText x={SIZE - 16} y={SIZE / 2 - 5} fill={colors.textSub} fontSize={10} fontFamily={fonts.oswaldSemiBold}>S</SvgText>
        <SvgText x={14} y={22} fill={colors.textSub} fontSize={10} fontFamily={fonts.oswaldSemiBold}>L</SvgText>
        <SvgText x={SIZE - 21} y={22} fill={colors.textSub} fontSize={10} fontFamily={fonts.oswaldSemiBold}>R</SvgText>
        {/* phosphor trace: wide halo → bloom → crisp core */}
        <Path d={path} stroke={AMBER} strokeWidth={6.5} strokeOpacity={0.14} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <Path d={path} stroke={AMBER} strokeWidth={3} strokeOpacity={0.38} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <Path d={path} stroke={AMBER_HI} strokeWidth={1.4} strokeOpacity={0.98} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </Svg>
      <View style={lissaStyles.meter}>
        <Text style={lissaStyles.corrLabel}>CORRELATION</Text>
        <Text style={[lissaStyles.corrValue, corr < -0.9 ? lissaStyles.corrValueBad : null]}>{corr >= 0 ? `+${corr.toFixed(2)}` : corr.toFixed(2)}</Text>
        {/* The correlation meter itself: a −1 … +1 bar with its centre mark,
            as on a console's phase-correlation meter. */}
        <View style={lissaStyles.corrTrack}>
          <View style={lissaStyles.corrZero} />
          <View style={[lissaStyles.corrNeedle, { left: `${corrFrac * 100}%` }, corr < -0.9 ? { backgroundColor: RED } : null]} />
        </View>
        <View style={lissaStyles.corrScale}>
          <Text style={lissaStyles.corrTick}>−1</Text>
          <Text style={lissaStyles.corrTick}>0</Text>
          <Text style={lissaStyles.corrTick}>+1</Text>
        </View>
        <Text style={lissaStyles.corrHint}>
          {corr > 0.9 ? 'mono / in phase' : corr < -0.9 ? 'ANTI-PHASE — cancels in mono' : corr < 0 ? 'partly out of phase' : 'wide / decorrelated'}
        </Text>
      </View>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────── GrMeter ──
/** LIVE gain-reduction meter — fed by the REAL engine readout (fxGrStatus).
 *  The one live element in the effect labs (honest-metrics: measured). */
const GR_SEGS = 24;
/** Static per-segment amber ramp (deep → hot) — the "lit LED" look. */
const GR_SEG_COLORS = Array.from({ length: GR_SEGS }, (_, i) => {
  const t = i / (GR_SEGS - 1);
  const lo = [0xf0, 0x9e, 0x1a]; // AMBER_LO
  const hi = [0xff, 0xd3, 0x5e]; // AMBER_HI
  const ch = (k: number) => Math.round(lo[k] + (hi[k] - lo[k]) * t);
  return `rgb(${ch(0)},${ch(1)},${ch(2)})`;
});

export function GrMeter({ grDb, maxDb = 24, label = 'GAIN REDUCTION' }: { grDb: number; maxDb?: number; label?: string }) {
  const frac = Math.min(Math.max(grDb, 0) / maxDb, 1);
  const lit = Math.round(frac * GR_SEGS);
  return (
    <View style={grStyles.wrap}>
      <View style={grStyles.head}>
        <Text style={grStyles.label}>{label}</Text>
        {/* No reduction reads 0.0 dB, never "−0.0 dB" (art grading 2026-10-16). */}
        <Text style={grStyles.value}>{grDb >= 0.05 ? `−${grDb.toFixed(1)} dB` : '0.0 dB'}</Text>
      </View>
      <View style={grStyles.track}>
        {GR_SEG_COLORS.map((c, i) => (
          <View key={i} style={[grStyles.seg, i < lit ? { backgroundColor: c } : null]} />
        ))}
      </View>
    </View>
  );
}

// ───────────────────────────────────────────────────────────── GrLadder ──
/**
 * The VERTICAL gain-reduction ladder that sits beside a dynamics display on a
 * real console — owner 2026-09-11, from a photograph of a Midas desk's `dyn`
 * page, where the ladder stands immediately right of the transfer curve.
 *
 * IT READS DOWNWARD. That is the whole point and the reason a horizontal bar
 * is not a substitute: gain reduction is a SUBTRACTION, so the meter hangs
 * from 0 at the top and grows down as the compressor takes more away. A
 * student who learns it here will read the ladder on any desk they meet.
 *
 * ⚠️ AMBER, NOT THE REFERENCE'S RED. The Midas lights this ladder red because
 * that is its house style; in THIS app red means clipping or error, and a
 * meter glowing red while a compressor does exactly what it was asked to do
 * would teach alarm where none belongs. The owner's 2026-08-28 ruling is
 * explicit that the app's colour standard outranks a palette lifted from a
 * reference photo, so it takes the same amber ramp as the horizontal GrMeter.
 *
 * HONESTY: `grDb` is the REAL measured reduction (fxGrStatus), and callers
 * pass 0 while nothing is sounding — a lit meter over silence is a fake meter.
 * The one exception is labelled: with `model`, the value is the designed
 * reduction (the compressor's MODEL, owner 2026-12-03) and MODEL is printed
 * under the column, so it never passes for a measurement.
 */
export function GrLadder({
  grDb,
  maxDb = 24,
  height = 104,
  scale = 1,
  model = false,
  captionRoom = false,
  segColor,
  liveDb,
}: {
  grDb: number;
  /** Keep one caption line free under the column (the MODEL line), so the
   *  head, the column and MODEL together stand `height` tall and none of them
   *  is cut off by the display's edge (the MODEL line, added 2026-12-03, pushed
   *  the GR head and itself 7 pt past the glass). The room is kept while sound
   *  plays too, so the ladder does not jump when MODEL goes away. */
  captionRoom?: boolean;
  /** The MODEL in time with the drawing (owner 2026-12-03: "it should turn
   *  on once the signal hits the compressor ... NOT BEFORE"): segments light
   *  from this value on the UI thread; grDb is then ignored. */
  liveDb?: SharedValue<number>;
  /** The colour of the segment `d` dB down (the compressor: the level the
   *  sound comes out at, owner 2026-12-03); else the amber ramp. */
  segColor?: (d: number) => string;
  /** grDb is a MODEL, not a measurement: print MODEL under the column. */
  model?: boolean;
  maxDb?: number;
  /** The LED column's height in GLASS units (before `scale`). */
  height?: number;
  /** FULL SCREEN (owner D35, 2026-09-30): the host passes its stage text
   *  scale and EVERY pixel of the ladder — segments, gaps, padding, radii, the
   *  head and the tick numbers — grows with the zoom step, so the meter the
   *  learner works the compressor against is as big as the drawing beside
   *  it. 1 on the glass and everywhere else. */
  scale?: number;
}) {
  const s = scale;
  const segs = 16;
  const frac = Math.min(Math.max(grDb, 0) / maxDb, 1);
  const lit = Math.round(frac * segs);
  // Label roughly every other segment, on round dB values, like the desk.
  const stepDb = maxDb <= 24 ? Math.round(maxDb / 8 / 2) * 2 || 2 : Math.round(maxDb / 8 / 5) * 5 || 5;
  // 0 heads the scale (grading 2026-10-16: the ladder "hangs from 0" but never
  // printed it, so the top looked cut off).
  const ticks: number[] = [0];
  for (let d = stepDb; d <= maxDb; d += stepDb) ticks.push(d);
  // `height` is the LED COLUMN's usable height. The stack adds its own 2 pt of
  // padding, so the scale beside it must be offset by the same amount or every
  // number sits 2 pt off the segment it labels — small, and exactly the kind of
  // thing that makes a meter feel untrustworthy up close.
  const SEG_GAP = 2 * s;
  const STACK_PAD = 2 * s;
  /** The MODEL line under the column: its text line plus the wrap's gap. */
  const CAPTION_H = 14;
  const colH = (height - (captionRoom ? CAPTION_H : 0)) * s;
  const segH = Math.max(3 * s, (colH - (segs - 1) * SEG_GAP) / segs);
  return (
    <View
      style={[ladderStyles.wrap, { gap: 3 * s }]}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Gain reduction"
      accessibilityValue={{ text: `${grDb.toFixed(1)} decibels of reduction` }}
      // The ONE accessibilityValue site in src/ with no aria twin. RNW 0.21
      // drops the object, so on web this announced as a progressbar carrying
      // no reading at all.
      aria-valuemin={0}
      aria-valuemax={maxDb}
      aria-valuenow={grDb}
      aria-valuetext={`${grDb.toFixed(1)} decibels of reduction`}
    >
      {/* Amber like the GR graph's own name (owner 2026-12-03). */}
      <Text style={[ladderStyles.head, { fontSize: 9 * s, letterSpacing: 1.2 * s, color: colors.amber }]}>GR</Text>
      <View style={[ladderStyles.body, { gap: 3 * s }]}>
        <View style={[ladderStyles.stack, { gap: SEG_GAP, padding: STACK_PAD, borderRadius: 3 * s }]}>
          {Array.from({ length: segs }, (_, i) => liveDb ? (
            <LiveSeg
              key={i}
              i={i}
              segs={segs}
              maxDb={maxDb}
              liveDb={liveDb}
              style={{ height: segH, width: 12 * s, borderRadius: 1.5 * s }}
              color={segColor ? segColor(((i + 0.5) / segs) * maxDb) : GR_SEG_COLORS[Math.min(GR_SEGS - 1, Math.round((i / (segs - 1)) * (GR_SEGS - 1)))]}
            />
          ) : (
            <View
              key={i}
              style={[
                ladderStyles.seg,
                { height: segH, width: 12 * s, borderRadius: 1.5 * s },
                // Lit from the TOP down — index 0 is the first to light.
                i < lit ? { backgroundColor: segColor ? segColor(((i + 0.5) / segs) * maxDb) : GR_SEG_COLORS[Math.min(GR_SEGS - 1, Math.round((i / (segs - 1)) * (GR_SEGS - 1)))] } : null,
              ]}
            />
          ))}
        </View>
        <View style={[ladderStyles.scale, { width: 13 * s, height: colH, marginTop: STACK_PAD }]}>
          {ticks.map((d) => (
            // 9 pt mono on the glass (lab display floor, owner 2026-09-25 —
            // was 8), ×s in full screen; centred on its segment by half the
            // line (~5 pt at 9).
            // The 0 sits level with the top segment, not centred on the edge.
            <Text key={d} style={[ladderStyles.tick, { fontSize: 9 * s, top: d === 0 ? -1 * s : (d / maxDb) * colH - 5 * s }]}>
              {d}
            </Text>
          ))}
        </View>
      </View>
      {/* A designed value, not a measurement (owner 2026-12-03). */}
      {model ? <Text style={[ladderStyles.head, { fontSize: 9 * s, letterSpacing: 0.6 * s }]}>MODEL</Text> : null}
      {captionRoom && !model ? <View style={{ height: (CAPTION_H - 3) * s }} /> : null}
    </View>
  );
}

/** One ladder segment lit from a SharedValue on the UI thread: on when the
 *  live GR reaches it (lit from the TOP down, as the static ladder). */
function LiveSeg({ i, segs, maxDb, liveDb, style, color }: { i: number; segs: number; maxDb: number; liveDb: SharedValue<number>; style: object; color: string }) {
  const lit = useAnimatedStyle(() => {
    const on = Math.round((Math.min(Math.max(liveDb.value, 0), maxDb) / maxDb) * segs) > i;
    return { backgroundColor: on ? color : '#1d1d24' };
  }, [liveDb, i, segs, maxDb, color]);
  return <Animated.View style={[ladderStyles.seg, style, lit]} />;
}

// Every pixel size of the ladder is set inline × `scale` (FULL SCREEN); the
// sheet holds only what has no size.
const ladderStyles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  head: { fontFamily: fonts.oswaldSemiBold, color: colors.textSub },
  body: { flexDirection: 'row', alignItems: 'flex-start' },
  stack: {
    backgroundColor: '#0a0a0c',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: FRAME,
  },
  seg: { backgroundColor: '#1d1d24' },
  scale: {},
  tick: { position: 'absolute', left: 0, fontFamily: fonts.mono, color: colors.textSub },
});

const lissaStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  meter: { flex: 1, gap: 3 },
  corrLabel: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 1.2, color: colors.textSub },
  corrValue: { fontFamily: fonts.oswaldSemiBold, fontSize: 26, color: colors.amber },
  corrValueBad: { color: RED },
  corrTrack: { height: 10, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: GRID, marginTop: 2 },
  corrZero: { position: 'absolute', left: '50%', top: -2, bottom: -2, width: 1, backgroundColor: colors.textSub },
  corrNeedle: { position: 'absolute', top: -3, bottom: -3, width: 3, marginLeft: -1.5, borderRadius: 1.5, backgroundColor: colors.amber },
  corrScale: { flexDirection: 'row', justifyContent: 'space-between' },
  corrTick: { fontFamily: fonts.oswaldSemiBold, fontSize: 10, color: colors.textSub },
  corrHint: { fontFamily: fonts.barlowRegular, fontSize: 11.5, lineHeight: 15, color: colors.textSub },
});

const grStyles = StyleSheet.create({
  wrap: { gap: 4 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  label: { fontFamily: fonts.oswaldSemiBold, fontSize: 10, letterSpacing: 1.2, color: colors.textSub },
  value: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, color: colors.amber },
  track: {
    height: 12,
    borderRadius: 6,
    backgroundColor: '#101014',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: FRAME,
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 2,
    paddingHorizontal: 3,
    paddingVertical: 2,
    overflow: 'hidden',
  },
  seg: { flex: 1, borderRadius: 1.5, backgroundColor: '#1d1d24' },
});
