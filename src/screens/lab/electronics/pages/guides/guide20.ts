/**
 * Electronics Workbench Lab: Lesson 20's guide, beyond the words in data/lesson20.ts (`tour`, `walkthrough`): where
 * its named spots are on the case page, the finish (kit/guideFinish.ts) and the page's "explain this screen" guide.
 * Builder BENCH-E2 (TAG BENCHE2), 2026-12-14. Pure data: no React, the node tests import it.
 *
 * THE PAGE (pages/CasePage.tsx): the dock is JOB · TOOL · PROBES · POWER · LOG READING. It reports to the guide
 * `{ ...settings, job, log, state, stage, picks }`: `log` is the evidence id LOG READING last wrote (e.g.
 * 'ohm_wiper_track'), `state` the first of benches/case20Model.ts lessonStates20.
 *
 * KEPT SETTINGS (each NOTICE quotes a JOB 1 reading, so every step keeps JOB 1; the kept rules join each step's done
 * rule, kit/guideFinish.ts withKeptRules):
 *   hazard_go_on    JOB 1                              (the card's right answer on JOB 1 is go_on)
 *   power_on        JOB 1, TOOL SCOPE, PROBES TP4      (NOTICE: TP4 reads 0 V)
 *   probe_tp2/tp1   JOB 1, TOOL SCOPE, POWER ON        (NOTICE: TP2 0 V, TP1 1 V)
 *   power_off_ohms  JOB 1; done = POWER OFF AND TOOL METER Ω (the DO's two taps); REQUIRES PROBES POT TRACK (NOTICE:
 *                   10 kΩ across the whole track: settle20 moves PROBES there when TOOL leaves SCOPE)
 *   wiper_track     JOB 1, TOOL METER Ω, POWER OFF     (NOTICE: OL)
 *   log_wiper       JOB 1, TOOL METER Ω, POWER OFF, PROBES WIPER TO TRACK; done = `log` is 'ohm_wiper_track'
 *   log_tp4/tp2/tp1 JOB 1, TOOL SCOPE, POWER ON, PROBES at the point just read; done = `log` is that reading's id
 *   pick_diagnosis  JOB 1; done = state e20_diagnosed (the right diagnosis picked)
 *   pick_action     JOB 1, POWER OFF; done = state e20_verified (the right action carried out)
 *   retest_scope    JOB 1, POWER OFF (TOOL SCOPE); retest_on JOB 1, TOOL SCOPE (POWER ON)
 *   retest_tp2/tp4  JOB 1, TOOL SCOPE, POWER ON (PROBES TP2 / TP4)
 *   relog_tp2       JOB 1, TOOL SCOPE, POWER ON, PROBES TP2; done = `log` is 'scope_tp2' (written after the action)
 *   relog_tp4       JOB 1, TOOL SCOPE, POWER ON, PROBES TP4; done = state e20_job_passed
 *   (FX7 2026-12-15, review CG-4-002: the guide walks JOB 1 to PASSED.)
 * The JOB hint says "with POWER OFF" because JOB is locked while POWER is ON.
 *
 * TRY THIS numbers are model20's (test/electronicsCaseE2Pass2_20261214 pins each one).
 */
import type { Requirement } from '../../../../../features/lab/walkthrough/types';
import type { GuideFinish } from '../../../kit/guideFinish';
import type { EwGuide } from '../ewWalk';

/** pages/electronicsGuides.ts EW_END_NEXT and EW_FREE_PLAY, word for word (the test pins the match). Copied, not
 *  imported: electronicsGuides.ts imports this file once the lead registers GUIDE_20, and an import back would be a
 *  cycle that leaves both strings undefined while this module runs. */
const END_NEXT = 'Next: the QUICK CHECKS have three questions on what you learned.';
const FREE_PLAY = 'You’ve done every guided step. Now try anything you like on this page.';

const K = {
  job1: { rule: { param: 'job', eq: 'job_1' }, hint: 'First, with POWER OFF, tap JOB and pick JOB 1.' },
  scope: { rule: { param: 'tool', eq: 'scope' }, hint: 'First, tap TOOL and pick SCOPE.' },
  tp4: { rule: { param: 'probes', eq: 'tp4' }, hint: 'First, tap PROBES and pick TP4.' },
  on: { rule: { param: 'power', eq: 'on' }, hint: 'First, tap POWER and pick ON.' },
  off: { rule: { param: 'power', eq: 'off' }, hint: 'First, tap POWER and pick OFF.' },
  meter: { rule: { param: 'tool', eq: 'meter_ohms' }, hint: 'First, tap TOOL and pick METER Ω.' },
  wiper: { rule: { param: 'probes', eq: 'wiper_track' }, hint: 'First, tap PROBES and pick WIPER TO TRACK.' },
  tp2: { rule: { param: 'probes', eq: 'tp2' }, hint: 'First, tap PROBES and pick TP2.' },
  tp1: { rule: { param: 'probes', eq: 'tp1' }, hint: 'First, tap PROBES and pick TP1.' },
} as const;

/** The NOTICE of power_off_ohms reads the whole track: PROBES on POT TRACK. */
const POT_TRACK: Requirement = {
  // `track` is CasePage's own value: 'moved' only when TOOL is METER Ω and PROBES has left POT TRACK. With TOOL on
  // SCOPE the lane has no POT TRACK position, so the guide must not ask for it there (seen on screen 2026-12-15).
  rule: { param: 'track', eq: 'shown' },
  restore: 'To see the reading across RV1’s whole track, tap PROBES and pick POT TRACK.',
  tap: ['lane:probes'],
};

const FINISH_20: GuideFinish = {
  walkIntro: {
    learn: 'How a technician finds a fault step by step, from the symptom to a proven cause.',
    next: 'You’ll check for hazards, log readings that halve the search, then make one repair and retest it.',
  },
  abbreviations: {
    Ω: 'ohms',
    V: 'volts',
    mV: 'millivolts',
    kΩ: 'kilohms',
    OL: 'over limit',
  },
  endNext: END_NEXT,
  freePlay: FREE_PLAY,
  steps: {
    hazard_go_on: { doneLine: 'You found no warning signs on JOB 1.', keep: [K.job1] },
    power_on: { doneLine: 'You set POWER to ON.', keep: [K.job1, K.scope, K.tp4] },
    log_tp4: { doneLine: 'You wrote 0 V at TP4 into the service record.', keep: [K.job1, K.scope, K.tp4, K.on] },
    probe_tp2: { doneLine: 'You moved the scope probe to TP2.', keep: [K.job1, K.scope, K.on] },
    log_tp2: { doneLine: 'You wrote 0 V at TP2 into the service record.', keep: [K.job1, K.scope, K.tp2, K.on] },
    probe_tp1: { doneLine: 'You moved the scope probe to TP1.', keep: [K.job1, K.scope, K.on] },
    log_tp1: { doneLine: 'You wrote 1 V at TP1 into the service record.', keep: [K.job1, K.scope, K.tp1, K.on] },
    power_off_ohms: {
      doneLine: 'You set POWER to OFF and TOOL to METER Ω.',
      done: { all: [{ param: 'power', eq: 'off' }, { param: 'tool', eq: 'meter_ohms' }] },
      keep: [K.job1],
      requires: [POT_TRACK],
    },
    wiper_track: { doneLine: 'You moved the meter leads to WIPER TO TRACK.', keep: [K.job1, K.meter, K.off] },
    log_wiper: { doneLine: 'You wrote OL into the service record.', keep: [K.job1, K.meter, K.off, K.wiper] },
    pick_diagnosis: { doneLine: 'You picked the diagnosis the record supports.', keep: [K.job1] },
    pick_action: { doneLine: 'You replaced RV1 with POWER OFF.', keep: [K.job1, K.off] },
    retest_scope: { doneLine: 'You set TOOL to SCOPE.', keep: [K.job1, K.off] },
    retest_on: { doneLine: 'You set POWER to ON.', keep: [K.job1, K.scope] },
    retest_tp2: { doneLine: 'You moved the scope probe to TP2.', keep: [K.job1, K.scope, K.on] },
    relog_tp2: { doneLine: 'You logged TP2 again after the repair.', keep: [K.job1, K.scope, K.tp2, K.on] },
    retest_tp4: { doneLine: 'You moved the scope probe to TP4.', keep: [K.job1, K.scope, K.on] },
    relog_tp4: { doneLine: 'You logged TP4 again: JOB 1 is passed.', keep: [K.job1, K.scope, K.tp4, K.on] },
  },
};

export const GUIDE_20: EwGuide = {
  num: 20,
  map: {
    dock: { job: 'keys', tool: 'keys', probes: 'steps', power: 'keys', log: 'action' },
    titles: {
      t_drawing: 'THE UNIT’S SCHEMATIC',
      t_symptom: 'THE JOB’S SYMPTOM',
      t_record: 'HAZARD CHECK AND SERVICE RECORD',
      t_controls: 'JOB, TOOL AND PROBES',
      t_power_log: 'POWER AND LOG READING',
    },
    taps: {
      t_controls: ['ew.20.job', 'ew.20.tool', 'ew.20.probes'],
      hazard_go_on: ['ew.20.e20_hazard_check'],
      power_on: ['ew.20.power'],
      log_tp4: ['ew.20.log'],
      probe_tp2: ['ew.20.probes'],
      log_tp2: ['ew.20.log'],
      probe_tp1: ['ew.20.probes'],
      log_tp1: ['ew.20.log'],
      power_off_ohms: ['ew.20.power', 'ew.20.tool'],
      wiper_track: ['ew.20.probes'],
      log_wiper: ['ew.20.log'],
      pick_diagnosis: ['ew.20.diagnosis'],
      pick_action: ['ew.20.action'],
      retest_scope: ['ew.20.tool'],
      retest_on: ['ew.20.power'],
      retest_tp2: ['ew.20.probes'],
      relog_tp2: ['ew.20.log'],
      retest_tp4: ['ew.20.probes'],
      relog_tp4: ['ew.20.log'],
    },
  },
  finish: FINISH_20,
  screen: {
    intro: {
      learning: 'How a technician finds a fault: a hazard check first, then readings that halve the search, a diagnosis the record supports, one repair with POWER OFF, and a retest.',
      start: 'On JOB 1, answer the HAZARD CHECK card. Then tap POWER and pick ON: the scope on TP4 reads 0 V where SHOULD says 498.8 mV. Next, pick TP2 on PROBES.',
    },
    seeing: [
      'The unit’s schematic: GEN feeds TP1, RV1 sets the level at TP2, C1 passes the signal to TP3, and U1 drives TP4 and OUT. The KEY names every mark.',
      'Under it, the scope screen or the meter, whichever TOOL is set to. The readouts show PROBES, the reading, and SHOULD: what a working unit reads there.',
      'Below the display: the HAZARD CHECK card, the SERVICE RECORD, then DIAGNOSIS and ACTION.',
    ],
    control: [
      'JOB: JOB 1, JOB 2 or JOB 3, locked while POWER is ON. A new job puts the bench back to its starting settings; each job keeps its own record.',
      'TOOL: SCOPE or METER Ω. PROBES: TP1 to TP4 for the scope; POT TRACK, WIPER TO TRACK and TP3 TO 0 V for the meter.',
      'POWER: OFF or ON. ON plays the test signal into TP1. Ω readings and repairs need POWER OFF.',
      'LOG READING writes the reading on screen into the SERVICE RECORD, if the record has a line for that reading.',
      'The DIAGNOSIS card opens once every reading marked NEEDED is in the record; the ACTION card opens once the diagnosis is right.',
    ],
    changes: [
      'With POWER ON, if the signal no longer reaches a test point, that point reads 0 V while SHOULD shows the working value.',
      'POWER OFF unplugs the test signal: the scope line goes flat, and the meter can read Ω.',
      'The meter tells apart what the scope cannot: OL means no connection, and a reading close to 0 Ω means a short.',
      'After the repair, the readings marked CHECK AGAIN go into the record as the retest.',
    ],
    teaches: [
      'Hazards first: a burning smell, smoke, heat or a scorch mark means stop work, label the unit out of service, report it and hand it to a qualified technician.',
      'Start in the middle of the signal path: each reading rules causes in or out.',
      'A diagnosis rests on logged readings; one part is changed with the supply off, then the unit is retested.',
    ],
    tryThis: [
      'JOB 1 with POWER ON: TP2 reads 0 V where SHOULD says 498.8 mV, and TP1 reads 1 V. The signal is lost between TP1 and TP2.',
      'JOB 1 with POWER OFF and TOOL on METER Ω: WIPER TO TRACK reads OL, where SHOULD says 5 kΩ. JOB 2 reads 5 kΩ there.',
      'JOB 2 with POWER ON: TP2 reads 500 mV and TP3 reads 0 V. With POWER OFF, TP3 TO 0 V reads 1 MΩ. That is R1 by itself, so there is no short.',
    ],
  },
};
