/**
 * Electronics Workbench Lab — Lesson 13 (transistors: switch and amplifier bias).
 *
 * PURE TypeScript, zero React / React Native. Node-loadable. SI units inside.
 * Every model here is a TEACHING model; each assumed value is a named exported
 * constant marked "assumed for this model" and is echoed in the result.
 *
 * (a) NPN COMMON-EMITTER, educational model (simplified).
 *     Vcc 5 V, collector resistor Rc 1 kΩ, emitter at 0 V.
 *     The model takes the collector current Ic as GIVEN (the page selects it).
 *     It does NOT claim that a real collector current is independent of base
 *     drive, current gain or temperature. The base current is only SHOWN, as
 *     Ic ÷ CE_CURRENT_GAIN (an assumed current gain of 100, FX5 CG-3-018), so
 *     the page can show a small base current setting a 100 times larger
 *     collector current; it never sets anything.
 *       Vc = Vcc − Ic × Rc, clamped at the assumed saturation voltage 0.2 V.
 *       Ic 0 / 2.5 / 4.8 mA → Vc 5 / 2.5 / 0.2 V.
 *     Regions: 'cutoff' (Ic = 0, Vc = Vcc), 'active' (between), 'saturation'
 *     (Vc at the 0.2 V clamp). The largest collector current the resistor can
 *     pass is (Vcc − Vsat) ÷ Rc = 4.8 mA; a larger demand is held there.
 *     Ranges: Ic 0 to 4.8 mA for commonEmitter(); the swing model accepts a
 *     bias 0 to 4.8 mA and a swing amplitude 0 to 5 mA (the waveform clips).
 *
 *     SIGNAL SWING: ic(t) = bias + swing × sin(2π f t); vc(t) = clamp(Vcc −
 *     ic(t) × Rc) between 0.2 V and 5 V. The waveform's TOP flattens at 5 V
 *     (cutoff); its BOTTOM flattens at 0.2 V (saturation).
 *     headroom(bias): room up = Vcc − Vq (to cutoff), room down = Vq − Vsat (to
 *     saturation). A swing of S volts (S = swing × Rc) clips on top when
 *     S > room up and on the bottom when S > room down. Centered bias
 *     (2.4 mA, Vq = 2.6 V) gives equal room both ways. The swing's highest
 *     and lowest collector voltages are min(5 V, Vq + S) and max(0.2 V, Vq − S)
 *     (Lesson 13: 2.5 mA SMALL 1.5 V…3.5 V, LARGE 0.5 V…4.5 V; 0 mA SMALL
 *     4 V…5 V, LARGE 3 V…5 V; 4.8 mA SMALL 0.2 V…1.2 V, LARGE 0.2 V…2.2 V).
 *     Frequency 20 Hz to 20 kHz (default 1 kHz).
 *
 * (b) MOSFET AS AN IDEAL SWITCH (separate, ideal-switch model).
 *     Gate voltage measured relative to the SOURCE: at or below the model
 *     threshold = off (0 A); above = fully on (0 Ω). Load current =
 *     supply ÷ load, from the Calculator Lab's 'ohmspower' → 'pFromVZ'
 *     (CALLED), held at the bench supply's current limit when one is given.
 *     A real part's threshold is where it BEGINS to conduct, not where it is
 *     fully on: this model skips everything in between.
 *     Ranges: gate 0 to 10 V; supply 1 to 12 V; load 10 Ω to 10 kΩ;
 *     limit 0.01 to 3 A or null (no limit).
 */
import { WORKSPACES_LEVELS } from '../../calc/workspaces/levels.ts';
import { isFiniteNumber, tidy } from '../../grounding/engine/num.ts';
import { sig } from './fmt.ts';
import { checkWave, timeAxis, type Refusal } from './diode.ts';

export type { Refusal };

const OHMS_FN = (() => {
  const ws = WORKSPACES_LEVELS.find((w) => w.id === 'ohmspower');
  const fn = ws?.functions.find((f) => f.key === 'pFromVZ');
  if (!fn) throw new Error("electronics transistor: calculator 'ohmspower/pFromVZ' not found");
  return fn;
})();

function currentFrom(volts: number, ohms: number): number {
  const out = OHMS_FN.compute({ vrms: volts, z: ohms });
  const o = out.find((x) => x.label === 'CURRENT');
  return o && 'value' in o && typeof o.value === 'number' ? o.value : NaN;
}

// ── (a) Common-emitter ─────────────────────────────────────────────────────
export const CE_VCC_V = 5;
export const CE_RC_OHMS = 1000;
/** Collector-to-emitter voltage when fully on. Assumed for this model. */
export const CE_VSAT_V = 0.2;
/** Largest collector current the 1 kΩ resistor can pass: (5 − 0.2) ÷ 1000 = 4.8 mA. */
export const CE_IC_MAX_A = (CE_VCC_V - CE_VSAT_V) / CE_RC_OHMS;
/** Bias that leaves equal room to cutoff and to saturation: 2.4 mA (Vq = 2.6 V). */
export const CE_CENTERED_BIAS_A = (CE_VCC_V - CE_VSAT_V) / (2 * CE_RC_OHMS);
/** The lesson's three selectable collector currents. */
export const CE_IC_POSITIONS_A = [0, 0.0025, 0.0048] as const;
/** Bias positions for the swing view: poor (near cutoff), centered, poor (near saturation). */
export const CE_BIAS_POSITIONS_A = [0.001, CE_CENTERED_BIAS_A, 0.004] as const;
/** Swing amplitude positions for the swing view. */
export const CE_SWING_POSITIONS_A = [0.0005, 0.001, 0.002, 0.003] as const;
export const CE_SWING_MAX_A = 0.005;
export const CE_FREQ_RANGE = { min: 20, max: 20_000 } as const;
/** Collector current ÷ base current. Assumed for this model: real parts vary widely, from part to part and with temperature. */
export const CE_CURRENT_GAIN = 100;
/** The base current this model SHOWS for a collector current (Ic ÷ the assumed current gain). Display only. */
export function baseCurrentFor(icAmps: number): number {
  return icAmps / CE_CURRENT_GAIN;
}

export const CE_MODEL_NOTE =
  'MODEL: the collector current is set directly and the transistor is fully on at an assumed 0.2 V. A real transistor’s current depends on its base drive, its current gain and its temperature.';

export type CeRegion = 'cutoff' | 'active' | 'saturation';
export const CE_REGION_MEANING: Record<CeRegion, string> = {
  cutoff: 'Cutoff: no collector current flows, so the collector sits at the full 5 V supply.',
  active:
    'Active: the collector current sets the collector voltage, so a small change in current makes a matching change in voltage. A transistor amplifies in the active region.',
  saturation:
    'Saturation: the transistor is fully on, so the collector cannot go below the model’s 0.2 V and more drive changes nothing.',
};

/** Collector voltage for any demanded current (clamped). Used by the swing model. */
function vcFor(icDemand: number): { vc: number; ic: number; region: CeRegion } {
  if (icDemand <= 0) return { vc: CE_VCC_V, ic: 0, region: 'cutoff' };
  const raw = CE_VCC_V - icDemand * CE_RC_OHMS;
  if (raw <= CE_VSAT_V + 1e-12) return { vc: CE_VSAT_V, ic: CE_IC_MAX_A, region: 'saturation' };
  return { vc: raw, ic: icDemand, region: 'active' };
}

export type CommonEmitterOk = {
  ok: true;
  model: 'simplified';
  vccVolts: number;
  rcOhms: number;
  /** Echo of CE_VSAT_V (assumed for this model). */
  vsatVolts: number;
  collectorAmps: number;
  collectorMa: number;
  collectorVolts: number;
  /** Voltage across the collector resistor. */
  resistorVolts: number;
  region: CeRegion;
  meaning: string;
};

export function commonEmitter(icAmps: number): CommonEmitterOk | Refusal {
  if (!isFiniteNumber(icAmps)) return { ok: false, reason: 'not_a_number', message: 'Pick a collector current from the keys.' };
  if (icAmps < 0 || icAmps > CE_IC_MAX_A + 1e-12) {
    return {
      ok: false,
      reason: 'collector_current_out_of_range',
      message: 'This model’s collector current runs from 0 mA to 4.8 mA, the most the 1 kΩ collector resistor can pass from 5 V.',
    };
  }
  const r = vcFor(icAmps);
  return {
    ok: true,
    model: 'simplified',
    vccVolts: CE_VCC_V,
    rcOhms: CE_RC_OHMS,
    vsatVolts: CE_VSAT_V,
    collectorAmps: tidy(r.ic),
    collectorMa: tidy(r.ic * 1000),
    collectorVolts: tidy(r.vc),
    resistorVolts: tidy(CE_VCC_V - r.vc),
    region: r.region,
    meaning: CE_REGION_MEANING[r.region],
  };
}

export type ClipKind = 'none' | 'symmetric' | 'top_only' | 'bottom_only' | 'both_uneven';

export type HeadroomOk = {
  ok: true;
  model: 'simplified';
  biasAmps: number;
  /** Collector voltage at the bias point (the quiescent point). */
  quiescentVolts: number;
  /** Room for the collector to rise before cutoff (5 V). */
  roomUpVolts: number;
  /** Room for the collector to fall before saturation (0.2 V). */
  roomDownVolts: number;
  /** Largest swing amplitude that clips on neither side. */
  maxCleanSwingVolts: number;
  centered: boolean;
  /** The swing amplitude in volts at the collector (swing × Rc); 0 when no swing was given. */
  swingVolts: number;
  /** Highest collector voltage the swing reaches: Vq + swing, held at 5 V (cutoff). */
  swingHighVolts: number;
  /** Lowest collector voltage the swing reaches: Vq − swing, held at 0.2 V (saturation). */
  swingLowVolts: number;
  /** Flat top at 5 V (cutoff). */
  clipsTop: boolean;
  /** Flat bottom at 0.2 V (saturation). */
  clipsBottom: boolean;
  clip: ClipKind;
  message: string;
};

const SYMMETRY_TOL_V = 1e-6;

export function headroom(biasAmps: number, swingAmps = 0): HeadroomOk | Refusal {
  if (!isFiniteNumber(biasAmps) || !isFiniteNumber(swingAmps)) {
    return { ok: false, reason: 'not_a_number', message: 'Pick a bias current and a signal swing from the keys.' };
  }
  if (biasAmps < 0 || biasAmps > CE_IC_MAX_A + 1e-12) {
    return { ok: false, reason: 'bias_out_of_range', message: 'This model’s bias current runs from 0 mA to 4.8 mA.' };
  }
  if (swingAmps < 0 || swingAmps > CE_SWING_MAX_A) {
    return { ok: false, reason: 'swing_out_of_range', message: 'This model’s signal swing runs from 0 mA to 5 mA.' };
  }
  const vq = vcFor(biasAmps).vc;
  const up = CE_VCC_V - vq;
  const down = vq - CE_VSAT_V;
  const s = swingAmps * CE_RC_OHMS;
  const clipsTop = s > up + 1e-12;
  const clipsBottom = s > down + 1e-12;
  const centered = Math.abs(up - down) <= SYMMETRY_TOL_V;
  let clip: ClipKind = 'none';
  if (clipsTop && clipsBottom) clip = centered ? 'symmetric' : 'both_uneven';
  else if (clipsTop) clip = 'top_only';
  else if (clipsBottom) clip = 'bottom_only';
  const vqT = tidy(vq);
  const MESSAGES: Record<ClipKind, string> = {
    none: `With the collector resting at ${sig(vq)} V, the swing fits between 0.2 V and 5 V, so the output is not clipped.`,
    symmetric: `With the collector resting at ${sig(vq)} V, halfway between 0.2 V and 5 V, the swing is too large for either side, so the top and the bottom flatten equally.`,
    top_only: `With the collector resting at ${sig(vq)} V, nearer to 5 V than to 0.2 V, the top of the wave flattens at 5 V (cutoff) while the bottom still has room.`,
    bottom_only: `With the collector resting at ${sig(vq)} V, nearer to 0.2 V than to 5 V, the bottom of the wave flattens at 0.2 V (saturation) while the top still has room.`,
    both_uneven: `With the collector resting at ${sig(vq)} V, the swing is too large for both sides, and the side with less room flattens more.`,
  };
  return {
    ok: true,
    model: 'simplified',
    biasAmps,
    quiescentVolts: vqT,
    roomUpVolts: tidy(up),
    roomDownVolts: tidy(down),
    maxCleanSwingVolts: tidy(Math.min(up, down)),
    centered,
    swingVolts: tidy(s),
    swingHighVolts: tidy(Math.min(CE_VCC_V, vq + s)),
    swingLowVolts: tidy(Math.max(CE_VSAT_V, vq - s)),
    clipsTop,
    clipsBottom,
    clip,
    message: MESSAGES[clip],
  };
}

export type CollectorWaveParams = { biasAmps: number; swingAmps: number; freqHz?: number };
export type CollectorWave = {
  ok: true;
  t: number[];
  /** Demanded collector current (before the clamp). */
  icDemand: number[];
  /** Collector voltage with no limits (Vcc − ic × Rc). */
  vcIdeal: number[];
  /** Collector voltage in the model (clamped between 0.2 V and 5 V). */
  vc: number[];
  clip: ClipKind;
};

export function collectorWave(p: CollectorWaveParams, tEnd: number, n: number): CollectorWave | Refusal {
  const h = headroom(p.biasAmps, p.swingAmps);
  if (!h.ok) return h;
  const f = p.freqHz ?? 1000;
  if (!isFiniteNumber(f) || f < CE_FREQ_RANGE.min || f > CE_FREQ_RANGE.max) {
    return { ok: false, reason: 'frequency_out_of_range', message: 'The signal frequency runs from 20 Hz to 20 kHz.' };
  }
  const bad = checkWave(tEnd, n);
  if (bad) return bad;
  const t = timeAxis(tEnd, n);
  const icDemand: number[] = [];
  const vcIdeal: number[] = [];
  const vc: number[] = [];
  for (const x of t) {
    const ic = p.biasAmps + p.swingAmps * Math.sin(2 * Math.PI * f * x);
    icDemand.push(ic);
    vcIdeal.push(CE_VCC_V - ic * CE_RC_OHMS);
    vc.push(vcFor(ic).vc);
  }
  return { ok: true, t, icDemand, vcIdeal, vc, clip: h.clip };
}

// ── (b) MOSFET ideal switch ────────────────────────────────────────────────
/** Gate-to-source voltage this ideal switch turns on above. Assumed for this model. */
export const MOSFET_MODEL_THRESHOLD_V = 2;
export const MOSFET_GATE_RANGE = { min: 0, max: 10 } as const;
export const MOSFET_SUPPLY_RANGE = { min: 1, max: 12 } as const;
export const MOSFET_LOAD_RANGE = { min: 10, max: 10_000 } as const;
export const MOSFET_LIMIT_RANGE = { min: 0.01, max: 3 } as const;
export const MOSFET_THRESHOLD_NOTE =
  'MODEL: an ideal switch that is fully off or fully on. A real MOSFET’s threshold voltage is where the part BEGINS to conduct, not where it is fully on.';

export type MosfetInput = {
  /** Gate voltage measured relative to the source terminal. */
  gateVolts: number;
  supplyVolts: number;
  loadOhms: number;
  /** The bench supply's current limit, or null for none. */
  supplyLimitAmps?: number | null;
};

export type MosfetOk = {
  ok: true;
  model: 'ideal_switch';
  /** Echo of MOSFET_MODEL_THRESHOLD_V (assumed for this model). */
  thresholdVolts: number;
  gateVolts: number;
  on: boolean;
  loadAmps: number;
  loadMa: number;
  /** Voltage across the load. */
  loadVolts: number;
  /** True when the bench supply's limit holds the current below supply ÷ load. */
  limited: boolean;
  supplyLimitAmps: number | null;
  message: string;
  thresholdNote: string;
};

export function mosfetSwitch(i: MosfetInput): MosfetOk | Refusal {
  const lim = i.supplyLimitAmps ?? null;
  if (!isFiniteNumber(i.gateVolts) || !isFiniteNumber(i.supplyVolts) || !isFiniteNumber(i.loadOhms) || (lim !== null && !isFiniteNumber(lim))) {
    return { ok: false, reason: 'not_a_number', message: 'Pick the gate voltage, the supply and the load from the keys.' };
  }
  if (i.gateVolts < MOSFET_GATE_RANGE.min || i.gateVolts > MOSFET_GATE_RANGE.max) {
    return { ok: false, reason: 'gate_out_of_range', message: 'This model’s gate voltage runs from 0 V to 10 V, measured from the source terminal.' };
  }
  if (i.supplyVolts < MOSFET_SUPPLY_RANGE.min || i.supplyVolts > MOSFET_SUPPLY_RANGE.max) {
    return { ok: false, reason: 'supply_out_of_range', message: 'This virtual supply runs from 1 V to 12 V.' };
  }
  if (i.loadOhms <= 0 || i.loadOhms < MOSFET_LOAD_RANGE.min || i.loadOhms > MOSFET_LOAD_RANGE.max) {
    return { ok: false, reason: 'load_out_of_range', message: 'This virtual load runs from 10 Ω to 10 kΩ.' };
  }
  if (lim !== null && (lim < MOSFET_LIMIT_RANGE.min || lim > MOSFET_LIMIT_RANGE.max)) {
    return { ok: false, reason: 'limit_out_of_range', message: 'The bench supply’s current limit runs from 10 mA to 3 A.' };
  }
  const on = i.gateVolts > MOSFET_MODEL_THRESHOLD_V;
  const base = {
    ok: true as const,
    model: 'ideal_switch' as const,
    thresholdVolts: MOSFET_MODEL_THRESHOLD_V,
    gateVolts: i.gateVolts,
    supplyLimitAmps: lim,
    thresholdNote: MOSFET_THRESHOLD_NOTE,
  };
  if (!on) {
    return {
      ...base,
      on: false,
      loadAmps: 0,
      loadMa: 0,
      loadVolts: 0,
      limited: false,
      message: `The gate is ${sig(i.gateVolts)} V above the source, not above the model’s 2 V threshold, so the switch is off and no load current flows.`,
    };
  }
  const want = currentFrom(i.supplyVolts, i.loadOhms);
  if (!isFiniteNumber(want)) return { ok: false, reason: 'not_a_number', message: 'The calculation could not be completed for these values.' };
  const limited = lim !== null && want > lim;
  const amps = limited ? (lim as number) : want;
  return {
    ...base,
    on: true,
    loadAmps: tidy(amps),
    loadMa: tidy(amps * 1000),
    loadVolts: tidy(amps * i.loadOhms),
    limited,
    message: limited
      ? `The gate is ${sig(i.gateVolts)} V above the source, so the switch is on. The load would draw more than the supply’s limit, so the bench supply holds the current at its limit and its output voltage drops.`
      : `The gate is ${sig(i.gateVolts)} V above the source, above the model’s 2 V threshold, so the switch is on and the load draws the supply voltage divided by the load resistance.`,
  };
}
