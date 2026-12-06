/**
 * Every walk follows docs/walkthrough/CALLOUT_RULEBOOK.md
 *
 * GATE · EXPLORE walkthrough, rebuilt 2026-12-04 to the standard the owner
 * signed off for the Compression lab that day (builder guide START HERE rows
 * 2 to 9: the truth sheet, the numbers table, the display finished BEFORE the
 * words, then the words; rulebook 43 to 70). The Try steps are the lab's own
 * GUIDED STEPS (content.ts gate.steps), word for word; this file adds only
 * their wiring. Pure data (no React): test/walkthroughGate_20261129.test.ts
 * imports it.
 *
 * THE PAGE (fxLabConfigs.tsx gateConfig, FxLabScreen fxWalkName):
 *   dock, in order: THRESH (THRESHOLD, the teaching slider, on the lane when
 *   the page opens: −50 … −20 dB, whole dB; − / + = 1 dB; opens at −35) ·
 *   RANGE (−20 dB GENTLE / −40 dB / −70 dB SILENCE; opens at −40) · HOLD
 *   (0 / 100 / 300 ms; opens at 0) · RLS (RELEASE: 20 ms FAST / 100 ms /
 *   500 ms; opens at 100) · SOURCE (SOUND EVENT 1 kHz / CLICK 90 / PINK NOISE;
 *   with CLICK picked the lane sets the click's tempo). Walk names thresh ·
 *   range · hold · rls · src; source 'burst' = the SOUND EVENT, 'click',
 *   'pink'. Readouts: `bezel:thresh`, `bezel:range`, `bezel:gr` (measured
 *   while it plays; the MODEL while stopped).
 *
 * THE TRUTH SHEET (rule 59; the full sheet, checked by an independent audio
 * engineer, is in the report Downloads/2026-12-04_GATE_GUIDE_EVERY_LINE_GRADED;
 * the model is gateEventGr.ts; test/walkthroughGate re-runs every number):
 *   A gate turns DOWN what is UNDER THRESH and lets what is OVER it through.
 *   At rest the gate is CLOSED (GR = the RANGE amount). When the sound goes
 *   over THRESH it OPENS at ATTACK (fixed, 1 ms: open in about 4 ms); it stays
 *   open while the sound is over THRESH, and for HOLD after it falls under;
 *   then it CLOSES toward RANGE at RLS (63% of the way after one RLS time).
 *
 * THE SOUND EVENT (1 kHz, 1.3 s, one every 3 s): a loud start (−20 dBFS peak,
 * 25 ms), a held part (−28 dBFS to 400 ms), a fade (150 ms), then a QUIET PART
 * (−45 dBFS, 550 to 1300 ms) that stands for the hum or room noise after a
 * note: something under THRESH for the gate to turn down.
 *
 * THE NUMBERS TABLE (rule 45: every value looks different; all on the SOUND
 * EVENT, the other controls at their opening values):
 *   THRESH  −50 … −46  too low: gate open for the whole event, quiet part
 *                      through at −45 dBFS, GR PEAK 0.0
 *           −45 … −29  right: note through, gate starts to close in the fade
 *                      (542 ms at −44, 462 at −35, 409 at −29), quiet part
 *                      out at −85 dBFS, GR PEAK 40.0
 *           −28 … −21  too high: only the loud start opens it (close starts
 *                      at 39 ms at −27): held part 32 dB down by 200 ms
 *           −20        never opens: everything down 40 dB
 *   RANGE   −20 / −40 / −70 → quiet part out at −65 / −85 / −115 dBFS, GR
 *           PEAK 20.0 / 40.0 / 70.0 (shown on OUT at 28% / 6% / nothing of
 *           the box's half-height; the note the same every time)
 *   HOLD    0 / 100 / 300 ms → close starts at 462 / 562 / 762 ms (the flat
 *           0 dB stretch on the GR graph grows with it)
 *   RLS     20 / 100 / 500 ms → within 1 dB of closed 73 / 368 ms after the
 *           close starts; at 500 never while the event sounds: GR 32.5 dB when
 *           it ends, so GR PEAK reads 32.5
 *   PINK NOISE at THRESH −30 dB, RLS 20 ms, RANGE −40 (the drawing's noise,
 *           −29 … −32 dBFS, where the engine senses the phone's pink noise;
 *           gateEventGr GATE_NOISE_TOP_DB; 3 s of it): HOLD 0 → the gate
 *           closes and re-opens 87 times, as deep as 39 dB (CHATTER; at RLS
 *           500 ms only a ripple, 5.6 dB deep). At THRESH −31: 104 times. At
 *           −32 or lower it stays open; at −29, closed.
 *           HOLD 300 → never closes (the noise is never at or under −30 dB
 *           for longer than 179 ms in an hour of it). HOLD 100 → not in
 *           those 3 s, but about once every 20 s over a longer watch, so the
 *           step uses 300 ms: "the graph stays at 0 dB" must hold however
 *           long the student looks.
 *   CLICK   (5 ms, sensed about 4.6 dB under its peak): at THRESH −24 dB or
 *           higher it never opens the gate. Under that the gate is still
 *           opening as the click passes: GR PEAK (how much quieter the click
 *           comes out) reads 5.0 dB at THRESH −50, 9.5 at −35, 26.9 at −25.
 *           Nothing quiet follows a click, so no step uses it.
 *
 * WHAT THE STEPS NEED. Every NOTICE reads the DRAWING and GR PEAK, which come
 * from the settings alone (the MODEL): steps 2 to 6 complete with the sound
 * off, on the web, and with Show me (rule 65). Step 1's DO presses play, so
 * its done rule has ▶; on the web ▶ is blocked and the card shows NEXT.
 *
 * THE DISPLAY'S PARTS are spots the drawing registers by name (fxAnim GateFlow
 * `gate.wave` · `gate.in` · `gate.out` · `gate.gr`; FxLabScreen `gate.ladder`),
 * never shares of the glass (rule 41).
 *
 * NOT IN THE MODEL, SAID TO THE LEARNER WHERE IT MATTERS: with sound on a
 * phone, GR is measured from the engine, whose close starts later at a slow
 * RLS (its level sensor falls at the RLS speed). The lesson's GR entry says the
 * measured GR can read differently, most at RLS 500 ms. The native change is
 * on the build queue (must-do E5).
 */
import { GATE_SCREEN_GUIDES } from '../gateScreenGuides';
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
  /** Step 6 reads the chatter on PINK NOISE. */
  pink: {
    rule: { state: 'source', eq: 'pink' },
    restore: 'Tap SOURCE and pick PINK NOISE.',
    tap: ['key:src', 'chip:src'],
  },
  /** Steps 1 to 5 read the SOUND EVENT: its note, its quiet part, its GR PEAK. */
  event: {
    rule: { state: 'source', eq: 'burst' },
    restore: 'To see the note and the quiet part after it, tap SOURCE and pick SOUND EVENT 1 kHz (kilohertz).',
    tap: ['key:src', 'chip:src'],
  },
} satisfies Record<string, Requirement>;

/** The Tour's display lines describe the SOUND EVENT (a CLICK has no quiet
 *  part; PINK NOISE is a steady band). */
const EVENT_ON_GLASS: Requirement = {
  rule: { state: 'source', eq: 'burst' },
  restore: 'This card is about the SOUND EVENT. Tap SOURCE and pick SOUND EVENT 1 kHz (kilohertz) to see its note and its quiet part.',
  tap: ['key:src', 'chip:src'],
};

/** The opening values a step's NOTICE counts on, asked for only while one is
 *  off (a `keep`), in dock order. */
const KEEP = {
  thresh35: { rule: { param: 'thresh', near: -35, tol: 0.5 }, hint: 'First, drag the THRESH slider to −35 dB.' },
  range40: { rule: { param: 'range', eq: -40 }, hint: 'First, tap RANGE and pick −40 dB.' },
  hold0: { rule: { param: 'hold', eq: 0 }, hint: 'First, tap HOLD and pick 0 ms.' },
  rls100: { rule: { param: 'rls', eq: 100 }, hint: 'First, tap RLS and pick 100 ms.' },
} as const;

export const GATE_WALK: Walk | undefined = {
  id: 'gate.explore',
  version: 2,
  title: 'GATE LAB',
  intro: GATE_SCREEN_GUIDES.explore.intro,
  // The opening card (rulebook 2): calm, no controls named.
  walkIntro: {
    learn: 'How a gate lets the loud parts through and turns the quiet parts down.',
    next: 'You’ll set the gate yourself and see each change as it happens.',
  },
  // The end card's "run this guide again" line: the big button, then the header ⓘ.
  freeTapTargets: ['guideMe', 'info'],
  // Rule 27: written out the first time each appears.
  abbreviations: {
    THRESH: 'THRESHOLD',
    GR: 'GAIN REDUCTION',
    RLS: 'RELEASE',
    dB: 'decibels',
    ms: 'milliseconds',
    kHz: 'kilohertz',
  },
  tour: [
    ...tourWith({
      display: {
        line: 'On the display, each sound event goes in at IN, through GATE, and out at OUT. Sound over the dashed THRESH (THRESHOLD) line opens the gate and gets through. Sound under the line is turned down.',
        introduces: ['display'],
        requires: [EVENT_ON_GLASS],
      },
    })
      .slice(0, 1)
      // Rule 40: only the wave box is lit; the GR graph is covered until its
      // own card explains it.
      .map((c) => ({ ...c, anchor: 'gate.wave' as const, hide: ['gate.gr' as const] })),
    // The sound event's two parts, lit on IN, where it is still as it was made.
    {
      id: 'event',
      anchor: 'gate.in',
      hide: ['gate.gr'],
      title: 'THE SOUND EVENT',
      line: 'Each sound event has two parts. First comes a note, loud and shown tall. Its short start is loudest. Then comes a quiet part, shown smaller. It stands for the hum or room noise left after a note.',
      requires: [EVENT_ON_GLASS],
    },
    // OPEN and CLOSED, the two words the GR graph (next card) needs (rule 55:
    // the reference point before the change).
    {
      id: 'open',
      anchor: 'gate.wave',
      hide: ['gate.gr'],
      title: 'OPEN AND CLOSED',
      line: 'The note is over the line, so the gate opens: on OUT it is as loud, and as tall, as on IN. The quiet part is under the line, so the gate closes: on OUT it is lower in volume, shown smaller than on IN.',
      requires: [EVENT_ON_GLASS],
    },
    {
      id: 'gr',
      anchor: ['gate.gr', 'gate.ladder'],
      title: 'THE GR GRAPH',
      line: 'The GR (GAIN REDUCTION) graph and the GR meter show how much the gate turns the sound down. At 0 dB (decibels) the gate is open: nothing is turned down. The deeper they go, the more is turned down.',
      requires: [],
    },
    {
      id: 'rest',
      anchor: ['gate.gr', 'gate.ladder', 'gate.out'],
      title: 'CLOSED UNTIL A NOTE COMES',
      line: 'Between sound events the gate is closed, so the GR graph and the GR meter stay down: sound is turned down. A note opens the gate: they go up to 0 dB, and the note gets through. Then they go down.',
      requires: [EVENT_ON_GLASS],
    },
    // A new fact gets its own card (rule 64). It also says why the readout prints
    // 40.0 while the graph's scale says −40: the same thing, written two ways.
    {
      id: 'peak',
      anchor: 'gate.gr',
      title: 'GR PEAK',
      line: 'GR PEAK shows the most a sound event is turned down. It reads 40.0 dB when the GR graph goes down to −40 dB: the sound is turned down by 40 dB.',
      requires: [],
    },
    ...tourWith({
      readouts: {
        line: 'The readouts show THRESH, RANGE and GR: the level that opens the gate, how far the closed gate turns the sound down, and how much the sound is turned down right now. Long-press one for its lesson.',
        introduces: ['bezel:thresh', 'bezel:range', 'bezel:gr'],
        // About the readouts, true whatever the settings: assumes nothing.
        requires: [],
      },
    }).slice(1),
    // ONE card for THRESH: the key and its own slider are one control, already
    // on the slider when the page opens.
    {
      id: 'thresh',
      anchor: ['lane:thresh', 'key:thresh', 'bezel:thresh', 'gate.wave', 'gate.gr'],
      title: 'THRESH',
      line: 'THRESH is the level a sound must go over to open the gate. Drag the slider: it goes from −50 to −20 dB. If THRESH is too low, the quiet part also gets through. If it is too high, the note is cut off.',
      introduces: ['lane:thresh', 'key:thresh'],
      tapTargets: ['lane:thresh'],
      requires: [EVENT_ON_GLASS],
      // Rule 57: RANGE, HOLD and RLS show on the quiet part, which only a
      // THRESH between it and the note turns down.
      nextRequires: [{ rule: { param: 'thresh', near: -35, tol: 0.5 }, restore: 'Before NEXT, drag THRESH back to −35 dB, so the note opens the gate and the quiet part is turned down.', tap: ['lane:thresh'] }],
    },
    controlCard(
      'range',
      'key:range',
      'RANGE',
      'RANGE sets how far the closed gate turns the sound down. Tap RANGE. A row of settings opens. Pick −20 dB GENTLE, −40 dB or −70 dB SILENCE. The deeper the GR graph, the quieter the quiet part sounds.',
      ['bezel:range', 'gate.out', 'gate.gr'],
      ['key:range'],
      [EVENT_ON_GLASS],
    ),
    controlCard(
      'hold',
      'key:hold',
      'HOLD',
      'HOLD sets how long the gate stays open after the sound falls under THRESH. Tap HOLD. A row of settings opens. Pick 0, 100 or 300 ms (milliseconds). A longer HOLD keeps the GR graph at 0 dB for longer.',
      ['gate.gr', 'gate.out'],
      ['key:hold'],
      [EVENT_ON_GLASS],
    ),
    controlCard(
      'rls',
      'key:rls',
      'RLS (RELEASE)',
      'RLS (RELEASE) sets how fast the gate closes after HOLD. Tap RLS. A row of settings opens. Pick 20 ms FAST, 100 ms or 500 ms. At RLS 20 ms FAST the GR graph drops fast: the sound is cut off quickly.',
      ['gate.gr', 'gate.out'],
      ['key:rls'],
      [EVENT_ON_GLASS],
    ),
    controlCard(
      'src',
      'key:src',
      'SOURCE',
      'SOURCE sets the sound sent IN. Tap SOURCE. A row of settings opens. Pick SOUND EVENT 1 kHz (kilohertz), CLICK 90 or PINK NOISE. CLICK 90 is 90 clicks a minute. PINK NOISE is a hiss.',
      ['gate.in', 'gate.gr'],
      ['key:src'],
      [],
    ),
    controlCard(
      'play',
      'play',
      'PLAY',
      'Tap the play button at the top to hear the gate. Tap it again to stop. While it plays, the GR readout and GR meter measure the gate. When it stops, they show MODEL: worked out from the settings.',
      ['bezel:gr', 'gate.ladder', 'gate.in', 'gate.out'],
      ['play'],
      [],
    ),
  ],
  steps: stepsWith('gate', [
    // 1 · "Tap the play button at the top to play the sound event." (Four
    // checks 2026-12-05: it began "Tap SOURCE and pick SOUND EVENT 1 kHz", which
    // changed nothing on a fresh lab, where it is already picked. A SOURCE left
    // elsewhere is asked for first by NEEDS.event.) The four opening values
    // (the tour may have moved them) are keeps: asked for only while one is
    // off, and part of the done rule. The NOTICE reads the drawing and GR PEAK
    // (the MODEL), so after NEXT on the web it still shows.
    {
      id: 'gate.play',
      doneLine: 'You played the sound event.',
      // The SOURCE is not in the done rule: there it would never be asked for
      // first (requires.ts), and NEEDS.event is part of the step's rule anyway.
      done: {
        all: [
          KEEP.thresh35.rule,
          KEEP.range40.rule,
          KEEP.hold0.rule,
          KEEP.rls100.rule,
          { state: 'playing' },
        ],
      },
      keep: [KEEP.thresh35, KEEP.range40, KEEP.hold0, KEEP.rls100],
      requires: [NEEDS.event],
      tapTargets: ['lane:thresh', 'key:range', 'chip:range', 'key:hold', 'chip:hold', 'key:rls', 'chip:rls', 'play'],
      anchor: ['play', 'gate.in'],
      // The NOTICE compares OUT with IN, so the whole wave box is lit (rule 65).
      noticeAnchor: ['gate.wave', 'gate.gr'],
    },
    // 2 · "Drag the THRESH slider up to −25 dB. Watch one sound event. Then
    // drag the slider down to −50 dB." (Two lines on the hand-off card.) TOO HIGH is any of
    // −28 … −22 dB (only the loud start is over THRESH; Show me sets −25),
    // TOO LOW is −50 dB (GR PEAK 0.0 holds from −50 to −46; the DO names the
    // slider's end). HOLD 0 and RLS 100 are keeps: with HOLD 300 the held part
    // would get through for 0.3 s more; at RLS 500 it is turned down slowly.
    {
      id: 'gate.threshold',
      doneLine: 'You moved THRESH to −25 dB, then to −50 dB.',
      done: {
        all: [
          KEEP.range40.rule,
          KEEP.hold0.rule,
          KEEP.rls100.rule,
          { seq: [{ param: 'thresh', min: -28, max: -22, show: -25 }, { param: 'thresh', near: -50, tol: 0.5 }] },
        ],
      },
      keep: [KEEP.range40, KEEP.hold0, KEEP.rls100],
      requires: [NEEDS.event],
      tapTargets: ['key:range', 'chip:range', 'key:hold', 'chip:hold', 'key:rls', 'chip:rls', 'lane:thresh'],
      anchor: ['lane:thresh', 'bezel:thresh', 'gate.wave', 'gate.gr'],
      noticeAnchor: ['gate.out', 'gate.gr'],
    },
    // 3 · "Drag THRESH back to −35 dB. Tap RANGE and pick −20 dB GENTLE,
    // −70 dB SILENCE, then −40 dB." (Two lines, so the card that hands step 2
    // over shows its NOTICE whole at 375 x 812.) The DO asks for −35
    // itself (step 2 leaves THRESH at −50), so no THRESH keep. GR PEAK 20.0
    // and 70.0 need the gate to close all the way while the event sounds:
    // HOLD 0 and RLS 100 (RLS 500: 16.3 and 56.9). It ends on −40, the value
    // the next steps count on.
    {
      id: 'gate.range',
      doneLine: 'You tried RANGE at −20, −70 and −40 dB.',
      done: {
        all: [
          KEEP.thresh35.rule,
          KEEP.hold0.rule,
          KEEP.rls100.rule,
          { seq: [{ param: 'range', eq: -20 }, { param: 'range', eq: -70 }, { param: 'range', eq: -40 }] },
        ],
      },
      keep: [KEEP.hold0, KEEP.rls100],
      requires: [NEEDS.event],
      tapTargets: ['key:hold', 'chip:hold', 'key:rls', 'chip:rls', 'lane:thresh', 'key:range', 'chip:range'],
      anchor: ['lane:thresh', 'key:range', 'bezel:range', 'gate.out', 'gate.gr'],
      // Its NOTICE says 'smaller than on IN': IN and OUT are both lit (rule 65).
      noticeAnchor: ['gate.wave', 'gate.gr'],
    },
    // 4 · "Tap HOLD and pick 300 ms. Watch one sound event go through. Then
    // pick 0 ms." At 300 ms the gate starts to close 762 ms after the event
    // starts: the first 212 ms of the quiet part get through untouched. It
    // ends on 0 ms, where the RLS step and the chatter step start.
    {
      id: 'gate.hold',
      doneLine: 'You picked HOLD 300 ms, then 0 ms.',
      done: {
        all: [KEEP.thresh35.rule, KEEP.range40.rule, KEEP.rls100.rule, { seq: [{ param: 'hold', eq: 300 }, { param: 'hold', eq: 0 }] }],
      },
      keep: [KEEP.thresh35, KEEP.range40, KEEP.rls100],
      requires: [NEEDS.event],
      tapTargets: ['lane:thresh', 'key:range', 'chip:range', 'key:rls', 'chip:rls', 'key:hold', 'chip:hold'],
      anchor: ['key:hold', 'gate.gr', 'gate.out'],
      // Its NOTICE says 'as tall as on IN': IN and OUT are both lit.
      noticeAnchor: ['gate.gr', 'gate.wave'],
    },
    // 5 · "Tap RLS and pick 20 ms FAST. Watch one sound event go through.
    // Then pick 500 ms." GR PEAK 32.5 at 500 ms holds at THRESH −35, RANGE
    // −40, HOLD 0 (keeps).
    {
      id: 'gate.release',
      doneLine: 'You picked RLS 20 ms FAST, then 500 ms.',
      done: {
        all: [KEEP.thresh35.rule, KEEP.range40.rule, KEEP.hold0.rule, { seq: [{ param: 'rls', eq: 20 }, { param: 'rls', eq: 500 }] }],
      },
      keep: [KEEP.thresh35, KEEP.range40, KEEP.hold0],
      requires: [NEEDS.event],
      tapTargets: ['lane:thresh', 'key:range', 'chip:range', 'key:hold', 'chip:hold', 'key:rls', 'chip:rls'],
      anchor: ['key:rls', 'gate.gr', 'gate.out'],
      noticeAnchor: ['gate.gr', 'gate.out'],
    },
    // 6 · "Drag the THRESH slider to −30 dB. Tap RLS and pick 20 ms FAST. Watch
    // the GR graph. Then tap HOLD and pick 300 ms." PINK NOISE is asked for
    // first (NEEDS.pink). CHATTER shows at THRESH −31 or −30 dB (the drawing's
    // noise wanders from −32 to −29 dBFS, where the engine senses the phone's
    // pink noise); Show me sets −30. Four checks 2026-12-05: the DO named the
    // SOURCE too, and at 150 characters its card could not fit between the GR
    // graph and the open SOURCE row, so it sat on the GR graph it asks the
    // learner to watch; at THRESH −21 the phone's gate never opened.
    // THE ORDER (owner 2026-12-04: every action must show a change). Step 5
    // leaves RLS at 500 ms and HOLD at 0 ms. PINK NOISE: the sound on the
    // display changes. THRESH −30: the GR graph starts to ripple (up to 5.6 dB
    // at RLS 500). RLS 20 ms FAST: the ripple becomes chatter (to 39 dB).
    // HOLD 300 ms: flat at 0 dB. (Before: RLS was picked while the gate was
    // wide open, and "pick 0 ms" asked for the value HOLD already had: neither
    // showed anything.) HOLD 0 ms is still the first half of the `seq`: it
    // counts where HOLD already stands once the three rules beside it hold, so
    // chatter has been on screen before HOLD 300 ms completes the step.
    {
      id: 'gate.chatter',
      doneLine: 'You saw chatter, then stopped it with HOLD 300 ms.',
      done: {
        all: [
          { param: 'thresh', min: -31, max: -30, show: -30 },
          { param: 'rls', eq: 20 },
          { seq: [{ param: 'hold', eq: 0 }, { param: 'hold', eq: 300 }] },
        ],
      },
      requires: [NEEDS.pink],
      tapTargets: ['lane:thresh', 'key:rls', 'chip:rls', 'key:hold', 'chip:hold'],
      anchor: ['lane:thresh', 'key:rls', 'key:hold', 'gate.out', 'gate.gr'],
      noticeAnchor: ['gate.out', 'gate.gr'],
    },
  ]),
  freePlay: 'You’ve tried every control. Play freely.',
  // Owner 2026-12-04 (Compression): the guide must not end by dropping the
  // learner on the starting screen; say where to go now, by an on-screen name.
  endNext: 'Next: the CHECK tab has four questions on what you learned.',
  paramControls: { source: 'src', playing: 'play', tempo: 'src' },
  labels: { thresh: 'THRESH', range: 'RANGE', hold: 'HOLD', rls: 'RLS', src: 'SOURCE' },
  introduces: ['display', 'bezel:thresh', 'bezel:range', 'bezel:gr', 'lane:thresh', 'key:thresh', 'key:range', 'key:hold', 'key:rls', 'key:src', 'play'],
};
