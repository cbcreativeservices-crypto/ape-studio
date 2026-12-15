/**
 * Electronics Workbench Lab: Lesson 5's guide, beyond the words in data/lesson05.ts (`tour`, `walkthrough`): where
 * its named spots are on the bench page, the finish (kit/guideFinish.ts) and the page's "explain this screen" guide.
 * Builder BENCH-B (TAG BENCHB), 2026-12-14 (pass 2). Pure data: no React, the node tests import it.
 *
 * THE PAGE (pages/BenchLessonPage.tsx, benches/lesson05.tsx): the dock is POWER · METER · RED LEAD · PROBES ·
 * PARALLEL R2 · CABLE · FLEX. PROBES is a stepped selector (its lane); the others are keys. It reports `{ power,
 * meter, red_lead, probes, parallel, cable, flex, state, refused, picks }`. PROBES and PARALLEL R2 change the circuit,
 * so the page locks them while POWER is ON; RED LEAD is locked while POWER is ON with PROBES IN SERIES.
 *
 * KEPT SETTINGS (the lesson header's KEEP lines; each hint names what unlocks the control first):
 *   ohm_with_r2      POWER OFF, RED LEAD VΩ JACK, PROBES ACROSS RESISTOR, PARALLEL R2 IN
 *   r2_out           POWER OFF, RED LEAD VΩ JACK, PROBES ACROSS RESISTOR, METER Ω
 *   meter_into_loop  POWER OFF, RED LEAD VΩ JACK, METER Ω
 *   pick_a_dc        POWER OFF, RED LEAD VΩ JACK, PROBES IN SERIES
 *   red_to_a         POWER OFF, PROBES IN SERIES, METER A DC
 *   power_on_5ma     METER A DC, RED LEAD A JACK, PROBES IN SERIES, PARALLEL R2 OUT
 *
 * TRY THIS numbers are model05's (test/electronicsBenchBPass2_20261214 pins each one).
 */
import type { GuideFinish } from '../../../kit/guideFinish';
import type { EwGuide } from '../ewWalk';

/** pages/electronicsGuides.ts EW_END_NEXT and EW_FREE_PLAY, word for word (the test pins the match). Copied, not
 *  imported (an import back would be a cycle once the lead registers GUIDE_05). */
const END_NEXT = 'Next: the QUICK CHECKS have three questions on what you learned.';
const FREE_PLAY = 'You’ve done every guided step. Try anything on this page freely.';

const K = {
  off: { rule: { param: 'power', eq: 'off' }, hint: 'First, tap POWER and pick OFF.' },
  vJack: { rule: { param: 'red_lead', eq: 'v_jack' }, hint: 'First, with POWER OFF, tap RED LEAD and pick VΩ JACK.' },
  aJack: { rule: { param: 'red_lead', eq: 'a_jack' }, hint: 'First, with POWER OFF, tap RED LEAD and pick A JACK.' },
  acrossR: { rule: { param: 'probes', eq: 'across_resistor' }, hint: 'First, with POWER OFF, tap PROBES and pick ACROSS RESISTOR.' },
  inSeries: { rule: { param: 'probes', eq: 'in_series' }, hint: 'First, with POWER OFF, tap PROBES and pick IN SERIES.' },
  r2In: { rule: { param: 'parallel', eq: 'in' }, hint: 'First, with POWER OFF, tap PARALLEL R2 and pick IN.' },
  r2Out: { rule: { param: 'parallel', eq: 'out' }, hint: 'First, with POWER OFF, tap PARALLEL R2 and pick OUT.' },
  ohm: { rule: { param: 'meter', eq: 'ohm' }, hint: 'First, tap METER and pick Ω.' },
  aDc: { rule: { param: 'meter', eq: 'a_dc' }, hint: 'First, tap METER and pick A DC.' },
} as const;

const FINISH_05: GuideFinish = {
  walkIntro: {
    learn: 'How a multimeter reads resistance and current, and why it connects differently for each.',
    next: 'You’ll read a resistor two ways, then put the meter inside the loop to read its current.',
  },
  abbreviations: {
    DC: 'direct current',
    Ω: 'ohm',
  },
  endNext: END_NEXT,
  freePlay: FREE_PLAY,
  steps: {
    ohm_with_r2: { doneLine: 'You set the meter to read ohms.', keep: [K.off, K.vJack, K.acrossR, K.r2In] },
    r2_out: { doneLine: 'You took R2 off.', keep: [K.off, K.vJack, K.acrossR, K.ohm] },
    meter_into_loop: { doneLine: 'You put the meter in series with the loop.', keep: [K.off, K.vJack, K.ohm] },
    pick_a_dc: { doneLine: 'You set the meter to read current.', keep: [K.off, K.vJack, K.inSeries] },
    red_to_a: { doneLine: 'You moved the red lead to the A JACK.', keep: [K.off, K.inSeries, K.aDc] },
    power_on_5ma: { doneLine: 'You turned POWER ON with the meter in the loop.', keep: [K.aDc, K.aJack, K.inSeries, K.r2Out] },
  },
};

export const GUIDE_05: EwGuide = {
  num: 5,
  map: {
    dock: { power: 'keys', meter: 'keys', red_lead: 'keys', probes: 'steps', parallel: 'keys', cable: 'keys', flex: 'keys' },
    titles: {
      t_drawing: 'THE DRAWING',
      t_meter: 'METER',
      t_red_lead: 'RED LEAD',
      t_probes: 'PROBES, PARALLEL R2 AND POWER',
      t_cable: 'CABLE AND FLEX',
      t_readouts: 'THE METER’S SCREEN',
    },
    taps: {
      t_drawing: ['ew.05.probes'],
      t_meter: ['ew.05.meter'],
      t_red_lead: ['ew.05.red_lead'],
      t_probes: ['ew.05.probes', 'ew.05.parallel', 'ew.05.power'],
      t_cable: ['ew.05.cable', 'ew.05.flex'],
      ohm_with_r2: ['ew.05.meter'],
      r2_out: ['ew.05.parallel'],
      meter_into_loop: ['ew.05.probes'],
      pick_a_dc: ['ew.05.meter'],
      red_to_a: ['ew.05.red_lead'],
      power_on_5ma: ['ew.05.power'],
    },
  },
  finish: FINISH_05,
  screen: {
    intro: {
      learning: 'How a multimeter reads volts, current and resistance on a loop, and how the same meter checks an XLR cable pin by pin.',
      start: 'POWER starts OFF with R2 clipped across R1 and the meter OFF. Tap METER and pick Ω: the meter reads 500 Ω, the two 1 kΩ resistors in parallel.',
    },
    seeing: [
      'On the loop: the 5 V source, the switch, R1 and R2, and the RED and BLACK probes. IN SERIES opens a gap in the top wire for the meter.',
      'On a CABLE position: the XLR cable from both plug faces, the NEAR END (MALE) on the left and the FAR END (FEMALE) on the right, each pin numbered.',
      'Under it, the meter: its screen, the dial at METER, and the red lead in the jack RED LEAD picks.',
    ],
    control: [
      'POWER: OFF or ON for the 5 V source and the loop switch.',
      'METER: OFF, V DC, A DC, Ω or BEEP. RED LEAD: the VΩ JACK or the A JACK; the black lead stays in COM.',
      'PROBES: across the source, across R1, IN SERIES, or two pins of the cable. With POWER ON it is locked.',
      'PARALLEL R2: OUT or IN, with POWER OFF. CABLE: A to E. FLEX: OFF or ON bends the cable.',
    ],
    changes: [
      'Ω reads every path between the probes, so R2 in parallel makes 500 Ω.',
      'A DC needs the meter in series and the red lead in the A JACK; with any other match it shows no number and says why.',
      'On the cable, 0 Ω or BEEP means the two pins are joined; OL means they are not.',
    ],
    teaches: [
      'Voltage is read across a part, current through it, resistance with the power off.',
      'The dial and the jack must match.',
      'A good XLR cable joins each pin to the same pin at the far end and to nothing else.',
    ],
    tryThis: [
      'METER on V DC, PROBES on ACROSS SOURCE, POWER ON: the meter reads 5 V.',
      'PROBES on IN SERIES, METER on A DC, RED LEAD on A JACK, PARALLEL R2 on IN, POWER ON: the meter reads 10 mA.',
      'CABLE on C, METER on Ω, PROBES on CABLE 3 TO 3: 0 Ω with FLEX on OFF, OL with FLEX on ON.',
    ],
  },
};
