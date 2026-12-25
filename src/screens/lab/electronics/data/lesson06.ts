/**
 * Electronics Workbench Lab — Lesson 6, "Signal generator and oscilloscope"
 * (spec §7 Lesson 6; plan §4 row 6). Pure data, zero React.
 * Builder DATA-B, 2026-12-14. Every default here is PAUSED for the owner's
 * review [MD:D89].
 *
 * THE BENCH
 *   Generator: FIXED at a 1 kHz sine, 1 V peak with nothing connected
 *   (open-circuit), centered on 0 V before OFFSET, output resistance 50 Ω.
 *   OFFSET adds +2 V DC (open-circuit) to the generator's output.
 *   LOAD = OPEN: nothing but the scope (ideal: draws no current).
 *   LOAD = 50 Ω: a 50 Ω resistor across the generator's output; the 50 Ω
 *   output resistance and the 50 Ω load halve EVERYTHING at the output, the
 *   signal and the offset (1 V peak → 500 mV peak; +2 V → +1 V).
 *   Scope: screen 10 divisions wide, 8 tall; center line = 0 V (vertical
 *   position fixed). Trigger fixed on the rising edge at the wave's middle, so
 *   the trace stands still (no trigger control in the dock).
 *   COUPLING AC = ideal series capacitor, shown AFTER settling: the DC part
 *   is removed, the 1 kHz wave passes unchanged.
 *   PROBE / SCOPE SET: the probe divides by its factor (×1 or ×10); the scope
 *   multiplies by its set factor (×1 or ×10). Displayed = true × set ÷ probe.
 *   Readouts (bezel): PK-PK (peak to peak), RMS, PERIOD (and FREQ), all of the
 *   displayed trace. RMS of the displayed trace INCLUDES its DC part when
 *   COUPLING is DC with an offset (2.121 V with OFFSET +2 V, LOAD OPEN): the
 *   offset_up notice and e06_offset_dc say so (review FX-2, 2026-12-15).
 *   Generator REFERENCE is joined to wall-power ground through the generator's
 *   own power cord (stated in the key and in the CLIP refusal).
 *   Off screen: a trace with any point more than 4 divisions from the center
 *   line runs off the screen (state e06_off_screen); readouts still show.
 *   No POWER key on this page: the generator runs the whole lesson, and its
 *   level is too small for LOAD to count as a refused circuit change (as on a
 *   real bench, a terminator goes on a running low-level generator). DECISION,
 *   see the report.
 *
 * START: offset=zero, coupling=dc, time_div=1_ms, volts_div=2_v,
 *        probe=x1_set_x1, load=open, clip=reference
 *
 * CONTROLS (value ids as the page reports them)
 *   offset:    zero | plus_2v
 *   coupling:  dc | ac
 *   time_div:  0_1_ms | 0_2_ms | 0_5_ms | 1_ms
 *   volts_div: 0_2_v | 0_5_v | 1_v | 2_v
 *   probe:     x1_set_x1 | x10_set_x1 | x10_set_x10 | x1_set_x10
 *   load:      open | ohm_50
 *   clip:      reference | output   (output is REFUSED: the page keeps the
 *                                    pick and shows e06_clip_refused, no
 *                                    trace, until CLIP is back on REFERENCE)
 *
 * NUMBERS (displayed, probe matched unless stated)
 *   load open:  2 V pk-pk, 1 V peak, 707.1 mV RMS, period 1 ms, 1 kHz
 *   load 50 Ω:  1 V pk-pk, 500 mV peak, 353.6 mV RMS (offset +2 V becomes +1 V)
 *   x10_set_x1: everything ÷ 10 (200 mV pk-pk with load open)
 *   x1_set_x10: everything × 10 (20 V pk-pk with load open)
 *   a mismatch with load 50 Ω: e06_probe_mismatch_load (no fixed number)
 *   offset +2 V, DC coupling, load open: trace from +1 V to +3 V
 *   cycles on screen = 10 × time_div ÷ 1 ms: 1, 2, 5, 10
 *   height in divisions = pk-pk ÷ volts_div
 *
 * TASK DONE WHEN (each reached at least once, any order; unit e06_scope):
 *   1. time_div ∈ {0_2_ms, 0_5_ms} AND volts_div ∈ {0_5_v, 1_v} AND the trace
 *      is fully on screen (several whole cycles, readable height)
 *   2. offset=plus_2v AND coupling=dc AND trace fully on screen
 *   3. offset=plus_2v AND coupling=ac
 *   4. probe=x10_set_x1
 *   5. probe=x10_set_x10
 *   6. load=ohm_50 AND probe ∈ {x1_set_x1, x10_set_x10}
 *   (CLIP OUTPUT is never required: a refused, wrong action is not a task.)
 *
 * KEEP for two_cycles:     (none: the cycle count depends only on TIME / DIV)
 * KEEP for size_1v:        offset=zero, probe ∈ {x1_set_x1, x10_set_x10}, load=open
 * KEEP for offset_up:      coupling=dc, volts_div=1_v, probe ∈ {x1_set_x1, x10_set_x10}, load=open
 * KEEP for coupling_ac:    offset=plus_2v, volts_div=1_v, probe ∈ {x1_set_x1, x10_set_x10}, load=open
 * KEEP for probe_mismatch: volts_div=1_v, load=open
 * KEEP for probe_match:    volts_div=1_v, load=open
 * KEEP for load_50:        volts_div=1_v, probe ∈ {x1_set_x1, x10_set_x10}, coupling=ac (R37)
 *
 * Spec numbers in this file: 1 kHz, 1 V peak, 2 V peak to peak, 707.1 mV RMS,
 * 1 ms, +2 V offset, ×10 mismatch 200 mV peak to peak, half voltage into
 * 50 Ω (500 mV peak, 1 V peak to peak).
 */
import type { ElectronicsLessonDef } from '../labTypes';

export const LESSON_06: ElectronicsLessonDef = {
  id: 'e06_scope',
  num: 6,
  section: 'B',
  title: 'Signal generator and oscilloscope',
  purpose:
    'A signal generator makes a test signal, and an oscilloscope (a scope: a screen that draws a voltage over time) shows its shape and size. You’ll see how to read a wave’s size and period from the screen, and how an offset, the coupling, the probe setting, a 50 Ω load and the reference clip change what the scope shows.',
  points: [
    'A wave’s size is given three ways. Peak is the highest point above the center line. Peak to peak is the distance from the lowest point to the highest. RMS (root mean square) is the steady direct current (DC) voltage that would heat a resistor just as much; for a sine wave (the smooth, evenly rounded wave the generator makes here) it is the peak divided by about 1.414 (the square root of 2).',
    'Frequency is the number of cycles each second, in hertz (Hz). The period is the time one cycle takes. A 1 kHz (1000 Hz) wave has a period of 1 ms (one thousandth of a second).',
    'The screen is 10 divisions wide and 8 tall; a division is one square of the grid. TIME / DIV sets the time each division across stands for, and VOLTS / DIV the voltage each division up or down stands for. A useful view shows two or more whole cycles and a wave tall enough to read.',
    'A DC offset adds a steady voltage, so the whole wave rides higher or lower. DC coupling shows the wave with its offset. AC coupling (named for alternating current, the part that keeps changing) blocks the steady part and shows only the changing part; on a real scope it also weakens very low frequencies.',
    'A ×10 probe divides the signal by ten before it reaches the scope, and the scope must be set to ×10 to match. A generator with a 50 Ω output resistance (a resistance inside it, in series with its output) delivers half its open-circuit voltage (its voltage with nothing connected) into a 50 Ω load.',
    'The scope’s reference clip is joined through the scope to wall-power ground. It goes only on the circuit’s marked reference point. Measuring between two other points takes a different kind of probe (a differential probe), chosen by a qualified technician.',
  ],
  figure: {
    caption:
      'The scope screen, a grid 10 divisions wide and 8 tall, draws the generator’s voltage over time: up is a higher voltage, right is later. Below it, the generator’s OUTPUT terminal goes to the probe tip and its REFERENCE terminal to the scope’s reference clip, with a 50 Ω load that LOAD can put across the output.',
    key: [
      'Grid: the scope screen; each square is one division',
      'Flag marked 1 and center line: where 0 V sits for CH1 (channel 1, the scope input the probe feeds)',
      'Trace: the signal’s voltage over time; up is a higher voltage, right is later',
      'G: the signal generator, a 1 kHz sine wave, 1 V peak with nothing connected; its 50 Ω output resistance sits inside it, in series with OUTPUT (not drawn)',
      'OUTPUT: the generator’s signal terminal',
      'REFERENCE: the generator’s marked reference point (0 V), joined to wall-power ground through the generator’s power cord',
      'Probe tip: the point the scope measures',
      'Clip: the scope’s reference clip, joined through the scope to wall-power ground',
      '×1, ×10: the probe’s factor, printed on the probe',
      'Zigzag marked 50 Ω: the load resistor; drawn dim, with its lead dashed, when LOAD is OPEN',
    ],
  },
  model:
    'MODEL: an ideal generator fixed at a 1 kHz sine, 1 V peak with nothing connected, behind a 50 Ω output resistance; the scope draws no current, its trigger (which starts each trip of the trace across the screen at the same point on the wave) is fixed on the rising edge, AC coupling is shown after it has settled, and the probe is ideal.',
  interaction: {
    kind: 'simulator',
    unit: 'e06_scope',
    intro:
      'The generator stays at a 1 kHz sine wave, 1 V peak, centered on 0 V. Set TIME / DIV and VOLTS / DIV so you can read the wave, add a +2 V offset and switch the coupling, set the probe and the scope to different factors and then to the same one, and put a 50 Ω load on the generator. The scope’s reference clip stays on the generator’s REFERENCE terminal.\n\nThis bench has no POWER key: the generator runs for the whole lesson. On a real bench, a 50 Ω load is put on a running generator like this one, so LOAD changes while it runs. On benches with a POWER key, as in Lessons 2 to 5, parts change only with POWER OFF.',
    controls: [
      { id: 'offset', label: 'OFFSET', range: '0 V / +2 V', note: 'Adds a steady +2 V to the generator’s output, or none.' },
      { id: 'coupling', label: 'COUPLING', range: 'DC / AC', note: 'DC shows everything at the probe tip; AC blocks the steady part and shows the changing part.' },
      { id: 'time_div', label: 'TIME / DIV', range: '0.1 ms / 0.2 ms / 0.5 ms / 1 ms', note: 'The time each division across the screen stands for.' },
      { id: 'volts_div', label: 'VOLTS / DIV', range: '0.2 V / 0.5 V / 1 V / 2 V', note: 'The voltage each division up or down stands for.' },
      {
        id: 'probe',
        label: 'PROBE / SCOPE SET',
        range: '×1 PROBE, SCOPE ×1 / ×10 PROBE, SCOPE ×1 / ×10 PROBE, SCOPE ×10 / ×1 PROBE, SCOPE ×10',
        note: 'The probe’s factor, then the factor the scope is set to expect. The readings are true only when the two match.',
      },
      { id: 'load', label: 'LOAD', range: 'OPEN / 50 Ω', note: 'OPEN leaves only the scope on the generator; 50 Ω puts a 50 Ω resistor across its output.' },
      { id: 'clip', label: 'CLIP', range: 'REFERENCE / OUTPUT', note: 'Where the scope’s reference clip goes. It belongs on REFERENCE, the marked reference point; OUTPUT is refused.' },
    ],
    states: [
      {
        id: 'e06_cycles_10',
        label: 'TIME / DIV 1 ms',
        caption: 'The 10 divisions show 10 ms, so ten cycles of the 1 kHz wave are squeezed in, one per division. The wave is there, but too crowded to read well.',
      },
      {
        id: 'e06_cycles_5',
        label: 'TIME / DIV 0.5 ms',
        caption: 'The 10 divisions show 5 ms: five whole cycles. Each cycle spans 2 divisions, and 2 divisions times 0.5 ms is 1 ms, the period.',
      },
      {
        id: 'e06_cycles_2',
        label: 'TIME / DIV 0.2 ms',
        caption: 'The 10 divisions show 2 ms: two whole cycles. Each cycle spans 5 divisions, and 5 divisions times 0.2 ms is 1 ms, the period of a 1 kHz wave.',
      },
      {
        id: 'e06_cycles_1',
        label: 'TIME / DIV 0.1 ms',
        caption: 'The 10 divisions show 1 ms: exactly one cycle across the whole screen. Two or more cycles make it easier to see that the wave repeats.',
      },
      {
        id: 'e06_size_small',
        label: 'VOLTS / DIV 2 V',
        caption: 'At 2 V per division the 2 V peak to peak wave is only 1 division tall: correct, but small and hard to read.',
      },
      {
        id: 'e06_size_good',
        label: 'Wave fits the screen',
        caption: 'The wave fills a readable part of the screen: 2 divisions tall at 1 V per division, or 4 divisions tall at 0.5 V per division. Both are 2 V peak to peak.',
      },
      {
        id: 'e06_off_screen',
        label: 'Trace off the screen',
        caption: 'Part of the trace runs off the screen: the wave reaches more than 4 divisions from the center line. Pick a larger VOLTS / DIV to bring it back.',
      },
      {
        id: 'e06_readings',
        label: 'The generator’s wave',
        caption: 'The scope reads 2 V peak to peak, 707.1 mV RMS and a period of 1 ms (1 kHz). The wave swings from −1 V to +1 V, so its peak is 1 V.',
      },
      {
        id: 'e06_offset_dc',
        label: 'Offset, DC coupling',
        caption: 'With OFFSET +2 V and COUPLING DC, the wave rides 2 V higher: it swings from +1 V to +3 V around +2 V. Peak to peak is still 2 V, because the offset moves the wave without changing its size. RMS reads 2.121 V: on DC coupling the scope’s RMS counts the steady +2 V too.',
      },
      {
        id: 'e06_offset_ac',
        label: 'Offset, AC coupling',
        caption: 'With OFFSET +2 V and COUPLING AC, the wave sits back on the center line, from −1 V to +1 V. AC coupling blocked the steady +2 V and passed the 1 kHz wave.',
      },
      {
        id: 'e06_probe_low',
        label: '×10 probe, scope set ×1',
        caption: 'Peak to peak reads 200 mV, ten times too small. The ×10 probe divided the signal by ten, and the scope, set to ×1, did not multiply it back.',
      },
      {
        id: 'e06_probe_high',
        label: '×1 probe, scope set ×10',
        caption: 'Peak to peak reads 20 V, ten times too large. The scope multiplies by ten for a ×10 probe, but this probe is ×1 and divided nothing.',
      },
      {
        id: 'e06_probe_mismatch_load',
        label: 'Probe and scope do not match, 50 Ω load',
        caption:
          'The probe’s factor and the scope’s setting do not match, so every voltage reading is wrong by a factor of ten: too small with a ×10 probe on a scope set to ×1, too large with a ×1 probe on a scope set to ×10. The 50 Ω load also halves the true signal at the probe tip.',
      },
      {
        id: 'e06_probe_matched',
        label: 'Probe and scope match',
        caption: 'The probe and the scope’s setting match, so the readings show the true voltage at the probe tip: 2 V peak to peak with LOAD OPEN.',
      },
      {
        id: 'e06_load_50',
        label: '50 Ω load',
        caption: 'With LOAD 50 Ω, peak to peak reads 1 V and RMS 353.6 mV: half of the 2 V peak to peak and 707.1 mV RMS with LOAD OPEN. The generator’s 50 Ω output resistance and the 50 Ω load share the voltage equally.',
      },
      {
        id: 'e06_load_50_offset',
        label: '50 Ω load with offset',
        caption: 'With LOAD 50 Ω and COUPLING DC, the +2 V offset is halved too: the wave rides at +1 V. The load divides the steady part and the changing part alike.',
      },
      {
        id: 'e06_clip_refused',
        label: 'Clip on OUTPUT: refused',
        caption: 'Refused. The reference clip stays on REFERENCE.',
        alert:
          'Refused: the scope’s reference clip is joined through the scope to wall-power ground, and on this bench so is the generator’s REFERENCE terminal. On OUTPUT the clip would short the generator’s output to ground. The scope would give no true reading, and the current flowing through the clip can damage the generator or the scope. The clip goes only on the marked reference point. Measuring between two other points takes a differential probe, chosen by a qualified technician.',
      },
    ],
  },
  checks: [
    {
      id: 'e06_q1',
      prompt: 'The generator makes a 1 kHz sine wave, 1 V peak, centered on 0 V. Which set of readings matches it?',
      choices: [
        {
          id: 'a_pp_1v',
          text: '1 V peak to peak, 707.1 mV RMS, period 1 ms.',
          why: 'Peak to peak runs from the lowest point, −1 V, to the highest, +1 V: that is 2 V, not 1 V.',
        },
        {
          id: 'b_rms_times',
          text: '2 V peak to peak, 1.414 V RMS, period 1 ms.',
          why: 'For a sine wave, RMS is the peak divided by about 1.414, not multiplied by it: 1 V divided by 1.414 is 707.1 mV.',
        },
        {
          id: 'c_right',
          text: '2 V peak to peak, 707.1 mV RMS, period 1 ms.',
          why: 'Right. From −1 V to +1 V is 2 V peak to peak, RMS is 1 V divided by about 1.414, and one cycle of a 1 kHz wave lasts 1 ms.',
        },
        {
          id: 'd_period_1s',
          text: '2 V peak to peak, 707.1 mV RMS, period 1 s.',
          why: '1 kHz is 1000 cycles each second, so one cycle lasts one thousandth of a second: 1 ms, not 1 s.',
        },
      ],
      correctId: 'c_right',
    },
    {
      id: 'e06_q2',
      prompt: 'A ×10 probe is on the circuit and the scope is set to ×1. The scope reads 200 mV peak to peak. What is the real signal, and what makes the reading true?',
      choices: [
        {
          id: 'a_set_x10',
          text: '2 V peak to peak. Set the scope to ×10 to match the probe.',
          why: 'Right. The ×10 probe divided the signal by ten. With the scope set to ×10, it multiplies the reading back and shows the true 2 V.',
        },
        {
          id: 'b_no_match',
          text: '200 mV peak to peak. The probe and the scope do not need to match.',
          why: 'They must match. A scope set to ×1 does not undo the ×10 probe’s division, so every voltage reading is ten times too small.',
        },
        {
          id: 'c_20mv',
          text: '20 mV peak to peak. Set the probe to ×1.',
          why: 'With the scope set to ×1, a ×10 probe makes the reading smaller than the real signal, not larger. The real signal is ten times the reading: 2 V.',
        },
      ],
      correctId: 'a_set_x10',
    },
    {
      id: 'e06_q3',
      prompt: 'You want to see a signal between two points in a circuit, and neither point is the circuit’s marked reference point. What is the right decision?',
      choices: [
        {
          id: 'a_clip_on_point',
          text: 'Put the scope’s reference clip on one of the two points and the probe tip on the other.',
          why: 'The clip is joined through the scope to wall-power ground. On any point but the marked reference point it can connect that point to ground and damage the circuit or the scope.',
          dangerous: true,
        },
        {
          id: 'b_keep_reference',
          text: 'Keep the clip on the marked reference point, and have a qualified technician choose a differential probe.',
          why: 'Right. A differential probe measures between two points without joining either one to ground. Choosing and using one is work for a qualified technician.',
        },
        {
          id: 'c_remove_ground',
          text: 'Remove the ground pin from the scope’s power plug, so that the clip can go on any point.',
          why: 'Never. That pin is the scope’s protective earth, its safety connection to ground. Without it, a fault can put a dangerous voltage on the scope’s metal parts and every clip.',
          dangerous: true,
        },
      ],
      correctId: 'b_keep_reference',
    },
  ],
  checkUnit: 'e06_check',
  takeaway:
    'Read a scope from its settings: TIME / DIV gives the period, VOLTS / DIV gives the size, the coupling decides whether a DC offset shows, and the readings are true only when the scope’s setting matches the probe. A generator’s level depends on its load, and the reference clip goes only on the marked reference point.',
  glossary: ['Oscilloscope', 'Signal Generator', 'RMS', 'Alternating current', 'Direct current', 'Impedance'],
  details: [
    {
      title: 'Generator level labels',
      body: [
        'Many generators show their level as if a 50 Ω load were connected. With nothing connected, such a generator puts out twice the voltage its display shows.',
        'This lesson’s generator gives 1 V peak with nothing connected, so the 50 Ω load halves it to 500 mV peak.',
      ],
    },
    {
      title: 'Bandwidth and aliasing',
      body: [
        'Every scope and probe passes frequencies only up to a limit, its bandwidth. Near that limit and above it, readings come out smaller than the real signal.',
        'A digital scope takes samples of the signal. If it samples too slowly for the signal, for example at a very long TIME / DIV, the screen can show a false, slower wave. This is called aliasing. A trace that looks wrong at a long TIME / DIV is worth checking at a shorter one.',
      ],
    },
    {
      title: 'A scope is not a voltage tester',
      body: [
        'A scope shows signals in low-voltage circuits like this one. Checking whether a point carries a dangerous voltage takes an instrument rated for that job and a qualified person, never a bench scope.',
      ],
    },
  ],
  tour: [
    {
      id: 't_screen',
      anchor: ['ew.06.drawing', 'ew.06.readouts'],
      says: 'The scope screen is a grid 10 divisions wide and 8 tall. The trace is the generator’s voltage over time. Readouts: PK-PK (peak to peak), RMS (root mean square, the wave’s effective level) and PERIOD.',
    },
    {
      id: 't_key',
      anchor: 'ew.06.key',
      says: 'The generator, G, is fixed at a 1 kHz sine wave, 1 V peak. Its OUTPUT goes to the probe tip and its REFERENCE, the marked reference point, to the scope’s clip.',
    },
    {
      id: 't_scales',
      anchor: ['ew.06.time_div', 'ew.06.volts_div'],
      says: 'TIME / DIV sets the time each division across stands for. VOLTS / DIV sets the voltage each division up or down stands for.',
    },
    {
      id: 't_signal',
      anchor: ['ew.06.offset', 'ew.06.coupling'],
      says: 'OFFSET adds a steady +2 V to the generator’s output. COUPLING DC shows everything at the probe tip; AC blocks the steady part and shows the changing part.',
    },
    {
      id: 't_probe',
      anchor: ['ew.06.probe', 'ew.06.load'],
      says: 'PROBE / SCOPE SET gives the probe’s factor and the factor the scope expects. LOAD puts a 50 Ω resistor across the generator’s output.',
    },
    {
      id: 't_clip',
      anchor: 'ew.06.clip',
      says: 'CLIP is the scope’s reference clip. It is joined through the scope to wall-power ground, so it stays on REFERENCE. The bench refuses OUTPUT and says why.',
    },
  ],
  introduces: ['drawing', 'key', 'readouts', 'offset', 'coupling', 'time_div', 'volts_div', 'probe', 'load', 'clip'],
  walkthrough: [
    {
      id: 'two_cycles',
      anchor: ['ew.06.time_div', 'ew.06.drawing'],
      do: 'Tap TIME / DIV and pick 0.2 ms.',
      notice: 'Two whole cycles fill the screen. One cycle spans 5 divisions, and 5 divisions times 0.2 ms is 1 ms: the period of a 1 kHz wave.',
      why: 'TIME / DIV sets the time each division across stands for. 10 divisions at 0.2 ms show 2 ms, room for two cycles of 1 ms each.',
      target: { control: 'time_div', value: '0_2_ms' },
    },
    {
      id: 'size_1v',
      anchor: ['ew.06.volts_div', 'ew.06.drawing', 'ew.06.readouts'],
      do: 'Tap VOLTS / DIV and pick 1 V.',
      notice: 'The wave is 2 divisions tall, from 1 division below the center line to 1 division above: 1 V peak, 2 V peak to peak. RMS reads 707.1 mV.',
      why: 'VOLTS / DIV sets the voltage each division up or down stands for. For a sine wave, RMS is the peak divided by about 1.414: 1 V divided by 1.414 is 707.1 mV.',
      target: { control: 'volts_div', value: '1_v' },
    },
    {
      id: 'offset_up',
      anchor: ['ew.06.offset', 'ew.06.drawing'],
      do: 'Tap OFFSET and pick +2 V.',
      notice: 'The whole wave moves up 2 divisions. It swings from +1 V to +3 V around +2 V, still 2 V peak to peak. RMS reads 2.121 V, because on DC coupling RMS counts the steady 2 V too.',
      why: 'An offset adds a steady voltage to the signal. On DC coupling the scope shows everything at the probe tip, the steady part and the changing part.',
      target: { control: 'offset', value: 'plus_2v' },
    },
    {
      id: 'coupling_ac',
      anchor: ['ew.06.coupling', 'ew.06.drawing'],
      do: 'Tap COUPLING and pick AC.',
      notice: 'The wave sits back on the center line, from −1 V to +1 V. AC coupling blocked the steady +2 V and passed the 1 kHz wave.',
      why: 'AC coupling puts a capacitor in the scope’s input. On a real scope the trace takes a moment to settle, and very low frequencies are weakened as well.',
      target: { control: 'coupling', value: 'ac' },
    },
    {
      id: 'probe_mismatch',
      anchor: ['ew.06.probe', 'ew.06.readouts'],
      do: 'Tap PROBE / SCOPE SET and pick ×10 PROBE, SCOPE ×1.',
      notice: 'Peak to peak reads 200 mV and the wave shrinks to a fifth of a division: ten times too small. The signal did not change; the scope’s setting is wrong.',
      why: 'A ×10 probe divides the signal by ten before the scope. The scope multiplies the reading back only when it is set to ×10 too.',
      target: { control: 'probe', value: 'x10_set_x1' },
    },
    {
      id: 'probe_match',
      anchor: ['ew.06.probe', 'ew.06.readouts'],
      do: 'Tap PROBE / SCOPE SET and pick ×10 PROBE, SCOPE ×10.',
      notice: 'Peak to peak reads 2 V again and the wave is 2 divisions tall. The scope’s setting now matches the probe.',
      why: 'When the scope’s setting matches the probe, every voltage reading shows the true voltage at the probe tip. A ×10 probe is often chosen because it draws less current from the circuit than a ×1 probe.',
      target: { control: 'probe', value: 'x10_set_x10' },
    },
    {
      id: 'load_50',
      anchor: ['ew.06.load', 'ew.06.readouts'],
      do: 'Tap LOAD and pick 50 Ω.',
      notice: 'Peak to peak reads 1 V and RMS reads 353.6 mV, both half of their values with LOAD OPEN. The peak is half of the 1 V peak to peak: 500 mV.',
      why: 'The generator’s 50 Ω output resistance and the 50 Ω load form a divider, so the load gets half the voltage. Many generators label their level as if this load were there.',
      target: { control: 'load', value: 'ohm_50' },
    },
  ],
  task: [
    {
      id: 'e06_t1',
      text: 'With the ×1 probe and LOAD OPEN, set TIME / DIV to 0.2 ms and VOLTS / DIV to 1 V or 0.5 V. Two whole cycles fill the screen, and the 2 V peak to peak wave is easy to read.',
      proof: ['e06_cycles_2', 'e06_size_good'],
    },
    {
      id: 'e06_t2',
      text: 'Set OFFSET to +2 V with COUPLING on DC, then on AC. On DC the wave swings from +1 V to +3 V; on AC the wave sits back on the center line.',
      proof: ['e06_offset_dc', 'e06_offset_ac'],
    },
    {
      id: 'e06_t3',
      text: 'With LOAD OPEN, set PROBE / SCOPE SET to ×10 PROBE, SCOPE ×1, then to ×10 PROBE, SCOPE ×10. Peak to peak reads 200 mV, then the true 2 V.',
      proof: ['e06_probe_low', 'e06_probe_matched'],
    },
    {
      id: 'e06_t4',
      text: 'With the probe and the scope set to the same factor and the wave on the center line (OFFSET 0 V, or COUPLING AC), set LOAD to 50 Ω. Peak to peak drops to 1 V, half of the 2 V with LOAD OPEN.',
      proof: ['e06_load_50'],
    },
  ],
};
