/**
 * Every walk follows docs/walkthrough/CALLOUT_RULEBOOK.md
 *
 * LIMITER · EXPLORE walkthrough, rebuilt 2026-12-04 to the standard the owner
 * signed off for the Compression lab that day, as the Gate lab was (builder
 * guide START HERE rows 2 to 9: the truth sheet, the numbers table, the
 * display finished BEFORE the words, then the words; rulebook 43 to 71). The
 * Try steps are the lab's own GUIDED STEPS (content.ts limiter.steps), word
 * for word; this file adds only their wiring. Pure data (no React):
 * test/walkthroughLimiter_20261129.test.ts imports it.
 *
 * THE PAGE (fxLabConfigs.tsx limiterConfig, FxLabScreen fxWalkName):
 *   dock, in order: CEILING (the teaching slider, on the lane when the page
 *   opens: −45 … −15 dB, whole dB; − / + = 1 dB; opens at −25) · RLS
 *   (RELEASE: 30 ms / 120 ms / 500 ms; opens at 30) · SOURCE (SOUND EVENT
 *   1 kHz / CLICK 120 / SINE 440 Hz / PINK NOISE; opens on the SOUND EVENT;
 *   with CLICK picked the lane sets the click's tempo, 60 to 240 BPM). Walk
 *   names ceiling · rls · src; source 'burst' = the SOUND EVENT, 'click',
 *   'sine', 'pink'. Readouts: `bezel:ceil`, `bezel:rls`, `bezel:gr` (measured
 *   while it plays; the MODEL while stopped).
 *
 * THE TRUTH SHEET (rule 59; the full sheet is in the report
 * Downloads/2026-12-04_LIMITER_GUIDE_EVERY_LINE_GRADED; the model is
 * limiterEventGr.ts; test/walkthroughLimiter re-runs every number):
 *   A limiter turns DOWN what is OVER CEILING, down to CEILING, and lets what
 *   is UNDER it through untouched. At rest GR is 0 dB. When the sound goes
 *   over CEILING the limiter turns it down at once (ATTACK fixed, 0.1 ms);
 *   GR = how far the sound is over CEILING. When the sound gets quieter the
 *   limiter lets go at RLS: its level sensor falls toward the sound's level,
 *   63% of the way after one RLS time, so GR can be left over on sound that
 *   is itself under CEILING.
 *   THE LAB'S MODEL IS THE ENGINE'S OWN LAW (Effects.hpp DynamicsEffect
 *   LimiterMode: the sensor falls in level, not in dB), so no native change
 *   is queued for this lab; the test holds the model to a sample-by-sample
 *   run of the engine within 0.6 dB.
 *
 * THE SOUND EVENT (1 kHz, 0.8 s, one every 3 s): a loud start (−20 dBFS peak,
 * 25 ms), a held part (−32 dBFS to 500 ms), then a fade (to −46 dBFS at
 * 785 ms). The loud start is the peak a limiter is there to turn down.
 *
 * THE NUMBERS TABLE (rule 45: every value looks different; on the SOUND
 * EVENT unless said):
 *   CEILING −15 … −20  over the whole note: nothing turned down, GR PEAK 0.0
 *           −21 … −31  between the loud start and the held part: only the
 *                      loud start is turned down; GR PEAK = −20 − CEILING
 *                      (5.0 at −25, 10.0 at −30)
 *           −33 … −45  the held part is over it too: at −45 the whole note
 *                      comes out at −45 dBFS (the loud start 25 dB down, the
 *                      held part 13 dB down), GR PEAK 25.0
 *   RLS at CEILING −25: GR back under 0.5 dB 49 / 108 / 357 ms after the
 *           event starts at 30 / 120 / 500 ms.
 *   RLS at CEILING −30: 76 / 217 / 714 ms. At 500 ms the held part is still
 *           9.0 dB down at 100 ms, 6.2 at 300 ms, 3.8 at 495 ms: it comes out
 *           visibly smaller than on IN. At 30 ms it is untouched from 76 ms.
 *   CLICK (5 ms) at CEILING −45: GR PEAK 24.4 at every tempo. RLS 30 ms: GR
 *           back at 0.0 between clicks at 60, 120 and 240 BPM. RLS 500 ms:
 *           never back to 0 dB (lowest 7.1 dB at 60 BPM, 15.8 at 120, 20.1 at
 *           240), so each click after the first comes out 3 dB quieter at
 *           120 BPM (−43.0 dBFS, not −40.0).
 *           NO LOOKAHEAD: the click's first moment gets out before the 0.1 ms
 *           sensor has caught it: at RLS 30 ms each click comes out at
 *           −40.0 dBFS, 5 dB over a −45 dB CEILING. The display draws it so,
 *           and step 6 says why.
 *   SINE 440 Hz (steady, −20 dBFS): GR = −20 − CEILING and never moves, so
 *           RLS shows nothing on it: no step uses it.
 *   PINK NOISE: GR PEAK = −20 − CEILING (the drawing's noise peaks at −20).
 *
 * WHAT THE STEPS NEED. Every NOTICE reads the DRAWING and GR PEAK, which come
 * from the settings alone (the MODEL): steps 2 to 6 complete with the sound
 * off, on the web, and with Show me (rule 65). Step 1's DO presses play, so
 * its done rule has ▶; on the web ▶ is blocked and the card shows NEXT.
 *
 * THE DISPLAY'S PARTS are spots the drawing registers by name (fxAnim
 * LimitFlow `limit.wave` · `limit.in` · `limit.out` · `limit.gr`; FxLabScreen
 * `limit.ladder`), never shares of the glass (rule 41).
 */
import { LIMITER_SCREEN_GUIDES } from '../limiterScreenGuides';
import { controlCard, tourWith } from '../../../features/lab/walkthrough/defaultTour';
import type { Requirement, Walk } from '../../../features/lab/walkthrough/types';
import { stepsWith } from './stepsWith';

/**
 * What the words assume is on screen (walkthrough/requires.ts). While one is
 * not met, a NOTICE gives way to its restore line, and a step asks for it
 * first. A restore line can show at any time, so it writes out every short
 * form it uses.
 */
const NEEDS = {
  /** Steps 1 to 4 read the SOUND EVENT: its loud start and its held part. */
  event: {
    rule: { state: 'source', eq: 'burst' },
    restore: 'To see the loud start and the held part, tap SOURCE and pick SOUND EVENT 1 kHz (kilohertz).',
    tap: ['key:src', 'chip:src'],
  },
  /** Step 6 reads single clicks on OUT. */
  click: {
    rule: { state: 'source', eq: 'click' },
    restore: 'To see single clicks, tap SOURCE and pick CLICK 120.',
    tap: ['key:src', 'chip:src'],
  },
} satisfies Record<string, Requirement>;

/** The Tour's display lines describe the SOUND EVENT (a CLICK has no held
 *  part; the SINE and the PINK NOISE have no loud start). */
const EVENT_ON_GLASS: Requirement = {
  rule: { state: 'source', eq: 'burst' },
  restore: 'These words are about the SOUND EVENT. Tap SOURCE and pick SOUND EVENT 1 kHz (kilohertz).',
  tap: ['key:src', 'chip:src'],
};
/** "The loud start is over the line, the held part is under it" holds from
 *  −21 to −31 dB; the page opens at −25. */
const CEILING_BETWEEN: Requirement = {
  rule: { param: 'ceiling', min: -31, max: -21, show: -25 },
  restore: 'These words are about a CEILING under the loud start and over the held part. Drag the CEILING slider to −25 dB (decibels).',
  tap: ['lane:ceiling'],
};
/** "The held part comes out as tall as on IN" holds at RLS 30 ms. */
const RLS_FAST: Requirement = {
  rule: { param: 'rls', eq: 30 },
  restore: 'These words are about a fast RLS (RELEASE). Tap RLS and pick 30 ms (milliseconds).',
  tap: ['key:rls', 'chip:rls'],
};

/** The values a step's NOTICE counts on, asked for only while one is off (a
 *  `keep`), in dock order. */
const KEEP = {
  ceil25: { rule: { param: 'ceiling', near: -25, tol: 0.5 }, hint: 'First, drag the CEILING slider to −25 dB.' },
  ceil45: { rule: { param: 'ceiling', near: -45, tol: 0.5 }, hint: 'First, tap CEILING and drag its slider to −45 dB.' },
  rls30: { rule: { param: 'rls', eq: 30 }, hint: 'First, tap RLS and pick 30 ms.' },
} as const;

export const LIMITER_WALK: Walk | undefined = {
  id: 'limiter.explore',
  version: 2,
  title: 'LIMITER LAB',
  intro: LIMITER_SCREEN_GUIDES.explore.intro,
  // The opening card (rulebook 2): calm, no controls named.
  walkIntro: {
    learn: 'How a limiter keeps the loudest moments under a set level and leaves the rest alone.',
    next: 'You’ll set the limit yourself and see each change as it happens.',
  },
  // The end card's "run this guide again" line: the big button, then the header ⓘ.
  freeTapTargets: ['guideMe', 'info'],
  // Rule 27: written out the first time each appears.
  abbreviations: {
    CEIL: 'CEILING',
    RLS: 'RELEASE',
    GR: 'GAIN REDUCTION',
    dB: 'decibels',
    dBFS: 'decibels relative to full scale',
    ms: 'milliseconds',
    kHz: 'kilohertz',
    Hz: 'hertz',
  },
  tour: [
    ...tourWith({
      display: {
        line: 'On the display, each sound event (one note) goes IN, through LIMIT, and OUT. The dashed line is the CEILING. Sound over the line is turned down to it. Sound under the line gets through untouched.',
        introduces: ['display'],
        requires: [EVENT_ON_GLASS],
      },
    })
      .slice(0, 1)
      // Rule 40: only the wave box is lit; the GR graph is covered until its
      // own card explains it.
      .map((c) => ({ ...c, anchor: 'limit.wave' as const, hide: ['limit.gr' as const] })),
    // The sound event's parts, lit on IN, where it is still as it was made.
    {
      id: 'event',
      anchor: 'limit.in',
      hide: ['limit.gr'],
      title: 'THE SOUND EVENT',
      line: 'Each sound event is one note. It has a short loud start, shown tall, then a quieter held part, shown smaller, then a fade. The loud start is a peak: a short moment that is louder than the rest.',
      requires: [EVENT_ON_GLASS],
    },
    // OVER and UNDER the line, on the picture the page opens with (rule 55:
    // the reference point before the change).
    {
      id: 'over',
      anchor: 'limit.wave',
      hide: ['limit.gr'],
      title: 'OVER AND UNDER',
      line: 'The loud start is over the dashed CEILING line, so the limiter turns it down: on OUT it reaches only to the line. The held part is under the line, so it is heard untouched, as tall as on IN.',
      requires: [EVENT_ON_GLASS, CEILING_BETWEEN, RLS_FAST],
    },
    {
      id: 'gr',
      anchor: ['limit.gr', 'limit.ladder'],
      title: 'THE GR GRAPH',
      line: 'The GR (GAIN REDUCTION) graph and the GR meter show how much the limiter turns the sound down. At 0 dB (decibels) nothing is turned down. The deeper they dip, the more is turned down.',
      requires: [],
    },
    {
      id: 'rest',
      anchor: ['limit.gr', 'limit.ladder', 'limit.out'],
      title: 'AT 0 dB UNTIL A PEAK COMES',
      line: 'Between sound events no sound is over the dashed CEILING line, so nothing is turned down: the GR graph and the GR meter stay at 0 dB. When the loud start is turned down, both dip, then climb back.',
      requires: [EVENT_ON_GLASS, CEILING_BETWEEN],
    },
    // A new fact gets its own card (rule 64). It also says why the readout
    // prints 5.0 while the graph's scale says −5: the same thing, written two ways.
    {
      id: 'peak',
      anchor: 'limit.gr',
      title: 'GR PEAK',
      line: 'GR PEAK shows the most a sound event is turned down. It reads 5.0 dB when the GR graph dips to −5 dB: the sound is turned down by 5 dB.',
      requires: [],
    },
    ...tourWith({
      readouts: {
        line: 'The readouts show CEIL (CEILING), RLS (RELEASE) and GR: the level the limiter holds sound down to, how fast it lets go, and how much it is turning the sound down now. Long-press one for its lesson.',
        introduces: ['bezel:ceil', 'bezel:rls', 'bezel:gr'],
        // About the readouts, true whatever the settings: assumes nothing.
        requires: [],
      },
    }).slice(1),
    // ONE card for CEILING: the key and its own slider are one control, already
    // on the slider when the page opens.
    {
      id: 'ceiling',
      anchor: ['lane:ceiling', 'key:ceiling', 'bezel:ceil', 'limit.wave', 'limit.gr'],
      title: 'CEILING',
      line: 'CEILING is the level the limiter holds the sound down to. Drag the slider: it goes from −45 to −15 dB. A lower CEILING turns more of the note down. A CEILING over the whole note turns nothing down.',
      introduces: ['lane:ceiling', 'key:ceiling'],
      tapTargets: ['lane:ceiling'],
      requires: [EVENT_ON_GLASS],
      // Rule 57: the RLS card's "climbs back" shows on a loud start that is
      // over the line with a held part under it.
      nextRequires: [{ rule: { param: 'ceiling', near: -25, tol: 0.5 }, restore: 'Before NEXT, drag the CEILING slider back to −25 dB, so only the loud start is over the dashed CEILING line.', tap: ['lane:ceiling'] }],
    },
    controlCard(
      'rls',
      'key:rls',
      'RLS (RELEASE)',
      'RLS sets how fast the limiter stops turning the sound down after a peak. Tap RLS. A row of settings opens. Pick 30 ms, 120 ms or 500 ms (milliseconds). At RLS 500 ms the GR graph climbs back slowly.',
      ['bezel:rls', 'limit.gr', 'limit.out'],
      ['key:rls'],
      [EVENT_ON_GLASS],
    ),
    controlCard(
      'src',
      'key:src',
      'SOURCE',
      'Tap SOURCE. A row of settings opens. Pick the sound sent IN: SOUND EVENT 1 kHz (kilohertz), CLICK 120, SINE 440 Hz (hertz) or PINK NOISE. Each peaks near −20 dBFS (decibels relative to full scale).',
      ['limit.in', 'limit.gr'],
      ['key:src'],
      [],
    ),
    controlCard(
      'play',
      'play',
      'PLAY',
      'Tap the play button at the top to hear the limiter; tap it again to stop. While the sound plays, the GR readout and GR meter measure it. When it stops, they show MODEL: worked out from the settings.',
      ['bezel:gr', 'limit.ladder', 'limit.in', 'limit.out'],
      ['play'],
      [],
    ),
  ],
  steps: stepsWith('limiter', [
    // 1 · "Tap the play button at the top to play the sound event." (As Gate,
    // 2026-12-05: it began "Tap SOURCE and pick SOUND EVENT 1 kHz", which
    // changed nothing on a fresh lab, where it is already picked. A SOURCE left
    // elsewhere is asked for first by NEEDS.event.) The two opening values
    // (the tour may have moved them) are keeps: asked for only while one is
    // off, and part of the done rule. The NOTICE reads the drawing and GR PEAK
    // (the MODEL), so after NEXT on the web it still shows.
    {
      id: 'limiter.play',
      doneLine: 'You played the sound event.',
      // The SOURCE is not in the done rule: there it would never be asked for
      // first (requires.ts), and NEEDS.event is part of the step's rule anyway.
      done: {
        all: [KEEP.ceil25.rule, KEEP.rls30.rule, { state: 'playing' }],
      },
      keep: [KEEP.ceil25, KEEP.rls30],
      requires: [NEEDS.event],
      tapTargets: ['lane:ceiling', 'key:rls', 'chip:rls', 'play'],
      anchor: ['play', 'limit.in'],
      // The NOTICE compares OUT with IN, so the whole wave box is lit (rule 65).
      noticeAnchor: ['limit.wave', 'limit.gr'],
    },
    // 2 · "Drag the CEILING slider all the way down, to −45 dB." The slider's
    // end; only −45 lies in ±0.5. RLS 30 is a keep: at 500 ms the held part
    // would come out far under the line (GR left over from the loud start).
    {
      id: 'limiter.lower',
      doneLine: 'You lowered CEILING to −45 dB.',
      done: { all: [KEEP.rls30.rule, { param: 'ceiling', near: -45, tol: 0.5 }] },
      keep: [KEEP.rls30],
      requires: [NEEDS.event],
      tapTargets: ['key:rls', 'chip:rls', 'lane:ceiling'],
      anchor: ['lane:ceiling', 'bezel:ceil', 'limit.wave', 'limit.gr'],
      noticeAnchor: ['limit.wave', 'limit.gr'],
    },
    // 3 · "Drag the CEILING slider all the way up, to −15 dB." The slider's
    // other end. GR PEAK 0.0 holds from −20 up, at every RLS.
    {
      id: 'limiter.raise',
      doneLine: 'You raised CEILING to −15 dB.',
      done: { param: 'ceiling', near: -15, tol: 0.5 },
      requires: [NEEDS.event],
      tapTargets: ['lane:ceiling'],
      anchor: ['lane:ceiling', 'bezel:ceil', 'limit.wave', 'limit.gr'],
      // Its NOTICE says 'as tall as on IN': IN and OUT are both lit.
      noticeAnchor: ['limit.wave', 'limit.gr'],
    },
    // 4 · "Drag the CEILING slider to −30 dB. Tap RLS and pick 500 ms. Watch
    // one sound event go through. Then pick 30 ms." At −30 the loud start is
    // 10 dB over: at 500 ms the held part is still 9.0 dB down at 100 ms and
    // 3.8 dB down when it ends. It finishes on 30 ms, where step 5 starts.
    {
      id: 'limiter.release',
      doneLine: 'You picked RLS 500 ms, then 30 ms.',
      done: {
        all: [{ param: 'ceiling', near: -30, tol: 0.5 }, { seq: [{ param: 'rls', eq: 500 }, { param: 'rls', eq: 30 }] }],
      },
      requires: [NEEDS.event],
      tapTargets: ['lane:ceiling', 'key:rls', 'chip:rls'],
      anchor: ['lane:ceiling', 'bezel:ceil', 'key:rls', 'bezel:rls', 'limit.gr', 'limit.out'],
      // Its NOTICE says 'than on IN': IN and OUT are both lit.
      noticeAnchor: ['limit.gr', 'limit.wave'],
    },
    // 5 · "Drag the CEILING slider all the way down, to −45 dB. Tap SOURCE and
    // pick CLICK 120. Tap RLS and watch the GR graph at 30 ms. Then pick 500 ms."
    // It names 30 ms without asking for a pick: RLS already stands there, and
    // an action that changes nothing is not asked for (owner 2026-12-04).
    // "Tap RLS" comes BEFORE "watch": the open SOURCE row of settings puts the
    // guide card over the GR graph at phone size; the RLS row is short and
    // leaves the graph in view (walked at 375 x 812, 2026-12-04).
    // CEILING first: with CLICK picked the lane sets the click's tempo. Step 4
    // leaves RLS at 30 ms, the first half of the `seq`: it counts where RLS
    // already stands once CLICK and −45 hold, so the clicks at 30 ms have been
    // on screen before 500 ms completes the step. At −45, RLS 500 never gets
    // back to 0 dB at any tempo the lane reaches (at −35 and 60 BPM it does).
    // The source is in the DO and the done rule: `requires` is empty. The done
    // rule lists its parts in the DO's order (Show me follows that order).
    {
      id: 'limiter.clicks',
      doneLine: 'You compared RLS 30 ms and 500 ms on CLICK 120.',
      done: {
        all: [
          { param: 'ceiling', near: -45, tol: 0.5 },
          { state: 'source', eq: 'click' },
          { seq: [{ param: 'rls', eq: 30 }, { param: 'rls', eq: 500 }] },
        ],
      },
      requires: [],
      tapTargets: ['lane:ceiling', 'key:src', 'chip:src', 'key:rls', 'chip:rls'],
      anchor: ['lane:ceiling', 'bezel:ceil', 'key:src', 'key:rls', 'bezel:rls', 'limit.in', 'limit.gr'],
      noticeAnchor: ['limit.gr', 'limit.out'],
    },
    // 6 · "Tap RLS and pick 30 ms. Then compare each click on OUT with the
    // dashed CEILING line." Step 5 leaves RLS at 500 ms, so 30 ms is a change
    // the screen shows (each click comes out taller: −40.0 dBFS, not −43.0).
    // The click over the line has been on screen since step 5; this step says
    // why (no lookahead). CEILING −45 is a keep: the 5 dB over is quoted there.
    {
      id: 'limiter.lookahead',
      doneLine: 'You picked RLS 30 ms and compared the clicks with CEILING.',
      // The source is not in the done rule: NEEDS.click asks for it (a source
      // in the done rule would read as this DO's own task and never be asked).
      done: { all: [KEEP.ceil45.rule, { param: 'rls', eq: 30 }] },
      keep: [KEEP.ceil45],
      requires: [NEEDS.click],
      tapTargets: ['key:ceiling', 'lane:ceiling', 'key:rls', 'chip:rls'],
      anchor: ['key:rls', 'bezel:rls', 'limit.out'],
      // "The limiter turns each click down" is the GR graph: lit with OUT, so the end card keeps clear of it
      // (Pixel walk 2026-12-15, L-D: ALL TASKS DONE covered the GR graph).
      noticeAnchor: ['limit.out', 'limit.gr'],
    },
  ]),
  freePlay: 'You’ve tried every control. Play freely.',
  // Owner 2026-12-04 (Compression): the guide must not end by dropping the
  // learner on the starting screen; say where to go now, by an on-screen name.
  endNext: 'Next: the CHECK tab has four questions on what you learned.',
  paramControls: { source: 'src', playing: 'play', tempo: 'src' },
  labels: { ceiling: 'CEILING', rls: 'RLS', src: 'SOURCE' },
  introduces: ['display', 'bezel:ceil', 'bezel:rls', 'bezel:gr', 'lane:ceiling', 'key:ceiling', 'key:rls', 'key:src', 'play'],
};
