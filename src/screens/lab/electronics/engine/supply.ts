/**
 * Electronics Workbench Lab: the virtual current-limited DC bench supply.
 *
 * Serves Lesson 3 (constant voltage against constant current, the 20 mA limit) and every bench
 * page that shows the supply's VOLTS and LIMIT knobs. PURE TypeScript, zero React. Node-loadable.
 *
 * MODEL (ideal, simplified): an ideal current-limited supply driving ONE resistive load.
 *   • POWER off: the output is disconnected (an OPEN output, the same rule network.ts uses for a
 *     switched-off source): 0 V, 0 A, mode 'off'.
 *   • Constant voltage (mode 'cv'): when setVolts ÷ load ≤ limit, the output holds setVolts and
 *     the load draws I = V ÷ R.
 *   • Constant current (mode 'cc'): when the load would draw more than the limit, the supply
 *     holds the current AT the limit and the output voltage falls to V = limit × load.
 *   • No limit (limitAmps = null): always constant voltage. A 0 Ω load (a short) with no limit
 *     is REFUSED in words (short_no_limit), never a number.
 *   • A 0 Ω load with a limit: mode 'cc', the limit current, 0 V, 0 W in the load.
 *   • VOLTS set to 0: mode 'cv', 0 V, 0 A, with or without a limit, whatever the load.
 *   • An open load ({ open: true }): mode 'cv', setVolts at the terminals, 0 A.
 *   • No switching time, no overshoot, no ripple, no output resistance.
 *
 * FORMULAS: I and P in the load come from the Calculator Lab's Ohm's law / power function
 * ('ohmspower' → 'pFromVZ': P = V² ÷ Z, I = V ÷ Z), CALLED here, never copied.
 *   cv: V = setVolts, I = V ÷ R, P = V² ÷ R.
 *   cc: V = limit × R, then I = V ÷ R (= limit), P = V² ÷ R (= limit² × R).
 *
 * RANGES: setVolts 0 to 12 V; limitAmps 0.001 A (1 mA) to 1 A, or null for no limit;
 * loadOhms 0 Ω (a short) to 10 MΩ, or { open: true }. Outside the range, NaN or a negative
 * value is a refusal with learner words.
 */
import { WORKSPACES_LEVELS } from '../../calc/workspaces/levels.ts';
import { isFiniteNumber, tidy } from '../../grounding/engine/num.ts';
import { fmtAmps, fmtVolts, fmtWatts } from './fmt.ts';

export const SUPPLY_VOLTS_RANGE = { min: 0, max: 12 } as const;
export const SUPPLY_LIMIT_RANGE = { min: 0.001, max: 1 } as const;
export const SUPPLY_LOAD_RANGE = { min: 0, max: 10e6 } as const;

export type SupplyLoad = number | { open: true };

export type SupplyInput = {
  on: boolean;
  setVolts: number;
  /** Amperes, or null for no current limit. */
  limitAmps: number | null;
  /** Ohms (0 = a short), or { open: true } for nothing connected. */
  loadOhms: SupplyLoad;
};

export type SupplyMode = 'off' | 'cv' | 'cc';

export type SupplyOk = {
  ok: true;
  mode: SupplyMode;
  /** Volts at the output terminals (across the load). */
  volts: number;
  /** Amperes into the load. */
  amps: number;
  /** Watts turned to heat in the load. */
  watts: number;
  /** Readout text, via fmt.ts. */
  display: { volts: string; amps: string; watts: string; mode: string };
  /** A learner sentence about the mode, for the caption. */
  note: string;
};

export type SupplyRefusal = {
  ok: false;
  reason: 'not_a_number' | 'volts_out_of_range' | 'limit_out_of_range' | 'load_out_of_range' | 'short_no_limit';
  message: string;
};

export type SupplyResult = SupplyOk | SupplyRefusal;

const OHMS_FN = (() => {
  const ws = WORKSPACES_LEVELS.find((w) => w.id === 'ohmspower');
  const fn = ws?.functions.find((f) => f.key === 'pFromVZ');
  if (!fn) throw new Error("electronics supply: calculator 'ohmspower/pFromVZ' not found");
  return fn;
})();

/** Calls the shared calculator for I and P (inputs already validated, ohms > 0). */
export function ohmsLawCalc(volts: number, ohms: number): { amps: number; watts: number } {
  const out = OHMS_FN.compute({ vrms: volts, z: ohms });
  const pick = (label: string): number => {
    const o = out.find((x) => x.label === label);
    return o && 'value' in o && typeof o.value === 'number' ? o.value : NaN;
  };
  return { amps: pick('CURRENT'), watts: pick('POWER') };
}

const MODE_LABEL: Record<SupplyMode, string> = { off: 'OFF', cv: 'CV', cc: 'CC' };

const NOTE: Record<SupplyMode, string> = {
  off: 'POWER is off, so the supply output is disconnected: 0 V and 0 mA.',
  cv: 'CV (constant voltage): the supply holds the voltage you set, and the load takes the current it needs.',
  cc: 'CC (constant current): the load would take more than the LIMIT, so the supply holds the current at the LIMIT and the voltage falls.',
};

function ok(mode: SupplyMode, volts: number, amps: number, watts: number): SupplyOk {
  const v = tidy(volts);
  const a = tidy(amps);
  const w = tidy(watts);
  return {
    ok: true,
    mode,
    volts: v,
    amps: a,
    watts: w,
    display: { volts: fmtVolts(v), amps: fmtAmps(a), watts: fmtWatts(w), mode: MODE_LABEL[mode] },
    note: NOTE[mode],
  };
}

export function benchSupply(input: SupplyInput): SupplyResult {
  const { on, setVolts, limitAmps, loadOhms } = input ?? ({} as SupplyInput);
  const loadIsOpen = typeof loadOhms === 'object' && loadOhms !== null && (loadOhms as { open?: unknown }).open === true;
  if (
    typeof on !== 'boolean' ||
    !isFiniteNumber(setVolts) ||
    !(limitAmps === null || isFiniteNumber(limitAmps)) ||
    !(loadIsOpen || isFiniteNumber(loadOhms))
  ) {
    return { ok: false, reason: 'not_a_number', message: 'Pick a value for VOLTS, LIMIT and the load from the listed settings.' };
  }
  if (setVolts < SUPPLY_VOLTS_RANGE.min || setVolts > SUPPLY_VOLTS_RANGE.max) {
    return { ok: false, reason: 'volts_out_of_range', message: 'This virtual bench supply is set from 0 V to 12 V.' };
  }
  if (limitAmps !== null && (limitAmps < SUPPLY_LIMIT_RANGE.min || limitAmps > SUPPLY_LIMIT_RANGE.max)) {
    return { ok: false, reason: 'limit_out_of_range', message: 'The LIMIT on this virtual bench supply runs from 1 mA to 1 A.' };
  }
  if (!loadIsOpen) {
    const r = loadOhms as number;
    if (r < SUPPLY_LOAD_RANGE.min || r > SUPPLY_LOAD_RANGE.max) {
      return {
        ok: false,
        reason: 'load_out_of_range',
        message: 'This bench takes a load from 0 Ω (a short) to 10 MΩ. A resistance below 0 Ω does not exist.',
      };
    }
  }

  if (!on) return ok('off', 0, 0, 0);
  if (loadIsOpen || setVolts === 0) return ok('cv', loadIsOpen ? setVolts : 0, 0, 0);

  const r = loadOhms as number;
  if (r === 0) {
    if (limitAmps === null) {
      return {
        ok: false,
        reason: 'short_no_limit',
        message:
          'The output is shorted and no LIMIT is set, so nothing would hold the current back. The bench shows no number for this. Turn POWER off, set a LIMIT and remove the short.',
      };
    }
    return ok('cc', 0, limitAmps, 0);
  }

  const wantAmps = setVolts / r;
  if (limitAmps === null || wantAmps <= limitAmps) {
    const { amps, watts } = ohmsLawCalc(setVolts, r);
    return ok('cv', setVolts, amps, watts);
  }
  const volts = limitAmps * r;
  const { amps, watts } = ohmsLawCalc(volts, r);
  return ok('cc', volts, amps, watts);
}
