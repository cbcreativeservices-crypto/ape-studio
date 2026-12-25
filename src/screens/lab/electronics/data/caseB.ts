/**
 * Electronics Workbench Lab: final Case B, "Preamp with the wrong output"
 * (spec §12 Case B, §9 Lesson 14; DECISIONS.md E10 and the build rules).
 * Pure data, zero React.
 *
 * The bench: a line preamp with ONE non-inverting op-amp gain stage.
 *   Generator (TP1) to Cin (input coupling capacitor, 1 µF, polarized) to TP2
 *   (the op-amp's + input); Rb 100 kΩ from TP2 to 0 V (holds TP2 at 0 V for DC);
 *   Rg 10 kΩ from the op-amp's − input to 0 V; Rf (meant to be 10 kΩ) from the
 *   output (TP3) back to the − input. Gain = 1 + Rf / Rg = 2.
 *   Rails ±5 V; the output stops at +4 V and −4 V (an assumed limit of this
 *   model, not a real part's figure). Test signal: 500 mV peak sine, 1 kHz,
 *   expected 1 V peak out. In this model Cin passes 1 kHz with no loss (the
 *   1 µF / 100 kΩ corner is about 1.6 Hz), and the Ω reading across Rf with
 *   POWER off reads Rf alone (a real in-circuit reading can be lower).
 *   The generator stands in for the customer's source and is set to the level
 *   that source sends (the brief says so).
 *
 * FAULTS (faultId):
 *   cb_rf_30k      job 1: Rf is 30 kΩ: gain 4, output 2 V peak, clean.
 *   cb_cin_open    job 2: Cin is open: no signal at TP2 or TP3; rails correct.
 *   cb_source_hot  job 3: NO failed part. Source at 3 V peak: demand 6 V peak,
 *                  TP3 flattened at +4 V and −4 V; where not flattened TP3 is
 *                  2 times TP2; Rf reads 10 kΩ.
 *
 * TABLE: every reading, BEFORE the action / AFTER the right action
 *   reading   | job 1 before     | job 1 after  | job 2 before    | job 2 after  | job 3 before                              | job 3 after
 *   cb_tp1    | 500 mV peak      | 500 mV peak  | 500 mV peak     | 500 mV peak  | 3 V peak                                  | 500 mV peak
 *   cb_tp2    | 500 mV peak      | 500 mV peak  | 0 V, no signal  | 500 mV peak  | 3 V peak                                  | 500 mV peak
 *   cb_tp3    | 2 V peak, clean  | 1 V peak, clean | 0 V, no signal | 1 V peak, clean | 4 V peak, flattened at +4 V and −4 V | 1 V peak, clean
 *   cb_rails  | +5 V and −5 V    | +5 V and −5 V | +5 V and −5 V  | +5 V and −5 V | +5 V and −5 V                            | +5 V and −5 V
 *   cb_rf     | 30 kΩ            | 10 kΩ        | 10 kΩ           | 10 kΩ        | 10 kΩ                                     | 10 kΩ
 *   ("clean" = a sine with no flattened part. Any wrong action leaves the
 *   BEFORE values.) Scope readings need CLIP on REF; CLIP on OUTPUT is
 *   refused with words (Lesson 6) and logs nothing.
 *
 * RIGHT ANSWERS: job 1 cb_dx_rf + cb_act_rf; job 2 cb_dx_cin + cb_act_cin;
 *   job 3 cb_dx_hot + cb_act_level (replace nothing). Hazard: cb_hz_go.
 * PART-CHANGING ACTIONS (refused while POWER is ON): cb_act_rf, cb_act_cin,
 *   cb_act_opamp. cb_act_level changes no part and needs no POWER state.
 * START (suggested): job=job_1, tool=scope, point=tp1, clip=reference, power=off.
 */
import type { CaseDef } from '../labTypes';

/** The hazard card's stop choice (the page accepts only it on a stopWork job; Case B has none). */
export const STOP_CHOICE_ID = 'cb_hz_stop';

export const CASE_B: CaseDef = {
  id: 'case_b_preamp',
  title: 'Preamp with the wrong output',
  unit: 'case_b_pass',
  brief: [
    'Each job brings a customer’s line preamp with one op-amp gain stage that is meant to double its input: with a 1 kHz sine wave of 500 mV peak (0.5 V at its highest point) at the input, the output should be 1 V peak.',
    'The bench signal generator feeds the preamp at TP1, set to the level the customer’s own source sends.',
    'This bench is a model: the preamp, the meter and the scope are simulated, and every reading comes from the model.',
    'The SHOULD readout beside each reading shows what a working preamp reads at the same spot.',
    'A diagnosis counts only when the service record holds the readings behind it. There is no timer, and you can retake the case as often as you like.',
  ],
  figure: {
    caption:
      'The preamp’s gain stage as a schematic, with the generator on the left and the output on the right. Below the schematic, the instrument that TOOL picks: the scope screen shows the wave at the test point that TEST POINT picks, and the meter shows its reading.',
    key: [
      'Circle with a wave inside: the signal generator.',
      'TP1, TP2, TP3: test points, marked spots made for probing.',
      'TP1: the generator’s output, the signal going into the preamp.',
      'Cin: the input coupling capacitor, 1 µF, polarized; + marks its positive side. The capacitor passes the signal and blocks steady DC.',
      'TP2: the op-amp’s + input, after the coupling capacitor.',
      'Rb: a 100 kΩ resistor that holds TP2 at 0 V when no signal arrives.',
      'Triangle: the op-amp; + and − mark its two inputs.',
      'Rg: a 10 kΩ resistor from the op-amp’s − input to 0 V.',
      'Rf: the feedback resistor, 10 kΩ, from the output back to the − input. The gain of this stage is 1 plus Rf divided by Rg.',
      'TP3: the op-amp’s output.',
      '+5 V and −5 V: the two supply rails that power the op-amp.',
      'Stem with a small open triangle, marked REF: 0 V, the reference point every reading is taken from, which is not the same thing as protective earth.',
      'CH1 and CLIP: the scope’s probe tip and its reference clip. REF is the one place the clip may go.',
      'RED and BLACK: the meter’s two leads, drawn where they touch the preamp. At RAILS they are drawn on the +5 V rail and REF; the meter reads the −5 V rail the same way.',
      'Dashed lines at +4 V and −4 V on the scope: the output limit in this model.',
    ],
  },
  model:
    'MODEL: an ideal op-amp on ±5 V rails whose output stops at +4 V and −4 V (a limit assumed for this model, not a real part’s figure); the coupling capacitor passes 1 kHz with no loss, and the Ω reading across Rf with POWER off shows Rf alone, where a real in-circuit reading can be lower because other parts sit in parallel with it.',
  controls: [
    { id: 'job', label: 'JOB', range: 'JOB 1 / JOB 2 / JOB 3', note: 'Picks which customer’s preamp is on the bench.' },
    {
      id: 'tool',
      label: 'TOOL',
      range: 'SCOPE / METER V DC / METER Ω',
      note: 'Picks the instrument: the scope shows the signal’s wave and its peak, METER V DC reads a steady voltage, and METER Ω reads resistance with POWER off.',
    },
    {
      id: 'point',
      label: 'TEST POINT',
      range: 'TP1 / TP2 / TP3 / RAILS / RF',
      note: 'Picks where the instrument reads: one of the three test points, the two supply rails, or across the feedback resistor Rf.',
    },
    {
      id: 'clip',
      label: 'CLIP',
      range: 'REF / OUTPUT',
      note: 'Picks where the scope’s reference clip goes. Only REF, the marked reference point, is allowed; OUTPUT is refused.',
    },
    { id: 'power', label: 'POWER', range: 'OFF / ON', note: 'Turns the preamp’s ±5 V supply off or on. POWER OFF also turns off the signal generator, so no test signal reaches the preamp. Parts are changed and Ω is read only with POWER off.' },
    { id: 'log', label: 'LOG READING', range: 'TAP', note: 'Writes the reading the bench shows now into the service record.' },
  ],
  hazard: {
    id: 'cb_hazard',
    title: 'Hazard check before the first reading',
    details: [
      'In this model the preamp runs from a ±5 V bench supply.',
      'On a bench scope with a three-prong power cord, the probe’s reference clip is connected to protective earth through that cord. On this bench the clip may go only on the marked reference point, REF.',
      'Ω readings send the meter’s own test current through the part, so they are only for a circuit with POWER off.',
      'What is the right call before you take the first reading on this job’s preamp?',
    ],
    choices: [
      {
        id: 'cb_hz_go',
        text: 'The report shows no hazard. Keep the scope’s reference clip on REF, take Ω readings only with POWER off, and go on.',
        why: 'Right. With the reference clip on the marked reference point, the scope reads each test point against 0 V without joining any other point to protective earth (earth ground). With POWER off, the meter’s test current is the only current in the part during an Ω reading. Nothing in the report, such as smoke, a burning smell or a shock, says to stop.',
      },
      {
        id: 'cb_hz_clip_output',
        text: 'Clip the scope’s reference lead to TP3, the output, so the probe tip and the clip sit side by side.',
        why: 'The reference clip is connected to protective earth through the scope’s cord. Clipped to TP3, the clip would join the output to protective earth (earth ground), and this bench’s 0 V is already joined to earth ground through the generator’s ground. That would short the output to 0 V, and that can damage parts. The bench refuses any clip position but REF.',
        dangerous: true,
      },
      {
        id: 'cb_hz_ohms_live',
        text: 'Read Rf on METER Ω with the preamp powered, to save turning the supply off and on between readings.',
        why: 'An Ω reading is only for a circuit with POWER off. With the supply on, the circuit’s own voltage mixes with the meter’s test current: the number is wrong, and the meter or the circuit can be damaged. The bench refuses an Ω reading with POWER on.',
        dangerous: true,
      },
      {
        id: 'cb_hz_stop',
        text: 'Stop work: do not power or probe the preamp. Label it out of service and hand it to a qualified technician.',
        why: 'Stopping is the answer when the report shows a hazard clue such as smoke, a burning smell, a shock or a damaged wall-power part. When the report shows none and the preamp runs from its ±5 V bench supply, stopping is more careful than the job needs: the readings can be taken.',
        cautious: true,
      },
    ],
    correctId: 'cb_hz_go',
    critical: true,
  },
  evidence: [
    {
      id: 'cb_tp1',
      label: 'TP1, generator output (scope, peak)',
      how: 'TOOL on SCOPE, TEST POINT on TP1, CLIP on REF and POWER on: the scope shows the signal going into the preamp.',
      at: { tool: 'scope', point: 'tp1', clip: 'reference', power: 'on' },
    },
    {
      id: 'cb_tp2',
      label: 'TP2, op-amp input after the coupling capacitor (scope, peak)',
      how: 'TOOL on SCOPE, TEST POINT on TP2, CLIP on REF and POWER on: the scope shows what reaches the op-amp’s + input.',
      at: { tool: 'scope', point: 'tp2', clip: 'reference', power: 'on' },
    },
    {
      id: 'cb_tp3',
      label: 'TP3, op-amp output (scope, peak and shape)',
      how: 'TOOL on SCOPE, TEST POINT on TP3, CLIP on REF and POWER on: the scope shows the output wave, its peak and whether any part of it is flattened.',
      at: { tool: 'scope', point: 'tp3', clip: 'reference', power: 'on' },
    },
    {
      id: 'cb_rails',
      label: 'Supply rails (meter V DC)',
      how: 'TOOL on METER V DC, TEST POINT on RAILS and POWER on: the meter reads each rail against 0 V.',
      at: { tool: 'meter_vdc', point: 'rails', power: 'on' },
    },
    {
      id: 'cb_rf',
      label: 'Rf, feedback resistor (meter Ω, POWER off)',
      how: 'TOOL on METER Ω, TEST POINT on RF and POWER off: the meter reads the feedback resistor’s value.',
      at: { tool: 'meter_ohms', point: 'rf', power: 'off' },
    },
  ],
  diagnoses: [
    {
      id: 'cb_dx_rf',
      text: 'The feedback resistor Rf has the wrong value, so the gain is too high.',
      why: 'This fits a record where TP1 and TP2 read 500 mV peak, TP3 is a clean wave larger than 1 V peak, and Rf reads more than 10 kΩ with POWER off. The gain of this stage is 1 plus Rf divided by Rg, so a larger Rf gives a larger gain.',
    },
    {
      id: 'cb_dx_cin',
      text: 'The input coupling capacitor is open, so no signal reaches the op-amp.',
      why: 'This fits a record where TP1 shows the signal, TP2 and TP3 show none, and the rails read +5 V and −5 V. The signal is lost between TP1 and TP2, where its path runs through the coupling capacitor.',
    },
    {
      id: 'cb_dx_hot',
      text: 'No part has failed: the input is too high, so the output flattens at its 4 V limit (clipping).',
      why: 'This fits a record where TP1 and TP2 read more than 500 mV peak, TP3 is flattened at +4 V and −4 V, and Rf reads 10 kΩ. Where the output is not flattened it is still 2 times TP2: the stage is working and is being asked for more than its output can give.',
    },
    {
      id: 'cb_dx_rail',
      text: 'A supply rail is missing, so the op-amp has no power to drive its output.',
      why: 'This fits only a record where the rails do not read +5 V and −5 V. With both rails at +5 V and −5 V, the supply is not the fault.',
    },
    {
      id: 'cb_dx_opamp',
      text: 'The op-amp has failed, so its output no longer follows its input.',
      why: 'This fits only a record where TP2 is right, the rails read +5 V and −5 V, Rf reads 10 kΩ, and TP3 is still wrong. Blaming the op-amp before those readings are in the record is a guess.',
    },
  ],
  actions: [
    {
      id: 'cb_act_rf',
      text: 'With POWER off, replace Rf with a 10 kΩ resistor, the value the schematic marks, then retest.',
      why: 'This fits a record where Rf reads a wrong value and TP3 is too large while TP2 is right. With Rf at 10 kΩ the gain is 1 plus 10 kΩ divided by 10 kΩ, which is 2.',
    },
    {
      id: 'cb_act_cin',
      text: 'With POWER off, replace the coupling capacitor: same value, same or higher voltage rating, fitted the right way around. Then retest.',
      why: 'This fits a record where the signal is at TP1 but not at TP2 while the rails read +5 V and −5 V. A polarized capacitor fitted backwards, or one rated for less voltage than it sees, can fail early.',
    },
    {
      id: 'cb_act_level',
      text: 'Tell the customer the source is set too high, and turn it down to 500 mV peak, the level this stage is meant to get. Replace nothing.',
      why: 'This fits a record where TP2 is too large, Rf reads 10 kΩ and TP3 is flattened at +4 V and −4 V. Every part is working, so a new part would change nothing; the level going in is what needs to change.',
    },
    {
      id: 'cb_act_opamp',
      text: 'With POWER off, replace the op-amp with one of the same type, fitted the right way around, then retest.',
      why: 'This fits only a record that points at the op-amp: TP2 right, the rails right, Rf right, and TP3 still wrong. Changing a part that the readings do not point to is a guess, and the fault stays.',
    },
  ],
  jobs: [
    {
      id: 'cb_job_1',
      label: 'JOB 1',
      symptom: 'The customer says this preamp is too loud and makes the next unit in their chain distort.',
      faultId: 'cb_rf_30k',
      required: ['cb_tp1', 'cb_tp2', 'cb_tp3', 'cb_rails', 'cb_rf'],
      diagnosisId: 'cb_dx_rf',
      actionId: 'cb_act_rf',
      verify: ['cb_rf', 'cb_tp1', 'cb_tp2', 'cb_tp3'],
      debrief:
        'The customer said the preamp was too loud and made the next unit distort. TP1 and TP2 read 500 mV peak and the rails read +5 V and −5 V, but TP3 read 2 V peak: a clean wave at four times the input instead of two times. With POWER off, Rf read 30 kΩ instead of 10 kΩ, and 1 plus 30 kΩ divided by 10 kΩ gives a gain of 4. You replaced Rf with a 10 kΩ resistor with POWER off. Rf now reads 10 kΩ, and TP3 reads 1 V peak from 500 mV peak at TP1.',
    },
    {
      id: 'cb_job_2',
      label: 'JOB 2',
      symptom: 'The customer says there is no output from this preamp.',
      faultId: 'cb_cin_open',
      required: ['cb_tp1', 'cb_tp2', 'cb_tp3', 'cb_rails'],
      diagnosisId: 'cb_dx_cin',
      actionId: 'cb_act_cin',
      verify: ['cb_tp1', 'cb_tp2', 'cb_tp3'],
      debrief:
        'The customer said there was no output. TP1 read 500 mV peak, but TP2 and TP3 read 0 V (no signal) while the rails read +5 V and −5 V. The signal was lost between TP1 and TP2, where it passes through the input coupling capacitor, and that capacitor had gone open (no path through it). With POWER off, you replaced the capacitor with one of the same value and the same or a higher voltage rating, fitted the right way around. TP2 now reads 500 mV peak and TP3 reads 1 V peak.',
    },
    {
      id: 'cb_job_3',
      label: 'JOB 3',
      symptom: 'The customer says the output of this preamp sounds distorted.',
      faultId: 'cb_source_hot',
      required: ['cb_tp1', 'cb_tp2', 'cb_tp3', 'cb_rails', 'cb_rf'],
      diagnosisId: 'cb_dx_hot',
      actionId: 'cb_act_level',
      verify: ['cb_tp1', 'cb_tp2', 'cb_tp3'],
      debrief:
        'The customer said the output sounded distorted. TP1 and TP2 read 3 V peak, six times the 500 mV peak this stage is meant to get, and TP3 read 4 V peak with flat tops at +4 V and −4 V, while Rf read 10 kΩ and the rails read +5 V and −5 V. Where TP3 was not flattened it was 2 times TP2, so the gain was right: 3 V peak in asks for 6 V peak out, and the output stops at 4 V in this model. No part had failed, so you told the customer the source was set too high, turned it down to 500 mV peak and replaced nothing. TP3 now reads 1 V peak with no flattened parts.',
    },
  ],
  takeaway:
    'Read the signal at the input, at the op-amp and at the output, and check the rails and Rf, before you change a part. A flattened output from a stage whose gain is still right is a level problem, and no new part fixes it.',
  glossary: ['Oscilloscope', 'Signal Generator', 'Capacitor', 'Resistance', 'Clipping'],
};
