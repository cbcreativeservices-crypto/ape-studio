/**
 * Electronics Workbench Lab, Lesson 11: "Passive filters" (spec §8 Lesson 11;
 * plan §4 row 11). Pure data, zero React.
 *
 * Bench: an ideal test signal source (0 Ω) drives one resistor R and one
 * capacitor C in series. TYPE picks which part the output is taken across:
 * the capacitor (LOW-PASS) or the resistor (HIGH-PASS). LOAD 10 kΩ sits
 * across the output. Display: a response graph, level in dB against
 * frequency, 20 Hz to 20 kHz on a log axis, with a dot at FREQ. Readouts
 * CUTOFF, LEVEL (dB, output against input), PHASE (degrees, + = output ahead).
 * No POWER key: the test signal always runs (as Lesson 8), so nothing here is
 * refused while POWER is ON.
 *
 * Formulas (calculator rcCutoff for fc; the rest is first-order RC):
 *   unloaded fc = 1 ÷ (2π R C); loaded: R becomes R ∥ RL for the cutoff, and the
 *   low-pass pass band is RL ÷ (R + RL) (Thevenin). High-pass loaded: the
 *   capacitor feeds R ∥ RL, so the cutoff uses R ∥ RL and the level far above
 *   the cutoff stays 1 (0.00 dB).
 *   low-pass |H| = g ÷ √(1 + (f/fc)²), phase −atan(f/fc);
 *   high-pass |H| = (f/fc) ÷ √(1 + (f/fc)²), phase 90° − atan(f/fc).
 *
 * Numbers for R 1 kΩ, C 100 nF (checked with engine/fmt.ts):
 *   CUTOFF 1.592 kHz (1591.55 Hz in the details card only);
 *   at the cutoff: 0.7071 of the input, LEVEL −3.01 dB, PHASE −45.0° (LP) /
 *   +45.0° (HP); LP 20 Hz 0.00 dB −0.7°; LP 10 kHz −16.07 dB; LP 20 kHz
 *   −22.01 dB (−85.5°); HP 20 Hz −38.02 dB; HP 20 kHz −0.03 dB (+4.5°).
 *   LOAD 10 kΩ, LP: pass band 0.9091 (−0.83 dB; 20 Hz reads −0.83 dB), CUTOFF
 *   1.751 kHz (909.1 Ω × 100 nF), at 1.751 kHz LEVEL −3.84 dB, PHASE −45.0°.
 *   LOAD 10 kΩ, HP: CUTOFF 1.751 kHz, 20 kHz −0.03 dB.
 *   Other parts, LOAD OPEN: 10 kΩ + 100 nF 159.2 Hz; 1 kΩ + 10 nF 15.92 kHz;
 *   10 kΩ + 10 nF 1.592 kHz.
 * FREQ's stop sits at the CUTOFF of the parts and LOAD chosen (it moves to
 * 1.751 kHz with LOAD 10 kΩ).
 *
 * VIEW CIRCUIT shows the circuit over the graph; VIEW WAVES shows a scope (CH1 IN,
 * CH2 OUT at FREQ) over the graph. The graph is always on screen.
 *
 * START: type=high_pass, freq=100, r=r1k, c=c100n, load=open, view=circuit.
 *
 * TASK DONE WHEN all have been seen (any order), with r=r1k, c=c100n:
 *   (a) load=open, type=high_pass, freq within 4 % of 1592;
 *   (b) load=open, type=low_pass, freq within 4 % of 1592;
 *   (c) load=open, type=low_pass, freq ≥ 10000;
 *   (d) load=r10k, type=low_pass (any freq).
 *
 * KEEP for freq_cutoff: type=high_pass, r=r1k, c=c100n, load=open
 * KEEP for type_low_pass: freq=1592, r=r1k, c=c100n, load=open
 * KEEP for view_waves: type=low_pass, freq=1592, r=r1k, c=c100n, load=open
 * KEEP for freq_20k: type=low_pass, r=r1k, c=c100n, load=open
 * KEEP for freq_20: type=low_pass, r=r1k, c=c100n, load=open
 * KEEP for load_10k: type=low_pass, r=r1k, c=c100n, freq=20, view=circuit (FX4, CG-3-004)
 */
import type { ElectronicsLessonDef } from '../labTypes';

export const LESSON_11: ElectronicsLessonDef = {
  id: 'e11_filters',
  num: 11,
  section: 'C',
  title: 'Passive filters',
  purpose:
    'One resistor and one capacitor make the simplest filter: a circuit that passes some frequencies and holds back others. You’ll see how the same two parts make a low-pass or a high-pass filter, what sets the cutoff frequency, and why the equipment a filter feeds changes the filter’s response.',
  points: [
    'A resistor and a capacitor in series make a first-order filter (the simplest kind: one capacitor sets how the level changes with frequency). With the output taken across the capacitor, it is a low-pass filter, which passes low frequencies. With the output taken across the resistor, it is a high-pass filter.',
    'The cutoff frequency (the cutoff, for short) is 1 ÷ (2π × R × C): 1.592 kHz for 1 kΩ and 100 nF. At the cutoff the output is 0.7071 of the input, 3.01 decibels down (−3.01 dB). Its phase shift (how far the output’s wave runs behind or ahead of the input’s, in degrees: one whole cycle is 360°) is −45.0° for the low-pass and +45.0° for the high-pass.',
    'Far past the cutoff, on the side the filter holds back, the level falls about 6 dB for each doubling of frequency away from the cutoff (each halving, on a high-pass). A doubling of frequency is called an octave, so this is about 6 dB per octave.',
    'A load changes both the level and the cutoff. With a 10 kΩ load, the 1 kΩ and 100 nF low-pass passes 0.9091 of the input (−0.83 dB), and its cutoff moves up to 1.751 kHz.',
    'This is the circuit behind a simple filter; the EQ Lab teaches how filters sound. A loudspeaker is not a plain resistor, so a speaker crossover (the filters that split frequencies between a woofer and a tweeter) is only mentioned here, not modeled. A coupling capacitor (one that passes the signal on to the next circuit and blocks DC) and the input it feeds form this same high-pass: its cutoff frequency sets how low the bass reaches.',
  ],
  figure: {
    caption:
      'A test signal source feeds a resistor and a capacitor in series. The output is taken across the capacitor (LOW-PASS) or across the resistor (HIGH-PASS), with an optional 10 kΩ load. Under the circuit, a graph plots the output level in decibels against frequency from 20 Hz to 20 kHz, with a dot at the frequency picked. VIEW WAVES shows a scope in place of the circuit: the input and output waves at that frequency.',
    key: [
      'Circle with a wave: the test signal source',
      'Zigzag: the resistor R',
      'Two plates: the capacitor C',
      'OUT: the point where the output is read',
      'RL: the 10 kΩ load, when it is in',
      'REF: the reference point (0 V) of the circuit',
      'Curve: the output level at every frequency',
      'Dot: the frequency picked with FREQ',
      'Dashed line: 3.01 dB below the pass-band level (the level across the frequencies the filter passes), the level that marks the cutoff',
      'CH1 IN: the test signal’s wave over time',
      'CH2 OUT: the output’s wave over time',
      'Flags 1 and 2: where 0 V sits for CH1 and CH2',
    ],
  },
  model:
    'MODEL: an ideal resistor and capacitor driven by an ideal test signal source with no resistance of its own. Real parts sit only near their marked values.',
  interaction: {
    kind: 'simulator',
    unit: 'e11_filter',
    intro:
      'This bench is a filter made from one resistor and one capacitor. Sweep the frequency, swap which part the output is taken across, change the parts, and add a load (the input of whatever the filter feeds) to see how it changes the response.',
    controls: [
      {
        id: 'type',
        label: 'TYPE',
        range: 'LOW-PASS / HIGH-PASS',
        note: 'Which part the output is taken across: the capacitor for LOW-PASS, the resistor for HIGH-PASS.',
      },
      {
        id: 'freq',
        label: 'FREQ',
        range: '20 Hz to 20 kHz on a log scale, with a stop at the cutoff',
        note: 'The frequency of the test signal. The dot on the graph shows it.',
      },
      { id: 'r', label: 'R', range: '1 kΩ / 10 kΩ', note: 'The resistor’s value.' },
      { id: 'c', label: 'C', range: '10 nF / 100 nF', note: 'The capacitor’s value.' },
      {
        id: 'load',
        label: 'LOAD',
        range: 'OPEN / 10 kΩ',
        note: 'Nothing on the output, or a 10 kΩ input across it.',
      },
      {
        id: 'view',
        label: 'VIEW',
        range: 'CIRCUIT / WAVES',
        note: 'What the display shows above the graph: the circuit, or a scope with the input and output waves at FREQ.',
      },
    ],
    states: [
      {
        id: 'e11_low_pass_cutoff',
        label: 'Low-pass at the cutoff',
        caption: 'At 1.592 kHz the output is 0.7071 of the input: LEVEL −3.01 dB, PHASE −45.0°. The output’s wave runs behind the input’s.',
      },
      {
        id: 'e11_high_pass_cutoff',
        label: 'High-pass at the cutoff',
        caption:
          'At 1.592 kHz LEVEL reads −3.01 dB, the same as the low-pass at 1.592 kHz, but PHASE reads +45.0°: the output’s wave runs ahead of the input’s.',
      },
      {
        id: 'e11_low_pass_far',
        label: 'Low-pass far above the cutoff',
        caption:
          'At 10 kHz LEVEL reads −16.07 dB; at 20 kHz, −22.01 dB. Far above the cutoff, each doubling of the frequency drops the level by about 6 dB.',
      },
      {
        id: 'e11_low_pass_band',
        label: 'Low-pass far below the cutoff',
        caption: 'At 20 Hz LEVEL reads 0.00 dB and PHASE −0.7°: far below the cutoff the low-pass passes the signal almost unchanged.',
      },
      {
        id: 'e11_high_pass_low',
        label: 'High-pass far below the cutoff',
        caption: 'At 20 Hz LEVEL reads −38.02 dB: the high-pass holds back low frequencies.',
      },
      {
        id: 'e11_high_pass_band',
        label: 'High-pass far above the cutoff',
        caption: 'At 20 kHz LEVEL reads −0.03 dB and PHASE +4.5°: far above the cutoff the high-pass passes the signal almost unchanged.',
      },
      {
        id: 'e11_low_pass_above',
        label: 'Low-pass above the cutoff',
        caption:
          'Above the cutoff the low-pass holds the signal back. LEVEL reads lower than −3.01 dB, the level the dashed line marks at the cutoff. PHASE reads further below −45.0°, its value at the cutoff: the output’s wave runs further behind the input’s. The further FREQ moves up from the cutoff, the lower LEVEL falls and the further behind the wave runs.',
      },
      {
        id: 'e11_low_pass_below',
        label: 'Low-pass below the cutoff',
        caption:
          'Below the cutoff the low-pass lets the signal through. LEVEL reads higher than −3.01 dB, the level the dashed line marks at the cutoff. PHASE reads closer to zero than −45.0°, its value at the cutoff: the output’s wave is closer to being in step with the input’s (rising and falling together). The further FREQ moves down from the cutoff, the closer the output comes to the input.',
      },
      {
        id: 'e11_high_pass_below',
        label: 'High-pass below the cutoff',
        caption:
          'Below the cutoff the high-pass holds the signal back. LEVEL reads lower than −3.01 dB, the level the dashed line marks at the cutoff. PHASE reads further above +45.0°, its value at the cutoff: the output’s wave runs further ahead of the input’s. The further FREQ moves down from the cutoff, the lower LEVEL falls and the further ahead the wave runs.',
      },
      {
        id: 'e11_high_pass_above',
        label: 'High-pass above the cutoff',
        caption:
          'Above the cutoff the high-pass lets the signal through. LEVEL reads higher than −3.01 dB, the level the dashed line marks at the cutoff. PHASE reads closer to zero than +45.0°, its value at the cutoff: the output’s wave is closer to being in step with the input’s (rising and falling together). The further FREQ moves up from the cutoff, the closer the output comes to the input.',
      },
      {
        id: 'e11_low_pass_loaded',
        label: 'Low-pass with a 10 kΩ load',
        caption:
          'The pass-band level (the level across the frequencies the filter passes) drops to 0.9091 of the input (−0.83 dB) and CUTOFF moves up to 1.751 kHz. At 1.751 kHz LEVEL reads −3.84 dB, 3.01 dB below the loaded pass-band level, and PHASE −45.0°.',
      },
      {
        id: 'e11_high_pass_loaded',
        label: 'High-pass with a 10 kΩ load',
        caption:
          'CUTOFF moves up to 1.751 kHz, but far above the cutoff the level comes close to 0.00 dB, as with LOAD OPEN: at high frequencies the capacitor passes the signal straight to the output.',
      },
      {
        id: 'e11_loaded_parts',
        label: 'A load on other part values',
        caption:
          'The load across the output moves CUTOFF up: the cutoff now depends on R and the load in parallel, a smaller resistance than R alone. On LOW-PASS the load also lowers the pass-band level (the level across the frequencies the filter passes), so LEVEL there reads lower than with LOAD OPEN.',
      },
      {
        id: 'e11_same_product',
        label: '10 kΩ with 10 nF',
        caption: 'With R 10 kΩ and C 10 nF, CUTOFF reads 1.592 kHz, the same as with R 1 kΩ and C 100 nF: the cutoff depends on R × C, and both products are the same.',
      },
      {
        id: 'e11_other_parts',
        label: 'Other part values',
        caption: 'With R 10 kΩ and C 100 nF, CUTOFF moves down to 159.2 Hz. With R 1 kΩ and C 10 nF, CUTOFF moves up to 15.92 kHz.',
      },
    ],
  },
  checks: [
    {
      id: 'e11_q1',
      prompt: 'A 1 kΩ resistor and a 100 nF capacitor form a low-pass filter. What is the level at its 1.592 kHz cutoff, with no load?',
      choices: [
        {
          id: 'a_zero',
          text: '0.00 dB: the cutoff is where the filter starts to act.',
          why: 'The level is already falling well before the cutoff. At the cutoff it is 0.7071 of the input, −3.01 dB.',
        },
        {
          id: 'b_three',
          text: '−3.01 dB: 0.7071 of the input.',
          why: 'Right. At the cutoff the capacitor’s opposition equals the resistor’s, and the output is 1 ÷ √2 = 0.7071 of the input.',
        },
        {
          id: 'c_six',
          text: '−6.02 dB: half of the input.',
          why: 'Half the input would mean the two parts share the voltage like two equal resistors. A capacitor’s voltage is out of step with the resistor’s, so at the cutoff the output is 0.7071 of the input, −3.01 dB.',
        },
      ],
      correctId: 'b_three',
    },
    {
      id: 'e11_q2',
      prompt: 'The same resistor and capacitor are rewired so the output is taken across the resistor instead of the capacitor. What do you have now?',
      choices: [
        {
          id: 'a_high_pass',
          text: 'A high-pass filter with the same 1.592 kHz cutoff.',
          why: 'Right. The cutoff depends only on R × C, and taking the output across the resistor passes the high frequencies instead of the low ones.',
        },
        {
          id: 'b_low_higher',
          text: 'A low-pass filter with a cutoff higher than 1.592 kHz.',
          why: 'Which part the output is taken across decides which frequencies pass. Across the resistor, high frequencies pass. R × C, and so the cutoff, is unchanged.',
        },
        {
          id: 'c_nothing',
          text: 'No filter: the output now just follows the input.',
          why: 'The capacitor is still in the path, and its opposition still changes with frequency. With the output taken across the resistor, the circuit is a high-pass filter.',
        },
      ],
      correctId: 'a_high_pass',
    },
    {
      id: 'e11_q3',
      prompt: 'A 10 kΩ input is connected across the output of the 1 kΩ and 100 nF low-pass. What changes?',
      choices: [
        {
          id: 'a_nothing',
          text: 'Nothing: the cutoff stays at 1.592 kHz, set by R and C alone.',
          why: 'The input the filter feeds becomes part of the circuit. That input takes current through the 1 kΩ resistor, which lowers the level and moves the cutoff.',
        },
        {
          id: 'b_down',
          text: 'The cutoff moves down and the pass-band level rises above 0.00 dB.',
          why: 'A passive filter cannot give more than its input. The load also lowers the resistance the capacitor charges through, which moves the cutoff up, not down.',
        },
        {
          id: 'c_both',
          text: 'The level falls to −0.83 dB; the cutoff rises to 1.751 kHz.',
          why: 'Right. The pass-band level (the level across the frequencies the filter passes) drops to 0.9091 of the input, which is −0.83 dB. The 1 kΩ and the 10 kΩ form a divider, 10 ÷ 11 = 0.9091, and the capacitor now charges through 909.1 Ω (1 kΩ and 10 kΩ in parallel), which raises the cutoff to 1.751 kHz.',
        },
      ],
      correctId: 'c_both',
    },
  ],
  checkUnit: 'e11_check',
  takeaway:
    'R × C sets the cutoff, and the part the output is taken across decides low-pass or high-pass. Whatever the filter feeds becomes part of the filter and changes its level and its cutoff.',
  glossary: ['Low-Pass Filter', 'High-Pass Filter', 'Cutoff frequency', 'Capacitor', 'Reactance', 'Decibel', 'Phase', 'Octave'],
  details: [
    {
      title: 'The formulas in full',
      body: [
        'Cutoff: fc = 1 ÷ (2π × 1000 Ω × 0.0000001 F) = 1591.55 Hz.',
        'Output against input at a frequency f: low-pass 1 ÷ √(1 + (f ÷ fc)²); high-pass (f ÷ fc) ÷ √(1 + (f ÷ fc)²). At f = fc both are 1 ÷ √2, which is −3.0103 dB.',
        'Far from the cutoff, 6 dB per octave is the same slope as about 20 dB for each tenfold change in frequency.',
        'Phase: low-pass −atan(f ÷ fc); high-pass 90° − atan(f ÷ fc), where atan is the inverse tangent. At f = fc these are −45° and +45°.',
        'With a 10 kΩ load: the low-pass pass-band level is 10 kΩ ÷ (1 kΩ + 10 kΩ) = 10 ÷ 11, and the cutoff is 1 ÷ (2π × 909.1 Ω × 100 nF) = 1750.7 Hz, using the 1 kΩ and the 10 kΩ in parallel.',
      ],
    },
    {
      title: 'Part tolerance',
      body: [
        'Real resistors and capacitors are only close to their marked values, and capacitors often less close than resistors. So a real filter’s cutoff lands near the calculated one, not exactly on it.',
      ],
    },
    {
      title: 'Crossovers and loudspeakers',
      body: [
        'A loudspeaker’s impedance changes with frequency, so a crossover built from these parts behaves differently with a real speaker than with a resistor. The electrical curve is also not the sound the speaker makes in a room. Crossover design is not taught in this lab.',
      ],
    },
  ],
  tour: [
    {
      id: 't_drawing',
      anchor: 'ew.11.drawing',
      says: 'A test signal feeds a resistor and a capacitor in series. The graph plots the output level in decibels (dB) from 20 hertz (Hz) to 20 kilohertz (kHz); the dot marks the frequency picked.',
    },
    {
      id: 't_key',
      anchor: 'ew.11.key',
      says: 'The key names every mark: the source, the resistor R, the capacitor C, OUT, the load resistor RL, REF (reference point), the curve, the dot, the dashed cutoff line, and scope channels CH1 and CH2.',
    },
    {
      id: 't_readouts',
      anchor: 'ew.11.readouts',
      says: 'CUTOFF: where the output is 3.01 dB below the pass-band level. LEVEL: the output against the input. PHASE: how far the output’s wave runs ahead (+) of or behind (−) the input’s, in degrees.',
    },
    {
      id: 't_parts',
      anchor: ['ew.11.r', 'ew.11.c'],
      says: 'R and C pick the parts: 1 kΩ or 10 kΩ (kilohms), 10 nF or 100 nF (nanofarads). The cutoff depends on R × C, so 10 kΩ with 10 nF gives the same 1.592 kHz as 1 kΩ with 100 nF.',
    },
  ],
  introduces: ['drawing', 'key', 'readouts', 'type', 'freq', 'r', 'c', 'load', 'view'],
  walkthrough: [
    {
      id: 'freq_cutoff',
      anchor: ['ew.11.freq', 'ew.11.drawing', 'ew.11.readouts'],
      do: 'Drag the FREQ slider to its stop at 1.592 kHz.',
      notice: 'LEVEL reads −3.01 dB: the output is 0.7071 of the input. PHASE reads +45.0°: on this HIGH-PASS, the output’s wave runs ahead of the input’s.',
      why: 'At the cutoff the capacitor’s opposition equals the resistor’s 1 kΩ: that happens at 1 ÷ (2π × 1 kΩ × 100 nF). Above it a high-pass lets the signal through; below it the level falls.',
      target: { control: 'freq', value: '1592' },
    },
    {
      id: 'type_low_pass',
      anchor: ['ew.11.type', 'ew.11.drawing', 'ew.11.readouts'],
      do: 'Tap TYPE and pick LOW-PASS.',
      notice: 'The output is now taken across the capacitor. At 1.592 kHz LEVEL reads −3.01 dB, as on HIGH-PASS, but PHASE reads −45.0°: the output’s wave now runs behind.',
      why: 'The same two parts make both filters. Which part the output is taken across decides which frequencies pass and which way the phase shifts.',
      target: { control: 'type', value: 'low_pass' },
    },
    {
      id: 'view_waves',
      anchor: ['ew.11.view', 'ew.11.drawing'],
      do: 'Tap VIEW and pick WAVES.',
      notice:
        'In place of the circuit, the scope shows both waves at 1.592 kHz. CH2 OUT is 0.7071 of CH1 IN, and PHASE −45.0° shows CH2 OUT running an eighth of a cycle behind CH1 IN.',
      why: 'One cycle is 360°, so 45° is an eighth of a cycle. The scope shows what LEVEL and PHASE put in numbers: how big the output’s wave is next to the input’s, and how far the output’s wave is shifted.',
      target: { control: 'view', value: 'waves' },
    },
    {
      id: 'freq_20k',
      anchor: ['ew.11.freq', 'ew.11.readouts'],
      do: 'Drag the FREQ slider to 20 kHz.',
      notice: 'LEVEL reads −22.01 dB. The words at the left, just over the graph, give the level at 10 kHz: −16.07 dB. Far above the cutoff, each doubling of the frequency drops the level by about 6 dB.',
      why: 'Far above the cutoff the capacitor’s opposition halves each time the frequency doubles, so the output halves too: about 6 dB per octave (an octave is a doubling of frequency).',
      target: { control: 'freq', value: '20000' },
    },
    {
      id: 'freq_20',
      anchor: ['ew.11.freq', 'ew.11.readouts'],
      do: 'Drag the FREQ slider to 20 Hz.',
      notice: 'LEVEL reads 0.00 dB and PHASE −0.7°: far below the cutoff the low-pass passes the signal almost unchanged.',
      why: 'At low frequencies the capacitor’s opposition is huge next to the 1 kΩ resistor, so almost all of the input appears across the capacitor.',
      target: { control: 'freq', value: '20' },
    },
    {
      id: 'load_10k',
      anchor: ['ew.11.load', 'ew.11.drawing', 'ew.11.readouts'],
      do: 'Tap LOAD and pick 10 kΩ.',
      notice: 'RL now sits across OUT. LEVEL drops to −0.83 dB, 0.9091 of the input, and CUTOFF moves up to 1.751 kHz: the whole curve sits a little lower and bends down at a higher frequency than with LOAD OPEN.',
      why: 'The load draws current through the 1 kΩ resistor, which costs level: 10 ÷ 11 = 0.9091. The capacitor now charges through 1 kΩ and 10 kΩ in parallel, 909.1 Ω (ohms), which raises the cutoff.',
      target: { control: 'load', value: 'r10k' },
    },
  ],
  task: [
    {
      id: 'e11_t1',
      text: 'With LOAD OPEN and TYPE on HIGH-PASS, drag FREQ to its stop at 1.592 kHz: LEVEL reads −3.01 dB and PHASE reads +45.0°.',
      proof: ['e11_high_pass_cutoff'],
    },
    {
      id: 'e11_t2',
      text: 'Set TYPE to LOW-PASS with FREQ at 1.592 kHz: LEVEL reads −3.01 dB and PHASE reads −45.0°.',
      proof: ['e11_low_pass_cutoff'],
    },
    {
      id: 'e11_t3',
      text: 'On LOW-PASS, drag FREQ to 10 kHz or higher: LEVEL falls to −16.07 dB at 10 kHz and to −22.01 dB at 20 kHz.',
      proof: ['e11_low_pass_far'],
    },
    {
      id: 'e11_t4',
      text: 'On LOW-PASS with R 1 kΩ and C 100 nF, set LOAD to 10 kΩ: CUTOFF moves up to 1.751 kHz and the pass-band level drops to −0.83 dB.',
      proof: ['e11_low_pass_loaded'],
    },
  ],
};
