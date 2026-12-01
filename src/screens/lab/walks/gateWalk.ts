/**
 * Every walk follows docs/walkthrough/CALLOUT_RULEBOOK.md
 *
 * GATE · EXPLORE walkthrough (wave 1 batch B, owner go 2026-11-29). Built to
 * the builder guide (Downloads/2026-11-29_WALKTHROUGH_LESSONS_AND_BUILDER_GUIDE.md,
 * Part 2) on the approved Delay pilot and the approved Reverb / Flanger walks:
 * the same screen (FxLabScreen + the Rack Unit), the same order of cards, the
 * same kinds of rules. The Try steps are the lab's own GUIDED STEPS
 * (content.ts gate.steps), word for word; this file adds only their wiring.
 * Pure data (no React): test/walkthroughGate_20261129.test.ts imports it.
 *
 * THE PAGE (fxLabConfigs.tsx gateConfig, FxLabScreen fxWalkName):
 *   dock, in order — THRESH (THRESHOLD, the teaching slider, on the lane when
 *   the page opens: −50 … −20 dB, Math.round, so whole dB; − / + = 1 dB) ·
 *   RANGE (−20 dB GENTLE / −40 dB / −70 dB SILENCE) · HOLD (0 / 10 / 100 ms)
 *   · RLS (RELEASE: 20 ms CHATTER / 100 ms / 500 ms) · SOURCE (CLICK 90 /
 *   PINK NOISE; with CLICK picked the key reads TEMPO 90 and the lane sets
 *   the click's tempo, 45–105 BPM: clickTempoMax); walk names thresh · range
 *   · hold · rls · src. Readouts: THRESH → `bezel:thresh`, RANGE →
 *   `bezel:range`, GR (the live gain reduction, "— dB" while stopped) →
 *   `bezel:gr`. Page values in real units: thresh / range in dB, hold / rls
 *   in ms, `tempo` = the CLICK's BPM.
 *
 * WHAT IS SPECIAL HERE: GR, the thing five of the six NOTICEs read, is
 * MEASURED LIVE. It reads "— dB" and the GR ladder stays empty while nothing
 * plays (FxLabScreen: `running ? grDb : '— dB'`; GrLadder `running ? grDb :
 * 0`), and the gate has no grModel. So every GR step:
 *   • needs ▶ (`playing`) in its done rule — on the web, where ▶ is grayed
 *     (`blocked.playing`), the card says why and shows NEXT (host
 *     blockedReason reads the done rule only);
 *   • asks for it with a `keep` ("First, tap ▶ …", shown only while stopped):
 *     a requirement on a value the done rule sets is never a "First, …"
 *     precondition (requires.ts preconditionsUnmet);
 *   • declares it in `requires` too, so a ■ while the NOTICE is up swaps it
 *     for the restore line.
 * And with sound OFF on the CLICK, RANGE, HOLD and RLS are "not yet" keys
 * (gateConfig ignoredBy → rack `lockedValue: 'with sound'`): a tap prints the
 * reason and opens NO tray. ▶ turns sound on (FxLabScreen start →
 * requestAudioOutput; a mute stops the transport), so while it plays the
 * three trays open. Their Tour cards therefore say "While the sound plays, tap …"
 * and name what the key reads otherwise; the walk state cannot see the
 * sound switch itself (no `soundOff` in walkRaw), so no rule pretends to.
 *
 * THE DISPLAY (fxAnim.tsx DynamicsFlow in FlowScene, mode 'gate'; measured in
 * the preview 2026-11-30 at 375x667: glass [10,126,355,160]; the flow canvas
 * [11,147,313,118] — narrower than the glass, the GR ladder stands to its
 * right): the scene is FLOW_H = 118 pt (y 0.13 → 0.87 of the glass);
 * stageX = 0.42 × 313 = 131.5 (screen x 142.5); the green GATE bar x 136–149.
 *   `in`   IN: the gray DRUM-HIT MODEL hit and the dashed THRESH lines,
 *          inX0 = 6 → inX1 = stageX − 16 = 115.5 (screen 17 → 126.5):
 *          x 0 → 0.33.
 *   `out`  OUT: the blue hit after the gate over the dotted outline of the
 *          hit untouched, outX0 = stageX + 10 = 141.5 → outX1 = w − 6 = 307
 *          (screen 152.5 → 318): x 0.40 → 0.87.
 *   `gr`   the GR ladder (FxLabScreen GrLadder, 0 … 70 dB, hanging from 0):
 *          the GR head x 337–350 y 146, the ticks x 347–357 y 164–268, the
 *          column from x 324: x 0.88 → 0.99, y 0.11 → 0.90.
 *   Checked on screen: at THRESH −20 dB OUT holds only the dotted outline
 *   (nothing gets through); at −50 dB the whole hit and its tail do.
 *
 * GR NUMBERS (gateScreenGuides.ts header, the engine's law re-run sample by
 * sample on the CLICK, both routes): THRESH −35, RLS 100 → GR 0.0 on each hit,
 * up to ~36.6 between; THRESH −20 → never opens (the click's detector peaks
 * ≈ −24.6 dBFS): GR = |RANGE|; THRESH −50, RLS 20 ms CHATTER → GR reaches
 * exactly |RANGE| between hits; HOLD 100 vs 0 → GR < 1 dB for ~160 vs ~60 ms;
 * RLS 500 → GR 0.0 throughout (the detector bottoms near −35.8 dB at 90 BPM;
 * at the slowest tempo, 45 BPM, it bottoms near −47.7 dB, still over −50, so
 * no step here needs the tempo put back).
 */
import { GATE_SCREEN_GUIDES } from '../gateScreenGuides';
import { controlCard, tourWith } from '../../../features/lab/walkthrough/defaultTour';
import type { Requirement, Walk } from '../../../features/lab/walkthrough/types';
import { stepsWith } from './stepsWith';

/**
 * What the words assume is on screen (walkthrough/requires.ts). While one is
 * not met, a step's NOTICE gives way to its restore line; a Tour card adds the
 * line under its own. A restore line can show at any time, so it writes out
 * every short form it uses.
 */
const NEEDS = {
  /** Every GR number in the steps is measured on the CLICK; PINK NOISE is
   *  route-dependent (the phone speaker's high-pass moves its level). */
  click: {
    rule: { state: 'source', eq: 'click' },
    restore: 'These GR (GAIN REDUCTION) readings are for the click: tap SOURCE and pick CLICK 90.',
    tap: ['key:src', 'chip:src'],
  },
  /** GR is measured live: "— dB" and an empty ladder while stopped. */
  playing: {
    rule: { state: 'playing' },
    restore: 'GR (GAIN REDUCTION) reads only the live sound: tap the play button at the top to play.',
    tap: ['play'],
  },
  /** Step 1's NOTICE: at THRESH −35 dB each click opens the gate. */
  thresh35: {
    rule: { param: 'thresh', near: -35, tol: 0.5 },
    restore: 'Drag the THRESH (THRESHOLD) slider back to −35 dB (decibels), the level this step describes.',
    tap: ['lane:thresh'],
  },
  /** Step 1's NOTICE: "climbs back between hits" — at RLS 500 ms the gate
   *  barely starts to close before the next hit. */
  rlsCloses: {
    rule: { param: 'rls', max: 100 },
    restore: 'This step watches the gate close between hits: tap RLS (RELEASE) and pick 20 ms CHATTER or 100 ms (milliseconds).',
    tap: ['key:rls', 'chip:rls'],
  },
  /** Steps 3–5: the gate shut between hits needs THRESH −50 dB … */
  thresh50: {
    rule: { param: 'thresh', near: -50, tol: 0.5 },
    restore: 'Drag the THRESH (THRESHOLD) slider back down to −50 dB (decibels), the level this step describes.',
    tap: ['lane:thresh'],
  },
  /** … and, for steps 3 and 4, the fast close. */
  rls20: {
    rule: { param: 'rls', eq: 20 },
    restore: 'Tap RLS (RELEASE) and pick 20 ms CHATTER (milliseconds), the release this step describes.',
    tap: ['key:rls', 'chip:rls'],
  },
} satisfies Record<string, Requirement>;

/** The "First, …" line while stopped (a `keep`: asked only while unmet).
 *  Short on purpose: the NOTICE's restore line (NEEDS.playing) says why, and
 *  both show together on the web, where ▶ is grayed. */
const PLAY_FIRST = { rule: { state: 'playing' }, hint: 'First, tap the play button at the top to play.' } as const;

/** The display card's words (hits, the dotted outline, the gap) are about the
 *  CLICK: PINK NOISE draws a steady band ("NOISE · PEAKS ≈ −20 dBFS"). */
const CLICK_ON_GLASS: Requirement = {
  rule: { state: 'source', eq: 'click' },
  restore: 'This source is a steady noise, not single hits. Tap SOURCE and pick CLICK 90 to see each hit and the gap the gate takes.',
  tap: ['key:src', 'chip:src'],
};

export const GATE_WALK: Walk | undefined = {
  id: 'gate.explore',
  version: 1,
  title: 'GATE LAB',
  intro: GATE_SCREEN_GUIDES.explore.intro,
  // The opening card (rulebook 2): calm, no controls named.
  walkIntro: {
    learn: 'How a gate turns quiet sound down and lets loud sound through untouched.',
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
    BPM: 'beats per minute',
  },
  tour: tourWith({
    display: {
      line: 'The display: each hit enters at IN, where dashed lines mark THRESH (THRESHOLD), passes the green GATE stage and leaves at OUT over a dotted outline of the hit untouched.',
      introduces: ['display'],
      requires: [CLICK_ON_GLASS],
    },
    readouts: {
      line: 'The readouts show THRESH, RANGE and GR (GAIN REDUCTION): how far the gate turns the sound down right now. Long-press one for its lesson.',
      introduces: ['bezel:thresh', 'bezel:range', 'bezel:gr'],
      // About the readouts, true whatever the source: assumes nothing.
      requires: [],
    },
  }).concat([
    // ONE card for THRESH (Delay's "TIME twice" lesson): the key and its own
    // slider are one control, already on the slider when the page opens.
    {
      id: 'thresh',
      anchor: ['lane:thresh', 'key:thresh', 'bezel:thresh', 'glass:in', 'glass:out'],
      title: 'THRESH',
      line: 'THRESH is the level a hit must rise above to open the gate. Drag the slider (or tap − / +) from −50 to −20 dB (decibels), and watch how much of each hit gets through on the OUT side.',
      introduces: ['lane:thresh', 'key:thresh'],
      tapTargets: ['lane:thresh'],
      requires: [CLICK_ON_GLASS],
    },
    // RANGE, HOLD and RLS: with sound off on the CLICK their keys read "with
    // sound" and open no tray (gateConfig ignoredBy; a tap prints why), so
    // each card says when the row opens: while the sound plays (▶ turns sound on).
    // About the key itself, true on every source: they assume nothing.
    controlCard(
      'range',
      'key:range',
      'RANGE',
      'RANGE sets how far down the gate turns the sound when it closes. While the sound plays, tap RANGE: a row of settings opens. Pick −20 dB GENTLE, −40 dB or −70 dB SILENCE, and watch GR.',
      ['bezel:range', 'bezel:gr', 'glass:gr'],
      ['key:range'],
      [],
    ),
    controlCard(
      'hold',
      'key:hold',
      'HOLD',
      'HOLD sets how long the gate waits before it starts to close. While the sound plays, tap HOLD: a row of settings opens. Pick 0 ms, 10 ms or 100 ms (milliseconds), and watch GR.',
      ['bezel:gr', 'glass:gr', 'glass:out'],
      ['key:hold'],
      [],
    ),
    controlCard(
      'rls',
      'key:rls',
      'RLS (RELEASE)',
      'RLS (RELEASE) sets how fast the gate closes once HOLD runs out. While the sound plays, tap RLS: a row of settings opens. Pick 20 ms CHATTER, 100 ms or 500 ms, and watch how fast GR climbs.',
      ['bezel:gr', 'glass:gr', 'glass:out'],
      ['key:rls'],
      [],
    ),
    controlCard(
      'src',
      'key:src',
      'SOURCE',
      'Tap SOURCE. A row of settings opens: pick CLICK 90 or PINK NOISE. Watch the sound enter on IN. With CLICK, the slider sets its tempo in BPM (beats per minute).',
      ['glass:in'],
      ['key:src'],
      [],
    ),
    controlCard(
      'play',
      'play',
      'PLAY',
      'Tap the play button at the top to play the source through the gate; tap it again to stop it. The display moves either way, sound on or off. GR and its ladder read only while it plays.',
      ['bezel:gr', 'glass:gr'],
      ['play'],
      [],
    ),
  ]),
  steps: stepsWith('gate', [
    // 1 · "Tap SOURCE and pick CLICK 90 from its row of settings. Then tap ▶
    //     at the top to play it." (Delay step-1 pattern.) The task: CLICK and ▶;
    //     its NOTICE needs THRESH −35 (a whole dB: the fader snaps with
    //     Math.round), asked for only while it is off (keep).
    {
      id: 'gate.open',
      doneLine: 'You played CLICK 90 with THRESH at −35 dB.',
      done: { all: [{ state: 'source', eq: 'click' }, { param: 'thresh', near: -35, tol: 0.5 }, { state: 'playing' }] },
      keep: [{ rule: { param: 'thresh', near: -35, tol: 0.5 }, hint: 'First, THRESH needs to read −35 dB: drag the THRESH slider to −35 dB.' }],
      requires: [NEEDS.click, NEEDS.playing, NEEDS.thresh35, NEEDS.rlsCloses],
      tapTargets: ['lane:thresh', 'key:src', 'chip:src', 'play'],
      anchor: ['play', 'key:src', 'glass:in'],
      noticeAnchor: ['bezel:gr', 'glass:gr'],
    },
    // 2 · "Drag the THRESH slider all the way up, to −20 dB." (the fader's top;
    //     only −20 lies in ±0.5).
    {
      id: 'gate.shut',
      doneLine: 'You raised THRESH to −20 dB.',
      done: { all: [{ param: 'thresh', near: -20, tol: 0.5 }, { state: 'playing' }] },
      keep: [PLAY_FIRST],
      requires: [NEEDS.click, NEEDS.playing],
      tapTargets: ['play', 'lane:thresh'],
      anchor: ['lane:thresh', 'bezel:thresh', 'glass:in', 'glass:out'],
      noticeAnchor: ['bezel:gr', 'glass:gr'],
    },
    // 3 · "Drag the THRESH slider all the way down, to −50 dB. Tap RLS and
    //     pick 20 ms CHATTER. Then tap RANGE and pick −20 dB GENTLE, −40 dB,
    //     then −70 dB SILENCE." The NOTICE's order (20.0, 40.0, then 70.0 dB):
    //     RANGE −20 → −40 → −70 (it opens at −40), while THRESH and RLS hold.
    {
      id: 'gate.range',
      doneLine: 'You stepped RANGE through −20, −40 and −70 dB.',
      done: {
        all: [
          { param: 'thresh', near: -50, tol: 0.5 },
          { param: 'rls', eq: 20 },
          { state: 'playing' },
          { seq: [{ param: 'range', eq: -20 }, { param: 'range', eq: -40 }, { param: 'range', eq: -70 }] },
        ],
      },
      keep: [PLAY_FIRST],
      requires: [NEEDS.click, NEEDS.playing, NEEDS.thresh50, NEEDS.rls20],
      tapTargets: ['play', 'lane:thresh', 'key:rls', 'chip:rls', 'key:range', 'chip:range'],
      anchor: ['lane:thresh', 'bezel:thresh', 'key:rls', 'key:range', 'bezel:range', 'bezel:gr', 'glass:gr'],
      noticeAnchor: ['bezel:gr', 'glass:gr'],
    },
    // 4 · "Keep THRESH at −50 dB and RLS at 20 ms CHATTER. Tap HOLD and pick
    //     0 ms, then 100 ms." HOLD opens at 10 ms: 0 then 100, while the two hold.
    {
      id: 'gate.hold',
      doneLine: 'You compared HOLD 0 ms and 100 ms.',
      // "Keep …" shows only while both (and ▶) hold; otherwise the keep hints
      // lead and the DO starts at "Tap HOLD …" (never "keep" a value not there).
      given: 'Keep THRESH at −50 dB and RLS at 20 ms CHATTER.',
      done: {
        all: [
          { param: 'thresh', near: -50, tol: 0.5 },
          { param: 'rls', eq: 20 },
          { state: 'playing' },
          { seq: [{ param: 'hold', eq: 0 }, { param: 'hold', eq: 100 }] },
        ],
      },
      keep: [
        PLAY_FIRST,
        { rule: { param: 'thresh', near: -50, tol: 0.5 }, hint: 'First, THRESH needs to read −50 dB: drag the THRESH slider to −50 dB.' },
        { rule: { param: 'rls', eq: 20 }, hint: 'First, RLS needs to read 20 ms CHATTER: tap RLS and pick 20 ms CHATTER.' },
      ],
      requires: [NEEDS.click, NEEDS.playing, NEEDS.thresh50, NEEDS.rls20],
      tapTargets: ['play', 'lane:thresh', 'key:rls', 'chip:rls', 'key:hold', 'chip:hold'],
      // THRESH and RLS light (with their pulse) only while their keep hints show.
      anchor: ['key:hold', 'bezel:gr', 'glass:gr'],
      noticeAnchor: ['bezel:gr', 'glass:gr'],
    },
    // 5 · "Keep THRESH at −50 dB. Tap RLS and pick 500 ms."
    {
      id: 'gate.slow',
      doneLine: 'You set RLS to 500 ms.',
      // "Keep …" only while THRESH (and ▶) hold; otherwise the keep hints lead.
      given: 'Keep THRESH at −50 dB.',
      done: { all: [{ param: 'thresh', near: -50, tol: 0.5 }, { state: 'playing' }, { param: 'rls', eq: 500 }] },
      keep: [PLAY_FIRST, { rule: { param: 'thresh', near: -50, tol: 0.5 }, hint: 'First, THRESH needs to read −50 dB: drag the THRESH slider to −50 dB.' }],
      requires: [NEEDS.click, NEEDS.playing, NEEDS.thresh50],
      tapTargets: ['play', 'lane:thresh', 'key:rls', 'chip:rls'],
      anchor: ['key:rls', 'bezel:gr', 'glass:gr', 'glass:out'],
      noticeAnchor: ['bezel:gr', 'glass:gr'],
    },
    // 6 · "Tap SOURCE and pick PINK NOISE, tap RLS and pick 20 ms CHATTER, then
    //     drag the THRESH slider slowly up toward −20 dB." A NEEDS
    //     SOUND step (heard):
    //     done once PINK NOISE plays at RLS 20 ms with THRESH brought up from
    //     step 5's −50 dB to −30 dB or more (the noise's drawn peaks sit near
    //     −20 dBFS); then NEXT.
    {
      id: 'gate.chatter',
      doneLine: 'You moved THRESH up on PINK NOISE at RLS 20 ms CHATTER.',
      done: { all: [{ state: 'source', eq: 'pink' }, { param: 'rls', eq: 20 }, { state: 'playing' }, { param: 'thresh', min: -30, show: -25 }] },
      keep: [PLAY_FIRST],
      // Heard, not drawn: nothing on screen to restore.
      requires: [],
      tapTargets: ['play', 'key:src', 'chip:src', 'key:rls', 'chip:rls', 'lane:thresh'],
      anchor: ['key:src', 'key:rls', 'lane:thresh', 'bezel:thresh', 'glass:in', 'glass:out'],
      noticeAnchor: ['glass:out'],
    },
  ]),
  freePlay: 'You’ve tried every control. Play freely.',
  glass: {
    in: { x: 0, y: 0.12, w: 0.33, h: 0.76 },
    out: { x: 0.4, y: 0.12, w: 0.47, h: 0.76 },
    gr: { x: 0.88, y: 0.11, w: 0.11, h: 0.79 },
  },
  paramControls: { source: 'src', playing: 'play', tempo: 'src' },
  labels: { thresh: 'THRESH', range: 'RANGE', hold: 'HOLD', rls: 'RLS', src: 'SOURCE' },
  introduces: ['display', 'bezel:thresh', 'bezel:range', 'bezel:gr', 'lane:thresh', 'key:thresh', 'key:range', 'key:hold', 'key:rls', 'key:src', 'play'],
};
