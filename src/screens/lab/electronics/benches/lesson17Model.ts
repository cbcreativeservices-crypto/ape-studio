/**
 * Electronics Workbench lab — Lesson 17 ("The analog / digital boundary"):
 * the PURE half of the bench. Settings in, what the page shows out (states,
 * readouts, spoken summary, and a plain-data SCENE the drawing half draws
 * without any logic of its own). Builder BENCH-D2.
 *
 * Every number comes from engine/sampling.ts:
 *   • the sample rate is the lesson's example rate, ALIAS_EXAMPLE (8 kHz);
 *     the ideal anti-alias filter cuts at the Nyquist frequency, 4 kHz;
 *   • the SAMPLING close-up is `sampleView` (test sine, sample dots, the wave
 *     the samples rebuild, and with LEVEL TOO HOT a lower graph turned down
 *     by TURN_DOWN_DB, −6.02 dB); LEVEL NORMAL / TOO HOT are
 *     LESSON17_LEVEL_PEAK_V (1.5 V / 3 V peak against the converter's 2 V
 *     full scale);
 *   • the BLOCKS view's ADC mark is `converterChain` (OVER past full scale);
 *   • the symptom card's right blocks and test points are `blockFor`.
 *
 * THE SYMPTOM CARD is bench state carried in BenchValues under two keys that
 * are not dock controls, moved only by `settle17`:
 *   symptom: 1 | 2 | 3 | 4 | 5   (1 alias, 2 overload, 3 clicks, 4 output; 5 = all four traced)
 *   last:    'none' | 'right' | 'wrong'   (the result of the last BLOCK pick)
 *   card:    symptom × 2, less 1 after a right pick (`cardStep`): the guide's
 *            BLOCK step for symptom N counts only with card 2N − 1 to 2N + 1,
 *            and says how to bring the card there otherwise (bug hunt 2, 2026-12-16)
 * A right BLOCK pick moves the card on (symptom + 1, last 'right'); a wrong
 * pick sets last 'wrong' and the card stays; picking NONE clears last. The
 * block the answer names is highlighted only AFTER a right pick (no hint).
 * BLOCK has a NONE option because the page opens with no block picked and the
 * contract needs the START value to be one of the key's options. Once all
 * four are traced, picking NONE starts the card again at the first symptom (a
 * lab can always be done again, lead's ruling 2026-12-14); any other pick then
 * leaves the finished card as it is.
 *
 * Locks: FREQ does nothing in the BLOCKS view and BLOCK nothing in the
 * SAMPLING view. No POWER key, so nothing is `circuit` and nothing is ever
 * refused.
 *
 * THE DRAWING'S DATA (pass 2): the BLOCKS view carries the block chain and
 * the clock strip exactly as the art kit's BlocksPanel takes them (`chain`,
 * `clockStrip`), and both views carry the symptom card's words (`card.head`,
 * `card.text`, `card.evidenceLine`, `card.resultLine`), so lesson17.tsx only draws.
 * Pure, node-loadable: no React, no timers, `.ts` on every relative import.
 */
import type { BezelItem } from '../../rack/rackTypes.ts';
import { pick, type BenchValues, type DockControl } from '../bench/benchTypes.ts';
import { LESSON_17 } from '../data/lesson17.ts';
import { fmtDb, fmtHertz, fmtSeconds, fmtVolts } from '../engine/fmt.ts';
import {
  ALIAS_EXAMPLE,
  LESSON17_LEVEL_PEAK_V,
  TURN_DOWN_DB,
  aliasFrequency,
  blockFor,
  converterChain,
  sampleView,
  type ChainBlock,
  type Symptom,
  type TestPointId,
} from '../engine/sampling.ts';

// ── settings ─────────────────────────────────────────────────────────────

/** `symptom` and `last` are the symptom card, not dock controls (see the header). */
export const START_17: BenchValues = { view: 'sampling', freq: '1_khz', filter: 'in', level: 'normal', block: 'none', symptom: 1, last: 'none', card: 2 };

/** Bezel cell widths (width ruling 2026-12-15, the 338 dp panel of a 360 dp phone, about 319 dp of cells): the ADC
 *  cell is wider so BELOW FS fits whole beside three short readouts; with LEVEL TOO HOT it reads OVER and gives its
 *  room to VOLUME, so −6.02 dB fits whole as the fifth cell. The node test measures every value at 338. */
export const ADC_FLEX = 1.35;
export const ADC_FLEX_HOT = 0.9;
export const VOLUME_FLEX = 1.4;

const FREQ_HZ: Readonly<Record<string, number>> ={ '1_khz': 1000, '3_khz': 3000, '5_khz': 5000 };
const SAMPLE_RATE_HZ = ALIAS_EXAMPLE.sampleRateHz;

/** The card's symptoms in their fixed order, as the lesson's state ids and the engine's symptom ids. */
export const SYMPTOM_STATES = ['e17_sym_alias', 'e17_sym_overload', 'e17_sym_clicks', 'e17_sym_output'] as const;
const SYMPTOM_ENGINE: readonly Symptom[] = ['alias_frequency', 'clipped_at_any_volume', 'clicks_and_pitch_wobble', 'clips_into_load'];
/** BLOCK key option to the engine's block. */
const BLOCK_CHAIN: Readonly<Record<string, ChainBlock>> = {
  filter: 'anti_alias_filter',
  converter: 'converter',
  clock: 'clock',
  output: 'output_buffer',
};
export const ALL_TRACED = SYMPTOM_STATES.length + 1;

const inBlocks = (v: BenchValues): boolean => pick(v, 'view') === 'blocks';
/** The card's symptom, 1 to 5 (an unknown value reads as 1). */
export const symptomOf = (v: BenchValues): number => {
  const s = v.symptom;
  return typeof s === 'number' && Number.isInteger(s) && s >= 1 && s <= ALL_TRACED ? s : 1;
};
const lastOf = (v: BenchValues): 'none' | 'right' | 'wrong' => (v.last === 'right' || v.last === 'wrong' ? v.last : 'none');

export const CONTROLS_17: readonly DockControl[] = [
  {
    id: 'view',
    kind: 'keys',
    options: [
      { id: 'blocks', label: 'BLOCKS' },
      { id: 'sampling', label: 'SAMPLING' },
    ],
  },
  {
    id: 'freq',
    kind: 'keys',
    options: [
      { id: '1_khz', label: '1 kHz' },
      { id: '3_khz', label: '3 kHz' },
      { id: '5_khz', label: '5 kHz' },
    ],
    lockedWhen: (v) => (inBlocks(v) ? 'FREQ works in the SAMPLING view. Tap VIEW and pick SAMPLING.' : null),
  },
  {
    id: 'filter',
    kind: 'keys',
    options: [
      { id: 'in', label: 'IN' },
      { id: 'out', label: 'OUT' },
    ],
  },
  {
    id: 'level',
    kind: 'keys',
    options: [
      { id: 'normal', label: 'NORMAL' },
      { id: 'too_hot', label: 'TOO HOT' },
    ],
  },
  {
    id: 'block',
    kind: 'keys',
    options: [
      { id: 'none', label: 'NONE' },
      { id: 'filter', label: 'ANTI-ALIAS FILTER' },
      { id: 'converter', label: 'CONVERTER' },
      { id: 'clock', label: 'CLOCK' },
      { id: 'output', label: 'OUTPUT STAGE' },
    ],
    lockedWhen: (v) => (inBlocks(v) ? null : 'BLOCK works in the BLOCKS view. Tap VIEW and pick BLOCKS.'),
  },
];

/** A BLOCK pick moves the symptom card: a right pick turns it to the next symptom, a wrong one leaves it, and
 *  NONE after all four are traced starts the card again at the first symptom. */
export function settle17(next: BenchValues, changed: string): BenchValues {
  if (changed !== 'block' || !inBlocks(next)) return next;
  const b = pick(next, 'block');
  const s = symptomOf(next);
  if (b === 'none') return withCard(s >= ALL_TRACED ? { ...next, symptom: 1, last: 'none' } : { ...next, last: 'none' });
  if (s >= ALL_TRACED) return withCard({ ...next, last: 'none' });
  const answer = blockFor(SYMPTOM_ENGINE[s - 1]!);
  const right = answer.ok && BLOCK_CHAIN[b] === answer.block;
  return withCard(right ? { ...next, symptom: s + 1, last: 'right' } : { ...next, symptom: s, last: 'wrong' });
}

/** The card's place for the guide: symptom × 2, less 1 when the last pick was right (see the header). */
export const cardStep = (v: BenchValues): number => symptomOf(v) * 2 - (lastOf(v) === 'right' ? 1 : 0);
const withCard = (v: BenchValues): BenchValues => ({ ...v, card: cardStep(v) });

/** The local names of the panels the lesson's tour and walkthrough point at (`ew.17.<name>`). */
export const ANCHORS_17: readonly string[] = ['drawing', 'cards'];

// ── the scene ────────────────────────────────────────────────────────────

/** The close-up's window: 1 ms across, ±4 V up (the converter's full scale is ±2 V). */
export const SAMPLING_17 = { tEnd: 0.001, points: 401, vMax: 4 } as const;

export type Trace17 = { t: number[]; v: number[] };

/** One block of the drawing, left to right along the signal, then the clock. */
export type Block17 = {
  id: 'in' | 'aaf' | 'adc' | 'dsp' | 'dac' | 'rec' | 'out' | 'clk';
  /** The KEY's letters for the block. */
  label: string;
  /** The test point at this block's output (the clock's on its line), or null for a digital block. */
  testPoint: TestPointId | null;
  /** FILTER OUT: the anti-alias filter is taken out of the path (drawn bypassed). */
  bypassed: boolean;
  /** LEVEL TOO HOT: the converter's input is past full scale. */
  over: boolean;
  /** The block the last RIGHT pick named (never before a right pick). */
  highlighted: boolean;
};

const BLOCKS_DRAWN: readonly { id: Block17['id']; label: string; chain: ChainBlock | null; testPoint: TestPointId | null }[] = [
  { id: 'in', label: 'IN', chain: null, testPoint: 'TP1' },
  { id: 'aaf', label: 'AAF', chain: 'anti_alias_filter', testPoint: 'TP2' },
  { id: 'adc', label: 'ADC', chain: 'converter', testPoint: null },
  { id: 'dsp', label: 'DSP', chain: 'digital_processing', testPoint: null },
  { id: 'dac', label: 'DAC', chain: 'dac', testPoint: 'TP4' },
  { id: 'rec', label: 'REC', chain: 'reconstruction_filter', testPoint: 'TP5' },
  { id: 'out', label: 'OUT', chain: 'output_buffer', testPoint: 'TP6' },
  { id: 'clk', label: 'CLK', chain: 'clock', testPoint: 'TP3' },
];

/** A reading the symptom card quotes (the false pitch: 5 kHz in, 3 kHz out). */
export type Evidence17 = { k: string; v: string };

export type Card17 = {
  /** The card is live in the BLOCKS view; in the SAMPLING view it stays on screen, dimmed (the guide's `cards` spot). */
  active: boolean;
  /** The card's words as drawn: its heading, the symptom (the state's label), the readings it quotes, the last pick. */
  head: string;
  text: string;
  evidenceLine: string | null;
  resultLine: string | null;
  /** Once all four are traced: how to start the card again. */
  againLine: string | null;
  /** 1 to 4, or null once all four are traced. */
  symptom: number | null;
  /** The lesson state whose label and caption the card shows: a symptom, or e17_all_found. */
  stateId: string;
  /** The readings the present symptom quotes. */
  evidence: Evidence17[];
  /** The last BLOCK pick's result, with the state that says it. */
  result: 'none' | 'right' | 'wrong';
  resultStateId: string | null;
  /** After a right pick: the readings the answered symptom quoted. */
  answeredEvidence: Evidence17[];
};

export type Scene17Sampling = {
  view: 'sampling';
  rateLabel: string;
  inLabel: string;
  /** The rebuilt wave's frequency, or FLAT. */
  outLabel: string;
  /** The anti-alias filter's cutoff (the Nyquist frequency). */
  cutoffLabel: string;
  filter: 'in' | 'out';
  removed: boolean;
  aliased: boolean;
  clipped: boolean;
  samplesPerCycle: number | null;
  /** Axis ranges in real units: seconds across, volts up. */
  tRange: readonly [number, number];
  vRange: readonly [number, number];
  timeLabel: string;
  /** The FS lines at ±fullScaleVolts. */
  fullScaleVolts: number;
  fsLabel: string;
  /** Thin line: the test signal going in. Dots: the samples written. Thick line: the wave they rebuild. */
  input: Trace17;
  dots: Trace17;
  rebuilt: Trace17;
  /** LEVEL TOO HOT: the same samples and rebuilt wave turned down afterward. */
  turnedDown: { dbLabel: string; dots: Trace17; rebuilt: Trace17 } | null;
  card: Card17;
};

/** A block strip as the art kit's BlocksPanel takes it. */
export type Strip17 = {
  blocks: { id: string; label: string; sub?: string }[];
  taps: { id: string; after: number; label: string }[];
  /** The block lit after a right pick, and the test point the probe touches. */
  active: string[];
  probeAt: string | null;
};

export type Scene17Blocks = {
  view: 'blocks';
  blocks: Block17[];
  /** The signal chain, input to output (AAF marked BYPASSED with FILTER OUT, ADC marked OVER past full scale). */
  chain: Strip17;
  /** The clock and the line it drives to both converters' clock inputs, with its test point. */
  clockStrip: Strip17;
  /** The clock feeds both converters. */
  clockFeeds: readonly ['adc', 'dac'];
  /** After a right pick: the block and the test point to measure. */
  highlight: { block: Block17['id']; testPoint: TestPointId } | null;
  rateLabel: string;
  fsLabel: string;
  adcInLabel: string;
  card: Card17;
};

export type Scene17 = Scene17Sampling | Scene17Blocks;

export type Model17 = { states: string[]; refused?: boolean; bezel: BezelItem[]; summary: string; keyHere?: boolean[]; scene: Scene17 };

// ── the model ────────────────────────────────────────────────────────────

const SIM = LESSON_17.interaction.kind === 'simulator' ? LESSON_17.interaction : null;
const stateLabel = (id: string): string => SIM?.states.find((s) => s.id === id)?.label ?? id;

function aliasEvidence(): Evidence17[] {
  const a = aliasFrequency(ALIAS_EXAMPLE.freqHz, ALIAS_EXAMPLE.sampleRateHz);
  if (!a.ok) return [];
  return [
    { k: 'IN', v: fmtHertz(a.inputHz) },
    { k: 'OUT', v: fmtHertz(a.aliasHz) },
  ];
}
const evidenceFor = (symptom: number): Evidence17[] => (symptom === 1 ? aliasEvidence() : []);

/** The card's one line in the SAMPLING view: what it is and where it works, true at every setting. */
export const SAMPLING_CARD_LINE = 'Tap VIEW and pick BLOCKS to trace a symptom.';

/** The BLOCK key's option labels, as the dock prints them. */
const BLOCK_LABEL: Readonly<Record<string, string>> = Object.fromEntries(
  CONTROLS_17.flatMap((c) => (c.id === 'block' && c.kind === 'keys' ? c.options.map((o) => [o.id, o.label] as const) : [])),
);

function card(v: BenchValues): Card17 {
  const s = symptomOf(v);
  const last = lastOf(v);
  const done = s >= ALL_TRACED;
  const resultStateId = last === 'wrong' && !done ? `${SYMPTOM_STATES[s - 1]}_wrong` : last === 'right' && s > 1 ? `${SYMPTOM_STATES[s - 2]}_right` : null;
  const stateId = done ? 'e17_all_found' : SYMPTOM_STATES[s - 1]!;
  const evidence = done ? [] : evidenceFor(s);
  const picked = BLOCK_LABEL[pick(v, 'block')] ?? pick(v, 'block');
  let result: string | null = null;
  if (resultStateId && last === 'right') {
    const answer = blockFor(SYMPTOM_ENGINE[s - 2]!);
    // The card already shows the NEXT symptom above this line: it names the symptom it answers (round 5, WK3-C-17-02:
    // "RIGHT: ANTI-ALIAS FILTER" under "flat-topped recordings" read as that symptom's answer).
    result = answer.ok ? `LAST SYMPTOM: RIGHT, ${picked}. TEST AT ${answer.testPoint}.` : `LAST SYMPTOM: RIGHT, ${picked}.`;
  } else if (resultStateId) result = `${picked}: NOT THE FIRST PLACE TO TEST.`;
  // In SAMPLING the card shows no symptom and no numbers (a symptom's IN 5 kHz beside readouts at 1 kHz would read as
  // a broken reading): only what it is and where it works (lead's browser finding, 2026-12-15, rule 62).
  const live = inBlocks(v);
  return {
    active: live,
    head: !live ? 'SYMPTOM CARDS' : done ? 'SYMPTOM CARD: ALL FOUR TRACED' : 'SYMPTOM CARD',
    text: live ? stateLabel(stateId) : SAMPLING_CARD_LINE,
    evidenceLine: live && evidence.length ? evidence.map((e) => `${e.k} ${e.v}`).join(', ') : null,
    resultLine: live ? result : null,
    againLine: live && done ? 'To trace them again, pick NONE on BLOCK.' : null,
    symptom: done ? null : s,
    stateId,
    evidence,
    result: resultStateId ? last : 'none',
    resultStateId,
    answeredEvidence: resultStateId && last === 'right' ? evidenceFor(s - 1) : [],
  };
}

function samplingView(v: BenchValues): Model17 {
  const freqHz = FREQ_HZ[pick(v, 'freq')] ?? FREQ_HZ['1_khz']!;
  const filter = pick(v, 'filter') === 'out' ? 'out' : 'in';
  const hot = pick(v, 'level') === 'too_hot';
  const sv = sampleView(
    { freqHz, sampleRateHz: SAMPLE_RATE_HZ, filter, inputPeakVolts: hot ? LESSON17_LEVEL_PEAK_V.too_hot : LESSON17_LEVEL_PEAK_V.normal, turnDownDb: hot ? TURN_DOWN_DB : null },
    SAMPLING_17.tEnd,
    SAMPLING_17.points,
  );
  if (!sv.ok) throw new Error(`lesson17Model: sampleView refused ${sv.reason}`);
  const rate = fmtHertz(sv.sampleRateHz);
  const inL = fmtHertz(sv.inputHz);
  const outL = sv.outHz === null ? 'FLAT' : fmtHertz(sv.outHz);
  const fsL = fmtVolts(sv.fullScaleVolts);
  const downL = fmtDb(TURN_DOWN_DB);
  const filterOutLow = filter === 'out' && !sv.aliased;
  const base = pick(v, 'freq') === '3_khz' ? 'e17_sample_3k' : sv.aliased ? 'e17_alias' : 'e17_sample_1k';
  const states = sv.removed
    ? ['e17_filtered_5k']
    : sv.clipped
      ? filterOutLow
        ? ['e17_too_hot', 'e17_filter_out_low']
        : ['e17_too_hot']
      : filterOutLow
        ? ['e17_filter_out_low', base]
        : [base];
  const bezel: BezelItem[] = [
    { k: 'RATE', v: rate, vA11y: `the converter samples at ${rate}, ${sv.sampleRateHz} times a second` },
    { k: 'IN', v: inL, vA11y: `${inL} going in` },
    { k: 'OUT', v: outL, vA11y: sv.outHz === null ? 'nothing comes out: the rebuilt wave is a flat line' : `${outL} coming out${sv.aliased ? ', a false frequency' : ''}` },
    { k: 'ADC', v: sv.clipped ? 'OVER' : 'BELOW FS', flex: sv.clipped ? ADC_FLEX_HOT : ADC_FLEX, vA11y: sv.clipped ? `over: the signal passes the converter's ${fsL} full scale` : `the samples stay below the converter's ${fsL} full scale` },
  ];
  if (sv.clipped) bezel.push({ k: 'VOLUME', v: downL, flex: VOLUME_FLEX, vA11y: `the lower graph is turned down: ${downL}` });
  const filterWords = filter === 'in' ? 'with the anti-alias filter IN' : 'with the anti-alias filter OUT';
  const summary = sv.removed
    ? `SAMPLING view: a ${inL} test signal goes in ${filterWords}, sampled at ${rate}. The filter removes everything above ${fmtHertz(sv.cutoffHz)}, so every sample is zero and the rebuilt wave is a flat line.`
    : `SAMPLING view: a ${inL} test signal goes in ${filterWords}, sampled at ${rate}, and the rebuilt wave reads ${outL}${sv.aliased ? ', a false frequency' : ''}.${
        sv.clipped ? ` The signal passes the converter's ${fsL} full scale, so every sample past it is written as full scale, and a lower graph shows the same samples turned down afterward to half their level, ${downL}.` : ''
      }`;
  return {
    states,
    bezel,
    summary,
    keyHere: [false, false, false, false, false, false, false, false, false, true, true, true, true, false],
    scene: {
      view: 'sampling',
      rateLabel: rate,
      inLabel: inL,
      outLabel: outL,
      cutoffLabel: fmtHertz(sv.cutoffHz),
      filter,
      removed: sv.removed,
      aliased: sv.aliased,
      clipped: sv.clipped,
      samplesPerCycle: sv.samplesPerCycle,
      tRange: [0, SAMPLING_17.tEnd],
      vRange: [-SAMPLING_17.vMax, SAMPLING_17.vMax],
      timeLabel: fmtSeconds(SAMPLING_17.tEnd),
      fullScaleVolts: sv.fullScaleVolts,
      fsLabel: fsL,
      input: sv.input,
      dots: sv.dots,
      rebuilt: sv.rebuilt,
      turnedDown: sv.clipped && sv.turnedDown ? { dbLabel: downL, dots: sv.turnedDown.dots, rebuilt: sv.turnedDown.rebuilt } : null,
      card: card(v),
    },
  };
}

function blocksView(v: BenchValues): Model17 {
  const hot = pick(v, 'level') === 'too_hot';
  const filterOut = pick(v, 'filter') === 'out';
  const chain = converterChain({ inputPeakVolts: hot ? LESSON17_LEVEL_PEAK_V.too_hot : LESSON17_LEVEL_PEAK_V.normal, analogGain: 1, digitalVolumeDb: 0, outputGain: 1 });
  if (!chain.ok) throw new Error(`lesson17Model: converterChain refused ${chain.reason}`);
  const over = chain.converter.clips;
  const c = card(v);
  const s = symptomOf(v);
  let highlight: Scene17Blocks['highlight'] = null;
  if (c.result === 'right') {
    const answer = blockFor(SYMPTOM_ENGINE[s - 2]!);
    const drawn = answer.ok ? BLOCKS_DRAWN.find((b) => b.chain === answer.block) : undefined;
    if (answer.ok && drawn) highlight = { block: drawn.id, testPoint: answer.testPoint };
  }
  const cardStates = [...(c.resultStateId ? [c.resultStateId] : []), c.stateId];
  // The card first (the walk's `state` is the first id), then what the drawing shows: the bypassed filter, the ADC
  // OVER, or else the plain chain. A view names at most 3 states, so after a pick with both marks the OVER state
  // gives way (the ADC readout and the OVER word on the ADC block still show it).
  const drawn = [...(filterOut ? ['e17_blocks_filter_out'] : []), ...(over ? ['e17_blocks_over'] : [])];
  const states = [...cardStates, ...(drawn.length ? drawn : ['e17_blocks'])].slice(0, 3);
  const rate = fmtHertz(SAMPLE_RATE_HZ);
  const fsL = fmtVolts(chain.converter.fullScaleVolts);
  const adcIn = fmtVolts(chain.analog.peakVolts);
  const bezel: BezelItem[] = [
    { k: 'RATE', v: rate, vA11y: `the converters run at ${rate}` },
    { k: 'FS', v: fsL, vA11y: `the converter's full scale is ${fsL} peak` },
    { k: 'ADC IN', v: adcIn, vA11y: `${adcIn} peak at the converter's input` },
    { k: 'ADC', v: over ? 'OVER' : 'BELOW FS', flex: ADC_FLEX, vA11y: over ? `over: the converter's input is past its ${fsL} full scale` : `below the converter's ${fsL} full scale` },
  ];
  const resultWords = c.resultStateId ? ` The result of your last pick: “${stateLabel(c.resultStateId)}.”` : '';
  const summary = `BLOCKS view: the input stage, the anti-alias filter${filterOut ? ' (bypassed)' : ''}, the analog-to-digital converter, digital processing, the digital-to-analog converter, the reconstruction filter and the output buffer, with the clock feeding both converters. The analog-to-digital converter's input peak is ${adcIn}${over ? `, past its ${fsL} full scale, so it shows OVER` : `, below its ${fsL} full scale`}.${resultWords} The symptom card now says “${stateLabel(c.stateId)}.”`;
  return {
    states,
    bezel,
    summary,
    keyHere: [true, true, true, true, true, true, true, true, true, false, false, false, false, over],
    scene: {
      view: 'blocks',
      blocks: BLOCKS_DRAWN.map((b) => ({
        id: b.id,
        label: b.label,
        testPoint: b.testPoint,
        bypassed: b.id === 'aaf' && filterOut,
        over: b.id === 'adc' && over,
        highlighted: highlight?.block === b.id,
      })),
      chain: chainStrip(filterOut, over, highlight),
      clockStrip: clockStripOf(rate, highlight),
      clockFeeds: ['adc', 'dac'],
      highlight,
      rateLabel: rate,
      fsLabel: fsL,
      adcInLabel: adcIn,
      card: c,
    },
  };
}

const tapId = (tp: TestPointId): string => tp.toLowerCase();

/** The signal chain: every block but the clock, each test point on the wire after its block. */
function chainStrip(filterOut: boolean, over: boolean, highlight: Scene17Blocks['highlight']): Strip17 {
  const drawn = BLOCKS_DRAWN.filter((b) => b.id !== 'clk');
  const sub = (id: Block17['id']): string | undefined => (id === 'aaf' && filterOut ? 'BYPASSED' : id === 'adc' && over ? 'OVER' : undefined);
  const onChain = !!highlight && highlight.block !== 'clk';
  return {
    blocks: drawn.map((b) => {
      const w = sub(b.id);
      return w ? { id: b.id, label: b.label, sub: w } : { id: b.id, label: b.label };
    }),
    taps: drawn.flatMap((b, i) => (b.testPoint ? [{ id: tapId(b.testPoint), after: i, label: b.testPoint }] : [])),
    active: onChain ? [highlight!.block] : [],
    probeAt: onChain ? tapId(highlight!.testPoint) : null,
  };
}

/** The clock and its line to both converters' clock inputs (one block standing for the two inputs), with TP3. */
function clockStripOf(rate: string, highlight: Scene17Blocks['highlight']): Strip17 {
  const clk = BLOCKS_DRAWN.find((b) => b.id === 'clk')!;
  const lit = highlight?.block === 'clk';
  return {
    blocks: [
      { id: 'clk', label: clk.label, sub: rate },
      { id: 'clock_in', label: 'ADC AND DAC', sub: 'CLOCK IN' },
    ],
    taps: [{ id: tapId(clk.testPoint!), after: 0, label: clk.testPoint! }],
    active: lit ? ['clk'] : [],
    probeAt: lit ? tapId(highlight!.testPoint) : null,
  };
}

/** Settings to what the page shows. Total and pure. */
export function model17(v: BenchValues): Model17 {
  return inBlocks(v) ? blocksView(v) : samplingView(v);
}
