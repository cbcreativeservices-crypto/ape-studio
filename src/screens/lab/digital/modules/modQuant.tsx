/**
 * digital/modQuant — Module 3 (Quantization & Bit Depth + Dither) and
 * Module 4 (Binary Sample Values) of the Digital Audio Sampling & Conversion
 * Lab.
 *
 * RACK UNIT (APE_LAB_UX_PROPOSAL 2026-08-23): both modules render the RackUnit
 * frame themselves — the hero viz pins on the stage with its honesty badge
 * verbatim, readouts print on the bezel, the teaching fader rides the dock
 * lane, and prose/tables/secondary panels/checks scroll in the well (which
 * carries its own guided-lesson entry row).
 *
 * NO Skia here — the visuals load only via skiaGate.requireVizQuant();
 * pre-Skia clients get the honest VizUnavailableCard while every readout,
 * table, bit switch and check question still works.
 *
 * CHARTER (anti-misconception, owner spec):
 *  • Bit depth = AMPLITUDE resolution and dynamic range — never frequency
 *    response.
 *  • Dither "linearizes quantization and preserves low-level behavior at the
 *    cost of a controlled noise increase" — never "adds resolution"
 *    unqualified.
 *  • A nominal 24-bit converter does NOT deliver 144 dB usable (ENOB block).
 */
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../../../../theme/tokens';
import type { DigitalModuleProps } from '../DigitalModuleScreen';
import { Badge, MythReality, PanelCard, ReadoutGrid, dstyles } from '../bits';
import { VizUnavailableCard, type CheckSpec } from '../../foundations/bits';
import { GoalCheck } from '../../meter/moduleGoal';
import { CollapsibleSection } from '../../LabShell';
import { RackUnit } from '../../rack/RackUnit';
import type { DockParam } from '../../rack/rackTypes';
import { requireVizQuant } from '../skiaGate';
import type { DitherMode } from '../vizQuant';
import { quantErrorRmsDb, quantLevelCount, quantLevelsUsed, type QuantGridMode } from '../quantMath';

// ─────────────────────────────────────────────────────────────────────────────
// Shared pure math/format helpers (no Skia — safe on every client)

/** Group digits with thousands separators (no Intl dependency on Hermes). */
function fmtGroup(n: number): string {
  const sign = n < 0 ? '−' : '';
  return sign + Math.abs(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

// The quantizer, the level count and the error RMS come from quantMath — the
// very numbers the picture draws (owner 2026-11-22: "adjusting level and bits
// looks the same"), so a readout can never disagree with the glass.

function fmtDb(db: number, digits = 1): string {
  return Number.isFinite(db) ? `${db.toFixed(digits)} dBFS` : '−∞ dBFS';
}

/** 16-digit binary of a signed 16-bit value, grouped in fours. */
function fmtBin16(v: number): string {
  const u = v & 0xffff;
  const b = u.toString(2).padStart(16, '0');
  return `${b.slice(0, 4)} ${b.slice(4, 8)} ${b.slice(8, 12)} ${b.slice(12, 16)}`;
}

function fmtHex16(v: number): string {
  return `0x${(v & 0xffff).toString(16).toUpperCase().padStart(4, '0')}`;
}

/** dBFS of a signed 16-bit sample (0 → −∞). */
function sampleDb(v: number): number {
  return v === 0 ? Number.NEGATIVE_INFINITY : 20 * Math.log10(Math.abs(v) / 32768);
}

/** Section eyebrow with an ⓘ that opens the guided-lesson popup. */
function SectionHead({ title, onHelp }: { title: string; onHelp: () => void }) {
  return (
    <View style={styles.headRow}>
      <Text style={dstyles.eyebrow}>{title}</Text>
      <Pressable onPress={onHelp} hitSlop={8} accessibilityRole="button" accessibilityLabel={`${title} — guided lesson`}>
        <Text style={styles.info}>ⓘ</Text>
      </Pressable>
    </View>
  );
}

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
// MODULE 3 — QUANTIZATION & BIT DEPTH

const BIT_CHOICES = [1, 2, 3, 4, 6, 8, 12, 16, 24];
/** Tray blurbs: each depth's real-world identity (owner 2026-08-28). */
const BIT_BLURBS: Record<number, string> = {
  1: 'Two levels: on or off — the coarsest quantization possible. With LEVEL above about −6 dB the sine becomes a blocky on/off wave; below that it is a flat line.',
  2: 'Four levels — the staircase is unmissable, and the error can be as loud as the signal.',
  3: 'Eight levels — still very coarse: the rounding error adds a gritty edge to the tone.',
  4: 'Sixteen levels — used in early video games. Their crunchy sound IS quantization error.',
  6: 'Sixty-four levels — recognizable audio with obvious hiss and crunch under it.',
  8: 'Two hundred fifty-six levels — old samplers and telephone-grade audio. ~48 dB between signal and error (6 dB/bit rule of thumb).',
  12: 'Four thousand levels — clean until the sound gets quiet; some early digital drum machines used 12 bits.',
  16: 'Sixty-five thousand levels — the CD standard: ~96 dB of range (6 dB/bit rule of thumb), error below audibility in normal listening.',
  24: 'Sixteen million levels — the studio standard: ~144 dB of theoretical range (6 dB/bit rule of thumb; 6.02·24 + 1.76 ≈ 146 dB), far below any room’s noise floor.',
};

const DITHER_BADGE = 'Real dither math (RPDF, TPDF, first-order shaping); the spectrum strip is a simplified shape, not a measured FFT.';

const CHECK_BITDEPTH: CheckSpec = {
  question: 'A converter stores 8 bits per sample. How many amplitude levels does it have, and what is its THEORETICAL SNR (6.02·N + 1.76 dB, undithered)?',
  options: ['256 levels · ≈ 49.9 dB', '65,536 levels · ≈ 98 dB', '8 levels · ≈ 8 dB', '256 levels · ≈ 98 dB'],
  correctIdx: 0,
  why: {
    1: 'That is 16-bit. Count the levels for 8 bits: 2 to the 8th power.',
    2: 'Levels double with each bit; 8 bits gives far more than 8.',
    3: 'The level count fits 8 bits, but the SNR belongs to 16 bits. Use 6.02 × 8 + 1.76.',
  },
  reveal: 'Levels = 2⁸ = 256, and the theoretical SNR is 6.02×8 + 1.76 ≈ 49.9 dB. Real converters fall short of the formula because of analog noise and linearity errors. Remember: bits set AMPLITUDE resolution, never frequency response.',
  wrongHint: 'Levels = 2ᴺ, and each bit is worth ≈ 6 dB of theoretical SNR.',
};

const CHECK_DITHER: CheckSpec = {
  question: 'What does dither actually do when you reduce bit depth?',
  options: [
    'Keeps quiet detail undistorted, but adds a little steady noise',
    'Adds resolution, recovering detail below the last bit for free',
    'Removes quantization noise entirely',
    'Boosts high frequencies to mask the distortion',
  ],
  correctIdx: 0,
  why: {
    1: 'Dither adds no resolution, and it is not free. Look at the histogram: the error spreads out instead of shrinking.',
    2: 'There is still noise after dither. The error is now steady noise instead of distortion.',
    3: 'Dither is a tiny amount of noise added before rounding, not an EQ.',
  },
  reveal: 'Dither does not add resolution. It adds a little noise before rounding, so the error no longer follows the signal. The gritty distortion becomes low, steady noise, and fades stay smooth. The cost is that small rise in noise.',
  wrongHint: 'Think of dither as a trade: what do you gain, and what does it cost?',
};

export function QuantModule(p: DigitalModuleProps) {
  const viz = useState(() => requireVizQuant())[0];
  const [bits, setBits] = useState(4);
  const [levelDb, setLevelDb] = useState(-12);
  const [errorOnly, setErrorOnly] = useState(false);
  const [dither, setDither] = useState<DitherMode>('none');
  // Which picture the PINNED display shows. DITHER's tray stays open to A/B,
  // so its chart must answer on the glass: a dither pick shows the DITHER
  // chart; LEVEL, BITS or ERROR brings the steps back.
  const [stageView, setStageView] = useState<'quant' | 'dither'>('quant');
  // How the glass drew the levels: one line each, or a shaded band when they
  // sit closer than about 3 px (told by QuantView, which measures its glass).
  const [gridMode, setGridMode] = useState<QuantGridMode>('lines');

  const amp = Math.pow(10, levelDb / 20);
  const half = Math.pow(2, bits - 1);
  const step = 1 / half;
  const levels = quantLevelCount(bits);
  // The levels the sine actually spans, bottom code to top: a quiet wave gets few.
  const levelsUsed = quantLevelsUsed(bits, levelDb);
  const drTheory = 6.02 * bits + 1.76;
  const errRmsDb = useMemo(() => quantErrorRmsDb(bits, amp), [bits, amp]);
  // Below ~8 steps of peak swing the error locks to the signal (correlated).
  const correlated = amp < 8 * step;

  const params: DockParam[] = [
    {
      kind: 'fader',
      id: 'level',
      label: 'LEVEL',
      level: true,
      value: (levelDb + 40) / 40,
      onChange: (v) => {
        setLevelDb(Math.round(-40 + v * 40));
        setStageView('quant');
      },
      format: () => fmtDb(levelDb, 0),
      formatShort: () => `${levelDb} dB`,
      helpKey: 'quant_error',
    },
    {
      kind: 'options',
      id: 'bits',
      label: 'BITS',
      valueLabel: `${bits}-BIT`,
      options: BIT_CHOICES.map((b) => ({ id: String(b), label: `${b}-BIT`, blurb: BIT_BLURBS[b] })),
      selectedId: String(bits),
      onSelect: (id) => {
        setBits(Number(id));
        setStageView('quant');
      },
      sticky: true, // A/B bit depths while the steps move on the glass
      helpKey: 'quant_levels',
    },
    {
      kind: 'toggle',
      id: 'error',
      label: 'ERROR',
      value: errorOnly,
      onToggle: () => {
        setErrorOnly(!errorOnly);
        setStageView('quant');
      },
      helpKey: 'quant_error',
    },
    {
      // The DITHER panel's choice — was four chips in the well (owner rule
      // 2026-10-10: every lab control lives in the bottom dock). The panel's
      // picture stays in the well too, and a pick shows it on the pinned glass.
      kind: 'options',
      id: 'dither',
      label: 'DITHER',
      valueLabel: dither === 'none' ? 'NONE' : dither === 'shaped' ? 'SHAPED' : dither.toUpperCase(),
      options: [
        { id: 'none', label: 'NO DITHER', blurb: 'The rounding error locks to the signal, so the histogram shows spikes.' },
        { id: 'rpdf', label: 'RPDF', blurb: 'Flat ±½-step noise: the error’s values no longer follow the signal, but the error’s power still does.' },
        { id: 'tpdf', label: 'TPDF', blurb: 'Triangular ±1-step noise, the standard: neither the error’s values nor its power follows the signal.' },
        { id: 'shaped', label: 'NOISE-SHAPED', blurb: 'TPDF with the noise pushed up the spectrum, where hearing is least sensitive.' },
      ],
      selectedId: dither,
      onSelect: (id) => {
        setDither(id as DitherMode);
        setStageView('dither');
      },
      sticky: true,
      helpKey: 'dither',
    },
  ];

  return (
    <RackUnit
      initialParam="level"
      params={params}
      onHelp={p.help}
      stage={{
        fullScreen: true, // the rack's FULL SCREEN, dock inside it; the scene zooms with the step (D35, 2026-09-30)
        size: 'L', // the step grid + whiskers are the lesson
        // S3's plain model note (phase 3, owner decision 3), not an all-caps badge.
        modelNote:
          stageView === 'dither'
            ? 'Real dither math; the spectrum strip is a simplified shape, not a measured FFT.'
            : errorOnly
              ? `Error view, zoomed ×${fmtGroup(levels)} so half a step fills the panel.`
              : gridMode === 'band'
                ? `At ${bits}-bit the ${fmtGroup(levels)} levels are too close to draw apart, so they show as a shaded band.`
                : 'Amber is the original, blue sampled, green stored, red the rounding error.',
        onGuide: () => p.help(stageView === 'dither' ? 'dither' : 'bit_depth'),
        bezel:
          stageView === 'dither'
            ? [
                // The chart's own fixed test tone, not the BITS and LEVEL keys.
                { k: 'DITHER', v: dither === 'none' ? 'NONE' : dither === 'shaped' ? 'SHAPED' : dither.toUpperCase(), helpKey: 'dither' },
                { k: 'TEST TONE', v: '−39 dBFS', helpKey: 'dither' },
                { k: 'REDUCED TO', v: '8-bit', helpKey: 'dither' },
              ]
            : [
                { k: 'BITS', v: `${bits}-bit`, helpKey: 'bit_depth' },
                { k: 'LEVELS', v: fmtGroup(levels), helpKey: 'quant_levels', caption: 'step count' },
                { k: 'TH. SNR', v: `≈${drTheory.toFixed(1)} dB`, helpKey: 'bit_depth', caption: 'over hiss' },
                { k: 'PEAK', v: fmtDb(levelDb, 0), helpKey: 'quant_error' },
              ],
        render: (w, h) =>
          viz && stageView === 'dither' ? (
            <View style={[styles.stageSwap, { width: w, height: h }]}>
              <Text style={styles.stageSwapHead}>DITHER · LEVEL, BITS or ERROR returns you to the steps</Text>
              <View style={styles.stageSwapChart}>
                <viz.DitherView width={w - 16} height={Math.max(120, h - 18)} mode={dither} />
              </View>
            </View>
          ) : viz ? (
            <viz.QuantView width={w} height={h} bits={bits} levelDb={levelDb} errorOnly={errorOnly} onGridMode={setGridMode} />
          ) : (
            <View style={{ flex: 1, justifyContent: 'center', padding: 12 }}>
              <VizUnavailableCard />
            </View>
          ),
      }}
    >
      <View style={styles.stack}>
        <Text style={dstyles.body}>
          Sampling measured WHEN; quantization measures HOW LOUD. The level lines always span full scale. BITS sets how many there are (2ᴺ, where N is the number of bits), and LEVEL only sets how tall the wave is against them. Green is the wave rounded to the nearest level. Each sample stores the green value at that moment, and the red whiskers show what rounding throws away. Quantization bites hardest on quiet signals: slide the LEVEL fader down and watch LEVELS USED fall.
        </Text>
        <ReadoutGrid
          help={p.help}
          helpKey="quant_error"
          items={
            errorOnly
              ? [
                  { k: 'STEP SIZE', v: `1/${fmtGroup(half)} FS` },
                  { k: 'HEADROOM', v: `${(-levelDb).toFixed(0)} dB` },
                  { k: 'ERROR RMS', v: fmtDb(errRmsDb) },
                ]
              : [
                  { k: 'STEP SIZE', v: `1/${fmtGroup(half)} FS` },
                  { k: 'HEADROOM', v: `${(-levelDb).toFixed(0)} dB` },
                  { k: 'LEVELS USED', v: fmtGroup(levelsUsed) },
                ]
          }
        />
        {errorOnly ? (
          <Text style={dstyles.caption}>
            {correlated
              ? 'This error is NOT noise. The wave spans only a few steps here, so the error is CORRELATED distortion, locked to the signal: harmonics, buzz, even total gating (the tone cuts out) when the sine falls inside one step.'
              : 'At this healthy level the error is small and noise-like — a benign hiss floor far below the signal.'}
          </Text>
        ) : null}

        {/* Starts CLOSED (owner 2026-11-21: "Build all 40", collapsed-sections proposal): extra reading, one tap away. */}
        <CollapsibleSection title="REAL CONVERTERS — THEORY VS PRACTICE" startOpen={false}>
          <Text style={dstyles.body}>
            6.02·N + 1.76 dB is the FORMULA, not what a real converter delivers. Analog input noise, clock jitter and converter linearity set the
            real limit: the industry measure is ENOB (effective number of bits), and even excellent 24-bit converters deliver
            roughly 20 effective bits (~120 dB). A nominal 24-bit converter does NOT deliver 144 dB of usable range.
          </Text>
          <MythReality
            myth="Higher bit depth means better frequency response — 24-bit sounds brighter and more detailed on top."
            reality="Bit depth sets AMPLITUDE resolution and dynamic range only: more bits = a lower quantization-noise floor. Frequency response is set by sample rate. Changing the bit depth does not change the treble."
          />
        </CollapsibleSection>

        <GoalCheck spec={CHECK_BITDEPTH} />
        {/* Two lessons on one page (phase 3, owner decision 5): bit depth first, dither folded here. The DITHER dock key still drives it. */}
        <CollapsibleSection title="PART 2 · DITHER" startOpen={false}>
          <PanelCard>
            <SectionHead title="DITHER — THE FIX FOR CORRELATED ERROR" onHelp={() => p.help('dither')} />
            <Text style={dstyles.body}>
              A tiny sine reduced to 8 bits, zoomed in to the last few steps. Without dither, the rounding error locks to the signal, and the histogram shows separate spikes. Adding the right noise BEFORE rounding breaks that lock. Engineers say dither linearizes quantization: quiet detail and fades stay smooth, at the cost of a small, steady added noise.
            </Text>
            {/* The dither choice is the DITHER dock key now (owner rule
                2026-10-10: every lab control lives in the bottom dock). */}
            {viz ? <viz.DitherView width={p.width} mode={dither} /> : <VizUnavailableCard />}
            <Badge text={DITHER_BADGE} />
            <Text style={dstyles.caption}>
              {dither === 'none'
                ? 'NO DITHER: the error repeats with the signal, so the histogram shows spikes. You would hear gritty distortion and fades that cut out (gating), not hiss.'
                : dither === 'rpdf'
                  ? 'RPDF (flat, ±½ step): the error’s VALUES no longer follow the signal, but its POWER still does, so in quiet passages the hiss rises and falls.'
                  : dither === 'tpdf'
                    ? 'TPDF (two flat noises added together, ±1 step): the standard. Neither the error’s VALUES nor its POWER follows the signal, so the noise floor stays steady and gentle.'
                    : 'NOISE-SHAPED: TPDF plus first-order error feedback pushes the noise toward the top of the band, where hearing is least sensitive. You still trade distortion for noise, but this noise is harder to hear.'}
            </Text>
          </PanelCard>
          <GoalCheck spec={CHECK_DITHER} />
        </CollapsibleSection>
        <LessonRow onPress={() => p.help()} />
      </View>
    </RackUnit>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// MODULE 4 — BINARY SAMPLE VALUES

/** Deterministic 28-sample snippet (two summed sines), stored as REAL signed
 *  16-bit ints — every inspector readout derives from this one integer. */
const INSPECT_SAMPLES: number[] = (() => {
  const out: number[] = [];
  for (let i = 0; i < 28; i++) {
    const t = i / 28;
    const x = 0.68 * Math.sin(2 * Math.PI * 2 * t) + 0.24 * Math.sin(2 * Math.PI * 5 * t + 1.3);
    out.push(Math.max(-32768, Math.min(32767, Math.round(x * 0.92 * 32767))));
  }
  return out;
})();

const SIGNED_ROWS: { v: number; note: string }[] = [
  { v: 0, note: '0' },
  { v: 1, note: '+1' },
  { v: -1, note: '−1' },
  { v: 32767, note: 'max +32,767' },
  { v: -32768, note: 'min −32,768' },
];

/** MSB→LSB weights under two's complement: −32768, 16384, …, 1. */
const BIT_WEIGHTS: number[] = (() => {
  const w: number[] = [-32768];
  for (let i = 14; i >= 0; i--) w.push(Math.pow(2, i));
  return w;
})();

const CHECK_MSB: CheckSpec = {
  question: 'Suppose the register reads 0000 0000 0000 0001 (+1). Under two’s complement, what happens when you flip the MSB?',
  options: [
    'It becomes −32,767 — the MSB is worth −32,768',
    'It becomes +32,769 — the MSB is worth +32,768',
    'It just flips the sign: −1',
    'Nothing much — the MSB is the least valuable bit',
  ],
  correctIdx: 0,
  why: {
    1: 'In two’s complement the top bit counts as negative. Flip SIGN and read DECIMAL.',
    2: 'Flipping the MSB does more than swap + for −. It adds the MSB’s weight. Find that weight in the text above the switches.',
    3: 'MSB means most significant bit: the biggest weight of all.',
  },
  reveal: 'The MSB carries the only NEGATIVE weight: −32,768. So +1 becomes −32,768 + 1 = −32,767 — a full-scale jump from one bit. The MSB is the most valuable bit; the LSB (worth 1) is the least.',
  wrongHint: 'The MSB’s weight is negative under two’s complement.',
};

/** One hardware-style bit switch. */
function BitCell({
  on,
  weight,
  isSign,
  cellW,
  onFlip,
}: {
  on: boolean;
  weight: number;
  isSign: boolean;
  cellW: number;
  onFlip: () => void;
}) {
  return (
    <Pressable
      onPress={onFlip}
      accessibilityRole="switch"
      accessibilityState={{ checked: on }}
      aria-checked={on}
      accessibilityLabel={`${isSign ? 'Sign bit' : 'Bit'} worth ${fmtGroup(weight)}`}
      style={({ pressed }) => [styles.bitCell, { width: cellW }, on && styles.bitCellOn, pressed && styles.bitCellPressed]}
    >
      <Text style={[styles.bitDigit, on && styles.bitDigitOn]}>{on ? '1' : '0'}</Text>
      <Text style={[styles.bitWeight, isSign && styles.bitWeightSign]} numberOfLines={1}>
        {isSign ? 'SIGN' : fmtGroup(weight)}
      </Text>
    </Pressable>
  );
}

export function BinaryModule(p: DigitalModuleProps) {
  const viz = useState(() => requireVizQuant())[0];
  const [sel, setSel] = useState(7);
  const [reg, setReg] = useState(16384); // 0100 0000 0000 0000 = +0.5 FS = −6 dBFS

  const v = INSPECT_SAMPLES[sel];
  const lastIdx = INSPECT_SAMPLES.length - 1;
  const flipBit = (idx: number) => {
    // idx 0 = MSB … 15 = LSB, on the unsigned pattern; back to signed after.
    const u = (reg & 0xffff) ^ (1 << (15 - idx));
    setReg(u >= 32768 ? u - 65536 : u);
  };
  const regBits = useMemo(() => {
    const u = reg & 0xffff;
    return Array.from({ length: 16 }, (_v, i) => ((u >> (15 - i)) & 1) === 1);
  }, [reg]);
  const cellW = Math.floor((p.width - 4 * 7) / 8);

  const params: DockParam[] = [
    {
      kind: 'fader',
      id: 'sample',
      label: 'SAMPLE',
      value: sel / lastIdx,
      onChange: (t) => setSel(Math.max(0, Math.min(lastIdx, Math.round(t * lastIdx)))),
      format: () => `sample #${sel} · ${(sel / 48).toFixed(3)} ms`,
      formatShort: () => `#${sel}`,
      helpKey: 'binary_sample',
    },
    // The register panel's RESET — was a chip in the well (owner rule
    // 2026-10-10: every lab control lives in the bottom dock).
    // DG-02 (owner 2026-11-15: "build waves 1 thru 3", D62): spelled out (was RESET REG; the register IS the bits).
    { kind: 'action', id: 'regreset', label: 'RESET BITS', onPress: () => setReg(16384) },
  ];

  return (
    <RackUnit
      initialParam="sample"
      params={params}
      onHelp={p.help}
      stage={{
        fullScreen: true, // the rack's FULL SCREEN, dock inside it; the scene zooms with the step (D35, 2026-09-30)
        size: 'M', // the 28-sample strip reads fine at medium height
        onGuide: () => p.help('binary_sample'),
        bezel: [
          { k: 'SAMPLE', v: `#${sel}`, helpKey: 'binary_sample' },
          { k: 'DECIMAL', v: fmtGroup(v), helpKey: 'binary_sample' },
          { k: 'HEX', v: fmtHex16(v), helpKey: 'binary_sample', caption: 'short code' },
          // Number on the value line, dBFS on the unit line: LEVEL keeps its
          // key at 390 (beginner audit 2026-11-14: the card names LEVEL and its
          // key was the one dropped).
          {
            k: 'LEVEL',
            v: Number.isFinite(sampleDb(v)) ? sampleDb(v).toFixed(1) : '−∞',
            sub: 'dBFS',
            vA11y: fmtDb(sampleDb(v)),
            helpKey: 'binary_sample',
          },
        ],
        render: (w, h) =>
          viz ? (
            <viz.InspectStripView width={w} height={h} values={INSPECT_SAMPLES} selected={sel} onSelect={setSel} />
          ) : (
            <View style={{ flex: 1, justifyContent: 'center', padding: 12 }}>
              <VizUnavailableCard />
            </View>
          ),
      }}
    >
      <View style={styles.stack}>
        <Text style={dstyles.body}>
          A digital recording is nothing but a list of whole numbers (integers). Slide the SAMPLE fader — or tap and
          drag across the strip itself (16-bit · 48 kHz) — and read the SAME stored number every way
          at once: every readout derives from one signed 16-bit integer.
        </Text>
        <ReadoutGrid
          help={p.help}
          helpKey="binary_sample"
          items={[
            { k: 'TIME', v: `${(sel / 48).toFixed(3)} ms` },
            { k: 'BINARY', v: fmtBin16(v) },
            { k: 'NORMALIZED', v: (v / 32768).toFixed(5) },
            { k: '% OF FS', v: `${((v / 32768) * 100).toFixed(2)}%` },
          ]}
        />

        <PanelCard>
          <SectionHead title="SIGNED NUMBERS — TWO'S COMPLEMENT" onHelp={() => p.help('twos_complement')} />
          <Text style={dstyles.body}>
            Audio swings negative, so the 65,536 patterns are split around zero. The SAME 16 bits read differently depending on
            the convention:
          </Text>
          <View style={styles.table}>
            <View style={styles.tRow}>
              <Text style={[styles.tHead, styles.tBinCol]}>BIT PATTERN</Text>
              <Text style={[styles.tHead, styles.tNumCol]}>UNSIGNED</Text>
              <Text style={[styles.tHead, styles.tNumCol]}>TWO'S COMP</Text>
            </View>
            {SIGNED_ROWS.map((r) => (
              <View key={r.note} style={styles.tRow}>
                <Text style={[styles.tMono, styles.tBinCol]}>{fmtBin16(r.v)}</Text>
                <Text style={[styles.tMono, styles.tNumCol]}>{fmtGroup(r.v & 0xffff)}</Text>
                <Text style={[styles.tMono, styles.tNumCol, r.v < 0 && styles.tNeg]}>{r.v > 0 ? `+${fmtGroup(r.v)}` : fmtGroup(r.v)}</Text>
              </View>
            ))}
          </View>
          <Text style={dstyles.caption}>
            Why one more negative code? Zero has exactly one pattern and it lives on the non-negative side — that leaves 32,768
            codes below zero but only 32,767 above it. That is why full scale is −32,768…+32,767, not ±32,768.
          </Text>
        </PanelCard>

        <PanelCard>
          <SectionHead title="BIT TOGGLING — FLIP THE REGISTER YOURSELF" onHelp={() => p.help('bit_toggle')} />
          <Text style={dstyles.body}>
            Sixteen switches, one sample. Each bit's weight is printed under it, except the top bit, which reads SIGN. The MSB (most significant bit) carries the only negative weight
            (−32,768: the sign bit). Flip bits and watch the value, the level and the sample dot move.
          </Text>
          <View style={styles.byteHead}>
            <Text style={styles.byteLabel}>MSB ← HIGH BYTE</Text>
          </View>
          <View style={styles.bitRow}>
            {regBits.slice(0, 8).map((on, i) => (
              <BitCell key={i} on={on} weight={BIT_WEIGHTS[i]} isSign={i === 0} cellW={cellW} onFlip={() => flipBit(i)} />
            ))}
          </View>
          <View style={styles.bitRow}>
            {regBits.slice(8, 16).map((on, i) => (
              <BitCell key={i + 8} on={on} weight={BIT_WEIGHTS[i + 8]} isSign={false} cellW={cellW} onFlip={() => flipBit(i + 8)} />
            ))}
          </View>
          <View style={[styles.byteHead, { alignItems: 'flex-end' }]}>
            <Text style={styles.byteLabel}>LOW BYTE → LSB</Text>
          </View>
          {viz ? <viz.BitDotStrip width={p.width} value={reg} /> : null}
          <ReadoutGrid
            help={p.help}
            helpKey="bit_toggle"
            items={[
              { k: 'DECIMAL', v: fmtGroup(reg) },
              { k: 'HEX', v: fmtHex16(reg), caption: 'short code' },
              { k: 'NORMALIZED', v: (reg / 32768).toFixed(5) },
              { k: 'LEVEL', v: fmtDb(sampleDb(reg)) },
            ]}
          />
          {/* RESET is the dock's RESET key now (owner rule 2026-10-10). */}
        </PanelCard>

        <GoalCheck spec={CHECK_MSB} />
        <LessonRow onPress={() => p.help()} />
      </View>
    </RackUnit>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 12 },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  info: { fontFamily: fonts.barlowRegular, fontSize: 13, color: colors.amber, marginTop: 6 },

  // The pinned display's swapped-in DITHER chart: how to return on top, the
  // chart in the glass's remaining height.
  stageSwap: { backgroundColor: '#0c0c0f', justifyContent: 'center', gap: 4 },
  stageSwapChart: { paddingHorizontal: 8 },
  stageSwapHead: { fontFamily: fonts.oswaldSemiBold, fontSize: 10, letterSpacing: 0.9, color: colors.amber, textAlign: 'center', paddingHorizontal: 8 },

  // Guided-lesson entry row — mirrors the host's lessonRow styling.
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

  // Signed-numbers table
  table: { borderRadius: 8, borderWidth: 1, borderColor: '#232329', backgroundColor: '#0f0f13', padding: 8, gap: 6 },
  tRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  tHead: { fontFamily: fonts.oswaldSemiBold, fontSize: 9, letterSpacing: 1, color: colors.textSub },
  tMono: { fontFamily: fonts.mono, fontSize: 12, color: colors.textPrimary },
  tBinCol: { flexGrow: 1, flexBasis: 150 },
  tNumCol: { width: 74, textAlign: 'right' },
  tNeg: { color: '#ff8d7a' },

  // Bit switches (hardware feel: raised when 0, lit + inset when 1)
  byteHead: { marginBottom: -4 },
  byteLabel: { fontFamily: fonts.oswaldSemiBold, fontSize: 9, letterSpacing: 1.2, color: colors.textSub },
  bitRow: { flexDirection: 'row', gap: 4 },
  bitCell: {
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#33333b',
    backgroundColor: '#1a1a20',
    borderBottomWidth: 3,
    borderBottomColor: '#0a0a0d',
    paddingVertical: 6,
    alignItems: 'center',
    gap: 1,
  },
  bitCellOn: { backgroundColor: '#241c09', borderColor: 'rgba(255,198,77,.65)', borderBottomColor: 'rgba(255,180,0,.5)' },
  bitCellPressed: { borderBottomWidth: 1, transform: [{ translateY: 2 }], backgroundColor: '#101014' },
  bitDigit: { fontFamily: fonts.mono, fontSize: 17, color: colors.textSub },
  bitDigitOn: { color: colors.amber },
  bitWeight: { fontFamily: fonts.barlowCondensedMedium, fontSize: 9, color: colors.textMuted },
  bitWeightSign: { color: '#ff8d7a' },
});
