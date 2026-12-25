/**
 * Electronics Workbench Lab: Lesson 7's guide, beyond the words in data/lesson07.ts (`tour`, `walkthrough`): where
 * its named spots are on the bench page, the finish (kit/guideFinish.ts) and the page's "explain this screen" guide.
 * Builder BENCH-B (TAG BENCHB), 2026-12-14 (pass 2). Pure data: no React, the node tests import it.
 *
 * THE PAGE (pages/BenchLessonPage.tsx, benches/lesson07.tsx): the dock is JOB · TEST POINT · TOOL · WAVE · FOUND IT,
 * all keys; nothing is locked. It reports `{ job, test_point, tool, wave, found, seen_1, seen_2, seen_3, verdict,
 * state, refused, picks }` (settle07 records each reading taken and the verdict). `state` is model07's first state:
 * after a FOUND IT pick, the verdict (e07_found_right, e07_found_wrong, e07_not_enough, e07_no_fault_right).
 *
 * KEPT SETTINGS (each NOTICE quotes a reading; the job matters only from TP3 on, where JOB 3 differs):
 *   scope_tp1     TEST POINT TP1, WAVE SINE
 *   square_tp1    TOOL SCOPE, TEST POINT TP1
 *   read_tp2      TOOL SCOPE, WAVE SQUARE
 *   read_tp3      JOB 1, TOOL SCOPE, WAVE SQUARE
 *   meter_tp3     TEST POINT TP3
 *   scope_tp3     JOB 1, TEST POINT TP3, WAVE SQUARE
 *   read_tp4      JOB 1, TOOL SCOPE, WAVE SQUARE
 *   found_output  JOB 1; done = FOUND IT OUTPUT and the answer counted (state e07_found_right): the NOTICE opens
 *                 with "Counted."
 *
 * TRY THIS numbers are model07's (test/electronicsBenchBPass2_20261214 pins each one).
 */
import type { GuideFinish } from '../../../kit/guideFinish';
import type { EwGuide } from '../ewWalk';

/** pages/electronicsGuides.ts EW_END_NEXT and EW_FREE_PLAY, word for word (the test pins the match). Copied, not
 *  imported (an import back would be a cycle once the lead registers GUIDE_07). */
const END_NEXT = 'Next: the QUICK CHECKS have three questions on what you learned.';
const FREE_PLAY = 'You’ve done every guided step. Now try anything you like on this page.';

const K = {
  job1: { rule: { param: 'job', eq: '1' }, hint: 'First, tap JOB and pick 1.' },
  tp1: { rule: { param: 'test_point', eq: 'tp1' }, hint: 'First, tap TEST POINT and pick TP1.' },
  tp3: { rule: { param: 'test_point', eq: 'tp3' }, hint: 'First, tap TEST POINT and pick TP3.' },
  sine: { rule: { param: 'wave', eq: 'sine' }, hint: 'First, tap WAVE and pick SINE.' },
  square: { rule: { param: 'wave', eq: 'square' }, hint: 'First, tap WAVE and pick SQUARE.' },
  scope: { rule: { param: 'tool', eq: 'scope' }, hint: 'First, tap TOOL and pick SCOPE.' },
} as const;

const FINISH_07: GuideFinish = {
  walkIntro: {
    learn: 'How to find a fault by following a signal stage by stage and comparing each reading.',
    next: 'You’ll read the signal at each test point, then name the stage where it stops.',
  },
  abbreviations: {
    DC: 'direct current',
    dB: 'decibels',
    RMS: 'root mean square',
  },
  endNext: END_NEXT,
  freePlay: FREE_PLAY,
  steps: {
    scope_tp1: { doneLine: 'You switched the tool to the scope.', keep: [K.tp1, K.sine] },
    square_tp1: { doneLine: 'You set the generator to a square wave.', keep: [K.scope, K.tp1] },
    // The NOTICE quotes JOB 1's figures (TP2 200 mV, −13.98 dB) (sweep test, R37, 2026-12-15).
    read_tp2: { doneLine: 'You moved the probe to TP2.', keep: [K.job1, K.scope, K.square] },
    read_tp3: { doneLine: 'You moved the probe to TP3.', keep: [K.job1, K.scope, K.square] },
    meter_tp3: { doneLine: 'You read TP3 with the meter on DC.', keep: [K.tp3] },
    scope_tp3: { doneLine: 'You read TP3 on the scope again.', keep: [K.job1, K.tp3, K.square] },
    read_tp4: { doneLine: 'You moved the probe to TP4.', keep: [K.job1, K.scope, K.square] },
    found_output: {
      doneLine: 'You named the output stage, and it counted.',
      done: { all: [{ param: 'found', eq: 'output' }, { param: 'state', eq: 'e07_found_right' }] },
      keep: [K.job1],
    },
  },
};

export const GUIDE_07: EwGuide = {
  num: 7,
  map: {
    dock: { job: 'keys', test_point: 'keys', tool: 'keys', wave: 'keys', found: 'keys' },
    titles: {
      t_chain: 'THE CHAIN',
      t_predict: 'TEST POINTS AND LEVELS',
      t_job: 'JOB',
      t_probe: 'TEST POINT, TOOL AND WAVE',
      t_record: 'THE READOUT AND THE RECORD',
      t_found: 'FOUND IT',
    },
    taps: {
      t_job: ['ew.07.job'],
      t_probe: ['ew.07.test_point', 'ew.07.tool', 'ew.07.wave'],
      t_found: ['ew.07.found'],
      scope_tp1: ['ew.07.tool'],
      square_tp1: ['ew.07.wave'],
      read_tp2: ['ew.07.test_point'],
      read_tp3: ['ew.07.test_point'],
      meter_tp3: ['ew.07.tool'],
      scope_tp3: ['ew.07.tool'],
      read_tp4: ['ew.07.test_point'],
      found_output: ['ew.07.found'],
    },
  },
  finish: FINISH_07,
  screen: {
    intro: {
      learning: 'How to trace a signal through a chain of stages, compare each reading with the level a healthy chain gives, and name the stage that holds the fault.',
      start: 'JOB 1 starts on METER DC at TP1. Tap TOOL and pick SCOPE: TP1 reads 707.1 mV RMS, the level printed under TP1.',
    },
    seeing: [
      'The chain: G (the generator), ATTEN (the attenuator), GAIN (the gain stage, on its 9 V supply) and OUTPUT (the output stage), with TP1 to TP4 and the amber probe on the test point you picked.',
      'Under each test point, the level a healthy chain gives there with the TOOL you picked.',
      'Under the chain, the TOOL you picked: scope screen or meter. At the bottom, the RECORD of the current job, newest reading first.',
    ],
    control: [
      'JOB: 1, 2 or 3. Each is a different chain: one has an open path, one has the wrong gain and one has no fault.',
      'TEST POINT: TP1 to TP4. TOOL: METER DC for the steady level, SCOPE for the signal.',
      'WAVE: SINE or SQUARE from the generator.',
      'FOUND IT: a stage, NO FAULT, or NO ANSWER to take the answer back. The named stage is lit.',
    ],
    changes: [
      'Every reading goes into the RECORD beside what it should read.',
      'Past a fault the reading stops matching: a flat line, or a level too high.',
      'FOUND IT counts only after the readings that prove the answer are in the RECORD.',
    ],
    teaches: [
      'Predict each level first, then measure and compare.',
      'The fault sits between the last reading that matches and the first that does not.',
      'Use the tool that answers the question: the meter for the steady level, the scope for the signal.',
    ],
    tryThis: [
      'JOB 3, SCOPE, SQUARE: read TP2, then TP3. Compare each reading with the level printed under it, and look at GAIN FROM TP2.',
      'METER DC on any job: TP3 reads 4.5 V, the gain stage’s resting level, and TP4 reads 0 V.',
      'JOB 2, SCOPE, SQUARE: read TP1, then TP4. Compare each reading with the level printed under it, then answer with FOUND IT.',
    ],
  },
};
