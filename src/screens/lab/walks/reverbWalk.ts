/**
 * Every walk follows docs/walkthrough/CALLOUT_RULEBOOK.md
 *
 * REVERB · EXPLORE walkthrough, version 2 (2026-12-04): brought to the
 * standard the owner signed off for Compression on 2026-12-04, on the
 * Distortion walk's plan (the display finished BEFORE the words: builder
 * guide, START HERE). Version 1 was wave 1 of 2026-11-29 (approved by the
 * owner 2026-11-30). Pure data (no React):
 * test/walkthroughReverb_20261129.test.ts imports it.
 *
 * THE PAGE (fxLabConfigs.tsx reverbConfig, FxLabScreen fxWalkName):
 *   dock, in order — RT60 (the teaching slider, on the lane when the page
 *   opens; 0.40 … 6.0 s, two significant figures) · PRE-DLY (0 / 20 / 60 ms)
 *   · DAMP (DARK 2k / NATURAL 5.5k / BRIGHT 12k) · MIX (35% / 70% / 100% WET)
 *   · SOURCE (CLICK 60 / SOUND EVENT 1 kHz / PINK NOISE; with CLICK picked the
 *   key reads TEMPO 60 and the lane sets the clicks' tempo);
 *   walk names rt60 · predly · damp · mix · src;
 *   readouts — DECAY TIME (RT60) → `bezel:decaytimert60` (a narrow phone shows
 *   DECAY TIME alone), PRE-DLY → `bezel:predly`, MIX → `bezel:mix`.
 *   Page values in real units: rt60 in s, predly in ms, damp in Hz, mix 0–1,
 *   `tempo` = the CLICK's BPM. Opens at RT60 1.5 s, PRE-DLY 20 ms, NATURAL
 *   5.5k, MIX 35%, CLICK TEMPO 60.
 *
 * THE DISPLAY (fxAnim.tsx ReverbFlow, the tall M glass; model = revCol, the
 * engine mirrored: modules/ape-dsp/ios/core/Effects.hpp ReverbEffect):
 *   on top, the sweep: IN (the gray clicks) ▸ the green REVERB stage ▸ OUT, a
 *   dB VIEW drawn again from the left at each click. Dashed lines labeled
 *   0 dB (the level of the click going in), −30 dB and −60 dB; the floor of
 *   the drawing is −90 dB. On OUT: the gray dry click, the white GAP bracket,
 *   then the wash, drawn in the level colors (green where it is loudest, blue
 *   as it fades); a seconds ruler (a tick every 100 ms, marks at 0.5 s and
 *   1 s on CLICK TEMPO 60); the upright line that moves is the sweep's head,
 *   and past it the wash of the click before stays, dimmer.
 *   Under it, THE GAP, ENLARGED: the first 200 ms of the same sweep on a
 *   wider time scale (a tick every 10 ms, marks at 50 ms, 100 ms, 150 ms),
 *   with three numbers: PRE-DLY (amber, with an amber bar), REFLECTION 31 ms
 *   (gray, with a gray bar) and GAP (white, their sum, with a white bracket).
 *   Here the wash's four first arrivals are drawn one by one (revColFine:
 *   31.2, 39.4, 49.6 and 59.0 ms after the pre-delay, 5 ms each), then, from
 *   72 ms, the dense wash; the 1.5 s sweep, about 6 ms a column, shows them as one block.
 *   On SOUND EVENT 1 kHz and PINK NOISE its drawing says THE GAP IS DRAWN FOR
 *   CLICKS / PICK THE CLICK SOURCE TO SEE IT. Regions: reverb.wave ·
 *   reverb.in · reverb.out · reverb.gap (the lower panel) · reverb.counts
 *   (its three numbers).
 *
 * NUMBERS the words count on (revCol, 2026-12-04; the test re-runs each one).
 * After a click at t = 0 the wash is silent until PRE-DLY + 31 ms, holds
 * about −12 dB + 20·log10(MIX) for 31 ms, then falls from −17 dB + 20·log10(MIX)
 * at 60 ÷ RT60 dB/s plus the damping of a 1 kHz click (NATURAL 5.5k ≈ 3.0,
 * BRIGHT 12k ≈ 0.55, DARK 2k ≈ 21.5 dB/s). 20·log10(MIX): 35% −9.1 dB, 70%
 * −3.1 dB, 100% WET 0 dB. The dry click on OUT: 35% −3.7 dB, 70% −10.5 dB,
 * 100% WET none. At MIX 35%, PRE-DLY 20 ms, NATURAL:
 *   RT60 0.40 s — the wash reaches the floor (−90 dB) 0.50 s after the click.
 *   RT60 6.0 s — it falls about 13 dB a second: about −38 dB when the next
 *     click comes (CLICK TEMPO 60), above the −60 dB line.
 *   RT60 1.0 s — it meets the −30 dB line at 0.14 s and the −60 dB line at
 *     0.62 s: 30 dB in 0.48 s (0.96 … 1.0 s, all the slider gives inside ±4 %:
 *     −60 dB at 0.58 … 0.62 s with PRE-DLY 0 or 20 ms).
 *   RT60 1.5 s — it meets the −60 dB line at 0.87 s (1.4 … 1.6 s: 0.82 …
 *     0.92 s); with BRIGHT 12k at 0.92 s (0.86 … 0.97 s); with DARK 2k at
 *     0.63 s (0.61 … 0.65 s).
 *   GAP: PRE-DLY 0 ms → 31 ms, 20 ms → 51 ms, 60 ms → 91 ms.
 */
import { REVERB_SCREEN_GUIDES } from '../reverbScreenGuides';
import { controlCard, tourWith } from '../../../features/lab/walkthrough/defaultTour';
import type { Requirement, Walk } from '../../../features/lab/walkthrough/types';
import { stepsWith } from './stepsWith';

/**
 * What the words assume is on screen (walkthrough/requires.ts). While one is
 * not met, a card gives way to its restore line. A restore line can show at
 * any time, so it writes out every short form it uses. A tap on a key whose
 * settings are already open closes them, so each says "if its settings are
 * closed".
 */
export const REVERB_NEEDS = {
  /** The gray clicks, the GAP bracket and THE GAP, ENLARGED are drawn for
   *  CLICK only: SOUND EVENT draws a row of arches, PINK NOISE a steady band. */
  click: {
    rule: { state: 'source', eq: 'click' },
    restore: 'To see each click and its wash, tap SOURCE if its settings are closed, and pick CLICK 60.',
    tap: ['key:src', 'chip:src'],
  },
  /** "Marks at 0.5 s and 1 s", "when the next click comes": one click a
   *  second (the sweep is 1.5 beats wide at every tempo). */
  tempo60: {
    rule: { param: 'tempo', eq: 60 },
    restore: 'To have one click a second, tap SOURCE if its settings are closed, then drag the slider to CLICK TEMPO 60 BPM (beats per minute).',
    tap: ['key:src', 'lane:src'],
  },
  /** "After each gray click comes its wash": at 100% WET there is no gray click on OUT. */
  dry: {
    rule: { param: 'mix', lt: 1 },
    restore: 'To see the gray click on OUT, tap MIX if its settings are closed, and pick 35% or 70%.',
    tap: ['key:mix', 'chip:mix'],
  },
  /** "20 + 31 = 51 ms now". */
  pre20: {
    rule: { param: 'predly', eq: 20 },
    restore: 'To see these numbers, tap PRE-DLY (PRE-DELAY) if its settings are closed, and pick 20 ms (milliseconds).',
    tap: ['key:predly', 'chip:predly'],
  },
} satisfies Record<string, Requirement>;

/** The values a step's NOTICE counts on, asked for only while one is off (a
 *  `keep`), in dock order. */
const KEEP = {
  /** "One tick past the 0.5 s mark": PRE-DLY 60 ms moves every mark 60 ms later. */
  preLow: { rule: { param: 'predly', max: 20 }, hint: 'First, tap PRE-DLY if its settings are closed, and pick 0 ms or 20 ms.' },
  /** "Nearer the 1 s mark", "still above the −60 dB line": DARK 2k falls about
   *  22 dB a second faster than RT60 says. */
  notDark: { rule: { param: 'damp', min: 5500 }, hint: 'First, tap DAMP if its settings are closed, and pick NATURAL 5.5k.' },
  /** Where the wash meets a dB line is read at MIX 35% (70% starts it 6 dB
   *  higher, 100% WET 9 dB higher). */
  mix35: { rule: { param: 'mix', eq: 0.35 }, hint: 'First, tap MIX if its settings are closed, and pick 35%.' },
  /** At 100% WET there is no gray click on OUT at all. */
  dry: { rule: { param: 'mix', lt: 1 }, hint: 'First, tap MIX if its settings are closed, and pick 35%.' },
  click: { rule: { state: 'source', eq: 'click' }, hint: 'First, tap SOURCE if its settings are closed, and pick CLICK 60.' },
  tempo60: { rule: { param: 'tempo', eq: 60 }, hint: 'First, tap SOURCE if its settings are closed, then drag the slider to CLICK TEMPO 60 BPM (beats per minute).' },
} as const;

export const REVERB_WALK: Walk | undefined = {
  id: 'reverb.explore',
  version: 2,
  title: 'REVERB LAB',
  intro: REVERB_SCREEN_GUIDES.explore.intro,
  // The opening card (rule 2): calm, no controls or screen parts named.
  walkIntro: {
    learn: 'How sound bouncing around a room turns into one fading sound, and how to change it.',
    next: 'You’ll set the room’s sound yourself and see each change as it happens.',
  },
  // The end card's "run this guide again" line: the big button, then the header ⓘ.
  freeTapTargets: ['guideMe', 'info'],
  // Rule 27: written out the first time each appears.
  abbreviations: {
    RT60: 'DECAY TIME',
    'PRE-DLY': 'PRE-DELAY',
    DAMP: 'DAMPING',
    dB: 'decibels',
    s: 'seconds',
    ms: 'milliseconds',
    k: '1,000 hertz',
    kHz: '1,000 hertz',
    BPM: 'beats per minute',
  },
  tour: [
    ...tourWith({
      display: {
        line: 'A click (a short sound) enters at IN, goes through the green REVERB stage and exits at OUT. After a gray click comes its wash, the reverb: many reflections (sound bounced off walls) heard as one fade.',
        introduces: ['display'],
        requires: [REVERB_NEEDS.click, REVERB_NEEDS.dry],
      },
    })
      .slice(0, 1)
      // Rule 40: only the sweep is lit; THE GAP, ENLARGED is covered until its
      // own card explains it.
      .map((c) => ({ ...c, anchor: 'reverb.wave' as const, hide: ['reverb.gap' as const] })),
    // The reference point before any change (rule 55): what 0 dB is here.
    {
      id: 'levels',
      anchor: 'reverb.wave',
      hide: ['reverb.gap'],
      title: 'THE LEVEL LINES',
      line: 'The dashed lines mark level in dB (decibels). 0 dB is the level of the click going in. −30 dB and −60 dB are quieter. The higher the wash stands on OUT, the louder the reverb is at that moment.',
      requires: [REVERB_NEEDS.click],
    },
    {
      id: 'colors',
      anchor: 'reverb.out',
      hide: ['reverb.gap'],
      title: 'THE COLORS',
      line: 'The color of the wash shows its level, as its height does: green where it is loudest, then blue as it gets quieter.',
      // On SOUND EVENT and PINK NOISE at MIX 70% or more the loudest part is yellow-green.
      requires: [REVERB_NEEDS.click],
    },
    {
      id: 'ruler',
      anchor: 'reverb.out',
      hide: ['reverb.gap'],
      title: 'THE SECONDS',
      line: 'The ruler along OUT counts the time since the click: a tick every 100 ms (milliseconds, thousandths of a second), with marks at 0.5 s and 1 s (seconds). OUT is drawn again at each click.',
      // "Marks at 0.5 s and 1 s": the sweep is 1.5 beats wide, so 1.5 s at CLICK TEMPO 60.
      requires: [REVERB_NEEDS.click, REVERB_NEEDS.tempo60],
    },
    {
      id: 'sweep',
      anchor: 'reverb.out',
      hide: ['reverb.gap'],
      title: 'THE MOVING LINE',
      line: 'The upright line that moves across OUT is the present moment. To its left is the wash of the newest click. To its right, dimmer, is the wash of the click before, still fading.',
      requires: [REVERB_NEEDS.click],
    },
    {
      id: 'gap',
      // It names THE GAP, ENLARGED, so the lower panel is shown from here on.
      anchor: ['reverb.out', 'reverb.gap'],
      title: 'GAP',
      line: 'The white bracket labeled GAP marks the wait between a click and the start of its wash: during the GAP, no reverb is heard yet. The GAP is a short time, so THE GAP, ENLARGED draws it larger.',
      requires: [REVERB_NEEDS.click],
    },
    {
      id: 'enlarged',
      anchor: 'reverb.gap',
      title: 'THE GAP, ENLARGED',
      line: 'THE GAP, ENLARGED draws the first 200 ms after a click, stretched wide. Its ticks are 10 ms apart, with marks at 50, 100 and 150 ms. The wash jumps up where the white bracket ends: the reverb starts.',
      requires: [REVERB_NEEDS.click],
    },
    {
      id: 'counts',
      anchor: ['reverb.counts', 'reverb.gap'],
      title: 'THE THREE NUMBERS',
      line: 'PRE-DLY (PRE-DELAY), the amber bar, is a wait you set. REFLECTION, the gray bar, is the 31 ms the first reflection takes to come back. GAP is the two added together: at PRE-DLY 20 ms, 20 + 31 = 51 ms.',
      requires: [REVERB_NEEDS.click, REVERB_NEEDS.pre20],
    },
    // A new fact gets its own card (rule 64): the four first arrivals, drawn
    // one by one in THE GAP, ENLARGED (fxAnim revColFine, the engine's four
    // lines: 31.2, 39.4, 49.6 and 59.0 ms).
    {
      id: 'first',
      anchor: 'reverb.gap',
      title: 'THE FIRST REFLECTIONS',
      line: 'The wash begins with four separate reflections, drawn as four narrow blocks. After them, the reflections come so close together that they are drawn, and heard, as one sound.',
      requires: [REVERB_NEEDS.click],
    },
    ...tourWith({
      readouts: {
        line: 'The readouts show your settings: DECAY TIME (RT60), PRE-DLY and MIX. Long-press one for its lesson.',
        introduces: ['bezel:decaytimert60', 'bezel:predly', 'bezel:mix'],
        // About the readouts, true whatever the settings: assumes nothing.
        requires: [],
      },
    }).slice(1),
    // ONE card for RT60 (rule 16): the key and its own slider are one control,
    // already on the slider when the page opens.
    {
      id: 'rt60',
      anchor: ['lane:rt60', 'key:rt60', 'bezel:decaytimert60', 'reverb.out'],
      title: 'RT60',
      line: 'RT60 is the time the wash takes to get 60 dB quieter. Drag the slider, or tap − or +, to set 0.40 to 6.0 s. A shorter time makes the wash on OUT fall more steeply: the reverb dies away sooner.',
      introduces: ['lane:rt60', 'key:rt60'],
      tapTargets: ['lane:rt60'],
      requires: [REVERB_NEEDS.click],
    },
    controlCard(
      'predly',
      'key:predly',
      'PRE-DLY',
      'Tap PRE-DLY. A row of settings opens. Pick 0 ms, 20 ms or 60 ms. PRE-DLY adds a wait before the reverb is heard. In THE GAP, ENLARGED, the amber bar gets longer or shorter and GAP shows the new total.',
      ['bezel:predly', 'reverb.gap'],
      ['key:predly'],
      [REVERB_NEEDS.click],
    ),
    controlCard(
      'damp',
      'key:damp',
      'DAMP',
      'Tap DAMP (DAMPING). A row of settings opens. Pick DARK 2k, NATURAL 5.5k or BRIGHT 12k (k = 1,000 hertz). DARK makes high sounds, like this click, fade fastest, so the reverb dies away soonest.',
      ['reverb.out'],
      ['key:damp'],
      [REVERB_NEEDS.click],
    ),
    controlCard(
      'mix',
      'key:mix',
      'MIX',
      'Tap MIX. A row of settings opens. Pick 35%, 70% or 100% WET (reverb only). More MIX turns the reverb up and the original sound down: the wash on OUT is taller and the gray click is shorter.',
      ['bezel:mix', 'reverb.out'],
      ['key:mix'],
      [REVERB_NEEDS.click],
    ),
    controlCard(
      'src',
      'key:src',
      'SOURCE',
      'Tap SOURCE. A row of settings opens. Pick the sound going in: CLICK 60, SOUND EVENT 1 kHz (1,000 hertz) or PINK NOISE (a steady hiss). With CLICK, the slider sets how many clicks play each minute.',
      ['reverb.in'],
      ['key:src'],
      [],
    ),
    // A new fact gets its own card (rule 64): what the other two sources do to
    // the lower panel. True whatever the source is now, so it assumes nothing.
    {
      id: 'others',
      anchor: ['reverb.in', 'reverb.gap'],
      title: 'THE OTHER SOURCES',
      line: 'THE GAP, ENLARGED is drawn for clicks only. With SOUND EVENT 1 kHz or PINK NOISE, THE GAP, ENLARGED reads PICK THE CLICK SOURCE TO SEE IT.',
      requires: [],
    },
    controlCard(
      'play',
      'play',
      'PLAY',
      'Tap the play button at the top to hear the reverb; tap it again to stop. The display is a model: it is worked out from the settings, not measured, so it moves with the sound on or off.',
      ['reverb.in', 'reverb.out'],
      ['play'],
      [],
    ),
  ],
  // One wiring entry per guided step, in content.ts order. No step needs
  // sound: each NOTICE reads the display (the MODEL), playing or stopped.
  steps: stepsWith('reverb', [
    // 1 · "Tap SOURCE if its settings are closed, and pick CLICK 60. Then tap
    // the play button at the top to play it." The gray dry click on OUT needs
    // MIX under 100% WET: a keep.
    {
      id: 'reverb.play',
      doneLine: 'You picked CLICK 60 and pressed play.',
      done: { all: [KEEP.dry.rule, { state: 'source', eq: 'click' }, { state: 'playing' }] },
      keep: [KEEP.dry],
      requires: [],
      tapTargets: ['key:mix', 'chip:mix', 'key:src', 'chip:src', 'play'],
      anchor: ['key:src', 'play', 'reverb.in'],
      noticeAnchor: 'reverb.out',
    },
    // 2 · "Drag the RT60 slider down to 0.40 s, then up to 6.0 s." The ends a
    // hair inside ±4 % (0.41 and 5.8): the slider snaps to two figures; − / +
    // step 0.43 → 0.40 and 5.2 → 6.0. One end, then the other.
    {
      id: 'reverb.range',
      doneLine: 'You slid RT60 from 0.40 s to 6.0 s.',
      done: {
        all: [
          KEEP.notDark.rule,
          KEEP.mix35.rule,
          KEEP.click.rule,
          KEEP.tempo60.rule,
          { seq: [{ param: 'rt60', max: 0.41, show: 0.4 }, { param: 'rt60', min: 5.8, show: 6 }] },
        ],
      },
      keep: [KEEP.notDark, KEEP.mix35, KEEP.click, KEEP.tempo60],
      requires: [],
      tapTargets: ['key:damp', 'chip:damp', 'key:mix', 'chip:mix', 'key:src', 'chip:src', 'lane:src', 'lane:rt60'],
      anchor: ['lane:rt60', 'bezel:decaytimert60', 'reverb.out'],
      noticeAnchor: 'reverb.out',
    },
    // 3 · "Drag the RT60 slider to 1.0 s." ±4 %: 0.96 … 1.04 s (− / + land on
    // 0.99 and 1.0). The −30 dB line at 0.14 s, the −60 dB line at 0.60 …
    // 0.64 s, on CLICK TEMPO 60, NATURAL or BRIGHT, MIX 35%.
    {
      id: 'reverb.clock',
      doneLine: 'You set RT60 near 1.0 s. The wash falls 60 dB in 1 s.',
      done: { all: [KEEP.preLow.rule, KEEP.notDark.rule, KEEP.mix35.rule, KEEP.click.rule, KEEP.tempo60.rule, { param: 'rt60', near: 1.0 }] },
      keep: [KEEP.preLow, KEEP.notDark, KEEP.mix35, KEEP.click, KEEP.tempo60],
      requires: [],
      tapTargets: ['key:predly', 'chip:predly', 'key:damp', 'chip:damp', 'key:mix', 'chip:mix', 'key:src', 'chip:src', 'lane:src', 'lane:rt60'],
      anchor: ['lane:rt60', 'bezel:decaytimert60', 'reverb.out'],
      noticeAnchor: 'reverb.out',
    },
    // 4 · "Tap PRE-DLY if its settings are closed. Pick 60 ms, then 0 ms."
    // GAP reads 91 ms, then 31 ms: on CLICK only.
    {
      id: 'reverb.predelay',
      doneLine: 'You set PRE-DLY to 60 ms, then 0 ms.',
      done: { all: [KEEP.click.rule, { seq: [{ param: 'predly', eq: 60 }, { param: 'predly', eq: 0 }] }] },
      keep: [KEEP.click],
      requires: [],
      tapTargets: ['key:src', 'chip:src', 'key:predly', 'chip:predly'],
      anchor: ['key:predly', 'bezel:predly', 'reverb.gap'],
      noticeAnchor: ['reverb.counts', 'reverb.gap'],
    },
    // 5 · "Drag the RT60 slider to about 1.5 s. Tap DAMP if its settings are
    // closed. Pick BRIGHT 12k and see where the wash meets the −60 dB line.
    // Then pick DARK 2k." "About": 1.4 … 1.6 s (± 0.1 s); − / + land on 1.5.
    // BRIGHT: 0.82 … 0.95 s on the drawn edge ("a tick or two before the 1 s mark");
    // DARK: 0.61 … 0.65 s, at MIX 35% with PRE-DLY 0 or 20 ms.
    // Two real picks (the page opens on NATURAL): a pick that is already set changes nothing.
    {
      id: 'reverb.damping',
      doneLine: 'You set RT60 near 1.5 s and DAMP to DARK 2k.',
      done: {
        all: [
          KEEP.preLow.rule,
          KEEP.mix35.rule,
          KEEP.click.rule,
          KEEP.tempo60.rule,
          { param: 'rt60', near: 1.5, tol: 0.1 },
          { seq: [{ param: 'damp', eq: 12000 }, { param: 'damp', eq: 2000 }] },
        ],
      },
      keep: [KEEP.preLow, KEEP.mix35, KEEP.click, KEEP.tempo60],
      requires: [],
      tapTargets: ['key:predly', 'chip:predly', 'key:mix', 'chip:mix', 'key:src', 'chip:src', 'lane:src', 'lane:rt60', 'key:damp', 'chip:damp'],
      anchor: ['lane:rt60', 'bezel:decaytimert60', 'key:damp', 'reverb.out'],
      // The NOTICE compares OUT with the RT60 slider (still about 1.5 s): the
      // slider is never under the card; the readout strip is given up first
      // under a rolled-in NOTICE (seen on screen 2026-12-04, as in version 1).
      noticeAnchor: ['reverb.out', 'lane:rt60'],
    },
    // 6 · "Tap MIX if its settings are closed. Pick 70%, then 100% WET." The
    // gray click on OUT: CLICK only.
    {
      id: 'reverb.mix',
      doneLine: 'You set MIX to 70%, then to 100% WET.',
      done: { all: [KEEP.click.rule, { seq: [{ param: 'mix', eq: 0.7 }, { param: 'mix', eq: 1 }] }] },
      keep: [KEEP.click],
      requires: [],
      tapTargets: ['key:src', 'chip:src', 'key:mix', 'chip:mix'],
      anchor: ['key:mix', 'bezel:mix', 'reverb.out'],
      noticeAnchor: ['bezel:mix', 'reverb.out'],
    },
  ]),
  freePlay: 'You’ve tried every control. Play freely.',
  endNext: 'Next: the CHECK tab has four questions on what you learned.',
  paramControls: { source: 'src', playing: 'play', tempo: 'src' },
  // The CLICK's tempo is set on SOURCE's slider, never by a chip: with the row
  // open and only the tempo off, the slider pulses, not the CLICK 60 chip.
  laneParams: ['tempo'],
  labels: { rt60: 'RT60', predly: 'PRE-DLY', damp: 'DAMP', mix: 'MIX', src: 'SOURCE' },
  introduces: ['display', 'bezel:decaytimert60', 'bezel:predly', 'bezel:mix', 'lane:rt60', 'key:rt60', 'key:predly', 'key:damp', 'key:mix', 'key:src', 'play'],
};
