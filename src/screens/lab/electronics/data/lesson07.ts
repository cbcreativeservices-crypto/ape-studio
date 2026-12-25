/**
 * Electronics Workbench Lab — Lesson 7, "Measurement literacy and signal
 * tracing" (spec §7 Lesson 7; plan §4 row 7). Pure data, zero React.
 * Builder DATA-B, 2026-12-14. Every default here is PAUSED for the owner's
 * review [MD:D89].
 *
 * THE BENCH
 *   Generator → TP1 → ATTENUATOR → TP2 → GAIN STAGE → TP3 → OUTPUT STAGE → TP4
 *   (across the load). The scope's reference clip is fixed on the chain's
 *   marked reference point (0 V); no clip control on this page.
 *   Generator: 1 kHz, swinging ±1 V (peak 1 V) for BOTH waves, no DC.
 *   Attenuator: ideal, passes one fifth (ratio 0.2, −13.98 dB), no DC.
 *   Gain stage: ideal, gain 2 (+6.02 dB) on a 9 V supply; its input is AC
 *   coupled and its output rests at 4.5 V DC (its operating point), so TP3
 *   carries 4.5 V DC with the signal riding on it.
 *   Output stage: ideal, a coupling capacitor that passes the signal unchanged
 *   (gain 1) and blocks the 4.5 V DC; TP4 is across the load, so TP4 is 0 V DC
 *   and, when the path is open, the load holds TP4 at 0 V (not floating).
 *   TOOL METER DC: reads the DC level only (the average); every audio wave
 *   here averages to 0 V.
 *   TOOL SCOPE: AC coupled (Lesson 6); its RMS readout is the RMS of the
 *   signal WITHOUT its DC level; the trace shows the wave's shape and peaks.
 *   The drawing prints, beside each TP, the healthy chain's level for the
 *   present WAVE (scope RMS) and its DC level: the learner's prediction.
 *
 * LEVELS TABLE (the engine must match these exactly; RMS shown as fmt prints it)
 *                 METER DC   SCOPE, WAVE SINE          SCOPE, WAVE SQUARE
 *                            RMS        peak           RMS        peak
 *   healthy chain (and JOB 2 at every TP)
 *   TP1           0 V        707.1 mV   1 V            1 V        1 V
 *   TP2           0 V        141.4 mV   200 mV         200 mV     200 mV
 *   TP3           4.5 V      282.8 mV   400 mV         400 mV     400 mV
 *   TP4           0 V        282.8 mV   400 mV         400 mV     400 mV
 *   JOB 1: open path inside the OUTPUT stage (between TP3 and TP4)
 *   TP1..TP3 as healthy; TP4: METER DC 0 V, SCOPE 0 V RMS, 0 V peak (flat line)
 *   JOB 2: no fault; every TP as healthy
 *   JOB 3: wrong gain in the GAIN STAGE (gain 4, +12.04 dB, instead of 2)
 *   TP1, TP2 as healthy; TP3: METER DC 4.5 V, SINE 565.7 mV RMS / 800 mV peak,
 *   SQUARE 800 mV RMS / 800 mV peak; TP4: METER DC 0 V, scope as TP3
 *   (No clipping anywhere: 4.5 V ± 0.8 V stays inside the 9 V supply.)
 *   Exact values: 1/√2 = 0.70711 V; 0.2/√2 = 0.14142 V; 0.4/√2 = 0.28284 V;
 *   0.8/√2 = 0.56569 V; 20·log10(2) = 6.0206 dB; 20·log10(4) = 12.041 dB.
 *
 * START: job=1, test_point=tp1, tool=meter_dc, wave=sine, found=none
 *        (found=none: no FOUND IT key lit)
 *
 * CONTROLS (value ids as the page reports them)
 *   job:        1 | 2 | 3
 *   test_point: tp1 | tp2 | tp3 | tp4
 *   tool:       meter_dc | scope
 *   wave:       sine | square
 *   found:      attenuator | gain_stage | output | no_fault
 *
 * EVIDENCE RULE (spec: "require evidence, not guessing the fault name")
 *   A READING = tool=scope at a test point while that job is on the bench
 *   (either wave). Readings are kept per job for the visit. Required readings:
 *     JOB 1: tp3 AND tp4   → right answer output
 *     JOB 2: tp1 AND tp4   → right answer no_fault
 *     JOB 3: tp2 AND tp3   → right answer gain_stage
 *   A FOUND IT tap before the job's required readings exist → e07_not_enough,
 *   whichever key was tapped (so a guess never reveals right or wrong; the
 *   caption never names which test points are required).
 *   After them: the right key → e07_found_right (JOB 1, 3) or
 *   e07_no_fault_right (JOB 2); a wrong key → e07_found_wrong.
 *   Changing JOB clears the FOUND IT selection (not the readings).
 *
 * TASK DONE WHEN (unit e07_trace): FOUND IT has been counted right for job 1,
 *   job 2 and job 3, each after that job's required readings.
 *   The guide walks JOB 1 as the worked example; JOB 2 and JOB 3 are the
 *   learner's own. No POWER key on this page: nothing is rewired.
 *
 * KEEP for scope_tp1:    test_point=tp1, wave=sine
 * KEEP for square_tp1:   test_point=tp1, tool=scope
 * KEEP for read_tp2:     job=1, tool=scope, wave=square
 * KEEP for read_tp3:     job ∈ {1, 2}, tool=scope, wave=square
 * KEEP for meter_tp3:    test_point=tp3
 * KEEP for scope_tp3:    job ∈ {1, 2}, test_point=tp3, wave=square
 * KEEP for read_tp4:     job=1, tool=scope, wave=square
 * KEEP for found_output: job=1, with JOB 1 readings at tp3 and tp4 taken
 *
 * Spec numbers in this file: 200 mV RMS in (0.2 V), 400 mV RMS out (0.4 V),
 * gain 2 = +6.02 dB; ±1 V square = 1 V RMS; ±1 V sine = 707.1 mV RMS.
 */
import type { ElectronicsLessonDef } from '../labTypes';

export const LESSON_07: ElectronicsLessonDef = {
  id: 'e07_tracing',
  num: 7,
  section: 'B',
  title: 'Measurement literacy and signal tracing',
  purpose:
    'Finding a fault in a signal chain starts with a prediction: what each test point should read. You’ll see how to compare each reading with its prediction, which tool answers which question, how a gain is written in decibels, and why RMS (root mean square: the steady voltage that would heat a resistor just as much) is not always the peak divided by 1.414.',
  points: [
    'Predict before you probe. The drawing prints the level the healthy chain should show at each test point (TP1 to TP4, the marked places to measure). A fault sits between a test point that matches its prediction and the next one that does not.',
    'Each question has its tool. Use the meter on DC to read a steady DC (direct current) level. Use the scope to see clipping, which flattens the top or bottom of a wave. To find an open connection, use the meter on Ω or BEEP with the power off, or trace the signal with the scope. To measure frequency response, how the level changes with frequency, use the generator and the scope together.',
    'A point can carry a DC level and an audio signal at once. The gain stage runs on a 9 V supply and its output rests at 4.5 V DC (its operating point), so the signal can swing both up and down. The meter on DC reads that 4.5 V; the scope on AC coupling, which blocks the steady DC part, shows only the signal, centered on the screen’s 0 V line.',
    'Gain is the output divided by the input. 200 mV RMS in and 400 mV RMS out is a gain of 2. Both readings must be taken the same way, for example both as RMS.',
    'A gain is also written in decibels (dB). 0 dB means the same size, a plus sign means larger and a minus sign smaller: twice the voltage is +6.02 dB, half is −6.02 dB and one fifth is −13.98 dB.',
    'RMS depends on the wave’s shape. A sine wave that swings from −1 V to +1 V is 707.1 mV RMS, its peak divided by about 1.414. A square wave that swings from −1 V to +1 V is always a full 1 V away from 0 V, so it is 1 V RMS.',
  ],
  figure: {
    caption:
      'The chain as blocks in a row: the generator, the attenuator (it makes the signal smaller), the gain stage (it makes the signal larger) and the output stage driving a load. Test points TP1 to TP4 sit after the generator and after each stage, with the level the healthy chain should show printed under each one. Under the chain is the instrument TOOL picks: the scope screen or the meter.',
    key: [
      'G: the signal generator, 1 kHz, swinging from −1 V to +1 V (1 V peak)',
      'Box: one stage of the chain; ATTEN is the attenuator, GAIN the gain stage, OUTPUT the output stage',
      'Arrowhead: the direction the signal travels',
      'TP1, TP2, TP3, TP4: the test points, where the probe can go',
      'Level printed under a TP: what the healthy chain should read there',
      '9 V: the gain stage’s supply',
      'Lit box: the stage FOUND IT names',
      'Amber probe: the probe, touching the test point picked; that TP turns amber too',
      'Grid: the scope screen; each square is one division',
      'Flag marked 1 and center line: where 0 V sits for CH1 (channel 1, the scope input the probe feeds)',
      'Trace: the signal’s voltage over time; up is a higher voltage, right is later',
      'Meter: the multimeter on DC volts, its screen above three jacks',
    ],
  },
  model:
    'MODEL: an ideal 1 kHz generator swinging from −1 V to +1 V (1 V peak) feeds an ideal attenuator that passes one fifth, an ideal gain stage (gain 2, output resting at 4.5 V DC on a 9 V supply) and an output stage that passes the signal to the load unchanged and blocks the DC; the scope is AC coupled, its RMS readout leaves out the DC level, and it sets its own VOLTS / DIV at each test point (1 V, 200 mV, 500 mV and 500 mV at TP1 to TP4).',
  interaction: {
    kind: 'simulator',
    unit: 'e07_trace',
    intro:
      'Three jobs share this chain. In each job, one stage may have a fault, or the whole chain may be working. Read the test points, compare each reading with the level printed under its test point, then name the stage with FOUND IT. An answer counts only after you have taken the readings that prove it.',
    controls: [
      { id: 'job', label: 'JOB', range: '1 / 2 / 3', note: 'Picks which of three chains is on the bench. The number says nothing about the fault.' },
      { id: 'test_point', label: 'TEST POINT', range: 'TP1 / TP2 / TP3 / TP4', note: 'Moves the probe to a test point. GAIN FROM gives the change in decibels from the test point just before it in the chain, once you have read that point on SCOPE with the same WAVE.' },
      { id: 'tool', label: 'TOOL', range: 'METER DC / SCOPE', note: 'METER DC reads the steady DC level; SCOPE, AC coupled, shows the signal and its RMS.' },
      { id: 'wave', label: 'WAVE', range: 'SINE / SQUARE', note: 'The generator’s wave. Both swing from −1 V to +1 V at 1 kHz.' },
      { id: 'found', label: 'FOUND IT', range: 'NO ANSWER / ATTENUATOR / GAIN STAGE / OUTPUT / NO FAULT', note: 'Names the stage that holds the fault, or NO FAULT. NO ANSWER takes your answer back.' },
    ],
    states: [
      {
        id: 'e07_meter_dc',
        label: 'METER DC on the chain',
        caption:
          'METER DC reads only the steady level: 0 V at TP1, TP2 and TP4, and 4.5 V at TP3, where the gain stage’s output rests. An audio signal averages to zero, so the meter on DC does not show the signal at all.',
      },
      {
        id: 'e07_tp1_sine',
        label: 'TP1, sine',
        caption: 'TP1 reads 707.1 mV RMS, and the wave swings from −1 V to +1 V: this is the generator’s sine wave, as predicted. For a sine wave, RMS is the peak divided by about 1.414.',
      },
      {
        id: 'e07_tp1_square',
        label: 'TP1, square',
        caption: 'TP1 reads 1 V RMS, and the wave swings from −1 V to +1 V like the sine wave. The square wave sits at its peaks all the time, so its RMS equals its peak.',
      },
      {
        id: 'e07_tp2',
        label: 'TP2 as predicted',
        caption: 'TP2 reads one fifth of the reading at TP1: 200 mV RMS with the square wave, 141.4 mV RMS with the sine wave. That matches the prediction, so the attenuator works. GAIN FROM TP1 gives the change in decibels: a minus sign means smaller.',
      },
      {
        id: 'e07_tp3_ok',
        label: 'TP3 as predicted',
        caption: 'TP3 reads twice the reading at TP2: 400 mV RMS with the square wave, 282.8 mV RMS with the sine wave. That is a gain of 2, as predicted, so the gain stage works. On METER DC, TP3 reads 4.5 V: the steady level this signal swings around.',
      },
      {
        id: 'e07_tp3_high',
        label: 'TP3 too large',
        caption:
          'TP3 reads 800 mV RMS with the square wave (565.7 mV RMS with the sine wave), though TP2 matches its prediction. That is four times the reading at TP2, a gain of 4, where the drawing predicts a gain of 2.',
      },
      {
        id: 'e07_tp4_ok',
        label: 'TP4 as predicted',
        caption: 'TP4 reads the same as TP3: 400 mV RMS with the square wave, 282.8 mV RMS with the sine wave. The output stage passes the signal to the load unchanged, as predicted.',
      },
      {
        id: 'e07_tp4_high',
        label: 'TP4 too large',
        caption: 'TP4 reads 800 mV RMS with the square wave (565.7 mV RMS with the sine wave), the same as the reading at TP3. The output stage passes on whatever reaches it, so a level that is wrong at TP3 is wrong here too.',
      },
      {
        id: 'e07_tp_alone',
        label: 'Test point read without the one before it',
        caption: 'Compare this reading with the level printed under its test point. GAIN FROM shows no number: the test point just before this one has not been read on SCOPE with this WAVE in this job. Read it too, because a stage is judged by the signal going in and the signal coming out.',
      },
      {
        id: 'e07_tp4_open',
        label: 'TP4 has no signal',
        caption: 'TP4 reads 0 V: a flat line, though TP3 carries the predicted signal. The signal goes into the output stage and does not come out, so the fault is between TP3 and TP4. GAIN FROM TP3 shows no number: with no signal out, the ratio is 0, and a ratio of 0 has no decibel number.',
      },
      {
        id: 'e07_not_enough',
        label: 'Not enough readings yet',
        caption:
          'Not counted yet. A fault is proven by two scope readings: the predicted signal going into a stage and a wrong signal coming out of it. NO FAULT is proven by the predicted signal at the chain’s input and at its output. Take those readings, then tap FOUND IT again.',
      },
      {
        id: 'e07_found_right',
        label: 'Fault found',
        caption: 'Counted. Your readings on each side of that stage show the predicted signal going in and a wrong signal coming out.',
      },
      {
        id: 'e07_no_fault_right',
        label: 'No fault found',
        caption: 'Counted. The input and the output both match their predictions, so this chain works as drawn. When someone reports a problem, a failed part is not always the cause.',
      },
      {
        id: 'e07_found_wrong',
        label: 'Not what the readings prove',
        caption: 'Your readings do not prove that answer. Compare each reading with the level printed under its test point: a fault sits after the last test point that matches and before the first one that does not. If every reading matches, the answer is NO FAULT.',
      },
    ],
  },
  checks: [
    {
      id: 'e07_q1',
      prompt: 'A stage reads 200 mV RMS at its input and 400 mV RMS at its output, both on the scope. What is its gain?',
      choices: [
        {
          id: 'a_3db',
          text: '2, which is +3.01 dB.',
          why: '+3.01 dB is a power ratio of 2, which uses 10 times the logarithm. A voltage ratio uses 20 times the logarithm, so a voltage gain of 2 is +6.02 dB.',
        },
        {
          id: 'b_half',
          text: '0.5, which is −6.02 dB.',
          why: 'Gain is the output divided by the input, not the input divided by the output: 400 mV divided by 200 mV is 2.',
        },
        {
          id: 'c_6db',
          text: '2, which is +6.02 dB.',
          why: 'Right. 400 mV divided by 200 mV is 2, and 20 times the base-10 logarithm of 2 is +6.02 dB.',
        },
      ],
      correctId: 'c_6db',
    },
    {
      id: 'e07_q2',
      prompt: 'Which question is matched with the right tool?',
      choices: [
        {
          id: 'a_freq_response',
          text: 'How does the level change with frequency? The generator and the scope.',
          why: 'Right. Frequency response is measured by setting the generator to one frequency after another and reading the level on the scope at each one.',
        },
        {
          id: 'b_clip_meter',
          text: 'Is the gain stage’s output clipping at its top or bottom? The meter on DC.',
          why: 'The meter on DC shows only the average level, not the wave’s shape. A flattened top or bottom is seen on the scope.',
        },
        {
          id: 'c_open_powered',
          text: 'Is a connection between two stages open? The meter on Ω with the power on.',
          why: 'Ω and BEEP readings are taken with the power off, because the meter sends its own test current. With the power on, trace the signal with the scope instead.',
        },
        {
          id: 'd_dc_ac_scope',
          text: 'What is the gain stage’s resting DC level? The scope on AC coupling.',
          why: 'AC coupling removes the steady DC level, so the scope would show the signal centered on 0 V. The meter on DC reads the resting level.',
        },
      ],
      correctId: 'a_freq_response',
    },
    {
      id: 'e07_q3',
      prompt: 'A sine wave and a square wave both swing from −1 V to +1 V. What are their RMS values?',
      choices: [
        {
          id: 'a_both_707',
          text: 'Both are 707.1 mV RMS, because RMS is always the peak divided by 1.414.',
          why: 'Dividing the peak by about 1.414 works for a sine wave only. A square wave sits at its peak the whole time, so its RMS equals its peak: 1 V.',
        },
        {
          id: 'b_right',
          text: 'The sine wave is 707.1 mV RMS and the square wave is 1 V RMS.',
          why: 'Right. RMS depends on the shape of the wave as well as its peak.',
        },
        {
          id: 'c_reversed',
          text: 'The sine wave is 1 V RMS and the square wave is 707.1 mV RMS.',
          why: 'It is the other way around. The square wave is a full 1 V away from 0 V the whole time, so its RMS is 1 V. The sine wave spends most of its time below its peak, so its RMS is lower.',
        },
      ],
      correctId: 'b_right',
    },
  ],
  checkUnit: 'e07_check',
  takeaway:
    'Predict every test point first, read each one with the tool that answers the question, and name a fault only when two readings bracket it: one that matches its prediction and the next one that does not.',
  glossary: ['RMS', 'Oscilloscope', 'Signal Generator', 'Operating point', 'Bias', 'Direct current', 'Decibel'],
  details: [
    {
      title: 'How the decibel number is worked out',
      body: [
        'The decibel number of a voltage ratio is 20 times the base-10 logarithm of that ratio. The base-10 logarithm of a number is the exponent that turns 10 into that number: the logarithm of 100 is 2, because 10 × 10 is 100.',
        'The logarithm of 2 is about 0.301, so twice the voltage is 20 × 0.301, about +6.02 dB.',
      ],
    },
    {
      title: 'Power ratios in decibels',
      body: [
        'A power ratio uses 10 times the logarithm, not 20: twice the power is +3.01 dB. A voltage ratio and a power ratio give the same decibel number only when both voltages are measured across equal resistances.',
      ],
    },
    {
      title: 'Uncertainty and the noise floor',
      body: [
        'No reading is exact. Every instrument has an accuracy limit, and every circuit has some noise, the small random signal that is always there (its level is the noise floor). When you compare a reading with its prediction, allow for a small difference.',
        'A reading close to the noise floor cannot tell a weak signal from no signal at all.',
      ],
    },
    {
      title: 'Measurement loading',
      body: [
        'A probe draws a little current from the point it touches. On a high-resistance point that can change the reading. A meter with a high input resistance, or a ×10 probe, disturbs the circuit less.',
      ],
    },
  ],
  tour: [
    {
      id: 't_chain',
      anchor: ['ew.07.drawing', 'ew.07.key'],
      says: 'Follow the arrowheads along the chain: the generator, the attenuator (it makes the signal smaller), the gain stage (it makes the signal larger) and the output stage driving a load.',
    },
    {
      id: 't_predict',
      anchor: 'ew.07.drawing',
      says: 'TP1 to TP4 are the test points. Under each one is the level the healthy chain should show with the TOOL you picked. That is your prediction: compare every reading with it.',
    },
    {
      id: 't_job',
      anchor: 'ew.07.job',
      says: 'JOB picks one of three chains. One has an open path, one has the wrong gain and one has no fault. The job numbers do not say which is which.',
    },
    {
      id: 't_probe',
      anchor: ['ew.07.test_point', 'ew.07.tool', 'ew.07.wave'],
      says: 'TEST POINT moves the probe. TOOL picks METER DC, for the steady direct current level, or SCOPE, for the signal and its RMS (root mean square). WAVE picks a sine or a square wave.',
    },
    {
      id: 't_record',
      anchor: ['ew.07.readouts', 'ew.07.record'],
      says: 'The readout shows the reading you are taking now. The record lists this job’s readings, newest first, and counts any earlier ones that do not fit. Its columns are TP, TOOL, SHOULD READ and READS.',
    },
    {
      id: 't_found',
      anchor: 'ew.07.found',
      says: 'FOUND IT names the stage that holds the fault, or NO FAULT. An answer counts only after you have taken the readings that prove it.',
    },
  ],
  introduces: ['drawing', 'key', 'job', 'test_point', 'tool', 'wave', 'readouts', 'record', 'found'],
  walkthrough: [
    {
      id: 'scope_tp1',
      anchor: ['ew.07.tool', 'ew.07.readouts'],
      do: 'Tap TOOL and pick SCOPE.',
      notice: 'TP1 reads 707.1 mV RMS, and the wave swings from −1 V to +1 V: this is the generator’s sine wave, as predicted. On METER DC, TP1 reads 0 V, because the signal averages to zero.',
      why: 'The meter on DC shows one thing: the steady level. To see an audio signal and measure its RMS, use the scope.',
      target: { control: 'tool', value: 'scope' },
    },
    {
      id: 'square_tp1',
      anchor: ['ew.07.wave', 'ew.07.readouts'],
      do: 'Tap WAVE and pick SQUARE.',
      notice: 'TP1 now reads 1 V RMS. The square wave swings from −1 V to +1 V like the sine wave, but it sits at its peaks all the time, so its RMS equals its peak.',
      why: 'RMS depends on the shape of the wave. The peak divided by about 1.414 gives the RMS of a sine wave only: 707.1 mV for the sine wave, 1 V for the square wave.',
      target: { control: 'wave', value: 'square' },
    },
    {
      id: 'read_tp2',
      anchor: ['ew.07.test_point', 'ew.07.readouts'],
      do: 'Tap TEST POINT and pick TP2.',
      notice: 'TP2 reads 200 mV RMS, one fifth of TP1’s 1 V RMS, as predicted. GAIN FROM TP1 reads −13.98 dB (decibels). The trace looks as tall as at TP1, but it is now drawn at 200 mV per division, not 1 V.',
      why: 'In decibels (dB), 0 dB means the same size, a plus sign larger and a minus sign smaller: one fifth is −13.98 dB. The attenuator matches its prediction, so it is not where the fault is.',
      target: { control: 'test_point', value: 'tp2' },
    },
    {
      id: 'read_tp3',
      anchor: ['ew.07.test_point', 'ew.07.readouts'],
      do: 'Tap TEST POINT and pick TP3.',
      notice: 'TP3 reads 400 mV RMS, twice the 200 mV RMS at TP2, as predicted: GAIN FROM TP2 reads +6.02 dB. At 500 mV per division the trace looks shorter than at TP2, though the signal is larger.',
      why: 'Each doubling of the voltage adds about 6 dB: a gain of 2 is +6.02 dB, and a gain of 4 would be +12.04 dB.',
      target: { control: 'test_point', value: 'tp3' },
    },
    {
      id: 'meter_tp3',
      anchor: ['ew.07.tool', 'ew.07.readouts'],
      do: 'Tap TOOL and pick METER DC.',
      notice: 'TP3 reads 4.5 V on the meter: the gain stage’s output rests at 4.5 V, the steady level the signal swings around.',
      why: 'The meter on DC and the scope on AC coupling show different things at one point: the steady level, and the signal on it.',
      target: { control: 'tool', value: 'meter_dc' },
    },
    {
      id: 'scope_tp3',
      anchor: ['ew.07.tool', 'ew.07.drawing', 'ew.07.readouts'],
      do: 'Tap TOOL and pick SCOPE.',
      notice: 'TP3 reads 400 mV RMS again, with the wave centered on the screen’s 0 V line: AC coupling leaves out the steady 4.5 V.',
      why: 'AC coupling blocks the steady DC part, so the scope shows only the signal. The meter on DC reads the level the signal rides on.',
      target: { control: 'tool', value: 'scope' },
    },
    {
      id: 'read_tp4',
      anchor: ['ew.07.test_point', 'ew.07.readouts', 'ew.07.record'],
      do: 'Tap TEST POINT and pick TP4.',
      notice: 'TP4 reads 0 V, a flat line, though TP3 reads 400 mV RMS. The signal goes into the output stage and does not come out.',
      why: 'A fault sits between the last test point that matches its prediction and the first one that does not. Here those are TP3 and TP4.',
      target: { control: 'test_point', value: 'tp4' },
    },
    {
      id: 'found_output',
      anchor: ['ew.07.found', 'ew.07.record'],
      do: 'Tap FOUND IT and pick OUTPUT.',
      notice: 'Counted. The predicted signal goes into the output stage at TP3, and nothing comes out at TP4: the fault is in the output stage.',
      why: 'The answer counts because two readings prove it. Naming a stage without them would be a guess.',
      target: { control: 'found', value: 'output' },
      showMe: false,
    },
  ],
  task: [
    {
      id: 'e07_t1',
      text: 'In JOB 1, read the test points on SCOPE and compare each reading with the level printed under the test point. Then use FOUND IT to name the stage between the last matching reading and the first wrong reading.',
      proof: ['e07_tp4_open', 'e07_found_right'],
    },
    {
      id: 'e07_t2',
      text: 'In JOB 2, read the test points on SCOPE and compare each reading with the level printed under the test point. Then use FOUND IT to name what the readings prove: a stage, or NO FAULT.',
      proof: ['e07_no_fault_right'],
    },
    {
      id: 'e07_t3',
      text: 'In JOB 3, read the test points on SCOPE and compare each reading with the level printed under the test point. Then use FOUND IT to name what the readings prove: a stage, or NO FAULT.',
      proof: ['e07_tp3_high', 'e07_found_right'],
    },
  ],
};
