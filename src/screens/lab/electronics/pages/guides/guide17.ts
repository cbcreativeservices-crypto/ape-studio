/**
 * Electronics Workbench lab, Lesson 17 "The analog / digital boundary": the
 * guide beyond its words (ewWalk.ts EwGuide). The WORDS (tour lines, each
 * step's DO / NOTICE / WHY) stay in data/lesson17.ts; this file holds where
 * the named spots are, the finish (kit/guideFinish.ts) and the page's
 * "explain this screen" guide. Pure data, no React: the node tests import it.
 * Builder BENCH-D2, pass 2, 2026-12-14.
 *
 * A SIMULATOR page (pages/BenchLessonPage.tsx): the page reports the dock's
 * settings plus `state` (the first state id: in the BLOCKS view, the symptom
 * card's own state, or the last pick's result first), `refused` and `picks`.
 * The symptom card's position is bench state, not a dock control, so a done
 * rule cannot name it: each BLOCK step is done when BLOCK is on its block AND
 * the first state is that symptom's RIGHT state (only a right pick on that
 * symptom gives it). A student who skipped an earlier pick finishes this step
 * once the card reaches its symptom, so no step keeps the card's position.
 * The SAMPLING steps keep the settings their NOTICE relies on (the lesson
 * header's KEEP lines); every BLOCK step keeps VIEW on BLOCKS.
 *
 * `endNext` and `freePlay` are the same words as pages/electronicsGuides.ts
 * EW_END_NEXT and EW_FREE_PLAY, written out here because that file imports
 * this one (an import back would be a cycle); the tests pin them equal.
 */
import type { ScreenGuide } from '../../../../../features/lab/screenGuide/types';
import type { GuideFinish } from '../../../kit/guideFinish';
import type { Requirement } from '../../../../../features/lab/walkthrough/types';
import type { EwGuide, EwWalkMap } from '../ewWalk';

const MAP: EwWalkMap = {
  dock: { view: 'keys', freq: 'keys', filter: 'keys', level: 'keys', block: 'keys' },
  titles: {
    t_drawing: 'THE DRAWING',
    t_readouts: 'READOUTS AND SYMPTOM CARD',
    t_signal_keys: 'FREQ, FILTER AND LEVEL',
    t_blocks: 'VIEW AND BLOCK',
  },
  taps: {
    t_signal_keys: ['ew.17.freq', 'ew.17.filter', 'ew.17.level'],
    t_blocks: ['ew.17.view', 'ew.17.block'],
    freq_5k: ['ew.17.freq'],
    filter_out: ['ew.17.filter'],
    view_blocks: ['ew.17.view'],
    pick_filter: ['ew.17.block'],
    pick_converter: ['ew.17.block'],
    pick_clock: ['ew.17.block'],
    pick_output: ['ew.17.block'],
  },
};

/** The settings a step's NOTICE relies on (data/lesson17.ts KEEP lines), each with its "First, …" hint. */
const K = {
  sampling: { rule: { param: 'view', eq: 'sampling' }, hint: 'First, tap VIEW and pick SAMPLING.' },
  blocks: { rule: { param: 'view', eq: 'blocks' }, hint: 'First, tap VIEW and pick BLOCKS.' },
  filterIn: { rule: { param: 'filter', eq: 'in' }, hint: 'First, tap FILTER and pick IN.' },
  freq5: { rule: { param: 'freq', eq: '5_khz' }, hint: 'First, with VIEW on SAMPLING, tap FREQ and pick 5 kHz.' },
  normal: { rule: { param: 'level', eq: 'normal' }, hint: 'First, tap LEVEL and pick NORMAL.' },
} as const;

/** A BLOCK step counts only at its own symptom (settle17), so after ‹ BACK or a later "Start at" the card can be on
 *  another symptom. These say how to bring the card to it (second bug-hunt pass, 2026-12-16). They read `card`
 *  (lesson17Model cardStep: symptom × 2, less 1 after a right pick): step N counts with card 2N − 1 (just moved on
 *  to N), 2N (on N) or 2N + 1 (N answered right); BEHIND below that, AHEAD above it, including a wrong pick on the
 *  next symptom followed by ‹ BACK. The card starts again at the first symptom only on NONE after all four. */
/** BLOCK works only in the BLOCKS view, and the card puts requirements before kept settings, so on a BLOCK step the
 *  view is the first requirement, not a kept setting (a kept setting joins the step's own rule, and the card never
 *  leads with a requirement on a setting that rule already names: features/lab/walkthrough/requires.ts). */
const VIEW_BLOCKS: Requirement = { rule: { param: 'view', eq: 'blocks' }, restore: 'Tap VIEW and pick BLOCKS.', tap: ['key:view'] };
const behind = (n: number, name: string): Requirement => ({
  rule: { param: 'card', min: 2 * n - 1 },
  restore: `To reach the symptom card for ${name}, tap BLOCK and pick the block to test first for each symptom the card shows before that one.`,
  tap: ['key:block'],
});
const ahead = (n: number, name: string): Requirement => ({
  rule: { param: 'card', max: 2 * n + 1 },
  restore: `To go back to the symptom card for ${name}, tap BLOCK and pick the block to test first for each symptom shown. Once all four symptoms are traced, pick NONE to start the card again.`,
  tap: ['key:block'],
});

/** A BLOCK step: BLOCK on the block, and the card showing that symptom's right answer. */
const picked = (block: string, right: string) => ({ all: [{ param: 'block', eq: block }, { param: 'state', eq: right }] });

const FINISH: GuideFinish = {
  walkIntro: {
    learn: 'How sampling works, why too high a frequency comes out false, and how to trace a fault.',
    next: 'You’ll make a false frequency appear, then trace four symptoms to the block to test first.',
  },
  abbreviations: { kHz: 'kilohertz' },
  endNext: 'Next: the QUICK CHECKS have three questions on what you learned.',
  freePlay: 'You’ve done every guided step. Now try anything you like on this page.',
  steps: {
    freq_5k: { doneLine: 'You set FREQ to 5 kHz.', keep: [K.sampling, K.filterIn, K.normal] },
    filter_out: { doneLine: 'You set FILTER to OUT.', keep: [K.sampling, K.freq5, K.normal] },
    view_blocks: { doneLine: 'You set VIEW to BLOCKS.' },
    pick_filter: { doneLine: 'You picked the anti-alias filter for the false pitch.', done: picked('filter', 'e17_sym_alias_right'), requires: [VIEW_BLOCKS, ahead(1, 'a false pitch')] },
    pick_converter: { doneLine: 'You picked the converter for the flat tops.', done: picked('converter', 'e17_sym_overload_right'), requires: [VIEW_BLOCKS, behind(2, 'flat-topped recordings'), ahead(2, 'flat-topped recordings')] },
    pick_clock: { doneLine: 'You picked the clock for clicks on every channel.', done: picked('clock', 'e17_sym_clicks_right'), requires: [VIEW_BLOCKS, behind(3, 'clicks on every channel'), ahead(3, 'clicks on every channel')] },
    pick_output: { doneLine: 'You picked the output stage. All four symptoms are traced.', done: picked('output', 'e17_sym_output_right'), requires: [VIEW_BLOCKS, behind(4, 'distortion on playback only'), ahead(4, 'distortion on playback only')] },
  },
};

const SCREEN: ScreenGuide = {
  intro: {
    learning: 'How a converter turns a wave into samples and back, why frequencies above half the sampling rate need filtering, and how a symptom points to a block.',
    start: 'Look at the close-up: the dashed line goes in, the dots are the samples, and the solid line is rebuilt from them. Tap FREQ and pick 5 kHz, then tap FILTER and pick OUT.',
  },
  seeing: [
    'SAMPLING view: the test signal going in (dashed line), the sample dots, the wave rebuilt from them (solid line), and the FS lines at the converter’s full scale, top and bottom.',
    'With LEVEL on TOO HOT, a lower graph, TURNED DOWN −6.02 dB, shows the same samples at half their level.',
    'BLOCKS view: the chain from IN to OUT with its test points, and below it the CLK block that times both converters, with TP3.',
    'The symptom card at the bottom describes a fault to trace. It is dimmed in the SAMPLING view.',
  ],
  control: [
    'VIEW switches between SAMPLING and BLOCKS.',
    'In SAMPLING, FREQ sets the test signal to 1, 3 or 5 kHz, FILTER puts the anti-alias filter IN or takes it OUT, and LEVEL sets the signal’s level to NORMAL or TOO HOT.',
    'In BLOCKS, BLOCK picks the block to test first for the symptom on the card. NONE clears the pick, and once all four symptoms are traced, it starts the card again.',
  ],
  changes: [
    'FREQ at 5 kHz with FILTER IN: the filter removes it, and the rebuilt wave is a flat line.',
    'FILTER OUT with FREQ at 5 kHz: the dots rebuild a false 3 kHz wave. In BLOCKS the anti-alias filter block reads BYPASSED.',
    'LEVEL TOO HOT: the dots past full scale sit flat on the FS lines and ADC reads OVER. In BLOCKS the ADC block reads OVER.',
    'A right pick lights that block, puts the probe on its test point and turns the card to the next symptom. A wrong pick leaves the card where it is.',
  ],
  teaches: [
    'Sampling 8,000 times a second can carry only frequencies below 4 kHz, half the sampling rate.',
    'A frequency above that comes out as a false lower one, so the anti-alias filter removes it before the converter.',
    'Clipping in the converter is written into the recording: turning it down afterward cannot remove it.',
    'A symptom on every channel at once points first to what they all share: the clock.',
  ],
  tryThis: [
    'Set FREQ to 3 kHz with FILTER IN: OUT reads 3 kHz, a true copy.',
    'Set FREQ to 5 kHz and FILTER to OUT: OUT reads 3 kHz, because 8 kHz − 5 kHz = 3 kHz.',
    'Set LEVEL to TOO HOT: ADC reads OVER, and VOLUME reads −6.02 dB for the lower graph.',
    'In BLOCKS, trace all four symptoms, then pick NONE on BLOCK to start the card again.',
  ],
};

export const GUIDE_17: EwGuide = { num: 17, map: MAP, finish: FINISH, screen: SCREEN };
