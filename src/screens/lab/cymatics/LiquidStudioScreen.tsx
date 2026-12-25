/**
 * LiquidStudioScreen — Cymatics Lab › Liquid Cymatics Studio (spec §1.4, §3,
 * Phase 2): a shallow illuminated dish on a loudspeaker-style shaker, on the
 * shared LabShell RACK faceplate.
 *
 *   STAGE  the dish (vizLiquid) — rig side view, lit surface, height map,
 *          contours, refraction (caustics), 3D, cross-section.
 *   BEZEL  DRIVE Hz · RESPONSE Hz (f/2) · λ · a/a_c.
 *   DOCK   FREQ (lane + "drive at twice a dish mode" chooser) · SHAKE ·
 *          LIQUID · DISH · DRIVE · VIEW.
 *   WELL   the behaviour-stage ladder (1–10) with the physics "why", the
 *          onset threshold vs the current acceleration, the damping
 *          breakdown, actions, the rig safety note, the honesty note.
 *
 * SCIENCE PATH: controls → LiquidSpec → readFaraday (dispersion at f/2,
 * damping, threshold) → readLiquid (stage + pattern family) →
 * sampleSurface (basis fields) → vizLiquid. Every number on screen comes
 * from that chain; the badge names the approximation.
 *
 * SOUND: our native generator (useDriveTone) — sine / square / triangle /
 * pulse drive; a second tone via GEN_MODES.dual on engine ≥ 8 (visual-only
 * on the current dev client, stated in the tray).
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useIsFocused, useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { colors, fonts } from '../../../theme/tokens';
import { heatColor } from '../../../features/tools/levelColor';
import { LinearGradient } from 'expo-linear-gradient';
import { GuidedLessonSheet, getLabLesson } from '../../../features/lab/guidedLessons';
import { EngineGate } from '../../tools/EngineGate';
import { LabChip, LabShell, HeaderPlayButton, HeaderTextButton } from '../LabShell';
import type { DockParam } from '../rack/rackTypes';
import { CONTROL_PAIRS, LIQUIDS, LIQUID_BY_ID, TEMPERATURES, kinematicViscosity, surfaceTension, type LiquidId } from '../../../features/cymatics/liquids';
import {
  DEFAULT_LIQUID,
  FAMILY_LABEL,
  STAGE_LABEL,
  STAGE_NUM,
  containerModes,
  readFaraday,
  readLiquid,
  sampleSurface,
  type BottomShape,
  type ContactLine,
  type ContainerShape,
  type LiquidSpec,
  type Stage,
  type Waveform,
} from '../../../features/cymatics/faraday';
import { formatHz, nearestNote } from '../../../features/cymatics/music';
import { EXPERIMENT_BY_PRESET, LIQUID_PRESET_BY_ID } from '../../../features/cymatics/presets';
import { newPattern, patternStore } from '../../../features/cymatics/patternStore';
import { notify } from '../../../lib/confirm';
import { defaultPatternName } from '../../../features/cymatics/patternField';
import { ExperimentWell } from './ExperimentWell';
import type { RootStackParamList } from '../../../navigation/types';
import { requireVizLiquid, skiaAvailable } from './skiaGate';
import type { LiquidViewMode } from './vizLiquid';
import { useDriveTone } from './useDriveTone';
import { goToCymatics, useStudioKey } from './goToCymatics';
import { STUDIO_RELATION } from './homePath';
import { CYMATICS_CHECK_TITLE, cymaticsStudioGuide } from './cymaticsScreenGuides';

const F_MIN = 10;
const F_MAX = 200;
const A_MIN = 0.02;
const A_MAX = 1.5;
const GRID_N = 64;
const hzFromPos = (v: number) => F_MIN * Math.pow(F_MAX / F_MIN, Math.max(0, Math.min(1, v)));
const posFromHz = (hz: number) => Math.log(Math.max(F_MIN, Math.min(F_MAX, hz)) / F_MIN) / Math.log(F_MAX / F_MIN);
const gFromPos = (v: number) => A_MIN * Math.pow(A_MAX / A_MIN, Math.max(0, Math.min(1, v)));
const posFromG = (g: number) => Math.log(Math.max(A_MIN, Math.min(A_MAX, g)) / A_MIN) / Math.log(A_MAX / A_MIN);

const SHAPES: { id: ContainerShape; label: string }[] = [
  { id: 'circle', label: 'Circle' },
  { id: 'square', label: 'Square' },
  { id: 'rect', label: 'Rectangle' },
  { id: 'ring', label: 'Ring' },
];
const SIZES = [60, 100, 150, 200, 300];
const DEPTHS = [2, 4, 8, 15];
const WALLS = [10, 20, 40];
const BOTTOMS: { id: BottomShape; label: string }[] = [
  { id: 'flat', label: 'Flat bottom' },
  { id: 'bowl', label: 'Shallow bowl' },
];
const CONTACTS: { id: ContactLine; label: string }[] = [
  { id: 'pinned', label: 'Pinned rim (wetted)' },
  { id: 'free', label: 'Free rim' },
];
const WAVES: { id: Waveform; label: string }[] = [
  { id: 'sine', label: 'Sine' },
  { id: 'square', label: 'Square' },
  { id: 'triangle', label: 'Triangle' },
  { id: 'pulse', label: 'Pulse' },
];
/**
 * ⛔ RELATIVE PHASE IS HIDDEN FOR LAUNCH — AND IS COMING BACK (owner 2026-09-22).
 *
 * The owner wants this control; it is hidden only because finishing it is
 * design work and this is launch week. **Do not delete it.** Nothing else was
 * removed: the chips, the `dualPhaseDeg` field on LiquidSpec and its default
 * are all intact, so bringing it back starts from the physics, not from a
 * rebuild.
 *
 * WHY IT WAS HIDDEN. It did nothing at all. `dualPhaseDeg` was written by these
 * chips and read by NOBODY — not the surface model, not the audio. Tapping
 * 0°/90°/180° lit a chip and changed neither the picture nor the sound.
 *
 * IT IS A REAL CONTROL, NOT A NONSENSE ONE. In two-frequency Faraday forcing
 * the relative phase between the drive components genuinely selects between
 * superlattice and quasipattern states — it is one of the knobs the literature
 * this lab is built from actually turns.
 *
 * WHAT FINISHING IT TAKES, in order of difficulty:
 *
 *  1. AUDIO — probably cheap. All three ratios offered (2:1, 3:2, 4:3) are
 *     simple harmonics, so both tones are harmonics of one fundamental, and the
 *     additive engine already accepts per-harmonic phases in DEGREES
 *     ([f0, a1..a12, p1..p12], shared byte-for-byte with both native bridges).
 *     The engine is ready; only the spec → array mapping is missing.
 *
 *  2. THE PICTURE — the real work, and the real risk. `sampleSurface` in
 *     features/cymatics/faraday.ts would have to fold the phase into the
 *     two-frequency pattern, and that file already describes its families as
 *     approximated from published phase maps.
 *
 * ⚠️ AND THE CHARTER APPLIES. This is the lab whose own Myth module rules that
 * an app-generated pattern is not a measurement. A phase control that moves the
 * surface in a way a real dish would not is worse than no control — it teaches
 * the opposite of the module sitting next to it.
 *
 * ⚠️ AUDIO ALONE WILL NOT DO. Two steady tones summed into one channel with a
 * static phase offset are very nearly inaudible as a phase change — it shifts
 * crest factor and little else, especially at 15–150 Hz. Wire the picture, or
 * the control will still feel dead.
 */
const PHASE_CONTROL_HIDDEN_FOR_LAUNCH = true;

const DUALS: { id: string; label: string; ratio: number | null }[] = [
  { id: 'off', label: 'Single frequency', ratio: null },
  { id: 'oct', label: '+ 2:1', ratio: 2 },
  { id: 'fifth', label: '+ 3:2', ratio: 1.5 },
  { id: 'fourth', label: '+ 4:3', ratio: 4 / 3 },
];
const VIEWS: { id: LiquidViewMode; label: string; short: string; blurb: string }[] = [
  { id: 'rig', label: 'The rig', short: 'Rig', blurb: 'Side view of the apparatus: lamp, dish, liquid layer, coupling platform, shaker. The platform bobs at the drive frequency; above the threshold, the surface moves at half of it.' },
  { id: 'surface', label: 'Liquid surface', short: 'Surf', blurb: 'The lit, glossy surface as a camera above the dish would see it.' },
  { id: 'height', label: 'Height map', short: 'Height', blurb: 'How far the surface moves up or down, shown in color: dark = still, red = the highest crests and deepest troughs.' },
  { id: 'contours', label: 'Contours', short: 'Cont', blurb: 'Lines of equal height over the dimmed height map: amber = crests, blue = troughs.' },
  { id: 'refraction', label: 'Refraction', short: 'Refr', blurb: 'The classic cymatics photograph: light through the liquid focuses into a bright web under the raised crests, which act like small lenses.' },
  { id: 'liquid3d', label: '3D surface', short: '3D', blurb: 'Exaggerated surface height, strobed to a few hertz so you can see it (the real surface moves at the response frequency).' },
  { id: 'section', label: 'Cross-section', short: 'Slice', blurb: 'A slice through the surface. Drag on the dish to move the slice.' },
];

const LIQUID_SHORT: Record<string, string> = { water: 'Water', saltwater: 'Salt', glycerin50: 'Glyc', silicone10: 'Sil10', lightoil: 'LtOil', thickoil: 'Thick', gel: 'Gel', cornstarch: 'Strch' };
const HEAT_KEY = Array.from({ length: 9 }, (_, i) => heatColor(i / 8)) as [string, string, ...string[]];
const STAGE_TINT: Record<Stage, string> = {
  flat: colors.textSub,
  damped: colors.textSub,
  sloshing: '#7fbfff',
  ripples: '#7fbfff',
  onset: '#ffc64d',
  stable: '#37e05f',
  transition: '#ffc64d',
  mixed: '#ffc64d',
  unstable: '#ff9f43',
  chaotic: '#ff6b5e',
  splash: '#ff6b5e',
};

export function LiquidStudioScreen() {
  const route = useRoute<RouteProp<RootStackParamList, 'CymaticsLiquidStudio'>>();
  // Remount on a new preset — see useStudioKey (bug hunt 2026-09-29).
  const key = useStudioKey(route.params?.preset);
  return <LiquidStudio key={key} />;
}

function LiquidStudio() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'CymaticsLiquidStudio'>>();
  const preset = route.params?.preset ? LIQUID_PRESET_BY_ID[route.params.preset] : undefined;
  const experiment = preset ? EXPERIMENT_BY_PRESET[preset.id] : undefined;

  const [spec, setSpec] = useState<LiquidSpec>(() => ({ ...DEFAULT_LIQUID, ...(preset?.spec ?? {}) }));
  const [freq, setFreq] = useState(preset?.hz ?? 40);
  const [accel, setAccel] = useState(() => (typeof preset?.accelG === 'number' ? preset.accelG : 0.25));
  const [view, setView] = useState<LiquidViewMode>(preset?.view ?? 'surface');
  const [dualId, setDualId] = useState('off');
  const [slowMo, setSlowMo] = useState(false);
  const [silentDrive, setSilentDrive] = useState(false);
  const [sweeping, setSweeping] = useState(false);
  const [sectionY, setSectionY] = useState(0.5);
  const [lessonKey, setLessonKey] = useState<string | undefined>();
  const [lessonOpen, setLessonOpen] = useState(false);
  const [savedMsg, setSavedMsg] = useState<{ id: string; name: string } | 'failed' | null>(null);
  const [reopened, setReopened] = useState<string | null>(null);
  const openLesson = (k?: string) => {
    setLessonKey(k);
    setLessonOpen(true);
  };

  const liquid = LIQUID_BY_ID[spec.liquid];
  const ratio = DUALS.find((d) => d.id === dualId)?.ratio ?? null;
  const specLive = useMemo<LiquidSpec>(() => ({ ...spec, dualRatio: ratio }), [spec, ratio]);

  // ── science chain ────────────────────────────────────────────────────────
  const fr = useMemo(() => readFaraday(specLive, freq, accel), [specLive, freq, accel]);
  const st = useMemo(() => readLiquid(specLive, freq, accel), [specLive, freq, accel]);
  const modes = useMemo(() => containerModes(specLive), [specLive]);
  // Only modes whose DOUBLED frequency the FREQ lane can play (owner ruling
  // 2026-12-02, labsSound [LEAD]; the membrane's JUMP TO rule): a 100 mm water
  // dish's first seven modes sit at 3–9.8 Hz, under the 10 Hz floor.
  const laneModes = useMemo(() => modes.filter((m) => 2 * m.hz >= F_MIN && 2 * m.hz <= F_MAX), [modes]);
  const kUsed = st.mode && !st.subharmonic ? st.mode.k : fr.k;
  const gridA = useMemo(() => sampleSurface(specLive, st.family, kUsed, st.mode, GRID_N, false, 1), [specLive, st.family, st.mode, kUsed]);
  const gridB = useMemo(() => {
    if (st.stage === 'transition' || st.stage === 'mixed') return sampleSurface(specLive, st.family2, kUsed, st.mode, GRID_N, false, 2);
    if (st.stage === 'chaotic' || st.stage === 'splash') return sampleSurface(specLive, 'chaotic', kUsed, null, GRID_N, true, 2);
    return sampleSurface(specLive, st.family, kUsed, st.mode, GRID_N, true, 1);
  }, [specLive, st.stage, st.family, st.family2, st.mode, kUsed]);

  // Preset "drive at twice dish mode k" resolves once the modes exist, then
  // "land just above onset" once the threshold at that frequency is known.
  const landedF = useRef(false);
  /** The frequency the preset landed on: onset waits until the state has it (below). */
  const landedHz = useRef<number | null>(null);
  useEffect(() => {
    if (landedF.current || preset?.driveMode == null) return;
    const m = laneModes[Math.min(preset.driveMode, laneModes.length - 1)];
    if (!m) return;
    landedF.current = true;
    landedHz.current = Math.round(2 * m.hz * 10) / 10;
    setFreq(landedHz.current);
  }, [preset, laneModes]);
  const landed = useRef(false);
  useEffect(() => {
    if (landed.current || preset?.accelG !== 'onset') return;
    // …and the threshold read AT that frequency (toddler P1 2026-12-01): both effects ran in one
    // commit, so onset was set from the opening frequency's threshold and the dish started BELOW it.
    if (preset.driveMode != null && (!landedF.current || freq !== landedHz.current)) return;
    landed.current = true;
    setAccel(Math.min(A_MAX, Math.max(A_MIN, fr.thresholdG * 1.3)));
  }, [preset, fr.thresholdG, freq]);

  // Reopen a saved pattern's EXACT configuration (Gallery → OPEN IN STUDIO).
  const savedId = route.params?.saved;
  useEffect(() => {
    if (!savedId) return;
    let alive = true;
    void patternStore()
      .getPattern(savedId)
      .then((p) => {
        if (!alive || !p || p.state.studio !== 'liquid') return;
        const s = p.state;
        landedF.current = true;
        landed.current = true;
        setSpec(s.spec);
        setFreq(s.hz);
        setAccel(s.accelG);
        setView(s.view as LiquidViewMode);
        setDualId(s.dualId);
        setReopened(p.name);
        setSavedMsg(null); // a reopened pattern starts un-saved here
      })
      // An unreadable list now REJECTS (getPattern): nothing to reopen — and
      // the learner is told so (tidy hunt 5, 2026-10-03); it used to open in
      // its old state without a word.
      .catch(() => {
        if (alive) notify('Pattern not opened', 'Your saved pattern couldn’t be opened just now. It isn’t lost — try OPEN IN STUDIO again from the Gallery.');
      });
    return () => {
      alive = false;
    };
  // Keyed on the params OBJECT, not the id (bug pass 2026-09-30): OPEN IN
  // STUDIO pops back to a studio already in the stack, and reopening the
  // SAME pattern after tweaking the plate left the id unchanged, so the
  // saved configuration was never re-applied. Every popTo brings a new object.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.params]);

  // ── sound ────────────────────────────────────────────────────────────────
  const freqB = ratio ? freq * ratio : null;
  const tone = useDriveTone(freq, freqB, posFromG(accel), spec.waveform);
  // Only while this screen is on top: the tone stops on blur but SILENT DRIVE
  // did not, so a hidden studio kept simulating and sweeping (bug hunt
  // 2026-09-29). Losing focus also ends a sweep (the effect below).
  const focused = useIsFocused();
  const driving = focused && (tone.running || silentDrive);

  // Sweep: log 15 → 150 Hz over 40 s, loops.
  useEffect(() => {
    if (!sweeping) return;
    /**
     * ⛔ A SWEEP WITH NOTHING DRIVING IS A LIE (owner ruling 2026-09-22).
     *
     * This depended on `sweeping` alone, so stopping the tone froze the plate
     * correctly — the physics is gated on `driving` — while the sweep kept
     * walking the DRIVE readout across the whole decade in silence, and the
     * chip still offered "Stop sweep". The one number on screen that claims to
     * say what is being played went on changing with nothing playing.
     *
     * Ending the sweep rather than pausing it keeps the chip honest: the
     * control says what is actually happening, and restarting is one tap.
     */
    if (!driving) {
      setSweeping(false);
      return;
    }
    const t0 = Date.now();
    const id = setInterval(() => {
      const u = ((Date.now() - t0) % 40000) / 40000;
      setFreq(Math.round(15 * Math.pow(10, u) * 10) / 10);
    }, 125);
    return () => clearInterval(id);
  }, [sweeping, driving]);

  const patch = (o: Partial<LiquidSpec>) => setSpec((s) => ({ ...s, ...o }));
  const note = nearestNote(freq);
  const viz = skiaAvailable ? requireVizLiquid() : null;
  const nu = kinematicViscosity(liquid, spec.tempC);
  const sigma = surfaceTension(liquid, spec.tempC);
  const tint = STAGE_TINT[st.stage];
  const ratioLabel = fr.thresholdG > 2.5 ? '—' : `${st.ratio.toFixed(2)}×`;

  const modeOptions = laneModes.slice(0, 10).map((m) => ({
    id: m.id,
    label: `${formatHz(2 * m.hz)} · ${m.label}`,
    blurb: `Dish mode ${m.label} is at ${m.hz.toFixed(1)} Hz. Driving at TWICE that (${formatHz(2 * m.hz)}) lets the half-frequency (subharmonic) response land on it.`,
  }));

  const params: DockParam[] = [
    {
      kind: 'fader',
      id: 'freq',
      label: 'FREQ',
      value: posFromHz(freq),
      onChange: (v) => {
        setSweeping(false);
        setFreq(Math.round(hzFromPos(v) * 10) / 10);
      },
      format: () => (st.subharmonic ? `${formatHz(freq)} drive → ${formatHz(freq / 2)} response (f/2)` : `${formatHz(freq)} drive · no half-frequency response yet`),
      formatShort: () => (freq >= 100 ? `${Math.round(freq)}Hz` : `${freq.toFixed(1)}Hz`),
      helpKey: 'frequency',
      chooser: {
        title: 'DRIVE AT TWICE A DISH MODE',
        options: modeOptions,
        selectedId: st.mode && st.subharmonic && st.stage !== 'flat' ? st.mode.id : null,
        onSelect: (id) => {
          const m = modes.find((x) => x.id === id);
          if (m) {
            setSweeping(false);
            setFreq(Math.round(2 * m.hz * 10) / 10);
          }
        },
      },
    },
    {
      kind: 'fader',
      id: 'shake',
      label: 'SHAKE',
      value: posFromG(accel),
      onChange: (v) => setAccel(Math.round(gFromPos(v) * 1000) / 1000),
      format: () => `${accel.toFixed(2)} g · platform travel ±${fr.displacementUm < 1000 ? `${fr.displacementUm.toFixed(0)} µm` : `${(fr.displacementUm / 1000).toFixed(2)} mm`}`,
      formatShort: () => `${accel.toFixed(2)}g`,
      level: true,
      helpKey: 'acceleration',
      // Fine steps under the lane (were buttons in the well — owner rule
      // 2026-10-10: every lab control lives in the dock).
      nudges: [
        { label: '‹ −5%', onPress: () => setAccel((a) => Math.max(A_MIN, Math.round(a * 0.95 * 1000) / 1000)), a11y: 'Shake a little less' },
        { label: '+5% ›', onPress: () => setAccel((a) => Math.min(A_MAX, Math.round(a * 1.05 * 1000) / 1000)), a11y: 'Shake a little more' },
      ],
    },
    {
      kind: 'group',
      id: 'liquid',
      label: 'LIQUID',
      valueLabel: LIQUID_SHORT[spec.liquid] ?? liquid.label.split(' ')[0].slice(0, 8),
      helpKey: 'liquid',
      render: () => (
        <View style={styles.tray}>
          <Text style={styles.trayHead}>LIQUID</Text>
          <View style={styles.chips}>
            {LIQUIDS.map((l) => (
              <LabChip key={l.id} label={l.label} selected={spec.liquid === l.id} onPress={() => patch({ liquid: l.id as LiquidId })} onLongPress={() => openLesson('liquid')} />
            ))}
          </View>
          <Text style={styles.trayBlurb}>{liquid.blurb}</Text>
          <Text style={styles.trayHead}>TEMPERATURE (advanced)</Text>
          <View style={styles.chips}>
            {TEMPERATURES.map((t) => (
              <LabChip key={t} label={`${t} °C`} selected={spec.tempC === t} onPress={() => patch({ tempC: t })} onLongPress={() => openLesson('viscosity')} />
            ))}
          </View>
          <Text style={styles.trayHead}>PLAIN WORDS ↔ THE PROPERTY</Text>
          {CONTROL_PAIRS.map((c) => (
            <View key={c.student} style={styles.pairRow}>
              <Text style={styles.pairStudent}>{c.student}</Text>
              <Text style={styles.pairScience}>{c.science}</Text>
            </View>
          ))}
          <Text style={styles.trayMono}>
            ν = {(nu * 1e6).toFixed(nu * 1e6 < 10 ? 2 : 0)} cSt · σ = {(sigma * 1000).toFixed(1)} mN/m · ρ = {liquid.rho} kg/m³ · consistency: {liquid.consistency}
          </Text>
        </View>
      ),
    },
    {
      kind: 'group',
      id: 'dish',
      label: 'DISH',
      valueLabel: `${spec.shape === 'circle' || spec.shape === 'ring' ? 'Ø' : '□'}${spec.sizeMm}`,
      helpKey: 'dish',
      render: () => (
        <View style={styles.tray}>
          <Text style={styles.trayHead}>CONTAINER</Text>
          <View style={styles.chips}>
            {SHAPES.map((s) => (
              <LabChip key={s.id} label={s.label} selected={spec.shape === s.id} onPress={() => patch({ shape: s.id })} onLongPress={() => openLesson('dish')} />
            ))}
          </View>
          <Text style={styles.trayHead}>{spec.shape === 'square' ? 'SIDE (mm)' : spec.shape === 'rect' ? 'LONG SIDE (mm)' : 'DIAMETER (mm)'}</Text>
          <View style={styles.chips}>
            {SIZES.map((s) => (
              <LabChip key={s} label={`${s}`} selected={spec.sizeMm === s} onPress={() => patch({ sizeMm: s })} onLongPress={() => openLesson('dish')} />
            ))}
          </View>
          {spec.shape === 'rect' ? (
            <>
              <Text style={styles.trayHead}>ASPECT (short / long)</Text>
              <View style={styles.chips}>
                {[0.5, 0.6, 0.7, 0.8].map((a) => (
                  <LabChip key={a} label={`${a}`} selected={Math.abs(spec.aspect - a) < 1e-6} onPress={() => patch({ aspect: a })} />
                ))}
              </View>
            </>
          ) : null}
          <Text style={styles.trayHead}>LIQUID DEPTH (mm)</Text>
          <View style={styles.chips}>
            {DEPTHS.map((d) => (
              <LabChip key={d} label={`${d}`} selected={spec.depthMm === d} onPress={() => patch({ depthMm: d })} onLongPress={() => openLesson('depth')} />
            ))}
          </View>
          <Text style={styles.trayHead}>WALL ABOVE THE LIQUID (mm)</Text>
          <View style={styles.chips}>
            {WALLS.map((w) => (
              <LabChip key={w} label={`${w}`} selected={spec.wallMm === w} onPress={() => patch({ wallMm: w })} onLongPress={() => openLesson('stages')} />
            ))}
          </View>
          <Text style={styles.trayHead}>BOTTOM</Text>
          <View style={styles.chips}>
            {BOTTOMS.map((b) => (
              <LabChip key={b.id} label={b.label} selected={spec.bottom === b.id} onPress={() => patch({ bottom: b.id })} onLongPress={() => openLesson('dish')} />
            ))}
          </View>
          <Text style={styles.trayHead}>CONTACT LINE AT THE RIM</Text>
          <View style={styles.chips}>
            {CONTACTS.map((c) => (
              <LabChip key={c.id} label={c.label} selected={spec.contact === c.id} onPress={() => patch({ contact: c.id })} onLongPress={() => openLesson('contact_line')} />
            ))}
          </View>
          <Text style={styles.trayBlurb}>When the liquid wets the rim, the liquid’s edge is pinned in place. That damps the wave and raises the threshold. Container size matters most when the wavelength is comparable to the dish.</Text>
        </View>
      ),
    },
    {
      kind: 'group',
      id: 'drive',
      label: 'DRIVE',
      valueLabel: `${WAVES.find((w) => w.id === spec.waveform)!.label.slice(0, 4)}${dualId !== 'off' ? '+' : ''}`,
      helpKey: 'waveform',
      render: () => (
        <View style={styles.tray}>
          <Text style={styles.trayHead}>EXCITATION WAVEFORM</Text>
          <View style={styles.chips}>
            {WAVES.map((w) => (
              <LabChip key={w.id} label={w.label} selected={spec.waveform === w.id} onPress={() => patch({ waveform: w.id })} onLongPress={() => openLesson('waveform')} />
            ))}
          </View>
          <Text style={styles.trayBlurb}>
            {spec.waveform === 'sine'
              ? 'A sine isolates one drive frequency — the cleanest demonstration.'
              : // What is HEARD and what is DRAWN, said apart (audit row 11): the
                // simulated surface is the fundamental's pattern for every
                // waveform, and with a second frequency playing the two tones
                // are sines (useDriveTone's dual branch), so the shape is not heard.
                spec.waveform === 'pulse'
                ? `${dualId !== 'off' && tone.dualReady ? 'With a SECOND FREQUENCY on, the two tones play as steady sines, not bursts.' : 'The tone plays in short bursts at the drive frequency, four per second.'} The picture shows the steady pattern; this simulation does not draw each burst.`
                : `A ${spec.waveform} wave adds odd harmonics of the drive frequency: ${dualId !== 'off' && tone.dualReady ? 'not heard while a SECOND FREQUENCY plays (the two tones play as sines)' : tone.additiveReady ? 'you hear them' : 'not heard on this device'}. The picture stays the same: the fundamental (the drive frequency itself) sets when the waves begin, and this simulation draws the fundamental’s pattern.`}
          </Text>
          <Text style={styles.trayHead}>RUN</Text>
          <View style={styles.chips}>
            {/* SWEEP needs a drive (owner ruling 2026-12-02): with none it used to flash and do
                nothing; the label says why, the chip is disabled and the tap is refused. */}
            <LabChip label={sweeping ? '■ Stop sweep' : driving ? '▶ Sweep 15 → 150 Hz' : '▶ Sweep 15 → 150 Hz · PLAY FIRST'} selected={sweeping} disabled={!sweeping && !driving} onPress={() => setSweeping((s) => (s ? false : driving))} />
            <LabChip label={slowMo ? 'Slow motion ON' : 'Slow motion'} selected={slowMo} onPress={() => setSlowMo((s) => !s)} />
            <LabChip label={silentDrive ? 'Silent drive ON' : 'Silent drive'} selected={silentDrive} onPress={() => setSilentDrive((s) => !s)} onLongPress={() => openLesson('silent')} />
          </View>
          <Text style={styles.trayBlurb}>The sweep loops every 40 s. SILENT shakes the dish without the tone.</Text>
          <Text style={styles.trayHead}>SECOND FREQUENCY</Text>
          <View style={styles.chips}>
            {DUALS.map((d) => (
              <LabChip key={d.id} label={d.label} selected={dualId === d.id} onPress={() => setDualId(d.id)} onLongPress={() => openLesson('dual_liquid')} />
            ))}
          </View>
          {dualId !== 'off' ? (
            <>
              {PHASE_CONTROL_HIDDEN_FOR_LAUNCH ? null : (
                <>
                  <Text style={styles.trayHead}>RELATIVE PHASE</Text>
                  <View style={styles.chips}>
                    {[0, 90, 180].map((d) => (
                      <LabChip key={d} label={`${d}°`} selected={spec.dualPhaseDeg === d} onPress={() => patch({ dualPhaseDeg: d })} />
                    ))}
                  </View>
                </>
              )}
            </>
          ) : null}
          <Text style={styles.trayBlurb}>
            {dualId === 'off'
              ? 'One drive frequency. Shaking at two frequencies at once is the usual way to make “superlattice” patterns (a small pattern repeating inside a larger one) and quasiperiodic ones (ordered, but never exactly repeating).'
              : tone.dualReady
                ? `Two tones summed in one channel (${formatHz(freq)} + ${formatHz(freqB!)}) — heard AND shown. The surface can form a quasiperiodic lattice, depending on the two frequencies and their mix.`
                : 'The second tone is SHOWN only — this version of the app plays one tone at a time.'}
          </Text>
        </View>
      ),
    },
    {
      kind: 'options',
      id: 'view',
      label: 'VIEW',
      valueLabel: VIEWS.find((v) => v.id === view)!.short,
      options: VIEWS.map((v) => ({ id: v.id, label: v.label, blurb: v.blurb })),
      selectedId: view,
      onSelect: (id) => setView(id as LiquidViewMode),
      sticky: true,
      helpKey: 'liquid_display',
    },
  ];

  const bezel = [
    { k: 'DRIVE', v: formatHz(freq), helpKey: 'frequency', caption: 'tone fed in' },
    { k: 'RESP', v: st.subharmonic ? `${formatHz(fr.responseHz)} f/2` : `${formatHz(freq)} f`, helpKey: 'faraday', caption: 'waves move at' },
    { k: 'SHAKE', v: `${accel.toFixed(2)} g`, helpKey: 'acceleration', caption: 'how hard' },
    // ENOUGH, not "a/a꜀" (owner 2026-11-15, D62 CY-03): your shake as a
    // multiple of the shake the pattern needs. The number is unchanged.
    { k: 'ENOUGH', v: ratioLabel, vA11y: ratioLabel === '—' ? 'no threshold in range' : `${st.ratio.toFixed(2)} times the shake needed`, tint, helpKey: 'threshold', flex: 1.1, caption: 'shake needed' },
  ];

  const togglePlay = () => (tone.running ? tone.stop() : void tone.start());
  const badge =
    st.stage === 'flat' || st.stage === 'sloshing' || st.stage === 'ripples' || st.stage === 'damped'
      ? 'SIMULATION · CALCULATED dish modes · APPROXIMATED threshold'
      : `SIMULATION · APPROXIMATED — Faraday pattern map (${FAMILY_LABEL[st.family].toLowerCase()})`;
  // The disclosure in plain words on screen (owner 2026-11-15, D62 CY-03).
  // `badge` still rides with a saved pattern.
  const modelNote =
    st.stage === 'flat' || st.stage === 'sloshing' || st.stage === 'ripples' || st.stage === 'damped'
      ? 'A simulation: the dish modes are calculated; the threshold is approximate.'
      : `An approximate simulation: a map of the Faraday pattern (${FAMILY_LABEL[st.family].toLowerCase()}).`;
  // SAVE → the Pattern Gallery (Phase 4): the full state (dualRatio rides in
  // specLive), never a picture; the badge it carried rides along.
  // One save per press: SAVE stays disabled until the write settles, and the
  // ref catches a same-frame double tap before the re-render (bug hunt
  // 2026-09-29) — each tap used to write its own gallery row.
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  // "SAVED TO THE GALLERY ✓" is true only for the numbers saved (owner ruling
  // 2026-12-02, labsSound [LEAD]): a later edit clears it, and a write that
  // lands after an edit shows no ✓.
  const editKey = JSON.stringify([specLive, freq, accel, view, dualId]);
  const editKeyRef = useRef(editKey);
  editKeyRef.current = editKey;
  useEffect(() => {
    setSavedMsg(null);
  }, [editKey]);
  const savePattern = () => {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    const state = { studio: 'liquid' as const, spec: specLive, hz: freq, accelG: accel, view, dualId };
    const keyAtSave = editKey;
    const p = newPattern(state, badge, defaultPatternName(state));
    void patternStore()
      .upsertPattern(p)
      .then((ok) => setSavedMsg(!ok ? 'failed' : editKeyRef.current === keyAtSave ? { id: p.id, name: p.name } : null))
      .finally(() => {
        savingRef.current = false;
        setSaving(false);
      });
  };
  const stageNum = STAGE_NUM[st.stage];
  const dampTotal = fr.damping.total || 1;

  return (
    <>
      <LabShell
        labId="cymatics"
        // Screen Guide (owner 2026-10-31): the ⓘ explains EXPLORE, LEARN and CHECK.
        // A CONCEPT lab — every pattern a labelled simulation, no live mic, no
        // real-world measurement — so the accuracy chip gives way to the ⓘ.
        guide={cymaticsStudioGuide('liquid')}
        accuracy={false}
        checkTitle={CYMATICS_CHECK_TITLE}
        title="LIQUID CYMATICS STUDIO"
        subtitle="Cymatics Lab: Sound Made Visible"
        // The first sentence says how the studio relates to the modules (owner 2026-11-15, D62 CY-02); "A shallow dish on a shaker" moved into it.
        intro={`${STUDIO_RELATION.liquid} Below a threshold the liquid in the dish just rides the shaker; above it the surface breaks into standing Faraday waves that oscillate at HALF the drive frequency. Which pattern appears depends on the liquid, the depth, the dish and how hard it is shaken — not on the frequency alone.`}
        exploreCaption="Raise SHAKE past the threshold and watch the STAGE number climb. Change the liquid, the depth or the dish, and the same drive may stop making a pattern or make a different one."
        headerAction={
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <HeaderTextButton label="SAVE" onPress={savePattern} disabled={saving} accessibilityLabel="Save this pattern to the gallery" />
            <HeaderPlayButton playing={tone.running} onPress={togglePlay} disabled={!tone.engineReady} label={tone.running ? 'Stop the drive tone' : 'Play the drive tone'} />
          </View>
        }
        rack={{
          initialParam: 'shake',
          onHelp: openLesson,
          stage: {
            size: 'L',
            badge,
            // The sound-off line (owner 2026-11-15: "build waves 1 thru 3", D62 SH-12): shown only while sound is off.
            soundOffLine: 'Sound off? Turn on Silent drive in DRIVE: the figure and every readout still work.',
            modelNote,
            onGuide: () => openLesson('liquid_display'),
            bezel,
            hideDragTag: true, // SHAKE (the bound lane) is printed on the bezel
            // FULL SCREEN as a working surface (house rule D35, 2026-09-30):
            // the same render at the whole phone, bezel on top, dock docked;
            // vizLiquid draws through a scaled group so the dish, the rig
            // and its labels all grow with the picture.
            fullScreen: true,
            render: (w, h) =>
              viz ? (
                <viz.LiquidView
                  width={w}
                  height={h}
                  spec={specLive}
                  state={st}
                  gridA={gridA}
                  gridB={gridB}
                  N={GRID_N}
                  view={view}
                  running={driving}
                  slowMo={slowMo}
                  driveHz={freq}
                  accelG={accel}
                  displacementUm={fr.displacementUm}
                  tint={liquid.tint}
                  gloss={liquid.gloss}
                  sectionY={sectionY}
                  dragTarget={view === 'section' ? 'section' : null}
                  onSection={setSectionY}
                />
              ) : (
                <View style={[styles.noSkia, { width: w, height: h }]}>
                  <Text style={styles.noSkiaText}>The dish can’t be drawn on this device. Controls and readouts still work.</Text>
                </View>
              ),
          },
          params,
          // The experiment the learner arrived to run — pinned above the notes.
          wellTop: experiment ? <ExperimentWell experiment={experiment} /> : undefined,
        }}
      >
        {!tone.engineReady ? <EngineGate state={tone.gate} /> : null}
        {tone.error ? <Text style={styles.err}>{tone.error}</Text> : null}
        {reopened ? <Text style={styles.savedText}>REOPENED FROM THE GALLERY · {reopened}</Text> : null}
        {savedMsg ? (
          <View style={styles.savedRow}>
            <Text style={styles.savedText}>{savedMsg === 'failed' ? 'SAVE FAILED — TRY AGAIN' : 'SAVED TO THE GALLERY ✓'}</Text>
            {savedMsg !== 'failed' ? <LabChip label="Open the gallery ›" selected={false} onPress={() => goToCymatics(navigation, 'CymaticsGallery', { id: savedMsg.id })} /> : null}
          </View>
        ) : null}
        {view === 'height' || view === 'contours' || view === 'liquid3d' || view === 'section' ? (
          <View style={styles.keyRow} accessible accessibilityLabel="Color key: black is still, red is the largest motion">
            <Text style={styles.keyText}>STILL</Text>
            <LinearGradient colors={HEAT_KEY} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.keyBar} />
            <Text style={styles.keyText}>LARGEST MOTION</Text>
          </View>
        ) : null}

        {/* Stage ladder */}
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={[styles.stageLabel, { color: tint }]}>{STAGE_LABEL[st.stage]}</Text>
            <Text style={styles.stageNum}>{stageNum > 0 ? `STAGE ${stageNum} / 10` : '—'}</Text>
          </View>
          <View style={styles.ladder}>
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <View key={n} style={[styles.rung, n <= stageNum && { backgroundColor: n === stageNum ? tint : '#2c2e38' }, n === stageNum && styles.rungOn]} />
            ))}
          </View>
          <Text style={styles.caption}>{st.why}</Text>
          <View style={styles.rowBetween}>
            <Text style={styles.readK}>
              THRESHOLD ≈ {fr.thresholdG > 2.5 ? `${fr.thresholdG.toFixed(0)} g (out of range)` : `${fr.thresholdG.toFixed(2)} g`} · NOW {accel.toFixed(2)} g
            </Text>
          </View>
          <Text style={styles.readK}>
            damping: bulk {Math.round((fr.damping.bulk / dampTotal) * 100)} % · bottom {Math.round((fr.damping.bottom / dampTotal) * 100)} % · rim {Math.round((fr.damping.contact / dampTotal) * 100)} % · pattern: {FAMILY_LABEL[st.family]}
            {st.family2 !== 'none' && st.family2 !== st.family ? ` → ${FAMILY_LABEL[st.family2]}` : ''}
          </Text>
        </View>

        <Text style={styles.caption}>The dish moves only while it is driven — press ▶ to play the tone, or DRIVE › SILENT to shake it without sound. DRIVE › SWEEP moves from 15 to 150 Hz. Displays are strobed to a few hertz; the real surface moves at the response frequency.</Text>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>WHAT THIS RIG IS</Text>
          <Text style={styles.body}>
            {liquid.label}, {spec.depthMm} mm deep, in a {spec.shape === 'circle' ? `Ø ${spec.sizeMm} mm` : spec.shape === 'ring' ? `Ø ${spec.sizeMm} mm ring` : spec.shape === 'rect' ? `${spec.sizeMm} × ${Math.round(spec.sizeMm * spec.aspect)} mm` : `${spec.sizeMm} mm square`} dish with a {spec.contact === 'pinned' ? 'pinned' : 'free'} rim and a {spec.bottom} bottom, on a platform shaken vertically at {formatHz(freq)} and {accel.toFixed(2)} g. Dish / wavelength ≈ {fr.sizeOverLambda.toFixed(1)} — {fr.sizeOverLambda < 2.5 ? 'the dish’s own modes shape the pattern' : 'the dish is wide enough that its walls no longer shape the pattern'}. Above threshold the surface answers at half the drive frequency (the subharmonic).
          </Text>
          <Text style={styles.body}>
            Surface wavelength λ = {fr.lambdaMm.toFixed(fr.lambdaMm < 10 ? 1 : 0)} mm. Lowest dish modes: {modes.slice(0, 4).map((m) => `${m.hz.toFixed(1)} Hz`).join(' · ')}. Drive at twice a mode frequency to land the half-frequency response on it.
          </Text>
        </View>

        <View style={[styles.card, { borderColor: 'rgba(255,107,94,.45)' }]}>
          <Text style={[styles.cardTitle, { color: '#ff6b5e' }]}>RIG SAFETY</Text>
          <Text style={styles.body}>
            This virtual rig is a sealed dish on a coupling platform over a shaker. Never pour liquid into a loudspeaker — it ruins the driver and can short the amplifier. The physics here is the same whether the dish sits on a speaker cabinet, a mechanical shaker or a subwoofer with a plate on top.
          </Text>
        </View>

        <View style={styles.chips}>
          <LabChip label="Guided experiments ›" selected={false} onPress={() => goToCymatics(navigation, 'CymaticsModule', { id: 'experiments' })} />
          <LabChip label="Chladni plate studio ›" selected={false} onPress={() => goToCymatics(navigation, 'CymaticsPlateStudio', {})} />
          <LabChip label="Evidence vs myth ›" selected={false} onPress={() => goToCymatics(navigation, 'CymaticsModule', { id: 'myth' })} />
        </View>
        <Text style={styles.honest}>SIMULATION — no fluid-dynamics solver runs on the phone.</Text>
        <Text style={styles.honest}>· Calculated: the dispersion relation (how wavelength changes with frequency) and the dish’s own modes.</Text>
        <Text style={styles.honest}>· Approximated: the onset threshold (low-viscosity Faraday estimate with bottom and rim damping) and which lattice forms above it (the published phase maps, blended by hand for the transition stages).</Text>
        <Text style={styles.honest}>· The pattern in a real dish also depends on how clean it is, on the meniscus (the curved edge of the liquid) and on the shaker’s true motion.</Text>
      </LabShell>
      <GuidedLessonSheet visible={lessonOpen} lesson={getLabLesson('cymatics')} controlKey={lessonKey} onClose={() => setLessonOpen(false)} />
    </>
  );
}

const styles = StyleSheet.create({
  tray: { gap: 6, paddingBottom: 4 },
  trayHead: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.4, color: colors.textSub, marginTop: 6 },
  trayBlurb: { fontFamily: fonts.barlowRegular, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  trayMono: { fontFamily: fonts.mono, fontSize: 12, color: colors.textSub, marginTop: 4 },
  pairRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 10, paddingVertical: 2 },
  pairStudent: { fontFamily: fonts.barlowMedium, fontSize: 13, color: colors.textPrimary },
  pairScience: { fontFamily: fonts.mono, fontSize: 12, color: colors.textSub, flexShrink: 1, textAlign: 'right' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  card: { borderRadius: 10, borderWidth: 1, borderColor: '#232329', backgroundColor: '#101014', padding: 12, gap: 8 },
  cardTitle: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.6, color: colors.amber },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  stageLabel: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 1.4, flexShrink: 1 },
  stageNum: { fontFamily: fonts.mono, fontSize: 12, color: colors.textSub },
  ladder: { flexDirection: 'row', gap: 4 },
  rung: { flex: 1, height: 8, borderRadius: 3, backgroundColor: '#1b1c22' },
  rungOn: { height: 12, marginTop: -2 },
  keyRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  keyBar: { flex: 1, height: 8, borderRadius: 4 },
  keyText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.2, color: colors.textSub },
  caption: { fontFamily: fonts.barlowRegular, fontSize: 13.5, lineHeight: 19, color: colors.textSub },
  body: { fontFamily: fonts.barlowRegular, fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  readK: { fontFamily: fonts.mono, fontSize: 12, color: colors.textSub, flexShrink: 1 },
  honest: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17, color: colors.textSub, marginTop: 4 },
  err: { fontFamily: fonts.barlowRegular, fontSize: 13, color: '#ff6b5e' },
  savedRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  savedText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.2, color: colors.green },
  noSkia: { alignItems: 'center', justifyContent: 'center', padding: 20 },
  noSkiaText: { fontFamily: fonts.barlowRegular, fontSize: 13.5, color: colors.textSub, textAlign: 'center' },
});
