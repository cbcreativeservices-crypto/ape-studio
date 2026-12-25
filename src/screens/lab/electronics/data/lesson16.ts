/**
 * Electronics Workbench Lab — Lesson 16, "DC power supplies and ripple"
 * (spec §9 Lesson 16; plan §4 row 16). Pure data, zero React. Builder DATAD.
 *
 * Bench: the DC side of a supply, AFTER its full-wave rectifier. No
 * wall-power side is modeled, drawn as live, or probed.
 *   RIPPLE view: rectified input → reservoir capacitor C → load drawing a
 *     constant current I (LOAD, an electronic load). Scope on AC coupling
 *     (steady DC hidden), showing the ripple.
 *     Ripple frequency f = 2 × LINE (full-wave): 50 Hz → 100 Hz, 60 Hz → 120 Hz.
 *     The SCOPE reads engine/psu.ts's charge-and-drain model at EVERY size
 *     (`model: 'charge_drain'`, ruling R14, FX6 round 3 2026-12-15: the rail
 *     charges to 9 V along each rectified bump, the load drains it in a
 *     straight line), the same model Case C's scope reads. The short formula
 *     ΔV(p-p) ≈ I / (f × C) is taught as the PREDICTION (the scope's note); it
 *     assumes an instant refill, so the scope always reads less:
 *       setting                      scope reads   short formula predicts
 *       10 mA, 100 Hz, 1000 µF       95.31 mV      100 mV
 *       10 mA, 120 Hz, 1000 µF       79.76 mV      83.33 mV
 *       100 mA or 100 µF, 100 Hz     854.5 mV      1 V
 *       100 mA or 100 µF, 120 Hz     722.4 mV      833.3 mV
 *       100 mA AND 100 µF, 100 Hz    5.646 V       10 V      (e16_beyond, scope at 1 V/div)
 *       100 mA AND 100 µF, 120 Hz    4.996 V       8.333 V
 *   SPECTRUM view: the same rail as a spectrum (psu.ts rippleSpectrum: Case C's
 *     RAIL spectrum, its noise floor 500 µV RMS and its axes). Lines at the
 *     ripple frequency and its multiples; the largest at the ripple frequency:
 *       largest line, 10 mA, 1000 µF: 22.45 mV RMS at 100 Hz, 18 peaks to 1.8 kHz (e16_spectrum);
 *       18.72 mV at 120 Hz, 18 peaks to 2.16 kHz
 *       100 µF or 100 mA: 219.5 mV at 100 Hz, 31 peaks; 183.7 mV at 120 Hz, 29 peaks (e16_spectrum_big)
 *       100 µF and 100 mA: 1.709 V at 100 Hz, 50 peaks; 1.495 V at 120 Hz, 49 peaks (e16_spectrum_huge)
 *   REGULATOR view: generic linear regulator, 5 V out, fed from the bench
 *     supply (VOLTS, steady DC), quiescent current ignored.
 *     Heat P = (Vin − Vout) × I.  9 V, 10 mA → 40 mW · 9 V, 100 mA → 400 mW.
 *     Dropout "in this model": needs Vin ≥ Vout + 2 V. Below that,
 *     Vout = Vin − 2 V: VOLTS 6 V → OUT 4 V (dropout). (Heat at 6 V:
 *     (6 − 4) × I = 20 mW at 10 mA, 200 mW at 100 mA; not printed in text.)
 *
 * Controls (value ids as the page reports them):
 *   power POWER off | on
 *   view  VIEW  ripple | spectrum | regulator     (a view; works with POWER on)
 *   load  LOAD  10_ma | 100_ma                    (electronic-load knob; works with POWER on; both views)
 *   line  LINE  50_hz | 60_hz                     (RIPPLE and SPECTRUM views; works with POWER on)
 *   fault FAULT none | weak_cap                   (RIPPLE and SPECTRUM views; WEAK CAPACITOR = a fault, allowed
 *                                                  any time; back to NONE = a repair, REFUSED while POWER is ON)
 *   volts VOLTS 9_v | 6_v                         (REGULATOR view; bench-supply knob, works with POWER on)
 *   LINE and FAULT are locked in the REGULATOR view, VOLTS in the RIPPLE
 *   and SPECTRUM views, each with its reason (D75). The repair refusal is FAULT's lock
 *   reason (benches/lesson16Model.ts REPAIR_REFUSED), never a state.
 *
 * START: power=off, view=ripple, load=10_ma, line=50_hz, fault=none, volts=9_v.
 * POWER-off moments in the guide: none (the repair is free play, refused while on).
 *
 * TASK DONE WHEN (unit e16_ripple), all of:
 *   • power=on, view=ripple, load=10_ma, fault=none, line=50_hz shown (95.31 mV);
 *   • power=on, view=ripple, load=10_ma, fault=none, line=60_hz shown (79.76 mV);
 *   • power=on, view=ripple, load=100_ma, fault=none shown (e16_ripple_load);
 *   • power=on, view=ripple, fault=weak_cap, load=10_ma shown;
 *   • power=on, view=spectrum, a larger ripple shown (e16_spectrum_big);
 *   • power=on, view=regulator, volts=9_v, load=100_ma shown (400 mW);
 *   • power=on, view=regulator, volts=6_v shown (dropout).
 *
 * KEEP for power_on: view=ripple, fault=none, load=10_ma, line=50_hz
 * KEEP for line_60: view=ripple, fault=none, power=on, load=10_ma
 * KEEP for weak_cap: view=ripple, power=on, load=10_ma, line=60_hz
 * KEEP for view_spectrum: power=on, line=60_hz
 * KEEP for view_regulator: power=on, volts=9_v, load=10_ma
 * KEEP for load_100: view=regulator, power=on, volts=9_v
 * KEEP for volts_6: view=regulator, power=on
 *   (in the order guide16.ts prints their hints: each doable from any bench state, FX6 round 4)
 */
import type { ElectronicsLessonDef } from '../labTypes';

export const LESSON_16: ElectronicsLessonDef = {
  id: 'e16_power_supplies',
  num: 16,
  section: 'D',
  title: 'DC power supplies and ripple',
  purpose:
    'Every audio circuit runs from a steady DC supply (direct current, which flows one way only). You’ll see how a capacitor smooths a rectified supply, why some ripple is left, how that ripple looks on a spectrum, how a regulator turns spare voltage into heat, and why a hum alone does not prove which part failed.',
  points: [
    'A DC supply works in stages. A rectifier (diodes that let current through one way only) turns AC into bumps of DC, a reservoir capacitor fills in between the bumps, a regulator holds the output steady, and small decoupling capacitors beside each chip handle fast changes. This lesson starts after the rectifier.',
    'A full-wave rectifier recharges the reservoir capacitor twice in every wall-power cycle, so 50 Hz wall power gives ripple at 100 Hz and 60 Hz wall power gives ripple at 120 Hz. Between recharges the capacitor alone feeds the load and the rail sags a little. That repeated sag is ripple. On a spectrum (a display of which frequencies are present) the ripple stands as a line at 100 Hz or 120 Hz, with smaller lines at its multiples: 200 Hz, 300 Hz and so on.',
    'A short formula predicts the ripple, peak to peak: about load current ÷ (ripple frequency × capacitance). More current means more ripple; more capacitance or a higher ripple frequency means less. The formula assumes the capacitor refills in an instant, but the refill takes up part of each cycle, so the real ripple is always smaller than the prediction: only a little smaller while the ripple is small. Once the ripple is large, the formula is only a rough guide, so go by the scope’s reading.',
    'A linear regulator turns its spare voltage into heat: heat = (input − output) × current. It also needs some room between its input and its output; with too little room, called dropout, it can no longer hold its output. A switching supply turns its input on and off very fast to waste less power, but it can add high-frequency noise.',
    'Ripple on a supply rail can reach the audio as hum or buzz. A hum at 100 Hz or 120 Hz does not prove the capacitor failed, because other faults can cause hum at the same frequency. That is why the rail’s ripple is measured first.',
    'A device with a 5 V rail inside can still hold dangerous voltages elsewhere, at its wall-power input and in its power supply. That side belongs to a qualified technician.',
  ],
  figure: {
    caption:
      'RIPPLE view: the rectified input, a reservoir capacitor, a load, and a scope screen showing the rail’s ripple. SPECTRUM view: the same rail as a spectrum, one line for each frequency it carries. REGULATOR view: a regulator fed from the bench supply, with its input voltage, its 5 V output and the heat it makes.',
    key: [
      'RECT: the rectified input (the wall-power side is not shown)',
      'C1, the capacitor with one curved plate: the reservoir capacitor, marked 1000 µF; the straight plate is its + side. 100 µF LEFT: a worn C1 has only 100 µF left',
      'LOAD: the circuit the supply feeds',
      'SUPPLY: the bench supply, set by VOLTS',
      'REG: the regulator, with its IN, OUT and REF legs. The 5 V written at REG is the output the regulator is set for, not a reading',
      'REF: the supply’s 0 V, not protective earth',
      'Sawtooth trace: the rail’s ripple, with the steady DC hidden',
      'P-P: the ripple measured from its lowest point to its highest',
      'Heat mark: the power the regulator turns into heat',
      'CH1 and CLIP: the probe on the rail and its reference clip on the return, 0 V',
      'Spectrum: frequency runs across and level runs up. Each line that stands above the noise floor is one frequency present at the probe, with a marked tip; the words above the graph say how many lines stand there and give the largest line’s level and frequency. On a spectrum such a line is called a peak: one frequency, not the top of a wave. Lines under the floor are drawn dim. The level scale is in dB re 1 V: 0 dB is a line of 1 V RMS (root mean square), −20 dB one of 100 mV, −40 dB one of 10 mV.',
      'Noise floor: the uneven line below the middle of the spectrum, between about −66 and −72 dB. It shows the background noise every circuit has. Lines smaller than the noise floor are drawn dim, under the noise floor’s line.',
      'Light shading behind a line or a run of lines on the spectrum: the span that the blue words above the graph name.',
    ],
  },
  model:
    'MODEL: ideal parts after the rectifier; the wall-power side is not modeled. The rail charges to 9 V at each recharge, and between recharges the load draws a steady current from the capacitor. The scope and the spectrum show that model, and the scope’s note gives the short formula’s prediction beside it. The spectrum’s noise floor is set at 500 µV. The regulator’s own small current is ignored, and in this model the regulator needs at least 2 V more at its input than at its output.',
  interaction: {
    kind: 'simulator',
    unit: 'e16_ripple',
    intro:
      'This bench is the DC side of a power supply. Change the wall-power frequency and the capacitor’s health and watch the ripple on the scope and on a spectrum, then feed a regulator from the bench supply and read how much heat it makes.',
    controls: [
      { id: 'power', label: 'POWER', range: 'OFF / ON', note: 'Turns the supply off and on.' },
      { id: 'view', label: 'VIEW', range: 'RIPPLE / SPECTRUM / REGULATOR', note: 'Shows the reservoir capacitor’s ripple on a scope, the same ripple as a spectrum, or the regulator.' },
      {
        id: 'load',
        label: 'LOAD',
        range: '10 mA / 100 mA',
        note: 'Sets the current the load draws, like the knob of an electronic load (a bench instrument that draws a set current), so it works with POWER on.',
      },
      {
        id: 'line',
        label: 'LINE',
        range: '50 Hz / 60 Hz',
        note: 'Picks the wall-power frequency before the rectifier, so the ripple repeats at 100 Hz or 120 Hz, in the RIPPLE and SPECTRUM views.',
      },
      {
        id: 'fault',
        label: 'FAULT',
        range: 'NONE / WEAK CAPACITOR',
        note: 'WEAK CAPACITOR stands for a reservoir capacitor worn down to 100 µF of its 1000 µF, and setting it back to NONE replaces the part, so POWER must be off for that.',
      },
      {
        id: 'volts',
        label: 'VOLTS',
        range: '9 V / 6 V',
        note: 'Sets the bench supply that feeds the regulator, in the REGULATOR view.',
      },
    ],
    states: [
      {
        id: 'e16_off',
        label: 'Power off',
        caption: 'The supply is off: no ripple, no regulator output and no heat.',
      },
      {
        id: 'e16_ripple_50',
        label: 'Ripple, 50 Hz wall power, 10 mA',
        caption:
          'Each recharge lifts the rail to 9 V, and between recharges the 1000 µF capacitor alone feeds the 10 mA load, so the rail sags. The short formula predicts 10 mA ÷ (100 Hz × 1000 µF) = 100 mV. The scope reads a little less, 95.31 mV peak to peak, repeating 100 times a second, because the capacitor refills during part of each cycle, not in an instant.',
      },
      {
        id: 'e16_ripple_60',
        label: 'Ripple, 60 Hz wall power, 10 mA',
        caption:
          'Recharges come 120 times a second, so the rail has less time to sag. The short formula predicts 10 mA ÷ (120 Hz × 1000 µF) = 83.33 mV. The scope reads a little less, 79.76 mV peak to peak, because the capacitor refills during part of each cycle, not in an instant.',
      },
      {
        id: 'e16_ripple_load',
        label: 'Ripple, 100 mA load',
        caption:
          'With ten times the load current, the short formula predicts ten times the ripple: 1 V peak to peak at 100 Hz, or 833.3 mV at 120 Hz. The scope reads 854.5 mV at 100 Hz and 722.4 mV at 120 Hz: once the ripple is large, the short formula is only a rough guide.',
      },
      {
        id: 'e16_weak_cap',
        label: 'Weak capacitor, 10 mA',
        caption:
          'In this model the worn capacitor has only 100 µF left, a tenth of its marked 1000 µF, so the short formula predicts ten times the ripple: 1 V peak to peak at 100 Hz, or 833.3 mV at 120 Hz. The scope reads 854.5 mV at 100 Hz and 722.4 mV at 120 Hz: once the ripple is large, the short formula is only a rough guide.',
      },
      {
        id: 'e16_beyond',
        label: 'Weak capacitor at 100 mA',
        caption:
          'With only 100 µF feeding 100 mA, the rail sags deep between recharges. The scope, set to 1 V per division so the whole ripple fits, reads 5.646 V peak to peak at 100 Hz and 4.996 V at 120 Hz. The short formula predicts 10 V at 100 Hz, more than the 9 V rail itself, and 8.333 V at 120 Hz, nearly all of the 9 V rail, so here the short formula is no guide at all.',
        alert:
          'A ripple this large means the rail falls far below 9 V before each recharge. In a real supply the rail would drop out of its working range, and the circuit after it would stop working properly.',
      },
      {
        id: 'e16_spectrum',
        label: 'Spectrum, small ripple',
        caption:
          'The spectrum shows the same rail by frequency: frequency runs across and level runs up. Each line standing above the noise floor (the uneven background line below the middle of the plot, the noise every circuit has) is one frequency present on the rail. On a spectrum, such a line is called a peak. Here the word means one frequency, not the top of a wave. The largest line stands at the ripple’s own frequency, 100 Hz with LINE at 50 Hz, and smaller lines stand at its multiples: 200 Hz, 300 Hz and so on. With LINE at 60 Hz they stand at 120 Hz, 240 Hz, 360 Hz and so on.',
      },
      {
        id: 'e16_spectrum_big',
        label: 'Spectrum, larger ripple',
        caption:
          'A larger ripple stands taller on the spectrum. With FAULT at WEAK CAPACITOR or with LOAD at 100 mA, the largest line reads 219.5 mV RMS (root mean square) at 100 Hz with LINE at 50 Hz, or 183.7 mV at 120 Hz with LINE at 60 Hz. With FAULT at NONE and LOAD at 10 mA, the largest line reads 22.45 mV at 100 Hz or 18.72 mV at 120 Hz. The lines still stand at the ripple’s frequency and its multiples, and more of the multiples now reach above the noise floor. Toward the right the lines sit too close together to tell apart at this size; PEAKS shows how many there are.',
      },
      {
        id: 'e16_spectrum_huge',
        label: 'Spectrum, weak capacitor at 100 mA',
        caption:
          'With FAULT at WEAK CAPACITOR and LOAD at 100 mA together, the rail sags deep between recharges, and the largest line reads 1.709 V RMS (root mean square) at 100 Hz with LINE at 50 Hz, or 1.495 V at 120 Hz with LINE at 60 Hz. The lines still stand at the ripple’s frequency and its multiples. Toward the right the lines sit too close together to tell apart at this size; PEAKS shows how many there are.',
      },
      {
        id: 'e16_reg_10',
        label: 'Regulator, 9 V in, 10 mA',
        caption:
          'The regulator turns the bench supply’s 9 V into a steady 5 V. The spare 4 V times the 10 mA load becomes heat: (9 V − 5 V) × 10 mA = 40 mW.',
      },
      {
        id: 'e16_reg_100',
        label: 'Regulator, 9 V in, 100 mA',
        caption:
          '(9 V − 5 V) × 100 mA = 400 mW turns into heat in the regulator, ten times the 40 mW at 10 mA. The output still reads 5 V.',
      },
      {
        id: 'e16_dropout',
        label: 'Dropout, 6 V in',
        caption:
          'In this model the regulator needs at least 2 V of room, and 6 V in leaves only 1 V above 5 V. The output falls to 4 V (6 V − 2 V) and no longer holds 5 V: this is called dropout.',
      },
    ],
  },
  task: [
    {
      id: 'e16_t1',
      text: 'In the RIPPLE view with POWER ON and LOAD at 10 mA, read the ripple with LINE at 50 Hz and at 60 Hz: 95.31 mV and 79.76 mV peak to peak. Then, with FAULT at NONE, set LOAD to 100 mA and watch the ripple grow.',
      proof: ['e16_ripple_50', 'e16_ripple_60', 'e16_ripple_load'],
    },
    {
      id: 'e16_t2',
      text: 'With LOAD at 10 mA, set FAULT to WEAK CAPACITOR and watch the ripple grow to more than eight times its size. Then pick SPECTRUM under VIEW and find the line at the ripple’s own frequency and the smaller lines at its multiples.',
      proof: ['e16_weak_cap', 'e16_spectrum_big'],
    },
    {
      id: 'e16_t3',
      text: 'In the REGULATOR view with VOLTS at 9 V, set LOAD to 100 mA and read the heat: 400 mW.',
      proof: ['e16_reg_100'],
    },
    {
      id: 'e16_t4',
      text: 'Set VOLTS to 6 V in the REGULATOR view and watch the output fall to 4 V: dropout.',
      proof: ['e16_dropout'],
    },
  ],
  checks: [
    {
      id: 'e16_q1',
      prompt:
        'A 1000 µF reservoir capacitor feeds a 10 mA load and is recharged 100 times a second. About how much ripple is on the rail?',
      choices: [
        {
          id: 'a_10mv',
          text: 'About 10 mV peak to peak.',
          why: 'That would need ten times the capacitance or a tenth of the current. 10 mA ÷ (100 Hz × 1000 µF) = 100 mV.',
        },
        {
          id: 'b_100mv',
          text: 'About 100 mV peak to peak.',
          why: 'Right. Ripple is about load current ÷ (ripple frequency × capacitance): 10 mA ÷ (100 Hz × 1000 µF) = 100 mV.',
        },
        {
          id: 'c_1v',
          text: 'About 1 V peak to peak.',
          why: 'About 1 V is what the short formula predicts for the same load with only 100 µF, a capacitor worn to a tenth of its value. With 1000 µF it predicts 100 mV.',
        },
      ],
      correctId: 'b_100mv',
    },
    {
      id: 'e16_q2',
      prompt: 'A regulator takes 9 V in and gives 5 V out to a 100 mA load. How much power turns into heat inside the regulator?',
      choices: [
        {
          id: 'a_400',
          text: '400 mW.',
          why: 'Right. The spare voltage times the current: (9 V − 5 V) × 100 mA = 400 mW.',
        },
        {
          id: 'b_500',
          text: '500 mW.',
          why: '500 mW is 5 V × 100 mA, the power delivered to the load. The regulator’s heat comes from the 4 V it drops: 400 mW.',
        },
        {
          id: 'c_900',
          text: '900 mW.',
          why: '900 mW is 9 V × 100 mA, everything drawn from the input. The load takes 500 mW of it, and the regulator turns the other 400 mW into heat.',
        },
      ],
      correctId: 'a_400',
    },
    {
      id: 'e16_q3',
      prompt: 'A mixer hums steadily at 120 Hz. What does the hum alone tell you about its reservoir capacitor?',
      choices: [
        {
          id: 'a_failed',
          text: 'The reservoir capacitor has failed, and replacing it will stop the hum.',
          why: 'A worn capacitor is one possible cause, but grounding and wiring faults can hum at 120 Hz too. The hum alone does not name the part.',
        },
        {
          id: 'b_measure',
          text: 'Not enough: measure the rail’s ripple before any part is blamed.',
          why: 'Right. A worn capacitor raises the ripple, and a scope on the rail shows it. Hum at 120 Hz can also come from grounding or wiring faults.',
        },
        {
          id: 'c_normal',
          text: 'Nothing is wrong: every mixer hums a little at 120 Hz from its supply.',
          why: 'A working mixer should not hum audibly. The hum is a real symptom; it just does not point at one part by itself.',
        },
      ],
      correctId: 'b_measure',
    },
  ],
  checkUnit: 'e16_check',
  takeaway:
    'Ripple grows with load current and shrinks with more capacitance or faster recharges, and a regulator pays for its steady output with heat. A hum is a reason to measure the rail, not proof that a capacitor failed.',
  glossary: ['Ripple', 'Capacitor', 'Direct current', 'Power', 'Oscilloscope', 'Hum'],
  details: [
    {
      title: 'Why the short formula is only a guide',
      body: [
        'The formula assumes the capacitor feeds the load for the whole time between recharges and is refilled in an instant. In this model the refill follows the rising rectified bump and takes up part of each cycle, so the scope reads a little less than the formula predicts while the ripple is small compared with the 9 V rail: 95.31 mV where the formula predicts 100 mV.',
        'With a large ripple the rail falls so far that the next rectified bump reaches it early, so the capacitor drains for less than a full ripple period. The real ripple is then smaller than the formula predicts: the scope reads 854.5 mV where the formula predicts 1 V. In a real supply the load current can also change as the rail sags.',
      ],
    },
    {
      title: 'Which voltage the regulator needs',
      body: [
        'When a regulator is fed from a reservoir capacitor, the lowest point of the ripple, not only the average, must stay above the output by at least the room the regulator needs (2 V in this model).',
        'If the dips go lower, the output dips with them 100 or 120 times a second, and that can be heard as hum.',
      ],
    },
    {
      title: 'Decoupling, briefly',
      body: [
        'The reservoir capacitor is the large one near the rectifier. Small decoupling capacitors, placed right at each chip’s supply legs, provide the quick bursts of current the chip draws, so those bursts do not travel along the board.',
        'Decoupling lowers noise on the rails. It does not remove all of it.',
      ],
    },
  ],
  tour: [
    {
      id: 't_drawing',
      anchor: ['ew.16.drawing', 'ew.16.key'],
      says: 'This is the DC (direct current) side of a power supply, after its rectifier; the wall-power side is not shown. A reservoir capacitor of 1000 µF (microfarads) feeds the load.',
    },
    {
      id: 't_readouts',
      anchor: ['ew.16.scope', 'ew.16.readouts'],
      says: 'The scope (a screen that draws voltage over time) hides the steady DC and shows only the ripple. The readouts give the ripple in mV (millivolts) peak to peak, and its frequency.',
    },
    {
      id: 't_ripple_keys',
      anchor: ['ew.16.load', 'ew.16.line', 'ew.16.fault'],
      says: 'LOAD sets the current drawn. LINE picks 50 Hz or 60 Hz (hertz) wall power. FAULT WEAK CAPACITOR wears the capacitor down; setting FAULT back to NONE needs POWER off.',
    },
    {
      id: 't_regulator',
      anchor: ['ew.16.view', 'ew.16.volts', 'ew.16.power'],
      says: 'VIEW switches between the scope, a spectrum of the same rail, and the regulator. VOLTS sets the bench supply feeding the regulator, 9 V or 6 V (volts). POWER turns the supply off and on.',
    },
  ],
  introduces: ['drawing', 'key', 'readouts', 'power', 'view', 'load', 'line', 'fault', 'volts'],
  walkthrough: [
    {
      id: 'power_on',
      anchor: ['ew.16.power', 'ew.16.scope', 'ew.16.readouts'],
      do: 'Tap POWER and pick ON.',
      notice:
        'The rail shows a small sawtooth: it rises quickly at each recharge and sags in between. The ripple reads 95.31 mV peak to peak, repeating 100 times a second.',
      why: 'Between recharges the capacitor alone feeds the load. The short formula predicts load current ÷ (ripple frequency × capacitance): 10 mA (milliamps) ÷ (100 Hz × 1000 µF) = 100 mV. The scope reads a little less: the refill is not instant.',
      target: { control: 'power', value: 'on' },
    },
    {
      id: 'line_60',
      anchor: ['ew.16.line', 'ew.16.readouts'],
      do: 'Tap LINE and pick 60 Hz.',
      notice: 'The ripple now repeats 120 times a second and reads 79.76 mV peak to peak, against 95.31 mV with LINE at 50 Hz.',
      why: 'A full-wave rectifier recharges twice in each wall-power cycle, so 60 Hz gives 120 Hz ripple. Faster recharges leave less time to sag. The short formula predicts 10 mA ÷ (120 Hz × 1000 µF) = 83.33 mV; the scope reads a little less.',
      target: { control: 'line', value: '60_hz' },
    },
    {
      id: 'weak_cap',
      anchor: ['ew.16.fault', 'ew.16.scope', 'ew.16.readouts'],
      do: 'Tap FAULT and pick WEAK CAPACITOR.',
      notice:
        'The ripple grows to 722.4 mV peak to peak, against 79.76 mV with FAULT at NONE. The worn capacitor has 100 µF left, and the short formula predicts 833.3 mV: only a rough guide at this size.',
      why: 'Ripple this large can reach the audio as hum. A hum at 120 Hz alone does not prove a capacitor failed: the scope reading on the rail is the evidence.',
      target: { control: 'fault', value: 'weak_cap' },
    },
    {
      id: 'view_spectrum',
      anchor: ['ew.16.view', 'ew.16.spectrum', 'ew.16.readouts'],
      do: 'Tap VIEW and pick SPECTRUM.',
      notice:
        'The same rail as a spectrum: the largest line stands at 120 Hz (FREQ reads 120 Hz), the ripple’s own frequency, with smaller lines at 240 Hz, 360 Hz and so on. Each line is one frequency.',
      why: 'On a spectrum a peak is one frequency line standing above the noise floor, not the top of a wave. A ripple that repeats 120 times a second is made of 120 Hz and its multiples.',
      target: { control: 'view', value: 'spectrum' },
    },
    {
      id: 'view_regulator',
      anchor: ['ew.16.view', 'ew.16.drawing', 'ew.16.readouts'],
      do: 'Tap VIEW and pick REGULATOR.',
      notice:
        'The regulator turns the bench supply’s 9 V into a steady 5 V. With LOAD at 10 mA it turns (9 V − 5 V) × 10 mA = 40 mW (milliwatts) into heat.',
      why: 'A linear regulator drops the spare voltage across itself. The voltage it drops, times the current through it, becomes heat.',
      target: { control: 'view', value: 'regulator' },
    },
    {
      id: 'load_100',
      anchor: ['ew.16.load', 'ew.16.readouts'],
      do: 'Tap LOAD and pick 100 mA.',
      notice: 'The heat reads 400 mW: (9 V − 5 V) × 100 mA, ten times the 40 mW at LOAD 10 mA. The output still reads 5 V.',
      why: 'Ten times the current means ten times the heat for the same 4 V drop. A regulator that runs too hot needs a heat sink (a metal part that carries heat away) or less spare voltage.',
      target: { control: 'load', value: '100_ma' },
    },
    {
      id: 'volts_6',
      anchor: ['ew.16.volts', 'ew.16.readouts'],
      do: 'Tap VOLTS and pick 6 V.',
      notice:
        'The output falls to 4 V. In this model the regulator needs 2 V of room, and 6 V leaves only 1 V above 5 V, so the output can no longer stay at 5 V: this is called dropout.',
      why: 'Less spare voltage means less heat, but only down to the dropout point. Below it the output follows the input down, and ripple on the input passes through to the output.',
      target: { control: 'volts', value: '6_v' },
    },
  ],
};
