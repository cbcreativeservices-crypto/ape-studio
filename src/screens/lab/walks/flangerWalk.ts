/**
 * Every walk follows docs/walkthrough/CALLOUT_RULEBOOK.md
 *
 * FLANGER · EXPLORE walkthrough, rebuilt 2026-12-04 to the standard the owner
 * signed off for the Compression lab that day, as the Gate, Limiter and Chorus
 * labs were (builder guide START HERE rows 2 to 9: the truth sheet, the
 * numbers table, the display finished BEFORE the words, then the words;
 * rulebook 43 to 71). The Try steps are the lab's own GUIDED STEPS (content.ts
 * flanger.steps), word for word; this file adds only their wiring. Pure data
 * (no React): test/walkthroughFlanger_20261129.test.ts imports it.
 *
 * THE PAGE (fxLabConfigs.tsx flangerConfig, FxLabScreen fxWalkName):
 *   dock, in order: CENTER (the `CENTER DELAY` param, short label CENTER: the
 *   teaching slider, on the lane when the page opens: 0.50 … 5.0 ms, two
 *   figures, resting on 2.0 from 1.9 to 2.1; opens at 2.0) · SWEEP (one key,
 *   two rows: RATE 0.1 / 0.2 Hz JET / 1 / 5 Hz WARBLE, opens on 0.2; DEPTH
 *   30% 0.3 / 50% 0.5 / 90% 0.9, opens on 50%) · FDBK (the `FEEDBACK` param:
 *   0% / 40% 0.4 / 70% METALLIC 0.7 / −70% HOLLOW −0.7; opens on 40%) · MIX
 *   (50% EVEN 0.5 / 100% 1.0; opens on 50% EVEN) · SOURCE (PINK NOISE / WHITE
 *   NOISE; opens on PINK). Walk names center · sweep (chips `chip:rate`,
 *   `chip:depth`) · fdbk · mix · src; source 'pink' / 'white'. Readouts:
 *   `bezel:center`, `bezel:sweep` (it shows RATE), `bezel:fdbk`.
 *
 * THE TRUTH SHEET (rule 59; the full sheet is in the report
 * Downloads/2026-12-04_FLANGER_GUIDE_EVERY_LINE_GRADED; the model is
 * flangerScope.ts; test/walkthroughFlanger re-runs every number):
 *   A flanger adds to the original sound a COPY that is a few ms late. At a
 *   frequency where the copy is half a wave late it is exactly opposite the
 *   original: the two cancel, and the level dips. Those frequencies are
 *   0.5/τ, 1.5/τ, 2.5/τ …, so the dips are 1/τ apart: 1000 ÷ the delay in ms,
 *   in Hz, evenly spaced (a comb). The delay never rests: it swings around
 *   CENTER, RATE times each second, by 0.85 × DEPTH × CENTER each way (the
 *   engine's law, Effects.hpp ModEffect: τ = CENTER + DEPTH·0.85·CENTER·
 *   sin(2π·RATE·t)), so the whole comb squeezes together and stretches apart.
 *   FDBK sends the copy around again (wet = x(t−τ) + FDBK·wet(t−τ)): at the
 *   frequencies between the dips each trip lines up with the last, so the
 *   tops grow taller and narrower. A negative FDBK flips the copy each trip:
 *   at MIX 100% tall tops then stand where the dips were; at MIX 50% EVEN
 *   shallow dips sit where the tops were. OUT = (1 − MIX)·original +
 *   MIX·copy: equal amounts cancel completely at FDBK 0% (with FDBK 40% a
 *   full cancel would need MIX 58%); the copy alone has nothing to cancel
 *   against.
 *   STEREO: the engine runs the right channel's swing a quarter of a swing
 *   ahead of the left's. The display draws the left channel. At MIX 100% with
 *   FDBK 0% each ear gets one late copy and nothing dips, but wherever the two
 *   channels mix (a phone's speakers, in the air) the two copies cancel each
 *   other in places: step 4 says so. The two delays are equal twice in each
 *   swing, so the STEREO card says "mostly".
 *
 * THE NUMBERS TABLE (rule 45: every value looks different):
 *   COPY DELAY (shortest to longest) and DIPS EVERY (closest to farthest):
 *     CENTER 0.50: 30% 0.37–0.63 ms · 1594–2685 Hz
 *                  50% 0.29–0.71 ms · 1404–3478 Hz
 *                  90% 0.12–0.88 ms · 1133–8511 Hz
 *     CENTER 2.0:  30% 1.49–2.51 ms ·  398–671 Hz
 *                  50% 1.15–2.85 ms ·  351–870 Hz
 *                  90% 0.47–3.53 ms ·  283–2128 Hz
 *     CENTER 5.0:  30% 3.73–6.28 ms ·  159–268 Hz
 *                  50% 2.88–7.13 ms ·  140–348 Hz
 *                  90% 1.18–8.83 ms ·  113–851 Hz
 *   Tops / dips against IN LEVEL, dB:
 *     MIX 50% EVEN: FDBK 0% 0 / a full cancel · 40% +2.5 / −16.9 ·
 *                   70% METALLIC +6.7 / −13.7 · −70% HOLLOW +1.3 / −2.0
 *     MIX 100%:     FDBK 0% flat on IN LEVEL (no dips: DIPS reads NONE) ·
 *                   40% +4.4 / −2.9 · ±70% +10.5 / −4.6
 *   The OUT graph: 0 to 4000 Hz in even steps; +20 dB at its top, −20 dB at
 *   its floor (a full cancel runs off the floor).
 *   The COPY DELAY graph: the last 10 s on a 0 to 9 ms scale: 2 swings at
 *   0.2 Hz JET (one takes 5 s), 50 at 5 Hz WARBLE.
 *
 * WHAT THE STEPS NEED. Every NOTICE reads the DRAWING and the numbers beside
 * the COPY DELAY graph, which come from the settings alone: steps 2 to 6
 * complete with the sound off, on the web, and with Show me (rule 65). Step
 * 1's DO presses play, so its done rule has ▶; on the web ▶ is blocked and
 * the card shows NEXT. No step sends the learner to LAB NOTES.
 *
 * THE DISPLAY'S PARTS are spots the drawing registers by name (fxAnim
 * FlangerFlow `flanger.wave` · `flanger.in` · `flanger.out` · `flanger.graph`
 * · `flanger.dips`), never shares of the glass (rule 41).
 */
import { FLANGER_SCREEN_GUIDES } from '../flangerScreenGuides';
import { controlCard, tourWith } from '../../../features/lab/walkthrough/defaultTour';
import type { Requirement, Walk } from '../../../features/lab/walkthrough/types';
import { stepsWith } from './stepsWith';

/**
 * What the words assume is on screen (walkthrough/requires.ts). While one is
 * not met, a card gives way to its restore line. A restore line can show at
 * any time, so it writes out every short form it uses.
 */
export const FLANGER_NEEDS = {
  /** Deep dips need equal amounts of the original sound and the copy … */
  mixEven: {
    rule: { param: 'mix', eq: 0.5 },
    restore: 'To see the dips, tap MIX if its settings are closed, and pick 50% EVEN.',
    tap: ['key:mix', 'chip:mix'],
  },
  /** … and FDBK off −70% HOLLOW, which at 50% EVEN draws an almost flat line. */
  fdbkNotHollow: {
    rule: { param: 'fdbk', min: 0, show: 0.4 },
    restore: 'To see the dips, tap FDBK (FEEDBACK) if its settings are closed, and pick 40%.',
    tap: ['key:fdbk', 'chip:fdbk'],
  },
  /** "Level with 0 dB on IN" is PINK NOISE's flat line; WHITE NOISE rises to the right. */
  pink: {
    rule: { state: 'source', eq: 'pink' },
    restore: 'To see a flat line on IN, tap SOURCE if its settings are closed, and pick PINK NOISE.',
    tap: ['key:src', 'chip:src'],
  },
} satisfies Record<string, Requirement>;

const DIPS_SHOW: Requirement[] = [FLANGER_NEEDS.mixEven, FLANGER_NEEDS.fdbkNotHollow];

/** The values a step's NOTICE counts on, asked for only while one is off (a
 *  `keep`), in dock order. CENTER rests on 2.0 ms from 1.9 to 2.1. A tap on a
 *  key whose settings are already open closes them, so the SWEEP hints say
 *  "if its settings are closed". */
const KEEP = {
  center2: { rule: { param: 'center', near: 2, tol: 0.01 }, hint: 'First, drag the CENTER slider to 2.0 ms.' },
  rateJet: { rule: { param: 'rate', eq: 0.2 }, hint: 'First, tap SWEEP if its settings are closed, and in the RATE row pick 0.2 Hz JET.' },
  depth50: { rule: { param: 'depth', eq: 0.5 }, hint: 'First, tap SWEEP if its settings are closed, and in the DEPTH row pick 50%.' },
  fdbk40: { rule: { param: 'fdbk', eq: 0.4 }, hint: 'First, tap FDBK if its settings are closed, and pick 40%.' },
  mix50: { rule: { param: 'mix', eq: 0.5 }, hint: 'First, tap MIX if its settings are closed, and pick 50% EVEN.' },
  // "The dips no longer reach the bottom" (step 5) is PINK NOISE: on WHITE NOISE
  // the line is lower at the left, and the lowest dip still runs off the floor.
  pink: { rule: { state: 'source', eq: 'pink' }, hint: 'First, tap SOURCE if its settings are closed, and pick PINK NOISE.' },
} as const;

export const FLANGER_WALK: Walk = {
  id: 'flanger.explore',
  version: 2,
  title: 'FLANGER LAB',
  intro: FLANGER_SCREEN_GUIDES.explore.intro,
  // The opening card (rule 2): calm, no controls or screen parts named.
  walkIntro: {
    learn: 'How a very short delay makes quiet dips in a sound, and how moving them sounds like a jet.',
    next: 'You’ll set how the delay moves yourself, and see each change as it happens.',
  },
  // The end card's "run this guide again" line: the big button, then the header ⓘ.
  freeTapTargets: ['guideMe', 'info'],
  // Rule 27: written out the first time each appears.
  abbreviations: { FDBK: 'FEEDBACK', ms: 'milliseconds', Hz: 'hertz', dB: 'decibels' },
  tour: [
    ...tourWith({
      display: {
        line: 'On the display, noise (a steady hiss) goes IN, through the FLANGER and OUT. IN and OUT are each a frequency graph: low (deep) frequencies at the left, high (bright) ones at the right.',
        introduces: ['display'],
        // True on either source and at every setting: assumes nothing.
        requires: [],
      },
    })
      .slice(0, 1)
      // Rule 40: only the two frequency graphs are lit; the COPY DELAY graph
      // is covered until its own card explains it.
      .map((c) => ({ ...c, anchor: 'flanger.wave' as const, hide: ['flanger.graph' as const] })),
    // A new fact gets its own card (rule 64): the two scales, each with the
    // unit written out and explained (rule 62: clear at first sight).
    {
      id: 'scales',
      anchor: 'flanger.wave',
      hide: ['flanger.graph'],
      title: 'THE SCALES',
      line: '1k is 1000 Hz (hertz: vibrations each second). Height is how loud a frequency is: 0 dB (decibels) is the loudness going in, and −10 dB is quieter.',
      // "0 dB is the loudness going in" is PINK NOISE's flat line; WHITE NOISE crosses 0 dB.
      requires: [FLANGER_NEEDS.pink],
    },
    {
      id: 'copy',
      anchor: 'flanger.out',
      hide: ['flanger.graph'],
      title: 'THE COPY',
      line: 'The flanger makes a copy of the sound and plays it a tiny bit late: a few ms (milliseconds: thousandths of a second). The bold line on OUT shows the original sound and the copy added together.',
      requires: [],
    },
    // The dotted line, by its name on the drawing, before the dips are read
    // against it.
    {
      id: 'inlevel',
      // It names the 0 dB mark on IN, so IN is lit too (rule 65).
      anchor: ['flanger.out', 'flanger.in'],
      hide: ['flanger.graph'],
      title: 'IN LEVEL',
      line: 'The dotted line on OUT is IN LEVEL: how loud the noise was going in, level with 0 dB on IN. Where the bold line is under IN LEVEL, the flanger made that frequency quieter. Above IN LEVEL, louder.',
      requires: [FLANGER_NEEDS.pink],
    },
    {
      id: 'dips',
      anchor: 'flanger.out',
      hide: ['flanger.graph'],
      title: 'THE DIPS',
      line: 'At some frequencies the late copy is exactly opposite the original sound: one pushes as the other pulls. There the two cancel, and the bold line on OUT dips. Engineers call each dip a notch.',
      requires: DIPS_SHOW,
    },
    {
      id: 'comb',
      anchor: 'flanger.out',
      hide: ['flanger.graph'],
      title: 'THE COMB',
      line: 'The dips are evenly spaced: the same number of Hz from each dip to the next, like the teeth of a comb. Engineers call this pattern a comb filter (a filter makes some frequencies quieter).',
      requires: DIPS_SHOW,
    },
    {
      id: 'graph',
      anchor: 'flanger.graph',
      title: 'THE COPY DELAY GRAPH',
      line: 'The COPY DELAY graph shows how late the copy is, in ms, over the last 10 seconds. Higher means later. The delay never rests: it swings up and down. NOW is at the right edge.',
      requires: [],
    },
    {
      id: 'range',
      anchor: 'flanger.graph',
      title: 'SHORTEST AND LONGEST',
      line: 'The two blue numbers, such as 1.15 to 2.85 ms, are the shortest and the longest delay the copy gets. The line on the COPY DELAY graph turns around at those two values.',
      requires: [],
    },
    {
      id: 'dipsevery',
      anchor: ['flanger.dips', 'flanger.out'],
      title: 'DIPS EVERY',
      line: 'DIPS EVERY shows how far apart the dips are, in Hz: 1000 divided by the delay in ms. At a 2 ms delay that is 500 Hz. The longest delay gives the smaller number, the shortest delay the bigger one.',
      requires: DIPS_SHOW,
    },
    // A new fact gets its own card (rule 64): the movement, after the number
    // that measures it.
    {
      id: 'moves',
      anchor: ['flanger.out', 'flanger.graph'],
      title: 'THE COMB MOVES',
      line: 'As the delay swings, the dips move: a longer delay pulls them closer together, a shorter one spreads them apart. So the whole comb on OUT squeezes and stretches again and again, and the sound sweeps.',
      requires: DIPS_SHOW,
    },
    // The engine's flanger is stereo (Effects.hpp ModEffect: the right
    // channel's LFO is a quarter of a swing ahead); the display draws the left
    // channel's law. The two delays are equal twice in each swing, so
    // "mostly"; the copy alone with FDBK 0% has no dips, so DIPS_SHOW.
    {
      id: 'stereo',
      anchor: 'flanger.out',
      title: 'STEREO',
      line: 'This flanger is stereo: each ear gets its own copy, and the two delays swing at different moments. So the two ears’ dips are mostly at different frequencies. The display draws the left ear’s sound.',
      requires: DIPS_SHOW,
    },
    ...tourWith({
      readouts: {
        line: 'The readouts show CENTER, SWEEP and FDBK (FEEDBACK): the delay at the middle of the swing, how often the delay swings, and how much of the copy is fed back in. Long-press one for its lesson.',
        introduces: ['bezel:center', 'bezel:sweep', 'bezel:fdbk'],
        // About the readouts, true whatever the settings: assumes nothing.
        requires: [],
      },
    }).slice(1),
    // ONE card for CENTER: the key and its own slider are one control (rule
    // 16), already on the slider when the page opens.
    {
      id: 'center',
      anchor: ['lane:center', 'key:center', 'bezel:center', 'flanger.graph'],
      title: 'CENTER',
      line: 'CENTER sets how late the copy is at the middle of its swing: 0.50 to 5.0 ms. Drag the CENTER slider, or tap − and +. A longer delay moves the COPY DELAY line higher and puts the dips closer together.',
      introduces: ['lane:center', 'key:center'],
      tapTargets: ['lane:center'],
      requires: [],
    },
    // SWEEP is one key with two rows. Each row's fact has its own card (rule 64).
    controlCard(
      'sweep',
      'key:sweep',
      'SWEEP: RATE',
      'Tap SWEEP. Two rows of settings open. RATE sets how many times a second the delay swings. Pick 0.1 Hz, 0.2 Hz JET, 1 Hz or 5 Hz WARBLE. At a higher RATE the graph’s swings are closer together.',
      ['bezel:sweep', 'flanger.graph'],
      ['key:sweep'],
      [],
    ),
    {
      id: 'depth',
      anchor: ['key:sweep', 'flanger.graph'],
      title: 'SWEEP: DEPTH',
      line: 'DEPTH is in the SWEEP settings (tap SWEEP if they are closed). DEPTH sets how far the delay swings. Pick 30%, 50% or 90%. On 90% the COPY DELAY line swings farthest, and the sweep sounds biggest.',
      tapTargets: ['key:sweep'],
      requires: [],
    },
    controlCard(
      'fdbk',
      'key:fdbk',
      'FDBK (FEEDBACK)',
      'Tap FDBK (FEEDBACK). A row of settings opens. Pick 0%, 40%, 70% METALLIC or −70% HOLLOW. FDBK sends the copy through the delay again. On 40% and 70%, the tops between the dips get taller and narrower.',
      ['bezel:fdbk', 'flanger.out'],
      ['key:fdbk'],
      [FLANGER_NEEDS.mixEven],
    ),
    // "The dips are deepest" on 50% EVEN holds with FDBK at 0% or above; on
    // −70% HOLLOW the 100% setting has the deeper dips (−4.6 against −2.0 dB).
    controlCard(
      'mix',
      'key:mix',
      'MIX',
      'MIX sets the balance of the original sound (the dry sound) and the copy. Tap MIX. A row of settings opens. Pick 50% EVEN (equal amounts of both: the dips are deepest) or 100% (the copy alone).',
      ['flanger.out'],
      ['key:mix'],
      [FLANGER_NEEDS.fdbkNotHollow],
    ),
    // A new fact gets its own card (rule 64): what the fourth FDBK setting
    // does. It names both MIX settings, so it comes after the MIX card.
    {
      id: 'hollow',
      anchor: ['key:fdbk', 'bezel:fdbk', 'flanger.out'],
      title: 'FDBK: −70% HOLLOW',
      line: '−70% HOLLOW flips the copy upside down each trip through the delay. On MIX 50% EVEN the bold line is almost flat: shallow dips sit where the tops were. On MIX 100% tall tops stand where the dips were.',
      requires: [],
    },
    controlCard(
      'src',
      'key:src',
      'SOURCE',
      'Tap SOURCE. A row of settings opens. Pick PINK NOISE (a flat line on IN) or WHITE NOISE (brighter: its line rises to the right). Noise has every frequency, so the whole comb is heard and shown.',
      ['flanger.in'],
      ['key:src'],
      [],
    ),
    controlCard(
      'play',
      'play',
      'PLAY',
      'Tap the play button at the top to hear the flanger; tap it again to stop. The display is a model: it is worked out from the settings, not measured, so it moves with the sound on or off.',
      ['flanger.in', 'flanger.out'],
      ['play'],
      [],
    ),
  ],
  // One wiring entry per guided step, in content.ts order.
  steps: stepsWith('flanger', [
    // 1 · "Tap SOURCE if its settings are closed, and pick PINK NOISE. Then tap
    // the play button at the top to play it." The tour's SOURCE card leaves
    // the SOURCE settings open, and a second tap would close them: so "if its
    // settings are closed". The five opening values (the tour may have moved
    // them) are keeps: asked for only while one is off, and part of the done
    // rule. The NOTICE reads the drawing (the MODEL), so after NEXT on the web
    // it still shows.
    {
      id: 'flanger.play',
      doneLine: 'You picked PINK NOISE and pressed play.',
      done: {
        all: [
          { state: 'source', eq: 'pink' },
          KEEP.center2.rule,
          KEEP.rateJet.rule,
          KEEP.depth50.rule,
          KEEP.fdbk40.rule,
          KEEP.mix50.rule,
          { state: 'playing' },
        ],
      },
      keep: [KEEP.center2, KEEP.rateJet, KEEP.depth50, KEEP.fdbk40, KEEP.mix50],
      requires: [],
      tapTargets: ['lane:center', 'key:sweep', 'chip:rate', 'chip:depth', 'key:fdbk', 'chip:fdbk', 'key:mix', 'chip:mix', 'key:src', 'chip:src', 'play'],
      anchor: ['key:src', 'play', 'flanger.in'],
      noticeAnchor: ['flanger.out'],
    },
    // 2 · "Drag the CENTER slider to its lowest setting, 0.50 ms. Watch OUT and
    // DIPS EVERY. Then drag it to its highest, 5.0 ms." The slider's two ends.
    // The DIPS EVERY numbers quoted (1404 to 3478, 140 to 348) hold on DEPTH
    // 50%; the dips show at MIX 50% EVEN with FDBK 40%: all keeps.
    {
      id: 'flanger.spacing',
      doneLine: 'You moved CENTER from 0.50 ms to 5.0 ms.',
      done: {
        all: [
          KEEP.depth50.rule,
          KEEP.fdbk40.rule,
          KEEP.mix50.rule,
          { seq: [{ param: 'center', max: 0.505, show: 0.5 }, { param: 'center', min: 4.95, show: 5 }] },
        ],
      },
      keep: [KEEP.depth50, KEEP.fdbk40, KEEP.mix50],
      requires: [],
      tapTargets: ['key:sweep', 'chip:depth', 'key:fdbk', 'chip:fdbk', 'key:mix', 'chip:mix', 'lane:center'],
      anchor: ['lane:center', 'bezel:center', 'flanger.out', 'flanger.dips'],
      noticeAnchor: ['flanger.out', 'flanger.dips'],
    },
    // 3 · "Drag the CENTER slider back to 2.0 ms. Then tap SWEEP and, under
    // DEPTH, pick 30%. Watch the COPY DELAY graph. Then pick 90%." The ranges
    // quoted (1.49 to 2.51, 0.47 to 3.53) hold at CENTER 2.0, where the slider
    // rests from 1.9 to 2.1. Small first, then large: the step leaves DEPTH on
    // 90%, so the fast swings of step 6 are tall enough to read. No later
    // NOTICE quotes a range.
    {
      id: 'flanger.depth',
      doneLine: 'You picked DEPTH 30%, then 90%.',
      done: {
        all: [KEEP.fdbk40.rule, KEEP.mix50.rule, KEEP.center2.rule, { seq: [{ param: 'depth', eq: 0.3 }, { param: 'depth', eq: 0.9 }] }],
      },
      keep: [KEEP.fdbk40, KEEP.mix50],
      requires: [],
      tapTargets: ['key:fdbk', 'chip:fdbk', 'key:mix', 'chip:mix', 'lane:center', 'key:sweep', 'chip:depth'],
      anchor: ['lane:center', 'bezel:center', 'key:sweep', 'flanger.graph'],
      noticeAnchor: ['flanger.graph', 'flanger.out'],
    },
    // 4 · "Tap FDBK and pick 0% from its row of settings. Then tap MIX and pick
    // 100%. Watch OUT. Then pick 50% EVEN." MIX 100% counts only once FDBK
    // reads 0% (the seq runs while the rule beside it holds): only then is the
    // line flat.
    {
      id: 'flanger.wet',
      doneLine: 'You set MIX to 100%, then back to 50% EVEN.',
      done: { all: [{ param: 'fdbk', eq: 0 }, { seq: [{ param: 'mix', eq: 1 }, { param: 'mix', eq: 0.5 }] }] },
      requires: [],
      tapTargets: ['key:fdbk', 'chip:fdbk', 'key:mix', 'chip:mix'],
      anchor: ['key:fdbk', 'bezel:fdbk', 'key:mix', 'flanger.out'],
      noticeAnchor: ['flanger.out', 'flanger.dips'],
    },
    // 5 · "Tap FDBK and pick 70% METALLIC from its row of settings. Watch OUT.
    // Then pick 40%." Step 4 leaves FDBK on 0%, so the change shows: dips to
    // the floor with tops on IN LEVEL become narrow tops 6.7 dB above it, then
    // lower, wider ones (2.5 dB) on 40%. MIX 50% EVEN and PINK NOISE are keeps.
    {
      id: 'flanger.feedback',
      doneLine: 'You picked FDBK 70% METALLIC, then 40%.',
      done: { all: [KEEP.mix50.rule, KEEP.pink.rule, { seq: [{ param: 'fdbk', eq: 0.7 }, { param: 'fdbk', eq: 0.4 }] }] },
      keep: [KEEP.mix50, KEEP.pink],
      requires: [],
      tapTargets: ['key:mix', 'chip:mix', 'key:src', 'chip:src', 'key:fdbk', 'chip:fdbk'],
      anchor: ['key:fdbk', 'bezel:fdbk', 'flanger.out'],
      noticeAnchor: ['bezel:fdbk', 'flanger.out'],
    },
    // 6 · "Tap SWEEP if its settings are closed, and in the RATE row pick 5 Hz WARBLE. Watch the COPY DELAY
    // graph. Then pick 0.2 Hz JET." RATE sits in the SWEEP settings (key:sweep
    // → chip:rate). Step 5 leaves FDBK on 40%, the classic flange; it and MIX
    // 50% EVEN are keeps, so the comb the NOTICE names is on OUT.
    {
      id: 'flanger.rate',
      doneLine: 'You picked RATE 5 Hz WARBLE, then 0.2 Hz JET.',
      done: { all: [KEEP.fdbk40.rule, KEEP.mix50.rule, { seq: [{ param: 'rate', eq: 5 }, { param: 'rate', eq: 0.2 }] }] },
      keep: [KEEP.fdbk40, KEEP.mix50],
      requires: [],
      tapTargets: ['key:fdbk', 'chip:fdbk', 'key:mix', 'chip:mix', 'key:sweep', 'chip:rate'],
      anchor: ['key:sweep', 'bezel:sweep', 'flanger.graph'],
      noticeAnchor: ['flanger.graph', 'flanger.out'],
    },
  ]),
  freePlay: 'You’ve tried every control. Play freely.',
  // Owner 2026-12-04 (Compression): the guide must not end by dropping the
  // learner on the starting screen; say where to go now, by an on-screen name.
  endNext: 'Next: the CHECK tab has four questions on what you learned.',
  // RATE and DEPTH live in the SWEEP settings; ▶ and the source have keys of their own.
  paramControls: { rate: 'sweep', depth: 'sweep', source: 'src', playing: 'play' },
  labels: { center: 'CENTER', sweep: 'SWEEP', rate: 'RATE', depth: 'DEPTH', fdbk: 'FDBK', mix: 'MIX', src: 'SOURCE' },
  introduces: ['display', 'bezel:center', 'bezel:sweep', 'bezel:fdbk', 'lane:center', 'key:center', 'key:sweep', 'key:fdbk', 'key:mix', 'key:src', 'play'],
};
