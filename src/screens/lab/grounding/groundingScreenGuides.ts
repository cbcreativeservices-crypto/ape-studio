/**
 * Grounding & Electrical Fundamentals — "explain this screen" content (Screen
 * Guide standard, owner 2026-10-31; intro card D52, 2026-11-08). One guide per
 * BUILT lesson page, keyed by LessonId (labTypes.ts). Phase 4 pilot: Lesson 1
 * only; the other lessons get theirs when their pages are built.
 *
 * Every line was written against the page's own code (pages/Lesson01Page.tsx,
 * art/circuit/scene.tsx) and data (data/lesson01.ts): the names are the
 * on-screen names (dock labels, option labels, readout keys, section heads),
 * and every TRY THIS number is what the engine (engine/idealResistiveLoad.ts)
 * gives and the readouts print. test/screenGuide_grounding_20261129.test.ts
 * pins the shape, the budgets, the names and the numbers.
 *
 * Copy rules: student voice, plain American English, knowledge never skills,
 * no "N of total", "suggest" not "recommend", no build notes, nothing called
 * "safe" as a verdict, no current-through-a-person numbers.
 */
import type { ScreenGuide } from '../../../features/lab/screenGuide/types';
import type { LessonId } from './labTypes';

export const GROUNDING_SCREEN_GUIDES: Partial<Record<LessonId, ScreenGuide>> = {
  // ── Lesson 1 · Electricity in professional audio ─────────────────────────
  l01_electricity: {
    intro: {
      learning: 'What voltage, current, resistance and power are, why current needs a closed loop, and how AC and DC differ, shown on a virtual battery circuit.',
      start: 'Tap SWITCH and pick CLOSED: arrows run around the loop and the I · AMPS readout shows a current. Then slide VOLTS and watch the I · AMPS and P · WATTS readouts change.',
    },
    seeing: [
      'One loop: a virtual battery, a knife switch (a blade that opens or closes the loop), an ammeter (a meter that shows the current) and a resistor. The KEY names every part and letter.',
      'The readouts V · VOLTS, R · OHMS, I · AMPS and P · WATTS are numbers for the virtual parts only, never current through a person.',
      'Setting VIEW to AC / DC shows two traces across the same 50 milliseconds, separate from the loop.',
    ],
    control: [
      'VOLTS (slider): the virtual battery, from 1 to 12 V in half-volt steps.',
      'RESISTANCE (slider): 10 to 1000 Ω in standard resistor values. It is a log slider: moving your finger the same distance always multiplies or divides the ohms by the same amount.',
      'SWITCH: OPEN or CLOSED. VIEW: CIRCUIT or AC / DC.',
      'SHORT (DEMO): a warning picture of a virtual short circuit, never a number. Tap it again, or use any other control, to end it.',
      'Below the lesson text: three QUICK CHECKS, then NEXT at the end of the page.',
    ],
    changes: [
      'With the switch CLOSED, I = V ÷ R and P = V × I: more volts, more current; more ohms, less current.',
      'Double the volts and the current doubles, but the power becomes four times as large, because V and I both doubled.',
      'OPEN breaks the loop: I and P drop to 0, yet V still shows the battery’s voltage.',
    ],
    teaches: [
      'Voltage is the push, current is the flow it drives, resistance opposes the flow, and power is how fast the energy is used.',
      'Current needs a closed path. An open switch stops it, but voltage can still be there.',
      'AC reverses direction, 60 cycles a second on US 120 V power and 50 on 230 V power; DC keeps one polarity.',
    ],
    tryThis: [
      'Close the SWITCH, set RESISTANCE to 100 Ω and VOLTS to 6.0 V: I reads 0.06 A (60 mA) and P reads 0.36 W. Now set VOLTS to 12.0 V: I reads 0.12 A and P reads 1.44 W.',
      'At VOLTS 12.0 V, raise RESISTANCE to 1000 Ω. I falls to 0.012 A (12 mA): ten times the ohms, one tenth of the current.',
      'Tap SWITCH to OPEN. I reads 0 A, but V still reads 12.0 V: open does not mean zero volts.',
    ],
  },
};
