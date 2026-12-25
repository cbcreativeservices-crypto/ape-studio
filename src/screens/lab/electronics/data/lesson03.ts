/**
 * Electronics Workbench Lab, Lesson 3: "Ohm's law, power and ratings"
 * (spec §6 Lesson 3; plan §4 row 3). Pure data, zero React.
 *
 * Circuit: a 12 V bench supply (setpoint fixed at 12 V) driving ONE load
 * resistor. LOAD picks its value, PART its power rating, LIMIT the supply's
 * current limit.
 *
 * Engine numbers (ideal; I = V ÷ R, P = V × I):
 *   LOAD 1 kΩ, LIMIT OFF or 20 mA:  CV, 12 V, 12 mA, 144 mW
 *     (¼ W part: inside its 250 mW rating; 2 W part: inside).
 *   LOAD 100 Ω, LIMIT OFF:           CV, 12 V, 120 mA, 1.44 W
 *     (¼ W part: OVER RATING, 1.44 W is 5.76 times 250 mW;
 *      2 W part: inside, 72 % of 2 W, runs hot: data sheet decides).
 *   LOAD 100 Ω, LIMIT 20 mA:         CC, 2 V (20 mA × 100 Ω), 20 mA, 40 mW
 *     (inside either rating).
 *   POWER OFF: output off, 0 V, 0 mA, 0 W.
 * LIMIT OFF = the model applies no current limit. An OVER RATING result still
 * shows the ideal numbers, always WITH the OVER RATING words and the alert of
 * state e03_r100_quarter (spec §3: an overload never shows a silent reading).
 *
 * Suggested readouts (bezel): MODE (CV / CC / OFF), V (at the resistor),
 * I, P, RATING (INSIDE / OVER; the CIRCUIT view also sets OVER RATING beside a hot R1).
 * COLOR BANDS view: the LOAD resistor close up, each band labeled in WORDS:
 *   1 kΩ  = brown, black, red, gold   (1, 0, two zeros, ±5 %: 950 Ω to 1.05 kΩ)
 *   100 Ω = brown, black, brown, gold (1, 0, one zero,  ±5 %: 95 Ω to 105 Ω)
 *
 * LOAD and PART are circuit changes: their keys are locked while POWER is ON.
 * LIMIT and VIEW work with POWER ON (LIMIT is the supply's own knob).
 *
 * START: power=off, load=r_1k, part=quarter_w, limit=off, view=circuit.
 * TASK DONE WHEN all four have been on screen (any order):
 *   (a) view=bands with load=r_1k;
 *   (b) power=on, load=r_1k (CV, 12 mA, 144 mW);
 *   (c) power=on, load=r_100, part=quarter_w, limit=off (OVER RATING shown);
 *   (d) power=on, load=r_100, limit=ma_20 (CC, 2 V, 40 mW).
 * KEEP for view_bands: load=r_1k
 * KEEP for view_circuit: power=off, load=r_1k
 * KEEP for power_on_1k: load=r_1k, part=quarter_w
 * KEEP for load_100: power=off
 * KEEP for power_on_100: load=r_100, part=quarter_w, limit=off, view=circuit
 * KEEP for limit_20: load=r_100, power=on
 */
import type { ElectronicsLessonDef } from '../labTypes';

export const LESSON_03: ElectronicsLessonDef = {
  id: 'e03_ohm_ratings',
  num: 3,
  section: 'A',
  title: 'Ohm’s law, power and ratings',
  purpose:
    'Every resistor has a value and a power rating, and every bench supply has a current limit. You’ll see how Ohm’s law and the power formulas show whether a part stays inside its rating, and what a supply does when it reaches its limit.',
  points: [
    'Ohm’s law links voltage, current and resistance: current I = V ÷ R. 12 V across 1 kΩ drives 12 mA (milliamps, thousandths of an amp); 12 V across 100 Ω drives 120 mA.',
    'A resistor turns power into heat. P = V × I = I² × R = V² ÷ R, and all three give the same answer: 12 V × 12 mA = 144 mW (milliwatts).',
    'A power rating is the most heat a part is built to handle: a limit to stay under, not a goal to reach. A real part’s limit drops as the air around it gets hotter, and the part’s data sheet (the maker’s document of its ratings) says by how much. How much room to leave below the limit is different for each part.',
    'Tolerance is a different number: how far the real resistance may sit from the marked value. Color bands brown, black, red, gold mean 1 kΩ ±5 %, so a good part measures between 950 Ω and 1.05 kΩ (1050 Ω).',
    'A bench supply works in one of two modes. In CV (constant voltage) it holds its set voltage. If the load (the part the supply powers) tries to draw more current than the LIMIT, the supply changes to CC (constant current): it holds the current at the limit and lets its voltage fall.',
  ],
  figure: {
    caption:
      'A 12 V bench supply wired to one load resistor, with the supply’s CV and CC lights and its LIMIT knob. The resistor is labeled with its value and its power rating. The COLOR BANDS view shows the same resistor close up, with each band named in words.',
    key: [
      '+ and −: the supply’s output terminals',
      'Zigzag: the load resistor, labeled with its value and its power rating',
      'CV: constant voltage; the supply holds its set voltage',
      'CC: constant current; the supply holds the current at its LIMIT',
      'LIMIT: the most current the supply will deliver',
      'OVER RATING: the resistor is taking more power than its rating',
      'Arrow: conventional current, from + around the loop to −',
      'REF (0 V REF): the reference point every voltage is measured from',
      'Number on a wire, such as 12 V: the voltage at that point, measured from 0 V REF',
      'Bands 1 and 2: the first two digits of the value',
      'Band 3: the multiplier, how many zeros follow the two digits',
      'Band 4: the tolerance; gold means ±5 %',
    ],
  },
  model:
    'MODEL: ideal parts. The supply holds exactly 12 V until it reaches its LIMIT, the wires have no resistance, and the resistor keeps its marked value however hot it would get. A real circuit will read a little differently.',
  interaction: {
    kind: 'simulator',
    unit: 'e03_ratings',
    intro:
      'A 12 V bench supply drives one resistor. LOAD picks the resistor’s value and PART its power rating; LIMIT sets the supply’s current limit. LOAD and PART change the circuit, so the bench accepts them only while POWER is OFF. LIMIT is the supply’s own knob and works with POWER ON.',
    controls: [
      {
        id: 'load',
        label: 'LOAD',
        range: '100 Ω / 1 kΩ',
        note: 'The value of the load resistor. Changing this setting changes the circuit, so POWER must be OFF.',
      },
      {
        id: 'part',
        label: 'PART',
        range: '¼ W / 2 W',
        note: 'The resistor’s power rating: the most power the part is built to turn into heat. Changing this setting changes the circuit, so POWER must be OFF.',
      },
      {
        id: 'limit',
        label: 'LIMIT',
        range: 'OFF / 20 mA',
        note: 'The most current the supply will deliver. OFF stands for the knob turned fully up: a real supply always keeps some limit, usually far above the 120 mA the 100 Ω load can draw. With LIMIT at OFF, this bench applies no limit. Works with POWER ON, like the knob on a real supply.',
      },
      {
        id: 'view',
        label: 'VIEW',
        range: 'CIRCUIT / COLOR BANDS',
        note: 'CIRCUIT shows the wiring. COLOR BANDS shows the load resistor close up, with each band named in words.',
      },
      {
        id: 'power',
        label: 'POWER',
        range: 'OFF / ON',
        note: 'Turns the supply’s output off or on.',
      },
    ],
    states: [
      {
        id: 'e03_off',
        label: 'POWER OFF',
        caption: 'The supply’s output is off: 0 V, 0 mA and 0 W at the resistor.',
      },
      {
        id: 'e03_r1k_quarter',
        label: '1 kΩ on a ¼ W part',
        caption:
          'CV at 12 V. 12 mA flows (12 V ÷ 1 kΩ) and the resistor takes 144 mW (12 V × 12 mA): RATING reads INSIDE for a ¼ W (250 mW) part. A real part’s limit drops as the air around it gets hotter, so check the data sheet before you use a real part.',
      },
      {
        id: 'e03_r1k_two',
        label: '1 kΩ on a 2 W part',
        caption:
          'CV at 12 V, 12 mA and 144 mW: RATING reads INSIDE for a 2 W part. A rating is a limit, not an amount the part has to use: a 2 W part taking 144 mW has plenty of room to spare.',
      },
      {
        id: 'e03_r100_quarter',
        label: '100 Ω on a ¼ W part',
        caption:
          'CV at 12 V. 120 mA flows (12 V ÷ 100 Ω) and the resistor takes 1.44 W (12 V × 120 mA). RATING reads OVER: 1.44 W is almost six times the 250 mW a ¼ W part is rated for.',
        alert:
          'RATING reads OVER. A real ¼ W resistor taking 1.44 W would overheat and could burn out. The numbers shown are what the ideal model predicts, not what a damaged part would read.',
      },
      {
        id: 'e03_r100_two',
        label: '100 Ω on a 2 W part',
        caption:
          'CV at 12 V, 120 mA and 1.44 W: RATING reads INSIDE for a 2 W part, but the part runs hot. A real part’s limit drops as the air around it gets hotter, so its data sheet decides whether 1.44 W is acceptable where it is used.',
      },
      {
        id: 'e03_limit_r100',
        label: 'LIMIT 20 mA with 100 Ω',
        caption:
          'CC: the 100 Ω load would draw 120 mA at 12 V, so the supply holds the current at 20 mA. The output falls to 2 V (20 mA × 100 Ω), and the resistor takes 40 mW.',
      },
      {
        id: 'e03_limit_r1k',
        label: 'LIMIT 20 mA with 1 kΩ',
        caption:
          'CV at 12 V. The 1 kΩ load draws 12 mA, less than the 20 mA LIMIT, so the limit does not act: 12 mA and 144 mW, as with LIMIT OFF.',
      },
      {
        id: 'e03_bands_1k',
        label: 'Bands of the 1 kΩ part',
        caption:
          'Brown, black, red, gold: 1 and 0, then two zeros, so 1000 Ω (1 kΩ). Gold means ±5 %, so a good part measures between 950 Ω and 1.05 kΩ.',
      },
      {
        id: 'e03_bands_100',
        label: 'Bands of the 100 Ω part',
        caption:
          'Brown, black, brown, gold: 1 and 0, then one zero, so 100 Ω. Gold means ±5 %, so a good part measures between 95 Ω and 105 Ω.',
      },
    ],
  },
  checks: [
    {
      id: 'e03_q1',
      prompt:
        'A 12 V supply drives a 100 Ω resistor: 120 mA and 1.44 W. Is a resistor rated ¼ W (250 mW) acceptable here?',
      choices: [
        {
          id: 'a_no_over',
          text: 'No: 1.44 W is almost six times the 250 mW rating.',
          why: 'Right. A rating is a limit. A real ¼ W part at 1.44 W would overheat and could burn out. The part needs a power rating above 1.44 W, checked against its data sheet.',
        },
        {
          id: 'b_target',
          text: 'Yes: a rating is a target, so going over it a little is normal.',
          why: 'A rating is a limit to stay under, never a target. And 1.44 W is not a little over 250 mW: it is almost six times as much.',
        },
        {
          id: 'c_ac_only',
          text: 'Yes: the value is right, and power ratings matter only for AC (alternating current).',
          why: 'A resistor turns power into heat with DC just as with AC. At 12 V DC this resistor takes 1.44 W.',
        },
      ],
      correctId: 'a_no_over',
    },
    {
      id: 'e03_q2',
      prompt:
        'The supply is set to 12 V with LIMIT at 20 mA, and the 100 Ω load is connected. The display shows CC and 2 V. What happened?',
      choices: [
        {
          id: 'a_broken',
          text: 'The supply is faulty: a supply set to 12 V should show 12 V whatever load is connected.',
          why: 'Showing CC is the supply doing its job: the supply holds the current at the LIMIT, and the voltage falls to whatever that current needs.',
        },
        {
          id: 'b_limited',
          text: 'The supply reached its 20 mA LIMIT, and 20 mA through 100 Ω needs only 2 V.',
          why: 'Right. The load would draw 120 mA at 12 V, so in CC the supply holds the current at its limit: 20 mA × 100 Ω = 2 V, and the resistor takes 40 mW.',
        },
        {
          id: 'c_resistor_changed',
          text: 'The resistor’s value changed to 10 Ω and pulled the output down to 2 V.',
          why: 'The resistor is still 100 Ω. At 2 V, 100 Ω passes 20 mA, which is exactly the LIMIT. A 10 Ω load held at 20 mA would read only 0.2 V.',
        },
      ],
      correctId: 'b_limited',
    },
    {
      id: 'e03_q3',
      prompt:
        'A resistor’s bands read brown, black, red, gold. Out of the circuit, it measures 1.02 kΩ (1020 Ω). What does that tell you?',
      choices: [
        {
          id: 'a_exact',
          text: 'The part is faulty: a 1 kΩ part must measure exactly 1 kΩ.',
          why: 'Real parts are made to a tolerance. Gold means ±5 %, so anything from 950 Ω to 1.05 kΩ is a good 1 kΩ part.',
        },
        {
          id: 'b_five_watt',
          text: 'The gold band means the part can take up to 5 W of power.',
          why: 'The fourth band gives the tolerance, not the power rating. A resistor’s power rating comes from its data sheet and its size.',
        },
        {
          id: 'c_in_tolerance',
          text: 'The part is good: 1.02 kΩ is inside 1 kΩ ±5 %.',
          why: 'Right. Brown, black, red, gold is 1 kΩ ±5 %, which runs from 950 Ω to 1.05 kΩ, and 1.02 kΩ sits inside that range. Tolerance tells you nothing about the power rating.',
        },
      ],
      correctId: 'c_in_tolerance',
    },
  ],
  checkUnit: 'e03_check',
  takeaway:
    'Work out the current and the power before you power on, and keep every part inside its rating. A rating is a limit to stay under, never a target.',
  glossary: ["Ohm's Law", 'Power', 'Resistance', 'Current', 'Voltage', 'RMS', 'Short circuit'],
  details: [
    {
      title: 'Instantaneous, average and RMS',
      body: [
        'With steady DC (direct current), the voltage and current stay the same from moment to moment, so the power does too. With an audio signal the voltage changes all the time, and so does the instantaneous power, the power at one moment.',
        'What heats a resistor is the average power over time. RMS (root mean square) is a way of stating a changing voltage or current so that, in a resistor, V × I gives that average power, just as it does for DC.',
      ],
    },
    {
      title: 'A battery has no LIMIT knob',
      body: [
        'A bench supply’s LIMIT holds the current down when something goes wrong. A battery has no such limit: into a short circuit, even a small battery can deliver enough current to heat a wire.',
        'A battery’s capacity, often marked in milliamp-hours (mAh), says how long it can keep up a current. It does not say how much current the battery will push into a fault.',
      ],
    },
  ],
  tour: [
    {
      id: 't_drawing',
      anchor: 'ew.03.drawing',
      says: 'The drawing shows a 12 V (volts) bench supply wired to one resistor. The supply’s CV (constant voltage) and CC (constant current) lights show which mode it is working in.',
    },
    {
      id: 't_key',
      anchor: 'ew.03.key',
      says: 'The key names the supply terminals, the resistor and its rating label, CV and CC, the LIMIT, REF, the voltage on a wire, and what each of the four color bands means.',
    },
    {
      id: 't_load_part',
      anchor: ['ew.03.load', 'ew.03.part'],
      says: 'LOAD picks the resistor’s value: 100 Ω (ohms) or 1 kΩ (1 kilohm). PART picks its power rating: ¼ W or 2 W (watts). Both change the circuit, so the bench accepts them only while POWER is OFF.',
    },
    {
      id: 't_limit',
      anchor: 'ew.03.limit',
      says: 'LIMIT sets the most current the supply will deliver: OFF or 20 mA (milliamps). LIMIT works with POWER ON, like the knob on a real supply.',
    },
    {
      id: 't_readouts',
      anchor: 'ew.03.readouts',
      says: 'The readouts show the supply’s mode, the voltage at the resistor, the current, the power, and whether the resistor is inside or over its rating.',
    },
  ],
  introduces: ['drawing', 'key', 'load', 'part', 'limit', 'view', 'power', 'readouts'],
  walkthrough: [
    {
      id: 'view_bands',
      anchor: ['ew.03.view', 'ew.03.drawing'],
      do: 'Tap VIEW and pick COLOR BANDS.',
      notice:
        'The bands read brown, black, red, gold: 1 and 0, then two zeros, so 1 kΩ. Gold means ±5 %, so a good part measures 950 Ω to 1.05 kΩ.',
      why: 'Small round resistors like this one use color bands because printed numbers would be hard to read. Tolerance says how close the real part sits to its marked value, and nothing about power.',
      target: { control: 'view', value: 'bands' },
    },
    {
      id: 'view_circuit',
      anchor: ['ew.03.view', 'ew.03.drawing'],
      do: 'Tap VIEW and pick CIRCUIT.',
      notice: 'The drawing shows the circuit again: the supply wired to R1, a 1 kΩ resistor rated ¼ W. With POWER OFF, no current arrows are drawn.',
      why: 'The color bands tell the part’s value. The circuit view shows what the part does with power on: the current through it, its power and whether it stays inside its rating.',
      target: { control: 'view', value: 'circuit' },
    },
    {
      id: 'power_on_1k',
      anchor: ['ew.03.power', 'ew.03.readouts'],
      do: 'Tap POWER and pick ON.',
      notice:
        'The supply shows CV at 12 V. 12 mA flows, and the resistor takes 144 mW (milliwatts): inside the ¼ W (250 mW) rating of the part.',
      why: 'Current I = 12 V ÷ 1 kΩ = 12 mA, and power P = 12 V × 12 mA = 144 mW. A real part’s limit drops as the air around it gets hotter, so check the data sheet before you use a real part.',
      target: { control: 'power', value: 'on' },
    },
    {
      id: 'power_off_1',
      anchor: ['ew.03.power', 'ew.03.readouts'],
      do: 'Tap POWER and pick OFF.',
      notice: 'The supply’s output is off: 0 V and 0 mA. LOAD and PART now accept changes.',
      why: 'Changing the resistor changes the circuit. Parts go in and out only with the supply off.',
      target: { control: 'power', value: 'off' },
    },
    {
      id: 'load_100',
      anchor: ['ew.03.load', 'ew.03.drawing'],
      do: 'Tap LOAD and pick 100 Ω.',
      notice: 'The drawing now shows a 100 Ω resistor. With POWER OFF, the current reads 0 mA and the power 0 W.',
      why: 'Predict before you power on: one tenth of the resistance lets ten times the current flow. 12 V ÷ 100 Ω = 120 mA.',
      target: { control: 'load', value: 'r_100' },
    },
    {
      id: 'power_on_100',
      anchor: ['ew.03.power', 'ew.03.readouts'],
      do: 'Tap POWER and pick ON.',
      notice:
        '120 mA flows and the resistor takes 1.44 W. RATING reads OVER: 1.44 W is almost six times the 250 mW a ¼ W part is rated for. The drawing marks R1 hot, with OVER RATING beside it.',
      why: 'A real ¼ W part this far over its rating would overheat and could burn out. The bench shows the ideal numbers with RATING reading OVER beside them, so an overload is never hidden.',
      target: { control: 'power', value: 'on' },
    },
    {
      id: 'limit_20',
      anchor: ['ew.03.limit', 'ew.03.readouts'],
      do: 'Tap LIMIT and pick 20 mA.',
      notice: 'The supply shows CC (constant current) in place of CV: the supply holds 20 mA, so the output falls to 2 V and the resistor takes 40 mW.',
      why: 'The 100 Ω load would draw 120 mA at 12 V. The supply holds the current at the 20 mA LIMIT, and 20 mA through 100 Ω needs only 2 V (20 mA × 100 Ω).',
      target: { control: 'limit', value: 'ma_20' },
    },
  ],
  task: [
    {
      id: 'e03_t1',
      text: 'With LOAD on 1 kΩ, tap VIEW and pick COLOR BANDS. Read the bands brown, black, red, gold: 1 kΩ ±5 %, so a good part measures 950 Ω to 1.05 kΩ.',
      proof: ['e03_bands_1k'],
    },
    {
      id: 'e03_t2',
      text: 'With LOAD on 1 kΩ and PART on ¼ W, turn POWER ON. The supply shows CV at 12 V, 12 mA flows, and the resistor takes 144 mW, inside its rating.',
      proof: ['e03_r1k_quarter'],
    },
    {
      id: 'e03_t3',
      text: 'With POWER OFF, set LOAD to 100 Ω. Then, with PART on ¼ W and LIMIT on OFF, turn POWER ON: 120 mA flows, the resistor takes 1.44 W, and RATING reads OVER.',
      proof: ['e03_r100_quarter'],
    },
    {
      id: 'e03_t4',
      text: 'With the 100 Ω load and POWER ON, set LIMIT to 20 mA. The supply shows CC, the output falls to 2 V, and the resistor takes 40 mW.',
      proof: ['e03_limit_r100'],
    },
  ],
};
