/**
 * Electronics Workbench Lab: Lesson 12's guide, beyond the words in data/lesson12.ts (`tour`, `walkthrough`): where
 * its named spots are on the bench page, the finish (kit/guideFinish.ts) and the page's "explain this screen" guide.
 * Builder BENCH-C2 (TAG BENCHC2), 2026-12-14. Pure data: no React, the node tests import it.
 *
 * THE PAGE (pages/BenchLessonPage.tsx, benches/lesson12.tsx): the dock is POWER · VIEW · LED · RESISTOR · RECTIFIER ·
 * LINE · CAPACITOR, all keys. It reports `{ power, view, led, resistor, rectifier, line, capacitor, state, refused,
 * picks }`. LED, RESISTOR, RECTIFIER and CAPACITOR change the circuit, so the page locks them while POWER is ON;
 * LED and RESISTOR belong to VIEW LED, RECTIFIER, LINE and CAPACITOR to VIEW RECTIFIER (RESISTOR stays open while
 * NONE is picked, so the way back is always there).
 *
 * KEPT SETTINGS (the lesson header's KEEP lines; each hint names what unlocks the control first):
 *   resistor_none      POWER OFF. Done = RESISTOR NONE (the refusal always follows it; a `param` rule lets
 *                      "Show me" set it, where the lesson's `state` target could not).
 *   power_on_led       VIEW LED, LED RIGHT WAY, RESISTOR 330 Ω (the step before leaves RESISTOR on NONE)
 *   view_rectifier     POWER ON, RECTIFIER HALF-WAVE, CAPACITOR OUT, LINE 60 Hz
 *   line_50            POWER ON, VIEW RECTIFIER, RECTIFIER HALF-WAVE, CAPACITOR OUT
 *   rectifier_full     POWER OFF (the step before leaves it ON, and RECTIFIER needs it OFF), VIEW RECTIFIER
 *   capacitor_in       POWER OFF, VIEW RECTIFIER, RECTIFIER FULL-WAVE
 *   power_on_smoothed  VIEW RECTIFIER, RECTIFIER FULL-WAVE, CAPACITOR IN, LINE 50 Hz
 *
 * TRY THIS numbers are model12's (test/electronicsBenchC2Pass2_20261214 pins each one).
 */
import type { GuideFinish } from '../../../kit/guideFinish';
import type { EwGuide } from '../ewWalk';

/** pages/electronicsGuides.ts EW_END_NEXT and EW_FREE_PLAY, word for word (the test pins the match). Copied, not
 *  imported: electronicsGuides.ts imports this file once the lead registers GUIDE_12, and an import back would be a
 *  cycle that leaves both strings undefined while this module runs. */
const END_NEXT = 'Next: the QUICK CHECKS have three questions on what you learned.';
const FREE_PLAY = 'You’ve done every guided step. Now try anything you like on this page.';

const K = {
  on: { rule: { param: 'power', eq: 'on' }, hint: 'First, tap POWER and pick ON.' },
  off: { rule: { param: 'power', eq: 'off' }, hint: 'First, tap POWER and pick OFF.' },
  viewLed: { rule: { param: 'view', eq: 'led' }, hint: 'First, tap VIEW and pick LED.' },
  viewRect: { rule: { param: 'view', eq: 'rectifier' }, hint: 'First, tap VIEW and pick RECTIFIER.' },
  right: { rule: { param: 'led', eq: 'right' }, hint: 'First, with POWER OFF and VIEW on LED, tap LED and pick RIGHT WAY.' },
  r330: { rule: { param: 'resistor', eq: 'r330' }, hint: 'First, with POWER OFF, tap RESISTOR and pick 330 Ω.' },
  half: { rule: { param: 'rectifier', eq: 'half' }, hint: 'First, with POWER OFF and VIEW on RECTIFIER, tap RECTIFIER and pick HALF-WAVE.' },
  full: { rule: { param: 'rectifier', eq: 'full' }, hint: 'First, with POWER OFF and VIEW on RECTIFIER, tap RECTIFIER and pick FULL-WAVE.' },
  capOut: { rule: { param: 'capacitor', eq: 'out' }, hint: 'First, with POWER OFF and VIEW on RECTIFIER, tap CAPACITOR and pick OUT.' },
  capIn: { rule: { param: 'capacitor', eq: 'in' }, hint: 'First, with POWER OFF and VIEW on RECTIFIER, tap CAPACITOR and pick IN.' },
  hz60: { rule: { param: 'line', eq: 'hz60' }, hint: 'First, with VIEW on RECTIFIER, tap LINE and pick 60 Hz.' },
  hz50: { rule: { param: 'line', eq: 'hz50' }, hint: 'First, with VIEW on RECTIFIER, tap LINE and pick 50 Hz.' },
} as const;

const FINISH_12: GuideFinish = {
  walkIntro: {
    learn: 'Why a light-emitting diode needs a resistor, and how diodes make current flow one way.',
    next: 'You’ll see why the diode needs a resistor, light it, then turn a wave into pulses and smooth them into steady current.',
  },
  abbreviations: {
    V: 'volt',
    Ω: 'ohm',
    LED: 'light-emitting diode',
    AC: 'alternating current',
    REF: 'reference',
    CH1: 'channel',
    CH2: 'channel',
    I: 'current',
    P: 'power',
    Hz: 'hertz',
    mA: 'milliamp',
    mW: 'milliwatt',
    DC: 'direct current',
    µF: 'microfarad',
    kΩ: 'kilohm',
  },
  endNext: END_NEXT,
  freePlay: FREE_PLAY,
  steps: {
    resistor_none: { doneLine: 'You picked NONE, and the bench refused it.', done: { param: 'resistor', eq: 'none' }, keep: [K.off] },
    power_on_led: { doneLine: 'You set POWER to ON.', keep: [K.viewLed, K.right, K.r330] },
    view_rectifier: { doneLine: 'You set VIEW to RECTIFIER.', keep: [K.half, K.capOut, K.hz60, K.on] },
    line_50: { doneLine: 'You set LINE to 50 Hz.', keep: [K.viewRect, K.half, K.capOut, K.on] },
    rectifier_full: { doneLine: 'You set RECTIFIER to FULL-WAVE.', keep: [K.off, K.viewRect] },
    capacitor_in: { doneLine: 'You set CAPACITOR to IN.', keep: [K.off, K.viewRect, K.full] },
    power_on_smoothed: { doneLine: 'You set POWER to ON.', keep: [K.viewRect, K.full, K.capIn, K.hz50] },
  },
};

export const GUIDE_12: EwGuide = {
  num: 12,
  map: {
    dock: { power: 'keys', view: 'keys', led: 'keys', resistor: 'keys', rectifier: 'keys', line: 'keys', capacitor: 'keys' },
    titles: {
      t_drawing: 'TWO CIRCUITS',
      t_key: 'THE KEY',
      t_readouts: 'I, P, PEAK AND RATE',
      t_led: 'LED',
    },
    taps: {
      t_led: ['ew.12.led'],
      resistor_none: ['ew.12.resistor'],
      power_on_led: ['ew.12.power'],
      view_rectifier: ['ew.12.view'],
      line_50: ['ew.12.line'],
      rectifier_full: ['ew.12.rectifier'],
      capacitor_in: ['ew.12.capacitor'],
      power_on_smoothed: ['ew.12.power'],
    },
  },
  finish: FINISH_12,
  screen: {
    intro: {
      learning: 'Why an LED needs a series resistor, and how one diode or a bridge of four turns AC into current that flows one way, which a capacitor then smooths.',
      start: 'POWER starts OFF. Tap POWER and pick ON: the LED lights and I reads 9.091 mA. Then tap VIEW and pick RECTIFIER to see the source and the output on the scope.',
    },
    seeing: [
      'VIEW LED: the 5 V supply, the 330 Ω resistor R, the LED and REF. While current flows, arrows show its direction and a tag shows the LED’s 2 V.',
      'VIEW RECTIFIER: the isolated 6 V PEAK AC source, one diode or a bridge, the 100 µF capacitor when it is IN, the 1 kΩ load RL and the + and − output rings.',
      'Under the rectifier, a scope: CH1 SOURCE is the AC source, CH2 OUT the voltage across the load.',
      'The readouts: for the LED circuit, I and P (the resistor’s heat); for the rectifier, PEAK and RATE.',
    ],
    control: [
      'POWER: OFF or ON, for both circuits. LED, RESISTOR, RECTIFIER and CAPACITOR change the circuit, so they need POWER OFF.',
      'VIEW: LED or RECTIFIER, at either POWER setting.',
      'LED: RIGHT WAY or REVERSED. RESISTOR: 330 Ω or NONE, which the bench always refuses.',
      'RECTIFIER: HALF-WAVE or FULL-WAVE. LINE: 50 Hz or 60 Hz. CAPACITOR: OUT or IN.',
    ],
    changes: [
      'LED REVERSED: the LED stays dark and I reads 0 mA.',
      'HALF-WAVE passes one half of each cycle. FULL-WAVE turns both halves the same way, so RATE doubles.',
      'CAPACITOR IN fills the gaps between pulses: CH2 OUT becomes DC with a small ripple.',
      'POWER OFF: both scope traces sit flat at 0 V.',
    ],
    teaches: [
      'A diode lets current through one way only.',
      'A series resistor sets an LED’s current: (5 V − 2 V) ÷ 330 Ω.',
      'A rectifier turns AC into current that flows one way, and a capacitor smooths it into DC.',
    ],
    tryThis: [
      'VIEW LED with POWER ON: I reads 9.091 mA and P reads 27.27 mW.',
      'VIEW RECTIFIER with POWER ON and LINE 60 Hz: RATE reads 60 Hz on HALF-WAVE and 120 Hz on FULL-WAVE.',
      'PEAK reads 5.3 V on HALF-WAVE and 4.6 V on FULL-WAVE: the bridge passes the current through two diodes at a time.',
    ],
  },
};
