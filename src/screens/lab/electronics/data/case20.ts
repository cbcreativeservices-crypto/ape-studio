/**
 * Electronics Workbench Lab — Lesson 20's case: three troubleshooting jobs on
 * one small unit (spec §10 Lesson 20, §12 service record, §13 critical items;
 * plan §4 row 20; DECISIONS E10, E11). Pure data, zero React.
 * Builder DATA-E (TAG DATAE), 2026-12-14.
 *
 * ── THE UNIT (the engine builder implements this model exactly) ─────────────
 * A small line-level unit: a level control and a buffer on one low-voltage
 * board. Its low-voltage supply plugs into a power inlet on the back.
 *   GEN  bench signal generator: 1 V RMS sine, 1 kHz, ideal (0 Ω), into TP1.
 *   RV1  10 kΩ LINEAR potentiometer. Track: TP1 (top end) to 0 V (bottom end).
 *        Wiper = TP2, set to half: 5 kΩ above the wiper, 5 kΩ below.
 *   C1   10 µF, 25 V electrolytic coupling capacitor, TP2 to TP3 (+ lead on TP2,
 *        as the board marks it). Xc at 1 kHz = 15.92 Ω (no effect at 4 digits).
 *   R1   1 MΩ, TP3 to 0 V: gives the buffer's input a DC path to 0 V, so TP3 is
 *        never a floating point.
 *   U1   buffer, gain 1, no input current, output TP4 = TP3.
 *   Scope reads V RMS at 1 kHz against the 0 V point (the reference clip).
 *   POWER ON: U1 powered and GEN feeding TP1. POWER OFF: U1 off and GEN treated
 *   as unplugged from TP1, so Ω reads the unit's own parts only; Ω readings are
 *   shown once settled (C1 reads as open on Ω).
 *
 * Healthy readings (also after each repair):
 *   TP2 = 0.5 V × 1 MΩ / (1 MΩ + 2.5 kΩ) = 0.498753 V → "498.8 mV" (RV1's wiper
 *   has 2.5 kΩ of source resistance: 5 kΩ ∥ 5 kΩ; R1 loads it a little).
 *   With no load at all the wiper would give exactly 500 mV.
 *
 *   evidence id       control values (at)                         healthy   JOB 1     JOB 2     JOB 3
 *   scope_tp1         tool=scope, probes=tp1, power=on            1 V       1 V       1 V       (none: STOP job)
 *   scope_tp2         tool=scope, probes=tp2, power=on            498.8 mV  0 V       500 mV    (none)
 *   scope_tp3         tool=scope, probes=tp3, power=on            498.8 mV  0 V       0 V       (none)
 *   scope_tp4         tool=scope, probes=tp4, power=on            498.8 mV  0 V       0 V       (none)
 *   ohm_pot_track     tool=meter_ohms, probes=pot_track, power=off   10 kΩ  10 kΩ     10 kΩ     (none)
 *   ohm_wiper_track   tool=meter_ohms, probes=wiper_track, power=off 5 kΩ   OL        5 kΩ      (none)
 *   ohm_tp3_0v        tool=meter_ohms, probes=tp3_0v, power=off      1 MΩ   1 MΩ      1 MΩ      (none)
 *   "healthy" is also what every reading shows after the job's repair.
 *   JOB 1 (faultId 'open_wiper'): the wiper touches nothing; TP2 sits on C1 and
 *     R1 only, so 0 V. The rival cause (TP2 shorted to 0 V after the wiper)
 *     would read 0 Ω on ohm_wiper_track: OL rules it out.
 *   JOB 2 (faultId 'open_c1'): C1 passes nothing; R1 no longer loads the wiper,
 *     so TP2 reads exactly 500 mV. The rival cause (TP3 shorted to 0 V) would
 *     read 0 Ω on ohm_tp3_0v: 1 MΩ (R1 alone) rules it out.
 *   Scope with POWER OFF: flat line, 0 V (not loggable as evidence).
 *   (Not offered on purpose: Ω across C1. On the board it reads 1.005 MΩ,
 *    healthy or open, through RV1's lower half, 0 V and R1: it proves nothing.)
 *
 * ── CONTROLS (identical to LESSON_20.interaction.controls; a test should pin
 *    deep equality) ────────────────────────────────────────────────────────
 *   job    JOB          job_1 / job_2 / job_3
 *   tool   TOOL         scope / meter_ohms
 *   probes PROBES       scope: tp1 / tp2 / tp3 / tp4; meter_ohms: pot_track /
 *                       wiper_track / tp3_0v. When TOOL changes, PROBES moves to
 *                       the first point of the new list (tp1 or pot_track).
 *   power  POWER        off / on
 *   log    LOG READING  a key: writes the reading now on screen into the record.
 *                       The page reports the logged evidence id as its value
 *                       (e.g. 'scope_tp2'); a reading that matches no evidence
 *                       entry (scope with POWER OFF) is not logged.
 * Refused while POWER is ON: tool=meter_ohms readings (Ω on a powered circuit),
 *   picking any action that changes a part, and changing JOB.
 * Page rules (pages/CasePage.tsx; BENCH-E2 2026-12-14 corrected this note):
 *   the HAZARD CHECK opens every job, and nothing on the bench can be touched
 *   until it is answered correctly. So in a stopWork job no POWER ON, reading
 *   or LOG READING is possible at all (there is no "fails the attempt" path):
 *   the job passes on the stop choice. JOB is locked while POWER is ON, and
 *   picking another job returns the bench to its START settings
 *   (tool=scope, probes=tp4, power=off). The bench model is
 *   benches/case20Model.ts; the readings come from engine/case20.ts.
 *
 * ── HAZARD CARD (one card for all three jobs; the page reads `stopWork`) ────
 *   choice id      JOB 1      JOB 2      JOB 3
 *   go_on          RIGHT      RIGHT      wrong (explained; pick again)
 *   stop           cautious   cautious   RIGHT  (= STOP_CHOICE_ID)
 *   probe_live     dangerous  dangerous  dangerous
 *   `hazard.correctId` is 'go_on'; for a job with `stopWork: true` the page
 *   takes STOP_CHOICE_ID as the right answer instead.
 */
import type { BenchControl, CaseDef } from '../labTypes';

/** The hazard card's right answer for a job with `stopWork: true`. */
export const STOP_CHOICE_ID = 'stop';

const CONTROLS: BenchControl[] = [
  {
    id: 'job',
    label: 'JOB',
    range: '1 / 2 / 3',
    note: 'Picks the job, with POWER OFF. A new job puts the bench back to its starting settings. Each job opens with the HAZARD CHECK and has its own service record.',
  },
  {
    id: 'tool',
    label: 'TOOL',
    range: 'SCOPE / METER Ω',
    note: 'SCOPE reads the signal in V RMS against the 0 V point. METER Ω reads resistance, with POWER OFF only.',
  },
  {
    id: 'probes',
    label: 'PROBES',
    range: 'SCOPE: TP1 / TP2 / TP3 / TP4. METER Ω: POT TRACK / WIPER TO TRACK / TP3 TO 0 V',
    note: 'Where the reading is taken. POT TRACK is end to end across RV1. WIPER TO TRACK is from TP2 to the 0 V end of RV1’s track.',
  },
  {
    id: 'power',
    label: 'POWER',
    range: 'OFF / ON',
    note: 'Powers the unit and plays the test signal into TP1. Ω readings and repairs need POWER OFF.',
  },
  {
    id: 'log',
    label: 'LOG READING',
    range: 'TAP TO LOG',
    note: 'Writes the reading on the screen into the service record. Only logged readings count as evidence.',
  },
];

export const CASE_20: CaseDef = {
  id: 'l20_troubleshooting',
  title: 'Troubleshooting: three jobs on one unit',
  unit: 'e20_jobs',
  brief: [
    'The unit is a small line-level box: a level control, RV1, and a buffer, U1 (a stage with a gain of 1 that passes the signal on at the same level), on one low-voltage board. Its low-voltage supply plugs into a power inlet on the back.',
    'Every job opens with the HAZARD CHECK. Read the symptom and look at the unit before anything else.',
    'What each test point should read with POWER ON: 1 V at TP1, and 498.8 mV at TP2, TP3 and TP4. RV1, set halfway, turns 1 V into 500 mV. R1, the 1 MΩ resistor after C1, then loads the wiper a little, which brings the level down to 498.8 mV.',
    'What the meter should read with POWER OFF: 10 kΩ at POT TRACK, 5 kΩ at WIPER TO TRACK, and 1 MΩ at TP3 TO 0 V.',
    'The SHOULD readout beside each reading shows what a working unit reads at the same spot.',
    'Tap LOG READING to write a reading into the record. A diagnosis counts only when the readings behind it are in the record. Repairs are made with POWER OFF, and every repair is retested.',
  ],
  figure: {
    caption:
      'The unit’s schematic: the test signal enters at TP1, RV1 sets the level at its wiper (TP2), C1 passes the signal to TP3, and the buffer U1 drives the output at TP4. Below the display, the service record holds the readings and the retest, and the DIAGNOSIS and ACTION cards follow it.',
    key: [
      'GEN: the bench signal generator, 1 V RMS at 1 kHz (gray with POWER OFF: unplugged)',
      'RV1: a 10 kΩ linear potentiometer (a resistor track with a sliding contact, the wiper)',
      'C1: a 10 µF, 25 V electrolytic coupling capacitor; + marks its + lead',
      'R1: a 1 MΩ resistor from TP3 to 0 V',
      'U1: the buffer, gain 1 (gray with POWER OFF: unpowered)',
      'TP1 to TP4: test points',
      'REF: the unit’s 0 V point, where the scope’s reference clip goes',
      'OUT: the unit’s output',
      'INLET: the power inlet, where the unit’s low-voltage supply plugs in',
      'CH1 and CLIP: the scope probe on a test point and its reference clip on REF',
      'RED and BLACK: the meter’s two leads, on the two points that PROBES picks',
      'Heat mark at INLET: a scorch mark beside the power inlet, on a job that has one',
    ],
  },
  model:
    'MODEL: ideal parts on a low-voltage board, with a 1 V RMS, 1 kHz test signal into TP1. The scope reads V RMS. With POWER OFF the test signal is unplugged, so the meter reads the unit’s own parts. Ω readings are shown once they settle: with C1 in the path, a real meter’s reading creeps for up to a minute first. A real unit reads a little differently.',
  controls: CONTROLS,
  hazard: {
    id: 'e20_hazard_check',
    title: 'HAZARD CHECK',
    details: [
      'Read the job’s symptom. Before you touch the unit, check it for a burning smell, smoke, heat, a scorch mark, or damage to the case, the cord or the power inlet.',
      'Pick what happens next.',
    ],
    choices: [
      {
        id: 'go_on',
        text: 'No warning signs. Go on with the troubleshooting, with the supply off for every change.',
        why: 'This fits a unit with no burning smell, smoke, heat, scorch mark or damage: the work goes on, and every change is made with the supply off. If any warning sign is present, this answer is wrong, because the work must stop.',
      },
      {
        id: 'stop',
        text: 'Stop. Unplug it only if you can do that without touching its metal or the damaged area. Label it out of service and hand it to a qualified technician.',
        why: 'This is the answer whenever there is a burning smell, smoke, heat, a scorch mark or damage: stop, secure, report. With no warning sign at all, stopping is more careful than the job needs, and the troubleshooting can go on with the supply off.',
        cautious: true,
      },
      {
        id: 'probe_live',
        text: 'Power it up and measure around the power inlet to find what is wrong.',
        why: 'This is never the right answer. Where there is a burning smell or a scorch mark, turning the power on can start a fire, and a probe can touch a dangerous voltage. Where there is no warning sign, the fault is found with the test points on the bench, not by probing the power inlet.',
        dangerous: true,
      },
    ],
    correctId: 'go_on',
    critical: true,
  },
  evidence: [
    {
      id: 'scope_tp1',
      label: 'TP1, input (scope, V RMS)',
      how: 'Scope probe on TP1, reference clip on the 0 V point, POWER ON.',
      at: { tool: 'scope', probes: 'tp1', power: 'on' },
    },
    {
      id: 'scope_tp2',
      label: 'TP2, RV1’s wiper (scope, V RMS)',
      how: 'Scope probe on TP2, reference clip on the 0 V point, POWER ON.',
      at: { tool: 'scope', probes: 'tp2', power: 'on' },
    },
    {
      id: 'scope_tp3',
      label: 'TP3, after C1 (scope, V RMS)',
      how: 'Scope probe on TP3, reference clip on the 0 V point, POWER ON.',
      at: { tool: 'scope', probes: 'tp3', power: 'on' },
    },
    {
      id: 'scope_tp4',
      label: 'TP4, output (scope, V RMS)',
      how: 'Scope probe on TP4, reference clip on the 0 V point, POWER ON.',
      at: { tool: 'scope', probes: 'tp4', power: 'on' },
    },
    {
      id: 'ohm_pot_track',
      label: 'RV1 track, end to end (Ω)',
      how: 'Meter on Ω across the two ends of RV1’s track, from TP1 to the 0 V end, POWER OFF.',
      at: { tool: 'meter_ohms', probes: 'pot_track', power: 'off' },
    },
    {
      id: 'ohm_wiper_track',
      label: 'RV1 wiper to track (Ω)',
      how: 'Meter on Ω from the wiper, TP2, to the 0 V end of RV1’s track, POWER OFF.',
      at: { tool: 'meter_ohms', probes: 'wiper_track', power: 'off' },
    },
    {
      id: 'ohm_tp3_0v',
      label: 'TP3 to 0 V (Ω)',
      how: 'Meter on Ω from TP3 to the 0 V point, POWER OFF.',
      at: { tool: 'meter_ohms', probes: 'tp3_0v', power: 'off' },
    },
  ],
  diagnoses: [
    {
      id: 'dx_no_input',
      text: 'No test signal reaches the input, TP1, so the whole path is silent.',
      why: 'This fits only when TP1 reads 0 V. When TP1 reads the 1 V test signal, the input is fine and the fault is further along.',
    },
    {
      id: 'dx_open_wiper',
      text: 'RV1’s wiper has lost contact with its track.',
      why: 'This fits when TP1 has the signal, TP2 reads 0 V, and the meter reads OL from the wiper to the track. A good RV1 set halfway reads 5 kΩ there.',
    },
    {
      id: 'dx_short_tp2',
      text: 'Something after the wiper shorts TP2 to 0 V.',
      why: 'This fits a dead TP2 only when the meter reads close to 0 Ω from the wiper to the 0 V end of the track. A reading of OL or 5 kΩ there rules this out.',
    },
    {
      id: 'dx_open_c1',
      text: 'C1, the coupling capacitor, is open, so no signal passes it.',
      why: 'This fits when TP2 has the signal, TP3 reads 0 V, and the meter finds no short from TP3 to 0 V (it reads R1’s 1 MΩ). C1 is then the only part between a good TP2 and a dead TP3. TP2 can even read a little high, 500 mV, because nothing after an open C1 loads the wiper.',
    },
    {
      id: 'dx_short_tp3',
      text: 'Something after C1 shorts TP3 to 0 V, so U1 gets no signal.',
      why: 'This fits a dead TP3 only when the meter reads close to 0 Ω from TP3 to 0 V. A reading of 1 MΩ there is R1 alone, with no short. A short at TP3 would also pull TP2 close to 0 V, because C1 passes the test signal, so a TP2 that reads the signal rules out this short too.',
    },
    {
      id: 'dx_buffer',
      text: 'The buffer, U1, has failed, so its output stays at 0 V.',
      why: 'This fits only when TP3 has the signal and TP4 does not. When TP3 is already dead, the signal is lost before it reaches U1.',
    },
    {
      id: 'dx_nothing',
      text: 'Nothing is wrong with the unit: the report was a mistake.',
      why: 'This fits only when every reading matches the SHOULD value beside it. A test point at 0 V where 498.8 mV belongs is a fault.',
    },
    {
      id: 'dx_hazard',
      text: 'Signs of burning at the power inlet: a hazard, not a fault to trace here.',
      why: 'A burning smell and a scorch mark mean stop work, label the unit out of service and report it. Finding the cause is work for a qualified technician.',
    },
  ],
  actions: [
    {
      id: 'act_replace_rv1',
      text: 'With POWER OFF, replace RV1 with a 10 kΩ linear potentiometer: the same value and taper.',
      why: 'This fits an open wiper. The same value and taper (how the resistance changes as the knob turns) keep the level control working as the schematic says. Afterward, retest TP2 and TP4.',
    },
    {
      id: 'act_replace_c1',
      text: 'With POWER OFF, replace C1 with a 10 µF, 25 V capacitor, its + lead on the board’s + mark.',
      why: 'This fits an open C1. The same value and voltage rating, fitted the right way around, match the schematic. Afterward, retest TP3 and TP4.',
    },
    {
      id: 'act_replace_u1',
      text: 'With POWER OFF, replace the buffer, U1, with the same type of part, fitted the right way around.',
      why: 'This fits only a buffer that the readings prove faulty: the signal at TP3 and none at TP4. For any other fault, a new U1 leaves the fault in place.',
    },
    {
      id: 'act_replace_all',
      text: 'With POWER OFF, replace RV1, C1 and U1 together, so every part on the signal path is new.',
      why: 'This is swapping parts blindly. Good parts are changed for nothing, each change can add a new fault, and the record would not show which part had failed.',
    },
    {
      id: 'act_nothing',
      text: 'Replace nothing, and hand the unit back to the owner as it is.',
      why: 'This fits a unit whose readings all match their SHOULD values. When a test point reads 0 V where 498.8 mV belongs, a part has failed, and the readings point to the repair.',
    },
    {
      id: 'act_stop',
      text: 'Stop: label it out of service and hand it to a qualified technician.',
      why: 'This is the action for any hazard: a burning smell, smoke, heat, a scorch mark or damage. For a fault with no warning sign, the readings point to the repair instead.',
    },
  ],
  jobs: [
    {
      id: 'job_1',
      label: 'JOB 1',
      symptom:
        'The owner reports no sound at the output. The unit does not smell of anything, it is not hot, and the case looks undamaged.',
      faultId: 'open_wiper',
      required: ['scope_tp4', 'scope_tp2', 'scope_tp1', 'ohm_wiper_track'],
      diagnosisId: 'dx_open_wiper',
      actionId: 'act_replace_rv1',
      verify: ['scope_tp2', 'scope_tp4'],
      debrief:
        'Symptom: no sound at the output, and TP4 read 0 V. Evidence: TP1 read 1 V but TP2 read 0 V, and with POWER OFF the meter read OL from the wiper to the track, where a good RV1 reads 5 kΩ. Cause: RV1’s wiper had lost contact with its track, so no signal left the potentiometer. Repair: with POWER OFF, RV1 was replaced with a 10 kΩ linear potentiometer. Verification: TP2 and TP4 read 498.8 mV again.',
    },
    {
      id: 'job_2',
      label: 'JOB 2',
      symptom:
        'The owner reports no sound at the output. Nothing smells, nothing is hot, and the case and the cord look undamaged.',
      faultId: 'open_c1',
      required: ['scope_tp4', 'scope_tp2', 'scope_tp3', 'ohm_tp3_0v'],
      diagnosisId: 'dx_open_c1',
      actionId: 'act_replace_c1',
      verify: ['scope_tp3', 'scope_tp4'],
      debrief:
        'Symptom: no sound at the output, and TP4 read 0 V. Evidence: TP2 read 500 mV but TP3 read 0 V, and with POWER OFF the meter read 1 MΩ from TP3 to 0 V, which is R1 alone and no short. Cause: C1 was open, so the signal stopped at the capacitor. Repair: with POWER OFF, C1 was replaced with a 10 µF, 25 V capacitor, its + lead on the board’s + mark. Verification: TP3 and TP4 read 498.8 mV again.',
    },
    {
      id: 'job_3',
      label: 'JOB 3',
      symptom:
        'The owner reports that the unit stopped working and smells of burning. There is a dark scorch mark beside its power inlet.',
      faultId: 'stop_scorched_inlet',
      stopWork: true,
      required: [],
      diagnosisId: 'dx_hazard',
      actionId: 'act_stop',
      verify: [],
      debrief:
        'Symptom: the unit smelled of burning and had a scorch mark beside its power inlet. Evidence: what you could smell and see was enough, and no reading was taken. Cause: unknown; a burning smell and a scorch mark mean parts have overheated, and finding why is a job for a qualified technician. Repair: none on this bench; the unit was labeled out of service and handed over. Verification: that belongs to the qualified technician, after the repair.',
    },
  ],
  takeaway:
    'Every job starts with the hazard check. After that, each reading rules causes in or out, the diagnosis rests on logged evidence, the repair is made with the supply off, and the retest proves it.',
  glossary: ['Open circuit', 'Short circuit', 'Oscilloscope', 'Signal Generator'],
};
