/**
 * Lesson 1 — ideal resistive load (spec §4). A virtual, isolated battery and
 * resistor: I = V ÷ R and P = V × I for the ideal DC resistive model.
 *
 * PURE, zero React / React Native. The equation is the Calculator Lab's
 * 'ohmspower' → 'pFromVZ' function (P = V² / Z, I = V / Z — the same numbers
 * as P = V × I for a resistor), CALLED here, never copied (house rule:
 * calculators are the source of truth). levels.ts uses extensionless
 * relative imports, so a node test loads this file with the same resolve
 * hook the calc tests use (test/calcAmpacity_20261004.test.ts).
 *
 * Rules (spec §4, §17, D53):
 *   • Controls: 1–12 V, 10–1000 Ω. Anything else, NaN, or R ≤ 0 is REFUSED in
 *     words, never printed as a number.
 *   • 0 Ω is never divided by: the short circuit is a separate conceptual
 *     state (shortCircuitDemo), a current-limited warning animation.
 *   • Open switch → 0 A LOAD current; the battery still has its voltage.
 *   • Virtual component numbers only, never a human-body prediction.
 */
import { WORKSPACES_LEVELS } from '../../calc/workspaces/levels.ts';
import { isFiniteNumber, near, tidy } from './num.ts';

export const L01_VOLTS_RANGE = { min: 1, max: 12 } as const;
export const L01_OHMS_RANGE = { min: 10, max: 1000 } as const;

export type ResistiveLoadOk = {
  ok: true;
  volts: number;
  ohms: number;
  switchClosed: boolean;
  /** Load current in amps (0 with the switch open). */
  amps: number;
  /** The same load current in milliamps. */
  mA: number;
  /** Power in the resistor, watts (0 with the switch open). */
  watts: number;
  /** The battery's terminal voltage, present even with the switch open. */
  sourceVolts: number;
};

export type ResistiveLoadRefusal = {
  ok: false;
  reason: 'not_a_number' | 'resistance_zero_or_negative' | 'volts_out_of_range' | 'ohms_out_of_range';
  /** Plain words for the readout in place of a number (D53). */
  message: string;
};

export type ResistiveLoadResult = ResistiveLoadOk | ResistiveLoadRefusal;

const OHMS_FN = (() => {
  const ws = WORKSPACES_LEVELS.find((w) => w.id === 'ohmspower');
  const fn = ws?.functions.find((f) => f.key === 'pFromVZ');
  if (!fn) throw new Error("grounding L01: calculator 'ohmspower/pFromVZ' not found");
  return fn;
})();

/** Calls the shared calculator for I and P (inputs already validated). */
function ohmsLaw(volts: number, ohms: number): { amps: number; watts: number } {
  const out = OHMS_FN.compute({ vrms: volts, z: ohms });
  const pick = (label: string): number => {
    const o = out.find((x) => x.label === label);
    return o && 'value' in o && typeof o.value === 'number' ? o.value : NaN;
  };
  return { amps: pick('CURRENT'), watts: pick('POWER') };
}

export function idealResistiveLoad(volts: number, ohms: number, switchClosed: boolean): ResistiveLoadResult {
  if (!isFiniteNumber(volts) || !isFiniteNumber(ohms)) {
    return { ok: false, reason: 'not_a_number', message: 'Enter a number for both the voltage and the resistance.' };
  }
  if (ohms <= 0) {
    return {
      ok: false,
      reason: 'resistance_zero_or_negative',
      message:
        'Zero or negative resistance is not a resistor. Zero ohms would be a short circuit, which this model shows only as a separate warning, never as a number.',
    };
  }
  if (volts < L01_VOLTS_RANGE.min || volts > L01_VOLTS_RANGE.max) {
    return { ok: false, reason: 'volts_out_of_range', message: 'This virtual battery runs from 1 V to 12 V.' };
  }
  if (ohms < L01_OHMS_RANGE.min || ohms > L01_OHMS_RANGE.max) {
    return { ok: false, reason: 'ohms_out_of_range', message: 'This virtual resistor runs from 10 Ω to 1000 Ω.' };
  }
  if (!switchClosed) {
    return { ok: true, volts, ohms, switchClosed: false, amps: 0, mA: 0, watts: 0, sourceVolts: volts };
  }
  const { amps, watts } = ohmsLaw(volts, ohms);
  if (!isFiniteNumber(amps) || !isFiniteNumber(watts)) {
    return { ok: false, reason: 'not_a_number', message: 'The calculation could not be completed for these values.' };
  }
  return { ok: true, volts, ohms, switchClosed: true, amps: tidy(amps), mA: tidy(amps * 1000), watts: tidy(watts), sourceVolts: volts };
}

/** The conceptual short (SHORT (DEMO) control): no division, no number — a
 *  current-limited virtual source and a warning. */
export function shortCircuitDemo(): { stateId: 'short'; currentLimited: true; showsNumber: false; message: string } {
  return {
    stateId: 'short',
    currentLimited: true,
    showsNumber: false,
    message:
      'A short circuit bypasses the load. This virtual source limits the current, so a number here would not show how much current a real short can draw. The display shows a warning instead.',
  };
}

/** Lesson 1 VIEW = AC / DC shows these two trace states (a separate picture,
 *  not part of the battery loop). */
export const L01_TRACE_STATE_IDS = ['trace_dc', 'trace_ac'] as const;

export type L01Input = { volts: number; ohms: number; switchClosed: boolean; short?: boolean };

/** The lesson01 simulator state for the CIRCUIT view. Returns null when the
 *  inputs are refused (the readout then shows the refusal message). */
export function lesson01StateId(i: L01Input): 'open' | 'closed' | 'ex_6v_100' | 'ex_12v_100' | 'more_r' | 'short' | null {
  if (i.short) return 'short';
  if (!idealResistiveLoad(i.volts, i.ohms, i.switchClosed).ok) return null;
  if (!i.switchClosed) return 'open';
  if (near(i.ohms, 100) && near(i.volts, 6)) return 'ex_6v_100';
  if (near(i.ohms, 100) && near(i.volts, 12)) return 'ex_12v_100';
  if (near(i.ohms, 1000) && near(i.volts, 12)) return 'more_r';
  return 'closed';
}
