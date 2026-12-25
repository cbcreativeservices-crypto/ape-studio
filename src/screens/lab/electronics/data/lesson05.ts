/**
 * Electronics Workbench Lab — Lesson 5, "The digital multimeter and cable
 * testing" (spec §7 Lesson 5; plan §4 row 5). Pure data, zero React.
 * Builder DATA-B, 2026-12-14. Every default here is PAUSED for the owner's
 * review [MD:D89].
 *
 * THE BENCH (two parts on one page)
 *   Part 1, the loop from Lesson 2: ideal 5 V source, switch, R1 = 1 kΩ, and
 *   R2 = a second 1 kΩ that PARALLEL R2 clips across R1 (both ends of R2 on
 *   both ends of R1). POWER is the source AND the loop switch: ON = source on,
 *   switch closed; OFF = source off, switch open (so with POWER OFF nothing
 *   else joins R1's two ends and Ω across R1 reads R1 alone, or R1 ∥ R2).
 *   IN SERIES = the loop is opened between the switch and R1/R2 and the meter
 *   fills the gap (the meter carries the TOTAL loop current).
 *   Part 2, an XLR cable lying apart, connected to NOTHING (POWER never reaches
 *   it). PROBES cable positions are "near-end pin TO far-end pin".
 *   Meter: ideal. V DC draws no current (infinite input resistance; the 10 MΩ
 *   of a real meter is named in the points only). A DC drops no voltage.
 *   Autoranging. Ω and BEEP use their own small test current.
 *   BEEP mode shows only "BEEP" (resistance below this meter's threshold) or
 *   "OL" (anything above its small range). The threshold is an engine constant
 *   that must be ABOVE 0 Ω and BELOW 500 Ω; learner text states only "below
 *   500 Ω" for BEEP's range (spec: "continuity threshold varies by model").
 *
 * START: power=off, meter=off, red_lead=v_jack, probes=across_resistor,
 *        parallel=in, cable=a, flex=off
 *
 * CONTROLS (value ids as the page reports them)
 *   power:    off | on
 *   meter:    off | v_dc | a_dc | ohm | beep
 *   red_lead: v_jack | a_jack
 *   probes:   across_source | across_resistor | in_series |
 *             cable_1_1 | cable_2_2 | cable_3_3 | cable_1_2 | cable_1_3 | cable_2_3
 *   parallel: out | in
 *   cable:    a | b | c | d | e
 *   flex:     off | on
 *
 * READINGS (loop; "probes on the loop" = across_source | across_resistor | in_series)
 *   meter=off                                   → blank screen            (e05_meter_off)
 *   v_dc, v_jack, across_source, on             → 5 V                     (e05_v_source)
 *   v_dc, v_jack, across_resistor, on           → 5 V (R2 in or out)      (e05_v_resistor)
 *   v_dc, v_jack, across_*, off                 → 0 V                     (e05_v_off)
 *   v_dc, v_jack, in_series, on                 → 5 V, loop current 0     (e05_v_in_series)
 *   v_dc, v_jack, in_series, off                → 0 V                     (e05_v_off)
 *   a_dc, a_jack, in_series, on, parallel=out   → 5 mA                    (e05_a_series)
 *   a_dc, a_jack, in_series, on, parallel=in    → 10 mA                   (e05_a_series_r2)
 *   a_dc, a_jack, in_series, off                → 0 mA                    (e05_a_off)
 *   a_dc, a_jack, across_*, off                 → 0 mA, a short waiting   (e05_a_across_off)
 *   ohm, v_jack, across_resistor, off, out      → 1 kΩ                    (e05_ohm_r1)
 *   ohm, v_jack, across_resistor, off, in       → 500 Ω                   (e05_ohm_r1_r2)
 *   ohm|beep, v_jack, in_series, off            → OL (switch open: no path) (e05_ohm_open_loop)
 *   beep, v_jack, across_resistor, off          → OL (1 kΩ and 500 Ω are both over BEEP's range) (e05_beep_over_range)
 *   ohm|beep, v_jack, across_source, off        → no number               (e05_ohm_source)
 *   v_dc|a_dc on any cable position             → 0 V / 0 mA              (e05_cable_wrong_mode)
 *
 * REFUSALS (no number on the screen; the alert shows). Checked in this order:
 *   1. e05_short: red_lead=a_jack AND probes ∈ {across_source, across_resistor}
 *      AND power=on, whatever METER says (the A JACK path is always a shunt).
 *      The page keeps the change and shows the refusal (no number, the alert
 *      says why) until a setting is put back. CRITICAL. With power=off and
 *      meter=a_dc the same probes read 0 mA instead (e05_a_across_off).
 *   2. Circuit changes with power=on: the dock LOCKS them, with the reason
 *      (probes into or out of in_series; parallel, either way; red_lead while
 *      probes=in_series). Other changes with power on are allowed.
 *   3. e05_ohm_powered: meter ∈ {ohm, beep} AND power=on AND probes on the loop.
 *      The METER change is allowed (an instrument setting); the screen shows no
 *      number until POWER is OFF. NOT refused on a cable position: the cable is
 *      connected to nothing.
 *   4. e05_jack_mismatch: meter=a_dc with red_lead=v_jack, or meter ∈ {v_dc, ohm,
 *      beep} with red_lead=a_jack (when rule 1 does not apply): no number.
 *
 * CABLE TRUTH TABLE (meter=ohm shows 0 Ω / OL; meter=beep shows BEEP / OL;
 *   red_lead must be v_jack, else rule 4). Letters are neutral on screen.
 *   cable  fault                     1_1  2_2  3_3  1_2  1_3  2_3
 *   a      pins 2 and 3 bridged      0    0    0    OL   OL   0
 *   b      good                      0    0    0    OL   OL   OL
 *   c      pin 3 intermittent        0    0    0*   OL   OL   OL   (* OL while flex=on)
 *   d      pin 2 open                0    OL   0    OL   OL   OL
 *   e      pins 2 and 3 swapped      0    OL   OL   OL   OL   0
 *   flex=on changes ONLY cable c, 3_3 (0 → OL). Good wire = 0 Ω (ideal).
 *   States: e05_cable_through (0 on an x_x pair), e05_cable_open (OL on an x_x
 *   pair), e05_cable_apart (OL on a pair of different pins), e05_cable_joined
 *   (0 on a pair of different pins), e05_cable_flex_drop (cable c, 3_3, flex on).
 *
 * TASK DONE WHEN (each reached at least once, any order; unit e05_measure):
 *   1. meter=v_dc, red_lead=v_jack, probes=across_source, power=on   (5 V)
 *   2. meter=a_dc, red_lead=a_jack, probes=in_series, power=on, parallel=out (5 mA)
 *   3. meter=ohm, red_lead=v_jack, probes=across_resistor, power=off, parallel=out (1 kΩ)
 *   4. meter=ohm, red_lead=v_jack, probes=across_resistor, power=off, parallel=in (500 Ω)
 *   5. one cable letter read at ALL SIX cable positions with meter ∈ {ohm, beep}
 *      and red_lead=v_jack (flex either way), AND the same letter read at
 *      cable_1_1, cable_2_2 and cable_3_3 with flex=on (the intro asks for both).
 *   POWER OFF moments: the guide turns POWER ON for the 5 V reading and OFF
 *   again before the probes move and Ω is picked.
 *   The guide covers items 1 to 4 and the cable test (cable A: pin 2
 *   through, pins 2 and 3 joined, a bridge; cable C: 2 TO 3 apart, 3 TO 3
 *   through, then OL with FLEX ON): 16 steps, the lesson's budget (review
 *   FX-2 round 2, 2026-12-15). The rest of item 5 is free work the intro
 *   names.
 *   CABLE and FLEX are locked while PROBES is on the loop, PARALLEL R2 while
 *   PROBES is on the cable: each changes nothing there (D75).
 *
 * KEEP for v_dc:         power=off, red_lead=v_jack, probes=across_resistor
 * KEEP for probes_source: power=off, red_lead=v_jack, meter=v_dc
 * KEEP for power_on_5v:  red_lead=v_jack, meter=v_dc, probes=across_source
 * KEEP for power_off_5v: red_lead=v_jack, meter=v_dc, probes=across_source
 * KEEP for probes_r1:    power=off, red_lead=v_jack, meter=v_dc
 * KEEP for ohm_with_r2:   power=off, red_lead=v_jack, probes=across_resistor, parallel=in
 * KEEP for r2_out:        power=off, red_lead=v_jack, probes=across_resistor, meter=ohm
 * KEEP for cable_2_to_2:  power=off, red_lead=v_jack, meter=ohm, cable=a
 * KEEP for cable_2_to_3:  power=off, red_lead=v_jack, meter=ohm, cable=a
 * KEEP for cable_c:      red_lead=v_jack, meter=ohm, probes=cable_2_3
 * KEEP for cable_3_to_3: power=off, red_lead=v_jack, meter=ohm, cable=c, flex=off
 * KEEP for flex_on:      red_lead=v_jack, meter=ohm, cable=c, probes=cable_3_3
 * KEEP for meter_into_loop: power=off, red_lead=v_jack, meter=ohm
 * KEEP for pick_a_dc:     power=off, red_lead=v_jack, probes=in_series
 * KEEP for red_to_a:      power=off, probes=in_series, meter=a_dc
 * KEEP for power_on_5ma:  meter=a_dc, red_lead=a_jack, probes=in_series, parallel=out
 *
 * Spec numbers in this file: 5 V (and −5 V with the leads swapped), 5 mA,
 * 1 kΩ, 500 Ω; also 10 mA (R2 in, meter in series), OL, the four cable faults.
 */
import type { ElectronicsLessonDef } from '../labTypes';

export const LESSON_05: ElectronicsLessonDef = {
  id: 'e05_multimeter',
  num: 5,
  section: 'B',
  title: 'The digital multimeter and cable testing',
  purpose:
    'A digital multimeter is one meter that measures volts, amps and ohms, and its reading is right only when its mode, its jack and its probe points match what you want to measure. You’ll see why voltage is read across two points, current through the loop, and resistance only with the power off, and how the same meter tests a microphone cable.',
  points: [
    'Three settings must match the job: the mode on the dial, the jack the red lead sits in, and the two points the probes touch. The black lead stays in COM (the common jack). Many meters pick their own range (autoranging); a manual meter needs a range above the value you expect.',
    'Voltage is read across two points, with the meter in parallel with the part. On V DC (volts of direct current, DC: current that flows one way) a real meter has a very high input resistance, about 10 MΩ (10 million ohms) on many meters, so it barely changes the circuit. With the red lead on the + terminal of a 5 V source it reads 5 V; with the leads swapped it reads −5 V.',
    'Current is read in series: the loop is opened and the meter becomes part of it, with the red lead in the A JACK. The A JACK path has almost no resistance, so it never goes across a source. It still adds a little resistance, and the small voltage it drops, the burden voltage, lowers the current slightly.',
    'Resistance (Ω) and continuity (BEEP: a beep when two points are joined) are read with the power off, because the meter sends its own small test current. A reading taken in a circuit includes every path in parallel with the part: a 1 kΩ resistor with a second 1 kΩ across it reads 500 Ω.',
    'OL on the screen means the value is beyond what the meter can show on that setting. On Ω it usually means an open path (no connection). It can also mean that the value is above the meter’s range: a 1 kΩ resistor reads OL in this meter’s BEEP mode, though nothing is open.',
    'A cable is tested with both ends connected to nothing. On an XLR cable (the three-pin microphone cable), pin 1 is the shield (the braid or foil around the other wires), pin 2 carries signal + and pin 3 carries signal −. A cable with pins 2 and 3 crossed still passes sound, but with its polarity flipped: the wave comes out upside down. A full test checks each pin end to end and checks that no two pins are joined. It says nothing about how well the shield blocks interference (unwanted noise picked up from outside).',
  ],
  figure: {
    caption:
      'The loop from Lesson 2: a 5 V source, a switch and R1 (1 kΩ), with R2 (a second 1 kΩ) that can be clipped across R1. The meter’s red and black leads go where PROBES puts them. On a CABLE position the drawing shows an XLR cable instead, connected to nothing, each plug drawn from its face so the pin numbers read as printed on it. The meter is drawn under the loop or the cable.',
    key: [
      'Circle with + and −: the 5 V DC source',
      '+ and −: the source’s two terminals',
      'Switch symbol: the loop switch; open when POWER is OFF, closed when POWER is ON',
      'Zigzag: a resistor',
      'R1: the 1 kΩ resistor in the loop',
      'R2: the second 1 kΩ resistor; drawn dim, with its leads dashed, when PARALLEL R2 is OUT',
      'Dot: a junction, where wires are joined',
      'Break with red ticks: the loop opened at one place, so the current must pass through the meter to get across',
      'Meter: the multimeter, its screen above three jacks',
      'COM: the common jack, where the black lead stays',
      'VΩ: the jack for volts, ohms and BEEP',
      'A: the jack for current',
      'RED: the red lead',
      'BLACK: the black lead',
      'XLR plug: one end of the cable, drawn from its face; MALE has pins, FEMALE has sockets',
      'NEAR and FAR: the cable’s two ends',
      '1, 2, 3: the XLR pin numbers; 1 is the shield, 2 the signal +, 3 the signal −',
      'OL: the value is beyond what the meter can show on that setting',
    ],
  },
  model:
    'MODEL: ideal parts and wires (each whole cable wire reads 0 Ω); POWER OFF turns the 5 V source off and opens the switch; the meter is ideal, drawing no current on V DC and dropping no voltage on A DC, and in BEEP mode it shows only BEEP or OL.',
  interaction: {
    kind: 'simulator',
    unit: 'e05_measure',
    intro:
      'This bench has two parts. On the loop, measure 5 V across the source, 5 mA through the loop, 1 kΩ for R1 alone and 500 Ω with R2 clipped across R1. The bench starts with POWER OFF and R2 clipped across R1.\n\nOn the cable, move PROBES to a CABLE position first: CABLE and FLEX work only there. Pick one of the five cables and read all six pin positions, then read them again with FLEX ON. The cable sits apart from the loop, connected to nothing, so POWER never reaches it.\n\nIf a setting would short the source or give a false number, the meter shows no number and the alert says why and what to do instead.',
    controls: [
      { id: 'power', label: 'POWER', range: 'OFF / ON', note: 'ON turns the 5 V source on and closes the loop switch; OFF turns the source off and opens the switch.' },
      { id: 'meter', label: 'METER', range: 'OFF / V DC / A DC / Ω / BEEP', note: 'The dial: DC volts, DC amps, ohms, or the BEEP test for a joined path.' },
      { id: 'red_lead', label: 'RED LEAD', range: 'VΩ JACK / A JACK', note: 'The jack the red lead plugs into: VΩ for volts, ohms and BEEP, A for current.' },
      {
        id: 'probes',
        label: 'PROBES',
        range:
          'ACROSS SOURCE / ACROSS RESISTOR / IN SERIES / CABLE 1 TO 1 / CABLE 2 TO 2 / CABLE 3 TO 3 / CABLE 1 TO 2 / CABLE 1 TO 3 / CABLE 2 TO 3',
        note: 'Where the probe tips touch. On the cable, the first number is the pin at the near end and the second is the pin at the far end.',
      },
      { id: 'parallel', label: 'PARALLEL R2', range: 'OUT / IN', note: 'Clips R2, a second 1 kΩ resistor, across R1, or takes it off. It works while PROBES is on the loop.' },
      { id: 'cable', label: 'CABLE', range: 'A / B / C / D / E', note: 'Picks which XLR cable lies on the bench. One is good; each of the others has one fault. It works while PROBES is on a CABLE position.' },
      { id: 'flex', label: 'FLEX', range: 'OFF / ON', note: 'ON bends the cable along its length while the probes stay on its pins. It works while PROBES is on a CABLE position.' },
    ],
    states: [
      {
        id: 'e05_meter_off',
        label: 'Meter off',
        caption: 'METER is OFF, so the screen is blank. Pick a mode on the dial before you read anything.',
      },
      {
        id: 'e05_v_source',
        label: '5 V across the source',
        caption:
          'The meter reads 5 V across the source: the red lead is on the + terminal and the black lead on the − terminal. With the leads the other way around, it would read −5 V. The minus sign means the red lead is on the point at the lower voltage.',
      },
      {
        id: 'e05_v_resistor',
        label: '5 V across R1',
        caption:
          'The meter reads 5 V across R1, the same 5 V as across the source. The closed switch and the wires have no resistance, so nothing else in the loop takes a share of the voltage: the whole source voltage is across R1. With R2 clipped across R1, R2 has the same 5 V.',
      },
      {
        id: 'e05_v_off',
        label: 'Volts with POWER OFF',
        caption: 'The meter reads 0 V. POWER is OFF, so the source gives no voltage and nothing in the loop has a voltage across it.',
      },
      {
        id: 'e05_v_in_series',
        label: 'Voltmeter inside the loop',
        caption:
          'The meter reads 5 V, but no current flows: on V DC the meter is a very high resistance, so inside the loop it acts like a break and the whole 5 V appears across it. A voltmeter goes across two points, never in series.',
      },
      {
        id: 'e05_a_series',
        label: '5 mA in series',
        caption:
          'The meter reads 5 mA: 5 V divided by 1 kΩ. The meter sits inside the loop with the red lead in the A JACK, so all of the loop’s current passes through it.',
      },
      {
        id: 'e05_a_series_r2',
        label: '10 mA with R2 in',
        caption:
          'With R2 clipped across R1, the meter in series reads 10 mA. R1 and R2 each carry 5 mA, and both currents pass through the meter, which sits in the loop before the two resistors split the current.',
      },
      {
        id: 'e05_a_off',
        label: 'Ammeter with POWER OFF',
        caption: 'The meter reads 0 mA. It is part of the loop, but POWER is OFF, so no current flows.',
      },
      {
        id: 'e05_a_across_off',
        label: 'A JACK across a part, POWER OFF',
        caption:
          'The red lead is in the A JACK with the probes across a part. POWER is OFF, so nothing flows yet and the meter reads 0 mA. The A JACK path has almost no resistance: with POWER ON it would put a short circuit across the part.',
      },
      {
        id: 'e05_ohm_r1',
        label: 'R1 alone: 1 kΩ',
        caption:
          'The meter reads 1 kΩ, R1’s own value. The switch is open because POWER is OFF, and R2 is out, so nothing else joins R1’s two ends.',
      },
      {
        id: 'e05_ohm_r1_r2',
        label: 'R1 with R2 across it: 500 Ω',
        caption:
          'The meter reads 500 Ω, not 1 kΩ. R2 sits across R1, so the meter’s test current flows through both: two 1 kΩ resistors in parallel make 500 Ω. Before you judge a part, take out anything in parallel with it.',
      },
      {
        id: 'e05_ohm_open_loop',
        label: 'OL across the gap in the loop',
        caption:
          'The meter reads OL. Its probes span the gap where the loop was opened, and with POWER OFF the switch is open too, so there is no path between the probes. Here OL means open.',
      },
      {
        id: 'e05_beep_over_range',
        label: 'BEEP across R1: OL',
        caption:
          'The meter reads OL in BEEP mode, though R1 is whole. BEEP only answers “joined or not” and its small range ends below 500 Ω, so 1 kΩ and 500 Ω are both over its range. Use Ω to read a resistor’s value.',
      },
      {
        id: 'e05_ohm_source',
        label: 'Ω across the source',
        caption: 'No number. Ω and BEEP are for parts and wires. A source is not read with Ω, even when it is off: a real source, such as a battery or a supply with charge left inside it, can still hold a voltage of its own, which upsets the meter’s test current and gives a false number. Move PROBES to ACROSS RESISTOR to read R1.',
      },
      {
        id: 'e05_short',
        label: 'A JACK across a powered part: refused',
        caption: 'Refused. The meter shows no number.',
        alert:
          'Refused: the A JACK path inside the meter has almost no resistance. Across the source, or across R1 (which is wired straight to the source), it would make a short circuit: a very large current that can blow the meter’s fuse or damage the meter and the source. Current is read with the meter IN SERIES. For volts, move the red lead to the VΩ JACK.',
      },
      {
        id: 'e05_ohm_powered',
        label: 'Ω or BEEP with POWER ON: refused',
        caption: 'Refused. The meter shows no number while POWER is ON.',
        alert:
          'Refused: Ω and BEEP send the meter’s own small test current, so the circuit must have no power of its own. A powered circuit gives a false number and can damage the meter. Tap POWER and pick OFF, then read the resistance.',
      },
      {
        id: 'e05_jack_mismatch',
        label: 'Mode and jack do not match',
        caption: 'No number. The dial and the red lead’s jack do not match.',
        alert:
          'The mode and the jack must match. A DC reads current only through the A JACK; V DC, Ω and BEEP read only through the VΩ JACK. Move the red lead, with POWER OFF if the meter is inside the loop.',
      },
      {
        id: 'e05_cable_through',
        label: 'Cable: pin joined end to end',
        caption:
          'The pin reads 0 Ω in Ω mode, or BEEP in BEEP mode: one whole wire joins this pin at the near end to the same pin at the far end. A real cable, read with the meter’s own leads, shows a few tenths of an ohm.',
      },
      {
        id: 'e05_cable_open',
        label: 'Cable: pin reads OL end to end',
        caption:
          'OL: no wire joins this pin at the near end to the same pin at the far end. Either the wire is broken, or it arrives at a different pin. Read the pairs of different pins to tell which.',
      },
      {
        id: 'e05_cable_apart',
        label: 'Cable: two pins apart',
        caption: 'OL: these two different pins are not joined. That is what a good cable reads for every pair of different pins.',
      },
      {
        id: 'e05_cable_joined',
        label: 'Cable: two pins joined',
        caption:
          'These two different pins are joined. If each pin is also joined to the same pin at the far end, the pins are bridged (shorted together). If each reads OL end to end, the two wires are crossed: each arrives at the other pin.',
      },
      {
        id: 'e05_cable_flex_drop',
        label: 'Cable: drops out when bent',
        caption:
          'With FLEX ON the reading jumps to OL: this wire loses contact when the cable bends. A cable that passes the test while it lies still can fail in use, so test each pin with FLEX ON as well.',
      },
      {
        id: 'e05_cable_wrong_mode',
        label: 'Cable on V DC or A DC',
        caption: 'The meter reads 0. This cable is connected to nothing, so it has no voltage across it and no current through it. Test a cable on Ω or BEEP.',
      },
    ],
  },
  checks: [
    {
      id: 'e05_q1',
      prompt:
        'The meter is on A DC with the red lead in the A JACK and the probes across the 5 V source, with POWER OFF. Someone turns POWER ON. What does the bench do?',
      choices: [
        {
          id: 'a_reads_5v',
          text: 'It reads 5 V, because the meter shows whatever is between the probes.',
          why: 'A DC with the red lead in the A JACK is a current setting. The A JACK path has almost no resistance, so across a source it makes a short circuit, not a voltage reading.',
        },
        {
          id: 'b_refuses',
          text: 'It refuses, because the A JACK would short the source.',
          why: 'Right. The A JACK path has almost no resistance, so across the source it makes a short circuit that can blow the meter’s fuse or damage the meter and the source. Current is read with the meter in series, inside the loop.',
        },
        {
          id: 'c_reads_5ma',
          text: 'It reads 5 mA, because 5 V divided by R1’s 1 kΩ is 5 mA.',
          why: 'The loop’s 5 mA passes through the meter only when the meter is inside the loop, in series. Across the source the meter would carry a short circuit’s current instead.',
        },
      ],
      correctId: 'b_refuses',
    },
    {
      id: 'e05_q2',
      prompt: 'With POWER OFF and METER on Ω, R1 reads 500 Ω, but R1 is marked 1 kΩ. What explains the reading?',
      choices: [
        {
          id: 'a_faulty',
          text: 'R1 is faulty: it has lost half of its marked 1 kΩ value.',
          why: 'Not proven. R2, a second 1 kΩ, is clipped across R1 and the meter’s test current flows through both. Take R2 out before you judge R1.',
        },
        {
          id: 'b_needs_power',
          text: 'The meter needs POWER ON before it can read a resistance correctly.',
          why: 'Resistance is read with the power off. The meter supplies its own small test current; power in the circuit gives a false number and can damage the meter.',
        },
        {
          id: 'c_parallel',
          text: 'R2 is clipped across R1, and the meter reads both together.',
          why: 'Right. A reading taken in a circuit includes every path in parallel with the part: two 1 kΩ resistors in parallel make 500 Ω. With R2 out, R1 reads 1 kΩ.',
        },
      ],
      correctId: 'c_parallel',
    },
    {
      id: 'e05_q3',
      prompt:
        'You test a cable with METER on BEEP. CABLE 1 TO 1 beeps, CABLE 2 TO 2 and CABLE 3 TO 3 read OL, and CABLE 2 TO 3 (pin 2 at the near end to pin 3 at the far end) beeps. What is wrong with this cable?',
      choices: [
        {
          id: 'a_swapped',
          text: 'Pins 2 and 3 are crossed: each signal wire arrives at the other pin.',
          why: 'Right. The wire from pin 2 at the near end arrives at pin 3 at the far end. Pin 2 to pin 2 finds no wire, so it reads OL, but pin 2 to pin 3 finds one and beeps. Such a cable still passes sound, with its polarity flipped.',
        },
        {
          id: 'b_both_open',
          text: 'The pin 2 wire and the pin 3 wire are both broken somewhere inside the cable.',
          why: 'Two broken wires would make CABLE 2 TO 3 read OL as well. Its beep shows a whole wire runs from pin 2 at the near end to pin 3 at the far end.',
        },
        {
          id: 'c_bridged',
          text: 'Pins 2 and 3 are bridged (joined to each other) inside one plug.',
          why: 'With a bridge, both wires are still whole, so CABLE 2 TO 2 and CABLE 3 TO 3 would beep. Here they read OL.',
        },
        {
          id: 'd_good',
          text: 'Nothing: pin 1, the shield, beeps, so the cable passes.',
          why: 'Pin 1 alone proves only the shield wire. A full test checks every pin end to end and every pair of different pins, and this cable fails both.',
        },
      ],
      correctId: 'a_swapped',
    },
  ],
  checkUnit: 'e05_check',
  takeaway:
    'Before you trust a number, check that the dial, the red lead’s jack and the probe points match what you want to measure. Read volts across two points, read current with the meter inside the loop (connected while the power is off), read ohms and BEEP with the power off, and pass a cable only when every pin is joined to the same pin at the far end and no two different pins are joined.',
  glossary: ['Voltage', 'Current', 'Resistance', 'Short circuit', 'Open circuit', 'Direct current', 'Multimeter', 'Continuity'],
  details: [
    {
      title: 'Diode test mode',
      body: [
        'Many meters also have a diode test mode. It pushes a small current through a diode and shows roughly the diode’s forward voltage at that current. With the diode turned the other way, many meters read OL.',
        'The exact numbers depend on the meter and the diode, so use the test to compare diodes. There is no one fixed value to memorize.',
      ],
    },
    {
      title: 'What a continuity test does not prove',
      body: [
        'A beep proves that a path exists and that its resistance is below the meter’s threshold (the highest resistance it beeps at). That threshold differs from meter to meter. A beep does not tell you how well the shield blocks interference, what the cable’s impedance (its opposition to a changing signal) is, or how the cable behaves when it carries a real signal into a load.',
        'An intermittent wire (one that loses contact now and then) can pass the test while the cable lies still, which is why you also test each wire while the cable bends.',
      ],
    },
  ],
  tour: [
    {
      id: 't_drawing',
      anchor: ['ew.05.drawing', 'ew.05.key'],
      says: 'The drawing shows the loop: a 5 V source, a switch, R1 (1 kΩ) and R2, a second 1 kΩ, clipped across R1. A CABLE position on PROBES shows the XLR cable instead. The meter sits under the loop or cable.',
    },
    {
      id: 't_meter',
      anchor: 'ew.05.meter',
      says: 'METER is the dial: V DC (volts of direct current), A DC (amps, the current), Ω (ohms, the resistance) or BEEP (a beep when two points are joined).',
    },
    {
      id: 't_red_lead',
      anchor: 'ew.05.red_lead',
      says: 'RED LEAD picks the red lead’s jack: VΩ JACK for volts, ohms and BEEP, A JACK for current. The black lead stays in COM, the common jack.',
    },
    {
      id: 't_probes',
      anchor: ['ew.05.probes', 'ew.05.parallel', 'ew.05.power'],
      says: 'PROBES picks where the probe tips touch. PARALLEL R2 clips R2 in or out. POWER ON turns the source on and closes the switch; OFF turns it off and opens the switch.',
    },
    {
      id: 't_cable',
      anchor: ['ew.05.cable', 'ew.05.flex'],
      says: 'CABLE picks one of five cables: one is good, and each of the other four has a fault. FLEX bends the cable while the probes stay on its pins. Both work with PROBES on a CABLE position.',
    },
    {
      id: 't_readouts',
      anchor: 'ew.05.readouts',
      says: 'The meter’s screen shows the number with its unit. OL means the value is beyond what the meter can show on that setting: either the path is broken, or the value is over the range.',
    },
  ],
  introduces: ['drawing', 'key', 'readouts', 'power', 'meter', 'red_lead', 'probes', 'parallel', 'cable', 'flex'],
  walkthrough: [
    {
      id: 'v_dc',
      anchor: ['ew.05.meter', 'ew.05.readouts'],
      do: 'Tap METER and pick V DC.',
      notice: 'The meter reads 0 V across R1. POWER is OFF, so the source gives no voltage and R1 has no voltage across it.',
      why: 'V DC reads the voltage between the two probe tips. Volts are read across two points, with the meter in parallel with the part, never inside the loop.',
      target: { control: 'meter', value: 'v_dc' },
    },
    {
      id: 'probes_source',
      anchor: ['ew.05.probes', 'ew.05.drawing', 'ew.05.readouts'],
      do: 'Tap PROBES and pick ACROSS SOURCE.',
      notice: 'The red probe moves to the source’s + terminal and the black probe to its − terminal. The meter still reads 0 V, because POWER is OFF.',
      why: 'On this bench, the probes are placed with POWER OFF. With the red lead on + and the black lead on −, the meter reads the source’s voltage with a plus sign.',
      target: { control: 'probes', value: 'across_source' },
    },
    {
      id: 'power_on_5v',
      anchor: ['ew.05.power', 'ew.05.readouts'],
      do: 'Tap POWER and pick ON.',
      notice: 'The meter reads 5 V across the source: the red lead is on the + terminal and the black lead on the − terminal.',
      why: 'The source holds 5 V between its terminals whether or not current flows. On V DC the meter draws almost no current, so it reads that 5 V without changing the circuit.',
      target: { control: 'power', value: 'on' },
    },
    {
      id: 'power_off_5v',
      anchor: ['ew.05.power', 'ew.05.readouts'],
      do: 'Tap POWER and pick OFF.',
      notice: 'The meter reads 0 V across the source again: with POWER OFF, this bench’s source gives no voltage.',
      why: 'Resistance is read with the power off, because the meter sends its own small test current. On this bench, PROBES moves only with POWER OFF.',
      target: { control: 'power', value: 'off' },
    },
    {
      id: 'probes_r1',
      anchor: ['ew.05.probes', 'ew.05.drawing', 'ew.05.readouts'],
      do: 'Tap PROBES and pick ACROSS RESISTOR.',
      notice: 'The probes move to R1’s two ends, with R2 still clipped across R1. The meter reads 0 V across R1, because POWER is OFF.',
      why: 'A part’s resistance is read across its two ends, the same two points a voltage is read across.',
      target: { control: 'probes', value: 'across_resistor' },
    },
    {
      id: 'ohm_with_r2',
      anchor: ['ew.05.meter', 'ew.05.readouts'],
      do: 'Tap METER and pick Ω.',
      notice: 'The meter reads 500 Ω. POWER is OFF and R2, a second 1 kΩ, is clipped across R1, so the meter’s test current has two paths.',
      why: 'A resistance reading taken in a circuit includes every path in parallel with the part. Two 1 kΩ resistors in parallel make 500 Ω.',
      target: { control: 'meter', value: 'ohm' },
    },
    {
      id: 'r2_out',
      anchor: ['ew.05.parallel', 'ew.05.readouts'],
      do: 'Tap PARALLEL R2 and pick OUT.',
      notice: 'The meter reads 1 kΩ, R1 on its own. With POWER OFF the switch is open, so R1 is the only path between the probes.',
      why: 'To read one part’s own value, nothing else may join its two ends. With R2 out, the meter shows R1’s true 1 kΩ.',
      target: { control: 'parallel', value: 'out' },
    },
    {
      id: 'cable_2_to_2',
      anchor: ['ew.05.probes', 'ew.05.drawing', 'ew.05.readouts'],
      do: 'Tap PROBES and pick CABLE 2 TO 2.',
      notice: 'The drawing shows XLR cable A, connected to nothing. The meter reads 0 Ω: one whole wire joins pin 2 at the near end to pin 2 at the far end.',
      why: 'A cable test reads each pin end to end, then each pair of different pins. A good cable joins each pin to the same pin at the far end and to nothing else.',
      target: { control: 'probes', value: 'cable_2_2' },
    },
    {
      id: 'cable_2_to_3',
      anchor: ['ew.05.probes', 'ew.05.readouts'],
      do: 'Tap PROBES and pick CABLE 2 TO 3.',
      notice: 'The meter reads 0 Ω again: pin 2 at the near end is joined to pin 3 at the far end. CABLE 2 TO 2 also read 0 Ω, so pins 2 and 3 are bridged (joined to each other).',
      why: 'A good cable reads OL for every pair of different pins. Cable A’s bridge joins signal + to signal −, so cable A fails the test.',
      target: { control: 'probes', value: 'cable_2_3' },
    },
    {
      id: 'cable_c',
      anchor: ['ew.05.cable', 'ew.05.readouts'],
      do: 'Tap CABLE and pick C.',
      notice: 'Cable C reads OL on CABLE 2 TO 3, as a good cable does: its pin 2 and pin 3 are not joined.',
      why: 'A good cable reads OL for every pair of different pins. While it lies still, cable C passes this part of the test.',
      target: { control: 'cable', value: 'c' },
    },
    {
      id: 'cable_3_to_3',
      anchor: ['ew.05.probes', 'ew.05.readouts'],
      do: 'Tap PROBES and pick CABLE 3 TO 3.',
      notice: 'The meter reads 0 Ω: the pin 3 wire of cable C runs whole from end to end while the cable lies still.',
      why: 'Each pin is read end to end. A wire that passes the test at rest can still lose contact when the cable moves.',
      target: { control: 'probes', value: 'cable_3_3' },
    },
    {
      id: 'flex_on',
      anchor: ['ew.05.flex', 'ew.05.drawing', 'ew.05.readouts'],
      do: 'Tap FLEX and pick ON.',
      notice: 'With FLEX ON the reading jumps to OL: the pin 3 wire of cable C loses contact when the cable bends.',
      why: 'An intermittent wire passes a test at rest and fails in use, as a crackle or a cut in the sound. Test each pin with FLEX ON as well.',
      target: { control: 'flex', value: 'on' },
    },
    {
      id: 'meter_into_loop',
      anchor: ['ew.05.probes', 'ew.05.drawing', 'ew.05.readouts'],
      do: 'Tap PROBES and pick IN SERIES.',
      notice: 'The drawing shows the loop again, now opened, with the meter filling the gap. It reads OL: with POWER OFF the switch is open too, so no path joins the probes. Here OL means open.',
      why: 'To read current, the loop’s current must pass through the meter, so the meter goes in series. Always turn POWER OFF before you change where the meter connects.',
      target: { control: 'probes', value: 'in_series' },
    },
    {
      id: 'pick_a_dc',
      anchor: ['ew.05.meter', 'ew.05.readouts'],
      do: 'Tap METER and pick A DC.',
      notice: 'The meter shows no number. Scroll the page to THE BENCH DOES NOT ALLOW THIS, under the display: it says “A DC reads current only through the A JACK”, and RED LEAD on the dock shows VΩ JACK.',
      why: 'The mode and the jack must match. On A DC the current goes in through the A JACK; through the VΩ JACK the meter cannot read current.',
      target: { control: 'meter', value: 'a_dc' },
    },
    {
      id: 'red_to_a',
      anchor: ['ew.05.red_lead', 'ew.05.readouts'],
      do: 'Tap RED LEAD and pick A JACK.',
      notice: 'The meter reads 0 mA. It is part of the loop now, but POWER is OFF, so no current flows.',
      why: 'Moving the red lead is part of connecting the meter, so it is done with POWER OFF, before the source comes on.',
      target: { control: 'red_lead', value: 'a_jack' },
    },
    {
      id: 'power_on_5ma',
      anchor: ['ew.05.power', 'ew.05.readouts'],
      do: 'Tap POWER and pick ON.',
      notice: 'The meter reads 5 mA: 5 V divided by 1 kΩ. All of the loop’s current passes through the meter.',
      why: 'Ohm’s law gives 5 V divided by 1 kΩ, which is 5 mA. The meter can show it only because it sits inside the loop with the red lead in the A JACK.',
      target: { control: 'power', value: 'on' },
    },
  ],
  task: [
    {
      id: 'e05_t1',
      text: 'With POWER ON, METER on V DC, the red lead in the VΩ JACK and PROBES on ACROSS SOURCE, the meter reads 5 V.',
      proof: ['e05_v_source'],
    },
    {
      id: 'e05_t2',
      text: 'With POWER OFF, set PROBES to IN SERIES, the red lead to the A JACK, METER to A DC and PARALLEL R2 to OUT, then turn POWER ON. The meter reads 5 mA.',
      proof: ['e05_a_series'],
    },
    {
      id: 'e05_t3',
      text: 'With POWER OFF, METER on Ω and PROBES on ACROSS RESISTOR, read R1 with PARALLEL R2 IN and then OUT: 500 Ω, then 1 kΩ.',
      proof: ['e05_ohm_r1_r2', 'e05_ohm_r1'],
    },
    {
      id: 'e05_t4',
      text: 'Pick a cable and read the cable’s pins on Ω or BEEP: each pin end to end, each pair of different pins, then each pin end to end again with FLEX ON. Find the cable with a pin that reads OL only when the cable is bent.',
      proof: ['e05_cable_through', 'e05_cable_apart', 'e05_cable_flex_drop'],
    },
  ],
};
