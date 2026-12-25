/**
 * Electronics Workbench Lab: final Case A, "Dead audio cable" (spec §12 Case A,
 * §7 Lesson 5; DECISIONS.md E10 and the build rules). Pure data, zero React.
 *
 * The bench: one three-conductor XLR microphone cable, unplugged at BOTH ends
 * and connected to nothing, and a meter (OFF / Ω / BEEP). End A is the female
 * XLR, end B the male XLR. PROBES picks the two pins the probes touch: three
 * end-to-end paths (continuity) and three same-end pairs at end A (isolation).
 * FLEX bends the cable next to one connector while the meter reads.
 *
 * NO STOP-WORK JOB in this case (allowed for Case A). The lab's stop-work jobs
 * are Case C job 3 and Lesson 20. STOP_CHOICE_ID is still exported so the page
 * code is the same for every case; on this card it is a cautious wrong answer.
 *
 * MODEL VALUES (the engine builder matches these exactly):
 *   good conductor, end to end ........ 0.3 Ω (in this model)
 *   stray strand between pin 2 and 3 .. 0.2 Ω (in this model, read at end A)
 *   open path / isolation ............. OL ({ open: true } in the engine)
 *   Only Ω mode logs a reading. BEEP shows the meter's continuity mark only:
 *   where a meter beeps differs between meters (spec: no universal threshold),
 *   so the record takes the Ω number. METER OFF + FLEX bent = a strain-relief
 *   look at the bent end's clamp (the two ca_sr_* readings).
 *
 * FAULTS (faultId):
 *   ca_open_pin2         job 1: the pin 2 wire has come off its pin at end B.
 *   ca_bridge_23         job 2: a stray wire strand joins pin 2 and pin 3 at end A.
 *   ca_intermittent_pin3 job 3: the pin 3 wire is cracked next to its joint at
 *                        end A; end A's strain-relief clamp is loose. Open (OL)
 *                        only while the cable is bent at end A.
 *
 * TABLE: every reading, BEFORE the action / AFTER the right action
 *   reading        | job 1 before | job 1 after | job 2 before | job 2 after | job 3 before | job 3 after
 *   ca_c1  A1 B1   | 0.3 Ω        | 0.3 Ω       | 0.3 Ω        | 0.3 Ω       | 0.3 Ω        | 0.3 Ω
 *   ca_c2  A2 B2   | OL           | 0.3 Ω       | 0.3 Ω        | 0.3 Ω       | 0.3 Ω        | 0.3 Ω
 *   ca_c3  A3 B3   | 0.3 Ω        | 0.3 Ω       | 0.3 Ω        | 0.3 Ω       | 0.3 Ω        | 0.3 Ω
 *   ca_c3_bend_a   | 0.3 Ω        | 0.3 Ω       | 0.3 Ω        | 0.3 Ω       | OL           | 0.3 Ω
 *   ca_c3_bend_b   | 0.3 Ω        | 0.3 Ω       | 0.3 Ω        | 0.3 Ω       | 0.3 Ω        | 0.3 Ω
 *   ca_i12 A1 A2   | OL           | OL          | OL           | OL          | OL           | OL
 *   ca_i13 A1 A3   | OL           | OL          | OL           | OL          | OL           | OL
 *   ca_i23 A2 A3   | OL           | OL          | 0.2 Ω        | OL          | OL           | OL
 *   ca_sr_a        | clamp grips the jacket (every job, every time) EXCEPT job 3 before: jacket slides in the clamp
 *   ca_sr_b        | clamp grips the jacket (every job, before and after)
 *   Pin 1, pin 2 and every isolation reading do not change with FLEX in any job
 *   (their `at` leaves FLEX out). Any wrong action leaves the BEFORE values.
 *
 * RIGHT ANSWERS: job 1 ca_dx_open2 + ca_act_fix2; job 2 ca_dx_bridge23 +
 *   ca_act_clear23; job 3 ca_dx_int3 + ca_act_fix3. Hazard: ca_hz_go.
 * PART-CHANGING ACTIONS: ca_act_fix2, ca_act_clear23, ca_act_fix3, ca_act_fix1
 *   change the cable. This bench has NO POWER key (the cable is unplugged at
 *   both ends, and the hazard card checks that), so nothing on this case is
 *   ever refused for power: data/caseParts.ts lists no actions for case_a_cable
 *   (lead ruling 2026-12-14, comment only).
 * START (suggested): job=job_1, meter=off, probes=a1_b1, flex=still.
 */
import type { CaseDef } from '../labTypes';

/** The hazard card's stop choice (the page accepts only it on a stopWork job; Case A has none). */
export const STOP_CHOICE_ID = 'ca_hz_stop';

export const CASE_A: CaseDef = {
  id: 'case_a_cable',
  title: 'Dead audio cable',
  unit: 'case_a_pass',
  brief: [
    'Each job brings a customer’s XLR microphone cable with three conductors (three wires inside, one for each of pins 1, 2 and 3). The cable is unplugged at both ends and connected to nothing.',
    'This bench is a model: the meter and the cable are simulated, and every reading comes from the model.',
    'A diagnosis counts only when the service record holds the readings behind it: continuity (an unbroken path from one end to the other) for all three conductors, and isolation (no path) between each pair of pins.',
    'The SHOULD readout beside each reading shows what a working cable reads at the same spot.',
    'There is no timer, and you can retake the case as often as you like.',
  ],
  figure: {
    caption:
      'The XLR cable on the bench, end A on the left and end B on the right, with the meter’s two probes on the pins that PROBES picks. The meter’s display shows the resistance between those two pins.',
    key: [
      'END A FRONT: end A, the female XLR connector (the end that plugs onto a mic), seen from the front, the side that plugs in.',
      'END B FRONT: end B, the male XLR connector (the end that plugs into a mixer input), seen from the front, the side that plugs in.',
      '1, 2, 3: the pin numbers, each just outside the connector beside its pin. The pins sit in their true places, and the female face is a mirror image of the male face.',
      'Pin 1: the shield (the braid or foil around the two signal wires).',
      'Pin 2 and pin 3: the two signal wires, called the pair.',
      'Red probe and black probe: the meter’s two test leads. Each metal tip touches a pin, and each lead runs down to the meter.',
      'Ω: ohms, the unit of resistance.',
      'OL: what the meter shows when it finds no path it can measure, an open circuit.',
      'Clamp: the strain relief, which grips the cable’s outer jacket so a pull or a bend does not reach the solder joints.',
      'Arch in the cable beside a connector: the cable is being bent there (FLEX).',
      'Close-up box: a closer view of one clamp, drawn when the meter is OFF and the cable is bent at that end. It shows whether the clamp grips the jacket.',
      'REWORKED and amber rings: where the repair was done: on the pins and, if the clamp was tightened, on the clamp too.',
    ],
  },
  model:
    'MODEL: an ideal meter and a simple cable; in this model a good conductor reads 0.3 Ω from end to end, a stray strand of wire between two pins reads 0.2 Ω, and a break reads OL. A wire that breaks when the cable is bent reads OL here for as long as it is bent; a real one often flickers between OL and a low reading as the cable moves. A real cable and a real meter read a little differently.',
  controls: [
    { id: 'job', label: 'JOB', range: 'JOB 1 / JOB 2 / JOB 3', note: 'Picks which customer’s cable is on the bench.' },
    {
      id: 'meter',
      label: 'METER',
      range: 'OFF / Ω / BEEP',
      note: 'Ω shows the resistance between the probes. BEEP shows a continuity mark when the resistance is low; the resistance at which a meter beeps differs from meter to meter, so the record takes the Ω number.',
    },
    {
      id: 'probes',
      label: 'PROBES',
      range: 'A1 TO B1 / A2 TO B2 / A3 TO B3 / A1 TO A2 / A1 TO A3 / A2 TO A3',
      note: 'Picks the two pins the probes touch: the letter is the end of the cable and the number is the pin.',
    },
    {
      id: 'flex',
      label: 'FLEX',
      range: 'STILL / BEND AT A / BEND AT B',
      note: 'Holds the cable still, or bends it right next to the connector at end A or at end B while the meter reads.',
    },
    { id: 'log', label: 'LOG READING', range: 'TAP', note: 'Writes the reading the bench shows now into the service record.' },
  ],
  hazard: {
    id: 'ca_hazard',
    title: 'Hazard check before the first reading',
    details: [
      'The meter’s Ω and BEEP modes send a small test current of their own through whatever the probes touch, so they are only for a circuit with no power on it.',
      'A cable still plugged into working equipment can carry that equipment’s voltage, such as phantom power (the DC voltage a mixer can send down pin 2 and pin 3 to run a condenser mic).',
      'What is the right call before you take the first reading on this job’s cable?',
    ],
    choices: [
      {
        id: 'ca_hz_plugged',
        text: 'Leave the cable plugged into the mixer and the mic, so you test it in the setup where the fault showed up.',
        why: 'An Ω or BEEP test on a cable still plugged into powered equipment gives a wrong reading and can damage the meter or the equipment, because the mixer’s voltage, such as phantom power on pin 2 and pin 3, can still be on the cable. Unplug both ends first.',
        dangerous: true,
      },
      {
        id: 'ca_hz_one_end',
        text: 'Unplug the mic end only. The mixer end can stay in, because the mixer’s faders are down.',
        why: 'A fader controls the sound level, not the voltage on the input pins: phantom power can still be on pin 2 and pin 3. One end still plugged in means the cable can still carry power. Unplug both ends.',
        dangerous: true,
      },
      {
        id: 'ca_hz_go',
        text: 'Confirm that both ends are unplugged from everything. The report shows no hazard, so go on with the readings.',
        why: 'Right. Ω and BEEP readings are only for a circuit with no power on it. Looking at both ends confirms that nothing powered is still connected, and nothing in the report, such as smoke, a burning smell or a shock, says to stop.',
      },
      {
        id: 'ca_hz_stop',
        text: 'Stop work: do not test the cable. Label it out of service and hand it to a qualified technician.',
        why: 'Stopping is the answer when the report shows a hazard clue such as smoke, a burning smell, a shock or a damaged wall-power part. When the report shows none and the cable is unplugged at both ends, stopping is more careful than the job needs: the meter can test it.',
        cautious: true,
      },
    ],
    correctId: 'ca_hz_go',
    critical: true,
  },
  evidence: [
    {
      id: 'ca_c1',
      label: 'Pin 1, end A to end B (continuity)',
      how: 'METER on Ω and PROBES on A1 TO B1: the meter reads the shield wire from one end of the cable to the other.',
      at: { meter: 'ohms', probes: 'a1_b1' },
    },
    {
      id: 'ca_c2',
      label: 'Pin 2, end A to end B (continuity)',
      how: 'METER on Ω and PROBES on A2 TO B2: the meter reads the pin 2 wire from one end of the cable to the other.',
      at: { meter: 'ohms', probes: 'a2_b2' },
    },
    {
      id: 'ca_c3',
      label: 'Pin 3, end A to end B, cable still (continuity)',
      how: 'METER on Ω, PROBES on A3 TO B3 and FLEX on STILL: the meter reads the pin 3 wire from one end to the other with the cable at rest.',
      at: { meter: 'ohms', probes: 'a3_b3', flex: 'still' },
    },
    {
      id: 'ca_c3_bend_a',
      label: 'Pin 3, end A to end B, bent at end A',
      how: 'METER on Ω, PROBES on A3 TO B3 and FLEX on BEND AT A: the meter reads the pin 3 wire while the cable is bent next to end A’s connector.',
      at: { meter: 'ohms', probes: 'a3_b3', flex: 'bend_a' },
    },
    {
      id: 'ca_c3_bend_b',
      label: 'Pin 3, end A to end B, bent at end B',
      how: 'METER on Ω, PROBES on A3 TO B3 and FLEX on BEND AT B: the meter reads the pin 3 wire while the cable is bent next to end B’s connector.',
      at: { meter: 'ohms', probes: 'a3_b3', flex: 'bend_b' },
    },
    {
      id: 'ca_i12',
      label: 'End A, pin 1 to pin 2 (isolation)',
      how: 'METER on Ω and PROBES on A1 TO A2: the meter reads between the shield and the pin 2 wire at the same end, where a good cable has no path.',
      at: { meter: 'ohms', probes: 'a1_a2' },
    },
    {
      id: 'ca_i13',
      label: 'End A, pin 1 to pin 3 (isolation)',
      how: 'METER on Ω and PROBES on A1 TO A3: the meter reads between the shield and the pin 3 wire at the same end, where a good cable has no path.',
      at: { meter: 'ohms', probes: 'a1_a3' },
    },
    {
      id: 'ca_i23',
      label: 'End A, pin 2 to pin 3 (isolation)',
      how: 'METER on Ω and PROBES on A2 TO A3: the meter reads between the two signal wires at the same end, where a good cable has no path.',
      at: { meter: 'ohms', probes: 'a2_a3' },
    },
    {
      id: 'ca_sr_a',
      label: 'End A strain relief, cable bent',
      how: 'METER on OFF and FLEX on BEND AT A: you look at end A’s clamp while the cable is bent, and the record notes whether the clamp grips the jacket.',
      at: { meter: 'off', flex: 'bend_a' },
    },
    {
      id: 'ca_sr_b',
      label: 'End B strain relief, cable bent',
      how: 'METER on OFF and FLEX on BEND AT B: you look at end B’s clamp while the cable is bent, and the record notes whether the clamp grips the jacket.',
      at: { meter: 'off', flex: 'bend_b' },
    },
  ],
  diagnoses: [
    {
      id: 'ca_dx_good',
      text: 'The cable is good: the fault is in the customer’s equipment.',
      why: 'This fits only a record where every conductor reads 0.3 Ω from end A to end B, every isolation reading is OL, and pin 3 stays at 0.3 Ω when the cable is bent at either end.',
    },
    {
      id: 'ca_dx_open2',
      text: 'Pin 2 is open: its wire has a break somewhere between end A and end B.',
      why: 'This fits a record where pin 2 reads OL from end A to end B while pin 1 and pin 3 read 0.3 Ω and every isolation reading is OL. An OL on a wire that should be an unbroken path means the path is broken.',
    },
    {
      id: 'ca_dx_bridge23',
      text: 'Pin 2 and pin 3 are joined: something connects the two signal wires to each other.',
      why: 'This fits a record where all three conductors read 0.3 Ω from end to end but end A, pin 2 to pin 3, reads a low resistance instead of OL. A continuity test alone misses this fault; only the isolation reading shows it.',
    },
    {
      id: 'ca_dx_int3',
      text: 'Pin 3 has an intermittent connection (a path that breaks only at times) near end A.',
      why: 'This fits a record where every reading is normal with the cable still, pin 3 reads OL with the cable bent at end A, and pin 3 stays at 0.3 Ω with the cable bent at end B.',
    },
    {
      id: 'ca_dx_shield',
      text: 'Pin 1, the shield, is open: its wire has a break between end A and end B.',
      why: 'This fits only a record where pin 1 reads OL from end A to end B. A good pin 1 reading says nothing about pin 2 and pin 3: each conductor needs its own reading.',
    },
  ],
  actions: [
    {
      id: 'ca_act_fix2',
      text: 'Open both connectors to find the pin 2 break. Solder the wire back on where it came off its pin, or replace the cable if both joints are good, then retest.',
      why: 'This fits a record where pin 2 reads OL from end to end and nothing else is wrong. The break could be at either end, so both connectors are opened and looked at before anything is soldered. If both joints are good, the break is inside the cable.',
    },
    {
      id: 'ca_act_clear23',
      text: 'Open both connectors, remove the stray strand joining pin 2 and pin 3, check that every joint stands clear of its neighbors, then retest.',
      why: 'This fits a record where pin 2 to pin 3 reads a low resistance at end A while every conductor reads 0.3 Ω from end to end. Removing what joins the two pins brings that isolation reading back to OL.',
    },
    {
      id: 'ca_act_fix3',
      text: 'Cut the cable back at end A past the bent length, solder all three wires to their pins again, tighten the strain relief clamp onto the jacket, then retest.',
      why: 'This fits a record where pin 3 opens only when the cable is bent at end A. A wire that cracks next to its joint usually does so because the clamp let the cable bend there, so the clamp is fixed along with the joint. The other two wires were bent at the same spot, so all three are soldered again.',
    },
    {
      id: 'ca_act_fix1',
      text: 'Open both connectors, solder pin 1, the shield, again at both ends, check that the solder has flowed onto each wire and its cup (the hollow end of the pin), then retest.',
      why: 'This fits a record where pin 1 reads OL from end to end, but only if the break is at a joint: a break inside the cable needs a new cable. Work on pin 1 does nothing for a fault on pin 2 or pin 3.',
    },
    {
      id: 'ca_act_nothing',
      text: 'The cable is fine: replace nothing, and hand it back to the customer with the readings in the service record.',
      why: 'This fits only a record where every conductor reads 0.3 Ω, every isolation reading is OL, and pin 3 holds steady when the cable is bent at either end. Any OL on a conductor, or any low reading between two pins, means the cable has a fault.',
    },
  ],
  jobs: [
    {
      id: 'ca_job_1',
      label: 'JOB 1',
      symptom:
        'A customer says a dynamic mic on this cable gives very little sound. The same mic on a spare cable works.',
      faultId: 'ca_open_pin2',
      required: ['ca_c1', 'ca_c2', 'ca_c3', 'ca_i12', 'ca_i13', 'ca_i23'],
      diagnosisId: 'ca_dx_open2',
      actionId: 'ca_act_fix2',
      verify: ['ca_c1', 'ca_c2', 'ca_c3', 'ca_i12', 'ca_i13', 'ca_i23', 'ca_sr_a', 'ca_sr_b'],
      debrief:
        'The customer heard very little sound from a mic on this cable. Pin 2 read OL from end A to end B, while pin 1 and pin 3 read 0.3 Ω and all three isolation readings at end A read OL. Opening both connectors showed that the pin 2 wire had come off its pin at end B. You soldered the pin 2 wire back on and closed the strain relief. Pin 2 now reads 0.3 Ω from end to end, the isolation readings still read OL, and both clamps grip the jacket.',
    },
    {
      id: 'ca_job_2',
      label: 'JOB 2',
      symptom:
        'A different customer says almost no sound comes through this cable from their mic, though the cable looks fine. Their spare cable works.',
      faultId: 'ca_bridge_23',
      required: ['ca_c1', 'ca_c2', 'ca_c3', 'ca_i12', 'ca_i13', 'ca_i23'],
      diagnosisId: 'ca_dx_bridge23',
      actionId: 'ca_act_clear23',
      verify: ['ca_c1', 'ca_c2', 'ca_c3', 'ca_i12', 'ca_i13', 'ca_i23', 'ca_sr_a', 'ca_sr_b'],
      debrief:
        'The customer heard almost no sound through this cable. All three conductors read 0.3 Ω from end to end, so continuity readings alone made the cable look good, but end A, pin 2 to pin 3, read 0.2 Ω instead of OL. A stray strand of wire at end A was touching both pins and joining the two signal wires. You removed the strand and checked that every joint stood clear of its neighbors. Pin 2 to pin 3 now reads OL, every conductor still reads 0.3 Ω, and both clamps grip the jacket.',
    },
    {
      id: 'ca_job_3',
      label: 'JOB 3',
      symptom:
        'A customer says the sound from a mic on this cable crackles and cuts out when someone moves the cable.',
      faultId: 'ca_intermittent_pin3',
      required: ['ca_c1', 'ca_c2', 'ca_c3', 'ca_i12', 'ca_i13', 'ca_i23', 'ca_c3_bend_a', 'ca_c3_bend_b', 'ca_sr_a', 'ca_sr_b'],
      diagnosisId: 'ca_dx_int3',
      actionId: 'ca_act_fix3',
      verify: [
        'ca_c1', 'ca_c2', 'ca_c3', 'ca_i12', 'ca_i13', 'ca_i23', 'ca_c3_bend_a', 'ca_c3_bend_b', 'ca_sr_a', 'ca_sr_b',
      ],
      debrief:
        'The customer heard crackles and dropouts when the cable moved. With the cable still, every reading was normal. Pin 3 read OL with the cable bent at end A and stayed at 0.3 Ω with the cable bent at end B. With the cable bent, the jacket slid in end A’s clamp, while end B’s clamp gripped it. The pin 3 wire was cracked next to its joint at end A, where the loose clamp let the cable bend. You cut the cable back at end A past the bent length, soldered all three wires to their pins again and tightened the clamp onto the jacket. Pin 3 now reads 0.3 Ω with the cable bent at either end, the isolation readings read OL, and both clamps grip the jacket.',
    },
  ],
  takeaway:
    'A cable passes only when each of its three conductors reads as an unbroken path from end to end, no two pins are joined, and the readings hold while the cable is bent at each end. A cable can pass every continuity reading and still have two pins joined.',
  glossary: ['Resistance', 'Open circuit', 'Short circuit', 'XLR Connector', 'Cable Tester', 'Phantom Power'],
};
