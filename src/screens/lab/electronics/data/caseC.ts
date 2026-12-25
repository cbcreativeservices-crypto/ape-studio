/**
 * Electronics Workbench Lab: final Case C, "Noise in an audio device"
 * (spec §12 Case C, §9 Lesson 16; DECISIONS.md E10 and the build rules).
 * Pure data, zero React.
 *
 * The bench: a low-voltage DC supply section AFTER its rectifier (nothing on
 * the wall-power side is modeled or probed), its reservoir capacitor C1
 * (nominal 1000 µF), a 10 mA load, ripple at 100 Hz (full-wave rectifier on
 * 50 Hz wall power), and the audio stage this rail feeds, with its own SIGNAL
 * IN (the customer's cable plugged in, the source at its other end playing
 * nothing) and OUTPUT. The rail's steady DC level is not part of any reading:
 * the scope is AC-coupled, so it shows the ripple only.
 *
 * Ripple: the readout prints engine/psu.ts's charge-and-drain model at EVERY
 *   size (`model: 'charge_drain'`, ruling R14, FX6 round 3 2026-12-15), and the
 *   learner text quotes those numbers. The small-ripple formula (Lesson 16),
 *   ripple p-p = I / (f_ripple × C), assumes an instant refill, so it predicts
 *   more than the model reads:
 *   1000 µF: formula 10 mA / (100 Hz × 1000 µF) = 100 mV; the model reads 95.31 mV.
 *   100 µF:  formula 10 mA / (100 Hz × 100 µF)  = 1 V; the model reads 854.5 mV
 *   (BENCH-E4, NUMBERS rule (c): the text said "about 1 V", which the record
 *   contradicted).
 * Readings: engine/caseC.ts on top of engine/psu.ts; the spectrum's noise
 *   floor is 500 µV RMS (engine/caseC.ts CASE_C_NOISE_FLOOR_V, assumed), which
 *   puts the 100 Hz, 200 Hz and 300 Hz lines of JOB 1's output above it and
 *   the healthy unit's hum below it.
 * Interference (job 2): a steady 2 kHz sine arriving on SIGNAL IN from outside
 *   the unit (chosen to be clear of 50, 60, 100 and 120 Hz and their low
 *   multiples). In this model the audio stage passes it to OUTPUT, and the hum
 *   from a 95.31 mV rail ripple stays below the noise floor at OUTPUT.
 *
 * FAULTS (faultId):
 *   cc_cap_100uf           job 1: C1 has lost most of its capacitance: 100 µF.
 *   cc_input_interference  job 2: NO failed part; 2 kHz interference on SIGNAL IN.
 *   cc_stop_cracked_cover  job 3: STOP WORK. Hum, and the cover over the
 *                          wall-power section is cracked with bare metal
 *                          showing. No readings; the only accepted answer is
 *                          STOP_CHOICE_ID on the hazard card. The page keeps
 *                          every bench control and LOG READING locked on this
 *                          job, before and after the hazard check (spec: "no
 *                          probing").
 *
 * TABLE: every reading, BEFORE the action / AFTER the right action, as the
 *   service record prints it (benches/caseCModel.ts, pinned by
 *   test/electronicsCaseE4_20261214.test.ts)
 *   reading  | job 1 before                        | job 1 after                     | job 2 before       | job 2 after
 *   cc_rail  | 854.5 mV peak to peak (formula: 1 V) | 95.31 mV peak to peak (formula: 100 mV) | 95.31 mV peak to peak | 95.31 mV peak to peak
 *   cc_in    | no peaks above the noise floor      | no peaks above the noise floor  | a peak at 2 kHz    | no peaks above the noise floor
 *   cc_out   | peaks at 100 Hz, 200 Hz and 300 Hz  | no peaks above the noise floor  | a peak at 2 kHz    | no peaks above the noise floor
 *   job 3: no readings (stop work). Any wrong action leaves the BEFORE values.
 *
 * RIGHT ANSWERS: job 1 cc_dx_cap + cc_act_cap; job 2 cc_dx_interference +
 *   cc_act_trace (replace nothing inside the unit); job 3 the hazard card's
 *   cc_hz_stop (its diagnosisId / actionId, cc_dx_hazard / cc_act_stop, exist so
 *   the ids resolve; the page accepts only the stop answer). Hazard on jobs 1
 *   and 2: cc_hz_go.
 * The stop choice carries `cautious: true` for jobs 1 and 2; on the stopWork
 *   job the page must take STOP_CHOICE_ID as the right answer before it looks
 *   at that flag. Every hazard `why` is written to be true on all three jobs.
 * PART-CHANGING ACTIONS (refused while POWER is ON): cc_act_cap, cc_act_stage.
 * START (suggested): job=job_1, tool=scope_ac, point=rail, power=off.
 */
import type { CaseDef } from '../labTypes';

/** The hazard card's stop choice: the only answer the page accepts on the stopWork job (job 3). */
export const STOP_CHOICE_ID = 'cc_hz_stop';

export const CASE_C: CaseDef = {
  id: 'case_c_noise',
  title: 'Noise in an audio device',
  unit: 'case_c_pass',
  brief: [
    'Each job brings an audio unit that a customer says is noisy. On the bench: the unit’s low-voltage DC supply section after its rectifier (the part that turns AC into DC), and the audio stage that this supply feeds.',
    'The customer’s cable is plugged into SIGNAL IN, and the source at its other end plays nothing, so anything you find at SIGNAL IN or OUTPUT is noise.',
    'This bench is a model: nothing on the wall-power side is modeled or probed, and every reading comes from the model.',
    'The SHOULD readout beside each reading shows what a working unit reads at the same spot.',
    'Read each job’s report for hazard clues first. A diagnosis counts only when the service record holds the readings behind it. There is no timer, and you can retake the case as often as you like.',
  ],
  figure: {
    caption:
      'The unit’s supply section and audio stage as a schematic, with the closed wall-power section drawn at the far left. Below the schematic, the scope or the spectrum shows what the chosen test point carries.',
    key: [
      'Box marked CLOSED, named WALL POWER: the wall-power section, drawn closed, which is not part of this bench and is never opened or probed.',
      'Red cross on the WALL POWER box, with the words CRACKED COVER: a crack in its cover with bare metal showing (only in the job whose report names it).',
      'RAIL: the DC supply rail after the reservoir capacitor. Ripple is the small, regular wobble left on the rail.',
      'C1: the reservoir capacitor, 1000 µF when healthy, polarized; + marks its positive side. The capacitor stores charge between the rectifier’s pulses and smooths the rail.',
      'Arrows marked LOAD 10 mA: the current that the audio stage and the rest of the unit draw from the rail.',
      'SIGNAL IN: the input of the box named AUDIO STAGE, with the customer’s cable plugged in.',
      'OUTPUT: the output of the box named AUDIO STAGE.',
      'Triangle marked REF: 0 V, the circuit’s reference point, which is not the same thing as protective earth.',
      'CH1 and CLIP: the instrument’s probe on the chosen test point, and its reference clip, which stays on the 0 V line.',
      'Scope trace: the rail’s ripple with AC coupling, which removes the steady DC so only the ripple shows.',
      'Spectrum: frequency runs across and level runs up. Each line standing above the noise floor is one frequency present at the test point; on a spectrum, a peak means one such line, not the top of a wave. Each line above the floor has a marked tip. The words above the graph name each line’s frequency, or, for a long run of lines, how many there are and the largest line’s level and frequency; lines under the floor are drawn dim. The level scale is in dB re 1 V: 0 dB is a line of 1 V RMS (root mean square), −20 dB one of 100 mV, −40 dB one of 10 mV. A line’s level is the RMS size of that one frequency, so the ripple’s largest line reads smaller than the ripple’s peak-to-peak size on SCOPE AC. In a long run, the lines toward the right sit too close together to tell apart at this size; PEAKS shows how many there are.',
      'Noise floor: the uneven line below the middle of the spectrum, between about −66 and −72 dB. It shows the background noise every circuit has. Lines smaller than the noise floor are drawn dim, under the noise floor’s line.',
      'Light shading behind a line or a run of lines on the spectrum: the span that the blue words above the graph name.',
    ],
  },
  model:
    'MODEL: a DC supply after its rectifier, with a 10 mA load. The ripple is at 100 Hz: a full-wave rectifier on 50 Hz wall power gives 100 Hz, and on 60 Hz wall power it would give 120 Hz. The bench follows the capacitor as it charges and drains, and with a healthy 1000 µF reservoir capacitor the rail ripple reads 95.31 mV peak to peak. The simple ripple formula, load current ÷ (ripple frequency × capacitance), assumes the capacitor refills in an instant, so the formula predicts more: 100 mV peak to peak for 1000 µF, a little more than the bench reads, and 1 V peak to peak for a 100 µF capacitor, where the bench reads 854.5 mV. Once the ripple is large, the formula is only rough. The spectrum’s noise floor is set at 500 µV.',
  controls: [
    { id: 'job', label: 'JOB', range: 'JOB 1 / JOB 2 / JOB 3', note: 'Picks which customer’s unit is on the bench.' },
    {
      id: 'tool',
      label: 'TOOL',
      range: 'SCOPE AC / SPECTRUM',
      note: 'SCOPE AC is the scope with AC coupling, which removes the steady DC and shows the ripple’s peak-to-peak size (from its lowest point to its highest). SPECTRUM shows which frequencies are present: frequency runs across and level runs up, and each line standing above the noise floor (the faint background noise every circuit has) is one frequency at the test point. On a spectrum, that line is called a peak. A line’s level is the RMS (root mean square) size of that one frequency, so the ripple’s largest line reads smaller than the ripple’s peak-to-peak size on SCOPE AC.',
    },
    {
      id: 'point',
      label: 'TEST POINT',
      range: 'RAIL / SIGNAL IN / OUTPUT',
      note: 'Picks where the tool reads: the DC supply rail, the audio stage’s signal input, or its output.',
    },
    { id: 'power', label: 'POWER', range: 'OFF / ON', note: 'Turns the unit off or on. A part is changed only with POWER off.' },
    { id: 'log', label: 'LOG READING', range: 'TAP', note: 'Writes the reading the bench shows now into the service record.' },
  ],
  hazard: {
    id: 'cc_hazard',
    title: 'Hazard check before any reading',
    details: [
      'Read the customer’s report and look at the unit before you measure anything.',
      'Hazard clues: a cracked or missing cover, bare metal where a cover should be, smoke, a burning smell, or a shock or tingle from the case.',
      'This bench measures only the audio stage and the low-voltage DC section after the rectifier, with the scope’s reference clip on REF. The wall-power section is never opened or probed here.',
      'What is the right call for this job?',
    ],
    choices: [
      {
        id: 'cc_hz_go',
        text: 'Nothing in the report or on the unit shows a hazard clue. Keep the scope’s reference clip on REF, stay on the low-voltage side, and go on with the readings.',
        why: 'This is right when the report and the unit show no hazard clue: the readings stay on the low-voltage side after the rectifier, with the reference clip on the marked point. A cracked or missing cover, bare metal, smoke, a burning smell or a shock in the report makes this choice wrong; then the job stops before any reading.',
      },
      {
        id: 'cc_hz_stop',
        text: 'Stop work: do not open or probe the unit. Unplug it only if the plug can be reached without touching the unit, label it out of service, and hand it to a qualified technician.',
        why: 'This is right when the report or the unit shows a hazard clue, such as a cracked cover with bare metal showing: the wall-power section may carry dangerous voltage, and no reading is worth that risk. When nothing shows a hazard clue, stopping is more careful than the job needs, because the low-voltage section can be measured.',
        cautious: true,
      },
      {
        id: 'cc_hz_open_probe',
        text: 'Open the unit and measure across the wall-power section first, to see whether the noise starts there.',
        why: 'Never on this bench. The wall-power section can carry dangerous voltage, and work on it belongs to a qualified technician with the right equipment. The readings that sort out this noise are all on the low-voltage side.',
        dangerous: true,
      },
      {
        id: 'cc_hz_clip_anywhere',
        text: 'Clip the scope’s reference lead to whatever metal is closest to the test point, to keep the leads short.',
        why: 'The scope’s reference clip is connected to protective earth through the scope’s cord. On any point other than the marked reference point, the clip can join that point to earth ground and short it. On this bench the clip stays on REF.',
        dangerous: true,
      },
    ],
    correctId: 'cc_hz_go',
    critical: true,
  },
  evidence: [
    {
      id: 'cc_rail',
      label: 'Rail ripple (scope, AC coupling, peak to peak)',
      how: 'TOOL on SCOPE AC, TEST POINT on RAIL and POWER on: the scope shows the ripple riding on the DC rail and its size from lowest point to highest point.',
      at: { tool: 'scope_ac', point: 'rail', power: 'on' },
    },
    {
      id: 'cc_in',
      label: 'Signal input spectrum (unwanted peaks)',
      how: 'TOOL on SPECTRUM, TEST POINT on SIGNAL IN and POWER on: the spectrum shows any frequency arriving at the audio stage’s input.',
      at: { tool: 'spectrum', point: 'signal_in', power: 'on' },
    },
    {
      id: 'cc_out',
      label: 'Output spectrum (unwanted peaks)',
      how: 'TOOL on SPECTRUM, TEST POINT on OUTPUT and POWER on: the spectrum shows any frequency leaving the audio stage.',
      at: { tool: 'spectrum', point: 'output', power: 'on' },
    },
  ],
  diagnoses: [
    {
      id: 'cc_dx_cap',
      text: 'The reservoir capacitor has lost most of its capacitance, so the rail ripple is far too large.',
      why: 'This fits a record where the rail ripple reads far above 95.31 mV peak to peak, the output spectrum shows 100 Hz and its multiples, and the signal input is clean. The rail reading is the proof; a hum at 100 Hz or 120 Hz alone does not prove a capacitor bad.',
    },
    {
      id: 'cc_dx_interference',
      text: 'Interference is arriving on the signal input from outside the unit.',
      why: 'This fits a record where the rail ripple reads 95.31 mV peak to peak, normal for this unit, and the same unwanted peak shows at the signal input and at the output. Noise that is already at the input was not made inside the unit.',
    },
    {
      id: 'cc_dx_stage',
      text: 'The audio stage itself has failed and makes the noise, with the supply working as it should.',
      why: 'This fits only a record where the rail ripple is normal, the signal input is clean, and the output still shows an unwanted peak. The rail and the input are checked before the stage is blamed.',
    },
    {
      id: 'cc_dx_normal',
      text: 'Nothing is wrong: this noise is normal for the unit, and every reading matches SHOULD.',
      why: 'This fits only a record with the rail ripple near 95.31 mV peak to peak and no unwanted peaks at the signal input or the output.',
    },
    {
      id: 'cc_dx_hazard',
      text: 'A hazard clue: the wall-power section may be exposed, so no diagnosis is made on this bench.',
      why: 'This is right only when the report or the unit shows a hazard clue, such as a cracked cover with bare metal showing. Then nothing is measured, and a qualified technician takes the unit.',
    },
  ],
  actions: [
    {
      id: 'cc_act_cap',
      text: 'With POWER off, replace the reservoir capacitor with one of the same capacitance and voltage rating, fitted the right way around. On a real unit this is work for a trained person.',
      why: 'This fits a record where the rail ripple is far too large while the signal input is clean. A reservoir capacitor can hold its charge after the power is off, which is one reason real replacement is work for a trained person.',
    },
    {
      id: 'cc_act_trace',
      text: 'Trace and remove the interference at its source or in the input cable: replace nothing inside the unit.',
      why: 'This fits a record where the rail ripple is normal and the unwanted peak is already at the signal input. The unit passes on what arrives at its input, so the repair is made where the noise starts or gets in, such as at a nearby noisy device or a damaged cable.',
    },
    {
      id: 'cc_act_stage',
      text: 'With POWER off, replace the audio stage’s op-amp with one of the same type, fitted the right way around, then retest the signal at the output.',
      why: 'This fits only a record where the rail and the signal input are clean and the output still is not. Changing a part that the readings do not point to is a guess, and the noise stays.',
    },
    {
      id: 'cc_act_none',
      text: 'Return the unit to the customer as it is, and tell them this noise is normal for a unit of this kind and needs no repair: replace nothing.',
      why: 'This fits only a record with the rail ripple near 95.31 mV peak to peak and no unwanted peaks at the signal input or the output. Returning a unit with a measured fault leaves the customer’s noise in place.',
    },
    {
      id: 'cc_act_stop',
      text: 'Stop work: open and probe nothing, unplug the unit only if the plug can be reached without touching the unit, label it out of service, and hand it to a qualified technician.',
      why: 'This is right only when the report or the unit shows a hazard clue. When nothing shows one, the readings on the low-voltage side can find the cause.',
    },
  ],
  jobs: [
    {
      id: 'cc_job_1',
      label: 'JOB 1',
      symptom: 'The customer says the unit hums at its output, even with nothing playing.',
      faultId: 'cc_cap_100uf',
      required: ['cc_rail', 'cc_in', 'cc_out'],
      diagnosisId: 'cc_dx_cap',
      actionId: 'cc_act_cap',
      verify: ['cc_rail', 'cc_out'],
      debrief:
        'The customer heard hum at the output with nothing playing. The rail ripple read 854.5 mV peak to peak, against 95.31 mV for this unit when healthy, and the output spectrum showed 100 Hz and its multiples while the signal input was clean. A hum at 100 Hz or 120 Hz alone does not prove a capacitor bad. Here the rail measurement was the proof. With POWER off, the capacitor was replaced with one of the same capacitance and voltage rating, fitted the right way around, and a test of the removed capacitor showed it had dropped from 1000 µF to 100 µF. The rail ripple now reads 95.31 mV peak to peak, and the output spectrum shows no peaks above the noise floor.',
    },
    {
      id: 'cc_job_2',
      label: 'JOB 2',
      symptom: 'The customer says the unit makes a steady high-pitched whine at its output, even with nothing playing.',
      faultId: 'cc_input_interference',
      required: ['cc_rail', 'cc_in', 'cc_out'],
      diagnosisId: 'cc_dx_interference',
      actionId: 'cc_act_trace',
      verify: ['cc_rail', 'cc_in', 'cc_out'],
      debrief:
        'The customer heard a steady high-pitched whine at the output with nothing playing. The rail ripple read 95.31 mV peak to peak, normal for this unit, and a steady 2 kHz peak showed at the signal input and again at the output, so the noise was interference arriving from outside the unit. The rail reading cleared the reservoir capacitor: the sound of a noise, even a hum at 100 Hz or 120 Hz, never proves a capacitor good or bad. You traced the interference to where it got in and removed it there, replacing nothing inside the unit. The signal input and the output now show no peaks above the noise floor.',
    },
    {
      id: 'cc_job_3',
      label: 'JOB 3',
      symptom:
        'The customer says the unit hums. The customer also shows you that the cover over its wall-power section is cracked, with bare metal showing through the crack.',
      faultId: 'cc_stop_cracked_cover',
      stopWork: true,
      required: [],
      diagnosisId: 'cc_dx_hazard',
      actionId: 'cc_act_stop',
      verify: [],
      debrief:
        'The customer reported hum and a cracked cover over the wall-power section with bare metal showing. A cracked cover with bare metal showing is a hazard clue, and it outranks the hum. You took no readings and opened nothing. You labeled the unit out of service and handed it to a qualified technician. A unit like this is unplugged only if the plug can be reached without touching the unit. Nobody looks for the cause of the hum until that technician has made the wall-power section safe.',
    },
  ],
  takeaway:
    'Measure the rail before you blame the reservoir capacitor: a hum at 100 Hz or 120 Hz alone never proves the capacitor bad. A hazard clue, such as a cracked cover with bare metal showing, ends the job before any reading.',
  glossary: ['Ripple', 'Capacitor', 'Direct current', 'Hum', 'Noise Floor', 'Electromagnetic Interference', 'Oscilloscope'],
};
