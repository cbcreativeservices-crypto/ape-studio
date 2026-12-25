/**
 * Electronics Workbench Lab: Lesson 6's guide, beyond the words in data/lesson06.ts (`tour`, `walkthrough`): where
 * its named spots are on the bench page, the finish (kit/guideFinish.ts) and the page's "explain this screen" guide.
 * Builder BENCH-B (TAG BENCHB), 2026-12-14 (pass 2). Pure data: no React, the node tests import it.
 *
 * THE PAGE (pages/BenchLessonPage.tsx, benches/lesson06.tsx): the dock is OFFSET · COUPLING · TIME / DIV ·
 * VOLTS / DIV · PROBE / SCOPE SET · LOAD · CLIP, all keys. It reports `{ offset, coupling, time_div, volts_div, probe,
 * load, clip, state, refused, picks }`. With CLIP on OUTPUT the bench refuses and locks every other control, so every
 * step keeps CLIP on REFERENCE (its hint names CLIP, the unlock).
 *
 * KEPT SETTINGS (the lesson header's KEEP lines; "probe ∈ {×1/×1, ×10/×10}" is kept as the matched pair the walk is
 * on at that step: ×1 PROBE, SCOPE ×1 from START to coupling_ac, ×10 PROBE, SCOPE ×10 after probe_match):
 *   two_cycles       CLIP REFERENCE
 *   size_1v          CLIP REFERENCE, OFFSET 0 V, PROBE ×1 PROBE, SCOPE ×1, LOAD OPEN
 *   offset_up        CLIP REFERENCE, COUPLING DC, VOLTS / DIV 1 V, PROBE ×1 PROBE, SCOPE ×1, LOAD OPEN
 *   coupling_ac      CLIP REFERENCE, OFFSET +2 V, VOLTS / DIV 1 V, PROBE ×1 PROBE, SCOPE ×1, LOAD OPEN
 *   probe_mismatch   CLIP REFERENCE, VOLTS / DIV 1 V, LOAD OPEN
 *   probe_match      CLIP REFERENCE, VOLTS / DIV 1 V, LOAD OPEN
 *   load_50          CLIP REFERENCE, VOLTS / DIV 1 V, PROBE ×10 PROBE, SCOPE ×10
 *
 * TRY THIS numbers are model06's (test/electronicsBenchBPass2_20261214 pins each one).
 */
import type { GuideFinish } from '../../../kit/guideFinish';
import type { EwGuide } from '../ewWalk';

/** pages/electronicsGuides.ts EW_END_NEXT and EW_FREE_PLAY, word for word (the test pins the match). Copied, not
 *  imported (an import back would be a cycle once the lead registers GUIDE_06). */
const END_NEXT = 'Next: the QUICK CHECKS have three questions on what you learned.';
const FREE_PLAY = 'You’ve done every guided step. Now try anything you like on this page.';

const K = {
  clipRef: { rule: { param: 'clip', eq: 'reference' }, hint: 'First, tap CLIP and pick REFERENCE.' },
  offsetZero: { rule: { param: 'offset', eq: 'zero' }, hint: 'First, tap OFFSET and pick 0 V.' },
  offsetUp: { rule: { param: 'offset', eq: 'plus_2v' }, hint: 'First, tap OFFSET and pick +2 V.' },
  dc: { rule: { param: 'coupling', eq: 'dc' }, hint: 'First, tap COUPLING and pick DC.' },
  ac: { rule: { param: 'coupling', eq: 'ac' }, hint: 'First, tap COUPLING and pick AC.' },
  v1: { rule: { param: 'volts_div', eq: '1_v' }, hint: 'First, tap VOLTS / DIV and pick 1 V.' },
  x1: { rule: { param: 'probe', eq: 'x1_set_x1' }, hint: 'First, tap PROBE / SCOPE SET and pick ×1 PROBE, SCOPE ×1.' },
  x10: { rule: { param: 'probe', eq: 'x10_set_x10' }, hint: 'First, tap PROBE / SCOPE SET and pick ×10 PROBE, SCOPE ×10.' },
  open: { rule: { param: 'load', eq: 'open' }, hint: 'First, tap LOAD and pick OPEN.' },
} as const;

const FINISH_06: GuideFinish = {
  walkIntro: {
    learn: 'How an oscilloscope draws a signal over time, and how its settings change what it shows.',
    next: 'You’ll size a wave on the screen, shift it, then match the scope to the probe and connect a load to the generator.',
  },
  abbreviations: {
    RMS: 'root mean square',
    'PK-PK': 'peak to peak',
  },
  endNext: END_NEXT,
  freePlay: FREE_PLAY,
  steps: {
    two_cycles: { doneLine: 'You set the time per division to 0.2 ms.', keep: [K.clipRef] },
    size_1v: { doneLine: 'You set the volts per division to 1 V.', keep: [K.clipRef, K.offsetZero, K.x1, K.open] },
    offset_up: { doneLine: 'You added the +2 V offset.', keep: [K.clipRef, K.dc, K.v1, K.x1, K.open] },
    coupling_ac: { doneLine: 'You switched the scope to AC coupling.', keep: [K.clipRef, K.offsetUp, K.v1, K.x1, K.open] },
    probe_mismatch: { doneLine: 'You set a ×10 probe on a scope set to ×1.', keep: [K.clipRef, K.v1, K.open] },
    probe_match: { doneLine: 'You matched the scope to the ×10 probe.', keep: [K.clipRef, K.v1, K.open] },
    // The NOTICE quotes RMS 353.6 mV, which needs COUPLING AC (sweep test, R37, 2026-12-15).
    load_50: { doneLine: 'You put the 50 Ω load on the generator.', keep: [K.clipRef, K.v1, K.x10, K.ac] },
  },
};

export const GUIDE_06: EwGuide = {
  num: 6,
  map: {
    dock: { offset: 'keys', coupling: 'keys', time_div: 'keys', volts_div: 'keys', probe: 'keys', load: 'keys', clip: 'keys' },
    titles: {
      t_screen: 'THE SCOPE SCREEN',
      t_key: 'THE GENERATOR',
      t_scales: 'TIME / DIV AND VOLTS / DIV',
      t_signal: 'OFFSET AND COUPLING',
      t_probe: 'PROBE / SCOPE SET AND LOAD',
      t_clip: 'CLIP',
    },
    taps: {
      t_scales: ['ew.06.time_div', 'ew.06.volts_div'],
      t_signal: ['ew.06.offset', 'ew.06.coupling'],
      t_probe: ['ew.06.probe', 'ew.06.load'],
      t_clip: ['ew.06.clip'],
      two_cycles: ['ew.06.time_div'],
      size_1v: ['ew.06.volts_div'],
      offset_up: ['ew.06.offset'],
      coupling_ac: ['ew.06.coupling'],
      probe_mismatch: ['ew.06.probe'],
      probe_match: ['ew.06.probe'],
      load_50: ['ew.06.load'],
    },
  },
  finish: FINISH_06,
  screen: {
    intro: {
      learning: 'How a scope draws a voltage over time, how TIME / DIV and VOLTS / DIV size it, and why the probe and the scope must match.',
      start: 'The generator gives a 1 kHz sine wave, 1 V peak. Tap TIME / DIV and pick 0.2 ms: two whole cycles fill the screen.',
    },
    // Fits the card with no scroll at 375 x 812 (walk WK2-A-6-01): on this bench the card's text area is 141 px
    // tall, 7 lines of 13 pt Barlow at 18 px, about 317 px wide. Measured with the font's own widths (FX-2 round 4):
    // 3 + 1 + 3 lines, 138 px, and still 7 lines at 300 px wide.
    seeing: [
      'The scope screen: 10 divisions across by 8 up, and the trace of CH1 (channel 1, the scope input the probe feeds), its 0 V at the flag marked 1.',
      'Under it: TIME / DIV, coupling and the scope’s setting.',
      'Below, OUTPUT of G goes to the probe tip, marked with its factor, and REFERENCE to the clip. The 50 Ω load is dim, its lead dashed, while LOAD is OPEN.',
    ],
    control: [
      'TIME / DIV and VOLTS / DIV: what one division across and one division up stand for.',
      'OFFSET: 0 V or +2 V added to the wave. COUPLING: DC shows everything, AC only the changing part.',
      'PROBE / SCOPE SET: the probe’s factor and the scope’s setting. LOAD: OPEN or 50 Ω.',
      'CLIP: REFERENCE or OUTPUT. The bench refuses OUTPUT and shows no trace until CLIP is back on REFERENCE.',
    ],
    changes: [
      'A smaller TIME / DIV spreads a cycle wider; a smaller VOLTS / DIV draws the wave taller.',
      'A ×10 probe on a scope set to ×1 reads voltages ten times too small; the reverse reads them ten times too large.',
      'The 50 Ω load halves the voltage at the probe tip.',
    ],
    teaches: [
      'Read a wave by counting divisions and multiplying by the setting.',
      'The probe’s factor and the scope’s setting must match.',
      'The scope’s clip stays on the marked reference point.',
    ],
    tryThis: [
      'TIME / DIV 0.1 ms: one cycle fills the whole screen, 10 divisions of 0.1 ms each.',
      'With LOAD OPEN, OFFSET at 0 V and ×10 PROBE, SCOPE ×10: VOLTS / DIV 0.2 V runs the wave off the top and bottom.',
      'With LOAD OPEN, ×1 PROBE, SCOPE ×10: peak to peak reads 20 V, ten times too large.',
    ],
  },
};
