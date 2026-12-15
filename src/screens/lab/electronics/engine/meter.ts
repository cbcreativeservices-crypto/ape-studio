/**
 * Electronics Workbench Lab: the virtual digital multimeter.
 *
 * Serves Lesson 5 (volts across, amps in series, ohms with power off, continuity, the cable
 * test), Lesson 2 and 4 readings, and Case A. PURE TypeScript, zero React. Node-loadable.
 * It measures a `Circuit` from network.ts and holds no circuit algebra of its own.
 *
 * MODEL (a simulated meter, not a real instrument):
 *   • Modes: 'off', 'vdc' (DC volts), 'adc' (DC current), 'ohms' (resistance), 'beep' (continuity).
 *     Red lead jack: 'v_ohm' (volts, ohms, beep) or 'amp' (current). The black lead is always in COM.
 *   • Two ways to connect: ACROSS two nets ({ across: [red, black] }) or IN SERIES in place of a
 *     part's lead ({ inSeriesAt: partId }: the bench has a removable link there).
 *   • `powered` = the bench supply is on. With power off every source is REMOVED (an open output,
 *     network.ts header), so a reading with power off sees no source.
 *   • DC volts: V(red) − V(black), with its sign (reversed leads read negative). The ideal meter
 *     draws no current (infinite input resistance). `inputOhms` (for example METER_INPUT_10M)
 *     adds that resistance between the leads, so loading on a high-resistance circuit shows.
 *     Leads with no conducting path between them: "no stable reading", in words, never 0 V,
 *     while a source is on somewhere in the circuit. With NO source on anywhere (power off,
 *     or a cable connected to nothing) nothing drives any point, so every point is at the
 *     same voltage and the meter reads 0 V even across a break (Lesson 5: V DC with POWER
 *     OFF reads 0 V across the source and across the opened loop).
 *   • DC current in series: the ideal ammeter is a 0 Ω wire (no burden voltage in this model).
 *     Positive when current flows from the part's a terminal to its b terminal (out of a source's
 *     + terminal); `reversed: true` swaps the leads. In series at an 'open' part (the removed
 *     link), the meter itself closes the gap.
 *   • Ohms: network.ts equivalentResistance between the probes with every source removed, so
 *     in-circuit parallel paths are included by construction (1 kΩ with a 1 kΩ across it reads
 *     500 Ω). No path = OL ("over limit": an open circuit on this range).
 *   • Beep: sounds when the resistance is below BEEP_THRESHOLD_OHMS = 30 Ω. That is THIS MODEL
 *     meter's setting; real meters use different thresholds.
 *
 * REFUSALS (spec §3 "Measurement rules", Lesson 5), checked in this order, each in learner words
 * with why and what to do instead:
 *   bad_setting, network refusals (network.ts), probe_not_on_circuit, no_such_part,
 *   current_jack_across_source (mode 'adc' or the red lead in 'amp' placed ACROSS two points with
 *     a voltage between them while powered, or closing a gap that is straight across a source),
 *   ohms_on_powered ('ohms' or 'beep' while powered), wrong_jack_for_volts ('vdc' with the red
 *   lead in 'amp'), wrong_jack_for_current ('adc' with the red lead in 'v_ohm'),
 *   wrong_jack_for_ohms ('ohms' / 'beep' with the red lead in 'amp'), needs_two_points
 *   (volts or ohms set up in series), current_needs_series ('adc' across two points with no
 *   voltage between them, while a source is on in the circuit). With NO source on anywhere,
 *   'adc' across two points reads 0 A: no source, no current (Lesson 5: A DC on a cable
 *   connected to nothing reads 0 mA). Mode 'off' is a no-reading result, not a refusal.
 *
 * RANGES: inputOhms finite and > 0, or null / undefined / Infinity for the ideal meter.
 */
import { isFiniteNumber, tidy } from '../../grounding/engine/num.ts';
import { fmtAmps, fmtOhms, fmtVolts, NO_READING } from './fmt.ts';
import {
  equivalentResistance,
  netDifference,
  netsOf,
  solveDc,
  validateParts,
  withoutSources,
  type Circuit,
  type NetworkRefusal,
  type Part,
} from './network.ts';

export type MeterMode = 'off' | 'vdc' | 'adc' | 'ohms' | 'beep';
export type RedJack = 'v_ohm' | 'amp';
export type MeterConnection = { across: [string, string] } | { inSeriesAt: string; reversed?: boolean };

export type MeterInput = {
  circuit: Circuit;
  mode: MeterMode;
  jack: RedJack;
  connection: MeterConnection;
  /** The bench supply is on. */
  powered: boolean;
  /** Voltmeter input resistance in ohms; null / undefined / Infinity = ideal. */
  inputOhms?: number | null;
};

/** This model meter's continuity threshold (not a universal number). */
export const BEEP_THRESHOLD_OHMS = 30;
/** The bench's optional voltmeter input resistance. */
export const METER_INPUT_10M = 10e6;
/** What the display shows for an open circuit in ohms / beep mode. */
export const OL = 'OL';

export type MeterOk = {
  ok: true;
  mode: MeterMode;
  /** 'value' = a number in `value`; 'open' = OL; 'none' = no reading (meter off, or no stable reading). */
  kind: 'value' | 'open' | 'none';
  /** SI value (volts, amperes or ohms) when kind = 'value'. */
  value?: number;
  open?: true;
  unit: 'V' | 'A' | 'Ω' | '';
  /** The meter's display text (fmt.ts), "OL", "—" or "OFF". */
  display: string;
  /** Beep mode only: true when the meter sounds. */
  beep?: boolean;
  /** One learner sentence about the reading, when it needs one. */
  note?: string;
};

export type MeterRefusalReason =
  | 'bad_setting'
  | 'probe_not_on_circuit'
  | 'no_such_part'
  | 'current_jack_across_source'
  | 'ohms_on_powered'
  | 'wrong_jack_for_volts'
  | 'wrong_jack_for_current'
  | 'wrong_jack_for_ohms'
  | 'needs_two_points'
  | 'current_needs_series';

export type MeterRefusal = { ok: false; reason: MeterRefusalReason; message: string } | NetworkRefusal;

export type MeterResult = MeterOk | MeterRefusal;

const MSG: Record<MeterRefusalReason, string> = {
  bad_setting: 'Pick the meter mode, the red lead jack and the two probe points from the listed settings.',
  probe_not_on_circuit: 'A probe is not on a point of this circuit. Put both probes on points the drawing marks.',
  no_such_part: 'There is no link at that place in this circuit. Pick a marked link to put the meter in series.',
  current_jack_across_source:
    'Stopped: with the red lead in the A jack, the meter is almost a plain wire. Placed across two points with a voltage between them, it would short the source through the meter. To read volts, move the red lead to the VΩ jack and set V DC. To read current, turn POWER off, open the circuit at a link, and put the meter in the gap.',
  ohms_on_powered:
    'Stopped: resistance and continuity are read with the circuit switched off. The meter makes its own small test current, and a powered circuit gives a false reading and can damage the meter. Turn POWER off first.',
  wrong_jack_for_volts:
    'The meter is set to V DC but the red lead is in the A jack. In that jack the meter is almost a plain wire. Move the red lead to the VΩ jack to read volts.',
  wrong_jack_for_current:
    'The meter is set to A DC but the red lead is in the VΩ jack, which does not carry current. Turn POWER off, move the red lead to the A jack, and put the meter in series.',
  wrong_jack_for_ohms:
    'Resistance and continuity are read with the red lead in the VΩ jack. Move the red lead to the VΩ jack.',
  needs_two_points:
    'Voltage and resistance are read ACROSS two points: one probe on each point. Put the probes on two points instead of in series.',
  current_needs_series:
    'Current is read IN SERIES: the current has to flow through the meter. Turn POWER off, open the circuit at a link, and put the meter in the gap.',
};

const refuse = (reason: MeterRefusalReason): MeterRefusal => ({ ok: false, reason, message: MSG[reason] });

const MODES: readonly MeterMode[] = ['off', 'vdc', 'adc', 'ohms', 'beep'];
const JACKS: readonly RedJack[] = ['v_ohm', 'amp'];

const NOTE_OL = 'OL (over limit): the meter finds no path it can measure between the two probes, an open circuit.';
const NOTE_FLOATING =
  'No stable reading: the two probes have no connected path between them, so the meter cannot settle on a voltage. A point that is not connected is not the same as 0 V.';
const NOTE_NO_SOURCE_V = 'No source is on in this circuit, so nothing gives any point a voltage: the meter reads 0 V.';
const NOTE_NO_SOURCE_A = 'No source is on in this circuit, so no current flows through the meter.';
const NOTE_NEG_V ='The reading is negative because the red probe is on the lower-voltage point.';
const NOTE_NEG_A = 'The reading is negative because the current flows into the meter through the black lead.';
const NOTE_LOADING =
  'This meter draws a little current through its own input resistance, so on a high-resistance circuit it reads lower than the circuit gives with no meter connected.';
const NOTE_BEEP_ON = `This model meter beeps below ${BEEP_THRESHOLD_OHMS} Ω. Other meters use other thresholds.`;
const NOTE_BEEP_OFF = `No beep: this model meter beeps only below ${BEEP_THRESHOLD_OHMS} Ω. Other meters use other thresholds.`;

const METER_RES_ID = '__meter_input__';

function shapeOk(i: MeterInput): boolean {
  if (!i || typeof i !== 'object') return false;
  if (!MODES.includes(i.mode) || !JACKS.includes(i.jack) || typeof i.powered !== 'boolean') return false;
  const c = i.connection as Partial<{ across: unknown; inSeriesAt: unknown; reversed: unknown }>;
  if (!c || typeof c !== 'object') return false;
  if ('across' in c) {
    return Array.isArray(c.across) && c.across.length === 2 && c.across.every((n) => typeof n === 'string' && n.length > 0);
  }
  if ('inSeriesAt' in c) {
    return typeof c.inSeriesAt === 'string' && (c.reversed === undefined || typeof c.reversed === 'boolean');
  }
  return false;
}

function idealInput(x: number | null | undefined): boolean {
  return x === undefined || x === null || x === Infinity;
}

/** Takes a reading (see header). */
export function readMeter(input: MeterInput): MeterResult {
  if (!shapeOk(input)) return refuse('bad_setting');
  if (!idealInput(input.inputOhms) && !(isFiniteNumber(input.inputOhms) && input.inputOhms > 0)) return refuse('bad_setting');
  const { mode, jack, connection, powered } = input;

  if (mode === 'off') return { ok: true, mode, kind: 'none', unit: '', display: 'OFF' };

  if (!input.circuit || typeof input.circuit !== 'object') return refuse('bad_setting');
  const bad = validateParts(input.circuit.parts);
  if (bad) return bad;
  const nets = netsOf(input.circuit.parts);
  const across = 'across' in connection ? connection.across : null;
  const seriesId = 'inSeriesAt' in connection ? connection.inSeriesAt : null;
  if (across && !across.every((n) => nets.includes(n))) return refuse('probe_not_on_circuit');
  const seriesPart = seriesId !== null ? input.circuit.parts.find((p) => p.id === seriesId) : undefined;
  if (seriesId !== null && !seriesPart) return refuse('no_such_part');

  // The circuit as the meter sees it: power off removes every source.
  const live: Circuit = powered ? input.circuit : withoutSources(input.circuit);
  const noSource = !live.parts.some((p) => p.kind === 'source');

  // 1. The current jack (or A DC) across two points with a voltage between them.
  if (across && (jack === 'amp' || mode === 'adc') && powered) {
    const d = netDifference(live, across[0], across[1]);
    if (!d.ok) return d;
    if (d.connected && d.volts !== 0) return refuse('current_jack_across_source');
  }
  // 2. Ohms or continuity on a powered circuit.
  if ((mode === 'ohms' || mode === 'beep') && powered) return refuse('ohms_on_powered');
  // 3. Wrong jack for the mode.
  if (mode === 'vdc' && jack === 'amp') return refuse('wrong_jack_for_volts');
  if (mode === 'adc' && jack === 'v_ohm') return refuse('wrong_jack_for_current');
  if ((mode === 'ohms' || mode === 'beep') && jack === 'amp') return refuse('wrong_jack_for_ohms');
  // 4. Wrong way of connecting for the mode.
  if (mode !== 'adc' && seriesId !== null) return refuse('needs_two_points');
  if (mode === 'adc' && across) {
    if (noSource) return { ok: true, mode, kind: 'value', value: 0, unit: 'A', display: fmtAmps(0), note: NOTE_NO_SOURCE_A };
    return refuse('current_needs_series');
  }

  // ── readings ──
  if (mode === 'vdc') {
    const [red, black] = across!;
    let c = live;
    const loaded = !idealInput(input.inputOhms) && red !== black;
    if (loaded) {
      let id = METER_RES_ID;
      while (c.parts.some((p) => p.id === id)) id += '_';
      c = { parts: [...c.parts, { kind: 'resistor', id, a: red, b: black, ohms: input.inputOhms as number }], reference: c.reference };
    }
    const d = netDifference(c, red, black);
    if (!d.ok) return d;
    if (!d.connected) {
      if (noSource) return { ok: true, mode, kind: 'value', value: 0, unit: 'V', display: fmtVolts(0), note: NOTE_NO_SOURCE_V };
      return { ok: true, mode, kind: 'none', unit: 'V', display: NO_READING, note: NOTE_FLOATING };
    }
    const v = tidy(d.volts);
    const note = v < 0 ? NOTE_NEG_V : loaded ? NOTE_LOADING : undefined;
    return note
      ? { ok: true, mode, kind: 'value', value: v, unit: 'V', display: fmtVolts(v), note }
      : { ok: true, mode, kind: 'value', value: v, unit: 'V', display: fmtVolts(v) };
  }

  if (mode === 'adc') {
    const part = seriesPart as Part;
    let c = live;
    if (part.kind === 'open') {
      // The meter closes the gap where the link was removed.
      c = { parts: live.parts.map((p) => (p.id === part.id ? { kind: 'wire', id: p.id, a: part.a, b: part.b } : p)), reference: live.reference };
    }
    const s = solveDc({ parts: c.parts, reference: c.reference && nets.includes(c.reference) ? c.reference : nets[0]! });
    if (!s.ok) {
      if (s.reason === 'shorted_source' && part.kind === 'open') return refuse('current_jack_across_source');
      return s;
    }
    const raw = part.kind === 'source' && !powered ? 0 : (s.current[part.id] ?? 0);
    const a = tidy(connection && 'reversed' in connection && connection.reversed ? -raw : raw) || 0;
    return a < 0
      ? { ok: true, mode, kind: 'value', value: a, unit: 'A', display: fmtAmps(a), note: NOTE_NEG_A }
      : { ok: true, mode, kind: 'value', value: a, unit: 'A', display: fmtAmps(a) };
  }

  // ohms / beep (power is off here)
  const r = equivalentResistance(input.circuit, across![0], across![1]);
  if (!r.ok) return r;
  if (r.open) {
    return mode === 'beep'
      ? { ok: true, mode, kind: 'open', open: true, unit: 'Ω', display: OL, beep: false, note: NOTE_OL }
      : { ok: true, mode, kind: 'open', open: true, unit: 'Ω', display: OL, note: NOTE_OL };
  }
  const ohms = r.ohms;
  if (mode === 'beep') {
    const beep = ohms < BEEP_THRESHOLD_OHMS;
    return { ok: true, mode, kind: 'value', value: ohms, unit: 'Ω', display: fmtOhms(ohms), beep, note: beep ? NOTE_BEEP_ON : NOTE_BEEP_OFF };
  }
  return { ok: true, mode, kind: 'value', value: ohms, unit: 'Ω', display: fmtOhms(ohms) };
}
