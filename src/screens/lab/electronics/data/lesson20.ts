/**
 * Electronics Workbench Lab — Lesson 20, "Systematic troubleshooting" (spec
 * §10 Lesson 20, §12, §13; plan §4 row 20; DECISIONS E10, E11). Pure data,
 * zero React. Builder DATA-E (TAG DATAE), 2026-12-14.
 *
 * PAGE: a CASE page (`interaction.kind: 'simulator'`) driven by CASE_20
 * (./case20.ts): the bench, the service record, the HAZARD CHECK card, the
 * DIAGNOSIS and ACTION choices (on the page, not in the dock) and three fixed
 * jobs. The unit's model, every reading per job, the refusals and the hazard
 * card's right choice per job are in case20.ts's header; they are not repeated
 * here. `interaction.controls` below is the SAME list as CASE_20.controls,
 * written out again because lesson files import types only (a test should pin
 * deep equality).
 *
 * Page state ids reported for the guide (`target.control: 'state'`):
 *   e20_hazard   the job's HAZARD CHECK is open (no right answer yet)
 *   e20_go_on    the HAZARD CHECK was answered 'go_on' on a job without stopWork
 *   e20_stop     JOB 3: the HAZARD CHECK was answered STOP_CHOICE_ID ('stop')
 *   e20_diagnosed  the right diagnosis is picked (stage act); e20_verified  the right action is done (after it)
 *   e20_job_passed the job is passed (every CHECK AGAIN reading logged after the action)
 *   (which state is true when: benches/case20Model.ts lessonStates20.)
 * HOW THE CASE PAGE WORKS (pages/CasePage.tsx; BENCH-E2 2026-12-14): nothing
 *   on the bench can be touched until the job's HAZARD CHECK is answered
 *   correctly, so on JOB 3 no probing is possible at all; JOB is locked while
 *   POWER is ON, and picking another job returns the bench to START.
 *
 * START: job=job_1, tool=scope, probes=tp4, power=off, HAZARD CHECK of JOB 1
 *   open and unanswered, every record empty.
 * TASK DONE WHEN: all three CASE_20 jobs are passed on the page (CaseJob rules:
 *   hazard card right for that job; every `required` reading logged; the right
 *   diagnosis; the right action picked with POWER OFF; every `verify` reading
 *   logged after the action. JOB 3: the stop choice; the page allows no reading,
 *   POWER ON or LOG READING on that unit). Unit `e20_jobs` (= CASE_20.unit).
 * POWER OFF moments: one per repair job (the Ω reading and the repair share it).
 * KEEP for power_on: job=job_1, tool=scope, probes=tp4.
 * KEEP for probe_tp2: job=job_1, tool=scope, power=on.
 * KEEP for probe_tp1: job=job_1, tool=scope, power=on.
 * power_off_ohms is ONE step for two taps (POWER OFF, then TOOL METER Ω), kept as one step since pass 2 (it once let the guide fit in seven steps) and still
 *   ends with a logged reading (lead's ruling 1, pass 2): done = power off AND tool meter_ohms.
 * KEEP for power_off_ohms: job=job_1. REQUIRES probes=pot_track for its NOTICE.
 * KEEP for wiper_track: job=job_1, tool=meter_ohms, power=off.
 * KEEP for log_wiper: job=job_1 (target: the page's `log`, the evidence id last logged).
 * FX7 2026-12-15 (review CG-4-002, lead's ruling 2): the guide walks JOB 1 to PASSED in the exact flow the cases use.
 *   Each NEEDED reading is logged when it is taken (log_tp4, log_tp2, log_tp1, log_wiper), then the diagnosis
 *   (pick_diagnosis, target state e20_diagnosed), the action with POWER OFF (pick_action, state e20_verified),
 *   and the retest, one action per step (retest_scope, retest_on, retest_tp2, relog_tp2: `log` = 'scope_tp2' after the
 *   action, retest_tp4, relog_tp4: state e20_job_passed). The two card steps carry showMe: false. Their spots ew.20.diagnosis and ew.20.action are
 *   pages/CasePage.tsx's DIAGNOSIS and ACTION sections (PAGE_ANCHORS_20).
 */
import type { ElectronicsLessonDef } from '../labTypes';

export const LESSON_20: ElectronicsLessonDef = {
  id: 'e20_troubleshooting',
  num: 20,
  section: 'E',
  title: 'Systematic troubleshooting',
  purpose:
    'You’ll see how a technician moves from a symptom to a proven cause: a hazard check first, then readings that rule possible causes in or out, one repair, and a retest.',
  points: [
    'Check for hazards before anything else. A burning smell, smoke, heat, a scorch mark or damage means stop work, label the unit out of service, report it and hand it to a qualified technician. Then confirm the symptom yourself.',
    'Check the simple things first: the settings, the cables and the power switch. Then look before you measure: loose parts, cracked solder, damage. Get the schematic, and write down what each test point SHOULD read before you take a single reading.',
    'Start in the middle of the signal path. A good reading there means the signal is lost after that point; a bad reading means it is lost before that point. Each reading rules causes in or out and halves the search again.',
    'When two causes fit the same reading, take a second reading that tells them apart before you decide. Change one thing at a time, with the supply off, then retest and write down what you found and what you did.',
    'Never swap parts blindly. Never bypass a fuse or fit a bigger one: a blown fuse means something drew too much current, and that cause has to be found first.',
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
  interaction: {
    kind: 'simulator',
    unit: 'e20_jobs',
    intro:
      'Three jobs on one small unit: a level control and a buffer (a stage with a gain of 1 that passes the signal on at the same level). Each job opens with the HAZARD CHECK. Then take readings and tap LOG READING to write each one into the service record. The DIAGNOSIS and ACTION cards follow the record. You pass a job with no warning signs when its readings are in the record, the right diagnosis and action are picked, and the retest is in the record.',
    controls: [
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
    ],
    states: [
      {
        id: 'e20_hazard',
        label: 'Hazard check open',
        caption:
          'The job’s symptom is shown and the HAZARD CHECK card is open. Nothing on the bench can be touched until the card is answered correctly.',
      },
      {
        id: 'e20_go_on',
        label: 'No warning signs',
        caption:
          'The symptom and the unit show no burning smell, smoke, heat, scorch mark or damage. The work goes on, with the supply off for any change.',
      },
      {
        id: 'e20_signal_lost',
        label: 'Signal lost between two test points',
        caption:
          'One test point reads the signal (1 V at TP1 on JOB 1, 500 mV at TP2 on JOB 2) and the next one along reads 0 V. The signal is lost between those two points.',
      },
      {
        id: 'e20_diagnosed',
        label: 'Diagnosis made',
        caption:
          'The record supports one cause, and the diagnosis picked is the right one. The ACTION card is open: a part is changed only with POWER OFF.',
      },
      {
        id: 'e20_verified',
        label: 'Repair made',
        caption:
          'The repair is made. With POWER ON, TP2, TP3 and TP4 should now read 498.8 mV; the job is done once the readings marked CHECK AGAIN are logged again.',
      },
      {
        id: 'e20_job_passed',
        label: 'Job passed',
        caption:
          'The readings marked CHECK AGAIN are in the record after the repair. The job is passed, and WHAT THE EVIDENCE SHOWED sums it up.',
      },
      {
        id: 'e20_stop',
        label: 'Stopped and handed over',
        caption:
          'The unit is unplugged without touching its metal or the damaged area, labeled out of service and handed to a qualified technician. No reading is taken. That is the whole job.',
      },
      {
        id: 'e20_ohms_refused',
        label: 'Ω refused with POWER ON',
        caption: 'The meter shows no Ω reading while the unit is powered.',
        alert:
          'The bench will not take an Ω reading while POWER is ON. On a powered circuit a resistance reading means nothing and can damage the meter. Tap POWER and pick OFF first.',
      },
      {
        id: 'e20_repair_refused',
        label: 'Repair refused with POWER ON',
        caption: 'No part is changed while the unit is powered.',
        alert: 'A part is changed only with POWER OFF. Tap POWER and pick OFF first, then pick the action again.',
      },
    ],
  },
  checks: [
    {
      id: 'e20_q1',
      prompt:
        'A signal path has four test points. TP1 reads the test signal and TP4 reads 0 V. Which reading do you take next?',
      choices: [
        {
          id: 'a_tp4_again',
          text: 'TP4 again, with a second scope, to be sure of the 0 V.',
          why: 'TP4 is already known to read 0 V. A second look there tells you nothing new about where the signal stops.',
        },
        {
          id: 'b_middle',
          text: 'TP2 or TP3, near the middle of the signal path.',
          why: 'Right. Either result rules out about half of the path: a good reading in the middle means the signal is lost after that point, and a bad one means it is lost before that point. Each reading halves the search.',
        },
        {
          id: 'c_replace',
          text: 'None: replace the buffer, since the buffer drives TP4.',
          why: 'No reading has shown the buffer is faulty. The signal could be lost anywhere between TP1 and TP4, so the next step is a reading, not a part.',
        },
      ],
      correctId: 'b_middle',
    },
    {
      id: 'e20_q2',
      prompt: 'Two parts could each explain a dead TP2. Why not replace both at once?',
      choices: [
        {
          id: 'a_evidence',
          text: 'You would not learn which part failed, and a new part can add a fault.',
          why: 'Right. A reading that tells the two causes apart comes first. Then only the failed part is changed, and the record shows which one failed.',
        },
        {
          id: 'b_cheap',
          text: 'Replacing both is fine when both parts are cheap and quick to fit.',
          why: 'Price does not change the method. A blind swap still hides the cause and still risks a new fault from a part that did not need changing.',
        },
        {
          id: 'c_fastest',
          text: 'Replacing both is the best proof, because the symptom goes away.',
          why: 'The symptom going away does not show which part was at fault, so the record cannot say what failed. Only a reading that tells the two causes apart can show that.',
        },
      ],
      correctId: 'a_evidence',
    },
    {
      id: 'e20_q3',
      prompt: 'A unit’s fuse has blown, and a fuse with a higher rating is on the bench. What should you do?',
      choices: [
        {
          id: 'a_bigger',
          text: 'Fit the bigger fuse, so the unit can run without it blowing again.',
          why: 'Never. A bigger fuse lets more current flow before it blows, so the fault that blew the first fuse can overheat wiring and parts, and start a fire.',
          dangerous: true,
        },
        {
          id: 'b_bypass',
          text: 'Bypass the fuse for a quick test with the power on.',
          why: 'Never. With the fuse bypassed, nothing stops the current that blew it. A fuse is never bypassed, even for a moment.',
          dangerous: true,
        },
        {
          id: 'c_find_cause',
          text: 'Leave the bigger fuse out and find what drew too much current.',
          why: 'Right. The fuse did its job: a blown fuse means something drew too much current. That cause is found and repaired first, and only a fuse of the type and rating the maker specifies ever goes back in.',
        },
      ],
      correctId: 'c_find_cause',
    },
  ],
  checkUnit: 'e20_check',
  takeaway:
    'Hazards first. Then confirm the symptom, start in the middle, let each reading rule causes in or out, change one thing with the supply off, and retest. Never swap parts blindly, and never bypass a fuse or fit a bigger one.',
  glossary: ['Open circuit', 'Short circuit', 'Oscilloscope', 'Signal Generator', 'RMS', 'Fuse', 'Capacitor'],
  details: [
    {
      title: 'Why readings on a board can mislead',
      body: [
        'A resistance reading taken on a board includes every path between the two probes, not only the part you meant to measure.',
        'On this unit, Ω across C1 would run through RV1’s lower half, the 0 V line and R1, and read 1.005 MΩ whether C1 is good or open. That is why the bench offers TP3 TO 0 V instead of a reading across C1.',
      ],
    },
    {
      title: 'No fault found is a result too',
      body: [
        'Sometimes every reading matches what the record says it should be. Then the diagnosis is that nothing is wrong with the unit, and the action is to replace nothing.',
        'The problem is then somewhere else: the cable, the source, the settings or the equipment around the unit. Writing that down saves the next person from repeating the same readings.',
      ],
    },
  ],
  tour: [
    {
      id: 't_drawing',
      anchor: ['ew.20.drawing', 'ew.20.key'],
      says: 'The drawing is the unit’s schematic. The test signal enters at test point TP1, RV1 sets the level at TP2, C1 passes the signal to TP3, and the buffer U1 drives TP4, the output.',
    },
    {
      id: 't_symptom',
      anchor: ['ew.20.symptom'],
      says: 'The box under the display gives the job’s symptom and what to do next. Scroll the page down from this box to reach the HAZARD CHECK card and the service record.',
    },
    {
      id: 't_record',
      anchor: ['ew.20.record', 'ew.20.e20_hazard_check'],
      says: 'Each job starts with the HAZARD CHECK card. The service record below it holds your readings: the ones marked NEEDED before the diagnosis, and the ones marked CHECK AGAIN after the repair.',
    },
    {
      id: 't_controls',
      anchor: ['ew.20.job', 'ew.20.tool', 'ew.20.probes'],
      says: 'JOB picks one of three jobs. TOOL picks the scope or the meter on Ω (ohms, the unit of resistance). PROBES picks where the reading is taken.',
    },
    {
      id: 't_power_log',
      anchor: ['ew.20.power', 'ew.20.log', 'ew.20.readouts'],
      says: 'POWER feeds the unit and the test signal. LOG READING writes the number on the readout into the record. Only logged readings count as evidence.',
    },
  ],
  introduces: ['drawing', 'key', 'symptom', 'record', 'e20_hazard_check', 'job', 'tool', 'probes', 'power', 'log', 'readouts'],
  walkthrough: [
    {
      id: 'hazard_go_on',
      anchor: ['ew.20.symptom', 'ew.20.e20_hazard_check'],
      do: 'Read JOB 1’s symptom in the box under the display. Then scroll the page down to the HAZARD CHECK card and pick the answer that fits JOB 1.',
      notice: 'JOB 1’s symptom names no smell, heat or damage, so the work goes on, with the supply off for any change. The bench is open for readings.',
      why: 'Hazards come before troubleshooting. A burning smell, smoke, heat or a scorch mark would mean stop work, label the unit out of service, report it and hand it to a qualified technician.',
      target: { control: 'state', value: 'e20_go_on' },
      showMe: false,
    },
    {
      id: 'power_on',
      anchor: ['ew.20.power', 'ew.20.readouts'],
      do: 'Tap POWER and pick ON.',
      notice: 'The scope on TP4 reads 0 V (volts): the output really is silent. SHOULD, beside it, gives what a working unit reads there: 498.8 mV (millivolts).',
      why: 'Confirm the symptom yourself before you look for a cause. A report can be wrong, and your own reading is where the search starts.',
      target: { control: 'power', value: 'on' },
    },
    {
      id: 'log_tp4',
      anchor: ['ew.20.log', 'ew.20.record'],
      do: 'Tap LOG READING.',
      notice: 'Scroll the page to the SERVICE RECORD: it now shows 0 V on the line “TP4, output (scope, V RMS)”, and NEEDED is gone from that line.',
      why: 'A reading counts as evidence only once it is in the record. This one confirms the symptom: the output really is silent.',
      target: { control: 'log', value: 'scope_tp4' },
    },
    {
      id: 'probe_tp2',
      anchor: ['ew.20.probes', 'ew.20.readouts'],
      do: 'Tap PROBES and pick TP2.',
      notice: 'TP2 reads 0 V where 498.8 mV belongs, so the signal is already lost by TP2.',
      why: 'TP2 sits near the middle of the path. A bad reading there means the signal is lost before TP2, so the reading at TP3 can wait.',
      target: { control: 'probes', value: 'tp2' },
    },
    {
      id: 'log_tp2',
      anchor: ['ew.20.log', 'ew.20.record'],
      do: 'Tap LOG READING.',
      notice: 'Scroll the page to the SERVICE RECORD: it now shows 0 V on the line “TP2, RV1’s wiper (scope, V RMS)”, and NEEDED is gone from that line.',
      why: 'Each logged reading rules causes in or out. With 0 V at TP2 in the record, anyone who reads the record can see that the signal is lost before TP2.',
      target: { control: 'log', value: 'scope_tp2' },
    },
    {
      id: 'probe_tp1',
      anchor: ['ew.20.probes', 'ew.20.readouts'],
      do: 'Tap PROBES and pick TP1.',
      notice: 'TP1 reads 1 V: the test signal gets in. So the signal is lost between TP1 and TP2.',
      why: 'Three causes still fit: a break in RV1’s track between TP1 and the wiper, an open wiper, or a short pulling TP2 to 0 V, at TP2 itself or at TP3 through C1. The scope shows about 0 V at TP2 for all three.',
      target: { control: 'probes', value: 'tp1' },
    },
    {
      id: 'log_tp1',
      anchor: ['ew.20.log', 'ew.20.record'],
      do: 'Tap LOG READING.',
      notice: 'Scroll the page to the SERVICE RECORD: it now shows 1 V on the line “TP1, input (scope, V RMS)”, and NEEDED is gone from that line.',
      why: 'With 1 V at TP1 and 0 V at TP2 both in the record, the record itself shows that the signal is lost between those two test points.',
      target: { control: 'log', value: 'scope_tp1' },
    },
    {
      id: 'power_off_ohms',
      anchor: ['ew.20.power', 'ew.20.tool', 'ew.20.readouts'],
      do: 'Tap POWER and pick OFF, then tap TOOL and pick METER Ω.',
      notice: 'The test signal is unplugged, so Ω readings are allowed. PROBES moves to POT TRACK: the meter reads 10 kΩ (kilohms) across RV1’s whole track, so the track is unbroken.',
      why: 'The meter can tell the three causes apart, where the scope reads about 0 V at TP2 for all three. A resistance reading on a powered circuit means nothing and can damage the meter.',
      target: { control: 'tool', value: 'meter_ohms' },
    },
    {
      id: 'wiper_track',
      anchor: ['ew.20.probes', 'ew.20.readouts'],
      do: 'Tap PROBES and pick WIPER TO TRACK.',
      notice: 'The meter reads OL (over limit): no connection from the wiper to the track. A short at TP2 would read 0 Ω here. A good RV1 reads 5 kΩ, even with a short at TP3, because C1 blocks the meter’s current.',
      why: 'OL rules out both shorts and points to an open wiper inside RV1. The scope would read about 0 V at TP2 for any of those causes; the meter tells them apart.',
      target: { control: 'probes', value: 'wiper_track' },
    },
    {
      id: 'log_wiper',
      anchor: ['ew.20.log', 'ew.20.record'],
      do: 'Tap LOG READING.',
      notice: 'Scroll the page to the SERVICE RECORD: it now shows OL on the line “RV1 wiper to track (Ω)”, and NEEDED is gone from that line.',
      why: 'Only logged readings count as evidence. With OL in the record, the diagnosis of an open wiper rests on a reading, not a guess.',
      target: { control: 'log', value: 'ohm_wiper_track' },
    },
    {
      id: 'pick_diagnosis',
      anchor: ['ew.20.symptom', 'ew.20.diagnosis'],
      do: 'Every NEEDED reading is in the record. Scroll the page down to the DIAGNOSIS card and pick the diagnosis the record supports.',
      notice: 'The DIAGNOSIS card’s title gets a check mark: the record supports an open wiper. The ACTION card under it opens.',
      why: 'TP1 at 1 V, TP2 at 0 V and OL from the wiper to the track fit one cause only: RV1’s wiper has lost contact with its track.',
      target: { control: 'state', value: 'e20_diagnosed' },
      showMe: false,
    },
    {
      id: 'pick_action',
      anchor: ['ew.20.symptom', 'ew.20.action'],
      do: 'A part is changed only with POWER OFF. Scroll the page down to the ACTION card and pick the action that fits an open wiper.',
      notice: 'The ACTION card’s title gets a check mark, and the new RV1 is in. In the SERVICE RECORD, above the DIAGNOSIS card, TP2 and TP4 are now marked CHECK AGAIN.',
      why: 'Only one part is changed, with the supply off: the part the readings point to. A new RV1 of the same kind keeps the level control working as the schematic says.',
      target: { control: 'state', value: 'e20_verified' },
      showMe: false,
    },
    {
      id: 'retest_scope',
      anchor: ['ew.20.tool', 'ew.20.readouts'],
      do: 'Tap TOOL and pick SCOPE.',
      notice: 'PROBES moved to TP1, and the scope reads 0 V there: with POWER OFF, no test signal plays into TP1.',
      why: 'A repair is not finished when the part is in. The readings that showed the fault are taken again, the same way, to prove the repair.',
      target: { control: 'tool', value: 'scope' },
    },
    {
      id: 'retest_on',
      anchor: ['ew.20.power', 'ew.20.readouts'],
      do: 'Tap POWER and pick ON.',
      notice: 'The test signal plays into TP1 again, and the scope reads 1 V there. Scroll the page to the SERVICE RECORD: TP2 and TP4 are still marked CHECK AGAIN.',
      why: 'The retest uses the same test signal and the same test points as the readings that found the fault, so the two sets of readings can be compared.',
      target: { control: 'power', value: 'on' },
    },
    {
      id: 'retest_tp2',
      anchor: ['ew.20.probes', 'ew.20.readouts'],
      do: 'Tap PROBES and pick TP2.',
      notice: 'TP2 now reads 498.8 mV, the same as the SHOULD value: the signal leaves RV1’s wiper again.',
      why: 'TP2 is the first test point along the path where the signal was missing. A good reading there is the first sign that the new RV1 fixed the cause, not only the symptom.',
      target: { control: 'probes', value: 'tp2' },
    },
    {
      id: 'relog_tp2',
      anchor: ['ew.20.log', 'ew.20.record'],
      do: 'Tap LOG READING.',
      notice: 'Scroll the page to the SERVICE RECORD: its TP2 line now shows 498.8 mV after the action, and CHECK AGAIN is gone from that line.',
      why: 'The record now holds TP2 twice: 0 V before the action and 498.8 mV after it. Side by side, the two readings show what the repair changed.',
      target: { control: 'log', value: 'scope_tp2' },
    },
    {
      id: 'retest_tp4',
      anchor: ['ew.20.probes', 'ew.20.readouts'],
      do: 'Tap PROBES and pick TP4.',
      notice: 'TP4 reads 498.8 mV, the same as the SHOULD value: the output is back.',
      why: 'A good TP2 alone could still hide a second fault further along the path. TP4 is the output, where the owner reported no sound, so the retest ends there.',
      target: { control: 'probes', value: 'tp4' },
    },
    {
      id: 'relog_tp4',
      anchor: ['ew.20.log', 'ew.20.symptom'],
      do: 'Tap LOG READING.',
      notice: 'Scroll the page to the box under the display: it reads JOB 1: passed. Under the HAZARD CHECK card, WHAT THE EVIDENCE SHOWED sums up the job. CHECK AGAIN is gone from the record.',
      why: 'The retest proves the repair. The job is done only when the new readings in the record match what a working unit reads; then the cause, the repair and the proof are all written down.',
      target: { control: 'state', value: 'e20_job_passed' },
    },
  ],
};
