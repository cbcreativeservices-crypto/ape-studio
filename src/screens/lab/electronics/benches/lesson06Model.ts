/**
 * Electronics Workbench Lab — Lesson 6 (signal generator and oscilloscope):
 * the PURE half of the bench. Settings → what the page shows. Node-loadable,
 * zero React. Builder BENCH-B, 2026-12-14 (brief EW_BRIEF_BENCH_MODEL.md).
 *
 * Every number comes from the engines:
 *   • signal.ts `generatorOutput`: the generator (1 kHz sine, 1 V peak open
 *     circuit, 50 Ω output resistance, OFFSET +2 V open circuit) into LOAD
 *     (OPEN, or 50 Ω: half of everything);
 *   • scope.ts `scopeView` / `scopeTrace`: what the screen shows and reads
 *     (PK-PK, RMS of the displayed trace, PERIOD), the trace in divisions, the
 *     CLIP rule (`clip_not_on_reference`). The trigger is fixed on the rising
 *     edge at the wave's middle: the model asks scopeView once for the
 *     displayed middle, then again with the trigger level there.
 * CLIP = OUTPUT is always refused: the refusal state, readouts NO_READING, no
 * trace, until CLIP is back on REFERENCE; meanwhile every other control is
 * locked with the reason (it would change nothing on a screen that shows
 * nothing). No POWER key on this page.
 */
import type { BezelItem } from '../../rack/rackTypes';
import { pick, type BenchValues, type DockControl } from '../bench/benchTypes.ts';
import { NO_READING, fmtHertz, fmtOhms, fmtSeconds, fmtVolts, sig } from '../engine/fmt.ts';
import { scopeTrace, scopeView, type ProbeFactor, type ScopeSettings, type ScopeView } from '../engine/scope.ts';
import { GEN_SOURCE_OHMS, generatorOutput, type SignalParams } from '../engine/signal.ts';
import { signedVolts, spoken } from './lesson05Model.ts';
import type { Sheet } from '../art/schematic/sheet.ts';
import { hookupSheet06 } from './lesson06Layout.ts';

export const GEN_FREQ_06 = 1000;
export const GEN_PEAK_06 = 1;
export const GEN_OFFSET_06 = 2;
export const LOAD_OHMS_06 = 50;
/** Points in the drawn trace. */
export const TRACE_POINTS_06 = 241;

export const START_06: BenchValues = {
  offset: 'zero',
  coupling: 'dc',
  time_div: '1_ms',
  volts_div: '2_v',
  probe: 'x1_set_x1',
  load: 'open',
  clip: 'reference',
};

export const TIME_DIV_S: Readonly<Record<string, number>> = { '0_1_ms': 0.0001, '0_2_ms': 0.0002, '0_5_ms': 0.0005, '1_ms': 0.001 };
export const VOLTS_DIV_V: Readonly<Record<string, number>> = { '0_2_v': 0.2, '0_5_v': 0.5, '1_v': 1, '2_v': 2 };
export const PROBE_PAIR: Readonly<Record<string, { probe: ProbeFactor; scopeSet: ProbeFactor }>> = {
  x1_set_x1: { probe: 'x1', scopeSet: 'x1' },
  x10_set_x1: { probe: 'x10', scopeSet: 'x1' },
  x10_set_x10: { probe: 'x10', scopeSet: 'x10' },
  x1_set_x10: { probe: 'x1', scopeSet: 'x10' },
};

/** TIME / DIV and VOLTS / DIV as the lesson writes them ("0.2 ms", "0.5 V"): the dial's own units. */
const msLabel = (s: number): string => `${sig(s * 1e3)} ms`;
const vLabel = (x: number): string => `${sig(x)} V`;

/** The RMS cell's share of the bezel: "707.1 mV" whole on one line in a 338 dp panel (four cells of about 80 dp
 *  each leave it 2 dp short; the other three values are 6 characters or fewer). */
export const RMS_FLEX_06 = 1.2;

const CLIP_LOCK = 'CLIP is on OUTPUT, so the scope shows nothing. Set CLIP to REFERENCE first.';
const lockedByClip = (v: BenchValues): string | null => (pick(v, 'clip') === 'output' ? CLIP_LOCK : null);

export const CONTROLS_06: readonly DockControl[] = [
  { id: 'offset', kind: 'keys', lockedWhen: lockedByClip, options: [{ id: 'zero', label: '0 V' }, { id: 'plus_2v', label: '+2 V' }] },
  { id: 'coupling', kind: 'keys', lockedWhen: lockedByClip, options: [{ id: 'dc', label: 'DC' }, { id: 'ac', label: 'AC' }] },
  {
    id: 'time_div',
    kind: 'keys',
    lockedWhen: lockedByClip,
    options: Object.entries(TIME_DIV_S).map(([id, s]) => ({ id, label: msLabel(s) })),
  },
  {
    id: 'volts_div',
    kind: 'keys',
    lockedWhen: lockedByClip,
    options: Object.entries(VOLTS_DIV_V).map(([id, x]) => ({ id, label: vLabel(x) })),
  },
  {
    id: 'probe',
    kind: 'keys',
    lockedWhen: lockedByClip,
    options: [
      { id: 'x1_set_x1', label: '×1 PROBE, SCOPE ×1' },
      { id: 'x10_set_x1', label: '×10 PROBE, SCOPE ×1' },
      { id: 'x10_set_x10', label: '×10 PROBE, SCOPE ×10' },
      { id: 'x1_set_x10', label: '×1 PROBE, SCOPE ×10' },
    ],
  },
  { id: 'load', kind: 'keys', lockedWhen: lockedByClip, options: [{ id: 'open', label: 'OPEN' }, { id: 'ohm_50', label: '50 Ω' }] },
  { id: 'clip', kind: 'keys', options: [{ id: 'reference', label: 'REFERENCE' }, { id: 'output', label: 'OUTPUT' }] },
];

/** Panels the lesson's guide points at (besides controls, readouts and the key). */
export const ANCHORS_06: readonly string[] = ['drawing'];

/* ── what the drawing shows ───────────────────────────────────────────── */

export type Scene06 = {
  /** CLIP is on OUTPUT: the bench refuses, the screen shows no trace. */
  refused: boolean;
  /** The generator's own settings (open circuit), printed on it. */
  generator: { wave: 'sine'; freq: string; peak: string; offset: string; sourceOhms: string };
  /** The 50 Ω load across OUTPUT and REFERENCE: drawn dashed when not connected. */
  load: { connected: boolean; label: string };
  /** Where the reference clip sits; the probe tip is always on OUTPUT. */
  clip: 'reference' | 'output';
  probe: { factor: string; scopeSet: string; matched: boolean };
  screen: {
    timePerDiv: string;
    voltsPerDiv: string;
    coupling: 'DC' | 'AC';
    /** The whole screen's time (10 divisions). */
    screenTime: string;
    /** The trace, x in divisions 0 … 10, y in divisions above the center line (NOT clamped: beyond ±4 is off
     *  the screen and the drawing clips it at the frame). Empty when refused. */
    xDiv: number[];
    yDiv: number[];
    offScreen: boolean;
    /** Level marks for the drawing: the trace's top, bottom and middle (signed, as the lesson writes them) and its
     *  peak above its middle. NO_READING when refused. */
    max: string;
    min: string;
    mid: string;
    peak: string;
    /** Division counts the drawing (and the guide's words) use; all 0 when refused except the fixed screen size. */
    divisions: { wide: number; edge: number; tall: number; perCycle: number; center: number; top: number; bottom: number; cycles: number };
  };
  /** The scope screen as the panels kit draws it (ScopePanel's props): CH1's samples in displayed volts (the trace's
   *  divisions × VOLTS / DIV), evenly spaced over the 10 divisions; no samples (no line) while the bench refuses. */
  scopePanel: {
    traces: { id: string; label: string; samples: number[]; voltsPerDiv: number; zeroDiv: number; ink: 'a' }[];
    timePerDiv: number;
    /** The time base as TIME / DIV's key writes it ("0.2 ms/div"), so the screen, the key and the cards agree. */
    timeBaseText: string;
    caption: string;
  };
  /** The generator, the load, the probe and the clip as the schematic kit draws them (lesson06Layout.ts). */
  sheet: Sheet;
};

export type Model06 = {
  states: string[];
  refused?: boolean;
  bezel: BezelItem[];
  summary: string;
  keyHere?: boolean[];
  scene: Scene06;
};

/** The probe-tip signal (generator into LOAD) and the scope settings for the present values. */
export function signalAndSettings06(v: BenchValues): { signal: SignalParams; settings: ScopeSettings } | null {
  const loadOpen = pick(v, 'load') !== 'ohm_50';
  const g = generatorOutput({
    openCircuitPeak: GEN_PEAK_06,
    sourceOhms: GEN_SOURCE_OHMS,
    ...(loadOpen ? { open: true } : { loadOhms: LOAD_OHMS_06 }),
    openCircuitOffset: pick(v, 'offset') === 'plus_2v' ? GEN_OFFSET_06 : 0,
  });
  if (!g.ok) return null;
  const pair = PROBE_PAIR[pick(v, 'probe')] ?? PROBE_PAIR.x1_set_x1!;
  const settings: ScopeSettings = {
    timePerDiv: TIME_DIV_S[pick(v, 'time_div')] ?? 0.001,
    channel: { voltsPerDiv: VOLTS_DIV_V[pick(v, 'volts_div')] ?? 2, coupling: pick(v, 'coupling') === 'ac' ? 'ac' : 'dc', probe: pair.probe, scopeSet: pair.scopeSet },
    trigger: { level: 0, slope: 'rising' },
    clipAt: pick(v, 'clip') === 'output' ? 'output' : 'reference',
    referencePoint: 'reference',
  };
  return { signal: { wave: 'sine', freq: GEN_FREQ_06, peak: g.loadedPeak, offset: g.loadedOffset }, settings };
}

/** scopeView with the trigger at the displayed wave's middle (two calls). */
function viewAtMiddle(signal: SignalParams, settings: ScopeSettings): { view: ScopeView; settings: ScopeSettings } | null {
  const first = scopeView(signal, settings);
  if (!first.ok) return null;
  const s2: ScopeSettings = { ...settings, trigger: { level: first.displayedOffset, slope: 'rising' } };
  const view = scopeView(signal, s2);
  return view.ok ? { view, settings: s2 } : null;
}

/** The KEY lines whose symbol is in the drawing (LESSON_06.figure.key order): all of them, but no trace while the
 *  bench refuses. */
const KEY_HERE_06 = (trace: boolean): boolean[] => [true, true, trace, true, true, true, true, true, true, true];

const CYCLE_STATE: Readonly<Record<string, string>> = { '1_ms': 'e06_cycles_10', '0_5_ms': 'e06_cycles_5', '0_2_ms': 'e06_cycles_2', '0_1_ms': 'e06_cycles_1' };

/** Settings → what the page shows (total and pure). */
export function model06(v: BenchValues): Model06 {
  const ss = signalAndSettings06(v);
  const tpd = TIME_DIV_S[pick(v, 'time_div')] ?? 0.001;
  const vpd = VOLTS_DIV_V[pick(v, 'volts_div')] ?? 2;
  const pair = PROBE_PAIR[pick(v, 'probe')] ?? PROBE_PAIR.x1_set_x1!;
  const loadOpen = pick(v, 'load') !== 'ohm_50';
  const offsetOn = pick(v, 'offset') === 'plus_2v';
  const dc = pick(v, 'coupling') !== 'ac';
  const got = ss ? viewAtMiddle(ss.signal, ss.settings) : null;
  const clip = pick(v, 'clip') === 'output' ? 'output' : 'reference';

  const base = {
    generator: {
      wave: 'sine' as const,
      freq: fmtHertz(GEN_FREQ_06),
      peak: fmtVolts(GEN_PEAK_06),
      offset: offsetOn ? signedVolts(GEN_OFFSET_06) : fmtVolts(0),
      sourceOhms: fmtOhms(GEN_SOURCE_OHMS),
    },
    load: { connected: !loadOpen, label: fmtOhms(LOAD_OHMS_06) },
    clip: clip as Scene06['clip'],
    probe: { factor: pair.probe === 'x10' ? '×10' : '×1', scopeSet: pair.scopeSet === 'x10' ? '×10' : '×1', matched: pair.probe === pair.scopeSet },
  };
  const hookup = { loadConnected: !loadOpen, loadLabel: base.load.label, freq: base.generator.freq, probeWord: `${base.probe.factor} PROBE`, clip: base.clip };
  const screenBase = {
    timePerDiv: msLabel(tpd),
    voltsPerDiv: vLabel(vpd),
    coupling: (dc ? 'DC' : 'AC') as 'DC' | 'AC',
    screenTime: fmtSeconds(10 * tpd),
  };

  if (!got || !ss) {
    // CLIP on OUTPUT (scope.ts clip_not_on_reference): the refusal, nothing on the screen.
    const bezel: BezelItem[] = [
      { k: 'PK-PK', v: NO_READING, vA11y: 'Peak to peak: no reading' },
      { k: 'RMS', v: NO_READING, vA11y: 'RMS: no reading', flex: RMS_FLEX_06 },
      { k: 'PERIOD', v: NO_READING, vA11y: 'Period: no reading' },
      { k: 'FREQ', v: NO_READING, vA11y: 'Frequency: no reading' },
    ];
    return {
      states: ['e06_clip_refused'],
      refused: true,
      bezel,
      summary: 'The scope’s reference clip is on the generator’s OUTPUT terminal. The bench refuses this, so the screen shows no trace and no reading.',
      keyHere: KEY_HERE_06(false),
      scene: {
        refused: true,
        ...base,
        scopePanel: { traces: [{ id: 'ch1', label: 'CH1', samples: [], voltsPerDiv: vpd, zeroDiv: 0, ink: 'a' }], timePerDiv: tpd, timeBaseText: `${msLabel(tpd)}/div`, caption: 'NO TRACE, CLIP ON OUTPUT' },
        sheet: hookupSheet06(hookup),
        screen: {
          ...screenBase,
          xDiv: [],
          yDiv: [],
          offScreen: false,
          max: NO_READING,
          min: NO_READING,
          mid: NO_READING,
          peak: NO_READING,
          divisions: { wide: 10, edge: 4, tall: 0, perCycle: 0, center: 0, top: 0, bottom: 0, cycles: 0 },
        },
      },
    };
  }

  const sv = got.view;
  const tr = scopeTrace(ss.signal, got.settings, TRACE_POINTS_06);
  const xDiv = tr.ok ? Array.from(tr.xDiv) : [];
  const yDiv = tr.ok ? Array.from(tr.yDiv) : [];

  // States, most important first (at most 3): off screen; what the readings mean; the size; the cycles.
  const states: string[] = [];
  if (sv.clippedOnScreen) states.push('e06_off_screen');
  if (sv.readingError === 'reads_ten_times_small' && loadOpen) states.push('e06_probe_low');
  else if (sv.readingError === 'reads_ten_times_large' && loadOpen) states.push('e06_probe_high');
  else if (!sv.probeMatched && !loadOpen) states.push('e06_probe_mismatch_load');
  else if (sv.probeMatched) {
    if (!loadOpen) states.push(offsetOn && dc ? 'e06_load_50_offset' : 'e06_load_50');
    else {
      if (pick(v, 'probe') === 'x10_set_x10') states.push('e06_probe_matched');
      states.push(offsetOn ? (dc ? 'e06_offset_dc' : 'e06_offset_ac') : 'e06_readings');
    }
  }
  if (!sv.clippedOnScreen && sv.probeMatched && loadOpen) {
    if (vpd === 2) states.push('e06_size_small');
    else if (vpd === 1 || vpd === 0.5) states.push('e06_size_good');
  }
  states.push(CYCLE_STATE[pick(v, 'time_div')] ?? 'e06_cycles_10');
  // The page takes 1 to 3 states, most important first; the cycle count is the least important.
  const shown = states.slice(0, 3);

  const pp = fmtVolts(sv.displayedPeakToPeak);
  const rms = fmtVolts(sv.displayedRms);
  const per = fmtSeconds(sv.periodSeconds);
  const freq = fmtHertz(GEN_FREQ_06);
  const bezel: BezelItem[] = [
    { k: 'PK-PK', v: pp, vA11y: `Peak to peak ${spoken(pp)}` },
    { k: 'RMS', v: rms, vA11y: `RMS ${spoken(rms)}`, flex: RMS_FLEX_06 },
    { k: 'PERIOD', v: per, vA11y: `Period ${spoken(per)}` },
    { k: 'FREQ', v: freq, vA11y: `Frequency ${spoken(freq)}` },
  ];

  const scene: Scene06 = {
    refused: false,
    ...base,
    scopePanel: {
      traces: [{ id: 'ch1', label: 'CH1', samples: yDiv.map((y) => y * vpd), voltsPerDiv: vpd, zeroDiv: 0, ink: 'a' }],
      timePerDiv: tpd,
      timeBaseText: `${msLabel(tpd)}/div`,
      caption: `${screenBase.coupling} COUPLING, SCOPE ${base.probe.scopeSet}`,
    },
    sheet: hookupSheet06(hookup),
    screen: {
      ...screenBase,
      xDiv,
      yDiv,
      offScreen: sv.clippedOnScreen,
      max: signedVolts(sv.displayedMax),
      min: signedVolts(sv.displayedMin),
      mid: signedVolts(sv.displayedOffset),
      peak: fmtVolts(sv.displayedPeak),
      divisions: {
        wide: 10,
        edge: 4,
        tall: sv.divisionsTall,
        perCycle: sv.divisionsPerCycle,
        center: sv.offsetDivisions,
        top: sv.maxDivisions,
        bottom: sv.minDivisions,
        cycles: sv.cyclesOnScreen,
      },
    },
  };

  const loadWords = loadOpen ? 'with nothing else connected' : 'with the 50 Ω load across the generator’s output';
  const summary =
    `The generator’s OUTPUT goes to the ${base.probe.factor} probe and its REFERENCE to the scope’s clip, ${loadWords}; the scope is set to ${base.probe.scopeSet}, ${dc ? 'DC' : 'AC'} coupling, ${screenBase.timePerDiv} and ${screenBase.voltsPerDiv} per division. ` +
    `The trace runs from ${scene.screen.min} to ${scene.screen.max}${sv.clippedOnScreen ? ' and part of the trace is off the screen' : ''}. ` +
    `Peak to peak ${spoken(pp)}, RMS ${spoken(rms)}, period ${spoken(per)}.`;

  return { states: shown, bezel, summary, keyHere: KEY_HERE_06(true), scene };
}
