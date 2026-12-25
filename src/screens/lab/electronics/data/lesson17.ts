/**
 * Electronics Workbench Lab — Lesson 17, "The analog / digital boundary"
 * (spec §9 Lesson 17; plan §4 row 17). Pure data, zero React. Builder DATAD.
 *
 * Bench: an audio interface as blocks, no supply to switch (a block drawing
 * and a sampling close-up, not a circuit the learner powers or rewires), so
 * this lesson has NO POWER control and nothing is refused.
 *   BLOCKS view: IN (analog input stage) → AAF (anti-alias filter) → ADC →
 *     DSP (digital processing) → DAC → REC (reconstruction filter) → OUT
 *     (output buffer); CLK (sample clock) feeds the ADC and the DAC. Each
 *     block has a test point. A symptom card sits below the drawing.
 *   SAMPLING view: the test signal (dashed line), the sample dots, and the
 *     wave rebuilt from the samples (solid line), with full-scale lines.
 *   Sampling rate fs = 8 kHz (this demonstration's rate, not the phone's).
 *     Nyquist = fs / 2 = 4 kHz. Ideal (brick-wall) anti-alias filter: passes
 *     everything below 4 kHz, removes everything above, "in this model".
 *     1 kHz → 8 samples per cycle, rebuilt 1 kHz.
 *     3 kHz → below 4 kHz, rebuilt 3 kHz (fewer than three samples a cycle).
 *     5 kHz, FILTER IN  → removed before the ADC: rebuilt wave flat (0).
 *     5 kHz, FILTER OUT → alias |fs − f| = 8 − 5 = 3 kHz. Samples are exactly
 *       −sin(2π·3k·n/fs) (sin(2π·5n/8) = −sin(2π·3n/8)): a 3 kHz sine, upside down.
 *     FILTER OUT with 1 kHz or 3 kHz changes nothing (nothing above 4 kHz).
 *   LEVEL too_hot: the wave exceeds the converter's full scale; every sample
 *     past full scale is written AS full scale: the sample dots sit flat on the
 *     FS lines. A lower graph shows the same samples × 0.5 (−6.02 dB digital
 *     volume): the dots that sat on full scale still sit in a flat row.
 *     BLOCKS view: the ADC block shows OVER (state e17_blocks_over).
 *   SYMPTOM card (page-held, not a control): four symptoms in this fixed
 *     order; a right BLOCK pick marks it right and turns the card to the next.
 *       1 e17_sym_alias    right block = filter
 *       2 e17_sym_overload right block = converter
 *       3 e17_sym_clicks   right block = clock
 *       4 e17_sym_output   right block = output
 *     A wrong pick shows that symptom's *_wrong caption; the card stays.
 *     After the fourth: state e17_all_found. Picking NONE then starts the
 *     card again at the first symptom (a lab can always be done again).
 *   BLOCKS view with FILTER OUT: the anti-alias filter block is marked
 *     BYPASSED (state e17_blocks_filter_out).
 *
 * Controls (value ids as the page reports them):
 *   view   VIEW    blocks | sampling
 *   freq   FREQ    1_khz | 3_khz | 5_khz          (SAMPLING view)
 *   filter FILTER  in | out                       (both views: SAMPLING trace / BLOCKS bypass mark)
 *   level  LEVEL   normal | too_hot               (both views)
 *   block  BLOCK   none | filter | converter | clock | output   (BLOCKS view; START = none picked)
 *   FREQ is locked in the BLOCKS view and BLOCK in the SAMPLING view, each
 *   with its reason (D75). Refused while POWER is ON: not applicable (no POWER).
 *
 * START: view=sampling, freq=1_khz, filter=in, level=normal, block=none,
 *   symptom card at symptom 1.
 *
 * TASK DONE WHEN (unit e17_blocks), all of:
 *   • view=sampling, freq=5_khz, filter=out shown (the false 3 kHz);
 *   • all four symptom cards answered right with BLOCK (filter, converter,
 *     clock, output, in that order).
 *
 * KEEP for freq_5k: view=sampling, filter=in, level=normal
 * KEEP for filter_out: view=sampling, freq=5_khz, level=normal
 * KEEP for view_blocks: (none)
 * KEEP for pick_filter: (none) the symptom card at symptom 1; REQUIRES view=blocks (asked first, so not a KEEP), card <= 3, with words that bring the card there (bug hunt 2, 2026-12-16)
 * KEEP for pick_converter: (none) the symptom card at symptom 2; REQUIRES view=blocks (asked first, so not a KEEP), 3 <= card <= 5, with words that bring the card there (bug hunt 2, 2026-12-16)
 * KEEP for pick_clock: (none) the symptom card at symptom 3; REQUIRES view=blocks (asked first, so not a KEEP), 5 <= card <= 7, with words that bring the card there (bug hunt 2, 2026-12-16)
 * KEEP for pick_output: (none) the symptom card at symptom 4; REQUIRES view=blocks (asked first, so not a KEEP), 7 <= card <= 9, with words that bring the card there (bug hunt 2, 2026-12-16)
 */
import type { ElectronicsLessonDef } from '../labTypes';

export const LESSON_17: ElectronicsLessonDef = {
  id: 'e17_digital_boundary',
  num: 17,
  section: 'D',
  title: 'The analog / digital boundary',
  purpose:
    'An audio interface turns a voltage into numbers and turns numbers back into a voltage. You’ll see what each block on its board does, why a frequency above half the sampling rate comes out as a false one, and which block to test first for each kind of fault.',
  points: [
    'An audio interface passes the signal through a chain of blocks: an input stage; an anti-alias filter (a low-pass filter that removes frequencies too high to sample); the analog-to-digital converter (ADC), which measures the voltage at every tick of the clock and writes it as a number; digital processing; the digital-to-analog converter (DAC); a reconstruction filter that smooths the steps back into a wave; and an output buffer that drives the cable.',
    'Sampling 8,000 times a second (8 kHz) can only carry frequencies below 4 kHz. That limit, half the sampling rate, is called the Nyquist frequency. A higher frequency comes out as a false lower one: a 5 kHz sine becomes 3 kHz, because 8 kHz − 5 kHz = 3 kHz. This is aliasing.',
    'The anti-alias filter has to act before the converter. Once sampled, a false 3 kHz gives the same numbers as a real 3 kHz, and nothing later in the chain can tell them apart. In a real interface the filter rarely fails; a false pitch more often comes from a wrong sample-rate or clock setting.',
    'Three places can clip: the analog input stage, the converter at its full scale (the largest number it can write), and the output stage. A signal too hot (too high in level) for the converter is clipped right there, and turning the digital volume down afterward cannot repair it.',
    'The clock times every sample, so a clock fault can disturb every channel at once. Digital circuits switch fast and draw current in sharp bursts, and those bursts can leak into the audio as noise. So a board keeps its digital and analog parts apart, and it keeps their supply rails and their return paths (the routes current takes back to its source) apart too.',
    'Each sample is also rounded to the nearest step the converter can write, which is called quantization. The Digital Audio Systems lab covers sampling and bit depth (how many steps each sample can use) in detail.',
  ],
  figure: {
    caption:
      'Two views of one audio interface. BLOCKS: the blocks from input to output, their test points, and the symptom card. SAMPLING: the test signal, the dots where the converter samples it, and the wave those samples rebuild.',
    key: [
      'IN: the analog input stage',
      'AAF: the anti-alias filter',
      'ADC: the analog-to-digital converter',
      'CLK: the sample clock, which times both converters',
      'DSP: the digital processing',
      'DAC: the digital-to-analog converter',
      'REC: the reconstruction filter',
      'OUT: the output buffer',
      'TP: a test point, where a signal can be measured',
      'Dashed line: the test signal going in',
      'Dots: the samples the converter writes',
      'Solid line: the wave rebuilt from the samples',
      'FS lines: the converter’s full scale, top and bottom',
      'OVER: the converter’s input is past full scale',
    ],
  },
  model:
    'MODEL: a teaching converter that samples 8,000 times a second (8 kHz), far slower than the rate the phone plays sound at, with an ideal anti-alias filter that removes everything above 4 kHz and passes everything below. Real converters usually sample much faster first and do most of this filtering inside the converter chip; the drawing shows the filter as its own block to make its job visible. The samples are drawn without the converter’s rounding, which is far too fine to see at this size.',
  interaction: {
    kind: 'simulator',
    unit: 'e17_blocks',
    intro:
      'This bench is a block drawing of an audio interface and a close-up of its converter. Send test frequencies through it, take the anti-alias filter out to see a false frequency appear, then match each symptom to the block to test first.',
    controls: [
      { id: 'view', label: 'VIEW', range: 'BLOCKS / SAMPLING', note: 'Shows the block drawing or the close-up of the converter’s samples.' },
      { id: 'freq', label: 'FREQ', range: '1 kHz / 3 kHz / 5 kHz', note: 'Sets the frequency of the test tone, in the SAMPLING view.' },
      { id: 'filter', label: 'FILTER', range: 'IN / OUT', note: 'Puts the anti-alias filter in the signal path or takes it out.' },
      { id: 'level', label: 'LEVEL', range: 'NORMAL / TOO HOT', note: 'TOO HOT sends a signal bigger than the converter’s full scale.' },
      {
        id: 'block',
        label: 'BLOCK',
        range: 'NONE / ANTI-ALIAS FILTER / CONVERTER / CLOCK / OUTPUT STAGE',
        note: 'Picks the block to test first for the symptom on the card, in the BLOCKS view.',
      },
    ],
    states: [
      {
        id: 'e17_blocks',
        label: 'Blocks',
        caption:
          'The signal runs from the input stage through the anti-alias filter into the ADC, then through digital processing, the DAC, the reconstruction filter and the output buffer. The clock times both converters.',
      },
      {
        id: 'e17_sample_1k',
        label: 'SAMPLING, 1 kHz',
        caption:
          'The converter measures the 1 kHz wave 8,000 times a second: eight samples in every cycle. The wave rebuilt from those samples matches the test signal.',
      },
      {
        id: 'e17_sample_3k',
        label: 'SAMPLING, 3 kHz',
        caption:
          'At 3 kHz there are fewer than three samples in each cycle, but 3 kHz is below 4 kHz, half of 8 kHz, so the rebuilt wave is still a true 3 kHz.',
      },
      {
        id: 'e17_filtered_5k',
        label: 'SAMPLING, 5 kHz, FILTER IN',
        caption:
          '5 kHz is above 4 kHz, half of 8 kHz, so the anti-alias filter removes it before the converter. No samples carry it, and the rebuilt wave is a flat line.',
      },
      {
        id: 'e17_alias',
        label: 'SAMPLING, 5 kHz, FILTER OUT',
        caption:
          'With no filter, the converter samples the 5 kHz wave. Its samples are exactly those of a 3 kHz sine, upside down, so the rebuilt wave is a false 3 kHz: 8 kHz − 5 kHz = 3 kHz. This is aliasing.',
      },
      {
        id: 'e17_filter_out_low',
        label: 'FILTER OUT at 1 kHz or 3 kHz',
        caption:
          'Below 4 kHz the filter has nothing to remove, so taking it out changes nothing at 1 kHz or 3 kHz. It matters only for frequencies above 4 kHz.',
      },
      {
        id: 'e17_too_hot',
        label: 'LEVEL TOO HOT',
        caption:
          'The wave is bigger than the converter’s full scale, so every sample past full scale is written as full scale: those sample dots sit flat on the FS lines. The lower graph is the same recording turned down afterward to half its level, −6.02 dB (decibels). The wave is smaller, but those dots still sit in a flat row. Between the dots the solid line, the wave rebuilt from them, can bulge past the FS lines; the dots are the numbers actually stored, and their flat rows are the clipping, written into the recording. In the BLOCKS view the ADC shows OVER.',
      },
      {
        id: 'e17_sym_alias',
        label: 'Symptom: a false pitch',
        caption: 'SYMPTOM: The 8 kHz sample-rate setting has been checked and is right. A 5 kHz test tone goes in, and a 3 kHz pitch that was never played comes out instead.',
      },
      {
        id: 'e17_sym_alias_right',
        label: 'Symptom: a false pitch, right block',
        caption:
          'Right. A false lower frequency is aliasing. The anti-alias filter should remove 5 kHz before the converter, so the test point between the filter and the converter shows whether it did.',
      },
      {
        id: 'e17_sym_alias_wrong',
        label: 'Symptom: a false pitch, wrong block',
        caption:
          'Not the first place to test. A pitch that was never played appeared below the one that was: that is a sign that a frequency too high to sample has reached the converter.',
      },
      {
        id: 'e17_sym_overload',
        label: 'Symptom: flat-topped recordings',
        caption:
          'SYMPTOM: Loud passages record with harsh, flat-topped distortion. The recording level meter hits its top, and turning the digital volume down after recording does not remove the distortion.',
      },
      {
        id: 'e17_sym_overload_right',
        label: 'Symptom: flat-topped recordings, right block',
        caption:
          'Right. The tops were cut flat where the signal met the converter’s full scale. The level at the converter’s input is the reading to take, and the fix is a lower level going in, because digital volume comes too late.',
      },
      {
        id: 'e17_sym_overload_wrong',
        label: 'Symptom: flat-topped recordings, wrong block',
        caption:
          'Not the first place to test. The recording level meter hits its top and the damage is already in the recording, so look where the signal is turned into numbers.',
      },
      {
        id: 'e17_sym_clicks',
        label: 'Symptom: clicks on every channel',
        caption: 'SYMPTOM: Every channel clicks at the same random moments, whatever is being recorded.',
      },
      {
        id: 'e17_sym_clicks_right',
        label: 'Symptom: clicks on every channel, right block',
        caption:
          'Right. The clock times every converter at once, so a clock fault shows on every channel at the same instant.',
      },
      {
        id: 'e17_sym_clicks_wrong',
        label: 'Symptom: clicks on every channel, wrong block',
        caption:
          'Not the first place to test. The clicks hit every channel at the same moment, so look for the block that every channel shares.',
      },
      {
        id: 'e17_sym_output',
        label: 'Symptom: distortion on playback only',
        caption:
          'SYMPTOM: Recordings play back clean on another system, but this interface distorts when its playback level is turned up, even with the track well below full scale.',
      },
      {
        id: 'e17_sym_output_right',
        label: 'Symptom: distortion on playback only, right block',
        caption:
          'Right. The numbers are clean and well below full scale, so the clipping happens after the DAC, in the analog output stage. The output buffer’s test point is where to measure.',
      },
      {
        id: 'e17_sym_output_wrong',
        label: 'Symptom: distortion on playback only, wrong block',
        caption:
          'Not the first place to test. The recording itself is clean, so the fault is somewhere after the numbers turn back into a voltage.',
      },
      {
        id: 'e17_all_found',
        label: 'All four symptoms traced',
        caption:
          'Each symptom pointed at one block: a false pitch at the anti-alias filter, flat tops in the recording at the converter, clicks on every channel at the clock, and distortion on playback only at the output stage. To trace them again, pick NONE on BLOCK and the card starts over at the first symptom.',
      },
      {
        id: 'e17_blocks_filter_out',
        label: 'Blocks, FILTER OUT',
        caption:
          'With FILTER OUT the anti-alias filter is bypassed and the signal reaches the ADC unfiltered. Any frequency above half the 8 kHz sampling rate now gets sampled and comes out as a false lower frequency.',
      },
      {
        id: 'e17_blocks_over',
        label: 'Blocks, ADC OVER',
        caption:
          'LEVEL TOO HOT: ADC IN reads more than FS, the converter’s full scale, so the ADC shows OVER. Every sample past full scale is written as full scale, so the clipping is in the recording itself.',
      },
    ],
  },
  task: [
    {
      id: 'e17_t1',
      text: 'In the SAMPLING view, set FREQ to 5 kHz and FILTER to OUT, and read 3 kHz coming out: a false frequency.',
      proof: ['e17_alias'],
    },
    {
      id: 'e17_t2',
      text: 'In the BLOCKS view, use BLOCK to pick the block to test first for each symptom on the card, until all four symptoms are traced.',
      proof: ['e17_all_found'],
    },
    {
      id: 'e17_t3',
      text: 'In the SAMPLING view, set LEVEL to TOO HOT: the dots past full scale sit flat on the FS lines, and in the lower graph, turned down afterward, they still sit in a flat row.',
      proof: ['e17_too_hot'],
    },
  ],
  checks: [
    {
      id: 'e17_q1',
      prompt: 'A converter samples 8,000 times a second, and nothing filters its input. A 5 kHz sine arrives. What comes out?',
      choices: [
        {
          id: 'a_5k',
          text: 'The same 5 kHz sine.',
          why: 'Sampling 8,000 times a second can only carry frequencies below 4 kHz. 5 kHz is above that, so it cannot come out as 5 kHz.',
        },
        {
          id: 'b_3k',
          text: 'A false 3 kHz sine.',
          why: 'Right. Above half the sampling rate, a frequency folds back: 8 kHz − 5 kHz = 3 kHz. This is aliasing.',
        },
        {
          id: 'c_nothing',
          text: 'Nothing, because the converter skips frequencies it cannot carry.',
          why: 'Removing them is the anti-alias filter’s job. With no filter, the converter samples the 5 kHz anyway and writes a false 3 kHz.',
        },
      ],
      correctId: 'b_3k',
    },
    {
      id: 'e17_q2',
      prompt:
        'A recording clipped at the converter’s full scale. Can turning the digital volume down afterward remove the flat tops?',
      choices: [
        {
          id: 'a_yes_6db',
          text: 'Yes, if it is turned down by at least 6 dB (decibels).',
          why: 'Turning the volume down makes the whole wave smaller, flat tops included. The shape was cut when the samples were written.',
        },
        {
          id: 'b_no',
          text: 'No. The flat tops are already in the samples.',
          why: 'Right. The flat tops were written into the samples, and turning the volume down only makes them smaller. The fix is a lower level going into the converter, before the numbers are written.',
        },
        {
          id: 'c_yes',
          text: 'Yes, because digital volume puts back the missing tops.',
          why: 'The tops were never written: every sample past full scale was stored as full scale. Nothing after the converter knows what the tops were.',
        },
      ],
      correctId: 'b_no',
    },
    {
      id: 'e17_q3',
      prompt: 'Why does the anti-alias filter sit before the converter and not after it?',
      choices: [
        {
          id: 'a_before',
          text: 'After sampling, a false 3 kHz gives the same numbers as a real one.',
          why: 'Right. Once sampled, nothing later in the chain can pick the false 3 kHz out. The only place the 5 kHz can still be told apart is before it is sampled, so the filter removes it there.',
        },
        {
          id: 'b_voltage_only',
          text: 'Because a filter can only work on a voltage, never on numbers.',
          why: 'Digital filters exist and work on numbers. The reason is that after sampling, the false frequency looks exactly like a real one.',
        },
        {
          id: 'c_either',
          text: 'It could sit on either side; putting it before the converter is just tidier.',
          why: 'After the converter, the 5 kHz is already a false 3 kHz. A filter there would have to remove real 3 kHz along with it.',
        },
      ],
      correctId: 'a_before',
    },
  ],
  checkUnit: 'e17_check',
  takeaway:
    'Frequencies above half the sampling rate have to be removed before the converter, and a level too hot for the converter is clipped for good. A symptom points to a block first, and then to the test point at that block.',
  glossary: ['Analog-to-digital conversion', 'Sample Rate', 'Nyquist Frequency', 'Aliasing', 'Low-Pass Filter', 'Quantization', 'dBFS'],
  details: [
    {
      title: 'Other blocks on an audio board',
      body: [
        'A codec chip often holds the ADC and the DAC in one package. A comparator is a part like an op-amp that only reports which of two voltages is higher; a clip light can use one. Digital logic works with just two voltage levels, high and low.',
        'Some outputs use Class D, which switches the output parts fully on and off very fast and then filters the result. Protection parts at the jacks catch static sparks and wrong connections before they reach the chips.',
      ],
    },
  ],
  tour: [
    {
      id: 't_drawing',
      anchor: ['ew.17.drawing', 'ew.17.key'],
      says: 'This close-up shows a 1 kHz (kilohertz) test tone (dashed line), the dots where the converter samples it 8,000 times a second, and the wave rebuilt from those dots (solid line).',
    },
    {
      id: 't_readouts',
      anchor: ['ew.17.readouts', 'ew.17.cards'],
      says: 'The readouts show the sampling rate (8 kHz), the frequency going in and the frequency coming out. In the BLOCKS view a symptom card describes a fault to trace.',
    },
    {
      id: 't_signal_keys',
      anchor: ['ew.17.freq', 'ew.17.filter', 'ew.17.level'],
      says: 'FREQ sets the test tone to 1, 3 or 5 kHz. FILTER puts the anti-alias filter in or takes it out. LEVEL TOO HOT sends more than the converter can write.',
    },
    {
      id: 't_blocks',
      anchor: ['ew.17.view', 'ew.17.block'],
      says: 'VIEW switches between this close-up and the block drawing of the whole interface. BLOCK picks the block to test first for the symptom on the card.',
    },
  ],
  introduces: ['drawing', 'key', 'readouts', 'cards', 'view', 'freq', 'filter', 'level', 'block'],
  walkthrough: [
    {
      id: 'freq_5k',
      anchor: ['ew.17.freq', 'ew.17.drawing'],
      do: 'Tap FREQ and pick 5 kHz.',
      notice:
        'The test signal is now 5 kHz, but the rebuilt wave is a flat line. 5 kHz is above 4 kHz, half of 8 kHz, so the anti-alias filter removes it before the converter.',
      why: 'Sampling 8,000 times a second can only carry frequencies below 4 kHz, half the sampling rate. The filter removes anything higher before it can be sampled.',
      target: { control: 'freq', value: '5_khz' },
    },
    {
      id: 'filter_out',
      anchor: ['ew.17.filter', 'ew.17.drawing', 'ew.17.readouts'],
      do: 'Tap FILTER and pick OUT.',
      notice:
        'Dots now land on the 5 kHz wave, and the wave they rebuild is 3 kHz: the readout shows 3 kHz coming out. A false frequency has appeared. This is aliasing.',
      why: 'At 8,000 samples a second, a 5 kHz sine and a 3 kHz sine turned upside down give the very same dots: 8 kHz − 5 kHz = 3 kHz. The converter cannot tell them apart.',
      target: { control: 'filter', value: 'out' },
    },
    {
      id: 'view_blocks',
      anchor: ['ew.17.view', 'ew.17.drawing', 'ew.17.cards'],
      do: 'Tap VIEW and pick BLOCKS.',
      notice:
        'The drawing shows the interface’s blocks from input to output and their test points. The symptom card below the drawing describes a fault.',
      why: 'Tracing a fault starts with the block the symptom points to, then the test point at that block. Guessing a part from the sound alone skips the evidence.',
      target: { control: 'view', value: 'blocks' },
    },
    {
      id: 'pick_filter',
      anchor: ['ew.17.block', 'ew.17.cards'],
      do: 'Tap BLOCK and pick the block to test first for the false 3 kHz pitch on the symptom card.',
      notice:
        'The card marks ANTI-ALIAS FILTER right and turns to the next symptom. A false lower frequency is aliasing, which that filter is there to prevent.',
      why: 'The filter should remove 5 kHz before the converter. The test point between the filter and the converter shows whether it did.',
      target: { control: 'block', value: 'filter' },
      showMe: false,
    },
    {
      id: 'pick_converter',
      anchor: ['ew.17.block', 'ew.17.cards'],
      do: 'Tap BLOCK and pick the block to test first for flat-topped distortion that digital volume cannot remove.',
      notice:
        'The card marks CONVERTER right and turns to the next symptom. The tops were cut where the signal met the converter’s full scale.',
      why: 'Full scale is the largest number the converter can write. A signal past it is clipped in the samples, so the fix is a lower level going in. LEVEL TOO HOT shows this in the SAMPLING view.',
      target: { control: 'block', value: 'converter' },
      showMe: false,
    },
    {
      id: 'pick_clock',
      anchor: ['ew.17.block', 'ew.17.cards'],
      do: 'Tap BLOCK and pick the block to test first for clicks on every channel at the same moment.',
      notice:
        'The card marks CLOCK right and turns to the next symptom. The clock times every converter, so a clock fault lands on every channel at once.',
      why: 'When a symptom hits all channels together, the first suspect is something they all share. Of the blocks on the BLOCK key, the clock is the one every channel shares.',
      target: { control: 'block', value: 'clock' },
      showMe: false,
    },
    {
      id: 'pick_output',
      anchor: ['ew.17.block', 'ew.17.cards'],
      do: 'Tap BLOCK and pick the block to test first for distortion that appears only on this interface’s output.',
      notice:
        'The card marks OUTPUT STAGE right: all four symptoms are traced. The recording was clean, so the clipping happened after the digital-to-analog converter turned the numbers back into a voltage.',
      why: 'Three places can clip: the input stage, the converter at its full scale, and the output stage. Knowing which one tells you where to measure.',
      target: { control: 'block', value: 'output' },
      showMe: false,
    },
  ],
};
