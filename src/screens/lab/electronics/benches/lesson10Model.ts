/**
 * Electronics Workbench lab, Lesson 10 (inductors and transformers): the PURE
 * half of the bench. Settings → the lesson's true states, the readouts, the
 * spoken summary and a plain-data SCENE. Node-loadable, no React.
 *
 * The lesson's model (data/lesson10.ts header): a 1 V RMS source with a
 * current limit (SOURCE AC = a sine at FREQ; STEADY DC = 1 V that does not
 * change) feeds PART INDUCTOR, an ideal 10 mH inductor (engine/reactance.ts
 * inductorOnSource), or PART TRANSFORMER, an ideal 2 to 1 transformer with
 * LOAD OPEN or 600 Ω on the secondary (reactance.ts transformer). Steady DC
 * into either part = the current limit holds the current: a warning state and
 * NO_READING, never a number. The transformer's SEC trace shows one switch-on
 * pulse and then 0 V on steady DC (reactance.ts secondaryTrace). PART and LOAD
 * change the circuit (locked while POWER is ON); LOAD does nothing with PART
 * INDUCTOR and FREQ does nothing on STEADY DC (both locked with the reason).
 * With POWER OFF the readouts that need a signal (REACTANCE, Z IN) show no
 * reading; every voltage and current reads 0.
 * LOCKS (lead's ruling 4, 2026-12-14): PART and LOAD are refused while POWER
 * is ON in the words of state e10_refused_power_on.
 *
 * THE DRAWING (pass 2): the schematic (a kit Sheet) and, with PART
 * TRANSFORMER, a small scope of the secondary voltage (ScopePanel: the
 * engine's own samples, spaced over the screen's 10 divisions as
 * secondaryTrace spaces them). The transformer's two sides share no wire and
 * no reference symbol: the kit joins every REF symbol into one node, so REF is
 * drawn on the primary side only. On STEADY DC the scope's caption says the
 * pulse's timing is not measured (the switch-on pulse is an illustration).
 */
import type { BezelItem } from '../../rack/rackTypes';
import { isPowered, pick, type BenchValues, type DockControl } from '../bench/benchTypes.ts';
import { NO_READING, fmtHenries, fmtHertz, fmtWatts, sig } from '../engine/fmt.ts';
import { inductorOnSource, secondaryTrace, transformer, type XfmrInput } from '../engine/reactance.ts';
import type { Sheet, SheetPart, SheetTag, SheetWire } from '../art/schematic/sheet.ts';
import { LESSON_10 } from '../data/lesson10.ts';
import { FLEX_C1, MIN_H_C1, amps, captionOf, microAmps, ohms, spoken, volts, type ModelOut, type PanelPlan, type ScopeSpec, type Trace } from './lesson08Model.ts';

export const SOURCE_V_10 = 1;
export const L_10 = 10e-3;
export const TURNS_10 = { np: 2, ns: 1 } as const;
export const LOAD_OHMS_10 = 600;
const FREQ_HZ: Readonly<Record<string, number>> = { hz100: 100, khz1: 1000 };
/** Readout tint for a value the current limit is holding (an alert). */
export const LIMIT_TINT_10 = '#ff6b5e';

export const START_10: BenchValues = { power: 'off', part: 'inductor', freq: 'khz1', source: 'ac', load: 'r600' };

/** A PART or LOAD change with POWER ON is refused, in the words of state e10_refused_power_on. */
const POWER_ON_10 = captionOf(LESSON_10, 'e10_refused_power_on');

export const CONTROLS_10: readonly DockControl[] = [
  {
    id: 'power',
    kind: 'keys',
    options: [
      { id: 'off', label: 'OFF' },
      { id: 'on', label: 'ON' },
    ],
  },
  {
    id: 'part',
    kind: 'keys',
    lockedWhen: (v) => (isPowered(v) ? POWER_ON_10 : null),
    options: [
      { id: 'inductor', label: 'INDUCTOR' },
      { id: 'transformer', label: 'TRANSFORMER' },
    ],
  },
  {
    id: 'freq',
    kind: 'keys',
    lockedWhen: (v) => (pick(v, 'source') === 'dc' ? 'FREQ sets the AC source. STEADY DC has no frequency: pick SOURCE AC first.' : null),
    options: [
      { id: 'hz100', label: '100 Hz' },
      { id: 'khz1', label: '1 kHz' },
    ],
  },
  {
    id: 'source',
    kind: 'keys',
    options: [
      { id: 'ac', label: 'AC' },
      { id: 'dc', label: 'STEADY DC' },
    ],
  },
  {
    id: 'load',
    kind: 'keys',
    lockedWhen: (v) =>
      pick(v, 'part') !== 'transformer' ? 'LOAD sits on the transformer’s secondary. Pick PART TRANSFORMER first.' : isPowered(v) ? POWER_ON_10 : null,
    options: [
      { id: 'open', label: 'OPEN' },
      { id: 'r600', label: '600 Ω' },
    ],
  },
];

export const ANCHORS_10: readonly string[] = ['drawing'];

export type Scene10 = {
  part: 'inductor' | 'transformer';
  /** Top to bottom: the circuit (the guide's `drawing`), then the small SEC trace with PART TRANSFORMER. */
  panels: readonly PanelPlan[];
  powered: boolean;
  /** The source symbol: a circle with a wave (AC) or a circle with + and − (STEADY DC); its setting's labels; and
   *  whether its current limit is holding the current now (draw the limit marker lit, with the word LIMIT). */
  source: { kind: 'ac' | 'dc'; voltsLabel: string; freqLabel: string | null; limiting: boolean };
  /** PART INDUCTOR: the 10 mH coil straight across the source. */
  inductor: null | { label: string; reactanceLabel: string; currentLabel: string };
  /** PART TRANSFORMER: PRI coil, the core (two straight lines), SEC coil, no wire between the two sides, the 2:1
   *  label, and the load on the secondary. Every label is the readout's own text. */
  transformer: null | {
    ratioLabel: string;
    load: { open: true } | { open: false; label: string };
    pri: { voltsLabel: string; ampsLabel: string; powerLabel: string | null };
    sec: { voltsLabel: string; ampsLabel: string; powerLabel: string | null };
    zInLabel: string;
  };
  /** The secondary voltage over time (volts against milliseconds), PART TRANSFORMER only: the numbers behind the
   *  scope panel's trace. On STEADY DC it carries
   *  the switch-on pulse (marked at `switchOnMs`, an illustration of its width) and then 0 V. */
  trace: null | (Trace & { label: string; switchOnMs: number | null; illustrative: boolean });
  /** The warning the drawing marks on the shorted part, or null. */
  warning: null | 'source_shorted' | 'primary_limited';
  /** "0 V", the reference point of each side. */
  reference: { label: string };
};

/** The KEY's lines (data/lesson10.ts figure.key), by what each names. */
export const KEY_10 = { source: 0, coil: 1, core: 2, pri: 3, sec: 4, ratio: 5, rl: 6, ref: 7, trace: 8 } as const;
const KEY_LINES_10 = 9;
/** The SEC scope: 200 mV per division (the 707.1 mV peak spans 3.5 divisions; the 500 mV pulse 2.5). */
export const SEC_VOLTS_PER_DIV_10 = 0.2;

/* ── the schematic (grid units; art/schematic/sheet.ts has the pin table) ── */

const SHEET_10 = { cols: 15, rows: 7 } as const;

function sourcePart(s: Scene10['source']): SheetPart {
  return { id: 'src', kind: s.kind === 'dc' ? 'source_dc' : 'source_ac', at: { x: 1, y: 3 }, value: s.freqLabel ? `${s.voltsLabel} ${s.freqLabel}` : s.voltsLabel };
}
const limitTag = (s: Scene10['source']): SheetTag[] => (s.limiting ? [{ at: { x: 2.5, y: 1 }, text: 'CURRENT LIMIT', kind: 'note', side: 'above' }] : []);

export function sheet10(s: Pick<Scene10, 'part' | 'source' | 'inductor' | 'transformer' | 'reference'>): Sheet {
  const parts: SheetPart[] = [sourcePart(s.source)];
  const wires: SheetWire[] = [];
  const tags: SheetTag[] = [...limitTag(s.source)];
  if (s.part === 'inductor') {
    // the coil straight across the source; turned 90°: a at the top, b at the bottom
    parts.push({ id: 'l', kind: 'inductor', at: { x: 5, y: 3 }, rot: 90, value: s.inductor?.label ?? '' }, { id: 'ref', kind: 'reference', at: { x: 3, y: 6 } });
    wires.push(
      { id: 'w_top', net: 'top', pts: [{ x: 1, y: 2 }, { x: 1, y: 1 }, { x: 5, y: 1 }, { x: 5, y: 2 }] },
      { id: 'w_bot', net: 'ref', pts: [{ x: 1, y: 4 }, { x: 1, y: 5 }, { x: 5, y: 5 }, { x: 5, y: 4 }] },
    );
    tags.push({ at: { x: 4, y: 5 }, text: s.reference.label, kind: 'volts', side: 'below' });
    return { cols: 7, rows: SHEET_10.rows, parts, wires, tags };
  }
  const t = s.transformer!;
  // the source at x 1, the primary's pins at x 6 (five cells on: room for the source's "1 V 100 Hz" on a 338-wide
  // panel), the secondary's at x 10, the load at x 13
  parts.push({ id: 'x', kind: 'transformer', at: { x: 8, y: 3 }, value: t.ratioLabel }, { id: 'ref', kind: 'reference', at: { x: 3, y: 6 } });
  wires.push(
    { id: 'w_p1', net: 'p1', pts: [{ x: 1, y: 2 }, { x: 1, y: 1 }, { x: 6, y: 1 }, { x: 6, y: 2 }] },
    { id: 'w_p2', net: 'ref', pts: [{ x: 1, y: 4 }, { x: 1, y: 5 }, { x: 6, y: 5 }, { x: 6, y: 4 }] },
  );
  if (t.load.open) {
    parts.push({ id: 'o1', kind: 'terminal', at: { x: 13, y: 1 } }, { id: 'o2', kind: 'terminal', at: { x: 13, y: 5 } });
    wires.push(
      { id: 'w_s1', net: 's1', pts: [{ x: 10, y: 2 }, { x: 10, y: 1 }, { x: 13, y: 1 }] },
      { id: 'w_s2', net: 's2', pts: [{ x: 10, y: 4 }, { x: 10, y: 5 }, { x: 13, y: 5 }] },
    );
  } else {
    parts.push({ id: 'rl', kind: 'resistor', at: { x: 13, y: 3 }, rot: 90, name: 'RL', value: t.load.label });
    wires.push(
      { id: 'w_s1', net: 's1', pts: [{ x: 10, y: 2 }, { x: 10, y: 1 }, { x: 13, y: 1 }, { x: 13, y: 2 }] },
      { id: 'w_s2', net: 's2', pts: [{ x: 10, y: 4 }, { x: 10, y: 5 }, { x: 13, y: 5 }, { x: 13, y: 4 }] },
    );
  }
  tags.push({ at: { x: 6, y: 1.5 }, text: 'PRI', kind: 'name', side: 'right' }, { at: { x: 10, y: 1.5 }, text: 'SEC', kind: 'name', side: 'left' });
  return { ...SHEET_10, parts, wires, tags };
}

function secScope(tr: NonNullable<Scene10['trace']>, dc: boolean, freqLabel: string): ScopeSpec {
  return {
    traces: [{ id: 'sec', label: 'CH1 SEC', samples: tr.y, voltsPerDiv: SEC_VOLTS_PER_DIV_10, zeroDiv: 0, ink: 'a' }],
    timePerDiv: tr.xMax / 1000 / 10,
    caption: dc ? 'TIMING NOT MEASURED' : freqLabel,
  };
}

function secTrace(input: XfmrInput, freq: number, powered: boolean): Scene10['trace'] {
  const p = { ...TURNS_10, input, freq, n: 240 };
  const t = secondaryTrace({ ...p, primaryVolts: powered ? SOURCE_V_10 : 0 });
  const full = secondaryTrace({ ...p, primaryVolts: SOURCE_V_10 });
  if (!t.ok || !full.ok) return null;
  const scale = full.peakVolts * 1.2;
  return {
    x: Array.from(t.t, (s) => s * 1000),
    y: Array.from(t.volts),
    xMin: 0,
    xMax: t.tEnd * 1000,
    yMin: -scale,
    yMax: scale,
    label: 'SEC',
    switchOnMs: t.switchOnAt === null ? null : t.switchOnAt * 1000,
    illustrative: t.illustrative,
  };
}

export function model10(v: BenchValues): ModelOut<Scene10> {
  const powered = isPowered(v);
  const part = pick(v, 'part') === 'transformer' ? 'transformer' : 'inductor';
  const dc = pick(v, 'source') === 'dc';
  const input: XfmrInput = dc ? 'steady_dc' : 'ac';
  const freq = FREQ_HZ[pick(v, 'freq')] ?? Number.NaN;
  const loadOpen = pick(v, 'load') !== 'r600';
  const srcV = powered ? SOURCE_V_10 : 0;
  const reference = { label: volts(0) };
  const sourceScene = (limiting: boolean): Scene10['source'] => ({
    kind: dc ? 'dc' : 'ac',
    voltsLabel: volts(SOURCE_V_10),
    freqLabel: dc ? null : fmtHertz(freq),
    limiting,
  });
  const keyHere = new Array<boolean>(KEY_LINES_10).fill(true);
  const freqWords = dc ? 'STEADY DC' : `AC at ${fmtHertz(freq)}`;
  const powerWords = powered ? 'POWER is ON' : 'POWER is OFF';

  if (part === 'inductor') {
    keyHere[KEY_10.core] = keyHere[KEY_10.pri] = keyHere[KEY_10.sec] = keyHere[KEY_10.ratio] = keyHere[KEY_10.rl] = keyHere[KEY_10.trace] = false;
    const d = inductorOnSource({ L: L_10, volts: srcV, input, freq });
    const states: string[] = [];
    let reactance = NO_READING;
    let current = NO_READING;
    let limiting = false;
    if (d.ok) {
      if (!powered) {
        states.push('e10_off');
        current = amps(0);
      } else if (d.shorted) {
        states.push('e10_inductor_dc');
        reactance = ohms(d.reactanceOhms);
        limiting = true;
      } else {
        states.push(freq === 100 ? 'e10_inductor_100' : 'e10_inductor_1k');
        reactance = ohms(d.reactanceOhms);
        current = amps(d.amps ?? Number.NaN);
      }
    }
    const bezel: BezelItem[] = [
      { k: 'REACTANCE', kNarrow: 'XL', v: reactance, vA11y: `Reactance ${reactance === NO_READING ? 'no reading: the source is off' : spoken(reactance)}` },
      limiting
        ? { k: 'I', v: NO_READING, vA11y: 'I no reading: the current limit is holding the current', tint: LIMIT_TINT_10 }
        : { k: 'I', v: current, vA11y: `I ${spoken(current)} through the inductor` },
    ];
    const reads = !powered
      ? 'No current flows.'
      : limiting
        ? 'The inductor is a plain wire to steady DC and shorts the source: REACTANCE reads 0 Ω and the current limit holds the current, so I shows no reading.'
        : `REACTANCE reads ${reactance} and I reads ${current}.`;
    return {
      states,
      bezel,
      summary: `The 1 V source, ${freqWords}, feeds the ${fmtHenries(L_10)} inductor. ${powerWords}. ${reads}`,
      keyHere,
      scene: {
        part,
        panels: [{ id: 'circuit', art: 'schematic', flex: FLEX_C1.schematic, minH: MIN_H_C1[10].schematic, anchor: 'drawing', sheet: sheet10({ part, source: sourceScene(limiting), inductor: { label: fmtHenries(L_10), reactanceLabel: reactance, currentLabel: current }, transformer: null, reference }) }],
        powered,
        source: sourceScene(limiting),
        inductor: { label: fmtHenries(L_10), reactanceLabel: reactance, currentLabel: limiting ? NO_READING : current },
        transformer: null,
        trace: null,
        warning: limiting ? 'source_shorted' : null,
        reference,
      },
    };
  }

  // PART TRANSFORMER
  if (loadOpen) keyHere[KEY_10.rl] = false;
  const t = transformer(loadOpen ? { ...TURNS_10, primaryVolts: srcV, open: true, input } : { ...TURNS_10, primaryVolts: srcV, loadOhms: LOAD_OHMS_10, input });
  const states: string[] = [];
  let pri = { v: NO_READING, a: NO_READING, p: null as string | null };
  let sec = { v: NO_READING, a: NO_READING, p: null as string | null };
  let zIn = NO_READING;
  let limiting = false;
  if (t.ok) {
    if (!powered) {
      states.push('e10_off');
      pri = { v: volts(0), a: microAmps(0), p: null };
      sec = { v: volts(0), a: microAmps(0), p: null };
    } else if (dc) {
      states.push('e10_transformer_dc');
      limiting = true;
      // FX3 (EX-C-011): a source in current limit cannot hold its 1 V across a near-short winding; the volts left
      // depend on the winding's resistance, which the ideal model leaves out. So PRI shows no reading for its
      // voltage as for its current, and SEC's 0 V no longer sits beside a "1 V" that breaks the turns rule.
      pri = { v: NO_READING, a: NO_READING, p: null };
      sec = { v: volts(t.secondaryVolts), a: microAmps(t.secondaryAmps ?? Number.NaN), p: null };
    } else {
      states.push(loadOpen ? 'e10_transformer_open' : 'e10_transformer_600', 'e10_transformer_freq');
      pri = { v: volts(t.primaryVolts), a: microAmps(t.primaryAmps ?? Number.NaN), p: t.powerIn === null || loadOpen ? null : fmtWatts(t.powerIn) };
      sec = { v: volts(t.secondaryVolts), a: microAmps(t.secondaryAmps ?? Number.NaN), p: t.powerOut === null || loadOpen ? null : fmtWatts(t.powerOut) };
      zIn = 'ohms' in t.reflected ? ohms(t.reflected.ohms) : NO_READING;
    }
  }
  const zWhy = !powered ? 'no reading: the source is off' : dc ? 'no reading: steady DC' : loadOpen ? 'no reading: nothing is connected to the secondary' : spoken(zIn);
  const bezel: BezelItem[] = [
    limiting
      ? { k: 'PRI', v: NO_READING, sub: NO_READING, vA11y: 'Primary no reading: the current limit is holding it', tint: LIMIT_TINT_10 }
      : { k: 'PRI', v: pri.v, sub: pri.a, vA11y: `Primary ${spoken(pri.v)} and ${spoken(pri.a)}` },
    { k: 'SEC', v: sec.v, sub: sec.a, vA11y: `Secondary ${spoken(sec.v)} and ${spoken(sec.a)}` },
    { k: 'Z IN', v: zIn, vA11y: `Z in ${zWhy}` },
  ];
  const loadWords = loadOpen ? 'nothing on the secondary (LOAD OPEN)' : `a ${ohms(LOAD_OHMS_10)} load on the secondary`;
  const reads = !powered
    ? 'No current flows and every voltage reads 0 V.'
    : dc
      ? `The secondary showed one short pulse at switch-on and now reads ${sec.v}. The current limit is holding the primary current; this ideal bench shows no reading for PRI.`
      : `PRI reads ${pri.v} and ${pri.a}. SEC reads ${sec.v} and ${sec.a}. Z IN ${zIn === NO_READING ? 'shows no reading' : `reads ${zIn}`}.`;
  const xf: NonNullable<Scene10['transformer']> = {
    ratioLabel: `${sig(TURNS_10.np)}:${sig(TURNS_10.ns)}`,
    load: loadOpen ? { open: true } : { open: false, label: ohms(LOAD_OHMS_10) },
    pri: { voltsLabel: pri.v, ampsLabel: limiting ? NO_READING : pri.a, powerLabel: pri.p },
    sec: { voltsLabel: sec.v, ampsLabel: sec.a, powerLabel: sec.p },
    zInLabel: zIn,
  };
  const trace = secTrace(input, Number.isFinite(freq) ? freq : 1000, powered);
  const src = sourceScene(limiting);
  const sheet = sheet10({ part, source: src, inductor: null, transformer: xf, reference });
  const panels: PanelPlan[] = [{ id: 'circuit', art: 'schematic', flex: FLEX_C1.schematic, minH: MIN_H_C1[10].schematic, anchor: 'drawing', sheet }];
  if (trace) panels.push({ id: 'sec_trace', art: 'scope', flex: FLEX_C1.lower, minH: MIN_H_C1[10].scope, scope: secScope(trace, dc, fmtHertz(Number.isFinite(freq) ? freq : 1000)) });
  else keyHere[KEY_10.trace] = false;
  return {
    states,
    bezel,
    summary: `The 1 V source, ${freqWords}, feeds the primary of the 2 to 1 transformer, with ${loadWords}. ${powerWords}. ${reads}${
      dc && powered ? ' The scope draws the pulse’s shape as an illustration: its timing is not measured.' : ''
    }`,
    keyHere,
    scene: { part, panels, powered, source: src, inductor: null, transformer: xf, trace, warning: limiting ? 'primary_limited' : null, reference },
  };
}
