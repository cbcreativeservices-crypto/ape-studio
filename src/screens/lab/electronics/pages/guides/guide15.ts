/**
 * Electronics Workbench Lab: Lesson 15's guide, beyond the words in data/lesson15.ts (`tour`, `walkthrough`): where
 * its named spots are on the bench page, the finish (kit/guideFinish.ts) and the page's "explain this screen" guide.
 * Builder BENCH-D1 (TAG BENCHD1), 2026-12-14. Pure data: no React, the node tests import it.
 *
 * THE PAGE (pages/BenchLessonPage.tsx): the dock is POWER · VIEW · PHASE · SOURCES · NOISE · BUFFER, all keys. It
 * reports to the guide `{ ...settings, state, refused, picks }`. The bench opens with POWER ON. PHASE and SOURCES are
 * locked outside the SUMMING view, NOISE outside BALANCED, BUFFER outside LOADING and while POWER is ON
 * (benches/lesson15Model.ts lockedWhen; BUFFER is a circuit change), so a hint names the view, and POWER OFF for BUFFER.
 *
 * KEPT SETTINGS (the lesson header's KEEP list; the kept rules join each step's done rule, kit/guideFinish.ts
 * withKeptRules):
 *   phase_180          POWER ON, SUMMING, SAME SIGNAL    (NOTICE: flat at 0 V, was −200 mV)
 *   sources_different  POWER ON, SUMMING, PHASE 180°     (NOTICE: OUT RMS 100 mV, IN STEP 141.4 mV; FX5 CG-3-031)
 *   view_differential  POWER ON, NOISE OFF              (NOTICE: hot 100 mV, cold −100 mV, out 200 mV)
 *   noise_on           POWER ON, BALANCED            (NOTICE: hot 300 mV, cold 100 mV, out 200 mV)
 *   view_loading       POWER ON, BUFFER OUT              (NOTICE: 50 mV at the input)
 *   power_off          LOADING                           (NOTICE: BUFFER can now be changed)
 *   buffer_in          POWER OFF, LOADING                (NOTICE: the buffer drawn, its 1 MΩ input)
 *   power_on           LOADING, BUFFER IN                (NOTICE: 99.01 mV at the input)
 *
 * TRY THIS numbers are model15's (test/electronicsBenchD1Pass2_20261214 pins each one).
 */
import type { GuideFinish } from '../../../kit/guideFinish';
import type { EwGuide } from '../ewWalk';

/** pages/electronicsGuides.ts EW_END_NEXT and EW_FREE_PLAY, word for word (the test pins the match). Copied, not
 *  imported: electronicsGuides.ts imports this file once the lead registers GUIDE_15, and an import back would be a
 *  cycle that leaves both strings undefined while this module runs. */
const END_NEXT = 'Next: the QUICK CHECKS have three questions on what you learned.';
const FREE_PLAY = 'You’ve done every guided step. Now try anything you like on this page.';

const K = {
  on: { rule: { param: 'power', eq: 'on' }, hint: 'First, tap POWER and pick ON.' },
  off: { rule: { param: 'power', eq: 'off' }, hint: 'First, tap POWER and pick OFF.' },
  summing: { rule: { param: 'view', eq: 'summing' }, hint: 'First, tap VIEW and pick SUMMING.' },
  diff: { rule: { param: 'view', eq: 'differential' }, hint: 'First, tap VIEW and pick BALANCED.' },
  loading: { rule: { param: 'view', eq: 'loading' }, hint: 'First, tap VIEW and pick LOADING.' },
  same: { rule: { param: 'sources', eq: 'same' }, hint: 'First, in the SUMMING view, tap SOURCES and pick SAME SIGNAL.' },
  flip: { rule: { param: 'phase', eq: '180_deg' }, hint: 'First, in the SUMMING view, tap PHASE and pick 180°.' },
  noiseOff: { rule: { param: 'noise', eq: 'off' }, hint: 'First, in the BALANCED view, tap NOISE and pick OFF.' },
  bufOut: { rule: { param: 'buffer', eq: 'out' }, hint: 'First, in the LOADING view with POWER OFF, tap BUFFER and pick OUT.' },
  bufIn: { rule: { param: 'buffer', eq: 'in' }, hint: 'First, in the LOADING view with POWER OFF, tap BUFFER and pick IN.' },
} as const;

const FINISH_15: GuideFinish = {
  walkIntro: {
    learn: 'How amplifier stages add signals, reject interference and protect a weak source.',
    next: 'You’ll cancel two signals, add two unrelated ones, watch interference drop out, and add a buffer for a pickup.',
  },
  abbreviations: {
    kΩ: 'kilohm',
    'op-amp': 'operational amplifier',
    mV: 'millivolt',
    V: 'volts',
    MΩ: 'megohm',
  },
  endNext: END_NEXT,
  freePlay: FREE_PLAY,
  steps: {
    phase_180: { doneLine: 'You set PHASE to 180°.', keep: [K.on, K.summing, K.same] },
    sources_different: { doneLine: 'You set SOURCES to DIFFERENT SIGNALS.', keep: [K.on, K.summing, K.flip] },
    view_differential: { doneLine: 'You set VIEW to BALANCED.', keep: [K.on, K.noiseOff] },
    noise_on: { doneLine: 'You set NOISE to +200 mV.', keep: [K.on, K.diff] },
    view_loading: { doneLine: 'You set VIEW to LOADING.', keep: [K.bufOut, K.on] },
    power_off: { doneLine: 'You set POWER to OFF.', keep: [K.loading] },
    buffer_in: { doneLine: 'You set BUFFER to IN.', keep: [K.off, K.loading] },
    power_on: { doneLine: 'You set POWER to ON with the buffer in.', keep: [K.loading, K.bufIn] },
  },
};

export const GUIDE_15: EwGuide = {
  num: 15,
  map: {
    dock: { power: 'keys', view: 'keys', phase: 'keys', sources: 'keys', noise: 'keys', buffer: 'keys' },
    titles: {
      t_drawing: 'THE SUMMING STAGE',
      t_readouts: 'THE READOUTS',
      t_summing: 'PHASE AND SOURCES',
      t_views: 'VIEW, NOISE, BUFFER AND POWER',
    },
    taps: {
      phase_180: ['ew.15.phase'],
      sources_different: ['ew.15.sources'],
      view_differential: ['ew.15.view'],
      noise_on: ['ew.15.noise'],
      view_loading: ['ew.15.view'],
      power_off: ['ew.15.power'],
      buffer_in: ['ew.15.buffer'],
      power_on: ['ew.15.power'],
    },
  },
  finish: FINISH_15,
  screen: {
    intro: {
      learning: 'How op-amp stages add signals, how a balanced input drops interference, and why a buffer keeps a weak pickup’s level.',
      start: 'The bench opens running, and OUT PK reads −200 mV. Tap PHASE and pick 180°: the output goes flat at 0 V. Next, try the BALANCED and LOADING views.',
    },
    seeing: [
      'SUMMING: IN 1 and IN 2, each through 10 kΩ, meet at the SUM point on the op-amp’s − input, and RF, 10 kΩ, feeds the output back. The scope shows CH1 IN 1, CH2 IN 2 and CH3 OUT.',
      'BALANCED: HOT and COLD feed a receiver, an op-amp with four 10 kΩ resistors. With NOISE on, a NOISE source sits in each wire. The scope shows CH1 HOT, CH2 COLD and CH3 OUT.',
      'LOADING: the PICKUP frame holds a 100 mV source and RS, its 10 kΩ source impedance, feeding RIN, the 10 kΩ input. With BUFFER IN, BUF sits between them.',
      'The readouts show what each view measures: the peaks or the RMS level, and, in the LOADING view, the LEVEL compared with the pickup’s own level.',
    ],
    control: [
      'POWER: OFF or ON. The bench opens with POWER ON.',
      'VIEW: SUMMING, BALANCED or LOADING.',
      'PHASE: 0° or 180° for IN 2. SOURCES: SAME SIGNAL or DIFFERENT SIGNALS. Both work in the SUMMING view.',
      'NOISE: OFF or +200 mV on both wires, in the BALANCED view.',
      'BUFFER: OUT or IN, in the LOADING view. It changes the circuit, so it works only with POWER OFF.',
    ],
    changes: [
      'Two signals in step add: 100 mV and 100 mV peak give 200 mV, turned upside down. Flip IN 2 and they cancel to 0 V.',
      'With DIFFERENT SIGNALS, the peaks do not simply add: OUT RMS sits below IN STEP, the level the same two signals would give in step.',
      'NOISE lands equally on HOT and COLD, so the receiver’s output stays at 200 mV.',
      'With BUFFER OUT the input receives 50 mV of the pickup’s 100 mV. With BUFFER IN it receives 99.01 mV.',
    ],
    teaches: [
      'Signals in step add by voltage. Unrelated signals add by power, so their sum is smaller.',
      'A balanced input keeps the difference between its two wires and drops what is the same on both.',
      'A buffer takes very little current from a high-impedance source, so the source keeps its level.',
    ],
    tryThis: [
      'SUMMING with SOURCES on DIFFERENT SIGNALS: OUT RMS reads 100 mV, against IN STEP 141.4 mV.',
      'BALANCED with NOISE on +200 mV: HOT reads 300 mV and COLD 100 mV, and OUT still reads 200 mV.',
      'LOADING with BUFFER OUT: INPUT reads 50 mV, a LEVEL of −6.02 dB. With BUFFER IN: 99.01 mV and −0.09 dB.',
    ],
  },
};
