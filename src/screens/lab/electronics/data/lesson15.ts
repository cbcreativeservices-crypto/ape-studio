/**
 * Electronics Workbench Lab — Lesson 15, "Preamps, buffers and summing"
 * (spec §9 Lesson 15; plan §4 row 15). Pure data, zero React. Builder DATAD.
 *
 * Bench: three small ideal op-amp circuits, picked by VIEW.
 *   SUMMING: inverting summing stage, IN 1 and IN 2 each through 10 kΩ into
 *     the − input, RF = 10 kΩ, + input on the reference point (0 V).
 *       Vout = −(V1 + V2) (each input gain −RF/Rin = −1).
 *     SOURCES same: both inputs a 1 kHz sine, 100 mV peak.
 *       PHASE 0°   → Vout = −200 mV peak (141.4 mV RMS).
 *       PHASE 180° → Vout = 0 V (ideal; exact cancellation).
 *     SOURCES different: IN 1 = 1 kHz sine, IN 2 = 1.5 kHz sine, 100 mV peak
 *       each (unrelated). RMS of the sum = √(70.71² + 70.71²) mV = 100 mV RMS
 *       over the 2 ms repeat; PHASE does not cancel them. No peak value is
 *       printed for this case in learner text.
 *   BALANCED: ideal differential receiver, gain 1: Vout = Vhot − Vcold.
 *     Values at the signal's peak: hot +100 mV, cold −100 mV → 200 mV.
 *     NOISE +200 mV added to both: hot 300 mV, cold 100 mV → still 200 mV.
 *   LOADING: in this model the pickup is a 100 mV source behind RS = 10 kΩ,
 *     feeding a 10 kΩ input (RIN). Divider: Vin = Vs · RL / (RS + RL)
 *     (Calculator Lab electronics/divider).
 *       BUFFER OUT: 100 mV · 10k / 20k = 50 mV.
 *       BUFFER IN (buffer input 1 MΩ, gain exactly 1, output impedance 0 in
 *       this model): 100 mV · 1M / (1M + 10k) = 99.0099 mV → "99.01 mV" at the
 *       buffer and at the 10 kΩ input.
 *
 * Controls (value ids as the page reports them):
 *   power   POWER   off | on
 *   view    VIEW    summing | differential | loading   (a view; works with POWER on)
 *   phase   PHASE   0_deg | 180_deg        (SUMMING view; generator, works with POWER on)
 *   sources SOURCES same | different       (SUMMING view; generator, works with POWER on)
 *   noise   NOISE   off | plus_200_mv      (BALANCED view; interference, works with POWER on)
 *   buffer  BUFFER  out | in               (LOADING view) REFUSED while POWER is ON
 *   PHASE / SOURCES are locked outside SUMMING, NOISE outside BALANCED,
 *   BUFFER outside LOADING, each with its reason (D75).
 *   Refused while POWER is ON: BUFFER (the dock's lock says why).
 *
 * START: power=on, view=summing, phase=0_deg, sources=same, noise=off, buffer=out.
 *   (The bench opens running, so the tour can read the −200 mV sum; the guide
 *   then needs only ONE power-off moment, for BUFFER, inside seven steps.)
 *
 * TASK DONE WHEN (unit e15_stages), all of:
 *   • power=on, view=summing, sources=same, phase=180_deg shown (cancellation);
 *   • power=on, view=differential, noise=plus_200_mv shown;
 *   • power=on, view=loading, buffer=out shown;
 *   • power=on, view=loading, buffer=in shown.
 *
 * KEEP for phase_180: power=on, view=summing, sources=same
 * KEEP for view_differential: power=on, noise=off
 * KEEP for noise_on: power=on, view=differential
 * KEEP for view_loading: buffer=out, power=on
 * KEEP for power_off: view=loading
 * KEEP for buffer_in: power=off, view=loading
 * KEEP for power_on: view=loading, buffer=in
 */
import type { ElectronicsLessonDef } from '../labTypes';

export const LESSON_15: ElectronicsLessonDef = {
  id: 'e15_preamps',
  num: 15,
  section: 'D',
  title: 'Preamps, buffers and summing',
  purpose:
    'Inside a mixer or a preamp (the stage that raises a small signal to a working level), op-amp stages add signals together, reject interference and protect weak sources. You’ll see why signals in step (rising and falling together) add up while unrelated ones do not, how a balanced input drops interference, and what a buffer does for an instrument pickup.',
  points: [
    'A signal inside audio gear passes through a chain of stages: input protection, a coupling capacitor (which passes audio and blocks steady direct current, DC), a gain stage, a level control, filters, a summing stage where channels meet, and a buffer that drives the output. A microphone gives a very small signal, a few millivolts. A line output, which sends the signal from one piece of gear to the next, gives a much larger one, about 0.3 V to 1.2 V RMS (root mean square: the steady DC voltage that would heat a resistor just as much). An instrument pickup has a high source impedance: it can push only a small current.',
    'A summing stage feeds each input through its own resistor, here 10 kΩ, into the − input of an inverting op-amp stage with a 10 kΩ feedback resistor. The output is the sum of the inputs, upside down: two 100 mV peak signals in step give −200 mV peak. Flip one input upside down (for a sine, the same as shifting it half a cycle, 180°) and two equal signals cancel to 0 V in this ideal model.',
    'Two unrelated signals, such as two different instruments, do not add that way. Their peaks line up only now and then, so their powers add instead of their voltages. Two 100 mV peak signals in step reach 141.4 mV RMS; two unrelated ones reach 100 mV RMS.',
    'Wiring two outputs straight together does not make a mixer. Each output tries to set the voltage of the same wire, so they fight each other: the levels drop and the outputs can be overloaded. A summing stage keeps the sources apart, each with its own resistor into a point the op-amp holds near 0 V.',
    'A differential (balanced) receiver takes the difference between two wires. The signal shows up as a difference between the two wires (here one wire carries it upside down), so it survives; interference that lands equally on both wires drops out. A real receiver removes most of that interference, not all. Grounding & Electrical Fundamentals covers balanced lines and phantom power (the DC that powers some microphones over the same two signal wires).',
    'A buffer is a stage with a gain of 1 and a high input impedance: it takes very little current from the source in front of it and drives the next input from its own output. The one drawn here is an op-amp with its output wired straight back to its − input. Power amplifiers, which drive speakers, are grouped into classes (A, B, AB and D) by how their output stages use their transistors; the Amplifier Principles Lab covers them.',
  ],
  figure: {
    caption:
      'Three bench circuits, one for each VIEW. SUMMING: two signal generators, each through 10 kΩ, into an inverting op-amp stage with RF 10 kΩ. BALANCED: a hot wire and a cold wire into a differential receiver. LOADING: a pickup with its source impedance, an optional buffer, and a 10 kΩ input. In SUMMING and BALANCED a scope under the circuit shows the two inputs and the output over time.',
    key: [
      'Triangle: an op-amp stage',
      'IN 1, IN 2: the two signal generators',
      'RF: the 10 kΩ feedback resistor',
      'SUM: the summing point at the op-amp’s − input',
      'HOT, COLD: the two signal wires of a balanced line (pins 2 and 3 of an XLR cable)',
      'NOISE: interference landing equally on both wires',
      'RS: the pickup’s 10 kΩ source impedance',
      'RIN: the 10 kΩ input the pickup feeds',
      'BUF: the buffer, gain 1',
      'REF: the reference point, 0 V, not protective earth',
      'Glowing wire: the signal’s path while POWER is ON',
      'Voltage beside a wire, and the HOT, COLD, OUT, PICKUP, BUF IN and INPUT readouts: the voltage at the moment the signal peaks (a peak value unless it says RMS)',
      'CH1, CH2, CH3: the scope’s traces: IN 1, IN 2 and OUT in SUMMING; HOT, COLD and OUT in BALANCED',
      'Numbered flags: where 0 V sits for each channel (CH1, CH2, CH3)',
      'PICKUP (dashed frame): the pickup as this model draws it, a 100 mV source behind RS',
      'OUT: the stage’s output',
    ],
  },
  model:
    'MODEL: ideal op-amp stages and exact resistors. In this model the pickup is a 100 mV source with 10 kΩ of source impedance, the input it feeds is 10 kΩ, and the buffer has a 1 MΩ input impedance and a gain of exactly 1. The interference here is a steady +200 mV on both wires; real interference such as hum (a low buzz from wall power) rises and falls, and drops out the same way when it is equal on both wires.',
  interaction: {
    kind: 'simulator',
    unit: 'e15_stages',
    intro:
      'This bench switches between three small circuits. Add two signals and flip one, send a signal down a balanced pair with interference on it, then feed a pickup into a 10 kΩ input with and without a buffer.',
    controls: [
      { id: 'power', label: 'POWER', range: 'OFF / ON', note: 'Turns the bench off and on: the supply for the op-amp stages and the readouts.' },
      {
        id: 'view',
        label: 'VIEW',
        range: 'SUMMING / BALANCED / LOADING',
        note: 'Shows one of the three circuits.',
      },
      {
        id: 'phase',
        label: 'PHASE',
        range: '0° / 180°',
        note: 'Leaves input 2 in step with input 1 (0°) or flips it upside down (180°), in the SUMMING view.',
      },
      {
        id: 'sources',
        label: 'SOURCES',
        range: 'SAME SIGNAL / DIFFERENT SIGNALS',
        note: 'Feeds the same 1 kHz sine to both inputs, or a 1 kHz sine to input 1 and a 1.5 kHz sine to input 2, in the SUMMING view.',
      },
      {
        id: 'noise',
        label: 'NOISE',
        range: 'OFF / +200 mV',
        note: 'Adds +200 mV of interference equally to both wires, in the BALANCED view.',
      },
      {
        id: 'buffer',
        label: 'BUFFER',
        range: 'OUT / IN',
        note: 'Puts a buffer between the pickup and the 10 kΩ input in the LOADING view, which is a circuit change, so POWER must be off.',
      },
    ],
    states: [
      {
        id: 'e15_off',
        label: 'Power off',
        caption: 'The bench is off: the op-amp stages have no supply, and the bench’s readouts are off and show no reading. A passive pickup (one with no battery) needs no power and still makes its signal; only the buffer needs the supply. BUFFER can be changed now in the LOADING view.',
      },
      {
        id: 'e15_sum_same',
        label: 'SUMMING, in step',
        caption:
          'Two 100 mV peak sines, in step, each through its own 10 kΩ resistor into the summing stage with RF 10 kΩ. They add to 200 mV peak, and the inverting stage turns the result upside down: −200 mV peak.',
      },
      {
        id: 'e15_sum_cancel',
        label: 'SUMMING, input 2 flipped',
        caption:
          'Input 2 is upside down (180°), so at every instant it is the exact opposite of input 1. They add to 0 V, and in this ideal model the output is a flat line. In real gear a tiny difference in level or timing leaves a small remainder.',
      },
      {
        id: 'e15_sum_different',
        label: 'SUMMING, different signals',
        caption:
          'Input 1 is a 1 kHz sine and input 2 a 1.5 kHz sine, each 100 mV peak. Their peaks line up only now and then, so the output reads 100 mV RMS, against 141.4 mV RMS for two signals in step. Unrelated signals add by power, and PHASE 180° does not cancel them.',
      },
      {
        id: 'e15_diff_clean',
        label: 'BALANCED, no interference',
        caption:
          'At the signal’s peak the hot wire carries 100 mV and the cold wire −100 mV: the same signal, upside down. The receiver takes the difference: 100 mV − (−100 mV) = 200 mV.',
      },
      {
        id: 'e15_diff_noise',
        label: 'BALANCED, +200 mV interference',
        caption:
          'The +200 mV of interference lands on both wires, so at the signal’s peak hot reads 300 mV and cold 100 mV. The difference is still 300 mV − 100 mV = 200 mV: in this ideal model the interference drops out. A real receiver removes most of it, not all.',
      },
      {
        id: 'e15_load_direct',
        label: 'Pickup into 10 kΩ, no buffer',
        caption:
          'The pickup’s 10 kΩ source impedance and the 10 kΩ input form a voltage divider: 100 mV × 10 kΩ ÷ (10 kΩ + 10 kΩ) = 50 mV. Half the pickup’s level is lost before the input. A real pickup also loses some of its high frequencies this way.',
      },
      {
        id: 'e15_load_buffered',
        label: 'Pickup through the buffer',
        caption:
          'The buffer’s 1 MΩ input barely loads the pickup: 100 mV × 1 MΩ ÷ (1 MΩ + 10 kΩ) = 99.01 mV. With a gain of 1, the buffer passes that on and drives the 10 kΩ input from its own output, so the input receives 99.01 mV.',
      },
    ],
  },
  checks: [
    {
      id: 'e15_q1',
      prompt:
        'Two 100 mV peak sines, in step, each go through 10 kΩ into an inverting summing stage with a 10 kΩ feedback resistor. What is the output?',
      choices: [
        {
          id: 'a_plus',
          text: 'A 200 mV peak sine, in step with the inputs.',
          why: 'The two inputs do add to 200 mV peak, but this is an inverting stage, so the output is upside down: −200 mV peak.',
        },
        {
          id: 'b_minus',
          text: '−200 mV peak: 200 mV, upside down.',
          why: 'Right. In step, the inputs add by voltage to 200 mV peak, and the inverting stage turns the sum upside down.',
        },
        {
          id: 'c_average',
          text: '100 mV peak, the average of the two inputs.',
          why: 'A summing stage adds; it does not average. With 10 kΩ on each input and 10 kΩ of feedback, each input counts in full.',
        },
      ],
      correctId: 'b_minus',
    },
    {
      id: 'e15_q2',
      prompt: 'Two outputs are wired straight together to mix their signals. What happens?',
      choices: [
        {
          id: 'a_fight',
          text: 'Each output tries to set the voltage of the same wire, so they fight each other.',
          why: 'Right. The levels drop and the outputs can be overloaded. A summing stage gives each source its own resistor into a point the op-amp holds near 0 V, so the sources stay apart.',
        },
        {
          id: 'b_same',
          text: 'It is a mixer: the two signals add exactly as they do in a summing stage.',
          why: 'A summing stage adds through separate resistors into a point the op-amp holds near 0 V. Two outputs tied together have nothing between them, so each drives straight into the other.',
        },
        {
          id: 'c_powered',
          text: 'It works as long as both devices are switched on.',
          why: 'Power does not stop the two outputs from fighting each other. Each one still tries to set the same wire to its own voltage.',
        },
      ],
      correctId: 'a_fight',
    },
    {
      id: 'e15_q3',
      prompt:
        'On a balanced line the hot wire carries +100 mV and the cold wire −100 mV. Interference adds +200 mV to both wires. What does an ideal differential receiver put out?',
      choices: [
        {
          id: 'a_400',
          text: '400 mV: the signal plus the interference.',
          why: 'The receiver takes the difference between the wires: 300 mV − 100 mV = 200 mV. The interference is the same on both wires, so it drops out.',
        },
        {
          id: 'b_200',
          text: '200 mV, the same as with no interference.',
          why: 'Right. Hot reads 300 mV and cold 100 mV, and the difference is 200 mV. Interference that lands equally on both wires drops out.',
        },
        {
          id: 'c_zero',
          text: '0 V, because the interference cancels the signal.',
          why: 'Only what is equal on both wires drops out. The signal shows up as a difference between the two wires (here one wire carries it upside down), so the difference keeps it: 200 mV.',
        },
      ],
      correctId: 'b_200',
    },
  ],
  checkUnit: 'e15_check',
  takeaway:
    'To mix signals, feed each one through its own resistor into a summing stage, and never tie the outputs together. A balanced receiver keeps only the difference between its two wires, and a buffer lets a weak source feed a low-impedance input without losing level.',
  glossary: ['Preamplifier', 'Buffer', 'Impedance', 'Common-mode rejection', 'Polarity', 'Incoherent Summation', 'RMS'],
  tour: [
    {
      id: 't_drawing',
      anchor: ['ew.15.drawing', 'ew.15.key'],
      says: 'SUMMING: two inputs, each through its own 10 kΩ (kilohm) resistor, into an inverting op-amp (operational amplifier) stage with a 10 kΩ feedback resistor, RF.',
    },
    {
      id: 't_readouts',
      anchor: 'ew.15.readouts',
      says: 'The output reads −200 mV peak: two 100 mV (millivolt) peak inputs, in step, add up to 200 mV, and the inverting stage turns the sum upside down.',
    },
    {
      id: 't_summing',
      anchor: ['ew.15.phase', 'ew.15.sources'],
      says: 'PHASE flips input 2 upside down (180°). SOURCES feeds both inputs the same signal or two different ones. Both work in the SUMMING view.',
    },
    {
      id: 't_views',
      anchor: ['ew.15.view', 'ew.15.noise', 'ew.15.buffer', 'ew.15.power'],
      says: 'VIEW also has BALANCED (a balanced line into a differential receiver, with the NOISE control) and LOADING (a pickup, with the BUFFER control). BUFFER changes the circuit, so POWER goes off first.',
    },
  ],
  introduces: ['drawing', 'key', 'readouts', 'power', 'view', 'phase', 'sources', 'noise', 'buffer'],
  walkthrough: [
    {
      id: 'phase_180',
      anchor: ['ew.15.phase', 'ew.15.readouts'],
      do: 'Tap PHASE and pick 180°.',
      notice:
        'The output is now a flat line at 0 V (zero volts), where it read −200 mV peak with PHASE at 0°. Input 2 is upside down, so at every instant it cancels input 1.',
      why: 'Two equal signals in step add by voltage. Flip one and they cancel completely in this ideal model. In real gear a tiny difference in level or timing leaves a small remainder.',
      target: { control: 'phase', value: '180_deg' },
    },
    {
      id: 'sources_different',
      anchor: ['ew.15.sources', 'ew.15.readouts'],
      do: 'Tap SOURCES and pick DIFFERENT SIGNALS.',
      notice:
        'OUT RMS reads 100 mV. IN STEP reads 141.4 mV, the level two signals in step would give. Input 2 is flipped, yet nothing cancels: the output on the scope is not a flat line.',
      why: 'Two unrelated signals line up only now and then, so their powers add, not their voltages. Flipping one upside down cannot cancel a signal it does not match.',
      target: { control: 'sources', value: 'different' },
    },
    {
      id: 'view_differential',
      anchor: ['ew.15.view', 'ew.15.drawing', 'ew.15.readouts'],
      do: 'Tap VIEW and pick BALANCED.',
      notice:
        'At the signal’s peak, hot reads 100 mV and cold −100 mV: the same signal, upside down on the cold wire. The receiver puts out the difference, 200 mV.',
      why: 'A differential receiver subtracts the cold wire from the hot wire: 100 mV − (−100 mV) = 200 mV. A signal that shows up as a difference between the two wires (here one wire carries it upside down) survives the subtraction.',
      target: { control: 'view', value: 'differential' },
    },
    {
      id: 'noise_on',
      anchor: ['ew.15.noise', 'ew.15.readouts'],
      do: 'Tap NOISE and pick +200 mV.',
      notice:
        'Hot now reads 300 mV and cold 100 mV, but the output still reads 200 mV: 300 mV − 100 mV. The interference landed equally on both wires, so it dropped out.',
      why: 'Whatever is the same on both wires cancels in the subtraction: this is called common-mode rejection. A real receiver removes most of the interference, not all of it.',
      target: { control: 'noise', value: 'plus_200_mv' },
    },
    {
      id: 'view_loading',
      anchor: ['ew.15.view', 'ew.15.drawing', 'ew.15.readouts'],
      do: 'Tap VIEW and pick LOADING.',
      notice:
        'The pickup makes 100 mV, but the 10 kΩ input receives only 50 mV, and LEVEL reads −6.02 dB. The pickup’s own 10 kΩ source impedance and the 10 kΩ input split the signal in half.',
      why: 'A source with a high impedance (one that can push only a small current) loses level into a low-impedance input. The two form a voltage divider: 100 mV × 10 kΩ ÷ 20 kΩ = 50 mV.',
      target: { control: 'view', value: 'loading' },
    },
    {
      id: 'power_off',
      anchor: ['ew.15.power', 'ew.15.readouts'],
      do: 'Tap POWER and pick OFF.',
      notice: 'The bench’s readouts are off and show no reading. A passive pickup (one with no battery) needs no power and still makes its signal; only the buffer needs the supply. BUFFER can be changed now.',
      why: 'Adding a stage changes the circuit, and circuit changes are made with the power off. The buffer is an op-amp stage, so it needs the supply back on to work.',
      target: { control: 'power', value: 'off' },
    },
    {
      id: 'buffer_in',
      anchor: ['ew.15.buffer', 'ew.15.drawing'],
      do: 'Tap BUFFER and pick IN.',
      notice:
        'The drawing shows the buffer between the pickup and the 10 kΩ input. In this model its input impedance is 1 MΩ (megohm), a hundred times the pickup’s 10 kΩ.',
      why: 'A buffer takes very little current from the source in front of it, then drives the next input from its own output with a gain of 1.',
      target: { control: 'buffer', value: 'in' },
    },
    {
      id: 'power_on',
      anchor: ['ew.15.power', 'ew.15.readouts'],
      do: 'Tap POWER and pick ON.',
      notice:
        'The 10 kΩ input now receives 99.01 mV, against 50 mV with BUFFER OUT. The buffer’s 1 MΩ input takes very little current from the pickup.',
      why: '100 mV × 1 MΩ ÷ (1 MΩ + 10 kΩ) = 99.01 mV reaches the buffer, and the buffer, with a gain of 1, passes it to the 10 kΩ input. A real pickup also keeps more of its high frequencies this way.',
      target: { control: 'power', value: 'on' },
    },
  ],
  task: [
    {
      id: 'e15_t1',
      text: 'In the SUMMING view with SOURCES at SAME SIGNAL, set PHASE to 180°: the two inputs cancel, and the output is a flat line at 0 V.',
      proof: ['e15_sum_cancel'],
    },
    {
      id: 'e15_t2',
      text: 'In the BALANCED view, set NOISE to +200 mV: hot reads 300 mV and cold 100 mV, and the output still reads 200 mV.',
      proof: ['e15_diff_noise'],
    },
    {
      id: 'e15_t3',
      text: 'In the LOADING view with BUFFER OUT and POWER ON, read 50 mV at the 10 kΩ input.',
      proof: ['e15_load_direct'],
    },
    {
      id: 'e15_t4',
      text: 'With POWER OFF in the LOADING view, set BUFFER to IN, then set POWER to ON: the 10 kΩ input now receives 99.01 mV.',
      proof: ['e15_load_buffered'],
    },
  ],
};
