/**
 * Electronics Workbench Lab, Lesson 12: "Diodes, LEDs and rectifiers" (spec §8
 * Lesson 12; plan §4 row 12). Pure data, zero React.
 *
 * Bench: two circuits on one bench, both switched by POWER. VIEW picks which
 * one the drawing and readouts show (a view, not a circuit change, so it
 * works at either POWER setting).
 *   VIEW LED: a 5 V supply, a 330 Ω resistor and an LED that drops 2 V in this
 *     model (fixed-drop model; reversed = 0 mA). Readouts I and P (the
 *     resistor's heat). Right way, POWER ON: I = (5 − 2) ÷ 330 = 9.091 mA,
 *     P = 3 V × 9.091 mA = 27.27 mW. Reversed: dark, 0 mA.
 *   VIEW RECTIFIER: an isolated 6 V AC source (6 V peak; NEVER called wall
 *     power), one diode (HALF-WAVE) or a bridge of four (FULL-WAVE), a load
 *     resistor, an optional smoothing capacitor; a scope with the source (CH1)
 *     and the output across the load (CH2).
 *     Readouts PEAK (the output's highest voltage) and RATE (how many times a
 *     second the output's pulses, or its ripple, repeat). HALF-WAVE: RATE =
 *     LINE (50 or 60 Hz), PEAK = 6 V − one diode drop. FULL-WAVE: RATE = 2 ×
 *     LINE (100 or 120 Hz), PEAK = 6 V − two diode drops. The diode drop is an
 *     ASSUMED model value set by the engine; no learner line quotes it as a
 *     number, and no line states 0.7 V as a fact about diodes.
 *     CAPACITOR IN: DC with a small ripple at RATE. The bench's 100 µF capacitor
 *     feeds a 1 kΩ load (the drawing prints both values); no line quotes the
 *     ripple's size, and none points at Lesson 16 for it (Lesson 16's healthy
 *     reservoir is 1000 µF).
 *
 * POWER OFF: e12_off on VIEW LED, e12_off_rectifier on VIEW RECTIFIER (FX4,
 * CG-3-009: each caption speaks only of the circuit on screen). With CAPACITOR IN
 * the capacitor drains through the load (time not modeled); both scope traces
 * show 0 V and the e12_off_rectifier caption says why. A newly fitted capacitor
 * starts empty.
 *
 * Refusals: RESISTOR NONE is ALWAYS refused (the bench powers neither circuit
 * while it is picked, and the drawing keeps the 330 Ω resistor in place;
 * state e12_refused_no_resistor). Locked while POWER is ON (the shared POWER
 * lock and its reason, no lesson state): LED, RESISTOR, RECTIFIER, CAPACITOR.
 * VIEW and LINE work at either POWER setting.
 *
 * START: power=off, view=led, led=right, resistor=r330, rectifier=half,
 * line=hz60, capacitor=out.
 *
 * TASK DONE WHEN all have been seen (any order):
 *   (a) power=on, view=led, led=right, resistor=r330 (LED lit, 9.091 mA);
 *   (b) power=on, view=rectifier, rectifier=half;
 *   (c) power=on, view=rectifier, rectifier=full, capacitor=in;
 *   (d) the RESISTOR NONE refusal shown (state e12_refused_no_resistor).
 * (LED REVERSED is free play, covered by the tour, a state and the checks.)
 *
 * KEEP for resistor_none: power=off
 * KEEP for power_on_led: view=led, led=right, resistor=r330
 * KEEP for view_rectifier: rectifier=half, capacitor=out, line=hz60, power=on
 * KEEP for line_50: view=rectifier, rectifier=half, capacitor=out, power=on
 * KEEP for rectifier_full: power=off, view=rectifier
 * KEEP for capacitor_in: power=off, view=rectifier, rectifier=full
 * KEEP for power_on_smoothed: view=rectifier, rectifier=full, capacitor=in, line=hz50
 */
import type { ElectronicsLessonDef } from '../labTypes';

export const LESSON_12: ElectronicsLessonDef = {
  id: 'e12_diodes',
  num: 12,
  section: 'C',
  title: 'Diodes, LEDs and rectifiers',
  purpose:
    'A diode lets current through one way only. You’ll see why a light-emitting diode (LED) needs a resistor, and how diodes turn alternating current (AC) into current that flows one way, the first step of a power supply.',
  points: [
    'A diode lets current through in one direction, called forward, and blocks it in the other, called reverse. Its forward voltage, the drop across it while it conducts, depends on the part, the current and the temperature: no single value fits every diode.',
    'An LED is a diode that gives off light. Once it conducts, a little more voltage makes its current rise steeply, so a series resistor sets the current: (5 V − 2 V) ÷ 330 Ω = 9.091 mA, with 27.27 mW of heat in the resistor.',
    'A rectifier turns AC into current that flows one way. A half-wave rectifier passes one half of each cycle, so its pulses repeat at the line frequency (the frequency wall power runs at, 50 or 60 Hz; this bench’s AC source runs at either). A full-wave bridge turns both halves the same way, so its pulses repeat at twice the line frequency: 100 Hz from 50 Hz, 120 Hz from 60 Hz.',
    'In a bridge the current passes through two diodes at a time, so the output peak is lower than the source’s peak by two diode drops. A smoothing capacitor turns the pulses into direct current (DC) with a small ripple (a leftover rise and fall in the voltage). On this bench a 100 µF capacitor feeds a 1 kΩ load; a bigger capacitor, or a load that draws less current, leaves a smaller ripple.',
    'Diodes also protect circuits. A diode in series with a supply blocks current if the supply is connected backwards, and diodes across an input can clip (flatten) a signal that swings too far.',
  ],
  figure: {
    caption:
      'Two circuits on one bench. VIEW LED shows a 5 V supply, a 330 Ω resistor and an LED. VIEW RECTIFIER shows an AC source of 6 V peak, isolated (no wire joins it to wall power), one diode or a bridge of four, a 1 kΩ load and an optional 100 µF smoothing capacitor, with a scope showing the source and the output voltage over time.',
    key: [
      'Triangle against a bar: a diode; current flows the way the triangle points',
      'Diode symbol with two small arrows: the LED',
      'Zigzag: a resistor',
      'Circle with + and −: the 5 V supply',
      'Circle with a wave: the isolated AC source, 6 V peak',
      'Four diodes in two columns: the bridge rectifier (FULL-WAVE)',
      'Two plates, one curved: the smoothing capacitor; the curved plate is its − side',
      'Small rings marked + and −: the rectifier’s output and its polarity',
      'REF: the reference point (0 V) of each circuit',
      'Arrows on a wire: the way the current flows',
      'CH1 SOURCE: the AC source over time',
      'CH2 OUT: the output across the load over time',
      'Flags 1 and 2: where 0 V sits for CH1 and CH2',
    ],
  },
  model:
    'MODEL: each diode is a fixed voltage drop one way and an open switch the other way; the LED drops 2 V; the rectifier runs from an isolated AC source of 6 V peak, never from wall power. On FULL-WAVE, CH1 shows the source as if it were measured on its own. On a real scope the two probes’ 0 V clips are joined inside the scope, so with one clip on the bridge’s input and the other on its − output, the scope itself would join those two points and short one of the bridge’s diodes.',
  interaction: {
    kind: 'simulator',
    unit: 'e12_diodes',
    intro:
      'This bench holds two circuits: an LED with its resistor, and a rectifier fed by an isolated AC source of 6 V peak. See why the bench will not build an LED circuit without a resistor, light the LED, then turn AC into DC one step at a time.',
    controls: [
      {
        id: 'power',
        label: 'POWER',
        range: 'OFF / ON',
        note: 'Turns on both bench sources: the 5 V supply for the LED and the isolated AC source (6 V peak) for the rectifier.',
      },
      { id: 'view', label: 'VIEW', range: 'LED / RECTIFIER', note: 'Which of the two circuits the drawing and readouts show.' },
      {
        id: 'led',
        label: 'LED',
        range: 'RIGHT WAY / REVERSED',
        note: 'Which way around the LED is fitted. You can change it only with POWER OFF.',
      },
      {
        id: 'resistor',
        label: 'RESISTOR',
        range: '330 Ω / NONE',
        note: 'The resistor in series with the LED. The bench always refuses NONE.',
      },
      {
        id: 'rectifier',
        label: 'RECTIFIER',
        range: 'HALF-WAVE / FULL-WAVE',
        note: 'One diode, or a bridge of four. You can change it only with POWER OFF.',
      },
      { id: 'line', label: 'LINE', range: '50 Hz / 60 Hz', note: 'The frequency of the isolated AC source.' },
      {
        id: 'capacitor',
        label: 'CAPACITOR',
        range: 'OUT / IN',
        note: 'A smoothing capacitor across the rectifier’s output. You can change it only with POWER OFF.',
      },
    ],
    states: [
      { id: 'e12_off', label: 'POWER OFF', caption: 'POWER is OFF, so both bench sources are off. The LED is dark, and I reads 0 mA.' },
      {
        id: 'e12_off_rectifier',
        label: 'POWER OFF, rectifier',
        caption:
          'POWER is OFF, so both bench sources are off. Both scope traces sit flat at 0 V, and PEAK reads 0 V. A capacitor left IN holds no charge here: it has drained through the load.',
      },
      {
        id: 'e12_led_lit',
        label: 'LED fitted the right way',
        caption: 'The LED lights. I reads 9.091 mA: (5 V − 2 V) ÷ 330 Ω. P shows the resistor turning 27.27 mW into heat.',
      },
      {
        id: 'e12_led_reversed',
        label: 'LED reversed',
        caption:
          'The LED stays dark and I reads 0 mA in this model: a reversed diode blocks the current. A real LED can take only a small reverse voltage without damage; its data sheet gives the limit.',
      },
      {
        id: 'e12_refused_no_resistor',
        label: 'No resistor refused',
        caption: 'The bench refuses to build the LED circuit with no resistor. The 330 Ω resistor stays in the circuit.',
        alert: 'With no resistor nothing limits the LED’s current, and the LED and the supply can be damaged. An LED always needs something that sets its current.',
      },
      {
        id: 'e12_half_wave',
        label: 'Half-wave',
        caption:
          'One diode passes the positive half of each cycle and blocks the negative half. RATE matches LINE: 60 Hz at LINE 60 Hz, 50 Hz at LINE 50 Hz. In this model PEAK is one diode drop below the source’s 6 V peak.',
      },
      {
        id: 'e12_full_wave',
        label: 'Full-wave bridge',
        caption:
          'The bridge turns both halves of each cycle the same way, so RATE is twice LINE: 120 Hz from 60 Hz, 100 Hz from 50 Hz. The current passes through two diodes at a time, so in this model PEAK is two diode drops below the source’s 6 V peak.',
      },
      {
        id: 'e12_full_wave_smoothed',
        label: 'Full-wave with the capacitor',
        caption:
          'The capacitor fills near the top of each pulse and feeds the load between pulses. The output is DC with a small ripple that repeats at twice the line frequency. With the 100 µF capacitor feeding the 1 kΩ load, the ripple is a small part of PEAK.',
      },
      {
        id: 'e12_half_wave_smoothed',
        label: 'Half-wave with the capacitor',
        caption:
          'The pulses arrive only once per cycle, so the capacitor drains for longer between them: the ripple is larger than with RECTIFIER FULL-WAVE and the same capacitor.',
      },
    ],
  },
  checks: [
    {
      id: 'e12_q1',
      prompt: 'A 5 V supply feeds an LED that drops 2 V, through a 330 Ω resistor. What current flows?',
      choices: [
        {
          id: 'a_15',
          text: '15.15 mA: 5 V ÷ 330 Ω.',
          why: 'That leaves out the LED. Its 2 V drop leaves only 3 V across the resistor: 3 V ÷ 330 Ω = 9.091 mA.',
        },
        {
          id: 'b_9',
          text: '9.091 mA: 3 V ÷ 330 Ω.',
          why: 'Right. The LED takes 2 V of the 5 V, the resistor has the other 3 V, and Ohm’s law gives the current through both: (5 V − 2 V) ÷ 330 Ω.',
        },
        {
          id: 'c_6',
          text: '6.061 mA: 2 V ÷ 330 Ω.',
          why: 'That uses the LED’s drop. The resistor has the rest of the supply across it, 3 V, so the current is 9.091 mA.',
        },
      ],
      correctId: 'b_9',
    },
    {
      id: 'e12_q2',
      prompt: 'A full-wave bridge rectifier runs from a 60 Hz source. How often does the ripple on its smoothed output repeat?',
      choices: [
        {
          id: 'a_120',
          text: '120 times a second, 120 Hz.',
          why: 'Right. The bridge turns both halves of each cycle into a pulse, so there are two pulses per cycle: 2 × 60 Hz = 120 Hz.',
        },
        {
          id: 'b_60',
          text: '60 times a second, 60 Hz.',
          why: 'That is the rate of a half-wave rectifier, which passes one half of each cycle. A bridge uses both halves: 120 Hz.',
        },
        {
          id: 'c_30',
          text: '240 times a second, 240 Hz.',
          why: 'Four diodes do not make four pulses: they work in pairs, one pair for each half of the cycle. That makes two pulses per cycle: 2 × 60 Hz = 120 Hz.',
        },
      ],
      correctId: 'a_120',
    },
    {
      id: 'e12_q3',
      prompt: 'Someone says every diode drops 0.7 V when it conducts. Is that right?',
      choices: [
        {
          id: 'a_fixed',
          text: 'That is right: every diode drops exactly 0.7 V, at any current.',
          why: 'A diode’s forward voltage changes with the type of diode, its current and its temperature. No single figure fits every diode.',
        },
        {
          id: 'b_led',
          text: 'That is right for LEDs, but not for other diodes.',
          why: 'LEDs usually drop more than other diodes, and the amount depends on the LED’s color and current. No single figure fits every diode.',
        },
        {
          id: 'c_depends',
          text: 'The drop depends on the diode, its current and its temperature.',
          why: 'Right. 0.7 V is only a rough figure for some silicon diodes. A model may assume a fixed drop to keep the numbers simple, and it should say so. The part’s data sheet gives the real figure.',
        },
      ],
      correctId: 'c_depends',
    },
  ],
  checkUnit: 'e12_check',
  takeaway:
    'A diode passes current one way. An LED needs something, usually a resistor, to set its current. A rectifier turns AC into one-way pulses, a bridge doubles the pulse rate, and a capacitor smooths the pulses into DC with a small ripple.',
  glossary: ['Direct current', 'Alternating current', 'Ripple', 'Current', 'Voltage', 'Capacitor'],
  details: [
    {
      title: 'Why the drop is a model value',
      body: [
        'A real diode’s voltage drop grows slowly as its current rises, and it falls as the diode warms up. This bench uses one fixed drop for each diode to keep the numbers simple, and says so.',
        'For the LED the bench assumes 2 V. Real LEDs of different colors drop different amounts.',
      ],
    },
    {
      title: 'Heat in the resistor',
      body: [
        'The resistor turns its share of the power into heat: P = 3 V × 9.091 mA = 27.27 mW. Its power rating must be above that heat. A rating is a limit, not a target, and the part’s data sheet says how heat around it lowers the rating.',
      ],
    },
    {
      title: 'Wall power rectifiers are not on this bench',
      body: [
        'Power supplies in real equipment rectify wall power, or the output of a transformer connected to wall power. That work involves voltages that can injure people, so this bench uses only an isolated AC source of 6 V peak. Lesson 16 follows the smoothed output into a regulated supply.',
      ],
    },
  ],
  tour: [
    {
      id: 't_drawing',
      anchor: 'ew.12.drawing',
      says: 'Two circuits share this bench: a 5 volt (V) supply, a 330 ohm (Ω) resistor and an LED (light-emitting diode), and an isolated alternating current (AC) source of 6 V peak feeding a rectifier.',
    },
    {
      id: 't_key',
      anchor: 'ew.12.key',
      says: 'The key names every mark: the diodes, the LED, the resistor, both sources, the bridge, the capacitor, the + and − rings, REF (the reference point), the current arrows and scope channels CH1 and CH2.',
    },
    {
      id: 't_readouts',
      anchor: 'ew.12.readouts',
      says: 'For the LED, I is the current and P the power the resistor turns into heat. For the rectifier, PEAK is the output’s top voltage and RATE how many times a second its pulses repeat, in hertz (Hz).',
    },
    {
      id: 't_led',
      anchor: 'ew.12.led',
      says: 'LED picks which way around the LED is fitted. Like every diode, it lets current through one way only.',
    },
  ],
  introduces: ['drawing', 'key', 'readouts', 'power', 'view', 'led', 'resistor', 'rectifier', 'line', 'capacitor'],
  walkthrough: [
    {
      id: 'resistor_none',
      anchor: ['ew.12.resistor', 'ew.12.drawing'],
      do: 'Tap RESISTOR and pick NONE.',
      notice: 'RESISTOR now reads NONE, but the bench refuses it: with no resistor, nothing would limit the LED’s current. The drawing keeps the 330 Ω resistor, and the readouts show no reading.',
      why: 'Once an LED conducts, a little more voltage makes its current rise steeply. The series resistor sets the current; without it the LED and the supply can be damaged.',
      target: { control: 'state', value: 'e12_refused_no_resistor' },
    },
    {
      id: 'power_on_led',
      anchor: ['ew.12.power', 'ew.12.drawing', 'ew.12.readouts'],
      do: 'Tap POWER and pick ON.',
      notice: 'The LED lights. I reads 9.091 mA (milliamps): (5 V − 2 V) ÷ 330 Ω. P shows the resistor turning 27.27 mW (milliwatts) into heat.',
      why: 'In this model the LED drops 2 V, so the other 3 V is across the resistor, and Ohm’s law sets the current. A real LED’s drop depends on its color, its current and its temperature.',
      target: { control: 'power', value: 'on' },
    },
    {
      id: 'view_rectifier',
      anchor: ['ew.12.view', 'ew.12.drawing', 'ew.12.readouts'],
      do: 'Tap VIEW and pick RECTIFIER.',
      notice: 'CH2 OUT shows one pulse for each cycle of the 60 Hz source on CH1 SOURCE, and RATE reads 60 Hz. The diode passes the positive halves and blocks the negative halves.',
      why: 'A diode conducts one way only, so a single diode passes half of each AC cycle. This is half-wave rectification: AC turned into current that flows one way.',
      target: { control: 'view', value: 'rectifier' },
    },
    {
      id: 'line_50',
      anchor: ['ew.12.line', 'ew.12.readouts'],
      do: 'Tap LINE and pick 50 Hz.',
      notice: 'RATE reads 50 Hz: one pulse for each cycle of the source, as at LINE 60 Hz. PEAK reads 5.3 V: in this model, one diode drop below the source’s 6 V peak.',
      why: 'Wall power runs at 60 Hz in the US and at 50 Hz in many other regions. This bench models an isolated source, 6 V peak at either frequency. It is never wall power.',
      target: { control: 'line', value: 'hz50' },
    },
    {
      id: 'rectifier_full',
      anchor: ['ew.12.rectifier', 'ew.12.drawing'],
      do: 'Tap RECTIFIER and pick FULL-WAVE.',
      notice: 'The drawing now shows a bridge: four diodes that steer both halves of each cycle the same way through the load. POWER is OFF, so both scope traces are flat.',
      why: 'In a bridge the current always passes through two diodes at a time, so in this model the output peak is lower than the source’s 6 V peak by two diode drops.',
      target: { control: 'rectifier', value: 'full' },
    },
    {
      id: 'capacitor_in',
      anchor: ['ew.12.capacitor', 'ew.12.drawing'],
      do: 'Tap CAPACITOR and pick IN.',
      notice: 'A capacitor now sits across the output, its + lead on the positive side. It has just been fitted, so it starts empty, and CH2 OUT stays flat until POWER is ON.',
      why: 'The capacitor will store charge near the top of each pulse and feed the load between pulses. That smoothing turns the pulses into direct current (DC) with a small ripple.',
      target: { control: 'capacitor', value: 'in' },
    },
    {
      id: 'power_on_smoothed',
      anchor: ['ew.12.power', 'ew.12.drawing', 'ew.12.readouts'],
      do: 'Tap POWER and pick ON.',
      notice: 'CH2 OUT is DC with a small ripple, and RATE reads 100 Hz: twice the 50 Hz line, as the bridge uses both halves of each cycle. PEAK reads 4.6 V: two diode drops below the 6 V peak.',
      why: 'Full-wave rectification gives twice the line frequency: 100 Hz from 50 Hz, 120 Hz from 60 Hz. How big the ripple is depends on the capacitor and the load: here 100 µF (microfarads) feeding 1 kΩ (kilohm).',
      target: { control: 'power', value: 'on' },
    },
  ],
  task: [
    {
      id: 'e12_t1',
      text: 'With VIEW on LED, LED on RIGHT WAY and RESISTOR on 330 Ω, set POWER to ON: the LED lights and I reads 9.091 mA.',
      proof: ['e12_led_lit'],
    },
    {
      id: 'e12_t2',
      text: 'With RECTIFIER on HALF-WAVE and POWER ON, set VIEW to RECTIFIER: RATE matches LINE, one pulse for each cycle of the source.',
      proof: ['e12_half_wave'],
    },
    {
      id: 'e12_t3',
      text: 'With POWER OFF, set RECTIFIER to FULL-WAVE and CAPACITOR to IN, then set POWER to ON: the output is DC with a small ripple.',
      proof: ['e12_full_wave_smoothed'],
    },
    {
      id: 'e12_t4',
      text: 'Pick NONE on RESISTOR and read why the bench refuses to build the LED circuit without a resistor.',
      proof: ['e12_refused_no_resistor'],
    },
  ],
};
