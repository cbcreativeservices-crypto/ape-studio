/**
 * Electronics Workbench Lab, Lesson 4: "Series, parallel and voltage dividers"
 * (spec §6 Lesson 4; plan §4 row 4). Pure data, zero React.
 *
 * Circuit: a 10 V DC source and two 1 kΩ resistors. CIRCUIT picks the layout:
 *   SERIES   = the two resistors one after the other in one loop;
 *   PARALLEL = each resistor joined straight across the source;
 *   DIVIDER  = the SERIES pair with its midpoint brought out as OUT;
 *   POT      = the two resistors replaced by one 2 kΩ LINEAR potentiometer,
 *              ends across the source, wiper = OUT (POT % = share of the track
 *              between the wiper and the 0 V REF end).
 * LOAD 1 kΩ connects from OUT to 0 V REF (DIVIDER and POT only; LOCKED with
 * SERIES and PARALLEL, reason in the control note). 0 V REF = the source −.
 *
 * Engine numbers (ideal):
 *   SERIES (and DIVIDER, LOAD NONE): 10 V ÷ 2 kΩ = 5 mA through both; 5 V
 *     across each; midpoint / OUT 5 V; 5 V + 5 V = 10 V.
 *   PARALLEL: 1 kΩ ∥ 1 kΩ = 500 Ω; 20 mA from the source; 10 mA in each
 *     branch; 10 V across each.
 *   DIVIDER, LOAD 1 kΩ: lower leg 1 kΩ ∥ 1 kΩ = 500 Ω; OUT 3.333 V; source
 *     6.667 mA; 6.667 V across the upper resistor; at OUT 6.667 mA splits into
 *     3.333 mA (lower resistor) + 3.333 mA (load).
 *   POT, LOAD NONE: OUT = 10 V × POT %; source 5 mA at every wiper position.
 *     POT 50 % = 5 V; POT 25 % = 2.5 V.
 *   POT, LOAD 1 kΩ: POT 50 % = 3.333 V (same as the loaded DIVIDER);
 *     POT 25 % = 1.818 V (lower 500 Ω ∥ 1 kΩ = 333.3 Ω, upper 1.5 kΩ).
 *     Ends: POT 0 % = 0 V (5 mA); POT 100 % = 10 V (15 mA). All finite.
 *   POWER OFF: 0 V, 0 mA everywhere.
 *
 * Suggested readouts (bezel): source current, OUT (DIVIDER / POT) or the
 * midpoint (SERIES), the voltage across each resistor, the current in each
 * branch (PARALLEL), and the total resistance the source sees.
 * Current arrows (with values) only with POWER ON.
 *
 * CIRCUIT and LOAD are circuit changes: their keys are locked while POWER
 * is ON. POT works with POWER ON (a wiper move, like a volume knob).
 *
 * START: power=off, circuit=divider, load=none, pot=50.
 * TASK DONE WHEN all four have been on screen (any order):
 *   (a) power=on, circuit=divider, load=none (OUT 5 V, 5 mA);
 *   (b) power=on, circuit=divider, load=r_1k (OUT 3.333 V, 6.667 mA);
 *   (c) power=on, circuit=parallel (20 mA, 10 mA in each branch);
 *   (d) power=on, circuit=pot, load=none (OUT = POT's share of 10 V, 5 mA)
 *       (CG-1-023, ruled 2026-12-15; the lesson's done rule is unchanged:
 *       the hands-on task plus the three quick checks).
 * KEEP for power_on_divider: circuit=divider, load=none
 * KEEP for add_load: power=off, circuit=divider
 * KEEP for power_on_loaded: circuit=divider, load=r_1k
 * KEEP for power_on_parallel: circuit=parallel
 * KEEP for pick_parallel: power=off
 * KEEP for pick_pot: power=off (CIRCUIT is the target; settle04 leaves LOAD NONE after PARALLEL); REQUIRES pot=50 after the DO (R37)
 * KEEP for power_on_pot: circuit=pot, load=none, pot=50
 * KEEP for pot_25: circuit=pot, load=none, power=on
 */
import type { ElectronicsLessonDef } from '../labTypes';

export const LESSON_04: ElectronicsLessonDef = {
  id: 'e04_series_parallel',
  num: 4,
  section: 'A',
  title: 'Series, parallel and voltage dividers',
  purpose:
    'Most audio circuits are built from parts in series and parts in parallel. You’ll see how current splits at a junction, how voltage is shared around a loop, and why a voltage divider’s output sags when a load is connected.',
  points: [
    'In series, parts sit one after another on a single path, so the same current flows through each. Two 1 kΩ resistors in series on 10 V: 5 mA through both, and 5 V across each.',
    'In parallel, each part connects across the same two nodes, so each has the same voltage across it. Two 1 kΩ resistors in parallel act as 500 Ω: 20 mA from the 10 V source, 10 mA in each branch.',
    'Current into a junction equals the current out of it (Kirchhoff’s current law). The voltages across the parts around any loop through the source (their voltage drops) add up to the source voltage (Kirchhoff’s voltage law).',
    'A voltage divider is two resistors in series with an output, OUT, taken from the point between them. Two equal resistors give half the source: 5 V from 10 V, measured from the reference point 0 V REF, which is not necessarily earth ground.',
    'A load across the lower resistor joins it in parallel. A 1 kΩ load turns the lower 1 kΩ into 500 Ω: OUT falls from 5 V to 3.333 V, and the source current rises from 5 mA to 6.667 mA. Any current the load takes must also pass through the upper resistor, so OUT holds near 5 V only for a load that draws far less current than the 5 mA flowing through the two resistors.',
    'A potentiometer is a resistor with a sliding contact called the wiper. The wiper splits one resistive track into an upper part and a lower part, so a potentiometer is a divider you can adjust.',
  ],
  figure: {
    caption:
      'A 10 V source and two 1 kΩ resistors, drawn in the layout CIRCUIT picks: in series, in parallel, as a divider with its output OUT, or as a potentiometer. LOAD adds a 1 kΩ resistor from OUT to the reference point 0 V REF. With POWER ON, arrows show each current and its value.',
    key: [
      '+ and −: the source’s terminals, 10 V',
      'Zigzag: a 1 kΩ resistor',
      'Zigzag with an arrow pointing at it: the potentiometer; the arrow is the wiper',
      'OUT: the divider’s output',
      'LOAD: a 1 kΩ resistor connected from OUT to 0 V REF',
      'REF (0 V REF): the reference point every voltage is measured from',
      'Dot: a junction, where wires are joined',
      'Arrow beside a wire: conventional current, with its value',
      'Number on a wire, such as 5 V: the voltage at that point, measured from 0 V REF',
      'LOAD NONE beside OUT: a note of what OUT reads with no load, to compare',
    ],
  },
  model:
    'MODEL: ideal parts. The source holds exactly 10 V, the wires have no resistance, each resistor is exactly 1 kΩ, and the potentiometer is a 2 kΩ track that changes evenly along its length, so POT 50 % puts the wiper at the middle. A real circuit will read a little differently.',
  interaction: {
    kind: 'simulator',
    unit: 'e04_networks',
    intro:
      'A 10 V source feeds two 1 kΩ resistors. CIRCUIT and LOAD change how the parts are connected, so the bench accepts them only while POWER is OFF. POT moves a wiper and works with POWER ON, like a volume knob.',
    controls: [
      {
        id: 'circuit',
        label: 'CIRCUIT',
        range: 'SERIES / PARALLEL / DIVIDER / POT',
        note: 'Picks how the two 1 kΩ resistors are connected, or puts a 2 kΩ potentiometer in their place. Changing this setting changes the circuit, so POWER must be OFF.',
      },
      {
        id: 'load',
        label: 'LOAD',
        range: 'NONE / 1 kΩ',
        note: 'Connects a 1 kΩ load from OUT to 0 V REF. Works with DIVIDER and POT; locked with SERIES and PARALLEL, which have no OUT. Changing this setting changes the circuit, so POWER must be OFF.',
      },
      {
        id: 'pot',
        label: 'POT',
        range: '0 to 100 % in 5 % steps',
        note: 'Moves the potentiometer’s wiper: 0 % is the 0 V REF end, 100 % the 10 V end. Works with POWER ON. Locked unless CIRCUIT is POT.',
      },
      {
        id: 'power',
        label: 'POWER',
        range: 'OFF / ON',
        note: 'Turns the 10 V source off or on.',
      },
    ],
    states: [
      {
        id: 'e04_off',
        label: 'POWER OFF',
        caption: 'The source is off: 0 mA flows and every voltage reads 0 V.',
      },
      {
        id: 'e04_series',
        label: 'Series',
        caption:
          'One path, so 5 mA flows through both resistors (10 V ÷ 2 kΩ). Each resistor has 5 V across it, and the midpoint reads 5 V. Around the loop, 5 V + 5 V = 10 V, the source voltage.',
      },
      {
        id: 'e04_parallel',
        label: 'Parallel',
        caption:
          'Each resistor has the full 10 V across it, so each carries 10 mA. The source gives 20 mA, as if it fed one 500 Ω resistor. At each junction, 20 mA in equals 10 mA + 10 mA out.',
      },
      {
        id: 'e04_divider',
        label: 'Divider, LOAD NONE',
        caption:
          'The series pair with its midpoint brought out as OUT. 5 mA flows, and OUT reads 5 V: half of the 10 V source, measured from 0 V REF.',
      },
      {
        id: 'e04_divider_loaded',
        label: 'Divider, LOAD 1 kΩ',
        caption:
          'The load and the lower resistor in parallel make 500 Ω. OUT falls from 5 V to 3.333 V, and the source current rises from 5 mA to 6.667 mA. At OUT, 6.667 mA splits: 3.333 mA through the lower resistor and 3.333 mA through the load.',
      },
      {
        id: 'e04_pot',
        label: 'Potentiometer, LOAD NONE',
        caption:
          'With nothing connected, OUT is the same percentage of 10 V as the POT setting: 5 V at POT 50 %, 2.5 V at POT 25 %. The source gives 5 mA at every wiper position, through the whole 2 kΩ track.',
      },
      {
        id: 'e04_pot_loaded',
        label: 'Potentiometer, LOAD 1 kΩ',
        caption:
          'With the wiper anywhere between the two ends of the track, the load pulls OUT below its value with LOAD NONE: 3.333 V at POT 50 % in place of 5 V, and 1.818 V at POT 25 % in place of 2.5 V. A load changes how a potentiometer’s output follows the wiper. A real potentiometer is made to set a voltage, not to feed a load: with a load and the wiper near the 10 V end, a short piece of the track and the wiper carry most of the current, and can overheat or wear.',
      },
      {
        id: 'e04_load_locked',
        label: 'LOAD locked',
        caption: 'LOAD connects to OUT, and SERIES and PARALLEL have no OUT. Pick DIVIDER or POT with POWER OFF to use LOAD.',
      },
    ],
  },
  checks: [
    {
      id: 'e04_q1',
      prompt:
        'Two 1 kΩ resistors divide 10 V down to 5 V at OUT. Why can’t this divider power a device that needs 5 V?',
      choices: [
        {
          id: 'a_reads_5v',
          text: 'The divider can, as long as OUT reads 5 V before the device is connected.',
          why: 'OUT reads 5 V only with nothing connected. A 1 kΩ load already pulls OUT down to 3.333 V, and a device that draws more current pulls OUT lower still.',
        },
        {
          id: 'b_upper_drop',
          text: 'All of the device’s current flows through the upper resistor, so OUT falls.',
          why: 'Right. More current through the upper 1 kΩ means more voltage across the upper resistor, and less is left at OUT. A divider sets a voltage only for a very light load.',
        },
        {
          id: 'c_makes_ac',
          text: 'A divider turns DC into AC (alternating current), which the device cannot use.',
          why: 'Resistors pass DC as DC. The problem is the voltage lost across the upper resistor once current flows to the device.',
        },
      ],
      correctId: 'b_upper_drop',
    },
    {
      id: 'e04_q2',
      prompt:
        'Three wires meet at a junction dot. 20 mA flows in on the first wire, and 12 mA flows out on the second. What does the third wire carry?',
      choices: [
        {
          id: 'a_32',
          text: '32 mA out: the two currents add.',
          why: 'The current out cannot be more than the current in. 20 mA in must equal the total out: 12 mA + 8 mA.',
        },
        {
          id: 'b_same',
          text: '20 mA: every wire at a junction carries the same current.',
          why: 'The same current flows everywhere along one series path. At a junction the current splits, and the parts add up to what came in.',
        },
        {
          id: 'c_8',
          text: '8 mA out.',
          why: 'Right. Current into a junction equals current out of it: 20 mA in = 12 mA + 8 mA out.',
        },
      ],
      correctId: 'c_8',
    },
    {
      id: 'e04_q3',
      prompt:
        'In the loaded divider, the 10 V source drives the upper 1 kΩ resistor and a 500 Ω lower leg (the lower 1 kΩ with the 1 kΩ load). OUT reads 3.333 V. What voltage is across the upper resistor?',
      choices: [
        {
          id: 'a_6667',
          text: '6.667 V',
          why: 'Right. The drops around the loop through the source add up to the source voltage: 6.667 V + 3.333 V = 10 V. Ohm’s law agrees: 6.667 mA through 1 kΩ is 6.667 V.',
        },
        {
          id: 'b_5',
          text: '5 V, the same as in the divider with LOAD NONE',
          why: 'With LOAD NONE the drops are 5 V and 5 V. With the load, the lower leg is 500 Ω, so the split changes: 6.667 V above OUT and 3.333 V below.',
        },
        {
          id: 'c_10',
          text: '10 V, the full source voltage',
          why: 'The 10 V is shared around the loop. 3.333 V of the 10 V is across the lower leg, which leaves 6.667 V for the upper resistor.',
        },
      ],
      correctId: 'a_6667',
    },
  ],
  checkUnit: 'e04_check',
  takeaway:
    'Parts in series share one current, parts in parallel share one voltage, and a divider’s output holds its value only while nothing draws current from it.',
  glossary: ['Series circuit', 'Parallel circuit', 'Voltage divider', 'Resistance', 'Current', 'Voltage', "Ohm's Law"],
  details: [
    {
      title: 'Seen from OUT: a source with a resistor inside (optional)',
      body: [
        'Seen from OUT, the unloaded divider behaves like a 5 V source with a 500 Ω resistor in series with it. The 500 Ω is the two 1 kΩ resistors in parallel, as seen from OUT. This picture is called the Thevenin equivalent.',
        'Connect a 1 kΩ load to that 5 V source with its 500 Ω inside: 5 V × 1 kΩ ÷ (500 Ω + 1 kΩ) = 3.333 V, the same OUT as the full circuit gives. The 500 Ω inside is why the output sags under a load.',
      ],
    },
  ],
  tour: [
    {
      id: 't_drawing',
      anchor: 'ew.04.drawing',
      says: 'The drawing shows a 10 V (volts) source and two 1 kΩ (1 kilohm) resistors. With POWER ON, arrows show each current and its value.',
    },
    {
      id: 't_key',
      anchor: 'ew.04.key',
      says: 'The key names the resistor and potentiometer symbols, OUT, LOAD, the reference point 0 V REF, the junction dot, the current arrows, the voltage on a wire and the LOAD NONE note.',
    },
    {
      id: 't_circuit_load',
      anchor: ['ew.04.circuit', 'ew.04.load'],
      says: 'CIRCUIT picks series, parallel, divider or potentiometer. LOAD connects a 1 kΩ load to OUT. Both change the circuit, so the bench accepts them only while POWER is OFF.',
    },
    {
      id: 't_pot',
      anchor: 'ew.04.circuit',
      says: 'Pick POT under CIRCUIT to swap the two resistors for one potentiometer. Then the POT slider moves its wiper from the 0 V REF end at 0 % to the 10 V end at 100 %, even with POWER ON.',
    },
    {
      id: 't_readouts',
      anchor: 'ew.04.readouts',
      says: 'The readouts show the source current, OUT, the voltage across each resistor and the current in each branch.',
    },
  ],
  introduces: ['drawing', 'key', 'circuit', 'load', 'pot', 'power', 'readouts'],
  walkthrough: [
    {
      id: 'power_on_divider',
      anchor: ['ew.04.power', 'ew.04.readouts'],
      do: 'Tap POWER and pick ON.',
      notice:
        '5 mA (milliamps) flows through both 1 kΩ resistors, so each has 5 V across it. OUT, the point between them, reads 5 V, and 5 V + 5 V = 10 V.',
      why: 'In series there is one path, so the same current flows through each part. The voltage drops around the loop add up to the source voltage.',
      target: { control: 'power', value: 'on' },
    },
    {
      id: 'power_off_1',
      anchor: ['ew.04.power', 'ew.04.readouts'],
      do: 'Tap POWER and pick OFF.',
      notice: 'Every readout drops to 0 mA and 0 V. CIRCUIT and LOAD now accept changes.',
      why: 'Connecting a load changes the circuit. Parts and wires go in and out only with the supply off.',
      target: { control: 'power', value: 'off' },
    },
    {
      id: 'add_load',
      anchor: ['ew.04.load', 'ew.04.drawing'],
      do: 'Tap LOAD and pick 1 kΩ.',
      notice: 'A third 1 kΩ resistor, the load, now connects from OUT to 0 V REF, across the lower resistor.',
      why: 'Predict before you power on: the load and the lower resistor in parallel make 500 Ω (ohms), so OUT will fall below 5 V.',
      target: { control: 'load', value: 'r_1k' },
    },
    {
      id: 'power_on_loaded',
      anchor: ['ew.04.power', 'ew.04.readouts'],
      do: 'Tap POWER and pick ON.',
      notice:
        'OUT reads 3.333 V, down from 5 V with LOAD NONE. The source gives 6.667 mA, up from 5 mA with LOAD NONE.',
      why: 'With 1 kΩ above OUT and 500 Ω below, OUT gets one third of 10 V. At OUT, 6.667 mA splits into 3.333 mA through the lower resistor and 3.333 mA through the load.',
      target: { control: 'power', value: 'on' },
    },
    {
      id: 'power_off_2',
      anchor: ['ew.04.power', 'ew.04.readouts'],
      do: 'Tap POWER and pick OFF.',
      notice: 'Every readout drops to 0 mA and 0 V. CIRCUIT and LOAD now accept changes.',
      why: 'Changing from a divider to a parallel pair changes the circuit, so the supply goes off first.',
      target: { control: 'power', value: 'off' },
    },
    {
      id: 'pick_parallel',
      anchor: ['ew.04.circuit', 'ew.04.drawing'],
      do: 'Tap CIRCUIT and pick PARALLEL.',
      notice:
        'The two 1 kΩ resistors now sit side by side, each joined straight across the 10 V source. LOAD is locked, because a parallel pair has no OUT.',
      why: 'Parts in parallel connect across the same two nodes, so each one has the same voltage across it.',
      target: { control: 'circuit', value: 'parallel' },
    },
    {
      id: 'power_on_parallel',
      anchor: ['ew.04.power', 'ew.04.readouts'],
      do: 'Tap POWER and pick ON.',
      notice: 'The source gives 20 mA, and each resistor carries 10 mA. Together the pair acts as 500 Ω: 10 V ÷ 500 Ω = 20 mA.',
      why: 'Each resistor has the full 10 V across it, so each carries 10 mA. At each junction, the 20 mA of the source equals the 10 mA + 10 mA of the two branches.',
      target: { control: 'power', value: 'on' },
    },
    {
      id: 'power_off_3',
      anchor: ['ew.04.power', 'ew.04.readouts'],
      do: 'Tap POWER and pick OFF.',
      notice: 'Every readout drops to 0 mA and 0 V. CIRCUIT now accepts a change. LOAD stays locked, because a parallel pair has no OUT.',
      why: 'Swapping the two resistors for a potentiometer changes the circuit, so the supply goes off first.',
      target: { control: 'power', value: 'off' },
    },
    {
      id: 'pick_pot',
      anchor: ['ew.04.circuit', 'ew.04.drawing'],
      do: 'Tap CIRCUIT and pick POT.',
      notice: 'One potentiometer, a 2 kΩ track, now stands across the 10 V source, with its wiper at 50 %. The wiper is OUT. POT now accepts changes.',
      why: 'A potentiometer is one resistor track with a sliding contact, the wiper. The wiper splits the track into two parts, so the potentiometer works as a divider you can adjust.',
      target: { control: 'circuit', value: 'pot' },
    },
    {
      id: 'power_on_pot',
      anchor: ['ew.04.power', 'ew.04.readouts'],
      do: 'Tap POWER and pick ON.',
      notice: 'OUT reads 5 V and the source gives 5 mA. With the wiper at 50 %, half the track is below OUT, so OUT gets half of the 10 V.',
      why: 'With no load, the same current flows through the whole track. OUT is the voltage across the part of the track below the wiper, so at POT 50 %, OUT is 50 % of the 10 V.',
      target: { control: 'power', value: 'on' },
    },
    {
      id: 'pot_25',
      anchor: ['ew.04.pot', 'ew.04.readouts'],
      do: 'Drag the POT slider to 25 %.',
      notice: 'OUT falls to 2.5 V, a quarter of 10 V, and V UPPER reads 7.5 V. The source still gives 5 mA, because the whole 2 kΩ track stays across the source.',
      why: 'Moving the wiper changes only how the track is split: now 500 Ω is below OUT and 1.5 kΩ is above it. The whole track is still 2 kΩ, so the source current stays 5 mA, and 2.5 V + 7.5 V = 10 V.',
      target: { control: 'pot', value: '25' },
    },
  ],
  task: [
    {
      id: 'e04_t1',
      text: 'With CIRCUIT on DIVIDER and LOAD on NONE, turn POWER ON. OUT reads 5 V, and the source gives 5 mA.',
      proof: ['e04_divider'],
    },
    {
      id: 'e04_t2',
      text: 'With POWER OFF, set LOAD to 1 kΩ, then turn POWER ON. OUT falls to 3.333 V, and the source gives 6.667 mA.',
      proof: ['e04_divider_loaded'],
    },
    {
      id: 'e04_t3',
      text: 'With POWER OFF, set CIRCUIT to PARALLEL, then turn POWER ON. The source gives 20 mA, and each resistor carries 10 mA.',
      proof: ['e04_parallel'],
    },
    {
      id: 'e04_t4',
      text: 'With POWER OFF, set CIRCUIT to POT and LOAD to NONE, then turn POWER ON and move POT. OUT follows the wiper: OUT is the same percentage of 10 V as the POT setting.',
      proof: ['e04_pot'],
    },
  ],
};
