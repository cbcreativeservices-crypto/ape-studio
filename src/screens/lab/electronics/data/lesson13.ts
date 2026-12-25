/**
 * Electronics Workbench Lab — Lesson 13, "Transistors: switch and amplifier"
 * (spec §9 Lesson 13; plan §4 row 13). Pure data, zero React. Builder DATAD.
 *
 * Bench: two separate low-voltage teaching circuits, picked by VIEW.
 *   AMPLIFIER: NPN common-emitter stage, 5 V supply, RC = 1 kΩ from the
 *     collector to +5 V, emitter on the reference point (circuit 0 V).
 *     The model takes the collector current Ic as GIVEN (CURRENT key); in a
 *     real circuit the base current sets it (said in `model` and the note).
 *       Vc = 5 V − Ic × 1 kΩ, clamped so Vc ≥ 0.2 V (saturation floor,
 *       "in this model"), i.e. Ic ≤ (5 − 0.2) / 1000 = 4.8 mA.
 *       0 mA → 5 V (cutoff) · 2.5 mA → 2.5 V (middle) · 4.8 mA → 0.2 V (saturation).
 *       Room at 2.5 V: 2.5 V up to 5 V, 2.3 V down to 0.2 V.
 *     SIGNAL adds a sine to the collector current: SMALL ±1 mA, LARGE ±2 mA,
 *       Ic(t) = clamp(Iset + Isig·sin, 0, 4.8 mA), Vc(t) = 5 − Ic(t)·1 kΩ.
 *       2.5 mA: SMALL 1.5 V…3.5 V, LARGE 0.5 V…4.5 V (no clipping).
 *       0 mA:   top flat at 5 V; bottom reaches 4 V (SMALL) / 3 V (LARGE).
 *       4.8 mA: bottom flat at 0.2 V; top reaches 1.2 V (SMALL) / 2.2 V (LARGE).
 *       The stage inverts (current up → collector voltage down).
 *   SWITCH: ideal N-channel MOSFET switch, source on the reference point,
 *     drain to an LED + its series resistor from +5 V. GATE (gate-to-source)
 *     0 V = off (LED dark), 5 V = fully on in this model (LED lit; the
 *     resistor sets the current). No LED current number is printed here.
 *
 * Controls (value ids as the page reports them):
 *   power  POWER   off | on
 *   view   VIEW    amplifier | switch          (a view; works with POWER on)
 *   current CURRENT 0_ma | 2_5_ma | 4_8_ma     (AMPLIFIER view; works with POWER on)
 *   signal SIGNAL  off | small | large         (AMPLIFIER view; generator, works with POWER on)
 *   gate   GATE    0_v | 5_v                   (SWITCH view; works with POWER on)
 *   Refused while POWER is ON: none (this lesson has no circuit change).
 *   CURRENT and SIGNAL are locked in the SWITCH view, GATE in the AMPLIFIER
 *   view, each with its reason (D75: never a silent control).
 *
 * START: power=off, view=amplifier, current=0_ma, signal=off, gate=0_v.
 *
 * TASK DONE WHEN (unit e13_bias), all of:
 *   • power=on, view=amplifier has been shown with current=0_ma, with
 *     current=2_5_ma and with current=4_8_ma (any signal);
 *   • power=on, view=amplifier, signal=large, current=2_5_ma has been shown;
 *   • power=on, view=amplifier, signal=small|large with current=0_ma or
 *     current=4_8_ma has been shown (one side flattens);
 *   • power=on, view=switch, gate=5_v has been shown.
 *
 * KEEP for power_on: view=amplifier, current=0_ma, signal=off
 * KEEP for set_saturation: power=on, view=amplifier, signal=off
 * KEEP for set_bias_middle: power=on, view=amplifier, signal=off
 * KEEP for signal_large: power=on, view=amplifier, current=2_5_ma
 * KEEP for poor_bias: power=on, view=amplifier, signal=large
 * KEEP for view_switch: gate=0_v
 * KEEP for gate_on: power=on, view=switch
 */
import type { ElectronicsLessonDef } from '../labTypes';

export const LESSON_13: ElectronicsLessonDef = {
  id: 'e13_transistors',
  num: 13,
  section: 'D',
  title: 'Transistors: switch and amplifier',
  purpose:
    'A transistor lets a small control signal set a much larger current. You’ll see how one transistor can work as a switch or as an amplifier, and why its resting point (its current with no signal) decides how much signal it can carry before the wave flattens.',
  points: [
    'A bipolar transistor (BJT) has three legs: the base, which controls it, and the collector and emitter, which carry the controlled current. A MOSFET (a transistor controlled by the voltage on its gate) has a gate, a drain and a source. Which leg is which changes from part to part, so it is read from the maker’s data sheet (the printed facts for that exact part), never guessed.',
    'NPN transistors and N-channel MOSFETs turn on when the base or gate is made more positive than the emitter or source. PNP and P-channel parts work with every polarity the other way around. On a circuit drawing, the arrow on an NPN emitter points out; on a PNP emitter it points in.',
    'Here the collector connects to a 5 V supply through a 1 kΩ resistor, so the collector voltage is 5 V minus the current × 1 kΩ. At 0 mA the collector sits at 5 V and the transistor is off, which is called cutoff (for a transistor the word means fully off; it is not a filter’s cutoff frequency). At 4.8 mA it sits at 200 mV and the transistor is fully on (saturation). In between is the active region, where it amplifies.',
    'The resting current with no signal is the bias point, also called the operating point. With a resting current of 2.5 mA, the collector sits at 2.5 V, with 2.5 V of room (headroom) up to 5 V and 2.3 V down to 200 mV, so a signal can swing both ways. If the collector rests near 5 V or near 200 mV, one side of the wave runs out of room and flattens first. That flattening is clipping, and it is heard as distortion (a harsher sound).',
    'A switch is fully off or fully on, never resting in between. A MOSFET switch is controlled by the voltage from its gate to its source. The threshold voltage on its data sheet is where it starts to let current through, not where it is fully on. The names cutoff, active region and saturation describe the BJT. A MOSFET’s regions are named differently: for a MOSFET, saturation is the region where it amplifies, and fully on is called the linear region.',
    'Vacuum tubes do these same jobs in some amplifiers. Vacuum Tube Fundamentals covers them.',
  ],
  figure: {
    caption:
      'AMPLIFIER view: an NPN transistor with its emitter on the reference point, its base wired to BASE DRIVE, and a 1 kΩ resistor from its collector up to a 5 V supply. Under it, a graph of the collector voltage and of the voltage lost across the resistor over time. SWITCH view: an N-channel MOSFET with its source on the reference point, and an LED with its resistor between the 5 V supply and the drain.',
    key: [
      'B, C, E: the BJT’s base, collector and emitter',
      'Arrow on the emitter: points out of an NPN transistor',
      'BASE DRIVE: where the base current, IB, comes in. On this bench CURRENT picks the collector current, and IB is shown as that current ÷ 100: an assumed current gain of 100 (the collector current is 100 times the base current)',
      'G, D, S: the MOSFET’s gate, drain and source',
      'RC: the 1 kΩ collector resistor',
      '+5 V: the supply rail',
      'REF: the circuit’s 0 V reference point, not protective earth',
      'LED: a light-emitting diode, lit while current flows through it',
      'R: the LED’s resistor, which sets the LED’s current',
      'Arrow on a wire: the way the current flows (in the AMPLIFIER view, with the collector current beside it)',
      'Glowing wire: current flows in it, for at least part of each cycle (at CURRENT 0 mA with a signal, only while the wave pushes the current above 0)',
      'VC trace: the collector voltage over time',
      'V RC trace: the voltage lost across RC, which is the collector current × 1 kΩ, so it rises while VC falls',
      'Dashed lines: the 5 V top and the 200 mV floor',
    ],
  },
  model:
    'MODEL: a teaching model of one NPN transistor. You pick its collector current directly (in a real circuit the current into the base sets it), and in this model the collector cannot go below 200 mV. IB, the base current, is shown as the collector current ÷ 100: this model assumes a current gain of 100 (the collector current is 100 times the base current); a real transistor’s gain varies from part to part and with temperature. The MOSFET is an ideal switch that is fully on with 5 V on its gate in this model.',
  interaction: {
    kind: 'simulator',
    unit: 'e13_bias',
    intro:
      'This bench holds two separate low-voltage circuits: a transistor amplifier stage and a MOSFET switch. Set the collector current and see where the collector sits, add a signal and see how much room it has, then switch an LED on with the MOSFET.',
    controls: [
      { id: 'power', label: 'POWER', range: 'OFF / ON', note: 'Turns the 5 V supply off and on.' },
      { id: 'view', label: 'VIEW', range: 'AMPLIFIER / SWITCH', note: 'Shows the transistor amplifier stage or the MOSFET switch.' },
      {
        id: 'current',
        label: 'CURRENT',
        range: '0 mA / 2.5 mA / 4.8 mA',
        note: 'Picks the collector current this model uses in the AMPLIFIER view; in a real circuit the current into the base sets it.',
      },
      {
        id: 'signal',
        label: 'SIGNAL',
        range: 'OFF / SMALL / LARGE',
        note: 'Adds a sine wave that swings the collector current 1 mA (SMALL) or 2 mA (LARGE) above and below the CURRENT setting, in the AMPLIFIER view.',
      },
      {
        id: 'gate',
        label: 'GATE',
        range: '0 V / 5 V',
        note: 'Sets the MOSFET’s gate voltage, measured from its gate to its source, in the SWITCH view.',
      },
    ],
    states: [
      {
        id: 'e13_off',
        label: 'Power off',
        caption: 'The 5 V supply is off: no current flows anywhere, and in the AMPLIFIER view the collector reads 0 V.',
      },
      {
        id: 'e13_cutoff',
        label: 'Cutoff, 0 mA',
        caption:
          'Collector current 0 mA. No current flows through the 1 kΩ resistor, so no voltage is lost across it, and the collector sits at the full 5 V. The transistor is off: cutoff.',
      },
      {
        id: 'e13_bias_middle',
        label: 'Bias point, 2.5 mA',
        caption:
          '2.5 mA × 1 kΩ = 2.5 V is lost across the resistor, so the collector sits at 5 V − 2.5 V = 2.5 V. From there it has 2.5 V of room up to 5 V and 2.3 V down to 200 mV: almost the same both ways.',
      },
      {
        id: 'e13_saturation',
        label: 'Saturation, 4.8 mA',
        caption:
          '4.8 mA × 1 kΩ = 4.8 V is lost across the resistor, leaving 5 V − 4.8 V = 200 mV at the collector. In this model the collector cannot go lower, so the transistor is fully on: saturation.',
      },
      {
        id: 'e13_small_middle',
        label: 'SMALL signal at 2.5 mA',
        caption:
          'The collector swings from 1.5 V to 3.5 V, 1 V above and below 2.5 V. Both halves of the wave keep their round shape, because the wave stays inside the room between 200 mV and 5 V.',
      },
      {
        id: 'e13_large_middle',
        label: 'LARGE signal at 2.5 mA',
        caption:
          'The collector swings from 500 mV to 4.5 V, 2 V above and below 2.5 V. The wave still fits between 200 mV and 5 V, so neither side flattens.',
      },
      {
        id: 'e13_clip_top',
        label: 'Signal at 0 mA: the top flattens',
        caption:
          'When the current rests at 0 mA, it cannot fall any lower, so for half of each cycle the collector stays at 5 V and the top of the wave is flat. The other half dips to 4 V with SIGNAL SMALL, or to 3 V with SIGNAL LARGE. The base current cannot fall below zero either, so IB PEAK shows only how far it rises.',
      },
      {
        id: 'e13_clip_bottom',
        label: 'Signal at 4.8 mA: the bottom flattens',
        caption:
          'With a resting current of 4.8 mA, the collector is already at its 200 mV floor, so for half of each cycle it cannot go lower and the bottom of the wave is flat. The other half rises to 1.2 V with SIGNAL SMALL, or to 2.2 V with SIGNAL LARGE.',
      },
      {
        id: 'e13_switch_off',
        label: 'MOSFET off, GATE 0 V',
        caption:
          'With 0 V from gate to source, the MOSFET lets no current through. No current flows through the LED, so the LED stays dark.',
      },
      {
        id: 'e13_switch_on',
        label: 'MOSFET on, GATE 5 V',
        caption:
          'With 5 V from gate to source, the MOSFET is fully on in this model and acts like a closed switch. Current flows from the 5 V supply through the resistor and the LED, and the LED lights. The resistor, not the MOSFET, sets how much current flows.',
      },
    ],
  },
  checks: [
    {
      id: 'e13_q1',
      prompt: 'You need to know which leg of a transistor is its base. Where do you find that out?',
      choices: [
        {
          id: 'a_middle',
          text: 'Every transistor has its base in the middle, so no checking is needed.',
          why: 'There is no universal leg order. Different parts, and even different cases of the same kind of part, put the base in different places.',
        },
        {
          id: 'b_datasheet',
          text: 'From the maker’s data sheet for that exact part.',
          why: 'Right. The data sheet shows which leg is which for that part and its case. The leg order is never guessed.',
        },
        {
          id: 'c_flat_side',
          text: 'From the flat side of the case, which always faces the emitter.',
          why: 'Case shapes do not follow one rule. The same case shape can hold parts with different leg orders, so only the data sheet settles it.',
        },
      ],
      correctId: 'b_datasheet',
    },
    {
      id: 'e13_q2',
      prompt:
        'The stage rests at 4.8 mA, so its collector sits at 200 mV, the floor in this model. A sine signal is added to the current. What happens to the wave at the collector?',
      choices: [
        {
          id: 'a_bottom_flat',
          text: 'The bottom of the wave flattens at 200 mV.',
          why: 'Right. The collector is already at its 200 mV floor, so the half of the wave that would take it lower has no room and runs flat.',
        },
        {
          id: 'b_top_flat',
          text: 'The top of the wave flattens at 5 V.',
          why: 'The collector reaches 5 V only when the current falls all the way to 0 mA. Resting at 200 mV, the collector has 4.8 V of room above it, so the top has room and the bottom has none.',
        },
        {
          id: 'c_no_change',
          text: 'Neither side flattens, as long as the signal is small.',
          why: 'Even a small signal needs room on both sides of the bias point. At 200 mV the collector has no room left below it.',
        },
      ],
      correctId: 'a_bottom_flat',
    },
    {
      id: 'e13_q3',
      prompt:
        'In the SWITCH view the MOSFET is either fully off or fully on. Why does an audio amplifier stage rest its transistor in the middle instead, with the collector at 2.5 V on this bench?',
      choices: [
        {
          id: 'a_less_power',
          text: 'Because resting in the middle uses the least current.',
          why: 'Resting at 2.5 mA uses more current than resting at 0 mA. The middle is chosen for room to swing, not to save current.',
        },
        {
          id: 'b_fully_on',
          text: 'Because the middle is where the transistor is fully on.',
          why: 'Fully on is saturation, with the collector at 200 mV. In the middle the transistor is only partly on, which is what lets it follow a signal.',
        },
        {
          id: 'c_room',
          text: 'So the collector can follow the signal up and down without reaching 5 V or 200 mV.',
          why: 'Right. A switch only needs fully off and fully on. An amplifier needs room on both sides of its resting point so neither half of the wave flattens.',
        },
      ],
      correctId: 'c_room',
    },
  ],
  checkUnit: 'e13_check',
  takeaway:
    'Where a transistor rests decides what it can do. Fully off and fully on make a switch; resting in the middle lets it follow a signal both ways, and resting near either end flattens one side of the wave first.',
  glossary: ['Bias', 'Operating point', 'Amplifier', 'Headroom', 'Distortion', 'Current'],
  details: [
    {
      title: 'Why the base current matters in a real circuit',
      body: [
        'In a real circuit, a small current into the base sets the collector current. The ratio between the two is the current gain. It changes from one transistor to the next, even between parts with the same name, and it also changes with temperature.',
        'So real amplifier stages add resistors that hold the bias point steady, so it does not depend on one transistor’s current gain. This bench leaves those resistors out and sets the collector current directly.',
      ],
    },
  ],
  tour: [
    {
      id: 't_drawing',
      anchor: 'ew.13.drawing',
      says: 'This is an NPN transistor stage. Its emitter sits on the reference point (the circuit’s 0 V, zero volts), and a 1 kΩ (kilohm) resistor, RC, runs from its collector up to a 5 V supply.',
    },
    {
      id: 't_key',
      anchor: 'ew.13.key',
      says: 'The key names the legs: base (B), collector (C) and emitter (E). The MOSFET in the SWITCH view (a transistor controlled by the voltage on its gate) has a gate (G), a drain (D) and a source (S).',
    },
    {
      id: 't_readouts',
      anchor: 'ew.13.readouts',
      says: 'IC is the collector current in mA (milliamps), IB the base current in µA (microamps), VC the collector voltage, and V RC the voltage lost across RC. The graph draws VC and V RC over time.',
    },
    {
      id: 't_bias',
      anchor: ['ew.13.current', 'ew.13.signal'],
      says: 'CURRENT picks the collector current directly; in a real circuit the current into the base, at BASE DRIVE, sets it. SIGNAL swings that current up and down around the CURRENT setting.',
    },
    {
      id: 't_switch',
      anchor: ['ew.13.view', 'ew.13.gate', 'ew.13.power'],
      says: 'VIEW switches to a MOSFET driving an LED (a light-emitting diode). GATE sets the MOSFET’s gate voltage. POWER turns the 5 V supply off and on.',
    },
  ],
  introduces: ['drawing', 'key', 'readouts', 'power', 'view', 'current', 'signal', 'gate'],
  walkthrough: [
    {
      id: 'power_on',
      anchor: ['ew.13.power', 'ew.13.drawing', 'ew.13.readouts'],
      do: 'Tap POWER and pick ON.',
      notice:
        'The collector reads 5 V with CURRENT at 0 mA. No current flows through the 1 kΩ resistor, so no voltage is lost across it. The transistor is off: this is called cutoff.',
      why: 'The collector voltage is 5 V minus the voltage lost across the resistor, and that loss is the current × 1 kΩ. With 0 mA flowing, nothing is lost.',
      target: { control: 'power', value: 'on' },
    },
    {
      id: 'set_saturation',
      anchor: ['ew.13.current', 'ew.13.drawing', 'ew.13.readouts'],
      do: 'Tap CURRENT and pick 4.8 mA.',
      notice:
        'The collector reads 200 mV (millivolts). 4.8 mA × 1 kΩ = 4.8 V is lost across the resistor, leaving 200 mV. The transistor is fully on: this is called saturation.',
      why: 'In this model the collector cannot go below 200 mV, so 4.8 mA is the most this circuit can pass. Fully on, the transistor acts like a closed switch, not an amplifier.',
      target: { control: 'current', value: '4_8_ma' },
    },
    {
      id: 'set_bias_middle',
      anchor: ['ew.13.current', 'ew.13.readouts'],
      do: 'Tap CURRENT and pick 2.5 mA.',
      notice:
        'The collector reads 2.5 V: 2.5 mA × 1 kΩ = 2.5 V lost, 2.5 V left. From there it has 2.5 V of room up to 5 V and 2.3 V down to 200 mV. IB, the base current, reads 25 µA.',
      why: 'This resting point is the bias point. Between cutoff and saturation, a small change in the base current makes a much larger change in the collector current: this middle region is where the transistor amplifies.',
      target: { control: 'current', value: '2_5_ma' },
    },
    {
      id: 'signal_small',
      anchor: ['ew.13.signal', 'ew.13.readouts'],
      do: 'Tap SIGNAL and pick SMALL.',
      notice:
        'IB SWING reads 10 µA: the base current moves only 10 µA above and below its resting value. Yet HIGH reads 3.5 V and LOW 1.5 V: the collector voltage swings 1 V each side of 2.5 V.',
      why: 'This is amplification: a 10 µA change in the base current makes a 1 mA change in the collector current, 100 times larger in this model, and RC turns that 1 mA change into the 1 V swing of the collector voltage.',
      target: { control: 'signal', value: 'small' },
    },
    {
      id: 'signal_large',
      anchor: ['ew.13.signal', 'ew.13.drawing'],
      do: 'Tap SIGNAL and pick LARGE.',
      notice:
        'The collector swings from 500 mV to 4.5 V, 2 V each side of 2.5 V. Both halves of the wave keep their round shape: the wave fits between 200 mV and 5 V.',
      why: 'This stage turns the signal upside down: when the current rises, more voltage is lost across the resistor, so the collector voltage falls. On the graph, V RC (the current × 1 kΩ) peaks just where VC dips.',
      target: { control: 'signal', value: 'large' },
    },
    {
      id: 'poor_bias',
      anchor: ['ew.13.current', 'ew.13.drawing'],
      do: 'Tap CURRENT and pick 4.8 mA.',
      notice:
        'The bottom of the wave is now flat at 200 mV, while the top still rises to 2.2 V. With the collector resting at 200 mV, the wave has no room below, so one side flattens first: clipping.',
      why: 'Clipping changes the shape of the wave, which adds frequencies that were not in the signal: you hear it as distortion. A bias point in the middle gives the most room before either side flattens.',
      target: { control: 'current', value: '4_8_ma' },
    },
    {
      id: 'view_switch',
      anchor: ['ew.13.view', 'ew.13.drawing'],
      do: 'Tap VIEW and pick SWITCH.',
      notice:
        'The drawing shows a MOSFET with its source on the reference point, and an LED with its resistor between the 5 V supply and the drain. With GATE at 0 V the LED is dark.',
      why: 'A MOSFET is controlled by the voltage from its gate to its source. With 0 V there it lets no current through, so the LED gets none.',
      target: { control: 'view', value: 'switch' },
    },
    {
      id: 'gate_on',
      anchor: ['ew.13.gate', 'ew.13.drawing'],
      do: 'Tap GATE and pick 5 V.',
      notice:
        'The LED lights. The MOSFET is fully on and acts like a closed switch: current flows from the 5 V supply through the resistor and the LED. The resistor sets how much.',
      why: 'A data sheet’s threshold voltage is where a MOSFET only starts to let current through. Turning it fully on takes more gate voltage, also given on the data sheet. In this model, 5 V turns it fully on.',
      target: { control: 'gate', value: '5_v' },
    },
  ],
  task: [
    {
      id: 'e13_t1',
      text: 'With POWER ON, VIEW AMPLIFIER and SIGNAL OFF, set CURRENT to 0 mA, 2.5 mA and 4.8 mA, and read the collector at each: 5 V, 2.5 V and 200 mV.',
      proof: ['e13_cutoff', 'e13_bias_middle', 'e13_saturation'],
    },
    {
      id: 'e13_t2',
      text: 'With CURRENT at 2.5 mA, set SIGNAL to LARGE: the collector swings from 500 mV to 4.5 V, and neither side of the wave flattens.',
      proof: ['e13_large_middle'],
    },
    {
      id: 'e13_t3',
      text: 'With SIGNAL at SMALL or LARGE, set CURRENT to 4.8 mA: the bottom of the wave runs flat at the 200 mV floor.',
      proof: ['e13_clip_bottom'],
    },
    {
      id: 'e13_t4',
      text: 'With POWER ON, set VIEW to SWITCH and GATE to 5 V: the MOSFET turns fully on and the LED lights.',
      proof: ['e13_switch_on'],
    },
  ],
};
