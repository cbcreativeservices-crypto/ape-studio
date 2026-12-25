/**
 * Electronics Workbench Lab, Lesson 8: "Resistors, potentiometers and
 * loading" (spec §8 Lesson 8; plan §4 row 8). Pure data, zero React.
 *
 * Bench: a passive volume control. A 1 V test signal source with its own
 * output resistance (SOURCE), a 10 kΩ potentiometer (WIPER, TAPER, FAULT) and
 * a load (LOAD). VIEW DIRECT leaves the potentiometer out so the source feeds
 * the load directly (the spec's loading numbers need the source wired straight
 * to the load: with the pot in the path its own 10 kΩ track loads the source
 * too). No POWER key: the test signal always runs (as Lesson 11), so no
 * control here is refused while POWER is ON.
 *
 * Model assumed by every number below: ideal resistors; the source is 1 V
 * open-circuit; SOURCE LOW = 0 Ω; the potentiometer is 10 kΩ end to end;
 * readouts OUT (volts across the load), RATIO (OUT ÷ the 1 V open-circuit
 * voltage), LEVEL (20 log10 RATIO, dB). The LOG taper is an ILLUSTRATION
 * (spec: "labeled normalized illustrative log taper"); the text says "about
 * one tenth" at WIPER 50 % and quotes no dB figure for it, so any illustrative
 * curve that gives 0.09 to 0.11 at 50 % keeps the text true (suggested: the
 * two-segment "10 % at half rotation" curve, exactly 0.1 = −20.00 dB).
 *
 * Numbers (checked with engine/fmt.ts):
 *   DIRECT, SOURCE 10 kΩ, LOAD 10 kΩ:  RATIO 0.5, OUT 500 mV, LEVEL −6.02 dB
 *   DIRECT, SOURCE 10 kΩ, LOAD 100 kΩ: RATIO 0.9091, OUT 909.1 mV, LEVEL −0.83 dB
 *   DIRECT, LOAD OPEN (either SOURCE) or SOURCE LOW (any LOAD): 1 V, 0.00 dB
 *   WITH POT, SOURCE LOW, LOAD OPEN, LINEAR, WIPER 50 %: 0.5, 500 mV, −6.02 dB
 *   WITH POT, SOURCE LOW, LOAD 10 kΩ, LINEAR, WIPER 50 %: 5 kΩ ∥ 10 kΩ =
 *     3.333 kΩ, RATIO 0.4, OUT 400 mV, LEVEL −7.96 dB
 *   OPEN WIPER + LOAD OPEN: the output connects to nothing: OUT = no reading
 *     (—), never 0 V. OPEN WIPER + a LOAD: the load holds OUT at 0 V.
 *   DIRTY WIPER: at some WIPER positions (the engine's, deterministic) the wiper
 *     loses contact and OUT drops out exactly as OPEN WIPER; elsewhere normal.
 *   WIPER, TAPER and FAULT have no effect in VIEW DIRECT (show them locked
 *   with the reason, D75).
 *   WITH POT, FAULT NONE, any setting the named states do not cover (START
 *   included): the general state e08_pot_turning (lead's rule E2).
 *
 * START: view=pot, source=low, load=open, wiper=100, taper=linear, fault=none.
 *
 * TASK DONE WHEN all of these have been seen (any order):
 *   (a) view=pot, source=low, load=open, fault=none, wiper=50, taper=linear;
 *   (b) the same with taper=log;
 *   (c) view=direct, source=r10k, load=r10k;
 *   (d) view=direct, source=r10k, load=r100k;
 *   (e) view=pot, fault=dirty_wiper with WIPER inside a dirty spot (state
 *       e08_dirty_dropout; FX3 2026-12-15: the learner sees the dropout);
 *   (f) view=pot, source=low, taper=linear, wiper=50, fault=none, load=r10k
 *       (e08_pot_loaded: the load changes the taper, the takeaway's second idea).
 * DIRTY WIPER: e08_dirty_wiper while the wiper touches the track, e08_dirty_dropout
 * inside a dirty spot. The graph's y axis is the track's RESISTANCE below the
 * wiper, ticks in ohms of the 10 kΩ track (the taper; FX3, EX2-A-003, round 5
 * WK3-B-8-01); as a share it equals RATIO only with SOURCE LOW and LOAD OPEN.
 *
 * KEEP for wiper_half: view=pot, source=low, load=open, taper=linear, fault=none
 * KEEP for taper_log: view=pot, source=low, load=open, wiper=50, fault=none
 * KEEP for fault_dirty: view=pot, wiper=50, taper=log, source=low, load=open
 * KEEP for dirty_spot: view=pot, fault=dirty_wiper
 * KEEP for view_direct: source=low, load=open
 * KEEP for source_10k: view=direct, load=open
 * KEEP for load_10k: view=direct, source=r10k
 * KEEP for load_100k: view=direct, source=r10k
 */
import type { ElectronicsLessonDef } from '../labTypes';

export const LESSON_08: ElectronicsLessonDef = {
  id: 'e08_pots_loading',
  num: 8,
  section: 'C',
  title: 'Resistors, potentiometers and loading',
  purpose:
    'A volume knob is a potentiometer: a resistor with a sliding contact. You’ll see how it divides a signal, why two knobs with the same value can feel different, and why the input a signal feeds changes the voltage that arrives.',
  points: [
    'A fixed resistor has one marked value, a tolerance (how far the real part may be from that value) and a power rating (how much heat it can handle). A potentiometer is a resistor track with a sliding contact, the wiper, that picks off part of the voltage across the track.',
    'Used as a volume control, a potentiometer is a voltage divider (two resistances that split a voltage between them). On a linear taper the resistance changes evenly as the knob turns. On a log taper, also called an audio taper, it changes slowly at first and quickly near the top. Tapers differ between parts; no one curve is standard.',
    'Every source has its own output resistance, and every input it feeds is a load. The two form a divider. A load equal to the source resistance gets half the voltage, 6.02 decibels down (−6.02 dB). A load ten times larger gets 0.9091 of it (−0.83 dB).',
    'Resistance is one number in ohms that does not change with frequency. Impedance is the total opposition a circuit gives to alternating current (AC), also in ohms: its resistance together with any opposition from capacitors and coils, which changes with frequency. Audio inputs and outputs are described by their impedance.',
    'A dirty or worn track makes the wiper lose contact at some positions: the sound cuts out or crackles as the knob turns. The symptom alone does not say which repair is right.',
  ],
  figure: {
    caption:
      'A 1 V RMS (root mean square, the signal’s effective level) test signal source with its own output resistance feeds the two ends of a 10 kΩ potentiometer, and the wiper feeds the load. With VIEW DIRECT the potentiometer is left out and the source feeds the load directly. WITH POT, a small graph below the circuit plots the LINEAR and LOG taper curves: how much of the 10 kΩ track’s resistance sits below the wiper at each WIPER setting, from 0 Ω to 10 kΩ.',
    key: [
      'Circle with a wave: the 1 V RMS test signal source',
      'RS: the source’s own output resistance',
      'Zigzag with an arrow: the potentiometer; the arrow is the wiper',
      'RL: the load, the input the signal feeds',
      'OUT: the point where the voltage across the load is read',
      'REF: the circuit’s reference point, 0 V',
      'Solid line on the graph: the LINEAR taper',
      'Dashed line on the graph: the LOG taper, an illustration',
      'Wire with a gap: the wiper has lost contact with the track',
      'Shaded band on the graph: a dirty spot on the track',
      'Dot on the graph: where WIPER sits on the selected taper curve',
    ],
  },
  model:
    'MODEL: ideal resistors, a 1 V RMS test signal and a 10 kΩ potentiometer. SOURCE LOW is 0 Ω. The LOG taper is an illustration: real parts follow different curves.',
  interaction: {
    kind: 'simulator',
    unit: 'e08_loading',
    intro:
      'This bench is a passive volume control: a test signal source, a potentiometer and a load. Turn the knob, change the taper, put in a fault, then take the potentiometer out and watch what the load alone does to the voltage. This bench has no POWER key, so the test signal always runs and you change LOAD and SOURCE while it runs. It is like moving a patch cable (a short cable that joins two pieces of equipment) while a signal is playing. On a bench with POWER, as in Lessons 2 to 5, parts change only with POWER OFF.',
    controls: [
      {
        id: 'view',
        label: 'VIEW',
        range: 'WITH POT / DIRECT',
        note: 'WITH POT puts the volume control between the source and the load. DIRECT wires the source straight to the load.',
      },
      {
        id: 'source',
        label: 'SOURCE',
        range: 'LOW (0 Ω) / 10 kΩ',
        note: 'The source’s own output resistance.',
      },
      {
        id: 'load',
        label: 'LOAD',
        range: 'OPEN / 10 kΩ / 100 kΩ',
        note: 'The input the signal feeds: nothing connected, a 10 kΩ input or a 100 kΩ input.',
      },
      {
        id: 'wiper',
        label: 'WIPER',
        range: '0 to 100 % in 1 % steps',
        note: 'Turns the volume control: where the wiper sits along the track. It works only WITH POT.',
      },
      {
        id: 'taper',
        label: 'TAPER',
        range: 'LINEAR / LOG',
        note: 'How the track’s resistance is spread over the turn of the knob. It works only WITH POT.',
      },
      {
        id: 'fault',
        label: 'FAULT',
        range: 'NONE / OPEN WIPER / DIRTY WIPER',
        note: 'Puts a fault in the volume control. It works only WITH POT.',
      },
    ],
    states: [
      {
        id: 'e08_pot_linear_half',
        label: 'Linear taper at half rotation, no load',
        caption:
          'With SOURCE LOW and LOAD OPEN, OUT reads 500 mV: RATIO 0.5, LEVEL −6.02 dB. On a linear track, half the rotation gives half the voltage.',
      },
      {
        id: 'e08_pot_log_half',
        label: 'Log taper at half rotation, no load',
        caption:
          'At WIPER 50 % the illustrated LOG track gives about one tenth of the 1 V source. A log taper keeps the level low through the first part of the turn and rises quickly near the top.',
      },
      {
        id: 'e08_pot_loaded',
        label: 'Linear taper at half rotation, 10 kΩ load',
        caption:
          'OUT falls to 400 mV: RATIO 0.4, LEVEL −7.96 dB, against 500 mV with LOAD OPEN. The load sits across the lower half of the track and pulls the output down.',
      },
      {
        id: 'e08_pot_turning',
        label: 'Volume control at this setting',
        caption:
          'The wiper splits the track into two parts, a voltage divider. OUT, RATIO and LEVEL show how much of the 1 V source reaches OUT at this WIPER setting. When OUT reads 0 V, LEVEL shows no reading: a level in decibels needs some signal.',
      },
      {
        id: 'e08_open_wiper_unloaded',
        label: 'Open wiper, no load',
        caption:
          'The wiper no longer touches the track, so the output is connected to nothing. A point connected to nothing has no defined voltage, so OUT shows no reading at all, not 0 V. A real meter touched there becomes the load itself, so it shows about 0 V, or a small voltage that wanders because of hum.',
      },
      {
        id: 'e08_open_wiper_loaded',
        label: 'Open wiper with a load',
        caption:
          'The wiper no longer touches the track. The load connects the output to 0 V, so OUT reads 0 V and no signal reaches the load: the sound stops. LEVEL shows no reading, because a level in decibels needs some signal.',
      },
      {
        id: 'e08_dirty_wiper',
        label: 'Dirty wiper',
        caption:
          'The shaded bands on the taper graph are the dirty spots on the track. Here the wiper is outside them and OUT reads normally. Drag WIPER into a band and OUT drops out. In a real volume control, you hear that as a crackle or a cut as the knob turns.',
      },
      {
        id: 'e08_dirty_dropout',
        label: 'Dirty wiper on a dirty spot',
        caption:
          'The wiper sits on a dirty spot, a shaded band on the graph, and loses contact: no signal reaches OUT. With LOAD OPEN, OUT shows no reading; with a load fitted, the load holds OUT at 0 V. The sound alone does not say which repair is right.',
      },
      {
        id: 'e08_direct_open',
        label: 'Direct, no load',
        caption:
          'With LOAD OPEN no current flows, so no voltage is lost inside the source: OUT reads the full 1 V with either SOURCE setting.',
      },
      {
        id: 'e08_direct_low_source',
        label: 'Direct, SOURCE LOW with a load',
        caption:
          'SOURCE LOW has 0 Ω of its own, so nothing is lost inside the source. With any LOAD, OUT reads the full 1 V: RATIO 1, LEVEL 0.00 dB.',
      },
      {
        id: 'e08_matching',
        label: '10 kΩ source into a 10 kΩ load',
        caption:
          'OUT reads 500 mV: RATIO 0.5, LEVEL −6.02 dB. The source’s 10 kΩ and the 10 kΩ load split the 1 V equally. Equal source and load resistance is called matching.',
      },
      {
        id: 'e08_bridging',
        label: '10 kΩ source into a 100 kΩ load',
        caption:
          'OUT reads 909.1 mV: RATIO 0.9091, LEVEL −0.83 dB. With a load ten times the source resistance, little voltage is lost. Using a load much larger than the source resistance is called bridging.',
      },
    ],
  },
  checks: [
    {
      id: 'e08_q1',
      prompt:
        'A source with 10 kΩ of output resistance feeds a 10 kΩ input. Compared with the source’s voltage with nothing connected, how much reaches the input?',
      choices: [
        {
          id: 'a_all',
          text: 'All of it, 0.00 dB, because the input only measures the voltage.',
          why: 'The input draws current, and that current passes through the source’s own 10 kΩ, which costs voltage. Only a source with 0 Ω of its own would deliver all of it.',
        },
        {
          id: 'b_half',
          text: 'Half of it, −6.02 dB.',
          why: 'Right. The source resistance and the input form a divider of two equal 10 kΩ resistances, so each gets half the voltage.',
        },
        {
          id: 'c_most',
          text: '0.9091 of it, −0.83 dB.',
          why: '0.9091 is what a 100 kΩ input gets from a 10 kΩ source. A 10 kΩ input, equal to the source resistance, gets half.',
        },
      ],
      correctId: 'b_half',
    },
    {
      id: 'e08_q2',
      prompt: 'A volume knob crackles and cuts out as it turns. What does that symptom alone tell you?',
      choices: [
        {
          id: 'a_replace',
          text: 'The track is worn through, so the whole potentiometer must be replaced.',
          why: 'A worn track is one possible cause, but a dirty track or a cracked solder joint at a terminal makes the same sound. The symptom alone does not pick the repair.',
        },
        {
          id: 'b_clean',
          text: 'The track is dirty, so cleaning it is the only repair it needs.',
          why: 'Dirt is one possible cause, but a worn track or a cracked solder joint at a terminal makes the same sound. The symptom alone does not pick the repair.',
        },
        {
          id: 'c_contact',
          text: 'Contact is lost somewhere; find the cause before picking a repair.',
          why: 'Right. The sound tells you contact comes and goes. A dirty track, a worn track and a cracked solder joint can all sound like this, so the cause has to be found before a repair is chosen.',
        },
      ],
      correctId: 'c_contact',
    },
    {
      id: 'e08_q3',
      prompt: 'What is the difference between resistance and impedance?',
      choices: [
        {
          id: 'a_frequency',
          text: 'Impedance is the total opposition to AC and can change with frequency; resistance does not.',
          why: 'Right. Both are measured in ohms. A resistor’s value stays the same at every frequency; the impedance of a capacitor, a coil or a loudspeaker changes with frequency.',
        },
        {
          id: 'b_same',
          text: 'They are two names for one thing, both measured in ohms and the same at every frequency.',
          why: 'They share a unit, the ohm, but impedance includes opposition that changes with frequency. Plain resistance does not change with frequency.',
        },
        {
          id: 'c_speakers',
          text: 'Impedance is a rating for loudspeakers only; every other part has resistance.',
          why: 'Every audio input and output has an impedance, and so do capacitors and coils. Loudspeakers are one common example, not the only one.',
        },
      ],
      correctId: 'a_frequency',
    },
  ],
  checkUnit: 'e08_check',
  takeaway:
    'A source and the input it feeds always form a divider, so little voltage is lost when the input’s resistance is much larger than the source’s own. A potentiometer is a divider you can turn, and a load across it changes how it behaves.',
  glossary: ['Resistance', 'Impedance', 'Voltage divider', 'Voltage', 'Attenuation', 'Decibel'],
  details: [
    {
      title: 'Bridging and matching',
      body: [
        'Matching means the load equals the source resistance. It moves the most power from the source to the load, but the load gets only half the voltage.',
        'An audio line connection carries a voltage signal, not power. So line inputs are built to bridge: their input impedance is many times the output impedance of the source that feeds them, and very little voltage is lost.',
      ],
    },
    {
      title: 'A load changes the taper',
      body: [
        'With WIPER at 50 % on the 10 kΩ linear track, the lower half of the track is 5 kΩ. With a 10 kΩ load across it, the two together make 3.333 kΩ, so the output falls from 0.5 to 0.4 of the input (−7.96 dB).',
        'That is why a volume control is drawn with the load it feeds: the same knob changes the level differently when it feeds a different input.',
      ],
    },
    {
      title: 'Why log tapers exist',
      body: [
        'Hearing judges loudness by ratios, not by equal steps of voltage. A log taper spreads the change in loudness more evenly across the turn of the knob than a linear taper does.',
        'The LOG curve on this bench is a drawing of the idea. Real audio taper parts follow different curves, so the part’s data sheet is the place to read the real one.',
      ],
    },
    {
      title: 'Signal ground and shield',
      body: [
        'Signal ground is the circuit’s 0 V reference, the conductor the signal returns through. A shield is a conductive cover that keeps interference off the wires inside it. In a balanced cable the two jobs use different conductors; in an unbalanced cable the shield also carries the signal’s return.',
        'Grounding & Electrical Fundamentals teaches shields, grounding and hum.',
      ],
    },
  ],
  tour: [
    {
      id: 't_drawing',
      anchor: 'ew.08.drawing',
      says: 'A 1 V RMS (one volt, root mean square) test signal source feeds a potentiometer (a resistor track with a sliding contact, the wiper). The wiper feeds the load: the input that receives the signal.',
    },
    {
      id: 't_key',
      anchor: 'ew.08.key',
      says: 'The key names every symbol: the source and RS (source resistance), the potentiometer and its wiper arrow, RL (load resistance), the OUT point, the two taper curves and the dot on the graph.',
    },
    {
      id: 't_readouts',
      anchor: 'ew.08.readouts',
      says: 'OUT is the voltage across the load. RATIO is OUT divided by the source’s 1 V: a gain, output over input, as in Lesson 7. LEVEL is that ratio in decibels (dB).',
    },
    {
      id: 't_pot_keys',
      anchor: ['ew.08.wiper', 'ew.08.taper', 'ew.08.fault'],
      says: 'WIPER turns the knob from 0 to 100 %. TAPER picks how the track’s resistance is spread: LINEAR (evenly) or LOG. FAULT puts a fault in the volume control.',
    },
    {
      id: 't_circuit_keys',
      anchor: ['ew.08.view', 'ew.08.source', 'ew.08.load'],
      says: 'VIEW shows the circuit WITH POT or DIRECT, the source wired straight to the load. SOURCE sets the source’s own resistance, LOW or 10 kΩ (kilohms). LOAD picks the input the signal feeds.',
    },
  ],
  introduces: ['drawing', 'key', 'readouts', 'view', 'source', 'load', 'wiper', 'taper', 'fault'],
  walkthrough: [
    {
      id: 'wiper_half',
      anchor: ['ew.08.wiper', 'ew.08.readouts'],
      do: 'Drag the WIPER slider to 50 %.',
      notice: 'OUT reads 500 mV (millivolts), half of the 1 V source: RATIO 0.5, LEVEL −6.02 dB. On a LINEAR track, half the rotation gives half the voltage.',
      why: 'The wiper splits the track into two resistances, a voltage divider. At 50 % on a linear track the two parts are equal, so with nothing loading the output, the output gets half the input.',
      target: { control: 'wiper', value: '50' },
    },
    {
      id: 'taper_log',
      anchor: ['ew.08.taper', 'ew.08.drawing', 'ew.08.readouts'],
      do: 'Tap TAPER and pick LOG.',
      notice: 'At WIPER 50 %, OUT drops from 500 mV on LINEAR to 100 mV on LOG, one tenth of the 1 V source. The LOG curve is an illustration: real parts follow different curves.',
      why: 'Hearing judges loudness by ratios. A log taper keeps the level low through the first part of the turn, so the change in loudness is spread more evenly across the turn of the knob.',
      target: { control: 'taper', value: 'log' },
    },
    {
      id: 'fault_dirty',
      anchor: ['ew.08.fault', 'ew.08.readouts'],
      do: 'Tap FAULT and pick DIRTY WIPER.',
      notice: 'Shaded bands appear on the taper graph: the dirty spots on the track. At WIPER 50 % the wiper is outside them, so OUT still reads 100 mV.',
      why: 'Dirt sits only at some places along the track, so the wiper loses contact only where the dirt is. Between those places it touches the track and works normally.',
      target: { control: 'fault', value: 'dirty_wiper' },
    },
    {
      id: 'dirty_spot',
      anchor: ['ew.08.wiper', 'ew.08.drawing', 'ew.08.readouts'],
      do: 'Drag the WIPER slider to 47 %.',
      notice: 'OUT shows no reading: at WIPER 47 % the wiper sits on a dirty spot, a shaded band on the graph, and loses contact. In a real volume control, you hear that as a crackle or a cut as the knob turns.',
      why: 'A dirty track, a worn track or a cracked solder joint at a terminal can all make this same sound. The sound alone does not tell which one it is, or which repair is right.',
      target: { control: 'wiper', value: '47' },
    },
    {
      id: 'view_direct',
      anchor: ['ew.08.view', 'ew.08.drawing', 'ew.08.readouts'],
      do: 'Tap VIEW and pick DIRECT.',
      notice: 'The potentiometer is out of the drawing: the source connects straight to OUT. SOURCE LOW has 0 Ω (ohms) and LOAD is OPEN, so OUT reads the full 1 V, LEVEL 0.00 dB.',
      why: 'Without the potentiometer, only two things set the voltage that arrives: the source’s own resistance and the load.',
      target: { control: 'view', value: 'direct' },
    },
    {
      id: 'source_10k',
      anchor: ['ew.08.source', 'ew.08.readouts'],
      do: 'Tap SOURCE and pick 10 kΩ.',
      notice: 'OUT reads 1 V, the same as with SOURCE LOW. With LOAD OPEN no current flows, so no voltage is lost across the source’s own 10 kΩ.',
      why: 'Every source has some resistance inside it, its output resistance. It costs voltage only when a load draws current through it.',
      target: { control: 'source', value: 'r10k' },
    },
    {
      id: 'load_10k',
      anchor: ['ew.08.load', 'ew.08.readouts'],
      do: 'Tap LOAD and pick 10 kΩ.',
      notice: 'OUT reads 500 mV: RATIO 0.5, LEVEL −6.02 dB. The source’s 10 kΩ and the 10 kΩ load split the 1 V equally.',
      why: 'The source resistance and the load form a voltage divider. Making the two values equal is called matching, and it leaves the load only half the voltage.',
      target: { control: 'load', value: 'r10k' },
    },
    {
      id: 'load_100k',
      anchor: ['ew.08.load', 'ew.08.readouts'],
      do: 'Tap LOAD and pick 100 kΩ.',
      notice: 'OUT reads 909.1 mV: RATIO 0.9091, LEVEL −0.83 dB, against 500 mV with LOAD 10 kΩ. With a load ten times the source resistance, little voltage is lost.',
      why: 'Audio line inputs are built this way, which is called bridging: their input impedance (the opposition to an alternating signal, in ohms) is many times the output impedance of the source feeding them, so very little voltage is lost.',
      target: { control: 'load', value: 'r100k' },
    },
  ],
  task: [
    {
      id: 'e08_t1',
      text: 'With VIEW set to WITH POT, SOURCE LOW, LOAD OPEN and FAULT NONE, set WIPER to 50 % on TAPER LINEAR and on TAPER LOG. OUT reads 500 mV on LINEAR and 100 mV on LOG, one tenth of the 1 V source.',
      proof: ['e08_pot_linear_half', 'e08_pot_log_half'],
    },
    {
      id: 'e08_t2',
      text: 'Tap VIEW and pick DIRECT. With SOURCE 10 kΩ, set LOAD to 10 kΩ and to 100 kΩ: OUT reads 500 mV, then 909.1 mV.',
      proof: ['e08_matching', 'e08_bridging'],
    },
    {
      id: 'e08_t3',
      text: 'With VIEW set to WITH POT, tap FAULT and pick DIRTY WIPER. Drag WIPER into a shaded band on the graph, for example 47 %: OUT shows no reading.',
      proof: ['e08_dirty_dropout'],
    },
    {
      id: 'e08_t4',
      text: 'With VIEW set to WITH POT, SOURCE LOW, TAPER LINEAR, WIPER 50 % and FAULT NONE, set LOAD to 10 kΩ: OUT falls from 500 mV with LOAD OPEN to 400 mV.',
      proof: ['e08_pot_loaded'],
    },
  ],
};
