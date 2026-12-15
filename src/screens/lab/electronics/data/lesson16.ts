/**
 * Electronics Workbench Lab — Lesson 16, "DC power supplies and ripple"
 * (spec §9 Lesson 16; plan §4 row 16). Pure data, zero React. Builder DATAD.
 *
 * Bench: the DC side of a supply, AFTER its full-wave rectifier. No
 * wall-power side is modeled, drawn as live, or probed.
 *   RIPPLE view: rectified input → reservoir capacitor C → load drawing a
 *     constant current I (LOAD, an electronic load). Scope on AC coupling
 *     (steady DC hidden), showing the sawtooth ripple.
 *     Ripple frequency f = 2 × LINE (full-wave): 50 Hz → 100 Hz, 60 Hz → 120 Hz.
 *     Small-ripple approximation (spec): ΔV(p-p) ≈ I / (f × C), valid for a
 *     near-constant load, a brief recharge and ripple small against the rail.
 *       10 mA, 100 Hz, 1000 µF → 100 mV      10 mA, 120 Hz, 1000 µF → 83.33 mV
 *       100 mA, 1000 µF → 1 V (100 Hz) / 833.3 mV (120 Hz)   ROUGH (text says so)
 *       FAULT weak_cap = C worn to 100 µF "in this model":
 *       10 mA → 1 V (100 Hz) / 833.3 mV (120 Hz)               ROUGH (text says so)
 *       100 mA with 100 µF → 10 V / 8.333 V: outside the formula → NO NUMBER,
 *       state e16_beyond (words only).
 *   REGULATOR view: generic linear regulator, 5 V out, fed from the bench
 *     supply (VOLTS, steady DC), quiescent current ignored.
 *     Heat P = (Vin − Vout) × I.  9 V, 10 mA → 40 mW · 9 V, 100 mA → 400 mW.
 *     Dropout "in this model": needs Vin ≥ Vout + 2 V. Below that,
 *     Vout = Vin − 2 V: VOLTS 6 V → OUT 4 V (dropout). (Heat at 6 V:
 *     (6 − 4) × I = 20 mW at 10 mA, 200 mW at 100 mA; not printed in text.)
 *
 * Controls (value ids as the page reports them):
 *   power POWER off | on
 *   view  VIEW  ripple | regulator                (a view; works with POWER on)
 *   load  LOAD  10_ma | 100_ma                    (electronic-load knob; works with POWER on; both views)
 *   line  LINE  50_hz | 60_hz                     (RIPPLE view; works with POWER on)
 *   fault FAULT none | weak_cap                   (RIPPLE view; WEAK CAPACITOR = a fault, allowed
 *                                                  any time; back to NONE = a repair, REFUSED while POWER is ON)
 *   volts VOLTS 9_v | 6_v                         (REGULATOR view; bench-supply knob, works with POWER on)
 *   LINE and FAULT are locked in the REGULATOR view, VOLTS in the RIPPLE
 *   view, each with its reason (D75). The repair refusal is FAULT's lock
 *   reason (benches/lesson16Model.ts REPAIR_REFUSED), never a state.
 *
 * START: power=off, view=ripple, load=10_ma, line=50_hz, fault=none, volts=9_v.
 * POWER-off moments in the guide: none (the repair is free play, refused while on).
 *
 * TASK DONE WHEN (unit e16_ripple), all of:
 *   • power=on, view=ripple, load=10_ma, fault=none, line=50_hz shown (100 mV);
 *   • power=on, view=ripple, load=10_ma, fault=none, line=60_hz shown (83.33 mV);
 *   • power=on, view=ripple, fault=weak_cap, load=10_ma shown;
 *   • power=on, view=regulator, volts=9_v, load=100_ma shown (400 mW);
 *   • power=on, view=regulator, volts=6_v shown (dropout).
 *
 * KEEP for power_on: view=ripple, load=10_ma, line=50_hz, fault=none
 * KEEP for line_60: power=on, view=ripple, load=10_ma, fault=none
 * KEEP for weak_cap: power=on, view=ripple, load=10_ma, line=60_hz
 * KEEP for view_regulator: power=on, volts=9_v, load=10_ma
 * KEEP for load_100: power=on, view=regulator, volts=9_v
 * KEEP for volts_6: power=on, view=regulator
 */
import type { ElectronicsLessonDef } from '../labTypes';

export const LESSON_16: ElectronicsLessonDef = {
  id: 'e16_power_supplies',
  num: 16,
  section: 'D',
  title: 'DC power supplies and ripple',
  purpose:
    'Every audio circuit runs from a steady DC supply (direct current, which flows one way only). You’ll see how a capacitor smooths a rectified supply, why some ripple is left, how a regulator turns spare voltage into heat, and why a hum alone does not prove which part failed.',
  points: [
    'A DC supply works in stages. A rectifier (diodes that let current through one way only) turns AC into bumps of DC, a reservoir capacitor fills in between the bumps, a regulator holds the output steady, and small decoupling capacitors beside each chip handle fast changes. This lesson starts after the rectifier.',
    'A full-wave rectifier recharges the reservoir capacitor twice in every wall-power cycle, so 50 Hz wall power gives ripple at 100 Hz and 60 Hz wall power gives ripple at 120 Hz. Between recharges the capacitor alone feeds the load and the rail sags a little. That repeated sag is ripple.',
    'While the ripple stays small, the ripple measured peak to peak is about load current ÷ (ripple frequency × capacitance). More current means more ripple; more capacitance or a higher ripple frequency means less.',
    'A linear regulator turns its spare voltage into heat: heat = (input − output) × current. It also needs some room between its input and its output; with too little room, called dropout, it can no longer hold its output. A switching supply turns its input on and off very fast to waste less power, but it can add high-frequency noise.',
    'Ripple on a supply rail can reach the audio as hum or buzz. A hum at 100 Hz or 120 Hz does not prove the capacitor failed, because other faults can hum at the same frequency: the rail’s ripple is measured first.',
    'A device with a 5 V rail inside can still hold dangerous voltages elsewhere, at its wall-power input and in its power supply. That side belongs to a qualified technician.',
  ],
  figure: {
    caption:
      'RIPPLE view: the rectified input, a reservoir capacitor, a load, and a scope screen showing the rail’s ripple. REGULATOR view: a regulator fed from the bench supply, with its input voltage, its 5 V output and the heat it makes.',
    key: [
      'RECT: the rectified input (the wall-power side is not shown)',
      'Capacitor with one curved plate: the reservoir capacitor; the straight plate is its + side',
      'LOAD: the circuit the supply feeds',
      'SUPPLY: the bench supply, set by VOLTS',
      'REG: the regulator, with its IN, OUT and REF legs',
      'REF: the supply’s 0 V, not protective earth',
      'Sawtooth trace: the rail’s ripple, with the steady DC hidden',
      'P-P: the ripple measured from its lowest point to its highest',
      'Heat mark: the power the regulator turns into heat',
    ],
  },
  model:
    'MODEL: ideal parts after the rectifier; the wall-power side is not modeled. The ripple comes from the short formula, the regulator’s own small current is ignored, and in this model the regulator needs at least 2 V more at its input than at its output.',
  interaction: {
    kind: 'simulator',
    unit: 'e16_ripple',
    intro:
      'This bench is the DC side of a power supply. Change the wall-power frequency and the capacitor’s health and watch the ripple on the scope, then feed a regulator from the bench supply and read how much heat it makes.',
    controls: [
      { id: 'power', label: 'POWER', range: 'OFF / ON', note: 'Turns the supply off and on.' },
      { id: 'view', label: 'VIEW', range: 'RIPPLE / REGULATOR', note: 'Shows the reservoir capacitor’s ripple or the regulator.' },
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
        note: 'Picks the wall-power frequency before the rectifier, so the ripple repeats at 100 Hz or 120 Hz, in the RIPPLE view.',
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
          'Each recharge lifts the rail, and between recharges the 1000 µF capacitor alone feeds the 10 mA load, so the rail sags. Ripple: 10 mA ÷ (100 Hz × 1000 µF) = 100 mV peak to peak, repeating 100 times a second.',
      },
      {
        id: 'e16_ripple_60',
        label: 'Ripple, 60 Hz wall power, 10 mA',
        caption:
          'Recharges come 120 times a second, so the capacitor has less time to sag: 10 mA ÷ (120 Hz × 1000 µF) = 83.33 mV peak to peak.',
      },
      {
        id: 'e16_ripple_load',
        label: 'Ripple, 100 mA load',
        caption:
          'Ten times the load current gives ten times the ripple: about 1 V peak to peak at 100 Hz, and about 833.3 mV at 120 Hz. At this size the short formula is only a rough guide.',
      },
      {
        id: 'e16_weak_cap',
        label: 'Weak capacitor, 10 mA',
        caption:
          'In this model the worn capacitor has only 100 µF left, a tenth of 1000 µF, so the ripple is about ten times larger: about 1 V peak to peak at 100 Hz, and about 833.3 mV at 120 Hz. At this size the short formula is only a rough guide.',
      },
      {
        id: 'e16_beyond',
        label: 'Weak capacitor at 100 mA',
        caption:
          'With only 100 µF feeding 100 mA, the rail sags too far for the short formula to give a true figure, so the bench shows no ripple number at all.',
        alert:
          'With only 100 µF feeding 100 mA, the rail would sag far more than the short formula can describe, so the bench shows no number. In a real supply the rail would drop out of range and the circuit after it would stop working properly.',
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
      text: 'In the RIPPLE view with POWER ON and LOAD at 10 mA, read the ripple with LINE at 50 Hz and at 60 Hz: 100 mV and 83.33 mV peak to peak.',
      proof: ['e16_ripple_50', 'e16_ripple_60'],
    },
    {
      id: 'e16_t2',
      text: 'With LOAD at 10 mA, set FAULT to WEAK CAPACITOR and watch the ripple grow about ten times.',
      proof: ['e16_weak_cap'],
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
          why: 'About 1 V is what the same load gives with only 100 µF, a capacitor worn to a tenth of its value. With 1000 µF it is 100 mV.',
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
          text: 'The reservoir capacitor has failed and needs replacing.',
          why: 'A worn capacitor is one possible cause, but grounding and wiring faults can hum at 120 Hz too. The hum alone does not name the part.',
        },
        {
          id: 'b_measure',
          text: 'Not enough: the rail’s ripple has to be measured before any part is blamed.',
          why: 'Right. A worn capacitor raises the ripple, and a scope on the rail shows it. Hum at 120 Hz can also come from grounding or wiring faults.',
        },
        {
          id: 'c_normal',
          text: 'Nothing is wrong, because every mixer hums at 120 Hz.',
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
        'The formula assumes the capacitor feeds the load for the whole time between recharges and is refilled in an instant. That is close to true when the ripple is small compared with the rail.',
        'With large ripple the recharge takes longer, and the load current can change as the rail sags, so the real ripple differs from the formula. That is why the bench calls its 1 V figures rough.',
      ],
    },
    {
      title: 'Decoupling, briefly',
      body: [
        'The reservoir capacitor is the large one near the rectifier. Small decoupling capacitors placed right at each chip’s supply legs supply the quick bursts of current the chip draws, so those bursts do not travel along the board.',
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
      says: 'VIEW switches to the regulator. VOLTS sets the bench supply feeding it, 9 V or 6 V (volts). POWER turns the supply off and on.',
    },
  ],
  introduces: ['drawing', 'key', 'readouts', 'power', 'view', 'load', 'line', 'fault', 'volts'],
  walkthrough: [
    {
      id: 'power_on',
      anchor: ['ew.16.power', 'ew.16.scope', 'ew.16.readouts'],
      do: 'Tap POWER and pick ON.',
      notice:
        'The rail shows a small sawtooth: it jumps up at each recharge and sags in between. The ripple reads 100 mV peak to peak, repeating 100 times a second.',
      why: 'Between recharges the capacitor alone feeds the load. Ripple is about load current ÷ (ripple frequency × capacitance): 10 mA (milliamps) ÷ (100 Hz × 1000 µF) = 100 mV.',
      target: { control: 'power', value: 'on' },
    },
    {
      id: 'line_60',
      anchor: ['ew.16.line', 'ew.16.readouts'],
      do: 'Tap LINE and pick 60 Hz.',
      notice: 'The ripple now repeats 120 times a second and reads 83.33 mV peak to peak, against 100 mV with LINE at 50 Hz.',
      why: 'A full-wave rectifier recharges twice in each wall-power cycle, so 60 Hz gives 120 Hz ripple. Faster recharges leave less time to sag: 10 mA ÷ (120 Hz × 1000 µF) = 83.33 mV.',
      target: { control: 'line', value: '60_hz' },
    },
    {
      id: 'weak_cap',
      anchor: ['ew.16.fault', 'ew.16.scope', 'ew.16.readouts'],
      do: 'Tap FAULT and pick WEAK CAPACITOR.',
      notice:
        'The ripple grows to about 833.3 mV peak to peak, ten times the 83.33 mV with FAULT at NONE. In this model the worn capacitor has 100 µF left. At this size the short formula is rough.',
      why: 'Ripple this large can reach the audio as hum. A hum at 120 Hz alone does not prove a capacitor failed: the scope reading on the rail is the evidence.',
      target: { control: 'fault', value: 'weak_cap' },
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
