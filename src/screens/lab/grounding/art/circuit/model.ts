/**
 * Lesson 1 circuit — THE TECHNICAL TRUTH (charter §2 layer 1). Pure, zero
 * React / React Native: the node tests import it directly.
 *
 * One virtual, isolated loop: a battery (the DC source, 1–12 V), a knife
 * switch, a panel ammeter (it shows I) and a power resistor (the load,
 * 10–1000 Ω), joined by four wires. The SHORT (DEMO) state adds one jumper
 * lead across the resistor: a conceptual, current-limited warning picture,
 * never a number (shortCircuitDemo; D53). The AC / DC traces are a separate
 * picture, not part of the loop (lesson01.figure.caption).
 *
 * Every part, terminal and connection has a stable id. Every fact carries a
 * `src` key (the list at the foot; the lab's SOURCES.md is to be written with
 * these rows — it does not exist yet). The numbers on screen come from the
 * Phase 3 engine (idealResistiveLoad → the Calculator Lab's ohmspower), never
 * from this file.
 */

/* ── parts and terminals ─────────────────────────────────────────────────── */

export type PartId = 'battery' | 'switch' | 'ammeter' | 'resistor' | 'jumper';
export type TerminalId =
  | 'battery.pos'
  | 'battery.neg'
  | 'switch.hinge'
  | 'switch.clip'
  | 'ammeter.in'
  | 'ammeter.out'
  | 'resistor.a'
  | 'resistor.b'
  | 'jumper.a'
  | 'jumper.b';

export type Part = {
  id: PartId;
  /** What it is, in the drawing's key words where the key names it. */
  name: string;
  terminals: readonly TerminalId[];
  /** Real-world size the drawing is scaled from (mm), or null when the part
   *  is a lead whose length is free. */
  sizeMm: { w: number; h: number } | null;
  src: SourceKey;
};

/**
 * Proportions (the drawing is at ONE scale, geometry.ts MM):
 *   battery  — a common 12 V sealed block, 151 × 94 mm front face (65 deep);
 *   switch   — a single-pole knife switch, about 100 × 20 mm base, 75 mm blade;
 *   ammeter  — a small panel ammeter, 48 × 29 mm bezel;
 *   resistor — a cement power resistor, 48 × 10 mm body.
 */
export const PARTS: readonly Part[] = [
  { id: 'battery', name: 'Battery (virtual DC source)', terminals: ['battery.pos', 'battery.neg'], sizeMm: { w: 151, h: 94 }, src: 'prop.battery' },
  { id: 'switch', name: 'Switch (open / closed)', terminals: ['switch.hinge', 'switch.clip'], sizeMm: { w: 100, h: 20 }, src: 'prop.switch' },
  { id: 'ammeter', name: 'Ammeter (shows I)', terminals: ['ammeter.in', 'ammeter.out'], sizeMm: { w: 48, h: 29 }, src: 'prop.ammeter' },
  { id: 'resistor', name: 'Resistor (the load)', terminals: ['resistor.a', 'resistor.b'], sizeMm: { w: 48, h: 10 }, src: 'prop.resistor' },
  { id: 'jumper', name: 'Short-circuit jumper (demo only)', terminals: ['jumper.a', 'jumper.b'], sizeMm: null, src: 'spec.s4' },
];

/* ── connections ─────────────────────────────────────────────────────────── */

export type WireId = 'w.pos_switch' | 'w.switch_meter' | 'w.meter_res' | 'w.res_neg';

/** A conductor between two terminals. `insulation` is the wire's color by
 *  convention: red on the supply side, black on the return (after the load). */
export type Connection = {
  id: WireId | 'jumper';
  from: TerminalId;
  to: TerminalId;
  insulation: 'red' | 'black' | 'clip-lead';
  src: SourceKey;
};

export const LOOP: readonly Connection[] = [
  { id: 'w.pos_switch', from: 'battery.pos', to: 'switch.hinge', insulation: 'red', src: 'conv.wire_color' },
  { id: 'w.switch_meter', from: 'switch.clip', to: 'ammeter.in', insulation: 'red', src: 'conv.wire_color' },
  { id: 'w.meter_res', from: 'ammeter.out', to: 'resistor.b', insulation: 'red', src: 'conv.wire_color' },
  { id: 'w.res_neg', from: 'resistor.a', to: 'battery.neg', insulation: 'black', src: 'conv.wire_color' },
];

/** The demo's extra path: a clip lead from one resistor lead to the other.
 *  It JOINS the black and red wires at the resistor's two ends — the only two
 *  junctions in the drawing (junction dots exist only here). */
export const SHORT_JUMPER: Connection = { id: 'jumper', from: 'jumper.a', to: 'jumper.b', insulation: 'clip-lead', src: 'spec.s4' };
export const SHORT_JUNCTIONS: readonly { jumper: TerminalId; joins: TerminalId }[] = [
  { jumper: 'jumper.a', joins: 'resistor.a' },
  { jumper: 'jumper.b', joins: 'resistor.b' },
];

/** The connections drawn in a state. */
export function connectionsFor(short: boolean): readonly Connection[] {
  return short ? [...LOOP, SHORT_JUMPER] : LOOP;
}

/* ── the controls' legal values ──────────────────────────────────────────── */

/** VOLTS: 1–12 V in 0.5 V steps (23 positions on the fader; 6 and 12 exact). */
export const VOLT_STEPS: readonly number[] = Array.from({ length: 23 }, (_, i) => 1 + i * 0.5);

/** RESISTANCE: the E12 resistor series from 10 Ω to 1000 Ω (25 values). The
 *  series is geometric (each decade in twelve equal ratios), so equal finger
 *  moves change the value by equal ratios — the lesson's log fader. 100 and
 *  1000 are on it exactly. */
const E12 = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82] as const;
export const OHM_STEPS: readonly number[] = [...E12, ...E12.map((x) => x * 10), 1000];

export type SwitchPos = 'open' | 'closed';
export type ViewId = 'circuit' | 'ac_dc';
export const SWITCH_POSITIONS: readonly SwitchPos[] = ['open', 'closed'];
export const VIEWS: readonly ViewId[] = ['circuit', 'ac_dc'];

/** The page's starting state: nothing the walkthrough asks for is already
 *  true (the switch open, not 100 Ω, not 6 V). */
export const START = { volts: 9, ohms: 220, switchPos: 'open' as SwitchPos, view: 'circuit' as ViewId, short: false } as const;

/** Lane position 0..1 → the nearest step, and back. */
export function stepAt(steps: readonly number[], v: number): number {
  const i = Math.round(Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0)) * (steps.length - 1));
  return steps[i];
}
export function laneOf(steps: readonly number[], value: number): number {
  let best = 0;
  for (let i = 1; i < steps.length; i++) if (Math.abs(steps[i] - value) < Math.abs(steps[best] - value)) best = i;
  return steps.length > 1 ? best / (steps.length - 1) : 0;
}

/* ── how the numbers read (the engine computes them) ─────────────────────── */

/** Three significant figures, no exponent, no trailing zeros: 0.06, 0.012,
 *  0.00183, 1.2, 14.4. Zero reads 0. */
export function sig3(x: number): string {
  if (!Number.isFinite(x)) return '—';
  if (x === 0) return '0';
  const s = Number(x.toPrecision(3));
  // toString never uses an exponent for the lab's range (0.001 … 1.2 A, 0.001 … 14.4 W)
  return String(s);
}
export const fmtVolts = (v: number): string => `${v.toFixed(1)} V`;
export const fmtOhms = (r: number): string => `${r} Ω`;
export const fmtAmps = (a: number): string => `${sig3(a)} A`;
export const fmtMilliamps = (a: number): string => `${sig3(a * 1000)} mA`;
export const fmtWatts = (w: number): string => `${sig3(w)} W`;

/* ── the drawing's KEY: exactly the lesson's figure.key, in its order ─────── */

/** What each key line's symbol is, and which picture it belongs to. The key
 *  shows every line in both pictures (owner rule: the key is always part of
 *  the drawing); a line whose symbol is not in the picture on screen is drawn
 *  dimmer. */
export type KeySymbol = 'battery' | 'terminals' | 'switch' | 'resistor' | 'arrow' | 'letterV' | 'letterI' | 'meter' | 'letterR' | 'letterP' | 'traceDc' | 'traceAc';
export const KEY_SYMBOLS: readonly { symbol: KeySymbol; inCircuit: boolean; inTraces: boolean }[] = [
  { symbol: 'battery', inCircuit: true, inTraces: false },
  { symbol: 'terminals', inCircuit: true, inTraces: false },
  { symbol: 'switch', inCircuit: true, inTraces: false },
  { symbol: 'meter', inCircuit: true, inTraces: false },
  { symbol: 'resistor', inCircuit: true, inTraces: false },
  { symbol: 'arrow', inCircuit: true, inTraces: false },
  { symbol: 'letterV', inCircuit: true, inTraces: true },
  { symbol: 'letterI', inCircuit: true, inTraces: false },
  { symbol: 'letterR', inCircuit: true, inTraces: false },
  { symbol: 'letterP', inCircuit: true, inTraces: false },
  { symbol: 'traceDc', inCircuit: false, inTraces: true },
  { symbol: 'traceAc', inCircuit: false, inTraces: true },
];

/* ── the AC / DC picture ─────────────────────────────────────────────────── */

/** The traces' time base: 50 ms across, ticks every 10 ms. US power is 60 Hz,
 *  so 50 ms holds exactly three cycles (a 50 Hz supply would show 2.5). */
export const TRACE_WINDOW_MS = 50;
export const TRACE_TICK_MS = 10;
export const AC_EXAMPLE_HZ = 60;

/* ── sources (to become docs/labs/grounding-electrical/SOURCES.md rows) ──── */

export type SourceKey = 'spec.s4' | 'calc.ohmspower' | 'conv.wire_color' | 'conv.current_dir' | 'prop.battery' | 'prop.switch' | 'prop.ammeter' | 'prop.resistor' | 'mains.freq';
export const SOURCES: Readonly<Record<SourceKey, string>> = {
  'spec.s4': 'Owner handoff spec §4 (Grounding_Electrical_Lab_Claude_Handoff.md, 2026-11-28): virtual isolated battery + resistor, 1–12 V, 10–1000 Ω log, open switch = 0 A, the short as a current-limited warning animation, AC vs DC a separate view.',
  'calc.ohmspower': 'Calculator Lab ohmspower / pFromVZ (src/screens/lab/calc/workspaces/levels.ts), called by engine/idealResistiveLoad.ts.',
  'conv.wire_color': 'DC wiring convention: red on the positive (supply) side, black on the return. A drawing convention only; the lesson teaches no wire colors.',
  'conv.current_dir': 'Conventional current flows from the + terminal through the external circuit back to − (the lesson’s arrows; electron drift is the other way and is not drawn).',
  'prop.battery': 'A common 12 V 7 Ah sealed lead-acid block: 151 × 65 × 94 mm (front face 151 × 94), two blade terminals on top. Proportions only; the virtual source runs 1–12 V.',
  'prop.switch': 'Single-pole knife switch on an insulating base, about 100 × 20 mm, blade about 75 mm. APPROXIMATE: a generic teaching part, no one product.',
  'prop.ammeter': 'Small panel ammeter, 48 × 29 mm bezel (a common panel-meter cut-out). APPROXIMATE.',
  'prop.resistor': 'Cement power resistor, body about 48 × 10 mm (a common 10 W size), leads at each end. No power rating is printed or claimed.',
  'mains.freq': 'US power 120 V / 60 Hz; 230 V / 50 Hz in many other regions (lesson01.points).',
};
