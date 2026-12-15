/**
 * Electronics Workbench Lab, Lesson 2: "Read a schematic, build a circuit"
 * (spec §6 Lesson 2; plan §4 row 2; DECISIONS E8, E9). Pure data, zero React.
 *
 * Circuit: a 5 V DC source, a switch and a 1 kΩ resistor in one loop.
 * Nodes: A = source + terminal and the switch's upper lead; B = the switch's
 * lower lead and the resistor's upper lead; 0 V REF = the resistor's lower lead
 * and the source − terminal (the marked reference point, NOT connected to earth).
 * The schematic's 0 V REF mark joins the bottom wire at a junction dot.
 *
 * Engine numbers (ideal): closed, powered, CORRECT LOOP: 5 V ÷ 1 kΩ = 5 mA,
 * 5 V × 5 mA = 25 mW, 5 V across the resistor, 0 V across the switch.
 * Open switch, powered: 0 mA, 5 V across the open switch, 0 V across the
 * resistor (node B sits at 0 V through the resistor). Any wrong WIRING,
 * powered: 0 mA. POWER OFF: 0 mA everywhere.
 *
 * Suggested breadboard layout for the art (generic board: rows of five holes
 * each side of a center gap; a + rail and a − rail along the long edge, each
 * SPLIT in the middle on this modeled board). Source + and − enter the LEFT
 * halves of the rails. CORRECT LOOP: + rail (left) jumper to the switch's
 * left row; switch legs in two rows; resistor from the switch's right row
 * to its own right-hand row; return jumper from that row to the − rail (left).
 *   WRONG ROW   = resistor's left lead one row away from the switch's right row.
 *   BROKEN RAIL = return jumper lands on the RIGHT half of the − rail.
 *   NO RETURN   = the return jumper is missing.
 * Each wrong wiring has exactly one fault; everything else matches CORRECT LOOP.
 *
 * Suggested readouts (bezel): I (loop current), P (resistor power), V across
 * the resistor, V across the switch, and a LOOP line. The LOOP line reads with
 * POWER OFF or ON (it compares the board with the schematic). Priority: a
 * wiring fault first, then the open switch, then LOOP COMPLETE. Its words are
 * in the state captions below (e02_wrong_row, e02_broken_rail, e02_no_return,
 * e02_open_switch, e02_closed).
 * Current arrows (conventional current) are drawn ONLY when wiring is
 * correct_loop, switch is closed and power is on (spec: "only after solving").
 *
 * WIRING is a circuit change: its key is locked while POWER is ON (the page's
 * POWER lock). SWITCH and VIEW work with POWER ON.
 * BREADBOARD view with a wiring fault: the general state e02_fault_on_board comes
 * first (the board marks the open point in words; ruling 2026-12-14).
 *
 * START: view=schematic, wiring=wrong_row, switch=open, power=off.
 * TASK DONE WHEN: each of wiring=wrong_row, wiring=broken_rail and
 *   wiring=no_return has been on screen with view=breadboard, AND afterwards
 *   wiring=correct_loop, switch=closed, power=on has been reached (5 mA).
 * KEEP for view_board: wiring=wrong_row
 * KEEP for pick_broken_rail: view=breadboard
 * KEEP for pick_no_return: view=breadboard
 * KEEP for pick_correct: view=breadboard
 * KEEP for power_on_open: wiring=correct_loop, switch=open
 * KEEP for close_switch: wiring=correct_loop, power=on
 * KEEP for view_schematic: wiring=correct_loop, switch=closed, power=on
 */
import type { ElectronicsLessonDef } from '../labTypes';

export const LESSON_02: ElectronicsLessonDef = {
  id: 'e02_schematic',
  num: 2,
  section: 'A',
  title: 'Read a schematic, build a circuit',
  purpose:
    'A schematic is the map every technician works from. You’ll see how its nodes, wires and reference point match the holes and rails of a breadboard, and why current flows only around a complete loop.',
  points: [
    'A node is every point joined by wire. A long wire, a rail and a breadboard row can each be one node: electrically, every point on one node is at the same voltage.',
    'The reference point, marked 0 V REF, is the node every voltage on the page is measured from. Whoever draws the circuit chooses it, and it is not necessarily connected to earth.',
    'On a schematic, a dot where wires meet is a junction: the wires are joined. Two wires that cross with no dot are not joined.',
    'On a breadboard, the five holes of one row on one side of the center gap are joined inside the board: one node. The rails are long strips along the edge for the supply, and on some boards each rail is split in the middle.',
    'Voltage is read across two points; current flows through a part. Arrows on a drawing show conventional current: out of the source’s + terminal, around the loop and back into its − terminal.',
    'Current flows only around a complete loop. With the switch open, 0 mA flows, and the source’s full voltage appears across the gap in the switch.',
  ],
  figure: {
    caption:
      'One circuit in two views. The schematic shows a 5 V source, a switch and a 1 kΩ resistor in one loop, with nodes A and B and the reference point 0 V REF, which joins the bottom wire at a junction dot. The breadboard view shows the same parts built on a board. Current arrows appear only when the loop is complete, the switch is closed and POWER is ON.',
    key: [
      '+ and −: the source’s positive and negative terminals',
      'Circle with + and −: the 5 V DC source',
      'Zigzag: the 1 kΩ resistor',
      'Lever: the switch, drawn open or closed',
      'A, B: node names',
      '0 V REF: the reference point; every voltage is measured from it',
      'Dot: a junction, where wires are joined',
      'Arrow: conventional current, from + around the loop to −',
      'Row: five holes joined inside the board, one node',
      '+ rail and − rail: long strips along the board’s edge',
      'Gap in a rail: the rail is split there, and the two halves are not joined',
      'Dashed line: the return wire that is missing',
      'Red cross, or a break with red ticks: where the loop is open',
    ],
  },
  model:
    'MODEL: ideal parts. The source holds exactly 5 V, the wires and the closed switch have no resistance, the open switch passes no current, and the resistor is exactly 1 kΩ. A real circuit will read a little differently.',
  interaction: {
    kind: 'simulator',
    unit: 'e02_build',
    intro:
      'The schematic shows what connects to what; the breadboard shows one way to build it. The board starts with a wiring fault. Find each wiring fault on the breadboard, then power the correct loop. WIRING changes how the board is built, so the bench accepts a WIRING change only while POWER is OFF.',
    controls: [
      {
        id: 'view',
        label: 'VIEW',
        range: 'SCHEMATIC / BREADBOARD',
        note: 'Switches the drawing between the schematic and the breadboard. Both views show the same circuit.',
      },
      {
        id: 'wiring',
        label: 'WIRING',
        range: 'CORRECT LOOP / WRONG ROW / BROKEN RAIL / NO RETURN',
        note: 'Picks how the board is wired: the correct loop or one of three wiring faults. A circuit change, so POWER must be OFF.',
      },
      {
        id: 'switch',
        label: 'SWITCH',
        range: 'OPEN / CLOSED',
        note: 'Opens or closes the switch in the loop. Works with POWER ON, as a real switch does.',
      },
      {
        id: 'power',
        label: 'POWER',
        range: 'OFF / ON',
        note: 'Turns the 5 V source off or on.',
      },
    ],
    states: [
      {
        id: 'e02_fault_on_board',
        label: 'The fault on the board',
        caption:
          'The board marks where the loop is open: a red cross, with words that name the point. The LOOP line names the same point. Current cannot flow until that point is joined.',
      },
      {
        id: 'e02_wrong_row',
        label: 'Wrong row',
        caption:
          'LOOP OPEN: the resistor’s left lead is one row away from the switch’s right lead. Separate rows are separate nodes, so nothing joins the switch to the resistor.',
      },
      {
        id: 'e02_broken_rail',
        label: 'Broken rail',
        caption:
          'LOOP OPEN: the return wire lands on the right half of the − rail, and the source connects to the left half. The rail is split in the middle, so the two halves are not joined.',
      },
      {
        id: 'e02_no_return',
        label: 'No return',
        caption:
          'LOOP OPEN: no wire joins the resistor’s right-hand row to the − rail, so current has no path back to the source.',
      },
      {
        id: 'e02_fault_powered',
        label: 'Wiring fault, POWER ON',
        caption:
          '0 mA flows: the loop is open at the point the LOOP line names. No arrows are drawn, because current needs a complete loop.',
      },
      {
        id: 'e02_ready',
        label: 'Correct loop, POWER OFF',
        caption:
          'Every join matches the schematic. With POWER OFF, 0 mA flows and no arrows are drawn.',
      },
      {
        id: 'e02_open_switch',
        label: 'Switch open, POWER ON',
        caption:
          'LOOP OPEN: at the switch. 0 mA flows. The full 5 V is across the open switch, and 0 V is across the resistor, because a resistor with no current through it drops no voltage.',
      },
      {
        id: 'e02_closed',
        label: 'Switch closed, POWER ON',
        caption:
          'LOOP COMPLETE. 5 mA flows (5 V ÷ 1 kΩ), and the resistor takes 25 mW (5 V × 5 mA). 5 V is across the resistor and 0 V is across the closed switch. Arrows show the current going around the loop.',
      },
    ],
  },
  checks: [
    {
      id: 'e02_q1',
      prompt:
        'The schematic shows an electrolytic capacitor (a polarized part: one lead is +, the other is −) with its + lead on node A, at 5 V. On the board, the capacitor’s stripe printed with minus signs is on the lead in node A’s row. What is wrong?',
      choices: [
        {
          id: 'a_either_way',
          text: 'Nothing: a capacitor works either way round.',
          why: 'Some capacitors do, but a polarized capacitor has a + lead and a − lead. Put in backward, a polarized capacitor can be damaged and can overheat.',
        },
        {
          id: 'b_backward',
          text: 'The capacitor is in backward: its − lead, the striped one, is on the 5 V node.',
          why: 'Right. The stripe of minus signs marks the − lead, and the schematic puts the + lead on node A. With POWER OFF, the capacitor is turned around to match the schematic.',
        },
        {
          id: 'c_stripe_plus',
          text: 'Nothing: the stripe marks the + lead, so the capacitor is in correctly.',
          why: 'A stripe printed with minus signs marks the − lead. Here the − lead is on the 5 V node, so the capacitor is in backward.',
        },
      ],
      correctId: 'b_backward',
    },
    {
      id: 'e02_q2',
      prompt: 'On a schematic, two wires cross. There is no dot where they cross. Are the two wires joined?',
      choices: [
        {
          id: 'a_touch',
          text: 'Yes: any two wires that meet on the page are joined.',
          why: 'Wires on a page often have to cross to reach their parts. Only a dot marks a join.',
        },
        {
          id: 'b_same_voltage',
          text: 'Only if the two wires carry the same voltage.',
          why: 'The drawing decides, not the voltage. A crossing with no dot is not a join.',
        },
        {
          id: 'c_not_joined',
          text: 'No: a crossing with no dot is not a join.',
          why: 'Right. A dot marks a junction, where wires are joined. Without a dot, the two wires only pass over each other.',
        },
      ],
      correctId: 'c_not_joined',
    },
    {
      id: 'e02_q3',
      prompt: 'The schematic marks one node as 0 V REF. Which statement about 0 V REF is right?',
      choices: [
        {
          id: 'a_reference',
          text: 'Every voltage on the page is measured from 0 V REF, and 0 V REF is not necessarily connected to earth.',
          why: 'Right. A reference point is a choice made for measuring. In this circuit 0 V REF is the source’s − terminal, and nothing joins it to earth.',
        },
        {
          id: 'b_outlet_ground',
          text: '0 V REF is always the ground pin of the wall outlet.',
          why: 'A reference point is chosen for measuring and is not always earth. The 5 V circuit in this lesson has no connection to wall power at all.',
        },
        {
          id: 'c_no_current',
          text: 'No current flows through the 0 V REF wire.',
          why: 'Current returns to the source through 0 V REF. With the switch closed, 5 mA flows back to the − terminal through the 0 V REF wire.',
        },
      ],
      correctId: 'a_reference',
    },
  ],
  checkUnit: 'e02_check',
  takeaway:
    'Points joined by wire are one node, voltage is read across two nodes, and current flows only around a complete loop.',
  glossary: ['Voltage', 'Current', 'Resistance', 'Open circuit', 'Polarity', 'Direct current', "Ohm's Law"],
  details: [
    {
      title: 'Other symbols you will meet in this lab',
      body: [
        'A capacitor is drawn as two plates with a gap between them. A polarized capacitor has one curved plate or a + mark beside its + lead.',
        'A diode is drawn as a triangle pointing at a bar. Conventional current flows through a diode in the direction the triangle points, and the bar marks the lead called the cathode.',
      ],
    },
    {
      title: 'Boards, traces and connectors',
      body: [
        'A breadboard row, a copper trace on a printed circuit board (PCB) and a connector are all physical ways to make the joins a schematic shows.',
        'A row, a trace or a connector adds no new meaning to the schematic: the circuit is the same whichever way the joins are made.',
      ],
    },
  ],
  tour: [
    {
      id: 't_drawing',
      anchor: ['ew.02.drawing', 'ew.02.view'],
      says: 'The drawing shows one circuit in two views. VIEW switches between the schematic, which shows what connects to what, and the breadboard, which shows how the circuit is built.',
    },
    {
      id: 't_key',
      anchor: 'ew.02.key',
      says: 'The key names the source, switch and resistor symbols, the nodes A and B, the reference point 0 V REF (0 volts), the junction dot, and the rows and rails of the board.',
    },
    {
      id: 't_wiring',
      anchor: 'ew.02.wiring',
      says: 'WIRING picks how the board is built: the correct loop or one of three faults. The bench accepts a WIRING change only while POWER is OFF.',
    },
    {
      id: 't_switch_power',
      anchor: ['ew.02.switch', 'ew.02.power'],
      says: 'SWITCH opens or closes the loop and works with the power on. POWER turns the 5 V source off or on.',
    },
    {
      id: 't_readouts',
      anchor: 'ew.02.readouts',
      says: 'The readouts show the loop current, the resistor’s power, and the voltage across the resistor and across the switch. The LOOP line names any point that is not connected.',
    },
  ],
  introduces: ['drawing', 'key', 'view', 'wiring', 'switch', 'power', 'readouts'],
  walkthrough: [
    {
      id: 'view_board',
      anchor: ['ew.02.view', 'ew.02.drawing', 'ew.02.readouts'],
      do: 'Tap VIEW and pick BREADBOARD.',
      notice:
        'The resistor’s left lead is one row away from the switch’s right lead. The LOOP line reads LOOP OPEN: the resistor is not in the switch’s row.',
      why: 'The five holes of a row on one side of the center gap are joined inside the board: one node. Separate rows are separate nodes, so nothing joins the switch to the resistor.',
      target: { control: 'view', value: 'breadboard' },
    },
    {
      id: 'pick_broken_rail',
      anchor: ['ew.02.wiring', 'ew.02.drawing'],
      do: 'Tap WIRING and pick BROKEN RAIL.',
      notice:
        'The return wire now lands on the right half of the − rail, and the source connects to the left half. The − rail is split in the middle, so its two halves are not joined.',
      why: 'Not every breadboard has the same rails. A rail split in the middle is two nodes, so check each rail before you trust it to carry the return.',
      target: { control: 'wiring', value: 'broken_rail' },
    },
    {
      id: 'pick_no_return',
      anchor: ['ew.02.wiring', 'ew.02.drawing'],
      do: 'Tap WIRING and pick NO RETURN.',
      notice: 'No wire joins the resistor’s right-hand row to the − rail. The LOOP line says current has no path back to the source.',
      why: 'Current leaves the source’s + terminal and must come back to its − terminal. Without a return path there is no loop, so no current can flow.',
      target: { control: 'wiring', value: 'no_return' },
    },
    {
      id: 'pick_correct',
      anchor: ['ew.02.wiring', 'ew.02.drawing'],
      do: 'Tap WIRING and pick CORRECT LOOP.',
      notice:
        'Every join now matches the schematic: the resistor shares the switch’s row, and its return wire reaches the − rail on the source’s half.',
      why: 'A build is checked against its schematic node by node before power goes on. A wrong row, a split rail or a missing return each leaves the loop open.',
      target: { control: 'wiring', value: 'correct_loop' },
    },
    {
      id: 'power_on_open',
      anchor: ['ew.02.power', 'ew.02.readouts'],
      do: 'Tap POWER and pick ON.',
      notice: '0 mA (milliamps) flows, because the switch is open. The readouts show the full 5 V across the open switch and 0 V across the resistor.',
      why: 'With no current, the resistor drops no voltage, so node B sits at 0 V like 0 V REF. The whole 5 V appears across the gap in the open switch.',
      target: { control: 'power', value: 'on' },
    },
    {
      id: 'close_switch',
      anchor: ['ew.02.switch', 'ew.02.readouts', 'ew.02.drawing'],
      do: 'Tap SWITCH and pick CLOSED.',
      notice:
        '5 mA flows and the resistor takes 25 mW (milliwatts). 5 V is across the resistor and 0 V is across the closed switch. Arrows show the current going around the loop.',
      why: 'Current I = 5 V ÷ 1 kΩ (1 kilohm) = 5 mA, and power P = 5 V × 5 mA = 25 mW. The arrows show conventional current: out of the source’s + terminal and back into its − terminal.',
      target: { control: 'switch', value: 'closed' },
    },
    {
      id: 'view_schematic',
      anchor: ['ew.02.view', 'ew.02.drawing'],
      do: 'Tap VIEW and pick SCHEMATIC.',
      notice:
        'The schematic shows the same loop with 5 mA flowing. Node B is the row the switch and resistor share; 0 V REF is the − rail and the return wire.',
      why: 'Each node on the schematic is one set of joined holes, rails and wires on the board. Matching them node by node is how a build is checked against its drawing.',
      target: { control: 'view', value: 'schematic' },
    },
  ],
  task: [
    {
      id: 'e02_t1',
      text: 'With VIEW on BREADBOARD, pick each WIRING fault in turn: WRONG ROW, BROKEN RAIL and NO RETURN. For each one, find where the loop is open. The LOOP line names the point.',
      proof: ['e02_broken_rail', 'e02_no_return'],
    },
    {
      id: 'e02_t2',
      text: 'Pick CORRECT LOOP while POWER is OFF, then turn POWER ON and set SWITCH to CLOSED. The LOOP line reads COMPLETE, and 5 mA flows through the resistor.',
      proof: ['e02_closed'],
    },
  ],
};
