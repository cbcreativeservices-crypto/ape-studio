/**
 * Electronics Workbench Lab: Lesson 13's guide, beyond the words in data/lesson13.ts (`tour`, `walkthrough`): where
 * its named spots are on the bench page, the finish (kit/guideFinish.ts) and the page's "explain this screen" guide.
 * Builder BENCH-D1 (TAG BENCHD1), 2026-12-14. Pure data: no React, the node tests import it.
 *
 * THE PAGE (pages/BenchLessonPage.tsx): the dock is POWER · VIEW · CURRENT · SIGNAL · GATE, all keys. It reports to the
 * guide `{ ...settings, state, refused, picks }`. CURRENT and SIGNAL are locked in the SWITCH view, GATE in the
 * AMPLIFIER view (benches/lesson13Model.ts lockedWhen), so a hint for one of them names the view it works in.
 *
 * KEPT SETTINGS (the lesson header's KEEP list; the kept rules join each step's done rule, kit/guideFinish.ts
 * withKeptRules):
 *   power_on         VIEW AMPLIFIER, CURRENT 0 mA, SIGNAL OFF    (NOTICE: 5 V at 0 mA, cutoff)
 *   set_saturation   POWER ON, VIEW AMPLIFIER, SIGNAL OFF        (NOTICE: 200 mV, the resting value)
 *   set_bias_middle  POWER ON, VIEW AMPLIFIER, SIGNAL OFF        (NOTICE: 2.5 V, room 2.5 V and 2.3 V)
 *   signal_small     POWER ON, VIEW AMPLIFIER, CURRENT 2.5 mA    (NOTICE: IB SWING 10 µA, 1.5 V to 3.5 V; FX5 CG-3-018)
 *   signal_large     POWER ON, VIEW AMPLIFIER, CURRENT 2.5 mA    (NOTICE: 500 mV to 4.5 V)
 *   poor_bias        POWER ON, VIEW AMPLIFIER, SIGNAL LARGE      (NOTICE: flat at 200 mV, top 2.2 V)
 *   view_switch      GATE 0 V                                    (NOTICE: the LED is dark)
 *   gate_on          POWER ON, VIEW SWITCH                       (NOTICE: the LED lights)
 *
 * TRY THIS numbers are model13's (test/electronicsBenchD1Pass2_20261214 pins each one).
 */
import type { GuideFinish } from '../../../kit/guideFinish';
import type { EwGuide } from '../ewWalk';

/** pages/electronicsGuides.ts EW_END_NEXT and EW_FREE_PLAY, word for word (the test pins the match). Copied, not
 *  imported: electronicsGuides.ts imports this file once the lead registers GUIDE_13, and an import back would be a
 *  cycle that leaves both strings undefined while this module runs. */
const END_NEXT = 'Next: the QUICK CHECKS have three questions on what you learned.';
const FREE_PLAY = 'You’ve done every guided step. Now try anything you like on this page.';

const K = {
  on: { rule: { param: 'power', eq: 'on' }, hint: 'First, tap POWER and pick ON.' },
  amp: { rule: { param: 'view', eq: 'amplifier' }, hint: 'First, tap VIEW and pick AMPLIFIER.' },
  sw: { rule: { param: 'view', eq: 'switch' }, hint: 'First, tap VIEW and pick SWITCH.' },
  i0: { rule: { param: 'current', eq: '0_ma' }, hint: 'First, in the AMPLIFIER view, tap CURRENT and pick 0 mA.' },
  i25: { rule: { param: 'current', eq: '2_5_ma' }, hint: 'First, in the AMPLIFIER view, tap CURRENT and pick 2.5 mA.' },
  sigOff: { rule: { param: 'signal', eq: 'off' }, hint: 'First, in the AMPLIFIER view, tap SIGNAL and pick OFF.' },
  sigLarge: { rule: { param: 'signal', eq: 'large' }, hint: 'First, in the AMPLIFIER view, tap SIGNAL and pick LARGE.' },
  gate0: { rule: { param: 'gate', eq: '0_v' }, hint: 'First, in the SWITCH view, tap GATE and pick 0 V.' },
} as const;

const FINISH_13: GuideFinish = {
  walkIntro: {
    learn: 'How a transistor works as a switch or an amplifier, and why its resting point matters.',
    next: 'You’ll set the collector current, watch a wave flatten, and turn a light on with a gate voltage.',
  },
  abbreviations: {
    V: 'volts',
    kΩ: 'kilohm',
    mA: 'milliamps',
    µA: 'microamps',
    mV: 'millivolts',
    LED: 'light-emitting diode',
    MOSFET: 'transistor controlled by the voltage on its gate',
  },
  endNext: END_NEXT,
  freePlay: FREE_PLAY,
  steps: {
    power_on: { doneLine: 'You set POWER to ON.', keep: [K.amp, K.i0, K.sigOff] },
    set_saturation: { doneLine: 'You set CURRENT to 4.8 mA.', keep: [K.on, K.amp, K.sigOff] },
    set_bias_middle: { doneLine: 'You set CURRENT to 2.5 mA.', keep: [K.on, K.amp, K.sigOff] },
    signal_small: { doneLine: 'You set SIGNAL to SMALL.', keep: [K.on, K.amp, K.i25] },
    signal_large: { doneLine: 'You set SIGNAL to LARGE.', keep: [K.on, K.amp, K.i25] },
    poor_bias: { doneLine: 'You set CURRENT to 4.8 mA with SIGNAL LARGE.', keep: [K.on, K.amp, K.sigLarge] },
    view_switch: { doneLine: 'You set VIEW to SWITCH.', keep: [K.gate0] },
    gate_on: { doneLine: 'You set GATE to 5 V.', keep: [K.on, K.sw] },
  },
};

export const GUIDE_13: EwGuide = {
  num: 13,
  map: {
    dock: { power: 'keys', view: 'keys', current: 'keys', signal: 'keys', gate: 'keys' },
    titles: {
      t_drawing: 'THE TRANSISTOR STAGE',
      t_key: 'THE KEY',
      t_readouts: 'THE READOUTS AND THE GRAPH',
      t_bias: 'CURRENT AND SIGNAL',
      t_switch: 'VIEW, GATE AND POWER',
    },
    taps: {
      t_bias: ['ew.13.current', 'ew.13.signal'],
      t_switch: ['ew.13.view', 'ew.13.gate', 'ew.13.power'],
      power_on: ['ew.13.power'],
      set_saturation: ['ew.13.current'],
      set_bias_middle: ['ew.13.current'],
      signal_small: ['ew.13.signal'],
      signal_large: ['ew.13.signal'],
      poor_bias: ['ew.13.current'],
      view_switch: ['ew.13.view'],
      gate_on: ['ew.13.gate'],
    },
  },
  finish: FINISH_13,
  screen: {
    intro: {
      learning: 'How one transistor works as an amplifier or a switch, and why its resting current decides how much signal it carries before the wave flattens.',
      start: 'Tap POWER and pick ON: the collector reads 5 V with CURRENT at 0 mA. Next, pick 2.5 mA on CURRENT and LARGE on SIGNAL, and watch the wave on the graph.',
    },
    seeing: [
      'The AMPLIFIER view: an NPN transistor, its emitter on REF, its base wired to BASE DRIVE, and RC, 1 kΩ, from its collector up to +5 V. The collector voltage is printed beside the collector wire.',
      'Under it, the graph: VC, the collector voltage over 2 ms, and V RC, the voltage lost across RC, with the 5 V top and the 200 mV floor as dashed lines. A wave that reaches a dashed line runs flat there.',
      'The SWITCH view: a MOSFET with its source on REF, and R and the LED between +5 V and the drain. The LED glows while current flows.',
      'The readouts show IC (the collector current), VC (the collector voltage) and IB (the base current, IC ÷ 100 in this model). With a signal they show VC REST, then HIGH and LOW (the top and bottom of the wave), and IB SWING (how far the base current moves). At CURRENT 0 mA the base current can only rise, so IB PEAK takes the place of IB SWING.',
    ],
    control: [
      'POWER: OFF or ON, the 5 V supply.',
      'VIEW: AMPLIFIER or SWITCH. Both views work with POWER on.',
      'CURRENT: 0 mA, 2.5 mA or 4.8 mA of collector current. SIGNAL: OFF, SMALL or LARGE. Both work in the AMPLIFIER view.',
      'GATE: 0 V or 5 V from the gate to the source, in the SWITCH view.',
    ],
    changes: [
      'More collector current loses more voltage across RC, so VC falls: 5 V at 0 mA, 2.5 V at 2.5 mA, 200 mV at 4.8 mA.',
      'SIGNAL swings the current up and down, and V RC, the current × 1 kΩ, swings with it. VC swings the other way: the stage turns the wave upside down.',
      'When the collector rests near the 5 V top or the 200 mV floor, one side of the wave runs flat against the dashed line. You hear that as distortion.',
      'GATE 5 V turns the MOSFET fully on and the LED lights. GATE 0 V turns it off.',
    ],
    teaches: [
      'Between cutoff and saturation a transistor can amplify. Fully off or fully on, it works as a switch.',
      'The resting current, the bias point, sets how much room the wave has before either side clips.',
      'Clipping changes the shape of the wave, which adds frequencies that were not in the signal.',
    ],
    tryThis: [
      'CURRENT 2.5 mA and SIGNAL LARGE: the collector swings from 500 mV to 4.5 V, and neither side flattens.',
      'Then pick 4.8 mA on CURRENT: the bottom runs flat at 200 mV while the top reaches 2.2 V.',
      'Pick 0 mA with SIGNAL SMALL: the top runs flat at 5 V and the bottom reaches 4 V.',
    ],
  },
};
