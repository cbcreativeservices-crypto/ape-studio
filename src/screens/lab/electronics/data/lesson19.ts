/**
 * Electronics Workbench Lab — Lesson 19, "Circuit boards and part
 * identification" (spec §10 Lesson 19; plan §4 row 19). Pure data, zero React.
 * Builder DATA-E (TAG DATAE), 2026-12-14.
 *
 * PAGE: bench (`interaction.kind: 'simulator'`), six dock controls. A drawn
 * generic two-layer low-voltage audio board (a small op-amp gain stage) with
 * its matching schematic. Six boards (A to F) are built from the same
 * schematic: one is good, five have one fault each. No commercial schematic,
 * no real part numbers, no photographs.
 *
 * ── THE STAGE (the engine builder matches this exactly) ─────────────────────
 * Non-inverting gain stage, gain 2, on a single +9 V supply, biased at 4.5 V.
 *   Part  Value                    Between (net names)            Job
 *   J1    IN connector             tip: IN, sleeve: 0V            signal in
 *   J2    OUT connector            tip: OUT, sleeve: 0V           signal out
 *   J3    POWER connector          pin 1: +9V, pin 2: 0V          from the bench supply
 *   C1    1 µF film (no polarity)  IN to IN_P                     input coupling
 *   R1    100 kΩ                   IN_P to BIAS                   holds U1's + input at the bias
 *   R2    10 kΩ                    IN_N to BIAS                   gain resistor
 *   R3    10 kΩ                    AMP_OUT to IN_N                feedback resistor; gain = 1 + R3/R2 = 2
 *   R4    10 kΩ                    +9V to BIAS                    bias divider, top
 *   R5    10 kΩ                    BIAS to 0V                     bias divider, bottom
 *   C2    100 nF ceramic           +9V (at U1 pin 7) to 0V        BYPASS capacitor, beside U1
 *   C3    10 µF electrolytic       + on BIAS, − (stripe) on 0V    steadies the bias
 *   C4    10 µF electrolytic       + on AMP_OUT, − on OUT         output coupling
 *   R6    100 kΩ                   OUT to 0V                      gives OUT a DC path to 0 V
 *   U1    op-amp, 8 pins           2 IN_N, 3 IN_P, 4 0V, 6 AMP_OUT, 7 +9V; pins 1, 5, 8 not connected
 *                                  (THIS board's pin map, shown in the KEY; a real chip's pins come from its data sheet)
 *   TP1   test point on +9V, beside U1 pin 7 (U1's supply pin)
 *   TP2   test point on BIAS
 *   TP3   test point on AMP_OUT, joined to U1 pin 6 by a BOTTOM-layer track
 *   TP4   test point on 0V (the meter's black lead and the scope's reference clip)
 * Layers: TOP = parts, most tracks, TP1 to TP4. BOTTOM = the 0 V plane (a wide
 * sheet of copper) plus the U1 pin 6 to TP3 track. Vias join the layers.
 * Net AMP_OUT runs U1 pin 6 → R3 pad (top) → via → bottom track → via → TP3 and
 * C4 +. Board D's crack is on that bottom track, between the R3 junction and TP3.
 *
 * POWER ON = the 9 V bench supply on J3 and a 1 kHz, 100 mV RMS test signal on J1.
 * Healthy DC: TP1 9 V, TP2 4.5 V, TP3 4.5 V, TP4 0 V. Healthy signal at TP3:
 * 200 mV RMS on top of the 4.5 V (gain 2; C3 counted as a short at 1 kHz).
 *
 * ── THE SIX BOARDS ─────────────────────────────────────────────────────────
 *   Board  Fault                                   Clue part (SELECT)   Visual clue
 *   A      R3 is 100 kΩ, not 10 kΩ (gain 11)       r3                   bands brown-black-YELLOW (10 kΩ is brown-black-orange)
 *   B      solder bridge, U1 pin 3 to pin 4        u1                   a solder blob across pins 3 and 4
 *   C      none (the good board)                   (none)               none
 *   D      open track, U1 pin 6 to TP3             tp3                  hairline crack, BOTTOM layer only
 *   E      C2 missing (no bypass capacitor)        c2                   C2's two pads empty
 *   F      C3 fitted backward                      c3                   C3's stripe on the pad marked +
 *
 * TOOL readings. Ω is taken with POWER OFF only (refused while ON) and reads
 * across the spot that SELECT picks; readings are shown once settled, with no
 * path through U1 or any capacitor (all read as open on Ω):
 *   SELECT  Ω spot (readout label)                A        B          C        D     E        F
 *   r3      across R3's two pads                  100 kΩ   10 kΩ      10 kΩ    10 kΩ 10 kΩ    10 kΩ
 *   c2      across C2's two pads (+9V to 0V)      20 kΩ    19.09 kΩ   20 kΩ    20 kΩ 20 kΩ    20 kΩ
 *   c3      C3's striped (−) lead to TP2          10 kΩ    9.091 kΩ   10 kΩ    10 kΩ 10 kΩ    0 Ω
 *   u1      U1 pin 3 to pin 4                     110 kΩ   0 Ω        110 kΩ   110 kΩ 110 kΩ  110 kΩ
 *   tp3     U1 pin 6 to TP3                       0 Ω      0 Ω        0 Ω      OL    0 Ω      0 Ω
 *   (20 kΩ = R4 + R5. 110 kΩ = R1 + R5. Board B: R5 ∥ R1 = 9.091 kΩ; R4 + 9.091 kΩ = 19.09 kΩ.)
 * V DC (TP3 to TP4), POWER ON:   A 4.5 V · B 0 V · C 4.5 V · D 0 V · E 4.5 V · F 4.5 V.  POWER OFF: 0 V.
 *   (B: U1's + input held at 0 V, so the output goes to the bottom rail, 0 V; TP2 falls to 3.462 V
 *    because R1 and R2 + R3 now load BIAS: 9 × 6.25 k / 16.25 k. D: nothing drives TP3, so the meter's
 *    own 10 MΩ input pulls it to 0 V, as a real meter reads it (engine/board.ts, FX6 2026-12-15).
 *    A: the DC stays at 4.5 V; only the signal gain changes, 11 instead of 2.
 *    F: ideal capacitors in this model, so 4.5 V; no leakage is modeled.)
 * SCOPE (TP1, U1's supply pin, to TP4), POWER ON: a flat 9 V line on A, B, C, D, F.
 *   Board E: the 9 V line with small fast spikes while the test signal plays: a drawn
 *   illustration with NO scale and no numbers (the MODEL line says so). POWER OFF: flat 0 V.
 *
 * Refusals (DECISIONS build rules): BOARD is a circuit control, so its keys are
 *   locked while POWER is ON (the bench contract's lock; no state). TOOL Ω while
 *   POWER ON → e19_ohms_refused. Turning POWER ON while TOOL is Ω is refused the
 *   same way. SELECT, LAYER and SHOW work at any time.
 * SHOW: BOARD lights the selected part and every track of its net; SCHEMATIC
 *   shows the same part and net on the schematic; RETURN PATH is the board view
 *   with the selected part's net AND the way its current gets back to J3's 0 V
 *   (for C2: U1 pin 7 → C2 → 0 V plane → U1 pin 4, a short loop).
 *
 * START: board=c, layer=top, show=board, select=r3, tool=off, power=off.
 * TASK DONE WHEN: for each faulty board the page has seen its clue part
 *   selected together with its confirming reading, board by board:
 *     A: board=a, select=r3,  tool=ohms,  power=off   (reads 100 kΩ)
 *     B: board=b, select=u1,  tool=ohms,  power=off   (reads 0 Ω)
 *     D: board=d, select=tp3, tool=ohms,  power=off   (reads OL)
 *     E: board=e, select=c2,  tool=scope, power=on    (spikes on TP1)
 *     F: board=f, select=c3,  tool=ohms,  power=off   (reads 0 Ω)
 *   Unit `e19_board`. Only board E needs POWER ON (one POWER OFF moment after it).
 * KEEP for select_c2: show=board.
 * KEEP for return_path: select=c2.
 * KEEP for layer_bottom: show=return_path, select=c2.
 * KEEP for board_d: layer=bottom, power=off.
 * KEEP for select_tp3: board=d, layer=bottom, show=return_path (any value but schematic).
 * KEEP for ohms_tp3: board=d, select=tp3, power=off.
 */
import type { ElectronicsLessonDef } from '../labTypes';

export const LESSON_19: ElectronicsLessonDef = {
  id: 'e19_boards',
  num: 19,
  section: 'E',
  title: 'Circuit boards and part identification',
  purpose:
    'You’ll see how the parts on a schematic become parts, tracks and test points on a circuit board, and how a clue on the board and one reading lead you to a fault.',
  points: [
    'A reference designator is the label printed beside each part. It usually starts with a letter for the kind of part: R resistor, C capacitor, L inductor, D diode, Q transistor, U integrated circuit (a chip). Makers vary, so the parts list has the final word.',
    'Through-hole parts have leads that pass through holes in the board; surface-mount parts sit on pads on the surface. Tracks are the copper paths between parts. A via is a plated hole that joins a track on one layer to the other layer. A plane is a wide sheet of copper, often the 0 V return. A test point is a pad placed for measuring.',
    'Current always comes back to where it started. A bypass capacitor (a small capacitor from a chip’s supply pin to 0 V) sits close to that pin, so the chip’s quick bursts of current flow around a small loop. If the capacitor is far from the chip, the loop is long, and a long loop lets noise onto the supply and can make the circuit misbehave.',
    'The circuit’s own 0 V reference, often marked GND, is the circuit ground. The protective earth is the ground pin of a wall plug. They are different things: whether and where they meet is the designer’s choice, shown in the service documents. Good layout depends on the circuit, so no single grounding rule fits every board.',
    'A maker’s data sheet gives a part’s pin layout, the limits it must never exceed, and the conditions it is meant to run at. A replacement part is chosen from the data sheet and the parts list, never by how it looks.',
  ],
  figure: {
    caption:
      'A two-layer circuit board for a small op-amp (operational amplifier) stage, drawn from above, with its schematic. The board shows each part with its reference designator, the copper tracks, the vias, the 0 V plane on the bottom layer and four test points. A selected part lights up on the board and on the schematic.',
    key: [
      'R1 to R6: resistors',
      'C1 to C4: capacitors; C3 and C4 are electrolytic, with a stripe on the − lead',
      '+ on the board: where an electrolytic capacitor’s + lead goes',
      'U1: the op-amp chip. This board’s pins: 2 is the − input, 3 is the + input, 4 is 0 V, 6 is the output, 7 is +9 V',
      'J1 IN, J2 OUT, J3 POWER: the board’s connectors',
      'TP1 to TP4: test points. TP1 is +9 V, TP2 is the 4.5 V bias line, TP3 is U1’s output, TP4 is 0 V',
      'Ring with a dot: a via, a plated hole joining the two layers',
      'Shaded copper: the 0 V plane on the bottom layer',
      'Bright outline: the selected part and every track joined to it',
      'Bright loop: the return path, the way the current gets back to where it started',
      'R3’s bands: brown, black, orange means 1, 0 and three zeros, 10 kΩ. Yellow in the third place means four zeros, 100 kΩ. A selected resistor’s bands are also written in words.',
      'BOTTOM LAYER: drawn as seen through the board from above, so every part keeps its place',
    ],
  },
  model:
    'MODEL: ideal parts and an ideal op-amp whose output can reach 0 V and +9 V. The meter on V DC has a real meter’s 10 MΩ input. With POWER OFF, Ω readings are shown once they settle, with no path through U1 or any capacitor. Any spikes in the scope view are a drawing with no scale. On a real board, a missing bypass capacitor may show nothing at this light load, or it may let the chip break into oscillation (a fast, unwanted swing of its own). The drawn spikes stand for that oscillation. A real board reads a little differently.',
  interaction: {
    kind: 'simulator',
    unit: 'e19_board',
    intro:
      'Six boards are built from the same schematic. One is good, and each of the others has one fault. For each faulty board, find the clue on the board, select the part where you see it, then take the one reading that confirms the fault.',
    controls: [
      {
        id: 'select',
        label: 'SELECT',
        range: 'R3 / C2 / C3 / U1 / TP3',
        note: 'Lights a part on the board and on the schematic, with every track joined to it.',
      },
      {
        id: 'layer',
        label: 'LAYER',
        range: 'TOP / BOTTOM',
        note: 'Shows the board’s top copper layer or its bottom one. Vias join the two.',
      },
      {
        id: 'show',
        label: 'SHOW',
        range: 'BOARD / SCHEMATIC / RETURN PATH',
        note: 'BOARD and SCHEMATIC switch the drawing. RETURN PATH also lights the path that current from the selected part takes back to where it started.',
      },
      {
        id: 'board',
        label: 'BOARD',
        range: 'A / B / C / D / E / F',
        note: 'Picks one of six boards built from the same schematic. Boards are changed only with POWER OFF.',
      },
      {
        id: 'tool',
        label: 'TOOL',
        range: 'OFF / Ω / V DC / SCOPE',
        note: 'Ω reads across the selected spot, with POWER OFF only. V DC reads TP3 against TP4 (0 V). SCOPE shows TP1, U1’s supply pin.',
      },
      {
        id: 'power',
        label: 'POWER',
        range: 'OFF / ON',
        note: 'Feeds the board 9 V from a bench supply and plays a 1 kHz test signal into J1.',
      },
    ],
    states: [
      {
        id: 'e19_good',
        label: 'Board C, the good board',
        caption:
          'Board C matches the schematic. With POWER ON, TP3 reads 4.5 V: half of the 9 V supply, set by R4 and R5 and passed through U1. Every Ω reading matches the schematic too.',
      },
      {
        id: 'e19_a_found',
        label: 'Board A: wrong resistor',
        caption:
          'R3’s bands read brown, black, yellow: 100 kΩ. The schematic says 10 kΩ (brown, black, orange). Ω across R3 reads 100 kΩ. With POWER ON, TP3 still reads 4.5 V, so a DC reading would miss this fault: the stage’s gain (how many times it multiplies the signal) is 11 instead of 2.',
      },
      {
        id: 'e19_b_found',
        label: 'Board B: solder bridge',
        caption:
          'A blob of solder joins U1’s pin 3 (+ input) to pin 4 (0 V). Ω from pin 3 to pin 4 reads 0 Ω; board C reads 110 kΩ there, through R1 (100 kΩ) and R5 (10 kΩ). With POWER ON, TP3 reads 0 V instead of 4.5 V (a real op-amp’s output stops a little above 0 V).',
      },
      {
        id: 'e19_d_found',
        label: 'Board D: open track',
        caption:
          'On the bottom layer, the track from U1’s pin 6 to TP3 has a hairline crack. Ω from pin 6 to TP3 reads OL (an open circuit), where board C reads 0 Ω. With POWER ON, V DC at TP3 reads 0 V, where board C reads 4.5 V: nothing drives TP3, so the meter’s own input pulls it to 0 V.',
      },
      {
        id: 'e19_e_found',
        label: 'Board E: missing bypass capacitor',
        caption:
          'C2’s pads beside U1 are empty. With POWER OFF, Ω across those pads reads 20 kΩ, the same as board C, and with POWER ON TP3 still reads 4.5 V: the meter cannot see a missing bypass capacitor. The scope on TP1 shows small fast spikes on the 9 V line; board C shows a clean line.',
      },
      {
        id: 'e19_f_found',
        label: 'Board F: capacitor fitted backward',
        caption:
          'C3’s stripe marks its − lead, and that lead sits on the pad marked +. Ω from the striped lead to TP2 reads 0 Ω: the − lead is on the bias line, the 4.5 V point that TP2 measures. On board C the same reading is 10 kΩ. A real electrolytic capacitor fitted backward can leak, heat up and fail. If you find one on a board that has been powered, stop work, switch the power off and leave it off, and report it.',
      },
      {
        id: 'e19_return_c2',
        label: 'Return path from C2',
        caption:
          'The lit loop runs from U1’s pin 7 through C2, into the 0 V plane and back to U1’s pin 4. C2 sits right beside U1, so the loop is small and the chip’s quick current stays close to the chip.',
      },
      {
        id: 'e19_return_open',
        label: 'Return path broken by the crack',
        caption:
          'On board D the crack leaves TP3’s return loop open: the copper between U1 and TP3 is broken, so no current can flow around the loop, and no return path is lit.',
      },
      {
        id: 'e19_fault_search',
        label: 'A board with one fault',
        caption:
          'This board has one fault. Look for its clue on the top and bottom layers, select the part where you see it, then take the one reading that confirms the fault. The BOARD C readout shows what the good board reads at the same spot.',
      },
      {
        id: 'e19_ohms_refused',
        label: 'Ω refused with POWER ON',
        caption: 'The meter shows no Ω reading while the board is powered.',
        alert:
          'The bench will not take an Ω reading while POWER is ON. On a powered board a resistance reading means nothing and can damage the meter. Tap POWER and pick OFF first.',
      },
    ],
  },
  task: [
    {
      id: 'e19_t1',
      text: 'On BOARD A, find the clue on the board, select the part where you see it, and take the Ω reading that confirms the fault, with POWER OFF.',
      proof: ['e19_a_found'],
    },
    {
      id: 'e19_t2',
      text: 'On BOARD B and then on BOARD F, find each clue, select the part where you see it, and take the Ω reading that confirms the fault, with POWER OFF.',
      proof: ['e19_b_found', 'e19_f_found'],
    },
    {
      id: 'e19_t3',
      text: 'On BOARD D, look on both layers for the clue, select the spot where you see it, and take the Ω reading that confirms the fault, with POWER OFF.',
      proof: ['e19_d_found'],
    },
    {
      id: 'e19_t4',
      text: 'On BOARD E, find what is missing, select it, and take the SCOPE reading that confirms it, with POWER ON.',
      proof: ['e19_e_found'],
    },
  ],
  checks: [
    {
      id: 'e19_q1',
      prompt: 'A board has a part labeled U4. What is U4 most likely to be?',
      choices: [
        {
          id: 'a_resistor',
          text: 'A resistor.',
          why: 'A resistor’s label usually starts with R. The parts list confirms what each label means on a given board.',
        },
        {
          id: 'b_test_point',
          text: 'A test point.',
          why: 'Test points are usually labeled TP. U usually marks an integrated circuit.',
        },
        {
          id: 'c_chip',
          text: 'An integrated circuit (a chip).',
          why: 'Right. U usually marks an integrated circuit. Makers vary, so the parts list has the final word.',
        },
      ],
      correctId: 'c_chip',
    },
    {
      id: 'e19_q2',
      prompt:
        'A part’s data sheet has two tables: limits the part must never exceed, and the conditions it is meant to run at. In what range should a circuit run the part?',
      choices: [
        {
          id: 'a_conditions',
          text: 'Inside the conditions it is meant to run at.',
          why: 'Right. The maker promises the part works as described inside its operating conditions. The limits are not a target: they mark where damage can start, so the part should never reach them.',
        },
        {
          id: 'b_at_limits',
          text: 'Right at the limits, to get the most out of the part.',
          why: 'At the limits the part can be damaged, and the maker does not promise it works as described there. The limits are never a target.',
        },
        {
          id: 'c_below_limits',
          text: 'Anywhere below the limits; the other table is only a suggestion.',
          why: 'Between the operating conditions and the limits, the maker does not promise the part works as described. The circuit is designed to stay inside the operating conditions.',
        },
      ],
      correctId: 'a_conditions',
    },
    {
      id: 'e19_q3',
      prompt: 'The board’s 0 V line is marked GND. Is GND the protective earth (the ground pin of a wall plug)?',
      choices: [
        {
          id: 'a_yes',
          text: 'Yes: GND on any board is wired to the plug’s ground pin.',
          why: 'GND on a board is the circuit’s own reference point. The protective earth is a separate protective path. They are never assumed to be the same thing.',
        },
        {
          id: 'b_not_by_itself',
          text: 'Not by itself: the service documents show whether they join.',
          why: 'Right. GND is the circuit’s own reference. Whether and where it joins the chassis and the protective earth is the designer’s choice, and the service documents show it.',
        },
        {
          id: 'c_never',
          text: 'No, and the two must never be connected anywhere in a product.',
          why: 'Many designs join circuit ground to the chassis and the protective earth at a place the designer chose. Neither “always joined” nor “never joined” is a rule; the documents for that product decide.',
        },
      ],
      correctId: 'b_not_by_itself',
    },
  ],
  checkUnit: 'e19_check',
  takeaway:
    'A schematic shows what connects to what; the board shows where. Find the clue on the board, take the one reading that confirms it, and choose any replacement from the data sheet and the parts list, never by looks.',
  glossary: ['Capacitor', 'Resistance', 'Short circuit', 'Open circuit', 'Chassis Ground', 'Safety ground'],
  details: [
    {
      title: 'Reading a data sheet',
      body: [
        'Check the exact part name and the revision date first, so you know the pages match the part in your hand.',
        'The pin layout drawing shows which pin is which. It also says which side of the part you are looking at. The limits table gives values the part must never exceed. The operating conditions table gives the range it is meant to run in.',
        'A product’s service documents add the schematic, the parts list and the readings each test point should show.',
      ],
    },
    {
      title: 'Why a meter misses a missing bypass capacitor',
      body: [
        'On V DC a meter shows an average. A bypass capacitor’s job is to handle very fast changes in the chip’s current, which the average smooths away.',
        'A scope draws the voltage as it changes, so it can show fast spikes that the meter averages out. The empty pads and the parts list are still the first clue.',
      ],
    },
    {
      title: 'Signs of a failed part',
      body: [
        'Some parts show that they have failed: a resistor darkened or cracked by heat, an electrolytic capacitor with a domed or leaking top, a brown patch on the board under a hot part.',
        'A sign like this means stop work, switch the power off and leave the board unplugged, and report it. The cause is found before the board is powered again.',
      ],
    },
    {
      title: 'Readings taken on a board',
      body: [
        'A resistance reading taken on a board includes every path between the two probes, not only the part you meant to measure.',
        'On board C, Ω across C2’s pads reads 20 kΩ, not OL, even though C2 passes no steady current: the meter finds a path through R4 and R5. A reading that differs from that 20 kΩ can point to a fault somewhere else on the board.',
      ],
    },
  ],
  tour: [
    {
      id: 't_board',
      anchor: ['ew.19.drawing', 'ew.19.key'],
      says: 'The drawing is a two-layer circuit board for a small op-amp stage. The KEY names every mark on it, from the R and C labels to the via, a plated hole that joins the two layers.',
    },
    {
      id: 't_views',
      anchor: ['ew.19.select', 'ew.19.show', 'ew.19.layer'],
      says: 'SELECT lights a part and its tracks. SHOW switches between the board, the schematic and the return path. LAYER flips the board between its top and bottom copper.',
    },
    {
      id: 't_boards',
      anchor: ['ew.19.board', 'ew.19.power'],
      says: 'BOARD picks one of six boards built from the same schematic: one good, five with one fault each. POWER feeds 9 V (volts) and a test signal. Boards change only with POWER OFF.',
    },
    {
      id: 't_tool',
      anchor: ['ew.19.tool', 'ew.19.readouts'],
      says: 'TOOL picks the reading: Ω (ohms, resistance) across the selected spot with POWER OFF, V DC (direct current: steady volts) at TP3, or the SCOPE on TP1. The readout shows each number beside its name.',
    },
  ],
  introduces: ['drawing', 'key', 'select', 'show', 'layer', 'board', 'power', 'tool', 'readouts'],
  walkthrough: [
    {
      id: 'select_c2',
      anchor: ['ew.19.select', 'ew.19.drawing'],
      do: 'Tap SELECT and pick C2.',
      notice: 'C2, a 100 nF (nanofarad) capacitor, lights up right beside U1, with its two connections: one to U1’s +9 V pin (pin 7), one to 0 V.',
      why: 'C2 is the bypass capacitor. It holds a little charge right beside U1, ready for the chip’s quick bursts of current.',
      target: { control: 'select', value: 'c2' },
    },
    {
      id: 'return_path',
      anchor: ['ew.19.show', 'ew.19.drawing'],
      do: 'Tap SHOW and pick RETURN PATH.',
      notice: 'A loop lights up from U1’s pin 7 through C2, into the 0 V plane and back to U1’s pin 4. The loop is short because C2 sits beside U1.',
      why: 'Current always comes back to where it started. A short loop keeps the chip’s quick current close to the chip; a long loop lets noise onto the supply.',
      target: { control: 'show', value: 'return_path' },
    },
    {
      id: 'layer_bottom',
      anchor: ['ew.19.layer', 'ew.19.drawing'],
      do: 'Tap LAYER and pick BOTTOM.',
      notice: 'The bottom layer is mostly one wide sheet of copper, the 0 V plane, with one track. The lit return path from C2 runs through that plane.',
      why: 'Two layers give tracks room to cross. Vias carry a connection from one layer to the other, and the plane gives return current a wide, short path.',
      target: { control: 'layer', value: 'bottom' },
    },
    {
      id: 'board_d',
      anchor: ['ew.19.board', 'ew.19.drawing'],
      do: 'Tap BOARD and pick D.',
      notice: 'On board D’s bottom layer, the track from U1’s pin 6 to TP3 has a hairline crack.',
      why: 'A cracked track is an open circuit: the copper no longer joins its two ends. The crack is easy to miss if you look only at the top layer.',
      target: { control: 'board', value: 'd' },
    },
    {
      id: 'select_tp3',
      anchor: ['ew.19.select', 'ew.19.drawing'],
      do: 'Tap SELECT and pick TP3.',
      notice: 'TP3’s track lights up from TP3 toward U1’s pin 6, and the light stops at the crack.',
      why: 'Lighting a part’s tracks shows everything that should be joined to it. Where the light stops short, the copper is broken.',
      target: { control: 'select', value: 'tp3' },
    },
    {
      id: 'ohms_tp3',
      anchor: ['ew.19.tool', 'ew.19.readouts'],
      do: 'Tap TOOL and pick Ω.',
      notice: 'Ω from U1’s pin 6 to TP3 reads OL (over limit): no connection. On board C the same reading is 0 Ω.',
      why: 'The crack was the clue, and OL confirms that the track is open. A reading backs up what your eyes found.',
      target: { control: 'tool', value: 'ohms' },
    },
  ],
};
