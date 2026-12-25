/**
 * digital/modules/modChain — Module 5 (Analog→Digital Conversion) and
 * Module 6 (Digital Processing & Formats) of the Digital Audio Sampling &
 * Conversion Lab.
 *
 * RACK UNIT (APE_LAB_UX_PROPOSAL 2026-08-23): both modules render the RackUnit
 * frame themselves. The DRAGGED display pins on the stage — Module 5 pins the
 * gain-staging scene (its one knob rides the dock lane; the tap-to-inspect
 * chain and S&H stations read in the well), Module 6 pins the float-headroom
 * bus (GAIN lane + TRIM key). Honesty badges stay with their displays
 * verbatim; the well carries its own guided-lesson entry row.
 *
 * NO Skia here: every animated view is reached ONLY through
 * skiaGate.requireVizChain(); pre-Skia clients get the honest
 * VizUnavailableCard (§1.7) while all text, exercises and checks still work.
 *
 * CHARTER (owner, anti-misconception): analog clipping and digital full-scale
 * clipping are SEPARATE events at separate points in the chain; sample-and-
 * hold is a CONVERTER operation, not the DAC's output; floating point cannot
 * restore information clipped before or during conversion.
 */
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../../../../theme/tokens';
import type { DigitalModuleProps } from '../DigitalModuleScreen';
import { Badge, ModeChips, MythReality, PanelCard, ReadoutGrid, dstyles, type ViewMode } from '../bits';
import { VizUnavailableCard, type CheckSpec } from '../../foundations/bits';
import { GoalCheck } from '../../meter/moduleGoal';
import { RackUnit } from '../../rack/RackUnit';
import { CollapsibleSection } from '../../LabShell';
import type { DockParam } from '../../rack/rackTypes';
import { requireVizChain, type VizChainModule } from '../skiaGate';
import type { AdcBlockKey } from '../vizChain';

/** Guided-lesson entry row at the bottom of the rack well (rack modules own
 *  their well, so they carry the host's lessonRow themselves). */
function LessonRow({ onPress }: { onPress: () => void }) {
  return (
    <Pressable style={styles.lessonRow} onPress={onPress} accessibilityRole="button" accessibilityLabel="Open the guided lesson">
      <Text style={styles.lessonRowText}>ⓘ GUIDED LESSON — long-press any control for its own entry</Text>
    </Pressable>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// MODULE 5 — ANALOG-TO-DIGITAL CONVERSION
// ═════════════════════════════════════════════════════════════════════════════

type BlockInfo = { title: string; purpose: string; io: string; failure: string };

const BLOCK_INFO: Record<AdcBlockKey, BlockInfo> = {
  mic: {
    title: 'MICROPHONE',
    purpose: 'Turns air-pressure changes into a tiny analog voltage — the last acoustic step.',
    io: 'IN acoustic wave → OUT mic-level voltage (millivolts)',
    failure: 'A damaged capsule sounds dull, thin or crunchy. The fault is already in the analog signal, before any converter.',
  },
  preamp: {
    title: 'PREAMP (analog gain)',
    purpose: 'Raises mic level to line level. This is where you set the gain for the whole chain.',
    io: 'IN mic-level → OUT line-level voltage',
    failure: 'Pushed too hard, it saturates: the peaks are rounded off and the sound thickens. That is an ANALOG clip, separate from digital clipping at full scale. Which limit is reached first depends on the design: on most interfaces the converter reaches 0 dBFS before the analog stage clips; this lab’s model lets the preamp saturate a little first so you can see both.',
  },
  filter: {
    title: 'ANTI-ALIASING FILTER',
    purpose: 'Removes content above half the sample rate so it cannot fold back as aliases. Drawn here as one analog block, the classic model; most modern (delta-sigma) converters keep only a gentle analog filter, oversample, and do the steep filtering digitally.',
    io: 'IN line signal → OUT band-limited signal',
    failure: 'Without it, ultrasonic content folds into the audio band as alias tones that do not fit the music, and no later stage can remove them.',
  },
  sh: {
    title: 'SAMPLE & HOLD',
    purpose: 'Freezes the instantaneous voltage at each clock tick long enough for the quantizer to measure it. This happens inside the ADC. It is not what the DAC outputs.',
    io: 'IN band-limited voltage → OUT one held voltage per sample period',
    failure: 'If the held voltage sags (droop) or the clock wobbles (jitter), the measurement is off. You hear added noise and distortion.',
  },
  quant: {
    title: 'QUANTIZER',
    purpose: 'Snaps each held voltage to the nearest of 2ᴺ discrete levels (N = bit depth).',
    io: 'IN held voltage → OUT level number',
    failure: 'With too few bits, you can hear the rounding error as noise, or as grit in quiet fades.',
  },
  encoder: {
    title: 'ENCODER',
    purpose: 'Packs the level numbers into fixed-format binary words (PCM: pulse-code modulation).',
    io: 'IN level numbers → OUT PCM words',
    failure: 'Framing or clock errors here sound like clicks, dropouts or bursts of noise. The data is damaged, not the tone.',
  },
  pcm: {
    title: 'PCM STREAM',
    purpose: 'The finished product: a stream of numbers ready for storage, transmission or DSP (digital signal processing).',
    io: 'IN PCM words → OUT file / stream',
    failure: 'Bit errors corrupt individual samples — isolated ticks and glitches rather than smooth distortion.',
  },
  conv: {
    title: 'CONVERTER',
    purpose: 'Measures the analog voltage at each clock tick and turns it into numbers (inside: sample-and-hold, quantizer and encoder — switch to STANDARD to open it up).',
    io: 'IN band-limited voltage → OUT PCM numbers',
    failure: 'Overload before or inside it flattens peaks; clock faults add noise, clicks or dropouts.',
  },
  data: {
    title: 'DATA',
    purpose: 'The digital audio itself: numbers, ready for storage or processing.',
    io: 'IN PCM words → OUT file / stream',
    failure: 'Bit errors corrupt samples — ticks and glitches.',
  },
};

// ── Gain staging model (MUST mirror vizChain.GAIN_MODEL) ─────────────────────
const DRIVE_MIN = -54;
const DRIVE_MAX = 12;
const RAIL_DB = 3;
const NOISE_DB = -60;
const ANALOG_CLIP_DB = 0.5;

function gainReadouts(driveDb: number) {
  const rail = Math.pow(10, RAIL_DB / 20);
  const g = Math.pow(10, driveDb / 20);
  const analogOut = rail * Math.tanh(g / rail);
  const digitalOver = analogOut >= 0.999;
  const analogClip = driveDb > ANALOG_CLIP_DB;
  const recPeakDb = 20 * Math.log10(Math.max(1e-4, Math.min(1, analogOut)));
  const zone = driveDb < -18 ? 'TOO LOW' : driveDb <= -10 ? 'RIGHT' : 'TOO HIGH';
  return { analogClip, digitalOver, recPeakDb, snrDb: recPeakDb - NOISE_DB, headroomDb: -recPeakDb, zone };
}

const ADC_CHECK: CheckSpec = {
  question:
    'A take comes back with gently ROUNDED peaks, and the DAW meter never touched 0 dBFS. Which kind of clipping happened?',
  options: [
    'Digital full-scale clipping — the converter ran out of numbers',
    'Analog clipping at the preamp — before the converter ever saw the signal',
    'No clipping — rounded peaks are normal',
  ],
  correctIdx: 1,
  why: {
    0: 'Digital clipping cuts the peaks off flat, and the meter would hit 0 dBFS. Here the peaks are rounded.',
    2: 'Rounded tops mean something saturated. A healthy wave keeps its true shape.',
  },
  reveal:
    'The peaks are rounded, not flat-topped, and the digital meter never reached 0 dBFS. That means the analog stage saturated earlier in the chain, at the preamp. Digital full-scale clipping cuts hard, flat tops exactly at 0 dBFS. Either way, the true shape of those peaks is lost before it is ever stored.',
  wrongHint: 'Look at the SHAPE of the peaks and where the digital meter topped out.',
};

export function AdcModule({ width, focused, help }: DigitalModuleProps) {
  const viz = useState(() => requireVizChain())[0];
  const [mode, setModeRaw] = useState<ViewMode>('standard');
  const [selected, setSelected] = useState<AdcBlockKey | null>(null);
  const [drive01, setDrive01] = useState(0.6);

  const setMode = (m: ViewMode) => {
    setModeRaw(m);
    setSelected(null); // block sets differ between SIMPLIFIED and STANDARD/X-RAY
  };
  const driveDb = DRIVE_MIN + drive01 * (DRIVE_MAX - DRIVE_MIN);
  const r = gainReadouts(driveDb);
  const info = selected ? BLOCK_INFO[selected] : null;

  const params: DockParam[] = [
    {
      kind: 'fader',
      id: 'drive',
      label: 'INPUT',
      level: true,
      value: drive01,
      onChange: setDrive01,
      format: () => `${driveDb >= 0 ? '+' : ''}${driveDb.toFixed(1)} dB drive`,
      formatShort: () => `${driveDb >= 0 ? '+' : ''}${driveDb.toFixed(0)}dB`,
      helpKey: 'gain_staging',
    },
  ];

  return (
    <RackUnit
      initialParam="drive"
      params={params}
      onHelp={help}
      stage={{
        fullScreen: true, // the rack's FULL SCREEN, dock inside it; the scene zooms with the step (D35, 2026-09-30)
        size: 'M', // gain scene pins; the chain + S&H stations read in the well
        // S3's plain model note (phase 3, owner decision 3), not an all-caps badge.
        modelNote: 'A model: the level axis is squeezed so the noise floor shows; noise is drawn larger.',
        onGuide: () => help('gain_staging'),
        bezel: [
          { k: 'PEAK', v: r.digitalOver ? '0.0 OVER' : `${r.recPeakDb.toFixed(1)} dBFS`, helpKey: 'gain_staging' },
          { k: 'SNR', v: `${r.snrDb.toFixed(0)} dB`, helpKey: 'gain_staging', caption: 'over hiss' },
          { k: 'HEADROOM', v: r.digitalOver ? 'none' : `${r.headroomDb.toFixed(1)} dB`, helpKey: 'gain_staging', caption: 'until clip' },
          {
            // DG-02 (owner 2026-11-15: "build waves 1 thru 3", D62): CLIP on the value line and WHERE in
            // words on the sub line (was the codes A+D CLIP / AN. CLIP), so ZONE keeps its key at 390.
            k: 'ZONE',
            v: r.analogClip ? 'CLIP' : r.zone,
            // Checker fix: the longer sub (analog plus digital) was cut with an ellipsis at 390 (95 px in a 67 px cell);
            // 'both stages' (11 characters) fits, and the card says which two stages.
            sub: r.analogClip && r.digitalOver ? 'both stages' : r.analogClip ? 'analog' : undefined,
            vA11y: r.analogClip && r.digitalOver ? 'clipping, analog and digital' : r.analogClip ? 'clipping, analog' : undefined,
            tint: r.analogClip || r.digitalOver ? '#ff6b5e' : r.zone === 'RIGHT' ? '#5bff85' : undefined,
            helpKey: 'gain_staging',
          },
        ],
        render: (w, h) =>
          viz ? (
            <GainViz viz={viz} width={w} height={h} focused={focused} driveDb={driveDb} />
          ) : (
            <View style={{ flex: 1, justifyContent: 'center', padding: 12 }}>
              <VizUnavailableCard />
            </View>
          ),
      }}
    >
      <View style={{ gap: 12 }}>
        {/* ── Gain staging (the star — its scene is pinned above) ── */}
        <Text style={dstyles.body}>
          One knob, two separate limits. The ANALOG stage clips at the preamp (rounded
          saturation); DIGITAL full scale cuts a hard flat top at exactly 0 dBFS. They are
          different events at different points in the chain. Which one you hit first
          depends on the design: on most interfaces the converter reaches 0 dBFS before the
          analog stage clips; this lab's model lets the preamp saturate a little first.
        </Text>
        <Text style={dstyles.caption}>
          {r.zone === 'TOO LOW'
            ? 'TOO LOW: the signal lives just above the noise floor. Every dB of gain you add later raises that noise too, so the poor SNR stays in the recording.'
            : r.zone === 'RIGHT'
              ? 'RIGHT: peaks land around −18 to −10 dBFS. The SNR is healthy, and there is headroom left for surprises. This is a good range for a modern converter.'
              : r.analogClip || r.digitalOver
                ? 'TOO HIGH: the peaks are flattened — analog saturation rounds them, digital full scale shears them. Either way, that information is gone forever. No float format can bring it back, and repair plugins can only guess at it.'
                : 'TOO HIGH: peaks are hot. A transient louder than expected will clip — in this lab’s model analog first (rounded), then digital full scale (flat-topped).'}
        </Text>

        {/* DG-01 (owner 2026-11-15: "build waves 1 thru 3", D62): the page opens on gain staging;
            the conversion chain and sample-and-hold fold under PART 2 (nothing removed). */}
        <CollapsibleSection title="PART 2 · THE CONVERSION CHAIN AND SAMPLE & HOLD" startOpen={false}>
          {/* ── The conversion chain ── */}
          <PanelCard>
            <Text style={dstyles.eyebrow}>THE CONVERSION CHAIN</Text>
            <Text style={dstyles.body}>
              Every digital recording goes through this chain once, from left to right. Tap any block to open it up
              — X-RAY adds what is happening along the path itself.
            </Text>
            <ModeChips mode={mode} onMode={setMode} />
            {viz ? (
              <ChainViz viz={viz} width={width} mode={mode} focused={focused} selected={selected} onSelect={(k) => setSelected(selected === k ? null : k)} onHelp={() => help('adc_chain')} />
            ) : (
              <VizUnavailableCard />
            )}
            <Badge text="A model: a block diagram, not a schematic; the small wave shows the signal’s form at each point." />
            {info ? (
              <View style={styles.infoCard}>
                <View style={styles.infoHead}>
                  <Text style={styles.infoTitle}>{info.title}</Text>
                  <Pressable onPress={() => help('adc_chain')} hitSlop={8} accessibilityRole="button" accessibilityLabel={`${info.title} — chain guide`}>
                    <Text style={styles.infoGuide}>ⓘ GUIDE</Text>
                  </Pressable>
                </View>
                <Text style={dstyles.body}>{info.purpose}</Text>
                <Text style={styles.infoIo}>{info.io}</Text>
                <Text style={styles.infoFail}>IF IT FAILS: {info.failure}</Text>
              </View>
            ) : (
              <Text style={dstyles.caption}>Tap a block for its purpose, its input/output, and what its failure sounds like. Long-press any block for the full chain guide.</Text>
            )}
          </PanelCard>

          {/* ── Sample-and-hold ── */}
          <PanelCard>
            <Text style={dstyles.eyebrow}>SAMPLE & HOLD — WATCH ONE CELL WORK</Text>
            {viz ? <ShViz viz={viz} width={width} focused={focused} /> : <VizUnavailableCard />}
            <Badge text="A model slowed about 1000×; a real converter does this tens of thousands of times a second." />
            <Pressable onPress={() => help('sample_hold')} hitSlop={6} accessibilityRole="button" accessibilityLabel="Sample and hold — guide">
              <Text style={styles.infoGuide}>ⓘ WHAT AM I LOOKING AT?</Text>
            </Pressable>
            <Text style={dstyles.body}>
              The switch closes for an instant at each clock tick, the capacitor freezes that voltage
              (the flat amber steps) while the quantizer decides, and the finished code is released
              (green). This staircase is made inside the ADC. It is NOT what a DAC&apos;s analog output looks like. Module 7 shows why the reconstructed output is smooth.
            </Text>
          </PanelCard>
        </CollapsibleSection>

        <GoalCheck spec={ADC_CHECK} />
        <LessonRow onPress={() => help()} />
      </View>
    </RackUnit>
  );
}

function ChainViz({
  viz,
  width,
  mode,
  focused,
  selected,
  onSelect,
  onHelp,
}: {
  viz: VizChainModule;
  width: number;
  mode: ViewMode;
  focused: boolean;
  selected: AdcBlockKey | null;
  onSelect: (k: AdcBlockKey) => void;
  onHelp: () => void;
}) {
  const phase = viz.usePhaseClock(focused, 0.3);
  return <viz.AdcChainView phase={phase} width={width} mode={mode === 'simple' ? 'simple' : mode === 'xray' ? 'xray' : 'standard'} selected={selected} onSelect={onSelect} onHelp={onHelp} />;
}

function ShViz({ viz, width, focused }: { viz: VizChainModule; width: number; focused: boolean }) {
  const phase = viz.usePhaseClock(focused, 0.16);
  return <viz.SampleHoldView phase={phase} width={width} />;
}

function GainViz({
  viz,
  width,
  height,
  focused,
  driveDb,
}: {
  viz: VizChainModule;
  width: number;
  height?: number;
  focused: boolean;
  driveDb: number;
}) {
  const phase = viz.usePhaseClock(focused, 0.22);
  return <viz.GainStagingView phase={phase} width={width} height={height} driveDb={driveDb} />;
}

// ═════════════════════════════════════════════════════════════════════════════
// MODULE 6 — DIGITAL PROCESSING & FORMATS
// ═════════════════════════════════════════════════════════════════════════════

const FLOAT_CHECK: CheckSpec = {
  question:
    'Your float master bus peaks at +4 dBFS. You render straight to a 24-bit fixed-point file WITHOUT trimming. What is in the file?',
  options: [
    'The intact mix — the file remembers it was float',
    'A mix clipped flat at 0 dBFS — the excess is sheared off',
    'The mix, automatically turned down to fit',
  ],
  correctIdx: 1,
  why: {
    0: 'A fixed-point file cannot store values above full scale. Compare the two panels.',
    2: 'Nothing turns it down unless you do. That is what TRIM is for.',
  },
  reveal:
    'Fixed point has no numbers above full scale, so everything over 0 dBFS is sheared flat at the render. The float headroom was real INSIDE the mix path, but the mix has to be trimmed below 0 dBFS BEFORE it meets any fixed-point stage (renders, converters, most outputs), or it clips there.',
  wrongHint: 'Fixed point simply has no way to write a number bigger than full scale.',
};

export function ProcessingModule({ width, focused, help }: DigitalModuleProps) {
  const viz = useState(() => requireVizChain())[0];
  const [value01, setValue01] = useState(0.78);
  const [gain01, setGain01] = useState(1);
  const [trim, setTrim] = useState(false);
  // Which picture the PINNED display shows (emulator pass 2026-10-14): the
  // VALUE fader drove only the float panel far down the well, so riding it
  // changed nothing on the glass. The glass now shows the picture of the
  // control last moved — VALUE → the float number; GAIN / TRIM → the bus.
  const [stageView, setStageView] = useState<'bus' | 'float'>('bus');

  const gainDb = 12 * gain01;
  const busDb = -6 + gainDb;
  const fixedDb = Math.min(0, busDb);

  const params: DockParam[] = [
    {
      kind: 'fader',
      id: 'gain',
      label: 'GAIN',
      level: true,
      value: gain01,
      onChange: (v) => {
        setGain01(v);
        setTrim(false); // a new gain move re-poses the question
        setStageView('bus');
      },
      format: () => `${busDb >= 0 ? '+' : ''}${busDb.toFixed(1)} dBFS bus peak`,
      formatShort: () => `${busDb >= 0 ? '+' : ''}${busDb.toFixed(1)}`,
      helpKey: 'gain_above_zero',
    },
    {
      kind: 'toggle',
      id: 'trim',
      label: 'TRIM',
      value: trim,
      onToggle: () => {
        setTrim(!trim);
        setStageView('bus');
      },
      helpKey: 'gain_above_zero',
    },
    {
      // The float visualizer's VALUE — was a slider in the well (owner rule
      // 2026-10-10: every lab control lives in the bottom dock). Riding it
      // swaps the pinned display to HOW A FLOAT NUMBER WORKS (stageView).
      kind: 'fader',
      id: 'value',
      label: 'VALUE',
      value: value01,
      onChange: (v) => {
        setValue01(v);
        setStageView('float');
      },
      format: () => `float value · ${formatFloatReadout(value01)}`,
      formatShort: () => formatFloatReadout(value01),
      home: 0.5,
      helpKey: 'float_vs_int',
    },
  ];

  return (
    <RackUnit
      initialParam="gain"
      params={params}
      onHelp={help}
      stage={{
        fullScreen: true, // the rack's FULL SCREEN, dock inside it; the scene zooms with the step (D35, 2026-09-30)
        size: 'L', // the two-fates bus is the star
        // S3's plain model note (phase 3, owner decision 3), not an all-caps badge.
        modelNote:
          stageView === 'float'
            ? 'Simplified: decimal decades for teaching, not the real IEEE-754 binary fields.'
            : 'A model of one bus; the fixed path clamps at full scale, as a 24-bit render does.',
        onGuide: () => help(stageView === 'float' ? 'float_vs_int' : 'gain_above_zero'),
        bezel:
          stageView === 'float'
            ? [
                { k: 'FLOAT VALUE', v: formatFloatReadout(value01), flex: 1.4, helpKey: 'float_vs_int' },
                { k: 'FLOAT BUS', v: `${busDb >= 0 ? '+' : ''}${busDb.toFixed(1)}`, helpKey: 'gain_above_zero' },
                { k: 'TRIM', v: trim ? `−${gainDb.toFixed(1)} dB` : 'OFF', helpKey: 'gain_above_zero' },
              ]
            : [
                { k: 'FLOAT BUS', v: `${busDb >= 0 ? '+' : ''}${busDb.toFixed(1)}`, helpKey: 'gain_above_zero' },
                { k: 'FIXED', v: busDb > 0 ? '0.0 CLIP' : fixedDb.toFixed(1), tint: busDb > 0 ? '#ff6b5e' : undefined, helpKey: 'gain_above_zero' },
                { k: 'TRIM', v: trim ? `−${gainDb.toFixed(1)} dB` : 'OFF', helpKey: 'gain_above_zero' },
              ],
        render: (w, h) =>
          viz ? (
            stageView === 'float' ? (
              <View style={[styles.stageSwap, { width: w, height: h }]}>
                <Text style={styles.stageSwapHead}>HOW A FLOAT NUMBER WORKS · move GAIN or TRIM to see the bus again</Text>
                <viz.FloatView width={w} value01={value01} />
              </View>
            ) : (
              <HeadroomViz viz={viz} width={w} height={h} focused={focused} gainDb={gainDb} trim={trim} />
            )
          ) : (
            <View style={{ flex: 1, justifyContent: 'center', padding: 12 }}>
              <VizUnavailableCard />
            </View>
          ),
      }}
    >
      <View style={{ gap: 12 }}>
        {/* ── Gain above zero (the star — its bus is pinned above) ── */}
        <Text style={dstyles.body}>
          The same bus goes down two paths: float and fixed point. Slide the GAIN fader, then tap TRIM and watch what comes out of each path.
        </Text>
        <ReadoutGrid
          help={help}
          helpKey="gain_above_zero"
          items={[
            { k: 'FLOAT BUS', v: `${busDb >= 0 ? '+' : ''}${busDb.toFixed(1)} dBFS` },
            { k: 'FIXED RENDER', v: busDb > 0 ? '0.0 dBFS (clipped)' : `${fixedDb.toFixed(1)} dBFS` },
            { k: 'FLOAT AFTER TRIM', v: `${(busDb - gainDb).toFixed(1)} dBFS — intact` },
            { k: 'FIXED AFTER TRIM', v: busDb > 0 ? `${(fixedDb - gainDb).toFixed(1)} dBFS — still clipped` : `${(fixedDb - gainDb).toFixed(1)} dBFS` },
          ]}
        />
        <Text style={dstyles.caption}>
          Float headroom is real INSIDE the processing path: over-zero peaks are just bigger
          numbers, and TRIM −{gainDb.toFixed(1)} dB brings the wave back untouched. The output
          stage and any fixed-point render still clip at 0 dBFS — trimming AFTER a fixed-point
          clip only makes a quieter clipped wave. None of this restores what the ADC clipped. Float keeps headroom, but it cannot bring back lost information.
        </Text>
        <GoalCheck spec={FLOAT_CHECK} />

        {/* DG-01 (owner 2026-11-15: "build waves 1 thru 3", D62): the page opens on the two fates of
            one bus; the integer/float range and the float anatomy fold under PART 2 (the VALUE key
            still swaps the display to the float picture). */}
        <CollapsibleSection title="PART 2 · INTEGER vs FLOAT, AND HOW A FLOAT NUMBER WORKS" startOpen={false}>
          {/* ── INT vs FLOAT ── */}
          <PanelCard>
            <Text style={dstyles.eyebrow}>INTEGER vs FLOATING POINT</Text>
            <Text style={dstyles.body}>
              Fixed-point formats (16/24/32-bit int) end HARD at full scale — there is simply no
              number above 0 dBFS. Floating point trades some fine precision for an enormous range;
              the whole strip below shows only a small part of that range.
            </Text>
            {viz ? <viz.IntFloatRangeView width={width} /> : <VizUnavailableCard />}
            <Badge text="A conceptual scale in dB; the float bar runs far past both edges (about ±770 dB for 32-bit float)." />
            <Pressable onPress={() => help('float_vs_int')} hitSlop={6} accessibilityRole="button" accessibilityLabel="Integer versus float — guide">
              <Text style={styles.infoGuide}>ⓘ WHY TWO NUMBER SYSTEMS?</Text>
            </Pressable>
          </PanelCard>

          {/* ── Float visualizer ── */}
          <PanelCard>
            <Text style={dstyles.eyebrow}>HOW A FLOAT NUMBER WORKS</Text>
            {viz ? <viz.FloatView width={width} value01={value01} /> : <VizUnavailableCard />}
            <Badge text="Simplified: decimal decades for teaching, not the real IEEE-754 fields (1 sign, 8 exponent and 23 mantissa bits)." />
            <Text style={dstyles.caption}>
              Slide the VALUE fader in the dock through zero and watch the SIGN flip; then move it further from zero. The EXPONENT steps from decade to decade, while the MANTISSA slides smoothly between steps. The exponent is why float can hold both tiny and huge values: it changes the size of the whole scale.
            </Text>
          </PanelCard>
        </CollapsibleSection>

        {/* ── Charter reminders ── */}
        {/* MYTH vs REALITY starts CLOSED (owner 2026-11-21: "Build all 40", collapsed-sections proposal). */}
        <CollapsibleSection title="MYTH vs REALITY" startOpen={false}>
          <MythReality
            myth="Recording in 32-bit float means nothing can ever clip."
            reality="Float gives enormous headroom INSIDE the digital path — after conversion. The mic, the preamp and the ADC's analog input still clip exactly as they always did; a 32-bit float file will faithfully store the already-clipped waveform they hand it. (Dual-converter '32-bit float' recorders reduce input clipping with two ADCs, not with the file format.)"
          />
          <MythReality
            myth="A clipped recording can be fixed by converting the file to floating point."
            reality="Conversion changes the container, not the contents. The flattened peaks carry no information about what the waveform used to be — no format, and no gain move, can restore what was destroyed before or during conversion."
          />
        </CollapsibleSection>
        <LessonRow onPress={() => help()} />
      </View>
    </RackUnit>
  );
}

function HeadroomViz({
  viz,
  width,
  height,
  focused,
  gainDb,
  trim,
}: {
  viz: VizChainModule;
  width: number;
  height?: number;
  focused: boolean;
  gainDb: number;
  trim: boolean;
}) {
  const phase = viz.usePhaseClock(focused, 0.2);
  return <viz.FloatHeadroomView phase={phase} width={width} height={height} gainDb={gainDb} trim={trim} />;
}

/** Mirrors vizChain.floatFields() for the slider readout (module stays Skia-free). */
function formatFloatReadout(value01: number): string {
  const signed = (value01 - 0.5) * 2;
  const mag = Math.pow(10, -3 + Math.min(1, Math.abs(signed)) * 3.6);
  const v = (signed < 0 ? -1 : 1) * mag;
  return `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(4)}`;
}

const styles = StyleSheet.create({
  lessonRow: {
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#26262c',
    backgroundColor: '#131316',
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginTop: 4,
  },
  lessonRowText: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 0.9, color: colors.textSecondary },
  infoCard: {
    gap: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,198,77,.35)',
    backgroundColor: '#15130d',
    padding: 10,
  },
  infoHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 },
  infoTitle: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.1, color: colors.amber },
  infoGuide: { fontFamily: fonts.oswaldSemiBold, fontSize: 10.5, letterSpacing: 0.8, color: colors.amber },
  infoIo: { fontFamily: fonts.mono, fontSize: 12, lineHeight: 16, color: colors.textSecondary },
  infoFail: { fontFamily: fonts.barlowMedium, fontSize: 12.5, lineHeight: 17, color: '#ff8d7a' },
  // The pinned display's swapped-in picture (M6 VALUE, M7 ISP): its name on
  // top, the picture centred in the glass's remaining height.
  stageSwap: { backgroundColor: '#0c0c0f', justifyContent: 'center', gap: 6 },
  stageSwapHead: { fontFamily: fonts.oswaldSemiBold, fontSize: 10, letterSpacing: 0.9, color: colors.amber, textAlign: 'center', paddingHorizontal: 8 },
});
