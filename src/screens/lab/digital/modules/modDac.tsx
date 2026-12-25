/**
 * Digital Lab — Module 7 (D-to-A Reconstruction) & Module 8 (Errors & Limits).
 * THE LAB'S HEART: Module 7 kills the staircase myth with the four-layer
 * reconstruction hero; Module 8 is the permanent MYTH vs REALITY charter panel
 * plus the honest jitter model.
 *
 * RACK UNIT (APE_LAB_UX_PROPOSAL 2026-08-23): both modules render the RackUnit
 * frame themselves. Module 7 pins the reconstruction hero (MODE + LAYERS in
 * dock trays — it has no fader, so the lane stays hidden; the ISP explorer and
 * its sliders remain a well station). Module 8 pins the jitter scene with the
 * JITTER lane + RANDOM/PERIODIC tray; the charter panel reads in the well.
 * Honesty badges stay with their displays verbatim; the well carries its own
 * guided-lesson entry row.
 *
 * CHARTER (owner): sample values describe a band-limited signal; the DAC +
 * reconstruction filter produce a CONTINUOUS analog waveform via band-limited
 * interpolation — never connect-the-dots, never stair steps as the final
 * output. The ZOH steps are an INTERMEDIATE model. Oversampling relaxes the
 * analog filter and adds NO new information. Jitter is timing variation, not
 * rounding — and cable/clock audiophile overclaims stay out.
 *
 * NO Skia here — the visuals load solely through skiaGate.requireVizDac();
 * pre-Skia clients get the honest VizUnavailableCard (§1.7).
 */
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { DigitalModuleProps } from '../DigitalModuleScreen';
import {
  Badge,
  MythReality,
  PanelCard,
  ReadoutGrid,
  dstyles,
  type ViewMode,
} from '../bits';
import { VizUnavailableCard } from '../../foundations/bits';
import { GoalCheck } from '../../meter/moduleGoal';
import { CollapsibleSection } from '../../LabShell';
import { LabChip } from '../../LabShell';
import { RackUnit } from '../../rack/RackUnit';
import type { DockParam } from '../../rack/rackTypes';
import { requireVizDac } from '../skiaGate';
import { CLOCKING_CARD, CLOCKING_CHECK } from './clockingCard';
import { colors, fonts } from '../../../../theme/tokens';

/** ⓘ help affordance for panels without a slider (sliders carry their own). */
function HelpLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} hitSlop={8} accessibilityRole="button" accessibilityLabel={`${label} — guided lesson`}>
      <Text style={local.helpLink}>ⓘ {label}</Text>
    </Pressable>
  );
}

function PanelHead({ title, helpLabel, onHelp }: { title: string; helpLabel?: string; onHelp?: () => void }) {
  return (
    <View style={local.headRow}>
      <Text style={dstyles.eyebrow}>{title}</Text>
      {onHelp && helpLabel ? <HelpLink label={helpLabel} onPress={onHelp} /> : null}
    </View>
  );
}

/** Guided-lesson entry row at the bottom of the rack well (rack modules own
 *  their well, so they carry the host's lessonRow themselves). */
function LessonRow({ onPress }: { onPress: () => void }) {
  return (
    <Pressable style={local.lessonRow} onPress={onPress} accessibilityRole="button" accessibilityLabel="Open the guided lesson">
      <Text style={local.lessonRowText}>ⓘ GUIDED LESSON — long-press any control for its own entry</Text>
    </Pressable>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ISP math — EXACT for a pure sine (mirrors IspView's drawing: 16 sample
// instants, samples normalized to a −0.1 dBFS sample peak). Where the samples
// land in phase sets the SAMPLE peak; the sine's amplitude IS the true peak.

const ISP_SAMPLES = 16; // must match IspView's drawn sample count
const ISP_SAMPLE_PEAK_DB = -0.1; // sample-peak normalization target

function ispStats(ratio: number, phaseDeg: number) {
  const phi = (phaseDeg * Math.PI) / 180;
  let maxSin = 0;
  for (let n = 0; n < ISP_SAMPLES; n++) {
    maxSin = Math.max(maxSin, Math.abs(Math.sin(2 * Math.PI * ratio * n + phi)));
  }
  // Samples scaled so the biggest one reads ISP_SAMPLE_PEAK_DB; the sine's
  // amplitude (the true peak) is then target/maxSin of full scale.
  const truePeakDb = ISP_SAMPLE_PEAK_DB - 20 * Math.log10(Math.max(1e-6, maxSin));
  return {
    samplePeakDb: ISP_SAMPLE_PEAK_DB,
    truePeakDb,
    missDb: truePeakDb - ISP_SAMPLE_PEAK_DB,
    clipRisk: truePeakDb > 0,
  };
}

// ═════════════════════════════════════════════════════════════════════════════
// MODULE 7 — D-TO-A RECONSTRUCTION

type LayerKey = 'samples' | 'zoh' | 'recon' | 'original';
const LAYER_CHIPS: { key: LayerKey; label: string }[] = [
  { key: 'samples', label: 'SAMPLES' },
  // DG-02 (owner 2026-11-15, D62): ZOH spelled out as what it draws; the ⓘ entry keeps the term.
  { key: 'zoh', label: 'HELD STEPS' },
  { key: 'recon', label: 'RECONSTRUCTED' },
  { key: 'original', label: 'ORIGINAL' },
];

const OS_CHOICES: (1 | 2 | 4 | 8)[] = [1, 2, 4, 8];
const IMAGES_BADGE = 'Mirror images from the math, not a measurement. The frequency axis is squeezed (√f).';

export function DacModule({ width, focused, help }: DigitalModuleProps) {
  const viz = useState(() => requireVizDac())[0];
  const [mode, setMode] = useState<ViewMode>('standard');
  const [layers, setLayers] = useState<Record<LayerKey, boolean>>({
    samples: true,
    zoh: true,
    recon: true,
    original: true,
  });
  const [os, setOs] = useState<1 | 2 | 4 | 8>(1);
  const [ratio01, setRatio01] = useState(0.55);
  const [phase01, setPhase01] = useState(0.35);
  // Which picture the PINNED display shows (emulator pass 2026-10-14): ISP
  // FREQ and PHASE drove only the INTER-SAMPLE PEAK EXPLORER down the well,
  // so riding them changed nothing on the glass. The glass now shows the
  // picture of the control last moved — ISP FREQ / PHASE → the ISP view;
  // MODE / LAYERS → the reconstruction hero; OS RATE → the spectral images.
  const [stageView, setStageView] = useState<'recon' | 'isp' | 'images'>('recon');

  const ratio = 0.4 + ratio01 * 0.09; // 0.40..0.49 · fs
  const phaseDeg = phase01 * 180;
  const isp = useMemo(() => ispStats(ratio, phaseDeg), [ratio, phaseDeg]);
  const vw = width - 26; // PanelCard padding + border

  const toggleLayer = (k: LayerKey) => {
    setLayers((s) => ({ ...s, [k]: !s[k] }));
    setStageView('recon');
  };
  const showZoh = layers.zoh && mode !== 'simple'; // SIMPLIFIED hides the intermediate
  const layerCount =
    (layers.samples ? 1 : 0) + (showZoh ? 1 : 0) + (layers.recon ? 1 : 0) + (layers.original ? 1 : 0);

  const params: DockParam[] = [
    {
      kind: 'options',
      id: 'mode',
      label: 'MODE',
      valueLabel: mode === 'simple' ? 'SIMPLE' : mode === 'xray' ? 'X-RAY' : 'STANDARD',
      options: [
        { id: 'simple', label: 'SIMPLIFIED', blurb: 'The sample points, the smooth rebuilt wave and the original — the held steps are hidden.' },
        { id: 'standard', label: 'STANDARD', blurb: 'Adds the HELD STEPS (ZOH) — the held voltage inside the converter, before the filter smooths it into the output.' },
        { id: 'xray', label: 'X-RAY', blurb: 'Adds the DAC CLOCK ticks (one per sample) and the RECON LPF inset — the filter that smooths the steps into the output wave.' },
      ],
      selectedId: mode,
      onSelect: (id) => {
        setMode(id as ViewMode);
        setStageView('recon');
      },
      sticky: true, // A/B the views while the hero reacts
      helpKey: 'reconstruction',
    },
    {
      kind: 'group',
      id: 'layers',
      label: 'LAYERS',
      valueLabel: `${layerCount}/4`,
      helpKey: 'reconstruction',
      render: () => (
        <View style={dstyles.chipRow}>
          {LAYER_CHIPS.map((c) =>
            c.key === 'zoh' && mode === 'simple' ? null : (
              <LabChip
                key={c.key}
                label={c.label}
                selected={c.key === 'zoh' ? showZoh : layers[c.key]}
                onPress={() => toggleLayer(c.key)}
                onLongPress={c.key === 'zoh' ? () => help('zoh') : () => help('reconstruction')}
              />
            ),
          )}
        </View>
      ),
    },
    // The well panels' controls (owner rule 2026-10-10: every lab control
    // lives in the bottom dock). Their pictures stay in the well — SPECTRAL
    // IMAGES & OVERSAMPLING and the INTER-SAMPLE PEAK EXPLORER — and also swap
    // onto the pinned display when these keys are used.
    {
      kind: 'options',
      id: 'os',
      // 'OS RATE' — "OVERSAMP" lost a letter to the tray glyph on a 390 phone. DG-02 (owner 2026-11-15,
      // D62): spelled out; a two-word key now wraps to two lines at 9 pt (SH-27), never cut.
      label: 'OVERSAMPLE RATE',
      valueLabel: `${os}×`,
      valueA11y: `oversampling ${os} times`,
      options: OS_CHOICES.map((c) => ({ id: String(c), label: `${c}× — output at ${c * 48} kHz`, blurb: c === 1 ? 'No oversampling: the first image sits just above the audio band.' : `The first image moves up to around ${c * 48} kHz, so the analog filter can be gentler.` })),
      selectedId: String(os),
      onSelect: (id) => {
        setOs(Number(id) as 1 | 2 | 4 | 8);
        setStageView('images');
      },
      sticky: true,
      helpKey: 'oversampling',
    },
    {
      kind: 'fader',
      id: 'ispf',
      // DG-02: the test tone's frequency (was ISP FREQ, a code); the lane still says inter-sample peak.
      label: 'TONE FREQ',
      value: ratio01,
      onChange: (v) => {
        setRatio01(v);
        setStageView('isp');
      },
      format: () => `inter-sample peak · ${(ratio * 48).toFixed(1)} kHz (${ratio.toFixed(3)} × RATE)`,
      formatShort: () => `${(ratio * 48).toFixed(1)}k`,
      helpKey: 'isp',
    },
    {
      kind: 'fader',
      id: 'isph',
      label: 'PHASE',
      value: phase01,
      onChange: (v) => {
        setPhase01(v);
        setStageView('isp');
      },
      format: () => `inter-sample peak · sample phase ${phaseDeg.toFixed(0)}°`,
      formatShort: () => `${phaseDeg.toFixed(0)}°`,
      helpKey: 'isp',
    },
  ];

  return (
    <RackUnit
      initialParam="mode"
      params={params}
      onHelp={help}
      stage={{
        fullScreen: true, // the rack's FULL SCREEN, dock inside it; the scene zooms with the step (D35, 2026-09-30)
        size: 'L', // the four-layer hero IS the module
        // S3's plain model note (phase 3, owner decision 3), not an all-caps badge.
        modelNote:
          stageView === 'isp'
            ? 'Exact sine math: 16 samples, the highest at −0.1 dBFS. The smooth curve is what the DAC outputs.'
            : stageView === 'images'
              ? IMAGES_BADGE
              : 'A slowed model; the held steps (ZOH) are a stage inside the converter, not the output.',
        onGuide: () => help(stageView === 'isp' ? 'isp' : stageView === 'images' ? 'oversampling' : 'reconstruction'),
        bezel:
          stageView === 'isp'
            ? [
                { k: 'SAMPLE PK', v: `${isp.samplePeakDb.toFixed(2)} dBFS`, helpKey: 'isp' },
                {
                  k: 'TRUE PK',
                  v: `${isp.truePeakDb >= 0 ? '+' : ''}${isp.truePeakDb.toFixed(2)} dBTP`,
                  tint: isp.clipRisk ? colors.red : undefined,
                  helpKey: 'isp',
                },
                { k: 'MISSED', v: `${isp.missDb.toFixed(2)} dB`, helpKey: 'isp', caption: 'meter misses' },
              ]
            : stageView === 'images'
              ? [
                  { k: 'OUTPUT', v: `${os} × 48 kHz`, helpKey: 'oversampling' },
                  { k: '1ST IMAGE', v: `${os * 48} kHz`, helpKey: 'oversampling' },
                  { k: 'FILTER', v: `20→${os * 48 - 20} kHz`, helpKey: 'oversampling' },
                ]
              : [
                  // RATE, never FS: FS means FULL SCALE in this lab (beginner audit 2026-11-14).
                  { k: 'RATE', v: '48 kHz', helpKey: 'reconstruction' },
                  { k: 'MODE', v: mode === 'simple' ? 'SIMPLE' : mode === 'xray' ? 'X-RAY' : 'STANDARD', helpKey: 'reconstruction' },
                  { k: 'LAYERS', v: `${layerCount}/4`, helpKey: 'reconstruction', caption: 'shown' },
                ],
        render: (w, h) =>
          viz && stageView === 'isp' ? (
            <View style={[local.stageSwap, { width: w, height: h }]}>
              <Text style={local.stageSwapHead}>INTER-SAMPLE PEAKS · pick MODE or LAYERS to see the reconstruction again</Text>
              <viz.IspView width={w} height={Math.max(120, h - 36)} running={focused} ratio={ratio} phaseDeg={phaseDeg} />
            </View>
          ) : viz && stageView === 'images' ? (
            <View style={[local.stageSwap, { width: w, height: h }]}>
              <Text style={local.stageSwapHead}>IMAGES · MODE or LAYERS returns you to the reconstruction</Text>
              <viz.ImagesView width={w} height={Math.max(120, h - 18)} os={os} />
            </View>
          ) : viz ? (
            <viz.ReconstructionView
              width={w}
              height={h}
              running={focused}
              showSamples={layers.samples}
              showZoh={showZoh}
              showRecon={layers.recon}
              showOriginal={layers.original}
              xray={mode === 'xray'}
            />
          ) : (
            <View style={{ flex: 1, justifyContent: 'center', padding: 12 }}>
              <VizUnavailableCard />
            </View>
          ),
      }}
    >
      <View style={{ gap: 12 }}>
        {/* ── The hero's reading ─────────────────────────────────────────── */}
        <Text style={dstyles.body}>
          The stored sample values describe exactly one band-limited signal. The DAC plus its
          reconstruction filter OUTPUT that signal — a continuous analog waveform, made by band-limited interpolation. It is not straight lines between dots, and it is not stair steps. Toggle the LAYERS and watch the reconstructed curve pass through every sample, cut smoothly across the steps and lie exactly on the original.
        </Text>
        <Text style={dstyles.caption}>
          The dim steps are the zero-order hold — a real intermediate voltage inside the converter,
          and a useful model. The final analog output is the bright continuous curve: below Nyquist
          it overlays the original signal exactly. That exact match is the main point of this module.
        </Text>

        {/* ── The DAC chain ────────────────────────────────────────────────── */}
        <PanelCard>
          <PanelHead title="THE D-TO-A CHAIN" helpLabel="zoh" onHelp={() => help('zoh')} />
          {viz ? <viz.DacChainStrip width={vw} running={focused} /> : <VizUnavailableCard />}
          <Text style={dstyles.caption}>
            PCM data is clocked into the DAC element, which holds each value and makes a stepped voltage. Then the reconstruction filter turns the steps into the smooth analog waveform. In this classic model, the smoothing happens at the filter block; an oversampling DAC
            does most of the smoothing earlier, in a digital filter.
          </Text>
        </PanelCard>

        <GoalCheck
          spec={{
            question: 'The reconstruction filter’s output — the waveform on the DAC’s analog connector — looks like:',
            options: [
              'Stair steps matching the held sample values',
              'Straight lines connecting the sample dots',
              'One smooth, band-limited curve through the sample values',
            ],
            correctIdx: 2,
            why: {
              0: 'Stair steps are the HELD STEPS layer, the held values. Turn it off and compare.',
              1: 'Straight lines would add corners full of high frequencies the filter removes.',
            },
            reveal:
              'The samples describe exactly one band-limited signal, and the DAC + reconstruction filter produce it — a continuous analog waveform via band-limited interpolation. The steps are only a stage inside the converter, and the dots are never joined with straight lines.',
            wrongHint: 'Look at the main display: the bright output curve has no flat steps, and no straight lines between the dots.',
          }}
        />
        {/* Two lessons on one page (phase 3, owner decision 5): reconstruction first; images, oversampling and inter-sample peaks folded here. The OVERSAMPLE RATE, TONE FREQ and PHASE dock keys still drive the display. */}
        <CollapsibleSection title="PART 2 · OVERSAMPLING AND INTER-SAMPLE PEAKS" startOpen={false}>
          <PanelCard>
            <PanelHead title="SPECTRAL IMAGES & OVERSAMPLING" helpLabel="spectral images" onHelp={() => help('spectral_images')} />
            <Text style={dstyles.body}>
              Sampling makes mirror copies (images) of the audio spectrum around every multiple of the
              sample rate. The reconstruction filter's job is to remove those images. Oversample, and the images move much higher, so the analog filter can use a gentle slope instead of a very steep one.
              Pick an oversampling rate with OVERSAMPLE RATE in the dock.
            </Text>
            {/* The oversampling choice is the OVERSAMP dock key now. */}
            {viz ? <viz.ImagesView width={vw} os={os} /> : <VizUnavailableCard />}
            <ReadoutGrid
              help={help}
              helpKey="oversampling"
              items={[
                { k: 'OUTPUT RATE', v: `${os} × 48 kHz` },
                { k: 'FIRST IMAGE AT', v: `${os * 48} kHz` },
                { k: 'FILTER TRANSITION', v: `20 → ${os * 48 - 20} kHz` },
              ]}
            />
            <Badge text={IMAGES_BADGE} />
            <Text style={dstyles.caption}>
              Oversampling makes the analog filter easier to build. It adds no new information. The original samples already described the audio band fully.
            </Text>
          </PanelCard>

          <PanelCard>
            <PanelHead title="INTER-SAMPLE PEAK EXPLORER" helpLabel="inter-sample peaks" onHelp={() => help('isp')} />
            <Text style={dstyles.body}>
              This is a sine just below Nyquist, with its highest sample set to −0.1 dBFS. No stored value is over 0 dBFS, so a sample-peak meter shows no problem. But the continuous waveform the DAC must reconstruct can rise ABOVE 0 dBFS between the samples. Ride PHASE in the dock and watch the true peak swing while the
              samples never move past the line.
            </Text>
            {/* FREQUENCY and SAMPLE PHASE are the TONE FREQ and PHASE dock keys now. */}
            {viz ? <viz.IspView width={vw} running={focused} ratio={ratio} phaseDeg={phaseDeg} /> : <VizUnavailableCard />}
            <ReadoutGrid
              help={help}
              helpKey="isp"
              items={[
                { k: 'SAMPLE PEAK', v: `${isp.samplePeakDb.toFixed(2)} dBFS` },
                { k: 'TRUE PEAK', v: `${isp.truePeakDb >= 0 ? '+' : ''}${isp.truePeakDb.toFixed(2)} dBTP` },
                { k: 'METER MISSES', v: `${isp.missDb.toFixed(2)} dB` },
              ]}
            />
            <View style={[local.riskRow, isp.clipRisk ? local.riskOn : local.riskOff]}>
              <Text style={[local.riskText, { color: isp.clipRisk ? colors.red : colors.greenBright }]}>
                {isp.clipRisk
                  ? '⚠ CLIP RISK — reconstruction exceeds 0 dBFS: the DAC or a downstream encoder can overload'
                  : '✓ NO OVERSHOOT — at this phase a sample lands close enough to the crest'}
              </Text>
            </View>
            <Text style={dstyles.caption}>
              Exact math for a pure sine: the sine's amplitude is the TRUE peak, and PHASE sets how close the samples come to it. This gap is why sample-peak meters miss what true-peak
              meters catch — true-peak metering oversamples to estimate the reconstructed waveform.
            </Text>
          </PanelCard>

          <GoalCheck
            spec={{
              question: 'Every sample in a file sits below 0 dBFS. Can the DAC’s analog output still overload?',
              options: [
                'No — the samples are the signal, so below 0 dBFS is always safe',
                'Yes — the reconstructed waveform between samples can rise above 0 dBFS',
                'Only if the file is floating point',
              ],
              correctIdx: 1,
              why: {
                0: 'The DAC draws a curve through the samples; between them it can swing higher.',
                2: 'Float or fixed, the curve between samples is the same. Look at the INTER-SAMPLE PEAKS view.',
              },
              reveal:
                'Yes. With content near Nyquist, every sample can sit below full scale while the reconstructed waveform rises above full scale between the samples. Those overshoots are called inter-sample peaks. That is why true-peak (oversampled) meters exist.',
              wrongHint: 'In the explorer above, every sample is below the 0 dBFS line, but the reconstructed wave glows red where it goes over.',
            }}
          />
        </CollapsibleSection>
        <LessonRow onPress={() => help()} />
      </View>
    </RackUnit>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// MODULE 8 — ERRORS & LIMITS

/** The owner's charter panel — all eight, permanent. */
const MYTHS: { myth: string; reality: string }[] = [
  {
    myth: 'Digital audio is stair steps — the output is a jagged staircase.',
    reality:
      'Sample values describe a band-limited signal; the DAC + reconstruction filter output a CONTINUOUS analog waveform via band-limited interpolation. The stepped voltage is an intermediate stage inside the converter — never the final output.',
  },
  {
    myth: 'The DAC connects the dots with straight lines, so more samples = smoother curves.',
    reality:
      'Reconstruction is not connect-the-dots. Below Nyquist the samples already describe the waveform exactly — one band-limited curve passes through them, and the filter produces that curve. Higher sample rates buy BANDWIDTH, not smoothness.',
  },
  {
    myth: 'Higher bit depth improves high-frequency response.',
    reality:
      'Bit depth sets amplitude resolution — noise floor and theoretical SNR (≈ 6.02·N + 1.76 dB, undithered). Frequency response is set by sample rate. Time and amplitude are separate axes with separate settings.',
  },
  {
    myth: 'Higher sample rate gives more volume levels.',
    reality:
      'Sample rate sets the audio bandwidth available (up to Nyquist) — it adds nothing to amplitude resolution. Loudness steps are bit depth’s job: N bits = 2ᴺ levels.',
  },
  {
    myth: 'A 24-bit recording always has 144 dB of dynamic range.',
    reality:
      // ── THE +1.76 IS NOT ROUNDING (2026-09-18, teaching pass · MINOR 2) ────
      // This said "the 144 dB figure is the 6 dB/bit rounding", which is
      // arithmetically wrong — 6.02 × 24 = 144.5, so rounding 6.02 to 6 costs
      // half a decibel, not two. The 2 dB is the +1.76 term: the full-scale
      // SINE correction (10·log10(3/2)), a distinct physical quantity.
      //
      // It also contradicted the app's own Digital Advanced calculator, which
      // names this exact conflation as a mistake (digitalAdv.ts:529), and
      // modQuant.tsx:122, which states it correctly. On a panel introduced
      // with "if one line of this lab survives in your memory, make it one of
      // these", the app was teaching two different things in three places.
      '144 dB is 6 × 24 — the 6 dB-per-bit rule of thumb, and it describes DYNAMIC RANGE. You may also see a figure of about 146 dB. That is 6.02·24 + 1.76: the theoretical SNR for an UNDITHERED full-scale sine (quantization noise only), where the +1.76 dB comes from comparing the sine’s power with the power of the rounding noise. TPDF dither adds about 4.8 dB of noise, so the dithered ideal is about 141 dB. Analog noise, converter linearity and clocking set the real usable range (often given as ENOB, the effective number of bits) well below theory — even excellent converters manage roughly 120 dB.',
  },
  {
    myth: 'Record as hot as possible, right up to 0 dBFS, for maximum resolution.',
    reality:
      'Modern converters’ noise floors sit far below the noise of the mic and the room. Peaks around −18 to −10 dBFS keep full quality with safe headroom — while a clipped peak is destroyed forever.',
  },
  {
    myth: 'Convert a clipped recording to 32-bit float and the clipping can be restored.',
    reality:
      'Float cannot restore information destroyed before or during conversion. Its huge range protects processing AFTER the ADC — the flattened peaks stay flattened.',
  },
  {
    myth: 'Higher sample rates always sound audibly better.',
    reality:
      'Once the rate covers hearing plus filter margin, extra rate adds bandwidth you cannot hear. In careful comparisons at matched levels, listeners usually cannot tell the difference. Higher rates have real engineering uses, but automatically sounding better is not one of them.',
  },
];

export function ErrorsModule({ width: _width, focused, help }: DigitalModuleProps) {
  const viz = useState(() => requireVizDac())[0];
  const [jitAmt, setJitAmt] = useState(0.6);
  const [jitMode, setJitMode] = useState<'random' | 'periodic'>('random');
  const peakDevNs = jitAmt * 8; // the honest number behind the ×1000 drawing

  const params: DockParam[] = [
    {
      // ONE key (owner 2026-08-30): MODE chose WHICH KIND of jitter and JITTER
      // set how much of it — the mode is a property of this fader, not a
      // separate control, so it rides the same key as its chooser.
      kind: 'fader',
      id: 'jitter',
      label: 'JITTER',
      value: jitAmt,
      onChange: setJitAmt,
      format: () => `±${peakDevNs.toFixed(1)} ns · ${jitMode === 'random' ? 'RANDOM' : 'PERIODIC'}`,
      formatShort: () => `±${peakDevNs.toFixed(1)}ns`,
      chooser: {
        title: 'JITTER MODE',
        selectedId: jitMode,
        onSelect: (id) => setJitMode(id as 'random' | 'periodic'),
        sticky: true, // A/B the two error characters while the glass reacts
        options: [
          { id: 'random', label: 'RANDOM', blurb: 'Clock ticks land early or late at random — the error smears into a faint noise floor.' },
          { id: 'periodic', label: 'PERIODIC', blurb: 'The clock wobbles in a PATTERN — the error becomes sideband TONES around the signal. Far more audible than random.' },
        ],
      },
      helpKey: 'jitter',
    },
  ];

  return (
    <RackUnit
      initialParam="jitter"
      params={params}
      onHelp={help}
      stage={{
        fullScreen: true, // the rack's FULL SCREEN, dock inside it; the scene zooms with the step (D35, 2026-09-30)
        size: 'M', // the jitter scene operates; the charter reads below
        // S3's plain model note (phase 3, owner decision 3), not an all-caps badge.
        modelNote: 'A model: timing errors are drawn 1000 times larger so you can see them.',
        onGuide: () => help('jitter'),
        bezel: [
          // Unit on its own line so INTERVAL keeps its key at 390 (beginner audit 2026-11-14).
          { k: 'INTERVAL', v: '20.83', sub: 'µs @48k', vA11y: '20.83 µs at 48 kHz', helpKey: 'jitter' },
          { k: 'PEAK DEV', v: `±${peakDevNs.toFixed(1)} ns`, helpKey: 'jitter', caption: 'timing wobble' },
          { k: 'MODE', v: jitMode.toUpperCase(), helpKey: 'jitter' },
        ],
        render: (w, h) =>
          viz ? (
            <viz.JitterView width={w} height={h} running={focused} amount={jitAmt} mode={jitMode} />
          ) : (
            <View style={{ flex: 1, justifyContent: 'center', padding: 12 }}>
              <VizUnavailableCard />
            </View>
          ),
      }}
    >
      <View style={{ gap: 12 }}>
        {/* ── Clock & jitter — the pinned scene's reading ──────────────────── */}
        <Text style={dstyles.body}>
          Jitter means the samples are taken slightly early or late. It is not the rounding of values. Measure the
          right voltage at the wrong moment and you store a wrong value; the error grows with how
          fast the signal is changing at that instant.
        </Text>
        <ReadoutGrid
          help={help}
          helpKey="jitter"
          items={[
            { k: 'MATTERS AT', v: 'ADC / DAC conversion' },
            { k: 'REDUCED BY', v: 'buffered · reclocked playback' },
          ]}
        />
        <Text style={dstyles.caption}>
          The red lines on the wave (the whiskers) show the value error: error ≈ slope × timing error — biggest where the
          waveform is steepest, zero where it is flat. Jitter matters where a clock times an actual
          conversion; file transfers and buffered, reclocked playback carry the same numbers
          regardless of the cable. Keep that in mind when someone claims a clock or a cable will transform your playback sound.
        </Text>

        {/* Two lessons on one page (phase 3, owner decision 5): jitter first; the myth charter, the data-rate math and the four review checks folded here; clocking folds after it (DG-01). */}
        <CollapsibleSection title="PART 2 · MYTHS, DATA RATE AND THE LAB REVIEW" startOpen={false}>
          <PanelCard>
            <PanelHead title="MODULE 8 · MYTH vs REALITY" helpLabel="myths" onHelp={() => help('myths')} />
            <Text style={dstyles.body}>
              Here are the classic digital-audio myths, each next to what is true. If one line of this lab stays in your memory, make it one of the REALITY lines.
            </Text>
            {MYTHS.map((m) => (
              <MythReality key={m.myth} myth={m.myth} reality={m.reality} />
            ))}
          </PanelCard>

          <PanelCard>
            <PanelHead title="DATA RATE — THE MENTAL MATH" helpLabel="data rate" onHelp={() => help('data_rate')} />
            <ReadoutGrid
              help={help}
              helpKey="data_rate"
              items={[
                { k: 'FORMAT', v: '48k × 24-bit × 2ch' },
                { k: 'BIT RATE', v: '2.304 Mbit/s' },
                { k: 'STORAGE', v: '≈ 17.3 MB/min' },
              ]}
            />
            <Text style={dstyles.caption}>
              Rate = sample rate × bit depth × channels. Do it once in your head and you can sanity-check
              any session. The full calculator (with storage planning) lives in the Audio Calculator Laboratory.
            </Text>
          </PanelCard>

          <GoalCheck
            spec={{
              question: 'Which signal chain is in the correct order?',
              options: [
                'mic → ADC → preamp → anti-aliasing → DSP → reconstruction → DAC → amp → speaker',
                'mic → preamp → anti-aliasing → ADC → DSP → DAC → reconstruction → amp → speaker',
                'mic → preamp → ADC → anti-aliasing → DSP → DAC → amp → reconstruction → speaker',
              ],
              correctIdx: 1,
              why: {
                0: 'The preamp has to raise the mic level before conversion. Check where the ADC sits.',
                2: 'The anti-aliasing filter has to act BEFORE sampling, and reconstruction right after the DAC.',
              },
              reveal:
                'Analog gain and the anti-aliasing filter must come BEFORE the ADC (nothing above Nyquist may reach the sampler), and the reconstruction filter comes right AFTER the DAC — before amplification.',
              wrongHint: 'In the classic model drawn here, two anchors: anti-aliasing comes right before the ADC; reconstruction comes right after the DAC.',
            }}
          />
          <GoalCheck
            spec={{
              question: 'A recorded waveform shows peaks sliced flat at a constant ceiling. What did the damage?',
              options: [
                'The reconstruction filter smoothing too hard',
                'Jitter on the DAC clock',
                'Clipping at or before the ADC: driven past full scale',
              ],
              correctIdx: 2,
              why: {
                0: 'Reconstruction rounds and smooths. It does not slice peaks flat.',
                1: 'Jitter makes tiny timing errors, not a flat ceiling on every peak.',
              },
              reveal:
                'Flat-topped peaks are clipping: the signal hit a hard ceiling, most often the converter’s full scale. The information above the ceiling was never stored — no later stage can bring it back.',
              wrongHint: 'The reconstruction filter changes smoothness, and the clock changes timing. Neither one cuts peaks off flat.',
            }}
          />
          <GoalCheck
            spec={{
              // Different numbers from Module 2's fold check on purpose (learning
              // pass 2026-08-31): the same 48k/30k pair in both modules meant the
              // second sighting tested recognition of an answer, not retrieval of
              // the formula.
              question: 'The sample rate (fs) is 44.1 kHz, and there is no anti-aliasing filter. A 26 kHz tone reaches the sampler. What frequency lands in the file?',
              options: ['26 kHz', '22.05 kHz', '18.1 kHz', 'Nothing — it disappears'],
              correctIdx: 2,
              why: {
                0: '26 kHz is above Nyquist for 44.1 kHz, so it cannot be stored as itself.',
                1: '22.05 kHz is Nyquist itself, the limit, not where 26 kHz lands.',
                3: 'Without a filter, nothing removes it: it folds to another frequency.',
              },
              reveal:
                'Above Nyquist (22.05 kHz) the tone folds: alias = |26 − 44.1| = 18.1 kHz. The samples fit an 18.1 kHz sine exactly, and it lands in-band — permanently. That is why the anti-aliasing filter sits BEFORE the sampler.',
              wrongHint: 'The alias is the distance from the tone to the nearest multiple of the sample rate.',
            }}
          />
          <GoalCheck
            spec={{
              question: 'You archive long spoken-word interviews and, separately, multitrack music masters. Which pair of formats makes sense?',
              options: [
                'Everything at 192 kHz / 32-bit float — higher is always better',
                'Spoken word 48 kHz / 24-bit mono; music masters 96 kHz / 24-bit',
                'Spoken word 192 kHz for sibilance; music 44.1 kHz / 16-bit to save space',
              ],
              correctIdx: 1,
              why: {
                0: 'Higher settings take more space, and you would hear no benefit on a voice.',
                2: 'Speech does not need 192 kHz, and 16-bit leaves masters little headroom to work with.',
              },
              reveal:
                'Match the format to the content: speech stays clear with far less bandwidth than music, but it still needs headroom. For speech, 48 kHz / 24-bit mono is generous, and the files stay manageable over hours of recording. Music masters may justify 96 kHz for processing margin. Using the highest setting for everything just takes more storage, with no difference you can hear.',
              wrongHint: 'Recall the data-rate math above — every doubling of the sample rate doubles the storage for the same recording time.',
            }}
          />
        </CollapsibleSection>
        {/* DG-01 (owner 2026-11-15: "build waves 1 thru 3", D62; audit G2 M8 suggestion 1): the myth
            summary comes before the cable and clock detail, which folds last, for when you wire real gear. */}
        <CollapsibleSection title="PART 3 · CLOCKING, FOR WHEN YOU WIRE REAL GEAR" startOpen={false}>
          {/* ── Clocking — one master, the rest follow (owner go 2026-10-21) ── */}
          <PanelCard>
            <PanelHead title={CLOCKING_CARD.title} helpLabel="clocking" onHelp={() => help(CLOCKING_CARD.helpKey)} />
            <Text style={dstyles.body}>{CLOCKING_CARD.intro}</Text>
            {CLOCKING_CARD.ways.map((w) => (
              <View key={w.label} style={local.clockWay}>
                <Text style={dstyles.readout}>{w.label}</Text>
                <Text style={dstyles.body}>{w.text}</Text>
              </View>
            ))}
            <View style={local.clockWay}>
              <Text style={dstyles.readout}>{CLOCKING_CARD.wrongLabel}</Text>
              <Text style={dstyles.body}>{CLOCKING_CARD.wrong}</Text>
            </View>
          </PanelCard>

          <GoalCheck spec={CLOCKING_CHECK} />
        </CollapsibleSection>
        <LessonRow onPress={() => help()} />
      </View>
    </RackUnit>
  );
}

const local = StyleSheet.create({
  headRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 },
  helpLink: { fontFamily: fonts.barlowMedium, fontSize: 12.5, color: colors.amber },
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
  clockWay: { gap: 2 },
  riskRow: { borderRadius: 8, borderWidth: 1, paddingVertical: 8, paddingHorizontal: 10 },
  riskOn: { borderColor: 'rgba(255,75,58,.55)', backgroundColor: '#170f0e' },
  riskOff: { borderColor: 'rgba(55,224,95,.45)', backgroundColor: '#0e130f' },
  riskText: { fontFamily: fonts.barlowMedium, fontSize: 13, lineHeight: 18 },
  // The pinned display's swapped-in ISP or images picture: its name on top, the
  // picture in the glass's remaining height.
  stageSwap: { backgroundColor: '#0c0c0f', justifyContent: 'center', gap: 4 },
  stageSwapHead: { fontFamily: fonts.oswaldSemiBold, fontSize: 10, letterSpacing: 0.9, color: colors.amber, textAlign: 'center', paddingHorizontal: 8 },
});
