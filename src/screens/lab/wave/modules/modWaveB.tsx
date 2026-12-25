/**
 * wave/modWaveB — Wave Physics Lab modules 9–15 + the Room Builder (§9.16):
 *   9 Loudspeaker Coverage · 10 Line Array · 11 Delay Alignment ·
 *   12 Cardioid Subwoofer · 13 Beam Steering · 14 Echo · 15 Reverberation ·
 *   ◎ Room Builder (the free sandbox every module is a preset of).
 *
 * NO Skia in this file: the room view loads solely through
 * skiaGate.requireWaveViz(); pre-Skia clients render VizUnavailableCard (§1.7)
 * while every readout (pure waveEngine math) keeps working. The SVG timelines
 * (react-native-svg, as fxViz) render on ANY build.
 *
 * CONTRACTS: all numbers come from waveEngine; dragged/slid METERS round to
 * 0.05 (heat-memo stability); ≤8 sources (line array), otherwise ≤4. Every
 * animated panel carries the honesty badge — these are geometric/analytic
 * illustrative models, never a pressure simulation.
 *
 * RACK UNIT (2026-08-23): every module in this file now declares the owner-
 * approved Rack Unit — the scene PINS on the stage glass, the top readouts
 * print on the bezel, sliders/chips ride the dock (lane + trays), and prose/
 * overflow readouts/secondary displays/mistakes/check scroll in the well.
 */
import { useMemo, useRef, useState, type ReactNode } from 'react';
import type { SharedValue } from 'react-native-reanimated';
import { Text, View } from 'react-native';
import Svg, { Line as SvgLine, Rect as SvgRect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '../../../../theme/tokens';
import { GlassButton } from '../../../../components/GlassButton';
import { DecayCurveGraph } from '../../../../features/lab/fxViz';
import { LabChip } from '../../LabShell';
import { CheckQuestion, DragSlider, VizUnavailableCard, type CheckSpec } from '../../foundations/bits';
import { PanelCard, dstyles } from '../../digital/bits';
import { PlainModelNote } from '../../foundations/bits';
import { LabPhoto, useLabPhoto } from '../../labPhoto';
import { MATERIAL_PHOTOS } from '../materialPhotos';
import { FoldedReadoutGrid, WaveLayout } from './waveLayout';
import { StageAspectReport, useStageTextScale } from '../../rack/stageAspect';
import { requireWaveViz, type WaveVizModule } from '../skiaGate';
import type { WaveLayers } from '../vizWave';
import {
  MATERIALS,
  MATERIAL_SHORT, arrayPositions, arrivalsAt, directivityGain, responseAt, sabineRT, speedOfSound,
  type Arrival, type MaterialKey, type WaveScene, type WaveSource,
} from '../waveEngine';
import type { WaveModuleProps } from '../WaveModuleScreen';
import { PLAIN_TERMS } from '../../../../features/lab/plainTerms';
import { bezelMs, cyclesOff, sumVerdict, vsOnAxisReadout } from '../bezelWords';
import type { NameTags } from '../sceneNameTags';

// ─────────────────────────────────────────────────────────────────── helpers ──

const MODEL_BADGE = 'ILLUSTRATIVE MODEL — GEOMETRIC/ANALYTIC, NOT A PRESSURE SIMULATION';
const TEMP_C = 20;

/** Contract: every dragged/slid METER rounds to 0.05 (heat-memo stability). */
const roundM = (v: number) => Math.round(v * 20) / 20;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const logMap = (v: number, lo: number, hi: number) => Math.round(lo * Math.pow(hi / lo, clamp(v, 0, 1)));
const logPos = (f: number, lo: number, hi: number) => Math.log(f / lo) / Math.log(hi / lo);
const fmtHz = (f: number) => (f >= 1000 ? `${Number((f / 1000).toFixed(2))} kHz` : `${Math.round(f)} Hz`);

/** Clamp+round a dragged point into the room, keeping 0.3 m off the walls. */
/** Bezel room dimension: "12" for 12.0 m, "12.5" otherwise (the strip has
 *  room for ~7 mono characters per cell on a 375-wide phone). */
const bezelDim = (m: number) => (Math.abs(m - Math.round(m)) < 0.05 ? `${Math.round(m)}` : m.toFixed(1));

function dragPoint(scene: { w: number; h: number }, x: number, y: number): { x: number; y: number } {
  return { x: roundM(clamp(x, 0.3, scene.w - 0.3)), y: roundM(clamp(y, 0.3, scene.h - 0.3)) };
}

/** Effective coverage (deg, −6 dB points) at a frequency — backsolved by
 *  probing the REAL engine directivityGain outward from the aim axis. */
function coverageAtFreq(src: WaveSource, freq: number): number {
  const target = Math.pow(10, -6 / 20);
  const aim = ((src.aimDeg ?? 0) * Math.PI) / 180;
  for (let deg = 0; deg <= 180; deg++) {
    const a = aim + (deg * Math.PI) / 180;
    if (directivityGain(src, Math.sin(a), Math.cos(a), freq) < target) return deg * 2;
  }
  return 360; // never falls 6 dB — effectively omnidirectional at this frequency
}

// ───────────────────────────────────────────────────────── shared components ──

/** Hosts the phase clock next to the Skia view — only rendered when viz ≠ null,
 *  so no conditional hooks ever run in the module bodies. */
function SceneHero({
  viz, scene, width, maxH = 300, fixedH, focused, freq, layers, visHz = 0.6, selectedId, onSelect, onDragSource, onDragListener, wallT, sectionView, probes, coverageEdges, labels, delayBars, highlightPath, wallLabels, onPulseClock, outside, raysShowLoss, nameTags,
}: {
  viz: WaveVizModule;
  scene: WaveScene;
  width: number;
  /** Height ceiling. Classic layout keeps the 300 default; a rack stage passes
   *  its glass height so the room can fill a FULL SCREEN canvas (2026-09-25). */
  maxH?: number;
  focused: boolean;
  freq: number;
  layers: WaveLayers;
  visHz?: number;
  selectedId?: string | null;
  onSelect?: (id: string | null) => void;
  onDragSource?: (id: string, x: number, y: number) => void;
  onDragListener?: (x: number, y: number) => void;
  /** Wall depth on the glass, px (RoomSceneView default 9). */
  wallT?: number;
  /** Section (side) view — line array (2026-09-26). */
  sectionView?: boolean;
  /** Draw into exactly this height (a rack stage's box). RoomSceneView fits
   *  the room + its label margin inside it; deriving the height from the
   *  room's bare aspect let the margin eat the room (2026-09-26). */
  fixedH?: number;
  /** Measurement points the module reads, drawn on the scene. */
  probes?: { x: number; y: number; label: string }[];
  /** A speaker's −6 dB coverage edges (Coverage). */
  coverageEdges?: { x: number; y: number; aimDeg: number; halfDeg: number } | null;
  /** Object labels in scene metres. */
  labels?: { x: number; y: number; text: string; color?: string; side?: 'right' | 'center' }[];
  /** Per-source delay staircase (Beam Steering). */
  delayBars?: { bars: { x: number; y: number; ms: number }[]; maxLenM: number } | null;
  /** One path singled out (Echo's far-wall return). */
  highlightPath?: { x: number; y: number }[] | null;
  /** Display names per wall (overrides the material label). */
  wallLabels?: (string | null)[];
  /** Receives the pulse clock (Reverb's decay playhead). */
  onPulseClock?: (clock: SharedValue<number> | null) => void;
  /** Outside zone + per-wall transmission loss (Room Builder). */
  outside?: { marginM: number; tlDb: [number, number, number, number] } | null;
  /** Rays fade with the energy each bounce leaves (Reverb). */
  raysShowLoss?: boolean;
  /** On-picture names (sceneNameTags); default SPEAKER / SUB / YOU. */
  nameTags?: NameTags;
}) {
  const phase = viz.usePhaseClock(focused, visHz);
  const height = fixedH ?? Math.max(150, Math.min(maxH, Math.round((width * scene.h) / scene.w)));
  return (
    <viz.RoomSceneView
      scene={scene}
      width={width}
      height={height}
      freq={freq}
      layers={layers}
      phase={phase}
      selectedId={selectedId}
      onSelect={onSelect}
      onDragSource={onDragSource}
      onDragListener={onDragListener}
      wallT={wallT}
      sectionView={sectionView}
      probes={probes}
      coverageEdges={coverageEdges}
      labels={labels}
      delayBars={delayBars}
      highlightPath={highlightPath}
      wallLabels={wallLabels}
      onPulseClock={onPulseClock}
      outside={outside}
      nameTags={nameTags}
      raysShowLoss={raysShowLoss}
    />
  );
}

/** Surface mass per wall material, kg/m² — a TEACHING mass-law model for
 *  what gets through to the neighbours (Room Builder, 2026-09-26). Single
 *  leaf, field incidence: TL ≈ 20·log10(m·f) − 47 dB, floored at 0.
 *  In Room Builder each material IS the partition (owner 2026-09-26: "make
 *  sure all of the different wall materials show their effect on the outside
 *  ring levels depending on what they do and dont let pass through"), so a
 *  curtain or a foam sheet lets the bass straight out — absorption is not
 *  isolation. */
const WALL_MASS: Record<MaterialKey, number> = {
  concrete: 400, // 200 mm poured
  glass: 15, // 6 mm pane
  drywall: 20, // gypsum partition
  wood: 12, // panel / door leaf
  carpet: 3, // hung carpet
  fiberglass: 3, // rigid 50 mm panel
  audience: 2, // a crowd — mostly air between bodies
  foam: 1.2, // 50 mm acoustic foam
  curtain: 0.6, // heavy drape
  open: 0,
};
function massLawTL(m: MaterialKey, f: number): number {
  const mass = WALL_MASS[m];
  if (mass <= 0) return 0;
  return Math.max(0, Math.min(80, 20 * Math.log10(mass * f) - 47));
}

const LAYER_KEYS = ['pressure', 'heat', 'rays', 'arrivals'] as const;

/** Dock LAYERS value — first letters of the active layers ('P·H'), 'OFF' if none. */
const layersValue = (layers: WaveLayers) =>
  LAYER_KEYS.filter((k) => layers[k])
    .map((k) => k[0].toUpperCase())
    .join('·') || 'OFF';

/** Rack stage — fit the room into the glass: SceneHero derives height from
 *  width × aspect, so hand it the width that lands on h (Room Builder idiom). */
function RackScene({
  viz, scene, w, h, focused, freq, layers, selectedId, onSelect, onDragSource, onDragListener, sectionView, probes, wallT, coverageEdges, labels, delayBars, highlightPath, wallLabels, onPulseClock, raysShowLoss, nameTags,
}: {
  viz: WaveVizModule | null;
  scene: WaveScene;
  w: number;
  h: number;
  focused: boolean;
  freq: number;
  layers: WaveLayers;
  selectedId?: string | null;
  onSelect?: (id: string | null) => void;
  onDragSource?: (id: string, x: number, y: number) => void;
  onDragListener?: (x: number, y: number) => void;
  sectionView?: boolean;
  probes?: { x: number; y: number; label: string }[];
  wallT?: number;
  coverageEdges?: { x: number; y: number; aimDeg: number; halfDeg: number } | null;
  labels?: { x: number; y: number; text: string; color?: string; side?: 'right' | 'center' }[];
  delayBars?: { bars: { x: number; y: number; ms: number }[]; maxLenM: number } | null;
  highlightPath?: { x: number; y: number }[] | null;
  wallLabels?: (string | null)[];
  onPulseClock?: (clock: SharedValue<number> | null) => void;
  raysShowLoss?: boolean;
  nameTags?: NameTags;
}) {
  if (!viz) return <VizUnavailableCard />;
  return (
    <View style={{ width: w, height: h, alignItems: 'center', justifyContent: 'center' }}>
      {/* The whole stage box: RoomSceneView letterboxes the room AND its
          wall-label margin itself. Sizing to the room's bare aspect let the
          margin eat the room — at 3× the Line Array room filled 716 of
          ~1100 px while its labels were drawn for the full width. */}
      <SceneHero
        viz={viz}
        scene={scene}
        width={w}
        fixedH={h}
        focused={focused}
        freq={freq}
        layers={layers}
        selectedId={selectedId}
        onSelect={onSelect}
        onDragSource={onDragSource}
        onDragListener={onDragListener}
        sectionView={sectionView}
        probes={probes}
        wallT={wallT}
        coverageEdges={coverageEdges}
        labels={labels}
        delayBars={delayBars}
        highlightPath={highlightPath}
        wallLabels={wallLabels}
        onPulseClock={onPulseClock}
        nameTags={nameTags}
        raysShowLoss={raysShowLoss}
      />
    </View>
  );
}

function LayerChips({ layers, onLayers, help }: { layers: WaveLayers; onLayers: (l: WaveLayers) => void; help: (k?: string) => void }) {
  return (
    <View style={dstyles.chipRow}>
      {LAYER_KEYS.map((k) => (
        <LabChip
          key={k}
          label={k.toUpperCase()}
          selected={layers[k]}
          onPress={() => onLayers({ ...layers, [k]: !layers[k] })}
          onLongPress={() => help(k === 'arrivals' ? 'arrivals' : 'layers')}
        />
      ))}
    </View>
  );
}

/** Each module's spec Common Mistakes (v4 MASTER §9), embedded faithfully. */
function Mistakes({ items }: { items: string[] }) {
  return (
    <PanelCard>
      <Text style={dstyles.eyebrow}>COMMON MISTAKES</Text>
      {items.map((m, i) => (
        <Text key={i} style={dstyles.body}>• {m}</Text>
      ))}
    </PanelCard>
  );
}

/** Room above, decay graph below — the graph's playhead driven by THIS
 *  room's pulse clock (Reverb, 2026-09-26). */
function PulseSyncedDecayStage({
  w,
  h,
  ts,
  room,
  rt60,
  preDelayMs,
  refRt60,
  aspect,
}: {
  w: number;
  h: number;
  ts: number;
  room: (onPulseClock: (c: SharedValue<number> | null) => void) => ReactNode;
  rt60: number;
  preDelayMs: number;
  refRt60: number;
  /** Room width ÷ height — the room takes only the height it needs. */
  aspect?: number;
}) {
  const [clock, setClock] = useState<SharedValue<number> | null>(null);
  const roomH = aspect
    ? Math.min(Math.round(h * 0.58), Math.round((w - 60 * ts) / aspect + 60 * ts))
    : Math.round(h * 0.58);
  return (
    <View style={{ width: w, height: h }}>
      <StageAspectReport.Provider value={null}>{room(setClock)}</StageAspectReport.Provider>
      <DecayCurveGraph rt60={rt60} preDelayMs={preDelayMs} refRt60={refRt60} width={w} height={h - roomH} textScale={ts} playhead={clock} />
    </View>
  );
}

/** Hands a stage render function the FULL SCREEN text scale (hooks can't
 *  run inside the rack's `stage` callback itself). */
function StageTextScaleReader({ children }: { children: (ts: number) => ReactNode }) {
  return <>{children(useStageTextScale())}</>;
}

/** SVG echo/ETC timeline: arrivalsAt stems on a ms axis (any build — no Skia).
 *  First stem = direct; within thresholdMs of it = fused (amber); later = echo
 *  (red). Heights span a 40 dB window under the direct arrival. */
function ArrivalTimeline({
  arrivals,
  thresholdMs = 50,
  width,
  height,
  mark,
  markLabel,
  textScale = 1,
}: {
  arrivals: Arrival[];
  thresholdMs?: number;
  /** Real px box (a stage); omitted = the 340×132 card graphic. */
  width?: number;
  height?: number;
  /** One arrival to single out (Echo's far-wall return) + its label. */
  mark?: Arrival | null;
  markLabel?: string;
  /** Stage text scale (FULL SCREEN). */
  textScale?: number;
}) {
  if (arrivals.length === 0) return null;
  const W = width ?? 340;
  const H = height ?? 132;
  // 9 pt minimum (lab display law) — the card graphic used 8.
  const fs = 9 * textScale;
  const padL = 10;
  const padB = fs + 7;
  const t0 = arrivals[0].t * 1000;
  const lastMs = arrivals[arrivals.length - 1].t * 1000 - t0;
  const span = Math.max(lastMs * 1.12, thresholdMs * 1.6, 20);
  const topDb = arrivals[0].levelDb;
  const xAt = (ms: number) => padL + (ms / span) * (W - padL - 12);
  // A label row is kept clear at the top (G1b module 14: "FAR WALL 16 ms"
  // sat over the early stems near the direct one): stems stop under it.
  const labelRow = mark ? fs + 6 : 10;
  const hOf = (db: number) => Math.max(3, (1 - clamp(topDb - db, 0, 40) / 40) * (H - padB - labelRow));
  const base = H - padB;
  const markX = mark ? xAt(mark.t * 1000 - t0) : 0;
  // Beside its stem, on whichever side has room for the words.
  const markRight = markX + 6 + (markLabel ?? '').length * fs * 0.62 <= W - 2;
  return (
    <Svg accessibilityElementsHidden importantForAccessibility="no-hide-descendants" width={width ?? '100%'} height={H} viewBox={`0 0 ${W} ${H}`}>
      <SvgRect x={0} y={0} width={W} height={base} fill="#0f0f13" />
      <SvgLine x1={0} y1={base} x2={W} y2={base} stroke="#2e2f38" strokeWidth={1} />
      <SvgLine x1={xAt(thresholdMs)} y1={6} x2={xAt(thresholdMs)} y2={base} stroke="rgba(255,198,77,.4)" strokeWidth={1} strokeDasharray="4 3" />
      {arrivals.map((a, i) => {
        const ms = a.t * 1000 - t0;
        const echo = ms >= thresholdMs;
        const fill = i === 0 ? '#c8c8d0' : echo ? '#ff6b5e' : '#ffc64d';
        const isMark = !!mark && a === mark;
        const sw = isMark ? 4 * textScale : 3;
        return <SvgRect key={i} x={xAt(ms) - sw / 2} y={base - hOf(a.levelDb)} width={sw} height={hOf(a.levelDb)} fill={isMark ? '#ffd9d3' : fill} opacity={0.95} />;
      })}
      {mark ? (
        <SvgText
          x={markRight ? markX + 6 : markX - 6}
          y={fs + 2}
          fill="#ffd9d3"
          fontSize={fs} fontFamily={fonts.mono}
          textAnchor={markRight ? 'start' : 'end'}
        >
          {markLabel ?? ''}
        </SvgText>
      ) : null}
      <SvgText x={xAt(0)} y={H - 4} fill={colors.textSub} fontSize={fs} fontFamily={fonts.mono} textAnchor="start">direct</SvgText>
      <SvgText x={xAt(thresholdMs)} y={H - 4} fill={colors.amber} fontSize={fs} fontFamily={fonts.mono} textAnchor="middle">{`${thresholdMs} ms`}</SvgText>
      <SvgText x={W - 4} y={H - 4} fill={colors.textSub} fontSize={fs} fontFamily={fonts.mono} textAnchor="end">{`${Math.round(span)} ms`}</SvgText>
    </Svg>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// MODULE 9 — LOUDSPEAKER COVERAGE

const COVERAGE_CHIPS = [40, 60, 90, 120];

const COVERAGE_CHECK: CheckSpec = {
  question: 'A 90° box is aimed at the mix position. At 8 kHz the balcony is dull; at 250 Hz the whole room is even. What is going on?',
  options: [
    'The speaker is broken above 4 kHz and needs repair',
    'Its pattern narrows as frequency rises — the highs miss the balcony',
    'The audience absorbs only the low frequencies',
    'The balcony needs more level, not a different aim',
  ],
  why: { 0: 'The lows and mids are fine, so the box works. Sweep FREQ and watch the pattern width.', 2: 'An audience soaks up mostly highs, not lows. Watch the cone narrow as FREQ rises.', 3: 'More level reaches the same seats. Watch where the high-frequency beam points.' },
  correctIdx: 1,
  reveal:
    'Coverage is frequency-dependent: lows spill nearly omnidirectionally while highs beam. Sweep ' +
    'the FREQ fader and watch the heat pattern widen in the lows and tighten in the highs. Aim the ' +
    'speaker so that its high-frequency pattern covers the audience.',
  wrongHint: 'Sweep the FREQ fader and watch the drawn pattern width change.',
};

export function CoverageModule(p: WaveModuleProps) {
  const viz = useState(() => requireWaveViz())[0];
  const [aimV, setAimV] = useState(0.5);
  const [cov, setCov] = useState(90);
  const [freqV, setFreqV] = useState(() => logPos(2000, 80, 8000));
  const [layers, setLayers] = useState<WaveLayers>({ pressure: false, heat: true, rays: false, arrivals: false });
  const [listener, setListener] = useState({ x: 7, y: 7 });

  const aim = Math.round(-60 + aimV * 120);
  const freq = logMap(freqV, 80, 8000);
  const scene = useMemo<WaveScene>(
    () => ({
      w: 14,
      h: 10,
      // OPEN AIR (walkthrough 2026-09-26): with drywall the heat map was a
      // speckle of reflections and the beam — the lesson — was buried.
      // Reflections have their own modules; here the speaker's own pattern
      // is the only thing on the map.
      boundary: ['open', 'open', 'open', 'open'],
      sources: [{ id: 'spk', x: 7, y: 1, freq, levelDb: 0, delayMs: 0, polarity: 1, kind: 'speaker', aimDeg: aim, coverageDeg: cov }],
      listener,
      tempC: TEMP_C,
    }),
    [freq, aim, cov, listener],
  );

  const eff = coverageAtFreq(scene.sources[0], freq);
  const lvl = responseAt(scene, listener.x, listener.y, freq);
  // The lesson's number: the listener COMPARED WITH ON-AXIS at the same
  // distance — 0 dB on the axis, falling off-axis (more at HF). The absolute
  // level alone said nothing about coverage (walkthrough 2026-09-26).
  const spk = scene.sources[0];
  const rL = Math.hypot(listener.x - spk.x, listener.y - spk.y);
  const aRad = (aim * Math.PI) / 180;
  const onAxis = responseAt(scene, spk.x + rL * Math.sin(aRad), spk.y + rL * Math.cos(aRad), freq);
  const vsOn = lvl - onAxis;
  // G1b module 9: off the beam the model sits on its −12 dB floor, which read
  // as a stuck number. At the floor the cell says "≤ −12 dB" (outside the beam).
  const vsRead = vsOnAxisReadout(vsOn, directivityGain(spk, listener.x - spk.x, listener.y - spk.y, freq));
  const lambda = speedOfSound(TEMP_C) / freq;

  return (
    <WaveLayout
      rack={{
        size: 'L',
        badge: MODEL_BADGE,
        onHelp: p.help,
        onGuide: () => p.help('coverage_pattern'),
        initialParam: 'freq',
        bezel: [
          { k: 'NOM COV', v: `${cov}°`, helpKey: 'coverage_pattern' },
          // Short frequency in the key: "EFF @ 4.84 kHz" was cropped at 390.
          { k: `EFF @ ${freq >= 1000 ? `${(freq / 1000).toFixed(1)}k` : Math.round(freq)}`, v: eff >= 360 ? '≈360°' : `${eff}°`, flex: 1.25, helpKey: 'coverage_pattern' },
          { k: 'λ', v: `${lambda.toFixed(2)} m`, helpKey: 'coverage_pattern' },
          { k: 'vs ON-AXIS', v: vsRead.v, flex: 1.1, helpKey: 'coverage_pattern' },
        ],
        stage: (w, h) => (
          <RackScene
            viz={viz}
            scene={scene}
            w={w}
            h={h}
            focused={p.focused}
            freq={freq}
            layers={layers}
            onDragListener={(x, y) => setListener(dragPoint(scene, x, y))}
            // The EFF angle, drawn: the −6 dB edges swing in as FREQ rises.
            coverageEdges={eff >= 360 ? null : { x: spk.x, y: spk.y, aimDeg: aim, halfDeg: eff / 2 }}
          />
        ),
        params: [
          {
            kind: 'fader',
            id: 'freq',
            label: 'FREQ',
            value: freqV,
            onChange: setFreqV,
            format: () => fmtHz(freq),
            helpKey: 'coverage_pattern',
          },
          {
            kind: 'fader',
            id: 'aim',
            label: 'AIM',
            value: aimV,
            onChange: setAimV,
            format: () => `${aim}°`,
            helpKey: 'coverage_pattern',
          },
          {
            kind: 'options',
            id: 'cov',
            label: 'COV',
            valueLabel: `${cov}°`,
            sticky: true, // A/B the nominal patterns while the heat map reacts
            helpKey: 'coverage_pattern',
            options: COVERAGE_CHIPS.map((c) => ({ id: `${c}`, label: `${c}°` })),
            selectedId: `${cov}`,
            onSelect: (id) => setCov(Number(id)),
          },
          {
            kind: 'group',
            id: 'layers',
            label: 'LAYERS',
            valueLabel: layersValue(layers),
            helpKey: 'layers',
            render: () => <LayerChips layers={layers} onLayers={setLayers} help={p.help} />,
          },
        ],
      }}
      readouts={
        <PanelCard>
          <PlainModelNote>Effective coverage (EFF) is the angle between the −6 dB points of the model’s directivity pattern (close to the rated angle near 2 kHz, wider in the lows, narrower in the highs).</PlainModelNote>
          <Text style={dstyles.caption}>
            Drag the listener off-axis and sweep the frequency: on-axis the level barely changes; off-axis the highs fall away first. Aim the speaker so that its high-frequency pattern covers the audience.
          </Text>
          <Text style={dstyles.caption}>
            {`Dashed lines = the −6 dB coverage edges at ${fmtHz(freq)}. Level at the listener: ${lvl.toFixed(1)} dB (relative to 1 m on-axis) · ${vsRead.v} vs on-axis at the same distance.`}
          </Text>
          {vsRead.outside ? (
            <Text style={dstyles.caption}>
              The listener is outside the beam. This model stops at 12 dB down beside and behind the box, so vs ON-AXIS reads “≤ −12 dB”: at least that much quieter. A real speaker can fall further.
            </Text>
          ) : null}
        </PanelCard>
      }
      mistakes={
        <Mistakes
          items={[
            'Thinking a speaker radiates evenly — its coverage NARROWS as frequency rises.',
            'Confusing on-axis response with off-axis (coverage) response.',
            'Ignoring that lows are nearly omnidirectional.',
            'Aiming the cabinet by eye instead of checking where its high-frequency pattern lands.',
          ]}
        />
      }
      check={<CheckQuestion spec={COVERAGE_CHECK} />}
    />
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// MODULE 10 — LINE ARRAY

const ARRAY_BOX_H = 0.5;
const ARRAY_COVERAGE = 30;

const LINEARRAY_CHECK: CheckSpec = {
  question: 'Four 0.5 m boxes make an array about 2 m long. Down to roughly what frequency can it CONTROL its vertical coverage?',
  options: [
    'All the way to 40 Hz — arrays handle subs too',
    'Roughly 170 Hz — where the wavelength equals the 2 m array length',
    '2 kHz — arrays only ever control the highs',
    'Any frequency at all, with good enough DSP',
  ],
  why: { 0: 'Slide FREQ down to 60 Hz and compare LEN with λ: the wave is already far longer than the array.', 2: 'The array controls mids too. Slide FREQ down and watch where LF CTRL flips.', 3: 'Processing cannot add length. Compare LEN with λ.' },
  correctIdx: 1,
  reveal:
    'Pattern control needs array LENGTH ≥ wavelength: λ = c/f, so 2 m ≈ 172 Hz. Below that the ' +
    'array behaves like one small source and the lows spill everywhere — length controls the lows, ' +
    'splay shapes the coverage.',
  wrongHint: 'Compare the array length readout to the wavelength readout.',
};

export function LineArrayModule(p: WaveModuleProps) {
  const viz = useState(() => requireWaveViz())[0];
  const [nV, setNV] = useState((4 - 2) / 6);
  const [splayV, setSplayV] = useState(0.5);
  const [hangV, setHangV] = useState(0.2);
  const [freqV, setFreqV] = useState(() => logPos(1000, 60, 8000));
  const [layers, setLayers] = useState<WaveLayers>({ pressure: false, heat: true, rays: false, arrivals: false });
  const [listener, setListener] = useState({ x: 14, y: 7.5 });

  const n = Math.round(2 + nV * 6); // 2..8 boxes (≤ 8 sources contract)
  const splay = Math.round(splayV * 16) / 2; // 0..8° in 0.5° steps
  const yTop = roundM(0.4 + hangV * 2.6); // hang depth 0.4..3.0 m
  const freq = logMap(freqV, 60, 8000);

  const positions = useMemo(() => arrayPositions(1.0, yTop, n, ARRAY_BOX_H, splay), [yTop, n, splay]);
  const scene = useMemo<WaveScene>(
    () => ({
      w: 20,
      h: 9,
      // SECTION view: open sky/sides, an audience "floor" along the bottom.
      boundary: ['open', 'open', 'audience', 'open'],
      sources: positions.map((pos, i) => ({
        id: `box${i}`,
        x: roundM(pos.x),
        y: roundM(pos.y),
        freq,
        levelDb: 0,
        delayMs: 0,
        polarity: 1 as const,
        kind: 'speaker' as const,
        aimDeg: 90 - pos.aimDeg, // 90° = straight down-field; splay tilts each box toward the floor
        coverageDeg: ARRAY_COVERAGE,
      })),
      listener,
      tempC: TEMP_C,
    }),
    [positions, freq, listener],
  );

  const arrayLen = positions.length > 1 ? positions[positions.length - 1].y - positions[0].y + ARRAY_BOX_H : ARRAY_BOX_H;
  const lambda = speedOfSound(TEMP_C) / freq;
  const lvl = responseAt(scene, listener.x, listener.y, freq);

  return (
    <WaveLayout
      rack={{
        size: 'L',
        badge: MODEL_BADGE,
        onHelp: p.help,
        onGuide: () => p.help('line_array'),
        initialParam: 'freq',
        bezel: [
          { k: 'BOXES', v: `${n}`, helpKey: 'line_array' },
          { k: 'LEN', v: `${arrayLen.toFixed(2)} m`, helpKey: 'line_array' },
          { k: 'λ', v: `${lambda.toFixed(2)} m`, helpKey: 'line_array' },
          { k: 'LF CTRL', v: arrayLen >= lambda ? 'YES' : 'NO', helpKey: 'line_array' },
        ],
        stage: (w, h) => (
          <RackScene
            viz={viz}
            scene={scene}
            w={w}
            h={h}
            focused={p.focused}
            freq={freq}
            layers={layers}
            onDragListener={(x, y) => setListener(dragPoint(scene, x, y))}
            sectionView
            wallT={18}
            nameTags={{ sources: { box0: 'LINE ARRAY' } }}
          />
        ),
        params: [
          {
            kind: 'fader',
            id: 'freq',
            label: 'FREQ',
            value: freqV,
            onChange: setFreqV,
            format: () => fmtHz(freq),
            helpKey: 'line_array',
          },
          // ONE KEY PER CONTROL (lab fix round 2026-11-14, G1b module 10): the
          // old ARRAY key opened three stacked sliders in a tray that shows
          // about one and a half; SPLAY and HEIGHT sat behind "more ↓", the
          // BOXES value "4" was cut at the tray's edge, and the key read
          // "4·4.0°". Each is now its own dock fader with a plain value.
          {
            kind: 'fader',
            id: 'boxes',
            label: 'BOXES',
            value: nV,
            onChange: setNV,
            format: () => `${n} boxes`,
            formatShort: () => `${n}`,
            helpKey: 'line_array',
          },
          {
            kind: 'fader',
            id: 'splay',
            label: 'SPLAY',
            value: splayV,
            onChange: setSplayV,
            format: () => `${splay.toFixed(1)}° per box`,
            formatShort: () => `${splay.toFixed(1)}°`,
            helpKey: 'line_array',
          },
          {
            kind: 'fader',
            id: 'hang',
            label: 'HANG',
            value: hangV,
            onChange: setHangV,
            format: () => `${yTop.toFixed(2)} m hang depth`,
            formatShort: () => `${yTop.toFixed(2)} m`,
            helpKey: 'line_array',
          },
          {
            kind: 'group',
            id: 'layers',
            label: 'LAYERS',
            valueLabel: layersValue(layers),
            helpKey: 'layers',
            render: () => <LayerChips layers={layers} onLayers={setLayers} help={p.help} />,
          },
        ],
      }}
      explain={
        <PanelCard>
          <Text style={dstyles.eyebrow}>REAL HARDWARE</Text>
          <LabPhoto
            file="line-array.webp"
            h={150}
            accessibilityLabel="line array loudspeaker"
            caption="A line array — several small boxes hung in a vertical column. Because the column's length is comparable to a wavelength, the boxes couple into one tall source that controls the vertical pattern (long throw, even coverage). The section view on the display above is this array."
          />
        </PanelCard>
      }
      readouts={
        <PanelCard>
          <FoldedReadoutGrid
            help={p.help}
            helpKey="line_array"
            items={[
              { k: 'BOXES', v: `${n}` },
              { k: 'ARRAY LENGTH', v: `${arrayLen.toFixed(2)} m` },
              { k: 'WAVELENGTH', v: `${lambda.toFixed(2)} m` },
              { k: 'LF CONTROL', v: arrayLen >= lambda ? 'YES (len ≥ λ)' : 'NO (len < λ)' },
              { k: 'LEVEL @ LISTENER', v: `${lvl.toFixed(1)} dB` },
            ]}
          />
          <PlainModelNote>Each box is modeled as one source with 30° nominal coverage, hung at the chosen splay. The HEAT map shows the boxes coupling in the lows and beaming in the highs.</PlainModelNote>
          <Text style={dstyles.caption}>
            SECTION VIEW — x is distance into the venue, y is height (audience floor along the bottom). Drag the listener to a seat.
          </Text>
        </PanelCard>
      }
      mistakes={
        <Mistakes
          items={[
            'Thinking stacking just makes it louder — splay/geometry SHAPES coverage; the wrong splay leaves gaps or lobes.',
            'Ignoring frequency dependence: the array couples at LF and beams at HF.',
            'Expecting a short array to control lows — it needs length ≥ wavelength.',
            'Over- or under-splaying, which leaves holes in the coverage.',
          ]}
        />
      }
      check={<CheckQuestion spec={LINEARRAY_CHECK} />}
    />
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// MODULE 11 — DELAY ALIGNMENT

const ALIGN_SUB = { x: 3, y: 0.8 };
const ALIGN_MAIN = { x: 8.5, y: 1.2 };

const ALIGN_CHECK: CheckSpec = {
  question: 'You set the sub/main delay from a tape measure (3.4 m, so about 10 ms) but the crossover null is still there. Most likely culprit?',
  options: [
    'The tape measure was metric, not imperial',
    'Processing delay in the main’s DSP, which no tape can see',
    'The sub simply needs more level to fill it',
    'Polarity must always be flipped along with delay',
  ],
  why: { 0: 'Metric or imperial, 3.4 m is still about 10 ms. Think about a delay that a tape cannot measure.', 2: 'More level does not close a timing gap. Watch the null as OFF BY changes.', 3: 'Polarity and delay are different tools. A flip may help at one seat, but only by luck.' },
  correctIdx: 1,
  reveal:
    'A tape measures DISTANCE; alignment is about TIME. DSP latency and filter delay add milliseconds no ' +
    'tape can see — so you verify by measurement: watch the null close in HEAT, then drag the ' +
    'listener to check that the fix holds at more than one seat.',
  wrongHint: 'What happens in the signal chain that a tape measure cannot show?',
};

export function DelayAlignModule(p: WaveModuleProps) {
  const viz = useState(() => requireWaveViz())[0];
  const [freqV, setFreqV] = useState(0.5); // 80..120 Hz
  const [delayV, setDelayV] = useState(0); // 0..20 ms on the main
  const [mainInv, setMainInv] = useState(false);
  // PRESSURE on at start: timing lab — the pulse balls show WHEN each arrival lands (owner 2026-09-26: "turn on pressure balls on all labs that have timing as a focus for the learner").
  const [layers, setLayers] = useState<WaveLayers>({ pressure: true, heat: true, rays: false, arrivals: false });
  const [listener, setListener] = useState({ x: 8, y: 6 });

  const freq = Math.round(80 + freqV * 40);
  // 0.01 ms steps (was 0.05): AUTO-ALIGN printed 6.96 ms and set 6.95 (QA).
  const delayMs = Math.round(delayV * 20 * 100) / 100; // 0..20 ms

  const scene = useMemo<WaveScene>(
    () => ({
      w: 16,
      h: 10,
      // OPEN AIR (walkthrough 2026-09-26): alignment is set on the DIRECT
      // sound (measured with the room gated out). With drywall at 80–120 Hz
      // the reflections dominated the seat — auto-align made the listener
      // 3.6 dB QUIETER, the opposite of the lesson.
      boundary: ['open', 'open', 'open', 'open'],
      sources: [
        { id: 'sub', x: ALIGN_SUB.x, y: ALIGN_SUB.y, freq, levelDb: 0, delayMs: 0, polarity: 1, kind: 'sub' },
        { id: 'main', x: ALIGN_MAIN.x, y: ALIGN_MAIN.y, freq, levelDb: 0, delayMs, polarity: mainInv ? -1 : 1, kind: 'speaker', aimDeg: 0, coverageDeg: 90 },
      ],
      listener,
      tempC: TEMP_C,
    }),
    [freq, delayMs, mainInv, listener],
  );

  const c = speedOfSound(TEMP_C);
  const dSub = Math.hypot(listener.x - ALIGN_SUB.x, listener.y - ALIGN_SUB.y);
  const dMain = Math.hypot(listener.x - ALIGN_MAIN.x, listener.y - ALIGN_MAIN.y);
  const reqDelay = ((dSub - dMain) / c) * 1000; // ms the MAIN must wait to land with the sub
  const mismatch = delayMs - reqDelay;
  const lvl = responseAt(scene, listener.x, listener.y, freq);
  // SUM: the pair vs PERFECT addition at the listener — 0 dB when sub and
  // main land in step, negative = how much they are cancelling. Each source
  // alone through the same engine, amplitudes added (walkthrough 2026-09-26).
  const aSub = Math.pow(10, responseAt({ ...scene, sources: [scene.sources[0]] }, listener.x, listener.y, freq) / 20);
  const aMain = Math.pow(10, responseAt({ ...scene, sources: [scene.sources[1]] }, listener.x, listener.y, freq) / 20);
  const sumDb = lvl - 20 * Math.log10(Math.max(1e-9, aSub + aMain));
  const sumText = sumDb > -0.05 ? '0.0 dB' : `${sumDb.toFixed(1)} dB`;
  // Lab fix round 2026-11-14 (G1b module 11): the SUM cell says in a word what
  // the number means, so "0.0 dB" next to "OFF BY −8.02 ms" (one whole cycle
  // at 117 Hz) reads as "in step at this frequency only", not a contradiction.
  const sumWord = sumVerdict({ sumDb, mismatchMs: mismatch, freq, inverted: mainInv });
  const cycles = cyclesOff(mismatch, freq);
  // THE WRONG TOOL can improve THIS seat (−4.4 → −1.7 dB at the start): a flip
  // is half a cycle at every frequency, which at 100 Hz happens to suit a
  // 6.96 ms gap better than nothing. The same seat with the main un-flipped,
  // so the tray can say what the flip did here.
  const sumUnflipped = (() => {
    if (!mainInv) return sumDb;
    const s2: WaveScene = { ...scene, sources: [scene.sources[0], { ...scene.sources[1], polarity: 1 }] };
    return responseAt(s2, listener.x, listener.y, freq) - 20 * Math.log10(Math.max(1e-9, aSub + aMain));
  })();
  const fmtSum = (v: number) => (v > -0.05 ? '0.0 dB' : `${v.toFixed(1)} dB`);

  return (
    <WaveLayout
      rack={{
        size: 'L',
        badge: MODEL_BADGE,
        onHelp: p.help,
        onGuide: () => p.help('delay_align'),
        initialParam: 'delay',
        bezel: [
          // 10 ms and more print to 0.1 ms (bezelMs) and the cells are evened
          // out, so "REQ" keeps its key at 14.98 ms on a 390 phone (G1b, D36).
          { k: 'REQ', v: bezelMs(reqDelay), vA11y: `${reqDelay.toFixed(2)} ms`, flex: 1.05, helpKey: 'delay_align' },
          { k: 'SET', v: bezelMs(delayMs), vA11y: `${delayMs.toFixed(2)} ms`, helpKey: 'delay_align' },
          // 'MISS' answered a question the student has not learned to ask (design
          // pass 2026-08-31) — OFF BY says what the number is.
          { k: 'OFF BY', v: bezelMs(mismatch, true), vA11y: `${mismatch >= 0 ? '+' : ''}${mismatch.toFixed(2)} ms`, flex: 1.05, helpKey: 'delay_align' },
          { k: 'SUM', v: sumText, sub: sumWord, flex: 1.05, helpKey: 'delay_align' },
        ],
        stage: (w, h) => (
          <RackScene
            viz={viz}
            scene={scene}
            w={w}
            h={h}
            focused={p.focused}
            freq={freq}
            layers={layers}
            onDragListener={(x, y) => setListener(dragPoint(scene, x, y))}
            // Which icon is which (G1b module 11: "two identical icons").
            nameTags={{ sources: { main: 'MAIN' } }}
          />
        ),
        params: [
          {
            kind: 'fader',
            id: 'delay',
            label: 'DELAY',
            value: delayV,
            onChange: setDelayV,
            format: () => `${delayMs.toFixed(2)} ms`,
            helpKey: 'delay_align',
          },
          {
            kind: 'fader',
            id: 'xover',
            label: 'XOVER',
            value: freqV,
            onChange: setFreqV,
            format: () => `${freq} Hz`,
            helpKey: 'interference',
          },
          {
            kind: 'group',
            id: 'align',
            label: 'ALIGN',
            valueLabel: mainInv ? 'Ø INV' : 'NORM',
            helpKey: 'delay_align',
            render: () => (
              <View style={{ gap: 10 }}>
                <View style={dstyles.chipRow}>
                  <LabChip
                    label="MAIN POLARITY Ø (THE WRONG TOOL)"
                    selected={mainInv}
                    onPress={() => setMainInv(!mainInv)}
                    onLongPress={() => p.help('delay_align')}
                  />
                </View>
                {mainInv ? (
                  <Text style={dstyles.caption}>
                    {sumDb > sumUnflipped + 0.05
                      ? `Better at this seat (SUM went from ${fmtSum(sumUnflipped)} to ${sumText}), but by luck: a flip shifts the main by half a cycle, which only suits this seat at ${freq} Hz. Move XOVER or drag the listener and the improvement comes and goes. A DELAY fixes the TIME, at every frequency.`
                      : `Worse at this seat (SUM went from ${fmtSum(sumUnflipped)} to ${sumText}): a flip shifts the main by half a cycle at every frequency, but the gap here is time, not polarity. A DELAY fixes the TIME.`}
                  </Text>
                ) : null}
                <GlassButton
                  label={`AUTO-ALIGN — SET ${Math.max(0, Math.min(20, reqDelay)).toFixed(2)} ms`}
                  tint="gold"
                  height={46}
                  fontSize={13.5}
                  onPress={() => setDelayV(clamp(reqDelay, 0, 20) / 20)}
                />
                {reqDelay < 0 ? (
                  <Text style={dstyles.caption}>
                    Here the listener is closer to the SUB than to the MAIN, so the sub would need the delay. Drag the listener toward the MAIN side. Until then, AUTO-ALIGN can only set 0.
                  </Text>
                ) : null}
              </View>
            ),
          },
          {
            kind: 'group',
            id: 'layers',
            label: 'LAYERS',
            valueLabel: layersValue(layers),
            helpKey: 'layers',
            render: () => <LayerChips layers={layers} onLayers={setLayers} help={p.help} />,
          },
        ],
      }}
      readouts={
        <PanelCard>
          <FoldedReadoutGrid
            help={p.help}
            helpKey="delay_align"
            items={[
              { k: 'PATH — SUB', v: `${dSub.toFixed(2)} m` },
              { k: 'PATH — MAIN', v: `${dMain.toFixed(2)} m` },
              { k: 'PATH Δ', v: `${(dSub - dMain).toFixed(2)} m` },
              { k: 'REQUIRED DELAY', v: `${reqDelay.toFixed(2)} ms` },
              { k: 'CURRENT DELAY', v: `${delayMs.toFixed(2)} ms` },
              { k: 'MISMATCH', v: `${mismatch >= 0 ? '+' : ''}${mismatch.toFixed(2)} ms` },
              { k: 'SUM vs PERFECT ADDITION', v: sumText },
              { k: 'LEVEL @ LISTENER (vs 1 m)', v: `${lvl.toFixed(1)} dB` },
            ]}
          />
          {!mainInv && cycles > 0 && sumDb > -1 ? (
            <Text style={dstyles.caption}>
              {`SUM reads ${sumText} although OFF BY is ${mismatch >= 0 ? '+' : ''}${mismatch.toFixed(2)} ms: at ${freq} Hz one cycle lasts ${(1000 / freq).toFixed(2)} ms, so the main is ${cycles} whole cycle${cycles === 1 ? '' : 's'} off and still lines up at this one frequency. Move XOVER and it falls apart; set the DELAY to REQ to line up the TIME.`}
            </Text>
          ) : null}
          <Text style={dstyles.caption}>
            Watch the two balls in PRESSURE: at DELAY 0 the main’s ball reaches you first, because the main is closer. Raise DELAY and the main fires later; when DELAY equals REQ the two balls land together. In HEAT, watch the null across the room close up as OFF BY nears 0. Then DRAG THE LISTENER: an alignment is exact at one seat only, so check the others too.
          </Text>
        </PanelCard>
      }
      mistakes={
        <Mistakes
          items={[
            'Aligning by tape-measure distance only — it ignores processing/acoustic delay.',
            'Flipping polarity instead of time-aligning (or vice versa).',
            'Aligning at one point/frequency and assuming it holds everywhere.',
            'Aligning for the mic at the console instead of the audience.',
          ]}
        />
      }
      check={<CheckQuestion spec={ALIGN_CHECK} />}
    />
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// MODULE 12 — CARDIOID SUBWOOFER

const CSUB_SPACING = 1.2; // m front↔︎rear
const CSUB_REAR = { x: 7, y: 4.0 };
const CSUB_FRONT = { x: 7, y: 4.0 + CSUB_SPACING };
const CSUB_REAR_PROBE = { x: 7, y: 1.0 }; // fixed, 3 m behind the stack

const CSUB_CHECK: CheckSpec = {
  question: 'Can a single subwoofer be made cardioid with clever DSP?',
  options: [
    'Yes — an all-pass filter rotates its pattern',
    'No — it needs two sources with a time and polarity offset',
    'Yes — just invert its polarity in the DSP',
    'Only above 100 Hz, where the box is directional',
  ],
  why: { 0: 'An all-pass filter changes phase, but one box still radiates from one point. Try SOLO FRONT SUB.', 2: 'Flipping one box turns its wave upside down everywhere. Try SOLO FRONT SUB: the HEAT map shows an even circle.', 3: 'One sub sends bass out almost evenly in every direction, even above 100 Hz. A cardioid pattern needs two sources. Try SOLO FRONT SUB: HEAT shows an even circle.' },
  correctIdx: 1,
  reveal:
    'A cardioid pattern in the bass comes from INTERFERENCE between separated sources. One omni sub has nothing to ' +
    'interfere with; two subs with the right spacing, delay and polarity create the forward ' +
    'addition and rear cancellation you see in the HEAT map.',
  wrongHint: 'What physical mechanism creates the rear null in this module?',
};

export function CardioidSubModule(p: WaveModuleProps) {
  const viz = useState(() => requireWaveViz())[0];
  const [freqV, setFreqV] = useState(logPos(63, 40, 120));
  const [delayV, setDelayV] = useState(0); // rear delay 0..8 ms
  const [rearInv, setRearInv] = useState(false);
  // SOLO FRONT (learning pass 2026-08-31): the check teaches that one sub
  // can never be cardioid, but both subs were fixed — the claim could not
  // be tested. Muting the rear collapses the pattern to omni, live.
  const [soloFront, setSoloFront] = useState(false);
  // PRESSURE on at start: timing lab — the pulse balls show WHEN each arrival lands (owner 2026-09-26: "turn on pressure balls on all labs that have timing as a focus for the learner").
  const [layers, setLayers] = useState<WaveLayers>({ pressure: true, heat: true, rays: false, arrivals: false });
  const [listener, setListener] = useState({ x: 7, y: 8.2 }); // the FRONT probe — drag it

  const freq = logMap(freqV, 40, 120);
  const rearDelayMs = Math.round(delayV * 8 * 100) / 100; // 0..8 ms, 0.01 ms steps
  const c = speedOfSound(TEMP_C);
  const correctDelayMs = (CSUB_SPACING / c) * 1000;

  const scene = useMemo<WaveScene>(
    () => ({
      w: 14,
      h: 10,
      // Free field (outdoor stack): open boundaries kill every image source, so
      // the HEAT map is the pure two-source pattern.
      boundary: ['open', 'open', 'open', 'open'],
      sources: [
        ...(soloFront
          ? []
          : [{ id: 'rear', x: CSUB_REAR.x, y: CSUB_REAR.y, freq, levelDb: 0, delayMs: rearDelayMs, polarity: (rearInv ? -1 : 1) as 1 | -1, kind: 'sub' as const }]),
        { id: 'front', x: CSUB_FRONT.x, y: CSUB_FRONT.y, freq, levelDb: 0, delayMs: 0, polarity: 1, kind: 'sub' },
      ],
      listener,
      tempC: TEMP_C,
    }),
    [freq, rearDelayMs, rearInv, soloFront, listener],
  );

  const frontDb = responseAt(scene, listener.x, listener.y, freq);
  const rearDb = responseAt(scene, CSUB_REAR_PROBE.x, CSUB_REAR_PROBE.y, freq);
  const setPreset = (inverted: boolean) => {
    setDelayV(clamp(correctDelayMs, 0, 8) / 8);
    setRearInv(inverted);
  };
  const isCardioid = Math.abs(rearDelayMs - correctDelayMs) < 0.05 && rearInv;
  const isWrongWay = Math.abs(rearDelayMs - correctDelayMs) < 0.05 && !rearInv;

  return (
    <WaveLayout
      rack={{
        size: 'L',
        badge: MODEL_BADGE,
        onHelp: p.help,
        onGuide: () => p.help('cardioid_sub'),
        initialParam: 'delay',
        bezel: [
          { k: 'DELAY', v: `${rearDelayMs.toFixed(2)} ms`, helpKey: 'cardioid_sub' },
          { k: 'FRONT', v: `${frontDb.toFixed(1)} dB`, helpKey: 'cardioid_sub' },
          { k: 'REAR', v: `${rearDb.toFixed(1)} dB`, helpKey: 'cardioid_sub' },
          { k: 'F − R', v: `${(frontDb - rearDb).toFixed(1)} dB`, helpKey: 'cardioid_sub' },
        ],
        stage: (w, h) => (
          <RackScene
            viz={viz}
            scene={scene}
            w={w}
            h={h}
            focused={p.focused}
            freq={freq}
            layers={layers}
            onDragListener={(x, y) => setListener(dragPoint(scene, x, y))}
            // The REAR readout's measuring point, drawn (proportion audit
            // 2026-09-26: it printed a level for an invisible spot).
            probes={[{ x: CSUB_REAR_PROBE.x, y: CSUB_REAR_PROBE.y, label: 'REAR MIC' }]}
            // The subs carry their own FRONT SUB / REAR SUB tags below; the
            // listener is the front probe (G1b module 12: "YOU (front)").
            nameTags={{ sources: { front: null, rear: null }, listener: 'YOU (front)' }}
            // Which box is which, and what is done to the rear one — the
            // whole lesson (walkthrough 2026-09-26). Right of each sub, clear
            // of its 0.75 m cabinet by ~0.5 m (art grading 2026-10-16: at
            // +0.6 m the tag touched the box); AUDIENCE on the listener's side.
            labels={[
              { x: CSUB_FRONT.x + 0.9, y: CSUB_FRONT.y, text: 'FRONT SUB' },
              ...(soloFront
                ? []
                : [{ x: CSUB_REAR.x + 0.9, y: CSUB_REAR.y, text: `REAR SUB${rearInv ? ' · Ø' : ''} · ${rearDelayMs.toFixed(1)} ms`, color: '#ffc64d' }]),
              { x: 7, y: 9.55, text: 'AUDIENCE ↓', side: 'center' as const },
            ]}
          />
        ),
        params: [
          // SH-35 (owner 2026-11-15, "build waves 1 thru 3", D62): FREQ first, LAYERS last, on every Wave page that has them.
          {
            kind: 'fader',
            id: 'freq',
            label: 'FREQ',
            value: freqV,
            onChange: setFreqV,
            format: () => `${freq} Hz`,
            helpKey: 'cardioid_sub',
          },
          {
            kind: 'fader',
            id: 'delay',
            label: 'DELAY',
            value: delayV,
            onChange: setDelayV,
            format: () => `${rearDelayMs.toFixed(2)} ms`,
            helpKey: 'cardioid_sub',
          },
          {
            kind: 'group',
            id: 'mode',
            label: 'MODE',
            valueLabel: isCardioid ? 'CARD' : isWrongWay ? 'WRONG' : rearInv ? 'Ø INV' : '—',
            helpKey: 'cardioid_sub',
            render: () => (
              <View style={{ gap: 10 }}>
                <View style={dstyles.chipRow}>
                  <LabChip label="CARDIOID" selected={isCardioid} onPress={() => setPreset(true)} onLongPress={() => p.help('cardioid_sub')} />
                  <LabChip label="WRONG WAY" selected={isWrongWay} onPress={() => setPreset(false)} onLongPress={() => p.help('cardioid_sub')} />
                </View>
                <PlainModelNote>Cardioid: the rear sub is delayed by the spacing ÷ the speed of sound (c) and polarity-inverted, so the rear cancels across the band. Wrong way: the same delay with normal polarity flips the null toward the audience (deepest near c/4d ≈ 71 Hz, d = spacing).</PlainModelNote>
                <View style={dstyles.chipRow}>
                  <LabChip
                    label="REAR POLARITY Ø INVERT"
                    selected={rearInv}
                    onPress={() => setRearInv(!rearInv)}
                    onLongPress={() => p.help('cardioid_sub')}
                  />
                  {/* The check teaches that ONE sub can never be cardioid —
                      this makes that a 2-tap experiment instead of an
                      assertion the module could not demonstrate (learning
                      pass 2026-08-31). Mute the rear; the pattern collapses
                      to omni before your eyes. */}
                  <LabChip
                    label="SOLO FRONT SUB"
                    selected={soloFront}
                    onPress={() => setSoloFront(!soloFront)}
                    onLongPress={() => p.help('cardioid_sub')}
                  />
                </View>
                <Text style={dstyles.caption}>
                  Set CARDIOID and sweep the frequency: the rear stays canceled across the band while the front level changes by about 6 dB — the spacing sets how much. Set WRONG WAY near 71 Hz and watch the null land on the audience.
                </Text>
              </View>
            ),
          },
          {
            kind: 'group',
            id: 'layers',
            label: 'LAYERS',
            valueLabel: layersValue(layers),
            helpKey: 'layers',
            render: () => <LayerChips layers={layers} onLayers={setLayers} help={p.help} />,
          },
        ],
      }}
      explain={
        <PanelCard>
          <Text style={dstyles.eyebrow}>REAL HARDWARE</Text>
          <LabPhoto
            file="subwoofer.webp"
            h={150}
            accessibilityLabel="subwoofer loudspeaker"
            caption="A subwoofer — a large driver in a cabinet (often ported) for low frequencies. Two of them, one delayed and flipped in polarity, cancel behind the stack and add in front: a cardioid pattern. The free-field HEAT map on the display above is that two-sub pattern."
          />
        </PanelCard>
      }
      readouts={
        <PanelCard>
          <FoldedReadoutGrid
            help={p.help}
            helpKey="cardioid_sub"
            items={[
              { k: 'SPACING', v: `${CSUB_SPACING.toFixed(2)} m` },
              { k: 'CORRECT DELAY', v: `${correctDelayMs.toFixed(2)} ms` },
              { k: 'REAR DELAY', v: `${rearDelayMs.toFixed(2)} ms` },
              { k: 'REAR POLARITY', v: rearInv ? 'INVERTED' : 'NORMAL' },
              { k: 'FRONT PROBE', v: `${frontDb.toFixed(1)} dB` },
              { k: 'REAR PROBE', v: `${rearDb.toFixed(1)} dB` },
              { k: 'FRONT − REAR', v: `${(frontDb - rearDb).toFixed(1)} dB` },
            ]}
          />
          <Text style={dstyles.caption}>
            Two subs 1.2 m apart, audience toward the bottom. The listener is the FRONT probe (drag it); the REAR probe sits fixed 3 m behind the stack.
          </Text>
        </PanelCard>
      }
      mistakes={
        <Mistakes
          items={[
            'Wrong delay/polarity/spacing cancels in the WRONG direction — a front null instead of a rear null.',
            'Thinking one driver alone can be cardioid — it needs ≥2 sources with a time/polarity offset (some single cabinets hold two drivers to do it).',
            'Ignoring the frequency limits set by the spacing.',
            'Expecting perfect rear rejection everywhere — it depends on the frequency band and the geometry.',
          ]}
        />
      }
      check={<CheckQuestion spec={CSUB_CHECK} />}
    />
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// MODULE 13 — BEAM STEERING

const STEER_SPACING = 2.0; // m between boxes
const STEER_N_CHIPS = [4, 5, 6];

const STEER_CHECK: CheckSpec = {
  question: 'You need the sub array’s beam aimed 20° toward the far corner. What does the job?',
  options: [
    'Physically tilt every cabinet 20° on its rigging',
    'A delay that grows by about 2 ms from box to box',
    'Invert polarity on half of the boxes',
    'A high-shelf EQ on the outer boxes of the row',
  ],
  why: { 0: 'Here the boxes never move. Watch the amber delay bars as you slide STEER.', 2: 'A polarity flip makes a null, not a steady tilt. Watch the beam as STEER changes.', 3: 'EQ changes tone, not direction. Watch Δt/BOX as you slide STEER.' },
  correctIdx: 1,
  reveal:
    'Delaying each box a little more than the one before tilts the wavefront: Δt = d·sin θ / c per box. The ' +
    'boxes never move — DSP steers the beam. Steer past about 40° with FREQ at 120 Hz and grating lobes (extra beams) send energy ' +
    'where you did not aim it (try it and watch HEAT).',
  wrongHint: 'In this module the beam moves but the boxes stay still. What changes from box to box?',
};

export function BeamSteerModule(p: WaveModuleProps) {
  const viz = useState(() => requireWaveViz())[0];
  const [n, setN] = useState(5);
  const [steerV, setSteerV] = useState(0.5); // −60..+60°
  const [freqV, setFreqV] = useState(logPos(80, 40, 120));
  // PRESSURE on at start: timing lab — the pulse balls show WHEN each arrival lands (owner 2026-09-26: "turn on pressure balls on all labs that have timing as a focus for the learner").
  const [layers, setLayers] = useState<WaveLayers>({ pressure: true, heat: true, rays: false, arrivals: false });
  const [listener, setListener] = useState({ x: 12, y: 10 });

  const steer = Math.round(-60 + steerV * 120);
  const freq = logMap(freqV, 40, 120);
  const c = speedOfSound(TEMP_C);
  const dtPerBoxMs = ((STEER_SPACING * Math.sin((steer * Math.PI) / 180)) / c) * 1000;

  const scene = useMemo<WaveScene>(() => {
    const x0 = 12 - ((n - 1) * STEER_SPACING) / 2;
    const raw = Array.from({ length: n }, (_, i) => i * dtPerBoxMs);
    const minD = Math.min(...raw);
    return {
      w: 24,
      h: 14,
      boundary: ['open', 'open', 'open', 'open'], // free field: the pure array pattern
      sources: raw.map((d, i) => ({
        id: `sub${i}`,
        x: roundM(x0 + i * STEER_SPACING),
        y: 2,
        freq,
        levelDb: 0,
        delayMs: Math.round((d - minD) * 200) / 200, // 5 µs steps
        polarity: 1 as const,
        kind: 'sub' as const,
      })),
      listener,
      tempC: TEMP_C,
    };
  }, [n, dtPerBoxMs, freq, listener]);

  const lambda = c / freq;
  const grating = lambda < STEER_SPACING * (1 + Math.abs(Math.sin((steer * Math.PI) / 180)));
  const lvl = responseAt(scene, listener.x, listener.y, freq);
  // vs STRAIGHT: the listener compared with the SAME array unsteered (every
  // delay 0) — how much energy steering moved toward or away from this seat
  // (walkthrough 2026-09-26).
  const lvlStraight = responseAt({ ...scene, sources: scene.sources.map((s) => ({ ...s, delayMs: 0 })) }, listener.x, listener.y, freq);
  const vsStraight = lvl - lvlStraight;
  const vsStraightText = `${vsStraight >= 0.05 ? '+' : ''}${Math.abs(vsStraight) < 0.05 ? '0.0' : vsStraight.toFixed(1)} dB`;
  // Δt per box: µs while small, ms once it is thousands of µs.
  const dtAbsUs = Math.abs(dtPerBoxMs) * 1000;
  const dtText = dtAbsUs >= 1000 ? `${(dtAbsUs / 1000).toFixed(2)} ms` : `${Math.round(dtAbsUs)} µs`;

  return (
    <WaveLayout
      rack={{
        size: 'L',
        badge: MODEL_BADGE,
        onHelp: p.help,
        onGuide: () => p.help('beam_steer'),
        initialParam: 'steer',
        bezel: [
          { k: 'STEER', v: `${steer}°`, helpKey: 'beam_steer' },
          { k: 'Δt/BOX', v: dtText, helpKey: 'beam_steer' },
          { k: 'GRATING', v: grating ? 'IN FIELD' : 'NONE', flex: 1.15, helpKey: 'beam_steer' },
          { k: 'vs STRAIGHT', v: vsStraightText, flex: 1.15, helpKey: 'beam_steer' },
        ],
        stage: (w, h) => (
          <RackScene
            viz={viz}
            scene={scene}
            w={w}
            h={h}
            focused={p.focused}
            freq={freq}
            layers={layers}
            onDragListener={(x, y) => setListener(dragPoint(scene, x, y))}
            // The steer angle, drawn (one dashed line from the array centre).
            coverageEdges={{ x: 12, y: 2, aimDeg: steer, halfDeg: 0 }}
            // The delay gradient, drawn: one amber bar per box, longest 1.3 m (stays inside the 2 m to the back edge).
            delayBars={{ bars: scene.sources.map((s) => ({ x: s.x, y: s.y, ms: s.delayMs })), maxLenM: 1.3 }}
          />
        ),
        params: [
          // SH-35 (owner 2026-11-15, "build waves 1 thru 3", D62): FREQ first, LAYERS last, on every Wave page that has them.
          {
            kind: 'fader',
            id: 'freq',
            label: 'FREQ',
            value: freqV,
            onChange: setFreqV,
            format: () => `${freq} Hz`,
            helpKey: 'beam_steer',
          },
          {
            kind: 'fader',
            id: 'steer',
            label: 'STEER',
            value: steerV,
            onChange: setSteerV,
            format: () => `${steer}°`,
            helpKey: 'beam_steer',
          },
          {
            kind: 'options',
            id: 'boxes',
            label: 'BOXES',
            valueLabel: `${n}`,
            sticky: true, // compare array lengths while the beam reacts
            helpKey: 'beam_steer',
            options: STEER_N_CHIPS.map((k) => ({ id: `${k}`, label: `${k} BOXES` })),
            selectedId: `${n}`,
            onSelect: (id) => setN(Number(id)),
          },
          {
            kind: 'group',
            id: 'layers',
            label: 'LAYERS',
            valueLabel: layersValue(layers),
            helpKey: 'layers',
            render: () => <LayerChips layers={layers} onLayers={setLayers} help={p.help} />,
          },
        ],
      }}
      readouts={
        <PanelCard>
          <FoldedReadoutGrid
            help={p.help}
            helpKey="beam_steer"
            items={[
              { k: 'STEER ANGLE', v: `${steer}°` },
              { k: 'PER-BOX Δt', v: dtText },
              { k: 'TOTAL Δt', v: `${(Math.abs(dtPerBoxMs) * (n - 1)).toFixed(2)} ms` },
              { k: 'ARRAY LENGTH', v: `${((n - 1) * STEER_SPACING).toFixed(1)} m` },
              { k: 'WAVELENGTH', v: `${lambda.toFixed(2)} m` },
              { k: 'GRATING LOBE', v: grating ? 'IN THE FIELD' : 'NONE' },
              { k: 'LEVEL vs UNSTEERED', v: vsStraightText },
              { k: 'LEVEL @ LISTENER (vs 1 m)', v: `${lvl.toFixed(1)} dB` },
            ]}
          />
          <PlainModelNote>Each box is delayed by Δt = d·sin θ / c (d = box spacing, θ = steer angle, c = speed of sound). A steady delay step tilts the wavefront; the cabinets never move.</PlainModelNote>
          {Math.abs(steer) > 40 ? (
            <Text style={dstyles.caption}>
              OVER-STEERED (past ~40° either way): the boxes are too far apart to aim this steeply. At higher frequencies, extra beams called grating lobes appear in the HEAT map and send energy off to the side.
            </Text>
          ) : null}
        </PanelCard>
      }
      mistakes={
        <Mistakes
          items={[
            'Thinking you must physically tilt the box — DSP delays steer the beam.',
            'Steering farther than the array can handle, which creates grating lobes (extra beams).',
            'Confusing steering the beam (pointing it somewhere new) with widening it.',
            'Forgetting that the steered beam changes with frequency.',
          ]}
        />
      }
      check={<CheckQuestion spec={STEER_CHECK} />}
    />
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// MODULE 14 — ECHO

type EchoPreset = {
  key: string;
  label: string;
  w: number;
  h: number;
  boundary: [MaterialKey, MaterialKey, MaterialKey, MaterialKey];
  /** Display names per wall [side, far, side, behind the stage] (canyon ROCK). */
  wallLabels?: (string | null)[];
};

// Blurbs quote the round-trip time to the far wall (2·d ÷ 343 m/s): past
// ~50 ms (the Haas fusion limit the rest of this module uses) the ear stops
// fusing the reflection and hears a SEPARATE echo.
/**
 * ⚠️ NO HARD-CODED MILLISECONDS IN THESE BLURBS. They used to quote a round
 * trip ("~350 ms") that the readout never showed and could not confirm: the
 * figure was the far wall, the readout was the nearest side wall, and the two
 * were out by an order of magnitude. Every arrival time is now live on the
 * bezel and in the timeline, and it moves as the listener is dragged, so a
 * number written here can only go stale or disagree. Describe the ROOM; let
 * the instrument report the time.
 */
const ECHO_PRESETS: (EchoPreset & { blurb: string })[] = [
  // Walls in this top view: [0] top = a side wall · [1] right = the FAR wall
  // (the echo) · [2] bottom = the other side wall · [3] left = behind the
  // stage. Each preset's walls now match its own description (walkthrough
  // 2026-09-26: the church was "a long stone room" drawn glass/wood/glass,
  // the gym's "hard walls" had a glass far wall and a wood side).
  { key: 'canyon', label: 'CANYON 60 m', w: 60, h: 30, boundary: ['concrete', 'concrete', 'concrete', 'open'], wallLabels: ['ROCK', 'ROCK', 'ROCK', null], blurb: 'A rock face about 55 m from the stage absorbs almost nothing, so your HELLO comes back about a third of a second later as a full, separate hello. This is the classic echo.' },
  { key: 'gym', label: 'GYM 24 m', w: 24, h: 15, boundary: ['concrete', 'concrete', 'glass', 'wood'], wallLabels: ['BLOCK WALL', 'BLOCK WALL', 'WINDOWS', 'WOOD BLEACHERS'], blurb: 'Hard walls 24 m apart: sound off the far wall comes back as a slap you hear as a repeat, while sound off the nearer side walls returns fast enough to fuse with the direct sound. You hear both at once.' },
  { key: 'church', label: 'CHURCH 30 m', w: 30, h: 14, boundary: ['concrete', 'concrete', 'concrete', 'wood'], wallLabels: ['STONE', 'STONE', 'STONE', 'WOOD DOORS'], blurb: 'A long stone room: the far-wall return is tangled with many other paths — echo blurring into reverberation.' },
  { key: 'warehouse', label: 'WAREHOUSE 40 m', w: 40, h: 22, boundary: ['concrete', 'concrete', 'concrete', 'concrete'], blurb: 'All concrete, 40 m deep: late returns that keep bouncing — echoes ON echoes.' },
];
const ECHO_FREQ = 800;
/** Haas / integration threshold — below this a reflection fuses with the direct
 *  sound instead of being heard as a repeat. One constant so the bezel, the
 *  readouts and the timeline can never disagree about where the line is. */
const ECHO_FUSE_MS = 50;

const ECHO_CHECK: CheckSpec = {
  question: 'A strong reflection arrives 20 ms after the direct sound. What do you hear?',
  options: [
    'A distinct slap echo after every word',
    'One fused, slightly fuller sound (precedence, or Haas)',
    'Two separate syllables on every word',
    'Nothing — the reflection cancels the direct sound',
  ],
  why: { 0: 'Check the 50 ms marker on the timeline: is 20 ms before or after it?', 2: 'A separate repeat needs a longer gap. Check the 50 ms marker.', 3: 'A reflection cancels only some frequencies, so you still hear the rest. Check the 50 ms marker.' },
  correctIdx: 1,
  reveal:
    'Below roughly 50 ms the ear FUSES a reflection with the direct sound. The reflection adds ' +
    'loudness, but the sound still seems to come from the direction of the first arrival (precedence effect). Past ~50 ms, and ' +
    'loud enough, it separates into a discrete echo. Compare CHURCH and CANYON on the timeline.',
  wrongHint: 'Check the 50 ms marker on the timeline — which side of it is 20 ms?',
};

export function EchoModule(p: WaveModuleProps) {
  const viz = useState(() => requireWaveViz())[0];
  const [presetKey, setPresetKey] = useState('canyon');
  // ARRIVALS off at the start: the timeline on the display shows EVERY
  // arrival (the legend lists only the first five — never the far wall) and
  // the legend covered source and listener (walkthrough 2026-09-26).
  // PRESSURE on at start: timing lab — the pulse balls show WHEN each arrival lands (owner 2026-09-26: "turn on pressure balls on all labs that have timing as a focus for the learner").
  const [layers, setLayers] = useState<WaveLayers>({ pressure: true, heat: false, rays: true, arrivals: false });
  const [listener, setListener] = useState({ x: 10, y: 15 });

  const preset = ECHO_PRESETS.find((e) => e.key === presetKey) ?? ECHO_PRESETS[0];
  const pick = (e: EchoPreset) => {
    setPresetKey(e.key);
    setListener({ x: roundM(e.w / 6), y: roundM(e.h / 2) });
  };

  const scene = useMemo<WaveScene>(
    () => ({
      w: preset.w,
      h: preset.h,
      boundary: preset.boundary,
      sources: [{ id: 'src', x: roundM(preset.w / 12), y: roundM(preset.h / 2), freq: ECHO_FREQ, levelDb: 0, delayMs: 0, polarity: 1, kind: 'point' }],
      listener: { x: clamp(listener.x, 0.3, preset.w - 0.3), y: clamp(listener.y, 0.3, preset.h - 0.3) },
      tempC: TEMP_C,
    }),
    [preset, listener],
  );

  const arrivals = useMemo(
    () => arrivalsAt(scene, scene.listener.x, scene.listener.y, ECHO_FREQ, 2),
    [scene],
  );
  const direct = arrivals[0];
  const firstRefl = arrivals[1];
  const gapMs = firstRefl && direct ? (firstRefl.t - direct.t) * 1000 : 0;
  const lvl = responseAt(scene, scene.listener.x, scene.listener.y, ECHO_FREQ);

  /**
   * ⛔ THE FIRST REFLECTION IS NOT THE ECHO, AND THIS MODULE USED TO SAY IT WAS.
   *
   * `arrivals` is sorted by time, so `arrivals[1]` is the NEAREST surface — in
   * every preset that is a side wall a few metres away, and it fuses. The far
   * wall each preset's blurb describes ("~350 ms round trip") arrived far later
   * and was never read out, so all four presets printed FUSES while the copy
   * promised a textbook echo. Verified in the canyon: direct 5 m, left wall
   * 15 m, gap 29 ms — while the far wall is a 105 m path at ~291 ms.
   *
   * Both are real and a big hard room gives you BOTH AT ONCE, which is the
   * actual lesson (owner ruling 2026-09-20: show both). So the early
   * reflection keeps its honest readout, and the echo is reported separately.
   *
   * The echo is the LOUDEST arrival past the threshold, not the last one to
   * straggle in: a 2nd-order corner bounce arrives latest and is usually far
   * too quiet to hear as a repeat, so reporting it would trade one wrong
   * number for another.
   */
  const echo = useMemo(() => {
    if (!direct) return null;
    let best: (typeof arrivals)[number] | null = null;
    for (const a of arrivals) {
      if ((a.t - direct.t) * 1000 < ECHO_FUSE_MS) continue;
      if (!best || a.levelDb > best.levelDb) best = a;
    }
    return best;
  }, [arrivals, direct]);
  const echoGapMs = echo && direct ? (echo.t - direct.t) * 1000 : 0;
  // The room takes only the height its own shape needs at this width (plus
  // its label margin), never more than 60 %; the timeline gets the rest —
  // no empty band between them (QA 2026-09-26).
  const echoRoomH = (w: number, h: number, ts: number) =>
    Math.min(Math.round(h * 0.6), Math.round((w - 60 * ts) * (scene.h / scene.w) + 60 * ts));
  // THE FAR WALL (right, boundary 1) — the echo every preset's copy
  // describes. The loudest late arrival above is usually the SIDE walls
  // bouncing between each other (canyon: 74 ms vs the rock at ~291 ms), so
  // the ECHO cell now reads the far-wall return itself (walkthrough
  // 2026-09-26); the loudest late arrival stays in the well, named.
  const far = arrivals.find((a) => a.bounces.length === 1 && a.bounces[0] === 1) ?? null;
  const farGapMs = far && direct ? (far.t - direct.t) * 1000 : 0;
  const S = scene.sources[0];
  const L = scene.listener;
  const farHitY = S.y + ((L.y - S.y) * (scene.w - S.x)) / (2 * scene.w - S.x - L.x);
  const farPath = far ? [{ x: S.x, y: S.y }, { x: scene.w, y: farHitY }, { x: L.x, y: L.y }] : null;
  const WALL_NAME = ['side wall', 'far wall', 'side wall', 'back wall'];
  const describe = (a: (typeof arrivals)[number]) =>
    a.bounces.length === 0 ? 'direct' : Array.from(new Set(a.bounces.map((b) => WALL_NAME[b]))).join(' + ');

  return (
    <WaveLayout
      rack={{
        size: 'L',
        badge: MODEL_BADGE,
        onHelp: p.help,
        onGuide: () => p.help('echo'),
        initialParam: 'room', // no faders in this module — the lane stays hidden
        // Four cells, not five (legibility pass 2026-09-25): with five, every
        // value truncated on a 375-wide phone ("14.6 …", "1ST RE…"). The 1st
        // reflection's own arrival time (= DIRECT + GAP) stays in the well's
        // 1ST REFLECTION readout right under the display; the glass keeps the
        // numbers that decide the lesson — the gap and its verdict, the echo.
        bezel: [
          { k: 'DIRECT', v: direct ? `${(direct.t * 1000).toFixed(1)} ms` : '—', helpKey: 'echo' },
          { k: 'GAP', v: firstRefl ? `${gapMs.toFixed(1)} ms` : '—', helpKey: 'echo' },
          {
            k: '1ST REFL',
            v: gapMs >= ECHO_FUSE_MS ? 'ECHO' : 'FUSES',
            helpKey: 'echo',
          },
          {
            k: 'FAR WALL',
            v: far ? `${farGapMs.toFixed(0)} ms` : 'NONE',
            helpKey: 'echo',
          },
        ],
        // Room above, ARRIVAL TIMELINE below (walkthrough 2026-09-26): the
        // fused early reflections and the far-wall echo standing apart —
        // the lesson — on the display and in FULL SCREEN, not down the well.
        stage: (w, h) => (
          <StageTextScaleReader>
            {(ts) => (
              <View style={{ width: w, height: h }}>
                <StageAspectReport.Provider value={null}>
                  <RackScene
                    viz={viz}
                    scene={scene}
                    w={w}
                    h={echoRoomH(w, h, ts)}
                    focused={p.focused}
                    freq={ECHO_FREQ}
                    layers={layers}
                    onDragListener={(x, y) => setListener(dragPoint(scene, x, y))}
                    highlightPath={farPath}
                    wallLabels={preset.wallLabels}
                  />
                </StageAspectReport.Provider>
                <ArrivalTimeline
                  arrivals={arrivals}
                  thresholdMs={ECHO_FUSE_MS}
                  width={w}
                  height={h - echoRoomH(w, h, ts)}
                  mark={far}
                  markLabel={far ? `FAR WALL ${farGapMs.toFixed(0)} ms` : ''}
                  textScale={ts}
                />
              </View>
            )}
          </StageTextScaleReader>
        ),
        params: [
          {
            kind: 'options',
            id: 'room',
            label: 'ROOM',
            valueLabel: preset.key.toUpperCase(),
            sticky: true, // compare rooms while the timeline + verdict react
            helpKey: 'echo',
            options: ECHO_PRESETS.map((e) => ({ id: e.key, label: e.label, blurb: e.blurb })),
            selectedId: presetKey,
            onSelect: (id) => {
              const e = ECHO_PRESETS.find((x) => x.key === id);
              if (e) pick(e);
            },
          },
          {
            kind: 'group',
            id: 'layers',
            label: 'LAYERS',
            valueLabel: layersValue(layers),
            helpKey: 'layers',
            render: () => <LayerChips layers={layers} onLayers={setLayers} help={p.help} />,
          },
        ],
      }}
      readouts={
        <PanelCard>
          <FoldedReadoutGrid
            help={p.help}
            helpKey="echo"
            items={[
              { k: 'ROOM', v: `${preset.w} × ${preset.h} m` },
              { k: 'DIRECT', v: direct ? `${(direct.t * 1000).toFixed(1)} ms` : '—' },
              { k: '1ST REFLECTION', v: firstRefl ? `${(firstRefl.t * 1000).toFixed(1)} ms` : '—' },
              { k: 'GAP TO 1ST', v: `${gapMs.toFixed(1)} ms` },
              { k: '1ST REFL VERDICT', v: gapMs >= ECHO_FUSE_MS ? 'DISCRETE ECHO' : 'FUSES (HAAS)' },
              { k: '1ST REFL LEVEL', v: firstRefl && direct ? `${(firstRefl.levelDb - direct.levelDb).toFixed(1)} dB vs direct` : '—' },
              { k: 'FAR-WALL ECHO GAP', v: far ? `${farGapMs.toFixed(1)} ms` : '—' },
              { k: 'FAR-WALL ECHO LEVEL', v: far && direct ? `${(far.levelDb - direct.levelDb).toFixed(1)} dB vs direct` : '—' },
              { k: 'LOUDEST LATE ARRIVAL', v: echo ? `${echoGapMs.toFixed(1)} ms · ${describe(echo)}` : 'none past 50 ms' },
              { k: 'ITS LEVEL', v: echo && direct ? `${(echo.levelDb - direct.levelDb).toFixed(1)} dB vs direct` : '—' },
              { k: 'LEVEL @ LISTENER', v: `${lvl.toFixed(1)} dB` },
            ]}
          />
          <Text style={dstyles.caption}>
            A big room can give you fused reflections and an echo at the same time. A reflection off a
            nearby surface arrives soon after the direct sound and fuses with it — you hear it as tone
            and size, not as a repeat. A distant hard wall answers late enough to arrive as a separate
            event, and that is the echo. Drag the listener: when the first reflection’s gap crosses
            ~50 ms, 1ST REFL changes between FUSES and ECHO. Pack the late reflections close together
            and you have reverberation instead (Module 15).
          </Text>
        </PanelCard>
      }
      secondary={
        <PanelCard>
          <Text style={dstyles.eyebrow}>ECHO TIMELINE — ARRIVALS AT THE LISTENER</Text>
          <ArrivalTimeline arrivals={arrivals} thresholdMs={ECHO_FUSE_MS} />
          <PlainModelNote>Each stem is one arrival: the direct sound first, then reflections that bounced once or twice. Amber stems fuse with the direct sound (under 50 ms); red stems are heard as separate echoes. The LOUDEST LATE ARRIVAL readout tracks the loudest red stem, not the last.</PlainModelNote>
        </PanelCard>
      }
      mistakes={
        <Mistakes
          items={[
            'Confusing a discrete echo (>~50 ms, heard separately) with reverberation (dense, continuous).',
            'Thinking any reflection is an echo — it needs enough delay AND level.',
            'Forgetting that reflections less than ~50 ms late fuse with the direct sound (the Haas effect).',
            'Assuming the FIRST reflection is the echo. It is usually the nearest wall, arriving too early to hear separately — the echo is a later, more distant return.',
          ]}
        />
      }
      check={<CheckQuestion spec={ECHO_CHECK} />}
    />
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// MODULE 15 — REVERBERATION

const REVERB_FREQ = 500;

const REVERB_CHECK: CheckSpec = {
  question: 'Two halls both measure RT60 = 1.4 s. Do they sound the same?',
  options: [
    'Yes — RT60 defines the sound of a room',
    'No — early reflections and the tail’s shape can still differ',
    'Only if they are exactly the same size',
    'Yes, at least above the Schroeder frequency',
  ],
  why: { 0: 'RT60 describes only the decay time. Look at the early arrivals in the BUILDUP timeline.', 2: 'Two rooms of the same size can still sound different. What else did this module show?', 3: 'That frequency splits room modes from reverb; it does not make rooms sound alike.' },
  correctIdx: 1,
  reveal:
    'RT60 is one number: how long the tail takes to fall 60 dB. The BUILDUP (the direct sound, then the ' +
    'early reflections, then the dense late reflections) tells you what the space is like, and two ' +
    'rooms can share an RT60 but have completely different early reflections.',
  wrongHint: 'RT60 describes only the decay TIME of the tail. What else did this module show you?',
};

export function ReverbModule(p: WaveModuleProps) {
  const viz = useState(() => requireWaveViz())[0];
  const [absV, setAbsV] = useState(0.25);
  // PRESSURE on at start: timing lab — the pulse balls show WHEN each arrival lands (owner 2026-09-26: "turn on pressure balls on all labs that have timing as a focus for the learner").
  // ARRIVALS off at start: the legend covered the listener; the decay curve
  // on the display carries the timing story (walkthrough 2026-09-26).
  const [layers, setLayers] = useState<WaveLayers>({ pressure: true, heat: false, rays: true, arrivals: false });
  const [listener, setListener] = useState({ x: 8, y: 4.5 });

  const treated = Math.round(absV * 4); // 0..4 walls swap concrete → fiberglass
  const scene = useMemo<WaveScene>(() => {
    const boundary = [0, 1, 2, 3].map((i) => (i < treated ? 'fiberglass' : 'concrete')) as [MaterialKey, MaterialKey, MaterialKey, MaterialKey];
    return {
      w: 12,
      h: 9,
      boundary,
      sources: [{ id: 'src', x: 4, y: 4.5, freq: REVERB_FREQ, levelDb: 0, delayMs: 0, polarity: 1, kind: 'point' }],
      listener,
      tempC: TEMP_C,
    };
  }, [treated, listener]);

  const rt125 = sabineRT(scene, 125);
  const rt500 = sabineRT(scene, 500);
  const rt2k = sabineRT(scene, 2000);
  const hardRt500 = useMemo(
    () => sabineRT({ ...scene, boundary: ['concrete', 'concrete', 'concrete', 'concrete'] }, 500),
    [scene],
  );
  const arrivals = useMemo(
    () => arrivalsAt(scene, scene.listener.x, scene.listener.y, REVERB_FREQ, 2),
    [scene],
  );
  const gapMs = arrivals.length > 1 ? (arrivals[1].t - arrivals[0].t) * 1000 : 0;
  const early = arrivals.length > 0 ? arrivals.filter((a) => (a.t - arrivals[0].t) * 1000 < 80).length - 1 : 0;

  return (
    <WaveLayout
      rack={{
        size: 'L',
        badge: MODEL_BADGE,
        onHelp: p.help,
        onGuide: () => p.help('reverb_field'),
        initialParam: 'absorb',
        bezel: [
          { k: 'RT 125', v: `${rt125.toFixed(2)} s`, helpKey: 'reverb_field' },
          { k: 'RT 500', v: `${rt500.toFixed(2)} s`, helpKey: 'reverb_field' },
          { k: 'RT 2K', v: `${rt2k.toFixed(2)} s`, helpKey: 'reverb_field' },
          { k: 'GAP', v: `${gapMs.toFixed(1)} ms`, helpKey: 'reverb_field' },
        ],
        // Room above, DECAY below (walkthrough 2026-09-26): every treated
        // wall visibly shortens the amber tail against the dim all-concrete
        // reference — on the display and in FULL SCREEN, not down the well.
        // Each stage (glass, FULL SCREEN) is its own component with its own
        // pulse clock, so the decay playhead rides with the balls it sits under.
        stage: (w, h) => (
          <StageTextScaleReader>
            {(ts) => (
              <PulseSyncedDecayStage
                w={w}
                h={h}
                ts={ts}
                room={(onPulseClock) => (
                  <RackScene
                    viz={viz}
                    scene={scene}
                    w={w}
                    h={Math.min(Math.round(h * 0.58), Math.round((w - 60 * ts) * (scene.h / scene.w) + 60 * ts))}
                    focused={p.focused}
                    freq={REVERB_FREQ}
                    layers={layers}
                    onDragListener={(x, y) => setListener(dragPoint(scene, x, y))}
                    onPulseClock={onPulseClock}
                    raysShowLoss
                  />
                )}
                rt60={rt500}
                preDelayMs={gapMs}
                refRt60={hardRt500}
                aspect={scene.w / scene.h}
              />
            )}
          </StageTextScaleReader>
        ),
        params: [
          {
            kind: 'fader',
            id: 'absorb',
            label: 'ABSORB',
            value: absV,
            onChange: setAbsV,
            format: () => `${treated}/4 walls fiberglass`,
            formatShort: () => `${treated}/4`,
            helpKey: 'reverb_field',
          },
          {
            kind: 'group',
            id: 'layers',
            label: 'LAYERS',
            valueLabel: layersValue(layers),
            helpKey: 'layers',
            render: () => <LayerChips layers={layers} onLayers={setLayers} help={p.help} />,
          },
        ],
      }}
      readouts={
        <PanelCard>
          {/* WA-05 (owner 2026-11-15, "build waves 1 thru 3", D62): the top of the
              module says once what RT60 is, in the ONE shared sentence
              (plainTerms.ts); the paragraph moved up and lost a clause to make room. */}
          <Text style={dstyles.caption}>
            {PLAIN_TERMS.rt60.sentence} Reverberation builds up in stages: the direct sound comes first, then separate early reflections that tell you about the space, then a dense tail of late reflections. The room drawing here shows only the start of that tail. Fiberglass shortens the decay at 2 kHz far more than at 125 Hz.
          </Text>
          <FoldedReadoutGrid
            help={p.help}
            helpKey="reverb_field"
            items={[
              { k: 'RT60 @ 125 Hz', v: `${rt125.toFixed(2)} s` },
              { k: 'RT60 @ 500 Hz', v: `${rt500.toFixed(2)} s` },
              { k: 'RT60 @ 2 kHz', v: `${rt2k.toFixed(2)} s` },
              { k: 'EARLY (<80 ms)', v: `${Math.max(0, early)} arrivals` },
              { k: '1ST REFL GAP', v: `${gapMs.toFixed(1)} ms` },
            ]}
          />
          <PlainModelNote>ABSORB sets how many walls change from concrete to fiberglass. The RT60 times come from the Sabine formula, assuming a 3 m ceiling.</PlainModelNote>
        </PanelCard>
      }
      secondary={
        <PanelCard>
          <Text style={dstyles.eyebrow}>DECAY — LEVEL VS TIME</Text>
          <DecayCurveGraph rt60={rt500} preDelayMs={gapMs} refRt60={hardRt500} />
          <PlainModelNote>The amber line is the current room (Sabine RT60 at 500 Hz). The dim line is the untreated all-concrete room. The gap is the time from the direct sound to the first reflection.</PlainModelNote>
          <Text style={dstyles.eyebrow}>THE BUILDUP — DIRECT → EARLY → LATE</Text>
          <ArrivalTimeline arrivals={arrivals} thresholdMs={80} />
        </PanelCard>
      }
      mistakes={
        <Mistakes
          items={[
            'Thinking reverb starts all at once. It is a BUILDUP: separate reflections first, then a dense, diffuse tail.',
            'Confusing early reflections (directional spatial cues) with the late diffuse tail.',
            'Believing more reflective surfaces always mean better ambience — the sound can turn muddy or harsh.',
            'Expecting RT60 to describe everything — tail shape and early energy also matter.',
          ]}
        />
      }
      check={<CheckQuestion spec={REVERB_CHECK} />}
    />
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// ROOM BUILDER (§9.16) — the free mode every module is a preset of

const WALL_NAMES = ['TOP', 'RIGHT', 'BOTTOM', 'LEFT'] as const;
const MATERIAL_KEYS = Object.keys(MATERIALS) as MaterialKey[];
const BUILDER_MAX_SOURCES = 4;

/** Cumulative "which mechanism explains this?" checks (learning pass
 *  2026-08-31). The Builder sat on all fifteen modules and asked about one.
 *  Diagnosis — symptom → mechanism — is the skill the whole lab builds. */
const BUILDER_CAPSTONE: CheckSpec[] = [
  {
    question: 'Capstone 1 — the front rows sound fine, but one seat halfway back booms at 63 Hz only. What is the cause?',
    options: [
      'Comb filtering — a reflection is interfering',
      'A room mode — that seat sits on an antinode of a standing wave',
      'Coverage — the speaker pattern misses that seat',
      'Absorption — the walls are too dead back there',
    ],
    why: { 0: 'A comb changes with a small step and hits many notes. This is one low note at one seat.', 2: 'Coverage would change a range of notes across seats, and the front rows hear fine.', 3: 'Dead walls shorten the tail everywhere; they do not boost one low note at one seat.' },
    correctIdx: 1,
    reveal:
      'A boom at one frequency and one position points to an antinode of a STANDING WAVE, where the pressure builds up (Module 8). Comb filtering would carve a whole series of notches; coverage and absorption change broad bands, not one note.',
    wrongHint: 'Turn on the HEAT layer at 63 Hz and drag the listener down the room — watch the loud (red) and quiet (blue) bands go by.',
  },
  {
    question: 'Capstone 2 — a vocal sounds hollow and phasey at ONE mic position near a wall, and fine a step away. What is the cause?',
    options: [
      'Comb filtering — the wall’s reflection meets the direct sound',
      'A room mode building up at that spot',
      'Diffraction around the mic stand itself',
      'Refraction from warm and cool air layers',
    ],
    why: { 1: 'A room mode is a low-note pattern across the room, not a hollow sound right by one wall.', 2: 'A mic stand is thin next to a voice’s wavelengths. Think about the wall’s reflection.', 3: 'Temperature layers matter outdoors over long distances, not one step from a wall.' },
    correctIdx: 0,
    reveal:
      'A single strong reflection a few milliseconds behind the direct sound carves a whole SERIES of evenly spaced notches — comb filtering (Module 7). It moves when you move, which is the giveaway; a mode stays pinned to the room.',
    wrongHint: 'In Module 7 the notch spacing followed 1/delay. What happens to the delay when you step away from the wall?',
  },
  {
    question: 'Capstone 3 — the speaker is aimed at the front rows. The back half of the audience hears the highs fall off, but the lows carry fine. What is the cause?',
    options: [
      'Standing waves eating the highs at the back',
      'Comb filtering from the ceiling over the back',
      'Coverage — the cabinet’s pattern narrows as frequency rises',
      'The speed of sound slowing down over distance',
    ],
    why: { 0: 'Standing waves mostly affect the low notes, and here the lows carry fine.', 1: 'A ceiling comb would change in small steps from seat to seat, not fade the highs with depth.', 3: 'Sound travels at the same speed all the way to the back, so its speed cannot take the highs away.' },
    correctIdx: 2,
    reveal:
      'A loudspeaker’s pattern NARROWS with rising frequency (Module 9): lows spread everywhere while highs stay in a narrow beam. Aim the speaker so that its high-frequency pattern covers the audience.',
    wrongHint: 'Sweep FREQ in Module 9 and read the coverage angle — which way does it move as pitch rises?',
  },
];

const BUILDER_CHECK: CheckSpec = {
  question: 'The HEAT map shows a deep null exactly at your listener at 63 Hz. What is the cheapest first fix?',
  options: [
    'Boost 63 Hz on an EQ until the seat is even',
    'Move the listener (or source) — the null is geometry',
    'Add a second sub at the exact same spot',
    'Raise the source level 6 dB to fill the dip',
  ],
  why: { 0: 'EQ cannot fill a spot where two arrivals cancel. Drag the listener half a meter.', 2: 'A second sub in the same spot makes the same pattern. Move the listener instead.', 3: 'More level raises both arrivals and they still cancel. Drag the listener and watch the null.' },
  correctIdx: 1,
  reveal:
    'A null happens at one position and one frequency: at that spot the arrivals cancel, and ' +
    'an EQ boost only wastes headroom. Drag the listener half a meter and watch the level ' +
    'come back up. Moving is the cheapest acoustic fix there is.',
  wrongHint: 'Can any amount of level fill a spot where the arrivals cancel?',
};

function newSource(kind: WaveSource['kind'], id: string, x: number, y: number): WaveSource {
  const base = { id, x, y, levelDb: 0, delayMs: 0, polarity: 1 as const, kind };
  if (kind === 'speaker') return { ...base, freq: 2000, aimDeg: 0, coverageDeg: 90 };
  if (kind === 'sub') return { ...base, freq: 60 };
  return { ...base, freq: 500 };
}

export function RoomBuilderModule(p: WaveModuleProps) {
  const viz = useState(() => requireWaveViz())[0];
  const openPhoto = useLabPhoto();
  const [wV, setWV] = useState((12 - 3) / 27);
  const [hV, setHV] = useState((8 - 3) / 27);
  const [boundary, setBoundary] = useState<[MaterialKey, MaterialKey, MaterialKey, MaterialKey]>(['drywall', 'drywall', 'drywall', 'drywall']);
  const [selWall, setSelWall] = useState(0);
  const [sources, setSources] = useState<WaveSource[]>([newSource('speaker', 's1', 6, 1.5)]);
  const [selectedId, setSelectedId] = useState<string | null>('s1');
  const [listener, setListener] = useState({ x: 6, y: 5.5 });
  const [viewFreqV, setViewFreqV] = useState(() => logPos(500, 40, 8000));
  const [layers, setLayers] = useState<WaveLayers>({ pressure: true, heat: true, rays: false, arrivals: false });
  const nextId = useRef(2);

  const roomW = roundM(3 + wV * 27);
  const roomH = roundM(3 + hV * 27);
  const viewFreq = logMap(viewFreqV, 40, 8000);

  const scene = useMemo<WaveScene>(
    () => ({
      w: roomW,
      h: roomH,
      boundary,
      sources: sources.map((s) => ({ ...s, x: clamp(s.x, 0.3, roomW - 0.3), y: clamp(s.y, 0.3, roomH - 0.3) })),
      listener: { x: clamp(listener.x, 0.3, roomW - 0.3), y: clamp(listener.y, 0.3, roomH - 0.3) },
      tempC: TEMP_C,
    }),
    [roomW, roomH, boundary, sources, listener],
  );

  const sel = sources.find((s) => s.id === selectedId) ?? null;
  const patchSel = (patch: Partial<WaveSource>) =>
    setSources((prev) => prev.map((s) => (s.id === selectedId ? { ...s, ...patch } : s)));
  const addSource = (kind: WaveSource['kind']) => {
    if (sources.length >= BUILDER_MAX_SOURCES) return;
    const id = `s${nextId.current++}`;
    const pt = dragPoint(scene, roomW / 2 - 1.5 + sources.length * 1.2, roomH * 0.25);
    setSources((prev) => [...prev, newSource(kind, id, pt.x, pt.y)]);
    setSelectedId(id);
  };
  const removeSelected = () => {
    if (!sel) return;
    setSources((prev) => prev.filter((s) => s.id !== sel.id));
    setSelectedId(null);
  };

  const arrivals = useMemo(
    () => (scene.sources.length > 0 ? arrivalsAt(scene, scene.listener.x, scene.listener.y, viewFreq, 2) : []),
    [scene, viewFreq],
  );
  const early = arrivals.length > 0 ? arrivals.filter((a) => (a.t - arrivals[0].t) * 1000 < 80).length - 1 : 0;
  const lvl = scene.sources.length > 0 ? responseAt(scene, scene.listener.x, scene.listener.y, viewFreq) : null;
  const rt500 = sabineRT(scene, 500);

  // RACK UNIT (APE_LAB_UX_PROPOSAL 2026-08-23) — the acid test. The room
  // PINS on the stage, so dragging a source or the listener never fights the
  // scroll again; the listener numbers print on the bezel while you drag.
  // FREQUENCY OF VIEW rides the dock lane; ROOM / LAYERS / WALLS / SRC are
  // group trays (sticky — treat a wall or delay a sub WHILE the heat map and
  // RT60 react: that is the lesson). Prose + mistakes + check scroll below.
  const layersShort =
    (['pressure', 'heat', 'rays', 'arrivals'] as const)
      .filter((k) => layers[k])
      .map((k) => k[0].toUpperCase())
      .join('·') || 'OFF';
  const selIdx = sel ? sources.findIndex((s) => s.id === sel.id) + 1 : 0;

  return (
    <WaveLayout
      rack={{
        size: 'L',
        badge: MODEL_BADGE,
        onHelp: p.help,
        onGuide: () => p.help('room_builder'),
        initialParam: 'freq',
        bezel: [
          // Whole metres unless the room is a half-size ("12.0×8.0" truncated on
          // a 375-wide phone, legibility pass 2026-09-25); the ROOM tray's
          // sliders keep the 0.01 m readouts.
          { k: 'ROOM', v: `${bezelDim(roomW)}×${bezelDim(roomH)}`, helpKey: 'room_builder' },
          {
            k: `LVL @ ${fmtHz(viewFreq)}`,
            v: lvl == null ? '—' : `${lvl.toFixed(1)} dB`,
            flex: 1.2,
            helpKey: 'room_builder',
          },
          {
            k: '1ST ARR',
            v: arrivals.length > 0 ? `${(arrivals[0].t * 1000).toFixed(1)} ms` : '—',
            helpKey: 'arrivals',
          },
          { k: 'RT60', v: `${rt500.toFixed(2)} s`, helpKey: 'reverb_field' },
        ],
        stage: (w, h) =>
          viz ? (
            <View style={{ width: w, height: h, alignItems: 'center', justifyContent: 'center' }}>
              {/* The whole stage box — RoomSceneView fits room + label margin
                  itself (see RackScene, 2026-09-26). */}
              <SceneHero
                viz={viz}
                scene={scene}
                width={w}
                fixedH={h}
                focused={p.focused}
                freq={viewFreq}
                layers={layers}
                // Deep walls: the material is drawn in section (owner 2026-09-26).
                wallT={18}
                // What the neighbours hear: the pulse carries on outside,
                // coloured by what each wall lets through at this frequency.
                outside={{ marginM: 4, tlDb: [0, 1, 2, 3].map((b) => massLawTL(boundary[b], viewFreq)) as [number, number, number, number] }}
                selectedId={selectedId}
                onSelect={setSelectedId}
                onDragSource={(id, x, y) => {
                  const pt = dragPoint(scene, x, y);
                  setSources((prev) => prev.map((s) => (s.id === id ? { ...s, x: pt.x, y: pt.y } : s)));
                }}
                onDragListener={(x, y) => setListener(dragPoint(scene, x, y))}
              />
            </View>
          ) : (
            <VizUnavailableCard />
          ),
        params: [
          // SH-35 (owner 2026-11-15, "build waves 1 thru 3", D62): LAYERS last, as on every Wave page.
          {
            kind: 'fader',
            id: 'freq',
            label: 'FREQ',
            value: viewFreqV,
            onChange: setViewFreqV,
            format: () => fmtHz(viewFreq),
            helpKey: 'layers',
          },
          {
            kind: 'group',
            id: 'room',
            label: 'ROOM',
            valueLabel: `${bezelDim(roomW)}×${bezelDim(roomH)}m`,
            helpKey: 'room_builder',
            render: () => (
              // SIDE BY SIDE (lab fix round 2026-11-14, G1b module 16): stacked,
              // the two sliders were 140 px tall in a tray that shows 108 px on a
              // 770-tall phone, so DEPTH's thumb sat under the tray's "more ↓"
              // and could not be dragged, and the web scroll bar cut "12.00 m".
              // One row is 65 px: both sliders in view on every phone.
              <View style={{ flexDirection: 'row', gap: 14 }}>
                <View style={{ flex: 1 }}>
                  <DragSlider value={wV} onChange={setWV} label="WIDTH" readout={`${roomW.toFixed(2)} m`} onHelp={() => p.help('room_builder')} />
                </View>
                <View style={{ flex: 1 }}>
                  <DragSlider value={hV} onChange={setHV} label="DEPTH" readout={`${roomH.toFixed(2)} m`} onHelp={() => p.help('room_builder')} />
                </View>
              </View>
            ),
          },
          {
            kind: 'group',
            id: 'walls',
            label: 'WALLS',
            valueLabel: MATERIAL_SHORT[boundary[selWall]],
            helpKey: 'room_builder',
            render: () => (
              <View style={{ gap: 10 }}>
                <View style={dstyles.chipRow}>
                  {WALL_NAMES.map((w, i) => (
                    <LabChip
                      key={w}
                      label={`${w} · ${MATERIALS[boundary[i]].label.toUpperCase()}`}
                      selected={selWall === i}
                      onPress={() => setSelWall(i)}
                      onLongPress={() => p.help('room_builder')}
                    />
                  ))}
                </View>
                <View style={dstyles.chipRow}>
                  {MATERIAL_KEYS.map((m) => (
                    <LabChip
                      key={m}
                      label={MATERIALS[m].label.toUpperCase()}
                      selected={boundary[selWall] === m}
                      photoHint={!!MATERIAL_PHOTOS[m]}
                      onPress={() =>
                        setBoundary((prev) => prev.map((b, i) => (i === selWall ? m : b)) as [MaterialKey, MaterialKey, MaterialKey, MaterialKey])
                      }
                      // foam/fiberglass long-press → their reference photo; others → the lesson.
                      onLongPress={() => {
                        const photo = MATERIAL_PHOTOS[m];
                        if (photo) openPhoto(photo.file, photo.caption);
                        else p.help('room_builder');
                      }}
                    />
                  ))}
                </View>
                <PlainModelNote>These are typical textbook absorption values for teaching, not lab-tested (ISO 354) product data.</PlainModelNote>
              </View>
            ),
          },
          {
            kind: 'group',
            id: 'sources',
            label: 'SRC',
            valueLabel: `${sources.length}/${BUILDER_MAX_SOURCES}${selIdx ? ` · ${selIdx}` : ''}`,
            helpKey: 'room_builder',
            render: () => (
              <View style={{ gap: 10 }}>
                <View style={dstyles.chipRow}>
                  <LabChip label="+ POINT" selected={false} onPress={() => addSource('point')} onLongPress={() => p.help('room_builder')} />
                  <LabChip label="+ SPEAKER" selected={false} onPress={() => addSource('speaker')} onLongPress={() => p.help('room_builder')} />
                  <LabChip label="+ SUB" selected={false} onPress={() => addSource('sub')} onLongPress={() => p.help('room_builder')} />
                </View>
                {sources.length >= BUILDER_MAX_SOURCES ? (
                  <Text style={dstyles.caption}>Source limit reached (4) — remove one to add another.</Text>
                ) : null}
                <View style={dstyles.chipRow}>
                  {sources.map((s, i) => (
                    <LabChip
                      key={s.id}
                      label={`${i + 1} · ${s.kind.toUpperCase()}`}
                      selected={selectedId === s.id}
                      onPress={() => setSelectedId(selectedId === s.id ? null : s.id)}
                      onLongPress={() => p.help('room_builder')}
                    />
                  ))}
                </View>
                {sel ? (
                  <View style={{ gap: 10 }}>
                    {/* D38 / D75: the engine draws every source at the FREQ lane, so a per-source fader would do nothing. */}
                    <Text style={{ color: colors.textSub, fontSize: 11, lineHeight: 15 }}>
                      SOURCE FREQUENCY: LOCKED. Every source plays at the FREQ fader’s frequency.
                    </Text>
                    <DragSlider
                      value={(sel.levelDb + 24) / 30}
                      onChange={(v) => patchSel({ levelDb: Math.round((v * 30 - 24) * 2) / 2 })}
                      label="LEVEL"
                      readout={`${sel.levelDb >= 0 ? '+' : ''}${sel.levelDb.toFixed(1)} dB`}
                      onHelp={() => p.help('room_builder')}
                      levelTint
                    />
                    <DragSlider
                      value={sel.delayMs / 20}
                      onChange={(v) => patchSel({ delayMs: Math.round(v * 20 * 10) / 10 })}
                      label="DELAY"
                      readout={`${sel.delayMs.toFixed(1)} ms`}
                      onHelp={() => p.help('delay_align')}
                    />
                    <View style={dstyles.chipRow}>
                      <LabChip
                        label="POLARITY Ø INVERT"
                        selected={sel.polarity === -1}
                        onPress={() => patchSel({ polarity: sel.polarity === -1 ? 1 : -1 })}
                        onLongPress={() => p.help('interference')}
                      />
                    </View>
                    {sel.kind === 'speaker' ? (
                      <>
                        <DragSlider
                          value={((sel.aimDeg ?? 0) + 90) / 180}
                          onChange={(v) => patchSel({ aimDeg: Math.round(-90 + v * 180) })}
                          label="AIM"
                          readout={`${sel.aimDeg ?? 0}°`}
                          onHelp={() => p.help('coverage_pattern')}
                        />
                        <View style={dstyles.chipRow}>
                          {COVERAGE_CHIPS.map((c) => (
                            <LabChip
                              key={c}
                              label={`${c}°`}
                              selected={(sel.coverageDeg ?? 90) === c}
                              onPress={() => patchSel({ coverageDeg: c })}
                              onLongPress={() => p.help('coverage_pattern')}
                            />
                          ))}
                        </View>
                      </>
                    ) : null}
                    <GlassButton label="REMOVE SELECTED SOURCE" tint="teal" height={42} fontSize={12.5} onPress={removeSelected} />
                  </View>
                ) : (
                  <Text style={dstyles.caption}>Tap a source, here or in the room, to edit its level, delay and polarity (and a speaker’s aim).</Text>
                )}
              </View>
            ),
          },
          {
            kind: 'group',
            id: 'layers',
            label: 'LAYERS',
            valueLabel: layersShort,
            helpKey: 'layers',
            render: () => <LayerChips layers={layers} onLayers={setLayers} help={p.help} />,
          },
        ],
      }}
      explain={
        <PanelCard>
          {/* WHAT TO TRY first (owner 2026-11-15: "build waves 1 thru 3", D62 item WA-09): the
              page opens on the three recipes the intro promised; the neighbors view, which no
              earlier module taught, follows with its model note (still on screen, owner rule:
              "learn here, measure with a calibrated instrument", 2026-09-26). */}
          <Text style={dstyles.eyebrow}>WHAT TO TRY</Text>
          <Text style={dstyles.body}>
            • Build a cardioid: remove the loudspeaker and place two SUBs 1.2 m apart near the middle of the room, away from the walls (SRC key). Delay the rear one ~3.5 ms and invert its polarity, then set FREQ to about 60 Hz. HEAT shows the energy going forward and a quieter area behind.
          </Text>
          <Text style={dstyles.body}>
            • Find a comb: put one SPEAKER near a GLASS wall, set FREQ to about 2 kHz and turn on ARRIVALS (LAYERS key). Then drag the listener slowly across the room and watch ARRIVALS change and the level readout rise and fall.
          </Text>
          <Text style={dstyles.body}>
            • Meet your room modes: shrink the room to ~4 × 3 m (ROOM key), sweep the FREQ fader from 40 to 120 Hz, and watch loud (red) and quiet (blue) bands appear. Then set two walls to FIBERGLASS and watch RT60 fall.
          </Text>
          <Text style={dstyles.eyebrow}>OUTSIDE THE ROOM — WHAT THE NEIGHBORS HEAR</Text>
          <Text style={dstyles.body}>
            The rings beyond the walls show what each wall lets through at the frequency you are viewing. Each
            material is treated as if it were the whole wall: heavy concrete stops almost everything, glass and drywall let
            the bass out, curtains and foam barely stop anything. Sweep the frequency down and watch more sound escape.
          </Text>
          <PlainModelNote>What gets through is worked out with a teaching mass-law model (transmission loss TL ≈ 20·log10(m·f) − 47 dB, m = wall mass per m²), and the fading is exaggerated. Real isolation depends on construction, gaps and flanking (sound that goes around the wall): measure it with a calibrated meter.</PlainModelNote>
        </PanelCard>
      }
      readouts={
        <PanelCard>
          <Text style={dstyles.eyebrow}>AT THE LISTENER</Text>
          <FoldedReadoutGrid
            help={p.help}
            helpKey="room_builder"
            items={[
              { k: 'ROOM', v: `${roomW.toFixed(1)} × ${roomH.toFixed(1)} m` },
              { k: `LEVEL @ ${fmtHz(viewFreq)}`, v: lvl == null ? '—' : `${lvl.toFixed(1)} dB` },
              { k: '1ST ARRIVAL', v: arrivals.length > 0 ? `${(arrivals[0].t * 1000).toFixed(1)} ms` : '—' },
              { k: 'EARLY (<80 ms)', v: arrivals.length > 0 ? `${Math.max(0, early)} ${early === 1 ? 'arrival' : 'arrivals'}` : '—' },
              { k: 'RT60 @ 500 Hz', v: `${rt500.toFixed(2)} s` },
              { k: 'SOURCES', v: `${sources.length}/${BUILDER_MAX_SOURCES}` },
            ]}
          />
        </PanelCard>
      }
      mistakes={
        <Mistakes
          items={[
            'Measuring reflection angles from the surface instead of the normal.',
            'Thinking absorption and diffusion do the same job — one removes energy, the other redistributes it.',
            'Trying to EQ away comb filtering or a modal null — both come from geometry, so fix the position or the timing.',
            'Expecting a barrier to block bass — long wavelengths diffract around anything smaller than themselves.',
            'Believing two sources give +6 dB everywhere — that happens only where they arrive in phase.',
            'Aligning a sub by tape measure alone — processing latency is invisible to the tape.',
            'Treating the image source as a real loudspeaker rather than a construction that predicts reflections.',
            'Expecting room modes to matter at 5 kHz — they dominate below the Schroeder frequency.',
          ]}
        />
      }
      check={
        <View style={{ gap: 10 }}>
          <CheckQuestion spec={BUILDER_CHECK} />
          {BUILDER_CAPSTONE.map((c, i) => (
            <CheckQuestion key={i} spec={c} />
          ))}
        </View>
      }
    />
  );

}
