/**
 * Electronics Workbench Lab, Lesson 9: "Capacitors and RC time constants"
 * (spec §8 Lesson 9; plan §4 row 9). Pure data, zero React.
 *
 * Bench, main view: a 5 V bench supply, a two-way switch (MODE), a 10 kΩ
 * resistor and a 10 µF polarized capacitor. A graph draws the capacitor's
 * voltage (VC) and the current (I) as two SEPARATE curves over 0 to 500 ms
 * (0 to 5 time constants); TIME moves a marker along both.
 *   MODE CHARGE: the switch joins the empty capacitor to the 5 V supply
 *     through 10 kΩ: VC = 5 (1 − e^(−t/τ)), I = (5 V ÷ 10 kΩ) e^(−t/τ).
 *     With POWER OFF the supply is off: VC 0 V, I 0 µA.
 *   MODE DISCHARGE: the switch joins the capacitor, charged to 5 V, across the
 *     10 kΩ resistor only (the supply is NOT in the loop, so POWER makes no
 *     difference: this is how the page shows that power-off does not empty a
 *     capacitor). VC = 5 e^(−t/τ), I = −(5 V ÷ 10 kΩ) e^(−t/τ) (negative:
 *     the opposite way to charging).
 *   τ = 10 kΩ × 10 µF = 100 ms (calculator rcTau).
 * Bench, small signal-path view (COUPLING CAP): an earlier stage's output, a
 *   1 kHz sine of 1 V peak riding on +2.5 V DC, feeds the next stage's 10 kΩ
 *   input through a 10 µF coupling capacitor. Needs POWER ON (the earlier
 *   stage runs from the bench supply). Readouts DC and SIGNAL (peak):
 *     GOOD: DC 0 V, SIGNAL 1 V (10 kΩ against |Xc| = 15.92 Ω at 1 kHz:
 *       0.9999987, prints "1 V"); OPEN: DC 0 V, SIGNAL 0 V;
 *     SHORT: DC 2.5 V, SIGNAL 1 V.
 *
 * Numbers (checked with engine/fmt.ts): τ 100 ms; charging VC 0 V / 3.161 V /
 * 4.966 V and I 500 µA / 183.9 µA / 3.369 µA at 0 / 100 / 500 ms; discharging
 * VC 5 V / 1.839 V / 33.69 mV and I −500 µA / −183.9 µA / −3.369 µA.
 * Full figures 3.1606 V, 4.9663 V, 1.8394 V appear once, in the details card.
 * At any other TIME the general state e09_charging or e09_discharging gives the
 * curve its words (FX3 2026-12-15, EX-C-009 / CG-2-023). The coupling path is
 * described only while its scope is drawn or while a coupling fault is in
 * (CG-2-022).
 *
 * Refusals: PART 16 V REVERSED and PART 4 V RIGHT WAY are ALWAYS refused (the
 * part is not fitted; the key shows the refused part and the readouts show no
 * reading until PART is back on 16 V RIGHT WAY; state e09_refused_reversed /
 * e09_refused_rating). Any PART change while POWER is ON is refused (the
 * lock gives the words of e09_refused_power_on). COUPLING CAP: picking OPEN or
 * SHORT puts a fault in and works at either POWER setting (as the shared FAULT
 * key); picking GOOD again is a repair and is refused while POWER is ON (the
 * lock gives the words of e09_refused_repair_on). The small scope of the
 * coupling path takes the graph's place once COUPLING CAP is used, until MODE,
 * TIME or PART is used (three panels do not fit a phone's glass).
 *
 * START: power=off, mode=charge, time=0, part=v16_right, coupling=good.
 *
 * TASK DONE WHEN all have been seen (any order):
 *   (a) power=on, mode=charge, time=100;  (b) power=on, mode=charge, time=500;
 *   (c) mode=discharge, time=100 with POWER OFF (the capacitor keeps its
 *       charge after power-off: e09_discharge_power_off, FX3 CG-2-024);
 *   (d) power=on with coupling=open or coupling=short;
 *   (e) one PART refusal shown (state e09_refused_reversed or e09_refused_rating).
 *
 * KEEP for part_reversed: power=off
 * KEEP for power_on: mode=charge, time=0, part=v16_right
 * KEEP for time_one_tau: part=v16_right, mode=charge, power=on
 * KEEP for time_five_tau: part=v16_right, mode=charge, power=on
 * KEEP for mode_discharge: time=500, part=v16_right
 * KEEP for discharge_one_tau: mode=discharge, part=v16_right
 * KEEP for coupling_short: part=v16_right, power=on
 * KEEP for power_off_discharge: part=v16_right, mode=discharge, time=100
 */
import type { ElectronicsLessonDef } from '../labTypes';

export const LESSON_09: ElectronicsLessonDef = {
  id: 'e09_capacitors',
  num: 9,
  section: 'C',
  title: 'Capacitors and RC time constants',
  purpose:
    'A capacitor stores electric charge. You’ll see why it fills and empties along a curve instead of a straight line, why it blocks steady direct current (DC) but passes a changing signal, and why it can keep its charge after the power is off.',
  points: [
    'A capacitor is two conductive plates kept apart by an insulator called the dielectric. A voltage across it stores charge, and with it energy: E = ½ × C × V². Capacitance (C) is measured in farads; audio circuits use microfarads (µF), nanofarads (nF) and picofarads (pF).',
    'Charged through a resistor, a capacitor fills along a curve. The time constant (τ, “tau”) is R × C: 10 kΩ × 10 µF = 100 ms (10,000 Ω × 0.00001 F = 0.1 s). In each time constant the voltage closes about 63 % of the gap still left between it and the supply voltage.',
    'Once charged, a capacitor blocks steady DC. A changing signal passes more easily as its frequency rises, because the capacitor’s reactance falls. Reactance is the opposition a capacitor or a coil gives to alternating current, and it changes with frequency; for a capacitor it is 1 ÷ (2π × frequency × C). Impedance, from Lesson 8, is the total: resistance and reactance together. A coupling capacitor joins one stage of a circuit to the next: it passes the audio and blocks the DC.',
    'A polarized capacitor has a + lead and a − lead and works only when it is connected the right way around. Every capacitor has a voltage rating: the most voltage it is built to hold. The circuit must keep the voltage across it below that rating.',
    'A capacitor can keep its charge after the power is turned off. In real equipment some capacitors hold enough energy to injure people, and dealing with them is a job for a qualified technician.',
  ],
  figure: {
    caption:
      'A 5 V bench supply, a two-way switch, a 10 kΩ resistor and a 10 µF polarized capacitor. Below it, a graph draws the capacitor’s voltage and the current as two separate curves from 0 to 500 ms, with a marker at the TIME picked. Once COUPLING CAP is used, a small scope takes the graph’s place until MODE, TIME or PART is used: CH1 and CH2 show the signal on each side of a coupling capacitor between two stages of a signal path.',
    key: [
      '+ / −: the supply’s terminals and the capacitor’s leads',
      'Two plates, one curved: the polarized capacitor; the curved plate is its − side',
      'Zigzag: the 10 kΩ resistor',
      'Switch contacts CHARGE and DISCHARGE: MODE closes one and opens the other',
      'VC: the voltage across the capacitor (solid curve, % of 5 V)',
      'I: the current through the resistor (dashed curve, % of 500 µA)',
      'Shaded band τ: the first time constant, 0 to 100 ms',
      'REF: the circuit’s reference point, 0 V',
      'Dashed leads: a PART the bench has not fitted',
      'CH1 on the small scope: the earlier stage’s output; its 0 V is the flag marked 1, on the center line',
      'CH2 on the small scope: the next stage’s input; its 0 V is the flag marked 2, 2.5 divisions below the center line',
      'Dot on the graph: the TIME picked, with VC and I beside it',
    ],
  },
  model:
    'MODEL: an ideal 10 µF capacitor with no leakage and no internal resistance, a 10 kΩ resistor, and a 5 V supply that switches on in an instant. DISCHARGE always starts from a full 5 V.',
  interaction: {
    kind: 'simulator',
    unit: 'e09_rc',
    intro:
      'This bench charges and empties a 10 µF capacitor through a 10 kΩ resistor. Move along the curves in time, compare charging with discharging, try to fit the wrong part, and watch what a failed coupling capacitor does to a signal path.',
    controls: [
      {
        id: 'power',
        label: 'POWER',
        range: 'OFF / ON',
        note: 'Turns on the 5 V bench supply that charges the capacitor and runs the signal-path view.',
      },
      {
        id: 'mode',
        label: 'MODE',
        range: 'CHARGE / DISCHARGE',
        note: 'Sets the switch: CHARGE joins the empty capacitor to the 5 V supply through the resistor; DISCHARGE joins the charged capacitor across the resistor only.',
      },
      {
        id: 'time',
        label: 'TIME',
        range: '0 to 500 ms in 10 ms steps (0 to 5 time constants), with stops at 100 ms and 500 ms',
        note: 'Moves the marker along both curves: the time since the switch moved.',
      },
      {
        id: 'part',
        label: 'PART',
        range: '16 V RIGHT WAY / 16 V REVERSED / 4 V RIGHT WAY',
        note: 'Which 10 µF capacitor to fit. The bench refuses a reversed part or a part rated below 5 V, and refuses any change while POWER is ON.',
      },
      {
        id: 'coupling',
        label: 'COUPLING CAP',
        range: 'GOOD / OPEN / SHORT',
        note: 'The condition of the coupling capacitor between two stages of a signal path. Using this control shows the small scope in the graph’s place. Going back to GOOD is a repair, so you can do it only with POWER OFF.',
      },
    ],
    states: [
      {
        id: 'e09_off',
        label: 'POWER OFF, charging',
        caption: 'The supply is off, so nothing charges the capacitor: it reads 0 V and no current flows.',
      },
      {
        id: 'e09_charge_start',
        label: 'Charging at 0 ms',
        caption:
          'The empty capacitor reads 0 V, so the whole 5 V sits across the 10 kΩ resistor and the current is at its largest: 500 µA.',
      },
      {
        id: 'e09_charge_one_tau',
        label: 'Charging after one time constant',
        caption:
          'At 100 ms, one time constant (10 kΩ × 10 µF), the capacitor reads 3.161 V and the current has fallen to 183.9 µA.',
      },
      {
        id: 'e09_charge_five_tau',
        label: 'Charging after five time constants',
        caption:
          'At 500 ms the capacitor reads 4.966 V: close to 5 V, but in this model it never reaches 5 V exactly. The current is down to 3.369 µA.',
      },
      {
        id: 'e09_charging',
        label: 'Charging',
        caption:
          'Charging: VC climbs toward 5 V while I falls toward zero, fast at first and then slower, because the capacitor’s own voltage pushes back. Each 100 ms, one time constant, closes nearly two thirds of the gap that is left.',
      },
      {
        id: 'e09_discharging',
        label: 'Discharging',
        caption:
          'Discharging: VC falls from 5 V toward 0 V, and I, flowing the opposite way to charging, shrinks with it, fast at first and then slower. Each 100 ms, one time constant, VC loses nearly two thirds of what is left.',
      },
      {
        id: 'e09_discharge_one_tau',
        label: 'Discharging after one time constant',
        caption:
          'Starting from 5 V, the capacitor falls to 1.839 V at 100 ms. The current reads −183.9 µA: the minus sign means it flows the opposite way to charging.',
      },
      {
        id: 'e09_discharge_five_tau',
        label: 'Discharging after five time constants',
        caption:
          'At 500 ms the capacitor still holds 33.69 mV. A capacitor empties only through a path, here the 10 kΩ resistor.',
      },
      {
        id: 'e09_discharge_power_off',
        label: 'Discharging with POWER OFF',
        caption:
          'In DISCHARGE the supply is not in the loop, so POWER OFF changes nothing: the capacitor still starts at 5 V. Turning the power off does not empty a capacitor.',
        alert:
          'In real equipment, charge stored in a capacitor can injure people after the power is off. Dealing with it is a job for a qualified technician.',
      },
      {
        id: 'e09_refused_reversed',
        label: '16 V REVERSED refused',
        caption:
          'The bench refuses to fit the capacitor backwards: its + lead would face the 0 V side. The readouts show no reading until PART is back on 16 V RIGHT WAY.',
        alert:
          'A polarized capacitor fitted backwards can heat up, swell and fail. It goes in with its + lead toward the higher voltage.',
      },
      {
        id: 'e09_refused_rating',
        label: '4 V RIGHT WAY refused',
        caption:
          'The bench refuses the 4 V part: this circuit puts up to 5 V across the capacitor, more than its 4 V rating. The readouts show no reading until PART is back on 16 V RIGHT WAY.',
        alert: 'A capacitor run above its voltage rating can fail. The part’s rating must be above the highest voltage it will see.',
      },
      {
        id: 'e09_refused_power_on',
        label: 'PART change with POWER ON',
        caption: 'The bench refuses: parts are changed only with POWER OFF. Tap POWER and pick OFF first.',
      },
      {
        id: 'e09_coupling_good',
        label: 'Coupling capacitor good',
        caption:
          'The next stage’s input sits at 0 V DC with the 1 V peak signal on it. At 1 kHz the 10 µF capacitor opposes the signal with only 15.92 Ω, tiny next to the 10 kΩ input, and it blocks the earlier stage’s 2.5 V DC.',
      },
      {
        id: 'e09_coupling_open',
        label: 'Coupling capacitor open',
        caption:
          'No signal reaches the next stage: its input reads 0 V DC and no signal. An open capacitor breaks the path.',
      },
      {
        id: 'e09_coupling_short',
        label: 'Coupling capacitor shorted',
        caption:
          'The next stage’s input sits at 2.5 V DC with the 1 V peak signal riding on it. A shorted capacitor lets the earlier stage’s DC through.',
      },
      {
        id: 'e09_refused_repair_on',
        label: 'COUPLING CAP repair with POWER ON',
        caption: 'The bench refuses: once a fault is in, COUPLING CAP changes only with POWER OFF. Tap POWER and pick OFF first.',
      },
    ],
  },
  checks: [
    {
      id: 'e09_q1',
      prompt:
        'A 10 kΩ resistor charges an empty 10 µF capacitor from a 5 V supply. What does the capacitor read after one time constant, 100 ms?',
      choices: [
        {
          id: 'a_full',
          text: '5 V: one time constant is the time it takes to charge.',
          why: 'After one time constant the capacitor has covered about 63 % of the way, 3.161 V. Even after five time constants it reads 4.966 V, still short of 5 V.',
        },
        {
          id: 'b_half',
          text: '2.5 V, half the supply.',
          why: 'The capacitor fills fastest at the start, so after one time constant it is well past half: 3.161 V, about 63 % of the way to 5 V.',
        },
        {
          id: 'c_63',
          text: '3.161 V, about 63 % of the way to 5 V.',
          why: 'Right. In each time constant the voltage closes about 63 % of the gap that is left: 5 V × 0.6321 = 3.161 V.',
        },
      ],
      correctId: 'c_63',
    },
    {
      id: 'e09_q2',
      prompt: 'A circuit puts 5 V across a polarized capacitor. The only part at hand has the right capacitance but a 4 V rating. What should you do?',
      choices: [
        {
          id: 'a_fit',
          text: 'Fit it: 1 V over a 4 V rating is a small difference the part can take.',
          why: 'A voltage rating is a limit, and 5 V is over it. A capacitor run above its voltage rating can fail. The part must be rated above the highest voltage it will see.',
        },
        {
          id: 'b_refuse',
          text: 'Do not fit it: the circuit’s 5 V is above the part’s 4 V rating.',
          why: 'Right. The voltage rating is the most the part is built to hold, and 5 V is more than 4 V. A part rated above 5 V is needed.',
        },
        {
          id: 'c_capacitance',
          text: 'Fit it: the right capacitance is what matters; the rating is only a guide.',
          why: 'Capacitance and voltage rating are two separate things, and both have to be right. The right capacitance does not make up for a rating below the circuit’s 5 V.',
        },
      ],
      correctId: 'b_refuse',
    },
    {
      id: 'e09_q3',
      prompt: 'A piece of audio equipment has just been switched off. What is true about its capacitors?',
      choices: [
        {
          id: 'a_may_hold',
          text: 'Some may still hold charge; dealing with that is a job for a qualified technician.',
          why: 'Right. A capacitor empties only through a path. Some capacitors in real equipment can hold enough energy to injure people after the power is off.',
        },
        {
          id: 'b_empty',
          text: 'They empty the moment the power goes off, because the supply stops pushing charge.',
          why: 'Turning the power off disconnects the supply but gives the stored charge no path. A capacitor can keep its charge for a long time.',
          dangerous: true,
        },
        {
          id: 'c_one_tau',
          text: 'They are empty one time constant after the power goes off, so a short wait is enough.',
          why: 'Even with a path to drain through, one time constant only lowers the voltage to about 37 % of where it started, and without a path the charge stays.',
          dangerous: true,
        },
      ],
      correctId: 'a_may_hold',
    },
  ],
  checkUnit: 'e09_check',
  takeaway:
    'Through a resistor, a capacitor charges and empties along a curve set by R × C. Once charged it blocks steady DC and passes a changing signal, and it can keep its charge after the power is off.',
  glossary: ['Capacitor', 'Time constant', 'Reactance', 'Direct current', 'Alternating current', 'Voltage'],
  details: [
    {
      title: 'The curves in full',
      body: [
        'Charging from 0 V: VC = 5 V × (1 − e^(−t ÷ τ)), where e is a fixed number, about 2.718. After one time constant that is 3.1606 V; after five, 4.9663 V.',
        'Discharging from 5 V: VC = 5 V × e^(−t ÷ τ). After one time constant that is 1.8394 V.',
        'The readouts round these to four figures.',
      ],
    },
    {
      title: 'Stored energy',
      body: [
        'Energy stored in a capacitor: E = ½ × C × V². At 5 V, the 10 µF capacitor holds ½ × 0.00001 F × 25 V² = 0.000125 joules, or 125 microjoules.',
        'Energy grows with the square of the voltage, so a large capacitor at a high voltage, as in some power supplies, can hold a dangerous amount.',
      ],
    },
    {
      title: 'Bypass and decoupling capacitors',
      body: [
        'A bypass or decoupling capacitor sits between a supply line and 0 V. It gives quick changes and noise on the supply an easy path to 0 V, while the steady supply voltage stays. Lesson 16 returns to this.',
      ],
    },
    {
      title: 'Leakage and ESR',
      body: [
        'A real capacitor lets a little current leak through its dielectric, and it has a small internal resistance called equivalent series resistance (ESR). Both tend to grow as a capacitor ages. This bench leaves them out.',
      ],
    },
  ],
  tour: [
    {
      id: 't_drawing',
      anchor: 'ew.09.drawing',
      says: 'A 5 V (five volts) supply, a two-way switch, a 10 kΩ (kilohm) resistor and a 10 µF (microfarad) capacitor (a part that stores charge). Below it, a graph draws voltage and current as two curves.',
    },
    {
      id: 't_key',
      anchor: 'ew.09.key',
      says: 'The key names every symbol: the + and − leads, the polarized capacitor’s curved − plate, the resistor, the switch, the two curves VC (capacitor voltage) and I (current), and τ, one time constant.',
    },
    {
      id: 't_readouts',
      anchor: 'ew.09.readouts',
      says: 'VC is the voltage across the capacitor. I is the current through the resistor. DC (direct current) shows the steady voltage at the next stage’s input; SIGNAL shows its wave’s peak (highest point).',
    },
    {
      id: 't_part',
      anchor: ['ew.09.part', 'ew.09.coupling'],
      says: 'PART picks which capacitor is fitted. COUPLING CAP makes the capacitor that joins two stages of a signal path GOOD, OPEN (broken inside) or SHORT (joined inside). It also shows the signal on a scope.',
    },
  ],
  introduces: ['drawing', 'key', 'readouts', 'power', 'mode', 'time', 'part', 'coupling'],
  walkthrough: [
    {
      id: 'part_reversed',
      anchor: ['ew.09.part', 'ew.09.drawing'],
      do: 'Tap PART and pick 16 V REVERSED.',
      notice: 'The bench refuses to fit it: the capacitor’s + lead would face the 0 V side. The readouts show no reading until PART is back on 16 V RIGHT WAY.',
      why: 'A polarized capacitor works only when it is connected the right way around. Fitted backwards, it can heat up, swell and fail.',
      target: { control: 'state', value: 'e09_refused_reversed' },
    },
    {
      id: 'power_on',
      anchor: ['ew.09.power', 'ew.09.readouts'],
      do: 'Tap POWER and pick ON.',
      notice: 'At TIME 0 ms (milliseconds) the empty capacitor reads 0 V and the current is at its largest: 500 µA (microamps), with the whole 5 V across the 10 kΩ resistor.',
      why: 'An empty capacitor has no voltage of its own to push back, so at first the full 5 V drives current through the resistor: 5 V ÷ 10 kΩ = 500 µA.',
      target: { control: 'power', value: 'on' },
    },
    {
      id: 'time_one_tau',
      anchor: ['ew.09.time', 'ew.09.drawing', 'ew.09.readouts'],
      do: 'Drag the TIME slider to 100 ms.',
      notice: 'At 100 ms the capacitor reads 3.161 V and the current has fallen to 183.9 µA. 100 ms is one time constant: 10 kΩ × 10 µF.',
      why: 'As the capacitor fills, its own voltage pushes back against the supply, so less voltage is left across the resistor and less current flows. One time constant covers about 63 % of the way to 5 V.',
      target: { control: 'time', value: '100' },
    },
    {
      id: 'time_five_tau',
      anchor: ['ew.09.time', 'ew.09.drawing', 'ew.09.readouts'],
      do: 'Drag the TIME slider to 500 ms.',
      notice: 'At 500 ms, five time constants, the capacitor reads 4.966 V and the current is down to 3.369 µA. The voltage creeps toward 5 V but never quite gets there.',
      why: 'Each time constant closes about 63 % of the gap that is left. After five, less than 1 % of the gap remains, so a circuit is usually treated as settled.',
      target: { control: 'time', value: '500' },
    },
    {
      id: 'mode_discharge',
      anchor: ['ew.09.mode', 'ew.09.drawing', 'ew.09.readouts'],
      do: 'Tap MODE and pick DISCHARGE.',
      notice: 'The switch now joins the charged capacitor across the 10 kΩ resistor only. The voltage curve starts again from 5 V; at TIME 500 ms only 33.69 mV (millivolts) is left.',
      why: 'With no supply in the loop, the capacitor’s own stored charge drives current through the resistor, the opposite way to charging, until it is empty.',
      target: { control: 'mode', value: 'discharge' },
    },
    {
      id: 'discharge_one_tau',
      anchor: ['ew.09.time', 'ew.09.readouts'],
      do: 'Drag the TIME slider back to 100 ms.',
      notice: 'At 100 ms the capacitor has fallen from 5 V to 1.839 V. The current reads −183.9 µA: the minus sign means it flows the opposite way to charging.',
      why: 'As the capacitor discharges, its voltage falls in each time constant by about 63 % of what is left. The stored charge leaves only through a path like this resistor.',
      target: { control: 'time', value: '100' },
    },
    {
      id: 'coupling_short',
      anchor: ['ew.09.coupling', 'ew.09.readouts'],
      do: 'Tap COUPLING CAP and pick SHORT.',
      notice: 'On the small scope, CH2, the next stage’s input, rides 2.5 divisions above its own 0 V flag (marked 2): 2.5 V DC with the 1 V peak signal on it. With COUPLING CAP GOOD, DC read 0 V.',
      why: 'A good coupling capacitor passes the changing signal and blocks the earlier stage’s steady DC. Shorted, it lets that DC through and moves the next stage away from the steady voltage it was designed to sit at.',
      target: { control: 'coupling', value: 'short' },
    },
    {
      id: 'power_off_discharge',
      anchor: ['ew.09.power', 'ew.09.readouts'],
      do: 'Tap POWER and pick OFF.',
      notice: 'VC still reads 1.839 V at 100 ms: in DISCHARGE the supply is not in the loop, so turning the power off does not empty the capacitor. The small scope goes flat: the signal path has no power.',
      why: 'A capacitor empties only through a path, here the 10 kΩ resistor. In real equipment, charge left in a capacitor after the power is off can injure people: dealing with it is a job for a qualified technician.',
      target: { control: 'power', value: 'off' },
    },
  ],
  task: [
    {
      id: 'e09_t1',
      text: 'Set POWER to ON with MODE CHARGE. Move TIME to 100 ms and to 500 ms: VC reads 3.161 V, then 4.966 V.',
      proof: ['e09_charge_one_tau', 'e09_charge_five_tau'],
    },
    {
      id: 'e09_t2',
      text: 'With POWER OFF, tap MODE and pick DISCHARGE, and move TIME to 100 ms: VC has fallen from 5 V to 1.839 V. Turning the power off did not empty the capacitor.',
      proof: ['e09_discharge_power_off', 'e09_discharge_one_tau'],
    },
    {
      id: 'e09_t3',
      text: 'With POWER ON, tap COUPLING CAP and pick SHORT: the next stage’s input moves to 2.5 V DC.',
      proof: ['e09_coupling_short'],
    },
    {
      id: 'e09_t4',
      text: 'With POWER OFF, tap PART and pick 16 V REVERSED, and read why the bench refuses it.',
      proof: ['e09_refused_reversed'],
    },
  ],
};
