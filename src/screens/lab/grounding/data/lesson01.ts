/**
 * Grounding & Electrical Fundamentals Lab — Lesson 1, "Electricity in
 * professional audio" (owner spec §4; plan §4 row 1). Pure data, zero React.
 *
 * Simulator: a VIRTUAL isolated battery + resistor only. VOLTS 1–12 V,
 * RESISTANCE 10–1000 Ω (log fader), SWITCH open/closed (tap key). The short
 * circuit is a separate warning animation with a current-limited source —
 * never R = 0 arithmetic. The AC vs DC trace is a separate view.
 * Acceptance numbers (spec §4): 6 V / 100 Ω = 0.06 A = 60 mA, 0.36 W;
 * 12 V / 100 Ω = 0.12 A, 1.44 W; open switch = zero load current. These are
 * virtual component numbers, never body current.
 */
import type { LessonDef } from '../labTypes';

export const LESSON_01: LessonDef = {
  id: 'l01_electricity',
  num: 1,
  title: 'Electricity in professional audio',
  purpose:
    'Every cable in an audio system carries electricity, from a tiny microphone signal to wall power. Four plain ideas — voltage, current, resistance and power — explain why some connections only carry sound and others can injure people.',
  points: [
    'Voltage is the push: the difference in electrical potential between two points, in volts (V). Current is the flow of charge that the push drives, in amperes (A).',
    'Resistance opposes current, in ohms (Ω). In a simple DC resistor model, current I = V ÷ R and power P = V × I. Impedance is the AC version: opposition that can change with frequency.',
    'AC reverses direction many times a second: 60 times (60 Hz) on US 120 V power, 50 times (50 Hz) on 230 V power in many other regions. DC keeps one polarity, though its level can vary. 50/60 Hz counts power cycles, not an audio sample rate.',
    'Current needs a closed path. An open switch stops the load current, but voltage can still be present on parts of the circuit. A short circuit is an unintended low-resistance path that can draw very large current.',
    'A person can become part of a current path. No single voltage is always harmless, and even a low-voltage source can cause burns or start a fire.',
  ],
  figure: {
    caption:
      'A virtual battery, a switch and a resistor in one loop, with arrows showing the direction of current and readouts for V, R, I and P. A separate panel compares a DC trace with an AC sine trace; the two panels are not connected.',
    key: [
      'Battery (virtual DC source)',
      '+ / − — battery terminals',
      'Switch (open / closed)',
      'Resistor (the load)',
      'Arrow — direction of current',
      'V — voltage (volts)',
      'I — current (amperes)',
      'R — resistance (ohms, Ω)',
      'P — power (watts)',
      'DC trace',
      'AC trace (a sine example)',
    ],
  },
  interaction: {
    kind: 'simulator',
    unit: 'l01_sim',
    intro:
      'This is a virtual, isolated battery and resistor: a model on the screen, not an experiment to copy. Change the voltage and the resistance, open and close the switch, and watch the current and power readouts. Every number here belongs to the virtual parts only. None of them describes current through a person.',
    controls: [
      { id: 'volts', label: 'VOLTS', range: '1–12 V', note: 'The virtual battery’s voltage.' },
      {
        id: 'resistance',
        label: 'RESISTANCE',
        range: '10–1000 Ω',
        note: 'Log fader: equal finger moves change the value by equal ratios.',
      },
      { id: 'switch', label: 'SWITCH', note: 'Tap key: OPEN or CLOSED.' },
      {
        id: 'view',
        label: 'VIEW',
        note: 'Tap key: CIRCUIT or AC / DC. The AC / DC traces are a separate picture, not part of the battery loop.',
      },
      {
        id: 'short',
        label: 'SHORT (DEMO)',
        note: 'Plays a warning animation with a current-limited virtual source. It never divides by zero ohms.',
      },
    ],
    states: [
      {
        id: 'open',
        label: 'Switch open',
        caption:
          'The loop is broken, so the load current is 0 A and the resistor uses 0 W. The battery still has its voltage across its terminals: open does not mean zero voltage everywhere.',
      },
      {
        id: 'closed',
        label: 'Switch closed',
        caption:
          'Current flows around the loop. The readouts show I = V ÷ R and P = V × I for the ideal resistor model.',
      },
      {
        id: 'ex_6v_100',
        label: '6 V across 100 Ω',
        caption:
          '6 V ÷ 100 Ω = 0.06 A (60 mA), and 6 V × 0.06 A = 0.36 W. Virtual component numbers only.',
      },
      {
        id: 'ex_12v_100',
        label: '12 V across 100 Ω',
        caption:
          '12 V ÷ 100 Ω = 0.12 A, and 12 V × 0.12 A = 1.44 W. Twice the voltage gave twice the current and four times the power.',
      },
      {
        id: 'more_r',
        label: '12 V across 1000 Ω',
        caption:
          'Same voltage, ten times the resistance: 12 V ÷ 1000 Ω = 0.012 A (12 mA) and 0.144 W. More resistance, less current.',
      },
      {
        id: 'short',
        label: 'Short circuit (warning)',
        caption:
          'A conceptual short: a path with almost no resistance bypasses the load. This virtual source is current-limited, so the display shows a warning instead of a number.',
        alert:
          'A short circuit can drive very large current, overheat wires and start a fire, even from a small battery. This is an animation only, never something to try.',
      },
      {
        id: 'trace_dc',
        label: 'DC trace',
        caption:
          'DC keeps one polarity. Its level can rise and fall, but it does not reverse direction.',
      },
      {
        id: 'trace_ac',
        label: 'AC trace',
        caption:
          'AC reverses direction periodically: 60 cycles a second (60 Hz) on US 120 V power, 50 Hz on 230 V power elsewhere. This example is a sine wave; not all AC is a sine wave.',
      },
    ],
  },
  checks: [
    {
      id: 'l01_q1',
      prompt: 'The battery stays at 12 V. You raise the resistance from 100 Ω to 1000 Ω. What happens to the current?',
      choices: [
        {
          id: 'a_higher',
          text: 'It rises, because more resistance makes the battery work harder.',
          why: 'Resistance opposes current. At the same voltage, more resistance lets less current flow.',
        },
        {
          id: 'b_lower',
          text: 'It falls, from 0.12 A to 0.012 A.',
          why: 'Right. At constant voltage, I = V ÷ R: ten times the resistance gives one tenth of the current.',
        },
        {
          id: 'c_same',
          text: 'It stays the same, because the battery sets the current.',
          why: 'The battery sets the voltage. The current depends on both the voltage and the resistance in the path.',
        },
      ],
      correctId: 'b_lower',
    },
    {
      id: 'l01_q2',
      prompt: 'The switch is open. Which statement is right?',
      choices: [
        {
          id: 'a_zero_v',
          text: 'Every point in the circuit is now at zero volts.',
          why: 'Opening the switch stops the load current, but the battery’s voltage is still there across its terminals and parts of the circuit.',
        },
        {
          id: 'b_no_current',
          text: 'No current flows through the load, but voltage can still be present.',
          why: 'Right. An open switch breaks the loop, so the load current stops. It does not remove the source’s voltage.',
        },
        {
          id: 'c_harmless',
          text: 'A low-voltage circuit like this one can never cause harm.',
          why: 'There is no universal harmless voltage. Even a small battery can overheat a wire or start a fire through a short.',
        },
      ],
      correctId: 'b_no_current',
    },
    {
      id: 'l01_q3',
      prompt: 'A microphone cable and a wall-power cord are both electrical cables. How do their jobs differ?',
      choices: [
        {
          id: 'a_same_job',
          text: 'They do the same job; the power cord is just a heavier version.',
          why: 'Their jobs are different. One carries information about sound; the other delivers the energy that runs equipment.',
        },
        {
          id: 'b_sound_waves',
          text: 'Only the power cord uses electricity; the mic cable carries sound waves.',
          why: 'A mic cable carries electricity too: a small voltage that copies the sound. Sound waves travel in the air, not in the cable.',
        },
        {
          id: 'c_roles',
          text: 'The mic cable carries a small electrical copy of the sound; the power cord delivers energy, with enough voltage and current to injure people.',
          why: 'Right. Signal and AC power have different roles, and they are never treated as interchangeable.',
        },
      ],
      correctId: 'c_roles',
    },
  ],
  checkUnit: 'l01_check',
  takeaway:
    'Electricity follows every conductive path available to it, including a person, and it can injure people. Signal and power do different jobs and are never treated as the same thing.',
  // Exact live glossary names only (Comp A check 2026-11-29 + cable lab list 2026-08-15).
  glossary: ['Voltage', 'Current', 'Resistance', 'Impedance', "Ohm's Law", 'Short circuit', 'Alternating current', 'Direct current'],
  details: [
    {
      title: 'Impedance, briefly',
      body: [
        'In AC circuits, the opposition to current can depend on frequency. Capacitors, coils and loudspeakers all behave this way. That combined, frequency-dependent opposition is called impedance, and it is measured in ohms like resistance.',
        'This lesson’s battery model uses plain resistance only. The I = V ÷ R shortcut does not describe every AC device; Lesson 3 returns to this for equipment power.',
      ],
    },
    {
      title: 'Why the short circuit is an animation',
      body: [
        'Dividing by zero ohms gives no real answer. In a real short, the current is limited by the wiring, the source and any protection device, and it can be very large.',
        'So the lab shows a warning instead of inventing a number.',
      ],
    },
    {
      title: 'Low voltage is not the same as harmless',
      body: [
        'How much current flows through a body depends on the voltage, the path, skin condition, moisture and time. That is why this lab never teaches a single voltage as a harmless threshold.',
        'Batteries and low-voltage supplies can also deliver enough current to heat a wire or a tool until it burns or starts a fire.',
      ],
    },
  ],
  tour: [
    {
      id: 't_circuit',
      anchor: 'ge.01.circuit',
      says: 'This is the virtual battery, switch and resistor in one loop. When current flows, arrows show its direction around the loop.',
    },
    {
      id: 't_key',
      anchor: 'ge.01.key',
      says: 'The key names every part of the drawing: the battery and its + and − terminals, the switch, the resistor, and V, I, R and P.',
    },
    {
      id: 't_faders',
      anchor: ['ge.01.volts', 'ge.01.resistance'],
      says: 'VOLTS sets the battery’s voltage. RESISTANCE sets the load, and it is a log fader: equal finger moves change the value by equal ratios.',
    },
    {
      id: 't_keys',
      anchor: ['ge.01.switch', 'ge.01.view', 'ge.01.short'],
      says: 'SWITCH opens or closes the loop. VIEW swaps to the AC / DC traces, a separate picture. SHORT (DEMO) plays a warning animation only.',
    },
    {
      id: 't_readouts',
      anchor: ['ge.01.readouts', 'ge.01.traces'],
      says: 'The readouts show V, I, R and P for the virtual parts only. None of them describes current through a person.',
    },
    {
      id: 't_checks',
      anchor: 'ge.01.checks',
      says: 'The quick checks come at the end of the page. Answer each one to finish the lesson.',
    },
  ],
  introduces: ['circuit', 'key', 'volts', 'resistance', 'switch', 'view', 'short', 'readouts', 'traces'],
  walkthrough: [
    {
      id: 'close_switch',
      anchor: ['ge.01.switch', 'ge.01.circuit', 'ge.01.readouts'],
      do: 'Tap SWITCH to CLOSED.',
      notice: 'The I readout shows a current, and arrows move around the loop.',
      why: 'Current only flows when the loop is complete.',
      target: { control: 'switch', value: 'closed' },
    },
    {
      id: 'set_100_ohms',
      anchor: ['ge.01.resistance', 'ge.01.readouts'],
      do: 'Set RESISTANCE to 100 Ω.',
      notice: 'The R readout shows 100 Ω.',
      why: 'Holding the resistance still lets you see what voltage alone does to current and power.',
      target: { control: 'resistance', value: '100' },
    },
    {
      id: 'set_6v',
      anchor: ['ge.01.volts', 'ge.01.readouts'],
      do: 'Set VOLTS to 6 V.',
      notice: 'I reads 0.06 A (60 mA) and P reads 0.36 W.',
      why: 'I = V ÷ R and P = V × I in the ideal resistor model.',
      target: { control: 'volts', value: '6' },
    },
    {
      id: 'set_12v',
      anchor: ['ge.01.volts', 'ge.01.readouts'],
      do: 'Now set VOLTS to 12 V.',
      notice: 'I doubles to 0.12 A, and P rises to 1.44 W, four times as much.',
      why: 'Power depends on voltage times current, and both doubled.',
      target: { control: 'volts', value: '12' },
    },
    {
      id: 'open_switch',
      anchor: ['ge.01.switch', 'ge.01.readouts'],
      do: 'Tap SWITCH to OPEN.',
      notice: 'I drops to 0 A, but V still shows the battery’s 12 V.',
      why: 'An open switch stops the load current; it does not remove the voltage.',
      target: { control: 'switch', value: 'open' },
    },
    {
      id: 'view_ac_dc',
      anchor: ['ge.01.view', 'ge.01.traces'],
      do: 'Tap VIEW to AC / DC.',
      notice: 'The DC trace stays on one side of zero; the AC trace crosses back and forth.',
      why: 'AC reverses direction periodically, 60 times a second on US power and 50 on 230 V power.',
      target: { control: 'view', value: 'ac_dc' },
    },
  ],
};
