/**
 * Electronics Workbench Lab — Lesson 14, "Op-amps, feedback and gain"
 * (spec §9 Lesson 14; plan §4 row 14). Pure data, zero React. Builder DATAD.
 *
 * Bench: one ideal op-amp stage, a signal generator (sine) and a scope with
 * three traces: IN (the input), a DASHED trace (the output the gain asks for)
 * and OUT (the output the model really gives).
 *   Output limit, "in this model": the output cannot come closer than 1 V to
 *   either rail. Dual ±5 V rails → −4 V … +4 V. Single 5 V rail → 1 V … 4 V.
 *   No slew, bandwidth or noise limits (ideal mode).
 *   NON-INVERTING: R1 = 10 kΩ from the − input to the reference point,
 *     gain G = 1 + RF / 10 kΩ → RF 10 kΩ: 2 · 20 kΩ: 3 · 30 kΩ: 4.
 *   INVERTING: input through R1 = 10 kΩ to the − input, + input on the
 *     reference point (0 V), G = −(RF / 10 kΩ) → −1 · −2 · −3.
 *   SINGLE SUPPLY: one 5 V rail, a 2.5 V buffered reference made inside the
 *     circuit; non-inverting around the reference:
 *     Vout = 2.5 V + G · (Vin − 2.5 V), G = 1 + RF / 10 kΩ, limits 1 V … 4 V.
 *     RF 10 kΩ, 500 mV peak in → 1.5 V … 3.5 V. RF 20 kΩ → 1 V … 4 V (at the
 *     limits). RF 30 kΩ → asks 0.5 V … 4.5 V, flattens at 1 V and 4 V.
 *     INPUT 3 V with SINGLE SUPPLY is REFUSED (the input would swing −0.5 V …
 *     5.5 V, past both rails: input common-mode limits), state e14_single_refused.
 *   Spec numbers: 500 mV peak in, gain 2 → 1 V peak; gain −2 → 1 V peak
 *     inverted; 3 V peak in, gain 2 → asks 6 V peak, OUT flat at ±4 V.
 *   FEEDBACK OPEN (fault): no feedback, open-loop gain drives OUT to a limit.
 *     With the sine in, OUT sits at +4 V or −4 V and flips each time the input
 *     crosses 0 V (comparator behavior; SINGLE SUPPLY: 4 V / 1 V, flipping at
 *     2.5 V). Inverting: OUT = −4 V while IN > 0. Non-inverting: OUT = +4 V
 *     while IN > 0. (The lead's brief said "slams to one limit and stays";
 *     with a sine present an ideal op-amp flips between the limits, so the
 *     text says that. See the builder report, DECISIONS.)
 *
 * Controls (value ids as the page reports them):
 *   power    POWER    off | on
 *   circuit  CIRCUIT  non_inverting | inverting | single_supply   REFUSED while POWER is ON
 *   rf       RF       10k | 20k | 30k                             REFUSED while POWER is ON
 *   input    INPUT    500_mv | 3_v   (generator knob, works with POWER on;
 *                    3_v refused while circuit=single_supply, and
 *                    single_supply refused while input=3_v)
 *   feedback FEEDBACK connected | open   (OPEN = a fault, allowed any time;
 *                    back to CONNECTED = a repair, REFUSED while POWER is ON)
 *   Refused while POWER is ON: the dock's locks say why (CIRCUIT, RF, and FEEDBACK back to CONNECTED).
 *
 * START: power=off, circuit=non_inverting, rf=10k, input=500_mv, feedback=connected.
 * POWER-OFF moments in the guide: one (power_off, before circuit_inverting and rf_20k).
 *
 * TASK DONE WHEN (unit e14_gain), all of:
 *   • power=on, circuit=non_inverting, rf=10k, input=500_mv, feedback=connected shown;
 *   • power=on, circuit=inverting, rf=20k, input=500_mv, feedback=connected shown;
 *   • power=on, input=3_v, feedback=connected, circuit=non_inverting or
 *     inverting, with any rf except (circuit=inverting, rf=10k) shown (clipping);
 *   • power=on, feedback=open shown.
 *
 * KEEP for power_on: circuit=non_inverting, rf=10k, input=500_mv, feedback=connected
 * KEEP for power_off: (none)
 * KEEP for circuit_inverting: power=off
 * KEEP for rf_20k: power=off, circuit=inverting
 * KEEP for power_on_inverting: circuit=inverting, rf=20k, input=500_mv, feedback=connected
 * KEEP for input_3v: circuit=inverting, rf=20k, feedback=connected, power=on
 * KEEP for feedback_open: circuit=inverting, power=on
 */
import type { ElectronicsLessonDef } from '../labTypes';

export const LESSON_14: ElectronicsLessonDef = {
  id: 'e14_opamps',
  num: 14,
  section: 'D',
  title: 'Op-amps, feedback and gain',
  purpose:
    'An op-amp (operational amplifier) is the small chip amplifier inside most audio gear. You’ll see how feeding part of its output back to its input sets the gain, why the output flattens at its limits, and how one op-amp can run from a single supply.',
  points: [
    'An op-amp has two inputs, marked + and −, one output, and supply rails (the voltages that power it, here +5 V and −5 V). On its own it multiplies the difference between its two inputs by a huge number, its open-loop gain, which is far too much to use as it is.',
    'Negative feedback sends part of the output back to the − input, and the resistors then set the gain. In the non-inverting circuit the gain is 1 + RF ÷ 10 kΩ, so two 10 kΩ resistors give a gain of 2. In the inverting circuit the gain is −(RF ÷ 10 kΩ), so RF 20 kΩ over 10 kΩ gives −2: the same size, upside down.',
    'While negative feedback is working, the op-amp holds its two inputs at almost the same voltage. That comes from the feedback, not from a wire between the inputs: open the feedback path and it stops being true.',
    'The output can never go past its limits. The room between the signal’s peaks and those limits is called headroom. When the gain asks for more than the output can give, the tops and bottoms of the wave flatten: clipping. A non-inverting circuit with a plain wire for RF and no resistor to the reference point has a gain of 1. That stage is a buffer: it copies a signal so the signal can drive a load.',
    'A single-supply circuit runs from one rail, here 5 V, and makes its own 2.5 V reference halfway up (MID on the drawing), so the signal can ride on 2.5 V and swing both ways. That reference is a circuit reference point: not ground (the 0 V end of the supply) and not protective earth. Every voltage on this bench is still measured from the 0 V end.',
    'Real op-amps also limit how fast the output can change (slew rate) and how high in frequency the gain holds up (bandwidth), they add a little noise, and their inputs only work within a limited voltage range set by the rails. A teaching drawing like this one is not a finished design.',
  ],
  figure: {
    caption:
      'An op-amp with its two inputs, its output and its supply rails; the feedback resistor RF from the output back to the − input; and the 10 kΩ resistor R1 at the − input. In SINGLE SUPPLY, C and RB let the input ride on MID, a 2.5 V point the circuit makes halfway up its 5 V rail. Under the circuit is a scope screen with three traces: the input, the output the gain asks for, and the output the model gives. When the bench refuses a setting, a graph takes the scope’s place and shows where the input would swing.',
    key: [
      'Triangle: the op-amp, pointing from its inputs to its output',
      '+ and −: the op-amp’s two inputs',
      '+5 V, −5 V: the two supply rails (+5 V and 0 V in SINGLE SUPPLY)',
      'RF: the feedback resistor, from the output back to the − input',
      'R1: the 10 kΩ resistor at the − input',
      'REF: the reference point, 0 V, that every voltage is measured from; not protective earth',
      'MID 2.5 V (SINGLE SUPPLY): a point the circuit makes halfway up its 5 V rail, 2.5 V above the 0 V rail',
      'C, RB (SINGLE SUPPLY): the capacitor C passes the signal but blocks any steady voltage from the generator; the resistor RB holds the + input at MID, so the input rides on 2.5 V',
      'Glowing wire: the signal’s path while POWER is ON',
      'IN trace: the input signal (in SINGLE SUPPLY, at the + input, riding on 2.5 V)',
      'CH2 ASKS, dashed: the output the gain asks for. The bench draws it; no probe can measure it',
      'OUT trace: the output this model really gives',
      'Numbered flags: where 0 V sits for each channel (CH1, CH2, CH3)',
      'Dashed curve (refused setting only): where INPUT 3 V would swing on 2.5 V. The solid curve is INPUT 500 mV, and the straight lines are the 0 V and 5 V rails',
    ],
  },
  model:
    'MODEL: an ideal op-amp with no noise and no limit on speed or bandwidth. In this model its output cannot come closer than 1 V to either supply rail: ±4 V on ±5 V rails, and 1 V to 4 V on a single 5 V rail. In SINGLE SUPPLY, MID is an exact 2.5 V and C passes the whole signal.',
  interaction: {
    kind: 'simulator',
    unit: 'e14_gain',
    intro:
      'This bench holds one op-amp stage, a signal generator and a scope. Pick the circuit and the feedback resistor with the power off, then switch on and compare the input, the output the gain asks for, and the output you really get.',
    controls: [
      {
        id: 'power',
        label: 'POWER',
        range: 'OFF / ON',
        note: 'Turns the bench off and on: the op-amp’s supply (+5 V and −5 V, or one 5 V rail in SINGLE SUPPLY) and the signal generator’s output.',
      },
      {
        id: 'circuit',
        label: 'CIRCUIT',
        range: 'NON-INVERTING / INVERTING / SINGLE SUPPLY',
        note: 'Picks how the op-amp is wired, which is a circuit change, so POWER must be off.',
      },
      {
        id: 'rf',
        label: 'RF',
        range: '10 kΩ / 20 kΩ / 30 kΩ',
        note: 'Picks the feedback resistor, which is a circuit change, so POWER must be off.',
      },
      {
        id: 'input',
        label: 'INPUT',
        range: '500 mV / 3 V peak',
        note: 'Sets the signal generator’s level. You can change it with POWER on, because the generator is not part of the circuit.',
      },
      {
        id: 'feedback',
        label: 'FEEDBACK',
        range: 'CONNECTED / OPEN',
        note: 'OPEN breaks the feedback path, a fault that can appear at any time; setting it back to CONNECTED is a repair, so POWER must be off.',
      },
    ],
    states: [
      {
        id: 'e14_off',
        label: 'Power off',
        caption: 'The supply and the signal generator are off. All three traces lie flat at 0 V, and the circuit can be changed.',
      },
      {
        id: 'e14_off_open',
        label: 'Power off, feedback open',
        caption:
          'The supply and the signal generator are off, and all three traces lie flat at 0 V. The feedback path is open, so the resistors set no gain until FEEDBACK is CONNECTED again.',
      },
      {
        id: 'e14_noninv_gain2',
        label: 'NON-INVERTING, gain 2',
        caption:
          'RF 10 kΩ and R1 10 kΩ: gain = 1 + 10 kΩ ÷ 10 kΩ = 2. A 500 mV peak input gives a 1 V peak output that rises and falls with the input. The output trace covers the dashed trace: the output gives everything the gain asks for.',
      },
      {
        id: 'e14_noninv_more',
        label: 'NON-INVERTING, RF 20 kΩ or 30 kΩ',
        caption:
          'With RF 20 kΩ the gain is 1 + 20 kΩ ÷ 10 kΩ = 3, and 500 mV peak in gives 1.5 V peak out. With RF 30 kΩ the gain is 4, and the output is 2 V peak.',
      },
      {
        id: 'e14_inv_gain2',
        label: 'INVERTING, gain −2',
        caption:
          'Input through 10 kΩ, RF 20 kΩ: gain = −(20 kΩ ÷ 10 kΩ) = −2. A 500 mV peak input gives a 1 V peak output, upside down: when the input rises, the output falls.',
      },
      {
        id: 'e14_inv_other',
        label: 'INVERTING, RF 10 kΩ or 30 kΩ',
        caption:
          'With RF 10 kΩ the gain is −1, and 500 mV peak in gives 500 mV peak out, upside down. With RF 30 kΩ the gain is −3, and the output is 1.5 V peak, upside down.',
      },
      {
        id: 'e14_clip',
        label: 'Clipping at ±4 V',
        caption:
          'A 3 V peak input asks for more than the output can give. ASKS PK shows the peak the gain asks for: 6 V at a gain of 2 or −2, more at a bigger gain. The dashed trace draws the wave the gain asks for, and a very large wave runs off the screen. In this model the output cannot pass +4 V or −4 V, so it follows the dashed trace up to 4 V, then runs flat along the limit.',
      },
      {
        id: 'e14_no_clip',
        label: 'INVERTING, RF 10 kΩ, 3 V in',
        caption:
          'With a gain of −1, a 3 V peak input asks for 3 V peak, which fits inside ±4 V. The output is a clean 3 V peak, upside down.',
      },
      {
        id: 'e14_feedback_open',
        label: 'Feedback open (fault)',
        caption:
          'With no feedback, nothing holds the two inputs together, and the op-amp’s huge open-loop gain drives the output to a limit. With a sine wave at the input, the output sits at +4 V or −4 V and flips to the other limit each time the input crosses 0 V. In SINGLE SUPPLY the limits are 1 V and 4 V, and it flips as the input crosses 2.5 V.',
      },
      {
        id: 'e14_single',
        label: 'SINGLE SUPPLY',
        caption:
          'One 5 V rail, and MID, a 2.5 V reference made inside the circuit, halfway up the rail. C and RB let the signal ride on 2.5 V. With RF 10 kΩ (gain 2), 500 mV peak in gives an output from 1.5 V to 3.5 V: 1 V peak around 2.5 V. Every voltage here is measured from the 0 V end of the rail. MID is a circuit reference, not ground and not protective earth.',
      },
      {
        id: 'e14_single_more',
        label: 'SINGLE SUPPLY, RF 20 kΩ or 30 kΩ',
        caption:
          'With RF 20 kΩ (gain 3) the output swings from 1 V to 4 V, right at the limits in this model. With RF 30 kΩ (gain 4) it asks for 500 mV to 4.5 V and flattens at 1 V and 4 V.',
      },
      {
        id: 'e14_single_refused',
        label: 'SINGLE SUPPLY with INPUT 3 V (refused)',
        caption: 'The bench refused that pairing: SINGLE SUPPLY runs with INPUT at 500 mV.',
        alert:
          'A 3 V peak signal riding on 2.5 V would swing from −500 mV to 5.5 V, past both ends of the 5 V supply. An op-amp’s inputs only work within a limited voltage range set by its supply, so SINGLE SUPPLY needs INPUT 500 mV.',
      },
    ],
  },
  checks: [
    {
      id: 'e14_q1',
      prompt:
        'NON-INVERTING with two 10 kΩ resistors gives a gain of 2, on this bench’s ±5 V rails. You set INPUT to 3 V peak. What does the output do?',
      choices: [
        {
          id: 'a_six',
          text: 'It swings to 6 V peak, twice the input.',
          why: 'The gain asks for 6 V peak, but in this model the output cannot pass ±4 V. It follows the input up to 4 V, then runs flat.',
        },
        {
          id: 'b_flat',
          text: 'It rises and falls with the input but runs flat at +4 V and −4 V.',
          why: 'Right. The gain asks for 6 V peak, the output stops at its ±4 V limits, and the tops and bottoms of the wave flatten: clipping.',
        },
        {
          id: 'c_copy',
          text: 'It copies the input at 3 V peak, because the op-amp gives up its gain.',
          why: 'The gain of 2 still works below the limits: the output follows the dashed trace up to 4 V and only flattens past that.',
        },
      ],
      correctId: 'b_flat',
    },
    {
      id: 'e14_q2',
      prompt: 'When are the + and − inputs of an op-amp at almost the same voltage?',
      choices: [
        {
          id: 'a_feedback',
          text: 'Only while negative feedback is working.',
          why: 'Right. Feedback keeps adjusting the output until the inputs nearly match. With the feedback open, the inputs can be far apart while the output sits at a limit.',
        },
        {
          id: 'b_always',
          text: 'Always, because the two inputs are connected inside the chip.',
          why: 'The inputs are not connected to each other. They nearly match only because feedback keeps adjusting the output; with the feedback open, they do not.',
        },
        {
          id: 'c_powered',
          text: 'Whenever the power is on, with or without feedback.',
          why: 'Power alone does not hold them together. With the power on and the feedback open, the output is driven to a limit and the inputs can be far apart.',
        },
      ],
      correctId: 'a_feedback',
    },
    {
      id: 'e14_q3',
      prompt:
        'In the SINGLE SUPPLY circuit the signal rides on a 2.5 V reference made halfway up the 5 V rail. What is that 2.5 V point?',
      choices: [
        {
          id: 'a_earth',
          text: 'Protective earth, the safety connection through the power cord.',
          why: 'Protective earth is a safety connection to the building’s grounding. The 2.5 V point is made inside the circuit and is never tied to earth ground.',
        },
        {
          id: 'b_ground',
          text: 'The circuit’s ground, the 0 V end of the supply.',
          why: 'The 0 V end of the supply is the bottom of the rail. The reference sits 2.5 V above it so the signal can swing both ways.',
        },
        {
          id: 'c_reference',
          text: 'A reference point made inside the circuit: not ground and not protective earth.',
          why: 'Right. The circuit makes this voltage for itself, so the signal has room to swing up and down within one 5 V supply.',
        },
      ],
      correctId: 'c_reference',
    },
  ],
  checkUnit: 'e14_check',
  takeaway:
    'Negative feedback and two resistors set an op-amp’s gain, and the two inputs stay at almost the same voltage only while that feedback works. Whatever the gain asks for, the output stops at its limits.',
  glossary: ['Amplifier', 'Gain', 'Buffer', 'Headroom', 'Oscilloscope', 'Polarity'],
  details: [
    {
      title: 'Why two resistors set the gain',
      body: [
        'In the inverting circuit, feedback holds the − input very close to 0 V. The op-amp’s input takes almost no current, so all the current that flows through the 10 kΩ input resistor has to flow on through RF.',
        'The same current through 10 kΩ and through 20 kΩ makes twice the voltage across the 20 kΩ resistor. That is where the gain of −2 comes from: twice the size, upside down.',
      ],
    },
  ],
  tour: [
    {
      id: 't_drawing',
      anchor: ['ew.14.drawing', 'ew.14.key'],
      says: 'The triangle is the op-amp (operational amplifier): two inputs, + and −, one output, and two supply rails, +5 V and −5 V (volts). RF is the feedback resistor from the output back to the − input.',
    },
    {
      id: 't_readouts',
      anchor: 'ew.14.readouts',
      says: 'The scope screen draws voltage over time: the input, a dashed trace for the output the gain asks for, and the output this model really gives. IN PK, ASKS PK and OUT PK show each peak (PK).',
    },
    {
      id: 't_circuit',
      anchor: ['ew.14.circuit', 'ew.14.rf'],
      says: 'CIRCUIT picks NON-INVERTING, INVERTING or SINGLE SUPPLY. RF picks 10, 20 or 30 kΩ (kilohms). Both change the circuit, so POWER must be off to change them.',
    },
    {
      id: 't_input',
      anchor: ['ew.14.input', 'ew.14.feedback', 'ew.14.power'],
      says: 'INPUT sets the signal generator to 500 mV (millivolts) or 3 V peak. FEEDBACK OPEN breaks the feedback path, as a fault would. POWER switches the supply and the generator.',
    },
  ],
  introduces: ['drawing', 'key', 'readouts', 'power', 'circuit', 'rf', 'input', 'feedback'],
  walkthrough: [
    {
      id: 'power_on',
      anchor: ['ew.14.power', 'ew.14.drawing', 'ew.14.readouts'],
      do: 'Tap POWER and pick ON.',
      notice:
        'The input is 500 mV peak and the output 1 V peak, rising and falling with the input. The output trace covers the dashed trace: the output gives everything the gain of 2 asks for.',
      why: 'Negative feedback (part of the output fed back to the − input) lets the resistors set the gain: 1 + RF ÷ 10 kΩ = 1 + 10 kΩ ÷ 10 kΩ = 2.',
      target: { control: 'power', value: 'on' },
    },
    {
      id: 'power_off',
      anchor: ['ew.14.power', 'ew.14.drawing', 'ew.14.readouts'],
      do: 'Tap POWER and pick OFF.',
      notice: 'All three traces lie flat at 0 V. With the supply off, CIRCUIT and RF can be changed.',
      why: 'Changing a circuit while it is powered can damage parts and gives readings that mean nothing. The supply goes off before every circuit change.',
      target: { control: 'power', value: 'off' },
    },
    {
      id: 'circuit_inverting',
      anchor: ['ew.14.circuit', 'ew.14.drawing'],
      do: 'Tap CIRCUIT and pick INVERTING.',
      notice:
        'The input now goes through the 10 kΩ resistor into the − input, and the + input sits on the reference point (0 V). RF still runs from the output back to the − input.',
      why: 'In the inverting circuit the gain is −(RF ÷ 10 kΩ). The minus sign means the output is upside down compared with the input.',
      target: { control: 'circuit', value: 'inverting' },
    },
    {
      id: 'rf_20k',
      anchor: ['ew.14.rf', 'ew.14.drawing'],
      do: 'Tap RF and pick 20 kΩ.',
      notice: 'RF in the drawing now reads 20 kΩ. The resistors now set a gain of −(20 kΩ ÷ 10 kΩ) = −2.',
      why: 'The size of the gain follows RF: in the inverting circuit, RF 10 kΩ gives −1, RF 20 kΩ gives −2 and RF 30 kΩ gives −3.',
      target: { control: 'rf', value: '20k' },
    },
    {
      id: 'power_on_inverting',
      anchor: ['ew.14.power', 'ew.14.drawing', 'ew.14.readouts'],
      do: 'Tap POWER and pick ON.',
      notice:
        'The input is 500 mV peak and the output 1 V peak, upside down: when the input rises, the output falls. NON-INVERTING with RF 10 kΩ gives the same size the right way up.',
      why: 'With feedback working, the op-amp holds its two inputs at almost the same voltage. The + input sits at 0 V here, so the − input stays very close to 0 V too.',
      target: { control: 'power', value: 'on' },
    },
    {
      id: 'input_3v',
      anchor: ['ew.14.input', 'ew.14.drawing', 'ew.14.readouts'],
      do: 'Tap INPUT and pick 3 V.',
      notice:
        'The dashed trace shows the 6 V peak the gain asks for, but the output runs flat at +4 V and −4 V, the limits in this model. The flat tops and bottoms are clipping.',
      why: 'INPUT is the signal generator’s knob, not part of the circuit, so it works with POWER on. No gain setting can push the output past its limits.',
      target: { control: 'input', value: '3_v' },
    },
    {
      id: 'feedback_open',
      anchor: ['ew.14.feedback', 'ew.14.readouts'],
      do: 'Tap FEEDBACK and pick OPEN.',
      notice:
        'The output no longer follows the input. It sits at +4 V or −4 V and flips to the other limit each time the input crosses 0 V.',
      why: 'Without feedback nothing holds the inputs together, and the op-amp’s own huge gain drives the output to a limit. The two inputs stay at almost the same voltage only while feedback works.',
      target: { control: 'feedback', value: 'open' },
    },
    {
      id: 'power_off_repair',
      anchor: ['ew.14.power', 'ew.14.readouts'],
      do: 'Tap POWER and pick OFF.',
      notice: 'All three traces lie flat at 0 V. With the supply off, FEEDBACK can be set back to CONNECTED, and CIRCUIT can be changed.',
      why: 'Reconnecting the feedback is a repair, and a repair is a circuit change, so it waits until the supply is off.',
      target: { control: 'power', value: 'off' },
    },
    {
      id: 'feedback_connected',
      anchor: ['ew.14.feedback', 'ew.14.drawing'],
      do: 'Tap FEEDBACK and pick CONNECTED.',
      notice: 'The feedback wire in the drawing is whole again: it runs from the output back through RF to the − input.',
      why: 'With the feedback path repaired, the two resistors set the gain again as soon as the power is back on.',
      target: { control: 'feedback', value: 'connected' },
    },
    {
      id: 'input_500',
      anchor: ['ew.14.input', 'ew.14.readouts'],
      do: 'Tap INPUT and pick 500 mV.',
      notice: 'IN PK still reads 0 V, because the generator gives no signal while POWER is OFF. The INPUT control shows the level the generator will give once the power is back on.',
      why: 'The next step picks SINGLE SUPPLY, which the bench refuses at INPUT 3 V: a 3 V peak signal riding on 2.5 V would swing past both ends of the 5 V supply.',
      target: { control: 'input', value: '500_mv' },
    },
    {
      id: 'circuit_single',
      anchor: ['ew.14.circuit', 'ew.14.drawing'],
      do: 'Tap CIRCUIT and pick SINGLE SUPPLY.',
      notice: 'The rails now read +5 V and 0 V. RB holds the + input at MID 2.5 V, halfway up the rail. C passes the signal in, and R1 runs from the − input to MID.',
      why: 'One rail gives no negative voltage, so the circuit makes its own 2.5 V point for the signal to swing around. MID is not ground (the 0 V rail) and not protective earth.',
      target: { control: 'circuit', value: 'single_supply' },
    },
    {
      id: 'power_on_single',
      anchor: ['ew.14.power', 'ew.14.readouts'],
      do: 'Tap POWER and pick ON.',
      notice: 'GAIN reads 3: with RF at 20 kΩ, this non-inverting circuit gives 1 + 20 kΩ ÷ 10 kΩ. The output swings from 1 V to 4 V, 1.5 V peak around MID 2.5 V, right up to the 1 V and 4 V limits.',
      why: 'Riding on 2.5 V, the signal swings both ways within one 5 V supply. Every voltage here is still measured from the 0 V rail, which is why MID reads 2.5 V.',
      target: { control: 'power', value: 'on' },
    },
  ],
  task: [
    {
      id: 'e14_t1',
      text: 'With CIRCUIT NON-INVERTING, RF 10 kΩ and INPUT 500 mV, set POWER to ON: the output is 1 V peak and rises and falls with the input, a gain of 2.',
      proof: ['e14_noninv_gain2'],
    },
    {
      id: 'e14_t2',
      text: 'With POWER OFF, set CIRCUIT to INVERTING and RF to 20 kΩ, then set POWER to ON with INPUT 500 mV: the output is 1 V peak, upside down, a gain of −2.',
      proof: ['e14_inv_gain2'],
    },
    {
      id: 'e14_t3',
      text: 'With POWER ON and FEEDBACK CONNECTED, set INPUT to 3 V in NON-INVERTING, or in INVERTING with RF 20 kΩ or 30 kΩ: the output runs flat at +4 V and −4 V.',
      proof: ['e14_clip'],
    },
    {
      id: 'e14_t4',
      text: 'With POWER ON, set FEEDBACK to OPEN: the output jumps between its two limits each time the input crosses 0 V, or 2.5 V in SINGLE SUPPLY.',
      proof: ['e14_feedback_open'],
    },
  ],
};
