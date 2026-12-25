/**
 * Electronics Workbench Lab — Lesson 5 (the multimeter and cable testing):
 * the PURE half of the bench. Settings → what the page shows. Node-loadable,
 * zero React. Builder BENCH-B, 2026-12-14 (brief EW_BRIEF_BENCH_MODEL.md).
 *
 * Every number comes from the engines: the loop is a network.ts circuit read
 * by meter.ts `readMeter`; the cable is cable.ts `cableCircuit` (0 Ω wires,
 * the lesson's MODEL line) read by the same meter. The model only applies the
 * lesson header's refusal rules, IN ITS PRIORITY ORDER, before it asks the
 * meter for a number:
 *   1. RED LEAD in the A JACK with PROBES across the source or R1 and POWER ON
 *      (whatever METER says): e05_short. With POWER OFF and METER on A DC the
 *      same probes read 0 mA: e05_a_across_off (nothing flows yet; POWER ON
 *      would make the short).
 *   2. Circuit changes with POWER ON: never shown, the dock LOCKS them
 *      (PROBES and PARALLEL R2 are circuit controls; RED LEAD is locked while
 *      POWER is ON and the meter is IN SERIES).
 *   3. Ω or BEEP with POWER ON on the loop: e05_ohm_powered.
 *   4. The mode and the red lead's jack do not match: e05_jack_mismatch.
 *
 * THE LOOP (network.ts parts, solved as drawn): source v1 (+ on net p, − on
 * net ref, 5 V), switch s1 (p to s, closed only with POWER ON), the loop wire
 * "gap" (s to r_top: a wire, or an OPEN part when PROBES is IN SERIES and the
 * meter fills the gap), R1 1 kΩ (r_top to ref), R2 1 kΩ (r_top to ref, only
 * with PARALLEL R2 IN). The meter's probes: ACROSS SOURCE = red p, black ref;
 * ACROSS RESISTOR = red r_top, black ref; IN SERIES = red s, black r_top (on
 * A DC, or with the red lead in the A JACK, the meter closes the gap:
 * readMeter inSeriesAt 'gap').
 * THE CABLE: near end = cable.ts end A, far end = end B; letters A to E =
 * bridge_2_3, good, intermittent_pin3, open_pin2, swap_2_3 (never named on
 * screen). Probed with POWER never involved (powered: false).
 */
import type { BezelItem } from '../../rack/rackTypes';
import { POWER_LOCK_REASON, isPowered, pick, type BenchValues, type DockControl } from '../bench/benchTypes.ts';
import { cableCircuit, type CableCondition } from '../engine/cable.ts';
import { NO_READING, fmtAmps, fmtVolts, fmtOhms } from '../engine/fmt.ts';
import { readMeter, type MeterConnection, type MeterMode, type MeterResult, type RedJack } from '../engine/meter.ts';
import { solveDc, type Circuit, type Part } from '../engine/network.ts';
import { junctions, type Sheet } from '../art/schematic/sheet.ts';
import { loopSheet05 } from './lesson05Layout.ts';

/* ── shared helper for the BENCH-B models: a readout in spoken words ─────── */

const UNIT_WORDS: Readonly<Record<string, [string, string]>> = {
  µV: ['microvolt', 'microvolts'],
  mV: ['millivolt', 'millivolts'],
  V: ['volt', 'volts'],
  µA: ['microamp', 'microamps'],
  mA: ['milliamp', 'milliamps'],
  A: ['amp', 'amps'],
  Ω: ['ohm', 'ohms'],
  kΩ: ['kilohm', 'kilohms'],
  MΩ: ['megohm', 'megohms'],
  µs: ['microsecond', 'microseconds'],
  ms: ['millisecond', 'milliseconds'],
  s: ['second', 'seconds'],
  Hz: ['hertz', 'hertz'],
  kHz: ['kilohertz', 'kilohertz'],
  MHz: ['megahertz', 'megahertz'],
  dB: ['decibel', 'decibels'],
};

/** A readout as a screen reader says it ("5 mA" → "5 milliamps"). */
export function spoken(display: string): string {
  if (display === NO_READING) return 'no reading';
  if (display === 'OL') return 'O L, beyond what the meter can show on this setting';
  if (display === 'BEEP') return 'beep';
  const m = /^([−+]?)(\d+(?:\.\d+)?) (\S+)$/.exec(display);
  const words = m ? UNIT_WORDS[m[3]!] : undefined;
  if (!m || !words) return display;
  const sign = m[1] === '−' ? 'minus ' : m[1] === '+' ? 'plus ' : '';
  return `${sign}${m[2]} ${m[2] === '1' ? words[0] : words[1]}`;
}

/** A voltage with its sign, as the lesson text writes a level on a trace ("+3 V", "−1 V", "0 V"). */
export function signedVolts(x: number): string {
  return x > 0 ? `+${fmtVolts(x)}` : fmtVolts(x);
}

/* ── settings ─────────────────────────────────────────────────────────── */

export const SOURCE_VOLTS_05 = 5;
export const R_OHMS_05 = 1000;
/** Lesson 5's cable: every whole wire and the bridge read 0 Ω (its MODEL line). */
export const CABLE_OHMS_05 = { conductorOhms: 0, bridgeOhms: 0 } as const;

export const START_05: BenchValues = {
  power: 'off',
  meter: 'off',
  red_lead: 'v_jack',
  probes: 'across_resistor',
  parallel: 'in',
  cable: 'a',
  flex: 'off',
};

export type MeterId = 'off' | 'v_dc' | 'a_dc' | 'ohm' | 'beep';
export type ProbesId =
  | 'across_source'
  | 'across_resistor'
  | 'in_series'
  | 'cable_1_1'
  | 'cable_2_2'
  | 'cable_3_3'
  | 'cable_1_2'
  | 'cable_1_3'
  | 'cable_2_3';
export type CableLetter = 'a' | 'b' | 'c' | 'd' | 'e';

const LOOP_PROBES: readonly string[] = ['across_source', 'across_resistor', 'in_series'];

/** Lock reasons (D75): CABLE and FLEX do nothing while PROBES is on the loop, PARALLEL R2 nothing while it is on the cable. */
export const CABLE_LOCK_05 = 'PROBES is on the loop, so no cable is being read. With POWER OFF, move PROBES to a CABLE position first.';
export const PARALLEL_LOCK_05 = 'PROBES is on the cable, so the loop is not being read. Move PROBES back to the loop first.';
const lockedOnLoop = (v: BenchValues): string | null => (LOOP_PROBES.includes(pick(v, 'probes')) ? CABLE_LOCK_05 : null);
const lockedOnCable = (v: BenchValues): string | null => (LOOP_PROBES.includes(pick(v, 'probes')) ? null : PARALLEL_LOCK_05);
export const CABLE_OF: Readonly<Record<CableLetter, CableCondition>> = {
  a: 'bridge_2_3',
  b: 'good',
  c: 'intermittent_pin3',
  d: 'open_pin2',
  e: 'swap_2_3',
};
const MODE_OF: Readonly<Record<MeterId, MeterMode>> = { off: 'off', v_dc: 'vdc', a_dc: 'adc', ohm: 'ohms', beep: 'beep' };
const DIAL_LABEL: Readonly<Record<MeterId, string>> = { off: 'OFF', v_dc: 'V DC', a_dc: 'A DC', ohm: 'Ω', beep: 'BEEP' };
const DIAL_WORDS: Readonly<Record<MeterId, string>> = { off: 'off', v_dc: 'V DC', a_dc: 'A DC', ohm: 'ohms', beep: 'BEEP' };

export const CONTROLS_05: readonly DockControl[] = [
  { id: 'power', kind: 'keys', options: [{ id: 'off', label: 'OFF' }, { id: 'on', label: 'ON' }] },
  {
    id: 'meter',
    kind: 'keys',
    options: [
      { id: 'off', label: 'OFF' },
      { id: 'v_dc', label: 'V DC' },
      { id: 'a_dc', label: 'A DC' },
      { id: 'ohm', label: 'Ω' },
      { id: 'beep', label: 'BEEP' },
    ],
  },
  {
    id: 'red_lead',
    kind: 'keys',
    options: [{ id: 'v_jack', label: 'VΩ JACK' }, { id: 'a_jack', label: 'A JACK' }],
    // Moving the red lead while the meter is IN SERIES changes the circuit (lesson rule 2).
    lockedWhen: (v) => (isPowered(v) && pick(v, 'probes') === 'in_series' ? POWER_LOCK_REASON : null),
  },
  {
    id: 'probes',
    kind: 'steps',
    // Into or out of IN SERIES opens or closes the loop (lesson rule 2); the lane passes IN SERIES between the
    // loop and the cable positions, so the whole control is a circuit control.
    circuit: true,
    options: [
      // `short`: the dock key is about 46 pt wide with this lesson's seven keys, and "ACROSS RESISTOR" showed as
      // "ACRO…" (browser, 2026-12-15). The short words are the ones the display's PROBES readout uses.
      { id: 'across_source', label: 'ACROSS SOURCE', short: 'SOURCE' },
      { id: 'across_resistor', label: 'ACROSS RESISTOR', short: 'R1' },
      { id: 'in_series', label: 'IN SERIES', short: 'SERIES' },
      { id: 'cable_1_1', label: 'CABLE 1 TO 1', short: '1 TO 1' },
      { id: 'cable_2_2', label: 'CABLE 2 TO 2', short: '2 TO 2' },
      { id: 'cable_3_3', label: 'CABLE 3 TO 3', short: '3 TO 3' },
      { id: 'cable_1_2', label: 'CABLE 1 TO 2', short: '1 TO 2' },
      { id: 'cable_1_3', label: 'CABLE 1 TO 3', short: '1 TO 3' },
      { id: 'cable_2_3', label: 'CABLE 2 TO 3', short: '2 TO 3' },
    ],
  },
  // D75: a control that changes nothing in the present view is locked with its reason. PARALLEL R2 acts only on the
  // loop; CABLE and FLEX act only on the cable (review EX-B-004, FX-2 2026-12-15).
  { id: 'parallel', kind: 'keys', circuit: true, lockedWhen: lockedOnCable, options: [{ id: 'out', label: 'OUT' }, { id: 'in', label: 'IN' }] },
  {
    id: 'cable',
    kind: 'keys',
    lockedWhen: lockedOnLoop,
    options: [
      { id: 'a', label: 'A' },
      { id: 'b', label: 'B' },
      { id: 'c', label: 'C' },
      { id: 'd', label: 'D' },
      { id: 'e', label: 'E' },
    ],
  },
  { id: 'flex', kind: 'keys', lockedWhen: lockedOnLoop, options: [{ id: 'off', label: 'OFF' }, { id: 'on', label: 'ON' }] },
];

/** Panels the lesson's guide points at (besides controls, readouts and the key). */
export const ANCHORS_05: readonly string[] = ['drawing'];

/* ── the circuit as drawn and solved ──────────────────────────────────── */

/** The loop for the present settings (network.ts parts; R2 only when PARALLEL R2 is IN). */
export function loopCircuit05(v: BenchValues): Circuit {
  const on = isPowered(v);
  const parts: Part[] = [
    { kind: 'source', id: 'v1', plus: 'p', minus: 'ref', volts: SOURCE_VOLTS_05 },
    { kind: 'switch', id: 's1', a: 'p', b: 's', closed: on },
    pick(v, 'probes') === 'in_series' ? { kind: 'open', id: 'gap', a: 's', b: 'r_top' } : { kind: 'wire', id: 'gap', a: 's', b: 'r_top' },
    { kind: 'resistor', id: 'r1', a: 'r_top', b: 'ref', ohms: R_OHMS_05 },
  ];
  if (pick(v, 'parallel') === 'in') parts.push({ kind: 'resistor', id: 'r2', a: 'r_top', b: 'ref', ohms: R_OHMS_05 });
  return { parts, reference: 'ref' };
}

const ACROSS: Readonly<Record<string, [string, string]>> = {
  across_source: ['p', 'ref'],
  across_resistor: ['r_top', 'ref'],
  in_series: ['s', 'r_top'],
};

/** Near-end pin and far-end pin of a cable position, or null on the loop. */
export function cablePins(probes: string): { near: 1 | 2 | 3; far: 1 | 2 | 3 } | null {
  const m = /^cable_([123])_([123])$/.exec(probes);
  return m ? { near: Number(m[1]) as 1 | 2 | 3, far: Number(m[2]) as 1 | 2 | 3 } : null;
}

/* ── what the drawing shows ───────────────────────────────────────────── */

export type Scene05 = {
  /** What the upper drawing shows: the loop (PROBES on the loop) or the XLR cable (PROBES on a cable position). */
  view: 'loop' | 'cable';
  loop: {
    /** The loop exactly as the engine solved it (network.ts parts). */
    circuit: Circuit;
    /** Value labels by part id: the source, R1 and R2 (R2's label also when it is drawn dashed). */
    labels: Readonly<Record<string, string>>;
    /** The values printed beside V1, R1 and R2 on the sheet (fmt.ts). */
    values: { v1: string; r1: string; r2: string };
    /** The loop as the schematic kit draws it (lesson05Layout.ts loopSheet05). */
    sheet: Sheet;
    /** R2 is drawn dashed beside R1: PARALLEL R2 is OUT, so R2 is not in `circuit`. */
    r2Dashed: boolean;
    sourceOn: boolean;
    switchClosed: boolean;
    /** The loop is opened at the part "gap" and the meter's leads fill the gap. */
    openedForMeter: boolean;
    /** Current in R1 and R2 (solveDc), a label beside each; absent when no current flows (R2's absent when R2 is out). */
    currents?: { r1: string; r2?: string };
  };
  meter: {
    /** The meter's screen: a reading, "OL", "BEEP", or NO_READING (blank or refused). */
    display: string;
    dial: MeterId;
    dialLabel: string;
    redJack: 'v_jack' | 'a_jack';
    /** The bench refuses the setup (the screen shows no number; the alert says why). */
    refused: boolean;
  };
  /** The meter as the panels kit draws it (MeterPanel's props): BEEP with a path shows display '' and the kit's
   *  sounding mark (beep: true, the word BEEP printed once, by the kit); no path shows OL. With beep the sub is at most
   *  8 characters. */
  meterPanel: { mode: MeterMode; display: string; sub?: string; redJack: RedJack; refused: boolean; beep: boolean };
  /** Where the probe tips touch: two nets of `loop.circuit`, or two pins of the cable. */
  probes: { on: 'loop'; red: string; black: string } | { on: 'cable'; nearPin: 1 | 2 | 3; farPin: 1 | 2 | 3 };
  /** The cable on the bench: its neutral letter and whether it is bent. Its fault is never drawn. */
  cable: { letter: string; flexed: boolean };
};

export type Model05 = {
  states: string[];
  refused?: boolean;
  bezel: BezelItem[];
  summary: string;
  keyHere?: boolean[];
  scene: Scene05;
};

const PANEL_SUB: Readonly<Record<MeterId, string>> = { off: '', v_dc: 'DC VOLTS', a_dc: 'DC AMPS', ohm: 'OHMS', beep: 'BEEP' };

/** MeterPanel's props for the present reading (lead ruling, pass 2: the kit prints BEEP once). */
function meterPanel05(meter: MeterId, red: 'v_jack' | 'a_jack', display: string, refused: boolean): Scene05['meterPanel'] {
  const redJack: RedJack = red === 'a_jack' ? 'amp' : 'v_ohm';
  const mode = MODE_OF[meter] ?? 'off';
  if (refused) return { mode, display: '', redJack, refused: true, beep: false };
  if (meter === 'off') return { mode, display: '', redJack, refused: false, beep: false };
  if (meter === 'beep' && display === 'BEEP') return { mode, display: '', sub: 'JOINED', redJack, refused: false, beep: true };
  return { mode, display, sub: PANEL_SUB[meter], redJack, refused: false, beep: false };
}

const REFUSED = new Set(['e05_short', 'e05_ohm_powered', 'e05_jack_mismatch']);

type Reading = { states: string[]; display: string; result?: MeterResult };

function loopReading(v: BenchValues, circuit: Circuit): Reading {
  const meter = pick(v, 'meter') as MeterId;
  const red = pick(v, 'red_lead');
  const probes = pick(v, 'probes');
  const powered = isPowered(v);
  const across = probes === 'across_source' || probes === 'across_resistor';
  const jack = red === 'a_jack' ? 'amp' : 'v_ohm';

  // Rule 1: the A JACK across the source or R1 (the engine refuses it: current_jack_across_source).
  if (red === 'a_jack' && across && powered) {
    const r = readMeter({ circuit, mode: 'adc', jack: 'amp', connection: { across: ACROSS[probes]! }, powered });
    return { states: ['e05_short'], display: NO_READING, result: r };
  }
  // The same probes with POWER OFF on A DC: the engine reads 0 mA (no source on); the short waits for POWER ON.
  if (red === 'a_jack' && across && meter === 'a_dc') {
    const r = readMeter({ circuit, mode: 'adc', jack: 'amp', connection: { across: ACROSS[probes]! }, powered });
    return { states: ['e05_a_across_off'], display: r.ok && r.kind === 'value' ? r.display : NO_READING, result: r };
  }
  if (meter === 'off') return { states: ['e05_meter_off'], display: NO_READING };

  const inSeries = probes === 'in_series';
  const connection: MeterConnection = inSeries && (meter === 'a_dc' || red === 'a_jack') ? { inSeriesAt: 'gap' } : { across: ACROSS[probes]! };
  const r = readMeter({ circuit, mode: MODE_OF[meter], jack, connection, powered });

  // Rule 3: Ω or BEEP on a powered loop (engine: ohms_on_powered).
  if ((meter === 'ohm' || meter === 'beep') && powered) return { states: ['e05_ohm_powered'], display: NO_READING, result: r };
  // Rule 4: the mode and the jack do not match (engine: wrong_jack_for_*).
  if ((meter === 'a_dc' && red === 'v_jack') || (meter !== 'a_dc' && red === 'a_jack')) {
    return { states: ['e05_jack_mismatch'], display: NO_READING, result: r };
  }
  if ((meter === 'ohm' || meter === 'beep') && probes === 'across_source') {
    return { states: ['e05_ohm_source'], display: NO_READING, result: r };
  }
  if (!r.ok || r.kind === 'none') return { states: ['e05_meter_off'], display: NO_READING, result: r }; // cannot happen (test)

  const display = meter === 'beep' ? (r.beep ? 'BEEP' : 'OL') : r.display;
  if (meter === 'v_dc') {
    const state = !powered ? 'e05_v_off' : probes === 'across_source' ? 'e05_v_source' : probes === 'across_resistor' ? 'e05_v_resistor' : 'e05_v_in_series';
    return { states: [state], display, result: r };
  }
  if (meter === 'a_dc') {
    const state = !powered ? 'e05_a_off' : pick(v, 'parallel') === 'in' ? 'e05_a_series_r2' : 'e05_a_series';
    return { states: [state], display, result: r };
  }
  // ohm / beep with POWER OFF: across R1, or across the gap in the loop.
  if (inSeries) return { states: ['e05_ohm_open_loop'], display, result: r };
  if (meter === 'beep') return { states: ['e05_beep_over_range'], display, result: r };
  return { states: [pick(v, 'parallel') === 'in' ? 'e05_ohm_r1_r2' : 'e05_ohm_r1'], display, result: r };
}

function cableReading(v: BenchValues): Reading {
  const meter = pick(v, 'meter') as MeterId;
  const red = pick(v, 'red_lead');
  const pins = cablePins(pick(v, 'probes'))!;
  if (meter === 'off') return { states: ['e05_meter_off'], display: NO_READING };
  if ((meter === 'a_dc' && red === 'v_jack') || (meter !== 'a_dc' && red === 'a_jack')) return { states: ['e05_jack_mismatch'], display: NO_READING };
  const letter = pick(v, 'cable') as CableLetter;
  const flexed = pick(v, 'flex') === 'on';
  const circuit = cableCircuit(CABLE_OF[letter], flexed, CABLE_OHMS_05);
  const jack = red === 'a_jack' ? 'amp' : 'v_ohm';
  const r = readMeter({ circuit, mode: MODE_OF[meter], jack, connection: { across: [`A${pins.near}`, `B${pins.far}`] }, powered: false });
  if (!r.ok || r.kind === 'none') return { states: ['e05_meter_off'], display: NO_READING, result: r }; // cannot happen (test)
  if (meter === 'v_dc' || meter === 'a_dc') return { states: ['e05_cable_wrong_mode'], display: r.display, result: r };
  const joined = r.kind === 'value';
  const display = meter === 'beep' ? (r.beep ? 'BEEP' : 'OL') : r.display;
  if (pins.near === pins.far) {
    if (joined) return { states: ['e05_cable_through'], display, result: r };
    const drop = letter === 'c' && pins.near === 3 && flexed;
    return { states: drop ? ['e05_cable_flex_drop', 'e05_cable_open'] : ['e05_cable_open'], display, result: r };
  }
  return { states: [joined ? 'e05_cable_joined' : 'e05_cable_apart'], display, result: r };
}

const PROBE_WORDS: Readonly<Record<string, string>> = {
  across_source: 'across the source',
  across_resistor: 'across R1',
  in_series: 'in series, filling a gap in the loop',
};

/** Settings → what the page shows (total and pure). */
export function model05(v: BenchValues): Model05 {
  const circuit = loopCircuit05(v);
  const probes = pick(v, 'probes');
  const onLoop = LOOP_PROBES.includes(probes);
  const pins = cablePins(probes);
  const reading = onLoop ? loopReading(v, circuit) : cableReading(v);
  const refused = REFUSED.has(reading.states[0]!);
  const meter = (pick(v, 'meter') || 'off') as MeterId;
  const red = pick(v, 'red_lead') === 'a_jack' ? 'a_jack' : 'v_jack';
  const powered = isPowered(v);
  const r2In = pick(v, 'parallel') === 'in';

  // Current in the resistors, drawn beside them, when the loop carries current: powered, not refused, and the loop
  // closed (by its own wire, or by the meter IN SERIES with the red lead in the A JACK).
  let currents: Scene05['loop']['currents'];
  const closedByMeter = probes === 'in_series' && red === 'a_jack';
  if (powered && !refused && (probes !== 'in_series' || closedByMeter)) {
    const solved = solveDc({ parts: circuit.parts.map((p) => (p.id === 'gap' ? { kind: 'wire', id: 'gap', a: 's', b: 'r_top' } : p)), reference: 'ref' });
    if (solved.ok) currents = { r1: fmtAmps(solved.current.r1 ?? 0), ...(r2In ? { r2: fmtAmps(solved.current.r2 ?? 0) } : {}) };
  }

  const across = ACROSS[probes];
  const probeScene: Scene05['probes'] = onLoop && across ? { on: 'loop', red: across[0], black: across[1] } : { on: 'cable', nearPin: pins!.near, farPin: pins!.far };
  const loopBase = {
    circuit,
    labels: { v1: fmtVolts(SOURCE_VOLTS_05), r1: `R1 ${fmtOhms(R_OHMS_05)}`, r2: `R2 ${fmtOhms(R_OHMS_05)}` },
    values: { v1: fmtVolts(SOURCE_VOLTS_05), r1: fmtOhms(R_OHMS_05), r2: fmtOhms(R_OHMS_05) },
    r2Dashed: !r2In,
    sourceOn: powered,
    switchClosed: powered,
    openedForMeter: probes === 'in_series',
    ...(currents ? { currents } : {}),
  };
  const scene: Scene05 = {
    view: onLoop ? 'loop' : 'cable',
    loop: { ...loopBase, sheet: loopSheet05(loopBase, probeScene) },
    meter: { display: reading.display, dial: meter, dialLabel: DIAL_LABEL[meter] ?? 'OFF', redJack: red, refused },
    meterPanel: meterPanel05(meter, red, reading.display, refused),
    probes: probeScene,
    cable: { letter: pick(v, 'cable').toUpperCase(), flexed: pick(v, 'flex') === 'on' },
  };
  // The KEY lines whose symbol is in the drawing now (LESSON_05.figure.key order): the loop's symbols in the loop
  // view (the dot only where the sheet has a joined connection, the gap only IN SERIES), the meter always, the
  // cable's in the cable view, OL while the meter shows it.
  const loopView = scene.view === 'loop';
  const dot = loopView && junctions(scene.loop.sheet).length > 0;
  const gap = loopView && scene.loop.openedForMeter;
  const keyHere = [loopView, loopView, loopView, loopView, loopView, loopView, dot, gap, true, true, true, true, true, true, !loopView, !loopView, !loopView, reading.display === 'OL'];

  const where = onLoop ? (PROBE_WORDS[probes] ?? probes) : `on cable ${scene.cable.letter}, pin ${pins!.near} at the near end to pin ${pins!.far} at the far end`;
  const bezel: BezelItem[] = [
    { k: 'METER', v: reading.display, vA11y: `The meter reads ${spoken(reading.display)}` },
    { k: 'DIAL', v: DIAL_LABEL[meter] ?? 'OFF', vA11y: `set to ${DIAL_WORDS[meter] ?? 'off'}` },
    { k: 'PROBES', v: onLoop ? (probes === 'in_series' ? 'SERIES' : probes === 'across_source' ? 'SOURCE' : 'R1') : `${pins!.near} TO ${pins!.far}`, vA11y: `${where}` },
  ];

  const loopWords = `The 5 V source is ${powered ? 'on and the switch closed' : 'off and the switch open'}, with R1 ${r2In ? 'in the loop and R2 clipped across it' : 'alone in the loop'}${probes === 'in_series' ? ', and the loop is opened for the meter' : ''}.`;
  const meterWords =
    meter === 'off' && !refused
      ? `The meter is off, its probes ${where}.`
      : `The meter dial is set to ${DIAL_WORDS[meter]}, with the red lead in the ${red === 'a_jack' ? 'A' : 'VΩ'} jack and the probes ${where}: ${refused ? 'there is no reading, because the bench refuses the setup' : `the meter reads ${spoken(reading.display)}`}.`;
  const cableWords = onLoop ? '' : ` Cable ${scene.cable.letter} sits apart from the loop, connected to nothing, ${scene.cable.flexed ? 'bent' : 'lying still'}.`;

  return {
    states: reading.states,
    ...(refused ? { refused: true } : {}),
    bezel,
    summary: `${loopWords}${cableWords} ${meterWords}`,
    keyHere,
    scene,
  };
}
