/**
 * Electronics Workbench lab: FOUR WORKED SCHEMATIC SHEETS. Pure data, node-loadable. The kit's tests draw and
 * solve these, and the bench builders copy their pattern. Each sheet is walked through in its comment.
 *
 * THE PATTERN (every bench does the same):
 *   1. Place each part at a whole-number `at` (its center). Read its pins with `pinsOf(part)` (sheet.ts header
 *      lists every kind's pin names and where they sit) and run each wire between pins as an orthogonal polyline
 *      whose FIRST and LAST points are pins (or a point on another wire of the same net, for a T).
 *   2. Give every wire the net it belongs to. One net = one conductor; the reference symbol sits ON a wire of the
 *      reference net. A T (a wire ending on another wire's path, or on a pin a wire already reaches) gets its dot
 *      by itself (`junctions`); a crossing of two nets gets none.
 *   3. Tags, arrows and probes sit on a wire or a pin, with the engine's numbers formatted by engine/fmt.ts.
 *   4. `sheetProblems(sheet)` must be [] and `labelClashes(layoutSheet(sheet, 359, h, 1))` must be [] for every
 *      panel height the bench uses: the tests below prove both for these four sheets.
 *
 * Values here are written as the readouts print them (fmt.ts: "1 kΩ", "3.333 V", "6.667 mA"). A bench builds its
 * sheet from the settings, so the words change with the controls; these are fixed examples.
 */
import type { Sheet } from './sheet.ts';

/**
 * (a) LESSON 2'S LOOP: a 5 V source V1, a switch S1 (closed), a 1 kΩ resistor R1, and the reference point.
 *
 *     V1 stands on the left (plus up at (2, 2), minus down at (2, 4)). Wire `w1` leaves V1's + terminal, goes up
 *     to the top rail and right to the switch's pin a (4, 1). Wire `w2` runs from the switch's pin b (6, 1) to
 *     the top of R1 (R1 is turned 90°, so its pin a is at (9, 2)). Wire `w3` is the return: from the bottom of R1
 *     (9, 4) down to the bottom rail, left, and up to V1's − terminal (2, 4).
 *     The reference symbol's pin is at (5, 5), ON the return wire: that is a T, so a dot appears there by itself.
 *     Tags: the top rail reads 5 V and the return 0 V (measured from REF). Arrows: conventional current leaves
 *     V1's + terminal along w1 and comes back along w3 (dir 1 = the way each wire's points run).
 *     The solver: toCircuit(SAMPLE_LOOP, LOOP_VALUES, 'ref') then solveDc gives 5 mA through R1.
 */
export const SAMPLE_LOOP: Sheet = {
  cols: 12,
  rows: 7,
  parts: [
    { id: 'v1', kind: 'source_dc', at: { x: 2, y: 3 }, name: 'V1', value: '5 V' },
    { id: 's1', kind: 'switch', at: { x: 5, y: 1 }, name: 'S1', closed: true },
    { id: 'r1', kind: 'resistor', at: { x: 9, y: 3 }, rot: 90, name: 'R1', value: '1 kΩ' },
    { id: 'ref', kind: 'reference', at: { x: 5, y: 6 } },
  ],
  wires: [
    { id: 'w1', net: 'top', look: 'live', pts: [{ x: 2, y: 2 }, { x: 2, y: 1 }, { x: 4, y: 1 }] },
    { id: 'w2', net: 'mid', look: 'live', pts: [{ x: 6, y: 1 }, { x: 9, y: 1 }, { x: 9, y: 2 }] },
    { id: 'w3', net: 'ref', look: 'live', pts: [{ x: 9, y: 4 }, { x: 9, y: 5 }, { x: 2, y: 5 }, { x: 2, y: 4 }] },
  ],
  tags: [
    { at: { x: 7.5, y: 1 }, text: '5 V', kind: 'volts', side: 'above' },
    { at: { x: 7.5, y: 5 }, text: '0 V', kind: 'volts', side: 'below' },
  ],
  arrows: [
    { wire: 'w1', dir: 1, label: '5 mA' },
    { wire: 'w3', dir: 1 },
  ],
};
export const LOOP_VALUES = { v1: { volts: 5 }, r1: { ohms: 1000 } } as const;

/**
 * (b) LESSON 4'S LOADED DIVIDER: 10 V across R1 and R2 (1 kΩ each) in series; a 1 kΩ load RL across R2; the
 *     output terminal OUT on the middle node.
 *
 *     V1 on the left feeds the top rail (`top`) into R1, drawn flat. The middle node (`mid`) is ONE straight wire
 *     from R1's pin b (6, 1) to the OUT terminal (14, 1). R2 hangs from it at x 8 and RL at x 11: each hanging
 *     lead (`w_r2`, `w_rl`) starts ON the mid wire, so both T points get their dots by themselves. The return
 *     (`ref`) runs along the bottom; R2's lower lead joins it at (8, 5) (another T) and the reference symbol
 *     sits on it at (5, 5).
 *     The solver: R2 parallel RL is 500 Ω, so OUT reads 3.333 V and V1 supplies 6.667 mA (spec Lesson 4).
 */
export const SAMPLE_DIVIDER: Sheet = {
  cols: 16,
  rows: 7,
  parts: [
    { id: 'v1', kind: 'source_dc', at: { x: 2, y: 3 }, name: 'V1', value: '10 V' },
    { id: 'r1', kind: 'resistor', at: { x: 5, y: 1 }, name: 'R1', value: '1 kΩ' },
    { id: 'r2', kind: 'resistor', at: { x: 8, y: 3 }, rot: 90, name: 'R2', value: '1 kΩ' },
    { id: 'rl', kind: 'resistor', at: { x: 11, y: 3 }, rot: 90, name: 'RL', value: '1 kΩ' },
    { id: 'out', kind: 'terminal', at: { x: 14, y: 1 }, name: 'OUT' },
    { id: 'ref', kind: 'reference', at: { x: 5, y: 6 } },
  ],
  wires: [
    { id: 'w_top', net: 'top', pts: [{ x: 2, y: 2 }, { x: 2, y: 1 }, { x: 4, y: 1 }] },
    { id: 'w_mid', net: 'mid', pts: [{ x: 6, y: 1 }, { x: 14, y: 1 }] },
    { id: 'w_r2', net: 'mid', pts: [{ x: 8, y: 1 }, { x: 8, y: 2 }] },
    { id: 'w_rl', net: 'mid', pts: [{ x: 11, y: 1 }, { x: 11, y: 2 }] },
    { id: 'w_bot', net: 'ref', pts: [{ x: 2, y: 4 }, { x: 2, y: 5 }, { x: 11, y: 5 }, { x: 11, y: 4 }] },
    { id: 'w_r2b', net: 'ref', pts: [{ x: 8, y: 4 }, { x: 8, y: 5 }] },
  ],
  tags: [
    { at: { x: 12.5, y: 1 }, text: '3.333 V', kind: 'volts', side: 'above' },
    { at: { x: 3.5, y: 5 }, text: '0 V', kind: 'volts', side: 'below' },
  ],
  arrows: [{ wire: 'w_top', dir: 1, label: '6.667 mA' }],
};
export const DIVIDER_VALUES = { v1: { volts: 10 }, r1: { ohms: 1000 }, r2: { ohms: 1000 }, rl: { ohms: 1000 } } as const;

/**
 * (c) A NON-INVERTING OP-AMP STAGE (Lesson 14, Case B): gain 1 + Rf ÷ Rg = 2, rails ±5 V.
 *
 *     The signal source V1 (AC, its − side on the reference) feeds the coupling capacitor C1 along the input row
 *     y 2; TP1 marks the source side. The + input node runs from C1 to U1's + input (8, 2); TP2 marks it, and Rb
 *     hangs from it to the reference. Rb is there because C1 blocks DC: without a resistor to the reference the +
 *     input would have no DC path at all (a real stage always has one).
 *     U1 is drawn as schematics draw a non-inverting stage: + input on top (rot 0, no flip). Its rails are wired
 *     to TERMINALS named "+5 V" and "−5 V" (a terminal is a port: two terminals with the same name are one node).
 *     The output (12, 3) runs right through TP3 to the OUT terminal; the feedback leaves it at (13, 3), comes down
 *     and back left through Rf to the − input's node N (8, 6), and Rg runs from N to the reference.
 *     The reference net is drawn with ONE reference symbol at (4, 7): V1's return, Rb's return and Rg's return all
 *     reach its pin, so the dots at (4, 5) and (4, 6) come by themselves.
 *     The scope probe touches TP3 and its reference clip sits on the reference wire: the clip on REF, as the
 *     bench requires.
 *     toCircuit lists U1, C1 and V1 as skipped: the DC solver does not model them (the op-amp engine does).
 */
export const SAMPLE_OPAMP: Sheet = {
  cols: 17,
  rows: 8,
  parts: [
    { id: 'v1', kind: 'source_ac', at: { x: 1, y: 3 }, name: 'V1', value: '1 kHz' },
    { id: 'tp1', kind: 'test_point', at: { x: 2, y: 2 }, name: 'TP1' },
    { id: 'c1', kind: 'capacitor', at: { x: 4, y: 2 }, name: 'C1', value: '1 µF' },
    { id: 'rb', kind: 'resistor', at: { x: 6, y: 4 }, rot: 90, name: 'Rb', value: '100 kΩ' },
    { id: 'tp2', kind: 'test_point', at: { x: 7, y: 2 }, name: 'TP2' },
    { id: 'u1', kind: 'opamp', at: { x: 10, y: 3 }, name: 'U1' },
    { id: 'vpos', kind: 'terminal', at: { x: 10, y: 1 }, name: '+5 V' },
    { id: 'vneg', kind: 'terminal', at: { x: 10, y: 5 }, name: '−5 V' },
    { id: 'rf', kind: 'resistor', at: { x: 10, y: 6 }, name: 'Rf', value: '10 kΩ' },
    { id: 'rg', kind: 'resistor', at: { x: 6, y: 6 }, name: 'Rg', value: '10 kΩ' },
    { id: 'tp3', kind: 'test_point', at: { x: 14, y: 3 }, name: 'TP3' },
    { id: 'out', kind: 'terminal', at: { x: 15, y: 3 }, name: 'OUT' },
    { id: 'ref', kind: 'reference', at: { x: 4, y: 7 } },
  ],
  wires: [
    { id: 'w_in', net: 'src', pts: [{ x: 1, y: 2 }, { x: 3, y: 2 }] },
    { id: 'w_plus', net: 'plus', pts: [{ x: 5, y: 2 }, { x: 8, y: 2 }] },
    { id: 'w_rb', net: 'plus', pts: [{ x: 6, y: 2 }, { x: 6, y: 3 }] },
    { id: 'w_vp', net: 'vpos', pts: [{ x: 10, y: 2 }, { x: 10, y: 1 }] },
    { id: 'w_vn', net: 'vneg', pts: [{ x: 10, y: 4 }, { x: 10, y: 5 }] },
    { id: 'w_out', net: 'out', pts: [{ x: 12, y: 3 }, { x: 15, y: 3 }] },
    { id: 'w_fb', net: 'out', pts: [{ x: 13, y: 3 }, { x: 13, y: 6 }, { x: 11, y: 6 }] },
    { id: 'w_n', net: 'minus', pts: [{ x: 8, y: 4 }, { x: 8, y: 6 }, { x: 9, y: 6 }] },
    { id: 'w_rg', net: 'minus', pts: [{ x: 7, y: 6 }, { x: 8, y: 6 }] },
    { id: 'w_v1', net: 'ref', pts: [{ x: 1, y: 4 }, { x: 1, y: 5 }, { x: 4, y: 5 }] },
    { id: 'w_rbr', net: 'ref', pts: [{ x: 6, y: 5 }, { x: 4, y: 5 }, { x: 4, y: 6 }] },
    { id: 'w_rgr', net: 'ref', pts: [{ x: 5, y: 6 }, { x: 4, y: 6 }] },
  ],
  probes: [
    { at: { x: 14, y: 3 }, lead: 'scope', label: 'CH1' },
    { at: { x: 2, y: 5 }, lead: 'clip' },
  ],
};

/** The op-amp stage's resistors, for a caller that solves its DC bias (the op-amp itself is the op-amp engine's). */
export const OPAMP_VALUES = { rb: { ohms: 100_000 }, rf: { ohms: 10_000 }, rg: { ohms: 10_000 } } as const;

/**
 * (d) AN LED WITH ITS SERIES RESISTOR, ON THE BENCH SUPPLY (Lesson 12's 5 V, 330 Ω, LED lit).
 *
 *     The bench supply is the box on the left: its + post at (5, 3), its − post at (5, 5). `w_plus` runs from the
 *     + post to R1, `w_led` from R1 to the LED's anode (the LED is turned 90°: anode a at the top (10, 3), cathode
 *     k at the bottom (10, 5), so current runs down through it). `w_ret` brings the cathode back to the − post, and
 *     the reference symbol sits on it.
 *     The LED is 'lit' (rays, a non-color cue). Tags: 2 V at the anode (the LED's assumed forward drop measured
 *     from REF); the arrow carries 9.091 mA.
 */
export const SAMPLE_LED: Sheet = {
  cols: 13,
  rows: 7,
  parts: [
    { id: 'psu', kind: 'supply', at: { x: 3, y: 4 }, name: 'SUPPLY', value: '5 V' },
    { id: 'r1', kind: 'resistor', at: { x: 7, y: 3 }, name: 'R1', value: '330 Ω' },
    { id: 'd1', kind: 'led', at: { x: 10, y: 4 }, rot: 90, name: 'D1', look: 'lit' },
    { id: 'ref', kind: 'reference', at: { x: 7, y: 6 } },
  ],
  wires: [
    { id: 'w_plus', net: 'plus', pts: [{ x: 5, y: 3 }, { x: 6, y: 3 }] },
    { id: 'w_led', net: 'anode', pts: [{ x: 8, y: 3 }, { x: 10, y: 3 }] },
    { id: 'w_ret', net: 'ref', pts: [{ x: 10, y: 5 }, { x: 5, y: 5 }] },
  ],
  tags: [{ at: { x: 9, y: 3 }, text: '2 V', kind: 'volts', side: 'above' }],
  arrows: [{ wire: 'w_ret', dir: 1, label: '9.091 mA' }],
};
export const LED_VALUES = { psu: { volts: 5 }, r1: { ohms: 330 } } as const;

export const SAMPLES: Readonly<Record<string, Sheet>> = {
  loop: SAMPLE_LOOP,
  divider: SAMPLE_DIVIDER,
  opamp: SAMPLE_OPAMP,
  led: SAMPLE_LED,
};
