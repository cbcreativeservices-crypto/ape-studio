/**
 * Electronics Workbench Lab, Lesson 10: "Inductors and transformers" (spec §8
 * Lesson 10; plan §4 row 10). Pure data, zero React.
 *
 * Bench: a 1 V RMS source with a current limit (SOURCE AC = a sine at FREQ;
 * SOURCE STEADY DC = 1 V that does not change) feeding either
 *   PART INDUCTOR: an ideal 10 mH inductor. Readouts REACTANCE (|XL| =
 *     2π f L, calculator xl) and I. 1 kHz: 62.83 Ω, 15.92 mA. 100 Hz:
 *     6.283 Ω, 159.2 mA. STEADY DC: 0 Ω, the source is shorted, the current
 *     limit holds it: a warning, never a number (state e10_inductor_dc).
 *   PART TRANSFORMER: an ideal 2 to 1 audio transformer (calculator
 *     transformer), LOAD OPEN or 600 Ω on the secondary. Readouts PRI (V, I),
 *     SEC (V, I), Z IN. AC, 600 Ω: PRI 1 V 416.7 µA; SEC 500 mV 833.3 µA;
 *     416.7 µW each side; Z IN 2.4 kΩ (2² × 600 Ω). LOAD OPEN: SEC 500 mV,
 *     0 µA both sides, Z IN shows no reading (open). FREQ makes no difference
 *     in the ideal model. STEADY DC: SEC shows one short pulse at switch-on,
 *     then 0 V; the primary is a near-short to steady DC, so the current limit
 *     holds the primary current (warning, no number; state e10_transformer_dc).
 *     PRI's voltage shows no reading too (FX3, EX-C-011): a source in current
 *     limit cannot hold its 1 V across a near-short winding, and the volts that
 *     remain depend on the winding's resistance, which the model leaves out
 *     (a real meter reads close to 0 V there; the caption says so in words and
 *     names the gap as this bench's: FX3, EX2-A-004).
 *     The SEC trace in the drawing shows that switch-on pulse.
 *
 * The source's current limit sits above 159.2 mA, so it acts only on the two
 * steady-DC shorts.
 *
 * Refused while POWER is ON: PART, LOAD (state e10_refused_power_on).
 * FREQ and SOURCE are source settings and work at either POWER setting.
 * LOAD has no effect with PART INDUCTOR (show it locked with the reason).
 *
 * START: power=off, part=inductor, freq=khz1, source=ac, load=r600.
 *
 * TASK DONE WHEN all have been seen (any order):
 *   (a) power=on, part=inductor, source=ac, freq=khz1;
 *   (b) power=on, part=inductor, source=ac, freq=hz100;
 *   (c) power=on, part=transformer, source=ac, load=r600;
 *   (d) power=on, part=transformer, source=dc.
 *
 * KEEP for power_on: part=inductor, freq=khz1, source=ac
 * KEEP for freq_100: power=on, part=inductor, source=ac
 * KEEP for part_transformer: power=off, load=r600
 * KEEP for power_on_transformer: part=transformer, load=r600, source=ac
 * KEEP for source_dc: power=on, part=transformer
 */
import type { ElectronicsLessonDef } from '../labTypes';

export const LESSON_10: ElectronicsLessonDef = {
  id: 'e10_inductors_transformers',
  num: 10,
  section: 'C',
  title: 'Inductors and transformers',
  purpose:
    'An inductor is a coil of wire, and a transformer is two coils sharing one core. You’ll see why a coil opposes a fast-changing signal more than a slow one, how a transformer trades voltage for current, and why steady direct current (DC) does not pass through it.',
  points: [
    'An inductor is a coil of wire. Current through it builds a magnetic field, which stores energy: E = ½ × L × I². Inductance (L) is measured in henries; audio parts often use millihenries (mH).',
    'The field pushes back against any change in current. That push-back is the inductor’s reactance: the opposition a coil or a capacitor gives to alternating current (AC), which changes with frequency. For a coil it is 2π × frequency × L, so it rises with frequency. A capacitor’s reactance does the reverse and falls as the frequency rises.',
    'A transformer is two windings (coils) on one core (a shared block of magnetic material): the primary, which the source feeds, and the secondary, which feeds the load. The turns ratio (turns on the primary to turns on the secondary) sets the voltage: 2 to 1 turns gives half the voltage and twice the current. In the ideal model, power in equals power out.',
    'Seen from the primary, a load on the secondary looks larger by the turns ratio squared. For 2 to 1 turns that is 2 × 2 = 4, so a 600 Ω load looks like 600 Ω × 4 = 2.4 kΩ.',
    'Only a changing signal passes from one winding to the other, and no wire joins them. That isolates the signal path. Isolating it can also break a ground path (a path through the shared 0 V wiring) that carries hum. Isolating the signal path does not make the equipment electrically safe. A direct box (DI) often uses an audio transformer this way, and its turns ratio also makes an instrument’s high output impedance look low to the mixer. Grounding & Electrical Fundamentals teaches shields and hum.',
  ],
  figure: {
    caption:
      'A 1 V RMS (root mean square, the signal’s effective level) source with a current limit feeds either a 10 mH inductor or a 2 to 1 audio transformer. The transformer is drawn as two coils, the primary and the secondary, with the core between them and no wire joining them. A 600 Ω load sits on the secondary. With PART TRANSFORMER, a small scope below shows the secondary voltage over time.',
    key: [
      'Circle with a wave: the AC source; circle with + and −: the steady DC source',
      'Row of loops: a coil (the inductor, or one winding of the transformer)',
      'Two straight lines between the coils: the transformer’s core',
      'PRI: the primary winding, the side the source feeds',
      'SEC: the secondary winding, the side the load is on',
      '2:1 label: the turns ratio, primary turns to secondary turns',
      'RL: the 600 Ω load',
      'REF: the primary side’s reference point, 0 V; the secondary has no wire to it',
      'Trace on the scope: the secondary voltage over time; SEC reads it as RMS, so on AC its 707.1 mV peak reads 500 mV',
    ],
  },
  model:
    'MODEL: an ideal 10 mH inductor and an ideal 2 to 1 transformer, with no winding resistance, no losses and no core limits, fed by a 1 V RMS source with a current limit. The switch-on pulse on STEADY DC is an illustration: its shape shows that the pulse happens once and dies away, but its timing is not measured.',
  interaction: {
    kind: 'simulator',
    unit: 'e10_reactance',
    intro:
      'This bench feeds a 1 V RMS signal into an inductor or into a transformer. Change the frequency and watch the inductor’s opposition change, put a load on the transformer and read both sides, then try steady DC.',
    controls: [
      { id: 'power', label: 'POWER', range: 'OFF / ON', note: 'Turns on the 1 V source.' },
      {
        id: 'part',
        label: 'PART',
        range: 'INDUCTOR / TRANSFORMER',
        note: 'Which part the source feeds: a 10 mH inductor or a 2 to 1 audio transformer. You can change it only with POWER OFF.',
      },
      { id: 'freq', label: 'FREQ', range: '100 Hz / 1 kHz', note: 'The frequency of the AC source.' },
      {
        id: 'source',
        label: 'SOURCE',
        range: 'AC / STEADY DC',
        note: 'AC is a 1 V RMS sine wave that keeps reversing. STEADY DC is 1 V that never changes.',
      },
      {
        id: 'load',
        label: 'LOAD',
        range: 'OPEN / 600 Ω',
        note: 'What sits on the transformer’s secondary. It works only with PART TRANSFORMER. You can change it only with POWER OFF.',
      },
    ],
    states: [
      { id: 'e10_off', label: 'POWER OFF', caption: 'The source is off, so no current flows and every voltage reads 0 V.' },
      {
        id: 'e10_inductor_1k',
        label: 'Inductor at 1 kHz',
        caption: 'The 10 mH inductor opposes the 1 kHz signal with 62.83 Ω, so 15.92 mA flows from the 1 V source.',
      },
      {
        id: 'e10_inductor_100',
        label: 'Inductor at 100 Hz',
        caption:
          'At 100 Hz the opposition is 6.283 Ω and 159.2 mA flows. One tenth of the frequency gives one tenth of the opposition; a capacitor does the reverse.',
      },
      {
        id: 'e10_inductor_dc',
        label: 'Inductor on steady DC',
        caption:
          'To steady DC an ideal inductor is a plain wire with 0 Ω of reactance. The source is shorted, so its current limit holds the current and the bench shows a warning instead of a number.',
        alert: 'Short circuit across the source: the current limit is holding the current down. Pick SOURCE AC, or turn POWER OFF.',
      },
      {
        id: 'e10_transformer_open',
        label: 'Transformer, no load',
        caption:
          'PRI reads 1 V and SEC reads 500 mV: a 2 to 1 turns ratio halves the voltage. With no load, no current flows on either side in this ideal model.',
      },
      {
        id: 'e10_transformer_600',
        label: 'Transformer with a 600 Ω load',
        caption:
          'SEC reads 500 mV and 833.3 µA; PRI reads 1 V and 416.7 µA. Half the voltage comes with twice the current, so the power is the same on both sides: 416.7 µW. Z IN reads 2.4 kΩ: 4 × 600 Ω.',
      },
      {
        id: 'e10_transformer_freq',
        label: 'Transformer at either frequency',
        caption:
          'In the ideal model FREQ makes no difference to the transformer. A real audio transformer works well only over the band of frequencies it was built for.',
      },
      {
        id: 'e10_transformer_dc',
        label: 'Transformer on steady DC',
        caption:
          'SEC shows one short pulse as the DC switches on, then reads 0 V: once the current stops changing, the field in the core stops changing and passes nothing. To steady DC the primary is only a coil of wire, close to a short circuit, so the current limit holds its current. The source cannot keep 1 V across the winding: a real meter there would read close to 0 V, set by the winding’s small resistance. This ideal bench leaves that resistance out, so PRI shows no reading.',
        alert: 'The primary is close to a short circuit on steady DC: the current limit is holding the current down. Pick SOURCE AC, or turn POWER OFF.',
      },
      {
        id: 'e10_refused_power_on',
        label: 'PART or LOAD change with POWER ON',
        caption: 'The bench refuses: parts and loads are changed only with POWER OFF. Tap POWER and pick OFF first.',
      },
    ],
  },
  checks: [
    {
      id: 'e10_q1',
      prompt: 'A 10 mH inductor opposes a 1 kHz signal with 62.83 Ω. What is its opposition to a 100 Hz signal?',
      choices: [
        {
          id: 'a_more',
          text: '628.3 Ω, ten times more.',
          why: 'That is how a capacitor behaves. An inductor’s opposition is 2π × frequency × L, so one tenth of the frequency gives one tenth of the opposition.',
        },
        {
          id: 'b_less',
          text: '6.283 Ω, one tenth.',
          why: 'Right. An inductor’s opposition rises and falls with frequency: 2π × 100 Hz × 10 mH = 6.283 Ω.',
        },
        {
          id: 'c_same',
          text: '62.83 Ω, the same at every frequency.',
          why: 'That would be a plain resistor. An inductor’s opposition depends on frequency: 6.283 Ω at 100 Hz.',
        },
      ],
      correctId: 'b_less',
    },
    {
      id: 'e10_q2',
      prompt: 'A 600 Ω load sits on the secondary of an ideal 2 to 1 transformer. What load does the source feeding the primary see?',
      choices: [
        {
          id: 'a_300',
          text: '300 Ω: the load looks half as large, just as the voltage is halved.',
          why: 'Seen from the primary of this 2 to 1 transformer, a load looks larger, not smaller, and it scales by the turns ratio squared: 4 × 600 Ω = 2.4 kΩ.',
        },
        {
          id: 'b_1200',
          text: '1.2 kΩ: the 2 to 1 ratio makes the load look twice as large.',
          why: 'That uses the turns ratio once. Impedance scales by the turns ratio squared, 2 × 2 = 4, so the load looks like 2.4 kΩ.',
        },
        {
          id: 'c_2400',
          text: '2.4 kΩ: the load scales by the ratio squared.',
          why: 'Right. The primary has half the current at twice the voltage of the secondary, so the load looks 2 × 2 = 4 times larger: 2.4 kΩ.',
        },
      ],
      correctId: 'c_2400',
    },
    {
      id: 'e10_q3',
      prompt: 'An audio transformer joins two pieces of equipment, and no wire runs between its windings. What does that tell you?',
      choices: [
        {
          id: 'a_isolated',
          text: 'Only the signal path is isolated; each piece of equipment keeps its shock hazards.',
          why: 'Right. The signal crosses by the magnetic field alone. Isolation describes the signal path only; it does not make either piece of equipment free of shock hazards.',
        },
        {
          id: 'b_shock',
          text: 'Both pieces of equipment are now protected against electric shock by the transformer.',
          why: 'Isolating a signal path is not shock protection. Each piece of equipment keeps its own wall-power wiring and its own hazards.',
        },
        {
          id: 'c_no_hum',
          text: 'Hum and noise from the first piece of equipment can no longer reach the second.',
          why: 'Isolation can break one path that hum uses, but noise that is part of the signal still passes, and other paths remain. Grounding & Electrical Fundamentals covers hum.',
        },
      ],
      correctId: 'a_isolated',
    },
  ],
  checkUnit: 'e10_check',
  takeaway:
    'An inductor’s opposition rises with frequency; a capacitor’s falls. A transformer passes only changing signals, trades voltage for current by its turns ratio, and makes a load look larger or smaller by that ratio squared.',
  glossary: ['Inductor', 'Reactance', 'Audio transformer', 'Turns ratio', 'Impedance', 'Alternating current', 'Direct current'],
  details: [
    {
      title: 'Limits of a real transformer',
      body: [
        'A real transformer’s windings have resistance, so some power turns into heat. Its core can carry only so much magnetic field; past that it saturates, which happens first at low frequencies and high levels, and the signal distorts. It also passes only a certain band of frequencies well.',
        'This bench leaves all three out.',
      ],
    },
    {
      title: 'Autotransformers',
      body: [
        'An autotransformer uses one winding with a connection partway along it. It changes voltage the way a transformer does, but its two sides share the same wire, so it does not isolate them.',
      ],
    },
    {
      title: 'Steady DC and the switch-on pulse',
      body: [
        'A transformer responds only to change. When steady DC is switched on, that sudden change makes one short pulse on the secondary; once the current is steady, the field stops changing and the secondary reads 0 V.',
        'For steady DC, the primary is only a coil of wire with little resistance, so a steady DC source can drive heavy current through it. On this bench the current limit holds that current down.',
      ],
    },
    {
      title: 'Energy in a coil',
      body: [
        'The energy stored in an inductor’s magnetic field is E = ½ × L × I². When the current is suddenly stopped, that energy has to go somewhere, which is why switching a coil off can make a brief high voltage across it.',
      ],
    },
  ],
  tour: [
    {
      id: 't_drawing',
      anchor: 'ew.10.drawing',
      says: 'A 1 V RMS (one volt, root mean square) alternating current (AC) source feeds a 10 mH (millihenry) inductor (a coil) or a 2 to 1 audio transformer (two coils, one core) with a load on its second coil.',
    },
    {
      id: 't_key',
      anchor: 'ew.10.key',
      says: 'The key names every symbol: the two kinds of source, the coils, the core, the primary PRI and secondary SEC, the 2:1 turns ratio and RL (load resistance), the load.',
    },
    {
      id: 't_readouts',
      anchor: 'ew.10.readouts',
      says: 'REACTANCE is the inductor’s opposition to AC, in ohms. PRI and SEC show RMS (root mean square) volts and the current on each side. Z IN (input impedance) is the load seen from the primary.',
    },
    {
      id: 't_load',
      anchor: ['ew.10.load', 'ew.10.source'],
      says: 'LOAD puts 600 Ω (ohms) on the transformer’s secondary or leaves it OPEN. SOURCE picks AC or STEADY DC, a direct current (DC) that never changes.',
    },
  ],
  introduces: ['drawing', 'key', 'readouts', 'power', 'part', 'freq', 'source', 'load'],
  walkthrough: [
    {
      id: 'power_on',
      anchor: ['ew.10.power', 'ew.10.readouts'],
      do: 'Tap POWER and pick ON.',
      notice: 'REACTANCE reads 62.83 Ω: the 10 mH inductor opposes the 1 kHz (kilohertz) signal that much, so I, the current, reads 15.92 mA (milliamps) from the 1 V source.',
      why: 'A changing current builds a changing magnetic field in the coil, and that field pushes back against the change. The opposition is 2π × frequency × inductance.',
      target: { control: 'power', value: 'on' },
    },
    {
      id: 'freq_100',
      anchor: ['ew.10.freq', 'ew.10.readouts'],
      do: 'Tap FREQ and pick 100 Hz (hertz).',
      notice: 'REACTANCE falls from 62.83 Ω at 1 kHz to 6.283 Ω, and I rises from 15.92 mA to 159.2 mA. One tenth of the frequency gives one tenth of the opposition.',
      why: 'A slower change gives the field less to push back against. A capacitor does the reverse: its opposition grows as the frequency falls.',
      target: { control: 'freq', value: 'hz100' },
    },
    {
      id: 'part_transformer',
      anchor: ['ew.10.part', 'ew.10.drawing'],
      do: 'Tap PART and pick TRANSFORMER.',
      notice: 'The drawing shows two coils on one core, the primary and the secondary, with no wire between them and a 600 Ω load on the secondary. POWER is OFF, so no signal flows yet.',
      why: 'A changing current in the primary makes a changing magnetic field in the core. That field passes through the secondary and makes a voltage there. Only the field joins the two sides.',
      target: { control: 'part', value: 'transformer' },
    },
    {
      id: 'power_on_transformer',
      anchor: ['ew.10.power', 'ew.10.readouts'],
      do: 'Tap POWER and pick ON.',
      notice: 'PRI reads 1 V and 416.7 µA (microamps). SEC reads 500 mV (millivolts) and 833.3 µA. Z IN reads 2.4 kΩ (kilohms): from the primary, the 600 Ω load looks four times larger.',
      why: 'A 2 to 1 turns ratio halves the voltage and doubles the current, so power in equals power out: 416.7 µW (microwatts) on each side. Z IN is PRI’s voltage over its current: 1 V ÷ 416.7 µA = 2.4 kΩ.',
      target: { control: 'power', value: 'on' },
    },
    {
      id: 'source_dc',
      anchor: ['ew.10.source', 'ew.10.drawing', 'ew.10.readouts'],
      do: 'Tap SOURCE and pick STEADY DC.',
      notice: 'SEC reads 0 V after one short pulse at switch-on. PRI shows no reading: the bench warns that its current limit is holding the primary current down.',
      why: 'Only a changing current makes a changing field, and only a changing field makes a voltage in the secondary. For steady DC, the primary is only a coil of wire with little resistance, so it would draw heavy current without the limit.',
      target: { control: 'source', value: 'dc' },
    },
  ],
  task: [
    {
      id: 'e10_t1',
      text: 'With PART INDUCTOR and SOURCE AC, set POWER to ON. Read REACTANCE at FREQ 1 kHz and at 100 Hz: 62.83 Ω, then 6.283 Ω.',
      proof: ['e10_inductor_1k', 'e10_inductor_100'],
    },
    {
      id: 'e10_t2',
      text: 'With POWER OFF, pick PART TRANSFORMER and LOAD 600 Ω, and set POWER to ON: PRI reads 1 V, SEC reads 500 mV and Z IN reads 2.4 kΩ.',
      proof: ['e10_transformer_600'],
    },
    {
      id: 'e10_t3',
      text: 'With PART TRANSFORMER and POWER ON, tap SOURCE and pick STEADY DC: SEC shows one short pulse, then 0 V.',
      proof: ['e10_transformer_dc'],
    },
  ],
};
