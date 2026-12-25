/**
 * wave/modWaveA — Wave Physics Laboratory MODULES 1–8 (v4 MASTER §9.1–9.8):
 * Reflection · Absorption · Diffusion · Refraction · Diffraction ·
 * Interference · Comb Filtering · Standing Waves.
 *
 * Every module is a PRESET of the one Room Builder engine (waveEngine.ts) —
 * a small WaveScene in state, the shared scene views from vizWave, layer
 * chips, DragSliders/LabChips driving the scene, and a ReadoutGrid of real
 * engine numbers. Each module carries the spec's Common Mistakes verbatim-
 * faithful, one CheckQuestion, and the honesty badge (§1.7): everything drawn
 * here is an ILLUSTRATIVE MODEL — geometric/analytic, not a pressure sim.
 *
 * NO Skia in this file: the scene views load solely through
 * skiaGate.requireWaveViz(); pre-Skia clients render VizUnavailableCard and
 * every readout (pure waveEngine math) keeps working.
 *
 * Memo stability contract: all dragged/slid METER values snap to 0.05 m so
 * the heat-map memo key stays stable; scenes keep ≤ 2 sources.
 *
 * RACK UNIT (APE_LAB_UX_PROPOSAL 2026-08-23): all 8 modules are converted —
 * each declares `rack` on WaveLayout: the scene PINS on the stage glass
 * (RoomSceneView letterboxes itself into w×h), the headline readouts print on
 * the bezel, and every control rides the dock (faders on the lane; materials/
 * modes as sticky option trays; layers as a group tray; polarity/diffuser as
 * toggles; MOVE MIC as actions). Prose, full readout grids, secondary curves,
 * mistakes and checks scroll in the well.
 */
import { useCallback, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { ResponseCurveGraph, type ResponseCurve } from '../../../../features/lab/fxViz';
import { LabChip } from '../../LabShell';
import { CheckQuestion, VizUnavailableCard, type CheckSpec } from '../../foundations/bits';
import { PanelCard, dstyles } from '../../digital/bits';
import { PlainModelNote } from '../../foundations/bits';
import { useLabPhoto } from '../../labPhoto';
import { MATERIAL_PHOTOS } from '../materialPhotos';
import { FoldedReadoutGrid, WaveLayout } from './waveLayout';
import { StageAspectReport } from '../../rack/stageAspect';
import {
  MATERIALS,
  MATERIAL_SHORT,
  MATERIAL_BLURBS,
  alphaAt,
  arrivalsAt,
  fieldAt,
  fieldDb,
  imageSources,
  maekawaAttenuationDb,
  modeFrequency,
  modePressure,
  refractedRayHeight,
  responseAt,
  sabineRT,
  speedOfSound,
  type MaterialKey,
  type WaveScene,
  type WaveSource,
} from '../waveEngine';
import { requireWaveViz, type WaveVizModule } from '../skiaGate';
import type { WaveLayers } from '../vizWave';
import type { NameTags } from '../sceneNameTags';
import type { WaveModuleProps } from '../WaveModuleScreen';
import { PLAIN_TERMS } from '../../../../features/lab/plainTerms';

// ─────────────────────────────────────────────────────────────────────────────
// Shared helpers (formatting + the 0.05 m snap contract — no physics here;
// every acoustic number comes from waveEngine).

const HONESTY = 'ILLUSTRATIVE MODEL — GEOMETRIC/ANALYTIC, NOT A PRESSURE SIMULATION';

/** Meter-value snap (0.05 m) — keeps the heat-map memo key stable (contract). */
const snap05 = (v: number) => Math.round(v / 0.05) * 0.05;
const clampSnap = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, snap05(v)));

const fmtM = (m: number) => `${m.toFixed(2)} m`;
const fmtMs = (s: number) => `${(s * 1000).toFixed(1)} ms`;
const fmtHz = (f: number) => (f >= 1000 ? `${Number((f / 1000).toFixed(2))} kHz` : `${Math.round(f)} Hz`);
const fmtDb = (db: number) => `${db >= 0 ? '+' : ''}${db.toFixed(1)} dB`;

const logFrac = (f: number, lo: number, hi: number) =>
  Math.max(0, Math.min(1, Math.log(f / lo) / Math.log(hi / lo)));
const fracLog = (v: number, lo: number, hi: number) => Math.round(lo * Math.pow(hi / lo, v));

/** Slowed visual wavefront rate for the phase clock — faster for higher ƒ. */
const visHzFor = (f: number) => 0.35 + 0.9 * logFrac(f, 63, 8000);

function pt(id: string, x: number, y: number, freq: number): WaveSource {
  return { id, x, y, freq, levelDb: 0, delayMs: 0, polarity: 1, kind: 'point' };
}

/** Source/listener drag handlers with the 0.05 m snap + in-room clamping. */
function useSceneDrag(setScene: React.Dispatch<React.SetStateAction<WaveScene>>) {
  const onDragSource = useCallback(
    (id: string, x: number, y: number) => {
      setScene((sc) => ({
        ...sc,
        sources: sc.sources.map((s) =>
          s.id === id
            ? { ...s, x: clampSnap(x, 0.3, sc.w - 0.3), y: clampSnap(y, 0.3, sc.h - 0.3) }
            : s,
        ),
      }));
    },
    [setScene],
  );
  const onDragListener = useCallback(
    (x: number, y: number) => {
      setScene((sc) => ({
        ...sc,
        listener: { x: clampSnap(x, 0.3, sc.w - 0.3), y: clampSnap(y, 0.3, sc.h - 0.3) },
      }));
    },
    [setScene],
  );
  return { onDragSource, onDragListener };
}

// ── Inner scene hosts — only rendered when viz loaded, so the phase-clock
//    hook (from the viz module) is called unconditionally within them. ──────

function RoomView({
  viz,
  width,
  focused,
  scene,
  freq,
  layers,
  height,
  mode,
  modal,
  scatterWall,
  wallT,
  diffuserPanel,
  listenerKind,
  raysShowLoss,
  onDragSource,
  onDragListener,
  nameTags,
}: {
  viz: WaveVizModule;
  width: number;
  focused: boolean;
  scene: WaveScene;
  freq: number;
  layers: WaveLayers;
  height?: number;
  mode?: 'interference' | 'modal';
  modal?: { nx: number; ny: number };
  /** Wall carrying a WORKING diffuser (0 = top), or null for a specular room. */
  scatterWall?: number | null;
  /** Wall depth on the glass, px (RoomSceneView default 9). */
  wallT?: number;
  /** A diffuser fitted to a wall, drawn in section (Diffusion). */
  diffuserPanel?: { wall: number; depthM: number } | null;
  /** 'mic' draws the listener as a microphone (Comb). */
  listenerKind?: 'head' | 'mic';
  /** Each reflection order's rays fade with the energy it still has at this freq. */
  raysShowLoss?: boolean;
  onDragSource?: (id: string, x: number, y: number) => void;
  onDragListener?: (x: number, y: number) => void;
  /** On-picture names (sceneNameTags); default SPEAKER / YOU. */
  nameTags?: NameTags;
}) {
  const phase = viz.usePhaseClock(focused, visHzFor(freq));
  return (
    <viz.RoomSceneView
      scene={scene}
      width={width}
      height={height}
      freq={freq}
      layers={layers}
      phase={phase}
      mode={mode}
      modal={modal}
      scatterWall={scatterWall}
      wallT={wallT}
      diffuserPanel={diffuserPanel}
      listenerKind={listenerKind}
      raysShowLoss={raysShowLoss}
      onDragSource={onDragSource}
      onDragListener={onDragListener}
      nameTags={nameTags}
    />
  );
}

function BarrierView({
  viz,
  width,
  height,
  focused,
  freq,
  barrierM,
}: {
  viz: WaveVizModule;
  width: number;
  height?: number;
  focused: boolean;
  freq: number;
  /** Real barrier height, m — the view draws it to scale. */
  barrierM: number;
}) {
  const phase = viz.usePhaseClock(focused, visHzFor(freq));
  return <viz.BarrierSceneView width={width} height={height} freq={freq} barrierM={barrierM} phase={phase} />;
}

function GradientView({
  viz,
  width,
  height,
  focused,
  gradient01,
  wind01,
}: {
  viz: WaveVizModule;
  width: number;
  height?: number;
  focused: boolean;
  gradient01: number;
  wind01: number;
}) {
  const phase = viz.usePhaseClock(focused, 0.5);
  return <viz.GradientSceneView width={width} height={height} gradient01={gradient01} wind01={wind01} phase={phase} />;
}

/** PRESSURE / HEAT / RAYS / ARRIVALS layer chips (v4 §10.1 launch set). */
function LayerChips({
  layers,
  onChange,
  help,
  raysKey = 'layers',
}: {
  layers: WaveLayers;
  onChange: (l: WaveLayers) => void;
  help: (k?: string) => void;
  raysKey?: string;
}) {
  const t = (k: keyof WaveLayers) => onChange({ ...layers, [k]: !layers[k] });
  return (
    <View style={dstyles.chipRow}>
      <LabChip label="PRESSURE" selected={layers.pressure} onPress={() => t('pressure')} onLongPress={() => help('layers')} />
      <LabChip label="WAVE FIELD" selected={layers.heat} onPress={() => t('heat')} onLongPress={() => help('layers')} />
      <LabChip label="RAYS" selected={layers.rays} onPress={() => t('rays')} onLongPress={() => help(raysKey)} />
      <LabChip label="ARRIVALS" selected={layers.arrivals} onPress={() => t('arrivals')} onLongPress={() => help('arrivals')} />
    </View>
  );
}

/** Dock LAYERS value — first letters of the active layer chips ('OFF' if none;
 *  W = WAVE FIELD, this file's label for the heat layer). */
const layersShort = (l: WaveLayers) =>
  [l.pressure && 'P', l.heat && 'W', l.rays && 'R', l.arrivals && 'A'].filter(Boolean).join('·') || 'OFF';

/** The spec's per-module Common Mistakes (§9) — embedded verbatim-faithful. */
function MistakesCard({ items }: { items: string[] }) {
  return (
    <PanelCard>
      <Text style={dstyles.eyebrow}>COMMON MISTAKES</Text>
      {items.map((m) => (
        <Text key={m} style={dstyles.body}>
          {'•'} {m}
        </Text>
      ))}
    </PanelCard>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// MODULE 1 — REFLECTION VISUALIZER (§9.1)

const REFLECTION_MATS: MaterialKey[] = ['concrete', 'glass', 'wood', 'drywall', 'curtain', 'foam', 'fiberglass'];

const REFLECTION_MISTAKES = [
  'Measuring the reflection angle from the surface instead of the NORMAL.',
  'Thinking reflection is lossless — energy is absorbed at each bounce.',
  'Treating the image source as a real second speaker — it is only a way to work out the bounce.',
  'Forgetting that the path-length difference creates the time delay behind comb filtering.',
];

const REFLECTION_CHECK: CheckSpec = {
  question:
    'RAYS draws each reflection as a straight line from an "image source" mirrored behind the wall. What is that image source?',
  options: [
    'A real second sound source that the wall creates',
    'A modeling idea that predicts the bounce’s path, time and level',
    'The listener’s mirror image',
    'A rendering error in the simulation',
  ],
  why: { 0: 'The wall makes no sound of its own. Count the speakers in the room.', 2: 'The listener emits nothing. The rays start behind the wall, mirrored from the speaker.', 3: 'It is drawn on purpose: it predicts where and when each bounce arrives.' },
  correctIdx: 1,
  reveal:
    'No second loudspeaker exists. Mirroring the source across the wall turns the bent reflection path into ONE straight line. That one line gives you the path length, the arrival time and the level. Treating it as a real source is this module’s classic mistake.',
  wrongHint: 'Nothing new is emitting sound — the wall only redirects what the one source made.',
};

export function ReflectionModule(p: WaveModuleProps) {
  const viz = useState(() => requireWaveViz())[0];
  const openPhoto = useLabPhoto();
  const [scene, setScene] = useState<WaveScene>(() => ({
    w: 8,
    h: 6,
    boundary: ['concrete', 'concrete', 'concrete', 'concrete'],
    sources: [pt('s1', 2.2, 3.6, 1000)],
    listener: { x: 5.8, y: 2.6 },
    tempC: 20,
  }));
  const [layers, setLayers] = useState<WaveLayers>({ pressure: true, heat: false, rays: true, arrivals: true });
  const { onDragSource, onDragListener } = useSceneDrag(setScene);

  const freq = scene.sources[0].freq;
  const setFreq = (f: number) =>
    setScene((sc) => ({ ...sc, sources: sc.sources.map((s) => ({ ...s, freq: f })) }));
  const mat = scene.boundary[0];
  const setMat = (m: MaterialKey) => setScene((sc) => ({ ...sc, boundary: [m, m, m, m] }));
  const alpha = alphaAt(mat, freq);

  const arrivals = useMemo(
    () => arrivalsAt(scene, scene.listener.x, scene.listener.y, freq, 1),
    [scene, freq],
  );
  const direct = arrivals.find((a) => a.bounces.length === 0);
  const first = arrivals.find((a) => a.bounces.length === 1);
  // The 1st reflection's LEVEL relative to the direct sound — the arrival number
  // that moves with EVERYTHING: spreading (position), material gain, and
  // frequency-dependent α. So changing any setting re-solves the arrivals.
  const firstRelDb = direct && first ? first.levelDb - direct.levelDb : null;

  const readouts = [
    { k: 'DIRECT PATH', v: direct ? `${fmtM(direct.pathLen)} · ${fmtMs(direct.t)}` : '—' },
    { k: '1ST REFLECTION', v: first ? `${fmtM(first.pathLen)} · ${fmtMs(first.t)}` : '—' },
    {
      k: '1ST REFL. LEVEL',
      v: firstRelDb != null ? `${firstRelDb <= -0.05 ? '−' : ''}${Math.abs(firstRelDb).toFixed(1)} dB` : '—',
    },
    {
      k: 'PATH DIFFERENCE',
      v:
        direct && first
          ? `+${(first.pathLen - direct.pathLen).toFixed(2)} m · +${((first.t - direct.t) * 1000).toFixed(1)} ms`
          : '—',
    },
    { k: 'REFLECTION LOSS', v: alpha >= 0.999 ? 'TOTAL' : `${(-10 * Math.log10(1 - alpha)).toFixed(1)} dB / bounce` },
  ];

  return (
    <WaveLayout
      rack={{
        size: 'L',
        badge: HONESTY,
        onHelp: p.help,
        onGuide: () => p.help('layers'),
        initialParam: 'freq',
        bezel: [
          { k: 'DIRECT', v: direct ? fmtMs(direct.t) : '—', helpKey: 'reflection' },
          { k: '1ST REFL', v: first ? fmtMs(first.t) : '—', helpKey: 'reflection' },
          {
            k: 'REFL LVL',
            v: firstRelDb != null ? `${firstRelDb <= -0.05 ? '−' : ''}${Math.abs(firstRelDb).toFixed(1)} dB` : '—',
            helpKey: 'reflection',
          },
          {
            k: 'LOSS/BNC',
            v: alpha >= 0.999 ? 'TOTAL' : `${(-10 * Math.log10(1 - alpha)).toFixed(1)} dB`,
            helpKey: 'materials',
          },
        ],
        stage: (w, h) =>
          viz ? (
            <RoomView
              viz={viz}
              width={w}
              height={h}
              focused={p.focused}
              scene={scene}
              freq={freq}
              layers={layers}
              // Deep walls: the material is drawn in section (owner 2026-09-26).
              wallT={18}
              raysShowLoss
              onDragSource={onDragSource}
              onDragListener={onDragListener}
            />
          ) : (
            <VizUnavailableCard />
          ),
        params: [
          {
            kind: 'fader',
            id: 'freq',
            label: 'FREQ',
            value: logFrac(freq, 63, 8000),
            onChange: (v) => setFreq(fracLog(v, 63, 8000)),
            format: () => fmtHz(freq),
            helpKey: 'reflection',
          },
          {
            kind: 'options',
            id: 'mat',
            label: 'MAT',
            valueLabel: MATERIAL_SHORT[mat],
            selectedId: mat,
            onSelect: (id) => setMat(id as MaterialKey),
            sticky: true,
            helpKey: 'materials',
            options: REFLECTION_MATS.map((m) => ({
              id: m,
              label: MATERIALS[m].label.toUpperCase(),
              blurb: MATERIAL_BLURBS[m],
              photoHint: !!MATERIAL_PHOTOS[m],
              // foam/fiberglass long-press → their reference photo; others → the lesson.
              onLongPress: () => {
                const photo = MATERIAL_PHOTOS[m];
                if (photo) openPhoto(photo.file, photo.caption);
                else p.help('materials');
              },
            })),
          },
          {
            kind: 'group',
            id: 'layers',
            label: 'LAYERS',
            valueLabel: layersShort(layers),
            helpKey: 'layers',
            render: () => <LayerChips layers={layers} onChange={setLayers} help={p.help} raysKey="image_source" />,
          },
        ],
      }}
      explain={
        <PanelCard>
          {mat === 'concrete' ? (
            <Text style={dstyles.caption}>
              Concrete reflects nearly the same at every frequency, so FREQ barely changes the rays here.
              Pick another MAT, such as foam, and the rays fade as the wall absorbs more.
            </Text>
          ) : null}
          <Text style={dstyles.eyebrow}>ANGLE FROM THE NORMAL</Text>
          <Text style={dstyles.body}>
            Angle in equals angle out — measured from the NORMAL, the line perpendicular to the wall,
            never from the surface itself. A ray grazing along a wall has a large angle of incidence,
            not a small one. Every bounce also costs energy: the wall keeps a share of it (α). So a reflection arrives late because its path is longer, and weaker because the wall took some of it. The REFLECTION LOSS readout shows how much each bounce loses.
          </Text>
          <Text style={dstyles.eyebrow}>THE IMAGE SOURCE — A MODEL, NOT A REAL SOURCE</Text>
          <Text style={dstyles.body}>
            The RAYS layer builds each reflection by mirroring the source across the wall and drawing a
            straight line from that IMAGE. It is a modeling device that predicts path length, delay and
            level in one move — nothing behind the wall is making sound. The PATH DIFFERENCE it predicts
            is the exact time offset that carves comb filters in Module 7.
          </Text>
          <Text style={dstyles.caption}>
            Drag the source and the listener on the display — the rays and arrival numbers update right away.
          </Text>
        </PanelCard>
      }
      readouts={
        <PanelCard>
          <Text style={dstyles.eyebrow}>AT THE LISTENER</Text>
          <FoldedReadoutGrid items={readouts} help={p.help} helpKey="reflection" />
        </PanelCard>
      }
      mistakes={<MistakesCard items={REFLECTION_MISTAKES} />}
      check={<CheckQuestion spec={REFLECTION_CHECK} />}
    />
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// MODULE 2 — ABSORPTION LABORATORY (§9.2)

const ABSORB_MATS: MaterialKey[] = [
  'concrete', 'glass', 'drywall', 'wood', 'curtain', 'carpet', 'foam', 'fiberglass', 'audience',
];

const ABSORB_MISTAKES = [
  'Thinking any absorber soaks up everything — absorption is FREQUENCY-DEPENDENT; thin porous absorbers soak up highs, not lows.',
  'Trying to absorb bass with thin foam — lows need thick absorbers, tuned traps (membrane or Helmholtz) or an air gap behind the panel.',
  'Confusing absorption (reduces reflections inside) with soundproofing/isolation (stops transmission).',
  'Over-absorbing, which leaves a dead, unnatural room.',
];

const ABSORB_CHECK: CheckSpec = {
  question: 'A control room booms at 60 Hz. You cover every wall in 5 cm acoustic foam. What changes?',
  options: [
    'The boom disappears — foam absorbs everything',
    'The highs get drier but the 60 Hz boom barely moves',
    'The boom gets louder',
    'Outside noise stops getting in',
  ],
  why: { 0: 'Read α @ 125 Hz with ACOUSTIC FOAM: thin foam takes little of the lows.', 2: 'Foam takes energy away; it cannot add bass. Compare α 125 Hz with α 4 kHz.', 3: 'Absorption is not soundproofing: foam tames echoes, not sound passing through the walls.' },
  correctIdx: 1,
  reveal:
    'Check foam’s α: 0.11 at 125 Hz, but 0.98–0.99 from 2 kHz up. Thin porous absorbers work where air particle velocity is high — roughly a quarter wavelength off the wall. At 60 Hz that is about 1.4 m out; a 5 cm panel sits in nearly still air and does almost nothing. Bass needs thickness, an air gap, or tuned traps.',
  wrongHint: 'Read the α @ 125 Hz cell with FOAM selected — then the α @ 4 kHz cell.',
};

export function AbsorptionModule(p: WaveModuleProps) {
  const viz = useState(() => requireWaveViz())[0];
  const openPhoto = useLabPhoto();
  const [scene, setScene] = useState<WaveScene>(() => ({
    w: 7,
    h: 5,
    boundary: ['drywall', 'drywall', 'drywall', 'drywall'],
    sources: [pt('s1', 2, 2.5, 500)],
    listener: { x: 5, y: 2.5 },
    tempC: 20,
  }));
  const [layers, setLayers] = useState<WaveLayers>({ pressure: true, heat: false, rays: true, arrivals: false });
  const { onDragSource, onDragListener } = useSceneDrag(setScene);

  const freq = scene.sources[0].freq;
  const setFreq = (f: number) =>
    setScene((sc) => ({ ...sc, sources: sc.sources.map((s) => ({ ...s, freq: f })) }));
  const mat = scene.boundary[0];
  const setMat = (m: MaterialKey) => setScene((sc) => ({ ...sc, boundary: [m, m, m, m] }));
  const alpha = alphaAt(mat, freq);

  const readouts = [
    { k: `α @ ${fmtHz(freq)}`, v: alpha.toFixed(2) },
    { k: 'ENERGY AFTER 1 BOUNCE', v: `${((1 - alpha) * 100).toFixed(0)} %` },
    { k: 'α @ 125 Hz', v: alphaAt(mat, 125).toFixed(2) },
    { k: 'α @ 4 kHz', v: alphaAt(mat, 4000).toFixed(2) },
    { k: 'RT60 @ 125 Hz', v: `${sabineRT(scene, 125).toFixed(2)} s` },
    { k: 'RT60 @ 500 Hz', v: `${sabineRT(scene, 500).toFixed(2)} s` },
    { k: 'RT60 @ 2 kHz', v: `${sabineRT(scene, 2000).toFixed(2)} s` },
  ];

  return (
    <WaveLayout
      rack={{
        size: 'L',
        badge: HONESTY,
        onHelp: p.help,
        onGuide: () => p.help('layers'),
        initialParam: 'freq',
        bezel: [
          { k: `α @ ${fmtHz(freq)}`, v: alpha.toFixed(2), flex: 1.2, helpKey: 'absorption' },
          { k: '1 BOUNCE', v: `${((1 - alpha) * 100).toFixed(0)} %`, helpKey: 'absorption' },
          { k: 'α 125 Hz', v: alphaAt(mat, 125).toFixed(2), helpKey: 'absorption' },
          { k: 'α 4 kHz', v: alphaAt(mat, 4000).toFixed(2), helpKey: 'absorption' },
        ],
        stage: (w, h) =>
          viz ? (
            <RoomView
              viz={viz}
              width={w}
              height={h}
              focused={p.focused}
              scene={scene}
              freq={freq}
              layers={layers}
              // Deep walls: the material is drawn in section (owner 2026-09-26).
              wallT={18}
              raysShowLoss
              onDragSource={onDragSource}
              onDragListener={onDragListener}
            />
          ) : (
            <VizUnavailableCard />
          ),
        params: [
          {
            kind: 'fader',
            id: 'freq',
            label: 'FREQ',
            value: logFrac(freq, 63, 8000),
            onChange: (v) => setFreq(fracLog(v, 63, 8000)),
            format: () => fmtHz(freq),
            helpKey: 'absorption',
          },
          {
            kind: 'options',
            id: 'mat',
            label: 'MAT',
            valueLabel: MATERIAL_SHORT[mat],
            selectedId: mat,
            onSelect: (id) => setMat(id as MaterialKey),
            sticky: true,
            helpKey: 'materials',
            options: ABSORB_MATS.map((m) => ({
              id: m,
              label: MATERIALS[m].label.toUpperCase(),
              blurb: MATERIAL_BLURBS[m],
              photoHint: !!MATERIAL_PHOTOS[m],
              // foam/fiberglass long-press → their reference photo; others → the lesson.
              onLongPress: () => {
                const photo = MATERIAL_PHOTOS[m];
                if (photo) openPhoto(photo.file, photo.caption);
                else p.help('materials');
              },
            })),
          },
          {
            kind: 'group',
            id: 'layers',
            label: 'LAYERS',
            valueLabel: layersShort(layers),
            helpKey: 'layers',
            render: () => <LayerChips layers={layers} onChange={setLayers} help={p.help} />,
          },
        ],
      }}
      explain={
        <PanelCard>
          <Text style={dstyles.eyebrow}>WHY BASS SURVIVES</Text>
          <Text style={dstyles.body}>
            {/* WA-05 (owner 2026-11-15, "build waves 1 thru 3", D62): RT60 in the ONE shared
                sentence (plainTerms.ts), first, before its first use; a sentence out to make room. */}
            {PLAIN_TERMS.rt60.sentence} Slide the frequency down with a porous material selected (foam, fiberglass, curtains,
            carpet) and watch α (the share of the sound absorbed) drop: those materials absorb by friction where air particle
            VELOCITY is high — about a quarter wavelength off the wall. At 4 kHz that is ~2 cm; at
            125 Hz it is ~69 cm. That is why
            the RT60 table shows a long decay time at 125 Hz while the mids and highs die away quickly. It is also why real bass control means thickness, air gaps or tuned traps (membrane or Helmholtz).
          </Text>
          <Text style={dstyles.eyebrow}>ABSORPTION ≠ SOUNDPROOFING</Text>
          <Text style={dstyles.body}>
            α describes what happens to reflections INSIDE the room. Stopping sound from crossing the
            wall is isolation — mass, decoupling and sealing — a different job entirely. A foam-lined
            room can sound dead inside and still leak like a sieve.
          </Text>
          <Text style={dstyles.caption}>Treat the walls (MAT key) — every boundary takes the material you pick.</Text>
        </PanelCard>
      }
      readouts={
        <PanelCard>
          <Text style={dstyles.eyebrow}>ABSORPTION & DECAY</Text>
          <FoldedReadoutGrid items={readouts} help={p.help} helpKey="absorption" />
          <PlainModelNote>The reverb time (Sabine) treats this 2-D room as 3 m tall and uses typical textbook absorption values, not ISO 354 product data.</PlainModelNote>
        </PanelCard>
      }
      mistakes={<MistakesCard items={ABSORB_MISTAKES} />}
      check={<CheckQuestion spec={ABSORB_CHECK} />}
    />
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// MODULE 3 — DIFFUSION LABORATORY (§9.3)

const DIFFUSION_MISTAKES = [
  'Thinking diffusion absorbs/removes energy — it SCATTERS it and keeps most of it.',
  'Confusing diffusion with absorption (scatter vs remove).',
  'Placing diffusers too close to the listener — the scattered field needs distance to form.',
  'Expecting a diffuser to work BELOW its design frequency — well depth sets the low limit.',
];

const DIFFUSION_CHECK: CheckSpec = {
  question: 'You put a diffuser on a flat, hard wall. The total reflected energy…',
  options: [
    'Drops to nearly zero — diffusers are better absorbers',
    'Stays almost the same, but spreads over many directions and times',
    'Doubles — diffusers amplify reflections',
    'Only the bass is removed; the highs bounce on',
  ],
  why: { 0: 'A diffuser scatters rather than absorbs. Read ENERGY RETURNED with it on and off.', 2: 'A passive panel cannot add energy. Read ENERGY RETURNED.', 3: 'A diffuser spreads sound rather than removing it. Watch the fan of rays.' },
  correctIdx: 1,
  reveal:
    'Diffusion REDISTRIBUTES energy; absorption REMOVES it. A diffuser breaks one hard specular bounce into many weaker, time-smeared ones — the room keeps its life and energy without the harsh mirror reflection. Watch the ENERGY RETURNED readout: it does not move when you toggle the diffuser.',
  wrongHint: 'Scatter vs remove — which one is the diffuser’s job?',
};

export function DiffusionModule(p: WaveModuleProps) {
  const viz = useState(() => requireWaveViz())[0];
  const [scene, setScene] = useState<WaveScene>(() => ({
    w: 7,
    h: 5,
    boundary: ['concrete', 'concrete', 'concrete', 'concrete'],
    sources: [pt('s1', 2, 2.2, 1000)],
    listener: { x: 5, y: 2.2 },
    tempC: 20,
  }));
  // PRESSURE starts ON: the pulse bursting apart at the diffuser is the
  // lesson (owner 2026-09-26).
  const [layers, setLayers] = useState<WaveLayers>({ pressure: true, heat: false, rays: true, arrivals: true });
  const [diffuser, setDiffuser] = useState(true);
  const [depth, setDepth] = useState(0.2); // meters, snapped 0.05
  const { onDragSource, onDragListener } = useSceneDrag(setScene);

  const freq = scene.sources[0].freq;
  const setFreq = (f: number) =>
    setScene((sc) => ({ ...sc, sources: sc.sources.map((s) => ({ ...s, freq: f })) }));
  const alpha = alphaAt('concrete', freq);
  const fLow = speedOfSound(scene.tempC) / (2 * depth);
  const scatters = diffuser && freq >= fLow;

  const readouts = [
    { k: 'TOP WALL', v: diffuser ? 'DIFFUSER' : 'FLAT — SPECULAR' },
    { k: 'DIFFUSER DEPTH', v: fmtM(depth), helpKey: 'diffusion_depth' },
    { k: 'LOWEST SCATTERED ƒ', v: `${fmtHz(fLow)} = c / (2 × depth)` },
    {
      k: `THIS ƒ (${fmtHz(freq)})`,
      v: !diffuser ? 'ONE SPECULAR RAY' : scatters ? 'SCATTERED — MANY DIM RAYS' : 'SPECULAR — BELOW DESIGN ƒ',
    },
    { k: 'ENERGY RETURNED', v: `${((1 - alpha) * 100).toFixed(0)} % — SAME ON OR OFF` },
  ];

  return (
    <WaveLayout
      rack={{
        size: 'L',
        badge: HONESTY,
        onHelp: p.help,
        onGuide: () => p.help('diffusion'),
        initialParam: 'depth',
        bezel: [
          { k: 'TOP WALL', v: diffuser ? 'DIFFUSER' : 'FLAT', helpKey: 'diffusion' },
          { k: 'DEPTH', v: fmtM(depth), helpKey: 'diffusion_depth' },
          { k: 'MIN ƒ', v: fmtHz(fLow), helpKey: 'diffusion_depth' },
          {
            k: `@ ${fmtHz(freq)}`,
            // ≤ 7 mono characters: 'SPECULAR'/'SCATTERED' truncated on a
            // 375-wide phone (legibility pass 2026-09-25). The prose and the
            // guide keep the word "specular"; the glass says what it does.
            v: !diffuser ? 'MIRROR' : scatters ? 'SCATTER' : 'BELOW ƒ',
            helpKey: 'diffusion',
          },
        ],
        stage: (w, h) =>
          viz ? (
            <RoomView
              viz={viz}
              width={w}
              height={h}
              focused={p.focused}
              scene={scene}
              freq={freq}
              layers={layers}
              // Wall 0 is the TOP wall — the one this module fits the diffuser
              // to. Passed ONLY when it is actually scattering (fitted AND above
              // the design ƒ), so the drawing agrees with the bezel: below
              // `fLow` it stays a mirror, which is the whole point of DEPTH.
              scatterWall={scatters ? 0 : null}
              // The panel itself, drawn on the top wall whenever it is fitted;
              // its wells deepen with DEPTH (owner 2026-09-26). Deep walls so
              // the wells read.
              diffuserPanel={diffuser ? { wall: 0, depthM: depth } : null}
              wallT={18}
              onDragSource={onDragSource}
              onDragListener={onDragListener}
            />
          ) : (
            <VizUnavailableCard />
          ),
        params: [
          // SH-35 (owner 2026-11-15, "build waves 1 thru 3", D62): FREQ first, LAYERS last, on every Wave page that has them.
          {
            kind: 'fader',
            id: 'freq',
            label: 'FREQ',
            value: logFrac(freq, 125, 8000),
            onChange: (v) => setFreq(fracLog(v, 125, 8000)),
            format: () => fmtHz(freq),
            helpKey: 'diffusion',
          },
          {
            kind: 'fader',
            id: 'depth',
            label: 'DEPTH',
            value: (depth - 0.05) / 0.55,
            onChange: (v) => setDepth(clampSnap(0.05 + v * 0.55, 0.05, 0.6)),
            format: () => fmtM(depth),
            helpKey: 'diffusion_depth',
          },
          {
            kind: 'toggle',
            id: 'diffuser',
            label: 'DIFFUSER',
            value: diffuser,
            onToggle: () => setDiffuser(!diffuser),
            helpKey: 'diffusion',
          },
          {
            kind: 'group',
            id: 'layers',
            label: 'LAYERS',
            valueLabel: layersShort(layers),
            helpKey: 'layers',
            render: () => <LayerChips layers={layers} onChange={setLayers} help={p.help} />,
          },
        ],
      }}
      explain={
        <PanelCard>
          <Text style={dstyles.eyebrow}>SCATTER ≠ REMOVE</Text>
          <Text style={dstyles.body}>
            A flat hard wall returns one strong mirror-image (SPECULAR) reflection. A diffuser breaks
            that single ray into many weaker ones fanning from the bounce point, smeared slightly in
            time — the ENERGY RETURNED readout stays the same, so the diffuser took nothing away. That is the whole point: a diffuser keeps the room lively and breaks up the harsh single slap. If you want energy GONE, that
            is absorption (Module 2) — a different tool for a different problem.
          </Text>
          <Text style={dstyles.eyebrow}>DEPTH SETS THE LOW LIMIT — AND DISTANCE MATTERS</Text>
          <Text style={dstyles.body}>
            A diffuser only scatters waves short enough to notice its wells (the slots in its face): the lowest scattered
            frequency is roughly c / (2 × depth). Slide the depth and watch the limit move — below it
            the surface acts like a plain flat wall. Distance matters too: right up against the diffuser you hear each well by itself, not one even blend. As a rough
            guide, stay at least one wavelength of that lowest scattered frequency away; farther is better.
          </Text>
        </PanelCard>
      }
      readouts={
        <PanelCard>
          <Text style={dstyles.eyebrow}>DIFFUSER STATUS</Text>
          <FoldedReadoutGrid items={readouts} help={p.help} helpKey="diffusion" />
          <PlainModelNote>With a flat wall, the drawing shows one mirror (specular) ray. A working diffuser fans that same energy into many dim rays from the bounce point: spread, not removed.</PlainModelNote>
        </PanelCard>
      }
      mistakes={<MistakesCard items={DIFFUSION_MISTAKES} />}
      check={<CheckQuestion spec={DIFFUSION_CHECK} />}
    />
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// MODULE 4 — REFRACTION LABORATORY (§9.4)

const REFRACTION_MISTAKES = [
  'Thinking sound only travels straight — gradients bend it.',
  'Confusing refraction (gradual bending through a medium) with reflection or diffraction.',
  'Forgetting why sound carries far at night and over water: the inversion bends it DOWN.',
  'Assuming the wind blows the sound along — it is the GRADIENT (faster wind higher up) that makes sound carry differently upwind and downwind.',
];

const REFRACTION_CHECK: CheckSpec = {
  question: 'An outdoor concert across a lake sounds startlingly close at night. Why?',
  options: [
    'Water reflects sound like a mirror straight to you',
    'Cool air near the water, under warmer air, bends the sound back down',
    'Night air is denser, so sound is simply louder',
    'The wind carries the sound at its own speed',
  ],
  why: { 0: 'Water does reflect, but that is true by day too. Set GRAD to INVERSION and watch the ray.', 2: 'Denser air barely changes the level. Watch which way the ray bends with INVERSION.', 3: 'The effect happens on still nights too. Set GRAD to INVERSION and watch the ray.' },
  correctIdx: 1,
  reveal:
    'A temperature INVERSION: the water cools the air at the surface while the air above stays warm. Sound runs faster in the warm layer aloft, so wavefronts tilt and rays curve back DOWN instead of lifting away — energy that would have escaped overhead returns to ear level, kilometer after kilometer.',
  wrongHint: 'Think about which layer of air carries sound faster — and which way that bends the ray.',
};

export function RefractionModule(p: WaveModuleProps) {
  const viz = useState(() => requireWaveViz())[0];
  const [grad, setGrad] = useState(0.5); // −1 lapse … +1 inversion (snapped 0.05)
  const [wind, setWind] = useState(0); // 0..1 shear (snapped 0.05)

  const tempC = 20;
  // Disclosed teaching model: ±8 °C at 60 m — the SAME gradient the rays use
  // (grad × 0.08 (m/s)/m × 60 m ≈ ±4.8 m/s ≈ ±8 °C). "Aloft" is now a stated
  // height, not a floating number (QA 2026-09-26).
  const ALOFT_M = 60;
  const tempAloft = tempC + grad * 8;
  const cGround = speedOfSound(tempC);
  const cAloft = speedOfSound(tempAloft);
  // WIND MUST REACH THE READOUTS (fix 2026-08-28). GradientSceneView bends the
  // drawn rays with `(gradient01 + wind * 0.55/1.2) * 0.08` (one model with
  // these readouts since 2026-09-26); originally BEND and RAY @150m
  // were computed from `grad` alone — so pushing WIND to max curved the rays
  // onto the audience while the bezel still read "STRAIGHT", contradicting the
  // module's own prose ("wind SHEAR … bends rays down"). Express the shear as
  // an equivalent gradient using the SAME relative weight the drawing uses.
  const effGrad = grad + wind * (0.55 / 1.2);
  const rayH = refractedRayHeight(2, 150, effGrad * 0.08, tempC);
  const bend =
    effGrad > 0.1 ? 'DOWN — SOUND CARRIES' : effGrad < -0.1 ? 'UP — LIFTS OVER HEADS' : 'STRAIGHT';

  const readouts = [
    { k: 'c @ GROUND (20 °C)', v: `${cGround.toFixed(1)} m/s` },
    { k: `c @ ${ALOFT_M} m (${tempAloft.toFixed(0)} °C)`, v: `${cAloft.toFixed(1)} m/s` },
    { k: 'BEND DIRECTION', v: bend },
    // Height ABOVE THE GROUND of the level-launched (amber) ray at the
    // listener — not a direction. "0.7 m UP" beside "BEND DOWN" read as a
    // contradiction (walkthrough 2026-09-26).
    { k: 'AMBER RAY HEIGHT @ 150 m (LAUNCHED LEVEL FROM 2 m)', v: rayH <= 0 ? 'AT THE GROUND — HEARD' : `${rayH.toFixed(1)} m ABOVE GROUND` },
  ];

  const gradReadout = grad > 0.1 ? 'INVERSION (warm aloft)' : grad < -0.1 ? 'LAPSE (cool aloft)' : 'NEUTRAL';
  const windReadout = wind < 0.05 ? 'CALM' : `${(wind * 12).toFixed(0)} m/s aloft`;

  return (
    <WaveLayout
      rack={{
        size: 'L',
        badge: HONESTY,
        onHelp: p.help,
        onGuide: () => p.help('refraction'),
        initialParam: 'grad',
        bezel: [
          // Whole m/s on the bezel ("343.2 m/s" truncated to "343.2 …" on a
          // 390-wide phone, legibility pass 2026-09-25); the well's readouts
          // right below keep the 0.1 m/s figure.
          { k: 'c GROUND', v: `${cGround.toFixed(0)} m/s`, helpKey: 'refraction' },
          { k: `c @${ALOFT_M}m ${tempAloft.toFixed(0)}°`, v: `${cAloft.toFixed(0)} m/s`, flex: 1.15, helpKey: 'refraction' },
          { k: 'BEND', v: effGrad > 0.1 ? 'DOWN' : effGrad < -0.1 ? 'UP' : 'STRAIGHT', helpKey: 'refraction' },
          { k: 'H @150 m', v: rayH <= 0 ? 'GROUND' : `${rayH.toFixed(1)} m`, helpKey: 'refraction' },
        ],
        stage: (w, h) =>
          viz ? (
            <GradientView viz={viz} width={w} height={h} focused={p.focused} gradient01={grad} wind01={wind} />
          ) : (
            <VizUnavailableCard />
          ),
        params: [
          {
            kind: 'fader',
            id: 'grad',
            label: 'GRAD',
            value: (grad + 1) / 2,
            onChange: (v) => setGrad(clampSnap(v * 2 - 1, -1, 1)),
            format: () => gradReadout,
            formatShort: () => (grad > 0.1 ? 'INVERS' : grad < -0.1 ? 'LAPSE' : 'NEUT'),
            helpKey: 'refraction',
          },
          {
            kind: 'fader',
            id: 'wind',
            label: 'WIND',
            value: wind,
            onChange: (v) => setWind(clampSnap(v, 0, 1)),
            format: () => windReadout,
            formatShort: () => (wind < 0.05 ? 'CALM' : `${(wind * 12).toFixed(0)}m/s`),
            helpKey: 'refraction',
          },
        ],
      }}
      explain={
        <PanelCard>
          <Text style={dstyles.eyebrow}>WHY SOUND CARRIES AT NIGHT AND OVER WATER</Text>
          <Text style={dstyles.body}>
            Sound runs faster in warm air. In the daytime (LAPSE — warm ground, cool air above), the upper part of
            each wavefront lags, tilting rays UP and away: the show gets quiet two fields over. At
            night, and especially over water, the surface air cools under a warm layer (INVERSION):
            now the wavefront tops run faster, rays curve back DOWN, and sound that should have
            escaped overhead lands at ear level far away. The speaker and its level have not changed; the air bends the sound like a lens.
          </Text>
          <Text style={dstyles.eyebrow}>WIND BARELY PUSHES SOUND — GRADIENTS BEND IT</Text>
          <Text style={dstyles.body}>
            Wind moves at a few m/s; sound at ~343 m/s — the breeze does carry sound, but only nudges its speed. What matters is the wind GRADIENT, also called wind SHEAR: wind is faster higher up, so downwind the effective sound speed grows
            with height (bends rays down — louder) while upwind it shrinks with height (bends rays up
            — quieter). The difference between upwind and downwind at an outdoor show comes mostly from this bending, not from the wind carrying the sound.
          </Text>
        </PanelCard>
      }
      readouts={
        <PanelCard>
          <Text style={dstyles.eyebrow}>SOUND SPEED & RAY</Text>
          <FoldedReadoutGrid items={readouts} help={p.help} helpKey="refraction" />
          <PlainModelNote>A teaching model: the air temperature changes evenly with height, ±8 °C at 60 m.</PlainModelNote>
        </PanelCard>
      }
      mistakes={<MistakesCard items={REFRACTION_MISTAKES} />}
      check={<CheckQuestion spec={REFRACTION_CHECK} />}
    />
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// MODULE 5 — DIFFRACTION LABORATORY (§9.5)

const DIFFRACTION_MISTAKES = [
  'Thinking a barrier fully blocks sound — lows WRAP AROUND; the highs are shadowed most.',
  'Forgetting to compare sizes — waves bend around objects about one wavelength in size or smaller.',
  'Expecting a small object to block bass.',
  'Believing a "shadow zone" is silence — it is attenuation, mostly of highs.',
];

const DIFFRACTION_CHECK: CheckSpec = {
  question: 'Standing well behind a tall highway noise barrier, what do you actually hear?',
  options: [
    'Silence — the wall blocks the road completely',
    'Mostly the low rumble — long wavelengths bend over the top; the highs are shadowed',
    'Mostly tire hiss — highs bend over the top; the lows are blocked',
    'Exactly the same as without the barrier',
  ],
  why: { 0: 'A shadow zone is not silence. Slide FREQ and watch LOSS change.', 2: 'Check λ: the hiss has a short wavelength, far smaller than the barrier.', 3: 'Read LOSS with the barrier up: it is far from 0 dB.' },
  correctIdx: 1,
  reveal:
    'Wavelength decides. An 80 Hz rumble is ~4.3 m long — comparable to the barrier itself — and wraps over the edge losing only about 9 dB. A 4 kHz hiss is only 8.6 cm long, so the barrier casts a real shadow. Compare the LOSS @ 80 Hz and LOSS @ 8 kHz readouts: the shadow zone turns the highs down, but it is never silent.',
  wrongHint: 'Which wavelength is comparable to the barrier — the rumble’s or the hiss’s?',
};

export function DiffractionModule(p: WaveModuleProps) {
  const viz = useState(() => requireWaveViz())[0];
  const [barrierH, setBarrierH] = useState(4); // meters 2..8, snapped 0.05
  const [freq, setFreq] = useState(1000);

  const tempC = 20;
  const lambda = speedOfSound(tempC) / freq;
  // Fixed side-view geometry (disclosed): source 10 m before the barrier,
  // listener 10 m beyond, both at 1.5 m — Maekawa knife-edge over the top.
  const pathDirect = 20;
  const pathOver = 2 * Math.hypot(10, barrierH - 1.5);
  const delta = pathOver - pathDirect;
  const N = (2 * delta) / lambda;
  const loss = maekawaAttenuationDb(pathOver, pathDirect, freq, tempC);

  const readouts = [
    { k: 'WAVELENGTH', v: fmtM(lambda) },
    { k: 'BARRIER HEIGHT', v: fmtM(barrierH) },
    { k: 'DETOUR OVER TOP δ', v: `+${delta.toFixed(2)} m` },
    { k: 'FRESNEL N (2δ/λ)', v: N.toFixed(2) },
    { k: `LOSS @ ${fmtHz(freq)}`, v: `${loss.toFixed(1)} dB` },
    // Fixed reference rows are named apart from the live row: at 80 Hz / 8 kHz
    // they collided with `LOSS @ ${freq}` as duplicate React keys (QA 2026-09-26).
    { k: 'LOW REF — LOSS @ 80 Hz', v: `${maekawaAttenuationDb(pathOver, pathDirect, 80, tempC).toFixed(1)} dB` },
    { k: 'HIGH REF — LOSS @ 8 kHz', v: `${maekawaAttenuationDb(pathOver, pathDirect, 8000, tempC).toFixed(1)} dB` },
  ];

  return (
    <WaveLayout
      rack={{
        size: 'L',
        badge: HONESTY,
        onHelp: p.help,
        onGuide: () => p.help('diffraction'),
        initialParam: 'freq',
        bezel: [
          { k: 'λ', v: fmtM(lambda), helpKey: 'diffraction' },
          { k: 'BARRIER', v: fmtM(barrierH), helpKey: 'diffraction' },
          { k: 'FRESNEL N', v: N.toFixed(2), helpKey: 'diffraction' },
          { k: `LOSS @ ${fmtHz(freq)}`, v: `${loss.toFixed(1)} dB`, flex: 1.25, helpKey: 'diffraction' },
        ],
        stage: (w, h) =>
          viz ? (
            <BarrierView
              viz={viz}
              width={w}
              height={h}
              focused={p.focused}
              freq={freq}
              barrierM={barrierH}
            />
          ) : (
            <VizUnavailableCard />
          ),
        params: [
          {
            kind: 'fader',
            id: 'freq',
            label: 'FREQ',
            value: logFrac(freq, 63, 8000),
            onChange: (v) => setFreq(fracLog(v, 63, 8000)),
            format: () => fmtHz(freq),
            helpKey: 'diffraction',
          },
          {
            kind: 'fader',
            id: 'barrier',
            label: 'BARRIER',
            value: (barrierH - 2) / 6,
            onChange: (v) => setBarrierH(clampSnap(2 + v * 6, 2, 8)),
            format: () => fmtM(barrierH),
            helpKey: 'diffraction',
          },
        ],
      }}
      explain={
        <PanelCard>
          <Text style={dstyles.eyebrow}>LOWS WRAP, HIGHS SHADOW</Text>
          <Text style={dstyles.body}>
            Waves bend around anything comparable to or smaller than their own wavelength. Slide the
            frequency: at 80 Hz (λ ≈ 4.3 m) the detour over a 4 m wall is only a fraction of a
            wavelength, so the loss stays modest — about 9 dB here, and the rumble still arrives. At
            8 kHz (λ ≈ 4 cm) the same detour is more than a dozen wavelengths and the shadow gets deep — nearly
            three times the loss. The barrier has not changed. The wavelength alone decides how much sound gets past it.
          </Text>
          <Text style={dstyles.eyebrow}>A SHADOW ZONE IS NOT SILENCE</Text>
          <Text style={dstyles.body}>
            Even at its best, the barrier only ATTENUATES (reduces) the sound, and mostly the highs. Behind any wall you keep the rumble and lose the sparkle.
            That is also why a pillar in front of the PA punches a hole in the highs for the seats
            behind it while the bass sails around as if it weren’t there.
          </Text>
        </PanelCard>
      }
      readouts={
        <PanelCard>
          <Text style={dstyles.eyebrow}>MAEKAWA NUMBERS</Text>
          <FoldedReadoutGrid items={readouts} help={p.help} helpKey="diffraction" />
          <PlainModelNote>A knife-edge barrier model (Maekawa) with fixed geometry: the source is 10 m before the barrier, the listener 10 m beyond, both 1.5 m above the ground.</PlainModelNote>
        </PanelCard>
      }
      mistakes={<MistakesCard items={DIFFRACTION_MISTAKES} />}
      check={<CheckQuestion spec={DIFFRACTION_CHECK} />}
    />
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// MODULE 6 — INTERFERENCE LABORATORY (§9.6)

const INTERFERENCE_MISTAKES = [
  'Calling a spot simply "loud" or "quiet" — whether waves add or cancel depends on the frequency and the position.',
  'Thinking a null covers the whole room — each null belongs to one POSITION and one FREQUENCY.',
  'Forgetting that when the listener moves, different frequencies add and cancel.',
  'Assuming two sources always add up to +6 dB — they do that only where they arrive in phase.',
];

const INTERFERENCE_CHECK: CheckSpec = {
  question: 'You find a dead spot at 500 Hz between two speakers. You step half a meter sideways. What do you hear now?',
  options: [
    'Still dead — a null kills that frequency everywhere in the room',
    'You can step out of the null — cancellation depends on THIS position and THIS frequency',
    'All frequencies are now canceled',
    'Both speakers get louder',
  ],
  why: { 0: 'A null depends on two path lengths. Step aside and watch Δ PATH change.', 2: 'Your step changed the paths, not the speakers. Other notes line up differently.', 3: 'The speakers did not change. Watch vs 1 SPKR as you drag the listener.' },
  correctIdx: 1,
  reveal:
    'A null is a place where the two path lengths differ by an odd half-wavelength AT THAT FREQUENCY. Step aside and the path difference changes: 500 Hz comes back, and other frequencies cancel at your new spot instead. Drag the listener through the WAVE FIELD map and watch it cross the loud and quiet bands.',
  wrongHint: 'What did your step change — the sources, or the two path lengths?',
};

export function InterferenceModule(p: WaveModuleProps) {
  const viz = useState(() => requireWaveViz())[0];
  const [scene, setScene] = useState<WaveScene>(() => ({
    w: 8,
    h: 6,
    // 'open' boundaries (α = 1) → image gains 0 → honest FREE FIELD: only the
    // two direct waves interfere.
    boundary: ['open', 'open', 'open', 'open'],
    sources: [pt('s1', 2.5, 3, 500), pt('s2', 5.5, 3, 500)],
    listener: { x: 4, y: 4.5 },
    tempC: 20,
  }));
  const [layers, setLayers] = useState<WaveLayers>({ pressure: true, heat: true, rays: false, arrivals: false });
  const { onDragSource, onDragListener } = useSceneDrag(setScene);

  const s1 = scene.sources[0];
  const s2 = scene.sources[1];
  const freq = s1.freq;
  const setFreq = (f: number) =>
    setScene((sc) => ({ ...sc, sources: sc.sources.map((s) => ({ ...s, freq: f })) }));
  const setDelay = (ms: number) =>
    setScene((sc) => ({
      ...sc,
      sources: sc.sources.map((s) => (s.id === 's2' ? { ...s, delayMs: ms } : s)),
    }));
  const flipPolarity = () =>
    setScene((sc) => ({
      ...sc,
      sources: sc.sources.map((s) => (s.id === 's2' ? { ...s, polarity: s.polarity === 1 ? -1 : 1 } : s)),
    }));

  const { x: lx, y: ly } = scene.listener;
  const c = speedOfSound(scene.tempC);
  const lambda = c / freq;
  const r1 = Math.hypot(lx - s1.x, ly - s1.y);
  const r2 = Math.hypot(lx - s2.x, ly - s2.y);
  const images = useMemo(
    () => scene.sources.map((s) => imageSources(scene, s, freq, 1)),
    [scene, freq],
  );
  const level = fieldDb(fieldAt(scene, lx, ly, freq, images));
  // The lesson's number: the pair COMPARED WITH ONE SPEAKER (the louder one
  // alone) — +6 dB where they arrive in step, deep negative on a null. The
  // absolute level (re one source at 1 m) read −0.5 dB at a perfect +6 dB
  // spot and contradicted the prose (walkthrough 2026-09-26).
  const alone = Math.max(
    fieldDb(fieldAt({ ...scene, sources: [s1] }, lx, ly, freq, [images[0]])),
    fieldDb(fieldAt({ ...scene, sources: [s2] }, lx, ly, freq, [images[1]])),
  );
  const vsOne = level - alone;
  const vsOneText = vsOne < -20 ? 'NULL' : `${vsOne >= 0 ? '+' : ''}${vsOne.toFixed(1)} dB`;
  let phi =
    (2 * Math.PI * freq * ((r2 - r1) / c + s2.delayMs / 1000) + (s2.polarity === -1 ? Math.PI : 0)) %
    (2 * Math.PI);
  if (phi < 0) phi += 2 * Math.PI;
  const phiDeg = (phi * 180) / Math.PI;

  const readouts = [
    { k: 'PATH FROM S1', v: fmtM(r1) },
    { k: 'PATH FROM S2', v: fmtM(r2) },
    { k: 'PATH DIFFERENCE', v: `${(r2 - r1).toFixed(2)} m · ${((r2 - r1) / lambda).toFixed(2)} λ` },
    { k: 'PHASE DIFF @ LISTENER', v: `${phiDeg.toFixed(0)}°` },
    { k: 'LEVEL vs ONE SPEAKER', v: vsOne < -20 ? `NULL (${vsOne.toFixed(0)} dB)` : vsOneText },
    { k: 'LEVEL @ LISTENER (vs 1 SOURCE @ 1 m)', v: fmtDb(level) },
  ];

  return (
    <WaveLayout
      rack={{
        size: 'L',
        badge: HONESTY,
        onHelp: p.help,
        onGuide: () => p.help('layers'),
        initialParam: 'freq',
        bezel: [
          { k: 'S1 PATH', v: fmtM(r1), helpKey: 'interference' },
          { k: 'S2 PATH', v: fmtM(r2), helpKey: 'interference' },
          { k: 'Δ PATH', v: `${((r2 - r1) / lambda).toFixed(2)} λ`, helpKey: 'interference' },
          { k: 'vs 1 SPKR', v: vsOneText, helpKey: 'interference' },
        ],
        stage: (w, h) =>
          viz ? (
            <RoomView
              viz={viz}
              width={w}
              height={h}
              focused={p.focused}
              scene={scene}
              freq={freq}
              layers={layers}
              onDragSource={onDragSource}
              onDragListener={onDragListener}
              // The readouts say S1 PATH / S2 PATH / POL Ø S2: the tags match.
              nameTags={{ sources: { s1: 'SPEAKER S1', s2: 'SPEAKER S2' } }}
            />
          ) : (
            <VizUnavailableCard />
          ),
        params: [
          {
            kind: 'fader',
            id: 'freq',
            label: 'FREQ',
            value: logFrac(freq, 63, 2000),
            onChange: (v) => setFreq(Math.max(63, Math.round(fracLog(v, 63, 2000) / 5) * 5)),
            format: () => fmtHz(freq),
            helpKey: 'interference',
          },
          {
            kind: 'fader',
            id: 'delay',
            label: 'DELAY',
            value: s2.delayMs / 10,
            onChange: (v) => setDelay(Math.round(v * 100) / 10),
            format: () => `${s2.delayMs.toFixed(1)} ms`,
            helpKey: 'interference',
          },
          {
            kind: 'toggle',
            id: 'pol',
            label: 'POL Ø S2',
            value: s2.polarity === -1,
            onToggle: flipPolarity,
            helpKey: 'interference',
          },
          {
            kind: 'group',
            id: 'layers',
            label: 'LAYERS',
            valueLabel: layersShort(layers),
            helpKey: 'layers',
            render: () => <LayerChips layers={layers} onChange={setLayers} help={p.help} />,
          },
        ],
      }}
      explain={
        <PanelCard>
          <Text style={dstyles.eyebrow}>EVERY NULL HAS A PLACE AND A FREQUENCY</Text>
          <Text style={dstyles.body}>
            Where the two paths differ by whole wavelengths the waves arrive in step and ADD — up to
            +6 dB over one source. Where they differ by an odd half-wavelength they arrive opposed and
            CANCEL. Neither is a property of the room or the speakers alone: change the frequency, the delay or the polarity and the whole WAVE FIELD map redraws. Move the listener and it lands on a different part of that map. A null means the two arrivals cancel HERE, at THIS frequency.
          </Text>
          <Text style={dstyles.eyebrow}>+6 dB IS NOT AUTOMATIC</Text>
          <Text style={dstyles.body}>
            Two sources only sum fully where they arrive in phase. Every other spot gets something
            between +6 dB and a dead null, so system techs walk the venue instead
            of trusting one measurement position.
          </Text>
          <Text style={dstyles.caption}>
            Drag BOTH sources and the listener on the display. The DELAY and POL Ø S2 controls act on SPEAKER S2.
          </Text>
        </PanelCard>
      }
      readouts={
        <PanelCard>
          <Text style={dstyles.eyebrow}>AT THE LISTENER</Text>
          <FoldedReadoutGrid items={readouts} help={p.help} helpKey="interference" />
          <PlainModelNote>No reflecting walls (free field): only the two direct waves interfere. Level is in dB relative to one source at 1 m.</PlainModelNote>
        </PanelCard>
      }
      mistakes={<MistakesCard items={INTERFERENCE_MISTAKES} />}
      check={<CheckQuestion spec={INTERFERENCE_CHECK} />}
    />
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// MODULE 7 — COMB FILTERING LABORATORY (§9.7)

const COMB_MISTAKES = [
  'Trying to EQ comb filtering AWAY — it comes from position and timing, so fix those instead.',
  'Not realizing a tiny movement shifts the notch frequencies drastically.',
  'Confusing comb filtering (delay+sum) with resonance/room modes.',
  'Ignoring comb filtering when two mics are open: on one source, match their distances; on two sources, use the 3:1 rule.',
];

const COMB_CHECK: CheckSpec = {
  question: 'A vocal mic near a reflective wall sounds hollow and phasey. The engineering fix is…',
  options: [
    'Boost the notch frequencies with EQ until the response is flat',
    'Move the mic (or treat the wall) — change the geometry that sets the delay',
    'Compress it — dynamics will fill in the notches',
    'Turn the vocal up 6 dB so the dips matter less',
  ],
  why: { 0: 'EQ cannot fill a cancellation: a boost raises both copies alike. Press MIC → instead.', 2: 'A compressor works on level over time, not on dips across frequency.', 3: 'Louder keeps the very same dips. Watch the comb as you press MIC →.' },
  correctIdx: 1,
  reveal:
    'The notches exist because a delayed copy sums with the direct sound — they are set by the PATH GEOMETRY, and they move the moment the mic does. An EQ boost pushes energy into frequencies that still cancel, and it makes other positions sound worse. Press ← MIC or MIC → and watch every notch jump: that six-inch move is the fix.',
  wrongHint: 'The notches come from a time difference. What changes that difference?',
};

export function CombModule(p: WaveModuleProps) {
  const viz = useState(() => requireWaveViz())[0];
  const [scene, setScene] = useState<WaveScene>(() => ({
    // Opens with the mic 0.5 m from the hard wall (a podium / music-stand mic
    // — "where you will meet it"): the reflection is only ~4 dB down, so the
    // notches are deep and the comb is unmistakable. At the old 4.2 m it was
    // 21 dB down — a ±1 dB ripple that read as noise (walkthrough 2026-09-26).
    // Sliding WALL away then shows the comb fading.
    w: 3,
    h: 2,
    // Only the RIGHT wall reflects — one direct sound + exactly one reflection.
    boundary: ['open', 'concrete', 'open', 'open'],
    sources: [pt('s1', 1, 1, 500)],
    listener: { x: 2.5, y: 1 },
    tempC: 20,
  }));
  // ARRIVALS starts off here: the response curve on the display tells the
  // same story, and in the small room the legend covered speaker and mic.
  const [layers, setLayers] = useState<WaveLayers>({ pressure: true, heat: false, rays: true, arrivals: false });
  const { onDragListener } = useSceneDrag(setScene);

  const freq = scene.sources[0].freq;
  const setRoomW = (w: number) =>
    setScene((sc) => ({
      ...sc,
      w,
      listener: { ...sc.listener, x: Math.min(sc.listener.x, w - 0.3) },
      sources: sc.sources.map((s) => ({ ...s, x: Math.min(s.x, w - 0.6) })),
    }));
  const nudgeMic = (d: number) =>
    setScene((sc) => ({
      ...sc,
      listener: { ...sc.listener, x: clampSnap(sc.listener.x + d, 0.3, sc.w - 0.3) },
    }));

  const { x: lx, y: ly } = scene.listener;
  const arrivals = useMemo(() => arrivalsAt(scene, lx, ly, freq, 1), [scene, lx, ly, freq]);
  const direct = arrivals.find((a) => a.bounces.length === 0);
  const wallRef = arrivals.find((a) => a.bounces.length === 1 && a.bounces[0] === 1);
  const dt = direct && wallRef ? wallRef.t - direct.t : 0;
  const firstNull = dt > 0 ? 1 / (2 * dt) : 0;
  const spacing = dt > 0 ? 1 / dt : 0;

  // Response at the listener, normalized to the direct-sound-only level so the
  // comb reads around 0 dB. All physics via responseAt (waveEngine).
  const rDirect = Math.max(0.15, direct ? direct.pathLen : 0.15);
  const directDb = 20 * Math.log10(1 / rDirect);
  const curves = useMemo<ResponseCurve[]>(
    () => [{ at: (f: number) => responseAt(scene, lx, ly, f, 1) - directDb, emphasis: 'main' }],
    [scene, lx, ly, directDb],
  );

  const readouts = [
    { k: 'REFLECTION DELAY', v: dt > 0 ? `${(dt * 1000).toFixed(2)} ms` : '—' },
    { k: 'EXTRA PATH', v: direct && wallRef ? `+${(wallRef.pathLen - direct.pathLen).toFixed(2)} m` : '—' },
    { k: 'FIRST NULL', v: firstNull > 0 ? fmtHz(firstNull) : '—' },
    { k: 'NOTCH SPACING', v: spacing > 0 ? fmtHz(spacing) : '—' },
    { k: 'MIC → WALL', v: fmtM(scene.w - lx) },
  ];

  return (
    <WaveLayout
      rack={{
        size: 'L',
        badge: HONESTY,
        onHelp: p.help,
        onGuide: () => p.help('comb'),
        initialParam: 'wall',
        bezel: [
          { k: 'Δt', v: dt > 0 ? `${(dt * 1000).toFixed(2)} ms` : '—', helpKey: 'comb' },
          { k: '1ST NULL', v: firstNull > 0 ? fmtHz(firstNull) : '—', helpKey: 'comb' },
          { k: 'SPACING', v: spacing > 0 ? fmtHz(spacing) : '—', helpKey: 'comb' },
          { k: 'MIC→WALL', v: fmtM(scene.w - lx), helpKey: 'comb' },
        ],
        // The comb ON the display (walkthrough 2026-09-26): the room above,
        // its response at the mic below — MOVE MIC / WALL visibly shift the
        // notches here and in FULL SCREEN, not three cards down the well.
        // The room's own aspect report is muted so FULL SCREEN hands this
        // stack the whole box.
        stage: (w, h) =>
          viz ? (
            <View style={{ width: w, height: h }}>
              <StageAspectReport.Provider value={null}>
                <RoomView
                  viz={viz}
                  width={w}
                  height={Math.round(h * 0.56)}
                  focused={p.focused}
                  scene={scene}
                  freq={freq}
                  layers={layers}
                  listenerKind="mic"
                  onDragListener={onDragListener}
                />
              </StageAspectReport.Provider>
              <ResponseCurveGraph curves={curves} dbRange={18} totalHeight={h - Math.round(h * 0.56)} width={w} samples={1600} />
            </View>
          ) : (
            <VizUnavailableCard />
          ),
        params: [
          {
            kind: 'fader',
            id: 'wall',
            label: 'WALL',
            value: (scene.w - 3) / 7,
            onChange: (v) => setRoomW(clampSnap(3 + v * 7, 3, 10)),
            format: () => fmtM(scene.w),
            helpKey: 'comb',
          },
          { kind: 'action', id: 'micL', label: '← MIC', onPress: () => nudgeMic(-0.15) },
          { kind: 'action', id: 'micR', label: 'MIC →', onPress: () => nudgeMic(0.15) },
          {
            kind: 'group',
            id: 'layers',
            label: 'LAYERS',
            valueLabel: layersShort(layers),
            helpKey: 'layers',
            render: () => <LayerChips layers={layers} onChange={setLayers} help={p.help} raysKey="image_source" />,
          },
        ],
      }}
      explain={
        <PanelCard>
          <Text style={dstyles.body}>
            The direct sound and its one reflection sum at every frequency — in phase they add, an odd
            half-cycle apart they cancel. The result is a comb: the first notch sits at 1/(2Δt) and
            the other notches repeat every 1/Δt above it. Move the wall farther away and the notches crowd together; press
            ← MIC or MIC → — six inches, 0.15 m — and every notch jumps to a new frequency. That is the
            key lesson here: you cannot EQ a comb away, but you can MOVE it away.
          </Text>
          <Text style={dstyles.eyebrow}>WHERE YOU WILL MEET IT</Text>
          <Text style={dstyles.body}>
            A mic near a music stand, a podium mic over a hard desk, two open mics on one source (match
            their distances), two mics on two sources (keep each mic at least 3× farther from the other
            source than from its own — the 3:1 rule), a speaker against a bare wall. Comb filtering is a sound added to a delayed copy of itself, not a resonance. Nothing builds up in the room here, unlike the standing waves of Module 8.
          </Text>
          <Text style={dstyles.caption}>← MIC / MIC → nudge the mic 0.15 m — six inches — per press.</Text>
        </PanelCard>
      }
      readouts={
        <PanelCard>
          <Text style={dstyles.eyebrow}>AT THE MIC</Text>
          <FoldedReadoutGrid items={readouts} help={p.help} helpKey="comb" />
          <PlainModelNote>One source and one reflective wall (right); the other boundaries are openings.</PlainModelNote>
        </PanelCard>
      }
      secondary={
        <PanelCard>
          <Text style={dstyles.eyebrow}>RESPONSE AT THE MIC — 20 Hz TO 20 kHz</Text>
          <ResponseCurveGraph curves={curves} dbRange={18} height={150} samples={1600} />
          <PlainModelNote>Computed from the scene’s direct and reflected arrivals; 0 dB is the direct sound alone.</PlainModelNote>
        </PanelCard>
      }
      mistakes={<MistakesCard items={COMB_MISTAKES} />}
      check={<CheckQuestion spec={COMB_CHECK} />}
    />
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// MODULE 8 — STANDING WAVE LABORATORY (§9.8)

const MODE_LIST: { nx: number; ny: number }[] = [
  { nx: 1, ny: 0 }, { nx: 0, ny: 1 }, { nx: 1, ny: 1 }, { nx: 2, ny: 0 }, { nx: 2, ny: 1 }, { nx: 3, ny: 0 },
];
/** SH-76 (owner 2026-11-15, "build waves 1 thru 3", D62): each MODE choice says in
 *  plain words what it is (first number = half-waves across the width, second =
 *  down the depth, as the guide says). */
const MODE_BLURB: Readonly<Record<string, string>> = {
  '1,0': 'The lowest side-to-side note: half a wave across the width.',
  '0,1': 'The lowest front-to-back note: half a wave down the depth.',
  '1,1': 'Half a wave each way: a note bouncing between all four walls.',
  '2,0': 'The second side-to-side note: one whole wave across the width.',
  '2,1': 'One whole wave across and half a wave down the depth.',
  '3,0': 'The third side-to-side note: one and a half waves across.',
};

const STANDING_MISTAKES = [
  'Thinking modes come from absorption — they come from the room’s DIMENSIONS.',
  'Confusing NODES (pressure min) with ANTINODES (pressure max) — a mic at a node misses that frequency.',
  'Believing bass traps "remove" modes — they DAMP them but do not eliminate them.',
  'Expecting modes to matter at high frequencies — they dominate the low end, below the Schroeder frequency.',
];

const STANDING_CHECK: CheckSpec = {
  question: 'A room mic for the kick drum ends up parked at a NODE of the room’s 80 Hz mode. The recording…',
  options: [
    'Booms at 80 Hz — nodes are the loud spots',
    'Nearly loses 80 Hz there — the mode’s pressure minimum',
    'Loses all bass below 200 Hz',
    'Is unaffected — modes only exist at the walls',
  ],
  why: { 0: 'A node is the quiet stripe, not the loud one. Drag the listener onto the dark band and read PRESSURE.', 2: 'One mode loses its pressure at a node; other notes have their own patterns.', 3: 'Modes fill the whole room. Drag the listener across the map and watch VERDICT.' },
  correctIdx: 1,
  reveal:
    'A node is the mode’s pressure MINIMUM: at that spot there is almost no 80 Hz to record, however loud it booms elsewhere. Antinodes (walls, corners) are the maxima. Drag the listener across the map and watch the verdict flip — that is why moving a mic or a chair half a meter can transform the bass.',
  wrongHint: 'Node = pressure minimum. What does a pressure mic capture there?',
};

export function StandingWaveModule(p: WaveModuleProps) {
  const viz = useState(() => requireWaveViz())[0];
  const [scene, setScene] = useState<WaveScene>(() => ({
    w: 5,
    h: 4,
    boundary: ['concrete', 'concrete', 'concrete', 'concrete'],
    sources: [pt('s1', 0.35, 0.35, 100)],
    listener: { x: 2.5, y: 2 },
    tempC: 20,
  }));
  const [modeIdx, setModeIdx] = useState(0);
  const { onDragListener } = useSceneDrag(setScene);
  const layers: WaveLayers = { pressure: false, heat: true, rays: false, arrivals: false };

  const { nx, ny } = MODE_LIST[modeIdx];
  const freq = modeFrequency(scene, nx, ny);
  const lambda = speedOfSound(scene.tempC) / freq;
  const { x: lx, y: ly } = scene.listener;
  const pressure = modePressure(scene, nx, ny, lx, ly);
  const mag = Math.abs(pressure);
  const verdict = mag < 0.2 ? 'NODE — QUIET AT THIS ƒ' : mag > 0.8 ? 'ANTINODE — MAXIMUM' : 'BETWEEN';
  // Schroeder estimate from the engine's Sabine RT (disclosed teaching figure).
  const schroeder = 2000 * Math.sqrt(sabineRT(scene, 500) / (scene.w * scene.h * 3));

  const setW = (w: number) =>
    setScene((sc) => ({ ...sc, w, listener: { ...sc.listener, x: Math.min(sc.listener.x, w - 0.3) } }));
  const setH = (h: number) =>
    setScene((sc) => ({ ...sc, h, listener: { ...sc.listener, y: Math.min(sc.listener.y, h - 0.3) } }));

  const readouts = [
    { k: `MODE (${nx},${ny})`, v: fmtHz(freq) },
    { k: 'TYPE', v: nx > 0 && ny > 0 ? 'TANGENTIAL (4 WALLS)' : 'AXIAL (2 WALLS)' },
    { k: 'WAVELENGTH', v: fmtM(lambda) },
    { k: 'LISTENER PRESSURE', v: `${(mag * 100).toFixed(0)} % OF MAX` },
    { k: 'VERDICT', v: verdict },
    { k: 'SCHROEDER ≈', v: fmtHz(schroeder) },
  ];

  return (
    <WaveLayout
      rack={{
        size: 'L',
        badge: HONESTY,
        onHelp: p.help,
        onGuide: () => p.help('standing_wave'),
        initialParam: 'w',
        bezel: [
          { k: `MODE (${nx},${ny})`, v: fmtHz(freq), flex: 1.15, helpKey: 'standing_wave' },
          { k: 'TYPE', v: nx > 0 && ny > 0 ? 'TANGENTIAL' : 'AXIAL', helpKey: 'standing_wave' },
          { k: 'PRESSURE', v: `${(mag * 100).toFixed(0)} %`, helpKey: 'standing_wave' },
          {
            k: 'VERDICT',
            v: mag < 0.2 ? 'NODE' : mag > 0.8 ? 'ANTINODE' : 'BETWEEN',
            helpKey: 'standing_wave',
          },
        ],
        stage: (w, h) =>
          viz ? (
            <RoomView
              viz={viz}
              width={w}
              height={h}
              focused={p.focused}
              scene={scene}
              freq={freq}
              layers={layers}
              mode="modal"
              modal={{ nx, ny }}
              onDragListener={onDragListener}
            />
          ) : (
            <VizUnavailableCard />
          ),
        params: [
          {
            kind: 'fader',
            id: 'w',
            label: 'WIDTH',
            value: (scene.w - 2) / 8,
            onChange: (v) => setW(clampSnap(2 + v * 8, 2, 10)),
            format: () => fmtM(scene.w),
            helpKey: 'room_builder',
          },
          {
            kind: 'fader',
            id: 'h',
            label: 'DEPTH',
            value: (scene.h - 2) / 8,
            onChange: (v) => setH(clampSnap(2 + v * 8, 2, 10)),
            format: () => fmtM(scene.h),
            helpKey: 'room_builder',
          },
          {
            kind: 'options',
            id: 'mode',
            label: 'MODE',
            valueLabel: `(${nx},${ny})`,
            selectedId: `${nx},${ny}`,
            onSelect: (id) => {
              const i = MODE_LIST.findIndex((m) => `${m.nx},${m.ny}` === id);
              if (i >= 0) setModeIdx(i);
            },
            sticky: true,
            helpKey: 'standing_wave',
            options: MODE_LIST.map((m) => ({ id: `${m.nx},${m.ny}`, label: `(${m.nx},${m.ny})`, blurb: MODE_BLURB[`${m.nx},${m.ny}`] })),
          },
        ],
      }}
      explain={
        <PanelCard>
          <Text style={dstyles.eyebrow}>NODES vs ANTINODES — POSITION IS EVERYTHING</Text>
          <Text style={dstyles.body}>
            At a mode frequency the room’s reflections stack into a STATIONARY pressure pattern:
            maxima at the walls and corners (antinodes), near-silence along the null lines (nodes).
            Drag the listener across the map and watch VERDICT swing from ANTINODE (loudest) to NODE (quiet) without
            the source changing at all. A mic at a node simply misses that frequency; a listening
            chair at an antinode drowns in it. Resize the room and every mode frequency moves —
            modes are set by the room’s DIMENSIONS, not its materials.
          </Text>
          <Text style={dstyles.eyebrow}>BASS TRAPS AND THE SCHROEDER FREQUENCY</Text>
          <Text style={dstyles.body}>
            Bass traps do not delete a mode — they absorb energy each cycle so it rings down faster
            and its peaks flatten: DAMPED, never eliminated. The geometry (and thus the frequency)
            stays. And modes are a LOW-frequency story: above the Schroeder frequency (estimated in
            the readouts from this room’s RT60 and volume) the modes sit so close together that the separate patterns blur into ordinary reverberation — nobody chases a single mode at
            5 kHz.
          </Text>
        </PanelCard>
      }
      readouts={
        <PanelCard>
          <Text style={dstyles.eyebrow}>THIS MODE</Text>
          <FoldedReadoutGrid items={readouts} help={p.help} helpKey="standing_wave" />
          <PlainModelNote>A modal pressure map: bright is an antinode (most pressure), dark is a node (least). Drag the listener through it.</PlainModelNote>
        </PanelCard>
      }
      mistakes={<MistakesCard items={STANDING_MISTAKES} />}
      check={<CheckQuestion spec={STANDING_CHECK} />}
    />
  );
}
